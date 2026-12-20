'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const game = path.resolve(__dirname, '../..');
const runtime = fs.readFileSync(path.join(game, 'src/v78/rade-briefing.js'), 'utf8');
function owner() {
  const page = fs.readFileSync(path.join(game, 'SOMA_MASSILIA_URBAIN_v0_77.html'));
  const start = page.indexOf('id="soma-v43-production"');
  assert(start > 0);
  return page.toString('utf8', page.indexOf('>', start) + 1, page.indexOf('</script>', start));
}
const production = owner();
function fixture() {
  const c = {
    paused:true, state:{health:100, credits:10}, WORLD:{zones:{}}, D:{}, camera:{x:0,z:0},
    document:{readyState:'complete', getElementById:() => null}, setTimeout() {},
    localStorage:{getItem:() => null, setItem() { c.writes++; }}, writes:0,
    __SOMA_V42__:{state:() => ({finale:{status:'done'}})},
    __SOMA_V32__:{getState:() => c.combat}, combat:{zoneCombat:{}},
    announce() {}, save() {}, lineBlocked:() => false, closeModals() { c.paused = false; }
  };
  c.window = c;
  const expose = 'window.api={stories:V43_STORY,gigs:V43_GIGS,records:V43,file:v78File43,plot:v78Plot43,' +
    'close:v43CloseGig,prove:v43MarkGigReturn,proof:v76GigProof};';
  vm.runInNewContext(production.replace('v43Setup();', runtime + '\n' + expose), c);
  const add = (id, opts) => c.WORLD.zones[id] ||= {id, title:id, robots:[], interactables:[], ...opts};
  for (const story of c.api.stories) for (const step of story.steps) add(step.zone);
  for (const gig of c.api.gigs) {
    add(gig.zone);
    Object.assign(add(gig.district + '-social'), {type:'social', district:gig.district});
  }
  c.zone = add('station-exterior');
  return c;
}

test('22 native files report authored stages, decisions, districts and rewards without changing records', () => {
  const c = fixture(), {stories, gigs, records, file} = c.api;
  const before = JSON.stringify(records);
  assert.equal(stories.length, 6);
  assert.equal(gigs.length, 16);
  for (const story of stories) {
    const f = file('story', story);
    assert.equal(f.desk.id, 'station-interiorA');
    assert.equal(f.tasks.length, story.steps.length + 1);
    assert.equal(f.percent, 0);
    assert.equal(f.xp, 180);
    assert.equal(f.rep, 3);
    story.steps.forEach((s, i) => {
      assert.equal(f.tasks[i].place, s.zone);
      for (const [,label] of s.choices || []) assert(f.tasks[i].lines.includes('› ' + label));
    });
  }
  for (const gig of gigs) {
    const f = file('gig', gig);
    const lines = f.tasks[0].lines.join(' ');
    assert.equal(f.desk.district, gig.district);
    assert.equal(f.tasks[0].place, gig.zone);
    assert.equal(f.rep, gig.rep);
    assert.equal(f.xp, 80);
    assert.equal(lines.includes('2,45 s'), gig.type === 'infiltration');
    assert.equal(lines.includes('1,25 s'), gig.type === 'recovery');
    assert.equal(lines.includes('Neutralisation de'), gig.type === 'combat');
  }
  assert.equal(JSON.stringify(records), before);
  assert.deepEqual(c.combat.zoneCombat, {});
  assert.equal(c.writes, 0);
});

test('story proof only counts the exact encounter, never an unconfirmed down or a live target', () => {
  const c = fixture(), {stories, records, file} = c.api;
  const story = stories[0], row = records.story[story.id];
  Object.assign(row, {status:'active', step:1});
  const owner = 'story-' + story.id + '-1';
  const id = 'v43-' + owner + '-0';
  const place = story.steps[1].zone;
  c.combat.zoneCombat[place] = {enemies:{[id]:{health:0, downHandled:true}}};
  const read = () => file('story', story);
  assert.equal(read().percent, 25);
  assert.match(read().tasks[1].lines[0], /1 \/ 3/);
  c.zone = c.WORLD.zones[place];
  c.zone.robots.push({id, v43Owner:owner, health:0, v32DownHandled:false},
    {id:'v43-' + owner + '-1', v43Owner:owner, health:1, v32DownHandled:true},
    {id:'v43-' + owner + '-2', v43Owner:'other', health:0, v32DownHandled:true});
  assert.match(read().tasks[1].lines[0], /0 \/ 3/);
  c.zone.robots[0].v32DownHandled = true;
  assert.match(read().tasks[1].lines[0], /1 \/ 3/);
  assert.equal(read().percent, 25);
  Object.assign(row, {status:'return', step:3, choice:'families'});
  assert.equal(read().percent, 75);
  assert.match(read().tasks[2].lines.join(' '), /familles/);
  assert.doesNotMatch(read().tasks[2].lines.join(' '), /union des quais/);
  row.status = 'done';
  assert.equal(read().percent, 75);
  row.paid = true;
  assert.equal(read().percent, 100);
  assert.equal(c.writes, 0);
});

test('field evidence and paid hand-in remain distinct in the native owner, including a duplicate hand-in', () => {
  const c = fixture(), {gigs, records, file, close, prove, proof} = c.api;
  const job = gigs.find(g => g.type === 'infiltration');
  const read = () => file('gig', job);
  records.gigs[job.id].status = 'active';
  c.zone = c.WORLD.zones[job.zone];
  const terminal = {type:'v43GigNode', gigId:job.id, x:0, z:0};
  c.zone.interactables.push(terminal);
  const evidence = proof(terminal);
  assert.equal(prove(job.id, evidence), false);
  assert.equal(read().percent, 0);
  evidence.channelReady = true;
  assert.equal(prove(job.id, evidence), true);
  assert.equal(read().percent, 50);
  assert.equal(close(job.id), false);
  c.zone = read().desk;
  c.zone.interactables.push({id:'v43-board-' + job.district, type:'v43FixerBoard', district:job.district,x:0,z:0});
  assert.equal(close(job.id), true);
  assert.equal(read().percent, 100);
  assert.equal(close(job.id), false);
  assert.equal(c.state.credits, 10 + job.reward);
});

test('plotting is explicit, fails closed and never accepts a job or alters tracked progress', () => {
  const c = fixture(), {gigs, records, plot, file} = c.api;
  const job = gigs[0], message = {}, plans = [];
  c.__SOMA_V45__ = {setDestination(...args) { plans.push(args); return plans.length === 2; }};
  plot('gig', job, message);
  assert.match(message.textContent, /conservée/);
  assert(c.paused);
  plot('gig', job, message);
  assert.equal(c.paused, false);
  assert.equal(plans[1][0], 'port-social');
  assert.equal(plans[1][2], false);
  assert.equal(records.gigs[job.id].status, 'available');
  assert.equal(records.tracked, null);
  for (const g of gigs.slice(1, 4)) records.gigs[g.id].status = 'active';
  assert.equal(file('gig', job).canPlot, false);
  plot('gig', job, message);
  assert.equal(plans.length, 2);
  assert.equal(c.writes, 0);
});
