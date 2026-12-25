/* SOMA v79 act4: Acte IV « Le bail du réel », suite de « Les rues se souviennent ».
 * One authored operation appended to the existing Act III owner (V45_OPERATIONS,
 * stored under soma-massilia.city.v45). Proofs, single payment and return to the
 * Station Zéro console stay those of progression74. This module adds no storage
 * key and no core domain: progression lives in V45.operations[id]; reputation
 * effects go through v45Rep into state.reputation once, when the dossier is paid.
 * Injected inside soma-v45-city before V45_OPERATION_BY_ID. Pure parts are
 * exported for Node tests.
 */
const V79_ACT4=(function(){
  'use strict';
  const ID='bail-du-reel';
  const HACK_COST=35,STEALTH_SECONDS=3.5,HACK_SECONDS=4.5;
  const DISTRICT_NAMES={station:'Cellule NULL (Station Zéro)',port:'Phocée Libre (Vieux-Port)',velours:'Réseau Velours',couronne:'Couronne Phocéenne'};
  // Any one of the listed standings opens the choice; an empty list is always open.
  const CHOICES=[
    {id:'registre-public',label:'Rendre public le registre de la simulation',requires:[{district:'station',min:2}],
     reputation:{station:3,couronne:-3,port:1},
     lines:['Le registre quitte la Couronne par trois canaux à la fois. Au matin, des familles lisent pour la première fois le nom de la personne qui occupait le corps de leur proche.',
      'SÔMA ne peut plus présenter Néo-Massilia comme une salle d’attente. La ville simulée reste en ligne ; ses résidents savent désormais où se trouve la porte.']},
    {id:'rachat-des-baux',label:'Imposer le rachat des baux par leurs locataires',requires:[{district:'port',min:2},{district:'velours',min:2}],
     reputation:{port:2,velours:2,couronne:-2},
     lines:['Les quais et le Réseau Velours rachètent les baux un par un, au prix que SÔMA affichait elle-même. Les contrats ne disparaissent pas : ils changent de main et deviennent résiliables par la personne qu’ils décrivent.',
      'C’est lent et coûteux. Personne ne quitte la simulation sans quelqu’un pour l’accueillir de l’autre côté.']},
    {id:'veto-d-eveil',label:'Arracher à la direction un veto d’éveil',requires:[{district:'couronne',min:2}],
     reputation:{couronne:3,station:-1},
     lines:['La direction signe un veto d’éveil : une personne qui demande à se réveiller ne pourra plus être maintenue dans Néo-Massilia au motif que son bail court encore.',
      'Éva relit la signature deux fois. « Ils ont cédé la clause, pas le cadastre. Il faudra revenir avant eux. »']},
    {id:'sursis',label:'Accepter le sursis proposé par la direction',requires:[],
     reputation:{couronne:1,station:-2},
     lines:['La direction propose un sursis : les renouvellements sont suspendus quatre-vingt-dix jours, le temps d’un « audit interne ». Vous acceptez, faute d’alliés pour exiger davantage.',
      'Rien n’est réglé. Mais quatre-vingt-dix nuits sans renouvellement, ce sont quatre-vingt-dix nuits pendant lesquelles quelqu’un peut encore dire non.']}
  ];
  const CHOICE_BY_ID=Object.fromEntries(CHOICES.map(c=>[c.id,c]));
  const OPERATION={
    id:ID,act:4,title:'Le bail du réel',district:'couronne',contact:'Éva Giraud',portrait:'portrait-eva-giraud',reward:1350,cred:240,
    intro:[
      'Acte IV, suite de « Les rues se souviennent ». Éva Giraud a retrouvé les relevés des rues réelles dans le Cadastre des corps : SÔMA Concessions s’en sert pour faire tourner Néo-Massilia, la ville simulée où dorment les personnes dont le corps est loué.',
      'Chaque nuit, un bail d’éveil se renouvelle seul. Tant que la simulation tient, la personne n’est pas réputée absente et son corps reste à la disposition du locataire. Il faut une copie du registre, une juriste pour la lire, puis une interruption que la direction ne pourra pas appeler une panne.',
      '« Nous ne chercherons pas à éteindre la ville, dit Éva. Des gens y vivent. Nous voulons qu’ils puissent en sortir. »'
    ],
    steps:[
      {zone:'couronne-low',kind:'channel',duration:3.2,proof:'obtenir',label:'Copier le registre des baux d’éveil au Cadastre des corps'},
      {zone:'couronne-annex',kind:'channel',duration:2.8,proof:'livrer',label:'Remettre la copie à Éva Giraud, Chambre Civique des Recours'},
      {zone:'couronne-interiorC',kind:'combat',count:4,proof:'interrompre',approaches:['combat','stealth','hack'],label:'Interrompre la synchronisation des baux au Cœur du Protocole'},
      {zone:'couronne-high',kind:'choice',proof:'atteindre',label:'Confronter la direction de SÔMA sur les Passerelles du Directoire',
       choices:CHOICES.map(c=>[c.id,c.label])}
    ]
  };
  const APPROACH_STEP=2,CHOICE_STEP=3;
  /* KŌSA (Passage Hikari) support at the interruption step: with a favourable standing the
   * cooperative's developers relay the intrusion, so the existing hack approach costs less
   * cyberdeck charge and takes less time. Same owners (v42 energy, v45 channel); nothing else moves. */
  const KOSA=Object.freeze({district:'kosa',min:2,hackCost:15,hackSeconds:3,
    line:'Le Passage Hikari propose son relais : les développeurs de KŌSA partagent la charge de l’intrusion.',
    epilogue:'Au Passage Hikari, les coopératives de KŌSA ont gardé une copie du relais qui a tenu cette nuit-là. Elle sert désormais à qui veut vérifier, depuis une borne du passage, que son bail ne se renouvelle plus seul.'});
  function supportOpen(read){return Number(read(KOSA.district))>=KOSA.min;}
  function hackCost(support){return support==='kosa'?KOSA.hackCost:HACK_COST;}
  function hackSeconds(support){return support==='kosa'?KOSA.hackSeconds:HACK_SECONDS;}
  function epilogueLines(choiceId,support){const c=CHOICE_BY_ID[choiceId];return c?[...c.lines,...(support==='kosa'?[KOSA.epilogue]:[])]:[];}

  function standingValue(district,root,fallbackState){
    const api=root&&root.__SOMA_FACTIONS79__;
    if(api&&typeof api.standing==='function'){
      try{const r=api.standing(district),v=typeof r==='number'?r:Number(r&&r.value);if(Number.isFinite(v))return v;}catch(e){}
    }
    const v=Number(fallbackState&&fallbackState.reputation&&fallbackState.reputation[district]);
    return Number.isFinite(v)?v:0;
  }
  function choiceOpen(choice,read){
    const c=typeof choice==='string'?CHOICE_BY_ID[choice]:choice;
    if(!c)return false;
    return !c.requires.length||c.requires.some(r=>read(r.district)>=r.min);
  }
  function requirementText(c,read){
    if(!c.requires.length)return 'toujours possible';
    return c.requires.map(r=>`${DISTRICT_NAMES[r.district]||r.district} ≥ ${r.min} (actuel ${read(r.district)})`).join(' ou ');
  }
  function alerted(g){return !!g&&g.health>0&&(g.state==='combat'||g.state==='search'||g.hostile===true||Number(g.detect)>=.5);}
  // Verdict for one non-lethal approach of the interruption step, from observed facts only.
  function approachVerdict(kind,facts){
    const guards=(facts&&facts.guards||[]).filter(g=>g&&g.health>0);
    if(kind==='combat')return guards.length?{ok:false,reason:`${guards.length} garde(s) encore debout.`}:{ok:true};
    if(kind==='stealth'){
      if(!facts.crouched)return {ok:false,reason:'Approche discrète : restez accroupi près du relais.'};
      if(guards.some(alerted))return {ok:false,reason:'La garde vous a repéré : l’approche discrète n’est plus possible tant qu’elle vous cherche.'};
      return {ok:true};
    }
    if(kind==='hack'){
      const cost=hackCost(facts.support);
      if(!(Number(facts.energy)>=cost))return {ok:false,reason:`Charge cyberdeck insuffisante · ${cost} requise.`};
      if(guards.some(g=>g.state==='combat'))return {ok:false,reason:'Impossible de pirater le relais pendant un échange de tirs.'};
      return {ok:true};
    }
    return {ok:false,reason:'Approche inconnue.'};
  }
  function outcomeDeltas(choiceId){const c=CHOICE_BY_ID[choiceId];return c?{...c.reputation}:{};}
  return Object.freeze({ID,OPERATION,CHOICES,CHOICE_BY_ID,APPROACH_STEP,CHOICE_STEP,HACK_COST,STEALTH_SECONDS,HACK_SECONDS,KOSA,
    supportOpen,hackCost,hackSeconds,epilogueLines,standingValue,choiceOpen,requirementText,alerted,approachVerdict,outcomeDeltas});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V79_ACT4;
if(typeof V45_OPERATIONS!=='undefined'&&!V45_OPERATIONS.some(op=>op.id===V79_ACT4.ID))V45_OPERATIONS.push(V79_ACT4.OPERATION);

/* Glue below runs only inside the v45 owner (closure helpers resolved at call time). */
function v79Act4Read45(district){return V79_ACT4.standingValue(district,typeof window!=='undefined'?window:null,typeof state!=='undefined'?state:null);}
function v79Act4Guards45(op,record){return (zone?.robots||[]).filter(q=>q.v45Owner===`operation-${op.id}-${record.step}`);}
function v79Act4Facts45(op,record){
  const deck=window.__SOMA_V42__;
  return {guards:v79Act4Guards45(op,record),crouched:!!deck?.isCrouched?.(),energy:Number(deck?.state?.()?.cyberdeck?.energy)};
}
function v79Act4ApproachAuthorized45(op,record,step,proof){
  if(!Array.isArray(step.approaches)||!proof||proof.channelReady!==true||!step.approaches.includes(proof.approach)||proof.approach==='combat')return false;
  // The support is re-checked when the proof is committed: a standing lost mid-channel pays the full price.
  const support=proof.approach==='hack'&&proof.support==='kosa'&&V79_ACT4.supportOpen(v79Act4Read45)?'kosa':null,cost=V79_ACT4.hackCost(support);
  const verdict=V79_ACT4.approachVerdict(proof.approach,{...v79Act4Facts45(op,record),support});
  if(!verdict.ok){announce(verdict.reason,3.5);return false;}
  if(proof.approach==='hack'&&window.__SOMA_V42__?.debitEnergy?.(cost)!==true){announce(`Charge cyberdeck insuffisante · ${cost} requise.`,3);return false;}
  proof.support=support;
  return true;
}
function v79Act4BeginApproach45(op,record,o,proof,kind,support=null){
  if(support==='kosa'&&!(kind==='hack'&&V79_ACT4.supportOpen(v79Act4Read45))){announce('Le relais KŌSA n’est pas ouvert : votre réputation auprès du Passage Hikari est insuffisante.',3.5);return false;}
  const verdict=V79_ACT4.approachVerdict(kind,{...v79Act4Facts45(op,record),support});
  if(!verdict.ok){announce(verdict.reason,3.5);return false;}
  const seconds=kind==='hack'?V79_ACT4.hackSeconds(support):V79_ACT4.STEALTH_SECONDS;
  closeModals();
  return v45BeginChannel('operation',op.id,o,seconds,()=>{proof.channelReady=true;proof.approach=kind;proof.support=support;
    if(v45CompleteOperationStep(op.id,null,proof)){record.approach=kind;if(proof.support)record.support=proof.support;v45Save(true);
      announce(kind==='hack'?(proof.support==='kosa'?'Relais piraté avec l’appui de KŌSA · la synchronisation des baux est suspendue':'Relais piraté · la synchronisation des baux est suspendue'):'Synchronisation coupée sans alerter la garde',3.5);return true}
    return false;});
}
function v79Act4ApproachDialogue45(op,record,step,o,proof){
  const guards=v79Act4Guards45(op,record).filter(q=>q.health>0),facts=v79Act4Facts45(op,record);
  if(!guards.length){const ok=v45CompleteOperationStep(op.id,null,proof);if(ok){record.approach=record.approach||'combat';v45Save(true)}return ok}
  const alert=guards.some(V79_ACT4.alerted);
  const lines=['Le Cœur du Protocole cadence les baux : à chaque battement, la simulation confirme que les dormeurs sont « présents ». Une garde de SÔMA protège le relais.',
    `${guards.length} garde(s) debout${alert?' · la garde vous cherche':' · la garde ne vous a pas repéré'}. Charge cyberdeck : ${Number.isFinite(facts.energy)?Math.floor(facts.energy):'—'}.`,
    'Neutraliser la garde valide l’étape au relais. L’approche discrète exige de rester accroupi sans être repéré ; le piratage consomme la charge du cyberdeck.'];
  const kosa=V79_ACT4.supportOpen(v79Act4Read45),K=V79_ACT4.KOSA;
  if(kosa)lines.push(`${K.line} Réputation KŌSA ${v79Act4Read45(K.district)} (seuil ${K.min}).`);
  showDialogue(op.title,lines,[
    ...(kosa?[{label:`Soutien KŌSA · pirater avec le relais du Passage Hikari · ${K.hackCost} charge · ${String(K.hackSeconds).replace('.',',')} s`,tone:'KŌSA',action:()=>v79Act4BeginApproach45(op,record,o,proof,'hack','kosa')}]:[]),
    {label:`Approche discrète · accroupi · ${String(V79_ACT4.STEALTH_SECONDS).replace('.',',')} s`,tone:'furtivité',action:()=>v79Act4BeginApproach45(op,record,o,proof,'stealth')},
    {label:`Pirater le relais · ${V79_ACT4.HACK_COST} charge · ${String(V79_ACT4.HACK_SECONDS).replace('.',',')} s`,tone:'piratage',action:()=>v79Act4BeginApproach45(op,record,o,proof,'hack')},
    {label:'Neutraliser la garde d’abord'}],op.contact,'ACTE IV');
  return true;
}
function v79Act4ChoiceAllowed45(step,choice){
  if(!step||step!==V79_ACT4.OPERATION.steps[V79_ACT4.CHOICE_STEP])return true;
  return V79_ACT4.choiceOpen(choice,v79Act4Read45);
}
function v79Act4ChoiceDialogue45(op,record,step,o,proof){
  const lines=['Sur les Passerelles du Directoire, trois administrateurs de SÔMA attendent derrière une vitre sans reflet. Ils ne nient rien : Néo-Massilia est un service, disent-ils, et ses résidents ont signé.',
    'La synchronisation est interrompue. Ce que vous obtiendrez dépend de qui, dans la ville, accepte de porter la suite avec vous.'];
  const choices=[];
  for(const c of V79_ACT4.CHOICES){
    const open=V79_ACT4.choiceOpen(c,v79Act4Read45);
    lines.push(`${open?'Possible':'Fermé'} · ${c.label} — ${V79_ACT4.requirementText(c,v79Act4Read45)}.`);
    if(open)choices.push({label:c.label,tone:'décision',action:()=>v45CompleteOperationStep(op.id,c.id,proof)});
  }
  choices.push({label:'Décider plus tard'});
  showDialogue(op.title,lines,choices,op.contact,'ACTE IV · CONFRONTATION');return true;
}
function v79Act4Close45(op,record){
  if(op?.id!==V79_ACT4.ID||record.outcome)return false;
  const choice=V79_ACT4.CHOICE_BY_ID[record.choice];if(!choice)return false;
  const applied={};
  for(const [district,delta] of Object.entries(choice.reputation)){const before=Number(state.reputation?.[district])||0;v45Rep(district,delta);applied[district]=(Number(state.reputation[district])||0)-before;}
  record.outcome={choice:choice.id,approach:record.approach||null,reputation:applied,...(record.support==='kosa'?{support:'kosa'}:{})};
  setTimeout(()=>{try{showDialogue(op.title,[...V79_ACT4.epilogueLines(choice.id,record.support),`Réputation : ${Object.entries(applied).map(([d,v])=>`${d} ${v>=0?'+':''}${v}`).join(', ')}. Le dossier est clos ; il ne sera pas payé une seconde fois.`],[{label:'Fermer'}],op.contact,'ACTE IV · ÉPILOGUE')}catch(e){}},0);
  return true;
}
if(typeof window!=='undefined')window.__SOMA_ACT4_79__=Object.freeze({
  id:V79_ACT4.ID,definition:V79_ACT4.OPERATION,choices:V79_ACT4.CHOICES,
  standing:d=>v79Act4Read45(d),
  openChoices:()=>V79_ACT4.CHOICES.filter(c=>V79_ACT4.choiceOpen(c,v79Act4Read45)).map(c=>c.id),
  kosaSupport:()=>({open:V79_ACT4.supportOpen(v79Act4Read45),standing:v79Act4Read45(V79_ACT4.KOSA.district),min:V79_ACT4.KOSA.min,hackCost:V79_ACT4.KOSA.hackCost,hackSeconds:V79_ACT4.KOSA.hackSeconds}),
  snapshot:()=>{const r=V45.operations[V79_ACT4.ID];return r?JSON.parse(JSON.stringify({owner:'soma-massilia.city.v45',...r})):null;}
});
