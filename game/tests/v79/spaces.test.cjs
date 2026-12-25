// Lieux ajoutés (spaces/deep/mega/home) : chaque décor construit, chaque point atteignable, chaque énigme soluble, chaque texte traduit.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),SRC=path.join(__dirname,'../../src/v79/');
const I=require(SRC+'i18n-runtime.js'),X=require(SRC+'spaces-runtime.js'),C=require(SRC+'deep-core.js'),R=require(SRC+'deep-rooms.js'),D=require(SRC+'deep-runtime.js'),G=require(SRC+'mega-runtime.js'),H=require(SRC+'home-runtime.js'),B=require(SRC+'base-runtime.js'),PC=require(SRC+'play-core.js'),PL=require(SRC+'play-runtime.js'),W=require(SRC+'work-data.js'),WR=require(SRC+'work-runtime.js'),CV=require(SRC+'civic-runtime.js'),SC=require(SRC+'score-runtime.js'),MV=require(SRC+'move-runtime.js');
/* Les 168 cellules de la campagne physique : noyau 11–55 et couronne W06–E06 × S06–N06 (W06-N04, en mer, absente). */
const CELLS=(()=>{const o=new Set();for(let a=1;a<6;a++)for(let b=1;b<6;b++)o.add(`V52-MC-${a}${b}`);const col=['W06','W05','W04','W03','W02','W01','E00','E01','E02','E03','E04','E05','E06'],row=['N06','N05','N04','N03','N02','N01','S00','S01','S02','S03','S04','S05','S06'];
  for(const r of row)for(const c of col)if(!(['N02','N01','S00','S01','S02'].includes(r)&&['W02','W01','E00','E01','E02'].includes(c))&&c+r!=='W06N04')o.add(`V52-MC-${c}-${r}`);assert.equal(o.size,168);return o;})();
/* Corps de 0,38 m sur une grille de 0,25 m, depuis l'arrivée ; un point sert à moins de deux mètres. */
function reach(sc){const st=.25,B=.38,N=Math.round(sc.w/st),M=Math.round(sc.h/st),b=new Uint8Array(N*M),X=i=>-sc.w/2+(i+.5)*st,Z=j=>-sc.h/2+(j+.5)*st;for(let j=0;j<M;j++)for(let i=0;i<N;i++){const x=X(i),z=Z(j);if(Math.abs(x)>sc.w/2-.9||Math.abs(z)>sc.h/2-.9||sc.solids.some(s=>Math.abs(x-s.x)<s.w/2+B&&Math.abs(z-s.z)<s.d/2+B))b[j*N+i]=1;}
  const q=[Math.floor((sc.spawn.x+sc.w/2)/st)+N*Math.floor((sc.spawn.z+sc.h/2)/st)];if(b[q[0]])return ['spawn'];b[q[0]]=2;for(let k=0;k<q.length;k++)for(const d of [1,-1,N,-N])if(b[q[k]+d]===0){b[q[k]+d]=2;q.push(q[k]+d);}
  return [...sc.points,...sc.people].filter(p=>{for(let j=0;j<M;j++)for(let i=0;i<N;i++)if(b[j*N+i]===2&&Math.hypot(X(i)-p.x,Z(j)-p.z)<2)return false;return true;}).map(p=>p.key);}

