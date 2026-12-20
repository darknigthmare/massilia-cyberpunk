'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {info,start,world,moduleSource}=require('./escale-drive-fixture.cjs');
const patrol=Function(moduleSource('patrol')+'\nreturn createEscalePatrol;')();

// A staged traffic incident isolates the witness and vehicle response.
// The witness uses the real local lane, actors, lights and collision layer.
// The stationary vehicle reporting a red crossing is a sensor fixture,
// not a physical drive through a signal or a completed delivery.
test('occupied patrols brake, complete a roadside check and resume on their local lanes',t=>{
  const selected=info.anchors.filter(({code})=>start(code,'streetBike').cars[0]?.kind==='patrol');
  assert.equal(selected.length,16);
  for(const {code} of selected){
    const sim=start(code,'streetBike'),driver=patrol(world,sim.cars,sim.obscured);
    const c=driver.unit,{state}=driver,dt=.05;
    const witness={kind:'streetBike',speed:0,x:c.x-7*Math.sin(c.heading),z:c.z-7*Math.cos(c.heading)};
    assert.equal(driver.step(dt,witness,true),'request',code);
    assert.equal(state.mode,'hold',code);
    let elapsed=0,stoppedAt=null;
    for(let i=0;i<60;i++){
      const before=c.speed;
      sim.step(dt,{brake:true},{phase:'ready'},driver);
      assert(c.speed<=before&&c.speed>=0,code);
      assert(c.braking,code);
      elapsed+=dt;
      if(c.speed===0&&stoppedAt===null)stoppedAt=elapsed;
      driver.step(dt,witness,false);
    }
    const metres=c.travel;
    assert(stoppedAt>0&&metres>0&&c.speed===0&&!c.parked,code);
    assert.equal(state.phase,'idle',code);
    assert.equal(state.requests,1);
    assert.equal(state.checks,1);
    for(let i=0;i<500&&!c.speed;i++)sim.step(dt,{brake:true},{phase:'ready'},driver);
    assert(c.speed>0&&c.travel>metres,code);
    t.diagnostic('patrol-run '+JSON.stringify({code,metres:+metres.toFixed(3),seconds:+stoppedAt.toFixed(2),
      checks:state.checks,requests:state.requests,stopped:true,resumed:true}));
  }
});

test('straight Marseille sprint triggers a real speed check, braking clears it',()=>{
  const sim=start('13055','streetBike'),driver=patrol(world,sim.cars,sim.obscured);
  const p=sim.state,dt=.05,mission={phase:'active'};
  function step(input){
    sim.step(dt,input,mission,driver);
    assert.equal(p.blocked,false);
    assert.equal(sim.lights.violations,0);
    return driver.step(dt,p,false);
  }
  for(let i=0;i<500&&driver.state.requests===0;i++)step({gas:1,boost:true});
  assert.equal(driver.state.reason,'Vitesse');
  assert.equal(driver.state.mode,'hold');
  assert(p.speed>15&&driver.state.visible);
  for(let i=0;i<100&&driver.state.checks===0;i++)step({brake:true});
  assert.equal(p.speed,0);
  assert.equal(driver.state.checks,1);
  assert.equal(driver.state.lost,0);
  assert.equal(driver.state.phase,'idle');
});

