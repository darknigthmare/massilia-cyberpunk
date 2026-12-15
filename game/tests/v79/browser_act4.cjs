#!/usr/bin/env node
'use strict';
// Browser check: Acte IV « Le bail du réel » unlocks from an Act III save, is accepted at the
// Station Zéro console, validates its first step by a physical channel at the node, and resumes
// after a page reload without losing progress or paying anything.
// Usage: node tests/v79/browser_act4.cjs [--url URL] [--output DIR] [--start real|cyber]
// --start cyber keeps the player in the conceptual city after « Reprendre » by refusing, for this
// click only, the real-cell entry (__SOMA_V54__.enter). It avoids loading real Marseille when the
// machine is short of memory; the act itself only uses conceptual zones.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8835/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-act4',start:'real'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}

(async()=>{
  const report={schema:'soma/browser-act4/79/1',start:opts.start,steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL; not a human playthrough.',
      'Act III completion is seeded in its own v45 owner before a reload; Act III itself is not replayed.',
      'The test places the camera next to each objective instead of walking there; the native proof still checks range, sight and the held channel.',
      'Steps 3 (combat/stealth/hack) and 4 (reputation-gated choice) are covered by Node tests on the real city owner, not in this browser run.']};
  await fs.mkdir(opts.output,{recursive:true});
  const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR'});
  let page;
  // A reload is a fresh page on the same profile (localStorage kept); the old page is closed first.
  const open=async()=>{
    if(page)await page.close();
    page=await context.newPage();page.setDefaultTimeout(180000);
    page.on('dialog',d=>{report.dialogs=(report.dialogs||[]).concat(d.message());d.accept();});
    page.on('pageerror',e=>report.pageErrors.push(String(e.stack||e)));
    page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
    page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({status:r.status(),url:r.url()});});
    await page.goto(opts.url,{waitUntil:'domcontentloaded'});
  };
  const step=async(name,fn)=>{process.stderr.write('[v79 act4] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  const boot=async()=>{
    await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_V45__&&window.__SOMA_ACT4_79__&&window.__SOMA_CYBER79__);
    if(opts.start==='cyber'){
      await page.evaluate(()=>{const real=window.__SOMA_V54__;window.__SOMA_V54__={...real,enter:async()=>false};
        window.__ACT4_TEST_RESTORE__=()=>{window.__SOMA_V54__=real;};});
      await page.click('#continueGame');
      await page.waitForFunction(()=>window.__SOMA__.zone&&!window.__SOMA__.zone.v52District&&(getComputedStyle(document.getElementById('boot')).display==='none'||document.getElementById('boot').classList.contains('hidden')));
      await page.waitForTimeout(500);await page.evaluate(()=>window.__ACT4_TEST_RESTORE__());
    }else{
      await page.click('#continueGame');
      // A fresh profile arrives in real Marseille; a save made in the cyberspace may resume there.
      await page.waitForFunction(()=>window.__SOMA__.zone&&(getComputedStyle(document.getElementById('boot')).display==='none'||document.getElementById('boot').classList.contains('hidden')),null,{timeout:180000});
      await page.waitForTimeout(3000);
    }
    const where=await page.evaluate(()=>({zone:window.__SOMA__.zone?.id,real:!!window.__SOMA__.zone?.v52District}));
    report.boots=(report.boots||[]).concat(where);
    await page.waitForTimeout(800);
  };
  const snap=()=>page.evaluate(()=>({act4:window.__SOMA_ACT4_79__.snapshot(),credits:window.__SOMA__.state.credits,zone:window.__SOMA__.zone?.id}));
  const dive=async zoneId=>{
    if(await page.evaluate(()=>!!window.__SOMA__.zone?.v52District)){
      await page.evaluate(()=>window.__SOMA_CYBER79__.enterCyberspace());
      await page.waitForFunction(()=>!window.__SOMA__.zone?.v52District);
    }
    const ok=await page.evaluate(id=>window.__SOMA__.zone.id===id||window.__SOMA__.enterZone(id),zoneId);
    assert(ok,'enter '+zoneId);await page.waitForFunction(id=>window.__SOMA__.zone?.id===id,zoneId);await page.waitForTimeout(600);
  };
  // Stand 1.2 m from an objective, facing it, then interact as E would.
  const reach=(type,filter)=>page.evaluate(([type,filter])=>{
    const z=window.__SOMA__.zone,o=z.interactables.find(o=>o.type===type&&(!filter||(o.operationId===filter.op&&o.step===filter.step)));
    if(!o)return null;const c=window.__SOMA__.camera;c.x=o.x+1.2;c.z=o.z;c.yaw=Math.PI/2;
    if(typeof closeModals==='function')closeModals();return {id:o.id,label:o.label,result:objectDialogue(o)};
  },[type,filter]);
  const channel=async(index,next)=>{
    const o=await reach('v45OperationNode',{op:'bail-du-reel',step:index});assert(o&&o.result,'node '+index);
    await page.waitForFunction(n=>window.__SOMA_ACT4_79__.snapshot().step>=n,next,{timeout:60000});
    return o;
  };
  try{
    await step('fresh-profile-keeps-act4-locked',async()=>{
      await open();await boot();
      const s=await snap();assert.equal(s.act4.status,'locked');
      const ops=await page.evaluate(()=>window.__SOMA_V45__.operations.map(o=>o.id));
      assert.equal(ops.at(-1),'bail-du-reel');assert.equal(ops.at(-2),'respiration-commune');return {...s,ops};
    });
    await step('act3-save-unlocks-act4-after-reload',async()=>{
      await page.evaluate(()=>{const V=window.__SOMA_V45__.state();
        for(const op of window.__SOMA_V45__.operations)if(op.id!=='bail-du-reel')Object.assign(V.operations[op.id],{status:'done',paid:true,step:op.steps.length});
        delete V.operations['bail-du-reel'];window.__SOMA_V45__.save();});
      await open();await boot();
      const s=await snap();assert.equal(s.act4.status,'available');assert.equal(s.act4.paid,false);return s;
    });
    let creditsAtAccept;
    await step('accept-at-station-zero-console',async()=>{
      await dive('station-exterior');
      const o=await reach('v45CommandConsole');assert(o&&o.result);
      const button=page.locator('button',{hasText:'Accepter · Le bail du réel'});await button.first().click();
      await page.waitForFunction(()=>window.__SOMA_ACT4_79__.snapshot().status==='active');
      const s=await snap();assert.equal(s.act4.step,0);creditsAtAccept=s.credits;
      await page.waitForFunction(()=>document.querySelector('#v45-tracker small')?.textContent==='ACTE IV · 0.79');
      await page.screenshot({path:path.join(opts.output,'accepted.png')});return s;
    });
    await step('step1-physical-channel-at-cadastre',async()=>{
      await dive('couronne-low');
      const far=await page.evaluate(()=>{const z=window.__SOMA__.zone,o=z.interactables.find(o=>o.operationId==='bail-du-reel'&&o.step===0),c=window.__SOMA__.camera;
        c.x=o.x+12;c.z=o.z;return objectDialogue(o);});
      const before=await snap();assert.equal(before.act4.step,0,'a distant interaction does not advance');
      const o=await channel(0,1);const s=await snap();assert.equal(s.act4.step,1);assert.equal(s.credits,creditsAtAccept,'no payment before hand-in');
      await page.screenshot({path:path.join(opts.output,'step1.png')});return {farResult:far,node:o.label,...s};
    });
    await step('reload-resumes-without-loss-or-payment',async()=>{
      await page.waitForTimeout(1500);
      const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('soma-massilia.city.v45')).operations['bail-du-reel']);
      assert.equal(stored.step,1);assert.equal(stored.status,'active');
      await open();await boot();
      const s=await snap();assert.equal(s.act4.status,'active');assert.equal(s.act4.step,1);assert.equal(s.act4.paid,false);
      return {stored,...s};
    });
    await step('step2-delivery-after-resume',async()=>{
      await dive('couronne-annex');await channel(1,2);
      const s=await snap();assert.equal(s.act4.step,2);assert.equal(s.act4.paid,false);
      const guards=await page.evaluate(()=>(window.__SOMA__.world.zones['couronne-interiorC'].robots||[]).length);
      await page.screenshot({path:path.join(opts.output,'step2.png')});return {...s,guardsBuiltBeforeVisit:guards};
    });
    await step('step3-guards-and-approach-dialogue',async()=>{
      await dive('couronne-interiorC');
      const guards=await page.evaluate(()=>window.__SOMA__.zone.robots.filter(q=>q.v45Owner==='operation-bail-du-reel-2').length);
      assert.equal(guards,4);
      const o=await reach('v45OperationNode',{op:'bail-du-reel',step:2});assert(o&&o.result);
      const labels=await page.locator('button').allTextContents();
      assert(labels.some(t=>/Approche discrète/.test(t)));assert(labels.some(t=>/Pirater le relais/.test(t)));
      await page.screenshot({path:path.join(opts.output,'step3-dialogue.png')});
      await page.evaluate(()=>closeModals());return {guards,options:labels.filter(t=>/Approche|Pirater|Neutraliser/.test(t))};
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
      failure:report.failure&&report.failure.slice(0,800)})+'\n');
  }
})();
