#!/usr/bin/env node
// Rebuild the 92 independent routes from the bundled OSM geometry and
// the matching permissions, names and direction exported by escale_ways.py.
// node game/tools/escale_routes.cjs /tmp/escale/ways.json [output.json]
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const zlib=require('node:zlib');
const directory=path.join(__dirname,'../data/v78');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const info=read(path.join(directory,'rade-region.json'));
const tags=read(process.argv[2]);
const output=process.argv[3]||path.join(directory,'escale-routes.json');
function unzip(rec){
  const b=zlib.gunzipSync(fs.readFileSync(path.join(directory,rec.file)));
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}
const source=fs.readFileSync(path.join(__dirname,'../src/v78/escale-world.js'),'utf8');
const create=vm.runInThisContext('(function(){'+source+'\nreturn createEscaleWorld;})()');
const grid=unzip(info.grid),roads=unzip(info.roads),buildings=unzip(info.buildings);
const world=create(info,grid,roads,buildings);
const {width:W,height:H,step:S,anchors}=info;
const membership=new Uint8Array(grid,2*W*H,W*H);
const candidates=anchors.map(()=>[]);
const clearance=2.2;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

// The entire enlarged segment rectangle must belong to one commune. This
// excludes coastal corners and crossings missed by point-only checks.
function member(a,b){
  const x0=Math.round((Math.min(a[0],b[0])-clearance)/S);
  const x1=Math.round((Math.max(a[0],b[0])+clearance)/S);
  const z0=Math.round((Math.min(a[1],b[1])-clearance)/S);
  const z1=Math.round((Math.max(a[1],b[1])+clearance)/S);
  if(x0<0||x1>=W||z0<0||z1>=H)return 0;
  const id=membership[z0*W+x0];
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)if(membership[z*W+x]!==id)return 0;
  return id;
}

// Maximum grade on each linear piece of the terrain, including the NE–SW
// triangulation. The candidate edges are short enough to cross each family
// of parallel grid lines at most once.
function grade(a,b,length){
  const x=a[0],z=a[1],dx=b[0]-x,dz=b[1]-z;
  const cuts=[1];
  for(const [u,d] of [[x,dx],[z,dz],[x+z,dx+dz]]){
    if(!d)continue;
    const t=((Math.floor(Math.min(u,u+d)/S)+1)*S-u)/d;
    if(t>1e-8&&t<1-1e-8)cuts.push(t);
  }
  cuts.sort((p,q)=>p-q);
  let y=world.height(x,z),last=0,steepest=0;
  for(const t of cuts){
    if(t-last<=1e-8)continue;
    const h=world.height(x+t*dx,z+t*dz);
    steepest=Math.max(steepest,Math.abs(h-y)/(length*(t-last)));
    last=t;y=h;
  }
  return steepest;
}

function add(way,type,tag,points){
  let active=[];
  function flush(){
    if(!active.length)return;
    const list=candidates[active[0].id-1];
    // Long ways offer multiple overlapping local starts. No artificial
    // junction is introduced and every retained vertex is on the OSM line.
    for(let i=0;i<active.length;){
      const section=[];
      let length=0,next=i+1;
      for(let j=i;j<active.length&&length+active[j].length<=800;j++){
        section.push(active[j]);length+=active[j].length;
        if(length<300)next=j+1;
      }
      if(length>=70){
        const c={way,type,name:tag.name,section};
        c.rank=score(c).rank;list.push(c);
      }
      if(i+section.length===active.length)break;
      i=next;
    }
    active=[];
  }
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],length=dist(a,b);
    if(!length)continue;
    const id=member(a,b),slope=id?grade(a,b,length):1;
    if(!id||slope>.15){flush();continue;}
    const direction=Math.atan2(b[0]-a[0],b[1]-a[1]);
    let change=0;
    if(active.length){
      const prior=active[active.length-1],turn=direction-prior.direction;
      change=Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))*180/Math.PI;
      if(prior.id!==id||change>35){flush();change=0;}
    }
    const anchor=anchors[id-1];
    const distance=Math.hypot(a[0]-anchor.x,a[1]-anchor.z);
    const density=Math.min(1,world.density(...a)/9);
    active.push({a,b,length,id,direction,change,slope,distance,density});
  }
  flush();
}

function score({section,name,type}){
  let length=0,distance=0,density=0,steep=0,bend=0,turns=0;
  for(const e of section){
    length+=e.length;distance+=e.length*e.distance;density+=e.length*e.density;
    steep=Math.max(steep,e.slope);
    if(e!==section[0]){bend=Math.max(bend,e.change);turns+=e.change;}
  }
  distance/=length;density/=length;
  const rank=Math.min(330,length)*1.8+length*.16+130*density+(name?85:0)
    -100*Math.log1p(distance/450)-260*steep-bend*2-turns*.24-(type===2?115:0);
  return {length,distance,density,steep,bend,rank};
}
const view=new DataView(roads);
for(let at=0;at<roads.byteLength;){
  const way=view.getUint32(at,true),type=view.getUint8(at+4),n=view.getUint16(at+5,true);
  at+=7;
  const tag=tags[way];
  if(!tag)throw Error('Missing OSM metadata for '+way);
  if(type===1||tag.avoid){at+=n*4;continue;}
  const points=[];
  for(let i=0;i<n;i++,at+=4){
    const x=view.getUint16(at,true)*2,z=view.getUint16(at+2,true)*2;
    if(!points.length){points.push([x,z]);continue;}
    const [u,v]=points[points.length-1];
    const count=Math.ceil(Math.hypot(x-u,z-v)/20);
    for(let k=1;k<=count;k++)points.push([u+(x-u)*k/count,v+(z-v)*k/count]);
  }
  if(tag.direction===-1)points.reverse();
  add(way,type,tag,points);
}

const result={},diagnostics=[];
for(const [i,anchor] of anchors.entries()){
  const routes=candidates[i].sort((a,b)=>b.rank-a.rank||a.way-b.way);
  let best;
  for(const route of routes){
    if(best&&best.rank>=route.rank)break;
    let section=[];
    function check(){
      if(section.length){
        const s=score({...route,section});
        if(s.length>=70&&(!best||s.rank>best.rank))best={...route,section,...s};
      }
      section=[];
    }
    for(const edge of route.section){
      const {a,b}=edge;
      if(world.swept(...a,...b,clearance))check();
      else section.push(edge);
    }
    check();
  }
  if(!best)throw Error('Aucun trajet valide pour '+anchor.code);
  const {way,name,section,length,bend,distance,steep,density}=best;
  for(const {a,b} of section){
    if(member(a,b)!==i+1||!world.inside(...a)||!world.inside(...b)||
       !world.road(...a)||!world.road(...b)||world.swept(...a,...b,clearance))throw Error('Contrôle final '+anchor.code);
  }
  result[anchor.code]={way,name,points:[section[0].a,...section.map(e=>e.b)]};
  diagnostics.push({way,name,code:anchor.code,length,bend,steep,distance,density});
}
if(diagnostics.length!==92)throw Error('Couverture communale incomplète.');
fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');
const values=k=>diagnostics.map(d=>d[k]).sort((a,b)=>a-b);
console.log('Routes',diagnostics.length,'nommées',diagnostics.filter(d=>d.name).length,
  '≥300 m',diagnostics.filter(d=>d.length>=300).length,'m cumulés',Math.round(values('length').reduce((a,b)=>a+b)));
for(const k of ['length','bend','steep','distance','density']){
  const rows=values(k);console.log(k,rows[0],rows[46],rows[91]);
}
