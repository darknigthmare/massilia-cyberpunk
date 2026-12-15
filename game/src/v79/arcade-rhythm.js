/* SOMA v79 arcade — moteur de rythme commun du Passage Hikari (bible lot 09).
 * Chart {id, song, bpm, tempo, offset, difficulty, notes:[{time, beat, lane, type, dur, to, big}], controller}.
 * Horloge maîtresse : AudioContext.currentTime (repli horloge système si l'audio est bloqué).
 * Fenêtres Perfect ±35 / Great ±75 / Good ±120 ms ; score /1 000 000 pondéré 1 / 0,7 / 0,3 / 0 ;
 * combo séparé ; une note longue (hold/slide/roll) produit UN seul jugement final.
 * Musique originale synthétisée en WebAudio : aucun fichier audio, aucune reprise.
 * Les fonctions pures sont exportées pour Node ; le DOM n'est touché que par le shell (arcade-runtime). */
(function(root){
  'use strict';
  const WINDOWS=Object.freeze({perfect:.035,great:.075,good:.12});
  const WEIGHTS=Object.freeze({perfect:1,great:.7,good:.3,miss:0});
  const ORDER=['miss','good','great','perfect'];
  const LABELS=Object.freeze({perfect:'PARFAIT',great:'SUPER',good:'BIEN',miss:'RATÉ'});
  const DIFFICULTIES=Object.freeze(['initiation','normal','expert','master']);
  const DIFF_LABELS=Object.freeze({initiation:'Initiation',normal:'Normal',expert:'Expert',master:'Master'});
  const TYPES=Object.freeze(['tap','hold','slide','roll','gesture']);
  const BIG_WINDOW=.05;
  const CLEAR_SCORE=700000;

  function judge(delta,w=WINDOWS){
    const a=Math.abs(delta);
    return a<=w.perfect?'perfect':a<=w.great?'great':a<=w.good?'good':null;
  }
  function worse(a,b){return ORDER.indexOf(a)<=ORDER.indexOf(b)?a:b;}
  function downgrade(j){return j==='perfect'?'great':j==='great'?'good':j;}
  function rankFor(score){return score>=950000?'S':score>=900000?'A':score>=800000?'B':score>=700000?'C':'D';}

  // Deterministic PRNG (mulberry32) seeded by a string hash.
  function hash(text){let h=2166136261>>>0;for(const ch of String(text)){h^=ch.codePointAt(0);h=Math.imul(h,16777619)>>>0;}return h>>>0;}
  function rng(seed){let a=(typeof seed==='number'?seed:hash(seed))>>>0;
    return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}

  // Tempo map: [{beat, bpm}] sorted, first at beat 0.
  function beatToTime(tempo,beat){
    let t=0;
    for(let i=0;i<tempo.length;i++){
      const s=tempo[i],end=i+1<tempo.length?tempo[i+1].beat:Infinity;
      if(beat<=end){return t+(beat-s.beat)*60/s.bpm;}
      t+=(end-s.beat)*60/s.bpm;
    }
    return t;
  }
  function timeToBeat(tempo,time){
    let t=0;
    for(let i=0;i<tempo.length;i++){
      const s=tempo[i],end=i+1<tempo.length?tempo[i+1].beat:Infinity,span=(end-s.beat)*60/s.bpm;
      if(time<=t+span)return s.beat+(time-t)*s.bpm/60;
      t+=span;
    }
    return 0;
  }

  // ---------------------------------------------------------------------------
  // Morceaux originaux (titres de la bible lot 11). Motifs 16 pas par mesure.
  // Parties : k kick/grosse caisse, s caisse claire, h charleston, p percussion,
  // b basse, l mélodie, c accords. Les sections « fill » finissent par un roulement.
  const SCALES={minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],mixo:[0,2,4,5,7,9,10],major:[0,2,4,5,7,9,11],
    penta:[0,3,5,7,10]};
  const SONGS=Object.freeze([
    {id:'mistral-140',title:'Mistral 140',style:'J-core et électro méditerranéenne',bpm:140,
     tempo:[{beat:0,bpm:140},{beat:96,bpm:148}],offset:1.6,root:57,scale:'minor',chords:[0,5,3,4],
     drum:'synth',leadVoice:'lead',lead:'arp',
     pat:{k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...x.',p:'x..x..x...x..x..',b:'..x...x...x...xx',l:'x.x.x.x.x.x.x.x.',c:'x...............'},
     sections:[{bars:4,parts:'hc'},{bars:4,parts:'khbc',fill:true},{bars:8,parts:'kshpbl'},{bars:4,parts:'shc',fill:true},
       {bars:4,parts:'kshpblc'},{bars:4,parts:'kshpbl',fill:true},{bars:4,parts:'kshpblc',fill:true}]},
    {id:'docks-en-syncope',title:'Docks en Syncope',style:'hip-hop marseillais et breakbeat',bpm:124,
     tempo:[{beat:0,bpm:124}],offset:1.5,root:50,scale:'dorian',chords:[0,3,4,6],
     drum:'synth',leadVoice:'stab',lead:'stab',
     pat:{k:'x......x..x.....',s:'....x.......x..x',h:'x.x.x.x.x.x.x.x.',p:'...x.....x....x.',b:'x.....x..x....x.',l:'..x....x...x..x.',c:'x.......x.......'},
     sections:[{bars:4,parts:'kbh'},{bars:4,parts:'kshbl',fill:true},{bars:8,parts:'kshpblc'},{bars:4,parts:'kshc',fill:true},
       {bars:8,parts:'kshpbl',fill:true}]},
    {id:'tambour-de-sel',title:'Tambour de Sel',style:'percussions provençales réinterprétées',bpm:112,
     tempo:[{beat:0,bpm:112},{beat:64,bpm:120}],offset:1.6,root:62,scale:'mixo',chords:[0,4,3,0],
     drum:'tambourin',leadVoice:'fife',lead:'mel',
     pat:{k:'x...x..xx...x...',s:'..x...x...x.x.x.',h:'x.xxx.xxx.xxx.xx',p:'x.......x..x....',b:'x...............',l:'x..x..x.x...x.x.',c:'x.......x.......'},
     sections:[{bars:4,parts:'kp'},{bars:4,parts:'kshb',fill:true},{bars:8,parts:'kshpbl'},{bars:4,parts:'kspc',fill:true},
       {bars:8,parts:'kshpblc',fill:true}]},
    {id:'accordeon-neon',title:'Accordéon Néon',style:'musette électronique et city pop',bpm:132,
     tempo:[{beat:0,bpm:132}],offset:1.5,root:55,scale:'major',chords:[0,5,3,4],
     drum:'synth',leadVoice:'accordion',lead:'mel',
     pat:{k:'x.......x.......',s:'....x.......x...',h:'..x...x...x...x.',p:'....x..x....x..x',b:'x.......x.......',l:'x..xx.x.x..x..x.',c:'....x.......x...'},
     sections:[{bars:4,parts:'bc'},{bars:4,parts:'kbcl',fill:true},{bars:8,parts:'kshbcl'},{bars:4,parts:'kspc',fill:true},
       {bars:8,parts:'kshpbcl',fill:true}]}
  ].map(s=>Object.freeze(s)));
  const SONG_BY_ID=Object.freeze(Object.fromEntries(SONGS.map(s=>[s.id,s])));

  const composeCache=new Map();
  function composeSong(song){
    if(typeof song==='string')song=SONG_BY_ID[song];
    if(!song)throw new Error('Morceau inconnu');
    if(composeCache.has(song.id))return composeCache.get(song.id);
    const r=rng('song|'+song.id),scale=SCALES[song.scale],events=[];
    const deg=(d,oct=0)=>song.root+12*(oct+Math.floor(d/scale.length))+scale[((d%scale.length)+scale.length)%scale.length];
    let bar=0;const sections=[];
    for(const sec of song.sections){
      const start=bar*4;sections.push({start,end:(bar+sec.bars)*4,fill:!!sec.fill,parts:sec.parts});
      let motif=null;
      for(let b=0;b<sec.bars;b++,bar++){
        const chord=song.chords[bar%song.chords.length],base=bar*4,last=b===sec.bars-1;
        if(b%2===0||!motif){motif=[];let d=chord+Math.floor(r()*3);
          for(let i=0;i<16;i++){d+=[-1,1,2,-2,0][Math.floor(r()*5)];d=Math.max(chord-2,Math.min(chord+7,d));motif.push(d);}}
        for(let i=0;i<16;i++){
          const beat=base+i/4,fillZone=sec.fill&&last&&i>=8;
          const on=k=>sec.parts.includes(k)&&song.pat[k][i]==='x';
          if(on('k')&&!fillZone)events.push({beat,inst:song.drum==='tambourin'?'taiko':'kick',pitch:36,dur:.25,vel:1});
          if(on('s')&&!fillZone)events.push({beat,inst:song.drum==='tambourin'?'rim':'snare',pitch:38,dur:.25,vel:.8});
          if(on('h'))events.push({beat,inst:song.drum==='tambourin'?'jingle':'hat',pitch:42,dur:.12,vel:i%4===0?.55:.35});
          if(on('p')&&!fillZone)events.push({beat,inst:'perc',pitch:45+(i%3)*2,dur:.2,vel:.6});
          if(fillZone&&i%1===0)events.push({beat,inst:'roll',pitch:40,dur:.25,vel:.5+.06*(i-8),fill:true});
          if(on('b'))events.push({beat,inst:'bass',pitch:deg(chord,-1)+(song.leadVoice==='accordion'&&i===8?7:0),dur:song.pat.b.indexOf('x',i+1)>i?Math.min(1,(song.pat.b.indexOf('x',i+1)-i)/4):.5,vel:.8});
          if(on('c'))events.push({beat,inst:song.leadVoice==='accordion'?'accordion':'pad',chord:[deg(chord),deg(chord+2),deg(chord+4)],pitch:deg(chord),dur:song.leadVoice==='accordion'?.5:4,vel:.45});
          const susBar=sec.parts.includes('l')&&b%2===1&&!fillZone;
          if(susBar&&i===8)events.push({beat,inst:song.leadVoice==='stab'?'lead':song.leadVoice,pitch:deg(chord+4,song.leadVoice==='fife'?1:0),dur:2,vel:.6,sus:true});
          if(on('l')&&!fillZone&&!(susBar&&i>=8)){
            let dur=.25;
            if(song.lead==='mel'){const next=song.pat.l.indexOf('x',i+1);dur=next<0?(16-i)/4:(next-i)/4;}
            if(song.lead==='stab')dur=.25;
            if(song.lead==='arp'){const arp=[0,2,4,7,4,2];events.push({beat,inst:'lead',pitch:deg(chord+arp[(i/2)%arp.length|0],1),dur:.2,vel:.5,arp:true});}
            else events.push({beat,inst:song.leadVoice,pitch:deg(motif[i],song.leadVoice==='fife'?1:0),dur,vel:.6});
          }
        }
      }
    }
    const tempo=song.tempo,totalBeats=bar*4;
    for(const e of events){e.time=song.offset+beatToTime(tempo,e.beat);e.durSec=beatToTime(tempo,e.beat+e.dur)-beatToTime(tempo,e.beat);}
    events.sort((a,b)=>a.beat-b.beat||a.inst.localeCompare(b.inst));
    const out=Object.freeze({song:song.id,events,sections,totalBeats,duration:song.offset+beatToTime(tempo,totalBeats)+1.5});
    composeCache.set(song.id,out);return out;
  }

  // ---------------------------------------------------------------------------
  // Contrôleurs (bornes) et génération déterministe des charts.
  const CONTROLLERS=Object.freeze({
    doko:{lanes:2,laneNames:['centre','bord'],label:'deux grands tambours : centre et bord'},
    step:{lanes:4,laneNames:['←','↓','↑','→'],label:'tapis lumineux quatre flèches'},
    orbit:{lanes:8,laneNames:['N','NE','E','SE','S','SO','O','NO'],label:'anneau de huit boutons'}
  });
  const DIFF=Object.freeze({
    initiation:{grid:1,gap:.99,perc:0,rollRate:4,level:1,big:false,holdMin:2,doubles:false},
    normal:{grid:2,gap:.49,perc:0,rollRate:5,level:4,big:true,holdMin:2,doubles:false},
    expert:{grid:4,gap:.24,perc:.45,rollRate:6,level:7,big:true,holdMin:1,doubles:true},
    master:{grid:4,gap:.24,perc:.9,rollRate:8,level:10,big:true,holdMin:1,doubles:true}
  });
  const onGrid=(beat,grid)=>Math.abs(beat*grid-Math.round(beat*grid))<1e-6;

  function makeChart(songId,controller,difficulty){
    const song=SONG_BY_ID[songId],ctl=CONTROLLERS[controller],D=DIFF[difficulty];
    if(!song||!ctl||!D)throw new Error('Chart inconnu');
    const comp=composeSong(song),r=rng(`chart|${songId}|${controller}|${difficulty}`);
    const T=b=>song.offset+beatToTime(song.tempo,b);
    const steps=new Map();
    for(const e of comp.events){const key=Math.round(e.beat*4);if(!steps.has(key))steps.set(key,[]);steps.get(key).push(e);}
    const keys=[...steps.keys()].sort((a,b)=>a-b);
    const notes=[];const sectionAt=b=>comp.sections.find(s=>b>=s.start&&b<s.end);
    const busy=new Array(ctl.lanes).fill(-1);let last=-99,alt=0;
    const push=(n)=>{n.time=T(n.beat);if(n.dur){n.end=T(n.beat+n.dur);}notes.push(n);};
    // Roulements : fin des sections « fill » (initiation : seulement le dernier).
    const rolls=[];
    if(controller==='doko'){
      const fills=comp.sections.filter(s=>s.fill);
      for(const s of (difficulty==='initiation'?fills.slice(-1):fills)){
        const len=difficulty==='master'?2:difficulty==='expert'?1.75:1.5;rolls.push({beat:s.end-len,dur:len-.25});
      }
    }
    for(const key of keys){
      const beat=key/4,evs=steps.get(key);
      if(!onGrid(beat,D.grid))continue;
      if(rolls.some(x=>beat>=x.beat-.5&&beat<=x.beat+x.dur+.25))continue;
      const has=i=>evs.find(e=>e.inst===i);
      const kick=has('kick')||has('taiko'),snare=has('snare')||has('rim'),perc=has('perc'),lead=evs.find(e=>e.sus)||evs.find(e=>['lead','stab','fife','accordion'].includes(e.inst)&&!e.arp)||has('lead');
      const sec=sectionAt(beat),down=sec&&Math.abs(beat-sec.start)<1e-6;
      let cands=[];
      if(controller==='doko'){
        if(kick)cands.push({lane:0,big:D.big&&(difficulty==='normal'?down&&sec.parts.includes('l'):Math.abs(beat%8)<1e-6&&sec.parts.includes('k'))});
        else if(snare)cands.push({lane:1});
        else if(perc&&r()<D.perc)cands.push({lane:r()<.5?0:1});
        else if(lead&&difficulty==='master'&&r()<.35)cands.push({lane:lead.pitch%2});
      }else if(controller==='step'){
        if(lead&&lead.dur>=D.holdMin&&!(difficulty==='initiation'&&r()<.5)){
          const lane=((lead.pitch%12)+12)%4;cands.push({lane,type:'hold',dur:Math.min(lead.dur,4)-.25});
        }else{
          if(kick)cands.push({lane:alt%2?3:0});
          if(snare&&(cands.length===0||(D.doubles&&down)))cands.push({lane:alt%2?1:2});
          if(!cands.length&&lead)cands.push({lane:((lead.pitch%12)+12)%4});
          if(!cands.length&&perc&&r()<D.perc)cands.push({lane:Math.floor(r()*4)});
          if(cands.length===2&&!D.doubles)cands.length=1;
        }
      }else{
        if(lead&&lead.dur>=1.5&&difficulty!=='initiation'){
          const from=((lead.pitch%8)+8)%8,dir=r()<.5?1:-1,k=2+Math.floor(r()*2);
          cands.push({lane:from,type:'slide',to:(from+dir*k+8)%8,dur:Math.min(lead.dur,3)-.25});
        }else{
          if(kick)cands.push({lane:Math.floor(beat/4)%2?4:0});
          if(snare&&(cands.length===0||(D.doubles&&down)))cands.push({lane:Math.floor(beat/4)%2?6:2});
          if(!cands.length&&lead)cands.push({lane:((lead.pitch%8)+8)%8});
          if(!cands.length&&perc&&r()<D.perc)cands.push({lane:Math.floor(r()*8)});
          if(cands.length===2&&!D.doubles)cands.length=1;
          const pad=evs.find(e=>e.inst==='pad');
          if(pad&&D.doubles&&cands.length===1&&r()<.5)cands[0]={lane:cands[0].lane,type:'hold',dur:1.75};
        }
      }
      if(!cands.length)continue;
      if(beat-last<D.gap-1e-6)continue;
      let placed=false;
      for(const c of cands){
        const lanesUsed=[c.lane,...(c.to!=null?[c.to]:[])];
        if(lanesUsed.some(l=>busy[l]>beat-1e-6))continue;
        if((difficulty==='initiation'||difficulty==='normal')&&busy.some(b=>b>beat-1e-6))continue;
        const n={beat,lane:c.lane,type:c.type||'tap'};
        if(c.big)n.big=true;
        if(c.type==='hold'||c.type==='slide'){n.dur=c.dur;for(const l of lanesUsed)busy[l]=beat+c.dur+.25;}
        if(c.to!=null)n.to=c.to;
        push(n);placed=true;
      }
      if(placed){last=beat;alt++;}
    }
    for(const x of rolls){
      const n={beat:x.beat,lane:-1,type:'roll',dur:x.dur};push(n);
      n.need=Math.max(3,Math.ceil((n.end-n.time)*D.rollRate));
    }
    notes.sort((a,b)=>a.time-b.time||a.lane-b.lane);
    notes.forEach((n,i)=>{n.id=i;n.time=+n.time.toFixed(4);if(n.end!=null)n.end=+n.end.toFixed(4);});
    const chart={id:`${songId}.${controller}.${difficulty}`,song:songId,title:song.title,bpm:song.bpm,tempo:song.tempo.map(t=>({...t})),
      offset:song.offset,difficulty,level:D.level+Math.min(2,Math.floor(notes.length/(comp.duration*2.2))),controller,
      lanes:ctl.lanes,duration:+comp.duration.toFixed(3),notes};
    return chart;
  }
  const chartCache=new Map();
  function chart(songId,controller,difficulty){
    const k=`${songId}.${controller}.${difficulty}`;
    if(!chartCache.has(k))chartCache.set(k,Object.freeze(makeChart(songId,controller,difficulty)));
    return chartCache.get(k);
  }
  function validateChart(c){
    const errors=[];
    if(!c||typeof c.id!=='string')return ['id'];
    if(!SONG_BY_ID[c.song])errors.push('song');
    if(!DIFFICULTIES.includes(c.difficulty))errors.push('difficulty');
    if(!CONTROLLERS[c.controller])errors.push('controller');
    if(!Array.isArray(c.tempo)||!c.tempo.length||c.tempo[0].beat!==0||c.tempo.some(t=>!(t.bpm>30&&t.bpm<400)))errors.push('tempo');
    let prev=-1;const seen=new Set();
    for(const n of c.notes||[]){
      if(!TYPES.includes(n.type))errors.push('type:'+n.id);
      if(!(n.time>=c.offset-1e-6)||n.time<prev)errors.push('time:'+n.id);
      prev=n.time;
      if(n.type!=='roll'&&!(Number.isInteger(n.lane)&&n.lane>=0&&n.lane<c.lanes))errors.push('lane:'+n.id);
      if(['hold','slide','roll'].includes(n.type)&&!(n.end>n.time))errors.push('dur:'+n.id);
      if(n.type==='slide'&&!(Number.isInteger(n.to)&&n.to!==n.lane))errors.push('to:'+n.id);
      const k=n.lane+'@'+n.time;if(n.type!=='roll'&&seen.has(k))errors.push('dup:'+n.id);seen.add(k);
      if(n.time>c.duration)errors.push('after-end:'+n.id);
    }
    if(!(c.notes||[]).length)errors.push('empty');
    return errors;
  }

  // ---------------------------------------------------------------------------
  // Session de jugement (pure) : press/release/update avec des temps de morceau en secondes.
  class RhythmSession{
    constructor(c,{windows=WINDOWS,bigWindow=BIG_WINDOW}={}){
      this.chart=c;this.w=windows;this.bigWindow=bigWindow;
      this.notes=c.notes.map(n=>({...n,state:'pending',head:null,tail:null,judgement:null,hits:0,firstAt:null,firstKey:null}));
      this.counts={perfect:0,great:0,good:0,miss:0};this.combo=0;this.maxCombo=0;this.weight=0;this.judged=0;
      this.cursor=0;this.events=[];
    }
    finalize(n,j,t){
      if(n.state==='done')return null;
      n.state='done';n.judgement=j;this.counts[j]++;this.judged++;this.weight+=WEIGHTS[j];
      if(j==='miss')this.combo=0;else{this.combo++;this.maxCombo=Math.max(this.maxCombo,this.combo);}
      const ev={note:n.id,lane:n.lane,type:n.type,judgement:j,t};this.events.push(ev);if(this.events.length>64)this.events.shift();
      return ev;
    }
    window(t){
      while(this.cursor<this.notes.length&&this.notes[this.cursor].state==='done')this.cursor++;
      const out=[];
      for(let i=this.cursor;i<this.notes.length;i++){const n=this.notes[i];if(n.time>t+this.w.good)break;out.push(n);}
      return out;
    }
    press(lane,t,key='k'){
      // 1. Roulement actif : chaque frappe compte (n'importe quelle zone du tambour).
      for(const n of this.notes){
        if(n.type==='roll'&&n.state!=='done'&&t>=n.time-this.w.good&&t<=n.end+.02){n.hits++;n.state='rolling';return {roll:true,hits:n.hits,need:n.need};}
        if(n.time>t+1)break;
      }
      // 2. Seconde frappe d'une note double.
      for(const n of this.notes){
        if(n.state==='awaitDouble'&&n.lane===lane&&n.firstKey!==key&&t-n.firstAt<=this.bigWindow)return this.finalize(n,n.head,t);
      }
      // 3. Fin de glissé (slide) ou nouvelle note : la plus proche dans le temps.
      let best=null,bestD=Infinity,kind=null;
      for(const n of this.notes){
        if(n.state==='sliding'&&n.to===lane){const d=Math.abs(t-n.end);if(d<=this.w.good&&d<bestD){best=n;bestD=d;kind='tail';}}
      }
      for(const n of this.window(t)){
        if(n.state!=='pending'||n.lane!==lane||n.type==='roll')continue;
        const d=Math.abs(t-n.time);if(d<=this.w.good&&d<bestD){best=n;bestD=d;kind='head';}
      }
      if(!best)return null;
      if(kind==='tail'){best.tail=judge(t-best.end,this.w);return this.finalize(best,worse(best.head,best.tail),t);}
      const j=judge(t-best.time,this.w);best.head=j;
      if(best.type==='hold'){best.state='holding';return {head:j,note:best.id,hold:true};}
      if(best.type==='slide'){best.state='sliding';return {head:j,note:best.id,slide:true};}
      if(best.big){best.state='awaitDouble';best.firstAt=t;best.firstKey=key;return {head:j,note:best.id,big:true};}
      return this.finalize(best,j,t);
    }
    release(lane,t){
      for(const n of this.notes){
        if(n.state==='holding'&&n.lane===lane){
          const early=n.end-t;n.tail=early<=this.w.perfect?'perfect':(judge(early,this.w)||'miss');
          return this.finalize(n,worse(n.head,n.tail),t);
        }
      }
      return null;
    }
    update(t){
      const out=[];
      for(const n of this.notes){
        if(n.state==='done')continue;
        if(n.time>t+1)break;
        if(n.state==='pending'&&n.type!=='roll'&&t>n.time+this.w.good)out.push(this.finalize(n,'miss',t));
        else if(n.state==='awaitDouble'&&t-n.firstAt>this.bigWindow)out.push(this.finalize(n,downgrade(n.head),t));
        else if(n.state==='holding'&&t>=n.end){n.tail='perfect';out.push(this.finalize(n,n.head,t));}
        else if(n.state==='sliding'&&t>n.end+this.w.good){n.tail='miss';out.push(this.finalize(n,'miss',t));}
        else if(n.type==='roll'&&t>n.end+.02){
          const ratio=n.hits/n.need;out.push(this.finalize(n,ratio>=1?'perfect':ratio>=.7?'great':ratio>=.3?'good':'miss',t));
        }
      }
      return out.filter(Boolean);
    }
    get done(){return this.judged>=this.notes.length;}
    score(){return this.notes.length?Math.round(1e6*this.weight/this.notes.length):0;}
    accuracy(){return this.judged?this.weight/this.judged:0;}
    result(){const score=this.score();
      return {score,rank:rankFor(score),completed:this.done&&score>=CLEAR_SCORE,combo:this.maxCombo,
        accuracy:+this.accuracy().toFixed(4),counts:{...this.counts},notes:this.notes.length};}
  }

  // ---------------------------------------------------------------------------
  // Synthèse WebAudio (navigateur seulement).
  const midi=m=>440*Math.pow(2,(m-69)/12);
  function createSynth(ctx,dest){
    const noise=ctx.createBuffer(1,ctx.sampleRate*.5|0,ctx.sampleRate),d=noise.getChannelData(0),nr=rng('noise');
    for(let i=0;i<d.length;i++)d[i]=nr()*2-1;
    function env(g,t,a,peak,decay,sustain=0,hold=0){g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);
      if(hold>0){g.gain.setValueAtTime(peak*Math.max(sustain,.0001),t+a+decay);g.gain.setValueAtTime(peak*Math.max(sustain,.0001),t+a+decay+hold);}
      g.gain.exponentialRampToValueAtTime(0.0001,t+a+decay+hold+.02);}
    function osc(type,f,t,len,gain,filter){
      const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
      let node=o;if(filter){const fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.value=filter;o.connect(fl);node=fl;}
      node.connect(g);g.connect(dest);o.start(t);o.stop(t+len+.05);return {o,g};
    }
    function noiseHit(t,len,gain,type,freq){
      const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;f.type=type;f.frequency.value=freq;
      s.connect(f);f.connect(g);g.connect(dest);env(g,t,.002,gain,len);s.start(t);s.stop(t+len+.05);
    }
    return function play(e,t){
      const v=e.vel||.5,len=Math.max(.05,e.durSec||.1);
      switch(e.inst){
        case 'kick':{const {o,g}=osc('sine',150,t,.35,0);o.frequency.exponentialRampToValueAtTime(42,t+.12);env(g,t,.003,.9*v,.3);break;}
        case 'taiko':{const {o,g}=osc('sine',110,t,.5,0);o.frequency.exponentialRampToValueAtTime(55,t+.25);env(g,t,.004,.9*v,.45);noiseHit(t,.06,.25*v,'lowpass',900);break;}
        case 'snare':noiseHit(t,.16,.5*v,'bandpass',1800);{const {g}=osc('triangle',190,t,.1,0);env(g,t,.002,.3*v,.08);}break;
        case 'rim':{const {g}=osc('square',820,t,.05,0,2400);env(g,t,.001,.25*v,.04);noiseHit(t,.05,.25*v,'highpass',2500);break;}
        case 'hat':noiseHit(t,.05,.22*v,'highpass',7000);break;
        case 'jingle':noiseHit(t,.09,.18*v,'bandpass',8000);break;
        case 'perc':{const {o,g}=osc('sine',midi(e.pitch+24),t,.2,0);o.frequency.exponentialRampToValueAtTime(midi(e.pitch+12),t+.15);env(g,t,.002,.35*v,.16);break;}
        case 'roll':{const {o,g}=osc('sine',130,t,.2,0);o.frequency.exponentialRampToValueAtTime(70,t+.12);env(g,t,.002,.55*v,.15);break;}
        case 'bass':{const {g}=osc('sawtooth',midi(e.pitch),t,len,0,520);env(g,t,.005,.32*v,Math.min(.25,len),.6,Math.max(0,len-.25));break;}
        case 'lead':{const {g}=osc('square',midi(e.pitch),t,len,0,3200);env(g,t,.004,.12*v,Math.min(.15,len));break;}
        case 'stab':{for(const dt of [0,7]){const {g}=osc('sawtooth',midi(e.pitch+dt),t,.18,0,2000);env(g,t,.003,.1*v,.16);}break;}
        case 'fife':{const {o,g}=osc('triangle',midi(e.pitch),t,len,0);const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=5.5;lg.gain.value=6;lfo.connect(lg);lg.connect(o.frequency);lfo.start(t);lfo.stop(t+len+.05);env(g,t,.02,.2*v,Math.min(.1,len),.7,Math.max(0,len-.12));break;}
        case 'accordion':{
          const notes=e.chord||[e.pitch];
          for(const p of notes)for(const det of [-4,4]){const {o,g}=osc('square',midi(p),t,len,0,1600);o.detune.value=det;env(g,t,.02,.045*v,Math.min(.1,len),.8,Math.max(0,len-.12));}
          break;}
        case 'pad':{for(const p of e.chord||[e.pitch]){const {g}=osc('sawtooth',midi(p),t,len,0,900);env(g,t,.3,.035*v,.4,.7,Math.max(0,len-.7));}break;}
      }
    };
  }
  // Lecture planifiée (lookahead) d'un morceau ; t0 = instant audio du début du morceau.
  function createPlayer(ctx,songId,volume=.55){
    const comp=composeSong(songId),gain=ctx.createGain();gain.gain.value=Math.max(0,Math.min(1,volume))*.7;gain.connect(ctx.destination);
    const play=createSynth(ctx,gain);let i=0,t0=0,timer=null;
    function pump(){
      const horizon=ctx.currentTime+.25;
      while(i<comp.events.length&&t0+comp.events[i].time<horizon){const e=comp.events[i++];const at=t0+e.time;if(at>=ctx.currentTime-.01)play(e,at);}
    }
    return {
      start(at){t0=at;i=0;pump();timer=setInterval(pump,40);},
      get t0(){return t0;},
      sfx(kind){if(ctx.state!=='running')return;const t=ctx.currentTime+.005;
        play({inst:kind==='centre'?'taiko':kind==='bord'?'rim':'perc',pitch:52,vel:.45,durSec:.1},t);},
      stop(){clearInterval(timer);timer=null;try{gain.gain.setValueAtTime(0,ctx.currentTime);gain.disconnect();}catch{}}
    };
  }
  // Horloge maîtresse : audio si possible, sinon horloge système avec pause explicite.
  function createClock(ctx,player,now=()=>performance.now()/1000){
    const audio=!!(ctx&&ctx.state==='running'&&player);
    const latency=audio?(ctx.outputLatency||ctx.baseLatency||0):0;
    let acc=0,since=now(),running=true;
    return {
      mode:audio?'audio':'système',latency,
      song(){return audio?ctx.currentTime-latency-player.t0:acc+(running?now()-since:0);},
      at(perfSec){ // temps du morceau pour un horodatage d'événement (performance.now()/1000)
        return this.song()-Math.max(0,now()-perfSec);},
      pause(){if(audio)return ctx.suspend?.();if(running){acc+=now()-since;running=false;}},
      resume(){if(audio)return ctx.resume?.();if(!running){since=now();running=true;}}
    };
  }

  // ---------------------------------------------------------------------------
  // Jeu de rythme pour le shell : un module par contrôleur, avec thème.
  const C={cyan:'#59d9d2',magenta:'#df5ca4',amber:'#e7ba74',ink:'#071016',paper:'#eee9dd',dim:'#5d6b70'};
  const KEYMAP={
    doko:{KeyD:[1,'L'],KeyF:[0,'L'],KeyK:[0,'R'],KeyL:[1,'R'],Space:[0,'S'],ArrowLeft:[1,'L'],ArrowRight:[1,'R'],ArrowDown:[0,'D']},
    step:{ArrowLeft:[0],ArrowDown:[1],ArrowUp:[2],ArrowRight:[3],KeyA:[0],KeyS:[1],KeyW:[2],KeyD:[3]},
    orbit:{KeyW:[0],KeyE:[1],KeyD:[2],KeyC:[3],KeyX:[4],KeyZ:[5],KeyA:[6],KeyQ:[7],ArrowUp:[0],ArrowRight:[2],ArrowDown:[4],ArrowLeft:[6]}
  };
  const CONTROLS={
    doko:['F / K / Espace : centre du tambour (●)','D / L / ← → : bord du tambour (◯)','Grosse note : F et K ensemble','Roulement : frappez vite pendant la barre ambre'],
    step:['← ↓ ↑ → (ou A S W D) : les quatre flèches du tapis','Doubles : deux flèches à la fois','Tenues : gardez la flèche enfoncée jusqu’au bout'],
    orbit:['Anneau : W E D C X Z A Q (N, NE, E… dans le sens horaire)','Flèches : N, E, S, O · souris/tactile : touchez l’anneau','Glissé ★ : touchez le départ puis la case d’arrivée sur le temps']
  };
  const THEMES={
    hikari:{bg:'#071016',accent:C.cyan,second:C.magenta,label:'Circuit 16'},
    provence:{bg:'#140d08',accent:C.amber,second:C.cyan,label:'Tambourin provençal'}
  };

  function rhythmModule(controller,theme='hikari'){
    return {
      id:controller,kind:'rhythm',controls:CONTROLS[controller],
      options(){return [{id:'song',label:'Morceau',values:SONGS.map(s=>({id:s.id,label:s.title+' · '+s.bpm+' BPM',hint:s.style}))}];},
      create(env){return new RhythmGame(controller,theme,env);}
    };
  }
  class RhythmGame{
    constructor(controller,theme,env){
      this.controller=controller;this.theme=THEMES[theme]||THEMES.hikari;this.env=env;
      const songId=SONG_BY_ID[env.options?.song]?env.options.song:SONGS[0].id;
      this.chart=chart(songId,controller,DIFFICULTIES.includes(env.difficulty)?env.difficulty:'normal');
      this.session=new RhythmSession(this.chart);this.held=new Map();this.flash=[];this.lastJ=null;this.finished=false;
      this.offset=(env.settings?.offsetMs||0)/1000;this.speed=Math.max(1,Math.min(8,env.settings?.speed||3));
      this.chartKey=songId;this.pointer=null;
    }
    start(){
      const ctx=this.env.audio;
      if(ctx&&ctx.state==='running'){
        this.player=createPlayer(ctx,this.chart.song,this.env.settings?.volume??.55);this.player.start(ctx.currentTime+.1);
      }
      this.clock=createClock(ctx,this.player);
    }
    pause(){this.clock?.pause();}
    resume(){this.clock?.resume();}
    stop(){this.player?.stop();this.player=null;}
    now(){return this.clock?this.clock.song():0;}
    songAt(ev){return (ev&&Number.isFinite(ev.timeStamp)&&ev.timeStamp>0?this.clock.at(ev.timeStamp/1000):this.now())-this.offset;}
    record(r){if(!r)return;const list=Array.isArray(r)?r:[r];
      for(const x of list){if(x&&x.judgement){this.lastJ={j:x.judgement,at:this.now()};this.flash.push({lane:x.lane,j:x.judgement,at:this.now()});}
        if(x&&x.head){this.lastJ={j:x.head,at:this.now(),partial:true};}}
      if(this.flash.length>24)this.flash.splice(0,this.flash.length-24);}
    hit(lane,key,ev){
      if(!this.clock||this.finished)return;
      const t=this.songAt(ev);this.record(this.session.press(lane,t,key));
      this.player?.sfx(this.controller==='doko'?(lane===0?'centre':'bord'):'tap');
      this.held.set(lane+':'+key,this.now());
    }
    lift(lane,key,ev){if(!this.clock)return;this.held.delete(lane+':'+key);
      const still=[...this.held.keys()].some(k=>k.startsWith(lane+':'));
      if(!still)this.record(this.session.release(lane,this.songAt(ev)));}
    key(code,down,ev){
      const m=KEYMAP[this.controller][code];if(!m)return false;
      if(ev?.repeat)return true;
      const [lane,key=code]=m;
      down?this.hit(lane,key,ev):this.lift(lane,key,ev);return true;
    }
    pointer(type,x,y){
      if(this.controller!=='orbit'&&this.controller!=='doko'&&this.controller!=='step')return;
      let lane=null;
      if(this.controller==='orbit'){const dx=x-640,dy=y-380,d=Math.hypot(dx,dy);if(d<120||d>340)lane=null;
        else lane=((Math.round(Math.atan2(dx,-dy)/(Math.PI/4))%8)+8)%8;}
      else if(this.controller==='doko'){const d=Math.hypot(x-210,y-380);lane=d<70?0:d<130?1:null;}
      else{if(y>140)lane=Math.max(0,Math.min(3,Math.floor((x-440)/100)));}
      if(type==='down'){this.pointer=lane;if(lane!=null)this.hit(lane,'P',null);}
      else if(type==='move'&&this.pointer!=null&&lane!=null&&lane!==this.pointer){this.lift(this.pointer,'P',null);this.pointer=lane;this.hit(lane,'P',null);}
      else if(type==='up'){if(this.pointer!=null)this.lift(this.pointer,'P',null);this.pointer=null;}
    }
    update(){
      if(!this.clock)return;
      const t=this.now()-this.offset;this.record(this.session.update(t));
      if(this.session.done&&t>this.chart.notes.at(-1).time+1.2&&!this.finished){this.finished=true;}
      if(t>this.chart.duration+2)this.finished=true;
    }
    result(){const r=this.session.result();return {...r,chartKey:this.chartKey,chart:this.chart.id,detail:`${r.counts.perfect} parfaits · ${r.counts.great} super · ${r.counts.good} bien · ${r.counts.miss} ratés · combo max ${r.combo}`};}
    inspect(){
      const t=this.clock?this.now()-this.offset:0;
      return {kind:'rhythm',controller:this.controller,chart:this.chart.id,song:this.chart.song,songTime:t,clock:this.clock?.mode||null,
        perfNow:performance.now(),offset:this.offset,score:this.session.score(),combo:this.session.combo,judged:this.session.judged,
        total:this.chart.notes.length,counts:{...this.session.counts},finished:this.finished};
    }
    notesForBot(){return this.chart.notes.map(n=>({id:n.id,time:n.time,end:n.end??null,lane:n.lane,type:n.type,to:n.to??null,big:!!n.big,need:n.need||0}));}
    draw(g,W,H){
      const t=this.clock?this.now()-this.offset:0,S=this.env.settings||{},hc=!!S.highContrast,rm=!!S.reduceMotion;
      const th=this.theme;g.fillStyle=hc?'#000':th.bg;g.fillRect(0,0,W,H);
      if(!rm){g.globalAlpha=.08;g.strokeStyle=th.accent;for(let x=((-t*40)%40);x<W;x+=40){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();}g.globalAlpha=1;}
      const look=2.4/this.speed;
      if(this.controller==='doko')this.drawDoko(g,t,look,hc,rm);
      else if(this.controller==='step')this.drawStep(g,t,look,hc,rm);
      else this.drawOrbit(g,t,look,hc,rm);
      // HUD
      g.fillStyle=C.paper;g.font='600 28px monospace';g.textAlign='right';g.fillText(String(this.session.score()).padStart(7,'0'),W-40,60);
      g.font='14px monospace';g.fillStyle=th.accent;g.fillText(this.chart.title+' · '+DIFF_LABELS[this.chart.difficulty]+' · niv. '+this.chart.level,W-40,86);
      g.textAlign='left';g.fillStyle=C.paper;g.font='600 22px monospace';
      if(this.session.combo>1)g.fillText('COMBO '+this.session.combo,40,60);
      const p=Math.max(0,Math.min(1,t/this.chart.duration));g.fillStyle=C.dim;g.fillRect(40,H-30,W-80,6);g.fillStyle=th.accent;g.fillRect(40,H-30,(W-80)*p,6);
      if(this.lastJ&&this.now()-this.lastJ.at<.6){
        const j=this.lastJ.j,col=j==='perfect'?C.amber:j==='great'?C.cyan:j==='good'?C.magenta:C.dim;
        g.textAlign='center';g.font='700 40px monospace';g.fillStyle=col;
        const sym=j==='perfect'?'◆ ':j==='great'?'● ':j==='good'?'▲ ':'✕ ';
        g.fillText(sym+LABELS[j]+(this.lastJ.partial?' …':''),this.controller==='orbit'?640:this.controller==='step'?640:640,this.controller==='orbit'?385:this.controller==='step'?640:250);
      }
      if(this.clock?.mode==='système'){g.textAlign='left';g.font='12px monospace';g.fillStyle=C.dim;g.fillText('Audio indisponible : horloge système, musique muette.',40,H-42);}
      g.textAlign='left';
    }
    drawDoko(g,t,look,hc,rm){
      const th=this.theme,y=380,hitX=210,len=1020;
      g.fillStyle=hc?'#111':'#0d1c22';g.fillRect(140,y-70,1100,140);g.strokeStyle=th.accent;g.lineWidth=2;g.strokeRect(140,y-70,1100,140);
      // tambour
      g.lineWidth=4;g.strokeStyle=th.second;g.beginPath();g.arc(hitX,y,60,0,Math.PI*2);g.stroke();
      g.strokeStyle=th.accent;g.beginPath();g.arc(hitX,y,44,0,Math.PI*2);g.stroke();
      const heldC=[...this.held.keys()].some(k=>k.startsWith('0:')),heldB=[...this.held.keys()].some(k=>k.startsWith('1:'));
      if(heldC){g.fillStyle=C.magenta+'66';g.beginPath();g.arc(hitX,y,40,0,Math.PI*2);g.fill();}
      if(heldB){g.strokeStyle=C.cyan;g.lineWidth=10;g.beginPath();g.arc(hitX,y,56,0,Math.PI*2);g.stroke();}
      g.lineWidth=2;
      for(const n of this.session.notes){
        if(n.state==='done'&&n.type!=='roll')continue;
        const dt=n.time-t;if(dt>look)break;
        const end=n.end!=null?n.end-t:dt;if(end<-.3)continue;
        const x=hitX+dt/look*len;
        if(n.type==='roll'){
          if(n.state==='done')continue;
          const x2=hitX+end/look*len;g.fillStyle=C.amber;g.fillRect(Math.max(hitX,x),y-22,Math.max(4,x2-Math.max(hitX,x)),44);
          g.strokeStyle=C.ink;for(let k=Math.max(hitX,x);k<x2;k+=18){g.beginPath();g.moveTo(k,y-22);g.lineTo(k+9,y+22);g.stroke();}
          g.fillStyle=C.ink;g.font='700 16px monospace';g.textAlign='left';g.fillText('ROULEMENT '+n.hits+'/'+n.need,Math.max(hitX+70,x+8),y+6);continue;
        }
        const r=n.big?44:30;
        if(n.lane===0){g.fillStyle=C.magenta;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();g.fillStyle=C.ink;g.beginPath();g.arc(x,y,r*.35,0,Math.PI*2);g.fill();}
        else{g.strokeStyle=C.cyan;g.lineWidth=n.big?12:9;g.beginPath();g.arc(x,y,r-5,0,Math.PI*2);g.stroke();g.lineWidth=2;}
        if(n.big){g.strokeStyle=C.paper;g.lineWidth=3;g.beginPath();g.arc(x,y,r+6,0,Math.PI*2);g.stroke();g.lineWidth=2;}
      }
      g.textAlign='center';g.font='13px monospace';g.fillStyle=C.paper;g.fillText('● centre  F K  ·  ◯ bord  D L',hitX+300,y+100);
    }
    drawStep(g,t,look,hc,rm){
      const x0=440,y0=140,len=520,cols=[C.magenta,C.cyan,C.cyan,C.magenta],ang=[Math.PI/2*3,Math.PI,0,Math.PI/2];
      const arrow=(x,y,lane,fill,scale=1)=>{g.save();g.translate(x,y);g.rotate(ang[lane]);g.scale(scale,scale);
        g.beginPath();g.moveTo(0,-34);g.lineTo(32,0);g.lineTo(14,0);g.lineTo(14,30);g.lineTo(-14,30);g.lineTo(-14,0);g.lineTo(-32,0);g.closePath();
        if(fill){g.fillStyle=cols[lane];g.fill();g.strokeStyle=C.ink;g.lineWidth=2;g.stroke();}else{g.strokeStyle=cols[lane];g.lineWidth=3;g.stroke();}g.restore();};
      g.fillStyle=hc?'#111':'#0d1c22';g.fillRect(x0-10,90,420,600);
      for(let l=0;l<4;l++){const x=x0+50+l*100;const held=[...this.held.keys()].some(k=>k.startsWith(l+':'));arrow(x,y0,l,held,1);}
      for(const n of this.session.notes){
        if(n.state==='done')continue;
        const dt=n.time-t;if(dt>look)break;
        const x=x0+50+n.lane*100,y=y0+Math.max(0,dt)/look*len;
        if(n.type==='hold'){const y2=y0+Math.max(0,n.end-t)/look*len;g.fillStyle=cols[n.lane]+(n.state==='holding'?'cc':'66');g.fillRect(x-14,y,28,Math.max(0,y2-y));
          g.fillStyle=C.paper;g.fillRect(x-20,y2-4,40,8);}
        if(n.state!=='holding')arrow(x,y,n.lane,true,.95);
      }
      g.textAlign='center';g.font='13px monospace';g.fillStyle=C.paper;g.fillText('← ↓ ↑ →  ou  A S W D',640,712);
    }
    drawOrbit(g,t,look,hc,rm){
      const cx=640,cy=380,R=250;
      g.strokeStyle=this.theme.accent;g.lineWidth=3;g.beginPath();g.arc(cx,cy,R,0,Math.PI*2);g.stroke();
      g.fillStyle=hc?'#000':'#0b1a20';g.beginPath();g.arc(cx,cy,R-6,0,Math.PI*2);g.fill();
      const pos=(lane,rad)=>{const a=lane*Math.PI/4;return [cx+Math.sin(a)*rad,cy-Math.cos(a)*rad];};
      const names=CONTROLLERS.orbit.laneNames,keys=['W','E','D','C','X','Z','A','Q'];
      for(let l=0;l<8;l++){const [x,y]=pos(l,R);const held=[...this.held.keys()].some(k=>k.startsWith(l+':'));
        g.fillStyle=held?C.amber:(l%2?C.cyan:C.magenta);g.beginPath();g.arc(x,y,held?22:18,0,Math.PI*2);g.fill();
        g.fillStyle=C.ink;g.font='700 12px monospace';g.textAlign='center';g.fillText(keys[l],x,y+4);
        const [lx,ly]=pos(l,R+38);g.fillStyle=C.dim;g.fillText(names[l],lx,ly+4);}
      for(const n of this.session.notes){
        if(n.state==='done')continue;
        const dt=n.time-t;if(dt>look)break;
        const rad=Math.max(30,R*(1-Math.max(0,dt)/look));const [x,y]=pos(n.lane,rad);
        if(n.type==='slide'){
          const a0=n.lane*Math.PI/4,d=(n.to-n.lane+8)%8,span=(d<=4?d:d-8)*Math.PI/4;
          g.strokeStyle=C.amber+'aa';g.lineWidth=8;g.beginPath();
          const start=a0-Math.PI/2;g.arc(cx,cy,R,start,start+span,span<0);g.stroke();g.lineWidth=2;
          const [tx,ty]=pos(n.to,R);g.strokeStyle=C.amber;g.beginPath();g.arc(tx,ty,26,0,Math.PI*2);g.stroke();
          if(n.state==='sliding')continue;
          star(g,x,y,18,C.amber);continue;
        }
        if(n.type==='hold'){g.strokeStyle=C.cyan;g.lineWidth=10;const r2=Math.max(30,R*(1-Math.max(0,n.end-t)/look));const [x2,y2]=pos(n.lane,r2);
          g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();g.lineWidth=2;}
        if(n.state==='holding')continue;
        g.fillStyle=n.lane%2?C.cyan:C.magenta;g.beginPath();g.arc(x,y,16,0,Math.PI*2);g.fill();g.strokeStyle=C.paper;g.stroke();
      }
    }
  }
  function star(g,x,y,r,col){g.fillStyle=col;g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.45:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}g.closePath();g.fill();}

  const MODULES=Object.freeze({doko:rhythmModule('doko'),'doko-provence':rhythmModule('doko','provence'),step:rhythmModule('step'),orbit:rhythmModule('orbit')});

  const API=Object.freeze({version:'0.79.0',WINDOWS,WEIGHTS,LABELS,DIFFICULTIES,DIFF_LABELS,TYPES,BIG_WINDOW,CLEAR_SCORE,SONGS,CONTROLLERS,
    judge,worse,downgrade,rankFor,hash,rng,beatToTime,timeToBeat,composeSong,makeChart,chart,validateChart,RhythmSession,
    createSynth,createPlayer,createClock,MODULES,KEYMAP});
  root.__SOMA_ARCADE79_RHYTHM__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
