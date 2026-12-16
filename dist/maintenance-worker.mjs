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

export default {fetch(){return new Response('Not found',{status:404});},async scheduled(controller,env,ctx){ctx.waitUntil(Promise.all([pruneDeliveryAudit(env.OAUTH_DB),reconcileReviewSite(env,env.WEBFLOW_REVIEW_SITE_ID)]));}};
