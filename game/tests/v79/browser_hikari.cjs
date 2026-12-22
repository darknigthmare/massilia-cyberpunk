#!/usr/bin/env node
'use strict';
// Browser check of the Passage Hikari (Cours Julien): owners registered, bilingual signs on the
// real buildings (captures), HUD banner, illustrated loading screen, E-fiche with NPC portrait,
// one quest end to end through the native v20 contract (single payment), café loop, free capsule,
// event, bornes (played if __SOMA_ARCADE79__ exists, otherwise the Codex fallback), Codex KŌSA and
// pages, counter-ad effects, then a real save/reload with the v37 saver and an old save without
// any Hikari data.
// Usage: node tests/v79/browser_hikari.cjs [--url URL] [--output DIR]
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8838/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-hikari'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}
const QUEST='hikari-derniere-borne';
// In page: put the player on a free spot facing an object, with a clear real line of sight (as browser_netrun).
function placeFacing(spec){
  const N=window.__SOMA_NETRUN79__,cam=camera,z=zone,t=spec.target;
  for(const dist of spec.distances)for(let k=0;k<16;k++){
    const a=k/16*Math.PI*2,x=t.x+Math.sin(a)*dist,zz=t.z+Math.cos(a)*dist;
    if(blocked(z,x,zz,.36))continue;
    const p=N.sightPoint({x,z:zz},t);
    if(!p||lineBlocked(x,zz,p.x,p.z))continue;
    cam.x=x;cam.z=zz;cam.yaw=Math.atan2(t.x-x,t.z-zz);cam.pitch=0;return {x,z:zz,dist};
  }
  return null;
}
const SIGN_SHOTS=['circuit-16','pixel-de-sel','studio-avatar','maison-dentelle','neko-hologram'];

