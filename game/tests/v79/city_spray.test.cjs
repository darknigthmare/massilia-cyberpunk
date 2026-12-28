'use strict';
// Water spray pool and lawn tufts: deterministic, bounded, only where the source says water or grass.
const test=require('node:test'),assert=require('node:assert/strict'),D='../../src/v79/';
const Spray=require(D+'city-spray.js'),Grass=require(D+'city-grass.js'),Water=require(D+'city-water.js'),Mesh=require(D+'city-mesh.js');
const rng=(s=7)=>()=>(s=Math.imul(s,48271)%2147483647,((s>>>0)%1e6)/1e6);
const sea=()=>{const cols=21,rows=21,heights=new Float32Array(cols*rows);for(let i=0;i<heights.length;i++)heights[i]=i%cols<10?0:3;return Water.field({cols,rows,step:5,x:-50,z:-50,heights});};
const calm={eye:[0,2,0],time:1,rain:0,wet:0,waves:0,sea:null,seaOff:[0,0],wakes:[],jets:[],ground:()=>0};
const run=(o,n=40)=>{const p=Spray.pool(300,rng());for(let i=0;i<n;i++){p.emit(1/30,{...calm,...o,time:i/3});p.step(1/30,[0,0]);assert(p.count<=300);}return p;};

test('spray: nothing on a dry, still day; each real cause makes its own drops',()=>{
  assert.equal(run({}).count,0);assert(run({rain:1}).count>0);assert(run({wakes:[[4,4,0,9]]}).count>0);
  assert(run({jets:[[3,0,3,0,12,.8]],wet:1}).count>0);assert.equal(run({jets:[[3,0,3,0,12,.8]],wet:0}).count,0,'dry road');assert.equal(run({jets:[[3,0,3,0,1,.8]],wet:1}).count,0,'slow wheels');
});
test('spray: shore bursts start in the water within reach of land and move towards it',()=>{
  const f=sea(),p=Spray.pool(1400,rng(3)),d=[];for(let i=0;i<200;i++){const n=p.count;p.emit(1/30,{...calm,waves:.2,sea:f,time:i/5});for(let k=n;k<p.count;k++)d.push(p.at(k));p.step(1/30,[0,0]);}
  assert(d.length>20,String(d.length));for(const q of d)assert(q[0]>-14&&q[0]<3,'near the shoreline: '+q[0]);assert(d.reduce((s,q)=>s+q[3],0)/d.length>0,'towards land');
  assert.equal(Spray.shore(f,1e5,0),0);assert.equal(Spray.shore(null,0,0),0);
});
test('spray: bounded, dies out, follows a change of origin, packed values finite',()=>{
  const p=Spray.pool(100,rng());for(let i=0;i<9;i++)p.burst(0,0,0,1);assert.equal(p.count,100);const x=p.at(0)[0];p.shift(250,0);assert(Math.abs(p.at(0)[0]-x-250)<1e-3);
  const a=p.pack();assert.equal(a.length,100*Spray.STRIDE);assert(a.every(Number.isFinite));const more=Array.from({length:200},()=>[1,2,3,.5,.1,.1,.1,.3,4.5]),b=p.pack(more);assert.equal(b.length,(100+Spray.EXTRA)*Spray.STRIDE,'smoke puffs appended, bounded');assert.deepEqual([...b.slice(900,903)],[1,2,3]);for(let i=0;i<120;i++)p.step(1/30,[2,0]);assert.equal(p.count,0);
});
const quad=(x0,z0,x1,z1,y,layer,c)=>[[x0,z0],[x0,z1],[x1,z1],[x0,z0],[x1,z1],[x1,z0]].flatMap(([x,z])=>[x,y,z,0,16+layer,0,...c]);
test('grass: only on declared lawns, never on the path laid above, same tufts every time, thinner list is a prefix',()=>{
  const a=new Float32Array([...quad(-60,-60,60,60,0,1,[.3,.3,.3]),...quad(0,0,16,16,.02,2,[.12,.30,.12]),...quad(6,0,8,16,.04,3,[.5,.5,.48])]),l=Grass.lawns(Mesh.pack(a));
  assert(l&&Math.abs(l.area-256)<1);const t=Grass.tufts(l,'0,0');assert(t.length/4>900&&t.length/4<2600,String(t.length/4));
  for(let i=0;i<t.length;i+=4){assert(t[i]>=0&&t[i]<=8&&t[i+2]>=0&&t[i+2]<=8);assert(t[i]<6||t[i]>8,'path stays clear');assert(Math.abs(t[i+1]-.02)<1e-4);}
  assert.deepEqual([...Grass.tufts(l,'0,0')],[...t]);assert.equal(Grass.tufts(l,'9,9').length,0);assert.deepEqual(Grass.around(l,4,4,5).map(q=>q[0])[0],'0,0');assert.equal(Grass.around(l,500,0,20).length,0);
  assert.equal(Grass.lawns(Mesh.pack(new Float32Array(quad(-60,-60,60,60,0,1,[.3,.3,.3])))),null);
});
