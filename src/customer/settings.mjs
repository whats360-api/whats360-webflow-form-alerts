import {verifyCustomerSender} from './provider.mjs';
const settingsUtf8 = new TextEncoder();
const settingsDecode = new TextDecoder();
const settingsId = v => typeof v==='string'&&/^[a-f0-9]{24}$/i.test(v);
const settingsEscape = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const settingsHex = bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
const settingsBytes = s=>Uint8Array.from(s.match(/.{2}/g)??[],n=>parseInt(n,16));
const settingsEmpty={destination:'',template:'',device:'',apiKey:'',providerState:'not_connected',verifiedAt:0,enabled:false,revision:0};

const recipientReady=(number,template)=>Boolean(number&&template);
export function parseCustomerSettings(form){
  const one=(k)=>form.getAll(k).length===1?form.get(k):null;
  if([...form.keys()].some(k=>!['csrf','destination','template','enabled','revision','token','device','operation'].includes(k)))return null;
  const device=one('device')?.trim(), apiKey=one('token')?.trim(), operation=one('operation');
  if(device===undefined||apiKey===undefined||form.has('operation')&&operation!=='clear'||device&&!/^[A-Za-z0-9._-]{1,100}$/.test(device)||apiKey&&!/^[0-9a-f]{64}$/i.test(apiKey))return null;
  const destination=(one('destination')??'').trim(), template=(one('template')??'').trim(), enabled=one('enabled'), revisionRaw=one('revision');
  if(enabled!=='on'&&form.has('enabled')||revisionRaw===null||!/^(0|[1-9]\d{0,8})$/.test(revisionRaw))return null;
  if(one('destination')===null||one('template')===null||destination&&!/^\+[1-9][0-9]{7,14}$/.test(destination))return null;
  if(template.length>700||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(template)||/[{}]{2}/.test(template.replaceAll('{{form_name}}','')))return null;
  if(operation!=='clear'&&enabled==='on'&&(!recipientReady(destination,template)||!device))return null;
  return {destination,template,device,apiKey,clear:operation==='clear',enabled:enabled==='on'&&operation!=='clear',revision:Number(revisionRaw)};
}

export async function customerSettingsStore(db,encryptionKey){
  if(!/^[A-Za-z0-9]{48,128}$/.test(encryptionKey??''))throw new Error('Customer settings key unavailable');
  const raw=await crypto.subtle.digest('SHA-256',settingsUtf8.encode(`whats360/customer-settings/v1/${encryptionKey}`));
  const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
  const aad=(actor,revision)=>settingsUtf8.encode(JSON.stringify(['customer-settings',1,actor.installationId,actor.siteId,revision]));
  const sealedPattern=/^([a-f0-9]{24})\.([a-f0-9]{32,8000})$/;
  return {
    async read(actor){
      const row=await db.prepare('SELECT c.enabled_preference,c.sealed_preferences,c.revision,c.updated_at FROM customer_settings c INNER JOIN installations i ON i.id=c.installation_id WHERE c.installation_id=? AND c.site_id=? AND i.site_ids=? AND i.workspace_ids=?').bind(actor.installationId,actor.siteId,JSON.stringify([actor.siteId]),'[]').first();
      if(!row)return settingsEmpty;
      const parts=sealedPattern.exec(row.sealed_preferences??'');
      if(!parts)throw new Error('Cannot open settings');
      const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:settingsBytes(parts[1]),additionalData:aad(actor,row.revision)},key,settingsBytes(parts[2]));
      const v=JSON.parse(settingsDecode.decode(bytes));
      if(typeof v.destination!=='string'||typeof v.template!=='string')throw new Error('Cannot validate settings');
      return {destination:v.destination,template:v.template,device:v.device??'',apiKey:v.apiKey??'',providerState:v.providerState??'not_connected',verifiedAt:v.verifiedAt??0,enabled:row.enabled_preference===1,revision:row.revision,updatedAt:row.updated_at};
    },
    async write(actor,prefs,now){
      const next=prefs.revision+1,iv=crypto.getRandomValues(new Uint8Array(12));
      const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(actor,next)},key,settingsUtf8.encode(JSON.stringify({destination:prefs.destination,template:prefs.template,device:prefs.device,apiKey:prefs.apiKey,providerState:prefs.providerState,verifiedAt:prefs.verifiedAt})));
      const sealed=`${settingsHex(iv)}.${settingsHex(encrypted)}`;
      const ownerSql='SELECT id FROM installations WHERE id=? AND site_ids=? AND workspace_ids=?';
      const owner=[actor.installationId,JSON.stringify([actor.siteId]),'[]'];
      const stmt=prefs.revision===0
        ?db.prepare(`INSERT OR IGNORE INTO customer_settings(installation_id,site_id,enabled_preference,sealed_preferences,revision,updated_at) SELECT ?,?,?,?,?,? WHERE EXISTS (${ownerSql})`).bind(actor.installationId,actor.siteId,+prefs.enabled,sealed,next,now,...owner)
        :db.prepare(`UPDATE customer_settings SET enabled_preference=?,sealed_preferences=?,revision=?,updated_at=? WHERE installation_id=? AND site_id=? AND revision=? AND EXISTS (${ownerSql})`).bind(+prefs.enabled,sealed,next,now,actor.installationId,actor.siteId,prefs.revision,...owner);
      return (await stmt.run()).meta?.changes===1;
    },
  };
}

