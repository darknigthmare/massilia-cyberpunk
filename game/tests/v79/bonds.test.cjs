'use strict';
// Pure logic of the bonds runtime (bonds79): friendship and loyalty arc gates, optional romance route
// (hidden when the adult option is off, explicit answers, refusal and withdrawal without penalty,
// limit closes the route), companion rules and bonuses, threat counting and permanent departures,
// bounded record, scene data shape and honest word counts.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const B=require('../../src/v79/bonds-runtime.js');
const P=require('../../src/v79/people-runtime.js');
const S=require('../../src/v79/bonds-scenes.js');

const person=o=>({...P.normalize({v:1,chars:{P01:{}}}).chars.P01,...o});
const friend=(rec,id,p,days)=>{let r=rec;for(const d of days){const x=B.playFriend(r,id,p,d);assert.equal(x.ok,true,`scene on day ${d}: ${x.reason}`);r=x.rec;}return r;};

test('scene data: 20 adults, five friendship scenes and a four-step romance route each, text only',()=>{
  assert.equal(Object.keys(S).length,20);
  for(const c of P.CHARS){const s=S[c.id];assert(s,c.id);assert(c.age>=27&&c.age<=62,'adult '+c.id);
    assert.equal(s.f.length,5);for(const x of s.f){assert(x.t&&x.p.length>=3,c.id);for(const p of x.p)assert(typeof p==='string'&&p.length>20);}
    for(const k of B.ROMANCE_STEPS)assert(s.r[k].t&&s.r[k].p.length>=2,c.id+' '+k);
    assert(s.r.intime.length>=3&&s.r.tendre.length>=2,c.id);
    for(const k of ['refus','retrait','limite'])assert(typeof s.r[k]==='string'&&s.r[k].length>60,c.id+' '+k);
    assert(typeof s.adieu==='string'&&s.adieu.length>80,c.id);}
  const raw=fs.readFileSync(path.join(__dirname,'../../src/v79/bonds-scenes.js'),'utf8');
  assert.doesNotMatch(raw,/<img|\.webp|\.png|\.jpg|<\/script/i);
});

test('word counts are computed from the data (reported as they are)',()=>{
  const st=B.sceneStats();let total=0;
  for(const c of P.CHARS){const x=st[c.id];assert.equal(x.scenes,9);assert(x.friendWords>=450,c.id+' friend '+x.friendWords);
    assert(x.intimateWords>=150,c.id+' intimate '+x.intimateWords);assert(x.words>=1100,c.id+' '+x.words);total+=x.words;}
  assert(total>=24000,'total '+total);
  assert.equal(B.wordCount('  un deux  trois '),3);
});

test('record is bounded and normalized',()=>{
  assert.deepEqual(B.normalize(null),B.fresh());assert.deepEqual(B.normalize({v:2}),B.fresh());
  const r=B.normalize({v:1,companion:'P01',stay:true,extra:1,chars:{P99:{f:3},P01:{f:99,fDay:-4,rom:'x',r:7,threats:50,gone:'mort',gift:true},
    P03:{rom:'open',r:9,rDay:2},P05:{rom:'together',r:1},P07:{gone:'menaces'}}});
  assert.equal(r.companion,null,'P01 is not a companion candidate');assert.equal(r.stay,false);assert.equal(r.extra,undefined);
  assert.deepEqual(Object.keys(r.chars).sort(),['P01','P03','P05','P07']);
  assert.deepEqual(r.chars.P01,{f:5,fDay:1,rom:null,r:0,rDay:null,threats:9,warned:false,gone:null,goneDay:null,gift:true});
  assert.equal(r.chars.P03.rom,'together');assert.equal(r.chars.P05.r,4);
  assert.equal(r.chars.P07.gone,'menaces');assert.equal(r.chars.P07.goneDay,1);
  assert.equal(B.normalize({v:1,companion:'P07',chars:{P07:{gone:'menaces'}}}).companion,null,'a departed character cannot follow');
  assert.equal(B.normalize({v:1,companion:'P03'}).companion,'P03');
});

