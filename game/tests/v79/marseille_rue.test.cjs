'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const R=require('../../src/v79/marseille-rue.js'),TILES=path.join(__dirname,'../../art/marseille/autour');
const cell=id=>JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(TILES,id+'.json.gz')))).vector,plan=r=>R.plan(r.featureCollection.features,r.boundsL93),fronts=p=>[...p.by].flatMap(([id,l])=>l.map(f=>({...f,id})));
const recorder=()=>{const q=[];return {q,quad(...a){q.push(a);},box(...a){q.push(a);},cyl(...a){q.push(a);}};};
const square=(id,x,y,w,h,p={})=>({id,properties:{canonical_id:id,'soma:layer':'buildings',building:'yes','soma:mesh53':[{ringsL93:[[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]]]}],...p}});
const road=(a,b,highway='residential')=>({id:'r'+a,properties:{'soma:layer':'roads',highway,'soma:metricGeometry':{type:'LineString',coordinates:[a,b]}}});
const poi=(id,x,y,p)=>({id,properties:{canonical_id:id,'soma:layer':'pois','soma:metricGeometry':{type:'Point',coordinates:[x,y]},...p}});
const B=[0,0,250,250];

test('le commerce prend le mur côté rue, jamais le mur mitoyen',()=>{
  const f=[square('a',50,50,10,12),square('b',60,50,10,12),road([0,45],[250,45]),poi('p',58.5,56,{shop:'bakery'})],l=fronts(R.plan(f,B)).filter(q=>q.poi);
  assert.equal(l.length,1);assert.equal(l[0].id,'a');assert.deepEqual(l[0].o.map(Math.round),[0,-1]);assert.ok(l[0].u-l[0].w/2>0&&l[0].u+l[0].w/2<10);
});
test('un commerce à l’étage ou dans un bâtiment suspendu n’a pas de vitrine',()=>{
  const base=[road([0,45],[250,45])];
  assert.equal(R.plan([...base,square('a',50,50,10,12),poi('p',55,55,{shop:'books',level:'1'})],B).stats.shops,0);
  assert.equal(R.plan([...base,square('a',50,50,10,12,{min_height:'6'}),poi('p',55,55,{shop:'books'})],B).stats.placed,0);
  assert.equal(R.plan([...base,square('a',50,50,10,12),poi('p',55,55,{shop:'books',level:'0;1'})],B).stats.placed,1);
});
test('les façades d’un même mur ne se chevauchent pas et le résultat est stable',()=>{
  for(const id of ['V52-MC-E07-N02','V52-MC-E08-N05','V52-MC-E03-S07']){const r=cell(id),p=plan(r),seen=new Map();assert.deepEqual([...p.by],[...plan(r).by]);assert.ok(p.stats.placed/p.stats.shops>.9,id);
    for(const f of fronts(p)){assert.ok(f.w>=1.2&&f.u-f.w/2>=0,'dans le mur');const k=f.id+f.a+f.t,l=seen.get(k)||[];for(const q of l)assert.ok(Math.abs(q.u-f.u)>=(q.w+f.w)/2-1e-6);l.push(f);seen.set(k,l);}}
});
test('les enseignes disent le métier, jamais le nom réel, avec des lettres dessinables',()=>{
  for(const [word] of Object.values(R.TRADES)){const s=R.strokes(word);assert.ok(!word||s.out.length>=word.replace(/ /g,'').length,word);for(const v of s.out)assert.ok(v.every(Number.isFinite),word);}
  assert.equal(R.trade({shop:'yes',name:'Nom réel'}),'boutique');assert.equal(R.trade({amenity:'bench'}),null);assert.equal(R.trade({shop:'inconnu'}),'boutique');
  assert.ok(!/\bp\.name\b|\bbrand\b/.test(fs.readFileSync(path.join(__dirname,'../../src/v79/marseille-rue.js'),'utf8')));
});
test('la vitrine suit la pente et renonce quand elle ne tient pas',()=>{
  const p=R.plan([square('a',50,50,10,12),road([0,45],[250,45]),poi('p',55,56,{amenity:'cafe',outdoor_seating:'yes'})],B),f=fronts(p).find(q=>q.poi),local=q=>[q[0]-125,125-q[1]];
  const g=recorder(),d=R.draw(g,f,local,10,x=>10.2+.05*(x+70),9);assert.ok(d&&d.y>.2&&d.foot<d.y);assert.ok(g.q.length>40);assert.ok(g.q.flat(3).every(v=>Number.isFinite(v)));
  assert.equal(R.draw(recorder(),f,local,10,()=>10,2.9),null,'mur trop bas');assert.equal(R.draw(recorder(),f,local,10,x=>10+x,20),null,'pente trop forte');assert.equal(R.draw(recorder(),f,local,10,()=>null,20),null,'sans relief');
  // rien ne rentre dans le mur : le dehors est au sud, donc z local croissant
  for(const a of g.q)if(Array.isArray(a[0]))for(const v of a.slice(0,4))assert.ok(v[2]>=75-1e-6);
});
test('mobilier : seuls les objets relevés sont posés',()=>{
  for(const k of ['bench','waste_basket','bicycle_parking','fountain','post_box','drinking_water']){const g=recorder();assert.equal(R.furnish(g,1,2,{amenity:k},'n'),k);assert.ok(g.q.flat().every(v=>typeof v!=='number'||Number.isFinite(v)));}
  assert.equal(R.furnish(recorder(),0,0,{amenity:'restaurant'}),null);assert.equal(R.furnish(recorder(),0,0,{tourism:'artwork',artwork_type:'mural'}),null);
});
test('toutes les faces regardent dehors, sur les murs des quatre orientations et des deux sens de tracé',()=>{
  for(const turn of [0,1])for(const [a,b] of [[[0,45],[250,45]],[[45,0],[45,250]],[[0,66],[250,66]],[[65,0],[65,250]]]){
    const s=square('a',50,50,12,12);if(turn)s.properties['soma:mesh53'][0].ringsL93[0].reverse();const p=R.plan([s,road(a,b),poi('p',56,56,{amenity:'pharmacy'}),poi('q',56,56,{shop:'bakery'})],B),l=fronts(p);assert.ok(l.length>1);
    for(const f of l){const g=recorder();assert.ok(R.draw(g,f,q=>[q[0]-125,125-q[1]],0,()=>0,12));for(const [p0,p1,p2,,n] of g.q){if(!Array.isArray(p0))continue;const u=p1.map((v,i)=>v-p0[i]),v=p2.map((q,i)=>q-p0[i]),c=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];assert.ok(c[0]*n[0]+c[1]*n[1]+c[2]*n[2]>0,f.k+' '+n);}}}
});
test('l’enseigne se lit de gauche à droite pour qui regarde la vitrine',()=>{
  // « L » : la barre basse part du pied vers la droite du passant, sur un mur nord puis un mur sud.
  for(const [a,b] of [[[0,45],[250,45]],[[0,66],[250,66]]]){const p=R.plan([square('a',50,50,12,12),road(a,b),poi('p',56,56,{shop:'laundry'})],B),f=fronts(p).find(q=>q.poi),g=recorder();R.draw(g,f,q=>[q[0]-125,125-q[1]],0,()=>0,12);
    const o=[f.o[0],-f.o[1]],right=q=>q[0]*o[1]-q[2]*o[0],z=g.q.filter(q=>Array.isArray(q[0])&&q[5]&&q[5][0]===.93&&q[5][1]===.94),mid=q=>q.slice(0,4).reduce((s,v)=>s+right(v)/4,0),wide=q=>Math.max(...q.slice(0,4).map(right))-Math.min(...q.slice(0,4).map(right));
    assert.ok(z.length>10);const first=z.reduce((m,q)=>mid(q)<mid(m)?q:m);assert.ok(wide(first)<.08,'premier trait vertical : le L');assert.ok(z.filter(q=>wide(q)>.12)[0]&&mid(z[1])>mid(z[0]));}
});
