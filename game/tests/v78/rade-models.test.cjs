'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');

const game=join(__dirname,'../..');
const read=name=>readFileSync(join(game,'src/v78',name+'.js'),'utf8');

// Read just the original catalogues. No browser, simulation, storage or
// generated v78 HTML is needed for these mesh tests.
function catalogues(){
  const text=readFileSync(join(game,'SOMA_MASSILIA_URBAIN_v0_77.html'),'utf8');
  function between(start,end){
    const from=text.indexOf(start),to=text.indexOf(end,from+start.length);
    assert.ok(from>=0&&to>from,start);
    return text.slice(from+start.length,to);
  }
  const specs=vm.runInNewContext('('+between('const VEHICLE_SPECS=','};')+'})');
  const props=Array.from(between('const WEAPONS=[','].map(w=>').matchAll(/\bid:'([a-z]+)'/g),m=>m[1]);
  const road=[],marine=[],moto=[];
  for(const [kind,s] of Object.entries(specs)){
    Object.freeze(s);
    if(!s.wheelRadius)marine.push(kind);
    else if(kind==='trike'||s.motorcycle){
      if(kind!=='streetBike')moto.push(kind); // The Cigale has its own rig and tests.
    }else road.push(kind);
  }
  assert.deepEqual([road.length,marine.length,moto.length,props.length,new Set(props).size],[20,8,5,14,14]);
  return {specs,road,marine,moto,props};
}
const {specs,road,marine,moto,props}=catalogues();

function load(name){
  const api=vm.createContext({});
  const shared=name==='moto'?['cigale-bike','cigale-wheels']:[];
  vm.runInContext(['cigale-mesh',...shared,'rade-'+name].map(read).join('\n'),api);
  return api;
}

// Compare the fixed portion only. Quantised positions are normalised by axis,
// so changing a livery, reordering the triangles or scaling one stock mesh
// to the dimensions of another entry does not count as a different shape.
function shape(data){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<data.length;i+=16){
    if(data[i+3])continue;
    for(let k=0;k<3;k++){
      lo[k]=Math.min(lo[k],data[i+k]);hi[k]=Math.max(hi[k],data[i+k]);
    }
  }
  const scale=hi.map((n,k)=>63/(n-lo[k])),cells=new Set();
  for(let i=0;i<data.length;i+=16){
    if(data[i+3])continue;
    const x=Math.round((data[i]-lo[0])*scale[0]);
    const y=Math.round((data[i+1]-lo[1])*scale[1]);
    const z=Math.round((data[i+2]-lo[2])*scale[2]);
    cells.add((x<<12)|(y<<6)|z);
  }
  return Array.from(cells).sort((a,b)=>a-b).join(',');
}

function inspect(mesh,id,seen,minTris,maxTris){
  const data=mesh.finish(),triangles=data.length/48;
  assert.equal(mesh.vertices*16,data.length,id);
  assert.ok(triangles>=minTris&&triangles<=maxTris,id+' triangles '+triangles);
  assert.ok(data.every(Number.isFinite),id+' non-finite vertex data');
  const counts=Array(mesh.names.length).fill(0),textures=new Set();
  let bad=0,paint=0,windows=0,lit=0,zeroArea=0;
  let xmax=0,zmax=0,low=Infinity,high=-Infinity;
  for(let i=0;i<data.length;i+=48){
    const group=data[i+3],type=data[i+7];
    counts[group]++;
    textures.add(type);
    const ax=data[i+16]-data[i],ay=data[i+17]-data[i+1],az=data[i+18]-data[i+2];
    const bx=data[i+32]-data[i],by=data[i+33]-data[i+1],bz=data[i+34]-data[i+2];
    if(ay*bz===az*by&&az*bx===ax*bz&&ax*by===ay*bx)zeroArea++;
    for(let j=i;j<i+48;j+=16){
      xmax=Math.max(xmax,Math.abs(data[j]));zmax=Math.max(zmax,Math.abs(data[j+2]));
      low=Math.min(low,data[j+1]);high=Math.max(high,data[j+1]);
      const len=data[j+4]**2+data[j+5]**2+data[j+6]**2;
      if(Math.abs(len-1)>1e-5||data[j+3]!==group||data[j+7]!==type)bad++;
      if(data[j+15]===1)paint++;
      if(data[j+14]>0)lit++;
      if(type===8&&Math.abs(data[j+11]-.28)<1e-6)windows++;
    }
  }
  assert.equal(bad,0,id+' invalid normals or mixed triangle attributes');
  assert.equal(zeroArea,0,id+' triangles collapsed in Float32');
  assert.deepEqual(counts,[...mesh.counts],id+' rigid groups');
  assert.ok(counts[0]>0&&lit>0&&textures.size>=4,id+' missing body, lights or materials');
  const key=shape(data);
  assert.ok(!seen.has(key),id+' repeats the body of '+seen.get(key));
  seen.set(key,id);
  return {data,counts,xmax,zmax,low,high,paint,windows};
}

