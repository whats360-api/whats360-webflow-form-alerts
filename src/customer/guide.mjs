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
