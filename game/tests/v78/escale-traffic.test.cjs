'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const game=path.join(__dirname,'../..');
function sources(){
  const data=fs.readFileSync(path.join(game,'SOMA_MASSILIA_URBAIN_v0_77.html'));
  const start=data.indexOf('const VEHICLE_SPECS='),end=data.indexOf(';',start);
  assert(start>=0&&end>start);
  const files=['world','walkers','traffic'].map(k=>
    fs.readFileSync(path.join(game,'src/v78/escale-'+k+'.js'),'utf8'));
  return Function('"use strict";'+data.toString('utf8',start,end+1)+files.join('\n')+
    ';return [VEHICLE_SPECS, createEscaleWorld, createEscaleWalkers, createEscaleTraffic]')();
}
const [specs,makeWorld,walkers,traffic]=sources();
const plane={height:()=>2,inside:()=>true,road:()=>true,swept:()=>false};
const street={points:[[0,0],[0,120],[0,450]],way:77,half:2.4,oneway:false};
const observer={x:0,z:0,kind:'foot'};

test('a moving car only reacts to nearby, unoccluded signals and ignores zero-time steps',()=>{
  let occluded=false;
  const t=traffic({...plane,swept:()=>occluded},street);
  const c=t.cars[0],initial={...c};
  for(const time of [0,-1,NaN,Infinity])t.step(time,observer);
  assert.deepEqual(initial,c);
  assert.equal(t.signal({...observer,z:-100}),0);
  occluded=true;
  assert.equal(t.signal(observer),0);
  occluded=false;
  assert.equal(t.signal(observer),1);
  assert.equal(t.signal(observer),0);
  t.step(.05,observer);
  assert(c.braking&&c.travel>0&&c.rotation>0&&c.speed<=specs[c.kind].maxSpeed);
  assert.equal(t.signal(observer),0);
  for(let i=0;i<35;i++)t.step(.05,observer);
  assert(!c.braking);
});

test('both bumpers and both doors block a swept contact including a fast crossing',()=>{
  const t=traffic(plane,street),c=t.cars[0];
  for(const side of [-1,1]){
    assert(t.blocked(c.x,c.z+side*(c.length/2+.24),.25));
    assert(!t.blocked(c.x,c.z+side*(c.length/2+.26),.25));
    assert(t.blocked(c.x+side*(c.width/2+.24),c.z,.25));
    assert(!t.blocked(c.x+side*(c.width/2+.26),c.z,.25));
  }
  assert(t.swept(c.x-8,c.z,c.x+8,c.z,.1));
  assert(!t.swept(c.x-8,c.z+6,c.x+8,c.z+6,.1));
});

test('vehicles brake for a person and for the player, then resume after clearance',()=>{
  for(const crossing of ['pedestrian','coupe']){
    const t=traffic(plane,street),c=t.cars[0];
    const q={x:c.x,z:c.z+13,kind:crossing};
    for(let i=0;i<65;i++){
      if(crossing==='coupe')t.step(.1,q);
      else t.step(.1,observer,[q]);
      assert(!t.blocked(q.x,q.z,crossing==='coupe'?2.28:.34));
    }
    assert.equal(c.speed,0);
    assert(c.braking&&c.travel>0&&!c.parked);
    t.step(.1,observer);
    assert(c.speed>0);
  }
});

test('traffic follows all 92 real routes and parks clear of the hand-off',t=>{
  const routes=require('../../data/v78/escale-routes.json');
  const {towns}=require('../../data/v78/escale-streets.json');
  const info=require('../../data/v78/rade-region.json');
  function load({file}){
    const raw=zlib.gunzipSync(fs.readFileSync(path.join(game,'data/v78',file)));
    return raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
  }
  const world=makeWorld(info,load(info.grid),load(info.roads),load(info.buildings));
  const types=new Set();
  let parked=0,stops=0;
  for(const [code,row] of Object.entries(routes)){
    const {half,oneway}=towns[code],route={...row,half,oneway};
    const t=traffic(world,route),w=walkers(world,route);
    const [[x,z]]=route.points,player={x,z,kind:'streetBike'},mission={phase:'active'};
    const c=t.cars[0];
    assert(c&&Math.hypot(c.x-x,c.z-z)>=25&&Math.hypot(c.x-x,c.z-z)<55,code);
    const spec=specs[c.kind];
    types.add(c.kind);
    for(let tick=0;tick<800&&!c.parked;tick++){
      const beforeX=c.x,beforeZ=c.z;
      w.step(.1,player,mission,t.cars);
      t.step(.1,player,w.people);
      assert(c.speed>=0&&c.speed<=spec.maxSpeed&&Math.abs(c.steering)<=spec.maxSteer,code);
      assert(Math.hypot(c.x-beforeX,c.z-beforeZ)<2.1,code);
      assert(t.cars.length<=3,code);
      for(const actor of t.cars){
        assert(world.inside(actor.x,actor.z)&&world.road(actor.x,actor.z),code);
        assert.equal(actor.y,world.height(actor.x,actor.z));
        assert.equal(actor.width,specs[actor.kind].width);
        assert.equal(actor.length,specs[actor.kind].length);
      }
      for(const p of w.people)assert(!t.blocked(p.x,p.z,.31),code+' '+p.id);
    }
    assert(c.parked&&c.speed===0&&c.travel>40,code);
    const end=route.points.at(-1);
    assert(!t.blocked(...end,2.2),code);
    const after={...c};
    t.step(.1,player,w.people);
    assert.deepEqual(c,after);
    stops++;
    parked+=t.cars.length-1;
  }
  assert.equal(stops,92);
  assert.deepEqual([...types].sort(),['coupe','hatch','micro','patrol','sedan','taxi']);
  t.diagnostic(stops+' parked after driving, '+parked+' additional parked cars');
});
