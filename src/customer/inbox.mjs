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
