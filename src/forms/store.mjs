const te=new TextEncoder();
const td=new TextDecoder();
const h=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
const b=v=>Uint8Array.from(v.match(/.{2}/g)??[],x=>parseInt(x,16));
export async function createFormStore(db,tokenKey){
  if(typeof tokenKey!=='string'||!/^[A-Za-z0-9]{48,128}$/.test(tokenKey))throw new Error('Form settings encryption is not configured');
  const raw=await crypto.subtle.digest('SHA-256',te.encode(`whats360/form-settings-v1/${tokenKey}`));
  const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
  const aad=(id,site,form)=>te.encode(`form-settings/${id}/${site}/${form}`);
  return {
    async settings(site,form){
      const {results}=await db.prepare('SELECT s.installation_id,s.enabled,s.sealed_settings FROM form_delivery_settings s INNER JOIN installations i ON i.id=s.installation_id WHERE s.site_id=? AND s.allowed_form_id=? AND i.site_ids=? AND i.workspace_ids=? LIMIT 2').bind(site,form,JSON.stringify([site]),'[]').all();
      if(results?.length!==1)return null;
      const r=results[0];if(!r.enabled)return {enabled:false};
      try{const [iv,ct]=r.sealed_settings.split('.'); const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:b(iv),additionalData:aad(r.installation_id,site,form)},key,b(ct)); return {...JSON.parse(td.decode(clear)),enabled:true,installationId:`review/${site}`};}catch{return {enabled:true};}
    },
    // Expose via an authenticated owner-only settings UI, never directly to the webhook.
    async saveOwnedSettings({installationId,site,form,settings,now}){
      const owner=await db.prepare('SELECT id FROM installations WHERE id=? AND site_ids=? AND workspace_ids=?').bind(installationId,JSON.stringify([site]),'[]').first();
      if(!owner)return false;
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const {destination,device,template,apiKey,enabled}=settings;
      const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(installationId,site,form)},key,te.encode(JSON.stringify({destination,device,template,apiKey})));
      await db.prepare('INSERT INTO form_delivery_settings(installation_id,site_id,allowed_form_id,enabled,sealed_settings,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(installation_id) DO UPDATE SET site_id=excluded.site_id,allowed_form_id=excluded.allowed_form_id,enabled=excluded.enabled,sealed_settings=excluded.sealed_settings,updated_at=excluded.updated_at').bind(installationId,site,form,enabled?1:0,`${h(iv)}.${h(ct)}`,now).run();
      return true;
    },
    async consumeAuthorizedAttempt(id){
      if(typeof id!=='string'||!id)return false;
      const result=await db.prepare('UPDATE form_delivery_test_budget SET attempts_left=attempts_left-1 WHERE installation_id=? AND attempts_left=1 RETURNING attempts_left').bind(id).first();
      return result?.attempts_left===0;
    },
    async claim(site,id,now){
      const inserted=await db.prepare("INSERT INTO form_delivery_attempts(site_id,event_digest,status,reason,tries,updated_at) VALUES(?,?,'sending','claimed',1,?) ON CONFLICT DO NOTHING RETURNING tries").bind(site,id,now).first();
      if(inserted)return inserted;
      const retried=await db.prepare("UPDATE form_delivery_attempts SET status='sending',tries=tries+1,updated_at=? WHERE site_id=? AND event_digest=? AND status='retry' AND tries<3 AND next_attempt<=? RETURNING tries").bind(now,site,id,now).first();
      if(retried)return retried;
      const prior=await db.prepare('SELECT status FROM form_delivery_attempts WHERE site_id=? AND event_digest=?').bind(site,id).first();
      return {wait:prior?.status==='retry'};
    },
    async finish(site,id,attempt,status,reason,next,now){
      await db.prepare("UPDATE form_delivery_attempts SET status=?,reason=?,next_attempt=?,updated_at=? WHERE site_id=? AND event_digest=? AND status='sending' AND tries=?").bind(status,reason,next,now,site,id,attempt).run();
    },
  };
}
