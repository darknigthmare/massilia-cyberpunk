'use strict';
// ESCALE_SURVEY=1 runs both starts in all communes. Only the direct start
// spawns at B. The other keeps the player, clock and actors from delivery.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {moduleSource,info,routes,towns,world,mobility,drive}=require('./escale-drive-fixture.cjs');
const {source,towns:surveys}=require('../../data/v78/escale-survey.json');
const survey=Function('"use strict";'+moduleSource('survey')+';return createEscaleSurvey;')();

function run(commune,mode){
  const {code}=commune,spec=surveys[code],route={...routes[code],...towns[code]};
  const {sim,mission}=mode==='after'?drive(commune,'foot'):
    {sim:mobility(world,route,'foot',spec.points)};
  const task=survey(world,spec),s=task.state,p=sim.state;
  assert(p.valid&&p.kind==='foot'&&p.speed===0);
  assert(task.canInteract(p),'B out of reach');

  function step(dt,controls){
    if(mission&&s.phase==='ready'){
      sim.step(dt,controls,mission.state);
      mission.step(dt,p);
    }else{
      sim.step(dt,controls,{phase:'survey'});
      task.step(dt,p);
    }
    if(p.blocked||!p.valid||s.rejoin)
      assert.fail(s.phase+' '+s.index+' at '+[p.x,p.z].map(v=>v.toFixed(2))+' '+(p.reason||'lost trail'));
  }

  // Do not turn early when a marker has been credited within its radius.
  // Stop within 3 cm of every vertex to protect tight turns near walls.
  function walkTo([x,z]){
    const dt=1/20;
    for(let i=0;i<400;i++){
      const dx=x-p.x,dz=z-p.z,gap=Math.hypot(dx,dz);
      if(gap<=.03&&p.speed===0)return;
      const error=Math.atan2(dx,dz)-p.heading;
      const angle=Math.atan2(Math.sin(error),Math.cos(error));
      const steer=Math.max(-1,Math.min(1,angle/(dt*2.47)));
      // Reserve the next acceleration step and braking at 16 m/s².
      const next=p.speed+9*dt;
      const brake=Math.abs(angle)>.0001||gap<=(p.speed+next)*dt/2+next*next/32+.001;
      step(dt,{steer,gas:brake?0:1,brake,boost:true});
    }
    assert.fail('timeout walking to '+[x,z]);
  }
  function interact(before,after){
    assert.equal(s.phase,before);
    assert(task.canInteract(p));
    assert(task.interact(p));
    assert.equal(s.phase,after);
  }

  // The delivery can finish up to 4 m short of B. Approach on foot before
  // starting the clock, so both modes measure the same out-and-back walk.
  walkTo(spec.points[0]);
  const start=p.time,initial=p.travel;
  interact('ready','out');

  // When leaving against oncoming traffic, step aside at the hand-off
  // and wait for the car to park. This detour counts against the timer.
  const [[a,b],[x,z]]=route.points.slice(-2),[u,v]=spec.points[1];
  const length=Math.hypot(x-a,z-b),fx=(x-a)/length,fz=(z-b)/length;
  if(mode==='direct'&&(u-x)*fx+(v-z)*fz<-.85*Math.hypot(u-x,v-z)&&sim.cars.some(c=>!c.parked)){
    walkTo([x+1.7*fz,z-1.7*fx]);
    while(sim.cars.some(c=>!c.parked)&&s.elapsed<180)step(.1,{brake:true});
    assert(sim.cars.every(c=>c.parked),'traffic jam');
    walkTo([x,z]);
  }
  for(const point of spec.points.slice(1))walkTo(point);
  interact('scan','back');
  for(const point of spec.points.slice(0,-1).reverse())walkTo(point);
  interact('report','done');
  assert.equal(s.progress,1);
  assert(!task.interact(p));
  if(mission)assert.equal(mission.state.phase,'done');
  assert(Math.abs(s.elapsed-(p.time-start))<1e-6);
  assert(s.travel>=s.total-.06*(s.points.length-1));
  assert(p.travel-initial>=s.travel-1e-6);
  return {metres:+(p.travel-initial).toFixed(2),seconds:+s.elapsed.toFixed(2),success:true};
}

test('walk from B to the exterior marker and back, directly and after delivery',t=>{
  const all=process.env.ESCALE_SURVEY==='1';
  const sample=info.anchors.filter(a=>all||a.code==='13055');
  assert.equal(sample.length,all?92:1);
  assert.deepEqual(Object.keys(surveys).sort(),Object.keys(routes).sort());
  const failures=[];
  for(const commune of sample){
    const {code,name}=commune,spec=surveys[code],row={code,name};
    assert.deepEqual(spec.points[0],routes[code].points.at(-1),code);
    const places=towns[code].places.concat(source.extraPlaces?.[code]||[]);
    const place=places.find(p=>p[3]===spec.node);
    assert(place,code+' missing OSM node '+spec.node);
    const [x,z]=spec.points.at(-1);
    assert(Math.abs(Math.hypot(x-place[1],z-place[2])-spec.gap)<.01,code+' OSM gap');
    for(const mode of ['direct','after']){
      try{row[mode]=run(commune,mode);}
      catch(error){
        failures.push(code+' '+mode+' '+error.message);
        row[mode]={success:false,error:error.message};
      }
    }
    t.diagnostic('survey-run '+JSON.stringify(row));
  }
  assert.deepEqual(failures,[]);
});
