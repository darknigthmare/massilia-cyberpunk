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
