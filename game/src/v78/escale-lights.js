// OSM anchors and travel directions are separate from the simulated stop
// lines and timings. All distances use the local Lambert-93 metre frame.
function createEscaleLights(world,route){
  const heads=[],stops=[],edges=[];
  const half=route.half||2.4;
  let length=0,time=0,violations=0;
  function edge([x,z],[a,b],width,start){
    const len=Math.hypot(a-x,b-z);
    if(len>0)return {x,z,fx:(a-x)/len,fz:(b-z)/len,half:width,len,start};
  }
  for(let i=1;i<route.points.length;i++){
    const e=edge(route.points[i-1],route.points[i],half,length);
    if(e){edges.push(e);length+=e.len;}
  }
  function project(e,x,z){
    const dx=x-e.x,dz=z-e.z;
    const t=Math.max(0,Math.min(e.len,dx*e.fx+dz*e.fz));
    const distance=Math.hypot(dx-t*e.fx,dz-t*e.fz);
    return {distance,at:e.start+t,edge:e};
  }
  function nearest(x,z){
    let best=null;
    for(const e of edges){
      const p=project(e,x,z);
      if(!best||p.distance<best.distance)best=p;
    }
    return best;
  }
  function nearbyRoad(x,z){
    // Each road section in the local grid has an owner at its midpoint,
    // up to 27.5 m from the end. Use its orientation for scenery only.
    let best=null;
    for(const tile of world.tiles?.(x,z,55)||[])for(const r of tile.roads){
      const e=edge(r.a,r.b,r.half,0);
      if(!e)continue;
      const p=project(e,x,z);
      if(!best||p.distance<best.distance)best=p;
    }
    return best?.edge;
  }
  for(const [kind,x,z,id] of route.objects||[]){
    if(kind!=='signal')continue;
    const p=nearest(x,z);
    if(!p)continue;
    const [onWay,direction]=route.signals?.[id]||[false,0];
    const axis=onWay?p.edge:(nearbyRoad(x,z)||p.edge);
    const sign=direction===-1?-1:1;
    // Keep an approach gap before the line. An OSM node on the same
    // longer way can also be outside the actual chosen contract section.
    const active=onWay&&sign>0&&p.distance<=2&&p.at>=13;
    heads.push({id,x,z,fx:sign*axis.fx,fz:sign*axis.fz,half:axis.half,active,
      at:onWay?p.at:null,stop:null,phase:'red'});
  }
  const controls=new Map();
  for(const head of heads.filter(h=>h.active).sort((a,b)=>a.at-b.at)){
    const prior=stops[stops.length-1];
    let line=prior;
    const at=head.at-4;
    if(!prior||at-prior.at>18){
      const e=edges.find(r=>at<=r.start+r.len);
      const x=e.x+e.fx*(at-e.start),z=e.z+e.fz*(at-e.start);
      line={id:head.id,at,x,z,fx:e.fx,fz:e.fz,half,phase:'red',remaining:0};
      stops.push(line);
    }
    head.stop=line.at;
    controls.set(head.id,line);
  }
  // Opposite approaches share green. Perpendicular approaches at the
  // same junction wait for a one-second all-red clearance in each direction.
  const groups=[];
  for(const h of heads){
    const line=controls.get(h.id);
    if(line){groups.push({h,line});continue;}
    let link=null,best=21;
    for(const other of heads){
      if(!other.active)continue;
      const d=Math.hypot(other.x-h.x,other.z-h.z);
      if(d<best){best=d;link=controls.get(other.id);}
    }
    if(!link)link=groups.find(g=>g.axis===g.h&&Math.hypot(g.h.x-h.x,g.h.z-h.z)<21)?.axis;
    const axis=link||h;
    groups.push({h,axis,cross:Math.abs(h.fx*axis.fx+h.fz*axis.fz)<.7});
  }
  // Quantise below the timestep to make exact transitions independent of
  // whether the elapsed time arrived as one step or repeated small ones.
  const clock=(id,t)=>(Math.round(t*1e8)/1e8+(id*9)%25)%25;
  function update(){
    for(const line of stops){
      const t=clock(line.id,time);
      line.phase=t<13?'green':t<16?'amber':'red';
      line.remaining=(t<13?13:t<16?16:25)-t;
    }
    for(const {h,line,axis,cross} of groups){
      if(line){h.phase=line.phase;continue;}
      const t=clock(axis.id,time);
      h.phase=cross?(t<17||t>=24?'red':t<21?'green':'amber'):
        (t<13?'green':t<16?'amber':'red');
    }
  }
  update();

  // Match the physical vehicle lengths. A foot traveller has no bumper.
  const nose=p=>p.kind==='streetBike'?1.09:p.kind==='coupe'?2.025:0;
  function ahead(player){
    if(!stops.length||!nose(player))return null;
    const p=nearest(player.x,player.z);
    const fx=Math.sin(player.heading),fz=Math.cos(player.heading);
    const facing=fx*p.edge.fx+fz*p.edge.fz;
    if(p.distance>half||facing<.45)return null;
    for(const line of stops){
      const {id,at,phase,remaining}=line;
      if(at+5<p.at)continue;
      if(at-p.at>84)break;
      // Along the route on bends, normal to the painted line close up.
      const distance=at-p.at<5?
        (line.x-player.x-nose(player)*fx)*line.fx+(line.z-player.z-nose(player)*fz)*line.fz:
        at-p.at-nose(player)*facing;
      if(distance>=0&&distance<=80)return {id,at,phase,remaining,distance};
    }
    return null;
  }
  function step(dt,player,previous){
    if(!(dt>0)||!Number.isFinite(dt)||!heads.length)return;
    if(player&&previous&&nose(player)&&player.kind===previous.kind&&player.speed>=0){
      const n=nose(player);
      const fx=Math.sin(player.heading),fz=Math.cos(player.heading);
      const x=previous.x+n*Math.sin(previous.heading),z=previous.z+n*Math.cos(previous.heading);
      const dx=player.x+n*fx-x,dz=player.z+n*fz-z;
      const forward=(player.x-previous.x)*fx+(player.z-previous.z)*fz;
      if(forward>0)for(const line of stops){
        if(fx*line.fx+fz*line.fz<.45)continue;
        const u=line.x-x,v=line.z-z;
        const gap=u*line.fx+v*line.fz,advance=dx*line.fx+dz*line.fz;
        if(gap<0||advance<=gap)continue;
        const t=gap/advance;
        if(Math.abs((u-t*dx)*line.fz-(v-t*dz)*line.fx)>line.half)continue;
        // Test the crossing instant, even if the light changes mid-frame.
        if(clock(line.id,time+dt*t)>=16)violations++;
      }
    }
    time=(time+dt)%25;
    update();
  }
  return {heads,stops,step,ahead,get violations(){return violations;}};
}