function inside(d,s,id){
  if(!moto.includes(id))assert.ok(d.paint>0,id+' missing replaceable paint');
  assert.ok(d.xmax<=s.width/2+1e-5,id+' half width '+d.xmax);
  // The frozen off-road spec is 2.34 m long with a 1.56 m wheelbase
  // and 0.40 m tyres. Only those two tyres can use the full 2.36 m.
  if(id==='offroadBike'){
    for(let i=0;i<d.data.length;i+=16){
      if(d.data[i+3]<2&&Math.abs(d.data[i+2])>s.length/2+1e-5)assert.fail(id+' body length');
    }
    assert.ok(d.zmax<=s.wheelbase/2+s.wheelRadius+1e-5,id+' half length '+d.zmax);
  }else assert.ok(d.zmax<=s.length/2+1e-5,id+' half length '+d.zmax);
}
function wheels(d,s,id,car){
  inside(d,s,id);
  assert.ok(d.low>=-1e-6&&d.high>.7&&d.high<4,id+' vertical bounds');
  assert.ok(d.counts.slice(4).every(n=>!n),id+' unexpected rig');
  const r=s.wheelRadius;
  for(const group of [2,3]){
    const z=(group===2?1:-1)*s.wheelbase/2;
    const contacts=new Set(),dual=car||(id==='trike'&&group===3);
    const tolerance=id==='offroadBike'?.001:1e-5; // corners of the square tread blocks
    let maxR=0,top=0;
    for(let i=0;i<d.data.length;i+=16){
      if(d.data[i+3]!==group)continue;
      const x=d.data[i],y=d.data[i+1];
      maxR=Math.max(maxR,Math.hypot(y-r,d.data[i+2]-z));
      if(d.data[i+7]===6){
        top=Math.max(top,y);
        if(Math.abs(y)<1e-5){
          if(dual&&Math.abs(x)<.1)assert.fail(id+' axle contact on the centreline');
          contacts.add(dual?Math.sign(x):0);
        }
      }
    }
    const label=id+' axle '+group;
    assert.ok(Math.abs(maxR-r)<tolerance,label+' radius '+maxR);
    assert.ok(Math.abs(top-2*r)<1e-5,label+' tyre crown '+top);
    assert.deepEqual(contacts,new Set(dual?[-1,1]:[0]),label+' ground contacts');
  }
}

test('20 road bodies have distinct shapes, translucent glazing and four grounded tyres',()=>{
  const api=load('road'),seen=new Map();
  for(const id of road){
    const mesh=api.makeCigaleMesh();
    api.buildRadeRoad(mesh,id,specs[id]);
    const d=inspect(mesh,id,seen,6000,23000);
    assert.ok(d.windows>=12&&d.counts[1]===0,id+' glass or chassis');
    wheels(d,specs[id],id,true);
  }
});

test('air and sea craft stay inside their footprints throughout a complete rotor turn',()=>{
  const api=load('marine'),seen=new Map();
  for(const id of marine){
    const mesh=api.makeCigaleMesh(),s=specs[id];
    const turns=api.buildRadeMarine(mesh,id,s);
    const d=inspect(mesh,id,seen,6000,19000);
    inside(d,s,id);
    const pivots=new Map();
    for(const t of turns){
      assert.ok(t.node>0&&d.counts[t.node]>0&&!pivots.has(t.node),id+' pivot '+t.node);
      assert.ok(t.center.length===3&&t.center.every(Number.isFinite),id+' pivot center');
      assert.ok(['y','z'].includes(t.axis)&&Number.isFinite(t.rate)&&t.rate!==0,id+' rotor motion');
      pivots.set(t.node,t);
    }
    assert.ok(pivots.size>0,id+' missing rotor');
    let failures=0;
    for(let i=0;i<d.data.length;i+=16){
      if(!d.data[i+3])continue;
      const t=pivots.get(d.data[i+3]);
      if(!t){failures++;continue;}
      // For a full circle, the projected extrema are the centre ± radius.
      const k=t.axis==='y'?2:1;
      const r=Math.hypot(d.data[i]-t.center[0],d.data[i+k]-t.center[k]);
      if(Math.abs(t.center[0])+r>s.width/2+1e-5||
          (k===2?Math.abs(t.center[2])+r>s.length/2+1e-5:t.center[1]-r<-.1))failures++;
    }
    assert.equal(failures,0,id+' vertices leaving the swept bounds');
    assert.ok(d.low>=-.1&&d.high<s.length,id+' vertical bounds');
  }
});

