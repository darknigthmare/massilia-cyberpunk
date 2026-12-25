'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const R=require('../../src/v79/arcade-rhythm.js');
const G=require('../../src/v79/arcade-games.js');
const A=require('../../src/v79/arcade-runtime.js');
const FAMILIES=['arcade-rail','arcade-retro','arcade-prize','arcade-cards2','arcade-table','arcade-sport','arcade-sim','arcade-leisure','arcade-gacha'].map(f=>require('../../src/v79/'+f+'.js'));
const moduleOf=engine=>R.MODULES[engine]||G.MODULES[engine]||FAMILIES.map(F=>F.MODULES[engine]).find(Boolean);
const SRC=path.resolve(__dirname,'../../src/v79');

test('judgement windows are Perfect ±35, Great ±75, Good ±120 ms, Miss beyond',()=>{
  assert.equal(R.judge(0),'perfect');assert.equal(R.judge(.035),'perfect');assert.equal(R.judge(-.035),'perfect');
  assert.equal(R.judge(.0351),'great');assert.equal(R.judge(-.075),'great');
  assert.equal(R.judge(.0751),'good');assert.equal(R.judge(.12),'good');
  assert.equal(R.judge(.1201),null);assert.equal(R.judge(-.5),null);
  assert.deepEqual(R.WEIGHTS,{perfect:1,great:.7,good:.3,miss:0});
});

const chartOf=notes=>({id:'t',song:'mistral-140',offset:0,difficulty:'normal',controller:'step',lanes:4,duration:30,tempo:[{beat:0,bpm:120}],
  notes:notes.map((n,i)=>({id:i,lane:0,type:'tap',...n}))});

test('score is normalised on 1 000 000 with weights 1 / 0.7 / 0.3 / 0 and a separate combo',()=>{
  const s=new R.RhythmSession(chartOf([{time:1},{time:2},{time:3},{time:4}]));
  s.press(0,1.0);s.press(0,2.05);s.press(0,3.1);s.update(5);
  assert.deepEqual(s.counts,{perfect:1,great:1,good:1,miss:1});
  assert.equal(s.score(),Math.round(1e6*(1+.7+.3+0)/4));
  assert.equal(s.maxCombo,3);assert.equal(s.combo,0);
  const p=new R.RhythmSession(chartOf([{time:1},{time:2}]));p.press(0,1);p.press(0,2.01);
  assert.equal(p.score(),1000000);assert.equal(p.result().rank,'S');assert.equal(p.result().completed,true);
  // An empty press far from any note neither scores nor breaks anything.
  assert.equal(p.press(0,9),null);
});

test('long notes are judged on start, hold and end, and count exactly once',()=>{
  const c=chartOf([{time:1,type:'hold',end:3},{time:5,type:'hold',end:7},{time:9,type:'hold',end:11},{time:13,type:'hold',end:14}]);
  const s=new R.RhythmSession(c);
  s.press(0,1.0);s.update(2);s.update(3.01);              // held to the end: auto-complete
  s.press(0,5.05);s.release(0,7.0);                      // great head, perfect tail
  s.press(0,9.0);s.release(0,10.0);                      // released 1 s early: broken
  s.update(20);                                          // fourth head never pressed
  assert.deepEqual(s.notes.map(n=>n.judgement),['perfect','great','miss','miss']);
  assert.equal(s.judged,4);assert.equal(s.counts.perfect+s.counts.great+s.counts.good+s.counts.miss,4);
  s.release(0,21);s.update(30);assert.equal(s.judged,4,'no late double count');
  assert.equal(s.score(),Math.round(1e6*(1+.7)/4));
});

test('slides, double hits and rolls give one judgement each',()=>{
  const c={...chartOf([]),lanes:8,controller:'orbit',notes:[
    {id:0,time:1,end:2,lane:0,to:2,type:'slide'},{id:1,time:3,lane:0,type:'tap',big:true},{id:2,time:4,lane:0,type:'tap',big:true},
    {id:3,time:5,end:6,lane:-1,type:'roll',need:5}]};
  const s=new R.RhythmSession(c);
  s.press(0,1.0);s.press(2,2.06);                       // head perfect, tail great -> great
  s.press(0,3.0,'L');s.press(0,3.02,'R');               // both centres: full judgement
  s.press(0,4.0,'L');s.update(4.2);                     // single hit: one rank lower
  for(let i=0;i<4;i++)s.press(i%2,5.1+i*.2);s.update(6.5);  // 4 of 5 roll hits: great
  assert.deepEqual(s.notes.map(n=>n.judgement),['great','perfect','great','great']);
  assert.equal(s.judged,4);
});

