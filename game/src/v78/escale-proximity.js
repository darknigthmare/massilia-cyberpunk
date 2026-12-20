// A short prediction from local, unobstructed motion only. No path, future
// turn or police intent is read. Stop predicting as soon as contact is lost.
function escaleProximity(world,drive){
  const s=drive.state,fx=Math.sin(s.heading),fz=Math.cos(s.heading);
  const ahead=s.kind==='foot'?.29:s.kind==='streetBike'?1.09:2.025;
  const width=s.kind==='coupe'?.97:s.kind==='streetBike'?.45:.29;
  const vx=s.speed*fx,vz=s.speed*fz;
  let best=null;
  function observe(p,car){
    const x=p.x-s.x,z=p.z-s.z;
    if(Math.abs(x)>36||Math.abs(z)>36)return;
    const d=Math.hypot(x,z);
    if(!(d>.01)||d>36)return;
    const hx=Math.sin(p.heading),hz=Math.cos(p.heading);
    const dx=p.speed*hx-vx,dz=p.speed*hz-vz;
    const closing=-(x*dx+z*dz)/d;
    if(closing<1.6)return;
    // Intersect the interval of overlap on the separating axes of both
    // oriented vehicle bodies. A pedestrian has the same radius on all axes.
    let begin=0,end=2.2;
    function axis(a,b){
      const size=width*Math.abs(a*fz-b*fx)+ahead*Math.abs(a*fx+b*fz)+.28+
        (car?.5*(p.length*Math.abs(a*hx+b*hz)+p.width*Math.abs(a*hz-b*hx)):.31);
      const q=a*x+b*z,v=a*dx+b*dz;
      if(Math.abs(v)<1e-6)return Math.abs(q)<=size;
      const lo=(-size-q)/v,hi=(size-q)/v;
      begin=Math.max(begin,Math.min(lo,hi));end=Math.min(end,Math.max(lo,hi));
      return begin<=end;
    }
    if(!axis(fx,fz)||!axis(fz,-fx)||car&&(!axis(hx,hz)||!axis(hz,-hx)))return;
    if(best&&begin>=best.seconds)return;
    if(world.swept(s.x,s.z,p.x,p.z,.12)||!car&&drive.carBetween(s.x,s.z,p.x,p.z,.06))return;
    const lateral=(x*fz-z*fx)/d;
    const side=Math.abs(lateral)>.65?(lateral>0?'à gauche':'à droite'):x*fx+z*fz>0?'devant':'derrière';
    best={seconds:begin,distance:d,side,type:car?'Véhicule':'Piéton',x:p.x,z:p.z};
  }
  for(const p of drive.cars)observe(p,true);
  if(s.kind!=='foot')for(const p of drive.people)observe(p,false);
  return best;
}