test('14 workshop props have distinct geometry and a separate animated cassette where present',()=>{
  const api=load('arsenal'),seen=new Map();
  for(const id of props){
    const mesh=api.makeCigaleMesh();
    api.buildRadeArsenal(mesh,id);
    const d=inspect(mesh,id,seen,2500,16000);
    assert.equal(d.counts[1]>0,id!=='blade',id+' cassette');
    assert.ok(d.counts.slice(2).every(n=>!n),id+' unexpected rig');
    assert.ok(d.xmax<.14&&d.zmax<.91&&d.zmax>.18&&d.low>-.3&&d.high<.26,id+' metre bounds');
  }
});

test('the trike and four motorcycles match the catalogue axles and rolling radii',()=>{
  const api=load('moto'),seen=new Map();
  for(const id of moto){
    const mesh=api.makeCigaleMesh();
    api.buildRadeMoto(mesh,id,specs[id]);
    const d=inspect(mesh,id,seen,30000,50000);
    assert.ok(d.counts[1]>0,id+' steering head');
    wheels(d,specs[id],id,false);
  }
});

function loadRig(){
  const html=readFileSync(join(game,'SOMA_MASSILIA_URBAIN_v0_77.html'),'utf8');
  const shared=html.slice(html.indexOf('const M4={'),html.indexOf('class Geo{'));
  const api=vm.createContext({VEHICLE_SPECS:specs,performance});
  vm.runInContext([shared,...['cigale-mesh','cigale-pose','rade-road','rade-marine','rade-arsenal','rade-models','cigale-render'].map(read)].join('\n'),api);
  return {...api,pose:api.makeCigalePose()};
}

test('road draw ranges isolate glass and the two hubs remain fixed through a turn',()=>{
  const rig=loadRig(),model=rig.makeRadeModel('coupe',false);
  assert(model.opaque>0&&model.opaque<model.count&&model.opaque%3===0);
  for(let i=0;i<model.count;i++){
    const isGlass=model.data[i*16+7]===8&&model.data[i*16+11]<1;
    if(isGlass!==(i>=model.opaque))assert.fail('Incorrect opacity range at '+i);
  }
  const v={kind:'coupe',x:0,z:0,heading:0,steering:.3,speed:5};
  rig.pose.advance(v,.1,0,.5);
  assert(Math.abs(rig.pose.snapshot(v).rotation-.5/model.spec.wheelRadius)<1e-6);
  const {matrices}=rig.radeJoints(rig.pose,model,{v},false);
  assert(matrices.every(Number.isFinite));
  for(const [side,node] of [[-1,2],[1,4]]){
    const p=[side*model.axle,model.spec.wheelRadius,model.spec.wheelbase*.5],m=matrices.slice(16*node);
    for(let i=0;i<3;i++)
      assert(Math.abs(m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]-p[i])<1e-5);
  }
});

test('road suspension acts on the body while both front hubs steer around one turn centre',()=>{
  const rig=loadRig(),model=rig.makeRadeModel('coupe',false);
  const v={kind:'coupe',x:0,z:0,heading:0,steering:.31,speed:7};
  const motion={pitch:.012,roll:.018};
  const draw=(m,still)=>rig.radeJoints(rig.pose,model,{v,motion:m},still).matrices;
  const neutral=draw(null,false),loaded=draw(motion,false);
  assert(loaded[9]<0&&loaded[1]>0);
  assert.deepEqual(loaded.subarray(32),neutral.subarray(32));
  assert.deepEqual(draw(motion,true),neutral);
  const radius=model.spec.wheelbase/Math.tan(v.steering);
  for(const [side,node] of [[-1,2],[1,4]]){
    const m=loaded.subarray(node*16);
    assert(Math.abs(side*model.axle+model.spec.wheelbase*m[0]/m[8]-radius)<.00001);
  }
});

