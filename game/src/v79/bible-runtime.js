/* SOMA v79 bible: canon and operator guide in the Codex, accessibility options,
 * a readable detection line in the existing tactical HUD and mission sheets.
 * Settings stay in the native state.settings owner (saved by the native save()). */
(function(root){
  'use strict';
  function esc(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

  // ---- Canon (docs/BIBLE_JEU.md §1–3). status: 'jeu' = present in game texts/systems; 'proposition' = brief, not ported.
  const CANON=Object.freeze({
    promise:'SOMA//MASSILIA est un FPS/RPG tactique à approches multiples dans une Marseille cyberpunk. Le corps, la conscience et les systèmes de contrôle y deviennent des enjeux politiques et personnels.',
    pillars:Object.freeze([
      ['Une ville méditerranéenne reconnaissable','architecture, relief et circulation participent au jeu.'],
      ['Plusieurs approches d’un problème','combat, furtivité, piratage et usage des augmentations.'],
      ['Un transhumanisme à conséquences','le corps et les ressources neurales ne sont pas des bonus sans coût.'],
      ['Des adversaires informés par leurs perceptions','vue, bruit, mémoire et communication locale.'],
      ['Des missions fondées sur des actes réels','atteindre, obtenir, livrer ou interrompre doit être vérifiable.'],
      ['Une continuité explicite','fiction, géographie source et formes interprétées restent distinguées.']
    ].map(([title,text])=>Object.freeze({title,text}))),
    setting:Object.freeze([
      {title:'Néo-Massilia, 2197',status:'jeu',
       text:'Une société de corps licenciés et de consciences administrées. Les registres, chartes et affiches lisibles dans la ville sont datés de 2197. SÔMA Concessions loue les corps sous bail ; chaque membre loué reste un actif récupérable.'},
      {title:'Vénus',status:'proposition',
       text:'En jeu, Vénus n’apparaît que par traces : la charte du Noyau VÉNUS, en Couronne Phocéenne (« Un paiement ne remplace pas un consentement »), et une rumeur selon laquelle Vénus classerait les refus comme des anomalies comportementales. Sa nature et son rôle restent une proposition du brief, non tranchée en jeu.'},
      {title:'Cellule NULL',status:'jeu',
       text:'Le refuge de celles et ceux qui ont effacé leur bail. Naïma Khel coordonne l’accueil ; Mireille Cassar, la coordination tactique. La Cellule accueille les corps révoqués, remet les châssis en état et archive les mémoires — et reçoit plus de consciences que ses cliniques ne peuvent stabiliser.'},
      {title:'Station Zéro',status:'jeu',
       text:'Le refuge ferroviaire de la Cellule NULL, autour des quais réquisitionnés de Saint-Charles. Son centre des opérations reçoit les preuves physiques des opérations et décide de leur usage.'}
    ].map(Object.freeze)),
    paths:Object.freeze([
      {name:'Exécuteur',intent:'Résoudre par la force.',status:'jeu',
       inGame:'Arbre de talents « Armes », attribut Balistique, approche « Brèche » des contre-mesures.'},
      {name:'Fantôme',intent:'Passer sans être vu.',status:'jeu',
       inGame:'Accroupissement, bruit des pas et des tirs, ligne de vue et dernière position connue ; approche « Fantôme » des contre-mesures.'},
      {name:'Interface',intent:'Prendre la main sur les systèmes.',status:'jeu',
       inGame:'Cyberdeck et programmes de piratage, attribut Spectre, interfaces neurales des plongées.'},
      {name:'Soma',intent:'Faire du corps une arme — et en payer le prix.',status:'jeu',
       inGame:'Attribut et arbre Soma, chargement somatique, Cortex tactique (Écho de trame, Rempart cortical, Ancrage réflexe) sur la charge neurale.'},
      {name:'Cybermancie',intent:'Voie proposée par le brief.',status:'proposition',
       inGame:'Aucun système dédié en jeu à ce jour. Son contenu reste à définir.'}
    ].map(Object.freeze)),
    worlds:Object.freeze([
      {title:'Marseille réelle',status:'jeu',
       text:'Depuis la v0.79, l’opérateur se déplace physiquement dans Marseille : rues, relief et bâtiments viennent de données ouvertes. Façades, toitures et dimensions inconnues restent des interprétations, signalées comme telles.'},
      {title:'Cyberespace — Néo-Massilia simulée',status:'jeu',
       text:'Depuis le menu Pause, « Plonger dans le cyberespace » ouvre la ville conceptuelle : ses districts, ses histoires et ses contrats historiques. Un voile de balayage et la mention CYBERESPACE signalent la simulation ; « Revenir à Marseille réelle » rétablit la connexion physique.'},
      {title:'Ce qui relie les deux',status:'proposition',
       text:'Qui simule Néo-Massilia, et pourquoi ses conflits pèsent sur la Marseille physique, n’est pas encore écrit. Le jeu ne présente pas la simulation comme un relevé de la ville réelle.'}
    ].map(Object.freeze)),
    themes:'Les thèmes adultes — marchandisation du corps, pouvoir, désir, dépendance, identité — apparaissent dans les choix, les lieux, les dialogues et leurs conséquences, pas comme décor. (Direction éditoriale proposée.)'
  });

  // ---- Operator guide (§4): the loop, with the commands that exist in game.
  const GUIDE=Object.freeze([
    ['Choisir un contrat','Menu Pause › Missions & activités : campagne, contrats, incidents et opérations. Lisez la fiche de mission avant d’accepter.'],
    ['Préparer','Arsenal, inventaire physique, chargement somatique et cyberdeck. Consommables sur F1–F4 ; Cortex tactique sur Maj+F1 (panneau) et Maj+F2–F4 (Écho, Rempart, Ancrage).'],
    ['Rejoindre physiquement le lieu','« Tracer » charge un itinéraire ; M ouvre la carte. Le GPS guide, il ne valide rien.'],
    ['Observer','Accroupi, vos pas portent moins loin. Écho de trame lit les unités visibles. La ligne « Détection » du Cortex tactique résume ce que vous pouvez savoir de l’alerte.'],
    ['Choisir une approche','Combat, furtivité, piratage ou augmentations, selon ce que la mission prend en charge. Une radio ennemie déclenche une recherche, pas une vue à travers les murs.'],
    ['Accomplir la preuve','Une étape se valide par un acte sur place : extraction tenue, entrée en véhicule par une couture routière, neutralisation, décision. Un marqueur ne suffit pas.'],
    ['Revenir et livrer','Rapportez les preuves au centre des opérations de Station Zéro. Le paiement n’est versé qu’une fois ; la réputation du district et vos talents en gardent la trace.']
  ].map(([title,text])=>Object.freeze({title,text})));

  // Canon sections added by other v79 runtimes (e.g. the Passage Hikari, docs/BIBLE_JEU.md §11).
  const EXTRA=[];
  function addCanonSection(sec){
    if(!sec||typeof sec.id!=='string'||typeof sec.title!=='string'||!Array.isArray(sec.entries)||
      !sec.entries.every(e=>e&&typeof e.title==='string'&&typeof e.text==='string'&&(e.status==='jeu'||e.status==='proposition')))
      throw new TypeError('Section de canon invalide.');
    const row=Object.freeze({id:sec.id,title:sec.title,lead:String(sec.lead||''),source:String(sec.source||''),
      entries:Object.freeze(sec.entries.map(e=>Object.freeze({title:e.title,status:e.status,text:e.text})))});
    const i=EXTRA.findIndex(x=>x.id===row.id);if(i>=0)EXTRA[i]=row;else EXTRA.push(row);return row.id;
  }
  const TAG={jeu:'<span class="v79-tag jeu">En jeu</span>',proposition:'<span class="v79-tag prop">Proposition</span>'};
  function canonHTML(){
    const c=CANON;
    return `<h3>Canon de Néo-Massilia</h3>
<p class="v79-lead">${esc(c.promise)}</p>
<p class="v79-legend">${TAG.jeu} présent dans les textes ou systèmes du jeu · ${TAG.proposition} piste du brief, pas encore portée en jeu.</p>
<h4>Piliers</h4><ul>${c.pillars.map(p=>`<li><b>${esc(p.title)}</b> — ${esc(p.text)}</li>`).join('')}</ul>
<h4>Cadre</h4>${c.setting.map(s=>`<p><b>${esc(s.title)}</b> ${TAG[s.status]}<br>${esc(s.text)}</p>`).join('')}
<h4>Deux Marseille</h4>${c.worlds.map(s=>`<p><b>${esc(s.title)}</b> ${TAG[s.status]}<br>${esc(s.text)}</p>`).join('')}
<h4>Voies de l’opérateur</h4><p class="v79-legend">Les cinq voies du brief sont des façons de jouer, pas des classes verrouillées. Correspondances vérifiées dans les systèmes actuels :</p>
<ul>${c.paths.map(p=>`<li><b>${esc(p.name)}</b> ${TAG[p.status]} — ${esc(p.intent)}<br><small>${esc(p.inGame)}</small></li>`).join('')}</ul>
${EXTRA.map(x=>`<h4>${esc(x.title)}</h4>${x.lead?`<p>${esc(x.lead)}</p>`:''}${x.entries.map(e=>`<p><b>${esc(e.title)}</b> ${TAG[e.status]}<br>${esc(e.text)}</p>`).join('')}${x.source?`<p class="note">${esc(x.source)}</p>`:''}`).join('')}
<h4>Thèmes</h4><p>${esc(c.themes)}</p>
<p class="note">Source : docs/BIBLE_JEU.md §1–3. Cette page ne valide aucune fonction de jeu au-delà de ce qui est indiqué « En jeu ».</p>`;
  }
  function guideHTML(){
    return `<h3>Guide de l’opérateur</h3>
<p class="v79-lead">Une opération suit toujours la même boucle. Chaque étape a un coût et une trace.</p>
<ol class="v79-loop">${GUIDE.map(g=>`<li><b>${esc(g.title)}</b><br>${esc(g.text)}</li>`).join('')}</ol>
<p class="note">Source : docs/BIBLE_JEU.md §4. Les commandes citées sont celles du jeu actuel.</p>`;
  }

  // ---- Accessibility (§8) — keys live in state.settings (native owner, native save()).
  // reduceMotion and highContrast already exist; uiTextScale (3 sizes) and attackCues are added there.
  const TEXT_SCALES=Object.freeze([1,1.15,1.3]);
  const OPTION_KEYS=Object.freeze(['uiTextScale','highContrast','reduceMotion','attackCues']);
  function normalizeOptions(settings){
    const s=settings&&typeof settings==='object'?settings:{};
    const scale=Number(s.uiTextScale);
    return {uiTextScale:TEXT_SCALES.includes(scale)?scale:1,highContrast:!!s.highContrast,
      reduceMotion:!!s.reduceMotion,attackCues:s.attackCues!==false};
  }
  function coerceOption(key,value){
    if(!OPTION_KEYS.includes(key))throw new RangeError('Option inconnue : '+key);
    if(key==='uiTextScale'){const n=Number(value);if(!TEXT_SCALES.includes(n))throw new RangeError('Taille de texte invalide.');return n;}
    if(typeof value!=='boolean')throw new TypeError('Valeur booléenne attendue pour '+key+'.');
    return value;
  }

  // ---- Detection line (§8): only what the character can infer. Being engaged is felt;
  // "search" is only reported after the player was engaged recently (he knows he broke contact).
  const DETECTION=Object.freeze({
    engaged:{label:'REPÉRÉ · contact établi',mark:'●'},
    broken:{label:'CONTACT ROMPU · recherche probable',mark:'◐'},
    suspect:{label:'SUSPECT · attention éveillée',mark:'◔'},
    quiet:{label:'DISCRET · aucun signe d’alerte',mark:'○'}
  });
  const BROKEN_MEMORY_SECONDS=30;
  function detectionState(hud,now,lastEngagedAt){
    const h=hud||{},combat=Number(h.combatObservers)||0,search=Number(h.searchingObservers)||0,sus=Number(h.suspicion)||0;
    if(combat>0)return 'engaged';
    if(search>0&&Number.isFinite(lastEngagedAt)&&now-lastEngagedAt<=BROKEN_MEMORY_SECONDS)return 'broken';
    if(sus>.1)return 'suspect';
    return 'quiet';
  }

  // ---- Mission sheet (§7).
  const FIELDS=Object.freeze(['situation','lieu','objectifs','preuve','approches','reactions','etatApresRetour','recompense','reprise']);
  const LABELS=Object.freeze({situation:'Situation',lieu:'Lieu',objectifs:'Objectifs',preuve:'Preuve de réussite',
    approches:'Approches',reactions:'Réactions ennemies',etatApresRetour:'État après retour',recompense:'Récompense',reprise:'Reprise'});
  const MAX_TEXT=900;
  function text(value){return typeof value==='string'?value.trim():'';}
  function missionSheet(spec){
    const errors=[];
    if(!spec||typeof spec!=='object'||Array.isArray(spec))return {ok:false,errors:['Fiche : objet attendu.'],sheet:null,html:''};
    const out={};
    for(const key of ['title','source'])if(spec[key]!=null){const v=text(spec[key]);if(v)out[key]=v.slice(0,160);}
    for(const key of FIELDS){
      if(key==='objectifs'||key==='approches')continue;
      const v=text(spec[key]);
      if(!v)errors.push(`${LABELS[key]} (${key}) : texte requis.`);
      else if(v.length>MAX_TEXT)errors.push(`${LABELS[key]} (${key}) : ${MAX_TEXT} caractères au plus.`);
      else out[key]=v;
    }
    const goals=Array.isArray(spec.objectifs)?spec.objectifs.map(text):null;
    if(!goals||!goals.length||goals.length>8||goals.some(g=>!g||g.length>MAX_TEXT))errors.push('Objectifs (objectifs) : 1 à 8 textes non vides.');
    else out.objectifs=goals;
    const ways=Array.isArray(spec.approches)?spec.approches:null;
    if(!ways||!ways.length||ways.length>3)errors.push('Approches (approches) : 1 à 3 entrées.');
    else{
      const rows=[];
      ways.forEach((w,i)=>{
        const label=text(w?.label);
        if(!label||typeof w.supported!=='boolean')errors.push(`Approche ${i+1} : label et supported (booléen) requis.`);
        else rows.push(Object.freeze({label,supported:w.supported,detail:text(w.detail).slice(0,MAX_TEXT)}));
      });
      if(rows.length===ways.length&&!rows.some(r=>r.supported))errors.push('Approches : au moins une approche réellement prise en charge.');
      out.approches=Object.freeze(rows);
    }
    if(errors.length)return {ok:false,errors,sheet:null,html:''};
    const sheet=Object.freeze({...out,objectifs:Object.freeze(out.objectifs)});
    return {ok:true,errors:[],sheet,html:sheetHTML(sheet)};
  }
  function sheetHTML(sheet){
    const row=(key,body)=>`<dt>${LABELS[key]}</dt><dd>${body}</dd>`;
    return `<dl class="v79-sheet-list">${row('situation',esc(sheet.situation))}${row('lieu',esc(sheet.lieu))}`+
      row('objectifs','<ol>'+sheet.objectifs.map(g=>`<li>${esc(g)}</li>`).join('')+'</ol>')+row('preuve',esc(sheet.preuve))+
      row('approches','<ul>'+sheet.approches.map(a=>`<li><b>${esc(a.label)}</b> · ${a.supported?'prise en charge':'non prise en charge'}${a.detail?` — ${esc(a.detail)}`:''}</li>`).join('')+'</ul>')+
      `${row('reactions',esc(sheet.reactions))}${row('etatApresRetour',esc(sheet.etatApresRetour))}${row('recompense',esc(sheet.recompense))}${row('reprise',esc(sheet.reprise))}</dl>`;
  }
  // V45 operation (Acte III, or Acte IV when op.act===4) -> sheet spec, from its own data only.
  // step.approaches (e.g. ['combat','stealth','hack']) marks steps where an approach really replaces neutralisation.
  const PROOF={channel:s=>`tenir l’extraction sur place (${String(Number(s.duration)||0).replace('.',',')} s)`,
    drive:()=>'entrer dans le secteur en véhicule par une couture routière',
    combat:s=>`neutraliser ${Number(s.count)||0} unités sur place`,
    choice:()=>'trancher la décision au centre des opérations'};
  function operationSpec(op,names){
    const n=names||{},zone=id=>n.zones?.[id]||id,steps=Array.isArray(op?.steps)?op.steps:[];
    const fights=steps.filter(s=>s.kind==='combat'),choice=steps.find(s=>s.kind==='choice');
    const places=[...new Set(steps.map(s=>zone(s.zone)))];
    const alt=kind=>steps.filter(s=>Array.isArray(s.approaches)&&s.approaches.includes(kind)).map(s=>`« ${s.label} »`);
    const stealth=alt('stealth'),hack=alt('hack');
    return {title:op?.title,source:(op?.act===4?'Acte IV':'Acte III')+' · opération '+op?.id,
      situation:(Array.isArray(op?.intro)?op.intro:[]).join(' '),
      lieu:`${places.includes(n.district)?'':(n.district||op?.district)+' · '}${places.join(' → ')} (Néo-Massilia simulée, cyberespace)`,
      objectifs:steps.map(s=>s.label),
      preuve:steps.map(s=>(PROOF[s.kind]||(()=> 'acte physique requis'))(s)).join(' ; ')+' ; puis remise des preuves au centre des opérations de Station Zéro.',
      approches:[
        fights.length?{label:'Affrontement',supported:true,detail:'la neutralisation fait partie des étapes'}:{label:'Action directe',supported:true,detail:'chaque étape est un acte sur place'},
        stealth.length?{label:'Furtivité',supported:true,detail:'remplace la neutralisation à l’étape '+stealth.join(', ')}:
          {label:'Furtivité',supported:false,detail:fights.length?'elle prépare le terrain ; la neutralisation reste requise':'aucune variante discrète distincte'},
        hack.length?{label:'Piratage',supported:true,detail:'remplace la neutralisation à l’étape '+hack.join(', ')+' (charge du cyberdeck)'}:
          {label:'Piratage',supported:false,detail:'les programmes du cyberdeck appuient l’action ; ils ne remplacent pas une étape'}],
      reactions:fights.length?fights.map(s=>`escorte de ${s.count} unités (${zone(s.zone)})`).join(' ; ')+' ; perception par la vue, le bruit et la radio locale.':'Aucune opposition armée prévue par l’opération.',
      etatApresRetour:'Opération close après la remise'+(choice?.choices?.length?' ; une décision parmi : '+choice.choices.map(c=>Array.isArray(c)?c[1]:c?.label||c?.id).filter(Boolean).join(' · ')+'.':'.'),
      recompense:`${op?.reward} CR et ${op?.cred} street-cred, versés une seule fois à la remise.`,
      reprise:'L’étape atteinte et le paiement unique sont suivis par la continuité de la ville (v45) ; une partie rechargée reprend à l’étape atteinte.'};
  }

  /* ---------------- Cyberespace et mégastructures (bible partagée : CYBERSPACE_DEEP_SPEC, MEGASTRUCTURE_LEVEL_DESIGN) ----------------
   * Catalogues illustrés du Codex ; ils ne créent ni programme jouable ni niveau. */
  const ART='art/illustrations/';
  const PROGRAMS=Object.freeze([["Observation","charge",[["Écho","programme-echo"],["Prisme","programme-prisme"],["Cartographe","programme-cartographe"],["Témoin","programme-temoin"]]],["Accès","bande passante",[["Sésame","programme-sesame"],["Accord","programme-accord"],["Passerelle","programme-passerelle"],["Dérivation","programme-derivation"]]],["Défense","énergie",[["Bastion","programme-bastion"],["Voile","programme-voile"],["Quarantaine","programme-quarantaine"],["Ancre","programme-ancre"]]],["Contrôle","trace",[["Marionnette","programme-marionnette"],["Silence","programme-silence"],["Relais","programme-relais"],["Interruption","programme-interruption"]]],["Mémoire","stabilité",[["Rémanence","programme-remanence"],["Suture","programme-suture"],["Extrait","programme-extrait"],["Séparation","programme-separation"]]]].map(([family,resource,list])=>Object.freeze({family,resource,list:Object.freeze(list.map(([name,art])=>Object.freeze({name,art})))})));
  const COUNTER_AI=Object.freeze([["Sentinelle","contre-ia-sentinelle"],["Archiviste","contre-ia-archiviste"],["Gardien de licence","contre-ia-gardien-de-licence"],["Leurre","contre-ia-leurre"],["Restaurateur","contre-ia-restaurateur"],["Chasseur de session","contre-ia-chasseur-de-session"],["Arbitre de quarantaine","contre-ia-arbitre-de-quarantaine"],["Essaim de relais","contre-ia-essaim-de-relais"]].map(([name,art])=>Object.freeze({name,art})));
  const MEGASTRUCTURES=Object.freeze([["M01","Tour des Concessions","Couronne","contester une licence","megastructure-tour-des-concessions"],["M02","Palais des Visages","Corniche","vérifier les droits d'image","megastructure-palais-des-visages"],["M03","Bastion Euromed","Couronne","obtenir un recours pour un agent","megastructure-bastion-euromed"],["M04","Cathédrale du Signal","Notre-Dame","identifier une anomalie","megastructure-cathedrale-du-signal"],["M05","Forge-Monde","Aubagne","résoudre un conflit industriel","megastructure-forge-monde"],["M06","Habitat des Terrasses","Corniche","rétablir l'accès solaire","megastructure-habitat-des-terrasses"],["M07","Crypte des Années","If","préserver une mémoire","megastructure-crypte-des-annees"],["M08","Arc logistique","Joliette","rouvrir une ligne","megastructure-arc-logistique"],["M09","Station Nérée","Calanques","secourir une équipe","megastructure-station-neree"],["M10","Chantier Léviathan","La Ciotat","réparer un ferry","megastructure-chantier-leviathan"],["M11","Docks suspendus","Vieux-Port","retrouver un manifeste","megastructure-docks-suspendus"],["M12","Citadelle du Vent","Garlaban","rétablir l'énergie","megastructure-citadelle-du-vent"],["M13","Théâtre des Sens","Velours","protéger un témoignage","megastructure-theatre-des-sens"],["M14","Marché des Corps","Vieux-Port","vérifier une licence","megastructure-marche-des-corps"],["M15","Réservoir des Voix","Calanques","comparer deux mémoires","megastructure-reservoir-des-voix"],["M16","Station Zéro étendue","Base","préparer une opération","megastructure-station-zero-etendue"]].map(([code,name,district,goal,art])=>Object.freeze({code,name,district,goal,art})));
  const pic=(art,alt)=>`<img alt="${esc(alt)}" src="${ART}${esc(art)}.webp" onerror="this.remove()">`;
  function cyberspaceHTML(){
    return `<h3>Cyberespace : programmes et contre-IA</h3><p><b>Proposition.</b> Vingt programmes fictifs en cinq familles et huit contre-IA de la bible. En jeu, le netrun reste celui du cyberdeck et de ses programmes natifs : ces fiches ne donnent aucun programme jouable.</p>
${PROGRAMS.map(f=>`<h4>${esc(f.family)} · ressource : ${esc(f.resource)}</h4><ul class="v79-cards">${f.list.map(p=>`<li>${pic(p.art,p.name)}<b>${esc(p.name)}</b></li>`).join('')}</ul>`).join('')}
<h4>Contre-IA</h4><ul class="v79-cards">${COUNTER_AI.map(c=>`<li>${pic(c.art,c.name)}<b>${esc(c.name)}</b></li>`).join('')}</ul>
<p class="note">États des contre-IA : veille, vérification, confinement, poursuite symbolique, restauration. La possession ne s’applique pas à toute conscience humaine.</p>`;
  }
  function megastructuresHTML(){
    return `<h3>Mégastructures</h3><p><b>Proposition.</b> Seize mégastructures de la bible, chacune en douze secteurs, du hall public à la toiture, avec une sortie de secours toujours disponible. Elles appartiennent à la ville simulée et ne sont pas encore construites en jeu.</p>
<ul class="v79-megas">${MEGASTRUCTURES.map(m=>`<li>${pic(m.art,m.name)}<div><b>${m.code} · ${esc(m.name)}</b> <small>${esc(m.district)}</small><br><small>Objectif : ${esc(m.goal)}</small></div></li>`).join('')}</ul>`;
  }

  const API_PURE={canon:CANON,guide:GUIDE,canonHTML,addCanonSection,guideHTML,TEXT_SCALES,OPTION_KEYS,normalizeOptions,coerceOption,
    DETECTION,detectionState,FIELDS,LABELS,missionSheet,sheetHTML,operationSpec,PROGRAMS,COUNTER_AI,MEGASTRUCTURES,cyberspaceHTML,megastructuresHTML};
  if(typeof module!=='undefined'&&module.exports){module.exports=API_PURE;return;}

  // ---------------- Browser runtime ----------------
  const CSS=`#v79-codex .v79-cards{list-style:none;padding-left:0;display:flex;flex-wrap:wrap;gap:10px}#v79-codex .v79-cards li{width:120px;text-align:center;font-size:12px}#v79-codex .v79-cards img{width:120px;height:120px;object-fit:cover;display:block;border-radius:6px;margin-bottom:4px}#v79-codex .v79-megas{list-style:none;padding-left:0}#v79-codex .v79-megas li{display:flex;gap:10px;margin:8px 0}#v79-codex .v79-megas img{width:180px;height:120px;object-fit:cover;border-radius:6px}

#v79-codex .v79-tag{display:inline-block;padding:0 7px;margin-left:6px;border-radius:9px;font:600 11px/18px system-ui,sans-serif;vertical-align:1px}
#v79-codex .v79-tag.jeu{border:1px solid #59d9d2;color:#59d9d2}
#v79-codex .v79-tag.prop{border:1px dashed #e7ba74;color:#e7ba74}
#v79-codex .v79-lead{font-size:17px;color:#eef5f3}
#v79-codex .v79-legend{color:#a9bfc3;font-size:13px}
#v79-codex .v79-loop li{margin:10px 0}
#v79-codex .v79-loop li b{color:#e7ba74}
#options .v79-a11y{grid-column:1/-1;border:1px solid #2f5a60;padding:10px 14px;margin:10px 0 0}
#options .v79-a11y legend{color:#59d9d2;letter-spacing:.08em}
#options .v79-a11y label{display:inline-flex;gap:8px;align-items:center;margin:4px 18px 4px 0}
#options .v79-a11y p{margin:6px 0 0;color:#a9bfc3;font-size:12px}
.v79-sheet{margin-top:8px;border-top:1px solid #2a4850;padding-top:6px}
.v79-sheet summary{cursor:pointer;color:#e7ba74;font:600 12px/1.6 ui-monospace,monospace;letter-spacing:.06em}
.v79-sheet-list{margin:6px 0 0;font-size:12px;line-height:1.45}
.v79-sheet-list dt{color:#59d9d2;font-weight:600;margin-top:6px}
.v79-sheet-list dd{margin:0 0 0 2px}
.v79-sheet-list ol,.v79-sheet-list ul{margin:2px 0;padding-left:18px}
#v70-hud [data-v79-detection]{margin:4px 0 0;padding:2px 0 2px 7px;border-left:3px solid #59d9d2;font-weight:700;letter-spacing:.04em}
#v70-hud [data-v79-detection][data-state="suspect"]{border-left-color:#e7ba74;color:#f3d29c}
#v70-hud [data-v79-detection][data-state="broken"]{border-left-color:#ff9b60;color:#ffc29c}
#v70-hud [data-v79-detection][data-state="engaged"]{border-left-color:#ff5f7a;color:#ffb3c0}
#v79-attack-edge{position:fixed;inset:0;z-index:67;pointer-events:none;border:6px solid #ffb347;box-shadow:inset 0 0 0 2px #000,inset 0 0 38px #ff5f7a88}
#v79-attack-edge[hidden]{display:none}
#v79-attack-edge span{position:absolute;top:10px;left:50%;transform:translateX(-50%);padding:3px 12px;background:#000;color:#ffd08a;border:2px solid #ffb347;font:700 13px/1.4 system-ui,sans-serif;letter-spacing:.12em}
body.v79-attack-cues:not(.reduce-flashes) #v79-attack-edge{animation:v79-attack-pulse 1s ease-in-out infinite alternate}
@keyframes v79-attack-pulse{from{border-color:#ffb347}to{border-color:#ff5f7a}}
body.v79-attack-cues #v72-netrunner-hud{border:2px solid #ffb347;background-image:repeating-linear-gradient(135deg,#ffb34722 0 8px,transparent 8px 16px)}
body.v79-attack-cues #v72-netrunner-hud strong::before{content:'⚠ ';color:#ffd08a}
body.v79-text-scaled .modal .panel,body.v79-text-scaled #v79-codex nav,body.v79-text-scaled #v79-codex article,
body.v79-text-scaled #notice,body.v79-text-scaled #v70-hud,body.v79-text-scaled #v72-netrunner-hud,
body.v79-text-scaled #trackedObjective,body.v79-text-scaled #v42-posture-hud{zoom:var(--v79-text-scale,1)}
body.v79-reduce-motion #v79-cyber-veil{display:none!important}
body.v79-reduce-motion [id^="v79-"],body.v79-reduce-motion [id^="v79-"] *,body.v79-reduce-motion [class*="v79-"]{animation:none!important;transition:none!important}
body.v79-high-contrast .modal .panel,body.v79-high-contrast #v79-codex{background:#000!important;color:#fff!important}
body.v79-high-contrast .modal .panel small,body.v79-high-contrast #v79-codex small,body.v79-high-contrast #v79-codex .note,
body.v79-high-contrast #v79-codex .v79-legend,body.v79-high-contrast .v79-a11y p{color:#e3eeee!important}
body.v79-high-contrast #v70-hud,body.v79-high-contrast #v72-netrunner-hud,body.v79-high-contrast #notice,
body.v79-high-contrast #v42-posture-hud,body.v79-high-contrast #v79-cyber-badge{background:#000!important;color:#fff!important;border-color:#fff!important}`;

  const soma=()=>root.__SOMA__;
  function settings(){return soma()?.state?.settings||null;}
  function options(){return normalizeOptions(settings());}
  function setOption(key,value){
    const v=coerceOption(key,value),s=settings();
    if(!s)throw new Error('Aucune partie chargée : réglages indisponibles.');
    s[key]=v;
    // Native owner: applySettings() re-syncs every control (ours via the wrapper), save() persists state.
    if(typeof root.applySettings==='function')root.applySettings();else apply();
    try{root.save?.();}catch{}
    return options();
  }
  let form=null;
  function apply(){
    if(!document.body)return;
    const o=options(),b=document.body;
    b.style.setProperty('--v79-text-scale',String(o.uiTextScale));
    b.classList.toggle('v79-text-scaled',o.uiTextScale>1);
    b.classList.toggle('v79-reduce-motion',o.reduceMotion);
    b.classList.toggle('v79-high-contrast',o.highContrast);
    b.classList.toggle('v79-attack-cues',o.attackCues);
    if(form){form.querySelector('[data-v79-opt="uiTextScale"]').value=String(o.uiTextScale);
      form.querySelector('[data-v79-opt="attackCues"]').checked=o.attackCues;}
  }
  function buildOptions(){
    const grid=document.querySelector('#options .panel .grid')||document.querySelector('#options .panel');
    if(!grid||document.getElementById('v79-a11y'))return;
    form=document.createElement('fieldset');form.id='v79-a11y';form.className='v79-a11y';
    form.innerHTML=`<legend>Accessibilité</legend>
<label>Taille du texte de l’interface <select data-v79-opt="uiTextScale">${TEXT_SCALES.map(s=>`<option value="${s}">${Math.round(s*100)} %</option>`).join('')}</select></label>
<label><input type="checkbox" data-v79-opt="attackCues"> Signaux d’attaque doublés (cadre d’écran + alerte écrite)</label>
<p>« Contraste renforcé » assombrit aussi les fonds des panneaux et du HUD. « Réduire les mouvements » coupe aussi le voile de balayage du cyberespace et les animations de l’interface.</p>`;
    grid.appendChild(form);
    form.querySelector('[data-v79-opt="uiTextScale"]').onchange=e=>setOption('uiTextScale',Number(e.target.value));
    form.querySelector('[data-v79-opt="attackCues"]').onchange=e=>setOption('attackCues',e.target.checked);
  }

  // Doubled attack signal: mirrors the existing preparation warning (#v72-netrunner-hud), never more.
  let edge=null;
  function syncAttackEdge(){
    const hud=document.getElementById('v72-netrunner-hud');
    const visible=!!hud&&!hud.hidden&&getComputedStyle(hud).display!=='none';
    const on=visible&&options().attackCues;
    if(!edge){if(!on)return;edge=document.createElement('div');edge.id='v79-attack-edge';edge.hidden=true;
      edge.setAttribute('aria-hidden','true');edge.innerHTML='<span>⚠ ATTAQUE EN PRÉPARATION</span>';document.body.appendChild(edge);}
    edge.hidden=!on;
  }

  let lastEngagedAt=-Infinity,detectionLine=null,lastDetection='';
  function syncDetection(){
    const hud=document.getElementById('v70-hud');if(!hud)return;
    if(!detectionLine||!hud.contains(detectionLine)){
      detectionLine=document.createElement('p');detectionLine.dataset.v79Detection='';
      detectionLine.setAttribute('role','status');detectionLine.setAttribute('aria-live','polite');hud.appendChild(detectionLine);}
    const percept=root.__SOMA_PERCEPTION70__?.snapshotHUD?.()||{},now=performance.now()/1000;
    const state=detectionState(percept,now,lastEngagedAt);
    if(state==='engaged')lastEngagedAt=now;
    if(state===lastDetection)return;lastDetection=state;
    detectionLine.dataset.state=state;
    detectionLine.textContent='Détection · '+DETECTION[state].mark+' '+DETECTION[state].label;
  }

  // Mission sheets inside the Acte III operations list (cards keep V45_OPERATIONS order).
  function operations(){const ops=root.__SOMA_V45__?.operations;return Array.isArray(ops)?ops:null;}
  function sheetForOperation(id){
    const op=operations()?.find(o=>o.id===id);if(!op)return null;
    const zones={},world=soma()?.world?.zones||{};
    for(const s of op.steps)zones[s.zone]=world[s.zone]?.title||s.zone;
    const district=root.__SOMA_CODEX79__?.factions?.find(f=>f.district===op.district)?.place||op.district;
    return missionSheet(operationSpec(op,{zones,district}));
  }
  function decorateOperations(body){
    const ops=operations();if(!ops)return;
    const cards=body.querySelectorAll(':scope > section.v45-grid > article.v45-card');
    const active=body.querySelector('[data-v45-tab].active')?.dataset.v45Tab;
    if(active!=='operations')return;
    cards.forEach(card=>{
      // Cards carry no id in every status: match them by their own title.
      const title=card.querySelector('h3')?.textContent,op=ops.find(o=>o.title===title);
      if(!op||card.querySelector('.v79-sheet'))return;
      const result=sheetForOperation(op.id);if(!result?.ok)return;
      const details=document.createElement('details');details.className='v79-sheet';details.dataset.operation=op.id;
      details.innerHTML='<summary>Fiche de mission</summary>'+result.html;card.appendChild(details);
    });
  }

  function setup(){
    const codex=root.__SOMA_CODEX79__;
    if(!soma()||!codex?.registerPage||!document.body||!document.getElementById('options')){setTimeout(setup,100);return;}
    const style=document.createElement('style');style.id='soma-v79-bible-style';style.textContent=CSS;document.head.appendChild(style);
    codex.registerPage({id:'canon',label:'Canon',small:'Promesse, cadre et voies',render:canonHTML});
    codex.registerPage({id:'guide',label:'Guide de l’opérateur',small:'La boucle d’une opération',render:guideHTML});
    codex.registerPage({id:'cyberespace-programmes',label:'Programmes et contre-IA',small:'20 programmes, 8 contre-IA',render:cyberspaceHTML});
    codex.registerPage({id:'megastructures',label:'Mégastructures',small:'M01–M16',render:megastructuresHTML});
    buildOptions();
    if(typeof root.applySettings==='function'&&!root.applySettings.v79Bible){
      const base=root.applySettings;
      const wrapped=function(...args){const r=base.apply(this,args);apply();return r;};
      wrapped.v79Bible=true;root.applySettings=wrapped;
    }
    apply();
    const watch=()=>{const body=document.getElementById('v45-command-body');
      if(body&&!body.dataset.v79Sheets){body.dataset.v79Sheets='1';
        new MutationObserver(()=>decorateOperations(body)).observe(body,{childList:true});decorateOperations(body);}};
    setInterval(()=>{watch();syncAttackEdge();syncDetection();},250);
  }

  root.__SOMA_BIBLE79__=Object.freeze({version:'0.79.0',canon:CANON,guide:GUIDE,FIELDS,addCanonSection,canonSections:()=>EXTRA.map(x=>x.id),
    options,setOption,missionSheet,sheetForOperation,
    openCanon:()=>root.__SOMA_CODEX79__?.open('canon'),openGuide:()=>root.__SOMA_CODEX79__?.open('guide'),
    detection:()=>lastDetection||null,
    refresh:()=>{syncAttackEdge();syncDetection();return {attackEdgeVisible:!!edge&&!edge.hidden,detection:lastDetection||null};},
    snapshot:()=>({owner:'soma-v79-bible',newPersistenceDomain:false,settingsOwner:'state.settings',
      addedSettings:['uiTextScale','attackCues'],options:options(),codexPages:root.__SOMA_CODEX79__?.pages?.()||[],
      detection:lastDetection||null,attackEdgeVisible:!!edge&&!edge.hidden,
      sheetsMounted:document.querySelectorAll('.v79-sheet').length})});
  setup();
})(typeof window!=='undefined'?window:globalThis);