test('friendship arc: trust, personal mission and time passed unlock five scenes, each once',()=>{
  const b=B.fresh().chars.P10||B.normalize({v:1,chars:{P10:{}}}).chars.P10;
  assert.equal(B.friendNext(b,person({}),1).reason,B.T.need.unmet);
  assert.equal(B.friendNext(b,person({stage:'met',trust:4}),1).ok,false);
  assert.equal(B.friendNext(b,person({stage:'met',trust:5,fear:30}),1).reason,B.T.need.fear);
  assert.equal(B.friendNext(b,person({stage:'met',trust:5,left:1}),1).reason,B.T.need.absent);
  let x=B.playFriend(B.fresh(),'P10',person({stage:'met',trust:5}),1);assert.equal(x.ok,true);assert.equal(x.index,0);assert.deepEqual(x.gain,{trust:4,respect:2});
  let r=x.rec;assert.equal(B.tier(r.chars.P10),'amitie');
  assert.equal(B.playFriend(r,'P10',person({stage:'met',trust:40}),1).reason,B.T.need.mission);
  const p=person({stage:'success',trust:40,respect:20});
  x=B.playFriend(r,'P10',p,1);assert.equal(x.ok,true,'scene 2 the same day');r=x.rec;
  assert.equal(B.playFriend(r,'P10',p,1).reason,B.T.need.gap);
  assert.equal(B.playFriend(r,'P10',person({stage:'success',trust:21}),2).reason,B.T.need.trust(22));
  r=B.playFriend(r,'P10',p,2).rec;
  assert.equal(B.playFriend(r,'P10',person({stage:'success',trust:40,respect:5}),3).reason,B.T.need.respect(10));
  r=B.playFriend(r,'P10',p,3).rec;assert.equal(B.tier(r.chars.P10),'loyaute');assert.equal(B.loyal(r.chars.P10),false);
  x=B.playFriend(r,'P10',p,4);assert.equal(x.sealed,true);assert.deepEqual(x.gain,{trust:8,respect:4});r=x.rec;
  assert.equal(B.tier(r.chars.P10),'scellee');assert.equal(r.chars.P10.gift,true);
  x=B.playFriend(r,'P10',p,9);assert.equal(x.ok,false);assert.equal(x.reason,B.T.need.done);
});

test('romance route: hidden when the adult option is off, explicit mutual choice, refusal costs nothing',()=>{
  const p=person({stage:'success',trust:40,respect:20});
  let r=friend(B.fresh(),'P03',p,[1,1,2]);
  const b=()=>r.chars.P03;
  assert.equal(B.romanceVisible(b(),false),false);
  assert.equal(B.romanceNext(b(),p,3,false).ok,false);assert.equal(B.romanceNext(b(),p,3,false).reason,B.T.need.romOff);
  assert.equal(B.answerRomance(r,'P03',p,3,false,true).ok,false,'no route can start with the option off');
  assert.deepEqual({ok:true,step:'aveu'},(({ok,step})=>({ok,step}))(B.romanceNext(b(),p,3,true)));
  assert.equal(B.romanceNext(b(),person({stage:'success',trust:29}),3,true).reason,B.T.need.trust(30));
  assert.equal(B.romanceNext(b(),person({stage:'success',trust:40,fear:10}),3,true).reason,B.T.need.fear);
  assert.equal(B.romanceNext(B.normalize({v:1,chars:{P03:{f:2}}}).chars.P03,p,3,true).reason,B.T.need.romFriend(3));
  // Refusal: only the route flag moves; the friendship arc is untouched and the player may come back.
  const no=B.answerRomance(r,'P03',p,3,true,false);assert.equal(no.ok,true);
  assert.deepEqual({...no.rec.chars.P03,rom:null,rDay:null},{...b()},'refusal changes nothing but the route');
  assert.equal(no.rec.chars.P03.rom,'declined');
  assert.equal(B.friendNext(no.rec.chars.P03,p,4).ok,true,'friendship goes on after a refusal');
  const again=B.romanceNext(no.rec.chars.P03,p,4,true);assert.equal(again.ok,true);assert.equal(again.again,true);
  // Acceptance, then one step per day; the night needs friendship scene 4.
  r=B.answerRomance(r,'P03',p,3,true,true).rec;assert.equal(b().rom,'open');assert.equal(b().r,1);
  assert.equal(B.advanceRomance(r,'P03',p,3,true).reason,B.T.need.gap);
  let x=B.advanceRomance(r,'P03',p,4,true);assert.equal(x.step,'rdv');r=x.rec;
  assert.equal(B.advanceRomance(r,'P03',p,5,true).reason,B.T.need.romFriend(4));
  r=B.playFriend(r,'P03',p,5).rec;
  x=B.advanceRomance(r,'P03',p,5,true);assert.equal(x.step,'nuit');r=x.rec;
  x=B.advanceRomance(r,'P03',p,6,true);assert.equal(x.step,'matin');assert.equal(x.together,true);r=x.rec;
  assert.equal(b().rom,'together');assert.equal(B.romanceNext(b(),p,7,true).ok,false);
});

