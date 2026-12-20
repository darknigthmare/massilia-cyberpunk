'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const game=require('node:path').join(__dirname,'../..');
const zlib=require('node:zlib');
const info=require(game+'/data/v78/rade-region.json');
const {towns}=require(game+'/data/v78/escale-streets.json');
const routes=require(game+'/data/v78/escale-routes.json');
const moduleSource=name=>fs.readFileSync(game+'/src/v78/escale-'+name+'.js','utf8');
function layer(entry){
  const b=zlib.gunzipSync(fs.readFileSync(game+'/data/v78/'+entry.file));
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}
const create=Function(moduleSource('world')+'\nreturn createEscaleWorld;')();
const world=create(info,...[info.grid,info.roads,info.buildings].map(layer));
const survey=require('../../data/v78/escale-survey.json');
const draw=Function(moduleSource('chart')+'\nreturn drawEscaleStation;')();

// Exercise the actual regional geometry with a recording 2D context. Font
// layout is checked separately in a browser, without a native test dependency.
function recorder(width=960,height=512){
  const words=[],dash=[];
  let depth=0;
  const ctx=new Proxy({
    measureText:text=>({width:Array.from(text).length*21}),
    fillText(text,x,y){words.push(text);assert(x>=0&&x<=width&&y>=0&&y<=height);},
    save(){depth++;},restore(){assert(--depth>=0);},
    moveTo(x,y){assert(Number.isFinite(x)&&Number.isFinite(y));},
    lineTo(x,y){this.moveTo(x,y);},
    arc(x,y,r){this.moveTo(x,y);assert(Number.isFinite(r)&&r>0);},
    setLineDash(pattern){dash.push(pattern);},
    isPointInPath(){return false;}
  },{get:(o,k)=>k in o?o[k]:()=>{}});
  return {width,height,getContext:()=>ctx,words,dash,depth:()=>depth};
}
function route(code){
  const places=towns[code].places.concat(survey.source.extraPlaces?.[code]||[]);
  return {...routes[code],places,survey:survey.towns[code]};
}

test('station detail preserves the measured approach and OSM identity in all 92 towns',()=>{
  const codes=Object.keys(routes);
  assert.equal(codes.length,92);
  for(const code of codes){
    const r=route(code),canvas=recorder();
    const [x,z]=r.survey.points.at(-1),place=r.places.find(p=>p[3]===r.survey.node);
    const before=JSON.stringify(r);
    const {station,landmark,gap,scale,playerVisible}=draw(canvas,world,r,{x,z,heading:1});
    assert.equal(playerVisible,true,code);
    assert.equal(JSON.stringify(r),before);
    assert.equal(gap,Math.hypot(place[1]-x,place[2]-z));
    assert(Math.abs(gap-r.survey.gap)<.006,code);
    const dx=landmark[0]-station[0],dz=landmark[1]-station[1];
    assert(Math.hypot(dx,dz)>=127.99,code);
    assert(Math.abs(dx/scale-(place[1]-x))<1e-8,code);
    assert(Math.abs(dz/scale-(place[2]-z))<1e-8,code);
    for(const [u,v] of [station,landmark])assert(u>=64&&u<=896&&v>=126&&v<=402,code);
    assert(canvas.words.includes('S')&&canvas.words.includes('N'));
    assert(canvas.words.includes(gap.toFixed(2).replace('.',',')+' m'));
    assert(canvas.words.some(s=>place[0].startsWith(s.replace(/…$/,''))&&s.length>1));
    assert(canvas.dash.some(p=>p.length>0));
    assert.deepEqual(canvas.dash.at(-1),[]);
    assert.equal(canvas.depth(),0);
  }
});

test('the OSM node selects the footprint and a distant player stays off the map',()=>{
  const r={survey:{points:[[4,4],[12,8]],node:72},places:[['Autre',12,8,7],['Vieux Port',14,8,72]]};
  const canvas=recorder(480,256);
  const scene={tiles:()=>[{roads:[],buildings:[{ring:[[13,7],[15,7],[15,9],[13,9]]}]}]};
  const ctx=canvas.getContext();
  ctx.isPointInPath=(u,v,rule)=>{
    assert.equal(rule,'evenodd');
    assert(u>240&&Math.abs(v-132)<1e-6);
    return true;
  };
  const frame=draw(canvas,scene,r,{x:900,z:800,heading:0});
  assert.equal(frame.highlighted,1);
  assert.equal(frame.playerVisible,false);
  assert(canvas.words.includes('Vieux Port'));
  assert(canvas.words.includes('2,00 m'));
  assert.equal(canvas.depth(),0);
  assert.throws(()=>draw(canvas,scene,{...r,places:[]}),/Lieu/);
});
