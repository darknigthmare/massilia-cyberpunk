#!/usr/bin/env node
'use strict';
// Browser check: canon places replace chosen real buildings of the Marseille cells.
// For each landmark: enter its real cell, check that the real building's vertex range is
// masked, that the fictional volume sits on the same footprint (ground datum, height) and
// that the collider is the real one; capture the overlay and the same view with the real
// places shown. Then E-fiche, dive refusal/dive, Codex page and the settings round-trip.
// Usage: node tests/v79/browser_landmarks.cjs [--url URL] [--output DIR] [--only id,id]
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8837/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-landmarks',only:''};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}

(async()=>{
  const report={schema:'soma/browser-landmarks/79/1',steps:[],landmarks:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL (SwiftShader); camera placed by script; not a human playthrough.']};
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
  const step=async(name,fn)=>{process.stderr.write('[v79 landmarks] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  const shot=name=>page.screenshot({path:path.join(opts.output,name+'.png')});
  try{
    await step('boot-and-enter-real-marseille',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_LANDMARKS79__?.snapshot().installed);
      await page.click('#continueGame');
      await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});
      await page.waitForTimeout(1500);
      const o=await page.evaluate(()=>window.__SOMA_LANDMARKS79__.snapshot());
      assert.equal(o.objectHook,true);assert.equal(o.real,false);assert.equal(o.newPersistenceDomain,false);return o;
    });
    // Sign-only places (Passage Hikari enseignes) mask nothing: they are checked by browser_hikari.cjs.
    const ids=await page.evaluate(()=>window.__SOMA_LANDMARKS79__.LANDMARKS.filter(l=>!l.signOnly).map(l=>l.id));
    const only=opts.only?opts.only.split(','):ids;
    for(const id of only){
      await step('landmark-'+id,async()=>{
        const lm=await page.evaluate(id=>window.__SOMA_LANDMARKS79__.LANDMARKS.find(l=>l.id===id),id);
        const ok=await page.evaluate(cell=>window.__SOMA_V54__.enter(cell),lm.cell);assert(ok,'cell entry '+lm.cell);
        await page.waitForFunction(cell=>window.__SOMA__.zone?.v52CellId===cell,lm.cell);
        await page.waitForFunction(id=>{const r=window.__SOMA_LANDMARKS79__.list().find(l=>l.id===id);
          // Neighbour cells stream in after the primary one; the runtime masks each on its next 250 ms tick.
          return r.zones.some(z=>z.cell===r.cell&&z.masked&&z.sign&&z.stand)&&r.zones.every(z=>!z.valid||z.masked);},id,{timeout:120000});
        const o=await page.evaluate(id=>{
          const L=window.__SOMA_LANDMARKS79__,S=window.__SOMA__,z=S.zone,r=L.list().find(l=>l.id===id),here=r.zones.find(q=>q.cell===r.cell);
          const T=window.__SOMA_TERRAIN56__,ground=(x,y)=>T?.activeFor?.(z)?T.ground(z,x,y):0;
          // Same footprint as the collider: the real building collider is still there.
          const col=z.colliders.filter(c=>c.tag==='building'&&c.v53Polygon&&window.__SOMA_V53_CORE__.inPolygon(
            [here.sign.x-here.sign.nx*1.2,here.sign.z-here.sign.nz*1.2],c.v53Polygon));
          const behind=[here.sign.x-here.sign.nx*1.0,here.sign.z-here.sign.nz*1.0];
          const standGround=ground(here.stand[0],here.stand[1]);
          // Pick a viewpoint in front of the sign wall, as far as is free (max 40 m).
          // Pick a free viewpoint in front of the sign wall (up to 45 m, ±57° around its normal).
          let view=here.stand,best=0;for(const k of [45,35,26,18,12])for(const a of [0,.5,-.5,1,-1]){
            const c=Math.cos(a),s=Math.sin(a),nx=here.sign.nx*c-here.sign.nz*s,nz=here.sign.nx*s+here.sign.nz*c,x=here.sign.x+nx*k,y=here.sign.z+nz*k;
            if(k>best&&Math.abs(x)<120&&Math.abs(y)<120&&!S.blockedIn(z.id,x,y,.6)){view=[x,y];best=k;}}
          const f0=here.frags.find(q=>q.role==='target')||here.frags[0],dist=Math.hypot(view[0]-here.sign.x,view[1]-here.sign.z)||1;
          const aim={yaw:Math.atan2(here.sign.x-view[0],here.sign.z-view[1]),pitch:Math.max(.05,Math.min(.6,Math.atan2(Math.min(f0.top,standGround+40)-standGround-1.7,dist)*.7))};
          return {cell:z.v52CellId,title:z.title,realName:r.realNameObserved,zones:r.zones.map(q=>({cell:q.cell,masked:q.masked,valid:q.valid,ranges:q.ranges})),
            frags:here.frags,sign:here.sign,stand:here.stand,crown:here.crown,standGround,
            colliderUnderSign:col.length,blockedBehindWall:S.blockedIn(z.id,behind[0],behind[1],.38),standFree:!S.blockedIn(z.id,here.stand[0],here.stand[1],.38),view,aim};
        },id);
        report.lastObservation=o;
        // A neighbour cell rebuilt meanwhile is masked again on the next sync: allow one 5 s window, then require it.
        const masked=o.zones.every(q=>q.valid&&q.masked)||await page.waitForFunction(id=>window.__SOMA_LANDMARKS79__.list().find(l=>l.id===id)
          .zones.every(q=>q.valid&&q.masked),id,{timeout:5000}).then(()=>true,()=>false);
        report.remaskedAfterRebuild=(report.remaskedAfterRebuild||0)+(o.zones.every(q=>q.valid&&q.masked)?0:1);
        assert(masked,'every fragment masked');
        // An unnamed OSM building is described as such (« OSM sans nom »), never given an invented name.
        if(o.realName===null)assert.match(lm.realName,/OSM sans nom/,'unnamed building declared');
        else assert.equal(o.realName,lm.realName,'OSM name of the recovered building');
        assert(o.colliderUnderSign>=1&&o.blockedBehindWall&&o.standFree,'collider = real footprint, E point outside');
        const f=o.frags.filter(q=>q.role==='target').reduce((a,b)=>(b.area||0)>(a.area||0)?b:a);
        assert(Number.isFinite(o.standGround),'ground known at the E point');
        // The volume starts at the lowest IGN ground under its walls (slopes: Friche, Station Zéro).
        assert(f.ground<=o.standGround+.05&&f.top>o.standGround+3,'volume spans the street ground (NGF)');
        assert(f.bottom<=o.standGround+.05,'no floating volume: bottom at/below street ground');
        assert(o.sign.y-o.sign.h/2>=o.standGround+3,'sign above head height');
        await page.evaluate(v=>{const c=window.__SOMA__.camera;c.x=v.view[0];c.z=v.view[1];c.yaw=v.aim.yaw;c.pitch=v.aim.pitch;},o);
        await page.waitForTimeout(2500);
        o.snapshot=await page.evaluate(()=>window.__SOMA_LANDMARKS79__.snapshot());
        assert(o.snapshot.drawnVolumesLastFrame>=1,'fictional volume drawn');
        await shot(id+'-fiction');
        await page.evaluate(()=>window.__SOMA_LANDMARKS79__.setRealPlaces(true));
        await page.waitForFunction(id=>!window.__SOMA_LANDMARKS79__.list().find(l=>l.id===id).zones.some(z=>z.masked),id);
        await page.evaluate(v=>{const c=window.__SOMA__.camera;c.x=v.view[0];c.z=v.view[1];c.yaw=v.aim.yaw;c.pitch=v.aim.pitch;},o);
        await page.waitForTimeout(2500);
        await shot(id+'-reel');
        await page.evaluate(()=>window.__SOMA_LANDMARKS79__.setRealPlaces(false));
        await page.waitForFunction(id=>window.__SOMA_LANDMARKS79__.list().find(l=>l.id===id).zones.every(z=>z.masked),id);
        report.landmarks.push({id,name:lm.name,cell:lm.cell,target:lm.target,realName:o.realName,captures:[id+'-fiction.png',id+'-reel.png']});
        return o;
      });
    }
    // Places registered with dive:false (Passage Hikari) have no cyberspace zone: the dive check uses the first divable one.
    const divable=await page.evaluate(ids=>ids.filter(id=>window.__SOMA_LANDMARKS79__.LANDMARKS.find(l=>l.id===id).dive!==false),only);
    if(divable.length)await step('e-fiche-and-dive',async()=>{
      const id=divable[0];
      const lm=await page.evaluate(id=>window.__SOMA_LANDMARKS79__.LANDMARKS.find(l=>l.id===id),id);
      if(await page.evaluate(()=>window.__SOMA__.zone?.v52CellId)!==lm.cell){await page.evaluate(c=>window.__SOMA_V54__.enter(c),lm.cell);
        await page.waitForFunction(id=>window.__SOMA_LANDMARKS79__.list().find(l=>l.id===id).zones.some(z=>z.stand),id);}
      await page.evaluate(id=>{const r=window.__SOMA_LANDMARKS79__.list().find(l=>l.id===id),q=r.zones.find(z=>z.cell===r.cell),c=window.__SOMA__.camera;
        c.x=q.stand[0];c.z=q.stand[1];c.yaw=Math.atan2(-q.sign.nx,-q.sign.nz);c.pitch=.35;},id);
      await page.waitForTimeout(1500);
      const prompt=await page.evaluate(()=>window.__SOMA__.nearest?.()?.label||null);
      await page.keyboard.press('e');
      await page.waitForFunction(name=>document.getElementById('dialogueTitle')?.textContent===name,lm.name);
      await page.waitForTimeout(600);
      const d=await page.evaluate(()=>({title:document.getElementById('dialogueTitle').textContent,
        text:[...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' | ').slice(0,1500),
        choices:[...document.querySelectorAll('#dialogueChoices button')].map(b=>b.textContent),card:!!document.getElementById('v79-landmark-card')}));
      await shot(id+'-fiche');
      assert(d.choices.some(c=>c.includes('Plonger dans')),'dive choice');assert(d.card,'contact card');
      const refused=await page.evaluate(id=>{const s=window.__SOMA__.state,old=s.driving;s.driving='fixture';
        try{return window.__SOMA_LANDMARKS79__.dive(id);}finally{s.driving=old;}},id);
      assert.equal(refused.ok,false);assert.match(refused.reason,/véhicule/);
      await page.locator('#dialogueChoices button',{hasText:'Plonger dans'}).click();
      await page.waitForFunction(z=>window.__SOMA__.zone?.id===z,lm.zone);
      await page.waitForTimeout(1500);await shot(id+'-plongee');
      const back=await page.evaluate(()=>window.__SOMA_CYBER79__.enterReal());
      await page.waitForFunction(()=>window.__SOMA__.zone?.v52District);
      return {prompt,dialogue:d,refused,dive:lm.zone,back};
    });
    await step('codex-page-lieux',async()=>{
      await page.evaluate(()=>{openModal('pause');window.__SOMA_CODEX79__.open('lieux');});
      await page.waitForTimeout(800);
      const o=await page.evaluate(()=>({pages:window.__SOMA_CODEX79__.pages(),items:document.querySelectorAll('#v79-codex article li').length,count:window.__SOMA_LANDMARKS79__.LANDMARKS.length,
        text:document.querySelector('#v79-codex article').textContent.slice(0,600)}));
      assert(o.pages.includes('lieux'));assert.equal(o.items,o.count);assert.match(o.text,/Recouvre/);
      await shot('codex-lieux');
      await page.evaluate(()=>{window.__SOMA_CODEX79__.close();closeModals();});return o;
    });
    await step('setting-saved-by-native-serializer',async()=>{
      const o=await page.evaluate(()=>{const L=window.__SOMA_LANDMARKS79__,S=window.__SOMA__;
        L.setRealPlaces(true);const snap=S.snapshot(),norm=S.normalize(JSON.parse(JSON.stringify(snap)));
        const old=JSON.parse(JSON.stringify(snap));delete old.settings.showRealPlaces;const normOld=S.normalize(old);
        L.setRealPlaces(false);
        return {saved:snap.settings?.showRealPlaces,afterNormalize:norm.settings?.showRealPlaces,oldSave:normOld.settings?.showRealPlaces??null,
          showRealDefault:L.showReal(normOld.settings)};});
      assert.equal(o.saved,true);assert.equal(o.afterNormalize,true);assert.equal(o.showRealDefault,false);return o;
    });
    const snap=await page.evaluate(()=>window.__SOMA_LANDMARKS79__.snapshot());
    assert.deepEqual(snap.errors,[]);report.snapshot=snap;
    assert.deepEqual(report.pageErrors,[]);
    report.passed=true;
  }catch(e){
    report.error=String(e.stack||e);try{await shot('failure');}catch{}
  }finally{
    await fs.writeFile(path.join(opts.output,'report.json'),JSON.stringify(report,null,2));
    await browser.close();
  }
  console.log(JSON.stringify({passed:report.passed,error:report.error||null,landmarks:report.landmarks.map(l=>l.id),output:opts.output}));
  process.exitCode=report.passed?0:1;
})();
