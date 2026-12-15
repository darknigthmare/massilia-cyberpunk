// The controller belongs to this ride only. Native movement, braking, grip,
// collisions and transitions retain ownership of the vehicle and its speed.
let v78Cruise44=null;
function v78Road44(v){
  return v&&!isFlyingVehicleKind(v.kind)&&!isWaterVehicleKind(v.kind);
}
function v78StopDrive44(){v78Cruise44=null;}
function v78CheckDrive44(){
  if(!v78Cruise44)return;
  const {car,sector}=v78Cruise44;
  if(paused||!V44.settings.vehicleHud||zone!==sector||v44CurrentVehicle()!==car||
    car.disabled||car.pendingExit||!(car.speed>.35)||!v78Road44(car))v78StopDrive44();
}
function v78DriveKey44(e){
  if(e.code==='Space'||e.code==='KeyS'||e.code==='KeyE'||e.code==='Escape'||e.code==='KeyU'){
    v78StopDrive44();return;
  }
  // controls() prevents scrolling on both arrows when registering them in
  // keys. An already handled key outside that input path stays reserved.
  if((e.code!=='ArrowUp'&&e.code!=='ArrowDown')||e.repeat||paused||!state.driving||
     e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||(e.defaultPrevented&&!keys.has(e.code))||
     e.target?.isContentEditable||e.target?.matches?.('input,textarea,select'))return;
  v78CheckDrive44();
  const car=v44CurrentVehicle(),up=e.code==='ArrowUp';
  if(!v78Road44(car)||car.disabled||car.pendingExit||!V44.settings.vehicleHud||
    keys.has('Space')||keys.has('KeyS')||touches.has('back')||(!up&&!v78Cruise44))return;
  e.preventDefault();
  if(!v78Cruise44&&!(car.speed*3.6>=10)){
    announce('Régulateur disponible dès 10 km/h en marche avant.',2);return;
  }
  const top=Math.floor(vehicleSpec(car).maxSpeed*3.6);
  const next=v78Cruise44?v78Cruise44.target+(up?5:-5):Math.round(car.speed*3.6);
  if(next<10||top<10){v78StopDrive44();return;}
  v78Cruise44={car,sector:zone,target:Math.min(next,top)};
}
function v78DriveInput44(v,input,dt){
  v78CheckDrive44();
  if(!v78Cruise44||v78Cruise44.car!==v)return input;
  if(input.handbrake||input.brake>0||input.throttle<0||touches.has('back')){
    v78StopDrive44();return input;
  }
  if(input.throttle>0||!(dt>0))return input;
  const {accel,drag,rolling}=vehicleSpec(v);
  // Invert one step of the native rolling resistance. Above the setpoint
  // the throttle stays closed, including after a manual burst of speed.
  const desired=(v78Cruise44.target/3.6+rolling*dt)/(1-drag*dt);
  const throttle=Math.max(0,Math.min(1,(desired-v.speed)/(accel*dt)));
  return throttle>0?{...input,throttle}:input;
}
function v78DashText44(text){
  return String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}