// The player physically passes the slowing car, then turns right into rue
// Paradis. Only gas, braking and full keyboard steering change the rider.
// No forged event or target is involved in this scenario.
test('a witnessed sprint leads from rue Saint-Jacques into rue Paradis and a roadside check',()=>{
  const {routes,delivery}=require('./escale-drive-fixture.cjs');
  const sim=start('13055','streetBike'),driver=patrol(world,sim.cars,sim.obscured);
  const {points}=routes['13055'],job=delivery('Marseille',points);
  const [[x,z],[a,b]]=points,h=Math.atan2(a-x,b-z),fx=Math.sin(h),fz=Math.cos(h);
  const along=q=>(q.x-x)*fx+(q.z-z)*fz,side=q=>(q.x-x)*fz-(q.z-z)*fx;
  const p=sim.state,c=driver.unit,dt=.05;
  function step(input){
    const before=sim.lights.violations;
    sim.step(dt,input,job.state,driver);
    driver.step(dt,p,sim.lights.violations>before);
    job.step(dt,p);
    assert(!p.blocked&&p.valid);
  }
  step({});step({});job.interact(p);
  assert.equal(job.state.phase,'active');
  const junction=440.6,radius=5.1;
  let completed=false;
  for(let i=0;i<850&&!driver.state.lost;i++){
    const t=along(p),u=side(p),desired=t>=330&&t<391?1.84:0;
    let target=h+Math.max(-.18,Math.min(.18,(desired-u)/6));
    if(t>junction-radius-.6&&t<junction+3&&u> -radius)target=h-1.64;
    if(u< -radius)target=h-1.635+Math.max(-.28,Math.min(.28,(junction-.065*u-t)/6));
    const error=Math.atan2(Math.sin(target-p.heading),Math.cos(target-p.heading))-.14*p.steering;
    const steer=Math.abs(error)>.011?Math.sign(error):0;
    const speed=t<junction-radius-10?17.2:(u< -radius?7:6.1);
    const brake=p.speed>speed+.38||u< -17;
    step({steer,gas:!brake&&p.speed<speed?1:0,brake,boost:true});
    if(c.diversion){
      assert.equal(c.diversion.way,945989601);
      assert(world.road(c.x,c.z));
      assert(Math.abs(c.steering)<=.4);
      if(side(c)<-10)completed=true;
    }
    if(driver.state.checks)break;
  }
  assert.equal(driver.state.reason,'Vitesse');
  assert.equal(driver.state.checks,1);
  assert.equal(driver.state.lost,0);
  assert.equal(sim.lights.violations,0);
  assert(completed&&side(p)<-17&&p.speed===0);
});

// A separate sensor probe at 3 m, then 20 m down the outgoing axis,
// isolates response to a sighting. The reporting rider is synthetic here.
// The patrol, collision checks, walking actors and signal clock are real.
test('probe the OSM exits without treating every crossing as a feasible turn',t=>{
  const {towns}=require('../../data/v78/escale-turns.json');
  let tested=0,chosen=0,passed=0,seen=0;
  for(const [code,rows] of Object.entries(towns))for(const turn of rows){
    if(process.env.ESCALE_TURNS!=='1'&&code!=='13055')continue;
    tested++;
    const sim=start(code,'streetBike'),driver=patrol(world,sim.cars,sim.obscured);
    const c=driver.unit;
    const [[x,z],[a,b]]=turn.points;
    const heading=Math.atan2(a-x,b-z),fx=Math.sin(heading),fz=Math.cos(heading);
    const target={x:x+3*fx,z:z+3*fz,kind:'streetBike',speed:4,heading};
    let best=0,reported=false,selected=false;
    for(let i=0;i<1450;i++){
      if(!reported&&Math.hypot(c.x-x,c.z-z)<27&&driver.step(.05,target,true)==='request'){
        reported=true;seen++;
      }
      if(c.diversion){
        assert(reported);
        assert.equal(c.diversion.way,turn.way);
        assert.equal(c.diversion.node,turn.node);
        if(!selected){
          selected=true;chosen++;
          target.x=x+20*fx;target.z=z+20*fz;
        }
        best=Math.max(best,(c.x-x)*fx+(c.z-z)*fz);
        if(best>11){passed++;break;}
      }
      if(c.parked||!c.diversion&&c.travel>turn.at+6)break;
      sim.step(.05,{brake:true},{phase:'ready'},driver);
      if(reported)driver.step(.05,target,false);
    }
    if(code==='13055')assert(best>11,turn.name);
    t.diagnostic('turn-run '+JSON.stringify({code,way:turn.way,node:turn.node,reported,selected,
      metres:+best.toFixed(3),passed:best>11}));
  }
  assert.equal(tested,process.env.ESCALE_TURNS==='1'?64:6);
  assert(passed>=(tested===64?36:6));
  t.diagnostic(JSON.stringify({tested,seen,chosen,passed}));
});
