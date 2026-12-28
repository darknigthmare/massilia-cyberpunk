#!/usr/bin/env node
'use strict';
// Statistiques de progression : catalogues de la bible comparés à ce que le code charge réellement.
// « Codé » ne veut dire ni équilibré ni observé par un joueur ; ces deux points restent à part.
// Usage : node game/tools/progress_v79.cjs [--json] [--suites résumé.txt]
const path=require('path'),fs=require('fs'),SRC=path.join(__dirname,'../src/v79/'),q=n=>require(SRC+n+'.js');
const A=q('arsenal-runtime'),P=q('people-runtime'),W=q('workshop-runtime'),O=q('operations-runtime'),L=q('landmarks-runtime'),H=q('hikari-runtime'),R=q('arcade-runtime'),X=q('spaces-runtime'),D=q('deep-core'),M=q('mega-runtime'),HO=q('home-runtime'),B=q('base-runtime'),PC=q('play-core'),PL=q('play-runtime'),WD=q('work-data'),C=q('civic-runtime'),S=q('score-runtime');q('deep-runtime');q('recall-runtime');q('guest-runtime');
const n=v=>Array.isArray(v)?v.length:Object.keys(v).length;
/* Espèces visibles : rencontres de ville, rencontres majeures, arène, et celles posées dans les décors. */
const SEEN=new Set([...W.ENCOUNTERS.map(e=>e.id),...Object.values(PC.BOSS).map(b=>b.beast),...(fs.readFileSync(SRC+'play-runtime.js','utf8').match(/creature\('B\d\d'/g)||[]).map(t=>t.slice(10,13)),...q('world-runtime').AQUATICS.map(e=>e.beast)]);
// [domaine, objet, visé par la bible, présent dans le code]
const ROWS=[
  ['Monde','lieux de la bible posés sur la carte',10,n(L.LANDMARKS)],['Monde','mégastructures visitables',16,n(M.MEGA)],['Monde','logements',6,n(HO.HOMES)],['Monde','événements dynamiques',8,n(A.EVENTS)],
  ['Personnages','personnages nommés',20,n(P.CHARS)],['Personnages','rôles d’habitants',36,n(P.ROLES)],['Personnages','espèces du bestiaire',20,n(W.BEASTS)],['Personnages','espèces rencontrées en jeu',20,SEEN.size],
  ['Équipement','armes et appareils',24,n(A.WEAPON_DEFS)+n(A.DEVICE_DEFS)],['Équipement','véhicules',18,n(A.BIBLE_VEHICLES)],['Équipement','tenues',40,n(A.OUTFITS)],['Équipement','recettes',24,n(W.RECIPES)],
  ['Corps','corps',9,n(B.BODIES)],['Corps','implants',24,n(B.IMPLANTS)],['Corps','domaines de recherche',6,n(B.RESEARCH)],['Corps','dilemmes',8,n(B.DILEMMAS)],
  ['Missions','opérations corporatistes',24,n(O.OPS)],['Missions','contrats secondaires',20,WD.CONTRACTS.filter(c=>!c.sign).length],['Missions','contrats signature',13,WD.CONTRACTS.filter(c=>c.sign).length],['Missions','rencontres majeures',5,n(PC.BOSS)+1],
  ['Cyberespace','espaces',12,n(D.SPACES)],['Cyberespace','programmes',20,n(D.PROGRAMS)],['Cyberespace','contre-IA',8,n(D.AIS)],['Cyberespace','disciplines',6,n(D.DISCIPLINES)],
  ['Vie urbaine','types de messages',12,n(C.KINDS)],['Vie urbaine','repères sonores',32,n(S.CUES)],['Vie urbaine','états de la musique',4,n(S.STATES)],['Vie urbaine','sujets de photographie',12,n(PL.SUBJECTS)],
  ['Hikari','enseignes',24,n(H.SIGNS)],['Hikari','quêtes de la bible couvertes',32,H.BIBLE_QUEST_IDS.filter(i=>H.QUESTS.some(k=>k.codes.includes(i))).length],['Hikari','bornes d’arcade jouables',80,n(R.PLAYABLE)]
];
/* Prévu par la bible et absent du code : tenu à la main, retiré quand c'est fait. */
const MISSING=['Escouade commandée (un seul compagnon suit, sans combattre, par choix)','33 portraits propres aux clients de contrat (demandes prêtes ; 30 clients ont un portrait existant)','Voix enregistrées (une voix de synthèse locale est proposée)','Partie humaine complète','Mesure sur une vraie carte graphique (outil prêt dans le menu Pause)'];
const by={};for(const [d,,t,v] of ROWS){const o=by[d]??={target:0,done:0};o.target+=t;o.done+=Math.min(t,v);}
const all=ROWS.reduce((a,r)=>[a[0]+Math.min(1,r[3]/r[2]),a[1]+1],[0,0]),spaces=X.SPACES.size,lines=fs.readdirSync(SRC).filter(f=>f.endsWith('.js')).reduce((a,f)=>a+fs.statSync(SRC+f).size,0);
const out={percent:Math.round(all[0]/all[1]*1000)/10,domains:by,rows:ROWS,spaces,arcade:n(R.PLAYABLE),sourcesMB:+(lines/1e6).toFixed(2),missing:MISSING};
/* Marseille réelle : ce qui est jouable à pied. Surfaces de référence INSEE : commune 240,6 km², département 5 087,5 km². */
const ART=path.join(__dirname,'../art/marseille/'),json=f=>JSON.parse(fs.readFileSync(ART+f,'utf8')),mid=json('manifest.json').report,around=fs.readdirSync(ART,{withFileTypes:true}).filter(d=>d.isDirectory()&&d.name!=='cadastre'&&fs.existsSync(ART+d.name+'/index.json')).reduce((n,d)=>n+json(d.name+'/index.json').cells.length,0),/* toutes les régions versionnées */km=(mid.cells+around)/16;
out.marseille={cells:mid.cells+around,km2:+km.toFixed(1),communePercent:+(km/240.6*100).toFixed(1),departmentPercent:+(km/5087.5*100).toFixed(2),centreTrees:mid.trees,roofErrorMedianM:mid.roofErrorMedianM,
  /* archives séparées, à installer : cellules de 250 m, dont certaines débordent la limite communale */separate:Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(__dirname,'../data/v79/marseille-packs.json'),'utf8')).sets).map(([k,v])=>[k,{title:v.title,cells:v.cells,km2:v.km2}]))};
