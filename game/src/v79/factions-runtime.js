/* SOMA v79 factions: faction standing is a view over the existing owner
 * state.reputation[district]; the origin of a new continuity lives in the
 * existing state.flags record ('origin.district'). No new save domain, no
 * localStorage key. Tier effects wrap the existing v27 shop owners. */
(function(root){
  'use strict';
  const ART='art/illustrations/';
  const ORIGIN_FLAG='origin.district';
  const UNKNOWN='inconnue';
  const LIMIT=100; // same bound as the v43 reputation owner (v43RepAdd)
  // Thresholds follow the existing scale: rewards are +1..+4, dialogue/police gates use >=2,
  // and the codex already reads ±2 / ±5.
  const TIERS=Object.freeze([
    {id:'hostile',label:'Hostile',max:-5,price:null,service:false},
    {id:'mefiant',label:'Méfiant',max:-2,price:0.10,service:true},
    {id:'neutre',label:'Neutre',max:1,price:0,service:true},
    {id:'favorable',label:'Favorable',max:4,price:-0.05,service:true},
    {id:'allie',label:'Allié',max:Infinity,price:-0.10,service:true}
  ].map(Object.freeze));
  const FACTIONS=Object.freeze({
    couronne:'SÔMA Concessions',corniche:'Directoire Euromed',port:'Phocée Libre',velours:'Réseau Velours',
    forge:'Chirurgiens de Craie',if:'Maison d’If',calanques:'Chœur du Mistral',station:'Cellule NULL'});
  /* Cultural factions without a native district (KŌSA, Passage Hikari, Cours Julien): the v37
   * validator only accepts district keys in state.reputation (knownKeys), so their standing lives
   * in one record of the generic state.flags owner (same owner as the origin). Same scale and
   * bound. KŌSA is a cultural reputation, distinct from territorial control: it has no rival. */
  const EXTRA_FLAG='factions79.reputation';
  const EXTRA=Object.freeze({kosa:'KŌSA'});
  const ALL=Object.freeze({...FACTIONS,...EXTRA});
  // First rival first: rivalOf keeps the historical SÔMA/NULL answer.
  const RIVALS=Object.freeze({couronne:Object.freeze(['station']),station:Object.freeze(['couronne'])});
  const ORIGIN_REPUTATION=3;
  // Starting contact = an existing NARRATIVE message thread of the district (opened with its 'base' entry).
  const ORIGINS=Object.freeze([
    {district:'couronne',thread:'eva-giraud',contact:'Éva Giraud',debt:14,
     text:'Ancien cadre sous bail des Concessions. Dette allégée, mais la Cellule NULL se méfie de vous.'},
    {district:'corniche',thread:'maelle-vernier',contact:'Dr Maëlle Vernier',debt:20,
     text:'Enfance sur le littoral certifié. Les cliniques vous connaissent ; la dette reste modérée.'},
    {district:'port',thread:'lina-marceau',contact:'Lina Marceau',debt:30,
     text:'Né sur les quais superposés. Les dockers vous couvrent, la dette est celle de tout le port.'},
    {district:'velours',thread:'nara-velvet',contact:'Nara Velvet',debt:34,
     text:'Artiste des Docks de Velours. Le Réseau défend vos droits somatiques.'},
    {district:'forge',thread:'marin-rojas',contact:'Marin Rojas',debt:38,
     text:'Ouvrier du réemploi à Aubagne. Prothèses reconstruites, crédits rares.'},
    {district:'if',thread:'aicha-ben-salem',contact:'Aïcha Ben Salem',debt:46,
     text:'Sortie de détention subjective. Une avocate vous attend ; la dette a couru pendant la peine.'},
    {district:'calanques',thread:'ysee-arnaud',contact:'Ysée Arnaud',debt:26,
     text:'Plongée et recherche dans les falaises. Le Chœur du Mistral vous a appris à écouter.'},
    {district:'station',thread:'naima-khel',contact:'Naïma Khel',debt:42,
     text:'Bail effacé, refuge à Station Zéro. NULL vous protège ; SÔMA réclame toujours son actif.'},
    // Passage Hikari (Cours Julien): no native message thread for Camille Ishikawa; she is met at the Jardin des Lanternes.
    {district:'hikari',faction:'kosa',label:'Passage Hikari',thread:null,contact:'Camille Ishikawa',portrait:'portrait-camille-ishikawa',debt:30,
     text:'Vous avez grandi entre les escaliers du Cours Julien et les bornes de Circuit 16. KŌSA vous connaît ; personne ne vous y recrute.'}
  ].map(Object.freeze));
  const ORIGIN_BY_DISTRICT=Object.freeze(Object.fromEntries(ORIGINS.map(o=>[o.district,o])));

  // ---- Pure helpers (exported for tests) ----
  function num(v){return Number.isFinite(v)?v:0;}
  function clampRep(v){return Math.max(-LIMIT,Math.min(LIMIT,Math.round(v)));}
  function tierOf(value){const v=num(value);return TIERS.find(t=>v<=t.max)||TIERS[TIERS.length-1];}
  function rivalsOf(district){return RIVALS[district]||[];}
  function rivalOf(district){return rivalsOf(district)[0]||null;}
  function isExtra(key){return Object.prototype.hasOwnProperty.call(EXTRA,key);}
  function readExtra(flags){const r=flags?.[EXTRA_FLAG],out={};
    for(const k of Object.keys(EXTRA)){const v=r&&typeof r==='object'?r[k]:undefined;out[k]=Number.isFinite(v)?clampRep(v):0;}return out;}
  // One view over both owners: native districts from state.reputation, the cultural extras from state.flags.
  function view(s){return {...(s?.reputation||{}),...readExtra(s?.flags)};}
  // A gain with one rival costs half of it (rounded up) with the other; losses do not help the rival.
  function planAdjust(reputation,district,delta){
    const d=Math.round(num(delta)),rep=reputation||{},changes=[];
    if(!d||typeof district!=='string')return changes;
    changes.push({district,before:num(rep[district]),after:clampRep(num(rep[district])+d)});
    if(d>0)for(const rival of rivalsOf(district)){const cost=Math.ceil(d/2);changes.push({district:rival,before:num(rep[rival]),after:clampRep(num(rep[rival])-cost),rivalry:true});}
    return changes;
  }
  function priceShift(value){const t=tierOf(value);return t.price==null?0:t.price;}
  function serviceRefusal(district,value){
    const t=tierOf(value);if(t.service)return '';
    return `${ALL[district]||'Ce district'} refuse de vous servir (réputation ${t.label}).`;
  }
  function readOrigin(flags){const d=flags?.[ORIGIN_FLAG];return ORIGIN_BY_DISTRICT[d]?d:UNKNOWN;}
  // An origin's reputation goes to its own faction (o.faction, e.g. Passage Hikari -> KŌSA) or district.
  function originPlan(district){
    const o=ORIGIN_BY_DISTRICT[district];if(!o)return null;
    return {district,faction:o.faction||district,flag:ORIGIN_FLAG,debt:o.debt,reputation:ORIGIN_REPUTATION,token:o.thread?o.thread+':base':null};
  }

  // ---- Runtime over the live owners ----
  function soma(){return root.__SOMA__;}
  function state(){return soma()?.state||null;}
  function persist(){try{root.__SOMA_V34_SAVE__?.schedule?.();}catch{}}
  function standing(district){
    const value=num(view(state())[district]),t=tierOf(value);
    return {district,faction:ALL[district]||null,value,tier:t.id,label:t.label};
  }

  let toast=null,toastTimer=0,toastLines=[],lastState=null,lastTiers={};
  function notifyTier(district,before,after){
    const a=tierOf(before),b=tierOf(after);if(a.id===b.id||typeof document==='undefined'||!document.body)return;
    if(!toast){toast=document.createElement('div');toast.id='v79-faction-toast';toast.setAttribute('role','status');document.body.appendChild(toast);}
    if(toast.hidden)toastLines=[];
    // Several tiers can move together (rivalry): keep the last three, newest last.
    toastLines=toastLines.filter(l=>l.district!==district).concat({district,up:after>before,text:`${a.label} → ${b.label}`}).slice(-3);
    toast.replaceChildren(...toastLines.map(l=>{
      const row=document.createElement('div');row.className=l.up?'up':'down';
      row.innerHTML=`<img alt="" src="${ART}logo-${l.district}.webp"><span><b></b><small></small></span>`;
      row.querySelector('img').onerror=function(){this.style.visibility='hidden';};
      row.querySelector('b').textContent=ALL[l.district]||l.district;
      row.querySelector('small').textContent=l.text;return row;}));
    toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{toast.hidden=true;},4200);
  }
  function syncTiers(silent){
    const s=state();if(!s?.reputation)return;
    if(s!==lastState){lastState=s;silent=true;} // load / new continuity: resync without notice
    const all=view(s);
    for(const d of Object.keys(ALL)){
      const v=num(all[d]),t=tierOf(v).id,prev=lastTiers[d];
      if(!silent&&prev&&prev.tier!==t)notifyTier(d,prev.value,v);
      lastTiers[d]={tier:t,value:v};
    }
  }
  function adjust(district,delta,reason=''){
    const s=state();if(!s)return {ok:false,reason:'Partie non chargée.'};
    if(!ALL[district]&&!(s.reputation&&district in s.reputation))return {ok:false,reason:'District inconnu.'};
    if(!s.reputation)s.reputation={};
    syncTiers(false);
    const changes=planAdjust(view(s),district,delta);
    for(const c of changes){
      if(isExtra(c.district)){s.flags??={};s.flags[EXTRA_FLAG]={...readExtra(s.flags),[c.district]:c.after};}
      else s.reputation[c.district]=c.after;
      notifyTier(c.district,c.before,c.after);}
    syncTiers(true);
    if(changes.length)persist();
    return {ok:true,reason:String(reason||''),changes};
  }

  // ---- Tier effects on the existing v27 shop owners (global function declarations) ----
  // Parent layers re-wrap some of these after a save loads (v43 re-wraps v27Stats), so the
  // wrappers are re-checked periodically; a depth guard keeps the effect single even if a
  // parent later wraps one of ours.
  function vendorDistrict(){try{return root.v27ShopContext?.()?.district||null;}catch{return null;}}
  const depth={v27Price:0,v27RequireShop:0,v27RenderShop:0};
  function hook(name,after){
    const base=root[name];if(typeof base!=='function'||base.v79Factions)return;
    const wrapped=function(){
      if(depth[name])return base.apply(this,arguments);
      depth[name]++;try{return after(base.apply(this,arguments),arguments);}finally{depth[name]--;}
    };
    wrapped.v79Factions=true;root[name]=wrapped;
  }
  function wrapShop(){
    hook('v27Price',price=>{const d=vendorDistrict();if(!d||!Number.isFinite(price))return price;
      return Math.max(1,Math.round(price*(1+priceShift(state()?.reputation?.[d]))));});
    hook('v27RequireShop',r=>{if(!r?.ok)return r;
      const why=serviceRefusal(r.vendor?.district,state()?.reputation?.[r.vendor?.district]);
      return why?{ok:false,reason:why}:r;});
    hook('v27RenderShop',r=>{const d=vendorDistrict(),host=document.querySelector('#shop27Body .v27-summary');
      if(d&&host&&!host.querySelector('.v79-shop-standing')){const st=standing(d),shift=priceShift(st.value),line=document.createElement('small');line.className='v79-shop-standing';
        line.textContent=`${st.faction||d} · ${st.label}`+(serviceRefusal(d,st.value)?' · service refusé':shift?` · prix ${shift>0?'+':'−'}${Math.round(Math.abs(shift)*100)} %`:'');
        host.querySelector('div')?.appendChild(line);}
      return r;});
  }

  // ---- F10: origin chooser after a real new continuity ----
  function origin(){return readOrigin(state()?.flags);}
  function applyOrigin(district){
    const s=state(),plan=originPlan(district);
    if(!s)return {ok:false,reason:'Partie non chargée.'};
    if(s.flags?.[ORIGIN_FLAG])return {ok:false,reason:'Origine déjà fixée pour cette continuité.'};
    if(!s.flags)s.flags={};
    if(!plan){s.flags[ORIGIN_FLAG]=UNKNOWN;persist();close();return {ok:true,origin:UNKNOWN};}
    s.flags[ORIGIN_FLAG]=district;
    s.debt=Math.max(0,Math.min(100,plan.debt));
    const rep=adjust(plan.faction,plan.reputation,'origine');
    if(plan.token)try{root.addMessageToken?.(plan.token);}catch{}
    persist();close();
    return {ok:true,origin:district,debt:s.debt,changes:rep.changes};
  }
  let modal=null;
  function portraitFor(o){
    if(o.portrait)return ART+o.portrait+'.webp';
    try{const p=root.__SOMA_CHARACTERS36__?.portrait?.(o.thread);if(typeof p==='string'&&p)return p;}catch{}
    return ART+'logo-'+o.district+'.webp';
  }
  function buildModal(){
    const pause=document.getElementById('pause');
    modal=document.createElement('div');modal.className='modal';modal.id='origin79';
    modal.setAttribute('role','dialog');modal.setAttribute('aria-label','Choisir une origine');
    modal.innerHTML='<div class="panel"><h2>Votre <b>origine</b></h2><p class="v79-origin-lead">D’où venez-vous ? L’origine fixe votre premier contact, votre réputation de départ et votre dette SÔMA.</p><div class="v79-origin-grid"></div><button type="button" class="v79-origin-unknown">Origine inconnue · valeurs par défaut</button></div>';
    const grid=modal.querySelector('.v79-origin-grid');
    for(const o of ORIGINS){
      const b=document.createElement('button');b.type='button';b.dataset.origin=o.district;
      const fac=o.faction||o.district,rivals=rivalsOf(fac);
      b.innerHTML=`<img class="p" alt=""><img class="l" alt="" src="${ART}logo-${fac}.webp"><b></b><small class="c"></small><span></span><small class="e"></small>`;
      b.querySelector('.p').src=portraitFor(o);
      b.querySelector('b').textContent=o.label?o.label+' · '+ALL[fac]:ALL[fac];
      b.querySelector('.c').textContent='Contact : '+o.contact;
      b.querySelector('span').textContent=o.text;
      b.querySelector('.e').textContent=`${o.faction?ALL[fac]+' ':'Réputation '}+${ORIGIN_REPUTATION}`+rivals.map(r=>` · ${ALL[r]} −${Math.ceil(ORIGIN_REPUTATION/2)}`).join('')+` · dette ${o.debt}`;
      b.onclick=()=>applyOrigin(o.district);
      grid.appendChild(b);
    }
    for(const img of modal.querySelectorAll('img'))img.onerror=function(){this.style.visibility='hidden';};
    modal.querySelector('.v79-origin-unknown').onclick=()=>applyOrigin(UNKNOWN);
    (pause?.parentElement||document.body).appendChild(modal);
  }
  function open(){
    if(typeof document==='undefined')return false;
    if(!modal)buildModal();
    if(typeof root.openModal==='function'&&root.openModal('origin79'))return true;
    modal.classList.add('open');return true;
  }
  function close(){if(modal?.classList.contains('open')){if(typeof root.closeModals==='function')root.closeModals();modal.classList.remove('open');}}
  function isOpen(){return !!modal?.classList.contains('open');}
  function loadingVisible(){const n=document.getElementById('v62-loading');return !!n&&!n.hidden&&getComputedStyle(n).display!=='none';}
  // Wait until the real-first flow (lot 1b) has placed the player, then ask once.
  function offerWhenReady(started=Date.now()){
    const s=state();if(!s||s.flags?.[ORIGIN_FLAG])return;
    const cyber=root.__SOMA_CYBER79__,real=!cyber||cyber.isReal(soma()?.zone);
    const boot=document.getElementById('boot'),bootOpen=!!boot?.classList.contains('open');
    if((!real||loadingVisible()||bootOpen)&&Date.now()-started<30000){setTimeout(()=>offerWhenReady(started),250);return;}
    open();
  }
  // Parent save layers reassign the start buttons' onclick after load, so no onclick wrapper is kept:
  // document listeners bracket whatever native handler runs (capture before it, bubble after it).
  const STARTS=new Set(['newGame','resetGame']);
  let pendingStart=null;
  function startButton(event){const b=event.target?.closest?.('button');return b&&STARTS.has(b.id)?b:null;}
  function watchStarts(){
    document.addEventListener('click',event=>{if(startButton(event))pendingStart={state:state()};},true);
    document.addEventListener('click',event=>{
      if(!startButton(event)||!pendingStart)return;
      const before=pendingStart.state,after=state();pendingStart=null;
      const fresh=after&&after!==before&&root.__SOMA_V34_SAVE__?.getStatus?.().loadSource==='new';
      if(fresh)setTimeout(()=>offerWhenReady(),0);
    });
    for(const id of STARTS){const b=document.getElementById(id);if(b)b.dataset.v79Origin='1';}
  }

  const CSS=`
#v79-faction-toast{position:fixed;right:12px;top:232px;z-index:8000;display:flex;flex-direction:column;gap:4px;pointer-events:none;
 color:#d8e4e6;font:13px/1.35 system-ui,sans-serif}
#v79-faction-toast>div{display:flex;gap:10px;align-items:center;padding:6px 14px 6px 8px;background:#061418dd;border-left:3px solid #59d9d2}
#v79-faction-toast>div.down{border-left-color:#e7ba74}
#v79-faction-toast[hidden]{display:none}
#v79-faction-toast img{width:30px;height:30px;object-fit:contain}
#v79-faction-toast small{display:block;color:#8aa3a8}
.v79-shop-standing{display:block;color:#e7ba74}
#origin79 .v79-origin-lead{color:#b9cfd2}
#origin79 .v79-origin-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
#origin79 .v79-origin-grid button{display:grid;grid-template-columns:56px 1fr 30px;gap:2px 10px;text-align:left;padding:10px;background:#0b1c24;
 border:1px solid #2a4a52;color:#d8e4e6;cursor:pointer;font:13px/1.35 system-ui,sans-serif}
#origin79 .v79-origin-grid button:hover,#origin79 .v79-origin-grid button:focus{border-color:#df5ca4;background:#12232b}
#origin79 .v79-origin-grid .p{grid-row:1/3;width:56px;height:56px;border-radius:50%;object-fit:cover}
#origin79 .v79-origin-grid .l{grid-column:3;grid-row:1;width:30px;height:30px;object-fit:contain}
#origin79 .v79-origin-grid b{grid-column:2;grid-row:1;color:#59d9d2}
#origin79 .v79-origin-grid .c{grid-column:2/4;grid-row:2;color:#8aa3a8}
#origin79 .v79-origin-grid span,#origin79 .v79-origin-grid .e{grid-column:1/4}
#origin79 .v79-origin-grid .e{color:#e7ba74}
#origin79 .v79-origin-unknown{margin-top:14px;padding:8px 16px;background:#0b1c24;border:1px solid #2a4a52;color:#b9cfd2;cursor:pointer}
#origin79 .v79-origin-unknown:hover,#origin79 .v79-origin-unknown:focus{border-color:#e7ba74}
@media(max-width:900px){#origin79 .v79-origin-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}`;

  function setup(){
    if(!soma()||!document.body||!document.getElementById('newGame')||typeof root.v27Price!=='function'){setTimeout(setup,100);return;}
    const style=document.createElement('style');style.id='soma-v79-factions-style';style.textContent=CSS;document.head.appendChild(style);
    wrapShop();watchStarts();
    syncTiers(true);setInterval(()=>{wrapShop();syncTiers(false);},500);
  }

  const API=Object.freeze({version:'0.79.0',tiers:TIERS,factions:FACTIONS,extraFactions:EXTRA,allFactions:ALL,EXTRA_FLAG,
    origins:ORIGINS,ORIGIN_FLAG,UNKNOWN,
    tierOf,rivalOf,rivalsOf,readExtra,planAdjust,priceShift,serviceRefusal,readOrigin,originPlan,
    standing,adjust,origin,applyOrigin,openOrigin:open,closeOrigin:close,isOriginOpen:isOpen,
    snapshot:()=>({owner:'soma-v79-factions',newPersistenceDomain:false,reputationOwner:'state.reputation',
      originOwner:'state.flags["'+ORIGIN_FLAG+'"]',debtOwner:'state.debt',origin:origin(),
      extraOwner:'state.flags["'+EXTRA_FLAG+'"]',
      standings:Object.fromEntries(Object.keys(ALL).map(d=>[d,standing(d)]))})});
  root.__SOMA_FACTIONS79__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
  else setup();
})(typeof window!=='undefined'?window:globalThis);
