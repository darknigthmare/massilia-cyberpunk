/* SOMA v79 cyberspace: real Marseille is the default world; the historical
 * conceptual city stays reachable as a cyberspace dive. Uses the native
 * enterCell/enterZone owners and the v52 lastHistorical record; adds no state. */
(function(root){
  'use strict';
  const DEFAULT_CELL='V52-MC-33';
  const CELL=/^V52-MC-/;

  // Un intérieur ouvert depuis une cellule réelle (contrat v51Interior) fait partie de Marseille réelle.
  function isReal(zone){return !!zone?.v52District||!!(zone?.v51Interior&&/^V52-/.test(String(zone.v51ParentCellId||'')));}
  // Pure decision helpers, exported for tests.
  function realTarget(v52State,cells){
    const known=id=>typeof id==='string'&&CELL.test(id)&&(!cells||cells.has(id));
    if(known(v52State?.selected))return v52State.selected;
    const visited=v52State?.surveys?.visited||[];
    for(let i=visited.length-1;i>=0;i--)if(known(visited[i]))return visited[i];
    return DEFAULT_CELL;
  }
  function historicalTarget(v52State,zones){
    const id=v52State?.lastHistorical;
    return typeof id==='string'&&(!zones||zones[id])?id:'station-exterior';
  }
  function refusal(s){
    if(s.busy)return 'Une transition est déjà en cours.';
    if(!s.alive)return 'Transition impossible dans cet état.';
    if(s.driving)return 'Sortez normalement du véhicule avant la transition.';
    return '';
  }

  const CSS=`
#v79-cyber-badge{position:fixed;top:104px;left:50%;transform:translateX(-50%);z-index:40;padding:4px 14px;
 border:1px solid #59d9d2;background:#061418cc;color:#59d9d2;font:600 12px/1.4 monospace;letter-spacing:.18em;pointer-events:none}
#v79-cyber-badge[hidden],#v79-cyber-veil[hidden]{display:none}
#v79-cyber-veil{position:fixed;inset:0;z-index:30;pointer-events:none;mix-blend-mode:screen;
 background:repeating-linear-gradient(0deg,#59d9d20d 0 1px,transparent 1px 4px),radial-gradient(ellipse at center,transparent 55%,#df5ca41f)}
#boot #v54-explore.v79-primary{background:#e7ba74;color:#111;border-color:#e7ba74;font-weight:700}`;

  let busy=false;
  function api(){return {soma:root.__SOMA__,v52:root.__SOMA_V52__,v54:root.__SOMA_V54__};}
  function status(){const {soma}=api(),s=soma?.state;
    return {busy,alive:(s?.health||0)>0&&!s?.recovery?.pending,driving:!!s?.driving};}

  async function enterReal(){
    const {soma,v52,v54}=api(),why=refusal(status());
    if(why){root.announce?.(why,3);return {ok:false,reason:why};}
    if(isReal(soma.zone))return {ok:true,already:true};
    busy=true;
    try{
      const id=realTarget(v52?.state?.(),v52?.records?.());
      const ok=await v54.enter(id);
      if(ok)root.announce?.('Marseille réelle · connexion physique rétablie',3);
      return {ok:!!ok,cell:id};
    }finally{busy=false;refresh();}
  }
  function enterCyberspace(){
    const {soma,v52}=api(),why=refusal(status());
    if(why){root.announce?.(why,3);return {ok:false,reason:why};}
    if(!isReal(soma.zone))return {ok:true,already:true};
    busy=true;
    try{
      const id=historicalTarget(v52?.state?.(),soma.world?.zones);
      const ok=soma.enterZone(id);
      if(ok){root.closeModals?.();root.announce?.('Plongée · cyberespace de Néo-Massilia',3);}
      return {ok:!!ok,zone:id};
    }finally{busy=false;refresh();}
  }

  let badge,veil,toggle;
  function refresh(){
    const zone=root.__SOMA__?.zone,real=isReal(zone),playing=!!zone&&!bootOpen();
    if(badge){badge.hidden=real||!playing;veil.hidden=real||!playing;}
    if(toggle)toggle.textContent=real?'Plonger dans le cyberespace':'Revenir à Marseille réelle';
  }
  function bootOpen(){const boot=document.getElementById('boot');
    return !!boot&&getComputedStyle(boot).display!=='none'&&!boot.classList.contains('hidden');}
  function wrapBoot(id){
    const button=document.getElementById(id);
    if(!button||button.dataset.v79Real)return;
    button.dataset.v79Real='1';
    // A listener, not an onclick wrapper: the v37 save layer reassigns onclick
    // when a save exists. The native handler keeps its save semantics; the player
    // then arrives in real Marseille. A refused or failed start keeps its boot panel.
    button.addEventListener('click',()=>setTimeout(()=>{
      if(!bootOpen()&&!isReal(root.__SOMA__?.zone))enterReal();},0));
  }
  function setup(){
    const {soma,v52,v54}=api();
    if(!soma||!v52?.state||!v54?.enter||!document.body||!document.getElementById('v54-explore')){setTimeout(setup,100);return;}
    const style=document.createElement('style');style.id='soma-v79-cyber-style';style.textContent=CSS;document.head.appendChild(style);
    badge=document.createElement('div');badge.id='v79-cyber-badge';badge.textContent='CYBERESPACE · NÉO-MASSILIA SIMULÉE';
    veil=document.createElement('div');veil.id='v79-cyber-veil';
    document.body.append(veil,badge);
    const explore=document.getElementById('v54-explore');
    explore.textContent='Entrer dans Marseille';explore.classList.add('v79-primary');
    wrapBoot('continueGame');wrapBoot('newGame');
    const actions=document.querySelector('#pause .actions');
    if(actions){
      toggle=document.createElement('button');toggle.id='cyber79Button';toggle.type='button';
      toggle.dataset.v66Category='explore';
      toggle.onclick=()=>{isReal(root.__SOMA__?.zone)?enterCyberspace():(root.closeModals?.(),enterReal());};
      actions.appendChild(toggle);
    }
    refresh();setInterval(refresh,500);
  }

  const API=Object.freeze({version:'0.79.0',DEFAULT_CELL,isReal,realTarget,historicalTarget,refusal,
    enterReal,enterCyberspace,
    snapshot:()=>({owner:'soma-v79-cyberspace',newPersistenceDomain:false,
      realWorldOwner:'__SOMA_V54__.enter / v52 enterCell',historicalOwner:'v52 lastHistorical',
      real:isReal(root.__SOMA__?.zone)})});
  root.__SOMA_CYBER79__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
  else setup();
})(typeof window!=='undefined'?window:globalThis);
