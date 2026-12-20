'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const source=name=>fs.readFileSync(path.join(__dirname,'../../src/v78/'+name+'.js'),'utf8');
const create=Function('"use strict";\n'+source('cigale-mesh')+source('escale-people')+
  '\nreturn createEscalePeople;')();
const vp=Float32Array.from({length:16},(_,i)=>Number(i%5===0));
const eye=[52742,51,53988];
const actor=Object.freeze({x:eye[0],y:50,z:eye[2]+2,id:'ped-1',heading:0,role:'sender',
  speed:0,travel:0,seed:0,gesture:0,parcel:true});

// WebGL recorder. No shader emulation. Check rig inputs, draw slices,
// allocation bounds and lifetimes independently from the browser exercise.
function fixture(world){
  const handles=new Set(),draws=[],buffers=[];
  const alloc=()=>{const h={};handles.add(h);return h;};
  const release=h=>assert.equal(handles.delete(h),true);
  let frame,palette,expression,vao,buffer;
  const rig={program:alloc};
  const gl={ARRAY_BUFFER:1,STATIC_DRAW:2,FLOAT:3,DEPTH_TEST:4,CULL_FACE:5,BLEND:6,TRIANGLES:7,
    enabled:new Set(),isContextLost:()=>false,getUniformLocation:(_,id)=>id,
    useProgram:p=>assert(handles.has(p)),depthMask:yes=>assert.equal(yes,true),
    enable:k=>gl.enabled.add(k),disable:k=>gl.enabled.delete(k),
    createVertexArray:alloc,createBuffer:alloc,deleteBuffer:release,deleteVertexArray:release,deleteProgram:release,
    bindBuffer:(target,b)=>{buffer=b;},bindVertexArray:arr=>{vao=arr;},
    bufferData(target,data,usage){
      assert.equal(target,1);assert.equal(usage,2);assert(handles.has(buffer));
      assert(data.every(Number.isFinite));
      assert.equal(data.length%48,0);
      for(let i=0;i<data.length;i+=16){
        assert(Number.isInteger(data[i+3])&&data[i+3]>=0&&data[i+3]<12);
        assert(Number.isInteger(data[i+7])&&data[i+7]>=0&&data[i+7]<5);
      }
      buffers.push(data);buffer.data=data;
    },
    enableVertexAttribArray(){},
    vertexAttribPointer(i,n,t,normal,stride,offset){
      assert.deepEqual([n,t,normal,stride,offset],[4,3,false,64,i*16]);vao.buffer=buffer;
    },
    uniformMatrix4fv(name,transpose,values){
      assert.equal(transpose,false);
      if(name==='vp'){assert.equal(values,vp);return;}
      assert.equal(name,'joint[0]');assert.equal(values.length,12*16);assert(values.every(Number.isFinite));
      frame=Array.from(values);
    },
    uniform3fv(name,values){
      assert.equal(name,'palette[0]');assert.equal(values.length,15);assert(values.every(Number.isFinite));
      palette=Array.from(values);
    },
    uniform4fv(name,values){
      assert.equal(name,'expression');assert.equal(values.length,4);assert(values.every(Number.isFinite));
      expression=Array.from(values);
    },
    drawArrays(mode,start,count){
      assert.equal(mode,gl.TRIANGLES);assert(gl.enabled.has(gl.DEPTH_TEST));assert(!gl.enabled.has(gl.BLEND));
      assert(start>=0&&count>0&&count%3===0&&(start+count)*16<=vao.buffer.data.length);
      draws.push({frame,palette,expression,start,count});
    }};
  const renderer=create(gl,rig,world);
  const draw=(people,time=0,still=false)=>{
    draws.length=0;
    const stats=renderer.draw(vp,eye,people,time,still);
    assert.equal(stats.triangles,draws.reduce((sum,d)=>sum+d.count/3,0));
    return stats;
  };
  return {draw,gl,renderer,handles,draws,buffers};
}
const origin=(bones,index)=>bones.slice(index*16+12,index*16+15);

test('actor-relative skinning, semantic outfits, hair, parcel and scanner',()=>{
  const {draw,draws,renderer,handles}=fixture();
  const stats=draw([actor]);
  assert.equal(stats.count,1);assert.equal(draws.length,4);
  const [chest,hair,jacket,parcel]=draws;
  assert.equal(origin(chest.frame,0)[0],0);
  assert.equal(origin(chest.frame,0)[2],2);
  assert(origin(chest.frame,1)[1]>0);
  draw([{...actor,parcel:false,role:'receiver',seed:8192}]);
  assert.notDeepEqual(draws[0].palette,chest.palette);
  assert.notEqual(draws[1].start,hair.start);
  assert.notEqual(draws[3].start,parcel.start);
  draw([{...actor,parcel:false,role:'walker'}]);
  assert.equal(draws.length,3);
  assert.notEqual(draws[2].start,jacket.start);
  const satchel=draws[2].start;
  draw([{...actor,parcel:false,role:'walker',seed:8}]);
  assert.notEqual(draws[2].start,satchel);
  draw([{...actor,gesture:1}]);
  assert.notDeepEqual(origin(draws[0].frame,5),origin(chest.frame,5));
  assert.notDeepEqual(origin(draws[0].frame,3),origin(chest.frame,3));
  renderer.dispose();renderer.dispose();assert.equal(handles.size,0);
  assert.equal(draw([actor]).count,0);
});

