'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../../src/v79/garage-runtime.js');
const A=require('../../src/v79/arsenal-runtime.js');

const feature=(props,coords,type='Point')=>({type:'Feature',geometry:{type,coordinates:[0,0]},
  properties:{...props,'soma:metricGeometry':{type,coordinates:coords}}});
const cellRec=(x0,y0,features,grid)=>({boundsL93:[x0,y0,x0+250,y0+250],grid,featureCollection:{features}});

test('sale list: the pilotable, priced bible models; services and non-pilotable models are not sold',()=>{
  const sale=G.saleList(A.BIBLE_VEHICLES);
  assert.equal(sale.length,14);
  assert(!sale.some(v=>['taxi-azur','tram-phoceen','nautile','gabian-cargo'].includes(v.slug)));
  for(const v of sale){assert(v.kind,v.slug);assert(v.price>0&&v.autonomy>0,v.slug);}
  assert.equal(G.domainOf('boat'),'water');assert.equal(G.domainOf('airVan'),'air');assert.equal(G.domainOf('sedan'),'road');
  assert.deepEqual(sale.filter(v=>G.domainOf(v.kind)==='water').map(v=>v.slug),['darse-s1','if-patrol','calanque-sauvetage']);
});

test('price: bible price, shifted by the faction tier, never below 1',()=>{
  assert.equal(G.priceFor(600),600);assert.equal(G.priceFor(600,.10),660);assert.equal(G.priceFor(600,-.10),540);
  assert.equal(G.priceFor(0.2),1);assert.equal(G.priceFor(1400,NaN),1400);
});

test('record: fresh, bounded and tolerant of old or foreign saves',()=>{
  assert.deepEqual(G.normalize(undefined),G.fresh());
  assert.deepEqual(G.normalize([1,2]),G.fresh());
  const slugs=A.BIBLE_VEHICLES.map(v=>v.slug);
  const r=G.normalize({owned:{gabian:{battery:250,zone:'geo:V52-MC-33',x:3,z:-4,heading:1,vin:'NM45-ABC1234'},
    'mistral-r':{battery:-5,zone:7,x:9,z:9,vin:'<script>'},bogus:{battery:50},'BAD SLUG':{battery:1},cigale:null},trips:{tram:3.7,taxi:-2},junk:1},slugs);
  assert.deepEqual(r.owned.gabian,{battery:100,zone:'geo:V52-MC-33',x:3,z:-4,heading:1,vin:'NM45-ABC1234'});
  assert.deepEqual(r.owned['mistral-r'],{battery:0,zone:null,x:0,z:0,heading:0,vin:null});
  assert.deepEqual(Object.keys(r.owned),['gabian','mistral-r']);assert.deepEqual(r.trips,{tram:3,taxi:0});assert.equal(r.junk,undefined);
  const many={};for(let i=0;i<40;i++)many['m'+i]={battery:50};
  assert.equal(Object.keys(G.normalize({owned:many}).owned).length,G.CONFIG.maxOwned);
  assert.deepEqual(G.normalize(JSON.parse(JSON.stringify(r)),slugs),r,'stable through JSON');
});

test('battery: bible minutes, drained only by driving time; modes and limp cap',()=>{
  assert.equal(G.drain(100,35,0),100);
  assert(Math.abs(G.drain(100,35,35*60)-0)<1e-9,'35 minutes of driving empty a Gabian');
  assert(Math.abs(G.drain(100,70,35*60)-50)<1e-9);
  assert.equal(G.drain(1,35,3600),0);assert.equal(G.drain(50,0,10),50);assert.equal(G.drain(50,35,-3),50);
  assert.equal(G.batteryMode(80,false),'ok');assert.equal(G.batteryMode(10,false),'low');
  assert.equal(G.batteryMode(0,false),'stopped');assert.equal(G.batteryMode(0,true),'limp','never stranded in a mission');
  assert.equal(G.limpCap(13.5),13.5*G.CONFIG.limpFactor);assert.equal(G.limpCap(4),G.CONFIG.limpMin);
});

