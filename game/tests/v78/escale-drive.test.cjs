'use strict';
// Exercise the shipped survey, collision layer and dispatch logic together.
// ESCALE_DRIVE=1 replays every trip in all three modes.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {moduleSource,info,routes,towns,roads,mask,world,mobility,delivery,layout,start,drive}=
  require('./escale-drive-fixture.cjs');
const modes=['foot','streetBike','coupe'];

// Read only the original way IDs used here, before the world's drawing
// subdivision. Overlapping roads must not be able to vouch for a wrong ID.
function segments(){
  const wanted=new Map(Object.values(routes).map(r=>[r.way,[]]));
  const bytes=new DataView(roads);
  for(let i=0;i<roads.byteLength;){
    const edges=wanted.get(bytes.getUint32(i,true)),count=bytes.getUint16(i+5,true);
    i+=7;
    if(edges)for(let j=i+4;j<i+4*count;j+=4){
      const x=2*bytes.getUint16(j-4,true),z=2*bytes.getUint16(j-2,true);
      const dx=2*bytes.getUint16(j,true)-x,dz=2*bytes.getUint16(j+2,true)-z;
      if(dx||dz)edges.push({x,z,dx,dz});
    }
    i+=count*4;
  }
  return wanted;
}
function onEdge(edge,x,z){
  const u=x-edge.x,v=z-edge.z;
  const t=(u*edge.dx+v*edge.dz)/(edge.dx**2+edge.dz**2);
  return t>=-1e-8&&t<=1+1e-8&&Math.hypot(u-t*edge.dx,v-t*edge.dz)<1e-6;
}

test('92 routes in the AMP survey, 276 valid spawns and clear swept corridors',()=>{
  assert.equal(info.anchors.length,92);
  assert.deepEqual(Object.keys(routes).sort(),info.anchors.map(a=>a.code).sort());
  assert.deepEqual(Object.keys(towns).sort(),Object.keys(routes).sort());
  const ways=segments();
  for(const [index,{code}] of info.anchors.entries()){
    const {points,way,name}=routes[code];
    assert(Number.isInteger(way)&&way>0&&typeof name==='string'&&points.length>=2,code);
    assert(towns[code].half>0&&typeof towns[code].oneway==='boolean',code);
    for(const kind of modes){
      const {state:s,people,cars}=start(code,kind);
      assert(people.some(p=>p.role==='sender')&&people.some(p=>p.role==='receiver'),code);
      assert(people.some(p=>p.role==='walker'),code+' missing pedestrian');
      assert(cars.length,code+' missing traffic');
      assert(s.valid&&s.onRoad&&!s.blocked&&s.kind===kind,code+' '+kind);
      assert.deepEqual([s.x,s.z],points[0]);
    }
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i];
      const length=Math.hypot(u-x,v-z),label=code+' section '+i;
      assert(Number.isFinite(length)&&length>0,label);
      assert(ways.get(way).some(e=>onEdge(e,x,z)&&onEdge(e,u,v)),label+' OSM '+way);
      assert(!world.swept(x,z,u,v,2.2),label);
      // All raster cells touched by the bounding box of the swept disc.
      const cell=m=>Math.round(m/info.step);
      for(let row=cell(Math.min(z,v)-2.2);row<=cell(Math.max(z,v)+2.2);row++)
        for(let col=cell(Math.min(x,u)-2.2);col<=cell(Math.max(x,u)+2.2);col++)
          assert.equal(mask[row*info.width+col],index+1,label+' commune');
      const n=Math.ceil(length/4);
      for(let j=0;j<=n;j++){
        const a=x+(u-x)*j/n,b=z+(v-z)*j/n;
        assert(world.inside(a,b)&&world.road(a,b)&&Number.isFinite(world.height(a,b)),label);
      }
    }
  }
});

const full=process.env.ESCALE_DRIVE==='1';
test(full?'all 276 deliveries under physical controls':'physical deliveries in all three modes at Marseille',t=>{
  const sample=full?info.anchors:info.anchors.filter(a=>a.code==='13055');
  assert.equal(sample.length,full?92:1);
  let metres=0,waits=0;
  const failures=[];
  for(const commune of sample)for(const mode of modes){
    try{
      const result=drive(commune,mode);
      metres+=result.metres;waits+=result.waits;
    }
    catch(e){failures.push(commune.code+' '+mode+' '+e.message);}
  }
  assert.deepEqual(failures,[]);
  if(full)assert(waits>0,'no red light stops recorded on any route');
  t.diagnostic(sample.length*modes.length+' deliveries, '+metres.toFixed(1)+' m travelled');
  t.diagnostic(waits+' red light stops, no violations');
});

