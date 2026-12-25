#!/usr/bin/env node
'use strict';
// Browser check of places79 (decisions 18, 20, 23, 26):
//  A (fresh profile) — guided first hour completed step by step on the real actions (walk with the real
//    key, counter purchase inside the bar, cyberdeck with the real V key, a first ad hacked with the real
//    8 key, a first bible character met with E, Codex opened from the pause menu) ; two interiors entered
//    and left through their door with the pose restored (bar, Revenant's room) ; rest and chest in the
//    room, kept across a real reload made inside ; an act entry point leading to its cyberspace sequence
//    and back to the same spot ; the KŌSA support of Act IV step 3 absent without standing, present with it.
//  B (other fresh profile) — guided hour skipped from the pause menu and never proposed again after a
//    reload ; closed-hours refusal ; arcade hall cabinet, clinic heal, office debt instalment.
// Usage: node tests/v79/browser_places.cjs [--url URL] [--output DIR]
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8846/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-places'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}

(async()=>{
  const report={schema:'soma/browser-places/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profiles; software WebGL (SwiftShader); the camera is placed by script next to a point, then the real E key and DOM clicks; walking, cyberdeck and ad hack use real key events; act and Act IV states are prepared by script; not a human playthrough.']};
  await fs.mkdir(opts.output,{recursive:true});
  // SOMA_TEST_GC_MS=2000 : force un ramasse-miettes périodique (conteneurs à mémoire limitée, rendu SwiftShader) ; désactivé par défaut.
  const gcMs=Number(process.env.SOMA_TEST_GC_MS)||0;
  const launch=()=>chromium.launch({headless:true,args:[...(gcMs?['--js-flags=--expose-gc']:[]),'--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  let browser=await launch();
  const step=async(name,fn)=>{process.stderr.write('[v79 places] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  let current=null;
  async function open(label){
    let ctx,page;
    const start=async storageState=>{
      ctx=await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR',...(storageState?{storageState}:{})});
      if(gcMs)await ctx.addInitScript(ms=>setInterval(()=>globalThis.gc?.(),ms),gcMs);
      page=await ctx.newPage();page.setDefaultTimeout(180000);
      page.on('dialog',d=>d.accept());
      page.on('pageerror',e=>report.pageErrors.push(label+': '+String(e.stack||e)));
      page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(label+': '+m.text());});
      page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({status:r.status(),url:r.url()});});
    };
    await start();
    // `h.page` always forwards to the current page (the browser is relaunched between heavy parts, see relaunch).
    const h={get ctx(){return ctx;},page:new Proxy({},{get:(_,k)=>{const v=page[k];return typeof v==='function'?v.bind(page):v;}})};current=h;
    h.shot=name=>page.screenshot({path:path.join(opts.output,name+'.png')});
    // Boot: the game is running (boot panel gone), wherever the continuity resumes.
    h.ready=async()=>{await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_PLACES79__);
      await page.click('#continueGame');
      await page.waitForFunction(()=>{const b=document.getElementById('boot'),z=window.__SOMA__.zone;
        return z&&z.static&&(getComputedStyle(b).display==='none'||b.classList.contains('hidden'))&&(z.v52District||z.places79);},null,{timeout:180000});
      // Memory of the software renderer: the player's own streaming settings (atlas › Streaming) at their minimum.
      await page.evaluate(()=>{for(const api of [window.__SOMA_V51__,window.__SOMA_V52__])try{const st=api.state().settings;st.prebuild=false;st.cacheSize=3;}catch{}});
      await page.waitForTimeout(1500);};
    h.enterCell=async cell=>{
      if(await page.evaluate(()=>window.__SOMA__.zone?.v52CellId)!==cell){
        await page.evaluate(()=>{try{closeModals();}catch{}});
        assert(await page.evaluate(c=>window.__SOMA_V54__.enter(c),cell),'cell entry '+cell);}
      await page.waitForFunction(c=>window.__SOMA__.zone?.v52CellId===c&&window.__SOMA__.zone.static,cell);await page.waitForTimeout(1200);};
    h.dialogue=()=>page.evaluate(()=>({title:document.getElementById('dialogueTitle')?.textContent||'',meta:document.getElementById('dialogueMeta')?.textContent||'',
      mood:document.getElementById('dialogueMood')?.textContent||'',
      text:[...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' | ').slice(0,1800),
      // the native « Journal · afficher / masquer l’historique récent » button is not a choice of the dialogue
      choices:[...document.querySelectorAll('#dialogueChoices button')].map(b=>b.textContent).filter(t=>!/historique récent/i.test(t))}));
    h.click=async text=>{await page.locator('#dialogueChoices button',{hasText:text}).first().click();await page.waitForTimeout(450);};
    h.title=async re=>{await page.waitForFunction(s=>new RegExp(s).test(document.getElementById('dialogueTitle')?.textContent||''),re.source);await page.waitForTimeout(350);};
    h.P=()=>page.evaluate(()=>window.__SOMA_PLACES79__.snapshot());
    h.cam=()=>page.evaluate(()=>({zone:window.__SOMA__.zone.id,x:window.__SOMA__.camera.x,z:window.__SOMA__.camera.z,yaw:window.__SOMA__.camera.yaw}));
    h.hud=()=>page.evaluate(()=>{const e=document.getElementById('trackedObjective');return {hidden:e.hidden,text:e.textContent,visible:!e.hidden&&getComputedStyle(e).display!=='none'};});
    h.waitHud=async re=>{await page.waitForFunction(s=>{const e=document.getElementById('trackedObjective');return !e.hidden&&new RegExp(s).test(e.textContent);},re.source,{timeout:120000,polling:400});return h.hud();};
    h.findId=sel=>page.evaluate(sel=>{const z=window.__SOMA__.zone,all=[...z.interactables,...z.actors];
      const t=all.find(o=>Object.entries(sel).every(([k,v])=>o[k]===v));return t?t.id:null;},sel);
    // Stand on a free spot next to a point or an actor so that the native nearest() picks it, then press the real E key.
    h.faceAndPress=async(id,expect)=>{
      await page.evaluate(()=>{try{if(document.querySelector('.modal.open'))closeModals();}catch{}});
      const handle=await page.waitForFunction(id=>{const S=window.__SOMA__,z=S.zone,t=z.actors.find(a=>a.id===id)||z.interactables.find(o=>o.id===id);
        if(!t)return false;
        for(const d of [1.3,1.8,2.4,0.9])for(let k=0;k<16;k++){const a=k/16*Math.PI*2,x=t.x+Math.sin(a)*d,y=t.z+Math.cos(a)*d;if(S.blockedIn(z.id,x,y,.36))continue;
          S.camera.x=x;S.camera.z=y;S.camera.yaw=Math.atan2(t.x-x,t.z-y);S.camera.pitch=0;
          const n=S.nearest?.();if(n&&(n.ref===t))return {label:n.label,d,x,y,yaw:S.camera.yaw};}
        return false;},id,{timeout:60000,polling:1000}).catch(async e=>{
        const why=await page.evaluate(id=>{const S=window.__SOMA__,z=S.zone,t=z.actors.find(a=>a.id===id)||z.interactables.find(o=>o.id===id);if(!t)return {missing:id,zone:z.id};
          let free=0,seen=0;const got={};for(const d of [1.3,1.8,2.4,0.9])for(let k=0;k<16;k++){const a=k/16*Math.PI*2,x=t.x+Math.sin(a)*d,y=t.z+Math.cos(a)*d;if(S.blockedIn(z.id,x,y,.36))continue;free++;
            if(!lineBlocked(x,y,t.x,t.z))seen++;S.camera.x=x;S.camera.z=y;const n=S.nearest();const k2=n?(n.ref?.id||n.kind):'none';got[k2]=(got[k2]||0)+1;}
          return {id,zone:z.id,x:t.x,z:t.z,free,seen,got,driving:S.state.driving||null,modal:document.querySelector('.modal.open')?.id||null,health:S.state.health};},id);
        throw new Error('no prompt for '+id+': '+JSON.stringify(why)+' · '+e.message.split('\n')[0]);});
      const o=await handle.jsonValue();
      assert.match(o.label||'',expect,'prompt for '+id+': '+o.label);
      await page.waitForTimeout(300);
      await page.keyboard.press('e');return o;};
    h.through=async(interior,kind)=>{ // door -> dialogue -> inside ; returns the pose in the street
      const id=await page.evaluate(i=>window.__SOMA_PLACES79__.door(i)?.id,interior);assert(id,'door of '+interior);
      const near=await h.faceAndPress(id,/^Entrer — .*\(intérieur fictif\)$/);
      const def=await page.evaluate(i=>window.__SOMA_PLACES79__.INTERIORS.find(d=>d.id===i),interior);
      await h.title(new RegExp(def.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
      const d=await h.dialogue();assert.match(d.text,/ne décrit pas l’intérieur du bâtiment réel/);assert.equal(d.meta,'Intérieur fictif');
      await h.shot(kind+'-porte');
      await h.click('Entrer');
      await page.waitForFunction(i=>window.__SOMA__.zone?.places79===i&&window.__SOMA__.zone.static,interior);await page.waitForTimeout(1200);
      return {near,door:id,dialogue:d};};
    h.out=async()=>{
      const id=await h.findId({type:'places79Exit'});assert(id);await h.faceAndPress(id,/Sortir vers la rue/);
      await h.title(/Sortie/);await h.click('Sortir');
      await page.waitForFunction(()=>window.__SOMA__.zone?.v52District&&window.__SOMA__.zone.static);await page.waitForTimeout(1200);
      return h.cam();};
    h.guide=()=>page.evaluate(()=>window.__SOMA_PLACES79__.guide());
    h.waitGuide=async key=>{await page.waitForFunction(k=>{const g=window.__SOMA_PLACES79__.guide();return k==='done'?g.status==='done':g.key===k;},key,{timeout:60000});return h.guide();};
    // Software WebGL keeps growing across real cells: a real save + reload gives the renderer a fresh heap (the
    // continuity, the guide step and the record come back from the save).
    // Quit and relaunch: the continuity is saved by the game, its storage (localStorage + IndexedDB) is carried to
    // a new browser process. Software WebGL memory grows across real cells and the container kills Chrome near
    // 6–7 GB; a real relaunch is what a player does between sessions.
    h.relaunch=async()=>{await page.evaluate(()=>{try{closeModals();}catch{}window.__SOMA__.save();});await page.waitForTimeout(1500);
      const st=await ctx.storageState({indexedDB:true});await browser.close();browser=await launch();await start(st);
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});await h.ready();};
    h.close=()=>ctx.close();
    return h;
  }
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  try{
    // ===================== continuity A =====================
    const A=await open('A');const pa=A.page;
    await step('A-boot-zones-and-guide-starts',async()=>{
      await pa.goto(opts.url,{waitUntil:'domcontentloaded'});await A.ready();
      await pa.waitForFunction(()=>window.__SOMA_PLACES79__.snapshot().installed.codex&&window.__SOMA_PLACES79__.guide().status==='active');
      const o=await A.P();
      assert.equal(o.newPersistenceDomain,false);for(const k of ['zones','build','object','npc','hud','tracked','codex','canon'])assert.equal(o.installed[k],true,k);
      const zones=await pa.evaluate(()=>window.__SOMA_PLACES79__.INTERIORS.map(d=>{const z=window.__SOMA__.world.zones[window.__SOMA_PLACES79__.zoneIdOf(d.id)];
        return {id:d.id,type:z?.type,parent:z?.v51ParentCellId,interior:z?.v51Interior};}));
      assert.equal(zones.length,7);for(const z of zones){assert.equal(z.interior,true);assert.match(z.parent,/^V52-MC-/);}
      const hud=await A.waitHud(/^PRISE EN MAIN 1\/6 · Marchez/);assert.equal(hud.visible,true);
      await pa.evaluate(()=>{window.__SOMA__.state.credits=600;});
      await A.shot('A-01-prise-en-main-objectif');
      return {zones,hud:hud.text,cell:o.zone};
    });
    await step('A-guide-1-walk-with-real-key',async()=>{
      // Real key held; if the way is closed the camera is turned and the walk goes on.
      let g=await A.guide(),turns=0;const start=await A.cam();
      for(let i=0;i<40&&g.key==='move';i++){
        const before=g.moved;await pa.keyboard.down('KeyW');await pa.waitForTimeout(1500);await pa.keyboard.up('KeyW');g=await A.guide();
        if(g.key==='move'&&g.moved-before<.5){turns++;await pa.evaluate(()=>{window.__SOMA__.camera.yaw+=Math.PI/3;});}
      }
      assert.equal(g.key,'buy','walking validated the first objective');
      const end=await A.cam();assert(dist(start,end)>3,'the player really moved');
      const hud=await A.waitHud(/^PRISE EN MAIN 2\/6 · Achetez quelque chose à un comptoir — Le Zinc du Lacydon/);
      return {turns,walked:+dist(start,end).toFixed(1),hud:hud.text};
    });
    let barPose,barDoor;
    await step('A-bar-enter-through-real-door',async()=>{
      await pa.evaluate(()=>{window.__SOMA__.state.time=21.4;});
      const door=await pa.evaluate(()=>window.__SOMA_PLACES79__.door('bar'));
      assert(door,'the bar door stands in front of a real building footprint of the cell');const zi=await pa.evaluate(()=>({w:window.__SOMA__.zone.w,h:window.__SOMA__.zone.h}));assert.match(door.source,/osm\/(way|relation)\/\d+/,JSON.stringify({door,zi}));
      barDoor=door;const o=await A.through('bar','A-02-bar');barPose=o.near;
      const z=await pa.evaluate(()=>({id:window.__SOMA__.zone.id,title:window.__SOMA__.zone.title,sub:window.__SOMA__.zone.subtitle,
        badgeHidden:document.getElementById('v79-cyber-badge')?.hidden,real:window.__SOMA_CYBER79__.isReal(window.__SOMA__.zone),
        points:window.__SOMA_PLACES79__.points().map(p=>p.id),staff:window.__SOMA__.zone.actors.map(a=>a.name)}));
      assert.equal(z.id,'places79:bar');assert.match(z.sub,/intérieur fictif · cellule V52-MC-33/);assert.equal(z.badgeHidden,true,'not presented as cyberspace');assert.equal(z.real,true);
      assert.deepEqual(z.points.sort(),['places79-bar-board','places79-bar-counter','places79-bar-exit']);assert.deepEqual(z.staff,['Tonin']);
      const r=await pa.evaluate(()=>window.__SOMA_PLACES79__.record());
      assert.equal(r.inside.id,'bar');assert(Math.hypot(r.inside.x-barPose.x,r.inside.z-barPose.y)<.05,'door pose stored');assert.equal(r.visits.bar,1);
      await pa.evaluate(()=>{const c=window.__SOMA__.camera;c.x=0;c.z=6;c.yaw=Math.PI;c.pitch=-.05;});await pa.waitForTimeout(1500);
      await A.shot('A-03-bar-interieur');
      return {door,zone:z,record:r};
    });
    await step('A-guide-2-counter-purchase-and-rumours',async()=>{
      const before=await pa.evaluate(()=>({credits:window.__SOMA__.state.credits,tension:window.__SOMA__.state.tension}));
      await A.faceAndPress('places79-bar-counter',/Comptoir/);await A.title(/Le Zinc du Lacydon/);
      const d=await A.dialogue();assert.match(d.text,/8 CR, tension −6/);assert.match(d.meta,/Tonin/);
      await A.shot('A-04-bar-comptoir');
      await A.click('Commander');
      const after=await pa.evaluate(()=>({credits:window.__SOMA__.state.credits,tension:window.__SOMA__.state.tension}));
      assert.equal(after.credits,before.credits-8);assert(Math.abs(after.tension-Math.max(0,before.tension-6))<.5,'tension −6: '+before.tension+' -> '+after.tension);
      const g=await A.waitGuide('deck');
      // Second glass the same game day: refused, nothing charged.
      await A.faceAndPress('places79-staff-bar-0',/Parler — Tonin/);await A.title(/Le Zinc du Lacydon/);await A.click('Commander');
      const again=await pa.evaluate(()=>({credits:window.__SOMA__.state.credits,notice:document.getElementById('notice').textContent}));
      assert.equal(again.credits,after.credits);assert.match(again.notice,/Déjà servi aujourd’hui/);
      await A.faceAndPress('places79-bar-board',/Tableau des rumeurs/);await A.title(/Tableau des rumeurs/);
      const r=await A.dialogue();assert(r.choices.length>=2,'rumours offer a route');assert.match(r.text,/cellule V52-MC-/);
      const expected=await pa.evaluate(()=>window.__SOMA_PLACES79__.rumours());assert.equal(expected.length,2);
      await A.shot('A-05-bar-rumeurs');
      await A.click('Tracer l’itinéraire');
      const routed=await pa.evaluate(()=>({notice:document.getElementById('notice').textContent,route:window.__SOMA_V45__.state().route}));
      return {before,after,guide:g,rumours:expected,rumourText:r.text.slice(0,400),routed};
    });
    await step('A-bar-leave-restores-exact-door-pose',async()=>{
      const cam=await A.out();
      assert.equal(cam.zone,'geo:V52-MC-33');assert(Math.hypot(cam.x-barPose.x,cam.z-barPose.y)<.6,'back at the door: '+JSON.stringify({cam,barPose}));
      const r=await pa.evaluate(()=>window.__SOMA_PLACES79__.record());assert.equal(r.inside,null);
      await A.shot('A-06-bar-retour-rue');
      return {cam,entered:barPose,offset:+Math.hypot(cam.x-barPose.x,cam.z-barPose.y).toFixed(2)};
    });
    await step('A-guide-3-cyberdeck-real-key',async()=>{
      await A.waitHud(/^PRISE EN MAIN 3\/6 · Ouvrez le cyberdeck/);
      await pa.keyboard.press('KeyV');await pa.waitForFunction(()=>document.getElementById('cyberdeck27').classList.contains('open'));
      const g=await A.waitGuide('hack');await pa.evaluate(()=>closeModals());await pa.waitForTimeout(400);return g;
    });
    await step('A-guide-4-first-ad-hacked-real-key',async()=>{
      await A.relaunch();assert.equal((await A.guide()).key,'hack','the guide step survives a relaunch');
      const hudNone=await A.waitHud(/^PRISE EN MAIN 4\/6 · Piratez une première publicité — aucun panneau piratable dans cette cellule : il y en a au Passage Hikari \(cellule V52-MC-55\)/);
      let hit=null;
      const scanned=[];
      for(const cell of ['V52-MC-55','V52-MC-E02-S03','V52-MC-E03-S03','V52-MC-E03-S02','V52-MC-W03-N06','V52-MC-W06-S05','V52-MC-42','V52-MC-14']){
        await A.enterCell(cell);
        await pa.waitForFunction(()=>{const s=window.__SOMA_BILLBOARDS79__.snapshot();return !s.loading.length;},null,{timeout:60000}).catch(()=>{});await pa.waitForTimeout(1200);
        // Candidates: hackable illustrated panels of this real cell; the player is put in front of one (free spot,
        // real line of sight), then the game's own aim (netrun79.target, refreshed by its tick) must name it.
        const spots=await pa.evaluate(()=>{const N=window.__SOMA_NETRUN79__,b=window.__SOMA_BILLBOARDS79__,z=window.__SOMA__.zone,out=[];
          for(const it of (b?.list()||[]).filter(i=>i.hackable&&!i.hacked&&(!i.zoneId||i.zoneId===z.id))){const t={id:it.id,x:it.x,z:it.z,normal:it.normal||null};
            search:for(const d of [5,7,4,9,12])for(let k=0;k<16;k++){const a=k/16*Math.PI*2,x=t.x+Math.sin(a)*d,y=t.z+Math.cos(a)*d;
              if(window.__SOMA__.blockedIn(z.id,x,y,.36))continue;const p=N.sightPoint({x,z:y},t);if(!p||lineBlocked(x,y,p.x,p.z))continue;
              out.push({cell:z.v52CellId,id:it.id,title:it.title,d,x,y,yaw:Math.atan2(t.x-x,t.z-y)});break search;}
            if(out.length>=6)break;}
          return out;});
        scanned.push({cell,...await pa.evaluate(()=>{const L=window.__SOMA_BILLBOARDS79__.list();return {panels:L.length,hackable:L.filter(i=>i.hackable).length};}),spots:spots.length});
        for(const sp of spots){
          await pa.evaluate(sp=>{const c=window.__SOMA__.camera;c.x=sp.x;c.z=sp.y;c.yaw=sp.yaw;c.pitch=0;},sp);await pa.waitForTimeout(600);
          if(await pa.evaluate(()=>window.__SOMA_NETRUN79__.target()?.id)===sp.id){hit=sp;break;}
        }
        if(hit)break;
      }
      report.adScan=scanned;
      if(!hit){ // diagnostics, then the conceptual city (the objective validates on the netrun counter wherever the ad is)
        report.realAdDiagnostics=await pa.evaluate(()=>{const N=window.__SOMA_NETRUN79__,b=window.__SOMA_BILLBOARDS79__,S=window.__SOMA__,z=S.zone,cam=S.camera,L=b.list();
          const out={cell:z.v52CellId,count:L.length,hackable:L.filter(i=>i.hackable).length,snap:(({count,loading,failed,textures})=>({count,loading,failed,textures:textures.length}))(b.snapshot()),
            sight61:!!window.__SOMA_SIGHT61__?.activeFor?.(z),camY:cam.y,tries:[]};
          for(const it of L.filter(i=>i.hackable).slice(0,4))for(const d of [4,7,10]){const n=it.normal||{x:0,z:1},x=it.x+n.x*d,y=it.z+n.z*d;
            cam.x=x;cam.z=y;cam.yaw=Math.atan2(it.x-x,it.z-y);cam.pitch=0;const p=N.sightPoint({x,z:y},it);
            out.tries.push({id:it.id,title:it.title,y:it.y,d,blocked:S.blockedIn(z.id,x,y,.36),sight:!!p,line:p?lineBlocked(x,y,p.x,p.z):null,
              eyeCam:window.__SOMA_SIGHT61__?.eyePoint?.(x,y)??null,eyeAd:p?window.__SOMA_SIGHT61__?.eyePoint?.(p.x,p.z)??null:null,target:N.target()?.id||null,status:JSON.stringify(N.status?.()||null).slice(0,300)});}
          return out;});
        process.stderr.write('[v79 places] no real-cell ad aimed: '+JSON.stringify(report.realAdDiagnostics).slice(0,3000)+'\n');
        // Keep going so that the later steps are still observed; the run is failed at the end.
        await pa.evaluate(()=>window.__SOMA_CYBER79__.enterCyberspace());await pa.waitForTimeout(800);
        for(const id of ['couronne-exterior','station-exterior','port-exterior','corniche-exterior','velours-exterior','forge-exterior']){
          if(!await pa.evaluate(id=>!!WORLD.zones[id]&&window.__SOMA__.enterZone(id),id))continue;await pa.waitForTimeout(600);
          const sp=await pa.evaluate(()=>{const N=window.__SOMA_NETRUN79__,b=window.__SOMA_BILLBOARDS79__;
            for(const t of b.list().filter(i=>i.hackable&&!i.hacked&&(!i.zoneId||i.zoneId===zone.id)))for(const dist of [4,6,8,3,10])for(let k=0;k<16;k++){
              const a=k/16*Math.PI*2,x=t.x+Math.sin(a)*dist,zz=t.z+Math.cos(a)*dist;if(blocked(zone,x,zz,.36))continue;const p=N.sightPoint({x,z:zz},t);if(!p||lineBlocked(x,zz,p.x,p.z))continue;
              camera.x=x;camera.z=zz;camera.yaw=Math.atan2(t.x-x,t.z-zz);camera.pitch=0;return {cell:'cyberspace:'+zone.id,id:t.id,title:t.title};}
            return null;});
          if(sp){await pa.waitForTimeout(500);if(await pa.evaluate(()=>window.__SOMA_NETRUN79__.target()?.id)===sp.id){hit=sp;break;}}
        }
        assert(hit,'a hackable ad even in the conceptual city');
      }
      // The « Rupture réseau » event (arsenal79) legitimately refuses counter-ads: kept out of this step.
      await pa.evaluate(()=>window.__SOMA_ARSENAL79__?.forceEvent?.(null));
      await pa.waitForTimeout(700);const hudHack=(await A.hud()).text;await A.shot('A-07-pub-visee');
      if(!report.realAdDiagnostics)assert.match(hudHack,/^PRISE EN MAIN 4\/6 · Piratez une première publicité — .+ à \d+ m/);
      await pa.keyboard.down('Digit8');
      await pa.waitForFunction(()=>window.__SOMA_NETRUN79__.snapshot().counts.completed>=1,null,{timeout:30000});
      await pa.keyboard.up('Digit8');
      const g=await A.waitGuide('talk');await pa.evaluate(()=>window.__SOMA_ARSENAL79__?.releaseEvent?.());
      await A.relaunch();assert.equal((await A.guide()).key,'talk');
      if(report.realAdDiagnostics){await pa.evaluate(()=>window.__SOMA_CYBER79__.enterReal());await pa.waitForFunction(()=>window.__SOMA__.zone?.v52District&&window.__SOMA__.zone.static,null,{timeout:120000});}
      return {hit,scanned,hudWithoutAd:hudNone.text,hud:hudHack,guide:g,counts:await pa.evaluate(()=>window.__SOMA_NETRUN79__.snapshot().counts)};
    });
    await step('A-guide-5-first-character-met',async()=>{
      await A.enterCell('V52-MC-42');
      const hud=await A.waitHud(/^PRISE EN MAIN 5\/6 · Parlez à /);
      await pa.waitForFunction(()=>window.__SOMA__.zone.actors.some(a=>a.id==='people79-P01'));
      await A.faceAndPress('people79-P01',/Parler — Maëlle Darse/);await A.title(/Maëlle Darse/);
      const g=await A.waitGuide('codex');await pa.evaluate(()=>closeModals());await pa.waitForTimeout(400);return {hud:hud.text,guide:g};
    });
    await step('A-guide-6-codex-from-pause-menu-then-done',async()=>{
      await A.waitHud(/^PRISE EN MAIN 6\/6 · Ouvrez le Codex/);
      await pa.keyboard.press('Escape');await pa.waitForFunction(()=>document.getElementById('pause').classList.contains('open'));
      assert.equal(await pa.evaluate(()=>document.getElementById('places79SkipButton').hidden),false,'skip offered while the guide runs');
      await pa.evaluate(()=>document.getElementById('codex79Button').click());
      await pa.waitForFunction(()=>window.__SOMA_CODEX79__.isOpen());
      const g=await A.waitGuide('done');
      await pa.evaluate(()=>window.__SOMA_CODEX79__.open('interieurs'));await pa.waitForTimeout(500);
      const page=await pa.evaluate(()=>document.getElementById('v79-codex').textContent);
      assert.match(page,/Intérieurs visitables et points d’entrée de l’histoire/);assert.match(page,/Le Zinc du Lacydon/);assert.match(page,/visité 1 fois/);
      assert.match(page,/Acte I · Les tours de l’Incarnation/);assert.match(page,/Prise en main\s*terminée/);
      await A.shot('A-08-codex-interieurs');
      assert.equal(await pa.evaluate(()=>document.getElementById('places79SkipButton').hidden),true,'no skip once finished');
      await pa.evaluate(()=>closeModals());await pa.waitForTimeout(600);
      const hud=await A.waitHud(/^ACTE I · Les tours de l’Incarnation — point d’entrée : Station Zéro \(V52-MC-14\)$/);
      await A.shot('A-09-objectif-acte');
      return {guide:g,hud:hud.text};
    });
    let homePose,homeFacts;
    await step('A-home-rest-chest-wardrobe',async()=>{
      await A.enterCell('V52-MC-14');
      await pa.waitForFunction(()=>window.__SOMA_PLACES79__.door('appartement')&&window.__SOMA__.zone.interactables.some(o=>o.id==='places79-act-1'),null,{timeout:90000});
      const door=await pa.evaluate(()=>window.__SOMA_PLACES79__.door('appartement'));
      const o=await A.through('appartement','A-10-chambre');homePose=o.near;
      const z=await pa.evaluate(()=>({type:window.__SOMA__.zone.type,points:window.__SOMA__.zone.interactables.map(p=>p.type).sort()}));
      assert.equal(z.type,'v28-hideout');assert.deepEqual(z.points,['places79Exit','places79Service','places79Service','places79Service','v28Bed','v28Stash']);
      await pa.evaluate(()=>{const c=window.__SOMA__.camera;c.x=0;c.z=5;c.yaw=Math.PI;c.pitch=-.05;});await pa.waitForTimeout(1500);await A.shot('A-11-chambre-interieur');
      // Rest on the native bed: time, health and tension move through the native owner.
      await pa.evaluate(()=>{const s=window.__SOMA__.state;s.health=60;s.tension=40;});
      const before=await pa.evaluate(()=>({time:window.__SOMA__.state.time,health:window.__SOMA__.state.health,tension:window.__SOMA__.state.tension}));
      const bed=await A.findId({type:'v28Bed'});await A.faceAndPress(bed,/Se reposer/);await A.title(/Repos de planque/);await A.click('Se reposer');
      const after=await pa.evaluate(()=>({time:window.__SOMA__.state.time,health:window.__SOMA__.state.health,tension:window.__SOMA__.state.tension,notice:document.getElementById('notice').textContent}));
      assert(after.health>before.health,'rest restores health: '+JSON.stringify(after));assert(after.tension<before.tension,'rest lowers tension');assert.notEqual(after.time,before.time,'rest advances the clock');
      // Chest: the native hideout reserve (v28). One gel goes from the bag to the chest.
      const chest=await A.findId({type:'v28Stash'});await A.faceAndPress(chest,/Ouvrir le coffre/);
      await pa.waitForFunction(()=>document.getElementById('fabricator28').classList.contains('open'));
      await pa.click('[data-v28-tab="stash"]');const bag=await pa.evaluate(()=>({...window.__SOMA__.state.player28.consumables}));
      await pa.click('[data-v28-store="medgel"]');await pa.waitForTimeout(300);await A.shot('A-12-chambre-coffre');
      const stash=await pa.evaluate(()=>({bag:{...window.__SOMA__.state.player28.consumables},chest:{...window.__SOMA__.state.player28.stash.consumables}}));
      assert.equal(stash.chest.medgel,1);assert.equal(stash.bag.medgel,bag.medgel-1);
      await pa.evaluate(()=>closeModals());await pa.waitForTimeout(300);
      // Wardrobe: the arsenal79 wardrobe.
      const ward=await pa.evaluate(()=>window.__SOMA__.zone.interactables.find(o=>o.service==='wardrobe').id);
      await A.faceAndPress(ward,/Ouvrir la garde-robe/);await pa.waitForFunction(()=>{const w=document.getElementById('v79-wardrobe');return w&&!w.hidden;});
      await A.shot('A-13-chambre-garde-robe');await pa.evaluate(()=>{window.__SOMA_ARSENAL79__.closeWardrobe();closeModals();});await pa.waitForTimeout(300);
      // Workshop: the native hideout bench is seen by the workshop79 owner.
      const here=await pa.evaluate(()=>window.__SOMA_WORKSHOP79__.here());assert(here.includes('atelier'),'general bench of the hideout type');
      homeFacts={time:after.time,health:after.health,tension:after.tension,chest:stash.chest.medgel,bag:stash.bag.medgel};
      return {door,zone:z,before,after,stash,here};
    });
    await step('A-reload-inside-keeps-rest-chest-and-door',async()=>{
      await pa.evaluate(()=>window.__SOMA__.save());await pa.waitForTimeout(1500);
      await pa.reload({waitUntil:'domcontentloaded'});await A.ready();
      const s=await pa.evaluate(()=>({zone:window.__SOMA__.zone.id,cell:window.__SOMA__.zone.v52CellId||null,time:window.__SOMA__.state.time,health:window.__SOMA__.state.health,
        tension:window.__SOMA__.state.tension,chest:window.__SOMA__.state.player28.stash.consumables.medgel,bag:window.__SOMA__.state.player28.consumables.medgel,
        rec:window.__SOMA_PLACES79__.record(),errors:window.__SOMA_PLACES79__.snapshot().errors}));
      assert.equal(s.chest,homeFacts.chest,'chest content kept');assert.equal(s.bag,homeFacts.bag);
      assert(Math.abs(s.health-homeFacts.health)<1.5,'rested health kept');assert(Math.abs(s.tension-homeFacts.tension)<3,'rested tension kept');
      assert(Math.abs(((s.time-homeFacts.time+36)%24)-12)<1,'clock kept after the rest: '+s.time+' vs '+homeFacts.time);
      assert.deepEqual(s.rec.guide,{status:'done',step:0},'guide never restarts');assert.equal(s.rec.visits.appartement,1);assert.equal(s.rec.visits.bar,1);
      let cam;
      if(s.zone==='places79:appartement'){ // resumed inside: leave through the door
        assert.equal(s.rec.inside.id,'appartement');cam=await A.out();
      }else{ // resumed in the street: the runtime puts the player back at the door
        assert.equal(s.cell,'V52-MC-14');await pa.waitForFunction(()=>window.__SOMA_PLACES79__.record().inside===null);cam=await A.cam();
      }
      assert.equal(cam.zone,'geo:V52-MC-14');assert(Math.hypot(cam.x-homePose.x,cam.z-homePose.y)<.6,'back at the room door: '+JSON.stringify({cam,homePose}));
      await A.shot('A-14-chambre-retour-rue');
      assert.deepEqual(s.errors,[]);
      return {resumedIn:s.zone,cam,entered:homePose,state:s};
    });
    await step('A-act-entry-point-leads-to-sequence-and-back',async()=>{
      await pa.waitForFunction(()=>window.__SOMA__.zone.interactables.some(o=>o.id==='places79-act-1'),null,{timeout:90000});
      const hud=await A.waitHud(/^ACTE I · Les tours de l’Incarnation — point d’entrée à \d+ m \(touche E\)$/);
      const near=await A.faceAndPress('places79-act-1',/Point d’entrée — Acte I · Les tours de l’Incarnation/);
      await A.title(/Les tours de l’Incarnation/);const d=await A.dialogue();
      assert.equal(d.mood,'POINT D’ENTRÉE');assert.match(d.meta,/^ACTE I · 0\/8$/);assert.match(d.text,/Station Zéro \(cellule V52-MC-14\)/);assert.match(d.text,/cyberespace de Néo-Massilia/);
      await A.shot('A-15-acte-point-entree');
      const campaign=await pa.evaluate(()=>JSON.stringify(window.__SOMA__.state.campaign25));
      await A.click('Plonger vers');
      await pa.waitForFunction(()=>window.__SOMA__.zone&&!window.__SOMA__.zone.v52District&&!window.__SOMA__.zone.places79);await pa.waitForTimeout(1200);
      const inSeq=await pa.evaluate(()=>({zone:window.__SOMA__.zone.id,desk:V25_DATA.deskZone,rec:window.__SOMA_PLACES79__.record(),
        deskPoint:window.__SOMA__.zone.interactables.some(o=>/desk|campaign|Campaign/i.test(o.type||'')),badge:!document.getElementById('v79-cyber-badge').hidden}));
      assert.equal(inSeq.zone,inSeq.desk,'the act desk of the existing sequence');assert.equal(inSeq.rec.dive.act,1);assert.equal(inSeq.rec.dive.cell,'V52-MC-14');assert.equal(inSeq.badge,true);
      const seqHud=await A.waitHud(/^ACTE I · séquence dans le cyberespace — retour/);
      await A.shot('A-16-acte-sequence-cyberespace');
      assert.equal(await pa.evaluate(()=>JSON.stringify(window.__SOMA__.state.campaign25)),campaign,'the entry point writes nothing in the story state');
      // Back through the existing pause-menu switch.
      await pa.evaluate(()=>{openModal('pause');document.getElementById('cyber79Button').click();});
      await pa.waitForFunction(()=>window.__SOMA__.zone?.v52CellId==='V52-MC-14'&&window.__SOMA_PLACES79__.record().dive===null,null,{timeout:120000});await pa.waitForTimeout(1200);
      const cam=await A.cam();assert(Math.hypot(cam.x-near.x,cam.z-near.y)<.6,'back at the entry point: '+JSON.stringify({cam,near}));
      await A.shot('A-17-acte-retour');
      const acts=await pa.evaluate(()=>window.__SOMA_PLACES79__.acts().map(a=>({n:a.n,done:a.done,total:a.total,locked:a.locked,target:a.target,cell:a.cell})));
      assert.equal(acts.length,6);assert(acts.every(a=>a.total>0),'every act reads its owner');assert.equal(acts[3].total,1);assert.equal(acts[1].locked,true);assert.equal(acts[3].locked,true);
      return {hud:hud.text,dialogue:d,inSeq,seqHud:seqHud.text,cam,near,acts};
    });
    await step('A-kosa-support-only-with-standing',async()=>{
      // Act IV prepared at step 3 (Act III closed), in the existing owner; then the real node dialogue.
      await pa.evaluate(()=>{const V=window.__SOMA_V45__.state();
        for(const op of window.__SOMA_V45__.operations)if(op.id!=='bail-du-reel')Object.assign(V.operations[op.id],{status:'done',paid:true,step:op.steps.length});
        Object.assign(V.operations['bail-du-reel'],{status:'active',step:2,acceptedAt:Date.now()});V.tracked={kind:'operation',id:'bail-du-reel'};window.__SOMA_V45__.save();});
      await pa.evaluate(()=>window.__SOMA_CYBER79__.enterCyberspace());await pa.waitForFunction(()=>!window.__SOMA__.zone?.v52District);
      await pa.evaluate(()=>window.__SOMA__.enterZone('couronne-interiorC'));await pa.waitForFunction(()=>window.__SOMA__.zone?.id==='couronne-interiorC');await pa.waitForTimeout(1500);
      const reach=()=>pa.evaluate(()=>{const z=window.__SOMA__.zone,o=z.interactables.find(o=>o.type==='v45OperationNode'&&o.operationId==='bail-du-reel'&&o.step===2);
        if(!o)return null;const c=window.__SOMA__.camera;c.x=o.x+1.2;c.z=o.z;c.yaw=Math.PI/2;closeModals();return {result:objectDialogue(o),label:o.label};});
      const standing0=await pa.evaluate(()=>window.__SOMA_ACT4_79__.kosaSupport());assert.equal(standing0.open,false);
      assert((await reach())?.result,'node reached');await pa.waitForTimeout(400);
      const without=await A.dialogue();
      assert(!without.choices.some(t=>/KŌSA/.test(t)),'no KŌSA support without standing');assert.equal(without.choices.length,3);
      await A.shot('A-18-acte4-sans-kosa');
      await pa.evaluate(()=>{closeModals();window.__SOMA_FACTIONS79__.adjust('kosa',3,'test');});
      const standing=await pa.evaluate(()=>window.__SOMA_ACT4_79__.kosaSupport());assert.equal(standing.open,true);
      assert((await reach())?.result);await pa.waitForTimeout(400);
      const withK=await A.dialogue();
      assert(withK.choices.some(t=>/Soutien KŌSA/.test(t)));assert.equal(withK.choices.length,4,'the three historical choices stay');assert.match(withK.text,/Passage Hikari/);
      await A.shot('A-19-acte4-soutien-kosa');
      const energy=await pa.evaluate(()=>{const d=window.__SOMA_V42__.state().cyberdeck;d.energy=Math.max(d.energy,60);return d.energy;});
      await A.click('Soutien KŌSA');
      await pa.waitForFunction(()=>window.__SOMA_ACT4_79__.snapshot().step>=3,null,{timeout:60000});
      const end=await pa.evaluate(()=>({act4:window.__SOMA_ACT4_79__.snapshot(),energy:window.__SOMA_V42__.state().cyberdeck.energy}));
      assert.equal(end.act4.approach,'hack');assert.equal(end.act4.support,'kosa');
      assert(end.energy<=energy-standing.hackCost+3&&end.energy>energy-35+3,'reduced charge debited: '+energy+' -> '+end.energy);
      return {standing0,standing,without:without.choices,withK:withK.choices,energyBefore:energy,end};
    });
    report.errorsA=await pa.evaluate(()=>window.__SOMA_PLACES79__.snapshot().errors);
    await A.close();

    // ===================== continuity B =====================
    const B=await open('B');const pb=B.page;
    await step('B-guide-skipped-from-pause-menu',async()=>{
      await pb.goto(opts.url,{waitUntil:'domcontentloaded'});await B.ready();
      await pb.waitForFunction(()=>window.__SOMA_PLACES79__.guide().status==='active');
      await B.waitHud(/^PRISE EN MAIN 1\/6/);
      await pb.keyboard.press('Escape');await pb.waitForFunction(()=>document.getElementById('pause').classList.contains('open'));
      await B.shot('B-01-menu-pause-passer');
      await pb.evaluate(()=>document.getElementById('places79SkipButton').click());
      const g=await B.guide();assert.equal(g.status,'skipped');
      await pb.evaluate(()=>closeModals());
      const hud=await B.waitHud(/^ACTE I · /);
      await pb.evaluate(()=>window.__SOMA__.save());await pb.waitForTimeout(1500);
      await pb.reload({waitUntil:'domcontentloaded'});await B.ready();await pb.waitForTimeout(2500);
      const after=await B.guide();assert.equal(after.status,'skipped','never proposed again');
      const hud2=await B.hud();assert.doesNotMatch(hud2.text,/PRISE EN MAIN/);
      assert.equal(await pb.evaluate(()=>document.getElementById('places79SkipButton')?.hidden),true);
      return {skipped:g,hud:hud.text,afterReload:after,hudAfterReload:hud2.text};
    });
    await step('B-closed-hours-refusal',async()=>{
      await B.enterCell('V52-MC-33');await pb.evaluate(()=>{window.__SOMA__.state.time=5;window.__SOMA__.state.credits=600;});
      // Same door as in continuity A although this cell was restored by a reload (no native v51 entrances then).
      const door=await pb.evaluate(()=>window.__SOMA_PLACES79__.door('bar'));assert.match(door.source,/osm\/(way|relation)\/\d+/);
      assert(Math.hypot(door.x-barDoor.x,door.z-barDoor.z)<.05,'door at the same place after a reload: '+JSON.stringify({door,barDoor}));const id=door.id;
      await B.faceAndPress(id,/Entrer — Le Zinc du Lacydon/);await B.title(/Le Zinc du Lacydon/);
      const d=await B.dialogue();assert.match(d.text,/fermé à cette heure \(11 h – 02 h\)/);assert.equal(d.choices.length,1);assert.match(d.choices[0],/Rester dehors/);
      const api=await pb.evaluate(()=>{closeModals();return window.__SOMA_PLACES79__.enter('bar');});assert.equal(api.ok,false);
      assert.equal(await pb.evaluate(()=>window.__SOMA__.zone.id),'geo:V52-MC-33');
      await pb.evaluate(()=>{window.__SOMA__.state.time=15;});
      return {dialogue:d,api};
    });
    await step('B-arcade-hall-cabinet',async()=>{
      await B.enterCell('V52-MC-42');await pb.waitForFunction(()=>window.__SOMA_PLACES79__.door('arcade'),null,{timeout:90000});
      const o=await B.through('arcade','B-02-arcade');
      const cabs=await pb.evaluate(()=>window.__SOMA__.zone.interactables.filter(p=>p.type==='places79Cabinet').map(p=>({id:p.id,label:p.label,arcadeId:p.arcadeId})));
      assert.equal(cabs.length,28);const plan=await pb.evaluate(()=>window.__SOMA_PLACES79__.HALL.map(m=>m[0]));assert.deepEqual(cabs.map(c=>c.arcadeId),plan);
      assert.equal(await pb.evaluate(()=>window.__SOMA__.zone.colliders.filter(c=>c.tag==='cabinet').length),28,'every cabinet has a body, not only a floating screen');
      await pb.evaluate(()=>{const c=window.__SOMA__.camera;c.x=0;c.z=5;c.yaw=Math.PI;c.pitch=-.03;});await pb.waitForTimeout(1500);await B.shot('B-03-arcade-interieur');
      // Every machine of the hall answers to the real E key from where a player stands, and opens its own game.
      for(const c of cabs.slice(1)){await B.faceAndPress(c.id,/^Borne — /);await pb.waitForFunction(()=>window.__SOMA_ARCADE79__.isOpen(),null,{timeout:30000});
        assert.equal(await pb.evaluate(()=>window.__SOMA_ARCADE79__.inspect().id),c.arcadeId);await pb.evaluate(()=>{window.__SOMA_ARCADE79__.close();try{closeModals();}catch{}});await pb.waitForTimeout(150);}
      await B.faceAndPress(cabs[0].id,/^Borne — /);
      await pb.waitForFunction(()=>window.__SOMA_ARCADE79__.isOpen(),null,{timeout:30000});await pb.waitForTimeout(800);await B.shot('B-04-arcade-borne');
      const ins=await pb.evaluate(()=>window.__SOMA_ARCADE79__.inspect());assert.equal(ins.id,cabs[0].arcadeId);
      await pb.evaluate(()=>window.__SOMA_ARCADE79__.close());await pb.waitForTimeout(500);await pb.evaluate(()=>{try{closeModals();}catch{}});
      const cam=await B.out();assert(Math.hypot(cam.x-o.near.x,cam.z-o.near.y)<.6);
      return {door:o.door,cabinets:cabs,opened:ins.id,back:cam};
    });
    await step('B-capture-floor-gacha-and-claws',async()=>{
      await B.enterCell('V52-MC-E02-S03');await pb.waitForFunction(()=>window.__SOMA_PLACES79__.door('capture'),null,{timeout:90000});
      await pb.evaluate(()=>{window.__SOMA__.state.time=15;});await pb.waitForTimeout(2500);
      const o=await B.through('capture','B-10-capture');
      const view=async(x,z,yaw,pitch,name)=>{await pb.evaluate(([x,z,yaw,pitch])=>{const c=window.__SOMA__.camera;c.x=x;c.z=z;c.yaw=yaw;c.pitch=pitch;},[x,z,yaw,pitch]);await pb.waitForTimeout(1200);await B.shot(name);};
      await view(0,11,Math.PI,-.04,'B-11-capture-salle');await view(-9,-7.6,Math.PI,-.08,'B-12-capture-pinces');await view(-14.5,-1.3,-Math.PI/2,-.02,'B-13-capture-gacha');
      const cabs=await pb.evaluate(()=>window.__SOMA__.zone.interactables.filter(p=>p.type==='places79Cabinet').map(p=>({id:p.id,label:p.label,arcadeId:p.arcadeId,options:p.arcadeOptions||null})));
      assert.equal(cabs.length,23);
      assert.deepEqual(await pb.evaluate(()=>['cabinet','gacha'].map(t=>window.__SOMA__.zone.colliders.filter(c=>c.tag===t).length)),[15,8]);
      // Every machine answers to the real E key from where a player stands, and opens the right game.
      for(const c of cabs){await B.faceAndPress(c.id,c.options?/^Gacha — /:/^Borne — /);
        await pb.waitForFunction(()=>window.__SOMA_ARCADE79__.isOpen(),null,{timeout:30000});
        const i=await pb.evaluate(()=>window.__SOMA_ARCADE79__.inspect());assert.equal(i.id,c.arcadeId);if(c.options)assert.equal(i.options.serie,c.options.serie);
        await pb.evaluate(()=>{window.__SOMA_ARCADE79__.close();try{closeModals();}catch{}});await pb.waitForTimeout(150);}
      // One gacha played with the keyboard: token, three cranks, capsule, figure kept in the record and on the shelf.
      const g=cabs.find(c=>c.options?.serie==='gabians');await B.faceAndPress(g.id,/^Gacha — Gabians déguisés$/);
      await pb.waitForFunction(()=>window.__SOMA_ARCADE79__.isOpen());await pb.waitForTimeout(600);await B.shot('B-14-gacha-titre');
      for(const act of ['setup','start'])await pb.locator(`#arcade79 button[data-act="${act}"]`).first().click();
      const game=()=>pb.evaluate(()=>window.__SOMA_ARCADE79__.inspect().game);
      await pb.waitForFunction(()=>window.__SOMA_ARCADE79__.inspect().screen==='play',null,{timeout:60000});assert.equal((await game()).machine,'gabians');
      await pb.waitForTimeout(1500);await B.shot('B-15-gacha-choix');
      for(let i=0;i<4;i++){await pb.keyboard.press('Space');await pb.waitForTimeout(150);}
      await pb.waitForFunction(()=>window.__SOMA_ARCADE79__.inspect().game?.phase==='capsule',null,{timeout:30000});await pb.keyboard.press('Space');await pb.waitForTimeout(500);
      const opened=await game();assert.equal(opened.phase,'open');assert.equal(opened.won.length,1);await B.shot('B-16-gacha-capsule-ouverte');
      await pb.keyboard.press('Space');await pb.waitForTimeout(200);await pb.keyboard.press('l');
      await pb.waitForFunction(()=>window.__SOMA_ARCADE79__.inspect().screen==='results',null,{timeout:30000});
      await pb.evaluate(()=>{window.__SOMA_ARCADE79__.close();try{closeModals();}catch{}});await pb.waitForTimeout(400);
      const kept=await pb.evaluate(()=>window.__SOMA_ARCADE79__.records().games['mur-de-gacha'].prizes);assert.deepEqual(kept,opened.won);
      await B.faceAndPress('places79-capture-prizes',/Comptoir des lots/);await B.title(/étage capture/);
      const d=await B.dialogue();assert.match(d.text,/Lots gagnés : 1 sur \d+/);assert.match(d.text,/Mur de Gacha : /);await B.shot('B-17-comptoir-des-lots');
      const cam=await B.out();assert(Math.hypot(cam.x-o.near.x,cam.z-o.near.y)<.6);
      return {door:o.door,machines:cabs.length,opened,kept,back:cam};
    });
    await step('B-clinic-heal-and-bench',async()=>{
      await B.enterCell('V52-MC-E06-N05');await pb.waitForFunction(()=>window.__SOMA_PLACES79__.door('clinique'),null,{timeout:90000});
      const door=await pb.evaluate(()=>window.__SOMA_PLACES79__.door('clinique'));
      await B.through('clinique','B-05-clinique');
      await pb.evaluate(()=>{const s=window.__SOMA__.state;s.health=30;s.credits=100;});
      await B.faceAndPress('places79-clinique-reception',/Accueil — soins/);await B.title(/Clinique des Craies/);
      const d=await B.dialogue();assert.match(d.text,/Soins complets : 45 CR/);await B.shot('B-06-clinique-accueil');await B.click('Se faire soigner');
      const s=await pb.evaluate(()=>({health:window.__SOMA__.state.health,credits:window.__SOMA__.state.credits,here:window.__SOMA_WORKSHOP79__.here()}));
      assert.equal(s.credits,55);assert(s.health>=95,'healed to the maximum: '+s.health);assert.deepEqual(s.here,['soins'],'the diagnostic table is a « soins » installation of the workshop');
      // Already at the maximum: refused, nothing charged.
      const again=await pb.evaluate(()=>window.__SOMA_PLACES79__.heal());assert.equal(again.ok,false);assert.match(again.reason,/déjà au maximum/);assert.equal(await pb.evaluate(()=>window.__SOMA__.state.credits),55);
      await B.faceAndPress('places79-clinique-diag',/Table de diagnostic/);await B.title(/Clinique des Craies/);await B.click('Ouvrir l’atelier');
      await pb.waitForFunction(()=>{const w=document.getElementById('v79-workshop');return w&&!w.hidden;});await B.shot('B-07-clinique-atelier');
      await pb.evaluate(()=>{window.__SOMA_WORKSHOP79__.close();closeModals();});await pb.waitForTimeout(300);
      await B.out();
      return {door,dialogue:d.text.slice(0,300),state:s,again};
    });
    await step('B-office-debt-and-act-files',async()=>{
      await B.relaunch();
      await B.enterCell('V52-MC-W01-S03');await pb.waitForFunction(()=>window.__SOMA_PLACES79__.door('bureau'),null,{timeout:90000});
      await pb.evaluate(()=>{window.__SOMA__.state.time=10;window.__SOMA__.state.credits=100;});
      await B.through('bureau','B-08-bureau');
      const before=await pb.evaluate(()=>({debt:window.__SOMA__.state.debt,credits:window.__SOMA__.state.credits}));
      await B.faceAndPress('places79-bureau-desk',/Guichet des recours/);await B.title(/Permanence de la Chambre Civique/);await B.click('Régler une échéance');
      const after=await pb.evaluate(()=>({debt:window.__SOMA__.state.debt,credits:window.__SOMA__.state.credits}));
      assert.equal(after.credits,before.credits-40);assert(Math.abs(after.debt-Math.max(0,before.debt-4))<.5,'debt −4: '+before.debt+' -> '+after.debt);
      await B.faceAndPress('places79-staff-bureau-0',/Parler — Greffière Lenoir/);await B.title(/Permanence de la Chambre Civique/);await B.click('Terminal — dossiers des actes');
      await B.title(/Terminal — dossiers des actes/);const files=await B.dialogue();
      assert.equal(files.choices.length,7);assert.match(files.text,/▶ Acte I · Les tours de l’Incarnation — 0\/8 · Station Zéro \(V52-MC-14\)/);assert.match(files.text,/Acte VI · Trame de vérité/);
      await B.shot('B-09-bureau-dossiers');await pb.evaluate(()=>closeModals());await pb.waitForTimeout(300);
      await B.out();
      return {before,after,files:files.text.slice(0,700)};
    });
    await step('B-workshop-benches',async()=>{
      await B.enterCell('V52-MC-E00-N05');await pb.waitForFunction(()=>window.__SOMA_PLACES79__.door('atelier'),null,{timeout:90000});
      await pb.evaluate(()=>{window.__SOMA__.state.time=10;});
      const o=await B.through('atelier','B-10-atelier');
      const here=await pb.evaluate(()=>window.__SOMA_WORKSHOP79__.here());assert(here.includes('atelier'),'workshop installation: '+here);
      await pb.evaluate(()=>{const c=window.__SOMA__.camera;c.x=0;c.z=6;c.yaw=Math.PI;c.pitch=-.05;});await pb.waitForTimeout(1500);await B.shot('B-11-atelier-interieur');
      const id=await pb.evaluate(()=>window.__SOMA__.zone.interactables.find(p=>p.service==='bench').id);
      await B.faceAndPress(id,/Établi de l’atelier/);await B.title(/Atelier libre des carrosseries/);await B.click('Ouvrir l’atelier');
      await pb.waitForFunction(()=>{const w=document.getElementById('v79-workshop');return w&&!w.hidden;});
      await pb.evaluate(()=>{window.__SOMA_WORKSHOP79__.close();closeModals();});await pb.waitForTimeout(300);
      const cam=await B.out();assert(Math.hypot(cam.x-o.near.x,cam.z-o.near.y)<.6);
      return {door:o.door,source:o.dialogue.text.slice(0,200),here};
    });
    report.errorsB=await pb.evaluate(()=>window.__SOMA_PLACES79__.snapshot().errors);
    await B.close();
    assert.deepEqual(report.errorsA,[]);assert.deepEqual(report.errorsB,[]);
    assert.deepEqual(report.pageErrors,[]);
    assert(!report.realAdDiagnostics,'the first ad must be hackable in a real cell');
    report.passed=true;
  }catch(e){report.failure=String(e.stack||e);process.exitCode=1;
    try{await current?.shot('failure');report.failureState=await current?.page.evaluate(()=>({zone:window.__SOMA__?.zone?.id,snap:window.__SOMA_PLACES79__?.snapshot(),
      dialogue:document.getElementById('dialogueTitle')?.textContent,notice:document.getElementById('notice')?.textContent,modal:document.querySelector('.modal.open')?.id||null}));}catch{}}
  finally{await fs.writeFile(path.join(opts.output,'report.json'),JSON.stringify(report,null,2));await browser.close();
    process.stderr.write(`[v79 places] ${report.passed?'PASSED':'FAILED'} · ${opts.output}/report.json\n`);
    if(report.failure)process.stderr.write(report.failure.slice(0,1500)+'\n');}
})();
