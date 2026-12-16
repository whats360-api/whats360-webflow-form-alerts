const guideBook={"en":"# Whats360 Order Alerts: setup guide\n\n## Connect your Webflow site\n\nOpen **Connect Webflow** and select the one site you manage. Webflow asks to read form and site data and to edit site data. Site write access is needed to register the form webhook. The app does not need a workspace-wide grant. If you cancel, no connection is created.\n\n## Set up your sender\n\nOpen **Delivery settings**. Paste your own API token from the Whats360 Developers page and enter the device ID from Devices. This is not the device's phone number. Enter the destination number in international format, including + and the country code. Use a short template or add `{{form_name}}` to include the form name. Form answers are not included.\n\nSave settings. Whats360 checks that the device belongs to your account and is connected. An invalid token or mismatched device is not saved. A saved token is not shown again. The status panel tells you when the device was last checked. Leave alerts disabled until the sender is ready. In the review environment, saving never sends a message.\n\n## Check replies\n\nOpen **WhatsApp replies**. This review only shows the connection and empty state. It does not receive chats. The release must only show replies linked to alerts from this site.\n\n## Turn off alerts or disconnect\n\nTurn off alerts and save your settings, or use **Remove saved token** to clear the Whats360 token from this installation. To revoke Webflow access, open **Webflow connection** and select **Disconnect test site**. Remove an active test webhook first. Disconnecting does not disable or sign out of your Whats360 device.\n","ar":"# دليل إعداد Whats360 Order Alerts\n\n## اربط موقع Webflow\n\nافتح «ربط Webflow» واختر الموقع اللي بتديره. Webflow هيطلب قراءة بيانات النماذج والموقع وتعديل بيانات الموقع عشان يسجّل الـwebhook الخاص بالنموذج. التطبيق لا يحتاج صلاحية على مساحة العمل كلها. لو ألغيت الموافقة، مش هيتعمل اتصال.\n\n## جهّز جهاز الإرسال\n\nافتح «إعدادات الإرسال». انسخ مفتاح API الخاص بحسابك من صفحة المطورين في Whats360 واكتب معرّف الجهاز من صفحة الأجهزة. المعرّف مش هو رقم تليفون الجهاز. اكتب رقم واتساب المستلم بالصيغة الدولية، بدايةً بعلامة + وكود الدولة. اكتب قالب الرسالة أو استخدم `{{form_name}}` عشان يظهر اسم النموذج. إجابات النموذج نفسها مش هتتبعت.\n\nاحفظ الإعدادات. Whats360 بيتأكد إن الجهاز تابع لحسابك ومتصل. لو المفتاح غير صالح أو الجهاز مش في حسابك، الإعدادات مش هتتحفظ. المفتاح المحفوظ مش بيظهر تاني. حالة الاتصال بتوضح آخر وقت تم فيه فحص الجهاز. سيب الإرسال متوقف لحد ما الجهاز يبقى جاهز. حفظ الإعدادات في نسخة الاختبار مش بيبعت رسالة.\n\n## تابع الردود\n\nافتح «ردود واتساب». النسخة التجريبية بتعرض حالة الاتصال فقط، ومش بتستقبل محادثات. النسخة النهائية لازم تعرض بس الردود المرتبطة بتنبيهات الموقع ده.\n\n## أوقف الإرسال أو افصل الاتصال\n\nألغِ تفعيل التنبيهات واحفظ الإعدادات، أو اختر «إزالة المفتاح المحفوظ» لمسحه من إعدادات الموقع. لإلغاء صلاحية Webflow، افتح «اتصال Webflow» واضغط «فصل موقع الاختبار». لو فيه webhook تجريبي مفعّل، شيله الأول. فصل Webflow لا يفصل جهاز Whats360 نفسه.\n"};
const guideIcon="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 900 900\">\n  <rect width=\"900\" height=\"900\" rx=\"194\" fill=\"#0b433a\"/>\n  <rect x=\"168\" y=\"201\" width=\"564\" height=\"413\" rx=\"94\" fill=\"#d9f8e4\"/>\n  <path d=\"M238 563v143c0 15 17 23 27 13l141-140\" fill=\"#d9f8e4\"/>\n  <circle cx=\"320\" cy=\"409\" r=\"35\" fill=\"#0b433a\"/>\n  <path d=\"M398 409h187m-63-63 65 63-65 63\" fill=\"none\" stroke=\"#0b433a\" stroke-width=\"60\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n</svg>\n";
const TOKEN_URL = 'https://api.webflow.com/oauth/access_token';
const INFO_URL = 'https://api.webflow.com/v2/token/introspect';
const AUTHORIZE_URL = 'https://webflow.com/oauth/authorize';
const REVOKE_URL = 'https://webflow.com/oauth/revoke_authorization';
const enc = new TextEncoder();
const dec = new TextDecoder();
const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
const unhex = str => Uint8Array.from(str.match(/.{2}/g) ?? [], n => Number.parseInt(n, 16));
const headers = {'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff'};
const send = (text, status = 200) => new Response(text, {status, headers});
const digest = async state => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(state))));
const cookieName = state => `__Host-wf-${state.slice(0, 16)}`;
const cookie = (key, value, age) => `${key}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const post = (url, body) => [url, {method: 'POST', headers: {'Content-Type':'application/json', 'Accept':'application/json'}, body: JSON.stringify(body), redirect:'manual'}];
const normalizeScopes = input => String(input ?? '').split(/[\s,]+/).filter(Boolean);

async function createOAuthTokenCipher(env){
  if(!env.WEBFLOW_APPLICATION_ID&&!env.WEBFLOW_CLIENT_ID)throw new Error('App identity not configured');
  if(!/^[a-f0-9]{64}$/i.test(env.TOKEN_KEY_HEX??'')&&!/^[A-Za-z0-9]{48,128}$/.test(env.TOKEN_KEY??''))throw new Error('Token key not configured');
  const rawKey = /^[a-f0-9]{64}$/i.test(env.TOKEN_KEY_HEX ?? '') ? unhex(env.TOKEN_KEY_HEX) : await crypto.subtle.digest('SHA-256', enc.encode(`whats360/token-v1/${env.TOKEN_KEY}`));
  const key = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['encrypt','decrypt']);
  const appId = env.WEBFLOW_APPLICATION_ID || env.WEBFLOW_CLIENT_ID;
  const ad = id => enc.encode(`webflow-installation/v1/${appId}/${id}`);
  const seal = async (id, token) => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:ad(id)}, key, enc.encode(token));
    return `${hex(iv)}.${hex(new Uint8Array(ciphertext))}`;
  };
  const open = async (id, encrypted) => {
    const [iv, ciphertext] = encrypted.split('.');
    return dec.decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:unhex(iv), additionalData:ad(id)}, key, unhex(ciphertext)));
  };
  return {seal,open};
}

async function createWebflowOAuth(env, store, fetcher = (input, init) => globalThis.fetch(input, init), now = Date.now) {
  const redirect = new URL(env.WEBFLOW_REDIRECT_URI);
  const appUrl = new URL(env.APP_SUCCESS_URL);
  const scopes = [...new Set(normalizeScopes(env.WEBFLOW_SCOPES))];
  if (redirect.protocol !== 'https:' || appUrl.origin !== redirect.origin ||
      [redirect, appUrl].some(url => url.username || url.password || url.search || url.hash) ||
      redirect.pathname === appUrl.pathname || !env.WEBFLOW_CLIENT_ID || !env.WEBFLOW_CLIENT_SECRET ||
      !scopes.length || !scopes.every(s => /^[a-z_]+:(read|write)$/.test(s)) ||
      (!/^[a-f0-9]{64}$/i.test(env.TOKEN_KEY_HEX ?? '') && !/^[A-Za-z0-9]{48,128}$/.test(env.TOKEN_KEY ?? ''))) throw new Error('Missing or invalid OAuth configuration');
  const {seal,open}=await createOAuthTokenCipher(env);
  const expectedAppId=env.WEBFLOW_APPLICATION_ID;
  const creds={client_id:env.WEBFLOW_CLIENT_ID,client_secret:env.WEBFLOW_CLIENT_SECRET};
  const requestWebflow = async (input, init) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try { return await fetcher(input, {...init, signal:controller.signal}); }
    finally { clearTimeout(timer); }
  };
  const revokeToken = async token => {
    const response = await requestWebflow(...post(REVOKE_URL, {...creds, access_token:token}));
    if (!response.ok) return false;
    return (await response.json())?.did_revoke === true;
  };
  return {
    async install() {
      const state = hex(crypto.getRandomValues(new Uint8Array(32)));
      await store.issueState(await digest(state), now() + 600_000);
      const auth = new URL(AUTHORIZE_URL);
      auth.search = new URLSearchParams({response_type:'code', client_id:creds.client_id, redirect_uri:redirect.href, state, scope:scopes.join(' ')}).toString().replaceAll('+', '%20');
      return new Response(null, {status:302, headers:{...headers, Location:auth.href, 'Set-Cookie':cookie(cookieName(state), state, 600)}});
    },
    async callback(request) {
      const url = new URL(request.url);
      if (url.origin !== redirect.origin || url.pathname !== redirect.pathname) return send('Callback address mismatch.', 400);
      const states = url.searchParams.getAll('state');
      const state = states[0] ?? '';
      if (states.length !== 1 || !/^[a-f0-9]{64}$/.test(state) ||
          !request.headers.get('Cookie')?.split(/;\s*/).includes(`${cookieName(state)}=${state}`)) return send('This install session is invalid. Start again from the install page.', 400);
      if (!await store.consumeState(await digest(state), now())) return send('This install session is no longer valid. Start again from the install page.', 400);
      const done = (text, status, extra = {}) => new Response(text, {status, headers:{...headers, ...extra, 'Set-Cookie':cookie(cookieName(state), '', 0)}});
      if (url.searchParams.has('error')) return done('Webflow authorization was not granted. No connection was saved.', 400);
      const codes = url.searchParams.getAll('code');
      if (codes.length !== 1 || !codes[0] || codes[0].length > 2048) return done('No valid authorization code was received.', 400);
      let newToken, stage = "exchange-network";
      try {
        const exchange = await requestWebflow(...post(TOKEN_URL, {...creds, code:codes[0], grant_type:'authorization_code', redirect_uri:redirect.href}));
        stage = exchange.ok ? 'exchange-format' : `exchange-http-${exchange.status}`;
        if(exchange.status>=300&&exchange.status<400){
          const location=exchange.headers.get('Location');
          let category='no-location';
          if(location){
            try {
              const u=new URL(location,TOKEN_URL);
              const known=['/oauth/access_token','/oauth/token','/oauth/login','/login','/signin','/sign-in','/'];
              if(['api.webflow.com','webflow.com','www.webflow.com'].includes(u.hostname)&&u.protocol==='https:')category=`${u.hostname}-${known.includes(u.pathname)?u.pathname.slice(1).replaceAll('/','-')||'root':'other-path'}`;
              else if(u.hostname==='api.webflow.com'&&u.protocol==='http:')category='webflow-origin-insecure';
              else category='off-origin';
            } catch { category='invalid-location'; }
          }
          stage+=`-${category}`;
        }
        if (!exchange.ok) throw new Error('exchange failed');
        newToken = (await exchange.json()).access_token;
        if (typeof newToken !== 'string' || !newToken.length) throw new Error('no token');
        stage = 'introspection-network';
        const info = await requestWebflow(INFO_URL, {headers:{Authorization:`Bearer ${newToken}`},redirect:'manual'});
        stage = info.ok ? 'introspection-format' : `introspection-http-${info.status}`;
        if (!info.ok) throw new Error('introspection failed');
        const {authorization, application} = await info.json();
        const id = authorization?.id;
        const granted = new Set(normalizeScopes(authorization?.scope));
        const siteIds = authorization?.authorizedTo?.siteIds ?? [];
        const workspaceIds = authorization?.authorizedTo?.workspaceIds ?? [];
        stage = 'grant-app';
        if (typeof application?.id !== 'string' || !application.id || (expectedAppId && application.id !== expectedAppId) || typeof id !== 'string' || !id || authorization?.grantType !== 'authorization_code') throw new Error('authorization mismatch');
        stage = 'grant-scopes';
        if (!scopes.every(s => granted.has(s))) throw new Error('scope mismatch');
        stage = 'grant-targets';
        if (![siteIds, workspaceIds].every(list=>Array.isArray(list) && list.every(value=>typeof value==='string')) ||
            !(siteIds.length || workspaceIds.length) ||
            (env.WEBFLOW_REVIEW_SITE_ID && (siteIds.length !== 1 || siteIds[0] !== env.WEBFLOW_REVIEW_SITE_ID || workspaceIds.length))) throw new Error('authorization target mismatch');
        stage = 'storage';
        await store.saveInstallation({id, sealedToken:await seal(id,newToken), siteIds, workspaceIds, scopes:[...granted], at:now()});
        return done(null,303,{Location:appUrl.href});
      } catch (e) {
        if(stage.endsWith('-network')){
          const message=String(e?.message??'').toLowerCase();
          const reason=/illegal invocation|this/i.test(message)?'binding':/redirect/i.test(message)?'redirect':/abort|time.?out/i.test(message)?'timeout':/subrequest|dns|resolve|connect|network|fetch/i.test(message)?'transport':'other';
          stage+=`-${reason}`;
        }
        return done('Could not complete the Webflow connection. No success was recorded. You can retry from the install page.', 502, {'X-Connection-Check': stage, 'Server-Timing': `oauth;desc="${stage}"`});
      }
    },
    // Internal only. PIN ownership to the authenticated review site's visible grant first.
    async getOwnedToken(ownedInstallationId) {
      const row=await store.getInstallation(ownedInstallationId);
      if(!row)return null;
      return open(ownedInstallationId,row.sealedToken);
    },
    // Internal only. The HTTP adapter MUST independently prove actor ownership before calling.
    async disconnect(ownedInstallationId) {
      const row = await store.getInstallation(ownedInstallationId);
      if (!row) return {removed:false};
      const token = await open(ownedInstallationId, row.sealedToken);
      if (!await revokeToken(token)) return {removed:false};
      // Compare-and-delete so a concurrent reconnect isn't deleted.
      const removed = await store.deleteInstallation(ownedInstallationId, row.sealedToken);
      return {removed};
    },
  };
}


function d1Store(db) {
  return {
    async issueState(digest, expiresAt) {
      await db.batch([
        db.prepare('DELETE FROM oauth_states WHERE expires_at <= ?').bind(expiresAt-600_000),
        db.prepare('INSERT INTO oauth_states(digest,expires_at) VALUES(?,?)').bind(digest,expiresAt),
      ]);
    },
    async consumeState(digest, now) {
      const result = await db.prepare('DELETE FROM oauth_states WHERE digest=? AND expires_at>?').bind(digest,now).run();
      return result.meta.changes===1;
    },
    async saveInstallation({id,sealedToken,siteIds,workspaceIds,scopes,at}) {
      await db.prepare(`INSERT INTO installations(id,sealed_token,site_ids,workspace_ids,scopes,modified_at) VALUES(?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET sealed_token=excluded.sealed_token, site_ids=excluded.site_ids,
        workspace_ids=excluded.workspace_ids, scopes=excluded.scopes, modified_at=excluded.modified_at`)
        .bind(id,sealedToken,JSON.stringify(siteIds),JSON.stringify(workspaceIds),JSON.stringify(scopes),at).run();
    },
    getInstallation(id) {
      return db.prepare('SELECT sealed_token AS sealedToken FROM installations WHERE id=?').bind(id).first();
    },
    async deleteInstallation(id, sealedToken) {
      return (await db.prepare('DELETE FROM installations WHERE id=? AND sealed_token=?').bind(id,sealedToken).run()).meta.changes===1;
    },
  };
}



// Mount behind HTTPS. The production adapter must attest the host and supply an
// authenticated Whats360 account-linking session before enabling installs.
// authorizeInstall is a required hook, not a permissive production fallback.
function createRoutes({env, db, authorizeInstall}) {
  if (typeof authorizeInstall !== 'function') throw new Error('Install policy required');
  const callback = new URL(env.WEBFLOW_REDIRECT_URI);
  if (!callback.pathname.endsWith('/oauth/callback')) throw new Error('Expected /oauth/callback');
  const install = new URL('install', callback);
  const response = (text, status) => new Response(text, {status, headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}});
  return async request => {
    const url = new URL(request.url);
    if (url.origin !== callback.origin || ![install.pathname,callback.pathname].includes(url.pathname)) return response('Not found.',404);
    if (request.method !== 'GET') return response('Method not allowed.',405);
    try {
      const oauth = await createWebflowOAuth(env,d1Store(db));
      if (url.pathname === callback.pathname) return await oauth.callback(request);
      if (!await authorizeInstall(request)) return response('Sign in to connect a site.',401);
      return await oauth.install();
    } catch {
      return response('Webflow connection is temporarily unavailable.',503);
    }
  };
}


// No provider credentials, URLs with secrets, or production send calls here.
// A reviewed transport must return classified results without raw provider data.
const text = new TextEncoder();
const sec = 1000, maxAge=5*60*sec, limit=64*1024;
const bytesHex = value => Array.from(new Uint8Array(value), x=>x.toString(16).padStart(2,'0')).join('');
const fromHex = value => Uint8Array.from(value.match(/.{2}/g)??[], x=>Number.parseInt(x,16));
const validId = id=>typeof id==='string'&&/^[a-f0-9]{24}$/i.test(id);
const reasons=new Set(['provider_rate_limited','provider_auth_rejected','provider_recipient_rejected','provider_device_unavailable','provider_declined','provider_delivery_unknown','provider_unconfigured']);
const message = (body,status)=>new Response(body,{status,headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff'}});
function approvedTemplate(template,formName){
  if(typeof template!=='string'||template.length>700||!template.trim()||/\{\{(?!form_name\}\})/.test(template))return null;
  const name=String(formName??'').replace(/[\r\n\x00-\x1f]/g,' ').slice(0,100);
  return template.replaceAll('{{form_name}}',name).trim();
}
function validSettings(v){
  return v && typeof v.destination==='string'&&/^\+[1-9]\d{7,14}$/.test(v.destination)&&
    typeof v.device==='string'&&/^[A-Za-z0-9._-]{5,100}$/.test(v.device)&& typeof v.apiKey==='string'&&v.apiKey.length>=16&&v.apiKey.length<=512&&
    typeof v.enabled==='boolean'&&approvedTemplate(v.template,'test')!==null;
}
async function createFormRelay({signingKey,store,send,acceptSubmission,clock=Date.now}){
  if(typeof signingKey!=='string'||!signingKey.trim()||typeof send!=='function')throw new Error('Webhook integration is not configured');
  const hmac=await crypto.subtle.importKey('raw',text.encode(signingKey),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  return async request=>{
    if(request.method!=='POST')return message('Method not allowed',405);
    const moment=clock(), ts=request.headers.get('x-webflow-timestamp')??'',sig=request.headers.get('x-webflow-signature')??'';
    if(!/^\d{13}$/.test(ts)||!(/^[a-f0-9]{64}$/i.test(sig))||Math.abs(moment-Number(ts))>maxAge)return message('Invalid webhook',401);
    if((request.headers.get('Content-Type')??'').split(';')[0].trim().toLowerCase()!=='application/json'||Number(request.headers.get('Content-Length')??0)>limit)return message('Invalid webhook',400);
    const reader=request.body?.getReader();
    if(!reader)return message('Invalid webhook',400);
    const chunks=[];let size=0;
    while(true){const {done,value}=await reader.read(); if(done)break; size+=value.byteLength;if(size>limit){await reader.cancel();return message('Webhook too large',413);}chunks.push(value);}
    const prefix=text.encode(`${Number(ts)}:`), raw=new Uint8Array(size+prefix.length);
    raw.set(prefix);let offset=prefix.length;for(const chunk of chunks){raw.set(chunk,offset);offset+=chunk.byteLength;}
    if(!await crypto.subtle.verify('HMAC',hmac,fromHex(sig),raw))return message('Invalid webhook',401);
    let event;
    try {event=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw.subarray(prefix.length)));}catch{return message('Invalid webhook',400);}
    if(event?.triggerType!=='form_submission')return message('Ignored event',200);
    const p=event.payload;
    if(acceptSubmission&&!acceptSubmission(p))return message('Ignored event',200);
    if(!validId(p?.siteId)||!validId(p?.formId)||!validId(p?.id))return message('Invalid form event',400);
    const digest=bytesHex(await crypto.subtle.digest('SHA-256',text.encode(`wf-form-v1/${p.siteId}/${p.formId}/${p.id}`)));
    const disposition=await store.claim(p.siteId,digest,moment);
    if(!disposition?.tries)return disposition?.wait?message('Retry later',503):message('Already handled',200);
    const attempt=disposition.tries;
    const stop=async(status,reason)=>{await store.finish(p.siteId,digest,attempt,status,reason,0,clock());return message('Received',200);};
    const config=await store.settings(p.siteId,p.formId);
    if(!config)return stop('skipped','no_active_installation_or_form_config');
    if(!config.enabled)return stop('skipped','delivery_disabled');
    if(!validSettings(config))return stop('failed','invalid_delivery_settings');
    if(typeof store.consumeAuthorizedAttempt==='function'&&!await store.consumeAuthorizedAttempt(config.installationId))return stop('skipped','no_authorized_live_attempt');
    let result;
    try{result=await send({destination:config.destination,device:config.device,key:config.apiKey,message:approvedTemplate(config.template,p.name),eventKey:digest});}
    catch{return stop('uncertain','provider_delivery_unknown');}
    if(result?.accepted===true)return stop('sent','provider_accepted');
    const reason=reasons.has(result?.reason)?result.reason:'provider_delivery_unknown';
    // Without a sanctioned idempotency contract, only retry when the provider documents
    // the operation definitely was NOT accepted. Never retry a timeout or ambiguous 5xx.
    if(result?.definitelyNotAccepted===true&&result?.retryable===true&&attempt<3){
      const next=Math.max(clock()+sec,Number(result.retryAt)||0);
      if(next<=clock()+20*60*sec){await store.finish(p.siteId,digest,attempt,'retry',reason,next,clock());return message('Retry later',503);}
    }
    return stop(result?.definitelyNotAccepted===true?'failed':'uncertain',reason);
  };
}


const te=new TextEncoder();
const td=new TextDecoder();
const h=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
const b=v=>Uint8Array.from(v.match(/.{2}/g)??[],x=>parseInt(x,16));
async function createFormStore(db,tokenKey){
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


const endpoint='https://whats360.live/api/v1/send-text';
// The provider documents a query-token contract, not a bearer variant on this host.
// Keep this server-side only, never log the URL, and never follow redirects.
async function sendWhats360(input,fetcher=(...args)=>globalThis.fetch(...args)){
  const {destination,device,key,message}=input;
  if(typeof key!=='string'||key.length<16||!/^\+[1-9]\d{7,14}$/.test(destination??'')||!/^[A-Za-z0-9._-]{5,100}$/.test(device??'')||typeof message!=='string'||!message.length||message.length>900){
    return {accepted:false,definitelyNotAccepted:true,reason:'provider_unconfigured'};
  }
  const url=new URL(endpoint);
  url.search=new URLSearchParams({token:key,instance_id:device,jid:`${destination.slice(1)}@s.whatsapp.net`,msg:message});
  const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),6500);
  try{
    const response=await fetcher(url,{method:'GET',redirect:'manual',cache:'no-store',headers:{Accept:'application/json'},signal:controller.signal});
    if(response.status===401||response.status===403)return {accepted:false,definitelyNotAccepted:true,reason:'provider_auth_rejected'};
    if(response.status===463)return {accepted:false,definitelyNotAccepted:true,reason:'provider_recipient_rejected'};
    // Do not infer whether the send was accepted from a network error, 429, 5xx,
    // redirect, or ambiguous response; the direct API documents no idempotency.
    if(!response.ok||!(response.headers.get('Content-Type')??'').includes('json'))return {accepted:false,reason:'provider_delivery_unknown'};
    const result=await response.json();
    if(result?.success===true)return {accepted:true};
    if(result?.success===false)return {accepted:false,definitelyNotAccepted:true,reason:'provider_declined'};
    return {accepted:false,reason:'provider_delivery_unknown'};
  }catch{return {accepted:false,reason:'provider_delivery_unknown'};}
  finally{clearTimeout(timer);}
}


const webflowV2='https://api.webflow.com/v2';
const id24=q=>typeof q==='string'&&/^[a-f0-9]{24}$/i.test(q);
const providerConfig=env=>({apiKey:env.WHATS360_TEST_TOKEN,destination:env.WHATS360_TEST_DESTINATION,device:env.WHATS360_TEST_DEVICE,template:env.WHATS360_TEST_TEXT,enabled:true});
const shortStatuses = {sent:'Whats360 accepted one test message. This is not a delivery receipt.',uncertain:'Provider delivery could not be determined. Do not repeat the test.',failed:'Whats360 rejected delivery. The one attempt was used.',sending:'One attempt was claimed. Do not repeat it while acceptance is unresolved.',skipped:'An event was ignored or the one-shot test was already used.',retry:'Provider did not accept. No second attempt is armed.'};
async function webflowRequest(resource,token,method='GET',body){
  const res=await globalThis.fetch(`${webflowV2}${resource}`,{method,redirect:'manual',headers:{Authorization:`Bearer ${token}`,Accept:'application/json',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(!res.ok)throw new Error(`Webflow rejected ${method} (${res.status}).`);
  if(method==='DELETE'||res.status===204)return null;
  return await res.json();
}
const submittedValue=(data,field)=>{const vals=Object.entries(data??{}).filter(([k])=>k.toLowerCase()===field.toLowerCase());return vals.length===1&&typeof vals[0][1]==='string'?vals[0][1]:null;};
const testFormName=async env=>`Whats360-Test-${(await reviewToken(env.REVIEW_ACCESS_KEY,'synthetic-form-marker/v1')).slice(0,32)}`;
async function handleTestForms(request,env){
  const url=new URL(request.url), site=env.WEBFLOW_REVIEW_SITE_ID;
  if(!id24(site))return page('<h1>Form test not configured.</h1>',503);
  if(url.pathname==='/webhooks/webflow'){
    try{
      if(!configured(env))return page('<h1>Form test not configured.</h1>',503);
      const marker=await testFormName(env);
      const store=await createFormStore(env.OAUTH_DB,env.TOKEN_KEY);
      const relay=await createFormRelay({signingKey:env.WEBFLOW_CLIENT_SECRET,store,send:sendWhats360,acceptSubmission:p=>p?.siteId===site&&submittedValue(p?.data,'Name')===marker&&submittedValue(p?.data,'Email')==='webflow-test@example.com'});
      return await relay(request);
    }catch{return page('<h1>Delivery temporarily unavailable.</h1>',503);}
  }
  if(!await reviewAuthenticated(request,env))return showReviewForm(401);
  const ready=env.WHATS360_TEST_ARMING_ENABLED==='1'&&validSettings(providerConfig(env));
  if(url.pathname==='/form-delivery'&&request.method==='GET'){
    const testKey=`review/${site}`;
    await pruneDeliveryAudit(env.OAUTH_DB);
    const outcome=await env.OAUTH_DB.prepare("SELECT status, reason FROM form_delivery_attempts WHERE site_id=? ORDER BY (status IN ('sent','uncertain','failed','sending')) DESC, updated_at DESC LIMIT 1").bind(site).first();
    const budget=await env.OAUTH_DB.prepare('SELECT attempts_left FROM form_delivery_test_budget WHERE installation_id=?').bind(testKey).first();
    const webhook=await env.OAUTH_DB.prepare('SELECT webhook_id FROM form_delivery_webhooks WHERE site_id=?').bind(site).first();
    const csrf=reviewHex(crypto.getRandomValues(new Uint8Array(24)));
    const result=outcome?`<p>${shortStatuses[outcome.status]??'No delivery result.'}</p><p>Reason: ${/^[a-z_]+$/.test(outcome.reason??'')?outcome.reason:'unknown'}</p>`:'';
    const marker=budget?.attempts_left===1?`<p>Use the test name <code>${await testFormName(env)}</code> and email <code>webflow-test@example.com</code> in the staging form.</p>`:'';
    const cleanup=webhook?`<form action="/teardown-test" method="post"><input type="hidden" name="csrf" value="${csrf}"><button>Disable test and remove webhook</button></form>`:'';
    const setup=ready&&!budget?`<form action="/setup-test" method="post"><input type="hidden" name="csrf" value="${csrf}"><button>Register form and arm one approved send</button></form>`:'';
    return page(`<h1>Webflow form delivery test</h1><p>Webhook: ${webhook?'registered for the test site':'not registered'}. Attempts remaining: ${budget?.attempts_left??0}.</p>${result}${marker}${setup}${cleanup}<a href="/connected">Connection status</a>`,200,{'Set-Cookie':`__Host-wf-form-csrf=${csrf}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Strict`});
  }
  if(!['/setup-test','/teardown-test'].includes(url.pathname)||request.method!=='POST')return page('<h1>Not found.</h1>',404);
  const origin=request.headers.get('Origin');
  if((origin&&origin!=='null'&&origin!==url.origin)||!(request.headers.get('Content-Type')??'').includes('application/x-www-form-urlencoded')||Number(request.headers.get('Content-Length')??0)>256)return page('<h1>Invalid request.</h1>',400);
  const raw=await request.text(), csrf=raw.length<=256?new URLSearchParams(raw).get('csrf')??'':'';
  if(!/^[a-f0-9]{48}$/.test(csrf)||!request.headers.get('Cookie')?.split(/;\s*/).includes(`__Host-wf-form-csrf=${csrf}`))return page('<h1>Invalid setup session.</h1>',400);
  const testKey=`review/${site}`, db=env.OAUTH_DB;
  if(url.pathname==='/teardown-test'){
    const row=await db.prepare('SELECT installation_id,webhook_id,callback_url FROM form_delivery_webhooks WHERE site_id=?').bind(site).first();
    if(!row||!id24(row.webhook_id))return page('<h1>No registered test webhook.</h1>',409);
    await db.batch([db.prepare('UPDATE form_delivery_test_budget SET attempts_left=0 WHERE installation_id=?').bind(testKey),db.prepare('DELETE FROM form_delivery_settings WHERE installation_id=? AND site_id=?').bind(row.installation_id,site)]);
    try{
      const oauth=await createWebflowOAuth(env,d1Store(db));
      const token=await oauth.getOwnedToken(row.installation_id);
      if(!token)throw new Error();
      const list=(await webflowRequest(`/sites/${site}/webhooks`,token))?.webhooks;
      if(!Array.isArray(list))throw new Error();
      const selected=list.find(w=>w.id===row.webhook_id);
      if(selected){
        if(selected.triggerType!=='form_submission'||selected.url!==row.callback_url)throw new Error();
        await webflowRequest(`/sites/${site}/webhooks/${row.webhook_id}`,token,'DELETE');
      }
      await db.prepare('DELETE FROM form_delivery_webhooks WHERE site_id=? AND webhook_id=?').bind(site,row.webhook_id).run();
      return new Response(null,{status:303,headers:{...reviewHeaders,Location:'/form-delivery'}});
    }catch{return page('<h1>Test sending is disabled. Could not confirm webhook removal.</h1>',502);}
  }
  if(!ready)return page('<h1>Sending settings are incomplete.</h1>',503);
  if(await db.prepare('SELECT attempts_left FROM form_delivery_test_budget WHERE installation_id=?').bind(testKey).first())return page('<h1>The single-use test is already set up.</h1><a href="/form-delivery">View test status</a>',409);
  const matches=await db.prepare("SELECT id FROM installations WHERE site_ids=? AND workspace_ids='[]' LIMIT 2").bind(JSON.stringify([site])).all();
  if(matches.results?.length!==1)return page('<h1>Connect exactly the blank Webflow test site first.</h1>',409);
  const installationId=matches.results[0].id;
  const oauth=await createWebflowOAuth(env,d1Store(db));
  const token=await oauth.getOwnedToken(installationId);
  if(!token)return page('<h1>The review installation is missing.</h1>',409);
  let registeredId, stage='Reading forms';
  try{
    const result=await webflowRequest(`/sites/${site}/forms`,token);
    const list=result?.forms;
    if(!Array.isArray(list)||list.length!==1||!id24(list[0]?.id))return page('<h1>The test site must contain exactly one form before setup.</h1>',409);
    const form=list[0], name=form.displayName??form.name;
    if(typeof name!=='string'||!name.trim()||name.length>150)return page('<h1>The test form name could not be verified.</h1>',409);
    const callback=new URL('/webhooks/webflow',env.WEBFLOW_REDIRECT_URI).href;
    stage='Checking for an existing webhook';
    const prior=await webflowRequest(`/sites/${site}/webhooks`,token);
    if(!Array.isArray(prior?.webhooks))throw new Error('Unexpected Webflow webhook list.');
    const same=prior.webhooks.filter(x=>x.triggerType==='form_submission'&&x.url===callback);
    if(same.length)return page('<h1>A test webhook already exists. Inspect it before retrying.</h1>',409);
    stage='Registering the test form webhook';
    const created=await webflowRequest(`/sites/${site}/webhooks`,token,'POST',{url:callback,triggerType:'form_submission',filter:{name}});
    if(!id24(created?.id))throw new Error('Webhook registration response did not include a valid ID.');
    registeredId=created.id;
    if(created.siteId!==site||created.triggerType!=='form_submission'||created.url!==callback||created.filter?.name!==name)throw new Error('Webhook registration did not match the test target.');
    stage='Saving encrypted settings and the one-shot flag';
    const formsStore=await createFormStore(db,env.TOKEN_KEY);
    if(!await formsStore.saveOwnedSettings({installationId,site,form:form.id,settings:providerConfig(env),now:Date.now()}))throw new Error('The test connection changed.');
    await db.batch([db.prepare('INSERT INTO form_delivery_webhooks(site_id,installation_id,form_id,webhook_id,callback_url) VALUES(?,?,?,?,?)').bind(site,installationId,form.id,registeredId,callback),db.prepare('INSERT INTO form_delivery_test_budget(installation_id,attempts_left) VALUES(?,1)').bind(testKey)]);
    return new Response(null,{status:303,headers:{...reviewHeaders,Location:'/form-delivery','Set-Cookie':'__Host-wf-form-csrf=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict'}});
  }catch{
    if(registeredId){try{await webflowRequest(`/sites/${site}/webhooks/${registeredId}`,token,'DELETE');}catch{/* No retry until the remote webhook list is checked. */}}
    return page(`<h1>Setup did not finish.</h1><p>${stage}. Check the Webflow and D1 state before retrying.</p>`,502);
  }
}


const customerProviderOrigin='https://whats360.live';
const customerTokenFormat=/^[0-9a-f]{64}$/i;
const customerDeviceFormat=/^[A-Za-z0-9._-]{1,100}$/;
async function verifyCustomerSender(apiKey,device,fetcher=(...args)=>globalThis.fetch(...args)){
  if(!customerTokenFormat.test(apiKey??'')||!customerDeviceFormat.test(device??''))return {status:'input_invalid'};
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),4500);
  const get=async (path,withDevice=false)=>{
    const url=new URL(path,customerProviderOrigin);
    url.searchParams.set('token',apiKey);
    if(withDevice)url.searchParams.set('instance_id',device);
    const r=await fetcher(url,{method:'GET',redirect:'manual',cache:'no-store',headers:{Accept:'application/json'},signal:abort.signal});
    if(r.status===401||r.status===403)return {status:'provider_auth_rejected'};
    if(withDevice&&r.status===404)return {status:'sender_not_owned'};
    if(!r.ok||!r.headers.get('content-type')?.includes('json')||Number(r.headers.get('content-length')??0)>256_000)return {status:'provider_unavailable'};
    const raw=await r.text();
    if(raw.length>256_000)return {status:'provider_unavailable'};
    const body=JSON.parse(raw);
    return body?.success===true?{body}:{status:'provider_rejected'};
  };
  try{
    const owned=await get('/api/v1/instances');
    if(owned.status)return owned;
    if(!Array.isArray(owned.body.instances))return {status:'provider_unavailable'};
    const found=owned.body.instances.filter(x=>x?.id===device);
    if(found.length!==1)return {status:'sender_not_owned'};
    const status=await get('/api/v1/instances/status',true);
    if(status.status)return status;
    if(status.body.id!==device||typeof status.body.connected!=='boolean')return {status:'provider_unavailable'};
    return {status:status.body.connected?'connected':'disconnected'};
  }catch{return {status:'provider_unavailable'};}
  finally{clearTimeout(timeout);}
}


const settingsUtf8 = new TextEncoder();
const settingsDecode = new TextDecoder();
const settingsId = v => typeof v==='string'&&/^[a-f0-9]{24}$/i.test(v);
const settingsEscape = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const settingsHex = bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
const settingsBytes = s=>Uint8Array.from(s.match(/.{2}/g)??[],n=>parseInt(n,16));
const settingsEmpty={destination:'',template:'',device:'',apiKey:'',providerState:'not_connected',verifiedAt:0,enabled:false,revision:0};

const recipientReady=(number,template)=>Boolean(number&&template);
function parseCustomerSettings(form){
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

async function customerSettingsStore(db,encryptionKey){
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
function customerSettingsOrigin(request){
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


// This reviewer screen deliberately has no provider ingress route. A device-level
// webhook alone cannot prove that a message is a reply to an alert from this site.
async function handleCustomerInbox(request,env){
  if(request.method!=='GET')return page('<h1>Method not allowed.</h1>',405);
  if(!await reviewAuthenticated(request,env))return showReviewForm(401);
  const actor=await reviewSettingsActor(request,env);
  if(!actor)return page('<h1>Connect one Webflow site before opening replies.</h1><a href="/connected">Connection status</a>',409);
  const n=settingsHex(crypto.getRandomValues(new Uint8Array(16)));
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>WhatsApp replies | Whats360</title><style nonce="${n}">${settingsStyle}</style><main><nav aria-label="Account"><a href="/settings">Delivery settings</a><a href="/connected">Webflow connection</a><a href="/guide">Setup guide</a></nav><h1>WhatsApp replies</h1><p class="sub">Replies to alerts from this Webflow site will appear here.</p><section class="card" aria-labelledby="reply-status"><h2 id="reply-status">Reply connection</h2><p><span class="tag">Not connected</span></p><p>Reply collection is off in this review environment. Messages for other sites and ordinary WhatsApp chats will never appear here.</p></section><section class="card" aria-labelledby="recent-replies"><h2 id="recent-replies">Recent replies</h2><p>No replies to show.</p></section></main></html>`,{headers:{...reviewHeaders,'Content-Security-Policy':`default-src 'none'; style-src 'nonce-${n}'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`}});
}