test('adult option off: an open route goes on and ends on the tender scene, without the intimate passage',()=>{
  const p=person({stage:'success',trust:40,respect:20});
  let r=friend(B.fresh(),'P16',p,[1,1,2,3]);
  r=B.answerRomance(r,'P16',p,3,true,true).rec;r=B.advanceRomance(r,'P16',p,4,true).rec;
  assert.equal(B.romanceVisible(r.chars.P16,false),true);
  const x=B.advanceRomance(r,'P16',p,5,false);assert.equal(x.ok,true);assert.equal(x.step,'nuit');
  const off=B.nightParagraphs('P16',false),on=B.nightParagraphs('P16',true);
  assert.deepEqual(on,S.P16.r.intime);assert.deepEqual(off,[...S.P16.r.tendre,B.T.romAdultOff]);
  for(const line of S.P16.r.intime)assert(!off.includes(line));
  assert(off.join(' ').length<on.join(' ').length/2);
});

test('consent can be withdrawn at any step; crossing the limit closes the route for good',()=>{
  const p=person({stage:'success',trust:40,respect:20});
  let r=friend(B.fresh(),'P09',p,[1,1,2]);r=B.answerRomance(r,'P09',p,3,true,true).rec;
  assert.equal(B.withdraw(B.fresh(),'P09').ok,false);
  const w=B.withdraw(r,'P09');assert.equal(w.ok,true);assert.equal(w.rec.chars.P09.rom,'ended');assert.equal(w.rec.chars.P09.f,3,'friendship untouched');
  assert.equal(B.romanceNext(w.rec.chars.P09,p,4,true).again,true,'both may choose again later');
  // Limit crossed once while the route is open: the character closes it; friendship scenes stay possible.
  const lim=person({stage:'success',trust:25,respect:15,limits:1});
  const o=B.observe(r,{P09:p},{P09:lim},4);
  assert.deepEqual(o.events,[{type:'romance-closed',id:'P09',reason:'limit'}]);assert.equal(o.rec.chars.P09.rom,'closed');assert.equal(o.rec.chars.P09.gone,null);
  assert.equal(B.romanceNext(o.rec.chars.P09,person({stage:'success',trust:90,limits:1}),9,true).reason,B.T.need.romLimit);
  assert.equal(B.answerRomance(o.rec,'P09',person({stage:'success',trust:90}),9,true,true).ok,false);
  assert.equal(B.romanceNext(r.chars.P09,lim,4,true).reason,B.T.need.romLimit,'a crossed limit also prevents any start');
});

test('permanent departure: limit crossed twice, or three threats (warning at the second); nobody dies',()=>{
  const base=person({stage:'success',trust:30,respect:15});
  // Betrayal.
  let o=B.observe(B.fresh(),{P10:base},{P10:{...base,limits:2,trust:0}},3);
  assert.deepEqual(o.events,[{type:'gone',id:'P10',reason:'trahison'}]);
  assert.deepEqual({gone:o.rec.chars.P10.gone,day:o.rec.chars.P10.goneDay},{gone:'trahison',day:3});
  assert.equal(B.friendNext(o.rec.chars.P10,base,9).reason,B.T.need.gone);
  assert.equal(B.observe(o.rec,{P10:base},{P10:{...base,limits:3}},4).events.length,0,'a departure is announced once');
  // Threats: people79 threaten() = fear +40, trust −30, respect −10, absent that day.
  const threat=(p,d)=>P.threaten({v:1,chars:{P02:p}},'P02',d).chars.P02;
  assert.equal(B.isThreat(base,threat(base,2),2),true);
  assert.equal(B.isThreat(base,P.threaten({v:1,chars:{P02:base}},'P02',2,true).chars.P02,2),false,'a shot nearby is not a threat');
  assert.equal(B.isThreat(base,P.crossLimit({v:1,chars:{P02:base}},'P02').rec.chars.P02,2),false);
  let r=B.fresh(),p=base;const seen=[];
  for(const d of [2,3,4]){const n=threat(p,d);o=B.observe(r,{P02:p},{P02:n},d);r=o.rec;p=n;seen.push(o.events.map(e=>e.type).join('+'));}
  assert.deepEqual(seen,['','warn','gone']);assert.equal(r.chars.P02.gone,'menaces');assert.equal(r.chars.P02.threats,3);
  // Clamped values (trust and fear at their bounds) still count.
  const low=person({stage:'met',trust:-95,respect:0,fear:90});assert.equal(B.isThreat(low,threat(low,5),5),true);
  // The departed companion is dismissed with the departure.
  const ally=person({stage:'success',trust:50,companion:'ally'});
  r=B.setCompanion(B.normalize({v:1,chars:{P03:{threats:2,warned:true}}}),'P03',ally,1).rec;assert.equal(r.companion,'P03');
  const t=P.threaten({v:1,chars:{P03:ally}},'P03',2).chars.P03;o=B.observe(r,{P03:ally},{P03:t},2);
  assert.equal(o.rec.companion,null);assert.equal(o.rec.chars.P03.gone,'menaces');
  assert.doesNotMatch(JSON.stringify(Object.values(S).map(s=>s.adieu)),/\bmort[e]?\b(?! de vieillesse)|tué|décéd/);
});

