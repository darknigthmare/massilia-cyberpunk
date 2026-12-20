'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../../src/v78/escale-altitude.js'),'utf8');
const profile=Function(src+'\nreturn createEscaleProfile;')();

test('readout follows the nearest courier segment and disappears away from the route',()=>{
  const p=profile({points:[[0,0],[0,30],[50,30]],altitude:[[0,0],[20,5],[30,10],[60,13],[80,9]]});
  assert.deepEqual(p.locate({x:1,z:20}),{at:20,height:5,next:13});
  assert.deepEqual(p.locate({x:15,z:28}),{at:45,height:11.5,next:null});
  assert.deepEqual(p.locate({x:50,z:30}),{at:80,height:9,next:null});
  assert.equal(p.locate({x:7,z:12}),null);
  assert.equal(p.locate({x:-6,z:-5}),null);
});

test('missing samples, endpoints and invalid probes cannot fabricate an altitude',()=>{
  const p=profile({points:[[0,0],[0,20]],altitude:[[0,-1],[5,0],[10,null],[15,9],[20,10]]});
  for(const x of [NaN,-.01,6,10,14.999,20.01,Infinity])assert.equal(p.ground(x),null);
  assert.equal(p.ground(0),-1);
  assert.equal(p.ground(5),0);
  assert.equal(p.ground(15),9);
  assert.equal(p.ground(20),10);
});

test('all IGN profiles retain the route vertices and interpolate across at most five metres',()=>{
  const routes=require('../../data/v78/escale-routes.json');
  const {towns}=require('../../data/v78/escale-altitude.json');
  assert.deepEqual(Object.keys(towns).sort(),Object.keys(routes).sort());
  let count=0;
  for(const [code,altitude] of Object.entries(towns)){
    const {points}=routes[code],p=profile({points,altitude});
    const metres=new Set(altitude.map(([m])=>Math.round(m*1000)));
    let d=0;
    for(let i=0;i<points.length;i++){
      const [x,z]=points[i];
      if(i)d+=Math.hypot(x-points[i-1][0],z-points[i-1][1]);
      assert(metres.has(Math.round(d*1000)),code);
    }
    for(let i=0;i<altitude.length;i++){
      const [at,h]=altitude[i];
      if(i)assert(at>altitude[i-1][0]&&at-altitude[i-1][0]<=5.001);
      assert.equal(p.ground(at),h);
      assert(Number.isFinite(h));
      count++;
    }
    assert(Math.abs(d-p.end)<.001);
    const [x,z]=points.at(-1),end=p.locate({x,z});
    assert(Math.abs(end.at-p.end)<.001);
  }
  assert.equal(count,10031);
});
