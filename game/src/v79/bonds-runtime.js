/* SOMA v79 bonds: liens avec les vingt personnages P01–P20 (décisions 9, 10, 11 et 29 du 19 décembre 2026).
 * Fiction proposée (« hypothèse de jeu »), au-dessus de people-runtime (confiance, respect, dette, peur).
 * - Compagnon : un seul allié à la fois (parmi les six qui ont accepté) suit le joueur à pied dans les
 *   cellules réelles : acteur natif zone.actors ancré, déplacé pas à pas avec le test de collision natif
 *   (même procédé que les abris de people-runtime). Il ne combat pas, s'abrite aux coups de feu, attend
 *   quand le joueur conduit ou parle, rejoint s'il est distancé. Bonus passif réel par rôle de la bible
 *   (v27Stats, prix v27, vitesse v45 par la fiche native du véhicule, intégrité, énergie du cyberdeck v42).
 * - Arcs : cinq scènes d'amitié puis de loyauté par personnage, débloquées par la confiance, la mission
 *   personnelle et les jours de jeu ; route de romance optionnelle derrière l'option « Contenu adulte »
 *   (state.settings.adultContent, propriétaire natif des réglages, désactivée par défaut). Texte seulement.
 * - Départ définitif : limite franchie deux fois ou menaces répétées ; personne ne meurt.
 * Un seul enregistrement state.flags["bonds79"], borné. Aucune clé de stockage, aucun domaine de sauvegarde.
 * Les trois compagnons historiques v26 (Nara, Idris, Salomé) ne sont pas touchés.
 * Les textes des scènes sont dans bonds-scenes.js ; les textes d'interface sont dans la table T ci-dessous. */