test('recharge: proportional to the missing charge, dearer by remote rescue, free when full',()=>{
  assert.equal(G.rechargeCost(100,40),0);
  assert.equal(G.rechargeCost(0,40),48);assert.equal(G.rechargeCost(50,40),24);
  assert.equal(G.rechargeCost(99,40),G.CONFIG.rechargeMin);
  assert.equal(G.rechargeCost(0,40,0,true),48*G.CONFIG.rescueFactor);
  assert.equal(G.rechargeCost(0,40,.10),53);assert.equal(G.rechargeCost(0,40,-.10),43);
});

test('fares and summon delay',()=>{
  assert.equal(G.cellDistance({x:0,y:0},{x:-3,y:-6}),9);assert.equal(G.cellDistance(null,{x:0,y:0}),null);
  assert.equal(G.taxiFare({x:0,y:0},{x:1,y:0}),G.CONFIG.taxiBase+G.CONFIG.taxiPerCell);
  assert.equal(G.taxiFare({x:0,y:0},undefined),null);
  assert.equal(G.summonDelay(true,0),G.CONFIG.summonSame);assert.equal(G.summonDelay(false,2),G.CONFIG.summonBase+2*G.CONFIG.summonPerCell);
  assert.equal(G.summonDelay(false,500),G.CONFIG.summonMax);assert(G.summonDelay(false,null)>G.CONFIG.summonBase);
});

test('fast travel refusals: combat, alert, driving, critical step, unvisited cell, credits',()=>{
  const ok={busy:false,alive:true,driving:false,combat:false,alert:false,critical:false,real:true,known:true,same:false,visited:true,credits:100,price:33};
  const R=G.T.refuse;
  assert.equal(G.travelRefusal(ok),'');
  assert.equal(G.travelRefusal({...ok,busy:true}),R.busy);assert.equal(G.travelRefusal({...ok,alive:false}),R.dead);
  assert.equal(G.travelRefusal({...ok,driving:true}),R.driving);assert.equal(G.travelRefusal({...ok,combat:true}),R.combat);
  assert.equal(G.travelRefusal({...ok,alert:true}),R.alert);assert.equal(G.travelRefusal({...ok,critical:true}),R.critical);
  assert.equal(G.travelRefusal({...ok,real:false}),R.onlyReal);assert.equal(G.travelRefusal({...ok,known:false}),R.unknownCell);
  assert.equal(G.travelRefusal({...ok,same:true}),R.sameCell);assert.equal(G.travelRefusal({...ok,visited:false}),R.notVisited);
  assert.equal(G.travelRefusal({...ok,credits:32}),G.T.noCredits(33));
  assert.equal(G.travelRefusal({...ok,combat:true,alert:true,visited:false}),R.alert,'the police alert is reported first');
});

test('summon refusals: ownership, combat, alert, driving, interior, empty battery, no free place',()=>{
  const ok={owned:true,busy:false,alive:true,driving:false,combat:false,alert:false,pending:false,interior:false,near:false,battery:40,spot:{x:1,z:2},domain:'road'};
  const R=G.T.refuse;
  assert.equal(G.summonRefusal(ok),'');
  assert.equal(G.summonRefusal({...ok,owned:false}),R.notOwned);assert.equal(G.summonRefusal({...ok,combat:true}),R.combat);
  assert.equal(G.summonRefusal({...ok,alert:true}),R.alert);assert.equal(G.summonRefusal({...ok,driving:true}),R.driving);
  assert.equal(G.summonRefusal({...ok,interior:true}),R.interior);assert.equal(G.summonRefusal({...ok,pending:true}),R.pending);
  assert.equal(G.summonRefusal({...ok,near:true}),R.near);assert.equal(G.summonRefusal({...ok,battery:0}),R.emptyBattery);
  assert.equal(G.summonRefusal({...ok,spot:null}),R.noSpot.road);assert.equal(G.summonRefusal({...ok,spot:null,domain:'water'}),R.noSpot.water);
  assert.equal(G.summonRefusal({...ok,spot:null,domain:'air'}),R.noSpot.air);
});

