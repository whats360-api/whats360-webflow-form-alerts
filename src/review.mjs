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
export const edge = {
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
