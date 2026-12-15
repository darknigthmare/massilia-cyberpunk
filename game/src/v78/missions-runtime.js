/* Reuse the existing45 GPS and authored road graph; no pickup ledger is added. */
function v78CallRouteFailure45(vehicleOnly){
  return !V45.settings.routePlanner?'Planificateur GPS désactivé. Destination GPS conservée.':
    vehicleOnly?'Aucune liaison routière connue depuis ce secteur. Destination GPS conservée.':
      'Aucune liaison piétonne connue depuis ce secteur. Destination GPS conservée.';
}
function v78TraceCall45(id){
  const call=V45_CALL_BY_ID[id],record=call&&V45.calls[id];
  if(!call||record?.status!=='active')return false;
  const escort=call.type==='escort',target=escort?record.targetZone:record.zone;
  const label=escort?`${call.title} · acheminement`:call.title;
  if(!v45SetDestination(target,label,escort)){
    announce(v78CallRouteFailure45(escort),4);return false;
  }
  announce(`Itinéraire ${escort?'véhicule':'piéton'} chargé · ${WORLD.zones[target]?.title||target}`,3);
  return true;
}
function v78EscortDialogue45(call,record){
  const owned=v77CallRoute45(call,record),manual=!!V45.route?.targetZone&&!owned;
  const guided=v77AutoDestination45(record.targetZone,`${call.title} · acheminement`,true,owned);
  const destination=WORLD.zones[record.targetZone]?.title||record.targetZone;
  const message=guided?`Le trajet véhicule est chargé dans le GPS. Rejoignez ${destination} en véhicule.`:
    manual?`Destination GPS conservée. Rejoignez ${destination} en véhicule ; le bouton Tracer de l’appel permet de charger son trajet.`:
      v78CallRouteFailure45(true);
  showDialogue(call.title,[message],[{label:'Fermer'}],D[call.district]?.name||call.district,'ESCORTE');
  return true;
}
// Bearings use the same +Z forward, +X right basis as player motion. The
// distance starts at the car, not at the chase camera behind it.
const v78Arrows45=['↑','↗','→','↘','↓','↙','←','↖'];
function v78Bearing45(point){
  const origin=state.driving?v45CurrentVehicle():camera;
  if(!origin||!point||!Number.isFinite(camera.yaw)||!Number.isFinite(origin.x)||
    !Number.isFinite(origin.z)||!Number.isFinite(point.x)||!Number.isFinite(point.z))return '';
  const dx=point.x-origin.x,dz=point.z-origin.z,meters=Math.round(Math.hypot(dx,dz));
  if(!meters)return '◎ &lt; 1 m';
  const turn=Math.round((Math.atan2(dx,dz)-camera.yaw)*4/Math.PI);
  return v78Arrows45[(turn%8+8)%8]+' '+meters+' m';
}
function v78LocalGoal45(){
  const tracked=V45.tracked,objects=zone?.interactables,manual=!!V45.route.targetZone;
  if(!tracked||!objects||!V45.settings.operationTracker)return;
  if(tracked.kind==='call'){
    const call=V45_CALL_BY_ID[tracked.id],record=V45.calls[tracked.id];
    if(!call||call.type==='combat'||record?.status!=='active'||record.zone!==zone.id||
      V45.director.activeCall!==tracked.id||(manual&&!v77CallRoute45(call,record)))return;
    return objects.find(o=>o.type==='v45CallNode'&&o.callId===tracked.id);
  }
  if(tracked.kind!=='operation')return;
  const op=V45_OPERATION_BY_ID[tracked.id],record=V45.operations[tracked.id];
  if(!op||!record)return;
  if(record.status==='return'&&zone.id==='station-exterior'&&(!manual||v77OperationReturnRoute45(op)))
    return objects.find(o=>o.type==='v45CommandConsole'&&o.id==='v45-command-console');
  const step=op.steps[record.step];
  if(record.status!=='active'||step?.zone!==zone.id||step.kind==='drive'||step.kind==='combat'||
    (manual&&!v77OperationStepRoute45(op,step)))return;
  return objects.find(o=>o.type==='v45OperationNode'&&o.operationId===tracked.id&&o.step===record.step);
}
function v78GPSText45(value){
  return String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}
