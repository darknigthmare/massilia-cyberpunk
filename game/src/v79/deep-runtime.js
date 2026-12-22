/* SOMA v79 — cyberespace profond : plongée jouable dans les douze espaces (deep-core règles, deep-rooms décors,
 * spaces-runtime portes et retour). Le corps reste à la porte : sans refuge et sous recherche, une plongée longue lui
 * coûte un peu de santé, annoncé d'avance ; une rupture ramène au corps, jamais à une mort automatique.
 * État : `state.flags.deep79`. Touches 1–6 et 0, seulement dans ces espaces. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,X=root.__SOMA_SPACES79__||(node?require('./spaces-runtime.js'):null),C=root.__SOMA_DEEP79_CORE__||(node?require('./deep-core.js'):null),R=root.__SOMA_DEEP79_ROOMS__||(node?require('./deep-rooms.js'):null),{tr,tf}=X,FLAG='deep79';
  const T={tab:tr('Cyberespace profond','Deep cyberspace'),kick:tr('Espace réseau fictif','Fictional network space'),dive:tr('Plonger','Dive'),later:tr('Pas maintenant','Not now'),goal:tf('Objectif : {0}','Objective: {0}'),
    body:tr('Votre corps reste ici, à la porte. Zéro coupe la liaison à tout moment, sans frais.','Your body stays here, at the door. Zero cuts the link at any time, free of charge.'),exposed:tr('Vous êtes recherché : une plongée de plus de deux minutes coûtera un peu de santé à votre corps. Depuis Station Zéro, il serait à l’abri.','You are wanted: a dive over two minutes will cost your body some health. From Station Zéro, it would be sheltered.'),safe:tr('Corps à l’abri à Station Zéro.','Body sheltered at Station Zéro.'),
    ais:tf('Contre-IA repérées : {0}.','Counter-AIs spotted: {0}.'),noai:tr('Aucune contre-IA.','No counter-AI.'),locked:tf('Le seuil reste fermé : {0} espaces résolus sur 10.','The threshold stays closed: {0} of 10 spaces solved.'),decided:tr('Vous avez déjà décidé. Le fragment choisi brille encore.','You have already decided. The chosen fragment still glows.'),
    start:tr('Liaison ouverte. Trouvez les nœuds, évitez les regards. 1–6 : programmes · 0 : retour.','Link open. Find the nodes, avoid being seen. 1–6: programs · 0: return.'),resume:tr('Votre extrait a tenu : l’avancement est là.','Your extract held: your progress is here.'),back:tr('Retour au corps.','Back to the body.'),
    warn50:tr('Trace à 50 : le réseau vous cherche.','Trace at 50: the network is looking for you.'),warn75:tr('Trace à 75 : les sentinelles convergent.','Trace at 75: sentinels are converging.'),warn:tr('Rupture dans 4 secondes — rejoignez le point de retour ou faites baisser la trace.','Rupture in 4 seconds — reach the return point or lower the trace.'),saved:tr('La liaison tient.','The link holds.'),held:tr('Séparation : la rupture passe à côté de vous.','Separation: the rupture misses you.'),
    rupture:tr('Liaison rompue. Vous rouvrez les yeux à la porte, avec le goût du cuivre. Rien d’autre n’est perdu.','Link broken. You open your eyes at the door, with a taste of copper. Nothing else is lost.'),hurt:tr('Pendant votre absence, quelqu’un a bousculé votre corps.','While you were away, someone knocked your body around.'),
    spotted:tf('{0} : poursuite symbolique.','{0}: symbolic pursuit.'),check:tf('{0} : vérification.','{0}: checking.'),undo:tf('{0} : une étape a été remise en place.','{0}: a step was put back in place.'),circle:tf('{0} : un cercle de quarantaine se ferme.','{0}: a quarantine circle is closing.'),blocked:tf('Bastion absorbe {0}.','Bastion absorbs {0}.'),talked:tf('Accord : {0} vous laisse passer.','Attunement: {0} lets you pass.'),contact:tf('{0} vous touche. {1}','{0} touches you. {1}'),
    solved:tr('Espace résolu','Space solved'),reward:tf('+{0} crédits · +{1} expérience.','+{0} credits · +{1} experience.'),learned:tf('Programmes appris : {0}.','Programs learned: {0}.'),disc:tf('Discipline comprise : {0}.','Discipline understood: {0}.'),stay:tr('Rester un moment','Stay a while'),leave:tr('Revenir au corps','Return to the body'),close:tr('Fermer','Close'),
    empty:tr('emplacement libre','free slot'),charge:tr('Charge','Charge'),trace:tr('Trace','Trace'),stab:tr('Stabilité','Stability'),ret:tr('0 Retour','0 Return'),calmAll:tr('Personne ne vous regarde','No one is watching you'),
    equip:tr('Équiper','Equip'),remove:tr('Retirer','Remove'),full:tr('Six programmes au plus : retirez-en un.','Six programs at most: remove one.'),active:tr('Active','Active'),activate:tr('Pratiquer','Practise'),stop:tr('Cesser','Stop'),programs:tr('Programmes — six au plus, réglables hors plongée','Programs — six at most, set outside a dive'),discs:tr('Disciplines — une seule à la fois','Disciplines — only one at a time'),spaces:tr('Douze espaces','Twelve spaces'),counter:tr('Contre-IA','Counter-AIs'),
    cost:tf('Charge {0} · récupération {1} s · contre-effet : {2}','Charge {0} · cooldown {1} s · side effect: {2}'),from:tf('S’apprend en résolvant {0}.','Learned by solving {0}.'),limit:tf('Limite : {0}','Limit: {0}'),times:tf('Résolu {0} fois','Solved {0} times'),notyet:tr('Pas encore résolu','Not solved yet'),where:tf('Porte : {0}','Door: {0}'),busy:tr('Impossible pendant une plongée.','Not possible during a dive.'),flash:tr('Éclats réduits','Reduced flashes'),on:tr('activés','on'),off:tr('désactivés','off'),states:tf('États : {0}.','States: {0}.'),
    dives:tf('{0} plongées, {1} ruptures.','{0} dives, {1} ruptures.'),fate:tf('Votre décision : {0}. {1}','Your decision: {0}. {1}'),sit:tr('Vous posez le casque. La partie est enregistrée.','You put the headset down. The game is saved.'),pick:tr('Où plonger ? Le corps reste ici, à l’abri.','Where to dive? The body stays here, sheltered.'),keeps:tr('Onze socles. Ceux qui brillent portent un espace que vous avez rendu.','Eleven stands. Those that glow carry a space you gave back.'),
    relay:tr('Ce relais est un repère : il ne s’ouvre pas, il se lit.','This relay is a landmark: it is read, not opened.'),play:tr('Réécouter','Listen again'),need:tr('Résolvez d’abord l’Accord (N08).','Solve the consent space (N08) first.')};
  /* session en cours : une par plongée */
  let s=null,seeds={},told={};
  const rng=()=>Math.random().toString(36).slice(2,10);
  const GROUP=X.group({id:'deep',scene(d){return R.build(C.SPACE[d.deep],s?.id===d.deep?s:C.open(d.deep));},version:d=>s?.id===d.deep?s.key:'vide',
    door:(d)=>doorTalk(d),refuse:d=>why(d.deep),entered:(d,from)=>begin(d,from),left:(d,to)=>finish(d,to),use:(d,key)=>use(d,key),frame:(d,c)=>frame(d,c),exit:()=>leaveTalk()});
  for(const q of C.SPACES){X.add({id:'deep-'+q.id,group:'deep',deep:q.id,name:q.name,subtitle:q.goal,w:q.size[0],h:q.size[1],cell:q.cell,kicker:q.id+' · '+T.kick,text:q.text});X.door({key:'deep-'+q.id,space:'deep-'+q.id,cell:q.cell,landmark:q.landmark});}
  const API={version:'0.79.0',FLAG,T,session:()=>s,record:()=>C.fresh()};
  root.__SOMA_DEEP79__=API;if(node){module.exports=API;return;}

  /* ================= navigateur ================= */
  const store=X.store(FLAG,C.normalize),rec=store.get,S=X.S,say=X.say,doc=document,calm=()=>rec().flash||root.matchMedia?.('(prefers-reduced-motion: reduce)').matches||!!S()?.settings?.reduceMotion;
  API.record=rec;
  const N=id=>C.SPACE[id].name,exposed=()=>(Number(S()?.heat)||0)>=2;
  function why(id){const r=rec();if(!C.ready(r,id))return T.locked(C.SOLVE.filter(i=>r.solved[i]).length);if(id==='N12'&&r.fate)return T.decided;return null;}
  const aiNames=id=>[...new Set(C.SPACE[id].ais)].map(a=>C.AIS[a].name).join(', ');
  function doorTalk(d){const id=d.deep,q=C.SPACE[id],r=rec(),no=why(id);return X.talk(q.name,[q.text,T.goal(q.goal),no||(q.ais.length?T.ais(aiNames(id)):T.noai),id==='N10'?T.safe:exposed()?T.exposed:T.body,X.T.fiction],no?[{label:T.close}]:[X.choice(T.dive,()=>X.enter('deep-'+id)),{label:T.later}],d.kicker,r.solved[id]?T.times(r.solved[id]):'',ART[id]?[{img:ART[id],alt:q.name}]:undefined);}
  const ART={N01:'programme-cartographe',N02:'programme-prisme',N03:'programme-temoin',N04:'programme-silence',N05:'programme-relais',N06:'programme-passerelle',N07:'programme-interruption',N08:'programme-marionnette',N09:'programme-separation',N10:'programme-suture',N11:'programme-extrait',N12:'programme-accord'};
  function open(id,safe){const r=rec(),k=r.saved[id],seed=k?.seed||rng();s=C.open(id,{seed,disc:r.disc,safe,saved:k?.q});s.seed=seed;s.key=id+seed+Math.random();s.set=r.set.slice();s.resumed=!!k?.q;told={};return s;}
  /* `refuse` puis `begin` : la session doit exister avant la construction du décor. */
  const enter0=X.enter;X.enter=(id,o)=>{const d=X.SPACES.get(id);if(d?.deep&&!why(d.deep)){const from=X.current();open(d.deep,from?.deep==='N10'||d.deep==='N10');}const r=enter0(id,o);if(d?.deep&&!r.ok&&!X.current()?.deep)s=null;return r;};
  function begin(d,from){if(!s||s.id!==d.deep){open(d.deep,d.deep==='N10'||from?.deep==='N10');X.scene(d.id,true);X.refreshPoints();}
    if(d.deep!=='N10'){const r=rec();r.dives++;store.set(r);X.persist();say(s.resumed?T.resume:T.start,6);tone('dive');}hud(true);}
  function finish(d,to){if(!s)return;const q=s;hud(false);s=null;if(q.id==='N10'||q.closed)return;const r=rec();const k=!q.done&&C.keep(q);if(k)r.saved[q.id]={seed:q.seed,q:k};else if(!q.done)delete r.saved[q.id];store.set(r);bodyCost(q);X.persist();}
  function bodyCost(q){const st=S();if(q.safe||!exposed()||q.t<120||!(st?.health>0))return;const n=Math.min(18,4+Math.floor((q.t-120)/20)*2);st.health=Math.max(12,st.health-n);setTimeout(()=>say(T.hurt,5),1200);}
  async function back(rupture){const from=s;if(!from)return;if(rupture){const r=rec();r.ruptures++;store.set(r);}
    const home=from.safe&&from.id!=='N10';if(home)X.enter('deep-N10');else await X.leave();say(rupture?T.rupture:T.back,rupture?7:3);tone('back');}
  const leaveTalk=()=>{if(!s)return X.leave();return X.talk(T.leave,[s.done?T.saved:C.keep(s)?T.resume:X.T.exitAsk],[X.choice(T.leave,()=>back()),{label:T.stay}],N(s.id),T.kick);};
  API.back=back;

  /* ---- nœuds ---- */
  function use(d,key){
    if(d.deep==='N10')return refuge(key);if(!key.startsWith('n:')||!s)return;const k=key.slice(2),v=C.view(s,k),n=s.q.nodes.find(q=>q.key===k);if(!v||!n)return;if(v.tune)tune(v.tune);
    const ch=v.options.map(o=>X.choice(o.label,()=>act(k,o.id)));if(v.tune)ch.push(X.choice(T.play,()=>{tune(v.tune);use(d,key);}));
    X.talk(n.label,v.lines,[...ch,{label:T.close}],N(d.deep),T.goal(C.SPACE[d.deep].goal));}
  function act(k,o){if(!s)return;const r=C.choose(s,k,o);tone(r.done?'win':r.ok?'ok':'bad');if(r.done)return won(r.msg);if(r.lure)X.refreshPoints();if(r.msg)say(r.msg,5);if(r.ok&&!s.done){const v=C.view(s,k);if(s.id==='N03'&&v)use(X.current(),'n:'+k);}}
  function won(msg){const w=C.win(rec(),s);store.set(w.rec);if(w.credits||w.xp)X.gain(w.credits,w.xp,N(s.id));X.persist();const id=s.id;tone('win');
    const lines=[msg,w.credits?T.reward(w.credits,w.xp):'',w.learned.length?T.learned(w.learned.map(p=>C.PROG[p].name).join(', ')):'',w.discipline?T.disc(w.discipline.name):''].filter(Boolean);root.dispatchEvent?.(new CustomEvent('soma79:deep',{detail:{id,first:!!w.first,fate:w.rec.fate}}));
    X.talk(T.solved,lines,[X.choice(T.leave,()=>back()),{label:T.stay}],N(id),C.SPACE[id].text);}
  function refuge(key){
    if(key==='console'){X.open('deep');return;}
    if(key==='sofa'){X.persist();S().health>0&&say(T.sit,4);return;}
    if(key==='trophies'){const r=rec();X.talk(N('N10'),[T.keeps,...C.SPACES.filter(q=>r.solved[q.id]).map(q=>q.name),r.fate?T.fate(...fateOf(r)):'',T.dives(r.dives,r.ruptures)].filter(Boolean),[{label:T.close}],T.kick);return;}
    if(key==='capsule')return pickDive(0);}
  const fateOf=r=>{const f=C.FATES.find(q=>q.id===r.fate);return [f.name,f.text];};
  function pickDive(p){const l=C.SPACES.filter(q=>q.id!=='N10'),a=l.slice(p*4,p*4+4);X.talk(N('N10'),[T.pick],[...a.map(q=>X.choice(q.name,()=>doorFrom(q.id))),X.choice('→',()=>pickDive((p+1)%3)),{label:T.close}],T.kick);}
  function doorFrom(id){const q=C.SPACE[id],no=why(id);X.talk(q.name,[q.text,T.goal(q.goal),no||T.ais(aiNames(id)||'—'),T.safe],no?[{label:T.close}]:[X.choice(T.dive,()=>X.enter('deep-'+id)),{label:T.later}],q.id+' · '+T.kick);}

  /* ---- boucle ---- */
  let prev=null,hudAt=0;
  const paused=()=>X.G('paused')===true;
  function seeOf(sc){const w=sc.solids.filter(o=>o.h>1.5);return (a,b)=>!w.some(o=>{const dx=b.x-a.x,dz=b.z-a.z;let t0=0,t1=1;for(const [p,d,c,q] of [[a.x,dx,o.x,o.w/2],[a.z,dz,o.z,o.d/2]]){if(Math.abs(d)<1e-6){if(Math.abs(p-c)>q)return false;continue;}let u=(c-q-p)/d,v=(c+q-p)/d;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1)return false;}return true;});}
  let see=null,seeKey='';
  function frame(d,{dt,camera:cam}){
    if(!s||s.id!==d.deep)return;const sc=X.scene(d.id);if(seeKey!==s.key){see=seeOf(sc);seeKey=s.key;prev=null;}
    /* Un pas alourdi (confinement, cercle) réduit le déplacement déjà fait par le moteur du jeu ; il n'en crée aucun. */
    if(prev&&s.slow<1){cam.x=prev.x+(cam.x-prev.x)*s.slow;cam.z=prev.z+(cam.z-prev.z)*s.slow;}prev={x:cam.x,z:cam.z};
    for(const e of C.step(s,dt,cam,see))event(e);if(!s)return;
    for(const n of [50,75])if(s.trace>=n&&!told[n]){told[n]=1;say(n===50?T.warn50:T.warn75,4);tone('alert');}else if(s.trace<n-15)told[n]=0;
    const now=performance.now();if(now>hudAt){hudAt=now+110;draw(cam);}}
  function event(e){const n=e.ai&&C.AIS[e.ai].name;
    if(e.k==='rupture'){back(true);return;}if(e.k==='solved')return won(e.msg);if(e.k==='progress'||e.k==='msg'){say(e.msg,4);tone(e.k==='msg'?'bad':'ok');return;}
    if(e.k==='contact'){say(T.contact(n,C.AIS[e.ai].effect),4);tone('hit');flash();return;}if(e.k==='warn'){say(T.warn,4);tone('alert');flash();return;}if(e.k==='saved'||e.k==='held'){say(T[e.k],3);return;}
    say(T[e.k](n),3);tone(e.k==='check'?'soft':e.k==='talked'||e.k==='blocked'?'ok':'alert');}
  function run(i){if(!s||s.id==='N10')return;const id=s.set[i];if(!id)return;const cam=X.soma().camera,r=C.cast(s,id,cam);if(!r.ok){say(r.reason,2);tone('soft');return;}tone('cast');
    if(r.lure)X.refreshPoints();if(r.move){const p=X.G('safePosition')?.(X.soma().zone,r.move)||r.move;cam.x=Number.isFinite(p.x)?p.x:r.move.x;cam.z=Number.isFinite(p.z)?p.z:r.move.z;prev=null;}
    if(r.act)use(X.current(),'n:'+r.act);draw(cam);}
  root.addEventListener('keydown',e=>{const d=X.current();if(!d?.deep||!s||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target?.closest?.('input,textarea,select'))return;const m=/^(?:Digit|Numpad)(\d)$/.exec(e.code);if(!m)return;
    e.preventDefault();e.stopImmediatePropagation();if(paused()||doc.querySelector('.modal.open,#dialogue.open'))return;const n=+m[1];if(n===0)back();else if(n<=C.SLOTS)run(n-1);},true);

  /* ---- affichage ---- */
  let H=null;
  const CSS=`#deep79{position:fixed;inset:0;z-index:58;pointer-events:none;font-family:inherit;color:#eafcff}#deep79[hidden]{display:none}#deep79 .g{position:absolute;left:22px;top:118px;width:216px;background:#04101acc;border:1px solid #59d9d255;padding:9px 11px}#deep79 .g div{display:grid;grid-template-columns:74px 1fr 30px;gap:7px;align-items:center;font-size:12px;margin:3px 0}#deep79 .g i{height:7px;background:#ffffff1c;display:block}#deep79 .g i b{display:block;height:100%;background:#59d9d2;transition:width .12s}
#deep79 .g .t b{background:#f0a13c}#deep79 .g .t.hot b{background:#ff3d4f}#deep79 .g .s b{background:#df5ca4}#deep79 .g small{display:block;margin-top:5px;color:#ffd58a;min-height:14px;font-size:11.5px}#deep79 .p{position:absolute;left:50%;bottom:92px;transform:translateX(-50%);display:flex;gap:6px}#deep79 .p span{width:94px;background:#04101ad9;border:1px solid #2f5560;padding:6px 7px;font-size:11.5px;line-height:1.25;position:relative;overflow:hidden}#deep79 .p span b{color:#59d9d2;margin-right:4px}#deep79 .p span em{display:block;font-style:normal;color:#8fb0b3;font-size:10.5px}#deep79 .p span.on{border-color:#59d9d2;box-shadow:0 0 12px #59d9d255}#deep79 .p span.no{opacity:.5}#deep79 .p span u{position:absolute;left:0;bottom:0;height:3px;background:#df5ca4}
#deep79 canvas{position:absolute;right:22px;top:118px;width:172px;height:172px;border:1px solid #59d9d255;background:#04101acc}#deep79 .v{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at center,transparent 45%,#ff2d4a66);transition:opacity .5s}@media(max-width:760px){#deep79 .p span{width:58px}#deep79 .p em{display:none}}`;
  function hud(on){if(on&&!H){const st=doc.createElement('style');st.textContent=CSS;doc.head.appendChild(st);H=doc.createElement('div');H.id='deep79';H.innerHTML=`<div class="v"></div><div class="g"><div class="c"><span>${T.charge}</span><i><b></b></i><span></span></div><div class="t"><span>${T.trace}</span><i><b></b></i><span></span></div><div class="s"><span>${T.stab}</span><i><b></b></i><span></span></div><small></small></div><canvas width="344" height="344" aria-hidden="true"></canvas><div class="p"></div>`;doc.body.appendChild(H);}
    if(H)H.hidden=!on||s?.id==='N10';}
  function flash(){if(!H||calm())return;const v=H.querySelector('.v');v.style.opacity=1;setTimeout(()=>v.style.opacity=0,160);}
  function set(q,h){if(q.innerHTML!==h)q.innerHTML=h;}
  function draw(cam){if(!H||H.hidden||!s)return;for(const [k,v] of [['c',s.charge],['t',s.trace],['s',s.stability]]){const e=H.querySelector('.g .'+k);e.querySelector('b').style.width=v+'%';const t=e.lastElementChild,n=String(Math.round(v));if(t.textContent!==n)t.textContent=n;}H.querySelector('.t').classList.toggle('hot',s.trace>=75);
    const a=s.ais.find(q=>q.state==='poursuite')||s.ais.find(q=>q.state==='verification'),m=H.querySelector('small'),txt=a?`${C.AIS[a.type].name} — ${C.STATES[a.state]}`:T.calmAll;if(m.textContent!==txt)m.textContent=txt;
    set(H.querySelector('.p'),Array.from({length:C.SLOTS},(_,i)=>{const id=s.set[i],p=C.PROG[id];if(!p)return `<span class="no"><b>${i+1}</b>${T.empty}</span>`;const cd=Math.max(0,(s.cd[id]||0)-s.t),on=C.on(s,id);return `<span class="${on?'on':cd||s.charge<p.cost?'no':''}"><b>${i+1}</b>${p.name}<em>${id==='echo'&&C.has(s,'ecoute')?0:p.cost}${cd?` · ${Math.ceil(cd)} s`:''}</em>${on?`<u style="width:${Math.round((s.fx[id]-s.t)/p.dur*20)*5}%"></u>`:''}</span>`;}).join('')+`<span>${T.ret}</span>`);
    /* Carte : murs et nœuds proches ; Écho montre tout. */
    const c=H.querySelector('canvas'),x=c.getContext('2d'),sc=X.scene('deep-'+s.id),k=5.2,echo=C.on(s,'echo');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,344,344);x.translate(172,172);x.rotate(cam.yaw+Math.PI);x.scale(-k*-1,k);x.translate(-cam.x,-cam.z);x.fillStyle='#ffffff26';for(const o of sc.solids)if(o.h>1.2)x.fillRect(o.x-o.w/2,o.z-o.d/2,o.w,o.d);
    const dot=(p,r,col)=>{x.fillStyle=col;x.beginPath();x.arc(p.x,p.z,r,0,7);x.fill();};dot(s.home,1.2,'#5dff9d88');for(const n of s.q.nodes)if(echo||C.dist(n,cam)<13){const l=R.look(s,n);dot(n,.75,l==='ok'?'#5dff9d':l==='off'?'#666':l==='clue'?'#fff':'#59d9d2');}
    for(const q of s.ais)if(q.type!=='leurre'&&(echo||q.state!=='veille'||C.dist(q,cam)<9)){dot(q,.9,q.stun>s.t?'#777':q.state==='poursuite'?'#ff3d4f':q.state==='verification'?'#f0a13c':'#df5ca4');x.strokeStyle='#df5ca4';x.lineWidth=.25;x.beginPath();x.moveTo(q.x,q.z);x.lineTo(q.x+Math.sin(q.yaw)*3,q.z+Math.cos(q.yaw)*3);x.stroke();}
    x.setTransform(1,0,0,1,172,172);x.fillStyle='#fff';x.beginPath();x.moveTo(0,-9);x.lineTo(6,8);x.lineTo(-6,8);x.fill();}
  /* ---- sons : courts, doublés d'un texte ; volume des effets du jeu ---- */
  let ac=null;
  const vol=()=>{const v=Number(S()?.settings?.volume);return v>0?Math.min(1,v):0;};
  function note(f,at,len,type,g){const v=vol();if(!v)return;try{ac??=new (root.AudioContext||root.webkitAudioContext)();if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),q=ac.createGain(),t=ac.currentTime+at;o.type=type;o.frequency.value=f;q.gain.setValueAtTime(0,t);q.gain.linearRampToValueAtTime(g*v,t+.012);q.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(q).connect(ac.destination);o.start(t);o.stop(t+len+.02);}catch(e){X.err(e);}}
  const SONG={dive:[[220,.5],[165,.5],[110,.9]],back:[[110,.3],[165,.3],[220,.6]],ok:[[523,.12],[784,.2]],bad:[[196,.18],[147,.3]],win:[[392,.14],[523,.14],[659,.14],[784,.5]],alert:[[880,.09],[698,.09],[880,.14]],hit:[[92,.35],[70,.4]],cast:[[659,.08],[988,.16]],soft:[[330,.12]]};
  function tone(k){let t=0;for(const [f,l] of SONG[k]){note(f,t,l*1.4,k==='hit'?'sawtooth':'triangle',.12);t+=l*.8;}}
  function tune(v){const sc=[0,2,4,7,9,12,14,16];v.forEach((n,i)=>note(196*2**(sc[Math.min(7,n)]/12),i*.42,.5,'sine',.2));}

  /* ---- carnet ---- */
  X.panel({id:'deep',label:T.tab,render(){const r=rec(),B=X.button,cd=X.card,diving=!!s&&s.id!=='N10',known=new Set(r.programs);
      return `<p>${T.dives(r.dives,r.ruptures)} ${T.body}</p><p>${B(`${T.flash} : ${r.flash?T.on:T.off}`,'flash')}</p>${r.fate?`<p>${X.esc(T.fate(...fateOf(r)))}</p>`:''}<h3>${T.spaces}</h3><div class="g">${C.SPACES.map(q=>cd(`${q.id} — ${q.name}`,[q.goal,T.where(q.body),q.id==='N10'?'':q.id==='N12'?why('N12')||T.notyet:r.solved[q.id]?T.times(r.solved[q.id]):T.notyet],X.routeButton(q.cell,q.name),r.solved[q.id]||q.id==='N12'&&r.fate?'ok':'')).join('')}</div>
<h3>${T.programs}</h3>${Object.entries(C.CATS).map(([k,l])=>`<p><b>${l}</b></p><div class="g">${C.PROGRAMS.filter(p=>p.cat===k).map(p=>{const own=known.has(p.id),i=r.set.indexOf(p.id),src=C.SPACES.find(q=>q.learn.includes(p.id));return cd(i>=0?`${i+1} · ${p.name}`:p.name,[p.text,T.cost(p.cost,p.cd,p.back),own?'':T.from(src?.name||'')],own?B(i>=0?T.remove:T.equip,'prog',p.id,diving):'',i>=0?'ok':own?'':'off');}).join('')}</div>`).join('')}
<h3>${T.discs}</h3><div class="g">${C.DISCIPLINES.map(d=>{const k=r.known.includes(d.id),can=C.canUse(r,d.id);return cd(d.name,[d.text,T.limit(d.limit),k?can?'':T.need:T.from(N(d.from))],k?B(r.disc===d.id?T.stop:T.activate,'disc',d.id,diving||!can):'',r.disc===d.id?'ok':k?'':'off');}).join('')}</div><h3>${T.counter}</h3><p>${X.esc(T.states(Object.values(C.STATES).join(', ')))}</p><div class="g">${Object.values(C.AIS).map(a=>cd(a.name,[a.effect])).join('')}</div>`;},
    on(k,a){const r=rec();if(k==='flash'){r.flash=!r.flash;}else if(s&&s.id!=='N10'){say(T.busy);return;}else if(k==='prog'&&r.programs.includes(a)){const i=r.set.indexOf(a);if(i>=0){if(r.set.length>1)r.set.splice(i,1);}else if(r.set.length>=C.SLOTS){say(T.full,3);return;}else r.set.push(a);}else if(k==='disc'&&C.canUse(r,a))r.disc=r.disc===a?null:a;store.set(r);X.persist();}});
  Object.assign(API,{run,use,act,won,status:()=>({session:s&&{id:s.id,t:s.t,charge:s.charge,trace:s.trace,stability:s.stability,done:s.done,safe:s.safe,ais:s.ais.map(a=>[a.type,a.state])},record:rec()})});
})(typeof window!=='undefined'?window:globalThis);
