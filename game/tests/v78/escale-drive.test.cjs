'use strict';
// Exercise the shipped survey, collision layer and dispatch logic together.
// ESCALE_DRIVE=1 replays every trip in all three modes.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const game=path.join(__dirname,'../..');
const info=require('../../data/v78/rade-region.json');
const routes=require('../../data/v78/escale-routes.json');
const modes=['foot','streetBike','coupe'];

const source=['world','physics','delivery'].map(name=>
  fs.readFileSync(path.join(game,'src/v78/escale-'+name+'.js'),'utf8')).join('\n');
const [makeWorld,move,delivery]=Function('"use strict";'+source+
  ';return [createEscaleWorld,createEscalePhysics,createEscaleDelivery]')();
function load({file}){
  const buf=zlib.gunzipSync(fs.readFileSync(path.join(game,'data/v78',file)));
  return buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength);
}
const grid=load(info.grid),roads=load(info.roads);
const world=makeWorld(info,grid,roads,load(info.buildings));
const mask=new Uint8Array(grid,2*info.width*info.height,info.width*info.height);

// Read only the original way IDs used here, before the world's drawing
// subdivision. Overlapping roads must not be able to vouch for a wrong ID.
function segments(){
  const wanted=new Map(Object.values(routes).map(r=>[r.way,[]]));
  const bytes=new DataView(roads);
  for(let i=0;i<roads.byteLength;){
    const edges=wanted.get(bytes.getUint32(i,true)),count=bytes.getUint16(i+5,true);
    i+=7;
    if(edges)for(let j=i+4;j<i+4*count;j+=4){
      const x=2*bytes.getUint16(j-4,true),z=2*bytes.getUint16(j-2,true);
      const dx=2*bytes.getUint16(j,true)-x,dz=2*bytes.getUint16(j+2,true)-z;
      if(dx||dz)edges.push({x,z,dx,dz});
    }
    i+=count*4;
  }
  return wanted;
}
function onEdge(edge,x,z){
  const u=x-edge.x,v=z-edge.z;
  const t=(u*edge.dx+v*edge.dz)/(edge.dx**2+edge.dz**2);
  return t>=-1e-8&&t<=1+1e-8&&Math.hypot(u-t*edge.dx,v-t*edge.dz)<1e-6;
}

function start(points,kind){
  const [[x,z],[u,v]]=points;
  return move(world,{x,z,heading:Math.atan2(u-x,v-z)},kind);
}

test('92 routes in the AMP survey, 276 valid spawns and clear swept corridors',()=>{
  assert.equal(info.anchors.length,92);
  assert.deepEqual(Object.keys(routes).sort(),info.anchors.map(a=>a.code).sort());
  const ways=segments();
  for(const [index,{code}] of info.anchors.entries()){
    const {points,way,name}=routes[code];
    assert(Number.isInteger(way)&&way>0&&typeof name==='string'&&points.length>=2,code);
    for(const kind of modes){
      const {state:s}=start(points,kind);
      assert(s.valid&&s.onRoad&&!s.blocked&&s.kind===kind,code+' '+kind);
      assert.deepEqual([s.x,s.z],points[0]);
    }
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i];
      const length=Math.hypot(u-x,v-z),label=code+' section '+i;
      assert(Number.isFinite(length)&&length>0,label);
      assert(ways.get(way).some(e=>onEdge(e,x,z)&&onEdge(e,u,v)),label+' OSM '+way);
      assert(!world.swept(x,z,u,v,2.2),label);
      // All raster cells touched by the bounding box of the swept disc.
      const cell=m=>Math.round(m/info.step);
      for(let row=cell(Math.min(z,v)-2.2);row<=cell(Math.max(z,v)+2.2);row++)
        for(let col=cell(Math.min(x,u)-2.2);col<=cell(Math.max(x,u)+2.2);col++)
          assert.equal(mask[row*info.width+col],index+1,label+' commune');
      const n=Math.ceil(length/4);
      for(let j=0;j<=n;j++){
        const a=x+(u-x)*j/n,b=z+(v-z)*j/n;
        assert(world.inside(a,b)&&world.road(a,b)&&Number.isFinite(world.height(a,b)),label);
      }
    }
  }
});

