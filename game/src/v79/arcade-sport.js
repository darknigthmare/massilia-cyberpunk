/* SOMA v79 arcade — sport & adresse : MA09 Stade Phocéen (football 5 contre 5), MA10 Baby-Foot Holo, LO06 Batting Mistral,
 * LO07 Bowling Orbit (10 quilles), LO08 Darts Pixel (301 double-out), MA24 Flipper Bonne Mère, AR06 Darse Skiff GP,
 * LO04 Mini Circuit (voitures télécommandées).
 * Clubs, machines, équipages et pilotes fictifs. Aucun pari, aucun lot payant ; tout hasard est un PRNG déterministe à graine.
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
  const TAU=Math.PI*2,hyp=Math.hypot;
  const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  function norm(x,y){const l=Math.hypot(x,y)||1;return [x/l,y/l];}
  function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1,t=clamp(((px-ax)*dx+(py-ay)*dy)/l,0,1);return Math.hypot(px-ax-t*dx,py-ay-t*dy);}
  function segCross(ax,ay,bx,by,cx,cy,dx,dy){const d=(bx-ax)*(dy-cy)-(by-ay)*(dx-cx);if(!d)return false;
    const t=((cx-ax)*(dy-cy)-(cy-ay)*(dx-cx))/d,u=((cx-ax)*(by-ay)-(cy-ay)*(bx-ax))/d;return t>=0&&t<=1&&u>=0&&u<=1;}
  function help(g,s){text(g,s,640,710,{size:13,color:C.dim,align:'center'});}
  function panel(g,x,y,w,h,col=C.cyan){g.fillStyle=C.panel;g.fillRect(x,y,w,h);g.strokeStyle=col;g.lineWidth=2;g.strokeRect(x,y,w,h);}
  function gauss(r){const u=Math.max(1e-9,r()),v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(TAU*v);}
  // Base commune : touches maintenues, front montant/descendant, fin explicite.
  class Base{
    constructor(env,kind,keys){this.env=env||{};this.kind=kind;this.keys=keys;this.d=dIndex(this.env.difficulty);this.held={};this.finished=false;this.reason='';this.time=0;}
    key(code,down,ev){if(!this.keys.includes(code))return false;const was=!!this.held[code];this.held[code]=!!down;
      if(!this.finished){if(down&&!was&&!ev?.repeat)this.press?.(code);else if(!down&&was)this.release?.(code);}return true;}
    pointer(){}
    pause(){this.held={};}
    resume(){}
    stop(){this.held={};}
    axis(neg,pos){return (pos.some(k=>this.held[k])?1:0)-(neg.some(k=>this.held[k])?1:0);}
    get hc(){return !!this.env.settings?.highContrast;}
    get rm(){return !!this.env.settings?.reduceMotion;}
    end(reason){this.finished=true;this.reason=reason||'fin';}
  }
  // Mémoire privée des bots (aucune écriture dans l'état du jeu) et gestes clavier.
  const BOTMEM=new WeakMap();
  const mem=g=>{let m=BOTMEM.get(g);if(!m){m={};BOTMEM.set(g,m);}return m;};
  function hold(g,code,on){if(!!g.held[code]!==!!on)g.key(code,!!on,{repeat:false});}
  function tap(g,code){g.key(code,!g.held[code],{repeat:false});}

  // =====================================================================
  // MA09 — Stade Phocéen : football 5 contre 5 vu de dessus, clubs fictifs.
  const FB=Object.freeze({x0:90,x1:1190,y0:130,y1:670,cx:640,cy:400,goal:70,half:90,br:6});
  const FB_FORM=Object.freeze([[.02,0],[.22,-.32],[.22,.32],[.46,0],[.7,.05]]);
  const FB_CLUBS=Object.freeze(['Frioul Athletic','Racing Joliette','Estaque Olympique','Goudes United','Sporting Panier','Canebière Star']);
  const FB_AI=Object.freeze({speed:[110,124,138,150],gk:[125,155,190,225],steal:[.12,.22,.32,.44],shoot:[210,240,270,300],err:[90,64,44,28],
    pass:[.25,.45,.65,.8],catch:[600,700,800,900],read:[.15,.25,.35,.45]});
  function penaltyResult(aim,dive){if(Math.abs(aim)>.92)return 'à côté';if(Math.abs(aim-dive)<.38)return 'arrêt';return 'but';}
  function shootoutWinner(h,a){
    const hk=h.length,ak=a.length,hg=h.filter(Boolean).length,ag=a.filter(Boolean).length;
    if(hk<=5&&ak<=5){if(hg>ag+(5-ak))return 'home';if(ag>hg+(5-hk))return 'away';if(hk<5||ak<5)return null;}
    if(hk===ak&&hg!==ag)return hg>ag?'home':'away';
    if(hk===ak&&hk>=10)return 'draw';
    return null;
  }
  function fbHome(team,role,bx,by,attacking){const [fx,fy]=FB_FORM[role],L=FB.x1-FB.x0,dir=team==='home'?1:-1;
    let x=team==='home'?FB.x0+fx*L:FB.x1-fx*L,y=FB.cy+fy*(FB.y1-FB.y0);
    if(role>0){x+=(bx-FB.cx)*.5+(attacking?dir*90:0);y+=(by-FB.cy)*.35;}
    return [clamp(x,FB.x0+20,FB.x1-20),clamp(y,FB.y0+20,FB.y1-20)];}
  class FootballGame extends Base{
    constructor(env){super(env,'football',['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter','KeyD','KeyF','KeyK']);
      this.r=rng('football|'+this.env.seed);const n=FB_CLUBS.length,i=Math.floor(this.r()*n);
      this.clubs={home:FB_CLUBS[i],away:FB_CLUBS[(i+1+Math.floor(this.r()*(n-1)))%n]};
      this.players=[];for(const team of ['home','away'])for(let role=0;role<5;role++)
        this.players.push({team,role,x:0,y:0,vx:0,vy:0,fx:team==='home'?1:-1,fy:0,cd:0,stun:0,tackle:0,tackleHit:false,tcd:0,hold:0,think:0,immune:0,contest:0});
      this.ball={x:FB.cx,y:FB.cy,vx:0,vy:0,owner:null};this.goals={home:0,away:0};this.shots={home:0,away:0};
      this.half=1;this.clock=0;this.charge=null;this.ctrl=null;this.so=null;this.soWinner=null;
      this.kickoff('home','Coup d’envoi');}
    kickoff(team,msg){
      for(const p of this.players){const [x,y]=fbHome(p.team,p.role,FB.cx,FB.cy,false);Object.assign(p,{x,y,vx:0,vy:0,cd:0,stun:0,tackle:0,fx:p.team==='home'?1:-1,fy:0});}
      const k=this.players.find(p=>p.team===team&&p.role===4);k.x=FB.cx+(team==='home'?-14:14);k.y=FB.cy;
      for(const p of this.players){if(p===k)continue;p.x=p.team==='home'?Math.min(p.x,FB.cx-30):Math.max(p.x,FB.cx+30);
        if(p.team!==team&&hyp(p.x-FB.cx,p.y-FB.cy)<85)p.x=FB.cx+(p.team==='home'?-85:85);}
      Object.assign(this.ball,{x:k.x+k.fx*12,y:k.y,vx:0,vy:0,owner:k});k.immune=1;k.hold=0;
      this.phase='kickoff';this.pauseT=1.4;this.msg=msg;this.charge=null;this.ctrl=null;this.pickCtrl();}
    pickCtrl(){const b=this.ball;if(b.owner&&b.owner.team==='home'&&b.owner.role>0){this.ctrl=b.owner;return;}
      let best=null,bd=1e9;for(const p of this.players)if(p.team==='home'&&p.role>0){const d=hyp(p.x-b.x,p.y-b.y);if(d<bd){bd=d;best=p;}}
      if(!this.ctrl||this.ctrl.role===0)this.ctrl=best;else if(best!==this.ctrl&&bd<hyp(this.ctrl.x-b.x,this.ctrl.y-b.y)-25)this.ctrl=best;}
    pause(){super.pause();this.charge=null;}
    press(code){
      if(this.phase==='so'){if((code==='Space'||code==='Enter')&&this.so.step==='aim')this.soShoot();return;}
      if(this.phase!=='play')return;const c=this.ctrl,b=this.ball;if(!c)return;
      if(code==='Space'||code==='Enter'){if(b.owner===c)this.charge=0;}
      else if(code==='KeyD'||code==='KeyK'){if(b.owner===c)this.pass(c,this.axis(['ArrowLeft'],['ArrowRight']),this.axis(['ArrowUp'],['ArrowDown']));}
      else if(code==='KeyF'){if(b.owner!==c&&c.tcd<=0&&c.stun<=0){c.tackle=.24;c.tackleHit=false;c.tcd=.9;[c.fx,c.fy]=norm(b.x-c.x,b.y-c.y);}}
    }
    release(code){if((code==='Space'||code==='Enter')&&this.charge!=null){const c=this.ctrl;
      if(this.phase==='play'&&c&&this.ball.owner===c)this.shoot(c,this.charge,this.axis(['ArrowUp'],['ArrowDown']));this.charge=null;}}
    kick(p,tx,ty,speed){const b=this.ball,[ux,uy]=norm(tx-b.x,ty-b.y);b.owner=null;b.vx=ux*speed;b.vy=uy*speed;p.cd=.3;p.hold=0;}
    shoot(p,power,side){const dir=p.team==='home'?1:-1;let ty=FB.cy+side*(FB.goal-14);if(power>.94)ty+=(side||1)*50;
      this.shots[p.team]++;this.kick(p,(dir>0?FB.x1:FB.x0)+dir*10,ty,460+power*500);}
    pass(p,hx=0,hy=0){const dir=p.team==='home'?1:-1;let best=null,bs=-1e9;
      for(const q of this.players){if(q.team!==p.team||q===p||q.role===0)continue;const dx=q.x-p.x,dy=q.y-p.y,dd=Math.hypot(dx,dy);if(dd<40)continue;
        let s=dx*dir*.6-dd*.15;if(hx||hy)s+=((dx*hx+dy*hy)/dd/Math.hypot(hx,hy))*260;
        for(const o of this.players)if(o.team!==p.team&&segDist(o.x,o.y,p.x,p.y,q.x,q.y)<24)s-=220;
        if(s>bs){bs=s;best=q;}}
      if(!best)return false;const tx=best.x+best.vx*.35,ty=best.y+best.vy*.35;this.kick(p,tx,ty,clamp(hyp(tx-p.x,ty-p.y)*1.2+130,220,430));return true;}
    steal(q){const b=this.ball,o=b.owner;if(o){o.stun=.45;o.cd=.5;}b.owner=q;q.immune=.6;q.hold=0;q.tackleHit=true;this.charge=null;}
    moveTo(p,tx,ty,sp,stop=0){const dx=tx-p.x,dy=ty-p.y,dd=Math.hypot(dx,dy);if(dd<=stop+3){p.vx*=.6;p.vy*=.6;return;}const s=Math.min(sp,(dd-stop)*5);p.vx=dx/dd*s;p.vy=dy/dd*s;}
    ai(p){const b=this.ball,d=this.d,dir=p.team==='home'?1:-1,own=!!b.owner&&b.owner.team===p.team;
      if(p.stun>0){p.vx*=.85;p.vy*=.85;return;}
      const sp=p.team==='away'?FB_AI.speed[d]:138;
      if(p.role===0){if(b.owner===p){p.vx=p.vy=0;return;}
        const gx=dir>0?FB.x0+16:FB.x1-16;let tx=gx,ty=b.y;
        if(!b.owner&&b.vx*dir<-40){const t=(gx-b.x)/b.vx;if(t>0&&t<1.2)ty=b.y+b.vy*t;}
        ty=clamp(ty,FB.cy-FB.goal+16,FB.cy+FB.goal-16);
        if(!b.owner&&Math.abs(b.x-gx)<100&&Math.abs(b.y-FB.cy)<120&&hyp(b.vx,b.vy)<220){tx=b.x;ty=b.y;}
        return this.moveTo(p,tx,ty,p.team==='away'?FB_AI.gk[d]:185);}
      if(b.owner===p)return this.carry(p);
      if(!own){const mates=this.players.filter(q=>q.team===p.team&&q.role>0&&q!==this.ctrl).sort((a,c)=>hyp(a.x-b.x,a.y-b.y)-hyp(c.x-b.x,c.y-b.y));
        const rank=mates.indexOf(p),dist=hyp(p.x-b.x,p.y-b.y);
        if(p.team==='away'&&(rank===0||(rank===1&&d>=2&&b.owner))){const t=b.owner?.12:.25;
          return this.moveTo(p,b.x+b.vx*t,b.y+b.vy*t,sp,rank===1?36:0);}
        if(p.team==='home'&&!b.owner&&rank===0&&dist<80)return this.moveTo(p,b.x,b.y,sp);}
      const [hx,hy]=fbHome(p.team,p.role,b.x,b.y,own);this.moveTo(p,hx,hy,sp*.85);}
    carry(p){const d=this.d,dir=p.team==='home'?1:-1,gx=dir>0?FB.x1:FB.x0,dg=hyp(gx-p.x,FB.cy-p.y),away=p.team==='away';
      const opp=this.players.filter(q=>q.team!==p.team);
      if(p.think<=0&&p.immune<=.3){p.think=.3;
        if(dg<(away?FB_AI.shoot[d]:260)){const gk=opp.find(q=>q.role===0),side=gk.y>FB.cy?-1:1;
          this.shots[p.team]++;this.kick(p,gx+dir*10,FB.cy+side*(FB.goal-16)+(this.r()-.5)*(away?FB_AI.err[d]:50),560+d*50);return;}
        let near=1e9;for(const q of opp)if(q.role>0)near=Math.min(near,hyp(q.x-p.x,q.y-p.y));
        if(p.role===0||(near<50&&this.r()<(away?FB_AI.pass[d]:.5)))if(this.pass(p))return;}
      let [ux,uy]=norm(gx-p.x,FB.cy-p.y);
      for(const q of opp){if(q.role===0)continue;const dx=q.x-p.x,dy=q.y-p.y,dd=Math.hypot(dx,dy);if(dd<80&&dd>0&&dx*dir>-10)uy+=(dy>0?-1:1)*.9*(1-dd/80);}
      [ux,uy]=norm(ux,uy);const sp=(away?FB_AI.speed[d]:138)*.9;p.vx=ux*sp;p.vy=uy*sp;}
    goalCheck(){const b=this.ball;if(Math.abs(b.y-FB.cy)<FB.goal){if(b.x<FB.x0){this.scoreGoal('away');return true;}if(b.x>FB.x1){this.scoreGoal('home');return true;}}return false;}
    scoreGoal(team){this.goals[team]++;this.kickoff(team==='home'?'away':'home',`BUT ! ${this.clubs[team]} · ${this.goals.home}–${this.goals.away}`);this.pauseT=1.8;}
    grab(){const b=this.ball,sp=hyp(b.vx,b.vy);
      for(const p of this.players){if(p.cd>0||p.stun>0)continue;if(hyp(p.x-b.x,p.y-b.y)>(p.role===0?17:15))continue;
        if(p.role===0){if(sp>(p.team==='away'?FB_AI.catch[this.d]:640)){b.vx=-b.vx*.35;b.vy=b.vy*.5+(b.y<p.y?-140:140);p.cd=.3;this.msg='Parade !';return false;}}
        else if(sp>400)continue;
        b.owner=p;p.hold=0;p.immune=.35;b.vx=b.vy=0;return true;}
      return false;}
    update(dt){if(this.finished)return;dt=Math.min(dt,.05);this.time+=dt;
      if(this.time>=355){this.end('temps');return;}
      if(this.phase==='so')return this.soUpdate(dt);
      if(this.phase!=='play'){this.pauseT-=dt;if(this.pauseT<=0)this.phase='play';return;}
      this.clock+=dt;
      if(this.clock>=FB.half){if(this.half===1){this.half=2;this.clock=0;this.kickoff('away','Mi-temps · 2ᵉ période');this.pauseT=2;return;}
        if(this.goals.home!==this.goals.away){this.end('coup de sifflet final');return;}
        this.phase='so';this.so={h:[],a:[],turn:'home',step:'aim',t:0,aim:0,dive:0,last:null};this.msg='Égalité : tirs au but';return;}
      const b=this.ball;
      for(const p of this.players){for(const k of ['cd','stun','tcd','immune','think'])if(p[k]>0)p[k]-=dt;
        if(p.tackle>0){p.tackle-=dt;if(p.tackle<=0&&!p.tackleHit)p.stun=.3;}}
      this.pickCtrl();const c=this.ctrl;
      if(c){if(c.stun>0){c.vx*=.85;c.vy*=.85;}else if(c.tackle>0){c.vx=c.fx*270;c.vy=c.fy*270;}
        else{const ix=this.axis(['ArrowLeft'],['ArrowRight']),iy=this.axis(['ArrowUp'],['ArrowDown']),l=Math.hypot(ix,iy),sp=158*(b.owner===c?.9:1)*(this.charge!=null?.55:1);
          if(l){c.vx=ix/l*sp;c.vy=iy/l*sp;}else{c.vx*=.7;c.vy*=.7;}}
        if(this.charge!=null)this.charge=b.owner===c?Math.min(1,this.charge+dt*.9):null;
        if(c.tackle>0&&b.owner&&b.owner.team!==c.team&&hyp(c.x-b.x,c.y-b.y)<26)this.steal(c);}
      for(const p of this.players)if(p!==c)this.ai(p);
      for(const p of this.players){p.x=clamp(p.x+p.vx*dt,FB.x0+8,FB.x1-8);p.y=clamp(p.y+p.vy*dt,FB.y0+8,FB.y1-8);
        if(hyp(p.vx,p.vy)>25&&p.tackle<=0)[p.fx,p.fy]=norm(p.vx,p.vy);}
      for(let i=0;i<this.players.length;i++)for(let j=i+1;j<this.players.length;j++){const a=this.players[i],q=this.players[j],dx=q.x-a.x,dy=q.y-a.y,dd=Math.hypot(dx,dy);
        if(dd>0&&dd<20){const k=(20-dd)/2/dd;a.x-=dx*k;a.y-=dy*k;q.x+=dx*k;q.y+=dy*k;}}
      const o=b.owner;
      if(o&&o.role>0&&o.immune<=0){for(const q of this.players){if(q.team===o.team||q===c||q.stun>0||q.role===0)continue;
        if(hyp(q.x-o.x,q.y-o.y)<28){q.contest+=dt;if(q.contest>.25){q.contest=0;if(this.r()<(q.team==='away'?FB_AI.steal[this.d]:.2)){this.steal(q);break;}}}else q.contest=0;}}
      if(b.owner){const w=b.owner;b.x=w.x+w.fx*12;b.y=w.y+w.fy*12;b.vx=w.vx;b.vy=w.vy;w.hold+=dt;
        if(this.goalCheck())return;
        b.x=clamp(b.x,FB.x0+3,FB.x1-3);b.y=clamp(b.y,FB.y0+3,FB.y1-3);
        if(w.role===0&&w.hold>.8&&!this.pass(w))this.kick(w,FB.cx,FB.cy,380);}
      else{const n=4,h=dt/n;for(let s=0;s<n;s++){b.x+=b.vx*h;b.y+=b.vy*h;const k=Math.exp(-1.05*h);b.vx*=k;b.vy*=k;
        if(b.y<FB.y0+FB.br){b.y=FB.y0+FB.br;b.vy=Math.abs(b.vy)*.6;}if(b.y>FB.y1-FB.br){b.y=FB.y1-FB.br;b.vy=-Math.abs(b.vy)*.6;}
        if(this.goalCheck())return;
        if(Math.abs(b.y-FB.cy)>=FB.goal){if(b.x<FB.x0+FB.br){b.x=FB.x0+FB.br;b.vx=Math.abs(b.vx)*.6;}if(b.x>FB.x1-FB.br){b.x=FB.x1-FB.br;b.vx=-Math.abs(b.vx)*.6;}}
        if(this.grab())break;}}
    }
    soShoot(){const s=this.so,r=this.r;let aim,dive;
      if(s.turn==='home'){aim=s.aim;dive=r()<FB_AI.read[this.d]?clamp(aim,-.75,.75):[-.7,0,.7][Math.floor(r()*3)];}
      else{aim=(r()*2-1)*.86;dive=s.dive;}
      const res=penaltyResult(aim,dive);(s.turn==='home'?s.h:s.a).push(res==='but');s.last={aim,dive,res,team:s.turn};s.aim=aim;s.dive=dive;s.step='fly';s.t=0;}
    soUpdate(dt){const s=this.so;s.t+=dt;const iy=this.axis(['ArrowUp','ArrowLeft'],['ArrowDown','ArrowRight']);
      if(s.step==='aim'){if(s.turn==='home')s.aim=clamp(s.aim+iy*1.4*dt,-1,1);else s.dive=clamp(s.dive+iy*2*dt,-.8,.8);
        if(s.t>=(s.turn==='home'?5:3))this.soShoot();return;}
      if(s.step==='fly'){if(s.t>=.8){s.step='show';s.t=0;}return;}
      if(s.t>=1.2){const w=shootoutWinner(s.h,s.a);if(w){this.soWinner=w;this.end('tirs au but');return;}
        s.turn=s.turn==='home'?'away':'home';s.step='aim';s.t=0;s.aim=0;s.dive=0;}}
    outcome(){if(!this.finished)return 'abandon';const {home,away}=this.goals;if(home!==away)return home>away?'player':'ai';
      return this.soWinner==='home'?'player':this.soWinner==='away'?'ai':'draw';}
    result(){const o=this.outcome(),gh=this.goals.home,ga=this.goals.away,sh=this.so?this.so.h.filter(Boolean).length:0,sa=this.so?this.so.a.filter(Boolean).length:0;
      const score=gh*1500+Math.max(0,gh-ga)*800+(o==='player'?6000:o==='draw'?1500:0)+sh*300;
      return {score,rank:rankOf(score,[[12000,'S'],[9500,'A'],[7500,'B'],[3000,'C']]),completed:o==='player',outcome:o,
        detail:`${o==='player'?'Victoire':o==='ai'?'Défaite':o==='draw'?'Match nul':'Interrompu'} · ${this.clubs.home} ${gh}–${ga} ${this.clubs.away}${this.so?` · t.a.b. ${sh}–${sa}`:''} · ${this.shots.home} tir(s) · clubs fictifs`};}
    inspect(){const b=this.ball;return {kind:'football',phase:this.phase,half:this.half,clock:this.clock,goals:{...this.goals},clubs:{...this.clubs},
      ball:{x:b.x,y:b.y,vx:b.vx,vy:b.vy,owner:b.owner?{team:b.owner.team,role:b.owner.role}:null},ctrl:this.ctrl?{role:this.ctrl.role,x:this.ctrl.x,y:this.ctrl.y}:null,
      charge:this.charge,so:this.so?{h:this.so.h.slice(),a:this.so.a.slice(),turn:this.so.turn,step:this.so.step}:null,finished:this.finished};}
    draw(g,W,H){bg(g,W,H,this.env,'#06130d');const hc=this.hc;
      if(this.phase==='so'||(this.finished&&this.so))return this.drawSo(g);
      g.fillStyle=hc?'#000':'#0d2a1a';g.fillRect(FB.x0,FB.y0,FB.x1-FB.x0,FB.y1-FB.y0);
      if(!hc){g.fillStyle='#10301e';for(let i=0;i<11;i+=2)g.fillRect(FB.x0+i*100,FB.y0,100,FB.y1-FB.y0);}
      g.strokeStyle=hc?'#fff':'#9fc9b0';g.lineWidth=hc?3:2;g.strokeRect(FB.x0,FB.y0,FB.x1-FB.x0,FB.y1-FB.y0);
      g.beginPath();g.moveTo(FB.cx,FB.y0);g.lineTo(FB.cx,FB.y1);g.stroke();g.beginPath();g.arc(FB.cx,FB.cy,70,0,TAU);g.stroke();
      g.strokeRect(FB.x0,FB.cy-150,150,300);g.strokeRect(FB.x1-150,FB.cy-150,150,300);
      g.fillStyle=C.amber;g.fillRect(FB.x0-16,FB.cy-FB.goal,16,FB.goal*2);g.fillRect(FB.x1,FB.cy-FB.goal,16,FB.goal*2);
      for(const p of this.players){const col=p.team==='home'?C.cyan:C.magenta;g.fillStyle=col;
        if(p.team==='home'){g.beginPath();g.arc(p.x,p.y,10,0,TAU);g.fill();}else g.fillRect(p.x-9,p.y-9,18,18);
        if(p.role===0){g.strokeStyle=C.amber;g.lineWidth=3;g.strokeRect(p.x-12,p.y-12,24,24);}
        g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x+p.fx*9,p.y+p.fy*9);g.stroke();
        if(p.stun>0){g.strokeStyle=C.red;g.beginPath();g.arc(p.x,p.y,14,0,TAU);g.stroke();}}
      const c=this.ctrl;if(c){g.strokeStyle=C.paper;g.lineWidth=2;g.beginPath();g.arc(c.x,c.y,16,0,TAU);g.stroke();
        g.fillStyle=C.paper;g.beginPath();g.moveTo(c.x-6,c.y-28);g.lineTo(c.x+6,c.y-28);g.lineTo(c.x,c.y-20);g.fill();
        if(this.charge!=null){g.fillStyle=C.dim;g.fillRect(c.x-25,c.y+20,50,6);g.fillStyle=this.charge>.94?C.red:C.amber;g.fillRect(c.x-25,c.y+20,50*this.charge,6);}}
      const b=this.ball;g.fillStyle='#fff';g.beginPath();g.arc(b.x,b.y,FB.br,0,TAU);g.fill();g.strokeStyle=C.ink;g.lineWidth=1.5;g.stroke();
      text(g,`${this.clubs.home}  ${this.goals.home} – ${this.goals.away}  ${this.clubs.away}`,640,50,{size:24,weight:700,align:'center',color:C.amber});
      text(g,`${this.half}ᵉ période · ${Math.max(0,Math.ceil(FB.half-this.clock))} s · tirs ${this.shots.home}–${this.shots.away}`,640,80,{size:15,align:'center'});
      text(g,'● vous (cyan)',FB.x0,110,{size:13,color:C.cyan});text(g,'■ IA (magenta)',FB.x1,110,{size:13,color:C.magenta,align:'right'});
      if(this.phase!=='play')text(g,this.msg,640,FB.cy-100,{size:26,weight:700,align:'center',color:C.paper});
      help(g,'Flèches courir · D passe · Espace maintenu tir (↑↓ visée, jauge rouge = trop fort) · F tacle · objectif : gagner le match');}
    drawSo(g){const s=this.so,hc=this.hc;g.fillStyle=hc?'#000':'#0d2a1a';g.fillRect(240,120,800,520);
      g.strokeStyle=C.paper;g.lineWidth=6;g.strokeRect(400,200,480,220);
      g.fillStyle=hc?'#222':'#1b3a28';g.fillRect(403,203,474,214);
      for(const k of [-1,1]){g.fillStyle='#ffffff10';g.fillRect(k<0?280:880,200,120,220);}
      const ax=640+s.aim*240,dv=640+s.dive*240,showKeeper=s.step!=='aim'||s.turn==='away';
      g.fillStyle=s.turn==='home'?C.magenta:C.cyan;const kx=s.step==='aim'?(s.turn==='away'?dv:640):dv;
      g.fillRect(kx-50,330,100,70);if(showKeeper){g.strokeStyle=C.ink;g.lineWidth=3;g.strokeRect(kx-50,330,100,70);}
      if(s.turn==='home'||s.step!=='aim'){g.strokeStyle=C.amber;g.lineWidth=3;g.beginPath();g.arc(ax,300,14,0,TAU);g.moveTo(ax-22,300);g.lineTo(ax+22,300);g.moveTo(ax,278);g.lineTo(ax,322);g.stroke();}
      if(s.step!=='aim'&&s.last){const k=s.step==='fly'?Math.min(1,s.t/.8):1;g.fillStyle='#fff';g.beginPath();g.arc(640+(s.last.aim*240)*k,600-(300)*k,10,0,TAU);g.fill();
        if(s.step==='show')text(g,s.last.res==='but'?'BUT !':s.last.res==='arrêt'?'ARRÊT !':'À CÔTÉ !',640,180,{size:34,weight:700,align:'center',color:s.last.res==='but'?C.amber:C.cyan});}
      const row=(arr,y,col,name)=>{text(g,name,250,y+6,{size:15,color:col});for(let i=0;i<Math.max(5,arr.length);i++){const x=560+i*34;g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.arc(x,y,11,0,TAU);g.stroke();
        if(i<arr.length){if(arr[i]){g.fillStyle=col;g.beginPath();g.arc(x,y,8,0,TAU);g.fill();}else{g.beginPath();g.moveTo(x-7,y-7);g.lineTo(x+7,y+7);g.moveTo(x+7,y-7);g.lineTo(x-7,y+7);g.stroke();}}}};
      row(s.h,60,C.cyan,this.clubs.home);row(s.a,95,C.magenta,this.clubs.away);
      text(g,`Temps réglementaire ${this.goals.home}–${this.goals.away}`,1030,60,{size:14,align:'right'});
      text(g,s.turn==='home'?'Vous tirez : ↑↓ viser, Espace frapper':'Vous gardez : ↑↓ choisir le plongeon, Espace valider',640,680,{size:18,align:'center',color:C.amber,weight:700});
      help(g,'Tirs au but : 5 tentatives chacun puis mort subite (10 max) · bande claire = hors cadre');}
  }
  function footballBot(game){
    if(game.finished)return;const b=game.ball,c=game.ctrl;
    const set=(ix,iy)=>{hold(game,'ArrowLeft',ix<0);hold(game,'ArrowRight',ix>0);hold(game,'ArrowUp',iy<0);hold(game,'ArrowDown',iy>0);};
    if(game.phase==='so'){const s=game.so,m=mem(game);set(0,0);hold(game,'Space',false);
      if(s.step!=='aim')return;const want=s.turn==='home'?((s.h.length%2)?.72:-.72):((s.a.length%3)-1)*.7,cur=s.turn==='home'?s.aim:s.dive;
      if(Math.abs(cur-want)>.06){hold(game,want<cur?'ArrowUp':'ArrowDown',true);return;}
      if(s.turn==='home'&&m.so!==s.h.length+'h'){m.so=s.h.length+'h';game.key('Space',true,{repeat:false});}return;}
    if(!c||game.phase!=='play'){set(0,0);hold(game,'Space',false);return;}
    const toward=(tx,ty)=>{const dx=tx-c.x,dy=ty-c.y;set(Math.abs(dx)>6?Math.sign(dx):0,Math.abs(dy)>6?Math.sign(dy):0);};
    hold(game,'KeyD',false);hold(game,'KeyF',false);
    if(b.owner===c){const dg=hyp(FB.x1-c.x,FB.cy-c.y),gk=game.players.find(p=>p.team==='away'&&p.role===0),side=gk.y>FB.cy?-1:1;
      if(game.charge!=null){set(0,side);if(game.charge>=.62)hold(game,'Space',false);return;}
      if(dg<250&&c.x<FB.x1-30){hold(game,'Space',true);set(0,side);return;}
      let near=null,nd=1e9;for(const p of game.players)if(p.team==='away'&&p.role>0){const d=hyp(p.x-c.x,p.y-c.y);if(p.x>c.x-10&&d<nd){nd=d;near=p;}}
      if(near&&nd<38&&c.x<FB.x1-300){const mate=game.players.find(p=>p.team==='home'&&p.role>0&&p!==c&&p.x>c.x+60);if(mate){hold(game,'KeyD',true);return;}}
      let ty=FB.cy;if(near&&nd<110)ty=near.y>c.y?c.y-80:c.y+80;
      toward(FB.x1,clamp(ty,FB.y0+40,FB.y1-40));return;}
    hold(game,'Space',false);
    const t=b.owner?.1:.2;toward(b.x+b.vx*t,b.y+b.vy*t);
    if(b.owner&&b.owner.team==='away'&&hyp(b.x-c.x,b.y-c.y)<24&&c.tcd<=0)hold(game,'KeyF',true);
  }

  // =====================================================================
  // MA10 — Baby-Foot Holo : 4 barres par camp, balle rebondissante, premier à 7 ou 4 minutes.
  const BF=Object.freeze({x0:140,x1:1140,y0:170,y1:590,cy:380,goal:70,br:9,mr:12,target:7,time:240});
  const BF_RODS=Object.freeze([['p','gk',202,1,0],['p','def',327,2,190],['a','att',452,3,128],['p','mid',577,5,80],['a','mid',702,5,80],['p','att',827,3,128],['a','def',952,2,190],['a','gk',1077,1,0]]);
  const BF_AI=Object.freeze({speed:[150,220,300,380],react:[.2,.13,.08,.04],err:[22,12,6,2],kick:[560,660,760,860]});
  const BF_NAMES={gk:'gardien',def:'défense',mid:'milieu',att:'attaque'};
  function bfRange(n,sp){return n===1?110:(BF.y1-BF.y0)/2-BF.mr-(n-1)/2*sp-2;}
  function bfMen(rod){const out=[];for(let k=0;k<rod.n;k++)out.push(BF.cy+rod.off+(k-(rod.n-1)/2)*rod.sp);return out;}
  function bfGoal(x,y){if(Math.abs(y-BF.cy)>=BF.goal)return null;if(x<BF.x0-BF.br)return 'a';if(x>BF.x1+BF.br)return 'p';return null;}
  function bfKickVector(team,dy,speed){const dir=team==='p'?1:-1,a=clamp(Math.atan2(dy,18),-.8,.8);return {vx:dir*Math.cos(a)*speed,vy:Math.sin(a)*speed};}
  class BabyfootGame extends Base{
    constructor(env){super(env,'babyfoot',['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter','KeyD','KeyK']);
      this.r=rng('babyfoot|'+this.env.seed);
      this.rods=BF_RODS.map(([team,role,x,n,sp])=>({team,role,x,n,sp,off:0,vy:0,kick:9,hit:false,react:0,err:0,range:bfRange(n,sp)}));
      this.active=3;this.manual=0;this.score={p:0,a:0};this.clock=BF.time;this.ball={x:640,y:BF.cy,vx:0,vy:0};this.stuck=0;this.pauseT=0;this.msg='';this.kicks=0;
      this.serve('p');}
    serve(loser){const b=this.ball;b.x=640;b.y=BF.cy+(this.r()-.5)*160;b.vx=(loser==='p'?-1:1)*40;b.vy=(this.r()<.5?-1:1)*(160+this.r()*80);
      for(const rod of this.rods)if(rod.team==='a')rod.err=(this.r()-.5)*2*BF_AI.err[this.d];this.stuck=0;}
    playerRods(){return this.rods.filter(r=>r.team==='p');}
    autoRod(){const b=this.ball;let best=-1,bx=-1e9;this.rods.forEach((r,i)=>{if(r.team==='p'&&r.x<=b.x+24&&r.x>bx){bx=r.x;best=i;}});return best<0?0:best;}
    press(code){if(this.pauseT>0)return;
      if(code==='ArrowLeft'||code==='ArrowRight'){const ids=this.rods.map((r,i)=>r.team==='p'?i:-1).filter(i=>i>=0),k=ids.indexOf(this.active);
        this.active=ids[clamp(k+(code==='ArrowRight'?1:-1),0,ids.length-1)];this.manual=2;}
      else if(code==='Space'||code==='Enter'||code==='KeyD'||code==='KeyK'){const rod=this.rods[this.active];if(rod.kick>=.32){rod.kick=0;rod.hit=false;this.kicks++;}}}
    moveRod(rod,target,speed,dt){const off=clamp(clamp(target,rod.off-speed*dt,rod.off+speed*dt),-rod.range,rod.range);rod.vy=(off-rod.off)/dt;rod.off=off;}
    alignTarget(rod,ty){const men=bfMen(rod);let k=0;for(let i=1;i<men.length;i++)if(Math.abs(men[i]-ty)<Math.abs(men[k]-ty))k=i;return rod.off+(ty-men[k]);}
    update(dt){if(this.finished)return;dt=Math.min(dt,.05);this.time+=dt;
      if(this.pauseT>0){this.pauseT-=dt;if(this.pauseT<=0)this.serve(this.lastLoser);return;}
      this.clock-=dt;if(this.clock<=0){this.clock=0;this.end('temps');return;}
      const b=this.ball,d=this.d;
      if(this.manual>0)this.manual-=dt;else this.active=this.autoRod();
      for(const rod of this.rods){rod.kick+=dt;
        if(rod.team==='p'){if(this.rods[this.active]===rod)this.moveRod(rod,rod.off+this.axis(['ArrowUp'],['ArrowDown'])*1e3,430,dt);
          else this.moveRod(rod,this.alignTarget(rod,b.y),140,dt);continue;}
        let ty=b.y;if(d>=1&&b.vx>30&&rod.x>b.x){const t=(rod.x-b.x)/b.vx;if(t<.6)ty=clamp(b.y+b.vy*t,BF.y0+BF.br,BF.y1-BF.br);}
        this.moveRod(rod,this.alignTarget(rod,ty+rod.err),BF_AI.speed[d],dt);
        const men=bfMen(rod),dx=rod.x-b.x,near=men.some(y=>Math.abs(y-b.y)<20);
        if(dx>(rod.role==='gk'?-30:-6)&&dx<34&&near){rod.react+=dt;if(rod.react>=BF_AI.react[d]&&rod.kick>=.4){rod.kick=0;rod.hit=false;rod.react=0;}}else rod.react=0;}
      const sp0=hyp(b.vx,b.vy),n=Math.max(2,Math.ceil(sp0*dt/5)),h=dt/n;
      for(let s=0;s<n;s++){b.x+=b.vx*h;b.y+=b.vy*h;const k=Math.exp(-.35*h);b.vx*=k;b.vy*=k;
        if(b.y<BF.y0+BF.br){b.y=BF.y0+BF.br;b.vy=Math.abs(b.vy)*.85;}if(b.y>BF.y1-BF.br){b.y=BF.y1-BF.br;b.vy=-Math.abs(b.vy)*.85;}
        const goal=bfGoal(b.x,b.y);if(goal){this.score[goal]++;this.lastLoser=goal==='p'?'a':'p';this.msg=goal==='p'?'BUT ! Vous marquez':'But de l’IA';
          if(this.score[goal]>=BF.target){this.end('score');return;}this.pauseT=1.3;b.vx=b.vy=0;return;}
        if(Math.abs(b.y-BF.cy)>=BF.goal){if(b.x<BF.x0+BF.br){b.x=BF.x0+BF.br;b.vx=Math.abs(b.vx)*.8;}if(b.x>BF.x1-BF.br){b.x=BF.x1-BF.br;b.vx=-Math.abs(b.vx)*.8;}}
        for(const rod of this.rods){if(Math.abs(b.x-rod.x)>BF.br+BF.mr+10)continue;const kicking=rod.kick<.14&&!rod.hit;
          for(const my of bfMen(rod)){const dx=b.x-rod.x,dy=b.y-my,dd=Math.hypot(dx,dy),R=BF.br+BF.mr;
            if(kicking&&dd<R+10){rod.hit=true;if(dx*(rod.team==='p'?1:-1)<-8){const [ux,uy]=norm(dx,dy);b.vx=ux*360;b.vy=uy*360;break;}const spd=rod.team==='p'?820:BF_AI.kick[d],v=bfKickVector(rod.team,dy,spd);b.vx=v.vx;b.vy=v.vy;
              if(rod.team==='a'){const a=(this.r()-.5)*.3;const c=Math.cos(a),si=Math.sin(a);[b.vx,b.vy]=[b.vx*c-b.vy*si,b.vx*si+b.vy*c];}break;}
            if(dd<R&&dd>0){const nx=dx/dd,ny=dy/dd,rvx=b.vx,rvy=b.vy-rod.vy,vn=rvx*nx+rvy*ny;if(vn<0){b.vx-=1.6*vn*nx;b.vy-=1.6*vn*ny;}b.x=rod.x+nx*R;b.y=my+ny*R;}}}
        const sp=hyp(b.vx,b.vy);if(sp>1100){b.vx*=1100/sp;b.vy*=1100/sp;}}
      if(hyp(b.vx,b.vy)<45){this.stuck+=dt;if(this.stuck>1.5){this.stuck=0;const a=this.r()*TAU;b.vx=Math.cos(a)*260;b.vy=Math.sin(a)*260;this.msg='Relance automatique';}}else this.stuck=0;}
    outcome(){const {p,a}=this.score;return p>a?'player':a>p?'ai':'draw';}
    result(){const o=this.finished?this.outcome():'abandon',{p,a}=this.score,score=p*1000+Math.max(0,p-a)*400+(o==='player'?4000+Math.round(this.clock*10):0);
      return {score,rank:rankOf(score,[[12000,'S'],[10000,'A'],[7000,'B'],[3000,'C']]),completed:o==='player',outcome:o,
        detail:`${o==='player'?'Victoire':o==='ai'?'Défaite':o==='draw'?'Égalité':'Interrompu'} · ${p}–${a} · ${Math.round(BF.time-this.clock)} s · ${this.kicks} frappes`};}
    inspect(){const b=this.ball;return {kind:'babyfoot',score:{...this.score},clock:this.clock,active:this.active,ball:{x:b.x,y:b.y,vx:b.vx,vy:b.vy},
      rods:this.rods.map(r=>({team:r.team,role:r.role,x:r.x,off:r.off,kick:r.kick})),finished:this.finished};}
    draw(g,W,H){bg(g,W,H,this.env,'#0b0d14');const hc=this.hc;
      g.fillStyle=hc?'#000':'#123326';g.fillRect(BF.x0,BF.y0,BF.x1-BF.x0,BF.y1-BF.y0);g.strokeStyle=hc?'#fff':C.cyan;g.lineWidth=3;g.strokeRect(BF.x0,BF.y0,BF.x1-BF.x0,BF.y1-BF.y0);
      g.lineWidth=1.5;g.beginPath();g.moveTo(640,BF.y0);g.lineTo(640,BF.y1);g.stroke();g.beginPath();g.arc(640,BF.cy,60,0,TAU);g.stroke();
      g.fillStyle=C.amber;g.fillRect(BF.x0-14,BF.cy-BF.goal,14,BF.goal*2);g.fillRect(BF.x1,BF.cy-BF.goal,14,BF.goal*2);
      this.rods.forEach((rod,i)=>{const act=i===this.active;g.strokeStyle=act?C.paper:'#8892';g.lineWidth=act?4:2;g.beginPath();g.moveTo(rod.x,BF.y0-20);g.lineTo(rod.x,BF.y1+20);g.stroke();
        const col=rod.team==='p'?C.cyan:C.magenta,kickW=rod.kick<.14&&!this.rm?18:10;
        for(const my of bfMen(rod)){g.fillStyle=col;g.fillRect(rod.x-kickW/2-(rod.kick<.14?(rod.team==='p'?-4:4):0),my-BF.mr,kickW,BF.mr*2);
          g.fillStyle=C.ink;if(rod.team==='p')g.fillRect(rod.x-2,my-6,4,12);else{g.beginPath();g.arc(rod.x,my,4,0,TAU);g.fill();}}
        if(act)text(g,BF_NAMES[rod.role].toUpperCase(),rod.x,BF.y1+42,{size:13,align:'center',color:C.paper,weight:700});});
      const b=this.ball;g.fillStyle='#fff';g.beginPath();g.arc(b.x,b.y,BF.br,0,TAU);g.fill();g.strokeStyle=C.ink;g.lineWidth=2;g.stroke();
      text(g,`VOUS ${this.score.p}  –  ${this.score.a} IA`,640,60,{size:28,weight:700,align:'center',color:C.amber});
      text(g,`${Math.floor(this.clock/60)}:${String(Math.floor(this.clock%60)).padStart(2,'0')} · premier à ${BF.target}`,640,92,{size:15,align:'center'});
      text(g,this.manual>0?'Barre choisie':'Barre auto (vers la balle)',BF.x0,140,{size:13,color:C.cyan});text(g,'barres inactives : suivi lent',BF.x1,140,{size:13,color:C.dim,align:'right'});
      if(this.pauseT>0)text(g,this.msg,640,BF.cy-120,{size:26,weight:700,align:'center'});
      help(g,'↑↓ déplacer la barre active · ←→ changer de barre · Espace / D frapper · vous attaquez vers la droite');}
  }
  function babyfootBot(game){
    if(game.finished)return;const b=game.ball,rod=game.rods[game.active];
    hold(game,'ArrowLeft',false);hold(game,'ArrowRight',false);
    if(game.pauseT>0){hold(game,'ArrowUp',false);hold(game,'ArrowDown',false);hold(game,'Space',false);return;}
    const aim=clamp((BF.cy-b.y)/Math.max(80,BF.x1-b.x)*18,-10,10),t=Math.max(0,Math.min(.25,(b.x-rod.x)/Math.max(1,-b.vx||1e9))),ty=clamp(b.y+(b.vx<0?b.vy*t:0),BF.y0,BF.y1)-aim;
    const target=game.alignTarget(rod,ty),diff=target-rod.off;
    hold(game,'ArrowUp',diff<-3);hold(game,'ArrowDown',diff>3);
    const men=bfMen(rod),dx=b.x-rod.x,close=men.some(y=>Math.abs(y-b.y)<18);
    if(game.held.Space)hold(game,'Space',false);else if(close&&dx>(rod.role==='gk'?-28:-4)&&dx<30&&rod.kick>=.32)hold(game,'Space',true);
  }

  // =====================================================================
  // LO06 — Batting Mistral : lanceur-machine fictif, timing + hauteur, objectif « mur du Vieux-Port ».
  const BAT=Object.freeze({plate:250,release:1010,px:42,pitches:10,innings:3,contact:.09,win:[.13,.11,.09,.075],walls:[90,100,110],
    target:[4,7,10,13],speedF:[.85,1,1.1,1.2],batMin:400,batMax:590,reach:26});
  const PITCH_TYPES=Object.freeze({lent:{v:21,label:'LENT',col:C.cyan,mark:'●'},rapide:{v:33,label:'RAPIDE',col:C.magenta,mark:'▲'},courbe:{v:26,label:'COURBE',col:C.amber,mark:'◆',bend:70}});
  function batPitch(seed,i,d){const r=rng(`bat|${seed}|${i}`);
    const pool=d===0?['lent','lent','rapide','courbe']:d===1?['lent','rapide','courbe']:['rapide','courbe','rapide','courbe','lent'];
    const type=pool[Math.floor(r()*pool.length)],p=PITCH_TYPES[type];
    return {type,v:p.v*BAT.speedF[d],y0:440,yT:440+r()*110,bend:p.bend?p.bend*(.7+r()*.6):0};}
  function pitchY(p,u){return p.y0+(p.yT-p.bend-p.y0)*u+p.bend*u*u*u;}
  function pitchDuration(p){return (BAT.release-BAT.plate)/(p.v*BAT.px);}
  // e : avance (s, >0 = trop tôt), dy : balle − batte (px, >0 = balle plus basse), v : m/s, wind : m/s (+ = vers le large).
  function batHit(e,dy,win,v,wind){
    if(Math.abs(e)>win||Math.abs(dy)>BAT.reach)return null;
    const qt=1-Math.abs(e)/win,qh=1-Math.abs(dy)/BAT.reach,launch=clamp(26-dy*1.1,4,60),spray=-e/win*55;
    const dist=150*(.45+.55*qt)*(.5+.5*qh)*(.55+.45*Math.sin(2*launch*Math.PI/180))*(1+(v-21)/70)+wind*1.6*Math.cos(spray*Math.PI/180);
    return {dist:Math.max(0,Math.round(dist*10)/10),launch,spray,fair:Math.abs(spray)<=45,quality:qt*qh};}
  class BattingGame extends Base{
    constructor(env){super(env,'batting',['ArrowUp','ArrowDown','Space','Enter','KeyD']);
      const r=rng('bat-wind|'+this.env.seed);this.winds=[0,1,2].map(()=>Math.round((r()-.5)*8*10)/10);
      this.i=0;this.bat=500;this.walls=0;this.total=0;this.best=0;this.log=[];this.startPitch();}
    get inning(){return Math.min(BAT.innings-1,Math.floor(this.i/BAT.pitches));}
    startPitch(){this.pitch=batPitch(this.env.seed,this.i,this.d);this.phase='wind';this.t=0;this.swing=null;this.contactDone=false;this.out=null;this.u=0;}
    press(code){if((code==='Space'||code==='Enter'||code==='KeyD')&&this.swing==null&&this.phase!=='result')this.swing=0;}
    ballPos(){return {x:BAT.release-(BAT.release-BAT.plate)*this.u,y:pitchY(this.pitch,this.u)};}
    update(dt){if(this.finished)return;dt=Math.min(dt,.05);this.time+=dt;this.t+=dt;
      this.bat=clamp(this.bat+this.axis(['ArrowUp'],['ArrowDown'])*380*dt,BAT.batMin,BAT.batMax);
      if(this.swing!=null)this.swing+=dt;
      if(this.phase==='wind'){if(this.t>=1.1){this.phase='flight';this.t=0;}else if(this.swing!=null&&this.swing>.3)this.swing=null;return;}
      if(this.phase==='flight'){const T=pitchDuration(this.pitch);this.u=this.t/T;
        if(this.swing!=null&&this.swing>=BAT.contact&&!this.contactDone){this.contactDone=true;const p=this.ballPos();
          const e=(p.x-BAT.plate)/(this.pitch.v*BAT.px),hit=batHit(e,p.y-this.bat,BAT.win[this.d],this.pitch.v,this.winds[this.inning]);
          if(hit){this.out={kind:'hit',...hit,e,wall:hit.fair&&hit.dist>=BAT.walls[this.inning]};this.record();return;}}
        if(this.u>=1.18){this.out={kind:this.swing!=null?'whiff':'take'};this.record();}return;}
      if(this.t>=1.5){this.i++;if(this.i>=BAT.pitches*BAT.innings){this.end('fin des manches');return;}this.startPitch();}}
    record(){const o=this.out;this.phase='result';this.t=0;
      if(o.kind==='hit'&&o.fair){this.total+=o.dist;this.best=Math.max(this.best,o.dist);if(o.wall)this.walls++;}
      this.log.push(o.kind==='hit'?(o.fair?Math.round(o.dist):-1):0);}
    target(){return BAT.target[this.d];}
    result(){const done=this.finished&&this.i>=BAT.pitches*BAT.innings,ok=done&&this.walls>=this.target(),score=Math.round(this.total*10)+this.walls*1000;
      return {score,rank:rankOf(score,[[30000,'S'],[22000,'A'],[15000,'B'],[8000,'C']]),completed:ok,
        detail:`${this.walls}/${this.target()} murs du Vieux-Port · ${Math.round(this.total)} m cumulés · record ${Math.round(this.best)} m · ${this.i} lancers`};}
    inspect(){return {kind:'batting',i:this.i,inning:this.inning,phase:this.phase,t:this.t,bat:this.bat,pitch:{...this.pitch},u:this.u,swing:this.swing,
      walls:this.walls,target:this.target(),total:this.total,wind:this.winds[this.inning],out:this.out?{kind:this.out.kind,dist:this.out.dist??0}:null,finished:this.finished};}
    draw(g,W,H){bg(g,W,H,this.env,'#0a0f1a');const hc=this.hc,p=this.pitch,pt=PITCH_TYPES[p.type];
      g.fillStyle=hc?'#000':'#14231c';g.fillRect(0,600,W,120);g.strokeStyle=hc?'#fff':'#3d5a4a';g.lineWidth=2;g.beginPath();g.moveTo(0,600);g.lineTo(W,600);g.stroke();
      // zone de frappe et marbre
      g.strokeStyle=C.dim;g.setLineDash([6,6]);g.strokeRect(BAT.plate-20,BAT.batMin,40,BAT.batMax-BAT.batMin);g.setLineDash([]);
      g.fillStyle=C.paper;g.fillRect(BAT.plate-16,596,32,8);
      // lanceur-machine fictif
      g.fillStyle='#24323a';g.fillRect(BAT.release,380,90,220);g.fillStyle=pt.col;g.fillRect(BAT.release-24,425,30,30);
      text(g,'MK-MISTRAL',BAT.release+45,370,{size:13,align:'center',color:C.dim});
      if(this.phase==='wind')text(g,`${pt.mark} ${pt.label}`,BAT.release+45,340,{size:22,weight:700,align:'center',color:pt.col});
      // batteur et batte
      g.fillStyle=C.cyan;g.fillRect(150,430,40,170);g.beginPath();g.arc(170,410,20,0,TAU);g.fill();
      const sw=this.swing!=null?clamp(this.swing/.2,0,1):0,ang=-1.2+sw*1.5;
      g.strokeStyle=C.amber;g.lineWidth=8;g.beginPath();g.moveTo(190,this.bat);g.lineTo(190+Math.cos(ang)*95,this.bat+Math.sin(ang)*95);g.stroke();
      g.strokeStyle=C.paper;g.lineWidth=2;g.beginPath();g.moveTo(BAT.plate-30,this.bat);g.lineTo(BAT.plate+30,this.bat);g.stroke();
      if(this.phase==='flight'){g.strokeStyle=pt.col+'88';g.lineWidth=2;g.beginPath();for(let k=0;k<=10;k++){const u=Math.max(0,this.u-.25+k*.025),x=BAT.release-(BAT.release-BAT.plate)*u,y=pitchY(p,u);k?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();
        const b=this.ballPos();g.fillStyle='#fff';g.beginPath();g.arc(b.x,b.y,8,0,TAU);g.fill();g.strokeStyle=C.ink;g.lineWidth=2;g.stroke();}
      // carte du port : éventail, mur du Vieux-Port
      const mx=1050,my=250,sc=1.3,wall=BAT.walls[this.inning];panel(g,880,40,350,230,C.amber);
      g.strokeStyle=C.dim;g.lineWidth=1;g.beginPath();g.moveTo(mx,my);g.lineTo(mx+Math.sin(-Math.PI/4)*150*sc,my-Math.cos(Math.PI/4)*150*sc);g.moveTo(mx,my);g.lineTo(mx+Math.sin(Math.PI/4)*150*sc,my-Math.cos(Math.PI/4)*150*sc);g.stroke();
      g.strokeStyle=C.amber;g.lineWidth=4;g.beginPath();g.arc(mx,my,wall*sc,-Math.PI*3/4,-Math.PI/4);g.stroke();
      text(g,`Mur du Vieux-Port ${wall} m`,mx,62,{size:13,align:'center',color:C.amber});
      if(this.out&&this.out.kind==='hit'){const a=this.out.spray*Math.PI/180,x=mx+Math.sin(a)*this.out.dist*sc,y=my-Math.cos(a)*this.out.dist*sc;
        g.fillStyle=this.out.fair?C.cyan:C.red;g.beginPath();g.arc(x,Math.max(50,y),6,0,TAU);g.fill();}
      const o=this.out;if(this.phase==='result'&&o)text(g,o.kind==='hit'?(o.fair?`${o.dist.toFixed(1)} m${o.wall?' · MUR !':''}`:'Fausse balle'):o.kind==='whiff'?'Raté !':'Pas de frappe',640,200,{size:34,weight:700,align:'center',color:o.wall?C.amber:C.paper});
      text(g,`Manche ${this.inning+1}/${BAT.innings} · lancer ${this.i%BAT.pitches+1}/${BAT.pitches}`,40,50,{size:20,weight:700,color:C.cyan});
      text(g,`Murs ${this.walls}/${this.target()} · ${Math.round(this.total)} m`,40,80,{size:18,color:C.amber,weight:700});
      const w=this.winds[this.inning];text(g,`Vent fictif ${w>=0?'→ large':'← terre'} ${Math.abs(w).toFixed(1)} m/s`,40,108,{size:15});
      text(g,`Fenêtre ±${Math.round(BAT.win[this.d]*1000)} ms`,40,132,{size:13,color:C.dim});
      help(g,'↑↓ hauteur de batte · Espace frapper au passage du marbre · tôt = tiré à gauche, tard = à droite · lire ● lent ▲ rapide ◆ courbe');}
  }
  function battingBot(game){
    if(game.finished)return;const p=game.pitch;
    const yT=pitchY(p,1),diff=yT-game.bat;hold(game,'ArrowUp',diff<-4);hold(game,'ArrowDown',diff>4);
    if(game.held.Space){hold(game,'Space',false);return;}
    if(game.phase==='flight'&&game.swing==null){const rem=(1-game.u)*pitchDuration(p);if(rem<=BAT.contact+1/60)hold(game,'Space',true);}
  }

  // =====================================================================
  // LO07 — Bowling Orbit : 10 quilles, règles officielles, physique 2D déterministe vue de dessus.
  const BOWL=Object.freeze({x0:540,x1:740,cx:640,foul:650,head:200,pinR:11,ballR:20,targets:[90,120,150,180],gauge:[.7,1,1.3,1.7],zone:[.18,.12,.08,.06],oil:[.15,.3,.45,.6],sweet:.78,step:.25,maxAngle:12});
  function pinSpots(){const s=[];for(let r=0;r<4;r++)for(let k=0;k<=r;k++)s.push({x:BOWL.cx+(k-r/2)*58,y:BOWL.head-r*50});return s;}
  const PIN_SPOTS=Object.freeze(pinSpots().map(Object.freeze));
  function bowlingFrames(rolls){const frames=[];let i=0;
    for(let f=0;f<10&&i<rolls.length;f++){
      if(f<9){if(rolls[i]===10){frames.push({rolls:[10],score:rolls[i+2]!=null?10+rolls[i+1]+rolls[i+2]:null});i++;}
        else{const a=rolls[i],b=rolls[i+1];if(b==null){frames.push({rolls:[a],score:null});i++;break;}
          frames.push({rolls:[a,b],score:a+b===10?(rolls[i+2]!=null?10+rolls[i+2]:null):a+b});i+=2;}}
      else{const r=rolls.slice(i,i+3),need=r[0]===10||r[0]+(r[1]||0)===10?3:2;frames.push({rolls:r,score:r.length>=need?r.slice(0,need).reduce((a,b)=>a+b,0):null});i+=r.length;}}
    return frames;}
  function bowlingScore(rolls){let total=0;for(const f of bowlingFrames(rolls)){if(f.score==null)break;total+=f.score;}return total;}
  function bowlWorld(standing,angle,spin,speed){return {t:0,ball:{x:BOWL.cx,y:BOWL.foul,vx:Math.sin(angle)*speed,vy:-Math.cos(angle)*speed,spin,gutter:false,done:false},
    pins:PIN_SPOTS.map((s,i)=>({i,x:s.x,y:s.y,ox:s.x,oy:s.y,vx:0,vy:0,down:false,gone:!standing[i]})).filter(p=>!p.gone)};}
  function bounce(a,b,ra,rb,ma,mb,e){const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),min=ra+rb;if(!(d>0&&d<min))return false;
    const nx=dx/d,ny=dy/d,rel=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
    if(rel>0){const j=(1+e)*rel/(1/ma+1/mb);a.vx-=j/ma*nx;a.vy-=j/ma*ny;b.vx+=j/mb*nx;b.vy+=j/mb*ny;}
    const push=(min-d),wa=(1/ma)/(1/ma+1/mb);a.x-=nx*push*wa;a.y-=ny*push*wa;b.x+=nx*push*(1-wa);b.y+=ny*push*(1-wa);return true;}
  function bowlStep(w,h){const b=w.ball;w.t+=h;
    if(!b.done){if(!b.gutter&&b.y<470)b.vx+=b.spin*170*h;b.x+=b.vx*h;b.y+=b.vy*h;
      if(!b.gutter&&(b.x<BOWL.x0+6||b.x>BOWL.x1-6)){b.gutter=true;b.vx=0;b.x=b.x<BOWL.cx?BOWL.x0-14:BOWL.x1+14;}
      if(b.y<-10)b.done=true;}
    for(const p of w.pins){if(p.gone)continue;const sp=Math.hypot(p.vx,p.vy);if(sp>0){const k=Math.max(0,sp-150*h)/sp;p.vx*=k;p.vy*=k;p.x+=p.vx*h;p.y+=p.vy*h;}
      if(sp>45||Math.hypot(p.x-p.ox,p.y-p.oy)>5)p.down=true;
      if(p.x<BOWL.x0-4||p.x>BOWL.x1+4||p.y<-30){p.gone=true;p.down=true;}}
    if(!b.gutter&&!b.done)for(const p of w.pins)if(!p.gone)bounce(b,p,BOWL.ballR,BOWL.pinR,7,1.5,.7);
    for(let i=0;i<w.pins.length;i++)for(let j=i+1;j<w.pins.length;j++){const a=w.pins[i],c=w.pins[j];if(!a.gone&&!c.gone)bounce(a,c,BOWL.pinR,BOWL.pinR,1.5,1.5,.8);}
    return !(b.done&&w.pins.every(p=>p.gone||Math.hypot(p.vx,p.vy)<3))&&w.t<6;}
  function bowlSimulate(standing,angle,spin,speed,h=1/240){const w=bowlWorld(standing,angle,spin,speed);while(bowlStep(w,h));
    const after=standing.slice();for(const p of w.pins)if(p.down)after[p.i]=false;return {knocked:w.pins.filter(p=>p.down).length,standing:after,gutter:w.ball.gutter};}
  const bowlSpeed=power=>480+power*420;
  class BowlingGame extends Base{
    constructor(env){super(env,'bowling',['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter']);
      this.r=rng('bowling|'+this.env.seed);this.rolls=[];this.frame=0;this.ball=0;this.standing=new Array(10).fill(true);
      this.angle=0;this.spin=0;this.phase='aim';this.t=0;this.gauge=0;this.gphase=0;this.world=null;this.acc=0;this.rep={};this.msg='';this.strikes=0;}
    press(code){
      if(this.phase==='aim'){
        if(code==='ArrowLeft'||code==='ArrowRight'){this.nudge(code);this.rep[code]=-.25;}
        else if(code==='ArrowUp')this.spin=clamp(this.spin+.25,-1,1);else if(code==='ArrowDown')this.spin=clamp(this.spin-.25,-1,1);
        else if(code==='Space'||code==='Enter'){this.phase='gauge';this.t=0;this.gphase=0;}}
      else if(this.phase==='gauge'&&(code==='Space'||code==='Enter'))this.throwBall();}
    nudge(code){this.angle=clamp(Math.round((this.angle+(code==='ArrowRight'?BOWL.step:-BOWL.step))/BOWL.step)*BOWL.step,-BOWL.maxAngle,BOWL.maxAngle);}
    throwBall(){const g=this.gauge,dev=Math.max(0,Math.abs(g-BOWL.sweet)-BOWL.zone[this.d]/2),err=dev*.12*(this.r()<.5?-1:1)+(this.r()-.5)*2*BOWL.oil[this.d]*Math.PI/180;
      this.power=g;this.world=bowlWorld(this.standing,this.angle*Math.PI/180+err,this.spin,bowlSpeed(g));this.phase='roll';this.t=0;this.acc=0;
      this.lastErr=err;}
    afterRoll(){const knocked=this.world.pins.filter(p=>p.down).length;for(const p of this.world.pins)if(p.down)this.standing[p.i]=false;
      this.rolls.push(knocked);const left=this.standing.filter(Boolean).length,f=this.frame;
      if(this.ball===0&&knocked===10){this.msg='STRIKE !';this.strikes++;}else if(this.ball===1&&left===0&&this.rolls[this.rolls.length-2]!==10)this.msg='SPARE !';else this.msg=`${knocked} quille(s)`;
      let next=false,rerack=false;
      if(f<9){if(this.ball===0&&left===0||this.ball===1)next=true;else this.ball=1;}
      else{const r=this.rolls.slice(this.rolls.length-this.ball-1);
        if(this.ball===0){this.ball=1;if(left===0)rerack=true;}
        else if(this.ball===1){if(r[0]===10||r[0]+r[1]===10){this.ball=2;if(left===0)rerack=true;}else next=true;}
        else next=true;}
      if(next){this.frame++;this.ball=0;rerack=true;}
      if(rerack)this.standing=new Array(10).fill(true);
      this.phase='show';this.t=0;}
    update(dt){if(this.finished)return;dt=Math.min(dt,.05);this.time+=dt;this.t+=dt;
      if(this.phase==='aim'){for(const k of ['ArrowLeft','ArrowRight'])if(this.held[k]){this.rep[k]=(this.rep[k]||0)+dt;while(this.rep[k]>=.1){this.rep[k]-=.1;this.nudge(k);}}
        if(this.t>=10){this.phase='gauge';this.t=0;this.gphase=0;}return;}
      if(this.phase==='gauge'){this.gphase+=dt*BOWL.gauge[this.d];const ph=this.gphase%2;this.gauge=ph<1?ph:2-ph;if(this.t>=4)this.throwBall();return;}
      if(this.phase==='roll'){this.acc+=dt;let alive=true;while(this.acc>=1/240&&alive){this.acc-=1/240;alive=bowlStep(this.world,1/240);}if(!alive)this.afterRoll();return;}
      if(this.phase==='show'&&this.t>=1.2){if(this.frame>=10){this.end('10 frames');return;}this.phase='aim';this.t=0;this.world=null;}}
    score(){return bowlingScore(this.rolls);}
    target(){return BOWL.targets[this.d];}
    result(){const s=this.score(),done=this.frame>=10;
      return {score:s*100,rank:rankOf(s,[[200,'S'],[160,'A'],[120,'B'],[80,'C']]),completed:done&&s>=this.target(),
        detail:`${s} points sur 300 · objectif ${this.target()} · ${this.strikes} strike(s) · ${Math.min(10,this.frame)} frame(s)`};}
    inspect(){return {kind:'bowling',frame:this.frame,ball:this.ball,phase:this.phase,angle:this.angle,spin:this.spin,gauge:this.gauge,standing:this.standing.slice(),
      rolls:this.rolls.slice(),score:this.score(),target:this.target(),finished:this.finished};}
    draw(g,W,H){bg(g,W,H,this.env,'#0d0a16');const hc=this.hc;
      g.fillStyle=hc?'#000':'#3b2b1b';g.fillRect(BOWL.x0,0,BOWL.x1-BOWL.x0,700);g.fillStyle=hc?'#111':'#1a1420';g.fillRect(BOWL.x0-30,0,30,700);g.fillRect(BOWL.x1,0,30,700);
      g.strokeStyle=hc?'#fff':C.cyan;g.lineWidth=2;g.strokeRect(BOWL.x0,0,BOWL.x1-BOWL.x0,700);
      g.strokeStyle=C.magenta;g.beginPath();g.moveTo(BOWL.x0,BOWL.foul+22);g.lineTo(BOWL.x1,BOWL.foul+22);g.stroke();
      for(let k=1;k<7;k++){const x=BOWL.x0+k*(BOWL.x1-BOWL.x0)/7;g.fillStyle=C.amber;g.beginPath();g.moveTo(x,480);g.lineTo(x-5,492);g.lineTo(x+5,492);g.fill();}
      const pins=this.world?this.world.pins:PIN_SPOTS.map((s,i)=>({...s,i,down:false,gone:!this.standing[i]}));
      for(const p of pins){if(p.gone)continue;g.fillStyle=p.down?C.dim:C.paper;g.beginPath();g.arc(p.x,p.y,BOWL.pinR,0,TAU);g.fill();g.strokeStyle=C.red;g.lineWidth=2;g.beginPath();g.arc(p.x,p.y,5,0,TAU);g.stroke();}
      if(this.world&&!this.world.ball.done){const b=this.world.ball;g.fillStyle=C.magenta;g.beginPath();g.arc(b.x,b.y,BOWL.ballR,0,TAU);g.fill();g.fillStyle=C.ink;g.beginPath();g.arc(b.x-5,b.y-4,3,0,TAU);g.arc(b.x+5,b.y-4,3,0,TAU);g.fill();}
      if(this.phase==='aim'||this.phase==='gauge'){const a=this.angle*Math.PI/180;g.setLineDash([6,8]);g.strokeStyle=C.cyan;g.lineWidth=2;g.beginPath();g.moveTo(BOWL.cx,BOWL.foul);g.lineTo(BOWL.cx+Math.sin(a)*500,BOWL.foul-Math.cos(a)*500);g.stroke();g.setLineDash([]);
        g.fillStyle=C.magenta;g.beginPath();g.arc(BOWL.cx,BOWL.foul,BOWL.ballR,0,TAU);g.fill();}
      // feuille de score
      const fr=bowlingFrames(this.rolls);let cum=0;for(let f=0;f<10;f++){const x=20+f*48,y=20,fm=fr[f];g.strokeStyle=f===this.frame?C.amber:C.dim;g.lineWidth=f===this.frame?2:1;g.strokeRect(x,y,46,52);
        if(fm){const marks=[];fm.rolls.forEach((v,k)=>{const prev=fm.rolls[k-1];marks.push(v===10&&(f===9||k===0)&&(k===0||prev===10||(k===2&&fm.rolls[0]+fm.rolls[1]===10))?'X':k>0&&prev!==10&&prev+v===10&&(f<9||k<2||fm.rolls[0]===10)?'/':v===0?'-':String(v));});
          text(g,marks.join(' '),x+23,y+20,{size:13,align:'center'});if(fm.score!=null){cum+=fm.score;text(g,String(cum),x+23,y+44,{size:15,align:'center',weight:700,color:C.cyan});}}
        text(g,String(f+1),x+23,y+68,{size:11,align:'center',color:C.dim});}
      text(g,`Score ${this.score()} · objectif ${this.target()}`,1240,50,{size:22,weight:700,align:'right',color:C.amber});
      text(g,`Frame ${Math.min(10,this.frame+1)} · boule ${this.ball+1}`,1240,80,{size:16,align:'right'});
      text(g,`Visée ${this.angle.toFixed(2)}°`,1240,130,{size:16,align:'right',color:C.cyan});
      text(g,`Effet ${this.spin>0?'↪ ':this.spin<0?'↩ ':''}${this.spin.toFixed(2)}`,1240,156,{size:16,align:'right',color:C.cyan});text(g,`Huile : écart ±${BOWL.oil[this.d]}° max`,1240,182,{size:13,align:'right',color:C.dim});
      panel(g,1180,200,40,300,C.amber);const zh=BOWL.zone[this.d]*300;g.fillStyle='#7bd88f55';g.fillRect(1182,500-BOWL.sweet*300-zh/2,36,zh);
      if(this.phase!=='aim'){const gv=this.phase==='gauge'?this.gauge:this.power||0;g.fillStyle=C.amber;g.fillRect(1176,500-gv*300-3,48,6);}
      text(g,'PUISSANCE',1200,525,{size:11,align:'center',color:C.dim});
      if(this.phase==='show')text(g,this.msg,640,330,{size:36,weight:700,align:'center',color:this.msg.endsWith('!')?C.amber:C.paper});
      help(g,'←→ viser · ↑↓ effet · Espace lance la jauge puis valide (zone verte = sans écart) · 10 frames, règles officielles');}
  }
  function bowlingBot(game){
    if(game.finished)return;const m=mem(game),key=game.rolls.length;
    if(game.phase==='aim'){
      if(m.key!==key){m.key=key;let best=null;const sp=bowlSpeed(BOWL.sweet);
        for(const spin of [0,-.5,.5]){const row=[];for(let k=-48;k<=48;k++)row.push(bowlSimulate(game.standing,k*BOWL.step*Math.PI/180,spin,sp).knocked);
          for(let k=1;k<row.length-1;k++){const s=row[k]*2+row[k-1]+row[k+1]-Math.abs(k-48)*.01-Math.abs(spin);if(!best||s>best.s)best={s,angle:(k-48)*BOWL.step,spin};}}m.plan=best;}
      const pl=m.plan;for(const k of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'])if(game.held[k]){hold(game,k,false);return;}
      if(Math.abs(game.angle-pl.angle)>1e-6)return tap(game,pl.angle<game.angle?'ArrowLeft':'ArrowRight');
      if(Math.abs(game.spin-pl.spin)>1e-6)return tap(game,pl.spin<game.spin?'ArrowDown':'ArrowUp');
      return tap(game,'Space');}
    if(game.phase==='gauge'){if(game.held.Space){hold(game,'Space',false);return;}if(Math.abs(game.gauge-BOWL.sweet)<BOWL.zone[game.d]/2-.02)hold(game,'Space',true);return;}
    hold(game,'Space',false);
  }

  // =====================================================================
  // LO08 — Darts Pixel : 301 double-out contre une IA ; cible standard (mm), viseur oscillant.
  const DART_ORDER=Object.freeze([20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5]);
  const DART=Object.freeze({cx:640,cy:370,scale:1.55,start:301,rounds:15,amp:[5,9,13,17],sigma:[26,18,12,8],dartTime:6,breath:2.5});
  function dartScore(x,y){const r=Math.hypot(x,y);
    if(r>170)return {score:0,mult:0,sector:0,label:'Hors cible'};
    if(r<=6.35)return {score:50,mult:2,sector:25,label:'BULL'};
    if(r<=15.9)return {score:25,mult:1,sector:25,label:'25'};
    const deg=(Math.atan2(x,y)*180/Math.PI+360+9)%360,sector=DART_ORDER[Math.floor(deg/18)%20];
    const mult=r>=99&&r<=107?3:r>=162?2:1;return {score:sector*mult,mult,sector,label:(mult===3?'T':mult===2?'D':'')+sector};}
  function apply301(remaining,hit){const left=remaining-hit.score;
    if(left<0||left===1||(left===0&&hit.mult!==2))return {remaining,bust:true,win:false};
    return {remaining:left,bust:false,win:left===0};}
  function dartPos(sector,ring){if(sector===25)return {x:0,y:ring==='D'?0:11};
    const i=DART_ORDER.indexOf(sector),a=i*18*Math.PI/180,r={T:103,D:166,S:135}[ring]||135;return {x:Math.sin(a)*r,y:Math.cos(a)*r};}
  function dartTarget(rem){
    if(rem===50)return {...dartPos(25,'D'),label:'BULL'};
    if(rem<=40&&rem%2===0)return {...dartPos(rem/2,'D'),label:'D'+rem/2};
    if(rem<=40)return {...dartPos(1,'S'),label:'1'};
    if(rem>=62)return {...dartPos(20,'T'),label:'T20'};
    for(const L of [32,40,36,24,16,20])if(rem-L>=1&&rem-L<=20)return {...dartPos(rem-L,'S'),label:String(rem-L)};
    return {...dartPos(19,'S'),label:'19'};}
  class DartsGame extends Base{
    constructor(env){super(env,'darts',['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter','KeyD']);
      this.r=rng('darts|'+this.env.seed);this.rem={p:DART.start,a:DART.start};this.turn='p';this.turnStart=DART.start;this.darts=0;this.rounds={p:1,a:0};
      this.aim={x:0,y:103};this.wt=this.r()*10;this.breath=DART.breath;this.board=[];this.t=0;this.pauseT=0;this.msg='Vous commencez · 301 double-out';this.hits={p:[],a:[]};}
    wobble(){const hold=this.held.KeyD&&this.breath>0,tired=this.held.KeyD&&this.breath<=0,A=DART.amp[this.d]*(hold?.45:tired?1.6:1),t=this.wt;
      return {x:A*Math.sin(2.3*t)*Math.cos(.37*t),y:A*Math.sin(1.7*t+.6)};}
    press(code){if((code==='Space'||code==='Enter')&&this.turn==='p'&&this.pauseT<=0)this.throwDart();}
    throwDart(){let x,y;
      if(this.turn==='p'){const w=this.wobble();x=this.aim.x+w.x;y=this.aim.y+w.y;}
      else{const tg=dartTarget(this.rem.a),s=DART.sigma[this.d];x=tg.x+gauss(this.r)*s*.7;y=tg.y+gauss(this.r)*s*.7;}
      const hit=dartScore(x,y),who=this.turn,res=apply301(this.rem[who],hit);this.board.push({x,y,team:who});this.hits[who].push(hit.score);this.darts++;this.t=0;
      if(res.bust){this.rem[who]=this.turnStart;this.msg=`${who==='p'?'Vous':'IA'} : ${hit.label} · BUST, retour à ${this.turnStart}`;return this.endTurn();}
      this.rem[who]=res.remaining;this.msg=`${who==='p'?'Vous':'IA'} : ${hit.label} (${hit.score})`;
      if(res.win){this.msg=`${who==='p'?'Vous gagnez':'L’IA gagne'} sur ${hit.label} !`;this.winner=who;this.pauseT=1.5;this.ending=true;return;}
      if(this.darts>=3)this.endTurn();}
    endTurn(){this.pauseT=1.1;this.switching=true;}
    update(dt){if(this.finished)return;dt=Math.min(dt,.05);this.time+=dt;this.t+=dt;this.wt+=dt;
      if(this.held.KeyD)this.breath=Math.max(0,this.breath-dt);else this.breath=Math.min(DART.breath,this.breath+dt*.8);
      if(this.time>=340){this.end('temps');return;}
      if(this.pauseT>0){this.pauseT-=dt;if(this.pauseT>0)return;
        if(this.ending){this.end('301');return;}
        if(this.switching){this.switching=false;this.turn=this.turn==='p'?'a':'p';this.rounds[this.turn]++;this.darts=0;this.board=[];this.turnStart=this.rem[this.turn];this.t=0;
          if(this.rounds.p>DART.rounds){this.end('manches');return;}}
        return;}
      if(this.turn==='p'){const ix=this.axis(['ArrowLeft'],['ArrowRight']),iy=this.axis(['ArrowDown'],['ArrowUp']);
        this.aim.x=clamp(this.aim.x+ix*130*dt,-190,190);this.aim.y=clamp(this.aim.y+iy*130*dt,-190,190);
        if(this.t>=DART.dartTime)this.throwDart();}
      else if(this.t>=1)this.throwDart();}
    outcome(){if(this.winner)return this.winner==='p'?'player':'ai';if(!this.finished)return 'abandon';return this.rem.p<this.rem.a?'player':this.rem.p>this.rem.a?'ai':'draw';}
    result(){const o=this.outcome(),score=(DART.start-this.rem.p)*10+(o==='player'?3000+Math.max(0,DART.rounds-this.rounds.p)*200:0);
      return {score,rank:rankOf(score,[[5500,'S'],[5000,'A'],[3000,'B'],[1500,'C']]),completed:o==='player'&&this.winner==='p',outcome:o,
        detail:`${o==='player'?'Victoire':o==='ai'?'Défaite':o==='draw'?'Égalité':'Interrompu'} · reste vous ${this.rem.p} / IA ${this.rem.a} · ${this.rounds.p} volée(s) · 301 double-out`};}
    inspect(){return {kind:'darts',turn:this.turn,rem:{...this.rem},darts:this.darts,aim:{...this.aim},wobble:this.wobble(),breath:this.breath,t:this.t,
      busy:this.pauseT>0,rounds:{...this.rounds},target:dartTarget(this.rem.p),finished:this.finished};}
    draw(g,W,H){bg(g,W,H,this.env,'#0c0a10');const S=DART.scale,cx=DART.cx,cy=DART.cy,hc=this.hc;
      const ring=(r0,r1,i,colA,colB)=>{const a0=(-90-9+i*18)*Math.PI/180,a1=a0+18*Math.PI/180;g.fillStyle=i%2?colA:colB;g.beginPath();g.arc(cx,cy,r1*S,a0,a1);g.arc(cx,cy,r0*S,a1,a0,true);g.closePath();g.fill();};
      g.fillStyle='#111';g.beginPath();g.arc(cx,cy,200*S,0,TAU);g.fill();
      for(let i=0;i<20;i++){ring(15.9,99,i,hc?'#444':'#2a2f38',hc?'#ddd':'#d8cfb6');ring(99,107,i,C.cyan,C.magenta);ring(107,162,i,hc?'#444':'#2a2f38',hc?'#ddd':'#d8cfb6');ring(162,170,i,C.cyan,C.magenta);
        const a=(i*18-90)*Math.PI/180;text(g,String(DART_ORDER[i]),cx+Math.cos(a)*186*S,cy+Math.sin(a)*186*S+6,{size:16,weight:700,align:'center',color:C.paper});}
      g.fillStyle=C.cyan;g.beginPath();g.arc(cx,cy,15.9*S,0,TAU);g.fill();g.fillStyle=C.magenta;g.beginPath();g.arc(cx,cy,6.35*S,0,TAU);g.fill();
      for(const d of this.board){const x=cx+d.x*S,y=cy-d.y*S;g.fillStyle=d.team==='p'?C.amber:C.paper;g.strokeStyle=C.ink;g.lineWidth=2;
        if(d.team==='p'){g.beginPath();g.arc(x,y,6,0,TAU);g.fill();g.stroke();}else{g.fillRect(x-5,y-5,10,10);g.strokeRect(x-5,y-5,10,10);}}
      if(this.turn==='p'&&this.pauseT<=0){const w=this.wobble(),x=cx+(this.aim.x+w.x)*S,y=cy-(this.aim.y+w.y)*S;g.strokeStyle=C.amber;g.lineWidth=2;
        g.beginPath();g.arc(x,y,10,0,TAU);g.moveTo(x-18,y);g.lineTo(x+18,y);g.moveTo(x,y-18);g.lineTo(x,y+18);g.stroke();
        g.strokeStyle=C.dim;g.beginPath();g.arc(cx+this.aim.x*S,cy-this.aim.y*S,3,0,TAU);g.stroke();}
      panel(g,30,40,250,190);text(g,'VOUS',50,75,{size:16,color:C.cyan,weight:700});text(g,String(this.rem.p),260,80,{size:34,align:'right',weight:700,color:C.cyan});
      text(g,'IA « Gabian »',50,135,{size:16,color:C.magenta,weight:700});text(g,String(this.rem.a),260,140,{size:34,align:'right',weight:700,color:C.magenta});
      text(g,`Volée ${Math.min(DART.rounds,this.rounds.p)}/${DART.rounds} · fléchette ${Math.min(3,this.darts+1)}/3`,50,180,{size:13});
      text(g,`Souffle ${'█'.repeat(Math.round(this.breath/DART.breath*8)).padEnd(8,'·')}`,50,208,{size:13,color:C.amber});
      const tg=dartTarget(this.rem.p);text(g,`Suggestion : ${tg.label}`,1250,70,{size:16,align:'right',color:C.amber});
      text(g,'Finir sur un double (ou BULL)',1250,96,{size:13,align:'right',color:C.dim});
      text(g,this.msg,640,40,{size:18,align:'center',weight:700});
      help(g,'Flèches : déplacer la visée · D maintenu : retenir son souffle · Espace : lancer · 3 fléchettes par volée, bust = retour au score de début');}
  }
  function dartsBot(game){
    if(game.finished)return;
    if(game.held.Space){hold(game,'Space',false);return;}
    if(game.turn!=='p'||game.pauseT>0){for(const k of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyD'])hold(game,k,false);return;}
    const tg=dartTarget(game.rem.p),dx=tg.x-game.aim.x,dy=tg.y-game.aim.y;
    hold(game,'ArrowLeft',dx<-2);hold(game,'ArrowRight',dx>2);hold(game,'ArrowDown',dy<-2);hold(game,'ArrowUp',dy>2);
    const ready=Math.abs(dx)<=2.5&&Math.abs(dy)<=2.5;hold(game,'KeyD',ready&&game.breath>.3);
    const w=game.wobble(),err=Math.hypot(w.x+game.aim.x-tg.x,w.y+game.aim.y-tg.y),tol=tg.label.startsWith('D')||tg.label==='BULL'?2.2:3.5;
    if(ready&&(err<tol||game.t>DART.dartTime-.2))hold(game,'Space',true);
  }

  // =====================================================================
  // MA24 — Flipper Bonne Mère : bille à pas fixe (1/360 s), flippers rotatifs, bumpers, rampe, cibles tombantes. Tilt désactivé.
  const PB=Object.freeze({g:700,gd:[600,700,780,850],r:9,dt:1/360,maxV:1500,balls:3,time:330,targets:[30000,60000,100000,150000],
    flipL:66,flipR:8,rest:.49,up:-.52,wUp:24,wDown:16,pivots:[[540,640],[700,640]],lane:{x:880,y:690}});
  const PB_WALLS=Object.freeze([[380,130,380,560],[380,560,540,640],[860,200,860,700],[860,560,700,640],[900,130,900,700],[860,700,900,700],
    [380,130,430,70],[430,70,520,40],[520,40,760,40],[760,40,860,70],[860,70,900,130],[590,62,590,150],[650,62,650,150]].map(Object.freeze));
  const PB_SLINGS=Object.freeze([[420,470,490,585],[820,470,750,585]].map(Object.freeze));
  const PB_BUMPERS=Object.freeze([[500,230,24],[740,230,24],[620,310,26]].map(Object.freeze));
  const PB_DROPS=Object.freeze([0,1,2,3].map(i=>Object.freeze([395,300+i*30,395,326+i*30])));
  function flipperTip(side,a){const [px,py]=PB.pivots[side],s=side?-1:1;return [px+s*Math.cos(a)*PB.flipL,py+Math.sin(a)*PB.flipL];}
  // Collision bille / capsule (segment épaissi) ; vel(t) = vitesse du point de contact. Renvoie la vitesse d'approche.
  function hitSegment(b,x1,y1,x2,y2,rad,e,vel){const dx=x2-x1,dy=y2-y1,l=dx*dx+dy*dy||1,t=clamp(((b.x-x1)*dx+(b.y-y1)*dy)/l,0,1),cx=x1+t*dx,cy=y1+t*dy;
    let nx=b.x-cx,ny=b.y-cy;const dd=Math.hypot(nx,ny),R=PB.r+rad;if(dd>=R)return 0;
    if(dd>1e-6){nx/=dd;ny/=dd;}else{nx=-dy/Math.sqrt(l);ny=dx/Math.sqrt(l);}
    const [wx,wy]=vel?vel(t):[0,0],rvx=b.vx-wx,rvy=b.vy-wy,vn=rvx*nx+rvy*ny;b.x=cx+nx*R;b.y=cy+ny*R;
    if(vn<0){b.vx-=(1+e)*vn*nx;b.vy-=(1+e)*vn*ny;return -vn;}return 0;}
  function pinballStep(s,h){const b=s.ball;
    for(let side=0;side<2;side++){const f=s.flip[side],goal=f.on?PB.up:PB.rest,prev=f.a;
      f.a=f.on?Math.max(goal,f.a-PB.wUp*h):Math.min(goal,f.a+PB.wDown*h);f.w=(f.a-prev)/h;}
    b.vy+=(s.g||PB.g)*h;b.x+=b.vx*h;b.y+=b.vy*h;const ev=[];
    for(const w of PB_WALLS)hitSegment(b,w[0],w[1],w[2],w[3],0,.45);
    PB_SLINGS.forEach((w,i)=>{if(hitSegment(b,w[0],w[1],w[2],w[3],2,.3)>80){const [nx,ny]=norm(w[3]-w[1],-(w[2]-w[0]));const sg=i?-1:1;b.vx+=nx*sg*260;b.vy+=ny*sg*260;ev.push('sling');}});
    PB_DROPS.forEach((w,i)=>{if(s.drops[i]&&hitSegment(b,w[0],w[1],w[2],w[3],3,.4)>40){s.drops[i]=false;ev.push('drop');}});
    PB_BUMPERS.forEach(([x,y,R])=>{const dx=b.x-x,dy=b.y-y,dd=Math.hypot(dx,dy);if(dd<R+PB.r&&dd>0){const nx=dx/dd,ny=dy/dd,vn=b.vx*nx+b.vy*ny;b.x=x+nx*(R+PB.r);if(vn<0){b.vx-=2*vn*nx;b.vy-=2*vn*ny;}b.vx+=nx*300;b.vy+=ny*300;b.y=y+ny*(R+PB.r);ev.push('bumper');}});
    for(let side=0;side<2;side++){const f=s.flip[side],[px,py]=PB.pivots[side],[tx,ty]=flipperTip(side,f.a),sg=side?-1:1;
      hitSegment(b,px,py,tx,ty,PB.flipR,.25,t=>[-sg*t*PB.flipL*f.w*Math.sin(f.a),t*PB.flipL*f.w*Math.cos(f.a)]);}
    const sp=Math.hypot(b.vx,b.vy);if(sp>PB.maxV){b.vx*=PB.maxV/sp;b.vy*=PB.maxV/sp;}
    if(b.x>592&&b.x<648&&b.y<95&&b.vy<0&&s.rampArmed){s.rampArmed=false;ev.push('ramp');}
    if(b.y>170)s.rampArmed=true;
    return ev;}
  function pinballState(){return {ball:{x:PB.lane.x,y:PB.lane.y,vx:0,vy:0},flip:[{a:PB.rest,w:0,on:false},{a:PB.rest,w:0,on:false}],drops:[true,true,true,true],rampArmed:true};}
  class PinballGame extends Base{
    constructor(env){super(env,'pinball',['ArrowLeft','ArrowRight','ArrowDown','Space','Enter','KeyD','KeyK','KeyL','KeyF']);
      this.r=rng('pinball|'+this.env.seed);this.s=pinballState();this.s.g=PB.gd[this.d];this.score=0;this.mult=1;this.ballsLeft=PB.balls;this.ballNo=1;this.charge=0;this.idle=0;this.acc=0;this.stuck=0;this.ramps=0;this.msg='Bille 1 : Espace maintenu pour lancer';this.msgT=3;this.dropReset=0;this.flash=0;}
    inLane(){const b=this.s.ball;return b.x>862&&b.y>640;}
    release(code){if((code==='Space'||code==='ArrowDown'||code==='Enter')&&this.inLane()&&this.charge>0)this.launch();}
    launch(){const b=this.s.ball;b.vy=-(650+Math.min(1,this.charge)*850)*(.98+this.r()*.04);b.vx=0;this.charge=0;this.idle=0;}
    add(pts,label){this.score+=pts*this.mult;if(label){this.msg=label;this.msgT=1.6;}}
    update(dt){if(this.finished)return;dt=Math.min(dt,.05);this.time+=dt;if(this.time>=PB.time){this.end('temps');return;}
      if(this.msgT>0)this.msgT-=dt;
      const s=this.s,b=s.ball;s.flip[0].on=!!(this.held.KeyD||this.held.ArrowLeft||this.held.KeyF);s.flip[1].on=!!(this.held.KeyK||this.held.ArrowRight||this.held.KeyL);
      const pl=this.held.Space||this.held.ArrowDown||this.held.Enter;
      if(this.inLane()&&Math.abs(b.vy)<80){if(pl)this.charge=Math.min(1,this.charge+dt/1.1);else{this.idle+=dt;if(this.idle>=4){this.charge=.75;this.launch();}}}
      if(this.dropReset>0){this.dropReset-=dt;if(this.dropReset<=0)s.drops=[true,true,true,true];}
      this.acc+=dt;while(this.acc>=PB.dt){this.acc-=PB.dt;
        for(const e of pinballStep(s,PB.dt)){
          if(e==='bumper')this.add(100);else if(e==='sling')this.add(30);
          else if(e==='drop'){this.add(500);if(s.drops.every(x=>!x)&&this.dropReset<=0){this.mult=Math.min(5,this.mult+1);this.add(2000,`Cibles tombées · multiplicateur ×${this.mult}`);this.dropReset=1.5;}}
          else if(e==='ramp'){this.ramps++;this.add(4000,'Rampe de la Bonne Mère !');if(this.ramps%3===0)this.add(15000,'JACKPOT Bonne Mère !');}}
        if(b.y>730){this.ballsLeft--;this.mult=1;if(this.ballsLeft<=0){this.end('billes');return;}this.ballNo++;Object.assign(b,{x:PB.lane.x,y:PB.lane.y,vx:0,vy:0});this.idle=0;this.charge=0;this.msg=`Bille ${this.ballNo}`;this.msgT=2;break;}}
      if(!this.anchor||hyp(b.x-this.anchor[0],b.y-this.anchor[1])>14||this.inLane()){this.anchor=[b.x,b.y];this.stuck=0;}else{this.stuck+=dt;if(this.stuck>3){this.stuck=0;this.anchor=null;b.vy=-520;b.vx=(b.x<620?1:-1)*120;this.msg='Relance automatique (tilt désactivé)';this.msgT=1.5;}}}
    target(){return PB.targets[this.d];}
    result(){const ok=this.score>=this.target();
      return {score:this.score,rank:rankOf(this.score/this.target(),[[2,'S'],[1.5,'A'],[1,'B'],[.5,'C']]),completed:ok,
        detail:`${this.score} points · objectif ${this.target()} · ${this.ramps} rampe(s) · ${Math.min(PB.balls,this.ballNo)} bille(s) jouée(s) · tilt désactivé`};}
    inspect(){const b=this.s.ball;return {kind:'pinball',ball:{x:b.x,y:b.y,vx:b.vx,vy:b.vy},flip:this.s.flip.map(f=>({a:f.a,on:f.on})),drops:this.s.drops.slice(),
      score:this.score,mult:this.mult,ballsLeft:this.ballsLeft,charge:this.charge,inLane:this.inLane(),target:this.target(),finished:this.finished};}
    draw(g,W,H){bg(g,W,H,this.env,'#0a0814');const hc=this.hc,s=this.s;
      g.fillStyle=hc?'#000':'#160f28';g.beginPath();g.moveTo(380,130);g.lineTo(430,70);g.lineTo(520,40);g.lineTo(760,40);g.lineTo(860,70);g.lineTo(900,130);g.lineTo(900,700);g.lineTo(380,700);g.closePath();g.fill();
      // Bonne Mère stylisée au sommet de la rampe
      g.fillStyle=C.amber;g.fillRect(612,8,16,30);g.beginPath();g.moveTo(604,10);g.lineTo(620,-2+6);g.lineTo(636,10);g.fill();text(g,'BONNE MÈRE',620,58,{size:10,align:'center',color:C.amber});
      g.strokeStyle=hc?'#fff':C.cyan;g.lineWidth=3;for(const w of PB_WALLS){g.beginPath();g.moveTo(w[0],w[1]);g.lineTo(w[2],w[3]);g.stroke();}
      g.strokeStyle=C.magenta;g.lineWidth=5;for(const w of PB_SLINGS){g.beginPath();g.moveTo(w[0],w[1]);g.lineTo(w[2],w[3]);g.stroke();}
      PB_DROPS.forEach((w,i)=>{g.strokeStyle=s.drops[i]?C.amber:C.dim;g.lineWidth=s.drops[i]?7:2;g.beginPath();g.moveTo(w[0],w[1]);g.lineTo(w[2],w[3]);g.stroke();});
      for(const [x,y,R] of PB_BUMPERS){g.fillStyle=C.magenta;g.beginPath();g.arc(x,y,R,0,TAU);g.fill();g.strokeStyle=C.paper;g.lineWidth=3;g.beginPath();g.arc(x,y,R-7,0,TAU);g.stroke();}
      for(let side=0;side<2;side++){const [px,py]=PB.pivots[side],[tx,ty]=flipperTip(side,s.flip[side].a);g.strokeStyle=s.flip[side].on?C.paper:C.amber;g.lineWidth=PB.flipR*2;g.lineCap='round';
        g.beginPath();g.moveTo(px,py);g.lineTo(tx,ty);g.stroke();g.lineCap='butt';}
      if(this.inLane()){g.fillStyle=C.dim;g.fillRect(866,700-this.charge*60,28,this.charge*60);}
      const b=s.ball;g.fillStyle='#e8eef2';g.beginPath();g.arc(b.x,b.y,PB.r,0,TAU);g.fill();g.strokeStyle=C.ink;g.lineWidth=2;g.stroke();
      text(g,String(this.score).padStart(7,'0'),40,70,{size:34,weight:700,color:C.amber});
      text(g,`Objectif ${this.target()}`,40,100,{size:15});
      text(g,`Bille ${Math.min(PB.balls,this.ballNo)}/${PB.balls} · ×${this.mult}`,40,128,{size:18,color:C.cyan,weight:700});
      text(g,`Rampes ${this.ramps} · jackpot toutes les 3`,40,154,{size:14});
      text(g,`${Math.max(0,Math.ceil(PB.time-this.time))} s`,40,180,{size:13,color:C.dim});
      text(g,'Bumper 100 · cible 500',1240,70,{size:13,align:'right',color:C.dim});text(g,'4 cibles = multiplicateur +1',1240,92,{size:13,align:'right',color:C.dim});text(g,'Rampe 4000',1240,114,{size:13,align:'right',color:C.dim});
      if(this.msgT>0)text(g,this.msg,640,690,{size:16,align:'center',weight:700,color:C.paper});
      help(g,'D / ← flipper gauche · K / → flipper droit · Espace maintenu : lanceur · 3 billes, tilt désactivé');}
  }
  function pinballBot(game){
    if(game.finished)return;const m=mem(game),b=game.s.ball;
    if(game.inLane()){hold(game,'KeyD',false);hold(game,'KeyK',false);
      if(game.held.Space){if(game.charge>=.92)hold(game,'Space',false);}else if(Math.abs(b.vy)<60)hold(game,'Space',true);return;}
    hold(game,'Space',false);
    for(let side=0;side<2;side++){const code=side?'KeyK':'KeyD',[px,py]=PB.pivots[side],[tx,ty]=flipperTip(side,PB.rest);
      const near=segDist(b.x,b.y,px,py,tx,ty)<34&&b.vy>-40&&hyp(b.x-px,b.y-py)>22,onSide=side?b.x>622:b.x<618;
      m['t'+side]=(m['t'+side]||0)-1/30;
      if(near&&onSide&&m['t'+side]<=-.12)m['t'+side]=.16;
      hold(game,code,m['t'+side]>0);}
  }

  // =====================================================================
  // AR06 — Darse Skiff GP : skiffs à inertie marine, vagues, bouées à passer du bon côté, 3 IA, 3 tours.
  const SK=Object.freeze({laps:3,time:300,penalty:5,thrust:150,max:200,drag:.45,lat:1.6,turn:1.9,ai:[.82,.9,.99,1.05],need:[3,3,1,1],wave:18,
    finish:[600,470,600,690]});
  const SK_BUOYS=Object.freeze([{x:1050,y:580,u:[.707,.707],side:'bâbord'},{x:1080,y:160,u:[.707,-.707],side:'bâbord'},{x:640,y:260,u:[0,1],side:'tribord'},
    {x:200,y:170,u:[-.707,-.707],side:'bâbord'},{x:220,y:560,u:[-.707,.707],side:'bâbord'}].map(Object.freeze));
  function skiffWaypoint(i){const b=SK_BUOYS[i%SK_BUOYS.length];return [b.x+b.u[0]*58,b.y+b.u[1]*58];}
  function waveAt(x,y,t,ph=0){return [SK.wave*Math.sin(y/90+t*.8+ph),SK.wave*.6*Math.cos(x/120+t*.6+ph)];}
  // Croisement d'une bouée : 'ok' (bon côté), 'wrong' (mauvais côté) ou null.
  function buoyCross(i,ax,ay,bx,by){const b=SK_BUOYS[i],L=220;
    if(segCross(ax,ay,bx,by,b.x,b.y,b.x+b.u[0]*L,b.y+b.u[1]*L))return 'ok';
    if(segCross(ax,ay,bx,by,b.x,b.y,b.x-b.u[0]*L,b.y-b.u[1]*L))return 'wrong';return null;}
  function newSkiff(id,name,color,k){return {id,name,color,x:470-(k>>1)*46,y:540+(k%2)*60,h:0,vx:0,vy:0,lap:0,next:0,penalty:0,finished:null,speed:0,mf:1};}
  function skiffStep(s,input,dt,t,ph=0){const fx=Math.cos(s.h),fy=Math.sin(s.h);let fwd=s.vx*fx+s.vy*fy,lat=-s.vx*fy+s.vy*fx;
    if(input.up)fwd+=SK.thrust*s.mf*dt;if(input.down)fwd-=(fwd>0?140:60)*dt;fwd-=fwd*SK.drag*dt;fwd=clamp(fwd,-40,SK.max*s.mf);
    const steer=(input.right?1:0)-(input.left?1:0);s.h+=steer*SK.turn*dt*clamp(Math.abs(fwd)/80,.3,1);
    lat*=Math.exp(-SK.lat*dt);const nfx=Math.cos(s.h),nfy=Math.sin(s.h);s.vx=nfx*fwd-nfy*lat;s.vy=nfy*fwd+nfx*lat;
    const [wx,wy]=waveAt(s.x,s.y,t,ph);const px=s.x,py=s.y;s.x+=(s.vx+wx)*dt;s.y+=(s.vy+wy)*dt;
    if(s.x<40||s.x>1240){s.x=clamp(s.x,40,1240);s.vx*=-.3;}if(s.y<70||s.y>690){s.y=clamp(s.y,70,690);s.vy*=-.3;}
    s.speed=Math.hypot(s.vx,s.vy);return [px,py];}
  function skiffPilot(s,dt,factor){const [tx,ty]=skiffWaypoint(s.next),want=angDiff(Math.atan2(ty-s.y,tx-s.x),s.h);
    return {up:Math.abs(want)<1.3||s.speed<40,down:Math.abs(want)>1.6&&s.speed>70,left:want<-.06,right:want>.06};}
  class SkiffGame extends Base{
    constructor(env){super(env,'skiff',['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyD']);
      const r=rng('skiff|'+this.env.seed);this.player=newSkiff('p','Vous',C.cyan,0);
      this.ai=[['Calanque',C.magenta],['Frioul',C.amber],['Pharo','#7bd88f']].map(([n,c],k)=>{const s=newSkiff('a'+k,n,c,k+1);s.mf=SK.ai[this.d]*(.97+r()*.06);return s;});
      this.phase=r()*TAU;this.boats=[this.player,...this.ai];this.msg='Départ !';this.msgT=2;}
    input(){return {up:!!(this.held.ArrowUp||this.held.Space),down:!!this.held.ArrowDown,left:!!this.held.ArrowLeft,right:!!this.held.ArrowRight};}
    progress(s){if(s.finished!=null)return 1e6-s.finished;const [wx,wy]=skiffWaypoint(s.next);return (s.lap*SK_BUOYS.length+s.next)*2000-Math.hypot(wx-s.x,wy-s.y);}
    update(dt){if(this.finished)return;dt=Math.min(dt,.05);this.time+=dt;if(this.msgT>0)this.msgT-=dt;
      for(const s of this.boats){if(s.finished!=null)continue;const inp=s===this.player?this.input():skiffPilot(s,dt);const [px,py]=skiffStep(s,inp,dt,this.time,this.phase);
        if(s.next<SK_BUOYS.length){const c=buoyCross(s.next,px,py,s.x,s.y);if(c){if(c==='wrong'){s.penalty+=SK.penalty;if(s===this.player){this.msg=`Mauvais côté ! +${SK.penalty} s`;this.msgT=2;}}s.next++;}}
        else if(px<SK.finish[0]&&s.x>=SK.finish[0]&&s.y>SK.finish[1]&&s.y<SK.finish[3]){s.lap++;s.next=0;if(s.lap>=SK.laps)s.finished=this.time+s.penalty;else if(s===this.player){this.msg=`Tour ${s.lap+1}/${SK.laps}`;this.msgT=1.5;}}
        for(const bu of SK_BUOYS){const dx=s.x-bu.x,dy=s.y-bu.y,dd=Math.hypot(dx,dy);if(dd<22&&dd>0){s.x=bu.x+dx/dd*22;s.y=bu.y+dy/dd*22;s.vx*=.6;s.vy*=.6;}}}
      for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){const a=this.boats[i],b=this.boats[j],dx=b.x-a.x,dy=b.y-a.y,dd=Math.hypot(dx,dy);if(dd>0&&dd<26){const k=(26-dd)/2/dd;a.x-=dx*k;a.y-=dy*k;b.x+=dx*k;b.y+=dy*k;a.vx*=.95;a.vy*=.95;b.vx*=.95;b.vy*=.95;}}
      if(this.player.finished!=null||this.time>=SK.time)this.end(this.player.finished!=null?'arrivée':'temps');}
    standing(){return this.boats.slice().sort((a,b)=>this.progress(b)-this.progress(a));}
    position(){return this.standing().indexOf(this.player)+1;}
    result(){const p=this.player,done=p.finished!=null,pos=this.position(),need=SK.need[this.d];
      const score=done?Math.round(Math.max(0,300-p.finished)*300+(5-pos)*15000):Math.round(p.lap*8000+p.next*1200);
      return {score,rank:rankOf(score,[[100000,'S'],[85000,'A'],[70000,'B'],[40000,'C']]),completed:done&&pos<=need,
        detail:done?`Arrivée ${pos}ᵉ sur 4 (objectif top ${need}) · ${p.finished.toFixed(1)} s dont ${p.penalty} s de pénalité`:`Course non terminée · tour ${p.lap+1}`};}
    inspect(){const p=this.player;return {kind:'skiff',boat:{x:p.x,y:p.y,h:p.h,speed:p.speed,lap:p.lap,next:p.next,penalty:p.penalty},waypoint:skiffWaypoint(p.next),
      position:this.position(),time:this.time,finished:this.finished};}
    draw(g,W,H){bg(g,W,H,this.env,'#06202c');const hc=this.hc,t=this.rm?0:this.time;
      g.fillStyle=hc?'#000':'#2b2a26';g.fillRect(0,0,W,60);g.fillRect(0,0,30,H);g.fillRect(1250,0,30,H);g.fillRect(0,700,W,20);
      if(!hc){g.strokeStyle='#0e3b4c';g.lineWidth=2;for(let y=90;y<700;y+=40)for(let x=60;x<1240;x+=80){const o=Math.sin(y/90+t*.8+this.phase)*8;g.beginPath();g.moveTo(x+o,y);g.quadraticCurveTo(x+o+12,y-6,x+o+24,y);g.stroke();}}
      g.strokeStyle=C.paper;g.lineWidth=3;g.setLineDash([8,8]);g.beginPath();g.moveTo(SK.finish[0],SK.finish[1]);g.lineTo(SK.finish[2],SK.finish[3]);g.stroke();g.setLineDash([]);
      SK_BUOYS.forEach((b,i)=>{const nx=i===this.player.next;g.strokeStyle=C.dim;g.lineWidth=1;g.beginPath();g.moveTo(b.x,b.y);g.lineTo(b.x+b.u[0]*70,b.y+b.u[1]*70);g.stroke();
        g.fillStyle=b.side==='bâbord'?C.red:'#7bd88f';g.beginPath();if(b.side==='bâbord'){g.arc(b.x,b.y,12,0,TAU);}else{g.moveTo(b.x,b.y-14);g.lineTo(b.x+12,b.y+10);g.lineTo(b.x-12,b.y+10);g.closePath();}g.fill();
        if(nx){g.strokeStyle=C.amber;g.lineWidth=3;g.beginPath();g.arc(b.x,b.y,22,0,TAU);g.stroke();const [wx,wy]=skiffWaypoint(i);g.beginPath();g.arc(wx,wy,6,0,TAU);g.stroke();}
        text(g,String(i+1),b.x,b.y-20,{size:12,align:'center'});});
      for(const s of this.boats){g.save();g.translate(s.x,s.y);g.rotate(s.h);g.fillStyle=s.color;g.beginPath();g.moveTo(18,0);g.lineTo(-12,-7);g.lineTo(-12,7);g.closePath();g.fill();
        if(s===this.player){g.strokeStyle=C.paper;g.lineWidth=2;g.stroke();}g.restore();}
      const p=this.player;text(g,`TOUR ${Math.min(SK.laps,p.lap+1)}/${SK.laps} · bouée ${Math.min(SK_BUOYS.length,p.next+1)}/${SK_BUOYS.length}`,40,40,{size:20,weight:700,color:C.cyan});
      text(g,`POSITION ${this.position()}/4 · objectif top ${SK.need[this.d]}`,460,40,{size:18,weight:700,color:C.amber});
      text(g,`${this.time.toFixed(1)} s · pénalités ${p.penalty} s`,880,40,{size:16});
      this.standing().forEach((s,i)=>text(g,`${i+1}. ${s.name}`,1120,90+i*20,{size:13,color:s===p?C.cyan:C.paper}));
      if(this.msgT>0)text(g,this.msg,640,380,{size:26,weight:700,align:'center'});
      help(g,'↑ / Espace moteur · ↓ freiner · ←→ barre · ● rouge à bâbord (gauche), ▲ vert à tribord (droite) · trait gris = côté de passage');}
  }
  function skiffBot(game){if(game.finished)return;const p=game.player;const inp=skiffPilot(p,1/30);
    hold(game,'ArrowUp',inp.up);hold(game,'ArrowDown',inp.down);hold(game,'ArrowLeft',inp.left);hold(game,'ArrowRight',inp.right);}

  // =====================================================================
  // LO04 — Mini Circuit : voitures télécommandées sur table, bosses, virages relevés, boost limité, fantôme du meilleur tour.
  const RC=Object.freeze({laps:5,time:240,width:64,accel:380,max:300,drag:.5,turn:3.1,grip:8,bankGrip:15,offMax:120,boost:3,ai:[.8,.87,.94,.99],
    bumps:[[26,31],[112,117]],banked:[[36,58],[124,146]]});
  const RC_TRACK=Object.freeze((()=>{const n=180,pts=[];for(let i=0;i<n;i++){const t=i/n*TAU;pts.push(Object.freeze([640+430*Math.cos(t)+60*Math.cos(2*t),380+235*Math.sin(t)-45*Math.sin(3*t)]));}return pts;})());
  const inZone=(i,zones)=>zones.some(([a,b])=>i>=a&&i<=b);
  function rcNearest(x,y,hint){const n=RC_TRACK.length;let best=0,bd=Infinity;const range=hint==null?[...Array(n).keys()]:Array.from({length:31},(_,k)=>(hint-10+k+n)%n);
    for(const i of range){const d=(RC_TRACK[i][0]-x)**2+(RC_TRACK[i][1]-y)**2;if(d<bd){bd=d;best=i;}}return {i:best,dist:Math.sqrt(bd)};}
  function newRc(id,name,color,k){const [x0,y0]=RC_TRACK[0],[x1,y1]=RC_TRACK[2],h=Math.atan2(y1-y0,x1-x0),back=-(k>>1)*34,side=(k%2?1:-1)*15;
    return {id,name,color,x:x0+Math.cos(h)*back-Math.sin(h)*side,y:y0+Math.sin(h)*back+Math.cos(h)*side,h,vx:0,vy:0,idx:0,cp:0,lap:0,lapStart:0,lapTimes:[],progress:0,finished:null,speed:0,off:false,air:0,onBump:false,boost:RC.boost,boosting:false,mf:1};}
  function rcStep(c,input,dt,clock){const n=RC_TRACK.length,near=rcNearest(c.x,c.y,c.idx);c.idx=near.i;c.off=near.dist>RC.width/2;
    const bank=inZone(c.idx,RC.banked),bump=inZone(c.idx,RC.bumps);
    if(c.air>0){c.air-=dt;c.x+=c.vx*dt;c.y+=c.vy*dt;}
    else{if(bump&&!c.onBump&&c.speed>190)c.air=.32;c.onBump=bump;
      const fx=Math.cos(c.h),fy=Math.sin(c.h);let fwd=c.vx*fx+c.vy*fy,lat=-c.vx*fy+c.vy*fx;
      c.boosting=!!input.boost&&c.boost>0&&!c.off;if(c.boosting)c.boost=Math.max(0,c.boost-dt);
      const max=c.off?RC.offMax:RC.max*c.mf*(c.boosting?1.3:1);
      if(input.up)fwd+=RC.accel*(c.boosting?1.6:1)*dt;if(input.down)fwd-=(fwd>0?560:200)*dt;fwd-=fwd*RC.drag*dt;
      if(fwd>max)fwd+=(max-fwd)*Math.min(1,4*dt);fwd=clamp(fwd,-100,RC.max*1.3);
      if(bump&&c.speed<=190)fwd*=1-.6*dt;
      const steer=(input.right?1:0)-(input.left?1:0);c.h+=steer*RC.turn*(bank?1.2:1)*dt*clamp(Math.abs(fwd)/180,0,1)*Math.sign(fwd||1);
      lat*=Math.exp(-(bank?RC.bankGrip:RC.grip)*dt);const nfx=Math.cos(c.h),nfy=Math.sin(c.h);c.vx=nfx*fwd-nfy*lat;c.vy=nfy*fwd+nfx*lat;c.x+=c.vx*dt;c.y+=c.vy*dt;}
    c.x=clamp(c.x,30,1250);c.y=clamp(c.y,70,700);c.speed=Math.hypot(c.vx,c.vy);
    const q=Math.floor(c.idx/(n/4));if(q===(c.cp+1)%4){c.cp=q;if(q===0){c.lap++;c.lapTimes.push(clock-c.lapStart);c.lapStart=clock;}}
    c.progress=c.lap*n+(c.lap===0&&c.cp===0&&c.idx>n*.75?c.idx-n:c.idx);return c;}
  function rcPilot(c,factor,offset=0){const n=RC_TRACK.length,look=(c.idx+7)%n,[tx,ty]=RC_TRACK[look],[ax,ay]=RC_TRACK[(c.idx+15)%n],[px,py]=RC_TRACK[(look+n-1)%n];
    const [nx,ny]=norm(-(ty-py),tx-px),gx=tx+nx*offset,gy=ty+ny*offset;const want=angDiff(Math.atan2(gy-c.y,gx-c.x),c.h);
    const bend=Math.abs(angDiff(Math.atan2(ay-ty,ax-tx),Math.atan2(ty-c.y,tx-c.x)));
    const target=RC.max*factor*(1-.4*clamp(bend/1.2,0,1))*(inZone(c.idx,RC.banked)?1.1:1);
    return {up:c.speed<target,down:c.speed>target+50,left:want<-.05,right:want>.05,boost:bend<.12&&!inZone((c.idx+12)%n,RC.bumps)&&c.speed>150};}
  class RcGame extends Base{
    constructor(env){super(env,'rc-circuit',['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyD','KeyK']);
      const r=rng('rc|'+this.env.seed);this.player=newRc('p','Vous',C.cyan,2);
      this.ai=[['Turbo Panier',C.magenta],['Mini Mistral',C.amber],['Gabian RC','#7bd88f']].map(([nm,col],k)=>{const c=newRc('a'+k,nm,col,[0,1,3][k]);c.mf=RC.ai[this.d]*(.97+r()*.05);c.offset=(r()-.5)*20;return c;});
      this.cars=[this.player,...this.ai];this.rec=[];this.recT=0;this.ghost=null;this.best=null;}
    input(){return {up:!!this.held.ArrowUp||!!this.held.KeyD,down:!!this.held.ArrowDown,left:!!this.held.ArrowLeft,right:!!this.held.ArrowRight,boost:!!(this.held.Space||this.held.KeyK)};}
    update(dt){if(this.finished)return;dt=Math.min(dt,.05);this.time+=dt;const p=this.player;
      for(const c of this.cars){if(c.finished!=null)continue;const lap=c.lap;rcStep(c,c===p?this.input():rcPilot(c,c.mf,c.offset),dt,this.time);
        if(c===p){if(c.lap>lap){const lt=c.lapTimes[c.lapTimes.length-1];if(this.best==null||lt<this.best){this.best=lt;this.ghost=this.rec;}this.rec=[];this.recT=0;}
          this.recT+=dt;if(this.recT>=.05||!this.rec.length){this.recT=0;this.rec.push([c.x,c.y,c.h]);}}
        if(c.lap>=RC.laps)c.finished=this.time;}
      for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){const a=this.cars[i],b=this.cars[j];if(a.air>0||b.air>0)continue;const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
        if(d>0&&d<20){const k=(20-d)/2/d;a.x-=dx*k;a.y-=dy*k;b.x+=dx*k;b.y+=dy*k;a.vx*=.97;a.vy*=.97;b.vx*=.97;b.vy*=.97;}}
      if(p.finished!=null||this.time>=RC.time)this.end(p.finished!=null?'arrivée':'temps');}
    standing(){return this.cars.slice().sort((a,b)=>(a.finished??1e9)-(b.finished??1e9)||b.progress-a.progress);}
    position(){return this.standing().indexOf(this.player)+1;}
    result(){const p=this.player,done=p.finished!=null,pos=this.position();
      const score=done?Math.round(Math.max(0,RC.time-p.finished)*600+(4-pos)*20000):Math.round(p.lap*9000+p.cp*2000);
      return {score,rank:rankOf(score,[[170000,'S'],[150000,'A'],[125000,'B'],[90000,'C']]),completed:done&&pos===1,
        detail:done?`Arrivée ${pos}ᵉ sur 4 · ${p.finished.toFixed(2)} s · meilleur tour ${this.best!=null?this.best.toFixed(2):'—'} s`:`Course non terminée · tour ${p.lap+1}/${RC.laps}`};}
    inspect(){const p=this.player;return {kind:'rc-circuit',car:{x:p.x,y:p.y,h:p.h,speed:p.speed,lap:p.lap,idx:p.idx,boost:p.boost,air:p.air,off:p.off},
      position:this.position(),best:this.best,time:this.time,finished:this.finished};}
    draw(g,W,H){bg(g,W,H,this.env,'#1a120c');const hc=this.hc;
      g.fillStyle=hc?'#000':'#2c2119';g.fillRect(60,70,1160,630);g.strokeStyle=hc?'#fff':'#5a4532';g.lineWidth=4;g.strokeRect(60,70,1160,630);
      const path=(a=0,b=RC_TRACK.length-1,close=true)=>{g.beginPath();for(let i=a;i<=b;i++){const [x,y]=RC_TRACK[i%RC_TRACK.length];i===a?g.moveTo(x,y):g.lineTo(x,y);}if(close)g.closePath();};
      g.lineJoin='round';g.strokeStyle=hc?'#fff':'#40362d';g.lineWidth=RC.width+10;path();g.stroke();g.strokeStyle=hc?'#222':'#1d1d22';g.lineWidth=RC.width;path();g.stroke();
      g.strokeStyle=C.magenta+'aa';g.lineWidth=RC.width;for(const [a,b] of RC.banked){path(a,b,false);g.stroke();}
      g.strokeStyle=C.amber;g.lineWidth=RC.width;g.setLineDash([6,6]);for(const [a,b] of RC.bumps){path(a,b,false);g.stroke();}g.setLineDash([]);
      const [sx,sy]=RC_TRACK[0];g.fillStyle=C.paper;g.fillRect(sx-3,sy-RC.width/2,6,RC.width);
      if(this.ghost&&this.ghost.length){const lt=this.time-this.player.lapStart,k=Math.min(this.ghost.length-1,Math.floor(lt/.05)),[gx,gy,gh]=this.ghost[k];
        g.save();g.translate(gx,gy);g.rotate(gh);g.strokeStyle=C.cyan+'88';g.lineWidth=2;g.strokeRect(-11,-6,22,12);g.restore();}
      for(const c of this.cars){const s=c.air>0?1.25:1;g.save();g.translate(c.x,c.y);g.rotate(c.h);g.scale(s,s);g.fillStyle=c.color;g.fillRect(-11,-6,22,12);g.fillStyle=C.ink;g.fillRect(3,-4,5,8);
        if(c===this.player){g.strokeStyle=C.paper;g.lineWidth=2;g.strokeRect(-13,-8,26,16);}g.restore();
        if(c.boosting&&!this.rm){g.fillStyle=C.amber+'88';g.beginPath();g.arc(c.x-Math.cos(c.h)*14,c.y-Math.sin(c.h)*14,4,0,TAU);g.fill();}}
      const p=this.player;text(g,`TOUR ${Math.min(RC.laps,p.lap+1)}/${RC.laps}`,40,40,{size:20,weight:700,color:C.cyan});
      text(g,`POSITION ${this.position()}/4`,260,40,{size:18,weight:700,color:C.amber});
      text(g,`${this.time.toFixed(2)} s · meilleur tour ${this.best!=null?this.best.toFixed(2):'—'} (fantôme)`,460,40,{size:15});
      g.fillStyle=C.dim;g.fillRect(1000,28,200,12);g.fillStyle=C.amber;g.fillRect(1000,28,200*p.boost/RC.boost,12);text(g,'BOOST',990,40,{size:12,align:'right',color:C.amber});
      this.standing().forEach((c,i)=>text(g,`${i+1}. ${c.name}`,1100,110+i*20,{size:13,color:c===p?C.cyan:C.paper}));
      help(g,'↑ accélérer · ↓ freiner · ←→ braquer · Espace boost (3 s par course) · magenta = virage relevé, ambre = bosse');}
  }
  function rcBot(game){if(game.finished)return;const inp=rcPilot(game.player,.99);
    hold(game,'ArrowUp',inp.up);hold(game,'ArrowDown',inp.down);hold(game,'ArrowLeft',inp.left);hold(game,'ArrowRight',inp.right);hold(game,'Space',inp.boost&&game.player.lap>=1);}

  // =====================================================================
  const mod=(id,Game,controls,options,bot)=>Object.freeze({id,kind:'arcade',controls,options:options||(()=>[]),create:env=>new Game(env),bot});
  const MODULES=Object.freeze({
    football:mod('football',FootballGame,['Flèches : courir (joueur le plus proche du ballon, changement auto)','D passe · Espace maintenu tir (↑↓ visée) · F tacle','5 contre 5, 2 × 90 s, tirs au but si égalité ; gagner le match'],null,footballBot),
    babyfoot:mod('babyfoot',BabyfootGame,['↑↓ déplacer la barre active · ←→ changer de barre (sinon auto)','Espace ou D : frapper (rotation de la barre)','Premier à 7 buts ou 4 minutes contre l’IA'],null,babyfootBot),
    batting:mod('batting',BattingGame,['↑↓ hauteur de batte · Espace : frapper au passage du marbre','Lancers lents ●, rapides ▲, courbes ◆ ; vent fictif affiché','3 manches de 10 lancers ; franchir le mur du Vieux-Port assez de fois'],null,battingBot),
    bowling:mod('bowling',BowlingGame,['←→ viser · ↑↓ effet','Espace : lancer la jauge puis valider la puissance','10 frames, règles officielles ; atteindre le score objectif'],null,bowlingBot),
    darts:mod('darts',DartsGame,['Flèches : viser · D maintenu : retenir son souffle','Espace : lancer (3 fléchettes par volée)','301 double-out contre l’IA ; bust = retour au score de début de volée'],null,dartsBot),
    pinball:mod('pinball',PinballGame,['D ou ← : flipper gauche · K ou → : flipper droit','Espace maintenu puis relâché : lanceur','3 billes ; atteindre le score objectif (tilt désactivé)'],null,pinballBot),
    skiff:mod('skiff',SkiffGame,['↑ ou Espace : moteur · ↓ freiner · ←→ barre','Bouées rondes à bâbord, triangles à tribord (sinon +5 s)','3 tours contre 3 IA ; finir dans le top demandé'],null,skiffBot),
    'rc-circuit':mod('rc-circuit',RcGame,['↑ accélérer · ↓ freiner · ←→ braquer','Espace : boost limité (3 s) · fantôme du meilleur tour','5 tours sur la table contre 3 voitures ; finir 1ᵉʳ'],null,rcBot)
  });
  const API=Object.freeze({version:'0.79.0',MODULES,rng,hash,
    football:{FB,FB_AI,penaltyResult,shootoutWinner,fbHome,FootballGame},
    babyfoot:{BF,BF_RODS,BF_AI,bfMen,bfRange,bfGoal,bfKickVector,BabyfootGame},
    batting:{BAT,PITCH_TYPES,batPitch,pitchY,pitchDuration,batHit,BattingGame},
    bowling:{BOWL,PIN_SPOTS,bowlingFrames,bowlingScore,bowlWorld,bowlStep,bowlSimulate,BowlingGame},
    darts:{DART,DART_ORDER,dartScore,apply301,dartTarget,dartPos,DartsGame},
    pinball:{PB,PB_WALLS,PB_BUMPERS,pinballState,pinballStep,hitSegment,flipperTip,PinballGame},
    skiff:{SK,SK_BUOYS,skiffWaypoint,buoyCross,waveAt,skiffStep,SkiffGame},
    rc:{RC,RC_TRACK,rcNearest,rcStep,rcPilot,RcGame},
    bowlingScore,dartScore,apply301});
  root.__SOMA_ARCADE79_SPORT__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
