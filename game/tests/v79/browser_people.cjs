#!/usr/bin/env node
'use strict';
// Browser check of the bible characters and NPC roles (people79): owners registered, named actors
// in real cells met with the E key (native nearest/interact), limit refusal, one personal mission
// completed through two different approaches in two separate continuities (exchange in A, direct
// with the physical proof point in B), companion proposal accepted (Lina) and declined (Samir),
// real service effects (heal, travel through the v54 cell entry), threat -> the character leaves,
// NPC roles in the native crowd and their reactions, Codex pages, then a real reload with the
// native saver and persistence of the record.
// Usage: node tests/v79/browser_people.cjs [--url URL] [--output DIR]
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8871/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-people'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}

(async()=>{
  const report={schema:'soma/browser-people/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profiles; software WebGL (SwiftShader); camera placed by script next to the actor, then the real E key; dialogue choices clicked in the DOM; not a human playthrough.']};
  await fs.mkdir(opts.output,{recursive:true});
  // SOMA_TEST_GC_MS=2000 : force un ramasse-miettes périodique (conteneurs à mémoire limitée, rendu SwiftShader) ; désactivé par défaut.
  const gcMs=Number(process.env.SOMA_TEST_GC_MS)||0;
  const browser=await chromium.launch({headless:true,args:[...(gcMs?['--js-flags=--expose-gc']:[]),'--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const step=async(name,fn)=>{process.stderr.write('[v79 people] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  async function open(label){
    const ctx=await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR'});
    if(gcMs)await ctx.addInitScript(ms=>setInterval(()=>globalThis.gc?.(),ms),gcMs);
    const page=await ctx.newPage();page.setDefaultTimeout(180000);
    page.on('dialog',d=>d.accept());
    page.on('pageerror',e=>report.pageErrors.push(label+': '+String(e.stack||e)));
    page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(label+': '+m.text());});
    page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({status:r.status(),url:r.url()});});
    const h={ctx,page};
    h.shot=name=>page.screenshot({path:path.join(opts.output,name+'.png')});
    h.ready=async()=>{await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_PEOPLE79__);
      await page.click('#continueGame');await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});await page.waitForTimeout(1200);};
    h.enter=async cell=>{
      if(await page.evaluate(()=>window.__SOMA__.zone?.v52CellId)!==cell){
        await page.evaluate(()=>{try{closeModals();}catch{}});
        assert(await page.evaluate(c=>window.__SOMA_V54__.enter(c),cell),'cell entry '+cell);}
      await page.waitForFunction(c=>window.__SOMA__.zone?.v52CellId===c&&window.__SOMA__.zone.static,cell);await page.waitForTimeout(900);};
    h.dialogue=()=>page.evaluate(()=>({title:document.getElementById('dialogueTitle')?.textContent||'',
      text:[...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' | ').slice(0,1500),
      choices:[...document.querySelectorAll('#dialogueChoices button')].map(b=>b.textContent),card:document.getElementById('v79-people-card')?.textContent||null}));
    h.click=async text=>{await page.locator('#dialogueChoices button',{hasText:text}).first().click();await page.waitForTimeout(400);};
    h.title=async re=>{await page.waitForFunction(s=>new RegExp(s).test(document.getElementById('dialogueTitle')?.textContent||''),re.source);await page.waitForTimeout(350);};
    h.rec=()=>page.evaluate(()=>window.__SOMA_PEOPLE79__.record());
    // Face a named actor (or a point) from ~1.4 m on a free spot, then press the real E key.
    // Both skip points over the sea: a player put there starts to swim until they climb out.
    // Wide view of the actor from ~4 m (capture), before walking up to it.
    h.view=async(id,name)=>{await page.waitForFunction(id=>window.__SOMA__.zone.actors.some(a=>a.id==='people79-'+id),id);
      await page.evaluate(id=>{const S=window.__SOMA__,z=S.zone,t=z.actors.find(a=>a.id==='people79-'+id);
        for(const d of [4,3.2,5,2.6])for(let k=0;k<16;k++){const a=k/16*Math.PI*2,x=t.x+Math.sin(a)*d,y=t.z+Math.cos(a)*d;if(S.blockedIn(z.id,x,y,.36)||window.__SOMA_TERRAIN56__?.ground?.(z,x,y)<.3)continue;
          S.camera.x=x;S.camera.z=y;S.camera.yaw=Math.atan2(t.x-x,t.z-y);S.camera.pitch=-.08;return;}},id);
      await page.waitForTimeout(2500);await h.shot(name);};
    h.faceAndPress=async(id,expect)=>{
      await page.waitForFunction(id=>window.__SOMA__.zone.actors.some(a=>a.id===id||a.id===('people79-'+id)||a.id===('people79-proof-'+id))||window.__SOMA__.zone.interactables.some(o=>o.id===id),id);
      // Cells finish building progressively (the runtime moves a person whose spot gets closed): retry.
      const handle=await page.waitForFunction(id=>{const S=window.__SOMA__,z=S.zone,t=z.actors.find(a=>a.id===id||a.id==='people79-'+id)||z.interactables.find(o=>o.id===id);
        if(!t)return false;
        for(const d of [1.3,1.8,2.4])for(let k=0;k<16;k++){const a=k/16*Math.PI*2,x=t.x+Math.sin(a)*d,y=t.z+Math.cos(a)*d;if(S.blockedIn(z.id,x,y,.36)||window.__SOMA_TERRAIN56__?.ground?.(z,x,y)<.3)continue;
          S.camera.x=x;S.camera.z=y;S.camera.yaw=Math.atan2(t.x-x,t.z-y);S.camera.pitch=0;
          const n=S.nearest?.();if(n&&(n.ref===t))return {label:n.label,d,x,y};}
        return false;},id,{timeout:45000,polling:1000});
      const o=await handle.jsonValue();
      assert.match(o.label||'',expect,'prompt for '+id+': '+o.label);
      await page.keyboard.press('e');return o;};
    h.close=()=>ctx.close();
    return h;
  }
  try{
    // ===================== continuity A =====================
    const A=await open('A');const pa=A.page;
    await step('A-boot-owners',async()=>{
      await pa.goto(opts.url,{waitUntil:'domcontentloaded'});await A.ready();
      await pa.waitForFunction(()=>window.__SOMA_PEOPLE79__.snapshot().installed.codex);
      const o=await pa.evaluate(()=>window.__SOMA_PEOPLE79__.snapshot());
      assert.equal(o.newPersistenceDomain,false);for(const k of ['npc','object','codex','canon'])assert.equal(o.installed[k],true,k);
      assert.equal(o.companionsUntouched,true);assert.deepEqual(o.errors,[]);
      await pa.evaluate(()=>{const s=window.__SOMA__.state;s.credits=600;s.health=40;});
      return {installed:o.installed,cell:o.cell};
    });
    await step('A-meet-karim-and-limit-refusal',async()=>{
      await A.enter('V52-MC-14');await A.view('P10','A-vue-karim');
      const near=await A.faceAndPress('P10',/Parler — Karim Veyre/);
      await A.title(/Karim Veyre/);const d=await A.dialogue();await A.shot('A-rencontre-karim');
      assert.match(d.text,/Je travaille ici\. Si tu veux m’aider, il faut soigner sans licence/);assert.match(d.card||'',/Karim Veyre.*39 ans/);
      await A.click('Proposer mon aide');await A.title(/Soigner sans licence/);const m=await A.dialogue();await A.shot('A-mission-karim');
      for(const k of ['Aide directe','Échange de service','Médiation','Obliger un patient endetté'])assert(m.choices.some(c=>c.includes(k)),k);
      assert(m.choices.some(c=>/Médiation.*indisponible/.test(c)),'mediation shows its prerequisite');
      await A.click('Obliger un patient endetté');await A.title(/Karim Veyre/);const l=await A.dialogue();await A.shot('A-limite-karim');
      assert.match(l.text,/refuse la coercition\. Ce choix est refusé/);
      const r=(await A.rec()).chars.P10;assert.equal(r.stage,'met');assert.equal(r.limits,1);assert.equal(r.trust,-10);
      return {near,limit:l.text.slice(0,200),record:r};
    });
    await step('A-karim-exchange-success-service-no-proposal',async()=>{
      await A.click('Retour à la mission');await A.title(/Soigner sans licence/);
      const before=await pa.evaluate(()=>window.__SOMA__.state.credits);
      await A.click('Échange de service');await A.title(/Soigner sans licence/);const s=await A.dialogue();await A.shot('A-reussite-karim-echange');
      assert.match(s.text,/Service débloqué : Soins/);assert.match(s.text,/échange équitable/);
      assert(!s.choices.some(c=>/Écouter/.test(c)),'trust too low after the limit: no proposal');
      const after=await pa.evaluate(()=>window.__SOMA__.state.credits);assert.equal(before-after,70);
      const max=await pa.evaluate(()=>v27Stats().maxHealth);
      await A.click('Service — Soins');await pa.waitForTimeout(500);
      const hp=await pa.evaluate(()=>window.__SOMA__.state.health);assert.equal(hp,max);
      const r=(await A.rec()).chars.P10;assert.equal(r.stage,'success');assert.equal(r.approach,'exchange');assert.equal(r.debt,0);
      return {paid:before-after,health:hp,record:r};
    });
    await step('A-karim-threatened-leaves',async()=>{
      await A.faceAndPress('P10',/Karim Veyre/);await A.title(/Karim Veyre/);
      await A.click('Menacer');await A.title(/Karim Veyre/);await A.shot('A-menace-karim');
      await pa.evaluate(()=>closeModals());
      await pa.waitForFunction(()=>!window.__SOMA__.zone.actors.some(a=>a.id==='people79-P10'),null,{timeout:20000});
      const r=(await A.rec()).chars.P10;assert.equal(r.fear,40);assert(r.left!=null);
      return {fear:r.fear,trust:r.trust,left:r.left};
    });
    await step('A-samir-exchange-proposal-declined',async()=>{
      await A.enter('V52-MC-E06-N02');
      await A.faceAndPress('P06',/Samir Estève/);await A.title(/Samir Estève/);await A.shot('A-rencontre-samir');
      await A.click('Proposer mon aide');await A.title(/Le réseau public/);
      await A.click('Échange de service');await A.title(/Le réseau public/);
      await A.click('Écouter');await A.title(/Samir Estève/);const p=await A.dialogue();await A.shot('A-proposition-samir');
      assert.match(p.text,/C’est mon choix, pas une dette/);
      await A.click('Décliner');await pa.waitForTimeout(400);
      const r=(await A.rec()).chars.P06;assert.equal(r.companion,'declined');
      await A.faceAndPress('P06',/Samir Estève/);await A.title(/Samir Estève/);const again=await A.dialogue();
      assert(!again.choices.some(c=>/Accepter/.test(c)),'declined proposal not repeated');
      await pa.evaluate(()=>closeModals());
      return {record:r,after:again.choices};
    });
    await step('A-lina-exchange-proposal-accepted-and-travel',async()=>{
      await A.enter('V52-MC-W05-S00');
      // The centre of this cell is open sea: the player must arrive on dry ground, not swimming.
      assert.equal(await pa.evaluate(()=>window.__SOMA_OUTDOOR79__.mode()),null);
      assert(await pa.evaluate(()=>{const S=window.__SOMA__;return window.__SOMA_TERRAIN56__.ground(S.zone,S.camera.x,S.camera.z)>.3;}),'arrival on dry ground');
      await A.view('P03','A-vue-lina');
      await A.faceAndPress('P03',/Lina Azur/);await A.title(/Lina Azur/);
      await A.click('Proposer mon aide');await A.title(/Rétablir les traversées/);
      await A.click('Échange de service');await A.title(/Rétablir les traversées/);
      await A.click('Écouter');await A.title(/Lina Azur/);await A.click('Accepter');await pa.waitForTimeout(400);
      const r=(await A.rec()).chars.P03;assert.equal(r.companion,'ally');
      await A.faceAndPress('P03',/Lina Azur/);await A.title(/Lina Azur/);const d=await A.dialogue();await A.shot('A-allie-lina');
      await A.click('Service — Traversée');await A.title(/Traversée/);const t=await A.dialogue();
      assert(t.choices.some(c=>/Samir Estève/.test(c)),'met characters as destinations');
      const credits=await pa.evaluate(()=>window.__SOMA__.state.credits);
      await A.click('Samir Estève');
      await pa.waitForFunction(()=>window.__SOMA__.zone?.v52CellId==='V52-MC-E06-N02'&&window.__SOMA__.zone.static,null,{timeout:120000});
      await pa.waitForTimeout(800);
      assert.equal(await pa.evaluate(()=>window.__SOMA__.state.credits),credits,'ally travel is free');
      return {record:r,choices:d.choices,destinations:t.choices};
    });
    await step('A-npc-roles-and-reactions',async()=>{
      await A.enter('V52-MC-W05-S00');
      await pa.waitForFunction(()=>window.__SOMA_PEOPLE79__.actors().filter(a=>a.role).length>=2);
      const roles=await pa.evaluate(()=>window.__SOMA_PEOPLE79__.actors().filter(a=>a.role));
      assert(roles.some(a=>a.label==='Pilote')&&roles.some(a=>a.label==='Sauveteur'));
      const pil=roles.find(a=>a.label==='Pilote');
      await A.faceAndPress(pil.id,/Pilote/);await A.title(/Pilote/);const d=await A.dialogue();await A.shot('A-pnj-pilote');
      assert.match(d.text,/Réaction dominante : évacuation/);
      await pa.evaluate(()=>closeModals());
      const near=await pa.evaluate(()=>{const a=window.__SOMA_PEOPLE79__.actors().filter(x=>x.role);const c=a.reduce((s,x)=>({x:s.x+x.x/a.length,z:s.z+x.z/a.length}),{x:0,z:0});
        return window.__SOMA_PEOPLE79__.simulateThreat(c.x,c.z)&&c;});
      await pa.waitForTimeout(800);
      const after=await pa.evaluate(()=>window.__SOMA_PEOPLE79__.actors().filter(a=>a.role).map(a=>({label:a.label,state:a.state,panic:a.panic,anchored:a.anchored})));
      assert(after.find(a=>a.label==='Pilote').state==='fuite'&&after.find(a=>a.label==='Pilote').panic>0,'flee = native panic');
      assert(after.find(a=>a.label==='Sauveteur').state==='sur place'&&after.find(a=>a.label==='Sauveteur').anchored,'hold');
      return {roles:roles.map(a=>a.label),after,near};
    });
    await step('A-codex-pages',async()=>{
      await pa.evaluate(()=>{window.__SOMA_CODEX79__.open('personnages');});await pa.waitForTimeout(1500);await A.shot('A-codex-personnages');
      const html=await pa.evaluate(()=>document.getElementById('v79-codex')?.innerText||'');
      assert.match(html,/Karim Veyre/);assert.match(html,/allié/);assert.match(html,/Nara Velvet, Idris Senn, Salomé Craie/);
      await pa.evaluate(()=>{window.__SOMA_CODEX79__.open('pnj');});await pa.waitForTimeout(800);await A.shot('A-codex-pnj');
      const pnj=await pa.evaluate(()=>document.getElementById('v79-codex')?.innerText||'');assert.match(pnj,/Contrôleur tram/);assert.match(pnj,/Pilote ✓/);
      const imgs=await pa.evaluate(()=>[...document.querySelectorAll('#v79-codex img')].length);
      await pa.evaluate(()=>window.__SOMA_CODEX79__.close());
      return {portraits:imgs};
    });
    await step('A-reload-persistence',async()=>{
      const before=await A.rec();
      await pa.evaluate(()=>save());
      await pa.reload({waitUntil:'domcontentloaded'});await A.ready();
      const after=await A.rec();
      for(const id of ['P03','P06','P10'])assert.deepEqual(after.chars[id],before.chars[id],id);
      assert.equal(after.chars.P03.companion,'ally');assert.equal(after.chars.P06.companion,'declined');assert.equal(after.chars.P10.limits,1);
      await A.enter('V52-MC-E06-N02');await A.faceAndPress('P06',/Samir Estève/);await A.title(/Samir Estève/);
      const d=await A.dialogue();assert(!d.choices.some(c=>/Accepter/.test(c)));await A.shot('A-apres-rechargement-samir');
      await pa.evaluate(()=>closeModals());
      return {chars:Object.fromEntries(Object.entries(after.chars).map(([k,v])=>[k,{stage:v.stage,approach:v.approach,trust:v.trust,fear:v.fear,companion:v.companion}])),log:after.log.length};
    });
    report.errorsA=await pa.evaluate(()=>window.__SOMA_PEOPLE79__.snapshot().errors);
    await A.close();

    // ===================== continuity B: same mission, direct approach =====================
    const B=await open('B');const pb=B.page;
    await step('B-karim-direct-approach-with-physical-proof',async()=>{
      await pb.goto(opts.url,{waitUntil:'domcontentloaded'});await B.ready();
      assert.deepEqual((await B.rec()).chars,{},'fresh continuity');
      await B.enter('V52-MC-14');await B.faceAndPress('P10',/Karim Veyre/);await B.title(/Karim Veyre/);
      await B.click('Proposer mon aide');await B.title(/Soigner sans licence/);
      await B.click('Aide directe');await pb.waitForTimeout(400);
      assert.equal((await B.rec()).chars.P10.stage,'active');
      await B.enter('V52-MC-E04-N05');
      await pb.waitForFunction(()=>window.__SOMA_PEOPLE79__.proofs().some(p=>p.charId==='P10'));
      await B.faceAndPress('people79-proof-P10',/Soigner sans licence/);await B.title(/Soigner sans licence/);await B.shot('B-preuve-refuge');
      await B.click('Le faire');await pb.waitForTimeout(400);
      assert.equal((await B.rec()).chars.P10.proof,true);
      await B.enter('V52-MC-14');await B.faceAndPress('P10',/Karim Veyre/);await B.title(/Soigner sans licence/);
      await B.click('Conclure');await B.title(/Soigner sans licence/);const s=await B.dialogue();await B.shot('B-reussite-karim-directe');
      assert.match(s.text,/dette morale \+20/);
      const r=(await B.rec()).chars.P10;assert.equal(r.stage,'success');assert.equal(r.approach,'direct');assert.equal(r.debt,20);assert.equal(r.trust,30);
      assert(s.choices.some(c=>/Écouter/.test(c)),'Karim proposes himself here (no limit crossed)');
      return {record:r};
    });
    report.errorsB=await pb.evaluate(()=>window.__SOMA_PEOPLE79__.snapshot().errors);
    await B.close();
    assert.deepEqual(report.errorsA,[]);assert.deepEqual(report.errorsB,[]);
    assert.deepEqual(report.pageErrors,[]);
    report.passed=true;
  }catch(e){report.failure=String(e.stack||e);process.exitCode=1;}
  finally{await fs.writeFile(path.join(opts.output,'report.json'),JSON.stringify(report,null,2));await browser.close();
    process.stderr.write(`[v79 people] ${report.passed?'PASSED':'FAILED'} · ${opts.output}/report.json\n`);}
})();
