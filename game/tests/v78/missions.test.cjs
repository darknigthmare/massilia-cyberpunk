'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,plain}=require('./missions-fixture.cjs');
const vehicleKinds=new Set(['road','bridge','garage','police']);
function vehiclePath(c,path){
 for(let i=1;i<path.length;i++)assert(c.WORLD.links.some(link=>((link.a===path[i-1]&&link.b===path[i])||(link.b===path[i-1]&&link.a===path[i]))&&vehicleKinds.has(link.kind||'road')),'Existing vehicle edge '+path[i-1]+' → '+path[i]);
}
test('parent77 escort dialogue loads a pedestrian delivery route and its native Tracer sends the player back to the contact',()=>{
 const c=fixture(true),id='corniche-ambulance-privee',s=c.call(id);assert(c.city.dialogue(s.node));assert.equal(c.city.state().route.targetZone,s.record.targetZone);assert.equal(c.city.state().route.vehicleOnly,false);c.traceButton(id).onclick();assert.equal(c.city.state().route.targetZone,s.record.zone);assert.equal(c.city.state().route.vehicleOnly,false);
});
test('parent77 Port run cannot start because the upper-road endpoint has no vehicle path from its street',()=>{
 const c=fixture(true);c.enter('port-exterior');const before=plain(c.city.state()),links=plain(c.WORLD.links);assert.equal(c.city.startRace('port'),false);assert.deepEqual(plain(c.city.state()),before);assert.deepEqual(plain(c.WORLD.links),links);
});
test('all three escort dialogues use existing vehicle edges and preserve native reward and exact source cleanup',()=>{
 for(const call of fixture().city.calls.filter(call=>call.type==='escort')){
  const c=fixture(),s=c.call(call.id),beforeCredits=c.state.credits;assert(c.city.dialogue(s.node));const r=c.city.state().route;assert.equal(r.targetZone,s.record.targetZone);assert.equal(r.label,call.title+' · acheminement');assert.equal(r.vehicleOnly,true);vehiclePath(c,r.path);assert.match(c.dialogue.lines[0],/trajet véhicule est chargé/);assert.equal(c.state.credits,beforeCredits);
  assert(c.city.resolve(call.id));assert.equal(c.state.credits,beforeCredits+call.reward);assert.equal(c.city.resolve(call.id),false);assert.equal(c.city.state().route.targetZone,null);
 }
});
test('all active call Tracer controls use the current source target and preserve the route mode',()=>{
 for(const call of fixture().city.calls){
  const c=fixture(),s=c.call(call.id);const old=c.manual();c.traceButton(call.id).onclick();const r=c.city.state().route;assert.notDeepEqual(plain(r),old);assert.equal(r.targetZone,call.type==='escort'?s.record.targetZone:s.record.zone);assert.equal(r.vehicleOnly,call.type==='escort');if(call.type==='escort')vehiclePath(c,r.path);assert.equal(c.closed,1);
 }
});
test('a manual GPS survives escort objective interactions, resolution and expiry',()=>{
 for(const ending of ['resolve','expire'])for(const call of fixture().city.calls.filter(call=>call.type==='escort')){
  const c=fixture(),s=c.call(call.id),manual=c.manual();assert(c.city.dialogue(s.node));assert.deepEqual(plain(c.city.state().route),manual);assert.match(c.dialogue.lines[0],/Destination GPS conservée/);assert(c.city[ending](call.id));assert.deepEqual(plain(c.city.state().route),manual);
 }
});
test('legacy pedestrian and new vehicle escort tuples clear only exact source routes',()=>{
 for(const mode of [false,true])for(const mutate of [null,r=>r.label+=' personnel',r=>r.targetZone='station-interiorA']){
  const c=fixture(),call=c.city.calls.find(call=>call.type==='escort'),s=c.call(call.id);assert(c.city.set(s.record.targetZone,call.title+' · acheminement',mode));if(mutate)mutate(c.city.state().route);const before=plain(c.city.state().route);assert(c.city.expire(call.id));if(mutate)assert.deepEqual(plain(c.city.state().route),before);else assert.equal(c.city.state().route.targetZone,null);
 }
});
test('vehicle route refusals and a disabled GPS remain explicit without replacing a manual destination or closing the menu',()=>{
 for(const disabled of [false,true]){
  const c=fixture(),id='corniche-ambulance-privee',s=c.call(id);c.enter('station-interiorA');const before=c.manual();if(disabled)c.city.state().settings.routePlanner=false;c.traceButton(id).onclick();assert.deepEqual(plain(c.city.state().route),before);assert.equal(c.closed,undefined);assert.match(c.lastAnnouncement,disabled?/désactivé/:/Aucune liaison routière/);assert.equal(s.record.status,'active');
 }
});
test('all eight runs now use existing vehicle routes; the other seven endpoint choices and paths remain unchanged',()=>{
 const old=fixture(true),fixed=fixture(),links=plain(fixed.WORLD.links);let started=0;
 for(const run of fixed.city.races){
  const before=fixture(true),after=fixture();before.enter(run.district+'-exterior');after.enter(run.district+'-exterior');assert(after.city.startRace(run.district));const active=after.city.state().raceActive;assert.equal(active.path[0],run.district+'-exterior');vehiclePath(after,active.path);assert.equal(after.city.state().route.vehicleOnly,true);assert.equal(after.city.state().races[run.id].attempts,1);
  if(run.district==='port'){assert.equal(before.city.startRace(run.district),false);assert.equal(active.path.at(-1),'corniche-exterior');}
  else{assert(before.city.startRace(run.district));assert.deepEqual(plain(active.path),plain(before.city.state().raceActive.path));assert.equal(after.city.targets[run.district],before.city.targets[run.district]);}
  const credits=after.state.credits;after.state.driving='fixture-original-driven-car';for(const id of active.path.slice(1)){after.zone=after.WORLD.zones[id];after.city.raceChanged(id);}assert.equal(after.city.state().races[run.id].wins,1);assert.equal(after.state.credits,credits+run.reward);assert.equal(after.city.state().raceActive,null);started++;
 }
 assert.equal(started,8);assert.deepEqual(plain(fixed.WORLD.links),links);assert.equal(Object.keys(fixed.WORLD.zones).length,Object.keys(old.WORLD.zones).length);
});
test('an unreachable run gives feedback and leaves saved course, stats and GPS untouched',()=>{
 const c=fixture();c.enter('station-interiorA');const manual=c.manual(),before=plain(c.city.state());assert.equal(c.city.startRace('port'),false);assert.deepEqual(plain(c.city.state()),before);assert.deepEqual(plain(c.city.state().route),manual);assert.match(c.lastAnnouncement,/Run indisponible/);
});