test('138 lieux : décor construit, tailles annoncées, points atteignables, sortie présente, moteur dans ses limites',()=>{
  assert.equal(X.SPACES.size,138);for(const d of X.SPACES.values()){const sc=X.scene(d.id,true),e=sc.room;assert.equal(sc.w,d.w,d.id);assert.equal(sc.h,d.h,d.id);assert.deepEqual(reach(sc),[],d.id);
    assert.ok(sc.points.some(p=>p.key==='exit')||sc.points.some(p=>p.key==='stairs'),d.id+' sans issue');assert.ok(e.lights.length>4&&e.lights.length<72,d.id+' lampes '+e.lights.length);assert.ok(e.triangles<110000,d.id);
    assert.ok(e.mesh.v?.every?.(Number.isFinite)??true);for(const a of e.art)assert.ok(a.startsWith('texte:')||fs.existsSync(path.join(SRC,'../../art/illustrations',a+'.webp')),d.id+' image '+a);assert.equal(new Set(sc.points.map(p=>p.key)).size,sc.points.length,d.id);}
});
test('portes : une par lieu d’entrée, dans une cellule réelle de la campagne',()=>{assert.equal(X.DOORS.filter(d=>!d.post).length,12+16+6+1+7);assert.equal(X.DOORS.filter(d=>d.post).length,3);for(const d of X.DOORS){assert.ok(CELLS.has(d.cell),d.key+' '+d.cell);assert.ok(d.post?typeof d.use==='function':X.SPACES.has(d.space));}assert.equal(new Set(X.DOORS.map(d=>d.key)).size,X.DOORS.length);});
test('retour exact : l’état ne garde qu’un point sain',()=>{assert.deepEqual(X.normalize({v:1,inside:{id:'deep-N01',cell:'V52-MC-14',x:3,z:4,yaw:1}}).inside,{id:'deep-N01',cell:'V52-MC-14',x:3,z:4,yaw:1});for(const bad of [null,{v:2},{v:1,inside:{id:1,cell:'V52-MC-14',x:0,z:0}},{v:1,inside:{id:'a',cell:'<x>',x:0,z:0}},{v:1,inside:{id:'a',cell:'V52-MC-14',x:NaN,z:0}}])assert.equal(X.normalize(bad).inside,null);});

/* Joue un espace comme quelqu'un qui a compris l'énigme. */
function solve(s){let n=0;while(!s.done&&n++<60){const k=C.nextNode(s),q=s.q;if(s.id==='N09'){for(let j=0;j<80&&!q.done[k.key];j++){s.stability=100;s.trace=0;C.step(s,.1,k);}continue;}
    const o=s.id==='N03'?'h'+q.sol[+k.key[1]]:s.id==='N07'?'a'+q.order[+k.key[1]]:s.id==='N08'?null:C.view(s,k.key).options[0].id;let r;if(o)r=C.choose(s,k.key,o);else{r=C.choose(s,k.key,'y1');if(r.wrong)r=C.choose(s,k.key,'y0');}if(o)assert.ok(!r.wrong,s.id+' '+JSON.stringify(r));}return s.done;}
