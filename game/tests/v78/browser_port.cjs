#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const {run} = require('./browser_harness.cjs');

// The route UI scenario positions a vehicle on each side to test the hints.
// Here a single initial pose must suffice for the entire run, including the final turns.
function ride() {
  const race = window.__SOMA_V45__, road = window.__SOMA_V44__;
  const check = (ok, message) => { if (!ok) throw Error(message); };
  closeModals();
  keys.clear();
  touches.clear();
  check(enterZone('port-exterior'), 'Port unavailable');
  update(.01);
  check(race.startRace('port'), 'Port run unavailable');
  const {id, path, limit} = race.state().raceActive;
  check(enterZone(path[1]), 'Missing first checkpoint');
  update(.01);
  const bike = zone.vehicles.find(v => v.id === 'port-garage-pilot-streetBike');
  const gate = zone.portals.find(p => p.code === 'NM-0031');
  check(bike?.pilotable && gate?.v44VehiclePassable, 'Missing bike or road gate');
  Object.assign(camera, {x: bike.x, z: bike.z});
  check(enterVehicle(bike), 'Boarding refused');
  function prepare(p) {
    const v = zone.vehicles.find(v => v.id === state.driving);
    check(v?.id === bike.id && v.speed === 0 && p?.v44VehiclePassable, 'Invalid approach');
    const heading = {N: Math.PI, S: 0, E: Math.PI/2, W: -Math.PI/2}[p.side];
    const forward = headingVec(heading);
    const x = p.x - 12 * forward.x, z = p.z - 12 * forward.z;
    check(!vehicleBlockedAt(v, x, z, heading, v.id, zone, v.y || 0), 'Obstructed start ' + p.code);
    Object.assign(v, {x, z, heading});
    Object.assign(camera, {x, z, yaw: heading});
    update(.01);
    return {gate: p.code, distance: Math.hypot(v.x - p.x, v.z - p.z), hud: hud()};
  }
  const hud = () => document.querySelector('#v45-route').innerText;
  function snapshot() {
    const v = zone.vehicles.find(v => v.id === state.driving);
    check(v?.id === bike.id && !paused, 'Ride interrupted');
    const s = race.state();
    return {ticks: window.__SOMA_V31__.getState().stats.weatherTicks, zone: zone.id, vehicle: v.id, speed: v.speed, x: v.x, z: v.z,
      condition: v.condition, index: s.raceActive?.index ?? null, checkpoints: s.stats.raceCheckpoints,
      credits: state.credits, wins: s.races[id].wins, best: s.races[id].best, delay: road.vehicleSeamDelay,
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
          hud: hud()};
      }
      throw Error('Gate not crossed with ' + code);
    } finally {
      press(code, false);
    }
  }
  function brake() {
    press('Space', true);
    try {
      const readings = [];
      for (let frame = 1; frame <= 120; frame++) {
        update(1 / 60);
        if (frame === 30) readings.push({frame, snapshot: snapshot(), hud: hud()});
        if (road.vehicleSeamDelay === 0 && snapshot().speed === 0) {
          readings.push({frame, snapshot: snapshot(), hud: hud()});
          return readings;
        }
      }
      throw Error('Braking or transition delay did not complete');
    } finally {
      press('Space', false);
    }
  }
  // Waypoints in the authored mission zones. Only send keys. The native
  // simulation owns movement, collision detection and every zone change.
  function follow(points) {
    const from = zone.id, trace = [], wear = [];
    const controls = ['KeyW', 'KeyA', 'KeyD', 'Space'];
    function setKeys(want) {
      for (const code of controls) if (keys.has(code) !== want.includes(code)) press(code, want.includes(code));
    }
    let i = 0;
    try {
      for (let frame = 1; frame <= 1600; frame++) {
        const approach = snapshot(), v = zone.vehicles.find(q => q.id === bike.id);
        let [x, z] = points[i];
        if (i < points.length - 1 && Math.hypot(x-v.x, z-v.z) < 2.85) [x, z] = points[++i];
        // Account for residual turning as the handlebars return to centre.
        const coast = -Math.sign(v.steering)*Math.log(Math.cos(v.steering))*v.speed / (1.46*2.65);
        const angle = wrapAngle(Math.atan2(x-v.x, z-v.z) - v.heading - coast);
        const target = Math.abs(angle) > .34 || Math.hypot(x-v.x, z-v.z) < 7.5 ? 4.8 : 9;
        const want = [];
        if (v.speed < target) want.push('KeyW');
        if (v.speed > target+1) want.push('Space');
        if (Math.abs(angle) > .027) want.push(angle > 0 ? 'KeyD' : 'KeyA');
        if ((frame-1)%15 === 0) trace.push({frame, x:v.x, z:v.z, speed:v.speed, want});
        setKeys(want);
        update(1 / 30);
        const arrival = snapshot();
        check(arrival.impacts === start.impacts, 'Vehicle impact in '+from+' at frame '+frame);
        if (arrival.ticks !== approach.ticks)
          wear.push({frame, district:zone.district, weather:currentWeather()?.id});
        if (zone.id !== from) return {frame, approach, arrival, trace, wear, hud:hud()};
      }
      throw Error('Could not drive out of '+from);
    } finally {
      setKeys([]);
    }
  }
  const stage = prepare(gate), start = snapshot();
  const outbound = drive('KeyW'), back = drive('KeyS');
  const hold = brake(), second = drive('KeyW');
  brake();
  const third = follow([[-78.12,101], [26.04,101], [26.04,111.58]]);
  const v = zone.vehicles.find(q => q.id === bike.id);
  press('Space', true);
  try {
    for (let j = 0; j < 65 && (road.vehicleSeamDelay > 0 || v.speed !== 0); j++) update(1 / 30);
  } finally {
    press('Space', false);
  }
  const fourth = follow([[9.08,-30.75], [-9,-32.35], [-55.24,-32.97], [-55.24,20.16], [-60.58,20.16]]);
  return {start, stage, path, limit, outbound, back, hold, second, last:[third, fourth], gl:renderer.gl.getError()};
}

