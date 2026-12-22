'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../../src/v79/arcade-runtime.js');

test('sound feedback: rising score sounds once, a lost life is heard, listening never changes a game',()=>{
  const g={score:0,lives:3,result(){return {score:this.score};}},poll=A.createFeedback(g);
  assert.deepEqual(poll(),[]);
  g.score=10;assert.deepEqual(poll(),['gain']);
  g.score=20;assert.deepEqual(poll(),[],'continuous score is not repeated');
  assert.deepEqual(poll(),[]);g.score=30;g.lives=2;assert.deepEqual(poll(),['gain','perte']);
  let sounding=0,total=0;
  for(const f of ['arcade-games','arcade-rail','arcade-retro','arcade-prize','arcade-cards2','arcade-table','arcade-sport','arcade-sim','arcade-leisure','arcade-gacha'])
    for(const [id,m] of Object.entries(require(`../../src/v79/${f}.js`).MODULES)){
      if(!m.bot)continue;let heard=0;
      const run=listen=>{const options=Object.fromEntries((m.options?.()||[]).map(o=>[o.id,o.values[0].id]));
        const game=m.create({difficulty:'normal',seed:'son',training:false,options,audio:null,settings:{volume:.5}});game.start?.();
        const hear=listen?A.createFeedback(game):null;
        for(let i=0;i<30*60&&!game.finished;i++){m.bot(game,1/30);game.update(1/30);if(hear&&i%3===0)heard+=hear().length;}
        return JSON.stringify(game.result());};
      assert.equal(run(true),run(false),f+' '+id);total++;if(heard)sounding++;
    }
  assert(sounding>=total-6,`${sounding}/${total} cabinets heard in their first minute`);
});
