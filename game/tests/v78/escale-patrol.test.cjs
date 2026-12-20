'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../../src/v78/escale-patrol.js'),'utf8');
const patrol=Function(src+'\nreturn createEscalePatrol;')();
const unit={id:1,x:500,z:200,heading:Math.PI*.5,kind:'patrol'};
const rider={kind:'streetBike',x:525,z:201,speed:5};
const clear={swept:()=>false};

test('a report requires a local witness, its view direction and a clear street',()=>{
  let occluded=true;
  const p=patrol({swept(x,z,u,v,r){
    assert.deepEqual([x,z,u,v,r],[500,200,525,201,.12]);return occluded;
  }},[unit]);
  p.step(.1,rider,true);
  occluded=false;
  p.step(.1,rider,false);
  assert.equal(p.state.phase,'idle');
  assert.equal(p.step(.1,rider,true),'request');
  for(const car of [null,{...unit,id:2},{...unit,kind:'taxi'},{...unit,x:556},{...unit,x:475}]){
    const q=patrol(clear,car?[car]:[]);
    q.step(.1,rider,true);
    assert.equal(q.state.phase,'idle');
  }
});

test('three continuous stationary seconds clear a witnessed incident exactly once',()=>{
  const p=patrol(clear,[unit]);
  const bump={...rider,speed:0,blocked:true,reason:'vehicle'};
  assert.equal(p.step(.05,{...bump,kind:'foot'},false),undefined);
  assert.equal(p.step(.05,{...bump,reason:'building'},false),undefined);
  assert.equal(p.step(.05,bump,false),'request');
  for(let i=0;i<20;i++)p.step(.1,bump,false);
  assert.equal(p.state.phase,'checking');
  p.step(.1,{...rider,speed:-1},false);
  assert.equal(p.state.during,0);
  const still={...rider,speed:0};
  for(let i=0;i<29;i++)p.step(.1,still,false);
  assert.equal(p.state.checks,0);
  assert.equal(p.step(.1,still,false),'cleared');
  assert.equal(p.step(.1,still,false),undefined);
  assert.equal(p.state.checks,1);
  assert.equal(p.state.phase,'idle');
});

test('a lost sighting expires, regained sight resets the timer, pause freezes it',()=>{
  const p=patrol(clear,[unit]),far={...rider,x:800};
  p.step(.05,rider,true);
  for(let i=0;i<75;i++)p.step(.1,far,false);
  assert.equal(p.state.phase,'search');
  p.step(0,rider,true);assert.equal(p.state.phase,'search');
  p.step(.1,rider,false);
  assert.equal(p.state.phase,'request');
  for(let i=0;i<81;i++)p.step(.1,far,false);
  assert.equal(p.state.lost,1);
  assert.equal(p.state.phase,'idle');
  assert.equal(p.state.checks,0);
});

test('speeding needs one continuous second in sight, interrupted by another car',()=>{
  let blocked=false;
  const p=patrol(clear,[unit],()=>blocked),fast={...rider,speed:16};
  for(let i=0;i<9;i++)p.step(.1,fast,false);
  assert.equal(p.state.requests,0);
  blocked=true;p.step(.1,fast,false);
  assert.equal(p.state.fast,0);
  blocked=false;
  for(let i=0;i<10;i++)p.step(.1,{...fast,speed:15},false);
  assert.equal(p.state.requests,0);
  for(let i=0;i<10;i++)p.step(.1,fast,false);
  assert.equal(p.state.requests,1);
  assert.equal(p.state.reason,'Vitesse');
  assert.equal(p.state.mode,'follow');
  assert(p.speedLimit()>0&&p.speedLimit()<=15.3);
  assert.equal(p.state.visible,true);
  for(let i=0;i<15;i++)p.step(.1,fast,false);
  assert.equal(p.state.requests,1);
});

test('search stops at the last visible point and cannot validate a hidden standstill',()=>{
  let blocked=false;
  const car={...unit},p=patrol(clear,[car],()=>blocked);
  p.step(.1,rider,true);
  for(let i=0;i<20;i++)p.step(.1,{...rider,speed:0},false);
  blocked=true;
  const hidden={...rider,x:501,speed:0};
  p.step(.1,hidden,false);
  assert.equal(p.state.during,0);
  assert.equal(p.state.range,null);
  assert.equal(p.state.visible,false);
  assert.equal(p.speedLimit(),6);
  car.x=rider.x;
  assert.equal(p.speedLimit(),0);
  for(let i=0;i<79;i++)p.step(.1,hidden,false);
  assert.equal(p.state.checks,0);
  assert.equal(p.state.lost,1);
  assert.equal(p.speedLimit(),Infinity);
});
