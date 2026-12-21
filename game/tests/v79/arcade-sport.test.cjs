'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const SRC=path.join(__dirname,'..','..','src','v79','arcade-sport.js');
const A=require(SRC);

const IDS=['football','babyfoot','batting','bowling','darts','pinball','skiff','rc-circuit'];
const fakeCtx=()=>new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:10}):(k==='createLinearGradient'||k==='createRadialGradient')?()=>({addColorStop(){}}):k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true;}});
const env=(difficulty,seed,settings={})=>({difficulty,seed,training:false,options:{},audio:null,settings:{reduceMotion:false,highContrast:false,volume:.5,speed:1,offsetMs:0,...settings}});
const MAX=10800;
function run(id,difficulty,seed,{bot=true,settings={}}={}){
  const m=A.MODULES[id],g=m.create(env(difficulty,seed,settings)),ctx=fakeCtx();g.start?.();let steps=0;
  while(!g.finished&&steps<MAX){if(bot)m.bot(g,1/30);g.update(1/30);if(steps%60===0)g.draw(ctx,1280,720);steps++;}
  g.draw(ctx,1280,720);return {g,steps,res:g.result()};
}
function validResult(r){
  assert.ok(Number.isInteger(r.score)&&r.score>=0,'score entier ≥ 0');assert.ok(['S','A','B','C','D'].includes(r.rank),'rang');
  assert.equal(typeof r.completed,'boolean');assert.equal(typeof r.detail,'string');assert.ok(r.detail.length>0);
}

test('modules : engine-id, contrôles, options, bot',()=>{
  assert.deepEqual(Object.keys(A.MODULES),IDS);
  for(const id of IDS){const m=A.MODULES[id];assert.equal(m.id,id);assert.equal(m.kind,'arcade');assert.equal(m.controls.length,3);
    assert.equal(typeof m.bot,'function');assert.deepEqual(m.options(),[]);
    const g=m.create(env('normal','k'));assert.equal(g.finished,false);assert.equal(typeof g.pointer,'function');
    assert.equal(g.key('Escape',true,{}),false);assert.equal(g.key('KeyP',true,{}),false);assert.equal(g.key('Space',true,{}),true);}
});

for(const id of IDS){
  test(`${id} : bot normal sur 3 graines`,()=>{
    let done=0;
    for(const seed of ['t1','t2','t3']){const {g,steps,res}=run(id,'normal',seed);
      assert.ok(g.finished,`${id} ${seed} fini (${steps} pas)`);validResult(res);
      const ins=g.inspect();assert.equal(ins.kind,id);JSON.stringify(ins);done+=res.completed?1:0;}
    assert.ok(done>=2,`${id} : ${done}/3 complétées`);
  });
  test(`${id} : fin garantie sans entrée (≤ 6 min)`,()=>{
    for(const d of ['initiation','master']){const {g,steps,res}=run(id,d,'idle',{bot:false,settings:{reduceMotion:true,highContrast:true}});
      assert.ok(g.finished&&steps<MAX,`${id} ${d} ${steps}`);validResult(res);assert.equal(res.completed,false);}
  });
  test(`${id} : déterminisme`,()=>{
    assert.deepEqual(run(id,'expert','det').res,run(id,'expert','det').res);
  });
}

test('football : tirs au but',()=>{
  const F=A.football;
  assert.equal(F.penaltyResult(.95,0),'à côté');assert.equal(F.penaltyResult(.6,.7),'arrêt');assert.equal(F.penaltyResult(-.7,.7),'but');
  const T=true,X=false;
  assert.equal(F.shootoutWinner([T,T,T],[X,X]),null);
  assert.equal(F.shootoutWinner([T,T,T],[X,X,X]),'home');
  assert.equal(F.shootoutWinner([X,X,X,X],[T,T,T]),'away');
  assert.equal(F.shootoutWinner([T,T,T,T,T],[T,T,T,T,T]),null);
  assert.equal(F.shootoutWinner([T,T,T,T,T,T],[T,T,T,T,T,X]),'home');
  assert.equal(F.shootoutWinner(new Array(10).fill(X),new Array(10).fill(X)),'draw');
});

