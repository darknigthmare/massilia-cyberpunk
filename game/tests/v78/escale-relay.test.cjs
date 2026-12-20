'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../../src/v78/escale-relay.js'),'utf8');
const hidden={count:0,triangles:0};

function fixture(){
  const handles=new Set(),meshes=[],labels=[],draws=[],uniforms={},rays=[];
  const flags={blend:false,depthTest:false,write:true};
  const allocate=()=>{const handle={};handles.add(handle);return handle;};
  const release=handle=>assert(handles.delete(handle));
  const text=[];
  const context=new Proxy({
    clearRect(){text.length=0;},
    measureText(value){return {width:value.length*29};},
    fillText(value){text.push(value);}
  },{get:(t,k)=>t[k]??(()=>{})});
  const canvas={getContext:()=>context};
  const document={createElement(type){assert.equal(type,'canvas');return canvas;}};
  const create=Function('document','"use strict";'+src+';return createEscaleRelay;')(document);
  function toggle(k,on){
    if(k==='BLEND')flags.blend=on;
    if(k==='DEPTH_TEST')flags.depthTest=on;
  }
  const gl=new Proxy({
    enable:k=>toggle(k,true),disable:k=>toggle(k,false),
    depthMask(on){flags.write=on;},
    bufferData(target,data,usage){
      assert.equal(usage,'STATIC_DRAW');
      assert(data instanceof Float32Array);
      assert.equal(data.length%21,0);
      assert(data.every(Number.isFinite));
      meshes.push(data);
    },
    texImage2D(...args){
      assert.equal(args.at(-1),canvas);
      labels.push(text.slice());
    },
    getUniformLocation:(p,key)=>key,
    uniform1f(key,v){uniforms[key]=v;},
    uniform2f(key,...v){uniforms[key]=v;},
    uniform3f(key,...v){uniforms[key]=v;},
    drawArrays(mode,start,count){
      assert.equal(mode,'TRIANGLES');
      assert.equal(start%3,0);
      assert.equal(count%3,0);
      assert(start>=0&&count>0&&(start+count)*7<=meshes[0].length);
      assert(flags.depthTest&&flags.blend);
      draws.push({start,count,write:flags.write});
    }
  },{get(t,k){
    if(k in t)return t[k];
    if(k.startsWith('create'))return allocate;
    if(k.startsWith('delete'))return release;
    return k.toUpperCase()===k?k:()=>{};
  }});
  const world={
    blocked:false,
    height:(x,z)=>15+x*.01-z*.001,
    swept(...args){rays.push(args);return this.blocked;}
  };
  const renderer=create(gl,{program:allocate},world);
  const state={kind:'foot',time:4,heading:0};
  const survey={phase:'out',name:'Maréchal Joffre',site:[36501.123,34002],home:[36500,34004],remaining:7,canInteract:false};
  const eye=[36500,379.01,34000],view={survey,still:false};
  const draw=()=>renderer.draw([],eye,view,state);
  return {renderer,world,draw,eye,view,state,survey,flags,handles,meshes,labels,draws,uniforms,rays};
}

test('relay stays dormant off contract, inside the player, behind a wall or out of sight',()=>{
  const f=fixture();
  f.view.survey=null;assert.deepEqual(f.draw(),hidden);
  f.view.survey=f.survey;
  f.survey.phase='done';assert.deepEqual(f.draw(),hidden);
  f.survey.phase='out';
  for(const z of [-3,.4,101]){
    f.survey.site=[f.eye[0],f.eye[2]+z];
    assert.deepEqual(f.draw(),hidden);
  }
  assert.equal(f.rays.length,0);
  f.survey.site=[36500,34009];
  f.world.blocked=true;
  assert.deepEqual(f.draw(),hidden);
  assert.deepEqual(f.rays,[[36500,34000,36500,34009,.035]]);
  assert.equal(f.handles.size,0);
  assert.equal(f.draws.length,0);
  f.renderer.dispose();f.renderer.dispose();
});

