/* SOMA v79 soma: F5 « scan menant à une mission » and F6 « bail somatique ».
 * Owners reused: state.debt (+ v27 applyEffect/debtGain), v27 inventory for the
 * financed augmentations, state.flags for the lease record (generic flag owner,
 * kept by robustNormalize), the v20 CONTRACTS system (physical steps, desk
 * hand-in, contractReceipts = single payment), the v45 GPS (guidance only),
 * v32 enemies with the v33 « SÔMA RECOUVREMENT » faction, and the v70
 * perception adapter (reportContact) for the last known position.
 * No new save domain and no new storage key. Pure functions are exported for tests. */
(function(root){
  'use strict';
  const FLAG='soma79.lease';
  const CONFIG=Object.freeze({
    termHours:18,          // game hours between two échéances (1 game hour ≈ 83 s of unpaused play)
    warnHours:6,           // the échéance is shown as « proche » this long before it falls due
    collectorDebt:60,      // overdue with debt at or above this: recouvreurs are dispatched
    graceHours:6,          // overdue this long after a displayed warning: one leased item is repossessed
    maxDebtAfterFinance:95,
    creditPerPoint:6,      // same rate as the native clinic debtPay/debtCost
    installment:15,        // same size as the native clinic payment
    renegotiationHours:12,
    maxRenegotiations:2,
    collectors:2,collectorsHigh:3,highDebt:80,
    spawnMinDistance:18
  });
  const CONTRACT_ID='station-bail-clair';
  const CONTRACT=Object.freeze({
    id:CONTRACT_ID,district:'station',title:'Le bail en clair',giver:'Cellule NULL',
    steps:Object.freeze(['couronne-exterior','couronne-service','station-social']),
    reward:260,rep:2,deskZone:'station-exterior',
    brief:'Un tract de la Cellule NULL cache un mandat : rendre lisibles les clauses de reprise du bail somatique SÔMA avant la prochaine vague de recouvrements.',
    stepLabels:Object.freeze([
      'Photographier le barème de reprise affiché au guichet SÔMA de la Couronne',
      'Copier les échéanciers réels dans le local de service de la Couronne',
      'Faire certifier la copie par des témoins à Station Zéro'
    ]),
    completion:'Les clauses de reprise circulent en clair. SÔMA doit désormais négocier devant témoins.'
  });
  // Mission sheet (bible §7), kept next to the data it describes.
  const MISSION_SHEET=Object.freeze({
    situation:CONTRACT.brief,
    lieu:'Ville conceptuelle (cyberespace) : Couronne Phocéenne puis Station Zéro. Le système de contrats v20 ne porte que des zones conceptuelles.',
    objectifs:CONTRACT.stepLabels,
    preuve:'Chaque étape est validée devant son dispositif physique dans la zone exacte (advanceContract natif) ; la remise se fait au bureau des contrats de Station Zéro.',
    approches:'Une seule approche est prise en charge : présence physique devant chaque dispositif. La sécurité existante des zones réagit selon ses propres règles ; aucune approche furtive ou piratage dédiée n’est ajoutée.',
    reactions:'Aucune réaction ennemie spécifique ajoutée. Si le bail est en défaut, les recouvreurs SÔMA peuvent intervenir comme partout ailleurs.',
    etatApresRetour:'Contrat « done », reçu contract-station-bail-clair, réputation Station +2 et dette −2 (natif) ; une option de renégociation « clauses publiées » devient disponible.',
    recompense:'260 crédits, une seule fois (reçu natif).',
    reprise:'L’état est sauvé par le sérialiseur natif (state.contracts, contractReceipts, trackedContract) ; rescanner un tract ne recrée pas le contrat.'
  });
  const ADS=Object.freeze([
    'SÔMA Concessions — Votre corps, notre savoir-faire. Le vôtre, notre garantie.',
    'Bail somatique : 0 crédit aujourd’hui. Le reste plus tard, et en vous.',
    'Pourquoi posséder un bras quand vous pouvez en louer l’usage ?',
    'Échéance souple*. *Souplesse soumise à conditions de rigidité.',
    'Renégocier, c’est grandir ensemble. SÔMA grandit un peu plus.',
    'SÔMA Pay : payez partout. Nous savons déjà où vous êtes.'
  ]);

  const finite=n=>typeof n==='number'&&Number.isFinite(n);
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function fresh(){return{v:1,status:'none',items:[],principal:0,due:null,warnedAt:null,renegotiations:0,repossessed:[]};}
  function normalize(raw){
    const out=fresh();
    if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.v!==1)return out;
    out.status=['none','active','fled','closed'].includes(raw.status)?raw.status:'none';
    out.items=Array.isArray(raw.items)?raw.items.filter(x=>x&&typeof x.id==='string'&&finite(x.debt)&&x.debt>0)
      .map(x=>({id:x.id.slice(0,80),debt:clamp(Math.round(x.debt),1,100)})).slice(0,24):[];
    out.principal=finite(raw.principal)?clamp(Math.round(raw.principal),0,1000):0;
    out.due=finite(raw.due)?raw.due:null;
    out.warnedAt=finite(raw.warnedAt)?raw.warnedAt:null;
    out.renegotiations=finite(raw.renegotiations)?clamp(Math.floor(raw.renegotiations),0,10):0;
    out.repossessed=Array.isArray(raw.repossessed)?raw.repossessed.filter(x=>typeof x==='string').slice(-24):[];
    if(out.status==='active'&&out.due===null)out.status='none';
    return out;
  }
  function copy(l){return{...l,items:l.items.map(x=>({...x})),repossessed:l.repossessed.slice()};}
  function hourNow(s){const day=finite(s?.city?.day)&&s.city.day>=1?Math.floor(s.city.day):1;return day*24+(finite(s?.time)?s.time:0);}
  function itemDebt(price){return clamp(Math.round((finite(price)?price:0)/20),8,35);}

  function stage(lease,debt,now){
    const l=normalize(lease);
    if(l.status==='fled')return 'fled';
    if(l.status!=='active')return l.status==='closed'?'closed':'none';
    if(now<l.due-CONFIG.warnHours)return 'current';
    if(now<l.due)return 'warning';
    return debt>=CONFIG.collectorDebt?'default':'overdue';
  }
  function hoursLeft(lease,now){const l=normalize(lease);return l.due===null?null:l.due-now;}
  function warningVisible(st){return st==='warning'||st==='overdue'||st==='default';}
  function markWarned(lease,now){const l=normalize(lease);if(l.status!=='active'||l.warnedAt!==null)return l;
    const st=stage(l,0,now);if(st==='current')return l;l.warnedAt=now;return l;}

  function finance(lease,item,debt,now){
    const l=normalize(lease);
    if(l.status==='fled')return{ok:false,lease:l,reason:'SÔMA refuse : votre balise de bail est coupée. Dossier en fuite.'};
    if(!item||typeof item.id!=='string')return{ok:false,lease:l,reason:'Augmentation inconnue.'};
    if(l.items.some(x=>x.id===item.id))return{ok:false,lease:l,reason:'Cette augmentation est déjà sous bail.'};
    const points=itemDebt(item.price);
    if(debt+points>CONFIG.maxDebtAfterFinance)return{ok:false,lease:l,reason:`SÔMA refuse : capacité d’endettement corporel atteinte (${Math.round(debt)} + ${points} > ${CONFIG.maxDebtAfterFinance}).`};
    l.items.push({id:item.id,debt:points});l.principal+=points;
    if(l.status!=='active'){l.status='active';l.due=now+CONFIG.termHours;l.warnedAt=null;l.renegotiations=0;}
    return{ok:true,lease:l,debtDelta:points,reason:`${item.name||item.id} sous bail SÔMA · dette +${points} · échéance dans ${Math.round(l.due-now)} h`};
  }
  // Paying reduces the native debt; a debt brought under the collection threshold honours the échéance.
  function pay(lease,debt,credits,now,points=CONFIG.installment){
    const l=normalize(lease);
    const amount=Math.min(points,debt);
    if(!(amount>0))return{ok:false,lease:l,reason:'Aucune dette à payer.'};
    const cost=Math.ceil(amount*CONFIG.creditPerPoint);
    if(credits<cost)return{ok:false,lease:l,reason:`Crédits insuffisants (${cost}).`};
    const before=stage(l,debt,now);
    if(l.status==='active'){
      l.principal=Math.max(0,l.principal-Math.round(amount));
      if(l.principal===0){l.status='closed';l.due=null;l.warnedAt=null;}
      else if(debt-amount<CONFIG.collectorDebt&&(before==='overdue'||before==='default'||before==='warning')){l.due=now+CONFIG.termHours;l.warnedAt=null;}
    }
    return{ok:true,lease:l,debtDelta:-amount,creditCost:cost,
      reason:l.status==='closed'?'Bail soldé. SÔMA vous remercie de votre fidélité passée.':`${Math.round(amount)} points payés · ${cost} crédits`};
  }
  function settleCost(lease,debt){const l=normalize(lease);const points=Math.min(l.principal,debt);return{points,credits:Math.ceil(points*CONFIG.creditPerPoint)};}
  function settle(lease,debt,credits,now){const l=normalize(lease);if(l.status!=='active')return{ok:false,lease:l,reason:'Aucun bail actif.'};
    const {points}=settleCost(l,debt);
    if(points<=0){l.status='closed';l.principal=0;l.due=null;l.warnedAt=null;return{ok:true,lease:l,debtDelta:0,creditCost:0,reason:'Bail soldé.'};}
    const r=pay(l,debt,credits,now,points);
    if(r.ok){r.lease.status='closed';r.lease.principal=0;r.lease.due=null;r.lease.warnedAt=null;r.reason='Bail soldé. SÔMA vous remercie de votre fidélité passée.';}
    return r;
  }
  const RENEGOTIATIONS=Object.freeze({
    avenant:{label:'Signer l’avenant de fidélité (+12 h, dette +6)',effect:{debt:6},hours:12},
    donnees:{label:'Céder vos données comportementales (+12 h, tension +8, mémoire −5)',effect:{tension:8,memory:-5},hours:12},
    clauses:{label:'Opposer les clauses publiées par NULL (+18 h, sans frais)',effect:{},hours:18,requiresLeverage:true}
  });
  function renegotiate(lease,option,now,leverage=false){
    const l=normalize(lease),def=RENEGOTIATIONS[option];
    if(l.status!=='active')return{ok:false,lease:l,reason:'Aucun bail actif à renégocier.'};
    if(!def)return{ok:false,lease:l,reason:'Option inconnue.'};
    if(def.requiresLeverage&&!leverage)return{ok:false,lease:l,reason:'Il vous faut des clauses publiques à opposer.'};
    const max=CONFIG.maxRenegotiations+(leverage?1:0);
    if(l.renegotiations>=max)return{ok:false,lease:l,reason:'SÔMA ne renégocie plus ce dossier. Payez, ou partez.'};
    l.renegotiations++;l.due=Math.max(l.due,now)+def.hours;l.warnedAt=null;
    return{ok:true,lease:l,effect:{...def.effect},reason:`Échéance reportée de ${def.hours} h.`};
  }
  function flee(lease,district){
    const l=normalize(lease);
    if(l.status!=='active')return{ok:false,lease:l,reason:'Aucun bail actif.'};
    if(district!=='station')return{ok:false,lease:l,reason:'Seule la Cellule NULL de Station Zéro peut couper la balise du bail.'};
    l.status='fled';l.warnedAt=null;
    return{ok:true,lease:l,reason:'Balise du bail coupée par NULL. Les recouvreurs perdent votre trace ; la dette reste inscrite et SÔMA ne vous financera plus.'};
  }
  // Advance the lease by its own clock. Repossession requires a warning shown
  // earlier (warnedAt) and graceHours elapsed since both the warning and the échéance.
  function tick(lease,debt,now){
    const l=normalize(lease),events=[];
    const st=stage(l,debt,now);
    if(st==='overdue'){l.due=now+CONFIG.termHours;l.warnedAt=null;events.push({type:'renewed'});}
    else if(st==='default'&&l.warnedAt!==null&&now-l.warnedAt>=CONFIG.graceHours&&now-l.due>=CONFIG.graceHours&&l.items.length){
      const item=l.items.pop();l.repossessed.push(item.id);
      const relief=Math.ceil(item.debt/2);l.principal=Math.max(0,l.principal-relief);
      l.due=now+CONFIG.termHours;l.warnedAt=null;
      if(!l.items.length){l.status='closed';l.due=null;}
      events.push({type:'repossess',item:item.id,debtDelta:-relief});
    }
    return{lease:l,events,stage:stage(l,debt,now)};
  }
  function collectorCount(debt){return debt>=CONFIG.highDebt?CONFIG.collectorsHigh:CONFIG.collectors;}
  function shouldDispatch(st,district){return st==='default'&&district!=='station';}
  function isNullTract(item){return !!item&&(item.faction==='Cellule NULL'||item.baseImage==='affiche-cellule-null');}
  function isTractPoster(poster){return !!poster&&poster.category==='resistance';}

  /* ---------------- runtime (browser only) ---------------- */
  const g=name=>{try{return (0,eval)(name);}catch{return undefined;}};
  const S=()=>root.__SOMA__?.state;
  function readLease(){const s=S();return normalize(s?.flags?.[FLAG]);}
  function writeLease(l){const s=S();if(!s)return;s.flags??={};
    s.flags[FLAG]=l.status==='none'&&!l.repossessed.length?undefined:copy(l);if(s.flags[FLAG]===undefined)delete s.flags[FLAG];}
  function persist(){try{g('save')?.();}catch{}}
  function say(text,t=3){root.announce?.(text,t);}
  function factions(district,delta,reason){
    const f=root.__SOMA_FACTIONS79__;
    if(typeof f?.adjust==='function'){try{f.adjust(district,delta,reason);return true;}catch{}}
    const s=S();if(!s)return false;s.reputation??={};s.reputation[district]=clamp((Number(s.reputation[district])||0)+delta,-100,100);return false;
  }
  function addDebt(points){const s=S(),apply=g('applyEffect');
    if(points>0&&typeof apply==='function'){apply({debt:points});return;}
    s.debt=clamp((s.debt||0)+points,0,100);}
  function ad(){return ADS[Math.floor(hourNow(S())*7)%ADS.length];}

  // --- F6: lease UI -------------------------------------------------------
  function vendorOffers(){
    const ctx=g('v27ShopContext')?.(),vi=g('v27VendorItems'),item=g('v27Item'),owned=g('v27Owned'),EQ=g('V27_EQUIPMENT')||{},CH=g('V27_CHIPS')||{};
    if(!ctx||typeof vi!=='function')return[];
    return vi(ctx).filter(id=>(EQ[id]||CH[id])&&!owned?.(id)).map(id=>({id,...item(id)})).filter(x=>x.rarity!=='legendary').slice(0,6);
  }
  function grantItem(id){const p=g('v27Player')?.(),EQ=g('V27_EQUIPMENT')||{},CH=g('V27_CHIPS')||{};if(!p)return false;
    if(EQ[id]&&!p.inventory.equipment.includes(id))p.inventory.equipment.push(id);
    else if(CH[id]&&!p.inventory.chips.includes(id))p.inventory.chips.push(id);else return false;return true;}
  function revokeItem(id){const p=g('v27Player')?.();if(!p)return null;const name=g('v27Item')?.(id)?.name||id;
    p.inventory.equipment=p.inventory.equipment.filter(x=>x!==id);p.inventory.chips=p.inventory.chips.filter(x=>x!==id);
    p.installedChips=p.installedChips.filter(x=>x!==id);
    for(const [slot,v] of Object.entries(p.equipment||{}))if(v===id)p.equipment[slot]=null;
    try{g('v27ReconcileVitals')?.();}catch{}return name;}

  function doFinance(id){
    const s=S(),it={id,...(g('v27Item')?.(id)||{})};
    if(!vendorOffers().some(x=>x.id===id))return{ok:false,reason:'Financement disponible uniquement au comptoir qui vend cette augmentation.'};
    const r=finance(readLease(),it,s.debt,hourNow(s));
    if(!r.ok){say(r.reason,4);return r;}
    if(!grantItem(id))return{ok:false,reason:'Augmentation déjà possédée.'};
    const before=s.debt;addDebt(r.debtDelta);writeLease(r.lease);persist();refresh();
    say(`${r.reason} · ${ad()}`,5);return{...r,debtApplied:s.debt-before};
  }
  function doPay(all=false){
    const s=S(),now=hourNow(s);
    const r=all?settle(readLease(),s.debt,s.credits,now):pay(readLease(),s.debt,s.credits,now);
    if(!r.ok){say(r.reason,3);return r;}
    s.credits=Math.max(0,s.credits-r.creditCost);s.debt=clamp(s.debt+r.debtDelta,0,100);writeLease(r.lease);
    if(stage(r.lease,s.debt,now)!=='default')recallCollectors('Bail régularisé · recouvreurs rappelés.');
    persist();refresh();say(r.reason,3);return r;
  }
  function leverage(){return S()?.contracts?.[CONTRACT_ID]?.status==='done';}
  function doRenegotiate(option){
    const s=S(),r=renegotiate(readLease(),option,hourNow(s),leverage());
    if(!r.ok){say(r.reason,4);return r;}
    if(r.effect.debt)addDebt(r.effect.debt);
    if(r.effect.tension)s.tension=clamp(s.tension+r.effect.tension,0,100);
    if(r.effect.memory)s.memory=clamp(s.memory+r.effect.memory,0,100);
    writeLease(r.lease);recallCollectors('Avenant enregistré · recouvreurs rappelés.');persist();refresh();
    say(`${r.reason} ${option==='clauses'?'Les clauses publiques ont tenu.':ad()}`,4);return r;
  }
  function doFlee(){
    const s=S(),r=flee(readLease(),root.__SOMA__?.zone?.district);
    if(!r.ok){say(r.reason,4);return r;}
    writeLease(r.lease);factions('couronne',-3,'Balise du bail SÔMA coupée');factions('station',1,'Balise du bail SÔMA coupée');
    recallCollectors('Signal perdu · les recouvreurs se replient.');persist();refresh();say(r.reason,5);return r;
  }
  function leaseLines(){
    const s=S(),l=readLease(),now=hourNow(s),st=stage(l,s.debt,now),left=hoursLeft(l,now);
    const lines=[`Dette corporelle : ${Math.round(s.debt)} / 100 · seuil de recouvrement : ${CONFIG.collectorDebt}.`];
    if(st==='none')lines.push('Aucun bail somatique actif. Les augmentations peuvent être financées au comptoir qui les vend.');
    else if(st==='closed')lines.push('Bail soldé ou clos.'+(l.repossessed.length?` Reprises subies : ${l.repossessed.length}.`:''));
    else if(st==='fled')lines.push('Dossier en fuite : balise coupée par la Cellule NULL. La dette reste inscrite ; aucun nouveau financement.');
    else{
      lines.push(`Augmentations sous bail : ${l.items.map(x=>g('v27Item')?.(x.id)?.name||x.id).join(', ')||'aucune'} · capital restant ${l.principal}.`);
      lines.push(left>0?`Échéance dans ${Math.ceil(left)} h de jeu.`:`ÉCHÉANCE DÉPASSÉE depuis ${Math.floor(-left)} h.`);
      if(st==='warning')lines.push(`Avertissement : si la dette atteint ${CONFIG.collectorDebt} à l’échéance, des recouvreurs SÔMA seront envoyés.`);
      if(st==='default')lines.push(`DÉFAUT DE PAIEMENT. Des recouvreurs vous cherchent depuis votre dernière position connue. Sans régularisation ${CONFIG.graceHours} h après l’avertissement, la licence d’une augmentation louée sera révoquée et l’augmentation reprise.`);
    }
    lines.push(`« ${ad()} »`);
    return {lines,stage:st};
  }
  function openLease(){
    const s=S();if(!s||typeof root.showDialogue!=='function'&&typeof g('showDialogue')!=='function')return false;
    const show=root.showDialogue||g('showDialogue');
    const l=readLease(),{lines,stage:st}=leaseLines(),choices=[];
    if(l.status==='active'){
      const inst=Math.min(CONFIG.installment,s.debt),cost=Math.ceil(inst*CONFIG.creditPerPoint),all=settleCost(l,s.debt);
      choices.push({label:`Payer ${Math.ceil(inst)} points — ${cost} crédits`,tone:'dette',action:()=>doPay(false)});
      choices.push({label:`Solder le bail — ${all.credits} crédits`,tone:'dette',action:()=>doPay(true)});
      choices.push({label:'Renégocier avec SÔMA',tone:'négociation',action:()=>setTimeout(openRenegotiation,0),close:false});
      if(root.__SOMA__?.zone?.district==='station')choices.push({label:'Demander à NULL de couper la balise du bail',tone:'fuite',action:()=>doFlee()});
      else choices.push({label:'Fuir vers Station Zéro (NULL peut couper la balise)',tone:'fuite',action:()=>say('Rejoignez Station Zéro (cyberespace, district Station) : la Cellule NULL peut y couper la balise.',5)});
    }
    for(const o of l.status==='fled'?[]:vendorOffers())
      choices.push({label:`Financer — ${o.name} (dette +${itemDebt(o.price)})`,tone:'bail',action:()=>{doFinance(o.id);}});
    choices.push({label:'Fermer'});
    show('Bail somatique SÔMA',lines,choices,'SÔMA Concessions',st==='default'?'RECOUVREMENT':'BAIL');
    markShown();return true;
  }
  function openRenegotiation(){
    const show=root.showDialogue||g('showDialogue'),lev=leverage();
    const choices=Object.entries(RENEGOTIATIONS).filter(([,d])=>!d.requiresLeverage||lev)
      .map(([id,d])=>({label:d.label,tone:'négociation',action:()=>doRenegotiate(id)}));
    choices.push({label:'Refuser et partir'});
    show('Renégociation SÔMA',['« Nous comprenons parfaitement votre situation. Nous l’avons même modélisée. »',
      lev?'Les clauses rendues publiques par NULL obligent l’agent à négocier devant témoins.':'Chaque avenant se paie : en dette, ou en vous.',
      `Renégociations déjà accordées : ${readLease().renegotiations}.`],choices,'Agent de fidélisation SÔMA','AVENANT');
  }

  // --- HUD chip ----------------------------------------------------------
  let chip=null,lastStage=null;
  function markShown(){const s=S();if(!s)return;const before=readLease(),after=markWarned(before,hourNow(s));
    if(after.warnedAt!==before.warnedAt){writeLease(after);persist();}}
  function refresh(){
    const s=S();if(!s||!chip)return;
    const l=readLease(),now=hourNow(s),st=stage(l,s.debt,now),left=hoursLeft(l,now);
    chip.dataset.stage=st;
    chip.hidden=st==='none';
    chip.textContent=st==='current'?`BAIL SÔMA · échéance ${Math.ceil(left)} h`:
      st==='warning'?`BAIL SÔMA · ÉCHÉANCE PROCHE · ${Math.ceil(left)} h · seuil ${CONFIG.collectorDebt}`:
      st==='overdue'?'BAIL SÔMA · échéance passée · dette sous le seuil':
      st==='default'?`BAIL SÔMA · DÉFAUT · recouvreurs · reprise possible dans ${Math.max(0,Math.ceil(CONFIG.graceHours-(now-(l.warnedAt??now))))} h`:
      st==='fled'?'BAIL SÔMA · balise coupée · dossier en fuite':st==='closed'?'BAIL SÔMA · soldé':'';
    if(warningVisible(st)&&!chip.hidden&&chip.isConnected&&getComputedStyle(chip).display!=='none')markShown();
    if(st!==lastStage){if(st==='warning')say(`Avis SÔMA : échéance du bail dans ${Math.ceil(left)} h. Dette ${Math.round(s.debt)} / seuil ${CONFIG.collectorDebt}.`,5);
      if(st==='default')say('AVIS DE RECOUVREMENT · échéance dépassée, dette au-dessus du seuil. Des recouvreurs SÔMA sont mandatés.',6);
      lastStage=st;}
  }

  // --- collectors (v32 enemies, v33 SÔMA faction, v70 perception) ----------
  let dispatchedZone=null;
  function myCollectors(z){return (z?.robots||[]).filter(q=>q.soma79Collector);}
  function recallCollectors(message){
    const z=root.__SOMA__?.zone;if(!z?.robots)return 0;const n=myCollectors(z).filter(q=>q.health>0).length;
    z.robots=z.robots.filter(q=>!q.soma79Collector||q.health<=0);if(n&&message)say(message,3);return n;}
  function spawnPoint(z,seed,player){
    const op=g('openPoint');let best=null,bestD=-1;
    for(let i=0;i<12;i++){const p=typeof op==='function'?op(z,`soma79-${seed}-${i}`,.55):null;if(!p)continue;
      const d=Math.hypot(p.x-player.x,p.z-player.z);if(d>=CONFIG.spawnMinDistance)return p;if(d>bestD){best=p;bestD=d;}}
    return best;
  }
  function dispatch(){
    const soma=root.__SOMA__,z=soma?.zone,s=soma?.state,cam=soma?.camera;if(!z||!s||!cam)return 0;
    if(myCollectors(z).some(q=>q.health>0))return 0;
    const arche=root.__SOMA_V32__?.archetypes,fac=root.__SOMA_V33__?.factions?.soma;if(!arche)return 0;
    // The beacon reads the licence when the player crosses into the sector: one ping, no live feed.
    const ping={x:cam.x,z:cam.z},roles=['rifle','heavy','rifle'],n=collectorCount(s.debt);
    z.robots??=[];let made=0;
    for(let i=0;i<n;i++){
      const p=spawnPoint(z,i,ping);if(!p)continue;const role=roles[i%roles.length],a=arche[role]||arche.rifle;
      // The v37 saver only accepts known enemy id families (enemyIdKnown): keep the v32- prefix.
      z.robots.push({id:`v32-soma79-collector-${z.id}-${i}`,kind:'v32',v32Enemy:true,v32Role:role,
        v32Label:`${fac?.short||'SÔMA'} · Recouvreur`,v33Faction:'soma',v33Squad:`soma79:${z.id}`,soma79Collector:true,
        x:p.x,z:p.z,homeX:ping.x,homeZ:ping.z,targetX:ping.x,targetZ:ping.z,vx:0,vz:0,heading:Math.atan2(ping.x-p.x,ping.z-p.z),phase:i*.53,
        health:a.health,maxHealth:a.health,armor:a.armor,hostile:true,state:'search',detect:.5,attackClock:1+i*.3,searchClock:5,patrolIndex:0,
        v32Reward:a.reward,v32Color:fac?.color||[.92,.36,.12]});
      made++;
    }
    if(made){root.__SOMA_PERCEPTION70__?.reportContact?.('soma79-lease-beacon',ping,'lease-beacon');
      say(`Balise du bail lue à l’entrée du secteur · ${made} recouvreurs SÔMA en route vers votre dernière position connue.`,5);}
    return made;
  }

  // --- F5: QR on a NULL tract → v20 contract + v45 GPS ----------------------
  let pendingTrace=false,tracedKey=null;
  function revealed(){return !!S()?.contracts?.[CONTRACT_ID];}
  function contractObject(){return (g('CONTRACTS')||[]).find(c=>c.id===CONTRACT_ID)||null;}
  function trace(){
    const s=S(),c=contractObject(),rec=s?.contracts?.[CONTRACT_ID],v45=root.__SOMA_V45__;
    if(!c||!rec||rec.status==='done'||!v45?.setDestination)return false;
    const target=rec.status==='ready'?c.deskZone:c.steps[Math.min(rec.step||0,c.steps.length-1)];
    const label=`${c.title} · GPS NULL`,route=v45.state?.().route;
    if(route?.targetZone&&route.label!==label)return false; // never override the player's own GPS
    const ok=v45.setDestination(target,label,false);
    if(ok){tracedKey=`${rec.status}:${rec.step}`;pendingTrace=false;}
    return ok;
  }
  function scan(source){
    const s=S();if(!s)return{ok:false};
    if(revealed()){const ok=trace();say(ok?'QR déjà lu · tracé GPS rechargé.':'QR déjà lu · le contrat « Le bail en clair » est dans votre journal.',3);return{ok:true,already:true};}
    s.contracts[CONTRACT_ID]={status:'active',step:0};s.trackedContract=CONTRACT_ID;
    // Zones are built once; let the step zones rebuild (native populate) so their devices appear.
    const zones=root.__SOMA__?.world?.zones||{};
    for(const id of CONTRACT.steps)if(zones[id]&&zones[id]!==root.__SOMA__.zone)zones[id].static=null;
    try{g('v20UpdateTrackedObjective')?.();}catch{}
    persist();
    const ok=trace();pendingTrace=!ok;
    say(ok?'QR NULL décodé · contrat « Le bail en clair » · tracé GPS chargé.':
      'QR NULL décodé · contrat « Le bail en clair » ajouté au journal. Le tracé GPS se chargera dans le cyberespace (Néo-Massilia simulée).',5);
    return{ok:true,source,traced:ok};
  }
  function tractDialogue(title,body,source,extra){
    const show=root.showDialogue||g('showDialogue');
    const choices=[{label:'Scanner le QR du tract',tone:'cortex',action:()=>scan(source)}];
    if(extra)choices.push(extra);choices.push({label:'Fermer'});
    show(title,[body,'Un QR imprimé hors réseau est collé dans le coin. Signature : Cellule NULL.'],choices,'Cellule NULL','TRACT');
  }
  function overlayObjects(){
    const bb=root.__SOMA_BILLBOARDS79__,z=root.__SOMA__?.zone;if(!z)return;
    z.interactables??=[];
    if(typeof bb?.list!=='function')return;
    let items=[];try{items=bb.list()||[];}catch{return;}
    for(const it of items){
      if(!isNullTract(it)||it.source==='poster'||(it.zoneId&&it.zoneId!==z.id)||!finite(it.x)||!finite(it.z))continue;
      const id=`soma79-qr-${it.id}`;if(z.interactables.some(o=>o.id===id))continue;
      // Panels hang on a wall: stand the scan point 0.9 m in front of it, outside the building collider.
      const nx=finite(it.normal?.x)?it.normal.x:0,nz=finite(it.normal?.z)?it.normal.z:0;
      z.interactables.push({id,type:'soma79Qr',billboardId:it.id,x:it.x+nx*.9,z:it.z+nz*.9,label:'Scanner le QR — tract de la Cellule NULL'});
    }
  }

  // --- wrappers around existing global owners ---------------------------------
  function hideUnrevealed(fn){return function(...args){
    const list=g('CONTRACTS'),i=list&&!revealed()?list.findIndex(c=>c.id===CONTRACT_ID):-1;
    if(i<0)return fn.apply(this,args);
    const [c]=list.splice(i,1);try{return fn.apply(this,args);}finally{list.splice(i,0,c);}
  };}
  function installGlobal(name,make){
    const base=g(name);if(typeof base!=='function')return false;
    root.__soma79wrap=make(base);try{(0,eval)(`${name}=globalThis.__soma79wrap`);}finally{delete root.__soma79wrap;}
    return g(name)!==base;
  }
  function registerContract(){
    const list=g('CONTRACTS');if(!Array.isArray(list)||list.some(c=>c.id===CONTRACT_ID))return false;
    const zones=root.__SOMA__?.world?.zones||g('WORLD')?.zones;
    if(zones&&![...CONTRACT.steps,CONTRACT.deskZone].every(id=>zones[id]))return false;
    list.push({...CONTRACT,steps:CONTRACT.steps.slice(),stepLabels:CONTRACT.stepLabels.slice()});return true;
  }
  let installed={};
  function install(){
    installed.contract=registerContract();
    installed.desk=installGlobal('contractDeskDialogue',hideUnrevealed);
    installed.journal=installGlobal('renderContracts',hideUnrevealed);
    installed.populate=installGlobal('populate',hideUnrevealed);
    installed.submit=installGlobal('submitUrbanContract',base=>function(c,...rest){
      const r=base.call(this,c,...rest);
      if(c?.id===CONTRACT_ID&&r?.ok){factions('station',1,'Le bail en clair');factions('couronne',-1,'Le bail en clair');
        say('Les clauses de reprise circulent en clair. SÔMA devra négocier devant témoins.',5);}
      return r;});
    installed.object=installGlobal('objectDialogue',base=>function(o,...rest){
      if(o?.type==='soma79Qr'){tractDialogue('Tract de la Cellule NULL','« Votre corps n’est pas une garantie. Lisez le bail avant qu’il ne vous lise. »',`billboard:${o.billboardId}`);return;}
      if(o?.type==='poster'){const P=g('NARRATIVE')?.posters?.[o.contentId];
        const shown=(()=>{try{return (root.__SOMA_BILLBOARDS79__?.list?.()||[]).some(it=>it.posterId===o.contentId&&isNullTract(it));}catch{return false;}})();
        if(P&&(isTractPoster(P)||shown)){tractDialogue(P.title,P.body,`poster:${P.id}`,{label:'Archiver l’affiche',tone:'archive',action:()=>root.__SOMA__?.discoverPoster?.(P.id,true)});return;}}
      return base.call(this,o,...rest);});
  }

  // --- loop ---------------------------------------------------------------
  let lastZone=null,lastHour=null,lastAttempt=null;
  function loop(){
    const soma=root.__SOMA__,s=soma?.state,z=soma?.zone;if(!s||!z)return;
    const now=hourNow(s);
    if(z!==lastZone){
      if(lastZone?.robots)lastZone.robots=lastZone.robots.filter(q=>!q.soma79Collector);
      lastZone=z;dispatchedZone=null;overlayObjects();
    }else overlayObjects();
    const t=tick(readLease(),s.debt,now);
    if(t.events.length||JSON.stringify(t.lease)!==JSON.stringify(readLease())){
      writeLease(t.lease);
      for(const e of t.events){
        if(e.type==='renewed')say('Échéance SÔMA reconduite : votre dette est sous le seuil de recouvrement.',4);
        if(e.type==='repossess'){const name=revokeItem(e.item);s.debt=clamp(s.debt+e.debtDelta,0,100);
          s.tension=clamp(s.tension+12,0,100);s.memory=clamp(s.memory-4,0,100);recallCollectors();
          const show=root.showDialogue||g('showDialogue');
          show?.('Reprise SÔMA exécutée',[`La licence de ${name} a été révoquée. L’augmentation a été désactivée puis retirée par un technicien de reprise.`,
            'La cicatrice reste. La dette aussi, diminuée de moitié de la valeur reprise.',`Tension +12 · mémoire −4 · dette ${e.debtDelta}.`],[{label:'Fermer'}],'SÔMA Concessions','REPRISE');}
      }
      persist();
    }
    const st=t.stage;
    // Red zones own a persistent v33 garrison and cyber dives are not physical: no collectors there.
    const physical=!String(z.id).startsWith('v32-red-')&&!z.v32Hostile&&!(g('v27IsCyber')?.());
    // A refuge declared by another runtime (registerRefuge) holds the collectors back.
    const refuge=refugeHere();
    if(physical&&!refuge&&shouldDispatch(st,z.district)&&dispatchedZone!==z.id&&!s.driving&&s.health>0){dispatchedZone=z.id;dispatch();}
    if((st!=='default'||refuge)&&myCollectors(z).some(q=>q.health>0))recallCollectors(refuge?refuge+' · les recouvreurs SÔMA restent dehors.':undefined);
    const rec=s.contracts?.[CONTRACT_ID];
    // One GPS attempt per zone and contract step: the player may clear the trace at will.
    const attempt=rec&&`${z.id}|${rec.status}:${rec.step}`;
    if(rec&&rec.status!=='done'&&!z.v52District&&tracedKey!==`${rec.status}:${rec.step}`&&attempt!==lastAttempt){
      lastAttempt=attempt;const label=`${CONTRACT.title} · GPS NULL`,route=root.__SOMA_V45__?.state?.().route;
      if(pendingTrace||route?.label===label||!route?.targetZone)trace();}
    lastHour=now;refresh();
  }

  const CSS=`#v79-soma-lease{position:fixed;left:18px;top:178px;z-index:35;padding:3px 10px;font:600 11px/1.4 ui-monospace,monospace;
 letter-spacing:.08em;border:1px solid #ff975b;color:#ff975b;background:#140b06cc;pointer-events:none}
#v79-soma-lease[hidden]{display:none}
#v79-soma-lease[data-stage=warning]{color:#ffd27a;border-color:#ffd27a}
#v79-soma-lease[data-stage=default]{color:#fff;background:#8a1d1dcc;border-color:#ff5b5b}
#v79-soma-lease[data-stage=fled]{color:#59d9d2;border-color:#59d9d2}`;
  function setup(){
    const soma=root.__SOMA__;
    if(!soma?.state||!document.body){setTimeout(setup,150);return;}
    const style=document.createElement('style');style.id='soma-v79-soma-style';style.textContent=CSS;document.head.appendChild(style);
    chip=document.createElement('div');chip.id='v79-soma-lease';chip.hidden=true;chip.setAttribute('role','status');
    const row=document.getElementById('debtText')?.closest('.row');
    if(row){chip.style.cssText='position:static;display:block;margin-top:4px';row.after(chip);}else document.body.appendChild(chip);
    const actions=document.querySelector('#pause .actions');
    if(actions){const b=document.createElement('button');b.id='soma79LeaseButton';b.type='button';b.textContent='Bail somatique SÔMA';
      b.dataset.v66Category='body';b.onclick=()=>{root.closeModals?.();setTimeout(openLease,0);};actions.appendChild(b);}
    setInterval(()=>{try{loop();}catch(e){API.lastError=String(e?.message||e);}},500);
  }

  /* Refuges declared by other runtimes: fn() -> place label when the player stands in it, else
   * a falsy value. No refuge is declared by default. */
  const REFUGES=[];
  function registerRefuge(fn){if(typeof fn!=='function')throw new TypeError('Refuge invalide.');REFUGES.push(fn);return REFUGES.length;}
  function refugeHere(){for(const fn of REFUGES){try{const r=fn();if(r)return String(r);}catch{}}return '';}
  const API={version:'0.79.0',FLAG,CONFIG,CONTRACT,CONTRACT_ID,MISSION_SHEET,ADS,RENEGOTIATIONS,
    fresh,normalize,hourNow,itemDebt,stage,hoursLeft,warningVisible,markWarned,finance,pay,settle,settleCost,renegotiate,flee,tick,
    collectorCount,shouldDispatch,isNullTract,isTractPoster,
    lastError:null,
    lease:()=>readLease(),open:openLease,
    financeHere:doFinance,payNow:()=>doPay(false),settleNow:()=>doPay(true),renegotiateNow:doRenegotiate,fleeNow:doFlee,
    registerRefuge,refuge:refugeHere,
    scan,trace,dispatch,recallCollectors,collectors:()=>myCollectors(root.__SOMA__?.zone).map(q=>({id:q.id,x:q.x,z:q.z,state:q.state,health:q.health,homeX:q.homeX,homeZ:q.homeZ})),
    vendorOffers,
    snapshot:()=>({owner:'soma-v79-soma',newPersistenceDomain:false,leaseOwner:`state.flags['${FLAG}'] + state.debt`,
      contractOwner:'v20 CONTRACTS / state.contracts / contractReceipts',gpsOwner:'__SOMA_V45__.setDestination (guidage seulement)',
      installed:{...installed},lease:readLease(),pendingTrace,billboards:typeof root.__SOMA_BILLBOARDS79__?.list==='function',
      factions79:typeof root.__SOMA_FACTIONS79__?.adjust==='function'})};
  if(typeof module!=='undefined'&&module.exports){module.exports=API;return;}
  root.__SOMA_SOMA79__=API;
  // Synchronous: the v37 saver validates state.contracts against CONTRACTS on DOMContentLoaded.
  install();
  setup();
})(typeof window!=='undefined'?window:globalThis);
