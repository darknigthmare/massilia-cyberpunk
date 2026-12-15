'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const game = join(__dirname, '../..');
const runtime = readFileSync(join(game, 'src/v78/drive-runtime.js'), 'utf8');

// Use the frozen motorcycle, drivetrain and gear calculation. No rendered
// scene, traffic or collision geometry is needed for the throttle checks.
function nativeSource() {
  const html = readFileSync(join(game, 'SOMA_MASSILIA_URBAIN_v0_77.html'), 'utf8');
  const line = token => {
    const start = html.indexOf(token);
    assert(start >= 0, token);
    return html.slice(start, html.indexOf('\n', start));
  };
  return ['const VEHICLE_SPECS={', line('streetBike:{width:'), '};',
    ...['vehicleSpec','integrateVehicle','v44Gear','v44CurrentVehicle'].map(name=>line('function '+name+'('))].join('\n');
}
const source = nativeSource();
function fixture(){
  const handlers = {};
  const car = {id:'moto',kind:'streetBike',speed:20/3.6,heading:0,x:0,z:0,condition:98};
  const c = {
    state:{driving:car.id}, zone:{id:'port',vehicles:[car]}, paused:false, keys:new Set(), touches:new Set(),
    V44:{settings:{vehicleHud:true},vehicle:{camera:'poursuite'}},
    isFlyingVehicleKind:k=>k==='air',isWaterVehicleKind:k=>k==='boat',isMotorcycleKind:k=>k==='streetBike',
    addEventListener:(key,fn)=>{handlers[key]=fn;},
    document:{head:{appendChild(){}},createElement:()=>({}),addEventListener:(key,fn)=>{handlers[key]=fn;}},
    announce:msg=>{c.notice=msg;},vehicleBlockedAt:()=>false,
    clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),wrapAngle:a=>Math.atan2(Math.sin(a),Math.cos(a)),
    moveToward:(x,y,d)=>Math.abs(x-y)<=d?y:x+Math.sign(y-x)*d,
    headingVec:a=>({x:Math.sin(a),z:Math.cos(a)})
  };
  c.window=c;
  vm.runInNewContext(source+'\n'+runtime+'\nv78InstallDrive44();',c);
  const press=(code,options={})=>handlers.keydown({code,preventDefault(){},...options});
  const tick=(dt,input={})=>c.integrateVehicle(car,c.v78DriveInput44(car,input,dt),dt,true);
  const status=()=>c.__SOMA_DRIVE78__.snapshot();
  return {c,car,handlers,press,tick,status};
}
test('native drag, steering and manual acceleration remain in force while holding the selected speed',()=>{
  for(const dt of [1/60,1/30,.08]){
    const {c,car,press,tick,status}=fixture();
    const neutral={throttle:0,steer:0};
    assert.equal(c.v78DriveInput44(car,neutral,dt),neutral);
    press('ArrowUp');
    assert.equal(status().target,20);
    for(let i=0;i<100;i++)tick(dt);
    assert(Math.abs(car.speed*3.6-20)<1e-6);
    tick(dt,{steer:.4});assert(car.heading>0);
    press('ArrowUp');assert.equal(status().target,25);
    for(let i=0;i<65;i++)tick(dt);
    assert(Math.abs(car.speed*3.6-25)<1e-6);
    const manual={throttle:.8,steer:-.2};
    assert.equal(c.v78DriveInput44(car,manual,dt),manual);
    tick(dt,manual);assert(car.speed*3.6>25);
    press('ArrowDown');assert.equal(status().target,20);
    assert.equal(c.v78DriveInput44(car,neutral,dt),neutral);
    for(let i=0;i<150;i++)tick(dt);
    assert(Math.abs(car.speed*3.6-20)<1e-6);
    assert.equal(car.condition,98);
  }
});
test('brake, reverse, exit, impact, pause and scene changes cancel without rearming',()=>{
  for(const cancel of [
    f=>f.press('Space'), f=>f.press('KeyS'), f=>f.press('KeyE'), f=>f.press('Escape'), f=>f.press('KeyU'),
    f=>f.handlers.blur(), f=>f.handlers.visibilitychange(), f=>{f.c.touches.add('back');},
    f=>{f.c.zone={...f.c.zone};}, f=>{f.c.zone.vehicles=[{...f.car}];}, f=>{f.c.state.driving=null;},
    f=>{f.car.speed=-.4;}, f=>{f.car.disabled=true;}, f=>{f.car.pendingExit=true;},
    f=>{f.c.paused=true;}, f=>{f.c.V44.settings.vehicleHud=false;}
  ]){
    const f=fixture();f.press('ArrowUp');assert(f.status().active);
    cancel(f);
    const input={steer:.6};
    assert.equal(f.c.v78DriveInput44(f.car,input,.016),input,String(cancel));
    assert(!f.status().active);
    f.c.paused=false;f.c.touches.clear();assert(!f.status().active);
  }
  for(const input of [{brake:.1},{handbrake:true},{throttle:-1}]){
    const f=fixture();f.press('ArrowUp');
    assert.equal(f.c.v78DriveInput44(f.car,input,.016),input);assert(!f.status().active);
  }
});
test('cruise activation is deliberate, forward only, and bounded by the vehicle',()=>{
  const {c,car,press,status}=fixture();
  for(const options of [{repeat:true},{ctrlKey:true},{altKey:true},{metaKey:true},{shiftKey:true},
    {defaultPrevented:true},{target:{isContentEditable:true}},{target:{matches:()=>true}}]){
    press('ArrowUp',options);assert(!status().active);
  }
  for(const kind of ['air','boat']){car.kind=kind;press('ArrowUp');assert(!status().active);}
  car.kind='streetBike';
  for(const speed of [-5,0,2]){car.speed=speed;press('ArrowUp');assert(!status().active);}
  assert.match(c.notice,/10 km/);
  car.speed=10/3.6;
  press('ArrowDown');assert(!status().active);
  c.keys.add('KeyS');press('ArrowUp');assert(!status().active);
  c.keys.clear();press('ArrowUp');assert.equal(status().target,10);
  press('ArrowDown');assert(!status().active);
  for(let i=0;i<30;i++)press('ArrowUp');
  assert.equal(status().target,Math.floor(c.vehicleSpec(car).maxSpeed*3.6));
});
test('single speedometer shows native gear, grip and selected speed and escapes names',()=>{
  const {c,car,press}=fixture();
  car.displayName='Moto <test> & piste';
  const panel=()=>c.v78Dashboard44(car,Math.round(Math.abs(car.speed)*3.6),82,35,true);
  assert.match(panel(),/Moto &lt;test&gt; &amp; piste/);
  assert.match(panel(),/SURVITESSE.*Limite 35/);
  assert.match(panel(),/Adhérence.*82 %/);
  assert.match(panel(),/>20<.*>2<\/i>/);
  press('ArrowUp');press('ArrowUp');
  assert.equal(panel().match(/km\/h/gi).length,1);
  assert.match(panel(),/Régulateur <b>25/);
  press('Space');car.speed=-1;assert.match(panel(),/>R<\/i>/);
  car.speed=0;assert.match(panel(),/>N<\/i>/);
});
test('the campaign key handler prevents arrow scrolling while passing accepted driving commands',()=>{
  const {c,press,status,handlers}=fixture();
  c.keys.add('ArrowUp');press('ArrowUp',{defaultPrevented:true});
  assert.equal(status().target,20);
  c.keys.clear();c.keys.add('ArrowDown');press('ArrowDown',{defaultPrevented:true});
  assert.equal(status().target,15);
  c.paused=true;handlers.keyup();c.paused=false;
  assert(!status().active);
});
