'use strict';
const assert=require('node:assert'),{test}=require('node:test');
const S=require('../../src/v79/shop-runtime.js'),M=require('../../src/v79/marseille-commerce.js'),X=require('../../src/v79/spaces-runtime.js');
const kinds=Object.keys(S.SHOP),free=(sc,x,z,r=.3)=>!sc.solids.some(s=>Math.abs(x-s.x)<s.w/2+r&&Math.abs(z-s.z)<s.d/2+r);
test('every trade family has a room, goods and words in both languages',()=>{
  assert.deepEqual(kinds.sort(),Object.keys(M.F).sort());
  for(const k of kinds){const s=S.SHOP[k];for(const t of [s.role,s.shelf,...s.talk,M.F[k].say,...M.F[k].items.map(i=>i.name)])assert.ok(X.EN[t],t);assert.ok(s.talk.length>=2);}
});
test('rooms are stable, walkable and staffed',()=>{
  for(const k of kinds)for(let i=0;i<12;i++){const id='osm/node/'+(i*7919+11),sc=S.build(id,k);assert.equal(JSON.stringify(sc.solids),JSON.stringify(S.build(id,k).solids));
    assert.equal(sc.people.length,1);assert.ok(free(sc,sc.spawn.x,sc.spawn.z),'spawn '+k);assert.ok(sc.room.triangles<120000);
    // tous les points d'usage se rejoignent à pied depuis l'entrée
    const st=.25,key=(a,b)=>a+','+b,seen=new Set([key(0,Math.round(sc.spawn.z/st))]),q=[[0,Math.round(sc.spawn.z/st)]];while(q.length){const [a,b]=q.pop();for(const [c,d] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=key(a+c,b+d),x=(a+c)*st,z=(b+d)*st;if(seen.has(n)||Math.abs(x)>sc.w/2-.8||Math.abs(z)>sc.h/2-.8||!free(sc,x,z))continue;seen.add(n);q.push([a+c,b+d]);}}
    for(const p of sc.points){let ok=false;for(const s of seen){const [a,b]=s.split(',').map(Number);if(Math.hypot(a*st-p.x,b*st-p.z)<1.2){ok=true;break;}}assert.ok(ok,k+' '+id+' '+p.key);}
    assert.ok(['exit','counter','shelf'].every(n=>sc.points.some(p=>p.key===n)));}
});
test('customers follow the hours of the trade and complete their visit',()=>{
  const mean=(k,h)=>{let n=0;for(let i=0;i<60;i++){const c=S.crowd(k,h,'a'+i);assert.ok(c>=0&&c<=5);n+=c;}return n/60;};
  assert.ok(mean('comptoir',21)>mean('comptoir',9)+1);assert.ok(mean('pain',8)>mean('pain',15));
  const sc=S.build('osm/node/5','cafe'),p=S.client('osm/node/5',0,sc.spots[0],sc),steps=new Set();for(let i=0;i<6000;i++){S.advance(p,.05,sc,()=>false);steps.add(p.step);assert.ok(Math.abs(p.x)<sc.w/2&&Math.abs(p.z)<sc.h/2);}
  assert.deepEqual([...steps].sort(),['out','pay','stay','toDoor','toPay','toSpot'].sort());
});
test('the saved visit is checked',()=>{
  const ok={v:1,now:{poi:'osm/node/1',k:'bakery',cell:'V52-MC-33',hours:null}};assert.deepEqual(S.normalize(ok),ok);
  for(const bad of [null,{},{v:1,now:{poi:'a',k:'inconnu',cell:'V52-MC-33'}},{v:1,now:{poi:'a',k:'bakery',cell:'ailleurs'}}])assert.equal(S.normalize(bad).now,null);
});
