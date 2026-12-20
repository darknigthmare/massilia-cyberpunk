'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {info,drive,moduleSource}=require('./escale-drive-fixture.cjs');
const create=Function('"use strict";'+moduleSource('voices')+';return createEscaleVoices;')();

test('Radio libre records two pedestrians at real stops and delivers their testimony once',t=>{
  const all=process.env.ESCALE_VOICES==='1';
  const towns=info.anchors.filter(a=>all||a.code==='13055');
  assert.equal(towns.length,all?92:1);
  let metres=0,seconds=0;
  const failures=[];
  for(const town of towns){
    try{
      const trip=drive(town,'foot',create);
      const {voices,mission}=trip;
      assert.equal(voices.state.phase,'sealed');
      assert.equal(voices.state.count,2);
      assert(voices.deliver(mission.state));
      assert(!voices.deliver(mission.state));
      assert(!trip.sim.people.some(p=>p.speaking));
      metres+=trip.metres;seconds+=mission.state.elapsed;
      t.diagnostic('radio-run '+JSON.stringify({code:town.code,metres:+trip.metres.toFixed(2),seconds:+mission.state.elapsed.toFixed(2)}));
    }catch(error){failures.push(town.code+' '+error.message);}
  }
  assert.deepEqual(failures,[]);
  t.diagnostic(towns.length+' radio deliveries, '+metres.toFixed(1)+' m in '+seconds.toFixed(1)+' s');
});
