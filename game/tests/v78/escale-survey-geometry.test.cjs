'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {source,towns}=require('../../data/v78/escale-survey.json');
const {towns:streets}=require('../../data/v78/escale-streets.json');
const region=require('../../data/v78/rade-region.json');

// Project the source OSM longitudes and latitudes into the local game frame
// independently of the generator's rounded Lambert-93 way and node vertices.
function project(lon,lat){
  const n=.725607765053267,c=11754255.426096,e=.081819191042816;
  const phi=lat*Math.PI/180,theta=n*(lon-3)*Math.PI/180;
  const iso=Math.asinh(Math.tan(phi))-e*Math.atanh(e*Math.sin(phi));
  const radius=c*Math.exp(-n*iso);
  return [700000+radius*Math.sin(theta)-region.west,
    region.north-12655612.049876+radius*Math.cos(theta)];
}

test('all survey approaches end strictly within 10 m of their OSM node',()=>{
  assert.equal(Object.keys(towns).length,92);
  let close=0;
  for(const [code,{node,points,gap}] of Object.entries(towns)){
    const extra=source.extraPlaces[code]||[];
    for(const [,x,z,id,lon,lat] of extra){
      const [u,v]=project(lon,lat);
      assert(Math.abs(u-x)<=.051&&Math.abs(v-z)<=.051,code+' node projection '+id);
      assert(!streets[code].places.some(p=>p[3]===id),code+' duplicate survey node');
    }
    const matches=streets[code].places.concat(extra).filter(p=>p[3]===node);
    assert.equal(matches.length,1,code);
    const [,x,z]=matches[0],[u,v]=points.at(-1),d=Math.hypot(u-x,v-z);
    assert(d<10&&Math.abs(gap-d)<=.0051,code+' survey offset '+d);
    // Compare integer centimetres, including the exact 4.8 by 1.4 metre
    // offset in Alleins. Do not compare the rounded display distance.
    if(Math.round((u-x)*100)**2+Math.round((v-z)*100)**2<=500**2)close++;
  }
  assert(close>=86,'survey sites within five metres: '+close);
});

test('closer facade approaches retain the six original OSM places',()=>{
  // Independent of the region-wide count. Improving another commune must
  // not hide a regression here or a change to an unrelated nearby pin.
  for(const [code,node,limit] of [
    ['13001',9063982519,4.3],['13041',5774628809,7.5],['13050',690066380,7.9],
    ['13069',8174683603,5],['13085',1373831389,5],['13107',475373630,5.4]
  ]){
    const row=towns[code];
    assert.equal(row.node,node,code);
    const [,x,z]=streets[code].places.concat(source.extraPlaces[code]||[]).find(p=>p[3]===node);
    const [u,v]=row.points.at(-1);
    assert(Math.hypot(u-x,v-z)<=limit,code+' exterior marker');
  }
});

test('the whole pedestrian footprint stays over two metres from the mapped Riu de Savar',()=>{
  // OSM way 28244480, in source order. No bank width is inferred.
  const stream=[[5.7042827,43.3852281],[5.7038293,43.385004],[5.7033069,43.3846795],
    [5.7026669,43.3843073],[5.7022899,43.384167],[5.7020524,43.3840885],
    [5.7017072,43.3838674],[5.7011386,43.3836515]].map(p=>project(...p));
  const points=towns['83120'].points;
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(u-x,v-z)*10);
    // Each point of the leg is at most 5 cm from a sample. Subtract this
    // worst-case distance as well as the player radius for a lower bound.
    for(let k=0;k<=n;k++){
      const a=x+(u-x)*k/n,b=z+(v-z)*k/n;
      for(let j=1;j<stream.length;j++){
        const [p,q]=stream[j-1],dx=stream[j][0]-p,dz=stream[j][1]-q;
        const t=Math.max(0,Math.min(1,((a-p)*dx+(b-q)*dz)/(dx*dx+dz*dz)));
        assert(Math.hypot(a-p-t*dx,b-q-t*dz)-.05-.29>2,'water margin on leg '+i);
      }
    }
  }
});
