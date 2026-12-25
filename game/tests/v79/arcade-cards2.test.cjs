'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const A=require('../../src/v79/arcade-cards2.js');
const SRC=fs.readFileSync(path.resolve(__dirname,'../../src/v79/arcade-cards2.js'),'utf8');
const IDS=['mecha-deck','phocee-tactics','circuit-racers','abyss-archive','avatar-league','atelier-chronicle','criee'];
const STEP=1/30,MAX_STEPS=10800;
const fakeCtx=()=>new Proxy(function(){},{get:(t,k)=>k==='measureText'?()=>({width:10}):(k==='createLinearGradient'||k==='createRadialGradient')?()=>({addColorStop(){}}):()=>{},set:()=>true});
const envOf=(difficulty,seed,extra={})=>({difficulty,seed,training:false,options:{},audio:null,settings:{reduceMotion:false,highContrast:false,volume:.5,speed:3,offsetMs:0},...extra});
function run(id,difficulty,seed,{bot=true,drawEvery=60,env={}}={}){
  const M=A.MODULES[id],g=M.create(envOf(difficulty,seed,env)),ctx=fakeCtx();g.start?.();let n=0;
  while(!g.finished&&n<MAX_STEPS){if(bot)M.bot(g,STEP);g.update(STEP);if(drawEvery&&n%drawEvery===0)g.draw(ctx,1280,720);n++;}
  g.draw(ctx,1280,720);return {g,n,res:g.result()};
}
function validResult(r){
  assert.ok(Number.isInteger(r.score)&&r.score>=0,'score entier ≥ 0');assert.ok(['S','A','B','C','D'].includes(r.rank));
  assert.equal(typeof r.completed,'boolean');assert.equal(typeof r.detail,'string');assert.ok(r.detail.length>0);
}

test('module shape: exact engine ids, kind, 3 control lines, options, bot',()=>{
  assert.deepEqual(Object.keys(A.MODULES).sort(),IDS.slice().sort());
  for(const id of IDS){const M=A.MODULES[id];assert.equal(M.id,id);assert.equal(M.kind,'arcade');assert.equal(M.controls.length,3);
    assert.ok(Array.isArray(M.options()));assert.equal(typeof M.bot,'function');assert.equal(typeof M.create,'function');}
  assert.equal(A.MODULES['avatar-league'].options()[0].values.length,4);
  assert.equal(globalThis.__SOMA_ARCADE79_CARDS2__,A);
});

for(const id of IDS)test(`${id}: the bot finishes and wins ≥ 2 of 3 seeds in normal, with draw calls`,()=>{
  let wins=0;
  for(const seed of ['t1','t2','t3']){const {g,res}=run(id,'normal',seed);assert.ok(g.finished,`${id}/${seed} finished`);validResult(res);
    const ins=g.inspect();assert.equal(ins.kind,id);assert.doesNotThrow(()=>JSON.stringify(ins));if(res.completed)wins++;}
  assert.ok(wins>=2,`${id}: ${wins}/3`);
});

for(const id of IDS)test(`${id}: ends alone without input in initiation and master (≤ 6 simulated minutes)`,()=>{
  for(const d of ['initiation','master']){const {g,n,res}=run(id,d,'idle',{bot:false,drawEvery:300,env:{settings:{highContrast:true,reduceMotion:true}}});
    assert.ok(g.finished,`${id}/${d}`);assert.ok(n<=MAX_STEPS);validResult(res);assert.equal(res.completed,false);}
});

test('determinism: same seed and same bot give the same result',()=>{
  for(const id of IDS){const a=run(id,'expert','det',{drawEvery:0}).res,b=run(id,'expert','det',{drawEvery:0}).res;assert.deepEqual(a,b,id);}
});

