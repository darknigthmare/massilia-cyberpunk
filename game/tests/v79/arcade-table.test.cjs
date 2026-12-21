'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const SRC=path.join(__dirname,'..','..','src','v79','arcade-table.js');
const A=require(SRC);

const fakeCtx=()=>new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:10}):(k==='createLinearGradient'||k==='createRadialGradient')?()=>({addColorStop(){}}):k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true;}});
const env=(difficulty,seed,options={},settings={})=>({difficulty,seed,training:false,options,audio:null,settings:{reduceMotion:false,highContrast:false,volume:.5,speed:1,offsetMs:0,...settings}});
const MAX=10800;
function run(id,difficulty,seed,{bot=true,options={},settings={}}={}){
  const m=A.MODULES[id],g=m.create(env(difficulty,seed,options,settings)),ctx=fakeCtx();g.start?.();let steps=0;
  while(!g.finished&&steps<MAX){if(bot)m.bot(g,1/30);g.update(1/30);if(steps%60===0)g.draw(ctx,1280,720);steps++;}
  g.draw(ctx,1280,720);return {g,steps,res:g.result()};
}
function validResult(r){
  assert.ok(Number.isInteger(r.score)&&r.score>=0,'score');assert.ok(['S','A','B','C','D'].includes(r.rank));
  assert.equal(typeof r.completed,'boolean');assert.equal(typeof r.detail,'string');assert.ok(r.detail.length>0);
}
const RUNS=[['belote',{}],['tarot',{}],['table-nova',{jeu:'nova'}],['table-nova',{jeu:'phares'}]];

for(const [id,options] of RUNS){
  test(`${id} ${options.jeu||''} : bot normal sur 3 graines`,()=>{
    let done=0;
    for(const seed of ['t1','t2','t3']){const {g,steps,res}=run(id,'normal',seed,{options});
      assert.ok(g.finished,`${id} ${seed} fini (${steps} pas)`);validResult(res);
      assert.equal(g.inspect().kind,id==='table-nova'?'table-nova':id);JSON.stringify(g.inspect());
      if(id==='table-nova')done+=res.completed?1:0;else{assert.ok(res.score>0);done++;}}
    assert.ok(done>=2,`${id} : ${done}/3`);
  });
  test(`${id} ${options.jeu||''} : fin garantie sans entrée`,()=>{
    for(const d of ['initiation','master']){const {g,steps,res}=run(id,d,'idle',{bot:false,options,settings:{reduceMotion:true,highContrast:true}});
      assert.ok(g.finished&&steps<MAX,`${id} ${d} ${steps}`);validResult(res);}
  });
  test(`${id} ${options.jeu||''} : déterminisme`,()=>{
    assert.deepEqual(run(id,'expert','det',{options}).res,run(id,'expert','det',{options}).res);
  });
}

test('belote : règles pures',()=>{
  const B=A.belote;
  assert.equal(B.DECK.length,32);
  assert.equal(B.DECK.reduce((s,c)=>s+B.cardPoints(c,'H'),0),152);
  assert.equal(B.cardPoints('JH','H'),20);assert.equal(B.cardPoints('9H','H'),14);assert.equal(B.cardPoints('JS','H'),2);assert.equal(B.cardPoints('9S','H'),0);
  // trickWinner : atout bat tout ; sinon plus forte de la couleur demandée
  assert.equal(B.trickWinner([{p:0,c:'AS'},{p:1,c:'7H'},{p:2,c:'TS'},{p:3,c:'KS'}],'H'),1);
  assert.equal(B.trickWinner([{p:0,c:'9H'},{p:1,c:'AH'},{p:2,c:'JH'},{p:3,c:'TH'}],'H'),2);
  assert.equal(B.trickWinner([{p:0,c:'TS'},{p:1,c:'AD'},{p:2,c:'KS'},{p:3,c:'AS'}],'H'),3);
  // fournir
  assert.deepEqual(B.legalCards(['7S','AS','JH','KD'],[{p:3,c:'9S'}],'H',0).sort(),['7S','AS']);
  // couper quand on n'a pas la couleur et que l'adversaire est maître
  assert.deepEqual(B.legalCards(['JH','KD','8C'],[{p:3,c:'9S'}],'H',0),['JH']);
  // partenaire maître : libre
  assert.deepEqual(B.legalCards(['JH','KD','8C'],[{p:1,c:'7S'},{p:2,c:'AS'},{p:3,c:'8S'}],'H',0).sort(),['8C','JH','KD']);
  // monter à l'atout
  assert.deepEqual(B.legalCards(['7H','JH','KD'],[{p:3,c:'9H'}],'H',0),['JH']);
  assert.deepEqual(B.legalCards(['7H','8H','KD'],[{p:3,c:'9H'}],'H',0),['7H','8H']);
  // surcouper un adversaire qui a coupé
  assert.deepEqual(B.legalCards(['7H','AH','KD'],[{p:2,c:'AS'},{p:3,c:'TH'}],'H',0),['AH']);
  // scoreDeal : rempli, chuté, litige, capot, belote
  assert.deepEqual(B.scoreDeal({taker:0,cardPts:[100,62],tricks:[5,3]}).scores,[100,62]);
  assert.deepEqual(B.scoreDeal({taker:0,cardPts:[70,92],tricks:[3,5]}).scores,[0,162]);
  assert.equal(B.scoreDeal({taker:0,cardPts:[81,81],tricks:[4,4]}).made,false);
  assert.deepEqual(B.scoreDeal({taker:0,cardPts:[75,87],tricks:[3,5],belote:0}).scores,[95,87]);
  assert.deepEqual(B.scoreDeal({taker:1,cardPts:[162,0],tricks:[8,0],belote:1}).scores,[252,20]);
  const d=B.deal('x',1,0);assert.equal(d.hands.flat().length+1+d.stock.length,32);assert.ok(d.hands.every(h=>h.length===5));
});

