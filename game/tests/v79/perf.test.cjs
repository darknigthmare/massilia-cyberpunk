'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../../src/v79/perf-runtime.js');

// Same rule as the v0.53 parent: validated and no synthetic marker anywhere.
const KEYS=['soma:synthetic','synthetic','testOnly','v50Synthetic','v51Synthetic','v52Generated','v53Synthetic'];
const parent=r=>{parent.calls++;const t=r?.truth||{},p=r?.featureCollection?.properties||{},x=r||{};
  return !!r?.v53Validated&&!(x.testOnly||x.v53Synthetic||x.v52SurveyBackbone||x.v52Generated||x.v50Synthetic||x.v51Synthetic||x.synthetic||t.synthetic||p.synthetic||x.sourceReceipt?.synthetic
    ||(x.featureCollection?.features||[]).some(f=>KEYS.some(k=>f?.properties?.[k])));};
const rec=()=>({v53Validated:true,sourceReceipt:{sha256:'a'},featureCollection:{properties:{},features:[{properties:{}},{properties:{}}]}});

test('same answers as the parent, computed once per unchanged record',()=>{
  parent.calls=0;const f=P.memoise(parent),a=rec(),b=rec();b.featureCollection.features[1].properties.synthetic=true;
  for(let i=0;i<50;i++){assert.equal(f(a),true);assert.equal(f(b),false);}
  assert.equal(parent.calls,2);
  assert.equal(f(null),false);assert.equal(f(undefined),false);assert.equal(f({}),false);
});

test('a changed flag, receipt or feature list is re-read',()=>{
  parent.calls=0;const f=P.memoise(parent),a=rec();
  assert.equal(f(a),true);
  a.v53Synthetic=true;assert.equal(f(a),false);
  a.v53Synthetic=false;assert.equal(f(a),true);
  a.v53Validated=false;assert.equal(f(a),false);a.v53Validated=true;
  a.sourceReceipt={sha256:'b',synthetic:true};assert.equal(f(a),false);
  a.sourceReceipt={sha256:'b'};assert.equal(f(a),true);
  a.featureCollection.features.push({properties:{testOnly:true}});assert.equal(f(a),false);
  a.featureCollection.features=[{properties:{}}];assert.equal(f(a),true);
  a.truth={synthetic:true};assert.equal(f(a),false);
});

test('install wraps the v0.53 owner once, never a frozen one',()=>{
  globalThis.__SOMA_V53_CORE__={isSourceDeclared:parent};
  assert.equal(P.install(),true);assert.equal(P.install(),false);
  assert.equal(globalThis.__SOMA_V53_CORE__.isSourceDeclared(rec()),true);
  globalThis.__SOMA_V53_CORE__=Object.freeze({isSourceDeclared:parent});assert.equal(P.install(),false);
  delete globalThis.__SOMA_V53_CORE__;
});
