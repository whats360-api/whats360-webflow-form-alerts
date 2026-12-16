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
