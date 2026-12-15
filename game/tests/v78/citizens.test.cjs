'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname,'../../src/v78/citizens-runtime.js'),'utf8');
function walker(i, x, z=0) {
  return {id:'station-npc-'+i, x,z,adult:true,role:'docker',phase:1,heading:0,
    vx:.2,vz:.1,targetX:12,targetZ:3};
}
function fixture() {
  const a=walker(1,0), b=walker(2,2);
  const point=(x,z,label,type='terminal') => ({x,z,type,label});
  const zone={id:'station',title:'La station',actors:[a,b],sidewalks:[{}],interactables:[
    point(20,0,'Terminal'),point(7,0,'Point de service','memory'),
    point(6,0,'Pont','v52RoadSurvey'),point(9,0,'Terminal'),
    point(4,0,'Borne invisible'),point(3,0,'Mission','contractPoint')]};
  zone.interactables[2].v52Road={v44Name:'Rue Colbert'};
  zone.interactables[4].hidden=true;
  const state={settings:{},driving:null,time:12,route:{target:'une mission'}};
  const env={window:{},camera:{x:0,z:1},zone,state,paused:false,rain:0,
    currentWeather:()=>({rain:env.rain}), onRoad:()=>false,onSidewalk:()=>true,
    lineBlocked:()=>false,showDialogue:(...args)=>{env.dialogue=args},
    showBark:(...args)=>{env.bark=args}};
  vm.runInNewContext(source,env);
  const c=env.window.__SOMA_CITIZENS78__;
  const held=(actor=a)=>c.hold(actor,0);
  function menu(actor=a) {
    const choices=[{label:'Laisser parler'}], text=['Bonjour'];
    c.conversation(actor,text,choices);
    return {choices,text};
  }
  return {a,b,c,zone,env,state,held,menu};
}

test('walkers turn to one another, never move during a pause and resume with their targets',()=>{
  const {a,b,c,held}=fixture();
  c.tick(.05);
  for(let i=0;i<10;i++){
    c.tick(.05);
    assert(c.hold(a,.05) && c.hold(b,.05));
  }
  assert.deepEqual([a.heading,b.heading],[Math.PI/2,-Math.PI/2]);
  assert.deepEqual([a.x,b.x,a.z,b.z,a.vx,b.vz,a.targetX,b.targetZ],[0,2,0,0,0,0,12,3]);
  c.tick(5.6);assert(!held() && !held(b));
  c.tick(12);assert(!held());
  c.tick(5);assert(held());
});

test('evening visits last longer, freeze in pause, and end when the weather turns',()=>{
  const {state,env,c,held,a,b}=fixture();
  state.time=19;
  c.tick(.1);c.tick(7);
  assert(held());
  env.paused=true;c.tick(40);assert(held());
  env.paused=false;env.rain=.65;c.tick(.01);
  assert(!held(a) && !held(b));
  c.tick(22);assert(!held());
  env.rain=0;c.tick(.6);assert(held());
  b.panic=2;c.tick(.01);assert(!held(a) && !held(b));
});

test('pairs stay outside roadways, walls and scripted roles',()=>{
  for(const prepare of [
    ({env})=>{env.onRoad=(_z,x)=>x===1}, ({env})=>{env.lineBlocked=()=>true},
    ({env})=>{env.onSidewalk=()=>false},({b})=>{b.x=.8},({b})=>{b.x=6},
    ({b})=>{b.name='Aya'},({b})=>{b.nightAnchored=true},({b})=>{b.characterId='story'},
    ({b})=>{b.police=true},({b})=>{b.hidden=true},({b})=>{b.id='station-taxi-1'},
    ({zone})=>{zone.indoor=true},({state})=>{state.driving='moto'}]){
    const setup=fixture();prepare(setup);setup.c.tick(.1);
    assert(!setup.held(), String(prepare));
  }
});

test('leaving the scene, entering a vehicle or removing one member cancels holds',()=>{
  for(const change of [s=>{s.env.zone={...s.zone,actors:[]}},
    s=>{s.state.driving='taxi'},s=>{s.zone.actors.pop()}]){
    const s=fixture();s.c.tick(.1);assert(s.held());change(s);
    s.c.tick(.1);assert(!s.held(s.a) && !s.held(s.b));
  }
});

test('choosing a local reference releases both partners and points without changing the route',()=>{
  const {a,b,c,env,menu,state,held}=fixture();
  const before=JSON.stringify(state);
  c.tick(.1);
  const {text,choices}=menu();
  assert.match(text[0],/renseignement/);
  assert.equal(choices[1].label,'Laisser parler');
  assert.equal(choices[0].close,false);
  choices[0].action();
  const options=env.dialogue[2];
  assert.deepEqual(Array.from(options,q=>q.label),['Rue Colbert · 6 m',
    'Point de service · 7 m','Terminal · 9 m','Merci, je vais me débrouiller.']);
  options[0].action();
  assert.match(env.bark[1],/6 m à vol d’oiseau.*Rue Colbert/);
  c.tick(.5);
  assert(c.hold(a,.5));assert(!held(b));
  assert.equal(a.heading,Math.PI/2);
  const arms=[],hands=[];
  assert(c.arm({obox:(...args)=>arms.push(args),cyl:(...args)=>hands.push(args)},a,1,[],[]));
  assert.equal(arms.length,2);
  assert(arms.flat(2).every(Number.isFinite));
  assert(hands[0][0]>a.x+.6);
  c.tick(3.6);assert(!held());
  assert.equal(JSON.stringify(state),before);
});

test('stale choices and topics beyond reach are ignored',()=>{
  const {a,c,zone,env,menu,held}=fixture();
  c.tick(.05);
  menu().choices[0].action();
  zone.interactables.length=0;
  env.dialogue[2][0].action();
  assert.equal(env.bark,undefined);
  assert(held());
  assert.equal(menu().choices.length,1);
  a.x=15;
  assert.deepEqual(menu().text,['Bonjour']);
});

test('a short approach uses the host movement step and times out when blocked',()=>{
  for (const allow of [true,false]) {
    const {c,a,b,held}=fixture();
    b.x=3.9;
    const dt=1/30;
    for (let i=0;i<66;i++) {
      c.tick(dt);
      for (const actor of [a,b]) {
        const before=actor.x;
        const stop=c.hold(actor,dt);
        assert.equal(actor.x,before);
        if (i<30) {
          assert(!stop);
          assert(Math.abs(actor.vx)<=.72001);
          assert.equal(actor.vz,0);
        }
        // Only the native host can move the actor after validating a step.
        if (allow && !stop) actor.x+=actor.vx*dt;
      }
    }
    assert.equal(held(a),allow);
    assert.equal(held(b),allow);
    if (allow) assert(b.x-a.x>=2.15 && b.x-a.x<=2.3);
    else assert.deepEqual([a.x,b.x],[0,3.9]);
  }
});

test('reduced motion removes conversational arm swings without losing the greeting',()=>{
  const {c,a,state}=fixture();
  function hand() {
    let joint;
    assert(c.arm({obox(){},cyl:(x,y,z)=>{joint=[x,y,z]}},a,1,[],[]));
    return joint;
  }
  c.tick(.1);
  const start=hand();
  c.tick(.72);
  assert.notDeepEqual(hand(),start);
  state.settings.reduceMotion=true;
  assert.deepEqual(hand(),start);
});
