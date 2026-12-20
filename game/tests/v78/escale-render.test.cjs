'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const game=path.join(__dirname,'../..');
const source=fs.readFileSync(path.join(game,'src/v78/escale-render.js'),'utf8');
const specs={streetBike:{width:.78,wheelbase:1.46},coupe:{width:1.86,wheelbase:2.6},
  patrol:{width:1.88,wheelbase:2.7,wheelRadius:.34,length:4.22},
  taxi:{width:1.84,wheelbase:2.7,wheelRadius:.34,length:4.22}};

// Record the WebGL commands at the interface to the native rig. Compilation
// and actual fragment coverage belong to the assembled browser scenario.
function fixture(){
  const resources=new Set(),handlers={},draws=[],items=[],passes=[];
  let stencil=false,mask,read,dynamic;
  function allocate(){const p={};resources.add(p);return p;}
  function release(p){assert(resources.delete(p));}
  const gl=new Proxy({
    enable(k){if(k==='STENCIL_TEST')stencil=true;},
    disable(k){if(k==='STENCIL_TEST')stencil=false;},
    stencilMask(value){mask=value;},
    stencilFunc(func,ref,bits){assert.equal(func,'EQUAL');assert.equal(ref,0);read=bits;},
    drawArrays(...args){draws.push({stencil,mask,read,args});},
    bufferData(target,data,usage){
      assert.ok(data.every(Number.isFinite));
      if(usage==='DYNAMIC_DRAW')dynamic=data;
    },
    isContextLost:()=>false
  },{get(t,k){
    if(k in t)return t[k];
    if(k.startsWith('create'))return allocate;
    if(k.startsWith('delete'))return release;
    return k===k.toUpperCase()?k:()=>{};
  }});
  const rig={
    program:allocate,dispose(){},stats:()=>({triangles:42}),
    draw(gl,vp,eye,instances){items.push(instances);assert(!stencil);}
  };
  const canvas={
    clientWidth:960,clientHeight:540,
    getContext(type,options){assert.equal(options.stencil,true);return gl;},
    addEventListener(name,fn){handlers[name]=fn;},
    removeEventListener(name,fn){assert.equal(fn,handlers[name]);delete handlers[name];}
  };
  const world={
    height:(x,z)=>12+(x-60120)*.05+(z-45130)*.11,
    tiles:()=>[{id:1,x:60000,z:45000,buildings:[],roads:[
      {id:2,a:[60110,45130],b:[60124,45130],half:2.4},
      {id:1,a:[60120,45122],b:[60120,45136],half:3.2}
    ]}],blocked:()=>false
  };
  const M4={create:()=>new Float32Array(16),lookAt(){},mul(){},perspective(){}};
  const pass=key=>(g,model,terrain)=>{
    assert.equal(g,gl);assert.equal(model,rig);assert.equal(terrain,world);
    const token=allocate();
    return {draw(vp,eye,values=[]){
      passes.push(key);assert(!stencil);
      const count=key==='relay'?Number(!!values.survey):values.length;
      return {count,triangles:count*2};
    },dispose(){release(token);}};
  };
  const create=Function('M4','VEHICLE_SPECS','createEscalePeople','createEscaleScenery','createEscaleBeacons','createEscaleRelay',
    source+'\nreturn createEscaleRender;')(M4,specs,pass('walk'),pass('props'),pass('lights'),pass('relay'));
  return {renderer:create(canvas,world,rig),resources,handlers,items,passes,draws,
    get dynamic(){return dynamic;}};
}
const player={kind:'foot',x:60120,y:12,z:45130,heading:0,steering:0,rotation:0,time:9,speed:0};
const car={kind:'taxi',x:60120.5,y:13.125,z:45140,heading:0,speed:4,rotation:2,steering:.11};
test('Escale carries local traffic, objects and pedestrians in all three views',()=>{
  const f=fixture();
  const view={people:[{},{}],objects:[{}],cars:[car,{...car,z:45000},{...car,z:45340}]};
  for(const kind of ['foot','coupe','streetBike']){
    const s=f.renderer.draw({...player,kind},view);
    assert.deepEqual([s.traffic,s.props,s.pedestrians],[1,1,2]);
    assert.deepEqual(f.passes.splice(0),['props','lights','walk','relay']);
    const [ambient,mount]=f.items.pop();
    assert.equal(!!mount,kind!=='foot');
    assert.equal(ambient.v.kind,'taxi');assert.equal(ambient.ridden,false);
    assert.deepEqual([ambient.v.x,ambient.v.z],[.5,10]);
    assert(Math.abs(ambient.ground.height-1.159)<1e-8);
    assert(ambient.ground.forward[1]>.10);
    assert.equal(ambient.preview.rotation,2);assert.equal(ambient.v.steering,.11);
  }
  assert.equal(f.renderer.draw(player,{...view,cars:Array(7).fill(car)}).traffic,3);
  assert.deepEqual(f.draws.filter(d=>d.stencil).map(d=>[d.mask,d.read]),Array(4).fill([[1,1],[2,3]]).flat());
  f.handlers.webglcontextlost({preventDefault(){}});
  assert.equal(f.resources.size,0);
  f.handlers.webglcontextrestored();
  assert.equal(f.renderer.draw(player,view).traffic,1);
  f.renderer.dispose();f.renderer.dispose();
  assert.equal(f.resources.size,0);assert.deepEqual(f.handlers,{});
});
test('brake strip and rear spill only light up during braking',()=>{
  const f=fixture();
  for(const braking of [false,true,false]){
    f.renderer.draw(player,{cars:[{...car,braking}]});
    const lamps=f.dynamic.filter((_,i)=>i%8===3);
    assert.equal(lamps.includes(11),braking);
    assert(lamps.includes(12));
    const spill=f.dynamic.filter((_,i)=>i%8===6&&f.dynamic[i-3]===12);
    assert.equal(spill.includes(1),braking);
  }
  f.renderer.dispose();
});

test('signal and ground passes use the current patrol, contacts and street furniture',()=>{
  const f=fixture(),unit={...car,...specs.patrol,kind:'patrol'};
  const view={people:[{x:60120,z:45134}],cars:[unit],lights:[{}]};
  for(const control of [null,unit,null]){
    const s=f.renderer.draw(player,{...view,control});
    assert.equal(s.signals,1);
    const marks=f.dynamic.filter((_,i)=>i%8===3);
    assert(marks.includes(13));
    assert.equal(marks.includes(14),!!control);
  }
  f.renderer.dispose();assert.equal(f.resources.size,0);
});
