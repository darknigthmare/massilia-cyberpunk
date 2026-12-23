#!/usr/bin/env node
'use strict';
// Browser check of the bonds runtime (bonds79): owners registered; the adult option exists and is off by
// default; a companion (Karim, soins) recalled from his own dialogue appears as a native actor, follows
// the camera over a distance, heals for real, takes cover on gunfire without being hurt, waits while the
// player drives (Lina: higher top speed on the native vehicle sheet), is dismissed from his dialogue;
// a friendship arc advances through scenes across a real save/reload and a game day; the romance route
// is hidden while the option is off and offered when on, with a refusal that costs nothing, an accepted
// route, a night shown without the intimate passage when the option is turned off, the intimate text
// when on, and a withdrawal; a character threatened three times leaves for good and stays gone after a
// reload; a shot near a character makes them leave for the day only (nobody dies).
// Usage: node tests/v79/browser_bonds.cjs [--url URL] [--output DIR]
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8876/SOMA_DEV_bonds.html',output:'/tmp/massilia-v79-bonds'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}

(async()=>{
  const report={schema:'soma/browser-bonds/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL (SwiftShader); relationship values of people79 (trust, mission done, ally) and the game day are set by script to reach the gates; the camera is moved by script along free ground (no key presses) and the companion is observed following it; the gunshot is the native v42LastShot record written by script; dialogue choices are clicked in the DOM; not a human playthrough.']};
  await fs.mkdir(opts.output,{recursive:true});
  // SOMA_TEST_GC_MS=2000 : force un ramasse-miettes périodique (conteneurs à mémoire limitée, rendu SwiftShader) ; désactivé par défaut.
  const gcMs=Number(process.env.SOMA_TEST_GC_MS)||0;
  const browser=await chromium.launch({headless:true,args:[...(gcMs?['--js-flags=--expose-gc']:[]),'--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const step=async(name,fn)=>{process.stderr.write('[v79 bonds] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  const ctx=await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR'});
  if(gcMs)await ctx.addInitScript(ms=>setInterval(()=>globalThis.gc?.(),ms),gcMs);
  const page=await ctx.newPage();page.setDefaultTimeout(180000);
  page.on('dialog',d=>d.accept());
  page.on('pageerror',e=>report.pageErrors.push(String(e.stack||e)));
  page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({status:r.status(),url:r.url()});});
  const shot=name=>page.screenshot({path:path.join(opts.output,name+'.png')});
  const ready=async()=>{await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_PEOPLE79__&&window.__SOMA_BONDS79__);
    await page.click('#continueGame');await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});await page.waitForTimeout(1200);
    await page.waitForFunction(()=>window.__SOMA_BONDS79__.snapshot().installed.people);};
  const enter=async cell=>{
    if(await page.evaluate(()=>window.__SOMA__.zone?.v52CellId)!==cell){
      await page.evaluate(()=>{try{closeModals();}catch{}});
      assert(await page.evaluate(c=>window.__SOMA_V54__.enter(c),cell),'cell entry '+cell);}
    await page.waitForFunction(c=>window.__SOMA__.zone?.v52CellId===c&&window.__SOMA__.zone.static,cell);await page.waitForTimeout(900);};
  const dialogue=()=>page.evaluate(()=>({title:document.getElementById('dialogueTitle')?.textContent||'',mood:document.getElementById('dialogueMood')?.textContent||'',
    text:[...document.querySelectorAll('#dialogueBody p')].map(p=>p.textContent).join(' | '),
    choices:[...document.querySelectorAll('#dialogueChoices button')].map(b=>b.textContent),card:document.getElementById('v79-bonds-card')?.textContent||null}));
  const click=async text=>{await page.locator('#dialogueChoices button',{hasText:text}).first().click();await page.waitForTimeout(450);};
  const title=async re=>{await page.waitForFunction(s=>new RegExp(s).test(document.getElementById('dialogueTitle')?.textContent||''),re.source);await page.waitForTimeout(350);};
  const closeAll=()=>page.evaluate(()=>{try{closeModals();}catch{}});
  const rec=()=>page.evaluate(()=>window.__SOMA_BONDS79__.record());
  const people=id=>page.evaluate(id=>window.__SOMA_PEOPLE79__.record().chars[id],id);
  const setPeople=(id,patch)=>page.evaluate(([id,patch])=>{const P=window.__SOMA_PEOPLE79__,s=window.__SOMA__.state,r=P.normalize(s.flags.people79);
    r.chars[id]={...(r.chars[id]||P.normalize({v:1,chars:{[id]:{}}}).chars[id]),...patch};s.flags.people79=P.normalize(r);},[id,patch]);
  const nextDay=()=>page.evaluate(()=>{const c=window.__SOMA__.state.city;c.day=Math.floor(c.day||1)+1;return c.day;});
  // Face an actor from a free spot, then press the real E key (native nearest/interact).
  const faceAndPress=async(id,expect)=>{
    await page.waitForFunction(id=>window.__SOMA__.zone.actors.some(a=>a.id===id),id);
    const handle=await page.waitForFunction(id=>{const S=window.__SOMA__,z=S.zone,t=z.actors.find(a=>a.id===id);if(!t)return false;
      for(const d of [1.3,1.8,2.4])for(let k=0;k<16;k++){const a=k/16*Math.PI*2,x=t.x+Math.sin(a)*d,y=t.z+Math.cos(a)*d;if(S.blockedIn(z.id,x,y,.36))continue;
        S.camera.x=x;S.camera.z=y;S.camera.yaw=Math.atan2(t.x-x,t.z-y);S.camera.pitch=0;
        const n=S.nearest?.();if(n&&n.ref===t)return {label:n.label,d};}
      return false;},id,{timeout:45000,polling:1000});
    const o=await handle.jsonValue();assert.match(o.label||'',expect,'prompt for '+id+': '+o.label);
    await page.keyboard.press('e');return o;};
  const talk=async(id,name)=>{await closeAll();await page.waitForTimeout(150);await faceAndPress('people79-'+id,new RegExp('Parler — '+name));
    await page.waitForFunction(()=>document.getElementById('dialogue')?.classList.contains('open'));await page.waitForTimeout(450);return dialogue();};
  try{
    await step('boot-owners-and-adult-option-off-by-default',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});await ready();
      await page.waitForFunction(()=>{const i=window.__SOMA_BONDS79__.snapshot().installed;return i.npc&&i.stats&&i.vehicle&&i.codex&&i.canon&&i.option;});
      const o=await page.evaluate(()=>({snap:window.__SOMA_BONDS79__.snapshot(),setting:window.__SOMA__.state.settings.adultContent,
        box:document.querySelector('#v79-bonds-adult input')?.checked,stats:Object.values(window.__SOMA_BONDS79__.sceneStats()).reduce((n,x)=>({scenes:n.scenes+x.scenes,words:n.words+x.words}),{scenes:0,words:0})}));
      assert.equal(o.snap.newPersistenceDomain,false);assert.equal(o.snap.adult,false);assert.notEqual(o.setting,true);assert.equal(o.box,false);
      assert.equal(o.snap.companionsUntouched,true);assert.deepEqual(o.snap.errors,[]);assert.deepEqual(o.snap.record,{v:1,companion:null,stay:false,chars:{}});
      assert.equal(o.stats.scenes,180);
      await page.evaluate(()=>{const s=window.__SOMA__.state;s.credits=500;});
      return {installed:o.snap.installed,stats:o.stats};
    });
    await step('companion-recalled-from-his-dialogue-follows-and-heals',async()=>{
      await setPeople('P10',{stage:'success',approach:'exchange',rewarded:true,trust:20,respect:10,companion:'ally',node:'service'});
      await enter('V52-MC-14');
      const d=await talk('P10','Karim Veyre');
      assert(d.choices.some(c=>/Viens avec moi \(compagnon : soins\)/.test(c)),'recall choice: '+d.choices.join(' / '));
      await click('Viens avec moi');
      await page.waitForFunction(()=>window.__SOMA_BONDS79__.companion().actor,null,{timeout:20000});
      const c0=await page.evaluate(()=>({c:window.__SOMA_BONDS79__.companion(),home:window.__SOMA__.zone.actors.some(a=>a.id==='people79-P10'),
        actor:(()=>{const a=window.__SOMA__.zone.actors.find(a=>a.bonds79Id);return a&&{anchored:a.nightAnchored,health:a.health,police:a.police,name:a.name};})()}));
      assert.equal(c0.c.id,'P10');assert.equal(c0.home,false,'the home actor is with the player');assert.equal(c0.actor.name,'Karim Veyre');
      assert.equal(c0.actor.health,undefined);assert.equal(c0.actor.police,undefined);
      assert.equal(c0.c.bonus.role,'soins');
      // Follow: the camera walks ~30 m over free ground; the companion must cover a real distance and stay close.
      await page.evaluate(()=>closeModals());
      const walk=await page.evaluate(async()=>{const S=window.__SOMA__,z=S.zone,B=window.__SOMA_BONDS79__;const start={x:S.camera.x,z:S.camera.z};let h=S.camera.yaw+Math.PI,moved=0;
        for(let i=0;i<110&&moved<30;i++){let ok=false;for(const o of [0,.5,-.5,1,-1,1.6,-1.6,2.4,-2.4,Math.PI]){const a=h+o,x=S.camera.x+Math.sin(a)*.45,y=S.camera.z+Math.cos(a)*.45;
            if(Math.abs(x)>z.w/2-3||Math.abs(y)>z.h/2-3||S.blockedIn(z.id,x,y,.4))continue;S.camera.x=x;S.camera.z=y;S.camera.yaw=a;h=a;moved+=.45;ok=true;break;}
          if(!ok)break;await new Promise(r=>setTimeout(r,110));}
        await new Promise(r=>setTimeout(r,2500));
        const c=B.companion();return {moved,straight:Math.hypot(S.camera.x-start.x,S.camera.z-start.z),walked:c.walked,teleports:c.teleports,state:c.state,
          gap:Math.hypot(c.actor.x-S.camera.x,c.actor.z-S.camera.z),paused:(0,eval)('paused')};});
      assert(walk.moved>=20,'camera path '+JSON.stringify(walk));assert(walk.walked>=12,'companion walked '+JSON.stringify(walk));
      assert(walk.gap<8,'companion close '+JSON.stringify(walk));
      // View of the companion, then the passive bonus: integrity rises with time (soins), capped by v27Stats.
      await page.evaluate(()=>{const S=window.__SOMA__,a=S.zone.actors.find(a=>a.bonds79Id);S.camera.yaw=Math.atan2(a.x-S.camera.x,a.z-S.camera.z);S.camera.pitch=-.05;S.state.health=40;});
      await page.waitForTimeout(4000);await shot('01-compagnon-karim-suit');
      const heal=await page.evaluate(()=>({health:window.__SOMA__.state.health,max:v27Stats().maxHealth}));
      assert(heal.health>41&&heal.health<=heal.max,'healed '+JSON.stringify(heal));
      return {recall:d.choices,follow:walk,heal};
    });
    await step('companion-takes-cover-on-gunfire-and-is-never-hurt',async()=>{
      const o=await page.evaluate(async()=>{const S=window.__SOMA__,B=window.__SOMA_BONDS79__,before=B.companion();
        window.__t={zone:S.zone.id,x:S.camera.x,z:S.camera.z,at:performance.now()/1000};(0,eval)('v42LastShot=globalThis.__t');delete window.__t;
        await new Promise(r=>setTimeout(r,1500));const during=B.companion();
        return {before:before.state,during:{state:during.state,cover:during.cover,moved:Math.hypot(during.actor.x-before.actor.x,during.actor.z-before.actor.z)},
          alive:S.zone.actors.some(a=>a.bonds79Id==='P10'),threats:B.record().chars.P10?.threats||0,fear:window.__SOMA_PEOPLE79__.record().chars.P10.fear};});
      assert.equal(o.during.state,'abri');assert.equal(o.during.cover,true);assert(o.during.moved>1,'moved to cover '+JSON.stringify(o));
      assert.equal(o.alive,true);assert.equal(o.threats,0);assert.equal(o.fear,0,'the player’s own shot does not frighten the companion');
      await shot('02-compagnon-a-l-abri');
      await page.waitForFunction(()=>!window.__SOMA_BONDS79__.companion().cover,null,{timeout:20000});
      return o;
    });
    await step('companion-dialogue-stay-and-dismiss',async()=>{
      await faceAndPress('bonds79-companion',/Parler — Karim Veyre/);await title(/Karim Veyre/);const d=await dialogue();await shot('03-dialogue-compagnon');
      assert.match(d.mood,/COMPAGNON/);assert.match(d.text,/Bonus actif \(soins\) : intégrité \+0\.5 par seconde/);
      for(const k of ['Service — Soins','Attends-moi ici','Tu peux rentrer'])assert(d.choices.some(c=>c.includes(k)),k);
      await click('Attends-moi ici');
      const stay=await page.evaluate(async()=>{const S=window.__SOMA__,B=window.__SOMA_BONDS79__,a0=B.companion().actor;
        for(let i=0;i<12;i++){const x=S.camera.x+.5,y=S.camera.z;if(!S.blockedIn(S.zone.id,x,y,.4))S.camera.x=x;await new Promise(r=>setTimeout(r,100));}
        const c=B.companion();return {state:c.state,stay:c.stay,moved:Math.hypot(c.actor.x-a0.x,c.actor.z-a0.z)};});
      assert.equal(stay.stay,true);assert.equal(stay.state,'attend');assert(stay.moved<.2,'stays put '+JSON.stringify(stay));
      await faceAndPress('bonds79-companion',/Karim Veyre/);await title(/Karim Veyre/);
      await click('Tu peux rentrer');
      await page.waitForFunction(()=>!window.__SOMA_BONDS79__.companion().id&&!window.__SOMA__.zone.actors.some(a=>a.bonds79Id));
      await page.waitForFunction(()=>window.__SOMA__.zone.actors.some(a=>a.id==='people79-P10'),null,{timeout:20000});
      const after=await page.evaluate(()=>({bonus:window.__SOMA_BONDS79__.companion().bonus,record:window.__SOMA_BONDS79__.record()}));
      assert.equal(after.bonus,null);assert.equal(after.record.companion,null);
      return {choices:d.choices,stay};
    });
    await step('other-role-bonuses-are-measurable-on-native-owners',async()=>{
      for(const id of ['P02','P03','P06','P07','P18'])await setPeople(id,{stage:'success',approach:'exchange',rewarded:true,trust:40,respect:15,companion:'ally',node:'service'});
      const o=await page.evaluate(async()=>{const B=window.__SOMA_BONDS79__,S=window.__SOMA__,out={};const wait=ms=>new Promise(r=>setTimeout(r,ms));
        const base=v27Stats(),price0=v27Price(1000);out.base={maxArmor:base.maxArmor,noiseMult:base.noiseMult,traceMult:base.traceMult,discount:base.discount,price:price0};
        B.recall('P02');await wait(300);out.maintenance=v27Stats().maxArmor-base.maxArmor;
        B.recall('P07');await wait(300);out.reconnaissance=v27Stats().noiseMult-base.noiseMult;
        B.recall('P18');await wait(300);out.mediation={discount:v27Stats().discount-base.discount,price:v27Price(1000)};
        B.recall('P06');await wait(300);const deck=window.__SOMA_V42__.state().cyberdeck;deck.energy=10;out.trace=v27Stats().traceMult-base.traceMult;
        await wait(4000);out.energy=deck.energy;
        // Pilotage: the native vehicle sheet of the vehicle actually driven.
        B.recall('P03');await wait(1500);const v=S.zone.vehicles.find(v=>v.pilotable&&!v.disabled&&!isFlyingVehicleKind(v.kind));out.vehicle=null;
        if(v){const spec=VEHICLE_SPECS[v.kind]||VEHICLE_SPECS.service;const parked=vehicleSpec(v).maxSpeed;v.speed=0;const entered=enterVehicle(v);await wait(800);
          out.vehicle={kind:v.kind,entered,driving:S.state.driving===v.id,base:spec.maxSpeed,parked,driven:vehicleSpec(v).maxSpeed,state:B.companion().state};
          exitVehicle(true,true);await wait(600);out.vehicle.after=vehicleSpec(v).maxSpeed;out.vehicle.left=S.state.driving;}
        if(!out.vehicle?.driving){// No pilotable vehicle here: fixture on the native sheet (reported as such).
          const f={id:'bonds-fixture',kind:'service'},spec=VEHICLE_SPECS.service,old=S.state.driving,parked=vehicleSpec(f).maxSpeed;S.state.driving=f.id;await wait(300);
          out.vehicle={fixture:true,kind:f.kind,entered:true,driving:true,base:spec.maxSpeed,parked,driven:vehicleSpec(f).maxSpeed,state:B.companion().state};
          S.state.driving=old;await wait(300);out.vehicle.after=vehicleSpec(f).maxSpeed;}
        out.one=B.record().companion;B.dismissCompanion();await wait(300);out.end=v27Stats().maxArmor-base.maxArmor;return out;});
      assert.equal(o.maintenance,20);assert.equal(Math.round(o.reconnaissance*100),-20);assert.equal(Math.round(o.trace*100),-10);
      assert.equal(Math.round(o.mediation.discount*100),8);assert(o.mediation.price<o.base.price,'cheaper '+JSON.stringify(o.mediation));
      assert(o.energy>11,'cyberdeck recharged '+o.energy);
      assert(o.vehicle&&o.vehicle.entered&&o.vehicle.driving,'a real vehicle was driven '+JSON.stringify(o.vehicle));
      assert.equal(o.vehicle.parked,o.vehicle.base);assert.equal(Math.round(o.vehicle.driven/o.vehicle.base*100),110);assert.equal(o.vehicle.after,o.vehicle.base);
      assert.equal(o.vehicle.state,'attend','the companion waits while the player drives');
      assert.equal(o.one,'P03','one companion at a time');assert.equal(o.end,0);
      return o;
    });
    await step('friendship-arc-two-scenes-then-blocked-until-next-day',async()=>{
      await setPeople('P10',{trust:20,respect:10});
      let d=await talk('P10','Karim Veyre');
      assert(d.choices.some(c=>/Passer un moment — « La garde de nuit » \(scène 1\/5\)/.test(c)),d.choices.join(' / '));
      assert(!d.choices.some(c=>/Écouter ce que/.test(c)));
      await click('Passer un moment');await title(/La garde de nuit/);d=await dialogue();await shot('04-amitie-scene-1');
      assert.match(d.text,/casier de consigne de la gare/);assert.match(d.text,/Confiance \+4 · respect \+2/);assert.match(d.mood,/LIEN/);assert.match(d.card||'',/amitié · scènes 1\/5/);
      assert.equal((await people('P10')).trust,24);
      await click('Fermer');
      d=await talk('P10','Karim Veyre');await click('Passer un moment');await title(/La trousse/);
      assert.equal((await rec()).chars.P10.f,2);assert.equal((await people('P10')).trust,28);
      await click('Fermer');
      d=await talk('P10','Karim Veyre');
      assert(!d.choices.some(c=>/Passer un moment/.test(c)),'scene 3 waits for another day');await closeAll();
      return {record:(await rec()).chars.P10,trust:(await people('P10')).trust};
    });
    await step('reload-keeps-the-arc-next-day-opens-scene-3',async()=>{
      const before=await rec();await page.evaluate(()=>save());
      await page.reload({waitUntil:'domcontentloaded'});await ready();
      assert.deepEqual(await rec(),before);assert.equal((await rec()).chars.P10.f,2);
      const day=await nextDay();await enter('V52-MC-14');
      let d=await talk('P10','Karim Veyre');
      assert(d.choices.some(c=>/« La patiente du 4 » \(scène 3\/5\)/.test(c)),d.choices.join(' / '));
      await click('Passer un moment');await title(/La patiente du 4/);d=await dialogue();await shot('05-amitie-scene-3-apres-rechargement');
      assert.match(d.text,/seringue/);await click('Fermer');
      const r=(await rec()).chars.P10;assert.equal(r.f,3);assert.equal(r.fDay,day);
      return {day,record:r,trust:(await people('P10')).trust};
    });
    await step('romance-hidden-while-the-option-is-off',async()=>{
      await setPeople('P10',{trust:40,respect:20});
      const d=await talk('P10','Karim Veyre');await shot('06-option-desactivee-pas-de-romance');
      assert(!d.choices.some(c=>/Écouter ce que|rendez-vous|relation/.test(c)),'no romance choice: '+d.choices.join(' / '));
      await closeAll();
      const api=await page.evaluate(()=>({adult:window.__SOMA_BONDS79__.adult(),started:window.__SOMA_BONDS79__.romanceScene('P10'),rom:window.__SOMA_BONDS79__.record().chars.P10.rom}));
      assert.deepEqual(api,{adult:false,started:false,rom:null});
      await page.evaluate(()=>{window.__SOMA_CODEX79__.open('liens');});await page.waitForTimeout(1200);
      const codex=await page.evaluate(()=>document.getElementById('v79-codex')?.innerText||'');assert.doesNotMatch(codex,/Romance/);
      await page.evaluate(()=>window.__SOMA_CODEX79__.close());
      return {choices:d.choices};
    });
    await step('option-on-refusal-costs-nothing-then-mutual-yes',async()=>{
      await page.evaluate(()=>openModal('options'));await page.waitForTimeout(500);
      const box=page.locator('#v79-bonds-adult input');await box.scrollIntoViewIfNeeded();await box.check();await page.waitForTimeout(300);await shot('07-option-contenu-adulte');
      assert.equal(await page.evaluate(()=>window.__SOMA__.state.settings.adultContent),true);
      await closeAll();
      const before={people:await people('P10'),bond:(await rec()).chars.P10};
      let d=await talk('P10','Karim Veyre');
      assert(d.choices.some(c=>/Écouter ce que Karim Veyre veut vous dire/.test(c)),d.choices.join(' / '));
      await click('Écouter ce que');await title(/Hors consultation/);d=await dialogue();await shot('08-aveu');
      assert.match(d.text,/Si c’est non, je te soignerai exactement pareil/);
      for(const k of ['Oui — je le veux aussi','Non — restons amis','Plus tard'])assert(d.choices.some(c=>c.includes(k)),k);
      await click('Non — restons amis');await title(/Karim Veyre/);d=await dialogue();await shot('09-refus-respecte');
      assert.match(d.text,/Un non, c’est sacré/);assert.match(d.text,/l’amitié et la confiance ne changent pas/);
      await click('Fermer');
      const after={people:await people('P10'),bond:(await rec()).chars.P10};
      assert.equal(after.bond.rom,'declined');assert.equal(after.bond.f,before.bond.f,'friendship tier unchanged');
      for(const k of ['trust','respect','fear','debt'])assert.equal(after.people[k],before.people[k],k+' unchanged by the refusal');
      d=await talk('P10','Karim Veyre');
      assert(d.choices.some(c=>/Revenir sur votre réponse/.test(c)),d.choices.join(' / '));
      await click('Revenir sur votre réponse');await title(/Hors consultation/);await click('Oui — je le veux aussi');await page.waitForTimeout(400);
      const r=(await rec()).chars.P10;assert.equal(r.rom,'open');assert.equal(r.r,1);
      return {refusal:after,accepted:r};
    });
    await step('date-then-night-without-intimate-passage-when-option-turned-off-then-withdrawal',async()=>{
      await nextDay();await closeAll();
      let d=await talk('P10','Karim Veyre');
      assert(d.choices.some(c=>/Aller au rendez-vous — « Le toit de Saint-Charles »/.test(c)),d.choices.join(' / '));
      await click('Aller au rendez-vous');await title(/Le toit de Saint-Charles/);d=await dialogue();
      for(const k of ['Continuer cette relation','Retirer votre accord'])assert(d.choices.some(c=>c.includes(k)),k);
      await click('Continuer cette relation');
      d=await talk('P10','Karim Veyre');await click('Passer un moment');await title(/Le dossier/);await click('Fermer');
      await nextDay();
      await page.evaluate(()=>window.__SOMA_BONDS79__.setAdult(false));
      d=await talk('P10','Karim Veyre');
      assert(d.choices.some(c=>/Passer la soirée ensemble — « La chambre de garde »/.test(c)),'an open route goes on: '+d.choices.join(' / '));
      await click('Passer la soirée ensemble');await title(/La chambre de garde/);d=await dialogue();
      assert.match(d.text,/est-ce que tu es d’accord/);
      for(const k of ['Oui — rester cette nuit','Pas ce soir','Retirer votre accord'])assert(d.choices.some(c=>c.includes(k)),k);
      await click('Oui — rester cette nuit');await page.waitForFunction(()=>/Contenu adulte/.test(document.getElementById('dialogueBody')?.textContent||''));
      d=await dialogue();await shot('10-nuit-option-desactivee-scene-tendre');
      assert.match(d.text,/Ce qui suit se passe de dossier/);assert.match(d.text,/la scène s’arrête au seuil/);
      assert.doesNotMatch(d.text,/Ses mains connaissent les corps/);
      await click('Fermer');
      assert.equal((await rec()).chars.P10.r,3);
      const trust=(await people('P10')).trust;
      d=await talk('P10','Karim Veyre');
      assert(d.choices.some(c=>/Mettre fin à la relation avec Karim Veyre/.test(c)),d.choices.join(' / '));
      await click('Mettre fin à la relation');await title(/Karim Veyre/);d=await dialogue();await shot('11-accord-retire');
      assert.match(d.text,/Alors c’est stop/);await click('Fermer');
      const r=(await rec()).chars.P10;assert.equal(r.rom,'ended');assert.equal(r.f,4);assert.equal((await people('P10')).trust,trust,'withdrawal costs nothing');
      return {record:r,trust};
    });
    await step('option-on-the-night-shows-the-intimate-text',async()=>{
      await page.evaluate(()=>{const B=window.__SOMA_BONDS79__,s=window.__SOMA__.state;B.setAdult(true);
        const r=B.record(),d=Math.floor(s.city.day);r.chars.P16={...B.fresh().chars.P16,f:4,fDay:d-1,rom:'open',r:2,rDay:d-1};s.flags.bonds79=B.normalize(r);});
      await setPeople('P16',{stage:'success',approach:'exchange',rewarded:true,trust:50,respect:25,node:'service'});
      assert.equal(await page.evaluate(()=>window.__SOMA_BONDS79__.romanceScene('P16')),true);
      await title(/L’appartement de la Corniche/);await click('Oui — rester cette nuit');
      await page.waitForFunction(()=>/Aucune contrepartie/.test(document.getElementById('dialogueBody')?.textContent||''));
      const d=await dialogue();await shot('12-nuit-option-active');
      assert.match(d.text,/il n’y a plus de courtière dans la pièce/);assert.doesNotMatch(d.text,/s’arrête au seuil/);
      const imgs=await page.evaluate(()=>document.querySelectorAll('#dialogueBody img').length);assert.equal(imgs,0,'text only');
      await click('Fermer');
      return {paragraphs:d.text.split(' | ').length,record:(await rec()).chars.P16};
    });
    await step('shot-near-a-character-nobody-dies',async()=>{
      await enter('V52-MC-E06-N01');await page.waitForFunction(()=>window.__SOMA__.zone.actors.some(a=>a.id==='people79-P20'),null,{timeout:60000});
      await closeAll();await page.waitForTimeout(300);
      assert.equal(await page.evaluate(()=>(0,eval)('paused')),false,'game running before the shot');
      // A shot only counts for 2.2 s and one software-rendered frame can last longer: fire again until the character reacts.
      await page.evaluate(()=>{const fire=()=>{const S=window.__SOMA__,a=S.zone.actors.find(a=>a.id==='people79-P20');if(!a||a.panic>0)return;
        window.__t={zone:S.zone.id,x:a.x+3,z:a.z,at:performance.now()/1000};(0,eval)('v42LastShot=globalThis.__t');delete window.__t;requestAnimationFrame(fire);};fire();});
      await page.waitForFunction(()=>!window.__SOMA__.zone.actors.some(a=>a.id==='people79-P20'),null,{timeout:30000});
      const p=await people('P20');assert.equal(p.fear,20);
      await nextDay();
      await page.waitForFunction(()=>window.__SOMA__.zone.actors.some(a=>a.id==='people79-P20'),null,{timeout:30000});
      const b=(await rec()).chars.P20;assert(!b||(!b.gone&&b.threats===0),'a shot is not a departure');
      return {fear:p.fear,backNextDay:true};
    });
    await step('three-threats-permanent-departure',async()=>{
      await enter('V52-MC-E06-N02');await closeAll();
      const seen=[];
      for(let i=1;i<=3;i++){
        await page.waitForFunction(()=>window.__SOMA__.zone.actors.some(a=>a.id==='people79-P06'),null,{timeout:60000});
        await talk('P06','Samir Estève');await click('Menacer');await page.waitForTimeout(900);
        const d=await dialogue();seen.push({i,mood:d.mood,record:(await rec()).chars.P06});
        if(i===3){await shot('13-depart-definitif');assert.match(d.mood,/DÉPART DÉFINITIF/);assert.match(d.text,/quitte Marseille pour de bon : trop de menaces/);
          assert.match(d.text,/Je ne travaille pas sous la menace/);assert.match(d.text,/Personne n’est mort/);}
        await closeAll();
        await page.waitForFunction(()=>!window.__SOMA__.zone.actors.some(a=>a.id==='people79-P06'),null,{timeout:30000});
        if(i<3)await nextDay();}
      assert.deepEqual(seen.map(s=>s.record.threats),[1,2,3]);assert.equal(seen[1].record.warned,true);
      assert.equal(seen[0].record.gone,null);assert.equal(seen[1].record.gone,null);assert.equal(seen[2].record.gone,'menaces');
      await nextDay();await page.waitForTimeout(2500);
      const o=await page.evaluate(()=>({actor:window.__SOMA__.zone.actors.some(a=>a.id==='people79-P06'),
        service:window.__SOMA_PEOPLE79__.servicePlan(window.__SOMA_PEOPLE79__.record(),'P06',Math.floor(window.__SOMA__.state.city.day)),
        choices:window.__SOMA_BONDS79__.choices('P06')}));
      assert.equal(o.actor,false,'still gone the next day');assert.equal(o.service.ok,false);assert.deepEqual(o.choices,[]);
      return {seen,service:o.service};
    });
    await step('departure-persists-after-reload-and-codex-shows-it',async()=>{
      const before=await rec();await page.evaluate(()=>save());
      await page.reload({waitUntil:'domcontentloaded'});await ready();
      const after=await rec();assert.deepEqual(after,before);assert.equal(after.chars.P06.gone,'menaces');
      assert.equal(await page.evaluate(()=>window.__SOMA__.state.settings.adultContent),true,'the option is saved with the native settings');
      await enter('V52-MC-E06-N02');await page.waitForTimeout(4000);
      assert.equal(await page.evaluate(()=>window.__SOMA__.zone.actors.some(a=>a.id==='people79-P06')),false);
      await page.evaluate(()=>{window.__SOMA_CODEX79__.open('liens');});await page.waitForTimeout(1500);await shot('14-codex-liens');
      const codex=await page.evaluate(()=>document.getElementById('v79-codex')?.innerText||'');
      assert.match(codex,/Samir Estève/);assert.match(codex,/A quitté Marseille pour de bon \(jour \d+ · menaces répétées\)/);
      assert.match(codex,/Karim Veyre — loyauté · scènes 4\/5/);assert.match(codex,/Romance : accord retiré/);
      await page.evaluate(()=>window.__SOMA_CODEX79__.close());
      return {record:after.chars.P06};
    });
    report.errors=await page.evaluate(()=>({bonds:window.__SOMA_BONDS79__.snapshot().errors,people:window.__SOMA_PEOPLE79__.snapshot().errors}));
    assert.deepEqual(report.errors,{bonds:[],people:[]});
    assert.deepEqual(report.pageErrors,[]);
    report.passed=true;
  }catch(e){report.failure=String(e.stack||e);process.exitCode=1;try{await shot('zz-echec');}catch{}}
  finally{await fs.writeFile(path.join(opts.output,'report.json'),JSON.stringify(report,null,2));await browser.close();
    process.stderr.write(`[v79 bonds] ${report.passed?'PASSED':'FAILED'} · ${opts.output}/report.json\n`);}
})();
