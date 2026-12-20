'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const game=path.join(__dirname,'../..');
const source=fs.readFileSync(path.join(game,'src/v78/escale-physics.js'),'utf8');
const create=vm.runInNewContext(source+'\ncreateEscalePhysics');
const origin={x:0,z:0,heading:0};
const flat={inside:()=>true,height:()=>12,road:()=>true,blocked:()=>false};
const full={gas:1,boost:true};
const near=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,a+' vs '+b);
function run(sim,seconds,controls,hz=60){
  for(let i=0;i<Math.round(seconds*hz);i++)sim.step(1/hz,controls);
  return sim.state;
}
function post(x,z){
  return (a,b,r)=>Math.hypot(a-x,b-z)<r;
}

test('drivetrain and contact dimensions retain the native campaign limits',()=>{
  const html=fs.readFileSync(path.join(game,'SOMA_MASSILIA_URBAIN_v0_77.html'));
  for(const kind of ['streetBike','coupe']){
    const native=html.indexOf(kind+':{width:');
    assert(native>0,kind);
    const read=(text,i)=>vm.runInNewContext('('+text.slice(text.indexOf('{',i),text.indexOf('}',i)+1)+')');
    const spec=read(html,native),actual=read(source,source.indexOf(kind+':{width:'));
    for(const key of ['width','length','wheelbase','wheelRadius','maxSpeed','maxReverse','accel',
      'reverseAccel','brake','drag','rolling','maxSteer','steerRate'])
      assert.equal(actual[key],spec[key],kind+' '+key);
    const sim=create(flat,origin,kind);
    const s=sim.step(.1,full);
    assert(s.speed>0&&s.speed<=spec.accel*.1);
    run(sim,6,full);
    near(s.speed,spec.maxSpeed);
    near(s.rotation,s.travel/spec.wheelRadius%(2*Math.PI));
    sim.step(.1);
    assert(s.speed>0&&s.speed<spec.maxSpeed);
    run(sim,2,{brake:true,gas:-1});
    assert.equal(s.speed,0);
    const start=s.z,angle=s.rotation,travel=s.travel;
    run(sim,4,{gas:-1});
    near(s.speed,-spec.maxReverse);
    near(s.travel-travel,start-s.z);
    near(Math.sin(s.rotation),Math.sin(angle+(s.z-start)/spec.wheelRadius));
    run(sim,2,{brake:true});
    const parked={...s};
    run(sim,2,{steer:1});
    for(const key of ['x','y','z','heading','speed','travel','rotation'])near(s[key],parked[key]);
  }
});

test('pedestrian turns on the spot, runs, stops and backs away without drift',()=>{
  const sim=create(flat,origin,'foot'),s=sim.state;
  const spin=Math.PI/(2*2.47);
  sim.step(spin,{steer:1});
  near(s.heading,Math.PI/2);
  assert.equal(s.travel,0);
  run(sim,1,{gas:1});
  const walk=s.speed;
  run(sim,1,full);
  assert(s.speed>2*walk&&s.x>5);
  near(s.z,0);
  near(s.y,12);
  near(s.travel,s.x);
  run(sim,1);
  const x=s.x;
  run(sim,1);
  assert.equal(s.x,x);
  assert.equal(s.speed,0);
  run(sim,1,{gas:-1});
  assert(s.x<x&&s.speed<0);
  assert.equal(s.rotation,0);
});

test('bike leans into the turn, steering recentres and reverse swaps yaw',()=>{
  for(const kind of ['streetBike','coupe']){
    const sim=create(flat,origin,kind);
    run(sim,1,full);
    const s=run(sim,.25,{steer:1,gas:1});
    assert(s.heading>0&&s.x>0&&s.steering>0);
    assert(kind==='streetBike'?s.lean<0:s.lean===0);
    run(sim,.5,{gas:1});
    near(s.steering,0);
    near(s.lean,0);
    const back=create(flat,origin,kind);
    run(back,.5,{gas:-1,steer:1});
    assert(back.state.heading<0&&back.state.z<0);
  }
});