// Test-only pursuit controller. Compute a steering demand from a point a
// few metres down the road and slow down before tight corners. The sole
// movement input is step(dt, controls), as in the actual game.
function drive({code,name},kind) {
  const {points}=routes[code],last=points.length-1;
  const sim=start(points,kind),p=sim.state;
  const mission=delivery(name,points),job=mission.state;
  const label=code+' '+kind;
  assert(p.valid&&p.kind===kind,label);
  mission.interact(p);
  assert.equal(job.phase,'active',label);
  const foot=kind==='foot',bike=kind==='streetBike',dt=1/20;
  const speedLimit=foot?5.6:bike?14:12,wheelbase=bike?1.46:2.6;
  const path=[];
  let total=0;
  for(let i=1;i<=last;i++){
    const [x,z]=points[i-1],[u,v]=points[i];
    const length=Math.hypot(u-x,v-z);
    const fx=(u-x)/length,fz=(v-z)/length;
    const prev=path.at(-1);
    if(prev){
      const bend=Math.acos(Math.max(-1,Math.min(1,prev.fx*fx+prev.fz*fz)));
      prev.limit=Math.min(speedLimit,Math.sqrt(18/Math.max(.01,bend)));
    }
    path.push({x,z,fx,fz,length,at:total,limit:0});
    total+=length;
  }
  let index=0;
  for(let frame=0;frame<(total/2+20)/dt;frame++){
    // Project on the current leg. At a bend switch as soon as the
    // adjacent projection is nearer. Never skip to a distant crossing.
    let nearest=Infinity,at=0;
    for(let j=index;j<last;j++){
      const leg=path[j],dx=p.x-leg.x,dz=p.z-leg.z;
      const t=Math.max(0,Math.min(leg.length,dx*leg.fx+dz*leg.fz));
      const d=(dx-t*leg.fx)**2+(dz-t*leg.fz)**2;
      if(d>nearest+1e-8)break;
      nearest=d;at=leg.at+t;index=j;
    }
    const ahead=Math.min(total,at+(foot?2:4.5+.18*p.speed));
    let target=index,speed=speedLimit;
    for(let i=index;i<last;i++){
      const leg=path[i],gap=leg.at+leg.length-at;
      if(leg.at+leg.length<ahead)target=i+1;
      speed=Math.min(speed,Math.sqrt(leg.limit**2+12*Math.max(0,gap-2)));
      if(gap>25)break;
    }
    const a=path[target],dx=a.x+(ahead-a.at)*a.fx-p.x,dz=a.z+(ahead-a.at)*a.fz-p.z;
    const error=Math.atan2(dx,dz)-p.heading;
    const angle=Math.atan2(Math.sin(error),Math.cos(error));
    let steer;
    if(foot)steer=angle/(dt*2.47);
    else{
      const demand=Math.atan2(2*wheelbase*Math.sin(angle),Math.hypot(dx,dz));
      const lock=(bike?.52:.43)*(1-(bike?.36:.48)*p.speed/(bike?17.2:14.5));
      steer=demand/Math.min(lock,Math.atan2(8.7*p.grip*wheelbase,p.speed**2));
    }
    const brake=total-at<2||p.speed>speed+.3;
    const gas=p.speed<speed?1:0;
    sim.step(dt,{gas,steer:Math.max(-1,Math.min(1,steer)),boost:true,brake});
    mission.step(dt,p);
    if(p.blocked||!p.onRoad||job.missed)
      assert.fail(label+' at '+at.toFixed(2)+' m, target '+job.index+' '+(p.reason||job.hint));
    if(job.index===last&&job.range<=4&&p.speed===0){
      mission.interact(p);
      assert.equal(job.phase,'done',label);
      assert.equal(job.progress,1,label);
      assert(p.travel>=total*.9,label+' distance');
      return p.travel;
    }
  }
  assert.fail(label+' timed out at '+p.travel.toFixed(2)+' m, target '+job.index);
}

const full=process.env.ESCALE_DRIVE==='1';
test(full?'all 276 deliveries under physical controls':'physical deliveries in all three modes at Marseille',t=>{
  const sample=full?info.anchors:info.anchors.filter(a=>a.code==='13055');
  assert.equal(sample.length,full?92:1);
  let metres=0;
  const failures=[];
  for(const commune of sample)for(const mode of modes){
    try{metres+=drive(commune,mode);}
    catch(e){failures.push(commune.code+' '+mode+' '+e.message);}
  }
  assert.deepEqual(failures,[]);
  t.diagnostic(sample.length*modes.length+' deliveries, '+metres.toFixed(1)+' m travelled');
});
