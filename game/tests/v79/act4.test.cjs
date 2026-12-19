'use strict';
// Acte IV over the real authored world and the real patched v45 city owner; DOM is a fixture.
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
const game=path.resolve(__dirname,'../..');
const ACT4=require('../../src/v79/act4-runtime.js');
const inherited=require('../v77/missions-fixture.cjs');
const city=JSON.parse(cp.execFileSync('python3',['-B','-c',String.raw`
import json,re,sys
from pathlib import Path
game=Path(sys.argv[1]);sys.path.insert(0,str(game))
from tools.v79_act4 import MODULES,patch_html
parent=(game/'SOMA_MASSILIA_URBAIN_v0_78.html').read_text()
patched=patch_html(parent,{n:(game/'src/v79'/f'{n}.js').read_text() for n in MODULES})
print(json.dumps(re.search(r'<script\b[^>]*id="soma-v45-city"[^>]*>([\s\S]*?)</script>',patched)[1]))
`,game],{encoding:'utf8',maxBuffer:4*1024*1024,env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}}));
const plain=v=>JSON.parse(JSON.stringify(v));
const KEY='soma-massilia.city.v45',ID=ACT4.ID;

function fixture(storage=new Map(),reputation={}){
 const combat={zoneCombat:{},combat:{},loot:{}};
 const c={Math,Map,Set,Object,Array,Number,String,JSON,Date,performance:{now:()=>1000},timers:[],setTimeout:f=>c.timers.push(f),
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
  state:{zone:'station-exterior',health:100,armor:45,credits:240,reputation:{...reputation},recovery:{pending:false}},
  camera:{x:0,z:0,yaw:0,pitch:0},paused:false,blocked:()=>false,lineBlocked:()=>false,
  renderer:{uploadStatic:()=>{},prepareSigns:()=>{}},document:{getElementById:()=>null,readyState:'complete',addEventListener:()=>{}},
  announce:m=>c.lastAnnouncement=m,closeModals:()=>{c.paused=false;},showDialogue:(title,lines,choices,meta,mood)=>{c.dialogue={title,lines,choices,mood};c.paused=true;},save:()=>{},
  crouched:false,energy:100,coreSaves:0,
  __SOMA_V42__:{state:()=>({finale:{status:'done'},cyberdeck:{energy:c.energy,max:100}}),isCrouched:()=>c.crouched,
   debitEnergy:n=>{if(!(c.energy>=n))return false;c.energy-=n;return true;}},
  __SOMA_V37_SAVE__:{schedule:()=>{c.coreSaves++;}},
  __SOMA_V32__:{getState:()=>combat,zoneCombatState:id=>combat.zoneCombat[id]||(combat.zoneCombat[id]={enemies:{}}),snapshotCombat:()=>{}},
  C:{hex:v=>v},extendNightWorld:()=>{}};
 c.window=c;c.globalThis=c;vm.createContext(c);
 vm.runInContext(inherited.worldData+'\n'+inherited.nightWorld+'\n'+inherited.authoredWorld+'\nvar WORLD=makeWorld();var D=Object.fromEntries(DISTRICTS.map(d=>[d.id,d]));var NARRATIVE={readables:{}};'+inherited.annexWorld,c);
 for(const z of Object.values(c.WORLD.zones))Object.assign(z,{robots:[],actors:[],vehicles:[],interactables:[],static:[]});c.zone=c.WORLD.zones['station-exterior'];
 vm.runInContext(inherited.production.replace('v43Setup();','window.story={ensure:v43EnsureZone};'),c);
 const expose='v45RefreshOperationUnlocks();window.city={state:()=>V45,operations:V45_OPERATIONS,accept:v45AcceptOperation,advance:v45CompleteOperationStep,close:v45CloseOperation,node:v45OperationNodeDialogue,command:v45CommandDialogue,ensure:v45EnsureZone,tick:v45TickChannel,channel:()=>v45Channel};';
 vm.runInContext(city.replace('v45Setup();',expose),c);
 c.buildZone=z=>{z.robots=[];z.vehicles=[];z.interactables=[];z.static=[];c.story.ensure(z);return c.city.ensure(z);};
 c.enter=id=>{assert(c.WORLD.zones[id],id);c.zone=c.WORLD.zones[id];c.state.zone=id;c.story.ensure(c.zone);c.city.ensure(c.zone);c.paused=false;};
 c.node=index=>{const o=c.zone.interactables.find(o=>o.operationId===ID&&o.step===index);assert(o,'node '+index);c.camera.x=o.x;c.camera.z=o.z;return o;};
 c.console=()=>{c.enter('station-exterior');const o=c.zone.interactables.find(o=>o.type==='v45CommandConsole');c.camera.x=o.x;c.camera.z=o.z;return o;};
 c.run=(seconds=6)=>{for(let t=0;t<seconds;t+=.1)c.city.tick(.1);};
 c.pick=re=>{const choice=c.dialogue.choices.find(x=>re.test(x.label));assert(choice,'choice '+re);return choice.action();};
 c.record=()=>c.city.state().operations[ID];
 c.storage=storage;return c;
}
function actThreeDone(c){for(const op of c.city.operations)if(op.id!==ID)Object.assign(c.city.state().operations[op.id],{status:'done',paid:true,step:op.steps.length});}
function savedWithActThree(){const c=fixture();actThreeDone(c);const raw=plain(c.city.state());delete raw.operations[ID];return new Map([[KEY,JSON.stringify(raw)]]);}
function atStep(c,step){const r=c.record();Object.assign(r,{status:'active',step,acceptedAt:1});c.city.state().tracked={kind:'operation',id:ID};return r;}