test('walking follows travelled metres, with planted soles and a lifted swing leg',()=>{
  const ground={height:(_x,z)=>50+.09*(z-actor.z),road:()=>false};
  const {draw,draws}=fixture(ground);
  function feet(travel,heading=0){
    draw([{...actor,speed:1.28,travel,heading}],0,true);
    const frame=draws[0].frame;
    return [origin(frame,8),origin(frame,11)];
  }
  const [a,b]=feet(.32*.94);
  assert(Math.abs(a[1]-(-1+.014+.091*.94))<.001);
  assert(b[1]-a[1]>.10);
  const [c,d]=feet(.96*.94);
  assert.deepEqual([a[1],b[1]],[d[1],c[1]]);
  const [e,f]=feet(0);
  assert(e[2]>f[2]&&e[1]>f[1]);
  const [g,h]=feet(0,Math.PI*.5);
  assert(g[0]>h[0]);
  draw([actor],0,true);const idle=draws[0].frame;
  draw([actor],42,true);assert.deepEqual(draws[0].frame,idle);
});

test('crowd has fixed mesh and draw budgets, distance culling and cleanup',()=>{
  const {draw,gl,renderer,buffers,handles}=fixture();
  assert.equal(draw([{...actor,z:actor.z+100}]).count,0);
  const list=Array.from({length:50},(_,seed)=>({...actor,z:actor.z+seed,seed:seed*8193}));
  const full=draw(list);
  assert.equal(full.count,14);
  assert.equal(buffers.length,2);
  const bytes=buffers.reduce((sum,b)=>sum+b.byteLength,0);
  assert(bytes<2*1024*1024);
  assert(full.triangles<60000);
  assert.deepEqual(full,draw([...list].reverse()));
  assert.equal(buffers.length,2);
  gl.isContextLost=()=>true;
  assert.equal(draw(list).triangles,0);
  renderer.dispose();assert.equal(handles.size,0);
});

test('radio speech animates the open hand, head and terminal without changing walker state',()=>{
  const {draw,draws,renderer,buffers}=fixture();
  const person=Object.freeze({...actor,role:'walker',parcel:false,gesture:1,speaking:true});
  draw([person],.12);
  assert.equal(draws.length,4);
  const a=draws[0],screen=draws[3];
  assert(screen.start>draws[2].start);
  draw([person],.33);
  const b=draws[0];
  assert.notEqual(a.expression[2],b.expression[2]);
  assert(a.expression[2]>0&&a.expression[2]<=1);
  const bone=(view,i)=>view.frame.slice(16*i,16*i+16);
  for(const i of [1,3,5])assert.notDeepEqual(bone(a,i),bone(b,i));
  for(const i of [8,11])assert.deepEqual(bone(a,i),bone(b,i));
  // The recorder sits upright at chest height in front of the speaker.
  const mesh=buffers[0],arm=bone(a,3),ys=[],zs=[];
  for(let i=screen.start;i<screen.start+screen.count;i++){
    const [x,y,z,j]=mesh.subarray(i*16,i*16+4);
    assert.equal(j,3);
    ys.push(arm[1]*x+arm[5]*y+arm[9]*z+arm[13]);
    zs.push(arm[2]*x+arm[6]*y+arm[10]*z+arm[14]);
  }
  assert(Math.max(...ys)-Math.min(...ys)>.15);
  assert(Math.min(...ys)>origin(a.frame,0)[1]&&Math.max(...ys)<origin(a.frame,1)[1]);
  assert(Math.min(...zs)>origin(a.frame,0)[2]+.18);
  draw([person],.12);assert.deepEqual(a,draws[0]);
  draw([person],.12,true);const calm=draws[0];
  draw([person],1.22,true);assert.deepEqual(draws[0],calm);
  assert.deepEqual(calm.expression.slice(0,3),[0,0,0]);
  draw([{...person,speaking:false}],1.55);
  assert.equal(draws.length,3);assert.equal(draws[0].expression[2],0);
  assert.equal(draws[0].expression[0],1);
  renderer.dispose();
});

test('six hair meshes and four civilian layers share the same static buffers at both distances',()=>{
  const {draw,draws,buffers,renderer}=fixture();
  const civilian={...actor,parcel:false,role:'walker'};
  for(const z of [actor.z,actor.z+30]){
    const styles=new Set(),layers=new Set();
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      draw([{...civilian,z,seed:(i<<13)|(j<<3)}]);
      assert.equal(draws.length,3);
      styles.add(draws[1].start);layers.add(draws[2].start);
      assert.equal(draws[0].expression[2],0);
    }
    assert.equal(styles.size,6);assert.equal(layers.size,4);
  }
  assert.equal(buffers.length,2);
  renderer.dispose();
});
