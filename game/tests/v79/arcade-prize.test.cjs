'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const P=require('../../src/v79/arcade-prize.js');
const SRC=fs.readFileSync(path.resolve(__dirname,'../../src/v79/arcade-prize.js'),'utf8');
const ENGINES=['claw3','bridge','ring','pusher','capsule-hikari','capsule-mecha','capsule-memory','ticketlab','stacker','marble','assembly'];
const DT=1/30,MAX=10800;
const ctx=new Proxy(function(){},{get:(t,k)=>k==='measureText'?()=>({width:10}):(k==='createLinearGradient'||k==='createRadialGradient')?()=>({addColorStop(){}}):ctx,set:()=>true,apply:()=>ctx});
const env=(difficulty,seed,extra={})=>({difficulty,seed,training:false,options:{},audio:null,settings:{reduceMotion:false,highContrast:false,volume:.5,speed:3,offsetMs:0},...extra});
function play(id,difficulty,seed,{bot=true,extra}={}){
  const m=P.MODULES[id],g=m.create(env(difficulty,seed,extra));g.start?.();let i=0;
  for(;i<MAX&&!g.finished;i++){if(bot)m.bot(g,DT);g.update(DT);if(i%60===0)g.draw(ctx,1280,720);}
  g.draw(ctx,1280,720);return {g,steps:i,res:g.result()};
}
const validResult=(r,id)=>{
  assert.ok(Number.isInteger(r.score)&&r.score>=0,id+' score');assert.ok(['S','A','B','C','D'].includes(r.rank),id+' rank');
  assert.equal(typeof r.completed,'boolean');assert.equal(typeof r.detail,'string');assert.ok(Array.isArray(r.prizes));
  for(const p of r.prizes){assert.ok(P.PRIZES[p],id+' unknown prize '+p);assert.equal(P.PRIZES[p].engine,id);}
};

test('modules expose the contract API with exactly the mission engine ids',()=>{
  assert.deepEqual(Object.keys(P.MODULES),ENGINES);
  for(const id of ENGINES){const m=P.MODULES[id];assert.equal(m.id,id);assert.equal(m.kind,'arcade');assert.equal(m.controls.length,3);
    assert.equal(typeof m.bot,'function');assert.deepEqual(m.options(),[]);
    const g=m.create(env('normal','x'));for(const f of ['key','pointer','update','draw','result','inspect'])assert.equal(typeof g[f],'function',id+'.'+f);
    assert.equal(g.finished,false);assert.equal(g.reason,'');}
  assert.equal(P.version,'0.79.0');
});

test('PRIZES is frozen, ids are prefixed by their engine and unique, with the requested counts',()=>{
  assert.ok(Object.isFrozen(P.PRIZES));
  const count={};for(const [id,p] of Object.entries(P.PRIZES)){assert.ok(id.startsWith(p.engine+'-'),id);assert.ok(ENGINES.includes(p.engine));assert.ok(p.name);count[p.engine]=(count[p.engine]||0)+1;}
  assert.deepEqual(count,{claw3:6,bridge:4,ring:4,pusher:4,'capsule-hikari':8,'capsule-mecha':8,'capsule-memory':8,ticketlab:3,stacker:2,marble:2,assembly:3});
});

for(const id of ENGINES){
  test(`${id}: bot finishes normal games for t1/t2/t3 with a valid result and ≥ 2/3 completed`,()=>{
    let done=0;
    for(const seed of ['t1','t2','t3']){const {g,steps,res}=play(id,'normal',seed);
      assert.ok(g.finished,`${id}/${seed} not finished`);assert.ok(steps<=MAX);validResult(res,id);
      assert.equal(g.inspect().kind,id);JSON.stringify(g.inspect());if(res.completed)done++;}
    assert.ok(done>=2,`${id}: ${done}/3 completed`);
  });
  test(`${id}: without input the game ends in ≤ 6 simulated minutes (initiation and master)`,()=>{
    for(const d of ['initiation','master']){const {g,steps,res}=play(id,d,'idle',{bot:false});assert.ok(g.finished,`${id}/${d}`);assert.ok(steps<=MAX);validResult(res,id);}
  });
  test(`${id}: deterministic for a given seed, and training keeps no prize`,()=>{
    assert.deepEqual(play(id,'expert','det').res,play(id,'expert','det').res);
    const t=play(id,'normal','t1',{extra:{training:true,settings:{highContrast:true,reduceMotion:true}}}).res;
    assert.deepEqual(t.prizes,[]);assert.equal(t.completed,false);
  });
}

