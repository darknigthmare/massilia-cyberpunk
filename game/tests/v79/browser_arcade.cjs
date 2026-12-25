#!/usr/bin/env node
'use strict';
// Browser check of the Passage Hikari arcade: every playable cabinet is opened with open() from real Marseille,
// one game is played with real keyboard input (Playwright), score > 0, pause/resume, safe exit at the same pose,
// game time frozen, records and firstClear saved/reloaded, loading a save closes the cabinet, no console error.
// Usage: node tests/v79/browser_arcade.cjs [--url URL] [--output DIR] [--only id,id]
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
const G=require('../../src/v79/arcade-games.js');

const opts={url:'http://127.0.0.1:8839/SOMA_MASSILIA_URBAIN_v0_79.html',output:'/tmp/massilia-v79-arcade',only:''};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i].replace(/^--/,'');
  assert(Object.hasOwn(opts,key)&&process.argv[i+1],'Unknown or incomplete option');opts[key]=process.argv[i+1];
}
const sleep=ms=>new Promise(r=>setTimeout(r,Math.max(0,ms)));
const PLAYS=[
  {id:'doko-mistral',song:'mistral-140',pause:true},{id:'step-phocee',song:'docks-en-syncope'},{id:'orbit-beat',song:'accordeon-neon'},
  {id:'tambours-du-mistral',song:'tambour-de-sel'},{id:'neon-blocks'},{id:'mistral-drift'},{id:'circuit-null'},{id:'gabian-catch'},
  {id:'mythes-du-mistral'},{id:'petanque-2197'}];

