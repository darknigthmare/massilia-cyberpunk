'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../src/v78/campaign-materials.js');

function cell(east=892000, north=6250000) {
  return {v50Record:{boundsL93:[east-125,north-125,east+125,north+125]}};
}

function append(vertices, heights=[2,2,2]) {
  const start = vertices.length;
  for (const y of heights) vertices.push(1,y,3, 0,21,0, 0.18,0.19,0.21);
  return start;
}

function renderer() {
  let enabled=false, created=0, deleted=0;
  const draws=[];
  const gl={
    ARRAY_BUFFER:1, STATIC_DRAW:2, UNSIGNED_BYTE:3, TRIANGLES:4, TEXTURE_2D:5,
    TEXTURE0:6, TEXTURE1:7, R8:8, RED:9, LINEAR_MIPMAP_LINEAR:10,
    useProgram(){}, getUniformLocation:(_,name)=>name, uniform1i(_,value){assert.equal(value,1);},
    createTexture:()=>({}), activeTexture(unit){this.unit=unit;}, bindTexture(){},
    texImage2D(target, level, format, w, h, border, channel, type, bytes) {
      assert.equal(this.unit,this.TEXTURE1);
      assert.deepEqual([format,w,h,channel,type],[this.R8,256,256,this.RED,this.UNSIGNED_BYTE]);
      this.field=bytes;
    },
    texParameteri(){}, generateMipmap(){this.mipmaps=true;},
    createBuffer:()=>++created, deleteBuffer(){deleted++;}, bindBuffer(_,buffer){this.bound=buffer;},
    bufferData(target, bytes){assert.equal(this.bound,created);this.bytes=bytes.slice();},
    vertexAttribPointer(...args){assert.deepEqual(args,[3,1,this.UNSIGNED_BYTE,false,0,0]);},
    enableVertexAttribArray(i){assert.equal(i,3);enabled=true;},
    disableVertexAttribArray(i){assert.equal(i,3);enabled=false;},
    uniform2f(key,x,z){assert.equal(key,'uOrigin78');this.origin=[x,z];},
    drawArrays(type,start,n){draws.push([enabled,type,start,n]);}
  };
  return {gl,sb:'static',draws,stats:()=>({enabled,created,deleted})};
}

test('masks use actual emitted ranges after clipping, ignoring road paint and appended markers',()=>{
  const z=cell(), v=[];
  append(v);
  for (const layer of ['road','paved','foot','walk','unsealed','base','green','mark']) {
    const start=append(v);append(v);
    M.ground(z,v,start,layer);
  }
  M.ground(z,v,v.length,'road');
  append(v);
  z.static=new Float32Array(v);
  const source=z.static.slice();
  M.finish(z);
  assert.deepEqual(z.static,source);
  assert.deepEqual(M.inspect(z.static),{origin:[0,0],bytes:54,counts:{
    untouched:12,wall:0,road:6,paved:6,foot:6,walk:6,unsealed:6,base:6,green:6}});
  const r=renderer();
  M.upload(r,z.static);
  assert.deepEqual([...r.gl.bytes],[0,0,0,...[1,2,3,4,5,6,7,0].flatMap(n=>Array(6).fill(n)),0,0,0]);
});

test('only mineral walls receive the local plinth, never roofs, glass, cladding or raised bases',()=>{
  const z=cell(),v=[];
  for (const tags of [{},{'building:material':' PLASTER '},{min_height:'5'},
    {'building:min_level':'1'},{'building:material':'metal'},
    {'building:material':'stone','building:facade:material':'glass'}]) {
    const start=append(v,[41.25,37.25,37.25,41.25,41.25,37.25]);
    M.wall(z,v,start,tags);
  }
  append(v); // an adjacent roof triangle
  z.static=new Float32Array(v);
  M.finish(z);
  const r=renderer();
  M.upload(r,z.static);
  const wall=[16,8,8,16,16,8],raised=wall.map(n=>n+4);
  assert.deepEqual([...r.gl.bytes],[...wall,...wall,...raised,...raised,...Array(15).fill(0)]);
  assert.equal(M.inspect(z.static).counts.wall,24);
});

