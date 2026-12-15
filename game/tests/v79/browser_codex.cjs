#!/usr/bin/env node
'use strict';
// Browser check of the v0.79 codex and illustrated loading screen on a fresh profile.
// Usage: node tests/v79/browser_codex.cjs [--url URL] [--chromium PATH] [--output DIR]
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html',
  chromium:'/opt/pw-browsers/chromium',output:'/tmp/massilia-v79-codex'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}

(async()=>{
  const report={schema:'soma/browser-codex/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['DOM-level check of the loading overlay: the travel to a real cell is not performed.',
      'Software WebGL; not a human playthrough.']};
  await fs.mkdir(opts.output,{recursive:true});
  const exe=(await fs.stat(opts.chromium).catch(()=>null))?.isDirectory()?undefined:opts.chromium;
  const browser=await chromium.launch({executablePath:exe,headless:true,
    args:['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await (await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR'})).newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror',e=>report.pageErrors.push(String(e.stack||e)));
  page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({status:r.status(),url:r.url()});});
  const step=async(name,fn)=>{process.stderr.write('[v79 codex] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  try{
    await step('edition-ready',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_CODEX79__&&
        document.getElementById('codex79Button'));
      const v=await page.evaluate(()=>({version:window.__SOMA__.version,title:document.title,
        snapshot:window.__SOMA_CODEX79__.snapshot()}));
      assert.equal(v.version,'0.79.0');assert.match(v.title,/0\.79/);
      assert.equal(v.snapshot.newPersistenceDomain,false);return v;
    });
    await step('codex-opens-from-pause',async()=>{
      await page.evaluate(()=>openModal('pause'));
      const section=await page.evaluate(()=>{const b=document.getElementById('codex79Button');
        const panel=b.closest('section');return panel?.querySelector('h3,h2,b')?.textContent||null;});
      await page.locator('#pause .v66-section-button',{hasText:'Ville & contacts'}).click();
      await page.click('#codex79Button');
      await page.waitForFunction(()=>{const imgs=[...document.querySelectorAll('#v79-codex img')];
        return !document.getElementById('v79-codex').hidden&&imgs.length>=10&&imgs.every(i=>i.complete);});
      const o=await page.evaluate(()=>({entries:document.querySelectorAll('#v79-codex nav button[data-district]').length,
        expected:8+window.__SOMA_CODEX79__.groups().reduce((n,g)=>n+g.factions.length,0),
        broken:[...document.querySelectorAll('#v79-codex img')].filter(i=>!i.naturalWidth).map(i=>i.src),
        heading:document.querySelector('#v79-codex article h3').textContent,
        rep:document.querySelector('#v79-codex .rep').textContent}));
      o.pauseSection=section;
      assert.equal(o.entries,o.expected);assert.deepEqual(o.broken,[]);
      await page.screenshot({path:path.join(opts.output,'codex.png')});return o;
    });
    await step('codex-faction-selection',async()=>{
      await page.click('#v79-codex nav button[data-district="couronne"]');
      const h=await page.textContent('#v79-codex article h3');assert.equal(h,'SÔMA Concessions');
      await page.waitForFunction(()=>[...document.querySelectorAll('#v79-codex article img')].every(i=>i.complete&&i.naturalWidth));
      await page.screenshot({path:path.join(opts.output,'codex-soma.png')});return {heading:h};
    });
    await step('close-button-returns-to-pause',async()=>{
      await page.click('#v79-codex .close');
      const o=await page.evaluate(()=>({codexHidden:document.getElementById('v79-codex').hidden,
        pauseOpen:document.getElementById('pause').classList.contains('open')}));
      assert.equal(o.codexHidden,true);assert.equal(o.pauseOpen,true);return o;
    });
    await step('native-escape-closes-pause-and-codex',async()=>{
      await page.evaluate(()=>window.__SOMA_CODEX79__.open());
      await page.keyboard.press('Escape');
      const o=await page.evaluate(()=>({codexHidden:document.getElementById('v79-codex').hidden,
        pauseOpen:document.getElementById('pause').classList.contains('open')}));
      assert.equal(o.pauseOpen,false);assert.equal(o.codexHidden,true);return o;
    });
    await step('loading-overlay-illustrated',async()=>{
      // The overlay lives in the exploration map, where the native travel() shows it.
      await page.evaluate(()=>{closeModals();openModal('exploration62');});
      const found=await page.evaluate(()=>!!document.getElementById('v62-loading'));
      assert(found,'Native loading overlay #v62-loading absent');
      await page.evaluate(()=>{const n=document.getElementById('v62-loading');
        n.querySelector('b').textContent='Préparation de l’accès · Test';n.hidden=false;});
      await page.waitForFunction(()=>document.getElementById('v62-loading').classList.contains('v79-illustrated'));
      const o=await page.evaluate(()=>{const n=document.getElementById('v62-loading');
        return{background:n.style.backgroundImage,tip:n.querySelector('.v79-tip')?.textContent,
          district:window.__SOMA__.zone?.district};});
      assert.match(o.background,/chargement-[a-z]+\.webp/);
      const visible=await page.evaluate(()=>{const r=document.getElementById('v62-loading').getBoundingClientRect();
        return r.width>600&&r.height>300&&getComputedStyle(document.getElementById('exploration62')).display!=='none';});
      assert(visible,'Loading overlay not visible on screen');o.visible=visible;assert.match(o.tip,/^Astuce · /);
      const url=o.background.match(/"(.+)"/)[1];
      const ok=await page.evaluate(async u=>(await fetch(u)).ok,url);assert(ok,'Loading image fetch failed');
      await page.waitForTimeout(500);
      await page.screenshot({path:path.join(opts.output,'loading.png')});
      await page.evaluate(()=>{document.getElementById('v62-loading').hidden=true;});
      await page.waitForFunction(()=>!document.getElementById('v62-loading').classList.contains('v79-illustrated'));
      return o;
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
      failure:report.failure})+'\n');
  }
})();