test('six Escale car bodies keep a contiguous opaque cabin and distance range',()=>{
  const rig=loadRig();
  for(const kind of ['micro','hatch','coupe','patrol','taxi','sedan']){
    const m=rig.makeRadeModel(kind,false);
    assert(m.stats.bytes<2*1024*1024&&m.stats.triangles<=10300,kind+' mesh budget');
    assert(0<m.cabin&&m.cabin<m.near&&m.near<m.opaque,kind);
    assert.equal((m.cabin%3)+(m.near%3),0);
    const tags=new Set();
    for(let i=0;i<m.count;i++){
      const offset=16*i;
      if(i<m.cabin)assert.equal(m.data[offset+3],0);
      if(i>=m.near)tags.add(m.data[offset+15]);
    }
    for(const circuit of [-1,-2,-3])assert(tags.has(circuit),kind+' missing light circuit');
    for(const circuit of [-4,-5]){
      assert.equal(tags.has(circuit),kind==='patrol');
      if(kind!=='patrol')continue;
      const positions=new Set();
      for(let i=0;i<m.count;i++){
        const k=16*i;
        if(m.data[k+15]!==circuit)continue;
        assert(i>=m.near&&i<m.opaque,'response light must survive distance culling');
        assert.equal(Math.sign(m.data[k]),circuit===-4?1:-1);
        positions.add(m.data[k+1]>1.56?'roof':m.data[k+2]>0?'front':'rear');
      }
      assert.deepEqual(positions,new Set(['roof','front','rear']));
    }
  }
});

test('patrol lights alternate on simulation time and reset for every shared material draw',()=>{
  const rig=loadRig().makeCigaleRender(),sent=[];
  // Capture the exact values crossing the GL boundary. Both opaque and
  // glazed passes must see the same instant, even for successive vehicles.
  const gl=new Proxy({
    isContextLost:()=>false,getShaderParameter:()=>true,getProgramParameter:()=>true,
    getUniformLocation:(p,name)=>name,uniform4f:(name,x,y,blue,red)=>{
      if(name==='uBody')sent.push([blue,red]);
    }
  },{get(t,key){return key in t?t[key]:()=>({});}});
  const car=(kind,time,alert)=>({v:{kind,x:0,z:0},preview:{time,rotation:0,wind:0,spring:0},
    motion:alert===undefined?undefined:{alert,occupied:true,pitch:0,roll:0}});
  function draw(items,still=false){
    rig.draw(gl,new Float32Array(16),[0,2,4],items,{fog:0,fogColor:[0,0,0]},18,still);
    const body=sent.splice(0,items.length);
    assert.deepEqual(sent.splice(0),body);
    return body;
  }
  const wave=car('patrol',0,true);
  const first=draw([wave,car('patrol',0,false),car('taxi',0,true),car('patrol',0)]);
  assert.deepEqual(first,[[1,0],[0,0],[0,0],[0,0]]);
  assert.deepEqual(draw([wave]),[first[0]]);
  const [[blue,red]]=draw([car('patrol',.5,true)]);
  assert(blue<.001&&red>.999);
  assert.deepEqual(draw([wave,car('patrol',.5,true)],true),[[.5,.5],[.5,.5]]);
  assert.deepEqual(draw([car('patrol',1,false)]),[[0,0]]);
  rig.dispose(gl);
});

test('the airborne transform banks, animates rotors and respects reduced motion',()=>{
  const rig=loadRig(),v={kind:'airTaxi',x:2,y:15,z:12,heading:0,bank:.3};
  const m=rig.makeRadeModel(v.kind,false);
  const before=rig.radeJoints(rig.pose,m,{v},false).matrices;
  rig.pose.advance(v,.1,0,.8);
  const after=rig.radeJoints(rig.pose,m,{v},false).matrices;
  assert.equal(after[13],v.y);
  assert(Math.abs(after[1]-Math.sin(v.bank))<1e-5);
  assert.notDeepEqual(before,after);
  assert.deepEqual(before,rig.radeJoints(rig.pose,m,{v},true).matrices);
});

test('the active hand and reload affect only the first-person weapon',()=>{
  const rig=loadRig(),m=rig.makeRadeModel('pistol',true);
  assert.equal(m.body,m.stats.triangles*3);
  assert(m.count>m.body);
  const v={kind:'pistol',x:0,z:0},held={angle:[0,0,0],position:[-.17,-.16,.46],reload:1};
  const draw=h=>rig.radeJoints(rig.pose,m,{v,held:h},false).matrices;
  const display=draw(null),hand=draw(held),left=draw({...held,left:true,flash:true});
  assert.equal(display[12],0);
  assert(hand[12]<0&&left[12]===-hand[12]);
  assert(Math.abs(hand[29]-hand[13]+.16)<1e-5);
  assert.equal(hand[32],0);
  assert.equal(left[32],-1);
  assert(left.every(Number.isFinite));
  assert.deepEqual(draw(null),display);
});
