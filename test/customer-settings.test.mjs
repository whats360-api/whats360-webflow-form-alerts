import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import test from 'node:test';
import {customerSettingsStore,parseCustomerSettings,customerSettingsOrigin} from '../src/customer/settings.mjs';
import {verifyCustomerSender} from '../src/customer/provider.mjs';

const fixture={destination:'+12025550123',template:'Received {{form_name}}.',device:'fixture-sender',apiKey:'a'.repeat(64),enabled:true,providerState:'connected',verifiedAt:1786000000000,revision:0};
const a={installationId:'a',siteId:'a'.repeat(24)}, b={installationId:'b',siteId:'b'.repeat(24)};
const form=patch=>new URLSearchParams({destination:fixture.destination,template:fixture.template,device:fixture.device,token:fixture.apiKey,enabled:'on',revision:'0',...patch});
function dbSetup(){
  const native=new DatabaseSync(':memory:');
  native.exec('PRAGMA foreign_keys=ON');
  for(const filename of ['0001.sql','0003-customer-settings.sql'])native.exec(readFileSync(new URL(`../db/${filename}`,import.meta.url),'utf8'));
  for(const actor of [a,b])native.prepare('INSERT INTO installations VALUES(?,?,?,?,?,?)').run(actor.installationId,'unrelated',JSON.stringify([actor.siteId]),'[]','[]',0);
  const d1={prepare(sql){return {bind(...args){return {async first(){return native.prepare(sql).get(...args);},async run(){return {meta:native.prepare(sql).run(...args)};}};}};}};
  return {native,d1};
}
test('validates destination, placeholders, duplicated fields, and enable/disable',()=>{
  assert.equal(parseCustomerSettings(form({})).device,fixture.device);
  assert.equal(parseCustomerSettings(form({destination:'2025550123'})),null);
  assert.equal(parseCustomerSettings(form({template:'{{private_field}}'})),null);
  assert.equal(parseCustomerSettings(form({device:''})),null);
  assert.equal(parseCustomerSettings(form({token:'not-a-token'})),null);
  const doubled=form({});doubled.append('token','b'.repeat(64));assert.equal(parseCustomerSettings(doubled),null);
  assert.equal(parseCustomerSettings(form({operation:'clear'})).enabled,false);
  const disable=form({token:'',device:''});disable.delete('enabled');assert.equal(parseCustomerSettings(disable).enabled,false);
});
test('checks ownership, then connected state, only with read-only fixed-origin provider calls',async()=>{
  const endpoints=[];
  const ok=await verifyCustomerSender(fixture.apiKey,fixture.device,async (url,init)=>{
    assert.equal(init.method,'GET');assert.equal(init.redirect,'manual');assert.equal(url.origin,'https://whats360.live');
    assert.equal(url.searchParams.get('token'),fixture.apiKey);endpoints.push(url.pathname);
    if(url.pathname.endsWith('/status')){assert.equal(url.searchParams.get('instance_id'),fixture.device);return Response.json({success:true,id:fixture.device,connected:true});}
    return Response.json({success:true,instances:[{id:fixture.device,status:'connected'}]});
  });
  assert.deepEqual(ok,{status:'connected'});assert.deepEqual(endpoints,['/api/v1/instances','/api/v1/instances/status']);
  assert.equal((await verifyCustomerSender(fixture.apiKey,fixture.device,()=>Promise.resolve(Response.json({success:true,instances:[{id:'other'}]})))).status,'sender_not_owned');
  assert.equal((await verifyCustomerSender(fixture.apiKey,fixture.device,()=>Promise.resolve(new Response(null,{status:401})))).status,'provider_auth_rejected');
  assert.equal((await verifyCustomerSender(fixture.apiKey,fixture.device,()=>Promise.resolve(Response.redirect('https://example.com/')))).status,'provider_unavailable');
});
test('encrypts sensitive data, refuses a cross-site write and stale revision, and clears on disconnect',async()=>{
  const {d1,native}=dbSetup(), store=await customerSettingsStore(d1,'b'.repeat(64));
  assert.equal(await store.write(a,fixture,1),true);
  assert.equal(await store.write(a,fixture,2),false);
  assert.equal(await store.write({...a,siteId:b.siteId},{...fixture,revision:1},3),false);
  const stored=(await store.read(a));assert.equal(stored.apiKey,fixture.apiKey);assert.equal(stored.destination,fixture.destination);
  const raw=native.prepare('SELECT sealed_preferences FROM customer_settings').get().sealed_preferences;
  for(const value of [fixture.apiKey,fixture.destination,fixture.device,fixture.template])assert.ok(!raw.includes(value));
  assert.equal((await store.read(b)).revision,0);
  assert.equal(await store.write(b,fixture,1),true);
  native.prepare('UPDATE customer_settings SET sealed_preferences=? WHERE installation_id=?').run(raw,b.installationId);
  await assert.rejects(()=>store.read(b));
  native.prepare('DELETE FROM installations WHERE id=?').run(a.installationId);
  assert.equal((await store.read(a)).revision,0);
});

test('native same-origin POSTs may send a null Origin, cross-site POSTs are rejected',()=>{
  const req=headers=>new Request('https://app.example/settings',{method:'POST',headers});
  assert.equal(customerSettingsOrigin(req({Origin:'https://app.example'})),true);
  assert.equal(customerSettingsOrigin(req({Origin:'null','Sec-Fetch-Site':'same-origin'})),true);
  assert.equal(customerSettingsOrigin(req({Origin:'null','Sec-Fetch-Site':'cross-site'})),false);
  assert.equal(customerSettingsOrigin(req({Origin:'https://other.example','Sec-Fetch-Site':'same-origin'})),false);
  assert.equal(customerSettingsOrigin(req({})),true); // CSRF cookie and session-bound proof still required.
  assert.equal(customerSettingsOrigin(req({'Sec-Fetch-Site':'same-site'})),false);
});
