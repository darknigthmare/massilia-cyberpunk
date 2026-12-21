'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const bb=require('../../src/v79/billboards-runtime.js');
const codex=require('../../src/v79/codex-runtime.js');
const GAME=path.resolve(__dirname,'../..');
const manifest=JSON.parse(fs.readFileSync(path.join(GAME,'art/illustrations/manifest.json'),'utf8'));

function freshBillboards(){const k=require.resolve('../../src/v79/billboards-runtime.js');delete require.cache[k];const B=require(k);delete require.cache[k];return B;}

test('catalogue matches manifest.json and the Codex',()=>{
  for(const f of codex.factions){assert.equal(bb.AFFICHES[f.district],f.poster);assert.equal(bb.FACTION[f.poster],f.faction);}
  // Pictures of registered pools (Passage Hikari) are checked by their owner's tests.
  const own=k=>manifest[k].district!=='Passage Hikari';
  const pubs=Object.keys(manifest).filter(k=>manifest[k].kind==='pub'&&own(k)).sort();
  assert.deepEqual(bb.PUBS.map(p=>p.image).sort(),pubs);
  for(const p of bb.PUBS){
    const f=codex.factions.find(f=>f.district===p.district);assert.equal(manifest[p.image].district,f.place);
    assert.equal(bb.FACTION[p.image],manifest[p.image].faction);
  }
  const counters=Object.keys(manifest).filter(k=>manifest[k].kind==='contre-pub'&&own(k));
  assert.deepEqual(Object.entries(bb.COUNTER).sort(),counters.map(k=>[manifest[k].counters||manifest[k].base,k]).sort());
  for(const id of [...Object.values(bb.AFFICHES),...pubs,...counters])
    assert(fs.existsSync(path.join(GAME,'art/illustrations',manifest[id].file)),id);
});

test('kinds, aspect fit and district choice',()=>{
  assert.equal(bb.kindOf('pub-marche-lacydon'),'pub');assert.equal(bb.kindOf('contrepub-cyberdeck-cortex'),'pub');
  assert.equal(bb.kindOf('affiche-cellule-null'),'affiche');assert.equal(bb.kindOf('contrepub-soma-concessions'),'affiche');
  // Vertical counter-ads painted over a faction affiche (explicit list), the others are landscape ads.
  for(const c of ['contrepub-directoire-euromed','contrepub-maison-dif']){assert.equal(bb.kindOf(c),'affiche',c);
    const f=bb.fit(c,3,3);assert(Math.abs(f.w/f.h-2/3)<1e-9,c);}
  assert.deepEqual([...bb.POSTER_COUNTERS].sort(),Object.entries(bb.COUNTER).filter(([b])=>b.startsWith('affiche-')).map(([,c])=>c).sort());
  for(const c of ['contrepub-noyau-venus','contrepub-euromed-recrutement','contrepub-neutralisation'])assert.equal(bb.kindOf(c),'pub',c);
  // Art wave ads: district pools and counter-ads.
  assert.deepEqual(['pub-garage-azur','pub-tram-phoceen','pub-taxi-azur','pub-zinc-lacydon','pub-salle-des-bornes'].map(i=>bb.PUBS.find(p=>p.image===i)?.district),Array(5).fill('port'));
  assert.deepEqual(['pub-euromed-recrutement','pub-neutralisation'].map(i=>bb.PUBS.find(p=>p.image===i)?.district),['corniche','corniche']);
  assert.deepEqual(['pub-sodium-recharge','pub-permanence-recours'].map(i=>bb.PUBS.find(p=>p.image===i)?.district),['couronne','couronne']);
  assert.equal(Object.keys(bb.COUNTER).length,24);
  for(const [base,c] of Object.entries(bb.COUNTER))assert(bb.FACTION[base]&&/^contrepub-/.test(c),base);
  const a=bb.fit('affiche-cellule-null',1.886,2.34);assert(Math.abs(a.w/a.h-2/3)<1e-9&&a.h<=2.34+1e-9&&a.w<=1.886);
  const p=bb.fit('pub-marche-lacydon',1.19,1.37);assert(Math.abs(p.w/p.h-1.5)<1e-9&&p.w<=1.19+1e-9);
  assert.equal(bb.afficheFor('station','x'),'affiche-cellule-null');
  assert(bb.afficheFor('relais','x').startsWith('affiche-'));
  // Each district draws a stable ad from its own pool.
  for(const d of ['port','corniche','couronne','velours','forge','if','calanques','station']){
    const own=bb.PUBS.filter(p=>p.district===d).map(p=>p.image);assert(own.length>=2,d);
    assert(own.includes(bb.pubFor(d,'s')),d);
  }
  assert.equal(bb.pubFor('forge','k'),bb.pubFor('forge','k'));
});

