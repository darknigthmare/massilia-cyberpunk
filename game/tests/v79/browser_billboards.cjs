#!/usr/bin/env node
'use strict';
// Browser check (F1): illustrated panels are drawn in a real Marseille cell (fictional overlays)
// and on the conceptual city's poster kiosks; hack swap, nearest(), zone release, rough cost.
// Usage: node tests/v79/browser_billboards.cjs [--url URL] [--output DIR]
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8831/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-billboards'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}
const B='window.__SOMA_BILLBOARDS79__';
// Average rAF interval while the simulation runs with the player standing still.
const frames=async(page,ms)=>page.evaluate(ms=>new Promise(res=>{window.__SOMA__.setPaused(false);const t=[];
  const f=now=>{t.push(now);if(now-t[0]<ms)requestAnimationFrame(f);else{const d=t.slice(1).map((v,i)=>v-t[i]).sort((a,b)=>a-b);
    res({frames:d.length,meanMs:+(d.reduce((a,b)=>a+b,0)/d.length).toFixed(2),p95Ms:+d[Math.floor(d.length*.95)].toFixed(2)});}};
  requestAnimationFrame(f);}),ms);

(async()=>{
  const report={schema:'soma/browser-billboards/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL (SwiftShader): frame times measure CPU rasterisation, not a real GPU.',
      'Screenshots are the evidence of visibility; no human playthrough.']};
  await fs.mkdir(opts.output,{recursive:true});
  const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await (await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR'})).newPage();
  page.setDefaultTimeout(180000);
  page.on('dialog',d=>d.accept());
  page.on('pageerror',e=>report.pageErrors.push(String(e.stack||e)));
  page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({status:r.status(),url:r.url()});});
  const step=async(name,fn)=>{process.stderr.write('[v79 billboards] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  const shot=name=>page.screenshot({path:path.join(opts.output,name)});
  const loaded=()=>page.waitForFunction(b=>{const s=eval(b).snapshot();return s.count>0&&!s.loading.length&&s.textures.length>0;},B,{timeout:60000});
  try{
    await step('real-cell-has-fictional-overlays',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_BILLBOARDS79__);
      await page.click('#continueGame');
      await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});
      await page.waitForTimeout(1500);await loaded();
      const o=await page.evaluate(()=>({snap:window.__SOMA_BILLBOARDS79__.snapshot(),list:window.__SOMA_BILLBOARDS79__.list(),
        colliders:window.__SOMA__.zone.colliders.length}));
      assert(o.snap.installed);assert(o.list.length>0&&o.list.every(b=>b.source==='overlay'&&b.fictionalOverlay));
      assert(o.snap.textures.length<=o.snap.maxTextures);assert.deepEqual(o.snap.failed,[]);
      return o;
    });
    await step('real-overlay-visible',async()=>{
      const id=await page.evaluate(()=>window.__SOMA_BILLBOARDS79__.list()[0].id);
      const before=await page.evaluate(()=>window.__SOMA__.zone.colliders.length);
      const o=await page.evaluate(([id])=>{const f=(id,dist)=>{const b=window.__SOMA_BILLBOARDS79__.list().find(x=>x.id===id),c=window.__SOMA__.camera;
        window.__SOMA__.setPaused(false);c.x=b.x+b.normal.x*dist;c.z=b.z+b.normal.z*dist;c.yaw=Math.atan2(-b.normal.x,-b.normal.z);
        window.__SOMA_TERRAIN56__?.poseCamera?.();c.pitch=Math.atan2(b.y-c.y,dist);window.__SOMA__.setPaused(true);
        window.__SOMA_PERF65__.gate.invalidate();return {camera:{...c}};};return f(id,9);},[id]);
      await page.waitForTimeout(800);await shot('real-overlay.png');
      const s=await page.evaluate(()=>window.__SOMA_BILLBOARDS79__.snapshot());
      assert(s.drawnLastFrame>=1,'no panel drawn');
      assert.equal(await page.evaluate(()=>window.__SOMA__.zone.colliders.length),before);
      return {id,pose:o,drawn:s.drawnLastFrame};
    });
    await step('cost-real-cell-immobile',async()=>{
      // Same pose, same build: warm-up, then alternating 5 s windows without / with the pass.
      await frames(page,3000);const rounds=[];
      for(let i=0;i<2;i++){
        await page.evaluate(()=>window.__SOMA_BILLBOARDS79__.setEnabled(false));const off=await frames(page,5000);
        await page.evaluate(()=>window.__SOMA_BILLBOARDS79__.setEnabled(true));const on=await frames(page,5000);
        const cpu=await page.evaluate(()=>window.__SOMA_BILLBOARDS79__.snapshot().cpuDrawMs);
        rounds.push({off,on,cpuDrawMs:cpu,cpuPerFrameMs:+(cpu.total/Math.max(1,cpu.frames)).toFixed(3)});
      }
      await page.evaluate(()=>window.__SOMA__.setPaused(true));
      return {rounds,heap:await page.evaluate(()=>performance.memory?{usedMB:Math.round(performance.memory.usedJSHeapSize/1048576)}:null)};
    });
    await step('cyberspace-kiosks-show-posters',async()=>{
      await page.evaluate(()=>window.__SOMA__.setPaused(false));
      const r=await page.evaluate(()=>window.__SOMA_CYBER79__.enterCyberspace());assert.equal(r.ok,true);
      await page.waitForFunction(()=>!window.__SOMA__.zone?.v52District);await page.waitForTimeout(800);await loaded();
      const o=await page.evaluate(()=>({zone:window.__SOMA__.zone.id,district:window.__SOMA__.zone.district,
        snap:window.__SOMA_BILLBOARDS79__.snapshot(),list:window.__SOMA_BILLBOARDS79__.list()}));
      assert(o.list.some(b=>b.source==='poster'&&b.kind==='affiche'));assert(o.list.every(b=>b.zoneId===o.zone&&b.source!=='overlay'));
      assert.deepEqual(o.snap.skipped,[]);
      return o;
    });
    await step('poster-visible-and-nearest',async()=>{
      const id=await page.evaluate(()=>window.__SOMA_BILLBOARDS79__.list().find(b=>b.source==='poster').id);
      await page.evaluate(([id])=>{const b=window.__SOMA_BILLBOARDS79__.list().find(x=>x.id===id),c=window.__SOMA__.camera;
        c.x=b.x+b.normal.x*3.2;c.z=b.z+b.normal.z*3.2;c.y=1.72;c.yaw=Math.atan2(-b.normal.x,-b.normal.z);c.pitch=Math.atan2(b.y-1.72,3.2);
        window.__SOMA__.setPaused(true);window.__SOMA_PERF65__.gate.invalidate();},[id]);
      await page.waitForTimeout(800);await shot('cyberspace-poster.png');
      const o=await page.evaluate(()=>({near:window.__SOMA_BILLBOARDS79__.nearest(6),snap:window.__SOMA_BILLBOARDS79__.snapshot()}));
      assert.equal(o.near?.id,id);assert(o.snap.drawnLastFrame>=1);
      // Behind the panel, nearest() refuses it.
      const behind=await page.evaluate(([id])=>{const b=window.__SOMA_BILLBOARDS79__.list().find(x=>x.id===id),c=window.__SOMA__.camera,
        keep={x:c.x,z:c.z};c.x=b.x-b.normal.x*1.5;c.z=b.z-b.normal.z*1.5;const n=window.__SOMA_BILLBOARDS79__.nearest(6);
        Object.assign(c,keep);return n?.id===id;},[id]);
      assert.equal(behind,false);
      return {id,lineOfSight:o.snap.lineOfSight,drawn:o.snap.drawnLastFrame};
    });
    await step('couronne-poster-and-feed-ad-visible',async()=>{
      assert.equal(await page.evaluate(()=>{window.__SOMA__.setPaused(false);return window.__SOMA__.enterZone('couronne-exterior');}),true);
      await page.waitForTimeout(800);await loaded();
      const list=await page.evaluate(()=>window.__SOMA_BILLBOARDS79__.list());
      assert(list.some(b=>b.kind==='pub')&&list.some(b=>b.kind==='affiche'));
      const shots=[];
      for(const b of list){
        await page.evaluate(([id])=>{const b=window.__SOMA_BILLBOARDS79__.list().find(x=>x.id===id),c=window.__SOMA__.camera;
          c.x=b.x+b.normal.x*3.4;c.z=b.z+b.normal.z*3.4;c.y=1.72;c.yaw=Math.atan2(-b.normal.x,-b.normal.z);c.pitch=Math.atan2(b.y-1.72,3.4);
          window.__SOMA__.setPaused(true);window.__SOMA_PERF65__.gate.invalidate();},[b.id]);
        await page.waitForTimeout(700);const name='couronne-'+b.source+'-'+shots.length+'.png';await shot(name);
        shots.push({id:b.id,image:b.image,shot:name,drawn:await page.evaluate(()=>window.__SOMA_BILLBOARDS79__.snapshot().drawnLastFrame)});
      }
      return {list:list.map(b=>({id:b.id,kind:b.kind,image:b.image,source:b.source,hackable:b.hackable,w:b.width,h:b.height})),shots};
    });
    await step('hack-swaps-to-counter-ad',async()=>{
      const o=await page.evaluate(()=>{const B=window.__SOMA_BILLBOARDS79__,h=B.list().find(b=>b.hackable),n=B.list().find(b=>!b.hackable);
        return {h:h?.id||null,n:n?.id||null,refused:n?B.setHacked(n.id,true):null};});
      if(o.n)assert.equal(o.refused,false);
      if(!o.h)return {...o,note:'aucun panneau piratable dans cette zone'};
      assert.equal(await page.evaluate(id=>window.__SOMA_BILLBOARDS79__.setHacked(id,true),o.h),true);
      await loaded();
      const item=await page.evaluate(id=>window.__SOMA_BILLBOARDS79__.list().find(b=>b.id===id),o.h);
      assert(item.hacked&&item.image.startsWith('contrepub-'));
      await page.evaluate(([id])=>{const b=window.__SOMA_BILLBOARDS79__.list().find(x=>x.id===id),c=window.__SOMA__.camera;
        window.__SOMA__.setPaused(false);c.x=b.x+b.normal.x*3.4;c.z=b.z+b.normal.z*3.4;c.y=1.72;c.yaw=Math.atan2(-b.normal.x,-b.normal.z);
        c.pitch=Math.atan2(b.y-1.72,3.4);window.__SOMA__.setPaused(true);window.__SOMA_PERF65__.gate.invalidate();},[o.h]);
      await page.waitForTimeout(700);await shot('hacked.png');
      await page.evaluate(id=>window.__SOMA_BILLBOARDS79__.setHacked(id,false),o.h);
      return {...o,image:item.image};
    });
    await step('zone-change-releases-and-resets',async()=>{
      const before=await page.evaluate(()=>window.__SOMA_BILLBOARDS79__.snapshot());
      const r=await page.evaluate(()=>window.__SOMA_CYBER79__.enterReal());assert.equal(r.ok,true);
      await page.waitForFunction(()=>window.__SOMA__.zone?.v52District);await page.waitForTimeout(800);await loaded();
      const after=await page.evaluate(()=>window.__SOMA_BILLBOARDS79__.snapshot());
      assert.notEqual(after.zoneId,before.zoneId);assert.deepEqual(after.hacked,[]);
      assert(after.textures.length<=after.maxTextures);
      return {before:{zone:before.zoneId,textures:before.textures},after:{zone:after.zoneId,textures:after.textures}};
    });
    await step('no-runtime-errors',async()=>{
      const errs=await page.evaluate(()=>window.__SOMA_BILLBOARDS79__.snapshot().errors);
      assert.deepEqual(errs,[]);assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.consoleErrors,[]);assert.deepEqual(report.httpErrors,[]);
      return {pageErrors:0,consoleErrors:0,httpErrors:0};
    });
    report.passed=true;
  }catch(error){report.failure=String(error.stack||error);process.exitCode=1;
    try{await shot('failure.png');}catch{}
  }finally{
    await fs.writeFile(path.join(opts.output,'report.json'),JSON.stringify(report,null,2)+'\n');
    await browser.close();
    process.stdout.write(JSON.stringify({passed:report.passed,steps:report.steps.map(s=>s.name+':'+s.status),
      failure:report.failure&&report.failure.slice(0,800)})+'\n');
  }
})();
