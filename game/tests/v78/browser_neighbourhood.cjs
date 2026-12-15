#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict');
const {run}=require('./browser_harness.cjs');

function meet() {
  const people=window.__SOMA_CITIZENS78__;
  const together=()=>zone.actors.filter(a=>people.hold(a,0));
  const route=()=>JSON.stringify(window.__SOMA_V45__.state().route);
  const old=route();
  const advance=frames=>{for(let i=0;i<frames;i++) update(1/30);};
  state.weather=0;
  advance(54);
  const pairs=together();
  if(pairs.length<2)throw Error('No sidewalk encounter in entry cell');
  const walker=pairs[0];
  Object.assign(camera,{x:walker.x+.45,z:walker.z+.5});
  if(nearest()?.ref!==walker)throw Error('Wrong walker');
  interact();
  const greeting=document.querySelector('#dialogueBody').textContent.split('»')[0];
  const options=()=>[...document.querySelectorAll('#dialogueChoices button')];
  const ask=options().find(b=>/demander son chemin/i.test(b.textContent));
  if(!ask)throw Error('No direction dialogue');
  ask.click();
  // The dialogue also owns a dismissal action and a journal toggle.
  const markers=options().filter(b=>/· \d+ m$/i.test(b.textContent.trim()));
  const choices=markers.map(b=>b.textContent);
  if(!markers.length)throw Error('Missing local landmarks');
  markers[0].click();
  advance(30);
  const geo=new Geo();
  actorGeo(geo,walker);
  const pointing=people.hold(walker,0),bark=document.querySelector('#barkText').textContent;
  advance(120);
  const released=!people.hold(walker,0);
  state.weather=1;advance(1);
  const afterRain=together().length;
  state.weather=0;
  return {zone:zone.id,people:pairs.map(q=>q.id),greeting,choices,bark,pointing,released,afterRain,
    finite:geo.v.every(Number.isFinite),vertices:geo.v.length/9,routeUnchanged:old===route(),gl:renderer.gl.getError()};
}

function cruise() {
  // Start with the same stationary vehicle and approach as the Port test.
  closeModals();
  if(!enterZone('port-exterior'))throw Error('Port unavailable');
  update(.01);
  const race=window.__SOMA_V45__;
  if(!race.startRace('port')||!enterZone(race.state().raceActive.path[1]))throw Error('Garage unavailable');
  update(.01);
  const gate=zone.portals.find(p=>p.code==='NM-0031');
  const bike=zone.vehicles.find(v=>v.id==='port-garage-pilot-streetBike');
  Object.assign(camera,{x:bike.x,z:bike.z});
  if(!enterVehicle(bike))throw Error('Boarding refused');
  const heading={N:Math.PI,S:0,E:Math.PI/2,W:-Math.PI/2}[gate.side];
  const f=headingVec(heading),x=gate.x-12*f.x,z=gate.z-12*f.z;
  if(vehicleBlockedAt(bike,x,z,heading,bike.id,zone,bike.y||0))throw Error('Blocked start');
  Object.assign(bike,{x,z,heading});
  Object.assign(camera,{x,z,yaw:heading});
  update(.01);
  const impacts=state.statistics.vehicleImpacts||0;
  const advance=frames=>{for(let j=0;j<frames;j++)update(1/60);};
  const key=(code,type)=>window.dispatchEvent(new KeyboardEvent(type,{code,key:code,bubbles:true,cancelable:true}));
  function input(code,duration,coast) {
    key(code,'keydown');advance(duration);key(code,'keyup');advance(coast);
    const el=document.querySelector('#v44-vehicle-hud');
    return {...window.__SOMA_DRIVE78__.snapshot(),speed:zone.vehicles.find(v=>v.id===bike.id).speed*3.6,
      impacts:(state.statistics.vehicleImpacts||0)-impacts,zone:zone.id,
      overflow:el.scrollWidth-el.clientWidth,speedometers:(el.innerText.match(/km\/h/gi)||[]).length};
  }
  // The garage portal interrupts the setpoint before natural deceleration
  // finishes. Check that release, then exercise the three speeds on the
  // straight road beyond the portal without moving the bike by hand.
  const approach=input('KeyW',32,0), first=input('ArrowUp',0,20);
  for(let i=0;i<180&&zone.id===approach.zone;i++)advance(1);
  const crossing={from:approach.zone,to:zone.id,wasActive:first.active,
    released:!window.__SOMA_DRIVE78__.snapshot().active};
  input('Space',90,0);
  const rows=[input('KeyW',32,0),input('ArrowUp',0,20),input('ArrowUp',0,24),input('ArrowDown',0,48),input('Space',8,0)];
  return {crossing,rows};
}

run({
  scope:'neighbourhood',script:__filename,
  instrumentation:'Use the first pair of ambient walkers in the entry cell. Place the camera alongside one of them. Use native dialogue buttons, fixed time steps and a rain transition. Set up a stopped motorcycle near NM-0031, cross the sector boundary under cruise control, brake and test the controls on the straight road.',
  limits:['The initial camera and motorcycle poses are staged. This is a short test, not a city-wide traffic survey.'],
  scenario:async t=>{
    const {page,step}=t;
    await step('enter-geographic-cell',async()=>{
      assert.equal((await page.goto(t.opts.url,{waitUntil:'domcontentloaded'})).status(),200);
      await t.ready();
      await page.getByRole('button',{name:'Explorer Marseille réelle',exact:true}).click();
      await page.waitForFunction(()=>!paused && zone?.v52District);
    });
    await step('meet-ask-point-resume-rain',async()=>{
      const record=await page.evaluate(meet);
      assert(record.people.length>=2&&record.people.length<=6);
      assert.match(record.greeting,/renseignement/);
      assert(record.choices.length>=1&&record.choices.length<=3);
      assert.match(record.bark,/vol d’oiseau/);
      assert(record.pointing&&record.released&&record.routeUnchanged);
      assert.equal(record.afterRain,0);
      assert(record.finite&&record.vertices>0);assert.equal(record.gl,0);
      return record;
    });
    await step('road-speed-up-down-and-brake',async()=>{
      const {crossing,rows}=await page.evaluate(cruise);
      assert.equal(crossing.from,'port-garage');
      assert.equal(crossing.to,'exchange');
      assert(crossing.wasActive&&crossing.released);
      const [start,armed,up,down,braked]=rows;
      assert(!start.active&&!braked.active);
      assert.equal(armed.target,Math.round(start.speed),JSON.stringify(rows));
      assert.equal(up.target,armed.target+5);assert.equal(down.target,armed.target);
      for(const row of [armed,up,down])assert(Math.abs(row.speed-row.target)<.6,JSON.stringify(row));
      for(const row of rows) {
        assert.equal(row.impacts,0,JSON.stringify(row));assert.equal(row.overflow,0);assert.equal(row.speedometers,1);
      }
      await t.shot('instruments');
      return {crossing,rows};
    });
  },
});
