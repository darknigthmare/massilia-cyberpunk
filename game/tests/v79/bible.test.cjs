'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const bible=require('../../src/v79/bible-runtime.js');
const codex=require('../../src/v79/codex-runtime.js');

const SPEC={title:'Test',situation:'Un convoi passe.',lieu:'Vieux-Port',objectifs:['Atteindre le quai','Extraire la balise'],
  preuve:'Balise extraite sur place.',approches:[{label:'Combat',supported:true},{label:'Furtivité',supported:false,detail:'non prévue'}],
  reactions:'Escorte de 4 unités.',etatApresRetour:'Opération close.',recompense:'500 CR, une fois.',reprise:'Reprise à l’étape atteinte.'};

test('canon separates game canon from proposals and covers the bible sections',()=>{
  const c=bible.canon;
  assert.equal(c.pillars.length,6);
  assert.deepEqual(c.paths.map(p=>p.name),['Exécuteur','Fantôme','Interface','Soma','Cybermancie']);
  assert.equal(c.paths.find(p=>p.name==='Cybermancie').status,'proposition');
  assert.equal(c.setting.find(s=>s.title==='Vénus').status,'proposition');
  for(const name of ['Néo-Massilia, 2197','Cellule NULL','Station Zéro'])assert(c.setting.some(s=>s.title===name),name);
  assert(c.worlds.some(w=>/simulée/.test(w.title)));
  const html=bible.canonHTML();
  for(const word of ['Canon de Néo-Massilia','Station Zéro','Cybermancie','Proposition','En jeu','Marseille réelle'])assert(html.includes(word),word);
  assert(!/<script/i.test(html));
});

test('operator guide follows the §4 loop in order',()=>{
  assert.deepEqual(bible.guide.map(g=>g.title),['Choisir un contrat','Préparer','Rejoindre physiquement le lieu','Observer',
    'Choisir une approche','Accomplir la preuve','Revenir et livrer']);
  assert.match(bible.guideHTML(),/<ol class="v79-loop">/);
});

test('options normalise old saves and reject unknown keys or values',()=>{
  assert.deepEqual(bible.normalizeOptions({}),{uiTextScale:1,highContrast:false,reduceMotion:false,attackCues:true});
  assert.deepEqual(bible.normalizeOptions(undefined),{uiTextScale:1,highContrast:false,reduceMotion:false,attackCues:true});
  assert.equal(bible.normalizeOptions({uiTextScale:7}).uiTextScale,1);
  assert.equal(bible.normalizeOptions({uiTextScale:1.3,attackCues:false}).attackCues,false);
  assert.equal(bible.coerceOption('uiTextScale','1.15'),1.15);
  assert.throws(()=>bible.coerceOption('uiTextScale',2));
  assert.throws(()=>bible.coerceOption('volume',1));
  assert.throws(()=>bible.coerceOption('reduceMotion','yes'));
});

test('detection only reports a broken contact after a recent engagement',()=>{
  const d=bible.detectionState;
  assert.equal(d({combatObservers:1},10,-Infinity),'engaged');
  assert.equal(d({searchingObservers:2,suspicion:.6},10,-Infinity),'suspect');
  assert.equal(d({searchingObservers:2,suspicion:.6},10,0),'broken');
  assert.equal(d({searchingObservers:2,suspicion:.6},100,0),'suspect');
  assert.equal(d({suspicion:.05},10,-Infinity),'quiet');
  assert.equal(d(null,10,-Infinity),'quiet');
});

test('mission sheet validates every field and renders escaped HTML',()=>{
  const ok=bible.missionSheet(SPEC);
  assert.equal(ok.ok,true);assert.deepEqual(ok.errors,[]);
  assert(Object.isFrozen(ok.sheet));assert.deepEqual(bible.FIELDS.filter(f=>!(f in ok.sheet)),[]);
  assert.match(ok.html,/non prise en charge/);
  const bad=bible.missionSheet({...SPEC,preuve:' ',objectifs:[],approches:[{label:'Combat',supported:false}]});
  assert.equal(bad.ok,false);assert.equal(bad.sheet,null);
  assert(bad.errors.some(e=>e.includes('preuve')));assert(bad.errors.some(e=>e.includes('objectifs')));
  assert(bad.errors.some(e=>e.includes('au moins une')));
  assert.equal(bible.missionSheet({...SPEC,approches:[{label:'A',supported:'oui'}]}).ok,false);
  assert.equal(bible.missionSheet({...SPEC,approches:[1,2,3,4].map(i=>({label:'A'+i,supported:true}))}).ok,false);
  assert.equal(bible.missionSheet(null).ok,false);
  assert(!bible.missionSheet({...SPEC,situation:'<img src=x onerror=1>'}).html.includes('<img'));
});

test('an Acte III operation yields a valid, honest sheet',()=>{
  const op={id:'asphalte-fantome',title:'L’asphalte fantôme',district:'port',reward:760,cred:120,intro:['A.','B.'],
    steps:[{zone:'port-exterior',kind:'channel',duration:2.6,label:'Extraire'},{zone:'corniche-exterior',kind:'drive',label:'Poursuivre'},
      {zone:'corniche-exterior',kind:'combat',count:4,label:'Neutraliser'},
      {zone:'station-exterior',kind:'choice',label:'Décider',choices:[['union','Union'],['public','Publier']]}]};
  const r=bible.missionSheet(bible.operationSpec(op,{district:'Vieux-Port Vertical',zones:{'port-exterior':'Quais'}}));
  assert.equal(r.ok,true,r.errors.join());
  assert.equal(r.sheet.objectifs.length,4);
  assert.match(r.sheet.preuve,/2,6 s/);assert.match(r.sheet.lieu,/^Vieux-Port Vertical · Quais/);assert.match(r.sheet.reactions,/4 unités/);
  assert.match(r.sheet.lieu,/cyberespace/);assert.match(r.sheet.etatApresRetour,/Union · Publier/);
  assert.deepEqual(r.sheet.approches.map(a=>a.supported),[true,false,false]);
});

test('codex accepts text pages and keeps its factions',()=>{
  assert.throws(()=>codex.registerPage({id:'Bad Id',label:'x',render:()=>''}));
  assert.equal(codex.registerPage({id:'canon',label:'Canon',render:bible.canonHTML}),'canon');
  codex.registerPage({id:'canon',label:'Canon',render:bible.canonHTML});
  assert.deepEqual(codex.pages(),['canon']);
  assert.equal(codex.factions.length,8);
  assert.deepEqual(codex.snapshot().pages,['canon']);
});

test('an Acte IV step with real alternatives marks stealth and hacking as supported',()=>{
  const op={id:'bail-du-reel',act:4,title:'Bail',district:'couronne',reward:1,cred:1,intro:['A.'],
    steps:[{zone:'z',kind:'combat',count:4,label:'Interrompre',approaches:['combat','stealth','hack']}]};
  const r=bible.missionSheet(bible.operationSpec(op,{}));
  assert.equal(r.ok,true,r.errors.join());assert.equal(r.sheet.source,'Acte IV · opération bail-du-reel');
  assert.deepEqual(r.sheet.approches.map(a=>a.supported),[true,true,true]);
  assert.match(r.sheet.approches[1].detail,/Interrompre/);
});
