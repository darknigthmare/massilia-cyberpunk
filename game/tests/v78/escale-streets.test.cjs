'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const crypto=require('node:crypto');
const game=path.join(__dirname,'../..');
const {source,towns}=require('../../data/v78/escale-streets.json');
const info=require('../../data/v78/rade-region.json');
const raw=fs.readFileSync(path.join(game,'data/v78/escale-routes.json'));
const routes=JSON.parse(raw);
function layer(entry){
  const b=zlib.gunzipSync(fs.readFileSync(path.join(game,'data/v78',entry.file)));
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}
function functions(){
  const code=['world','scenery','chart','walkers'].map(name=>
    fs.readFileSync(path.join(game,'src/v78/escale-'+name+'.js'),'utf8')).join('\n');
  return Function('"use strict";'+code+
    '\nreturn [createEscaleWorld,escaleStreetLayout,escaleStreetMesh,drawEscaleChart,createEscaleWalkers];')();
}
const [create,layout,mesh,chart,people]=functions();
function range(points,x,z){
  let nearest=Infinity;
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[u,v]=points[i];
    const t=Math.max(0,Math.min(1,((x-a)*(u-a)+(z-b)*(v-b))/((a-u)**2+(b-v)**2)));
    nearest=Math.min(nearest,Math.hypot(a+(u-a)*t-x,b+(v-b)*t-z));
  }
  return nearest;
}

test('the 92 street extracts retain local OSM nodes and bounded municipal landmarks',()=>{
  const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
  assert.equal(sha(raw),source.routesSha256);
  const outlines=fs.readFileSync(path.join(game,'data/v69/acquisition/amp-communes-2026-10-25.geojson'));
  assert.equal(sha(outlines),source.outlinesSha256);
  assert.equal(info.sources[path.basename(source.url)],source.sha256);
  for(const key of ['crs','west','north'])assert.equal(source[key],info[key]);
  assert.equal(source.roadsSha256,info.roads.sha256);
  assert.deepEqual(Object.keys(towns).sort(),Object.keys(routes).sort());
  assert.deepEqual([source.objectRange,source.placeRange,source.supplementaryRange,source.supplementaryLimit],
    [80,200,1200,3]);
  const ids=new Set(),counts={},extra=new Set(source.supplementaryTowns);
  assert.equal(extra.size,34);
  assert.deepEqual([...extra].sort(),source.supplementaryTowns);
  let local=0,supplementary=0,within200=0;
  for(const [code,{objects,places}] of Object.entries(towns)){
    const {points}=routes[code],extended=extra.has(code);
    assert(places.length>0,code+' missing a landmark');
    if(extended){
      assert(places.length<=source.supplementaryLimit);
      assert.equal(new Set(places.map(p=>p[0].toLowerCase())).size,places.length);
      supplementary+=places.length;
    }else local+=places.length;
    let previous=0;
    for(const list of [objects,places]){
      for(const [label,x,z,id] of list){
        assert(Number.isSafeInteger(id)&&id>0&&!ids.has(id));
        ids.add(id);
        const metres=range(points,x,z);
        if(list===places){
          assert(label.trim());
          if(metres<=source.placeRange)within200++;
          assert(metres<=(extended?source.supplementaryRange:source.placeRange));
          if(extended)assert(metres>=previous);
          previous=metres;
        }else{
          assert(metres<=source.objectRange+1e-8);
          counts[label]=(counts[label]||0)+1;
        }
      }
    }
  }
  // The supplemental public feed must leave the fixed 2026-12-19 local
  // survey unchanged, including labels, IDs and rounded metric coordinates.
  const original=Object.keys(towns).sort().map(k=>[k,towns[k].objects,extra.has(k)?[]:towns[k].places]);
  assert.equal(sha(JSON.stringify(original)),'ecb288d9fd716847595a36d7807f7116fe7fff0a1e7509491ae3013d84acf904');
  assert.deepEqual([local,supplementary,within200],[358,87,367]);
  assert.deepEqual(counts,{tree:448,stop:318,signal:64,bench:64,lamp:35});
  assert.equal(ids.size,1374);
});

