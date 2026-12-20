'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const atlas=require('../../src/v78/rade-atlas.js');
const html=fs.readFileSync(path.join(__dirname,'../../metropole-viewer-v77.html'),'utf8');
function script(id){
  const start=html.indexOf('<script id="'+id+'"');
  assert.ok(start>=0);
  return html.slice(html.indexOf('>',start)+1,html.indexOf('</script>',start));
}
const scope={};
vm.runInNewContext(script('viewer-geographic-core'),scope);
const rows=JSON.parse(script('soma-viewer-data')).territory.communes;
const {communes}=atlas.project(rows,scope.__SOMA_V53_CORE__.forward);

test('92 communes AMP, îles, trois départements et repères publics',()=>{
  const official=require('../../data/v69/territory.json');
  assert.equal(communes.length,92);
  assert.deepEqual(communes.map(c=>c.code).sort(),official.communes.map(c=>c.code).sort());
  assert.equal(communes.find(c=>c.code==='84089').name,'Pertuis');
  assert.equal(communes.find(c=>c.code==='83120').name,'Saint-Zacharie');
  assert.deepEqual(communes.filter(c=>c.anchorSource!=='osm-place-node').map(c=>c.code),['13099']);
  for(const c of communes){
    assert.ok(c.area>0,c.name);
    assert.ok(atlas.contains(c,...c.point),c.name);
  }
  assert.ok(communes.find(c=>c.code==='13055').polygons.length>1);
  const surface=communes.reduce((a,c)=>a+c.area,0)/1e6;
  assert.ok(Math.abs(surface-3151.584074)<0.01,surface);
});
test('recherche et projection des anneaux intérieurs indépendantes du sens',()=>{
  assert.equal(atlas.fold('St Paul les Durance'),atlas.fold('Saint-Paul-lès-Durance'));
  const [c]=atlas.project([{name:'test',anchorWGS84:[0,0],geometry:{type:'Polygon',coordinates:[
    [[0,0],[5,0],[5,5],[0,5],[0,0]],[[1,1],[2,1],[2,2],[1,2],[1,1]]
  ]}}],p=>p).communes;
  assert.equal(c.area,24);assert.equal(atlas.contains(c,1.5,1.5),false);
  assert.equal(atlas.contains(c,.5,.5),true);
});
test('comptage par centres de cellules, sans généraliser à la commune',()=>{
  const manifest=require('../../data/v69/world/manifest.json');
  const index=require('../../src/v70/world-index.js');
  const cells=manifest.tiles.filter(index.flightLayers).map(t=>({bounds:t.boundsL93,status:index.terrainStatus(t)}));
  const groups=atlas.groupCells(cells,(x,y)=>communes.find(c=>atlas.contains(c,x,y)));
  assert.deepEqual([...groups.keys()],['13055']);
  assert.equal(cells.length,168);
  // Les 15 centres au large ou dans le port ne sont pas dans le contour.
  assert.equal(Object.values(groups.get('13055')).reduce((a,b)=>a+b),153);
});
