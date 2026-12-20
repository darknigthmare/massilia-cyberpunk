// An occupied patrol has a forward view and a shorter rear view. Parked
// background vehicles (id 2) never act as witnesses. No campaign state.
function createEscalePatrol(world,cars){
  const unit=cars.find(c=>c.id===1&&c.kind==='patrol');
  const state={phase:'idle',during:0,unseen:0,checks:0,lost:0,reason:''};
  let impact=false;
  function observes(player){
    const dx=player.x-unit.x,dz=player.z-unit.z;
    const d=Math.hypot(dx,dz);
    const forward=dx*Math.sin(unit.heading)+dz*Math.cos(unit.heading);
    const range=forward>.42*d?48:forward<-.55*d?28:12;
    return d<=range&&!world.swept(unit.x,unit.z,player.x,player.z,.12);
  }
  function step(dt,player,red){
    if(!unit||!(dt>0)||!Number.isFinite(dt))return;
    const hit=player.kind!=='foot'&&player.blocked&&
      (player.reason==='pedestrian'||player.reason==='vehicle');
    const event=red?'Feu rouge':hit&&!impact?'Collision':'';
    impact=hit;
    if(!event&&state.phase==='idle')return;
    const seen=observes(player);
    if(event&&seen){
      state.reason=event;
      state.phase='request';state.unseen=state.during=0;
      return 'request';
    }
    if(state.phase==='idle')return;
    // The local check is conducted over the courier's radio. A lost
    // visual fix expires; the unit cannot locate the rider behind a wall.
    state.unseen=seen?0:state.unseen+dt;
    if(state.unseen>=8){
      state.lost++;
      state.phase='idle';state.during=state.unseen=0;
      return 'lost';
    }
    state.during=Math.abs(player.speed)<=.12?state.during+dt:0;
    state.phase=state.during>0?'checking':seen?'request':'search';
    if(state.during>=3-1e-8){
      state.checks++;
      state.phase='idle';state.during=state.unseen=0;
      return 'cleared';
    }
  }
  return {state,step,unit};
}
