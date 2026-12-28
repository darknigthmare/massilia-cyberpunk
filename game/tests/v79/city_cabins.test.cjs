'use strict';
// Vehicle windows and cabins: pane ranges, fitted interiors, drivers, quality fallback. No WebGL here.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const D='../../src/v79/',M=require(D+'city-models.js'),EN=require(D+'venue-engine.js'),Q=require(D+'city-engine.js').QUALITY,art=path.join(__dirname,'../../art/models');
const file=n=>{const b=fs.readFileSync(path.join(art,n));return EN.parseModel(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));},P=Object.fromEntries([...M.PACKS,M.CABINS].map(n=>[n,file('city-'+n+'.s79')])),V=P.vehicles.meshes,K=P.cabins.meshes,GLASS=M.SLOT.glass;
const clips={};{const c=file('clips.s79');for(const [k,q] of Object.entries(c.clips))clips[k]={...q,q:c.data['q_'+k],p:c.data['p_'+k]};}for(const r of Object.values(P.people.rigs)){r.inverse=Float32Array.from(r.inverse);r.offsets=Float32Array.from(r.offsets);}
const closed=Object.keys(V).filter(k=>!V[k].bike&&k!=='trike'&&!/^wheel|^rotor/.test(k)),OPEN=['streetBike','courierBike','cruiserBike','offroadBike','policeBike','trike'];
const scene=(o={},packs=P)=>{const s=M.stage({packs,clips,heads:new Map()});s.begin({dt:.03,eye:[0,1.7,0],night:0,glass:44,...o});return s;},pose=(x,z)=>({right:[1,0,0],up:[0,1,0],forward:[0,0,1],x,height:0,z});
const names=(s,f)=>s.take().list.filter(f);

