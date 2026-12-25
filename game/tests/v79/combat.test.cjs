'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../../src/v79/combat-runtime.js');
const A=require('../../src/v79/arsenal-runtime.js');

test('decision 1: one silhouette per bible weapon, all different, inside the native viewmodel envelope',()=>{
  assert.deepEqual([...C.SIL_IDS].sort(),[...A.WEAPON_IDS].sort());
  assert.equal(C.SIL_IDS.length,21);
  const seen=new Set();
  for(const id of C.SIL_IDS){
    const s=C.silhouette(id);assert(s.p.length>=4,id);
    for(const q of s.p){assert(['b','c','r'].includes(q[0]),id);assert.equal(q.length,q[0]==='b'?8:7,id);
      for(const n of q.slice(1,q[0]==='b'?7:6))assert(Number.isFinite(n),id);
      for(const n of q.slice(4,q[0]==='b'?7:6))assert(n>0,id);}
    const key=JSON.stringify(s.p);assert(!seen.has(key),id+' duplicates another silhouette');seen.add(key);
    const b=C.silhouetteBounds(id);
    // Native v42 viewmodel: body centred on the anchor, muzzle at most 0.25 m ahead, kept inside the collision radius.
    assert(b.max[2]<=.25&&b.min[2]>=-.15,id+' depth '+b.min[2]+'..'+b.max[2]);
    assert(b.max[0]<=.1&&b.min[0]>=-.1,id+' width');assert(b.max[1]<=.1&&b.min[1]>=-.15,id+' height');
  }
  assert.equal(C.silhouette('pistol'),null);assert.equal(C.silhouetteBounds('rifle'),null);
});

test('decision 1: drawing uses the native primitives and leaves native weapons to the native drawer',()=>{
  const calls=[],geo={obox(c,r,u,f,w,h,d,col){calls.push(['obox',c,w,h,d,col]);},cylAxis(c,ax,r,len,col){calls.push(['cyl',c,r,len,col]);},box(...a){calls.push(['box',...a]);}};
  const Cx={mul:(c,k)=>c.map(v=>v*k),mix:(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k)},cam={x:10,y:1.6,z:-4,yaw:0,pitch:0};
  assert.equal(C.drawSilhouette(geo,{id:'pistol',c:[1,1,1]},cam,0,0,Cx),false);assert.equal(calls.length,0);
  assert.equal(C.drawSilhouette(geo,{id:'bx-silex',c:[.5,.5,.5]},cam,0,0,Cx),true);
  assert.equal(calls.length,C.silhouette('bx-silex').p.length);
  for(const c of calls){assert(c[1].every(Number.isFinite));assert(Math.hypot(c[1][0]-cam.x,c[1][1]-cam.y,c[1][2]-cam.z)<.6,'near the camera');}
  const n=calls.length;C.drawSilhouette(geo,{id:'bx-silex',c:[.5,.5,.5]},cam,0,.08,Cx);
  assert.equal(calls.length,2*n+1,'muzzle flash is one extra box');assert.equal(calls.at(-1)[0],'box');
  // Recoil pulls the model back along the view axis, like the native model.
  const a=[],b=[];C.drawSilhouette({obox:(c)=>a.push(c),cylAxis:(c)=>a.push(c),box(){}},{id:'bx-ancre',c:[1,1,1]},cam,0,0,Cx);
  C.drawSilhouette({obox:(c)=>b.push(c),cylAxis:(c)=>b.push(c),box(){}},{id:'bx-ancre',c:[1,1,1]},cam,1,0,Cx);
  assert(Math.abs((a[0][2]-b[0][2])-.035)<1e-9);
});

