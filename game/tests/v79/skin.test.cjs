'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),K=require('../../src/v79/skin-runtime.js'),X=require('../../src/v79/spaces-runtime.js'),M=require('../../src/v79/city-matter.js'),A=require('../../src/v79/arsenal-runtime.js');
test('finishes: known patterns, four colours, a game price or a deed, English names',()=>{
  assert(K.SKINS.length>=30);assert.equal(new Set(K.SKINS.map(s=>s.id)).size,K.SKINS.length);assert.equal(new Set(K.SKINS.map(s=>s.name)).size,K.SKINS.length);
  for(const s of K.SKINS){assert(s.k>0&&M.PATTERNS[s.k]===s.pattern,s.id);assert.equal(s.pal.length,4);assert(s.pal.every(c=>/^#[0-9a-f]{6}$/.test(c)),s.id);assert(s.price>0!==!!s.deed);if(s.deed)assert(K.DEEDS[s.deed]);assert(X.EN[s.name],s.name);}
  assert.equal(new Set(K.SKINS.map(s=>s.pattern)).size,M.PATTERNS.length-1,'every pattern is used');});
test('finishes: a forged or prototype record gives nothing',()=>{
  assert.deepEqual(K.normalize(null),{v:1,own:[],arm:{},car:{}});
  assert.deepEqual(K.normalize({v:1,own:['damas','damas','constructor','libre','x'],arm:{'bx-orage':'damas','<b>':'damas',pistol:'toString'},car:[]}),{v:1,own:['damas'],arm:{'bx-orage':'damas'},car:{}});
  const r=K.normalize({v:1,own:['damas']});assert(K.owns(K.BY.damas,r,{}));assert(!K.owns(K.BY.houle,r,{}));assert(!K.owns(K.BY.vainqueur,r,{speed79:{wins:2}}));assert(K.owns(K.BY.vainqueur,r,{speed79:{wins:3}}));for(const k in K.DEEDS)assert.equal(K.DEEDS[k][1]({}),false,k);});
test('alternative weapons: own list, each with a described trade-off, English text and a fallback silhouette',()=>{
  assert.equal(A.ALT_DEFS.length,12);const C=require('../../src/v79/combat-runtime.js');
  for(const w of A.ALT_DEFS){assert(w.id.startsWith('alt-')&&!A.WEAPON_IDS.includes(w.id));assert(K.ALT[w.id]&&X.EN[K.ALT[w.id]],w.id);assert(C.SIL_IDS.includes(w.sil),w.sil);assert(w.price>=300&&w.price<=1700);assert(w.damage>0&&w.mag>0&&w.range>0);assert(['semi','auto','précision','pompe','impulsion','mêlée','non-létal'].includes(w.kind));}
  /* aucune arme alternative ne domine en tout une arme de la bible du même genre */
  for(const w of A.ALT_DEFS)for(const b of A.WEAPON_DEFS.filter(b=>b.kind===w.kind&&b.price>=w.price)){const better=w.damage>=b.damage&&w.mag>=b.mag&&w.rate<=b.rate&&w.reload<=b.reload&&w.range>=b.range;assert(!better,w.id+' domine '+b.id);}});
test('materials and Ultra: nine layers, balanced shaders, Ultra is only ever a deliberate choice',()=>{
  const City=require('../../src/v79/city-runtime.js'),E=require('../../src/v79/city-engine.js');assert.equal(M.LAYERS.length,9);for(const k in M.GLSL){const s=M.GLSL[k];for(const [a,b] of ['{}','()'])assert.equal(s.split(a).length,s.split(b).length,k+a);}
  assert(City.QUALITIES.includes('ultra')&&City.LABEL.ultra);assert(!City.LADDER.some(q=>JSON.stringify(q).includes('ultra')));assert.deepEqual(City.normalize({quality:'ultra'}),{v:1,quality:'ultra'});
  const Q=E.QUALITY||E.QUALITIES;assert(Q?.ultra?.mirror>0&&Q.haute.mirror===0&&Q.basse.soft===0);});
