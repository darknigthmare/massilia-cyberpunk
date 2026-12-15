#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const {run} = require('./browser_harness.cjs');

// The route UI scenario positions a vehicle on each side to test the hints.
// Here a single initial pose must suffice for both crossings.
function ride() {
  const race = window.__SOMA_V45__, road = window.__SOMA_V44__;
  const check = (ok, message) => { if (!ok) throw Error(message); };
  closeModals();
  keys.clear();
  touches.clear();
  check(enterZone('port-exterior'), 'Port unavailable');
  update(.01);
  check(race.startRace('port'), 'Port run unavailable');
  const path = [...race.state().raceActive.path];
  check(enterZone(path[1]), 'Missing first checkpoint');
  update(.01);
  const bike = zone.vehicles.find(v => v.id === 'port-garage-pilot-streetBike');
  const gate = zone.portals.find(p => p.code === 'NM-0031');
  check(bike?.pilotable && gate?.v44VehiclePassable, 'Missing bike or road gate');
  Object.assign(camera, {x: bike.x, z: bike.z});
  check(enterVehicle(bike), 'Boarding refused');
  const heading = {N: Math.PI, S: 0, E: Math.PI/2, W: -Math.PI/2}[gate.side];
  const forward = headingVec(heading);
  const x = gate.x - 12 * forward.x, z = gate.z - 12 * forward.z;
  check(!vehicleBlockedAt(bike, x, z, heading, bike.id, zone, bike.y || 0), 'Obstructed start');
  Object.assign(bike, {x, z, heading});
  Object.assign(camera, {x, z, yaw: heading});
  update(.01);

  function snapshot() {
    const v = zone.vehicles.find(v => v.id === state.driving);
    check(v?.id === bike.id && !paused, 'Ride interrupted');
    const s = race.state();
    return {zone: zone.id, vehicle: v.id, speed: v.speed, x: v.x, z: v.z,
      condition: v.condition, index: s.raceActive.index, checkpoints: s.stats.raceCheckpoints,
      crossings: road.state().stats.vehicleSeams, impacts: state.statistics.vehicleImpacts || 0,
      target: s.route.targetZone};
  }
  function press(code, down) {
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup',
      {code, key: code.slice(-1).toLowerCase(), bubbles: true, cancelable: true}));
    check(keys.has(code) === down, 'Key event ignored ' + code);
  }
  function drive(code) {
    const from = zone.id;
    press(code, true);
    try {
      for (let frame = 1; frame <= 360; frame++) {
        const approach = snapshot();
        update(1 / 60);
        if (zone.id !== from) return {code, frame, approach, arrival: snapshot(),
          hud: document.querySelector('#v45-route').innerText};
      }
      throw Error('Gate not crossed with ' + code);
    } finally {
      press(code, false);
    }
  }
  const start = snapshot();
  return {start, distance: Math.hypot(start.x-gate.x, start.z-gate.z), path,
    outbound: drive('KeyW'), back: drive('KeyS'), gl: renderer.gl.getError()};
}

run({
  scope: 'port', script: __filename,
  instrumentation: [
    'Start the native Port race and select the first checkpoint on foot. Board the original parked motorcycle.',
    'Stage the bike once at rest 12 m before NM-0031. Dispatch W then S to the keyboard handlers and advance the simulation in 1/60 s steps.',
  ],
  limits: ['This is a fixed approach and reverse in the authored campaign, without steering or a full race.'],
  scenario: async t => {
    const {page, step} = t;
    await step('open-campaign', async () => {
      assert.equal((await page.goto(t.opts.url, {waitUntil:'domcontentloaded'})).status(), 200);
      await t.ready();
      await page.getByRole('button', {name:'Explorer Marseille réelle', exact:true}).click();
      await page.waitForFunction(() => !paused && zone?.v52District);
    });
    await step('accelerate-through-NM-0031-and-reverse-to-earn-one-checkpoint', async () => {
      const result = await page.evaluate(ride);
      const {start, outbound, back, path} = result, end = back.arrival;
      assert.equal(result.gl, 0);
      assert(Math.abs(result.distance-12) < .001);
      assert.equal(start.speed, 0);
      assert.equal(start.index, 0);
      assert(outbound.approach.speed > 0 && back.approach.speed < 0);
      assert.equal(outbound.arrival.zone, 'exchange');
      assert.equal(outbound.arrival.index, 0);
      assert.equal(end.zone, start.zone);
      assert.equal(end.index, 1);
      assert.equal(end.target, path[2]);
      assert.equal(end.crossings-start.crossings, 2);
      assert.equal(end.checkpoints-start.checkpoints, 1);
      assert.equal(end.impacts, start.impacts);
      assert.equal(end.condition, start.condition);
      assert.match(back.hud, /point 2\/4/i);
      return result;
    });
  },
});