test('decision 2: every weapon has one of four types; ballistic is the default',()=>{
  assert.deepEqual(C.TYPES,['balistique','thermique','electrique','emp']);
  const t=id=>C.weaponType({id,kind:'semi'});
  assert.equal(t('pistol'),'balistique');assert.equal(t('bx-orage'),'emp');assert.equal(t('bx-sodium'),'thermique');
  assert.equal(t('bx-vigile'),'electrique');assert.equal(t('bx-veilleur'),'emp');assert.equal(t('brasier'),'thermique');
  assert.equal(C.weaponType({id:'x',kind:'charge'}),'electrique');assert.equal(C.weaponType({id:'x',kind:'impulsion'}),'emp');
  assert.equal(C.weaponType(null),'balistique');
  for(const w of A.WEAPON_DEFS)assert(C.TYPES.includes(C.weaponType(w)),w.id);
  for(const id of Object.keys(C.TYPE_BY_ID))assert(C.TYPES.includes(C.TYPE_BY_ID[id]));
  for(const type of C.TYPES)assert.equal(typeof C.T.types[type],'string');
});

test('decision 2: machines take more from EMP and electric; multiplier bounded; ballistic and bosses unchanged',()=>{
  assert.equal(C.targetClass({v32Role:'drone'},true),'machine');
  assert.equal(C.targetClass({armor:.34},false),'blinde');assert.equal(C.targetClass({armor:.08},false),'organique');
  assert.equal(C.targetClass({v26BossId:'x',armor:.5},true),'boss');
  assert.equal(C.outgoingMult('emp','machine'),1.35);assert.equal(C.outgoingMult('electrique','machine'),1.2);
  assert(C.outgoingMult('emp','organique')<1);assert(C.outgoingMult('thermique','blinde')>1);
  for(const cls of ['machine','blinde','organique','boss','?']){
    assert.equal(C.outgoingMult('balistique',cls),1,cls);
    for(const type of C.TYPES){const m=C.outgoingMult(type,cls);assert(m>=.8&&m<=1.35,cls+type);}
  }
  for(const type of C.TYPES)assert.equal(C.outgoingMult(type,'boss'),1);
});

test('decision 2: incoming type from the real source; protections reduce mostly one type under a common cap',()=>{
  assert.equal(C.incomingType({v32Role:'rifle'}),'balistique');assert.equal(C.incomingType({v32Role:'drone'}),'electrique');
  assert.equal(C.incomingType({v32Role:'netrunner'}),'emp');assert.equal(C.incomingType({kind:'policeDrone'}),'electrique');
  assert.equal(C.incomingType({v26BossId:'b',v26BossBehavior:'beam'}),'thermique');assert.equal(C.incomingType({v26BossId:'b',v26BossBehavior:'clone'}),'balistique');
  assert.equal(C.incomingType(null),'balistique');assert.equal(C.incomingType('x'),'balistique');
  // The six bible protections are all present and each has one dominant type.
  for(const id of A.PROTECTION_IDS){const r=C.RESIST[id];assert(r,id);const v=Object.values(r);assert(Math.max(...v)>=.08&&Math.max(...v)<=C.RESIST_CAP,id);
    for(const type of Object.keys(r))assert(C.TYPES.includes(type));}
  assert.equal(C.resistance(['bx-eq030'],'thermique'),.25);assert.equal(C.resistance(['bx-eq030'],'balistique'),0);
  assert.equal(C.resistance(['bx-eq031'],'electrique'),.25);assert.equal(C.resistance(['bx-eq031'],'emp'),.12);
  assert.equal(C.resistance(['torso-null'],'balistique'),.1);assert.equal(C.resistance([],'emp'),0);assert.equal(C.resistance(null,'emp'),0);
  // Common cap: a torso and a flex item never add up beyond 30 %, duplicates count once.
  assert.equal(C.resistance(['bx-eq029','torso-null','bx-eq028'],'balistique'),C.RESIST_CAP);
  assert.equal(C.resistance(['bx-eq027','bx-eq027'],'balistique'),.08);
});

