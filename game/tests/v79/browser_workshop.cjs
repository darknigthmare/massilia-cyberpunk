#!/usr/bin/env node
'use strict';
// Browser check of the v79 workshop (bible atelier and bestiary): native installation before the v37
// load, bestiary entities met in their real cells (rat at the Canebière, Crabe de Darse at the
// Vieux-Port) through the native interaction, scanned, never hostile even when hit; components
// gathered by an announced dismantle; a recipe previewed, confirmed, cancelled (atomic refund) and
// crafted over real game time at the right installation (refused elsewhere); unique products never
// re-crafted; a save taken mid-craft reloaded without duplication; Codex pages Bestiaire and Atelier.
// Usage: node tests/v79/browser_workshop.cjs [--url URL] [--output DIR]   (SOMA_TEST_GC_MS=2000 optional)
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8871/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-workshop'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}

(async()=>{
  const report={schema:'soma/browser-workshop/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL (SwiftShader); cells/zones entered and camera placed by script; components seeded with native v29 items; not a human playthrough.']};
  await fs.mkdir(opts.output,{recursive:true});
  // SOMA_TEST_GC_MS=2000 : force un ramasse-miettes périodique (conteneurs à mémoire limitée, rendu SwiftShader) ; désactivé par défaut.
  const gcMs=Number(process.env.SOMA_TEST_GC_MS)||0;
  const browser=await chromium.launch({headless:true,args:[...(gcMs?['--js-flags=--expose-gc']:[]),'--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const ctx=await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR'});
  if(gcMs)await ctx.addInitScript(ms=>setInterval(()=>globalThis.gc?.(),ms),gcMs);
  const page=await ctx.newPage();
  page.setDefaultTimeout(180000);
  page.on('dialog',d=>{report.dialogs=(report.dialogs||[]).concat(d.message());d.accept();});
  page.on('pageerror',e=>report.pageErrors.push(String(e.stack||e)));
  page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({status:r.status(),url:r.url()});});
  const step=async(name,fn)=>{process.stderr.write('[v79 workshop] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  const shot=name=>page.screenshot({path:path.join(opts.output,name+'.png')});
  const A=(expr,arg)=>page.evaluate(expr,arg);
  const ready=async()=>{
    await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_WORKSHOP79__);
    await page.click('#continueGame');
    await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});
    await page.waitForTimeout(1200);
    await A(()=>window.__SOMA_ARSENAL79__?.forceEvent?.(null));
  };
  const cell=async id=>{
    await A(id=>{closeModals();return window.__SOMA_V54__.enter(id);},id);
    await page.waitForFunction(id=>window.__SOMA__.zone?.v52CellId===id,id,{timeout:180000});await page.waitForTimeout(1500);
  };
  const zoneTo=async id=>{
    const ok=await A(id=>{closeModals();if(window.__SOMA__.zone?.v52District)window.__SOMA_CYBER79__?.enterCyberspace();return enterZone(id)!==false;},id);
    assert(ok,'enter '+id);await page.waitForFunction(id=>window.__SOMA__.zone?.id===id,id);await page.waitForTimeout(800);
  };
  const dialogue=()=>A(()=>({title:document.getElementById('dialogueTitle')?.textContent||'',
    text:[...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' | ').slice(0,900),
    choices:[...document.querySelectorAll('#dialogueChoices button')].map(b=>b.textContent),card:document.getElementById('v79-workshop-card')?.textContent||null}));
  const click=async text=>{await page.locator('#dialogueChoices button',{hasText:text}).first().click();await page.waitForTimeout(400);};
  // Places the camera 1.6 m from a bestiary entity and returns the native nearest() label.
  const meet=id=>A(id=>{const W=window.__SOMA_WORKSHOP79__,q=W.beast(id),cam=window.__SOMA__.camera;if(!q)return null;
    q.targetX=q.x;q.targetZ=q.z;q.vx=0;q.vz=0;cam.x=q.x+1.2;cam.z=q.z+1;cam.yaw=Math.atan2(q.x-cam.x,q.z-cam.z);cam.pitch=-.2;
    const n=nearest();return {label:n?.label,kind:n?.kind,isBeast:n?.ref===q,hostile:!!q.hostile,kind2:q.kind,health:q.health,state:q.w79State};},id);
  try{
    await step('boot-native-installation',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});await ready();
      const o=await A(()=>{const W=window.__SOMA_WORKSHOP79__,s=W.snapshot();
        return {snap:s,items:W.COMPONENTS.every(c=>V29_ITEM_IDS.has(c.id)&&V29_ITEMS[c.id]),pages:window.__SOMA_CODEX79__.pages(),
          canon:window.__SOMA_BIBLE79__.canonSections(),pause:!!document.getElementById('workshop79Button')};});
      assert.equal(o.snap.newPersistenceDomain,false);assert.deepEqual(o.snap.errors,[]);
      for(const k of ['items','robot','interact','nearest','object','codex','canon'])assert.equal(o.snap.installed[k],true,k);
      assert.equal(o.items,true);assert(o.pages.includes('bestiaire')&&o.pages.includes('atelier'));assert(o.canon.includes('atelier-bestiaire'));assert(o.pause);
      return {installed:o.snap.installed,pages:o.pages.filter(p=>/bestiaire|atelier/.test(p))};
    });
    await step('fauna-rat-at-the-canebiere',async()=>{
      await cell('V52-MC-33');
      await page.waitForFunction(()=>window.__SOMA_WORKSHOP79__.beast('B17'));
      const m=await meet('B17');assert(m,'B17 spawned');assert.equal(m.isBeast,true,JSON.stringify(m));assert.match(m.label,/Rat de câble/);assert.equal(m.kind2,'rat');
      await A(()=>interact());await page.waitForTimeout(500);
      const d=await dialogue();await shot('bestiary-rat');assert.match(d.title,/Rat de câble/);assert(!d.choices.some(c=>/butin|Récupérer/.test(c)));
      await click('Observer');const seen=await A(()=>window.__SOMA_WORKSHOP79__.record().observed);assert(seen.includes('B17'));
      await A(()=>closeModals());return {meet:m,choices:d.choices,observed:seen};
    });
    await step('civil-machine-crabe-de-darse-vieux-port',async()=>{
      await cell('V52-MC-32');
      await page.waitForFunction(()=>window.__SOMA_WORKSHOP79__.beast('B07'));
      const m=await meet('B07');assert.equal(m.isBeast,true,JSON.stringify(m));assert.match(m.label,/Crabe de Darse/);assert.equal(m.hostile,false);assert.equal(m.kind2,'maintenance');
      await A(()=>{v27Player().cyberdeck.energy=60;interact();});await page.waitForTimeout(500);
      const d=await dialogue();await shot('bestiary-crabe-dialogue');assert.match(d.title,/Crabe de Darse/);assert.match(d.text,/jamais hostile par défaut/);
      await click('Scanner');
      const scanned=await A(()=>({observed:window.__SOMA_WORKSHOP79__.record().observed,energy:v27Player().cyberdeck.energy}));
      assert(scanned.observed.includes("B07"));assert(scanned.energy<=57,"4 cyberdeck energy spent (regeneration aside)");
      await page.waitForTimeout(300);await shot('bestiary-crabe-scanned');await A(()=>closeModals());
      // A hit never turns the civil machine hostile: it flees and calls for assistance.
      const hit=await A(()=>{const q=window.__SOMA_WORKSHOP79__.beast('B07');const h0=q.health;q.health=Math.max(1,h0-30);q.hostile=true;return {h0,h1:q.health,x:q.x,z:q.z};});
      await page.waitForTimeout(1600);
      const after=await A(()=>{const q=window.__SOMA_WORKSHOP79__.beast('B07'),cam=window.__SOMA__.camera;return {hostile:q.hostile,health:q.health,target:Math.hypot(q.targetX-cam.x,q.targetZ-cam.z),heat:window.__SOMA__.state.police?.heat??null};});
      assert.equal(after.hostile,false);assert(after.target>8,'flees away from the player');
      // Repair with one M component: one reward per machine and per game day.
      const rp=await A(()=>{const W=window.__SOMA_WORKSHOP79__,q=W.beast('B07');v29AddItem('w79-meca',2);const E0=W.counts().E;
        const a=W.repair(q);q.health=40;const b=W.repair(q);return {a,b,E:W.counts().E-E0,health:q.health};});
      assert.equal(rp.a.ok,true,JSON.stringify(rp));assert.equal(rp.a.reward,'M');assert.equal(rp.b.ok,true);assert.equal(rp.b.reward,null);assert.equal(rp.health,100);
      const robots=await A(()=>window.__SOMA_WORKSHOP79__.snapshot().beasts);
      assert(robots.every(b=>b.hostile===false),JSON.stringify(robots));
      return {meet:m,choices:d.choices,energyAfterScan:scanned.energy,hit,after,repair:rp,beasts:robots};
    });
    await step('gather-components-by-dismantling',async()=>{
      await A(()=>{v29AddItem('servo-portuaire',3);v29AddItem('alliage-phoceen',2);v29AddItem('carte-portuaire',1);openModal('pause');window.__SOMA_WORKSHOP79__.open();});
      await page.waitForTimeout(500);
      const m0=await A(()=>window.__SOMA_WORKSHOP79__.counts());
      await page.locator('#v79-workshop [data-ws-dismantle="alliage-phoceen"]').click();await page.waitForTimeout(300);
      const pv=await A(()=>document.querySelector('#v79-workshop .ws-preview')?.textContent||'');await shot('dismantle-preview');
      assert.match(pv,/2 × Pièce mécanique/);
      await page.locator('#v79-workshop [data-ws-dismantle-confirm]').click();await page.waitForTimeout(300);
      const o=await A(()=>{const W=window.__SOMA_WORKSHOP79__;const r=[W.dismantle('alliage-phoceen'),W.dismantle('servo-portuaire'),W.dismantle('servo-portuaire'),W.dismantle('servo-portuaire')];
        return {r,narrative:W.dismantlePreview('carte-portuaire'),counts:W.counts(),left:v29ItemQty('alliage-phoceen'),rec:W.record().dismantled};});
      assert.equal(o.counts.M,m0.M+2+2+3,JSON.stringify({m0,o}));assert.equal(o.left,0);assert.equal(o.narrative.ok,false);assert.match(o.narrative.reason,/narratif/);
      await A(()=>{window.__SOMA_WORKSHOP79__.close();closeModals();});
      return {before:m0,preview:pv.slice(0,200),...o};
    });
    await step('installation-required-then-preview-confirm-cancel',async()=>{
      const wrong=await A(()=>window.__SOMA_WORKSHOP79__.preview('R01'));
      assert.equal(wrong.ok,false);assert.match(wrong.reason,/Installation requise/);
      await zoneTo('v28-hideout-station');
      await A(()=>{v28State().consumables.armorPatch=0;openModal('pause');window.__SOMA_WORKSHOP79__.open();});await page.waitForTimeout(400);
      await page.locator('#v79-workshop [data-ws-preview="R01"]').click();await page.waitForTimeout(300);
      const pv=await A(()=>({text:document.querySelector('#v79-workshop .ws-preview')?.textContent||'',here:window.__SOMA_WORKSHOP79__.here()}));
      await shot('craft-preview-R01');assert.match(pv.text,/Patch de blindage/);assert(pv.here.includes('atelier'));
      const m0=await A(()=>window.__SOMA_WORKSHOP79__.counts().M);
      await page.locator('#v79-workshop [data-ws-confirm="R01"]').click();await page.waitForTimeout(300);
      const started=await A(()=>({job:window.__SOMA_WORKSHOP79__.record().job,M:window.__SOMA_WORKSHOP79__.counts().M}));
      assert.equal(started.job.recipe,'R01');assert.deepEqual(started.job.reserved,{M:2});assert.equal(started.M,m0-2);
      await shot('craft-running');
      await page.locator('#v79-workshop [data-ws-cancel]').click();await page.waitForTimeout(300);
      const cancelled=await A(()=>({job:window.__SOMA_WORKSHOP79__.record().job,M:window.__SOMA_WORKSHOP79__.counts().M,patch:v28State().consumables.armorPatch}));
      assert.equal(cancelled.job,null);assert.equal(cancelled.M,m0);assert.equal(cancelled.patch,0);
      return {wrong:wrong.reason,preview:pv.text.slice(0,260),started,cancelled};
    });
    await step('craft-over-real-game-time',async()=>{
      const r=await A(()=>window.__SOMA_WORKSHOP79__.start('R01'));assert.equal(r.ok,true,JSON.stringify(r));
      await A(()=>{window.__SOMA_WORKSHOP79__.close();closeModals();});
      const need=await A(()=>window.__SOMA_WORKSHOP79__.record().job.need);
      await page.waitForTimeout(3000);
      const mid=await A(()=>({job:window.__SOMA_WORKSHOP79__.record().job,hud:document.getElementById('v79-workshop-job')?.textContent||''}));
      await shot('craft-hud');assert(mid.job&&mid.job.done>0,'time advances in game');assert.match(mid.hud,/Kit réparation légère/);
      await page.waitForFunction(()=>!window.__SOMA_WORKSHOP79__.record().job,null,{timeout:(need+30)*1000});
      const done=await A(()=>({patch:v28State().consumables.armorPatch,crafted:window.__SOMA_WORKSHOP79__.record().crafted}));
      assert.equal(done.patch,1);assert.equal(done.crafted.R01,1);
      return {need,mid:{done:mid.job.done,hud:mid.hud},done};
    });
    await step('unique-products-never-duplicated',async()=>{
      const o=await A(()=>{const p=v27Player();if(!p.inventory.mods.includes('mod-core-cooling'))p.inventory.mods.push('mod-core-cooling');
        return {mod:window.__SOMA_WORKSHOP79__.preview('R23'),garage:window.__SOMA_WORKSHOP79__.preview('R24')};});
      assert.equal(o.mod.ok,false);assert.match(o.mod.reason,/unique/);assert.equal(o.garage.ok,false);assert.match(o.garage.reason,/Garage/);
      return {mod:o.mod.reason,garage:o.garage.reason};
    });
    await step('save-mid-craft-reload-no-duplication',async()=>{
      const before=await A(()=>{const W=window.__SOMA_WORKSHOP79__,M0=W.counts().M,r=W.start('R01');window.__SOMA_V37_SAVE__.flush();
        return {M0,r,job:W.record().job,M:W.counts().M,patch:v28State().consumables.armorPatch,status:window.__SOMA_V37_SAVE__.getStatus()};});
      assert.equal(before.r.ok,true,JSON.stringify(before.r));assert.equal(before.M,before.M0-2);assert.equal(before.status.blocked,false);
      await page.reload({waitUntil:'domcontentloaded'});await ready();await page.waitForTimeout(800);
      const after=await A(()=>{const W=window.__SOMA_WORKSHOP79__;return {job:W.record().job,M:W.counts().M,patch:v28State().consumables.armorPatch,
        observed:W.record().observed,status:window.__SOMA_V37_SAVE__.getStatus()};});
      assert.equal(after.status.blocked,false,JSON.stringify(after.status));assert.notEqual(after.status.loadSource,'new');
      assert.equal(after.job,null,'job away from its installation is cancelled');assert.equal(after.M,before.M0,'reserved components refunded exactly once');
      assert.equal(after.patch,before.patch,'no product without completion');assert(after.observed.includes('B07')&&after.observed.includes('B17'));
      const again=await A(()=>{window.__SOMA_V37_SAVE__.flush();return window.__SOMA_WORKSHOP79__.counts().M;});
      await page.reload({waitUntil:'domcontentloaded'});await ready();
      const third=await A(()=>window.__SOMA_WORKSHOP79__.counts().M);assert.equal(third,again,'second reload: no further refund');
      const old=await A(()=>{const S=window.__SOMA__,snap=JSON.parse(JSON.stringify(S.snapshot()));delete snap.flags?.workshop79;
        const n=S.normalize(snap);return {rec:window.__SOMA_WORKSHOP79__.normalize(n.flags?.workshop79),fresh:window.__SOMA_WORKSHOP79__.fresh()};});
      assert.deepEqual(old.rec,old.fresh);
      return {before:{M0:before.M0,M:before.M,job:before.job},after:{M:after.M,job:after.job,patch:after.patch,source:after.status.loadSource},third};
    });
    await step('codex-bestiaire-and-atelier',async()=>{
      await A(()=>{openModal('pause');window.__SOMA_CODEX79__.open('bestiaire');});await page.waitForTimeout(800);
      const best=await A(()=>document.querySelector('#v79-codex article')?.textContent||'');await shot('codex-bestiaire');
      await A(()=>window.__SOMA_CODEX79__.open('atelier'));await page.waitForTimeout(700);
      const at=await A(()=>document.querySelector('#v79-codex article')?.textContent||'');await shot('codex-atelier');
      assert.match(best,/Crabe de Darse/);assert.match(best,/observé/);/* depuis le lot 19, chaque espèce se rencontre quelque part */assert.equal((best.match(/Rencontre en jeu/g)||[]).length,20);assert.doesNotMatch(best,/Fiche seule/);assert.match(at,/R24/);assert.match(at,/Harnais de récupération/);
      await A(()=>{window.__SOMA_CODEX79__.close();closeModals();});
      return {bestiaire:best.slice(0,300),atelier:at.slice(0,300)};
    });
    const snap=await A(()=>window.__SOMA_WORKSHOP79__.snapshot());
    assert.deepEqual(snap.errors,[]);report.snapshot=snap;
    assert.deepEqual(report.pageErrors,[]);
    report.passed=true;
  }catch(e){
    report.error=String(e.stack||e);try{await shot('failure');}catch{}
  }finally{
    await fs.writeFile(path.join(opts.output,'report.json'),JSON.stringify(report,null,2));
    await browser.close();
  }
  console.log(JSON.stringify({passed:report.passed,error:report.error||null,output:opts.output}));
  process.exitCode=report.passed?0:1;
})();