test('keyboard: arrows move the cursor, D ends the turn, repeats are ignored, pointer exists',()=>{
  const g=A.MODULES['mecha-deck'].create(envOf('normal','keys'));
  assert.equal(g.ci,0);assert.equal(g.key('ArrowRight',true,{repeat:false}),true);assert.equal(g.ci,1);
  g.key('ArrowLeft',true,{});assert.equal(g.ci,0);
  assert.equal(g.key('KeyD',true,{repeat:true}),true);assert.equal(g.m.active,'p','repeat ignored');
  g.key('KeyD',true,{repeat:false});assert.equal(g.m.active,'a');
  assert.equal(g.key('KeyQ',true,{}),false);g.pointer('down',10,10);g.pointer('move',10,10);
  // Le tour IA se joue avec le temps, puis la main revient au joueur.
  for(let i=0;i<300&&g.m.active==='a';i++)g.update(STEP);assert.equal(g.m.active,'p');
});

test('Mecha Deck: shield, melee spill-over, generator assault and blocked deploy cell',()=>{
  const M=A.mecha,m=M.newMecha('u',1);m.sides.p.hand=['cogneur','docker','iem','patch'];m.sides.p.energy=6;
  assert.deepEqual(M.mechaTargets(m,'p',0),[0,1,2]);assert.deepEqual(M.mechaTargets(m,'p',2),[],'IEM needs an enemy');
  assert.deepEqual(M.mechaTargets(m,'p',3),[],'full generator');
  assert.equal(M.mechaPlay(m,'p',0,1),true);assert.deepEqual(M.mechaTargets(m,'p',0),[0,2],'deploy cell of lane 2 is taken');
  const L=M.MECHA_RULES.cells,mk=(id,side)=>{const c=M.MECHA_CARDS[id];return {id,side,atk:c.atk,arm:c.arm,max:c.arm,spd:c.spd,ab:c.ab||null,uid:99};};
  m.lanes=[0,1,2].map(()=>new Array(L).fill(null));
  m.lanes[0][1]=mk('cogneur','p');m.lanes[0][3]=mk('eclaireur','a');       // contact après avance : 3 contre 2 PV → débordement 1
  m.lanes[1][2]=mk('cogneur','p');m.lanes[1][3]=mk('docker','a');          // bouclier : 3 − 1 = 2
  m.lanes[2][L-1]=mk('cogneur','p');                                       // au bout : frappe le générateur
  const genA=m.sides.a.gen;M.mechaResolve(m);
  assert.equal(m.lanes[1][3].arm,2,'shield absorbs 1');
  assert.equal(m.lanes[2][L-1].arm,1,'turret hits back 1');
  assert.equal(genA-m.sides.a.gen,3+1,'assault 3 + spill-over 1');
  assert.equal(m.lanes[0].filter(u=>u&&u.side==='a').length,0,'scout destroyed');
  m.sides.a.gen=0;assert.equal(M.mechaOutcome(m),'player');
});

test('Phocée Tactics: printed patterns, blocking, captain capture and the 3-beacon hold',()=>{
  const P=A.phocee,b=new Array(25).fill(null);b[12]={t:'trireme',s:'p'};b[2]={t:'hoplite',s:'a'};b[11]={t:'hoplite',s:'p'};
  const mv=P.pieceMoves(b,12);assert.ok(mv.includes(7)&&mv.includes(2),'slides up to the capture');assert.ok(!mv.includes(10),'blocked by own piece');assert.ok(mv.includes(13)&&mv.includes(14));
  const k=new Array(25).fill(null);k[0]={t:'cavalier',s:'p'};assert.deepEqual(P.pieceMoves(k,0).sort((x,y)=>x-y),[7,11]);
  const ph=P.newPhocee('u');ph.b.fill(null);ph.b[22]={t:'capitaine',s:'p'};ph.b[7]={t:'capitaine',s:'a'};ph.b[12]={t:'trireme',s:'p'};ph.active='p';
  assert.equal(P.phoceeDo(ph,'p',{k:'move',from:12,to:7}),true);assert.equal(ph.over,'player','captain captured');
  const h=P.newPhocee('v');h.b.fill(null);h.b[22]={t:'capitaine',s:'p'};h.b[2]={t:'capitaine',s:'a'};[10,12,14].forEach(c=>h.b[c]={t:'hoplite',s:'p'});
  h.active='a';h.sides.a.hand=[];h.sides.a.deck=[];assert.equal(P.holds(h.b,'p'),true);
  assert.equal(P.phoceeDo(h,'a',{k:'move',from:2,to:1}),true);assert.equal(h.over,'player','held for a full turn');
  // L'IA prend un capitaine en prise.
  const w=new Array(25).fill(null);w[0]={t:'capitaine',s:'p'};w[24]={t:'capitaine',s:'a'};w[5]={t:'trireme',s:'a'};
  assert.deepEqual(P.phoceeBest(w,{p:[],a:[]},'a',1),{k:'move',from:5,to:0});
});

