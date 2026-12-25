'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const L=require('../../src/v79/arcade-leisure.js');
const SRC=path.resolve(__dirname,'../../src/v79/arcade-leisure.js');
const IDS=['purikura','dome-vr','studio-mecha','retro-repair','manga-lounge','capsule-rest'];
const DT=1/30,MAX=10800;

function fakeCtx(){const grad={addColorStop(){}};
  const target={measureText:()=>({width:10}),createLinearGradient:()=>grad,createRadialGradient:()=>grad};
  return new Proxy(target,{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true;}});}
const env=(difficulty,seed,extra={})=>({difficulty,seed,training:false,options:{},audio:null,settings:{reduceMotion:false,highContrast:false,volume:.6,speed:3,offsetMs:0},...extra});
function play(id,difficulty,seed,{bot=true,e={}}={}){
  const m=L.MODULES[id],g=m.create(env(difficulty,seed,e)),ctx=fakeCtx();g.start?.();let steps=0;
  while(!g.finished&&steps<MAX){if(bot)m.bot(g,DT);g.update(DT);if(steps%60===0)g.draw(ctx,1280,720);steps++;}
  g.draw(ctx,1280,720);return {g,steps,res:g.result()};}
function validResult(r){
  assert.ok(Number.isInteger(r.score)&&r.score>=0,'score');assert.ok(['S','A','B','C','D'].includes(r.rank),'rank');
  assert.equal(typeof r.completed,'boolean');assert.equal(typeof r.detail,'string');}

for(const id of IDS){
  test(`${id}: the bot finishes and completes on at least 2 of 3 seeds (normal)`,()=>{
    const m=L.MODULES[id];assert.equal(m.id,id);assert.equal(m.kind,'arcade');assert.equal(m.controls.length,3);assert.equal(typeof m.bot,'function');
    let done=0;
    for(const seed of ['t1','t2','t3']){const {g,steps,res}=play(id,'normal',seed);
      assert.ok(g.finished,`${id}/${seed} finished in ${steps} steps`);validResult(res);
      assert.equal(g.inspect().kind,id);JSON.stringify(g.inspect());
      if(res.completed)done++;assert.ok(res.score>0,`${id}/${seed} score>0`);}
    assert.ok(done>=2,`${id} completed ${done}/3`);
  });
  test(`${id}: ends alone without input in ≤ 6 simulated minutes (initiation, master)`,()=>{
    for(const d of ['initiation','master']){const {g,res}=play(id,d,'idle',{bot:false});assert.ok(g.finished,`${id}/${d}`);validResult(res);}
  });
  test(`${id}: deterministic for a given seed`,()=>{
    assert.deepEqual(play(id,'expert','det').res,play(id,'expert','det').res);
  });
  test(`${id}: draws in high contrast and reduced motion`,()=>{
    const {res}=play(id,'master','hc',{e:{settings:{reduceMotion:true,highContrast:true,volume:0,speed:3,offsetMs:0}}});validResult(res);
  });
}

test('purikura: pose judge and composition rules',()=>{
  const P=L.purikura;
  assert.equal(P.poseJudge(1,1,.2,1),'parfait');assert.equal(P.poseJudge(1,1,.8,1),'bien');
  assert.equal(P.poseJudge(1,2,.1,1),'rate');assert.equal(P.poseJudge(1,1,1.1,1),'rate');
  const good=P.compositionScore([{id:'gabian',x:0,y:0},{id:'etoile',x:7,y:0},{id:'coeur',x:5,y:0},{id:'texte',x:2,y:5}]);
  assert.equal(good.overlaps,0);assert.equal(good.face,0);assert.equal(good.score,400);
  const bad=P.compositionScore([{id:'gabian',x:3,y:2},{id:'etoile',x:3,y:2},{id:'coeur',x:0,y:0},{id:'texte',x:0,y:0}]);
  assert.ok(bad.overlaps>=2&&bad.face>=2&&bad.score<good.score);
  assert.equal(P.PURI.sessions*P.PURI.poses,16);
});

test('dome: rings, ray and threshold',()=>{
  const D=L.dome,r={x:100,y:100};
  assert.equal(D.ringHit(150,100,r,60),true);assert.equal(D.ringHit(170,100,r,60),false);
  const rings=D.ringPlan('x',1);assert.equal(rings.length,12);assert.deepEqual(rings,D.ringPlan('x',1));
  assert.equal(D.qtePlan('x').length,14);assert.equal(D.domeTotal({wing:100,dive:200,roof:300}),600);
  const k=D.rayParams('x',1);assert.deepEqual(D.rayAt(3,k),D.rayAt(3,k));
});

