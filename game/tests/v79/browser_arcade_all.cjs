#!/usr/bin/env node
'use strict';
// Browser check of arcade batch 13: each of the 65 cabinets made playable in this batch is opened from real Marseille,
// started through the real shell (title → setup → start → countdown → play), driven for a few seconds (demo pilot through
// key()/pointer() for the non-rhythm games, real keyboard for the rhythm games), inspected, paused and quit at the same pose.
// A few cabinets are played to their result screen: in demo mode, and one rhythm cabinet with real keyboard input.
// Usage: node tests/v79/browser_arcade_all.cjs [--url URL] [--output DIR] [--only engine,engine] [--full engine,engine]
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
const R=require('../../src/v79/arcade-rhythm.js');
const A=require('../../src/v79/arcade-runtime.js');

const opts={url:'http://127.0.0.1:8839/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-arcade-all',only:'',full:'stacker,darts,capsule-hikari,belote,keys7'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}
const OLD=new Set(['doko','doko-provence','step','orbit','blocks','drift','duel','claw','cards','petanque']);
const sleep=ms=>new Promise(r=>setTimeout(r,Math.max(0,ms)));

(async()=>{
  const report={schema:'soma/browser-arcade-all/79/1',steps:[],games:{},pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL (SwiftShader); automated input through Playwright, not a human playthrough.',
      'Most cabinets are driven for a few seconds only; completion from start to end of every cabinet is checked by the Node tests (module pilots).']};
  await fs.mkdir(opts.output,{recursive:true});
  const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  try{
    const context=await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR'});
    const page=await context.newPage();
    page.setDefaultTimeout(180000);
    page.on('dialog',d=>d.accept());
    page.on('pageerror',e=>report.pageErrors.push(String(e.stack||e)));
    page.on('console',m=>{if(m.type()==='error'||(m.type()==='warning'&&/arcade/i.test(m.text())))report.consoleErrors.push(m.text());});
    page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({status:r.status(),url:r.url()});});
    const step=async(name,fn)=>{process.stderr.write('[v79 arcade-all] '+name+'\n');
      const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
    const shot=name=>page.screenshot({path:path.join(opts.output,name+'.png')});
    const inspect=()=>page.evaluate(()=>window.__SOMA_ARCADE79__.inspect());
    const click=async act=>{await page.click(`#arcade79 button[data-act="${act.split(':')[0]}"]${act.includes(':')?`[data-arg="${act.slice(act.indexOf(':')+1)}"]`:''}`);await page.waitForTimeout(120);};
    const waitScreen=(s,t=180000)=>page.waitForFunction(s=>window.__SOMA_ARCADE79__.inspect().screen===s,s,{timeout:t});
    const pose=()=>page.evaluate(()=>{const s=window.__SOMA__,c=s.camera;return {zone:s.zone?.id,x:c.x,z:c.z,yaw:c.yaw,time:s.state.time};});

    await step('boot-in-real-marseille',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_ARCADE79__?.ready);
      await page.click('#continueGame');
      await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});
      await page.waitForTimeout(1500);
      return await page.evaluate(()=>({zone:window.__SOMA__.zone.id,playable:window.__SOMA_ARCADE79__.PLAYABLE.length,catalog:window.__SOMA_ARCADE79__.CATALOG.length}));
    });

    const only=opts.only?new Set(opts.only.split(',')):null,full=new Set(opts.full.split(',').filter(Boolean));
    const entries=A.CATALOG.filter(e=>!OLD.has(e.engine)&&(!only||only.has(e.engine)));
    async function rhythmKeys(seconds){
      const o=(await inspect()).game,map=R.KEYMAP[o.controller],lane2key={};
      for(const [code,[lane]] of Object.entries(map))if(!(lane in lane2key))lane2key[lane]=code;
      const notes=await page.evaluate(()=>window.__SOMA_ARCADE79__.chartNotes());
      const t0=Date.now(),s0=o.songTime;let i=0;
      while(Date.now()-t0<seconds*1000){
        const now=s0+(Date.now()-t0)/1000;while(i<notes.length&&notes[i].time<now-.05)i++;
        if(i>=notes.length)break;const n=notes[i];const wait=(n.time-now)*1000-6;
        if(wait>250){await sleep(250);continue;}await sleep(wait);
        const key=lane2key[n.lane];if(!key){i++;continue;}
        await page.keyboard.down(key);await sleep(n.type==='hold'?Math.max(40,(n.end-n.time)*1000):35);await page.keyboard.up(key);i++;
      }
    }
    for(const e of entries)await step('cabinet-'+e.code+'-'+e.engine,async()=>{
      const {ok,before}=await page.evaluate(id=>{window.__arcadeClosed=null;const s=window.__SOMA__,c=s.camera;
        const before={zone:s.zone?.id,x:c.x,z:c.z,yaw:c.yaw,time:s.state.time};
        return {ok:window.__SOMA_ARCADE79__.open(id,{onClose:r=>{window.__arcadeClosed=r;}}),before};},e.id);
      assert.equal(ok,true,e.id+' opens: '+JSON.stringify(ok));
      await waitScreen('title',5000);
      await page.keyboard.press('Enter');await waitScreen('setup',5000);
      const setup=await inspect();const demo=setup.buttons.includes('training:2');
      const rhythm=!!R.MODULES[e.engine];
      if(!rhythm)assert(demo,e.engine+' offers a demo pilot');
      if(demo)await click('training:2');
      await click('start');await waitScreen('play',10000);
      const g0=(await inspect()).game;assert(g0&&g0.kind,e.engine+' inspect kind');
      if(rhythm)await rhythmKeys(full.has(e.engine)?400:6);
      else{await sleep(1500);for(const k of ['ArrowLeft','ArrowRight','Space','KeyD'])await page.keyboard.press(k);await sleep(2500);}
      const mid=await inspect();
      assert.equal(await page.evaluate(()=>window.__SOMA__.state.time),before.time,'game time frozen while the cabinet is open');
      await shot(e.code+'-'+e.engine);
      const row={kind:g0.kind,demo,screen:mid.screen,changed:JSON.stringify(mid.game)!==JSON.stringify(g0)};
      if(mid.screen==='play')assert(row.changed,e.engine+' state evolves while played');
      if(full.has(e.engine)){
        await waitScreen('results',420000);const res=(await inspect()).lastResult;row.result=res;await shot(e.code+'-'+e.engine+'-results');
        assert(res.score>=0&&typeof res.rank==='string',JSON.stringify(res));assert.equal(res.training,demo,'demo runs are unranked, keyboard runs are ranked');
        await click('quit');
      }else if(mid.screen==='results'){row.result=(await inspect()).lastResult;await click('quit');}
      else{
        // La démonstration peut finir entre la lecture et l'appui : l'écran de résultats remplace alors la pause, et Échap ferme la borne.
        await page.keyboard.press('Escape');
        await page.waitForFunction(()=>!window.__SOMA_ARCADE79__.isOpen()||window.__SOMA_ARCADE79__.inspect().screen==='pause',null,{timeout:5000});
        if(!await page.evaluate(()=>window.__SOMA_ARCADE79__.isOpen())){row.endedBeforePause=await page.evaluate(()=>window.__arcadeClosed);assert(demo&&row.endedBeforePause,e.engine+' only a finished demo closes on Escape');row.frozen=null;}
        else{
        const p1=(await inspect()).game;await sleep(700);const p2=(await inspect()).game;
        row.frozen=JSON.stringify(p1)===JSON.stringify(p2);assert(row.frozen||rhythm,e.engine+' frozen in pause');
        await click('quit');}
      }
      await page.waitForFunction(()=>!window.__SOMA_ARCADE79__.isOpen()&&window.__arcadeClosed);
      const after=await pose();
      assert.equal(after.zone,before.zone);assert(Math.abs(after.x-before.x)<1e-9&&Math.abs(after.z-before.z)<1e-9,'same pose');
      assert.deepEqual(report.pageErrors,[],'no page error');
      report.games[e.engine]=row;return row;
    });
    await step('demo-and-training-write-no-record',async()=>{
      const rec=await page.evaluate(()=>window.__SOMA_ARCADE79__.records());
      const touched=entries.filter(e=>!R.MODULES[e.engine]).map(e=>e.id).filter(id=>rec.games[id]?.plays);
      assert.deepEqual(touched,[]);return {nonRhythmWithRecords:touched.length};
    });
    await step('no-console-or-page-errors',async()=>{
      assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.consoleErrors,[]);assert.deepEqual(report.httpErrors,[]);return true;
    });
    report.passed=true;
  }catch(err){
    report.error=String(err.stack||err);
    try{const pages=browser.contexts()[0]?.pages();if(pages?.[0])await pages[0].screenshot({path:path.join(opts.output,'failure.png')});}catch{}
  }finally{
    await fs.writeFile(path.join(opts.output,'report.json'),JSON.stringify(report,null,2));
    await browser.close();
  }
  console.log(JSON.stringify({passed:report.passed,error:report.error||null,cabinets:Object.keys(report.games).length,
    full:Object.fromEntries(Object.entries(report.games).filter(([,v])=>v.result).map(([k,v])=>[k,{score:v.result.score,rank:v.result.rank}]))},null,1));
  process.exitCode=report.passed?0:1;
})();
