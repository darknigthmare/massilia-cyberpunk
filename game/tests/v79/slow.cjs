'use strict';
// Machine lente (rendu logiciel) : multiplie les délais d'attente de Playwright par SOMA_SLOW (4 par défaut). Aucune vérification n'est
// changée. Usage : node -r ./tests/v79/slow.cjs tests/v79/browser_xxx.cjs …
const K=Number(process.env.SOMA_SLOW)||4,pw=require('playwright'),launch=pw.chromium.launch.bind(pw.chromium);
const long=o=>o&&typeof o==='object'&&Number.isFinite(o.timeout)&&o.timeout>0?{...o,timeout:o.timeout*K}:o;
function page(p){if(p.__slow)return p;p.__slow=true;const set=p.setDefaultTimeout.bind(p);set(30000*K);p.setDefaultTimeout=t=>set(t*K);const w=p.waitForFunction.bind(p);p.waitForFunction=(f,a,o)=>w(f,a,long(o));
  for(const k of ['click','waitForSelector','goto','reload','waitForLoadState','press','fill','screenshot']){const b=p[k].bind(p);p[k]=(...a)=>b(...a.map(long));}return p;}
function context(c){const n=c.newPage.bind(c);c.newPage=async()=>page(await n());const set=c.setDefaultTimeout.bind(c);c.setDefaultTimeout=t=>set(t*K);return c;}
pw.chromium.launch=async o=>{const b=await launch(long(o)),n=b.newPage.bind(b),c=b.newContext.bind(b);b.newPage=async a=>page(await n(a));b.newContext=async a=>context(await c(a));return b;};
