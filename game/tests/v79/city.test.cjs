'use strict';
// Pure parts of the city renderer: photometry, weather, mesh packing, level of detail, distant city, light grid, choices.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const D='../../src/v79/',Sky=require(D+'city-sky.js'),Mesh=require(D+'city-mesh.js'),Engine=require(D+'city-engine.js'),City=require(D+'city-runtime.js'),Water=require(D+'city-water.js');
const near=(a,b,e)=>assert(Math.abs(a-b)<=e,`${a} != ${b} ±${e}`);

test('sun: rises east, culminates south at the latitude of Marseille, sets west',()=>{
  const n=Sky.sun(12);near(Sky.elevation(n),90-Sky.LAT+Sky.DECL,.01);assert(n[2]>0&&Math.abs(n[0])<1e-9,'noon sun is south');
  assert(Sky.sun(8)[0]>0);assert(Sky.sun(16)[0]<0);assert(Sky.elevation(Sky.sun(0))<-30);
  for(let h=0;h<24;h+=.5)near(Math.hypot(...Sky.sun(h)),1,1e-9);
});
test('illuminance: published orders of magnitude, monotonic with elevation, none below the horizon',()=>{
  assert(Sky.sunLux(55)>90000&&Sky.sunLux(55)<115000);assert.equal(Sky.sunLux(-1),0);
  let p=0,q=0;for(let e=-20;e<=90;e++){const a=Sky.sunLux(e),b=Sky.skyLux(e);assert(a>=p-1e-9&&b>=q-1e-9);p=a;q=b;}
  near(Sky.skyLux(0),420,1e-6);
});
test('frame: finite at every hour and weather, exposure follows the light, no jump between neighbouring minutes',()=>{
  for(const id of Object.keys(Sky.WEATHER)){let last=null;for(let h=0;h<24;h+=.1){const f=Sky.frame(h,Sky.start(id));for(const v of [...f.key,...f.up,...f.mid,...f.ground,f.exposure,f.ev,f.shadow])assert(Number.isFinite(v)&&v>=-20,id+' '+h);
      assert(f.exposure>0);if(last!==null)assert(Math.abs(f.ev-last)<1.6,`${id} ${h.toFixed(1)} ${last}→${f.ev}`);last=f.ev;}}
  const day=Sky.frame(12,Sky.start('clear')),night=Sky.frame(23,Sky.start('clear'));assert(day.ev-night.ev>9);assert.equal(day.lamps,0);assert.equal(night.lamps,1);assert(night.night>.99&&!night.isSun);
  assert(Sky.frame(12,Sky.start('storm')).direct<day.direct*.1,'an overcast sky hides the sun');
});
test('weather: smooth change, ground wets then dries, unknown id is clear, clouds drift south-east',()=>{
  const s=Sky.start('clear');Sky.advance(s,'storm',1);assert(s.cover>.36&&s.cover<.45);for(let i=0;i<90;i++)Sky.advance(s,'storm',1);near(s.cover,.97,.01);assert(s.wet>.95);assert(s.drift[0]>0&&s.drift[1]>0);
  for(let i=0;i<400;i++)Sky.advance(s,'mistral',1,1);assert.equal(s.wet,0);assert(s.vis>50000);assert.equal(Sky.target('?'),Sky.WEATHER.clear);
  const one=Sky.start('clear'),many=Sky.start('clear');Sky.advance(one,'rain',1);for(let i=0;i<60;i++)Sky.advance(many,'rain',1/60);near(one.cover,many.cover,1e-9);
});
test('lightning: only in storms, at most one flash per 6.5 s, no strobe',()=>{
  let rises=0,p=0;for(let t=0;t<650;t+=.02){assert.equal(Sky.lightning(t,0),0);const v=Sky.lightning(t,1);if(v>p+.3)rises++;p=v;}assert(rises>20&&rises<=100,String(rises));
});