(async()=>{
  const report={schema:'soma/browser-arcade/79/1',steps:[],games:{},pageErrors:[],consoleErrors:[],httpErrors:[],passed:false,
    limits:['Fresh profile; software WebGL (SwiftShader); automated input through Playwright, not a human playthrough.',
      'Headless audio: AudioContext runs with --autoplay-policy=no-user-gesture-required; nothing is heard.']};
  await fs.mkdir(opts.output,{recursive:true});
  // SOMA_TEST_GC_MS=2000 : force un ramasse-miettes périodique (conteneurs à mémoire limitée, rendu SwiftShader) ; désactivé par défaut.
  const gcMs=Number(process.env.SOMA_TEST_GC_MS)||0;
  const browser=await chromium.launch({headless:true,args:[...(gcMs?['--js-flags=--expose-gc']:[]),'--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  try{
    const context=await browser.newContext({viewport:{width:1280,height:720},locale:'fr-FR'});
    if(gcMs)await context.addInitScript(ms=>setInterval(()=>globalThis.gc?.(),ms),gcMs);
    const page=await context.newPage();
    page.setDefaultTimeout(180000);
    page.on('dialog',d=>d.accept());
    page.on('pageerror',e=>report.pageErrors.push(String(e.stack||e)));
    page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
    page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({status:r.status(),url:r.url()});});
    const step=async(name,fn)=>{process.stderr.write('[v79 arcade] '+name+'\n');
      const row={name};report.steps.push(row);row.observation=await fn();row.status='passed';return row.observation;};
    const shot=name=>page.screenshot({path:path.join(opts.output,name+'.png')});
    const inspect=()=>page.evaluate(()=>window.__SOMA_ARCADE79__.inspect());
    const world=()=>page.evaluate(()=>{const s=window.__SOMA__,c=s.camera;return{zone:s.zone?.id,real:!!s.zone?.v52District,x:c.x,z:c.z,yaw:c.yaw,pitch:c.pitch,
      time:s.state.time,driving:s.state.driving,health:s.state.health,modal:!!document.querySelector('.modal.open')};});
    const start=async()=>{
      await page.goto(opts.url,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.__SOMA_V79__?.ready&&window.__SOMA_ARCADE79__?.ready);
      await page.click('#continueGame');
      await page.waitForFunction(()=>window.__SOMA__.zone?.v52District,null,{timeout:180000});
      await page.waitForTimeout(1500);
    };
    const click=async act=>{await page.click(`#arcade79 button[data-act="${act.split(':')[0]}"]${act.includes(':')?`[data-arg="${act.slice(act.indexOf(':')+1)}"]`:''}`);await page.waitForTimeout(120);};
    const waitScreen=(s,t=180000)=>page.waitForFunction(s=>window.__SOMA_ARCADE79__.inspect().screen===s,s,{timeout:t});

    // ---------------- bots (real keyboard through CDP)
    async function sync(){const a=Date.now(),o=await inspect(),b=Date.now();return {song:o.game.songTime,at:(a+b)/2,rtt:b-a,o};}
    async function rhythmBot(id,pause){
      const notes=await page.evaluate(()=>window.__SOMA_ARCADE79__.chartNotes());const o0=await inspect();const ctl=o0.game.controller;
      const keyFor={doko:['KeyF','KeyD'],step:['ArrowLeft','ArrowDown','ArrowUp','ArrowRight'],orbit:['KeyW','KeyE','KeyD','KeyC','KeyX','KeyZ','KeyA','KeyQ']}[ctl];
      const ev=[];
      for(const n of notes){
        if(n.type==='roll'){for(let t=n.time+.02,k=0;t<n.end;t+=.09,k++){const key=k%2?'KeyK':'KeyF';ev.push([t,'down',key],[t+.03,'up',key]);}continue;}
        const key=keyFor[n.lane];
        if(n.type==='hold'){ev.push([n.time,'down',key],[n.end+.04,'up',key]);continue;}
        ev.push([n.time,'down',key],[n.time+.04,'up',key]);
        if(n.big)ev.push([n.time+.012,'down','KeyK'],[n.time+.05,'up','KeyK']);
        if(n.type==='slide'){const k2=keyFor[n.to];ev.push([n.end,'down',k2],[n.end+.04,'up',k2]);}
      }
      ev.sort((a,b)=>a[0]-b[0]||(a[1]==='up'?-1:1));
      let s=await sync(),i=0,paused=!pause,lastSync=Date.now();
      const songNow=()=>s.song+(Date.now()-s.at)/1000;
      while(i<ev.length){
        if(!paused&&songNow()>14){ // pause/resume once, mid-song
          paused=true;await page.keyboard.press('Escape');await waitScreen('pause',5000);
          const a=(await inspect()).game.songTime;await shot(id+'-pause');await page.waitForTimeout(1200);const b=(await inspect()).game.songTime;
          report.games[id].pause={frozenDelta:+(b-a).toFixed(4)};assert(Math.abs(b-a)<.02,'song clock frozen during pause');
          await page.keyboard.press('Escape');await waitScreen('play',8000);await page.waitForTimeout(150);s=await sync();lastSync=Date.now();
          report.games[id].pause.resumedAt=s.song;
          while(i<ev.length&&ev[i][0]<songNow()+.05)i++; // notes that passed during the countdown are left to be missed
          continue;
        }
        if(Date.now()-lastSync>6000&&ev[i][0]-songNow()>.4){s=await sync();lastSync=Date.now();}
        const [t,kind,key]=ev[i];const wait=(t-songNow())*1000-4;
        if(wait>2){await sleep(Math.min(wait,250));if(wait>250)continue;}
        kind==='down'?await page.keyboard.down(key):await page.keyboard.up(key);i++;
        if(i===Math.floor(ev.length/2))await shot(id+'-play');
      }
    }
    async function holdKeys(want,held){for(const k of [...held])if(!want.has(k)){await page.keyboard.up(k);held.delete(k);}for(const k of want)if(!held.has(k)){await page.keyboard.down(k);held.add(k);}}
    async function blocksBot(id){
      const B=G.blocks;let shotDone=false;
      const evalBoard=b=>{const h=[];let holes=0;for(let x=0;x<B.BW;x++){let top=B.BH;for(let y=0;y<B.BH;y++)if(b[y][x]){top=y;break;}h.push(B.BH-top);for(let y=top+1;y<B.BH;y++)if(!b[y][x])holes++;}
        let bump=0;for(let x=1;x<B.BW;x++)bump+=Math.abs(h[x]-h[x-1]);return -.51*h.reduce((a,c)=>a+c,0)-.36*holes-.18*bump;};
      while(true){
        const o=(await inspect()).game;if(!o||o.finished)break;
        const board=o.board.map(r=>r.map(c=>c?'X':null));let best=null;
        for(let rot=0;rot<4;rot++)for(let x=-2;x<B.BW;x++){if(B.collides(board,o.type,rot,x,o.y))continue;let y=o.y;while(!B.collides(board,o.type,rot,x,y+1))y++;
          const r=B.lockPiece(board,o.type,rot,x,y);const v=evalBoard(r.board)+.76*r.lines*4;if(!best||v>best.v)best={v,rot,x};}
        if(!best){await page.keyboard.press('Space');continue;}
        for(let k=0;k<best.rot;k++)await page.keyboard.press('ArrowUp');
        let cur=(await inspect()).game;if(!cur||cur.finished)break;
        const dx=best.x-cur.x;for(let k=0;k<Math.abs(dx);k++)await page.keyboard.press(dx>0?'ArrowRight':'ArrowLeft');
        if(!shotDone&&cur.lines>=1){await shot(id+'-play');shotDone=true;}
        await page.keyboard.press('Space');await page.waitForTimeout(30);
      }
      if(!shotDone)await shot(id+'-play');
    }
    async function driftBot(id){
      const held=new Set();let n=0;
      while(true){const o=(await inspect()).game;if(!o||o.finished)break;
        const c=o.car,ang=(x,y)=>Math.atan2(y-c.y,x-c.x);let a=ang(...o.aim)-c.h;a=Math.atan2(Math.sin(a),Math.cos(a));
        let bend=ang(...o.aimFar)-ang(...o.aim);bend=Math.abs(Math.atan2(Math.sin(bend),Math.cos(bend)));
        const target=bend>.5?230:bend>.25?300:380,want=new Set();
        if(c.speed<target)want.add('ArrowUp');else if(c.speed>target+50)want.add('ArrowDown');
        if(a<-.06)want.add('ArrowLeft');if(a>.06)want.add('ArrowRight');
        await holdKeys(want,held);if(++n===120)await shot(id+'-play');await sleep(15);}
      await holdKeys(new Set(),held);
    }
    async function duelBot(id){
      const held=new Set();let n=0;
      while(true){const o=(await inspect()).game;if(!o||o.finished)break;
        if(o.banner){await holdKeys(new Set(),held);await sleep(100);continue;}
        const d=o.ai.x-o.player.x,want=new Set();
        if(Math.abs(d)>80)want.add(d>0?'ArrowRight':'ArrowLeft');
        await holdKeys(want,held);
        if(Math.abs(d)<=95)await page.keyboard.press(n%4===3?'KeyD':'KeyF');
        if(++n===40)await shot(id+'-play');await sleep(40);}
      await holdKeys(new Set(),held);
    }
    async function clawBot(id){
      let n=0;
      while(true){const o=(await inspect()).game;if(!o||o.finished)break;
        if(o.phase!=='move'){await sleep(80);continue;}
        const p=o.prizes.filter(p=>!p.won).sort((a,b)=>(a.weight-b.weight)||(a.cx-b.cx))[0];
        if(!p){await page.keyboard.press('Space');continue;}
        const dx=p.cx-o.x;
        if(Math.abs(dx)<=2){if(++n===2)await shot(id+'-play');await page.keyboard.press('Space');await sleep(300);continue;}
        const key=dx>0?'ArrowRight':'ArrowLeft';
        await page.keyboard.down(key);await sleep(Math.abs(dx)>30?Math.min(1500,(Math.abs(dx)-20)/220*1000):8);await page.keyboard.up(key);
      }
    }
    async function cardsBot(id){
      let n=0;
      while(true){const o=(await inspect()).game;if(!o||o.finished)break;
        if(o.active!=='player'||o.over){await sleep(150);continue;}
        if(o.pick!=null){const t=o.hand[o.pick]?.targets||[];const card=o.hand[o.pick];
          let want=0;if(card?.kind==='unit'){const free=t.findIndex(l=>!o.board.ai[l]);want=free<0?0:free;}
          for(let k=0;k<(want-o.laneCursor+t.length)%Math.max(1,t.length);k++)await page.keyboard.press('ArrowRight');
          await page.keyboard.press('Enter');continue;}
        const i=o.hand.findIndex(c=>c.cost<=o.energy&&c.targets.length);
        if(i<0){if(++n===3)await shot(id+'-play');await page.keyboard.press('Space');await sleep(200);continue;}
        const steps=(i-o.cursor+o.hand.length+1)%(o.hand.length+1);for(let k=0;k<steps;k++)await page.keyboard.press('ArrowRight');
        await page.keyboard.press('Enter');await sleep(60);
      }
    }
    async function petanqueBot(id){
      let n=0;
      while(true){const o=(await inspect()).game;if(!o||o.finished)break;
        if(o.turn!=='player'||o.busy||!o.jack){await sleep(120);continue;}
        const tx=o.jack.x-o.wind.x*.33,ty=o.jack.y,aim=Math.atan2(tx,ty),dist=Math.hypot(tx,ty);
        const da=Math.round((aim-o.aim)*180/Math.PI),dd=Math.round((dist-o.dist)/.25);
        for(let k=0;k<Math.abs(da);k++)await page.keyboard.press(da>0?'ArrowRight':'ArrowLeft');
        for(let k=0;k<Math.abs(dd);k++)await page.keyboard.press(dd>0?'ArrowUp':'ArrowDown');
        if(o.mode!=='pointer')await page.keyboard.press('KeyD');
        if(++n===2)await shot(id+'-aim');
        await page.keyboard.press('Space');await sleep(900);if(n===2)await shot(id+'-play');
      }
    }
    const BOTS={rhythm:rhythmBot,blocks:blocksBot,drift:driftBot,duel:duelBot,claw:clawBot,cards:cardsBot,petanque:petanqueBot};

    async function playOnce(p,{shots=true,difficulty='initiation'}={}){
      const before=await world();
      const opened=await page.evaluate(id=>{window.__arcadeClosed=null;
        const cam=()=>{const c=window.__SOMA__.camera;return {x:c.x,z:c.z,yaw:c.yaw,pitch:c.pitch,zone:window.__SOMA__.zone.id,paused:!!document.querySelector('.modal.open')};};
        const pose=cam();const ok=window.__SOMA_ARCADE79__.open(id,{onClose:r=>{window.__arcadeClosed=r;window.__arcadePose=cam();}});return {ok,time:window.__SOMA__.state.time,pose};},p.id);
      assert.equal(opened.ok,true,p.id+' opens: '+JSON.stringify(opened));
      await waitScreen('title',5000);await page.waitForTimeout(400);if(shots)await shot(p.id+'-title');
      const pausedGame=await page.evaluate(()=>document.querySelector('#arcade79').classList.contains('open')&&!!window.__SOMA__.state);
      assert(pausedGame);
      await page.keyboard.press('Enter');await waitScreen('setup',5000);       // « Jouer » has the focus
      await click('diff:'+difficulty);if(p.song)await click('opt:song:'+p.song);
      if(shots)await shot(p.id+'-setup');
      await click('start');await waitScreen('play',10000);
      const g=(await inspect()).game;report.games[p.id]={kind:g.kind,clock:g.clock||null};
      await BOTS[g.kind](p.id,!!p.pause);
      await waitScreen('results',240000);await page.waitForTimeout(300);
      const res=(await inspect()).lastResult;if(shots)await shot(p.id+'-results');
      assert(res.score>0,p.id+' scores > 0: '+JSON.stringify(res));
      Object.assign(report.games[p.id],{result:res});
      const mid=await world();assert.equal(mid.time,opened.time,'game time frozen while the cabinet is open');report.games[p.id].timeFrozen={atOpen:opened.time,atResults:mid.time};
      await click('quit');
      await page.waitForFunction(()=>!window.__SOMA_ARCADE79__.isOpen()&&window.__arcadeClosed);
      const closed=await page.evaluate(()=>window.__arcadeClosed),after=await world();
      const back=await page.evaluate(()=>window.__arcadePose);report.games[p.id].pose={open:opened.pose,close:back};
      assert.equal(after.zone,before.zone);assert.equal(after.real,true);assert.equal(back.zone,opened.pose.zone);
      for(const k of ['x','z','yaw','pitch'])assert(Math.abs(back[k]-opened.pose[k])<1e-9,'same pose on return: '+k);
      assert.equal(after.modal,false,'native pause released');assert.equal(after.driving,before.driving);
      assert.equal(closed.id,p.id);assert.equal(closed.score,res.score);
      report.games[p.id].closed=closed;
      return {res,closed};
    }

    await step('boot-in-real-marseille',async()=>{await start();const w=await world();assert.equal(w.real,true);return w;});
    await step('catalogue-and-refusals',async()=>{
      const o=await page.evaluate(()=>{const A=window.__SOMA_ARCADE79__,s=window.__SOMA__.state,cat=A.catalog();
        const fiche=A.open('ZZ99');const old=s.driving;s.driving='fixture';const drive=A.open('RH01');s.driving=old;
        openModal('pause');const menu=A.open('RH01');closeModals();
        return {size:cat.length,playable:cat.filter(e=>e.playable).map(e=>e.code),fiche,drive,menu,open:A.isOpen(),snapshot:A.snapshot()};});
      assert(o.size>=70);assert.equal(o.playable.length,o.size);
      assert.match(o.fiche.refusal,/inconnue/);assert.match(o.drive.refusal,/véhicule/);assert.match(o.menu.refusal,/menu/);assert.equal(o.open,false);
      return o;
    });
    const only=opts.only?new Set(opts.only.split(',')):null;
    for(const p of PLAYS.filter(p=>!only||only.has(p.id)))await step('play-'+p.id,async()=>{const {res,closed}=await playOnce(p);return {score:res.score,rank:res.rank,completed:res.completed,firstClear:closed.firstClear,detail:res.detail};});

    await step('game-shortcuts-are-ignored-inside-the-cabinet',async()=>{
      assert.equal(await page.evaluate(()=>window.__SOMA_ARCADE79__.open('neon-blocks')),true);await waitScreen('title',5000);
      for(const k of ['KeyI','KeyU','KeyJ','KeyH','F1','KeyM'])await page.keyboard.press(k);
      await page.waitForTimeout(400);
      const o=await page.evaluate(()=>({open:window.__SOMA_ARCADE79__.isOpen(),others:[...document.querySelectorAll('.modal.open')].map(m=>m.id),screen:window.__SOMA_ARCADE79__.inspect().screen}));
      assert.equal(o.open,true);assert.deepEqual(o.others,['arcade79']);
      await page.keyboard.press('Escape');await page.waitForFunction(()=>!window.__SOMA_ARCADE79__.isOpen());
      return o;
    });
    await step('loading-a-save-closes-the-cabinet',async()=>{
      assert.equal(await page.evaluate(()=>window.__SOMA_ARCADE79__.open('mistral-drift',{onClose:r=>{window.__arcadeClosed=r;}})),true);
      await page.keyboard.press('Enter');await waitScreen('setup',5000);await click('start');await waitScreen('play',10000);
      const o=await page.evaluate(()=>{restoreContinuity(JSON.parse(JSON.stringify(snapshotSave())));closeModals();
        return {open:window.__SOMA_ARCADE79__.isOpen(),closed:window.__arcadeClosed,modal:document.getElementById('arcade79').classList.contains('open')};});
      assert.equal(o.open,false);assert.equal(o.modal,false);assert.equal(o.closed.aborted,true);assert.equal(o.closed.reason,'chargement');
      await page.waitForTimeout(1500);return o;
    });
    let recordsBefore;
    await step('records-saved-by-native-serializer',async()=>{
      recordsBefore=await page.evaluate(()=>window.__SOMA_ARCADE79__.records());
      const firsts=Object.values(report.games).filter(g=>g.closed?.firstClear).length;
      assert(firsts>=1,'at least one first clear');
      await page.keyboard.press('F5');await page.waitForTimeout(2500);
      return {games:Object.fromEntries(Object.entries(recordsBefore.games).map(([k,v])=>[k,{plays:v.plays,cleared:v.cleared,best:Object.keys(v.best)}])),firsts};
    });
    await step('reload-keeps-records-and-firstClear-is-unique',async()=>{
      await start();
      const after=await page.evaluate(()=>window.__SOMA_ARCADE79__.records());
      assert.deepEqual(after,recordsBefore,'records identical after reload');
      const cleared=PLAYS.find(p=>p.id==='gabian-catch'&&after.games[p.id]?.cleared)||PLAYS.find(p=>after.games[p.id]?.cleared&&!p.song);
      assert(cleared,'a cleared non-rhythm cabinet to replay');
      const {closed}=await playOnce(cleared,{shots:false});
      assert.equal(closed.firstClear,false,'no second first clear after reload');
      const again=await page.evaluate(id=>window.__SOMA_ARCADE79__.records().games[id],cleared.id);
      assert.equal(again.plays,after.games[cleared.id].plays+1);assert.equal(again.cleared,true);
      return {replayed:cleared.id,firstClear:closed.firstClear,plays:again.plays};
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
  console.log(JSON.stringify({passed:report.passed,error:report.error||null,games:Object.fromEntries(Object.entries(report.games).map(([k,v])=>[k,v.result&&{score:v.result.score,rank:v.result.rank,completed:v.result.completed,firstClear:v.closed?.firstClear}]))},null,1));
  process.exitCode=report.passed?0:1;
})();
