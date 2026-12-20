#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict');
const {run}=require('./browser_harness.cjs');
const {points}=require('../../data/v78/escale-routes.json')['13055'];
const key='massilia.escale78.scores.v1';

// The campaign still uses its native animation clock. Step only Escale so
// that fast and slow WebGL implementations meet the same moving pedestrians.
function attachDriver(path){
  const raf=window.requestAnimationFrame.bind(window);
  const cancel=window.cancelAnimationFrame.bind(window);
  const scene=document.querySelector('#escale78 [data-es="scene"]');
  const read=()=>window.MassiliaEscale78.snapshot();
  let callback,token=0,time=0,index=1;
  window.requestAnimationFrame=function(fn){
    if(fn.name!=='loop'||!fn.toString().includes('escaleProximity('))return raf(fn);
    callback=fn;
    return --token;
  };
  window.cancelAnimationFrame=function(id){
    if(id===token&&id<0)callback=null;
    else cancel(id);
  };
  const emit=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',
    {code,bubbles:true,cancelable:true}));
  function tick(dt){
    if(!callback)throw Error('Escale frame missing');
    if(!time)time=performance.now();
    const fn=callback;
    callback=null;
    fn(time+=1000*dt);
  }
  function press(code,dt=0){
    emit(code,true);
    if(dt)tick(dt);
    emit(code,false);
  }
  function wait(frames){
    for(let i=0;i<frames;i++)tick(.1);
  }
  // Follow the measured polyline using only directional keys, brakes
  // and F. Leave time for deceleration as a volunteer comes into range.
  function advance(){
    for(let i=0;i<9000;i++){
      const s=read(),p=s.player,v=s.voices;
      if(p.blocked||s.task.missed)throw Error('Blocked at '+[p.x,p.z,p.reason,s.task.hint]);
      if(v.available&&v.phase==='idle'){press('KeyF');return 'mic';}
      if(v.phase==='recording')throw Error('Unexpected recording');
      if(index===path.length)return 'end';
      const [x,z]=path[index],dx=x-p.x,dz=z-p.z,gap=Math.hypot(dx,dz);
      if(gap<.26&&p.speed===0){index++;continue;}
      const error=Math.atan2(dx,dz)-p.heading;
      const angle=Math.atan2(Math.sin(error),Math.cos(error));
      const stop=v.range!=null&&v.range<7.7;
      if(Math.abs(angle)>.002&&!stop){
        press(angle>0?'ArrowLeft':'ArrowRight',Math.min(.09,Math.abs(angle)/2.47));
      }else{
        const next=p.speed+.45;
        const brake=stop||gap<.05+(p.speed+next)*.025+next*next/32;
        press(brake?'Space':'ArrowUp',.05);
      }
    }
    throw Error('Route did not finish');
  }
  function render(){
    scene.style.removeProperty('display');
    tick(.016);
    const s=read();
    return {voices:s.voices,phase:s.task.phase,pin:s.scene.voicePin,triangles:s.scene.triangles,
      error:scene.getContext('webgl2').getError(),elapsed:s.player.time};
  }
  function transit(){scene.style.setProperty('display','none','important');}
  window.radioTest={press,tick,wait,advance,read,render,transit};
}

async function scenario(t){
  const {page,opts}=t;
  let before;
  await t.step('campaign-title',async()=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto(opts.url,{waitUntil:'domcontentloaded'});
    await t.ready();
    const launch=page.locator('#boot.open[data-harbour] #escale-open78');
    await launch.waitFor();
    before=await t.storage();
    assert(!Object.hasOwn(before,key));
    await page.evaluate(attachDriver,points);
    await launch.click();
    await page.waitForFunction(()=>window.MassiliaEscale78?.snapshot()?.code==='13055',null,{polling:200});
    return {storageKeys:Object.keys(before)};
  });
  async function capture(name){
    const frame=await page.evaluate(()=>radioTest.render());
    assert.equal(frame.error,0);
    assert(frame.triangles>30000);
    await t.shot(name);
    await page.evaluate(()=>radioTest.transit());
    return frame;
  }
  await t.step('record-first-volunteer',async()=>{
    await page.evaluate(()=>{
      const {press,tick,transit,wait,advance}=radioTest;
      transit();tick(.1);
      press('KeyV');press('KeyV');press('KeyE');tick(.05);
      if(advance()!=='mic')throw Error('No first volunteer');
      wait(9);
    });
    const first=await capture('radio');
    assert.equal(first.voices.phase,'recording');
    assert(first.voices.ratio>0&&first.voices.ratio<1);
    assert(first.pin?.length===2&&first.pin.every(n=>n>0&&n<1));
    return first;
  });
  await t.step('pause-and-seal-second-testimony',async()=>{
    const result=await page.evaluate(()=>{
      const {press,read,wait,advance}=radioTest;
      const ratio=read().voices.ratio;
      press('KeyM');press('KeyF');
      if(!read().paused||read().voices.ratio!==ratio)throw Error('Pause changed the recording');
      press('KeyM');wait(16);
      const first=read().voices;
      if(advance()!=='mic')throw Error('No second volunteer');
      wait(17);
      return {first,second:read().voices};
    });
    assert.equal(result.first.count,1);
    assert.equal(result.second.count,2);
    assert.equal(result.second.phase,'sealed');
    assert.notEqual(result.first.line,result.second.line);
    assert.deepEqual(await t.storage(),before);
    return result;
  });
  await t.step('delivery-and-local-score',async()=>{
    await page.evaluate(()=>{
      const {press,read,tick,advance}=radioTest;
      if(advance()!=='end'||!read().streetLife.canTransfer)throw Error('Recipient unreachable');
      press('KeyE');tick(.05);
    });
    const end=await capture('delivery');
    assert.equal(end.phase,'done');
    assert.equal(end.voices.phase,'delivered');
    const storage=await t.storage(),scores=JSON.parse(storage[key]);
    assert(scores['13055-voices']>0);
    assert.equal(scores['13055-voices'],scores['13055-foot']);
    delete storage[key];
    assert.deepEqual(storage,before);
    return {end,scores};
  });
  await t.step('radio-archive-by-commune',async()=>{
    const control=name=>page.locator('#escale78 [data-es="'+name+'"]');
    const scores=await t.storage();
    await page.evaluate(()=>radioTest.press('KeyM'));
    assert(await control('archive').isVisible());
    await control('archive').locator('summary').click();
    assert.match(await control('first').innerText(),/Saint-Jacques/);
    assert.match(await control('second').innerText(),/sur cylindre/);
    await t.shot('archive');
    await control('town').selectOption('13001');
    assert(await control('archive').isHidden());
    assert.equal(await control('first').textContent(),'');
    assert.equal(await control('second').textContent(),'');
    await control('town').selectOption('13055');
    assert(await control('archive').isVisible());
    assert(await control('first').isHidden());
    assert.deepEqual(await t.storage(),scores);
    return {archive:'13055',unvisited:'13001'};
  });
}
run({scope:'escale-voices',script:__filename,scenario,
  instrumentation:['Escale-only frame clock, keyboard events and read-only snapshots. The 3D canvas is hidden during transit.'],
  limits:['One Marseille delivery on foot. No frame rate measurement.']});
