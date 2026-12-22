'use strict';
// Arcade venues (engine, rooms, runtime, arcade-fx): pure parts, run in Node.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const GAME=path.join(__dirname,'../..'),SRC=path.join(GAME,'src/v79'),MODELS=path.join(GAME,'art/models');
const EN=require(path.join(SRC,'venue-engine.js')),RM=require(path.join(SRC,'venue-rooms.js')),V=require(path.join(SRC,'venue-runtime.js')),FX=require(path.join(SRC,'arcade-fx.js')),
  P=require(path.join(SRC,'places-runtime.js')),AR=require(path.join(SRC,'arcade-runtime.js')),I=require(path.join(SRC,'i18n-runtime.js'));
const plan=k=>{const d=P.INTERIORS.find(q=>q.id===k);return [d,P.layout(d,12)];};
const file=n=>{const b=fs.readFileSync(path.join(MODELS,n));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
const cast=[...V.CAST.map(c=>c.id),...Object.values(V.STAFF).map(s=>s.model)];

for(const kind of V.ROOMS)test(`${kind}: the drawn room follows the plan, is finite and fits the budgets`,()=>{
  const [def,L]=plan(kind),r=RM.build(def,L);
  assert.equal(r.mesh.length%EN.STRIDE,0);assert(r.mesh.every(Number.isFinite));assert(r.glass.every(Number.isFinite));
  assert(r.triangles<200000,'triangles '+r.triangles);assert(r.lights.length<170);
  for(let i=0;i<r.mesh.length;i+=EN.STRIDE){assert(Math.abs(r.mesh[i])<=def.w/2+.2&&Math.abs(r.mesh[i+2])<=def.h/2+.2,'inside the walls');assert(r.mesh[i+1]>-.05&&r.mesh[i+1]<=RM.HEIGHT+.2);}
  for(const m of L.machines)if(!m.serie)assert(r.art.includes('borne-'+m.id)||r.screens.includes(m.id),m.id);
  for(const a of r.art)if(!a.startsWith('texte:'))assert(fs.existsSync(path.join(GAME,'art/illustrations',a+'.webp')),'image '+a);
  for(const s of r.screens)assert(AR.PLAYABLE.includes(s),s);
  for(const n of Object.keys(r.props))assert(fs.existsSync(path.join(MODELS,n+'.s79')),n);
  for(const m of r.movers)assert(r.parts[m.part]?.length,m.part);
});
test('what is seen is what stops: a machine stays inside its collision footprint',()=>{
  for(const kind of V.ROOMS){const [def,L]=plan(kind);
    for(const m of L.machines){const one=RM.build(def,{...L,machines:[m],solids:[],balls:[],staff:L.staff}),none=RM.build(def,{...L,machines:[],solids:[],balls:[],staff:L.staff});
      const key=(a,i)=>a.slice(i,i+3).join(),shell=new Set();for(let i=0;i<none.mesh.length;i+=EN.STRIDE)shell.add(key(none.mesh,i));
      const side=Math.abs(Math.sin(m.face))>.5,a=(side?m.size[1]:m.size[0])/2+.3,b=(side?m.size[0]:m.size[1])/2+.3;
      for(let i=0;i<one.mesh.length;i+=EN.STRIDE)if(!shell.has(key(one.mesh,i)))assert(Math.abs(one.mesh[i]-m.x)<=a&&Math.abs(one.mesh[i+2]-m.z)<=b,`${m.id} (${m.kind}) overflows at ${one.mesh[i]-m.x},${one.mesh[i+2]-m.z}`);}}
});
test('light volume: lit under a lamp, darker behind a piece of furniture, finite',()=>{
  const bake=occluders=>EN.bake({size:[8,3,8],origin:[-4,0,-4],cell:[.5,.5,.5],lights:[{p:[-2,1,0],c:[4,4,4],range:7}],occluders});
  const v=bake([[0,0,-1.5,.5,3,1.5]]),open=bake([]),at=(v,x,z)=>v.sh[0][4*(Math.floor((x+4)*2)+v.nx*(2+v.ny*Math.floor((z+4)*2)))];
  assert(v.sh.every(a=>a.every(Number.isFinite)));assert(at(open,1.6,0)>at(v,1.6,0)*1.4,'shadow behind the furniture');assert(at(v,-1,0)>at(v,1.6,0)*5);
  assert(Math.abs(at(open,-3,0)/at(v,-3,0)-1)<.15,'the lit side is unchanged');
});
test('every character: same 24 joints, normalized weights, valid indices, three levels of detail',()=>{
  const C=EN.parseModel(file('clips.s79'));assert.equal(C.joints.length,24);
  for(const id of cast){const m=EN.parseModel(file(id+'.s79')),n=m.data.pos.length/4;assert.deepEqual(m.joints,C.joints,id);
    assert.equal(m.lods.length,3);assert(m.lods[0][1]/3<=20500&&m.lods[2][1]/3<=3000,id);assert(m.data.index.every(i=>i<n));assert(m.data.joints.every(j=>j<24));
    for(let i=0;i<n;i+=37)assert.equal(m.data.weights.slice(i*4,i*4+4).reduce((a,b)=>a+b,0),255);assert(m.height>1.55&&m.height<1.9,'adult height '+id);
    for(const e of ['-base.webp','-detail.webp'])assert(fs.existsSync(path.join(MODELS,id+e)));}
});
test('every clip keeps every character upright, feet near the floor',()=>{
  const C=EN.parseModel(file('clips.s79'));
  for(const id of cast){const m=EN.parseModel(file(id+'.s79')),D=m.data,skel={parents:m.parents,offsets:D.offsets,inverse:D.inverse,hips:m.hips,head:m.head,hipHeight:m.hipHeight},B=new Float32Array(24*12);
    const of=names=>{const r=[],js=names.map(x=>m.joints.indexOf(x));for(let i=0;i<D.pos.length/4;i++)if(js.includes(D.joints[i*4])&&D.weights[i*4]>150)r.push(i);return r.filter((_,i)=>i%11===0);};
    const H=of(['Head']),F=of(['LeftFoot','RightFoot','LeftToeBase','RightToeBase']);assert(H.length&&F.length,id);
    const y=L=>{let s=0;for(const i of L){const p=[0,1,2].map(k=>m.boxO[k]+D.pos[i*4+k]/65535*m.boxS[k]);for(let w=0;w<4;w++){const j=D.joints[i*4+w]*12;s+=D.weights[i*4+w]/255*(B[j+4]*p[0]+B[j+5]*p[1]+B[j+6]*p[2]+B[j+7]);}}return s/L.length;};
    for(const [k,c] of Object.entries(C.clips))for(let t=0;t<c.frames;t+=9){EN.skinMatrices(skel,EN.samplePose({...c,q:C.data['q_'+k],p:C.data['p_'+k]},t/c.fps,24),B,0);const h=y(H),f=y(F);assert(h>m.height*.72,`${id}/${k}: head at ${h.toFixed(2)}`);assert(f>-.08&&f<.32,`${id}/${k}: feet at ${f.toFixed(2)}`);}}
});
test('guests: adults with a role, two lines, a tip on a machine of their own room, clear of machines and points',()=>{
  for(const c of V.CAST){assert(c.role&&c.lines.length===2);const [def,L]=plan(c.room);assert(L.machines.some(m=>m.id===c.tip[0]||(c.tip[0]==='mur-de-gacha'&&m.kind==='gacha')),c.id+' tip '+c.tip[0]);
    const segs=c.walk?c.walk.map((p,i)=>[p,c.walk[(i+1)%c.walk.length]]):[[[c.x,c.z],[c.x,c.z]]];
    for(const [a,b] of segs)for(let k=0;k<=40;k++){const x=a[0]+(b[0]-a[0])*k/40,z=a[1]+(b[1]-a[1])*k/40;assert(Math.abs(x)<def.w/2-.8&&Math.abs(z)<def.h/2-.8);
      for(const s of L.solids)assert(Math.abs(x-s.x)>s.w/2+.25||Math.abs(z-s.z)>s.d/2+.25,`${c.id} crosses ${s.tag} at ${x.toFixed(1)},${z.toFixed(1)}`);
      if(!c.walk)for(const p of L.points)assert(Math.hypot(x-p.x,z-p.z)>1.1,`${c.id} stands on ${p.key}`);}}
  for(const w of V.CAST.filter(c=>c.walk))for(const g of V.CAST)if(g.room===w.room&&!g.walk)w.walk.forEach((a,i)=>{const b=w.walk[(i+1)%w.walk.length];for(let k=0;k<=60;k++)assert(Math.hypot(a[0]+(b[0]-a[0])*k/60-g.x,a[1]+(b[1]-a[1])*k/60-g.z)>1.2,`${w.id} walks through ${g.id}`);});
  assert.equal(V.guests('arcade').length+V.guests('capture').length,V.CAST.length);assert.equal(V.guests('bar').length,0);
});
test('walker: goes round its path, stops in front of the player and turns to them',()=>{
  const path=[[0,0],[4,0],[4,3]],w={x:0,z:0,yaw:0,leg:1,wait:0};let far=0;for(let i=0;i<900;i++){V.stepWalker(w,path,.05,{x:50,z:50});far=Math.max(far,Math.hypot(w.x,w.z));}assert(far>4.9);
  const b={x:1,z:0,yaw:0,leg:1,wait:0},x=b.x;for(let i=0;i<60;i++)V.stepWalker(b,path,.05,{x:2,z:0});assert.equal(b.x,x);assert(Math.abs(b.yaw-Math.PI/2)<.05);
});
test('adaptive quality: goes down when slow, up only when fast, never out of the ladder nor back and forth',()=>{
  let s={step:3,hold:0};for(let i=0;i<20;i++)s=V.adapt(s.step,60,s.hold);assert.equal(s.step,0);
  s={step:0,hold:0};for(let i=0;i<20;i++)s=V.adapt(s.step,8,s.hold);assert.equal(s.step,V.LADDER.length-1);
  s={step:5,hold:0};let turns=0,was=5;for(let i=0;i<40;i++){s=V.adapt(s.step,s.step>3?40:10,s.hold);if(s.step!==was)turns++;was=s.step;}assert(turns<22);
  assert.deepEqual(V.normalize({quality:'x'}),{v:1,quality:'auto'});assert.deepEqual(V.normalize(null),{v:1,quality:'auto'});
});
test('arcade image: deterministic, bounded, still with reduced motion, and only dresses mid-size bright shapes',()=>{
  const run=still=>{const f=FX.create(9);for(let i=0;i<60;i++){f.event('gain',{still});f.event('reussite',{still});f.update(.016);}return f;};
  assert.deepEqual(run(false).parts,run(false).parts);assert(run(false).parts.length<=FX.LIMIT);assert.equal(run(true).parts.length,0);assert.deepEqual(run(true).offset(),[0,0]);
  const f=run(false);for(let i=0;i<400;i++)f.update(.05);assert.equal(f.parts.length,0);assert.equal(f.shake,0);assert.equal(f.event('inconnu'),false);
  assert(FX.solid('#e7ba74',40,40,1));assert(!FX.solid('#071016',40,40,1));assert(!FX.solid('#e7ba74',1280,720,1));assert(!FX.solid('#e7ba7444',40,40,1));assert(!FX.solid('#e7ba74',200,4,1));
});
test('sources: no storage, no parent anchor, no recorded sound; every string has an English version',()=>{
  for(const n of ['venue-engine','venue-rooms','venue-runtime','arcade-fx']){const s=fs.readFileSync(path.join(SRC,n+'.js'),'utf8');for(const bad of ['localStorage','sessionStorage','indexedDB','new Audio(','</'+'script','function interact(','function nearest(','function announce(','id="pause"'])assert(!s.includes(bad),n+' '+bad);}
  assert(!fs.readFileSync(path.join(SRC,'arcade-fx.js'),'utf8').includes('Math.random'));
  globalThis.__SOMA_I18N79__=I;require(path.join(SRC,'i18n-en-venue.js'));
  for(const s of [...V.CAST.flatMap(c=>[c.role,...c.lines,c.tip[1]]),...Object.values(V.LABEL),'client de la salle','Parler de sa tenue','Demander un conseil — Doko Mistral','Jouer à Doko Mistral'])assert.notEqual(I.translate(s,'en'),s,s);
});
