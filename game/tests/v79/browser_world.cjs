#!/usr/bin/env node
'use strict';
// Browser check of the v79 living city (decisions 13, 14, 16, 17, 21): native installation, sector banner on
// entry, objective beacon at a real operation point (screenshot, HUD distance) cleared once the point is
// gone, a manual beacon measured in the picture, faction influence stepping on a really closed operation
// with the billboards pool and the price following, a squad patrol (non hostile, real service, hostile
// after provocation, fine, held back while the native police is deployed), a guard (identity, scan,
// summons then engagement on trespass, calm), an aquatic creature scanned from the quay, the Méduse
// disturbance, the Codex page and a real save/reload with the v37 saver.
// Usage: node tests/v79/browser_world.cjs [--url URL] [--output DIR]   (SOMA_TEST_GC_MS=2000 optional)
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8838/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-world'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}
const SQUAD_CELL='V52-MC-33',BRIEF_CELL='V52-MC-W06-S05',WORK_CELL='V52-MC-W06-S03',EXT_CELL='V52-MC-14';

(async()=>{
  const report={schema:'soma/browser-world/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL (SwiftShader); cells entered and camera placed by script; provocation simulated by lowering a unit’s integrity; the influence record is seeded close to a flip before the real closure of O01; scheduled arsenal events suppressed; not a human playthrough.']};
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
  const step=async(name,fn)=>{process.stderr.write('[v79 world] '+name+'\n');
    const row={name};report.steps.push(row);
    // A failed step is recorded and the run goes on, so one run reports every failing step; the run passes only if all do.
    try{row.observation=await fn();row.status='passed';return row.observation;}
    catch(e){row.status='failed';row.error=String(e.stack||e);try{await page.screenshot({path:path.join(opts.output,'failure-'+name+'.png')});await page.evaluate(()=>closeModals());}catch{}}};
  const shot=name=>page.screenshot({path:path.join(opts.output,name+'.png')});
  const A=(fn,arg)=>page.evaluate(fn,arg);
  const ready=async beforeContinue=>{
    await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_WORLD79__&&window.__SOMA_ARSENAL79__);
    if(beforeContinue)await beforeContinue();
    // Scheduled events are suppressed during the test (they would move prices, patrol checks and beacons).
    await A(()=>window.__SOMA_ARSENAL79__.forceEvent(null));
    await page.click('#continueGame');
    await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});
    await page.waitForTimeout(1200);
  };
  const enter=async cell=>{
    if(await A(()=>window.__SOMA__.zone?.v52CellId)!==cell){
      await A(()=>closeModals());
      assert(await A(c=>window.__SOMA_V54__.enter(c),cell),'cell entry '+cell);
      await page.waitForFunction(c=>window.__SOMA__.zone?.v52CellId===c&&window.__SOMA__.zone.static,cell);
    }
    await page.waitForTimeout(900);await A(()=>window.__SOMA_WORLD79__.tick());
  };
  const dialogue=()=>A(()=>({title:document.getElementById('dialogueTitle')?.textContent||'',
    text:[...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' | ').slice(0,1600),
    choices:[...document.querySelectorAll('#dialogueChoices button')].map(b=>b.textContent)}));
  const click=async text=>{await page.locator('#dialogueChoices button',{hasText:text}).first().click();await page.waitForTimeout(450);};
  const closeDialogue=()=>A(()=>closeModals());
  // Open a dialogue with the E key; if another interactable is nearer, fall back to the native dialogue owner (recorded).
  const talk=async(re,fallback,arg)=>{const title=()=>A(()=>document.getElementById('dialogueTitle')?.textContent||'');
    const prompt=await A(()=>window.__SOMA__.nearest?.()?.label||null);await page.keyboard.press('e');
    for(let i=0;i<12;i++){if(re.test(await title()))return {prompt,viaKey:true};await page.waitForTimeout(250);}
    await closeDialogue();await A(fallback,arg);await page.waitForTimeout(400);assert.match(await title(),re);return {prompt,viaKey:false};};
  // Camera on a free spot at one of the given distances from a target, looking at it.
  const placeNear=(t,dists,pitch=-.15)=>A(({t,dists,pitch})=>{const S=window.__SOMA__,z=S.zone,c=S.camera;
    for(const d of dists)for(let k=0;k<24;k++){const a=k/24*Math.PI*2,x=t.x+Math.sin(a)*d,y=t.z+Math.cos(a)*d;
      if(S.blockedIn(z.id,x,y,.36))continue;c.x=x;c.z=y;c.yaw=Math.atan2(t.x-x,t.z-y);c.pitch=pitch;return {x,z:y,d};}
    return null;},{t,dists,pitch});
  const world=()=>A(()=>{const X=window.__SOMA_WORLD79__,s=X.snapshot();return {snap:s,banner:X.banner(),units:X.units(),beacons:X.beacon.list(),
    hud:(e=>e&&!e.hidden?e.textContent:'')(document.getElementById('v79-world-hud'))};});
  const live=()=>A(()=>{const s=window.__SOMA__.state;return {credits:s.credits,health:s.health,heat:s.police?.heat||0,level:s.police?.level||0,day:Math.floor(s.city?.day||1),
    energy:v27Player()?.cyberdeck?.energy??null,observed:(window.__SOMA_WORKSHOP79__.record().observed||[]).slice(),rec:window.__SOMA_WORLD79__.record()};});
  // Operation helpers (same public path as the operations browser test).
  const point=async id=>{await page.waitForFunction(id=>window.__SOMA_OPERATIONS79__.points().some(p=>p.id===id),id,{timeout:60000});
    assert(await A(id=>window.__SOMA_OPERATIONS79__.interact(id),id),'point '+id);await page.waitForTimeout(450);return dialogue();};
  const validate=async(id,label)=>{const d=await point(id);assert(d.choices.some(c=>c.includes(label)),JSON.stringify(d));await click(label);return d;};
  // Share of magenta pixels (the test beacon colour) in the middle strip of a screenshot.
  const magenta=async()=>{const b64=(await page.screenshot()).toString('base64');
    return A(async b64=>{const img=await createImageBitmap(await (await fetch('data:image/png;base64,'+b64)).blob());
      const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;const c=cv.getContext('2d');c.drawImage(img,0,0);
      const d=c.getImageData(440,0,400,430).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]-d[i+1]>50&&d[i+2]-d[i+1]>50)n++;return n/(d.length/4);},b64);};
  try{
    let start;
    await step('boot-native-installation-and-first-banner',async()=>{
      let title;
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});
      await ready(async()=>{await page.waitForTimeout(1500);title=await A(()=>{const X=window.__SOMA_WORLD79__;X.tick();
        return {banner:X.banner(),boot:document.getElementById('boot')?.classList.contains('open'),el:document.getElementById('v79-world-banner')?.hidden??true};});});
      assert.equal(title.boot,true);assert.equal(title.banner,null,'no banner on the title screen');assert.equal(title.el,true);
      await A(()=>window.__SOMA_WORLD79__.tick());
      const w=await world();start=await live();
      assert.equal(w.snap.newPersistenceDomain,false);assert.equal(w.snap.colliders,0);assert.deepEqual(w.snap.errors,[]);
      for(const k of ['robot','nearest','object','codex','canon','bestiary','draw','billboards'])assert.equal(w.snap.installed[k],true,k);
      assert(w.banner&&/^SECTEUR · /.test(w.banner.title),'banner raised on arrival, after the title screen');
      const dom=await A(()=>document.getElementById('v79-world-banner').textContent);
      assert.match(dom,/SECTEUR · /);assert.match(dom,/Tension \d+ · Confiance \d+ · Contrôle \d+ · Accès \d+ · Disponibilité \d+/);
      await shot('banner-arrival');
      const keys=await A(()=>Object.keys(localStorage).filter(k=>/world79/i.test(k)));assert.deepEqual(keys,[],'no storage key');
      return {title,installed:w.snap.installed,cell:w.snap.cell,sector:w.snap.sector,banner:w.banner,billboardsKey:w.snap.billboardsKey};
    });
    await step('banner-on-sector-entry',async()=>{
      await page.waitForFunction(()=>!window.__SOMA_WORLD79__.banner()?.visible,null,{timeout:120000});
      const before=await world();
      // Observed inside the page: the moment the banner is really displayed on entry, with its layout.
      await A(()=>{window.__w79banner=null;const e=document.getElementById('v79-world-banner');
        new MutationObserver(()=>{if(e.hidden||window.__w79banner)return;const r=e.getBoundingClientRect(),c=getComputedStyle(e);
          window.__w79banner={rect:[r.left,r.top,r.width,r.height].map(Math.round),position:c.position,z:c.zIndex,display:c.display,text:e.textContent,cell:window.__SOMA__.zone?.v52CellId};})
          .observe(e,{attributes:true,attributeFilter:['hidden']});});
      await enter(BRIEF_CELL);
      await page.waitForFunction(()=>window.__w79banner,null,{timeout:60000});
      const box=await A(()=>window.__w79banner);
      assert(box.position==='fixed'&&box.display==='flex'&&box.rect[2]>200&&box.rect[1]>=100&&box.rect[1]<400,'banner displayed on entry: '+JSON.stringify(box));
      assert.equal(box.cell,BRIEF_CELL);assert.match(box.text,/SECTEUR · Corniche Haute/);
      const w=await world();assert.equal(w.snap.sector,'corniche');assert.notEqual(before.snap.sector,'corniche');
      assert.equal(w.banner.title,'SECTEUR · Corniche Haute');
      assert.match(w.banner.dominant,/Directoire Euromed domine/);assert.match(w.banner.indices,/Contrôle 50/);
      const dom=await A(()=>document.getElementById('v79-world-banner').textContent);assert.match(dom,/Corniche Haute/);
      await A(()=>window.__SOMA_WORLD79__.showBanner());await shot('banner-sector-entry'); // re-raised for the picture: the 8 s may be over under the software renderer
      await page.waitForFunction(()=>!window.__SOMA_WORLD79__.banner()?.visible,null,{timeout:120000});
      return {from:before.snap.sector,banner:w.banner,box};
    });
    await step('beacon-at-operation-point-then-cleared',async()=>{
      const pt=await A(()=>window.__SOMA_OPERATIONS79__.points().find(p=>p.id==='ops79-brief-O01'));assert(pt,'O01 briefing point');
      const w=await world(),b=w.beacons.find(x=>x.id==='ops:ops79-brief-O01');
      assert(b,'beacon at the briefing point');assert.equal(b.x,pt.x);assert.equal(b.z,pt.z);
      const placed=await A(t=>{const S=window.__SOMA__,z=S.zone,c=S.camera;
        for(const d of [26,20,32,14,10])for(let k=0;k<32;k++){const a=k/32*Math.PI*2,x=t.x+Math.sin(a)*d,y=t.z+Math.cos(a)*d;
          if(S.blockedIn(z.id,x,y,.36)||lineBlocked(x,y,t.x,t.z))continue;c.x=x;c.z=y;c.yaw=Math.atan2(t.x-x,t.z-y);c.pitch=.22;return {x,z:y,d};}
        return null;},pt);
      assert(placed,'free spot with a clear line to the point');
      await page.waitForTimeout(1500);await A(()=>window.__SOMA_WORLD79__.tick());
      const seen=await world();await shot('beacon-operation');
      assert(seen.snap.drawn.beacons>=1,'beacon drawn by the sign pass');
      assert.match(seen.hud,/^Balise · O01 · briefing · \d+ m$/);assert(Math.abs(Number(seen.hud.match(/(\d+) m$/)[1])-placed.d)<=1,'HUD distance');
      // Accepting the operation removes its briefing point: the beacon goes with it.
      await placeNear(pt,[1.6,2,1.2]);await page.waitForTimeout(600);
      const d=await point('ops79-brief-O01');assert(d.choices.some(c=>/Préparer — Enquête/.test(c)),JSON.stringify(d));
      await click('Préparer — Enquête');await closeDialogue();
      await page.waitForFunction(()=>!window.__SOMA_WORLD79__.beacon.list().some(b=>b.id==='ops:ops79-brief-O01'),null,{timeout:15000});
      const after=await world();
      // Manual beacon through the public API, measured in the picture, then cleared.
      const target=await A(()=>{const S=window.__SOMA__,c=S.camera,z=S.zone;
        for(let k=0;k<24;k++){const a=k/24*Math.PI*2;let ok=true;for(let d=1;d<=14&&ok;d+=1)ok=!S.blockedIn(z.id,c.x+Math.sin(a)*d,c.z+Math.cos(a)*d,.3);
          if(ok){c.yaw=a;c.pitch=.25;return {x:c.x+Math.sin(a)*13,z:c.z+Math.cos(a)*13};}}return null;});
      assert(target,'clear line for the manual beacon');
      await page.waitForTimeout(1200);const base=await magenta();
      assert.equal(await A(t=>window.__SOMA_WORLD79__.beacon.set('test:manual',{x:t.x,z:t.z,color:[1,0,1],label:'Repère de test'}),target),true);
      assert.equal(await A(()=>window.__SOMA_WORLD79__.beacon.set('bad id',{x:0,z:0})),false);
      await page.waitForTimeout(1500);const lit=await magenta();await shot('beacon-manual');
      const hud=(await world()).hud;assert.match(hud,/Balise · /);
      assert.equal(await A(()=>window.__SOMA_WORLD79__.beacon.clear('test:manual')),true);
      await page.waitForTimeout(1500);const off=await magenta();await shot('beacon-cleared');
      assert(lit>base+.02&&lit>off+.02,`beacon column visible in the picture: ${base} ${lit} ${off}`);
      assert.equal(await A(()=>window.__SOMA_WORLD79__.beacon.list().some(b=>b.id==='test:manual')),false);
      const colliders=await A(()=>window.__SOMA__.zone.colliders.filter(c=>/world79|beacon/i.test(String(c.tag||c.id||''))).length);assert.equal(colliders,0);
      return {point:pt,placed,hud:seen.hud,drawn:seen.snap.drawn,afterAccept:after.beacons.map(b=>b.id),magenta:{base,lit,off}};
    });
    await step('influence-steps-on-closed-operation-billboards-and-price-follow',async()=>{
      // Seed: a record close to a flip (as an advanced save would hold) and a strong NULL reputation.
      const seeded=await A(()=>{const s=window.__SOMA__.state,X=window.__SOMA_WORLD79__;s.reputation.station=10;
        s.flags.world79={...X.record(),inf:{corniche:{corniche:30,station:46}}};X.tick();
        const B=window.__SOMA_BILLBOARDS79__.cells(),cell=window.__SOMA__.zone.v52CellId;
        return {rec:X.record(),dom:X.dominantOf(X.record(),'corniche'),pool:B[cell]?.pool||null,images:B[cell]?.images||null,price:X.priceFor('corniche'),ops:window.__SOMA_OPERATIONS79__.priceFor('corniche')};});
      assert.equal(seeded.dom,'corniche');assert.equal(seeded.pool,'world79-corniche','panels of the home faction');assert.equal(seeded.price,1,'no territory shift under the home faction');
      await enter(WORK_CELL);
      const stepBeacon=(await world()).beacons.find(b=>b.id==='ops:ops79-step-O01-0');assert(stepBeacon,'beacon moved to the tracked step');
      await validate('ops79-step-O01-0','Valider l’insertion');await validate('ops79-step-O01-1','Valider l’exploration');
      await point('ops79-step-O01-2');await click('service autorisé');
      await page.waitForFunction(()=>/CHOIX/.test([...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' ')));
      await click('Accord collectif');
      const mid=await A(()=>window.__SOMA_WORLD79__.record());assert.deepEqual(mid.closed,[],'no step before the closure');assert.equal(mid.inf.corniche.station,46);
      await enter(EXT_CELL);
      await validate('ops79-step-O01-3','Valider l’extraction');
      await page.waitForFunction(()=>/BILAN/.test([...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' ')));
      await click('Clore l’opération');await page.waitForTimeout(400);await closeDialogue();
      await page.waitForFunction(()=>window.__SOMA_WORLD79__.record().closed.includes('O01'),null,{timeout:15000});
      await A(()=>window.__SOMA_WORLD79__.tick());
      const o=await A(()=>{const X=window.__SOMA_WORLD79__,r=X.record(),B=window.__SOMA_BILLBOARDS79__.cells(),cells=[...window.__SOMA_V52__.zones().keys()];
        const cor=X.cellsOfSector('corniche',cells),other=X.cellsOfSector('port',cells);
        return {rec:r,dom:X.dominantOf(r,'corniche'),changes:X.snapshot().changes,pools:[...new Set(cor.map(c=>B[c]?.pool).filter(p=>/^world79-/.test(p||'')))],portPools:[...new Set(other.map(c=>B[c]?.pool).filter(Boolean))],
          cells:cor.length,images:B[cor[0]]?.images,factions:(B[cor[0]]?.images||[]).map(i=>window.__SOMA_BILLBOARDS79__.FACTION[i]),
          price:X.priceFor('corniche'),ops:window.__SOMA_OPERATIONS79__.priceFor('corniche'),errors:X.snapshot().errors};});
      assert.deepEqual(o.rec.closed,['O01']);
      assert(o.rec.inf.corniche.station>46&&o.rec.inf.corniche.station<=46+8,'one bounded step for NULL');assert(o.rec.inf.corniche.corniche<=30+8);
      assert.equal(o.dom,'station','Cellule NULL takes the Corniche');assert.deepEqual(o.changes,[{sector:'corniche',from:'corniche',to:'station'}]);
      assert.deepEqual(o.pools,['world79-station'],'every Corniche cell follows the dominant faction');assert(o.factions.length&&o.factions.every(f=>f==='Cellule NULL'),JSON.stringify(o.factions));
      assert(o.portPools.every(p=>p!=='world79-station'),'other sectors unchanged');
      assert(Math.abs(o.price*o.ops-1)<=.1+1e-9,'shared ±10 % cap');assert.notEqual(o.price,1,'territory shift applies under a foreign dominant faction');
      assert.deepEqual(o.errors,[]);
      // The same closure never steps twice; the vendor price goes through the native v27 owner.
      const again=await A(()=>{const X=window.__SOMA_WORLD79__;X.tick();X.tick();const keep=window.v27ShopContext;
        window.v27ShopContext=()=>({district:'corniche'});const p=v27Price(1000);window.v27ShopContext=()=>({district:'port'});const q=v27Price(1000);window.v27ShopContext=keep;
        return {rec:X.record(),corniche:p,port:q};});
      assert.deepEqual(again.rec.inf,o.rec.inf);assert.notEqual(again.corniche,again.port,'price hook reads the vendor sector');
      await enter(BRIEF_CELL);await page.waitForTimeout(600);
      const w=await world();assert.match(w.banner.dominant,/Cellule NULL domine \(secteur disputé à Directoire Euromed\)/);
      const panels=await A(()=>window.__SOMA_BILLBOARDS79__.list().map(b=>[b.image||b.baseImage,b.faction]));
      await shot('influence-corniche-null');
      return {seeded,after:o,again,banner:w.banner,panels:panels.slice(0,6)};
    });
    let squad;
    await step('squad-patrol-non-hostile-with-real-service',async()=>{
      const cell=await A(first=>{const X=window.__SOMA_WORLD79__,O=window.__SOMA_OPERATIONS79__,day=Math.floor(window.__SOMA__.state.city?.day||1);
        const plan=c=>X.squadPlan({cell:c,day,control:O.sectorIndices(O.record(),X.sectorOfCell(c)).controle,water:false,site:false});
        return [first,...window.__SOMA_V52__.zones().keys()].find(c=>X.sectorOfCell(c)==='port'&&plan(c).some(q=>!q.static))||null;},SQUAD_CELL);
      assert(cell,'a patrol planned in the port sector today');
      await enter(cell);
      const w=await world();squad=w.units.filter(u=>u.type==='squad');
      assert(squad.length>=2,'a squad patrols this cell today: '+JSON.stringify(w.units));
      for(const u of squad){assert.equal(u.hostile,false);assert.equal(u.police,false);assert.equal(u.dispatch,false);assert.equal(u.kind,'security');}
      const lead=squad.find(u=>u.index===0),before=await live();
      const placed=await placeNear(lead,[5,6,4,7]);assert(placed,'spot near the patrol');
      await page.waitForTimeout(5000);
      const later=(await world()).units.find(u=>u.id===lead.id),mid=await live();
      assert.equal(later.hostile,false);assert.equal(mid.health,before.health,'the patrol never attacks unprovoked');assert.equal(mid.heat,before.heat,'no arrest, no heat');
      const moved=Math.hypot(later.x-lead.x,later.z-lead.z);if(!lead.static)assert(moved>.05,'the patrol walks: '+moved);
      // Talk with the E key, then use the squad's real service.
      const near=await placeNear(later,[2.2,1.8,2.6]);assert(near);await page.waitForTimeout(700);
      const how=await talk(/^Escouade /,id=>robotDialogue(window.__SOMA__.zone.robots.find(r=>r.id===id)),lead.id),prompt=how;
      const d=await dialogue();await shot('squad-dialogue');
      assert.match(d.text,/Proposition de jeu/);assert.match(d.text,/Moral : /);assert(d.choices.length>=2&&d.choices.some(c=>/Laisser/i.test(c)),JSON.stringify(d.choices));
      const type=lead.squad,label=d.choices[0];await click(label);
      const after=await live();let effect;
      if(type==='escorte'){assert.equal(after.credits,mid.credits-20);assert.equal(after.rec.pass,after.day);effect='pass';}
      else if(type==='medicale'){effect='heal';assert(after.credits<=mid.credits);}
      else effect=type;
      const twice=await A(t=>window.__SOMA_WORLD79__.squadService(t),type);
      if(type==='escorte')assert.equal(twice.ok,false,'pass already valid today');
      assert.equal((await live()).credits,after.credits,'no second charge');
      return {cell,squad:squad.map(u=>[u.id,u.squad,u.index]),placed,moved,prompt,dialogue:d,service:{label,effect,credits:[mid.credits,after.credits]},twice};
    });
    await step('squad-hostile-after-provocation-then-fine-and-police-priority',async()=>{
      const lead=squad.find(u=>u.index===0),before=await live();
      await placeNear((await world()).units.find(u=>u.id===lead.id),[9,10,8,12]);
      // Provocation: the unit loses integrity (what the native shot does to a security robot).
      await A(id=>{const q=window.__SOMA__.zone.robots.find(r=>r.id===id);q.health-=12;window.__SOMA_WORLD79__.tick();},lead.id);
      const w=await world(),mates=w.units.filter(u=>u.sid===lead.sid);
      assert(mates.length>=2&&mates.every(u=>u.hostile),'the whole squad turns hostile');assert(w.snap.provoked.includes(lead.sid));
      assert(mates.every(u=>!u.police&&!u.dispatch),'still not police units');
      await shot('squad-hostile');
      const d=await A(id=>{robotDialogue(window.__SOMA__.zone.robots.find(r=>r.id===id));return document.getElementById('dialogueTitle')?.textContent;},lead.id);
      const dl=await dialogue();assert(dl.choices.some(c=>/Déposer les armes et payer l’amende \(40 CR\)/.test(c)),JSON.stringify(dl));
      const pre=await live();await click('Déposer les armes');await closeDialogue();await A(()=>window.__SOMA_WORLD79__.tick());
      const calm=await world(),post=await live();
      assert.equal(post.credits,pre.credits-40);assert(calm.units.filter(u=>u.sid===lead.sid).every(u=>!u.hostile),'fine paid: back to patrol');
      assert.equal((await A(s=>window.__SOMA_WORLD79__.surrender(s),lead.sid)).ok,false,'no second fine');
      // Wanted player: hostile without provocation; and the world never adds units while the native police is out.
      const wanted=await A(()=>{const s=window.__SOMA__.state;let h=5;while(policeLevelFromHeat(h)<2&&h<100)h+=5;s.police.heat=h;s.police.level=policeLevelFromHeat(h);window.__SOMA_WORLD79__.tick();
        return {level:s.police.level,units:window.__SOMA_WORLD79__.units().map(u=>[u.id,u.hostile,u.type])};});
      assert(wanted.level>=2,'wanted level '+wanted.level);assert(wanted.units.filter(u=>u[2]==='squad').every(u=>u[1]===true));
      const held=await A(()=>{const z=window.__SOMA__.zone,X=window.__SOMA_WORLD79__,n=z.robots.length;z.robots=z.robots.filter(r=>!r.world79);X.tick();
        return {removed:n-z.robots.length,units:X.units().length,heldBack:X.snapshot().heldBack,native:z.robots.filter(r=>r.police||r.dispatch).length};});
      assert.equal(held.units,0,'no world unit spawned while the police level is above zero');assert(held.heldBack>=2);
      const cleared=await A(()=>{window.__SOMA__.clearPolice();const s=window.__SOMA__.state;window.__SOMA_WORLD79__.tick();
        return {level:s.police.level||0,units:window.__SOMA_WORLD79__.units().map(u=>[u.id,u.hostile])};});
      assert.equal(cleared.level,0);assert(cleared.units.length>=2&&cleared.units.every(u=>!u[1]),'patrol back, non hostile, once the alert is over');
      return {title:d,provoked:w.snap.provoked,fine:[pre.credits,post.credits],health:[before.health,post.health],wanted,held,cleared};
    });
    await step('guard-cerbere-identity-and-scan',async()=>{
      await enter('V52-MC-W03-N06');
      const w=await world(),gd=w.units.find(u=>u.type==='guard');
      assert(gd&&gd.beast==='B03','Cerbère Euromed at the seat: '+JSON.stringify(w.units));assert.equal(gd.hostile,false);assert.equal(gd.police,false);
      const before=await live();assert(!before.observed.includes('B03'));
      // The escort pass (if bought above) would clear summonses for the day: remove it to test identity and trespass.
      await A(()=>{const s=window.__SOMA__.state;s.flags.world79={...window.__SOMA_WORLD79__.record(),pass:0};const p=v27Player();if(p?.cyberdeck)p.cyberdeck.energy=Math.max(p.cyberdeck.energy,40);});
      const placed=await placeNear(gd,[2.4,2,2.8]);assert(placed);await page.waitForTimeout(700);
      const prompt=await talk(/Cerbère/,id=>robotDialogue(window.__SOMA__.zone.robots.find(r=>r.id===id)),gd.id);
      const d=await dialogue();assert.match(d.text,/Défensif/);assert.match(d.text,/Non observé/);
      await click('Présenter son identité');await page.waitForTimeout(300);
      await click('Scanner');await page.waitForTimeout(400);
      const d2=await dialogue();await shot('guard-cerbere');assert.match(d2.text,/Fiche complétée/);
      await closeDialogue();
      const after=await live();assert(after.observed.includes('B03'),'bestiary entry observed through the workshop owner');
      // Identified: standing inside the perimeter in plain sight never escalates.
      await A(g=>{const c=window.__SOMA__.camera;c.x=g.homeX+Math.sin(g.heading)*3;c.z=g.homeZ+Math.cos(g.heading)*3;},gd);
      await page.waitForTimeout(12500);
      const calm=(await world()).units.find(u=>u.id===gd.id);assert.equal(calm.hostile,false);
      const codex=await A(()=>window.__SOMA_WORKSHOP79__.worldEncounters?.());
      return {guard:gd,prompt,dialogue:d,after:d2.text.slice(0,300),energy:[before.energy,after.energy],encounters:codex};
    });
    await step('guard-sentinelle-summons-then-engages-on-trespass-then-calms',async()=>{
      await enter('V52-MC-W01-S03');
      const w=await world(),gd=w.units.find(u=>u.type==='guard');
      assert(gd&&gd.beast==='B04','Sentinelle at the courthouse cell: '+JSON.stringify(w.units));assert.equal(gd.hostile,false);
      // Behind the guard, inside the perimeter: not seen, no summons.
      await A(g=>{const c=window.__SOMA__.camera,h=window.__SOMA__.zone.robots.find(r=>r.id===g.id).world79.base;c.x=g.homeX-Math.sin(h)*4;c.z=g.homeZ-Math.cos(h)*4;},gd);
      await page.waitForTimeout(3000);
      const unseen=(await world()).units.find(u=>u.id===gd.id);assert.equal(unseen.hostile,false);
      // Leave the perimeter first: a glimpse during the approach must not start the 10 s summons before the timed entry.
      await A(g=>{const S=window.__SOMA__,c=S.camera,z=S.zone;for(let k=0;k<48;k++){const a=k/48*Math.PI*2;for(const d of [20,26,16]){const x=g.homeX+Math.sin(a)*d,y=g.homeZ+Math.cos(a)*d;
        if(Math.abs(x)<z.w/2-4&&Math.abs(y)<z.h/2-4&&!S.blockedIn(z.id,x,y,.36)){c.x=x;c.z=y;return;}}}},gd);
      await page.waitForTimeout(1500);
      const spot=await A(g=>{const S=window.__SOMA__,c=S.camera,h=S.zone.robots.find(r=>r.id===g.id).world79.base;
        for(const d of [4,3,5,2.2])for(const o of [0,.3,-.3]){const x=g.homeX+Math.sin(h+o)*d,z=g.homeZ+Math.cos(h+o)*d;if(!S.blockedIn(S.zone.id,x,z,.36)&&!lineBlocked(g.homeX,g.homeZ,x,z)){c.x=x;c.z=z;c.yaw=h+o+Math.PI;window.__w79t0=performance.now();return {x,z,d};}}return null;},gd);
      assert(spot,'free spot in front of the guard');
      // Timed inside the page, from the moment the player stepped in front of the guard (the harness clock is unreliable under the software renderer).
      await A(id=>{const t0=window.__w79t0;window.__w79probe={t0,first:null,samples:0};
        window.__w79probe.timer=setInterval(()=>{const P=window.__w79probe;P.samples++;
          if(P.first==null&&window.__SOMA_WORLD79__.units().find(u=>u.id===id)?.hostile){P.first=performance.now();clearInterval(P.timer);}},100);},gd.id);
      await page.waitForFunction(()=>window.__w79probe.first!=null,null,{timeout:60000});
      const waited=await A(()=>(window.__w79probe.first-window.__w79probe.t0)/1000);
      assert(waited>=9.9&&waited<90,'summons first, engagement only after the 10 s delay: '+waited);
      const hot=await world();await shot('guard-sentinelle-engaged');assert(hot.snap.provoked.includes(gd.sid));
      // Leaving the perimeter far away ends the engagement.
      const away=await A(g=>{const S=window.__SOMA__,c=S.camera,z=S.zone;for(let k=0;k<48;k++){const a=k/48*Math.PI*2;for(const d of [60,52,75]){const x=g.homeX+Math.sin(a)*d,y=g.homeZ+Math.cos(a)*d;
        if(Math.abs(x)<z.w/2-4&&Math.abs(y)<z.h/2-4&&!S.blockedIn(z.id,x,y,.36)){c.x=x;c.z=y;return {x,z:y,d};}}}return null;},gd);
      assert(away,'spot outside the perimeter');
      await page.waitForFunction(id=>window.__SOMA_WORLD79__.units().find(u=>u.id===id)?.hostile===false,gd.id,{timeout:20000});
      return {guard:gd,spot,waited,away};
    });
    await step('aquatic-creature-scanned-from-the-quay-and-meduse-disturbance',async()=>{
      await enter('V52-MC-42');
      const aq=await A(()=>window.__SOMA_WORLD79__.aquatics());assert.equal(aq.length,1);assert.equal(aq[0].beast,'B06');
      const o=await A(()=>{const z=window.__SOMA__.zone,S=window.__SOMA__,q=window.__SOMA_WORLD79__.aquatics()[0];
        return {water:S.blockedIn(z.id,q.x,q.z,.3),landFree:!S.blockedIn(z.id,q.land.x,q.land.z,.4),point:z.interactables.find(i=>i.type==='world79Aqua')};});
      assert.equal(o.water,true,'the creature is in the water, out of reach');assert.equal(o.landFree,true);assert(o.point,'observation point on the quay');
      await A(q=>{const c=window.__SOMA__.camera;c.x=q.land.x;c.z=q.land.z;c.yaw=Math.atan2(q.x-q.land.x,q.z-q.land.z);c.pitch=-.3;
        const p=v27Player();if(p?.cyberdeck)p.cyberdeck.energy=Math.max(p.cyberdeck.energy,40);},aq[0]);
      await page.waitForTimeout(1500);
      assert.match(o.point.label,/^Scanner — .* \(dans l’eau\)$/);
      const drawn=(await world()).snap.drawn;assert(drawn.creatures>=1,'creature drawn');await shot('aquatic-raie');
      const before=await live();assert(!before.observed.includes('B06'));
      const prompt=await talk(/Raie/,()=>objectDialogue(window.__SOMA__.zone.interactables.find(i=>i.type==='world79Aqua')));
      const d=await dialogue();assert.match(d.text,/hors d’atteinte, sans collision/);
      await click('Scanner');await page.waitForTimeout(400);const d2=await dialogue();await shot('aquatic-scan');await closeDialogue();
      const after=await live();assert(after.observed.includes('B06'));assert.match(d2.text,/Fiche complétée/);
      const e=(await live()).energy;assert.equal((await A(()=>window.__SOMA_WORLD79__.scan('B06'))).ok,false,'observed once');assert((await live()).energy>=e,'no second energy cost');
      assert(!d2.choices.some(c=>/Scanner/.test(c)),'no scan offered once observed: '+JSON.stringify(d2.choices));
      // Méduse relais: defensive network disturbance near its mooring only, bounded.
      await enter('V52-MC-41');
      const j=(await A(()=>window.__SOMA_WORLD79__.aquatics())).find(q=>q.beast==='B14');assert(j,'Méduse relais in its quay cell');
      const far=await A(()=>{const p=v27Player();p.cyberdeck.energy=Math.max(p.cyberdeck.energy,40);return p.cyberdeck.energy;});
      await page.waitForTimeout(1500);const e0=(await live()).energy;
      await A(q=>{const c=window.__SOMA__.camera;c.x=q.land.x;c.z=q.land.z;c.yaw=Math.atan2(q.x-q.land.x,q.z-q.land.z);c.pitch=-.3;},j);
      await page.waitForTimeout(4500);const e1=(await live()).energy;await shot('aquatic-meduse');
      assert(e1<e0&&e0-e1<=6+1e-6,`bounded drain near the Méduse: ${e0} -> ${e1}`);
      await page.waitForTimeout(2500);const e2=(await live()).energy;assert(e2>=e1-1,'no further drain once the bound is reached');
      return {ray:aq[0],prompt,dialogue:d,scan:d2.text.slice(0,300),jelly:j,energy:{far,e0,e1,e2},drawn};
    });
    await step('codex-territories-and-canon',async()=>{
      const o=await A(()=>{const C=window.__SOMA_CODEX79__;C.open?.('territoires');const el=document.getElementById('v79-codex');
        const text=el?el.textContent:'';return {pages:C.pages(),text:text.slice(0,2500),rows:el?el.querySelectorAll('.wd-table tr').length:0,
          canon:window.__SOMA_BIBLE79__.canonSections()};});
      assert(o.pages.includes('territoires'));assert(o.canon.includes('monde-vivant'),'canon section registered');assert(o.rows>9,'territory table');
      {assert.match(o.text,/Territoires · influence des factions/);assert.match(o.text,/Corniche Haute/);assert.match(o.text,/Cellule NULL/);await shot('codex-territoires');}
      await A(()=>{window.__SOMA_CODEX79__.close?.();closeModals();});
      return o;
    });
    await step('save-reload-keeps-record-resets-ephemeral',async()=>{
      const before=await live();
      const st=await A(()=>{window.__SOMA_V37_SAVE__.flush();return window.__SOMA_V37_SAVE__.getStatus();});assert.equal(st.blocked,false);
      await page.reload({waitUntil:'domcontentloaded'});await ready();await A(()=>window.__SOMA_WORLD79__.tick());
      const after=await live(),w=await world();
      assert.deepEqual(after.rec,before.rec,'state.flags.world79 restored by the native save');
      assert.equal(after.rec.dom.corniche,'station');assert.deepEqual(after.rec.closed,['O01']);
      assert.deepEqual(w.snap.provoked,[],'provocations are ephemeral');assert(w.units.every(u=>!u.hostile));
      assert(after.observed.includes('B03')&&after.observed.includes('B06'));
      const pools=await A(()=>{const X=window.__SOMA_WORLD79__,B=window.__SOMA_BILLBOARDS79__.cells();return [...new Set(X.cellsOfSector('corniche',[...window.__SOMA_V52__.zones().keys()]).map(c=>B[c]?.pool).filter(p=>/^world79-/.test(p||'')))];});
      assert.deepEqual(pools,['world79-station'],'panels follow the restored dominance');
      assert.deepEqual(w.snap.errors,[]);
      return {rec:after.rec,pools,credits:[start.credits,after.credits]};
    });
    assert.deepEqual(report.pageErrors,[]);
    const failed=report.steps.filter(s=>s.status!=='passed');assert.equal(failed.length,0,failed.map(s=>s.name+': '+s.error).join('\n'));
    report.passed=true;
  }catch(e){report.error=String(e.stack||e);try{await shot('failure');}catch{}}
  finally{
    await fs.writeFile(path.join(opts.output,'report.json'),JSON.stringify(report,null,1));
    await browser.close();
    process.stdout.write(JSON.stringify({passed:report.passed,steps:report.steps.map(s=>[s.name,s.status||'failed',s.error?s.error.slice(0,700):undefined]),error:report.error||null,pageErrors:report.pageErrors.slice(0,5)},null,1)+'\n');
    process.exit(report.passed?0:1);
  }
})();