test('both projections use one static mesh, separate depth passes and local metric anchors',()=>{
  const f=fixture();
  const out=f.draw();
  assert.equal(out.count,1);
  assert(out.triangles>0&&out.triangles<=800);
  assert.deepEqual(f.uniforms.anchor,[f.survey.site[0]-f.eye[0],f.world.height(...f.survey.site)-f.eye[1],2]);
  assert.deepEqual(f.uniforms.accent,[1,.125,.56]);
  assert.equal(f.uniforms.clock,4);
  assert.equal(f.uniforms.labelOpacity,1);
  f.view.still=true;f.state.time=47;f.survey.phase='back';
  const back=f.draw();
  assert.equal(back.count,1);
  assert(back.triangles>0&&back.triangles<=800);
  assert.deepEqual(f.uniforms.anchor,[0,f.world.height(...f.survey.home)-f.eye[1],4]);
  assert.deepEqual(f.uniforms.forward,[0,1]);
  assert.deepEqual(f.uniforms.accent,[.076,.79,1]);
  assert.equal(f.uniforms.clock,0);
  assert.equal(f.meshes.length,1);
  const [mesh]=f.meshes;
  assert.equal(mesh.length,(out.triangles+back.triangles)*21);
  assert(mesh.byteLength<=131072);
  assert.deepEqual(f.draws.map(a=>a.write),[true,false,true,false]);
  let cursor=0;
  for(const {start,count,write} of f.draws){
    assert.equal(start,cursor);
    for(let i=start;i<start+count;i++)assert.equal(mesh[i*7+3]<6,write);
    cursor+=count;
  }
  assert.equal(cursor,mesh.length/7);
  assert.deepEqual(f.flags,{blend:false,write:true,depthTest:true});
  f.survey.home=[36500,34090];f.draw();
  assert.equal(f.uniforms.labelOpacity,0);
  assert(f.uniforms.opacity>0&&f.uniforms.opacity<1);
  assert.equal(f.handles.size,4);
  f.renderer.dispose();f.renderer.dispose();
  assert.equal(f.handles.size,0);
  assert.deepEqual(f.draw(),hidden);
});

test('a live interaction alone lights the keycap and the plaque is cached across frames',()=>{
  const f=fixture();
  const read=()=>{f.draw();return f.labels.at(-1);};
  const idle=['01  /  RELEVÉ',f.survey.name];
  assert.deepEqual(read(),idle);
  f.survey.remaining=1;f.survey.canInteract=true;
  assert.deepEqual(read(),idle);
  f.survey.phase='scan';f.survey.canInteract=false;
  assert.deepEqual(read(),idle);
  f.survey.canInteract=true;f.state.kind='streetBike';
  assert.deepEqual(read(),idle);
  assert.equal(f.labels.length,1);
  f.state.kind='foot';
  assert.deepEqual(read(),[...idle,'E']);
  f.state.time+=1;read();
  assert.equal(f.labels.length,2);
  f.survey.phase='back';
  assert.deepEqual(read(),['02  /  DÉPÔT',f.survey.name]);
  f.survey.phase='report';
  assert.deepEqual(read(),['02  /  DÉPÔT',f.survey.name,'E']);
  f.survey.name='Saint-Paul';
  assert.deepEqual(read(),['02  /  DÉPÔT','Saint-Paul','E']);
  assert.equal(f.labels.length,5);
  f.survey.name='Office du Tourisme et de la Culture Saint-Zacharie';
  f.survey.home=[f.eye[0],f.eye[2]+.83];
  const lines=read();
  assert.equal(lines.length,4);
  assert.equal(lines.slice(1,3).join(' '),f.survey.name);
  assert.equal(lines[3],'E');
  assert.equal(f.uniforms.opacity,1);
  f.renderer.dispose();
});
