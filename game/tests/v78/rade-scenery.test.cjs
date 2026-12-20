'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const rade=require('../../src/v78/rade-scenery.js');

class Mesh {
  constructor() { this.v=[]; this.boxes=[]; }
  quad(a,b,c,d,n,rgb) {
    for (const point of [a,b,c,a,c,d]) this.v.push(...point,...n,...rgb);
  }
  box(...args) { this.boxes.push(args); }
}

test('Both windings of existing Marseille panels retain geometry, light and upright UVs',()=>{
  const pigment=[.06,1.6,1.9];
  for (const reverse of [false,true]) {
    const mesh=new Mesh(), points=[[0,37,5],[1,37,5],[1,38,5],[0,38,5]];
    if(reverse) points.reverse();
    mesh.quad(...points,[0,0,reverse?-1:1],pigment);
    const original=mesh.v.slice();
    rade.panel(mesh,0,'glass');
    assert.equal(mesh.v.length,original.length);
    const result=new Float32Array(mesh.v);
    for(let i=0;i<result.length;i+=9) {
      assert.deepEqual([...result.slice(i,i+6)],original.slice(i,i+6));
      const [r,g,b]=result.slice(i+6,i+9);
      assert.equal(Math.floor(-r/4),5);
      assert.equal(Number(g>=4),result[i]);
      assert.equal(Number(b>=4),result[i+1]-37);
      const decoded=[-r-20,g%4,b%4];
      assert.ok(decoded.every((x,j)=>Math.abs(x-pigment[j])<.000002));
    }
  }
});

test('A road tag leaves preceding geometry, vertical kerbs, normals and underside untouched',()=>{
  const mesh=new Mesh();
  const face=[0,1,1], col=[.11,.12,.17];
  for(const n of [[0,1,0],[1,0,0],[0,-1,0],[0,1,0]]) mesh.quad(face,face,face,face,n,col);
  const old=mesh.v.slice();
  rade.surface(mesh,54,'road');
  assert.deepEqual(mesh.v.slice(0,162),old.slice(0,162));
  for(let i=162;i<mesh.v.length;i+=9) {
    assert.equal(mesh.v[i+6],-36-col[0]);
    assert.deepEqual(mesh.v.slice(i,i+6),old.slice(i,i+6));
  }
});

test('Fictional townhouses stay within the old box budget and face outwards on all four sides',()=>{
  const make=()=>{
    const mesh=new Mesh();
    rade.facade(mesh,0,0,10,8,7,[.1,.2,.3],[.2,.3,.4]);
    return mesh;
  };
  const mesh=make();
  assert.deepEqual(mesh,make());
  assert.deepEqual(mesh.boxes.map(args=>args.slice(0,6)),[[0,0,0,10,7,8],[0,7,0,10.2,.25,8.2]]);
  // 4 bays along each long wall, 3 on each short wall, 3 floors.
  assert.ok(mesh.v.length/9<=14*3*36);
  const tags=new Set(), normals=new Set();
  for(let i=0;i<mesh.v.length;i+=54) {
    const [x,y,z,nx,ny,nz,code]=mesh.v.slice(i,i+7);
    tags.add(Math.floor(-code/4));
    normals.add([nx,ny,nz].join(','));
    const dx=mesh.v[i+9]-x, dz=mesh.v[i+11]-z;
    assert.ok(x*nx+z*nz>0 && -dz*nx+dx*nz>0);
    assert.ok(y>=0 && mesh.v[i+19]<=7 && mesh.v[i+19]>y);
  }
  assert.equal(normals.size,4);
  assert.deepEqual(tags,new Set([5,6,7,12]));
});

test('Villa, factory and tower styles keep distinct openings within their envelopes',()=>{
  const counts={};
  for (const style of ['villa','factory','tower']) {
    const mesh=new Mesh();
    rade.facade(mesh,0,0,10,8,7,[.1,.2,.3],[.2,.3,.4],style);
    counts[style]=mesh.v.length/54;
    for(let i=0;i<mesh.v.length;i+=9) {
      const [x,y,z,nx,ny,nz,code]=mesh.v.slice(i,i+7);
      assert.ok(Math.abs(x)<=5.09 && Math.abs(z)<=4.09 && y>=0 && y<=7);
      assert.notEqual(Math.floor(-code/4),12);
    }
  }
  assert.deepEqual(counts,{villa:42*5,factory:42*3,tower:42*2});
});