const quad=(p,n,c)=>[0,1,2,0,2,3].flatMap(i=>[...p[i],...n,...c]);
function cell(){const a=[];
  a.push(...quad([[-100,0,-100],[-100,0,100],[100,0,100],[100,0,-100]],[0,18,0],[.12,.12,.13]));        // road, layer 2
  a.push(...quad([[0,0,0],[10,0,0],[10,9,0],[0,9,0]],[0,0,1],[.6,.5,.4]));                              // wall
  a.push(...quad([[2,3,.1],[3,3,.1],[3,4.4,.1],[2,4.4,.1]],[0,0,1],[1.8,.78,.3]));                      // lit window
  a.push(...quad([[5,3,.1],[5.2,3,.1],[5.2,3.2,.1],[5,3.2,.1]],[0,0,1],[.5,.4,.3]));                    // small detail
  return new Float32Array(a);}
test('pack: every triangle kept at its place, layer and material read back, 5/9 of the bytes',()=>{
  const a=cell(),p=Mesh.pack(a);assert.equal(p.triangles,8);assert.equal(p.quads,4);assert.equal(p.index.length,24);
  const f=new Float32Array(p.vertices.buffer),i8=new Int8Array(p.vertices.buffer),key=v=>v.map(q=>q.toFixed(3)).join(),src=new Map(),out=new Map(),bump=(m,k)=>m.set(k,(m.get(k)||0)+1);
  for(let t=0;t<a.length;t+=27)bump(src,[0,9,18].map(o=>key([a[t+o],a[t+o+1],a[t+o+2]])).join('|'));
  for(let t=0;t<24;t+=3)bump(out,[0,1,2].map(k=>{const v=p.index[t+k]*6;return key([f[v],f[v+1],f[v+2]]);}).join('|'));
  assert.deepEqual([...out].sort(),[...src].sort());
  const mats=new Set();for(let v=0;v<p.count;v++)mats.add(p.vertices[v*24+19]/16);assert(mats.has(Mesh.MAT.fenetre)&&mats.has(Mesh.MAT.mur)&&mats.has(Mesh.MAT.chaussee));assert.equal(i8[15],2);
  assert(p.vertices.byteLength+p.index.byteLength<a.byteLength*.56);assert.equal(p.lights.length,1);near(p.lights[0].area,1.4,.01);near(p.lights[0].nz,1,.02);
  assert.throws(()=>Mesh.pack([1,2]),TypeError);
});
test('sliced packing gives the same result as one pass',()=>{const a=cell(),it=Mesh.packSteps(a,{slice:1});let n=0,r;while(!(r=it.next()).done)n++;assert(n>=4);const b=Mesh.pack(a);assert.deepEqual([...r.value.index],[...b.index]);assert.deepEqual([...r.value.vertices],[...b.vertices]);});
test('level of detail: far blocks drop small triangles only, blocks behind the camera are skipped',()=>{
  const p=Mesh.pack(cell()),P=m=>Mesh.planes(m),view=(eye,dir)=>Engine.mul(Engine.perspective(1.1,16/9,.1,3000),Engine.view(eye,dir).m),n=r=>r.reduce((s,[a,b])=>s+b-a,0);
  const all=n(Mesh.ranges(p,P(view([5,4,40],[0,0,-1])),[5,4,40],0,0)),far=n(Mesh.ranges(p,P(view([5,4,900],[0,0,-1])),[5,4,900],0,0));
  assert.equal(all,24);assert(far<all&&far>=12,'the road and wall remain');assert.equal(n(Mesh.ranges(p,P(view([5,4,300],[0,0,1])),[5,4,300],0,0)),0);
});
test('distant city: OSM footprint and game height, largest first; unusable records are left out',()=>{
  const b=(id,x,s)=>({id,properties:{canonical_id:id,'soma:layer':'buildings','soma:mesh53':[{areaM2:s*s,wallsL93:[[[x,0],[x+s,0]],[[x+s,0],[x+s,s]],[[x+s,s],[x,s]],[[x,s],[x,0]]],trianglesL93:[[[x,0],[x+s,0],[x+s,s]],[[x,0],[x+s,s],[x,s]]]}]}});
  const rec={featureCollection:{features:[b('a',0,5),b('b',50,20),b('none',90,20),{id:'r',properties:{'soma:layer':'roads'}}]}},h=(p,id)=>id==='none'?null:{base:10,height:id==='a'?6:30,floor:0,open:false,wall:[.5,.5,.5],tile:[.6,.3,.2]};
  const items=City.farItems(rec,h,0,0);assert.equal(items.length,2);const f=Mesh.farCell(items);assert.equal(f.buildings,2);assert.equal(f.triangles,20);assert.equal(f.major,30);assert.deepEqual(f.box,[0,7,-20,70,40,0]);
});
test('terrain and sea: source nodes unchanged, holes stay holes, sea only at the zero level',()=>{
  const g={cols:3,rows:3,step:25,x:0,z:0,heights:[-.2,5,6,-.2,7,8,9,9,9],mask:[1,1,1,1,1,1,1,1,0]},t=Mesh.terrain(g);assert.equal(t.holes,1);assert.equal(t.index.length,21);for(let i=0;i<8;i++)near(t.vertices[i*6+1],g.heights[i],1e-6);
  const f=Water.field(g),q=Water.nodes(f,[0,2,0],{min:5});assert(q.length>0&&q.length%3===0);
  const dry=Water.field({...g,heights:g.heights.map(()=>4)});assert.equal(dry.wet,0);assert.equal(Water.nodes(dry,[0,2,0]).length,0,'no sea on dry land');
});
test('light grid: energy near the source, on its lit side, none out of reach',()=>{
  const G=Mesh.splat(Mesh.grid(32,4),[{x:0,y:3,z:0,nx:0,nz:1,area:2,rgb:[1.8,.78,.3],neon:false}]),at=(x,z)=>G.data[(Math.round((z+64)/4-.5)*32+Math.round((x+64)/4-.5))*4];
  assert(at(2,6)>at(2,-6));assert(at(2,2)>0);assert.equal(at(40,40),0);assert(G.data.every(v=>Number.isFinite(v)&&v>=0));
});
test('quality: normalised flag, adaptive ladder steps down, never comes back from native, never flaps',()=>{
  assert.deepEqual(City.normalize({quality:'extrême'}),{v:1,quality:'auto'});assert.deepEqual(City.normalize({quality:'haute',x:1}),{v:1,quality:'haute'});
  assert.equal(City.adapt(4,45,0).step,3);assert.equal(City.adapt(0,1,0).step,0);assert.equal(City.adapt(1,99,0).step,0);assert.equal(City.adapt(3,8,2).step,3,'held after a drop');assert.equal(City.adapt(3,8,0).step,4);assert.equal(City.adapt(City.LADDER.length-1,5,0).step,City.LADDER.length-1);
  assert.equal(City.adapt(1,99,0,1).step,1,'real graphics card: never the block renderer');assert.equal(City.LADDER[0][0],'native');assert(City.LADDER.slice(1).every(([q])=>q!=='native'));
  for(const [q] of City.LADDER)assert(q==='native'||Engine.QUALITY[q]);
});
test('contracts: no storage, no save domain, no parent anchor, no gameplay write',()=>{
  for(const n of ['city-sky','city-mesh','city-matter','city-water','city-models','city-moves','city-life','city-engine','city-runtime']){const s=fs.readFileSync(path.join(__dirname,D,n+'.js'),'utf8');assert(!/localStorage|sessionStorage|indexedDB|<\/script/i.test(s));assert(s.length<2097152);
    for(const a of ['function interact(','function nearest(','function announce(','function integrateVehicle(','id="pause"','global.__SOMA_V53_CORE__=api','const V29_DATA='])assert(!s.includes(a),a);
    assert(!/state\.(time|weather|hp|money|credits)\s*[-+*]?=[^=]/.test(s),n);}
});
test('flat source relief at level zero is the sea; roads, quays and slopes are not',()=>{
  const c=(ny,layer,area,top)=>Mesh.classify(.17,.11,.16,ny,layer,area,true,top);
  assert.equal(c(1,0,300,-.1),Mesh.MAT.eau);assert.notEqual(c(1,0,300,.4),Mesh.MAT.eau);assert.notEqual(c(1,3,300,-.1),Mesh.MAT.eau);assert.notEqual(c(.95,0,300,-.1),Mesh.MAT.eau);
  assert.notEqual(Mesh.classify(.17,.11,.16,1,0,300,true),Mesh.MAT.eau);
});