// Exercise the production HUD refresh with only its destination element mounted.
function routeHUD(c){
 const panel={hidden:true,innerHTML:''};
 c.document.getElementById=id=>id==='v45-route'?panel:null;
 c.__SOMA_PERF65__={domSet:(node,key,value)=>{node[key]=value;}};
 c.camera.yaw=0;
 return ()=>{c.city.refresh();return panel.hidden?'':panel.innerHTML;};
}
test('the itinerary follows the actual exit through eight camera headings without writing city state',()=>{
 const c=fixture(),view=routeHUD(c),gate=c.zone.portals.find(p=>p.target==='station-periphery');
 assert(c.city.set(gate.target,'Sortie <test> & détour',true));
 Object.assign(c.camera,{x:gate.x,z:gate.z-20});
 // The inherited fleet HUD registers a new car on its first frame.
 c.state.driving='test-car';
 c.zone.vehicles.push({id:c.state.driving,x:gate.x-7,z:gate.z});
 view();c.state.driving=null;
 const record=plain(c.city.state()),saved=[...c.storage];
 for(const [i,arrow] of [...'↑↖←↙↓↘→↗'].entries()){
  c.camera.yaw=(8+i)*Math.PI/4;
  const hud=view();
  assert(hud.includes(arrow+' 20 m'),hud);
  assert(hud.includes(gate.code));
  assert(hud.includes('Sortie &lt;test&gt; &amp; détour'));
 }
 c.state.driving='test-car';
 c.camera.yaw=0;assert.match(view(),/→ 7 m/);
 c.zone.vehicles.length=0;assert.doesNotMatch(view(),/\d+ m/);
 c.state.driving=null;
 c.zone.portals=c.zone.portals.filter(p=>p!==gate);
 assert.match(view(),/ITINÉRAIRE/);assert.doesNotMatch(view(),/\d+ m/);
 assert.deepEqual(plain(c.city.state()),record);
 assert.deepEqual([...c.storage],saved);
 c.city.state().settings.routePlanner=false;assert.equal(view(),'');
});
test('campaign routing switches from each physical portal to the operation node and the turn-in console',()=>{
 const c=fixture(),view=routeHUD(c),id='asphalte-fantome';
 assert(c.city.acceptOperation(id));
 const route=plain(c.city.state().route),record=c.city.state().operations[id];
 assert(route.path.length>=2);
 for(const next of route.path.slice(1)){
  const gate=c.zone.portals.find(p=>p.target===next);
  assert(gate);
  Object.assign(c.camera,{x:gate.x-17,z:gate.z});
  assert.match(view(),/→ 17 m/);
  c.enter(next);c.city.advance(next);
 }
 const node=c.zone.interactables.find(o=>o.operationId===id&&o.step===0);
 Object.assign(c.camera,{x:node.x,z:node.z+6});
 assert.match(view(),/OBJECTIF.*↓ 6 m.*Extraire la balise/);
 c.city.state().settings.operationTracker=false;assert.equal(view(),'');
 c.city.state().settings.operationTracker=true;
 record.step=1;c.enter('corniche-exterior');assert.equal(view(),'');
 record.step=2;assert.equal(view(),'');
 record.step=3;c.enter('station-exterior');assert.match(view(),/Décider du statut/);
 record.status='return';assert.match(view(),/Centre des opérations/);
 record.status='done';assert.equal(view(),'');
});
test('local call guidance respects manual GPS, arrival, stale nodes and expiration',()=>{
 const c=fixture(),view=routeHUD(c),id='port-balise-homme',{node}=c.call(id);
 c.city.advance(c.zone.id);
 Object.assign(c.camera,{x:node.x,z:node.z});
 assert.match(view(),/◎ &lt; 1 m.*Appel urbain/);
 c.manual();assert.match(view(),/Destination personnelle/);assert.doesNotMatch(view(),/OBJECTIF/);
 assert(c.city.set(c.zone.id,'Destination personnelle',false));assert.equal(view(),'');
 c.city.clear();assert.match(view(),/OBJECTIF/);
 c.zone.interactables=c.zone.interactables.filter(o=>o!==node);assert.equal(view(),'');
 c.zone.interactables.push(node);
 c.city.expire(id);assert.equal(view(),'');
});

