'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const codex=require('../../src/v79/codex-runtime.js');
const GAME=path.resolve(__dirname,'../..');
const manifest=JSON.parse(fs.readFileSync(path.join(GAME,'art/illustrations/manifest.json'),'utf8'));

test('each faction references existing manifest illustrations',()=>{
  assert.equal(codex.factions.length,8);
  assert.equal(new Set(codex.factions.map(f=>f.district)).size,8);
  for(const f of codex.factions){
    for(const id of [f.poster,f.portrait,'logo-'+f.district,'chargement-'+f.district]){
      assert(manifest[id],'missing manifest entry '+id);
      assert(fs.existsSync(path.join(GAME,'art/illustrations',manifest[id].file)),id);
    }
    assert.equal(manifest[f.poster].faction,f.faction);
  }
});

test('loading picks the current district, or a stable fallback for unknown districts',()=>{
  assert.equal(codex.loadingFor('port','x').image,'art/illustrations/chargement-port.webp');
  const a=codex.loadingFor('relais','Préparation · A'),b=codex.loadingFor('relais','Préparation · A');
  assert.deepEqual(a,b);
  assert(codex.factions.some(f=>f.district===a.district));
  assert.match(codex.loadingFor(null,'').tip,/\S/);
});

test('standing labels follow district reputation thresholds',()=>{
  assert.deepEqual([-6,-2,0,2,5].map(codex.standing),['hostile','méfiant','neutre','favorable','allié']);
});

test('the codex declares no new persistence',()=>{
  const s=codex.snapshot();
  assert.equal(s.newPersistenceDomain,false);assert.equal(s.reputationOwner,'state.reputation');
});