test('Acte IV is one authored v45 operation after Act III, on existing distinct zones with physical proof kinds',()=>{
 const c=fixture(),ops=c.city.operations,op=ops.at(-1);
 assert.equal(op.id,ID);assert.equal(ops.at(-2).id,'respiration-commune');assert.equal(ops.filter(o=>o.id===ID).length,1);
 assert(op.steps.length>=3&&op.steps.length<=5);
 assert.deepEqual(plain(op.steps.map(s=>s.proof)),['obtenir','livrer','interrompre','atteindre']);
 assert.equal(new Set(op.steps.map(s=>s.zone)).size,op.steps.length);
 for(const s of op.steps){assert(c.WORLD.zones[s.zone],s.zone);assert.equal(c.WORLD.zones[s.zone].district,'couronne');}
 assert.deepEqual(plain(op.steps[2].approaches),['combat','stealth','hack']);
 for(let i=0;i<4;i++)assert.equal(c.__SOMA_PROGRESSION74__.knownEnemy(`v45-operation-${ID}-2-${i}`,'couronne-interiorC'),true,'save validator knows guard '+i);
 assert.equal(c.__SOMA_PROGRESSION74__.knownEnemy(`v45-operation-${ID}-2-4`,'couronne-interiorC'),false);
 assert.equal(c.record().status,'locked');
});

test('an Act III save without the new record unlocks Acte IV once Respiration commune is closed',()=>{
 const c=fixture(savedWithActThree());assert.equal(c.record().status,'available');assert.equal(c.record().paid,false);
 const fresh=fixture();assert.equal(fresh.record().status,'locked');
 fresh.console();assert(fresh.city.command());assert(!fresh.dialogue.choices.some(x=>/Le bail du réel/.test(x.label)));
});

