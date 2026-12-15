#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict');
const {run}=require('./browser_harness.cjs');

async function scenario(t){
  const {page,step,shot}=t;
  const panel=page.locator('#v45-route');
  await step('enter-campaign-via-explorer',async()=>{
    assert.equal((await page.goto(t.opts.url,{waitUntil:'domcontentloaded'})).status(),200);
    await t.ready();
    await page.getByRole('button',{name:'Explorer Marseille réelle',exact:true}).click();
    await page.waitForFunction(()=>!paused&&zone?.v52District);
    return page.evaluate(()=>({zone:zone.id,edition:window.__SOMA_V78__.snapshot()}));
  });
  await step('geographic-materials-on-current-and-adjacent-cells',async()=>{
    const samples=[];
    for(const target of ['geo:V52-MC-33','geo:V52-MC-12','geo:V52-MC-W01-N03']){
      const record=await page.evaluate(id=>{
        if(zone.id!==id&&!enterZone(id))throw Error('Missing campaign cell '+id);
        update(.01);
        const materials=window.__SOMA_CAMPAIGN_MATERIALS78__;
        return {id:zone.id,own:materials.inspect(zone.static),loaded:materials.inspect(renderer.__v65Static),
          vertices:renderer.staticCount,gl:renderer.gl.getError()};
      },target);
      assert.equal(record.id,target);
      assert.equal(record.gl,0);
      assert.equal(record.vertices,record.loaded.bytes);
      assert(record.loaded.counts.wall>0&&record.loaded.counts.road>0);
      assert(record.own.counts.untouched>0);
      samples.push(record);
    }
    await shot('centre-campaign');
    return samples;
  });
  await step('face-the-station-road-portal',async()=>{
    const gate=await page.evaluate(()=>{
      const A=window.__SOMA_V45__;
      if(!enterZone('station-exterior'))throw Error('Station unavailable');
      update(.01);
      const p=zone.portals.find(p=>p.target==='station-periphery');
      if(!p||!A.setDestination(p.target,'Faubourg',true))throw Error('Station road unavailable');
      const dx=p.x-camera.x,dz=p.z-camera.z;
      camera.yaw=Math.atan2(dx,dz);update(.01);
      return {zone:zone.id,code:p.code,next:p.target,meters:Math.round(Math.hypot(dx,dz)),route:structuredClone(A.state().route)};
    });
    assert.equal(gate.code,'NM-0001');assert.equal(gate.route.path[1],gate.next);
    await panel.waitFor({state:'visible'});
    const text=await panel.innerText();
    assert(text.includes(gate.code)&&text.includes('↑ '+gate.meters+' m'),text);
    assert(await panel.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth;}));
    await shot('station-road');return {gate,text};
  });
  await step('quarter-turn-updates-the-bearing-without-replanning',async()=>{
    const result=await page.evaluate(()=>{
      const A=window.__SOMA_V45__,before=structuredClone(A.state().route);
      camera.yaw+=Math.PI/2;update(.01);
      return {before,after:structuredClone(A.state().route)};
    });
    const text=await panel.innerText();
    assert.deepEqual(result.before,result.after);assert.match(text,/← \d+ m/);
    return {...result,text};
  });
  await step('act-three-guidance-hands-off-to-the-port-interaction',async()=>{
    const result=await page.evaluate(()=>{
      const A=window.__SOMA_V45__,id='asphalte-fantome';
      A.clearDestination();
      if(!A.acceptOperation(id))throw Error('First operation unavailable');
      const route=structuredClone(A.state().route);
      if(!enterZone('port-exterior'))throw Error('Port unavailable');
      update(.01);
      const node=zone.interactables.find(o=>o.type==='v45OperationNode'&&o.operationId===id&&o.step===0);
      if(!node)throw Error('First operation node absent');
      const dx=node.x-camera.x,dz=node.z-camera.z;
      camera.yaw=Math.atan2(dx,dz);update(.01);
      return {zone:zone.id,route,localRoute:structuredClone(A.state().route),label:A.operations.find(op=>op.id===id).steps[0].label,meters:Math.round(Math.hypot(dx,dz))};
    });
    assert.equal(result.route.targetZone,result.zone);assert.equal(result.localRoute.targetZone,null);
    const text=await panel.innerText();
    assert.match(text,/OBJECTIF/);assert.match(text,/Extraire la balise fantôme des quais/);
    assert(text.includes(result.label)&&text.includes('↑ '+result.meters+' m'),text);
    await shot('port-objective');return {...result,text};
  });
}

if(require.main===module)run({scope:'guidance',script:__filename,scenario,
  instrumentation:[
    'The native Explorer starts a fresh campaign. enterZone selects the original Station and Port for bounded checks. The city owner sets a road destination and accepts Act III.',
    'The camera faces each existing target and turns a quarter turn. Native update refreshes the actual itinerary panel. No game handler or saved record is replaced.'
  ],
  limits:['Direct distance and relative orientation alone do not show that a path is clear or that a mission was completed.']});
module.exports={scenario};