test('decision 22: three levels, Standard is neutral, unknown values fall back to Standard',()=>{
  assert.deepEqual(C.LEVEL_IDS,['recit','standard','revenant']);
  assert.deepEqual({...C.LEVELS.standard},{damage:1,detect:1,debt:0});
  assert.equal(C.normalizeDifficulty('revenant'),'revenant');
  for(const bad of [undefined,null,'',0,'RECIT','hard',{}])assert.equal(C.normalizeDifficulty(bad),'standard');
  assert.equal(C.incomingFactor('standard',[],'balistique'),1);assert.equal(C.incomingFactor(undefined,[],'emp'),1);
  assert.equal(C.incomingFactor('recit',[],'balistique'),.7);assert.equal(C.incomingFactor('revenant',[],'balistique'),1.3);
  assert(Math.abs(C.incomingFactor('revenant',['bx-eq030'],'thermique')-1.3*.75)<1e-12);
  assert.equal(C.incomingFactor('standard',['bx-eq030'],'nope'),1,'unknown type is ballistic');
  assert(C.LEVELS.recit.damage<1&&C.LEVELS.recit.detect<1&&C.LEVELS.recit.debt<0);
  assert(C.LEVELS.revenant.damage>1&&C.LEVELS.revenant.detect>1&&C.LEVELS.revenant.debt>0);
  // Extremes stay inside the native clamp of damageTakenMult (0.35–1.75).
  assert(C.LEVELS.recit.damage*(1-C.RESIST_CAP)>=.35);assert(C.LEVELS.revenant.damage<=1.75);
  for(const id of C.LEVEL_IDS){assert.equal(typeof C.T.levels[id],'string');assert.equal(typeof C.T.levelText[id],'string');}
  const arch={rifle:Object.freeze({vision:29,hearing:25,damage:8}),drone:Object.freeze({vision:34,hearing:36,damage:6})};
  const s=C.scaleArchetypes(arch,1.15);
  assert(Math.abs(s.rifle.vision-33.35)<1e-9);assert(Math.abs(s.drone.hearing-41.4)<1e-9);assert.equal(s.rifle.damage,8);
  assert.equal(arch.rifle.vision,29,'native table untouched');assert(Object.isFrozen(s)&&Object.isFrozen(s.rifle));
});

test('decision 3: non-lethal weapons halve the heat of the shot and pay reputation once per district and game day',()=>{
  assert.equal(C.isNonLethal({kind:'non-létal'},false),true);assert.equal(C.isNonLethal({kind:'auto'},true),true);
  assert.equal(C.isNonLethal({kind:'auto'},false),false);assert.equal(C.isNonLethal(null,true),false);
  assert.equal(C.heatFactor(true),.5);assert.equal(C.heatFactor(false),1);
  for(const id of ['bx-vigile','bx-ancre'])assert.equal(A.WEAPON_DEFS.find(w=>w.id===id).kind,'non-létal');
  let r=C.recordDown(undefined,true,'station',3);
  assert.equal(r.reward,true);assert.deepEqual(r.rec,{v:1,rep:{station:3},neutralised:1,killed:0});
  r=C.recordDown(r.rec,true,'station',3);assert.equal(r.reward,false);assert.equal(r.rec.neutralised,2);
  r=C.recordDown(r.rec,true,'port',3);assert.equal(r.reward,true);
  r=C.recordDown(r.rec,true,'station',4);assert.equal(r.reward,true);assert.equal(r.rec.rep.station,4);
  r=C.recordDown(r.rec,false,'station',5);assert.equal(r.reward,false);assert.equal(r.rec.killed,1);assert.equal(r.rec.rep.station,4);
  assert.equal(C.recordDown(null,true,null,3).reward,false);assert.equal(C.recordDown(null,true,'station',NaN).reward,false);
});

test('the record is normalised and bounded',()=>{
  assert.deepEqual(C.normalize(null),C.fresh());assert.deepEqual(C.normalize([1]),C.fresh());
  const dirty={v:9,rep:{station:2.7,'BAD KEY':1,port:-1,if:'x',__proto__:{evil:1}},neutralised:1e9,killed:-4,extra:true};
  assert.deepEqual(C.normalize(dirty),{v:1,rep:{station:2},neutralised:C.CONFIG.maxCount,killed:0});
  const many={rep:Object.fromEntries(Array.from({length:40},(_,i)=>['d'+String.fromCharCode(97+i%26)+String.fromCharCode(97+Math.floor(i/26)),1]))};
  assert(Object.keys(C.normalize(many).rep).length<=C.CONFIG.maxDistricts);
  let rec=C.normalize(many);const before=Object.keys(rec.rep).length;
  assert.equal(C.recordDown(rec,true,'zzzz',2).reward,false,'no new district beyond the bound');assert.equal(before,C.CONFIG.maxDistricts);
});

