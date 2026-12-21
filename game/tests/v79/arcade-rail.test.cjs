'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const A=require('../../src/v79/arcade-rail.js');
const FILE=path.resolve(__dirname,'../../src/v79/arcade-rail.js');
const IDS=['rail-euromed','rail-neree','rail-pursuit','rail-garlaban','rail-if','mecha','defender'];
const KIND={mecha:'mecha',defender:'defender'};

const fake=()=>new Proxy(function(){},{get:(t,k)=>k==='measureText'?()=>({width:10}):(k==='createLinearGradient'||k==='createRadialGradient')?()=>({addColorStop(){}}):()=>{},set:()=>true});
const env=(difficulty,seed,settings={})=>({difficulty,seed,training:false,options:{},audio:null,settings});
function play(id,difficulty,seed,{bot=true,settings}={}){
  const m=A.MODULES[id],g=m.create(env(difficulty,seed,settings)),ctx=fake();g.start?.();let n=0;
  while(!g.finished&&n<10800){if(bot)m.bot(g,1/30);g.update(1/30);if(n%60===0)g.draw(ctx,1280,720);n++;}
  g.draw(ctx,1280,720);return {g,n,res:g.result()};
}
function validResult(r){
  assert(Number.isInteger(r.score)&&r.score>=0,'score');assert(['S','A','B','C','D'].includes(r.rank),'rank');
  assert.equal(typeof r.completed,'boolean');assert.equal(typeof r.detail,'string');assert(r.detail.length>0);
}

test('modules exposent l’API arcade attendue',()=>{
  assert.deepEqual(Object.keys(A.MODULES).sort(),IDS.slice().sort());
  for(const id of IDS){const m=A.MODULES[id];assert.equal(m.id,id);assert.equal(m.kind,'arcade');assert.equal(m.controls.length,3);
    assert.equal(typeof m.bot,'function');assert.deepEqual(m.options(),[]);
    const g=m.create(env('normal','x'));for(const k of ['key','pointer','update','draw','result','inspect'])assert.equal(typeof g[k],'function',id+'.'+k);
    assert.equal(g.finished,false);assert.equal(g.reason,'');assert.equal(g.key('Escape',true,{}),false);assert.equal(g.key('KeyP',true,{}),false);
    JSON.stringify(g.inspect());}
});

for(const id of IDS)test(`${id} : le bot gagne en normal (≥ 2/3 graines), résultat et dessin valides`,()=>{
  let wins=0;
  for(const seed of ['t1','t2','t3']){const {g,n,res}=play(id,'normal',seed);
    assert(g.finished,`${id}/${seed} terminé`);assert(n<=10800);validResult(res);
    assert.equal(g.inspect().kind,KIND[id]||id);JSON.stringify(g.inspect());if(res.completed)wins++;}
  assert(wins>=2,`${id} : ${wins}/3`);
});

for(const id of IDS)test(`${id} : sans entrée, fin en ≤ 6 min (initiation et master), y compris contraste élevé / mouvement réduit`,()=>{
  for(const d of ['initiation','master']){const {g,n,res}=play(id,d,'idle',{bot:false,settings:{highContrast:true,reduceMotion:true}});
    assert(g.finished,`${id}/${d}`);assert(n<=10800);validResult(res);assert.equal(res.completed,false,'aucune victoire sans jouer');}
});

test('déterminisme : même graine et même bot → même résultat',()=>{
  for(const id of IDS)assert.deepEqual(play(id,'expert','det').res,play(id,'expert','det').res,id);
});

test('la difficulté change vraiment les paramètres',()=>{
  const s0=A.core.railSchedule(A.rail.RAIL['rail-euromed'].sectors[0].waves,0,'s'),s3=A.core.railSchedule(A.rail.RAIL['rail-euromed'].sectors[0].waves,3,'s');
  assert(s3.length>s0.length);
  const w0=A.defender.defenderWave(3,0,'s'),w3=A.defender.defenderWave(3,3,'s');assert(w3.length>w0.length&&w3[0].speed>w0[0].speed);
  assert(A.mecha.MECHA.fireEvery[3]<A.mecha.MECHA.fireEvery[0]&&A.mecha.MECHA.travel[3]<A.mecha.MECHA.travel[0]);
  assert(A.DM.speed[3]>A.DM.speed[0]&&A.DM.life[3]<A.DM.life[0]);
  // Plus de cibles en master qu'en initiation pour le même bot.
  assert(play('rail-garlaban','master','t1').g.kills>play('rail-garlaban','initiation','t1').g.kills);
});

test('cœur partagé : viseur, impacts, priorité des cibles masquantes',()=>{
  const a=A.core.stepAim({x:640,y:360},{right:true,up:true},.5);assert.equal(a.x,640+380);assert.equal(a.y,80);
  assert.deepEqual(A.core.stepAim({x:50,y:90},{left:true},1),{x:40,y:90});
  const net={x:100,y:100,r:48,s:1,z:0,solid:true},diver={x:100,y:100,r:15,s:1,z:2,solid:true,friendly:true};
  assert.equal(A.core.pickAt([net,diver],100,105),diver,'le plongeur masque le centre du filet');
  assert.equal(A.core.pickAt([net,diver],130,100),net,'le bord du filet libère');
  assert.equal(A.core.pickAt([net,diver],200,200),null);
  assert.equal(A.core.pickAt([{...net,solid:false}],100,100),null);
  assert.deepEqual([0,4,5,9,10,15,40].map(A.core.comboMult),[1,1,2,2,3,4,4]);
  const sch=A.core.railSchedule([{at:2,type:'x',n:3,gap:1,fixed:true}],3,'k');assert.equal(sch.length,3);assert(sch.every((e,i)=>i===0||e.at>=sch[i-1].at));
  assert.deepEqual(sch,A.core.railSchedule([{at:2,type:'x',n:3,gap:1,fixed:true}],3,'k'));
});

