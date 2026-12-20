// An occupied patrol has a forward view and a shorter rear view. Parked
// background vehicles (id 2) never act as witnesses. No campaign state.
function createEscalePatrol(world,cars,obscured){
  const unit=cars.find(c=>c.id===1&&c.kind==='patrol');
  const state={phase:'idle',during:0,unseen:0,checks:0,lost:0,reason:'',
    mode:'idle',visible:false,range:null,fast:0,requests:0};
  let impact=false,fix=null;
  function observe(player){
    const dx=player.x-unit.x,dz=player.z-unit.z;
    const d=Math.hypot(dx,dz);
    const forward=dx*Math.sin(unit.heading)+dz*Math.cos(unit.heading);
    const range=forward>.42*d?48:forward<-.55*d?28:12;
    if(d>range||world.swept(unit.x,unit.z,player.x,player.z,.12)||
       obscured?.(unit,player))return null;
    return {x:player.x,z:player.z,heading:player.heading,speed:player.speed,range:d,forward};
  }
  function finish(result){
    if(result==='cleared')state.checks++;else state.lost++;
    state.phase=state.mode='idle';state.during=state.unseen=state.fast=0;
    state.visible=false;state.range=fix=null;
    return result;
  }
  function step(dt,player,red){
    if(!unit||!(dt>0)||!Number.isFinite(dt))return;
    const vehicle=player.kind!=='foot';
    const hit=vehicle&&player.blocked&&(player.reason==='pedestrian'||player.reason==='vehicle');
    const incident=vehicle&&red?'Feu rouge':hit&&!impact?'Collision':'';
    impact=hit;
    // The local speed rule is fictional. It requires a continuous second
    // of optical contact above 54 km/h, never a remote speed reading.
    const fast=vehicle&&player.speed>15;
    if(!incident&&!fast&&state.phase==='idle'){state.fast=0;return;}
    const seen=observe(player);
    state.fast=seen&&fast&&state.phase==='idle'?Math.min(1,state.fast+dt):0;
    const reason=incident||(state.fast>=1-1e-8?'Vitesse':'');
    if(state.phase==='idle'&&(!reason||!seen))return;
    if(!seen){
      // A stopped rider behind a wall cannot complete a visual check.
      state.unseen+=dt;
      if(state.unseen>=8-1e-8)return finish('lost');
      state.during=0;state.phase='search';state.mode='search';
      state.visible=false;state.range=null;
      return;
    }
    fix=seen;
    state.visible=true;state.range=seen.range;state.unseen=0;
    // If the rider is behind, brake progressively in the lane. Do not
    // reverse into traffic or route through a building to close the gap.
    state.mode=unit.parked||seen.forward<=0?'hold':'follow';
    if(reason){
      const first=state.phase==='idle';
      state.reason=reason;
      state.phase='request';state.fast=state.during=0;
      if(first){state.requests++;return 'request';}
      return;
    }
    state.during=Math.abs(player.speed)<=.12?state.during+dt:0;
    state.phase=state.during>0?'checking':'request';
    if(state.during>=3-1e-8)return finish('cleared');
  }
  // The driver can project only the last sighting onto a side street.
  // Search never uses the hidden player's current coordinates.
  const sighting=()=>fix&&state.mode!=='hold'?{...fix}:null;
  function speedLimit(along){
    if(!fix||!unit||state.phase==='idle')return Infinity;
    if(state.mode==='hold')return 0;
    const gap=along??((fix.x-unit.x)*Math.sin(unit.heading)+(fix.z-unit.z)*Math.cos(unit.heading));
    const searching=state.mode==='search';
    const room=Math.max(0,gap-(searching?1.5:6));
    return Math.min(searching?6:15.3,Math.sqrt(10*room),1.25*room);
  }
  return {state,step,unit,speedLimit,sighting};
}
