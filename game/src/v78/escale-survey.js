// An exterior trace, never a claim of access to the named building. B is
// the hand-off from the courier route. A reading alone cannot finish a trip.
function createEscaleSurvey(world,spec){
  const out=spec.points.map(p=>p.slice()),turn=out.length-1;
  if(turn<1||out.some(p=>p.length!==2||!p.every(Number.isFinite)))throw Error('Relevé incomplet');
  const points=out.concat(out.slice(0,-1).reverse()),last=2*turn;
  const metres=[0];
  for(let i=1;i<=last;i++){
    const [x,z]=points[i],a=points[i-1];
    const d=Math.hypot(x-a[0],z-a[1]);
    if(d<.01)throw Error('Point de relevé en double');
    metres.push(metres[i-1]+d);
  }
  const total=metres[last];
  const state={phase:'ready',node:spec.node,points,home:points[0],site:points[turn],
    index:0,turn,target:points[0],total,elapsed:0,remaining:total,range:0,
    progress:0,rejoin:false,travel:0};
  let previous=null,next=0;
  const valid=p=>p&&p.valid!==false&&p.kind==='foot'&&[p.x,p.z,p.speed].every(Number.isFinite);
  const gap=(p,i)=>Math.hypot(p.x-points[i][0],p.z-points[i][1]);
  const reaches=(p,i,r)=>gap(p,i)<=r&&!world.swept(p.x,p.z,...points[i],.08);
  function guide(p){
    const i=state.rejoin?Math.max(0,next-1):next;
    state.index=i;state.target=points[i];state.range=gap(p,i);
    // Do not display 100% before returning the reading.
    const d=i>0?Math.max(metres[i-1],metres[i]-state.range):0;
    state.remaining=total-d;
    state.progress=Math.min(.99,d/total);
  }
  function canInteract(p){
    if(!valid(p)||Math.abs(p.speed)>.12||state.rejoin)return false;
    if(state.phase==='ready')return reaches(p,0,4);
    if(state.phase!=='scan'&&state.phase!=='report')return false;
    return previous&&Math.hypot(previous.x-p.x,previous.z-p.z)<.02&&reaches(p,next,1.4);
  }
  function interact(p){
    if(!canInteract(p))return false;
    if(state.phase==='ready'){
      state.phase='out';
      next=reaches(p,0,1.4)?1:0;
    }else if(state.phase==='scan'){
      state.phase='back';next=turn+1;
    }else{
      state.phase='done';state.target=null;state.progress=1;state.remaining=0;
      return true;
    }
    previous={x:p.x,z:p.z};guide(p);
    return true;
  }
  function step(dt,p){
    if(!(dt>0)||!Number.isFinite(dt)||!previous||state.phase==='done')return;
    if(!valid(p)){state.rejoin=true;return;}
    state.elapsed+=dt;
    const d=Math.hypot(p.x-previous.x,p.z-previous.z);
    const jump=d>.12+Math.min(dt,1)*5.7;
    previous={x:p.x,z:p.z};
    if(jump)state.rejoin=true;
    else state.travel+=d;
    if(state.rejoin){
      if(!jump&&reaches(p,Math.max(0,next-1),1.4))state.rejoin=false;
      guide(p);return;
    }
    const finish=state.phase==='out'?turn:last;
    if(state.phase==='out'||state.phase==='back'){
      while(next<finish&&reaches(p,next,1.4))next++;
      if(next===finish&&reaches(p,next,1.4))state.phase=finish===turn?'scan':'report';
    }
    guide(p);
  }
  return {state,step,interact,canInteract};
}
