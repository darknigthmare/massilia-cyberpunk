'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const I=require('../../src/v79/i18n-runtime.js');
const before=I.status();
require('../../src/v79/i18n-en-scenes.js');
const SCENES=require('../../src/v79/bonds-scenes.js');
const B=require('../../src/v79/bonds-runtime.js');
const SRC=fs.readFileSync(path.join(__dirname,'../../src/v79/i18n-en-scenes.js'),'utf8');
const en=s=>I.translate(s,'en');
const STEPS=['aveu','rdv','nuit','matin'];

/* Every text node a scene can put on screen: [where, French text]. */
function sceneTexts(){
  const out=[];
  for(const [id,c] of Object.entries(SCENES)){
    c.f.forEach((sc,i)=>{out.push([`${id}.f${i}.t`,sc.t]);sc.p.forEach((p,j)=>out.push([`${id}.f${i}.p${j}`,p]));});
    for(const k of STEPS){out.push([`${id}.r.${k}.t`,c.r[k].t]);c.r[k].p.forEach((p,j)=>out.push([`${id}.r.${k}.p${j}`,p]));}
    c.r.intime.forEach((p,j)=>out.push([`${id}.r.intime${j}`,p]));
    c.r.tendre.forEach((p,j)=>out.push([`${id}.r.tendre${j}`,p]));
    for(const k of ['refus','retrait','limite'])out.push([`${id}.r.${k}`,c.r[k]]);
    out.push([`${id}.adieu`,c.adieu]);
  }
  return out;
}
const FRENCH=/[«»]| [:;!?](?= |$)|(?:^|[\s(“‘])(?:le|la|les|des|du|une|est|et|au|aux|pour|avec|sur|dans|ou|vous|votre|qui|que|je|tu|il|elle|ne|pas)(?=[\s,.)]|$)/i;

/* Real places and names of the fiction that keep their French form inside the English text. */
const KEEP=['place de la Joliette','Refuge des Noms','quai de la Major','Docks de Velours','Maison d’If','Château d’If','rue Grignan','Belle de Mai'];
const residue=s=>{let t=en(s);for(const k of KEEP)t=t.split(k).join('§');return FRENCH.test(t);};

test('the module registers exact entries and no pattern',()=>{
  const now=I.status();
  assert.ok(now.entries-before.entries>=1250,'entries '+(now.entries-before.entries));
  assert.equal(now.patterns-before.patterns,0,'scene texts are whole nodes: no pattern is needed');
  assert.match(SRC,/I\.register\('en',\{[\s\S]*\},\[\]\);/);
});

test('build hooks and forbidden sequences are absent',()=>{
  for(const bad of ['</script','function interact(','function nearest(','function announce(','id="pause"','const V29_DATA='])
    assert.equal(SRC.toLowerCase().includes(bad.toLowerCase()),false,bad);
});

test('no entry of the literal dictionary equals its key or is given twice',()=>{
  const seen=new Set();let n=0;
  for(const m of SRC.matchAll(/^ {4}'((?:[^'\\]|\\.)*)':'((?:[^'\\]|\\.)*)',$/gm)){
    assert.notEqual(m[1],m[2],m[1]);assert.equal(seen.has(m[1]),false,'duplicate key '+m[1]);seen.add(m[1]);n++;}
  assert.equal(n,I.status().entries-before.entries,'every literal line is registered');
});

test('coverage: every scene text exported by bonds-scenes.js is translated',()=>{
  const all=sceneTexts();
  assert.equal(Object.keys(SCENES).length,20);
  assert.equal(all.filter(([w])=>/\.t$/.test(w)).length,180,'180 scenes');
  const missing=all.filter(([,s])=>typeof s!=='string'||!s||en(s)===s).map(([w])=>w);
  assert.deepEqual(missing,[],'scene texts without an English entry');
  const french=all.filter(([,s])=>residue(s)).map(([w,s])=>w+'  =>  '+en(s));
  assert.deepEqual(french,[],'French left after translation');
});

