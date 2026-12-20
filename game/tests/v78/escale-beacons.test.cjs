'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../../src/v78/escale-beacons.js'),'utf8');
const [create,place]=Function('"use strict";'+src+';return [createEscaleBeacons,escaleSignalMast];')();
const scene={height:(x,z)=>15+x*.08+z*.01,inside:()=>true,road:x=>Math.abs(x)<=2.4,swept:()=>false};
const head={x:0,z:30,fx:0,fz:1,id:197,half:2.4,phase:'red',active:true,stop:26};
const lights=()=>({heads:[{...head}],stops:[{...head,at:26,z:26}]});
const eye=[0,17,8],player={x:0,z:15};
function fixture(world=scene){
  const handles=new Set(),uploads=[],calls=[],values=[];
  let blend=false,depth=true;
  const allocate=()=>{const o={};handles.add(o);return o;};
  const release=o=>assert(handles.delete(o));
  const gl=new Proxy({
    enable(k){if(k==='BLEND')blend=true;},
    disable(k){if(k==='BLEND')blend=false;},
    depthMask(on){depth=on;},
    bufferData(target,data,usage){
      assert.equal(usage,'STATIC_DRAW');
      assert(data.length%30===0&&data.every(Number.isFinite));
      uploads.push(data);
    },
    uniform1fv(location,array){values.push(Array.from(array));},
    drawArrays(mode,start,count){calls.push([start,count,blend,depth]);}
  },{get(t,k){
    if(k in t)return t[k];
    if(k.startsWith('create'))return allocate;
    if(k.startsWith('delete'))return release;
    return k.toUpperCase()===k?k:()=>{};
  }});
  const renderer=create(gl,{program:allocate},world);
  return {renderer,handles,uploads,calls,values,get state(){return {blend,depth};}};
}
function vertices(buffer,mode){
  const output=[];
  for(let i=0;i<buffer.length;i+=10)if(buffer[i+8]===mode)output.push(buffer.slice(i,i+10));
  return output;
}

test('signal columns avoid carriageways, swept paths, parked cars, props and arms through walls',()=>{
  const first=place(scene,head,[],[],[],[]);
  assert(first.x<-head.half&&first.z===30);
  const people=[{path:[[-2.8,29],[-4.8,31]]}];
  const cars=[{parkX:3,parkZ:30,length:4}];
  const second=place(scene,head,people,[],[],[]);
  assert(second.x>head.half);
  assert.equal(place(scene,head,people,[],cars,[]),null);
  assert.equal(place(scene,head,[],[['tree',-2.9,30]],cars,[]),null);
  assert.equal(place({...scene,swept:()=>true},head,[],[],[],[]),null);
  assert.equal(place({...scene,road:()=>true},head,[],[],[],[]),null);
});

test('one static mesh follows three phases, separates glow, conforms to the slope and frees its resources',()=>{
  const f=fixture(),m=lights(),render=()=>f.renderer.draw([],eye,m,player);
  assert.deepEqual(f.renderer.draw([],eye,null,player),{count:0,triangles:0});
  assert.equal(f.calls.length,0);
  const first=render();
  assert(first.count===1&&first.triangles>50);
  const [data]=f.uploads;
  assert.equal(first.triangles*30,data.length);
  assert.equal(f.calls.length,2);
  assert.deepEqual(f.calls[0],[0,f.calls[0][1],false,true]);
  assert.deepEqual(f.calls[1],[f.calls[0][1],data.length/10-f.calls[0][1],true,false]);
  assert.deepEqual(f.state,{blend:false,depth:true});
  assert(vertices(data,-1).length>0);
  const stripe=vertices(data,3);
  assert(stripe.length>0);
  for(const [x,y,z] of stripe){
    assert(Math.abs(z-26)<.16&&Math.abs(x)<2.4);
    assert(Math.abs(y-scene.height(x,z)-.074)<1e-5);
  }
  assert.equal(vertices(data,1).length,18);
  assert.equal(vertices(data,5).length,18);
  m.heads[0].phase='amber';render();
  m.heads[0].phase='green';render();
  assert.deepEqual(f.values.map(row=>row[0]),[1,2,3]);
  // Camera occlusion suppresses just the mast. The light stays green.
  const mast=place(scene,head,[],[],[],[]);
  f.renderer.draw([],[mast.x,17,28],m,{x:mast.x,z:32});
  assert.equal(f.values.at(-1)[0],-3);
  assert.equal(f.uploads.length,1);
  assert.deepEqual(f.renderer.draw([],[0,17,301],m,player),{count:0,triangles:0});
  assert.equal(f.calls.length,8);
  f.renderer.dispose();f.renderer.dispose();
  assert.equal(f.handles.size,0);
  assert.deepEqual(render(),{count:0,triangles:0});
});

test('a crossroads keeps the lens centred on its node without a pole, with no markings on unrelated streets',()=>{
  const f=fixture({...scene,road:()=>true}),m=lights();
  m.heads[0].active=false;
  m.stops.length=0;
  f.renderer.draw([],eye,m,player);
  const [data]=f.uploads;
  assert.equal(vertices(data,-1).length,0);
  assert(vertices(data,2).length>0);
  assert.equal(vertices(data,3).length,0);
  for(const [x,,z,fx,fz] of vertices(data,1)){
    assert(Math.abs(x)<.22&&Math.abs(z-head.z+.174)<1e-5);
    assert.equal(fx,0);assert.equal(fz,1);
  }
  f.renderer.draw([],eye,lights(),player);
  assert.equal(f.uploads.length,2);
  assert(vertices(f.uploads[1],3).length>0);
  f.renderer.dispose();
});

test('all surveyed heads fit the batch budget with one stripe per controlled approach',()=>{
  const {towns}=require('../../data/v78/escale-streets.json');
  const routes=require('../../data/v78/escale-routes.json');
  const code=fs.readFileSync(path.join(__dirname,'../../src/v78/escale-lights.js'),'utf8');
  const signals=Function('"use strict";'+code+';return createEscaleLights;')();
  // Empty verges force the more expensive cantilever on every head.
  const world={...scene,road:()=>false};
  const f=fixture(world);
  let count=0;
  for(const [town,row] of Object.entries(towns)){
    const plan=signals(world,{...routes[town],...row});
    const {heads,stops}=plan;
    if(!heads.length)continue;
    const {x,z}=heads[0];
    const s=f.renderer.draw([],[x,17,z],plan,{x,z});
    const data=f.uploads.at(-1);
    assert(s.triangles<=2600&&data.byteLength<=312000);
    const lenses=vertices(data,1),edges=vertices(data,4);
    assert.equal(lenses.length,18*heads.length);
    assert.equal(edges.length,12*stops.length);
    for(const v of edges)assert(heads[v[9]].active);
    for(let i=0;i<heads.length;i++){
      const lamp=heads[i];
      const visible=lenses.filter(v=>v[9]===i);
      assert.equal(visible.length,18);
      for(const [px,,pz,fx,fz] of visible){
        assert(Math.hypot(px-lamp.x,pz-lamp.z)<.29);
        assert(Math.abs(fx-lamp.fx)<1e-6&&Math.abs(fz-lamp.fz)<1e-6);
      }
    }
    count+=heads.length;
  }
  assert.equal(count,64);
  f.renderer.dispose();
});
