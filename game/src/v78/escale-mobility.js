// One coordinator for the runtime and physical route tests. Only the player
// sees the additional contact layer. NPCs query the original survey and the
// current actor lists, so they cannot collide with their own previous pose.
function createEscaleMobility(world,route,kind,spawn=route.points){
  const [[x,z],[a,b]]=spawn;
  const walkers=createEscaleWalkers(world,route),traffic=createEscaleTraffic(world,route);
  const lights=createEscaleLights(world,route);
  let nearPeople=false,nearCars=false,contact='';
  function blocked(x,z,r){
    // Spawn and vehicle changes must use the requested body's actual shape.
    if(world.blocked(x,z,r))return true;
    if(walkers.blocked(x,z,r))contact='pedestrian';
    else if(traffic.blocked(x,z,r))contact='vehicle';
    else return false;
    return true;
  }
  function swept(x,z,u,v,r){
    if(world.swept(x,z,u,v,r))return true;
    if(nearPeople&&walkers.swept(x,z,u,v,r))contact='pedestrian';
    else if(nearCars&&traffic.swept(x,z,u,v,r))contact='vehicle';
    else return false;
    return true;
  }
  const layer={...world,blocked,swept};
  const drive=createEscalePhysics(layer,{x,z,heading:Math.atan2(a-x,b-z)},kind);
  const {state}=drive;
  if(contact&&!state.valid)state.reason=contact;
  function step(dt,controls,mission,patrol){
    if(!state.valid||!Number.isFinite(dt)||dt<=0)return state;
    // Keep mobile actor decisions at least as frequent as the 100 ms
    // maximum runtime frame. The drive still performs its 120 Hz sweeps.
    const duration=Math.min(1,dt),n=Math.ceil(duration*10),h=duration/n;
    let stopped='';
    for(let i=0;i<n;i++){
      // Every contact disc (including the coupe bumper) stays within
      // 2.2 m of the player. The fastest vehicle is capped at 17.2 m/s.
      const reach=2.2+18*h;
      nearPeople=walkers.blocked(state.x,state.z,reach);
      nearCars=traffic.blocked(state.x,state.z,reach);
      const previous={x:state.x,z:state.z,heading:state.heading,kind:state.kind};
      contact='';
      drive.step(h,stopped?{brake:true}:controls);
      if(state.blocked)stopped=contact||state.reason;
      walkers.step(h,state,mission,traffic.cars);
      // Both drivers see the same phase. Advance the clock only after
      // their motion has been assessed, never from a camera/render tick.
      traffic.step(h,state,walkers.people,lights,patrol);
      lights.step(h,state,previous);
    }
    if(stopped){state.reason=stopped;state.blocked=true;}
    return state;
  }
  const signal=()=>walkers.signal(state)+traffic.signal(state);
  const canTransfer=mission=>state.valid&&walkers.canTransfer(state,mission);
  return {state,step,setKind:drive.setKind,people:walkers.people,cars:traffic.cars,carBetween:traffic.swept,obscured:traffic.obscured,lights,signal,canTransfer};
}
