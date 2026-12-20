'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const crypto=require('node:crypto');
const {source,towns}=require('../../data/v78/escale-nearby.json');
const streets=require('../../data/v78/escale-streets.json');
const region=require('../../data/v78/rade-region.json');
const read=file=>fs.readFileSync(path.join(__dirname,'../../data/v78',file));
const rawRoutes=read('escale-routes.json'),routes=JSON.parse(rawRoutes);
const rawAreas=read('../v69/acquisition/amp-communes-2026-10-25.geojson');
const areas=new Map(JSON.parse(rawAreas).features.map(f=>[f.properties.code,f.geometry]));

function distance(points,x,z){
  let nearest=Infinity;
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],dx=points[i][0]-a,dz=points[i][1]-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
    nearest=Math.min(nearest,Math.hypot(x-a-dx*t,z-b-dz*t));
  }
  return nearest;
}

// Independently project the recorded OSM vertex into the local Lambert-93 frame.
function project(lon,lat){
  const n=.725607765053267,c=11754255.426096,e=.081819191042816;
  const phi=lat*Math.PI/180,theta=n*(lon-3)*Math.PI/180;
  const iso=Math.asinh(Math.tan(phi))-e*Math.atanh(e*Math.sin(phi));
  const radius=c*Math.exp(-n*iso);
  return [700000+radius*Math.sin(theta)-region.west,
    region.north-12655612.049876+radius*Math.cos(theta)];
}
function contains(area,lon,lat){
  function inside(ring){
    let odd=false;
    for(let i=1;i<ring.length;i++){
      const [x,y]=ring[i-1],[u,v]=ring[i];
      if((y>lat)!==(v>lat)&&lon<x+(lat-y)*(u-x)/(v-y))odd=!odd;
    }
    return odd;
  }
  const polygons=area.type==='Polygon'?[area.coordinates]:area.coordinates;
  return polygons.some(([shell,...holes])=>inside(shell)&&!holes.some(inside));
}

test('nearby labels fill only routes with no street objects and no named place within 200 m',()=>{
  const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
  assert.equal(sha(rawRoutes),source.routesSha256);
  assert.equal(sha(rawAreas),source.outlinesSha256);
  assert.equal(sha(read('escale-streets.json')),source.streetsSha256);
  assert.equal(region.sources[path.basename(source.url)],source.sha256);
  for(const key of ['credit','licence','url','sha256','crs','west','north','placeRange'])
    assert.equal(source[key],streets.source[key]);
  assert.equal(source.placeRange,200);
  const uncovered=Object.keys(routes).filter(code=>{
    const {objects,places}=streets.towns[code];
    return !objects.length&&!places.some(([,x,z])=>distance(routes[code].points,x,z)<=200);
  });
  assert.equal(uncovered.length,15);
  assert.deepEqual(Object.keys(towns),uncovered);
  assert.deepEqual(Object.keys(source.anchors),uncovered);
});

test('each map point is a local OSM vertex with a distinct name and explicit feature type',()=>{
  const seen=new Set(),categories={};
  let nodes=0;
  for(const [code,rows] of Object.entries(towns)){
    assert.equal(rows.length,1);
    const [[label,x,z,id,type,kind]]=rows;
    const {node,lon,lat,name,key,value}=source.anchors[code];
    assert.equal(rows[0].length,6);
    assert(['node','way'].includes(type));
    for(const n of [id,node])assert(Number.isSafeInteger(n)&&n>0);
    if(type==='node'){assert.equal(id,node);nodes++;}
    const ref=type+'/'+id;
    assert(!seen.has(ref));seen.add(ref);
    assert(key&&value&&name.trim()&&kind.trim());
    assert(!streets.towns[code].places.some(([n])=>n===name));
    assert.notEqual(name,routes[code].name);
    assert.equal(label,kind==='jonction'?'Jonction · '+name:kind==='canal enterré'?name+')':name);
    assert(contains(areas.get(code),lon,lat),code+' outside the commune');
    const [u,v]=project(lon,lat);
    assert(Math.abs(u-x)<=.051&&Math.abs(v-z)<=.051,code+' displaced from its OSM node');
    assert(distance(routes[code].points,x,z)<=200);
    categories[kind]=(categories[kind]||0)+1;
  }
  assert.equal(nodes,2);
  assert.equal(categories.jonction,1);
  assert.equal(categories['canal enterré'],1);
  assert.equal(categories['sentier VTT'],1);
});

test('the only road junction is a shared vertex of two separate mapped roads',()=>{
  const [[label,x,z,way,type,kind]]=towns['13037'];
  assert.deepEqual([label,way,type,kind],['Jonction · Chemin du Petit Mas',28201509,'way','jonction']);
  assert.equal(source.anchors['13037'].node,309752860);
  const route=routes['13037'];
  assert.notEqual(way,route.way);
  const missing=new Set([route.way,way]),b=zlib.gunzipSync(read(region.roads.file));
  for(let i=0;i<b.length;){
    const id=b.readUInt32LE(i),n=b.readUInt16LE(i+5);
    i+=7;
    // The compressed road layer quantises vertex coordinates to a two-metre grid.
    if(missing.has(id))for(let j=i;j<i+n*4;j+=4){
      if(b.readUInt16LE(j)===Math.round(x/2)&&b.readUInt16LE(j+2)===Math.round(z/2))missing.delete(id);
    }
    i+=4*n;
  }
  assert.equal(missing.size,0);
});

test('IGN fills the last gap even if the junction and all collected names are excluded',()=>{
  const {towns:ign,source:ref}=require('../../data/v78/escale-toponymy.json');
  assert.equal(ref.routesSha256,crypto.createHash('sha256').update(rawRoutes).digest('hex'));
  assert.equal(ref.crs,'EPSG:2154');
  assert.deepEqual(Object.keys(ign),['13037']);
  const rows=ign['13037'];
  assert.equal(rows.length,5);
  assert.equal(new Set(rows.map(r=>r[3])).size,5);
  assert.deepEqual(rows.filter(r=>r[4]==='Validé').map(r=>r[0]),['Suchier','Les Émeries']);
  const area=areas.get('13037');
  const projected=area.type==='Polygon'?[area.coordinates]:area.coordinates;
  const local={type:'MultiPolygon',coordinates:projected.map(poly=>poly.map(ring=>ring.map(p=>project(...p))))};
  for(const [name,x,z,key,status] of rows){
    const [east,north,spelling,kind]=ref.anchors[key];
    assert.equal(name.toLowerCase(),spelling);
    assert.equal(status,kind==='Quartier'?'Validé':'Collecté');
    assert(contains(local,x,z));
    assert(Math.abs(east-region.west-x)<=.0051);
    assert(Math.abs(region.north-north-z)<=.0051);
    assert(distance(routes['13037'].points,x,z)<=200);
  }
  let covered=0;
  for(const [code,{objects,places}] of Object.entries(streets.towns)){
    const eligible=[...places,...(towns[code]||[]).filter(r=>r[5]!=='jonction'),
      ...(ign[code]||[]).filter(r=>r[4]==='Validé')];
    if(objects.length||eligible.some(([,x,z])=>distance(routes[code].points,x,z)<=200))covered++;
  }
  assert.equal(covered,92);
});