test('irregular inputs are bounded and equivalent frame partitions give the same trip',()=>{
  const slow=create(flat,origin,'streetBike'),fast=create(flat,origin,'streetBike');
  const frozen={...slow.state};
  for(const dt of [0,-1,NaN,Infinity])slow.step(dt,full);
  assert.deepEqual({...slow.state},frozen);
  for(const controls of [full,{gas:1,steer:-1},{gas:1,steer:.25},{brake:true}]){
    run(slow,1,controls,20);
    run(fast,1,controls,120);
    for(const key of ['x','y','z','heading','speed','lean','steering','travel','rotation','time'])
      near(slow.state[key],fast.state[key]);
  }
  const clipped=create(flat,origin,'coupe');
  clipped.step(.5,{gas:NaN,steer:Infinity});
  assert.equal(clipped.state.travel,0);
  clipped.step(.5,{gas:20,steer:-100});
  assert(clipped.state.speed<=3.2&&clipped.state.steering>=-.43);
});

test('shape changes and spawn fallback respect bumper corners and front and rear wheels',()=>{
  const corner=create({...flat,blocked:post(.81,1.91)},origin,'streetBike');
  const snapshot={...corner.state};
  assert(!corner.setKind('coupe'));
  assert(!corner.setKind('toString'));
  assert.deepEqual({...corner.state},snapshot);
  for(const sign of [-1,1]){
    const sim=create({...flat,blocked:post(sign*1.04,0)},{...origin,heading:Math.PI/2},'streetBike');
    assert(sim.state.valid);
    assert.equal(sim.state.kind,'foot');
    assert(!sim.setKind('streetBike'));
  }
  const invalid=create({...flat,blocked:()=>true},origin,'coupe');
  assert(!invalid.state.valid);
  assert(invalid.step(.5,full).blocked);
  assert.equal(invalid.state.travel,0);
  const clear=create(flat,origin,'streetBike');
  const {travel,z}=clear.step(.5,full);
  assert(clear.setKind('coupe'));
  assert.equal(clear.state.speed,0);
  assert.equal(clear.state.rotation,0);
  assert.equal(clear.state.travel,travel);
  assert.equal(clear.state.z,z);
});

test('substeps stop all three modes before a thin wall, without rebound or phantom travel',()=>{
  for(const [kind,nose] of [['foot',.29],['streetBike',1.09],['coupe',2.025]]){
    const wall=21.115;
    const sim=create({...flat,blocked:(x,z,r)=>Math.abs(z-wall)<=r},origin,kind);
    let s=sim.state;
    for(let i=0;i<7&&!s.blocked;i++)s=sim.step(1,full);
    assert(s.blocked,kind);
    assert.equal(s.reason,'building');
    assert.equal(s.speed,0);
    assert(s.z+nose<wall&&s.z+nose>wall-.15);
    near(s.travel,s.z);
    const z=s.z;
    sim.step(.5,{gas:-1});
    assert(!s.blocked&&s.z<z);
  }
});

test('optional continuous contacts sweep the whole body including the outside bumper',()=>{
  let outside=0;
  const sim=create({...flat,swept:(x,z,a,b,r)=>{
    if(Math.abs(x)>.6&&r<.4&&z>0&&z<2&&b>=2)outside++;
    return outside>0;
  }},origin,'coupe');
  const s=sim.step(.6,{gas:1,steer:1});
  assert(outside>0&&s.blocked&&s.reason==='building');
  assert(s.z<.4);
});

test('surface, pitch and off-road traction follow the data; no drift or invented walls',()=>{
  const hill={...flat,height:(x,z)=>12+.2*z};
  const flatTrip=run(create(flat,origin,'coupe'),2,full);
  const climb=create(hill,origin,'coupe');
  const s=run(climb,2,full);
  assert(s.speed>0&&s.speed<flatTrip.speed);
  near(s.y,hill.height(s.x,s.z));
  near(s.travel,Math.hypot(s.z,s.y-12));
  near(s.pitch,Math.atan(.2));
  run(climb,2,{brake:true});
  const stopped=s.travel;
  run(climb,2);
  assert.equal(s.travel,stopped);
  const loose=run(create({...flat,road:(x,z)=>z<1},origin,'coupe'),2,full);
  assert(!loose.onRoad&&!loose.blocked&&loose.grip<1&&loose.speed<flatTrip.speed);
  for(const [reason,terrain] of [
    ['slope',{height:(x,z)=>Math.max(0,z-2)*1.5}],
    ['terrain',{height:(x,z)=>z<2?1:NaN}],
    ['boundary',{inside:(x,z)=>z<2}]]){
    const result=run(create({...flat,...terrain},origin,'foot'),1,full);
    assert.equal(result.reason,reason);
    assert(result.z<=2&&Number.isFinite(result.y)&&result.blocked);
  }
});