test('decision 4: every bible weapon, device and protection has a bible price and a rebalanced price',()=>{
  const ids=[...A.WEAPON_IDS,...A.DEVICE_DEFS.map(d=>d.id),...A.PROTECTION_IDS];
  assert.deepEqual(Object.keys(C.PRICES).sort(),[...ids].sort());
  for(const w of A.WEAPON_DEFS)assert.equal(C.PRICES[w.id][0],w.price,w.id+' bible price');
  for(const d of [...A.DEVICE_DEFS,...A.PROTECTION_DEFS])assert.equal(C.PRICES[d.id][0],d.price,d.id+' bible price');
  const [lo,hi]=C.INCOME.nativeWeapons;
  for(const id of A.WEAPON_IDS){const p=C.PRICES[id][1];assert(p>=80&&p<=hi,id+' inside the native weapon range: '+p);assert.equal(p%10,0);}
  assert(lo<=110);
  // Scale: a sidearm costs less than one median operation, the dearest weapon a little more than three.
  assert(C.gamePrice('bx-gabian-9')<C.INCOME.job);assert(Math.max(...A.WEAPON_IDS.map(id=>C.gamePrice(id)))<=3.25*C.INCOME.job);
  assert.equal(C.gamePrice('bx-if-longue-vue'),620);assert.equal(C.gamePrice('unknown',77),77);
  const sum=k=>A.WEAPON_IDS.reduce((n,id)=>n+C.PRICES[id][k],0);
  assert.equal(sum(0),11920);assert(sum(1)<sum(0)*.7,'the catalogue is cheaper than the bible');
});

test('decision 4: outfits at 60 % of the bible price, 80 % with an effect, rounded to 5; table for the Codex',()=>{
  const by=c=>A.OUTFITS.find(o=>o.code===c);
  assert.equal(C.outfitPrice(by('EQ002')),55);   // 95 × 0.6 = 57 → 55
  assert.equal(C.outfitPrice(by('EQ033')),110);  // licence badge 140 × 0.8 = 112 → 110
  assert.equal(C.outfitPrice(by('EQ040')),10);   // floor
  assert.equal(C.outfitPrice(null),0);
  for(const o of A.OUTFITS.filter(o=>!o.v27)){const p=C.outfitPrice(o);assert(p>=10&&p<=o.price&&p%5===0,o.code);}
  const rows=C.priceRows(A);
  assert.equal(rows.length,21+3+6+34);
  assert.equal(rows.filter(r=>r.group==='tenue').length,34);
  for(const r of rows){assert(r.bible>0&&r.game>0,r.id);assert.equal(typeof r.name,'string');}
  assert.deepEqual(C.priceRows(null),[]);
});

test('the arsenal accepts rebalanced outfit prices and keeps the bible price',()=>{
  const map=Object.fromEntries(A.OUTFITS.filter(o=>!o.v27).map(o=>[o.code,C.outfitPrice(o)]));
  A.setOutfitPrices(map);
  const set=A.setOutfitPrices({EQ029:1,nope:5,EQ001:-3});
  assert.equal(set.EQ002,55);assert.equal(set.EQ029,undefined,'protections are v27 items');assert.equal(set.nope,undefined);
  const o=A.OUTFITS.find(x=>x.code==='EQ002');assert.equal(A.outfitPrice(o),55);assert.equal(o.price,95);
  assert.equal(A.outfitPrice(A.OUTFITS.find(x=>x.code==='EQ001')),map.EQ001,'invalid value ignored, valid one kept');
});

test('player-facing strings live in the T table; canon section is fiction-safe',()=>{
  assert(Object.isFrozen(C.T));
  const flat=[];(function walk(v){if(typeof v==='string')flat.push(v);else if(typeof v==='function')flat.push(String(v(1,2)));
    else if(v&&typeof v==='object')Object.values(v).forEach(walk);})(C.T);
  assert(flat.length>50);for(const s of flat)assert(s.trim().length>0);
  const sec=C.canonSection();assert.equal(sec.id,'combat');assert.equal(sec.entries.length,5);
  for(const e of sec.entries)assert(['jeu','proposition'].includes(e.status));
});
