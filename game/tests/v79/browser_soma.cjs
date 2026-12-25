#!/usr/bin/env node
'use strict';
// Browser check for v79 soma: augmentation under lease → debt → visible warning → collectors
// (last known position only) → renegotiation/payment → repossession only after warning;
// NULL tract QR → contract + GPS → single payment; save/reload with the real v37 saver.
// Usage: node tests/v79/browser_soma.cjs [--url URL] [--output DIR]
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8834/SOMA_DEV_soma.html',output:'/tmp/massilia-v79-soma'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}
const L='window.__SOMA_SOMA79__';
(async()=>{
  const report={schema:'soma/browser-soma/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL; game clock and positions are set by the test, not played by a human.',
      'Collectors are observed through their AI state and the v70 perception output, not through a full fight.']};
  await fs.mkdir(opts.output,{recursive:true});
  const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR'});
  const page=await context.newPage();
  page.setDefaultTimeout(180000);
  page.on('dialog',d=>d.accept());
  page.on('pageerror',e=>report.pageErrors.push(String(e.stack||e)));
  page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({status:r.status(),url:r.url()});});
  const step=async(name,fn)=>{process.stderr.write('[v79 soma] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  const start=async(requireReal=true)=>{
    await page.goto(opts.url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_SOMA79__&&document.getElementById('soma79LeaseButton'));
    await page.click('#continueGame');
    // After a reload the saved session may resume in the cyberspace (owned by v79 cyberspace, not by soma).
    await page.waitForFunction(real=>{const b=document.getElementById('boot'),open=!!b&&getComputedStyle(b).display!=='none'&&!b.classList.contains('hidden');
      return !open&&!!window.__SOMA__.zone&&(!real||window.__SOMA__.zone.v52District);},requireReal,{timeout:180000});
    await page.waitForTimeout(1200);
  };
  const enter=async id=>{const ok=await page.evaluate(id=>window.__SOMA__.enterZone(id),id);assert.equal(ok,true,'enterZone '+id);
    await page.waitForFunction(id=>window.__SOMA__.zone?.id===id,id);await page.waitForTimeout(800);};
  const setHour=h=>page.evaluate(h=>{const s=window.__SOMA__.state;s.city.day=Math.floor(h/24);s.time=h-s.city.day*24;},h);
  const chip=()=>page.evaluate(()=>{const c=document.getElementById('v79-soma-lease');return{hidden:c.hidden,stage:c.dataset.stage,text:c.textContent};});
  try{
    await step('boot-real-marseille-with-owners',async()=>{
      await start();
      const o=await page.evaluate(`(${()=>{const L=window.__SOMA_SOMA79__,s=window.__SOMA__.state;
        return{snapshot:L.snapshot(),debt:s.debt,zone:window.__SOMA__.zone.id,district:window.__SOMA__.zone.district,
          contractKnown:CONTRACTS.some(c=>c.id===L.CONTRACT_ID),deskHides:true};}})()`);
      assert.equal(o.snapshot.newPersistenceDomain,false);assert.equal(o.contractKnown,true);
      assert.deepEqual(Object.values(o.snapshot.installed).every(Boolean),true);
      assert.equal((await chip()).hidden,true);return o;
    });
    await step('finance-augmentation-raises-debt',async()=>{
      await enter('v27-shop-bodies');
      const o=await page.evaluate(()=>{const L=window.__SOMA_SOMA79__,s=window.__SOMA__.state,offers=L.vendorOffers();
        const before={debt:s.debt,credits:s.credits},pick=offers[0],r=L.financeHere(pick.id);
        return{offers:offers.map(x=>x.id),pick:pick.id,before,after:{debt:s.debt,credits:s.credits},r,lease:L.lease(),
          owned:v27Owned(pick.id)};});
      assert(o.offers.length>0);assert.equal(o.r.ok,true);assert.equal(o.owned,true);
      assert(o.after.debt>o.before.debt);assert.equal(o.after.credits,o.before.credits);
      assert.equal(o.lease.status,'active');assert.equal(o.lease.items[0].id,o.pick);
      await page.waitForTimeout(700);const c=await chip();assert.equal(c.hidden,false);assert.equal(c.stage,'current');assert.match(c.text,/échéance/);
      report.leasedItem=o.pick;return {...o,chip:c};
    });
    await step('warning-is-visible-before-the-due-date',async()=>{
      await enter('port-exterior');
      const due=await page.evaluate(()=>window.__SOMA_SOMA79__.lease().due);
      await setHour(due-2);await page.waitForTimeout(1300);
      const c=await chip(),lease=await page.evaluate(()=>window.__SOMA_SOMA79__.lease());
      assert.equal(c.stage,'warning');assert.match(c.text,/ÉCHÉANCE PROCHE/);
      assert.equal(lease.warnedAt!==null,true,'warning recorded only once the chip shows it');
      await page.screenshot({path:path.join(opts.output,'warning.png')});return {chip:c,warnedAt:lease.warnedAt,due};
    });
    await step('default-dispatches-collectors-on-last-known-position',async()=>{
      const due=await page.evaluate(()=>window.__SOMA_SOMA79__.lease().due);
      await page.evaluate(()=>{window.__SOMA__.state.debt=72;});await setHour(due+0.5);
      await enter('port-social');await page.waitForTimeout(1500);
      const o=await page.evaluate(()=>{const L=window.__SOMA_SOMA79__,cam=window.__SOMA__.camera,cs=L.collectors();
        return{stage:document.getElementById('v79-soma-lease').dataset.stage,cs,player:{x:cam.x,z:cam.z},
          factions:window.__SOMA__.zone.robots.filter(q=>q.soma79Collector).map(q=>q.v33Faction),
          observers:cs.map(q=>window.__SOMA_PERCEPTION70__.observer(q.id))};});
      assert.equal(o.stage,'default');assert(o.cs.length>=2);
      assert(o.factions.every(f=>f==='soma'));
      for(const q of o.cs)assert(Math.hypot(q.homeX-o.player.x,q.homeZ-o.player.z)<1,'search anchored on the ping');
      // The ping is a reported contact: without current sight the v70 kernel forbids attacking
      // and only exposes the reported position (radio rule), never a live player feed.
      for(const ob of o.observers){if(!ob||ob.canTrackCurrent)continue;
        assert.equal(ob.canAttack,false,'no attack from the beacon alone');
        if(ob.lastKnown)assert(Math.hypot(ob.lastKnown[0]-o.player.x,ob.lastKnown[1]-o.player.z)<1,'last known = ping');}
      // Move the player away: collectors keep the last known position, no live feed.
      const after=await page.evaluate(async()=>{const cam=window.__SOMA__.camera,ping={x:cam.x,z:cam.z};
        const p=window.__SOMA__.zone.spawn||{x:0,z:0};cam.x=-cam.x||p.x+20;cam.z=-cam.z||p.z+20;
        await new Promise(r=>setTimeout(r,2000));
        return{ping,cs:window.__SOMA_SOMA79__.collectors()};});
      for(const q of after.cs)assert(Math.hypot(q.homeX-after.ping.x,q.homeZ-after.ping.z)<1);
      const save=await page.evaluate(()=>{window.__SOMA_V37_SAVE__.flush();const st=window.__SOMA_V37_SAVE__.getStatus();return{blocked:st.blocked,lastError:st.lastError};});
      assert.equal(save.blocked,false);assert(!save.lastError,'collectors keep the real saver valid: '+save.lastError);
      await page.screenshot({path:path.join(opts.output,'collectors.png')});return {...o,after,save};
    });
    await step('renegotiation-has-consequence-and-recalls',async()=>{
      const o=await page.evaluate(()=>{const L=window.__SOMA_SOMA79__,s=window.__SOMA__.state,d=s.debt,before=L.lease();
        const r=L.renegotiateNow('avenant');return{r,debtBefore:d,debtAfter:s.debt,dueBefore:before.due,dueAfter:L.lease().due,collectors:L.collectors().length};});
      assert.equal(o.r.ok,true);assert(o.debtAfter>o.debtBefore);assert(o.dueAfter>o.dueBefore);assert.equal(o.collectors,0);return o;
    });
    await step('payment-reduces-debt-at-native-rate',async()=>{
      const o=await page.evaluate(()=>{const L=window.__SOMA_SOMA79__,s=window.__SOMA__.state;s.credits+=500;
        const b={debt:s.debt,credits:s.credits},r=L.payNow();return{b,a:{debt:s.debt,credits:s.credits},r};});
      assert.equal(o.r.ok,true);assert.equal(o.b.debt-o.a.debt,15);assert.equal(o.b.credits-o.a.credits,90);return o;
    });
    await step('repossession-only-after-warning-and-grace',async()=>{
      const o=await page.evaluate(async()=>{const L=window.__SOMA_SOMA79__,s=window.__SOMA__.state,l=L.lease();
        s.debt=75;const t=l.due+0.2;s.city.day=Math.floor(t/24);s.time=t-s.city.day*24;
        // Force an unwarned lease: no repossession may happen even long after the due date.
        s.flags[L.FLAG]={...L.lease(),warnedAt:null};document.getElementById('v79-soma-lease').style.display='none';
        const late=l.due+L.CONFIG.graceHours+3;s.city.day=Math.floor(late/24);s.time=late-s.city.day*24;
        await new Promise(r=>setTimeout(r,1200));const unwarned={items:L.lease().items.length,warnedAt:L.lease().warnedAt};
        document.getElementById('v79-soma-lease').style.display='';await new Promise(r=>setTimeout(r,800));
        const warnedAt=L.lease().warnedAt,later=warnedAt+L.CONFIG.graceHours+0.1;
        s.city.day=Math.floor(later/24);s.time=later-s.city.day*24;await new Promise(r=>setTimeout(r,1200));
        return{unwarned,warnedAt,lease:L.lease(),dialog:document.querySelector('.modal.open h2, .modal.open h3')?.textContent||null};});
      assert.equal(o.unwarned.items,1);assert.equal(o.unwarned.warnedAt,null);
      assert.notEqual(o.warnedAt,null);assert.equal(o.lease.repossessed.length,1);
      const owned=await page.evaluate(id=>v27Owned(id),report.leasedItem);assert.equal(owned,false);
      await page.screenshot({path:path.join(opts.output,'repossession.png')});
      await page.evaluate(()=>closeModals?.());return {...o,owned};
    });
    await step('null-tract-qr-reveals-contract-and-gps',async()=>{
      await page.evaluate(()=>window.__SOMA_CYBER79__.enterReal());
      await page.waitForFunction(()=>window.__SOMA__.zone?.v52District);await page.waitForTimeout(800);
      const pre=await page.evaluate(()=>{const L=window.__SOMA_SOMA79__;
        return{revealed:!!window.__SOMA__.state.contracts[L.CONTRACT_ID],billboards:typeof window.__SOMA_BILLBOARDS79__?.list==='function',
          qrObjects:(window.__SOMA__.zone.interactables||[]).filter(o=>o.type==='soma79Qr').length};});
      assert.equal(pre.revealed,false);
      await page.evaluate(()=>objectDialogue({type:'poster',contentId:'poster-station-5',id:'fixture'}));
      await page.locator('button',{hasText:'Scanner le QR du tract'}).click();
      await page.waitForTimeout(600);
      const o=await page.evaluate(()=>{const L=window.__SOMA_SOMA79__,s=window.__SOMA__.state;
        return{rec:s.contracts[L.CONTRACT_ID],tracked:s.trackedContract,pending:L.snapshot().pendingTrace,
          journal:(renderContracts(),document.getElementById('contracts')?.textContent.includes('Le bail en clair'))};});
      assert.equal(o.rec.status,'active');assert.equal(o.tracked,'station-bail-clair');assert.equal(o.journal,true);
      await page.evaluate(()=>window.__SOMA_CYBER79__.enterCyberspace());
      await page.waitForFunction(()=>!window.__SOMA__.zone?.v52District);await page.waitForTimeout(1500);
      const gps=await page.evaluate(()=>window.__SOMA_V45__.state().route);
      assert.match(String(gps.label),/Le bail en clair/);
      return {pre,...o,gps:{target:gps.targetZone,label:gps.label,length:gps.path.length}};
    });
    await step('physical-steps-then-single-payment',async()=>{
      const o=await page.evaluate(async()=>{const L=window.__SOMA_SOMA79__,s=window.__SOMA__.state,c=CONTRACTS.find(x=>x.id===L.CONTRACT_ID),out={steps:[]};
        for(const zid of c.steps){window.__SOMA__.enterZone(zid);await new Promise(r=>setTimeout(r,500));
          const point=window.__SOMA__.zone.interactables.find(o=>o.type==='contractPoint'&&o.contractId===c.id);
          out.steps.push({zone:zid,point:!!point});advanceContract(c);}
        out.status=s.contracts[c.id].status;
        window.__SOMA__.enterZone(c.deskZone);await new Promise(r=>setTimeout(r,600));
        const desk=window.__SOMA__.zone.interactables.find(o=>o.type==='contractDesk');const cam=window.__SOMA__.camera;cam.x=desk.x;cam.z=desk.z+1.2;
        const credits=s.credits;out.first=submitUrbanContract(c);out.gain=s.credits-credits;
        const c2=s.credits;out.second=submitUrbanContract(c);out.secondGain=s.credits-c2;
        out.receipts=s.contractReceipts.filter(r=>r.id==='contract-'+c.id).length;out.final=s.contracts[c.id].status;return out;});
      assert(o.steps.every(x=>x.point),'each step has its physical device');assert.equal(o.status,'ready');
      assert.equal(o.first.ok,true,o.first.reason);assert(o.gain>=260,"reward paid (native bonuses may add)");
      assert.equal(o.second.ok,false);assert.equal(o.secondGain,0);assert.equal(o.receipts,1);return o;
    });
    await step('save-reload-keeps-lease-and-payment',async()=>{
      const before=await page.evaluate(()=>{window.__SOMA_V37_SAVE__.flush();const L=window.__SOMA_SOMA79__,s=window.__SOMA__.state;
        return{lease:L.lease(),debt:s.debt,contract:s.contracts[L.CONTRACT_ID],credits:s.credits};});
      await start(false);
      const after=await page.evaluate(()=>{const L=window.__SOMA_SOMA79__,s=window.__SOMA__.state,c=CONTRACTS.find(x=>x.id===L.CONTRACT_ID);
        const cr=s.credits,again=submitUrbanContract(c);
        return{lease:L.lease(),debt:s.debt,contract:s.contracts[L.CONTRACT_ID],receipts:s.contractReceipts.filter(r=>r.id==='contract-'+c.id).length,
          again,gain:s.credits-cr,status:window.__SOMA_V37_SAVE__.getStatus(),zone:window.__SOMA__.zone.id};});
      assert.deepEqual(after.lease,before.lease);assert.equal(Math.round(after.debt),Math.round(before.debt));
      assert.equal(after.contract.status,'done');assert.equal(after.receipts,1);assert.equal(after.again.ok,false);assert.equal(after.gain,0);
      assert.equal(after.status.blocked,false);return {before,after};
    });
    await step('no-runtime-errors',async()=>{
      const lastError=await page.evaluate(()=>window.__SOMA_SOMA79__.lastError);
      assert.equal(lastError,null);
      assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.consoleErrors,[]);assert.deepEqual(report.httpErrors,[]);
      return {pageErrors:0,consoleErrors:0,httpErrors:0};
    });
    report.passed=true;
  }catch(error){
    report.error=String(error.stack||error);
    try{await page.screenshot({path:path.join(opts.output,'failure.png')});}catch{}
  }finally{
    await fs.writeFile(path.join(opts.output,'report.json'),JSON.stringify(report,null,2));
    await browser.close();
  }
  process.stdout.write(JSON.stringify({passed:report.passed,steps:report.steps.map(s=>s.name+':'+s.status),error:report.error||null})+'\n');
  process.exit(report.passed?0:1);
})();