test('kiosk faces follow the native narrativeKiosk geometry',()=>{
  const zone={id:'z',w:80,h:60,district:'station'},hw=40-4.6,hh=30-4.6;
  const south=bb.kioskFace(zone,{id:'z-poster-0',type:'poster',x:3,z:-hh});
  assert.deepEqual([south.nx,south.nz],[0,1]);assert(Math.abs(south.z-(-hh+.21))<1e-9);
  assert(Math.abs(south.w-2.3*.82)<1e-9&&Math.abs(south.h-3.25*.72)<1e-9&&south.y0===.22);
  assert.deepEqual(['nx','nz'].map(k=>bb.kioskFace(zone,{id:'a',type:'poster',x:1,z:hh})[k]),[0,-1]);
  assert.deepEqual(['nx','nz'].map(k=>bb.kioskFace(zone,{id:'a',type:'feed',x:-hw,z:2})[k]),[1,0]);
  assert.deepEqual(['nx','nz'].map(k=>bb.kioskFace(zone,{id:'a',type:'poster',x:hw,z:2})[k]),[-1,0]);
  assert.equal(bb.kioskFace(zone,{id:'a',type:'poster',x:0,z:0}),null);
  const fb=bb.kioskFace(zone,{id:'z-poster-fallback',type:'poster',x:5,z:5});assert.deepEqual([fb.nx,fb.nz],[0,-1]);
  assert.equal(bb.kioskFace(zone,{id:'z-readable-fallback',type:'readable',x:5,z:5}),null);
});

test('conceptual zone: posters get the faction affiche, feeds an ad; panels stay inside the kiosk face',()=>{
  const zone={id:'station-exterior',w:80,h:60,district:'station',narrativeInteractables:[
    {id:'p0',type:'poster',x:3,z:-25.4,contentId:'poster-x'},{id:'f',type:'feed',x:35.4,z:2},
    {id:'r',type:'readable',x:-35.4,z:1},{id:'odd',type:'poster',x:1,z:1}]};
  const {list,skipped}=bb.conceptualBillboards(zone);
  assert.deepEqual(skipped,['odd']);assert.equal(list.length,2);
  const [poster,feed]=list;
  assert.equal(poster.baseImage,'affiche-cellule-null');assert.equal(poster.posterId,'poster-x');
  assert(bb.kindOf(feed.baseImage)==='pub');
  for(const b of list){assert(b.panel.w<=b.frame.w&&b.panel.h<=b.frame.h);
    assert(b.panel.y-b.panel.h/2>=b.frame.y0&&b.panel.y+b.panel.h/2<=b.frame.y0+b.frame.h);}
});

test('wall spots: outward normals toward a nearby road, spread apart, deterministic',()=>{
  const sq=(x,z,s)=>[[x,z],[x+s,z],[x+s,z+s],[x,z+s],[x,z]];
  const polygons=[{id:'a',ring:sq(-40,0,20)},{id:'b',ring:sq(10,0,20)},{id:'far',ring:sq(-40,-60,10)}];
  const roads=[{x:0,z:-4,length:120,angle:0,width:6}]; // along x, just south of a and b
  const spots=bb.wallSpots(polygons,roads,{w:250,h:250},'cell');
  assert.equal(spots.length,2);
  for(const s of spots){assert.deepEqual([s.nx,s.nz].map(v=>Math.round(v)),[0,-1]);assert(Math.abs(s.z)<1e-9);}
  assert.deepEqual(bb.wallSpots(polygons,roads,{w:250,h:250},'cell'),spots);
  assert.equal(new Set(spots.map(s=>s.building)).size,2);
  assert.deepEqual(bb.wallSpots(polygons,[],{w:250,h:250},'cell'),[]);
});

