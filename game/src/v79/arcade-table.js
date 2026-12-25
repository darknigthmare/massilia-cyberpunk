/* SOMA v79 arcade — tables holographiques du Café des Deux Rives / Café des Inventeurs :
 * MA22 Belote Holo (belote classique à 4, équipe avec une IA), MA23 Tarot des Relais (tarot français à 4),
 * LO03 Table Nova (Nova : retournement 8×8 · Quatre Phares : alignement 7×6 à gravité).
 * Jeux traditionnels du domaine public contre des IA : points de partie uniquement, aucune mise, aucun argent.
 * Tout hasard (donne) vient d'un PRNG déterministe à graine ; les cœurs de règles sont purs et exportés pour Node. */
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
  function shuffle(list,r){const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

  // =====================================================================
  // Table holographique commune (cartes, sièges, pilote auto)
  const SUIT={S:{sym:'♠',col:C.cyan,name:'pique'},H:{sym:'♥',col:C.magenta,name:'cœur'},D:{sym:'♦',col:C.amber,name:'carreau'},C:{sym:'♣',col:C.green,name:'trèfle'}};
  const SEATS=['Vous','Ouest','Nord','Est'];
  const IDLE=12;               // s d'inactivité sur son tour avant que le croupier holo joue pour vous
  const TRICK_SPOT=[[605,330],[470,250],[605,160],[740,250]];
  function drawCard(g,x,y,w,h,face,o={}){
    const hc=o.hc;g.fillStyle=hc?'#000':(o.sel?'#1d3340':'#10232b');g.fillRect(x,y,w,h);
    g.strokeStyle=o.hl?C.amber:o.sel?C.paper:(o.dim?C.dim:(face?face.col:C.magenta));g.lineWidth=o.hl||o.sel?3:(hc?2.5:1.5);g.strokeRect(x,y,w,h);
    if(!face){g.strokeStyle=C.magenta;g.lineWidth=1;g.beginPath();g.moveTo(x+6,y+6);g.lineTo(x+w-6,y+h-6);g.moveTo(x+w-6,y+6);g.lineTo(x+6,y+h-6);g.stroke();return;}
    const col=o.dim&&!hc?C.dim:face.col;
    text(g,face.top,x+5,y+18,{size:15,weight:700,color:col});text(g,face.sym,x+5,y+36,{size:15,color:col});
    if(h>70)text(g,face.big||face.sym,x+w/2,y+h-14,{size:22,align:'center',color:col,weight:700});
  }
  function handLayout(n,w=70){const step=Math.min(80,(1180-w)/Math.max(1,n-1)),x0=640-(step*(n-1)+w)/2;return {step,x0,w,h:110,y:575};}
  function wrap(s,n){const out=[];let line='';for(const w of String(s).split(' ')){if((line+w).length>n&&line){out.push(line.trim());line='';}line+=w+' ';}if(line.trim())out.push(line.trim());return out;}

  // Base de partie de cartes à 4 : temporisation, inactivité, journal, curseur de main.
  class TableBase{
    constructor(env,tag){this.env=env;this.d=dIndex(env.difficulty);this.r=rng(env.seed+'|'+tag+'-ai');this.finished=false;this.reason='';
      this.clock=0;this.idle=0;this.auto=false;this.wait=.6;this.t=0;this.cursor=0;this.bidCursor=0;this.log=[];this.showLast=false;this.anim=1;}
    say(s){this.log.push(s);if(this.log.length>6)this.log.shift();}
    delay(){return [.6,.55,.5,.45][this.d];}
    touched(){this.idle=0;if(this.auto){this.auto=false;this.say('Vous reprenez la main.');}}
    humanTurn(){return false;}
    tick(dt){ // renvoie true si une IA (ou le pilote) doit agir maintenant
      this.clock+=dt;this.anim=Math.min(1,this.anim+dt*5);
      if(this.clock>1800){this.finished=true;this.reason='temps';return false;}
      if(this.humanTurn()&&!this.auto){this.idle+=dt;if(this.idle>=IDLE){this.auto=true;this.wait=.3;this.say('Pilote auto : le croupier joue pour vous (une touche pour reprendre).');}return false;}
      this.wait-=dt;if(this.wait>0)return false;this.wait=this.delay();return true;
    }
    pointer(){}
    pause(){}resume(){}stop(){}
    drawSeats(g,counts,names,extra){
      const pos=[null,[70,300],[640,60],[1210,300]];
      for(let p=1;p<4;p++){const [x,y]=pos[p],act=this.turn===p&&['play','bid'].includes(this.phase.replace(/\d/,''));
        g.fillStyle=C.panel;g.fillRect(x-60,y-30,120,64);g.strokeStyle=act?C.amber:(extra?.(p)?.col||C.dim);g.lineWidth=act?3:1.5;g.strokeRect(x-60,y-30,120,64);
        text(g,names[p],x,y-8,{align:'center',size:14,weight:700,color:extra?.(p)?.col||C.paper});text(g,`${counts[p]} carte(s)`,x,y+10,{align:'center',size:12,color:C.dim});
        if(extra?.(p)?.tag)text(g,extra(p).tag,x,y+26,{align:'center',size:11,color:C.amber});}
    }
    drawTrick(g,trick,face){
      g.strokeStyle=C.cyan+'55';g.lineWidth=1;g.beginPath();g.ellipse(640,330,250,150,0,0,7);g.stroke();
      trick.forEach((t,i)=>{const [x,y]=TRICK_SPOT[t.p];const k=i===trick.length-1&&!this.env.settings?.reduceMotion?this.anim:1;
        const sx=x+(1-k)*([0,-140,0,140][t.p]),sy=y+(1-k)*([200,0,-140,0][t.p]);drawCard(g,sx,sy,70,100,face(t.c),{hc:this.env.settings?.highContrast});});
    }
    drawHand(g,hand,face,legal,sel){
      const L=handLayout(hand.length),hc=this.env.settings?.highContrast;
      hand.forEach((c,i)=>{const ok=legal?legal.includes(c):true,cur=this.cursor===i,chosen=sel?.includes(c);
        drawCard(g,L.x0+i*L.step,L.y-(ok&&legal?14:0)-(chosen?26:0),L.w,L.h,face(c),{hl:chosen||(ok&&!!legal&&!cur),sel:cur,dim:legal&&!ok,hc});
        if(cur){g.fillStyle=C.paper;g.beginPath();const cx=L.x0+i*L.step+L.w/2;g.moveTo(cx,L.y-38);g.lineTo(cx-8,L.y-50);g.lineTo(cx+8,L.y-50);g.fill();}});
    }
    handIndexAt(n,x,y){const L=handLayout(n);if(y<L.y-45||y>L.y+L.h)return -1;for(let i=n-1;i>=0;i--){const cx=L.x0+i*L.step;if(x>=cx&&x<=cx+L.w)return i;}return -1;}
    drawLog(g){this.log.slice(-4).forEach((l,i)=>text(g,l,640,470+i*17,{align:'center',size:12,color:i===this.log.slice(-4).length-1?C.paper:C.dim}));}
  }

  // =====================================================================
  // MA22 — Belote Holo
  const B_DECK=Object.freeze('SHDC'.split('').flatMap(s=>'789TJQKA'.split('').map(r=>r+s)));
  const B_LABEL={7:'7',8:'8',9:'9',T:'10',J:'V',Q:'D',K:'R',A:'A'};
  const B_TRUMP_ORDER='78QKTA9J',B_PLAIN_ORDER='789JQKTA';
  const B_TRUMP_PTS={J:20,9:14,A:11,T:10,K:4,Q:3,8:0,7:0},B_PLAIN_PTS={A:11,T:10,K:4,Q:3,J:2,9:0,8:0,7:0};
  const BELOTE_RULES=Object.freeze({target:501,maxDeals:6,der:10,belote:20,capot:252,total:162});
  function bCardPoints(c,trump){return (c[1]===trump?B_TRUMP_PTS:B_PLAIN_PTS)[c[0]];}
  function bStrength(c,trump,led){return c[1]===trump?100+B_TRUMP_ORDER.indexOf(c[0]):c[1]===led?B_PLAIN_ORDER.indexOf(c[0]):-1;}
  // trick : [{p:siège,c:carte}] dans l'ordre joué ; renvoie le siège gagnant.
  function bTrickWinner(trick,trump){const led=trick[0].c[1];let best=trick[0];for(const t of trick)if(bStrength(t.c,trump,led)>bStrength(best.c,trump,led))best=t;return best.p;}
  // Fournir ; sinon couper (sauf partenaire maître) ; toujours monter à l'atout si possible, sinon sous-couper.
  function bLegal(hand,trick,trump,seat){
    if(!trick.length)return hand.slice();
    const led=trick[0].c[1],follow=hand.filter(c=>c[1]===led),trumps=hand.filter(c=>c[1]===trump);
    const hi=Math.max(-1,...trick.filter(t=>t.c[1]===trump).map(t=>B_TRUMP_ORDER.indexOf(t.c[0])));
    const over=trumps.filter(c=>B_TRUMP_ORDER.indexOf(c[0])>hi);
    if(led===trump)return trumps.length?(over.length?over:trumps):hand.slice();
    if(follow.length)return follow;
    if(bTrickWinner(trick,trump)===(seat+2)%4||!trumps.length)return hand.slice();
    return over.length?over:trumps;
  }
  // Score d'une donne. cardPts inclut le dix de der ; belote = équipe qui a annoncé belote-rebelote (ou null).
  // Contrat rempli si le preneur fait plus que la défense (belote comprise) ; égalité (litige) comptée chutée.
  function bScoreDeal({taker,cardPts,tricks,belote=null}){
    const def=1-taker,bel=[0,0];if(belote!=null)bel[belote]=BELOTE_RULES.belote;
    const capot=tricks[0]===8?0:tricks[1]===8?1:null;let s=[0,0],made;
    if(capot!=null){s[capot]=BELOTE_RULES.capot;made=capot===taker;}
    else{made=cardPts[taker]+bel[taker]>cardPts[def]+bel[def];if(made)s=cardPts.slice();else s[def]=BELOTE_RULES.total;}
    return {scores:[s[0]+bel[0],s[1]+bel[1]],made,capot};
  }
  function bSort(hand,trump){const so=s=>s===trump?-1:'SHCD'.indexOf(s);
    return hand.slice().sort((a,b)=>so(a[1])-so(b[1])||(a[1]===trump?B_TRUMP_ORDER.indexOf(a[0])-B_TRUMP_ORDER.indexOf(b[0]):B_PLAIN_ORDER.indexOf(a[0])-B_PLAIN_ORDER.indexOf(b[0])));}
  function bHandValue(cards,trump){let v=0;for(const c of cards)v+=c[1]===trump?{J:4.5,9:3.5,A:2.2,T:1.8,K:1.2,Q:1.2,8:1,7:1}[c[0]]:({A:1.6,T:.5}[c[0]]||0);return v;}
  // Enchères IA : renvoie la couleur prise ou null (passer).
  function bChooseBid({hand,retourne,round},level){
    const th=[7.8,7.2,7,7][level]??7.2,all=[...hand,retourne];
    if(round===1)return bHandValue(all,retourne[1])>=th?retourne[1]:null;
    let best=null,bv=0;for(const s of 'SHDC'){if(s===retourne[1])continue;const v=bHandValue(all,s);if(v>bv){bv=v;best=s;}}
    return bv>=th+.4?best:null;
  }
  // Jeu IA (heuristiques classiques : tirer l'atout, jouer les maîtres, charger le partenaire maître, prendre au moins cher).
  function bChooseCard({hand,trick,trump,seat,played,taker},level,r){
    const legal=bLegal(hand,trick,trump,seat);if(legal.length===1)return legal[0];
    if(level===0&&r&&r()<.35)return legal[Math.floor(r()*legal.length)];
    const seen=new Set([...(level>=2?played:[]),...hand]),unseen=B_DECK.filter(c=>!seen.has(c)); // mémoire des cartes tombées dès « expert »
    const str=c=>c[1]===trump?100+B_TRUMP_ORDER.indexOf(c[0]):B_PLAIN_ORDER.indexOf(c[0]);
    const master=c=>!unseen.some(u=>u[1]===c[1]&&str(u)>str(c)),pts=c=>bCardPoints(c,trump);
    const lowest=l=>l.slice().sort((a,b)=>pts(a)-pts(b)||str(a)-str(b))[0];
    const unseenTrumps=unseen.filter(c=>c[1]===trump).length;
    if(!trick.length){
      const trumps=legal.filter(c=>c[1]===trump);
      if(seat%2===taker%2&&trumps.length&&unseenTrumps>0&&level>=1){const m=trumps.filter(master);if(m.length)return m[0];if(seat===taker&&trumps.length>=3)return lowest(trumps);}
      const pm=legal.filter(c=>c[1]!==trump&&master(c));if(pm.length&&level>=1)return pm.sort((a,b)=>pts(b)-pts(a))[0];
      const plain=legal.filter(c=>c[1]!==trump);return lowest(plain.length?plain:legal);
    }
    const win=bTrickWinner(trick,trump),last=trick.length===3;
    if(win===(seat+2)%4){
      const wc=trick.find(t=>t.p===win).c;
      if(last||master(wc)&&(wc[1]===trump||unseenTrumps===0||trick.length===2)){const cand=legal.filter(c=>!(c[1]===trump&&master(c)));
        return (cand.length?cand:legal).slice().sort((a,b)=>pts(b)-pts(a)||str(a)-str(b))[0];}
      return lowest(legal);
    }
    const wins=legal.filter(c=>bTrickWinner([...trick,{p:seat,c}],trump)===seat);
    if(wins.length){if(last)return lowest(wins);const m=wins.filter(master);if(m.length)return lowest(m);
      if(trick.reduce((s,t)=>s+pts(t.c),0)>=10||wins.every(c=>c[1]===trump))return lowest(wins);}
    return lowest(legal);
  }
  function bDeal(seed,dealNo,dealer){
    const deck=shuffle(B_DECK,rng(`${seed}|belote|${dealNo}`)),hands=[[],[],[],[]];let k=0;
    for(const n of [3,2])for(let i=1;i<=4;i++){const p=(dealer+i)%4;for(let j=0;j<n;j++)hands[p].push(deck[k++]);}
    return {hands,retourne:deck[k],stock:deck.slice(k+1)};
  }
  const bFace=c=>({top:B_LABEL[c[0]],sym:SUIT[c[1]].sym,col:SUIT[c[1]].col});

  class BeloteGame extends TableBase{
    constructor(env){super(env,'belote');this.scores=[0,0];this.dealNo=0;this.dealer=3;this.history=[];this.newDeal();}
    newDeal(){
      this.dealNo++;this.dealer=(this.dealer+1)%4;const d=bDeal(this.env.seed,this.dealNo,this.dealer);
      Object.assign(this,{hands:d.hands,retourne:d.retourne,stock:d.stock,phase:'bid1',turn:(this.dealer+1)%4,passes:0,bids:[],trump:null,taker:null,
        trick:[],lastTrick:null,tricks:[0,0],cardPts:[0,0],played:[],beloteSeat:null,beloteCount:0,belote:null,cursor:0,bidCursor:0,wait:.8});
      this.hands[0]=bSort(this.hands[0],null);this.say(`Donne ${this.dealNo}/${BELOTE_RULES.maxDeals} · donneur ${SEATS[this.dealer]} · retourne ${B_LABEL[this.retourne[0]]}${SUIT[this.retourne[1]].sym}`);
    }
    humanTurn(){return (this.phase==='bid1'||this.phase==='bid2'||this.phase==='play')&&this.turn===0;}
    bidOptions(){const rs=this.retourne[1];
      if(this.phase==='bid1')return [{suit:rs,label:`Prendre ${SUIT[rs].sym} ${SUIT[rs].name}`},{suit:null,label:'Passer'}];
      return [...'SHDC'.split('').filter(s=>s!==rs).map(s=>({suit:s,label:`${SUIT[s].sym} ${SUIT[s].name}`})),{suit:null,label:'Passer'}];}
    bid(seat,suit){
      this.bids.push({p:seat,suit,round:this.phase==='bid1'?1:2});
      if(!suit){this.say(`${SEATS[seat]} passe.`);this.passes++;this.turn=(seat+1)%4;
        if(this.passes===4){if(this.phase==='bid1'){this.phase='bid2';this.passes=0;this.bidCursor=0;this.say('Second tour : choisir une autre couleur.');}
          else{this.say('Tous passent : donne blanche.');this.history.push({deal:this.dealNo,scores:[0,0],blank:true});this.phase='dealEnd';this.t=1.8;}}
        if(this.turn===0)this.idle=0;return;}
      this.trump=suit;this.taker=seat;this.say(`${SEATS[seat]} prend à ${SUIT[suit].sym} ${SUIT[suit].name}.`);
      this.hands[seat].push(this.retourne);let k=0;
      for(let i=1;i<=4;i++){const p=(this.dealer+i)%4;for(let j=0;j<(p===seat?2:3);j++)this.hands[p].push(this.stock[k++]);}
      for(let p=0;p<4;p++)if(this.hands[p].includes('K'+suit)&&this.hands[p].includes('Q'+suit))this.beloteSeat=p;
      this.hands[0]=bSort(this.hands[0],suit);this.phase='play';this.turn=(this.dealer+1)%4;this.cursor=0;this.wait=1;if(this.turn===0)this.idle=0;
    }
    legal(seat=0){return this.phase==='play'?bLegal(this.hands[seat],this.trick,this.trump,seat):[];}
    play(seat,card){
      const h=this.hands[seat];h.splice(h.indexOf(card),1);this.trick.push({p:seat,c:card});this.played.push(card);this.anim=0;
      if(seat===this.beloteSeat&&card[1]===this.trump&&(card[0]==='K'||card[0]==='Q')){this.beloteCount++;this.say(`${SEATS[seat]} : ${this.beloteCount===1?'Belote':'Rebelote'} !`);if(this.beloteCount===2)this.belote=seat%2;}
      if(this.trick.length===4){this.phase='trick';this.t=this.env.settings?.reduceMotion?1.2:1;}
      else{this.turn=(seat+1)%4;if(this.turn===0)this.idle=0;}
      this.cursor=Math.min(this.cursor,Math.max(0,this.hands[0].length-1));
    }
    collect(){
      const w=bTrickWinner(this.trick,this.trump),team=w%2,pts=this.trick.reduce((s,t)=>s+bCardPoints(t.c,this.trump),0);
      this.tricks[team]++;this.cardPts[team]+=pts;this.lastTrick={cards:this.trick,winner:w,pts};this.trick=[];
      if(!this.hands[0].length){this.cardPts[team]+=BELOTE_RULES.der;this.endDeal(team);return;}
      this.phase='play';this.turn=w;this.wait=this.delay();if(w===0)this.idle=0;
    }
    endDeal(derTeam){
      const s=bScoreDeal({taker:this.taker%2,cardPts:this.cardPts,tricks:this.tricks,belote:this.belote});
      this.scores[0]+=s.scores[0];this.scores[1]+=s.scores[1];this.history.push({deal:this.dealNo,scores:s.scores,made:s.made,capot:s.capot,taker:this.taker});
      this.say(`Dix de der : ${derTeam===0?'Nous':'Eux'}. ${s.capot!=null?'Capot !':s.made?'Contrat rempli':'Contrat chuté'} · Nous +${s.scores[0]} · Eux +${s.scores[1]}`);
      this.phase='dealEnd';this.t=2.6;
    }
    afterDeal(){if(this.scores[0]>=BELOTE_RULES.target||this.scores[1]>=BELOTE_RULES.target||this.dealNo>=BELOTE_RULES.maxDeals){this.phase='over';this.finished=true;return;}this.newDeal();}
    view(seat){return {hand:this.hands[seat],trick:this.trick,trump:this.trump,seat,played:this.played,taker:this.taker};}
    aiAct(seat,level){
      if(this.phase==='play')this.play(seat,bChooseCard(this.view(seat),level,this.r));
      else this.bid(seat,bChooseBid({hand:this.hands[seat],retourne:this.retourne,round:this.phase==='bid1'?1:2},level));
    }
    hint(){ // conseil (lecture seule) pour le siège 0 : index de carte ou d'option d'enchère
      if(this.phase==='play'){const c=bChooseCard(this.view(0),2,null);return {card:this.hands[0].indexOf(c)};}
      const s=bChooseBid({hand:this.hands[0],retourne:this.retourne,round:this.phase==='bid1'?1:2},2);return {bid:this.bidOptions().findIndex(o=>o.suit===s)};
    }
    key(code,down,ev){
      const nav=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter','KeyD'];
      if(!down)return nav.includes(code);if(!nav.includes(code))return false;
      this.touched();if(this.finished||!this.humanTurn())return true;
      if(this.phase==='play'){const n=this.hands[0].length;
        if(code==='ArrowLeft')this.cursor=(this.cursor+n-1)%n;else if(code==='ArrowRight')this.cursor=(this.cursor+1)%n;
        else if(code==='KeyD'&&!ev?.repeat)this.showLast=!this.showLast;
        else if((code==='Space'||code==='Enter')&&!ev?.repeat){const c=this.hands[0][this.cursor];
          if(this.legal(0).includes(c))this.play(0,c);else this.say('Carte non jouable : fournir, couper ou monter à l’atout.');}
        return true;}
      const opts=this.bidOptions();
      if(code==='ArrowLeft'||code==='ArrowUp')this.bidCursor=(this.bidCursor+opts.length-1)%opts.length;
      else if(code==='ArrowRight'||code==='ArrowDown')this.bidCursor=(this.bidCursor+1)%opts.length;
      else if(code==='KeyD'&&!ev?.repeat)this.bid(0,null);
      else if(!ev?.repeat)this.bid(0,opts[clamp(this.bidCursor,0,opts.length-1)].suit);
      return true;
    }
    pointer(type,x,y){
      if(type!=='down'||this.finished)return;this.touched();if(!this.humanTurn())return;
      if(this.phase==='play'){const i=this.handIndexAt(this.hands[0].length,x,y);if(i<0)return;if(this.cursor===i||this.legal(0).includes(this.hands[0][i])){this.cursor=i;this.key('Space',true,{repeat:false});}else this.cursor=i;return;}
      this.bidOptions().forEach((o,i)=>{const bx=400+i*125;if(x>=bx&&x<=bx+115&&y>=400&&y<=444)this.bid(0,o.suit);});
    }
    update(dt){
      if(this.finished)return;
      if(this.phase==='trick'||this.phase==='dealEnd'){this.clock+=dt;this.anim=Math.min(1,this.anim+dt*5);this.t-=dt;if(this.t<=0){if(this.phase==='trick')this.collect();else this.afterDeal();}return;}
      if(this.tick(dt))this.aiAct(this.turn,this.turn===0?Math.max(1,this.d):this.d);
    }
    outcome(){return this.scores[0]>this.scores[1]?'player':this.scores[1]>this.scores[0]?'ai':'draw';}
    result(){const o=this.finished&&this.reason!=='temps'?this.outcome():'abandon',score=Math.max(0,Math.round(this.scores[0]))+(o==='player'?3000:o==='draw'?1000:0);
      return {score,rank:rankOf(score,[[4000,'S'],[3600,'A'],[3000,'B'],[500,'C']]),completed:o==='player',outcome:o,
        detail:`${o==='player'?'Victoire':o==='ai'?'Défaite':o==='draw'?'Égalité':'Interrompu'} · Nous ${this.scores[0]} – Eux ${this.scores[1]} · ${Math.min(this.dealNo,BELOTE_RULES.maxDeals)} donne(s) · points de partie, sans mise`};}
    inspect(){return {kind:'belote',phase:this.phase,turn:this.turn,dealNo:this.dealNo,dealer:this.dealer,retourne:this.retourne,trump:this.trump,taker:this.taker,
      hand:this.hands[0].slice(),legal:this.legal(0),cursor:this.cursor,bidCursor:this.bidCursor,bidOptions:this.phase.startsWith('bid')?this.bidOptions().map(o=>o.label):[],
      trick:this.trick.map(t=>({...t})),lastTrick:this.lastTrick&&{winner:this.lastTrick.winner,cards:this.lastTrick.cards.map(t=>t.c)},
      tricks:this.tricks.slice(),cardPts:this.cardPts.slice(),scores:this.scores.slice(),belote:this.belote,auto:this.auto,finished:this.finished};}
    draw(g,W,H){
      const hc=this.env.settings?.highContrast;bg(g,W,H,this.env,'#08141a');
      if(!hc){g.fillStyle='#0b2a2a';g.beginPath();g.ellipse(640,330,330,200,0,0,7);g.fill();}
      text(g,'BELOTE HOLO · MA22',24,30,{size:15,weight:700,color:C.cyan});
      text(g,`Nous ${this.scores[0]}  ·  Eux ${this.scores[1]}`,24,58,{size:20,weight:700,color:C.amber});
      text(g,`Donne ${this.dealNo}/${BELOTE_RULES.maxDeals} · objectif ${BELOTE_RULES.target}`,24,82,{size:13});
      text(g,'Vous + Nord contre Ouest + Est',24,102,{size:12,color:C.dim});
      const tr=this.trump;
      text(g,tr?`Atout ${SUIT[tr].sym} ${SUIT[tr].name}`:'Atout : à prendre',1256,30,{size:16,weight:700,align:'right',color:tr?SUIT[tr].col:C.paper});
      if(this.taker!=null)text(g,`Preneur : ${SEATS[this.taker]} (${this.taker%2?'Eux':'Nous'})`,1256,54,{size:13,align:'right'});
      text(g,`Plis Nous ${this.tricks[0]} (${this.cardPts[0]} pts) · Eux ${this.tricks[1]} (${this.cardPts[1]} pts)`,1256,76,{size:12,align:'right',color:C.dim});
      if(this.belote!=null)text(g,`Belote-rebelote : ${this.belote?'Eux':'Nous'} +20`,1256,96,{size:12,align:'right',color:C.amber});
      this.drawSeats(g,this.hands.map(h=>h.length),SEATS,p=>({col:p===2?C.cyan:C.magenta,tag:p===this.dealer?'donneur':this.taker===p?'preneur':''}));
      if(this.phase.startsWith('bid')){
        drawCard(g,605,250,70,100,bFace(this.retourne),{hl:true,hc});text(g,'retourne',640,368,{align:'center',size:12,color:C.dim});
        this.bids.slice(-4).forEach((b,i)=>text(g,`${SEATS[b.p]} : ${b.suit?'prend '+SUIT[b.suit].sym:'passe'}`,900,200+i*18,{size:12,color:C.dim}));
        if(this.turn===0){const opts=this.bidOptions();text(g,this.phase==='bid1'?'Premier tour : prendre la retourne ?':'Second tour : nommer une couleur ?',640,392,{align:'center',size:14,weight:700});
          opts.forEach((o,i)=>{const bx=400+i*125,sel=this.bidCursor===i;g.fillStyle=sel?C.amber:C.panel;g.fillRect(bx,400,115,44);g.strokeStyle=C.amber;g.lineWidth=2;g.strokeRect(bx,400,115,44);
            text(g,o.label,bx+57,427,{align:'center',size:12,weight:700,color:sel?C.ink:(o.suit?SUIT[o.suit].col:C.paper)});});}
        else text(g,`${SEATS[this.turn]} réfléchit…`,640,420,{align:'center',size:14,color:C.dim});
      }else this.drawTrick(g,this.showLast&&this.lastTrick&&!this.trick.length?this.lastTrick.cards:this.trick,bFace);
      if(this.lastTrick){text(g,`Dernier pli → ${SEATS[this.lastTrick.winner]} (${this.lastTrick.pts} pts) :`,24,140,{size:12,color:C.dim});
        text(g,this.lastTrick.cards.map(t=>B_LABEL[t.c[0]]+SUIT[t.c[1]].sym).join(' '),24,160,{size:14});}
      this.history.slice(-4).forEach((h,i)=>text(g,`D${h.deal} : ${h.blank?'blanche':`${h.scores[0]} / ${h.scores[1]}${h.capot!=null?' capot':h.made?'':' chute'}`}`,24,200+i*17,{size:12,color:C.dim}));
      this.drawLog(g);
      const legal=this.phase==='play'&&this.turn===0?this.legal(0):null;
      this.drawHand(g,this.hands[0],bFace,legal);
      if(this.phase==='play'&&this.turn===0)text(g,this.auto?'Pilote auto…':'À vous : cartes jouables surlignées',640,532,{align:'center',size:13,weight:700,color:this.auto?C.dim:C.amber});
      text(g,'← → carte · Espace/Entrée jouer · D dernier pli / passer (enchères) · ↑ ↓ enchère · souris : cliquer',640,712,{align:'center',size:12,color:C.dim});
    }
  }

  // =====================================================================
  // MA23 — Tarot des Relais (A = atout 1..21, E0 = Excuse, S/H/D/C 1..14 : 11 V, 12 C, 13 D, 14 R)
  const T_DECK=Object.freeze([...Array.from({length:21},(_,i)=>'A'+(i+1)),'E0',...'SHDC'.split('').flatMap(s=>Array.from({length:14},(_,i)=>s+(i+1)))]);
  const T_CONTRACTS=Object.freeze([{id:'petite',name:'Petite',mult:1,value:33},{id:'garde',name:'Garde',mult:2,value:42},{id:'sans',name:'Garde sans',mult:4,value:52},{id:'contre',name:'Garde contre',mult:6,value:60}]);
  const TAROT_RULES=Object.freeze({deals:4,chien:6,total:91,targets:[56,51,41,36],petitBonus:10});
  const tNum=c=>+c.slice(1);
  const isBout=c=>c==='A1'||c==='A21'||c==='E0';
  function tCardPoints(c){if(isBout(c))return 4.5;if(c[0]==='A')return .5;const r=tNum(c);return r===14?4.5:r===13?3.5:r===12?2.5:r===11?1.5:.5;}
  function tCountPoints(cards){return cards.reduce((s,c)=>s+tCardPoints(c),0);}
  function tContractTarget(bouts){return TAROT_RULES.targets[clamp(bouts|0,0,3)];}
  function tLed(trick){const t=trick.find(t=>t.c!=='E0');return t?t.c[0]:null;}
  // Excuse toujours jouable ; fournir ; sinon couper ; toujours monter à l'atout si possible.
  function tLegal(hand,trick){
    const led=tLed(trick);if(!led)return hand.slice();
    const ex=hand.filter(c=>c==='E0'),trumps=hand.filter(c=>c[0]==='A');
    const hi=Math.max(0,...trick.filter(t=>t.c[0]==='A').map(t=>tNum(t.c))),over=trumps.filter(c=>tNum(c)>hi);
    if(led!=='A'){const f=hand.filter(c=>c[0]===led);if(f.length)return [...f,...ex];}
    if(trumps.length)return [...(over.length?over:trumps),...ex];
    return hand.slice();
  }
  function tTrickWinner(trick){const led=tLed(trick);if(!led)return trick[0].p;let best=null,bv=-2;
    for(const t of trick){if(t.c==='E0')continue;const v=t.c[0]==='A'?100+tNum(t.c):t.c[0]===led?tNum(t.c):-1;if(v>bv){bv=v;best=t.p;}}return best;}
  function tEcartValid(ecart,hand){
    if(ecart.length!==TAROT_RULES.chien||new Set(ecart).size!==ecart.length||!ecart.every(c=>hand.includes(c)))return false;
    if(ecart.some(c=>isBout(c)||(c[0]!=='A'&&tNum(c)===14)))return false;
    const plain=hand.filter(c=>c[0]!=='A'&&c!=='E0'&&tNum(c)!==14).length;
    return ecart.filter(c=>c[0]==='A').length<=Math.max(0,TAROT_RULES.chien-plain);
  }
  // Score d'une donne (points de partie) : (25 + écart) × multiplicateur, + petit au bout ×10×mult, payé par chaque défenseur.
  function tScoreDeal({contract,points,bouts,petit=0}){
    const mult=T_CONTRACTS[contract].mult,target=tContractTarget(bouts),diff=points-target,made=diff>=0;
    const unit=(25+Math.round(Math.abs(diff)))*(made?1:-1)*mult+petit*TAROT_RULES.petitBonus*mult;
    return {made,target,diff,unit,taker:unit*3,defender:-unit};
  }
  function tSort(hand){const so=c=>c==='E0'?0:c[0]==='A'?1:2+'SHCD'.indexOf(c[0]);return hand.slice().sort((a,b)=>so(a)-so(b)||tNum(a)-tNum(b));}
  function tHandValue(hand){
    const tr=hand.filter(c=>c[0]==='A').map(tNum);let v=tr.length*2+tr.filter(n=>n>=16&&n<21).length;
    if(tr.includes(21))v+=10;if(hand.includes('E0'))v+=8;if(tr.includes(1))v+=tr.length>=6?8:tr.length>=5?5:0;
    for(const s of 'SHDC'){const cs=hand.filter(c=>c[0]===s).map(tNum);
      if(cs.includes(14))v+=cs.includes(13)?10:6;else if(cs.includes(13))v+=3;if(cs.includes(12))v+=1;
      if(cs.length>=5)v+=(cs.length-4)*2;if(!cs.length)v+=3;else if(cs.length===1)v+=1;}
    return v;
  }
  // Enchère IA : index de contrat (> current) ou -1 pour passer.
  function tChooseBid(hand,current,level){const v=tHandValue(hand)+[-4,0,1,1][level];let want=-1;T_CONTRACTS.forEach((c,i)=>{if(v>=c.value)want=i;});return want>current?want:-1;}
  function tChooseEcart(hand){
    const len=s=>hand.filter(c=>c[0]===s).length;
    let cand=hand.filter(c=>c[0]!=='A'&&c!=='E0'&&tNum(c)!==14)
      .sort((a,b)=>len(a[0])-len(b[0])||tCardPoints(b)-tCardPoints(a)||tNum(b)-tNum(a));
    if(cand.length<6)cand=cand.concat(hand.filter(c=>c[0]==='A'&&!isBout(c)).sort((a,b)=>tNum(a)-tNum(b)));
    return cand.slice(0,6);
  }
  function tChooseCard({hand,trick,seat,taker,played},level,r){
    const legal=tLegal(hand,trick);if(legal.length===1)return legal[0];
    if(level===0&&r&&r()<.35)return legal[Math.floor(r()*legal.length)];
    if(legal.includes('E0')&&hand.length<=2)return 'E0';
    const rank=c=>c==='E0'?-1:c[0]==='A'?100+tNum(c):tNum(c),pts=tCardPoints;
    const seen=new Set([...(level>=2?played:[]),...hand]),unseen=T_DECK.filter(c=>!seen.has(c));
    const master=c=>!unseen.some(u=>(c[0]==='A'?u[0]==='A':u[0]===c[0])&&tNum(u)>tNum(c));
    const nonEx=legal.filter(c=>c!=='E0'),lowest=l=>l.slice().sort((a,b)=>pts(a)-pts(b)||rank(a)-rank(b))[0];
    const len=s=>hand.filter(c=>c[0]===s).length;
    const discard=()=>{const c=lowest(nonEx.length?nonEx:legal);return legal.includes('E0')&&pts(c)>=2.5?'E0':c;};
    if(!trick.length){
      const trumps=nonEx.filter(c=>c[0]==='A');
      if(seat===taker&&trumps.length>=6&&level>=1){const t=trumps.filter(c=>c!=='A1');if(t.length)return t.sort((a,b)=>rank(b)-rank(a))[0];}
      const heads=nonEx.filter(c=>c[0]!=='A'&&master(c)&&pts(c)>=3.5);if(heads.length&&level>=1)return heads.sort((a,b)=>pts(b)-pts(a))[0];
      const plain=nonEx.filter(c=>c[0]!=='A');if(plain.length)return plain.slice().sort((a,b)=>len(b[0])-len(a[0])||pts(a)-pts(b)||rank(a)-rank(b))[0];
      const t=nonEx.filter(c=>c!=='A1');return lowest(t.length?t:legal);
    }
    const win=tTrickWinner(trick),last=trick.length===3,takerPlayed=trick.some(t=>t.p===taker);
    if(seat!==taker&&win!==taker){
      const wc=trick.find(t=>t.p===win).c;
      if(last||takerPlayed||master(wc)){if(nonEx.includes('A1'))return 'A1';return nonEx.slice().sort((a,b)=>pts(b)-pts(a)||rank(a)-rank(b))[0]||legal[0];}
      return discard();
    }
    const wins=nonEx.filter(c=>tTrickWinner([...trick,{p:seat,c}])===seat);
    if(wins.length){if(last)return wins.includes('A1')?'A1':lowest(wins);const m=wins.filter(master);if(m.length)return lowest(m);
      if(tCountPoints(trick.map(t=>t.c))>=3.5)return lowest(wins);}
    return discard();
  }
  function tDeal(seed,dealNo){const deck=shuffle(T_DECK,rng(`${seed}|tarot|${dealNo}`));return {hands:[0,1,2,3].map(p=>deck.slice(p*18,p*18+18)),chien:deck.slice(72)};}
  const T_LABEL={11:'V',12:'C',13:'D',14:'R'};
  const tFace=c=>c==='E0'?{top:'★',sym:'Exc',big:'★',col:C.paper}:c[0]==='A'?{top:String(tNum(c)),sym:'✦',big:String(tNum(c)),col:C.paper}:{top:T_LABEL[tNum(c)]||String(tNum(c)),sym:SUIT[c[0]].sym,col:SUIT[c[0]].col};
  const T_NAMES=['Vous','Lou (O)','Nadia (N)','Ruben (E)'];

  class TarotGame extends TableBase{
    constructor(env){super(env,'tarot');this.scores=[0,0,0,0];this.dealNo=0;this.dealer=3;this.history=[];this.newDeal();}
    newDeal(){
      this.dealNo++;this.dealer=(this.dealer+1)%4;const d=tDeal(this.env.seed,this.dealNo);
      Object.assign(this,{hands:d.hands,chien:d.chien,phase:'bid',turn:(this.dealer+1)%4,bidsDone:0,bids:[],contract:-1,taker:null,ecart:[],sel:[],
        trick:[],lastTrick:null,piles:[[],[]],adj:[0,0],played:[],tricksN:0,petit:0,cursor:0,bidCursor:0,wait:.8});
      this.hands[0]=tSort(this.hands[0]);this.say(`Donne ${this.dealNo}/${TAROT_RULES.deals} · donneur ${T_NAMES[this.dealer]}`);
    }
    humanTurn(){return ((this.phase==='bid'||this.phase==='play')&&this.turn===0)||(this.phase==='ecart'&&this.taker===0);}
    bidOptions(){return [{c:-1,label:'Passer'},...T_CONTRACTS.map((c,i)=>({c:i,label:c.name})).filter(o=>o.c>this.contract)];}
    bid(seat,c){
      this.bids.push({p:seat,c});if(c>this.contract){this.contract=c;this.taker=seat;this.say(`${T_NAMES[seat]} : ${T_CONTRACTS[c].name}.`);}else this.say(`${T_NAMES[seat]} passe.`);
      this.bidsDone++;this.turn=(seat+1)%4;this.bidCursor=0;if(this.turn===0)this.idle=0;
      if(this.bidsDone<4)return;
      if(this.taker==null){this.say('Tous passent : donne blanche.');this.history.push({deal:this.dealNo,blank:true});this.phase='dealEnd';this.t=1.8;return;}
      const ct=T_CONTRACTS[this.contract].id;
      if(ct==='petite'||ct==='garde'){this.phase='chien';this.t=1.8;this.say('Le chien est retourné.');}
      else{(ct==='sans'?this.piles[1]:this.piles[0]).push(...this.chien);this.say(ct==='sans'?'Chien au preneur, non montré.':'Chien à la défense.');this.startPlay();}
    }
    takeChien(){this.hands[this.taker].push(...this.chien);if(this.taker===0){this.hands[0]=tSort(this.hands[0]);this.phase='ecart';this.sel=[];this.cursor=0;this.idle=0;}
      else this.doEcart(this.taker,tChooseEcart(this.hands[this.taker]));}
    doEcart(seat,cards){const h=this.hands[seat];for(const c of cards)h.splice(h.indexOf(c),1);this.ecart=cards.slice();this.piles[1].push(...cards);this.say(`${T_NAMES[seat]} fait son écart.`);this.startPlay();}
    startPlay(){this.phase='play';this.turn=(this.dealer+1)%4;this.cursor=0;this.sel=[];this.wait=1;if(this.turn===0)this.idle=0;}
    camp(p){return p===this.taker?1:0;}
    legal(seat=0){return this.phase==='play'?tLegal(this.hands[seat],this.trick):[];}
    play(seat,card){
      const h=this.hands[seat];h.splice(h.indexOf(card),1);this.trick.push({p:seat,c:card});this.played.push(card);this.anim=0;
      if(this.trick.length===4){this.phase='trick';this.t=this.env.settings?.reduceMotion?1.1:.9;}else{this.turn=(seat+1)%4;if(this.turn===0)this.idle=0;}
      this.cursor=Math.min(this.cursor,Math.max(0,this.hands[0].length-1));
    }
    collect(){
      const w=tTrickWinner(this.trick),wc=this.camp(w),lastTrick=!this.hands[0].length;this.tricksN++;
      for(const t of this.trick){
        if(t.c==='E0'&&this.camp(t.p)!==wc&&!lastTrick){this.piles[this.camp(t.p)].push('E0');this.adj[this.camp(t.p)]-=.5;this.adj[wc]+=.5;}
        else this.piles[wc].push(t.c);}
      if(lastTrick&&this.trick.some(t=>t.c==='A1')){this.petit=wc===1?1:-1;this.say(`Petit au bout pour ${wc?'le preneur':'la défense'} !`);}
      this.lastTrick={cards:this.trick,winner:w};this.trick=[];
      if(lastTrick){this.endDeal();return;}
      this.phase='play';this.turn=w;this.wait=this.delay();if(w===0)this.idle=0;
    }
    endDeal(){
      const pile=this.piles[1],points=tCountPoints(pile)+this.adj[1],bouts=pile.filter(isBout).length;
      const s=tScoreDeal({contract:this.contract,points,bouts,petit:this.petit});
      for(let p=0;p<4;p++)this.scores[p]+=p===this.taker?s.taker:s.defender;
      this.history.push({deal:this.dealNo,taker:this.taker,contract:this.contract,points,bouts,made:s.made,taker_pts:s.taker});
      this.say(`${T_NAMES[this.taker]} (${T_CONTRACTS[this.contract].name}) : ${points} pts, ${bouts} bout(s), il fallait ${s.target} → ${s.made?'fait':'chuté'} (${s.taker>0?'+':''}${s.taker}).`);
      this.phase='dealEnd';this.t=2.8;
    }
    afterDeal(){if(this.dealNo>=TAROT_RULES.deals){this.phase='over';this.finished=true;return;}this.newDeal();}
    view(seat){return {hand:this.hands[seat],trick:this.trick,seat,taker:this.taker,played:this.played};}
    aiAct(seat,level){
      if(this.phase==='play')this.play(seat,tChooseCard(this.view(seat),level,this.r));
      else if(this.phase==='bid')this.bid(seat,tChooseBid(this.hands[seat],this.contract,level));
      else if(this.phase==='ecart')this.doEcart(0,tChooseEcart(this.hands[0]));
    }
    hint(){
      if(this.phase==='play')return {card:this.hands[0].indexOf(tChooseCard(this.view(0),2,null))};
      if(this.phase==='ecart'){const e=tChooseEcart(this.hands[0]);return {ecart:e.map(c=>this.hands[0].indexOf(c)),selected:this.sel.map(c=>this.hands[0].indexOf(c))};}
      const c=tChooseBid(this.hands[0],this.contract,2);return {bid:this.bidOptions().findIndex(o=>o.c===c)};
    }
    toggleSel(i){const c=this.hands[0][i];if(!c)return;
      if(this.sel.includes(c))this.sel=this.sel.filter(x=>x!==c);
      else if(this.sel.length>=6)this.say('Écart complet : 6 cartes.');
      else if(isBout(c)||(c[0]!=='A'&&tNum(c)===14))this.say('Interdit à l’écart : rois et bouts.');
      else if(c[0]==='A'&&this.sel.filter(x=>x[0]==='A').length+1>TAROT_RULES.chien-this.hands[0].filter(x=>x[0]!=='A'&&x!=='E0'&&tNum(x)!==14).length)this.say('Atout à l’écart seulement si nécessaire.');
      else this.sel.push(c);}
    key(code,down,ev){
      const nav=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter','KeyD','KeyF'];
      if(!down)return nav.includes(code);if(!nav.includes(code))return false;
      this.touched();if(this.finished||!this.humanTurn())return true;
      const n=this.hands[0].length;
      if(this.phase==='play'||this.phase==='ecart'){
        if(code==='ArrowLeft')this.cursor=(this.cursor+n-1)%n;else if(code==='ArrowRight')this.cursor=(this.cursor+1)%n;
        else if(ev?.repeat)return true;
        else if(this.phase==='ecart'){
          if(code==='Space')this.toggleSel(this.cursor);else if(code==='KeyD')this.sel=[];
          else if(code==='KeyF'||code==='Enter'){if(tEcartValid(this.sel,this.hands[0]))this.doEcart(0,this.sel);else this.say('Choisir 6 cartes valides (Espace), puis F.');}}
        else if(code==='KeyD')this.showLast=!this.showLast;
        else if(code==='Space'||code==='Enter'){const c=this.hands[0][this.cursor];if(this.legal(0).includes(c))this.play(0,c);else this.say('Carte non jouable : fournir, couper ou monter à l’atout.');}
        return true;}
      const opts=this.bidOptions();
      if(code==='ArrowLeft'||code==='ArrowUp')this.bidCursor=(this.bidCursor+opts.length-1)%opts.length;
      else if(code==='ArrowRight'||code==='ArrowDown')this.bidCursor=(this.bidCursor+1)%opts.length;
      else if(ev?.repeat)return true;
      else if(code==='KeyD')this.bid(0,-1);
      else if(code==='Space'||code==='Enter')this.bid(0,opts[clamp(this.bidCursor,0,opts.length-1)].c);
      return true;
    }
    pointer(type,x,y){
      if(type!=='down'||this.finished)return;this.touched();if(!this.humanTurn())return;
      if(this.phase==='ecart'&&x>=1080&&y>=470&&y<=514)return this.key('KeyF',true,{repeat:false});
      if(this.phase==='play'||this.phase==='ecart'){const i=this.handIndexAt(this.hands[0].length,x,y);if(i<0)return;
        if(this.phase==='ecart'){this.cursor=i;this.toggleSel(i);return;}
        if(this.cursor===i||this.legal(0).includes(this.hands[0][i])){this.cursor=i;this.key('Space',true,{repeat:false});}else this.cursor=i;return;}
      this.bidOptions().forEach((o,i)=>{const bx=360+i*125;if(x>=bx&&x<=bx+115&&y>=400&&y<=444)this.bid(0,o.c);});
    }
    update(dt){
      if(this.finished)return;
      if(['trick','dealEnd','chien'].includes(this.phase)){this.clock+=dt;this.anim=Math.min(1,this.anim+dt*5);this.t-=dt;
        if(this.t<=0){if(this.phase==='trick')this.collect();else if(this.phase==='chien')this.takeChien();else this.afterDeal();}return;}
      if(this.tick(dt))this.aiAct(this.phase==='ecart'?0:this.turn,this.phase==='ecart'||this.turn===0?Math.max(1,this.d):this.d);
    }
    standing(){return [0,1,2,3].sort((a,b)=>this.scores[b]-this.scores[a]||a-b);}
    result(){const st=this.standing(),first=this.scores[0]>Math.max(...this.scores.slice(1)),place=1+this.scores.slice(1).filter(s=>s>this.scores[0]).length;
      const done=this.finished&&this.reason!=='temps',score=Math.max(0,Math.round(1000+this.scores[0]))+(done&&first?2000:0);
      return {score,rank:rankOf(score,[[3800,'S'],[3400,'A'],[3000,'B'],[900,'C']]),completed:done&&first,outcome:done?(first?'player':'ai'):'abandon',
        detail:`${done?(place===1?(first?'1re place':'1re place ex æquo'):`${place}e place`):'Interrompu'} · ${st.map(p=>`${T_NAMES[p]} ${this.scores[p]}`).join(' · ')} · ${Math.min(this.dealNo,TAROT_RULES.deals)} donne(s), points de partie sans mise`};}
    inspect(){return {kind:'tarot',phase:this.phase,turn:this.turn,dealNo:this.dealNo,dealer:this.dealer,contract:this.contract>=0?T_CONTRACTS[this.contract].id:null,taker:this.taker,
      hand:this.hands[0].slice(),legal:this.legal(0),cursor:this.cursor,bidCursor:this.bidCursor,selected:this.sel.slice(),bidOptions:this.phase==='bid'?this.bidOptions().map(o=>o.label):[],
      trick:this.trick.map(t=>({...t})),lastTrick:this.lastTrick&&{winner:this.lastTrick.winner,cards:this.lastTrick.cards.map(t=>t.c)},
      takerPoints:tCountPoints(this.piles[1])+this.adj[1],scores:this.scores.slice(),auto:this.auto,finished:this.finished};}
    draw(g,W,H){
      const hc=this.env.settings?.highContrast;bg(g,W,H,this.env,'#0d1016');
      if(!hc){g.fillStyle='#22122a';g.beginPath();g.ellipse(640,330,330,200,0,0,7);g.fill();}
      text(g,'TAROT DES RELAIS · MA23',24,30,{size:15,weight:700,color:C.magenta});
      text(g,`Donne ${this.dealNo}/${TAROT_RULES.deals} · points de partie`,24,52,{size:13});
      this.standing().forEach((p,i)=>text(g,`${i+1}. ${T_NAMES[p]} ${this.scores[p]}`,24,76+i*18,{size:14,weight:p===0?700:400,color:p===0?C.amber:C.paper}));
      if(this.taker!=null){const ct=T_CONTRACTS[this.contract];text(g,`${ct.name} ×${ct.mult} · ${T_NAMES[this.taker]}`,1256,30,{size:16,weight:700,align:'right',color:C.amber});
        if(this.phase!=='bid'&&this.phase!=='chien'){const pts=tCountPoints(this.piles[1])+this.adj[1],b=this.piles[1].filter(isBout).length;
          text(g,`Preneur : ${pts} pts · ${b} bout(s) · cible ${tContractTarget(b)}`,1256,54,{size:13,align:'right'});}}
      text(g,'Bouts : 21, Petit (1), Excuse · cibles 56/51/41/36',1256,76,{size:11,align:'right',color:C.dim});
      this.drawSeats(g,this.hands.map(h=>h.length),T_NAMES,p=>({col:p===this.taker?C.amber:C.magenta,tag:p===this.dealer?'donneur':p===this.taker?'preneur':''}));
      if(this.phase==='bid'){
        this.bids.forEach((b,i)=>text(g,`${T_NAMES[b.p]} : ${b.c>=0?T_CONTRACTS[b.c].name:'passe'}`,900,200+i*18,{size:12,color:C.dim}));
        if(this.turn===0){text(g,'Votre enchère :',640,392,{align:'center',size:14,weight:700});
          this.bidOptions().forEach((o,i)=>{const bx=360+i*125,sel=this.bidCursor===i;g.fillStyle=sel?C.amber:C.panel;g.fillRect(bx,400,115,44);g.strokeStyle=C.amber;g.lineWidth=2;g.strokeRect(bx,400,115,44);
            text(g,o.label,bx+57,427,{align:'center',size:12,weight:700,color:sel?C.ink:C.paper});});
          text(g,`Force estimée de la main : ${tHandValue(this.hands[0])} (${T_CONTRACTS.map(c=>c.name+' '+c.value).join(' · ')})`,640,470,{align:'center',size:12,color:C.dim});}
        else text(g,`${T_NAMES[this.turn]} réfléchit…`,640,420,{align:'center',size:14,color:C.dim});
      }else if(this.phase==='chien'){this.chien.forEach((c,i)=>drawCard(g,420+i*75,250,70,100,tFace(c),{hc}));text(g,'Chien',640,240,{align:'center',size:14,weight:700});}
      else if(this.phase==='ecart'){text(g,`Écart : ${this.sel.length}/6 (ni roi ni bout) · Espace choisir · F valider`,640,300,{align:'center',size:15,weight:700,color:C.amber});
        g.fillStyle=this.sel.length===6?C.amber:C.panel;g.fillRect(1080,470,170,44);g.strokeStyle=C.amber;g.strokeRect(1080,470,170,44);text(g,'VALIDER (F)',1165,497,{align:'center',weight:700,color:this.sel.length===6?C.ink:C.amber});}
      else this.drawTrick(g,this.showLast&&this.lastTrick&&!this.trick.length?this.lastTrick.cards:this.trick,tFace);
      if(this.lastTrick){text(g,`Dernier pli → ${T_NAMES[this.lastTrick.winner]} :`,24,170,{size:12,color:C.dim});
        text(g,this.lastTrick.cards.map(t=>{const f=tFace(t.c);return t.c==='E0'?'Exc':t.c[0]==='A'?f.top+'✦':f.top+f.sym;}).join(' '),24,190,{size:14});}
      this.history.slice(-4).forEach((h,i)=>text(g,`D${h.deal} : ${h.blank?'blanche':`${T_NAMES[h.taker]} ${h.made?'fait':'chute'} ${h.taker_pts>0?'+':''}${h.taker_pts}`}`,24,225+i*17,{size:12,color:C.dim}));
      this.drawLog(g);
      const legal=this.phase==='play'&&this.turn===0?this.legal(0):null;
      this.drawHand(g,this.hands[0],tFace,legal,this.phase==='ecart'?this.sel:null);
      if(this.phase==='play'&&this.turn===0)text(g,this.auto?'Pilote auto…':'À vous : cartes jouables surlignées',640,532,{align:'center',size:13,weight:700,color:this.auto?C.dim:C.amber});
      text(g,'← → carte · Espace/Entrée jouer · ↑ ↓ enchère · D passer / dernier pli · F valider l’écart · souris : cliquer',640,712,{align:'center',size:12,color:C.dim});
    }
  }

  // =====================================================================
  // LO03 — Table Nova : « Nova » (retournement 8×8) et « Quatre Phares » (alignement 7×6 à gravité). 1 = vous, 2 = IA.
  const DIRS=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  function novaInit(){const b=new Array(64).fill(0);b[27]=2;b[36]=2;b[28]=1;b[35]=1;return b;}
  function novaFlips(b,i,who){if(b[i])return [];const x=i%8,y=i>>3,opp=3-who,out=[];
    for(const [dx,dy] of DIRS){let cx=x+dx,cy=y+dy;const line=[];while(cx>=0&&cx<8&&cy>=0&&cy<8&&b[cy*8+cx]===opp){line.push(cy*8+cx);cx+=dx;cy+=dy;}
      if(line.length&&cx>=0&&cx<8&&cy>=0&&cy<8&&b[cy*8+cx]===who)out.push(...line);}
    return out;}
  function novaMoves(b,who){const m=[];for(let i=0;i<64;i++)if(!b[i]&&novaFlips(b,i,who).length)m.push(i);return m;}
  function novaPlay(b,i,who){const f=novaFlips(b,i,who);if(!f.length)return null;const n=b.slice();n[i]=who;for(const k of f)n[k]=who;return n;}
  function novaCount(b){let p=0,a=0;for(const v of b){if(v===1)p++;else if(v===2)a++;}return {player:p,ai:a};}
  const NOVA_ROW=[[100,-20,10,5,5,10,-20,100],[-20,-50,-2,-2,-2,-2,-50,-20],[10,-2,1,1,1,1,-2,10],[5,-2,1,0,0,1,-2,5]];
  const NOVA_W=Array.from({length:64},(_,i)=>NOVA_ROW[Math.min(i>>3,7-(i>>3))][i%8]);
  function novaEval(b,who){const opp=3-who,mw=novaMoves(b,who).length,mo=novaMoves(b,opp).length;
    if(!mw&&!mo){const c=novaCount(b),d=who===1?c.player-c.ai:c.ai-c.player;return d*10000;}
    let s=0;for(let i=0;i<64;i++)if(b[i]===who)s+=NOVA_W[i];else if(b[i]===opp)s-=NOVA_W[i];return s+(mw-mo)*6;}
  function novaSearch(b,who,depth,alpha,beta){
    if(depth<=0)return novaEval(b,who);const moves=novaMoves(b,who);
    if(!moves.length){if(!novaMoves(b,3-who).length)return novaEval(b,who);return -novaSearch(b,3-who,depth-1,-beta,-alpha);}
    let best=-Infinity;for(const m of moves){const v=-novaSearch(novaPlay(b,m,who),3-who,depth-1,-beta,-alpha);if(v>best)best=v;if(v>alpha)alpha=v;if(alpha>=beta)break;}return best;}
  function novaBest(b,who,depth,r){let best=[],bv=-Infinity;for(const m of novaMoves(b,who)){const v=-novaSearch(novaPlay(b,m,who),3-who,depth-1,-Infinity,Infinity);if(v>bv){bv=v;best=[m];}else if(v===bv)best.push(m);}
    return best.length?best[r?Math.floor(r()*best.length):0]:-1;}
  const PH_W=7,PH_H=6,PH_ORDER=[3,2,4,1,5,0,6];
  const PH_LINES=(()=>{const L=[];for(let r=0;r<PH_H;r++)for(let c=0;c<PH_W;c++)for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){const cells=[];
    for(let k=0;k<4;k++){const rr=r+dr*k,cc=c+dc*k;if(rr<0||rr>=PH_H||cc<0||cc>=PH_W)break;cells.push(rr*PH_W+cc);}if(cells.length===4)L.push(cells);}return L;})();
  function pharesRow(b,col){for(let r=PH_H-1;r>=0;r--)if(!b[r*PH_W+col])return r;return -1;}
  function pharesDrop(b,col,who){const r=pharesRow(b,col);if(col<0||col>=PH_W||r<0)return null;const n=b.slice();n[r*PH_W+col]=who;return n;}
  function pharesWinner(b){for(const l of PH_LINES){const v=b[l[0]];if(v&&v===b[l[1]]&&v===b[l[2]]&&v===b[l[3]])return {who:v,line:l};}return b.every(Boolean)?{who:-1,line:null}:null;}
  function pharesEval(b,who){let s=0;const opp=3-who;
    for(const l of PH_LINES){let m=0,o=0;for(const i of l){if(b[i]===who)m++;else if(b[i]===opp)o++;}
      if(m&&o)continue;if(m===3)s+=50;else if(m===2)s+=6;else if(o===3)s-=60;else if(o===2)s-=6;}
    for(let r=0;r<PH_H;r++){if(b[r*PH_W+3]===who)s+=4;else if(b[r*PH_W+3]===opp)s-=4;}return s;}
  function pharesSearch(b,who,depth,alpha,beta){
    const w=pharesWinner(b);if(w)return w.who===-1?0:(w.who===who?1:-1)*(100000+depth);if(depth<=0)return pharesEval(b,who);
    let best=-Infinity;for(const c of PH_ORDER){const n=pharesDrop(b,c,who);if(!n)continue;const v=-pharesSearch(n,3-who,depth-1,-beta,-alpha);if(v>best)best=v;if(v>alpha)alpha=v;if(alpha>=beta)break;}return best;}
  function pharesBest(b,who,depth,r){let best=[],bv=-Infinity;for(const c of PH_ORDER){const n=pharesDrop(b,c,who);if(!n)continue;const v=-pharesSearch(n,3-who,depth-1,-Infinity,Infinity);if(v>bv){bv=v;best=[c];}else if(v===bv)best.push(c);}
    return best.length?best[r?Math.floor(r()*best.length):0]:-1;}
  const NOVA_RULES=Object.freeze({novaDepth:[1,2,3,4],pharesDepth:[2,4,5,7],slip:[.35,.12,.04,0]});
  const NB={x:400,y:80,s:66},PB={x:395,y:130,s:70};

  class TableNovaGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);this.r=rng(env.seed+'|table-nova');this.jeu=env.options?.jeu==='phares'?'phares':'nova';
      this.board=this.jeu==='nova'?novaInit():new Array(PH_W*PH_H).fill(0);this.turn=1;this.cx=this.jeu==='nova'?2:3;this.cy=3;this.moves=0;this.wait=.5;
      this.idle=0;this.auto=false;this.finished=false;this.reason='';this.endT=0;this.clock=0;this.last=-1;this.anim=1;this.winLine=null;this.passes=0;
      this.msg=this.jeu==='nova'?'Nova : encadrez les jetons adverses pour les retourner.':'Quatre Phares : alignez 4 phares avant l’IA.';}
    legalMoves(who=this.turn){return this.jeu==='nova'?novaMoves(this.board,who):PH_ORDER.filter(c=>pharesRow(this.board,c)>=0).sort((a,b)=>a-b);}
    over(){if(this.jeu==='nova')return !novaMoves(this.board,1).length&&!novaMoves(this.board,2).length;return !!pharesWinner(this.board);}
    apply(m){
      if(this.jeu==='nova'){const n=novaPlay(this.board,m,this.turn);if(!n)return false;this.board=n;}
      else{const n=pharesDrop(this.board,m,this.turn);if(!n)return false;this.last=pharesRow(this.board,m)*PH_W+m;this.board=n;}
      if(this.jeu==='nova')this.last=m;this.moves++;this.anim=0;this.turn=3-this.turn;
      if(this.over()){const w=this.jeu==='phares'?pharesWinner(this.board):null;this.winLine=w?.line||null;this.endT=1.6;this.msg=this.verdict();return true;}
      if(this.jeu==='nova'&&!novaMoves(this.board,this.turn).length){this.msg=`${this.turn===1?'Vous passez':'L’IA passe'} : aucun coup possible.`;this.turn=3-this.turn;}
      if(this.turn===2)this.wait=[.7,.6,.55,.5][this.d];else this.idle=0;
      return true;}
    aiMove(who,level){const moves=this.legalMoves(who);if(!moves.length)return -1;
      if(this.r()<NOVA_RULES.slip[level])return moves[Math.floor(this.r()*moves.length)];
      return this.jeu==='nova'?novaBest(this.board,who,NOVA_RULES.novaDepth[level],this.r):pharesBest(this.board,who,NOVA_RULES.pharesDepth[level],this.r);}
    verdict(){const o=this.outcome();return o==='player'?'Victoire !':o==='ai'?'L’IA l’emporte.':'Égalité.';}
    outcome(){if(this.jeu==='nova'){const c=novaCount(this.board);return c.player>c.ai?'player':c.ai>c.player?'ai':'draw';}
      const w=pharesWinner(this.board);return !w||w.who===-1?'draw':w.who===1?'player':'ai';}
    cursorMove(){return this.jeu==='nova'?this.cy*8+this.cx:this.cx;}
    key(code,down,ev){
      const nav=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter'];
      if(!down)return nav.includes(code);if(!nav.includes(code))return false;
      this.idle=0;if(this.auto){this.auto=false;this.msg='Vous reprenez la main.';}
      if(this.finished||this.endT>0)return true;
      const n=this.jeu==='nova'?8:PH_W;
      if(code==='ArrowLeft')this.cx=(this.cx+n-1)%n;else if(code==='ArrowRight')this.cx=(this.cx+1)%n;
      else if(code==='ArrowUp'){if(this.jeu==='nova')this.cy=(this.cy+7)%8;}else if(code==='ArrowDown'){if(this.jeu==='nova')this.cy=(this.cy+1)%8;}
      else if(!ev?.repeat&&this.turn===1){const m=this.cursorMove();if(this.legalMoves(1).includes(m))this.apply(m);else this.msg=this.jeu==='nova'?'Case non jouable : il faut encadrer au moins un jeton.':'Colonne pleine.';}
      return true;}
    pointer(type,x,y){
      if(this.finished||this.endT>0)return;
      if(this.jeu==='nova'){const cx=Math.floor((x-NB.x)/NB.s),cy=Math.floor((y-NB.y)/NB.s);if(cx<0||cx>7||cy<0||cy>7)return;this.cx=cx;this.cy=cy;}
      else{const cx=Math.floor((x-PB.x)/PB.s);if(cx<0||cx>=PH_W||y<PB.y-60||y>PB.y+PH_H*PB.s)return;this.cx=cx;}
      if(type==='down'){this.idle=0;this.auto=false;if(this.turn===1&&this.legalMoves(1).includes(this.cursorMove()))this.apply(this.cursorMove());}
    }
    update(dt){
      if(this.finished)return;this.clock+=dt;this.anim=Math.min(1,this.anim+dt*4);
      if(this.endT>0){this.endT-=dt;if(this.endT<=0)this.finished=true;return;}
      if(this.clock>1800){this.finished=true;this.reason='temps';return;}
      if(this.turn===1&&!this.auto){this.idle+=dt;if(this.idle>=IDLE){this.auto=true;this.wait=.3;this.msg='Pilote auto : l’IA d’aide joue pour vous (une touche pour reprendre).';}return;}
      this.wait-=dt;if(this.wait>0)return;this.wait=.55;
      const m=this.aiMove(this.turn,this.turn===1?0:this.d);if(m>=0)this.apply(m);
    }
    hint(){return this.jeu==='nova'?novaBest(this.board,1,4):pharesBest(this.board,1,6);}
    result(){const o=this.finished&&this.reason!=='temps'?this.outcome():'abandon';let score;
      if(this.jeu==='nova'){const c=novaCount(this.board);score=(o==='player'?5000:o==='draw'?2000:0)+c.player*50;}
      else score=(o==='player'?5000+Math.max(0,42-this.moves)*60:o==='draw'?2000:this.moves*20);
      const name=this.jeu==='nova'?'Nova':'Quatre Phares',c=novaCount(this.board);
      return {score,rank:rankOf(score,this.jeu==='nova'?[[7400,'S'],[6600,'A'],[5000,'B'],[1500,'C']]:[[6600,'S'],[6000,'A'],[5000,'B'],[1500,'C']]),completed:o==='player',outcome:o,
        detail:`${o==='player'?'Victoire':o==='ai'?'Défaite':o==='draw'?'Égalité':'Interrompu'} · ${name} · ${this.jeu==='nova'?`${c.player} jetons contre ${c.ai}`:`${this.moves} coups`} · IA ${DIFFS[this.d]}`};}
    inspect(){return {kind:'table-nova',jeu:this.jeu,turn:this.turn,board:this.board.slice(),cursor:{x:this.cx,y:this.cy},legal:this.turn===1?this.legalMoves(1):[],moves:this.moves,
      count:novaCount(this.board),auto:this.auto,over:this.over(),finished:this.finished};}
    draw(g,W,H){
      const hc=this.env.settings?.highContrast,rm=this.env.settings?.reduceMotion;bg(g,W,H,this.env,'#07121a');
      text(g,'TABLE NOVA · LO03',24,30,{size:15,weight:700,color:C.cyan});
      text(g,this.jeu==='nova'?'Nova — retournement':'Quatre Phares — alignement',24,54,{size:14,weight:700});
      const c=novaCount(this.board);
      text(g,'● Vous (cyan)',24,92,{size:15,color:C.cyan,weight:700});text(g,'◆ IA (magenta)',24,114,{size:15,color:C.magenta,weight:700});
      if(this.jeu==='nova'){text(g,`${c.player} – ${c.ai}`,24,150,{size:26,weight:700,color:C.amber});text(g,'Plus de jetons à la fin',24,174,{size:12,color:C.dim});}
      else{text(g,`Coups : ${this.moves}/42`,24,150,{size:18,weight:700,color:C.amber});text(g,'4 alignés : ligne, colonne, diagonale',24,174,{size:12,color:C.dim});}
      text(g,`IA ${DIFFS[this.d]} · ${this.turn===1?(this.auto?'pilote auto':'à vous'):'l’IA calcule…'}`,1256,30,{size:14,align:'right',color:this.turn===1?C.amber:C.magenta,weight:700});
      wrap(this.msg,34).forEach((l,i)=>text(g,l,1256,70+i*18,{size:12,align:'right'}));
      const disc=(x,y,r,who,k=1)=>{g.fillStyle=who===1?C.cyan:C.magenta;g.beginPath();g.arc(x,y,r*k,0,7);g.fill();g.strokeStyle=C.ink;g.lineWidth=3;g.beginPath();
        if(who===1)g.arc(x,y,r*.45*k,0,7);else{g.moveTo(x,y-r*.5*k);g.lineTo(x+r*.5*k,y);g.lineTo(x,y+r*.5*k);g.lineTo(x-r*.5*k,y);g.closePath();}g.stroke();};
      if(this.jeu==='nova'){
        g.fillStyle=hc?'#000':'#0c2430';g.fillRect(NB.x,NB.y,NB.s*8,NB.s*8);g.strokeStyle=C.cyan+(hc?'':'99');g.lineWidth=hc?2:1;
        for(let i=0;i<=8;i++){g.beginPath();g.moveTo(NB.x+i*NB.s,NB.y);g.lineTo(NB.x+i*NB.s,NB.y+8*NB.s);g.moveTo(NB.x,NB.y+i*NB.s);g.lineTo(NB.x+8*NB.s,NB.y+i*NB.s);g.stroke();}
        const legal=this.turn===1&&!this.endT?this.legalMoves(1):[];
        for(let i=0;i<64;i++){const x=NB.x+(i%8+.5)*NB.s,y=NB.y+((i>>3)+.5)*NB.s;
          if(this.board[i])disc(x,y,NB.s*.4,this.board[i],i===this.last&&!rm?.6+.4*this.anim:1);
          else if(legal.includes(i)){g.fillStyle=C.amber;g.beginPath();g.arc(x,y,5,0,7);g.fill();}}
        if(this.last>=0){g.strokeStyle=C.paper;g.lineWidth=2;g.strokeRect(NB.x+(this.last%8)*NB.s+3,NB.y+(this.last>>3)*NB.s+3,NB.s-6,NB.s-6);}
        g.strokeStyle=C.amber;g.lineWidth=4;g.strokeRect(NB.x+this.cx*NB.s+1,NB.y+this.cy*NB.s+1,NB.s-2,NB.s-2);
      }else{
        g.fillStyle=hc?'#000':'#0c2430';g.fillRect(PB.x,PB.y,PB.s*PH_W,PB.s*PH_H);g.strokeStyle=C.cyan;g.lineWidth=hc?3:2;g.strokeRect(PB.x,PB.y,PB.s*PH_W,PB.s*PH_H);
        for(let i=0;i<PH_W*PH_H;i++){const col=i%PH_W,row=Math.floor(i/PH_W),x=PB.x+(col+.5)*PB.s;let y=PB.y+(row+.5)*PB.s;
          if(this.board[i]){if(i===this.last&&!rm)y=PB.y-30+(y-PB.y+30)*Math.min(1,this.anim*1.5);disc(x,y,PB.s*.4,this.board[i]);}
          else{g.strokeStyle=C.dim;g.lineWidth=1;g.beginPath();g.arc(x,y,PB.s*.4,0,7);g.stroke();}}
        if(this.winLine){g.strokeStyle=C.amber;g.lineWidth=6;g.beginPath();this.winLine.forEach((i,k)=>{const x=PB.x+(i%PH_W+.5)*PB.s,y=PB.y+(Math.floor(i/PH_W)+.5)*PB.s;k?g.lineTo(x,y):g.moveTo(x,y);});g.stroke();}
        if(this.last>=0){const i=this.last;g.strokeStyle=C.paper;g.lineWidth=2;g.strokeRect(PB.x+(i%PH_W)*PB.s+4,PB.y+Math.floor(i/PH_W)*PB.s+4,PB.s-8,PB.s-8);}
        const ax=PB.x+(this.cx+.5)*PB.s;g.fillStyle=this.turn===1?C.amber:C.dim;g.beginPath();g.moveTo(ax,PB.y-12);g.lineTo(ax-14,PB.y-36);g.lineTo(ax+14,PB.y-36);g.closePath();g.fill();
      }
      if(this.endT>0||this.finished)text(g,this.verdict(),640,690,{align:'center',size:22,weight:700,color:C.amber});
      text(g,this.jeu==='nova'?'← → ↑ ↓ case · Espace/Entrée poser · points ambre = coups jouables · souris : cliquer':'← → colonne · Espace/Entrée lâcher le phare · souris : cliquer la colonne',640,712,{align:'center',size:12,color:C.dim});
    }
    pause(){}resume(){}stop(){}
  }

  // =====================================================================
  // Bots de démonstration/test : ne font qu'envoyer des touches.
  const press=(game,code)=>{game.key(code,true,{repeat:false});game.key(code,false,{repeat:false});};
  function cardBot(game){
    if(game.finished||!game.humanTurn()||game.auto)return;
    const h=game.hint();
    if(h.bid!=null){const opts=game.bidOptions(),want=Math.max(0,h.bid),o=opts[want];
      if(h.bid<0||o.suit===null||o.c===-1)return press(game,'KeyD');
      if(game.bidCursor<want)return press(game,'ArrowRight');if(game.bidCursor>want)return press(game,'ArrowLeft');return press(game,'Space');}
    if(h.ecart){const todo=h.ecart.find(i=>!h.selected.includes(i));
      if(h.selected.some(i=>!h.ecart.includes(i)))return press(game,'KeyD');
      if(todo==null)return press(game,'KeyF');
      if(game.cursor<todo)return press(game,'ArrowRight');if(game.cursor>todo)return press(game,'ArrowLeft');return press(game,'Space');}
    if(h.card!=null&&h.card>=0){if(game.cursor<h.card)return press(game,'ArrowRight');if(game.cursor>h.card)return press(game,'ArrowLeft');return press(game,'Space');}
  }
  const novaPlans=new WeakMap();
  function novaBot(game){
    if(game.finished||game.endT>0||game.turn!==1||game.auto)return;
    let p=novaPlans.get(game);if(!p||p.moves!==game.moves){p={moves:game.moves,target:game.hint()};novaPlans.set(game,p);}
    if(p.target<0)return;
    if(game.jeu==='nova'){const tx=p.target%8,ty=p.target>>3;
      if(game.cx<tx)return press(game,'ArrowRight');if(game.cx>tx)return press(game,'ArrowLeft');if(game.cy<ty)return press(game,'ArrowDown');if(game.cy>ty)return press(game,'ArrowUp');}
    else{if(game.cx<p.target)return press(game,'ArrowRight');if(game.cx>p.target)return press(game,'ArrowLeft');}
    press(game,'Space');
  }

  const mod=(id,Game,controls,options,bot)=>Object.freeze({id,kind:'arcade',controls,options:options||(()=>[]),create:env=>new Game(env),bot});
  const MODULES=Object.freeze({
    belote:mod('belote',BeloteGame,['← → choisir une carte, Espace/Entrée la jouer (cartes jouables surlignées)','Enchères : ← → ou ↑ ↓ puis Espace, D passer · D en jeu : revoir le dernier pli','Vous + Nord contre Ouest + Est · 501 points ou 6 donnes · points de partie, sans mise'],null,cardBot),
    tarot:mod('tarot',TarotGame,['← → choisir une carte, Espace/Entrée la jouer (cartes jouables surlignées)','Enchères ← → puis Espace, D passer · écart : Espace choisir 6 cartes, F valider','Tarot à 4 contre 3 IA · 4 donnes · 1re place au classement final, sans mise'],null,cardBot),
    'table-nova':mod('table-nova',TableNovaGame,['Nova : ← → ↑ ↓ choisir la case, Espace poser (points ambre = coups jouables)','Quatre Phares : ← → choisir la colonne, Espace lâcher le phare','Battre l’IA : plus de jetons (Nova) ou 4 alignés (Phares) · souris : cliquer'],
      ()=>[{id:'jeu',label:'Jeu',values:[{id:'nova',label:'Nova (retournement 8×8)'},{id:'phares',label:'Quatre Phares (7×6)'}]}],novaBot)
  });

  const API=Object.freeze({version:'0.79.0',MODULES,rng,hash,
    belote:Object.freeze({RULES:BELOTE_RULES,DECK:B_DECK,legalCards:bLegal,trickWinner:bTrickWinner,cardPoints:bCardPoints,scoreDeal:bScoreDeal,deal:bDeal,chooseBid:bChooseBid,chooseCard:bChooseCard,handValue:bHandValue,BeloteGame}),
    tarot:Object.freeze({RULES:TAROT_RULES,CONTRACTS:T_CONTRACTS,DECK:T_DECK,legalCards:tLegal,trickWinner:tTrickWinner,cardPoints:tCardPoints,countPoints:tCountPoints,contractTarget:tContractTarget,
      scoreDeal:tScoreDeal,ecartValid:tEcartValid,isBout,deal:tDeal,chooseBid:tChooseBid,chooseEcart:tChooseEcart,chooseCard:tChooseCard,handValue:tHandValue,TarotGame}),
    nova:Object.freeze({RULES:NOVA_RULES,init:novaInit,flips:novaFlips,moves:novaMoves,play:novaPlay,count:novaCount,best:novaBest,
      pharesDrop,pharesRow,pharesWinner,pharesBest,PH_W,PH_H,TableNovaGame})});
  root.__SOMA_ARCADE79_TABLE__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
