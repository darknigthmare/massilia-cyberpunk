'use strict';
/* Habitacles et vitres des véhicules.
 * node tools/v79_cabins.cjs [dossier des .raw de tools/blender/vehicles_cabins.py] [--out=dossier]
 * 1. .raw → city-cabins.s79 (sans dossier : le paquet existant est gardé).
 * 2. city-vehicles et city-beasts : les triangles des vraies vitres passent en fin de chaque niveau et `panes` en donne le nombre,
 *    pour que le jeu les dessine à part. Écrans, feux, hublots et panneaux solaires restent opaques, à l'octet près.
 * 3. Bateaux : les vitres sont posées sur la cloison ; celle-ci est découpée derrière elles. Sans effet la deuxième fois.
 * À relancer après toute reprise des véhicules par v79_blender_pack.cjs, qui retire `panes` des modèles refaits. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),K=require('./v79_sculpt.cjs'),{readRaw,readPack}=require('./v79_blender_pack.cjs'),MO=require('meshoptimizer'),dir=path.join(__dirname,'../art/models'),GLASS=3;
/* Modèles à longues rangées de sièges : davantage de triangles. */
const TRIS={minibus:15000,airBus:15000,ferry:17000,tug:8000,boat:7000},CAB=10000;
/* Bandes de hauteur des vitres sur les bateaux ; avant de la cloison sur les fourgons blindés, dont l'arrière garde des vitres sans tain. */
const BANDS={boat:[[1.2,1.75]],tug:[[1.35,1.9],[2.5,3.25]],ferry:[[1.35,2.25],[2.85,3.55]]},FRONT={prison:.6,riotVan:.6},OPEN=['trike'];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
function open(m){const n=m.v.length/16,P=Array.from({length:n},(_,i)=>[0,1,2].map(q=>m.meta.o[q]+m.v.readUInt16LE(i*16+q*2)/65535*m.meta.s[q])),L=m.meta.lods.map(([s,c])=>Array.from({length:c},(_,i)=>m.ix.readUInt16LE((s+i)*2)));return {P,L,slot:i=>m.v[i*16+6]};}
/* Morceaux de verre d'un niveau, soudés par position. */
function sheets(P,T){const f=new Map(),key=i=>P[i].map(v=>Math.round(v*2000)).join(),root=k=>{while(f.get(k)!==k)k=f.get(k);return k;};for(const i of T){const k=key(i);if(!f.has(k))f.set(k,k);}
  for(let i=0;i<T.length;i+=3){const a=root(key(T[i]));for(const j of [1,2]){const b=root(key(T[i+j]));if(b!==a)f.set(b,a);}}
  const C=new Map();for(let i=0;i<T.length;i+=3){const r=root(key(T[i])),c=C.get(r)||C.set(r,{t:[],lo:[99,99,99],hi:[-99,-99,-99],n:[0,0,0],area:0}).get(r),[a,b,d]=[0,1,2].map(j=>P[T[i+j]]),x=cross(sub(b,a),sub(d,a));c.t.push(T[i],T[i+1],T[i+2]);c.area+=Math.hypot(...x)/2;for(let q=0;q<3;q++){c.n[q]+=x[q];for(const p of [a,b,d]){c.lo[q]=Math.min(c.lo[q],p[q]);c.hi[q]=Math.max(c.hi[q],p[q]);}}}
  return [...C.values()].map(c=>({...c,n:unit(c.n),mid:c.lo.map((v,q)=>(v+c.hi[q])/2)}));}
