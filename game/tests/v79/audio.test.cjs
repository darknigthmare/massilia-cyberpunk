'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../../src/v79/audio-runtime.js');

test('cues are short oscillator sequences, no file',()=>{
  for(const [name,notes] of Object.entries(A.CUES)){
    assert.ok(notes.length>=2&&notes.length<=4,name);
    for(const [f,len,delay,wave] of notes){
      assert.ok(f>=80&&f<=2000&&len>0&&len<=.5&&delay>=0&&delay<1,name);
      assert.ok(['sine','square','sawtooth','triangle'].includes(wave));
    }
  }
});

test('a notice picks one cue, French or English; silent by default',()=>{
  assert.equal(A.classify('CONTRE-PUB · Affiche détournée · +12 cr'),null,'netrun plays its own tone');
  assert.equal(A.classify('Mistral : décollage interdit, navigation aérienne limitée.'),'deny');
  assert.equal(A.classify('Not enough credits'),'deny');
  assert.equal(A.classify('Opération échouée'),'fail');
  assert.equal(A.classify('Opération terminée'),'ok');
  assert.equal(A.classify('Vente · +120 cr'),'coin');
  assert.equal(A.classify('Trust +1 with Inès'),'bond');
  assert.equal(A.classify('Taxi Azur en approche'),'engine');
  assert.equal(A.classify('Secteur Joliette'),'banner');
  assert.equal(A.classify('Bonjour'),null);
  assert.equal(A.classify(undefined),null);
});

test('no audio context, no volume: cue is a refused no-op',()=>{
  assert.equal(A.cue('ok'),false);
  assert.equal(A.cue('unknown'),false);
  assert.equal(A.status().played,0);
});

test('install wraps the notice owner once and keeps its markers and result',()=>{
  const seen=[];const base=function(t){seen.push(t);return 7;};base.arsenal79=true;
  globalThis.announce=base;
  assert.equal(A.install(),true);assert.equal(A.install(),false);
  assert.equal(globalThis.announce('Opération terminée',3),7);
  assert.deepEqual(seen,['Opération terminée']);
  assert.equal(globalThis.announce.arsenal79,true);
  delete globalThis.announce;
});
