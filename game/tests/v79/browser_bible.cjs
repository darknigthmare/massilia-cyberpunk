#!/usr/bin/env node
'use strict';
// Browser check of the v0.79 bible: Codex Canon/Guide pages, accessibility options (applied and kept
// after a reload), reduced motion hiding the cyberspace veil, doubled attack cue, detection line, mission sheets.
// Usage: node tests/v79/browser_bible.cjs [--url URL] [--output DIR]
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-bible'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}

(async()=>{
  const report={schema:'soma/browser-bible/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL; not a human playthrough.',
      'Doubled attack cue: the native preparation warning is shown through its DOM node; no real sniper or netrunner charge is staged.',
      'Detection line: only the calm state is observed; the engaged/broken states are covered by unit tests.']};
  await fs.mkdir(opts.output,{recursive:true});
  const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR'});
  const page=await context.newPage();
  page.setDefaultTimeout(180000);
  page.on('dialog',d=>{report.dialogs=(report.dialogs||[]).concat(d.message());d.accept();});
  page.on('pageerror',e=>report.pageErrors.push(String(e.stack||e)));
  page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({status:r.status(),url:r.url()});});
  const shot=name=>page.screenshot({path:path.join(opts.output,name)});
  const step=async(name,fn)=>{process.stderr.write('[v79 bible] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  const start=async()=>{
    await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_BIBLE79__&&document.getElementById('v79-a11y'));
    await page.click('#continueGame');
    await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});
    await page.waitForTimeout(1500);
  };
  const a11y=()=>page.evaluate(()=>({options:window.__SOMA_BIBLE79__.options(),
    classes:['v79-text-scaled','v79-reduce-motion','v79-high-contrast','v79-attack-cues'].filter(c=>document.body.classList.contains(c)),
    select:document.querySelector('[data-v79-opt="uiTextScale"]').value,
    reduceMotionBox:document.getElementById('reduceMotion').checked,highContrastBox:document.getElementById('highContrast').checked}));
  try{
    await step('ready-and-start-in-real-marseille',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});
      await start();
      const s=await page.evaluate(()=>window.__SOMA_BIBLE79__.snapshot());
      assert.equal(s.newPersistenceDomain,false);// Other extensions (landmarks) may register further Codex pages after these two.
      assert.deepEqual(s.codexPages.slice(0,2),['canon','guide']);
      assert.deepEqual(s.options,{uiTextScale:1,highContrast:false,reduceMotion:false,attackCues:true});return s;
    });
    await step('codex-canon-tab-readable',async()=>{
      await page.evaluate(()=>openModal('pause'));
      await page.locator('#pause .v66-section-button',{hasText:'Ville & contacts'}).click();
      await page.click('#codex79Button');
      await page.click('#v79-codex nav button[data-page="canon"]');
      const o=await page.evaluate(()=>{const a=document.querySelector('#v79-codex article');
        const r=a.getBoundingClientRect(),p=getComputedStyle(a.querySelector('p'));
        return{heading:a.querySelector('h3').textContent,text:a.innerText,width:r.width,fontSize:p.fontSize,color:p.color,
          factions:document.querySelectorAll('#v79-codex nav button[data-district]').length,
          expected:8+window.__SOMA_CODEX79__.groups().reduce((n,g)=>n+g.factions.length,0),
          active:document.querySelector('#v79-codex nav button.active')?.dataset.page};});
      assert.equal(o.heading,'Canon de Néo-Massilia');assert.equal(o.factions,o.expected);assert.equal(o.active,'canon');
      for(const w of ['Station Zéro','Cellule NULL','Vénus','2197','Exécuteur','Cybermancie','Marseille réelle','simulée','Proposition'])
        assert(o.text.includes(w),'canon lacks '+w);
      assert(parseFloat(o.fontSize)>=14,'canon text too small');
      await shot('canon.png');
      await page.evaluate(()=>document.querySelector('#v79-codex article').scrollTop=600);await shot('canon-voies.png');
      const len=o.text.length;delete o.text;o.length=len;return o;
    });
    await step('codex-guide-tab',async()=>{
      await page.click('#v79-codex nav button[data-page="guide"]');
      const items=await page.$$eval('#v79-codex .v79-loop > li > b',n=>n.map(x=>x.textContent));
      assert.equal(items.length,7);assert.equal(items[0],'Choisir un contrat');assert.equal(items[6],'Revenir et livrer');
      await shot('guide.png');return {items};
    });
    await step('codex-cyberspace-and-megastructures',async()=>{
      const out={};
      for(const [id,sel,count] of [['cyberespace-programmes','#v79-codex .v79-cards li',28],['megastructures','#v79-codex .v79-megas li',16]]){
        await page.click(`#v79-codex nav button[data-page="${id}"]`);await page.waitForTimeout(1500);
        const o=await page.evaluate(sel=>({n:document.querySelectorAll(sel).length,imgs:[...document.querySelectorAll(sel+' img')].filter(i=>i.complete&&i.naturalWidth>0).length}),sel);
        assert.equal(o.n,count,id);assert.equal(o.imgs,count,id+' images');await shot(id+'.png');out[id]=o;
      }
      return out;
    });
    await step('codex-faction-still-ok-and-close-returns-to-pause',async()=>{
      await page.click('#v79-codex nav button[data-district="couronne"]');
      assert.equal(await page.textContent('#v79-codex article h3'),'SÔMA Concessions');
      await page.click('#v79-codex .close');
      const o=await page.evaluate(()=>({codexHidden:document.getElementById('v79-codex').hidden,
        pauseOpen:document.getElementById('pause').classList.contains('open')}));
      assert.deepEqual(o,{codexHidden:true,pauseOpen:true});return o;
    });
    await step('options-apply-from-options-panel',async()=>{
      await page.locator('#pause .v66-section-button',{hasText:'Options & accessibilité'}).click().catch(()=>{});
      await page.evaluate(()=>openModal('options'));
      await page.selectOption('[data-v79-opt="uiTextScale"]','1.3');
      await page.check('#reduceMotion');await page.check('#highContrast');
      const o=await a11y();
      assert.equal(o.options.uiTextScale,1.3);assert.equal(o.options.reduceMotion,true);assert.equal(o.options.highContrast,true);
      assert.deepEqual(o.classes.sort(),['v79-attack-cues','v79-high-contrast','v79-reduce-motion','v79-text-scaled']);
      o.panelZoom=await page.evaluate(()=>getComputedStyle(document.querySelector('#options .panel')).zoom);
      assert.equal(Number(o.panelZoom),1.3);
      await shot('options.png');return o;
    });
    await step('options-kept-after-reload',async()=>{
      await page.evaluate(()=>{closeModals();window.save?.();});
      await page.waitForTimeout(800);
      await page.reload({waitUntil:'domcontentloaded'});
      await start();
      const o=await a11y();
      assert.equal(o.options.uiTextScale,1.3);assert.equal(o.options.reduceMotion,true);assert.equal(o.options.highContrast,true);
      assert(o.classes.includes('v79-text-scaled')&&o.classes.includes('v79-reduce-motion'));
      assert.equal(o.select,'1.3');assert.equal(o.reduceMotionBox,true);return o;
    });
    await step('reduced-motion-cuts-cyberspace-veil',async()=>{
      const r=await page.evaluate(()=>window.__SOMA_CYBER79__.enterCyberspace());assert.equal(r.ok,true);
      await page.waitForFunction(()=>!window.__SOMA__.zone?.v52District&&!document.getElementById('v79-cyber-veil').hidden);
      await page.waitForTimeout(1200);
      const veil=()=>page.evaluate(()=>getComputedStyle(document.getElementById('v79-cyber-veil')).display);
      const reduced=await veil();assert.equal(reduced,'none');
      await shot('cyber-reduced.png');
      await page.evaluate(()=>window.__SOMA_BIBLE79__.setOption('reduceMotion',false));
      const normal=await veil();assert.notEqual(normal,'none');
      await shot('cyber-normal.png');
      await page.evaluate(()=>window.__SOMA_BIBLE79__.setOption('reduceMotion',true));
      assert.equal(await veil(),'none');return {reduced,normal};
    });
    await step('detection-line-in-tactical-hud',async()=>{
      await page.waitForFunction(()=>document.querySelector('#v70-hud [data-v79-detection]')?.textContent);
      const o=await page.evaluate(()=>{const n=document.querySelector('#v70-hud [data-v79-detection]');
        return{text:n.textContent,state:n.dataset.state,hudVisible:!document.getElementById('v70-hud').hidden};});
      assert.match(o.text,/^Détection · /);
      await shot('detection.png');return o;
    });
    await step('attack-cue-doubled',async()=>{
      const o=await page.evaluate(async()=>{
        let hud=document.getElementById('v72-netrunner-hud'),created=false;
        if(!hud){hud=document.createElement('aside');hud.id='v72-netrunner-hud';hud.hidden=true;document.body.appendChild(hud);created=true;}
        const old=hud.innerHTML;
        hud.innerHTML='<strong>TIR DE PRÉCISION EN PRÉPARATION · 40 %</strong><span>Tireur de précision</span><meter min="0" max="1" value=".4"></meter><small>Touchez le tireur ou coupez sa ligne de vue.</small>';
        // The native HUD re-renders every frame, so the fixture is read synchronously after a forced sync.
        hud.hidden=false;window.__SOMA_BIBLE79__.refresh();
        const edge=document.getElementById('v79-attack-edge');
        const on={edge:!!edge&&!edge.hidden&&getComputedStyle(edge).display!=='none',label:edge?.textContent,
          prefix:getComputedStyle(hud.querySelector('strong'),'::before').content,animation:getComputedStyle(edge).animationName};
        return {on,created,old};
      });
      assert.equal(o.on.edge,true);assert.match(o.on.label,/ATTAQUE EN PRÉPARATION/);assert.match(o.on.prefix,/⚠/);
      assert.equal(o.on.animation,'none','reduced motion keeps the cue static');
      const off=await page.evaluate(()=>{const hud=document.getElementById('v72-netrunner-hud');hud.hidden=false;
        window.__SOMA_BIBLE79__.setOption('attackCues',false);return window.__SOMA_BIBLE79__.refresh().attackEdgeVisible;});
      assert.equal(off,false);
      const after=await page.evaluate(({created,old})=>{const hud=document.getElementById('v72-netrunner-hud');
        if(created)hud.remove();else{hud.innerHTML=old;hud.hidden=true;}window.__SOMA_BIBLE79__.setOption('attackCues',true);
        return window.__SOMA_BIBLE79__.refresh().attackEdgeVisible;},o);
      assert.equal(after,false);
      return o.on;
    });
    await step('mission-sheet-in-acte-iii',async()=>{
      await page.evaluate(()=>openModal('v45Command'));
      await page.evaluate(()=>document.querySelector('#v45-command-body [data-v45-tab="operations"]')?.click());
      await page.waitForFunction(()=>document.querySelectorAll('#v45-command-body .v79-sheet').length>0);
      const o=await page.evaluate(()=>{const d=document.querySelector('#v45-command-body .v79-sheet');d.open=true;
        return{count:document.querySelectorAll('#v45-command-body .v79-sheet').length,
          cards:document.querySelectorAll('#v45-command-body article.v45-card').length,
          labels:[...d.querySelectorAll('dt')].map(x=>x.textContent),operation:d.dataset.operation};});
      assert.equal(o.count,o.cards);assert.equal(o.labels.length,9);
      await page.evaluate(()=>document.querySelector('#v45-command-body .v79-sheet').scrollIntoView());
      await shot('mission-sheet.png');
      const api=await page.evaluate(()=>{const r=window.__SOMA_BIBLE79__.missionSheet({situation:'x'});return{ok:r.ok,errors:r.errors.length};});
      assert.equal(api.ok,false);assert(api.errors>0);
      await page.evaluate(()=>closeModals());return {...o,api};
    });
    await step('reset-options',async()=>{
      await page.evaluate(()=>{const B=window.__SOMA_BIBLE79__;B.setOption('uiTextScale',1);B.setOption('reduceMotion',false);B.setOption('highContrast',false);});
      const o=await a11y();assert.deepEqual(o.classes,['v79-attack-cues']);return o;
    });
    await step('no-runtime-errors',async()=>{
      assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.consoleErrors,[]);assert.deepEqual(report.httpErrors,[]);
      return {pageErrors:0,consoleErrors:0,httpErrors:0};
    });
    report.passed=true;
  }catch(error){report.failure=String(error.stack||error);process.exitCode=1;
    try{await shot('failure.png');}catch{}
  }finally{
    await fs.writeFile(path.join(opts.output,'report.json'),JSON.stringify(report,null,2)+'\n');
    await browser.close();
    process.stdout.write(JSON.stringify({passed:report.passed,steps:report.steps.map(s=>s.name+':'+(s.status||'failed')),
      failure:report.failure})+'\n');
  }
})();