function isWindow(name,c){if(c.area<.006)return false;if(BANDS[name])return Math.abs(c.n[1])<.5&&BANDS[name].some(([a,b])=>c.mid[1]>a&&c.mid[1]<b)&&Math.max(...sub(c.hi,c.lo))>.2;if(FRONT[name]!==undefined)return c.mid[2]>FRONT[name];return true;}
/* Contour convexe d'une vitre dans son plan, ramené à huit sommets. */
function outline(c,P){const n=c.n,u=unit(cross([0,1,0],n)),w=cross(n,u),o=c.mid,d=Math.max(...c.t.map(i=>dot(sub(P[i],o),n))),q=c.t.map(i=>[dot(sub(P[i],o),u),dot(sub(P[i],o),w)]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),side=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
  const half=L=>{const h=[];for(const p of L){while(h.length>1&&side(h.at(-2),h.at(-1),p)<=1e-7)h.pop();h.push(p);}h.pop();return h;};let H=[...half(q),...half([...q].reverse())];while(H.length>8){let k=0,b=1e9;H.forEach((p,i)=>{const a=Math.abs(side(H.at(i-1),H[(i+1)%H.length],p));if(a<b){b=a;k=i;}});H.splice(k,1);}
  return {n,u,w,o,d,H,side};}
/* Retire d'une cloison ce que la vitre recouvre ; les sommets neufs sont interpolés sur le triangle d'origine. */
function carve(T,holes,A,slot){let out=T;const seen=new Map();for(const h of holes){const next=[];for(let i=0;i<out.length;i+=3){const t=[out[i],out[i+1],out[i+2]],p=t.map(j=>A[j].p),nn=unit(cross(sub(p[1],p[0]),sub(p[2],p[0]))),q=p.map(a=>[dot(sub(a,h.o),h.u),dot(sub(a,h.o),h.w),dot(sub(a,h.o),h.n)-h.d]);
      if(slot(t[0])===GLASS||Math.abs(dot(nn,h.n))<.96||q.some(a=>a[2]<-.075||a[2]>.004)){next.push(...t);continue;}
      let poly=q.map((a,k)=>({x:a[0],y:a[1],b:[+(k===0),+(k===1),+(k===2)]}));const parts=[];const cut=(L,a,b,keep)=>{const o=[],s=L.map(v=>h.side(a,b,[v.x,v.y])*keep);L.forEach((v,k)=>{const j=(k+1)%L.length,z=L[j];if(s[k]>=0)o.push(v);if(s[k]>=0!==s[j]>=0){const r=s[k]/(s[k]-s[j]);o.push({x:v.x+(z.x-v.x)*r,y:v.y+(z.y-v.y)*r,b:v.b.map((x,g)=>x+(z.b[g]-x)*r)});}});return o;};
      for(let k=0;k<h.H.length&&poly.length>2;k++){const a=h.H[k],b=h.H[(k+1)%h.H.length],o=cut(poly,a,b,-1);if(o.length>2)parts.push(o);poly=cut(poly,a,b,1);}
      if(poly.length<3){next.push(...t);continue;}
      for(const L of parts){const id=L.map(v=>{const k=v.b.findIndex(x=>x>1-1e-6);if(k>=0)return t[k];const mix=f=>[0,1,2].map(g=>v.b.reduce((s,x,j)=>s+x*f(A[t[j]])[g],0));const a={p:mix(a=>a.p),n:unit(mix(a=>a.n)),ao:v.b.reduce((s,x,j)=>s+x*A[t[j]].ao,0),src:A[t[0]].src},id=[...a.p.map(x=>Math.round(x*3000)),...a.n.map(x=>Math.round(x*12)),slot(t[0])].join();if(!seen.has(id)){seen.set(id,A.length);A.push(a);}return seen.get(id);});for(let k=1;k+1<id.length;k++){const [a,b,c]=[id[0],id[k],id[k+1]],e=cross(sub(A[b].p,A[a].p),sub(A[c].p,A[a].p));if(Math.hypot(...e)>2e-7)next.push(a,b,c);}}}out=next;}return out;}
