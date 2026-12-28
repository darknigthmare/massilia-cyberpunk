'use strict';
// Furniture of the old places: exact triangle ownership, rule outputs, pack contents, safe fallback. No WebGL here.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const D=path.join(__dirname,'../../src/v79/'),art=path.join(__dirname,'../../art/models');require(D+'venue-look.js');
const EN=require(D+'venue-engine.js'),M=require(D+'city-models.js'),F=require(D+'meuble-runtime.js'),Mesh=require(D+'city-mesh.js');
const b=fs.readFileSync(path.join(art,'city-furniture.s79')),P=EN.parseModel(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),V=P.meshes;
/* Même ordre de faces que `Geo.obox` du jeu. */
function box(v,x,y,z,w,h,d,r=0,c=[.3,.3,.3]){const R=[Math.cos(r),0,-Math.sin(r)],f=[Math.sin(r),0,Math.cos(r)],p=(a,b,e)=>[x+R[0]*a*w/2+f[0]*e*d/2,y+(b+1)*h/2,z+R[2]*a*w/2+f[2]*e*d/2],q=(a,b,e,g,n)=>{for(const k of [a,b,e,a,e,g])v.push(...k,...n,...c);},m=(n,s)=>n.map(k=>k*s);
  q(p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1),f);q(p(1,-1,-1),p(-1,-1,-1),p(-1,1,-1),p(1,1,-1),m(f,-1));q(p(1,-1,1),p(1,-1,-1),p(1,1,-1),p(1,1,1),R);q(p(-1,-1,-1),p(-1,-1,1),p(-1,1,1),p(-1,1,-1),m(R,-1));q(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1),[0,1,0]);q(p(-1,-1,-1),p(1,-1,-1),p(1,-1,1),p(-1,-1,1),[0,-1,0]);}
const pose=(v,n,type,x,z,rot=0,s=1)=>({type,x,z,rot,s,n:(v.length-n)/27,f:F.digest(v,n,27),h:F.digest(v,n,v.length-n)});

test('only the exact triangles of a recorded pose leave the picture, never the wall it stands in',()=>{
  const v=[];box(v,0,0,-5,20,3,.4);box(v,0,-.1,0,20,.1,20);const n=v.length;box(v,2,0,-4.6,1,2.1,.65);const q=pose(v,n,'locker',2,-4.6),end=v.length/27;box(v,2,0,-4.6,1.004,2.1,.65);
  const r=F.scan(Float32Array.from(v),[q]);assert.equal(r.count.swapped,1);assert.equal(r.items.length,1);assert.equal(r.items[0].x,2);for(let t=0;t<v.length/27;t++)assert.equal(!!r.drop[t],t>=n/27&&t<end);
  const moved=Float32Array.from(v);moved[n+30]+=.001;assert.equal(F.scan(moved,[q]).count.swapped,0,'a changed vertex keeps the original');assert.equal(F.scan(Float32Array.from(v),[q],{known:()=>false}).items.length,0,'no pack, no removal');
});

test('unnamed volumes: a rotated bench seat takes its back along and faces away from it; walls and stages stay',()=>{
  const v=[];box(v,0,0,0,30,3.8,.28);box(v,0,.04,8,15,.32,7);const n=v.length/27,r=.7,f=[Math.sin(r),Math.cos(r)];box(v,5,.2,5,1.35,.6,.9,r);box(v,5+f[0]*.4,.63,5+f[1]*.4,1.38,.85,.2,r);
  const quay=[];box(quay,0,.02,0,2.2,.99,11.75);assert.equal(F.scan(Float32Array.from(quay),[],{closed:true}).items.length,0,'a long plinth is architecture');
  const s=F.scan(Float32Array.from(v),[],{closed:true});assert.deepEqual([...s.drop.subarray(0,n)],Array(n).fill(0));assert.equal(s.drop.subarray(n).every(Boolean),true);assert.equal(s.items.length,1);assert.equal(s.items[0].name,'sofa');assert(Math.abs(Math.sin(s.items[0].rot-r))<1e-3&&Math.cos(s.items[0].rot-r)>.99,'seat front is −z, back +z');
});

test('every rule and prefab names an existing model and tiles inside the volume it replaces',()=>{
  for(const T of Object.values(F.PREFAB))for(const n of [].concat(T.m))assert(V[n],n);
  for(const R of F.RULES){const [w,h,d]=R.d||[R.c[0],R.c[1],R.c[0]],p={k:'b',x:0,y:.05,z:0,w:w||4,h,d:d||1.7,r:0};if(R.k==='porte')p.y=2.3;if(R.c)p.y=R.c[1]===.1?.82:.05;if(/table/.test(R.k)&&h<.2)p.y=1.05;for(const [n,x,y,z,sx,sy,sz,t] of R.out(p)){const m=V[n];assert(m,R.k+' → '+n);assert([x,y,z,sx,sy,sz,t].every(Number.isFinite),R.k);
    const c=Math.abs(Math.cos(t)),s=Math.abs(Math.sin(t)),W=m.s[0]*sx/2,E=m.s[2]*sz/2,g=(R.g?.[0]||0),e=(R.g?.[3]||0);assert(Math.abs(x)+W*c+E*s<=p.w/2+g+.35,R.k+' width '+n);assert(Math.abs(z)+W*s+E*c<=p.d/2+e+.45,R.k+' depth '+n);assert(Math.max(sx,sy,sz)<1.9&&Math.min(sx,sy)>.3,R.k+' stretch '+n);}}
});

test('pack: declared, light, three levels, known slots; the mesh packer skips dropped triangles',()=>{
  const man=JSON.parse(fs.readFileSync(path.join(art,'manifest.json'),'utf8')),f='city-furniture.s79';assert.equal(crypto.createHash('sha256').update(b).digest('hex'),man.files[f].sha256);assert(man.sculpted.files.includes(f));assert(b.length<=8e6,'weight '+b.length);
  for(const [k,m] of Object.entries(V)){assert.equal(m.lods.length,3,k);assert(m.lods[0][1]/3<=10000,k);assert(m.lods[2][1]<m.lods[0][1],k);assert(m.o[1]>-.15,k+' under the floor');}
  const {v}=P.data;for(let q=0;q<v.length;q+=16)assert(v[q+6]<M.SLOTS);
  const a=[];box(a,0,0,0,2,2,2);box(a,8,0,0,2,2,2);const g=Float32Array.from(a),drop=new Uint8Array(24).fill(1,0,12);assert.equal(Mesh.pack(g,{w:40,h:40,drop}).triangles*2,Mesh.pack(g,{w:40,h:40}).triangles);
});

test('open side: a cabinet against a wall shows its front to the room',()=>{
  const zone={w:20,h:20,colliders:[]},q=(x,z)=>F.facing({x,z},zone);assert(Math.abs(q(0,-9.3)-Math.PI)<1e-9);assert.equal(q(0,9.3),0);zone.colliders.push({x0:-2,x1:2,z0:2,z1:2.6});assert.equal(q(0,1.6)===0,true,'partition behind');
});