test('a rider who deliberately ignores the first red on avenue de Craponne is recorded once',()=>{
  const sim=start('13053','streetBike'),p=sim.state;
  const mission=delivery('Mallemort',routes['13053'].points);
  mission.interact(p);
  let light=sim.lights.ahead(p);
  for(let i=0;i<300&&light&&(light.phase!=='red'||light.remaining<=4);i++){
    sim.step(.1,{brake:true},mission.state);
    mission.step(.1,p);
    light=sim.lights.ahead(p);
  }
  assert(light&&light.phase==='red'&&light.remaining>4&&light.distance<20);
  for(let i=0;i<80&&p.travel<28;i++){
    sim.step(.05,{gas:1,boost:true},mission.state);
    mission.step(.05,p);
    assert(!p.blocked&&p.onRoad);
  }
  assert(p.travel>=28&&p.speed>0);
  assert.equal(sim.lights.violations,1);
});

test('dynamic contacts stop the actual player body, signal both groups and allow backing away',()=>{
  // Isolate integration with an immobile obstacle. No real NPC should be
  // forced to walk into a player's path merely to make a test predictable.
  const flat={road:()=>true,inside:()=>true,height:()=>0,blocked:()=>false,swept:()=>false};
  const factory=Function('createEscaleWalkers','createEscaleTraffic',
    '"use strict";'+moduleSource('physics')+'\n'+moduleSource('lights')+'\n'+moduleSource('mobility')+';return createEscaleMobility;');
  for(const reason of ['pedestrian','vehicle']){
    const actor={x:0,z:6},mission={phase:'ready'};
    let hits=0,moved=0;
    function group(name){
      const active=reason===name;
      const blocked=(x,z,r)=>active&&Math.hypot(x-actor.x,z-actor.z)<=r+.31;
      return {
        cars:name==='vehicle'&&active?[actor]:[],
        people:name==='pedestrian'&&active?[actor]:[],
        step(){moved++;},
        signal:()=>name==='vehicle'?2:1,
        canTransfer:(p,m)=>m===mission&&p.z===0,
        blocked,
        swept(x,z,u,v,r){
          if(!blocked(u,v,r))return false;
          hits++;return true;
        }
      };
    }
    const make=factory(()=>group('pedestrian'),()=>group('vehicle'));
    const sim=make(flat,{points:[[0,0],[0,30]],objects:[]},'streetBike');
    assert(sim.canTransfer(mission));
    assert.equal(sim.signal(),3);
    const p=sim.state;
    for(const dt of [-1,0,NaN])sim.step(dt,{gas:1},mission);
    assert.equal(moved,0);
    for(let i=0;i<30&&!p.blocked;i++)sim.step(.1,{gas:1},mission);
    assert(hits>0&&p.blocked&&p.speed===0&&p.z>4&&p.z<5);
    assert.equal(p.reason,reason);
    assert(!sim.canTransfer(mission));
    assert(!sim.setKind('coupe'));
    const contactZ=p.z;
    sim.step(.1,{gas:-1},mission);
    assert(!p.blocked&&p.z<contactZ&&p.reason==='');
  }
});

test('street census includes actual parking reservations and clearances at both ends',t=>{
  const count={walkers:0,parked:0,models:new Set(),towns:0,items:0};
  for(const {code,name} of info.anchors){
    const route={...routes[code],...towns[code]};
    const sim=mobility(world,route,'streetBike');
    const task=delivery(name,route.points);
    sim.step(.016,{gas:0},task.state);
    assert(sim.canTransfer(task.state),code);
    const {cars,people}=sim;
    assert.equal(cars.filter(c=>!c.parked).length,1,code);
    assert.equal(people.filter(p=>p.role==='sender').length,1,code);
    assert.equal(people.filter(p=>p.role==='receiver').length,1,code);
    const walkers=people.filter(p=>p.role==='walker').length;
    assert(walkers>0,code);
    count.walkers+=walkers;
    count.parked+=cars.length-1;
    count.models.add(cars[0].kind);
    const {items}=layout(world,route,people,cars);
    assert.equal(items.filter(i=>i[0]==='sign').length,2,code);
    if(items.length>2)count.towns++;
    count.items+=items.length-2;
    for(const [,x,z] of items)for(const car of cars){
      const gap=Math.hypot((car.parkX??car.x)-x,(car.parkZ??car.z)-z);
      assert(gap>=car.length*.5+.4,code+' obstructed parking');
    }
  }
  assert.deepEqual({...count,models:count.models.size},
    {walkers:1194,parked:51,models:6,towns:61,items:619});
  t.diagnostic('92 streets, 184 hand-offs, '+count.walkers+' pedestrians, '+count.items+' OSM features');
});
