const customerProviderOrigin='https://whats360.live';
const customerTokenFormat=/^[0-9a-f]{64}$/i;
const customerDeviceFormat=/^[A-Za-z0-9._-]{1,100}$/;
export async function verifyCustomerSender(apiKey,device,fetcher=(...args)=>globalThis.fetch(...args)){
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
