import {createOAuthTokenCipher} from '../oauth.mjs';
const retentionDays=7;
const retentionWindow=retentionDays*24*60*60*1000;
const retentionSiteId=x=>typeof x==='string'&&/^[a-f0-9]{24}$/i.test(x);

export async function purgeSiteInstallation(db,{installationId,siteId,sealedToken}){
  if(!retentionSiteId(siteId)||typeof installationId!=='string'||!installationId||typeof sealedToken!=='string'||!sealedToken)return false;
  const owner=JSON.stringify([siteId]),testKey=`review/${siteId}`;
  const guard="EXISTS (SELECT 1 FROM installations WHERE id=? AND sealed_token=? AND site_ids=? AND workspace_ids='[]')";
  const ownerValues=[installationId,sealedToken,owner];
  const unique=`(SELECT COUNT(*) FROM installations WHERE site_ids=? AND workspace_ids='[]')=1`;
  const statements=[
    db.prepare(`DELETE FROM form_delivery_attempts WHERE site_id=? AND ${guard} AND ${unique}`).bind(siteId,...ownerValues,owner),
    db.prepare(`DELETE FROM form_delivery_test_budget WHERE installation_id=? AND ${guard} AND ${unique}`).bind(testKey,...ownerValues,owner),
    db.prepare(`DELETE FROM form_delivery_webhooks WHERE installation_id=? AND site_id=? AND ${guard}`).bind(installationId,siteId,...ownerValues),
    db.prepare(`DELETE FROM form_delivery_settings WHERE installation_id=? AND site_id=? AND ${guard}`).bind(installationId,siteId,...ownerValues),
    db.prepare(`DELETE FROM customer_settings WHERE installation_id=? AND site_id=? AND ${guard}`).bind(installationId,siteId,...ownerValues),
    db.prepare("DELETE FROM installations WHERE id=? AND sealed_token=? AND site_ids=? AND workspace_ids='[]'").bind(...ownerValues),
  ];
  const results=await db.batch(statements);
  return results.at(-1)?.meta?.changes===1;
}
export async function pruneDeliveryAudit(db,now=Date.now()){
  // Do not prune pending OAuth state except by its exact TTL. Keep no recipient or message in audit.
  await db.batch([
    db.prepare('DELETE FROM form_delivery_attempts WHERE updated_at<?').bind(now-retentionWindow),
    db.prepare('DELETE FROM oauth_states WHERE expires_at<=?').bind(now),
  ]);
}
export async function getInstallationGrantStatus(token,fetcher=(...args)=>globalThis.fetch(...args)){
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),6000);
  try{
    const r=await fetcher('https://api.webflow.com/v2/token/introspect',{method:'GET',headers:{Authorization:`Bearer ${token}`,Accept:'application/json'},redirect:'manual',signal:abort.signal});
    if(r.status===401)return 'revoked';
    if(r.ok)return 'active';
    // 403, 429, redirects and upstream outages do not prove revocation.
    return 'unknown';
  }catch{return 'unknown';}finally{clearTimeout(timer);}
}
export async function reconcileReviewSite(env,siteId,fetcher){
  if(!retentionSiteId(siteId)||siteId!==env.WEBFLOW_REVIEW_SITE_ID)return 'unknown';
  const db=env.OAUTH_DB;
  const {results}=await db.prepare("SELECT id,sealed_token FROM installations WHERE site_ids=? AND workspace_ids='[]' LIMIT 2").bind(JSON.stringify([siteId])).all();
  if(!results?.length)return 'no_connection';
  if(results.length!==1)return 'unknown';
  const r=results[0];
  const cipher=await createOAuthTokenCipher(env);
  const token=await cipher.open(r.id,r.sealed_token);
  const status=await getInstallationGrantStatus(token,fetcher);
  if(status!=='revoked')return status;
  const removed=await purgeSiteInstallation(db,{installationId:r.id,siteId,sealedToken:r.sealed_token});
  return removed?'removed':'unknown';
}
