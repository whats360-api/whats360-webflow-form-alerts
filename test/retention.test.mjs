import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createOAuthTokenCipher} from '../src/oauth.mjs';
import {getInstallationGrantStatus,purgeSiteInstallation,pruneDeliveryAudit,reconcileReviewSite} from '../src/maintenance/retention.mjs';
const siteA='a'.repeat(24),siteB='b'.repeat(24);
const clock=1786000000000;

function dbFixture(){
  const native=new DatabaseSync(':memory:');
  native.exec('PRAGMA foreign_keys=ON');
  for(const f of ['0001.sql','0002-form-delivery.sql','0003-customer-settings.sql'])native.exec(readFileSync(new URL(`../db/${f}`,import.meta.url),'utf8'));
  const d1={prepare(sql){return {bind(...args){return {async all(){return {results:native.prepare(sql).all(...args)};},run(){return {meta:native.prepare(sql).run(...args)};}};}};},async batch(items){native.exec('BEGIN');try{const out=items.map(item=>item.run());native.exec('COMMIT');return out;}catch(e){native.exec('ROLLBACK');throw e;}}};
  const enter=(id,site,secret)=>{
    native.prepare('INSERT INTO installations VALUES(?,?,?,?,?,?)').run(id,secret,JSON.stringify([site]),'[]','[]',clock);
    native.prepare('INSERT INTO customer_settings VALUES(?,?,?,?,?,?)').run(id,site,0,'settings-ciphertext',1,clock);
    native.prepare('INSERT INTO form_delivery_settings VALUES(?,?,?,?,?,?)').run(id,site,0,1,'settings-ciphertext',clock);
    native.prepare('INSERT INTO form_delivery_webhooks VALUES(?,?,?,?,?)').run(site,id,'fixture-form',`${id}-fixture-webhook`,'https://example.com/callback');
    native.prepare('INSERT INTO form_delivery_test_budget VALUES(?,0)').run(`review/${site}`);
    native.prepare("INSERT INTO form_delivery_attempts VALUES(?,?,'sent','provider_accepted',1,0,?)").run(site,`${id}-audit`,clock);
  };
  return {native,d1,enter};
}
test('purge requires exact installation and ciphertext and never affects another site',async()=>{
  const {native,d1,enter}=dbFixture();
  enter('one',siteA,'old-sealed');enter('two',siteB,'other-sealed');
  assert.equal(await purgeSiteInstallation(d1,{installationId:'one',siteId:siteA,sealedToken:'stale'}),false);
  assert.equal(native.prepare('SELECT count(*) AS n FROM installations').get().n,2);
  assert.equal(await purgeSiteInstallation(d1,{installationId:'one',siteId:siteB,sealedToken:'old-sealed'}),false);
  assert.equal(await purgeSiteInstallation(d1,{installationId:'one',siteId:siteA,sealedToken:'old-sealed'}),true);
  for(const table of ['installations','customer_settings','form_delivery_settings','form_delivery_webhooks','form_delivery_test_budget','form_delivery_attempts'])assert.equal(native.prepare(`SELECT count(*) AS n FROM ${table}`).get().n,1);
});
test('revocation is 401; forbidden, throttled, redirects and network errors do not delete',async()=>{
  const {native,d1,enter}=dbFixture();const env={OAUTH_DB:d1,WEBFLOW_REVIEW_SITE_ID:siteA,WEBFLOW_CLIENT_ID:'fixture-client',TOKEN_KEY:'a'.repeat(64)};
  const cipher=await createOAuthTokenCipher(env);enter('one',siteA,await cipher.seal('one','fixture-token'));
  const response=status=>async (url,req)=>{assert.equal(url,'https://api.webflow.com/v2/token/introspect');assert.equal(req.method,'GET');assert.equal(req.redirect,'manual');assert.equal(req.headers.Authorization,'Bearer fixture-token');return new Response(null,{status});};
  for(const maybe of [403,429,503,302]){assert.equal(await reconcileReviewSite(env,siteA,response(maybe)),'unknown');assert.equal(native.prepare('SELECT count(*) AS n FROM installations').get().n,1);}
  assert.equal(await getInstallationGrantStatus('fixture-token',()=>{throw Error('offline');}),'unknown');
  assert.equal(await reconcileReviewSite(env,siteB,response(401)),'unknown');
  assert.equal(await reconcileReviewSite(env,siteA,response(200)),'active');
  assert.equal(await reconcileReviewSite(env,siteA,response(401)),'removed');
  assert.equal(native.prepare('SELECT count(*) AS n FROM installations').get().n,0);
});
test('prunes expired audit and OAuth state without removing active site or recent audit',async()=>{
  const {native,d1,enter}=dbFixture();enter('one',siteA,'old-sealed');
  native.prepare("INSERT INTO form_delivery_attempts VALUES(?,?,'sent','provider_accepted',1,0,?)").run(siteA,'expired',clock-8*24*60*60_000);
  native.prepare('INSERT INTO oauth_states VALUES(?,?)').run('expired-state',clock-1);
  native.prepare('INSERT INTO oauth_states VALUES(?,?)').run('active-state',clock+60_000);
  await pruneDeliveryAudit(d1,clock);
  assert.deepEqual(native.prepare('SELECT event_digest FROM form_delivery_attempts').all().map(r=>r.event_digest),['one-audit']);
  assert.deepEqual(native.prepare('SELECT digest FROM oauth_states').all().map(r=>r.digest),['active-state']);
  assert.equal(native.prepare('SELECT count(*) AS n FROM customer_settings').get().n,1);
});
