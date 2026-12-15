'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../../src/v78/cigale-access.js'), 'utf8');

function campaign() {
  let modal = 'pause';
  const actions = [];
  const node = () => ({
    setAttribute() {}, addEventListener(type, fn) { this[type] = fn; },
    focus() {}, closest: () => modal === 'pause',
    classList: {contains: () => modal === 'v78-cigale-access'}
  });
  const back = node(), confirm = node(), status = node();
  const nav = {prepend(go) { this.go = go; }};
  const document = {
    querySelector: () => nav, head: {append() {}}, body: {append() {}},
    createElement: () => ({...node(), querySelector: selector => ({
      '[data-cigale-board]': confirm, '[data-cigale-back]': back, '[role=status]': status
    })[selector]})
  };
  const travel = {alive:true};
  const bike = {
    id:'port-garage-pilot-streetBike', kind:'streetBike', pilotable:true, condition:100, x:1, z:2, heading:0
  };
  const garage = {id:'port-garage', vehicles:[bike], actors:[]};
  const city = {calls:{dispatch:{status:'available'}}};
  const civic = {};
  const ctx = {
    document, queueMicrotask, paused:true, zone:{id:'geo:start'}, state:{credits:1440},
    window:{
      __SOMA_EXPLORE62__:{ready:true, departure78:() => travel, hostile:() => false},
      __SOMA_V45__:{state:() => city}, V78Civic:{snapshot:() => civic}
    },
    WORLD:{zones:{[garage.id]:garage}},
    openModal(id) {modal = id;},
    closeModals() {actions.push('play'); ctx.paused = false; modal = null;},
    buildZone(target) {actions.push('build'); target.static = true;},
    blocked:() => false, vehicleBlockedAt:() => false,
    rightVec:() => ({x:1, z:0}), headingVec:() => ({x:0, z:1}),
    vehicleSpec:() => ({width:.9,length:2}),
    orientedAabb:(x,z,w,l) => ({x0:x-w/2,x1:x+w/2,z0:z-l/2,z1:z+l/2}),
    enterZone(id, via, pose) {
      assert.equal(id, garage.id);
      assert.equal(via, null);
      actions.push(pose);
      ctx.camera = pose;
      ctx.zone = garage;
      return true;
    },
    camera:{},
    enterVehicle(v) { actions.push(v); return true; }
  };
  vm.runInNewContext(source, ctx);
  return {go:nav.go, back, confirm, status, actions, ctx, garage, bike, travel, city, civic};
}

test('cancel leaves the garage unbuilt and the current position unchanged', () => {
  const {go, back, confirm, actions, ctx} = campaign();
  go.click();
  back.click();
  confirm.click();
  assert.equal(ctx.zone.id, 'geo:start');
  assert.equal(ctx.paused, true);
  assert.deepEqual(actions, []);
});

test('confirmation boards the existing bike once, from its clear side', () => {
  const {go, confirm, actions, ctx, bike, garage} = campaign();
  garage.actors.push({x:2.25,z:2});
  go.click();
  confirm.click();
  confirm.click();
  assert.equal(actions[0], 'build');
  assert.equal(actions[1].x, -.25);
  assert.equal(actions[2], bike);
  assert.equal(actions[3], 'play');
  assert.equal(actions.length, 4);
  assert.equal(ctx.state.credits, 1440);
  assert.equal(ctx.zone, garage);
});

test('recheck travel and jobs after opening, before any movement', () => {
  for (const change of [
    ...['busy','driving','mission','combat','pursuit'].map(k => s => {s.travel[k] = true;}),
    s => {s.travel.alive = false;}, s => {s.ctx.state = {};},
    s => {s.city.calls.dispatch.status = 'active';}, s => {s.civic.objective = {};},
    s => {s.ctx.state.contracts = {quest:{status:'return'}};}
  ]) {
    const s = campaign();
    s.go.click();
    change(s);
    s.confirm.click();
    assert.equal(s.confirm.disabled, true);
    assert.deepEqual(s.actions, []);
  }
});

test('no departure if the bike has left, is immobilised or has no safe approach', () => {
  for (const change of [
    s => {s.garage.vehicles = [];}, s => {s.bike.disabled = true;}, s => {s.bike.ai = true;},
    s => {s.bike.condition = 0;}, s => {s.bike.hidden = true;}, s => {s.bike.speed = 4;},
    s => {s.ctx.blocked = () => true;}, s => {s.ctx.vehicleBlockedAt = () => true;},
    s => {s.ctx.window.__SOMA_EXPLORE62__.hostile = () => true;}
  ]) {
    const s = campaign();
    change(s);
    s.go.click();
    s.confirm.click();
    assert.equal(s.confirm.disabled, true);
    assert.deepEqual(s.actions, ['build']);
    assert.equal(s.ctx.zone.id, 'geo:start');
  }
});
