#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const {run} = require('./browser_harness.cjs');

// Run one short manoeuvre from the actual parking spot. Keep the handlebars
// turned until a campaign frame has consumed the pose, then brake at once.
async function ride() {
  const api = window.__SOMA_CIGALE78__, road = window.__SOMA_V44__;
  const bike = zone.vehicles.find(v => v.id === state.driving);
  const sample = () => ({
    x:bike.x, z:bike.z, speed:bike.speed, id:state.driving, zone:zone.id,
    metres:road.state().stats.metersDriven, impacts:state.statistics.vehicleImpacts || 0,
    frame:api.snapshot(), gl:renderer.gl.getError(),
  });
  const send = (code, down) => {
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {
      code, key:code === 'Space' ? ' ' : code.slice(-1).toLowerCase(),
      bubbles:true, cancelable:true,
    }));
    if (keys.has(code) !== down) throw Error('Ignored driving key '+code);
  };
  const start = sample();
  try {
    send('KeyW', true);
    for (let i=0; i<14; i++) {
      if (i === 10) send('KeyD', true);
      update(1/60);
    }
    send('KeyW', false);
    for (let i=0; i<10; i++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      const moving = sample();
      if (moving.frame.draws > start.frame.draws && moving.frame.rotation !== start.frame.rotation)
        return {start, moving, frames:i+1};
    }
    throw Error('The driven bike never appeared with a new wheel angle');
  } finally {
    for (const key of ['KeyW','KeyD']) if (keys.has(key)) send(key,false);
    send('Space',true);
    try {
      for (let i=0; i<30 && bike.speed !== 0; i++) update(1/60);
    } finally {
      send('Space',false);
    }
  }
}