test('overlays sit above street level on the ground altitude, with no collider data',()=>{
  const sq=(x,z,s)=>[[x,z],[x+s,z],[x+s,z+s],[x,z+s],[x,z]];
  const zone={id:'geo:V52-MC-1',w:250,h:250,district:'station'};
  const list=bb.overlayBillboards(zone,[{id:'a',ring:sq(-40,0,20)},{id:'b',ring:sq(10,0,20)}],
    [{x:0,z:-4,length:120,angle:0,width:6}],()=>6.5);
  assert.equal(list.length,2);
  for(const b of list){assert.equal(b.source,'overlay');assert(b.panel.y-b.panel.h/2>=6.5+3.4-1e-9);
    assert(b.panel.z<0&&b.panel.z>-.3);assert(!('collider' in b));}
  assert.deepEqual(new Set(list.map(b=>bb.kindOf(b.baseImage))),new Set(['pub','affiche']));
});

test('quad faces the front normal with an unmirrored picture',()=>{
  const v=bb.quad({x:0,y:2,z:0,nx:0,nz:1,w:2,h:1});assert.equal(v.length,30);
  // Viewer at +z looking toward -z: their right is -x, so u=1 must be at x=-1.
  const at=(i)=>v.slice(i*5,i*5+5);assert.deepEqual(at(0),[1,1.5,0,1,1]);assert.deepEqual(at(1),[-1,1.5,0,0,1]);
  assert.equal(bb.facing({x:0,z:0,nx:0,nz:1},0,3),true);assert.equal(bb.facing({x:0,z:0,nx:0,nz:1},0,-3),false);
});

test('texture budget scales pictures down',()=>{
  assert.deepEqual(bb.scaled(1024,1536),{w:341,h:512});assert.deepEqual(bb.scaled(1536,1024),{w:512,h:341});
  assert.deepEqual(bb.scaled(200,100),{w:200,h:100});assert(bb.MAX_TEXTURES<=6);
});

test('the runtime declares no persistence and no collider',()=>{
  const s=bb.snapshot();assert.equal(s.newPersistenceDomain,false);assert.equal(s.colliders,0);
  assert.deepEqual(bb.list(),[]);assert.equal(bb.nearest(5),null);assert.equal(bb.setHacked('x',true),false);
});

test('an unknown ground altitude (NoData) drops the overlay instead of guessing',()=>{
  const sq=(x,z,s)=>[[x,z],[x+s,z],[x+s,z+s],[x,z+s],[x,z]];
  const zone={id:'geo:V52-MC-2',w:250,h:250,district:'port'};
  assert.deepEqual(bb.overlayBillboards(zone,[{id:'a',ring:sq(-40,0,20)}],[{x:0,z:-4,length:120,angle:0,width:6}],()=>null),[]);
});

test('pubsOnly overlays (conceptual box buildings) only carry ads',()=>{
  const sq=(x,z,s)=>[[x,z],[x+s,z],[x+s,z+s],[x,z+s],[x,z]];
  const zone={id:'couronne-exterior',w:250,h:250,district:'couronne'};
  const list=bb.overlayBillboards(zone,[{id:'a',ring:sq(-40,0,20)},{id:'b',ring:sq(10,0,20)}],
    [{x:0,z:-4,length:120,angle:0,width:6}],()=>0,{pubsOnly:true,max:2});
  assert.equal(list.length,2);assert(list.every(b=>bb.kindOf(b.baseImage)==='pub'));
  const couronne=bb.PUBS.filter(p=>p.district==='couronne').map(p=>p.image);
  assert(list.every(b=>couronne.includes(b.baseImage)));
});

