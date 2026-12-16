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
export function validSettings(v){
  return v && typeof v.destination==='string'&&/^\+[1-9]\d{7,14}$/.test(v.destination)&&
    typeof v.device==='string'&&/^[A-Za-z0-9._-]{5,100}$/.test(v.device)&& typeof v.apiKey==='string'&&v.apiKey.length>=16&&v.apiKey.length<=512&&
    typeof v.enabled==='boolean'&&approvedTemplate(v.template,'test')!==null;
}
export async function createFormRelay({signingKey,store,send,acceptSubmission,clock=Date.now}){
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
