/* SOMA v79 — gestes de combat à la première personne (GAMEPLAY_BIBLE § Chair et combat, § Arsenal : filet de contention, brouilleur,
 * lanceur EMP). Lancer un engin, frapper au corps à corps sans tuer, glisser, se pencher, choisir la cadence. Charge IEM et brume :
 * mêmes consommables que les touches F1–F4, simplement lancés. Leurre et filet : réserve dans `state.flags.kit79`. Aucun engin ne
 * blesse un habitant ; la fumée coupe la vue dans les deux sens et n'arrête pas les balles. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,X=root.__SOMA_SPACES79__||(node?require('./spaces-runtime.js'):null),{tr,tf}=X,FLAG='kit79',{sin,cos,abs,min,max,hypot,PI,atan2,floor}=Math,clamp=(v,a,b)=>max(a,min(b,v));
  const GEAR=Object.freeze([
    {id:'iem',item:'empCharge',name:tr('Charge IEM','EMP charge'),r:5.5,fuse:1.1,col:[.4,1.4,2.2],text:tr('Machines et drones à l’arrêt huit secondes, armes brouillées.','Machines and drones stopped for eight seconds, weapons jammed.')},
    {id:'brume',item:'smokeCapsule',name:tr('Capsule de brume','Mist capsule'),r:4.6,fuse:.8,last:11,col:[.8,.85,.9],text:tr('Un nuage coupe la vue des deux côtés. Les balles passent.','A cloud blocks sight on both sides. Bullets go through.')},
    {id:'leurre',max:4,price:35,name:tr('Leurre sonore','Sound decoy'),r:0,fuse:1.3,col:[2,1.1,.2],text:tr('Imite une fusillade : on vient voir là-bas, pas ici.','Mimics a gunfight: they go and look there, not here.')},
    {id:'filet',max:3,price:60,name:tr('Filet de contention','Restraint net'),r:2.8,fuse:.35,col:[1.8,.4,1.3],text:tr('Immobilise sept secondes ; un coup suffit alors à maîtriser, sans tuer. Les cibles lourdes se dégagent en trois.','Pins for seven seconds; one blow then subdues, without killing. Heavy targets break free in three.')}].map(Object.freeze));
  const BY=Object.fromEntries(GEAR.map(g=>[g.id,g])),MODES=Object.freeze(['auto','rafale','coup']),START=Object.freeze({leurre:2,filet:1});
  const T={mode:{auto:tr('Tir continu','Automatic fire'),rafale:tr('Rafale de trois','Three-round burst'),coup:tr('Coup par coup','Single shot')},slow:tr('Cette arme tire déjà coup par coup.','This weapon already fires single shots.'),none:tf('{0} : réserve vide.','{0}: none left.'),pick:tf('{0} · {1} en réserve','{0} · {1} left'),
    hit:tr('Coup porté','Blow landed'),down:tr('Maîtrisé sans le tuer.','Subdued without killing.'),police:tr('coup porté à une unité de sécurité','blow landed on a security unit'),lean:tr('Penché','Leaning'),ready:tf('Lancer : {0} — relâchez','Throw: {0} — release'),
    tab:tr('Équipement de main','Hand gear'),lead:tr('F bref : frapper. F maintenu (ou bouton du milieu) : viser, relâcher pour lancer. 9 : cadence de tir. X maintenu : roue d’équipement. Accroupi en visant : gauche et droite pour se pencher. Courir puis C : glisser.','Tap F: strike. Hold F (or middle button): aim, release to throw. 9: fire mode. Hold X: gear wheel. Crouched while aiming: left and right to lean. Sprint then C: slide.'),
    buy:tf('Acheter — {0} crédits','Buy — {0} credits'),poor:tr('Crédits insuffisants.','Not enough credits.'),full:tr('Réserve pleine.','Reserve full.'),stock:tf('{0} / {1}','{0} / {1}'),use:tr('Prendre en main','Take in hand'),inhand:tr('En main','In hand')};

  /* ---- règles pures ---- */
  const normalize=r=>{const o={v:1,stock:{...START},gear:'iem',mode:{}};if(!r||typeof r!=='object'||r.v!==1)return o;for(const g of GEAR)if(g.max)o.stock[g.id]=Number.isFinite(r.stock?.[g.id])?clamp(floor(r.stock[g.id]),0,g.max):START[g.id];if(BY[r.gear])o.gear=r.gear;
    if(r.mode&&typeof r.mode==='object')for(const [k,v] of Object.entries(r.mode).slice(0,40))if(/^[a-z0-9-]{1,40}$/i.test(k)&&MODES.includes(v)&&v!=='auto')o.mode[k]=v;return o;};
  /* Vol d'un engin : rebonds sur les murs (axe par axe) et le sol. free(x,z) : passage ; floor(x,z) : sol. */
  function flight(p,dt,free,ground){p.vy-=9.8*dt;const nx=p.x+p.vx*dt,nz=p.z+p.vz*dt;if(free(nx,p.z))p.x=nx;else{p.vx*=-.42;p.hits=(p.hits||0)+1;}if(free(p.x,nz))p.z=nz;else{p.vz*=-.42;p.hits=(p.hits||0)+1;}p.y+=p.vy*dt;const g=ground(p.x,p.z)+.06;if(p.y<g){p.y=g;if(p.vy<-1.2)p.hits=(p.hits||0)+1;p.vy=abs(p.vy)>1.2?-p.vy*.34:0;p.vx*=.62;p.vz*=.62;p.rest=true;}p.t+=dt;return p;}
  const throwAt=(c,power=13)=>{const k=cos(c.pitch),d=[sin(c.yaw)*k,sin(c.pitch),cos(c.yaw)*k];return {x:c.x+d[0]*.4-cos(c.yaw)*.18,y:c.y+d[1]*.4-.12,z:c.z+d[2]*.4+sin(c.yaw)*.18,vx:d[0]*power,vy:d[1]*power+3.1,vz:d[2]*power,t:0};};
  /* Un segment traverse-t-il un nuage ? */
  const cuts=(x0,z0,x1,z1,c)=>{const dx=x1-x0,dz=z1-z0,l=dx*dx+dz*dz||1e-6,t=clamp(((c.x-x0)*dx+(c.z-z0)*dz)/l,0,1);return hypot(x0+dx*t-c.x,z0+dz*t-c.z)<c.r;};
  /* Gâchette : m = { mode, held, fired } ; vrai si le coup part. */
  const trigger=(m,mode)=>mode==='auto'||m.fired<(mode==='rafale'?3:1);
  /* Coup porté : contondant, jamais mortel ; une cible prise au filet est maîtrisée d'un coup. */
  const strike=(q,netted)=>netted||q.health<=24?0:q.health-(q.armor>.3?14:24);
  const API={version:'0.79.0',GEAR,MODES,normalize,flight,throwAt,cuts,trigger,strike};root.__SOMA_KIT79__=API;if(node){module.exports=API;return;}

  /* ================= navigateur ================= */
  const G=X.G,S=()=>X.S(),zone=()=>X.soma()?.zone,cam=()=>X.soma()?.camera,rec=()=>normalize(S()?.flags?.[FLAG]),put=r=>{const s=S();if(s){s.flags??={};s.flags[FLAG]=r;}};
  const flying=[],clouds=[],nets=new Map(),trig={held:false,fired:0};let aim=0,slide=null,lean=0,cool=0,kick=0,fast=0,was=false,clock=0;
  const foot=()=>!!zone()&&!S()?.driving&&S()?.health>0&&G('paused')!==true&&!(root.__SOMA_OUTDOOR79__?.mode?.()&&root.__SOMA_OUTDOOR79__.mode()!=='roof'),calmPlace=()=>{const z=zone();return X.current()||G('isNightZone')?.(z);};
  const floorAt=z=>(x,q)=>{const T=root.__SOMA_TERRAIN56__;if(z.v52CellId&&T?.activeFor?.(z)){const h=T.ground(z,x,q);return Number.isFinite(h)?h:cam().y-1.7;}return 0;};
  const cons=()=>G('v28State')?.()?.consumables,count=g=>g.item?(cons()?.[g.item]||0):rec().stock[g.id];
  function spend(g){if(count(g)<1)return false;if(g.item)cons()[g.item]--;else{const r=rec();r.stock[g.id]--;put(r);}try{G('v28UpdateQuickHUD')?.();}catch{}return true;}
  const gear=()=>BY[rec().gear];
  function select(id){if(!BY[id])return false;const r=rec();r.gear=id;put(r);X.say(T.pick(BY[id].name,count(BY[id])),1.6);return true;}
  function launch(){aim=0;const g=gear();if(!foot())return false;if(calmPlace()){return false;}if(!spend(g)){X.say(T.none(g.name),2);return false;}flying.push({...throwAt(cam()),g,zone:zone().id});sound('throw');kick=.02;return true;}
  const sound=n=>{G('audio')?.(n==='throw'?'use':'hit');};
  const foes=()=>(zone()?.robots||[]).filter(q=>q.health>0&&(q.v32Enemy||q.hostile||q.kind==='security'||q.kind==='policeDrone'||q.v42Camera));
  const hack=(q,o)=>{const V=root.__SOMA_V42__?.state?.();if(!V)return;const z=V.hacks[zone().id]??={},e=z[q.id]??={cooldown:{},blind:0,lock:0,jam:0};for(const k in o)e[k]=max(e[k]||0,o[k]);};
  function burst(p){const g=p.g,near=foes().filter(q=>hypot(q.x-p.x,q.z-p.z)<g.r);clouds.push({x:p.x,y:p.y,z:p.z,r:g.id==='brume'?.6:0,R:g.r,t:0,g,last:g.last||.6,zone:p.zone});sound('burst');root.dispatchEvent(new CustomEvent('soma79:gear',{detail:{id:g.id,x:p.x,z:p.z,hit:near.length}}));
    if(g.id==='iem')for(const q of near){if(root.__SOMA_V42__?.isMachine?.(q)??!q.v32Enemy){hack(q,{lock:8,jam:8,blind:5});q.v28DisabledUntil=performance.now()+8000;}else hack(q,{jam:4});}
    if(g.id==='filet')for(const q of near){const heavy=/heavy|turret|boss/.test(q.v32Role||'')||q.v26BossId;if(q.v26BossId)continue;hack(q,{lock:heavy?3:7,jam:heavy?2:7});nets.set(q,clock+(heavy?3:7));}
    if(g.id==='leurre')decoy(p);}
  /* Le bruit passe par le propriétaire de la perception : un tir entendu à l'endroit du leurre. */
  function decoy(p){const c=cam(),s=S(),k={x:c.x,z:c.z,w:s.weapon},W=G('WEAPONS'),i=W?.findIndex(w=>w.id==='pistol');try{c.x=p.x;c.z=p.z;if(W?.[s.weapon]?.kind==='mêlée'&&i>=0)s.weapon=i;root.__SOMA_PERCEPTION70__?.recordShot?.();}finally{c.x=k.x;c.z=k.z;s.weapon=k.w;}}
  function hit(){if(!foot()||clock<cool||calmPlace())return false;cool=clock+.62;kick=.05;const c=cam(),B=G('lineBlocked'),q=foes().map(q=>({q,d:hypot(q.x-c.x,q.z-c.z),a:abs(Math.atan2(sin(atan2(q.x-c.x,q.z-c.z)-c.yaw),cos(atan2(q.x-c.x,q.z-c.z)-c.yaw)))})).filter(o=>o.d<2.35&&o.a<.75&&!B?.(c.x,c.z,o.q.x,o.q.z)).sort((a,b)=>a.d-b.d)[0]?.q;try{const r=G('v28VM');if(r)r.blade=1;}catch{}if(!q){sound('throw');return 'air';}
    const net=(nets.get(q)||0)>clock,h=strike(q,net&&!q.v26BossId);q.health=q.v26BossId?max(1,q.health-10):h;q.suppressed=1.2;hack(q,{lock:.9,jam:.6});sound('hit');const dx=q.x-c.x,dz=q.z-c.z,d=hypot(dx,dz)||1,b=G('blocked');for(const k of [.8,.4])if(!b?.(zone(),q.x+dx/d*k,q.z+dz/d*k,.35)){q.x+=dx/d*k;q.z+=dz/d*k;break;}
    if(q.kind==='policeDrone'||q.kind==='security'&&!q.v32Enemy)G('raisePoliceHeat')?.(8,T.police);if(q.health<=0){q.health=0;q.state='disabled';q.hostile=false;q.detect=0;nets.delete(q);X.say(T.down,2);root.dispatchEvent(new CustomEvent('soma79:subdued',{detail:{id:q.id}}));}else X.say(T.hit,.8);return q.health<=0?'down':'hit';}
  function cycle(){const w=G('WEAPONS')?.[S().weapon];if(!w||!foot())return;if(!(w.rate<.3)||w.kind==='mêlée'){X.say(T.slow,2);return;}const r=rec(),m=MODES[(MODES.indexOf(r.mode[w.id]||'auto')+1)%3];if(m==='auto')delete r.mode[w.id];else r.mode[w.id]=m;put(r);trig.fired=0;X.say(T.mode[m],1.4);return m;}
  const modeOf=()=>{const w=G('WEAPONS')?.[S().weapon];return w&&w.rate<.3&&w.kind!=='mêlée'?rec().mode[w.id]||'auto':'auto';};
  function step(dt){clock+=dt;const z=zone(),c=cam(),B=G('blocked'),fl=floorAt(z);
    for(let i=flying.length-1;i>=0;i--){const p=flying[i];if(p.zone!==z.id){flying.splice(i,1);continue;}for(let k=0,n=max(1,Math.ceil(dt/.02));k<n;k++)flight(p,dt/n,(x,q)=>!B(z,x,q,.08),fl);if(p.t>p.g.fuse&&(p.rest||p.hits||p.t>p.g.fuse+1.4)){flying.splice(i,1);burst(p);}}
    for(let i=clouds.length-1;i>=0;i--){const q=clouds[i];q.t+=dt;if(q.g.id==='brume')q.r=min(q.R,q.r+dt*5)*(q.t>q.last-1.5?.985:1);if(q.t>q.last||q.zone!==z.id)clouds.splice(i,1);}
    for(const [q,t] of nets)if(t<clock||!(q.health>0))nets.delete(q);
    /* glissade : une course, puis C */
    const K=G('keys'),crouch=root.__SOMA_V42__?.isCrouched?.()===true,run=(K.has('ShiftLeft')||K.has('ShiftRight'))&&(K.has('KeyW')||K.has('KeyZ'));if(run&&!crouch)fast=clock;if(crouch&&!was&&!slide&&clock-fast<.3&&foot())slide={t:0,x:sin(c.yaw),z:cos(c.yaw)};was=crouch;
    if(slide){slide.t+=dt;const v=7.2*max(0,1-slide.t/.85)*dt,x=c.x+slide.x*v,q=c.z+slide.z*v;if(slide.t>.85||!foot()||B(z,x,q,.38))slide=null;else{c.x=x;c.z=q;}}
    if(kick>0){c.pitch=clamp(c.pitch-kick*dt*3,-1.15,1.15);kick=max(0,kick-dt*.3);}
    if(aim&&!foot())aim=0;}
  /* Se pencher : le corps se décale vraiment, donc la vue, le tir et l'exposition aussi. */
  const peek=()=>foot()&&root.__V28_ADS__===true&&root.__SOMA_V42__?.isCrouched?.()===true;
  function bend(dt,side){const c=cam(),z=zone(),want=side*.62,n=lean<want?min(want,lean+dt*3.4):max(want,lean-dt*3.4),d=n-lean;if(!d)return;const x=c.x-cos(c.yaw)*d,q=c.z+sin(c.yaw)*d;if(G('blocked')(z,x,q,.24))return;c.x=x;c.z=q;lean=n;}
  function draw(g){const z=zone();if(!g||!z)return;for(const p of flying)g.box(p.x,p.y,p.z,.11,.11,.11,p.g.col);
    if(aim){const p=throwAt(cam()),B=G('blocked'),fl=floorAt(z);for(let i=0;i<46;i++){flight(p,.035,(x,q)=>!B(z,x,q,.08),fl);if(i%2)g.box(p.x,p.y,p.z,.05,.05,.05,gear().col);if(p.rest)break;}g.cyl(p.x,p.y-.04,p.z,max(.3,gear().r||.5),.03,gear().col.map(v=>v*.35),22);}
    for(const q of clouds){if(q.g.id==='brume'){const n=26,fade=min(1,q.t*2,(q.last-q.t));for(let i=0;i<n;i++){const u=X.hash('b'+i)%1000/1000,a=i*2.4+q.t*.12*(i%2?1:-1),d=q.r*Math.sqrt(u)*.82,s=(1.1+.8*((i*7)%5)/5)*fade;if(root.__SOMA_CITY79__?.puff?.(q.x+cos(a)*d,q.y+.35+((i*37)%19)/19*1.6,q.z+sin(a)*d,s*1.15,[.7,.74,.8],.85*fade,u))continue;g.box(q.x+cos(a)*d,q.y+.15+((i*37)%19)/19*1.7,q.z+sin(a)*d,s,s*.8,s,[.55,.6,.66].map(v=>v*(.85+.3*u)));}}
      else if(q.g.r){const k=q.t/q.last,R=q.R*Math.sqrt(k);for(let i=0;i<20;i++){const a=i*PI/10;g.box(q.x+cos(a)*R,q.y+.2+.5*sin(i*2.1),q.z+sin(a)*R,.16,.16,.16,q.g.col.map(v=>v*(1-k)));}}else g.box(q.x,q.y+.1,q.z,.2,.2,.2,q.g.col);}
    for(const [q] of nets){const y=floorAt(z)(q.x,q.z);for(let i=0;i<8;i++){const a=i*PI/4;g.box(q.x+cos(a)*.42,y+.1,q.z+sin(a)*.42,.05,1.5,.05,[1.3,.3,1]);if(i%2)g.box(q.x,y+.35+i*.17,q.z,.84,.04,.84,[1.1,.25,.9]);}}}
  let top=0,gun=0;
  X.every(()=>{
    X.wrap('lineBlocked',base=>function(x0,z0,x1,z1,...r){for(const c of clouds)if(c.g.id==='brume'&&c.r>1&&cuts(x0,z0,x1,z1,c))return true;return base.call(this,x0,z0,x1,z1,...r);},true);
    X.wrap('shoot',base=>{const me=++gun;return function(...a){if(me!==gun)return base.apply(this,a);if(aim)return;const m=modeOf();if(m!=='auto'&&trig.held&&!trigger(trig,m))return;const s=S().statistics,n=s?.shots||0,r=base.apply(this,a);if((s?.shots||0)>n)trig.fired++;return r;};},true);
    X.wrap('move',base=>function(dt,...r){const K=G('keys');if(!peek()){if(lean)bend(dt,0);return base.call(this,dt,...r);}const D=['KeyD','KeyA','KeyQ'].filter(k=>K.has(k)),side=(D.includes('KeyD')?1:0)-(D.length-(D.includes('KeyD')?1:0)>0?1:0);D.forEach(k=>K.delete(k));let o;try{o=base.call(this,dt,...r);}finally{D.forEach(k=>K.add(k));}bend(min(.1,dt),side);return o;});
    X.wrap('dynamicGeo',base=>function(...p){const g=base.apply(this,p);try{draw(g);}catch(e){X.err(e);}return g;});
    X.wrap('update',base=>{const me=++top;return function(dt,...r){const o=base.call(this,dt,...r);if(me===top&&G('paused')!==true&&zone())try{step(min(.1,max(0,Number(dt)||0)));}catch(e){X.err(e);}return o;};},true);});
  const free=e=>!e.repeat&&G('paused')!==true&&!document.querySelector('.modal.open')&&!e.target?.closest?.('input,textarea,select')&&!S()?.driving;
  const hold=()=>{if(!foot()||calmPlace())return;const g=gear();if(!count(g)){X.say(T.none(g.name),2);return;}aim=1;X.say(T.ready(g.name),1.2);};
  /* F bref : coup ; F maintenu : engin. La planque garde son propre F. La durée se lit sur l'horodatage des événements : une image très longue ne change pas le geste. */
  let fAt=0,fT=0;const HOLD=260,letGo=e=>{clearTimeout(fT);const t=fAt;fAt=0;if(t&&e.timeStamp-t<HOLD){aim=0;return hit();}if(aim)return launch();if(t&&e.timeStamp-t<600)hit();};
  root.addEventListener('keydown',e=>{if(!free(e))return;if(e.code==='KeyF'&&!G('v28AtHideout')?.()){if(foot()&&!calmPlace()&&!fAt){e.preventDefault();fAt=e.timeStamp||performance.now();fT=setTimeout(()=>{if(fAt)hold();},HOLD);}}else if(e.code==='Digit9'){e.preventDefault();cycle();}},true);
  root.addEventListener('keyup',e=>{if(e.code==='KeyF'&&(fAt||aim))letGo(e);},true);
  root.addEventListener('mousedown',e=>{if(e.button===0){trig.held=true;trig.fired=0;}if(e.button===1&&free(e)&&document.pointerLockElement){e.preventDefault();hold();}},true);root.addEventListener('mouseup',e=>{if(e.button===0){trig.held=false;trig.fired=0;}if(e.button===1&&aim)launch();},true);root.addEventListener('blur',()=>{trig.held=false;aim=0;fAt=0;clearTimeout(fT);});
  X.panel({id:'kit79',label:T.tab,render(){const r=rec();return `<p>${X.esc(T.lead)}</p><div class="g">${GEAR.map(g=>X.card(g.name,[g.text,T.stock(count(g),g.max||3)],X.button(r.gear===g.id?T.inhand:T.use,'gear',g.id,r.gear===g.id)+(g.price?X.button(T.buy(g.price),'buy',g.id,count(g)>=g.max):''),r.gear===g.id?'ok':'')).join('')}</div>`;},
    on(k,id){const g=BY[id];if(!g)return;if(k==='gear')select(id);if(k==='buy'&&g.max){const r=rec();if(r.stock[id]>=g.max)X.say(T.full,2);else if(!X.pay(g.price))X.say(T.poor,2);else{r.stock[id]++;put(r);X.persist();}}}});
  Object.assign(API,{select,launch,hold,hit,decoy,cycle,mode:modeOf,count:id=>count(BY[id]),gear:()=>gear().id,clouds:()=>clouds,flying:()=>flying,nets,sliding:()=>!!slide,leaning:()=>lean,record:rec,burst:(id,x,z)=>burst({x,y:floorAt(zone())(x,z)+.06,z,g:BY[id],zone:zone().id}),tick:step});
})(typeof window!=='undefined'?window:globalThis);
