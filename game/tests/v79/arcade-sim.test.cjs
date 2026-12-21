'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const S=require('../../src/v79/arcade-sim.js');
const FILE=path.resolve(__dirname,'../../src/v79/arcade-sim.js');
const ENGINES=['tram','ferry','savon','santons','marche'];
const SEEDS=['t1','t2','t3'];
const fakeCtx=()=>{const grad={addColorStop(){}};const h={get:(t,k)=>k==='measureText'?()=>({width:10}):(k==='createLinearGradient'||k==='createRadialGradient')?()=>grad:typeof k==='string'?f:undefined,set:()=>true,apply:()=>p};
  const f=new Proxy(function(){},h);const p=new Proxy(function(){},h);return p;};
const env=(difficulty,seed,extra={})=>({difficulty,seed,training:false,options:{},audio:null,settings:{reduceMotion:false,highContrast:false,volume:.5,speed:1,offsetMs:0},...extra});
function play(id,difficulty,seed,{bot=true,draw=true,settings}={}){
  const M=S.MODULES[id],g=M.create(env(difficulty,seed,settings?{settings}:{})),ctx=fakeCtx();g.start?.();let steps=0;
  for(;steps<10800&&!g.finished;steps++){if(bot)M.bot(g,1/30);g.update(1/30);if(draw&&steps%60===0)g.draw(ctx,1280,720);}
  if(draw)g.draw(ctx,1280,720);
  return {g,steps,res:g.result()};
}
const validResult=r=>{assert.ok(Number.isInteger(r.score)&&r.score>=0,'score entier ≥ 0');assert.ok(['S','A','B','C','D'].includes(r.rank));
  assert.equal(typeof r.completed,'boolean');assert.equal(typeof r.detail,'string');assert.ok(r.detail.length>0);};

test('modules exposés avec contrat arcade, bot et 3 lignes de commandes',()=>{
  assert.equal(S.version,'0.79.0');assert.deepEqual(Object.keys(S.MODULES),ENGINES);
  for(const id of ENGINES){const M=S.MODULES[id];assert.equal(M.id,id);assert.equal(M.kind,'arcade');assert.equal(M.controls.length,3);
    assert.equal(typeof M.bot,'function');assert.deepEqual(M.options(),[]);
    const g=M.create(env('normal','c'));for(const k of ['key','pointer','update','draw','result','inspect'])assert.equal(typeof g[k],'function',id+'.'+k);
    assert.equal(g.finished,false);assert.equal(g.inspect().kind,id);assert.doesNotThrow(()=>JSON.stringify(g.inspect()));
    assert.equal(g.key('Escape',true,{}),false);assert.equal(g.key('KeyP',true,{}),false);}
});

for(const id of ENGINES)test(`${id} : le bot termine la partie normale (≥ 2/3 graines) avec un résultat valide`,()=>{
  let done=0;
  for(const seed of SEEDS){const {g,steps,res}=play(id,'normal',seed);assert.ok(g.finished,`${id}/${seed} terminé`);assert.ok(steps<=10800);
    validResult(res);assert.equal(g.inspect().kind,id);if(res.completed)done++;}
  assert.ok(done>=2,`${id} : ${done}/3 complétées`);
});

for(const id of ENGINES)test(`${id} : fin garantie sans entrée (initiation et master) et dessin accessible`,()=>{
  for(const d of ['initiation','master']){const {g,steps,res}=play(id,d,'idle',{bot:false,settings:{reduceMotion:true,highContrast:true,volume:0,speed:1,offsetMs:0}});
    assert.ok(g.finished&&steps<=10800,`${id}/${d} fini en ${steps} pas`);validResult(res);assert.equal(res.completed,false);}
});

test('déterminisme : même graine + même bot → même résultat',()=>{
  for(const id of ENGINES){const a=play(id,'normal','det',{draw:false}).res,b=play(id,'normal','det',{draw:false}).res;assert.deepEqual(a,b,id);}
});

