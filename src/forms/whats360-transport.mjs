const endpoint='https://whats360.live/api/v1/send-text';
// The provider documents a query-token contract, not a bearer variant on this host.
// Keep this server-side only, never log the URL, and never follow redirects.
export async function sendWhats360(input,fetcher=(...args)=>globalThis.fetch(...args)){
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