// Only an exact tracked driving objective requires a vehicle on entry. A road
// destination, even at the same coordinates, may just be a personal waypoint.
function v78TrackedDrive45(){
  const tracked=V45.tracked,route=V45.route;
  if(!V45.settings.routePlanner||!V45.settings.operationTracker||!tracked||!route.vehicleOnly||!route.targetZone)return false;
  if(tracked.kind==='operation'){
    const op=V45_OPERATION_BY_ID[tracked.id],record=V45.operations[tracked.id],step=op?.steps[record?.step];
    return record?.status==='active'&&step?.kind==='drive'&&v77OperationStepRoute45(op,step);
  }
  if(tracked.kind==='call'){
    const call=V45_CALL_BY_ID[tracked.id],record=V45.calls[tracked.id];
    return V45.director.activeCall===tracked.id&&call?.type==='escort'&&record?.status==='active'&&
      v77RouteMatches45(record.targetZone,`${call.title} · acheminement`,true);
  }
  return tracked.kind==='race'&&V45.raceActive?.id===tracked.id&&v77RaceRoute45(V45.raceActive);
}
function v78Closest45(points,origin,eligible){
  let best=null,distance=Infinity;
  for(const point of points||[]){
    const d=(point.x-origin.x)**2+(point.z-origin.z)**2;
    if(d<distance&&eligible(point)){best=point;distance=d;}
  }
  return best;
}
function v78ParkedCar45(v){
  return v.pilotable&&!v.hidden&&!v.ai&&!v.disabled&&!v.police&&v.condition>0&&
    Math.abs(v.speed??0)<=.45&&(v.y??0)<=.9&&!isFlyingVehicleKind(v.kind)&&!isWaterVehicleKind(v.kind);
}
function v78ReturnGate45(p){
  return p.v44VehiclePassable&&p.v53LegalTravel!==false&&WORLD.zones[p.target]?.portals?.some(back=>
    back.target===zone.id&&back.code===p.code&&back.v44VehiclePassable&&back.v53LegalTravel!==false);
}
// At the gate, pointing back at its centre can turn the player away from the
// exit. Mirror v44TryVehicleSeam's distance and travel vector for hints only.
// The native transition still owns cooldown, handoff and checkpoint credit.
function v78GateHint45(car,gate,missed){
  if(!gate?.v44VehiclePassable||gate.v53LegalTravel===false||!Number.isFinite(car.heading))return '';
  const radius=Math.max(4.4,(vehicleSpec(car).length||4)*.72+2);
  const delay=window.__SOMA_V44__?.vehicleSeamDelay;
  // For a return through the same gate keep the warning in view while
  // braking, even when the bike coasts beyond the crossing radius.
  const waiting=!missed&&delay>0&&Number.isFinite(delay);
  // Subtracting a portal position from its 4.4 m arrival can round up a
  // few ulps. Stabilise only the display at that shared boundary.
  if(!(Math.hypot(car.x-gate.x,car.z-gate.z)<=radius+(waiting?4:1e-8)))return '';
  const nearest=v78Closest45(zone.portals,car,p=>p.v44VehiclePassable&&p.v53LegalTravel!==false);
  if(nearest!==gate)return '';
  const out={N:Math.PI,S:0,W:-Math.PI/2,E:Math.PI/2}[gate.side];
  if(!Number.isFinite(out))return '';
  const delta=out-car.heading,forward=Math.cos(delta);
  let cue;
  // A return through the same gate can require a gear change with no
  // steering. Distinguish the nose of the vehicle from its current motion.
  if(waiting){
    cue=Math.abs(car.speed||0)<.05?'Rester à l’arrêt':forward>=.45?'Freiner puis avancer':
      forward<-.92?'Freiner puis reculer':'Freiner';
  }else if(forward>=.45){
    cue=car.speed<0?'↑ Repartir en marche avant':car.speed>=.35?'↑ Garder ce cap':'↑ Avancer doucement';
  }else if(forward<=-.45&&car.speed<0){
    cue=car.speed<=-.35?'↓ Garder ce cap en reculant':'↓ Reculer doucement';
  }else if(forward<-.92&&!missed){
    cue=car.speed>0?'↓ Freiner puis reculer':'↓ Reculer doucement';
  }else cue=forward<-.92?'↶ Faire demi-tour':Math.sin(delta)>0?'→ Orienter à droite':'← Orienter à gauche';
  const task=missed?'Sortir puis revenir ici au volant':v78GPSText45(V45.route.label);
  const status=waiting?'Attendre '+(Math.ceil(delay*10)/10).toFixed(1).replace('.',',')+' s':
    missed?'RETOUR REQUIS':'ITINÉRAIRE';
  return `<small>${status} · Sortie ${v78GPSText45(gate.code)}</small><b>${cue}</b><span>${task}</span>`;
}
function v78DriveGuidance45(info){
  if(!v78TrackedDrive45()||V45.route.path[0]!==zone.id)return '';
  const missed=V45.route.targetZone===zone.id;
  if(window.__SOMA_V44__?.state()?.settings?.seamlessTravel===false)
    return '<small>ÉTAPE EN VÉHICULE</small><b>Transitions désactivées</b><span>Options · Activer « Transitions continues »</span>';
  if(!state.driving){
    const car=v78Closest45(zone.vehicles,camera,v78ParkedCar45),bearing=v78Bearing45(car);
    const task=missed?'Sortir puis revenir au volant':'Prendre le volant';
    const detail=bearing?bearing+' · '+v78GPSText45(car.displayName||'Véhicule routier'):'Chercher un véhicule routier';
    return `<small>ÉTAPE EN VÉHICULE${bearing?' · ligne directe':''}</small><b>${detail}</b><span>${task}</span>`;
  }
  const car=v45CurrentVehicle();
  if(!car)return '';
  if(isFlyingVehicleKind(car.kind)||isWaterVehicleKind(car.kind))
    return '<small>ÉTAPE EN VÉHICULE</small><b>Véhicule routier requis</b><span>Le passage se franchit par la route.</span>';
  const gate=missed?v78Closest45(zone.portals,car,v78ReturnGate45):
    info?.portal&&zone.portals?.find(p=>p.target===info.next&&p.code===info.portal.code);
  const hint=v78GateHint45(car,gate,missed);
  if(hint||!missed)return hint;
  const bearing=v78Bearing45(gate);
  return bearing?`<small>RETOUR REQUIS · ligne directe</small><b>${bearing} · Sortie ${v78GPSText45(gate.code)}</b><span>Sortir puis revenir ici au volant</span>`:
    '<small>RETOUR REQUIS</small><b>Revenir ici au volant</b><span>Aucun passage aller-retour confirmé</span>';
}
function v78Guidance45(info){
  if(!V45.settings.routePlanner||!zone)return '';
  const drive=v78DriveGuidance45(info);
  if(drive)return drive;
  if(info){
    if(zone.id!==V45.route.path[0])return '';
    const portal=info.portal&&zone.portals?.find(p=>p.target===info.next&&p.code===info.portal.code);
    const bearing=v78Bearing45(portal);
    const title=v78GPSText45(WORLD.zones[info.next]?.title||info.next);
    const code=v78GPSText45(info.portal?.code||'réseau urbain');
    return `<small>ITINÉRAIRE · ${info.hops} couture${info.hops>1?'s':''}${bearing?' · en ligne directe':''}</small>`+
      `<b>${bearing?bearing+' · ':''}${title}</b><span>${code} · ${v78GPSText45(info.label)}</span>`;
  }
  const goal=v78LocalGoal45(),bearing=goal&&v78Bearing45(goal);
  if(!bearing)return '';
  // The tracker already shows the operation title. Keep the itinerary one row per field.
  const label=goal.type==='v45OperationNode'?V45_OPERATION_BY_ID[goal.operationId].steps[goal.step].label:goal.label;
  return `<small>OBJECTIF · en ligne directe</small><b>${bearing} · ${state.driving?'Accès à pied':'À pied'}</b>`+
    `<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${v78GPSText45(label)}</span>`;
}
// The three existing readouts share one HUD slot. Keep the road computer
// (including grip and speed limit) or the original flight/backup instruments.
// CSS follows the live owner flags, including dismounts and restored games.
function v78VehicleLayout45(){
  const style=document.createElement('style');
  style.id='v78-vehicle-layout';
  style.textContent=`
    #v72-hud-layout [data-v72-hud-slot="combat"]:has(#vehicleHud.on) .weapon,
    #v72-hud-layout [data-v72-hud-slot="combat"]:has(#v44-vehicle-hud:not([hidden])) #vehicleHud.on:not(.air),
    #v72-hud-layout [data-v72-hud-slot="combat"]:has(#vehicleHud.on.air) #v44-vehicle-hud {
      display:none!important;
    }
    #v72-hud-layout #v44-vehicle-hud {padding:7px;gap:7px;}
    #v72-hud-layout #v44-vehicle-hud .v44-speed {min-width:0;padding:3px 6px;gap:3px;}
    #v72-hud-layout #v44-vehicle-hud .v44-speed b {font-size:26px;}
    #v72-hud-layout #v44-vehicle-hud .v44-vehicle-copy {min-width:0;gap:2px;}
    #v72-hud-layout #v44-vehicle-hud .v44-vehicle-copy strong {font-size:11px;}
    #v72-hud-layout #v45-fleet-hud {padding:6px 10px;}
    /* A wrapped objective can push the lower row off a 720p viewport
       when the player gets off the bike. Trim the empty middle row first. */
    @media (max-height:800px) {
      body.soma-v72 #v72-hud-layout:has(#v45-route:not([hidden])) {
        grid-template-rows:auto auto minmax(4px,1fr) auto auto;
        row-gap:4px;
      }
      body.soma-v72 #v72-hud-layout:has(#v45-route:not([hidden])) .v72-hud-slot {gap:4px;}
    }
    #v72-hud-layout [data-v72-hud-slot="combat"]:has(#vehicleHud.on) #v45-fleet-hud b {display:none;}
  `;
  document.head.appendChild(style);
}
// Limit only the render camera's boom where it would cross a road portal.
// The 0.8 m inset covers the frame, sign and near plane. Signed depth grows
// as the vehicle moves inwards, so the normal following distance resumes.
function v78ChaseDistance45(z,v,forward,desired){
  if(!z?.portals||z.v52District||isFlyingVehicleKind(v.kind)||isWaterVehicleKind(v.kind))return desired;
  let distance=desired;
  for(const gate of z.portals){
    if(!gate.v44Seam||!gate.v44VehiclePassable)continue;
    const n=portalNormal(gate),approach=n.x*forward.x+n.z*forward.z;
    if(approach<=0)continue;
    const dx=v.x-gate.x,dz=v.z-gate.z,depth=n.x*dx+n.z*dz;
    if(depth<0||depth>=distance*approach+.8)continue;
    const limit=Math.max(0,(depth-.8)/approach);
    const across=(dx-forward.x*limit)*n.z-(dz-forward.z*limit)*n.x;
    if(Math.abs(across)<=portalWidth(gate)/2+1)distance=Math.min(distance,limit);
  }
  return distance;
}
window.__SOMA_MISSIONS78__=Object.freeze({traceCall:v78TraceCall45,chaseDistance:v78ChaseDistance45,
  snapshot:()=>({owner:'soma-massilia.city.v45',newPersistenceDomain:false,
    portRunTarget:V45_RACE_TARGETS.port,escortVehicleRoutes:true,
    scope:'Authored conceptual world; route graph is not proof of geographic physical access.'})});
