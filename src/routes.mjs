import {createWebflowOAuth} from './oauth.mjs';
import {d1Store} from './d1-store.mjs';

// Mount behind HTTPS. The production adapter must attest the host and supply an
// authenticated Whats360 account-linking session before enabling installs.
// authorizeInstall is a required hook, not a permissive production fallback.
export function createRoutes({env, db, authorizeInstall}) {
  if (typeof authorizeInstall !== 'function') throw new Error('Install policy required');
  const callback = new URL(env.WEBFLOW_REDIRECT_URI);
  if (!callback.pathname.endsWith('/oauth/callback')) throw new Error('Expected /oauth/callback');
  const install = new URL('install', callback);
  const response = (text, status) => new Response(text, {status, headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}});
  return async request => {
    const url = new URL(request.url);
    if (url.origin !== callback.origin || ![install.pathname,callback.pathname].includes(url.pathname)) return response('Not found.',404);
    if (request.method !== 'GET') return response('Method not allowed.',405);
    try {
      const oauth = await createWebflowOAuth(env,d1Store(db));
      if (url.pathname === callback.pathname) return await oauth.callback(request);
      if (!await authorizeInstall(request)) return response('Sign in to connect a site.',401);
      return await oauth.install();
    } catch {
      return response('Webflow connection is temporarily unavailable.',503);
    }
  };
}
