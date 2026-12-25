'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const R=require('../../src/v79/arcade-retro.js');
const SRC=path.resolve(__dirname,'../../src/v79/arcade-retro.js');
const IDS=['shmup','platform-darse','platform-panier','maze','dive'];
const RANKS=['S','A','B','C','D'];
const env=(difficulty,seed,settings={})=>({difficulty,seed,training:false,options:{},audio:null,settings});
const fakeCtx=()=>new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:10}):(k==='createLinearGradient'||k==='createRadialGradient')?()=>({addColorStop(){}}):
  (typeof k==='string'?(k in t?t[k]:()=>{}):undefined),set:(t,k,v)=>{t[k]=v;return true;}});
function play(id,difficulty,seed,{bot=true,draw=false,settings={}}={}){
  const M=R.MODULES[id],g=M.create(env(difficulty,seed,settings)),ctx=fakeCtx();g.start?.();let steps=0;
  for(;steps<10800&&!g.finished;steps++){if(bot)M.bot(g,1/30);g.update(1/30);if(draw&&steps%60===0)g.draw(ctx,1280,720);}
  if(draw)g.draw(ctx,1280,720);
  return {g,steps,res:g.result()};
}
function validResult(r){
  assert.ok(Number.isInteger(r.score)&&r.score>=0,`score ${r.score}`);assert.ok(RANKS.includes(r.rank));
  assert.equal(typeof r.completed,'boolean');assert.equal(typeof r.detail,'string');assert.ok(r.detail.length>0);
}

test('modules expose the arcade contract with a bot and 3 control lines',()=>{
  assert.deepEqual(Object.keys(R.MODULES),IDS);
  for(const id of IDS){const M=R.MODULES[id];assert.equal(M.id,id);assert.equal(M.kind,'arcade');assert.equal(M.controls.length,3);
    assert.equal(typeof M.bot,'function');assert.deepEqual(M.options(),[]);
    const g=M.create(env('normal','x'));for(const f of ['key','pointer','update','draw','result','inspect'])assert.equal(typeof g[f],'function',`${id}.${f}`);
    assert.equal(g.finished,false);assert.equal(g.key('Escape',true,{}),false);assert.equal(g.key('KeyP',true,{}),false);
    assert.equal(R.MODULES[id].create(env('normal','x')).inspect().kind,id);}
});

for(const id of IDS)test(`${id}: the bot finishes normal on at least 2 of 3 seeds, with valid results and drawing`,()=>{
  let won=0;
  for(const seed of ['t1','t2','t3']){const {g,steps,res}=play(id,'normal',seed,{draw:true});
    assert.ok(g.finished,`${id} ${seed} not finished after ${steps} steps`);assert.ok(steps<=10800);validResult(res);
    assert.equal(g.inspect().kind,id);JSON.parse(JSON.stringify(g.inspect()));if(res.completed)won++;}
  assert.ok(won>=2,`${id}: ${won}/3 completed`);
});

test('every game ends alone within 6 simulated minutes without input (initiation and master)',()=>{
  for(const id of IDS)for(const d of ['initiation','master']){const {g,steps,res}=play(id,d,'idle',{bot:false});
    assert.ok(g.finished,`${id} ${d}`);assert.ok(steps<=10800);validResult(res);assert.equal(res.completed,false);}
});

test('determinism: same seed and bot give the same result',()=>{
  for(const id of IDS){const a=play(id,'normal','det').res,b=play(id,'normal','det').res;assert.deepEqual(a,b,id);}
});

test('accessibility settings draw without error on every game',()=>{
  for(const id of IDS){const g=R.MODULES[id].create(env('expert','hc',{highContrast:true,reduceMotion:true}));const ctx=fakeCtx();
    for(let i=0;i<90;i++){R.MODULES[id].bot(g,1/30);g.update(1/30);}g.draw(ctx,1280,720);}
});