(async()=>{
  const report={schema:'soma/browser-hikari/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL (SwiftShader); camera placed by script; dialogue choices clicked in the DOM; not a human playthrough.']};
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
  const step=async(name,fn)=>{process.stderr.write('[v79 hikari] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  const shot=name=>page.screenshot({path:path.join(opts.output,name+'.png')});
  const ready=async()=>{
    await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_HIKARI79__);
    await page.click('#continueGame');
    await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});
    await page.waitForTimeout(1200);
  };
  const enter=async cell=>{
    if(await page.evaluate(()=>window.__SOMA__.zone?.v52CellId)===cell)return;
    assert(await page.evaluate(c=>window.__SOMA_V54__.enter(c),cell),'cell entry '+cell);
    await page.waitForFunction(c=>window.__SOMA__.zone?.v52CellId===c&&window.__SOMA__.zone.static,cell);
    await page.waitForTimeout(1200);
  };
  // Stand next to a « Bornes » point; each try waits for frames, since the eye altitude (used by the sight line) follows the ground per frame.
  const standAtBornes=async id=>{
    const h=await page.waitForFunction(id=>{const S=window.__SOMA__,c=S.camera,o=window.__SOMA_HIKARI79__.points().find(p=>p.id==='hikari79-bornes-'+id);if(!o)return false;
      const n=S.nearest?.();if(n?.ref?.id===o.id&&window.__standFor===id)return n.label;
      if(window.__standFor!==id){window.__standFor=id;window.__standTry=0;}
      for(let i=0;i<64;i++){const t=window.__standTry++,d=[1.2,1.7,.8,2.3][(t>>4)%4],a=(t%16)/16*Math.PI*2,x=o.x+Math.sin(a)*d,z=o.z+Math.cos(a)*d;
        if(blocked(zone,x,z,.36))continue;c.x=x;c.z=z;c.yaw=Math.atan2(o.x-x,o.z-z);c.pitch=0;break;}
      return false;},id,{timeout:60000,polling:900}).catch(()=>null);
    return h?await h.jsonValue():null;};
  const dialogue=()=>page.evaluate(()=>({title:document.getElementById('dialogueTitle')?.textContent||'',
    text:[...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' | ').slice(0,1500),
    choices:[...document.querySelectorAll('#dialogueChoices button')].map(b=>b.textContent),
    card:document.getElementById('v79-hikari-card')?.textContent||null}));
  const click=async text=>{await page.locator('#dialogueChoices button',{hasText:text}).first().click();await page.waitForTimeout(350);};
  const rec=()=>page.evaluate(()=>window.__SOMA_HIKARI79__.record());
  const kosa=()=>page.evaluate(()=>window.__SOMA_FACTIONS79__.standing('kosa').value);
  try{
    await step('boot-owners-registered',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});await ready();
      const o=await page.evaluate(()=>window.__SOMA_HIKARI79__.snapshot());
      assert.equal(o.newPersistenceDomain,false);
      assert.deepEqual(o.installed.placeErrors,[]);
      for(const k of ['contracts','desk','populate','object','billboards','codex','canon','netrun'])assert.equal(o.installed[k],true,k);
      assert.equal(o.installed.landmarks,24);assert.equal(o.installed.sheets,20);
      assert.deepEqual(o.errors,[]);
      report.arcade=o.arcade;return {installed:o.installed,arcade:o.arcade,cell:o.cell};
    });
    await step('signs-on-real-buildings-and-banner',async()=>{
      const out={};
      for(const cell of ['V52-MC-55','V52-MC-E03-S02','V52-MC-E03-S03','V52-MC-E02-S03']){
        await enter(cell);
        await page.waitForFunction(c=>window.__SOMA_LANDMARKS79__.list().filter(l=>l.id.startsWith('hikari-')&&l.cell===c)
          .every(l=>l.zones.some(z=>z.cell===c&&z.stand&&z.sign)),cell,{timeout:120000});
        out[cell]=await page.evaluate(c=>{const L=window.__SOMA_LANDMARKS79__.list().filter(l=>l.id.startsWith('hikari-')&&l.cell===c);
          const bb=window.__SOMA_BILLBOARDS79__.list().map(i=>i.baseImage);const ban=document.getElementById('v79-hikari-banner');
          return {signs:L.length,signOnly:L.filter(l=>l.signOnly).length,hikariAds:bb.filter(i=>window.__SOMA_HIKARI79__.POOL.some(p=>p.image===i)).length,ads:bb.length,
            banner:ban&&!ban.hidden?ban.textContent:null,points:window.__SOMA_HIKARI79__.points().map(p=>p.type)};},cell);
        assert(out[cell].signs>=5,cell);assert.match(out[cell].banner||'',/光小路.*PASSAGE HIKARI/);
        assert(out[cell].hikariAds>0,cell+' Hikari billboards');
      }
      await shot('banner-e02-s03');
      const total=Object.values(out).reduce((n,c)=>n+c.signs,0);
      assert(total>=24,'signs: '+total);
      return out;
    });
    await step('bilingual-sign-captures',async()=>{
      const out=[];
      for(const id of SIGN_SHOTS){
        const lm=await page.evaluate(id=>window.__SOMA_LANDMARKS79__.LANDMARKS.find(l=>l.id==='hikari-'+id),id);
        await enter(lm.cell);
        const o=await page.evaluate(id=>{const S=window.__SOMA__,z=S.zone,r=window.__SOMA_LANDMARKS79__.list().find(l=>l.id==='hikari-'+id),q=r.zones.find(x=>x.cell===r.cell);
          let view=q.stand;for(const k of [12,10,8,6,4]){const x=q.sign.x+q.sign.nx*k,y=q.sign.z+q.sign.nz*k;if(!S.blockedIn(z.id,x,y,.6)){view=[x,y];break;}}
          const d=Math.hypot(view[0]-q.sign.x,view[1]-q.sign.z)||1,c=S.camera;
          c.x=view[0];c.z=view[1];c.yaw=Math.atan2(q.sign.x-view[0],q.sign.z-view[1]);c.pitch=Math.max(.05,Math.min(.55,Math.atan2(q.sign.y-(q.stand?c.y||0:0)-1.7,d)*.6));
          return {id,name:r.name,jp:r.jp,signOnly:!!r.signOnly,dist:+d.toFixed(1),sign:q.sign};},id);
        await page.waitForTimeout(5000);await shot('sign-'+id);out.push(o);
      }
      return out;
    });
    await step('loading-screen-hikari',async()=>{
      await page.evaluate(()=>{closeModals();openModal('exploration62');});
      await page.evaluate(()=>{const n=document.getElementById('v62-loading');n.querySelector('b').textContent='Préparation de l’accès · Cours Julien';n.hidden=false;});
      await page.waitForFunction(()=>document.getElementById('v62-loading').classList.contains('v79-illustrated'));
      await page.waitForTimeout(600);
      const o=await page.evaluate(()=>{const n=document.getElementById('v62-loading');return {bg:n.style.backgroundImage,tip:n.querySelector('.v79-tip')?.textContent};});
      assert.match(o.bg,/chargement-hikari\.webp/);assert.match(o.tip,/Hikari/);
      await shot('loading-hikari');
      await page.evaluate(()=>{document.getElementById('v62-loading').hidden=true;closeModals();});
      return o;
    });
    await step('e-fiche-circuit-16-and-ren',async()=>{
      await enter('V52-MC-E02-S03');
      await page.evaluate(()=>{const r=window.__SOMA_LANDMARKS79__.list().find(l=>l.id==='hikari-circuit-16'),q=r.zones.find(z=>z.cell===r.cell),c=window.__SOMA__.camera;
        c.x=q.stand[0];c.z=q.stand[1];c.yaw=Math.atan2(-q.sign.nx,-q.sign.nz);c.pitch=.3;});
      await page.waitForTimeout(1200);
      const prompt=await page.evaluate(()=>window.__SOMA__.nearest?.()?.label||null);
      await page.keyboard.press('e');
      await page.waitForFunction(()=>/Circuit 16/.test(document.getElementById('dialogueTitle')?.textContent||''));
      await page.waitForTimeout(500);
      const fiche=await dialogue();await shot('fiche-circuit-16');
      assert(fiche.choices.some(c=>/Ren Sato/.test(c)),'NPC choice');assert(fiche.choices.some(c=>/Bornes/.test(c)),'bornes choice');
      await click('Ren Sato');
      await page.waitForFunction(()=>/Ren Sato/.test(document.getElementById('v79-hikari-card')?.textContent||''));
      const npc=await dialogue();await shot('npc-ren');
      assert(npc.choices.some(c=>c.includes('La dernière borne')),'quest offered');
      return {prompt,fiche,npc};
    });
    await step('quest-end-to-end-single-payment',async()=>{
      await click('La dernière borne');
      await page.waitForFunction(()=>[...document.querySelectorAll('#dialogueChoices button')].some(b=>/Accepter$/.test(b.textContent)));
      const offer=await dialogue();await click('Accepter');
      const before=await page.evaluate(()=>({credits:window.__SOMA__.state.credits,receipts:(window.__SOMA__.state.contractReceipts||[]).length}));
      const kosa0=await kosa();
      // Step 1 (Marché des Cartouches): free option "artisan".
      await page.evaluate(id=>window.__SOMA_HIKARI79__.proof(id),QUEST);await page.waitForTimeout(400);
      const p1=await dialogue();await click('artisan');
      // Step 2: arcade option if a playable borne exists, otherwise the diagnostic alternative.
      await page.evaluate(id=>window.__SOMA_HIKARI79__.proof(id),QUEST);await page.waitForTimeout(400);
      const p2=await dialogue();await click('(diagnostic)');
      const ready=await page.evaluate(id=>window.__SOMA__.state.contracts[id],QUEST);
      assert.equal(ready.status,'ready',JSON.stringify(ready));
      await page.evaluate(()=>window.__SOMA_HIKARI79__.npc('ren-sato'));await page.waitForTimeout(400);
      await click('Remettre');await page.waitForTimeout(300);
      const done=await dialogue();await shot('quest-done');
      const after=await page.evaluate(id=>({st:window.__SOMA__.state.contracts[id],credits:window.__SOMA__.state.credits,receipts:(window.__SOMA__.state.contractReceipts||[]).length}),QUEST);
      assert.equal(after.st.status,'done');assert.equal(after.credits,before.credits+220);assert.equal(await kosa(),kosa0+1);
      const again=await page.evaluate(id=>window.__SOMA_HIKARI79__.submit(id),QUEST);assert.equal(again.ok,false);
      const r=await rec();assert.equal(r.quests[QUEST].choices[0],'artisan');assert((r.items['santons-2']||0)>=1,'quest item');
      await page.evaluate(()=>closeModals());
      return {offer:offer.text.slice(0,300),p1:p1.choices,p2:p2.choices,done:done.text.slice(0,300),credits:[before.credits,after.credits],kosa:[kosa0,kosa0+1],receipts:[before.receipts,after.receipts],again};
    });
    await step('cafe-loop',async()=>{
      await page.evaluate(()=>{window.__SOMA__.state.time=10;window.__SOMA_HIKARI79__.cafe('cafe-bd-manga');});await page.waitForTimeout(400);
      const d=await dialogue();await shot('cafe-bd-manga');
      const c0=await page.evaluate(()=>window.__SOMA__.state.credits);
      await page.evaluate(()=>{closeModals();window.__SOMA_HIKARI79__.order('cafe-bd-manga',0);});await page.waitForTimeout(400);
      const table=await dialogue();await shot('cafe-table');
      const c1=await page.evaluate(()=>window.__SOMA__.state.credits);assert(c1<c0,'order paid');
      await page.evaluate(()=>{closeModals();window.__SOMA_HIKARI79__.leaveCafe('cafe-bd-manga');});await page.waitForTimeout(400);
      const r=await rec();assert.equal(r.cafes.visits['cafe-bd-manga'],1);
      await page.evaluate(()=>closeModals());
      return {title:d.title,choices:d.choices,card:d.card,table:table.choices,paid:c0-c1,visits:r.cafes.visits,rest:r.cafes.rest};
    });
    await step('free-capsule-once-per-day',async()=>{
      await page.evaluate(()=>window.__SOMA_HIKARI79__.capsule());await page.waitForTimeout(400);
      const d=await dialogue();await shot('capsule');
      assert(d.choices.some(c=>/capsule du jour/.test(c)));
      await click('capsule du jour');
      const r1=await rec();
      await page.evaluate(()=>window.__SOMA_HIKARI79__.capsule());await page.waitForTimeout(400);
      const d2=await dialogue();assert.match(d2.text,/déjà prise/);
      await page.evaluate(()=>closeModals());
      return {choices:d.choices,items:r1.items,day:r1.capsule.day,second:d2.text};
    });
    await step('event-live-and-alternative',async()=>{
      const k0=await kosa();
      const o=await page.evaluate(()=>{const H=window.__SOMA_HIKARI79__,s=window.__SOMA__.state;s.time=11.5;
        const live=H.attend('marche-cartes',true);s.time=3;const missed=H.attend('expo-mecha',true);const alt=H.attend('expo-mecha',false);
        H.event('defile-minuit');return {live,missed,alt};});
      await page.waitForTimeout(400);const d=await dialogue();await shot('event-defile');
      assert.equal(o.live.ok,true);assert.equal(o.missed.ok,false);assert.equal(o.alt.ok,true);
      assert.equal(await kosa(),k0+2);
      await page.evaluate(()=>closeModals());
      return {...o,dialogue:d.text};
    });
    await step('bornes',async()=>{
      // Real path: stand at the cabinet point of the sign, press E, choose an aisle, then a cabinet.
      await enter('V52-MC-E02-S03');
      const near=await standAtBornes('circuit-16');
      assert.match(String(near),/^Bornes — Circuit 16/);
      await page.keyboard.press('e');
      await page.waitForFunction(()=>/^Bornes — /.test(document.getElementById('dialogueTitle')?.textContent||''));await page.waitForTimeout(400);
      const hall=await dialogue();await shot('bornes-circuit-16-rayons');
      assert.equal(hall.choices.filter(c=>/ · \d+ bornes$/.test(c)).length,7,'seven aisles');
      await click('Rythme et danse');const d=await dialogue();await shot('bornes-circuit-16');
      const arc=await page.evaluate(()=>!!window.__SOMA_ARCADE79__);
      const out={arcade:arc,near,aisles:hall.choices,choices:d.choices,text:d.text};
      if(!arc){assert.match(d.text,/n’est pas chargé/);await page.evaluate(()=>closeModals());return out;}
      const entry=await page.evaluate(()=>window.__SOMA_ARCADE79__.catalog().filter(e=>e.playable&&e.venue==='circuit-16'&&/^RH/.test(e.code)).at(-1));
      const k0=await kosa();
      // Real UI path: the borne is opened from the Circuit 16 dialogue choice.
      await click(entry.title);
      await page.waitForFunction(()=>window.__SOMA_ARCADE79__.isOpen(),null,{timeout:20000});
      await page.waitForTimeout(1500);await shot('borne-open');
      out.open=true;out.sheetOnly=d.choices.filter(c=>/en restauration/.test(c)).length;
      // Simulated first clear through the documented onClose contract (the game itself is the arcade owner's).
      const res={id:entry.id,score:1,rank:'C',completed:true,newRecord:true,firstClear:true};
      await page.evaluate(()=>window.__SOMA_ARCADE79__.close());
      await page.evaluate(r=>{window.__SOMA_HIKARI79__.onArcade(r);window.__SOMA_HIKARI79__.onArcade({...r});},res);
      const r=await rec();assert(r.arcade.rewarded.includes(entry.id));assert.equal(await kosa(),k0+1,'firstClear rewarded once');
      out.entry=entry.id;out.rewarded=r.arcade.rewarded;return out;
    });
    await step('every-bornes-point-is-reachable-in-its-cell',async()=>{
      const want=await page.evaluate(()=>{const H=window.__SOMA_HIKARI79__,sig=new Set(H.SIGNS.map(p=>p.id));const out={};
        for(const e of window.__SOMA_ARCADE79__.catalog()){const place=sig.has(e.venue)?e.venue:H.placeOfCafe(e.venue)||'circuit-16',p=H.SIGNS.find(x=>x.id===place);(out[p.cell]??=[]).includes(place)||out[p.cell].push(place);}return out;});
      const got={},missing=[];
      for(const [cell,places] of Object.entries(want)){await page.evaluate(()=>closeModals());await enter(cell);await page.waitForTimeout(900);
        for(const id of places){const label=String(await standAtBornes(id));
          got[id]=label;if(!/^Bornes — /.test(label))missing.push(id+' : '+label);}}
      assert.deepEqual(missing,[]);await enter('V52-MC-E02-S03');return got;
    });
    await step('borne-from-another-aisle-has-sound',async()=>{
      await page.evaluate(()=>{closeModals();window.__SOMA_HIKARI79__.bornes('circuit-16');});await page.waitForTimeout(400);
      await click('Pinces, lots et capsules');
      await page.locator('#dialogueChoices button',{hasText:'Stack Light'}).first().click();
      await page.waitForFunction(()=>window.__SOMA_ARCADE79__.isOpen(),null,{timeout:20000});
      await page.click('#arcade79 button[data-act="setup"]').catch(()=>{});
      await page.click('#arcade79 button[data-act="start"]');
      await page.waitForFunction(()=>window.__SOMA_ARCADE79__.inspect().screen==='play',null,{timeout:60000});
      await page.keyboard.press('Space');await page.waitForTimeout(1500);
      const i=await page.evaluate(()=>window.__SOMA_ARCADE79__.inspect());await shot('borne-stacker-son');
      assert.equal(i.id,await page.evaluate(()=>window.__SOMA_ARCADE79__.catalog().find(e=>e.title==='Stack Light').id));
      assert.equal(i.sound?.ctx,'running');assert(i.sound.music,'background music');assert(i.sound.count.decompte>=1&&i.sound.count.touche>=1,JSON.stringify(i.sound));
      await page.keyboard.press('p');await page.waitForTimeout(500);
      const paused=await page.evaluate(()=>window.__SOMA_ARCADE79__.inspect().sound);assert.equal(paused.music,null,'music stops in pause');
      await page.evaluate(()=>{window.__SOMA_ARCADE79__.close();closeModals();});return {id:i.id,playing:i.sound,paused};
    });
    await step('cafe-table-offers-every-cabinet-of-the-room',async()=>{
      await page.evaluate(()=>{window.__SOMA__.state.time=10;window.__SOMA_HIKARI79__.cafe('cafe-des-deux-rives');});await page.waitForTimeout(400);
      await page.evaluate(()=>{closeModals();window.__SOMA_HIKARI79__.order('cafe-des-deux-rives',0);});await page.waitForTimeout(400);
      await click('Activité facultative');const d=await dialogue();await shot('cafe-bornes');
      const want=await page.evaluate(()=>window.__SOMA_ARCADE79__.catalog().filter(e=>e.venue==='cafe-des-deux-rives').map(e=>e.title));
      assert.deepEqual(want.filter(t=>!d.choices.some(c=>c.includes(t))),[]);
      await click(want.at(-1));await page.waitForFunction(()=>window.__SOMA_ARCADE79__.isOpen(),null,{timeout:20000});
      await page.evaluate(()=>window.__SOMA_ARCADE79__.close());await page.waitForTimeout(500);
      const back=await dialogue();assert.match(back.text,/revenez à votre table/);
      await page.evaluate(()=>{closeModals();window.__SOMA_HIKARI79__.leaveCafe('cafe-des-deux-rives');});await page.waitForTimeout(400);await page.evaluate(()=>closeModals());
      return {choices:d.choices,opened:want.at(-1)};
    });
    await step('codex-kosa-and-pages',async()=>{
      await page.evaluate(()=>{openModal('pause');window.__SOMA_CODEX79__.open('kosa');});await page.waitForTimeout(800);
      const fac=await page.evaluate(()=>document.querySelector('#v79-codex article')?.textContent||'');
      await shot('codex-kosa');
      assert.match(fac,/KŌSA/);assert.match(fac,/Six branches/);
      const pages={};
      for(const id of ['hikari','hikari-quetes','hikari-loisirs','hikari-mode']){
        await page.evaluate(id=>window.__SOMA_CODEX79__.open(id),id);await page.waitForTimeout(600);
        pages[id]=await page.evaluate(()=>document.querySelector('#v79-codex article')?.textContent.slice(0,400)||'');
        await shot('codex-'+id);assert(pages[id].length>100,id);
      }
      assert.match(pages['hikari-mode'],/proposition/i);
      await page.evaluate(()=>window.__SOMA_CODEX79__.open('canon'));await page.waitForTimeout(600);
      const canon=await page.evaluate(()=>document.querySelector('#v79-codex article')?.textContent||'');
      assert.match(canon,/Passage Hikari/);
      await page.evaluate(()=>{window.__SOMA_CODEX79__.close();closeModals();});
      return {fac:fac.slice(0,300),pages,canon:canon.includes('Joliette')};
    });
    await step('counter-ad-real-netrun-hack',async()=>{
      await enter('V52-MC-E02-S03');
      const item=await page.evaluate(()=>window.__SOMA_BILLBOARDS79__.list().find(i=>i.baseImage==='pub-convention-securisee'&&i.hackable&&!i.hacked)||null);
      assert(item,'satirical Hikari ad in E02-S03');
      const placed=await page.evaluate(placeFacing,{target:item,distances:[4,6,8,3,10,12]});assert(placed,'no spot facing the ad');
      await page.waitForTimeout(600);
      const read=()=>page.evaluate(()=>({kosa:window.__SOMA_FACTIONS79__.standing('kosa').value,corniche:window.__SOMA__.state.reputation?.corniche||0,
        energy:window.__SOMA_V42__.state().cyberdeck.energy,status:window.__SOMA_NETRUN79__.status()}));
      await page.evaluate(()=>{const d=window.__SOMA_V42__.state().cyberdeck;d.energy=Math.max(d.energy,60);});
      const before=await read();
      const r=await page.evaluate(()=>window.__SOMA_NETRUN79__.begin('test'));assert.equal(r.ok,true,JSON.stringify(r));
      await page.waitForFunction(()=>!window.__SOMA_NETRUN79__.status().channel,null,{timeout:45000});
      await page.waitForTimeout(400);await shot('contrepub-convention');
      const after=await read();
      assert.equal(after.kosa,before.kosa+1);
      const shown=await page.evaluate(id=>window.__SOMA_BILLBOARDS79__.list().find(i=>i.id===id),item.id);
      assert.equal(shown.hacked,true);assert.equal(shown.image,'contrepub-convention-securisee');
      return {before:{kosa:before.kosa,corniche:before.corniche},after:{kosa:after.kosa,corniche:after.corniche},last:after.status.last,message:after.status.message,image:shown.image};
    });
    await step('save-reload-keeps-hikari-progress',async()=>{
      const before=await page.evaluate(()=>{window.__SOMA_V37_SAVE__.flush();const s=window.__SOMA__.state;
        return {rec:window.__SOMA_HIKARI79__.record(),kosa:window.__SOMA_FACTIONS79__.standing('kosa').value,credits:s.credits,
          contract:s.contracts['hikari-derniere-borne'],status:window.__SOMA_V37_SAVE__.getStatus()};});
      assert.equal(before.status.blocked,false);
      await page.reload({waitUntil:'domcontentloaded'});await ready();
      const after=await page.evaluate(()=>{const s=window.__SOMA__.state;
        return {rec:window.__SOMA_HIKARI79__.record(),kosa:window.__SOMA_FACTIONS79__.standing('kosa').value,credits:s.credits,
          contract:s.contracts['hikari-derniere-borne'],again:window.__SOMA_HIKARI79__.submit('hikari-derniere-borne')};});
      assert.deepEqual(after.rec,before.rec);assert.equal(after.kosa,before.kosa);assert.equal(after.contract.status,'done');
      assert.equal(after.again.ok,false);assert.equal(after.credits,before.credits);
      const old=await page.evaluate(()=>{const S=window.__SOMA__,snap=JSON.parse(JSON.stringify(S.snapshot()));
        delete snap.flags?.hikari79;if(snap.flags?.['factions79.reputation'])delete snap.flags['factions79.reputation'].kosa;
        const n=S.normalize(snap);return {flag:n.flags?.hikari79??null,hikari:window.__SOMA_HIKARI79__.normalize(n.flags?.hikari79),
          kosa:window.__SOMA_FACTIONS79__.readExtra?.(n)?.kosa??null};});
      assert.deepEqual(old.hikari,await page.evaluate(()=>window.__SOMA_HIKARI79__.fresh()));
      return {before:{kosa:before.kosa,items:before.rec.items,rewarded:before.rec.arcade.rewarded},after:{kosa:after.kosa,again:after.again},old};
    });
    const snap=await page.evaluate(()=>window.__SOMA_HIKARI79__.snapshot());
    assert.deepEqual(snap.errors,[]);report.snapshot=snap;
    assert.deepEqual(report.pageErrors,[]);
    report.passed=true;
  }catch(e){
    report.error=String(e.stack||e);try{await shot('failure');}catch{}
  }finally{
    await fs.writeFile(path.join(opts.output,'report.json'),JSON.stringify(report,null,2));
    await browser.close();
  }
  console.log(JSON.stringify({passed:report.passed,error:report.error||null,arcade:report.arcade??null,output:opts.output}));
  process.exitCode=report.passed?0:1;
})();
