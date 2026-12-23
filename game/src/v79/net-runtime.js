/* SOMA v79 — réseau de rue : caméras, lampadaires, bornes et relais fictifs, posés sur les trottoirs des cellules réelles.
 * On vise un appareil, on choisit un programme ; une caméra prise prête son œil et sert de point d'accès au suivant. Chaque programme
 * laisse une trace : pleine, elle déclenche une remontée à couper ou à fuir. L'énergie est celle du cyberdeck v42, les effets sur les
 * unités passent par ses registres (vue, verrou, brouillage). On pirate des appareils et du matériel, jamais un passant ni un esprit.
 * Rien ne tourne en pause. État : `state.flags.net79` (compteurs), le reste est éphémère. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,X=root.__SOMA_SPACES79__||(node?require('./spaces-runtime.js'):null),{tr,tf,hash}=X,FLAG='net79',{sin,cos,abs,min,max,hypot,PI,atan2,floor,round}=Math,clamp=(v,a,b)=>max(a,min(b,v)),wrap=a=>atan2(sin(a),cos(a));
  const CFG=Object.freeze({tap:350,reach:32,lens:46,link:62,cone:.13,gap:21,most:15,cool:2.2,hunt:8,flee:26});
  const D=(id,name,h,col)=>Object.freeze({id,name,h,col});
  const DEVICES=Object.freeze([D('camera',tr('Caméra de voie','Street camera'),4.3,[.3,1.7,1.6]),D('lampe',tr('Lampadaire','Street light'),5,[2,1.6,.9]),D('borne',tr('Borne sonore','Sound post'),1.9,[1.7,.4,1.2]),D('relais',tr('Relais de quartier','District relay'),3,[1.8,1.2,.3])]);
  const DEV=Object.fromEntries(DEVICES.map(d=>[d.id,d])),ORDER=['camera','lampe','borne','camera','relais','lampe'];
  const P=(id,on,cost,trace,last,name,text)=>Object.freeze({id,on:Object.freeze(on),cost,trace,last,name,text});
  const PROGRAMS=Object.freeze([
    P('vue',['camera'],6,4,0,tr('Prendre la vue','Take the view'),tr('Votre corps reste où il est, sans défense. Vos yeux sont là-haut.','Your body stays where it is, defenceless. Your eyes are up there.')),
    P('boucle',['camera'],12,9,60,tr('Boucle d’image','Image loop'),tr('Elle montre la minute d’avant, une minute durant.','It shows the minute before, for one minute.')),
    P('noir',['lampe'],10,11,22,tr('Couper la lumière','Cut the light'),tr('Les unités proches perdent la vue six secondes.','Nearby units lose their sight for six seconds.')),
    P('appel',['borne'],8,8,4,tr('Fausse alerte','False alarm'),tr('Le bruit d’un tir, ici. On viendra voir ici, pas là où vous êtes.','The sound of a shot, here. They will come and look here, not where you are.')),
    P('ecoute',['relais'],14,13,15,tr('Écouter le réseau','Listen to the network'),tr('Montre quinze secondes ce que voient les caméras reliées, et rien d’autre.','Shows for fifteen seconds what linked cameras see, and nothing else.')),
    P('onde',['relais'],30,32,1,tr('Onde de verrouillage','Lock wave'),tr('Immobilise cinq secondes les machines proches de chaque appareil relié.','Locks machines near every linked device for five seconds.')),
    P('voile',['unite'],12,10,0,tr('Voile optique','Optic veil'),tr('Ses optiques ne rendent plus rien, cinq secondes.','Its optics return nothing for five seconds.')),
    P('enraye',['unite'],14,12,0,tr('Enrayer l’arme','Jam the weapon'),tr('Détente bloquée, sept secondes.','Trigger locked, seven seconds.')),
    P('ordre',['unite'],18,16,0,tr('Faux ordre radio','False radio order'),tr('On lui demande d’aller vérifier ailleurs. Inutile si l’unité vous a déjà en vue.','It is asked to check elsewhere. Useless if the unit already has you in sight.')),
    P('veille',['unite'],38,36,0,tr('Mise en veille du matériel','Put the gear to sleep'),tr('Exosquelette ou châssis à l’arrêt : hors de combat, vivant. Seulement si l’unité ne vous cherche pas, jamais une cible lourde.','Exoskeleton or chassis shut down: out of the fight, alive. Only if the unit is not looking for you, never a heavy target.')),
    P('klaxon',['vehicule'],6,6,4,tr('Klaxon','Horn'),tr('Bruyant, bref, efficace.','Loud, brief, effective.')),
    P('frein',['vehicule'],14,12,6,tr('Serrer les freins','Lock the brakes'),tr('Le véhicule s’arrête six secondes, en douceur.','The vehicle stops for six seconds, gently.'))]);
  const PRG=Object.fromEntries(PROGRAMS.map(p=>[p.id,p]));
  const T={tab:tr('Réseau de rue','Street network'),lead:tr('² : viser un appareil, une unité ou un véhicule et choisir un programme. Depuis une caméra prise, ² choisit ce qu’elle voit, un pas vous rend votre corps. Tous ces appareils sont fictifs.','² (key above Tab): aim at a device, a unit or a vehicle and choose a program. From a taken camera, ² picks what it sees, one step gives you your body back. All these devices are fictional.'),
    none:tr('Aucun appareil dans l’axe.','No device in your line.'),cost:tf('{0} énergie · trace +{1}','{0} energy · trace +{1}'),info:tf('Énergie {0} · trace {1} %','Energy {0} · trace {1}%'),close:tr('Annuler','Cancel'),kick:tr('INTRUSION','INTRUSION'),
    unit:tr('Unité','Unit'),car:tr('Véhicule','Vehicle'),poor:tr('Énergie insuffisante.','Not enough energy.'),locked:tf('Cyberdeck bloqué : {0} s.','Cyberdeck locked: {0} s.'),wait:tr('Le port se rouvre dans un instant.','The port reopens in a moment.'),alert:tr('Trop tard : elle vous cherche déjà.','Too late: it is already looking for you.'),heavy:tr('Matériel blindé : la veille est refusée.','Armoured gear: sleep refused.'),block:tr('Le Cortex occupe déjà le canal.','The Cortex already holds the channel.'),
    done:tf('{0} — exécuté','{0} — executed'),back:tr('Retour au corps','Back in your body'),view:tf('Vue : {0} · ² programmes · un pas pour revenir','View: {0} · ² programs · one step to return'),trace:tr('Trace','Trace'),hunt:tf('REMONTÉE · {0} s — ² pour couper (25 énergie) ou éloignez-vous','TRACEBACK · {0} s — ² to cut (25 energy) or move away'),
    cut:tr('Liaison coupée. La trace retombe.','Link cut. The trace drops.'),lost:tr('Vous n’êtes plus là où l’on cherchait.','You are no longer where they were looking.'),hit:tr('Contre-piratage : cyberdeck bloqué, énergie vidée.','Counter-hack: cyberdeck locked, energy drained.'),why:tr('intrusion remontée jusqu’à vous','intrusion traced back to you'),seen:tr('caméra de voie','street camera'),spotted:tr('Une caméra de voie vous suit.','A street camera is following you.'),
    prog:tr('Programmes','Programs'),stats:tf('{0} programmes exécutés · {1} unités endormies · {2} remontées évitées','{0} programs run · {1} units put to sleep · {2} tracebacks avoided'),on:tf('Sur : {0}','On: {0}'),k:{camera:DEV.camera.name,lampe:DEV.lampe.name,borne:DEV.borne.name,relais:DEV.relais.name,unite:tr('unité hostile','hostile unit'),vehicule:tr('véhicule','vehicle')}};

  /* ---- règles pures ---- */
  const count=v=>Number.isFinite(v)?clamp(floor(v),0,1e6):0,normalize=r=>({v:1,run:count(r?.run),slept:count(r?.slept),cut:count(r?.cut)});
  /* Appareils d'une cellule : mêmes places à chaque visite. spots : positions possibles ; free(x,z) : la place est libre. */
  function lay(seed,spots,free){const R=X.rng('net/'+seed),out=[],pool=spots.slice();while(pool.length&&out.length<CFG.most){const i=floor(R()*pool.length),p=pool[i];pool[i]=pool.at(-1);pool.pop();if(!free(p.x,p.z)||out.some(q=>hypot(q.x-p.x,q.z-p.z)<CFG.gap))continue;out.push({id:`${seed}/${out.length}`,kind:ORDER[out.length%ORDER.length],x:p.x,z:p.z,yaw:R()*2*PI-PI});}return out;}
  /* Appareils reliés à celui-ci, de proche en proche. */
  function linked(all,from,d=CFG.link){const got=new Set([from]),q=[from];while(q.length){const a=q.pop();for(const b of all)if(!got.has(b)&&hypot(a.x-b.x,a.z-b.z)<=d){got.add(b);q.push(b);}}return [...got];}
  /* Cible la plus centrée : l'écart admis grandit de près, car un objet proche est large. */
  function pick(eye,list,reach,see=()=>true){let best=null;for(const t of list){const d=hypot(t.x-eye.x,t.z-eye.z);if(d>reach||d<.4)continue;const a=abs(wrap(atan2(t.x-eye.x,t.z-eye.z)-eye.yaw));if(a>CFG.cone+.7/d||!see(t))continue;if(!best||a+d*.002<best.s)best={t,d,s:a+d*.002};}return best&&{...best.t,d:best.d};}
  const programsFor=kind=>PROGRAMS.filter(p=>p.on.includes(kind));
  /* Pourquoi un programme est refusé ; null : il part. c : { energy, locked, cool, alert, heavy } */
  const refuse=(p,c)=>c.locked>0?T.locked(Math.ceil(c.locked)):c.cool>0?T.wait:p.id==='veille'&&c.heavy?T.heavy:(p.id==='veille'||p.id==='ordre')&&c.alert?T.alert:c.energy<p.cost?T.poor:null;
  /* Trace : monte à chaque programme, retombe seule ; à 100, la remontée commence. h : { t, hunt:null|{left,x,z} } */
  function traceStep(h,dt,at){if(h.hunt){h.hunt.left-=dt;if(hypot(at.x-h.hunt.x,at.z-h.hunt.z)>CFG.flee){h.hunt=null;h.t=45;return 'lost';}if(h.hunt.left<=0){h.hunt=null;h.t=20;return 'hit';}return null;}h.t=max(0,h.t-dt*1.6);return null;}
  function addTrace(h,n,at){if(h.guard>0||h.hunt)return h.t;h.t=min(100,h.t+n);if(h.t>=100)h.hunt={left:CFG.hunt,x:at.x,z:at.z};return h.t;}
  const API={version:'0.79.0',CFG,DEVICES,PROGRAMS,T,normalize,lay,linked,pick,programsFor,refuse,traceStep,addTrace};root.__SOMA_NET79__=API;if(node){module.exports=API;return;}

  /* ================= navigateur ================= */
  const G=X.G,S=()=>X.S(),zone=()=>X.soma()?.zone,cam=()=>X.soma()?.camera,DB=X.store(FLAG,normalize),rec=DB.get,real=z=>!!z?.v52CellId&&!!z.static&&!X.current(),deck=()=>root.__SOMA_V42__?.state?.()?.cyberdeck;
  const cells=new Map(),fx=new Map(),heat={t:0,hunt:null,guard:0};let view=null,cool=0,locked=0,clock=0,heard=null,spy=0,told=-99,flash=0,H=null,shown='',stops=new Map();
  const ground=(z,x,q)=>{const g=root.__SOMA_TERRAIN56__;return g?.activeFor?.(z)?g.ground(z,x,q)??0:0;},wall=(x0,z0,x1,z1)=>!!G('lineBlocked')?.(x0,z0,x1,z1);
  function devices(z=zone()){if(!real(z))return [];let c=cells.get(z.id);if(c?.of===z.static)return c.list;const spots=[],B=G('blocked'),road=G('onRoad');for(const r of z.vehicleRoutes||[])for(let i=0;i+1<(r.points?.length||0);i++){const p=r.points[i],q=r.points[i+1],l=hypot(q.x-p.x,q.z-p.z);if(l<4)continue;const nx=(q.z-p.z)/l,nz=-(q.x-p.x)/l;for(let s=3;s<l&&spots.length<900;s+=9)for(const w of [4.2,-4.2,6,-6])spots.push({x:p.x+(q.x-p.x)*s/l+nx*w,z:p.z+(q.z-p.z)*s/l+nz*w});}
    c={of:z.static,list:lay(z.v52CellId,spots,(x,q)=>abs(x)<z.w/2-6&&abs(q)<z.h/2-6&&!B(z,x,q,.45)&&!road?.(z,x,q,.1))};cells.set(z.id,c);if(cells.size>6)cells.delete(cells.keys().next().value);return c.list;}
  const foes=()=>(zone()?.robots||[]).filter(q=>q.health>0&&(q.v32Enemy||q.hostile||q.kind==='security'||q.kind==='policeDrone'||q.v42Camera));
  const heavy=q=>!!q.v26BossId||/heavy|turret|boss/.test(q.v32Role||''),alert=q=>q.state==='combat'||(q.detect||0)>.35;
  const eye=()=>view?{x:view.d.x,z:view.d.z,yaw:view.yaw}:cam(),active=(d,k)=>(fx.get(d.id+k)||0)>clock;
  function target(){const z=zone(),e=eye();if(!z)return null;const L=[...devices(z).filter(d=>d!==view?.d).map(d=>({kind:d.kind,x:d.x,z:d.z,ref:d,name:DEV[d.kind].name})),...foes().map(q=>({kind:'unite',x:q.x,z:q.z,ref:q,name:q.v32Label||T.unit})),...(z.vehicles||[]).filter(v=>!v.hidden&&!v.air79t&&v.id!==S()?.driving&&!((v.y||0)>4)).map(v=>({kind:'vehicule',x:v.x,z:v.z,ref:v,name:v.displayName||T.car}))];
    return pick(e,L,view?CFG.lens:CFG.reach,t=>!wall(e.x,e.z,t.x,t.z)||t.kind==='vehicule'&&hypot(t.x-e.x,t.z-e.z)<6);}
  const usable=()=>{const s=S();return !!zone()&&s?.health>0&&!s.driving&&G('paused')!==true&&!document.querySelector('.modal.open,#dialogue.open');};
  const hack=(q,o)=>{const V=root.__SOMA_V42__?.state?.();if(!V)return;const z=V.hacks[zone().id]??={},e=z[q.id]??={cooldown:{},blind:0,lock:0,jam:0};for(const k in o)e[k]=max(Number(e[k])||0,o[k]);};
  function run(id,t){const p=PRG[id],E=deck(),q=t?.ref;if(!p||!E||!q||!usable())return {ok:false};if(root.__SOMA_V70__?.blocksHacking?.()||root.__SOMA_V42__?.isChanneling?.()){X.say(T.block,2);return {ok:false,why:T.block};}
    const why=refuse(p,{energy:E.energy,locked,cool,alert:t.kind==='unite'&&alert(q),heavy:t.kind==='unite'&&heavy(q)});if(why){X.say(why,2);return {ok:false,why};}if(root.__SOMA_V42__.debitEnergy(p.cost)!==true)return {ok:false,why:T.poor};
    cool=CFG.cool;flash=clock+2.6;const all=devices(),r=rec();r.run++;if(p.last)fx.set(q.id+p.id,clock+p.last);
    if(id==='vue')view={d:q,yaw:atan2(q.x-cam().x,q.z-cam().z),pitch:-.32,body:{yaw:cam().yaw,pitch:cam().pitch},hp:S().health,zone:zone().id};
    if(id==='noir')for(const f of foes())if(hypot(f.x-q.x,f.z-q.z)<14){hack(f,{blind:6});f.detect=(f.detect||0)*.4;}
    if(id==='appel'||id==='klaxon'){root.__SOMA_KIT79__?.decoy?.({x:q.x,z:q.z});G('audio')?.('use');}
    if(id==='ecoute')heard={list:linked(all,q).filter(d=>d.kind==='camera'),until:clock+p.last};
    if(id==='onde'){const L=linked(all,q);for(const f of foes())if((root.__SOMA_V42__?.isMachine?.(f)??!f.v32Enemy)&&L.some(d=>hypot(d.x-f.x,d.z-f.z)<16))hack(f,{lock:5,jam:5});}
    if(id==='voile'){hack(q,{blind:5});q.detect=(q.detect||0)*.3;}if(id==='enraye')hack(q,{jam:7});
    if(id==='ordre'){const L=all.filter(d=>hypot(d.x-q.x,d.z-q.z)>14).sort((a,b)=>hypot(a.x-q.x,a.z-q.z)-hypot(b.x-q.x,b.z-q.z)),d=L[0];if(d){q.targetX=q.searchX=d.x;q.targetZ=q.searchZ=d.z;q.detect=0;root.__SOMA_KIT79__?.decoy?.({x:d.x,z:d.z});}}
    if(id==='veille'){q.health=0;q.state='disabled';q.hostile=false;q.detect=0;r.slept++;root.dispatchEvent(new CustomEvent('soma79:subdued',{detail:{id:q.id,by:'net'}}));}
    if(id==='frein')stops.set(q.id,clock+p.last);DB.set(r);addTrace(heat,p.trace,cam());root.dispatchEvent(new CustomEvent('soma79:net',{detail:{program:id,kind:t.kind}}));if(id!=='vue')X.say(T.done(p.name),1.6);return {ok:true};}
  function menu(){const t=target();if(!t){X.say(T.none,1.4);return false;}const E=deck(),L=programsFor(t.kind);return X.talk(t.name,[T.info(floor(E?.energy||0),round(heat.t)),...L.map(p=>`${p.name} — ${p.text}`)],[...L.map(p=>X.choice(p.name,()=>{G('closeModals')?.();const now=t.ref;setTimeout(()=>{try{run(p.id,{...t,ref:now});}catch(e){X.err(e);}},0);},T.cost(p.cost,p.trace))),{label:T.close}],'',T.kick);}
  function leave(say){if(!view)return;const c=cam();c.yaw=view.body.yaw;c.pitch=view.body.pitch;view=null;if(say)X.say(T.back,1);}
  function cut(){if(!heat.hunt)return false;if(root.__SOMA_V42__?.debitEnergy?.(25)!==true){X.say(T.poor,2);return false;}heat.hunt=null;heat.t=35;const r=rec();r.cut++;DB.set(r);X.say(T.cut,2);return true;}
  function press(){if(!usable())return false;return heat.hunt?cut():menu();}
  function step(dt){clock+=dt;cool=max(0,cool-dt);locked=max(0,locked-dt);heat.guard=max(0,(heat.guard||0)-dt);const z=zone(),c=cam(),s=S();for(const [k,t] of fx)if(t<clock)fx.delete(k);
    if(view){if(view.zone!==z?.id||s.driving||!(s.health>=view.hp-.01))leave(true);else{view.hp=s.health;view.yaw+=wrap(c.yaw-view.body.yaw);view.pitch=clamp(view.pitch+c.pitch-view.body.pitch,-1.1,.5);c.yaw=view.body.yaw;c.pitch=view.body.pitch;}}
    const e=traceStep(heat,dt,c);if(e==='lost'){const r=rec();r.cut++;DB.set(r);X.say(T.lost,2.5);}if(e==='hit'){leave();locked=12;const E=deck();if(E)root.__SOMA_V42__.debitEnergy(min(E.energy,40));s.health=max(12,s.health-8);G('raisePoliceHeat')?.(8,T.why);X.say(T.hit,4);}
    for(const v of z?.vehicles||[])if(stops.has(v.id)){if(stops.get(v.id)<clock)stops.delete(v.id);else v.speed=(v.speed||0)*max(0,1-dt*5);}
    if(heard&&(heard.until<clock))heard=null;
    /* une caméra non bouclée sert la police pendant une recherche */
    spy-=dt;if(spy<=0&&real(z)&&!s.driving){spy=1;if((Number(s.police?.level)||0)>0&&devices(z).some(d=>d.kind==='camera'&&!active(d,'boucle')&&d!==view?.d&&hypot(d.x-c.x,d.z-c.z)<20&&!wall(d.x,d.z,c.x,c.z))){G('raisePoliceHeat')?.(.6,T.seen);if(clock-told>20){told=clock;X.say(T.spotted,2.5);}}}hud();}
  /* ce que voient les caméras écoutées */
  const reveal=()=>!heard?[]:foes().filter(f=>heard.list.some(d=>!active(d,'boucle')&&hypot(d.x-f.x,d.z-f.z)<CFG.lens&&!wall(d.x,d.z,f.x,f.z)));
  function hud(){let t='';const on=G('paused')!==true&&!!zone();if(on&&heat.hunt)t=T.hunt(Math.ceil(heat.hunt.left));else if(on&&view){const q=target();t=T.view(q?q.name:DEV.camera.name);}else if(on&&heat.t>4)t=`${T.trace} ${round(heat.t)} %`;if(t===shown)return;shown=t;if(!H){H=document.createElement('div');H.id='net79';H.setAttribute('role','status');H.style.cssText='position:fixed;left:50%;top:96px;transform:translateX(-50%);z-index:41;pointer-events:none;background:#04101ad9;border-left:3px solid #df5ca4;padding:6px 13px;color:#eafcff;font:600 13px system-ui';document.body.appendChild(H);}H.textContent=t;H.hidden=!t;H.style.borderColor=heat.hunt?'#ff6b52':'#df5ca4';}
  function draw(g){const z=zone();if(!g||!real(z))return;const c=eye(),L=devices(z);for(const d of L){if(hypot(d.x-c.x,d.z-c.z)>95||d===view?.d)continue;const y=ground(z,d.x,d.z),K=DEV[d.kind],b=.65+.35*sin(clock*2.2+d.yaw),off=d.kind==='lampe'&&active(d,'noir'),col=active(d,'boucle')?[1.9,1.2,.3]:K.col.map(v=>v*b);
      if(d.kind==='borne'){g.box(d.x,y,d.z,.5,1.7,.34,[.1,.12,.15]);g.box(d.x,y+1.72,d.z,.54,.08,.38,active(d,'appel')?[2.4,.5,.3]:col);for(let i=0;i<3;i++)g.box(d.x,y+.55+i*.3,d.z,.4,.05,.37,col.map(v=>v*.5));continue;}
      g.cyl(d.x,y,d.z,.07,K.h,[.13,.15,.18],8);const sw=d.kind==='camera'&&!active(d,'boucle')?sin(clock*.45+d.yaw)*1.1:0,a=d.yaw+sw,x=sin(a),q=cos(a);
      if(d.kind==='camera'){g.box(d.x+x*.22,y+K.h,d.z+q*.22,.26,.2,.26,[.2,.23,.27]);g.box(d.x+x*.42,y+K.h+.05,d.z+q*.42,.1,.1,.1,col.map(v=>v*1.4));}
      if(d.kind==='lampe'){g.box(d.x+x*.45,y+K.h,d.z+q*.45,.9*abs(x)+.16,.08,.9*abs(q)+.16,[.13,.15,.18]);if(!off)g.box(d.x+x*.7,y+K.h-.07,d.z+q*.7,.34,.06,.34,X.hour()>19||X.hour()<7?K.col.map(v=>v*1.6):K.col.map(v=>v*.3));}
      if(d.kind==='relais'){for(let i=0;i<4;i++)g.box(d.x,y+1.3+i*.42,d.z,.42,.1,.42,i===floor(clock*3+d.yaw)%4?col.map(v=>v*1.3):[.24,.22,.17]);}}
    if((view||flash>clock)&&L.length){const from=view?.d||L.reduce((a,b)=>hypot(b.x-c.x,b.z-c.z)<hypot(a.x-c.x,a.z-c.z)?b:a);for(const d of linked(L,from)){if(d===from)continue;const l=hypot(d.x-from.x,d.z-from.z);if(l>CFG.link)continue;const n=max(2,floor(l/2.4)),y0=ground(z,from.x,from.z)+DEV[from.kind].h+.5,y1=ground(z,d.x,d.z)+DEV[d.kind].h+.5;for(let i=1;i<n;i++){const t=(i+clock*2%1)/n;g.box(from.x+(d.x-from.x)*t,y0+(y1-y0)*t+sin(t*PI)*.8,from.z+(d.z-from.z)*t,.07,.07,.07,[.3,1.8,1.7]);}}}
    for(const f of reveal()){const y=ground(z,f.x,f.z)+(f.y||0);for(const s of [-.5,.5])for(const h of [0,1.9])g.box(f.x+s,y+h,f.z,.12,.12,.12,[2.2,.5,1.4]);}}
  /* la vue prêtée ne change que l'image : le corps, les tirs et l'intelligence des unités restent où ils sont */
  let hooked=null;function lens(){const r=G('renderer');if(!r||hooked===r||!root.__SOMA_CITY79__?.status?.().installed)return;hooked=r;for(const k of ['draw','drawSigns']){const base=r[k];if(typeof base!=='function')continue;r[k]=function(c,...a){if(view&&c){const y=ground(zone(),view.d.x,view.d.z)+DEV.camera.h+.35;c={...c,x:view.d.x+sin(view.yaw)*.5,y,z:view.d.z+cos(view.yaw)*.5,yaw:view.yaw,pitch:view.pitch};}return base.call(this,c,...a);};}}
  let top=0;X.every(()=>{lens();X.wrap('dynamicGeo',base=>function(...a){const g=base.apply(this,a);try{draw(g);}catch(e){X.err(e);}return g;});
    X.wrap('move',base=>function(...a){if(view){const K=G('keys');if(['KeyW','KeyZ','KeyS','KeyA','KeyQ','KeyD','Space'].some(k=>K?.has(k)))leave(true);return;}return base.apply(this,a);});X.wrap('shoot',base=>function(...a){if(view)return;return base.apply(this,a);});
    X.wrap('update',base=>{const me=++top;return function(dt,...r){const o=base.call(this,dt,...r);if(me===top&&G('paused')!==true&&zone())try{step(min(.1,max(0,Number(dt)||0)));}catch(e){X.err(e);}return o;};},true);});
  /* appui bref : réseau ; appui tenu : l'écran discret montre tous ses panneaux. Une remontée se coupe dès l'appui. */
  let down=null;root.addEventListener('keydown',e=>{if(e.code!=='Backquote'||e.repeat||e.target?.closest?.('input,textarea,select'))return;down=null;if(!usable())return;e.preventDefault();if(heat.hunt){press();return;}down=e.timeStamp;},true);
  root.addEventListener('keyup',e=>{if(e.code!=='Backquote'||down===null)return;const t=e.timeStamp-down;down=null;if(t<CFG.tap&&usable())press();},true);root.addEventListener('blur',()=>{down=null;});
  X.panel({id:'net79',label:T.tab,render(){const r=rec();return `<p>${X.esc(T.lead)}</p><p>${X.esc(T.stats(r.run,r.slept,r.cut))}</p><h3>${X.esc(T.prog)}</h3><div class="g">${PROGRAMS.map(p=>X.card(p.name,[p.text,T.cost(p.cost,p.trace),T.on(p.on.map(k=>T.k[k]).join(', '))])).join('')}</div>`;},on(){}});
  Object.assign(API,{devices,target,run,menu,press,leave,view:()=>view,trace:()=>heat,guard:s=>{heat.t=max(0,heat.t-60);heat.hunt=null;heat.guard=s;},heard:()=>heard,reveal,active:(id,k)=>(fx.get(id+k)||0)>clock,locked:()=>locked,record:rec,status:()=>({devices:devices().length,view:view?.d.id||null,trace:heat.t,hunt:!!heat.hunt,locked})});
})(typeof window!=='undefined'?window:globalThis);
