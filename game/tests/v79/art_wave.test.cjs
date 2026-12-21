'use strict';
// Every illustration id the v0.79 runtimes reference (billboards, places of the canon, interiors, squads, garage,
// characters and roles, bonds, facade textures) must exist in art/illustrations/manifest.json with its file.
// A missing picture never breaks a view (the runtimes drop the <img> or keep the untextured look); this test lists it.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const GAME=path.resolve(__dirname,'../..');
const ART=path.join(GAME,'art/illustrations');
const manifest=JSON.parse(fs.readFileSync(path.join(ART,'manifest.json'),'utf8'));
const src=f=>require(path.join(GAME,'src/v79',f));
const BB=src('billboards-runtime.js'),L=src('landmarks-runtime.js'),PL=src('places-runtime.js'),W=src('world-runtime.js'),
  G=src('garage-runtime.js'),P=src('people-runtime.js'),B=src('bonds-runtime.js');

function referenced(){
  const ids={
    billboards:[...Object.values(BB.AFFICHES),...BB.PUBS.map(p=>p.image),...Object.keys(BB.COUNTER),...Object.values(BB.COUNTER)],
    landmarks:[...L.LANDMARKS.map(l=>l.art),...Object.values(L.FACTIONS).flatMap(f=>[f.portrait,f.poster]),
      ...Object.keys(L.FACTIONS).map(d=>'logo-'+d),...Object.keys(L.STYLES).map(L.facadeId)],
    places:[...PL.INTERIORS.map(PL.interiorArt),...Object.values(PL.STAFF_ART),...PL.ACTS.map(PL.actArt)],
    world:W.SQUADS.flatMap(q=>[q.art,q.portrait]),
    garage:Object.values(G.PLACE_ART),
    people:[...P.CHARS.map(c=>c.portrait),...P.ROLES.map(r=>r.portrait)],
    bonds:P.CHARS.map(c=>B.bondArt(c,{f:B.CONFIG.scenes})),
  };
  for(const [k,v] of Object.entries(ids))ids[k]=[...new Set(v)];
  return ids;
}

test('the art wave ids are wired where they belong',()=>{
  const ids=referenced();
  assert.equal(ids.landmarks.filter(i=>/^lieu-/.test(i)).length,10);
  assert.equal(ids.landmarks.filter(i=>/^texture-facade-/.test(i)).length,6);
  assert.equal(ids.places.filter(i=>/^interieur-/.test(i)).length,6);
  assert.equal(ids.world.length,12);assert.equal(ids.people.filter(i=>/^pnj-\d\d$/.test(i)).length,36);
  assert.equal(ids.bonds.length,20);assert(ids.bonds.every(i=>/^lien-[a-z-]+$/.test(i)));
  assert.equal(Object.values(BB.COUNTER).length,23); // contrepub-citoyennete-premium refusée par le filtre du générateur
});

test('every image referenced by the v0.79 runtimes exists in manifest.json (missing ones are listed)',()=>{
  const missing=[];
  for(const [owner,list] of Object.entries(referenced()))for(const id of list){
    const m=manifest[id];if(!m||!fs.existsSync(path.join(ART,m.file)))missing.push(`${owner}: ${id}`);}
  assert.deepEqual(missing,[]);
});
