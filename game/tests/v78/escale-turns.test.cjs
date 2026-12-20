'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=key=>fs.readFileSync(path.join(__dirname,'../../src/v78/escale-'+key+'.js'),'utf8');
const patrol=Function(src('patrol')+';return createEscalePatrol;')();
const spec={length:4.55,width:1.96,wheelbase:2.9,maxSteer:.4};
const create=Function('VEHICLE_SPECS',src('turns')+';return createEscaleTurns;')({patrol:spec});
const flat={height:()=>0,inside:()=>true,road:()=>true};
const lane=z=>({x:0,z,heading:0});
const junction={at:100,points:[[0,100],[40,100]]};
const fix={kind:'streetBike',x:3,z:100,heading:Math.PI/2,speed:5};
const survey=(world=flat,clear=()=>true,cars=[],turn=junction)=>
  create(world,[turn],lane,spec,clear,cars);

test('the approach joins the side road continuously within steering and speed limits',()=>{
  const plan=survey().choose(76,14,fix,300);
  const a=plan.pose(plan.start),b=plan.pose(plan.end);
  assert.deepEqual(a,lane(plan.start));
  assert(Math.abs(b.z-100)<.001);
  assert(Math.abs(b.heading-Math.PI/2)<1e-10);
  assert.equal(plan.pose(plan.stop).z,b.z);
  const radius=(plan.end-plan.start)/(Math.PI/2);
  assert(radius>=spec.wheelbase/Math.tan(spec.maxSteer));
  assert(plan.speed**2/radius<=4.001);
  assert(plan.stop<plan.end+40);
});

test('reject the diversion if off-road, too late, occupied, too steep or aimed down the wrong street',()=>{
  const choose=plan=>plan.choose(76,14,fix,300);
  assert.equal(choose(survey({...flat,road:(x,z)=>x<2||z>=101})),null);
  assert.equal(choose(survey({...flat,inside:(x,z)=>z<97})),null);
  assert.equal(choose(survey({...flat,height:(x,z)=>z})),null);
  assert.equal(choose(survey(flat,p=>p.x<3)),null);
  assert.equal(choose(survey(flat,undefined,[{...spec,x:6,z:100}])),null);
  assert.equal(choose(survey(flat,undefined,[],{at:100,points:[[0,100],[8,100]]})),null);
  const plan=survey();
  for(const obs of [null,{...fix,heading:0},{...fix,x:-7},{...fix,speed:0},{...fix,z:108}])
    assert.equal(plan.choose(76,14,obs,300),null);
  assert.equal(plan.choose(90,15,fix,300),null);
  assert.equal(plan.choose(76,14,fix,99),null);
});

test('a later hidden turn cannot replace the last visible heading or trigger a new diversion',()=>{
  let occluded=false;
  const unit={...lane(75),id:1,kind:'patrol'};
  const observer=patrol({swept:()=>occluded},[unit]);
  observer.step(.05,{...fix,x:0,heading:0},true);
  const snapshot=observer.sighting();
  occluded=true;
  observer.step(.05,fix,false);
  assert.equal(observer.state.phase,'search');
  assert.deepEqual(observer.sighting(),snapshot);
  assert.equal(survey().choose(75,7,observer.sighting(),300),null);
  snapshot.x=15;
  assert.equal(observer.sighting().x,0);
  observer.step(0,fix,true);
  assert.equal(observer.state.unseen,.05);
  for(let i=0;i<80;i++)observer.step(.1,fix,false);
  assert.equal(observer.sighting(),null);
});
