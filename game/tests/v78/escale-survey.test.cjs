'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../../src/v78/escale-survey.js'),'utf8');
const create=Function('"use strict";'+src+'; return createEscaleSurvey;')();
function fixture(){
  const p={kind:'foot',x:0,z:0,speed:0},world={swept:()=>false};
  const task=create(world,{node:17,points:[[0,0],[6,0],[6,6]]});
  const move=(x,z)=>{
    const a=p.x,b=p.z,n=Math.ceil(Math.hypot(x-a,z-b)*2);
    for(let i=1;i<=n;i++){
      p.x=a+(x-a)*i/n;p.z=b+(z-b)*i/n;
      task.step(.1,p);
    }
  };
  return {p,world,task,s:task.state,move};
}

test('the outbound reading and the return report each require a separate stop',()=>{
  const {p,world,task,s,move}=fixture();
  assert.equal(s.total,24);
  for(const other of [{kind:'coupe'},{valid:false},{x:4.01},{speed:-.13},{z:NaN}])
    assert.equal(task.interact({...p,...other}),false);
  assert(task.interact(p));
  assert.equal(s.phase,'out');
  assert(!task.interact(p));
  move(6,0);move(6,6);
  assert.equal(s.phase,'scan');
  assert.equal(s.progress,.5);
  assert(!task.interact({...p,speed:.15}));
  world.swept=()=>true;
  assert(!task.interact(p));
  world.swept=()=>false;
  assert(task.interact(p));
  assert.equal(s.phase,'back');
  assert.deepEqual(s.target,[6,0]);
  assert(!task.interact(p));
  move(6,0);move(0,0);
  assert(s.progress<1&&s.phase==='report');
  assert(task.interact(p));
  assert.equal(s.progress,1);
  assert.equal(s.travel,24);
  const end={...s};
  assert(!task.interact(p));move(3,0);
  assert.deepEqual(s,end);
});

test('a visit out of sequence or through a wall never credits the station',()=>{
  const {p,world,task,s,move}=fixture();
  assert(task.interact(p));
  move(0,6);move(6,6);
  assert.equal(s.index,1);
  assert(!task.interact(p));
  world.swept=()=>true;
  move(6,0);move(6,6);
  assert.equal(s.index,1);
  world.swept=()=>false;
  move(6,0);move(6,6);
  assert(task.interact(p));
  move(0,6);move(0,0);
  assert.equal(s.phase,'back');
  assert(!task.interact(p));
});

test('pause is inert and a discontinuity requires returning to the last confirmed marker',()=>{
  const {p,task,s,move}=fixture();
  assert(task.interact(p));
  move(6,0);
  const time=s.elapsed;
  p.z=6;
  for(const dt of [0,NaN,-.01,Infinity])task.step(dt,p);
  assert.equal(s.elapsed,time);
  task.step(.05,p);
  assert(s.rejoin);
  assert.deepEqual(s.target,[6,0]);
  assert(!task.interact(p));
  move(6,0);move(6,6);
  assert(task.interact(p));
  task.step(.1,{...p,kind:'streetBike'});
  assert(s.rejoin&&!task.canInteract(p));
});

test('rejects empty, degenerate and non-finite survey geometry',()=>{
  for(const points of [[],[[0,0]],[[0,0],[0,0]],[[0,0],[2,NaN]]])
    assert.throws(()=>create({},{points}),/relevé/i);
});
