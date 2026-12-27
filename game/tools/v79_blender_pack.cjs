'use strict';
/* Maillages faits sous Blender (tools/blender, fichiers .raw) → paquet .s79 du jeu, avec niveaux de détail.
 * node tools/v79_blender_pack.cjs <paquet> <dossier .raw> [--out=dossier] [--budget=paquet.json]
 * Les modèles du paquet existant sans .raw correspondant sont gardés à l'octet près ; `info` complète leurs réglages. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),K=require('./v79_sculpt.cjs'),MO=require('meshoptimizer'),dir=path.join(__dirname,'../art/models');
function readRaw(file){const b=fs.readFileSync(file),n=b.readUInt32LE(0),h=JSON.parse(b.subarray(4,4+n));let at=4+n;const f=(T,k)=>{const a=new T(b.buffer.slice(b.byteOffset+at,b.byteOffset+at+k*4));at+=k*4;return a;},v=h.v;
  const p=f(Float32Array,v*3),nn=f(Float32Array,v*3),ao=f(Float32Array,v),j=f(Float32Array,v*3),s=f(Uint32Array,v),idx=f(Uint32Array,h.i);return {h,ao,m:{p,n:nn,s,idx,w:i=>[j[i*3],j[i*3+1],j[i*3+2]]}};}
function readPack(file){const b=fs.readFileSync(file),n=b.readUInt32LE(4),h=JSON.parse(b.subarray(8,8+n)),at=8+n+(4-(8+n)%4)%4,V=at+h.blocks.v[1],I=at+h.blocks.i[1],{kind,meshes,blocks,...extra}=h;
  return {kind,extra,meshes:Object.entries(meshes).map(([name,{v,i,...meta}])=>({name,meta,v:b.subarray(V+v[0]*16,V+(v[0]+v[1])*16),ix:b.subarray(I+i[0]*2,I+(i[0]+i[1])*2)}))};}
/* Triangles des trois niveaux ; `error` : écart admis, en part de la taille du modèle. */
const BUDGET={vehicles:{lods:[1,.22,.05],tris:42000,error:.0026,share:.8},weapons:{lods:[1,.3,.06],tris:32000,error:.0016},people:{lods:[1,.28,.07],tris:14000,error:.0045},creatures:{lods:[1,.25,.06],tris:24000,error:.0015},beasts:{lods:[1,.25,.06],tris:24000,error:.0015},furniture:{lods:[1,.3,.09],tris:5000,error:.004}};
/* Provenance écrite dans le manifeste. */
const NOTE='Modèles de la ville construits localement sous Blender par les scripts de tools/blender, puis assemblés par tools/v79_blender_pack.cjs ; quelques modèles restent issus de tools/v79_sculpt.cjs. Sans IA ni service payant. Corps et têtes de base : « Human Base Meshes » 1.4.1, Blender Studio, CC0, remodelés ; aucun visage ne représente une personne réelle. Véhicules, robots, animaux, armes et vêtements fictifs.';
/* Hauteur de l'œil en visée : axe de la lunette, milieu du viseur ouvert, ou guidon. `glass` : rayon et recul de la lentille arrière. */
function sightOf(m,scope){const L=[];for(let i=0;i<m.s.length;i++)if(m.s[i]===23)L.push([m.p[i*3],m.p[i*3+1],m.p[i*3+2]]);const f=v=>+v.toFixed(4);if(!L.length)return {};
  const z=Math.min(...L.map(p=>p[2])),R=L.filter(p=>p[2]<z+.008),y=R.map(p=>p[1]),a=Math.min(...y),b=Math.max(...y);if((a+b)/2<.03)return {};return {sight:f((a+b)/2),...(scope?{glass:[f((b-a)/2),f(z)]}:{})};}
module.exports={readRaw,readPack,BUDGET,NOTE};
if(require.main===module)(async()=>{await MO.MeshoptSimplifier.ready;MO.MeshoptSimplifier.useExperimentalFeatures=true;
  const [pack,src]=process.argv.slice(2).filter(a=>!a.startsWith('--')),dest=process.argv.find(a=>a.startsWith('--out='))?.slice(6)||dir,name=`city-${pack}.s79`,old=fs.existsSync(path.join(dir,name))?readPack(path.join(dir,name)):{kind:'city',meshes:[],extra:{}},got=new Map(old.meshes.map(m=>[m.name,m])),B=BUDGET[pack];
  for(const f of fs.readdirSync(src).filter(f=>f.endsWith('.raw')).sort()){const {h,ao,m}=readRaw(path.join(src,f)),prev=got.get(h.name),{o,s,lods,panes,...keep}=prev?.meta||{},{tris,strands,...info}=h.info;got.set(h.name,K.pack(h.name,m,ao,{...B,...(tris?{tris:Math.round(tris*(B.share||1))}:{}),strands,info:{...keep,...info,...(pack==='weapons'?sightOf(m,info.scope):{})}}));}
  const out=K.write(path.join(dest,name),old.kind,[...got.values()].map(q=>({...q,v:Buffer.from(q.v),ix:Buffer.from(q.ix)})),old.extra);if(dest!==dir)return;
  const mf=path.join(dir,'manifest.json'),man=JSON.parse(fs.readFileSync(mf,'utf8'));man.files[name]={bytes:out.length,sha256:crypto.createHash('sha256').update(out).digest('hex')};man.files=Object.fromEntries(Object.entries(man.files).sort(([a],[b])=>a<b?-1:1));man.sculpted.files=Object.keys(man.files).filter(n=>n.startsWith('city-'));man.sculpted.note=NOTE;fs.writeFileSync(mf,JSON.stringify(man,null,1)+'\n');
})().catch(e=>{console.error(e);process.exit(1);});
