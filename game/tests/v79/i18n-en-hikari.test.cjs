'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const I=require('../../src/v79/i18n-runtime.js');
const before=I.status();
require('../../src/v79/i18n-en-hikari.js');
const H=require('../../src/v79/hikari-runtime.js');
const A=require('../../src/v79/arcade-runtime.js');
const G=require('../../src/v79/arcade-games.js');
const R=require('../../src/v79/arcade-rhythm.js');
const SRC=fs.readFileSync(path.join(__dirname,'../../src/v79/i18n-en-hikari.js'),'utf8');
const en=s=>I.translate(s,'en');

/* Proper names of the fiction, real places, loanwords and identifiers that stay as they are. */
const KEEP=[
  ...H.PLACES.map(p=>p.name),...H.CAFES.map(c=>c.name),...H.NPCS.map(n=>n.name),...H.BRANCHES.map(b=>b.name),
  ...H.CAFES.flatMap(c=>c.staff.map(s=>s[0])),...A.CATALOG.map(e=>e.title),...R.SONGS.map(s=>s.title),
  'KŌSA','SÔMA','Passage Hikari','Cours Julien','Notre-Dame-du-Mont','Vieux-Port','Joliette','Criée','Directoire Euromed','Directoire',
  'Chirurgiens de Craie','Réseau Velours','Phocée Libre','Cercle des Veilleurs','Veilleurs','Marché','Bibliothèque','Guinguette','Saisons',
  'Fréquence 13','Les Gabians','Bar des Boulistes','Pixel de Sel','Ouji DJ','Navette & Matcha','Navette & matcha','Capsule Hikari','Hikari Maid','Manga Nook','Darse Izakaya',
  'Comptoir du Vieux-Port','Café des Supporters','Café Kawaii','Idol Stage Café','Atelier des Inventeurs','Sanctuaire du Thé',
  'Salon Navette & Matcha','Maison du Santon Mecha','Flipper de la Joliette','Table Nova','Bal des Deux Rives','Cercle du Soleil',
  'Accordéon Photon','Calade Velocity','Avatar Arena','Mecha Workshop','Criée des Données','Pixel Darse','Corniche','docs/BIBLE_JEU.md',
  // look names, collectibles and dishes that are the same word in English
  'Gothic Lolita','Classic Lolita','Sweet Lolita','Punk Lolita','Ouji','Visual Kei','Decora','Fairy Kei','Gyaru','Mori Kei','Harajuku mix',
  'Techwear Tokyo','Cyber-goth','Techwear Mistral','Tambourinaire','Chichi frégi','Pan bagnat','Fougasse','Panini','Calisson','Croque-mecha',
  // genres and controllers identical in both languages, difficulty labels
  'DJ','puzzle','exploration','capture','UFO catcher','collection','capsules','gacha','tickets','robots','performance','sport','simulation','belote',
  'tarot','bowling','batterie','stick','table','Normal','Expert','Master','Parfait','Super','Bien','Raté'
].sort((a,b)=>b.length-a.length);
const FRENCH=/ [:;!?](?= |$)|[«»]|(?:^|[\s(’'])(?:le|la|les|des|du|une|est|et|à|au|aux|pour|avec|sur|dans|ou|vous|votre|qui|que)(?=[\s,.)]|$)/i;
function residue(s){let t=en(s);for(const k of KEEP)t=t.split(k).join('§');return FRENCH.test(t)?t:'';}
function assertEnglish(list,label){
  const bad=[...new Set(list)].filter(s=>typeof s==='string'&&s&&residue(s)).map(s=>s+'  =>  '+en(s));
  assert.deepEqual(bad,[],label+': French left after translation');
}
function assertCovered(list,label){
  const bad=[...new Set(list)].filter(s=>typeof s==='string'&&s&&en(s)===s&&!KEEP.includes(s));
  assert.deepEqual(bad,[],label+': neither translated nor a listed proper name');
}

test('the module registers exact entries and compiled patterns',()=>{
  const now=I.status();
  assert.ok(now.entries-before.entries>1500,'entries '+(now.entries-before.entries));
  assert.ok(now.patterns-before.patterns>=60,'patterns '+(now.patterns-before.patterns));
  const rules=[...SRC.matchAll(/^\s*\[(\/\^.*\$\/),'/gm)];
  assert.equal(rules.length,now.patterns-before.patterns,'every pattern is anchored and compiled');
});

test('build hooks and forbidden sequences are absent',()=>{
  for(const bad of ['</script','function interact(','function nearest(','function announce(','id="pause"','const V29_DATA='])
    assert.equal(SRC.toLowerCase().includes(bad.toLowerCase()),false,bad);
});

test('no entry of the literal dictionary equals its key or is given twice',()=>{
  const seen=new Map();
  for(const m of SRC.matchAll(/^\s{4}'((?:[^'\\]|\\.)*)':'((?:[^'\\]|\\.)*)',$/gm)){
    assert.notEqual(m[1],m[2],m[1]);assert.equal(seen.has(m[1]),false,'duplicate key '+m[1]);seen.set(m[1],m[2]);}
  assert.ok(seen.size>300,'literal entries '+seen.size);
});

test('real strings of the runtimes: interface, notices, interpolations and segment lines',()=>{
  const q=H.QUESTS[0],ev=H.EVENTS.find(e=>e.id==='festival-deux-rives');
  const cases=[
    ['Quitter la borne','Leave the cabinet'],
    ['Aucun record local pour l’instant.','No local record yet.'],
    [A.refusal({known:true,playable:true,zone:true,alive:true,driving:true}),'Park and get out of the vehicle to play.'],
    [A.refusal({known:true,playable:false}),'This cabinet is under restoration: you can read its sheet, but it is not playable yet.'],
    ['RH01 · rythme · tambour','RH01 · rhythm · drum'],
    ['Circuit 16 Grand Hall · JETONS DE DÉMO GRATUITS · AUCUN PAIEMENT','Circuit 16 Grand Hall · FREE DEMO TOKENS · NO PAYMENT'],
    [' (S) · parties : 12 · ',' (S) · plays: 12 · '],
    [' · lots : 3',' · prizes: 3'],
    ['Décalage mesuré : -15 ms (6 frappes).','Measured offset: -15 ms (6 taps).'],
    ['212 parfaits · 30 super · 4 bien · 2 ratés · combo max 180','212 perfect · 30 great · 4 good · 2 missed · max combo 180'],
    ['12 lignes / objectif 10 · 41 pièces · Objectif atteint','12 lines / target 10 · 41 pieces · Target reached'],
    ['Arrivée 2ᵉ sur 4 · 91.25 s · tours 30.1 / 30.4 / 30.7','Finished 2nd of 4 · 91.25 s · laps 30.1 / 30.4 / 30.7'],
    ['Victoire · intégrité 9 contre 0 · 5 unité(s) détruite(s) · tour 14/20 · Deck Mistral (vent)','Victory · integrity 9 to 0 · 5 unit(s) destroyed · turn 14/20 · Mistral Deck (wind)'],
    ['Égalité · 3–3 en 3 mène(s) · simulation sportive, sans pari','Draw · 3–3 in 3 end(s) · sports simulation, no betting'],
    [`Quête acceptée : ${q.title} · ${q.steps[0].label}`,'Quest accepted: The Last Cabinet · Find the parts at the Marché des Cartouches'],
    [`${q.title} · rapportez-le à Ren Sato (Circuit 16 Grand Hall).`,'The Last Cabinet · report back to Ren Sato (Circuit 16 Grand Hall).'],
    [`Récompense : ${H.sheetSpec(q).recompense}`,'Reward: 220 credits, paid once (native contract receipt) · KŌSA +1 · Circuit 16, close to Phocée Libre: +1 · collectible “Cabinet repairman”.'],
    [H.eventLabel(ev),'Two Shores Festival · 18:00 – 23:00 (game time, every day)'],
    [H.optionRefusal({kind:'pay',cost:60},{credits:0}),'Not enough credits (60).'],
    [H.optionRefusal({kind:'energy',cost:20},{energy:0}),'Not enough cyberdeck charge · 20 required.'],
    [H.optionRefusal({kind:'event',event:'festival-deux-rives'},{time:3}),'Off schedule: Two Shores Festival · 18:00 – 23:00 (game time, every day).'],
    [H.questGate({},{},H.QUESTS.find(x=>x.gate)),'Camille is waiting until you have helped the district (0/3 Hikari quests completed).'],
    [H.swap({},'santons-1','santons-2').reason,'You need 2 duplicates of this item.'],
    ['Première réussite · KŌSA +1 · objet « Gabian lumineux » (une seule fois par borne)','First clear · KŌSA +1 · item “Glowing gabian” (only once per cabinet)'],
    ['Collection complète · Mechas des Docks · KŌSA +1 (une fois)','Collection complete · Mechas of the Docks · KŌSA +1 (once)'],
    ['Passage Hikari · 光小路 · Cours Julien — KŌSA, carrefour des deux rives','Passage Hikari · 光小路 · Cours Julien — KŌSA, crossroads of the two shores'],
    ['Thé noir à la fleur d’oranger arrive. Payé une fois : 7 crédits.','Black tea with orange blossom arrives. Paid once: 7 credits.'],
    ['Commander — Ramen au pistou (10 cr)','Order — Pistou ramen (10 cr)'],
    ['Lucie accepte la photo et choisit la pose. Elle reste dans votre album local.','Lucie agrees to the photo and picks the pose. It stays in your local album.'],
    ['Repos léger : tension −6.','Light rest: tension −6.'],
    ['Maison des Saisons · mémoire +8 · tension −8','Maison des Saisons · memory +8 · tension −8'],
    ['Astuce · Passage Hikari · 光小路 : KŌSA est un carrefour, pas une enclave. Bornes, cafés et ateliers sont ouverts à tous.',
      'Astuce · Passage Hikari · 光小路: KŌSA is a crossroads, not an enclave. Cabinets, cafés and workshops are open to all.'],
    ['Riff Forge · リフ・フォージ — rythme · guitare (en restauration : fiche)','Riff Forge · リフ・フォージ — rhythm · guitar (under restoration: sheet)'],
    ['Contrôleur : guitare à frettes et médiator · RH02','Controller: fretted guitar and pick · RH02'],
    ['Contrat « La dernière borne » — étape 1 : Trouver les pièces au Marché des Cartouches','Contract “The Last Cabinet” — step 1: Find the parts at the Marché des Cartouches'],
    ['Contrat « Minuit sur scène · Fréquence 13 » — Proposée par Noa Fujimoto','Contract “Midnight on Stage · Fréquence 13” — Offered by Noa Fujimoto'],
    ['H01 · arcade multijeux · KŌSA, branche Circuit 16.','H01 · multi-game arcade · KŌSA, Circuit 16 branch.'],
  ];
  assert.ok(cases.length>=15);
  for(const [fr,want] of cases)assert.equal(en(fr),want,fr);
  // Japanese is kept, French around it is translated.
  assert.equal(en('Capsule Hikari · ガチャ'),'Capsule Hikari · ガチャ');
  // « batterie » alone belongs to another dictionary; the drum-kit genre is translated as whole lines.
  assert.equal(en('RH09 · rythme · batterie'),'RH09 · rhythm · drum kit');
  assert.equal(en('Drum Darse · ドラム・ダルス — rythme · batterie (en restauration : fiche)'),'Drum Darse · ドラム・ダルス — rhythm · drum kit (under restoration: sheet)');
  assert.match(en('Publicité — Licence avatar · アバター・ライセンス'),/Avatar License · アバター・ライセンス$/);
});

test('coverage: every exported label of the Hikari runtime is translated or a listed proper name',()=>{
  const c=H.canonSection();
  assertCovered([
    H.KOSA.lore,H.KOSA.role,...H.BRANCHES.flatMap(b=>[b.fn,b.relation.label]),
    ...H.PLACES.flatMap(p=>[p.gameplay,p.lore,p.floors]),
    ...H.CAFES.flatMap(x=>[x.theme,x.activity,x.note,...x.menu.map(m=>m.name)]),
    ...H.NPCS.flatMap(n=>[n.role,n.arc,...n.lines]),
    ...H.SERIES.flatMap(s=>[s.name,...s.items.map(i=>i.name)]),...Object.values(H.COSMETICS),
    ...H.EVENTS.flatMap(e=>[e.name,e.alt]),
    ...[...H.LOOKS,...H.LOCAL_LOOKS].flatMap(l=>[l.name,l.silhouette,l.adaptation]),...H.ARCADE_LOOKS,
    ...H.QUESTS.flatMap(q=>[q.title,q.brief,q.done,...q.steps.flatMap(s=>[s.label,s.line,...s.options.flatMap(o=>[o.label,o.line])])]),
    c.title.split(' · ')[0]==='Passage Hikari'?'':c.title,c.lead,c.source,...c.entries.flatMap(e=>[e.title,e.text]),
    ...H.overlayEntries().map(o=>o.operation)
  ],'hikari labels');
});

test('coverage: every exported label of the arcade runtimes is translated or a listed proper name',()=>{
  const fam=['arcade-rail','arcade-retro','arcade-prize','arcade-cards2','arcade-table','arcade-sport','arcade-sim','arcade-leisure','arcade-gacha'].map(f=>require('../../src/v79/'+f+'.js'));
  const mods=[...Object.values(R.MODULES),...Object.values(G.MODULES),...fam.flatMap(F=>Object.values(F.MODULES))];
  assertCovered([
    ...A.CATALOG.flatMap(e=>[...e.genre.split(' · '),e.controller,e.summary,e.status]),
    ...mods.flatMap(m=>[...m.controls,...m.options().flatMap(o=>[o.label,...o.values.flatMap(v=>[...v.label.split(' · ').filter(x=>!/BPM$/.test(x)),v.hint])])]),
    ...['known','playable','open','booting','alive','cyberspace','driving','combat','menu'].map((k,i,all)=>{
      const ctx={known:true,playable:true,open:false,booting:false,zone:true,alive:true,cyberspace:false,driving:false,combat:false,menu:false};
      if(['known','playable','alive'].includes(k))ctx[k]=false;else ctx[k]=true;return A.refusal(ctx);})
  ],'arcade labels');
});

test('composed lines built by the runtime functions come out in English',()=>{
  const lines=[];
  const place=id=>(H.PLACES.find(p=>p.id===id)||H.SIGNS.find(p=>p.id===id)).name;
  const npc=id=>H.NPCS.find(n=>n.id===id);
  for(const q of H.QUESTS){
    const sheet=H.sheetSpec(q),g=npc(q.giver);
    lines.push(sheet.source,sheet.lieu,sheet.preuve,sheet.reactions,sheet.etatApresRetour,sheet.recompense,sheet.reprise,...sheet.approches.flatMap(a=>[a.label,a.detail]));
    lines.push(`Quête — ${q.title}`,`Quête — ${q.title} (plus tard)`,`Remettre — ${q.title}`,`Quête acceptée : ${q.title} · ${q.steps[0].label}`,
      `Cette étape fait partie de « ${q.title} », proposée par ${g.name}.`,`Bible : ${q.codes.join(' + ')}. Facultatif : refuser ne ferme rien.`);
    q.steps.forEach((s,i)=>{
      lines.push(`${i+1}. ${s.label} — ${place(s.place)}`,`Étape ${i+1}/${q.steps.length} · ${s.label}`,`Suivant : ${s.label} — ${place(s.place)}.`,
        `L’étape en cours est ailleurs : ${s.label}.`,`${q.title} — ${s.label}`);
      for(const o of s.options){
        lines.push(`${o.label} — indisponible`);
        const why=H.optionRefusal(o,{credits:0,energy:0,dupes:0,time:5,arcadeOk:()=>false});
        if(why)lines.push(why,`${o.label} : ${why}`);
      }
    });
    for(const ev of H.EVENTS)lines.push(`« ${g.name} cherche de l’aide : ${q.title}. » « Ce soir ou demain : ${H.eventLabel(ev)}, ${place(ev.place)}. »`);
  }
  for(const p of H.SIGNS){
    lines.push(p.lore,`${p.code} · ${p.gameplay} · KŌSA, branche ${H.BRANCHES.find(b=>b.key===p.branch).name}.`,`Page Codex : Codex › Passage Hikari › ${p.name}.`);
    for(const row of H.contractRows(p.id,{}))lines.push(`Contrat « ${row.title} » — ${row.step?`étape ${row.step} : `:''}${row.label}`);
  }
  for(const n of H.NPCS)lines.push(`Habitant : ${n.name}, ${n.role}.`,`Arc : ${n.arc} — 0/2 quêtes accomplies.`,`${n.role} · ${n.age} ans · KŌSA · Circuit 16`,
    `Parler — ${n.name} (${place(n.place)})`,`Réputation KŌSA : +2 · Favorable. KŌSA ne recrute personne ; aider reste un choix.`);
  for(const ev of H.EVENTS)lines.push(`Événement : ${H.eventLabel(ev)} — en cours.`,`Événement manqué ou à venir. Alternative : ${ev.alt}`,
    `Première participation : KŌSA +1 et « ${H.ITEM[ev.item].name} ».`,`${ev.name} · KŌSA +1 · souvenir · en direct`,`Si manqué : ${ev.alt}`,`Événement — ${ev.name}`);
  for(const c of H.CAFES){
    for(const time of [9,20]){const s=H.staffOnDuty(c,time);
      lines.push(`${c.theme[0].toUpperCase()+c.theme.slice(1)}. ${s[0]} (${s[1]}) vous accueille.`,`${s[0]}, ${s[1]}.`);}
    for(const m of c.menu)for(const shift of [0,.1,-.05,-.1]){const p=H.priceWith(m.price,shift);
      lines.push(`· ${m.name}${m.veg?' (végétal)':''} — ${p} cr`,`Commander — ${m.name} (${p} cr)`,`${m.name} arrive. Payé une fois : ${p} crédits.`);}
    lines.push(`Carte : ${c.menu.map(m=>m.name+' '+m.price+' cr').join(' · ')}`,`· ${c.codes.join(' · ')} — ${c.theme}. ${c.note}`,
      `Souvenir : un sous-verre du ${c.name} rejoint votre collection.`);
  }
  for(const s of H.SERIES)for(const it of s.items){
    lines.push(`${s.name} — capsule du jour : « ${it.name} »`,`${it.name} (${s.name})`,`Capsule ouverte · « ${it.name} »`,`Échange · « ${it.name} » rejoint votre collection`,
      `· ${it.name} · ✓ ${it.name} ×3`,`2 × « ${it.name} » → « ${s.items.find(x=>x!==it).name} »`);
  }
  for(const l of [...H.LOOKS,...H.LOCAL_LOOKS])lines.push(` — ${l.silhouette}${l.adaptation?` · 2197 : ${l.adaptation}`:''}`);
  for(const e of A.CATALOG.filter(x=>x.code!=='RH09'))lines.push(`${e.title} · ${e.jp} — ${e.genre}${e.playable?' ✓':' (en restauration : fiche)'}`,`Contrôleur : ${e.controller} · ${e.code}`,
    ` · ${e.code} · ${e.genre} · Circuit 16 Grand Hall${e.playable?' · ✓ première réussite':' · en restauration (fiche)'}`);
  for(const d of ['Installé à une table. La carte (prix fictifs, en crédits, ajustés par votre réputation KŌSA -5 %) :',
    'Installé au comptoir. La carte (prix fictifs, en crédits, ajustés par votre réputation KŌSA +10 %) :'])lines.push(d);
  // Japanese stays: strip it before looking for French.
  assertEnglish(lines.map(s=>s.replace(/[\u3040-\u30ff\u3400-\u9fff＆]+/g,'日')),'composed lines');
  assert.ok(lines.length>2000,'lines '+lines.length);
});
