'use strict';
// Cases on constructed geometry. escale-drive.test.cjs exercises the same
// dispatchers, walls and mobile actors on the 92 actual delivery routes.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../../src/v78/escale-walkers.js'),'utf8');
const create=Function('"use strict";'+src+';return createEscaleWalkers;')();
const route={way:1717,half:2.4,points:Array.from({length:24},(_,i)=>[0,20*i])};
const ground={height:(x,z)=>11+.04*z,inside:()=>true,road:x=>Math.abs(x)<=2.4,
  blocked:()=>false,swept:()=>false};
const player={x:0,z:0,speed:0,kind:'streetBike'};
const ready={phase:'ready',index:0},delivering={phase:'active',index:1};
const arrived={phase:'active',index:route.points.length-1,missed:false};

test('both local handoffs require a live, stopped approach and a clear line',()=>{
  let occluded=false;
  const crowd=create({...ground,swept:()=>occluded},route);
  const [sender,receiver]=crowd.people;
  assert.equal(sender.role,'sender');
  assert.equal(receiver.role,'receiver');
  assert.equal(sender.parcel,true);
  assert.equal(receiver.parcel,false);
  assert(crowd.canTransfer(player,ready));
  assert(!crowd.canTransfer({...player,speed:-.46},ready));
  assert(!crowd.canTransfer({...player,z:4.01},ready));
  // Within beacon range but across the street from the actual contact.
  assert(!crowd.canTransfer({...player,x:3.85},ready));
  occluded=true;
  assert(!crowd.canTransfer(player,ready));
  assert.equal(crowd.signal(player),0);
  occluded=false;
  crowd.step(.1,player,delivering);
  assert(!sender.parcel&&!receiver.parcel);
  const customer={...player,z:460};
  assert(!crowd.canTransfer(customer,delivering));
  assert(!crowd.canTransfer(customer,{...arrived,missed:true}));
  assert(crowd.canTransfer(customer,arrived));
  assert(!crowd.canTransfer(player,arrived));
  crowd.step(.1,customer,{phase:'done'});
  assert(!sender.parcel&&receiver.parcel);
  assert(!crowd.canTransfer(customer,{phase:'done'}));
});

test('identity and paths are deterministic, sampled on the ground, bounded and clear of walls',()=>{
  const wall={...ground,blocked:x=>x<0,swept:(x,z,u,v,r)=>x<0||u<0};
  const crowd=create(wall,route),again=create(wall,route);
  const {people}=crowd;
  assert(people.length>3&&people.length<=16);
  assert.equal(new Set(people.map(p=>p.id)).size,people.length);
  assert.deepEqual(people,again.people);
  const initial=people.map(p=>({...p}));
  for(let i=0;i<500;i++){
    crowd.step(.1,player,delivering);
    for(const p of people){
      assert(!wall.road(p.x,p.z)&&!wall.blocked(p.x,p.z));
      assert.equal(p.y,wall.height(p.x,p.z));
      assert(Number.isFinite(p.heading)&&p.gesture>=0&&p.gesture<=1);
      assert(Math.abs(p.x)>2.7);
      if(p.role==='walker')assert(p.z>=p.path[0][1]&&p.z<=p.path[1][1]);
    }
  }
  assert.equal(crowd.people,people);
  for(const [i,p] of people.entries()){
    if(p.role==='walker')assert(p.travel>20&&p.travel>Math.abs(p.z-initial[i].z));
    else assert.equal(p.travel,0);
  }
  assert.throws(()=>create({...ground,blocked:()=>true},route),/inaccessible/);
});

test('the horn affects only close listeners, remembers its origin and expires',()=>{
  const crowd=create(ground,route);
  const walker=crowd.people[2],far=crowd.people.at(-1);
  const caller={...player,x:walker.x+6,z:walker.z},gone={...caller,x:900};
  assert(crowd.signal(caller)>0);
  const snapshot=JSON.stringify(crowd.people);
  crowd.step(0,gone,delivering);
  assert.equal(JSON.stringify(crowd.people),snapshot);
  for(let i=0;i<9;i++)crowd.step(.1,{...gone,x:-900},delivering);
  assert.equal(walker.gesture,1);
  assert.equal(walker.speed,0);
  assert(Math.sin(walker.heading)>.99);
  assert.equal(far.gesture,0);
  assert(far.travel>0);
  for(let i=0;i<30;i++)crowd.step(.1,gone,delivering);
  assert.equal(walker.gesture,0);
  assert(walker.travel>0);
  assert.equal(crowd.signal(gone),0);
});

test('a walker yields to a stopped player or reserved parking bay, then moves away',()=>{
  for(const parked of [false,true]){
    const crowd=create(ground,route),p=crowd.people[2],{x,z}=p;
    const playerAhead=parked?player:{...player,x,z:z+1.6};
    const cars=parked?[{x:0,z:100,heading:0,parkX:x,parkZ:z+2.64}]:[];
    for(let i=0;i<25;i++){
      crowd.step(.1,playerAhead,delivering,cars);
      assert(p.z<=z+.041);
    }
    assert(p.z<z-.1);
    assert(crowd.blocked(p.x,p.z));
    assert(!crowd.blocked(p.x-1,p.z));
    assert(crowd.swept(p.x-3,p.z,p.x+3,p.z,.12));
    assert(!crowd.swept(0,0,0,460,2.2));
  }
});
