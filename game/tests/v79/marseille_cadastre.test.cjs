'use strict';
// Lot 31 : cadastre public. Fichiers livrés et fonctions pures.
const {test}=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const C=require('../../src/v79/marseille-cadastre.js'),DIR=path.join(__dirname,'../../art/marseille/cadastre'),index=JSON.parse(fs.readFileSync(path.join(DIR,'index.json')));
const cell=id=>C.decode(JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(DIR,id+'.json.gz')))));
const area=r=>Math.abs(r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-q[0]*p[1];},0)/2);
test('plan livré : source, date, licence et une fiche par cellule annoncée',()=>{
  assert.equal(index.schema,'soma-v79/marseille-cadastre/1');assert.match(index.date,/^\d{4}-\d\d-\d\d$/);assert.match(index.source,/DGFiP/);assert.equal(index.license,'Licence Ouverte 2.0');assert.match(index.note,/pas un bornage/);
  const files=fs.readdirSync(DIR).filter(f=>f.endsWith('.gz')).map(f=>f.split('.')[0]).sort();assert.deepEqual(files,Object.keys(index.cells).sort());assert.ok(files.length>600);
  for(const id of files.filter((_,i)=>i%80===0))assert.equal(cell(id).length,index.cells[id]);
});
test('surface dessinée et contenance déclarée concordent',()=>{
  const list=cell('V52-MC-33').filter(p=>p.area>60),gap=list.map(p=>Math.abs(p.rings.reduce((s,r,i)=>s+(i?-1:1)*area(r),0)-p.area)/p.area).sort((a,b)=>a-b);
  assert.ok(list.length>50);assert.ok(gap[gap.length>>1]<.05,'écart médian '+gap[gap.length>>1]);
});
test('parcelle sous un point, trou compris',()=>{
  const [p]=C.decode([['13201','807','A','0012',96,[[0,0,100,0,0,100,-100,0],[40,40,20,0,0,20,-20,0]]]]);
  assert.equal(C.has(p,1,1),true);assert.equal(C.has(p,5,5),false,'cour exclue');assert.equal(C.has(p,11,5),false);assert.equal(C.find([p],2,8),p);assert.equal(C.label(p),'Section 807 A · parcelle 12');assert.equal(C.town(p.town),'Marseille 1er');assert.equal(C.area(50200),'50 200');
});
test('une limite commune n’est tracée qu’une fois et s’arrête au bord de la cellule',()=>{
  const two=C.decode([['13201','','A','1',1,[[0,0,100,0,0,100,-100,0]]],['13201','','A','2',1,[[100,0,100,0,0,100,-100,0]]]]);assert.equal(C.edges(two).length,7);
  assert.deepEqual(C.clip([100,0],[200,0]),[[100,0],[125,0]]);assert.equal(C.clip([130,0],[140,5]),null);
});
test('ruban posé sur le relief, interrompu où l’altitude est inconnue',()=>{
  const v=C.ribbon([[[0,0],[9,0]]],(x)=>x>7?null:x*.1,[1,2,2]);assert.equal(v.length,162*2);assert.ok(Math.abs(v[1]-.12)<1e-6);assert.equal(v[4],1);
});
