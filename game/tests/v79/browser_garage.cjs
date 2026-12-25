#!/usr/bin/env node
'use strict';
// Browser check of the v79 garage (decisions 5–8): garage-concessions and tram stops computed from
// the installed cells, a bible model bought once at a garage of real Marseille (native pilotable
// vehicle + v45 fleet record), present after a real reload, driven on a real street with battery
// drain, empty-battery rule (stop / limp in a mission), paid recharge, summon from another cell,
// Tram Phocéen and Taxi Azur between visited cells, refusals under a police alert, final reload.
// Usage: node tests/v79/browser_garage.cjs [--url URL] [--output DIR]   (SOMA_TEST_GC_MS=2000 optional)
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');

const opts={url:'http://127.0.0.1:8838/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-garage'};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}
const SLUG='gabian',START='V52-MC-33',SECOND='V52-MC-43';

(async()=>{
  const report={schema:'soma/browser-garage/79/1',steps:[],pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL (SwiftShader); cells entered and camera placed by script; police alert raised by the native test API; not a human playthrough.',
      'Only a land model (Gabian) is bought and driven: boats and the air shuttle (depot delivery, summon on water or pad) are not exercised.']};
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
  const step=async(name,fn)=>{process.stderr.write('[v79 garage] '+name+'\n');
    const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
  const shot=name=>page.screenshot({path:path.join(opts.output,name+'.png')});
  const A=(expr,arg)=>page.evaluate(expr,arg);
  const ready=async()=>{
    await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_GARAGE79__&&window.__SOMA_ARSENAL79__);
    await page.click('#continueGame');
    await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});
    await page.waitForTimeout(1500);
    await A(()=>window.__SOMA_ARSENAL79__.forceEvent(null)); // no scheduled dynamic event during the test
  };
  const cellTo=async cell=>{
    const ok=await A(async cell=>{closeModals();if(window.__SOMA__.zone?.v52CellId===cell)return true;return await window.__SOMA_V54__.enter(cell);},cell);
    assert(ok,'enter '+cell);await page.waitForFunction(c=>window.__SOMA__.zone?.v52CellId===c,cell);await page.waitForTimeout(1200);
  };
  // Stand next to an interactable of this extension (free place within reach), on foot.
  const standAt=async type=>{
    const o=await A(type=>{const X=window.__SOMA_GARAGE79__,S=window.__SOMA__,p=X.points().find(q=>q.type===type);if(!p)return {error:'no '+type+' in '+S.zone.id};
      for(const d of [1.2,2,3,.6])for(let k=0;k<12;k++){const a=k/12*Math.PI*2,x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;
        if(!S.blockedIn(S.zone.id,x,z,.38)){S.camera.x=x;S.camera.z=z;S.camera.yaw=a+Math.PI;return {point:p,cam:[x,z]};}}
      return {error:'no free place near '+p.id};},type);
    assert(!o.error,o.error);await page.waitForTimeout(600);return o;
  };
  const dialogue=()=>A(()=>({title:document.getElementById('dialogueTitle')?.textContent||'',
    text:[...document.querySelectorAll('#dialogue p, .dialogue p')].map(p=>p.textContent).join(' | ').slice(0,1400),
    choices:[...document.querySelectorAll('#dialogueChoices button')].map(b=>b.textContent),card:document.getElementById('v79-garage-card')?.textContent||null}));
  const click=async text=>{await page.locator('#dialogueChoices button',{hasText:text}).first().click();await page.waitForTimeout(450);};
  const interact=async type=>{
    const ok=await A(type=>{const z=window.__SOMA__.zone,o=z.interactables.find(q=>q.type===type);if(!o)return false;objectDialogue(o);return true;},type);
    assert(ok,'interactable '+type);await page.waitForTimeout(500);
  };
  try{
    let garageCell=null,price=0;
    await step('boot-real-places-from-the-installed-cells',async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});await ready();
      const o=await A(()=>{const X=window.__SOMA_GARAGE79__,s=X.snapshot();
        return {snap:s,cell:window.__SOMA__.zone.v52CellId,zoneType:window.__SOMA__.zone.type,
          nativeGarageZonesInRealCity:[...window.__SOMA_V52__.zones().values()].filter(z=>z.type==='garage').length,
          garages:X.garages().map(g=>[g.cell,g.source,g.trade]),stops:X.stops().map(t=>[t.name,t.cell,t.source]),
          sale:X.catalog().map(v=>[v.slug,v.kind,v.price,v.autonomy]),points:X.points(),
          pages:window.__SOMA_CODEX79__.pages(),button:!!document.getElementById('garage79Button'),
          category:document.getElementById('garage79Button')?.dataset.v66Category}});
      assert.equal(o.snap.newPersistenceDomain,false);assert.deepEqual(o.snap.errors,[]);assert.equal(o.snap.installed.object,true);assert.equal(o.snap.installed.codex,true);
      assert.equal(o.cell,START);assert.equal(o.zoneType,'geo');assert.equal(o.nativeGarageZonesInRealCity,0,'real Marseille has no native garage zone');
      assert(o.garages.length>=10,'garage-concessions: '+o.garages.length);assert(o.stops.length>=10,'tram stops: '+o.stops.length);
      assert.equal(o.sale.length,14);assert(o.pages.includes('garage-transports'));assert.equal(o.button,true);assert.equal(o.category,'city');
      assert(o.stops.some(t=>t[0]==='Belsunce Alcazar'&&t[1]===START));assert(o.stops.some(t=>t[1]===SECOND));
      assert(o.points.some(p=>p.type==='garage79Tram'),'tram stop interactable in the start cell');
      // Nearest garage cell from the start, by grid distance.
      garageCell=await A(()=>{const X=window.__SOMA_GARAGE79__,R=window.__SOMA_V52__.records(),h=R.get(window.__SOMA__.zone.v52CellId).grid;
        return X.garages().map(g=>[g.cell,X.cellDistance(h,R.get(g.cell).grid)]).sort((a,b)=>a[1]-b[1]||(a[0]<b[0]?-1:1))[0][0];});
      return {...o,garageCell,garages:o.garages.length,stops:o.stops.map(t=>t[0])};
    });
    await step('visit-two-more-cells',async()=>{
      await cellTo(SECOND);await cellTo(garageCell);
      const o=await A(()=>{const c=window.__SOMA_V52__.state().cells;return {visited:Object.keys(c).filter(k=>c[k].visits>0),points:window.__SOMA_GARAGE79__.points()};});
      for(const c of [START,SECOND,garageCell])assert(o.visited.includes(c),c);
      assert(o.points.some(p=>p.type==='garage79Point'),'garage interactable in '+garageCell);
      return o;
    });
    await step('buy-a-bible-model-at-a-real-city-garage',async()=>{
      await A(()=>{window.__SOMA__.state.credits=5000;});
      const far=await A(slug=>window.__SOMA_GARAGE79__.buy(slug),SLUG);
      await standAt('garage79Point');await interact('garage79Point');
      const d1=await dialogue();await shot('garage-dialogue');
      assert.match(d1.title,/Garage-concession/);assert.match(d1.text,/OpenStreetMap/);assert.match(d1.text,/Fiction/);
      await click('Concession');const d2=await dialogue();await shot('concession');
      assert(d2.choices.some(c=>/Gabian · scooter · \d+ CR$/.test(c)),JSON.stringify(d2.choices));
      await click('Gabian · scooter');const d3=await dialogue();await shot('model-gabian');
      assert.match(d3.text,/autonomie 35 min/);assert.match(d3.card||'',/Gabian/);
      const before=await A(slug=>({credits:window.__SOMA__.state.credits,quote:window.__SOMA_GARAGE79__.quote(slug),fleet:Object.keys(window.__SOMA_V45__.state().fleet.vehicles).length}),SLUG);
      await click('Acheter');await page.waitForTimeout(900);
      const o=await A(slug=>{const X=window.__SOMA_GARAGE79__,S=window.__SOMA__,z=S.zone,v=z.vehicles.find(q=>q.garage79===slug),r=X.record().owned[slug],F=window.__SOMA_V45__.state().fleet;
        const again=X.buy(slug);
        return {credits:S.state.credits,again,rec:r,vehicle:v&&{id:v.id,kind:v.kind,pilotable:v.pilotable,name:v.displayName,vin:v.v45Vin,x:v.x,z:v.z,onRoad:S.isOnRoad(v.x,v.z,.2),
          dist:Math.hypot(v.x-S.camera.x,v.z-S.camera.z)},fleet:F.vehicles[r?.vin]&&{vin:r.vin,tag:F.vehicles[r.vin].garage79,name:F.vehicles[r.vin].displayName,kind:F.vehicles[r.vin].kind},
          fleetCount:Object.keys(F.vehicles).length,active:F.activeVin,saved:JSON.parse(JSON.stringify(S.snapshot?.()?.flags?.garage79||null))};},SLUG);
      price=before.quote;
      assert.equal(far.ok,false,'purchase away from a garage is refused');
      assert.equal(before.credits-o.credits,price,'debited once');assert.equal(o.again.ok,false);assert.equal(o.credits,before.credits-price);
      assert(o.vehicle,'vehicle delivered in the zone');assert.equal(o.vehicle.kind,'courierBike');assert.equal(o.vehicle.pilotable,true);
      assert.equal(o.vehicle.name,'Gabian Mobilité Gabian');assert.equal(o.vehicle.onRoad,true,'delivered on a real street');
      assert(o.fleet,'v45 fleet record');assert.equal(o.fleet.tag,SLUG);assert.equal(o.active,o.rec.vin);assert.equal(o.fleetCount,before.fleet+1);
      assert.equal(o.rec.battery,100);assert.equal(o.rec.zone,'geo:'+garageCell);
      await shot('delivered');
      return {far,before,...o};
    });
    await step('present-in-fleet-and-in-the-street-after-reload',async()=>{
      // A native upgrade level written on the fleet record must survive the reload with the record itself.
      await A(slug=>{const F=window.__SOMA_V45__.state().fleet;F.vehicles[window.__SOMA_GARAGE79__.record().owned[slug].vin].upgrades.engine=1;
        window.__SOMA__.save();window.__SOMA_V45__.save();},SLUG);await page.waitForTimeout(700);
      await page.reload({waitUntil:'domcontentloaded'});await ready();await page.waitForTimeout(3000);await cellTo(garageCell);
      const o=await A(slug=>{const X=window.__SOMA_GARAGE79__,S=window.__SOMA__,r=X.record().owned[slug],F=window.__SOMA_V45__.state().fleet,v=S.zone.vehicles.find(q=>q.garage79===slug);
        return {credits:S.state.credits,rec:r,fleet:!!F.vehicles[r?.vin],tag:F.vehicles[r?.vin]?.garage79,engine:F.vehicles[r?.vin]?.upgrades?.engine,applied:v?.v45Upgrades?.engine,vehicle:v&&{id:v.id,vin:v.v45Vin,x:v.x,z:v.z},
          count:S.zone.vehicles.filter(q=>q.garage79===slug).length,again:X.buy(slug).ok,errors:X.snapshot().errors};},SLUG);
      assert.equal(o.credits,5000-price,'credits not debited again');assert(o.rec,'ownership saved');assert.equal(o.fleet,true);assert.equal(o.tag,SLUG);assert.equal(o.engine,1,'same fleet record, not a new one');assert.equal(o.applied,1,'fleet record applied to the parked vehicle');
      assert(o.vehicle,'vehicle parked again where it was left');assert.equal(o.count,1);assert.equal(o.vehicle.vin,o.rec.vin);
      assert(Math.hypot(o.vehicle.x-o.rec.x,o.vehicle.z-o.rec.z)<1);assert.equal(o.again,false);assert.deepEqual(o.errors,[]);
      return o;
    });
    await step('drive-on-a-real-street-battery-drains',async()=>{
      const o0=await A(slug=>{const S=window.__SOMA__,v=S.zone.vehicles.find(q=>q.garage79===slug);closeModals();
        return {entered:S.enterVehicleById(v.id),x:v.x,z:v.z,battery:window.__SOMA_GARAGE79__.record().owned[slug].battery};},SLUG);
      assert.equal(o0.entered,true);
      await page.waitForTimeout(1200);
      const idle=await A(slug=>window.__SOMA_GARAGE79__.record().owned[slug].battery,SLUG);
      assert.equal(idle,o0.battery,'no drain while the vehicle stands still');
      await A(()=>window.__SOMA__.setKeys(['KeyW']));
      // Frame rate under software rendering varies: wait for a real displacement rather than a fixed time.
      await page.waitForFunction(({x,z,c})=>{const S=window.__SOMA__,v=S.zone.vehicles.find(q=>q.id===S.state.driving);
        return v&&(S.zone.v52CellId!==c||Math.hypot(v.x-x,v.z-z)>8);},{x:o0.x,z:o0.z,c:garageCell},{timeout:90000});
      const o=await A(slug=>{const S=window.__SOMA__,X=window.__SOMA_GARAGE79__,v=S.zone.vehicles.find(q=>q.id===S.state.driving),g=document.getElementById('v79-garage-battery');
        return {driving:S.state.driving,slug:v?.garage79,speed:v?.speed,x:v?.x,z:v?.z,cell:S.zone.v52CellId,battery:X.record().owned[slug].battery,
          hud:g&&!g.hidden?g.textContent:null,mode:g?.dataset.mode,snap:X.snapshot().driven};},SLUG);
      await shot('driving-battery');
      await A(()=>window.__SOMA__.setKeys([]));
      assert.equal(o.slug,SLUG);assert(Math.hypot(o.x-o0.x,o.z-o0.z)>5||o.cell!==garageCell,'the vehicle moved on the street: '+JSON.stringify(o));
      assert(o.battery<o0.battery,'battery drained: '+o.battery);assert(o.battery>99,'a few seconds cost a fraction of a 35 min autonomy');
      assert.match(o.hud||'',/BATTERIE 100 % · Gabian/);assert.equal(o.snap,SLUG);
      return {before:o0,idle,...o};
    });
    await step('empty-battery-stops-outside-a-mission-limps-inside',async()=>{
      const o=await A(async slug=>{const S=window.__SOMA__,X=window.__SOMA_GARAGE79__,wait=ms=>new Promise(r=>setTimeout(r,ms));
        const v=S.zone.vehicles.find(q=>q.id===S.state.driving),set=b=>{S.state.flags.garage79.owned[slug].battery=b;};
        const until=async(fn,ms=60000)=>{const t=performance.now();while(!fn()&&performance.now()-t<ms)await wait(100);};
        set(.02);S.setKeys(['KeyW']);await until(()=>X.snapshot().mode==='stopped'&&v.speed===0);const x1=v.x,z1=v.z;await wait(1200); // throttle still held
        const stopped={battery:X.record().owned[slug].battery,speed:v.speed,crept:Math.hypot(v.x-x1,v.z-z1),mode:X.snapshot().mode,hud:document.getElementById('v79-garage-battery').textContent};
        let mission=true;X.registerMission(()=>mission);await until(()=>X.snapshot().mode==='limp'&&v.speed>1.5);await wait(1500);
        const limp={speed:v.speed,mode:X.snapshot().mode,cap:X.limpCap(VEHICLE_SPECS[v.kind].maxSpeed),max:VEHICLE_SPECS[v.kind].maxSpeed,hud:document.getElementById('v79-garage-battery').textContent,
          situation:X.situation().mission};
        mission=false;S.setKeys(['KeyS']);await wait(1500);S.setKeys([]);await wait(600);
        return {stopped,limp,after:{speed:v.speed,mode:X.snapshot().mode}};},SLUG);
      await shot('empty-battery');
      assert.equal(o.stopped.battery,0);assert.equal(o.stopped.mode,'stopped');assert.equal(o.stopped.speed,0);assert.equal(o.stopped.crept,0,'immobilised with the throttle held');assert.match(o.stopped.hud,/BATTERIE VIDE/);
      assert.equal(o.limp.mode,'limp');assert(o.limp.speed>1&&o.limp.speed<=o.limp.cap+1e-6,'limp speed '+o.limp.speed+' cap '+o.limp.cap);
      assert(o.limp.cap<o.limp.max/2);assert.match(o.limp.hud,/MODE DÉGRADÉ/);assert.equal(o.limp.situation,true);
      return o;
    });
    await step('paid-recharge-at-the-garage-and-remote-rescue',async()=>{
      const out=await A(async()=>{const S=window.__SOMA__;S.setKeys([]);for(let i=0;i<160&&S.state.driving;i++){S.exitVehicle();await new Promise(r=>setTimeout(r,250));}return {driving:S.state.driving,cell:S.zone.v52CellId};});
      assert.equal(out.driving,null,'left the vehicle');
      await page.waitForTimeout(900);
      // Remote rescue first (dearer), then drain again by script and recharge at the garage.
      const o1=await A(slug=>{const X=window.__SOMA_GARAGE79__,S=window.__SOMA__,c0=S.state.credits,def=X.catalog().find(v=>v.slug===slug);
        const r=X.rescue(slug),full=X.rescue(slug);return {r,full,paid:c0-S.state.credits,expected:X.rechargeCost(0,def.autonomy,0,true),battery:X.record().owned[slug].battery,zone:X.record().owned[slug].zone,here:S.zone.id};},SLUG);
      assert.equal(o1.r.ok,true,JSON.stringify(o1.r));assert.equal(o1.paid,o1.expected);assert.equal(o1.battery,100);assert.equal(o1.full.ok,false);
      let o2=null,broughtBack=null;
      if(o1.zone!=='geo:'+garageCell||out.cell!==garageCell){
        // The drive crossed a cell seam: walk back to the garage cell and have the vehicle brought there.
        await cellTo(garageCell);await standAt('garage79Point');
        broughtBack=await A(slug=>window.__SOMA_GARAGE79__.summon(slug),SLUG);assert.equal(broughtBack.ok,true,JSON.stringify(broughtBack));
        await page.waitForFunction(slug=>!window.__SOMA_GARAGE79__.pending()&&window.__SOMA__.zone.vehicles.some(v=>v.garage79===slug),SLUG,{timeout:170000});
        await page.waitForTimeout(600);
      }
      {
        await A(slug=>{window.__SOMA__.state.flags.garage79.owned[slug].battery=40;},SLUG);
        // Out of reach of the garage point, the on-site recharge is refused (skipped when already standing at it).
        const away=await A(slug=>{const X=window.__SOMA_GARAGE79__;return X.garageHere()?null:X.recharge(slug);},SLUG);
        if(away){assert.equal(away.ok,false);assert.match(away.reason,/garage-concession/);}
        await standAt('garage79Point');await interact('garage79Point');const d=await dialogue();await shot('recharge');
        assert(d.choices.some(c=>/Recharger Gabian · \d+ CR$/.test(c)),JSON.stringify(d.choices));
        const c0=await A(()=>window.__SOMA__.state.credits);await click('Recharger Gabian');
        o2=await A(slug=>{const X=window.__SOMA_GARAGE79__,def=X.catalog().find(v=>v.slug===slug);
          return {credits:window.__SOMA__.state.credits,battery:X.record().owned[slug].battery,expected:X.rechargeCost(40,def.autonomy,0)};},SLUG);
        o2.away=away;o2.paid=c0-o2.credits;
        assert.equal(o2.battery,100);assert(o2.paid>0&&o2.paid<o1.paid,'garage recharge is cheaper than the rescue');
      }
      return {out,rescue:o1,broughtBack,garage:o2};
    });
    await step('taxi-azur-from-the-pause-menu',async()=>{
      await A(()=>{closeModals();openModal('pause');document.getElementById('garage79Button').click();});await page.waitForTimeout(700);
      const ui=await A(()=>{const p=document.getElementById('v79-garage');return {open:!p.hidden,text:p.querySelector('.v79-gx-body').textContent.replace(/\s+/g,' ').slice(0,900),
        taxi:[...p.querySelectorAll('[data-gx-taxi]')].map(b=>[b.dataset.gxTaxi,b.textContent]),summon:[...p.querySelectorAll('[data-gx-summon]')].map(b=>b.dataset.gxSummon),
        trace:p.querySelectorAll('[data-gx-trace]').length}});
      await shot('pause-panel');
      assert.equal(ui.open,true);assert.match(ui.text,/Flotte de la bible/);assert.match(ui.text,/Gabian/);assert.match(ui.text,/Taxi Azur/);
      const served=await A(list=>{const c=window.__SOMA_V52__.state().cells,here=window.__SOMA__.zone.v52CellId;return list.every(id=>c[id]?.visits>0&&id!==here);},ui.taxi.map(t=>t[0]));
      assert.equal(served,true,'only visited cells are served');for(const c of [START,SECOND])assert(ui.taxi.some(t=>t[0]===c),c);assert.deepEqual(ui.summon,[SLUG]);assert(ui.trace>=1);
      const before=await A(c=>{const X=window.__SOMA_GARAGE79__,R=window.__SOMA_V52__.records();
        return {credits:window.__SOMA__.state.credits,fare:X.taxiFare(R.get(window.__SOMA__.zone.v52CellId).grid,R.get(c).grid),
          unvisited:[...R.keys()].find(k=>!(window.__SOMA_V52__.state().cells[k]?.visits>0))};},START);
      const refused=await A(c=>window.__SOMA_GARAGE79__.taxi(c),before.unvisited);
      assert.equal(refused.ok,false);assert.match(refused.reason,/jamais visitée/);
      await A(()=>{openModal('pause');window.__SOMA_GARAGE79__.openPanel();});await page.waitForTimeout(400);
      await page.locator(`#v79-garage [data-gx-taxi="${START}"]`).click();
      await page.waitForFunction(c=>window.__SOMA__.zone?.v52CellId===c,START);await page.waitForTimeout(1500);
      const o=await A(()=>({credits:window.__SOMA__.state.credits,trips:window.__SOMA_GARAGE79__.record().trips,paused:paused,panel:document.getElementById('v79-garage').hidden}));
      await shot('taxi-arrival');
      assert.equal(before.credits-o.credits,before.fare,'fare debited once');assert.equal(o.trips.taxi,1);assert.equal(o.paused,false);assert.equal(o.panel,true);
      return {ui,before,refused,...o};
    });
    await step('summon-the-vehicle-from-another-cell',async()=>{
      const o0=await A(slug=>{const X=window.__SOMA_GARAGE79__,S=window.__SOMA__;
        return {r:X.summon(slug),twice:X.summon(slug),pending:X.pending(),here:S.zone.vehicles.filter(v=>v.garage79===slug).length,rec:X.record().owned[slug]};},SLUG);
      assert.equal(o0.r.ok,true,JSON.stringify(o0.r));assert(o0.r.delay>8,'a delay from another cell');assert.equal(o0.twice.ok,false);assert.equal(o0.here,0);
      await page.waitForTimeout(1500);await shot('summon-countdown');
      const hud=await A(()=>{const g=document.getElementById('v79-garage-battery');return g&&!g.hidden?g.textContent:null;});
      assert.match(hud||'',/Gabian · en approche/);
      await page.waitForFunction(slug=>!window.__SOMA_GARAGE79__.pending()&&window.__SOMA__.zone.vehicles.some(v=>v.garage79===slug),SLUG,{timeout:170000});
      await page.waitForTimeout(800);
      const o=await A(({slug,old})=>{const X=window.__SOMA_GARAGE79__,S=window.__SOMA__,v=S.zone.vehicles.find(q=>q.garage79===slug),r=X.record().owned[slug];
        const oz=window.__SOMA_V52__.zones().get(old);
        return {rec:r,vehicle:{x:v.x,z:v.z,vin:v.v45Vin,onRoad:S.isOnRoad(v.x,v.z,.2),dist:Math.hypot(v.x-S.camera.x,v.z-S.camera.z)},
          count:S.zone.vehicles.filter(q=>q.garage79===slug).length,leftBehind:(oz?.vehicles||[]).filter(q=>q.garage79===slug).length,
          enter:S.enterVehicleById(v.id),driving:S.state.driving===v.id,whileDriving:X.summon(slug)};},{slug:SLUG,old:garageCell});
      await shot('summon-arrived');
      assert.equal(o.rec.zone,'geo:'+START);assert.equal(o.count,1);assert.equal(o.leftBehind,0,'no copy left in the previous cell');
      assert.equal(o.vehicle.onRoad,true);assert(o.vehicle.dist<=165,'arrives near the player: '+o.vehicle.dist);assert.equal(o.vehicle.vin,o.rec.vin);
      assert.equal(o.enter,true);assert.equal(o.driving,true,'the summoned vehicle is pilotable');assert.equal(o.whileDriving.ok,false);
      const taxiDriving=await A(c=>window.__SOMA_GARAGE79__.taxi(c),SECOND);assert.equal(taxiDriving.ok,false);assert.match(taxiDriving.reason,/conduisant/);
      const left=await A(async()=>{const S=window.__SOMA__;S.setKeys([]);for(let i=0;i<160&&S.state.driving;i++){S.exitVehicle();await new Promise(r=>setTimeout(r,250));}return S.state.driving;});
      assert.equal(left,null);
      return {start:o0,hud,...o,taxiDriving};
    });
    await step('tram-phoceen-between-two-real-stops',async()=>{
      const st=await standAt('garage79Tram');await interact('garage79Tram');
      const d=await dialogue();await shot('tram-stop');
      assert.match(d.title,/Tram Phocéen/);assert.match(d.text,/Belsunce Alcazar/);assert.match(d.text,/OpenStreetMap/);
      const offered=await A(()=>window.__SOMA_GARAGE79__.stops().map(s=>[s.name,s.cell,s.visited]));
      const visitedNames=offered.filter(s=>s[2]&&s[1]!==START).map(s=>s[0]);
      for(const c of d.choices.filter(c=>/ CR$/.test(c)))assert(visitedNames.some(n=>c.includes(n+' · ')),'only stops of visited cells: '+c);
      const target=offered.find(s=>s[1]===SECOND);assert(d.choices.some(c=>c.includes(target[0]+' · ')),JSON.stringify(d.choices));
      const c0=await A(()=>window.__SOMA__.state.credits);
      await click(target[0]+' · ');
      await page.waitForFunction(c=>window.__SOMA__.zone?.v52CellId===c,SECOND);await page.waitForTimeout(1500);
      const o=await A(()=>{const X=window.__SOMA_GARAGE79__,S=window.__SOMA__,p=X.points().find(q=>q.type==='garage79Tram');
        return {credits:S.state.credits,trips:X.record().trips,stop:X.stopHere()?.name||null,dist:p?Math.hypot(p.x-S.camera.x,p.z-S.camera.z):null,
          blocked:S.blockedIn(S.zone.id,S.camera.x,S.camera.z,.3),ticket:X.CONFIG.tramTicket};});
      await shot('tram-arrival');
      assert.equal(c0-o.credits,o.ticket,'ticket debited once');assert.equal(o.trips.tram,1);assert.equal(o.blocked,false);
      assert.equal(o.stop,target[0],'arrival at the platform of the destination stop');
      return {stand:st,choices:d.choices,target,...o};
    });
    await step('refusals-under-a-police-alert',async()=>{
      await standAt('garage79Tram');
      const o=await A(async({slug,start})=>{const X=window.__SOMA_GARAGE79__,S=window.__SOMA__,c0=S.state.credits,cell=S.zone.v52CellId;
        S.raisePolice(40,'test garage79');
        const level=S.state.police.level,sit=X.situation();
        const summon=X.summon(slug),taxi=await X.taxi(start),stop=X.stops().find(s=>s.cell===start),tram=await X.tram(stop.id),rescue=(S.state.flags.garage79.owned[slug].battery=50,X.rescue(slug));
        const during={credits:S.state.credits,cell:S.zone.v52CellId,pending:X.pending(),battery:X.record().owned[slug].battery};
        S.clearPolice();
        const cleared=S.state.police.level;let after=X.situation(),ok=X.summon(slug);
        for(let i=0;i<120&&!ok.ok&&/alerte|combat/.test(ok.reason);i++){await new Promise(r=>setTimeout(r,500));after=X.situation();ok=X.summon(slug);} // dispatched units leave, the last hit ages
        X.cancelSummon();
        return {level,sit,summon,taxi,tram,rescue,during,c0,cell,cleared,after,ok,pendingAfterCancel:X.pending()};},{slug:SLUG,start:START});
      assert(o.level>0,'alert raised');assert.equal(o.sit.alert,true);
      for(const k of ['summon','taxi','tram','rescue']){assert.equal(o[k].ok,false,k);assert.match(o[k].reason,/alerte de police/,k);}
      assert.equal(o.during.credits,o.c0,'nothing debited');assert.equal(o.during.cell,o.cell,'no travel');assert.equal(o.during.pending,null);assert.equal(o.during.battery,50);
      assert.equal(o.cleared,0);assert.equal(o.after.alert,false);assert(o.ok.ok||!/alerte|combat/.test(o.ok.reason),'no alert refusal once the alert is over: '+JSON.stringify(o.ok));
      assert.equal(o.pendingAfterCancel,null);
      return o;
    });
    await step('codex-page-and-final-reload',async()=>{
      await A(()=>{closeModals();window.__SOMA_CODEX79__.open('garage-transports');});await page.waitForTimeout(700);
      const codex=await A(()=>document.getElementById('v79-codex')?.textContent.replace(/\s+/g,' ')||'');await shot('codex');
      await A(()=>{window.__SOMA_CODEX79__.close?.();closeModals();window.__SOMA__.save();window.__SOMA_V45__.save();});await page.waitForTimeout(700);
      const before=await A(()=>({credits:window.__SOMA__.state.credits,rec:window.__SOMA_GARAGE79__.record()}));
      await page.reload({waitUntil:'domcontentloaded'});await ready();await page.waitForTimeout(3000);
      const o=await A(slug=>{const X=window.__SOMA_GARAGE79__,F=window.__SOMA_V45__.state().fleet,r=X.record();
        return {credits:window.__SOMA__.state.credits,rec:r,fleet:F.vehicles[r.owned[slug]?.vin]?.upgrades?.engine===1,snap:X.snapshot().errors,keys:Object.keys(localStorage).filter(k=>/garage/i.test(k))};},SLUG);
      assert.match(codex,/Garage, flotte et transports/);assert.match(codex,/Belsunce Alcazar/);assert.match(codex,/possédé/);
      assert.equal(o.credits,before.credits);assert.deepEqual(o.rec,before.rec,'record survives the reload');assert.equal(o.rec.owned[SLUG].battery,50);
      assert.deepEqual(o.rec.trips,{tram:1,taxi:1});assert.equal(o.fleet,true);assert.deepEqual(o.snap,[]);assert.deepEqual(o.keys,[],'no storage key of its own');
      return {codex:codex.slice(0,400),...o};
    });
    assert.deepEqual(report.pageErrors,[]);
    report.passed=true;
  }catch(e){
    report.error=String(e.stack||e);
    try{await shot('failure');}catch{}
  }finally{
    await fs.writeFile(path.join(opts.output,'report.json'),JSON.stringify(report,null,2));
    await browser.close();
  }
  process.stdout.write(JSON.stringify({passed:report.passed,steps:report.steps.map(s=>[s.name,s.status||'failed']),error:report.error||null,
    pageErrors:report.pageErrors,consoleErrors:report.consoleErrors.slice(0,5),httpErrors:report.httpErrors.slice(0,5)},null,1)+'\n');
  process.exit(report.passed?0:1);
})();
