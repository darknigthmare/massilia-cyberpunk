'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const D=path.join(__dirname,'../../src/v79/');require(D+'venue-look.js');const EN=require(D+'venue-engine.js');const Models=require(D+'city-models.js'),Moves=require(D+'city-moves.js'),Life=require(D+'city-life.js');
const art=path.join(__dirname,'../../art/models'),bin=n=>{const b=fs.readFileSync(path.join(art,n+'.s79'));return EN.parseModel(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));};
const packs={};for(const n of Models.PACKS){const m=bin('city-'+n);if(m.rigs)for(const k in m.rigs){m.rigs[k].inverse=Float32Array.from(m.rigs[k].inverse);m.rigs[k].offsets=Float32Array.from(m.rigs[k].offsets);}packs[n]=m;}
const cm=bin('clips'),clips={};for(const [k,q] of Object.entries(cm.clips))clips[k]={...q,q:cm.data['q_'+k],p:cm.data['p_'+k]};const all=Moves.extend(clips,packs.people.rigs.A);
const stage=()=>Models.stage({packs,clips:all,heads:new Map()}),begin=(s,o={})=>s.begin({dt:.1,eye:[0,1.7,6],night:0,calm:false,...o});
const run=(s,n,f,o)=>{let out;for(let i=0;i<n;i++){begin(s,o);f(i);out=s.take();}return out;};
test('moves: every move bakes to unit quaternions, finite hips, and never replaces an original clip',()=>{
  for(const n of Moves.NAMES){const c=all[n];assert(c,n);assert(c.frames>1&&c.fps>0,n);assert.equal(c.q.length,c.frames*96,n);
    for(let i=0;i<c.q.length;i+=4){const l=Math.hypot(c.q[i],c.q[i+1],c.q[i+2],c.q[i+3])/32767;assert(Math.abs(l-1)<.01,n+' '+l);}assert([...c.p].every(Number.isFinite),n);}
  for(const k in clips)assert.equal(all[k],clips[k],k);
});
test('beasts: every canon beast given a model animates with finite matrices; swimmers cast no ground blob',()=>{
  const s=stage();for(const id of ['B01','B02','B03','B04','B05','B06','B07','B08','B09','B11','B13','B14','B15','B18','B19','B20']){const o=run(s,6,i=>assert.equal(s.creature(id,{id,x:i*.1,z:0,heading:.4},0),true,id));assert(o.list.length>=1,id);
    for(const q of o.list){assert(q.root.every(Number.isFinite),id);assert(q.bones.every(Number.isFinite),id);}if(['B06','B13','B14','B18'].includes(id))assert.equal(o.blobs.length,0,id);}
  assert.equal(s.creature('B99',{id:'x',x:0,z:0},0),false);
});
test('units: a hit flinches, a loss collapses in under two seconds, lights go out, nothing is drawn in calm mode as smoke',()=>{
  const s=stage(),q={id:'g',kind:'security',hostile:true,x:0,z:0,heading:0},root=n=>run(s,n.length,i=>s.robot(q,0,n[i])).list.find(k=>k.name==='guard');
  const up=root(Array(4).fill({hit:0})),down=root(Array(20).fill({hit:1,down:true}));assert(up.lamps[0]===1);assert.deepEqual(down.lamps,[0,0,0,0]);assert(down.root[7]<up.root[7]-.2,'the body sinks');
  const calm=run(s,4,()=>s.robot(q,0,{hit:1,down:true}),{calm:true});assert(!calm.puffs.length&&!calm.list.some(k=>k.name==='spark'));
});
test('weapon in hand: aiming centres it, sprint and draw lower it, and the drawing never returns a changed aim',()=>{
  const s=stage(),cam=Object.freeze({x:0,y:1.6,z:0,yaw:0,pitch:0}),at=o=>{let r;run(s,1,()=>{r=s.weapon('smg',cam,o);});return s.take().list.at(-1).root;};
  const hip=at({}),ads=at({ads:1}),run_=at({sprint:1}),draw=at({draw:1});assert(Math.abs(ads[3])<Math.abs(hip[3])*.3);assert(ads[7]>hip[7]);assert(draw[7]<hip[7]);assert(run_[7]<hip[7]);assert(at({side:-1})[3]*hip[3]<0);
});
test('tram: estimated axis follows the nearest named street, serves its platform, waits for people and leaves',()=>{
  const line=(name,c,h='residential')=>({properties:{highway:h,name,canonical_id:'way/'+name,'soma:metricGeometry':{type:'LineString',coordinates:c}}});
  const rec={boundsL93:[0,0,250,250],featureCollection:{features:[line('Rue A',[[20,120],[230,120]]),line('Rue courte',[[100,128],[110,128]]),line('Rue loin',[[20,200],[230,200]]),line('Tunnel',[[20,126],[230,126]],'trunk')]}};
  const L=Life.tramLine(rec,{id:'t',name:'Arrêt',metric:[120,126]});assert.equal(L.street,'Rue A');assert.equal(L.estimated,true);assert(Math.abs(L.length-210)<1e-6);assert(Math.abs(L.stop-100)<1);
  const p=Life.pointAt(L,L.stop);assert(Math.abs(p.x-(-5))<1);assert(Math.abs(p.z-(125-123.6))<.2,'shifted towards the platform, not onto it: '+p.z);
  assert.equal(Life.tramLine(rec,{metric:[120,60]}),null);assert.equal(Life.tramLine({},{metric:[0,0]}),null);
  const T=Life.newTram(0);let t=0,dwell=0;while(!T.gone&&t<200){Life.stepTram(L,T,.05);t+=.05;if(T.served&&T.wait>0)dwell+=.05;assert(T.v<=Life.CFG.speed+1e-9);}assert(T.gone&&t<120);assert(dwell>10&&dwell<12);
  const B=Life.newTram(0),me=Life.pointAt(L,60);for(let i=0;i<1200;i++)Life.stepTram(L,B,.05,[[me.x,me.z,.5]]);assert(B.held);assert(B.s<58,'stops before the person: '+B.s);for(let i=0;i<200;i++)Life.stepTram(L,B,.05,[]);assert(B.s>60,'moves again once clear');
  for(const c of Life.trainCars(L,B))assert(Number.isFinite(c.x+c.z+c.heading));
});
test('watch: reads units without writing them; hit, shot and fall appear once; bodies expire and follow the zone',()=>{
  const W=Life.watch(),q=Object.freeze({id:'a',health:50,attackClock:0,v32Role:'rifle'});let s=W.state(q,0);assert.equal(s.down,false);assert.equal(s.hit,0);
  s=W.state({...q,health:30},1);assert.equal(s.hit,1);assert.deepEqual(s.shot,['hit',1]);s=W.state({...q,health:30,attackClock:2},2);assert(s.strike>.9);
  const z={},dead={...q,health:0};assert.equal(W.fallen([q],z,3).length,0);W.state(q,3);assert.equal(W.fallen([dead],z,4).length,1);assert.equal(W.fallen([],z,20).length,1);assert.equal(W.fallen([],z,4+Life.CFG.body+1).length,0);
  assert.equal(W.fallen([{id:'never',health:0}],z,5).length,0,'already dead when first met: no body invented');
  W.state(q,60);W.fallen([dead],z,61);assert.equal(W.fallen([],{},62).length,0);
});
