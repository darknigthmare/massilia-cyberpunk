#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict');
const {run}=require('./browser_harness.cjs');

// Play the assembled game with its real input listeners and WebGL shaders.
// Reduced motion leaves the simulation running with a steadier camera.
async function scenario(t){
  const {page,opts}=t;
  await page.emulateMedia({reducedMotion:'reduce'});
  const read=()=>page.evaluate(()=>window.MassiliaEscale78.snapshot());
  const press=key=>page.keyboard.press(key);
  const control=name=>page.locator('#escale78 [data-es="'+name+'"]');
  let before;
  await t.step('title-with-escale',async()=>{
    await page.goto(opts.url,{waitUntil:'domcontentloaded'});
    // The inherited title appears before the campaign has migrated its
    // save and initialised the real terrain. Compare only after startup.
    await t.ready();
    await page.locator('#boot.open[data-harbour] #escale-open78').waitFor();
    await t.shot('title');
    before=await t.storage();
    await page.locator('#escale-open78').click();
    return {storageKeys:Object.keys(before)};
  });
  await t.step('marseille-3d',async()=>{
    await page.waitForFunction(()=>{
      const s=window.MassiliaEscale78?.snapshot();
      return s?.scene&&s.streetLife.firstCar>0&&s.streetLife.walked>0;
    });
    const s=await read();
    assert.equal(s.code,'13055');
    assert.equal(s.osmWay,6311875);
    assert.equal(s.junctions.signals,3);
    assert.equal(s.junctions.stops,1);
    assert.equal(s.junctions.patrol.phase,'idle');
    assert(Number.isFinite(s.terrain?.height));
    assert.match(await control('alt').textContent(),/Sol IGN .* m/);
    assert.equal(s.player.kind,'streetBike');
    assert(s.scene.ridden&&s.scene.triangles>30000&&s.scene.tiles>0);
    assert(s.scene.traffic>0&&s.scene.pedestrians>0&&s.scene.props>0);
    assert(s.streetLife.canTransfer&&s.streetLife.people>2&&s.streetLife.cars>0);
    assert(s.streetLife.firstCar>0&&s.streetLife.walked>0);
    assert.equal(await control('town').locator('option').count(),92);
    assert.equal(await control('scene').evaluate(c=>c.getContext('webgl2').getError()),0);
    await t.shot('saint-jacques');
    return s;
  });
  await t.step('vehicle-and-input-isolation',async()=>{
    await control('sound').click();
    assert.equal(await control('sound').getAttribute('aria-pressed'),'true');
    await press('h');
    assert((await read()).streetLife.heard>0);
    await press('v');
    await page.waitForFunction(()=>{
      const {player,scene}=MassiliaEscale78.snapshot();
      return player.kind==='coupe'&&scene&&Math.hypot(scene.eye[0]-player.x,scene.eye[2]-player.z)>6;
    });
    // The full-length chase boom intersects an OSM tree at this junction.
    assert((await read()).scene.occluded>=1);
    await t.shot('coupe');
    await press('v');
    await page.waitForFunction(()=>MassiliaEscale78.snapshot()?.scene?.ridden===false);
    assert.equal((await read()).player.kind,'foot');
    await press('e');
    assert.equal((await read()).task.phase,'active');
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(()=>MassiliaEscale78.snapshot()?.player.travel>.12);
    await page.keyboard.up('ArrowUp');
    await press('m');
    await control('menu').waitFor();
    const state=await read();
    assert.equal(state.paused,true);
    await press('ArrowUp');
    const stopped=await read();
    assert.deepEqual(stopped.player,state.player);
    assert.deepEqual(stopped.junctions,state.junctions);
    assert.equal(stopped.streetLife.walked,state.streetLife.walked);
    assert.equal(stopped.streetLife.firstCar,state.streetLife.firstCar);
    assert(await control('map').isVisible());
    assert.equal(await control('place').locator('option').count(),state.streetLife.places+1);
    await control('place').selectOption({index:1});
    assert(Number.isSafeInteger((await read()).streetLife.pin));
    await t.shot('dispatch');
    return state;
  });
  await t.step('delivery-profile-keyboard',async()=>{
    const frozen=await read(),slider=control('seek');
    assert(frozen.paused&&await control('profile').isVisible());
    await slider.focus();
    await press('Home');
    const start=await control('measure').textContent();
    assert.match(start,/^0 m depuis A .* NGF$/);
    await press('End');
    const finish=await control('measure').textContent();
    assert.notEqual(finish,start);
    assert.equal(await slider.getAttribute('aria-valuetext'),finish);
    assert.equal(Number(await slider.inputValue()),Number(await slider.getAttribute('max')));
    assert.deepEqual((await read()).player,frozen.player);
    assert.deepEqual((await read()).task,frozen.task);
    return {start,finish};
  });
  await t.step('extended-landmark-preview',async()=>{
    // Aurons used to have no named pin. Its distant landmarks require
    // the largest survey frame within the regional tile budget.
    await control('town').selectOption('13008');
    const options=await control('place').locator('option').count();
    assert(options>1);
    await control('place').selectOption({index:options-1});
    await t.shot('aurons');
    const s=await read();
    assert.equal(s.code,'13055');
    assert(s.paused&&Number.isSafeInteger(s.streetLife.pin));
    return {options};
  });
  await t.step('change-commune',async()=>{
    await control('town').selectOption('13001');
    await control('depart').click();
    await page.waitForFunction(()=>{
      const s=MassiliaEscale78.snapshot();
      return s?.code==='13001'&&s.player.time>0&&s.scene?.eye[0]>57000;
    });
    const s=await read();
    assert.equal(s.task.phase,'ready');
    assert.equal(s.player.travel,0);
    assert.equal(s.streetLife.pin,null);
    assert(s.streetLife.people>2&&s.streetLife.canTransfer);
    assert.equal(await control('scene').evaluate(c=>c.getContext('webgl2').getError()),0);
    assert.equal(s.junctions.stops,2);
    assert.equal(s.junctions.signals,14);
    assert.equal(s.junctions.next,null);
    assert(s.scene.signals>0);
    await t.shot('aix');
    return s;
  });
  await t.step('mallemort-signal-and-return',async()=>{
    await press('Escape');
    await control('town').selectOption('13053');
    await control('depart').click();
    await page.waitForFunction(()=>MassiliaEscale78.snapshot()?.code==='13053');
    await press('v');
    await page.waitForFunction(()=>{
      const s=MassiliaEscale78.snapshot();
      return s.player.kind==='streetBike'&&s.scene?.ridden&&s.scene.signals>0&&s.junctions.next;
    });
    const s=await read();
    assert.equal(s.junctions.signals,5);
    assert.equal(s.junctions.stops,1);
    assert.equal(s.junctions.violations,0);
    assert(s.junctions.next.distance>18&&s.junctions.next.distance<19);
    assert(await control('light').isVisible());
    assert.match(await control('light').textContent(),/^(Rouge|Orange|Vert) · 19 m/);
    await t.shot('mallemort');
    await press('m');
    const frozen=await read();
    await press('ArrowUp');
    assert.deepEqual((await read()).junctions,frozen.junctions);
    assert.equal(await control('scene').evaluate(c=>c.getContext('webgl2').getError()),0);
    return s;
  });

  await t.step('walk-from-depot',async()=>{
    await control('survey').click();
    assert.equal(await control('survey').getAttribute('aria-pressed'),'true');
    assert.match(await control('span').textContent(),/aller-retour/);
    assert(await control('profile').isHidden());
    await t.shot('balise-plan');
    const frozen=await read();
    await control('zoom').click();
    assert(await control('station').isVisible());
    assert(await control('map').isHidden());
    assert.match(await control('detail').textContent(),/6,30 m du repère OSM/);
    await t.shot('balise-detail');
    await control('zoom').click();
    assert(await control('station').isHidden());
    assert(await control('map').isVisible());
    assert.deepEqual((await read()).player,frozen.player);
    await control('depart').click();
    await page.waitForFunction(()=>{
      const s=MassiliaEscale78.snapshot();
      return s?.survey?.phase==='out'&&s.player.kind==='foot'&&s.scene?.ridden===false;
    });
    const start=await read();
    assert.equal(start.code,'13053');
    assert.equal(start.task.phase,'ready');
    assert.equal(start.streetLife.canTransfer,false);
    assert.deepEqual([start.player.x,start.player.z],start.survey.home);
    assert.equal(await control('swap').isVisible(),false);
    assert.equal(await control('scene').evaluate(c=>c.getContext('webgl2').getError()),0);
    await t.shot('balise');
    await press('v');
    await press('e');
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(()=>MassiliaEscale78.snapshot().player.travel>.25);
    await page.keyboard.up('ArrowUp');
    await press('m');
    const s=await read();
    assert(s.paused&&s.survey.remaining<start.survey.remaining);
    assert.equal(s.player.kind,'foot');
    assert.equal(s.survey.phase,'out');
    assert.equal(s.task.phase,'ready');
    await press('ArrowUp');
    assert.deepEqual((await read()).survey,s.survey);
    await control('exit').click();
    assert.equal(await read(),null);
    assert.deepEqual(await t.storage(),before);
    assert(await page.locator('#escale-open78').isVisible());
    return s;
  });
}

run({scope:'escale',script:__filename,scenario,
  instrumentation:['Reduced motion preference. Playwright keyboard, DOM clicks and read-only snapshots.'],
  limits:['The full delivery and survey simulations run separately in the drive tests.']});
