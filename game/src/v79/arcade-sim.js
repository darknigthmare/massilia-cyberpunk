/* SOMA v79 arcade — simulation, puzzle, gestion : MA13 Tram Express 2197 (conduite), MA14 Ferry des Îles (manœuvre),
 * MA17 Savon Factory (puzzle d'usine), MA18 Santons Synthétiques (placement), MA19 Marché du Soleil (gestion d'étal).
 * Marseille 2197 fictive : lignes, arrêts, navires, personnages et marques fictifs ; crédits fictifs sans valeur.
 * Tout hasard est un PRNG déterministe affiché (graine) : aucun taux caché, aucun pari, aucun paiement.
 * Coordonnées virtuelles 1280×720 ; les cœurs de règles sont purs et exportés pour Node. */
(function(root){
  'use strict';
  const C={cyan:'#59d9d2',magenta:'#df5ca4',amber:'#e7ba74',ink:'#071016',paper:'#eee9dd',dim:'#5d6b70',panel:'#0d1c22',red:'#d77161',green:'#7bd88f',violet:'#a58cff'};
  const DIFFS=['initiation','normal','expert','master'];
  const dIndex=d=>Math.max(0,DIFFS.indexOf(d));
  function hash(text){let h=2166136261>>>0;for(const ch of String(text)){h^=ch.codePointAt(0);h=Math.imul(h,16777619)>>>0;}return h>>>0;}
  function rng(seed){let a=(typeof seed==='number'?seed:hash(seed))>>>0;
    return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rankOf=(score,table)=>table.find(([min])=>score>=min)?.[1]||'D';
  function text(g,s,x,y,{size=16,color=C.paper,align='left',weight=400}={}){g.font=`${weight} ${size}px monospace`;g.fillStyle=color;g.textAlign=align;g.fillText(s,x,y);}
  function bg(g,W,H,env,col='#071016'){g.fillStyle=env?.settings?.highContrast?'#000':col;g.fillRect(0,0,W,H);}
  const hc=env=>!!env?.settings?.highContrast;
  function panel(g,x,y,w,h,env,stroke=C.cyan){g.fillStyle=hc(env)?'#000':C.panel;g.fillRect(x,y,w,h);g.strokeStyle=stroke;g.lineWidth=hc(env)?3:2;g.strokeRect(x,y,w,h);}
  function shape(g,kind,x,y,r,color,stroke){
    g.fillStyle=color;g.beginPath();
    if(kind==='circle'||kind==='ring')g.arc(x,y,r,0,Math.PI*2);
    else if(kind==='oval')g.ellipse(x,y,r,r*.66,0,0,Math.PI*2);
    else if(kind==='square'||kind==='stripes')g.rect(x-r*.8,y-r*.8,r*1.6,r*1.6);
    else if(kind==='triangle'){g.moveTo(x,y-r);g.lineTo(x+r*.95,y+r*.75);g.lineTo(x-r*.95,y+r*.75);g.closePath();}
    else if(kind==='diamond'){g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath();}
    else if(kind==='hex'){for(let i=0;i<6;i++){const a=Math.PI/3*i;g[i?'lineTo':'moveTo'](x+r*Math.cos(a),y+r*Math.sin(a));}g.closePath();}
    else if(kind==='star'){for(let i=0;i<10;i++){const a=-Math.PI/2+Math.PI/5*i,q=i%2?r*.45:r;g[i?'lineTo':'moveTo'](x+q*Math.cos(a),y+q*Math.sin(a));}g.closePath();}
    else if(kind==='house'){g.moveTo(x-r*.8,y+r*.8);g.lineTo(x-r*.8,y-r*.1);g.lineTo(x,y-r);g.lineTo(x+r*.8,y-r*.1);g.lineTo(x+r*.8,y+r*.8);g.closePath();}
    g.fill();
    if(kind==='ring'){g.fillStyle=C.ink;g.beginPath();g.arc(x,y,r*.5,0,Math.PI*2);g.fill();}
    if(kind==='stripes'){g.fillStyle=C.ink;for(let i=0;i<3;i++)g.fillRect(x-r*.8,y-r*.5+i*r*.5,r*1.6,r*.14);}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=2;g.beginPath();
      if(kind==='circle'||kind==='ring')g.arc(x,y,r,0,Math.PI*2);else if(kind==='oval')g.ellipse(x,y,r,r*.66,0,0,Math.PI*2);else g.rect(x-r,y-r,r*2,r*2);g.stroke();}
  }
  // Mémoire des pilotes automatiques : hors de l'état du jeu (le bot n'écrit jamais dans le jeu).
  const botMem=new WeakMap();
  const mem=game=>{let m=botMem.get(game);if(!m){m={held:{},cool:0};botMem.set(game,m);}return m;};
  const press=(game,code)=>{game.key(code,true,{repeat:false});game.key(code,false,{repeat:false});};
  function hold(game,code,want){const m=mem(game);if(!!m.held[code]!==want){m.held[code]=want;game.key(code,want,{repeat:false});}}
  const wrapA=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a;};

  // =====================================================================
  // MA13 — Tram Express 2197 : ligne fictive T-Hikari, 8 arrêts, manipulateur à crans.
  const TRAM=Object.freeze({traction:.55,worksLimit:7,worksLen:110,brake:.45,maxNotch:3,minNotch:-4,drag:.04,vmax:22,zone:30,dwell:3,length:32,
    tol:[6,4,3,2],slack:[1.32,1.22,1.14,1.08],timeLimit:355,comfortA:1.25,need:6});
  const TRAM_STOPS=Object.freeze([{name:'Passage Hikari',x:90},{name:'Cours Julien',x:300},{name:'Noailles Néon',x:520},{name:'Canebière 2197',x:740},
    {name:'Réformés',x:950},{name:'Belsunce Data',x:1170},{name:'Halles du Port',x:1390},{name:'Vieux-Port',x:1600}].map(Object.freeze));
  const TRAM_LIMITS=Object.freeze([[0,12],[200,16],[410,14],[630,18],[850,13],[1060,17],[1270,15],[1500,11]].map(Object.freeze));
  function tramLimit(x,works){let v=TRAM_LIMITS[0][1];for(const [from,l] of TRAM_LIMITS)if(x>=from)v=l;if(works&&x>=works.from&&x<works.to)v=Math.min(v,TRAM.worksLimit);return v;}
  function tramWorks(seed){const r=rng('tram|'+seed),i=1+Math.floor(r()*6),a=TRAM_STOPS[i].x+40,b=TRAM_STOPS[i+1].x-TRAM.worksLen-60;const from=Math.round(a+r()*(b-a));return {from,to:from+TRAM.worksLen};}
  function tramAccel(notch,v){const drag=v>0?TRAM.drag:0;
    if(notch>0)return notch*TRAM.traction*(1-v/TRAM.vmax)-drag;if(notch<0)return notch*TRAM.brake-drag;return drag?-drag:0;}
  function tramSchedule(d,works){const out=[];let t=0,x=0;const a=1;
    for(const s of TRAM_STOPS){const dist=s.x-x;let vm=Infinity;for(let p=x;p<=s.x;p+=10)vm=Math.min(vm,tramLimit(p));
      if(works&&works.from>=x&&works.to<=s.x)t+=(works.to-works.from)*(1/TRAM.worksLimit-1/vm)*TRAM.slack[clamp(d,0,3)];
      const tt=dist>=vm*vm/a?dist/vm+vm/a:2*Math.sqrt(dist/a);t+=tt*TRAM.slack[clamp(d,0,3)];out.push(Math.round(t));t+=TRAM.dwell;x=s.x;}
    return out;}
  function tramStopScore(err,tol,delay){return {precision:Math.round(100*Math.max(0,1-err/(2*tol))),punctuality:Math.round(Math.max(0,100-Math.abs(delay)*4)),ok:err<=tol};}
  function tramTotal(stops,comfort,over,penalty){const served=stops.filter(r=>!r.missed).length;
    return Math.max(0,Math.round(stops.reduce((s,r)=>s+r.precision+r.punctuality,0)+comfort*3*served/TRAM_STOPS.length-over*10-penalty));}

  class TramGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);this.tol=TRAM.tol[this.d];this.works=tramWorks(env.seed);this.sched=tramSchedule(this.d,this.works);
      this.x=0;this.v=0;this.a=0;this.notch=0;this.time=0;this.next=0;this.doors=0;this.stops=[];this.comfort=100;this.over=0;this.penalty=0;
      this.lastNotch=-9;this.msg='Départ : ↑ pour la traction';this.finished=false;this.reason='';}
    setNotch(n){n=clamp(n,TRAM.minNotch,TRAM.maxNotch);if(n===this.notch)return;
      if(this.v>0&&this.time-this.lastNotch<.35)this.comfort=Math.max(0,this.comfort-1.5);this.lastNotch=this.time;this.notch=n;}
    key(code,down,ev){
      const mine=['ArrowUp','ArrowDown','Space','Enter','KeyD','KeyF'].includes(code);
      if(!down||ev?.repeat||this.finished)return mine;
      if(code==='ArrowUp'||code==='KeyF')this.setNotch(this.notch+1);
      else if(code==='ArrowDown'||code==='KeyD')this.setNotch(this.notch-1);
      else if(code==='Space'||code==='Enter')this.doorAction();
      return mine;}
    pointer(type,x,y){if(type!=='down')return;if(x>1150&&y>110&&y<430)this.setNotch(y<270?this.notch+1:this.notch-1);else if(y>460&&y<600)this.doorAction();}
    doorAction(){
      if(this.doors>0||this.finished)return;if(this.v>0){this.msg='Portes : arrêt complet requis';return;}
      const s=TRAM_STOPS[this.next];if(!s)return;const err=Math.abs(this.x-s.x);if(err>TRAM.zone){this.msg='Hors quai : portes verrouillées';return;}
      const delay=this.time-this.sched[this.next],sc=tramStopScore(err,this.tol,delay);
      this.stops.push({stop:this.next,name:s.name,err:+err.toFixed(2),delay:+delay.toFixed(1),...sc});
      this.msg=`${s.name} : ${sc.ok?'arrêt réussi':'hors tolérance'} · écart ${err.toFixed(1)} m · ${delay>=0?'+':''}${delay.toFixed(0)} s`;
      this.doors=TRAM.dwell;this.next++;}
    end(reason){this.finished=true;this.reason=reason;}
    update(dt){
      if(this.finished)return;this.time+=dt;
      if(this.doors>0){this.doors-=dt;this.a=0;if(this.doors<=0){this.doors=0;if(this.next>=TRAM_STOPS.length){this.end('Terminus Vieux-Port');return;}}}
      else{
        const a=tramAccel(this.notch,this.v);this.v=Math.max(0,this.v+a*dt);this.x+=this.v*dt;this.a=this.v>0?a:Math.max(0,a);
        if(this.v>0&&Math.abs(this.a)>TRAM.comfortA)this.comfort=Math.max(0,this.comfort-(Math.abs(this.a)-TRAM.comfortA)*dt*12);
        const lim=tramLimit(this.x,this.works);
        if(this.v>lim+.3){this.over+=dt;if(this.v>lim+3&&this.notch>TRAM.minNotch){this.notch=TRAM.minNotch;this.penalty+=40;this.msg='Survitesse : freinage d’urgence automatique';}}
        const s=TRAM_STOPS[this.next];
        if(s&&this.x>s.x+TRAM.zone){this.stops.push({stop:this.next,name:s.name,err:null,delay:null,precision:0,punctuality:0,ok:false,missed:true});
          this.msg=`${s.name} : arrêt brûlé`;this.next++;if(this.next>=TRAM_STOPS.length){this.end('Terminus dépassé');return;}}
      }
      if(this.time>=TRAM.timeLimit)this.end('Fin de service');}
    okCount(){return this.stops.filter(s=>s.ok).length;}
    result(){const ok=this.okCount(),last=this.stops.find(s=>s.stop===TRAM_STOPS.length-1),terminus=!!last&&!last.missed;
      const score=tramTotal(this.stops,this.comfort,this.over,this.penalty);
      return {score,rank:rankOf(score,[[1750,'S'],[1450,'A'],[1050,'B'],[500,'C']]),completed:terminus&&ok>=TRAM.need,
        detail:`${ok}/8 arrêts réussis (tolérance ±${this.tol} m) · confort ${Math.round(this.comfort)} % · survitesse ${this.over.toFixed(1)} s · ${this.reason||'en service'}`};}
    inspect(){return {kind:'tram',x:+this.x.toFixed(2),v:+this.v.toFixed(3),notch:this.notch,next:this.next,doors:+this.doors.toFixed(2),time:+this.time.toFixed(2),
      limit:tramLimit(this.x,this.works),tol:this.tol,schedule:this.sched.slice(),stops:this.stops.map(s=>({...s})),comfort:+this.comfort.toFixed(1),over:+this.over.toFixed(2),finished:this.finished};}
    draw(g,W,H){
      const env=this.env,S=8,fx=820,px=wx=>fx+(wx-this.x)*S,ty=420;
      bg(g,W,H,env,'#08131a');
      for(let k=Math.floor((this.x-110)/20);k<=Math.floor((this.x+70)/20);k++){const h=hash('tram-b'+k),bh=70+h%150,bx=px(k*20);
        g.fillStyle=hc(env)?'#111':'#10222b';g.fillRect(bx,ty-60-bh,150,bh);
        for(let j=0;j<4;j++)if((h>>j)&1){g.fillStyle=[C.cyan,C.magenta,C.amber][(h>>(j+4))%3]+'99';g.fillRect(bx+16+j*32,ty-50-bh+((h>>(j+8))%4)*16+12,14,8);}}
      g.strokeStyle=C.dim;g.lineWidth=4;g.beginPath();g.moveTo(0,ty+34);g.lineTo(W,ty+34);g.stroke();
      g.strokeStyle=C.dim;g.lineWidth=1;g.beginPath();g.moveTo(0,ty-70);g.lineTo(W,ty-70);g.stroke();
      for(const s of TRAM_STOPS){const sx=px(s.x);if(sx<-500||sx>W+500)continue;
        g.fillStyle=hc(env)?'#333':'#2b2a22';g.fillRect(px(s.x-38),ty+14,38*S,16);
        g.fillStyle=C.cyan+'55';g.fillRect(px(s.x-this.tol),ty-80,this.tol*2*S,120);
        g.strokeStyle=C.magenta;g.lineWidth=3;g.beginPath();g.moveTo(sx,ty-90);g.lineTo(sx,ty+40);g.stroke();
        shape(g,'diamond',sx,ty-100,10,C.magenta);text(g,s.name.toUpperCase(),sx,ty-118,{align:'center',size:15,weight:700,color:C.amber});}
      for(const [from,l] of TRAM_LIMITS){const sx=px(from);if(sx<-40||sx>W+40)continue;
        g.strokeStyle=C.paper;g.lineWidth=2;g.beginPath();g.moveTo(sx,ty+34);g.lineTo(sx,ty-150);g.stroke();
        g.fillStyle=C.paper;g.beginPath();g.arc(sx,ty-168,20,0,7);g.fill();g.strokeStyle=C.red;g.lineWidth=4;g.beginPath();g.arc(sx,ty-168,18,0,7);g.stroke();
        text(g,String(Math.round(l*3.6)),sx,ty-162,{align:'center',size:14,weight:700,color:C.ink});}
      {const w=this.works,a=px(w.from),b=px(w.to);if(b>0&&a<W){g.fillStyle=C.amber+'44';g.fillRect(a,ty+30,b-a,12);g.fillStyle=C.amber;
        for(let k=a;k<b;k+=40)g.fillRect(k,ty+30,20,12);shape(g,'triangle',a,ty-150,18,C.amber,C.ink);text(g,`TRAVAUX ${Math.round(TRAM.worksLimit*3.6)}`,a,ty-122,{align:'center',size:13,weight:700,color:C.amber});}}
      const tx=px(this.x-TRAM.length);g.fillStyle=C.cyan;g.fillRect(tx,ty-50,TRAM.length*S,72);g.fillStyle=C.ink;
      for(let i=0;i<6;i++)g.fillRect(tx+14+i*40,ty-40,28,22);
      for(let i=0;i<3;i++){g.fillStyle=this.doors>0?C.amber:C.magenta;g.fillRect(tx+40+i*84,ty-14,this.doors>0?18:4,34);}
      g.beginPath();g.moveTo(px(this.x),ty-50);g.lineTo(px(this.x)+18,ty-20);g.lineTo(px(this.x),ty+22);g.fillStyle=C.cyan;g.fill();
      g.fillStyle=C.dim;for(let i=0;i<4;i++){g.beginPath();g.arc(tx+30+i*66,ty+26,8,0,7);g.fill();}
      // HUD
      panel(g,0,0,W,80,env);const lim=tramLimit(this.x,this.works),kmh=this.v*3.6,over=this.v>lim+.3;
      text(g,`${kmh.toFixed(0)} km/h`,24,46,{size:34,weight:700,color:over?C.red:C.paper});
      text(g,`limite ${Math.round(lim*3.6)} km/h${over?' ▲ SURVITESSE':''}`,24,70,{size:14,color:over?C.red:C.cyan});
      const s=TRAM_STOPS[this.next];
      text(g,s?`Prochain arrêt : ${s.name} · ${(s.x-this.x).toFixed(1)} m`:'Terminus',300,34,{size:18,weight:700,color:C.amber});
      text(g,s?`Horaire ${this.sched[this.next]} s · montre ${this.time.toFixed(0)} s (${(this.time-this.sched[this.next])>=0?'+':''}${(this.time-this.sched[this.next]).toFixed(0)})`:'',300,60,{size:14});
      text(g,`Arrêts réussis ${this.okCount()}/8 (objectif ${TRAM.need}) · tolérance ±${this.tol} m`,820,34,{size:15});
      text(g,`Confort ${Math.round(this.comfort)} % · service ${Math.max(0,TRAM.timeLimit-this.time).toFixed(0)} s`,820,60,{size:15,color:this.comfort<60?C.red:C.paper});
      panel(g,1170,110,90,330,env,C.amber);text(g,'CRAN',1215,132,{align:'center',size:13,color:C.amber});
      for(let n=TRAM.maxNotch;n>=TRAM.minNotch;n--){const yy=150+(TRAM.maxNotch-n)*36,on=n===this.notch;
        g.fillStyle=on?(n>0?C.cyan:n<0?C.magenta:C.paper):(hc(env)?'#222':'#1c2b31');g.fillRect(1182,yy,66,28);
        text(g,n>0?`T${n}`:n<0?`F${-n}`:'0',1215,yy+20,{align:'center',size:15,weight:on?700:400,color:on?C.ink:C.dim});}
      text(g,this.doors>0?`PORTES OUVERTES ${this.doors.toFixed(1)} s`:'',640,500,{align:'center',size:18,weight:700,color:C.amber});
      // Plan de ligne
      const lx=v=>90+v/TRAM_STOPS.at(-1).x*1060;g.strokeStyle=C.cyan;g.lineWidth=4;g.beginPath();g.moveTo(lx(0),620);g.lineTo(lx(TRAM_STOPS.at(-1).x),620);g.stroke();
      TRAM_STOPS.forEach((st,i)=>{const r=this.stops.find(q=>q.stop===i);shape(g,r?(r.ok?'circle':'square'):'ring',lx(st.x),620,10,r?(r.ok?C.green:C.red):C.paper);
        text(g,st.name,lx(st.x),i%2?655:600,{align:'center',size:11,color:C.dim});});
      shape(g,'triangle',lx(this.x),640,9,C.amber);
      text(g,this.msg,640,560,{align:'center',size:16});
      text(g,'↑/F traction · ↓/D frein (crans) · Espace portes à l’arrêt · arrêter l’avant du tram sur le repère magenta',640,706,{align:'center',size:13,color:C.dim});
    }
  }
  function tramBot(game){
    if(game.finished||game.doors>0)return;const m=mem(game);m.cool-=1/30;
    const s=TRAM_STOPS[game.next];if(!s)return;const d=s.x-game.x,v=game.v,n=game.notch;
    if(v===0&&Math.abs(d)<=Math.min(1.2,game.tol*.5)){if(n<0)press(game,'Space');else if(m.cool<=0){press(game,'ArrowDown');m.cool=.4;}return;}
    let vt=tramLimit(game.x,game.works)-.6;
    const w=game.works,ahead=[...TRAM_LIMITS,[w.from,TRAM.worksLimit]];
    for(const [from,l] of ahead)if(from>game.x&&from<game.x+300)vt=Math.min(vt,Math.sqrt((l-.6)**2+2*.6*(from-game.x)));
    const need=d>.3?v*v/(2*(d-.3)):9,dec=k=>k*TRAM.brake+TRAM.drag;let want=n;
    if(v===0&&d>1.2)want=1;
    else if(d<=.3||need>=dec(4))want=-4;
    else if(n<0&&need>.3&&d<150){if(need>dec(-n)*1.02)want=n-1;else if(-n>1&&need<dec(-n-1)*.95)want=n+1;}
    else if(need>=dec(2)*.8&&d<150)want=-2;
    else if(need>=dec(2)*.5&&d<150)want=Math.min(n,0);
    else if(v>vt+.4)want=-clamp(Math.ceil((v-vt)/.8),1,3);
    else if(v<vt-1.5)want=3;else if(v<vt-.6)want=Math.max(n,1,Math.min(2,n+1));else if(v<vt)want=n>0?n:1;else want=0;
    if(d<150&&want>0&&v*v/(2*dec(2))>d-6)want=0;
    while(want>0&&tramAccel(want,v)>TRAM.comfortA-.05)want--;
    if(want!==n&&m.cool<=0){press(game,want>n?'ArrowUp':'ArrowDown');m.cool=.4;}
  }

  // =====================================================================
  // MA14 — Ferry des Îles : navette fictive « Gabian III », vent et courant affichés, 3 missions.
  const FERRY=Object.freeze({levels:[-.4,-.15,0,.15,.4,.75,1.1],dragL:.12,dragQ:.008,rudderMax:.6,rudderRate:.9,rudderReturn:.7,yaw:.05,bowYaw:.07,bowSide:.3,damp:.8,half:15,minT:-2,maxT:4,
    timeLimit:[350,340,330,320],dock:[1.0,.7,.55,.45],dockAngle:[16,12,9,7],pick:[1.6,1.2,.95,.75],current:[.08,.18,.26,.34],wind:[3,6,9,12],pickHold:2.5,lee:860});
  const FERRY_MAP=Object.freeze({w:1200,h:600,
    rocks:Object.freeze([{x:0,y:100,w:300,h:40,name:'Digue nord'},{x:0,y:460,w:300,h:40,name:'Digue sud'},{x:300,y:100,w:30,h:150,name:'Musoir nord'},
      {x:300,y:330,w:30,h:170,name:'Musoir sud'},{x:560,y:420,w:70,h:60,name:'Écueil'},{x:780,y:90,w:60,h:70,name:'Îlot'},
      {x:960,y:40,w:240,h:240,name:'Frioul'},{x:960,y:330,w:240,h:230,name:'Frioul'}].map(Object.freeze)),
    quay:Object.freeze({x:1000,y:280,w:200,h:50}),start:Object.freeze({x:90,y:290,h:0}),buoy:Object.freeze({x:440,y:290,r:35})});
  const ferryThrust=t=>FERRY.levels[clamp(Math.round(t),FERRY.minT,FERRY.maxT)-FERRY.minT];
  function ferrySteady(t){const a=ferryThrust(t),s=Math.sign(a),q=Math.abs(a);return s*(-FERRY.dragL+Math.sqrt(FERRY.dragL**2+4*FERRY.dragQ*q))/(2*FERRY.dragQ);}
  const FERRY_TELEGRAPH=Object.freeze(['arrière toute','arrière lente','stop','très lente','lente','demi','toute']);
  function ferryDrift(x,current,wind){const k=x>FERRY.lee?.3:1,kw=x>FERRY.lee?.4:1;return {x:current.x*k+wind.x*.025*kw,y:current.y*k+wind.y*.025*kw};}
  const inRect=(px,py,r,m=0)=>px>=r.x-m&&px<=r.x+r.w+m&&py>=r.y-m&&py<=r.y+r.h+m;
  function ferryPoints(x,y,h){const c=Math.cos(h),s=Math.sin(h);return [[x+c*FERRY.half,y+s*FERRY.half],[x,y],[x-c*FERRY.half,y-s*FERRY.half]];}
  function ferryContact(x,y,h){const pts=ferryPoints(x,y,h);
    if(inRect(pts[0][0],pts[0][1],FERRY_MAP.quay,2))return {kind:'quay',name:'Quai du Frioul'};
    for(const p of pts){if(p[0]<0||p[1]<0||p[0]>FERRY_MAP.w||p[1]>FERRY_MAP.h)return {kind:'edge',name:'Limite de zone'};
      for(const r of FERRY_MAP.rocks)if(inRect(p[0],p[1],r,4))return {kind:'rock',name:r.name};
      if(p!==pts[0]&&inRect(p[0],p[1],FERRY_MAP.quay,4))return {kind:'rock',name:'Quai du Frioul'};}
    return null;}
  function ferryDockCheck(sog,h,d){const ang=Math.abs(wrapA(h))*180/Math.PI;return {ok:sog<=FERRY.dock[d]&&ang<=FERRY.dockAngle[d],ang,sog};}
  function ferryWeather(seed,d){const r=rng('ferry|'+seed),wa=Math.PI*(.25+r()*1.5),ws=FERRY.wind[d]*(.8+r()*.4),ca=-Math.PI/2+(r()-.5)*1.2,cs=FERRY.current[d]*(.8+r()*.4);
    return {wind:{x:Math.cos(wa)*ws,y:Math.sin(wa)*ws,speed:ws},current:{x:Math.cos(ca)*cs,y:Math.sin(ca)*cs,speed:cs},kayak:{x:640+r()*120,y:180+r()*200}};}
  const FERRY_MISSIONS=['Sortie du port','Secours du kayakiste','Accostage au Frioul'];

  class FerryGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);const w=ferryWeather(env.seed,this.d);this.wind=w.wind;this.current=w.current;this.kayak={...w.kayak,aboard:false};
      const s=FERRY_MAP.start;this.x=s.x;this.y=s.y;this.h=s.h;this.u=0;this.r=0;this.rudder=0;this.throttle=0;this.input={};this.sog=0;
      this.mission=0;this.hull=100;this.time=0;this.limit=FERRY.timeLimit[this.d];this.pick=0;this.waves=0;this.waveCd=0;this.hits=0;this.hitCd=0;
      this.msg='Mission 1 : sortir du port par la passe';this.finished=false;this.reason='';this.done=[];}
    key(code,down,ev){
      const holdMap={ArrowLeft:'left',ArrowRight:'right',KeyD:'bowL',KeyF:'bowR'};
      if(holdMap[code]){this.input[holdMap[code]]=down;return true;}
      if(code==='ArrowUp'||code==='ArrowDown'){if(down&&!ev?.repeat&&!this.finished)this.throttle=clamp(this.throttle+(code==='ArrowUp'?1:-1),FERRY.minT,FERRY.maxT);return true;}
      if(code==='Space'){if(down&&!ev?.repeat)this.throttle=0;return true;}
      return false;}
    pointer(){}
    end(reason){this.finished=true;this.reason=reason;}
    update(dt){
      if(this.finished)return;this.time+=dt;this.hitCd-=dt;this.waveCd-=dt;
      const dir=(this.input.right?1:0)-(this.input.left?1:0);
      if(dir)this.rudder=clamp(this.rudder+dir*FERRY.rudderRate*dt,-FERRY.rudderMax,FERRY.rudderMax);
      else this.rudder-=clamp(this.rudder,-FERRY.rudderReturn*dt,FERRY.rudderReturn*dt);
      const bow=(this.input.bowR?1:0)-(this.input.bowL?1:0);
      this.u+=(ferryThrust(this.throttle)-FERRY.dragL*this.u-FERRY.dragQ*this.u*Math.abs(this.u))*dt;
      this.r+=(this.u*Math.sin(this.rudder)*FERRY.yaw+bow*FERRY.bowYaw-FERRY.damp*this.r)*dt;
      const ph=this.h;this.h=wrapA(this.h+this.r*dt);
      const dr=ferryDrift(this.x,this.current,this.wind),c=Math.cos(this.h),s=Math.sin(this.h);
      const vx=c*this.u-s*bow*FERRY.bowSide+dr.x,vy=s*this.u+c*bow*FERRY.bowSide+dr.y;
      const px=this.x,py=this.y;this.x+=vx*dt;this.y+=vy*dt;this.sog=Math.hypot(vx,vy);
      const hit=ferryContact(this.x,this.y,this.h);
      if(hit){
        if(hit.kind==='quay'&&this.mission===2){const dc=ferryDockCheck(this.sog,this.h,this.d);
          if(dc.ok){this.done.push({mission:2,time:+this.time.toFixed(1),sog:+this.sog.toFixed(2),angle:+dc.ang.toFixed(1)});this.mission=3;this.u=0;this.throttle=0;
            this.msg=`Accosté : ${this.sog.toFixed(2)} m/s, écart ${dc.ang.toFixed(0)}°`;this.end('Missions accomplies');return;}
          this.collide(px,py,ph,dc.sog>FERRY.dock[this.d]?'Accostage trop rapide':'Accostage mal aligné');}
        else this.collide(px,py,ph,hit.name);
        if(this.finished)return;}
      // kayak
      if(!this.kayak.aboard){const kd=ferryDrift(this.kayak.x,this.current,this.wind);this.kayak.x=clamp(this.kayak.x+kd.x*.8*dt,420,900);this.kayak.y=clamp(this.kayak.y+kd.y*.8*dt,150,410);}
      if(this.mission===0&&Math.hypot(this.x-FERRY_MAP.buoy.x,this.y-FERRY_MAP.buoy.y)<FERRY_MAP.buoy.r){this.mission=1;this.done.push({mission:0,time:+this.time.toFixed(1)});
        this.msg='Mission 2 : approcher le kayakiste à moins de 22 m, très lentement';}
      else if(this.mission===1){const kd=Math.hypot(this.x-this.kayak.x,this.y-this.kayak.y);
        if(kd<22&&this.sog<=FERRY.pick[this.d]){this.pick+=dt;if(this.pick>=FERRY.pickHold){this.kayak.aboard=true;this.mission=2;this.done.push({mission:1,time:+this.time.toFixed(1)});
          this.msg='Kayakiste à bord ! Mission 3 : accoster de l’étrave au quai du Frioul';}}
        else this.pick=Math.max(0,this.pick-dt);
        if(kd<30&&this.sog>2.5&&this.waveCd<=0){this.waves++;this.waveCd=3;this.msg='Trop vite près du kayak : sillage dangereux !';}}
      if(this.time>=this.limit)this.end('Temps écoulé');}
    collide(px,py,ph,name){
      const dmg=Math.round(4+this.sog*14);this.x=px;this.y=py;this.h=ph;this.u=-.25*this.u;this.r=0;
      if(this.hitCd<=0){this.hull=Math.max(0,this.hull-dmg);this.hits++;this.hitCd=1;this.msg=`Choc : ${name} (−${dmg} coque)`;}
      if(this.hull<=0)this.end('Coque hors service');}
    score(){return Math.max(0,Math.round(this.done.length*1000+this.hull*5*this.done.length/3+(this.mission===3?Math.max(0,this.limit-this.time)*3:0)-this.waves*60));}
    result(){const score=this.score();
      return {score,rank:rankOf(score,[[4000,'S'],[3600,'A'],[2500,'B'],[1000,'C']]),completed:this.mission===3,
        detail:`${this.done.length}/3 missions · coque ${this.hull} % · ${this.hits} choc(s) · vent ${(this.wind.speed*3.6).toFixed(0)} km/h · courant ${this.current.speed.toFixed(2)} m/s · ${this.reason||'en mer'}`};}
    inspect(){return {kind:'ferry',x:+this.x.toFixed(2),y:+this.y.toFixed(2),heading:+this.h.toFixed(3),u:+this.u.toFixed(3),sog:+this.sog.toFixed(3),rudder:+this.rudder.toFixed(3),
      throttle:this.throttle,mission:this.mission,hull:this.hull,time:+this.time.toFixed(2),limit:this.limit,kayak:{x:+this.kayak.x.toFixed(1),y:+this.kayak.y.toFixed(1),aboard:this.kayak.aboard},
      pick:+this.pick.toFixed(2),wind:{...this.wind},current:{...this.current},done:this.done.map(d=>({...d})),finished:this.finished};}
    draw(g,W,H){
      const env=this.env,ox=40,oy=84;bg(g,W,H,env,'#06202a');
      g.fillStyle=hc(env)?'#000':'#0a2d3a';g.fillRect(ox,oy,FERRY_MAP.w,FERRY_MAP.h);
      g.fillStyle=hc(env)?'#111':'#0c3442';g.fillRect(ox+FERRY.lee,oy,FERRY_MAP.w-FERRY.lee,FERRY_MAP.h);text(g,'abri du Frioul',ox+FERRY.lee+6,oy+FERRY_MAP.h-8,{size:12,color:C.dim});
      for(const r of FERRY_MAP.rocks){g.fillStyle=hc(env)?'#555':'#4a4030';g.fillRect(ox+r.x,oy+r.y,r.w,r.h);g.strokeStyle=C.amber;g.lineWidth=2;g.strokeRect(ox+r.x,oy+r.y,r.w,r.h);}
      const q=FERRY_MAP.quay;g.fillStyle=hc(env)?'#777':'#5b5446';g.fillRect(ox+q.x,oy+q.y,q.w,q.h);g.strokeStyle=C.cyan;g.lineWidth=4;g.beginPath();g.moveTo(ox+q.x,oy+q.y);g.lineTo(ox+q.x,oy+q.y+q.h);g.stroke();
      text(g,'QUAI',ox+q.x+12,oy+q.y+30,{size:14,weight:700,color:C.cyan});text(g,'FRIOUL',ox+1080,oy+160,{align:'center',size:18,weight:700,color:C.amber});
      text(g,'PORT',ox+150,oy+300,{align:'center',size:18,weight:700,color:C.dim});
      if(this.mission===0){shape(g,'diamond',ox+FERRY_MAP.buoy.x,oy+FERRY_MAP.buoy.y,10,C.magenta);g.strokeStyle=C.magenta;g.setLineDash([6,6]);g.beginPath();g.arc(ox+FERRY_MAP.buoy.x,oy+FERRY_MAP.buoy.y,FERRY_MAP.buoy.r,0,7);g.stroke();g.setLineDash([]);}
      if(!this.kayak.aboard){shape(g,'oval',ox+this.kayak.x,oy+this.kayak.y,9,C.amber,C.ink);text(g,'SOS',ox+this.kayak.x,oy+this.kayak.y-14,{align:'center',size:12,weight:700,color:C.amber});
        if(this.mission===1){g.strokeStyle=C.amber;g.setLineDash([4,6]);g.beginPath();g.arc(ox+this.kayak.x,oy+this.kayak.y,22,0,7);g.stroke();g.setLineDash([]);}}
      // ferry
      const c=Math.cos(this.h),s=Math.sin(this.h),P=(a,b)=>[ox+this.x+c*a-s*b,oy+this.y+s*a+c*b];
      g.fillStyle=C.paper;g.beginPath();[[17,0],[8,-5],[-15,-5],[-15,5],[8,5]].forEach(([a,b],i)=>{const p=P(a,b);g[i?'lineTo':'moveTo'](p[0],p[1]);});g.closePath();g.fill();
      g.strokeStyle=C.magenta;g.lineWidth=2;g.stroke();const bp=P(17,0);shape(g,'circle',bp[0],bp[1],3,C.magenta);
      // HUD
      panel(g,0,0,W,78,env);
      text(g,`Mission ${Math.min(3,this.mission+1)}/3 : ${FERRY_MISSIONS[Math.min(2,this.mission)]}`,20,28,{size:18,weight:700,color:C.amber});
      text(g,`Vitesse ${this.sog.toFixed(2)} m/s · machine « ${FERRY_TELEGRAPH[this.throttle-FERRY.minT]} » · barre ${(this.rudder*180/Math.PI).toFixed(0)}°`,20,54,{size:14});
      text(g,`Coque ${this.hull} % · temps ${Math.max(0,this.limit-this.time).toFixed(0)} s`,20,72,{size:13,color:this.hull<40?C.red:C.paper});
      if(this.mission===1)text(g,`Récupération ${(this.pick/FERRY.pickHold*100).toFixed(0)} % (≤ ${FERRY.pick[this.d]} m/s)`,560,54,{size:14,color:C.amber});
      if(this.mission===2)text(g,`Accostage : ≤ ${FERRY.dock[this.d]} m/s et cap ±${FERRY.dockAngle[this.d]}° (vers l’est)`,560,54,{size:14,color:C.cyan});
      const arrow=(x,y,v,k,col,label)=>{const n=Math.hypot(v.x,v.y)||1;g.strokeStyle=col;g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(x+v.x/n*k,y+v.y/n*k);g.stroke();
        shape(g,'circle',x+v.x/n*k,y+v.y/n*k,4,col);text(g,label,x+30,y+5,{size:13,color:col});};
      arrow(1010,30,this.wind,22,C.cyan,`vent ${(this.wind.speed*3.6).toFixed(0)} km/h`);arrow(1010,60,this.current,22,C.amber,`courant ${this.current.speed.toFixed(2)} m/s`);
      text(g,this.msg,640,28,{align:'center',size:14});
      text(g,'← → barre · ↑ ↓ machine (crans) · D / F propulseur d’étrave bâbord/tribord · Espace stop machine',640,708,{align:'center',size:13,color:C.dim});
    }
  }
  function ferryBot(game){
    if(game.finished)return;const m=mem(game);m.cool-=1/30;
    let tx,ty,vmax=7,fin=false;const q=FERRY_MAP.quay,slot=q.y+q.h/2;
    if(game.mission===0){if(game.x<250){tx=330;ty=290;}else{tx=FERRY_MAP.buoy.x+10;ty=FERRY_MAP.buoy.y;}}
    else if(game.mission===1){tx=game.kayak.x;ty=game.kayak.y;fin='kayak';}
    else{if(!m.final&&Math.hypot(game.x-(q.x-150),game.y-slot)<25)m.final=true;if(!m.final){tx=q.x-150;ty=slot;fin='app';}else{tx=q.x+2;ty=slot;fin='dock';}}
    const dx=tx-game.x,dy=ty-game.y,dist=Math.hypot(dx,dy),dr=ferryDrift(game.x,game.current,game.wind);
    const tt=dist/Math.max(.6,Math.abs(game.u));let hd=Math.atan2(dy-dr.y*tt*.8,dx-dr.x*tt*.8);
    if(fin==='dock')hd=clamp((slot-game.y)*.03,-.25,.25)-Math.atan2(dr.y,Math.max(.4,game.u))*.5;
    const e=wrapA(hd-game.h);
    let vt=game.mission===0?vmax:clamp(dist*.06,.8,vmax);if(Math.abs(e)>.7)vt=Math.min(vt,2.5);
    if(fin==='kayak')vt=dist<32?FERRY.pick[game.d]*.8:Math.min(vt,clamp(dist*.06,1.2,vmax));
    if(fin==='app')vt=clamp(dist*.06,2.4,vmax);
    if(fin==='dock')vt=dist<40?FERRY.dock[game.d]*.6:dist<90?2.9:4.8;
    const want=clamp(2.4*e-3*game.r,-FERRY.rudderMax,FERRY.rudderMax);
    hold(game,'ArrowLeft',game.rudder>want+.05);hold(game,'ArrowRight',game.rudder<want-.05);
    const lowSpeed=Math.abs(game.u)<2&&Math.abs(e)>.06;hold(game,'KeyD',lowSpeed&&e<0);hold(game,'KeyF',lowSpeed&&e>0);
    let lv=0;for(let t=1;t<=FERRY.maxT;t++)if(ferrySteady(t)<=vt*1.05)lv=t;
    if(lv===0&&game.u<vt*.7)lv=1;
    if(game.u>vt+.35)lv=game.u>vt+1.5?-2:-1;else if(game.u>vt+.1)lv=0;
    if(m.cool<=0&&lv!==game.throttle){press(game,lv>game.throttle?'ArrowUp':'ArrowDown');m.cool=.25;}
  }

  // =====================================================================
  // MA17 — Savon Factory : savonnerie fictive « Savons du Mistral 2197 » ; lots de 3+ identiques (couleur + forme).
  const SAVON=Object.freeze({cols:8,rows:7,types:5,time:180,belt:[16,12,10,8],orderMul:[.6,1,1.3,1.6],penalty:2,step:.28});
  const SOAPS=Object.freeze([{id:'lavande',name:'Lavande',color:C.violet,shape:'oval'},{id:'olive',name:'Olive',color:C.green,shape:'square'},
    {id:'rose',name:'Rose',color:C.magenta,shape:'circle'},{id:'citron',name:'Citron',color:C.amber,shape:'triangle'},{id:'marine',name:'Algue marine',color:C.cyan,shape:'hex'}].map(Object.freeze));
  const SAVON_ORDERS=Object.freeze([[0,16],[3,16],[1,18],[4,20],[2,22],[0,24]].map(Object.freeze));
  function savonOrders(d){return SAVON_ORDERS.map(([type,n])=>({type,need:Math.max(3,Math.round(n*SAVON.orderMul[clamp(d,0,3)])),got:0}));}
  function savonFill(r){const g=[];for(let y=0;y<SAVON.rows;y++){g.push([]);for(let x=0;x<SAVON.cols;x++){let t;
    do t=Math.floor(r()*SAVON.types);while((x>=2&&g[y][x-1]===t&&g[y][x-2]===t)||(y>=2&&g[y-1][x]===t&&g[y-2][x]===t));g[y].push(t);}}return g;}
  function savonMatches(grid){const set=new Set();
    for(let y=0;y<SAVON.rows;y++)for(let x=0;x<SAVON.cols;){let n=1;const t=grid[y][x];while(t!=null&&x+n<SAVON.cols&&grid[y][x+n]===t)n++;if(t!=null&&n>=3)for(let i=0;i<n;i++)set.add((x+i)+','+y);x+=n;}
    for(let x=0;x<SAVON.cols;x++)for(let y=0;y<SAVON.rows;){let n=1;const t=grid[y][x];while(t!=null&&y+n<SAVON.rows&&grid[y+n][x]===t)n++;if(t!=null&&n>=3)for(let i=0;i<n;i++)set.add(x+','+(y+i));y+=n;}
    return [...set].map(k=>k.split(',').map(Number)).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);}
  function savonSwap(grid,ax,ay,bx,by){const g=grid.map(r=>r.slice());[g[ay][ax],g[by][bx]]=[g[by][bx],g[ay][ax]];return g;}
  function savonCollapse(grid,r){const g=grid.map(row=>row.slice());
    for(let x=0;x<SAVON.cols;x++){const col=[];for(let y=SAVON.rows-1;y>=0;y--)if(g[y][x]!=null)col.push(g[y][x]);
      for(let y=SAVON.rows-1,i=0;y>=0;y--,i++)g[y][x]=i<col.length?col[i]:Math.floor(r()*SAVON.types);}
    return g;}
  function savonShift(grid,r){return grid.map(row=>[...row.slice(1),Math.floor(r()*SAVON.types)]);}
  function savonMoves(grid){const out=[];
    for(let y=0;y<SAVON.rows;y++)for(let x=0;x<SAVON.cols;x++)for(const [dx,dy] of [[1,0],[0,1]]){const bx=x+dx,by=y+dy;if(bx>=SAVON.cols||by>=SAVON.rows||grid[y][x]===grid[by][bx])continue;
      const m=savonMatches(savonSwap(grid,x,y,bx,by));if(m.length)out.push({x,y,dx,dy,cells:m});}
    return out;}
  function savonApply(orders,types){const o=orders.map(q=>({...q}));let used=0;
    for(const t of types){const act=o.filter(q=>q.got<q.need).slice(0,2).find(q=>q.type===t);if(act){act.got++;used++;}}
    return {orders:o,used};}

  class SavonGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);this.r=rng('savon|'+env.seed);this.grid=savonFill(this.r);this.orders=savonOrders(this.d);
      this.cx=3;this.cy=3;this.grab=false;this.time=0;this.belt=SAVON.belt[this.d];this.beltT=this.belt;this.lock=0;this.phase='idle';this.chain=1;
      this.points=0;this.cleared=0;this.swaps=0;this.fails=0;this.shifts=0;this.msg='Formez des lots de 3 savons identiques';this.finished=false;this.reason='';
      if(!savonMoves(this.grid).length)this.grid=savonFill(this.r);}
    active(){return this.orders.filter(q=>q.got<q.need).slice(0,2);}
    key(code,down,ev){
      const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      const mine=!!dirs[code]||code==='Space'||code==='Enter'||code==='KeyD'||code==='KeyF';
      if(!down||ev?.repeat||this.finished)return mine;
      if(dirs[code]){const [dx,dy]=dirs[code];if(this.grab){this.grab=false;this.trySwap(this.cx,this.cy,this.cx+dx,this.cy+dy);}
        else{this.cx=clamp(this.cx+dx,0,SAVON.cols-1);this.cy=clamp(this.cy+dy,0,SAVON.rows-1);}}
      else if(code==='Space'||code==='Enter'||code==='KeyD')this.grab=!this.grab;
      else if(code==='KeyF')this.grab=false;
      return mine;}
    pointer(type,x,y){if(type!=='down'||this.finished)return;const gx=Math.floor((x-100)/70),gy=Math.floor((y-140)/70);
      if(gx<0||gy<0||gx>=SAVON.cols||gy>=SAVON.rows)return;
      if(this.grab&&Math.abs(gx-this.cx)+Math.abs(gy-this.cy)===1){this.grab=false;this.trySwap(this.cx,this.cy,gx,gy);}else{this.cx=gx;this.cy=gy;this.grab=true;}}
    trySwap(ax,ay,bx,by){
      if(bx<0||by<0||bx>=SAVON.cols||by>=SAVON.rows)return;
      if(this.phase!=='idle'){this.msg='Machine occupée…';return;}
      const g=savonSwap(this.grid,ax,ay,bx,by);this.swaps++;
      if(!savonMatches(g).length){this.fails++;this.time+=SAVON.penalty;this.msg=`Aucun lot : −${SAVON.penalty} s`;return;}
      this.grid=g;this.cx=bx;this.cy=by;this.chain=1;this.resolve();}
    resolve(){
      const m=savonMatches(this.grid);
      if(!m.length){this.phase='idle';this.chain=1;if(!savonMoves(this.grid).length){this.grid=savonFill(this.r);this.msg='Grille bloquée : nouveau lot de savons';}return;}
      const types=m.map(([x,y])=>this.grid[y][x]),ap=savonApply(this.orders,types);this.orders=ap.orders;
      this.points+=m.length*10*this.chain+ap.used*15;this.cleared+=m.length;
      if(this.chain>1)this.msg=`Cascade ×${this.chain} !`;
      const g=this.grid.map(r=>r.slice());for(const [x,y] of m)g[y][x]=null;this.grid=g;this.phase='clear';this.lock=SAVON.step;this.chain++;
      if(this.orders.every(q=>q.got>=q.need)){this.finished=true;this.reason='Toutes les commandes livrées';this.grid=savonCollapse(this.grid,this.r);}}
    update(dt){
      if(this.finished)return;this.time+=dt;
      if(this.phase==='clear'){this.lock-=dt;if(this.lock<=0){this.grid=savonCollapse(this.grid,this.r);this.resolve();}}
      this.beltT-=dt;
      if(this.beltT<=0&&this.phase==='idle'){this.beltT=this.belt;this.shifts++;this.grid=savonShift(this.grid,this.r);this.grab=false;this.msg='Le tapis avance d’une colonne';this.chain=1;this.resolve();}
      if(!this.finished&&this.time>=SAVON.time){this.finished=true;this.reason='Fin de poste';}}
    done(){return this.orders.filter(q=>q.got>=q.need).length;}
    result(){const all=this.done()===this.orders.length,score=Math.max(0,Math.round(this.points+(all?Math.max(0,SAVON.time-this.time)*20:0)));
      return {score,rank:rankOf(score,[[6000,'S'],[4500,'A'],[3000,'B'],[1200,'C']]),completed:all,
        detail:`${this.done()}/${this.orders.length} commandes · ${this.cleared} savons · ${this.fails} échange(s) sans lot · ${this.reason||'en poste'}`};}
    inspect(){return {kind:'savon',grid:this.grid.map(r=>r.slice()),cursor:[this.cx,this.cy],grab:this.grab,phase:this.phase,time:+this.time.toFixed(2),
      orders:this.orders.map(q=>({...q})),points:this.points,belt:+this.beltT.toFixed(2),finished:this.finished};}
    draw(g,W,H){
      const env=this.env;bg(g,W,H,env,'#0f0b14');panel(g,0,0,W,70,env,C.magenta);
      text(g,'SAVON FACTORY',24,44,{size:26,weight:700,color:C.magenta});
      text(g,`Poste ${Math.max(0,SAVON.time-this.time).toFixed(0)} s`,360,30,{size:18,weight:700,color:SAVON.time-this.time<30?C.red:C.paper});
      text(g,`Points ${this.points} · commandes ${this.done()}/${this.orders.length}`,360,56,{size:15});
      text(g,`Tapis dans ${Math.max(0,this.beltT).toFixed(1)} s`,760,44,{size:16,color:C.amber});
      const gx=100,gy=140,cs=70;
      g.fillStyle=hc(env)?'#000':'#1b1622';g.fillRect(gx-8,gy-8,SAVON.cols*cs+16,SAVON.rows*cs+16);
      for(let y=0;y<SAVON.rows;y++)for(let x=0;x<SAVON.cols;x++){const t=this.grid[y][x];
        g.strokeStyle=hc(env)?'#444':'#2a2333';g.lineWidth=1;g.strokeRect(gx+x*cs,gy+y*cs,cs,cs);
        if(t==null){shape(g,'star',gx+x*cs+35,gy+y*cs+35,14,C.paper);continue;}
        const S=SOAPS[t],need=this.active().some(q=>q.type===t);shape(g,S.shape,gx+x*cs+35,gy+y*cs+35,24,S.color,need?C.paper:null);}
      g.strokeStyle=this.grab?C.amber:C.cyan;g.lineWidth=4;g.strokeRect(gx+this.cx*cs+2,gy+this.cy*cs+2,cs-4,cs-4);
      if(this.grab)text(g,'↔',gx+this.cx*cs+35,gy+this.cy*cs+12,{align:'center',size:14,weight:700,color:C.amber});
      const bw=SAVON.cols*cs,prog=1-clamp(this.beltT/this.belt,0,1);g.fillStyle=C.dim;g.fillRect(gx,gy+SAVON.rows*cs+16,bw,10);g.fillStyle=C.amber;g.fillRect(gx,gy+SAVON.rows*cs+16,bw*prog,10);
      text(g,'◀ tapis : la colonne de gauche part à l’emballage',gx,gy+SAVON.rows*cs+46,{size:13,color:C.dim});
      panel(g,740,110,480,520,env,C.amber);text(g,'COMMANDES',760,140,{size:18,weight:700,color:C.amber});
      this.orders.forEach((q,i)=>{const y=172+i*72,S=SOAPS[q.type],act=this.active().includes(q),ok=q.got>=q.need;
        g.fillStyle=act?(hc(env)?'#222':'#1d2c33'):'transparent';if(act)g.fillRect(752,y-24,456,64);
        shape(g,S.shape,782,y+6,18,S.color);text(g,`${q.need} ${S.name.toLowerCase()}`,812,y+2,{size:17,weight:act?700:400,color:ok?C.green:act?C.paper:C.dim});
        g.fillStyle=C.dim;g.fillRect(812,y+14,360,8);g.fillStyle=ok?C.green:S.color;g.fillRect(812,y+14,360*Math.min(1,q.got/q.need),8);
        text(g,ok?'✓ livré':act?`${q.got}/${q.need}`:'en attente',1200,y+2,{align:'right',size:14,color:ok?C.green:C.paper});});
      text(g,this.msg,640,690,{align:'center',size:15});
      text(g,'Flèches : curseur · Espace saisir puis flèche : échanger · seules les 2 commandes actives comptent',640,712,{align:'center',size:13,color:C.dim});
    }
  }
  function savonBot(game){
    if(game.finished)return;const m=mem(game);m.cool-=1/30;
    if(game.phase!=='idle'||m.cool>0)return;m.cool=.12;
    if(!m.plan||m.planGrid!==game.grid){const act=game.active().map(q=>q.type);let best=null;
      for(const mv of savonMoves(game.grid)){const g2=savonSwap(game.grid,mv.x,mv.y,mv.x+mv.dx,mv.y+mv.dy);
        let v=0;for(const [x,y] of mv.cells)v+=act.includes(g2[y][x])?3:1;v-=(Math.abs(mv.x-game.cx)+Math.abs(mv.y-game.cy))*.05;
        if(!best||v>best.v)best={...mv,v};}
      m.plan=best;m.planGrid=game.grid;}
    const p=m.plan;if(!p)return;
    if(game.cx!==p.x)press(game,game.cx<p.x?'ArrowRight':'ArrowLeft');
    else if(game.cy!==p.y)press(game,game.cy<p.y?'ArrowDown':'ArrowUp');
    else if(!game.grab)press(game,'Space');
    else{press(game,p.dx?'ArrowRight':'ArrowDown');m.plan=null;m.cool=.9;}
  }

  // =====================================================================
  // MA18 — Santons Synthétiques : table 6×6, rangée du bas = côte ; voisinage orthogonal.
  const SANTON=Object.freeze({size:6,time:[115,100,90,80],review:2.5,visible:3});
  const SANTON_TYPES=Object.freeze({
    boulanger:{name:'Boulangère-bot',robot:true,color:C.amber,shape:'circle',rule:'+2 par Maison voisine'},
    pecheur:{name:'Pêcheur-bot',robot:true,color:C.cyan,shape:'triangle',rule:'+3 sur la côte · +1 par Gabian voisin'},
    gabian:{name:'Gabian-drone',robot:true,color:C.paper,shape:'diamond',rule:'+2 par Pêcheur voisin · −2 par Gabian voisin'},
    lavandiere:{name:'Lavandière-bot',robot:true,color:C.violet,shape:'square',rule:'+3 si Fontaine voisine · +1 par Lavande voisine'},
    ravi:{name:'Ravi-bot',robot:true,color:C.magenta,shape:'star',rule:'+1 par type différent voisin'},
    maison:{name:'Maison',robot:false,color:'#c98b5e',shape:'house',rule:'+1 par santon-robot voisin'},
    fontaine:{name:'Fontaine',robot:false,color:'#6f8cff',shape:'ring',rule:'+1 par pièce voisine'},
    lavande:{name:'Champ de lavande',robot:false,color:'#7a5fd0',shape:'stripes',rule:'+1 par Lavande voisine'}});
  const SANTON_VILLAGES=Object.freeze([
    {name:'Calanque des pêcheurs',bag:{pecheur:3,gabian:3,maison:3,boulanger:2,fontaine:1,ravi:1,lavande:1},target:[30,38,42,46],cond:'coast',condText:'2 Pêcheurs sur la côte'},
    {name:'Plateau de lavande',bag:{lavandiere:3,lavande:4,fontaine:2,maison:2,boulanger:1,ravi:1,gabian:2},target:[26,32,35,38],cond:'fountain',condText:'2 Lavandières voisines d’une Fontaine'},
    {name:'Crèche de la Bonne Mère',bag:{boulanger:2,pecheur:2,gabian:3,lavandiere:2,ravi:2,maison:3,fontaine:2},target:[32,40,44,48],cond:'creche',condText:'les 5 santons-robots, aucun Gabian voisin d’un autre'}
  ].map(Object.freeze));
  const santonEmpty=()=>Array.from({length:SANTON.size},()=>new Array(SANTON.size).fill(null));
  function santonNeighbors(grid,x,y){const out=[];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const t=grid[y+dy]?.[x+dx];if(t)out.push(t);}return out;}
  function santonPieceScore(grid,x,y){const t=grid[y][x];if(!t)return 0;const n=santonNeighbors(grid,x,y),c=k=>n.filter(v=>v===k).length;
    switch(t){
      case 'boulanger':return 2*c('maison');
      case 'pecheur':return (y===SANTON.size-1?3:0)+c('gabian');
      case 'gabian':return 2*c('pecheur')-2*c('gabian');
      case 'lavandiere':return (c('fontaine')?3:0)+c('lavande');
      case 'ravi':return new Set(n).size;
      case 'maison':return n.filter(v=>SANTON_TYPES[v].robot).length;
      case 'fontaine':return n.length;
      case 'lavande':return c('lavande');}
    return 0;}
  function santonScore(grid){let s=0;for(let y=0;y<SANTON.size;y++)for(let x=0;x<SANTON.size;x++)s+=santonPieceScore(grid,x,y);return s;}
  function santonCond(cond,grid){const cells=[];for(let y=0;y<SANTON.size;y++)for(let x=0;x<SANTON.size;x++)if(grid[y][x])cells.push([x,y,grid[y][x]]);
    if(cond==='coast'){const n=cells.filter(([,y,t])=>t==='pecheur'&&y===SANTON.size-1).length;return {ok:n>=2,progress:Math.min(2,n),need:2};}
    if(cond==='fountain'){const n=cells.filter(([x,y,t])=>t==='lavandiere'&&santonNeighbors(grid,x,y).includes('fontaine')).length;return {ok:n>=2,progress:Math.min(2,n),need:2};}
    const types=new Set(cells.filter(c=>SANTON_TYPES[c[2]].robot).map(c=>c[2])).size,
      pairs=cells.filter(([x,y,t])=>t==='gabian'&&santonNeighbors(grid,x,y).includes('gabian')).length;
    return {ok:types>=5&&pairs===0,progress:types-pairs*3,need:5};}
  function santonQueue(seed,vi){const r=rng('santons|'+seed+'|'+vi),q=Object.entries(SANTON_VILLAGES[vi].bag).flatMap(([t,n])=>Array(n).fill(t));
    for(let i=q.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[q[i],q[j]]=[q[j],q[i]];}return q;}

  class SantonsGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);this.vi=0;this.results=[];this.finished=false;this.reason='';this.total=0;this.startVillage();}
    startVillage(){this.grid=santonEmpty();this.queue=santonQueue(this.env.seed,this.vi);this.sel=0;this.cx=2;this.cy=2;this.timer=SANTON.time[this.d];this.phase='play';
      this.msg=`Village ${this.vi+1} : ${SANTON_VILLAGES[this.vi].name}`;}
    visible(){return this.queue.slice(0,SANTON.visible);}
    village(){return SANTON_VILLAGES[this.vi];}
    key(code,down,ev){
      const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      const mine=!!dirs[code]||['Space','Enter','KeyD','KeyF'].includes(code);
      if(!down||ev?.repeat||this.finished||this.phase!=='play')return mine;
      if(dirs[code]){this.cx=clamp(this.cx+dirs[code][0],0,SANTON.size-1);this.cy=clamp(this.cy+dirs[code][1],0,SANTON.size-1);}
      else if(code==='KeyD'){const n=this.visible().length;this.sel=(this.sel+n-1)%n;}
      else if(code==='KeyF'){const n=this.visible().length;this.sel=(this.sel+1)%n;}
      else this.place();
      return mine;}
    pointer(type,x,y){if(type!=='down'||this.phase!=='play')return;const gx=Math.floor((x-80)/84),gy=Math.floor((y-120)/84);
      if(gx>=0&&gy>=0&&gx<SANTON.size&&gy<SANTON.size){this.cx=gx;this.cy=gy;this.place();return;}
      if(x>680&&y>150&&y<450){const i=Math.floor((y-150)/100);if(i<this.visible().length)this.sel=i;}}
    place(){if(this.grid[this.cy][this.cx]){this.msg='Case occupée';return;}
      const t=this.visible()[this.sel];if(!t)return;const before=santonScore(this.grid);
      const g=this.grid.map(r=>r.slice());g[this.cy][this.cx]=t;this.grid=g;this.queue.splice(this.sel,1);
      const delta=santonScore(g)-before;this.msg=`${SANTON_TYPES[t].name} posé : ${delta>=0?'+':''}${delta}`;
      this.sel=Math.min(this.sel,Math.max(0,this.visible().length-1));
      if(!this.queue.length)this.endVillage();}
    endVillage(){const v=this.village(),score=santonScore(this.grid),cond=santonCond(v.cond,this.grid),target=v.target[this.d];
      const ok=score>=target&&cond.ok;this.results.push({village:v.name,score,target,cond:cond.ok,ok,left:this.queue.length});
      this.msg=`${v.name} : ${score}/${target} pts · ${v.condText} ${cond.ok?'✓':'✗'} → ${ok?'réussi':'raté'}`;this.phase='review';this.timer=SANTON.review;}
    update(dt){
      if(this.finished)return;this.timer-=dt;
      if(this.phase==='play'&&this.timer<=0)this.endVillage();
      else if(this.phase==='review'&&this.timer<=0){this.vi++;if(this.vi>=SANTON_VILLAGES.length){this.finished=true;this.reason='Trois villages composés';return;}this.startVillage();}}
    result(){const okN=this.results.filter(r=>r.ok).length,score=Math.max(0,this.results.reduce((s,r)=>s+r.score*10+(r.ok?200:0),0));
      return {score,rank:rankOf(score,[[1600,'S'],[1300,'A'],[950,'B'],[400,'C']]),completed:okN===SANTON_VILLAGES.length,
        detail:`${okN}/3 villages réussis · ${this.results.map(r=>`${r.score}/${r.target}`).join(' · ')||'aucun village'}`};}
    inspect(){return {kind:'santons',village:this.vi,phase:this.phase,grid:this.grid.map(r=>r.slice()),queue:this.queue.slice(),visible:this.visible(),sel:this.sel,
      cursor:[this.cx,this.cy],timer:+this.timer.toFixed(2),score:santonScore(this.grid),results:this.results.map(r=>({...r})),finished:this.finished};}
    draw(g,W,H){
      const env=this.env,v=this.village()||SANTON_VILLAGES.at(-1),gx=80,gy=120,cs=84;bg(g,W,H,env,'#12100b');
      panel(g,0,0,W,70,env,C.amber);text(g,`SANTONS SYNTHÉTIQUES · village ${Math.min(3,this.vi+1)}/3 : ${v.name}`,24,30,{size:19,weight:700,color:C.amber});
      const sc=santonScore(this.grid),cond=santonCond(v.cond,this.grid);
      text(g,`Score ${sc}/${v.target[this.d]} · ${v.condText} ${cond.ok?'✓':'✗'} · pièces ${this.queue.length} · ${Math.max(0,this.timer).toFixed(0)} s`,24,58,{size:15,color:cond.ok&&sc>=v.target[this.d]?C.green:C.paper});
      g.fillStyle=hc(env)?'#000':'#2a2216';g.fillRect(gx-10,gy-10,cs*SANTON.size+20,cs*SANTON.size+20);
      g.fillStyle=hc(env)?'#003':'#0e3440';g.fillRect(gx,gy+cs*(SANTON.size-1),cs*SANTON.size,cs);
      for(let y=0;y<SANTON.size;y++)for(let x=0;x<SANTON.size;x++){g.strokeStyle=hc(env)?'#666':'#4a3d28';g.lineWidth=1;g.strokeRect(gx+x*cs,gy+y*cs,cs,cs);
        const t=this.grid[y][x];if(t){const T=SANTON_TYPES[t];shape(g,T.shape,gx+x*cs+42,gy+y*cs+38,26,T.color,C.ink);
          text(g,String(santonPieceScore(this.grid,x,y)),gx+x*cs+76,gy+y*cs+78,{align:'right',size:13,weight:700,color:C.amber});}}
      text(g,'côte',gx+cs*SANTON.size+14,gy+cs*SANTON.size-36,{size:13,color:C.cyan});
      if(this.phase==='play'){g.strokeStyle=C.cyan;g.lineWidth=4;g.strokeRect(gx+this.cx*cs+3,gy+this.cy*cs+3,cs-6,cs-6);
        const t=this.visible()[this.sel];if(t&&!this.grid[this.cy][this.cx]){g.globalAlpha=.4;shape(g,SANTON_TYPES[t].shape,gx+this.cx*cs+42,gy+this.cy*cs+38,26,SANTON_TYPES[t].color);g.globalAlpha=1;}}
      text(g,'PIÈCES VISIBLES',680,140,{size:15,weight:700,color:C.amber});
      this.visible().forEach((t,i)=>{const T=SANTON_TYPES[t],y=150+i*100,on=i===this.sel;panel(g,680,y,560,90,env,on?C.cyan:C.dim);
        shape(g,T.shape,725,y+45,26,T.color,C.ink);text(g,(on?'▶ ':'')+T.name,770,y+36,{size:17,weight:700,color:on?C.cyan:C.paper});text(g,T.rule,770,y+64,{size:13});});
      text(g,`Suivantes : ${this.queue.slice(3,7).map(t=>SANTON_TYPES[t].name).join(', ')||'—'}`,680,480,{size:13,color:C.dim});
      this.results.forEach((r,i)=>text(g,`${i+1}. ${r.village} : ${r.score}/${r.target} ${r.ok?'✓':'✗'}`,680,530+i*24,{size:14,color:r.ok?C.green:C.red}));
      text(g,this.msg,640,668,{align:'center',size:15});
      text(g,'Flèches : case · D / F : choisir parmi les 3 pièces · Espace : poser (définitif)',640,706,{align:'center',size:13,color:C.dim});
    }
  }
  function santonsBot(game){
    if(game.finished||game.phase!=='play')return;const m=mem(game);m.cool-=1/30;if(m.cool>0)return;m.cool=.15;
    if(!m.plan||m.planGrid!==game.grid||m.planQ!==game.queue.length){const v=game.village(),vis=game.visible();let best=null;
      const val=g=>santonScore(g)+8*santonCond(v.cond,g).progress;
      vis.forEach((t,i)=>{for(let y=0;y<SANTON.size;y++)for(let x=0;x<SANTON.size;x++){if(game.grid[y][x])continue;
        const g=game.grid.map(r=>r.slice());g[y][x]=t;const s=val(g)-(t==='pecheur'&&y!==SANTON.size-1?1:0)-((x+y)*.001);if(!best||s>best.s)best={i,x,y,s};}});
      m.plan=best;m.planGrid=game.grid;m.planQ=game.queue.length;}
    const p=m.plan;if(!p)return;
    if(game.sel!==p.i)press(game,'KeyF');
    else if(game.cx!==p.x)press(game,game.cx<p.x?'ArrowRight':'ArrowLeft');
    else if(game.cy!==p.y)press(game,game.cy<p.y?'ArrowDown':'ArrowUp');
    else{press(game,'Space');m.plan=null;m.cool=1.2;}
  }

  // =====================================================================
  // MA19 — Marché du Soleil : étal fictif du marché de Noailles 2197, crédits fictifs, prix fixes affichés.
  const MARCHE=Object.freeze({days:5,dayLen:60,night:3,slots:5,restock:6,maxStock:12,startStock:4,wholesale:.5,startCredits:30,
    delay:[5,7,9,11],patience:[30,22,18,15],interval:[6.5,4.8,4,3.4],target:[28,44,56,66],satisfaction:60,serveBase:.5,serveItem:.25});
  const MARCHE_RAYONS=Object.freeze(['Fruits','Poissons','Épices']);
  const MARCHE_PRODUCTS=Object.freeze([
    {id:'melon',name:'Melon',rayon:0,price:6,shape:'circle',color:C.green},{id:'figue',name:'Figues',rayon:0,price:4,shape:'triangle',color:C.violet},{id:'peche',name:'Pêches',rayon:0,price:5,shape:'oval',color:C.amber},
    {id:'sardine',name:'Sardines',rayon:1,price:7,shape:'diamond',color:C.cyan,fresh:true},{id:'rouget',name:'Rougets',rayon:1,price:9,shape:'diamond',color:C.red,fresh:true},{id:'oursin',name:'Oursins',rayon:1,price:8,shape:'star',color:C.magenta,fresh:true},
    {id:'safran',name:'Safran',rayon:2,price:12,shape:'hex',color:'#ffb35c'},{id:'herbes',name:'Herbes',rayon:2,price:3,shape:'square',color:C.green},{id:'piment',name:'Piment néon',rayon:2,price:5,shape:'triangle',color:C.red}].map(Object.freeze));
  const MARCHE_NAMES=Object.freeze(['Fanny-7','Zélie','Kenji','Aïcha','Toinette','Nour','Marius','Honorine','Yasmine','Titou','Lou','Baptistine','Rémi','Sóley','Inès']);
  function marcheDay(seed,day,d){const r=rng('marche|'+seed+'|'+day),out=[];let t=1+r()*2;const base=Math.max(2.4,MARCHE.interval[clamp(d,0,3)]-day*.35);
    while(t<MARCHE.dayLen-6){const n=1+(r()<.45?1:0)+(r()<.15?1:0),lines=[];
      while(lines.length<n){const p=Math.floor(r()*MARCHE_PRODUCTS.length);if(lines.some(l=>l.p===p))continue;lines.push({p,q:1+(r()<.3?1:0)});}
      out.push({t:+t.toFixed(2),lines,name:MARCHE_NAMES[Math.floor(r()*MARCHE_NAMES.length)],patience:MARCHE.patience[clamp(d,0,3)]*(.85+r()*.3)});
      t+=base*(.7+r()*.6);}
    return out;}
  const marcheCanServe=(stock,client)=>client.lines.every(l=>stock[l.p]>=l.q);
  const marcheRestockCost=p=>Math.round(MARCHE.restock*MARCHE_PRODUCTS[p].price*MARCHE.wholesale);
  const marcheSatisfaction=(sum,served,lost)=>served+lost?Math.round(sum/(served+lost)):100;

  class MarcheGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);this.day=0;this.stock=new Array(MARCHE_PRODUCTS.length).fill(MARCHE.startStock);
      this.credits=MARCHE.startCredits;this.earned=0;this.served=0;this.lost=0;this.satSum=0;this.spoiled=0;this.pending=[];this.clients=[];this.focus=0;this.ccur=0;this.pcur=[0,0,0];
      this.busy=0;this.phase='day';this.finished=false;this.reason='';this.time=0;this.uid=0;this.startDay();}
    startDay(){this.arrivals=marcheDay(this.env.seed,this.day,this.d);this.dayT=0;this.phase='day';this.msg=`Journée ${this.day+1}/${MARCHE.days} : ouverture de l’étal`;}
    selProduct(){const r=clamp(this.focus-1,0,2);return MARCHE_PRODUCTS.findIndex(p=>p.rayon===r)+this.pcur[r];}
    key(code,down,ev){
      const mine=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter','KeyD'].includes(code);
      if(!down||ev?.repeat||this.finished)return mine;
      if(code==='ArrowLeft')this.focus=(this.focus+3)%4;
      else if(code==='ArrowRight')this.focus=(this.focus+1)%4;
      else if(code==='ArrowUp'||code==='ArrowDown'){const s=code==='ArrowUp'?-1:1;
        if(this.focus===0){const n=Math.max(1,this.clients.length);this.ccur=(this.ccur+s+n)%n;}else{const r=this.focus-1;this.pcur[r]=(this.pcur[r]+s+3)%3;}}
      else if(code==='Space'||code==='Enter')this.serve();
      else if(code==='KeyD')this.order();
      return mine;}
    pointer(type,x,y){if(type!=='down')return;if(x<440&&y>110){const i=Math.floor((y-110)/104);if(i<this.clients.length){this.focus=0;this.ccur=i;this.serve();}}
      else if(x>=460&&y>110&&y<560){const r=clamp(Math.floor((x-460)/260),0,2),i=Math.floor((y-150)/130);if(i>=0&&i<3){this.focus=r+1;this.pcur[r]=i;}}}
    serve(){if(this.phase!=='day')return;if(this.busy>0){this.msg='Service en cours…';return;}
      const c=this.clients[this.ccur];if(!c){this.msg='Aucun client';return;}
      if(!marcheCanServe(this.stock,c)){const miss=c.lines.filter(l=>this.stock[l.p]<l.q).map(l=>MARCHE_PRODUCTS[l.p].name);this.msg=`Rupture : ${miss.join(', ')}`;return;}
      let gain=0,items=0;for(const l of c.lines){this.stock[l.p]-=l.q;gain+=l.q*MARCHE_PRODUCTS[l.p].price;items+=l.q;}
      const sat=Math.round(50+50*c.patience/c.max);this.satSum+=sat;this.served++;this.credits+=gain;this.earned+=gain;
      this.busy=MARCHE.serveBase+MARCHE.serveItem*items;this.clients.splice(this.ccur,1);this.ccur=Math.min(this.ccur,Math.max(0,this.clients.length-1));
      this.msg=`${c.name} servi·e : +${gain} cr · satisfaction ${sat} %`;}
    order(){const p=this.focus===0?-1:this.selProduct();if(p<0){this.msg='Choisir un produit (← →) avant de commander';return;}
      const P=MARCHE_PRODUCTS[p],cost=marcheRestockCost(p);
      if(this.pending.some(o=>o.p===p)){this.msg=`${P.name} : livraison déjà en route`;return;}
      if(this.stock[p]+MARCHE.restock>MARCHE.maxStock){this.msg=`${P.name} : étal plein`;return;}
      if(this.credits<cost){this.msg=`Crédits insuffisants (${cost} cr)`;return;}
      this.credits-=cost;this.pending.push({p,t:MARCHE.delay[this.d]});this.msg=`Grossiste : ${MARCHE.restock} ${P.name} pour ${cost} cr, ${MARCHE.delay[this.d]} s`;}
    update(dt){
      if(this.finished)return;this.time+=dt;this.busy=Math.max(0,this.busy-dt);
      for(const o of this.pending)o.t-=dt;for(const o of this.pending.filter(o=>o.t<=0))this.stock[o.p]=Math.min(MARCHE.maxStock,this.stock[o.p]+MARCHE.restock);
      this.pending=this.pending.filter(o=>o.t>0);
      if(this.phase==='night'){this.nightT-=dt;if(this.nightT<=0){this.day++;if(this.day>=MARCHE.days){this.finished=true;this.reason='Cinq journées de marché';return;}this.startDay();}return;}
      this.dayT+=dt;
      while(this.arrivals.length&&this.arrivals[0].t<=this.dayT){const a=this.arrivals.shift();
        if(this.clients.length>=MARCHE.slots){this.lost++;this.msg='File pleine : un client repart';continue;}
        this.clients.push({id:++this.uid,name:a.name,lines:a.lines.map(l=>({...l})),patience:a.patience,max:a.patience});}
      for(const c of this.clients)c.patience-=dt;
      const gone=this.clients.filter(c=>c.patience<=0);if(gone.length){this.lost+=gone.length;this.msg=`${gone.map(c=>c.name).join(', ')} repart sans rien`;
        const cur=this.clients[this.ccur];this.clients=this.clients.filter(c=>c.patience>0);const i=this.clients.indexOf(cur);this.ccur=i>=0?i:Math.min(this.ccur,Math.max(0,this.clients.length-1));}
      if(this.dayT>=MARCHE.dayLen){let sp=0;MARCHE_PRODUCTS.forEach((p,i)=>{if(p.fresh){sp+=this.stock[i];this.stock[i]=0;}});this.spoiled+=sp;
        this.clients=[];this.ccur=0;this.phase='night';this.nightT=MARCHE.night;this.msg=`Fermeture : ${sp} poisson(s) non frais donnés à la cantine du Panier`;}}
    sat(){return marcheSatisfaction(this.satSum,this.served,this.lost);}
    result(){const sat=this.sat(),ok=this.served>=MARCHE.target[this.d]&&sat>=MARCHE.satisfaction,score=Math.max(0,Math.round(this.earned+this.served*10+sat*2));
      return {score,rank:rankOf(score,[[1500,'S'],[1200,'A'],[850,'B'],[400,'C']]),completed:ok,
        detail:`${this.served} client(s) servi(s) / objectif ${MARCHE.target[this.d]} · satisfaction ${sat} % · ${this.lost} perdu(s) · ${this.earned} cr fictifs`};}
    inspect(){return {kind:'marche',day:this.day,phase:this.phase,dayT:+this.dayT.toFixed(2),stock:this.stock.slice(),credits:this.credits,served:this.served,lost:this.lost,
      satisfaction:this.sat(),clients:this.clients.map(c=>({name:c.name,lines:c.lines.map(l=>({...l})),patience:+c.patience.toFixed(2)})),pending:this.pending.map(o=>({...o})),
      focus:this.focus,ccur:this.ccur,pcur:this.pcur.slice(),busy:+this.busy.toFixed(2),finished:this.finished};}
    draw(g,W,H){
      const env=this.env;bg(g,W,H,env,'#140e08');panel(g,0,0,W,70,env,C.amber);
      text(g,`MARCHÉ DU SOLEIL · jour ${Math.min(MARCHE.days,this.day+1)}/${MARCHE.days} · ${this.phase==='day'?Math.max(0,MARCHE.dayLen-this.dayT).toFixed(0)+' s':'fermé'}`,24,30,{size:19,weight:700,color:C.amber});
      text(g,`Crédits ${this.credits} cr · servis ${this.served}/${MARCHE.target[this.d]} · perdus ${this.lost} · satisfaction ${this.sat()} % (≥ ${MARCHE.satisfaction})`,24,58,{size:15,color:this.sat()<MARCHE.satisfaction?C.red:C.paper});
      text(g,this.busy>0?`Service ${this.busy.toFixed(1)} s`:'',1250,44,{align:'right',size:15,color:C.cyan});
      text(g,'CLIENTS',30,100,{size:15,weight:700,color:this.focus===0?C.cyan:C.dim});
      this.clients.forEach((c,i)=>{const y=110+i*104,on=i===this.ccur,can=marcheCanServe(this.stock,c);panel(g,20,y,420,96,env,on?(this.focus===0?C.cyan:C.paper):C.dim);
        text(g,(on?'▶ ':'')+c.name,36,y+26,{size:16,weight:700,color:can?C.green:C.paper});text(g,can?'prêt':'rupture',420,y+26,{align:'right',size:13,color:can?C.green:C.red});
        c.lines.forEach((l,j)=>{const P=MARCHE_PRODUCTS[l.p];shape(g,P.shape,46+j*130,y+54,10,P.color);text(g,`${l.q}× ${P.name}`,62+j*130,y+59,{size:13,color:this.stock[l.p]>=l.q?C.paper:C.red});});
        const f=clamp(c.patience/c.max,0,1);g.fillStyle=C.dim;g.fillRect(36,y+76,388,8);g.fillStyle=f<.3?C.red:f<.6?C.amber:C.green;g.fillRect(36,y+76,388*f,8);});
      MARCHE_RAYONS.forEach((name,r)=>{const x=460+r*260,on=this.focus===r+1;text(g,name.toUpperCase(),x+10,100,{size:15,weight:700,color:on?C.cyan:C.dim});
        MARCHE_PRODUCTS.filter(p=>p.rayon===r).forEach((P,i)=>{const p=MARCHE_PRODUCTS.indexOf(P),y=150+i*130,sel=this.pcur[r]===i,pend=this.pending.find(o=>o.p===p);
          panel(g,x,y-40,245,120,env,on&&sel?C.cyan:sel?C.paper:C.dim);shape(g,P.shape,x+30,y+4,16,P.color,C.ink);
          text(g,P.name,x+56,y-12,{size:16,weight:700});text(g,`${P.price} cr · stock ${this.stock[p]}`,x+56,y+12,{size:14,color:this.stock[p]?C.paper:C.red});
          text(g,pend?`livraison ${pend.t.toFixed(1)} s`:`réassort ${marcheRestockCost(p)} cr`,x+56,y+36,{size:12,color:pend?C.amber:C.dim});
          if(P.fresh)text(g,'frais du jour',x+56,y+58,{size:11,color:C.cyan});});});
      text(g,this.msg,640,668,{align:'center',size:15});
      text(g,'← → colonne (clients / rayons) · ↑ ↓ client ou produit · Espace servir le client choisi · D commander au grossiste',640,706,{align:'center',size:13,color:C.dim});
    }
  }
  function marcheBot(game){
    if(game.finished||game.phase!=='day')return;const m=mem(game);m.cool-=1/30;if(m.cool>0)return;m.cool=.15;
    let order=-1,best=-1;const late=MARCHE.dayLen-game.dayT<MARCHE.delay[game.d]+6;
    MARCHE_PRODUCTS.forEach((P,p)=>{if(game.pending.some(o=>o.p===p))return;const need=game.clients.reduce((s,c)=>s+c.lines.filter(l=>l.p===p).reduce((a,l)=>a+l.q,0),0);
      if(P.fresh&&late&&!need)return;const short=Math.max(need,2)-game.stock[p];
      if(short>0&&game.stock[p]+MARCHE.restock<=MARCHE.maxStock&&game.credits>=marcheRestockCost(p)&&short*10-P.price>best){best=short*10-P.price;order=p;}});
    const servable=game.clients.map((c,i)=>({c,i})).filter(o=>marcheCanServe(game.stock,o.c)).sort((a,b)=>a.c.patience-b.c.patience);
    if(order>=0&&(game.busy>0||!servable.length)){const r=MARCHE_PRODUCTS[order].rayon,i=order-MARCHE_PRODUCTS.findIndex(p=>p.rayon===r);
      if(game.focus!==r+1)press(game,game.focus<r+1?'ArrowRight':'ArrowLeft');else if(game.pcur[r]!==i)press(game,game.pcur[r]<i?'ArrowDown':'ArrowUp');else press(game,'KeyD');return;}
    if(game.busy>0||!servable.length)return;const t=servable[0].i;
    if(game.focus!==0)press(game,game.focus<=2?'ArrowLeft':'ArrowRight');else if(game.ccur!==t)press(game,game.ccur<t?'ArrowDown':'ArrowUp');else press(game,'Space');
  }

  const mod=(id,Game,controls,options,bot)=>Object.freeze({id,kind:'arcade',controls,options:options||(()=>[]),create:env=>new Game(env),bot});
  const MODULES=Object.freeze({
    tram:mod('tram',TramGame,['↑ / F traction, ↓ / D frein : un cran par appui (T3 → F4)','Arrêt complet sur le repère magenta, puis Espace : portes','8 arrêts Hikari → Vieux-Port ; terminus avec ≥ 6 arrêts dans la tolérance'],null,tramBot),
    ferry:mod('ferry',FerryGame,['← → barre · ↑ ↓ machine avant/arrière · Espace stop','D / F propulseur d’étrave ; vent et courant affichés','Sortir du port, secourir le kayakiste lentement, accoster au Frioul'],null,ferryBot),
    savon:mod('savon',SavonGame,['Flèches : curseur · Espace saisir puis flèche : échanger deux voisins','Lots de 3+ savons identiques ; le tapis avance régulièrement','6 commandes à livrer en 3 minutes ; échange sans lot : −2 s'],null,savonBot),
    santons:mod('santons',SantonsGame,['Flèches : case de la table 6×6 · D / F : choisir parmi 3 pièces','Espace : poser ; chaque pièce marque selon ses voisins','3 villages : atteindre le score et la condition de chacun'],null,santonsBot),
    marche:mod('marche',MarcheGame,['← → clients / rayons · ↑ ↓ client ou produit','Espace servir le client choisi · D commander au grossiste (délai)','5 journées de 60 s : servir l’objectif de clients, satisfaction ≥ 60 %'],null,marcheBot)
  });
  const API=Object.freeze({version:'0.79.0',MODULES,rng,hash,
    tram:{TRAM,TRAM_STOPS,TRAM_LIMITS,tramLimit,tramWorks,tramAccel,tramSchedule,tramStopScore,tramTotal,TramGame},
    ferry:{FERRY,FERRY_MAP,FERRY_TELEGRAPH,ferryThrust,ferrySteady,FERRY_MISSIONS,ferryDrift,ferryContact,ferryDockCheck,ferryWeather,FerryGame},
    savon:{SAVON,SOAPS,SAVON_ORDERS,savonOrders,savonFill,savonMatches,savonSwap,savonCollapse,savonShift,savonMoves,savonApply,SavonGame},
    santons:{SANTON,SANTON_TYPES,SANTON_VILLAGES,santonNeighbors,santonPieceScore,santonScore,santonCond,santonQueue,SantonsGame},
    marche:{MARCHE,MARCHE_RAYONS,MARCHE_PRODUCTS,marcheDay,marcheCanServe,marcheRestockCost,marcheSatisfaction,MarcheGame}});
  root.__SOMA_ARCADE79_SIM__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