test('windows: every closed vehicle and its cabin exist, pane ranges hold glass only, everything else keeps its place',()=>{
  assert(closed.length===28,closed.join());for(const k of closed){const m=V[k];assert(K[k],'cabin '+k);assert.equal(m.panes?.length,3,k);const {v,i}=P.vehicles.data;
    m.lods.forEach(([a,n],l)=>{const w=m.panes[l];assert(w>0&&w%3===0&&w<n*.6,k+' '+l);for(let q=m.i[0]+a+n-w;q<m.i[0]+a+n;q++)if(v[(m.v[0]+i[q])*16+6]!==GLASS)assert.fail(k+' pane slot');});}
  for(const k of OPEN)assert(!V[k].panes&&!K[k],k);for(const k of ['tram','tramMid'])assert(!P.beasts.meshes[k].panes,k);assert(P.beasts.meshes.door.panes);
  /* Les panneaux solaires de la navette restent opaques : du verre subsiste hors des vitres. */
  const m=V.ferry,{v,i}=P.vehicles.data;let kept=0;for(let q=m.i[0]+m.lods[0][0];q<m.i[0]+m.lods[0][0]+m.lods[0][1]-m.panes[0];q++)kept+=v[(m.v[0]+i[q])*16+6]===GLASS;assert(kept>0);
});
test('cabins: inside the body box, driver between floor and roof on the left, wheel in reach, light files',()=>{
  const man=JSON.parse(fs.readFileSync(path.join(art,'manifest.json'),'utf8')),f='city-cabins.s79',b=fs.readFileSync(path.join(art,f));assert.equal(crypto.createHash('sha256').update(b).digest('hex'),man.files[f].sha256);assert(man.sculpted.files.includes(f));assert(b.length<7.8e6,'weight '+b.length);
  for(const k of closed){const m=V[k],c=K[k];for(const q of [0,1,2]){assert(c.o[q]>=m.o[q]-.005,k+' min '+q);assert(c.o[q]+c.s[q]<=m.o[q]+m.s[q]+.005,k+' max '+q);}
    assert.equal(c.lods.length,3);assert(c.lods[0][1]/3<=20000&&c.lods[1][1]/3<=9500,k+' budget');const [x,y,z]=c.hip,w=c.wheel;assert(x>=0&&x<.6,k);assert(c.eye[1]>y+.35&&c.eye[1]<m.o[1]+m.s[1]-.08,k+' eye');assert(c.foot[0]<y&&c.foot[1]>z,k+' foot');
    const d=Math.hypot(w[0]-x,w[1]-y-.45*c.k,w[2]-z);assert(d<.66,k+' wheel '+d);assert(c.k>.6&&c.k<=1,k);
    const {v}=P.cabins.data;let turning=0;for(let q=c.v[0];q<c.v[0]+c.v[1];q++){assert(v[q*16+6]<M.SLOTS);assert(v[q*16+11]<2);turning+=v[q*16+11]===1;}assert(turning>40,k+' steering wheel bone');}
});
test('stage: cabin and clear glass near, plain opaque glass far, in low quality, without the file and from inside the body',()=>{
  for(const kind of closed){const s=scene();s.vehicle(Object.freeze({id:kind,kind,x:5,z:9,heading:0,speed:0,parked:true}),pose(5,9));const L=s.take().list,c=L.find(q=>q.pack==='cabins'),b=L.find(q=>q.name===kind&&q.pack==='vehicles');assert(c?.inside&&c.ghost,kind);assert(b.clear>.9,kind);assert(!L.some(q=>q.body),kind+' parked and empty');}
  const only=(o,x=0,z=8,packs)=>{const s=scene(o,packs);s.vehicle({id:'a',kind:'sedan',x,z,heading:0,speed:5,ai:true},pose(x,z));return s.take().list;};
  for(const L of [only({glass:Q.basse.glass}),only({},0,60),only({},0,8,{...P,cabins:undefined}),only({eye:[0,.9,8]})]){assert(L.some(q=>q.name==='sedan'));assert(!L.some(q=>q.pack==='cabins'||q.clear||q.body));}
  assert.equal(Q.basse.glass,0);assert(Q.moyenne.glass>0&&Q.moyenne.glass<Q.haute.glass);
  {const s=scene();s.door('p',1);s.vehicle({id:'p',kind:'sedan',x:0,z:8,heading:0,speed:0,parked:true},pose(0,8));assert(s.take().list.find(q=>q.name==='door').clear>.9,'open door shares the glass');}
  /* Fondu continu : l'opacité rejoint 1 avant que le niveau lointain ne prenne le relais. */
  let last=1;for(let z=20;z<48;z+=.5){const q=only({},0,z).find(q=>q.name==='sedan'),a=q.clear||0;assert(a<=last+1e-9&&last-a<.06,'fade at '+z);if(q.lod===2)assert.equal(a,0);last=a;}assert.equal(last,0);
});
test('drivers: seated when the car runs, hands on the rim, gone when parked or wrecked, at most five',()=>{
  const run=o=>{const s=scene();s.vehicle(Object.freeze({id:'c',kind:'sedan',x:2,z:6,heading:0,speed:0,...o}),pose(2,6));return s.take().list.filter(q=>q.body);};
  assert(run({speed:6,ai:true}).length>3);assert(run({ai:true}).length>3,'waiting at a light');assert.equal(run({parked:true,ai:true}).length,0);assert.equal(run({ai:true,disabled:true}).length,0);
  for(const q of run({speed:6})){assert([...q.root,...q.bones].every(Number.isFinite),q.name);assert(q.dry&&q.ghost);assert(!/backpack|satchel/.test(q.name));}
  const s=scene();for(let i=0;i<12;i++)s.vehicle({id:'f'+i,kind:'hatch',x:i-6,z:8,heading:0,speed:5,ai:true},pose(i-6,8));assert.equal(new Set(names(s,q=>q.body).map(q=>q.root)).size,5);
});
test('driving seat: the eye of the driver lands on the game camera, vehicle untouched, nothing in low quality',()=>{
  for(const kind of closed){const s=scene({eye:[3,1.5,4]}),v=Object.freeze({id:'moi',kind,x:3,z:4,heading:.7,speed:8,steering:.2});assert(s.cockpit(v,null),kind);const L=s.take().list,b=L.find(q=>q.name===kind&&q.pack==='vehicles'),e=M.point(b.root,K[kind].eye);assert(Math.hypot(e[0]-3,e[1]-1.5,e[2]-4)<.08,kind);assert.equal(b.clear,1);assert(b.cabin&&b.ghost);assert(!L.some(q=>q.person||/-face|-crop|-helmet/.test(q.name)),kind+' no head in front of the camera');}
  assert.equal(scene({glass:0}).cockpit({id:'m',kind:'sedan',x:0,z:0},null),false);assert.equal(scene().cockpit({id:'m',kind:'streetBike',x:0,z:0},null),false);
});
test('runtime: the driving seat follows the real camera, not names closed inside the v0.44 parent, and cabins stay optional',()=>{
  const src=fs.readFileSync(path.join(__dirname,D+'city-runtime.js'),'utf8'),f=src.slice(src.indexOf('function poste('),src.indexOf('const level2='));
  assert(f.includes('s.driving')&&f.includes('c.x-v.x'));assert(src.includes('if(own&&X.aboard)return true;'),'cabin and clipped body are never drawn together');assert(!/G\('(V44|v44)/.test(f),'names closed inside the parent are never visible');
  assert(!M.PACKS.includes(M.CABINS),'a missing cabin file must not stop the other models');
});
