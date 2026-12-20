'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const source=fs.readFileSync(path.join(__dirname,'../../src/v78/escale-world.js'),'utf8');
const create=Function('"use strict";'+source+';return createEscaleWorld;')();

function fixture(){
  const info={width:31,height:11,step:100},n=info.width*info.height;
  const grid=new ArrayBuffer(n*4);
  const el=new Int16Array(grid,0,n),mask=new Uint8Array(grid,2*n,n);
  mask.fill(1);mask[0]=0;
  el[0]=0;el[1]=100;el[31]=200;el[32]=400;
  const roads=new ArrayBuffer(15),v=new DataView(roads);
  v.setUint32(0,3200000001,true);v.setUint8(4,5);v.setUint16(5,2,true);
  [99,10,99,290].forEach((a,i)=>v.setUint16(7+i*2,a,true));
  const buildings=new ArrayBuffer(6+30*4),b=new DataView(buildings);
  b.setUint32(2,120,true);
  function rect(i,height,x,z,u,w){
    const p=6+30*i;
    b.setUint32(p,3000000001+i,true);b.setInt16(p+4,height,true);
    b.setUint8(p+6,4);b.setUint8(p+7,2);
    [x,z,u,z,u,w,x,w].forEach((a,j)=>b.setInt16(p+8+j*2,Math.round(a*10),true));
    new Uint8Array(buildings,p+24,6).set([0,1,2,2,3,0]);
  }
  rect(0,121,10,10,40,40);
  rect(1,-2,195,210,895,260);
  rect(2,0,100,310,100.1,350);
  rect(3,-3,100,510,120,520);
  return [info,grid,roads,buildings];
}

test('projection, côte et raccord sur la diagonale du relief',()=>{
  const world=create(...fixture());
  assert.equal(world.height(25,25),75);
  assert.equal(world.height(75,75),275);
  assert.equal(world.height(50,50),150);
  assert.equal(world.inside(49,49),false);assert.equal(world.inside(50,49),true);
  assert.equal(world.inside(3001,50),false);assert.equal(world.inside(NaN,50),false);
  assert.ok(Number.isFinite(world.height(10000,-10)));
});
test('capsules continues, angles, murs minces et routes sur des tuiles voisines',()=>{
  const world=create(...fixture());
  assert.ok(world.road(200.4,220));assert.ok(!world.road(200.41,220));
  assert.ok(world.road(198,18));assert.ok(!world.road(198,17));
  assert.ok(world.blocked(196,240,0));assert.ok(world.blocked(893,240,0));
  assert.ok(world.blocked(192,206,5));assert.ok(!world.blocked(192,206,4.99));
  assert.ok(world.swept(30,320,180,320,.1));
  assert.ok(world.swept(180,311,30,311,0));
  assert.ok(world.swept(80,352,110,352,2));assert.ok(!world.swept(80,352,110,352,1.99));
  assert.ok(world.blocked(100.05,323,0));
  const tiles=world.tiles(500,500,500);
  assert.equal(tiles.flatMap(t=>t.buildings).length,4);
  const edges=tiles.flatMap(t=>t.roads);
  assert.equal(edges.length,11);
  for(const e of edges){assert.equal(e.id,3200000001);assert.equal(e.type,5);assert.equal(e.half,2.4);}
});
test('hauteur explicite, mesurée, niveaux et repli, ordinal source stable',()=>{
  const seen=[];
  const world=create(...fixture(),(id,n)=>{seen.push([id,n]);return n===1?10.5:null;});
  world.blocked(198,225,2);assert.equal(seen.length,0);
  const b=world.tiles(500,500,500).flatMap(t=>t.buildings).sort((a,b)=>a.id-b.id);
  assert.ok(Math.abs(b[0].height-12.1)<1e-8);
  assert.equal(b[0].base,30);assert.ok(Math.abs(b[0].top-132.1)<1e-8);
  assert.deepEqual(b.slice(1).map(v=>v.height),[10.5,8,9]);
  assert.deepEqual(seen.sort(),[[3000000002,1],[3000000003,2],[3000000004,3]]);
  assert.deepEqual(b[0].indices,[0,1,2,2,3,0]);
  const args=fixture();args[3]=args[3].slice(0,-1);
  assert.throws(()=>create(...args));
});
test('flux AMP, index compact, 92 repères et cache local borné',()=>{
  const info=require('../../data/v78/rade-region.json');
  function load({file}){
    const data=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'../../data/v78',file)));
    return data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
  }
  const world=create(info,load(info.grid),load(info.roads),load(info.buildings));
  assert.equal(world.stats().decoded,0);
  assert.ok(world.stats().indexBytes<32*1024*1024);
  const ids=new Set();
  for(const a of info.anchors){
    assert.ok(world.inside(a.x,a.z),a.code);
    const [tile]=world.tiles(a.x,a.z,0);
    ids.add(tile.id);
    for(const b of tile.buildings){
      const [x,z]=b.ring[0];
      assert.ok(world.blocked(x,z,.001));
      assert.ok(b.height>0&&b.top>=b.base+b.height);
    }
    for(const {a,b} of tile.roads)assert.ok(world.road((a[0]+b[0])/2,(a[1]+b[1])/2));
  }
  assert.equal(ids.size,92);assert.ok(world.stats().retained<=64);
  const m=info.anchors.find(c=>c.code==='13055');
  world.tiles(m.x,m.z,390);
  const decoded=world.stats().decoded;
  for(let i=0;i<1000;i++){
    world.swept(m.x,m.z,m.x+3,m.z-2,.35);
    world.road(m.x,m.z);
  }
  assert.equal(world.stats().decoded,decoded);
});