test('v54 neighbour order, empty gaps and Lambert phase survive activation of the adjacent cell',()=>{
  const a=cell(),b=cell(892250,6250250),c=cell(892000,6250250);
  for(const [z,layer] of [[a,'road'],[b,'walk'],[c,'mark']]){
    const v=[];M.ground(z,v,append(v),layer);
    z.static=new Float32Array(v);M.finish(z);
  }
  const mesh=new Float32Array(81);
  M.compose([a,c,b],mesh);
  const r=renderer();
  M.upload(r,mesh);
  assert.deepEqual([...r.gl.bytes],[1,1,1,0,0,0,4,4,4]);
  const {origin:[x,z]}=M.inspect(mesh);
  const next=new Float32Array(81);
  M.compose([b,a,c],next);M.upload(r,next);
  assert.deepEqual([...r.gl.bytes],[4,4,4,1,1,1,0,0,0]);
  const {origin:[x2,z2]}=M.inspect(next);
  assert.deepEqual([x+125,z-125],[x2-125,z2+125]);
  assert.equal(r.stats().created,1);
});

test('same draw count, zero dynamic mask, no retained GPU mask on leaving the centre',()=>{
  const z=cell(),v=[],r=renderer();
  M.init(r);
  assert.equal(r.gl.field.length,65536);
  assert.equal(r.gl.unit,r.gl.TEXTURE0);
  assert.ok(r.gl.mipmaps);
  const other=renderer();M.init(other);
  assert.deepEqual(r.gl.field,other.gl.field);
  M.ground(z,v,append(v),'paved');z.static=new Float32Array(v);M.finish(z);
  M.upload(r,z.static);r.staticCount=3;
  for(let i=0;i<2;i++){
    M.drawStatic(r);
    assert.equal(r.stats().enabled,false);
    assert.equal(r.gl.bound,r.sb);
  }
  assert.deepEqual(r.gl.origin,[0,0]);
  M.upload(r,new Float32Array(27));M.drawStatic(r);
  assert.deepEqual(r.draws,[[true,4,0,3],[true,4,0,3],[false,4,0,3]]);
  assert.deepEqual(r.stats(),{enabled:false,created:1,deleted:1});
});

test('failure cleanup cannot attach stale markings to the next geometry',()=>{
  const z=cell(), v=[];
  M.ground(z,v,append(v),'road');M.discard(z);
  z.static=new Float32Array(27);M.finish(z);
  assert.equal(M.inspect(z.static),null);
});

test('each stone reads the same wrapped texel as the original centre sample, even west of the origin',()=>{
  assert.match(M.fragment,/texelFetch\(uNoise78,ivec2\(floor\(uv\)\)&ivec2\(255\),0\)/);
  assert.match(M.fragment,/texture\(uNoise78,texels\*\(1\.0\/256\.0\)\)/);
  for (const uv of [-8021.4,-257,-256.5,-256,-1,-.01,0,.02,255,256.1,2597.75]) {
    const centre=(Math.floor(uv)+.5)/256;
    const repeated=(centre-Math.floor(centre))*256;
    assert.equal((Math.floor(uv)&255)+.5,repeated);
  }
});

test('the wall fast path starts beyond every faded contribution and keeps derivatives before branching',()=>{
  const branch=M.fragment.indexOf('if (rise>max(1.25,0.834+aa))');
  const derivative=M.fragment.indexOf('vec2 width=fwidth(uv)');
  assert.ok(derivative>0 && derivative<branch);
  assert.match(M.fragment,/if \(size>=0\.42\) return 0\.0;/);
  assert.match(M.fragment,/float visible=1\.0-smoothstep\(0\.13,0\.42,size\)/);
  assert.match(M.fragment,/base>0\.0\?limestone78\(uv,width,render,runoff\):vec3\(0\.0\)/);
  for (const aa of [.005,.1,.45,1,3]) {
    const rise=Math.max(1.25,.834+aa)+.0001;
    assert.ok(rise>=.78+aa && rise>=1.25);
    for (const [centre,end] of [[.751,.067],[.799,.034],[.821,.013]]) {
      assert.ok(Math.abs(rise-centre)>=end+aa);
    }
  }
});