(function(root){
  'use strict';
  const NODE=typeof module!=='undefined'&&module.exports;
  const People=NODE?require('./people-runtime.js'):root.__SOMA_PEOPLE79__;
  const SCENES=NODE?require('./bonds-scenes.js'):root.__SOMA_BONDS79_SCENES__;
  const VERSION='0.79.0';
  const ART='art/illustrations/';
  const FLAG='bonds79';

  /* ---------------- table de chaînes (textes visibles du joueur) ---------------- */
  const T={
    mood:'LIEN',moodRomance:'À DEUX',moodCompanion:'COMPAGNON',moodGone:'DÉPART DÉFINITIF',
    close:'Fermer',leave:'Partir',later:'Plus tard',
    tiers:{contact:'contact',amitie:'amitié',loyaute:'loyauté',scellee:'loyauté scellée'},
    tone:{bond:'lien',romance:'à deux',companion:'compagnon',consent:'accord'},
    friendChoice:(k,t)=>`Passer un moment — « ${t} » (scène ${k}/5)`,
    friendMeta:(n,tier,k)=>`${n} · ${tier} · scène ${k}/5`,
    friendGain:(tr,re)=>`Confiance +${tr} · respect +${re}.`,
    friendLoyal:'Loyauté scellée. Ce lien ne dépend plus d’aucun service.',
    friendLoyalAlly:role=>`Loyauté scellée : son bonus de compagnon (${role}) est renforcé de moitié.`,
    friendLoyalFaction:f=>`Réputation ${f} +1 (une seule fois).`,
    need:{gone:'A quitté Marseille.',unmet:'Rencontrez d’abord ce personnage.',absent:'Absent aujourd’hui.',fear:'Trop de peur entre vous.',
      mission:'Après sa mission personnelle.',trust:n=>`Confiance ${n} requise.`,respect:n=>`Respect ${n} requis.`,gap:'Revenez un autre jour (heure de jeu).',done:'Arc d’amitié complet.',
      romFriend:n=>`Après la scène d’amitié ${n}.`,romLimit:'Route fermée : sa limite a été franchie.',romClosed:'Route fermée.',romOff:'Option « Contenu adulte » désactivée.'},
    romAsk:n=>`Écouter ce que ${n} veut vous dire`,
    romAskAgain:n=>`Revenir sur votre réponse — dire à ${n} que vos sentiments ont changé`,
    romYes:'Oui — je le veux aussi',romNo:'Non — restons amis',
    romDate:t=>`Aller au rendez-vous — « ${t} »`,
    romNight:t=>`Passer la soirée ensemble — « ${t} »`,
    romMorning:t=>`Le lendemain — « ${t} »`,
    romContinue:'Continuer cette relation',
    romStay:'Oui — rester cette nuit',romNotTonight:'Pas ce soir',
    romWithdraw:'Retirer votre accord — rester amis',
    romEnd:n=>`Mettre fin à la relation avec ${n} (retirer votre accord)`,
    romMeta:(n,k)=>`${n} · romance · étape ${k}/4`,
    romAccepted:n=>`Vous et ${n} l’avez choisi tous les deux. Rien n’est dû ; chacun peut y mettre fin.`,
    romDeclinedNote:'Votre refus est respecté : l’amitié et la confiance ne changent pas.',
    romWithdrawnNote:'Votre accord est retiré : la relation s’arrête, l’amitié et la confiance ne changent pas.',
    romNotTonightNote:'Rien ne presse. La question reste ouverte, sans conséquence.',
    romAdultOff:'Option « Contenu adulte » désactivée : la scène s’arrête au seuil.',
    romTogether:n=>`Vous êtes ensemble, ${n} et vous.`,
    romClosedByLimit:n=>`${n} met fin à la relation : sa limite a été franchie.`,
    romClosedByFear:n=>`${n} met fin à la relation : trop de peur entre vous.`,
    romAvailable:'une conversation est possible',
    romStatus:{declined:'vous avez dit non (amitié intacte)',open:'en cours',together:'ensemble',ended:'accord retiré (amitié intacte)',closed:'route fermée par le personnage'},
    compCome:(role,other)=>`Viens avec moi (compagnon : ${role})${other?` — remplace ${other}`:''}`,
    compJoin:(n,role,text)=>`${n} vous accompagne. ${role[0].toUpperCase()+role.slice(1)} : ${text}.`,
    compLine:role=>`« Je te suis. Côté ${role}, tu peux compter sur moi. Je ne me bats pas : aux coups de feu, je me mets à l’abri. »`,
    compBonus:(role,text,loyal)=>`Bonus actif (${role}${loyal?', loyauté':''}) : ${text}.`,
    compRule:'Un seul compagnon à la fois. Il suit à pied dans Marseille réelle, attend quand vous conduisez ou parlez, et vous rejoint si vous le distancez. L’escouade historique (Nara, Idris, Salomé) reste inchangée.',
    compStay:'Attends-moi ici',compFollow:'Suis-moi',compDismiss:'Tu peux rentrer (congédier)',
    compService:l=>`Service — ${l}`,
    compStays:n=>`${n} vous attend ici.`,compFollows:n=>`${n} vous suit.`,
    compDismissed:(n,where)=>`${n} rentre (${where}). Vous pourrez lui redemander de venir.`,
    compCover:n=>`${n} se met à l’abri.`,compBack:n=>`${n} vous rejoint.`,
    compLeft:n=>`${n} ne vous accompagne plus : trop de peur entre vous.`,
    compUnavailable:n=>`${n} ne peut pas vous accompagner pour l’instant.`,
    compStates:{suit:'vous suit',attend:'vous attend',abri:'à l’abri',dehors:'vous attend dehors (lieu non réel)',rejoint:'vous rejoint'},
    bonus:{maintenance:n=>`blindage maximal +${n}`,pilotage:n=>`vitesse maximale du véhicule conduit +${n} % (guidage radio)`,
      reconnaissance:n=>`bruit de vos tirs −${n} %`,soins:n=>`intégrité +${n} par seconde hors des tirs`,
      'réseau':(n,m)=>`énergie du cyberdeck +${n} par seconde, trace −${m} %`,'médiation':n=>`remise de ${n} % chez les vendeurs`},
    warn:n=>`${n} vous prévient : une menace de plus, et ce sera un départ définitif.`,
    gone:{trahison:n=>`${n} quitte Marseille pour de bon : sa limite a été franchie deux fois.`,menaces:n=>`${n} quitte Marseille pour de bon : trop de menaces.`},
    goneReason:{trahison:'limite franchie deux fois',menaces:'menaces répétées'},
    goneNote:'Son service et son arc sont clos. Personne n’est mort.',
    optLegend:'Contenu adulte',
    optLabel:'Romance et scènes intimes en texte (personnages et protagoniste adultes)',
    optNote:'Désactivé par défaut. Sans cette option, aucune route de romance n’est proposée ; une route déjà ouverte se termine sur une scène tendre, sans passage intime. L’option native « contenu mature réduit » la désactive aussi. Aucune image.',
    codexLabel:'Liens',codexSmall:'amitié · loyauté · compagnon',
    codexTitle:'Liens · amitié, loyauté, compagnon',
    codexLead:'Chaque personnage a un arc de cinq scènes (amitié, puis loyauté) débloqué par la confiance, sa mission personnelle et les jours de jeu. Fiction proposée, non canonique avant validation.',
    codexRomanceLead:'Route de romance optionnelle (option « Contenu adulte » active) : toujours un choix explicite du personnage et du vôtre, révocable ; un refus ne coûte rien ; franchir la limite du personnage ferme la route.',
    codexScenes:(k)=>`scènes ${k}/5`,codexNext:'Prochaine scène',codexRomance:'Romance',
    codexGone:(d,why)=>`A quitté Marseille pour de bon (jour ${d} · ${why}).`,
    codexCompanionTitle:'Compagnon',
    codexNoCompanion:'Aucun compagnon ne vous suit. Demandez-le à un allié (Rachid, Lina, Mina, Karim, Samir ou Nadia) dans son dialogue, après sa proposition acceptée.',
    codexCompanion:(n,state)=>`${n} — ${state}.`,
    codexBonusTable:'Bonus par rôle (renforcés de moitié à la loyauté scellée)',
    codexThreats:n=>`menaces : ${n}/3`
  };

  const CONFIG=Object.freeze({scenes:5,maxFear:30,
    need:Object.freeze([{trust:5},{trust:15,success:true},{trust:22,gap:true},{trust:28,respect:10,gap:true},{trust:34,gap:true}].map(Object.freeze)),
    gain:Object.freeze([{trust:4,respect:2},{trust:4,respect:2},{trust:5,respect:2},{trust:5,respect:3},{trust:8,respect:4}].map(Object.freeze)),
    romance:Object.freeze({afterScene:3,nightScene:4,trust:30,maxFear:10,steps:4,gainTrust:5}),
    threatsToLeave:3,warnAt:2,limitsToLeave:2,loyalFactor:1.5,
    follow:Object.freeze({near:2.6,far:34,maxSpeed:8.5,minSpeed:1.4,stuck:2.5,cover:8,shotRadius:45,shotWindow:2.2,spawnDelay:.8,healQuiet:8}),
    bonus:Object.freeze({maintenance:Object.freeze({stats:{maxArmor:20}}),pilotage:Object.freeze({vehicle:.10}),
      reconnaissance:Object.freeze({stats:{noiseMult:-.2}}),soins:Object.freeze({heal:.5}),
      'réseau':Object.freeze({energy:.4,stats:{traceMult:-.1}}),'médiation':Object.freeze({stats:{discount:.08}})})});
  const ROMANCE_STEPS=Object.freeze(['aveu','rdv','nuit','matin']);
  const ROM_STATES=Object.freeze(['declined','open','together','ended','closed']);
  const GONE=Object.freeze(['trahison','menaces']);
  const CHARS=People.CHARS,CHAR=Object.freeze(Object.fromEntries(CHARS.map(c=>[c.id,c])));

  /* ---------------- parties pures ---------------- */
  const finite=n=>typeof n==='number'&&Number.isFinite(n);
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const int=(v,a,b,d)=>finite(v)?clamp(Math.floor(v),a,b):d;
  function freshChar(){return {f:0,fDay:null,rom:null,r:0,rDay:null,threats:0,warned:false,gone:null,goneDay:null,gift:false};}
  function fresh(){return {v:1,companion:null,stay:false,chars:{}};}
  function normChar(raw){
    const o=freshChar();if(!raw||typeof raw!=='object')return o;
    o.f=int(raw.f,0,CONFIG.scenes,0);o.fDay=int(raw.fDay,1,1e6,null);
    o.rom=ROM_STATES.includes(raw.rom)?raw.rom:null;
    o.r=o.rom==='open'||o.rom==='together'?int(raw.r,1,CONFIG.romance.steps,1):0;
    if(o.rom==='together')o.r=CONFIG.romance.steps;else if(o.rom==='open'&&o.r>=CONFIG.romance.steps)o.rom='together';
    o.rDay=o.rom?int(raw.rDay,1,1e6,null):null;
    o.threats=int(raw.threats,0,9,0);o.warned=raw.warned===true;
    o.gone=GONE.includes(raw.gone)?raw.gone:null;o.goneDay=o.gone?int(raw.goneDay,1,1e6,1):null;
    o.gift=raw.gift===true&&o.f>=CONFIG.scenes;
    return o;
  }
  function normalize(raw){
    const out=fresh();if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.v!==1)return out;
    for(const [id,c] of Object.entries(raw.chars||{}))if(CHAR[id])out.chars[id]=normChar(c);
    out.companion=People.COMPANION_IDS.includes(raw.companion)&&!out.chars[raw.companion]?.gone?raw.companion:null;
    out.stay=raw.stay===true&&!!out.companion;
    return out;
  }
  const copy=r=>JSON.parse(JSON.stringify(r));
  function charOf(rec,id){return rec.chars[id]||freshChar();}
  function withChar(rec,id,fn){const r=normalize(rec),c=charOf(r,id);fn(c,r);r.chars[id]=normChar(c);return r;}
  const NOBODY=Object.freeze(People.normalize({v:1,chars:{P01:{}}}).chars.P01);
  const person=p=>p&&typeof p==='object'?p:NOBODY;
  function tier(b){return b.f>=CONFIG.scenes?'scellee':b.f>=4?'loyaute':b.f>=1?'amitie':'contact';}
  /* Friendship picture (art wave, lien-<slug>): shown from the loyalty tier on (four friendship scenes), the tier that
   * means a real bond. It depends on the friendship scenes only, never on the romance route or the adult option. */
  const BOND_ART_TIERS=Object.freeze(['loyaute','scellee']);
  function bondArt(ch,b){return ch?.slug&&BOND_ART_TIERS.includes(tier(b))?'lien-'+ch.slug:null;}
  function loyal(b){return b.f>=CONFIG.scenes;}
  // Common gate: the character must be there, met and not afraid.
  function gate(b,p,day){
    if(b.gone)return T.need.gone;if(p.stage==='unmet')return T.need.unmet;
    if(People.isAbsent(p,day))return T.need.absent;if(p.fear>=CONFIG.maxFear)return T.need.fear;return '';
  }
  // Next friendship scene. b: bond record of the character, p: people79 record of the character.
  function friendNext(b,p,day){
    p=person(p);const k=b.f;if(k>=CONFIG.scenes)return {ok:false,index:null,reason:b.gone?T.need.gone:T.need.done};
    const why=gate(b,p,day);if(why)return {ok:false,index:k,reason:why};
    const n=CONFIG.need[k];
    if(n.success&&p.stage!=='success')return {ok:false,index:k,reason:T.need.mission};
    if(p.trust<n.trust)return {ok:false,index:k,reason:T.need.trust(n.trust)};
    if(n.respect&&p.respect<n.respect)return {ok:false,index:k,reason:T.need.respect(n.respect)};
    if(n.gap&&b.fDay!=null&&day<=b.fDay)return {ok:false,index:k,reason:T.need.gap};
    return {ok:true,index:k,reason:''};
  }
  function playFriend(rec,id,p,day){
    const r0=normalize(rec),x=friendNext(charOf(r0,id),p,day);if(!x.ok)return {ok:false,rec:r0,reason:x.reason};
    const first=x.index===CONFIG.scenes-1;
    const r=withChar(r0,id,c=>{c.f=x.index+1;c.fDay=day;if(first)c.gift=true;});
    return {ok:true,rec:r,index:x.index,gain:{...CONFIG.gain[x.index]},sealed:first};
  }
  // Romance route: hidden unless the adult option is on; a route already open goes on (tender ending).
  function romanceVisible(b,adult){return !!adult||b.rom==='open'||b.rom==='together';}
  function romanceNext(b,p,day,adult){
    p=person(p);const R=CONFIG.romance;
    if(b.rom==='together')return {ok:false,step:null,reason:''};
    if(b.rom==='closed')return {ok:false,step:null,reason:p.limits>0?T.need.romLimit:T.need.romClosed};
    if(!romanceVisible(b,adult))return {ok:false,step:null,reason:T.need.romOff};
    const why=gate(b,p,day);if(why)return {ok:false,step:null,reason:why};
    if(p.limits>0)return {ok:false,step:null,reason:T.need.romLimit};
    if(b.rom!=='open'){
      if(b.f<R.afterScene)return {ok:false,step:'aveu',reason:T.need.romFriend(R.afterScene)};
      if(p.stage!=='success')return {ok:false,step:'aveu',reason:T.need.mission};
      if(p.trust<R.trust)return {ok:false,step:'aveu',reason:T.need.trust(R.trust)};
      if(p.fear>=R.maxFear)return {ok:false,step:'aveu',reason:T.need.fear};
      return {ok:true,step:'aveu',again:b.rom==='declined'||b.rom==='ended',reason:''};
    }
    const step=ROMANCE_STEPS[b.r];
    if(b.rDay!=null&&day<=b.rDay)return {ok:false,step,reason:T.need.gap};
    if(step==='nuit'&&b.f<R.nightScene)return {ok:false,step,reason:T.need.romFriend(R.nightScene)};
    return {ok:true,step,reason:''};
  }
  // The character has spoken first (aveu); the player answers. A refusal changes nothing else.
  function answerRomance(rec,id,p,day,adult,accept){
    const r0=normalize(rec),x=romanceNext(charOf(r0,id),p,day,adult);
    if(!x.ok||x.step!=='aveu')return {ok:false,rec:r0,reason:x.reason};
    return {ok:true,rec:withChar(r0,id,c=>{c.rom=accept?'open':'declined';c.r=accept?1:0;c.rDay=day;})};
  }
  function advanceRomance(rec,id,p,day,adult){
    const r0=normalize(rec),x=romanceNext(charOf(r0,id),p,day,adult);
    if(!x.ok||x.step==='aveu')return {ok:false,rec:r0,reason:x.reason};
    const last=x.step==='matin';
    return {ok:true,step:x.step,together:last,rec:withChar(r0,id,c=>{c.r=Math.min(CONFIG.romance.steps,c.r+1);c.rDay=day;if(last)c.rom='together';})};
  }
  // Consent withdrawn by the player: the route stops, nothing else moves.
  function withdraw(rec,id){
    const r0=normalize(rec),b=charOf(r0,id);if(b.rom!=='open'&&b.rom!=='together')return {ok:false,rec:r0};
    return {ok:true,rec:withChar(r0,id,c=>{c.rom='ended';c.r=0;})};
  }
  function nightParagraphs(id,adult){const s=SCENES[id]?.r;if(!s)return [];return adult?s.intime.slice():[...s.tendre,T.romAdultOff];}
  // Companion: one at a time, only an ally who accepted, present and not afraid.
  function canFollow(b,p,day){p=person(p);return p.companion==='ally'&&!b.gone&&!People.isAbsent(p,day)&&p.fear<CONFIG.maxFear;}
  function setCompanion(rec,id,p,day){
    const r0=normalize(rec);if(!People.COMPANION_IDS.includes(id)||!canFollow(charOf(r0,id),p,day))return {ok:false,rec:r0};
    const r=normalize(r0);const replaced=r.companion&&r.companion!==id?r.companion:null;r.companion=id;r.stay=false;return {ok:true,rec:r,replaced};
  }
  function dismiss(rec){const r=normalize(rec);r.companion=null;r.stay=false;return r;}
  function bonusFor(id,isLoyal){
    const role=CHAR[id]?.companion,def=role&&CONFIG.bonus[role];if(!def)return null;
    const k=isLoyal?CONFIG.loyalFactor:1,stats={};for(const [key,v] of Object.entries(def.stats||{}))stats[key]=Math.round(v*k*1000)/1000;
    const b={role,loyal:!!isLoyal,stats,vehicle:def.vehicle?Math.round(def.vehicle*k*1000)/1000:0,heal:Math.round((def.heal||0)*k*1000)/1000,energy:Math.round((def.energy||0)*k*1000)/1000};
    const pct=v=>Math.round(Math.abs(v)*100);
    b.text=role==='maintenance'?T.bonus.maintenance(stats.maxArmor):role==='pilotage'?T.bonus.pilotage(pct(b.vehicle)):
      role==='reconnaissance'?T.bonus.reconnaissance(pct(stats.noiseMult)):role==='soins'?T.bonus.soins(b.heal):
      role==='réseau'?T.bonus['réseau'](b.energy,pct(stats.traceMult)):T.bonus['médiation'](pct(stats.discount));
    return b;
  }
  // Applied after the native clamps of v27Stats: keep the same bounds.
  function applyStats(s,bonus){
    if(!s||!bonus)return s;const st=bonus.stats||{};
    if(st.maxArmor)s.maxArmor+=st.maxArmor;
    if(st.noiseMult)s.noiseMult=Math.max(.3,s.noiseMult+st.noiseMult);
    if(st.traceMult)s.traceMult=clamp(s.traceMult+st.traceMult,.3,1.4);
    if(st.discount)s.discount=clamp(s.discount+st.discount,0,.48);
    return s;
  }
  // A dialogue threat in people79: fear +40, trust −30, respect −10 with the character gone for the day (limits unchanged).
  function isThreat(prev,cur,day){
    if(!prev||!cur||cur.left!==day||cur.limits!==prev.limits)return false;
    return cur.fear-prev.fear>=40||prev.trust-cur.trust>=30||prev.respect-cur.respect>=10;
  }
  /* Watches people79 between two ticks. prev/cur: {id: people char}. Returns the new record and events:
   * warn (second threat), gone (third threat or limit crossed twice), romance-closed, companion-left. */
  function observe(rec,prev,cur,day){
    let r=normalize(rec),changed=false;const events=[];
    for(const ch of CHARS){const id=ch.id,p=cur?.[id];if(!p)continue;let b=charOf(r,id);if(b.gone)continue;
      if(isThreat(prev?.[id],p,day)){r=withChar(r,id,c=>{c.threats=Math.min(9,c.threats+1);});b=charOf(r,id);changed=true;}
      const why=p.limits>=CONFIG.limitsToLeave?'trahison':b.threats>=CONFIG.threatsToLeave?'menaces':null;
      if(why){r=withChar(r,id,c=>{c.gone=why;c.goneDay=day;if(c.rom==='open'||c.rom==='together'){c.rom='closed';c.r=0;}});
        if(r.companion===id)r=dismiss(r);events.push({type:'gone',id,reason:why});continue;}
      if(b.threats>=CONFIG.warnAt&&!b.warned){r=withChar(r,id,c=>{c.warned=true;});events.push({type:'warn',id});}
      if((b.rom==='open'||b.rom==='together')&&(p.limits>0||p.fear>=CONFIG.maxFear)){
        r=withChar(r,id,c=>{c.rom='closed';c.r=0;});events.push({type:'romance-closed',id,reason:p.limits>0?'limit':'fear'});}
      if(r.companion===id&&!canFollow(charOf(r,id),p,day)){r=dismiss(r);events.push({type:'companion-left',id});}
    }
    return {rec:r,events,changed:changed||events.length>0};
  }
  function wordCount(text){return String(text).trim().split(/\s+/).filter(Boolean).length;}
  function sceneStats(){
    const out={};
    for(const ch of CHARS){const s=SCENES[ch.id],w=a=>a.reduce((n,x)=>n+wordCount(x),0);
      const friend=s.f.reduce((n,x)=>n+w(x.p),0),rom=ROMANCE_STEPS.reduce((n,k)=>n+w(s.r[k].p),0),intime=w(s.r.intime),tendre=w(s.r.tendre);
      const short=wordCount(s.r.refus)+wordCount(s.r.retrait)+wordCount(s.r.limite)+wordCount(s.adieu);
      out[ch.id]={friendScenes:s.f.length,romanceScenes:ROMANCE_STEPS.length,scenes:s.f.length+ROMANCE_STEPS.length,friendWords:friend,romanceWords:rom,
        intimateWords:intime,tenderWords:tendre,shortWords:short,words:friend+rom+intime+tendre+short};}
    return out;
  }
  function canonSection(){
    return {id:'liens',title:'Liens, compagnon et départs (décisions du 19 décembre 2026)',
      lead:'Amitié, loyauté et romance optionnelle avec les vingt personnages de la bible ; un compagnon qui suit à pied ; des départs définitifs.',
      source:'Source : docs/specs/v79-ville-affichee/decisions-30-questions.md (9, 10, 11, 29) et CHARACTERS_BIBLE lot 03. Fiction proposée, non canonique avant validation.',
      entries:[
        {title:'Compagnon qui suit',status:'jeu',text:'Un allié à la fois (Rachid, Lina, Mina, Karim, Samir ou Nadia) suit le joueur à pied dans les cellules réelles, s’abrite aux coups de feu, ne combat pas, et applique un bonus passif réel selon son rôle. L’escouade historique v26 n’est pas modifiée.'},
        {title:'Arcs d’amitié et de loyauté',status:'jeu',text:'Cinq scènes par personnage, débloquées par la confiance, la mission personnelle et les jours de jeu ; chaque scène augmente la confiance et le respect de people79 une seule fois.'},
        {title:'Romance optionnelle',status:'jeu',text:'Quatre étapes en texte par personnage, derrière l’option « Contenu adulte » désactivée par défaut ; accord explicite et révocable des deux côtés ; un refus ne coûte rien ; franchir la limite du personnage ferme la route.'},
        {title:'Départ définitif',status:'jeu',text:'Limite franchie deux fois ou trois menaces : le personnage quitte la ville pour de bon, son service et son arc se ferment. Personne ne meurt ; les armes du joueur ne tuent pas ces personnages.'},
        {title:'Voix, cadeaux, vie commune',status:'proposition',text:'Aucune scène n’est doublée ni illustrée ; il n’y a ni cadeaux, ni jalousie, ni logement partagé, ni compagnon en combat.'}
      ]};
  }

  /* ---------------- runtime navigateur ---------------- */
  const g=name=>{try{return (0,eval)(name);}catch{return undefined;}};
  const soma=()=>root.__SOMA__;
  const S=()=>soma()?.state;
  const R={installed:{},errors:[],stateRef:null,prev:null,npcInstalls:0,bonus:null,depth:{},derived:new WeakMap(),
    comp:{actor:null,zone:null,state:null,cover:null,stuck:0,walked:0,spawnAt:0,lastShot:0,quietSince:0,teleports:0},card:null,optForm:null};
  function err(e){if(R.errors.length<12)R.errors.push(String(e?.message||e));}
  function rec(){return normalize(S()?.flags?.[FLAG]);}
  function write(r){const s=S();if(!s)return;s.flags??={};s.flags[FLAG]=copy(normalize(r));}
  function persist(){try{g('save')?.();}catch(e){err(e);}}
  function say(t,sec=4){try{(root.announce||g('announce'))?.(t,sec);}catch{}}
  function day(){const d=S()?.city?.day;return finite(d)&&d>=1?Math.floor(d):1;}
  function paused(){return g('paused')===true;}
  function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function hash(text){let h=2166136261;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
  function settings(){return S()?.settings||null;}
  function adult(){const s=settings();return !!s&&s.adultContent===true&&!s.matureReduced;}
  function setAdult(on){const s=settings();if(!s)return false;s.adultContent=on===true;
    try{if(typeof root.applySettings==='function')root.applySettings();}catch(e){err(e);}syncOption();persist();return adult();}
  function peopleChar(id){return People.record().chars[id]||NOBODY;}
  // Trust and respect earned by a scene go to people79 through its own normalizer (schema unchanged).
  function peopleGain(id,d){const s=S();if(!s)return;const r=People.normalize(s.flags?.[People.FLAG]),c=r.chars[id];if(!c)return;
    c.trust=clamp(c.trust+(d.trust||0),-100,100);c.respect=clamp(c.respect+(d.respect||0),-100,100);s.flags[People.FLAG]=People.normalize(r);}
  function choice(label,action,tone=''){return {label,tone,action:()=>setTimeout(()=>{try{action();}catch(e){err(e);}},0)};}
  function show(title,lines,choices,meta,mood,id){const f=root.showDialogue||g('showDialogue');if(typeof f!=='function')return false;
    setTimeout(()=>{try{f(title,lines,choices,meta,mood);decorate(id);}catch(e){err(e);}},0);return true;}
  function decorate(id){
    document.getElementById('v79-bonds-card')?.remove();document.getElementById('v79-people-card')?.remove();
    const card=id&&People.card?.(id),host=document.getElementById('dialogueChoices');if(!card||!host)return;
    const b=charOf(rec(),id),el=document.createElement('div');el.id='v79-bonds-card';const lien=bondArt(CHAR[id],b);
    el.innerHTML=`<img alt="" src="${ART}${esc(card.img)}.webp">${lien?`<img class="lien" alt="" src="${ART}${esc(lien)}.webp">`:''}<div><b>${esc(card.name)}</b><br><small>${esc(card.sub||'')}</small><br><small class="rel">${esc(T.tiers[tier(b)])} · ${esc(T.codexScenes(b.f))} · ${esc(card.rel||'')}</small></div>`;
    for(const img of el.querySelectorAll('img'))img.onerror=()=>img.remove();
    host.before(el);
  }

  // ---- scènes d'amitié ----
  function friendScene(id){
    const ch=CHAR[id],x=playFriend(rec(),id,peopleChar(id),day());if(!x.ok){say(x.reason,4);return false;}
    write(x.rec);peopleGain(id,x.gain);
    const sc=SCENES[id].f[x.index],extra=[T.friendGain(x.gain.trust,x.gain.respect)];
    if(x.sealed){
      if(ch.companion)extra.push(T.friendLoyalAlly(ch.companion));else extra.push(T.friendLoyal);
      if(ch.faction){try{const F=root.__SOMA_FACTIONS79__;F?.adjust?.(ch.faction,1,`${ch.name} · ${T.tiers.scellee}`);extra.push(T.friendLoyalFaction(F?.factions?.[ch.faction]||ch.aff));}catch(e){err(e);}}
    }
    persist();
    show(sc.t,[...sc.p,...extra],[{label:T.close}],T.friendMeta(ch.name,T.tiers[tier(charOf(rec(),id))],x.index+1),T.mood,id);
    return true;
  }
  // ---- romance (texte, accord explicite des deux côtés) ----
  function romanceScene(id){
    const ch=CHAR[id],b=charOf(rec(),id),x=romanceNext(b,peopleChar(id),day(),adult());if(!x.ok){if(x.reason)say(x.reason,4);return false;}
    const s=SCENES[id].r,meta=k=>T.romMeta(ch.name,k);
    const stop=()=>{const w=withdraw(rec(),id);if(!w.ok)return;write(w.rec);persist();show(ch.name,[s.retrait,T.romWithdrawnNote],[{label:T.close}],meta(b.r),T.moodRomance,id);};
    if(x.step==='aveu'){
      show(s.aveu.t,s.aveu.p,[
        choice(T.romYes,()=>{const a=answerRomance(rec(),id,peopleChar(id),day(),adult(),true);if(!a.ok)return;write(a.rec);persist();say(T.romAccepted(ch.name),6);},T.tone.consent),
        choice(T.romNo,()=>{const a=answerRomance(rec(),id,peopleChar(id),day(),adult(),false);if(!a.ok)return;write(a.rec);persist();
          show(ch.name,[s.refus,T.romDeclinedNote],[{label:T.close}],meta(1),T.moodRomance,id);},T.tone.consent),
        {label:T.later}],meta(1),T.moodRomance,id);
      return true;}
    if(x.step==='rdv'){
      show(s.rdv.t,s.rdv.p,[
        choice(T.romContinue,()=>{const a=advanceRomance(rec(),id,peopleChar(id),day(),adult());if(a.ok){write(a.rec);persist();}},T.tone.consent),
        choice(T.romWithdraw,stop,T.tone.consent)],meta(2),T.moodRomance,id);
      return true;}
    if(x.step==='nuit'){
      show(s.nuit.t,s.nuit.p,[
        choice(T.romStay,()=>{const a=advanceRomance(rec(),id,peopleChar(id),day(),adult());if(!a.ok)return;write(a.rec);persist();
          show(s.nuit.t,nightParagraphs(id,adult()),[{label:T.close}],meta(3),T.moodRomance,id);},T.tone.consent),
        choice(T.romNotTonight,()=>say(T.romNotTonightNote,4),T.tone.consent),
        choice(T.romWithdraw,stop,T.tone.consent)],meta(3),T.moodRomance,id);
      return true;}
    show(s.matin.t,s.matin.p,[
      choice(T.romContinue,()=>{const a=advanceRomance(rec(),id,peopleChar(id),day(),adult());if(!a.ok)return;write(a.rec);
        peopleGain(id,{trust:CONFIG.romance.gainTrust});persist();say(T.romTogether(ch.name),5);},T.tone.consent),
      choice(T.romWithdraw,stop,T.tone.consent)],meta(4),T.moodRomance,id);
    return true;
  }
  function endRomance(id){
    const ch=CHAR[id],w=withdraw(rec(),id);if(!w.ok)return false;write(w.rec);persist();
    show(ch.name,[SCENES[id].r.retrait,T.romWithdrawnNote],[{label:T.close}],ch.name,T.moodRomance,id);return true;
  }
  // Choices added to the people79 dialogues of a met character (and to the companion's own dialogue).
  function bondChoices(id){
    const out=[],r=rec(),b=charOf(r,id),p=peopleChar(id),d=day();if(!CHAR[id]||b.gone)return out;
    const f=friendNext(b,p,d);if(f.ok)out.push(choice(T.friendChoice(f.index+1,SCENES[id].f[f.index].t),()=>friendScene(id),T.tone.bond));
    const x=romanceNext(b,p,d,adult());
    if(x.ok){const s=SCENES[id].r,label=x.step==='aveu'?(x.again?T.romAskAgain(CHAR[id].name):T.romAsk(CHAR[id].name)):
      x.step==='rdv'?T.romDate(s.rdv.t):x.step==='nuit'?T.romNight(s.nuit.t):T.romMorning(s.matin.t);
      out.push(choice(label,()=>romanceScene(id),T.tone.romance));}
    if(b.rom==='open'||b.rom==='together')out.push(choice(T.romEnd(CHAR[id].name),()=>endRomance(id),T.tone.consent));
    return out;
  }
  function homeChoices(id){
    const out=bondChoices(id),r=rec(),b=charOf(r,id);
    if(CHAR[id]?.companion&&r.companion!==id&&canFollow(b,peopleChar(id),day()))
      out.push(choice(T.compCome(CHAR[id].companion,r.companion?CHAR[r.companion].name:''),()=>recall(id),T.tone.companion));
    return out;
  }

  // ---- compagnon ----
  function activeBonus(){const r=rec(),id=r.companion;if(!id||!soma()?.zone?.v52District)return null;return bonusFor(id,loyal(charOf(r,id)));}
  function recall(id){
    const ch=CHAR[id],x=setCompanion(rec(),id,peopleChar(id),day());if(!x.ok){say(T.compUnavailable(ch.name),4);return false;}
    write(x.rec);persist();removeActor();R.comp.spawnAt=0;R.bonus=activeBonus();
    const b=bonusFor(id,loyal(charOf(rec(),id)));say(T.compJoin(ch.name,ch.companion,b.text),6);return true;
  }
  function dismissNow(silent){
    const r=rec(),id=r.companion;if(!id)return false;write(dismiss(r));persist();removeActor();R.bonus=null;
    if(!silent)say(T.compDismissed(CHAR[id].name,CHAR[id].where),5);return true;
  }
  function setStay(on){const r=rec();if(!r.companion)return false;r.stay=!!on;write(r);persist();say((on?T.compStays:T.compFollows)(CHAR[r.companion].name),3);return true;}
  function companionTalk(id){
    const ch=CHAR[id],r=rec();if(!ch||r.companion!==id)return false;
    const a=R.comp.actor,cam=soma()?.camera;if(a&&cam)a.heading=Math.atan2(cam.x-a.x,cam.z-a.z);
    const b=bonusFor(id,loyal(charOf(r,id)));
    show(ch.name,[T.compLine(ch.companion),T.compBonus(ch.companion,b.text,b.loyal),T.compRule],[
      choice(T.compService(ch.service.label),()=>People.service(id),'service'),...bondChoices(id),
      choice(r.stay?T.compFollow:T.compStay,()=>setStay(!r.stay),T.tone.companion),
      choice(T.compDismiss,()=>dismissNow(false),T.tone.companion),{label:T.leave}],`${ch.name} · ${ch.companion}`,T.moodCompanion,id);
    return true;
  }
  function blocked(z,x,y,rad=.3){const f=soma()?.blockedIn;return typeof f==='function'?!!f(z.id,x,y,rad):false;}
  function removeActor(){
    const c=R.comp;for(const z of Object.values(soma()?.world?.zones||{}))if(z?.actors?.some(a=>a.bonds79Id))z.actors=z.actors.filter(a=>!a.bonds79Id);
    const z=soma()?.zone;if(z?.actors?.some(a=>a.bonds79Id))z.actors=z.actors.filter(a=>!a.bonds79Id);
    c.actor=null;c.zone=null;c.cover=null;c.stuck=0;
  }
  // A free spot near the player, behind the camera first, never inside a collider.
  function spotNear(z,cam){
    const back=(cam.yaw||0)+Math.PI;
    for(const d of [2.6,3.4,2,4.4,5.5])for(const o of [0,.6,-.6,1.2,-1.2,1.9,-1.9,2.6,-2.6,Math.PI]){
      const a=back+o,x=cam.x+Math.sin(a)*d,y=cam.z+Math.cos(a)*d;
      if(Math.abs(x)<z.w/2-1&&Math.abs(y)<z.h/2-1&&!blocked(z,x,y,.45))return {x,z:y};}
    return null;
  }
  function spawn(z,id){
    const cam=soma()?.camera;if(!cam)return false;const p=spotNear(z,cam);if(!p)return false;
    const ch=CHAR[id],hex=h=>{const n=parseInt(String(h).slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];};
    const tint={port:'#59d9d2',forge:'#e7b84a',velours:'#c98bff',calanques:'#7fd6ff',corniche:'#ff5fa2',couronne:'#ffc17b',if:'#9fd88a'}[ch.faction]||'#b9c7c9';
    const a={id:'bonds79-companion',bonds79Id:id,name:ch.name,role:`${ch.job} · ${ch.companion}`,x:p.x,z:p.z,homeX:p.x,homeZ:p.z,targetX:p.x,targetZ:p.z,vx:0,vz:0,
      heading:Math.atan2(cam.x-p.x,cam.z-p.z),personality:'named',skin:hash(id)%6,coat:hex(tint),adult:true,panic:0,phase:0,nightAnchored:true};
    z.actors.push(a);R.comp.actor=a;R.comp.zone=z.id;R.comp.stuck=0;R.comp.cover=null;return true;
  }
  function teleport(z,a){const cam=soma()?.camera,p=cam&&spotNear(z,cam);if(!p)return false;a.x=p.x;a.z=p.z;R.comp.stuck=0;R.comp.teleports++;return true;}
  // One step with the native collision test; slides around an obstacle by trying nearby headings.
  function step(z,a,tx,tz,speed,dt){
    const dx=tx-a.x,dz=tz-a.z,d=Math.hypot(dx,dz);if(d<.05)return true;
    const len=Math.min(d,speed*dt),base=Math.atan2(dx,dz);
    for(const o of [0,.5,-.5,1,-1,1.5,-1.5]){const h=base+o,nx=a.x+Math.sin(h)*len,nz=a.z+Math.cos(h)*len;
      if(blocked(z,nx,nz,.3))continue;a.x=nx;a.z=nz;a.heading=h;a.vx=Math.sin(h)*speed;a.vz=Math.cos(h)*speed;R.comp.walked+=len;R.comp.stuck=o?R.comp.stuck+dt*.5:0;return true;}
    R.comp.stuck+=dt;return false;
  }
  function coverGoal(z,a,shot){
    const door=(z.interactables||[]).filter(o=>o.type==='v51BuildingEntrance').sort((u,v)=>Math.hypot(u.x-a.x,u.z-a.z)-Math.hypot(v.x-a.x,v.z-a.z))[0];
    if(door&&Math.hypot(door.x-a.x,door.z-a.z)<30)return {x:door.x,z:door.z};
    const dx=a.x-shot.x,dz=a.z-shot.z,d=Math.hypot(dx,dz)||1;
    return {x:clamp(a.x+dx/d*12,-z.w/2+2,z.w/2-2),z:clamp(a.z+dz/d*12,-z.h/2+2,z.h/2-2)};
  }
  function modalOpen(){return !!document.querySelector('.modal.open');}
  // Movement runs every frame; presence, zone changes and consent run in tick().
  function move(dt){
    const c=R.comp,a=c.actor,z=soma()?.zone,cam=soma()?.camera,F=CONFIG.follow;if(!a||!z||!cam||z.id!==c.zone)return;
    if(paused()||modalOpen()){a.vx=a.vz=0;return;}
    const now=performance.now()/1000,id=a.bonds79Id,name=CHAR[id].name,shot=g('v42LastShot');
    if(shot&&shot.zone===z.id&&shot.at!==c.lastShot&&now-shot.at<F.shotWindow){c.lastShot=shot.at;c.quietSince=now;
      if(Math.hypot(shot.x-a.x,shot.z-a.z)<F.shotRadius){if(!c.cover)say(T.compCover(name),3);c.cover={...coverGoal(z,a,shot),until:now+F.cover};}}
    if(c.cover){
      if(now>c.cover.until){c.cover=null;say(T.compBack(name),3);}
      else{c.state='abri';step(z,a,c.cover.x,c.cover.z,5.5,dt);return;}
    }
    const d=Math.hypot(cam.x-a.x,cam.z-a.z);
    if(S()?.driving||rec().stay){c.state='attend';a.vx=a.vz=0;return;}
    if(d>F.far||c.stuck>F.stuck){c.state='rejoint';if(d>F.near+1)teleport(z,a);else c.stuck=0;return;}
    c.state='suit';
    if(d>F.near)step(z,a,cam.x,cam.z,clamp((d-F.near)*2.4,F.minSpeed,F.maxSpeed),dt);
    else{a.vx=a.vz=0;a.heading=Math.atan2(cam.x-a.x,cam.z-a.z);}
  }
  function companionTick(dt){
    const r=rec(),id=r.companion,c=R.comp,z=soma()?.zone;
    if(!id){if(c.actor)removeActor();c.state=null;R.bonus=null;return;}
    R.bonus=activeBonus();
    if(!z?.static||!z.v52District){if(c.actor)removeActor();c.state='dehors';return;}
    if(c.actor&&(c.zone!==z.id||!z.actors.includes(c.actor)||c.actor.bonds79Id!==id))removeActor();
    // Passive effects on existing owners: integrity (ceiling of v27Stats) and v42 cyberdeck energy.
    const b=R.bonus,st=S(),now=performance.now()/1000;
    if(b&&!paused()){
    if(b.heal&&st.health>0&&now-c.quietSince>CONFIG.follow.healQuiet){let max=100;try{max=g('v27Stats')?.().maxHealth||100;}catch{}
      if(st.health<max)st.health=Math.min(max,st.health+b.heal*dt);}
    if(b.energy){let deck=null;try{deck=root.__SOMA_V42__?.state?.()?.cyberdeck||null;}catch{}
      if(deck&&finite(deck.energy)){const max=deck.max||100;if(deck.energy<max)deck.energy=Math.min(max,deck.energy+b.energy*dt);}}}
    if(!c.actor){
      if(S()?.driving){c.state='attend';return;}
      if(!c.spawnAt){c.spawnAt=now+CONFIG.follow.spawnDelay;return;}
      if(now>=c.spawnAt&&spawn(z,id)){c.spawnAt=0;c.state='suit';}
      return;}
  }

  // ---- crochets sur les propriétaires natifs ----
  function hook(name,after){
    const base=root[name];if(typeof base!=='function'||base.bonds79)return typeof base==='function';
    R.depth[name]??=0;
    const wrapped=function(){
      if(R.depth[name])return base.apply(this,arguments);
      R.depth[name]++;try{return after.call(this,base.apply(this,arguments),arguments);}finally{R.depth[name]--;}
    };
    for(const k of Object.keys(base))wrapped[k]=base[k];wrapped.bonds79=true;root[name]=wrapped;return true;
  }
  function installNpc(){
    const base=g('npcDialogue');if(typeof base!=='function')return false;if(base.__bonds79)return true;
    if(R.npcInstalls>=3||!base.__people79)return false;
    const w=function(n,...rest){try{if(n?.bonds79Id){companionTalk(n.bonds79Id);return true;}}catch(e){err(e);return true;}return base.call(this,n,...rest);};
    for(const k of Object.keys(base))w[k]=base[k];w.__bonds79=true;
    root.__bonds79wrap=w;try{(0,eval)('npcDialogue=globalThis.__bonds79wrap');}finally{delete root.__bonds79wrap;}
    R.npcInstalls++;return g('npcDialogue')===w;
  }
  function install(){
    const I=R.installed;
    I.npc=installNpc();
    I.stats=hook('v27Stats',s=>R.bonus&&s&&typeof s==='object'?applyStats(s,R.bonus):s);
    // Pilotage: the native vehicle sheet of the driven vehicle, with a higher top speed (read by v45).
    I.vehicle=hook('vehicleSpec',(spec,args)=>{const k=R.bonus?.vehicle,v=args[0];
      if(!k||!spec||!v||v.id!==S()?.driving||!finite(spec.maxSpeed))return spec;
      let d=R.derived.get(spec);if(!d||d.k!==k){d={k,spec:Object.freeze({...spec,maxSpeed:spec.maxSpeed*(1+k)})};R.derived.set(spec,d);}
      return d.spec;});
    if(!I.people){try{People.setPresence(id=>{const raw=S()?.flags?.[FLAG];if(!raw||raw.v!==1)return null;return GONE.includes(raw.chars?.[id]?.gone)?'gone':raw.companion===id?'away':null;});
      People.addChoices((id)=>homeChoices(id));I.people=true;}catch(e){err(e);}}
    const Cx=root.__SOMA_CODEX79__,BI=root.__SOMA_BIBLE79__;
    if(Cx?.registerPage&&!I.codex)try{Cx.registerPage({id:'liens',label:T.codexLabel,small:T.codexSmall,render:codexPage});I.codex=true;}catch(e){err(e);}
    if(BI?.addCanonSection&&!I.canon)try{BI.addCanonSection(canonSection());I.canon=true;}catch(e){err(e);}
    if(!I.option)I.option=buildOption();
  }

  // ---- surveillance de people79 : menaces, limites, départs ----
  function watch(){
    const cur=People.record().chars,d=day();
    if(R.prev){const x=observe(rec(),R.prev,cur,d);
      if(x.changed){write(x.rec);
        for(const e of x.events){const n=CHAR[e.id].name;
          if(e.type==='warn')say(T.warn(n),6);
          else if(e.type==='gone'){say(T.gone[e.reason](n),8);if(R.comp.actor?.bonds79Id===e.id)removeActor();
            show(n,[T.gone[e.reason](n),SCENES[e.id].adieu,T.goneNote],[{label:T.close}],n,T.moodGone,null);}
          else if(e.type==='romance-closed')say((e.reason==='limit'?T.romClosedByLimit:T.romClosedByFear)(n),6);
          else if(e.type==='companion-left'){say(T.compLeft(n),5);removeActor();}}
        persist();}
    }
    R.prev=copy(People.record().chars);
  }

  // ---- option « Contenu adulte » (state.settings, propriétaire natif) ----
  function buildOption(){
    const grid=document.querySelector('#options .panel .grid')||document.querySelector('#options .panel');
    if(!grid)return false;if(document.getElementById('v79-bonds-adult'))return true;
    const form=document.createElement('fieldset');form.id='v79-bonds-adult';form.className='v79-bonds-adult';
    form.innerHTML=`<legend>${esc(T.optLegend)}</legend><label><input type="checkbox" data-v79-opt="adultContent"> ${esc(T.optLabel)}</label><p>${esc(T.optNote)}</p>`;
    grid.appendChild(form);R.optForm=form;
    form.querySelector('input').onchange=e=>setAdult(e.target.checked);
    syncOption();return true;
  }
  function syncOption(){const box=R.optForm?.querySelector('input');if(box){const on=settings()?.adultContent===true;if(box.checked!==on)box.checked=on;}}

  // ---- Codex ----
  function codexPage(){
    const r=rec(),d=day(),ad=adult(),pc=People.record().chars;
    const row=ch=>{const b=charOf(r,ch.id),p=pc[ch.id]||NOBODY,f=friendNext(b,p,d),x=romanceNext(b,p,d,ad);
      const next=b.gone?'':b.f>=CONFIG.scenes?T.need.done:f.ok?`« ${SCENES[ch.id].f[f.index].t} »`:f.reason;
      const rom=romanceVisible(b,ad)&&(b.rom||x.step)?`<br><small>${esc(T.codexRomance)} : ${esc(b.rom?T.romStatus[b.rom]:x.ok?T.romAvailable:x.reason||'—')}${b.rom==='open'?` (${b.r}/4)`:''}</small>`:'';
      const gone=b.gone?`<br><small class="gone"><b>${esc(T.codexGone(b.goneDay,T.goneReason[b.gone]))}</b> ${esc(SCENES[ch.id].adieu)}</small>`:'';
      const lien=bondArt(ch,b);
      return `<li${b.gone?' class="gone"':''}><img alt="" src="${ART}${esc(ch.portrait)}.webp" onerror="this.remove()">${lien?`<img class="lien" alt="" src="${ART}${esc(lien)}.webp" onerror="this.remove()">`:''}<div><b>${esc(ch.id)} · ${esc(ch.name)}</b> — ${esc(T.tiers[tier(b)])} · ${esc(T.codexScenes(b.f))}${b.threats&&!b.gone?' · '+esc(T.codexThreats(b.threats)):''}
${b.gone?'':`<br><small>${esc(T.codexNext)} : ${esc(next)}</small>`}${rom}${gone}</div></li>`;};
    const id=r.companion,bonus=id&&bonusFor(id,loyal(charOf(r,id)));
    const roles=People.COMPANION_IDS.map(c=>{const b=bonusFor(c,false);return `<li><b>${esc(CHAR[c].name)}</b> (${esc(b.role)}) : ${esc(b.text)}</li>`;}).join('');
    return `<h3>${esc(T.codexTitle)}</h3><p>${esc(T.codexLead)}</p>${ad?`<p>${esc(T.codexRomanceLead)}</p>`:''}
<h4>${esc(T.codexCompanionTitle)}</h4><p>${id?esc(T.codexCompanion(CHAR[id].name,T.compStates[R.comp.state]||T.compStates.suit))+' '+esc(T.compBonus(bonus.role,bonus.text,bonus.loyal)):esc(T.codexNoCompanion)}</p>
<p>${esc(T.compRule)}</p><p>${esc(T.codexBonusTable)} :</p><ul>${roles}</ul>
<ul class="bd-list">${CHARS.map(row).join('')}</ul><p class="note">${esc(T.goneNote)}</p>`;
  }

  function tick(dt){
    const s=S();if(!s)return;
    if(R.stateRef!==s){if(R.stateRef){removeActor();R.comp.spawnAt=0;R.comp.cover=null;}R.stateRef=s;R.prev=null;}
    install();watch();companionTick(dt);syncOption();
    if(document.getElementById('dialogueTitle')?.offsetParent===null)document.getElementById('v79-bonds-card')?.remove();
  }
  const CSS=`#v79-bonds-card{display:flex;gap:12px;align-items:center;margin:6px 0 10px;padding:8px;border-left:3px solid #ff5fa2;background:#160a12cc}
#v79-bonds-card img{width:84px;height:84px;object-fit:cover;border:1px solid #ff5fa2}#v79-bonds-card img.lien{width:126px}#v79-bonds-card .rel{color:#ffb3d1}
#options .v79-bonds-adult{grid-column:1/-1;border:1px solid #6a2f4f;padding:10px 14px;margin:10px 0 0}
#options .v79-bonds-adult legend{color:#ff5fa2;letter-spacing:.08em}
#options .v79-bonds-adult label{display:inline-flex;gap:8px;align-items:center}
#options .v79-bonds-adult p{margin:6px 0 0;color:#a9bfc3;font-size:12px}
#v79-codex .bd-list{list-style:none;padding-left:0}#v79-codex .bd-list li{display:flex;gap:10px;align-items:flex-start;margin-bottom:8px}
#v79-codex .bd-list img{width:56px;height:56px;object-fit:cover;flex:none}#v79-codex .bd-list img.lien{width:84px}#v79-codex .bd-list li.gone img{filter:grayscale(1);opacity:.55}
#v79-codex .bd-list .gone{color:#e7ba74}`;
  function setup(){
    if(!soma()?.state||!document.body){setTimeout(setup,150);return;}
    const style=document.createElement('style');style.id='soma-v79-bonds-style';style.textContent=CSS;document.head.appendChild(style);
    let last=performance.now(),lastFrame=performance.now();
    setInterval(()=>{const now=performance.now(),dt=Math.min(.5,(now-last)/1000);last=now;try{tick(dt);}catch(e){err(e);}},100);
    const frame=()=>{const now=performance.now(),dt=Math.min(.1,(now-lastFrame)/1000);lastFrame=now;try{move(dt);}catch(e){err(e);}root.requestAnimationFrame(frame);};
    root.requestAnimationFrame(frame);
  }
  const API={version:VERSION,FLAG,CONFIG,T,ROMANCE_STEPS,SCENES,BOND_ART_TIERS,bondArt,
    fresh,normalize,tier,loyal,friendNext,playFriend,romanceVisible,romanceNext,answerRomance,advanceRomance,withdraw,nightParagraphs,
    canFollow,setCompanion,dismiss,bonusFor,applyStats,isThreat,observe,sceneStats,wordCount,canonSection,
    record:()=>rec(),adult,setAdult,friendScene,romanceScene,endRomance,recall,dismissCompanion:()=>dismissNow(false),setStay,talk:companionTalk,choices:id=>homeChoices(id).map(c=>c.label),
    companion:()=>{const r=rec(),c=R.comp,a=c.actor;return {id:r.companion,stay:r.stay,state:c.state,walked:c.walked,teleports:c.teleports,cover:!!c.cover,
      actor:a?{id:a.id,name:a.name,x:a.x,z:a.z,zone:c.zone}:null,bonus:R.bonus?{...R.bonus,stats:{...R.bonus.stats}}:null};},
    snapshot:()=>({owner:'soma-v79-bonds',version:VERSION,newPersistenceDomain:false,recordOwner:`state.flags["${FLAG}"]`,settingsOwner:'state.settings.adultContent',
      adult:adult(),companionsUntouched:People.HISTORICAL_COMPANIONS.every(k=>!!g('V26_DATA')?.companions?.[k])&&Object.keys(g('V26_DATA')?.companions||{}).length===3,
      installed:{...R.installed},record:rec(),errors:R.errors.slice()})};
  if(NODE){module.exports=API;return;}
  root.__SOMA_BONDS79__=API;
  setup();
})(typeof window!=='undefined'?window:globalThis);