test('tram stops: named real tram platforms, once, in the cell that holds them',()=>{
  const platform=(id,name,coords,type='LineString',extra={})=>feature({canonical_id:id,name,tram:'yes',public_transport:'platform',railway:'platform',...extra},coords,type);
  const records=new Map([
    ['V52-MC-B',cellRec(250,0,[platform('osm/way/2','Belsunce Alcazar',[[240,10],[248,10]]), // centroid in cell A: repeated extract
      platform('osm/way/9','Noailles',[[[300,100],[310,100],[310,104],[300,104]]],'Polygon')],{x:1,y:0})],
    ['V52-MC-A',cellRec(0,0,[platform('osm/way/2','Belsunce Alcazar',[[240,10],[248,10]]),platform('osm/way/1','Belsunce Alcazar',[[240,20],[248,20]]),
      platform('osm/way/3','',[[10,10],[20,10]]),feature({canonical_id:'osm/way/4',name:'Vieux Port',public_transport:'platform',subway:'yes'},[[30,30],[40,30]],'LineString'),
      feature({canonical_id:'osm/node/5',name:'Arrêt bus',tram:'yes',public_transport:'stop_position'},[50,50])],{x:0,y:0})]]);
  const stops=G.tramStops(records);
  assert.deepEqual(stops.map(s=>[s.name,s.cell,s.source]),[['Belsunce Alcazar','V52-MC-A','osm/way/1'],['Noailles','V52-MC-B','osm/way/9']]);
  assert.deepEqual(stops[0].metric,[244,20]);assert.match(stops[0].id,/^tram-osm-way-1$/);
  assert.deepEqual(G.tramStops(new Map()),[]);assert.deepEqual(G.tramStops({x:{}}),[]);
});

test('garage-concessions: one per cell at a recorded motor trade, real business name not kept',()=>{
  const records=new Map([
    ['V52-MC-A',cellRec(0,0,[feature({canonical_id:'osm/node/20',name:'Marque Réelle',shop:'car'},[100,100]),
      feature({canonical_id:'osm/node/10',name:'Atelier Réel',shop:'car_repair'},[50,60]),feature({canonical_id:'osm/node/1',shop:'bakery'},[5,5]),
      feature({canonical_id:'osm/node/2',shop:'car_repair'},[900,900])])],
    ['V52-MC-B',cellRec(250,0,[feature({canonical_id:'osm/node/30',amenity:'car_rental',name:'Loueur Réel'},[260,10])])],
    ['V52-MC-C',cellRec(500,0,[feature({canonical_id:'osm/node/40',amenity:'parking'},[510,10])])]]);
  const list=G.garagePoints(records);
  assert.deepEqual(list.map(x=>[x.id,x.cell,x.source,x.trade]),[['garage-V52-MC-A','V52-MC-A','osm/node/10','car_repair'],['garage-V52-MC-B','V52-MC-B','osm/node/30','car_rental']]);
  assert(!JSON.stringify(list).includes('Réel'));
});

test('paging and string table',()=>{
  const n=G.CONFIG.page,p=G.pageOf(Array.from({length:14},(_,i)=>i),1);assert.deepEqual(p.items,Array.from({length:n},(_,i)=>n+i));assert.equal(p.pages,Math.ceil(14/n));
  assert.equal(G.pageOf([],5).page,0);assert.equal(G.pageOf([1,2],9).items.length,2);
  // Every refusal and label used by the pure rules is a non-empty string of the T table.
  const walk=o=>{for(const v of Object.values(o)){if(typeof v==='string')assert(v.length>0);else if(Array.isArray(v))v.forEach(x=>assert(typeof x==='string'&&x));
    else if(typeof v==='object')walk(v);else assert.equal(typeof v,'function');}};
  walk(G.T);assert.match(G.T.fiction,/Fiction/);
});

test('place illustrations of the dealership and the tram stops',()=>{
  const G=require('../../src/v79/garage-runtime.js');
  assert.deepEqual({...G.PLACE_ART},{garage:'lieu-garage-azur',tram:'lieu-arret-tram-phoceen'});
});
