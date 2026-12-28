#!/usr/bin/env node
'use strict';
// Browser check of the v79 arsenal (bible catalogues): native installation before the v37 load,
// a bible weapon bought at the armory, equipped through the v29 loadout, a real shot through the
// native shoot() with the converted damage and v30 wear, protections (v27 items, no stacking),
// outfits bought at a Velours counter and worn (wardrobe screen), forced dynamic events producing
// their real effect then returning to normal (blackout, mistral, strike, outage, rescue paid once,
// licence check), Codex pages and manufacturers, then a real save/reload with the v37 saver.
// Usage: node tests/v79/browser_arsenal.cjs [--url URL] [--output DIR]   (SOMA_TEST_GC_MS=2000 optional)
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8838/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-arsenal'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}
const WEAPON='bx-silex';

(async()=>{
  const report={schema:'soma/browser-arsenal/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL (SwiftShader); zones entered and camera/target placed by script; events forced by the test API; not a human playthrough.']};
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
  const step=async(name,fn)=>{process.stderr.write('[v79 arsenal] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  const shot=name=>page.screenshot({path:path.join(opts.output,name+'.png')});
  const ready=async()=>{
    await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_ARSENAL79__);
    await page.click('#continueGame');
    await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});
    await page.waitForTimeout(1200);
    // Scheduled events are suppressed during the test; each event step forces its own.
    await page.evaluate(()=>window.__SOMA_ARSENAL79__.forceEvent(null));
  };
  const zoneTo=async id=>{
    const ok=await page.evaluate(id=>{closeModals();if(window.__SOMA__.zone?.v52District)window.__SOMA_CYBER79__?.enterCyberspace();return enterZone(id)!==false;},id);
    assert(ok,'enter '+id);await page.waitForFunction(id=>window.__SOMA__.zone?.id===id,id);await page.waitForTimeout(800);
  };
  const dialogue=()=>page.evaluate(()=>({title:document.getElementById('dialogueTitle')?.textContent||'',
    text:[...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' | ').slice(0,1200),
    choices:[...document.querySelectorAll('#dialogueChoices button')].map(b=>b.textContent),card:document.getElementById('v79-arsenal-card')?.textContent||null}));
  const click=async text=>{await page.locator('#dialogueChoices button',{hasText:text}).first().click();await page.waitForTimeout(350);};
  const A=(expr,arg)=>page.evaluate(expr,arg);
  try{
    await step('boot-native-installation',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});await ready();
      const o=await A(()=>{const X=window.__SOMA_ARSENAL79__,s=X.snapshot();
        return {snap:s,bx:WEAPONS.filter(w=>w.id.startsWith('bx-')).length,alt:X.ALT_DEFS.filter(d=>WEAPONS.some(w=>w.id===d.id)).length,total:WEAPONS.length,
          v30:X.WEAPON_DEFS.every(w=>window.__SOMA_V30__.weapons.includes(w.name)),
          equipment:X.PROTECTION_IDS.concat(X.DEVICE_DEFS.map(d=>d.id)).every(id=>V27_EQUIPMENT[id]&&V27_EQUIPMENT_IDS.has(id)),
          boat:VEHICLE_MODELS.boat.map(r=>r[1]),brands:Object.keys(VEHICLE_BRANDS).filter(b=>X.BRAND_DEFS[b]).length,
          groups:window.__SOMA_CODEX79__.groups().map(g=>g.id),pages:window.__SOMA_CODEX79__.pages()};});
      assert.equal(o.snap.newPersistenceDomain,false);assert.deepEqual(o.snap.errors,[]);
      for(const k of ['weapons','equipment','vehicles','material','object','codex','canon','netrun'])assert.equal(o.snap.installed[k],true,k);
      assert.equal(o.bx,21);assert.equal(o.alt,12);assert.equal(o.total,47);assert.equal(o.v30,true);assert.equal(o.equipment,true);
      assert(o.boat.includes('Darse S1'));assert.equal(o.brands,10);assert(o.groups.includes('fabricants'));
      for(const p of ['arsenal-armes','arsenal-vehicules','arsenal-garde-robe','arsenal-evenements','arsenal-escouades','arsenal-styles','arsenal-corps','arsenal-builds'])assert(o.pages.includes(p),p);
      return o;
    });
    await step('bible-vehicles-in-the-city',async()=>{
      const o=await A(()=>{const names=new Set(window.__SOMA_ARSENAL79__.BIBLE_VEHICLES.map(v=>v.name)),z=window.__SOMA__.zone;
        const all=(z.vehicles||[]).map(v=>v.model);return {cell:z.v52CellId,vehicles:all.length,bible:all.filter(m=>names.has(m))};});
      return o; // informative: a given cell may hold no bible model
    });
    await step('buy-equip-bible-weapon-at-armory',async()=>{
      await zoneTo('v27-shop-armory');
      const o=await A(id=>{const s=window.__SOMA__.state;s.credits=6000;const price=v27Price(WEAPONS.find(w=>w.id===id).price),c0=s.credits;
        const r=v27BuyWeapon(id),again=v27BuyWeapon(id);
        const lo=v29State().weaponLoadout;if(lo.length>=4)v29EquipWeapon(lo.find(x=>x!=='pistol')||lo[lo.length-1]);
        const eq=v29EquipWeapon(id),slot=v29Loadout().indexOf(id),sel=v29SelectSlot(slot);
        return {r,again,price,paid:c0-s.credits,eq,slot,sel,weapon:WEAPONS[s.weapon].id,ammo:{...s.ammo[id]},unlocked:s.unlocked.includes(id)};},WEAPON);
      assert.equal(o.r.ok,true,JSON.stringify(o.r));assert.equal(o.again.ok,false);assert.equal(o.paid,o.price);
      assert.equal(o.weapon,WEAPON);assert.deepEqual(o.ammo,{mag:6,reserve:30});
      await A(()=>v27OpenShop('armory'));await page.waitForTimeout(500);
      const ui=await A(()=>{const b=document.getElementById('shop27Body');return {silex:/SILEX/.test(b.textContent),note:b.querySelector('.v79-ax-note')?.textContent||'',
        protections:[...b.querySelectorAll('[data-v27-buy]')].map(x=>x.dataset.v27Buy).filter(x=>/^bx-/.test(x))};});
      await shot('armory-shop');
      assert(ui.silex);assert.match(ui.note,/Catalogue de la bible/);
      return {...o,ui};
    });
    await step('protections-v27-no-stacking',async()=>{
      const o=await A(()=>{const p=v27Player();p.equipment.flex=null;
        const b1=v27Buy('bx-eq027'),e1=v27Equip('bx-eq027'),b2=v27Buy('bx-eq029'),e2=v27Equip('bx-eq029','flex'),dev=v27Buy('bx-relais');
        return {b1,e1,b2,e2,dev,torso:p.equipment.torso,maxArmor:v27Stats().maxArmor};});
      assert.equal(o.b1.ok,true,JSON.stringify(o.b1));assert.equal(o.e1.ok,true);assert.equal(o.torso,'bx-eq027');
      assert.equal(o.e2.ok,false);assert.match(o.e2.reason,/ne se cumulent pas/);assert.equal(o.dev.ok,true);
      await A(()=>closeModals());
      return o;
    });
    await step('real-shot-converted-damage-and-v30-wear',async()=>{
      await zoneTo('station-exterior');
      const o=await A(id=>{
        const s=window.__SOMA__.state,cam=window.__SOMA__.camera,z=window.__SOMA__.zone;
        const q=(z.robots||[]).find(r=>r.health>0&&!r.v26BossId&&!r.v32Enemy&&r.kind!=='policeDrone')||(z.robots||[]).find(r=>r.health>0&&!r.v26BossId);
        if(!q)return {error:'no robot in '+z.id};
        let placed=null;
        for(const d of [5,6,4,7,8])for(let k=0;k<16&&!placed;k++){const a=k/16*Math.PI*2,x=cam.x+Math.sin(a)*d,zz=cam.z+Math.cos(a)*d;
          if(blocked(z,x,zz,.6)||lineBlocked(cam.x,cam.z,x,zz))continue;placed={x,z:zz,d,a};}
        if(!placed)return {error:'no clear spot'};
        q.x=placed.x;q.z=placed.z;q.heading=0;q.health=q.maxHealth||q.health||100;q.armor=0;q.v26Shield=false;
        cam.yaw=placed.a;cam.pitch=Math.atan2(.8-(cam.y||1.6),placed.d);
        const w=WEAPONS[s.weapon],am=s.ammo[w.id],mag0=am.mag,h0=q.health,mult=v27Stats().damageMult,v30=window.__SOMA_V30__.getState().durability[w.name];
        const shots0=v30.shots||0,cond0=v30.condition;
        paused=false;fireCD=0;reloadLeft=0;
        const r=shoot();
        const imp=q.v34LastImpact||null;
        return {robot:q.id,kind:q.kind||q.v32Role||null,weapon:w.id,damage:w.damage,mult,mag:[mag0,am.mag],health:[h0,q.health],impact:imp&&{part:imp.part,raw:imp.rawDamage,dealt:imp.damage,critical:imp.critical},
          v30:{active:window.__SOMA_V30__.activeWeapon(),shots:[shots0,v30.shots],condition:[cond0,v30.condition]},result:!!r};},WEAPON);
      assert(!o.error,o.error);
      assert.equal(o.mag[1],o.mag[0]-1,'one round spent');
      assert(o.impact,'shot hit the target: '+JSON.stringify(o));
      const expected=o.damage*o.mult*(o.impact.critical?1.55:1);
      assert(Math.abs(o.impact.raw-expected)<1e-6,`raw ${o.impact.raw} expected ${expected}`);
      assert(o.health[1]<o.health[0]);assert.equal(o.v30.active,'SILEX');
      assert(o.v30.condition[1]<o.v30.condition[0]||o.v30.shots[1]>o.v30.shots[0],'bible weapon wears its own v30 record');
      await page.waitForTimeout(300);await shot('shot-silex');
      return o;
    });
    await step('outfits-bought-at-velours-and-worn',async()=>{
      await zoneTo('v27-shop-bodies');
      const o=await A(()=>{const X=window.__SOMA_ARSENAL79__,s=window.__SOMA__.state,c0=s.credits;
        const b1=X.buyOutfit('EQ033'),b2=X.buyOutfit('EQ033'),b3=X.buyOutfit('EQ023'),b4=X.buyOutfit('EQ006'),b5=X.buyOutfit('EQ012'),prot=X.buyOutfit('EQ029');
        const w=[X.wearOutfit('EQ033'),X.wearOutfit('EQ023'),X.wearOutfit('EQ012'),X.wearOutfit('EQ006')];
        return {b1,b2,b3,b4,b5,prot,w,paid:c0-s.credits,rec:X.record()};});
      assert.equal(o.b1.ok,true,JSON.stringify(o.b1));assert.equal(o.b2.ok,false);assert.equal(o.prot.ok,false);
      assert.equal(o.paid,o.b1.price+o.b3.price+o.b4.price+o.b5.price);
      assert.deepEqual(o.rec.outfit,{tete:null,torse:'EQ006',jambes:null,pieds:'EQ023',accessoire:'EQ033'});
      await A(()=>v27OpenShop('bodies'));await page.waitForTimeout(800);
      const shop=await A(()=>document.querySelectorAll('#shop27Body .v79-ax-item').length);assert.equal(shop,34);
      await A(()=>document.querySelector('#shop27Body .v79-ax-shop')?.scrollIntoView());await page.waitForTimeout(300);await shot('velours-wardrobe-shop');
      await A(()=>{closeModals();openModal('pause');window.__SOMA_ARSENAL79__.openWardrobe();});await page.waitForTimeout(800);
      const ward=await A(()=>document.querySelector('#v79-wardrobe .v79-ax-body')?.textContent.slice(0,600)||'');
      await shot('wardrobe');assert.match(ward,/Garde-robe/);assert.match(ward,/Badge de licence/);
      await A(()=>{window.__SOMA_ARSENAL79__.closeWardrobe();closeModals();});
      return {...o,ward:ward.slice(0,300)};
    });
    await step('event-blackout-terminals-arcade-billboards',async()=>{
      await zoneTo('v27-shop-armory');
      const o=await A(()=>{const X=window.__SOMA_ARSENAL79__;X.removeOutfit('pieds');
        const f=X.forceEvent('panne-electrique');const cur=X.current();
        const refused=v27BuyWeapon('bx-gabian-9');const bb=window.__SOMA_BILLBOARDS79__.snapshot().enabled;
        const arcade=window.__SOMA_ARCADE79__?window.__SOMA_ARCADE79__.open(window.__SOMA_ARCADE79__.catalog().find(e=>e.playable)?.id):null;
        X.wearOutfit('EQ023');const withBoots=v27BuyWeapon('bx-gabian-9');
        return {f,cur:cur&&cur.id,refused,bb,arcade,withBoots};});
      assert.equal(o.refused.ok,false);assert.match(o.refused.reason,/Panne électrique/);assert.equal(o.bb,false);
      if(o.arcade)assert.match(o.arcade.refusal||'',/Panne/);
      assert.equal(o.withBoots.ok,true,JSON.stringify(o.withBoots));
      await A(()=>window.__SOMA_ARSENAL79__.event());await page.waitForTimeout(500);
      const d=await dialogue();await shot('event-blackout');assert.match(d.title,/Panne électrique/);
      await A(()=>closeModals());
      const back=await A(()=>{window.__SOMA_ARSENAL79__.releaseEvent();window.__SOMA_ARSENAL79__.forceEvent(null);return {bb:window.__SOMA_BILLBOARDS79__.snapshot().enabled,cur:window.__SOMA_ARSENAL79__.current()};});
      assert.equal(back.bb,true);assert.equal(back.cur,null);
      return {...o,dialogue:d,back};
    });
    await step('event-mistral-weather-and-restore',async()=>{
      const o=await A(()=>{const X=window.__SOMA_ARSENAL79__,s=window.__SOMA__.state;s.weather=0;const w0=s.weather;
        X.forceEvent('mistral');const during=WEATHER[s.weather].id;
        // A parked flying vehicle (probe object, never added to the zone) must be refused while the mistral blows.
        const hooked=!!window.enterVehicle?.arsenal79,takeoff=window.enterVehicle({id:'probe-air',kind:'airTaxi',pilotable:true,speed:0,condition:100,x:0,z:0});
        const driving=s.driving;X.releaseEvent();X.forceEvent(null);return {w0,during,after:s.weather,hooked,takeoff,driving};});
      assert.equal(o.during,'mistral');assert.equal(o.after,o.w0);
      assert.equal(o.hooked,true);assert.equal(o.takeoff,false);assert.notEqual(o.driving,'probe-air');
      return o;
    });
    await step('event-strike-prices-and-negotiation',async()=>{
      const o=await A(()=>{const X=window.__SOMA_ARSENAL79__;const p0=v27Price(1000);X.forceEvent('greve');const p1=v27Price(1000);
        return {p0,p1,cur:X.current()?.id};});
      assert(Math.abs(o.p1-Math.round(o.p0*1.2))<=1,JSON.stringify(o));
      await A(()=>window.__SOMA_ARSENAL79__.event());await page.waitForTimeout(500);await shot('event-strike');
      await click('caisse de grève');
      const after=await A(()=>({p:v27Price(1000),solved:window.__SOMA_ARSENAL79__.current().solved}));
      assert.equal(after.solved,true);assert.equal(after.p,o.p0);
      await A(()=>{closeModals();window.__SOMA_ARSENAL79__.releaseEvent();window.__SOMA_ARSENAL79__.forceEvent(null);});
      return {...o,after};
    });
    await step('event-network-outage-refuses-counterad',async()=>{
      const o=await A(()=>{const X=window.__SOMA_ARSENAL79__,N=window.__SOMA_NETRUN79__;X.forceEvent('rupture-reseau');
        const during=N.resolveEffects({baseImage:'pub-bail-eveil'});X.releaseEvent();X.forceEvent(null);const after=N.resolveEffects({baseImage:'pub-bail-eveil'});
        return {during,after};});
      assert.match(o.during?.refusal||'',/Rupture réseau/);assert(!o.after?.refusal);
      return o;
    });
    await step('event-rescue-paid-once',async()=>{
      await zoneTo('station-exterior');
      const o=await A(()=>{const X=window.__SOMA_ARSENAL79__;X.forceEvent('secours');return X.current();});
      await page.waitForFunction(()=>window.__SOMA_ARSENAL79__.points().some(p=>p.type==='arsenal79Civils'),null,{timeout:30000});
      const pts=await A(()=>window.__SOMA_ARSENAL79__.points());
      assert(pts.some(p=>p.type==='arsenal79Civils'),JSON.stringify(pts));
      await A(()=>window.__SOMA_ARSENAL79__.rescue('civils'));await page.waitForTimeout(400);
      const d=await dialogue();await shot('event-rescue');await click('Les conduire');
      await page.waitForFunction(()=>window.__SOMA_ARSENAL79__.points().some(p=>p.type==='arsenal79Abri'),null,{timeout:30000});
      const r=await A(()=>{const X=window.__SOMA_ARSENAL79__,s=window.__SOMA__.state,cam=window.__SOMA__.camera,abri=X.points().find(p=>p.type==='arsenal79Abri');
        const c0=s.credits;cam.x=abri.x;cam.z=abri.z;X.rescue('abri');const c1=s.credits;X.rescue('abri');
        return {abri,paid:c1-c0,again:s.credits-c1,events:X.record().events};});
      assert.equal(r.paid,60+20,'60 CR + 20 CR for the worn combinaison Craie (medical outfit)');assert.equal(r.again,0);assert(r.events.includes(o.occ));
      await A(()=>{closeModals();window.__SOMA_ARSENAL79__.releaseEvent();window.__SOMA_ARSENAL79__.forceEvent(null);});
      return {occ:o.occ,dialogue:d.choices,...r};
    });
    await step('event-licence-check-with-outfit',async()=>{
      const o=await A(()=>{const X=window.__SOMA_ARSENAL79__;const s=window.__SOMA__.state;if(s.police)s.police.heat=0;X.forceEvent('controle-licence');return X.current();});
      await page.waitForTimeout(900);
      await A(()=>window.__SOMA_ARSENAL79__.checkpoint());await page.waitForTimeout(400);
      const d=await dialogue();await shot('event-licence');
      await click('Montrer sa licence');
      const after=await A(()=>window.__SOMA_ARSENAL79__.current());
      assert.equal(after.solved,true,'badge EQ033 = licence score 2');
      await A(()=>{closeModals();window.__SOMA_ARSENAL79__.releaseEvent();window.__SOMA_ARSENAL79__.forceEvent(null);});
      return {choices:d.choices,points:o?.id};
    });
    await step('codex-pages-and-manufacturers',async()=>{
      await A(()=>{openModal('pause');window.__SOMA_CODEX79__.open('arsenal-armes');});await page.waitForTimeout(800);
      const pages={};
      for(const id of ['arsenal-armes','arsenal-vehicules','arsenal-garde-robe','arsenal-evenements','arsenal-escouades','arsenal-styles','arsenal-corps','arsenal-builds']){
        await A(id=>window.__SOMA_CODEX79__.open(id),id);await page.waitForTimeout(700);
        pages[id]=await A(()=>document.querySelector('#v79-codex article')?.textContent||'');
        await shot('codex-'+id);assert(pages[id].length>300,id);
      }
      assert.match(pages['arsenal-armes'],/SILEX/);assert.match(pages['arsenal-vehicules'],/Non pilotable/);assert.match(pages['arsenal-escouades'],/Proposition/);
      assert.match(pages['arsenal-styles'],/Haute couture somatique/);assert.match(pages['arsenal-corps'],/Cœur auxiliaire/);assert.match(pages['arsenal-builds'],/Netrunner/);
      assert.equal(await A(()=>document.querySelectorAll('#v79-codex article img.v79-ax-missing').length),0,'images des profils');
      await A(()=>window.__SOMA_CODEX79__.open('forge-phoceenne'));await page.waitForTimeout(700);
      const maker=await A(()=>document.querySelector('#v79-codex article')?.textContent||'');await shot('codex-forge-phoceenne');
      assert.match(maker,/pas de réputation propre/);assert.doesNotMatch(maker,/Réputation :/);
      await A(()=>window.__SOMA_CODEX79__.open('canon'));await page.waitForTimeout(500);
      const canon=await A(()=>document.querySelector('#v79-codex article')?.textContent||'');assert.match(canon,/Catalogues de la bible/);
      await A(()=>{window.__SOMA_CODEX79__.close();closeModals();});
      return {pages:Object.fromEntries(Object.entries(pages).map(([k,v])=>[k,v.slice(0,200)])),maker:maker.slice(0,300)};
    });
    await step('save-reload-keeps-weapon-ammo-outfit',async()=>{
      const before=await A(()=>{window.__SOMA_V37_SAVE__.flush();const s=window.__SOMA__.state,p=v27Player();
        return {weapon:WEAPONS[s.weapon]?.id,ammo:{...s.ammo['bx-silex']},unlocked:s.unlocked.filter(x=>x.startsWith('bx-')),rec:window.__SOMA_ARSENAL79__.record(),
          torso:p.equipment.torso,inv:p.inventory.equipment.filter(x=>x.startsWith('bx-')),wear:window.__SOMA_V30__.getState().durability.SILEX,
          status:window.__SOMA_V37_SAVE__.getStatus()};});
      assert.equal(before.status.blocked,false);
      await page.reload({waitUntil:'domcontentloaded'});await ready();
      const after=await A(()=>{const s=window.__SOMA__.state,p=v27Player();
        return {weapon:WEAPONS[s.weapon]?.id,ammo:{...s.ammo['bx-silex']},unlocked:s.unlocked.filter(x=>x.startsWith('bx-')),rec:window.__SOMA_ARSENAL79__.record(),
          torso:p.equipment.torso,inv:p.inventory.equipment.filter(x=>x.startsWith('bx-')),wear:window.__SOMA_V30__.getState().durability.SILEX,
          status:window.__SOMA_V37_SAVE__.getStatus()};});
      assert.equal(after.status.blocked,false,JSON.stringify(after.status));assert.equal(after.status.loadSource==='new',false);
      for(const k of ['weapon','ammo','unlocked','rec','torso','inv'])assert.deepEqual(after[k],before[k],k);
      assert.equal(after.wear.condition,before.wear.condition);
      const old=await A(()=>{const S=window.__SOMA__,snap=JSON.parse(JSON.stringify(S.snapshot()));delete snap.flags?.arsenal79;
        const n=S.normalize(snap);return {rec:window.__SOMA_ARSENAL79__.normalize(n.flags?.arsenal79),fresh:window.__SOMA_ARSENAL79__.fresh()};});
      assert.deepEqual(old.rec,old.fresh);
      return {before:{weapon:before.weapon,ammo:before.ammo,unlocked:before.unlocked,torso:before.torso,outfit:before.rec.outfit,wear:before.wear},after:{status:after.status.loadSource}};
    });
    const snap=await A(()=>window.__SOMA_ARSENAL79__.snapshot());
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