// guideBook and guideIcon are read from the repository by the build script.
function guideInline(line){
  return settingsEscape(line).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
}
function guideSections(markdown){
  return markdown.trim().split(/\n\n+/).map(part=>{
    if(part.startsWith('# '))return `<h1>${guideInline(part.slice(2))}</h1>`;
    if(part.startsWith('## '))return `<h2>${guideInline(part.slice(3))}</h2>`;
    return `<p>${guideInline(part.replace(/\n/g,' '))}</p>`;
  }).join('');
}
async function handleCustomerGuide(request,env){
  if(request.method!=='GET')return page('<h1>Method not allowed.</h1>',405);
  if(!await reviewAuthenticated(request,env))return showReviewForm(401);
  const language=new URL(request.url).searchParams.get('lang')==='ar'?'ar':'en';
  const isAr=language==='ar';
  const n=settingsHex(crypto.getRandomValues(new Uint8Array(16)));
  return new Response(`<!doctype html><html lang="${language}" dir="${isAr?'rtl':'ltr'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${isAr?'دليل الإعداد':'Setup guide'} | Whats360</title><style nonce="${n}">${settingsStyle}article h2{margin:1.5rem 0 .25rem}article p{margin:.5rem 0}.mark{border-radius:9px;width:42px;height:42px;vertical-align:middle;margin-top:1rem}</style><main><nav aria-label="${isAr?'روابط الحساب':'Account'}"><a href="/connected">${isAr?'اتصال Webflow':'Webflow connection'}</a><a href="/settings">${isAr?'إعدادات الإرسال':'Delivery settings'}</a><a href="/guide?lang=${isAr?'en':'ar'}" lang="${isAr?'en':'ar'}">${isAr?'English':'العربية'}</a></nav><img class="mark" src="/app-icon.svg" width="42" height="42" alt="Whats360"><article class="card">${guideSections(guideBook[language])}</article></main></html>`,{headers:{...reviewHeaders,'Content-Security-Policy':`default-src 'none'; style-src 'nonce-${n}'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`}});
}


