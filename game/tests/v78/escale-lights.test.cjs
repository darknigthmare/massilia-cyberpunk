'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const game=path.join(__dirname,'../..');
const {towns}=require('../../data/v78/escale-streets.json');
const info=require('../../data/v78/rade-region.json');
const routes=require('../../data/v78/escale-routes.json');
const src=['world','lights'].map(k=>fs.readFileSync(path.join(game,'src/v78/escale-'+k+'.js'),'utf8')).join('\n');
const [world,make]=Function('"use strict";'+src+'\nreturn [createEscaleWorld,createEscaleLights];')();
function load(entry){
  const b=zlib.gunzipSync(fs.readFileSync(path.join(game,'data/v78',entry.file)));
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}

test('the 64 OSM nodes are preserved, with enforcement limited to the route and direction',()=>{
  const area=world(info,...[info.grid,info.roads,info.buildings].map(load));
  let routesWithLights=0,heads=0,onWay=0,opposing=0,lines=0,townsWithLines=0;
  for(const [code,row] of Object.entries(towns)){
    const route={...routes[code],...row};
    const lights=make(area,route);
    const raw=route.objects.filter(o=>o[0]==='signal');
    assert.deepEqual(lights.heads.map(h=>[h.x,h.z,h.id]),raw.map(o=>o.slice(1)));
    assert.equal(Object.keys(route.signals).length,raw.length);
    heads+=raw.length;
    routesWithLights+=Number(raw.length>0);
    lines+=lights.stops.length;
    townsWithLines+=Number(lights.stops.length>0);
    for(const h of lights.heads){
      const [member,direction]=route.signals[h.id];
      assert([-1,0,1].includes(direction));
      assert.equal(typeof member,'boolean');
      assert(Math.abs(Math.hypot(h.fx,h.fz)-1)<1e-8);
      assert(h.half>0);
      if(member)onWay++;
      if(member&&direction<0)opposing++;
      if(h.active){
        assert(member&&direction>=0);
        const line=lights.stops.find(l=>l.at===h.stop);
        assert(line&&line.at>8&&line.at<h.at);
        assert.equal(line.half,route.half);
        assert.equal(line.phase,h.phase);
        assert(area.road(line.x,line.z));
      }else{
        assert.equal(h.stop,null);
        assert(!member||direction<0||h.at<1);
      }
    }
    for(let i=1;i<lights.stops.length;i++)assert(lights.stops[i].at>lights.stops[i-1].at);
  }
  assert.deepEqual([routesWithLights,heads,onWay,opposing,lines,townsWithLines],[16,64,21,4,14,11]);
});

const car=(z,extras={})=>({kind:'coupe',x:0,z,heading:0,speed:5,...extras});
function junction(){
  // Two compatible heads, one opposing head and a crossing lane.
  const objects=[['signal',0,54,2],['signal',0,66,4],['signal',0,68,6],['signal',9,59,9]];
  const signals={2:[true,1],4:[true,0],6:[true,-1],9:[false,-1]};
  const tiles=()=>[{roads:[{a:[0,59],b:[30,59],half:3.2}]}];
  return make({tiles},{points:[[0,0],[0,150]],half:2.4,signals,objects});
}

test('adjacent signal heads share a stop line, side traffic clears before green',()=>{
  const s=junction();
  assert.equal(s.stops.length,1);
  assert.deepEqual(s.heads.map(h=>h.active),[true,true,false,false]);
  assert.deepEqual(s.heads.map(h=>h.stop),[50,50,null,null]);
  const [main,repeat,opposite,cross]=s.heads;
  assert.equal(opposite.fz,-1);
  assert.equal(cross.fx,-1);
  assert.equal(cross.half,3.2);
  assert.equal(main.phase,'red');
  assert.equal(cross.phase,'green');
  for(const dt of [0,-1,Infinity,NaN])s.step(dt);
  assert.equal(s.stops[0].remaining,7);
  for(let i=0;i<250;i++){
    assert.equal(main.phase,repeat.phase);
    assert.equal(main.phase,opposite.phase);
    assert(main.phase==='red'||cross.phase==='red');
    assert(s.stops[0].remaining>0);
    s.step(.1);
  }
  assert.equal(s.stops[0].remaining,7);
  s.step(7);
  assert.equal(s.stops[0].remaining,13);
  assert.equal(main.phase,'green');
  s.step(13);
  assert.equal(main.phase,'amber');
  assert.equal(s.stops[0].remaining,3);
  s.step(3);
  assert.equal(main.phase,'red');
});

test('the guidance uses the front bumper and ignores other lanes, walking and passed stops',()=>{
  const s=junction();
  assert.deepEqual(s.ahead(car(40)),{id:2,at:50,distance:7.975,phase:'red',remaining:7});
  assert.equal(s.ahead(car(40,{kind:'streetBike'})).distance,8.91);
  for(const p of [car(40,{kind:'foot'}),car(40,{x:4}),car(40,{heading:Math.PI}),car(48),car(95)])
    assert.equal(s.ahead(p),null);
  const turn=make({},{points:[[0,0],[0,60],[1,60],[1,0]],half:2.4,
    objects:[['signal',0,54,2]],signals:{2:[true,1]}});
  assert.equal(turn.ahead(car(45,{x:1,heading:Math.PI})),null);
});

test('one forward crossing of a red line counts once, including a phase change mid-step',()=>{
  const s=junction();
  for(const extras of [{kind:'foot'},{x:2.6},{heading:Math.PI},{speed:-3}]){
    s.step(.1,car(49,extras),car(47,extras));
  }
  s.step(.1,car(49),car(49));
  s.step(.1,car(49),car(47,{kind:'streetBike'}));
  s.step(.1,car(47.98),car(48.5));
  assert.equal(s.violations,0);
  s.step(.1,car(48),car(47.8));
  s.step(.1,car(48.5),car(48));
  assert.equal(s.violations,1);
  const count=(start,to)=>{
    const l=junction();
    l.step(start);
    l.step(.1,car(to),car(47.875));
    return l.violations;
  };
  assert.equal(count(6.95,48.275),1);  // first quarter, still red
  assert.equal(count(6.95,48.025),0);  // last third, now green
  assert.equal(count(22.95,48.275),0); // still amber
  assert.equal(count(22.95,48.025),1); // now red
});
