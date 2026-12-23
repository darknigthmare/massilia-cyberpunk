#!/usr/bin/env node
'use strict';
// Browser check of the arcade venue renderer (venue-engine/rooms/runtime, arcade-fx) on the built page:
// both rooms drawn without error, room change during a load, real demos on the cabinets, guests met with the real
// E key, sound, quality ladder and return to the native renderer, frame cost of each quality, game screen effects.
// Usage: node tests/v79/browser_venue.cjs [--url URL] [--output DIR]
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright');
const opts={url:'http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-venue'};
for(let i=2;i<process.argv.length;i+=2){const k=process.argv[i].replace(/^--/,'');assert(Object.hasOwn(opts,k)&&process.argv[i+1],'Unknown or incomplete option');opts[k]=process.argv[i+1];}
(async()=>{
  const report={schema:'soma/browser-venue/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,limits:['Software WebGL (SwiftShader): frame costs only compare qualities with each other, they say nothing about a GPU. Zones entered and camera placed by script; E and Escape are real key events.']};
  await fs.mkdir(opts.output,{recursive:true});const gc=Number(process.env.SOMA_TEST_GC_MS)||0;
  const browser=await chromium.launch({headless:true,args:[...(gc?['--js-flags=--expose-gc']:[]),'--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  const p=await(await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR'})).newPage();p.setDefaultTimeout(120000);
  if(gc)await p.addInitScript(ms=>setInterval(()=>globalThis.gc?.(),ms),gc);
  p.on('pageerror',e=>report.pageErrors.push(String(e.stack||e)));p.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});p.on('response',r=>{if(r.status()>=400)report.httpErrors.push(r.status()+' '+r.url());});
  const step=async(n,f)=>{process.stderr.write('[v79 venue] '+n+'\n');const r={name:n};report.steps.push(r);r.observation=await f();r.status='passed';};
  const shot=n=>p.screenshot({path:path.join(opts.output,n+'.png')}),status=()=>p.evaluate(()=>window.__SOMA_VENUE79__.status());
  const go=k=>p.evaluate(k=>{const z=window.__SOMA_PLACES79__.zoneIdOf(k),w=window.__SOMA__.world.zones[z];if(!w.static)buildZone(w);window.__SOMA__.enterZone(z);},k);
  const ready=k=>p.waitForFunction(k=>{const s=window.__SOMA_VENUE79__.status();return s.ready&&s.kind===k;},k);
  const look=async(x,z,yaw,pitch=-.03,wait=1800)=>{await p.evaluate(([x,z,y,q])=>{const c=window.__SOMA__.camera;c.x=x;c.z=z;c.yaw=y;c.pitch=q;},[x,z,yaw,pitch]);await p.waitForTimeout(wait);};
  // Meets a guest: the camera follows the person until the game offers the prompt, then the real E key.
  const meet=async model=>{await p.waitForFunction(m=>{const S=window.__SOMA__,t=S.zone.actors.find(a=>a.places79Guest===m);if(!t)return false;
      for(const d of [1.4,1.8,1.1])for(let k=0;k<16;k++){const a=k/16*Math.PI*2,x=t.x+Math.sin(a)*d,z=t.z+Math.cos(a)*d;if(S.blockedIn(S.zone.id,x,z,.36))continue;S.camera.x=x;S.camera.z=z;S.camera.yaw=Math.atan2(t.x-x,t.z-z);S.camera.pitch=-.08;if(S.nearest()?.ref===t)return true;}return false;},model,{polling:400});
    await p.keyboard.press('e');await p.waitForFunction(()=>!!document.getElementById('dialogueTitle')?.textContent&&document.querySelector('#dialogueChoices button'));await p.waitForTimeout(900);
    return p.evaluate(()=>({title:document.getElementById('dialogueTitle').textContent,choices:[...document.querySelectorAll('#dialogueChoices button')].map(b=>b.textContent)}));};
  try{
    await step('boot',async()=>{await p.goto(opts.url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_VENUE79__);await p.click('#continueGame');await p.waitForFunction(()=>window.__SOMA__.zone?.static);await p.waitForTimeout(1500);
      const s=await status();assert(s.installed&&!s.ready);await p.evaluate(()=>window.__SOMA_VENUE79__.setQuality('basse'));return {gpu:s.gpu,software:s.software};});
    await step('room-changed-during-a-load',async()=>{await go('arcade');await p.waitForFunction(()=>window.__SOMA_VENUE79__.status().loading);await go('capture');await ready('capture');const s=await status();assert.deepEqual(s.errors,[]);assert.equal(s.people.length,12);return {kind:s.kind,people:s.people.map(q=>q.model),stats:s.stats};});
    await step('capture-guest-and-staff',async()=>{await look(0,11,Math.PI);await shot('01-capture');const names=await p.evaluate(()=>window.__SOMA_VENUE79__.guests('capture').length);assert.equal(names,5);
      const a=await meet('sweet-lolita');assert(a.choices.some(c=>/Demander un conseil — /.test(c)),JSON.stringify(a));await shot('02-dialogue-cliente');
      await p.locator('#dialogueChoices button',{hasText:'Demander un conseil'}).first().click();await p.waitForTimeout(600);const play=await p.locator('#dialogueChoices button',{hasText:/Jouer à /}).first();const label=await play.textContent();await play.click();
      await p.waitForFunction(()=>window.__SOMA_ARCADE79__.isOpen());const id=await p.evaluate(()=>window.__SOMA_ARCADE79__.inspect().id);assert.equal(id,'panisse-catcher');await p.evaluate(()=>{window.__SOMA_ARCADE79__.close();try{closeModals();}catch{}});
      const worn=()=>p.evaluate(()=>window.__SOMA_VENUE79__.dressed().find(q=>q.id==='venue79-gyaru')),before=await worn(),looks=[];
      for(let i=0;i<4;i++){await meet('gyaru');await p.locator('#dialogueChoices button',{hasText:'Proposer un autre style'}).click();await p.waitForTimeout(2200);assert.equal(await p.evaluate(()=>document.getElementById('dialogue').classList.contains('open')),false);const w=await worn();assert.equal(w.face,before.face);assert.equal(w.skin,null);looks.push([w.name,w.hair,w.dye?.name||null,w.extras.map(e=>e.kind)]);await shot('02-style-'+(i+1));}
      assert.equal(new Set(looks.map(String)).size,4,JSON.stringify(looks));const crowd=await p.evaluate(()=>window.__SOMA_VENUE79__.dressed().filter(q=>/visiteur/.test(q.id)).map(q=>[q.body,q.face,q.hair,q.name,q.dye.name]));assert.equal(new Set(crowd.map(c=>c[0]+c[3])).size,6);
      assert.deepEqual((await status()).errors,[]);
      const walker=await meet('ouji');await p.evaluate(()=>closeModals());return {first:a,play:label,walker,looks,crowd};});
    await step('arcade-room-demos-and-sound',async()=>{await go('arcade');await ready('arcade');await look(0,5,Math.PI,-.03,2500);await shot('03-arcade');
      const seen=new Set();let s;for(const [x,z,y] of [[0,-5,3.1],[-11,-6,3.4],[11,-6,2.9],[-14,-2,-1.57],[14,-2,1.57]]){await look(x,z,y,-.05,7000);/* images dessinées, pas secondes : la machine d'essai peut être lente */const f=(await status()).frames;await p.waitForFunction(f=>window.__SOMA_VENUE79__.status().frames>f+24,f,{timeout:120000});s=await status();for(const q of s.screens)if(q.demoFrames)seen.add(q.id);}
      assert(seen.size>=6,'demos '+[...seen]);assert.deepEqual(s.errors,[]);assert(s.sound.on&&Object.keys(s.sound.count).length>=2,JSON.stringify(s.sound));await shot('04-demos');return {demos:[...seen],posters:s.screens.filter(q=>q.bad).map(q=>q.id),sound:s.sound,stats:s.stats};});
    await step('quality-ladder-and-native-return',async()=>{const out={};await look(0,5,Math.PI,-.03,500);
      for(const q of ['native','basse','moyenne','haute']){await p.evaluate(q=>window.__SOMA_VENUE79__.setQuality(q),q);if(q!=='native'){await ready('arcade');const f=(await status()).frames;await p.waitForFunction(f=>window.__SOMA_VENUE79__.status().frames>f+10,f);}else await p.waitForTimeout(1500);
        const ms=await p.evaluate(()=>new Promise(done=>{const t=[];let l=performance.now();const f=n=>{t.push(n-l);l=n;if(t.length>9)done(t.slice(2).sort((a,b)=>a-b)[4]);else requestAnimationFrame(f);};requestAnimationFrame(f);}));
        const s=await status();assert.deepEqual(s.errors,[]);assert.equal(s.ready,q!=='native');out[q]=s.ready?{medianMs:Math.round(ms),triangles:s.stats.triangles,draws:s.stats.draws,targetBytes:s.stats.targetBytes}:{medianMs:Math.round(ms)};await shot('05-'+q);}
      assert(out.basse.targetBytes<out.moyenne.targetBytes&&out.moyenne.targetBytes<out.haute.targetBytes,JSON.stringify(out));
      await p.evaluate(()=>window.__SOMA_VENUE79__.setQuality('basse'));await ready('arcade');
      await p.keyboard.press('Escape');await p.waitForFunction(()=>document.getElementById('pause').classList.contains('open'));assert(await p.locator('#venue79-quality').isVisible());assert.equal(await p.locator('#venue79-quality').inputValue(),'basse');await shot('06-pause');await p.evaluate(()=>closeModals());return out;});
    await step('game-screen-effects',async()=>{const o={};for(const id of ['neon-blocks','port-defender','panisse-catcher']){await p.evaluate(id=>window.__SOMA_ARCADE79__.open(id),id);for(const a of ['setup','start'])await p.locator(`#arcade79 button[data-act="${a}"]`).first().click();
        await p.waitForTimeout(5500);const i=await p.evaluate(()=>window.__SOMA_ARCADE79__.inspect());assert.equal(i.id,id);assert(i.fx,'effects active');o[id]=i.fx;await shot('07-'+id);await p.evaluate(()=>{window.__SOMA_ARCADE79__.close();try{closeModals();}catch{}});}return o;});
    await step('leave-frees-the-gpu',async()=>{await p.evaluate(()=>{const z=Object.values(window.__SOMA__.world.zones).find(q=>q.v52District&&q.static);window.__SOMA__.enterZone(z.id);});await p.waitForFunction(()=>!window.__SOMA_VENUE79__.status().ready);await p.waitForTimeout(1500);const s=await status();assert.deepEqual(s.people,[]);assert.equal(s.sound.on,false);assert.deepEqual(s.errors,[]);await shot('08-rue');return {live:s.live};});
    assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.httpErrors,[]);report.passed=true;
  }catch(e){report.failure=String(e.stack||e);process.exitCode=1;try{await shot('failure');report.failureState=await status();}catch{}}
  finally{await fs.writeFile(path.join(opts.output,'report.json'),JSON.stringify(report,null,2));await browser.close();process.stderr.write(`[v79 venue] ${report.passed?'PASSED':'FAILED'} · ${opts.output}/report.json\n`);if(report.failure)process.stderr.write(report.failure.slice(0,1500)+'\n');}
})();