test('difficulty changes lives, speeds and limits',()=>{
  const ini=id=>R.MODULES[id].create(env('initiation','d')),mas=id=>R.MODULES[id].create(env('master','d'));
  assert.ok(ini('shmup').lives>mas('shmup').lives);assert.ok(ini('shmup').bombs>mas('shmup').bombs);
  assert.ok(R.plat.DARSE.foe[0]<R.plat.DARSE.foe[3]);assert.ok(ini('platform-darse').lives>mas('platform-darse').lives);
  assert.ok(R.plat.PANIER.pot[0]>R.plat.PANIER.pot[3]);assert.ok(R.maze.MAZE.eraser[0]<R.maze.MAZE.eraser[3]);
  assert.ok(ini('dive').o2max>mas('dive').o2max);assert.ok(ini('dive').limit>mas('dive').limit);
  for(const id of IDS)assert.ok((ini(id).limit??R.shmup.SHMUP.time)<=360);
});

test('shmup patterns: fan, ring and aimed shots are exact',()=>{
  const f=R.shmup.fan(0,0,Math.PI/2,3,.35,100);assert.equal(f.length,3);
  for(const b of f)assert.ok(Math.abs(Math.hypot(b.vx,b.vy)-100)<1e-9);assert.ok(Math.abs(f[1].vx)<1e-9&&f[1].vy>0);
  const r=R.shmup.ring(5,5,10,50);assert.equal(r.length,10);assert.ok(Math.abs(r.reduce((s,b)=>s+b.vx,0))<1e-6);
  const a=R.shmup.aimed(0,0,30,40,10);assert.ok(Math.abs(a.vx-6)<1e-9&&Math.abs(a.vy-8)<1e-9);
  const g=R.MODULES.shmup.create(env('normal','b'));g.eb.push(R.shmup.aimed(640,100,640,600,100));const before=g.bombs;g.key('KeyD',true,{repeat:false});
  assert.equal(g.bombs,before-1);assert.equal(g.eb.length,0);g.key('KeyD',true,{repeat:true});assert.equal(g.bombs,before-1);
});

test('platform physics: variable jump, one-way passage, ladder and laundry bounce',()=>{
  const {platStep,PHYS,T}=R.plat;
  const world=rows=>({at:(c,r)=>c<0||c>=rows[0].length?'#':r<0||r>=rows.length?'.':rows[r][c],movers:[]});
  const flat=world(['......','......','......','......','......','######']);
  const peak=held=>{const p={x:100,y:5*T-PHYS.h,vx:0,vy:0,ground:true,climb:false,coyote:0,buf:0,jumping:false,on:null};let top=p.y,first=true;
    for(let i=0;i<60;i++){platStep(p,{jump:held||first,jumpPress:first},1/120,flat);first=false;top=Math.min(top,p.y);}return 5*T-PHYS.h-top;};
  const full=peak(true),short=peak(false);assert.ok(full>100&&full<125,`full ${full}`);assert.ok(short<full*.6,`short ${short}`);
  const oneway=world(['......','......','......','------','......','######']);
  const p={x:100,y:5*T-PHYS.h,vx:0,vy:0,ground:true,climb:false,coyote:0,buf:0,jumping:false,on:null};let first=true;
  for(let i=0;i<120;i++){platStep(p,{jump:true,jumpPress:first},1/60,oneway);first=false;}
  assert.equal(p.y+PHYS.h,3*T);assert.ok(p.ground,'lands on the walkway after passing through it');
  const lad=world(['......','......','--H---','..H...','..H...','######']);
  const q={x:2*T+8,y:5*T-PHYS.h,vx:0,vy:0,ground:true,climb:false,coyote:0,buf:0,jumping:false,on:null};
  for(let i=0;i<120&&!(q.ground&&q.y+PHYS.h===2*T);i++)platStep(q,{up:true},1/30,lad);assert.equal(q.y+PHYS.h,2*T);assert.ok(q.ground&&!q.climb);
  const line=world(['......','......','......','......','..L...','######']);
  const b={x:2*T+8,y:4*T-PHYS.h-2,vx:0,vy:0,ground:false,climb:false,coyote:0,buf:0,jumping:false,on:null};
  const ev=platStep(b,{},1/30,line);assert.ok(ev.includes('bounce'));assert.equal(b.vy,-PHYS.bounce);
});