const retentionDays=7;
const retentionWindow=retentionDays*24*60*60*1000;
const retentionSiteId=x=>typeof x==='string'&&/^[a-f0-9]{24}$/i.test(x);

async function purgeSiteInstallation(db,{installationId,siteId,sealedToken}){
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
async function pruneDeliveryAudit(db,now=Date.now()){
  // Do not prune pending OAuth state except by its exact TTL. Keep no recipient or message in audit.
  await db.batch([
    db.prepare('DELETE FROM form_delivery_attempts WHERE updated_at<?').bind(now-retentionWindow),
    db.prepare('DELETE FROM oauth_states WHERE expires_at<=?').bind(now),
  ]);
}
async function getInstallationGrantStatus(token,fetcher=(...args)=>globalThis.fetch(...args)){
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),6000);
  try{
    const r=await fetcher('https://api.webflow.com/v2/token/introspect',{method:'GET',headers:{Authorization:`Bearer ${token}`,Accept:'application/json'},redirect:'manual',signal:abort.signal});
    if(r.status===401)return 'revoked';
    if(r.ok)return 'active';
    // 403, 429, redirects and upstream outages do not prove revocation.
    return 'unknown';
  }catch{return 'unknown';}finally{clearTimeout(timer);}
}
async function reconcileReviewSite(env,siteId,fetcher){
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


const reviewCookie='__Host-wf-review';
const bytes = value => new TextEncoder().encode(value);
const reviewHex = array => Array.from(new Uint8Array(array), n => n.toString(16).padStart(2,'0')).join('');
const equal=(a,b)=>{if(a.length!==b.length)return false;let x=0;for(let i=0;i<a.length;i++)x|=a.charCodeAt(i)^b.charCodeAt(i);return x===0;};
const reviewToken=async (secret,payload)=>{
  const key=await crypto.subtle.importKey('raw',bytes(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  return reviewHex(await crypto.subtle.sign('HMAC',key,bytes(`whats360-review/v1/${payload}`)));
};
const reviewHeaders={'Cache-Control':'no-store','Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const page=(body, status=200, extra={})=>new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Whats360 Webflow connection</title><main>${body}</main>`,{status,headers:{...reviewHeaders,...extra}});
const configured=env=>typeof env.REVIEW_ACCESS_KEY==='string'&&env.REVIEW_ACCESS_KEY.length>=32&&typeof env.WEBFLOW_REVIEW_SITE_ID==='string'&&env.WEBFLOW_REVIEW_SITE_ID.length>0;
async function reviewAuthenticated(request,env){
  if(!configured(env))return false;
  const supplied=request.headers.get('Cookie')?.split(/;\s*/).find(s=>s.startsWith(`${reviewCookie}=`))?.slice(reviewCookie.length+1)??'';
  const [expiry,nonce,sig,...extra]=supplied.split('.');
  if(extra.length||!/^\d{13}$/.test(expiry)||+expiry<=Date.now()||!/^[a-f0-9]{32}$/.test(nonce??'')||!/^[a-f0-9]{64}$/.test(sig??''))return false;
  return equal(sig,await reviewToken(env.REVIEW_ACCESS_KEY,`${expiry}.${nonce}`));
}
const reviewerForm=csrf=>`<h1>Whats360 Webflow connection test</h1><p>This test connects the configured Webflow review site only. It does not send WhatsApp messages.</p><form action="/review" method="post"><input type="hidden" name="csrf" value="${csrf}"><label>Review access code <input type="password" name="access" required autocomplete="off"></label> <button>Continue</button></form>`;
function showReviewForm(status=200){
  const csrf=reviewHex(crypto.getRandomValues(new Uint8Array(24)));
  return page(reviewerForm(csrf),status,{'Set-Cookie':`__Host-wf-review-csrf=${csrf}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Strict`});
}
const edge = {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname==='/healthz'&&request.method==='GET')return new Response('ok',{headers:{'Cache-Control':'no-store'}});
    if(url.pathname==='/readyz'&&request.method==='GET'){
      try {
        if(!configured(env)||!env.OAUTH_DB)throw new Error();
        await createWebflowOAuth(env,d1Store(env.OAUTH_DB));
        const r=await env.OAUTH_DB.prepare("SELECT COUNT(*) AS total FROM sqlite_schema WHERE type='table' AND name IN ('oauth_states','installations')").first();
        if(r?.total!==2)throw new Error();
        return new Response('ready',{headers:{'Cache-Control':'no-store'}});
      } catch { return new Response('not ready',{status:503,headers:{'Cache-Control':'no-store'}}); }
    }
    if(!configured(env)||!env.OAUTH_DB||!env.WEBFLOW_REDIRECT_URI||!env.APP_SUCCESS_URL)return page('<h1>Connection is not configured.</h1>',503);
    if(url.pathname==='/'&&request.method==='GET'){
      return await reviewAuthenticated(request,env)?page('<h1>Whats360 Webflow connection test</h1><p><a href="/oauth/install">Connect Webflow</a></p><p><a href="/connected">Connection status</a> · <a href="/guide">Setup guide · دليل الإعداد</a></p>'):showReviewForm();
    }
    if(url.pathname==='/review'&&request.method==='POST'){
      const origin=request.headers.get('Origin');
      if((origin&&origin!=='null'&&origin!==url.origin)||!request.headers.get('Content-Type')?.includes('application/x-www-form-urlencoded')||Number(request.headers.get('Content-Length')??0)>1024)return page('<h1>Invalid request.</h1>',400);
      const raw=await request.text();
      if(raw.length>1024)return page('<h1>Invalid request.</h1>',400);
      const data=new URLSearchParams(raw), csrf=data.get('csrf')??'';
      if(!/^[a-f0-9]{48}$/.test(csrf)||!request.headers.get('Cookie')?.split(/;\s*/).includes(`__Host-wf-review-csrf=${csrf}`))return showReviewForm(400);
      const credential=data.get('access')??'';
      if(!equal(await reviewToken(env.REVIEW_ACCESS_KEY,credential),await reviewToken(env.REVIEW_ACCESS_KEY,env.REVIEW_ACCESS_KEY)))return showReviewForm(401);
      const expiry=Date.now()+900000;
      const nonce=reviewHex(crypto.getRandomValues(new Uint8Array(16)));
      const sig=await reviewToken(env.REVIEW_ACCESS_KEY,`${expiry}.${nonce}`);
      return new Response(null,{status:303,headers:{...reviewHeaders,Location:'/', 'Set-Cookie':`${reviewCookie}=${expiry}.${nonce}.${sig}; Path=/; Max-Age=900; HttpOnly; Secure; SameSite=Lax`}});
    }
    if(url.pathname==='/guide')return handleCustomerGuide(request,env);
    if(url.pathname==='/app-icon.svg'&&request.method==='GET')return new Response(guideIcon,{headers:{'Content-Type':'image/svg+xml','Content-Security-Policy':"default-src 'none'; sandbox",'X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=86400'}});
    if(url.pathname==='/replies'){
      try{return await handleCustomerInbox(request,env);}catch{return page('<h1>Replies unavailable.</h1><a href="/settings">Delivery settings</a>',503);}
    }
    if(url.pathname==='/settings'){
      try{return await handleCustomerSettings(request,env);}catch{return page('<h1>Settings unavailable.</h1><a href="/connected">Connection status</a>',503);}
    }
    if(['/form-delivery','/setup-test','/teardown-test','/webhooks/webflow'].includes(url.pathname))return handleTestForms(request,env);
    if(url.pathname==='/connected'&&request.method==='GET'){
      if(!await reviewAuthenticated(request,env))return showReviewForm(401);
      const state=await reconcileReviewSite(env,env.WEBFLOW_REVIEW_SITE_ID).catch(()=> 'unknown');
      if(state==='removed')return page('<h1>Webflow app was removed</h1><p>The stored credentials, settings, and delivery audit for this site were cleared from the app.</p><a href="/">Back to test page</a>');
      if(state==='unknown')return page('<h1>Could not verify the Webflow connection.</h1><p>No settings were changed.</p><a href="/connected">Try again</a>',503);
      const r=await env.OAUTH_DB.prepare("SELECT COUNT(*) AS total FROM installations WHERE site_ids=? AND workspace_ids='[]'").bind(JSON.stringify([env.WEBFLOW_REVIEW_SITE_ID])).first();
      if(r?.total!==1)return page('<h1>Webflow connection status</h1><p>No single test connection is active.</p><a href="/">Back to test page</a>');
      const csrf=reviewHex(crypto.getRandomValues(new Uint8Array(24)));
      return page(`<h1>Webflow test site connected</h1><p>The app has a stored authorization for the configured test site only.</p><p><a href="/settings">Delivery settings</a> · <a href="/form-delivery">Form delivery test</a> · <a href="/guide">Setup guide</a></p><form action="/disconnect" method="post"><input type="hidden" name="csrf" value="${csrf}"><button>Disconnect test site</button></form><a href="/">Back to test page</a>`,200,{'Set-Cookie':`__Host-wf-disconnect-csrf=${csrf}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Strict`});
    }
    if(url.pathname==='/disconnect'&&request.method==='POST'){
      if(!await reviewAuthenticated(request,env))return showReviewForm(401);
      const origin=request.headers.get('Origin');
      if((origin&&origin!=='null'&&origin!==url.origin)||!request.headers.get('Content-Type')?.includes('application/x-www-form-urlencoded')||Number(request.headers.get('Content-Length')??0)>256)return page('<h1>Invalid request.</h1>',400);
      const raw=await request.text();
      const csrf=raw.length<=256?new URLSearchParams(raw).get('csrf')??'':'';
      if(!/^[a-f0-9]{48}$/.test(csrf)||!request.headers.get('Cookie')?.split(/;\s*/).includes(`__Host-wf-disconnect-csrf=${csrf}`))return page('<h1>Invalid connection session.</h1>',400);
      const rows=await env.OAUTH_DB.prepare("SELECT id,sealed_token FROM installations WHERE site_ids=? AND workspace_ids='[]' LIMIT 2").bind(JSON.stringify([env.WEBFLOW_REVIEW_SITE_ID])).all();
      if(rows.results?.length!==1)return page('<h1>No single test connection can be disconnected.</h1>',409);
      if(await env.OAUTH_DB.prepare('SELECT webhook_id FROM form_delivery_webhooks WHERE site_id=?').bind(env.WEBFLOW_REVIEW_SITE_ID).first())return page('<h1>Remove the test webhook before disconnecting.</h1><a href="/form-delivery">Form delivery test</a>',409);
      try {
        const store=d1Store(env.OAUTH_DB);
        store.deleteInstallation=(installationId,sealedToken)=>purgeSiteInstallation(env.OAUTH_DB,{installationId,siteId:env.WEBFLOW_REVIEW_SITE_ID,sealedToken});
        const oauth=await createWebflowOAuth(env,store);
        const {removed}=await oauth.disconnect(rows.results[0].id);
        if(!removed)return page('<h1>Disconnect did not finish.</h1><p>The stored record was not removed.</p>',502);
        return page('<h1>Test site disconnected</h1><p>Webflow access was revoked and the stored token record was removed.</p><a href="/">Back to test page</a>',200,{'Set-Cookie':'__Host-wf-disconnect-csrf=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict'});
      } catch {return page('<h1>Disconnect could not be completed.</h1><p>Check the Webflow authorization before retrying.</p>',502);}
    }
    if(url.pathname==='/oauth/install'||url.pathname==='/oauth/callback')return createRoutes({env,db:env.OAUTH_DB,authorizeInstall:req=>reviewAuthenticated(req,env)})(request);
    return new Response('Not found.',{status:404,headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}});
  },
};

export default edge;