test('tram : limites, crans, score d’arrêt et portes',()=>{
  const T=S.tram;assert.equal(T.TRAM_STOPS.length,8);assert.equal(T.TRAM_STOPS[0].name,'Passage Hikari');assert.equal(T.TRAM_STOPS.at(-1).name,'Vieux-Port');
  assert.equal(T.tramLimit(0),12);assert.equal(T.tramLimit(650),18);const w={from:700,to:810};assert.equal(T.tramLimit(750,w),T.TRAM.worksLimit);
  assert.ok(T.tramAccel(3,0)>T.tramAccel(1,0));assert.equal(T.tramAccel(0,0),0);assert.ok(T.tramAccel(-4,5)<-1.5);
  assert.deepEqual(T.tramStopScore(0,4,0),{precision:100,punctuality:100,ok:true});
  assert.deepEqual(T.tramStopScore(5,4,-10),{precision:38,punctuality:60,ok:false});
  const sc=T.tramSchedule(1,null);assert.equal(sc.length,8);for(let i=1;i<8;i++)assert.ok(sc[i]>sc[i-1]);assert.ok(sc.at(-1)<T.TRAM.timeLimit);
  assert.deepEqual(T.tramWorks('a'),T.tramWorks('a'));
  const g=S.MODULES.tram.create(env('normal','p'));g.key('Space',true,{});assert.equal(g.doors,0,'hors quai');
  g.key('ArrowUp',true,{});g.key('ArrowUp',true,{repeat:true});assert.equal(g.notch,1,'répétition ignorée');
  g.update(1);assert.ok(g.v>0);g.key('Space',true,{});assert.equal(g.doors,0,'portes verrouillées en marche');
});

test('ferry : poussée, dérive, contacts et accostage',()=>{
  const F=S.ferry;assert.equal(F.ferryThrust(0),0);assert.ok(F.ferrySteady(4)>F.ferrySteady(1)&&F.ferrySteady(1)>0);assert.ok(F.ferrySteady(-2)<0);
  assert.deepEqual(F.ferryDrift(100,{x:1,y:0},{x:0,y:0}),{x:1,y:0});assert.ok(F.ferryDrift(1000,{x:1,y:0},{x:0,y:0}).x<1,'abri du Frioul');
  assert.equal(F.ferryContact(90,290,0),null);assert.equal(F.ferryContact(150,120,0).kind,'rock');assert.equal(F.ferryContact(986,305,0).kind,'quay');
  assert.equal(F.ferryDockCheck(.5,0,1).ok,true);assert.equal(F.ferryDockCheck(1.5,0,1).ok,false);assert.equal(F.ferryDockCheck(.5,.5,1).ok,false);
  const g=S.MODULES.ferry.create(env('normal','p'));g.key('ArrowUp',true,{});assert.equal(g.throttle,1);g.key('Space',true,{});assert.equal(g.throttle,0);
  const w1=F.ferryWeather('s',1),w3=F.ferryWeather('s',3);assert.ok(w3.current.speed>w1.current.speed&&w3.wind.speed>w1.wind.speed);
});

test('savon : lots, échanges, gravité, tapis et commandes',()=>{
  const V=S.savon,g=[[0,0,0,1,2,3,4,1],[1,2,3,4,0,1,2,3],[1,3,4,0,1,2,3,4],[1,4,0,1,2,3,4,0],[2,0,1,2,3,4,0,1],[3,1,2,3,4,0,1,2],[4,2,3,4,0,1,2,3]];
  const m=V.savonMatches(g);assert.deepEqual(m.map(c=>c.join(',')).sort(),['0,0','0,1','0,2','0,3','1,0','2,0'].sort());
  const sw=V.savonSwap(g,0,0,1,0);assert.equal(sw[0][1],0);assert.equal(g[0][1],0);
  const holes=g.map(r=>r.slice());holes[6][7]=null;holes[5][7]=null;const c=V.savonCollapse(holes,S.rng('x'));
  assert.equal(c[6][7],g[4][7]);assert.ok(c.every(r=>r.every(t=>t!=null&&t>=0&&t<5)));
  const sh=V.savonShift(g,S.rng('y'));assert.deepEqual(sh[0].slice(0,7),g[0].slice(1));
  const f=V.savonFill(S.rng('z'));assert.equal(V.savonMatches(f).length,0);
  const o=V.savonOrders(1);assert.equal(o.length,6);const ap=V.savonApply(o,[0,0,3,2]);assert.equal(ap.used,3,'seules les 2 commandes actives comptent');
  assert.ok(V.savonOrders(3)[0].need>V.savonOrders(0)[0].need);
  const game=S.MODULES.savon.create(env('normal','p'));const t0=game.time;
  const bad=[[0,1],[1,0],[0,-1],[-1,0]].find(([dx,dy])=>{const x=game.cx+dx,y=game.cy+dy;return x>=0&&y>=0&&x<8&&y<7&&!V.savonMatches(V.savonSwap(game.grid,game.cx,game.cy,x,y)).length;});
  if(bad){game.trySwap(game.cx,game.cy,game.cx+bad[0],game.cy+bad[1]);assert.equal(game.time,t0+V.SAVON.penalty);}
});