test('steps chain only with physical presence at the active node; reading the console never advances',()=>{
 const c=fixture(savedWithActThree());c.console();assert(c.city.command());assert.equal(c.pick(/Accepter · Le bail du réel/),true);
 assert.equal(c.record().status,'active');assert.equal(c.record().step,0);
 c.enter('couronne-annex');const later=c.node(1);assert.equal(c.city.node(later),true);assert.match(c.dialogue.lines[0],/pas l’étape active/);assert.equal(c.record().step,0);
 c.enter('couronne-low');const o=c.node(0);c.camera.x+=10;assert.equal(c.city.node(o),false);assert.equal(c.record().step,0);
 c.node(0);assert.equal(c.city.node(o),true);assert(c.city.channel());c.run(1);assert.equal(c.record().step,0,'channel not finished');c.run(4);assert.equal(c.record().step,1);
 c.enter('couronne-annex');assert(c.city.node(c.node(1)));c.run();assert.equal(c.record().step,2);
 c.enter('couronne-interiorC');assert.equal(c.zone.robots.filter(q=>q.v45Owner===`operation-${ID}-2`).length,4);
});

test('interruption: stealth needs crouch and no alert, hack needs and debits cyberdeck charge, combat needs every guard down',()=>{
 const setup=()=>{const c=fixture(savedWithActThree());atStep(c,2);c.enter('couronne-interiorC');return {c,o:c.node(2),guards:c.zone.robots.filter(q=>q.v45Owner===`operation-${ID}-2`)};};
 {const {c,o}=setup();assert(c.city.node(o));assert.equal(c.dialogue.mood,'ACTE IV');
  assert.equal(c.pick(/Approche discrète/),false);assert.match(c.lastAnnouncement,/accroupi/);
  c.crouched=true;assert(c.city.node(o));assert.equal(c.pick(/Approche discrète/),true);c.run();assert.equal(c.record().step,3);assert.equal(c.record().approach,'stealth');assert.equal(c.energy,100);}
 {const {c,o,guards}=setup();c.crouched=true;assert(c.city.node(o));assert.equal(c.pick(/Approche discrète/),true);guards[1].state='combat';guards[1].detect=1;c.run();
  assert.equal(c.record().step,2,'detected mid-channel');assert.match(c.lastAnnouncement,/repéré/);}
 {const {c,o}=setup();c.energy=20;assert(c.city.node(o));assert.equal(c.pick(/Pirater/),false);assert.equal(c.energy,20);
  c.energy=50;assert(c.city.node(o));assert.equal(c.pick(/Pirater/),true);c.run();assert.equal(c.record().step,3);assert.equal(c.record().approach,'hack');assert.equal(c.energy,50-ACT4.HACK_COST);}
 {const {c,o,guards}=setup();assert.equal(c.city.advance(ID,null,{approach:'stealth',channelReady:true}),false,'forged proof');
  guards.slice(1).forEach(q=>q.health=0);assert(c.city.node(o));assert.equal(c.record().step,2);assert.match(c.dialogue.lines[1],/1 garde/);
  guards[0].health=0;assert.equal(c.city.node(o),true);assert.equal(c.record().step,3);assert.equal(c.record().approach,'combat');}
});

test('final choices depend on reputation, read from factions79 when present, else state.reputation',()=>{
 const choose=(rep,factions)=>{const c=fixture(savedWithActThree(),rep);if(factions)c.__SOMA_FACTIONS79__={standing:d=>({district:d,value:factions[d]||0,tier:'neutre'})};atStep(c,3);c.enter('couronne-high');assert(c.city.node(c.node(3)));return c;};
 let c=choose({});assert.deepEqual(plain(c.dialogue.choices.map(x=>x.label)),['Accepter le sursis proposé par la direction','Décider plus tard']);
 assert.equal(c.city.advance(ID,'registre-public',{}),false);
 const proofless=c.record().step;assert.equal(proofless,3);
 c=choose({station:5});assert(c.dialogue.choices.some(x=>/registre/.test(x.label)));
 c=choose({station:5},{station:-3,port:2});assert(!c.dialogue.choices.some(x=>/registre/.test(x.label)),'factions79 wins');assert(c.dialogue.choices.some(x=>/rachat/.test(x.label)));
 c=choose({velours:2});assert(c.dialogue.choices.some(x=>/rachat/.test(x.label)));assert(!c.dialogue.choices.some(x=>/veto/.test(x.label)));
 c=choose({couronne:2});assert.equal(c.pick(/veto/),true);assert.equal(c.record().status,'return');assert.equal(c.record().choice,'veto-d-eveil');
 assert.equal(ACT4.choiceOpen('sursis',()=>-100),true);assert.equal(ACT4.choiceOpen('inconnu',()=>100),false);
});

