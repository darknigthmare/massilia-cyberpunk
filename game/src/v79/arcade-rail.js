/* SOMA v79 arcade — tir et réflexes : AR01 Euromed Zero (rail SF), AR02 Nérée Rescue (rail sous-marin),
 * AR03 Mistral Pursuit (poursuite), MA15 Garlaban Rescue (défense de balises), MA16 If Spectral (galerie holographique),
 * AR04 Mecha Horizon (duel en cockpit), A11 Port Defender (interceptions portuaires).
 * Un moteur de tir sur rails paramétré par une table de niveaux (RAIL), plus deux variantes (cockpit, défense) qui
 * partagent viseur, impacts et effets. Cibles : drones, machines et hologrammes fictifs ; aucun sang.
 * Tout hasard vient d'un PRNG déterministe à graine ; coordonnées virtuelles 1280×720. */
(function(root){
  'use strict';
  const C={cyan:'#59d9d2',magenta:'#df5ca4',amber:'#e7ba74',ink:'#071016',paper:'#eee9dd',dim:'#5d6b70',panel:'#0d1c22',red:'#d77161',green:'#7bd88f'};
  const DIFFS=['initiation','normal','expert','master'];
  const dIndex=d=>Math.max(0,DIFFS.indexOf(d));
  function hash(text){let h=2166136261>>>0;for(const ch of String(text)){h^=ch.codePointAt(0);h=Math.imul(h,16777619)>>>0;}return h>>>0;}
  function rng(seed){let a=(typeof seed==='number'?seed:hash(seed))>>>0;
    return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const rankOf=(score,table)=>table.find(([min])=>score>=min)?.[1]||'D';
  function text(g,s,x,y,{size=16,color=C.paper,align='left',weight=400}={}){g.font=`${weight} ${size}px monospace`;g.fillStyle=color;g.textAlign=align;g.fillText(s,x,y);}
  function bg(g,W,H,env,col='#071016'){g.fillStyle=env?.settings?.highContrast?'#000':col;g.fillRect(0,0,W,H);}

  // =====================================================================
  // Cœur partagé : viseur, impacts, difficulté.
  const AIM={speed:760,box:[40,80,1240,650]};
  const FIRE_CD=.14;
  // Multiplicateurs de difficulté : vitesse, nombre, dégâts/précision ennemie, délai avant attaque.
  const DM=Object.freeze({speed:[.75,1,1.22,1.45],count:[.7,1,1.3,1.6],dmg:[.6,1,1.3,1.6],life:[1.35,1,.84,.7]});
  function stepAim(a,inp,dt,speed=AIM.speed,box=AIM.box){
    const dx=(inp.right?1:0)-(inp.left?1:0),dy=(inp.down?1:0)-(inp.up?1:0);
    return {x:clamp(a.x+dx*speed*dt,box[0],box[2]),y:clamp(a.y+dy*speed*dt,box[1],box[3])};
  }
  const hitCircle=(e,x,y)=>Math.hypot(e.x-x,e.y-y)<=e.r*(e.s||1);
  // Cible touchée au point (x,y) : la plus « haute » (z) des entités solides ; les civils/plongeurs/archives masquent.
  function pickAt(list,x,y){let best=null;for(const e of list){if(e.dead||!e.solid)continue;if(hitCircle(e,x,y)&&(!best||e.z>best.z))best=e;}return best;}
  // Vagues scénarisées : une table de vagues -> liste d'apparitions datées (graine).
  function railSchedule(waves,d,seed){
    const r=rng(seed),out=[];
    for(const w of waves){const n=w.fixed?w.n:Math.max(1,Math.round(w.n*DM.count[d]));
      for(let i=0;i<n;i++)out.push({at:w.at+i*(w.gap??.7)+r()*.4,type:w.type,x:lerp(w.x?.[0]??150,w.x?.[1]??1130,r()),y:lerp(w.y?.[0]??170,w.y?.[1]??470,r()),u:r()});}
    return out.sort((a,b)=>a.at-b.at);
  }
  const KEYMAP={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
  function helpLine(g,s){text(g,s,640,708,{size:13,color:C.dim,align:'center'});}
  function gauge(g,x,y,w,label,v,max,color){g.fillStyle=C.panel;g.fillRect(x,y,w,16);g.fillStyle=color;g.fillRect(x,y,w*clamp(v/max,0,1),16);
    g.strokeStyle=C.paper;g.lineWidth=1;g.strokeRect(x,y,w,16);text(g,label,x,y-4,{size:12,color:C.paper});}
  function crosshair(g,x,y,col){g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.arc(x,y,18,0,7);g.moveTo(x-28,y);g.lineTo(x-8,y);g.moveTo(x+8,y);g.lineTo(x+28,y);
    g.moveTo(x,y-28);g.lineTo(x,y-8);g.moveTo(x,y+8);g.lineTo(x,y+28);g.stroke();}
  function drawFx(g,fx){for(const f of fx){const k=f.t/f.T;g.globalAlpha=clamp(1-k,0,1);g.strokeStyle=f.color;g.lineWidth=3;
    if(f.kind==='ring'){g.beginPath();g.arc(f.x,f.y,f.r*(.4+k),0,7);g.stroke();}
    else if(f.kind==='rise'){g.fillStyle=f.color;g.beginPath();g.arc(f.x,f.y-k*260,12,0,7);g.fill();g.fillRect(f.x-6,f.y-k*260+10,12,22);}
    else if(f.kind==='text')text(g,f.text,f.x,f.y-k*40,{size:16,align:'center',weight:700,color:f.color});
    g.globalAlpha=1;}}
  function stepFx(fx,dt){for(const f of fx)f.t+=dt;return fx.filter(f=>f.t<f.T);}
  function shape(g,kind,x,y,r,col,stroke){g.fillStyle=col;g.strokeStyle=stroke||C.ink;g.lineWidth=2;g.beginPath();
    if(kind==='diamond'){g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath();}
    else if(kind==='hex'){for(let i=0;i<6;i++){const a=i*Math.PI/3;g[i?'lineTo':'moveTo'](x+Math.cos(a)*r,y+Math.sin(a)*r);}g.closePath();}
    else if(kind==='tri'){g.moveTo(x,y+r);g.lineTo(x+r,y-r*.7);g.lineTo(x-r,y-r*.7);g.closePath();}
    else if(kind==='square'){g.rect(x-r,y-r,r*2,r*2);}
    else g.arc(x,y,r,0,7);
    g.fill();g.stroke();}

  // =====================================================================
  // Table des niveaux du moteur de tir sur rails.
  const ROAD=[380,640,900];
  const RAIL=Object.freeze({
    'rail-euromed':{code:'AR01',title:'Euromed Zero',mag:8,reload:1,hp:true,
      help:'Flèches/souris viser · Espace/F tirer · D recharger · objectif : détruire la drone-grue',
      types:{
        drone:{hp:1,r:30,life:4.2,move:'approach',hostile:true,dmg:8,score:100,shape:'diamond',color:C.cyan},
        swift:{hp:1,r:22,life:3.2,move:'approach',hostile:true,dmg:6,score:150,shape:'tri',color:C.amber,wave:120},
        heavy:{hp:3,r:38,life:5.5,move:'approach',hostile:true,dmg:14,score:300,shape:'hex',color:C.magenta},
        missile:{hp:1,r:20,life:2.6,move:'approach',hostile:true,dmg:10,score:80,shape:'tri',color:C.red,z:1},
        crane:{hp:1,r:150,solid:false,move:'boss',shape:'crane'},
        weak:{hp:8,hpD:[.7,1,1.2,1.4],r:28,move:'attach',goal:true,score:1000,shape:'circle',color:C.amber,z:1}},
      sectors:[
        {name:'Secteur 1 · Quais d’Euromed',limit:60,clear:true,waves:[{at:1,type:'drone',n:2,gap:1},{at:7,type:'drone',n:3},{at:14,type:'drone',n:3},{at:21,type:'drone',n:3},{at:28,type:'swift',n:2},{at:34,type:'drone',n:4},{at:41,type:'heavy',n:1}]},
        {name:'Secteur 2 · Tours du Silo',limit:60,clear:true,waves:[{at:1,type:'drone',n:3},{at:7,type:'swift',n:3},{at:13,type:'drone',n:3},{at:19,type:'heavy',n:1},{at:24,type:'swift',n:3},{at:30,type:'drone',n:3},{at:37,type:'heavy',n:2,gap:1.5},{at:43,type:'swift',n:3}]},
        {name:'Secteur 3 · Toit du data-center',limit:60,clear:true,waves:[{at:1,type:'heavy',n:2,gap:1.5},{at:7,type:'swift',n:3},{at:12,type:'drone',n:4},{at:19,type:'heavy',n:2},{at:25,type:'swift',n:4},{at:32,type:'drone',n:4},{at:39,type:'heavy',n:2,gap:1.2}]},
        {name:'Boss · Drone-grue Kranos',limit:80,boss:true,fail:'La drone-grue s’échappe',waves:[]}],
      enter(G,s){if(s.boss){const c=G.spawn('crane',640,250);G.bossCd=3;
        for(const [ox,oy] of [[-120,-30],[120,-30],[0,70]])G.spawn('weak',640+ox,250+oy,{parent:c.id,ox,oy});}},
      tick(G,dt){const c=G.ents.find(e=>e.type==='crane');if(!c)return;
        c.x=640+Math.sin(c.t*.55*DM.speed[G.d])*250;c.y=240+Math.sin(c.t*.9)*30;
        G.bossCd-=dt;if(G.bossCd<=0){G.bossCd=[3.6,2.7,2.2,1.8][G.d];G.spawn('missile',c.x+(G.r()-.5)*200,c.y+40);}},
      onKill(G,e){if(e.type==='weak'&&!G.ents.some(x=>x.type==='weak'&&!x.dead)){G.ents.find(x=>x.type==='crane').dead=true;G.fxRing(e.x,e.y,160,C.amber);return {win:true,reason:'Drone-grue neutralisée'};}},
      check(G){if(G.hp<=0)return {win:false,reason:'Blindage détruit'};},
      final(){return {win:false,reason:'Fin de parcours'};},
      gauges:G=>[{label:'Blindage',v:G.hp,max:100,color:C.cyan},...(G.ents.some(e=>e.type==='crane')?[{label:'Points faibles',v:G.ents.filter(e=>e.type==='weak').length,max:3,color:C.magenta}]:[])],
      score:G=>G.pts+(G.outcome==='win'?5000+G.hp*40:0),
      ranks:[[16000,'S'],[12000,'A'],[8000,'B'],[4000,'C']],
      detail:G=>`${G.outcome==='win'?'Boss détruit':G.reason} · ${G.kills} drones · blindage ${Math.max(0,Math.round(G.hp))} %`,
      bg:'euromed'},

    'rail-neree':{code:'AR02',title:'Nérée Rescue',mag:6,reload:1.1,
      help:'Flèches/souris viser · Espace/F tirer sur les FILETS (pas les plongeurs) · D recharger',
      types:{
        net:{hp:2,r:48,life:13,move:'drift',amp:16,goal:true,score:500,shape:'net',color:C.amber},
        diver:{hp:1,r:15,move:'attach',friendly:true,shape:'diver',color:C.paper,z:2},
        jelly:{hp:1,r:28,life:7,move:'drift',amp:70,hostile:true,dmg:8,score:150,shape:'jelly',color:C.magenta}},
      sectors:[
        {name:'Plateau du Frioul',limit:60,clear:true,waves:[{at:1,type:'net',n:1,fixed:true},{at:5,type:'jelly',n:2},{at:11,type:'net',n:2,gap:4,fixed:true},{at:18,type:'jelly',n:3},{at:26,type:'net',n:1,fixed:true},{at:30,type:'jelly',n:2}]},
        {name:'Épave du Grand Cargo',limit:60,clear:true,waves:[{at:1,type:'jelly',n:2},{at:4,type:'net',n:2,gap:3,fixed:true},{at:12,type:'jelly',n:3},{at:18,type:'net',n:1,fixed:true},{at:24,type:'jelly',n:3},{at:28,type:'net',n:1,fixed:true}]},
        {name:'Canyon de Cassidaigne',limit:60,clear:true,waves:[{at:1,type:'net',n:2,gap:2.5,fixed:true},{at:5,type:'jelly',n:3},{at:12,type:'jelly',n:3},{at:16,type:'net',n:2,gap:3,fixed:true},{at:24,type:'jelly',n:4}]}],
      need:[6,8,9,10],
      init(G){G.oxy=100;G.saved=0;G.lost=0;G.hurt=0;},
      spawned(G,e){if(e.type==='net')G.spawn('diver',e.x,e.y,{parent:e.id,ox:0,oy:0});},
      onKill(G,e){if(e.type==='net'){G.saved++;G.dropChildren(e);G.fx.push({kind:'rise',x:e.x,y:e.y,t:0,T:1.6,color:C.paper});}},
      onFriendly(G,e){G.oxy-=10;G.hurt++;G.pts=Math.max(0,G.pts-300);G.say('Plongeur touché ! −10 O₂',C.red);},
      onEnd(G,e){if(e.type==='net'){G.lost++;G.dropChildren(e);G.say('Plongeur emporté',C.red);}else G.oxy-=e.dmg;},
      tick(G,dt){G.oxy-=dt*.18;},
      check(G){if(G.oxy<=0)return {win:false,reason:'Oxygène épuisé'};},
      final(G){const n=RAIL['rail-neree'].need[G.d];return G.saved>=n?{win:true,reason:`${G.saved} plongeurs libérés`}:{win:false,reason:`${G.saved}/${n} plongeurs libérés`};},
      gauges:G=>[{label:'Oxygène',v:G.oxy,max:100,color:C.cyan},{label:`Plongeurs ${G.saved}/${RAIL['rail-neree'].need[G.d]}`,v:G.saved,max:RAIL['rail-neree'].need[G.d],color:C.amber}],
      score:G=>G.pts+G.saved*300+(G.outcome==='win'?3000+Math.round(G.oxy)*20:0),
      ranks:[[12000,'S'],[9000,'A'],[6500,'B'],[3500,'C']],
      detail:G=>`${G.reason} · ${G.saved} sauvés, ${G.lost} perdus, ${G.hurt} touchés · O₂ ${Math.max(0,Math.round(G.oxy))} %`,
      bg:'neree'},

    'rail-pursuit':{code:'AR03',title:'Mistral Pursuit',mag:10,reload:1,hp:true,
      help:'Flèches/souris viser · Espace/F tirer pneus et moteurs (à portée ≤ 40) · D recharger · épargner les civils',
      types:{
        van:{hp:1,r:90,solid:false,move:'van',shape:'van'},
        tyre:{hp:4,hpD:[.7,1,1.2,1.4],r:20,move:'attach',goal:true,score:200,shape:'tyre',color:C.dim,z:1},
        engine:{hp:8,hpD:[.7,1,1.2,1.4],r:24,move:'attach',goal:true,score:400,shape:'engine',color:C.amber,z:1},
        drone:{hp:1,r:26,life:4,move:'approach',hostile:true,dmg:8,score:120,shape:'diamond',color:C.cyan,z:2},
        civil:{hp:1,r:44,move:'cross',friendly:true,shape:'car',color:C.green,z:3}},
      sectors:[
        {name:'Corniche Kennedy',limit:55,waves:[{at:6,type:'drone',n:2},{at:12,type:'civil',n:1,fixed:true,y:[430,520]},{at:20,type:'drone',n:3},{at:30,type:'civil',n:2,gap:3,fixed:true,y:[430,520]},{at:40,type:'drone',n:3}]},
        {name:'Avenue du Prado',limit:55,waves:[{at:2,type:'civil',n:2,gap:4,fixed:true,y:[430,520]},{at:8,type:'drone',n:3},{at:18,type:'civil',n:2,gap:2,fixed:true,y:[430,520]},{at:26,type:'drone',n:4},{at:40,type:'civil',n:2,gap:3,fixed:true,y:[430,520]}]},
        {name:'Tunnel de la Joliette',limit:55,waves:[{at:2,type:'drone',n:4},{at:10,type:'civil',n:3,gap:3,fixed:true,y:[430,520]},{at:22,type:'drone',n:4},{at:34,type:'civil',n:2,gap:2,fixed:true,y:[430,520]},{at:42,type:'drone',n:4}]}],
      range:40,
      init(G){G.dist=72;G.stopped=0;G.civHits=0;
        ROAD.forEach((x,i)=>{const v=G.spawn('van',x,380,{lane:x,ph:i*2.1});
          for(const [type,ox,oy] of [['tyre',-62,52],['tyre',62,52],['engine',0,-18]])G.spawn(type,x+ox,380+oy,{parent:v.id,ox,oy});});},
      spawned(G,e){if(e.type==='civil'){const left=e.u<.5;e.x=left?-60:1340;e.vx=(left?1:-1)*(170+e.u*120)*DM.speed[G.d];}},
      canHit(G,e){return !(e.type==='tyre'||e.type==='engine')||G.dist<=RAIL['rail-pursuit'].range;},
      onHit(G,e){if(e.type==='tyre'||e.type==='engine')G.dist=Math.max(5,G.dist-1);},
      onKill(G,e){if(e.type!=='tyre'&&e.type!=='engine')return;const v=G.byId(e.parent),parts=G.ents.filter(x=>x.parent===v.id&&!x.dead);
        if(!parts.some(x=>x.type==='engine')||!parts.some(x=>x.type==='tyre')){v.dead=true;G.dropChildren(v);G.stopped++;G.pts+=1500;G.fxRing(v.x,v.y,120,C.amber);G.say('Fourgon stoppé !',C.amber);
          if(G.stopped>=3)return {win:true,reason:'Convoi stoppé'};}},
      onFriendly(G,e){G.dist=Math.min(100,G.dist+14);G.civHits++;G.pts=Math.max(0,G.pts-500);G.say('Civil touché ! Le convoi s’éloigne',C.red);},
      onEnd(G,e){G.hp-=e.dmg;G.dist=Math.min(100,G.dist+6);},
      tick(G,dt){G.dist=clamp(G.dist+dt*(.25*DM.speed[G.d]-.7),5,100);},
      check(G){if(G.hp<=0)return {win:false,reason:'Véhicule hors service'};if(G.dist>=100)return {win:false,reason:'Convoi perdu de vue'};},
      final(){return {win:false,reason:'Le convoi a quitté la ville'};},
      gauges:G=>[{label:'Carrosserie',v:G.hp,max:100,color:C.cyan},{label:G.dist<=40?'Distance · À PORTÉE':'Distance · hors portée',v:G.dist,max:100,color:G.dist<=40?C.green:C.magenta},{label:`Fourgons stoppés ${G.stopped}/3`,v:G.stopped,max:3,color:C.amber}],
      score:G=>G.pts+(G.outcome==='win'?4000+Math.round(G.timeLeft())*30:0),
      ranks:[[14000,'S'],[10500,'A'],[7000,'B'],[3500,'C']],
      detail:G=>`${G.reason} · ${G.stopped}/3 fourgons · ${G.civHits} civil(s) touché(s) · ${Math.round(G.time)} s`,
      bg:'pursuit'},

    'rail-garlaban':{code:'MA15',title:'Garlaban Rescue',mag:8,reload:1,
      help:'Flèches/souris viser · Espace/F tirer · D recharger · protéger les 3 balises pendant 5 vagues',
      types:{
        beacon:{hp:100,r:36,solid:false,move:'still',shape:'beacon'},
        drone:{hp:1,r:24,move:'dive',speed:70,hostile:true,dmg:25,score:100,shape:'diamond',color:C.cyan},
        swift:{hp:1,r:20,move:'dive',speed:112,zig:60,hostile:true,dmg:20,score:150,shape:'tri',color:C.amber},
        heavy:{hp:3,r:32,move:'dive',speed:48,hostile:true,dmg:45,score:350,shape:'hex',color:C.magenta}},
      sectors:[1,2,3,4,5].map(w=>({name:'Vague '+w+' · '+['Pas de la Louve','Taoumé','Grotte de Manon','Crête du Garlaban','Tête rocheuse'][w-1],limit:55,clear:true,
        waves:[{at:1,type:'drone',n:2+w,gap:1.4-w*.12,y:[110,180]},...(w>=2?[{at:9,type:'swift',n:w,gap:1.2,y:[110,180]}]:[]),...(w>=3?[{at:16,type:'heavy',n:w-2,gap:2,y:[110,160]}]:[]),{at:20,type:'drone',n:w+1,gap:1,y:[110,180]}]})),
      init(G){G.beacons=[[300,560],[640,600],[980,560]].map(([x,y],i)=>G.spawn('beacon',x,y,{name:'Balise '+'ABC'[i]}).id);},
      onEnd(G,e){const b=G.byId(e.tgt);if(b&&!b.dead){b.hp-=e.dmg;G.fxRing(b.x,b.y,60,C.red);if(b.hp<=0){b.dead=true;G.say(b.name+' détruite',C.red);}}},
      check(G){if(!G.alive().length)return {win:false,reason:'Toutes les balises détruites'};},
      final(G){return {win:true,reason:`${G.alive().length} balise(s) debout`};},
      gauges:G=>G.beacons.map(id=>{const b=G.byId(id);return {label:b.name,v:b.dead?0:b.hp,max:100,color:b.dead?C.red:C.green};}),
      score:G=>G.pts+(G.outcome==='win'?G.alive().reduce((s,b)=>s+b.hp*20,0)+2000:0),
      ranks:[[11000,'S'],[8500,'A'],[6000,'B'],[3000,'C']],
      detail:G=>`${G.reason} · ${G.kills} drones abattus · vague ${Math.min(5,G.sector+1)}/5`,
      bg:'garlaban'},

    'rail-if':{code:'MA16',title:'If Spectral',mag:10,reload:.9,
      help:'Flèches/souris viser · Espace/F tirer les spectres · D recharger · NE PAS toucher les archives',
      types:{
        specter:{hp:1,r:34,life:2.5,move:'pop',hostile:true,score:100,shape:'specter',color:C.cyan},
        wisp:{hp:1,r:22,life:3.2,move:'drift',amp:150,hostile:true,score:200,shape:'diamond',color:C.amber},
        lantern:{hp:3,r:40,life:4.6,move:'pop',hostile:true,score:300,shape:'lantern',color:C.magenta},
        archive:{hp:1,r:34,life:2.8,move:'pop',friendly:true,shape:'archive',color:C.paper,z:2}},
      sectors:[
        {name:'Salle 1 · Cour des Échos',limit:40,waves:[{at:1,type:'specter',n:4,gap:1.6},{at:9,type:'archive',n:2,gap:3},{at:12,type:'specter',n:6,gap:1.1},{at:22,type:'wisp',n:3,gap:2},{at:28,type:'specter',n:5,gap:1}]},
        {name:'Salle 2 · Galerie des Cartes',limit:40,waves:[{at:1,type:'specter',n:5,gap:1},{at:5,type:'archive',n:3,gap:3},{at:9,type:'wisp',n:4,gap:1.5},{at:18,type:'lantern',n:2,gap:3},{at:24,type:'specter',n:6,gap:.9},{at:26,type:'archive',n:2,gap:2}]},
        {name:'Salle 3 · Crypte holographique',limit:40,waves:[{at:1,type:'lantern',n:2,gap:2.5},{at:3,type:'archive',n:4,gap:2},{at:6,type:'specter',n:8,gap:.8},{at:18,type:'wisp',n:5,gap:1.2},{at:27,type:'specter',n:6,gap:.8}]},
        {name:'Salle 4 · Phare du Donjon',limit:40,waves:[{at:1,type:'wisp',n:4,gap:1},{at:3,type:'archive',n:4,gap:2.5},{at:6,type:'specter',n:8,gap:.7},{at:14,type:'lantern',n:3,gap:2},{at:22,type:'specter',n:8,gap:.7},{at:30,type:'wisp',n:4,gap:1}]}],
      need:[8000,13000,20000,28000],
      init(G){G.combo=0;G.best=0;G.archHits=0;},
      onKill(G,e){G.combo++;G.best=Math.max(G.best,G.combo);G.pts+=G.types[e.type].score*(comboMult(G.combo)-1);},
      onFriendly(G){G.pts=Math.max(0,G.pts-250);G.combo=0;G.archHits++;G.say('Archive touchée ! −250, combo perdu',C.red);},
      onMiss(G){G.combo=0;},
      final(G){const n=RAIL['rail-if'].need[G.d];return G.pts>=n?{win:true,reason:'Seuil atteint'}:{win:false,reason:`Seuil ${n} non atteint`};},
      gauges:G=>[{label:`Combo ×${comboMult(G.combo)} (${G.combo})`,v:G.combo%5,max:5,color:C.amber},{label:`Seuil ${RAIL['rail-if'].need[G.d]}`,v:G.pts,max:RAIL['rail-if'].need[G.d],color:C.cyan}],
      score:G=>G.pts,
      ranks:[[40000,'S'],[28000,'A'],[16000,'B'],[8000,'C']],
      detail:G=>`${G.reason} · ${G.kills} spectres · meilleur combo ${G.best} · ${G.archHits} archive(s) touchée(s) · précision ${G.shots?Math.round(100*G.hits/G.shots):0} %`,
      bg:'if'}
  });
  const comboMult=c=>1+Math.min(3,Math.floor(c/5));

  class RailGame{
    constructor(env,id){
      this.env=env;this.id=id;this.cfg=RAIL[id];this.types=this.cfg.types;this.d=dIndex(env.difficulty);this.seed=String(env.seed);this.r=rng(this.seed+'|'+id);
      this.aim={x:640,y:380};this.inp={};this.ents=[];this.fx=[];this.nid=0;this.time=0;this.pts=0;this.shots=0;this.hits=0;this.kills=0;
      this.ammo=this.cfg.mag;this.reloadT=0;this.cd=0;this.hp=100;this.finished=false;this.reason='';this.outcome=null;this.sector=-1;this.banner=null;this.msg=null;
      this.cfg.init?.(this);this.nextSector();
    }
    byId(id){return this.ents.find(e=>e.id===id);}
    alive(){return (this.beacons||[]).map(id=>this.byId(id)).filter(b=>b&&!b.dead);}
    say(s,color=C.amber){this.msg={text:s,t:2,color};}
    fxRing(x,y,r,color){this.fx.push({kind:'ring',x,y,r,t:0,T:.5,color});}
    timeLeft(){return this.cfg.sectors.slice(this.sector).reduce((s,x)=>s+x.limit,0)-(this.st||0);}
    spawn(type,x,y,extra){const T=this.types[type];
      const e={id:++this.nid,type,x,y,x0:x,y0:y,r:T.r,hp:Math.max(1,Math.round(T.hp*(T.hpD?.[this.d]??1))),t:0,life:(T.life||0)*DM.life[this.d],s:1,z:T.z||0,
        solid:T.solid!==false,friendly:!!T.friendly,hostile:!!T.hostile,goal:!!T.goal,dmg:(T.dmg||0)*DM.dmg[this.d],dead:false,u:0,...extra};
      e.max=e.hp;this.ents.push(e);return e;}
    dropChildren(p){for(const e of this.ents)if(e.parent===p.id)e.dead=true;}
    nextSector(){
      this.sector++;if(this.sector>=this.cfg.sectors.length){this.end(this.cfg.final(this));return;}
      const s=this.cfg.sectors[this.sector];this.st=0;this.queue=railSchedule(s.waves,this.d,`${this.seed}|${this.id}|${this.sector}`);
      this.banner={text:s.name,t:1.8};this.cfg.enter?.(this,s);
    }
    end(o){if(this.finished||!o)return;this.finished=true;this.outcome=o.win?'win':'lose';this.reason=o.reason;this.inp={};}
    start(){}
    pause(){this.inp={};}
    resume(){}
    stop(){this.inp={};}
    key(code,down,ev){
      if(KEYMAP[code]){this.inp[KEYMAP[code]]=down;return true;}
      if(code==='Space'||code==='KeyF'){if(down&&!ev?.repeat)this.fire(this.aim.x,this.aim.y);return true;}
      if(code==='KeyD'||code==='KeyK'){if(down&&!ev?.repeat)this.reload();return true;}
      return false;
    }
    pointer(type,x,y){if(type==='move'||type==='down'){this.aim={x:clamp(x,AIM.box[0],AIM.box[2]),y:clamp(y,AIM.box[1],AIM.box[3])};}if(type==='down')this.fire(this.aim.x,this.aim.y);}
    reload(){if(this.finished||this.reloadT>0||this.ammo===this.cfg.mag)return false;this.reloadT=this.cfg.reload;return true;}
    pickAt(x,y){return pickAt(this.ents,x,y);}
    fire(x,y){
      if(this.finished||this.cd>0||this.reloadT>0)return null;
      if(this.ammo<=0){this.say('Chargeur vide : D pour recharger',C.red);return null;}
      this.ammo--;this.shots++;this.cd=FIRE_CD;
      const e=this.pickAt(x,y);this.fxRing(x,y,14,C.paper);
      if(!e){this.cfg.onMiss?.(this);return null;}
      this.hits++;
      if(e.friendly){this.cfg.onFriendly?.(this,e);this.fxRing(e.x,e.y,30,C.red);return e;}
      if(this.cfg.canHit&&!this.cfg.canHit(this,e)){this.say('Hors de portée : rapprochez-vous',C.magenta);this.fxRing(x,y,20,C.dim);return e;}
      e.hp--;this.cfg.onHit?.(this,e);
      if(e.hp<=0){e.dead=true;this.kills++;this.pts+=this.types[e.type].score||0;this.fxRing(e.x,e.y,e.r*e.s+20,this.types[e.type].color||C.amber);
        this.end(this.cfg.onKill?.(this,e));}
      return e;
    }
    move(e,dt){const T=this.types[e.type],sp=DM.speed[this.d];e.t+=dt;
      switch(T.move){
        case 'approach':{const k=clamp(e.t/e.life,0,1);e.s=.55+.6*k;e.x=e.x0+Math.sin(e.t*(1.2+e.u*1.6)*sp+e.u*6)*(T.wave||45);e.y=e.y0+Math.sin(e.t*1.7+e.u*4)*18;break;}
        case 'drift':e.x=clamp(e.x0+Math.sin(e.t*(.8+e.u)*sp+e.u*6)*(T.amp||40),60,1220);e.y=e.y0+Math.cos(e.t*(.6+e.u*.5)*sp)*(T.amp||40)*.4;break;
        case 'pop':e.s=Math.min(1,.3+e.t*4);break;
        case 'cross':e.x+=e.vx*dt;if(e.x<-120||e.x>1400)e.dead=true;break;
        case 'attach':{const p=this.byId(e.parent);if(!p||p.dead){e.dead=true;break;}e.s=p.s;e.x=p.x+e.ox*p.s;e.y=p.y+e.oy*p.s;break;}
        case 'van':{const k=1.3-this.dist/100*.75;e.s=k;e.x=e.lane+Math.sin(e.t*.7*sp+e.ph)*70;e.y=300+k*70;break;}
        case 'dive':{let b=this.byId(e.tgt);if(!b||b.dead){const al=this.alive();if(!al.length)break;b=al.reduce((a,c)=>Math.hypot(c.x-e.x,c.y-e.y)<Math.hypot(a.x-e.x,a.y-e.y)?c:a);e.tgt=b.id;}
          const dx=b.x-e.x,dy=b.y-e.y,dist=Math.hypot(dx,dy),v=T.speed*sp;
          if(dist<30){e.dead=true;this.cfg.onEnd?.(this,e);break;}
          e.x+=dx/dist*v*dt+(T.zig?Math.cos(e.t*4+e.u*6)*T.zig*dt:0);e.y+=dy/dist*v*dt;break;}
      }
      if(e.life&&e.t>=e.life&&!e.dead){e.dead=true;if(this.cfg.onEnd)this.cfg.onEnd(this,e);else if(e.hostile)this.hp-=e.dmg;
        if(e.hostile)this.fxRing(e.x,e.y,40,C.red);}
    }
    update(dt){
      if(this.finished)return;
      this.time+=dt;this.st+=dt;this.cd=Math.max(0,this.cd-dt);
      if(this.reloadT>0){this.reloadT-=dt;if(this.reloadT<=0){this.reloadT=0;this.ammo=this.cfg.mag;}}
      if(this.banner){this.banner.t-=dt;if(this.banner.t<=0)this.banner=null;}
      if(this.msg){this.msg.t-=dt;if(this.msg.t<=0)this.msg=null;}
      this.aim=stepAim(this.aim,this.inp,dt);
      const s=this.cfg.sectors[this.sector];
      while(this.queue.length&&this.queue[0].at<=this.st){const q=this.queue.shift();const T=this.types[q.type];
        const e=this.spawn(q.type,q.x,q.y,{u:q.u});
        if(T.move==='dive'){const al=this.alive();if(al.length)e.tgt=al[Math.floor(q.u*al.length)%al.length].id;}
        this.cfg.spawned?.(this,e);}
      for(const e of this.ents)if(!e.dead)this.move(e,dt);
      this.cfg.tick?.(this,dt);
      this.ents=this.ents.filter(e=>!e.dead||e.type==='beacon');
      this.fx=stepFx(this.fx,dt);
      this.end(this.cfg.check?.(this));if(this.finished)return;
      const pending=this.ents.some(e=>!e.dead&&(e.hostile||e.goal));
      if(s.clear&&!this.queue.length&&!pending&&this.st>2)this.nextSector();
      else if(this.st>=s.limit){if(s.fail)this.end({win:false,reason:s.fail});else{for(const e of this.ents)if(e.hostile||e.type==='civil')e.dead=true;this.nextSector();}}
    }
    result(){const score=Math.max(0,Math.round(this.cfg.score(this)));
      return {score,rank:rankOf(score,this.cfg.ranks),completed:this.outcome==='win',outcome:this.outcome||'abandon',detail:this.cfg.detail(this)};}
    inspect(){return {kind:this.id,code:this.cfg.code,sector:this.sector,sectorName:this.cfg.sectors[Math.min(this.sector,this.cfg.sectors.length-1)].name,time:this.time,
      aim:{...this.aim},ammo:this.ammo,reloading:this.reloadT>0,hp:this.hp,score:this.pts,kills:this.kills,shots:this.shots,finished:this.finished,outcome:this.outcome,
      gauges:this.cfg.gauges(this).map(x=>({label:x.label,v:Math.round(x.v*10)/10,max:x.max})),
      ents:this.ents.filter(e=>!e.dead).map(e=>({id:e.id,type:e.type,x:Math.round(e.x),y:Math.round(e.y),hp:e.hp}))};}
    drawBg(g,W,H){
      const hc=this.env.settings?.highContrast,still=this.env.settings?.reduceMotion,t=still?0:this.time;bg(g,W,H,this.env,'#071016');
      const kind=this.cfg.bg,sec=this.sector;
      if(kind==='euromed'){if(!hc){const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#1a0f2a');gr.addColorStop(.6,'#3a1c3a');gr.addColorStop(1,'#0b1520');g.fillStyle=gr;g.fillRect(0,0,W,H);}
        g.fillStyle=hc?'#222':'#141c2c';for(let i=0;i<12;i++){const h=sec===1?260+(i*71)%220:sec>=2?120+(i*37)%90:80+(i*53)%120;const x=((i*120-t*30*(1+sec*.3))%1440+1440)%1440-80;g.fillRect(x,520-h,90,h);}
        g.strokeStyle=C.magenta+'88';g.lineWidth=2;for(let i=0;i<10;i++){const y=520+((i*22+t*120)%200);g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}}
      else if(kind==='neree'){if(!hc){const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#0b3a4a');gr.addColorStop(1,'#020c14');g.fillStyle=gr;g.fillRect(0,0,W,H);}
        g.fillStyle=hc?'#333':'#0f2a2e';g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=80)g.lineTo(x,600+Math.sin(x*.01+sec)*30);g.lineTo(W,H);g.fill();
        g.fillStyle=C.cyan+'55';for(let i=0;i<18;i++){const y=((700-(i*53+t*40))%700+700)%700;g.beginPath();g.arc((i*173)%W,y,3+(i%3),0,7);g.fill();}}
      else if(kind==='pursuit'){g.fillStyle=hc?'#000':'#0d1626';g.fillRect(0,0,W,300);g.fillStyle=hc?'#222':'#1b1d24';g.beginPath();g.moveTo(560,260);g.lineTo(720,260);g.lineTo(1280,720);g.lineTo(0,720);g.fill();
        g.fillStyle=C.amber;for(let i=0;i<8;i++){const k=((i/8+t*.6)%1);const y=260+k*k*460,w=4+k*16;g.fillRect(640-w/2,y,w,10+k*30);}
        g.fillStyle=hc?'#333':'#16263a';for(let i=0;i<6;i++){g.fillRect(i*80,120-i*10,60,160+i*10);g.fillRect(W-60-i*80,120-i*10,60,160+i*10);}}
      else if(kind==='garlaban'){if(!hc){const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#0a0a24');gr.addColorStop(1,'#2a1a2a');g.fillStyle=gr;g.fillRect(0,0,W,H);}
        g.fillStyle=hc?'#333':'#2b2430';g.beginPath();g.moveTo(0,H);g.lineTo(0,560);g.lineTo(220,470);g.lineTo(430,520);g.lineTo(640,420);g.lineTo(760,450);g.lineTo(900,380);g.lineTo(1100,500);g.lineTo(W,470);g.lineTo(W,H);g.fill();}
      else if(kind==='if'){g.fillStyle=hc?'#000':['#14131a','#16141e','#120f1c','#181420'][sec%4];g.fillRect(0,0,W,H);
        g.strokeStyle=hc?C.paper:'#3a3646';g.lineWidth=3;for(let i=0;i<5;i++){const x=140+i*250;g.beginPath();g.moveTo(x-90,620);g.lineTo(x-90,260);g.arc(x,260,90,Math.PI,0);g.lineTo(x+90,620);g.stroke();}
        g.fillStyle=hc?'#111':'#211d2a';g.fillRect(0,620,W,100);}
    }
    drawEnt(g,e){const T=this.types[e.type],r=e.r*e.s,col=T.color||C.paper;
      switch(T.shape){
        case 'crane':g.fillStyle=C.dim;g.fillRect(e.x-170,e.y-50,340,40);g.fillRect(e.x-20,e.y-10,40,120);g.strokeStyle=C.amber;g.lineWidth=3;g.strokeRect(e.x-170,e.y-50,340,40);
          g.beginPath();g.moveTo(e.x,e.y+110);g.lineTo(e.x,e.y+170);g.stroke();text(g,'KRANOS',e.x,e.y-58,{align:'center',size:14,weight:700,color:C.amber});break;
        case 'net':g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.arc(e.x,e.y,r,0,7);g.stroke();for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(e.x+i*r/2.5,e.y-r*.9);g.lineTo(e.x+i*r/2.5,e.y+r*.9);g.moveTo(e.x-r*.9,e.y+i*r/2.5);g.lineTo(e.x+r*.9,e.y+i*r/2.5);g.stroke();}
          g.fillStyle=col;for(let i=0;i<e.hp;i++)g.fillRect(e.x-r+i*12,e.y-r-12,8,6);
          const k=1-e.t/e.life;g.strokeStyle=k<.3?C.red:C.amber;g.lineWidth=4;g.beginPath();g.arc(e.x,e.y,r+8,-Math.PI/2,-Math.PI/2+k*Math.PI*2);g.stroke();break;
        case 'diver':g.fillStyle=col;g.beginPath();g.arc(e.x,e.y-6,9,0,7);g.fill();g.fillRect(e.x-6,e.y+2,12,16);g.strokeStyle=C.cyan;g.lineWidth=2;g.strokeRect(e.x-6,e.y+2,12,16);break;
        case 'jelly':g.fillStyle=col;g.beginPath();g.arc(e.x,e.y,r,Math.PI,0);g.fill();g.strokeStyle=col;g.lineWidth=2;for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(e.x+i*r/3,e.y);g.lineTo(e.x+i*r/3,e.y+r*.9);g.stroke();}break;
        case 'van':g.fillStyle='#2a3440';g.fillRect(e.x-80*e.s,e.y-60*e.s,160*e.s,120*e.s);g.strokeStyle=C.magenta;g.lineWidth=3;g.strokeRect(e.x-80*e.s,e.y-60*e.s,160*e.s,120*e.s);
          text(g,'NOCTIS',e.x,e.y+30*e.s,{align:'center',size:Math.round(12*e.s),weight:700,color:C.magenta});break;
        case 'tyre':g.fillStyle='#111';g.beginPath();g.arc(e.x,e.y,r,0,7);g.fill();g.strokeStyle=C.paper;g.lineWidth=3;g.stroke();g.strokeRect(e.x-r*.4,e.y-r*.4,r*.8,r*.8);break;
        case 'engine':shape(g,'square',e.x,e.y,r*.8,col);g.strokeStyle=C.red;g.beginPath();g.moveTo(e.x-r*.6,e.y);g.lineTo(e.x+r*.6,e.y);g.stroke();break;
        case 'car':g.fillStyle=col;g.fillRect(e.x-50,e.y-22,100,40);g.fillStyle=C.ink;g.fillRect(e.x-30,e.y-36,60,16);g.strokeStyle=C.paper;g.lineWidth=2;g.strokeRect(e.x-50,e.y-22,100,40);
          text(g,'CIVIL',e.x,e.y+6,{align:'center',size:12,weight:700,color:C.ink});break;
        case 'beacon':{if(e.dead){g.fillStyle=C.dim;g.fillRect(e.x-20,e.y-10,40,20);text(g,'✕',e.x,e.y-20,{align:'center',size:22,color:C.red});break;}
          g.fillStyle=C.green;g.beginPath();g.moveTo(e.x,e.y-70);g.lineTo(e.x+24,e.y);g.lineTo(e.x-24,e.y);g.fill();g.strokeStyle=C.paper;g.lineWidth=2;g.stroke();
          g.fillStyle=C.panel;g.fillRect(e.x-30,e.y+8,60,8);g.fillStyle=C.green;g.fillRect(e.x-30,e.y+8,60*e.hp/100,8);text(g,e.name,e.x,e.y+32,{align:'center',size:12});break;}
        case 'specter':g.globalAlpha=.85;g.fillStyle=col;g.beginPath();g.arc(e.x,e.y-r*.2,r*.8,Math.PI,0);g.lineTo(e.x+r*.8,e.y+r*.8);for(let i=3;i>=0;i--)g.lineTo(e.x-r*.8+i*r*.53,e.y+r*(i%2?.5:.8));g.fill();
          g.globalAlpha=1;g.fillStyle=C.ink;g.fillRect(e.x-r*.35,e.y-r*.3,r*.2,r*.2);g.fillRect(e.x+r*.15,e.y-r*.3,r*.2,r*.2);break;
        case 'lantern':shape(g,'hex',e.x,e.y,r,col,C.paper);for(let i=0;i<e.hp;i++)g.fillRect(e.x-r+i*14,e.y-r-12,10,6);break;
        case 'archive':g.fillStyle=col;g.fillRect(e.x-r*.7,e.y-r,r*1.4,r*2);g.strokeStyle=C.cyan;g.lineWidth=3;g.strokeRect(e.x-r*.7,e.y-r,r*1.4,r*2);
          g.fillStyle=C.ink;for(let i=0;i<4;i++)g.fillRect(e.x-r*.5,e.y-r*.7+i*r*.4,r,3);text(g,'ARCHIVE',e.x,e.y+r+16,{align:'center',size:11,color:C.paper});break;
        default:shape(g,T.shape||'circle',e.x,e.y,r,col);
          if(e.hostile&&e.life){const k=e.t/e.life;if(k>.6){g.strokeStyle=C.red;g.lineWidth=3;g.beginPath();g.arc(e.x,e.y,r+6+(1-k)*30,0,7);g.stroke();}}
          if(e.max>1){g.fillStyle=C.paper;for(let i=0;i<e.hp;i++)g.fillRect(e.x-r+i*12,e.y-r-12,8,6);}
      }}
    draw(g,W,H){
      this.drawBg(g,W,H);
      const order=this.ents.filter(e=>!e.dead||e.type==='beacon').sort((a,b)=>a.z-b.z||a.id-b.id);
      for(const e of order)this.drawEnt(g,e);
      drawFx(g,this.fx);
      crosshair(g,this.aim.x,this.aim.y,this.pickAt(this.aim.x,this.aim.y)?.friendly?C.red:C.paper);
      g.fillStyle=this.env.settings?.highContrast?'#000':'#071016cc';g.fillRect(0,0,W,64);
      text(g,`${this.cfg.code} · ${this.cfg.title.toUpperCase()}`,24,26,{size:18,weight:700,color:C.cyan});
      text(g,this.cfg.sectors[Math.min(this.sector,this.cfg.sectors.length-1)].name+` · ${Math.max(0,Math.ceil(this.cfg.sectors[Math.min(this.sector,this.cfg.sectors.length-1)].limit-this.st))} s`,24,52,{size:14,color:C.paper});
      text(g,'SCORE '+Math.round(this.cfg.score(this)),1256,30,{size:20,weight:700,align:'right',color:C.amber});
      this.cfg.gauges(this).forEach((x,i)=>gauge(g,430+i*200,34,180,x.label,x.v,x.max,x.color));
      for(let i=0;i<this.cfg.mag;i++){g.fillStyle=i<this.ammo?C.amber:C.dim;g.fillRect(1240-i*16,640,10,28);}
      if(this.reloadT>0)text(g,'RECHARGE…',1250,630,{align:'right',size:14,weight:700,color:C.amber});
      else if(!this.ammo)text(g,'VIDE · D',1250,630,{align:'right',size:14,weight:700,color:C.red});
      if(this.banner)text(g,this.banner.text,640,330,{size:36,align:'center',weight:700,color:C.amber});
      if(this.msg)text(g,this.msg.text,640,120,{size:18,align:'center',weight:700,color:this.msg.color});
      helpLine(g,this.cfg.help);
    }
  }

  // Bot générique du moteur de rails : vise au clavier, ne tire que si la cible sous le viseur est hostile.
  function railBot(G,dt){
    if(G.finished)return;
    const cands=G.ents.filter(e=>!e.dead&&e.solid&&!e.friendly&&(e.hostile||e.goal)&&e.x>40&&e.x<1240);
    let best=null,bp=-1;
    for(const e of cands){let p;if(G.cfg.canHit&&!G.cfg.canHit(G,e))continue;
      if(e.hostile){const b=G.byId(e.tgt);p=e.life?1+e.t/e.life:b?2-Math.hypot(e.x-b.x,e.y-b.y)/800:1;}
      else p=e.type==='engine'?.8:e.type==='net'?.9+e.t/e.life:.6;
      p-=Math.hypot(e.x-G.aim.x,e.y-G.aim.y)/4000;
      if(p>bp){bp=p;best=e;}}
    const ammo=G.ammo;if(!ammo||(!best&&ammo<G.cfg.mag))G.key('KeyD',true,{repeat:false}),G.key('KeyD',false,{repeat:false});
    if(!best){for(const k of Object.keys(KEYMAP))G.key(k,false);return;}
    const tx=best.type==='net'?best.x+best.r*best.s*.62:best.x,ty=best.y,dx=tx-G.aim.x,dy=ty-G.aim.y,tol=14;
    G.key('ArrowRight',dx>tol);G.key('ArrowLeft',dx<-tol);G.key('ArrowDown',dy>tol);G.key('ArrowUp',dy<-tol);
    const under=G.pickAt(G.aim.x,G.aim.y);
    if(under&&!under.friendly&&(under.hostile||under.goal)&&(!G.cfg.canHit||G.cfg.canHit(G,under))&&G.cd<=0&&ammo>0){G.key('Space',true,{repeat:false});G.key('Space',false,{repeat:false});}
  }

  // =====================================================================
  // AR04 Mecha Horizon — duel en cockpit, esquive latérale, bouclier, surchauffe.
  const MECHA=Object.freeze({rounds:3,time:60,shotHeat:20,cool:24,overheat:100,unlock:35,dmg:2,core:5,guardEvery:[7,5.5,4.5,3.5],guardFor:[1,1.4,1.8,2.2],guardCut:.25,shotCd:.18,strafe:1.15,shieldDrain:40,shieldRegen:14,
    width:.22,fireEvery:[3.4,2.7,2.2,1.8],salvo:[2,3,3,4],travel:[1.45,1.2,1,.85],shotDmg:[5,7,8,9],moveSpeed:[.35,.5,.65,.8],scale:420});
  // Une salve touche si le cockpit est encore dans la colonne visée à l'arrivée (largeur MECHA.width).
  const salvoHits=(px,shotX,width=MECHA.width)=>Math.abs(px-shotX)<width;
  const mechaScreenX=(ex,px)=>640+(ex-px)*MECHA.scale;
  function mechaHit(ex,ey,x,y){if(Math.hypot(x-ex,y-(ey-40))<26)return 'core';if(Math.abs(x-ex)<80&&y>ey-140&&y<ey+120)return 'body';return null;}
  function roundWinner(php,ehp,timeout){if(ehp<=0&&php>0)return 'player';if(php<=0&&ehp>0)return 'ai';if(php<=0&&ehp<=0)return 'draw';if(!timeout)return null;return php>ehp?'player':ehp>php?'ai':'draw';}

  class MechaGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);this.r=rng(String(env.seed)+'|mecha');this.inp={};this.wins={player:0,ai:0};this.log=[];this.round=0;
      this.finished=false;this.reason='';this.outcome=null;this.dealt=0;this.shots=0;this.hits=0;this.dodged=0;this.blocked=0;this.time=0;this.fx=[];this.newRound();}
    newRound(){this.round++;this.php=100;this.ehp=100;this.px=0;this.ex=(this.r()-.5)*1.2;this.goalX=this.ex;this.moveT=1;this.fireT=2.5;this.guardT=MECHA.guardEvery[this.d];this.guard=0;this.queued=[];this.salvos=[];this.clock=MECHA.time;
      this.heat=0;this.locked=false;this.shield=100;this.cd=0;this.aimY=340;this.aimOff=0;this.banner={text:'MANCHE '+this.round,t:1.4};this.between=0;}
    start(){} pause(){this.inp={};} resume(){} stop(){this.inp={};}
    key(code,down,ev){if(KEYMAP[code]){this.inp[KEYMAP[code]]=down;return true;}
      if(code==='Space'||code==='KeyF'){if(down&&!ev?.repeat)this.fire(640+this.aimOff,this.aimY);return true;}
      if(code==='KeyD'||code==='KeyK'){this.inp.shield=down;return true;}return false;}
    pointer(type,x,y){if(type==='move'||type==='down'){this.aimOff=clamp(x-640,-300,300);this.aimY=clamp(y,140,560);}if(type==='down')this.fire(640+this.aimOff,this.aimY);}
    fire(x,y){if(this.finished||this.banner||this.between>0||this.cd>0||this.locked||this.inp.shield)return null;
      this.cd=MECHA.shotCd;this.heat+=MECHA.shotHeat;this.shots++;if(this.heat>=MECHA.overheat){this.locked=true;}
      const h=mechaHit(mechaScreenX(this.ex,this.px),this.ey(),x,y);this.fx.push({kind:'ring',x,y,r:12,t:0,T:.3,color:h?C.amber:C.paper});
      if(h){const dmg=Math.max(1,Math.round((h==='core'?MECHA.core:MECHA.dmg)*(this.guard>0?MECHA.guardCut:1)));this.ehp=Math.max(0,this.ehp-dmg);this.dealt+=dmg;this.hits++;}return h;}
    ey(){return 330+Math.sin(this.time*2)*6;}
    update(dt){if(this.finished)return;this.time+=dt;this.fx=stepFx(this.fx,dt);
      if(this.banner){this.banner.t-=dt;if(this.banner.t<=0)this.banner=null;else return;}
      if(this.between>0){this.between-=dt;if(this.between<=0){const w=this.wins;if(w.player>=2||w.ai>=2||this.round>=MECHA.rounds){this.finished=true;this.outcome=w.player>=2?'player':w.ai>=2?'ai':w.player>w.ai?'player':w.ai>w.player?'ai':'draw';
        this.reason=this.outcome==='player'?'Duel gagné':this.outcome==='ai'?'Duel perdu':'Égalité';}else this.newRound();}return;}
      this.clock-=dt;this.cd=Math.max(0,this.cd-dt);
      const mv=(this.inp.right?1:0)-(this.inp.left?1:0);this.px=clamp(this.px+mv*MECHA.strafe*dt,-1.3,1.3);
      this.aimY=clamp(this.aimY+((this.inp.down?1:0)-(this.inp.up?1:0))*300*dt,140,560);
      this.heat=Math.max(0,this.heat-MECHA.cool*dt);if(this.locked&&this.heat<=MECHA.unlock)this.locked=false;
      this.shield=this.inp.shield?Math.max(0,this.shield-MECHA.shieldDrain*dt):Math.min(100,this.shield+MECHA.shieldRegen*dt);
      // IA ennemie : déplacements et salves visées sur la position actuelle du cockpit.
      this.moveT-=dt;if(this.moveT<=0){this.moveT=1+this.r()*1.6;this.goalX=(this.r()-.5)*2.2;}
      const sp=MECHA.moveSpeed[this.d];this.ex+=clamp(this.goalX-this.ex,-sp*dt,sp*dt);
      this.fireT-=dt;if(this.fireT<=0){this.fireT=MECHA.fireEvery[this.d]*(.85+this.r()*.3);for(let i=0;i<MECHA.salvo[this.d];i++)this.queued.push({at:i*.22});}
      if(this.guard>0)this.guard-=dt;else{this.guardT-=dt;if(this.guardT<=0){this.guardT=MECHA.guardEvery[this.d]*(.8+this.r()*.4);this.guard=MECHA.guardFor[this.d];}}
      for(const q of this.queued)q.at-=dt;
      while(this.queued.length&&this.queued[0].at<=0){this.queued.shift();const T=MECHA.travel[this.d];this.salvos.push({x:this.px+(this.r()-.5)*.08,from:this.ex,t:0,T});}
      for(const s of this.salvos){s.t+=dt;if(s.t>=s.T){s.done=true;
        if(salvoHits(this.px,s.x)){if(this.inp.shield&&this.shield>0){this.blocked++;this.fx.push({kind:'ring',x:640,y:420,r:90,t:0,T:.4,color:C.cyan});}
          else{this.php=Math.max(0,this.php-MECHA.shotDmg[this.d]);this.fx.push({kind:'ring',x:640,y:560,r:120,t:0,T:.4,color:C.red});}}
        else this.dodged++;}}
      this.salvos=this.salvos.filter(s=>!s.done);
      const o=roundWinner(this.php,this.ehp,this.clock<=0);
      if(o){if(o!=='draw')this.wins[o]++;this.log.push(o);this.between=1.6;this.salvos=[];this.queued=[];this.banner={text:o==='player'?'MANCHE GAGNÉE':o==='ai'?'MANCHE PERDUE':'MANCHE NULLE',t:1.4};}
    }
    result(){const o=this.outcome||'abandon',score=this.dealt*40+this.wins.player*4000+this.dodged*50+this.blocked*30+(o==='player'?6000:0);
      return {score,rank:rankOf(score,[[24000,'S'],[19000,'A'],[13000,'B'],[7000,'C']]),completed:o==='player',outcome:o,
        detail:`${o==='player'?'Victoire':o==='ai'?'Défaite':o==='draw'?'Égalité':'Interrompu'} · manches ${this.wins.player}–${this.wins.ai} · ${this.dealt} dégâts · ${this.dodged} tirs esquivés, ${this.blocked} bloqués`};}
    inspect(){return {kind:'mecha',round:this.round,wins:{...this.wins},php:this.php,ehp:this.ehp,px:this.px,ex:this.ex,heat:this.heat,locked:this.locked,guard:this.guard>0,shield:this.shield,
      clock:this.clock,salvos:this.salvos.map(s=>({x:s.x,left:s.T-s.t})),finished:this.finished,outcome:this.outcome};}
    draw(g,W,H){const hc=this.env.settings?.highContrast;bg(g,W,H,this.env,'#0a1018');
      const shift=-this.px*160;
      if(!hc){const gr=g.createLinearGradient(0,0,0,400);gr.addColorStop(0,'#1d1030');gr.addColorStop(1,'#3a2440');g.fillStyle=gr;g.fillRect(0,0,W,400);}
      g.fillStyle=hc?'#222':'#1e2a30';g.fillRect(0,400,W,H-400);g.strokeStyle=C.cyan;g.lineWidth=2;g.beginPath();g.moveTo(0,400);g.lineTo(W,400);g.stroke();
      g.strokeStyle=C.cyan+'55';for(let i=-8;i<=8;i++){g.beginPath();g.moveTo(640+i*60+shift*.3,400);g.lineTo(640+i*260+shift,H);g.stroke();}
      g.fillStyle=hc?'#333':'#2a2038';for(let i=0;i<10;i++){const x=((i*170+shift*.5)%1500+1500)%1500-100;g.fillRect(x,300-(i*37)%80,80,100+(i*37)%80);}
      // Robot ennemi fictif « Basalte ».
      const sx=mechaScreenX(this.ex,this.px),sy=this.ey();
      g.fillStyle=C.magenta;g.fillRect(sx-70,sy-120,140,170);g.fillRect(sx-110,sy-100,36,110);g.fillRect(sx+74,sy-100,36,110);g.fillRect(sx-60,sy+50,40,70);g.fillRect(sx+20,sy+50,40,70);
      g.fillStyle=C.ink;g.fillRect(sx-40,sy-150,80,34);g.fillStyle=C.amber;g.beginPath();g.arc(sx,sy-40,24,0,7);g.fill();g.strokeStyle=C.paper;g.lineWidth=2;g.stroke();
      if(this.guard>0){g.fillStyle=C.cyan;g.fillRect(sx-100,sy-80,200,26);g.fillRect(sx-100,sy-40,200,26);g.strokeStyle=C.paper;g.strokeRect(sx-100,sy-80,200,66);text(g,'GARDE ×¼',sx,sy+70,{align:'center',size:13,weight:700,color:C.cyan});}
      text(g,'BASALTE',sx,sy-160,{align:'center',size:13,weight:700,color:C.magenta});
      // Salves visibles : projectiles qui grossissent en approchant, colonne d'impact au sol.
      for(const s of this.salvos){const k=s.t/s.T,x=lerp(mechaScreenX(s.from,this.px),mechaScreenX(s.x,this.px),k),y=lerp(sy-40,560,k);
        g.strokeStyle=C.red;g.lineWidth=2;g.strokeRect(mechaScreenX(s.x,this.px)-MECHA.width*MECHA.scale,600,MECHA.width*MECHA.scale*2,20);
        shape(g,'diamond',x,y,8+k*26,C.red,C.paper);}
      drawFx(g,this.fx);
      crosshair(g,640+this.aimOff,this.aimY,this.locked?C.red:C.paper);
      // Cockpit et HUD.
      g.strokeStyle=C.cyan;g.lineWidth=6;g.beginPath();g.moveTo(0,90);g.lineTo(180,130);g.lineTo(180,600);g.lineTo(0,680);g.moveTo(W,90);g.lineTo(W-180,130);g.lineTo(W-180,600);g.lineTo(W,680);g.stroke();
      if(this.inp.shield&&this.shield>0){g.strokeStyle=C.cyan;g.lineWidth=4;g.beginPath();g.arc(640,700,420,Math.PI,0);g.stroke();text(g,'BOUCLIER',640,300,{align:'center',size:14,color:C.cyan});}
      gauge(g,40,40,360,'Votre mecha',this.php,100,C.cyan);gauge(g,880,40,360,'Basalte',this.ehp,100,C.magenta);
      gauge(g,24,640,140,this.locked?'SURCHAUFFE':'Chaleur arme',this.heat,100,this.locked?C.red:C.amber);gauge(g,1116,640,140,'Bouclier',this.shield,100,C.cyan);
      text(g,String(Math.max(0,Math.ceil(this.clock))),640,58,{size:30,align:'center',weight:700,color:C.amber});
      text(g,`Manches ${'◆'.repeat(this.wins.player)}${'◇'.repeat(2-Math.min(2,this.wins.player))}  ${'◆'.repeat(this.wins.ai)}${'◇'.repeat(2-Math.min(2,this.wins.ai))}`,640,86,{align:'center',size:14});
      if(this.banner)text(g,this.banner.text,640,240,{size:44,align:'center',weight:700,color:C.amber});
      helpLine(g,'← → esquiver/aligner · ↑ ↓ viser · Espace/F tirer · D bouclier · 2 manches gagnantes');
    }
  }
  function mechaBot(G){
    if(G.finished)return;
    const threat=G.salvos.find(s=>s.T-s.t<.5&&salvoHits(G.px,s.x,MECHA.width+.06));
    let shield=false,mv=0;
    if(threat){const away=G.px>=threat.x?1:-1,room=Math.abs(G.px+away*.4)<1.25;if(G.shield>25&&(!room||threat.T-threat.t<.18))shield=true;else mv=room?away:-away;}
    else{const dx=G.ex-G.px;if(Math.abs(dx)>.04)mv=Math.sign(dx);}
    G.key('KeyD',shield);G.key('ArrowRight',mv>0);G.key('ArrowLeft',mv<0);
    const ty=G.ey()-40;G.key('ArrowDown',G.aimY<ty-8);G.key('ArrowUp',G.aimY>ty+8);
    if(!shield&&G.guard<=0&&!G.locked&&G.heat<80&&G.cd<=0&&mechaHit(mechaScreenX(G.ex,G.px),G.ey(),640+G.aimOff,G.aimY)){G.key('Space',true,{repeat:false});G.key('Space',false,{repeat:false});}
  }

  // =====================================================================
  // A11 Port Defender — interceptions à explosion circulaire, 3 batteries, 6 vagues.
  const DEF=Object.freeze({waves:6,batteries:[[120,640],[640,650],[1160,640]],sites:[[320,'Grue Nord'],[490,'Quai Fort'],[790,'Quai Rive'],[960,'Grue Sud']],ground:650,
    ammo:[14,11,9,8],shot:820,blast:62,grow:.32,hold:.3,shrink:.3,chain:36});
  // Rayon d'une explosion d'interception à l'âge t (croissance, palier, décroissance).
  function blastRadius(t,R=DEF.blast){if(t<0)return 0;if(t<DEF.grow)return R*t/DEF.grow;if(t<DEF.grow+DEF.hold)return R;const k=(t-DEF.grow-DEF.hold)/DEF.shrink;return k<1?R*(1-k):0;}
  const blastLife=()=>DEF.grow+DEF.hold+DEF.shrink;
  const flightTime=(from,to,speed=DEF.shot)=>Math.hypot(to[0]-from[0],to[1]-from[1])/speed;
  function defenderWave(w,d,seed){const r=rng(seed+'|wave'+w),n=Math.round((5+2*w)*DM.count[d]),sp=(34+9*w)*DM.speed[d],out=[];
    for(let i=0;i<n;i++){const kind=w>=4&&r()<.25?'split':w>=2&&r()<.3?'drone':'missile';out.push({at:i*(15/n)+r()*.6,x:80+r()*1120,kind,speed:sp*(kind==='drone'?.8:1),u:r(),v:r()});}
    return out;}
  class DefenderGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);this.seed=String(env.seed);this.aim={x:640,y:360};this.inp={};this.time=0;this.pts=0;this.kills=0;this.fired=0;
      this.sites=DEF.sites.map(([x,name])=>({x,name,ok:true}));this.bats=DEF.batteries.map(([x,y])=>({x,y,ammo:0,ok:true}));this.mis=[];this.shots=[];this.blasts=[];this.fx=[];
      this.wave=0;this.finished=false;this.reason='';this.outcome=null;this.nid=0;this.nextWave();}
    nextWave(){this.wave++;if(this.wave>DEF.waves){this.end();return;}this.queue=defenderWave(this.wave,this.d,this.seed);this.wt=0;this.pause_=0;
      for(const b of this.bats){b.ok=true;b.ammo=DEF.ammo[this.d];}this.banner={text:`VAGUE ${this.wave}/${DEF.waves}`,t:1.8};}
    end(){this.finished=true;const n=this.sites.filter(s=>s.ok).length;this.outcome=n?'win':'lose';this.reason=n?`${n} installation(s) intacte(s)`:'Port détruit';}
    start(){} pause(){this.inp={};} resume(){} stop(){this.inp={};}
    key(code,down,ev){if(KEYMAP[code]){this.inp[KEYMAP[code]]=down;return true;}
      const pick={Space:-1,KeyD:0,KeyF:1,KeyK:2}[code];if(pick!==undefined){if(down&&!ev?.repeat)this.fire(this.aim.x,this.aim.y,pick);return true;}return false;}
    pointer(type,x,y){if(type==='move'||type==='down')this.aim={x:clamp(x,20,1260),y:clamp(y,60,600)};if(type==='down')this.fire(this.aim.x,this.aim.y,-1);}
    targets(){return [...this.sites.filter(s=>s.ok).map(s=>({x:s.x,y:DEF.ground,site:s})),...this.bats.filter(b=>b.ok).map(b=>({x:b.x,y:b.y,bat:b}))];}
    fire(x,y,which){if(this.finished)return null;y=Math.min(y,600);
      let b=which>=0?this.bats[which]:null;
      if(!b||!b.ok||b.ammo<=0){const av=this.bats.filter(t=>t.ok&&t.ammo>0);if(!av.length)return null;b=av.reduce((a,c)=>Math.abs(c.x-x)<Math.abs(a.x-x)?c:a);}
      b.ammo--;this.fired++;const s={x0:b.x,y0:b.y-20,x:b.x,y:b.y-20,tx:x,ty:y,t:0,T:flightTime([b.x,b.y-20],[x,y])};this.shots.push(s);return s;}
    update(dt){if(this.finished)return;this.time+=dt;this.fx=stepFx(this.fx,dt);
      if(this.banner){this.banner.t-=dt;if(this.banner.t<=0)this.banner=null;}
      this.aim=stepAim(this.aim,this.inp,dt,700,[20,60,1260,600]);
      this.wt+=dt;
      while(this.queue.length&&this.queue[0].at<=this.wt){const q=this.queue.shift(),T=this.targets();if(!T.length)break;const tg=T[Math.floor(q.u*T.length)%T.length];
        this.mis.push({id:++this.nid,x:q.x,y:40,x0:q.x,tx:tg.x,ty:tg.y,speed:q.speed,kind:q.kind,t:0,u:q.v,split:q.kind==='split'});}
      for(const s of this.shots){s.t+=dt;const k=Math.min(1,s.t/s.T);s.x=lerp(s.x0,s.tx,k);s.y=lerp(s.y0,s.ty,k);if(k>=1){s.done=true;this.blasts.push({x:s.tx,y:s.ty,t:0,R:DEF.blast});}}
      this.shots=this.shots.filter(s=>!s.done);
      for(const b of this.blasts)b.t+=dt;
      const born=[];
      for(const m of this.mis){m.t+=dt;const dx=m.tx-m.x,dy=m.ty-m.y,dist=Math.hypot(dx,dy);
        if(dist<10){m.dead=true;this.impact(m);continue;}
        m.x+=dx/dist*m.speed*dt+(m.kind==='drone'?Math.sin(m.t*3+m.u*6)*50*dt:0);m.y+=dy/dist*m.speed*dt;
        if(m.split&&m.y>260){m.split=false;const T=this.targets();if(T.length){const tg=T[Math.floor(m.u*97)%T.length];born.push({id:++this.nid,x:m.x,y:m.y,x0:m.x,tx:tg.x,ty:tg.y,speed:m.speed,kind:'missile',t:0,u:m.u});}}
        if(this.blasts.some(b=>Math.hypot(b.x-m.x,b.y-m.y)<blastRadius(b.t,b.R))){m.dead=true;this.kills++;this.pts+=(m.kind==='missile'?25:50)*this.wave;born.push({blast:{x:m.x,y:m.y,t:0,R:DEF.chain}});continue;}
        if(m.y>=m.ty){m.dead=true;this.impact(m);}}
      for(const b of born){if(b.blast)this.blasts.push(b.blast);else this.mis.push(b);}
      this.mis=this.mis.filter(m=>!m.dead);this.blasts=this.blasts.filter(b=>b.t<blastLife());
      if(!this.sites.some(s=>s.ok)){this.end();return;}
      if(!this.queue.length&&!this.mis.length&&!this.shots.length){this.pause_+=dt;if(this.pause_>=1.2){
        const ammo=this.bats.reduce((s,b)=>s+b.ammo,0),ok=this.sites.filter(s=>s.ok).length;this.pts+=ammo*5+ok*100;
        this.fx.push({kind:'text',text:`Bonus +${ammo*5+ok*100}`,x:640,y:300,t:0,T:1.6,color:C.amber});this.nextWave();}}
    }
    impact(m){const s=this.sites.find(s=>s.ok&&Math.abs(s.x-m.tx)<5&&m.ty===DEF.ground),b=this.bats.find(b=>b.ok&&Math.abs(b.x-m.tx)<5&&m.ty===b.y);
      if(s){s.ok=false;this.fx.push({kind:'text',text:s.name+' touché',x:s.x,y:560,t:0,T:1.6,color:C.red});}
      else if(b){b.ok=false;b.ammo=0;}
      this.fx.push({kind:'ring',x:m.x,y:m.y,r:50,t:0,T:.6,color:C.red});}
    result(){const ok=this.sites.filter(s=>s.ok).length,score=Math.max(0,Math.round(this.pts+(this.outcome==='win'?ok*1500:0)));
      return {score,rank:rankOf(score,[[14000,'S'],[10000,'A'],[6500,'B'],[3000,'C']]),completed:this.outcome==='win',outcome:this.outcome||'abandon',
        detail:`${this.reason||'Interrompu'} · vague ${Math.min(this.wave,DEF.waves)}/${DEF.waves} · ${this.kills} interceptions · ${this.fired} tirs`};}
    inspect(){return {kind:'defender',wave:this.wave,sites:this.sites.map(s=>({name:s.name,ok:s.ok})),batteries:this.bats.map(b=>({x:b.x,ok:b.ok,ammo:b.ammo})),
      missiles:this.mis.map(m=>({x:Math.round(m.x),y:Math.round(m.y),kind:m.kind})),blasts:this.blasts.length,score:this.pts,finished:this.finished,outcome:this.outcome};}
    draw(g,W,H){const hc=this.env.settings?.highContrast;bg(g,W,H,this.env,'#081018');
      if(!hc){const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#0a0c22');gr.addColorStop(1,'#1a2a3a');g.fillStyle=gr;g.fillRect(0,0,W,H);}
      g.fillStyle=hc?'#0a2a3a':'#0c3448';g.fillRect(0,DEF.ground+10,W,H-DEF.ground);text(g,'VIEUX-PORT',640,700,{align:'center',size:12,color:C.cyan});
      g.fillStyle=hc?'#333':'#16202c';g.beginPath();g.moveTo(560,DEF.ground);g.lineTo(640,470);g.lineTo(720,DEF.ground);g.fill();
      for(const s of this.sites){if(!s.ok){g.fillStyle=C.dim;g.fillRect(s.x-30,DEF.ground-10,60,10);text(g,'✕',s.x,DEF.ground-16,{align:'center',size:18,color:C.red});continue;}
        g.fillStyle=C.amber;if(s.name.startsWith('Grue')){g.fillRect(s.x-6,DEF.ground-90,12,90);g.fillRect(s.x-40,DEF.ground-90,80,10);}else g.fillRect(s.x-40,DEF.ground-26,80,26);
        g.strokeStyle=C.paper;g.lineWidth=1;g.strokeRect(s.x-40,DEF.ground-26,80,26);text(g,s.name,s.x,DEF.ground+28,{align:'center',size:11});}
      this.bats.forEach((b,i)=>{g.fillStyle=b.ok?C.cyan:C.dim;g.beginPath();g.moveTo(b.x-34,b.y+10);g.lineTo(b.x,b.y-26);g.lineTo(b.x+34,b.y+10);g.fill();
        text(g,['D','F','K'][i]+' · '+b.ammo,b.x,b.y+30,{align:'center',size:13,weight:700,color:b.ok?C.paper:C.red});});
      for(const m of this.mis){g.strokeStyle=m.kind==='drone'?C.magenta+'88':C.red+'88';g.lineWidth=2;g.beginPath();g.moveTo(m.x0,40);g.lineTo(m.x,m.y);g.stroke();
        shape(g,m.kind==='drone'?'diamond':m.kind==='split'?'hex':'tri',m.x,m.y,m.kind==='missile'?7:10,m.kind==='drone'?C.magenta:C.red,C.paper);}
      for(const s of this.shots){g.strokeStyle=C.cyan;g.lineWidth=2;g.beginPath();g.moveTo(s.x0,s.y0);g.lineTo(s.x,s.y);g.stroke();text(g,'×',s.tx,s.ty+5,{align:'center',size:16,color:C.cyan});}
      for(const b of this.blasts){const r=blastRadius(b.t,b.R);g.strokeStyle=C.amber;g.lineWidth=3;g.fillStyle=C.amber+'33';g.beginPath();g.arc(b.x,b.y,r,0,7);g.fill();g.stroke();}
      drawFx(g,this.fx);crosshair(g,this.aim.x,this.aim.y,C.paper);
      text(g,'A11 · PORT DEFENDER',24,30,{size:18,weight:700,color:C.cyan});text(g,`Vague ${Math.min(this.wave,DEF.waves)}/${DEF.waves} · installations ${this.sites.filter(s=>s.ok).length}/4`,24,54,{size:14});
      text(g,'SCORE '+this.pts,1256,30,{size:20,weight:700,align:'right',color:C.amber});
      if(this.banner)text(g,this.banner.text,640,300,{size:40,align:'center',weight:700,color:C.amber});
      helpLine(g,'Flèches/souris viser · Espace batterie la plus proche · D/F/K batterie gauche/centre/droite · garder au moins 1 installation');
    }
  }
  const defBotMem=new WeakMap();
  function defenderBot(G,dt){
    if(G.finished)return;const mem=defBotMem.get(G)||{cd:0};defBotMem.set(G,mem);mem.cd-=dt;if(mem.cd>0)return;
    const covered=[...G.shots.map(s=>({x:s.tx,y:s.ty,t:s.T-s.t})),...G.blasts.map(b=>({x:b.x,y:b.y,t:0}))];
    const list=G.mis.filter(m=>m.y>70).sort((a,b)=>(a.ty-a.y)/a.speed-(b.ty-b.y)/b.speed);
    for(const m of list){const dx=m.tx-m.x,dy=m.ty-m.y,dist=Math.hypot(dx,dy);
      const bat=G.bats.filter(b=>b.ok&&b.ammo>0).sort((a,b)=>Math.abs(a.x-m.x)-Math.abs(b.x-m.x))[0];if(!bat)return;
      let px=m.x,py=m.y;for(let i=0;i<3;i++){const tt=flightTime([bat.x,bat.y-20],[px,py])+DEF.grow*.6;const k=Math.min(dist,m.speed*tt);px=m.x+dx/dist*k;py=m.y+dy/dist*k;}
      if(py>600)continue;
      if(covered.some(c=>Math.hypot(c.x-px,c.y-py)<DEF.blast*.8))continue;
      G.pointer('down',px,py);mem.cd=.25;return;}
  }

  const mod=(id,Game,controls,options,bot)=>Object.freeze({id,kind:'arcade',controls,options:options||(()=>[]),create:env=>new Game(env),bot});
  const rail=id=>class extends RailGame{constructor(env){super(env,id);}};
  const MODULES=Object.freeze({
    'rail-euromed':mod('rail-euromed',rail('rail-euromed'),['Flèches ou souris : viser · Espace/F ou clic : tirer · D : recharger','3 secteurs d’Euromed puis la drone-grue : tirer ses 3 points faibles ambrés','Un drone cerclé de rouge va tirer : l’abattre avant ; blindage à 0 = échec'],null,railBot),
    'rail-neree':mod('rail-neree',rail('rail-neree'),['Flèches ou souris : viser · Espace/F ou clic : tirer · D : recharger','Tirer sur le bord des filets pour libérer les plongeurs, jamais sur eux','Neutraliser les méduses-drones ; sauver assez de plongeurs avant la fin de l’oxygène'],null,railBot),
    'rail-pursuit':mod('rail-pursuit',rail('rail-pursuit'),['Flèches ou souris : viser · Espace/F ou clic : tirer · D : recharger','Moteur ou deux pneus détruits = fourgon stoppé ; stopper les 3 avant la sortie de la ville','Toucher un civil fait fuir le convoi ; abattre les drones qui visent votre véhicule'],null,railBot),
    'rail-garlaban':mod('rail-garlaban',rail('rail-garlaban'),['Flèches ou souris : viser · Espace/F ou clic : tirer · D : recharger','Des drones foncent sur 3 balises de secours ; les abattre avant l’impact','Victoire : au moins une balise debout après 5 vagues'],null,railBot),
    'rail-if':mod('rail-if',rail('rail-if'),['Flèches ou souris : viser · Espace/F ou clic : tirer · D : recharger','Spectres holographiques : enchaîner pour le combo ×2 à ×4 ; un tir manqué casse le combo','Ne pas toucher les archives ; atteindre le seuil de score après 4 salles'],null,railBot),
    mecha:mod('mecha',MechaGame,['← → : déplacer le cockpit (esquiver/aligner) · ↑ ↓ : viser · souris : viser','Espace/F : tirer (surchauffe !) · D maintenu : bouclier limité','Salves rouges : quitter la colonne marquée au sol ; 2 manches gagnantes sur 3'],null,mechaBot),
    defender:mod('defender',DefenderGame,['Flèches ou souris : placer le point d’interception','Espace/clic : batterie la plus proche · D/F/K : batterie gauche/centre/droite','6 vagues ; munitions limitées par vague ; garder au moins une installation'],null,defenderBot)
  });

  const API=Object.freeze({version:'0.79.0',MODULES,rng,hash,DM,
    core:{AIM,stepAim,hitCircle,pickAt,railSchedule,comboMult},
    rail:{RAIL,RailGame,railBot},
    mecha:{MECHA,salvoHits,mechaScreenX,mechaHit,roundWinner,MechaGame},
    defender:{DEF,blastRadius,blastLife,flightTime,defenderWave,DefenderGame}});
  root.__SOMA_ARCADE79_RAIL__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
