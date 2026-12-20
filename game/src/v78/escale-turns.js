// One local diversion for an occupied patrol. Only junctions which share
// an OSM node and have an admissible outgoing direction enter this list.
// The incoming lane uses contract arc length. The outgoing axis is a short
// chord of the selected side street, joined by a tangent circular arc.
function createEscaleTurns(world,turns,lanePose,leader,clear,cars){
  const spec=VEHICLE_SPECS.patrol;
  const radius=spec.wheelbase/Math.tan(spec.maxSteer)+.35;
  const speed=Math.sqrt(4*radius),plans=new Map();
  function valid(p){
    const fx=Math.sin(p.heading),fz=Math.cos(p.heading);
    if(!clear(p,leader)||!world.road(p.x,p.z))return false;
    for(const a of [-1,1])for(const b of [-1,1]){
      const u=p.x+a*fx*spec.wheelbase/2+b*fz*spec.width*.42;
      const v=p.z+a*fz*spec.wheelbase/2-b*fx*spec.width*.42;
      if(!world.road(u,v)||!world.inside(u,v))return false;
    }
    // A conservative capsule around any parked vehicle, including mirrors.
    for(const c of cars)if(c!==leader&&Math.hypot(p.x-c.x,p.z-c.z)<
        .5*(Math.hypot(spec.width,spec.length)+Math.hypot(c.width,c.length)))return false;
    return true;
  }
  function fit(turn,offset){
    const {at,points}=turn,[x,z]=points[0];
    // Aim into the first straight stretch, without cutting the next bend.
    let length=0,dx,dz;
    for(const [u,v] of points.slice(1)){
      const d=Math.hypot(u-x,v-z);
      if(d<.1)continue;
      if(length>0&&((u-x)*dx+(v-z)*dz<.97*d||d<length))break;
      dx=(u-x)/d;dz=(v-z)/d;length=Math.min(36,d);
      if(length===36)break;
    }
    if(length<12)return null;
    // Intersect the actual offset approach with the outgoing ray, then
    // step back by the tangent length. Refine on the incoming lane itself.
    const approach=lanePose(at).heading;
    const sideSign=Math.sign(dx*Math.cos(approach)-dz*Math.sin(approach));
    // Open the exit line slightly on a narrow corner. Only the trajectory
    // moves. Wheel contacts, the street and wall clearance stay unchanged.
    const u=x-dz*offset*sideSign,v=z+dx*offset*sideSign;
    let start=at,entry,angle;
    for(let i=0;i<4;i++){
      entry=lanePose(start);
      const fx=Math.sin(entry.heading),fz=Math.cos(entry.heading);
      const cross=dx*fz-dz*fx;
      angle=Math.atan2(cross,dx*fx+dz*fz);
      if(Math.abs(angle)<.45||Math.abs(angle)>2.12)return null;
      const gap=((v-entry.z)*dx-(u-entry.x)*dz)/cross;
      const delta=gap-radius*Math.tan(Math.abs(angle)/2);
      if(Math.abs(delta)<.04)break;
      start+=delta;
      if(i===3||start<0||start>at||start<at-20)return null;
    }
    const sign=Math.sign(angle),end=start+radius*Math.abs(angle);
    const arc=t=>{
      const heading=entry.heading+sign*(t-start)/radius;
      return {x:entry.x+sign*radius*(Math.cos(entry.heading)-Math.cos(heading)),
        z:entry.z+sign*radius*(Math.sin(heading)-Math.sin(entry.heading)),heading};
    };
    const exit=arc(end),advance=(exit.x-x)*dx+(exit.z-z)*dz;
    const pose=t=>t<end?arc(t):{x:exit.x+dx*(t-end),z:exit.z+dz*(t-end),heading:exit.heading};
    const along=p=>(p.x-x)*dx+(p.z-z)*dz;
    const side=p=>Math.abs((p.x-x)*dz-(p.z-z)*dx);
    // Keep the entire turn or reject it. A blocked downstream stretch can
    // shorten a diversion, provided the vehicle can still clear the corner.
    let stop=start;
    for(let t=start;t<=end+length-advance-spec.length/2;t+=.4){
      const p=pose(t);
      if(!valid(p)||Math.abs(world.height(p.x,p.z)-world.height(pose(stop).x,pose(stop).z))>.15)break;
      stop=t;
    }
    if(stop<end+4)return null;
    return {start,end,stop,pose,along,side,turn,speed,dx,dz,
      target:p=>Math.min(stop,end+along(p)-advance)};
  }
  function choose(s,v,fix,stop){
    if(!fix)return null;
    let best=null,score=Infinity;
    for(const turn of turns){
      if(turn.at<s+2||turn.at>s+47||turn.at>stop-2)continue;
      if(!plans.has(turn))plans.set(turn,fit(turn,0)||fit(turn,.6)||fit(turn,1.15));
      const p=plans.get(turn);
      if(!p||p.start<s+Math.max(0,(v*v-speed*speed)/24))continue;
      // A clearly observed heading change at a junction is evidence even
      // before the vehicle fully leaves the courier lane.
      const leaving=fix.speed>2&&p.dx*Math.sin(fix.heading)+p.dz*Math.cos(fix.heading)>.85;
      if(p.along(fix)<(leaving?1.6:4))continue;
      const main=lanePose(turn.at);
      const lateral=Math.abs((fix.x-main.x)*Math.cos(main.heading)-(fix.z-main.z)*Math.sin(main.heading));
      const d=p.side(fix);
      if(lateral<(leaving?1.6:3.6)||d>2.65||d>=score)continue;
      score=d;best=p;
    }
    return best;
  }
  return {choose};
}
