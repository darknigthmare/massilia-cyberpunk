/* SOMA v79 — écran discret : chaque panneau n'apparaît que lorsqu'il a quelque chose de nouveau à dire. Rien n'est supprimé :
 * la touche ² (à gauche du 1) montre tout tant qu'elle est tenue, et le menu pause rend l'affichage complet. Les panneaux gardent
 * leurs propriétaires ; seule leur visibilité change. Attribution des données et alertes restent toujours visibles.
 * État : `state.flags.hud79`. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,X=root.__SOMA_SPACES79__||(node?require('./spaces-runtime.js'):null),{tr}=X,FLAG='hud79';
  const T={label:tr('Écran de jeu','Game display'),quiet:tr('Discret — tenir ² pour tout voir','Discreet — hold ² to see everything'),full:tr('Complet','Full')};
  /* toujours : jamais masqué. nouveau : montré quand le texte change (chiffres compris ou non). demande : seulement avec ² ou en complet. */
  const RULE=Object.freeze({notice:'toujours',policeHud:'toujours','v45-pursuit':'toujours',bossHud:'toujours',cyberHud27:'toujours','v42-target-hud':'toujours','v42-hackbar':'toujours','v42-channel':'toujours','v43-channel':'toujours','v45-channel':'toujours','v72-netrunner-hud':'toujours','v54-attribution':'toujours',vehicleHud:'toujours',trackedObjective:'toujours',
    stats:'chiffres',weapon:'chiffres','v44-gps':'mots',nightObjective:'mots','v45-tracker':'mots','v43-cred':'chiffres',level27:'chiffres','v70-hud':'mots','v32-hud':'mots','v33-hud':'mots','v43-tracker':'mots','v45-route':'mots','v44-vehicle-hud':'mots','.topbar':'zone',topbar:'zone'});
  const HOLD=6000,START=9000;
  const key=(mode,t)=>mode==='mots'?t.replace(/[\d.,:%/+−-]+/g,'').replace(/\s+/g,' ').trim():t.replace(/\s+/g,' ').trim();
  /* m : { text, at } mémoire du panneau. o : { mode, text, now, alert, peek }. */
  function visible(m,o){if(o.peek||o.mode==='toujours')return true;if(o.mode===undefined||o.mode==='demande')return false;const k=key(o.mode,o.text);if(m.text!==k){m.at=m.text===undefined?o.now+START-HOLD:o.now;m.text=k;}return !!o.alert||o.now-m.at<HOLD;}
  const normalize=r=>({v:1,full:!!(r&&r.v===1&&r.full===true)});
  const API={version:'0.79.0',FLAG,T,RULE,HOLD,normalize,key,visible};root.__SOMA_HUD79__=API;if(node){module.exports=API;return;}

  const store=X.store(FLAG,normalize),mem=new Map(),S=X.S;let peek=false,off=0;
  const css=document.createElement('style');css.textContent='body.soma-v72 #v72-hud-layout [data-v72-hud].hud79-off{display:none!important}body.hud79 #v72-hud-layout [data-v72-hud]{animation:hud79 .28s ease-out}@keyframes hud79{from{opacity:0}to{opacity:1}}@media(prefers-reduced-motion:reduce){body.hud79 #v72-hud-layout [data-v72-hud]{animation:none}}';document.head.appendChild(css);
  const low=(s)=>{const n=v=>Number(v),h=n(s.health),mh=n(s.maxHealth)||100;return h<mh*.55;};
  function sync(){const s=S(),box=document.getElementById('v72-hud-layout');if(!s||!box)return;const full=store.get().full,calm=!!s.settings?.reduceMotion,now=performance.now();document.body.classList.toggle('hud79',!full&&!calm);off=0;
    const fight=!full&&((Number(s.police?.level)||0)>0||(X.soma()?.zone?.robots||[]).some(q=>q.hostile&&q.health>0&&(q.v32State==='combat'||q.alert>.6||q.aware===true))||now-shot<HOLD);
    for(const e of box.querySelectorAll('[data-v72-hud]')){const id=e.dataset.v72Hud.replace(/^\./,''),mode=RULE[id];let m=mem.get(e);if(!m)mem.set(e,m={});
      const text=mode==='zone'?(e.querySelector('.zone')?.firstChild?.textContent||''):mode&&mode!=='toujours'?e.textContent:'',show=visible(m,{mode:mode==='zone'?'mots':mode,text,now,peek:full||peek,alert:id==='stats'?fight||low(s):id==='weapon'?fight:false});const hide=!show||id==='notice'&&!full&&!e.textContent.trim();/* un bandeau de message vide n'a rien à dire */e.classList.toggle('hud79-off',hide);if(hide)off++;}
    menu();}
  let shot=-1e9;X.every(()=>X.wrap('shoot',base=>function(...a){shot=performance.now();return base.apply(this,a);}));
  function set(full){const r=store.get();r.full=!!full;store.set(r);X.persist();sync();}
  function menu(){const acts=document.querySelector('#pause .actions');if(!acts)return;let el=document.getElementById('hud79-mode');if(!el){el=document.createElement('label');el.id='hud79-mode';el.style.cssText='display:flex;gap:8px;align-items:center';el.innerHTML=`<span>${T.label}</span><select><option value="0">${T.quiet}</option><option value="1">${T.full}</option></select>`;el.querySelector('select').onchange=e=>set(e.target.value==='1');acts.appendChild(el);}const q=el.querySelector('select'),v=store.get().full?'1':'0';if(document.activeElement!==q&&q.value!==v)q.value=v;}
  /* tenue 350 ms : un appui bref sur la même touche appartient au réseau de rue */
  let wait=0;const show=v=>{clearTimeout(wait);wait=0;if(peek!==v){peek=v;sync();}};
  root.addEventListener('keydown',e=>{if(e.code!=='Backquote'||peek||wait||document.querySelector('.modal.open')||e.target?.closest?.('input,textarea,select'))return;wait=setTimeout(()=>show(true),350);});
  root.addEventListener('keyup',e=>{if(e.code==='Backquote')show(false);});root.addEventListener('blur',()=>show(false));
  setInterval(()=>{try{sync();}catch(e){X.err(e);}},250);
  Object.assign(API,{sync,set,hidden:()=>off,mode:()=>store.get().full?'complet':'discret',peeking:()=>peek});
})(typeof window!=='undefined'?window:globalThis);
