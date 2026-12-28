/* SOMA v79 — tirs de technologie : trois procédés posés sur des armes déjà au catalogue. Rien ne part sans viser.
 * Charge : la visée tenue accumule, le tir rend plus et coûte une munition de plus à pleine charge. Guidage : l'optique tient une cible
 * vue, dans un cône étroit. Rebond : la balle repart une fois d'un mur et perd deux cinquièmes de sa force. Le calcul d'impact, les
 * dégâts et le recul restent ceux du jeu natif. Aucun état enregistré. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,X=root.__SOMA_SPACES79__||(node?require('./spaces-runtime.js'):null),{tr,tf}=X,{sin,cos,abs,min,max,hypot,atan2,round,PI}=Math,wrap=a=>atan2(sin(a),cos(a));
  const TECH=Object.freeze({'bx-sodium':'charge','bx-mistral-l':'charge','bx-corniche-s':'guide','bx-gabian-9':'guide','bx-calanque-c8':'rebond','bx-silex':'rebond','alt-goeland':'guide','alt-frioul':'guide','alt-etoile':'charge','alt-burin':'rebond','alt-vallon':'rebond'});
  const CFG=Object.freeze({full:1.5,gain:1.2,cone:.075,lock:.55,loss:.6});
  const T={charge:tf('Charge {0} %','Charge {0}%'),lock:tr('Cible tenue','Target held'),seek:tr('Guidage…','Guiding…'),bounce:tr('Rebond calculé','Bounce computed')};
  /* Rayon horizontal contre blocked(x,z) : premier mur, sa normale (somme des directions bouchées) et la direction réfléchie. */
  function bounce(p,yaw,range,blocked){const dx=sin(yaw),dz=cos(yaw);let x=p.x,z=p.z;for(let d=.2;d<range;d+=.2){const nx=p.x+dx*d,nz=p.z+dz*d;if(!blocked(nx,nz)){x=nx;z=nz;continue;}let sx=0,sz=0;for(let i=0;i<32;i++){const a=i*PI/16;for(const r of [.3,.55])if(blocked(x+sin(a)*r,z+cos(a)*r)){sx+=sin(a);sz+=cos(a);}}const l=hypot(sx,sz);if(l<.5)return null;const n=[-sx/l,-sz/l],k=dx*n[0]+dz*n[1];if(k>=-.05)return null;return {x,z,d,n,yaw:atan2(dx-2*k*n[0],dz-2*k*n[1]),left:range-d};}return null;}
  const power=c=>1+CFG.gain*max(0,min(1,c));
  /* Cible la plus proche de l'axe, dans le cône et la portée. */
  function seek(eye,list,range,see){let best=null;for(const q of list){const d=hypot(q.x-eye.x,q.z-eye.z);if(d>range||d<1)continue;const a=abs(wrap(atan2(q.x-eye.x,q.z-eye.z)-eye.yaw));if(a<CFG.cone&&(!best||a<best.a)&&see(q))best={q,a};}return best?.q||null;}
  const API={version:'0.79.0',TECH,CFG,T,bounce,power,seek};root.__SOMA_TECH79__=API;if(node){module.exports=API;return;}

  const G=X.G,S=()=>X.S(),zone=()=>X.soma()?.zone,cam=()=>X.soma()?.camera,weapon=()=>G('WEAPONS')?.[S()?.weapon],mode=()=>TECH[weapon()?.id]||null,aiming=()=>root.__V28_ADS__===true&&!S()?.driving&&!root.__SOMA_NET79__?.view?.();
  const wall=(x,z)=>!!G('blocked')?.(zone(),x,z,.04),foes=()=>(zone()?.robots||[]).filter(q=>q.health>0&&(q.v32Enemy||q.hostile||q.kind==='security'||q.kind==='policeDrone'));
  let charge=0,held=null,heldT=0,firing=null,path=null,lines=[],clock=0,at=0,H=null,shown='';
  function step(dt){clock+=dt;lines=lines.filter(l=>l.until>clock);const m=aiming()?mode():null,c=cam();charge=m==='charge'&&G('reloadLeft')<=0?min(1,charge+dt/CFG.full):0;
    if(m==='guide'){if(clock-at>.1){at=clock;const q=seek(c,foes(),weapon().range,q=>!G('lineBlocked')?.(c.x,c.z,q.x,q.z));if(q!==held){held=q;heldT=0;}}if(held)heldT+=dt;}else{held=null;heldT=0;}
    if(m==='rebond'&&abs(c.pitch)<.3){if(clock-at>.12){at=clock;path=bounce(c,c.yaw,min(40,weapon().range),wall);}}else path=null;
    const t=m==='charge'?T.charge(round(charge*100)):m==='guide'&&held?(heldT>=CFG.lock?T.lock:T.seek):m==='rebond'&&path?T.bounce:'';if(t!==shown){shown=t;if(!H){H=document.createElement('div');H.id='tech79';H.setAttribute('role','status');H.style.cssText='position:fixed;left:50%;top:57%;transform:translateX(-50%);z-index:41;pointer-events:none;color:#ffe0a8;font:600 12px system-ui;text-shadow:0 0 6px #000,0 0 2px #000';document.body.appendChild(H);}H.textContent=t;H.hidden=!t;}}
  const ground=(x,q)=>{const z=zone(),g=root.__SOMA_TERRAIN56__;return g?.activeFor?.(z)?g.ground(z,x,q)??0:0;};
  function dots(g,a,b,y0,y1,col,n){for(let i=1;i<n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;g.box(x,y0+(y1-y0)*t,z,.05,.05,.05,col);}}
  function draw(g){const z=zone(),c=cam();if(!g||!z)return;if(path){const y=c.y+Math.tan(c.pitch)*path.d,e={x:path.x+sin(path.yaw)*4,z:path.z+cos(path.yaw)*4};g.box(path.x,y-.06,path.z,.12,.12,.12,[2.2,1.4,.4]);dots(g,path,e,y,y+Math.tan(c.pitch)*4,[1.9,1.2,.35],12);}
    if(held&&heldT>=CFG.lock){const y=ground(held.x,held.z)+(held.y||0),k=cos(c.yaw)*.5,j=-sin(c.yaw)*.5;for(const s of [-1,1])for(const h of [.3,1.7])g.box(held.x+k*s,y+h,held.z+j*s,.09,.09,.09,[2.3,.5,1.5]);}
    for(const l of lines)dots(g,l.a,l.b,l.y0,l.y1,[2.2,1.5,.5],16);}
  let top=0,sight=0;X.every(()=>{
    /* le calcul v0.61 s'installe après nous et ne rappelle pas le précédent : on se repose au-dessus */X.wrap('v34ResolveHit',base=>{const me=++sight;return function(range,...r){const o=base.call(this,range,...r);if(o||!firing||me!==sight)return o;const c=cam();
      if(firing.m==='guide'){const q=held;if(!q||heldT<CFG.lock||!(q.health>0)||hypot(q.x-c.x,q.z-c.z)>range||G('lineBlocked')?.(c.x,c.z,q.x,q.z))return o;const d=hypot(q.x-c.x,q.z-c.z),y=ground(q.x,q.z)+(q.y||0)+1.1;lines.push({a:{x:c.x,z:c.z},b:q,y0:c.y-.2,y1:y,until:clock+.18});return {enemy:q,part:"torso",distance:d,x:q.x,y,z:q.z};}
      if(firing.m==='rebond'){const p=bounce(c,c.yaw,range,wall);if(!p)return o;const k={x:c.x,y:c.y,z:c.z,yaw:c.yaw};let hit=null;try{c.x=p.x;c.z=p.z;c.y=k.y+Math.tan(c.pitch)*p.d;c.yaw=p.yaw;hit=base.call(this,p.left,...r);}finally{Object.assign(c,k);}const y=k.y+Math.tan(c.pitch)*p.d,e=hit||{x:p.x+sin(p.yaw)*min(12,p.left),z:p.z+cos(p.yaw)*min(12,p.left),y};lines.push({a:{x:p.x,z:p.z},b:{x:e.x,z:e.z},y0:y,y1:e.y,until:clock+.25});if(hit)firing.w.damage=firing.d*CFG.loss;return hit;}
      return o;};},true);
    X.wrap('shoot',base=>function(...a){const m=aiming()?mode():null,w=weapon();if(!m||!w||firing)return base.apply(this,a);const s=S(),n=s.statistics.shots,k=charge;firing={m,w,d:w.damage};try{if(m==='charge')w.damage=firing.d*power(k);return base.apply(this,a);}finally{w.damage=firing.d;firing=null;if(s.statistics.shots>n&&m==='charge'){const am=s.ammo[w.id];if(k>.95&&am?.mag>0)am.mag--;charge=0;}}});
    X.wrap('dynamicGeo',base=>function(...a){const g=base.apply(this,a);try{draw(g);}catch(e){X.err(e);}return g;});
    X.wrap('update',base=>{const me=++top;return function(dt,...r){const o=base.call(this,dt,...r);if(me===top&&G('paused')!==true&&zone())try{step(min(.1,max(0,Number(dt)||0)));}catch(e){X.err(e);}return o;};},true);});
  Object.assign(API,{status:()=>({mode:mode(),aiming:aiming(),charge,held:held?.id||null,locked:heldT>=CFG.lock,path})});
})(typeof window!=='undefined'?window:globalThis);
