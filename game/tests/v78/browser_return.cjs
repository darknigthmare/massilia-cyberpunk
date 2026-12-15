#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict');
const {run}=require('./browser_harness.cjs');

run({scope:'return',script:__filename,
  instrumentation:'Disposable browser storage, native grouped export, page reload and resume button. Never use a player save.',
  limits:['One starting cell and one native resume, with a temporary local errand in progress.'],
  scenario:async t=>{
    const {page,step}=t;
    await step('open-desk-from-the-field-guide',async()=>{
      assert.equal((await page.goto(t.opts.url,{waitUntil:'domcontentloaded'})).status(),200);
      await t.ready();
      await page.getByRole('button',{name:'Explorer Marseille réelle',exact:true}).click();
      await page.waitForFunction(()=>!paused&&zone?.v52District);
      await page.keyboard.press('End');
      await page.keyboard.press('j');
      await page.locator('[data-civic-guide]').click();
      await page.locator('[data-civic="take"]').click();
      await page.waitForFunction(()=>!paused&&V78Civic.snapshot().stage==='collect');
      return page.evaluate(()=>V78Civic.snapshot());
    });
    const before=await step('validate-existing-save-domain-and-native-pause',async()=>{
      await page.keyboard.press('Escape');
      await page.waitForSelector('#pause.open');
      const record=await page.evaluate(()=>{
        const group=window.__SOMA_GROUP64__,text=group.exportText();
        const core=JSON.parse(group.validate(text).payload.campaign).payload.core;
        return {zone:zone.id,credits:state.credits,existing:!!core.v70,unexpected:Object.keys(core).filter(k=>/^v7[1-8]$/.test(k)),
          visor:document.getElementById('v72-hud-layout').dataset.visor78,groups:document.querySelectorAll('#pause .v66-section-button').length};
      });
      assert(record.existing);assert.deepEqual(record.unexpected,[]);
      assert.equal(record.groups,6);assert.equal(record.visor,'full');
      await page.locator('#pause .v66-resume').click();
      await page.waitForFunction(()=>!paused);
      return record;
    });
    await step('reload-resume-and-check-temporary-state',async()=>{
      await t.reload();await t.ready();
      await page.locator('#continueGame').click();
      await page.waitForFunction(()=>!paused&&zone);
      const after=await page.evaluate(()=>({zone:zone.id,credits:state.credits,blocked:window.__SOMA_V37_SAVE__.getStatus().blocked,
        desk:V78Civic.snapshot(),road:window.__SOMA_DRIVE78__.snapshot(),
        visor:document.getElementById('v72-hud-layout').dataset.visor78}));
      assert.equal(after.credits,before.credits);
      assert.equal(after.zone,before.zone);
      assert.equal(after.blocked,false);assert.equal(after.desk.stage,'available');
      assert(!after.road.active);assert.equal(after.visor,'compact');
      return after;
    });
  }});
