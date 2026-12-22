'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const P=require('../../src/v79/arcade-gacha.js');
const SRC=fs.readFileSync(path.resolve(__dirname,'../../src/v79/arcade-gacha.js'),'utf8');
const ENGINES=['gacha-wall','barber-cut','panisse-drop','navette-scoop','grand-gabian'],DT=1/30,MAX=10800;
const ctx=new Proxy(function(){},{get:(t,k)=>k==='measureText'?()=>({width:10}):ctx,set:()=>true,apply:()=>ctx});
const env=(difficulty,seed,extra={})=>({difficulty,seed,training:false,options:{},audio:null,settings:{},...extra});
function play(id,difficulty,seed,{bot=true,extra}={}){
  const m=P.MODULES[id],g=m.create(env(difficulty,seed,extra));let i=0;
  for(;i<MAX&&!g.finished;i++){if(bot)m.bot(g,DT);g.update(DT);if(i%30===0)g.draw(ctx,1280,720);}
  g.draw(ctx,1280,720);JSON.stringify(g.inspect());return {g,res:g.result()};
}
const press=(g,c,n=1)=>{for(let i=0;i<n;i++)g.key(c,true,{repeat:false});};

test('contract: engines, frozen prizes owned by their engine, no paid or hidden randomness in the source',()=>{
  assert.deepEqual(Object.keys(P.MODULES),ENGINES);assert(Object.isFrozen(P.PRIZES));
  for(const [id,p] of Object.entries(P.PRIZES)){assert(id.startsWith(p.engine+'-'));assert(ENGINES.includes(p.engine));assert(p.name);}
  assert.equal(Object.keys(P.PRIZES).length,56+3+2+3+1);
  assert.doesNotMatch(SRC,/Math\.random|localStorage|<\/script|credits|function interact\(|function nearest\(/i);
});
for(const id of ENGINES)test(`${id}: bot wins most games at every level, idle games end, results are deterministic`,()=>{
  for(const d of ['initiation','normal','expert','master']){let won=0;
    for(const s of ['a','b','c','d','e']){const {g,res}=play(id,d,s);assert(g.finished);if(res.completed)won++;assert(res.score>0);for(const p of res.prizes)assert.equal(P.PRIZES[p].engine,id);}
    assert(won>=3,`${id}/${d} ${won}/5`);assert(play(id,d,'idle',{bot:false}).g.finished,`${id}/${d} idle`);}
  assert.deepEqual(play(id,'expert','x').res,play(id,'expert','x').res);
  const t=play(id,'normal','a',{extra:{training:true,settings:{reduceMotion:true,highContrast:true}}}).res;assert.deepEqual(t.prizes,[]);assert.equal(t.completed,false);
});
test('gacha: finite stock drawn without replacement, displayed odds are the real ones, one secret per machine',()=>{
  const st=P.wall.wallStock('s','santons');assert.equal(st.length,24);assert.equal(st.filter(x=>x===6).length,1);
  const o=P.wall.wallOdds(st);assert(Math.abs(o.reduce((a,b)=>a+b)-1)<1e-9);assert.equal(o[6],1/24);
  // Équité de l'ordre : sur 6 000 stocks, la secrète sort en premier environ une fois sur vingt-quatre.
  let first=0;for(let i=0;i<6000;i++)if(P.wall.wallStock('q'+i,'chats')[0]===6)first++;assert(Math.abs(first/6000-1/24)<.01,String(first/6000));
  const g=P.MODULES['gacha-wall'].create(env('initiation','s'));const before=g.stock[0].slice();
  press(g,'Space',1);assert.equal(g.tokens,11);press(g,'Space',3);assert.equal(g.stock[0].length,23);assert.equal(g.last,before[0]);
  for(let i=0;i<40;i++)g.update(DT);assert.equal(g.phase,'capsule');assert.equal(g.won.length,0,'nothing is granted before the capsule is opened');
  press(g,'Space');assert.equal(g.phase,'open');assert.deepEqual(g.won,['gacha-wall-santons-'+(before[0]+1)]);
});
test('gacha: the wall column picks the starting machine; two duplicates buy one token',()=>{
  const g=P.MODULES['gacha-wall'].create(env('normal','s',{options:{serie:'mechas'}}));assert.equal(g.inspect().machine,'mechas');
  const n=g.tokens;press(g,'KeyD');assert.equal(g.tokens,n);g.own[g.m]=[3,1,0,0,0,0,0];press(g,'KeyD');assert.equal(g.tokens,n+1);assert.deepEqual(g.own[g.m],[1,1,0,0,0,0,0]);
});
test('displayed rules: string cut, bounce, pusher, giant claw',()=>{
  assert.equal(P.cut.cutPower(0),.6);assert(Math.abs(P.cut.cutPower(23)-.3)<1e-9);assert.equal(P.cut.cutPower(46),0);
  const D=P.drop,x=D.DROP.x0+2*D.DROP.cell,y=D.DROP.y0+3*D.DROP.cell;assert.equal(D.dropCell(x,y,1),4*7+2);assert.equal(D.dropCell(x,y,-1),2*7+2);
  assert.equal(P.scoop.pushGain(8,0),8);assert.equal(P.scoop.pushGain(8,1),4);
  const w=P.giant.GIANT.w/2;assert(P.giant.giantPull(500+w*.72,500,.5)===150);assert(P.giant.giantPull(500,500,.5)<30);assert.equal(P.giant.giantPull(500+w*1.1,500,.5),0);
});
test('giant claw: each button works once per try, release is what moves on',()=>{
  const g=P.MODULES['grand-gabian'].create(env('normal','s'));g.key('ArrowRight',true,{});for(let i=0;i<30;i++)g.update(DT);g.key('ArrowRight',false,{});
  assert.equal(g.phase,'z');const x=g.x;g.key('ArrowRight',true,{});g.update(DT);assert.equal(g.x,x);
  g.key('ArrowUp',true,{});g.update(DT);g.key('ArrowUp',false,{});assert.equal(g.phase,'grab');assert.equal(g.used,1);
});
