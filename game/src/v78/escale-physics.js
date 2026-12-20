// Independent from campaign and flyover state. Metres, seconds, radians.
// +Z is south, +X east. Positive steering turns towards local +X.
function createEscalePhysics(world,spawn,kind='foot') {
  // Native road vehicle limits, checked against VEHICLE_SPECS in tests.
  const specs={
    foot:{width:.58,length:.58,maxGrade:.83},
    streetBike:{width:.78,length:2.18,wheelbase:1.46,wheelRadius:.33,maxSpeed:17.2,maxReverse:2.2,
      accel:10.2,reverseAccel:1.8,brake:17.5,drag:.27,rolling:.07,maxSteer:.52,steerRate:2.65,maxGrade:.5},
    coupe:{width:1.86,length:4.05,wheelbase:2.6,wheelRadius:.35,maxSpeed:14.5,maxReverse:3.6,
      accel:6.4,reverseAccel:3.1,brake:13.8,drag:.28,rolling:.095,maxSteer:.43,steerRate:1.95,maxGrade:.38}
  };
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  const axis=n=>Number.isFinite(n)?clamp(n,-1,1):0;
  const toward=(v,target,d)=>Math.abs(target-v)<=d?target:v+Math.sign(target-v)*d;
  const wrap=h=>Math.atan2(Math.sin(h),Math.cos(h));
  const state={x:spawn.x,z:spawn.z,y:0,heading:Number.isFinite(spawn.heading)?wrap(spawn.heading):0,
    speed:0,steering:0,lean:0,pitch:0,kind:'foot',travel:0,rotation:0,time:0,
    blocked:true,reason:'',valid:false,onRoad:false,grip:1};
  let spec,contacts;

  // Overlapping discs span the body, including both ends. The coupe has
  // additional corner contacts for its wider bumper and tail during turns.
  function body(model,p) {
    const r=p.width/2, arm=p.length/2-r;
    const discs=[[0,0,r]];
    if(model!=='foot')for(const s of [-1,1]){
      discs.push([0,s*arm/2,r],[0,s*arm,r]);
      if(model==='coupe')for(const t of [-1,1])discs.push([t*(r-.31),s*(p.length/2-.31),.31]);
    }
    return discs;
  }
  function obstruction(x,z,heading,shape,p,moving) {
    const fx=Math.sin(heading),fz=Math.cos(heading);
    const ox=Math.sin(state.heading),oz=Math.cos(state.heading);
    const sweep=moving&&typeof world.swept==='function';
    for(const [u,v,r] of shape){
      const cx=x+fx*v+fz*u,cz=z+fz*v-fx*u;
      if(!world.inside(cx,cz))return 'boundary';
      if(sweep?world.swept(state.x+ox*v+oz*u,state.z+oz*v-ox*u,cx,cz,r):world.blocked(cx,cz,r))
        return 'building';
    }
    // The survey mask supplies point containment only. Check both ends
    // and both flanks as well as the centres of the contact discs.
    const a=p.length*.5,b=p.width*.5;
    if(!world.inside(x+fx*a,z+fz*a)||!world.inside(x-fx*a,z-fz*a)||
       !world.inside(x+fz*b,z-fx*b)||!world.inside(x-fz*b,z+fx*b))return 'boundary';
    return '';
  }
  function surface() {
    state.onRoad=!!world.road(state.x,state.z);
    const loose=state.kind==='foot'?.9:.66;
    state.grip=(state.onRoad?1:loose)/(1+1.6*Math.abs(state.pitch));
  }
  function setKind(model) {
    if(!Object.hasOwn(specs,model))return false;
    if(state.valid&&state.kind===model)return true;
    const p=specs[model],shape=body(model,p);
    const reason=obstruction(state.x,state.z,state.heading,shape,p,false);
    const y=reason?NaN:world.height(state.x,state.z);
    if(!Number.isFinite(y)){
      if(!state.valid)state.reason=reason||'terrain';
      return false;
    }
    spec=p;
    contacts=shape;
    Object.assign(state,{kind:model,y,speed:0,steering:0,lean:0,rotation:0,blocked:false,reason:'',valid:true});
    surface();
    return true;
  }
  if(!setKind(kind)&&kind!=='foot')setKind('foot');

  function walk(dt,gas,boost,brake) {
    const pace=gas<0?1.65:boost?5.6:2.15;
    const target=brake?0:gas*pace*state.grip;
    return toward(state.speed,target,dt*(brake?16:gas?9:12));
  }
  function drive(dt,gas,boost,brake) {
    const p=spec,v=state.speed,grip=state.grip;
    // The opposite pedal first brakes to rest. A held key then engages
    // reverse, while the separate brake can never reverse the vehicle.
    if(brake||gas*v<0)return toward(v,0,p.brake*grip*dt);
    const torque=gas<0?p.reverseAccel:p.accel*(boost?1:.86);
    const uphill=Math.max(0,Math.sign(gas)*Math.sin(state.pitch));
    const thrust=torque*gas*grip/(1+uphill*2);
    const resistance=p.drag*Math.abs(v)+p.rolling+(gas?0:1.12);
    let next=toward(v+thrust*dt,0,resistance*dt);
    // Ease down to the lower off-road envelope instead of snapping to it.
    const cap=p.maxSpeed*(state.onRoad?1:.58)/(1+uphill);
    if(next>cap)next=toward(next,cap,dt*p.brake*grip);
    return clamp(next,-p.maxReverse,p.maxSpeed);
  }
  function tick(dt,gas,steer,boost,brake) {
    const foot=state.kind==='foot',bike=state.kind==='streetBike';
    const old=state.speed;
    const next=foot?walk(dt,gas,boost,brake):drive(dt,gas,boost,brake);
    const v=(old+next)*.5;
    let yaw=steer*2.47*dt,tilt=0;
    if(!foot){
      // Bicycle model. Limit lateral acceleration as speed rises so
      // keyboard lock cannot pivot a vehicle around its own centre.
      const speed=Math.abs(v),ratio=speed/spec.maxSpeed;
      const limit=spec.maxSteer*(1-(bike?.36:.48)*ratio);
      const traction=Math.atan2(8.7*state.grip*spec.wheelbase,speed*speed);
      const target=steer*Math.min(limit,traction);
      state.steering=toward(state.steering,target,spec.steerRate*dt);
      const angle=clamp(state.steering,-traction,traction);
      const curvature=Math.tan(angle)/spec.wheelbase*(bike&&speed<1.2?.72:1);
      yaw=v*curvature*dt;
      if(bike)tilt=clamp(-Math.atan(v*v*curvature/9.81),-.52,.52);
    }
    state.lean=toward(state.lean,tilt,2.8*dt);
    const heading=wrap(state.heading+yaw);
    if(v===0){
      if(foot&&yaw)state.heading=heading;
      return;
    }
    // Midpoint direction and the preceding tangent give the horizontal
    // stride. Count only committed 3D displacement in odometry and wheels.
    const forward=state.heading+yaw*.5,ds=v*dt*Math.cos(state.pitch);
    const x=state.x+Math.sin(forward)*ds,z=state.z+Math.cos(forward)*ds;
    let reason=obstruction(x,z,heading,contacts,spec,true);
    const y=reason?NaN:world.height(x,z);
    if(!reason&&!Number.isFinite(y))reason='terrain';
    if(!reason&&Math.abs(y-state.y)>1e-7){
      if(Math.abs(y-state.y)>Math.abs(ds)*spec.maxGrade+1e-7)reason='slope';
      // A step can straddle flat ground and a steep face. Check the
      // incoming grade at the destination as well as the average rise.
      else if(Math.abs(ds)>.0001){
        const t=.0001/Math.abs(ds),u=x+(state.x-x)*t,w=z+(state.z-z)*t;
        if(!world.inside(u,w))reason='boundary';
        else{
          const near=world.height(u,w);
          if(!Number.isFinite(near))reason='terrain';
          else if(Math.abs(y-near)>.0001*spec.maxGrade+1e-7)reason='slope';
        }
      }
    }
    if(reason){
      state.blocked=true;
      state.reason=reason;
      state.speed=0;
      // The pedestrian can face away from a wall without translating.
      if(foot)state.heading=heading;
      return;
    }
    const distance=Math.hypot(x-state.x,y-state.y,z-state.z);
    state.pitch=Math.atan((y-state.y)/ds);
    state.travel+=distance;
    if(!foot)state.rotation=(state.rotation+Math.sign(ds)*distance/spec.wheelRadius)%(2*Math.PI);
    state.heading=heading;
    state.x=x;state.y=y;state.z=z;state.speed=next;
    surface();
  }
  function step(dt,controls={}) {
    if(!state.valid||!Number.isFinite(dt)||dt<=0)return state;
    // Bound a stalled frame. At 120 Hz a native motorcycle travels at
    // most 14.4 cm per step, even with no optional swept-contact query.
    const duration=Math.min(dt,1),n=Math.ceil(duration*120);
    const gas=axis(controls.gas),steer=axis(controls.steer);
    state.time+=duration;
    state.blocked=false;state.reason='';
    for(let i=0;i<n;i++){
      tick(duration/n,gas,steer,controls.boost,controls.brake);
      if(state.blocked){
        const left=duration*(n-i-1)/n;
        if(state.kind==='foot')state.heading=wrap(state.heading+steer*2.47*left);
        state.lean=toward(state.lean,0,2.8*left);
        break;
      }
    }
    return state;
  }
  return {state,step,setKind};
}
