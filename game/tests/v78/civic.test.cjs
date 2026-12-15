'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const runtime=fs.readFileSync(path.resolve(__dirname,'../../src/v78/civic-runtime.js'),'utf8');

function fixture(){
  let panel;
  function control(){
    return {dataset:{},setAttribute(){},focus(){},classList:{contains:k=>k==='open'&&c.paused}};
  }
  const c={state:{health:100},zone:{id:'street',title:'Le Port'},camera:{x:0,z:0,yaw:0},paused:false,
    V45:{settings:{routePlanner:true},route:{}},blocked:()=>false,interactionVisible:()=>true,
    nearest:()=>c.native,objectDialogue:o=>o,dynamicGeo:()=>({boxes:[],box(...coords){this.boxes.push(coords);}}),
    v74PlayerReady:()=>c.state.health>0,v45Dist:(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),
    v78Bearing45:()=> '↑ 14 m',v78GPSText45:String,announce:m=>c.message=m,
    openModal:()=>{c.paused=true;},closeModals:()=>{c.paused=false;},
    document:{createElement:control,body:{appendChild(el){panel=el;}},head:{appendChild(){}}}};
  c.window=c;vm.createContext(c);vm.runInContext(runtime+'\nv78Civic.install();window.hint=v78Civic.hint;',c);
  panel.querySelector=()=>null;
  panel.querySelectorAll=()=>{
    panel.controls=Object.fromEntries([...panel.innerHTML.matchAll(/data-civic="([^"]+)"/g)]
      .map(([,k])=>[k,{dataset:{civic:k}}]));
    return Object.values(panel.controls);
  };
  panel.contains=b=>Object.values(panel.controls).includes(b);
  c.modal=panel;c.api=c.V78Civic;
  c.press=k=>{assert.ok(panel.controls[k],k+' missing');panel.controls[k].onclick();};
  c.take=()=>{c.api.open();c.press('take');};
  c.arrive=()=>{const p=c.api.snapshot().objective;Object.assign(c.camera,{x:p.x,z:p.z});};
  c.use=()=>{c.arrive();assert.equal(c.objectDialogue(c.nearest().ref),true);};
  return c;
}

test('three visits require pickup, return and the correct statement, with unique session credit',()=>{
  const c=fixture();
  for(const [i,answer] of [1,2,0].entries()){
    c.take();assert.equal(c.api.snapshot().stage,'collect');
    assert.equal(c.paused,false);assert.match(c.hint(),/Turquoise/);
    assert.ok(c.dynamicGeo().boxes.length>8);
    c.use();assert.equal(c.api.snapshot().stage,'return');assert.match(c.hint(),/Ambre/);
    c.api.open();assert.equal(c.modal.controls.claim0,undefined);c.press('close');
    c.use();assert.equal(c.paused,true);const old=c.modal.controls['claim'+answer].onclick;
    c.press('claim'+((answer+1)%3));assert.match(c.modal.innerHTML,/ne correspond pas/);
    assert.equal(c.api.snapshot().completed,i);old();assert.equal(c.api.snapshot().completed,i);
    c.press('claim'+answer);assert.equal(c.api.snapshot().completed,i+1);c.press('close');
  }
  assert.equal(c.api.snapshot().stage,'done');assert.equal(c.nearest(),undefined);
  assert.equal(c.dynamicGeo().boxes.length,0);c.api.open();assert.equal(c.modal.controls.take,undefined);
  c.state={health:100};assert.equal(c.api.snapshot().completed,0);
});

test('no assignment from a car, a blocked street or a void in terrain',()=>{
  const c=fixture();
  c.state.driving='bike';c.api.open();assert.equal(c.modal.controls.take,undefined);
  c.state.driving=null;c.blocked=()=>true;c.take();assert.equal(c.api.snapshot().stage,'available');
  assert.match(c.modal.innerHTML,/Passage trop étroit/);
  c.blocked=()=>false;c.__SOMA_TERRAIN56__={activeFor:()=>true,ground:()=>null};c.take();
  assert.equal(c.api.snapshot().objective,null);
});

test('an existing destination, closer interactions and stale ownership stay protected',()=>{
  const c=fixture(),route={targetZone:'personal',label:'Mon trajet'};
  c.V45.route=route;c.take();assert.equal(c.hint(),'');assert.equal(c.V45.route,route);
  c.arrive();const ref=c.nearest().ref;c.native={ref:{x:ref.x,z:ref.z}};
  assert.equal(c.nearest(),c.native);assert.equal(c.objectDialogue(c.native.ref),c.native.ref);
  c.native=null;c.interactionVisible=()=>false;assert.equal(c.nearest(),null);
  c.interactionVisible=()=>true;c.paused=true;assert.equal(c.objectDialogue(ref),false);
  c.paused=false;c.state.driving='car';assert.equal(c.nearest(),null);
  c.state.driving=null;c.zone={id:'other'};assert.equal(c.objectDialogue(ref),false);
  assert.equal(c.api.snapshot().stage,'available');assert.equal(c.V45.route,route);
  c.take();c.state.health=0;assert.equal(c.api.snapshot().stage,'available');
});

test('claim choices cannot be used after movement, save replacement or cancellation',()=>{
  const c=fixture();c.take();c.use();c.use();
  c.camera.x+=8;c.press('claim1');assert.equal(c.api.snapshot().completed,0);
  c.press('stop');assert.equal(c.api.snapshot().stage,'available');
  c.take();c.use();c.use();c.state={health:100};c.press('claim1');
  assert.equal(c.api.snapshot().completed,0);assert.equal(c.api.snapshot().objective,null);
});