const i=process.argv.indexOf('--suites');if(i>0){const l=fs.readFileSync(process.argv[i+1],'utf8').trim().split('\n'),m=new Map(l.map(x=>[x.split(' ')[0],/EXIT 0/.test(x)]));out.suites={passed:[...m.values()].filter(Boolean).length,run:m.size};}
if(process.argv.includes('--json'))console.log(JSON.stringify(out,null,2));
else{const bar=p=>'█'.repeat(Math.round(p*20)).padEnd(20,'░');console.log(`Catalogues de la bible présents dans le code : ${out.percent} %`);const M7=out.marseille;console.log(`Marseille réelle préparée pour la marche : ${M7.cells} cellules, ${M7.km2} km² (${M7.communePercent} % de la commune, ${M7.departmentPercent} % du département)`);for(const q of Object.values(M7.separate))console.log(`  en archives séparées — ${q.title} : ${q.cells} cellules, ${q.km2} km²`);for(const [d,o] of Object.entries(by))console.log(`${d.padEnd(13)} ${bar(o.done/o.target)} ${o.done}/${o.target}`);for(const r of ROWS)if(r[3]<r[2])console.log(`  incomplet : ${r[1]} ${r[3]}/${r[2]}`);console.log(`Lieux intérieurs ajoutés : ${spaces} · sources v0.79 : ${out.sourcesMB} Mo`);if(out.suites)console.log(`Suites navigateur : ${out.suites.passed}/${out.suites.run}`);console.log('Encore absent :\n- '+MISSING.join('\n- '));}
