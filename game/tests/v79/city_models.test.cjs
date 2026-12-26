'use strict';
// City models: wardrobe, joints, inverse kinematics, sculpted packs, sea field. No WebGL here.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const D='../../src/v79/',M=require(D+'city-models.js'),LK=require(D+'venue-look.js'),EN=require(D+'venue-engine.js'),W=require(D+'city-water.js'),art=path.join(__dirname,'../../art/models');
const pack=n=>{const b=fs.readFileSync(path.join(art,'city-'+n+'.s79'));return EN.parseModel(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));},P=Object.fromEntries(M.PACKS.map(n=>[n,pack(n)]));
const near=(a,b,e,m)=>assert(Math.abs(a-b)<=e,`${m||''} ${a} != ${b}`);

test('packs: hashes match the manifest, every index and slot is in range, three levels never grow',()=>{
  const man=JSON.parse(fs.readFileSync(path.join(art,'manifest.json'),'utf8'));
  for(const n of M.PACKS){const f=`city-${n}.s79`,b=fs.readFileSync(path.join(art,f));assert.equal(crypto.createHash('sha256').update(b).digest('hex'),man.files[f].sha256);assert(man.sculpted.files.includes(f));
    for(const [k,m] of Object.entries(P[n].meshes)){assert.equal(m.lods.length,3,k);assert(m.lods[0][1]>=m.lods[1][1]&&m.lods[1][1]>=m.lods[2][1]&&m.lods[2][1]>0,k);assert(m.s.every(v=>v>0&&v<20),k);
      const {v,i}=P[n].data;for(let q=m.i[0];q<m.i[0]+m.i[1];q++)if(i[q]>=m.v[1])assert.fail(k+' index');for(let q=m.v[0];q<m.v[0]+m.v[1];q++)if(v[q*16+6]>=M.SLOTS)assert.fail(k+' slot');}}
});
test('every vehicle, weapon and creature of the game has a model; wheels stand on the ground',()=>{
  for(const k of ['sedan','hatch','coupe','taxi','limo','patrol','micro','rover','van','cargoVan','minibus','service','medevac','security','prison','riotVan','industrial','truck','cargoTruck','tanker','streetBike','courierBike','cruiserBike','offroadBike','policeBike','trike','airTaxi','airSedan','airVan','airBus','policeVTOL','boat','tug','ferry'])assert(P.vehicles.meshes[k],k);
  for(const [k,m] of Object.entries(P.vehicles.meshes))for(const w of m.wheels||[]){near(w[1],w[3],1e-6,k);assert(Math.abs(w[0])+w[4]/2<=m.s[0]/2+.12,k+' wheel sticks out');}
  for(const k of ['drone','droneHostile','guard','guardHeavy','service','turret','dog','cat','rat','gull'])assert(P.creatures.meshes[k],k);
  assert(Object.keys(P.weapons.meshes).length>=35);
});
test('wardrobe: deterministic, only existing garments, always dressed, colours in tune',()=>{
  const seen=new Set(),seenFaces=new Set();for(let i=0;i<1500;i++){const w=M.wardrobe('p'+i,{role:i%7?'':'cuisinier'});if(i<40)assert.deepEqual(w,M.wardrobe('p'+i,{role:i%7?'':'cuisinier'}));
    if(w.full){assert(LK.BODIES.includes(w.full.body));continue;}const n=w.items.map(q=>q.mesh.slice(2));for(const q of w.items)assert(P.people.meshes[q.mesh],q.mesh);
    assert(n.some(k=>['tee','shirt','hoodie','jacket','coat','blazer','hivis'].includes(k)));assert(n.some(k=>['jeans','wide','cargo','skirt','leggings'].includes(k)));assert(n.some(k=>['sneakers','boots'].includes(k)));if(n.includes('skirt'))assert(n.includes('leggings'));
    assert(w.scale>.9&&w.scale<1.1);
    const face=w.items.filter(q=>/^[AB]-face\d$/.test(q.mesh));assert(face.length===1||n.includes('helmet'),'one sculpted face');for(const q of face){assert.equal(q.mesh[0],w.rig);seenFaces.add(q.mesh);}if(w.hair&&!n.includes('helmet'))assert(M.LOCAL_HAIR.includes(w.hair),w.hair);seen.add(JSON.stringify([w.name,n,w.skin,w.dye?.name,w.face,w.hair]));}
  assert.equal(seenFaces.size,10);assert(seen.size>900,'variety '+seen.size);for(const o of M.OUTFITS)assert(LK.harmony([o[1],o[2],o[3]]),o[0]);
});
test('wardrobe: works while faces are still loading and dresses the police and opponents for their role',()=>{
  const w=M.wardrobe('x',{from:[]});assert.equal(w.face,null);assert(w.items.length>4);
  const p=M.wardrobe('x',{kind:'police',unitType:'intervention'});assert(p.items.some(q=>q.mesh.endsWith('helmet'))&&!p.weapon);assert.equal(M.wardrobe('x',{kind:'garde',role:'sniper'}).weapon,'sniper');
});
test('two-bone reach: hits the target, keeps bone lengths, stretches at most to full length',()=>{
  const make=()=>[M.place(0,0,1,0),M.place(0,.3,1,0),M.place(0,.58,1,0)],p=m=>[m[3],m[7],m[11]],len=(a,b)=>Math.hypot(...p(a).map((v,i)=>v-p(b)[i]));
  for(const t of [[.2,.8,.3],[0,.6,.1],[-.3,1.2,.2],[2,1,0]]){const q=make();M.reach(q,0,1,2,t,[0,-1,.2]);near(len(q[0],q[1]),.3,1e-6);near(len(q[1],q[2]),.28,1e-6);const d=Math.hypot(t[0],t[1]-1,t[2]);if(d<.57)near(Math.hypot(...p(q[2]).map((v,i)=>v-t[i])),0,1e-6);}
});
test('stage: draws every kind, mutates no game object, forgets what left',()=>{
  const clips={};{const b=fs.readFileSync(path.join(art,'clips.s79')),c=EN.parseModel(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));for(const [k,q] of Object.entries(c.clips))clips[k]={...q,q:c.data['q_'+k],p:c.data['p_'+k]};}
  for(const r of Object.values(P.people.rigs)){r.inverse=Float32Array.from(r.inverse);r.offsets=Float32Array.from(r.offsets);}
  const s=M.stage({packs:P,clips,heads:new Map()}),freeze=o=>Object.freeze(o);s.begin({dt:.05,eye:[0,1.7,0],night:1});
  const pose={right:[1,0,0],up:[0,1,0],forward:[0,0,1],x:4,height:.2,z:6};
  assert(s.vehicle(freeze({id:'v',kind:'sedan',x:4,z:6,heading:0,speed:5,paint:[.5,.1,.1]}),pose,{driven:true}));assert(s.vehicle(freeze({id:'m',kind:'streetBike',x:4,z:9,heading:0,speed:5}),pose));assert(s.vehicle(freeze({id:'u',kind:'inconnu',x:1,z:9,heading:0}),null));
  assert(s.person(freeze({id:'n',x:1,z:4,heading:1}),0));for(const q of [{id:'r1',kind:'policeDrone'},{id:'r2',kind:'security'},{id:'r3',kind:'maintenance'},{id:'r4',v32Enemy:true,v32Role:'rifle',state:'attack'},{id:'r5',v32Enemy:true,v32Role:'heavy'},{id:'r6',v32Enemy:true,v32Role:'turret'}])assert(s.robot(freeze({x:2,z:5,heading:0,...q}),0));
  for(const kind of ['dog','cat','rat','gull'])assert(s.animal(freeze({id:kind,kind,x:1,z:3,heading:0}),0));const tip=s.weapon('pistol',{x:0,y:1.7,z:0,yaw:0,pitch:0},{});assert(tip[0]<0&&tip[2]>.3,'right of the picture is -x when facing +z');assert.equal(s.weapon('absente',{x:0,y:0,z:0,yaw:0,pitch:0},{}),null);
  const f=s.take();assert(f.beams.length>=2&&f.beams.length<=6);assert.equal(f.blobs.length%10,0);for(const q of f.list){assert([...q.root].every(Number.isFinite),q.name);assert([...q.bones].every(Number.isFinite),q.name);}
  const n=s.size;assert(n>10);for(let i=0;i<1300;i++)s.begin({dt:.016,eye:[0,1.7,0]});assert.equal(s.size,0);
});
test('sea: distance to shore grows seawards, tiles cover the water once and stop at the budget, wind raises the waves',()=>{
  const g={cols:41,rows:21,step:25,x:0,z:0,heights:Float32Array.from({length:41*21},(_,i)=>i%41<10?0:3)},f=W.field(g);assert(f.wet>0);assert(f.dist[0]>f.dist[8]);assert.equal(f.dist[20],0);assert(!W.hasWater(f,600,100,700,200));assert(W.hasWater(f,20,100,60,160));
  const q=W.nodes(f,[100,3,200],{min:8});assert(q.length>30);const seen=new Set();for(let i=0;i<q.length;i+=3){const k=q[i]+'/'+q[i+1]+'/'+q[i+2];assert(!seen.has(k));seen.add(k);}assert(W.nodes(f,[100,3,200],{min:1,max:40}).length<=120);
  const lo=W.strength(3),hi=W.strength(18);assert(hi.height>lo.height*3&&hi.slope>lo.slope);assert(W.strength(18,true).height<hi.height);
  const w=W.waves(180);assert.deepEqual(w,W.waves(180));near([...w.wave].reduce((t,v,i)=>t+(i%4===2?v*v/2:0),0),1,1e-3,'unit variance');for(const o of w.omega)near(o*W.LOOP/(2*Math.PI)%1,Math.round(o*W.LOOP/(2*Math.PI)%1),1e-3,'loops without a jump');
});
test('skiff: carries whoever the game puts on the water, same boat for the same person, no game state',()=>{
  const s=M.stage({packs:P,clips:{},heads:new Map()});s.begin({dt:.05,eye:[0,1.7,0],night:0});const lift=s.afloat('p1',3,4,-.1,.5);assert(lift>.1&&lift<.3,'deck '+lift);
  const a=s.take().list.filter(q=>q.name==='skiff');assert.equal(a.length,1);s.begin({dt:.05,eye:[0,1.7,0],night:0});s.afloat('p1',9,9,-.1,0);assert.deepEqual([...s.take().list.find(q=>q.name==='skiff').pal],[...a[0].pal]);
});
test('garments: a hanging coat tail follows the hips and legs, never a forearm',()=>{
  for(const k of ['A-coat','B-coat']){const m=P.people.meshes[k],v=P.people.data.v,D=new DataView(v.buffer,v.byteOffset);let low=0;for(let i=m.v[0];i<m.v[0]+m.v[1];i++){const o=i*16,at=j=>m.o[j]+D.getUint16(o+j*2,true)/65535*m.s[j];if(at(1)>.7||Math.abs(at(0))>.2)continue;low++;for(const [j,w] of [[v[o+11],v[o+13]],[v[o+12],255-v[o+13]]])assert(w<8||j<9||j>15,k+' joint '+j);}assert(low>50,k);}
});
test('sculpted hair is fitted to the skull of every styled head',()=>{
  const M=require('../../src/v79/city-models.js'),E=require('../../src/v79/venue-engine.js'),LK=require('../../src/v79/venue-look.js'),fs=require('node:fs'),path=require('node:path'),D=path.join(__dirname,'../../art/models'),load=n=>{const b=fs.readFileSync(path.join(D,n));return E.parseModel(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));};
  const rigs=load('city-people.s79').rigs;for(const n of LK.MODELS){const h=M.headOf(load(n+'.s79'));for(const k in rigs){const rig=rigs[k],a=M.jointAt(rig.inverse,rig.head),I=M.fitHair(rig,h),J=h.skel.inverse,o=rig.head*12;
    // sommet du crâne de sculpture → sommet du crâne d'accueil (17,7 cm au-dessus de l'articulation), à 1,5 cm près
    const p=[a[0],a[1]+.228,a[2]+.018],q=[0,1,2].map(r=>I[o+r*4]*p[0]+I[o+r*4+1]*p[1]+I[o+r*4+2]*p[2]+I[o+r*4+3]),w=[h.headAt[0],h.headAt[1]+.177,h.headAt[2]+h.capZ],e=[0,1,2].map(r=>J[o+r*4]*w[0]+J[o+r*4+1]*w[1]+J[o+r*4+2]*w[2]+J[o+r*4+3]);
    assert(Math.hypot(...q.map((v,i)=>v-e[i]))<.015,n+' '+k);}}});

test('sculpted faces and cuts: present for both rigs, every facial material modelled',()=>{
  for(const rig of ['A','B']){for(let n=1;n<=5;n++){const m=P.people.meshes[`${rig}-face${n}`];assert(m,rig+n);const slots=new Set(),{v}=P.people.data;for(let q=m.v[0];q<m.v[0]+m.v[1];q++)slots.add(v[q*16+6]);
      for(const s of ['skin','paint','white','eye','dark','hair'])assert(slots.has(['paint','second','trim','glass','metal','tyre','rim','head','tail','blue','amber','dark','neon','white','gold','wood','skin','clothA','clothB','leather','sole','hair','eye','lens'].indexOf(s)),`${rig}${n} ${s}`);}
    for(const c of M.LOCAL_HAIR)assert(P.people.meshes[`${rig}-${c}`],rig+c);}
});
