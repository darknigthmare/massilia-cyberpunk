'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const game=path.join(__dirname,'../..');
const source=fs.readFileSync(path.join(game,'src/v78/escale-render.js'),'utf8');
const specs={streetBike:{width:.78,wheelbase:1.46},coupe:{width:1.86,wheelbase:2.6,wheelRadius:.35,length:4.05},
  patrol:{width:1.88,wheelbase:2.7,wheelRadius:.34,length:4.22},
  taxi:{width:1.84,wheelbase:2.7,wheelRadius:.34,length:4.22}};

// Record the WebGL commands at the interface to the native rig. Compilation
// and actual fragment coverage belong to the assembled browser scenario.
function fixture(buildings=[]){
  const resources=new Set(),handlers={},draws=[],items=[],passes=[];
  let stencil=false,mask,read,dynamic,roofPass=false;
  function allocate(){const p={};resources.add(p);return p;}
  function release(p){assert(resources.delete(p));}
  const gl=new Proxy({
    enable(k){if(k==='STENCIL_TEST')stencil=true;},
    disable(k){if(k==='STENCIL_TEST')stencil=false;},
    stencilMask(value){mask=value;},
    stencilFunc(func,ref,bits){assert.equal(func,'EQUAL');assert.equal(ref,0);read=bits;},
    bindFramebuffer(target,buffer){roofPass=!!buffer;},
    drawArrays(...args){draws.push({stencil,mask,read,args,roofPass});},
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
    tiles:()=>[{id:1,x:60000,z:45000,buildings,roads:[
      {id:2,a:[60110,45130],b:[60124,45130],half:2.4},
      {id:1,a:[60120,45122],b:[60120,45136],half:3.2}
    ]}],blocked:()=>false
  };
  // Test projection looks south, with a square 90 degree field of view.
  const M4={create:()=>new Float32Array(16),lookAt(){},perspective(){},
    mul(v){v.set([-1,0,0,0,0,1,0,0,0,0,1,1,0,0,-.2,0]);}};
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
const player={kind:'foot',x:60120,y:12,z:45130,heading:0,steering:0,rotation:0,time:9,travel:0,speed:0};
const car={kind:'taxi',x:60120.5,y:13.125,z:45140,heading:0,speed:4,rotation:2,steering:.11};
test('voice pin projects metres relative to the eye and rejects points outside the clip volume',()=>{
  const f=fixture();
  const project=(x,y,z)=>f.renderer.draw(player,{voice:{x:player.x+x,y:player.y+1.66+y,z:player.z+z}}).voicePin;
  assert.deepEqual(project(1,.5,2),[.25,.375]);
  assert.deepEqual(project(-1,-.5,2),[.75,.625]);
  for(const p of [[0,0,-1],[0,0,.03],[0,3,2],[4,0,1]])assert.equal(project(...p),null);
  assert.equal(f.renderer.draw(player,{}).voicePin,null);
  f.renderer.dispose();
});
test('local lighting reuses the visible roof triangles and refreshes on a grid crossing or restoration',()=>{
  const f=fixture([{id:29,base:12,top:17,indices:[0,1,2,2,3,0],
    ring:[[60114,45141],[60114,45146],[60119,45146],[60119,45141]]}]);
  const roofs=()=>f.draws.filter(d=>d.roofPass);
  const first=f.renderer.draw(player,{});
  const same=f.renderer.draw({...player,z:player.z+1},{});
  assert.equal(roofs().length,1);
  const pass=roofs()[0];
  assert.equal(pass.args[2],6);
  assert.equal(pass.stencil,false);
  assert.equal(first.triangles-same.triangles,2);
  assert.equal(first.cachedBytes,same.cachedBytes);
  f.renderer.draw({...player,z:player.z+18},{});
  assert.equal(roofs().length,2);
  f.handlers.webglcontextlost({preventDefault(){}});
  assert.equal(f.resources.size,0);
  f.handlers.webglcontextrestored();
  f.renderer.draw({...player,z:player.z+18},{});
  assert.equal(roofs().length,3);
  f.renderer.dispose();
  assert.equal(f.resources.size,0);
});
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
    assert.equal(f.items.pop()[0].motion.alert,!!control);
  }
  f.renderer.dispose();assert.equal(f.resources.size,0);
});

test('coupe load transfer and lights follow the driver, without advancing during a redraw',()=>{
  const f=fixture(),driver={...player,kind:'coupe',speed:7,steering:.2,time:.1};
  function draw(view){
    f.renderer.draw(driver,view);
    return f.items.pop()[0].motion;
  }
  const first=draw({});
  assert.equal(first.pitch,0);assert.equal(first.roll,0);
  assert.equal(first.turn,1);assert.equal(first.occupied,true);
  driver.speed=5.8;driver.time=.2;
  const stopping=draw({braking:true});
  assert(stopping.brake&&stopping.roll>0&&stopping.pitch>0);
  assert(f.dynamic.some((x,i)=>i%8===3&&x===11));
  assert.deepEqual(draw({braking:true}),stopping);
  driver.speed=-2;driver.time=.6;
  const reversing=draw({});
  assert(reversing.reverse&&!reversing.brake);
  assert.equal(reversing.roll,0);assert.equal(reversing.pitch,0);
  assert.equal(reversing.turn,0);
  assert(!f.dynamic.some((x,i)=>i%8===3&&x===11));
  assert(f.dynamic.some((x,i)=>i%8===3&&x===12));
  driver.time=.7;driver.speed=-1;
  const still=draw({still:true});
  assert(still.reverse&&still.turn===1&&!still.pitch&&!still.roll);
  f.renderer.dispose();
});

test('parked seats stay vacant and distant cars drop their near fittings',()=>{
  const f=fixture(),parked=Object.freeze({...car,parked:true,speed:0});
  f.renderer.draw(player,{cars:[parked,{...car,z:player.z+43},car]});
  const [a,b,c]=f.items.pop().map(i=>i.motion);
  assert(!a.occupied&&!a.far);
  assert(b.occupied&&b.far);
  assert(c.occupied&&!c.far);
  f.renderer.dispose();
});