test('douze espaces, vingt programmes, huit contre-IA, six disciplines ; toute énigme tirée est soluble',()=>{
  assert.deepEqual([C.SPACES.length,C.PROGRAMS.length,Object.keys(C.AIS).length,C.DISCIPLINES.length],[12,20,8,6]);for(const k of Object.keys(C.CATS))assert.equal(C.PROGRAMS.filter(p=>p.cat===k).length,4,k);
  for(const sp of C.SPACES)if(sp.id!=='N10')for(let i=0;i<120;i++){const s=C.open(sp.id,{seed:'t'+i});s.ais=[];assert.ok(solve(s),sp.id+' '+i);}
  for(let i=0;i<400;i++){const q=C.open('N01',{seed:i}).q;assert.equal(q.boxes.filter(b=>b[0]!==q.not&&b[1]===q.t[1]&&b[2]===q.t[2]).length,1);const f=C.open('N02',{seed:i}).q;assert.equal(new Set(f.faces.map(String)).size,6);const v=C.open('N04',{seed:i}).q,sh=v.voices.map(a=>a.map(n=>n-a[4]).join());assert.equal(sh.filter(x=>x===sh[v.target]).length,1);}
  const all=new Set([...C.START,...C.SPACES.flatMap(s=>s.learn)]);assert.equal(all.size,20,'chaque programme s’apprend quelque part');for(const a of Object.keys(C.AIS))assert.ok(C.SPACES.some(s=>s.ais.includes(a)),a);
});
test('indices : Prisme écarte une fausse piste, jamais la bonne',()=>{for(const id of ['N01','N02','N03','N04','N07','N08','N11'])for(let i=0;i<60;i++){const s=C.open(id,{seed:i});s.ais=[];s.q.nodes=s.q.nodes.filter(n=>!n.lure);for(let j=0;j<8;j++)C.PUZZLE[id].rule(s.q);if(s.q.out&&'target' in s.q)assert.ok(!s.q.out.includes(s.q.target));assert.ok(s.done||solve(s)||Object.keys(s.q.said||{}).length===5,id);}});
test('programmes : coût, récupération, refus d’une conscience, absence de mort',()=>{
  const s=C.open('N07',{seed:1});assert.equal(C.cast(s,'marionnette',{x:s.ais[0].x,z:s.ais[0].z}).reason,C.NO.mind,'un gardien n’est pas un appareil');assert.equal(s.charge,100,'refusé, rien payé');
  assert.ok(C.cast(s,'voile',{x:0,z:0}).ok);assert.equal(s.charge,85);assert.equal(C.cast(s,'voile',{x:0,z:0}).reason,C.NO.cd);s.charge=3;assert.equal(C.cast(s,'suture',{x:0,z:0}).reason,C.NO.cost);
  const m=C.open('N06',{seed:1});const e=m.ais.find(a=>a.type==='essaim');assert.ok(C.cast(m,'marionnette',{x:e.x,z:e.z+3}).ok);for(const p of C.PROGRAMS)assert.ok(p.cost>0&&p.cd>0&&p.text&&p.back,p.id);
});
test('trace : rupture annoncée quatre secondes, évitable au point de retour ; repos sans danger',()=>{
  const s=C.open('N05',{seed:2});s.trace=100;let ev=C.step(s,.1,{x:0,z:0});assert.ok(ev.some(e=>e.k==='warn'));let t=0;while(!ev.some(e=>e.k==='rupture')&&t<10){s.trace=100;ev=C.step(s,.1,{x:0,z:0});t+=.1;}assert.ok(t>3.5&&t<4.6,t);
  const q=C.open('N05',{seed:2});q.trace=96;for(let i=0;i<300;i++)assert.ok(!C.step(q,.1,q.home).some(e=>e.k==='rupture'));assert.ok(q.trace<20);
  const d=C.open('N05',{seed:2,disc:'separation'});d.trace=100;assert.ok(C.step(d,.1,{x:0,z:0}).some(e=>e.k==='held'));assert.equal(d.trace,60);
  const r=C.open('N10',{seed:2});for(let i=0;i<100;i++)C.step(r,.1,{x:0,z:0});assert.equal(r.trace,0);
});
test('contre-IA : voient, préviennent, touchent, puis repartent ; un mur coupe la vue',()=>{
  const s=C.open('N01',{seed:4}),a=s.ais.find(q=>q.type==='sentinelle'),p={x:a.x+Math.sin(a.yaw)*3,z:a.z+Math.cos(a.yaw)*3};let k=new Set();for(let i=0;i<80;i++)for(const e of C.step(s,.1,p))k.add(e.k);assert.ok(k.has('check')&&k.has('spotted')&&k.has('contact'),[...k].join());assert.ok(s.trace>10);
  const w=C.open('N01',{seed:4}),b=w.ais.find(q=>q.type==='sentinelle'),q={x:b.x+Math.sin(b.yaw)*3,z:b.z+Math.cos(b.yaw)*3};for(let i=0;i<60;i++)assert.equal(C.step(w,.1,q,()=>false).length,0);
});
test('dossier de plongée : une découverte payée une fois, extrait gardé, N12 ferme après les dix autres',()=>{
  let rec=C.fresh();const s=C.open('N04',{seed:1});s.ais=[];solve(s);let w=C.win(rec,s);assert.equal(w.credits,C.REWARD.credits);assert.deepEqual(w.learned,['accord','silence']);assert.equal(w.discipline.id,'ecoute');w=C.win(w.rec,s);assert.equal(w.credits,C.REWARD.again);assert.equal(w.learned.length,0);assert.equal(w.rec.solved.N04,2);
  assert.ok(!C.ready(rec,'N12'));for(const id of C.SOLVE)rec.solved[id]=1;assert.ok(C.ready(rec,'N12'));const f=C.open('N12',{seed:1});C.choose(f,'b2','ok');w=C.win(rec,f);assert.equal(w.rec.fate,'silence');f.fate='pacte';assert.equal(C.win(w.rec,f).rec.fate,'silence','une décision ne se rejoue pas');
  const n=C.open('N08',{seed:3});assert.equal(C.keep(n),null);n.extract=true;n.q.said.b0=1;const again=C.open('N08',{seed:3,saved:C.keep(n)});assert.equal(again.q.said.b0,1);
  for(const bad of [null,5,{v:9},{v:1,programs:'x',set:[1,2],disc:'x',solved:{N99:3,N01:-2}}]){const o=C.normalize(bad);assert.ok(o.set.length<=6&&o.set.every(p=>C.PROG[p]));assert.equal(Object.keys(o.solved).length,0);assert.equal(o.disc,null);}
  assert.ok(!C.canUse({known:['communion'],solved:{}},'communion'),'la communion demande un consentement');
});
test('mégastructures : seize, cent dix secteurs, trois pièces atteignables, deux fins',()=>{
  assert.equal(G.MEGA.length,16);assert.equal(G.MEGA.reduce((a,m)=>a+m.sectors.length,0),110);for(const m of G.MEGA){assert.equal(m.need.length,3,m.id);assert.equal(m.ends.length,2);assert.ok(m.at<m.sectors.length);const r=G.normalize(null);assert.ok(!G.locked(m,G.passAt(m),r)&&m.sectors[G.passAt(m)].who,m.id+' laissez-passer hors d’atteinte');
    r.pass[m.id]=1;for(const n of m.need)assert.ok(!G.locked(m,n.i,r));for(const s of m.sectors)assert.ok(s.line&&X.EN[s.line]&&X.EN[s.name],m.id+s.i);}
  let down=0;for(let d=1;d<200;d++)for(const m of G.MEGA)if(G.liftDown(m,d))down++;assert.ok(down>200&&down<700,'pannes d’ascenseur '+down);
  const o=G.normalize({v:1,done:{M01:[4,4,99,-1,'a']},end:{M01:1,M02:7},pass:{M01:true}});assert.deepEqual([o.done.M01,o.end,o.pass],[[4],{M01:1},{M01:1}]);
});
test('tâches : une seule réponse juste, aucun doublon',()=>{for(let i=0;i<1500;i++)for(const f of ['repair','consult']){const p=G[f]('s'+i);assert.equal(p.options.filter(o=>o.ok).length,1);assert.equal(new Set(p.options.map(o=>o.label)).size,p.options.length);}});
test('logements : loyers bornés, expulsion sans perte, achat définitif',()=>{
  assert.equal(H.HOMES.length,6);let q=H.settle({v:1,own:{capsule:'rent',loft:'own'},day:3},100,5);assert.equal(q.paid,24);assert.deepEqual(q.evicted,[]);q=H.settle({v:1,own:{capsule:'rent',loft:'own'},day:3},10,40);assert.deepEqual([q.paid,q.evicted,q.rec.own],[0,['capsule'],{loft:'own'}]);q=H.settle({v:1,own:{capsule:'rent'},day:3},1000,40);assert.equal(q.paid,36,'trois jours au plus');
  for(const h of H.HOMES){const p=X.scene('home-'+h.id,true).points;for(const t of ['v28Bed','v28Stash'])assert.ok(p.some(q=>q.native===t),h.id+t);assert.equal(X.SPACES.get('home-'+h.id).type,'v28-hideout');}
});
test('anglais : toute phrase affichée a sa traduction, règles comprises',()=>{
  I.register('en',X.EN,X.rules());const E=s=>I.translate(s,'en');assert.equal(E('Entrer — Crypte If'),'Enter — If Crypt');assert.equal(E('Pièce réunie : la clause d’origine (2/3).'),'Exhibit gathered: the original clause (2/3).');assert.equal(E('Fouiller l’étagère'),'Search the shelf');
  const seen=[];for(const d of X.SPACES.values()){seen.push(d.name,d.subtitle);const s=X.scene(d.id);for(const p of s.points)seen.push(p.label);for(const p of s.people)if(!/^extra/.test(p.key))seen.push(p.role);}for(const s of C.SPACES){seen.push(s.text,s.goal,s.body);const q=C.open(s.id,{seed:8});for(const n of q.q.nodes){const v=C.view(q,n.key);seen.push(...v.lines,...v.options.map(o=>o.label));}}for(const p of C.PROGRAMS)seen.push(p.name,p.text,p.back);for(let i=0;i<40;i++)for(const f of ['repair','consult'])seen.push(...G[f]('e'+i).lines);
  const same=new Set(['Studio','studio','Sésame','Silence','Suture','Bastion','agent','service','stock','hall','consultation','salon','direction','maintenance','archives','triage','Extrait']),miss=[...new Set(seen.filter(Boolean))].filter(s=>/[a-zà-ÿ]{4}/i.test(s)&&E(s)===s&&!(s in X.EN)&&!same.has(s));assert.deepEqual(miss,[]);
});
test('sources : aucun stockage propre, aucune ancre interdite',()=>{for(const n of ['spaces-runtime','spaces-kit','deep-core','deep-rooms','deep-runtime','mega-data','mega-rooms','mega-runtime','home-runtime','base-runtime','play-core','play-runtime','work-data','work-runtime','civic-runtime','score-runtime','move-runtime','spaces-i18n']){const s=fs.readFileSync(SRC+n+'.js','utf8');for(const bad of ['localStorage','sessionStorage','indexedDB','</script','function interact(','function nearest(','function announce(','function integrateVehicle(','id="pause"','const V29_DATA='])assert.ok(!s.includes(bad),n+' '+bad);assert.ok(s.length<2*1024*1024);}});
test('enveloppes « top » : plusieurs modules sur la même fonction ne font pas grossir la chaîne ; une étrangère au-dessus est recouverte une fois',()=>{
  let made=0;const B=b=>{made++;return function(){return 'b'+b();};},C=b=>{made++;return function(){return 'c'+b();};};
  const base=()=>'.';base.mark=true;globalThis.zzChain=base;const pass=()=>{for(const f of [B,C])assert.equal(X.wrap('zzChain',f,true),true);};
  try{for(let i=0;i<500;i++)pass();assert.equal(made,2);assert.equal(globalThis.zzChain(),'cb.');assert.equal(globalThis.zzChain.mark,true,'marque des autres modules gardée');
    const under=globalThis.zzChain;globalThis.zzChain=()=>'X'+under();for(let i=0;i<500;i++)pass();assert.equal(made,4);assert.equal(globalThis.zzChain(),'cbXcb.');}
  finally{delete globalThis.zzChain;}
});

test('enveloppes : deux modules au texte identique posent chacun la leur, une seule fois',()=>{
  const X=require('../../src/v79/spaces-runtime.js'),seen=[];globalThis.__essaiTexte=()=>0;const mod=id=>{const draw=()=>seen.push(id);return ()=>X.wrap('__essaiTexte',base=>function(...a){const g=base.apply(this,a);draw();return g;});};
  const A=mod('a'),B=mod('b');for(let i=0;i<4;i++){X.as(0,A);X.as(1,B);}globalThis.__essaiTexte();delete globalThis.__essaiTexte;assert.deepEqual(seen,['a','b']);});