async function scenario(t) {
  const {page, step, shot} = t;
  const dialog = page.locator('dialog#cigale-studio');
  const canvas = dialog.locator('canvas');
  const studio = () => page.evaluate(() => window.__SOMA_CIGALE78__.studio());
  const select = async name => {
    await dialog.locator('[data-shot="'+name+'"]').click();
    await page.waitForFunction(value => window.__SOMA_CIGALE78__.studio().shot === value, name);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    return studio();
  };
  const opening = await step('open-the-studio-from-the-title-screen', async () => {
    assert.equal((await page.goto(t.opts.url,{waitUntil:'domcontentloaded'})).status(),200);
    await t.ready();
    await page.waitForSelector('#boot.open');
    await page.locator('#cigale-preview').click();
    await dialog.waitFor({state:'visible'});
    await canvas.waitFor({state:'visible'});
    await page.waitForFunction(() => {
      const info=window.__SOMA_CIGALE78__.studio();
      return info.open && info.triangles > 0;
    });
    const surface = await canvas.evaluate(el => {
      const gl=el.getContext('webgl2');
      return {width:el.width,height:el.height,error:gl.getError(),lost:gl.isContextLost()};
    });
    assert(surface.width > 0 && surface.height > 0 && !surface.lost);
    assert.equal(surface.error,0);
    const model=await studio();
    assert(Number.isInteger(model.triangles) && Number.isFinite(model.angle) && Number.isFinite(model.zoom));
    await shot('atelier');
    return {model,surface};
  });
  await step('orbit-with-the-pointer-and-change-the-optical-scale', async () => {
    const rect=await canvas.boundingBox();
    assert(rect && rect.width > 0 && rect.height > 0);
    const start=await studio();
    const y=rect.y+rect.height*.46;
    await page.mouse.move(rect.x+rect.width*.39,y);
    await page.mouse.down();
    try {
      await page.mouse.move(rect.x+rect.width*.63,y,{steps:5});
    } finally {
      await page.mouse.up();
    }
    const turned=await studio();
    assert(Number.isFinite(turned.angle) && Math.abs(turned.angle-start.angle)>.01);
    await dialog.locator('[data-zoom="1"]').click();
    await page.waitForFunction(previous => window.__SOMA_CIGALE78__.studio().zoom !== previous,turned.zoom);
    const zoomed=await studio();
    assert(Number.isFinite(zoomed.zoom));
    return {start,turned,zoomed};
  });
  await step('inspect-face-motorcycle-and-rider-then-return-home', async () => {
    const face=await select('face');
    await shot('portrait');
    const bike=await select('bike');
    await shot('moto');
    const rider=await select('rider');
    assert(face.open && bike.open && rider.open);
    assert(bike.triangles>0 && bike.triangles<rider.triangles);
    assert.equal(face.triangles,rider.triangles);
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    await page.waitForSelector('#boot.open');
    await page.waitForFunction(()=>window.__SOMA_CIGALE78__.studio().triangles===0);
    assert.equal((await studio()).open,false);
    return {face,bike,rider};
  });
  const board = await step('reach-the-garage-through-the-campaign-pause-menu', async () => {
    await page.getByRole('button',{name:'Explorer Marseille réelle',exact:true}).click();
    await page.waitForFunction(() => !paused && zone?.v52District &&
      !window.__SOMA_GROUP64__.status().busy && !window.__SOMA_EXPLORE62__.departure78().busy);
    const origin=await page.evaluate(() => zone.id);
    await page.keyboard.press('Escape');
    await page.locator('#pause.open #v78-cigale-go').click();
    const confirm=page.locator('#v78-cigale-access.open [data-cigale-board]');
    await confirm.waitFor({state:'visible'});
    assert(await confirm.isEnabled(),await page.locator('#v78-cigale-status').innerText());
    const funds=await page.evaluate(()=>state.credits);
    await page.locator('#v78-cigale-access.open [data-cigale-back]').click();
    await page.waitForSelector('#pause.open');
    assert.equal(await page.evaluate(()=>zone.id),origin);
    assert.equal(await page.evaluate(()=>state.driving||null),null);
    await page.locator('#pause.open #v78-cigale-go').click();
    await confirm.click();
    await page.waitForFunction(() => !paused && zone?.id === 'port-garage' &&
      state.driving === 'port-garage-pilot-streetBike' && window.__SOMA_CIGALE78__.snapshot().ridden);
    const frame=await page.evaluate(() => window.__SOMA_CIGALE78__.snapshot());
    assert.equal(frame.id,'port-garage-pilot-streetBike');
    assert(frame.draws>0 && frame.count>0 && frame.mesh.bike>0);
    assert(frame.mesh.triangles>frame.mesh.bike);
    assert.equal(frame.mesh.triangles,opening.model.triangles);
    assert.equal(await page.evaluate(()=>state.credits),funds);
    // The following signage pass owns a different program at the end of
    // each frame. Sample GL immediately after the campaign geometry pass.
    const restored=await page.evaluate(()=>{
      const gl=renderer.gl,weather=currentWeather();
      renderer.draw(camera,null,dynamicGeo(),weather);
      const values={
        program:gl.getParameter(gl.CURRENT_PROGRAM)===renderer.p,
        vao:gl.getParameter(gl.VERTEX_ARRAY_BINDING)===renderer.vao,
        depth:gl.getParameter(gl.DEPTH_WRITEMASK),blend:gl.isEnabled(gl.BLEND),
        cull:gl.isEnabled(gl.CULL_FACE),error:gl.getError()
      };
      renderer.drawSigns?.(camera,weather);
      return values;
    });
    assert.deepEqual(restored,{program:true,vao:true,depth:true,blend:false,cull:true,error:0});
    return {origin,frame,funds,restored};
  });
  await step('toggle-the-headlight-on-the-same-road-surface', async () => {
    // Use real browser key presses. Isolate the static surfaces for pixel
    // comparison so the rider's breathing and passing traffic cannot contribute.
    async function sample(enabled){
      await page.waitForFunction(value=>window.__SOMA_CIGALE78__.snapshot().headlight===value,
        enabled,{timeout:15000});
      return page.evaluate(()=>{
        const gl=renderer.gl,weather=currentWeather(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
        const geo=dynamicGeo(),pixels=new Uint8Array(4*w*h);
        renderer.draw(camera,null,{v:[],cigaleLamp78:geo.cigaleLamp78},weather);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        let blue=0;
        for(let i=2;i<pixels.length;i+=4)blue+=pixels[i];
        renderer.draw(camera,null,geo,weather);
        renderer.drawSigns?.(camera,weather);
        return {enabled:window.__SOMA_CIGALE78__.snapshot().headlight,blue,error:gl.getError()};
      });
    }
    const a=await sample(true);
    await page.keyboard.press('t');
    const b=await sample(false);
    await page.keyboard.press('t');
    const c=await sample(true);
    assert.deepEqual([a.enabled,b.enabled,c.enabled],[true,false,true]);
    assert.deepEqual([a.error,b.error,c.error],[0,0,0]);
    assert(a.blue>b.blue && c.blue>b.blue);
    return {on:a,off:b,restored:c};
  });
  const mode=()=>page.evaluate(()=>window.__SOMA_V44__.state().vehicle.camera);
  await step('cycle-to-the-external-shoulder-camera', async () => {
    const modes=[await mode()];
    while (modes.at(-1)!=='capot' && modes.length<4) {
      await page.keyboard.press('v');
      modes.push(await mode());
    }
    assert.equal(modes.at(-1),'capot');
    await page.waitForFunction(n => {
      const frame=window.__SOMA_CIGALE78__.snapshot();
      return frame.ridden && frame.draws>n;
    },board.frame.draws);
    await shot('conduite');
    return modes;
  });
  await step('accelerate-steer-and-measure-the-rendered-wheel-travel', async () => {
    const result=await page.evaluate(ride);
    const {start,moving}=result, a=start.frame, b=moving.frame;
    assert.equal(start.id,board.frame.id);
    assert.equal(moving.id,start.id);
    assert.equal(moving.zone,start.zone);
    assert.equal(moving.impacts,start.impacts);
    assert.equal(start.gl,0);
    assert.equal(moving.gl,0);
    assert(b.ridden && b.id===moving.id && b.draws>a.draws);
    assert(moving.speed>start.speed && Math.hypot(moving.x-start.x,moving.z-start.z)>.05);
    assert(b.time!==a.time && b.wind>0 && Math.abs(b.lean)>0 && Math.abs(b.steering)>0);
    // The rendered pose wraps its axle angle once per turn. Compare modulo
    // 2π against the native distance counter and the 33 cm contact radius.
    const travel=moving.metres-start.metres;
    const error=b.rotation-a.rotation-travel/.33;
    const drift=Math.abs(Math.atan2(Math.sin(error),Math.cos(error)));
    assert(travel>.05 && drift<.01);
    return {...result,travel,drift};
  });
  await step('return-to-chase-camera-with-the-original-rider', async () => {
    const before=await page.evaluate(() => window.__SOMA_CIGALE78__.snapshot().draws);
    await page.keyboard.press('v');
    assert.equal(await mode(),'poursuite');
    await page.waitForFunction(n => {
      const frame=window.__SOMA_CIGALE78__.snapshot();
      return frame.ridden && frame.draws>n;
    },before);
    const end=await page.evaluate(() => ({frame:window.__SOMA_CIGALE78__.snapshot(),
      speed:zone.vehicles.find(v => v.id===state.driving).speed,error:renderer.gl.getError()}));
    assert.equal(end.frame.id,board.frame.id);
    assert.equal(end.speed,0);
    assert.equal(end.error,0);
    await shot('poursuite');
    return end;
  });
  await step('dismount-and-keep-the-parked-bike', async () => {
    await page.keyboard.press('e');
    await page.waitForFunction(()=>!state.driving && !document.body.hasAttribute('data-cigale-mounted'),
      undefined,{timeout:15000});
    const result=await page.evaluate(()=>({
      frame:window.__SOMA_CIGALE78__.snapshot(),error:renderer.gl.getError(),zone:zone.id,
      instances:zone.vehicles.filter(v=>v.id==='port-garage-pilot-streetBike').length
    }));
    assert.equal(result.frame.ridden,false);
    assert.equal(result.frame.id,board.frame.id);
    assert.equal(result.instances,1);
    assert.equal(result.error,0);
    return result;
  });
}

run({scope:'cigale',script:__filename,scenario,
  instrumentation:[
    'Use the native studio controls, canvas pointer drag, keyboard navigation and the confirmed garage trip.',
    'Compare the blue channel of stationary world surfaces across two native T key presses, omitting moving objects and signs.',
    'Dispatch W and D through the keyboard handlers for 14 simulation steps at 60 Hz. Observe a live campaign frame, then brake with Space.',
  ],
  limits:['One short manoeuvre on the original parked bike. This does not validate an entire road or every vehicle.']});