test('Circuit Racers: corners, spins, turbo fuel, tyres',()=>{
  const R=A.race,base={pos:0,speed:4,fuel:10,wear:0};
  const safe=R.raceStep({...base,pos:0},null);assert.equal(safe.mv,4);assert.equal(safe.spun,false);
  const spin=R.raceStep({...base,pos:10,speed:6},null);assert.equal(spin.spun,true,'6 into a limit-2 corner');assert.equal(spin.pos,12);assert.equal(spin.speed,1);
  const grip=R.raceStep({...base,pos:10,speed:6},'virage');assert.equal(grip.spun,false);assert.equal(grip.ex,2);assert.equal(grip.wear,2);
  const turbo=R.raceStep({...base,pos:0,speed:2},'turbo');assert.equal(turbo.mv,5);assert.equal(turbo.fuel,10-2-1);
  const dry=R.raceStep({...base,fuel:1,speed:2},'turbo');assert.equal(dry.mv,2,'no turbo without 2 fuel');
  const tyres=R.raceStep({...base,wear:5,speed:7},'pneus');assert.equal(tyres.wear,0);assert.equal(tyres.mv,2);
  assert.equal(R.raceStep({...base,wear:6,speed:8},null).speed,5,'worn tyres cap speed');
  assert.equal(R.raceStep({...base,speed:8,top:5},null).speed,5,'AI engine cap');
});

test('Abyss Archive: lamp, surface delivery, cancellation and oxygen failure',()=>{
  const B=A.abyss,ab=B.newAbyss('u',1);ab.depth=4;ab.event='calme';ab.tools.hand=['lampe','sonde','cable'];
  assert.deepEqual(B.abyssTargets(ab,'lampe').map(t=>t.k),['search']);assert.deepEqual(B.abyssTargets(ab,'sonde'),[],'nothing to cancel');
  B.abyssTurn(ab,0,{k:'search'});assert.equal(ab.carried,2,'+1 and +1 from level 4');
  ab.event='perdu';ab.tools.hand=['sonde','cable','lampe'];B.abyssTurn(ab,0,{k:'cancel'});assert.equal(ab.carried,2,'probe cancels the loss');
  ab.event='calme';ab.tools.hand=['cable','lampe','lampe'];const o=ab.o2;B.abyssTurn(ab,0,{k:'move',to:1});assert.equal(ab.depth,1);assert.equal(ab.o2,o-1);
  ab.event='calme';B.abyssTurn(ab,ab.tools.hand.length,{k:'move',to:0});assert.equal(ab.delivered,2);assert.equal(ab.carried,0);assert.equal(ab.o2,ab.o2max);
  const dead=B.newAbyss('w',1);dead.depth=6;dead.o2=2;dead.carried=2;dead.event='calme';B.abyssTurn(dead,-1,null);assert.equal(dead.over,'ai');assert.equal(dead.carried,0);
  const win=B.newAbyss('x',1);win.depth=1;win.carried=3;win.delivered=2;win.event='calme';B.abyssTurn(win,win.tools.hand.length,{k:'move',to:0});assert.equal(win.over,'player');
});

