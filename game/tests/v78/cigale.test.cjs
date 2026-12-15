'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');

const game = join(__dirname, '../..');
const names = ['frame','fork','wheelF','wheelR','rider','chest','head','hair','armL','armR','legL','legR'];
const radius = .33, frontZ = .73, backZ = -.73;

function load() {
  // Use the campaign's column-major multiplication, without any browser,
  // WebGL, storage or simulation globals in the isolated context.
  const parent = readFileSync(join(game,'SOMA_MASSILIA_URBAIN_v0_77.html'),'utf8');
  const from = parent.indexOf('const M4={'), to = parent.indexOf('class Geo{', from);
  assert.ok(from !== -1 && to > from);
  const sources = ['mesh','bike','wheels','rider','jacket','head','pose']
    .map(name=>readFileSync(join(game,'src/v78/cigale-'+name+'.js'),'utf8'));
  const api = {};
  vm.runInNewContext([parent.slice(from,to),...sources].join('\n'), api);
  return api;
}
const api = load();

function bake() {
  const mesh = api.makeCigaleMesh();
  api.buildCigaleBike(mesh);
  api.buildCigaleWheels(mesh);
  const parked = mesh.vertices;
  api.buildCigaleRider(mesh);
  api.buildCigaleJacket(mesh);
  api.buildCigaleHead(mesh);
  return {mesh, parked, data:mesh.finish()};
}

function close(a,b,eps=1e-5) {
  assert.ok(Math.abs(a-b)<=eps, a+' differs from '+b);
}
function samePoint(a,b) {
  for (let k=0;k<3;k++) close(a[k],b[k]);
}
function joint(pose,name) {
  const i = names.indexOf(name)*16;
  assert.ok(i>=0);
  return pose.matrices.subarray(i,i+16);
}
function apply(m,[x,y,z]) {
  return [0,1,2].map(i=>x*m[i]+y*m[i+4]+z*m[i+8]+m[i+12]);
}
function vehicle(options={}) {
  return Object.freeze({id:'courier',x:0,y:0,z:0,heading:0,speed:0,steering:0,lean:0,...options});
}

test('Cigale bakes one finite interleaved mesh with a parked prefix and twelve rigid groups', () => {
  const {mesh,parked,data} = bake();
  assert.deepEqual([...mesh.names],names);
  assert.equal(mesh.vertices*16,data.length);
  assert.equal(data.byteLength,mesh.vertices*64);
  assert.ok(data.every(Number.isFinite));
  const triangles = data.length/48;
  assert.ok(triangles>=80000 && triangles<=90000, triangles+' triangles');
  assert.equal(parked,3*mesh.counts.slice(0,4).reduce((a,b)=>a+b,0));
  const counts = Array(12).fill(0), textures = new Set();
  let maxNormalError=0, minArea=Infinity, highest=0;
  for (let i=0;i<data.length;i+=48) {
    const id=data[i+3], texture=data[i+7];
    assert.ok(Number.isInteger(id) && id>=0 && id<12);
    assert.equal(i<parked*16,id<4);
    counts[id]++;
    textures.add(texture);
    // Check the geometry *after* conversion to the GPU's float precision.
    const ax=data[i+16]-data[i], ay=data[i+17]-data[i+1], az=data[i+18]-data[i+2];
    const bx=data[i+32]-data[i], by=data[i+33]-data[i+1], bz=data[i+34]-data[i+2];
    minArea=Math.min(minArea,Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)/2);
    for (let j=i;j<i+48;j+=16) {
      assert.equal(data[j+3],id);
      assert.equal(data[j+7],texture);
      const length=Math.hypot(data[j+4],data[j+5],data[j+6]);
      maxNormalError=Math.max(maxNormalError,Math.abs(length-1));
      assert.ok(Math.abs(data[j])<=.39 && Math.abs(data[j+2])<=1.09 && data[j+1]>=-1e-6);
      highest=Math.max(highest,data[j+1]);
    }
  }
  assert.ok(minArea>0);
  assert.ok(maxNormalError<1e-5);
  assert.ok(highest>1.65 && highest<1.85);
  assert.deepEqual(textures,new Set([0,1,2,3,4,5,6,7,8,9]));
  assert.deepEqual(counts,[...mesh.counts]);
  assert.ok(counts.every(n=>n>0));
});

test('both tyre crowns meet the road and stay within their 330 mm rolling radius', () => {
  const m=api.makeCigaleMesh();
  api.buildCigaleWheels(m);
  const data=m.finish();
  for (const [id,z,width] of [[2,frontZ,.146],[3,backZ,.256]]) {
    let minY=Infinity,maxY=-Infinity,minX=Infinity,maxX=-Infinity;
    for (let i=0;i<data.length;i+=16) {
      if (data[i+3]!==id) continue;
      const x=data[i],y=data[i+1];
      assert.ok(Math.hypot(y-radius,data[i+2]-z)<=radius+1e-6);
      if (data[i+7]!==6) continue; // Rubber only, excluding the axle ends.
      minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);
    }
    close(minY,0);close(maxY,2*radius);
    close(minX,-width/2);close(maxX,width/2);
  }
});

