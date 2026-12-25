#!/usr/bin/env node
'use strict';
// Browser check: new continuity -> origin choice -> state applied -> real save/reload keeps origin and reputation;
// adjust on SÔMA lowers NULL; a tier changes real v27 shop prices and refuses service when hostile.
// Usage: node tests/v79/browser_factions.cjs [--url URL] [--output DIR]
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8832/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-factions'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}
const core=()=>{const s=window.__SOMA__.state;return {origin:window.__SOMA_FACTIONS79__.origin(),flag:s.flags['origin.district']??null,
  debt:s.debt,couronne:s.reputation.couronne,station:s.reputation.station,real:!!window.__SOMA__.zone?.v52District,
  threads:[...(s.communications?.threads||[])]};};

(async()=>{
  const report={schema:'soma/browser-factions/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL; not a human playthrough.','Shop checks call the native v27 functions in a shop zone entered by enterZone, not by walking.']};
  await fs.mkdir(opts.output,{recursive:true});
  const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR'});
  const page=await context.newPage();
  page.setDefaultTimeout(180000);
  page.on('dialog',d=>{report.dialogs=(report.dialogs||[]).concat(d.message());d.accept();});
  page.on('pageerror',e=>report.pageErrors.push(String(e.stack||e)));
  page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({status:r.status(),url:r.url()});});
  const step=async(name,fn)=>{process.stderr.write('[v79 factions] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  const ready=()=>page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_FACTIONS79__&&
    document.getElementById('newGame')?.dataset.v79Origin&&document.getElementById('continueGame')?.dataset.v79Real);
  try{
    await step('new-continuity-offers-origin',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});await ready();
      await page.click('#newGame');
      await page.waitForFunction(()=>document.getElementById('origin79')?.classList.contains('open'),null,{timeout:180000});
      const o=await page.evaluate(()=>({cards:document.querySelectorAll('#origin79 [data-origin]').length,
        portraits:[...document.querySelectorAll('#origin79 .p')].filter(i=>i.complete&&i.naturalWidth>0).length,
        ...(()=>{const s=window.__SOMA__.state;return {flag:s.flags['origin.district']??null,real:!!window.__SOMA__.zone?.v52District};})()}));
      assert.equal(o.cards,9);assert.equal(o.flag,null);assert.equal(o.real,true);
      await page.screenshot({path:path.join(opts.output,'origin-choice.png')});return o;
    });
    await step('choose-couronne-applies-state',async()=>{
      const before=await page.evaluate(()=>({debt:window.__SOMA__.state.debt,couronne:window.__SOMA__.state.reputation.couronne}));
      // The toast lasts 4.2 s, less than a few software-rendered frames: check it in the page at the moment it is shown.
      await page.evaluate(()=>{window.__toast79=null;const look=()=>{const t=document.getElementById('v79-faction-toast');if(!t||t.hidden||window.__toast79||document.getElementById('origin79').classList.contains('open'))return;
        // The toast ignores the pointer; enable it only for this hit test so elementFromPoint can see it.
        t.style.pointerEvents='auto';const r=t.getBoundingClientRect(),top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
        t.style.pointerEvents='';window.__toast79=t.contains(top)?t.textContent:'covered:'+t.textContent+' by '+(top?.id||top?.className||top?.tagName);};
        new MutationObserver(look).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});});
      await page.click('#origin79 [data-origin="couronne"]');
      await page.waitForFunction(()=>!document.getElementById('origin79').classList.contains('open'));await page.waitForFunction(()=>window.__toast79,null,{timeout:30000}).catch(()=>{});
      const o=await page.evaluate(core),toast=await page.evaluate(()=>window.__toast79);
      assert.equal(o.origin,'couronne');assert.equal(o.debt,14);assert.equal(o.couronne,before.couronne+3);
      assert.equal(o.station,-2);assert(o.threads.includes('eva-giraud'));assert.doesNotMatch(toast||'',/^covered:/);assert.match(toast||'',/SÔMA Concessions.*Neutre → Favorable/);assert.match(toast||'',/Cellule NULL.*Neutre → Méfiant/);
      // Software WebGL frames are slower than the 4.2 s toast: re-show the already-built toast for the capture only.
      // Wait for its own hide timer first, otherwise it hides again during the slow capture.
      await page.waitForTimeout(4600);await page.evaluate(()=>{document.getElementById('v79-faction-toast').hidden=false;});
      await page.screenshot({path:path.join(opts.output,'origin-applied.png')});return {before,...o,toast};
    });
    await step('adjust-soma-lowers-null',async()=>{
      const r=await page.evaluate(()=>{const F=window.__SOMA_FACTIONS79__,b=F.standing('station').value;
        const res=F.adjust('couronne',2,'test');return {before:b,after:F.standing('station'),couronne:F.standing('couronne'),changes:res.changes};});
      assert.equal(r.after.value,r.before-1);assert.equal(r.couronne.tier,'allie');assert.equal(r.after.tier,'mefiant');return r;
    });
    await step('tier-changes-shop-price-and-hostile-refuses',async()=>{
      const r=await page.evaluate(()=>{
        const z=Object.values(window.__SOMA__.world.zones).find(z=>z.type==='v27-shop'&&V27_VENDORS[z.v27ShopId]?.district==='couronne');
        if(!z)return {zone:null};
        window.__SOMA__.enterZone(z.id);
        const s=window.__SOMA__.state,v=V27_VENDORS[z.v27ShopId],item=v.inventory.find(id=>!v27Owned(id)),keep=s.reputation.couronne,credits=s.credits;
        const price=rep=>{s.reputation.couronne=rep;return v27Price(1000);};
        const out={zone:z.id,vendor:v.name,item,ally:price(5),neutral:price(0),wary:price(-3)};
        s.reputation.couronne=-6;s.credits=0;out.hostile=v27Buy(item);
        v27OpenShop(v.id);v27RenderShop();out.line=document.querySelector('#shop27Body .v79-shop-standing')?.textContent||null;
        closeModals();s.reputation.couronne=keep;s.credits=credits;return out;});
      assert(r.zone,'no couronne v27 shop');
      assert(r.ally<r.neutral&&r.neutral<r.wary,JSON.stringify(r));
      assert.equal(r.hostile.ok,false);assert.match(r.hostile.reason,/refuse de vous servir/);
      assert.match(r.line||'',/Hostile · service refusé/);return r;
    });
    let saved;
    await step('real-save-flush',async()=>{
      const back=await page.evaluate(()=>window.__SOMA_CYBER79__.enterReal());
      await page.waitForFunction(()=>window.__SOMA__.zone?.v52District);
      saved=await page.evaluate(()=>{window.__SOMA_V34_SAVE__.flush();const s=window.__SOMA__.state;
        return {flag:s.flags['origin.district'],debt:s.debt,couronne:s.reputation.couronne,station:s.reputation.station,status:window.__SOMA_V34_SAVE__.getStatus()};});
      assert.equal(back.ok,true);assert.equal(saved.flag,'couronne');return saved;
    });
    await step('reload-continue-keeps-origin-and-reputation',async()=>{
      await page.reload({waitUntil:'domcontentloaded'});await ready();
      await page.click('#continueGame');
      await page.waitForFunction(()=>window.__SOMA__.zone&&!document.getElementById('boot')?.classList.contains('open'),null,{timeout:180000});
      await page.waitForTimeout(1500);
      const o=await page.evaluate(core),open=await page.evaluate(()=>!!document.getElementById('origin79')?.classList.contains('open'));
      assert.equal(o.origin,'couronne');assert.equal(o.debt,saved.debt);assert.equal(o.couronne,saved.couronne);
      assert.equal(o.station,saved.station);assert.equal(open,false);
      await page.screenshot({path:path.join(opts.output,'reloaded.png')});
      // After a save loads, parent economy layers re-wrap their functions: the tier effects must still apply.
      const shop=await page.evaluate(()=>{
        const z=Object.values(window.__SOMA__.world.zones).find(z=>z.type==='v27-shop'&&V27_VENDORS[z.v27ShopId]?.district==='couronne');
        window.__SOMA__.enterZone(z.id);
        const s=window.__SOMA__.state,v=V27_VENDORS[z.v27ShopId],keep=s.reputation.couronne;
        const price=rep=>{s.reputation.couronne=rep;return v27Price(1000);};
        const out={ally:price(5),neutral:price(0)};s.reputation.couronne=-6;out.hostile=v27Buy(v.inventory[0]);s.reputation.couronne=keep;return out;});
      assert(shop.ally<shop.neutral,JSON.stringify(shop));assert.equal(shop.hostile.ok,false);
      return {...o,shop};
    });
    await step('reload-with-save-new-continuity-offers-origin-again',async()=>{
      // Parent save layers reassign the start buttons after loading an existing save; the origin offer must survive.
      await page.reload({waitUntil:'domcontentloaded'});await ready();
      await page.waitForTimeout(1500);
      const wrapped=await page.evaluate(()=>({price:!!v27Price.v79Factions,require:!!v27RequireShop.v79Factions,render:!!v27RenderShop.v79Factions}));
      await page.click('#newGame');
      await page.waitForFunction(()=>document.getElementById('origin79')?.classList.contains('open'),null,{timeout:180000});
      const fresh=await page.evaluate(core);
      await page.click('#origin79 .v79-origin-unknown');
      await page.waitForFunction(()=>!document.getElementById('origin79').classList.contains('open'));
      const o=await page.evaluate(core);
      assert.deepEqual(wrapped,{price:true,require:true,render:true});
      assert.equal(fresh.flag,null);assert.equal(fresh.couronne,0);
      assert.equal(o.flag,'inconnue');assert.equal(o.origin,'inconnue');assert.equal(o.debt,28);assert.equal(o.station,0);
      return {wrapped,fresh,after:o};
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