test('santons : règles d’adjacence, conditions et file déterministe',()=>{
  const N=S.santons,e=()=>Array.from({length:6},()=>new Array(6).fill(null));
  const g=e();g[5][0]='pecheur';g[5][1]='gabian';g[4][0]='gabian';g[4][1]='gabian';
  assert.equal(N.santonPieceScore(g,0,5),3+2);assert.equal(N.santonPieceScore(g,1,5),2-2);assert.equal(N.santonPieceScore(g,1,4),-4);
  const h=e();h[2][2]='fontaine';h[2][3]='lavandiere';h[1][2]='lavandiere';h[1][3]='lavande';h[0][0]='maison';h[0][1]='boulanger';
  assert.equal(N.santonPieceScore(h,3,2),3+1);assert.equal(N.santonPieceScore(h,2,2),2);assert.equal(N.santonPieceScore(h,0,0),1);assert.equal(N.santonPieceScore(h,1,0),2);
  assert.equal(N.santonCond('fountain',h).ok,true);assert.equal(N.santonCond('coast',g).ok,false);
  const r=e();r[0][0]='boulanger';r[0][2]='pecheur';r[0][4]='gabian';r[2][0]='lavandiere';r[2][2]='ravi';assert.equal(N.santonCond('creche',r).ok,true);
  r[1][4]='gabian';assert.equal(N.santonCond('creche',r).ok,false);
  const ravi=e();ravi[1][1]='ravi';ravi[0][1]='maison';ravi[2][1]='maison';ravi[1][0]='fontaine';assert.equal(N.santonPieceScore(ravi,1,1),2);
  assert.deepEqual(N.santonQueue('a',0),N.santonQueue('a',0));assert.equal(N.santonQueue('a',2).length,16);
  const game=S.MODULES.santons.create(env('normal','p'));assert.equal(game.visible().length,3);const first=game.visible()[0];
  game.key('Space',true,{});assert.equal(game.grid[2][2],first);game.key('Space',true,{});assert.equal(game.msg,'Case occupée');
});

test('marché : journées, service, réassort et satisfaction',()=>{
  const K=S.marche,day=K.marcheDay('s',0,1);assert.ok(day.length>=8);assert.deepEqual(day,K.marcheDay('s',0,1));
  assert.ok(K.marcheDay('s',0,3).length>K.marcheDay('s',0,0).length);
  assert.equal(K.marcheCanServe([2,0,0,0,0,0,0,0,0],{lines:[{p:0,q:2}]}),true);assert.equal(K.marcheCanServe([1,0,0,0,0,0,0,0,0],{lines:[{p:0,q:2}]}),false);
  assert.equal(K.marcheRestockCost(6),36);assert.equal(K.marcheSatisfaction(150,2,1),50);assert.equal(K.marcheSatisfaction(0,0,0),100);
  const g=S.MODULES.marche.create(env('normal','p'));for(let i=0;i<200&&!g.clients.length;i++)g.update(.05);assert.ok(g.clients.length>0);
  const c=g.clients[0];const before=g.credits;g.key('Space',true,{});
  if(K.marcheCanServe([4,4,4,4,4,4,4,4,4],c)){assert.equal(g.served,1);assert.ok(g.credits>before);assert.ok(g.busy>0);}
  g.key('ArrowRight',true,{});g.key('ArrowDown',true,{});const p=g.selProduct();assert.equal(p,1);const cr=g.credits;g.key('KeyD',true,{});
  assert.equal(g.pending.length,1);assert.equal(g.credits,cr-K.marcheRestockCost(1));const s0=g.stock[1];for(let i=0;i<200;i++)g.update(.05);assert.equal(g.stock[1],s0+K.MARCHE.restock);
});

test('source : aucune chaîne interdite ni hasard non déterministe',()=>{
  const src=fs.readFileSync(FILE,'utf8');
  for(const bad of ['Math.random','localStorage','sessionStorage','indexedDB','setItem(','new Audio(','fetch(','</'+'script','function interact(','function nearest(',
    'function announce(','function integrateVehicle(','id="pause"','global.__SOMA_V53_CORE__=api','const V29_DATA=','setTimeout','setInterval','document.','state.'])
    assert.equal(src.includes(bad),false,bad);
  assert.equal(/\.(mp3|ogg|wav|m4a)\b/.test(src),false,'fichier audio');
  assert.ok(src.includes('root.__SOMA_ARCADE79_SIM__=API'));
});
