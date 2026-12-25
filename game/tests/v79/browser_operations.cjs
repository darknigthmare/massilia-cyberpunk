#!/usr/bin/env node
'use strict';
// Browser check of the corporate operations O01–O24 (lot 05) in Marseille réelle:
// owners registered (24 native v20 contracts, Codex page, canon section, mission sheets);
// O01 played end to end on path A (enquête) with a real E interaction at the briefing point and a
// save/reload in the middle, then the single payment at Station Zéro after the extraction;
// O21 played with a forced complication (partial failure: consequences kept, half reward);
// a second fresh profile plays O01 on path B (médiation) across another save/reload and uses the
// persistent consequence (terrace rest point); v27 price hook and the Codex « Opérations » page.
// Usage: node tests/v79/browser_operations.cjs [--url URL] [--output DIR]   (SOMA_TEST_GC_MS=2000 optional)
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8838/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-operations'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}

(async()=>{
  const report={schema:'soma/browser-operations/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profiles; software WebGL (SwiftShader); cells entered through __SOMA_V54__.enter and camera placed by script; the first briefing is opened with the E key, later points through the runtime interact() helper on the real interactables of the current cell; dialogue choices clicked in the DOM; not a human playthrough.']};
  await fs.mkdir(opts.output,{recursive:true});
  // SOMA_TEST_GC_MS=2000 : force un ramasse-miettes périodique (conteneurs à mémoire limitée, rendu SwiftShader) ; désactivé par défaut.
  const gcMs=Number(process.env.SOMA_TEST_GC_MS)||0;
  const browser=await chromium.launch({headless:true,args:[...(gcMs?['--js-flags=--expose-gc']:[]),'--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  let ctx=null,page=null;
  const open=async()=>{
    if(ctx)await ctx.close();
    ctx=await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR'});
    if(gcMs)await ctx.addInitScript(ms=>setInterval(()=>globalThis.gc?.(),ms),gcMs);
    page=await ctx.newPage();page.setDefaultTimeout(180000);
    page.on('dialog',d=>{report.dialogs=(report.dialogs||[]).concat(d.message());d.accept();});
    page.on('pageerror',e=>report.pageErrors.push(String(e.stack||e)));
    page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
    page.on('response',r=>{if(r.status()>=400&&!/\/art\/illustrations\/operation-/.test(r.url()))report.httpErrors.push({status:r.status(),url:r.url()});});
  };
  const step=async(name,fn)=>{process.stderr.write('[v79 operations] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  const shot=name=>page.screenshot({path:path.join(opts.output,name+'.png')});
  const ready=async()=>{
    await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_OPERATIONS79__);
    await page.click('#continueGame');
    await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});
    await page.waitForTimeout(1200);
  };
  const enter=async cell=>{
    if(await page.evaluate(()=>window.__SOMA__.zone?.v52CellId)!==cell){
      await page.evaluate(()=>closeModals());
      assert(await page.evaluate(c=>window.__SOMA_V54__.enter(c),cell),'cell entry '+cell);
      await page.waitForFunction(c=>window.__SOMA__.zone?.v52CellId===c&&window.__SOMA__.zone.static,cell);
    }
    await page.waitForTimeout(900);
  };
  const dialogue=()=>page.evaluate(()=>({title:document.getElementById('dialogueTitle')?.textContent||'',
    text:[...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' | ').slice(0,1600),
    choices:[...document.querySelectorAll('#dialogueChoices button')].map(b=>b.textContent),
    card:document.getElementById('v79-ops-card')?.textContent||null}));
  const click=async text=>{await page.locator('#dialogueChoices button',{hasText:text}).first().click();await page.waitForTimeout(450);};
  const point=async id=>{await page.waitForFunction(id=>window.__SOMA_OPERATIONS79__.points().some(p=>p.id===id),id,{timeout:60000});
    assert(await page.evaluate(id=>window.__SOMA_OPERATIONS79__.interact(id),id),'point '+id);await page.waitForTimeout(450);return dialogue();};
  const status=id=>page.evaluate(id=>window.__SOMA_OPERATIONS79__.status(id),id);
  const live=()=>page.evaluate(()=>{const s=window.__SOMA__.state;return {credits:s.credits,debt:s.debt,tension:s.tension,memory:s.memory,
    receipts:(s.contractReceipts||[]).map(r=>r.id),corniche:s.reputation.corniche||0,port:s.reputation.port||0,rec:window.__SOMA_OPERATIONS79__.record()};});
  const saveReload=async()=>{
    const st=await page.evaluate(()=>{window.__SOMA_V37_SAVE__.flush();return window.__SOMA_V37_SAVE__.getStatus();});
    assert.equal(st.blocked,false);
    await page.reload({waitUntil:'domcontentloaded'});await ready();
  };
  // Path step k of O01 at the current cell: open the native point and validate.
  const validate=async(id,label)=>{const d=await point(id);assert(d.choices.some(c=>c.includes(label)),JSON.stringify(d));await click(label);return d;};
  try{
    await open();
    await step('boot-owners-registered',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});await ready();
      const o=await page.evaluate(()=>({snap:window.__SOMA_OPERATIONS79__.snapshot(),contracts:CONTRACTS.filter(c=>/^ops79-o\d\d$/.test(c.id)).length,
        desk:CONTRACTS.length,records:window.__SOMA_V52__.records().size}));
      assert.equal(o.snap.newPersistenceDomain,false);
      for(const k of ['contracts','desk','populate','journal','object','codex','canon'])assert.equal(o.snap.installed[k],true,k);
      assert.equal(o.snap.installed.sheets,24);assert.equal(o.contracts,24);assert.deepEqual(o.snap.errors,[]);
      return {installed:o.snap.installed,contracts:o.contracts,records:o.records,cell:o.snap.cell};
    });
    let before0;
    await step('O01-path-A-briefing-with-E-key',async()=>{
      before0=await live();
      await enter('V52-MC-W06-S05');
      const pt=await page.evaluate(()=>window.__SOMA_OPERATIONS79__.points().find(p=>p.id==='ops79-brief-O01'));
      assert(pt,'O01 briefing point in the Pharo / Catalans cell');
      const placed=await page.evaluate(t=>{const S=window.__SOMA__,z=S.zone,c=S.camera;
        for(const d of [1.4,1.8,2.2,1.1])for(let k=0;k<16;k++){const a=k/16*Math.PI*2,x=t.x+Math.sin(a)*d,y=t.z+Math.cos(a)*d;
          if(S.blockedIn(z.id,x,y,.36))continue;c.x=x;c.z=y;c.yaw=Math.atan2(t.x-x,t.z-y);c.pitch=-.2;return {x,y,d};}
        return null;},pt);
      assert(placed,'free spot near the briefing point');
      await page.waitForTimeout(900);await shot('o01-briefing-point');
      const prompt=await page.evaluate(()=>window.__SOMA__.nearest?.()?.label||null);
      await page.keyboard.press('e');
      await page.waitForFunction(()=>/propriétaires du soleil/.test(document.getElementById('dialogueTitle')?.textContent||''),null,{timeout:15000});
      await page.waitForTimeout(500);
      const d=await dialogue();await shot('o01-briefing');
      assert(d.choices.some(c=>/Préparer — Enquête/.test(c))&&d.choices.some(c=>/Préparer — Médiation/.test(c)),'two paths offered');
      assert.match(d.text,/pied de la tour/);assert.match(d.card||'',/O01/);
      await click('Préparer — Enquête');
      const st=await status('O01');assert.equal(st.contract.status,'active');assert.equal(st.record.path,'a');
      const tracked=await page.evaluate(()=>document.getElementById('trackedObjective')?.textContent||'');
      return {point:pt,prompt,choices:d.choices,tracked,status:st};
    });
    await step('O01-path-A-insertion-exploration-then-save-reload',async()=>{
      await enter('V52-MC-W06-S03');
      await validate('ops79-step-O01-0','Valider l’insertion');
      const d=await validate('ops79-step-O01-1','Valider l’exploration');
      const mid=await status('O01');assert.equal(mid.contract.step,2);
      await saveReload();
      const after=await status('O01');assert.deepEqual(after.contract,mid.contract);assert.equal(after.record.path,'a');
      return {exploration:d.text.slice(0,300),mid,after};
    });
    await step('O01-path-A-complication-choice-extraction-single-payment',async()=>{
      await enter('V52-MC-W06-S03');
      const c=await point('ops79-step-O01-2');await shot('o01-complication');
      assert.match(c.text,/Ascenseur fermé/);assert(c.choices.some(x=>/service autorisé/.test(x)));assert(c.choices.some(x=>/échec partiel/.test(x)));
      await click('service autorisé');
      await page.waitForFunction(()=>/CHOIX/.test([...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' ')));
      const ch=await dialogue();await shot('o01-choice');
      await click('Accord collectif');
      const st=await status('O01');assert.equal(st.contract.step,3);assert.equal(st.record.choice,'accord');assert.equal(st.record.comp,'clean');
      const early=await page.evaluate(()=>window.__SOMA_OPERATIONS79__.submit('O01'));assert.equal(early.ok,false,'no reward before extraction');
      await enter('V52-MC-14');
      await validate('ops79-step-O01-3','Valider l’extraction');
      await page.waitForFunction(()=>/BILAN/.test([...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' ')));
      const b=await dialogue();await shot('o01-bilan');const pre=await live();
      await click('Clore l’opération');
      await page.waitForTimeout(400);const closed=await dialogue();await shot('o01-closed');
      const after=await live();
      assert.equal(after.credits,pre.credits+220,'reward paid at the bilan only');assert(after.receipts.includes('contract-ops79-o01'));
      assert.equal(after.corniche,pre.corniche+3,'corniche +2 (success) +1 (accord)');
      assert.equal(after.rec.idx.corniche.confiance,62);assert.equal(after.rec.idx.corniche.tension,42);
      assert.deepEqual(after.rec.cons['acces-terrasses'],{op:'O01',variant:'success'});
      const again=await page.evaluate(()=>window.__SOMA_OPERATIONS79__.submit('O01'));assert.equal(again.ok,false);
      assert.equal((await live()).credits,after.credits);
      return {complication:c.choices,choice:ch.choices,bilan:b.text.slice(0,400),closed:closed.text.slice(0,500),credits:{start:before0.credits,beforeBilan:pre.credits,after:after.credits},corniche:[pre.corniche,after.corniche],idx:after.rec.idx,again};
    });
    await step('v27-price-hook-follows-sector-indices',async()=>{
      const o=await page.evaluate(()=>{const keep=window.v27ShopContext;const p0=v27Price(1000);
        window.v27ShopContext=()=>({district:'corniche'});const p1=v27Price(1000);window.v27ShopContext=()=>({district:'port'});const p2=v27Price(1000);
        window.v27ShopContext=keep;return {p0,corniche:p1,port:p2,factor:window.__SOMA_OPERATIONS79__.priceFor('corniche'),rep:window.__SOMA_FACTIONS79__.standing('corniche')};});
      assert(o.factor<1);assert(o.corniche<o.p0,JSON.stringify(o));
      return o;
    });
    await step('O21-forced-complication-partial-failure',async()=>{
      const b=await live();
      await enter('V52-MC-W03-S00');
      const d=await point('ops79-brief-O21');assert(d.choices.some(c=>/Préparer — Recueillir/.test(c)));
      await click('Préparer — Recueillir');
      await validate('ops79-step-O21-0','Valider l’insertion');
      await enter('V52-MC-42');
      await validate('ops79-step-O21-1','Valider l’exploration');
      const c=await point('ops79-step-O21-2');await click('échec partiel');
      await page.waitForFunction(()=>/CHOIX/.test([...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' ')));
      await click('Journal public');
      const mid=await status('O21');assert.equal(mid.record.partial,true);
      const early=await page.evaluate(()=>window.__SOMA_OPERATIONS79__.submit('O21'));assert.equal(early.ok,false);
      await enter('V52-MC-14');
      await validate('ops79-step-O21-3','Valider l’extraction');
      await page.waitForFunction(()=>/BILAN/.test([...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' ')));
      const bl=await dialogue();assert.match(bl.text,/échec partiel/);await page.evaluate(()=>{window.__SOMA__.state.memory=80;});const pre=await live();
      await click('Clore l’opération');await page.waitForTimeout(400);await shot('o21-partial-closed');
      const a=await live(),st=await status('O21');
      assert.equal(st.record.outcome,'partial');assert.equal(a.credits,pre.credits+95,'half reward');
      assert.equal(a.memory,pre.memory+4,'partial consequence kept: memory +4');
      assert.equal(a.rec.idx.port.tension,54);assert.equal(a.rec.idx.port.acces,56);
      assert.deepEqual(a.rec.cons.journal,{op:'O21',variant:'partial'});
      return {complication:c.choices,bilan:bl.text.slice(0,300),credits:{start:b.credits,beforeBilan:pre.credits,after:a.credits},memory:[pre.memory,a.memory],idx:a.rec.idx.port,status:st.status};
    });
    await step('codex-operations-page',async()=>{
      await page.evaluate(()=>{closeModals();openModal('pause');window.__SOMA_CODEX79__.open('operations');});await page.waitForTimeout(900);
      const t=await page.evaluate(()=>document.querySelector('#v79-codex article')?.textContent||'');
      await shot('codex-operations');
      assert.match(t,/Guerre économique/);assert.match(t,/O24 · Le pacte du Mistral/);assert.match(t,/close · réussite/);assert.match(t,/close · échec partiel/);
      await page.evaluate(()=>window.__SOMA_CODEX79__.open('canon'));await page.waitForTimeout(500);
      const canon=await page.evaluate(()=>document.querySelector('#v79-codex article')?.textContent||'');assert.match(canon,/Opérations corporatistes O01–O24/);
      await page.evaluate(()=>{window.__SOMA_CODEX79__.close();closeModals();});
      return {length:t.length,head:t.slice(0,300)};
    });
    await step('save-reload-keeps-closed-operations',async()=>{
      const b=await live();await saveReload();const a=await live();
      assert.deepEqual(a.rec,b.rec);assert.equal(a.credits,b.credits);
      const again=await page.evaluate(()=>[window.__SOMA_OPERATIONS79__.submit('O01'),window.__SOMA_OPERATIONS79__.submit('O21')]);
      assert(again.every(x=>x.ok===false));
      const old=await page.evaluate(()=>{const S=window.__SOMA__,snap=JSON.parse(JSON.stringify(S.snapshot()));delete snap.flags?.operations79;
        const n=S.normalize(snap);return window.__SOMA_OPERATIONS79__.normalize(n.flags?.operations79);});
      assert.deepEqual(old,await page.evaluate(()=>window.__SOMA_OPERATIONS79__.fresh()));
      return {rec:a.rec,again};
    });

    // Second fresh profile: O01 on path B (médiation), with a save/reload between insertion and exploration.
    await open();
    await step('O01-path-B-fresh-profile',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});await ready();
      const b=await live();assert.deepEqual(b.rec.ops,{});
      await enter('V52-MC-W06-S05');
      const d=await point('ops79-brief-O01');
      await click('Préparer — Médiation');
      assert.equal((await status('O01')).record.path,'b');
      await enter('V52-MC-W05-S06');
      await validate('ops79-step-O01-0','Valider l’insertion');await shot('o01b-insertion');
      await saveReload();
      const mid=await status('O01');assert.equal(mid.contract.step,1);assert.equal(mid.record.path,'b');
      await enter('V52-MC-W06-S05');
      const e=await validate('ops79-step-O01-1','Valider l’exploration');assert.match(e.text,/copies des résidents/);
      const c=await point('ops79-step-O01-2');await click('service autorisé');
      await page.waitForFunction(()=>/CHOIX/.test([...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' ')));
      await click('Audition publique');
      await enter('V52-MC-14');
      await validate('ops79-step-O01-3','Valider l’extraction');
      await page.waitForFunction(()=>/BILAN/.test([...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' ')));
      const pre=await live();await click('Clore l’opération');await page.waitForTimeout(400);
      const a=await live(),st=await status('O01');
      assert.equal(st.record.outcome,'success');assert.equal(st.record.choice,'audition');assert.equal(a.credits,pre.credits+220);
      assert.equal(a.rec.idx.corniche.acces,60);assert.equal(a.rec.idx.corniche.controle,44);
      return {brief:d.choices,complication:c.choices,credits:{start:b.credits,beforeBilan:pre.credits,after:a.credits},idx:a.rec.idx.corniche,status:st.status};
    });
    await step('O01-consequence-terrace-rest-point',async()=>{
      await enter('V52-MC-W06-S05');
      await page.evaluate(()=>{window.__SOMA__.state.tension=30;});
      const d=await point('ops79-svc-acces-terrasses');await shot('o01-terrace-service');
      const t0=await page.evaluate(()=>window.__SOMA__.state.tension);
      await click('Se reposer');
      const t1=await page.evaluate(()=>window.__SOMA__.state.tension);
      assert(Math.abs((t0-t1)-8)<.5,`rest −8 (native tension also drifts): ${t0}→${t1}`);
      const again=await page.evaluate(()=>window.__SOMA_OPERATIONS79__.useService('acces-terrasses'));assert.equal(again.ok,false,'once per game day');
      await saveReload();
      const keep=await page.evaluate(()=>window.__SOMA_OPERATIONS79__.record().services);
      assert.equal(typeof keep['acces-terrasses'],'number');
      return {dialogue:d.text.slice(0,300),tension:[t0,t1],again,services:keep};
    });
    const snap=await page.evaluate(()=>window.__SOMA_OPERATIONS79__.snapshot());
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
