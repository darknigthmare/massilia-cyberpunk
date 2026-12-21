/* SOMA v79 arcade — famille « lots » du Circuit 16 : PR02 Hikari Claw, PR03 Bridge Drop, PR04 Ring Lift, PR05 Push Parade,
 * PR06 Capsule Hikari, PR07 Mini Mecha Capsule, PR08 Memory Capsule, PR09 Ticket Lab, PR10 Stack Light, PR11 Lucky Route,
 * PR12 Prize Workshop.
 * Lots cosmétiques, fictifs et gratuits : aucune mise, aucun paiement, aucun tirage ni taux caché. Chaque règle de prise est
 * déterministe et affichée ; seules la disposition initiale et les séquences de défi dérivent de la graine (PRNG déterministe).
 * Coordonnées virtuelles 1280×720 ; les cœurs de règles sont purs et exportés pour Node. */
(function(root){
  'use strict';
  const C={cyan:'#59d9d2',magenta:'#df5ca4',amber:'#e7ba74',ink:'#071016',paper:'#eee9dd',dim:'#5d6b70',panel:'#0d1c22',red:'#d77161'};
  const DIFFS=['initiation','normal','expert','master'];
  const dIndex=d=>Math.max(0,DIFFS.indexOf(d));
  function hash(text){let h=2166136261>>>0;for(const ch of String(text)){h^=ch.codePointAt(0);h=Math.imul(h,16777619)>>>0;}return h>>>0;}
  function rng(seed){let a=(typeof seed==='number'?seed:hash(seed))>>>0;
    return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rankOf=(score,table)=>table.find(([min])=>score>=min)?.[1]||'D';
  function text(g,s,x,y,{size=16,color=C.paper,align='left',weight=400}={}){g.font=`${weight} ${size}px monospace`;g.fillStyle=color;g.textAlign=align;g.fillText(s,x,y);}
  function bg(g,W,H,env,col='#071016'){g.fillStyle=env?.settings?.highContrast?'#000':col;g.fillRect(0,0,W,H);}
  const TAU=Math.PI*2,LIMIT=330,ARROWS=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  const pct=v=>Math.round(Math.max(0,v)*100)+' %';
  function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  // Formes distinctes doublant les couleurs (accessibilité).
  function shape(g,kind,x,y,s,color,rot=0){g.fillStyle=color;g.beginPath();
    if(kind==='circle')g.arc(x,y,s,0,TAU);
    else if(kind==='square')g.rect(x-s,y-s,2*s,2*s);
    else if(kind==='diamond'){g.moveTo(x,y-s);g.lineTo(x+s,y);g.lineTo(x,y+s);g.lineTo(x-s,y);g.closePath();}
    else{const a=rot*Math.PI/2;for(let i=0;i<3;i++){const t=a-Math.PI/2+i*TAU/3;i?g.lineTo(x+Math.cos(t)*s,y+Math.sin(t)*s):g.moveTo(x+Math.cos(t)*s,y+Math.sin(t)*s);}g.closePath();}
    g.fill();}

  // =====================================================================
  // Catalogue des lots (cosmétiques, fictifs) : id préfixé par l'engine, globalement unique.
  const LOT=(engine,list)=>list.map(([id,name])=>[engine+'-'+id,Object.freeze({name,engine})]);
  const CLAW3_SET=[['renard-neon','Renard néon',.42,38],['poulpe-hikari','Poulpe Hikari',.5,42],['gabian-pixel','Gabian pixel',.38,34],
    ['chat-mistral','Chat Mistral',.46,36],['tortue-calanque','Tortue des Calanques',.56,44],['oursin-glow','Oursin luminescent',.52,32]];
  const BRIDGE_BOXES=[['boite-tram-hikari','Boîte « Tram Hikari »',200,80],['boite-phare-planier','Boîte « Phare de Planier »',220,90],
    ['boite-navette-frioul','Boîte « Navette du Frioul »',230,95],['boite-gabian-geant','Boîte « Gabian géant »',240,100]];
  const RING_LOTS=[['lanterne-cours-julien','Lanterne du Cours Julien',22],['mini-bonne-mere','Mini Bonne Mère',18],['casque-mistral','Casque Mistral',15],['orque-frioul','Orque du Frioul',12]];
  const PUSH_FIGS=[['figurine-gabian','Figurine Gabian de parade'],['figurine-sardine','Figurine Sardine du Vieux-Port'],['figurine-santon-neon','Figurine Santon néon'],['figurine-cigale','Figurine Cigale rétro']];
  const CATALOGS=Object.freeze({
    'capsule-hikari':Object.freeze({code:'PR06',title:'Capsule Hikari',kind:'Figurines kawaii-cyber',items:[['chaton-led','Chaton LED'],['lapin-holo','Lapin holo'],['gabian-kawaii','Gabian kawaii'],['pieuvre-neon','Pieuvre néon'],['cigale-pop','Cigale pop'],['renard-cyber','Renard cyber'],['tanuki-drone','Tanuki drone'],['poisson-lanterne','Poisson-lanterne']],series:[]}),
    'capsule-mecha':Object.freeze({code:'PR07',title:'Mini Mecha Capsule',kind:'Pièces de mini-mecha à assembler',items:[['gardien-tete','Gardien du Port · tête'],['gardien-torse','Gardien du Port · torse'],['gardien-bras','Gardien du Port · bras'],['gardien-jambes','Gardien du Port · jambes'],
      ['eclaireur-tete','Éclaireur Calanques · tête'],['eclaireur-torse','Éclaireur Calanques · torse'],['eclaireur-bras','Éclaireur Calanques · bras'],['eclaireur-jambes','Éclaireur Calanques · jambes']],series:[[0,1,2,3],[4,5,6,7]]}),
    'capsule-memory':Object.freeze({code:'PR08',title:'Memory Capsule',kind:'Miniatures de souvenirs rétro',items:[['cassette-1987','Cassette 1987'],['console-portable','Console portable'],['tram-1960','Tram 1960'],['borne-mini','Mini borne'],['walkman','Baladeur à cassette'],['minitel','Terminal télétexte'],['flipper','Flipper miniature'],['radio-transistor','Radio transistor']],series:[]})
  });
  const TICKET_LOTS=[['badge-holo','Badge holo Ticket Lab',20],['porte-cle-gabian','Porte-clé gabian',45],['mini-borne','Mini borne lumineuse',70]];
  const ASSEMBLY_FIGS=[
    ['gabian-mecha','Figurine Gabian mécha',[['socle',2,5,0,2,'rect'],['pattes',2,4,1,2,'rect'],['corps',2,3,0,2,'rect'],['aile G',1,3,3,4,'tri'],['aile D',3,3,1,4,'tri'],['tête',2,2,0,1,'circle']]],
    ['sirene-darse','Figurine Sirène de la Darse',[['socle',2,5,0,2,'rect'],['queue',3,4,1,4,'tri'],['buste',3,3,0,2,'rect'],['bras',2,3,3,4,'tri'],['coiffe',4,2,2,4,'tri'],['tête',3,2,0,1,'circle']]],
    ['robot-tram','Figurine Robot-tram',[['châssis',1,5,0,2,'rect'],['roue G',0,4,0,1,'circle'],['roue D',2,4,0,1,'circle'],['cabine',1,3,0,2,'rect'],['pantographe',1,2,1,2,'rect'],['phare',3,3,1,4,'tri']]]
  ];
  const PRIZES=Object.freeze(Object.fromEntries([
    ...LOT('claw3',CLAW3_SET),...LOT('bridge',BRIDGE_BOXES),...LOT('ring',RING_LOTS),...LOT('pusher',PUSH_FIGS),
    ...Object.entries(CATALOGS).flatMap(([e,c])=>LOT(e,c.items)),...LOT('ticketlab',TICKET_LOTS),
    ...LOT('stacker',[['mineur-badge-neon','Badge néon (lot mineur)'],['majeur-lampe-hikari','Lampe Hikari (lot majeur)']]),
    ...LOT('marble',[['bille-calanque','Bille Calanque'],['bille-or-bonne-mere','Bille d’or Bonne Mère']]),
    ...LOT('assembly',ASSEMBLY_FIGS)
  ]));

  // =====================================================================
  // Socle commun : horloge bornée, touches maintenues, lots, HUD.
  class Base{
    constructor(env,kind){this.env=env||{};this.kind=kind;this.d=dIndex(this.env.difficulty);this.training=!!this.env.training;
      this.finished=false;this.reason='';this.score=0;this.won=[];this.msg='';this.clock=0;this.held={};}
    get hc(){return !!this.env.settings?.highContrast;}
    hold(code,down){this.held[code]=!!down;}
    axis(neg,pos){return (this.held[pos]?1:0)-(this.held[neg]?1:0);}
    tick(dt){if(this.finished)return false;this.clock+=dt;if(this.clock>=LIMIT){this.end('temps maximal');return false;}return true;}
    end(reason){if(!this.finished){this.finished=true;this.reason=reason;}}
    grant(id){if(PRIZES[id]&&!this.won.includes(id))this.won.push(id);}
    pointer(type){if(type==='down')this.key('Space',true,{repeat:false});else if(type==='up')this.key('Space',false,{});}
    pause(){this.held={};} resume(){} stop(){this.held={};}
    pack(score,table,completed,detail){score=Math.max(0,Math.round(score));
      return {score,rank:rankOf(score,table),completed:!!completed&&!this.training,prizes:this.training?[]:this.won.slice(),
        detail:detail+(this.training?' · entraînement (aucun lot conservé)':''),outcome:completed?'win':'end'};}
    wonLine(){return 'Lots : '+(this.won.map(id=>PRIZES[id].name).join(', ')||'aucun');}
    hud(g,code,title,stats,goal,help){
      const dim=this.hc?C.paper:C.dim;
      g.fillStyle=this.hc?'#000':C.panel;g.fillRect(0,0,1280,74);g.strokeStyle=C.cyan;g.lineWidth=2;g.beginPath();g.moveTo(0,74);g.lineTo(1280,74);g.stroke();
      text(g,`${code} · ${title}`,24,32,{size:22,weight:700,color:C.cyan});
      text(g,stats,1256,32,{size:16,align:'right',color:C.amber,weight:700});
      text(g,goal,24,60,{size:13});
      text(g,(this.training?'ENTRAÎNEMENT · aucun lot conservé':'Essais gratuits · lots cosmétiques fictifs')+` · ${Math.max(0,LIMIT-this.clock)|0} s`,1256,60,{size:12,align:'right',color:dim});
      if(this.msg)text(g,this.msg,640,680,{size:15,align:'center'});
      text(g,help,640,708,{size:13,align:'center',color:dim});
    }
  }

  // =====================================================================
  // PR02 — Hikari Claw : pince à 3 griffes, 2 axes + rotation. Force constante affichée.
  const CLAW3=Object.freeze({grip:.8,speed:260,zspeed:.9,pit:[340,1080],zpx:300,chute:[130,290],time:[20,15,12,10],tries:[7,6,5,4],angleSpan:75});
  function claw3Layout(seed){const r=rng('claw3|'+seed),order=shuffle(CLAW3_SET.map((_,i)=>i),r);
    return order.map((k,i)=>{const [id,,weight,rad]=CLAW3_SET[k],col=i%3,row=i/3|0;
      return {id:'claw3-'+id,weight,rad,x:470+col*230+Math.round((r()-.5)*60),z:+(.25+row*.5+(r()-.5)*.16).toFixed(3),angle:30*Math.floor(r()*4),won:false};});}
  // Écart angulaire modulo 120° (pince et lots à symétrie d'ordre 3).
  const angGap=(a,b)=>{const d=(((a-b)%120)+120)%120;return Math.min(d,120-d);};
  // Règle affichée : force = 80 % × (1 − décalage) × (1 − écart / 75°) ; tient si force ≥ poids.
  function claw3Resolve(prizes,x,z,rot){
    let best=null;for(const p of prizes){if(p.won)continue;const dist=Math.hypot(p.x-x,(p.z-z)*CLAW3.zpx);if(dist<p.rad&&(!best||dist<best.dist))best={p,dist};}
    if(!best)return {kind:'empty',force:0,offset:1,gap:0,weight:0};
    const offset=best.dist/best.p.rad,gap=angGap(rot,best.p.angle),force=CLAW3.grip*(1-offset)*(1-gap/CLAW3.angleSpan);
    return {kind:force>=best.p.weight?'hold':'slip',prize:best.p.id,offset,gap,force,weight:best.p.weight};
  }
  class Claw3Game extends Base{
    constructor(env){super(env,'claw3');this.layout=claw3Layout(this.env.seed);this.tries=CLAW3.tries[this.d];this.used=0;
      this.x=710;this.z=.5;this.rot=0;this.phase='move';this.timer=CLAW3.time[this.d];this.t=0;this.h=0;this.carry=null;this.last=null;}
    key(code,down,ev){
      if(ARROWS.includes(code)){this.hold(code,down);return true;}
      if(!['Space','Enter','KeyD','KeyF'].includes(code))return false;
      if(down&&!ev?.repeat&&this.phase==='move'){if(code==='KeyD')this.rot=(this.rot+30)%120;else if(code==='KeyF')this.rot=(this.rot+90)%120;else this.drop();}
      return true;
    }
    drop(){this.phase='drop';this.t=0;this.last=claw3Resolve(this.layout,this.x,this.z,this.rot);}
    update(dt){
      if(!this.tick(dt))return;
      if(this.phase==='move'){
        this.x=clamp(this.x+this.axis('ArrowLeft','ArrowRight')*CLAW3.speed*dt,CLAW3.pit[0],CLAW3.pit[1]);
        this.z=clamp(this.z+this.axis('ArrowUp','ArrowDown')*CLAW3.zspeed*dt,0,1);
        this.timer-=dt;if(this.timer<=0)this.drop();return;}
      this.t+=dt;const r=this.last;
      if(this.phase==='drop'){this.h=Math.min(1,this.t/.8);if(this.t>=.8){this.phase='grab';this.t=0;}}
      else if(this.phase==='grab'){if(this.t>=.4){this.phase='lift';this.t=0;
        if(r.kind==='hold')this.carry=this.layout.find(p=>p.id===r.prize);
        this.msg=r.kind==='empty'?'Pince vide : aucun lot sous les griffes.':
          `${r.kind==='hold'?'Prise':'Glisse'} : force ${pct(r.force)} ${r.kind==='hold'?'≥':'<'} poids ${pct(r.weight)} · décalage ${pct(r.offset)} · écart ${r.gap}°`;}}
      else if(this.phase==='lift'){this.h=Math.max(0,1-this.t/.8);if(this.t>=.8){this.phase=this.carry?'carry':'reset';this.t=0;}}
      else if(this.phase==='carry'){const tx=(CLAW3.chute[0]+CLAW3.chute[1])/2,v=CLAW3.speed*1.5*dt;this.x+=clamp(tx-this.x,-v,v);
        if(Math.abs(tx-this.x)<1){this.carry.won=true;this.grant(this.carry.id);this.score+=1000+Math.round(300*(1-r.offset));
          this.msg=`${PRIZES[this.carry.id].name} dans la trappe !`;this.carry=null;this.phase='reset';this.t=0;}}
      else if(this.phase==='reset'&&this.t>=.5){this.used++;
        if(this.used>=this.tries||this.layout.every(p=>p.won)){this.end(this.used>=this.tries?'essais épuisés':'vitrine vide');return;}
        this.phase='move';this.timer=CLAW3.time[this.d];this.x=clamp(this.x,CLAW3.pit[0],CLAW3.pit[1]);}
    }
    result(){return this.pack(this.score,[[3000,'S'],[2000,'A'],[1000,'B'],[1,'C']],this.won.length>0,
      `${this.won.length} lot(s) en ${this.used}/${this.tries} essai(s) · force constante ${CLAW3.grip*100} %`);}
    inspect(){return {kind:'claw3',phase:this.phase,x:this.x,z:this.z,rot:this.rot,timer:this.timer,used:this.used,tries:this.tries,grip:CLAW3.grip,
      prizes:this.layout.map(p=>({id:p.id,x:p.x,z:p.z,angle:p.angle,weight:p.weight,won:p.won})),won:this.won.slice(),finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0d0b18');const sy=z=>170+z*300;
      g.fillStyle=this.hc?'#000':'#16233a';g.fillRect(CLAW3.pit[0]-30,140,CLAW3.pit[1]-CLAW3.pit[0]+60,360);g.strokeStyle=C.magenta;g.lineWidth=3;g.strokeRect(CLAW3.pit[0]-30,140,CLAW3.pit[1]-CLAW3.pit[0]+60,360);
      g.fillStyle=C.ink;g.fillRect(CLAW3.chute[0],140,CLAW3.chute[1]-CLAW3.chute[0],360);g.strokeStyle=C.amber;g.strokeRect(CLAW3.chute[0],140,CLAW3.chute[1]-CLAW3.chute[0],360);
      text(g,'TRAPPE',(CLAW3.chute[0]+CLAW3.chute[1])/2,330,{align:'center',color:C.amber,weight:700});
      text(g,'fond',CLAW3.pit[1]+40,160,{size:12,color:C.dim});text(g,'avant',CLAW3.pit[1]+40,495,{size:12,color:C.dim});
      for(const p of this.layout){if(p.won||p===this.carry)continue;this.drawPrize(g,p,p.x,sy(p.z));}
      // pince vue de dessus : 3 griffes orientées
      const cx=this.x,cy=sy(this.phase==='carry'?.5:this.z),open=this.phase==='move'||this.phase==='drop'?1:.55;
      if(this.carry)this.drawPrize(g,this.carry,cx,cy);
      g.strokeStyle=C.cyan;g.lineWidth=4;for(let i=0;i<3;i++){const a=(this.rot+i*120-90)*Math.PI/180;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*30*open+Math.cos(a)*10,cy+Math.sin(a)*30*open+Math.sin(a)*10);g.stroke();}
      shape(g,'circle',cx,cy,8,C.paper);
      // jauge de descente
      g.fillStyle=C.panel;g.fillRect(70,520,40,140);g.fillStyle=C.cyan;g.fillRect(70,520,40,140*this.h);g.strokeStyle=C.cyan;g.strokeRect(70,520,40,140);text(g,'hauteur',90,512,{size:12,align:'center'});
      text(g,`Force de prise ${CLAW3.grip*100} % (constante) · tient si ${CLAW3.grip*100} % × (1 − décalage) × (1 − écart/${CLAW3.angleSpan}°) ≥ poids`,640,530,{align:'center',size:14,color:C.cyan});
      text(g,`Rotation pince : ${this.rot}°  (aligner sur l’angle affiché du lot)`,640,556,{align:'center',size:14});
      text(g,this.wonLine(),640,590,{align:'center',size:14,color:C.amber});
      this.hud(g,'PR02','Hikari Claw',`Essai ${Math.min(this.used+1,this.tries)}/${this.tries} · ${this.phase==='move'?Math.max(0,this.timer).toFixed(1)+' s':'…'} · ${this.score} pts`,
        'Objectif : déposer une peluche fictive dans la trappe. Aucun tirage : la prise suit la règle affichée.',
        '← → largeur · ↑ ↓ profondeur · D/F tourner la pince · Espace descendre');
    }
    drawPrize(g,p,x,y){const cols=[C.magenta,C.cyan,C.amber,'#7bd88f','#6f8cff',C.red],i=CLAW3_SET.findIndex(s=>'claw3-'+s[0]===p.id);
      shape(g,'circle',x,y,p.rad,cols[i]+'cc');g.strokeStyle=C.ink;g.lineWidth=3;
      for(let k=0;k<3;k++){const a=(p.angle+k*120-90)*Math.PI/180;g.beginPath();g.moveTo(x+Math.cos(a)*p.rad*.4,y+Math.sin(a)*p.rad*.4);g.lineTo(x+Math.cos(a)*p.rad,y+Math.sin(a)*p.rad);g.stroke();}
      text(g,`${pct(p.weight)} · ${p.angle}°`,x,y+p.rad+16,{align:'center',size:12});}
  }
  function botClaw3(game,dt){
    const k=(c,d)=>game.key(c,d,{repeat:false});
    if(game.phase!=='move'){for(const c of ARROWS)k(c,false);return;}
    const p=game.layout.filter(q=>!q.won).sort((a,b)=>a.weight-b.weight)[0];if(!p)return;
    const dx=p.x-game.x,dz=p.z-game.z,tx=CLAW3.speed*dt*.6,tz=CLAW3.zspeed*dt*.6;
    k('ArrowRight',dx>tx);k('ArrowLeft',dx<-tx);k('ArrowDown',dz>tz);k('ArrowUp',dz<-tz);
    if(Math.abs(dx)<=tx&&Math.abs(dz)<=tz)k(game.rot!==p.angle?'KeyD':'Space',true);
  }

  // =====================================================================
  // PR03 — Bridge Drop : boîte sur deux barres (vue de dessus), pivot autour de l'extrémité opposée.
  const BRIDGE=Object.freeze({bars:[320,1000],cy:370,gap:[150,140,132,126],scale:[1,.9,.8,.7],rot:22,tries:[20,16,14,12],time:[20,15,12,10],speed:260});
  // Emprise de la boîte en travers des barres : L|cos φ| + l|sin φ| ; elle tombe quand l'emprise < écart.
  const boxExtent=(L,W,phi)=>L*Math.abs(Math.cos(phi))+W*Math.abs(Math.sin(phi));
  function bridgePush(box,px,py,scale){
    const a=[Math.sin(box.phi),Math.cos(box.phi)],n=[Math.cos(box.phi),-Math.sin(box.phi)],dx=px-box.cx,dy=py-box.cy;
    const u=dx*a[0]+dy*a[1],v=dx*n[0]+dy*n[1];
    if(Math.abs(u)>box.L/2+6||Math.abs(v)>box.W/2+6)return {kind:'miss',box,u,v,delta:0};
    if(Math.abs(u)<box.L/4)return {kind:'slide',box,u,v,delta:0};
    const s=Math.sign(u),delta=s*BRIDGE.rot*scale*Math.min(1,Math.abs(u)/(box.L/2))*Math.PI/180;
    const cx=clamp(box.cx-s*Math.sin(box.phi)*box.L/2+s*Math.sin(box.phi+delta)*box.L/2,BRIDGE.bars[0]+60,BRIDGE.bars[1]-60);
    return {kind:'pivot',box:{...box,cx,phi:box.phi+delta},u,v,delta};
  }
  const boxFalls=(box,gap)=>boxExtent(box.L,box.W,box.phi)<gap;
  class BridgeGame extends Base{
    constructor(env){super(env,'bridge');const r=rng('bridge|'+this.env.seed);this.order=shuffle([0,1,2,3],r);this.gap=BRIDGE.gap[this.d];
      this.tries=BRIDGE.tries[this.d];this.used=0;this.boxIndex=0;this.px=640;this.py=BRIDGE.cy;this.phase='move';this.timer=BRIDGE.time[this.d];this.t=0;this.loadBox();}
    loadBox(){const [id,,L,W]=BRIDGE_BOXES[this.order[this.boxIndex]];this.box={id:'bridge-'+id,L,W,cx:640,cy:BRIDGE.cy,phi:0};this.from=this.box;}
    key(code,down,ev){
      if(ARROWS.includes(code)){this.hold(code,down);return true;}
      if(code!=='Space'&&code!=='Enter')return false;
      if(down&&!ev?.repeat&&this.phase==='move')this.drop();return true;
    }
    drop(){this.used++;this.phase='drop';this.t=0;this.push=bridgePush(this.box,this.px,this.py,BRIDGE.scale[this.d]);}
    update(dt){
      if(!this.tick(dt))return;
      if(this.phase==='move'){const v=BRIDGE.speed*dt;
        this.px=clamp(this.px+this.axis('ArrowLeft','ArrowRight')*v,BRIDGE.bars[0],BRIDGE.bars[1]);this.py=clamp(this.py+this.axis('ArrowUp','ArrowDown')*v,BRIDGE.cy-170,BRIDGE.cy+170);
        this.timer-=dt;if(this.timer<=0)this.drop();return;}
      this.t+=dt;
      if(this.phase==='drop'&&this.t>=.5){const p=this.push;this.phase='pivot';this.t=0;this.from=this.box;this.box=p.box;
        this.msg=p.kind==='miss'?'La pince manque la boîte.':p.kind==='slide'?'Glissement : appui trop central (|u| < L/4), la boîte ne pivote pas.':
          `Pivot de ${(p.delta*180/Math.PI).toFixed(1)}° autour de l’extrémité opposée · emprise ${boxExtent(p.box.L,p.box.W,p.box.phi).toFixed(0)} / écart ${this.gap}`;}
      else if(this.phase==='pivot'&&this.t>=.8){this.from=this.box;
        if(boxFalls(this.box,this.gap)){this.phase='fall';this.t=0;}else this.next();}
      else if(this.phase==='fall'&&this.t>=1){this.grant(this.box.id);this.score+=1000+100*Math.max(0,this.tries-this.used);
        this.msg=`${PRIZES[this.box.id].name} tombe entre les barres !`;this.boxIndex++;
        if(this.boxIndex>=BRIDGE_BOXES.length){this.end('toutes les boîtes');return;}this.loadBox();this.next();}
    }
    next(){if(this.used>=this.tries){this.end('essais épuisés');return;}this.phase='move';this.timer=BRIDGE.time[this.d];}
    viewBox(){if(this.phase!=='pivot')return this.box;const k=Math.min(1,this.t/.8),a=this.from,b=this.box;return {...b,cx:a.cx+(b.cx-a.cx)*k,phi:a.phi+(b.phi-a.phi)*k};}
    result(){return this.pack(this.score,[[3500,'S'],[2200,'A'],[1000,'B'],[1,'C']],this.won.length>0,`${this.won.length}/4 boîte(s) en ${this.used}/${this.tries} essai(s) · écart des barres ${this.gap}`);}
    inspect(){return {kind:'bridge',phase:this.phase,px:this.px,py:this.py,box:{...this.box},gap:this.gap,extent:boxExtent(this.box.L,this.box.W,this.box.phi),
      used:this.used,tries:this.tries,won:this.won.slice(),finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0b1018');const y1=BRIDGE.cy-this.gap/2,y2=BRIDGE.cy+this.gap/2;
      g.fillStyle=this.hc?'#000':'#140c1a';g.fillRect(BRIDGE.bars[0],y1,BRIDGE.bars[1]-BRIDGE.bars[0],this.gap);
      text(g,'OUVERTURE',BRIDGE.bars[0]+12,BRIDGE.cy+5,{size:12,color:C.dim});
      g.strokeStyle=C.amber;g.lineWidth=8;for(const y of [y1,y2]){g.beginPath();g.moveTo(BRIDGE.bars[0],y);g.lineTo(BRIDGE.bars[1],y);g.stroke();}
      const b=this.viewBox(),drop=this.phase==='fall'?Math.min(1,this.t):0,a=[Math.sin(b.phi),Math.cos(b.phi)],n=[Math.cos(b.phi),-Math.sin(b.phi)],s=1-.4*drop;
      const pts=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>[b.cx+(a[0]*i*b.L/2+n[0]*j*b.W/2)*s,b.cy+(a[1]*i*b.L/2+n[1]*j*b.W/2)*s]);
      g.fillStyle=C.magenta+(drop?'66':'cc');g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();g.strokeStyle=C.paper;g.lineWidth=2;g.stroke();
      // zones d'appui : extrémités (pivot) et centre (glissement)
      for(const k of [-1,1]){shape(g,'diamond',b.cx+a[0]*k*b.L*.4,b.cy+a[1]*k*b.L*.4,7,C.cyan);}shape(g,'square',b.cx,b.cy,5,C.dim);
      g.strokeStyle=C.cyan;g.lineWidth=3;g.beginPath();g.arc(this.px,this.py,12,0,TAU);g.stroke();g.beginPath();g.moveTo(this.px-18,this.py);g.lineTo(this.px+18,this.py);g.moveTo(this.px,this.py-18);g.lineTo(this.px,this.py+18);g.stroke();
      const ext=boxExtent(b.L,b.W,b.phi);
      text(g,`Emprise ${ext.toFixed(0)} = L|cos φ| + l|sin φ|  ·  écart ${this.gap}  ·  φ ${(b.phi*180/Math.PI).toFixed(0)}°  ·  tombe si emprise < écart`,640,590,{align:'center',size:14,color:C.cyan});
      text(g,`Pivot max ${(BRIDGE.rot*BRIDGE.scale[this.d]).toFixed(1)}° par appui à l’extrémité ◆ · appui central ■ = glissement`,640,614,{align:'center',size:13});
      text(g,this.wonLine(),640,640,{align:'center',size:14,color:C.amber});
      this.hud(g,'PR03','Bridge Drop',`Boîte ${Math.min(4,this.boxIndex+1)}/4 · essai ${Math.min(this.used+(this.phase==='move'?1:0),this.tries)}/${this.tries} · ${this.score} pts`,
        `Objectif : faire pivoter la boîte (${PRIZES[this.box.id].name}) pour qu’elle tombe entre les barres.`,'← → ↑ ↓ placer la pince · Espace appuyer sur la boîte');
    }
  }
  function botBridge(game,dt){
    const k=(c,d)=>game.key(c,d,{repeat:false});
    if(game.phase!=='move'){for(const c of ARROWS)k(c,false);return;}
    const b=game.box,tx=b.cx+Math.sin(b.phi)*b.L*.45,ty=b.cy+Math.cos(b.phi)*b.L*.45,dx=tx-game.px,dy=ty-game.py,th=BRIDGE.speed*dt*.6;
    k('ArrowRight',dx>th);k('ArrowLeft',dx<-th);k('ArrowDown',dy>th);k('ArrowUp',dy<-th);
    if(Math.abs(dx)<=th&&Math.abs(dy)<=th)k('Space',true);
  }

  // =====================================================================
  // PR04 — Ring Lift : crochet en va-et-vient horizontal puis en profondeur ; tolérance = rayon intérieur affiché.
  const RING=Object.freeze({x:[360,920],zpx:220,vx:[180,240,300,360],vz:[.45,.6,.75,.9],tries:[8,7,6,5],phaseTime:10});
  function ringLayout(seed){const r=rng('ring|'+seed);return RING_LOTS.map(([id,,tol])=>({id:'ring-'+id,tol,x:Math.round(420+r()*440),z:+(.15+r()*.7).toFixed(3),won:false}));}
  // Onde triangulaire entre a et b (déterministe).
  const tri=(s,a,b)=>{const span=b-a,p=((s%(2*span))+2*span)%(2*span);return a+(p<span?p:2*span-p);};
  function ringCheck(lot,x,z){const dx=x-lot.x,dz=(z-lot.z)*RING.zpx;return {ok:Math.abs(dx)<=lot.tol&&Math.abs(dz)<=lot.tol,dx,dz};}
  class RingGame extends Base{
    constructor(env){super(env,'ring');this.lots=ringLayout(this.env.seed);this.tries=RING.tries[this.d];this.used=0;this.newTry();}
    newTry(){this.phase='h';this.s=0;this.sz=0;this.t=0;this.x=RING.x[0];this.z=0;}
    get lot(){return this.lots.find(l=>!l.won);}
    key(code,down,ev){
      if(code!=='Space'&&code!=='Enter'&&code!=='ArrowDown')return false;
      if(down&&!ev?.repeat)this.lock();return true;
    }
    lock(){if(this.phase==='h'){this.phase='z';this.t=0;}else if(this.phase==='z'){this.phase='drop';this.t=0;this.check=ringCheck(this.lot,this.x,this.z);}}
    update(dt){
      if(!this.tick(dt))return;this.t+=dt;
      if(this.phase==='h'){this.s+=RING.vx[this.d]*dt;this.x=tri(this.s,RING.x[0],RING.x[1]);if(this.t>=RING.phaseTime)this.lock();}
      else if(this.phase==='z'){this.sz+=RING.vz[this.d]*RING.zpx*dt;this.z=tri(this.sz,0,RING.zpx)/RING.zpx;if(this.t>=RING.phaseTime)this.lock();}
      else if(this.phase==='drop'&&this.t>=.8){const c=this.check,l=this.lot;this.used++;this.phase=c.ok?'lift':'miss';this.t=0;
        this.msg=`${c.ok?'Crochet dans l’anneau':'Raté'} : écart largeur ${c.dx.toFixed(0)}, profondeur ${c.dz.toFixed(0)} (tolérance ±${l.tol})`;
        if(c.ok){l.won=true;this.liftLot=l;this.grant(l.id);this.score+=800+Math.round(200*(1-Math.max(Math.abs(c.dx),Math.abs(c.dz))/l.tol));}}
      else if((this.phase==='lift'&&this.t>=1.2)||(this.phase==='miss'&&this.t>=.8)){
        if(!this.lot){this.end('tous les lots');return;}if(this.used>=this.tries){this.end('essais épuisés');return;}this.newTry();}
    }
    result(){return this.pack(this.score,[[3600,'S'],[2500,'A'],[900,'B'],[1,'C']],this.won.length>0,`${this.won.length}/4 lot(s) en ${this.used}/${this.tries} essai(s)`);}
    inspect(){return {kind:'ring',phase:this.phase,x:this.x,z:this.z,used:this.used,tries:this.tries,lots:this.lots.map(l=>({...l})),won:this.won.slice(),finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0a1218');const l=this.lot,base=470;
      g.strokeStyle=C.dim;g.lineWidth=6;g.beginPath();g.moveTo(RING.x[0]-20,130);g.lineTo(RING.x[1]+20,130);g.stroke();
      const cols=[C.cyan,C.magenta,C.amber,'#7bd88f'];
      this.lots.forEach((q,i)=>{if(q.won&&!(this.phase==='lift'&&q===this.liftLot))return;const cur=q===l;
        g.globalAlpha=cur?1:.35;shape(g,['square','diamond','circle','tri'][i],q.x,base+40,30,cols[i]);
        g.strokeStyle=C.paper;g.lineWidth=3;g.beginPath();g.arc(q.x,base-14,q.tol+6,0,TAU);g.stroke();g.globalAlpha=1;
        if(cur){g.fillStyle=C.cyan+'33';g.fillRect(q.x-q.tol,140,q.tol*2,base-150);}});
      const hy=this.phase==='drop'?140+(base-150)*Math.min(1,this.t/.8):this.phase==='lift'?base-14-(base-150)*Math.min(1,this.t/1.2):170;
      g.strokeStyle=C.paper;g.lineWidth=2;g.beginPath();g.moveTo(this.x,130);g.lineTo(this.x,hy);g.stroke();
      g.strokeStyle=C.amber;g.lineWidth=4;g.beginPath();g.arc(this.x,hy+8,8,0,Math.PI);g.stroke();
      // jauge de profondeur
      const gx=1040,gy=180,gh=RING.zpx;g.fillStyle=C.panel;g.fillRect(gx,gy,60,gh);g.strokeStyle=C.cyan;g.lineWidth=2;g.strokeRect(gx,gy,60,gh);
      if(l){g.fillStyle=C.cyan+'55';g.fillRect(gx,gy+l.z*gh-l.tol,60,l.tol*2);}
      g.fillStyle=C.amber;g.fillRect(gx-8,gy+this.z*gh-2,76,4);text(g,'profondeur',gx+30,gy-10,{size:12,align:'center'});
      text(g,this.phase==='h'?'1/2 · Espace : fixer la LARGEUR':this.phase==='z'?'2/2 · Espace : fixer la PROFONDEUR':'',640,560,{align:'center',size:18,weight:700,color:C.cyan});
      text(g,l?`Tolérance affichée : ±${l.tol} px en largeur et en profondeur (bande cyan)`:'',640,590,{align:'center',size:14});
      text(g,this.wonLine(),640,640,{align:'center',size:14,color:C.amber});
      this.hud(g,'PR04','Ring Lift',`Essai ${Math.min(this.used+1,this.tries)}/${this.tries} · ${this.score} pts`,'Objectif : passer le crochet dans l’anneau suspendu au lot et le soulever.',
        'Espace (ou ↓) : fixer la largeur puis la profondeur · le crochet descend seul');
    }
  }
  function botRing(game,dt){
    const l=game.lot;if(!l)return;
    if(game.phase==='h'){if(Math.abs(game.x-l.x)<=RING.vx[game.d]*dt*.51+.5)game.key('Space',true,{repeat:false});}
    else if(game.phase==='z'){if(Math.abs(game.z-l.z)*RING.zpx<=RING.vz[game.d]*RING.zpx*dt*.51+.5)game.key('Space',true,{repeat:false});}
  }

  // =====================================================================
  // PR05 — Push Parade : poussoir à jetons fictifs gratuits ; chaînes de contact 1D par couloir.
  const PUSH=Object.freeze({lanes:8,laneW:80,x0:320,edge:260,coin:24,fig:40,stroke:60,period:[3,2.6,2.2,2],tokens:[50,40,34,30],cool:.3,idle:30,y0:150,k:1.7});
  function pusherSetup(seed){const r=rng('pusher|'+seed),lanes=shuffle([...Array(PUSH.lanes).keys()],r).slice(0,4),items=[];
    lanes.forEach((lane,i)=>items.push({kind:'fig',id:'pusher-'+PUSH_FIGS[i][0],lane,y:200,size:PUSH.fig}));
    for(let lane=0;lane<PUSH.lanes;lane++){const n=Math.floor(r()*3);for(let i=0;i<n;i++)items.push({kind:'coin',lane,y:70+i*30+Math.floor(r()*5),size:PUSH.coin});}
    return items;}
  const pusherFront=(t,period)=>PUSH.stroke*(.5-.5*Math.cos(TAU*t/period));
  // Chaîne de contact : chaque objet est repoussé derrière le précédent ; renvoie ceux dont le centre dépasse le bord.
  function pushLane(items,front){items.sort((a,b)=>a.y-b.y);for(const it of items){if(it.y<front)it.y=front;front=it.y+it.size;}
    return items.filter(it=>it.y+it.size/2>PUSH.edge);}
  class PusherGame extends Base{
    constructor(env){super(env,'pusher');this.items=pusherSetup(this.env.seed);this.period=PUSH.period[this.d];this.tokens=PUSH.tokens[this.d];this.total=this.tokens;
      this.cx=PUSH.x0+PUSH.lanes*PUSH.laneW/2;this.t=0;this.cool=0;this.idle=0;this.settle=0;this.fallen=0;}
    get lane(){return clamp(Math.floor((this.cx-PUSH.x0)/PUSH.laneW),0,PUSH.lanes-1);}
    key(code,down,ev){
      if(code==='ArrowLeft'||code==='ArrowRight'){this.hold(code,down);return true;}
      if(code!=='Space'&&code!=='Enter'&&code!=='ArrowDown')return false;
      if(down&&!ev?.repeat)this.drop();return true;
    }
    pointer(type,x){if(type==='move'||type==='down')this.cx=clamp(x,PUSH.x0+10,PUSH.x0+PUSH.lanes*PUSH.laneW-10);if(type==='down')this.drop();}
    drop(){if(this.tokens<=0||this.cool>0||this.finished)return;this.tokens--;this.cool=PUSH.cool;this.idle=0;
      this.items.push({kind:'coin',lane:this.lane,y:pusherFront(this.t,this.period),size:PUSH.coin});}
    update(dt){
      if(!this.tick(dt))return;this.t+=dt;this.cool-=dt;this.idle+=dt;
      this.cx=clamp(this.cx+this.axis('ArrowLeft','ArrowRight')*420*dt,PUSH.x0+10,PUSH.x0+PUSH.lanes*PUSH.laneW-10);
      const front=pusherFront(this.t,this.period);
      for(let lane=0;lane<PUSH.lanes;lane++){const fallen=pushLane(this.items.filter(i=>i.lane===lane),front);
        for(const f of fallen){this.items.splice(this.items.indexOf(f),1);
          if(f.kind==='coin'){this.fallen++;this.score+=10;}else{this.grant(f.id);this.score+=500;this.msg=`${PRIZES[f.id].name} tombe du plateau !`;}}}
      if(!this.items.some(i=>i.kind==='fig')){this.end('toutes les figurines');return;}
      if(this.tokens<=0){this.settle+=dt;if(this.settle>=2*this.period)this.end('jetons utilisés');}
      else if(this.idle>=PUSH.idle)this.end('borne en veille');
    }
    result(){return this.pack(this.score,[[2200,'S'],[1600,'A'],[500,'B'],[1,'C']],this.won.length>0,
      `${this.won.length}/4 figurine(s) · ${this.fallen} jeton(s) tombé(s) · ${this.total-this.tokens}/${this.total} jetons fictifs gratuits · aucun gain monétaire`);}
    inspect(){return {kind:'pusher',lane:this.lane,tokens:this.tokens,front:pusherFront(this.t,this.period),items:this.items.map(i=>({...i})),fallen:this.fallen,won:this.won.slice(),finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0c0f1a');const Y=y=>PUSH.y0+y*PUSH.k,x0=PUSH.x0,w=PUSH.lanes*PUSH.laneW,front=pusherFront(this.t,this.period);
      g.fillStyle=this.hc?'#000':'#17243a';g.fillRect(x0,Y(0),w,PUSH.edge*PUSH.k);g.strokeStyle=C.magenta;g.lineWidth=3;g.strokeRect(x0,Y(0),w,PUSH.edge*PUSH.k);
      g.strokeStyle=C.dim;g.lineWidth=1;for(let i=1;i<PUSH.lanes;i++){g.beginPath();g.moveTo(x0+i*PUSH.laneW,Y(0));g.lineTo(x0+i*PUSH.laneW,Y(PUSH.edge));g.stroke();}
      g.fillStyle=C.amber;g.fillRect(x0,Y(0)-30,w,30+front*PUSH.k);text(g,'POUSSOIR',x0+w/2,Y(0)-10,{align:'center',size:13,color:C.ink,weight:700});
      g.strokeStyle=C.red;g.lineWidth=4;g.beginPath();g.moveTo(x0,Y(PUSH.edge));g.lineTo(x0+w,Y(PUSH.edge));g.stroke();text(g,'BORD',x0+w+10,Y(PUSH.edge)+5,{size:12,color:C.red});
      const figCols=[C.cyan,C.magenta,'#7bd88f','#6f8cff'],figShapes=['tri','diamond','square','circle'];
      for(const it of this.items){const x=x0+(it.lane+.5)*PUSH.laneW,yc=Y(it.y+it.size/2);
        if(it.kind==='coin'){g.fillStyle=C.paper;g.beginPath();g.ellipse(x,yc,30,it.size*PUSH.k/2-2,0,0,TAU);g.fill();g.strokeStyle=C.dim;g.stroke();}
        else{const i=PUSH_FIGS.findIndex(f=>'pusher-'+f[0]===it.id);shape(g,figShapes[i],x,yc,26,figCols[i]);}}
      g.fillStyle=C.cyan;g.beginPath();g.moveTo(this.cx-14,95);g.lineTo(this.cx+14,95);g.lineTo(this.cx,115);g.closePath();g.fill();
      text(g,'Règle affichée : chaque objet est poussé derrière le précédent ; il tombe quand son centre dépasse le bord.',640,640,{align:'center',size:13,color:C.cyan});
      text(g,this.wonLine(),640,660,{align:'center',size:14,color:C.amber});
      this.hud(g,'PR05','Push Parade',`Jetons fictifs ${this.tokens}/${this.total} · ${this.score} pts`,'Objectif : pousser les figurines hors du plateau. Jetons gratuits, aucun gain monétaire : points et figurines seulement.',
        '← → couloir · Espace lâcher un jeton · souris : cliquer sur un couloir');
    }
  }
  function botPusher(game,dt){
    const k=(c,d)=>game.key(c,d,{repeat:false}),f=game.items.filter(i=>i.kind==='fig').sort((a,b)=>b.y-a.y)[0];if(!f)return;
    const tx=PUSH.x0+(f.lane+.5)*PUSH.laneW,dx=tx-game.cx,th=420*dt*.6;
    k('ArrowRight',dx>th);k('ArrowLeft',dx<-th);if(Math.abs(dx)<20&&game.lane===f.lane)k('Space',true);
  }

  // =====================================================================
  // PR06–PR08 — distributeur gratuit : manivelle en rythme (6 tours) puis choix direct au catalogue visible.
  const CAPSULE=Object.freeze({turns:6,omega:[2.2,2.8,3.4,4],half:[.45,.35,.27,.22],chooseTime:60,robotBonus:1000});
  function capsuleZones(seed,engine){const r=rng(engine+'|'+seed);return Array.from({length:CAPSULE.turns},()=>+(.9+r()*(TAU-1.8)).toFixed(3));}
  function inZone(theta,center,half){return Math.abs(((theta-center)%TAU+TAU+Math.PI)%TAU-Math.PI)<=half;}
  const mechaRobots=(owned,series)=>series.filter(s=>s.every(i=>owned[i]>0)).length;
  class CapsuleGame extends Base{
    constructor(env,engine){super(env,engine);this.cat=CATALOGS[engine];this.zones=capsuleZones(this.env.seed,engine);this.turn=0;this.theta=0;this.pressed=false;
      this.wait=0;this.hits=0;this.credits=0;this.owned=new Array(8).fill(0);this.cursor=0;this.phase='crank';this.ctime=CAPSULE.chooseTime;this.swaps=0;}
    key(code,down,ev){
      const keys=[...ARROWS,'Space','Enter','KeyD','KeyK'];if(!keys.includes(code))return false;
      if(!down)return true;
      if(this.phase==='crank'){if((code==='Space'||code==='Enter')&&!ev?.repeat)this.crank();return true;}
      if(this.phase!=='choose')return true;
      const c=this.cursor%4,r=this.cursor/4|0;
      if(code==='ArrowLeft')this.cursor=r*4+(c+3)%4;else if(code==='ArrowRight')this.cursor=r*4+(c+1)%4;
      else if(code==='ArrowUp'||code==='ArrowDown')this.cursor=(1-r)*4+c;
      else if(ev?.repeat)return true;
      else if(code==='Space')this.pick(this.cursor);
      else if(code==='KeyD')this.swap(this.cursor);
      else if(this.credits===0)this.finish('collection validée');
      return true;
    }
    crank(){if(this.pressed||this.wait>0)return;this.pressed=true;
      if(inZone(this.theta,this.zones[this.turn],CAPSULE.half[this.d])){this.hits++;this.credits++;this.msg=`Tour ${this.turn+1} : dans la zone, +1 capsule.`;}
      else this.msg=`Tour ${this.turn+1} : hors zone.`;this.wait=.5;}
    pick(i){if(this.credits<=0)return;this.credits--;this.owned[i]++;this.grant(this.kind+'-'+this.cat.items[i][0]);
      this.msg=`${this.cat.items[i][1]} choisi(e)${this.owned[i]>1?' (doublon : D pour l’échanger)':''}.`;this.autoEnd();}
    swap(i){if(this.owned[i]<2)return;this.owned[i]--;this.credits++;this.swaps++;this.msg='Doublon échangé : +1 capsule à choisir.';}
    autoEnd(){if(this.credits===0&&!this.owned.some(n=>n>1))this.finish('collection validée');}
    finish(reason){const robots=mechaRobots(this.owned,this.cat.series);this.robots=robots;this.score=this.hits*100+this.owned.filter(n=>n>0).length*150+robots*CAPSULE.robotBonus;this.end(reason);}
    nextTurn(){this.turn++;this.theta=0;this.pressed=false;
      if(this.turn>=CAPSULE.turns){if(this.credits>0){this.phase='choose';this.msg=`${this.credits} capsule(s) : choisissez directement vos pièces.`;}else{this.phase='done';this.finish('aucune capsule');}}}
    update(dt){
      if(!this.tick(dt))return;
      if(this.phase==='crank'){if(this.wait>0){this.wait-=dt;if(this.wait<=0)this.nextTurn();return;}
        this.theta+=CAPSULE.omega[this.d]*dt;if(this.theta>=TAU){this.msg=`Tour ${this.turn+1} : pas de geste.`;this.nextTurn();}}
      else if(this.phase==='choose'){this.ctime-=dt;if(this.ctime<=0){
        // Règle affichée : les capsules restantes vont aux premières pièces manquantes du catalogue, dans l'ordre.
        while(this.credits>0){const i=this.owned.findIndex(n=>n===0);this.credits--;const j=i<0?0:i;this.owned[j]++;this.grant(this.kind+'-'+this.cat.items[j][0]);}
        this.finish('temps de choix écoulé');}}
    }
    result(){const n=this.owned.filter(x=>x>0).length;return this.pack(this.score,[[1600,'S'],[1100,'A'],[600,'B'],[1,'C']],n>0,
      `${this.hits}/${CAPSULE.turns} tours réussis · ${n}/8 pièces${this.cat.series.length?` · ${this.robots||0} robot(s) complet(s)`:''} · aucun tirage`);}
    inspect(){return {kind:this.kind,phase:this.phase,turn:this.turn,theta:this.theta,zone:this.zones[this.turn]??null,half:CAPSULE.half[this.d],hits:this.hits,credits:this.credits,
      owned:this.owned.slice(),cursor:this.cursor,won:this.won.slice(),finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#100c18');const cx=300,cy=360,R=150;
      g.strokeStyle=C.dim;g.lineWidth=14;g.beginPath();g.arc(cx,cy,R,0,TAU);g.stroke();
      if(this.phase==='crank'){const z=this.zones[this.turn],h=CAPSULE.half[this.d];g.strokeStyle=C.cyan;g.lineWidth=18;g.beginPath();g.arc(cx,cy,R,z-h-Math.PI/2,z+h-Math.PI/2);g.stroke();
        const a=this.theta-Math.PI/2;g.strokeStyle=C.amber;g.lineWidth=5;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*(R+10),cy+Math.sin(a)*(R+10));g.stroke();
        text(g,`Tour ${Math.min(this.turn+1,6)}/6`,cx,cy+5,{align:'center',size:22,weight:700});text(g,'Espace quand l’aiguille est dans la zone cyan',cx,cy+R+50,{align:'center',size:14,color:C.cyan});}
      else text(g,'Manivelle terminée',cx,cy,{align:'center',size:18});
      text(g,`Capsules à choisir : ${this.credits}`,cx,150,{align:'center',size:18,weight:700,color:C.amber});
      const cols=[C.cyan,C.magenta,C.amber,'#7bd88f'],shapes=['circle','square','diamond','tri'];
      text(g,`Catalogue visible · ${this.cat.kind}`,560,140,{size:15,color:C.cyan});
      this.cat.items.forEach(([,name],i)=>{const x=560+(i%4)*170,y=170+(i/4|0)*190,sel=this.phase==='choose'&&i===this.cursor;
        g.fillStyle=this.hc?'#000':C.panel;g.fillRect(x,y,160,170);g.strokeStyle=sel?C.amber:C.dim;g.lineWidth=sel?4:2;g.strokeRect(x,y,160,170);
        shape(g,shapes[i%4],x+80,y+60,30,cols[(i+(i/4|0))%4]);text(g,name.length>20?name.slice(0,19)+'…':name,x+80,y+120,{align:'center',size:12});
        text(g,this.owned[i]?`× ${this.owned[i]}`:'—',x+80,y+150,{align:'center',size:15,weight:700,color:this.owned[i]?C.amber:C.dim});});
      if(this.cat.series.length)text(g,`Bonus : 4 pièces d’une même série = robot complet (+${CAPSULE.robotBonus}) · robots : ${mechaRobots(this.owned,this.cat.series)}`,900,580,{align:'center',size:14,color:C.cyan});
      if(this.phase==='choose')text(g,`Choix : ${Math.max(0,this.ctime).toFixed(0)} s · ensuite les capsules restantes vont aux premières pièces manquantes`,900,610,{align:'center',size:13});
      this.hud(g,this.cat.code,this.cat.title,`${this.hits} capsule(s) gagnée(s) · ${this.owned.filter(n=>n>0).length}/8`,
        'Distributeur gratuit : 6 tours de manivelle en rythme, puis choix direct de la pièce. Aucun tirage.',
        this.phase==='choose'?'← → ↑ ↓ choisir · Espace prendre · D échanger un doublon · K valider':'Espace : tourner la manivelle dans la zone');
    }
  }
  function botCapsule(game){
    const k=c=>game.key(c,true,{repeat:false});
    if(game.phase==='crank'){if(!game.pressed&&game.wait<=0&&inZone(game.theta,game.zones[game.turn],CAPSULE.half[game.d]*.8))k('Space');return;}
    if(game.phase!=='choose')return;
    if(game.credits===0){k('KeyK');return;}
    const order=game.cat.series.length?game.cat.series.flat():[0,1,2,3,4,5,6,7],t=order.find(i=>game.owned[i]===0)??0;
    if(game.cursor===t){k('Space');return;}
    if((game.cursor/4|0)!==(t/4|0))k('ArrowDown');else k((t%4)>(game.cursor%4)?'ArrowRight':'ArrowLeft');
  }

  // =====================================================================
  // PR09 — Ticket Lab : chrono 7,77 s, cible mobile, mémoire de 6 couleurs ; tickets fictifs non convertibles.
  const TICKET=Object.freeze({target:7.77,chronoMax:12,k:[60,100,150,200],shots:5,aimTime:20,omega:[.8,1.1,1.4,1.7],show:[.9,.7,.55,.45],gap:.15,seqLen:6,inputTime:15,shopTime:30,aimSpeed:420});
  const chronoTickets=(t,d)=>Math.max(0,Math.round(30-Math.abs(t-TICKET.target)*TICKET.k[d]));
  const shotTickets=dist=>dist<=14?6:dist<=30?4:dist<=48?2:0;
  const targetPos=(t,d)=>({x:640+260*Math.sin(TICKET.omega[d]*t),y:390+110*Math.sin(TICKET.omega[d]*1.3*t+1)});
  const COLORS4=[{key:'ArrowUp',name:'cyan',color:C.cyan,shape:'tri',arrow:'↑'},{key:'ArrowRight',name:'magenta',color:C.magenta,shape:'square',arrow:'→'},
    {key:'ArrowDown',name:'ambre',color:C.amber,shape:'circle',arrow:'↓'},{key:'ArrowLeft',name:'papier',color:C.paper,shape:'diamond',arrow:'←'}];
  function ticketSequence(seed){const r=rng('ticketlab|'+seed);return Array.from({length:TICKET.seqLen},()=>Math.floor(r()*4));}
  function shopBuy(tickets,owned,index){const l=TICKET_LOTS[index];if(!l)return null;const id='ticketlab-'+l[0];if(owned.includes(id)||tickets<l[2])return null;return {tickets:tickets-l[2],id};}
  class TicketGame extends Base{
    constructor(env){super(env,'ticketlab');this.seq=ticketSequence(this.env.seed);this.phase='chrono';this.t=0;this.wait=0;this.tickets=0;this.earned=0;
      this.parts={chrono:0,aim:0,memory:0};this.ax=640;this.ay=390;this.shots=0;this.shotCool=0;this.pos=0;this.cursor=0;this.stopAt=null;}
    add(part,n){this.tickets+=n;this.earned+=n;this.parts[part]+=n;}
    key(code,down,ev){
      if(ARROWS.includes(code))this.hold(code,down);
      if(!down||ev?.repeat)return ARROWS.includes(code)||['Space','Enter','KeyK'].includes(code);
      if(this.wait>0)return true;
      if(this.phase==='chrono'&&code==='Space')this.stopChrono(this.t);
      else if(this.phase==='aim'&&code==='Space')this.shoot();
      else if(this.phase==='input'&&ARROWS.includes(code))this.input(code);
      else if(this.phase==='shop'){if(code==='ArrowLeft')this.cursor=(this.cursor+2)%3;else if(code==='ArrowRight')this.cursor=(this.cursor+1)%3;
        else if(code==='Space')this.buy(this.cursor);else if(code==='KeyK'||code==='Enter')this.end('échange terminé');}
      else return false;
      return true;
    }
    go(phase,wait=.8){this.phase=phase;this.t=0;this.wait=wait;}
    stopChrono(t){this.stopAt=t;const n=chronoTickets(t,this.d);this.add('chrono',n);this.msg=`Chrono arrêté à ${t.toFixed(2)} s (cible 7,77) : +${n} tickets.`;this.go('aim');}
    shoot(){if(this.shotCool>0)return;const p=targetPos(this.t,this.d),dist=Math.hypot(p.x-this.ax,p.y-this.ay),n=shotTickets(dist);
      this.shots++;this.shotCool=.35;this.add('aim',n);this.msg=`Tir ${this.shots}/${TICKET.shots} : écart ${dist.toFixed(0)} px, +${n} tickets.`;
      if(this.shots>=TICKET.shots)this.go('show');}
    input(code){const want=COLORS4[this.seq[this.pos]];
      if(code===want.key){this.pos++;this.add('memory',5);this.msg=`Couleur ${this.pos}/6 correcte : +5.`;if(this.pos>=TICKET.seqLen)this.go('shop');}
      else{this.msg=`Erreur : il fallait ${want.name} ${want.arrow}.`;this.go('shop');}}
    buy(i){const b=shopBuy(this.tickets,this.won,i);if(!b){this.msg='Tickets insuffisants ou lot déjà échangé.';return;}this.tickets=b.tickets;this.grant(b.id);this.msg=`Échange : ${PRIZES[b.id].name}.`;this.autoShop();}
    autoShop(){if(!TICKET_LOTS.some((_,i)=>shopBuy(this.tickets,this.won,i)))this.end('plus d’échange possible');}
    update(dt){
      if(!this.tick(dt))return;
      if(this.wait>0){this.wait-=dt;if(this.wait<=0&&this.phase==='shop')this.autoShop();return;}
      this.t+=dt;this.shotCool-=dt;
      if(this.phase==='chrono'){if(this.t>=TICKET.chronoMax){this.stopChrono(TICKET.chronoMax);}}
      else if(this.phase==='aim'){const v=TICKET.aimSpeed*dt;this.ax=clamp(this.ax+this.axis('ArrowLeft','ArrowRight')*v,300,980);this.ay=clamp(this.ay+this.axis('ArrowUp','ArrowDown')*v,230,560);
        if(this.t>=TICKET.aimTime)this.go('show');}
      else if(this.phase==='show'){if(this.t>=TICKET.seqLen*(TICKET.show[this.d]+TICKET.gap)){this.phase='input';this.t=0;this.msg='À vous : reproduisez la séquence.';}}
      else if(this.phase==='input'){if(this.t>=TICKET.inputTime){this.msg='Temps écoulé.';this.go('shop');}}
      else if(this.phase==='shop'&&this.t>=TICKET.shopTime)this.end('temps d’échange écoulé');
    }
    result(){return this.pack(this.earned*10+this.won.length*100,[[1000,'S'],[750,'A'],[400,'B'],[1,'C']],this.won.length>0,
      `${this.earned} tickets (chrono ${this.parts.chrono}, cible ${this.parts.aim}, mémoire ${this.parts.memory}) · ${this.won.length} lot(s) · tickets non convertibles`);}
    inspect(){return {kind:'ticketlab',phase:this.phase,t:this.t,wait:this.wait,tickets:this.tickets,earned:this.earned,parts:{...this.parts},ax:this.ax,ay:this.ay,shots:this.shots,
      seq:this.seq.slice(),pos:this.pos,cursor:this.cursor,won:this.won.slice(),finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0b1214');const ph=this.phase;
      ['Chrono 7,77','Cible mobile','Mémoire','Échange'].forEach((s,i)=>{const cur=['chrono','aim','show/input','shop'][i].split('/').includes(ph);
        text(g,`${i+1}. ${s}`,200+i*290,110,{align:'center',size:16,weight:cur?700:400,color:cur?C.amber:C.dim});});
      if(ph==='chrono'){text(g,(this.wait>0&&this.stopAt!=null?this.stopAt:this.t).toFixed(2)+' s',640,380,{align:'center',size:96,weight:700,color:C.cyan});text(g,'Cible : 7,77 s · Espace pour arrêter',640,450,{align:'center',size:18});}
      else if(ph==='aim'){const p=targetPos(this.t,this.d);for(const [r,c] of [[48,C.dim],[30,C.magenta],[14,C.amber]]){g.strokeStyle=c;g.lineWidth=4;g.beginPath();g.arc(p.x,p.y,r,0,TAU);g.stroke();}
        g.strokeStyle=C.cyan;g.lineWidth=2;g.beginPath();g.moveTo(this.ax-20,this.ay);g.lineTo(this.ax+20,this.ay);g.moveTo(this.ax,this.ay-20);g.lineTo(this.ax,this.ay+20);g.stroke();
        text(g,`Tirs ${this.shots}/${TICKET.shots} · ${Math.max(0,TICKET.aimTime-this.t).toFixed(0)} s · centre 6 · anneau 4 · bord 2`,640,600,{align:'center',size:15});}
      else if(ph==='show'||ph==='input'){
        const slot=TICKET.show[this.d]+TICKET.gap,i=Math.floor(this.t/slot),on=ph==='show'&&i<TICKET.seqLen&&this.t-i*slot<TICKET.show[this.d];
        if(on){const c=COLORS4[this.seq[i]];shape(g,c.shape,640,360,80,c.color);text(g,`${i+1}/6`,640,490,{align:'center',size:16});}
        COLORS4.forEach((c,j)=>{shape(g,c.shape,400+j*160,580,22,c.color);text(g,`${c.arrow} ${c.name}`,400+j*160,625,{align:'center',size:13});});
        if(ph==='input'){for(let j=0;j<TICKET.seqLen;j++){const done=j<this.pos;g.strokeStyle=done?C.amber:C.dim;g.lineWidth=3;g.strokeRect(470+j*60,330,44,44);if(done){const c=COLORS4[this.seq[j]];shape(g,c.shape,492+j*60,352,14,c.color);}}
          text(g,`Saisie ${this.pos}/6 · ${Math.max(0,TICKET.inputTime-this.t).toFixed(0)} s`,640,430,{align:'center',size:16});}}
      else if(ph==='shop'){TICKET_LOTS.forEach(([id,name,price],i)=>{const x=290+i*260,own=this.won.includes('ticketlab-'+id),sel=i===this.cursor;
        g.fillStyle=this.hc?'#000':C.panel;g.fillRect(x,220,220,240);g.strokeStyle=sel?C.amber:C.dim;g.lineWidth=sel?4:2;g.strokeRect(x,220,220,240);
        shape(g,['circle','diamond','square'][i],x+110,300,40,[C.cyan,C.magenta,C.amber][i]);text(g,name,x+110,390,{align:'center',size:13});
        text(g,own?'ÉCHANGÉ':`${price} tickets`,x+110,430,{align:'center',size:18,weight:700,color:own?C.cyan:C.amber});});
        text(g,'Échange déterministe · tickets restants perdus en fin de partie (non convertibles)',640,520,{align:'center',size:14});}
      text(g,this.wonLine(),640,656,{align:'center',size:14,color:C.amber});
      this.hud(g,'PR09','Ticket Lab',`Tickets fictifs : ${this.tickets} (gagnés ${this.earned})`,'Trois défis d’adresse puis échange contre des lots affichés. Tickets non convertibles.',
        ph==='aim'?'← → ↑ ↓ viser · Espace tirer':ph==='input'?'↑ cyan · → magenta · ↓ ambre · ← papier':ph==='shop'?'← → choisir · Espace échanger · K terminer':'Espace : arrêter le chrono');
    }
  }
  function botTicket(game,dt){
    const k=(c,d)=>game.key(c,d,{repeat:false});
    if(game.phase!=='aim')for(const c of ['ArrowLeft','ArrowRight'])k(c,false);
    if(game.wait>0)return;
    if(game.phase==='chrono'){if(game.t>=TICKET.target-dt/2)k('Space',true);}
    else if(game.phase==='aim'){const p=targetPos(game.t+dt,game.d),dx=p.x-game.ax,dy=p.y-game.ay,th=TICKET.aimSpeed*dt*.5;
      k('ArrowRight',dx>th);k('ArrowLeft',dx<-th);k('ArrowDown',dy>th);k('ArrowUp',dy<-th);
      const q=targetPos(game.t,game.d);if(Math.hypot(q.x-game.ax,q.y-game.ay)<10)k('Space',true);}
    else if(game.phase==='input'){const c=COLORS4[game.seq[game.pos]].key;k(c,true);k(c,false);}
    else if(game.phase==='shop'){const opts=[2,1,0].filter(i=>shopBuy(game.tickets,game.won,i));
      if(!opts.length){k('KeyK',true);return;}const t=opts[0];if(game.cursor===t)k('Space',true);else{k('ArrowRight',true);k('ArrowRight',false);}}
  }

  // =====================================================================
  // PR10 — Stack Light : rangées lumineuses en va-et-vient, bouton unique.
  const STACK=Object.freeze({cols:9,rows:12,width:[4,3,3,3],speed:[4,5.5,7,8.5],accel:.5,rowTime:12,minor:8,major:12});
  function stackOverlap(a,wa,b,wb){const l=Math.max(a,b),r=Math.min(a+wa,b+wb);return r>l?{x:l,w:r-l}:null;}
  class StackGame extends Base{
    constructor(env){super(env,'stacker');this.rows=[];this.cur={x:0,w:STACK.width[this.d],dir:1};this.step=0;this.rowT=0;this.fall=null;}
    interval(){return 1/(STACK.speed[this.d]+STACK.accel*this.rows.length);}
    key(code,down,ev){if(code!=='Space'&&code!=='Enter'&&code!=='ArrowDown')return false;if(down&&!ev?.repeat)this.place();return true;}
    place(){if(this.finished)return;const c=this.cur,below=this.rows[this.rows.length-1];
      const o=below?stackOverlap(c.x,c.w,below.x,below.w):{x:c.x,w:c.w};
      if(!o){this.fall={x:c.x,w:c.w,row:this.rows.length,t:0};this.msg='Rangée entièrement dans le vide.';this.end('rangée ratée');return;}
      if(o.w<c.w){this.fall={x:o.x===c.x?c.x+o.w:c.x,w:c.w-o.w,row:this.rows.length,t:0};this.msg=`${c.w-o.w} case(s) dépassent et tombent.`;}else this.msg='Alignement parfait.';
      this.rows.push(o);this.score+=100*this.rows.length+(o.w===c.w?50:0);
      if(this.rows.length===STACK.minor){this.grant('stacker-mineur-badge-neon');this.msg='Étage 8 : lot mineur gagné !';}
      if(this.rows.length>=STACK.major){this.grant('stacker-majeur-lampe-hikari');this.score+=1000;this.msg='Étage 12 : lot majeur !';this.end('sommet atteint');return;}
      this.cur={x:this.rows.length%2?STACK.cols-o.w:0,w:o.w,dir:this.rows.length%2?-1:1};this.step=0;this.rowT=0;}
    update(dt){
      if(!this.tick(dt))return;if(this.fall)this.fall.t+=dt;
      this.step+=dt;this.rowT+=dt;const iv=this.interval(),c=this.cur;
      while(this.step>=iv){this.step-=iv;let nx=c.x+c.dir;if(nx<0||nx+c.w>STACK.cols){c.dir=-c.dir;nx=c.x+c.dir;}c.x=nx;}
      if(this.rowT>=STACK.rowTime){this.msg='Arrêt automatique.';this.place();}
    }
    result(){const n=this.rows.length;return this.pack(this.score,[[2400,'S'],[1400,'A'],[700,'B'],[1,'C']],n>=STACK.minor,`${n}/12 étages · lot mineur à 8, majeur à 12`);}
    inspect(){return {kind:'stacker',rows:this.rows.map(r=>({...r})),cur:{...this.cur},interval:this.interval(),won:this.won.slice(),finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0a0d16');const cs=40,x0=640-STACK.cols*cs/2,yb=640;
      g.strokeStyle=C.dim;g.lineWidth=1;for(let r=0;r<STACK.rows;r++)for(let c=0;c<STACK.cols;c++)g.strokeRect(x0+c*cs,yb-(r+1)*cs,cs,cs);
      for(const [r,col,label] of [[STACK.minor,C.cyan,'LOT MINEUR'],[STACK.major,C.amber,'LOT MAJEUR']]){g.strokeStyle=col;g.lineWidth=3;g.beginPath();g.moveTo(x0-20,yb-r*cs);g.lineTo(x0+STACK.cols*cs+20,yb-r*cs);g.stroke();
        text(g,`${label} · ${r}`,x0+STACK.cols*cs+30,yb-r*cs+5,{size:13,color:col});}
      const cell=(c,r,col)=>{g.fillStyle=col;g.fillRect(x0+c*cs+3,yb-(r+1)*cs+3,cs-6,cs-6);};
      this.rows.forEach((o,r)=>{for(let c=0;c<o.w;c++)cell(o.x+c,r,r%2?C.magenta:C.cyan);});
      if(!this.finished)for(let c=0;c<this.cur.w;c++)cell(this.cur.x+c,this.rows.length,C.amber);
      if(this.fall&&this.fall.t<1){g.globalAlpha=1-this.fall.t;for(let c=0;c<this.fall.w;c++){g.fillStyle=C.red;g.fillRect(x0+(this.fall.x+c)*cs+3,yb-(this.fall.row+1)*cs+3+this.fall.t*(this.env.settings?.reduceMotion?0:120),cs-6,cs-6);}g.globalAlpha=1;}
      text(g,this.wonLine(),640,668,{align:'center',size:14,color:C.amber});
      this.hud(g,'PR10','Stack Light',`Étage ${this.rows.length}/12 · ${this.score} pts`,'Objectif : empiler 12 étages. Ce qui dépasse tombe. Lot mineur à 8, majeur à 12.',`Espace : poser la rangée (arrêt auto après ${STACK.rowTime} s)`);
    }
  }
  function botStack(game){const below=game.rows[game.rows.length-1];if(!below||game.cur.x===below.x)game.key('Space',true,{repeat:false});}

  // =====================================================================
  // PR11 — Lucky Route : bille sur plateau incliné, inclinaison latérale, trous fixes, aucun hasard.
  const MARBLE=Object.freeze({board:[380,900],top:110,bottom:620,ball:10,balls:5,launch:[560,720],hole:[18,21,24,26],g:[50,70,90,110],vmax:[110,130,150,170],
    tilt:420,drag:1.5,aimTime:4,holes:[[220,[500,640,800]],[330,[560,760,880]],[440,[480,640,800]],[540,[560,740]]],gates:[100,300,500,300,100],target:[800,1200,1500,1800]});
  const MARBLE_ROUTE=[[110,640],[160,660],[220,720],[275,700],[330,660],[385,690],[440,720],[490,690],[540,650],[620,640]];
  function marbleStep(b,tilt,dt,d){let vx=b.vx+tilt*MARBLE.tilt*dt;vx-=vx*MARBLE.drag*dt;const vy=Math.min(MARBLE.vmax[d],b.vy+MARBLE.g[d]*dt);
    let x=b.x+vx*dt;const lo=MARBLE.board[0]+MARBLE.ball,hi=MARBLE.board[1]-MARBLE.ball;if(x<lo){x=lo;vx=-vx*.5;}if(x>hi){x=hi;vx=-vx*.5;}
    return {x,y:b.y+vy*dt,vx,vy};}
  const marbleHole=(b,d)=>MARBLE.holes.some(([y,xs])=>xs.some(x=>Math.hypot(b.x-x,b.y-y)<MARBLE.hole[d]));
  function marbleGate(x){const w=(MARBLE.board[1]-MARBLE.board[0])/MARBLE.gates.length;return MARBLE.gates[clamp(Math.floor((x-MARBLE.board[0])/w),0,MARBLE.gates.length-1)];}
  function routeX(y){const R=MARBLE_ROUTE;if(y<=R[0][0])return R[0][1];for(let i=1;i<R.length;i++)if(y<=R[i][0]){const [y0,x0]=R[i-1],[y1,x1]=R[i];return x0+(x1-x0)*(y-y0)/(y1-y0);}return R[R.length-1][1];}
  class MarbleGame extends Base{
    constructor(env){super(env,'marble');this.used=0;this.log=[];this.lx=640;this.phase='aim';this.t=0;this.ball=null;this.trail=[];}
    key(code,down,ev){
      if(code==='ArrowLeft'||code==='ArrowRight'){this.hold(code,down);return true;}
      if(code!=='Space'&&code!=='Enter'&&code!=='ArrowDown')return false;if(down&&!ev?.repeat&&this.phase==='aim')this.launch();return true;
    }
    launch(){this.phase='roll';this.t=0;this.ball={x:this.lx,y:MARBLE.top,vx:0,vy:30};this.trail=[];}
    finishBall(pts,why){this.used++;this.score+=pts;this.log.push(pts);this.msg=`Bille ${this.used}/5 : ${why}`;this.phase='pause';this.t=0;}
    update(dt){
      if(!this.tick(dt))return;this.t+=dt;const tilt=this.axis('ArrowLeft','ArrowRight');
      if(this.phase==='aim'){this.lx=clamp(this.lx+tilt*200*dt,MARBLE.launch[0],MARBLE.launch[1]);if(this.t>=MARBLE.aimTime)this.launch();}
      else if(this.phase==='roll'){this.ball=marbleStep(this.ball,tilt,dt,this.d);if(this.trail.push([this.ball.x,this.ball.y])>40)this.trail.shift();
        if(marbleHole(this.ball,this.d))this.finishBall(0,'tombée dans un trou (0).');
        else if(this.ball.y>=MARBLE.bottom){const p=marbleGate(this.ball.x);this.finishBall(p,`porte ${p}.`);}}
      else if(this.phase==='pause'&&this.t>=.8){
        if(this.used>=MARBLE.balls){
          if(this.score>=MARBLE.target[this.d])this.grant('marble-bille-calanque');if(this.log.every(p=>p===500))this.grant('marble-bille-or-bonne-mere');
          this.end('billes jouées');return;}
        this.phase='aim';this.t=0;this.ball=null;}
    }
    result(){return this.pack(this.score,[[2500,'S'],[1800,'A'],[1000,'B'],[1,'C']],this.score>=MARBLE.target[this.d],
      `${this.used}/5 billes · ${this.score} pts (objectif ${MARBLE.target[this.d]}) · portes ${this.log.join(' / ')||'—'}`);}
    inspect(){return {kind:'marble',phase:this.phase,ball:this.ball?{...this.ball}:null,lx:this.lx,used:this.used,log:this.log.slice(),score:this.score,won:this.won.slice(),finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0b1112');const [x0,x1]=MARBLE.board,gw=(x1-x0)/MARBLE.gates.length;
      g.fillStyle=this.hc?'#000':'#1a2c2e';g.fillRect(x0,MARBLE.top-20,x1-x0,MARBLE.bottom-MARBLE.top+20);g.strokeStyle=C.cyan;g.lineWidth=3;g.strokeRect(x0,MARBLE.top-20,x1-x0,MARBLE.bottom-MARBLE.top+60);
      for(const [y,xs] of MARBLE.holes)for(const x of xs){g.fillStyle=C.ink;g.beginPath();g.arc(x,y,MARBLE.hole[this.d],0,TAU);g.fill();g.strokeStyle=C.red;g.lineWidth=2;g.stroke();}
      MARBLE.gates.forEach((p,i)=>{const x=x0+i*gw;g.fillStyle=[C.dim,C.magenta,C.amber,C.magenta,C.dim][i];g.fillRect(x+4,MARBLE.bottom,gw-8,36);text(g,String(p),x+gw/2,MARBLE.bottom+24,{align:'center',size:15,weight:700,color:C.ink});});
      const tilt=this.axis('ArrowLeft','ArrowRight');text(g,tilt<0?'◀ inclinaison':tilt>0?'inclinaison ▶':'plateau à plat',640,96,{align:'center',size:14,color:C.cyan});
      if(this.trail.length>1){g.strokeStyle=C.amber+'66';g.lineWidth=2;g.beginPath();this.trail.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();}
      const b=this.ball||{x:this.lx,y:MARBLE.top};shape(g,'circle',b.x,b.y,MARBLE.ball,C.paper);
      text(g,`Physique affichée : pente ${MARBLE.g[this.d]} px/s² (max ${MARBLE.vmax[this.d]} px/s) · inclinaison ±${MARBLE.tilt} px/s² · frottement ${MARBLE.drag}/s · trous r ${MARBLE.hole[this.d]}`,640,700-28,{align:'center',size:12});
      text(g,`Portes : ${this.log.join(' · ')||'—'}`,1000,200,{size:14});text(g,this.wonLine(),1000,230,{size:13,color:C.amber});
      this.hud(g,'PR11','Lucky Route',`Bille ${Math.min(this.used+1,5)}/5 · ${this.score} / ${MARBLE.target[this.d]} pts`,'Objectif : guider 5 billes entre les trous vers les portes de score. Aucun hasard.',
        this.phase==='aim'?'← → position de départ · Espace lancer (auto après 4 s)':'← → incliner le plateau');
    }
  }
  function botMarble(game){
    const k=(c,d)=>game.key(c,d,{repeat:false});
    if(game.phase==='aim'){k('ArrowLeft',false);k('ArrowRight',false);if(game.lx===640)k('Space',true);else{k(game.lx<640?'ArrowRight':'ArrowLeft',true);}return;}
    if(game.phase!=='roll'){k('ArrowLeft',false);k('ArrowRight',false);return;}
    const b=game.ball,tx=routeX(b.y+b.vy*.35),vd=clamp((tx-b.x)*3,-200,200);
    k('ArrowRight',vd-b.vx>8);k('ArrowLeft',vd-b.vx<-8);
  }

  // =====================================================================
  // PR12 — Prize Workshop : gabarit 6×6, 6 pièces dans l'ordre, position et orientation exactes, chrono.
  const ASSEMBLY=Object.freeze({grid:6,cell:70,ox:300,oy:140,time:[75,60,45,35],penalty:3,start:[5,0]});
  function assemblyCheck(piece,x,y,rot){const [,px,py,pr,sym]=piece;if(x!==px||y!==py)return 'position';if(((rot-pr)%sym+sym)%sym!==0)return 'orientation';return 'ok';}
  class AssemblyGame extends Base{
    constructor(env){super(env,'assembly');this.fig=0;this.errors=0;this.done=[];this.wait=0;this.startFig();}
    startFig(){this.piece=0;this.timer=ASSEMBLY.time[this.d];this.newPiece();}
    newPiece(){[this.x,this.y]=ASSEMBLY.start;this.rot=0;}
    get spec(){return ASSEMBLY_FIGS[this.fig];}
    key(code,down,ev){
      const keys=[...ARROWS,'Space','Enter','KeyD','KeyF'];if(!keys.includes(code))return false;
      if(!down||this.wait>0||this.finished)return true;const n=ASSEMBLY.grid-1;
      if(code==='ArrowLeft')this.x=clamp(this.x-1,0,n);else if(code==='ArrowRight')this.x=clamp(this.x+1,0,n);
      else if(code==='ArrowUp')this.y=clamp(this.y-1,0,n);else if(code==='ArrowDown')this.y=clamp(this.y+1,0,n);
      else if(ev?.repeat)return true;
      else if(code==='KeyD')this.rot=(this.rot+1)%4;else if(code==='KeyF')this.rot=(this.rot+3)%4;
      else this.place();
      return true;
    }
    place(){const p=this.spec[2][this.piece],c=assemblyCheck(p,this.x,this.y,this.rot);
      if(c!=='ok'){this.errors++;this.timer-=ASSEMBLY.penalty;this.msg=`${p[0]} : mauvaise ${c} (−${ASSEMBLY.penalty} s).`;return;}
      this.score+=100;this.piece++;this.msg=`${p[0]} posé(e).`;
      if(this.piece>=6){const id='assembly-'+this.spec[0];this.grant(id);this.done.push(id);this.score+=Math.round(Math.max(0,this.timer)*10);this.msg=`${PRIZES[id].name} terminée !`;this.nextFig();}
      else this.newPiece();}
    nextFig(){this.fig++;this.wait=1;if(this.fig>=ASSEMBLY_FIGS.length)this.end('établi terminé');}
    update(dt){
      if(!this.tick(dt))return;
      if(this.wait>0){this.wait-=dt;if(this.wait<=0&&!this.finished)this.startFig();return;}
      this.timer-=dt;if(this.timer<=0){this.msg=`Temps écoulé : ${PRIZES['assembly-'+this.spec[0]].name} inachevée.`;this.nextFig();}
    }
    result(){return this.pack(this.score,[[2600,'S'],[1900,'A'],[800,'B'],[1,'C']],this.done.length>0,`${this.done.length}/3 figurine(s) · ${this.errors} erreur(s) de pose`);}
    inspect(){return {kind:'assembly',fig:this.fig,piece:this.piece,x:this.x,y:this.y,rot:this.rot,timer:this.timer,errors:this.errors,done:this.done.slice(),won:this.won.slice(),finished:this.finished};}
    drawPiece(g,p,x,y,rot,color,ghost){const s=ASSEMBLY.cell,cx=ASSEMBLY.ox+(x+.5)*s,cy=ASSEMBLY.oy+(y+.5)*s,kind=p[5];
      if(ghost){g.strokeStyle=color;g.lineWidth=2;g.setLineDash([5,5]);}
      if(kind==='rect'){const w=rot%2?s*.4:s*.9,h=rot%2?s*.9:s*.4;if(ghost)g.strokeRect(cx-w/2,cy-h/2,w,h);else{g.fillStyle=color;g.fillRect(cx-w/2,cy-h/2,w,h);}}
      else if(kind==='circle'){if(ghost){g.beginPath();g.arc(cx,cy,s*.32,0,TAU);g.stroke();}else shape(g,'circle',cx,cy,s*.32,color);}
      else{if(ghost){g.beginPath();for(let i=0;i<3;i++){const t=rot*Math.PI/2-Math.PI/2+i*TAU/3;i?g.lineTo(cx+Math.cos(t)*s*.4,cy+Math.sin(t)*s*.4):g.moveTo(cx+Math.cos(t)*s*.4,cy+Math.sin(t)*s*.4);}g.closePath();g.stroke();}else shape(g,'tri',cx,cy,s*.4,color,rot);}
      if(ghost)g.setLineDash([]);}
    draw(g,W,H){
      bg(g,W,H,this.env,'#11100c');const s=ASSEMBLY.cell,n=ASSEMBLY.grid,spec=this.spec||ASSEMBLY_FIGS[ASSEMBLY_FIGS.length-1];
      g.fillStyle=this.hc?'#000':'#1d1a14';g.fillRect(ASSEMBLY.ox,ASSEMBLY.oy,n*s,n*s);g.strokeStyle=C.dim;g.lineWidth=1;
      for(let i=0;i<=n;i++){g.beginPath();g.moveTo(ASSEMBLY.ox+i*s,ASSEMBLY.oy);g.lineTo(ASSEMBLY.ox+i*s,ASSEMBLY.oy+n*s);g.moveTo(ASSEMBLY.ox,ASSEMBLY.oy+i*s);g.lineTo(ASSEMBLY.ox+n*s,ASSEMBLY.oy+i*s);g.stroke();}
      const pieces=spec[2],cur=this.fig<ASSEMBLY_FIGS.length?this.piece:6;
      pieces.forEach((p,i)=>{if(i<cur)this.drawPiece(g,p,p[1],p[2],p[3],[C.cyan,C.magenta,C.amber][i%3],false);else this.drawPiece(g,p,p[1],p[2],p[3],i===cur?C.paper:C.dim,true);});
      if(!this.finished&&this.wait<=0&&cur<6){const p=pieces[cur];this.drawPiece(g,p,this.x,this.y,this.rot,C.amber+'cc',false);g.strokeStyle=C.amber;g.lineWidth=3;g.strokeRect(ASSEMBLY.ox+this.x*s,ASSEMBLY.oy+this.y*s,s,s);}
      text(g,spec[1],800,160,{size:18,weight:700,color:C.cyan});
      pieces.forEach((p,i)=>text(g,`${i<cur?'✔':i===cur?'▶':'·'} ${i+1}. ${p[0]}${p[4]===1?'':` · ${p[3]*90}°`}`,800,200+i*28,{size:15,color:i===cur?C.amber:i<cur?C.cyan:C.paper}));
      text(g,`Chrono ${Math.max(0,this.timer).toFixed(1)} s · erreur = −${ASSEMBLY.penalty} s`,800,390,{size:15});
      text(g,`Rotation de la pièce : ${this.rot*90}°`,800,418,{size:15});
      text(g,this.wonLine(),800,460,{size:13,color:C.amber});
      this.hud(g,'PR12','Prize Workshop',`Figurine ${Math.min(this.fig+1,3)}/3 · pièce ${Math.min(cur+1,6)}/6 · ${this.score} pts`,'Objectif : poser les 6 pièces dans l’ordre sur le gabarit (position et orientation en pointillés).',
        '← → ↑ ↓ déplacer · D / F tourner · Espace poser');
    }
  }
  function botAssembly(game){
    if(game.wait>0||game.finished)return;const k=c=>game.key(c,true,{repeat:false}),p=game.spec[2][game.piece];
    if(game.x!==p[1])k(game.x<p[1]?'ArrowRight':'ArrowLeft');else if(game.y!==p[2])k(game.y<p[2]?'ArrowDown':'ArrowUp');
    else if(assemblyCheck(p,game.x,game.y,game.rot)==='orientation')k('KeyD');else k('Space');
  }

  // =====================================================================
  const capsuleOf=engine=>class extends CapsuleGame{constructor(env){super(env,engine);}};
  const mod=(id,Game,controls,options,bot)=>Object.freeze({id,kind:'arcade',controls,options:options||(()=>[]),create:env=>new Game(env),bot});
  const capsuleControls=['Manivelle : Espace quand l’aiguille est dans la zone (6 tours)','Puis ← → ↑ ↓ choisir, Espace prendre, D échanger un doublon, K valider','Aucun tirage : chaque capsule gagnée = une pièce choisie au catalogue'];
  const MODULES=Object.freeze({
    claw3:mod('claw3',Claw3Game,['← → largeur, ↑ ↓ profondeur, D/F tourner la pince','Espace : descendre ; force constante 80 % affichée','Aligner la pince sur l’angle du lot ; essais gratuits selon difficulté'],null,botClaw3),
    bridge:mod('bridge',BridgeGame,['← → ↑ ↓ placer la pince au-dessus de la boîte','Espace : appuyer ; une extrémité fait pivoter, le centre glisse','Faire tomber 4 boîtes entre les barres ; emprise et écart affichés'],null,botBridge),
    ring:mod('ring',RingGame,['Espace : fixer la largeur du crochet en va-et-vient','Espace : fixer la profondeur ; le crochet descend seul','Tolérance de l’anneau affichée ; 4 lots, essais gratuits'],null,botRing),
    pusher:mod('pusher',PusherGame,['← → choisir le couloir, Espace lâcher un jeton fictif gratuit','Le poussoir va-et-vient ; les piles avancent par contact','Pousser les 4 figurines hors du bord ; aucun gain monétaire'],null,botPusher),
    'capsule-hikari':mod('capsule-hikari',capsuleOf('capsule-hikari'),capsuleControls,null,botCapsule),
    'capsule-mecha':mod('capsule-mecha',capsuleOf('capsule-mecha'),[...capsuleControls.slice(0,2),'Bonus : une série de 4 pièces complète un robot'],null,botCapsule),
    'capsule-memory':mod('capsule-memory',capsuleOf('capsule-memory'),capsuleControls,null,botCapsule),
    ticketlab:mod('ticketlab',TicketGame,['Espace : arrêter le chrono sur 7,77 s','← → ↑ ↓ viser, Espace tirer · mémoire : flèches = couleurs','Échanger les tickets fictifs (non convertibles) contre 3 lots affichés'],null,botTicket),
    stacker:mod('stacker',StackGame,['Espace : poser la rangée lumineuse','Ce qui dépasse tombe ; la rangée rétrécit','Lot mineur à 8 étages, lot majeur à 12'],null,botStack),
    marble:mod('marble',MarbleGame,['← → incliner le plateau (avant lancement : position)','Espace : lancer la bille','5 billes, trous fixes, portes de score ; aucun hasard'],null,botMarble),
    assembly:mod('assembly',AssemblyGame,['← → ↑ ↓ déplacer la pièce, D/F tourner','Espace : poser (position et orientation exactes)','3 figurines chronométrées ; la figurine finie est le lot'],null,botAssembly)
  });

  const API=Object.freeze({version:'0.79.0',MODULES,PRIZES,rng,hash,LIMIT,
    claw3:{CLAW3,claw3Layout,claw3Resolve,angGap,Claw3Game},
    bridge:{BRIDGE,BRIDGE_BOXES,boxExtent,bridgePush,boxFalls,BridgeGame},
    ring:{RING,ringLayout,ringCheck,tri,RingGame},
    pusher:{PUSH,pusherSetup,pushLane,pusherFront,PusherGame},
    capsule:{CAPSULE,CATALOGS,capsuleZones,inZone,mechaRobots,CapsuleGame},
    ticketlab:{TICKET,TICKET_LOTS,chronoTickets,shotTickets,targetPos,ticketSequence,shopBuy,TicketGame},
    stacker:{STACK,stackOverlap,StackGame},
    marble:{MARBLE,MARBLE_ROUTE,marbleStep,marbleHole,marbleGate,routeX,MarbleGame},
    assembly:{ASSEMBLY,ASSEMBLY_FIGS,assemblyCheck,AssemblyGame}});
  root.__SOMA_ARCADE79_PRIZE__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
