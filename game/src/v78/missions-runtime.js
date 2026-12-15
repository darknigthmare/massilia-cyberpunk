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
function v78Guidance45(info){
  if(!V45.settings.routePlanner||!zone)return '';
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
window.__SOMA_MISSIONS78__=Object.freeze({traceCall:v78TraceCall45,
  snapshot:()=>({owner:'soma-massilia.city.v45',newPersistenceDomain:false,
    portRunTarget:V45_RACE_TARGETS.port,escortVehicleRoutes:true,
    scope:'Authored conceptual world; route graph is not proof of geographic physical access.'})});
