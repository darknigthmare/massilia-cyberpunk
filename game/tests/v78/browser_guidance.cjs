#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict');
const {run}=require('./browser_harness.cjs');

async function vehicleLayout(page){
  return page.evaluate(()=>{
    const visible=selector=>{
      const el=document.querySelector(selector);
      if(!el?.getClientRects().length)return false;
      const {top,left,right,bottom}=el.getBoundingClientRect();
      if(top<0||left<0||right>innerWidth||bottom>innerHeight||el.scrollWidth>el.clientWidth+1)
        throw Error('HUD overflow at '+selector+': '+[left,top,right,bottom,el.scrollWidth,el.clientWidth]);
      return true;
    };
    const panels=['.weapon','#vehicleHud','#v44-vehicle-hud','#v45-fleet-hud','.stats','#v45-route'];
    const displayed=panels.filter(visible);
    const text=displayed.map(s=>document.querySelector(s).innerText).join(' ');
    return {displayed,speeds:(text.match(/km\/h/gi)||[]).length,text,width:innerWidth,height:innerHeight};
  });
}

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
  await step('a-missed-vehicle-checkpoint-keeps-its-route-and-points-to-a-car',async()=>{
    const result=await page.evaluate(()=>{
      const A=window.__SOMA_V45__;
      if(!A.startRace('port'))throw Error('Port run unavailable');
      const expected=A.state().raceActive.path[1];
      if(!enterZone(expected))throw Error('Checkpoint zone unavailable');
      update(.01);
      const active=A.state().raceActive;
      return {expected,zone:zone.id,index:active.index,route:structuredClone(A.state().route),driving:!!state.driving};
    });
    assert.equal(result.index,0);assert.equal(result.driving,false);
    assert.equal(result.zone,result.expected);assert.equal(result.route.targetZone,result.expected);
    const text=await panel.innerText();assert.match(text,/Sortir puis revenir au volant/);assert.match(text,/\d+ m/);
    await shot('missed-checkpoint');return {...result,text};
  });
  const boarded=await step('boarding-a-real-car-identifies-a-two-way-exit-before-the-checkpoint',async()=>{
    const result=await page.evaluate(()=>{
      const A=window.__SOMA_V45__;
      const v=zone.vehicles.filter(v=>v.pilotable&&!v.hidden&&!v.ai&&!v.disabled&&!v.police&&v.condition>0&&
        Math.abs(v.speed??0)<=.45&&(v.y??0)<=.9&&!isFlyingVehicleKind(v.kind)&&!isWaterVehicleKind(v.kind))
        .sort((a,b)=>Math.hypot(a.x-camera.x,a.z-camera.z)-Math.hypot(b.x-camera.x,b.z-camera.z))[0];
      if(!v)throw Error('Missing original parked vehicle');
      Object.assign(camera,{x:v.x,z:v.z});
      if(!enterVehicle(v))throw Error('Vehicle entry refused');
      update(.01);
      const text=document.querySelector('#v45-route').innerText;
      const gate=zone.portals.find(p=>text.includes(p.code));
      const back=gate&&WORLD.zones[gate.target].portals.find(p=>p.code===gate.code&&p.target===zone.id);
      return {index:A.state().raceActive.index,vehicle:v.id,text,gate:gate?.code,
        twoWay:[gate,back].every(p=>p?.v44VehiclePassable&&p.v53LegalTravel!==false)};
    });
    assert.equal(result.index,0);assert(result.twoWay,result.text);
    assert.match(result.text,/RETOUR REQUIS/);assert.match(result.text,/Sortie/);
    await shot('checkpoint-exit');return result;
  });
  await step('one-road-speedometer-with-visible-fleet-and-vitals',async()=>{
    await page.waitForFunction(()=>document.getElementById('vehicleHud').classList.contains('on'));
    const view=await vehicleLayout(page);
    assert.deepEqual([view.width,view.height],[1280,720]);
    assert.deepEqual(view.displayed,['#v44-vehicle-hud','#v45-fleet-hud','.stats','#v45-route']);
    assert.equal(view.speeds,1);assert.match(view.text,/adhérence/i);assert.match(view.text,/boost/i);
    return view;
  });
  await step('dismount-restores-the-standard-hud-and-removes-speed-readouts',async()=>{
    assert(await page.evaluate(()=>{const ok=exitVehicle();update(.01);return !!ok&&!state.driving;}));
    await page.waitForFunction(()=>!document.getElementById('vehicleHud').classList.contains('on'));
    const view=await vehicleLayout(page);
    assert.deepEqual(view.displayed,['.weapon','.stats','#v45-route']);assert.equal(view.speeds,0);
    const bottom=await page.evaluate(()=>Math.max(...Array.from(
      document.querySelectorAll('#v72-hud-layout .v72-hud-slot'),el=>el.getBoundingClientRect().bottom)));
    assert(bottom<=view.height-8, 'HUD crosses the 8px safe inset at '+bottom);
    await shot('checkpoint-dismount');return view;
  });
  await step('reboard-and-turn-around-at-the-indicated-exit',async()=>{
    const result=await page.evaluate(({vehicle,gate})=>{
      const A=window.__SOMA_V45__,v=zone.vehicles.find(v=>v.id===vehicle);
      if(!v||!enterVehicle(v))throw Error('Native reboarding refused');
      const p=zone.portals.find(p=>p.code===gate),out={N:Math.PI,S:0,E:Math.PI/2,W:-Math.PI/2}[p.side];
      Object.assign(v,{x:p.x,z:p.z,heading:out+Math.PI,speed:0});
      update(.01);
      const wrong=document.querySelector('#v45-route').innerText;
      v.heading=out;update(.01);
      return {index:A.state().raceActive.index,wrong,aligned:document.querySelector('#v45-route').innerText};
    },boarded);
    assert.equal(result.index,0);assert.match(result.wrong,/Faire demi-tour/);
    assert.match(result.aligned,/Avancer doucement/);
    await shot('checkpoint-aligned');return result;
  });
  await step('drive-the-indicated-seam-both-ways-and-earn-only-checkpoint-one',async()=>{
    const result=await page.evaluate(({vehicle,gate})=>{
      const A=window.__SOMA_V45__,B=window.__SOMA_V44__,initial=zone.id;
      const before=A.state().stats.raceCheckpoints,seams=B.state().stats.vehicleSeams;
      const hops=[];
      for(let leg=0;leg<2;leg++){
        const v=zone.vehicles.find(v=>v.id===state.driving),p=zone.portals.find(p=>p.code===gate);
        if(!v||v.id!==vehicle||!p)throw Error('Lost the original vehicle or return portal');
        v.speed=0;
        for(let i=0;i<12;i++)move(.1);
        Object.assign(v,{x:p.x,z:p.z,heading:{N:Math.PI,S:0,E:Math.PI/2,W:-Math.PI/2}[p.side],speed:.5});
        if(!B.tryVehicleSeam())throw Error('Native vehicle transition refused on leg '+leg);
        update(.01);
        hops.push({zone:zone.id,index:A.state().raceActive.index,target:A.state().route.targetZone,
          vehicle:state.driving,hud:document.querySelector('#v45-route').innerText});
      }
      return {initial,hops,next:A.state().raceActive.path[2],checkpoints:A.state().stats.raceCheckpoints-before,
        crossings:B.state().stats.vehicleSeams-seams};
    },boarded);
    const [outside,back]=result.hops;
    assert.equal(result.crossings,2);assert.equal(result.checkpoints,1);
    assert.notEqual(outside.zone,result.initial);assert.equal(outside.target,result.initial);
    assert.equal(outside.index,0);assert(outside.hud.includes(boarded.gate),outside.hud);
    assert.equal(back.zone,result.initial);assert.equal(back.index,1);assert.equal(back.target,result.next);
    assert(result.hops.every(h=>h.vehicle===boarded.vehicle));
    assert.match(back.hud,/point 2\/4/i);
    await shot('checkpoint-validated');return result;
  });
}

if(require.main===module)run({scope:'guidance',script:__filename,scenario,
  instrumentation:[
    'The native Explorer starts a fresh campaign. enterZone selects the original Station and Port for bounded checks. The city owner sets a road destination and accepts Act III.',
    'The native Port run starts before enterZone selects its first checkpoint on foot. A bounded pose at the original parked car exercises enterVehicle. For the return test the original vehicle is placed on the selected gate. Both crossing calls run through the installed vehicle transition, cooldown and race owners. No continuous street drive is claimed.',
    'The camera faces each existing target and turns a quarter turn. Native update refreshes the actual itinerary panel. No game handler or saved record is replaced.'
  ],
  limits:['Direct distance and relative orientation alone do not show that a path is clear or that a mission was completed.']});
module.exports={scenario};
