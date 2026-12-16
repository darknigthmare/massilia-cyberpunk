#!/usr/bin/env node
'use strict';
// Browser check: « Contre-pub » cyberdeck program on an ad of the conceptual city (cyberspace),
// refusals (driving, energy, no line of sight), interruption by pause, reputation/alert effects,
// and the existing v42 camera blinding (F8) silencing camera reports.
// Usage: node tests/v79/browser_netrun.cjs [--url URL] [--output DIR]
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8833/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-netrun'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}

// In page: put the player on a free spot facing an object, with a clear real line of sight.
function placeFacing(spec){
  const N=window.__SOMA_NETRUN79__,cam=camera,z=zone,t=spec.target;
  for(const dist of spec.distances)for(let k=0;k<16;k++){
    const a=k/16*Math.PI*2,x=t.x+Math.sin(a)*dist,zz=t.z+Math.cos(a)*dist;
    if(blocked(z,x,zz,.36))continue;
    const p=N.sightPoint({x,z:zz},t);
    if(!p||lineBlocked(x,zz,p.x,p.z))continue;
    cam.x=x;cam.z=zz;cam.yaw=Math.atan2(t.x-x,t.z-zz);cam.pitch=0;return {x,z:zz,dist};
  }
  return null;
}

(async()=>{
  const report={schema:'soma/browser-netrun/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL; the player is placed by script in front of the target (aim and LOS are the game\'s real ones); not a human playthrough.']};
  await fs.mkdir(opts.output,{recursive:true});
  const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await (await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR'})).newPage();
  page.setDefaultTimeout(180000);
  page.on('dialog',d=>d.accept());
  page.on('pageerror',e=>report.pageErrors.push(String(e.stack||e)));
  page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({status:r.status(),url:r.url()});});
  const step=async(name,fn)=>{process.stderr.write('[v79 netrun] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  const read=()=>page.evaluate(()=>({energy:window.__SOMA_V42__.state().cyberdeck.energy,rep:{...state.reputation},
    heat:state.police?.heat||0,status:window.__SOMA_NETRUN79__.status(),snap:window.__SOMA_NETRUN79__.snapshot()}));
  try{
    await step('boot-real-marseille',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_NETRUN79__&&window.__SOMA_CYBER79__);
      await page.click('#continueGame');
      await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});
      await page.waitForTimeout(1200);
      const o=await page.evaluate(()=>({zone:zone.id,snap:window.__SOMA_NETRUN79__.snapshot(),
        cortexButton:!!document.querySelector('#v70-tactics [data-v79-netrun]')}));
      assert.equal(o.cortexButton,true);assert.equal(o.snap.newPersistenceDomain,false);return o;
    });
    const found=await step('find-ad-in-conceptual-city',async()=>{
      const r=await page.evaluate(()=>window.__SOMA_CYBER79__.enterCyberspace());assert.equal(r.ok,true);
      await page.waitForTimeout(800);
      const ids=['couronne-exterior','station-exterior','port-exterior','corniche-exterior','velours-exterior','forge-exterior',
        'calanques-exterior','relais-exterior','if-exterior','couronne-social','station-social','port-social','corniche-social','couronne-metro'];
      for(const id of ids){
        const ok=await page.evaluate(id=>!!WORLD.zones[id]&&window.__SOMA__.enterZone(id),id);if(!ok)continue;
        await page.waitForTimeout(500);
        const hit=await page.evaluate(()=>{const N=window.__SOMA_NETRUN79__,b=window.__SOMA_BILLBOARDS79__;
          const items=b?b.list().filter(i=>i.hackable&&!i.hacked&&(!i.zoneId||i.zoneId===zone.id)).map(i=>({id:i.id,x:i.x??i.position.x,z:i.z??i.position.z,normal:i.normal||null,title:i.title,source:i.source}))
            :(zone.interactables||[]).filter(o=>o.type==='poster'&&N.adCategory(NARRATIVE.posters[o.contentId]?.category)).map(o=>({id:o.id,x:o.x,z:o.z,title:o.contentId}));
          return items[0]?{zone:zone.id,item:items[0],billboards:!!b}:null;});
        if(hit)return hit;
      }
      assert.fail('No hackable ad found in the scanned conceptual zones.');
    });
    await step('aim-at-ad-with-real-line-of-sight',async()=>{
      const o=await page.evaluate(placeFacing,{target:found.item,distances:[4,6,8,3,10]});
      assert(o,'No free spot with line of sight in front of the ad.');
      await page.waitForTimeout(400);
      const t=await page.evaluate(()=>window.__SOMA_NETRUN79__.target());
      assert.equal(t?.id,found.item.id);
      const hud=await page.evaluate(()=>{const e=document.getElementById('v79-netrun-target');return {hidden:e.hidden,text:e.textContent};});
      assert.equal(hud.hidden,false);assert.match(hud.text,/Contre-pub/);
      await page.screenshot({path:path.join(opts.output,'aim.png')});
      return {...o,hud};
    });
    await step('refusals-driving-energy',async()=>{
      return page.evaluate(()=>{const N=window.__SOMA_NETRUN79__,deck=window.__SOMA_V42__.state().cyberdeck,out={};
        const old=state.driving;state.driving='fixture-vehicle';try{out.driving=N.begin('test');}finally{state.driving=old;}
        const e=deck.energy;deck.energy=4;try{out.energy=N.begin('test');}finally{deck.energy=e;}
        if(out.driving.ok||out.driving.reason!=='driving')throw new Error('driving not refused '+JSON.stringify(out.driving));
        if(out.energy.ok||out.energy.reason!=='insufficient-energy')throw new Error('energy not refused '+JSON.stringify(out.energy));
        if(N.status().channel)throw new Error('a refused attempt opened a channel');
        return out;});
    });
    await step('refusal-when-not-aimed',async()=>{
      // Turn the player away: the ad is no longer aimed.
      const r=await page.evaluate(()=>{const y=camera.yaw;camera.yaw+=Math.PI;try{return window.__SOMA_NETRUN79__.begin('test');}finally{camera.yaw=y;}});
      assert.equal(r.ok,false);assert.equal(r.reason,'no-target');return r;
    });
    await step('refusal-through-a-wall',async()=>{
      // A free spot within range, facing the ad, whose real line of sight is cut by zone geometry.
      const r=await page.evaluate(t=>{const N=window.__SOMA_NETRUN79__,saved={x:camera.x,z:camera.z,yaw:camera.yaw};
        for(const dist of [4,6,9,12,15,17])for(let k=0;k<48;k++){
          const a=k/48*Math.PI*2,x=t.x+Math.sin(a)*dist,zz=t.z+Math.cos(a)*dist;
          if(blocked(zone,x,zz,.36))continue;// Behind a wall-hung panel (p===null) or with geometry across the line.
          const p=N.sightPoint({x,z:zz},t);if(p&&!lineBlocked(x,zz,p.x,p.z))continue;
          camera.x=x;camera.z=zz;camera.yaw=Math.atan2(t.x-x,t.z-zz);
          const out=N.begin('test');Object.assign(camera,saved);return {...out,dist,behindFace:!p,channel:!!N.status().channel};}
        Object.assign(camera,saved);return null;},found.item);
      assert(r,'no occluded spot found around the ad');
      assert.equal(r.ok,false);assert.equal(r.reason,'no-line-of-sight');assert.equal(r.channel,false);return r;
    });
    await step('pause-interrupts-without-cost',async()=>{
      const before=await read();
      const r=await page.evaluate(()=>window.__SOMA_NETRUN79__.begin('test'));assert.equal(r.ok,true);
      await page.waitForTimeout(500);
      await page.evaluate(()=>openModal('pause'));await page.waitForTimeout(300);
      const after=await read();
      assert.equal(after.status.channel,null);assert.equal(after.status.cooldown,0);
      assert(after.energy>=before.energy-0.01,'energy debited by an interrupted channel');
      assert.deepEqual(after.rep,before.rep);
      await page.evaluate(()=>closeModals());await page.waitForTimeout(300);
      return {message:after.status.message,energyBefore:before.energy,energyAfter:after.energy};
    });
    await step('hack-ad-changes-reputation-and-alert',async()=>{
      await page.evaluate(placeFacing,{target:found.item,distances:[4,6,8,3,10]});
      const before=await read();
      const r=await page.evaluate(()=>window.__SOMA_NETRUN79__.begin('test'));assert.equal(r.ok,true,JSON.stringify(r));
      await page.waitForTimeout(700);
      await page.screenshot({path:path.join(opts.output,'channel.png')});
      await page.waitForFunction(()=>!window.__SOMA_NETRUN79__.status().channel,null,{timeout:10000});
      await page.waitForTimeout(150);
      await page.screenshot({path:path.join(opts.output,'hacked.png')});
      const after=await read();
      assert.equal(after.snap.counts.completed,1,JSON.stringify(after.status));
      assert(after.status.cooldown>15&&after.status.cooldown<=20);
      assert(after.energy<=before.energy-10+2.4*3,'energy not debited');
      const plus=after.status.last.district==='port'?'port':'station';
      assert.equal(after.rep[plus],(before.rep[plus]||0)+1);
      assert.equal(after.rep.couronne,(before.rep.couronne||0)-1);
      assert(after.heat>before.heat,'local alert not raised');
      const again=await page.evaluate(()=>window.__SOMA_NETRUN79__.begin('test'));
      assert.equal(again.ok,false);assert.match(again.reason,/already-hacked|cooldown/);
      return {last:after.status.last,energy:[before.energy,after.energy],rep:{[plus]:after.rep[plus],couronne:after.rep.couronne},
        heat:[before.heat,after.heat],again,reputationOwner:after.status.last.reputation,billboards:after.snap.billboards};
    });
    await step('reputation-survives-real-serializer',async()=>{
      const o=await page.evaluate(()=>{const S=window.__SOMA_V37_SAVE__;S.flush();const text=S.exportText();
        let rep=null;const find=v=>{if(!v||typeof v!=='object')return;if(v.reputation&&typeof v.reputation==='object'&&'couronne' in v.reputation){rep=v.reputation;return;}for(const k of Object.keys(v))if(!rep)find(v[k]);};
        try{find(JSON.parse(text));}catch(e){return {error:String(e)};}
        return {status:S.getStatus(),exportedReputation:rep,live:{...state.reputation}};});
      assert.ok(o.exportedReputation,'reputation not found in the real export');
      assert.equal(o.exportedReputation.couronne,o.live.couronne);assert.equal(o.exportedReputation.couronne,-1);
      return o;
    });
    await step('f8-v42-camera-blind-silences-camera-reports',async()=>{
      await page.evaluate(()=>window.__SOMA__.enterZone('v42-helios-l0'));await page.waitForTimeout(800);
      const cam=await page.evaluate(()=>{const q=zone.robots.find(q=>q.v42Camera&&q.health>0);return q&&{id:q.id,x:q.x,z:q.z};});
      assert(cam,'no v42 camera in Hélios');
      const placed=await page.evaluate(placeFacing,{target:cam,distances:[4,6,3,8]});assert(placed,'no spot facing the camera');
      const before=await page.evaluate(()=>window.__SOMA_V42__.state().cyberdeck.energy);
      const started=await page.evaluate(()=>window.__SOMA_V42__.beginHack('blind'));
      assert.equal(started,true);
      await page.waitForFunction(()=>!window.__SOMA_V42__.isChanneling(),null,{timeout:10000});
      return page.evaluate(([id,before])=>{const q=zone.robots.find(r=>r.id===id),fx=window.__SOMA_V42__.state().hacks[zone.id]?.[id];
        // The camera now looks at the player (worst case): a blinded camera must still publish nothing.
        q.heading=Math.atan2(camera.x-q.x,camera.z-q.z);
        const report=window.__SOMA_CONTACT_SHARING72__.cameraContact(q,{x:camera.x,z:camera.z});
        const machine=window.__SOMA_NETRUN79__.snapshot().machines.find(m=>m.id===id);
        if(!(fx?.blind>0))throw new Error('camera not blinded');if(report!==false)throw new Error('blinded camera reported');
        return {blind:fx.blind,energy:[before,window.__SOMA_V42__.state().cyberdeck.energy],report,machine};},[cam.id,before]);
    });
    await step('no-runtime-errors',async()=>{
      assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.consoleErrors,[]);assert.deepEqual(report.httpErrors,[]);
      return {pageErrors:0,consoleErrors:0,httpErrors:0};
    });
    report.passed=true;
  }catch(error){report.failure=String(error.stack||error);process.exitCode=1;
    try{await page.screenshot({path:path.join(opts.output,'failure.png')});}catch{}
  }finally{
    await fs.writeFile(path.join(opts.output,'report.json'),JSON.stringify(report,null,2)+'\n');
    await browser.close();
    process.stdout.write(JSON.stringify({passed:report.passed,steps:report.steps.map(s=>s.name+':'+s.status),
      failure:report.failure&&report.failure.slice(0,1200)})+'\n');
  }
})();