test('platform levels are well formed and stomping/hurting follow the rules',()=>{
  for(const L of [...R.plat.DARSE_LEVELS,...R.plat.PANIER_SECTIONS]){const all=L.rows.join('');
    assert.equal(all.split('P').length-1,1,L.name);assert.equal(all.split('E').length-1,1,L.name);assert.ok(new Set(L.rows.map(r=>r.length)).size===1,L.name);}
  assert.equal(R.plat.PANIER_ROUTES.length,3);
  const g=R.MODULES['platform-darse'].create(env('normal','s'));const lives=g.lives;g.hurt(1);assert.equal(g.lives,lives-1);g.hurt(1);assert.equal(g.lives,lives-1,'invulnerable after a hit');
  const f=g.foes[0];g.stomp(f);assert.equal(f.alive,false);
  const h=R.MODULES['platform-panier'].create(env('normal','s'));h.stomp(h.foes[0]);assert.ok(h.foes[0].alive&&h.foes[0].stun>0,'cats are stunned, not destroyed');
});

test('maze rules: BFS, no reversal, ambush target, firewall charges and blocking',()=>{
  const {mazeParse,mazeBfs,chooseDir,ambushTarget,MAZES,MAZE}=R.maze;
  for(const rows of MAZES){const m=mazeParse(rows);assert.equal(m.homes.length,3);const d=mazeBfs(m,[m.start]);
    for(let i=0;i<d.length;i++)if(m.frag[i])assert.ok(d[i]>=0,'every fragment is reachable');}
  const m=mazeParse(['#####','#...#','#.#.#','#...#','#####']);
  const d=mazeBfs(m,[[1,1]]);assert.equal(d[3*5+3],4);
  assert.equal(chooseDir(m,1,1,null,[3,1]),'right');assert.notEqual(chooseDir(m,2,1,'right',[1,1]),'left','no reversal while another way exists');
  assert.equal(chooseDir(m,1,1,null,[3,1],j=>j===1*5+2),'down','firewall cell is avoided');
  assert.deepEqual(ambushTarget(m,[1,1],'right'),[3,1]);
  const g=R.MODULES.maze.create(env('normal','fw'));const n=g.charges;
  g.pl.c=1;g.pl.r=1;g.pl.tc=1;g.pl.tr=1;assert.equal(g.firewall(),true);assert.equal(g.charges,n-1);assert.equal(g.firewall(),false,'one firewall per cell');
  g.pl.c=2;g.pl.tc=2;g.firewall();g.pl.c=3;g.pl.tc=3;assert.equal(g.firewall(),false,`at most ${MAZE.maxFw} at once`);
  g.update(MAZE.fw+.01);assert.equal(g.fws.length,0,'firewalls expire');
});

test('dive rules: oxygen refills at surface and vents, drains elsewhere; lamp reveals dark artefacts',()=>{
  const {oxygenStep,DIVE}=R.dive;
  assert.equal(oxygenStep(10,1,{surface:false,vent:false,max:60}),9);
  assert.equal(oxygenStep(10,1,{surface:true,vent:false,max:60}),10+DIVE.breath);
  assert.equal(oxygenStep(10,1,{surface:false,vent:true,max:60}),10+DIVE.vent-1);
  assert.equal(oxygenStep(59,1,{surface:true,max:60}),60);
  const g=R.MODULES.dive.create(env('normal','l'));assert.equal(g.arts.length,8);
  assert.ok(g.arts.some(a=>!a.seen)&&g.arts.some(a=>a.seen),'some artefacts need the lamp');
  const a=g.arts.find(x=>!x.seen);g.p.x=a.x+60;g.p.y=a.y;g.update(1/30);assert.equal(a.got,false);assert.equal(a.seen,false);
  g.key('KeyD',true,{repeat:false});assert.equal(g.lamp,true);g.update(1/30);assert.equal(a.seen,true);
});

test('source contains no forbidden strings',()=>{
  const src=fs.readFileSync(SRC,'utf8');
  for(const s of ['Math.random','localStorage','sessionStorage','indexedDB','setItem(','new Audio(','fetch(','</'+'script','function interact(','function nearest(',
    'function announce(','function integrateVehicle(','id="pause"','global.__SOMA_V53_CORE__=api','const V29_DATA=','state.','setTimeout','setInterval','document.','Date.now','performance.now'])
    assert.equal(src.includes(s),false,s);
  assert.ok(src.includes('root.__SOMA_ARCADE79_RETRO__=API'));
});
