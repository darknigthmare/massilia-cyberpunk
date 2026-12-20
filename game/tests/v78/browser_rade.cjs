#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {run} = require('./browser_harness.cjs');

// Read the compositor's PNG, since a presented WebGL drawing buffer can already
// have been cleared. Sample only the middle of the canvas, away from the controls.
async function imageSample(t, surface, name) {
  await t.shot(name);
  const rect = await surface.boundingBox();
  assert(rect && rect.width > 40 && rect.height > 40);
  const png = await fs.readFile(path.join(t.output, name + '.png'), 'base64');
  const sample = await t.page.evaluate(async ({png, rect}) => {
    const bytes = Uint8Array.from(atob(png), c => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], {type:'image/png'}));
    const out = new OffscreenCanvas(96, 64);
    const ctx = out.getContext('2d');
    ctx.drawImage(image, rect.x + rect.width * .2, rect.y + rect.height * .25,
      rect.width * .6, rect.height * .5, 0, 0, out.width, out.height);
    image.close();
    const pixels = ctx.getImageData(0, 0, out.width, out.height).data;
    const shades = new Set();
    let min = 255, max = 0, signature = 0;
    for (let i=0; i<pixels.length; i+=4) {
      const luminance = Math.round(.21*pixels[i] + .72*pixels[i+1] + .07*pixels[i+2]);
      shades.add(luminance);
      signature = (Math.imul(signature, 31) + luminance) >>> 0;
      min = Math.min(min, luminance);
      max = Math.max(max, luminance);
    }
    return {levels:shades.size, min, max, signature};
  }, {png, rect});
  assert(sample.levels >= 8 && sample.max - sample.min >= 12, name + ' appears blank');
  return sample;
}

// Limit the probe to the first render of the regional canvas. Forward all calls
// unchanged, including any intervening draws on the campaign or workshop.
function watchTerrain() {
  const proto = WebGL2RenderingContext.prototype;
  const original = new Map(), stats = {draws:0, triangles:0, depth:false};
  for (const [name, count] of [['drawArrays', 2], ['drawElements', 1]]) {
    const draw = proto[name];
    original.set(name, draw);
    proto[name] = function(...args) {
      const mode = args[0];
      if (this.canvas.id === 'region-canvas78' &&
          (mode === this.TRIANGLES || mode === this.TRIANGLE_STRIP || mode === this.TRIANGLE_FAN)) {
        stats.draws++;
        stats.triangles += mode === this.TRIANGLES ? Math.floor(args[count] / 3) : Math.max(0, args[count] - 2);
        stats.depth ||= this.isEnabled(this.DEPTH_TEST);
      }
      return draw.apply(this, args);
    };
  }
  window.endRadeProbe = () => {
    for (const [name, draw] of original) proto[name] = draw;
    delete window.endRadeProbe;
    return stats;
  };
}