test('signed wheel travel follows heading, ignores lateral slip and rejects discontinuities', () => {
  const pose=api.makeCigalePose();
  const arc=radius*Math.PI/2;
  for (const heading of [0,Math.PI/2]) {
    const v=vehicle({heading,speed:arc/.1});
    const dx=Math.sin(heading)*arc,dz=Math.cos(heading)*arc;
    pose.advance(v,.1,dx,dz);
    close(pose.snapshot(v).rotation,Math.PI/2);
    const solved=pose.solve(v);
    for (const [name,z] of [['wheelF',frontZ],['wheelR',backZ]]) {
      const wheel=joint(solved,name);
      samePoint(apply(wheel,[0,radius,z]),apply(solved.base,[0,radius,z]));
      samePoint(apply(wheel,[0,2*radius,z]),apply(solved.base,[0,radius,z+radius]));
    }
    pose.advance(v,.1,-dz,dx);
    close(pose.snapshot(v).rotation,Math.PI/2);
    pose.advance(v,.1,-dx,-dz);
    close(pose.snapshot(v).rotation,0);
    const before=pose.snapshot(v);
    for (const jump of [[.1,180,-60],[.1,NaN,0],[0,0,.1],[-.1,0,.1],[1,0,.1]])
      pose.advance(v,...jump);
    assert.deepEqual(pose.snapshot(v),before);
  }
});

test('fork and spinning wheel share an inclined steering axis through the front hub', () => {
  const pose=api.makeCigalePose();
  const hub=[0,radius,frontZ],axle=[.073,radius,frontZ];
  const column=[0,radius+.5*Math.cos(-.39),frontZ+.5*Math.sin(-.39)];
  for (const steering of [-.4,.4]) {
    const v=vehicle({steering});
    pose.advance(v,.1,0,.22);
    const solved=pose.solve(v), fork=joint(solved,'fork'), wheel=joint(solved,'wheelF');
    samePoint(apply(fork,hub),hub);
    samePoint(apply(wheel,hub),hub);
    samePoint(apply(fork,column),column);
    samePoint(apply(fork,axle),apply(wheel,axle));
    // A lateral spoke of the axle is perpendicular to the steering axis.
    // Check the sign of both steering and rake, not just hub coincidence.
    const turn=.073*Math.sin(steering);
    samePoint(apply(fork,axle),[.073*Math.cos(steering),
      radius+turn*Math.sin(-.39),frontZ-turn*Math.cos(-.39)]);
    samePoint(apply(joint(solved,'wheelR'),[0,radius,backZ]),[0,radius,backZ]);
  }
});

test('the terrain basis places both contacts on a slope and keeps all transforms rigid', () => {
  const pose=api.makeCigalePose();
  const ground={height:0,right:[1,0,0],up:[0,.8,-.6],forward:[0,.6,.8]};
  const position={x:-3,y:17,z:22};
  const flat=pose.solve(vehicle(position),ground);
  for (const [name,z] of [['wheelF',frontZ],['wheelR',backZ]])
    samePoint(apply(joint(flat,name),[0,0,z]),[-3,.6*z,22+.8*z]);
  const v=vehicle({...position,lean:.28,steering:-.18,speed:13});
  pose.advance(v,.1,0,1.3);
  const solved=pose.solve(v,ground);
  assert.equal(solved.matrices.length,12*16);
  assert.ok(solved.matrices.every(Number.isFinite));
  for (const name of names) {
    const m=joint(solved,name);
    for (const i of [0,4,8]) for (const j of [0,4,8])
      close(m[i]*m[j]+m[i+1]*m[j+1]+m[i+2]*m[j+2],i===j?1:0);
    assert.deepEqual([m[3],m[7],m[11],m[15]],[0,0,0,1]);
  }
  for (const [child,parent,hinge] of [
    ['chest','frame',[0,1.015,-.235]],['head','chest',[0,1.465,-.041]],
    ['hair','head',[0,1.683,-.086]],
  ]) {
    samePoint(apply(joint(solved,child),hinge),apply(joint(solved,parent),hinge));
    assert.notDeepEqual(joint(solved,child),joint(solved,parent));
  }
  for (const name of ['rider','legL','legR']) assert.deepEqual(joint(solved,name),joint(solved,'frame'));
  for (const name of ['armL','armR']) assert.deepEqual(joint(solved,name),joint(solved,'chest'));
});

test('wind, suspension and preview motion are per instance and never enter the vehicle save', () => {
  const pose=api.makeCigalePose();
  const v=vehicle({speed:14}), twin=vehicle({speed:14}), saved=JSON.stringify(v);
  const initial=pose.snapshot(twin);
  pose.advance(v,.1,0,1.4);
  const state=pose.snapshot(v);
  assert.ok(state.wind>0 && state.wind<1 && state.spring<0 && state.time>0);
  const active=pose.solve(v);
  const preview=Object.freeze({...state,rotation:0,wind:0,time:0,spring:0});
  const parked=pose.solve(v,null,true,preview);
  assert.notDeepEqual(joint(parked,'wheelF'),joint(active,'wheelF'));
  assert.notDeepEqual(joint(parked,'hair'),joint(active,'hair'));
  assert.deepEqual(pose.solve(v).matrices,active.matrices);
  assert.deepEqual(pose.snapshot(twin),initial);
  assert.deepEqual(pose.snapshot(v),state);
  assert.equal(JSON.stringify(v),saved);
  assert.deepEqual(pose.snapshot(JSON.parse(saved)),initial);
});