test('difficulty really changes the rules',()=>{
  assert.ok(P.claw3.CLAW3.tries[0]>P.claw3.CLAW3.tries[3]);assert.ok(P.bridge.BRIDGE.gap[0]>P.bridge.BRIDGE.gap[3]);
  assert.ok(P.ring.RING.vx[3]>P.ring.RING.vx[0]);assert.ok(P.pusher.PUSH.tokens[0]>P.pusher.PUSH.tokens[3]);
  assert.ok(P.capsule.CAPSULE.half[0]>P.capsule.CAPSULE.half[3]);assert.ok(P.stacker.STACK.speed[3]>P.stacker.STACK.speed[0]);
  assert.ok(P.marble.MARBLE.hole[3]>P.marble.MARBLE.hole[0]);assert.ok(P.assembly.ASSEMBLY.time[0]>P.assembly.ASSEMBLY.time[3]);
  assert.ok(play('bridge','initiation','t1').res.prizes.length>play('bridge','master','t1').res.prizes.length);
});

test('claw3: displayed grip rule (force × (1 − offset) × (1 − gap/75°) ≥ weight), angle modulo 120°',()=>{
  const {claw3Resolve,angGap}=P.claw3;
  assert.equal(angGap(0,90),30);assert.equal(angGap(30,30),0);assert.equal(angGap(0,60),60);assert.equal(angGap(90,0),30);
  const p=[{id:'claw3-renard-neon',x:500,z:.5,rad:40,weight:.5,angle:30,won:false}];
  const ok=claw3Resolve(p,500,.5,30);assert.equal(ok.kind,'hold');assert.ok(Math.abs(ok.force-.8)<1e-9);
  assert.equal(claw3Resolve(p,500,.5,90).kind,'slip');                        // 60° off: 0.8 × 0.2
  assert.equal(claw3Resolve(p,530,.5,30).kind,'slip');                        // offset 0.75
  assert.equal(claw3Resolve(p,600,.5,30).kind,'empty');
  assert.deepEqual(P.claw3.claw3Layout('a'),P.claw3.claw3Layout('a'));
});

test('bridge: extent formula, pivot about the opposite end, central push only slides',()=>{
  const {boxExtent,bridgePush,boxFalls}=P.bridge;
  assert.equal(boxExtent(200,80,0),200);assert.ok(Math.abs(boxExtent(200,80,Math.PI/2)-80)<1e-9);
  const box={id:'bridge-boite-tram-hikari',L:200,W:80,cx:640,cy:370,phi:0};
  assert.equal(bridgePush(box,640,370,1).kind,'slide');assert.equal(bridgePush(box,800,370,1).kind,'miss');
  const r=bridgePush(box,640,370+90,1);assert.equal(r.kind,'pivot');assert.ok(Math.abs(r.delta-22*.9*Math.PI/180)<1e-9);
  // the far end (pivot) stays put: x of the end at -L/2
  const end=b=>b.cx-Math.sin(b.phi)*b.L/2;assert.ok(Math.abs(end(r.box)-end(box))<1e-9);
  assert.equal(bridgePush(box,640,370-90,1).delta<0,true);
  assert.equal(boxFalls({...box,phi:0},140),false);assert.equal(boxFalls({...box,phi:75*Math.PI/180},140),true);
});

test('ring: triangle wave and displayed tolerance',()=>{
  const {tri,ringCheck,RING}=P.ring;
  assert.equal(tri(0,0,10),0);assert.equal(tri(10,0,10),10);assert.equal(tri(15,0,10),5);assert.equal(tri(25,0,10),5);
  const lot={x:500,z:.5,tol:12};assert.equal(ringCheck(lot,512,.5).ok,true);assert.equal(ringCheck(lot,513,.5).ok,false);
  assert.equal(ringCheck(lot,500,.5+13/RING.zpx).ok,false);
});

test('pusher: contact chain pushes items forward and drops those past the edge',()=>{
  const {pushLane,PUSH,pusherFront}=P.pusher;
  const items=[{kind:'coin',y:10,size:24},{kind:'coin',y:20,size:24},{kind:'fig',y:220,size:40}];
  assert.deepEqual(pushLane(items,30),[]);assert.deepEqual(items.map(i=>i.y),[30,54,220]);
  const full=[{kind:'coin',y:0,size:24},...Array.from({length:7},(_,i)=>({kind:'coin',y:24*(i+1),size:24})),{kind:'fig',y:200,size:40}];
  const fallen=pushLane(full,60);assert.equal(fallen.length,1);assert.equal(fallen[0].kind,'fig');assert.ok(fallen[0].y+20>PUSH.edge);
  assert.equal(pusherFront(0,2),0);assert.equal(pusherFront(1,2),PUSH.stroke);
});