async function scenario(t) {
  const {page, step, shot} = t;
  const studio = page.locator('#cigale-studio');
  const models = studio.locator('#rade-model78');
  await step('open-the-workshop-and-enumerate-native-models', async () => {
    assert.equal((await page.goto(t.opts.url, {waitUntil:'domcontentloaded'})).status(), 200);
    await t.ready();
    await page.locator('#boot.open #cigale-preview').click();
    await models.waitFor({state:'visible'});
    await page.waitForFunction(() => window.__SOMA_CIGALE78__.studio().triangles > 0);
    const values = await models.locator('option').evaluateAll(options => options.map(o => o.value));
    const native = await page.evaluate(() => [...Object.keys(VEHICLE_SPECS), ...WEAPONS.map(w => w.id)]);
    assert.deepEqual([...values].sort(), native.sort());
    const initial = await page.evaluate(() => window.__SOMA_CIGALE78__.studio());
    assert.equal(initial.kind, 'streetBike');
    return {values, initial};
  });

  for (const kind of ['courierBike', 'coupe', 'ferry', 'airTaxi', 'pistol']) {
    await step('workshop-render-' + kind, async () => {
      await models.selectOption(kind);
      await page.waitForFunction(id => {
        const s = window.__SOMA_CIGALE78__.studio();
        return s.open && s.kind === id && s.triangles > 0;
      }, kind);
      const model = await page.evaluate(() => window.__SOMA_CIGALE78__.studio());
      assert.equal(model.arm, kind === 'pistol');
      assert(Number.isInteger(model.triangles));
      const surface = studio.locator('canvas');
      const gl = await surface.evaluate(el => {
        const context = el.getContext('webgl2');
        return {width:el.width, height:el.height, error:context.getError(), lost:context.isContextLost()};
      });
      assert(gl.width && gl.height && !gl.lost);
      assert.equal(gl.error, 0);
      const pixels = await imageSample(t, surface, 'atelier-' + kind);
      return {model, gl, pixels};
    });
  }

  await step('match-the-campaign-hand-model-to-the-equipped-weapon', async () => {
    await page.keyboard.press('Escape');
    await studio.waitFor({state:'hidden'});
    await page.getByRole('button', {name:'Explorer Marseille réelle', exact:true}).click({noWaitAfter:true});
    await page.waitForFunction(() => !paused && zone?.v52District && !state.driving &&
      window.__SOMA_CIGALE78__.snapshot().weapon === WEAPONS[state.weapon]?.id);
    const frame = await page.evaluate(() => ({
      zone:zone.id, equipped:WEAPONS[state.weapon].id,
      drawn:window.__SOMA_CIGALE78__.snapshot().weapon, error:renderer.gl.getError()
    }));
    assert(frame.equipped && frame.drawn === frame.equipped);
    assert.equal(frame.error, 0);
    await shot('campagne-arme');
    return frame;
  });

  await step('compare-compact-and-full-visor-above-the-equipped-model', async () => {
    const initial=page.viewportSize();
    const read=()=>page.evaluate(()=>{
      const visible=selector=>!!document.querySelector(selector)?.getClientRects().length;
      const slot=document.querySelector('[data-v72-hud-slot="context"]');
      return {mode:document.getElementById('v72-hud-layout').dataset.visor78,
        top:slot.getBoundingClientRect().top,
        visibleBottom:[slot,...document.querySelectorAll('#quick28 button,.stats,.weapon,#v54-attribution')]
          .every(el=>el.getBoundingClientRect().bottom<=innerHeight+1),
        terrain:visible('#terrain56-hud'),
        shortcuts:document.querySelectorAll('#quick28 button').length,
        weapon:window.__SOMA_CIGALE78__.snapshot().weapon};
    });
    try {
      await page.setViewportSize({width:960,height:540});
      await page.mouse.move(1,1);
      const compact=await read();
      assert.equal(compact.mode,'compact');
      assert(compact.visibleBottom&&!compact.terrain&&compact.shortcuts===4&&compact.weapon);
      await shot('visiere-compacte');
      await page.keyboard.press('End');
      const full=await read();
      assert.equal(full.mode,'full');
      assert.equal(full.weapon,compact.weapon);
      assert(full.visibleBottom&&full.top<compact.top);
      await page.keyboard.press('End');
      return {compact,full};
    } finally {await page.setViewportSize(initial);}
  });

  await step('read-the-native-story-and-contract-from-f6', async () => {
    await page.keyboard.press('F6');
    await page.locator('#fieldGuide34.open #v78-rade-entry').click();
    const panel = page.locator('#v43Career.open');
    const before = await page.evaluate(() => JSON.stringify({
      story:window.__SOMA_V43__.state().story, gigs:window.__SOMA_V43__.state().gigs,
      target:window.__SOMA_V45__.state().route.targetZone, credits:state.credits
    }));
    const counts = await page.evaluate(() => ({
      stories:window.__SOMA_V43__.story.length, gigs:window.__SOMA_V43__.gigs.length
    }));
    assert.equal(await panel.locator('[data-rade-file]').count(), counts.stories);
    const first = panel.locator('[data-rade-file="story:manifestes-noyes"]');
    await first.click();
    assert.equal(await panel.locator('progress').getAttribute('max'), '4');
    const story = await panel.locator('.v78-brief').innerText();
    assert.match(story, /Karim Lacydon/i);
    assert.match(story, /420 CR/);
    await shot('dossier-histoire');
    await panel.locator('[data-rade-back]').click();
    assert(await first.evaluate(el => document.activeElement === el));
    await panel.locator('[data-v43-tab="gigs"]').click();
    assert.equal(await panel.locator('[data-rade-file]').count(), counts.gigs);
    await panel.locator('[data-rade-file="gig:port-balise-ferry"]').click();
    assert.equal(await panel.locator('progress').getAttribute('max'), '2');
    const gig = await panel.locator('.v78-brief').innerText();
    assert.match(gig, /2,45 s/);
    assert.match(gig, /205 CR/);
    assert.equal(await panel.locator('[data-rade-plot]').count(), 1);
    await shot('dossier-mandat');
    const after = await page.evaluate(() => JSON.stringify({
      story:window.__SOMA_V43__.state().story, gigs:window.__SOMA_V43__.state().gigs,
      target:window.__SOMA_V45__.state().route.targetZone, credits:state.credits
    }));
    assert.equal(after, before);
    await panel.locator('[data-v43-close]').click();
    await page.waitForFunction(() => !paused);
    return {...counts, story, gig, unchanged:true};
  });

  const origin = await step('search-municipalities-and-distinguish-anchor-sources', async () => {
    await page.keyboard.press('Escape');
    await page.locator('#pause.open #rade-open78').click();
    const atlas = page.locator('#rade-atlas78[open]');
    await atlas.waitFor({state:'visible'});
    const rows = atlas.locator('#rade-list78 button');
    assert.equal(await rows.count(), 92);
    for (const code of ['13099', '13055']) {
      await atlas.locator('#rade-search78').fill(code);
      assert.equal(await rows.count(), 1);
      await atlas.locator('#rade-list78 button[data-code="' + code + '"]').click();
      assert.match(await atlas.locator('#rade-anchor78').innerText(),
        code === '13099' ? /dérivé du contour/i : /localité OSM/i);
    }
    assert.equal(await atlas.locator('#rade-name78').textContent(), 'Marseille');
    assert(await atlas.locator('#rade-go78').isHidden());
    const coverage = await atlas.locator('#rade-count78').innerText();
    assert.match(coverage, /Campagne.*[1-9]\d* cellules/);
    const pixels = await imageSample(t, atlas.locator('canvas'), 'atlas-marseille');
    return {coverage, pixels, zone:await page.evaluate(() => zone.id)};
  });

  await step('inspect-the-regional-relief-without-moving-the-player', async () => {
    // The atlas uses MassiliaTerrain78.open(active.code) after the real selection.
    const region = page.locator('#region78[data-ready="true"]');
    const canvas = region.locator('#region-canvas78');
    let stats;
    await page.evaluate(watchTerrain);
    try {
      await page.locator('#rade-relief78').click();
      await page.waitForSelector('#region78[data-ready="true"], #region-status78[data-error]');
      assert(await region.isVisible(), await page.locator('#region-status78').textContent());
    } finally {
      stats = await page.evaluate(() => window.endRadeProbe());
    }
    assert.equal(await region.locator('#region-code78').inputValue(), '13055');
    assert(stats.triangles > 1, 'No terrain mesh was drawn');
    const gl = await canvas.evaluate(el => {
      const context = el.getContext('webgl2');
      return {width:el.width, height:el.height, error:context.getError(), lost:context.isContextLost()};
    });
    assert(gl.width && gl.height && !gl.lost);
    assert.equal(gl.error, 0);
    const pixels = await imageSample(t, canvas, 'relief-marseille');
    const original = await region.locator('#region-distance78').innerText();
    await region.locator('#region-right78').click();
    await page.waitForFunction(value => document.querySelector('#region-distance78').innerText !== value, original);
    const rotated = await imageSample(t, canvas, 'relief-rotation');
    assert.notEqual(rotated.signature, pixels.signature);
    const current = await page.evaluate(() => ({zone:zone.id, paused}));
    assert.deepEqual(current, {zone:origin.zone, paused:true});
    await region.locator('#region-close78').click();
    if (await page.locator('#rade-atlas78[open]').isVisible()) await page.locator('#rade-close78').click();
    await page.waitForSelector('#pause.open');
    return {pixels, rotated, stats, gl, current};
  });
}

run({scope:'rade', script:__filename, scenario,
  instrumentation:[
    'Open the native workshop, select a courier bike, car, ferry, air taxi and pistol, then enter the campaign on foot.',
    'Use F6, the pause atlas and its Marseille relief action. No injected player position or quest state.',
    'Temporarily count WebGL 2 drawArrays and drawElements triangles on the regional canvas and restore both functions.',
    'Measure the luminance range in the central area of the captured canvases, alongside the workshop mesh and GL status.'
  ],
  limits:['The sampled screenshots detect blank surfaces. They do not measure asset fidelity or elevation accuracy.']});
