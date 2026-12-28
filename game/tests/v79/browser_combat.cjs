#!/usr/bin/env node
'use strict';
// Browser check of the v79 combat rules (decisions 1, 2, 3, 4, 22):
//  - one first-person silhouette per bible weapon: geometry and pixels of the viewmodel differ between weapons;
//  - rebalanced price paid at the armory, bible price kept, damage type shown;
//  - typed damage: an EMP weapon against a machine through the native shoot(), and a drone hit received through the
//    native combat damage hook with and without the matching protection;
//  - a lethal kill against a non-lethal neutralisation: police heat, reputation once per game day;
//  - difficulty set from the Options panel: damage received, detection range, debt gain; kept after a real reload.
// Usage: node tests/v79/browser_combat.cjs [--url URL] [--output DIR]   (SOMA_TEST_GC_MS=2000 optional)
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8838/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-combat'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}
const SHOWN=['pistol','bx-gabian-9','bx-silex','bx-euromed-f4','bx-forge-12','bx-if-longue-vue','bx-mole-support','bx-orage','bx-sodium',
  'bx-fil-de-craie','bx-vigile','bx-ancre','bx-forge-decoupe','bx-darse','bx-mistral-l','bx-veilleur'];
const CLIP={x:560,y:300,width:600,height:420}; // l'arme est tenue à droite depuis le lot 21

