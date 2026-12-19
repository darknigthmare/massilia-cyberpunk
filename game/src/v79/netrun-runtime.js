/* SOMA v79 netrun: « Contre-pub » is one more program of the existing v42
 * cyberdeck. It spends that deck's energy (debitEnergy), follows the v42 hack
 * rules (on foot, no channel overlap, Rempart/Ancrage block, tension < 98,
 * 18 m, narrow aim cone, real lineBlocked LOS, cost paid at completion,
 * nothing paid nor cooldown started by an interrupted channel). Channel,
 * program cooldown and hacked set are ephemeral; only the list of ads already
 * paid today lives in the save (state.flags.netrun79, existing flags owner,
 * bounded) so one ad pays once per game day, reloads included.
 * Cameras and drones keep their v42 owner (blind/lock/jam); this file only
 * reports them. Billboards (__SOMA_BILLBOARDS79__) are optional: without them
 * the existing `poster` objects of the zone are the targets, with no visual. */
(function(root){
  'use strict';
  const PROGRAM=Object.freeze({id:'counterad',name:'Contre-pub',cost:10,channel:1.8,cooldown:20,
    range:18,cone:.28,key:'Digit8',moveTolerance:.18,tensionLimit:98});
  const EFFECTS=Object.freeze({gain:1,loss:-1,soma:'couronne',heat:5,heatReason:'piratage d’un affichage public'});
  // Fallback NARRATIVE posters that are advertising (brand messaging), not civic notices.
  const AD_CATEGORIES=Object.freeze(['corporate','service']);
  const REASONS=Object.freeze({
    paused:'Reprenez la partie avant l’intrusion.',dead:'Continuité corporelle interrompue.',
    driving:'Contre-pub disponible à pied seulement.','not-on-foot':'Rejoignez la rue à pied.',
    channeling:'Une liaison du cyberdeck est déjà en cours.','implant-active':'Rempart ou Ancrage actif : intrusion bloquée.',
    'neural-instability':'Intrusion refusée · continuité neurale instable.',
    'no-target':'Visez une publicité à moins de 18 m, sans obstacle.','out-of-range':'Publicité hors de portée (18 m).',
    'no-line-of-sight':'Ligne de vue coupée : pas d’intrusion à travers les murs.','not-hackable':'Cet affichage n’a pas de contre-pub.',
    'already-hacked':'Affiche déjà retournée.',cooldown:'Contre-pub en récupération.',
    'insufficient-energy':'Charge cyberdeck insuffisante · 10 requise.','deck-unavailable':'Cyberdeck indisponible.'});

  const finite=n=>typeof n==='number'&&Number.isFinite(n);
  function angleTo(cam,item){
    const target=Math.atan2(item.x-cam.x,item.z-cam.z);
    let d=(target-(Number(cam.yaw)||0)+Math.PI)%(Math.PI*2)-Math.PI;if(d<-Math.PI)d+=Math.PI*2;return Math.abs(d);
  }
  // Point slightly in front of the panel, toward the player: its own kiosk collider must not hide it.
  function sightPoint(cam,item,offset=.7){
    const n=item.normal,nl=n?Math.hypot(n.x,n.z):0;
    // A panel with a known face is seen from its front only, through a point just off that face.
    if(nl>0)return (cam.x-item.x)*n.x+(cam.z-item.z)*n.z>0?{x:item.x+n.x/nl*offset,z:item.z+n.z/nl*offset}:null;
    const dx=cam.x-item.x,dz=cam.z-item.z,d=Math.hypot(dx,dz)||1,k=Math.min(offset,d*.5)/d;
    return {x:item.x+dx*k,z:item.z+dz*k};
  }
  /* Pure target choice: items {id,x,z,...}; los(item)=>true when the line is clear. */
  function pickTarget(items,cam,los,opts={}){
    const range=opts.range??PROGRAM.range,cone=opts.cone??PROGRAM.cone;
    if(!cam||![cam.x,cam.z].every(finite))return null;
    return (items||[]).filter(i=>i&&[i.x,i.z].every(finite)).map(item=>({item,d:Math.hypot(item.x-cam.x,item.z-cam.z),a:angleTo(cam,item)}))
      .filter(r=>r.d<=range&&r.a<cone&&los(r.item)).sort((a,b)=>a.a-b.a||a.d-b.d)[0]?.item||null;
  }
  /* Pure refusal: same order as v42 (context, deck, cooldown, energy). '' means accepted. */
  function refusal(c){
    if(c.paused)return 'paused';
    if(!(c.health>0))return 'dead';
    if(c.driving)return 'driving';
    if(!c.onFoot)return 'not-on-foot';
    if(c.channeling)return 'channeling';
    if(c.blocksHacking)return 'implant-active';
    if(!c.target)return 'no-target';
    if(!(c.target.distance<=PROGRAM.range))return 'out-of-range';
    if(!c.target.los)return 'no-line-of-sight';
    if(!c.target.hackable)return 'not-hackable';
    if(c.target.hacked)return 'already-hacked';
    if(c.cooldown>0)return 'cooldown';
    if(c.tension>=PROGRAM.tensionLimit)return 'neural-instability';
    if(!finite(c.energy))return 'deck-unavailable';
    if(c.energy<PROGRAM.cost)return 'insufficient-energy';
    return '';
  }
  /* Resolvers registered by other runtimes: (target {baseImage,district,title}) -> null or
   * {deltas:[{district,delta}], label, refusal?:string}. The first non-null answer wins; a
   * refusal is checked before the channel starts (nothing paid). */
  const RESOLVERS=[];
  function registerEffects(fn){if(typeof fn!=='function')throw new TypeError('Résolveur de contre-pub invalide.');RESOLVERS.push(fn);return RESOLVERS.length;}
  // First answer wins, except that a refusal from any resolver (e.g. a network outage event) always wins.
  function custom(target){let first=null;for(const fn of RESOLVERS){try{const r=fn(target);if(r?.refusal)return r;if(r&&!first)first=r;}catch{}}return first;}
  /* Pure: which reputations move. NULL (station) or Phocée Libre (port) gain, SÔMA (couronne) loses. */
  function reputationDeltas(district){
    return [{district:district==='port'?'port':'station',delta:EFFECTS.gain},{district:EFFECTS.soma,delta:EFFECTS.loss}];
  }
  /* Pure channel step. Returns {state:'running'|'done'|'aborted', reason, elapsed}. */
  function stepChannel(ch,dt,now){
    if(!ch)return {state:'aborted',reason:'none',elapsed:0};
    const why=now.paused?'paused':!(now.health>0)?'dead':now.driving?'driving':now.zoneChanged?'zone-changed':
      now.stateChanged?'continuity-changed':now.health<ch.health?'hit':now.moved>PROGRAM.moveTolerance?'moved':
      now.channeling?'channeling':now.blocksHacking?'implant-active':!now.targetValid?'target-lost':'';
    if(why)return {state:'aborted',reason:why,elapsed:ch.elapsed};
    const elapsed=ch.elapsed+Math.max(0,Math.min(.25,finite(dt)?dt:0));
    return {state:elapsed+1e-6>=PROGRAM.channel?'done':'running',reason:'',elapsed};
  }
  function tickCooldown(value,dt,paused){return paused?value:Math.max(0,value-Math.max(0,finite(dt)?dt:0));}
  function adCategory(category){return AD_CATEGORIES.includes(category);}

  // ---------------------------------------------------------------- runtime
  // Game globals are top-level script bindings (let/function), read live by name.
  const GLOBALS={
    zone:()=>typeof zone!=='undefined'?zone:undefined,state:()=>typeof state!=='undefined'?state:undefined,
    camera:()=>typeof camera!=='undefined'?camera:undefined,paused:()=>typeof paused!=='undefined'?paused:undefined,
    lineBlocked:()=>typeof lineBlocked!=='undefined'?lineBlocked:undefined,announce:()=>typeof announce!=='undefined'?announce:undefined,
    NARRATIVE:()=>typeof NARRATIVE!=='undefined'?NARRATIVE:undefined,closeModals:()=>typeof closeModals!=='undefined'?closeModals:undefined,
    raisePoliceHeat:()=>typeof raisePoliceHeat!=='undefined'?raisePoliceHeat:undefined};
  const g=name=>GLOBALS[name]();
  let last=null;
  let channel=null,cooldown=0,lastZone=null,lastState=null,message='',ui=null,uiClock=0,lastFrame=0,flashTimer=null;
  const REWARD_CAP=96;
  // One reward per ad per game day. `flags` is state.flags; the record resets when the day changes.
  function claimReward(flags,day,key){
    if(!flags||typeof flags!=='object')return true;
    const d=finite(day)&&day>=1?Math.floor(day):1;let m=flags.netrun79;
    if(!m||typeof m!=='object'||m.day!==d||!Array.isArray(m.ads))m=flags.netrun79={day:d,ads:[]};
    if(m.ads.includes(key))return false;
    m.ads.push(String(key));if(m.ads.length>REWARD_CAP)m.ads.splice(0,m.ads.length-REWARD_CAP);
    return true;
  }
  const hacked=new Map(),counts={started:0,completed:0,interrupted:0,refused:0};
  const live=()=>({zone:g('zone'),state:g('state'),camera:g('camera')});
  const v42=()=>root.__SOMA_V42__;
  function billboards(){const b=root.__SOMA_BILLBOARDS79__;return b&&typeof b.list==='function'&&typeof b.setHacked==='function'?b:null;}
  function los(cam,item){
    const line=g('lineBlocked');if(typeof line!=='function')return false;
    const p=sightPoint(cam,item);if(!p)return false;
    const sight=root.__SOMA_SIGHT61__,zone=live().zone;
    if(sight?.activeFor?.(zone)&&(!sight.eyePoint?.(p.x,p.z)||!sight.eyePoint?.(cam.x,cam.z)))return false;
    return !line(cam.x,cam.z,p.x,p.z);
  }
  function candidates(){
    const {zone}=live();if(!zone)return [];
    const b=billboards();
    if(b){
      return (b.list()||[]).filter(i=>i&&(!i.zoneId||i.zoneId===zone.id)).map(i=>({id:String(i.id),x:Number(i.x??i.position?.x),z:Number(i.z??i.position?.z),
        normal:i.normal&&[i.normal.x,i.normal.z].every(finite)?{x:i.normal.x,z:i.normal.z}:null,district:i.district||zone.district,baseImage:i.baseImage||null,title:String(i.title||i.faction||'Publicité'),hackable:!!i.hackable,hacked:!!i.hacked,visual:true,source:'billboards'}));
    }
    const posters=g('NARRATIVE')?.posters||{},set=hacked.get(zone.id);
    return (zone.interactables||[]).filter(o=>o?.type==='poster').map(o=>{const p=posters[o.contentId]||{};
      return {id:String(o.id),x:o.x,z:o.z,district:p.district||zone.district,title:String(p.brand||p.title||o.label||'Affiche'),
        hackable:adCategory(p.category),hacked:!!set?.has(String(o.id)),visual:false,source:'poster'};});
  }
  function aimed(){
    const {camera}=live();if(!camera)return null;
    return pickTarget(candidates(),camera,item=>los(camera,item));
  }
  /* Nearest ad in front even if out of range or hidden, to explain a refusal honestly. */
  function looked(){
    const {camera}=live();if(!camera)return null;
    return pickTarget(candidates(),camera,()=>true,{range:60});
  }
  function context(target){
    const {state,camera}=live(),deck=v42()?.state?.().cyberdeck;
    const t=target||looked();
    return {paused:!!g('paused'),health:Number(state?.health)||0,driving:!!state?.driving,onFoot:!!v42()?.canUseOnFoot?.(),
      channeling:!!channel||!!v42()?.isChanneling?.(),blocksHacking:!!root.__SOMA_V70__?.blocksHacking?.(),
      tension:Number(state?.tension)||0,energy:Number(deck?.energy),cooldown,
      target:t&&{distance:Math.hypot(t.x-camera.x,t.z-camera.z),los:los(camera,t),hackable:t.hackable,hacked:t.hacked}};
  }
  function say(text,sec=2.2){message=text;const a=g('announce');if(typeof a==='function')a(text,sec);render();}
  function begin(source='api'){
    const target=aimed(),why=refusal(context(target));
    if(why){counts.refused++;say(REASONS[why]||'Intrusion indisponible.');return {ok:false,reason:why};}
    const own=custom(target);
    if(own?.refusal){counts.refused++;say(String(own.refusal),3);return {ok:false,reason:'custom-refusal'};}
    const {zone,state,camera}=live();
    channel={targetId:target.id,source,elapsed:0,x:camera.x,z:camera.z,health:state.health,zone,zoneId:zone.id,state};
    counts.started++;tone(360,.08);say('CONTRE-PUB · liaison avec '+target.title,1.6);
    return {ok:true,target:target.id};
  }
  function abort(reason,silent=false){
    if(!channel)return false;
    channel=null;counts.interrupted++;
    // Like the v42 programs: nothing debited, the program delay is neither started nor refunded.
    if(!silent)say('Contre-pub interrompue · '+({paused:'pause',dead:'continuité interrompue',driving:'conduite','zone-changed':'changement de secteur',
      'continuity-changed':'continuité rechargée',hit:'impact reçu',moved:'déplacement','target-lost':'cible perdue',
      channeling:'autre liaison','implant-active':'implant actif',released:'touche relâchée'}[reason]||reason),1.6);
    else render();
    return true;
  }
  function adjustReputation(district,delta,reason){
    const f=root.__SOMA_FACTIONS79__;
    if(typeof f?.adjust==='function'){const r=f.adjust(district,delta,reason);return {owner:'factions79',moved:(r?.changes||[]).map(c=>c.district)};}
    const {state}=live();if(!state)return {owner:'none',moved:[]};
    state.reputation=state.reputation&&typeof state.reputation==='object'?state.reputation:{};
    const before=Number(state.reputation[district]);
    state.reputation[district]=Math.max(-99,Math.min(99,(finite(before)?before:0)+delta));
    return {owner:'state.reputation',moved:[district]};
  }
  function complete(){
    const c=channel;channel=null;
    const target=aimed();
    if(!target||target.id!==c.targetId){counts.interrupted++;say('Contre-pub annulée · cible hors enveloppe.');return false;}
    if(v42()?.debitEnergy?.(PROGRAM.cost)!==true){counts.interrupted++;say(REASONS['insufficient-energy']);return false;}
    cooldown=PROGRAM.cooldown;counts.completed++;
    const {zone,state}=live();let visual=false;
    if(target.source==='billboards')visual=billboards()?.setHacked(target.id,true)===true;
    else{if(!hacked.has(zone.id))hacked.set(zone.id,new Set());hacked.get(zone.id).add(target.id);}
    const key=zone.id+':'+target.id;if(state.flags==null||typeof state.flags!=='object')state.flags={};
    const first=claimReward(state.flags,state.city?.day,key);let owner='none';
    const own=custom(target);
    if(first){
      // The factions owner may already apply the SÔMA/NULL rivalry: never move a district twice.
      const moved=new Set();
      for(const r of own?.deltas||reputationDeltas(target.district)){if(moved.has(r.district))continue;
        const out=adjustReputation(r.district,r.delta,'contre-pub '+target.title);owner=out.owner||out;for(const d of out.moved||[])moved.add(d);}
    }
    const heat=g('raisePoliceHeat');if(typeof heat==='function')heat(EFFECTS.heat,EFFECTS.heatReason);
    root.__SOMA_V37_SAVE__?.schedule?.();
    last={id:target.id,title:target.title,visual,reputation:first?owner:'already-rewarded',district:target.district};
    flash();tone(220,.18);tone(660,.12,.09);
    say('CONTRE-PUB · '+target.title+' détournée'+(visual?'':' · aucun panneau illustré ici')+(first?' · '+(own?.label||'NULL/Phocée Libre +1 · SÔMA −1'):' · déjà comptée aujourd’hui'),3);
    return true;
  }
  function tone(freq,len,delay=0){
    const s=live().state,vol=Number(s?.settings?.volume);if(!(vol>0))return;
    try{const Ctx=root.AudioContext||root.webkitAudioContext;if(!Ctx)return;tone.ctx??=new Ctx();const a=tone.ctx,t=a.currentTime+delay,o=a.createOscillator(),gn=a.createGain();
      o.type='square';o.frequency.setValueAtTime(freq,t);gn.gain.setValueAtTime(.0001,t);gn.gain.exponentialRampToValueAtTime(.03*vol,t+.01);
      gn.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(gn).connect(a.destination);o.start(t);o.stop(t+len+.02);}catch{}
  }
  function flash(){
    if(!ui||live().state?.settings?.reduceFlashes)return;
    ui.flash.hidden=false;clearTimeout(flashTimer);flashTimer=setTimeout(()=>{ui.flash.hidden=true;},420);
  }
  function frame(now){
    const dt=lastFrame?Math.min(.1,(now-lastFrame)/1000):0;lastFrame=now;
    try{tick(dt);}finally{root.requestAnimationFrame(frame);}
  }
  function tick(dt){
    const {zone,state,camera}=live(),paused=!!g('paused')||!!root.document?.hidden;
    if(zone!==lastZone||state!==lastState){
      if(lastZone&&zone?.id!==lastZone.id&&!billboards())hacked.delete(lastZone.id);
      lastZone=zone;lastState=state;
    }
    cooldown=tickCooldown(cooldown,dt,paused);
    if(channel){
      const target=channel.zone===zone?candidates().find(i=>i.id===channel.targetId):null;
      const r=stepChannel(channel,dt,{paused,health:Number(state?.health)||0,driving:!!state?.driving,
        zoneChanged:zone!==channel.zone||zone?.id!==channel.zoneId,stateChanged:state!==channel.state,
        moved:camera?Math.hypot(camera.x-channel.x,camera.z-channel.z):99,channeling:!!v42()?.isChanneling?.(),
        blocksHacking:!!root.__SOMA_V70__?.blocksHacking?.(),
        targetValid:!!target&&Math.hypot(target.x-camera.x,target.z-camera.z)<=PROGRAM.range&&los(camera,target)});
      if(r.state==='aborted')abort(r.reason);else if(r.state==='done')complete();else channel.elapsed=r.elapsed;
    }
    uiClock+=dt;if(channel||uiClock>=.2){uiClock=0;render();}
  }
  function render(){
    if(!ui)return;
    const {zone}=live(),playing=!!zone&&!g('paused');
    ui.channel.hidden=!channel;
    if(channel){ui.channelText.textContent='CONTRE-PUB · liaison '+Math.round(channel.elapsed/PROGRAM.channel*100)+' %';ui.meter.value=channel.elapsed/PROGRAM.channel;}
    const t=playing&&!channel?aimed():null;
    ui.target.hidden=!t||!t.hackable;
    if(t&&t.hackable){
      const deck=v42()?.state?.().cyberdeck,state=cooldown>0?cooldown.toFixed(1)+' s':t.hacked?'DÉTOURNÉE':(Number(deck?.energy)||0)<PROGRAM.cost?'ÉNERGIE':'PRÊT';
      ui.target.textContent='8 · Contre-pub · '+t.title+' · '+PROGRAM.cost+' énergie · '+state;
    }
    if(ui.panelButton){ui.panelButton.disabled=!!channel;ui.panelButton.title=message;}
  }
  function onKeyDown(e){
    if(e.code!==PROGRAM.key||e.repeat||e.shiftKey||e.ctrlKey||e.altKey||e.metaKey||g('paused'))return;
    if(e.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;
    // Claim the key only when an ad is actually aimed at; otherwise the weapon slot keeps it.
    if(!aimed())return;
    e.preventDefault();e.stopImmediatePropagation();begin('key');
  }
  function onKeyUp(e){if(e.code===PROGRAM.key&&channel?.source==='key')abort('released');}
  function mountPanel(){
    const hacks=document.querySelector('#v70-tactics [data-v70-hacks]');
    if(!hacks){setTimeout(mountPanel,250);return;}
    if(hacks.querySelector('[data-v79-netrun]'))return;
    const b=document.createElement('button');b.type='button';b.dataset.v79Netrun='counterad';
    b.textContent=PROGRAM.name+' · '+PROGRAM.cost+' énergie · touche 8';
    b.onclick=()=>{g('closeModals')?.();begin('cortex');};
    hacks.appendChild(b);ui.panelButton=b;
  }
  function setup(){
    if(!root.__SOMA__||!v42()?.debitEnergy||!document.body){setTimeout(setup,150);return;}
    const style=document.createElement('style');style.id='soma-v79-netrun-style';
    style.textContent='#v79-netrun-channel{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:66;width:min(360px,90vw);padding:8px 12px;background:#1a0a1ef0;border:1px solid #df5ca4;color:#ffd9ef;font:12px/1.4 monospace;pointer-events:none}'+
      '#v79-netrun-channel meter{display:block;width:100%;height:9px}#v79-netrun-target{position:fixed;left:50%;bottom:118px;transform:translateX(-50%);z-index:65;padding:4px 10px;background:#06141ae6;border:1px solid #59d9d2;color:#bff5ef;font:12px monospace;pointer-events:none}'+
      '#v79-netrun-flash{position:fixed;inset:0;z-index:64;pointer-events:none;background:repeating-linear-gradient(0deg,#df5ca42e 0 2px,transparent 2px 6px),radial-gradient(ellipse at center,transparent 40%,#59d9d238);animation:v79glitch .42s steps(4) 1}'+
      '@keyframes v79glitch{0%{opacity:1;transform:translateX(-6px)}50%{opacity:.7;transform:translateX(5px)}100%{opacity:0;transform:none}}#v79-netrun-channel[hidden],#v79-netrun-target[hidden],#v79-netrun-flash[hidden]{display:none}';
    document.head.appendChild(style);
    const channelBox=document.createElement('div');channelBox.id='v79-netrun-channel';channelBox.hidden=true;channelBox.setAttribute('role','status');
    const channelText=document.createElement('span'),meter=document.createElement('meter');meter.min=0;meter.max=1;
    meter.setAttribute('aria-label','Liaison Contre-pub');channelBox.append(channelText,meter);
    const target=document.createElement('div');target.id='v79-netrun-target';target.hidden=true;
    const flashEl=document.createElement('div');flashEl.id='v79-netrun-flash';flashEl.hidden=true;flashEl.setAttribute('aria-hidden','true');
    document.body.append(channelBox,target,flashEl);
    ui={channel:channelBox,channelText,meter,target,flash:flashEl,panelButton:null};
    root.addEventListener('keydown',onKeyDown,true);root.addEventListener('keyup',onKeyUp,true);
    root.addEventListener('blur',()=>{if(channel?.source==='key')abort('released');});
    mountPanel();root.requestAnimationFrame(frame);
  }
  function machines(){
    const {zone}=live(),V=v42();if(!zone||!V)return [];
    const hacks=V.state?.().hacks?.[zone.id]||{};
    return (zone.robots||[]).filter(q=>V.isMachine?.(q)).map(q=>({id:q.id,kind:q.v42Camera?'camera':q.kind==='policeDrone'||q.v32Role==='drone'?'drone':q.v32Role==='turret'?'turret':String(q.kind),
      effects:{blind:+(hacks[q.id]?.blind||0),lock:+(hacks[q.id]?.lock||0),jam:+(hacks[q.id]?.jam||0)}}));
  }

  const API=Object.freeze({version:'0.79.0',PROGRAM,EFFECTS,REASONS,AD_CATEGORIES,pickTarget,refusal,reputationDeltas,stepChannel,registerEffects,resolveEffects:custom,claimReward,
    tickCooldown,sightPoint,adCategory,begin,abort:reason=>abort(reason||'api'),target:()=>aimed(),
    status:()=>({channel:channel&&{targetId:channel.targetId,elapsed:channel.elapsed,duration:PROGRAM.channel,source:channel.source},cooldown,message,last}),
    snapshot:()=>({owner:'soma-v79-netrun',newPersistenceDomain:false,energyOwner:'__SOMA_V42__ cyberdeck (debitEnergy)',
      machineOwner:'__SOMA_V42__ programs blind/lock/jam',billboards:!!billboards(),factions:!!root.__SOMA_FACTIONS79__?.adjust,
      cooldown,channel:!!channel,counts:{...counts},rewarded:live().state?.flags?.netrun79?.ads?.length||0,last,machines:machines()})});
  root.__SOMA_NETRUN79__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
  else setup();
})(typeof window!=='undefined'?window:globalThis);