test('baby-foot : barres, buts, frappe',()=>{
  const B=A.babyfoot;
  assert.equal(B.BF_RODS.filter(r=>r[0]==='p').length,4);assert.equal(B.BF_RODS.filter(r=>r[0]==='a').length,4);
  assert.deepEqual(B.BF_RODS.map(r=>r[3]),[1,2,3,5,5,3,2,1]);
  const rod={n:5,sp:80,off:0};assert.deepEqual(B.bfMen(rod),[220,300,380,460,540]);
  assert.equal(B.bfGoal(B.BF.x0-20,B.BF.cy),'a');assert.equal(B.bfGoal(B.BF.x1+20,B.BF.cy+10),'p');assert.equal(B.bfGoal(B.BF.x0-20,B.BF.cy+200),null);
  const v=B.bfKickVector('p',0,800);assert.equal(v.vx,800);assert.equal(v.vy,0);assert.ok(B.bfKickVector('a',5,800).vx<0);
});

test('batting : frappe selon timing et hauteur',()=>{
  const T=A.batting;
  assert.equal(T.batHit(.2,0,.11,26,0),null);assert.equal(T.batHit(0,40,.11,26,0),null);
  const perfect=T.batHit(0,0,.11,21,0);assert.ok(perfect.fair&&perfect.dist>110,'frappe parfaite au-delà du mur');
  const early=T.batHit(.08,0,.11,21,0);assert.ok(early.spray<0&&early.dist<perfect.dist);
  const late=T.batHit(-.08,0,.11,21,0);assert.ok(late.spray>0);
  assert.ok(T.batHit(0,0,.11,21,4).dist>T.batHit(0,0,.11,21,-4).dist,'vent favorable');
  const p=T.batPitch('x',0,1);assert.equal(T.pitchY(p,0),p.y0);assert.ok(Math.abs(T.pitchY(p,1)-p.yT)<1e-9);
});

test('bowling : règles officielles de score',()=>{
  const {bowlingScore,bowlingFrames}=A.bowling;
  assert.equal(bowlingScore(new Array(12).fill(10)),300);
  assert.equal(bowlingScore(new Array(20).fill(0)),0);
  assert.equal(bowlingScore(new Array(21).fill(5)),150);
  assert.equal(bowlingScore(new Array(20).fill(9).map((v,i)=>i%2?0:9)),90);
  assert.equal(bowlingScore([10,3,4,...new Array(16).fill(0)]),24);
  assert.equal(bowlingScore([7,3,4,2,...new Array(16).fill(0)]),20);
  assert.equal(bowlingScore([...new Array(18).fill(0),10,10,10]),30);
  assert.equal(bowlingScore([...new Array(18).fill(0),7,3,10]),20);
  assert.equal(bowlingScore([10,10]),0,'bonus non encore joués');
  assert.equal(bowlingFrames([...new Array(18).fill(0),7,2]).length,10);
  assert.equal(A.bowlingScore,bowlingScore);
});

test('bowling : physique déterministe',()=>{
  const B=A.bowling,all=new Array(10).fill(true);
  assert.equal(B.PIN_SPOTS.length,10);
  const a=B.bowlSimulate(all,0,0,800),b=B.bowlSimulate(all,0,0,800);assert.deepEqual(a,b);
  assert.ok(a.knocked>0&&a.knocked<=10);
  const gutter=B.bowlSimulate(all,12*Math.PI/180,0,800);assert.equal(gutter.gutter,true);assert.equal(gutter.knocked,0);
});