(async()=>{
  const report={schema:'soma/browser-combat/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL (SwiftShader); zones entered, camera, targets, health and credits placed by script; not a human playthrough.',
      'Viewmodel captures are taken with the HUD hidden by a test style; the pixel comparison uses a still camera looking at the ground.']};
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
  const step=async(name,fn)=>{process.stderr.write('[v79 combat] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  const shot=name=>page.screenshot({path:path.join(opts.output,name+'.png')});
  const A=(expr,arg)=>page.evaluate(expr,arg);
  const ready=async()=>{
    await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_COMBAT79__&&window.__SOMA_ARSENAL79__);
    await page.click('#continueGame');
    await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});
    await page.waitForTimeout(1200);
    await A(()=>window.__SOMA_ARSENAL79__.forceEvent(null)); // no scheduled dynamic event during the test
    await page.waitForFunction(()=>shoot.combat79&&v27Stats.combat79&&weaponGeo.combat79&&!!document.getElementById('v79-difficulty'));
  };
  const zoneTo=async id=>{
    const ok=await A(id=>{closeModals();if(window.__SOMA__.zone?.v52District)window.__SOMA_CYBER79__?.enterCyberspace();return enterZone(id)!==false;},id);
    assert(ok,'enter '+id);await page.waitForFunction(id=>window.__SOMA__.zone?.id===id,id);await page.waitForTimeout(800);
  };
  // Number of pixels that differ between two PNG captures (decoded in the page).
  const pixelDiff=(a,b)=>A(async([a,b])=>{
    const load=src=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src='data:image/png;base64,'+src;});
    const [ia,ib]=await Promise.all([load(a),load(b)]),c=document.createElement('canvas');c.width=ia.width;c.height=ia.height;
    const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(ia,0,0);const da=x.getImageData(0,0,c.width,c.height).data;
    x.clearRect(0,0,c.width,c.height);x.drawImage(ib,0,0);const db=x.getImageData(0,0,c.width,c.height).data;
    let n=0;for(let i=0;i<da.length;i+=4)if(Math.abs(da[i]-db[i])+Math.abs(da[i+1]-db[i+1])+Math.abs(da[i+2]-db[i+2])>36)n++;
    return n;},[a,b]);
  // Places a live robot in front of the camera in the current zone and aims at its torso.
  const aimAtRobot=(arg)=>A(({distance,health,machine})=>{
    const cam=window.__SOMA__.camera,z=window.__SOMA__.zone,M=q=>!!window.__SOMA_V42__.isMachine(q);
    const pool=(z.robots||[]).filter(r=>!r.v26BossId&&!r.v32Enemy&&r.kind!=='policeDrone');
    const q=pool.find(r=>machine===undefined||M(r)===machine)||pool[0];
    if(!q)return {error:'no robot in '+z.id};
    let placed=null;
    for(const d of [distance,distance+1,distance-1,distance+2])for(let k=0;k<16&&!placed;k++){const a=k/16*Math.PI*2,x=cam.x+Math.sin(a)*d,zz=cam.z+Math.cos(a)*d;
      if(blocked(z,x,zz,.6)||lineBlocked(cam.x,cam.z,x,zz))continue;placed={x,z:zz,d,a};}
    if(!placed)return {error:'no clear spot'};
    for(const r of z.robots)if(r!==q&&Math.hypot(r.x-cam.x,r.z-cam.z)<40){r.x+=300;r.z+=300;} // nothing else on the line of fire
    q.x=placed.x;q.z=placed.z;q.heading=0;q.maxHealth=Math.max(q.maxHealth||0,400);q.health=health;q.armor=0;q.v26Shield=false;q.hostile=false;delete q.combat79Down;delete q.combat79Told;
    cam.yaw=placed.a;cam.pitch=Math.atan2(.8-(cam.y||1.6),placed.d);paused=false;fireCD=0;reloadLeft=0;
    return {id:q.id,kind:q.kind||q.v32Role||null,machine:M(q),distance:placed.d};},arg);
  const equipWeapon=id=>A(id=>{const s=window.__SOMA__.state,w=WEAPONS.find(x=>x.id===id);if(!s.unlocked.includes(id))s.unlocked.push(id);
    s.ammo[id]={mag:w.mag,reserve:w.reserve};s.weapon=WEAPONS.indexOf(w);return WEAPONS[s.weapon].id;},id);
  // One real shot through the native shoot(); returns what the native impact record and the police owner say.
  const fire=()=>A(()=>{const s=window.__SOMA__.state,w=WEAPONS[s.weapon],heat0=s.police.heat||0,shots0=s.statistics.shots,base=w.damage,stats=v27Stats();
    paused=false;fireCD=0;reloadLeft=0;shoot();
    const q=(window.__SOMA__.zone.robots||[]).find(r=>r.v34LastImpact?.shot===s.statistics.shots)||null,imp=q?.v34LastImpact||null;
    return {weapon:w.id,type:window.__SOMA_COMBAT79__.typeOf(w.id),fired:s.statistics.shots-shots0,baseDamage:base,damageAfter:w.damage,damageMult:stats.damageMult,
      impact:imp&&{raw:imp.rawDamage,dealt:imp.damage,critical:imp.critical,mode:imp.mode},target:q&&{id:q.id,health:q.health,down:q.combat79Down||null},
      heat:[heat0,s.police.heat||0],last:window.__SOMA_COMBAT79__.last()};});
  // A hit received through the real v32 combat damage hook (the path of every v32 enemy attack).
  const receive=role=>A(role=>{const s=window.__SOMA__.state;closeModals();paused=false;s.health=100;s.armor=0;s.recoveryGrace=0;if(s.recovery)s.recovery.pending=false;
    const before=s.health,ret=window.__SOMA_V32_COMBAT_HOOKS__.damage(20,'',{id:'combat79-test',v32Role:role,x:0,z:0});
    const lost=before-s.health;s.health=100;return {lost,ret,mult:v27Stats().damageTakenMult};},role);
  try{
    await step('boot-prices-installed-before-load',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});await ready();
      const o=await A(()=>{const C=window.__SOMA_COMBAT79__,s=C.snapshot(),w=WEAPONS.find(x=>x.id==='bx-if-longue-vue');
        return {snap:s,weapon:{price:w.price,bible:w.biblePrice},armour:{price:V27_EQUIPMENT['bx-eq029'].price,bible:V27_EQUIPMENT['bx-eq029'].biblePrice},
          outfit:[window.__SOMA_ARSENAL79__.outfitPrice(window.__SOMA_ARSENAL79__.OUTFITS[1]),window.__SOMA_ARSENAL79__.OUTFITS[1].price],
          native:WEAPONS.slice(0,14).map(x=>x.price),settings:window.__SOMA__.state.settings.difficulty??null,
          wrapped:[shoot,v34ResolveHit,raisePoliceHeat,v27Stats,weaponGeo,v26DamagePlayer,policeStunPlayer,window.__SOMA_V32_COMBAT_HOOKS__.damage].map(f=>!!f.combat79),
          pages:window.__SOMA_CODEX79__.pages()};});
      assert.equal(o.snap.newPersistenceDomain,false);assert.deepEqual(o.snap.errors,[]);
      for(const k of ['prices','codex','canon','damageHook'])assert.equal(o.snap.installed[k],true,k);
      assert.deepEqual(o.weapon,{price:620,bible:1100});assert.deepEqual(o.armour,{price:520,bible:480});assert.deepEqual(o.outfit,[55,95]);
      assert.deepEqual(o.native,[0,140,110,220,360,420,560,590,500,380,760,650,470,540],'native prices untouched');
      assert.equal(o.snap.difficulty,'standard');assert(o.wrapped.every(Boolean),JSON.stringify(o.wrapped));assert(o.pages.includes('combat'));
      return o;
    });
    await step('one-silhouette-per-bible-weapon',async()=>{
      // Still camera looking at the ground of the real city; HUD hidden for the captures only.
      const style=await page.addStyleTag({content:'body *{visibility:hidden!important}#gl{visibility:visible!important}'});
      await A(()=>{closeModals();const c=window.__SOMA__.camera;c.pitch=-.55;});
      // Geometry of the fallback silhouettes: original renderer. Pixels: sculpted models, with the city engine forced on (automatic quality keeps the original renderer on a software GPU).
      const geo={},png={},quality=await A(()=>window.__SOMA_CITY79__?.status().quality);
      await A(()=>window.__SOMA_CITY79__?.setQuality('native'));await page.waitForFunction(()=>!window.__SOMA_CITY79__?.drawsWeapons());
      for(const id of SHOWN){
        assert.equal(await equipWeapon(id),id);
        geo[id]=await A(()=>{const g=new Geo();weaponGeo(g);let h=0;for(let i=0;i<g.v.length;i++)h=(h*31+Math.round(g.v[i]*1e4))|0;
          return {floats:g.v.length,hash:h,drawn:window.__SOMA_COMBAT79__.drawn()};});
      }
      await A(()=>window.__SOMA_CITY79__?.setQuality('moyenne'));await page.waitForFunction(()=>{const s=window.__SOMA_CITY79__?.status();return !s||s.models.ready;},null,{timeout:240000});
      // Noon, scene frozen by the pause, four frames really drawn after each change.
      await A(()=>{window.__SOMA__.state.time=12;});await page.waitForTimeout(1500);await A(()=>{paused=true;});
      const drawn=async()=>{const f=await A(()=>window.__SOMA_CITY79__.status().frames);await page.waitForFunction(f=>{window.__SOMA_PERF65__.gate.invalidate();return window.__SOMA_CITY79__.status().frames>=f+4;},f);};
      for(const id of SHOWN){
        await equipWeapon(id);
        await drawn();
        png[id]=(await page.screenshot({path:path.join(opts.output,'viewmodel-'+id+'.png'),clip:CLIP})).toString('base64');
      }
      await drawn();
      const again=(await page.screenshot({clip:CLIP})).toString('base64'); // same weapon, later frame: scene noise
      await A(()=>{paused=false;});
      if(quality)await A(q=>window.__SOMA_CITY79__.setQuality(q),quality);
      await style.evaluate(n=>n.remove());
      await equipWeapon('bx-silex');await A(()=>{window.__SOMA__.camera.pitch=0;});await page.waitForTimeout(500);await shot('city-silex-in-hand');
      assert.equal(geo.pistol.drawn,null,'native weapons keep the native drawer');
      for(const id of SHOWN.slice(1))assert.equal(geo[id].drawn,id);
      assert.equal(new Set(SHOWN.map(id=>geo[id].hash)).size,SHOWN.length,'every geometry is different');
      const last=SHOWN.at(-1),noise=await pixelDiff(png[last],again);
      const pairs=[['bx-silex','bx-if-longue-vue'],['bx-gabian-9','bx-veilleur'],['bx-orage','bx-sodium'],['bx-vigile','bx-fil-de-craie'],['pistol','bx-gabian-9'],['bx-forge-12','bx-darse']];
      const diffs={};
      for(const [a,b] of pairs){diffs[a+' vs '+b]=await pixelDiff(png[a],png[b]);
        assert(diffs[a+' vs '+b]>Math.max(400,noise*4),`viewmodel pixels ${a} vs ${b}: ${diffs[a+' vs '+b]} (noise ${noise})`);}
      return {geometry:geo,noise,diffs,clip:CLIP};
    });
    await step('difficulty-from-options-changes-damage-detection-debt',async()=>{
      const read=()=>A(()=>({difficulty:window.__SOMA_COMBAT79__.difficulty(),setting:window.__SOMA__.state.settings.difficulty??null,
        vision:window.__SOMA_V32__.archetypes.rifle.vision,hearing:window.__SOMA_V32__.archetypes.rifle.hearing,debtGain:v27Stats().debtGain,
        select:document.querySelector('#v79-difficulty select').value,text:document.querySelector('[data-v79-difficulty-text]').textContent}));
      const o={standard:{...await read(),hit:await receive('rifle')}};
      await A(()=>openModal('options'));await page.waitForTimeout(300);
      const panel=await A(()=>({open:document.getElementById('options').classList.contains('open'),paused,
        inGrid:!!document.querySelector('#options .panel #v79-difficulty'),zone:window.__SOMA__.zone.id}));
      assert.equal(panel.open,true,'options panel open: '+JSON.stringify(panel));assert.equal(panel.inGrid,true);
      await page.selectOption('#v79-difficulty select','revenant');await page.waitForTimeout(600);
      await A(()=>document.getElementById('v79-difficulty').scrollIntoView({block:'center'}));await page.waitForTimeout(200);await shot('options-difficulty');
      o.revenant={...await read(),hit:await receive('rifle')};
      await A(()=>openModal('options'));await page.selectOption('#v79-difficulty select','recit');await page.waitForTimeout(600);
      o.recit={...await read(),hit:await receive('rifle')};
      assert.equal(o.standard.setting,null,'Standard is the absence of a setting');assert.equal(o.standard.vision,29);
      assert.equal(o.revenant.setting,'revenant');assert.equal(o.recit.setting,'recit');
      assert(Math.abs(o.revenant.hit.lost/o.standard.hit.lost-1.3)<1e-6,JSON.stringify([o.standard.hit,o.revenant.hit]));
      assert(Math.abs(o.recit.hit.lost/o.standard.hit.lost-.7)<1e-6);
      assert(Math.abs(o.revenant.vision-29*1.15)<1e-9);assert(Math.abs(o.recit.vision-29*.85)<1e-9);assert(Math.abs(o.recit.hearing-25*.85)<1e-9);
      assert(Math.abs(o.revenant.debtGain-o.standard.debtGain-.25)<1e-9);assert(Math.abs(o.recit.debtGain-o.standard.debtGain+.25)<1e-9);
      assert.match(o.revenant.text,/\+30 %/);assert.match(o.recit.text,/−30 %/);
      // Debt really contracted through the native effect owner follows the level.
      const debt=await A(()=>{const s=window.__SOMA__.state,d0=s.debt;s.debt=10;applyEffect({debt:8});const got=s.debt-10;s.debt=d0;return got;});
      assert(Math.abs(debt-8*(1+o.recit.debtGain))<1e-9,'debt gain '+debt);
      await A(()=>openModal('options'));await page.waitForTimeout(200);
      await page.selectOption('#v79-difficulty select','standard');await page.waitForTimeout(500);
      const back={...await read(),hit:await receive('rifle')};
      assert.equal(back.setting,'standard');assert.equal(back.vision,29,'Standard restores the native archetypes');assert.equal(back.hit.lost,o.standard.hit.lost);
      await A(()=>closeModals());
      return {...o,back,debtContractedInRecit:debt};
    });
    await step('armory-rebalanced-price-and-damage-type',async()=>{
      await zoneTo('v27-shop-armory');
      const o=await A(()=>{const s=window.__SOMA__.state;s.credits=6000;const id='bx-if-longue-vue',w=WEAPONS.find(x=>x.id===id);
        s.unlocked=s.unlocked.filter(x=>x!==id);const price=v27Price(w.price),bible=v27Price(w.biblePrice),c0=s.credits,r=v27BuyWeapon(id);
        return {r,price,bible,list:w.price,paid:c0-s.credits};});
      assert.equal(o.r.ok,true,JSON.stringify(o.r));assert.equal(o.paid,o.price);assert.equal(o.list,620);assert(o.price<o.bible);
      await A(()=>v27OpenShop('armory'));await page.waitForTimeout(600);
      const ui=await A(()=>{const b=document.getElementById('shop27Body'),card=id=>b.querySelector(`[data-v27-buy-weapon="${id}"],[data-v27-buy="${id}"]`)?.closest('article')?.textContent||'';
        return {corniche:card('bx-corniche-s'),cornichePrice:v27Price(520)+' CR',orage:card('bx-orage'),sodium:card('bx-sodium'),silex:card('bx-silex'),thermal:card('bx-eq030'),electric:card('bx-eq031'),note:b.querySelector('.v79-cb-note')?.textContent||''};});
      assert.match(ui.orage,/Type de dégâts : EMP/);assert(ui.corniche.includes(ui.cornichePrice),ui.corniche+' / '+ui.cornichePrice);assert.match(ui.sodium,/Type de dégâts : thermique/);
      assert.match(ui.silex,/Type de dégâts : balistique/);assert.match(ui.thermal,/Résistance : thermique −25 %/);assert.match(ui.electric,/électrique −25 %/);
      assert.match(ui.note,/Prix ajustés/);
      await A(()=>document.querySelector('#shop27Body [data-v27-buy-weapon="bx-orage"]')?.scrollIntoView({block:'center'}));await page.waitForTimeout(300);
      await shot('armory-types-prices');
      await A(()=>closeModals());
      return {...o,ui};
    });
    await step('typed-damage-dealt-emp-against-a-machine',async()=>{
      await zoneTo('station-exterior');
      const t=await aimAtRobot({distance:5,health:400,machine:true});assert(!t.error,t.error);assert.equal(t.machine,true,'a machine is present: '+JSON.stringify(t));
      await equipWeapon('pistol');const ball=await fire();
      await aimAtRobot({distance:5,health:400,machine:true});
      await equipWeapon('bx-orage');const emp=await fire();
      for(const o of [ball,emp]){assert.equal(o.fired,1);assert(o.impact,'hit: '+JSON.stringify(o));assert.equal(o.damageAfter,o.baseDamage,'native damage value restored');}
      const crit=o=>o.impact.critical?1.55:1;
      assert.equal(ball.type,'balistique');assert(Math.abs(ball.impact.raw-ball.baseDamage*ball.damageMult*crit(ball))<1e-6,'ballistic unchanged');
      assert.equal(emp.type,'emp');assert.equal(emp.last.cls,'machine');assert.equal(emp.last.mult,1.35);
      assert(Math.abs(emp.impact.raw-emp.baseDamage*emp.damageMult*1.35*crit(emp))<1e-6,`EMP raw ${emp.impact.raw}`);
      await page.waitForTimeout(300);await shot('typed-damage-emp');
      return {target:t,ballistic:ball,emp};
    });
    await step('typed-damage-received-with-and-without-protection',async()=>{
      const o={};
      await A(()=>{const p=v27Player();p.equipment.torso=null;p.equipment.flex=null;});
      o.bare={drone:await receive('drone'),rifle:await receive('rifle')};
      await A(()=>{const p=v27Player();p.inventory.equipment['bx-eq031']=1;p.equipment.torso='bx-eq031';});
      o.insulated={drone:await receive('drone'),rifle:await receive('rifle')};
      await A(()=>{const p=v27Player();p.equipment.torso=null;});
      assert(o.bare.drone.lost>0);assert.equal(o.bare.drone.lost,o.bare.rifle.lost,'no protection: both types hit alike');
      // EQ031 (protection électrique): −25 % electric on top of its native −3 % damageTaken, which also applies to ballistic.
      assert(Math.abs(o.insulated.drone.lost/o.insulated.rifle.lost-.75)<1e-6,JSON.stringify(o));
      assert(Math.abs(o.insulated.rifle.lost/o.bare.rifle.lost-.97)<1e-6,'ballistic only gets the native effect');
      return o;
    });
    await step('lethal-kill-versus-non-lethal-neutralisation',async()=>{
      const reset=()=>A(()=>{const s=window.__SOMA__.state;s.police.heat=0;s.police.level=0;s.flags.combat79=undefined;});
      const rep=()=>A(()=>window.__SOMA__.state.reputation[window.__SOMA__.zone.district]||0);
      await reset();const rep0=await rep();
      let t=await aimAtRobot({distance:5,health:6});assert(!t.error,t.error);
      await equipWeapon('pistol');const lethal=await fire();const repLethal=await rep();
      await reset();
      t=await aimAtRobot({distance:5,health:6});assert(!t.error,t.error);
      await equipWeapon('bx-ancre');const soft=await fire();const repSoft=await rep();
      await page.waitForTimeout(400);await shot('non-lethal-neutralisation');
      await A(()=>{const s=window.__SOMA__.state;s.police.heat=0;s.police.level=0;});
      t=await aimAtRobot({distance:5,health:6});
      const soft2=await fire();const repSoft2=await rep();
      const record=await A(()=>({rec:window.__SOMA_COMBAT79__.record(),district:window.__SOMA__.zone.district,day:Math.floor(window.__SOMA__.state.city.day)}));
      for(const o of [lethal,soft,soft2]){assert(o.impact,'hit '+JSON.stringify(o));assert.equal(o.target.health,0);}
      assert.equal(lethal.target.down,'killed');assert.equal(lethal.impact.mode,'lethal');
      assert.equal(soft.target.down,'neutralised');assert.equal(soft.impact.mode,'nonlethal');
      const hl=lethal.heat[1]-lethal.heat[0],hs=soft.heat[1]-soft.heat[0];
      assert(hl>0&&hs>0&&hs<hl,`heat lethal ${hl} / non-lethal ${hs}`);
      assert(hs<=hl*.5+1e-9,'the non-lethal shot raises at most half the heat');
      assert.equal(repLethal,rep0,'a kill pays no reputation');assert.equal(repSoft,rep0+1,'first neutralisation of the day: +1');
      assert.equal(repSoft2,repSoft,'paid once per district and game day');
      assert.equal(record.rec.neutralised,2);assert.equal(record.rec.rep[record.district],record.day);
      await A(()=>{const s=window.__SOMA__.state;s.police.heat=0;s.police.level=0;});
      return {lethal,soft,soft2,heat:{lethal:hl,nonLethal:hs},reputation:[rep0,repLethal,repSoft,repSoft2],record};
    });
    await step('difficulty-and-record-kept-after-reload',async()=>{
      const set=await A(()=>window.__SOMA_COMBAT79__.setDifficulty('revenant'));assert.equal(set.ok,true);await page.waitForTimeout(500);
      const before=await A(()=>{window.__SOMA_V37_SAVE__.flush();return {difficulty:window.__SOMA__.state.settings.difficulty,rec:window.__SOMA_COMBAT79__.record(),
        status:window.__SOMA_V37_SAVE__.getStatus()};});
      await page.waitForTimeout(600);
      await page.reload({waitUntil:'domcontentloaded'});await ready();
      const after=await A(()=>({difficulty:window.__SOMA__.state.settings.difficulty,api:window.__SOMA_COMBAT79__.difficulty(),rec:window.__SOMA_COMBAT79__.record(),
        select:document.querySelector('#v79-difficulty select').value,price:WEAPONS.find(x=>x.id==='bx-if-longue-vue').price,
        owned:window.__SOMA__.state.unlocked.includes('bx-if-longue-vue'),errors:window.__SOMA_COMBAT79__.snapshot().errors}));
      assert.equal(before.difficulty,'revenant');assert.equal(after.difficulty,'revenant');assert.equal(after.api,'revenant');assert.equal(after.select,'revenant');
      assert.deepEqual(after.rec,before.rec);assert.equal(after.price,620);assert.equal(after.owned,true);assert.deepEqual(after.errors,[]);
      await page.waitForFunction(()=>Math.abs(window.__SOMA_V32__.archetypes.rifle.vision-29*1.15)<1e-9);
      await zoneTo('station-exterior');
      const hard=await receive('rifle');
      await A(()=>window.__SOMA_COMBAT79__.setDifficulty('standard'));await page.waitForTimeout(500);
      const normal=await receive('rifle'),native=await A(()=>window.__SOMA_V32__.archetypes.rifle.vision);
      assert(Math.abs(hard.lost/normal.lost-1.3)<1e-6,JSON.stringify([hard,normal]));assert.equal(native,29,'Standard restores the native archetypes');
      return {before,after,hard,normal};
    });
    await step('codex-combat-page',async()=>{
      await A(()=>{closeModals();openModal('pause');window.__SOMA_CODEX79__.open('combat');});await page.waitForTimeout(600);
      const text=await A(()=>document.querySelector('#v79-codex article.page')?.textContent||'');
      await shot('codex-combat');
      assert.match(text,/Types de dégâts/);assert.match(text,/IF LONGUE VUE1100 cr620 CR/);assert.match(text,/Récit/);assert.match(text,/ANCRE/);
      await A(()=>{document.querySelector('#v79-codex article.page h4:nth-of-type(7)')?.scrollIntoView();});await page.waitForTimeout(300);await shot('codex-combat-prices');
      await A(()=>{window.__SOMA_CODEX79__.close();closeModals();});
      return {length:text.length,head:text.slice(0,200)};
    });
    const errors=await A(()=>window.__SOMA_COMBAT79__.snapshot().errors);
    assert.deepEqual(errors,[]);assert.deepEqual(report.pageErrors,[]);
    report.passed=true;
  }catch(error){
    report.error=String(error.stack||error);
    try{await shot('failure');}catch{}
    process.exitCode=1;
  }finally{
    await fs.writeFile(path.join(opts.output,'report.json'),JSON.stringify(report,null,2));
    await browser.close();
    process.stdout.write(JSON.stringify({passed:report.passed,steps:report.steps.map(s=>[s.name,s.status||'failed']),error:report.error||null,
      pageErrors:report.pageErrors.slice(0,3),consoleErrors:report.consoleErrors.slice(0,3)},null,1)+'\n');
  }
})();
