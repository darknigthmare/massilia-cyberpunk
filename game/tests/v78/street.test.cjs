'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const M=require('../../src/v78/street-render.js');

// Compare models against the original Geo stream and budgets in the frozen
// campaign. No rendering loop, user save or world update is needed here.
const game=path.resolve(__dirname,'../..');
function native(){
  const src=fs.readFileSync(path.join(game,'SOMA_MASSILIA_URBAIN_v0_77.html'),'utf8');
  function span(left,right){
    const a=src.indexOf(left),b=src.indexOf(right,a+left.length);
    assert(a>=0&&b>a,left);return src.slice(a,b);
  }
  const c={window:{},Math,clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),lerp:(a,b,t)=>a+(b-a)*t,
    D:{station:{cAccent:[.3,.7,.9]}},zone:{district:'station'},camera:{x:0,z:0},state:{settings:{}},
    isFlyingVehicleKind:()=>false,isMotorcycleKind:()=>false};
  vm.createContext(c);
  vm.runInContext([span('const C={hex(h)','const M4={'),span('class Geo{','class GLRenderer{'),
    span('const VEHICLE_SPECS=','};')+'};',span('const headingVec=h=>','const WATER_VEHICLE_KINDS='),
    span('function vehicleGeo(g,v,','function cabinin('),'function cabinin(l,t){return l*t;}',
    span('function actorGeo(g,n)','function animalGeo('),span('const v22BaseActorGeo=','const v22BaseEnterZone='),
    'this.Geo=Geo;this.spec=vehicleSpec;'].join('\n'),c);
  return c;
}
const B=native(),cam={x:0,z:0},settings={time:22,settings:{}};
const actor={x:0,z:4,heading:.7,phase:1.2,vx:1.3,vz:0,skin:1,coat:[.05,.45,.5]};
function car(kind){return {kind,x:0,z:3,heading:0,bodyVariant:1,wheelStyle:0,steering:.11,paint:[.71,.33,.08]};}
function validate(g){
  assert.equal(g.v.length%27,0);assert(g.v.length>0);assert(g.v.every(Number.isFinite));
}
function person(n,state=settings){
  const g=new B.Geo();assert(M.pedestrian(g,n,cam,state));validate(g);return g.v;
}
function vehicle(v,lod=0,state=settings){
  const g=new B.Geo();assert(M.car(g,v,B.spec(v),cam,state,lod));validate(g);return g.v;
}

test('six civilian profiles stay below the native vertex budgets at both active levels',()=>{
  for(const kind of ['micro','hatch','sedan','taxi','coupe','limo'])for(const lod of [0,1]){
    const v=car(kind),g=new B.Geo(),before=structuredClone(v);
    B.vehicleGeo(g,v,lod);
    const data=vehicle(v,lod);
    assert(data.length<=g.v.length,kind+' L'+lod+' '+data.length/9+' / '+g.v.length/9);
    assert.deepEqual(v,before);
  }
});
test('walking rig follows the live phase, stops at rest and honours reduced motion',()=>{
  const g=new B.Geo();B.actorGeo(g,actor);
  const walk=person(actor),step={...actor,phase:4};
  assert(walk.length<=g.v.length,walk.length/9+' / '+g.v.length/9);
  assert.notDeepEqual(walk,person(step));
  assert.deepEqual(person({...actor,vx:0}),person({...step,vx:0}));
  const reduced={time:22,settings:{reduceMotion:true}};
  assert.deepEqual(person(actor,reduced),person(step,reduced));
  assert.notDeepEqual(walk,person(actor,{time:12,settings:{}}));
});
test('wheel animation uses travelled distance and resets on a discontinuity',()=>{
  const v=car('coupe'),first=vehicle(v);
  assert.deepEqual(vehicle(v),first);
  v.z+=.18;assert.notDeepEqual(vehicle(v),vehicle({...v}));
  v.z-=.18;const back=vehicle(v);
  assert(back.every((x,i)=>Math.abs(x-first[i])<1e-8));
  v.z+=8;assert.deepEqual(vehicle(v),vehicle({...v}));
  v.z+=.17;assert.deepEqual(vehicle(v,0,{...settings,settings:{reduceMotion:true}}),vehicle({...v}));
});
test('distant traffic, marked people and specialist models keep their existing renderers',()=>{
  const g=new B.Geo();
  for(const fields of [{x:33},{police:true},{nightAnchored:true},{v26Companion:true},{characterId:'npc'},{panic:1}])
    assert.equal(M.pedestrian(g,{...actor,...fields},cam,settings),false);
  for(const fields of [{z:73},{police:true},{dispatch:true},{kind:'streetBike'},{kind:'van'},{kind:'boat'}])
    assert.equal(M.car(g,{...car('sedan'),...fields},B.spec(car('sedan')),cam,settings),false);
  assert.equal(g.v.length,0);
});

test('night lamps change the palette without moving the body and respect the headlight switch',()=>{
  const day=vehicle(car('sedan'),0,{time:12,settings:{}});
  const night=vehicle(car('sedan'));
  const dark=vehicle({...car('sedan'),v44Headlights:false});
  assert(day.every((x,i)=>i%9>=6||x===night[i]));
  const lit=(v,i)=>v.filter((x,k)=>k%9===i&&x>1.25).length;
  assert.equal(lit(day,8),0);
  assert(lit(night,8)>lit(dark,8));
  assert.equal(lit(night,6),lit(dark,6));
  assert(lit(night,6)>lit(day,6));
});

test('district meetings can replace the whole walk-cycle arm without a duplicate sleeve',()=>{
  const full=person(actor),sides=[];
  globalThis.__SOMA_CITIZENS78__={arm(g,n,side,coat,skin){
    assert.equal(n,actor);assert.equal(coat,n.coat);assert.equal(skin.length,3);
    sides.push(side);
    return true;
  }};
  try {
    const torso=person(actor);
    assert.deepEqual(sides,[-1,1]);
    assert.equal((full.length-torso.length)/9,2*(30+24+18));
  } finally {
    delete globalThis.__SOMA_CITIZENS78__;
  }
});