test('capsules: zone test, catalogue choice (no draw), duplicates exchange, mecha robot bonus',()=>{
  const {inZone,mechaRobots,CATALOGS}=P.capsule;
  assert.equal(inZone(1,1.2,.3),true);assert.equal(inZone(1,1.4,.3),false);assert.equal(inZone(.1,6.2,.3),true);
  assert.equal(mechaRobots([1,1,1,1,0,0,0,0],CATALOGS['capsule-mecha'].series),1);assert.equal(mechaRobots([1,1,1,0,1,1,1,0],CATALOGS['capsule-mecha'].series),0);
  const g=P.MODULES['capsule-memory'].create(env('normal','c'));g.phase='choose';g.credits=2;
  g.key('ArrowRight',true,{});g.key('Space',true,{});g.key('Space',true,{});assert.deepEqual(g.owned.slice(0,3),[0,2,0]);
  assert.equal(g.finished,false);g.key('KeyD',true,{});assert.equal(g.credits,1);g.key('ArrowDown',true,{});g.key('Space',true,{});
  assert.equal(g.finished,true);assert.deepEqual(g.result().prizes,['capsule-memory-console-portable','capsule-memory-minitel']);
});

test('ticketlab: chrono, target and shop rules are deterministic and displayed',()=>{
  const {chronoTickets,shotTickets,shopBuy,ticketSequence}=P.ticketlab;
  assert.equal(chronoTickets(7.77,1),30);assert.equal(chronoTickets(7.87,1),20);assert.equal(chronoTickets(12,1),0);
  assert.deepEqual([0,14,15,30,48,49].map(shotTickets),[6,6,4,4,2,0]);
  assert.deepEqual(shopBuy(50,[],1),{tickets:5,id:'ticketlab-porte-cle-gabian'});assert.equal(shopBuy(44,[],1),null);assert.equal(shopBuy(90,['ticketlab-mini-borne'],2),null);
  assert.deepEqual(ticketSequence('s'),ticketSequence('s'));assert.equal(ticketSequence('s').length,6);
});

test('stacker: overlap rule, overhang falls, minor at 8 and major at 12',()=>{
  const {stackOverlap}=P.stacker;
  assert.deepEqual(stackOverlap(2,3,3,3),{x:3,w:2});assert.equal(stackOverlap(0,2,5,2),null);
  const g=P.MODULES.stacker.create(env('normal','s'));g.place();assert.equal(g.rows.length,1);
  g.cur.x=g.rows[0].x+1;g.place();assert.equal(g.rows[1].w,g.rows[0].w-1);
});

test('marble: fixed physics, holes and gates',()=>{
  const {marbleStep,marbleHole,marbleGate,MARBLE}=P.marble;
  const b=marbleStep({x:640,y:110,vx:0,vy:30},1,.1,1);assert.ok(b.vx>0&&b.x>640&&b.y>110);
  assert.equal(marbleHole({x:640,y:220},1),true);assert.equal(marbleHole({x:720,y:220},1),false);
  assert.deepEqual([400,500,640,750,890].map(marbleGate),MARBLE.gates);
});

test('assembly: order, position and orientation (with symmetry) are checked',()=>{
  const {assemblyCheck,ASSEMBLY_FIGS}=P.assembly,[socle,pattes]=ASSEMBLY_FIGS[0][2];
  assert.equal(assemblyCheck(socle,2,5,0),'ok');assert.equal(assemblyCheck(socle,2,5,2),'ok');assert.equal(assemblyCheck(socle,2,5,1),'orientation');
  assert.equal(assemblyCheck(pattes,1,4,1),'position');
  const g=P.MODULES.assembly.create(env('normal','a'));const t=g.timer;g.key('Space',true,{repeat:false});assert.equal(g.errors,1);assert.equal(g.timer,t-3);
});

test('source has no forbidden strings',()=>{
  for(const s of ['Math.random','localStorage','sessionStorage','indexedDB','setItem(','new Audio(','fetch(','</'+'script','function interact(','function nearest(',
    'function announce(','function integrateVehicle(','id="pause"','global.__SOMA_V53_CORE__=api','const V29_DATA=','state.','setTimeout','setInterval','document.','Date.now','performance.now'])
    assert.ok(!SRC.includes(s),'forbidden: '+s);
  assert.ok(/root\.__SOMA_ARCADE79_PRIZE__=API/.test(SRC));
});
