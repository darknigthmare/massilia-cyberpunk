/* SOMA v79 arcade — jeux de cartes originaux du Passage Hikari :
 * CA01 Mecha Deck (couloirs de robots), CA02 Phocée Tactics (pièces sur plateau 5×5), CA05 Circuit Racers (course de cartes),
 * CA06 Abyss Archive (plongée solo contre le deck), CA07 Avatar League (3 contre 3), CA08 Atelier Chronicle (fabrication),
 * MA21 Criée des Données (enchères en crédits fictifs puis livraison).
 * Cartes virtuelles gratuites, decks de départ fournis : aucune boutique, aucun booster, aucun argent réel, aucun pari.
 * Sélection commune : ← → carte/source, ↑ ↓ cible, Espace/Entrée valider, D fin du tour ; souris en bonus.
 * Tout hasard vient d'un PRNG déterministe à graine ; les cœurs de règles sont purs et exportés pour Node. */
(function(root){
  'use strict';
  const C={cyan:'#59d9d2',magenta:'#df5ca4',amber:'#e7ba74',ink:'#071016',paper:'#eee9dd',dim:'#5d6b70',panel:'#0d1c22',red:'#d77161',green:'#7bd88f'};
  const DIFFS=['initiation','normal','expert','master'];
  const dIndex=d=>Math.max(0,DIFFS.indexOf(d));
  function hash(text){let h=2166136261>>>0;for(const ch of String(text)){h^=ch.codePointAt(0);h=Math.imul(h,16777619)>>>0;}return h>>>0;}
  function rng(seed){let a=(typeof seed==='number'?seed:hash(seed))>>>0;
    return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rankOf=(score,table)=>table.find(([min])=>score>=min)?.[1]||'D';
  function text(g,s,x,y,{size=16,color=C.paper,align='left',weight=400}={}){g.font=`${weight} ${size}px monospace`;g.fillStyle=color;g.textAlign=align;g.fillText(s,x,y);}
  function bg(g,W,H,env,col='#071016'){g.fillStyle=env?.settings?.highContrast?'#000':col;g.fillRect(0,0,W,H);}
  function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  // Pioche jusqu'à n cartes ; la défausse est remélangée (graine) quand la pioche est vide.
  function drawTo(s,n,r){while(s.hand.length<n){if(!s.deck.length){if(!s.discard?.length)break;s.deck=shuffle(s.discard,r);s.discard=[];}s.hand.push(s.deck.shift());}}
  const pushLog=(log,s)=>{log.push(s);if(log.length>7)log.shift();};

  // ---------------------------------------------------------------- rendu commun
  function shape(g,kind,x,y,r,col,fill=true){
    g.beginPath();
    if(kind==='square')g.rect(x-r*.85,y-r*.85,r*1.7,r*1.7);
    else if(kind==='triangle'){g.moveTo(x,y-r);g.lineTo(x+r,y+r*.8);g.lineTo(x-r,y+r*.8);g.closePath();}
    else if(kind==='diamond'){g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath();}
    else if(kind==='hex'){for(let k=0;k<6;k++){const a=Math.PI/3*k+Math.PI/6,px=x+r*Math.cos(a),py=y+r*Math.sin(a);k?g.lineTo(px,py):g.moveTo(px,py);}g.closePath();}
    else if(kind==='star'){for(let k=0;k<10;k++){const a=-Math.PI/2+Math.PI/5*k,rr=k%2?r*.45:r,px=x+rr*Math.cos(a),py=y+rr*Math.sin(a);k?g.lineTo(px,py):g.moveTo(px,py);}g.closePath();}
    else g.arc(x,y,r,0,Math.PI*2);
    if(fill){g.fillStyle=col;g.fill();}else{g.strokeStyle=col;g.lineWidth=2;g.stroke();}
  }
  function wrap(g,s,x,y,w,size,color,maxLines=3){
    const n=Math.max(6,Math.floor(w/(size*.6)));let line='',ly=y,k=0;
    for(const word of String(s).split(' ')){if(line&&(line+word).length>n){if(++k>maxLines)return;text(g,line.trim(),x,ly,{size,color});ly+=size+3;line='';}line+=word+' ';}
    if(line.trim()&&k<maxLines)text(g,line.trim(),x,ly,{size,color});
  }
  // Carte : titre, coût, stats, icône-forme (la forme double la couleur).
  function card(g,x,y,w,h,c,{sel=false,ok=true,hc=false}={}){
    g.fillStyle=hc?'#000':sel?'#1d3340':C.panel;g.fillRect(x,y,w,h);
    g.strokeStyle=sel?C.paper:ok?(c.color||C.cyan):C.dim;g.lineWidth=sel?3:hc?2:1.5;g.strokeRect(x,y,w,h);
    if(c.cost!=null){shape(g,'circle',x+16,y+16,12,C.amber);text(g,String(c.cost),x+16,y+21,{size:14,weight:700,color:C.ink,align:'center'});}
    if(c.tag)text(g,c.tag,x+w-6,y+16,{size:10,align:'right',color:hc?C.paper:C.dim});
    shape(g,c.shape||'circle',x+w/2,y+44,Math.min(16,w/6),ok?(c.color||C.cyan):C.dim);
    wrap(g,c.title,x+7,y+78,w-12,w<120?11:13,C.paper,2);
    if(c.text&&h>140)wrap(g,c.text,x+7,y+112,w-12,10,hc?C.paper:'#9fb0b3',w<120?3:4);
    if(c.stats)text(g,c.stats,x+7,y+h-10,{size:w<120?12:14,weight:700,color:C.amber});
  }

  // ---------------------------------------------------------------- table commune (curseur, minuterie, souris)
  const ACT={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Space:'ok',Enter:'ok',KeyD:'end'};
  const HARD_LIMIT=350; // secondes simulées : toute partie s'arrête au plus tard ici
  class Table{
    constructor(env,kind,{turnLimit=15,aiDelay=.45}={}){
      this.env=env;this.kind=kind;this.d=dIndex(env.difficulty);this.r=rng(`${env.seed}|${kind}`);this.hc=!!env.settings?.highContrast;
      this.finished=false;this.reason='';this.log=[];this.ci=0;this.cj=0;this.t=0;this.idle=0;this.aiT=aiDelay;this.dec=0;this.hits=[];this.paused=false;
      this.turnLimit=turnLimit;this.aiDelay=aiDelay;this.endLabel='D · FIN DU TOUR';this.help='← → carte · ↑ ↓ cible · Espace jouer · D fin du tour';
    }
    say(s){pushLog(this.log,s);}
    mine(){return false;}
    sources(){return [];}
    targets(){return [];}
    clampCur(){const n=this.sources().length;this.ci=n?clamp(this.ci,0,n-1):0;const m=this.targets(this.ci).length;this.cj=m?clamp(this.cj,0,m-1):0;}
    key(code,down,ev){
      const a=ACT[code];if(!a)return false;if(!down||this.finished||this.paused)return true;
      if(ev?.repeat&&(a==='ok'||a==='end'))return true;if(!this.mine())return true;
      const n=this.sources().length;
      if(a==='left'||a==='right'){if(n){this.ci=(this.ci+(a==='left'?n-1:1))%n;this.cj=0;}}
      else if(a==='up'||a==='down'){const m=this.targets(this.ci).length;if(m)this.cj=(this.cj+(a==='up'?m-1:1))%m;}
      else if(a==='ok')this.choose(this.ci,this.cj);
      else this.doPass();
      return true;
    }
    choose(i,j){
      if(!this.mine()||this.finished)return false;const t=this.targets(i);
      if(!t.length||j<0||j>=t.length){this.say(this.why?.(i)||'Action impossible maintenant.');return false;}
      const ok=this.play(i,j);if(ok===false)return false;this.idle=0;this.dec++;this.after();return true;
    }
    doPass(){this.idle=0;this.dec++;this.pass();this.aiT=this.aiDelay;this.after();}
    after(){this.check();if(!this.finished)this.clampCur();}
    finish(reason){if(this.finished)return;this.finished=true;this.reason=reason;}
    pointer(type,x,y){
      if(type!=='down'||this.finished||!this.mine())return;
      for(let k=this.hits.length-1;k>=0;k--){const h=this.hits[k];if(x<h.x||x>h.x+h.w||y<h.y||y>h.y+h.h)continue;
        if(h.end)this.doPass();
        else if(h.j!=null)this.choose(this.ci,h.j);
        else if(h.i!=null){if(this.ci===h.i&&this.targets(h.i).length===1)this.choose(h.i,0);else{this.ci=h.i;this.cj=0;}}
        return;}
    }
    pause(){this.paused=true;}
    resume(){this.paused=false;}
    stop(){this.paused=true;}
    update(dt){
      if(this.finished||this.paused)return;this.t+=dt;
      if(this.t>=HARD_LIMIT){this.say('Fin de session : décompte final.');this.timeout();this.finish('temps');return;}
      if(this.mine()){this.idle+=dt;if(this.idle>=this.turnLimit){this.say('Temps de décision écoulé : tour passé.');this.doPass();}}
      else{this.idle=0;this.aiT-=dt;if(this.aiT<=0){this.aiT=this.aiDelay;this.aiStep();this.dec++;this.after();}}
    }
    // Rangée de cartes, bouton de fin, cible courante, journal, aide.
    drawCommon(g,W,H,{handY=505}={}){
      this.hits=[];const src=this.sources(),n=src.length,mine=this.mine()&&!this.finished;
      const zone=this.handWidth||900,cw=Math.min(140,Math.floor(zone/Math.max(1,n))-6),ch=170;
      src.forEach((c,i)=>{const x=30+i*(cw+6),sel=mine&&i===this.ci;card(g,x,handY+(sel?-8:0),cw,ch,c,{sel,ok:c.ok!==false,hc:this.hc});this.hits.push({x,y:handY,w:cw,h:ch,i});});
      if(!n)text(g,this.emptyHand||'(aucune carte)',40,handY+80,{color:C.dim});
      g.fillStyle=this.hc?'#000':C.panel;g.fillRect(950,505,300,44);g.strokeStyle=C.amber;g.lineWidth=2;g.strokeRect(950,505,300,44);
      text(g,this.endLabel,1100,533,{align:'center',weight:700,color:C.amber});this.hits.push({x:950,y:505,w:300,h:44,end:true});
      if(mine){const t=this.targets(this.ci),tg=t[this.cj];
        const lab=tg?`Cible ${this.cj+1}/${t.length} : ${tg.label}`:'';text(g,tg?(lab.length>46?lab.slice(0,45)+'…':lab):'Aucune cible : '+(this.why?.(this.ci)||'carte injouable'),950,570,{size:12,color:tg?C.cyan:C.red});
        const left=Math.max(0,this.turnLimit-this.idle)/this.turnLimit;g.fillStyle=C.dim;g.fillRect(950,553,300,4);g.fillStyle=left<.3?C.red:C.cyan;g.fillRect(950,553,300*left,4);}
      else text(g,this.finished?'Partie terminée':'Adversaire en action…',950,570,{size:12,color:C.magenta});
      this.log.slice(-6).forEach((l,i)=>text(g,l.length>44?l.slice(0,43)+'…':l,950,592+i*16,{size:11,color:i===Math.min(5,this.log.length-1)?C.paper:'#93a3a6'}));
      text(g,this.help,640,712,{size:12,color:C.dim,align:'center'});
    }
  }
  // Bot générique : lit l'état, ne fait qu'appuyer sur des touches (plan recalculé à chaque décision).
  function makeBot(plan){
    const memo=new WeakMap();
    return (game,dt)=>{
      if(game.finished||!game.mine())return;
      let m=memo.get(game);if(!m||m.dec!==game.dec){m={dec:game.dec,p:plan(game),wait:.1,tries:0};memo.set(game,m);}
      if(m.wait>0){m.wait-=dt;return;}
      const p=m.p;let code;
      if(!p||p.end||++m.tries>60)code='KeyD';
      else{const n=game.sources().length;
        if(game.ci!==p.i)code=((p.i-game.ci+n)%n)<=n/2?'ArrowRight':'ArrowLeft';
        else if(game.cj!==p.j){const k=game.targets(p.i).length;code=((p.j-game.cj+k)%k)<=k/2?'ArrowDown':'ArrowUp';}
        else code='Space';}
      game.key(code,true,{repeat:false});game.key(code,false,{repeat:false});
    };
  }

  // =====================================================================
  // CA01 — Mecha Deck : 3 couloirs de 5 cases, générateurs de 20 PV, 15 tours.
  const MECHA_RULES=Object.freeze({lanes:3,cells:5,gen:20,maxTurns:15,hand:4,energyMax:6,turret:1});
  const MECHA_CARDS=Object.freeze({
    eclaireur:{name:'Éclaireur Gabian',cost:1,atk:1,arm:2,spd:2,ab:'rapide',shape:'triangle',text:'Rapide : avance de 2 cases par tour.'},
    cogneur:{name:'Cogneur du J4',cost:2,atk:3,arm:2,spd:1,shape:'square',text:'Frappe lourde au contact.'},
    docker:{name:'Docker blindé',cost:3,atk:2,arm:4,spd:1,ab:'bouclier',shape:'hex',text:'Bouclier : −1 à chaque coup reçu.'},
    mecano:{name:'Mécano Hikari',cost:2,atk:1,arm:3,spd:1,ab:'reparation',shape:'circle',text:'Réparation : +1 blindage aux alliés du couloir.'},
    lancerail:{name:'Lance-rail',cost:3,atk:2,arm:2,spd:1,ab:'artillerie',shape:'diamond',text:'Artillerie : tire sur l’ennemi à 3 cases.'},
    titan:{name:'Titan du Port',cost:5,atk:4,arm:7,spd:1,ab:'bouclier',shape:'hex',text:'Bouclier. Lent, massif.'},
    iem:{name:'Impulsion IEM',cost:2,tactic:'iem',dmg:3,shape:'star',text:'3 dégâts à l’ennemi le plus avancé du couloir.'},
    patch:{name:'Patch générateur',cost:2,tactic:'patch',heal:4,shape:'star',text:'+4 PV à votre générateur.'}
  });
  const MECHA_DECK=Object.freeze(['eclaireur','eclaireur','eclaireur','cogneur','cogneur','cogneur','docker','docker','mecano','mecano','lancerail','lancerail','titan','iem','iem','patch']);
  const MSIDE={p:'Vous',a:'IA'},mOther=s=>s==='p'?'a':'p',mDir=s=>s==='p'?1:-1;
  function newMecha(seed,d=1){
    const r=rng('mecha|'+seed),side=()=>({deck:shuffle(MECHA_DECK.slice(),r),discard:[],hand:[],gen:MECHA_RULES.gen,energy:0,kills:0,dealt:0,bonus:0});
    const m={seed,r,sides:{p:side(),a:side()},lanes:[0,1,2].map(()=>new Array(MECHA_RULES.cells).fill(null)),turn:1,active:'p',over:null,log:[],uid:0};
    m.sides.a.bonus=[-1,0,0,1][d]||0;mechaStart(m,'p');return m;
  }
  function mechaStart(m,side){const s=m.sides[side];s.energy=Math.max(1,Math.min(m.turn+1,MECHA_RULES.energyMax)+s.bonus);drawTo(s,MECHA_RULES.hand,m.r);}
  const deployCell=side=>side==='p'?0:MECHA_RULES.cells-1;
  function mechaFront(cells,side){const idx=cells.map((u,c)=>u&&u.side===side?c:-1).filter(c=>c>=0);return idx.length?(side==='p'?Math.max(...idx):Math.min(...idx)):-1;}
  function mechaTargets(m,side,hi){
    const s=m.sides[side],c=MECHA_CARDS[s.hand[hi]];if(!c||c.cost>s.energy||m.over||m.active!==side)return [];
    if(c.tactic==='iem')return [0,1,2].filter(l=>mechaFront(m.lanes[l],mOther(side))>=0);
    if(c.tactic==='patch')return s.gen<MECHA_RULES.gen?[-1]:[];
    return [0,1,2].filter(l=>!m.lanes[l][deployCell(side)]);
  }
  function mechaHit(u,n,pierce=false){const k=Math.max(0,n-(!pierce&&u.ab==='bouclier'?1:0));u.arm-=k;return k;}
  function mechaClean(m,l){const cells=m.lanes[l];cells.forEach((u,c)=>{if(u&&u.arm<=0){cells[c]=null;m.sides[mOther(u.side)].kills++;pushLog(m.log,`${MECHA_CARDS[u.id].name} (${MSIDE[u.side]}) détruit`);}});}
  function mechaPlay(m,side,hi,lane){
    if(!mechaTargets(m,side,hi).includes(lane))return false;
    const s=m.sides[side],id=s.hand.splice(hi,1)[0],c=MECHA_CARDS[id];s.energy-=c.cost;s.discard.push(id);
    if(c.tactic==='iem'){const f=mechaFront(m.lanes[lane],mOther(side)),u=m.lanes[lane][f];mechaHit(u,c.dmg,true);pushLog(m.log,`${MSIDE[side]} : IEM couloir ${lane+1}`);mechaClean(m,lane);}
    else if(c.tactic==='patch'){s.gen=Math.min(MECHA_RULES.gen,s.gen+c.heal);pushLog(m.log,`${MSIDE[side]} : générateur +${c.heal}`);}
    else{m.lanes[lane][deployCell(side)]={id,side,atk:c.atk,arm:c.arm,max:c.arm,spd:c.spd,ab:c.ab||null,uid:++m.uid};pushLog(m.log,`${MSIDE[side]} : ${c.name} → couloir ${lane+1}`);}
    return true;
  }
  // Fin de manche : artillerie, réparation, avance, contact, assaut des générateurs (tourelle 1).
  function mechaResolve(m){
    const L=MECHA_RULES.cells,first=m.turn%2?'p':'a';
    m.lanes.forEach((cells,l)=>{
      const shots=[];
      cells.forEach((u,c)=>{if(!u||u.ab!=='artillerie')return;let hit=false;for(let k=1;k<=3;k++){const v=cells[c+mDir(u.side)*k];if(v===undefined)break;if(v&&v.side!==u.side){shots.push([v,u.atk]);hit=true;break;}}
        const far=u.side==='p'?L-1-c:c;if(!hit&&far<3){m.sides[mOther(u.side)].gen-=1;m.sides[u.side].dealt+=1;pushLog(m.log,`Couloir ${l+1} : bombardement −1 (${MSIDE[mOther(u.side)]})`);}});
      shots.forEach(([v,n])=>mechaHit(v,n));mechaClean(m,l);
      cells.forEach(u=>{if(u&&u.ab==='reparation')cells.forEach(v=>{if(v&&v.side===u.side)v.arm=Math.min(v.max,v.arm+1);});});
      for(let step=1;step<=2;step++)for(const side of [first,mOther(first)]){
        const d=mDir(side),order=cells.map((u,c)=>c).filter(c=>cells[c]&&cells[c].side===side&&cells[c].spd>=step).sort((a,b)=>(b-a)*d);
        for(const c of order){const n=c+d;if(n<0||n>=L||cells[n])continue;cells[n]=cells[c];cells[c]=null;}}
      const pc=mechaFront(cells,'p'),ac=mechaFront(cells,'a');
      if(pc>=0&&ac>=0&&ac===pc+1){const P=cells[pc],A=cells[ac],pa=P.atk,aa=A.atk;mechaHit(A,pa);mechaHit(P,aa);
        // Débordement : un coup qui détruit son adversaire reporte l'excédent sur le générateur derrière lui.
        const spill=(src,dst,ex)=>{if(ex>0){m.sides[dst].gen-=ex;m.sides[src].dealt+=ex;pushLog(m.log,`Couloir ${l+1} : débordement −${ex} (${MSIDE[dst]})`);}};
        if(A.arm<=0)spill('p','a',Math.min(pa,-A.arm));if(P.arm<=0)spill('a','p',Math.min(aa,-P.arm));}
      if(pc===L-1){const u=cells[pc];m.sides.a.gen-=u.atk;m.sides.p.dealt+=u.atk;mechaHit(u,MECHA_RULES.turret);pushLog(m.log,`Couloir ${l+1} : générateur IA −${u.atk}`);}
      if(ac===0){const u=cells[ac];m.sides.p.gen-=u.atk;m.sides.a.dealt+=u.atk;mechaHit(u,MECHA_RULES.turret);pushLog(m.log,`Couloir ${l+1} : votre générateur −${u.atk}`);}
      mechaClean(m,l);
    });
  }
  function mechaOutcome(m,final=false){
    const p=m.sides.p.gen,a=m.sides.a.gen;
    if(p<=0||a<=0)return p>a?'player':a>p?'ai':'draw';
    if(final||m.turn>MECHA_RULES.maxTurns)return p>a?'player':a>p?'ai':'draw';
    return null;
  }
  function mechaEnd(m){
    if(m.over)return m.over;
    if(m.active==='p'){m.active='a';mechaStart(m,'a');return null;}
    mechaResolve(m);m.turn++;m.over=mechaOutcome(m);
    if(!m.over){m.active='p';mechaStart(m,'p');}
    return m.over;
  }
  // Valeur d'une pose : menace dans le couloir, poussée vers le générateur adverse.
  function mechaValue(m,side,hi,lane){
    const s=m.sides[side],c=MECHA_CARDS[s.hand[hi]],o=mOther(side),L=MECHA_RULES.cells;
    if(c.tactic==='patch')return s.gen<=10?7:s.gen<=15?2.5:-1;
    if(c.tactic==='iem'){const f=mechaFront(m.lanes[lane],o),u=m.lanes[lane][f],dist=side==='p'?f:L-1-f;return (u.arm<=3?u.atk*2+u.arm+2:u.atk)+(L-dist)*.6;}
    const cells=m.lanes[lane];let threat=0,mine=0;
    cells.forEach((u,ci)=>{if(!u)return;const dist=side==='p'?ci:L-1-ci;if(u.side===o)threat+=u.atk*(1+(L-dist)*.25)+u.arm*.3;else mine+=u.atk+u.arm*.3;});
    let v=c.atk*1.3+c.arm*.55+(c.ab?1:0)+(c.cost*.3);
    v+=threat>mine?(threat-mine)*.8:0;if(threat===0)v+=1.2-mine*.15;
    return v;
  }
  function mechaChoose(m,side,noise=0,r=null){
    let best=null;const s=m.sides[side];
    s.hand.forEach((id,hi)=>{for(const lane of mechaTargets(m,side,hi)){const v=mechaValue(m,side,hi,lane)+(noise&&r?r()*noise:0);if(v>0&&(!best||v>best.v))best={hi,lane,v};}});
    return best;
  }
  // Choix par simulation d'une fin de manche (bot, IA experte) : écart de générateurs, forces en jeu, progression.
  function mechaClone(m){return {...m,r:()=>0,log:[],sides:{p:{...m.sides.p,hand:m.sides.p.hand.slice(),discard:[]},a:{...m.sides.a,hand:m.sides.a.hand.slice(),discard:[]}},
    lanes:m.lanes.map(c=>c.map(u=>u&&{...u}))};}
  function mechaScore(m,side){const o=mOther(side),L=MECHA_RULES.cells;let v=(m.sides[side].gen-m.sides[o].gen)*2.5;
    m.lanes.forEach(cells=>cells.forEach((u,c)=>{if(!u)return;const prog=u.side==='p'?c:L-1-c;v+=(u.side===side?1:-1)*(u.atk*1.5+u.arm*.7+(u.ab?1:0)+prog*.3);}));return v;}
  function mechaSimChoose(m,side){
    const base=mechaClone(m);mechaResolve(base);const b0=mechaScore(base,side);let best=null;
    m.sides[side].hand.forEach((id,hi)=>{for(const lane of mechaTargets(m,side,hi)){const n=mechaClone(m);mechaPlay(n,side,hi,lane);mechaResolve(n);
      const v=mechaScore(n,side)-b0+MECHA_CARDS[id].cost*.05;if(v>.2&&(!best||v>best.v))best={hi,lane,v};}});
    return best;
  }
  class MechaGame extends Table{
    constructor(env){super(env,'mecha-deck',{turnLimit:20,aiDelay:.4});this.m=newMecha(env.seed,this.d);this.log=this.m.log;this.noise=[6,3.5,1,0][this.d];
      this.say('Détruisez le générateur IA (20 PV) en 15 tours.');}
    mine(){return !this.m.over&&this.m.active==='p';}
    sources(){const s=this.m.sides.p;return s.hand.map((id,i)=>{const c=MECHA_CARDS[id];
      return {title:c.name,cost:c.cost,shape:c.shape,color:c.tactic?C.amber:C.cyan,tag:c.tactic?'tactique':'unité',text:c.text,stats:c.tactic?'':`⚔${c.atk} ⛨${c.arm}`,ok:mechaTargets(this.m,'p',i).length>0};});}
    targets(i){return mechaTargets(this.m,'p',i).map(l=>({lane:l,label:l<0?'Votre générateur':'Couloir '+(l+1)}));}
    why(i){const s=this.m.sides.p,c=MECHA_CARDS[s.hand[i]];if(!c)return 'Main vide.';return c.cost>s.energy?'Énergie insuffisante.':c.tactic==='iem'?'Aucun ennemi visé.':c.tactic?'Générateur plein.':'Case de départ occupée.';}
    play(i,j){const t=this.targets(i)[j];return mechaPlay(this.m,'p',i,t.lane);}
    pass(){mechaEnd(this.m);}
    aiStep(){const c=this.d>=2?mechaSimChoose(this.m,'a'):mechaChoose(this.m,'a',this.noise,this.r);if(c)mechaPlay(this.m,'a',c.hi,c.lane);else mechaEnd(this.m);}
    check(){if(this.m.over)this.finish(this.m.over);}
    timeout(){this.m.over=this.m.over||mechaOutcome(this.m,true);}
    result(){const m=this.m,o=m.over||'abandon',p=m.sides.p,a=m.sides.a;
      const score=Math.max(0,p.dealt*400+p.kills*150+Math.max(0,p.gen)*100+(o==='player'?6000:o==='draw'?2000:0));
      return {score,rank:rankOf(score,[[14000,'S'],[11000,'A'],[8000,'B'],[4000,'C']]),completed:o==='player',outcome:o,
        detail:`${o==='player'?'Victoire':o==='ai'?'Défaite':o==='draw'?'Égalité':'Interrompu'} · générateurs ${Math.max(0,p.gen)} contre ${Math.max(0,a.gen)} · ${p.kills} robot(s) détruit(s) · tour ${Math.min(m.turn,15)}/15`};}
    inspect(){const m=this.m;return {kind:'mecha-deck',turn:m.turn,active:m.active,over:m.over,energy:m.sides.p.energy,gen:{player:m.sides.p.gen,ai:m.sides.a.gen},
      hand:m.sides.p.hand.slice(),lanes:m.lanes.map(c=>c.map(u=>u&&{id:u.id,side:u.side,atk:u.atk,arm:u.arm})),cursor:[this.ci,this.cj],finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0a1016');const m=this.m,P=m.sides.p,A=m.sides.a,L=MECHA_RULES.cells;
      text(g,'CA01 MECHA DECK',30,34,{size:20,weight:700,color:C.cyan});
      text(g,`Tour ${Math.min(m.turn,15)}/15 · énergie ${P.energy} · pioche ${P.deck.length}`,640,34,{align:'center',color:C.amber,weight:700});
      text(g,this.finished?'Terminé':this.mine()?'À vous':'L’IA joue…',1250,34,{align:'right',color:this.mine()?C.cyan:C.magenta,weight:700});
      const gen=(x,s,col,lab)=>{g.fillStyle=this.hc?'#000':C.panel;g.fillRect(x,70,120,380);g.strokeStyle=col;g.lineWidth=2;g.strokeRect(x,70,120,380);
        text(g,lab,x+60,96,{align:'center',size:13,weight:700,color:col});shape(g,'hex',x+60,200,34,col,false);
        text(g,String(Math.max(0,s.gen)),x+60,208,{align:'center',size:26,weight:700,color:col});
        g.fillStyle=C.dim;g.fillRect(x+15,420,90,10);g.fillStyle=col;g.fillRect(x+15,420,90*Math.max(0,s.gen)/20,10);};
      gen(30,P,C.cyan,'VOUS');gen(1130,A,C.magenta,'IA');
      const tgt=this.mine()?this.targets(this.ci)[this.cj]:null;
      for(let l=0;l<3;l++){const y=70+l*128;
        for(let c=0;c<L;c++){const x=160+c*193;g.strokeStyle=(tgt&&tgt.lane===l)?C.amber:'#24343a';g.lineWidth=tgt&&tgt.lane===l?3:1;g.strokeRect(x,y,187,120);
          const u=m.lanes[l][c];if(!u)continue;const k=MECHA_CARDS[u.id],col=u.side==='p'?C.cyan:C.magenta;
          g.fillStyle=this.hc?'#000':'#122630';g.fillRect(x+6,y+6,175,108);g.strokeStyle=col;g.lineWidth=2;g.strokeRect(x+6,y+6,175,108);
          shape(g,k.shape,x+30,y+38,14,col);text(g,u.side==='p'?'▶':'◀',x+172,y+28,{align:'right',color:col,weight:700});
          wrap(g,k.name,x+50,y+30,110,11,C.paper,2);text(g,`⚔${u.atk}  ⛨${u.arm}/${u.max}`,x+14,y+100,{size:15,weight:700,color:C.amber});
          if(u.ab)text(g,{bouclier:'bouclier',artillerie:'artillerie',reparation:'réparation',rapide:'rapide'}[u.ab],x+14,y+80,{size:10,color:'#9fb0b3'});}
        text(g,'C'+(l+1),150,y+66,{align:'right',size:12,color:C.dim});}
      text(g,'Fin de manche : artillerie, réparation, avance, contact (excédent → générateur). Au bout : frappe le générateur (tourelle −1).',640,476,{align:'center',size:12,color:C.dim});
      this.drawCommon(g,W,H);
    }
  }
  const mechaBot=makeBot(game=>{const c=mechaSimChoose(game.m,'p');if(!c)return {end:true};
    const j=game.targets(c.hi).findIndex(t=>t.lane===c.lane);return {i:c.hi,j};});

  // =====================================================================
  // CA02 — Phocée Tactics : plateau 5×5, balises, capitaine.
  const ORTH=[[1,0],[-1,0],[0,1],[0,-1]],DIAG=[[1,1],[1,-1],[-1,1],[-1,-1]],K8=ORTH.concat(DIAG),KNIGHT=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
  const PHOCEE_RULES=Object.freeze({size:5,beacons:[10,12,14],maxRounds:25,hand:3});
  const PHOCEE_PIECES=Object.freeze({
    capitaine:{name:'Capitaine',short:'C',val:0,shape:'star',steps:K8,text:'1 case dans toutes les directions. Sa capture perd la partie.'},
    hoplite:{name:'Hoplite',short:'H',val:2,shape:'square',steps:ORTH,text:'1 case orthogonale.'},
    gabian:{name:'Gabian',short:'G',val:3,shape:'triangle',slides:DIAG,range:2,text:'Glisse en diagonale jusqu’à 2 cases.'},
    trireme:{name:'Trirème',short:'T',val:4,shape:'hex',slides:ORTH,range:3,text:'Glisse en ligne jusqu’à 3 cases.'},
    cavalier:{name:'Cavalier',short:'K',val:3,shape:'circle',steps:KNIGHT,text:'Saut en L, passe par-dessus.'},
    oracle:{name:'Oracle',short:'O',val:4,shape:'diamond',steps:K8.concat([[2,0],[-2,0],[0,2],[0,-2]]),text:'1 case partout ou saut de 2 en ligne.'}
  });
  const PHOCEE_DECK=Object.freeze(['hoplite','hoplite','hoplite','gabian','gabian','trireme','trireme','cavalier','cavalier','oracle']);
  const pOther=s=>s==='p'?'a':'p';
  function pieceMoves(b,idx){
    const p=b[idx];if(!p)return [];const k=PHOCEE_PIECES[p.t],x=idx%5,y=Math.floor(idx/5),out=[];
    for(const [dx,dy] of k.steps||[]){const tx=x+dx,ty=y+dy;if(tx<0||ty<0||tx>4||ty>4)continue;const q=b[ty*5+tx];if(!q||q.s!==p.s)out.push(ty*5+tx);}
    for(const [dx,dy] of k.slides||[])for(let s=1;s<=k.range;s++){const tx=x+dx*s,ty=y+dy*s;if(tx<0||ty<0||tx>4||ty>4)break;const q=b[ty*5+tx];if(q){if(q.s!==p.s)out.push(ty*5+tx);break;}out.push(ty*5+tx);}
    return out;
  }
  const deployRows=side=>side==='p'?[15,16,17,18,19,20,21,22,23,24]:[0,1,2,3,4,5,6,7,8,9];
  function phoceeActions(b,hand,side){
    const out=[],seen=new Set();
    hand.forEach((t,hi)=>{if(seen.has(t))return;seen.add(t);for(const c of deployRows(side))if(!b[c])out.push({k:'deploy',hi,to:c});});
    b.forEach((p,i)=>{if(p&&p.s===side)for(const to of pieceMoves(b,i))out.push({k:'move',from:i,to});});
    return out;
  }
  function phoceeApply(b,hands,side,a){
    const nb=b.slice(),nh={p:hands.p.slice(),a:hands.a.slice()};let cap=null;
    if(a.k==='deploy'){const t=nh[side].splice(a.hi,1)[0];nb[a.to]={t,s:side};}
    else{cap=nb[a.to];nb[a.to]=nb[a.from];nb[a.from]=null;}
    return {b:nb,hands:nh,cap,win:cap?.t==='capitaine'};
  }
  const holds=(b,s)=>PHOCEE_RULES.beacons.every(c=>b[c]&&b[c].s===s);
  function bestCapture(b,side){let best=0;b.forEach((p,i)=>{if(p&&p.s===side)for(const to of pieceMoves(b,i)){const q=b[to];if(q){const v=q.t==='capitaine'?500:PHOCEE_PIECES[q.t].val;if(v>best)best=v;}}});return best;}
  function phoceeEval(b,hands,side,toMove){
    const o=pOther(side);let cs=false,co=false,v=0;
    b.forEach((p,i)=>{if(!p)return;if(p.t==='capitaine'){if(p.s===side)cs=true;else co=true;return;}const val=PHOCEE_PIECES[p.t].val,y=Math.floor(i/5),adv=p.s==='p'?4-y:y;v+=(p.s===side?1:-1)*(val+adv*.12);});
    if(!cs)return -9999;if(!co)return 9999;
    if(toMove===side&&holds(b,side))return 9000;if(toMove===o&&holds(b,o))return -9000;
    for(const c of PHOCEE_RULES.beacons)if(b[c])v+=(b[c].s===side?2.5:-2.5);
    v+=hands[side].reduce((s,t)=>s+PHOCEE_PIECES[t].val*.7,0)-hands[o].reduce((s,t)=>s+PHOCEE_PIECES[t].val*.7,0);
    if(toMove===side)v+=bestCapture(b,side)*.9;else v-=bestCapture(b,o)*.9;
    if(holds(b,side))v+=10;if(holds(b,o))v-=10;
    return v;
  }
  function phoceeBest(b,hands,side,depth=1,noise=0,r=null){
    const o=pOther(side);let best=null;
    for(const a of phoceeActions(b,hands[side],side)){
      const n1=phoceeApply(b,hands,side,a);let v;
      if(n1.win)v=99999;
      else if(depth<=1)v=phoceeEval(n1.b,n1.hands,side,o);
      else{let worst=Infinity;for(const a2 of phoceeActions(n1.b,n1.hands[o],o)){const n2=phoceeApply(n1.b,n1.hands,o,a2);const w=n2.win?-99999:phoceeEval(n2.b,n2.hands,side,side);if(w<worst)worst=w;}
        v=worst===Infinity?phoceeEval(n1.b,n1.hands,side,o):worst;}
      if(noise&&r)v+=r()*noise;
      if(!best||v>best.v)best={a,v};
    }
    return best?.a||null;
  }
  function newPhocee(seed){
    const r=rng('phocee|'+seed),b=new Array(25).fill(null);b[22]={t:'capitaine',s:'p'};b[2]={t:'capitaine',s:'a'};
    const ph={r,b,sides:{p:{deck:shuffle(PHOCEE_DECK.slice(),r),hand:[],caps:0},a:{deck:shuffle(PHOCEE_DECK.slice(),r),hand:[],caps:0}},active:'p',round:1,over:null,log:[]};
    phoceeStart(ph);return ph;
  }
  const phHands=ph=>({p:ph.sides.p.hand,a:ph.sides.a.hand});
  function phoceeStart(ph){const s=ph.sides[ph.active];drawTo(s,PHOCEE_RULES.hand,ph.r);
    if(holds(ph.b,ph.active)){ph.over=ph.active==='p'?'player':'ai';pushLog(ph.log,`${ph.active==='p'?'Vous tenez':'L’IA tient'} les 3 balises un tour complet !`);}}
  function phoceeJudge(ph){
    const n=s=>PHOCEE_RULES.beacons.filter(c=>ph.b[c]?.s===s).length,mat=s=>ph.b.reduce((t,p)=>t+(p&&p.s===s&&p.t!=='capitaine'?PHOCEE_PIECES[p.t].val:0),0);
    const d=n('p')-n('a')||mat('p')-mat('a');return d>0?'player':d<0?'ai':'draw';
  }
  function phoceeDo(ph,side,a){
    if(ph.over||ph.active!==side)return false;
    const hands=phHands(ph),ok=phoceeActions(ph.b,hands[side],side).some(x=>x.k===a.k&&x.to===a.to&&(a.k==='deploy'?hands[side][x.hi]===hands[side][a.hi]:x.from===a.from));if(!ok)return false;
    const who=side==='p'?'Vous':'IA',col=c=>'ABCDE'[c%5]+(5-Math.floor(c/5));
    if(a.k==='deploy'){const t=ph.sides[side].hand.splice(a.hi,1)[0];ph.b[a.to]={t,s:side};pushLog(ph.log,`${who} : ${PHOCEE_PIECES[t].name} posé en ${col(a.to)}`);}
    else{const q=ph.b[a.to],p=ph.b[a.from];ph.b[a.to]=p;ph.b[a.from]=null;
      pushLog(ph.log,`${who} : ${PHOCEE_PIECES[p.t].name} ${col(a.from)}→${col(a.to)}${q?' capture '+PHOCEE_PIECES[q.t].name:''}`);
      if(q){ph.sides[side].caps++;if(q.t==='capitaine'){ph.over=side==='p'?'player':'ai';return true;}}}
    phoceeNext(ph);return true;
  }
  function phoceeNext(ph){if(ph.over)return;if(ph.active==='a')ph.round++;
    if(ph.round>PHOCEE_RULES.maxRounds){ph.over=phoceeJudge(ph);return;}ph.active=pOther(ph.active);phoceeStart(ph);}
  class PhoceeGame extends Table{
    constructor(env){super(env,'phocee-tactics',{turnLimit:12,aiDelay:.5});this.ph=newPhocee(env.seed);this.log=this.ph.log;
      this.depth=[1,1,2,2][this.d];this.noise=[4,1.6,.4,0][this.d];this.endLabel='D · PASSER';
      this.help='← → carte ou pièce · ↑ ↓ case · Espace valider · D passer';this.say('Capturez le capitaine ou tenez les 3 balises un tour.');}
    mine(){return !this.ph.over&&this.ph.active==='p';}
    pieces(){return this.ph.b.map((p,i)=>p&&p.s==='p'?i:-1).filter(i=>i>=0);}
    sources(){const s=this.ph.sides.p,hand=s.hand.map(t=>{const k=PHOCEE_PIECES[t];return {kind:'card',t,title:k.name,shape:k.shape,color:C.cyan,tag:'à poser',text:k.text,stats:`valeur ${k.val}`};});
      return hand.concat(this.pieces().map(i=>{const k=PHOCEE_PIECES[this.ph.b[i].t];return {kind:'piece',at:i,t:this.ph.b[i].t,title:k.name+' '+'ABCDE'[i%5]+(5-Math.floor(i/5)),shape:k.shape,color:C.amber,tag:'en jeu',text:k.text,stats:'déplacer'};}));}
    targets(i){const src=this.sources()[i];if(!src||!this.mine())return [];const lab=c=>'Case '+'ABCDE'[c%5]+(5-Math.floor(c/5))+(PHOCEE_RULES.beacons.includes(c)?' (balise)':'');
      if(src.kind==='card')return deployRows('p').filter(c=>!this.ph.b[c]).map(c=>({to:c,label:'Poser en '+lab(c)}));
      return pieceMoves(this.ph.b,src.at).map(c=>({to:c,label:lab(c)+(this.ph.b[c]?' · capture '+PHOCEE_PIECES[this.ph.b[c].t].name:'')}));}
    why(){return 'Aucun coup pour cette pièce.';}
    play(i,j){const src=this.sources()[i],t=this.targets(i)[j];
      return phoceeDo(this.ph,'p',src.kind==='card'?{k:'deploy',hi:i,to:t.to}:{k:'move',from:src.at,to:t.to});}
    pass(){pushLog(this.ph.log,'Vous passez.');phoceeNext(this.ph);}
    aiStep(){const a=phoceeBest(this.ph.b,phHands(this.ph),'a',this.depth,this.noise,this.r);if(a)phoceeDo(this.ph,'a',a);else{pushLog(this.ph.log,'IA passe.');phoceeNext(this.ph);}}
    check(){if(this.ph.over)this.finish(this.ph.over);}
    timeout(){this.ph.over=this.ph.over||phoceeJudge(this.ph);}
    result(){const ph=this.ph,o=ph.over||'abandon',bp=PHOCEE_RULES.beacons.filter(c=>ph.b[c]?.s==='p').length;
      const score=ph.sides.p.caps*600+bp*500+(o==='player'?8000+Math.max(0,PHOCEE_RULES.maxRounds-ph.round)*150:o==='draw'?2500:0);
      return {score,rank:rankOf(score,[[11000,'S'],[9500,'A'],[8000,'B'],[3000,'C']]),completed:o==='player',outcome:o,
        detail:`${o==='player'?'Victoire':o==='ai'?'Défaite':o==='draw'?'Égalité':'Interrompu'} · ${ph.sides.p.caps} capture(s) · ${bp}/3 balise(s) · manche ${Math.min(ph.round,25)}/25`};}
    inspect(){const ph=this.ph;return {kind:'phocee-tactics',round:ph.round,active:ph.active,over:ph.over,board:ph.b.map(p=>p&&{t:p.t,s:p.s}),hand:ph.sides.p.hand.slice(),cursor:[this.ci,this.cj],finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0b1014');const ph=this.ph,X=440,Y=58,S=82;
      text(g,'CA02 PHOCÉE TACTICS',30,34,{size:20,weight:700,color:C.cyan});
      text(g,`Manche ${Math.min(ph.round,25)}/25`,640,34,{align:'center',color:C.amber,weight:700});
      text(g,this.finished?'Terminé':this.mine()?'À vous':'L’IA réfléchit…',1250,34,{align:'right',color:this.mine()?C.cyan:C.magenta,weight:700});
      const src=this.mine()?this.sources()[this.ci]:null,tl=this.mine()?this.targets(this.ci):[],tg=tl[this.cj];
      for(let c=0;c<25;c++){const x=X+(c%5)*S,y=Y+Math.floor(c/5)*S;g.fillStyle=this.hc?'#000':((c+Math.floor(c/5))%2?'#10222a':'#0d1a20');g.fillRect(x,y,S,S);
        g.strokeStyle='#2c3e44';g.lineWidth=1;g.strokeRect(x,y,S,S);
        if(PHOCEE_RULES.beacons.includes(c)){shape(g,'diamond',x+S/2,y+S/2,S*.42,C.amber,false);}
        if(tl.some(t=>t.to===c)){g.strokeStyle=C.cyan;g.lineWidth=2;g.strokeRect(x+4,y+4,S-8,S-8);}
        if(tg&&tg.to===c){g.strokeStyle=C.amber;g.lineWidth=4;g.strokeRect(x+2,y+2,S-4,S-4);}
        if(src?.kind==='piece'&&src.at===c){g.strokeStyle=C.paper;g.lineWidth=4;g.strokeRect(x+2,y+2,S-4,S-4);}
        const p=ph.b[c];if(p){const k=PHOCEE_PIECES[p.t],col=p.s==='p'?C.cyan:C.magenta;shape(g,k.shape,x+S/2,y+S/2-4,22,col);
          text(g,k.short,x+S/2,y+S/2+2,{align:'center',size:14,weight:700,color:C.ink});if(p.s==='a')text(g,'IA',x+S-6,y+14,{align:'right',size:10,color:C.magenta});}
}
      for(let i=0;i<5;i++){text(g,'ABCDE'[i],X+i*S+S/2,Y+5*S+18,{align:'center',size:12,color:C.dim});text(g,String(5-i),X-12,Y+i*S+S/2+4,{align:'center',size:12,color:C.dim});}
      const bp=PHOCEE_RULES.beacons.map(c=>ph.b[c]?.s||'-');
      text(g,'Balises ◇',40,90,{weight:700,color:C.amber});bp.forEach((s,i)=>text(g,`${'ACE'[i]}3 : ${s==='p'?'vous':s==='a'?'IA':'libre'}`,40,116+i*22,{size:14,color:s==='p'?C.cyan:s==='a'?C.magenta:C.dim}));
      text(g,'Tenez les 3 balises au début de',40,200,{size:12,color:C.dim});text(g,'votre tour, ou capturez le',40,216,{size:12,color:C.dim});text(g,'capitaine ★ adverse.',40,232,{size:12,color:C.dim});
      text(g,`Captures : vous ${ph.sides.p.caps} · IA ${ph.sides.a.caps}`,40,270,{size:13});text(g,`Pioche : ${ph.sides.p.deck.length} · IA main ${ph.sides.a.hand.length}`,40,292,{size:13});
      if(src){const k=PHOCEE_PIECES[src.t];text(g,'Motif : '+k.name,900,90,{weight:700,color:C.amber});const m=new Array(25).fill(null);m[12]={t:src.t,s:'p'};
        const mv=pieceMoves(m,12);for(let c=0;c<25;c++){const x=900+(c%5)*30,y=104+Math.floor(c/5)*30;g.strokeStyle='#2c3e44';g.lineWidth=1;g.strokeRect(x,y,28,28);
          if(c===12)shape(g,k.shape,x+14,y+14,9,C.cyan);else if(mv.includes(c)){g.fillStyle=C.amber;g.fillRect(x+8,y+8,12,12);}}}
      this.drawCommon(g,W,H);
      if(this.mine())for(let c=0;c<25;c++){const j=tl.findIndex(t=>t.to===c);if(j>=0)this.hits.push({x:X+(c%5)*S,y:Y+Math.floor(c/5)*S,w:S,h:S,j});
        else{const k=this.sources().findIndex(s=>s.kind==='piece'&&s.at===c);if(k>=0)this.hits.push({x:X+(c%5)*S,y:Y+Math.floor(c/5)*S,w:S,h:S,i:k});}}
    }
  }
  const phoceeBot=makeBot(game=>{const ph=game.ph,a=phoceeBest(ph.b,phHands(ph),'p',2,0);if(!a)return {end:true};
    const src=game.sources();const i=a.k==='deploy'?a.hi:src.findIndex(s=>s.kind==='piece'&&s.at===a.from);
    const j=game.targets(i).findIndex(t=>t.to===a.to);return i<0||j<0?{end:true}:{i,j};});

  // =====================================================================
  // CA05 — Circuit Racers : 30 cases, 2 tours, virages limités, pneus et carburant.
  const RACE_RULES=Object.freeze({cells:30,laps:2,maxTurns:30,hand:4,fuel:12,fuelMax:14,maxSpeed:8,spinAt:3});
  const RACE_CORNERS=Object.freeze({5:3,6:3,12:2,13:2,19:4,20:4,25:3,26:3});
  const RACE_CARDS=Object.freeze({
    plus1:{name:'Rapport +1',d:1,shape:'triangle',text:'Vitesse +1.'},
    plus2:{name:'Rapport +2',d:2,shape:'triangle',text:'Vitesse +2.'},
    frein:{name:'Frein −2',d:-2,shape:'square',text:'Vitesse −2.'},
    virage:{name:'Virage serré',grip:2,shape:'diamond',text:'Ce tour : +2 de tolérance en virage.'},
    turbo:{name:'Turbo',boost:3,shape:'star',text:'+3 cases ce tour (2 carburant).'},
    carbu:{name:'Ravitaillement',fuel:5,d:-2,shape:'circle',text:'+5 carburant, vitesse −2.'},
    pneus:{name:'Pneus neufs',tires:true,shape:'hex',text:'Usure à 0, vitesse ≤ 2.'}
  });
  const RACE_DECK=Object.freeze(['plus1','plus1','plus1','plus1','plus2','plus2','plus2','frein','frein','frein','frein','virage','virage','virage','virage','turbo','turbo','carbu','carbu','pneus','pneus']);
  const raceVmax=(wear,top=RACE_RULES.maxSpeed)=>top-Math.floor(wear/2);
  // Un pas de course, pur : renvoie la nouvelle position/vitesse/carburant/usure et l'éventuel tête-à-queue.
  function raceStep(rc,cid){
    const c=cid?RACE_CARDS[cid]:{};let speed=rc.speed,fuel=rc.fuel,wear=rc.wear,grip=0,boost=0;
    if(c.tires){wear=0;speed=Math.min(speed,2);}
    if(c.d)speed+=c.d;if(c.fuel)fuel=Math.min(RACE_RULES.fuelMax,fuel+c.fuel);if(c.grip)grip=c.grip;
    if(c.boost&&fuel>=2){fuel-=2;boost=c.boost;}
    speed=clamp(speed,0,raceVmax(wear,rc.top));let mv=speed+boost;if(fuel<=0)mv=Math.min(mv,1);
    let ex=0,stop=null;
    for(let k=1;k<=mv;k++){const lim=RACE_CORNERS[(rc.pos+k)%RACE_RULES.cells];if(lim==null)continue;const e=mv-lim-grip;if(e>ex)ex=e;if(e>=RACE_RULES.spinAt&&stop==null)stop=k;}
    wear=Math.min(6,wear+Math.max(0,ex));const spun=stop!=null;if(spun){mv=stop;speed=1;}
    if(mv>=3)fuel=Math.max(0,fuel-(mv>=6?2:1));
    return {pos:rc.pos+mv,speed,fuel,wear,spun,ex,mv};
  }
  // Valeur d'un choix avec anticipation (profondeur = nombre de tours simulés).
  function raceValue(rc,hand,hi,depth){
    const cid=hi<0?null:hand[hi],s=raceStep(rc,cid);
    const fin=RACE_RULES.cells*RACE_RULES.laps;if(s.pos>=fin)return 30+s.pos-fin;
    let v=s.mv+s.speed*.3-(s.spun?7:0)-s.ex*1.2-(s.fuel<=0?4:s.fuel<=1?1:0)-s.wear*.3;
    if(depth>1){const nh=hi<0?hand.slice(1):hand.filter((_,k)=>k!==hi),nr={...rc,...s};let b=-Infinity;
      for(let k=-1;k<nh.length;k++){const w=raceValue(nr,nh,k,depth-1);if(w>b)b=w;}v+=b*.9;}
    return v;
  }
  function raceChoose(rc,depth,noise=0,r=null){let best=null;for(let k=-1;k<rc.hand.length;k++){const v=raceValue(rc,rc.hand,k,depth)+(noise&&r?r()*noise:0);if(!best||v>best.v)best={hi:k,v};}return best.hi;}
  function newRace(seed,d=1){
    const r=rng('race|'+seed),mk=(name,shp,col,isAi)=>({name,shape:shp,color:col,ai:isAi,pos:0,speed:0,top:isAi?[5,6,7,8][d]??6:RACE_RULES.maxSpeed,fuel:RACE_RULES.fuel+(isAi&&d>=3?2:0),wear:0,spins:0,deck:shuffle(RACE_DECK.slice(),r),discard:[],hand:[]});
    const race={r,racers:[mk('Vous','triangle',C.cyan,false),mk('Corsaire Hikari','square',C.magenta,true),mk('Mistral 13','circle',C.amber,true)],turn:1,over:null,log:[]};
    race.racers.forEach(x=>drawTo(x,RACE_RULES.hand,r));return race;
  }
  function raceApply(race,i,hi){const rc=race.racers[i],cid=hi>=0?rc.hand[hi]:null,s=raceStep(rc,cid);
    if(hi>=0){rc.hand.splice(hi,1);rc.discard.push(cid);}else if(rc.hand.length)rc.discard.push(rc.hand.shift());Object.assign(rc,{pos:s.pos,speed:s.speed,fuel:s.fuel,wear:s.wear});if(s.spun)rc.spins++;
    pushLog(race.log,`${rc.name} : ${cid?RACE_CARDS[cid].name:'roule'} · ${s.mv} case(s)${s.spun?' · TÊTE-À-QUEUE':s.ex>0?' · usure +'+s.ex:''}`);drawTo(rc,RACE_RULES.hand,race.r);}
  function raceOrder(race){return race.racers.map((x,i)=>i).sort((a,b)=>race.racers[b].pos-race.racers[a].pos||race.racers[b].speed-race.racers[a].speed||a-b);}
  function raceTurn(race,playerHi,aiDepth,noise){
    if(race.over)return;raceApply(race,0,playerHi);
    for(let i=1;i<race.racers.length;i++){const rc=race.racers[i];raceApply(race,i,raceChoose(rc,aiDepth,noise,race.r));}
    race.turn++;const fin=RACE_RULES.cells*RACE_RULES.laps;
    if(race.racers.some(x=>x.pos>=fin)||race.turn>RACE_RULES.maxTurns)race.over=raceOrder(race)[0]===0?'player':'ai';
  }
  class RaceGame extends Table{
    constructor(env){super(env,'circuit-racers',{turnLimit:10});this.race=newRace(env.seed,this.d);this.log=this.race.log;
      this.aiDepth=[1,1,2,3][this.d];this.noise=[3,1.5,.5,0][this.d];this.endLabel='D · ROULER SANS CARTE';
      this.help='← → carte · Espace jouer la carte · D rouler (défausse la 1re carte)';this.say('2 tours de 30 cases : les virages limitent la vitesse.');}
    mine(){return !this.race.over;}
    sources(){const rc=this.race.racers[0];return rc.hand.map(id=>{const c=RACE_CARDS[id];return {title:c.name,shape:c.shape,color:c.d<0?C.magenta:c.boost?C.amber:C.cyan,text:c.text,tag:'carte',stats:c.d?`vit ${c.d>0?'+':''}${c.d}`:''};});}
    targets(i){const rc=this.race.racers[0];if(i>=rc.hand.length)return [];const s=raceStep(rc,rc.hand[i]);return [{label:`${s.mv} case(s)${s.spun?' · TÊTE-À-QUEUE !':s.ex>0?' · usure +'+s.ex:''}`}];}
    play(i){raceTurn(this.race,i,this.aiDepth,this.noise);}
    pass(){raceTurn(this.race,-1,this.aiDepth,this.noise);}
    aiStep(){}
    check(){if(this.race.over)this.finish(this.race.over);}
    timeout(){this.race.over=this.race.over||(raceOrder(this.race)[0]===0?'player':'ai');}
    result(){const race=this.race,o=race.over||'abandon',p=race.racers[0],place=raceOrder(race).indexOf(0)+1;
      const score=Math.max(0,p.pos*100+(4-place)*1500+(o==='player'?Math.max(0,RACE_RULES.maxTurns-race.turn)*200:0)-p.spins*300);
      return {score,rank:rankOf(score,[[13000,'S'],[11000,'A'],[9000,'B'],[6000,'C']]),completed:o==='player',outcome:o,
        detail:`${place}${place===1?'re':'e'} place · ${Math.min(2,Math.floor(p.pos/30))}/2 tour(s) · ${p.spins} tête(s)-à-queue · tour de jeu ${Math.min(race.turn,30)}/30`};}
    inspect(){const race=this.race;return {kind:'circuit-racers',turn:race.turn,over:race.over,racers:race.racers.map(x=>({name:x.name,pos:x.pos,speed:x.speed,fuel:x.fuel,wear:x.wear,spins:x.spins})),hand:race.racers[0].hand.slice(),cursor:this.ci,finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0a0f14');const race=this.race,N=RACE_RULES.cells,cx=640,cy=270,rx=400,ry=175,P=race.racers[0];
      text(g,'CA05 CIRCUIT RACERS',30,34,{size:20,weight:700,color:C.cyan});text(g,`Tour de jeu ${Math.min(race.turn,30)}/30`,1250,34,{align:'right',color:C.amber,weight:700});
      const at=k=>{const a=-Math.PI/2+(k%N)/N*Math.PI*2;return [cx+rx*Math.cos(a),cy+ry*Math.sin(a)];};
      for(let k=0;k<N;k++){const [x,y]=at(k),lim=RACE_CORNERS[k];g.fillStyle=this.hc?'#000':lim!=null?'#3a2a14':'#14262c';g.fillRect(x-16,y-16,32,32);
        g.strokeStyle=lim!=null?C.amber:'#33474d';g.lineWidth=lim!=null?2:1;g.strokeRect(x-16,y-16,32,32);
        if(lim!=null)text(g,String(lim),x,y+5,{align:'center',size:13,weight:700,color:C.amber});if(k===0)text(g,'DÉPART',x,y-24,{align:'center',size:11,color:C.paper});}
      const tgt=this.mine()?raceStep(P,P.hand[this.ci]):null;
      if(tgt){const [x,y]=at(tgt.pos);g.strokeStyle=tgt.spun?C.red:C.cyan;g.lineWidth=3;g.setLineDash([4,4]);g.strokeRect(x-20,y-20,40,40);g.setLineDash([]);}
      race.racers.forEach((x,i)=>{const [px,py]=at(x.pos);shape(g,x.shape,px+(i-1)*9,py+(i-1)*4,10,x.color);});
      text(g,'Classement',cx,cy-60,{align:'center',weight:700,color:C.amber});
      raceOrder(race).forEach((i,k)=>{const x=race.racers[i];shape(g,x.shape,cx-150,cy-35+k*26,7,x.color);
        text(g,`${k+1}. ${x.name}  tour ${Math.min(2,Math.floor(x.pos/N)+1)} · case ${x.pos%N} · vit ${x.speed}`,cx-135,cy-30+k*26,{size:13,color:x.color});});
      text(g,`Vitesse ${P.speed}/${raceVmax(P.wear,P.top)} · moteurs IA bridés à ${race.racers[1].top}`,cx,cy+60,{align:'center',size:16,weight:700});
      const bar=(lab,v,max,y,col)=>{text(g,lab,cx-160,y+9,{size:12});g.fillStyle=C.dim;g.fillRect(cx-60,y,200,10);g.fillStyle=col;g.fillRect(cx-60,y,200*v/max,10);text(g,`${v}/${max}`,cx+150,y+9,{size:12});};
      bar('Carburant',P.fuel,14,cy+76,P.fuel<=2?C.red:C.cyan);bar('Usure',P.wear,6,cy+94,P.wear>=4?C.red:C.amber);
      text(g,'Case ambre = virage (vitesse max). Dépasser de 3 : tête-à-queue.',640,488,{align:'center',size:12,color:C.dim});
      this.drawCommon(g,W,H);
    }
  }
  const raceBot=makeBot(game=>{const rc=game.race.racers[0],hi=raceChoose(rc,3,0);return hi<0?{end:true}:{i:hi,j:0};});

  // =====================================================================
  // CA06 — Abyss Archive : solo contre le deck des abysses.
  const ABYSS_RULES=Object.freeze({maxDepth:8,target:5,maxTurns:30,cap:3,hand:3,o2:[32,28,26,24]});
  const ABYSS_TOOLS=Object.freeze({
    lampe:{name:'Lampe',shape:'circle',text:'Fouiller : +1 archive (+1 dès le niveau 4, +2 sur épave).'},
    sonde:{name:'Sonde',shape:'diamond',text:'Annule l’événement révélé.'},
    cable:{name:'Câble',shape:'square',text:'Monter ou descendre de 1 à 3 niveaux.'},
    scaphandre:{name:'Scaphandre',shape:'hex',text:'+6 oxygène et annule fuite/méduses.'},
    nage:{name:'Nage',shape:'triangle',text:'Toujours disponible : ±1 niveau.'}
  });
  const ABYSS_TOOL_DECK=Object.freeze(['lampe','lampe','lampe','lampe','lampe','lampe','cable','cable','cable','cable','sonde','sonde','sonde','scaphandre','scaphandre','scaphandre']);
  const ABYSS_EVENTS=Object.freeze({
    calme:{name:'Eaux calmes',shape:'circle',text:'Rien ne se passe.'},
    courant:{name:'Courant de fond',shape:'triangle',text:'Vous êtes entraîné 1 niveau plus bas.'},
    remous:{name:'Remous',shape:'triangle',text:'Vous remontez d’1 niveau.'},
    epave:{name:'Épave',shape:'hex',text:'Une lampe ce tour trouve +2 archives.'},
    perdu:{name:'Données perdues',shape:'diamond',text:'Perdez 1 archive portée.'},
    fuite:{name:'Fuite de joint',shape:'star',text:'−3 oxygène.'},
    meduse:{name:'Méduses-drones',shape:'star',text:'−3 oxygène si profondeur ≥ 4.'},
    bulle:{name:'Poche d’air',shape:'circle',text:'+3 oxygène.'}
  });
  function abyssEventDeck(d){const base=['calme','calme','calme','courant','courant','remous','remous','epave','epave','epave','perdu','perdu','fuite','fuite','meduse','meduse','bulle','bulle','bulle'];
    for(let k=0;k<d;k++)base.push(k%2?'meduse':'fuite');if(d===0)base.push('bulle','calme');return base;}
  const abyssCost=depth=>1+Math.floor(depth/3);
  function newAbyss(seed,d=1){const r=rng('abyss|'+seed),o2=ABYSS_RULES.o2[d]??24;
    const ab={r,d,depth:0,o2,o2max:o2,carried:0,delivered:0,found:0,turn:1,over:null,log:[],
      tools:{deck:shuffle(ABYSS_TOOL_DECK.slice(),r),discard:[],hand:[]},ev:{deck:shuffle(abyssEventDeck(d),r),discard:[],hand:[]},event:null};
    drawTo(ab.tools,ABYSS_RULES.hand,r);abyssReveal(ab);return ab;}
  function abyssReveal(ab){ab.ev.hand=[];drawTo(ab.ev,1,ab.r);ab.event=ab.ev.hand[0];ab.ev.discard.push(ab.event);}
  function abyssTargets(ab,tool){
    if(ab.over)return [];const D=ab.depth,M=ABYSS_RULES.maxDepth;
    if(tool==='lampe')return D>=2&&ab.carried<ABYSS_RULES.cap?[{k:'search',label:'Fouiller au niveau '+D}]:[];
    if(tool==='sonde')return ab.event!=='calme'?[{k:'cancel',label:'Annuler : '+ABYSS_EVENTS[ab.event].name}]:[];
    if(tool==='scaphandre')return [{k:'suit',label:'+6 oxygène'}];
    const reach=tool==='cable'?3:1,out=[];
    for(let k=reach;k>=1;k--)if(D-k>=0)out.push({k:'move',to:D-k,label:`Monter au niveau ${D-k}`});
    for(let k=1;k<=reach;k++)if(D+k<=M)out.push({k:'move',to:D+k,label:`Descendre au niveau ${D+k}`});
    return out;
  }
  // Un tour complet : outil joué (ou aucun), événement, consommation d'oxygène, surface.
  function abyssTurn(ab,hi,tg){
    if(ab.over)return;const tool=hi==null||hi<0?null:hi>=ab.tools.hand.length?'nage':ab.tools.hand[hi];
    let cancel=false,lamp=false;
    if(tool&&tool!=='nage'){ab.tools.hand.splice(hi,1);ab.tools.discard.push(tool);}
    if(tg?.k==='move'){ab.depth=tg.to;pushLog(ab.log,`${ABYSS_TOOLS[tool].name} : niveau ${ab.depth}`);}
    else if(tg?.k==='search'){lamp=true;}
    else if(tg?.k==='cancel'){cancel=true;pushLog(ab.log,'Sonde : événement neutralisé');}
    else if(tg?.k==='suit'){ab.o2=Math.min(ab.o2max,ab.o2+6);pushLog(ab.log,'Scaphandre : +6 oxygène');}
    else pushLog(ab.log,'Vous attendez.');
    const e=ab.event;if(tool==='scaphandre'&&(e==='fuite'||e==='meduse'))cancel=true;
    if(lamp){let n=1+(ab.depth>=4?1:0)+(e==='epave'?2:0);n=Math.min(n,ABYSS_RULES.cap-ab.carried);ab.carried+=n;ab.found+=n;pushLog(ab.log,`Lampe : +${n} archive(s)`);}
    if(!cancel){
      if(e==='courant'&&ab.depth>0&&ab.depth<ABYSS_RULES.maxDepth){ab.depth++;pushLog(ab.log,'Courant : entraîné plus bas');}
      else if(e==='remous'&&ab.depth>0){ab.depth--;pushLog(ab.log,'Remous : vous remontez');}
      else if(e==='perdu'&&ab.carried>0){ab.carried--;pushLog(ab.log,'Données perdues : −1 archive');}
      else if(e==='fuite'&&ab.depth>0){ab.o2-=3;pushLog(ab.log,'Fuite : −3 oxygène');}
      else if(e==='meduse'&&ab.depth>=4){ab.o2-=3;pushLog(ab.log,'Méduses : −3 oxygène');}
      else if(e==='bulle'&&ab.depth>0){ab.o2=Math.min(ab.o2max,ab.o2+3);pushLog(ab.log,'Poche d’air : +3 oxygène');}}
    if(ab.depth>0)ab.o2-=abyssCost(ab.depth);
    if(ab.depth===0){if(ab.carried){pushLog(ab.log,`Surface : ${ab.carried} archive(s) livrée(s)`);ab.delivered+=ab.carried;ab.carried=0;}ab.o2=ab.o2max;
      ab.tools.discard.push(...ab.tools.hand.splice(0));} // rééquipement complet à la surface
    if(ab.delivered>=ABYSS_RULES.target){ab.over='player';pushLog(ab.log,'Les 5 archives sont à la surface !');return;}
    if(ab.o2<=0){ab.over='ai';ab.carried=0;pushLog(ab.log,'Oxygène épuisé : remontée d’urgence, archives perdues.');return;}
    ab.turn++;if(ab.turn>ABYSS_RULES.maxTurns){ab.over='ai';pushLog(ab.log,'La marée tourne : expédition terminée.');return;}
    drawTo(ab.tools,ABYSS_RULES.hand,ab.r);abyssReveal(ab);
  }
  // Plan de plongée raisonnable (sert au bot) : remonter à temps, descendre à 5, fouiller, parer.
  function abyssPlan(ab){
    const hand=ab.tools.hand,has=t=>hand.indexOf(t),D=ab.depth,e=ab.event;
    const ascendCost=()=>{let o=0;for(let x=D;x>0;x--)o+=abyssCost(x);return o;};
    const need=ab.delivered+ab.carried>=ABYSS_RULES.target||ab.carried>=ABYSS_RULES.cap;
    const danger=e==='fuite'?3:e==='meduse'&&D>=4?3:e==='courant'?abyssCost(D+1):0;
    const low=ab.o2-danger<=ascendCost()+abyssCost(D)+2||(D<4&&ab.o2<ab.o2max*.55);
    if(D>0&&(need||low)){
      if(low&&has('scaphandre')>=0&&ab.o2<=ab.o2max-4&&!need&&D>=3)return {hi:has('scaphandre'),k:'suit'};
      const c=has('cable');if(c>=0)return {hi:c,k:'move',to:Math.max(0,D-3)};return {hi:hand.length,k:'move',to:D-1};}
    if(D===0&&need)return {hi:-1};
    if(e==='perdu'&&ab.carried>0&&has('sonde')>=0)return {hi:has('sonde'),k:'cancel'};
    if((e==='fuite'||e==='meduse'&&D>=4)&&has('scaphandre')>=0)return {hi:has('scaphandre'),k:'suit'};
    if(D>=4&&has('lampe')>=0)return {hi:has('lampe'),k:'search'};
    if(D<5){const c=has('cable');if(c>=0)return {hi:c,k:'move',to:Math.min(5,D+3)};return {hi:hand.length,k:'move',to:D+1};}
    if(has('lampe')>=0)return {hi:has('lampe'),k:'search'};
    if(has('scaphandre')>=0&&ab.o2<=ab.o2max-6)return {hi:has('scaphandre'),k:'suit'};
    if(has('cable')>=0&&D<7)return {hi:has('cable'),k:'move',to:D+1};
    if(has('sonde')>=0&&e!=='calme'&&e!=='bulle'&&e!=='epave')return {hi:has('sonde'),k:'cancel'};
    return {hi:-1};
  }
  class AbyssGame extends Table{
    constructor(env){super(env,'abyss-archive',{turnLimit:10});this.ab=newAbyss(env.seed,this.d);this.log=this.ab.log;this.endLabel='D · ATTENDRE';
      this.help='← → outil · ↑ ↓ option · Espace utiliser · D attendre';this.say('Remontez 5 archives avant d’épuiser l’oxygène.');}
    mine(){return !this.ab.over;}
    tool(i){return i>=this.ab.tools.hand.length?'nage':this.ab.tools.hand[i];}
    sources(){return this.ab.tools.hand.concat(['nage']).map(t=>{const k=ABYSS_TOOLS[t];return {title:k.name,shape:k.shape,color:t==='nage'?C.amber:C.cyan,text:k.text,tag:t==='nage'?'permanent':'outil',ok:abyssTargets(this.ab,t).length>0};});}
    targets(i){return abyssTargets(this.ab,this.tool(i));}
    why(i){const t=this.tool(i);return t==='lampe'?(this.ab.depth<2?'Trop près de la surface.':'Sac plein (3).'):'Rien à annuler.';}
    play(i,j){abyssTurn(this.ab,i,this.targets(i)[j]);}
    pass(){abyssTurn(this.ab,-1,null);}
    aiStep(){}
    check(){if(this.ab.over)this.finish(this.ab.over);}
    timeout(){this.ab.over=this.ab.over||'ai';}
    result(){const ab=this.ab,o=ab.over||'abandon',win=o==='player';
      const score=ab.delivered*1000+ab.carried*200+(win?3000+Math.max(0,ABYSS_RULES.maxTurns-ab.turn)*100+Math.max(0,ab.o2)*10:0);
      return {score,rank:rankOf(score,[[9500,'S'],[8800,'A'],[8000,'B'],[3000,'C']]),completed:win,outcome:o,
        detail:`${win?"Expédition réussie":"Expédition interrompue"} · ${ab.delivered} archive(s) en surface (objectif 5) · tour ${Math.min(ab.turn,30)}/30 · oxygène ${Math.max(0,ab.o2)}`};}
    inspect(){const ab=this.ab;return {kind:'abyss-archive',turn:ab.turn,depth:ab.depth,o2:ab.o2,carried:ab.carried,delivered:ab.delivered,event:ab.event,hand:ab.tools.hand.slice(),over:ab.over,cursor:[this.ci,this.cj],finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#05101a');const ab=this.ab,M=ABYSS_RULES.maxDepth;
      text(g,'CA06 ABYSS ARCHIVE',30,34,{size:20,weight:700,color:C.cyan});text(g,`Tour ${Math.min(ab.turn,30)}/30`,1250,34,{align:'right',color:C.amber,weight:700});
      for(let k=0;k<=M;k++){const y=70+k*45;g.fillStyle=this.hc?'#000':`rgba(30,80,110,${.15+k*.08})`;g.fillRect(40,y,260,42);g.strokeStyle='#24414d';g.lineWidth=1;g.strokeRect(40,y,260,42);
        text(g,k===0?'Surface · Frioul':`Niveau ${k} · −${abyssCost(k)} O₂`,52,y+26,{size:13,color:k>=5?C.amber:C.paper});}
      const tg=this.mine()?this.targets(this.ci)[this.cj]:null;
      if(tg?.k==='move'){g.strokeStyle=C.amber;g.lineWidth=3;g.strokeRect(42,72+tg.to*45,256,38);}
      shape(g,'triangle',270,92+ab.depth*45,14,C.cyan);
      text(g,'Oxygène',360,90,{weight:700});g.fillStyle=C.dim;g.fillRect(360,100,320,16);g.fillStyle=ab.o2<=6?C.red:C.cyan;g.fillRect(360,100,320*Math.max(0,ab.o2)/ab.o2max,16);
      text(g,`${Math.max(0,ab.o2)}/${ab.o2max}`,690,114,{size:14});
      text(g,`Archives portées ${ab.carried}/3`,360,150,{size:16,color:C.amber});text(g,`En surface ${ab.delivered}/5`,360,176,{size:16,weight:700,color:C.green});
      for(let k=0;k<5;k++)shape(g,'square',370+k*30,200,10,k<ab.delivered?C.green:k<ab.delivered+ab.carried?C.amber:C.dim,k<ab.delivered+ab.carried);
      const e=ABYSS_EVENTS[ab.event];text(g,'Menace révélée (se résout après votre outil)',360,250,{size:12,color:C.dim});
      card(g,360,262,220,200,{title:e.name,shape:e.shape,color:C.magenta,text:e.text,tag:'abysses'},{hc:this.hc});
      text(g,`Pioche abysses ${ab.ev.deck.length} · outils ${ab.tools.deck.length}`,620,300,{size:12,color:C.dim});
      text(g,'Consommation : 1 + profondeur/3 par tour.',620,330,{size:12,color:C.dim});text(g,'Surface : oxygène plein, archives livrées, outils renouvelés.',620,350,{size:12,color:C.dim});
      this.drawCommon(g,W,H);
    }
  }
  const abyssBot=makeBot(game=>{const p=abyssPlan(game.ab);if(p.hi<0)return {end:true};
    const j=game.targets(p.hi).findIndex(t=>t.k===p.k&&(p.k!=='move'||t.to===p.to));return j<0?{end:true}:{i:p.hi,j};});

  // =====================================================================
  // CA07 — Avatar League : 3 contre 3, initiative, rangs avant/arrière, garde et brouillage.
  const AVATAR_RULES=Object.freeze({maxRounds:15,team:3});
  const AVATARS=Object.freeze({
    docker:{name:'Docker Titan',hp:18,spd:3,row:'front',shape:'square',cards:[{name:'Coup de grue',type:'melee',dmg:4},{name:'Rempart',type:'ally',guard:1},{name:'Ancrage',type:'self',heal:3,guard:1,cd:2}]},
    lame:{name:'Lame du Panier',hp:12,spd:7,row:'front',shape:'triangle',cards:[{name:'Double estoc',type:'melee',dmg:2,hits:2},{name:'Fente',type:'reach',dmg:3},{name:'Esquive',type:'self',guard:1}]},
    tireur:{name:'Tireuse des Goudes',hp:10,spd:5,row:'back',shape:'diamond',cards:[{name:'Tir',type:'ranged',dmg:3},{name:'Salve',type:'all',dmg:1},{name:'Tir précis',type:'ranged',dmg:6,cd:2}]},
    netrun:{name:'Netrunneuse',hp:9,spd:6,row:'back',shape:'hex',cards:[{name:'Brouillage',type:'ranged',dmg:1,jam:true,cd:1},{name:'Surcharge',type:'ranged',dmg:5,cd:2},{name:'Pare-feu',type:'ally',guard:1}]},
    medic:{name:'Médic de la Bonne Mère',hp:11,spd:4,row:'back',shape:'circle',cards:[{name:'Soin',type:'ally',heal:5},{name:'Purge',type:'ally',heal:2,cleanse:true,guard:1},{name:'Scalpel',type:'melee',dmg:2}]},
    gabian:{name:'Drone Gabian',hp:8,spd:9,row:'back',shape:'star',cards:[{name:'Picorer',type:'reach',dmg:2},{name:'Piqué',type:'reach',dmg:4,cd:1},{name:'Leurre',type:'self',guard:1}]}
  });
  const AVATAR_TEAMS=Object.freeze({equilibre:['docker','tireur','medic'],assaut:['lame','tireur','gabian'],controle:['docker','netrun','medic'],vitesse:['lame','netrun','gabian']});
  const REPOS={name:'Changer de rang',type:'row'};
  const aOther=s=>s==='p'?'a':'p';
  function cardText(c){return c.type==='row'?'Passe à l’avant ou à l’arrière.':[c.dmg?`${c.dmg}${c.hits?'×'+c.hits:''} dégât(s)`:'',c.heal?`+${c.heal} PV`:'',c.guard?'garde':'',c.jam?'brouille':'',c.cleanse?'purge':'',
    {melee:'contact (avant)',reach:'toute cible',ranged:'distance',all:'tous',ally:'allié',self:'soi'}[c.type]].filter(Boolean).join(' · ')+(c.cd?` · recharge ${c.cd}`:'');}
  function newLeague(seed,d=1,team='equilibre'){
    const r=rng('league|'+seed),mk=(key,side,k)=>{const A=AVATARS[key],hp=side==='a'?Math.round(A.hp*[.75,1,1.1,1.25][d]):A.hp;return {key,side,slot:k,name:A.name,hp,max:hp,spd:A.spd,row:A.row,guard:0,jam:false,cd:[0,0,0,0],alive:true};};
    const pt=AVATAR_TEAMS[team]||AVATAR_TEAMS.equilibre,keys=Object.keys(AVATAR_TEAMS),at=AVATAR_TEAMS[keys[(hash(seed)+d)%keys.length]];
    const lg={r,teams:{p:pt.map((k,i)=>mk(k,'p',i)),a:at.map((k,i)=>mk(k,'a',i))},round:0,queue:[],actor:null,over:null,log:[],dealt:{p:0,a:0}};
    leagueAdvance(lg);return lg;
  }
  const alive=(lg,s)=>lg.teams[s].filter(x=>x.alive);
  function leagueCards(av){return AVATARS[av.key].cards.concat([REPOS]);}
  function leagueTargets(lg,av,ci){
    const c=leagueCards(av)[ci];if(!c||lg.over||av.cd[ci]>0)return [];const foes=alive(lg,aOther(av.side)),allies=alive(lg,av.side);
    if(c.type==='melee'){const f=foes.filter(x=>x.row==='front');return f.length?f:foes;}
    if(c.type==='reach'||c.type==='ranged')return foes;
    if(c.type==='all')return foes.length?[foes[0]]:[];
    if(c.type==='ally')return allies;
    return [av];
  }
  function leagueHurt(lg,src,t,n){if(t.guard){n=Math.floor(n/2);t.guard=0;}t.hp-=n;lg.dealt[src.side]+=n;if(t.hp<=0&&t.alive){t.hp=0;t.alive=false;pushLog(lg.log,`${t.name} est hors jeu`);}}
  function leagueAct(lg,ci,t){
    const av=lg.actor,c=leagueCards(av)[ci];if(!av||!leagueTargets(lg,av,ci).includes(t))return false;
    const who=(av.side==='p'?'':'IA ')+av.name;
    if(c.type==='row'){av.row=av.row==='front'?'back':'front';pushLog(lg.log,`${who} passe à l’${av.row==='front'?'avant':'arrière'}`);}
    else{
      if(c.type==='all')alive(lg,aOther(av.side)).forEach(x=>leagueHurt(lg,av,x,c.dmg));
      else if(c.dmg)for(let k=0;k<(c.hits||1);k++)if(t.alive)leagueHurt(lg,av,t,c.dmg);
      if(c.jam&&t.alive)t.jam=true;
      if(c.heal)t.hp=Math.min(t.max,t.hp+c.heal);if(c.cleanse)t.jam=false;if(c.guard)t.guard=1;
      pushLog(lg.log,`${who} : ${c.name}${c.type==='all'?'':' → '+t.name}`);}
    if(c.cd)av.cd[ci]=c.cd+1;
    leagueAdvance(lg);return true;
  }
  function leaguePass(lg){const av=lg.actor;if(!av)return;av.guard=1;pushLog(lg.log,`${av.side==='p'?'':'IA '}${av.name} se met en garde`);leagueAdvance(lg);}
  function leagueJudge(lg){const f=s=>lg.teams[s].reduce((t,x)=>t+Math.max(0,x.hp)/x.max,0),p=f('p'),a=f('a');return p>a+1e-9?'player':a>p+1e-9?'ai':'draw';}
  function leagueAdvance(lg){
    lg.actor=null;
    for(let guard=0;guard<40;guard++){
      if(!alive(lg,'a').length){lg.over='player';return;}if(!alive(lg,'p').length){lg.over='ai';return;}
      if(!lg.queue.length){lg.round++;if(lg.round>AVATAR_RULES.maxRounds){lg.over=leagueJudge(lg);return;}
        lg.queue=lg.teams.p.concat(lg.teams.a).filter(x=>x.alive).sort((x,y)=>y.spd-x.spd||(x.side===y.side?x.slot-y.slot:(x.side==='p')===(lg.round%2===1)?-1:1));}
      const av=lg.queue.shift();if(!av.alive)continue;
      av.cd=av.cd.map(v=>Math.max(0,v-1));av.guard=0;
      if(av.jam){av.jam=false;pushLog(lg.log,`${av.name} est brouillé : tour perdu`);continue;}
      lg.actor=av;return;
    }
  }
  // Choix d'une action (IA et bot) : dégâts utiles, achèvement, soin, brouillage du plus dangereux.
  function leagueChoose(lg,noise=0,r=null){
    const av=lg.actor;let best=null;const cards=leagueCards(av);
    const threat=x=>Math.max(...AVATARS[x.key].cards.map(c=>(c.dmg||0)*(c.hits||1)))+x.spd*.2;
    cards.forEach((c,ci)=>{for(const t of leagueTargets(lg,av,ci)){let v=0;
      if(c.type==='row')v=(av.row==='back'&&['docker','lame'].includes(av.key))?3:(av.row==='front'&&!['docker','lame'].includes(av.key)&&av.hp<av.max*.6)?2:-1;
      else if(c.type==='all')v=alive(lg,aOther(av.side)).reduce((s,x)=>s+Math.min(x.hp,c.dmg)+(x.hp<=c.dmg?6:0),0);
      else if(c.dmg){const n=c.dmg*(c.hits||1)/(t.guard?2:1);v=Math.min(t.hp,n)+(t.hp<=n?8+threat(t):0)+threat(t)*.3+(c.jam&&!t.jam?threat(t)*.9:0);}
      else if(c.heal){const miss=t.max-t.hp;v=Math.min(miss,c.heal)*(t.hp<t.max*.5?1.6:.7)+(c.cleanse&&t.jam?4:0)+(c.guard?1:0);}
      else if(c.guard)v=t.guard?0:(t.hp<t.max*.5?2.5:1)+(t===av?0:.5);
      if(noise&&r)v+=r()*noise;
      if(!best||v>best.v)best={ci,t,v};}});
    return best;
  }
  class LeagueGame extends Table{
    constructor(env){super(env,'avatar-league',{turnLimit:6,aiDelay:.4});this.team=AVATAR_TEAMS[env.options?.team]?env.options.team:'equilibre';
      this.lg=newLeague(env.seed,this.d,this.team);this.emptyHand='Un avatar adverse agit : vos capacités s’affichent à votre tour.';this.log=this.lg.log;this.noise=[7,3,1,0][this.d];this.endLabel='D · GARDE (PASSER)';
      this.help='← → capacité · ↑ ↓ cible · Espace agir · D se mettre en garde';this.say('Mettez l’équipe adverse hors jeu (15 manches max).');}
    mine(){return !this.lg.over&&this.lg.actor?.side==='p';}
    sources(){const av=this.lg.actor;if(!av||av.side!=='p')return [];return leagueCards(av).map((c,ci)=>({title:c.name,shape:c.type==='row'?'square':AVATARS[av.key].shape,
      color:c.dmg?C.magenta:c.heal||c.guard?C.green:C.amber,text:cardText(c),tag:av.cd[ci]>0?`recharge ${av.cd[ci]}`:av.name.split(' ')[0],stats:c.dmg?`⚔ ${c.dmg}${c.hits?'×'+c.hits:''}`:c.heal?`+${c.heal}`:'',ok:leagueTargets(this.lg,av,ci).length>0}));}
    targets(i){const av=this.lg.actor;if(!this.mine())return [];const c=leagueCards(av)[i];return leagueTargets(this.lg,av,i).map(t=>({t,label:c.type==='all'?'Toute l’équipe adverse':`${t.side==='a'?'IA ':''}${t.name} (${t.hp}/${t.max})`}));}
    why(i){const av=this.lg.actor;return av&&av.cd[i]>0?'Capacité en recharge.':'Aucune cible.';}
    play(i,j){return leagueAct(this.lg,i,this.targets(i)[j].t);}
    pass(){leaguePass(this.lg);}
    aiStep(){if(!this.lg.actor){leagueAdvance(this.lg);return;}const c=leagueChoose(this.lg,this.noise,this.r);if(c&&c.v>0)leagueAct(this.lg,c.ci,c.t);else leaguePass(this.lg);}
    check(){if(this.lg.over)this.finish(this.lg.over);}
    timeout(){this.lg.over=this.lg.over||leagueJudge(this.lg);}
    result(){const lg=this.lg,o=lg.over||'abandon',ko=lg.teams.a.filter(x=>!x.alive).length,up=lg.teams.p.filter(x=>x.alive).length;
      const score=lg.dealt.p*100+ko*800+(o==='player'?5000+up*800+Math.max(0,AVATAR_RULES.maxRounds-lg.round)*100:o==='draw'?1500:0);
      return {score,rank:rankOf(score,[[13000,'S'],[11000,'A'],[9000,'B'],[4000,'C']]),completed:o==='player',outcome:o,
        detail:`${o==='player'?'Victoire':o==='ai'?'Défaite':o==='draw'?'Égalité':'Interrompu'} · ${ko}/3 avatar(s) adverse(s) hors jeu · ${up}/3 debout · manche ${Math.min(lg.round,15)}/15`};}
    inspect(){const lg=this.lg,f=x=>({key:x.key,hp:x.hp,row:x.row,guard:x.guard,jam:x.jam,alive:x.alive});
      return {kind:'avatar-league',round:lg.round,actor:lg.actor&&{key:lg.actor.key,side:lg.actor.side},over:lg.over,team:this.team,teams:{p:lg.teams.p.map(f),a:lg.teams.a.map(f)},cursor:[this.ci,this.cj],finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0b0f16');const lg=this.lg;
      text(g,'CA07 AVATAR LEAGUE',30,34,{size:20,weight:700,color:C.cyan});text(g,`Manche ${Math.min(Math.max(1,lg.round),15)}/15`,1250,34,{align:'right',color:C.amber,weight:700});
      const tl=this.mine()?this.targets(this.ci):[],tg=tl[this.cj]?.t,allT=tl[this.cj]&&leagueCards(lg.actor)[this.ci].type==='all';
      const panel=(x,y,av)=>{const col=av.side==='p'?C.cyan:C.magenta,act=lg.actor===av,isT=tg===av||(allT&&av.side==='a'&&av.alive);
        g.fillStyle=this.hc?'#000':av.alive?C.panel:'#0a1114';g.fillRect(x,y,240,118);g.strokeStyle=isT?C.amber:act?C.paper:av.alive?col:C.dim;g.lineWidth=isT||act?4:2;g.strokeRect(x,y,240,118);
        shape(g,AVATARS[av.key].shape,x+28,y+34,16,av.alive?col:C.dim);text(g,av.name,x+54,y+30,{size:13,weight:700,color:av.alive?C.paper:C.dim});
        text(g,`${av.row==='front'?'AVANT':'ARRIÈRE'} · init ${av.spd}`,x+54,y+48,{size:11,color:C.dim});
        g.fillStyle=C.dim;g.fillRect(x+14,y+64,212,12);g.fillStyle=av.hp<av.max*.35?C.red:col;g.fillRect(x+14,y+64,212*Math.max(0,av.hp)/av.max,12);
        text(g,av.alive?`${av.hp}/${av.max} PV`:'HORS JEU',x+14,y+96,{size:13,weight:700,color:av.alive?C.paper:C.red});
        if(av.guard){shape(g,'hex',x+170,y+92,9,C.green);text(g,'garde',x+184,y+96,{size:11,color:C.green});}
        if(av.jam){shape(g,'star',x+170,y+110,7,C.amber);text(g,'brouillé',x+184,y+113,{size:11,color:C.amber});}
        if(act)text(g,'▶ agit',x+236,y+20,{align:'right',size:11,color:C.amber});};
      const place=(team,isP)=>{let f=0,b=0;team.forEach(av=>{const front=av.row==='front',x=isP?(front?340:60):(front?700:980),y=70+(front?f++:b++)*128;panel(x,y,av);});};
      place(lg.teams.p,true);place(lg.teams.a,false);
      text(g,'VOUS',320,62,{align:'center',weight:700,color:C.cyan});text(g,'IA',960,62,{align:'center',weight:700,color:C.magenta});
      text(g,'Contact : seulement le rang avant adverse (s’il en reste). Garde : divise le prochain coup par 2.',640,476,{align:'center',size:12,color:C.dim});
      text(g,'Ordre : '+lg.queue.filter(x=>x.alive).slice(0,6).map(x=>(x.side==='p'?'':'IA·')+x.name.split(' ')[0]).join(' › '),640,494,{align:'center',size:11,color:'#9fb0b3'});
      this.drawCommon(g,W,H);
    }
  }
  const leagueBot=makeBot(game=>{const c=leagueChoose(game.lg,0);if(!c||c.v<=0)return {end:true};const j=game.targets(c.ci).findIndex(t=>t.t===c.t);return j<0?{end:true}:{i:c.ci,j};});

  // =====================================================================
  // CA08 — Atelier Chronicle : matériaux + patrons → pièces pour les commandes ; rival IA ; 12 tours.
  const ATELIER_RULES=Object.freeze({turns:12,target:6,open:4,handMax:9,draw:2,start:6});
  const MATERIALS=Object.freeze({metal:{name:'Métal',shape:'square',color:'#9fb0b3'},circuit:{name:'Circuit',shape:'hex',color:C.cyan},tissu:{name:'Tissu',shape:'circle',color:C.magenta},
    verre:{name:'Verre',shape:'triangle',color:'#8fd3ff'},ferraille:{name:'Ferraille',shape:'star',color:C.amber}});
  const PATTERNS=Object.freeze({lanterne:{name:'Lanterne néon',need:['verre','circuit'],pts:3,shape:'triangle'},gilet:{name:'Gilet blindé',need:['tissu','metal'],pts:3,shape:'square'},
    voile:{name:'Voile solaire',need:['tissu','verre'],pts:3,shape:'circle'},drone:{name:'Drone livreur',need:['metal','circuit','circuit'],pts:5,shape:'diamond'},
    casque:{name:'Casque neural',need:['circuit','metal','verre'],pts:5,shape:'hex'}});
  const CLIENTS=['Pêcheur du Vieux-Port','Clinique Hikari','Bar du Cours Julien','Garde des Calanques','Chapelle de la Bonne Mère','Coursier du Panier','Phare du Frioul','Atelier des Goudes','École de l’Estaque'];
  const ATELIER_DECK=Object.freeze([...Array(6).fill('metal'),...Array(6).fill('circuit'),...Array(5).fill('tissu'),...Array(5).fill('verre'),'ferraille','ferraille',
    ...Object.keys(PATTERNS).flatMap(k=>['p:'+k,'p:'+k])]);
  function newAtelier(seed,d=1){
    const r=rng('atelier|'+seed),pk=Object.keys(PATTERNS),orders=[];
    for(let i=0;i<20;i++){const piece=pk[Math.floor(r()*pk.length)];orders.push({id:i,piece,client:CLIENTS[Math.floor(r()*CLIENTS.length)],pts:PATTERNS[piece].pts+Math.floor(r()*3)});}
    const side=()=>({deck:shuffle(ATELIER_DECK.slice(),r),discard:[],hand:[],done:0,pts:0});
    const at={r,d,turn:1,active:'p',acts:0,sides:{p:side(),a:side()},open:orders.splice(0,ATELIER_RULES.open),orders,over:null,log:[]};
    drawTo(at.sides.p,ATELIER_RULES.start,r);drawTo(at.sides.a,ATELIER_RULES.start,r);at.acts=atelierActs(at,'p');return at;
  }
  const atelierActs=(at,side)=>side==='p'?(at.d===0?3:2):[1,2,2,3][at.d];
  // Matériaux utilisés pour un patron : exacts d'abord, ferraille en joker ; null si impossible.
  function atelierUse(hand,piece,skip){
    const used=[],taken=new Set([skip]);
    for(const m of PATTERNS[piece].need){let k=hand.findIndex((c,i)=>!taken.has(i)&&c===m);if(k<0)k=hand.findIndex((c,i)=>!taken.has(i)&&c==='ferraille');if(k<0)return null;taken.add(k);used.push(k);}
    return used;
  }
  function atelierTargets(at,side,hi){
    const s=at.sides[side],c=s.hand[hi];if(!c||at.over||at.active!==side||at.acts<=0)return [];const out=[];
    if(c.startsWith('p:')){const piece=c.slice(2);if(atelierUse(s.hand,piece,hi))at.open.forEach((o,k)=>{if(o.piece===piece)out.push({k:'craft',order:k,label:`Livrer : ${o.client} (+${o.pts})`});});}
    out.push({k:'recycle',label:'Recycler (défausser, piocher 1)'});return out;
  }
  function atelierDo(at,side,hi,tg){
    const s=at.sides[side],who=side==='p'?'Vous':'Rival',c=s.hand[hi];
    if(!atelierTargets(at,side,hi).some(t=>t.k===tg.k&&t.order===tg.order))return false;
    if(tg.k==='craft'){const piece=c.slice(2),used=atelierUse(s.hand,piece,hi).concat([hi]).sort((a,b)=>b-a);used.forEach(k=>s.discard.push(s.hand.splice(k,1)[0]));
      const o=at.open.splice(tg.order,1)[0];s.done++;s.pts+=o.pts;if(at.orders.length)at.open.push(at.orders.shift());
      pushLog(at.log,`${who} : ${PATTERNS[piece].name} pour ${o.client} (+${o.pts})`);}
    else{s.discard.push(s.hand.splice(hi,1)[0]);drawTo(s,s.hand.length+1,at.r);pushLog(at.log,`${who} : recycle ${c.startsWith('p:')?'un patron':MATERIALS[c].name}`);}
    at.acts--;if(s.done>=ATELIER_RULES.target&&side==='p')at.over='player';
    return true;
  }
  function atelierEnd(at){
    if(at.over)return;const s=at.sides[at.active];drawTo(s,Math.min(ATELIER_RULES.handMax,s.hand.length+ATELIER_RULES.draw),at.r);
    if(at.active==='p'){at.active='a';at.acts=atelierActs(at,'a');return;}
    at.turn++;if(at.turn>ATELIER_RULES.turns){at.over=at.sides.p.done>=ATELIER_RULES.target?'player':'ai';pushLog(at.log,'Fin de la saison.');return;}
    at.active='p';at.acts=atelierActs(at,'p');
  }
  // Choix commun (rival et bot) : livrer la meilleure commande, sinon recycler le matériau le moins utile.
  function atelierChoose(at,side,smart=true){
    const s=at.sides[side];let best=null;
    s.hand.forEach((c,hi)=>atelierTargets(at,side,hi).forEach(t=>{if(t.k==='craft'){const v=at.open[t.order].pts+10;if(!best||v>best.v)best={hi,t,v};}}));
    if(best)return best;
    const want={};s.hand.forEach(c=>{if(c.startsWith('p:')&&at.open.some(o=>o.piece===c.slice(2)))PATTERNS[c.slice(2)].need.forEach(m=>want[m]=(want[m]||0)+1);});
    const pats=s.hand.filter(c=>c.startsWith('p:')).length;
    s.hand.forEach((c,hi)=>{let v;
      if(c.startsWith('p:'))v=at.open.some(o=>o.piece===c.slice(2))?-5:(pats>1?3:1);
      else if(c==='ferraille')v=-6;
      else{const have=s.hand.filter(x=>x===c).length;v=smart?(have-(want[c]||0))*1.5-(want[c]?2:0)+(pats?0:.5):have-1;}
      if(v>0&&(!best||v>best.v))best={hi,t:{k:'recycle'},v};});
    return best;
  }
  class AtelierGame extends Table{
    constructor(env){super(env,'atelier-chronicle',{turnLimit:20,aiDelay:.45});this.at=newAtelier(env.seed,this.d);this.log=this.at.log;this.handWidth=900;
      this.help='← → carte · ↑ ↓ commande · Espace fabriquer/recycler · D fin du tour';this.say('Honorez 6 commandes avant la fin de la saison (12 tours).');}
    mine(){return !this.at.over&&this.at.active==='p';}
    sources(){return this.at.sides.p.hand.map((c,i)=>{if(c.startsWith('p:')){const P=PATTERNS[c.slice(2)];
      return {title:P.name,shape:P.shape,color:C.amber,tag:'patron',text:P.need.map(m=>MATERIALS[m].name).join(' + '),stats:`${P.pts} pts`,ok:atelierTargets(this.at,'p',i).some(t=>t.k==='craft')};}
      const M=MATERIALS[c];return {title:M.name,shape:M.shape,color:M.color,tag:'matériau',text:c==='ferraille'?'Remplace n’importe quel matériau.':'',ok:true};});}
    targets(i){return atelierTargets(this.at,'p',i);}
    why(){return 'Plus d’action ce tour : D pour finir.';}
    play(i,j){return atelierDo(this.at,'p',i,this.targets(i)[j]);}
    pass(){atelierEnd(this.at);}
    aiStep(){const at=this.at;if(at.acts>0){const c=atelierChoose(at,'a',this.d>=2);if(c&&(c.t.k==='craft'||this.d>0)){atelierDo(at,'a',c.hi,c.t);return;}}atelierEnd(at);}
    check(){if(this.at.over)this.finish(this.at.over);}
    timeout(){this.at.over=this.at.over||(this.at.sides.p.done>=ATELIER_RULES.target?'player':'ai');}
    result(){const at=this.at,p=at.sides.p,a=at.sides.a,o=at.over||'abandon',win=o==='player';
      const score=p.pts*200+p.done*500+(win?4000+Math.max(0,ATELIER_RULES.turns-at.turn)*300:0);
      return {score,rank:rankOf(score,[[12000,'S'],[10500,'A'],[9000,'B'],[3000,'C']]),completed:win,outcome:o,
        detail:`${win?'Saison réussie':'Saison terminée'} · ${p.done}/6 commande(s) · ${p.pts} pts contre ${a.pts} (rival, ${a.done} commande(s)) · tour ${Math.min(at.turn,12)}/12`};}
    inspect(){const at=this.at;return {kind:'atelier-chronicle',turn:at.turn,active:at.active,acts:at.acts,over:at.over,hand:at.sides.p.hand.slice(),open:at.open.map(o=>({piece:o.piece,pts:o.pts})),
      done:{player:at.sides.p.done,rival:at.sides.a.done},cursor:[this.ci,this.cj],finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#100e0c');const at=this.at,P=at.sides.p,A=at.sides.a;
      text(g,'CA08 ATELIER CHRONICLE',30,34,{size:20,weight:700,color:C.amber});text(g,`Saison : tour ${Math.min(at.turn,12)}/12`,640,34,{align:'center',weight:700,color:C.amber});
      text(g,this.finished?'Saison close':this.mine()?`À vous · ${at.acts} action(s)`:'Le rival travaille…',1250,34,{align:'right',weight:700,color:this.mine()?C.cyan:C.magenta});
      text(g,'Commandes ouvertes',30,70,{weight:700});const tg=this.mine()?this.targets(this.ci)[this.cj]:null;
      at.open.forEach((o,k)=>{const P2=PATTERNS[o.piece],x=30+k*230,sel=tg?.k==='craft'&&tg.order===k;
        card(g,x,82,220,150,{title:P2.name,shape:P2.shape,color:C.amber,tag:o.client,text:'Besoin : '+P2.need.map(m=>MATERIALS[m].name).join(' + '),stats:`+${o.pts} pts`},{sel,hc:this.hc});});
      text(g,`Commandes restantes : ${at.orders.length}`,960,100,{size:13,color:C.dim});
      const prog=(lab,s,y,col)=>{text(g,lab,30,y,{weight:700,color:col});for(let k=0;k<6;k++)shape(g,'square',250+k*28,y-5,9,k<s.done?col:C.dim,k<s.done);text(g,`${s.pts} pts · main ${s.hand.length}`,430,y,{size:13});};
      prog('Votre atelier',P,272,C.cyan);prog('Rival (Forge Hikari)',A,300,C.magenta);
      text(g,'Patron + matériaux de la recette = pièce livrée à une commande du même type. Ferraille = joker.',30,340,{size:12,color:C.dim});
      text(g,`Pioche ${P.deck.length} · défausse ${P.discard.length} · pioche 2 par tour (main max 9)`,30,360,{size:12,color:C.dim});
      this.drawCommon(g,W,H);
    }
  }
  const atelierBot=makeBot(game=>{const c=atelierChoose(game.at,'p',true);if(!c)return {end:true};
    const j=game.targets(c.hi).findIndex(t=>t.k===c.t.k&&t.order===c.t.order);return j<0?{end:true}:{i:c.hi,j};});

  // =====================================================================
  // MA21 — Criée des Données : enchères en crédits FICTIFS (aucun argent réel), puis livraison par deck logistique.
  const CRIEE_RULES=Object.freeze({manches:8,lots:2,credits:20,income:5,hand:4,penalty:2});
  const LOGI=Object.freeze({route:{name:'Route',pts:2,shape:'square',color:'#9fb0b3'},drone:{name:'Drone',pts:3,shape:'triangle',color:C.cyan},quai:{name:'Quai',pts:3,shape:'hex',color:C.magenta},express:{name:'Express',pts:4,shape:'star',color:C.amber,any:true}});
  const LOGI_DECK=Object.freeze([...Array(6).fill('route'),...Array(4).fill('drone'),...Array(4).fill('quai'),'express','express']);
  const LOT_NAMES=['Cache de données Hikari','Oursins synthétiques','Pièces de drones','Serveurs reconditionnés','Archives du Frioul','Capteurs du Vieux-Port','Néons de rechange','Semences hydroponiques','Câbles sous-marins','Puces de la Joliette'];
  const BIDDERS=['Vous','Coop des Gabians','Hikari Fret','Dockers du J4'];
  function newCriee(seed,d=1){
    const r=rng('criee|'+seed),kinds=['route','drone','quai'],lots=[];
    for(let i=0;i<CRIEE_RULES.manches*CRIEE_RULES.lots;i++){const dist=3+Math.floor(r()*5);lots.push({id:i,name:LOT_NAMES[Math.floor(r()*LOT_NAMES.length)],dist,need:kinds[Math.floor(r()*3)],value:dist+2+Math.floor(r()*4),prog:0,kinds:[],done:false});}
    const cr={r,d,manche:1,k:0,phase:'bid',lots,lot:null,bidders:BIDDERS.map((name,i)=>({name,i,credits:CRIEE_RULES.credits,deck:shuffle(LOGI_DECK.slice(),r),discard:[],hand:[],held:[],score:0,
      greed:i?[.7,.78,.86][i-1]*[.8,1,1.1,1.2][d]:0})),auction:null,over:null,log:[]};
    cr.bidders.forEach(b=>drawTo(b,CRIEE_RULES.hand,r));crieeOpen(cr);return cr;
  }
  function crieeOpen(cr){const lot=cr.lots[(cr.manche-1)*CRIEE_RULES.lots+cr.k];cr.lot=lot;const start=(cr.manche+cr.k)%4;
    cr.auction={price:Math.ceil(lot.value/3)-1,leader:null,active:[0,1,2,3].map(i=>(start+i)%4),turn:0};pushLog(cr.log,`Lot : ${lot.name} (valeur ${lot.value})`);}
  const crieeBidder=cr=>cr.phase==='bid'?cr.auction.active[cr.auction.turn%cr.auction.active.length]:0;
  const crieeAfford=(cr,b,inc)=>cr.auction.price+inc<=cr.bidders[b].credits;
  function crieeBid(cr,b,inc){
    const au=cr.auction;if(cr.phase!=='bid'||crieeBidder(cr)!==b)return false;
    if(inc>0){if(!crieeAfford(cr,b,inc))return false;au.price+=inc;au.leader=b;au.turn=(au.turn+1)%au.active.length;pushLog(cr.log,`${cr.bidders[b].name} : ${au.price} cr`);}
    else{const k=au.active.indexOf(b);au.active.splice(k,1);au.turn=k;pushLog(cr.log,`${cr.bidders[b].name} passe`);}
    crieeSettle(cr);return true;
  }
  function crieeSettle(cr){
    const au=cr.auction;if(!au.active.length&&au.leader==null){pushLog(cr.log,'Lot invendu.');return crieeNextLot(cr);}
    if(au.leader!=null&&au.active.filter(x=>x!==au.leader).length===0){const w=cr.bidders[au.leader];w.credits-=au.price;w.held.push(cr.lot);
      pushLog(cr.log,`Adjugé à ${w.name} pour ${au.price} cr`);return crieeNextLot(cr);}
    au.turn=au.turn%au.active.length;if(au.active[au.turn]===au.leader)au.turn=(au.turn+1)%au.active.length;
  }
  function crieeNextLot(cr){cr.k++;if(cr.k<CRIEE_RULES.lots)return crieeOpen(cr);cr.phase='deliver';cr.auction=null;cr.lot=null;
    if(!cr.bidders[0].held.some(l=>!l.done))crieeEndDelivery(cr);}
  function crieeLogiTargets(cr,b,hi){const B=cr.bidders[b],c=B.hand[hi];if(!c||cr.phase!=='deliver')return [];return B.held.filter(l=>!l.done);}
  function crieeDeliver(cr,b,hi,lot){
    const B=cr.bidders[b];if(!crieeLogiTargets(cr,b,hi).includes(lot))return false;const c=B.hand.splice(hi,1)[0],L=LOGI[c];B.discard.push(c);
    lot.prog+=L.pts;lot.kinds.push(L.any?lot.need:c);
    if(lot.prog>=lot.dist&&lot.kinds.includes(lot.need)){lot.done=true;B.score+=lot.value;pushLog(cr.log,`${B.name} livre ${lot.name} (+${lot.value})`);}
    else if(b===0)pushLog(cr.log,`${L.name} → ${lot.name} (${Math.min(lot.prog,lot.dist)}/${lot.dist})`);
    return true;
  }
  // Livraison IA : jouer d'abord la carte du type requis, puis compléter la distance.
  function crieeAIDeliver(cr,b){
    const B=cr.bidders[b];
    for(let guard=0;guard<12;guard++){let best=null;
      B.hand.forEach((c,hi)=>{for(const lot of crieeLogiTargets(cr,b,hi)){const L=LOGI[c],kindOk=lot.kinds.includes(lot.need),fits=L.any||c===lot.need;
        const left=lot.dist-lot.prog,v=(!kindOk&&fits?6:0)+(L.pts>=left&&(kindOk||fits)?5:0)+Math.min(L.pts,left)-(L.any&&kindOk?2:0)+lot.value*.1;
        if(!best||v>best.v)best={hi,lot,v};}});
      if(!best||best.v<=1)return;crieeDeliver(cr,b,best.hi,best.lot);}
  }
  function crieeEndDelivery(cr){
    for(let b=1;b<4;b++)crieeAIDeliver(cr,b);
    cr.bidders.forEach(B=>{drawTo(B,CRIEE_RULES.hand,cr.r);B.credits+=CRIEE_RULES.income;});
    cr.manche++;if(cr.manche>CRIEE_RULES.manches){crieeFinal(cr);return;}
    cr.phase='bid';cr.k=0;crieeOpen(cr);
  }
  function crieeFinal(cr){cr.phase='end';cr.bidders.forEach(B=>{B.final=B.score+Math.floor(B.credits/5)-B.held.filter(l=>!l.done).length*CRIEE_RULES.penalty;});
    const p=cr.bidders[0].final,best=Math.max(...cr.bidders.slice(1).map(B=>B.final));cr.over=p>best?'player':'ai';pushLog(cr.log,'Fin de la criée : décompte des contrats.');}
  // Valeur qu'un enchérisseur accorde au lot (capacité de livraison et charge en cours).
  function crieeWorth(cr,b){const B=cr.bidders[b],lot=cr.lot,pend=B.held.filter(l=>!l.done).length,left=CRIEE_RULES.manches-cr.manche;
    const kind=B.hand.some(c=>c===lot.need||c==='express')?1:.85,load=Math.max(.4,1-pend*.22);
    return b?lot.value*B.greed*kind*load:lot.value*kind*load*(left<1?.8:1.15);}
  function crieeAIBid(cr,b){const B=cr.bidders[b],au=cr.auction,w=crieeWorth(cr,b);
    const inc=au.price+1<w-2&&crieeAfford(cr,b,2)?2:1;return au.price+inc<=w&&crieeAfford(cr,b,inc)?inc:0;}
  class CrieeGame extends Table{
    constructor(env){super(env,'criee',{turnLimit:10,aiDelay:.3});this.cr=newCriee(env.seed,this.d);this.log=this.cr.log;
      this.help='← → carte · ↑ ↓ lot · Espace enchérir/livrer · D passer ou finir les livraisons';this.say('Crédits fictifs de jeu : aucun argent réel.');}
    mine(){return !this.cr.over&&crieeBidder(this.cr)===0&&this.cr.phase!=='end';}
    get endLabel(){return this.cr.phase==='bid'?'D · PASSER':'D · FIN DES LIVRAISONS';}
    set endLabel(v){}
    sources(){const cr=this.cr,B=cr.bidders[0];
      if(cr.phase==='bid')return [1,2,3].map(inc=>({title:`Surenchère +${inc}`,cost:cr.auction.price+inc,shape:['circle','square','star'][inc-1],color:C.amber,tag:'enchère',text:`Offrir ${cr.auction.price+inc} crédits fictifs.`,ok:crieeAfford(cr,0,inc)}));
      return B.hand.map(c=>{const L=LOGI[c];return {title:L.name,shape:L.shape,color:L.color,tag:'logistique',text:L.any?'Compte comme n’importe quel type.':`Type ${L.name.toLowerCase()}.`,stats:`+${L.pts} dist`};});}
    targets(i){const cr=this.cr;if(!this.mine())return [];
      if(cr.phase==='bid'){const inc=i+1;return crieeAfford(cr,0,inc)?[{inc,label:`Offrir ${cr.auction.price+inc} cr pour ${cr.lot.name}`}]:[];}
      return crieeLogiTargets(cr,0,i).map(lot=>({lot,label:`${lot.name} ${lot.prog}/${lot.dist} · ${LOGI[lot.need].name}${lot.kinds.includes(lot.need)?' ✓':''}`}));}
    why(){return this.cr.phase==='bid'?'Crédits insuffisants.':'Aucun lot à livrer.';}
    play(i,j){const t=this.targets(i)[j],cr=this.cr;return cr.phase==='bid'?crieeBid(cr,0,t.inc):crieeDeliver(cr,0,i,t.lot);}
    pass(){const cr=this.cr;if(cr.phase==='bid')crieeBid(cr,0,0);else if(cr.phase==='deliver')crieeEndDelivery(cr);}
    aiStep(){const cr=this.cr;if(cr.phase!=='bid')return;const b=crieeBidder(cr);if(b===0)return;crieeBid(cr,b,crieeAIBid(cr,b));}
    check(){if(this.cr.over)this.finish(this.cr.over);
      else if(this.cr.phase==='deliver'&&!this.cr.bidders[0].held.some(l=>!l.done))crieeEndDelivery(this.cr);}
    timeout(){if(!this.cr.over)crieeFinal(this.cr);}
    result(){const cr=this.cr,P=cr.bidders[0],o=cr.over||'abandon',fin=P.final??P.score;
      const score=Math.max(0,fin*150+P.held.filter(l=>l.done).length*200+(o==='player'?4000:0));
      return {score,rank:rankOf(score,[[13000,'S'],[11000,'A'],[9000,'B'],[4000,'C']]),completed:o==='player',outcome:o,
        detail:`${o==='player'?'Meilleur négociant':'Criée perdue'} · ${P.held.filter(l=>l.done).length} contrat(s) livré(s) · score ${fin} contre ${Math.max(...cr.bidders.slice(1).map(B=>B.final??B.score))} · manche ${Math.min(cr.manche,8)}/8 · crédits fictifs`};}
    inspect(){const cr=this.cr;return {kind:'criee',manche:cr.manche,phase:cr.phase,lot:cr.lot&&{name:cr.lot.name,value:cr.lot.value},price:cr.auction?.price??null,leader:cr.auction?.leader??null,
      bidders:cr.bidders.map(B=>({name:B.name,credits:B.credits,score:B.score,held:B.held.length,delivered:B.held.filter(l=>l.done).length})),over:cr.over,cursor:[this.ci,this.cj],finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0c0e12');const cr=this.cr;
      text(g,'MA21 CRIÉE DES DONNÉES',30,34,{size:20,weight:700,color:C.amber});text(g,`Manche ${Math.min(cr.manche,8)}/8 · ${cr.phase==='bid'?'enchères':cr.phase==='deliver'?'livraisons':'fin'}`,640,34,{align:'center',weight:700,color:C.amber});
      text(g,'crédits fictifs — aucun argent réel',1250,34,{align:'right',size:12,color:C.dim});
      cr.bidders.forEach((B,i)=>{const x=30+i*305,y=56,act=cr.phase==='bid'&&crieeBidder(cr)===i,lead=cr.auction?.leader===i,col=i?C.magenta:C.cyan,out=cr.phase==='bid'&&!cr.auction.active.includes(i);
        g.fillStyle=this.hc?'#000':C.panel;g.fillRect(x,y,290,96);g.strokeStyle=act?C.paper:col;g.lineWidth=act?3:1.5;g.strokeRect(x,y,290,96);
        shape(g,['triangle','square','circle','diamond'][i],x+20,y+22,10,col);text(g,B.name,x+38,y+27,{size:14,weight:700,color:col});
        text(g,`${B.credits} cr · score ${B.score}`,x+12,y+52,{size:13});text(g,`lots ${B.held.filter(l=>l.done).length} livrés / ${B.held.length}`,x+12,y+72,{size:12,color:C.dim});
        if(lead)text(g,'EN TÊTE',x+280,y+27,{align:'right',size:12,weight:700,color:C.amber});else if(out)text(g,'passe',x+280,y+27,{align:'right',size:12,color:C.dim});});
      if(cr.phase==='bid'){const lot=cr.lot;card(g,30,170,260,190,{title:lot.name,shape:LOGI[lot.need].shape,color:LOGI[lot.need].color,tag:'lot',text:`Livraison : distance ${lot.dist}, exige ${LOGI[lot.need].name}.`,stats:`valeur ${lot.value}`},{hc:this.hc});
        text(g,`Prix actuel : ${cr.auction.price} cr`,330,210,{size:22,weight:700,color:C.amber});text(g,cr.auction.leader==null?'Aucune offre':`En tête : ${cr.bidders[cr.auction.leader].name}`,330,240,{size:15});
        wrap(g,'Enchère au tour : surenchérir ou passer (passer = sortir de ce lot).',330,280,300,12,C.dim,3);}
      const mine=cr.bidders[0].held,tg=this.mine()&&cr.phase==='deliver'?this.targets(this.ci)[this.cj]?.lot:null;
      text(g,'Vos lots',cr.phase==='bid'?660:30,190,{weight:700,color:C.cyan});
      mine.slice(-6).forEach((l,k)=>{const x=(cr.phase==='bid'?660:30)+(k%3)*200,y=200+Math.floor(k/3)*130;g.fillStyle=this.hc?'#000':C.panel;g.fillRect(x,y,190,120);
        g.strokeStyle=tg===l?C.amber:l.done?C.green:C.cyan;g.lineWidth=tg===l?4:1.5;g.strokeRect(x,y,190,120);shape(g,LOGI[l.need].shape,x+18,y+20,9,LOGI[l.need].color);
        wrap(g,l.name,x+34,y+24,150,12,C.paper,2);text(g,`valeur ${l.value} · exige ${LOGI[l.need].name}${l.kinds.includes(l.need)?' ✓':''}`,x+10,y+70,{size:11,color:C.dim});
        g.fillStyle=C.dim;g.fillRect(x+10,y+84,170,10);g.fillStyle=l.done?C.green:C.cyan;g.fillRect(x+10,y+84,170*Math.min(1,l.prog/l.dist),10);text(g,l.done?'LIVRÉ':`${l.prog}/${l.dist}`,x+10,y+112,{size:12,weight:700,color:l.done?C.green:C.paper});});
      text(g,'Score = contrats livrés + crédits/5 − 2 par lot non livré.',640,490,{align:'center',size:12,color:C.dim});
      this.drawCommon(g,W,H);
    }
  }
  const crieeBot=makeBot(game=>{const cr=game.cr;
    if(cr.phase==='bid'){const w=crieeWorth(cr,0),p=cr.auction.price,lead=cr.auction.leader;if(lead===0)return {end:true};
      for(const inc of [1,2]){if(p+inc<=w&&crieeAfford(cr,0,inc))return {i:inc-1,j:0};}return {end:true};}
    const B=cr.bidders[0];let best=null;
    B.hand.forEach((c,hi)=>{for(const lot of crieeLogiTargets(cr,0,hi)){const L=LOGI[c],kindOk=lot.kinds.includes(lot.need),fits=L.any||c===lot.need,left=lot.dist-lot.prog;
      const v=(!kindOk&&fits?6:0)+(L.pts>=left&&(kindOk||fits)?5:0)+Math.min(L.pts,left)-(L.any&&kindOk?2:0)+lot.value*.1;if(!best||v>best.v)best={hi,lot,v};}});
    if(!best||best.v<=1)return {end:true};const j=game.targets(best.hi).findIndex(t=>t.lot===best.lot);return {i:best.hi,j};});

  // =====================================================================
  const mod=(id,Game,controls,options,bot)=>Object.freeze({id,kind:'arcade',controls,options:options||(()=>[]),create:env=>new Game(env),bot});
  const MODULES=Object.freeze({
    'mecha-deck':mod('mecha-deck',MechaGame,['← → choisir une carte, ↑ ↓ choisir le couloir, Espace poser · D fin du tour',
      'Chaque manche les robots avancent, tirent (artillerie), se réparent et se battent au contact',
      'Détruire le générateur adverse (20 PV) · énergie 2→6 · 15 tours max'],null,mechaBot),
    'phocee-tactics':mod('phocee-tactics',PhoceeGame,['← → carte en main ou pièce en jeu, ↑ ↓ case, Espace valider · D passer',
      'Une action par tour : poser une pièce (2 rangées arrière) ou déplacer selon le motif imprimé ; prendre = capturer',
      'Gagner : capturer le capitaine ★ ou tenir les 3 balises ◇ un tour complet · 25 manches max'],null,phoceeBot),
    'circuit-racers':mod('circuit-racers',RaceGame,['← → choisir une carte (aperçu du déplacement), Espace la jouer · D rouler et défausser la 1re carte',
      'Virages ambre = vitesse max ; dépasser use les pneus, de 3 = tête-à-queue ; 3+ cases = 1 carburant, 6+ = 2',
      'Premier à boucler 2 tours de 30 cases contre 2 IA · 30 tours de jeu max'],null,raceBot),
    'abyss-archive':mod('abyss-archive',AbyssGame,['← → outil (lampe, sonde, câble, scaphandre, nage), ↑ ↓ option, Espace utiliser · D attendre',
      'Chaque tour : un outil, puis la menace révélée des abysses, puis l’oxygène (1 + profondeur/3)',
      'Ramener 5 archives en surface (sac de 3) avant épuisement · 30 tours max · solo contre le deck'],null,abyssBot),
    'avatar-league':mod('avatar-league',LeagueGame,['← → capacité de l’avatar actif, ↑ ↓ cible, Espace agir · D se mettre en garde',
      'Initiative : les plus rapides jouent d’abord ; le contact ne vise que le rang avant ; brouillage = tour perdu',
      'Mettre les 3 avatars adverses hors jeu · 15 manches max (sinon PV restants)'],
      ()=>[{id:'team',label:'Équipe (3 avatars parmi 6)',values:[['equilibre','Équilibre : Docker, Tireuse, Médic'],['assaut','Assaut : Lame, Tireuse, Gabian'],['controle','Contrôle : Docker, Netrunneuse, Médic'],['vitesse','Vitesse : Lame, Netrunneuse, Gabian']].map(([id,label])=>({id,label}))}],leagueBot),
    'atelier-chronicle':mod('atelier-chronicle',AtelierGame,['← → choisir une carte, ↑ ↓ choisir la commande, Espace fabriquer ou recycler · D fin du tour',
      'Patron + matériaux de sa recette = pièce livrée ; ferraille = joker ; 2 actions et 2 cartes par tour',
      'Honorer 6 commandes avant la fin de la saison (12 tours) ; le rival IA prend aussi des commandes'],null,atelierBot),
    criee:mod('criee',CrieeGame,['Enchères : ← → +1/+2/+3, Espace offrir, D passer · Livraisons : ← → carte, ↑ ↓ lot, Espace, D finir',
      'Crédits fictifs (aucun argent réel) ; un lot se livre avec sa distance et une carte du type exigé (Express = joker)',
      'Meilleur score de contrats livrés contre 3 IA après 8 manches'],null,crieeBot)
  });

  const API=Object.freeze({version:'0.79.0',MODULES,rng,hash,makeBot,
    mecha:{MECHA_RULES,MECHA_CARDS,MECHA_DECK,newMecha,mechaTargets,mechaPlay,mechaResolve,mechaEnd,mechaOutcome,mechaChoose,mechaSimChoose,MechaGame},
    phocee:{PHOCEE_RULES,PHOCEE_PIECES,PHOCEE_DECK,pieceMoves,phoceeActions,phoceeApply,phoceeEval,phoceeBest,holds,newPhocee,phoceeDo,phoceeJudge,PhoceeGame},
    race:{RACE_RULES,RACE_CORNERS,RACE_CARDS,RACE_DECK,raceStep,raceValue,raceChoose,newRace,raceTurn,raceOrder,RaceGame},
    abyss:{ABYSS_RULES,ABYSS_TOOLS,ABYSS_EVENTS,abyssEventDeck,abyssCost,newAbyss,abyssTargets,abyssTurn,abyssPlan,AbyssGame},
    league:{AVATAR_RULES,AVATARS,AVATAR_TEAMS,newLeague,leagueCards,leagueTargets,leagueAct,leaguePass,leagueJudge,leagueChoose,LeagueGame},
    atelier:{ATELIER_RULES,MATERIALS,PATTERNS,ATELIER_DECK,newAtelier,atelierUse,atelierTargets,atelierDo,atelierEnd,atelierChoose,AtelierGame},
    criee:{CRIEE_RULES,LOGI,LOGI_DECK,newCriee,crieeBid,crieeDeliver,crieeEndDelivery,crieeFinal,crieeWorth,crieeAIBid,CrieeGame}});
  root.__SOMA_ARCADE79_CARDS2__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
