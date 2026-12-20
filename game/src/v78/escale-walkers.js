// Local actors for a single Escale trip. Paths use the interpreted road
// margins and surveyed footprint collisions, not a pedestrian survey.
function createEscaleWalkers(world,route){
  const radius=.31,half=route.half||2.4,people=[],trails=[];
  const distance=(x,z,p)=>Math.hypot(x-p.x,z-p.z);
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const {points}=route,last=points.length-1,edges=[];
  let total=0;
  for(let i=1;i<=last;i++){
    const [x,z]=points[i-1],[u,v]=points[i],length=Math.hypot(u-x,v-z);
    if(!(length>0))throw Error('Segment piéton invalide.');
    edges.push({x,z,length,fx:(u-x)/length,fz:(v-z)/length,at:total});
    total+=length;
  }
  function offset(e,t,w){
    return {x:e.x+e.fx*t+e.fz*w,z:e.z+e.fz*t-e.fx*w};
  }
  function nearLine(x,z,u,v,p,r){
    const dx=u-x,dz=v-z;
    const t=clamp(((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz||1),0,1);
    return (p.x-x-t*dx)**2+(p.z-z-t*dz)**2<=r*r;
  }
  function clearAxis(p,r){
    return !edges.some(e=>nearLine(e.x,e.z,e.x+e.length*e.fx,e.z+e.length*e.fz,p,r));
  }
  function spawn(role,p,heading){
    const seed=Math.imul(route.way^(people.length*0x85ebca6b),0x9e3779b1)>>>0;
    const actor={role,id:'ped-'+route.way+'-'+people.length,seed,x:p.x,z:p.z,
      y:world.height(p.x,p.z),heading,speed:0,travel:0,gesture:0,parcel:role==='sender'};
    people.push(actor);
    return actor;
  }
  function visible(a,b){
    return !world.swept(a.x,a.z,b.x,b.z,.08);
  }
  function valid(p){
    return world.inside(p.x,p.z)&&Number.isFinite(world.height(p.x,p.z))&&!world.blocked(p.x,p.z,radius);
  }

  // Check both kerbs, including the line across the last metres of the
  // approach. A cross street can occupy both shoulders at the exact endpoint.
  function contact(sender){
    const e=sender?edges[0]:edges.at(-1),t=sender?0:e.length,mark=offset(e,t,0);
    let fallback=null;
    for(const width of [half+.57,half+.39,3,2.7]){
      for(const depth of sender?[2.36,1.66,3.04,.8,0,-.7]:[.42,0,-.64,1,-1.23,1.64]){
        if(Math.hypot(width,depth)>5)continue;
        for(const sign of [-1,1]){
          const p=offset(e,t+depth,width*sign);
          if(!valid(p)||!clearAxis(p,2.60)||!visible(p,mark))continue;
          if(!sender&&(!visible(p,offset(e,t-2,0))||!visible(p,offset(e,t+2,0))))continue;
          if(!world.road(p.x,p.z))return p;
          if(!fallback)fallback=p;
        }
      }
    }
    return fallback;
  }
  for(const sender of [true,false]){
    const p=contact(sender),[x,z]=points[sender?0:last];
    if(!p)throw Error('Remise inaccessible sur la voie '+route.way);
    const actor=spawn(sender?'sender':'receiver',p,Math.atan2(x-p.x,z-p.z));
    trails.push({actor,rest:actor.heading,signal:0});
  }

  // A pedestrian only walks a contiguous, unobstructed stretch. In
  // particular never stitch across a bend, a crossing or a building.
  function pavement(e,side){
    const width=side*(half+.62);
    let first=null,best=null,prior;
    for(let i=1;i<=e.length-1;i++){
      const p=offset(e,i,width);
      if(!valid(p)||world.road(p.x,p.z)||!clearAxis(p,2.87)||
         distance(p.x,p.z,people[0])<1.75||distance(p.x,p.z,people[1])<1.75){
        first=null;
        continue;
      }
      if(!first||world.swept(prior.x,prior.z,p.x,p.z,radius))first=i;
      prior=p;
      if(i-first>=5&&(!best||i-first>best.length))best={a:offset(e,first,width),length:i-first};
    }
    return best;
  }
  const stride=Math.max(32,total/14);
  let required=10;
  for(const e of edges){
    if(e.at+e.length<required||e.length<7||people.length>=16)continue;
    const side=people.length%2?-1:1;
    const path=pavement(e,side)||pavement(e,-side);
    if(!path)continue;
    const {a,length}=path,forward=people.length%3!==0;
    const s=length*(forward ? .22 : .78),x=a.x+e.fx*s,z=a.z+e.fz*s;
    const actor=spawn('walker',{x,z},Math.atan2(e.fx,e.fz)+(forward?0:Math.PI));
    // Expose the full reserved span so decorations can stay out of it.
    actor.path=[[a.x,a.z],[a.x+length*e.fx,a.z+length*e.fz]];
    trails.push({actor,a,length,fx:e.fx,fz:e.fz,s,dir:forward?1:-1,pace:1.04+actor.seed%53/100,
      signal:0,pause:0});
    required+=stride;
  }

  function turn(actor,target,dt){
    const angle=target-actor.heading;
    actor.heading+=clamp(Math.atan2(Math.sin(angle),Math.cos(angle)),-4.8*dt,4.8*dt);
  }
  function signal(player){
    let count=0;
    for(const trail of trails){
      const p=trail.actor;
      if(distance(p.x,p.z,player)>15||!visible(p,player))continue;
      trail.signal=1.2+(p.seed%37)*.01;
      trail.heard=Math.atan2(player.x-p.x,player.z-p.z);
      count++;
    }
    return count;
  }
  function occupied(x,z,cars){
    // Leave room for the planned stop before the driver starts pulling in.
    for(const car of cars){
      if((x-car.parkX)**2+(z-car.parkZ)**2<=2.6**2)return true;
      if(Math.abs(x-car.x)>6||Math.abs(z-car.z)>6)continue;
      const dx=x-car.x,dz=z-car.z,fx=Math.sin(car.heading),fz=Math.cos(car.heading);
      if(Math.abs(dx*fz-dz*fx)<1.4&&Math.abs(dx*fx+dz*fz)<(car.length||4.5)/2+.5)return true;
    }
    return false;
  }
  function step(dt,player,mission,cars=[]){
    if(!(dt>0&&Number.isFinite(dt)))return;
    dt=Math.min(.1,dt);
    for(const trail of trails){
      const p=trail.actor,contact=p.role!=='walker',d=distance(p.x,p.z,player);
      const sender=p.role==='sender';
      p.parcel=sender?mission.phase==='ready':contact&&mission.phase==='done';
      const greet=(p.speaking||contact&&(sender?mission.phase==='ready':mission.phase==='active'))&&d<13&&visible(p,player);
      const alerted=trail.signal>0;
      trail.signal=Math.max(0,trail.signal-dt);
      p.gesture=clamp(p.gesture+(alerted||greet?dt*3:-dt*2),0,1);
      if(contact||alerted||p.speaking&&greet){
        const face=greet?Math.atan2(player.x-p.x,player.z-p.z):alerted?trail.heard:trail.rest;
        turn(p,face,dt);
        p.speed=0;
        continue;
      }
      const target=Math.atan2(trail.fx*trail.dir,trail.fz*trail.dir);
      turn(p,target,dt);
      trail.pause=Math.max(0,trail.pause-dt);
      if(trail.pause>0||Math.cos(target-p.heading)<.8){
        p.speed=0;
        continue;
      }
      const limit=Math.max(0,trail.dir>0?trail.length-trail.s:trail.s);
      const speed=Math.min(trail.pace,p.speed+dt*3,Math.sqrt(4*limit));
      const advance=Math.min(limit,speed*dt),s=trail.s+trail.dir*advance;
      const x=trail.a.x+trail.fx*s,z=trail.a.z+trail.fz*s;
      const safe=player.kind==='coupe'?2.63:player.kind==='streetBike'?1.65:1.04;
      const avoid=d<safe+.3&&distance(x,z,player)<d&&visible(p,player);
      if(avoid||occupied(x,z,cars)||people.some(q=>q!==p&&(x-q.x)**2+(z-q.z)**2<.82**2)){
        p.speed=0;trail.dir*=-1;trail.pause=.75;
        continue;
      }
      p.travel+=advance;p.speed=speed;trail.s=s;
      p.x=x;p.z=z;p.y=world.height(x,z);
      if(limit<=advance){p.speed=0;trail.dir*=-1;trail.pause=.7+(p.seed%50)*.02;}
    }
  }
  function canTransfer(player,mission){
    const picking=mission.phase==='ready';
    if(!picking&&(mission.phase!=='active'||mission.index!==last||mission.missed))return false;
    const [x,z]=points[picking?0:last],p=people[picking?0:1];
    return Math.abs(player.speed)<=.45&&distance(x,z,player)<=4&&distance(p.x,p.z,player)<=5.5&&visible(p,player);
  }
  function blocked(x,z,r=0){
    return people.some(p=>(p.x-x)**2+(p.z-z)**2<=(r+radius)**2);
  }
  function swept(x,z,u,v,r=0){return people.some(p=>nearLine(x,z,u,v,p,r+radius));}
  return {people,step,signal,canTransfer,blocked,swept};
}