test('règles rail : filet, plongeur, civil, portée, chargeur',()=>{
  const n=A.MODULES['rail-neree'].create(env('normal','u'));
  const net=n.spawn('net',400,300);n.cfg.spawned(n,net);
  n.fire(400,300);assert.equal(n.hurt,1,'tirer au centre touche le plongeur');assert.equal(n.oxy,90);
  n.cd=0;n.fire(440,300);n.cd=0;n.fire(440,300);assert.equal(n.saved,1,'2 tirs sur le filet libèrent le plongeur');
  for(let i=0;i<10;i++){n.cd=0;n.fire(10,700);}assert.equal(n.ammo,0);assert.equal(n.fire(400,300),null);
  n.key('KeyD',true,{repeat:false});n.update(1.2);assert.equal(n.ammo,6);
  const p=A.MODULES['rail-pursuit'].create(env('normal','u'));const eng=p.ents.find(e=>e.type==='engine');
  p.dist=80;p.fire(eng.x,eng.y);assert.equal(eng.hp,eng.max,'hors de portée');
  p.dist=30;for(let i=0;i<eng.max;i++){p.cd=0;p.reloadT=0;p.ammo=10;p.fire(eng.x,eng.y);}assert.equal(p.stopped,1,'moteur détruit = fourgon stoppé');
  const civ=p.spawn('civil',640,480,{vx:0});p.cd=0;const d0=p.dist;p.fire(640,480);assert.equal(p.civHits,1);assert.equal(p.dist,d0+14);
});

test('Euromed : la victoire exige les 3 points faibles du boss ; Garlaban : balises',()=>{
  const g=A.MODULES['rail-euromed'].create(env('normal','b'));g.sector=2;g.nextSector();
  const weak=g.ents.filter(e=>e.type==='weak');assert.equal(weak.length,3);
  const body=g.ents.find(e=>e.type==='crane');assert.equal(g.pickAt(body.x,body.y-30),null,'la carcasse ne compte pas');
  for(const w of weak)while(!w.dead){g.cd=0;g.reloadT=0;g.ammo=8;g.fire(w.x,w.y);}
  assert(g.finished);assert.equal(g.result().completed,true);
  const b=A.MODULES['rail-garlaban'].create(env('normal','b'));assert.equal(b.alive().length,3);
  const dr=b.spawn('heavy',300,520,{tgt:b.beacons[0]});for(let i=0;i<30;i++)b.update(1/30);assert(dr.dead);assert(b.byId(b.beacons[0]).hp<100);
});

test('Mecha : salves, coups, manches',()=>{
  const M=A.mecha;
  assert.equal(M.salvoHits(0,.1),true);assert.equal(M.salvoHits(0,.3),false);
  assert.equal(M.mechaHit(640,330,640,290),'core');assert.equal(M.mechaHit(640,330,700,400),'body');assert.equal(M.mechaHit(640,330,900,330),null);
  assert.equal(M.roundWinner(50,0,false),'player');assert.equal(M.roundWinner(0,20,false),'ai');assert.equal(M.roundWinner(40,40,false),null);
  assert.equal(M.roundWinner(40,30,true),'player');assert.equal(M.roundWinner(30,30,true),'draw');
  const g=A.MODULES.mecha.create(env('normal','m'));g.update(2);
  for(let i=0;i<20;i++){g.cd=0;g.fire(640,9999);}assert.equal(g.shots,Math.ceil(100/A.mecha.MECHA.shotHeat));assert(g.locked,'surchauffe');assert.equal(g.fire(640,330),null);
});

test('Port Defender : explosion circulaire, temps de vol, vagues',()=>{
  const D=A.defender;
  assert.equal(D.blastRadius(0),0);assert.equal(D.blastRadius(D.DEF.grow),D.DEF.blast);assert.equal(D.blastRadius(D.blastLife()+.01),0);
  assert(Math.abs(D.flightTime([0,0],[820,0])-1)<1e-9);
  const g=A.MODULES.defender.create(env('normal','d'));const ammo=g.bats[0].ammo;
  g.key('KeyD',true,{repeat:false});assert.equal(g.bats[0].ammo,ammo-1,'D = batterie gauche');
  g.mis.push({id:99,x:640,y:300,x0:640,tx:640,ty:650,speed:1,kind:'missile',t:0,u:0});g.blasts.push({x:640,y:300,t:D.DEF.grow,R:D.DEF.blast});
  g.update(1/30);assert(!g.mis.some(m=>m.id===99));assert.equal(g.kills,1);
  g.sites.forEach(s=>s.ok=false);g.update(1/30);assert(g.finished);assert.equal(g.result().completed,false);
});

test('le fichier source respecte les interdits',()=>{
  const src=fs.readFileSync(FILE,'utf8');
  for(const bad of ['Math.random','localStorage','sessionStorage','indexedDB','setItem(','new Audio(','fetch(','</'+'script','function interact(','function nearest(',
    'function announce(','function integrateVehicle(','id="pause"','global.__SOMA_V53_CORE__=api','const V29_DATA=','state.','setTimeout','setInterval','document.','Date.now','performance.now','Escape','KeyP','Backspace'])
    assert(!src.includes(bad),bad);
  assert(src.includes('root.__SOMA_ARCADE79_RAIL__=API'));
});