run({
  scope: 'port', script: __filename,
  instrumentation: [
    'Start the native Port race and select the first checkpoint on foot. Board the original parked motorcycle.',
    'Stage the bike at rest 12 m before NM-0031. Dispatch W, S, Space and W through the keyboard handlers, advancing in 1/60 s steps through three crossings.',
    'Drive to NM-0048 and NM-0041 with W/A/D/Space at 30 Hz, steering towards fixed waypoints without repositioning.',
  ],
  limits: ['One initial pose in the garage. Authored campaign route and automated keyboard control. Simulated time is not a player benchmark.'],
  scenario: async t => {
    const {page, step} = t;
    await step('open-campaign', async () => {
      assert.equal((await page.goto(t.opts.url, {waitUntil:'domcontentloaded'})).status(), 200);
      await t.ready();
      await page.getByRole('button', {name:'Explorer Marseille réelle', exact:true}).click();
      await page.waitForFunction(() => !paused && zone?.v52District);
    });
    await step('reverse-brake-resume-and-complete-all-four-Port-checkpoints', async () => {
      const result = await page.evaluate(ride);
      const {start, stage, outbound, back, hold, second, last, path} = result;
      assert.equal(result.gl, 0);
      assert.deepEqual(path, ['port-exterior', 'port-garage', 'exchange', 'corniche-garage', 'corniche-exterior']);
      assert.equal(stage.gate, 'NM-0031');
      assert(Math.abs(stage.distance - 12) < .001);
      assert(stage.hud.includes(stage.gate));
      assert.equal(start.speed, 0);
      assert.equal(start.index, 0);
      assert(outbound.approach.speed > 0 && back.approach.speed < 0);
      assert.equal(outbound.arrival.zone, 'exchange');
      assert.equal(outbound.arrival.index, 0);
      assert.match(outbound.hud, /Attendre 1,1 s.*NM-0031.*Freiner puis reculer.*point 1\/4/is);
      assert.match(back.hud, /Attendre 1,1 s.*NM-0031.*Freiner puis avancer.*point 2\/4/is);
      assert.match(hold[0].hud, /Attendre.*Rester à l’arrêt/is);
      assert(hold[0].snapshot.delay > 0 && hold[0].snapshot.delay < back.arrival.delay);
      assert.equal(hold.at(-1).snapshot.delay, 0);
      assert.equal(hold.at(-1).snapshot.speed, 0);
      assert.doesNotMatch(hold.at(-1).hud, /Attendre|demi-tour/i);
      assert.match(second.hud, /NM-0048.*point 3\/4/is);
      assert.match(last[0].hud, /NM-0041.*point 4\/4/is);
      const legs = [outbound, back, second, ...last];
      for (const [index, {approach, arrival}] of legs.entries()) {
        assert.equal(approach.credits, start.credits);
        assert.equal(approach.wins, start.wins);
        if (index >= 2) assert(approach.speed > 0);
        assert.equal(arrival.zone, index === 0 ? path[2] : path[index]);
        assert.equal(arrival.index, index === 4 ? null : index);
        assert.equal(arrival.target, path[index + 1] ?? null);
        assert.equal(arrival.crossings - start.crossings, index + 1);
        assert.equal(arrival.checkpoints - start.checkpoints, index);
        assert.equal(arrival.impacts, start.impacts);
        assert.equal(arrival.vehicle, start.vehicle);
        if (index < 4) assert.equal(arrival.condition, start.condition);
      }
      const end = last.at(-1).arrival;
      // Natural wear in the Corniche district under clear skies. Keep a
      // separate zero-impact assertion for every leg of the race.
      assert.equal(end.ticks - start.ticks, 1);
      assert.deepEqual(last.flatMap(r => r.wear.map(w => [w.district, w.weather])), [['corniche', 'clear']]);
      assert.equal(end.condition, start.condition - .005*.7);
      assert.equal(end.credits - start.credits, 280);
      assert.equal(end.wins - start.wins, 1);
      assert(end.best > 0 && end.best <= result.limit);
      assert.equal(last.at(-1).hud, '');
      return result;
    });
  },
});
