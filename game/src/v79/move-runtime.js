/* SOMA v79 — saut court et franchissement (CROSS_SYSTEMS_SPEC § Exploration). Espace, à pied. Un obstacle ne se franchit que si sa
 * hauteur est connue et basse, et si l'arrivée est libre pour le moteur de collision existant ; sinon, simple saut sur place.
 * Aucun état sauvegardé, aucun avantage de tir. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,X=root.__SOMA_SPACES79__||(node?require('./spaces-runtime.js'):null),LOW=1.25,R=.38,{hypot,sin,cos,PI,abs}=Math;
  /* solids : [{x,z,w,d,h}] ; free(x,z) : le corps tient là. Rend l'arrivée, ou null. */
  function plan(p,yaw,solids,free){const dx=sin(yaw),dz=cos(yaw),hit=(x,z,s)=>abs(x-s.x)<s.w/2+R&&abs(z-s.z)<s.d/2+R;let first=null,top=0;
    for(let t=.15;t<=3.4;t+=.1){const x=p.x+dx*t,z=p.z+dz*t,on=solids.filter(s=>hit(x,z,s));if(on.some(s=>!(s.h<=LOW)))return null;if(on.length){if(t>1.4&&first===null)return null;first??=t;top=Math.max(top,...on.map(s=>s.h));continue;}if(first!==null)return free(x,z)?{x,z,top,len:t}:null;if(!free(x,z))return null;if(t>1.4)return null;}return null;}
  const API={version:'0.79.0',LOW,plan,before:[],airborne:()=>false};root.__SOMA_MOVE79__=API;if(node){module.exports=API;return;}
  let a=null,cool=0;const blocked=(...q)=>X.G('blocked')(...q),CAR=/car|taxi|van|bike|moto|scooter|berline|compact|pod/i;
  function solids(z){const d=X.current();if(d)return X.scene(d.id).solids.map(s=>({x:s.x,z:s.z,w:s.w,d:s.d,h:s.h}));return (z.vehicles||[]).filter(v=>!v.hidden&&CAR.test(v.kind||'')&&abs(v.speed||0)<.3&&!(v.y>.5)).map(v=>{const s=abs(sin(v.heading||0)),c=abs(cos(v.heading||0)),w=v.w||1.9,l=v.l||4.4;return {x:v.x,z:v.z,w:w*c+l*s,d:w*s+l*c,h:/van/i.test(v.kind)?2:1.2};});}
  /* `before` : un autre geste du corps (plonger, grimper…) peut prendre la touche avant le saut. */function jump(){for(const f of API.before)if(f())return 'taken';const s=X.soma(),z=s?.zone,c=s?.camera,st=X.S();if(!z||!c||a||performance.now()<cool||st.driving||root.__SOMA_V42__?.isCrouched?.()===true)return false;if(!X.current()&&!z.v52CellId||X.current()?.id==='play-fonds')return false;
    const q=plan(c,c.yaw,solids(z),(x,y)=>!blocked(z,x,y));a={t:0,dur:q?.45+q.len*.12:.46,h:q?Math.max(.55,q.top*.75):.55,from:{x:c.x,z:c.z},to:q,add:0};if(q)root.dispatchEvent(new CustomEvent('soma79:vault',{detail:{top:q.top}}));return q?'vault':'jump';}
  function step(dt,c){a.t+=dt;const k=Math.min(1,a.t/a.dur);if(a.to){const e=k*k*(3-2*k);c.x=a.from.x+(a.to.x-a.from.x)*e;c.z=a.from.z+(a.to.z-a.from.z)*e;}const y=a.h*4*k*(1-k);/* le terrain repose l'œil au sol à chaque image dehors ; dedans, on retire d'abord l'ancien décalage */if(!X.soma().zone.v52CellId)c.y-=a.add;c.y+=y;a.add=y;if(k>=1){if(!X.soma().zone.v52CellId)c.y-=y;a=null;cool=performance.now()+180;}}
  /* Le relief repose l'œil au sol après chaque mise à jour : le décalage du saut s'ajoute donc tout au-dessus, et une seule fois. */
  let last=0;X.every(()=>X.wrap('update',base=>{const me=++last;return function(dt,...r){const z=X.soma()?.zone,o=base.call(this,dt,...r);if(a&&me===last){if(X.soma()?.zone!==z||X.S()?.driving)a=null;else if(X.G('paused')!==true)step(Math.min(.1,Number(dt)||0),X.soma().camera);}return o;};},true));
  root.addEventListener('keydown',e=>{if(e.code!=='Space'||e.repeat||/* pas de contrôle de defaultPrevented : les commandes natives l'appliquent toujours à Espace */X.G('paused')===true||document.querySelector('.modal.open')||e.target?.closest?.('input,textarea,select,button'))return;jump();});
  Object.assign(API,{jump,/* élan donné par un autre module : l'arrivée doit déjà être libre */leap:(to,h,dur)=>{const c=X.soma()?.camera;if(!c||a)return false;a={t:0,dur,h,from:{x:c.x,z:c.z},to,add:0};return true;},airborne:()=>!!a});
})(typeof window!=='undefined'?window:globalThis);
