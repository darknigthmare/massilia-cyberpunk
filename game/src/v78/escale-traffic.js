// Local ambient traffic for a contract. Route points are ordered in the
// permitted direction. Distances are in metres, headings measured from +Z.
// Vehicle dimensions are shared with the workshop and main campaign.
function createEscaleTraffic(world,route){
  const half=route.half||2.4,seed=route.way>>>0;
  const cars=[],path=[];
  let total=0;
  for(let i=1;i<route.points.length;i++){
    const [x,z]=route.points[i-1],[u,v]=route.points[i];
    const length=Math.hypot(u-x,v-z);
    if(length>0){
      path.push({x,z,fx:(u-x)/length,fz:(v-z)/length,start:total});
      total+=length;
    }
  }
  // Sample by arc length. Two tangent probes keep wheels aligned through
  // a bend. +X is on the left when facing +Z in camera coordinates.
  function axis(s){
    let lo=0,hi=path.length;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(path[mid].start>s)hi=mid;else lo=mid;
    }
    const p=path[lo],t=s-p.start;
    return {x:p.x+t*p.fx,z:p.z+t*p.fz};
  }
  function pose(s,side){
    const a=axis(s-2),b=axis(s+2),c=axis(s);
    const heading=Math.atan2(b.x-a.x,b.z-a.z);
    const fx=Math.sin(heading),fz=Math.cos(heading);
    return {x:(c.x*2+a.x+b.x)*.25-fz*side,z:(c.z*2+a.z+b.z)*.25+fx*side,heading};
  }
  function make(kind,id,s,side){
    const {width,length}=VEHICLE_SPECS[kind];
    const p=pose(s,side);
    return {...p,id,kind,width,length,y:world.height(p.x,p.z),speed:0,steering:0,
      rotation:0,braking:false,travel:0,parked:false};
  }
  // Transform the tested segment to the vehicle frame. The slab test
  // includes the whole bumper and conservatively rounds the four corners
  // outward by at most (sqrt(2)-1)*r for contact discs of radius r.
  function hits(car,x,z,u,v,r){
    const fx=Math.sin(car.heading),fz=Math.cos(car.heading);
    const a=(x-car.x)*fx+(z-car.z)*fz,b=(x-car.x)*fz-(z-car.z)*fx;
    const dx=u-x,dz=v-z,w=car.width/2+r,h=car.length/2+r;
    let lo=0,hi=1;
    function clip(p,d,size){
      if(Math.abs(d)<1e-8)return Math.abs(p)<=size;
      const t=(-size-p)/d,k=(size-p)/d;
      lo=Math.max(lo,Math.min(t,k));hi=Math.min(hi,Math.max(t,k));
      return hi>=lo;
    }
    return clip(a,dx*fx+dz*fz,h)&&clip(b,dx*fz-dz*fx,w);
  }
  const swept=(x,z,u,v,r=0)=>cars.some(c=>hits(c,x,z,u,v,r));
  const blocked=(x,z,r=0)=>swept(x,z,x,z,r);
  // A line capsule bounds the full rectangle including both pairs of
  // corners. Allow parking partly on the shoulder only within the modelled
  // pavement. Cars may not drive through walls to reach a vacant space.
  function clear(p,car){
    const a=car.length/2,dx=Math.sin(p.heading)*a,dz=Math.cos(p.heading)*a;
    return world.inside(p.x,p.z)&&world.inside(p.x-dx,p.z-dz)&&world.inside(p.x+dx,p.z+dz)&&
      !world.swept(p.x-dx,p.z-dz,p.x+dx,p.z+dz,car.width/2+.055);
  }
  const lane=route.oneway ? .32 : .65;
  const start=Math.min(total*.16,38+seed%11);
  const kinds=['taxi','micro','hatch','sedan','coupe','patrol'];
  // Longer, open stretches carry through traffic. Short city blocks also
  // admit the slow taxi and microcar.
  const options=total>550?kinds.slice(2):kinds;
  const bends=[];
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    const turn=Math.acos(Math.max(-1,Math.min(1,a.fx*b.fx+a.fz*b.fz)));
    if(turn>.07)bends.push({at:b.start,limit:Math.sqrt(19/turn)});
  }
  const leader=path.length&&total>36?make(options[seed%options.length],1,start,lane):null;
  let stop=total,offset=lane,s=start,horn=0,prepared=false;
  if(leader&&clear(leader,leader)){
    cars.push(leader);
    leader.speed=VEHICLE_SPECS[leader.kind].cruise;
  }
  let turns=null,branch=null;
  function position(at){
    if(branch&&at>=branch.start)return branch.pose(at);
    const t=Math.max(0,Math.min(1,1-(stop-at)/17));
    return pose(at,lane+(offset-lane)*t*t*(3-2*t));
  }
  function reserve(people){
    // Leave the hand-off clear. Prefer the continuation of the surveyed
    // carriageway when it exists. Otherwise look for a vacant lay-by.
    const empty=(p,r)=>!people.some(q=>(q.x-p.x)**2+(q.z-p.z)**2<r*r);
    function slot(end,side){
      const p=pose(end,side);
      if(!world.road(p.x,p.z)||!empty(p,4)||!clear(p,leader))return false;
      stop=end;offset=side;
      for(let u=end-16;u<end;u+=1){
        const q=position(u);
        if(!clear(q,leader)||!world.road(q.x,q.z)||
           !empty(q,Math.abs(side)>1.5&&end-u<12?3.5:1.55))return false;
      }
      return true;
    }
    let found=false;
    for(const d of [12,8,6]){
      const p=pose(total+d+leader.length/2,lane);
      if(world.road(p.x,p.z)&&slot(total+d,lane)){found=true;break;}
    }
    const curb=Math.min(half-.02,2.77);
    for(let end=total-16;!found&&end>start+30;end-=3){
      found=slot(end,curb)||(route.oneway&&slot(end,-curb));
    }
    if(!found){stop=total;offset=lane;}
    const p=position(stop);
    leader.parkX=p.x;leader.parkZ=p.z;
    // At most one additional parked vehicle on a wide road. Its wheels are
    // inside the curb and it leaves a full passing lane for the first car.
    if(half>=3.2){
      const kind=kinds[(seed+1)%kinds.length];
      for(let at=24;at<Math.min(stop-24,126);at+=11){
        const c=make(kind,2,at,-(half-VEHICLE_SPECS[kind].width*.5-.08));
        if(!route.oneway)c.heading+=Math.PI;
        if(!clear(c,c)||!empty(c,4))continue;
        c.parked=true;
        cars.push(c);break;
      }
    }
    if(leader.kind==='patrol'&&route.turns?.length)
      turns=createEscaleTurns(world,route.turns,t=>pose(t,lane),leader,clear,cars);
    prepared=true;
  }
  function signal(player){
    if(!leader||!cars.length||leader.parked||horn>0||
      Math.hypot(player.x-leader.x,player.z-leader.z)>52||
      world.swept(player.x,player.z,leader.x,leader.z,.05))return 0;
    horn=1.5;return 1;
  }
  let holding=null;
  function stopForLight(c,lights){
    if(!lights)return Infinity;
    for(const line of lights.stops){
      // Stop lines and the vehicle's path share the same arc length.
      // Never pull a car back after its bumper entered the junction.
      const gap=line.at-s-c.length/2;
      if(gap>60||branch&&line.at>branch.turn.at+1)break;
      if(gap<0||line.phase==='green')continue;
      // At amber, brake only if there is enough room. Commit to that
      // decision through the approach so the car doesn't start creeping.
      if(line.phase==='amber'&&holding!==line&&gap<c.speed**2/14+.8)continue;
      holding=line;
      return gap;
    }
    holding=null;
    return Infinity;
  }
  // Exclude the observing car's own body from the line of sight.
  function obscured(unit,player){
    return cars.some(c=>c!==unit&&hits(c,unit.x,unit.z,player.x,player.z,.05));
  }
  function step(dt,player,people=[],lights,patrol){
    if(!cars.length||leader.parked||!Number.isFinite(dt)||dt<=0)return;
    if(!prepared)reserve(people);
    dt=Math.min(.1,dt);
    const c=leader,spec=VEHICLE_SPECS[c.kind];
    const fx=Math.sin(c.heading),fz=Math.cos(c.heading);
    const fix=turns&&patrol?.unit===c?patrol.sighting():null;
    if(fix&&!branch&&(offset===lane||s<stop-17)){
      branch=turns.choose(s,c.speed,fix,stop);
      if(branch){
        // Commit once. Never snap back onto the original street on loss
        // of contact. The patrol will park clear of the intersection.
        stop=branch.stop;offset=lane;
        const end=branch.pose(stop);
        c.parkX=end.x;c.parkZ=end.z;
        c.diversion={node:branch.turn.node,way:branch.turn.way,name:branch.turn.name};
      }
    }
    let room=stop-s;
    // Look ahead only within sight, distinguishing objects on the verge
    // from hazards in the lane. The final body check below also covers
    // sudden incursions after the driver has committed to a turn.
    function observe(q,r){
      const dx=q.x-c.x,dz=q.z-c.z;
      const front=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);
      if(front<=0||front>24||side>c.width/2+r+.18)return;
      if(world.swept(c.x,c.z,q.x,q.z,.05))return;
      room=Math.min(room,front-c.length/2-r-1);
    }
    const radius=player.kind==='coupe'?2.28:player.kind==='streetBike'?1.21:.31;
    observe(player,radius);
    for(const q of people)observe(q,.34);
    let target=Math.min(spec.maxSpeed*(horn>0 ? .83 : 1),Math.sqrt(2*7*Math.max(0,room)));
    const order=patrol?.unit===c?patrol.speedLimit(branch&&fix?branch.target(fix)-s:undefined):Infinity;
    if(branch&&s<=branch.end)
      target=Math.min(target,Math.sqrt(branch.speed**2+20*Math.max(0,branch.start-s)));
    target=Math.min(target,order);
    const gap=stopForLight(c,lights);
    if(gap<Infinity){
      // Prefer a gradual stop 1.5 m short of the paint, leaving clearance
      // for a bumper approaching at an angle on a bend.
      target=Math.min(target,Math.sqrt(2*4.5*Math.max(0,gap-1.5)));
    }
    for(const bend of bends){
      if(bend.at>s+24||branch&&bend.at>=branch.start)break;
      if(bend.at>=s-2)
        target=Math.min(target,Math.sqrt(bend.limit**2+12*Math.max(0,bend.at-s-2)));
    }
    horn=Math.max(0,horn-dt);
    let speed=Math.max(c.speed-spec.brake*dt,Math.min(target,c.speed+dt*spec.accel));
    const limit=s+Math.max(0,gap-.5);
    const at=Math.min(stop,limit,s+(speed+c.speed)*.5*dt);
    if(at===limit)speed=0;
    const p=position(at);
    const headingDelta=Math.atan2(Math.sin(p.heading-c.heading),Math.cos(p.heading-c.heading));
    const ds=Math.hypot(c.x-p.x,c.z-p.z);
    const body={...p,width:c.width,length:c.length};
    // If a vehicle behind us has nudged our conservative safety margin,
    // permit separation rather than holding both actors there forever.
    const approaching=(p.x-player.x)**2+(p.z-player.z)**2<(c.x-player.x)**2+(c.z-player.z)**2;
    if((approaching&&hits(body,player.x,player.z,player.x,player.z,radius))||
       people.some(q=>hits(body,q.x,q.z,q.x,q.z,.34))||!clear(p,c)){
      c.braking=true;c.speed=0;return;
    }
    const angle=Math.atan2(headingDelta*spec.wheelbase,Math.max(.001,ds));
    const lock=Math.max(-spec.maxSteer,Math.min(spec.maxSteer,angle));
    c.steering+=Math.max(-spec.steerRate*dt,Math.min(spec.steerRate*dt,lock-c.steering));
    c.braking=speed<c.speed-.005||room<.5||gap<=1.5||horn>0||order<.1;
    c.travel+=ds;c.rotation=c.travel/spec.wheelRadius%(Math.PI*2);
    c.x=p.x;c.z=p.z;c.y=world.height(p.x,p.z);c.heading=p.heading;
    s=at;c.parked=s>=stop;c.speed=c.parked?0:speed;
  }
  return {cars,step,signal,blocked,swept,obscured};
}
