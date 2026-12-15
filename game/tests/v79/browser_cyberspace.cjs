#!/usr/bin/env node
'use strict';
// Browser check: boot leads into real Marseille; the historical city is a cyberspace dive and back.
// Usage: node tests/v79/browser_cyberspace.cjs [--url URL] [--output DIR] [--start continueGame|newGame|v54-explore]
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-cyberspace',start:'continueGame'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}
const view=()=>({zone:window.__SOMA__.zone?.id,real:!!window.__SOMA__.zone?.v52District,
  cell:window.__SOMA__.zone?.v52CellId||null,
  boot:(()=>{const b=document.getElementById('boot');return !!b&&getComputedStyle(b).display!=='none'&&!b.classList.contains('hidden');})(),
  badge:!document.getElementById('v79-cyber-badge').hidden,toggle:document.getElementById('cyber79Button')?.textContent});

(async()=>{
  const report={schema:'soma/browser-cyberspace/79/1',start:opts.start,steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL; not a human playthrough.']};
  await fs.mkdir(opts.output,{recursive:true});
  const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await (await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR'})).newPage();
  page.setDefaultTimeout(180000);
  // A fresh profile autosaves at load, so "Nouvelle continuité" asks its native confirmation: the player accepts it.
  page.on('dialog',d=>{report.dialogs=(report.dialogs||[]).concat(d.message());d.accept();});
  page.on('pageerror',e=>report.pageErrors.push(String(e.stack||e)));
  page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({status:r.status(),url:r.url()});});
  const step=async(name,fn)=>{process.stderr.write('[v79 cyber] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  try{
    await step('boot-offers-real-marseille-first',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_CYBER79__&&document.getElementById('cyber79Button'));
      const o=await page.evaluate(()=>{const b=document.getElementById('v54-explore');
        return{label:b.textContent,primary:b.classList.contains('v79-primary'),first:b.parentElement.querySelector('button')===b};});
      assert.equal(o.label,'Entrer dans Marseille');assert(o.primary&&o.first);
      await page.screenshot({path:path.join(opts.output,'boot.png')});return o;
    });
    await step('start-arrives-in-real-marseille',async()=>{
      await page.click('#'+opts.start);
      await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});
      await page.waitForTimeout(1500);
      const o=await page.evaluate(view);
      assert.equal(o.real,true);assert.equal(o.boot,false);assert.equal(o.badge,false);
      assert.equal(o.toggle,'Plonger dans le cyberespace');
      await page.screenshot({path:path.join(opts.output,'real.png')});return o;
    });
    await step('pause-dives-into-cyberspace',async()=>{
      await page.evaluate(()=>openModal('pause'));
      await page.locator('#pause .v66-section-button',{hasText:'Carte & exploration'}).click();
      await page.click('#cyber79Button');
      await page.waitForFunction(()=>!window.__SOMA__.zone?.v52District);
      await page.waitForTimeout(1200);
      const o=await page.evaluate(view);
      assert.equal(o.real,false);assert.equal(o.badge,true);assert.equal(o.toggle,'Revenir à Marseille réelle');
      await page.screenshot({path:path.join(opts.output,'cyberspace.png')});return o;
    });
    await step('return-to-real-marseille',async()=>{
      const before=await page.evaluate(()=>window.__SOMA_V52__.state().selected);
      const r=await page.evaluate(()=>window.__SOMA_CYBER79__.enterReal());
      assert.equal(r.ok,true);
      await page.waitForFunction(()=>window.__SOMA__.zone?.v52District);
      const o=await page.evaluate(view);assert.equal(o.real,true);assert.equal(o.badge,false);
      assert.equal(o.cell,before);return {...o,result:r};
    });
    await step('driving-refuses-transition',async()=>{
      const r=await page.evaluate(()=>{const s=window.__SOMA__.state,old=s.driving;s.driving='fixture';
        try{return window.__SOMA_CYBER79__.enterCyberspace();}finally{s.driving=old;}});
      assert.equal(r.ok,false);assert.match(r.reason,/véhicule/);
      assert.equal(await page.evaluate(()=>!!window.__SOMA__.zone?.v52District),true);return r;
    });
    await step('save-in-cyberspace-then-resume-in-real',async()=>{
      // With a save, the v37 layer reassigns #continueGame.onclick after load: the real-first start must survive it.
      await page.evaluate(()=>window.__SOMA_CYBER79__.enterCyberspace());
      await page.waitForFunction(()=>!window.__SOMA__.zone?.v52District);
      await page.waitForTimeout(4000);
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_CYBER79__);
      const loaded=await page.evaluate(()=>window.__SOMA__.zone?.id);
      assert.equal(await page.evaluate(()=>!!window.__SOMA__.zone?.v52District),false,'the save must hold a cyberspace zone');
      await page.click('#continueGame');
      await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});
      const o=await page.evaluate(view);assert.equal(o.real,true);assert.equal(o.boot,false);
      return {loaded,...o};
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