test('charts are deterministic, valid, synced to the original music and cover 4 songs × 4 difficulties',()=>{
  assert(R.SONGS.length>=4);
  for(const name of ['Mistral 140','Docks en Syncope','Tambour de Sel','Accordéon Néon'])assert(R.SONGS.some(s=>s.title===name),name);
  for(const song of R.SONGS){
    const comp=R.composeSong(song.id),times=new Set(comp.events.map(e=>e.time.toFixed(4)));
    assert(comp.duration>40&&comp.duration<180,'1–3 min');
    for(const ctl of Object.keys(R.CONTROLLERS))for(const d of R.DIFFICULTIES){
      const a=R.makeChart(song.id,ctl,d),b=R.makeChart(song.id,ctl,d);
      assert.deepEqual(a,b);assert.deepEqual(R.validateChart(a),[],a.id);
      for(const k of ['id','song','bpm','tempo','offset','difficulty','notes','controller','duration'])assert(k in a,k);
      for(const n of a.notes.filter(n=>n.type==='tap'))assert(times.has(n.time.toFixed(4))||[...times].some(t=>Math.abs(t-n.time)<2e-4),'note on a musical event');
    }
    const counts=R.DIFFICULTIES.map(d=>R.chart(song.id,'step',d).notes.length);
    assert(counts[0]<counts[3],'master is denser than initiation');
  }
  // Tempo change: beat→time→beat round trip across the change.
  const tempo=R.SONGS[0].tempo;assert(tempo.length>1);
  for(const b of [0,50,96,120])assert(Math.abs(R.timeToBeat(tempo,R.beatToTime(tempo,b))-b)<1e-9);
  const types=new Set(R.SONGS.flatMap(s=>Object.keys(R.CONTROLLERS).flatMap(c=>R.DIFFICULTIES.flatMap(d=>R.chart(s.id,c,d).notes.map(n=>n.type+(n.big?'*':''))))));
  for(const t of ['tap','hold','slide','roll','tap*'])assert(types.has(t),t);
});

test('CA04 Mythes du Mistral follows the bible rules: deck 20, hand 4, energy 1→5, integrity 15, 20 turns, draw possible',()=>{
  const C=G.cards;
  for(const id of Object.keys(C.DECKS))assert.equal(C.deckList(id).length,20,id);
  const d=C.newDuel('t1','mistral');
  assert.equal(d.sides.player.hand.length,4);assert.equal(d.sides.player.energy,1);assert.equal(d.sides.player.integrity,15);
  assert.equal(d.sides.ai.integrity,15);
  const energies=[];
  while(!d.over){if(d.active==='player')energies.push(d.sides.player.energy);
    assert(d.sides[d.active].hand.length<=4);C.endTurn(d);}
  assert.deepEqual(energies.slice(0,7),[1,2,3,4,5,5,5]);
  assert.equal(d.over,'draw','nobody plays: integrity stays equal after 20 turns');
  assert.equal(d.round,21);
  const k=C.newDuel('t2','calanques');k.sides.player.integrity=0;k.sides.ai.integrity=-1;assert.equal(C.outcome(k),'draw');
  k.sides.ai.integrity=3;assert.equal(C.outcome(k),'ai');
  // Determinism of the shuffled decks and legality of plays.
  assert.deepEqual(C.newDuel('same').sides.player.hand,C.newDuel('same').sides.player.hand);
  const e=C.newDuel('t3','mistral');const s=e.sides.player;s.hand=['tarasque-ecume'];assert.equal(C.canPlay(e,'player',0,0),false,'cost 5 > energy 1');
  s.hand=['cigale-neon'];assert(C.playCard(e,'player',0,1));assert.equal(s.board[1].id,'cigale-neon');assert.equal(s.energy,0);
});

test('Gabian Catch claw is deterministic and transparent: no hidden rate',()=>{
  const K=G.claw,layout=K.clawLayout('seed-a');
  assert.deepEqual(layout,K.clawLayout('seed-a'));
  for(const p of layout){
    const centre=K.clawResolve(layout,p.cx);
    assert.equal(centre.kind,p.weight<=K.CLAW.grip?'hold':'slip',p.type);
    assert.deepEqual(K.clawResolve(layout,p.cx+7),K.clawResolve(layout,p.cx+7));
    const r=K.clawResolve(layout,p.cx+p.w*.3);
    if(r.prize===p.id&&r.kind==='hold')assert(p.weight<=K.CLAW.grip*(1-r.offset)+1e-9);
  }
  const src=fs.readFileSync(path.join(SRC,'arcade-games.js'),'utf8')+fs.readFileSync(path.join(SRC,'arcade-rhythm.js'),'utf8');
  assert.doesNotMatch(src,/Math\.random/);
  // Training never yields prizes; a normal game caps prizes to one of each kind.
  const t=K.ClawGame?new K.ClawGame({seed:'x',training:true,settings:{}}):null;if(t){t.won=['gabian','gabian'];assert.deepEqual(t.result().prizes,[]);assert.equal(t.result().completed,false);}
});

