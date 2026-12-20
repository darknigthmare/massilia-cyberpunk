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
  const files=['world','walkers','traffic','lights'].map(k=>
    fs.readFileSync(path.join(game,'src/v78/escale-'+k+'.js'),'utf8'));
  return Function('"use strict";'+data.toString('utf8',start,end+1)+files.join('\n')+
    ';return [VEHICLE_SPECS, createEscaleWorld, createEscaleWalkers, createEscaleTraffic, createEscaleLights]')();
}
const [specs,makeWorld,walkers,traffic,makeLights]=sources();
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

test('a driver waits behind the stop line, keeps the brake lights on and restarts on green',()=>{
  for(const phase of ['red','amber']){
    const t=traffic(plane,street),c=t.cars[0];
    const line={at:85,phase:'green'},lights={stops:[line]};
    const dt=.1;
    for(let i=0;i<100;i++){
      if(i===20)line.phase=phase;
      if(i===50)line.phase='red';
      const speed=c.speed;
      t.step(dt,observer,[],lights);
      if(i===25)assert(c.braking&&c.speed<speed,phase);
      assert(speed-c.speed<=specs[c.kind].brake*dt+.0001);
      assert(c.z+c.length*.5<line.at);
    }
    assert(c.braking&&c.speed===0&&!c.parked);
    assert(c.z+c.length*.5>line.at-2);
    const waiting={...c};
    assert.equal(t.signal({...observer,z:c.z-10}),1);
    for(let i=0;i<20;i++)t.step(dt,observer,[],lights);
    assert.deepEqual(c,waiting);
    line.phase='green';
    for(let i=0;i<15;i++)t.step(dt,observer,[],lights);
    assert(!c.braking&&c.speed>0&&c.z>line.at);
  }
});

test('late amber clears the crossing, a red behind the front bumper does not reverse travel',()=>{
  const t=traffic(plane,street),c=t.cars[0],z=c.z;
  const line={at:z+c.length*.5+.4,phase:'amber'},lights={stops:[line]};
  t.step(.1,observer,[],lights);
  assert(c.z+c.length*.5>line.at&&!c.braking);
  line.phase='red';
  for(let i=0;i<8;i++)t.step(.1,observer,[],lights);
  assert(c.z>line.at&&!c.braking);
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
  let parked=0,stops=0,crossed=0,waits=0;
  for(const [code,row] of Object.entries(routes)){
    const route={...row,...towns[code]};
    const t=traffic(world,route),w=walkers(world,route),lights=makeLights(world,route);
    const [[x,z]]=route.points,player={x,z,heading:0,kind:'streetBike'},mission={phase:'active'};
    const c=t.cars[0];
    assert(c&&Math.hypot(c.x-x,c.z-z)>=25&&Math.hypot(c.x-x,c.z-z)<55,code);
    const spec=specs[c.kind];
    types.add(c.kind);
    // Measure the actual nose against each line, independently of the
    // driver's path progress and without querying its stopping logic.
    const nose=line=>(c.x+Math.sin(c.heading)*c.length/2-line.x)*line.fx+
      (c.z+Math.cos(c.heading)*c.length/2-line.z)*line.fz;
    const previous=lights.stops.map(nose),waited=new Set();
    for(let tick=0;tick<800+200*lights.stops.length&&!c.parked;tick++){
      const beforeX=c.x,beforeZ=c.z;
      w.step(.1,player,mission,t.cars);
      t.step(.1,player,w.people,lights);
      for(const [i,line] of lights.stops.entries()){
        const now=nose(line);
        if(Math.hypot(c.x-line.x,c.z-line.z)<8){
          if(previous[i]<0&&now>=0){
            const elapsed=.1*(-previous[i])/(now-previous[i]);
            const red=line.phase==='red'?elapsed<line.remaining:
              line.phase==='amber'&&elapsed>=line.remaining;
            assert(!red,code+' crossed red at '+line.id);
            crossed++;
          }
          if(c.speed===0&&c.braking&&line.phase==='red'&&now<0&&!c.parked)waited.add(line.id);
        }
        previous[i]=now;
      }
      lights.step(.1,player,player);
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
    stops++;waits+=waited.size;
    parked+=t.cars.length-1;
  }
  assert.equal(stops,92);
  assert(crossed>0&&waits>0);
  assert.deepEqual([...types].sort(),['coupe','hatch','micro','patrol','sedan','taxi']);
  t.diagnostic(stops+' parked after driving, '+parked+' additional parked cars');
  t.diagnostic(crossed+' signal crossings without a red, '+waits+' distinct waits at red');
});
