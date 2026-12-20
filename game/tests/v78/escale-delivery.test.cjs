'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict'),test=require('node:test');
const src=fs.readFileSync(path.resolve(__dirname,'../../src/v78/escale-delivery.js'),'utf8');
const create=vm.runInNewContext(src+'\ncreateEscaleDelivery');
const route=[[0,0],[6,0],[12,0],[18,0],[30,0],[60,0],[90,0],[120,0],[150,0]];
const player=(x,speed=0,z=0,kind='streetBike')=>({x,z,speed,kind});

test('each of the 92 atlas names has its own fictional dispatch',()=>{
  const titles=new Set();
  for(const {name} of require('../../data/v78/rade-region.json').anchors){
    const s=create(name,route).state;
    assert.notEqual(s.title,'Le courrier de garde',name);
    assert(s.brief.includes(name)&&s.cargo&&s.client);
    titles.add(s.title);
  }
  assert.equal(titles.size,92);
});

test('physical stops, grouped crossings, unique delivery and frozen timer',()=>{
  const {state:s,interact,step}=create('Cassis',route);
  interact(player(10));interact(player(0,-2));
  assert.equal(s.phase,'ready');
  interact(player(0));step(.5,player(21,42));
  assert.equal(s.index,4);assert.equal(s.distance,18);
  for(let x=30;x<=150;x+=30)step(1,player(x,30));
  assert.equal(s.index,8);assert(s.progress<1);
  interact(player(150,3));assert.equal(s.phase,'active');
  interact(player(150));assert.equal(s.phase,'done');
  assert.equal(s.target,null);assert.equal(s.progress,1);
  const end=JSON.stringify(s);
  interact(player(150));step(1,player(20));assert.equal(JSON.stringify(s),end);
});

test('GPS skips require physical re-entry at the previous proof',()=>{
  const {state:s,interact,step}=create('Aubagne',route);
  interact(player(0));step(.01,player(150));step(.1,player(150));interact(player(150));
  assert.equal(s.index,0);assert(s.missed);assert.equal(s.progress,0);
  step(.5,player(0));step(.1,player(6,60));assert.equal(s.index,2);
  step(.1,player(150));assert.equal(s.index,1);assert.equal(s.distance,6);
});

test('missed point remains the target and a late delivery is allowed',()=>{
  const {state:s,step,interact}=create('Martigues',[[0,0],[30,0],[60,0]]);
  interact(player(0));step(1,player(40,40,15));
  assert(s.missed);assert.equal(s.index,1);
  step(1,player(30));assert.equal(s.index,2);
  interact(player(60));assert.equal(s.phase,'active');
  step(1,player(60));step(90,player(60));interact(player(60));
  assert.equal(s.phase,'done');assert(s.elapsed>s.par);
});