test('records are bounded, validated and firstClear happens once per game, save round-trip included',()=>{
  const raw={v:9,settings:{offsetMs:9999,speed:42},games:{'doko-mistral':{plays:-5,cleared:'yes',best:{normal:{score:5e9,rank:'Z'},bogus:{score:1}},
    charts:{'mistral-140/normal':{score:10},'unknown/normal':{score:5},'x':{}},prizes:['gabian','gabian','gold']},'not-a-game':{plays:3}}};
  const n=A.normalizeRecords(raw);
  assert.deepEqual(Object.keys(n.games),['doko-mistral']);
  assert.equal(n.settings.offsetMs,200);assert.equal(n.settings.speed,8);
  const g=n.games['doko-mistral'];assert.equal(g.plays,0);assert.equal(g.cleared,false);
  assert.equal(g.best.normal.score,1e7);assert.equal(g.best.normal.rank,'D');assert.equal(g.best.bogus,undefined);
  assert.deepEqual(Object.keys(g.charts),['mistral-140/normal']);assert.deepEqual(g.prizes,['gabian']);
  assert.deepEqual(A.normalizeRecords(null),A.emptyRecords());assert.deepEqual(A.normalizeRecords([1,2]),A.emptyRecords());
  let rec=null;
  const r1=A.commitResult(rec,'gabian-catch','normal',{score:1200,rank:'B',completed:false});rec=r1.records;
  assert.equal(r1.firstClear,false);assert.equal(r1.newRecord,true);
  const r2=A.commitResult(rec,'gabian-catch','normal',{score:900,rank:'C',completed:true,prizes:['gabian','robot','gold']});
  assert.equal(r2.firstClear,true);assert.equal(r2.newRecord,false);
  rec=JSON.parse(JSON.stringify(r2.records));                       // v37 save/load copies state through JSON
  const r3=A.commitResult(rec,'gabian-catch','normal',{score:5000,rank:'S',completed:true,prizes:['gabian']});
  assert.equal(r3.firstClear,false);assert.equal(r3.newRecord,true);
  assert.deepEqual(r3.records.games['gabian-catch'].prizes,['gabian','robot']);
  assert.equal(r3.records.games['gabian-catch'].plays,3);
  // Size bound: 7 rounds of every song × difficulty × cabinet fill every slot (112 plays each); further plays add nothing.
  let big=null;for(let i=0;i<28;i++)for(const id of A.PLAYABLE)for(const d of A.DIFFICULTIES)big=A.commitResult(big,id,d,{score:i+1,rank:'C',completed:true,chartKey:R.SONGS[i%4].id}).records;
  const size=JSON.stringify(big).length;assert(size<4000*A.PLAYABLE.length,String(size)); // ≈ 4 ko par borne au maximum
  for(let i=0;i<20;i++)for(const id of A.PLAYABLE)big=A.commitResult(big,id,'normal',{score:1,rank:'D',completed:false,chartKey:R.SONGS[i%4].id}).records;
  assert.equal(JSON.stringify(big).length,size,'more plays do not grow the record beyond its bounds');
});