test('tarot : règles pures',()=>{
  const T=A.tarot;
  assert.equal(T.DECK.length,78);assert.equal(T.countPoints(T.DECK),91);
  assert.deepEqual([0,1,2,3].map(T.contractTarget),[56,51,41,36]);
  assert.equal(T.cardPoints('S14'),4.5);assert.equal(T.cardPoints('A21'),4.5);assert.equal(T.cardPoints('A7'),.5);assert.equal(T.cardPoints('H12'),2.5);
  // fournir + excuse
  assert.deepEqual(T.legalCards(['S3','S9','A5','E0','H2'],[{p:1,c:'S12'}]).sort(),['E0','S3','S9']);
  // couper et monter
  assert.deepEqual(T.legalCards(['A3','A15','H2'],[{p:1,c:'S12'},{p:2,c:'A10'}]),['A15']);
  assert.deepEqual(T.legalCards(['A3','A5','H2'],[{p:1,c:'S12'},{p:2,c:'A10'}]),['A3','A5']);
  // pas d'atout : défausse libre
  assert.deepEqual(T.legalCards(['H2','D5'],[{p:1,c:'S12'}]),['H2','D5']);
  // excuse en entame : la carte suivante donne la couleur
  assert.deepEqual(T.legalCards(['H2','S5'],[{p:1,c:'E0'},{p:2,c:'S1'}]),['S5']);
  assert.equal(T.trickWinner([{p:0,c:'S14'},{p:1,c:'A1'},{p:2,c:'S13'},{p:3,c:'E0'}]),1);
  assert.equal(T.trickWinner([{p:0,c:'E0'},{p:1,c:'H3'},{p:2,c:'H13'},{p:3,c:'S14'}]),2);
  // scoreDeal
  const g=T.scoreDeal({contract:1,points:50,bouts:2});assert.equal(g.made,true);assert.equal(g.unit,(25+9)*2);assert.equal(g.taker,3*68);assert.equal(g.defender,-68);
  const p=T.scoreDeal({contract:0,points:50,bouts:1});assert.equal(p.made,false);assert.equal(p.unit,-26);
  const pb=T.scoreDeal({contract:0,points:56,bouts:0,petit:-1});assert.equal(pb.unit,25-10);
  // écart
  const hand=['S1','S2','S3','H4','H5','D6','S14','A1','A5','E0'];
  assert.equal(T.ecartValid(['S1','S2','S3','H4','H5','D6'],hand),true);
  assert.equal(T.ecartValid(['S1','S2','S3','H4','H5','S14'],hand),false);
  assert.equal(T.ecartValid(['S1','S2','S3','H4','H5','A5'],hand),false);
  const e=T.chooseEcart(['S1','S2','S3','H4','H5','D6','D7','S14','A1','A5','E0']);assert.equal(e.length,6);assert.ok(T.ecartValid(e,['S1','S2','S3','H4','H5','D6','D7','S14','A1','A5','E0']));
});

test('table nova : règles pures',()=>{
  const N=A.nova,b=N.init();
  assert.deepEqual(N.moves(b,1).sort((a,c)=>a-c),[19,26,37,44]);
  const b2=N.play(b,19,1);assert.deepEqual(N.count(b2),{player:4,ai:1});assert.equal(N.play(b,0,1),null);
  let p=new Array(42).fill(0);for(const c of [0,1,2])p=N.pharesDrop(p,c,1);assert.equal(N.pharesWinner(p),null);
  assert.equal(N.pharesRow(p,0),4);p=N.pharesDrop(p,3,1);assert.equal(N.pharesWinner(p).who,1);
  let q=new Array(42).fill(0);for(const c of [3,3,3])q=N.pharesDrop(q,c,2);assert.equal(N.pharesBest(q,1,2),3,'bloquer la colonne');
  let full=new Array(42).fill(0);for(let i=0;i<6;i++)full=N.pharesDrop(full,0,1+(i%2));assert.equal(N.pharesDrop(full,0,1),null);
});

test('source sans chaînes interdites',()=>{
  const src=fs.readFileSync(SRC,'utf8');
  for(const bad of ['Math.random','localStorage','sessionStorage','indexedDB','setItem(','new Audio(','fetch(','</'+'script','function interact(','function nearest(',
    'function announce(','function integrateVehicle(','id="pause"','global.__SOMA_V53_CORE__=api','const V29_DATA=','state.','setTimeout','setInterval','document.','Date.now','performance.now'])
    assert.ok(!src.includes(bad),bad);
  assert.ok(src.includes('root.__SOMA_ARCADE79_TABLE__=API'));
  for(const id of ['belote','tarot','table-nova']){const m=A.MODULES[id];assert.equal(m.id,id);assert.equal(m.controls.length,3);assert.equal(typeof m.bot,'function');}
});