test('companion: one at a time, only an ally who accepted, bonus by bible role',()=>{
  const ally=person({stage:'success',trust:40,companion:'ally'});
  assert.equal(B.setCompanion(B.fresh(),'P03',person({stage:'success',trust:90}),1).ok,false,'a contact is not a companion');
  assert.equal(B.setCompanion(B.fresh(),'P01',ally,1).ok,false,'not a bible candidate');
  assert.equal(B.setCompanion(B.fresh(),'P03',{...ally,fear:30},1).ok,false);
  assert.equal(B.setCompanion(B.fresh(),'P03',{...ally,left:1},1).ok,false);
  let x=B.setCompanion(B.fresh(),'P03',ally,1);assert.equal(x.ok,true);assert.equal(x.replaced,null);
  x=B.setCompanion(x.rec,'P10',ally,1);assert.equal(x.rec.companion,'P10');assert.equal(x.replaced,'P03');
  assert.equal(B.dismiss(x.rec).companion,null);
  const left=B.observe(x.rec,{P10:ally},{P10:{...ally,fear:30}},1);
  assert.deepEqual(left.events,[{type:'companion-left',id:'P10'}]);assert.equal(left.rec.companion,null);
  const roles=P.COMPANION_IDS.map(id=>B.bonusFor(id,false).role).sort();
  assert.deepEqual(roles,['maintenance','médiation','pilotage','reconnaissance','réseau','soins']);
  assert.equal(B.bonusFor('P01',false),null);
  const stats=()=>({maxArmor:100,noiseMult:1,traceMult:1,discount:.1});
  assert.equal(B.applyStats(stats(),B.bonusFor('P02',false)).maxArmor,120);
  assert.equal(B.applyStats(stats(),B.bonusFor('P02',true)).maxArmor,130);
  assert.equal(B.applyStats(stats(),B.bonusFor('P07',false)).noiseMult,.8);
  assert.equal(B.applyStats(stats(),B.bonusFor('P06',false)).traceMult,.9);
  assert.equal(B.applyStats(stats(),B.bonusFor('P18',false)).discount.toFixed(2),'0.18');
  assert.equal(B.applyStats({...stats(),discount:.45},B.bonusFor('P18',true)).discount,.48,'native clamp kept');
  assert.equal(B.bonusFor('P03',false).vehicle,.1);assert.equal(B.bonusFor('P03',true).vehicle,.15);
  assert.equal(B.bonusFor('P10',false).heal,.5);assert.equal(B.bonusFor('P06',false).energy,.4);
  assert.deepEqual(B.applyStats(stats(),B.bonusFor('P10',false)),stats(),'healing is not a stat');
  for(const id of P.COMPANION_IDS)assert(B.bonusFor(id,false).text.length>10);
});

test('canon section and string table',()=>{
  const sec=B.canonSection();assert.equal(sec.id,'liens');assert(sec.entries.every(e=>['jeu','proposition'].includes(e.status)));
  const src=fs.readFileSync(path.join(__dirname,'../../src/v79/bonds-runtime.js'),'utf8');
  // No scene sentence in the runtime: texts live in bonds-scenes.js and in the T table.
  for(const c of P.CHARS)assert(!src.includes(S[c.id].f[0].p[0].slice(0,40)));
  assert.equal(typeof B.T.friendChoice(1,'x'),'string');
});

test('friendship picture: from the loyalty tier on, never tied to romance or the adult option',()=>{
  const ch=P.CHARS[0],base={f:0,fDay:null,rom:null,r:0,rDay:null,threats:0,warned:false,gone:null,goneDay:null,gift:false};
  assert.deepEqual([...B.BOND_ART_TIERS],['loyaute','scellee']);
  assert.deepEqual([0,1,3,4,5].map(f=>B.bondArt(ch,{...base,f})),[null,null,null,'lien-'+ch.slug,'lien-'+ch.slug]);
  assert.equal(B.bondArt(ch,{...base,f:1,rom:'together',r:4}),null,'a romance does not unlock it');
  assert.equal(B.bondArt(ch,{...base,f:4,rom:'closed'}),'lien-'+ch.slug,'a closed romance does not hide it');
  const src=fs.readFileSync(path.join(__dirname,'../../src/v79/bonds-runtime.js'),'utf8');
  assert.doesNotMatch(src.match(/function bondArt[^\n]*/)[0],/adult|rom/);
});
