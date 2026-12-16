import test from 'node:test';
import assert from 'node:assert/strict';
import {createFormRelay} from '../src/forms/delivery.mjs';
const key='synthetic-fixture-key';
const site='1'.repeat(24), form='2'.repeat(24), id='3'.repeat(24);
const evt={triggerType:'form_submission',payload:{id,siteId:site,formId:form,name:'Review Form',data:{message:'not forwarded'}}};
const fixture={destination:'+15555550100',device:'demo-fixture',template:'Test received: {{form_name}}',enabled:true,apiKey:'synthetic-fixture-api'};
const enc=new TextEncoder();
async function signed(now,payload=evt,tamper=false){const raw=JSON.stringify(payload), k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);const sig=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(`${now}:${raw}`))),b=>b.toString(16).padStart(2,'0')).join('');return new Request('https://test.example.invalid/webhooks/webflow',{method:'POST',body:tamper?raw+' ':raw,headers:{'Content-Type':'application/json','x-webflow-timestamp':String(now),'x-webflow-signature':sig}});}
async function setup({result={accepted:true},config=fixture}={}){
 let clock=1760000000000; const runs=new Map(),calls=[];
 const store={
   async claim(s,d,now){const k=`${s}/${d}`;const row=runs.get(k);if(!row){runs.set(k,{status:'sending',tries:1});return {tries:1};}if(row.status==='retry'&&row.tries<3&&row.next<=now){row.status='sending';return {tries:++row.tries};}return {wait:row.status==='retry'};},
   async settings(s,f){return s===site&&f===form?config:null;},
   async finish(s,d,tries,status,reason,next){runs.set(`${s}/${d}`,{status,reason,next,tries});},
 };
 const event=await createFormRelay({signingKey:key,store,clock:()=>clock,send:async(p)=>{calls.push(p);if(result instanceof Error)throw result;return result;}});
 return {event,clock:()=>clock,advance:n=>{clock+=n;},runs,calls,send:async(e=evt)=>event(await signed(clock,e))};
}

test('verifies original body and rejects old, future or invalid signatures',async()=>{
 const t=await setup(), n=t.clock();
 for(const r of [await signed(n,evt,true),await signed(n-300001),await signed(n+300001)]) assert.equal((await t.event(r)).status,401);
 assert.equal(t.calls.length,0);
});
test('duplicate and parallel re-deliveries send once; PII is not rendered',async()=>{
 const t=await setup(); const a=await signed(t.clock()), b=await signed(t.clock());
 assert.deepEqual((await Promise.all([t.event(a),t.event(b)])).map(x=>x.status),[200,200]);
 assert.equal(t.calls.length,1); assert.equal(t.calls[0].message,'Test received: Review Form');
 assert.equal([...t.runs.values()][0].reason,'provider_accepted');
});
test('rejects malformed IDs, ignores unrelated form/disabled install and avoids provider calls',async()=>{
 const t=await setup({config:{...fixture,enabled:false}});
 assert.equal((await t.send({...evt,payload:{...evt.payload,id:null}})).status,400);
 assert.equal((await t.send({...evt,payload:{...evt.payload,formId:'4'.repeat(24)}})).status,200);
 assert.equal((await t.send()).status,200); assert.equal(t.calls.length,0);
 assert.deepEqual([...t.runs.values()].map(r=>r.reason),['no_active_installation_or_form_config','delivery_disabled']);
});
test('only retries definite rejection and maxes out at three attempts',async()=>{
 const t=await setup({result:{accepted:false,definitelyNotAccepted:true,retryable:true,reason:'provider_rate_limited'}});
 assert.equal((await t.send()).status,503);
 assert.equal((await t.send()).status,503);assert.equal(t.calls.length,1);
 t.advance(1500);assert.equal((await t.send()).status,503);
 t.advance(1500);assert.equal((await t.send()).status,200);
 assert.equal((await t.send()).status,200);assert.equal(t.calls.length,3);
 assert.equal([...t.runs.values()][0].status,'failed');
});
test('does not repeat an ambiguous provider timeout',async()=>{
 const t=await setup({result:new Error('Synthetic timeout')});
 assert.equal((await t.send()).status,200);t.advance(5000);assert.equal((await t.send()).status,200);
 assert.equal(t.calls.length,1);assert.equal([...t.runs.values()][0].status,'uncertain');
});

test('direct adapter never follows a redirect or reports a provider acceptance from it',async()=>{
 const {sendWhats360}=await import('../src/forms/whats360-transport.mjs');
 const out=await sendWhats360({destination:fixture.destination,device:fixture.device,key:fixture.apiKey,message:'Fixture'},async (url,init)=>{
   assert.equal(url.origin,'https://whats360.live');assert.equal(url.pathname,'/api/v1/send-text');
   assert.equal(url.searchParams.get('jid'),'15555550100@s.whatsapp.net');assert.equal(init.redirect,'manual');
   return new Response(null,{status:307,headers:{Location:'https://outside.example.invalid/'}});
 });
 assert.equal(out.accepted,false);assert.equal(out.reason,'provider_delivery_unknown');
});
