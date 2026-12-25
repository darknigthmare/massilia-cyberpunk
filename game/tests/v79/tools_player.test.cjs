'use strict';
// Lot 21 : voix locale facultative, banc de mesure, tenue en main du rendu de secours — règles pures.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),SRC=path.join(__dirname,'../../src/v79/');
const V=require(SRC+'voice-runtime.js'),B=require(SRC+'bench-runtime.js'),K=require(SRC+'combat-runtime.js');
test('voice: off by default, local voices only, one stable voice per person',()=>{
  assert.equal(V.normalize({v:1,on:1}).on,false);const l=[{name:'b',lang:'fr-FR',localService:true},{name:'cloud',lang:'fr-FR',localService:false},{name:'a',lang:'fr_CA',localService:true},{name:'e',lang:'en-US',localService:true}];
  const f=V.pick(l,'fr');assert.deepEqual(f.map(v=>v.name),['a','b']);assert.deepEqual(V.cast('Mireille',f),V.cast('Mireille',[...f]));assert.equal(V.cast('x',[]),null);
  for(const n of ['Mireille Sabran','Q','Sœur Thaïs']){const c=V.cast(n,f);assert(c.pitch>=.8&&c.pitch<=1.2&&c.rate>=.9&&c.rate<=1.1);}});
test('voice: framing notes and symbols are not read aloud',()=>{const s=V.spoken(['Lieu fictif de Marseille 2197, posé sur un bâtiment réel.','« Bonjour » · suivez-moi','125 / 300','x'.repeat(900)]);assert.equal(s.length,2);assert.equal(s[0],'Bonjour, suivez-moi');assert.equal(s[1].length,420);});
test('measure: averages weigh time, hitches stay visible',()=>{const t=[...Array(100).fill(10),...Array(2).fill(500)],s=B.summary(t);assert.equal(s.fps,51);assert.equal(s.p50,10);assert.equal(s.worst,500);assert.equal(s.slow,50);assert.equal(B.summary([16,16]),null);});
test('measure: the best looking setting that keeps up is advised',()=>{const r=(q,p95)=>({quality:q,sum:{p95}});assert.equal(B.advise([r('basse',9),r('moyenne',15),r('haute',28)]),'moyenne');assert.equal(B.advise([r('basse',25),r('moyenne',32),{quality:'haute',why:'x'}]),'moyenne');assert.equal(B.advise([r('basse',80)]),null);});
test('fallback weapon: right hand, within the body radius, small on screen',()=>{const cam={x:5,y:1.7,z:-3,yaw:.7,pitch:-.2},cp=Math.cos(cam.pitch),f=[Math.sin(cam.yaw)*cp,Math.sin(cam.pitch),Math.cos(cam.yaw)*cp],right=[-Math.cos(cam.yaw),0,Math.sin(cam.yaw)],l=[Math.cos(cam.yaw),0,-Math.sin(cam.yaw)],u=[-Math.sin(cam.yaw)*Math.sin(cam.pitch),cp,-Math.cos(cam.yaw)*Math.sin(cam.pitch)],out=[];
  const g=K.held({obox:(c,r,v,w,x,y,z)=>out.push({c,x,y,z})},cam,.42,.42),base=[0,1,2].map(i=>[cam.x,cam.y,cam.z][i]+f[i]*.19+l[i]*.12-u[i]*.11);g.obox(base,l,u,f,.19,.13,.2,[1,1,1]);
  const d=out[0].c.map((v,i)=>v-[cam.x,cam.y,cam.z][i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);assert(Math.abs(dot(d,right)-.13)<1e-9);assert(Math.abs(dot(d,f)-.30)<1e-9);assert(dot(d,f)+out[0].z/2<.38);assert(out[0].x<.05);});