/* Rend le modèle avec ses vitres rangées en fin de niveau. */
function glaze(m){const {P,L,slot}=open(m),name=m.name,done=!!m.meta.panes,carved=BANDS[name]&&!done;let V=m.v,holes=[];const A=carved?P.map((p,i)=>({p,n:[8,9,10].map(k=>m.v.readInt8(i*16+k)/127),ao:m.v[i*16+7],src:i})):null;
  const pick=T=>{const g=[];for(let i=0;i<T.length;i+=3)if(slot(T[i])===GLASS)g.push(T[i],T[i+1],T[i+2]);return sheets(P,g).filter(c=>isWindow(name,c));};
  if(carved)holes=pick(L[0]).map(c=>outline(c,P));
  const panes=[],out=L.map((T,l)=>{const W=pick(T).flatMap(c=>c.t),key=new Set();for(let i=0;i<W.length;i+=3)key.add(W[i]+','+W[i+1]+','+W[i+2]);let rest=[];for(let i=0;i<T.length;i+=3)if(!key.has(T[i]+','+T[i+1]+','+T[i+2]))rest.push(T[i],T[i+1],T[i+2]);if(carved&&l<2)rest=carve(rest,holes,A,i=>slot(A[i].src));panes.push(W.length);return [...rest,...W];});
  if(carved){const extra=Buffer.alloc((A.length-P.length)*16);for(let i=P.length;i<A.length;i++){const a=A[i],b=(i-P.length)*16;m.v.copy(extra,b,a.src*16,a.src*16+16);for(let q=0;q<3;q++){extra.writeUInt16LE(Math.max(0,Math.min(65535,Math.round((a.p[q]-m.meta.o[q])/m.meta.s[q]*65535))),b+q*2);extra.writeInt8(Math.round(a.n[q]*127),b+8+q);}extra[b+7]=Math.round(a.ao);}V=Buffer.concat([m.v,extra]);if(A.length>65535)throw Error(name+' : trop de sommets '+A.length);}
  if(!panes[0])return m;const lods=[];let at=0;for(const T of out){lods.push([at,T.length]);at+=T.length;}const ix=Buffer.alloc(at*2);out.flat().forEach((v,i)=>ix.writeUInt16LE(v,i*2));console.log(name.padEnd(12),'vitres',panes.map(v=>v/3).join('/'),carved?`cloison : ${holes.length} baies, +${A.length-P.length} sommets`:'');return {name,v:V,ix,meta:{...m.meta,lods,panes}};}
module.exports={glaze,BANDS,TRIS,CAB};
if(require.main===module)(async()=>{await MO.MeshoptSimplifier.ready;MO.MeshoptSimplifier.useExperimentalFeatures=true;const src=process.argv.slice(2).find(a=>!a.startsWith('--')),dest=process.argv.find(a=>a.startsWith('--out='))?.slice(6)||dir,out={};
  if(src){const L=[];for(const f of fs.readdirSync(src).filter(f=>f.endsWith('-in.raw')).sort()){const {h,ao,m}=readRaw(path.join(src,f)),name=h.name.replace(/-in$/,''),{tris,...info}=h.info;L.push(K.pack(name,m,ao,{lods:[1,.26,.06],tris:TRIS[name]||CAB,error:TRIS[name]>14000?.011:.0075,info}));}out['city-cabins.s79']=K.write(path.join(dest,'city-cabins.s79'),'city',L);}
  for(const pack of ['vehicles','beasts']){const f=`city-${pack}.s79`,old=readPack(path.join(dir,f)),L=old.meshes.map(m=>({...m,v:Buffer.from(m.v),ix:Buffer.from(m.ix)})).map(m=>(pack==='vehicles'?!OPEN.includes(m.name)&&!m.meta.bike&&!/^wheel|^rotor/.test(m.name):m.name==='door')?glaze(m):m);out[f]=K.write(path.join(dest,f),old.kind,L,old.extra);}
  if(dest!==dir)return;const mf=path.join(dir,'manifest.json'),man=JSON.parse(fs.readFileSync(mf,'utf8'));for(const f in out){man.files[f]={bytes:out[f].length,sha256:crypto.createHash('sha256').update(out[f]).digest('hex')};if(!man.sculpted.files.includes(f))man.sculpted.files.push(f);}man.sculpted.files.sort();man.files=Object.fromEntries(Object.entries(man.files).sort(([a],[b])=>a<b?-1:1));fs.writeFileSync(mf,JSON.stringify(man,null,1)+'\n');
})().catch(e=>{console.error(e);process.exit(1);});