test('Avatar League: melee reaches the front row, guard halves, jamming skips a turn',()=>{
  const L=A.league,lg=L.newLeague('u',1,'equilibre');
  const docker=lg.teams.p[0];assert.equal(docker.key,'docker');
  const foes=lg.teams.a;foes.forEach(x=>{x.row='back';});foes[1].row='front';
  lg.actor=docker;assert.deepEqual(L.leagueTargets(lg,docker,0),[foes[1]],'melee: front row only');
  foes[1].guard=1;const hp=foes[1].hp;L.leagueAct(lg,0,foes[1]);assert.equal(foes[1].hp,hp-2,'4 halved by guard');assert.equal(foes[1].guard,0);
  const lg2=L.newLeague('v',1,'controle'),net=lg2.teams.p[1];assert.equal(net.key,'netrun');lg2.actor=net;lg2.queue=[];
  const t=lg2.teams.a[0];L.leagueAct(lg2,0,t);assert.equal(t.jam,true);assert.equal(net.cd[0],2,'cooldown set');
  assert.equal(L.leagueJudge({teams:{p:[{hp:5,max:10}],a:[{hp:2,max:10}]}}),'player');
});

test('Atelier Chronicle: recipes with scrap joker, orders are delivered and replaced',()=>{
  const T=A.atelier;assert.deepEqual(T.atelierUse(['p:lanterne','verre','ferraille'],'lanterne',0),[1,2]);
  assert.equal(T.atelierUse(['p:drone','metal','circuit'],'drone',0),null,'missing a circuit');
  const at=T.newAtelier('u',1);at.open[0]={id:99,piece:'gilet',client:'Test',pts:4};at.sides.p.hand=['p:gilet','tissu','metal','verre'];at.acts=2;
  const t=T.atelierTargets(at,'p',0).find(x=>x.k==='craft'&&x.order===0);assert.ok(t);
  const left=at.orders.length;assert.equal(T.atelierDo(at,'p',0,t),true);
  assert.deepEqual(at.sides.p.hand,['verre']);assert.equal(at.sides.p.done,1);assert.equal(at.sides.p.pts,4);assert.equal(at.open.length,4);assert.equal(at.orders.length,left-1);
  assert.equal(at.acts,1);T.atelierDo(at,'p',0,{k:'recycle'});assert.equal(at.acts,0);assert.deepEqual(T.atelierTargets(at,'p',0),[],'no action left');
});

test('Criée: fictional-credit auction goes to the last bidder; delivery needs distance and the required type',()=>{
  const K=A.criee,cr=K.newCriee('u',1),au=cr.auction,first=au.active[0];
  assert.equal(K.crieeBid(cr,au.active[1],1),false,'not your turn');
  const p0=au.price;assert.equal(K.crieeBid(cr,first,2),true);assert.equal(au.price,p0+2);assert.equal(au.leader,first);
  const lot=cr.lot;for(let k=0;k<3;k++){const b=au.active[au.turn];K.crieeBid(cr,b,0);}
  assert.ok(cr.bidders[first].held.includes(lot),'sold to the leader');assert.equal(cr.bidders[first].credits,20-(p0+2));
  const B=cr.bidders[0];cr.phase='deliver';const l={name:'x',value:6,dist:4,need:'quai',prog:0,kinds:[],done:false};B.held=[l];B.hand=['route','route','quai'];
  K.crieeDeliver(cr,0,0,l);K.crieeDeliver(cr,0,0,l);assert.equal(l.done,false,'distance reached but no quai');
  K.crieeDeliver(cr,0,0,l);assert.equal(l.done,true);assert.equal(B.score,6);
  K.crieeFinal(cr);assert.ok(['player','ai'].includes(cr.over));
});

test('source contains no forbidden strings',()=>{
  const banned=['Math.random','localStorage','sessionStorage','indexedDB','setItem(','new Audio(','fetch(','<'+'/script','function interact(','function nearest(',
    'function announce(','function integrateVehicle(','id="pause"','global.__SOMA_V53_CORE__=api','const V29_DATA=','state.','setTimeout','setInterval','document.','.mp3','.ogg','.wav'];
  for(const s of banned)assert.equal(SRC.includes(s),false,s);
  assert.ok(!/window\.(?!__)/.test(SRC.replace("typeof window!=='undefined'?window:globalThis",'')),'no window access');
});
