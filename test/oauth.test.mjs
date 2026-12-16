import test from 'node:test';
import assert from 'node:assert/strict';
import {createWebflowOAuth} from '../src/oauth.mjs';

const env = () => ({WEBFLOW_CLIENT_ID:'fixture-client',WEBFLOW_CLIENT_SECRET:'fixture-secret',WEBFLOW_APPLICATION_ID:'fixture-app',WEBFLOW_REDIRECT_URI:'https://app.example.invalid/oauth/callback',APP_SUCCESS_URL:'https://app.example.invalid/connected',WEBFLOW_SCOPES:'forms:read',TOKEN_KEY_HEX:'ab'.repeat(32)});
async function setup({denyInfo=false,wrongApp=false,wrongScope=false,canRevoke=true}={}) {
  const states=new Map(), installations=new Map(), requests=[];
  let time=123000;
  const store={issueState:async(d,e)=>states.set(d,e),consumeState:async(d,n)=>states.get(d)>n && states.delete(d),saveInstallation:async(row)=>installations.set(row.id,row),getInstallation:async(id)=>installations.get(id),deleteInstallation:async(id,old)=>installations.get(id).sealedToken===old && installations.delete(id)};
  const oauth=await createWebflowOAuth(env(),store,async(url,init)=>{
    requests.push([url,init]);
    if(url.endsWith('/oauth/access_token'))return Response.json({access_token:'fixture-access'});
    if(url.endsWith('/token/introspect'))return denyInfo?new Response(null,{status:403}):Response.json({application:{id:wrongApp?'wrong-app':'fixture-app'},authorization:{id:'test-install',grantType:'authorization_code',scope:wrongScope?'sites:write':'forms:read',authorizedTo:{siteIds:['site-fixture']}}});
    if(url.endsWith('/oauth/revoke_authorization'))return canRevoke?Response.json({did_revoke:true}):new Response(null,{status:409});
    throw new Error('Unexpected URL');
  },()=>time);
  const install=await oauth.install();
  const state=new URL(install.headers.get('location')).searchParams.get('state');
  const cookies=install.headers.get('set-cookie').split(';')[0];
  const cb=(args=`state=${state}&code=fixture-code`, cookie=cookies)=>oauth.callback(new Request(`${env().WEBFLOW_REDIRECT_URI}?${args}`,{headers:{Cookie:cookie}}));
  return {oauth,install,state,cookies,cb,requests,installations,states,advance:()=>{time+=600001;}};
}

test('starts install on Webflow, pins HTTPS redirect, limits cookie and only retains a state digest',async()=>{
  const s=await setup();
  const u=new URL(s.install.headers.get('location'));
  assert.equal(u.origin,'https://webflow.com');
  assert.equal(u.searchParams.get('redirect_uri'),env().WEBFLOW_REDIRECT_URI);
  assert.equal(u.searchParams.get('scope'),'forms:read');
  assert.match(s.install.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Lax/);
  assert.ok(![...s.states.keys()].includes(s.state));
});
test('binds authorization to browser cookie, consumes once, stores ciphertext and never reflects token',async()=>{
  const s=await setup();
  assert.equal((await s.cb(undefined,'wrong')).status,400);
  const response=await s.cb();
  assert.equal(response.status,303);
  assert.equal(response.headers.get('Location'),env().APP_SUCCESS_URL);
  assert.equal((await response.text()),'');
  assert.equal((await s.cb()).status,400);
  assert.equal(s.requests.length,2);
  const saved=s.installations.get('test-install');
  assert.match(saved.sealedToken,/^[a-f0-9]{24}\.[a-f0-9]+$/);
  assert.ok(!JSON.stringify(saved).includes('fixture-access'));
});
test('denial and expiry do not call Webflow',async()=>{
  const denied=await setup();
  assert.equal((await denied.cb(`state=${denied.state}&error=access_denied`)).status,400);
  assert.equal((await denied.cb()).status,400);
  const expired=await setup();
  expired.advance();
  assert.equal((await expired.cb()).status,400);
  assert.deepEqual([...denied.requests,...expired.requests],[]);
});
test('does not store failed or mismatched grants',async()=>{
  for(const options of [{denyInfo:true},{wrongApp:true},{wrongScope:true}]){
    const s=await setup(options);
    assert.equal((await s.cb()).status,502);
    assert.equal(s.installations.size,0);
  }
});
test('internal disconnect revokes token before deletion and preserves failed attempts',async()=>{
  const s=await setup();
  await s.cb();
  assert.deepEqual(await s.oauth.disconnect('missing'),{removed:false});
  assert.deepEqual(await s.oauth.disconnect('test-install'),{removed:true});
  assert.equal(s.installations.size,0);
  assert.equal(JSON.parse(s.requests.at(-1)[1].body).access_token,'fixture-access');
  const failed=await setup({canRevoke:false});
  await failed.cb();
  assert.deepEqual(await failed.oauth.disconnect('test-install'),{removed:false});
  assert.equal(failed.installations.size,1);
});
test('refuses insecure or cross-origin routing',async()=>{
  const e=env();
  await assert.rejects(createWebflowOAuth({...e,APP_SUCCESS_URL:'https://wrong.example.invalid/'},{}));
  await assert.rejects(createWebflowOAuth({...e,WEBFLOW_REDIRECT_URI:'http://app.example.invalid/oauth/callback'},{}));
});