test('the catalogue covers every bible code once, playable only where a real game exists',()=>{
  const codes=[...Array(14)].map((_,i)=>'RH'+String(i+1).padStart(2,'0'))
    .concat([...Array(12)].map((_,i)=>'AR'+String(i+1).padStart(2,'0')),[...Array(24)].map((_,i)=>'MA'+String(i+1).padStart(2,'0')),
      [...Array(12)].map((_,i)=>'PR'+String(i+1).padStart(2,'0')),[...Array(8)].map((_,i)=>'CA'+String(i+1).padStart(2,'0')),
      [...Array(12)].map((_,i)=>'LO'+String(i+1).padStart(2,'0')),[...Array(12)].map((_,i)=>'A'+String(i+1).padStart(2,'0')));
  // Lot 15 : les machines « maison » de l'étage capture portent un code GC hors bible et sont comptées à part.
  const all=A.catalog(),house=all.filter(e=>e.code.startsWith('GC')),cat=all,seen=new Map();
  assert.deepEqual(house.map(e=>e.code),['GC01','GC02','GC03','GC04','GC05']);
  for(const e of cat)for(const c of [e.code,...e.aliases]){assert(!seen.has(c),'duplicate '+c);seen.set(c,e.id);}
  for(const c of codes)assert(seen.has(c),'missing '+c);
  assert.equal(seen.size-house.length,codes.length);
  assert.equal(new Set(cat.map(e=>e.id)).size,cat.length);
  const playable=cat.filter(e=>e.playable).map(e=>e.code).sort();
  assert.equal(playable.length,cat.length,'toutes les machines du catalogue sont jouables');
  const engines=cat.map(e=>e.engine);assert.equal(new Set(engines).size,engines.length,'one engine per cabinet');
  const venues=new Set(['circuit-16','pixel-de-sel','dome-versus','bar-des-boulistes','cafe-des-deux-rives','hall-mecha','scene-frequence','gare-hikari',
    'atelier-hikari','marche-des-cartouches','studio-avatar','cafe-des-inventeurs','cafe-bd-manga']);
  for(const e of cat){
    for(const k of ['id','code','title','jp','genre','controller','venue','playable','art','summary'])assert(k in e,k);
    assert(Object.isFrozen(e));assert(venues.has(e.venue),e.venue);assert(e.summary.length>10);
    if(e.playable){const m=moduleOf(e.engine);assert(m,e.code);assert.equal(typeof m.create,'function');assert(m.controls.length>=2,e.code);}
    else assert.match(e.status,/restauration|prochainement/);
    assert.match(e.art,/^borne-[a-z0-9-]+$/); // chaque borne a son écran titre ou son illustration
  }
  assert.equal(A.get('A01').code,'AR05');assert.equal(A.get('AR11').code,'PR01');assert.equal(A.get('MA08').code,'MA07');
  assert.equal(A.get('MA12').code,'AR06');assert.equal(A.DEDUP.A05,'AR09');
});

test('refusals: not playable, driving, combat, menu, cyberspace',()=>{
  const ok={known:true,playable:true,open:false,booting:false,zone:true,alive:true,cyberspace:false,driving:false,combat:false,menu:false};
  assert.equal(A.refusal(ok),'');
  for(const [k,v,re] of [['playable',false,/restauration/],['driving',true,/véhicule/],['combat',true,/Combat/],['menu',true,/menu/],['cyberspace',true,/cyberespace/],['open',true,/déjà/],['known',false,/inconnue/]])
    assert.match(A.refusal({...ok,[k]:v}),re);
});

test('other cabinets: blocks scoring, duel and pétanque draws, deterministic bags',()=>{
  const B=G.blocks,bag=B.blocksBag('s');const seven=[...Array(7)].map(()=>bag());assert.equal(new Set(seven).size,7);
  const board=B.emptyBoard();for(let x=0;x<B.BW;x++)if(x<6||x>7)board[B.BH-1][x]='I';
  const r=B.lockPiece(board,'O',0,5,B.BH-2);assert.equal(r.lines,1);assert.equal(B.LINE_POINTS[1],100);
  const D=G.duel;assert.equal(D.roundOutcome({hp:40},{hp:40},true),'draw');assert.equal(D.roundOutcome({hp:0},{hp:0},false),'draw');
  assert.equal(D.matchOutcome({player:1,ai:1},3),'draw');assert.equal(D.matchOutcome({player:2,ai:0},2),'player');
  const P=G.petanque;
  const balls=[{jack:true,x:0,y:8},{team:'player',x:.1,y:8},{team:'player',x:.3,y:8},{team:'ai',x:.2,y:8}];
  assert.deepEqual(P.meneScore(balls),{team:'player',points:1});
  assert.deepEqual(P.meneScore([{jack:true,x:0,y:8},{team:'player',x:.2,y:8},{team:'ai',x:-.2,y:8}]),{team:null,points:0});
  assert.deepEqual(P.meneSetup('a',1),P.meneSetup('a',1));
  // Rolling physics stops by friction and is deterministic.
  const s1=P.simulate([{x:0,y:1,vx:0,vy:4,r:.1,m:1}]),s2=P.simulate([{x:0,y:1,vx:0,vy:4,r:.1,m:1}]);
  assert.deepEqual(s1,s2);assert(Math.hypot(s1[0].vx,s1[0].vy)<1e-9);
});

test('runtime adds no storage key and owns only state.flags[arcade79.records]',()=>{
  const src=['arcade-runtime.js','arcade-rhythm.js','arcade-games.js'].map(f=>fs.readFileSync(path.join(SRC,f),'utf8')).join('\n');
  assert.doesNotMatch(src,/\b(localStorage|sessionStorage)\s*[.[]|indexedDB\.|setItem\(/);
  assert.doesNotMatch(src,/new Audio\(|\.mp3|\.ogg|\.wav/);
  assert.equal(A.RECORD_KEY,'arcade79.records');
  const snap=A.snapshot();assert.equal(snap.newPersistenceDomain,false);assert.equal(snap.localStorage,false);
});