function v78Dashboard44(v,kmh,grip,limit,over){
  const max=vehicleSpec(v).maxSpeed*3.6;
  const pct=n=>Math.max(0,Math.min(100,Math.round(n)));
  const target=v78Cruise44?.target,health=pct(v.condition??100);
  const meter=(label,n)=>`<div class="v78-meter"><span>${label}</span><em>${n} %</em><i style="--level:${pct(n)}%"></i></div>`;
  const hint=target?`Régulateur <b>${target}</b> · ↑↓ ±5 · Frein pour couper`:'↑ Régulateur dès 10';
  return `<div class="v78-dash${target?' cruising':''}">
    <div class="v44-speed"><b>${kmh}</b><span>KM/H</span><i>${v44Gear(v)}</i></div>
    <div class="v44-vehicle-copy">
      <strong>${v78DashText44(v.displayName||v.kind)}</strong>
      <span>${over?'SURVITESSE · ':''}Limite ${limit} · ${v78DashText44(V44.vehicle.camera)}</span>
    </div>
    <div aria-hidden="true" class="v78-scale" style="--level:${pct(100*kmh/max)}%">${target?`<i style="left:${pct(100*target/max)}%"></i>`:''}</div>
    <div class="v78-status">${meter('État',health)}${meter('Adhérence',grip)}</div>
    <div class="v78-hold">${hint}</div>
    <div class="v78-keys">V caméra · H klaxon · T phares · U dépannage</div>
  </div>`;
}
function v78InstallDrive44(){
  window.addEventListener('keydown',v78DriveKey44,true);
  window.addEventListener('blur',v78StopDrive44);
  // The menu owner can consume Escape before the driving listener runs.
  window.addEventListener('keyup',v78CheckDrive44,true);
  document.addEventListener('focusin',v78CheckDrive44,true);
  document.addEventListener('visibilitychange',v78StopDrive44);
  window.__SOMA_DRIVE78__=Object.freeze({snapshot(){
    v78CheckDrive44();
    return {active:!!v78Cruise44,target:v78Cruise44?.target??null,vehicle:v78Cruise44?.car.id??null};
  }});
  const style=document.createElement('style');
  style.id='v78-drive-style';
  style.textContent=`
    #v72-hud-layout #v44-vehicle-hud:has(.v78-dash) {
      --sea:#63f4d0;--gold:#ffb35a;--ink:#08121b;--light:#fff7e6;
      padding:9px 11px;background:linear-gradient(110deg,#103038e8,#08121bf7 56%);
      color:var(--light);border:1px solid #63f4d052;border-left:3px solid var(--sea);
      clip-path:polygon(0 0,calc(100% - 13px) 0,100% 13px,100% 100%,10px 100%,0 calc(100% - 10px));
    }
    #v44-vehicle-hud .v78-dash {
      display:grid;grid-template-columns:max-content minmax(0,1fr);align-items:center;
      gap:6px 10px;width:100%;min-width:0;font:11px/1.15 "Liberation Sans Narrow","Arial Narrow",sans-serif;
      font-variant-numeric:tabular-nums;
    }
    #v72-hud-layout #v44-vehicle-hud .v78-dash .v44-speed {
      border:0;background:none;box-shadow:none;align-items:center;gap:2px 5px;padding:0;
    }
    #v72-hud-layout #v44-vehicle-hud .v78-dash .v44-speed b {
      font:italic 800 38px/.92 "Liberation Sans Narrow","Arial Narrow",sans-serif;letter-spacing:-.045em;
      color:var(--light);min-width:2ch;text-align:right;
    }
    .v78-dash .v44-speed span {color:var(--sea);font-size:9px;}
    #v44-vehicle-hud .v78-dash .v44-speed i {
      font:700 14px/1.2 monospace;text-align:center;background:var(--sea);color:var(--ink);text-shadow:none;
    }
    #v72-hud-layout #v44-vehicle-hud .v78-dash .v44-vehicle-copy {gap:3px;box-shadow:none;}
    #v72-hud-layout #v44-vehicle-hud .v78-dash .v44-vehicle-copy strong {
      color:var(--light);font-size:12px;line-height:1;letter-spacing:.03em;
      display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;
    }
    #v44-vehicle-hud .v78-dash .v44-vehicle-copy span {font-size:11px;color:#c1dedb;}
    .v78-scale,.v78-status,.v78-hold,.v78-keys {grid-column:1/-1;}
    .v78-scale {position:relative;margin:1px 0;}
    .v78-scale::before,.v78-meter i {
      content:"";display:block;height:3px;background:linear-gradient(90deg,var(--sea) var(--level),#29444b var(--level));
    }
    .v78-scale::before {height:8px;transform:skew(-19deg);mask-image:repeating-linear-gradient(90deg,#000 0 3.4%,transparent 3.4% 4%);}
    .v78-scale i {position:absolute;top:-3px;height:14px;background:var(--gold);width:2px;}
    .v78-status {display:grid;grid-template-columns:1fr 1fr;gap:13px;}
    .v78-meter {display:grid;grid-template-columns:auto auto;gap:3px;}
    .v78-meter span {text-transform:uppercase;letter-spacing:.06em;}
    .v78-meter em {font-style:normal;text-align:right;color:var(--sea);}
    .v78-meter i {grid-column:1/-1;}
    .v78-hold {font-weight:bold;letter-spacing:.04em;color:var(--sea);}
    .cruising .v78-hold {color:var(--gold);}
    .v78-hold b {font:700 12px monospace;}
    .v78-keys {font-size:10px;color:#bfd0d4;}
    #v72-hud-layout #v44-vehicle-hud.overspeed .v78-dash .v44-speed b,
    #v44-vehicle-hud.overspeed .v78-dash .v44-vehicle-copy span {color:var(--gold);}
    #v44-vehicle-hud.overspeed .v78-scale {--sea:var(--gold);}
    @media(max-width:1000px){
      .v78-status {gap:6px;}
      .v78-meter span {letter-spacing:0;}
      .v78-dash .v78-keys {font-size:9px;}
    }`;
  document.head.appendChild(style);
}
