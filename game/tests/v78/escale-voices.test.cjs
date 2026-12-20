'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const load=(key,name)=>Function('"use strict";'+fs.readFileSync(path.join(__dirname,'../../src/v78/escale-'+key+'.js'),'utf8')+'\nreturn '+name)();
const {create,transcript,ways}=load('voices',
  '{create:createEscaleVoices,transcript:escaleTranscript,ways:Object.keys(escaleRadioTapes)}');
const routes=require('../../data/v78/escale-routes.json');
const predict=load('proximity','escaleProximity');

function fixture(way=5){
  const world={swept:()=>false};
  const p={kind:'foot',x:0,z:0,heading:0,valid:true,speed:0};
  const people=[{role:'sender',x:0,z:1},{role:'receiver',x:0,z:2},
    {role:'walker',id:1,x:0,z:4,y:2,heading:0,speed:0},
    {role:'walker',id:2,x:0,z:7,y:2,heading:0,speed:0}];
  const drive={people,state:p,cars:[],carBetween:()=>false};
  const radio=create(world,drive,way);
  const job={phase:'active'},patrol={phase:'idle'};
  const step=(count=1)=>{
    let event;
    for(let i=0;i<count;i++)event=radio.step(.1,job,patrol);
    return event;
  };
  return {drive,world,p,people,job,patrol,v:radio.state,radio,step,begin:()=>radio.begin(job,patrol)};
}

test('volunteers react one at a time, two sources and the recipient are mandatory',()=>{
  const {step,radio,job,v,people,begin}=fixture();
  job.phase='ready';assert(!begin());
  job.phase='active';assert(begin());
  assert(people[2].speaking&&!people[3].speaking);
  assert(!begin());
  assert.deepEqual(radio.pin(),{x:0,y:4.0600000000000005,z:4});
  step(15);assert.equal(v.count,0);
  assert.equal(step(),'recorded');
  const message=v.line;
  assert.equal(v.count,1);assert(!people[2].speaking);
  assert(begin());assert(people[3].speaking);
  assert.equal(step(16),'recorded');
  assert.notEqual(v.line,message);
  assert.equal(v.count,2);assert.equal(v.phase,'sealed');
  assert(!begin());assert(!radio.deliver(job));
  job.phase='done';
  assert(radio.deliver(job));assert(!radio.deliver(job));
  assert.equal(radio.pin(),null);
});

test('walls, vehicles, movement, distance and patrol checks interrupt without storing fragments',()=>{
  for(const lose of [f=>f.world.swept=()=>true,f=>f.drive.carBetween=()=>true,
    f=>f.p.speed=-.2,f=>f.p.z=-12,f=>f.patrol.phase='request',f=>f.p.valid=false]){
    const f=fixture();
    assert(f.begin());f.step(12);
    const before=f.v.ratio;
    f.radio.step(0,f.job,f.patrol);assert.equal(before,f.v.ratio);
    lose(f);assert.equal(f.step(),'interrupted');
    assert.equal(f.v.ratio,0);assert.equal(f.v.count,0);assert(!f.begin());
    assert(!f.people.some(p=>p.speaking));
  }
});

test('a single source cannot be repeated and an incomplete hand-off gives no credit',()=>{
  const f=fixture();
  f.people[3].x=100;
  assert(f.begin());f.step(19);
  assert(!f.begin());assert.equal(f.v.count,1);
  f.job.phase='done';assert(!f.radio.deliver(f.job));assert.equal(f.v.phase,'closed');
});

test('the approach alarm checks projected bodies and drops blocked or separating traffic',()=>{
  const {drive,world,p}=fixture();
  const car={x:0,z:13,heading:Math.PI,speed:8,width:1.9,length:4.1};
  drive.cars=[car];
  const h=predict(world,drive);
  assert.equal(h.type,'Véhicule');assert.equal(h.side,'devant');
  assert(h.seconds>1.2&&h.seconds<1.4);
  car.x=3;assert.equal(predict(world,drive),null);
  car.x=0;car.heading=0;assert.equal(predict(world,drive),null);
  car.z=-13;assert.equal(predict(world,drive).side,'derrière');
  world.swept=()=>true;assert.equal(predict(world,drive),null);
  world.swept=()=>false;car.z=-24;assert.equal(predict(world,drive),null);
  p.kind='coupe';p.speed=7;
  drive.people=drive.people.slice(2);
  assert.equal(predict(world,drive).type,'Piéton');
  drive.carBetween=()=>true;assert.equal(predict(world,drive),null);
});

test('cross traffic and stopped vehicles are visible only with closing motion',()=>{
  const {drive,world,p}=fixture();
  const car={x:-10,z:0,heading:Math.PI/2,speed:8,length:4,width:1.8};
  drive.cars=[car];assert.equal(predict(world,drive).side,'à droite');
  car.speed=0;assert.equal(predict(world,drive),null);
  p.heading=-Math.PI/2;p.speed=6;
  assert.equal(predict(world,drive).side,'devant');
  car.z=8;assert.equal(predict(world,drive),null);
});

test('each of the 92 routes has its own two short lines in recording and replay order',()=>{
  const keys=Object.values(routes).map(r=>String(r.way));
  assert.equal(new Set(keys).size,92);
  assert.deepEqual(ways.sort(),keys.sort());
  const distinct=new Set();
  for(const [code,{way}] of Object.entries(routes)){
    const lines=transcript(way);
    assert.equal(lines.length,2,code);
    const f=fixture(way);
    for(const text of lines){
      assert.equal(text,text.trim(),code);
      assert.match(text,/^[^<>\r\n]+[.!?]$/u,code);
      assert(text.length<=64&&text.split(/\s+/).length<=13,code+' HUD reading budget');
      distinct.add(text);
      f.step();
      const alias=f.v.alias;
      assert(alias&&f.begin());
      assert.equal(f.step(16),'recorded');
      assert.equal(f.v.line,alias+'　« '+text+' »',code);
    }
    assert.equal(f.v.phase,'sealed');
    assert.deepEqual(transcript(way),lines,code);
  }
  assert.equal(distinct.size,184);
});

test('the map receives a copy and cannot edit an active recording or another town',()=>{
  const marseille=routes['13055'].way,aix=routes['13001'].way;
  const f=fixture(marseille);
  assert(f.begin());f.step(8);
  const local=transcript(marseille);
  assert.match(local[0],/Saint-Jacques/);
  assert.match(local[1],/cylindre/);
  local.reverse();
  assert.match(transcript(aix)[0],/fontaine/);
  assert.equal(f.step(8),'recorded');
  assert.match(f.v.line,/Saint-Jacques/);
  assert.deepEqual(transcript(marseille),local.reverse());
});