test('street meshes, contact clearance and map preview use the actual delivery route',()=>{
  const world=create(info,...[info.grid,info.roads,info.buildings].map(layer));
  const ctx=new Proxy({measureText:s=>({width:s.length*10})},{
    get:(o,k)=>k in o?o[k]:(...args)=>{for(const n of args)if(typeof n==='number')assert(Number.isFinite(n));}
  });
  const canvas={width:860,height:660,getContext:()=>ctx};
  for(const [code,row] of Object.entries(towns)){
    const route={...routes[code],...row},walkers=people(world,route).people;
    const set=layout(world,route,walkers);
    const named=chart(canvas,world,route,walkers[0]);
    assert(named>=0&&named<=Math.min(7,row.places.length));
    for(const item of set.items){
      const [kind,x,z,id]=item;
      if(kind==='sign')assert(id<0);
      else assert(row.objects.some(a=>a[3]===id&&x===a[1]&&z===a[2]));
      assert(world.inside(x,z)&&!world.road(x,z)&&!world.blocked(x,z,.14));
      assert(range(route.points,x,z)>row.half);
      for(const p of walkers){
        const d=p.path?range(p.path,x,z):Math.hypot(x-p.x,z-p.z);
        assert(d>=.64,code+' '+id+' touches '+p.id);
      }
      const vertices=[];mesh(vertices,item,world);
      assert(vertices.length>0&&vertices.length%27===0&&vertices.every(Number.isFinite));
    }
  }
});

test('a personal pin extends the survey frame and still fits when labels overlap',()=>{
  const canvas={width:860,height:660};
  const pins=[];
  const ctx=new Proxy({measureText:s=>({width:s.length*10}),arc(x,y,r){
    if(r===16)pins.push([x,y]);
  }},{get:(o,k)=>k in o?o[k]:()=>{}});
  canvas.getContext=()=>ctx;
  const world={tiles:()=>[]};
  const route={points:[[0,0],[650,0]],places:[['Quai',0,200,7],['Halte',0,0,8]]};
  chart(canvas,world,route,null);
  assert.equal(pins.length,0);
  for(const place of route.places)chart(canvas,world,route,{x:3000,z:1000,heading:1},place);
  assert.equal(pins.length,2);
  for(const [x,y] of pins){
    assert(x>16&&x<canvas.width-16);
    assert(y>16&&y<canvas.height-16);
  }
});

test('the Saint-Jacques tree clears the coupe camera and returns on orbit without re-upload',()=>{
  const code=fs.readFileSync(path.join(game,'src/v78/escale-scenery.js'),'utf8');
  const noop=()=>{};
  const ctx=new Proxy({},{get:()=>noop});
  const document={createElement:()=>({getContext:()=>ctx})};
  const make=Function('document',code+'\nreturn createEscaleScenery;')(document);
  let uploads=0;
  const draws=[];
  const gl=new Proxy({
    bufferData(){uploads++;},
    drawArrays(mode,start,count){draws.push([start,count]);}
  },{get:(o,k)=>o[k]||noop});
  const scenery=make(gl,{program:noop},{height:()=>0});
  const {name,points:[[x,z],[a,b]]}=routes['13055'];
  const heading=Math.atan2(a-x,b-z);
  const items=towns['13055'].objects.filter(o=>o[0]==='tree').map(o=>[...o,heading]);
  const index=items.findIndex(i=>i[3]===6734037003);
  assert(index>=0);
  const set={items,name},render=angle=>{
    draws.length=0;
    const eye=[x-7.02*Math.sin(angle),3,z-7.02*Math.cos(angle)];
    const s=scenery.draw([],eye,set,{x,z});
    assert.equal(draws.reduce((sum,[,n])=>sum+n,0),s.triangles*3);
    return s;
  };
  const straight=render(heading);
  assert.equal(straight.occluded,1);
  const side=render(heading+Math.PI);
  assert.equal(side.occluded,0);
  assert.equal(side.count,straight.count+1);
  const tree=[];
  mesh(tree,items[index],{height:()=>0});
  assert.equal(side.triangles-straight.triangles,tree.length/27);
  assert.deepEqual(render(heading),straight);
  assert.equal(uploads,1);
  scenery.dispose();
});