test('fléchettes : cible standard et 301 double-out',()=>{
  const {dartScore,apply301,dartTarget}=A.darts;
  assert.deepEqual(dartScore(0,0),{score:50,mult:2,sector:25,label:'BULL'});
  assert.equal(dartScore(0,12).score,25);
  assert.deepEqual(dartScore(0,103),{score:60,mult:3,sector:20,label:'T20'});
  assert.equal(dartScore(0,166).label,'D20');assert.equal(dartScore(0,130).label,'20');
  assert.equal(dartScore(130,0).sector,6);assert.equal(dartScore(-130,0).sector,11);assert.equal(dartScore(0,-130).sector,3);
  assert.equal(dartScore(0,175).score,0);
  assert.deepEqual(apply301(40,dartScore(0,166)),{remaining:0,bust:false,win:true});
  assert.equal(apply301(40,dartScore(0,130)).bust,false);
  assert.equal(apply301(20,dartScore(0,130)).bust,true,'zéro sans double = bust');
  assert.equal(apply301(21,dartScore(0,130)).bust,true,'reste 1 = bust');
  assert.equal(apply301(10,dartScore(0,103)).bust,true,'négatif = bust');
  assert.equal(apply301(50,dartScore(0,0)).win,true,'bull = double');
  assert.equal(dartTarget(40).label,'D20');assert.equal(dartTarget(301).label,'T20');assert.equal(dartTarget(50).label,'BULL');
  for(let r=2;r<=301;r++){const t=dartTarget(r),h=dartScore(t.x,t.y);assert.equal(h.label,t.label,`cible ${r}`);assert.equal(apply301(r,h).bust,false,`plan ${r}`);}
  assert.equal(A.dartScore,dartScore);assert.equal(A.apply301,apply301);
});

test('flipper : gravité, flipper rotatif et bumper',()=>{
  const P=A.pinball,s=P.pinballState();
  s.ball={x:620,y:400,vx:0,vy:0};P.pinballStep(s,P.PB.dt);assert.ok(s.ball.vy>0,'gravité');
  const r=P.pinballState();r.ball={x:620,y:310-26-9+2,vx:0,vy:200};assert.ok(P.pinballStep(r,P.PB.dt).includes('bumper'));assert.ok(r.ball.vy<0);
  const f=P.pinballState();f.flip[0].on=true;for(let i=0;i<40;i++)P.pinballStep(f,P.PB.dt);assert.equal(f.flip[0].a,P.PB.up);
  const [tx,ty]=P.flipperTip(0,P.PB.rest);assert.ok(tx>540&&ty>640);
  const b={x:0,y:5,vx:0,vy:-100};assert.ok(P.hitSegment(b,-50,0,50,0,0,.5)>0);assert.ok(b.vy>0);
});

test('skiff : bouées et côté de passage',()=>{
  const S=A.skiff,b=S.SK_BUOYS[2];
  assert.equal(S.buoyCross(2,b.x-10,b.y+40,b.x+10,b.y+40),'ok');
  assert.equal(S.buoyCross(2,b.x-10,b.y-40,b.x+10,b.y-40),'wrong');
  assert.equal(S.buoyCross(2,b.x+30,b.y+40,b.x+40,b.y+40),null);
});

test('mini circuit : piste fermée, bosses et virages relevés',()=>{
  const R=A.rc;assert.equal(R.RC_TRACK.length,180);
  const near=R.rcNearest(R.RC_TRACK[50][0],R.RC_TRACK[50][1]);assert.equal(near.i,50);assert.ok(near.dist<1e-9);
  assert.ok(R.RC.bumps.length>0&&R.RC.banked.length>0);
});

test('source : aucune chaîne interdite',()=>{
  const src=fs.readFileSync(SRC,'utf8');
  for(const s of ['Math.random','localStorage','sessionStorage','indexedDB','setItem(','new Audio(','fetch(','</'+'script','function interact(','function nearest(',
    'function announce(','function integrateVehicle(','id="pause"','global.__SOMA_V53_CORE__=api','const V29_DATA=','state.','setTimeout','setInterval','document.'])
    assert.ok(!src.includes(s),`interdit : ${s}`);
  assert.ok(src.includes('root.__SOMA_ARCADE79_SPORT__=API'));
});
