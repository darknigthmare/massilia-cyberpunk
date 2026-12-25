'use strict';
// Modular characters: parts, dyes, outfits, worn accessories. Pure parts, run in Node.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const GAME=path.join(__dirname,'../..'),SRC=path.join(GAME,'src/v79'),MODELS=path.join(GAME,'art/models');
const EN=require(path.join(SRC,'venue-engine.js')),L=require(path.join(SRC,'venue-look.js')),W=require(path.join(SRC,'venue-wear.js')),V=require(path.join(SRC,'venue-runtime.js')),P=require(path.join(SRC,'places-runtime.js')),I=require(path.join(SRC,'i18n-runtime.js'));
const load=n=>{const b=fs.readFileSync(path.join(MODELS,n+'.s79'));return EN.parseModel(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));};
const M=Object.fromEntries(L.MODELS.map(id=>[id,load(id)])),marks=Object.fromEntries(L.MODELS.map(id=>[id,W.measure(M[id])])),rooms=V.ROOMS.map(k=>[V.STAFF[k].model,...V.CAST.filter(c=>c.room===k).map(c=>c.id)]);

test('every character splits into body, face and hair that add up to the whole at each level of detail',()=>{
  assert.equal(L.MODELS.length,13);
  for(const id of L.MODELS){const m=M[id];assert(fs.existsSync(path.join(MODELS,id+'-mask.webp')),id);
    m.lods.forEach(([o,n],l)=>{let at=o;for(const [a,k] of m.parts[l]){assert.equal(a,at,id);assert(k>0&&k%3===0);at+=k;}assert.equal(at,o+n,id);});
    for(const k of ['cap','capFront','neck']){const [o,n]=m[k];assert(n>0&&o+n<=m.data.index.length,id+k);}
    for(const k of ['skin','hair','a','b'])assert(m.look[k].every(v=>v>0&&v<1),id+k);}
});
test('no shoe follows the other foot (narrow stance models)',()=>{
  for(const id of ['gothic-lolita','sweet-lolita','jirai-kei','gyaru']){const m=M[id],D=m.data;for(let i=0;i<D.pos.length/4;i++){if(m.boxO[1]+D.pos[i*4+1]/65535*m.boxS[1]>=.3)continue;let l=0,r=0;for(let k=0;k<4;k++)if(D.weights[i*4+k]){const n=m.joints[D.joints[i*4+k]];if(/^Left/.test(n))l++;if(/^Right/.test(n))r++;}assert(!(l&&r),id+' '+i);}}
});
test('crossing: only compatible parts, each piece drawn once, a cap and a neck where parts meet',()=>{
  assert(!L.compatible('emi','visual-kei','yuki'));assert(L.compatible('visual-kei','visual-kei','visual-kei'));assert(!L.compatible('ouji','emi','sweet-lolita'));assert(!L.compatible('x','emi','emi'));
  let n=0;for(const b of L.MODELS)for(const f of L.FACES)for(const h of L.options(b,f)){n++;for(const lod of [0,1,2]){const q=L.pieces({...L.signature(b),face:f,hair:h},id=>M[id],lod);
    if(b===f&&f===h)assert.equal(q.length,1);else{assert(q.length>=3);assert.equal(new Set(q.map(x=>x.id+x.range)).size,q.length);if(f!==b)assert(q.some(x=>x.range===M[f].neck));if(h!==f)assert(q.some(x=>x.range===M[f].cap));}}}
  assert(n>1200,'combinations '+n);
});
test('colour rule: neutrals are free, neighbours and opposites pass, a jarring pair is refused',()=>{
  assert(L.harmony(['#17151a','#e6dfd2','#c22f7f']));assert(L.harmony(['#2747a5','#35b9b4']));assert(!L.harmony(['#d02020','#20c020']));assert(!L.harmony(['#e0533f','#7fb344']));assert.equal(L.harmony([null,'#ffffff']),true);
});
test('dyes: named techniques, never only plain, two readable colours; every outfit has a choice',()=>{
  const by=k=>new Set(L.DYES.map(d=>d[k]));assert.equal(by('name').size,L.DYES.length);assert(L.DYES.length>=36);assert.equal(by('tech').size,8);assert(L.DYES.filter(d=>d.tech==='uni').length<L.DYES.length/3);
  for(const d of L.DYES){assert(L.TECH[d.tech]);assert.equal(!!d.second,d.tech!=='uni',d.name);if(d.second){const a=L.tone(d.root),b=L.tone(d.second);assert(Math.abs(a.l-b.l)+Math.abs(a.c-b.c)>.06||Math.abs(a.h-b.h)>25,d.name);}}
  for(const b of L.BODIES)for(const c of L.COLORS[b]){for(const h of L.MODELS)assert(L.dyesFor(b,c,h).length>=4,b+c[0]);for(const d of L.dyesFor(b,c))assert(L.TASTE[b].includes(d.family));if(c[3])assert(L.WEAVES[c[3]]&&/^#/.test(c[4]),c[0]);}
});
test('random but coherent: 6000 visitors, all compatible, tasteful, in tune, repeatable; every skin tone on every face',()=>{
  const skins={};for(let i=0;i<6000;i++){const from=rooms[i%2],v=L.visitor(i,from);assert.deepEqual(v,L.visitor(i,from));for(const k of ['body','face','hair'])assert(from.includes(v[k]));
    assert(L.compatible(v.body,v.face,v.hair));assert(L.TASTE[v.body].includes(v.dye.family));assert(L.matches(v.dye,v.color)||L.dyesFor(v.body,v.color).every(d=>!L.matches(d,v.color)),v.dye.name+' / '+v.name);
    assert(v.extras.length<=2);assert.equal(new Set(v.extras.map(e=>L.EXTRAS[e.kind].at)).size,v.extras.length);for(const e of v.extras)assert(L.wearable(e.kind,v.body,v.face,v.hair));(skins[v.face]??=new Set()).add(v.skin);}
  for(const [f,s] of Object.entries(skins))assert.equal(s.size,L.SKINS.length,f);
  for(const from of rooms)for(let d=0;d<200;d++){const c=L.crowd('jour'+d,6,from);assert.equal(c.length,6);assert.equal(new Set(c.map(v=>v.body+v.name)).size,6);}
});
test('named guests keep their face and skin; first day is the signature outfit',()=>{
  for(const c of V.CAST){assert.equal(L.outfit(c.id,0).name,'signature');const s=new Set();for(let n=1;n<=20;n++){const o=L.outfit(c.id,n,rooms.find(r=>r.includes(c.id)));assert.equal(o.face,c.id);assert.equal(o.body,c.id);assert.equal(o.skin,null);s.add(JSON.stringify(o));}assert(s.size>=16,c.id);}
});
test('worn accessories fit every head: finite, light, on one joint, close to the wearer',()=>{
  assert.deepEqual(Object.keys(W.KINDS).sort(),Object.keys(L.EXTRAS).sort());
  for(const id of L.MODELS){const k=marks[id];assert(k.nose[1]>.03&&k.nose[1]<.1&&k.nose[2]>.08&&k.nose[2]<.17,id);assert(k.wrists.every(w=>w.r<.2));
    for(const kind of Object.keys(W.KINDS)){const m=W.build(kind,k,k,k),D=m.data;assert(m.lods[0][1]/3<1700,kind);assert(D.index.every(i=>i<D.pos.length/4));assert([...m.boxO,...m.boxS].every(Number.isFinite));
      if(W.KINDS[kind].on!=='body')assert(m.boxS.every(v=>v<.45)&&Math.abs(m.boxO[1]+m.boxS[1]/2-k.head[1]-.1)<.25,id+kind);for(let i=0;i<D.weights.length;i+=4)assert.equal(D.weights[i],255);}}
});
test('visitors stand clear of furniture, points, guests and walks',()=>{
  for(const k of V.ROOMS){const d=P.INTERIORS.find(q=>q.id===k),plan=P.layout(d,12);assert.equal(V.CROWD[k].length,6);
    for(const [i,[x,z]] of V.CROWD[k].entries()){assert(Math.abs(x)<d.w/2-1&&Math.abs(z)<d.h/2-1);for(const s of plan.solids)assert(Math.abs(x-s.x)>s.w/2+.35||Math.abs(z-s.z)>s.d/2+.35,`${k} ${i} ${s.tag}`);for(const p of plan.points)assert(Math.hypot(x-p.x,z-p.z)>1,`${k} ${i} ${p.key}`);
      V.CROWD[k].forEach(([a,b],j)=>{if(i!==j)assert(Math.hypot(x-a,z-b)>1);});for(const c of V.CAST.filter(c=>c.room===k)){const S=c.walk?c.walk.map((a,n)=>[a,c.walk[(n+1)%c.walk.length]]):[[[c.x,c.z],[c.x,c.z]]];for(const [a,b] of S)for(let t=0;t<=30;t++)assert(Math.hypot(x-a[0]-(b[0]-a[0])*t/30,z-a[1]-(b[1]-a[1])*t/30)>1,`${k} ${i} ${c.id}`);}}}
});
test('sources: no storage, no chance, no parent anchor; spoken lines exist in English',()=>{
  for(const n of ['venue-look','venue-wear']){const s=fs.readFileSync(path.join(SRC,n+'.js'),'utf8');for(const bad of ['localStorage','Math.random','fetch(','function interact(','function nearest(','</script'])assert(!s.includes(bad),n+bad);}
  globalThis.__SOMA_I18N79__=I;const {dict}=require(path.join(SRC,'i18n-en-venue.js')),src=fs.readFileSync(path.join(SRC,'venue-runtime.js'),'utf8'),lines=[...src.match(/const STYLE=\[(.*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);assert.equal(lines.length,3);for(const s of [...lines,'Proposer un autre style'])assert(dict[s],s);
});