test('registered pools: dense real cells within the texture budget, other districts unchanged',()=>{
  const B=freshBillboards();
  assert.throws(()=>B.registerCells(['x'],'nope'));
  assert.throws(()=>B.registerPool('demo',[{image:'pub-bail-eveil',faction:'x',title:'x'}]),'district ads cannot be re-registered');
  assert.throws(()=>B.registerPool('demo',[{image:'bad id',faction:'x',title:'x'}]));
  const entries=['a','b','c','d','e','f','g'].map(k=>({image:'pub-demo-'+k,faction:'Démo',title:'Publicité — Démo '+k+' · デモ'}));
  entries.push({image:'affiche-demo',faction:'Démo',title:'Affiche — Démo'});entries[0].counter='contrepub-demo-a';
  assert.equal(B.registerPool('demo',entries).length,8);
  assert.equal(B.COUNTER['pub-demo-a'],'contrepub-demo-a');assert.match(B.titleOf('pub-demo-b'),/デモ/);assert.equal(B.FACTION['affiche-demo'],'Démo');
  for(const d of ['port','station','relais'])assert(!/demo/.test(B.pubFor(d,'seed')),d);
  const pool=B.poolImages('demo','geo:V52-MC-55');
  assert.equal(pool.length,B.POOL_IMAGES);assert(B.POOL_IMAGES<B.MAX_TEXTURES,'one slot left for a hacked variant');
  assert.equal(new Set(pool).size,pool.length);assert.deepEqual(pool,B.poolImages('demo','geo:V52-MC-55'));assert.equal(B.poolImages('other','x'),null);
  assert.throws(()=>B.registerCells(['V52-MC-55'],'demo',8,{images:['pub-bail-eveil']}),'explicit picks come from the pool');
  assert.throws(()=>B.registerCells(['V52-MC-55'],'demo',8,{images:entries.slice(0,6).map(e=>e.image)}),'at most POOL_IMAGES');
  B.registerCells(['V52-MC-55'],'demo',8,{images:['pub-demo-a','affiche-demo'],exclude:['b3']});
  assert.deepEqual(B.cells()['V52-MC-55'],{pool:'demo',max:8,images:['pub-demo-a','affiche-demo'],exclude:['b3']});
  // District pictures can be grouped in a base pool (dominant faction of a sector), never mixed with unknown ones.
  assert.throws(()=>B.registerBasePool('f-null',['pub-demo-a']),'only district pictures');assert.throws(()=>B.registerBasePool('f null',['pub-cles-null']));
  assert.deepEqual(B.registerBasePool('f-null',['affiche-cellule-null','pub-cles-null','pub-cles-null']),['affiche-cellule-null','pub-cles-null']);
  B.registerCells(['V52-MC-14'],'f-null',4,{images:['affiche-cellule-null','pub-cles-null']});
  assert.equal(B.unregisterCells(['V52-MC-14','V52-MC-55'],'f-null'),1,'cells of another pool are kept');
  assert.equal(B.cells()['V52-MC-14'],undefined);assert.equal(B.cells()['V52-MC-55'].pool,'demo');
  // Walls along a street: 8 long walls spread apart.
  const polys=[],roads=[];
  for(let i=0;i<8;i++){const x=-105+i*30;polys.push({id:'b'+i,ring:[[x,0],[x+12,0],[x+12,10],[x,10],[x,0]]});}
  roads.push({x:0,z:-4,length:240,angle:0,width:6});
  const list=B.overlayBillboards({id:'geo:V52-MC-55',w:250,h:250,district:'station'},polys,roads,()=>12,{max:8,images:pool});
  assert(list.length>=6,'dense layout');assert(new Set(list.map(i=>i.baseImage)).size<=B.POOL_IMAGES);
  assert(list.every(i=>pool.includes(i.baseImage)&&i.panel.y-i.panel.h/2>=12+3.4-1e-9));
});