function roadCar(fields={}){
 return {id:'road-test',displayName:'Témoin',kind:'car',x:0,z:12,condition:80,pilotable:true,...fields};
}
function changeSector(c,id,car){
 const from=c.zone.id;
 c.enter(id);
 if(car){c.zone.vehicles.push(car);c.state.driving=car.id;}
 c.city.changed(from,id);
}
test('all three escort deliveries guide to a road car and recover an on-foot arrival without paying early',()=>{
 for(const call of fixture().city.calls.filter(call=>call.type==='escort')){
  const c=fixture(),view=routeHUD(c),{node,record}=c.call(call.id);
  c.city.advance(c.zone.id);
  assert.match(view(),/Appel urbain/);
  assert(c.city.dialogue(node));
  const credit=c.state.credits,route=plain(c.city.state().route);
  c.zone.vehicles.push(roadCar(),...[
   {ai:true},{hidden:true},{disabled:true},{police:true},{pilotable:false},{kind:'air'},{kind:'boat'},
   {condition:0},{speed:.5},{y:2}
  ].map((v,i)=>roadCar({id:'skip'+i,z:1,displayName:'Inéligible',...v})));
  assert.match(view(),/↑ 12 m · Témoin.*Prendre le volant/);
  changeSector(c,record.targetZone);
  assert.equal(record.status,'active');assert.equal(c.state.credits,credit);
  assert.equal(c.city.state().route.targetZone,record.targetZone);
  assert.match(view(),/Chercher un véhicule routier.*Sortir puis revenir/);
  const car=roadCar(),gate=c.zone.portals.find(p=>vehicleKinds.has(p.kind));
  const back=c.WORLD.zones[gate.target].portals.find(p=>p.code===gate.code);
  c.zone.vehicles.push(car);c.state.driving=car.id;
  gate.v44VehiclePassable=true;back.v44VehiclePassable=true;back.v53LegalTravel=false;
  assert.match(view(),/Aucun passage aller-retour/);
  back.v53LegalTravel=true;assert(view().includes('Sortie '+gate.code));
  assert.equal(c.city.state().route.updatedAt,route.updatedAt);
  changeSector(c,gate.target,car);
  assert.match(view(),/ITINÉRAIRE/);assert(view().includes(back.code));
  changeSector(c,record.targetZone,car);
  assert.equal(record.status,'done');assert.equal(c.state.credits,credit+call.reward);
  assert.equal(c.city.state().route.targetZone,null);assert.equal(view(),'');
 }
});
test('only the exact tracked delivery owns the recovery, honoring both settings and explicit dismissal',()=>{
 const c=fixture(),view=routeHUD(c),{record,node}=c.call('corniche-ambulance-privee');
 c.city.advance(c.zone.id);assert(c.city.dialogue(node));
 const state=c.city.state(),target=record.targetZone;
 const actual=plain(state.route);
 assert(c.city.set(target,actual.label+' personnelle',true));assert.match(view(),/personnelle/);
 changeSector(c,target);assert.equal(state.route.targetZone,null);assert.equal(view(),'');
 assert(c.city.set(target,actual.label,true));assert.match(view(),/Sortir puis revenir/);
 state.settings.operationTracker=false;assert.equal(view(),'');
 state.settings.operationTracker=true;state.settings.routePlanner=false;assert.equal(view(),'');
 state.settings.routePlanner=true;c.__SOMA_V44__={state:()=>({settings:{seamlessTravel:false}})};
 assert.match(view(),/Transitions désactivées/);
 c.city.clear();assert.equal(view(),'');assert.equal(record.status,'active');
});
test('an operation driving step and run checkpoint both survive a pedestrian arrival without advancement',()=>{
 const c=fixture(),view=routeHUD(c),id='asphalte-fantome';
 assert(c.city.acceptOperation(id));c.enter('port-exterior');c.city.advance(c.zone.id);
 const record=c.city.state().operations[id];record.step=1;
 assert(c.city.traceOperation(id));changeSector(c,'corniche-exterior');
 assert.equal(record.step,1);assert.match(view(),/Sortir puis revenir/);
 c.city.clear();c.enter('port-exterior');assert(c.city.startRace('port'));
 const active=c.city.state().raceActive;
 changeSector(c,active.path[1]);assert.equal(active.index,0);assert.match(view(),/Sortir puis revenir/);
 c.city.failRace();assert.equal(c.city.state().route.targetZone,null);assert.equal(view(),'');
});
