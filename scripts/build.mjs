import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const source=(p)=>readFileSync(resolve(root,p),'utf8');
const parts=['oauth.mjs','d1-store.mjs','routes.mjs','forms/delivery.mjs','forms/store.mjs','forms/whats360-transport.mjs','forms/review-setup.mjs','customer/provider.mjs','customer/settings.mjs','customer/inbox.mjs','customer/guide.mjs','maintenance/retention.mjs','review.mjs'];
const code=parts.map(p=>source(`src/${p}`).replace(/^import .*\n/gm,'').replace(/^export /gm,'')).join('\n\n');
const book={en:source('docs/in-app-guide.en.md'),ar:source('docs/in-app-guide.ar.md')};
const icon=source('assets/marketplace-icon.svg');
if(!/^<svg\b/.test(icon)||/<script|on\w+\s*=|<foreignObject/i.test(icon))throw Error('Unexpected icon content');
mkdirSync(resolve(root,'dist'),{recursive:true});
writeFileSync(resolve(root,'dist/_worker.js'),`const guideBook=${JSON.stringify(book)};\nconst guideIcon=${JSON.stringify(icon)};\n${code}\nexport default edge;\n`);

const maintenance=['oauth.mjs','maintenance/retention.mjs'].map(p=>source(`src/${p}`).replace(/^import .*\n/gm,'').replace(/^export /gm,'')).join('\n\n');
writeFileSync(resolve(root,'dist/maintenance-worker.mjs'),`${maintenance}\nexport default {fetch(){return new Response('Not found',{status:404});},async scheduled(controller,env,ctx){ctx.waitUntil(Promise.all([pruneDeliveryAudit(env.OAUTH_DB),reconcileReviewSite(env,env.WEBFLOW_REVIEW_SITE_ID)]));}};\n`);