test('English typography: curly quotes, quotes balanced, no straight quote',()=>{
  for(const [w,s] of sceneTexts()){const t=en(s);
    assert.equal((t.match(/“/g)||[]).length,(t.match(/”/g)||[]).length,w);
    assert.equal(/["']/.test(t),false,w);
    assert.equal(s.includes('«'),t.includes('“'),w);}
});

test('the paragraphs the runtime shows for the night scene are covered in both modes',()=>{
  for(const id of Object.keys(SCENES))for(const adult of [true,false]){
    const lines=B.nightParagraphs?B.nightParagraphs(id,adult):(adult?SCENES[id].r.intime:SCENES[id].r.tendre);
    for(const p of lines.filter(p=>p!==B.T.romAdultOff))assert.notEqual(en(p),p,id+' '+adult);}
});

test('lines of the runtime that quote a scene title (interpolated labels and Codex)',()=>{
  const T=B.T;
  for(const [id,c] of Object.entries(SCENES)){
    c.f.forEach((sc,i)=>{
      const label=T.friendChoice(i+1,sc.t),out=en(label);
      assert.notEqual(out,label,label);assert.equal(/[«»]/.test(out),false,out);
      assert.ok(out.endsWith(`(scene ${i+1}/5)`),out);
      const codex=`${T.codexNext} : « ${sc.t} »`;
      assert.notEqual(en(codex),codex,codex);assert.equal(/[«»]| :/.test(en(codex)),false,en(codex));
    });
    for(const [fn,k] of [[T.romDate,'rdv'],[T.romNight,'nuit'],[T.romMorning,'matin']]){
      const label=fn(c.r[k].t),out=en(label);
      assert.notEqual(out,label,label);assert.equal(/[«»]/.test(out),false,out);
      assert.ok(out.endsWith('”'),out);}
  }
  assert.equal(en(T.friendChoice(5,SCENES.P01.f[4].t)),'Spend some time — “Lashed down” (scene 5/5)');
  assert.equal(en(T.romDate(SCENES.P03.r.rdv.t)),'Go on the date — “At anchor off the islands”');
  assert.equal(en(T.romNight(SCENES.P02.r.nuit.t)),'Spend the evening together — “Upstairs”');
  assert.equal(en(T.romMorning(SCENES.P09.r.matin.t)),'The morning after — “Bare-faced”');
  assert.equal(en(`${T.codexNext} : « ${SCENES.P17.f[4].t} »`),'Next scene: “The rain of 2143”');
});

test('real translations taken from the scenes',()=>{
  const S=SCENES;
  const cases=[
    [S.P01.f[0].t,'The four o’clock break'],
    [S.P01.f[4].t,'Lashed down'],
    [S.P02.f[4].p[0],'He painted the sign himself, by hand, the letters a little crooked: FREE WORKSHOP — WE FIX, WE EXPLAIN.'],
    [S.P03.f[4].p[0],'The shuttle has been repainted. On the bow, in white letters still wet: WILLING.'],
    [S.P04.r.aveu.t,'Declaration'],
    [S.P05.f[0].t,'Off the record'],
    [S.P06.f[3].p[3],'He gives one of his rare smiles. “I’ve never given that to anyone. It’s a security flaw. You’re my security flaw.”'],
    [S.P07.f[0].t,'Decompression stop'],
    [S.P08.f[2].p[3],'“She’d have torn my eyes out if I’d emptied that tank. That’s what I tell myself. Some days, it’s enough.”'],
    [S.P09.r.limite,'“You wanted me to sell my face again.” She gets up. “Then you’re like them. I don’t let into my home someone who sees me as stock. For the two of us: curtain.”'],
    [S.P10.r.tendre[0],'You say yes. He smiles, switches off the bedside lamp, and a night train passes beneath the skylight. What follows needs no file.'],
    [S.P11.r.matin.t,'Matins'],
    [S.P12.r.refus,'“Ah. Yeah. OK.” He laughs, a little too loudly, then settles. “No, but really, OK. Thanks for saying it kindly.” He gets back in the saddle. “I’m coming by tomorrow. You’re part of the round, I told you, there’s no unsubscribing.”'],
    [S.P13.r.aveu.t,'Conflict of interest'],
    [S.P14.f[2].p[2],'“I said no and went in. I got four out.” He is silent for a long time. “The fifth was eleven. His name was Bilal.”'],
    [S.P15.adieu,'Lou Ferrage handed back her union mandate and shipped out for the yards at Saint-Nazaire. On the guardrail at the end of the mole, arc-welded: “I force no one. No one forces me. Hold fast. — L.F.”'],
    [S.P16.r.retrait,'“You’re revoking.” She sets her glass down with care. “The clause was provided for, and I wrote it to be used.” A brief silence. “I won’t say it’s painless. I’ll say article one applies, and the other two as well.”'],
    [S.P17.f[4].t,'The rain of 2143'],
    [S.P18.f[4].p[1],'The witness has spoken. Of their own free will, one morning, without being asked. Nadia tells you about it, and her voice, for once, is not even.'],
    [S.P19.r.refus,'He nods, once. “Received.” There is neither hardness nor reproach. “Thank you for being straight.” He puts his cap back on. “It changes nothing else. You still make eight. Coffee at two.”'],
    [S.P20.adieu,'Anaïs Crau left the cabinet key with the cooperative and joined a free-relay collective in the Cévennes. On the school roof the string of lights still spells out a message: “I don’t sell the light. I don’t stay where I’m threatened. Switch it back on without me.”']
  ];
  for(const [fr,want] of cases)assert.equal(en(fr),want);
  // surrounding spaces are kept (the Codex prints the farewell after a space)
  assert.equal(en(' '+S.P01.adieu),' '+en(S.P01.adieu));
});

test('a line made of segments is translated segment by segment',()=>{
  const S=SCENES;
  assert.equal(en(`${S.P01.f[0].t} · ${S.P01.f[1].t}`),'The four o’clock break · The shelf mark');
  assert.equal(en(S.P06.r.tendre.join('\n')),en(S.P06.r.tendre[0])+'\n'+en(S.P06.r.tendre[1]));
  assert.equal(I.translate(S.P01.f[0].p[0],'fr'),S.P01.f[0].p[0],'French stays byte-identical');
});

test('the protagonist stays ungendered in English',()=>{
  // The player is always “you”: no scene text may call the protagonist he/she outside the characters’ own lines.
  for(const [w,s] of sceneTexts()){const t=en(s);
    assert.equal(/\byou(?:r)? (?:man|woman|boyfriend|girlfriend|husband|wife)\b/i.test(t),false,w);
    assert.equal(/\b(?:sir|madam|mister|miss)\b/i.test(t),false,w);}
});

test('every French scene title is unique, so each has its own English title',()=>{
  const titles=sceneTexts().filter(([w])=>/\.t$/.test(w)).map(([,s])=>s);
  assert.deepEqual([...new Set(titles.filter((t,i)=>titles.indexOf(t)!==i))],[]);
  assert.equal(en(B.T.friendChoice(2,'La carte')),'Spend some time — “The chart” (scene 2/5)');
  assert.equal(en(B.T.friendChoice(4,'La carte syndicale')),'Spend some time — “The union card” (scene 4/5)');
});
