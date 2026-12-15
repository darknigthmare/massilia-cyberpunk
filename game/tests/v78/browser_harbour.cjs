#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const {run} = require('./browser_harness.cjs');

function tour() {
  const api = window.V78Civic, route = window.__SOMA_V45__.state().route;
  const before = JSON.stringify(route);
  const click = action => {
    const button = document.querySelector('#v78Civic.open [data-civic="'+action+'"]');
    if (!button) throw Error('Missing municipal action '+action);
    button.click();
  };
  const walk = () => {
    const target = api.snapshot().objective;
    const distance = () => Math.hypot(target.x-camera.x, target.z-camera.z);
    const start = distance();
    camera.yaw = Math.atan2(target.x-camera.x, target.z-camera.z);
    keys.add('KeyW');
    try {
      for (let k=0;k<240 && distance()>.48;k++) move(.04);
    } finally { keys.clear(); }
    const selected = nearest();
    if (selected?.ref?.type !== 'v45CivicPoint') throw Error('Unexpected interaction '+selected?.label);
    for (const type of ['keydown','keyup']) window.dispatchEvent(new KeyboardEvent(type,
      {code:'KeyE',key:'e',cancelable:true,bubbles:true}));
    return {start, remaining:distance(), label:selected.label};
  };
  const trace = [];
  for (const owner of [1,2,0]) {
    click('take');
    const pickup = walk();
    if (api.snapshot().stage !== 'return') throw Error('Item not collected');
    const delivery = walk();
    click('claim'+(owner+1)%3);
    const rejected = api.snapshot().completed;
    click('claim'+owner);
    trace.push({pickup,delivery,rejected,completed:api.snapshot().completed});
  }
  return {trace, ...api.snapshot(), routeUnchanged:before===JSON.stringify(window.__SOMA_V45__.state().route)};
}

// Use the native perspective and the actual campaign geometry. Do not advance the clock.
function atmosphere() {
  const gl=renderer.gl, pose={...camera,pitch:1.04}, mesh=dynamicGeo();
  return [[0,0],[12,0],[12,2]].map(([hour,kind])=>{
    renderer.draw(pose,null,mesh,WEATHER[kind]);
    // Redraw the far plane for a controlled light sample. The camera is well above the skyline.
    const view=M4.create(),proj=M4.create(),dir=[Math.sin(pose.yaw)*Math.cos(pose.pitch),
      Math.sin(pose.pitch),Math.cos(pose.yaw)*Math.cos(pose.pitch)];
    M4.perspective(proj,currentFovRadians(),renderer.c.width/renderer.c.height,.05,420);
    M4.lookAt(view,[0,0,0],dir,[0,1,0]);
    renderer.sky78(view,proj,WEATHER[kind],hour);
    const value=new Uint8Array(4);
    gl.readPixels(renderer.c.width>>1,renderer.c.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,value);
    return {hour,weather:WEATHER[kind].id,pixel:[...value],error:gl.getError(),
      restored:gl.getParameter(gl.DEPTH_FUNC)===gl.LESS && gl.getParameter(gl.CURRENT_PROGRAM)===renderer.p};
  });
}

async function scenario(t) {
  const {page,step,shot}=t;
  const press=key=>page.keyboard.press(key);
  await step('title-screen-and-eight-native-actions',async()=>{
    assert.equal((await page.goto(t.opts.url,{waitUntil:'domcontentloaded'})).status(),200);
    await t.ready();
    await page.waitForSelector('#boot[data-harbour].open');
    const summary=[];
    for (const [width,height] of [[1440,900],[390,844],[1024,640],[1280,720]]) {
      await page.setViewportSize({width,height});
      const screen=await page.evaluate(()=>{
        const host=document.getElementById('boot');
        const actions=[...host.querySelectorAll('button')].filter(el=>el.getClientRects().length);
        const overflow=actions.filter(el=>{
          const rect=el.getBoundingClientRect();
          return rect.left<0||rect.right>innerWidth+1||el.scrollWidth>el.clientWidth+1;
        }).map(el=>el.textContent);
        return {width:innerWidth,height:innerHeight,total:actions.length,overflow,
          scroll:host.scrollHeight-host.clientHeight,embedded:getComputedStyle(host).backgroundImage.includes('data:image/webp')};
      });
      assert.equal(screen.total,8);assert.deepEqual(screen.overflow,[]);
      assert(screen.embedded);
      if (width>=1280) assert(screen.scroll<=1);
      summary.push(screen);
      await shot('title-'+width);
    }
    return summary;
  });
  await step('keyboard-selection-and-campaign-start',async()=>{
    await press('ArrowDown');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'v69-metropole-entry');
    await press('ArrowUp');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'v54-explore');
    await press('Enter');
    await page.waitForFunction(()=>!paused && zone?.v52District);
    await shot('compact');
    return page.evaluate(()=>({zone:zone.id,edition:window.__SOMA_V78__.version}));
  });
  const layout=page.locator('#v72-hud-layout');
  const mode=()=>layout.getAttribute('data-visor78');
  await step('switch-visor-and-inspect-native-capacity',async()=>{
    assert.equal(await mode(),'compact');
    await press('End');assert.equal(await mode(),'full');
    await shot('detailed');
    await press('End');assert.equal(await mode(),'compact');
    await press('i');
    await page.waitForSelector('#inventory29.open');
    const gauges=await page.locator('#inventory29 meter').evaluateAll(nodes=>
      nodes.map(m=>({value:m.value,max:m.max})));
    assert.equal(gauges.length,2);
    assert(gauges.every(m=>m.value>0&&m.max>m.value));
    await press('End');assert.equal(await mode(),'compact');
    await page.evaluate(()=>Promise.all(document.querySelector('#inventory29').getAnimations({subtree:true})
      .filter(a=>a.effect.getTiming().iterations===1).map(a=>a.finished.catch(()=>{}))));
    await shot('inventory');
    await press('Escape');await page.waitForFunction(()=>!paused);
    return {gauges};
  });
  await step('pause-and-open-municipal-desk',async()=>{
    await press('Escape');
    await page.waitForSelector('#pause.open .v78-desk');
    await shot('pause');
    await page.getByRole('button',{name:'Objets trouvés',exact:true}).click();
    await page.waitForSelector('#v78Civic.open');
    await shot('municipal');
    const result=await page.evaluate(()=>V78Civic.snapshot());
    assert.equal(result.completed,0);assert.equal(result.total,3);
    return result;
  });
  await step('three-round-trips-and-three-rejected-claims',async()=>{
    const result=await page.evaluate(tour);
    assert.equal(result.stage,'done');assert.equal(result.completed,3);assert(result.routeUnchanged);
    assert.deepEqual(result.trace.map(x=>[x.rejected,x.completed]),[[0,1],[1,2],[2,3]]);
    await shot('returned');
    return result;
  });
  await step('sky-light-fog-depth-and-program',async()=>{
    const samples=await page.evaluate(atmosphere);
    assert(samples.every(s=>s.error===0 && s.restored));
    assert(samples[1].pixel[2]>samples[0].pixel[2]);
    assert.notDeepEqual(samples[1].pixel,samples[2].pixel);
    return samples;
  });
}
run({scope:'harbour',script:__filename,scenario,
  instrumentation:'Real menu, keyboard and inventory. Fixed-step native walking with the camera facing each marker, E events and DOM claim choices. Controlled WebGL sky samples.',
  limits:['The errands are local to the initial campaign cell and session. No travel or saved progress across cells is implied.']});