test('the console pays once and applies the ending reputation once; a reload neither loses progress nor pays again',()=>{
 const c=fixture(savedWithActThree(),{station:2});atStep(c,3);c.enter('couronne-high');assert(c.city.node(c.node(3)));assert.equal(c.pick(/registre/),true);
 assert.equal(c.city.close(ID),false,'remote close refused');
 const reloaded=fixture(new Map(c.storage),{station:2});assert.equal(reloaded.record().status,'return');assert.equal(reloaded.record().choice,'registre-public');
 reloaded.console();assert(reloaded.city.command());assert.equal(reloaded.pick(/Clore le dossier/),true);
 const op=ACT4.OPERATION;assert.equal(reloaded.state.credits,240+op.reward);
 assert.deepEqual(plain(reloaded.state.reputation),{station:5,couronne:0,port:1});// couronne +3 native, -3 ending
 assert.deepEqual(plain(reloaded.record().outcome),{choice:'registre-public',approach:null,reputation:{station:3,couronne:-3,port:1}});
 assert.equal(reloaded.city.close(ID),false);reloaded.console();assert(reloaded.city.command());assert(!reloaded.dialogue.choices.some(x=>/Clore/.test(x.label)));
 assert.equal(reloaded.state.credits,240+op.reward);assert(reloaded.coreSaves>0);
 const again=fixture(new Map(reloaded.storage),{...plain(reloaded.state.reputation)});assert.equal(again.record().paid,true);assert.equal(again.record().status,'done');
 again.console();assert.equal(again.city.close(ID),false);assert.equal(again.state.credits,240);
 reloaded.timers.forEach(f=>f());assert.equal(reloaded.dialogue.mood,'ACTE IV · ÉPILOGUE');
});

test('pure helpers: standing reader shapes and approach verdicts',()=>{
 assert.equal(ACT4.standingValue('port',{__SOMA_FACTIONS79__:{standing:()=>({value:4})}},{reputation:{port:1}}),4);
 assert.equal(ACT4.standingValue('port',{__SOMA_FACTIONS79__:{standing:()=>3}},null),3);
 assert.equal(ACT4.standingValue('port',{},{reputation:{port:-2}}),-2);
 assert.equal(ACT4.standingValue('port',null,null),0);
 const g=(o={})=>({health:100,state:'patrol',detect:0,hostile:false,...o});
 assert.equal(ACT4.approachVerdict('stealth',{guards:[g()],crouched:true}).ok,true);
 assert.equal(ACT4.approachVerdict('stealth',{guards:[g({detect:.6})],crouched:true}).ok,false);
 assert.equal(ACT4.approachVerdict('stealth',{guards:[g({state:'search',health:0})],crouched:true}).ok,true,'downed guard does not alert');
 assert.equal(ACT4.approachVerdict('hack',{guards:[g({state:'search'})],energy:35}).ok,true);
 assert.equal(ACT4.approachVerdict('hack',{guards:[g({state:'combat'})],energy:99}).ok,false);
 assert.equal(ACT4.approachVerdict('combat',{guards:[g({health:0})]}).ok,true);
});