async function reviewSettingsActor(request,env){
  if(!await reviewAuthenticated(request,env)||!settingsId(env.WEBFLOW_REVIEW_SITE_ID))return null;
  const siteId=env.WEBFLOW_REVIEW_SITE_ID;
  if(await reconcileReviewSite(env,siteId)!=='active')return null;
  const rows=(await env.OAUTH_DB.prepare("SELECT id FROM installations WHERE site_ids=? AND workspace_ids='[]' LIMIT 2").bind(JSON.stringify([siteId])).all()).results;
  if(rows?.length!==1||typeof rows[0].id!=='string'||!rows[0].id.length)return null;
  return {installationId:rows[0].id,siteId};
}

const settingsStyle = `:root{font:16px/1.5 system-ui,sans-serif;color:#172b2a;background:#f5f7f6;color-scheme:light}*{box-sizing:border-box}body{margin:0}main{max-width:56rem;margin:auto;padding:1.5rem 1rem 2rem}nav{display:flex;gap:1.25rem;flex-wrap:wrap;font-size:.94rem}a{color:#155c50}a:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #007d66;outline-offset:2px}h1{margin:.46em 0 .14em;font-size:clamp(1.8rem,5vw,2.5rem);letter-spacing:-.03em}h2{font-size:1.15rem;margin:0 0 .45rem}.sub{margin:0 0 1.4rem;color:#435754}.card{padding:.9rem 1.25rem;margin:.78rem 0;background:#fff;border:1px solid #d3dfda;border-radius:14px}label{display:block;font-weight:650;margin:.9rem 0 .35rem}.hint{margin:0 0 .7rem;color:#435754;font-size:.92rem}input[type=tel],input[type=password],input[type=text],textarea{width:100%;padding:.7rem .8rem;border:1px solid #879d96;border-radius:7px;color:#172b2a;background:#fff;font:inherit}textarea{resize:vertical;min-height:5em}.credential-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1.2rem}@media(max-width:680px){.credential-row{grid-template-columns:1fr;gap:0}}.check{display:flex;gap:.65rem;align-items:flex-start;margin:1.15rem 0 .4rem}.check input{margin:.36rem 0 0;accent-color:#155c50}button{margin-top:.6rem;background:#155c50;color:#fff;font:inherit;font-weight:650;padding:.65rem .95rem;border:0;border-radius:7px;cursor:pointer}.secondary{margin-inline-start:.5rem;background:#edf2f0;color:#155c50}.tag{display:inline-block;border-radius:30px;padding:.25rem .65rem;background:#edf2f0;font-weight:650;font-size:.88rem}.flash{margin:1rem 0;padding:.55rem .9rem;border-left:4px solid #13846e;background:#e4f5ee}.problem{border-color:#a73d24;background:#fff1ed}code{white-space:nowrap}`;
function customerSettingsPage(prefs,csrf,notice='',status=200){
  const n=settingsHex(crypto.getRandomValues(new Uint8Array(16)));
  const channelStatus={connected:'Sender verified and connected',disconnected:'Sender verified, device disconnected',not_connected:'Not connected'}[prefs.providerState]??'Not connected';
  const lastVerified=prefs.verifiedAt?new Date(prefs.verifiedAt).toISOString().slice(0,16).replace('T',' ')+' UTC':'';
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Delivery settings | Whats360</title><style nonce="${n}">${settingsStyle}</style><main><nav aria-label="Account"><a href="/connected">Webflow connection</a><a href="/replies">WhatsApp replies</a><a href="/form-delivery">Test result</a><a href="/guide">Setup guide</a></nav><h1>Delivery settings</h1><p class="sub">Choose where form alerts go and what they say. These settings apply only to this site.</p>${notice?`<p role="${status===200?'status':'alert'}" class="flash${status===200?'':' problem'}">${settingsEscape(notice)}</p>`:''}<section class="card" aria-labelledby="delivery-status"><h2 id="delivery-status">Delivery status</h2><p><span class="tag">${channelStatus}</span></p>${lastVerified?`<p class="hint">Last checked: ${settingsEscape(lastVerified)}</p>`:''}<p>Live alerts are off in this review environment. Saving does not send a message.</p><p class="hint">Saved preference: ${prefs.enabled?'Enabled':'Disabled'}.</p></section><form class="card" method="post" action="/settings" aria-label="Edit delivery settings"><h2>WhatsApp alert</h2><input name="csrf" type="hidden" value="${csrf}"><input name="revision" type="hidden" value="${prefs.revision}"><div class="credential-row"><div><label for="token">Whats360 API token</label><p id="token-hint" class="hint">Use your own token from Whats360's Developers page. ${prefs.apiKey?'A token is stored. Leave blank to keep it.':'It is checked with Whats360 and then stored encrypted.'}</p><input id="token" name="token" type="password" maxlength="64" autocomplete="new-password" aria-describedby="token-hint"></div><div><label for="device">Device or sender ID</label><p id="device-hint" class="hint">Copy the device ID from your Whats360 account. A phone number is not a device ID.</p><input id="device" name="device" type="text" maxlength="100" autocomplete="off" aria-describedby="device-hint" value="${settingsEscape(prefs.device)}"></div></div><label for="destination">Destination WhatsApp number</label><p id="destination-hint" class="hint">Use international format, such as +12025550123.</p><input id="destination" name="destination" type="tel" inputmode="tel" maxlength="16" autocomplete="off" aria-describedby="destination-hint" value="${settingsEscape(prefs.destination)}"><label for="template">Message template</label><p id="template-hint" class="hint">Up to 700 characters. Use <code>{{form_name}}</code> to insert the form name. Form responses are not included.</p><textarea id="template" name="template" maxlength="700" aria-describedby="template-hint">${settingsEscape(prefs.template)}</textarea><label class="check"><input name="enabled" type="checkbox"${prefs.enabled?' checked':''}>Enable alerts when a verified sender is available</label><button type="submit">Save settings</button>${prefs.apiKey?'<button class="secondary" name="operation" value="clear" type="submit">Remove saved token</button>':''}</form></main></html>`,{status,headers:{...reviewHeaders,'Content-Security-Policy':`default-src 'none'; style-src 'nonce-${n}'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,'Set-Cookie':`__Host-wf-settings-csrf=${csrf}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Strict`}});
}
export function customerSettingsOrigin(request){
  const origin=request.headers.get('Origin');
  const fetchSite=request.headers.get('Sec-Fetch-Site');
  return (fetchSite!=='cross-site'&&fetchSite!=='same-site')&&(!origin||origin==='null'||origin===new URL(request.url).origin);
}
async function settingsCsrf(request,env,actor,nonce){
  const session=request.headers.get('Cookie')?.split(/;\s*/).find(s=>s.startsWith('__Host-wf-review='))??'';
  return `${nonce}.${await reviewToken(env.REVIEW_ACCESS_KEY,JSON.stringify(['settings/v1',actor.installationId,actor.siteId,session,nonce]))}`;
}
async function handleCustomerSettings(request,env){
  if(!['GET','POST'].includes(request.method))return page('<h1>Method not allowed.</h1>',405);
  if(!await reviewAuthenticated(request,env))return showReviewForm(401);
  const actor=await reviewSettingsActor(request,env);
  if(!actor)return page('<h1>Connect one Webflow site before editing settings.</h1><a href="/connected">Connection status</a>',409);
  const store=await customerSettingsStore(env.OAUTH_DB,env.TOKEN_KEY);
  const csrf=await settingsCsrf(request,env,actor,settingsHex(crypto.getRandomValues(new Uint8Array(24))));
  if(request.method==='GET')return customerSettingsPage(await store.read(actor),csrf,new URL(request.url).searchParams.get('saved')==='1'?'Settings saved. No message was sent.':'');
  if(!customerSettingsOrigin(request))return page('<h1>Open settings directly before saving.</h1>',403);
  if(!(request.headers.get('Content-Type')??'').toLowerCase().includes('application/x-www-form-urlencoded'))return page('<h1>Invalid settings form format.</h1>',415);
  if(Number(request.headers.get('Content-Length')??0)>10_000)return page('<h1>Settings request too large.</h1>',413);
  const raw=await request.text();
  if(raw.length>10_000)return page('<h1>Settings request too large.</h1>',413);
  const form=new URLSearchParams(raw), submitted=form.getAll('csrf');
  if(submitted.length!==1||!/^[a-f0-9]{48}\.[a-f0-9]{64}$/.test(submitted[0])||!request.headers.get('Cookie')?.split(/;\s*/).includes(`__Host-wf-settings-csrf=${submitted[0]}`)||!equal(submitted[0],await settingsCsrf(request,env,actor,submitted[0].slice(0,48))))return page('<h1>Settings session expired.</h1><a href="/settings">Open settings again</a>',403);
  const parsed=parseCustomerSettings(form);
  const prior=await store.read(actor);
  if(!parsed)return customerSettingsPage(prior,csrf,'Check the token, sender ID, international number, and template. Enabling requires all fields.',400);
  if(prior.revision!==parsed.revision)return customerSettingsPage(prior,csrf,'Settings changed in a different tab. Review them before trying again.',409);
  let next={...parsed,apiKey:parsed.apiKey||prior.apiKey,providerState:prior.providerState,verifiedAt:prior.verifiedAt};
  if(parsed.clear){next={...parsed,device:'',apiKey:'',providerState:'not_connected',verifiedAt:0,enabled:false};}
  else if(parsed.apiKey||parsed.device!==prior.device||parsed.enabled){
    if(!next.apiKey||!next.device)return customerSettingsPage(prior,csrf,'Enter your Whats360 token and sender ID together.',400);
    const proof=await verifyCustomerSender(next.apiKey,next.device);
    const errors={provider_auth_rejected:'Whats360 rejected the token. Nothing was saved.',sender_not_owned:'That device is not linked to this Whats360 account. Nothing was saved.',disconnected:'That device is not connected. Connect it in Whats360 or save with alerts disabled.'};
    if(!['connected','disconnected'].includes(proof.status))return customerSettingsPage(prior,csrf,errors[proof.status]??'Could not verify the account and sender with Whats360. Nothing was saved.',422);
    if(proof.status==='disconnected'&&parsed.enabled)return customerSettingsPage(prior,csrf,errors.disconnected,422);
    next={...next,providerState:proof.status,verifiedAt:Date.now()};
  }
  if(!await store.write(actor,next,Date.now()))return customerSettingsPage(await store.read(actor),csrf,'Settings changed in a different tab. Review the current settings before trying again.',409);
  return new Response(null,{status:303,headers:{...reviewHeaders,Location:'/settings?saved=1','Set-Cookie':'__Host-wf-settings-csrf=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict'}});
}
