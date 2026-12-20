'use strict';
// Same regional world and delivery driver for delivery and follow-up walks.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const game=path.join(__dirname,'../..');
const info=require('../../data/v78/rade-region.json');
const routes=require('../../data/v78/escale-routes.json');
const turns=require('../../data/v78/escale-turns.json').towns;
const {towns}=require('../../data/v78/escale-streets.json');

const moduleSource=name=>fs.readFileSync(path.join(game,'src/v78/escale-'+name+'.js'),'utf8');
const source=['world','physics','delivery','walkers','turns','traffic','lights','mobility','scenery'].map(moduleSource).join('\n');
function catalogue(){
  const data=fs.readFileSync(path.join(game,'SOMA_MASSILIA_URBAIN_v0_77.html'));
  const start=data.indexOf('const VEHICLE_SPECS='),end=data.indexOf(';',start);
  assert(start>0&&end>start);
  return data.toString('utf8',start,end+1);
}
const [makeWorld,mobility,delivery,layout]=Function('"use strict";'+catalogue()+source+
  ';return [createEscaleWorld,createEscaleMobility,createEscaleDelivery,escaleStreetLayout]')();
function load({file}){
  const buf=zlib.gunzipSync(fs.readFileSync(path.join(game,'data/v78',file)));
  return buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength);
}
const grid=load(info.grid),roads=load(info.roads);
const world=makeWorld(info,grid,roads,load(info.buildings));
const mask=new Uint8Array(grid,2*info.width*info.height,info.width*info.height);

const makePatrol=Function(moduleSource('patrol')+';return createEscalePatrol;')();
function start(code,kind){
  return mobility(world,{...routes[code],...towns[code],turns:turns[code]},kind);
}

// Test-only pursuit controller. Compute a steering demand from a point a
// few metres down the road and slow down before tight corners. The sole
// movement input is step(dt, controls), as in the actual game.
function drive({code,name},kind,voicesFactory=null) {
  const {points}=routes[code],last=points.length-1;
  const sim=start(code,kind),p=sim.state;
  const mission=delivery(name,points),job=mission.state;
  const label=code+' '+kind;
  const voices=voicesFactory?.(world,sim,routes[code].way),police=makePatrol(world,sim.cars,sim.obscured),patrol=police.state;
  assert(p.valid&&p.kind===kind,label);
  assert(sim.canTransfer(job),label+' sender out of reach');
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
  const waited=new Set();
  let index=0,stopping=null;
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
    // Keep a following gap to moving traffic visible in front of the
    // player. A car that has pulled off the lane still blocks its physical
    // footprint, but is no longer a lead vehicle to follow down the route.
    for(const car of sim.cars){
      if(car.parked)continue;
      const x=car.x-p.x,z=car.z-p.z,fx=Math.sin(p.heading),fz=Math.cos(p.heading);
      const lead=x*fx+z*fz;
      if(lead<=0||lead>28||Math.abs(x*fz-z*fx)>5||world.swept(p.x,p.z,car.x,car.z,.08))continue;
      const gap=lead-car.length/2-(foot?.29:bike?1.09:2.025);
      speed=Math.min(speed,Math.max(0,car.speed+.55*(gap-3-.55*p.speed)));
    }
    // Use the same light and bumper distance as the HUD. Stop at
    // amber unless forced to brake too hard, then wait for green.
    const light=sim.lights.ahead(p);
    if(light&&(light.phase==='red'||light.phase==='amber'&&
       (stopping===light.id||light.distance>p.speed**2/(18*p.grip)+.8))){
      stopping=light.id;
      speed=Math.min(speed,Math.sqrt(10*Math.max(0,light.distance-1.6)));
      if(p.speed===0&&light.phase==='red'&&light.distance<12)waited.add(light.id);
    }else stopping=null;
    const v=voices?.state;
    const listen=v&&(v.phase==='recording'||v.range!==null&&v.range<7.7);
    if(listen&&p.speed===0&&v.phase==='idle')voices.begin(job,patrol);
    const brake=listen||total-at<2||p.speed>speed+.3;
    const gas=p.speed<speed?1:0;
    sim.step(dt,{gas,steer:Math.max(-1,Math.min(1,steer)),boost:true,brake},job,police);
    police.step(dt,p,sim.lights.violations>0);
    assert.equal(patrol.phase,'idle',label+' triggered control');
    mission.step(dt,p);
    voices?.step(dt,job,patrol);
    if(sim.lights.violations)assert.fail(label+' crossed red at '+at.toFixed(2)+' m');
    if(p.blocked||!p.onRoad||job.missed)
      assert.fail(label+' at '+at.toFixed(2)+' m, target '+job.index+' '+(p.reason||job.hint));
    if(job.index===last&&job.range<=4&&p.speed===0&&!listen){
      assert(sim.canTransfer(job),label+' receiver out of reach at '+job.range.toFixed(2)+' m');
      mission.interact(p);
      assert.equal(job.phase,'done',label);
      assert(!sim.canTransfer(job),label+' second transfer');
      assert.equal(job.progress,1,label);
      assert(p.travel>=total*.9,label+' distance');
      return {metres:p.travel,waits:waited.size,mission,sim,voices};
    }
  }
  assert.fail(label+' timed out at '+p.travel.toFixed(2)+' m, target '+job.index);
}

module.exports={moduleSource,info,routes,towns,roads,mask,world,mobility,delivery,layout,start,drive};