test('KŌSA support: only with a favourable standing, cheaper and shorter hack through the same owners, epilogue variant line',()=>{
 const setup=(kosa,energy=100)=>{const c=fixture(savedWithActThree(),{station:2});
  c.__SOMA_FACTIONS79__={standing:d=>({district:d,value:d==='kosa'?kosa:d==='station'?2:0,tier:'neutre'})};c.energy=energy;
  atStep(c,2);c.enter('couronne-interiorC');return {c,o:c.node(2)};};
 const K=ACT4.KOSA;assert(K.hackCost<ACT4.HACK_COST&&K.hackSeconds<ACT4.HACK_SECONDS);
 // Below the threshold: the three historical approaches only; a forged support proof is refused.
 {const {c,o}=setup(K.min-1);assert(c.city.node(o));assert(!c.dialogue.choices.some(x=>/KŌSA/.test(x.label)));
  assert.equal(c.dialogue.choices.length,3);assert(!c.dialogue.lines.some(l=>/Hikari/.test(l)));
  assert.equal(c.city.advance(ID,null,{approach:'hack',channelReady:true,support:'kosa'}),false,'forged support proof');assert.equal(c.energy,100);
  assert.equal(c.pick(/^Pirater le relais/),true);c.run();assert.equal(c.record().step,3);assert.equal(c.energy,100-ACT4.HACK_COST);assert.equal(c.record().support,undefined);}
 // At the threshold: a fourth choice, the existing ones unchanged.
 {const {c,o}=setup(K.min);assert(c.city.node(o));assert.equal(c.dialogue.choices.length,4);assert(c.dialogue.lines.some(l=>/Passage Hikari/.test(l)));
  assert(c.dialogue.choices.some(x=>/^Approche discrète/.test(x.label))&&c.dialogue.choices.some(x=>/^Pirater le relais · 35/.test(x.label)));
  assert.equal(c.pick(/Soutien KŌSA/),true);c.run(K.hackSeconds-.5);assert.equal(c.record().step,2,'channel still running');c.run(1.2);
  assert.equal(c.record().step,3);assert.equal(c.record().approach,'hack');assert.equal(c.record().support,'kosa');assert.equal(c.energy,100-K.hackCost);
  // Ending and epilogue: same choice set and deltas, one more line.
  c.enter('couronne-high');assert(c.city.node(c.node(3)));assert.equal(c.pick(/registre/),true);
  c.console();assert(c.city.command());assert.equal(c.pick(/Clore le dossier/),true);
  assert.deepEqual(plain(c.record().outcome),{choice:'registre-public',approach:'hack',reputation:{station:3,couronne:-3,port:1},support:'kosa'});
  c.timers.forEach(f=>f());assert.equal(c.dialogue.mood,'ACTE IV · ÉPILOGUE');assert(c.dialogue.lines.includes(K.epilogue));
  assert.equal(c.dialogue.lines.length,ACT4.CHOICE_BY_ID['registre-public'].lines.length+2);}
 // Support with too little charge is refused before any channel; the full hack stays refused too.
 {const {c,o}=setup(K.min,K.hackCost-1);assert(c.city.node(o));assert.equal(c.pick(/Soutien KŌSA/),false);assert.match(c.lastAnnouncement,new RegExp(K.hackCost+' requise'));assert.equal(c.energy,K.hackCost-1);}
 {const {c,o}=setup(K.min,K.hackCost+2);assert(c.city.node(o));assert.equal(c.pick(/^Pirater le relais/),false);assert.equal(c.pick(/Soutien KŌSA/),true);c.run();assert.equal(c.energy,2);}
 // Pure helpers.
 assert.equal(ACT4.supportOpen(()=>K.min),true);assert.equal(ACT4.supportOpen(()=>K.min-1),false);assert.equal(ACT4.supportOpen(()=>undefined),false);
 assert.equal(ACT4.hackCost(null),ACT4.HACK_COST);assert.equal(ACT4.hackCost('kosa'),K.hackCost);
 for(const ch of ACT4.CHOICES){assert.deepEqual(ACT4.epilogueLines(ch.id,null),ch.lines);assert.deepEqual(ACT4.epilogueLines(ch.id,'kosa'),[...ch.lines,K.epilogue]);}
 assert.equal(ACT4.approachVerdict('hack',{guards:[],energy:20,support:'kosa'}).ok,true);assert.equal(ACT4.approachVerdict('hack',{guards:[],energy:20}).ok,false);
});
