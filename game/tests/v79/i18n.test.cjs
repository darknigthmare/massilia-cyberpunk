'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const I=require('../../src/v79/i18n-runtime.js');

test('French is the source: nothing changes without a dictionary or in French',()=>{
  assert.equal(I.translate('Opération terminée','fr'),'Opération terminée');
  assert.equal(I.translate('Opération terminée','en'),'Opération terminée');
  assert.equal(I.translate('','en'),'');assert.equal(I.translate(null,'en'),null);
  assert.equal(I.translate('x','de'),'x');
});

test('exact entries, patterns and « · » segments; spacing kept',()=>{
  assert.equal(I.register('en',{'Opération terminée':'Operation complete','Garage':'Garage','Confiance':'Trust'},
    [['^Confiance (\\d+)$','Trust $1'],[/^Jour (\d+)$/,'Day $1'],['(','broken']]),4);
  assert.equal(I.translate('Opération terminée','en'),'Operation complete');
  assert.equal(I.translate('  Opération terminée\n','en'),'  Operation complete\n');
  assert.equal(I.translate('Confiance 3','en'),'Trust 3');
  assert.equal(I.translate('Opération terminée · Confiance 3 · inconnu','en'),'Operation complete · Trust 3 · inconnu');
  assert.equal(I.translate('Jour 12 — Confiance','en'),'Day 12 — Trust');
  assert.equal(I.translate('Opération terminée demain','en'),'Opération terminée demain');
  assert.equal(I.register('de',{a:'b'}),0);
});

test('language defaults to French without a save',()=>{
  assert.equal(I.lang(),'fr');assert.equal(I.setLang('en'),false);assert.equal(I.t('Opération terminée'),'Opération terminée');
});
