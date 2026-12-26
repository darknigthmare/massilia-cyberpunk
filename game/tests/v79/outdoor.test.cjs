'use strict';
// Lot 20 : corps dehors, rue, écran discret, visages des clients — règles pures.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),SRC=path.join(__dirname,'../../src/v79/');
const O=require(SRC+'outdoor-runtime.js'),R=require(SRC+'street-runtime.js'),H=require(SRC+'hud-runtime.js'),W=require(SRC+'work-data.js'),M=require(SRC+'move-runtime.js');
const sq=(x,z,s)=>[[x,z],[x+s,z],[x+s,z+s],[x,z+s]];
test('a ladder needs a free foot, a known height between 5 and 22 m and a roof to stand on',()=>{
  const free=()=>true,flat=()=>0,f=(top,ring=sq(0,0,12))=>[{id:'b',ring,top}];
  const [l]=O.ladders(f(12),free,flat);assert(l);assert(!O.inside([l.x,l.z],sq(0,0,12)));assert(O.onRoof(l.roof.x,l.roof.z,l.ring));
  assert.equal(O.ladders(f(3),free,flat).length,0);assert.equal(O.ladders(f(40),free,flat).length,0);assert.equal(O.ladders(f(12,sq(0,0,4)),free,flat).length,0);
  assert.equal(O.ladders(f(12),()=>false,flat).length,0);assert.equal(O.ladders(f(12),free,()=>null).length,0,'NoData is never a foothold');
  assert(!O.onRoof(.2,6,l.ring),'the edge itself is refused');});
test('regatta course: gates on the water, one finish, time that can be met',()=>{
  const pts=[];for(let x=-100;x<=100;x+=6)for(let z=-40;z<=40;z+=6)pts.push({x,z});const c=O.course(pts);assert(c.gates.length>=4);assert(c.gates.every(g=>pts.some(p=>p.x===g.x&&p.z===g.z)));
  assert(c.meters*O.RACE.laps/O.limitOf(c)<O.RACE.max*.75);assert.equal(O.course(pts.slice(0,10)),null);const [a,b]=c.gates;assert(O.clear(c,[]));assert(!O.clear(c,[{x:(a.x+b.x)/2,z:(a.z+b.z)/2}]),'a moored boat on the line is refused');
  const s={x:0,z:0,h:0,v:0};for(let i=0;i<600;i++)O.skiffStep(s,{go:true},1/60,()=>true);assert(s.v>9&&s.v<=O.RACE.max);const z=s.z;O.skiffStep(s,{go:true},1/60,()=>false);assert.equal(s.z,z);assert(s.v<0,'a quay bounces the hull');const q={x:0,z:-20,h:0,v:8};for(let i=0;i<600;i++){O.skiffStep(q,{go:true},1/60,()=>true);O.fend(q,{x:0,z:0},4,1/60,()=>true);assert(Math.hypot(q.x,q.z)>3.99);}assert(q.z>20,'head-on, the skiff slides past a hull');});
test('saved regatta record is bounded; postures are never saved',()=>{assert.deepEqual(O.normalize({v:1,best:-4,day:'x'}),{v:1,best:null,day:0});assert.deepEqual(O.normalize({v:1,best:71.4,day:3}),{v:1,best:71,day:3});
  for(const f of ['outdoor','street','hud'])assert(!/localStorage|sessionStorage|indexedDB/.test(fs.readFileSync(SRC+f+'-runtime.js','utf8')));});
test('borrowed papers change the visible sleeve and win over the outfit',()=>{const a=O.sleeve(null,null),b=O.sleeve('technicien','EQ014'),c=O.sleeve(null,'EQ014');assert.notDeepEqual(a.main,b.main);assert.equal(b.id,'technicien');assert.equal(c.id,'EQ014');assert.equal(new Set(Object.values(O.PAPER).map(p=>p.main.join())).size,4);});
test('lights: never two greens, everyone stops while people walk',()=>{let walk=0;for(let t=0;t<R.CYCLE;t+=.1){const p=R.phase(t);assert(!(p.axis[0]!=='red'&&p.axis[1]!=='red'));if(p.walk){walk++;assert.deepEqual(p.axis,['red','red']);assert(!R.phase(t-1).axis.includes('green'));}}assert(walk>55);});
const cross=[{x:-20,z:0,angle:0,length:40,width:8},{x:20,z:0,angle:0,length:40,width:8},{x:0,z:20,angle:Math.PI/2,length:40,width:6},{x:0,z:-20,angle:Math.PI/2,length:40,width:6}];
test('junctions come from real road ends; cars stop at the line on red only',()=>{
  const [j]=R.junctions(cross);assert.equal(j.arms.length,4);assert.equal(R.junctions(cross.slice(0,2)).length,0,'a simple continuation is no junction');
  const axis=a=>j.arms.find(q=>q.axis===a),v=(a,d,s=5)=>({x:a.ux*(a.stop+d+2),z:a.uz*(a.stop+d+2),heading:Math.atan2(-a.ux,-a.uz),speed:s,half:2});
  assert.equal(R.stopAhead([j],3,v(axis(0),8)),Infinity);const d=R.stopAhead([j],3,v(axis(1),8));assert(Math.abs(d-8)<.01);assert(R.stopAhead([j],28,v(axis(0),8))<9);
  const w=v(axis(1),8);w.heading+=Math.PI;assert.equal(R.stopAhead([j],3,w),Infinity,'leaving the junction is free');assert.equal(R.stopAhead([j],10.5,v(axis(0),1,8)),Infinity,'too late to brake on amber');
  const L=R.lane(j,axis(0));assert(Math.hypot(L.from.x-L.to.x,L.from.z-L.to.z)>=axis(0).w);});
test('discreet display: news is shown, then rests; alerts and data credits never hide',()=>{
  const m={},o=(text,now,x={})=>H.visible(m,{mode:'mots',text,now,...x});assert(o('Rue A · 125 m',0));assert(!o('Rue A · 90 m',10000),'digits alone are no news');assert(o('Rue B · 90 m',11000));assert(!o('Rue B · 80 m',18000));assert(o('Rue B',18000,{peek:true}));
  for(const k of ['notice','policeHud','bossHud','v54-attribution','trackedObjective'])assert.equal(H.RULE[k],'toujours');assert.equal(H.normalize({v:1,full:1}).full,false);});
test('client faces: existing drawings, one client each',()=>{const v=Object.values(W.FACE);assert.equal(new Set(v).size,v.length);const ids=new Set(W.CONTRACTS.map(c=>c.id));for(const [k,f] of Object.entries(W.FACE)){assert(ids.has(k));assert(fs.existsSync(path.join(__dirname,'../../art/illustrations',f+'.webp')),f);}
  const P=JSON.parse(fs.readFileSync(path.join(__dirname,'../../art/prompts.json'),'utf8')).items;for(const c of W.CONTRACTS){const p=P.find(i=>i.id==='client-'+c.id.toLowerCase());assert.equal(p?.npc,c.who);}});
test('another body gesture can take the jump key first',()=>assert(Array.isArray(M.before)));
test('arrivée en mer : reportée sur le sol sec le plus proche, avec de la marge',()=>{
  const O=require('../../src/v79/outdoor-runtime.js'),quai=(x,z)=>x>30&&Math.abs(z)<40,p=O.dryNear({x:0,z:0},quai);
  assert(p&&quai(p.x-1.5,p.z)&&Math.hypot(p.x,p.z)<35,JSON.stringify(p));assert.equal(O.dryNear({x:0,z:0},()=>false),null);
});