test('rain highlights use the uploaded asphalt and paving IDs, preserving paint and unsurfaced paths',()=>{
  const z=cell(),v=[],r=renderer();
  const layers=['road','mark','walk','base','unsealed','green','foot','paved'];
  for (const layer of layers) M.ground(z,v,append(v),layer);
  z.static=new Float32Array(v);
  M.finish(z);M.upload(r,z.static);
  const branch=M.fragment.match(/if \(uWet>0\.0 && \(([^)]+)\)\)\s*surface=rain78\(/);
  assert.ok(branch,'Only activate the new reflection under positive rainfall');
  const ids=branch[1].split('||').map(term=>Number(term.split('==')[1]));
  assert.deepEqual(layers.filter((_,i)=>ids.includes(r.gl.bytes[3*i])),['road','walk','paved']);
  assert.match(M.fragment,/else surface\+=wet\*vec3\(0\.25,0\.43,0\.48\)/);
});

test('rain uses the shared filtered field and view direction without moving pools on a camera turn',()=>{
  const shader=M.fragment.slice(M.fragment.indexOf('vec3 rain78('),M.fragment.indexOf('vec3 finish78('));
  assert.equal(M.fragment.match(/uniform sampler2D/g).length,1);
  assert.equal(shader.match(/noise78\(/g).length,1);
  assert.match(shader,/reflect\(-eye,n\)/);
  assert.match(shader,/fwidth\(level\)/);
  assert.match(shader,/float pool=flatness\*smoothstep/);
  assert.doesNotMatch(shader,/gl_FragCoord|gl_FragDepth|uTime/);
  const mask=shader.slice(shader.indexOf('float basins='),shader.indexOf('float edge='));
  assert.match(mask,/world/);
  assert.doesNotMatch(mask,/eye|reflected|uCam|grazing/);
});

test('limestone courses use metre-scale edges and keep the original wall sampling budget',()=>{
  const stone=M.fragment.slice(M.fragment.indexOf('vec3 limestone78('),M.fragment.indexOf('vec3 rain78('));
  const wall=M.fragment.slice(M.fragment.indexOf('if (vFinish78==8.0)'),M.fragment.indexOf('float grit=noise78(world'));
  assert.match(wall,/vec2\(wall.x\/0.68,rise\/0.26\)/);
  assert.match(stone,/\(0.5-abs\(face\)\)\*vec2\(0.68,0.26\)/);
  assert.equal((wall.match(/noise78\(/g)||[]).length,3);
  assert.equal((stone.match(/\bstone78\(/g)||[]).length,1);
  assert.equal((M.fragment.match(/texelFetch\(/g)||[]).length,1);
  assert.doesNotMatch(stone+wall,/gl_FragCoord|gl_FragDepth|uTime|uCam|uWet/);
  // At the same physical setback the mitre must not favour the longer side.
  for(const setback of [.005,.011,.025]) {
    const edge=(size,d)=>(.5-Math.abs(d/size-.5))*size;
    assert.ok(Math.abs(edge(.68,setback)-edge(.26,.26-setback))<1e-12);
  }
});

test('subpixel wall joints fade out and raised walls stay clear of ground weathering',()=>{
  const shader=M.fragment.slice(M.fragment.indexOf('vec3 limestone78('),M.fragment.indexOf('vec3 rain78('));
  assert.ok(shader.indexOf('if (size>=0.42) return vec3(0.0)')>=0);
  assert.match(shader,/1\.0-smoothstep\(0\.13,0\.42,size\)/);
  assert.match(M.fragment,/profile=1\.0-smoothstep\(0\.04,0\.18,aa\)/);
  const z=cell(),v=[],r=renderer();
  for(const tags of [{},{min_height:'2.0'}]){
    const start=append(v,[5,5,11,11,11,5]);M.wall(z,v,start,tags);
  }
  z.static=new Float32Array(v);M.finish(z);M.upload(r,z.static);
  const rises=[...r.gl.bytes].map(b=>(b-8)*.5);
  assert.equal(Math.min(...rises.slice(0,6)),0);
  assert.ok(rises.slice(6).every(h=>h>=2));
});