test('mecha: masks protect, overflow is counted, judge criteria',()=>{
  const M=L.mecha,zone={a:2,b:5,color:1},empty=new Array(16).fill(-1);
  let c=M.paintStroke(empty,5,2,1,zone,false);assert.deepEqual(M.zoneStats(c,zone),{coverage:.25,overflow:1});
  c=M.paintStroke(empty,5,2,1,zone,true);assert.deepEqual(M.zoneStats(c,zone),{coverage:.25,overflow:0});
  c=M.paintStroke(M.paintStroke(empty,2,2,1,zone,false),4,2,1,zone,false);assert.equal(M.zoneStats(c,zone).coverage,1);
  assert.equal(M.zoneStats(M.paintStroke(empty,2,2,0,zone,false),zone).coverage,0);
  assert.deepEqual(M.judgeModel({cutErr:1,fitErr:0,coverage:1,overflow:2,timeLeft:50,timeMax:100,stage:3}),{ordre:140,ajust:250,peinture:370,temps:75,total:835});
  assert.equal(M.judgeModel({stage:0}).total,0);
  const mod=M.mechaModel('s',0);assert.deepEqual([...mod.sprue].sort(),[0,1,2,3,4,5]);assert.ok(mod.rot.every(r=>r>=1&&r<=3));
});

test('retro: tolerance, tiles and pipe connectivity',()=>{
  const R=L.retro;
  assert.equal(R.isFaulty(47*1.09,47),false);assert.equal(R.isFaulty(47*1.2,47),true);
  assert.deepEqual(R.tileOpen('L',1),[1,2]);assert.deepEqual(R.tileOpen('I',1),[1,3]);
  const row=[{type:'I',rot:1},{type:'I',rot:1}];assert.equal(R.pipeConnected([row],2,1,0,0),true);
  row[1].rot=0;assert.equal(R.pipeConnected([row],2,1,0,0),false);
  for(const d of [0,1,2,3]){const p=R.pipePuzzle('z',0,d);assert.equal(R.pipeConnected(p.grid,p.W,p.H,p.inRow,p.outRow),false);
    const solved=p.grid.map(r=>r.map(c=>({...c,rot:c.sol===null?c.rot:c.sol})));assert.equal(R.pipeConnected(solved,p.W,p.H,p.inRow,p.outRow),true);}
  const c=R.retroConsole('z',0,1);assert.ok(R.isFaulty(c.measured[c.faulty],R.RETRO.comps[c.faulty].v));
  assert.equal(c.measured.filter((m,i)=>R.isFaulty(m,R.RETRO.comps[i].v)).length,1);
  assert.equal(R.fmtV(.62,'V'),'0,62 V');
});

test('manga: 3 chapters, 24 panels, rtl order and quiz',()=>{
  const M=L.manga;assert.equal(M.STORY.length,3);assert.equal(M.PANELS.length,24);assert.equal(M.pageCount(),6);
  assert.deepEqual(M.panelSlots(true)[0],[1,0]);assert.deepEqual(M.panelSlots(false)[0],[0,0]);
  const q=M.quizDeck('s',3);assert.equal(q.length,5);for(const x of q){assert.equal(x.opts.length,4);assert.ok(M.QUIZ.some(z=>z.a[0]===x.opts[x.answer]));}
  // Lecture japonaise : → revient en arrière, ← avance.
  const g=L.MODULES['manga-lounge'].create(env('normal','s',{options:{sens:'rtl'}}));
  g.key('ArrowLeft',true,{});assert.equal(g.page,1);g.key('ArrowRight',true,{});assert.equal(g.page,0);
  const {res}=play('manga-lounge','normal','rtl',{e:{options:{sens:'rtl'}}});assert.equal(res.completed,true);
});

test('capsule: phases, tolerance and audio cleanup',()=>{
  const Cp=L.capsule;assert.equal(Cp.cycleLen(),36);assert.equal(Cp.phaseAt(0).phase.id,'inspire');assert.equal(Cp.phaseAt(17).phase.id,'expire');
  assert.equal(Cp.phaseAt(3*36),null);assert.equal(Cp.breathMatch(true,false,.1,.3),true);assert.equal(Cp.breathMatch(true,false,.5,.3),false);
  let stopped=0;const node=()=>({connect(){},disconnect(){},start(){},stop(){stopped++;},gain:{value:0},frequency:{value:0},type:''});
  const audio={destination:{},createGain:node,createOscillator:node};
  const g=L.MODULES['capsule-rest'].create(env('normal','a',{audio}));g.start();assert.equal(g.inspect().audio,true);
  for(let i=0;i<30*20;i++)g.update(DT);g.stop();assert.equal(stopped,2);assert.equal(g.inspect().audio,false);
  const idle=play('capsule-rest','normal','i',{bot:false});assert.equal(idle.res.completed,false);
  assert.ok(idle.g.t<=6*60);
});

test('source avoids forbidden strings',()=>{
  const src=fs.readFileSync(SRC,'utf8');
  for(const s of ['Math.random','localStorage','sessionStorage','indexedDB','setItem(','new Audio(','fetch(','</'+'script','function interact(','function nearest(',
    'function announce(','function integrateVehicle(','id="pause"','global.__SOMA_V53_CORE__=api','const V29_DATA=','state.','setTimeout','setInterval','document.','getUserMedia','.mp3','.ogg','.wav'])
    assert.ok(!src.includes(s),s);
  assert.ok(src.includes('root.__SOMA_ARCADE79_LEISURE__=API'));
});
