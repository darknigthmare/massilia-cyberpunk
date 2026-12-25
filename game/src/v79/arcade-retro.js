/* SOMA v79 arcade — rétro « salle Pixel de Sel » du Passage Hikari.
 * AR08 Gabian Squadron (shoot'em up vertical), AR10 Pixel Darse (plateformes horizontales sur les docks),
 * MA20 Le Panier Vertical (plateformes verticales, même physique), AR12 Memory Maze (labyrinthe à effaceurs),
 * A08 Calanque Dive (plongée en grotte, oxygène et lampe).
 * Jeux originaux, niveaux construits à la main en tables de tuiles, dessin vectoriel canvas (aucune image).
 * Tout hasard passe par un PRNG déterministe ; coordonnées virtuelles 1280×720 ; cœurs de règles purs exportés pour Node. */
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

  // ---------------------------------------------------------------- commun
  const T=40;
  const hcOf=env=>!!env?.settings?.highContrast,rmOf=env=>!!env?.settings?.reduceMotion;
  const pad=rows=>{const w=Math.max(...rows.map(r=>r.length));return rows.map(r=>r.padEnd(w,'.'));};
  const boxHit=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  const ARROW={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
  const BOTKEYS=new WeakMap(),BOTMEM=new WeakMap();
  function hold(game,code,on){let s=BOTKEYS.get(game);if(!s)BOTKEYS.set(game,s=new Set());on=!!on;if(on===s.has(code))return;if(on)s.add(code);else s.delete(code);game.key(code,on,{repeat:false});}
  function tap(game,code){hold(game,code,false);hold(game,code,true);}
  function memo(game,init){let m=BOTMEM.get(game);if(!m)BOTMEM.set(game,m=init());return m;}
  function arrows(game,l,r,u,d){hold(game,'ArrowLeft',l);hold(game,'ArrowRight',r);hold(game,'ArrowUp',u);hold(game,'ArrowDown',d);}
  function hudBar(g,W,env,left,right){const hc=hcOf(env);g.fillStyle=hc?'#000':'#071016';g.fillRect(0,0,W,46);g.strokeStyle=C.cyan;g.lineWidth=hc?3:1;
    g.beginPath();g.moveTo(0,46);g.lineTo(W,46);g.stroke();text(g,left,18,30,{size:17,weight:700,color:C.amber});text(g,right,W-18,30,{size:16,align:'right'});}
  function helpLine(g,W,H,env,s){const hc=hcOf(env);g.fillStyle=hc?'#000':'#071016';g.fillRect(0,H-30,W,30);text(g,s,W/2,H-10,{size:14,align:'center',color:hc?C.paper:'#a9b5b7'});}
  function banner(g,W,H,env,msg){if(!msg)return;g.font='700 22px monospace';const w=Math.max(320,msg.length*14+40);g.fillStyle=hcOf(env)?'#000':'#071016e0';
    g.fillRect(W/2-w/2,H/2-34,w,56);g.strokeStyle=C.amber;g.lineWidth=2;g.strokeRect(W/2-w/2,H/2-34,w,56);text(g,msg,W/2,H/2+2,{size:22,weight:700,align:'center',color:C.amber});}
  function diamond(g,x,y,r){g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath();}

  class Base{
    constructor(env,kind){this.env=env;this.kind=kind;this.d=dIndex(env.difficulty);this.r=rng(`${env.seed}|${kind}`);this.finished=false;this.reason='';this.completed=false;
      this.time=0;this.score=0;this.inp={left:false,right:false,up:false,down:false};this.last=null;this.msg='';this.msgT=0;}
    arrow(code,down){const k=ARROW[code];if(!k)return false;this.inp[k]=!!down;if(down)this.last=k;return true;}
    say(m,t=2){this.msg=m;this.msgT=t;}
    tick(dt){this.time+=dt;if(this.msgT>0){this.msgT-=dt;if(this.msgT<=0)this.msg='';}}
    end(reason,ok){if(this.finished)return;this.finished=true;this.reason=reason;this.completed=!!ok;}
    pointer(){}
    pause(){}
    resume(){}
    stop(){}
  }

  // =====================================================================
  // AR08 — Gabian Squadron : shoot'em up vertical, 3 zones, un boss par zone.
  const SHMUP=Object.freeze({x0:340,x1:940,speed:360,lives:[5,3,3,2],bombs:[4,3,2,2],bullet:[.72,1,1.15,1.3],rate:[.7,1,1.2,1.4],density:[.7,1,1.2,1.4],
    bossHp:[.7,1,1.2,1.4],time:345,fire:.11,
    zones:[
      {name:'Vieux-Port',boss:'Méga-Pub Savon Lumen',bossHp:170,bossAt:44,color:'#0b2a3a',
        waves:[[1,'pub',5,.25,.45],[5,'pub',5,.75,.45],[9,'zig',5,.5,.4],[14,'pub',4,.3,.35],[14.2,'pub',4,.7,.35],[19,'tank',1,.5,0],[24,'zig',5,.3,.35],[28,'zig',5,.7,.35],[33,'pub',7,.5,.3],[38,'tank',1,.35,0],[38.5,'tank',1,.65,0]]},
      {name:'Frioul',boss:'Dirigeable Soda Calypso',bossHp:220,bossAt:46,color:'#0c3340',
        waves:[[1,'zig',6,.3,.35],[5,'zig',6,.7,.35],[9,'pub',6,.5,.3],[13,'tank',1,.3,0],[13.5,'tank',1,.7,0],[19,'pub',5,.2,.3],[19.2,'pub',5,.8,.3],[25,'zig',7,.5,.3],[30,'tank',1,.5,0],[34,'pub',8,.35,.25],[38,'zig',6,.65,.3]]},
      {name:'Grand large',boss:'Porte-écran Hyperpub',bossHp:270,bossAt:48,color:'#06202e',
        waves:[[1,'pub',6,.3,.3],[3,'pub',6,.7,.3],[7,'zig',7,.5,.3],[11,'tank',1,.25,0],[11.3,'tank',1,.75,0],[17,'zig',6,.3,.3],[17.2,'zig',6,.7,.3],[23,'pub',8,.5,.25],[28,'tank',1,.5,0],[32,'zig',8,.4,.28],[37,'pub',6,.25,.3],[37.2,'pub',6,.75,.3],[41,'tank',1,.5,0]]}]});
  const FOES=Object.freeze({pub:{hp:3,r:16,score:100,speed:110,every:1.7},zig:{hp:2,r:14,score:150,speed:85,every:2.2},tank:{hp:14,r:26,score:500,speed:70,every:2.6}});
  function aimed(sx,sy,tx,ty,speed){const a=Math.atan2(ty-sy,tx-sx);return {x:sx,y:sy,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r:6};}
  function fan(sx,sy,a0,count,spread,speed){const out=[];for(let i=0;i<count;i++){const a=a0+(i-(count-1)/2)*spread;out.push({x:sx,y:sy,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r:6});}return out;}
  function ring(sx,sy,count,speed,phase=0){return fan(sx,sy,phase+Math.PI*(count-1)/count,count,2*Math.PI/count,speed);}
  const dist=(a,b,c,d)=>Math.hypot(a-c,b-d);

  class ShmupGame extends Base{
    constructor(env){super(env,'shmup');const d=this.d;this.lives=SHMUP.lives[d];this.bombs=SHMUP.bombs[d];this.zone=0;this.zt=0;this.waveI=0;this.queue=[];
      this.p={x:640,y:620,inv:2,shield:false,dbl:false};this.shots=[];this.eb=[];this.foes=[];this.items=[];this.boss=null;this.fireCd=0;this.kills=0;this.bombsUsed=0;
      this.hits=0;this.cleared=0;this.ring=0;this.say(`Zone 1 : ${SHMUP.zones[0].name}`);}
    key(code,down,ev){if(this.arrow(code,down))return true;if(code==='Space'||code==='KeyF'||code==='KeyK'){this.inp.fire=!!down;return true;}
      if(code==='KeyD'||code==='KeyL'){if(down&&!ev?.repeat)this.bomb();return true;}return false;}
    bomb(){if(this.finished||this.bombs<=0)return;this.bombs--;this.bombsUsed++;this.eb=[];this.ring=.6;
      for(const f of this.foes)f.hp-=8;if(this.boss&&this.boss.y>60)this.boss.hp-=12;this.p.inv=Math.max(this.p.inv,1);}
    update(dt){
      if(this.finished)return;this.tick(dt);this.zt+=dt;const d=this.d,Z=SHMUP.zones[this.zone],p=this.p,bm=SHMUP.bullet[d],rate=SHMUP.rate[d];
      if(this.time>=SHMUP.time){this.end('Temps écoulé',false);return;}
      if(this.ring>0)this.ring-=dt;
      while(this.waveI<Z.waves.length&&Z.waves[this.waveI][0]<=this.zt){const [t,type,n,xf,gap]=Z.waves[this.waveI++];const count=Math.max(1,Math.round(n*SHMUP.density[d]));
        for(let i=0;i<count;i++){const off=type==='tank'?0:(i%2?1:-1)*Math.ceil(i/2)*34;this.queue.push({at:t+i*gap,type,x:clamp(SHMUP.x0+40+xf*520+off+(this.r()-.5)*20,SHMUP.x0+30,SHMUP.x1-30)});}}
      for(const q of this.queue)if(q.at<=this.zt){const F=FOES[q.type];this.foes.push({type:q.type,x:q.x,x0:q.x,y:-30,vx:0,vy:F.speed,hp:F.hp,r:F.r,t:0,cd:.6+this.r()*.8});q.done=true;}
      this.queue=this.queue.filter(q=>!q.done);
      if(!this.boss&&this.zt>=Z.bossAt){this.boss={x:640,y:-90,hp:Math.round(Z.bossHp*SHMUP.bossHp[d]),max:Math.round(Z.bossHp*SHMUP.bossHp[d]),t:0,cd:1.5,cd2:3,cd3:.5};this.say(`Boss : ${Z.boss}`);}
      // joueur
      let dx=(this.inp.right?1:0)-(this.inp.left?1:0),dy=(this.inp.down?1:0)-(this.inp.up?1:0);if(dx&&dy){dx*=Math.SQRT1_2;dy*=Math.SQRT1_2;}
      p.x=clamp(p.x+dx*SHMUP.speed*dt,SHMUP.x0+14,SHMUP.x1-14);p.y=clamp(p.y+dy*SHMUP.speed*dt,90,700);if(p.inv>0)p.inv-=dt;
      this.fireCd-=dt;if(this.inp.fire&&this.fireCd<=0){this.fireCd=SHMUP.fire;
        if(p.dbl)this.shots.push({x:p.x-10,y:p.y-14,vx:-40},{x:p.x+10,y:p.y-14,vx:40});else this.shots.push({x:p.x,y:p.y-14,vx:0});}
      for(const s of this.shots){s.y-=900*dt;s.x+=s.vx*dt;}
      // ennemis
      for(const f of this.foes){const F=FOES[f.type],ox=f.x,oy=f.y;f.t+=dt;
        if(f.type==='pub')f.y+=F.speed*dt;
        else if(f.type==='zig'){f.y+=F.speed*dt;f.x=clamp(f.x0+Math.sin(f.t*2.2)*90,SHMUP.x0+20,SHMUP.x1-20);}
        else{if(f.t<7)f.y=Math.min(150,f.y+F.speed*dt);else f.y+=F.speed*1.5*dt;}
        f.vx=(f.x-ox)/dt;f.vy=(f.y-oy)/dt;f.cd-=dt;
        if(f.cd<=0&&f.y>20&&f.y<460){f.cd=F.every/rate;
          if(f.type==='pub')this.eb.push(aimed(f.x,f.y,p.x,p.y,190*bm));
          else if(f.type==='zig')this.eb.push(...fan(f.x,f.y,Math.PI/2,3,.35,170*bm));
          else this.eb.push(...ring(f.x,f.y,10,140*bm,f.t));}}
      const B=this.boss;
      if(B){B.t+=dt;B.y=Math.min(140,B.y+60*dt);B.x=640+Math.sin(B.t*.55)*190;
        if(B.y>=100){B.cd-=dt;B.cd2-=dt;B.cd3-=dt;
          if(this.zone===0){if(B.cd<=0){B.cd=1.5/rate;this.eb.push(...fan(B.x,B.y+30,Math.atan2(p.y-B.y,p.x-B.x),5,.2,190*bm));}if(B.cd2<=0){B.cd2=3.2/rate;this.eb.push(...ring(B.x,B.y,12,130*bm,B.t));}}
          else if(this.zone===1){if(B.cd3<=0){B.cd3=.2/rate;const a=B.t*2.1;this.eb.push(...fan(B.x,B.y,a,1,0,150*bm),...fan(B.x,B.y,a+Math.PI,1,0,150*bm));}if(B.cd<=0){B.cd=2.6/rate;this.eb.push(...fan(B.x,B.y+30,Math.atan2(p.y-B.y,p.x-B.x),3,.18,200*bm));}}
          else{if(B.cd2<=0){B.cd2=2.6/rate;this.eb.push(...ring(B.x,B.y,14,135*bm,B.t));}if(B.cd<=0){B.cd=1.8/rate;this.eb.push(...fan(B.x,B.y+30,Math.atan2(p.y-B.y,p.x-B.x),7,.16,185*bm));}
            if(B.cd3<=0){B.cd3=.32/rate;this.eb.push(...fan(B.x,B.y,B.t*1.7,1,0,140*bm));}}}}
      for(const b of this.eb){b.x+=b.vx*dt;b.y+=b.vy*dt;}
      for(const it of this.items)it.y+=90*dt;
      // tirs du joueur
      for(const s of this.shots){
        for(const f of this.foes)if(f.hp>0&&!s.hit&&dist(s.x,s.y,f.x,f.y)<f.r+5){f.hp--;s.hit=true;}
        if(B&&!s.hit&&B.y>60&&Math.abs(s.x-B.x)<80&&Math.abs(s.y-B.y)<36){B.hp--;s.hit=true;this.score+=2;}}
      for(const f of this.foes)if(f.hp<=0&&!f.dead){f.dead=true;this.kills++;this.score+=FOES[f.type].score;
        if(f.type==='tank'||this.kills%9===0)this.items.push({x:f.x,y:f.y,kind:(this.kills+(f.type==='tank'?1:0))%2?'shield':'dbl'});}
      // collisions joueur
      for(const b of this.eb)if(!b.gone&&dist(b.x,b.y,p.x,p.y)<b.r+5){b.gone=true;this.hurt();}
      for(const f of this.foes)if(!f.dead&&dist(f.x,f.y,p.x,p.y)<f.r+8){f.hp-=4;this.hurt();}
      if(B&&Math.abs(p.x-B.x)<84&&Math.abs(p.y-B.y)<40)this.hurt();
      for(const it of this.items)if(!it.got&&dist(it.x,it.y,p.x,p.y)<26){it.got=true;this.score+=200;if(it.kind==='dbl')p.dbl=true;else p.shield=true;this.say(it.kind==='dbl'?'Tir double !':'Bouclier !',1.2);}
      const inF=o=>o.x>SHMUP.x0-30&&o.x<SHMUP.x1+30&&o.y>-120&&o.y<760;
      this.shots=this.shots.filter(s=>!s.hit&&s.y>-20);this.eb=this.eb.filter(b=>!b.gone&&inF(b));this.foes=this.foes.filter(f=>!f.dead&&inF(f));this.items=this.items.filter(i=>!i.got&&i.y<740);
      if(this.finished)return;
      if(B&&B.hp<=0){this.score+=3000*(this.zone+1);this.cleared++;this.eb=[];this.boss=null;
        if(this.zone>=2){this.score+=this.lives*1000+this.bombs*300;this.end('Boss du large détruit',true);return;}
        this.zone++;this.zt=0;this.waveI=0;this.queue=[];this.say(`Zone ${this.zone+1} : ${SHMUP.zones[this.zone].name}`);}
    }
    hurt(){const p=this.p;if(p.inv>0||this.finished)return;if(p.shield){p.shield=false;p.inv=1.2;this.say('Bouclier perdu',1);return;}
      this.lives--;this.hits++;p.dbl=false;p.inv=2.2;this.eb=this.eb.filter(b=>dist(b.x,b.y,p.x,p.y)>140);
      if(this.lives<=0)this.end('Drone abattu',false);else this.say('Touché !',1);}
    result(){const score=Math.max(0,Math.round(this.score));
      return {score,rank:rankOf(score,[[42000,'S'],[32000,'A'],[18000,'B'],[1,'C']]),completed:this.completed,
        detail:`Zone ${this.zone+1}/3 · ${this.cleared} boss · ${this.kills} drones pub · ${Math.max(0,this.lives)} vie(s) · ${this.bombsUsed} bombe(s)`};}
    inspect(){return {kind:'shmup',zone:this.zone,zoneTime:+this.zt.toFixed(2),lives:this.lives,bombs:this.bombs,score:Math.round(this.score),kills:this.kills,
      boss:this.boss?{hp:this.boss.hp,max:this.boss.max}:null,foes:this.foes.length,bullets:this.eb.length,player:{x:Math.round(this.p.x),y:Math.round(this.p.y),dbl:this.p.dbl,shield:this.p.shield},finished:this.finished};}
    draw(g,W,H){
      const env=this.env,hc=hcOf(env),rm=rmOf(env),Z=SHMUP.zones[this.zone],X0=SHMUP.x0,X1=SHMUP.x1,p=this.p;
      bg(g,W,H,env,'#05121a');g.fillStyle=hc?'#000':Z.color;g.fillRect(X0,0,X1-X0,H);
      const off=rm?0:(this.time*70)%60;g.strokeStyle=hc?'#1d3a44':'#59d9d222';g.lineWidth=2;
      for(let y=-60+off;y<H;y+=60){g.beginPath();for(let x=X0;x<=X1;x+=30)g.lineTo(x,y+((x/30)%2?6:0));g.stroke();}
      if(this.zone===0){g.fillStyle='#22313a';g.fillRect(X0,0,26,H);g.fillRect(X1-26,0,26,H);}
      else if(this.zone===1){g.fillStyle='#3a3a2a';g.beginPath();g.ellipse(X0+40,(rm?300:(this.time*30)%900-100),50,90,0,0,7);g.fill();}
      for(const it of this.items){if(it.kind==='dbl'){g.fillStyle=C.cyan;g.fillRect(it.x-12,it.y-12,24,24);text(g,'×2',it.x,it.y+5,{size:13,align:'center',color:C.ink,weight:700});}
        else{g.fillStyle=C.amber;g.beginPath();g.arc(it.x,it.y,13,0,7);g.fill();text(g,'B',it.x,it.y+5,{size:13,align:'center',color:C.ink,weight:700});}}
      for(const f of this.foes){
        if(f.type==='pub'){g.fillStyle=C.magenta;g.fillRect(f.x-17,f.y-12,34,24);text(g,'PUB',f.x,f.y+4,{size:11,align:'center',color:C.ink,weight:700});g.strokeStyle=C.paper;g.lineWidth=1;g.strokeRect(f.x-17,f.y-12,34,24);}
        else if(f.type==='zig'){g.fillStyle=C.amber;diamond(g,f.x,f.y,15);g.fill();g.fillStyle=C.ink;g.fillRect(f.x-3,f.y-3,6,6);}
        else{g.fillStyle='#1b2633';g.fillRect(f.x-30,f.y-20,60,40);g.strokeStyle=C.magenta;g.lineWidth=3;g.strokeRect(f.x-30,f.y-20,60,40);text(g,'ÉCRAN',f.x,f.y+5,{size:11,align:'center',color:C.magenta,weight:700});}}
      const B=this.boss;
      if(B){g.fillStyle='#2a1830';g.fillRect(B.x-84,B.y-38,168,76);g.strokeStyle=C.magenta;g.lineWidth=4;g.strokeRect(B.x-84,B.y-38,168,76);
        for(let i=-1;i<=1;i++){g.fillStyle=C.amber;g.beginPath();g.arc(B.x+i*46,B.y,11,0,7);g.fill();}
        text(g,Z.boss,B.x,B.y-46,{size:13,align:'center',color:C.paper});
        g.fillStyle='#000';g.fillRect(X0+20,54,X1-X0-40,10);g.fillStyle=C.magenta;g.fillRect(X0+20,54,(X1-X0-40)*clamp(B.hp/B.max,0,1),10);}
      g.fillStyle=C.cyan;for(const s of this.shots)g.fillRect(s.x-2,s.y-8,4,16);
      for(const b of this.eb){g.fillStyle=hc?C.paper:C.magenta;g.beginPath();g.arc(b.x,b.y,b.r,0,7);g.fill();g.strokeStyle=hc?C.magenta:C.paper;g.lineWidth=hc?3:1.5;g.stroke();}
      g.globalAlpha=p.inv>0?.5:1;
      g.fillStyle=C.paper;g.beginPath();g.moveTo(p.x-22,p.y+6);g.lineTo(p.x,p.y-4);g.lineTo(p.x+22,p.y+6);g.lineTo(p.x,p.y+2);g.closePath();g.fill();
      g.beginPath();g.ellipse(p.x,p.y,6,13,0,0,7);g.fill();g.fillStyle=C.amber;g.beginPath();g.moveTo(p.x-3,p.y-12);g.lineTo(p.x,p.y-20);g.lineTo(p.x+3,p.y-12);g.fill();
      g.strokeStyle=C.cyan;g.lineWidth=2;g.beginPath();g.arc(p.x,p.y+4,16,0,7);g.stroke();g.globalAlpha=1;
      if(p.shield){g.strokeStyle=C.amber;g.lineWidth=3;g.beginPath();g.arc(p.x,p.y,24,0,7);g.stroke();}
      g.fillStyle=C.red;g.beginPath();g.arc(p.x,p.y,4,0,7);g.fill();
      if(this.ring>0){g.strokeStyle=C.amber;g.lineWidth=4;g.beginPath();g.arc(p.x,p.y,40+(.6-this.ring)*600,0,7);g.stroke();}
      // panneaux latéraux
      g.fillStyle=hc?'#000':C.panel;g.fillRect(0,0,X0,H);g.fillRect(X1,0,W-X1,H);g.strokeStyle=C.cyan;g.lineWidth=hc?3:1;g.strokeRect(X0,0,X1-X0,H);
      text(g,'GABIAN SQUADRON',170,60,{size:20,weight:700,align:'center',color:C.cyan});text(g,`SCORE ${Math.round(this.score)}`,40,120,{size:18,color:C.amber,weight:700});
      text(g,`Vies    ${'▲'.repeat(Math.max(0,this.lives))}`,40,160,{size:16});text(g,`Bombes  ${'●'.repeat(this.bombs)}`,40,192,{size:16});
      text(g,`Zone ${this.zone+1}/3 · ${Z.name}`,40,232,{size:15,color:C.cyan});text(g,`Temps ${Math.max(0,SHMUP.time-this.time).toFixed(0)} s`,40,262,{size:15});
      text(g,`Tir ${p.dbl?'double ×2':'simple'}${p.shield?' · bouclier':''}`,40,292,{size:14});
      text(g,'Objectif : détruire',40,350,{size:14,color:C.dim});text(g,'le boss de chaque zone',40,370,{size:14,color:C.dim});
      text(g,'← ↑ → ↓ piloter',X1+30,120,{size:14});text(g,'Espace / F tirer',X1+30,146,{size:14});text(g,'D bombe',X1+30,172,{size:14});
      text(g,'Drones pub fictifs :',X1+30,230,{size:13,color:C.dim});text(g,'PUB vise le joueur',X1+30,252,{size:13,color:C.magenta});
      text(g,'◆ tire en éventail',X1+30,274,{size:13,color:C.amber});text(g,'ÉCRAN tire en cercle',X1+30,296,{size:13,color:C.paper});
      banner(g,W,H,env,this.msg);
    }
  }
  function shmupBot(g){
    if(g.finished)return;hold(g,'Space',true);const p=g.p,S=SHMUP.speed,th=[];
    for(const b of g.eb)if(Math.abs(b.x-p.x)<260&&b.y>p.y-320&&b.y<p.y+120)th.push([b.x,b.y,b.vx,b.vy,b.r+7]);
    for(const f of g.foes)if(Math.abs(f.x-p.x)<260&&f.y>p.y-360)th.push([f.x,f.y,f.vx||0,f.vy||0,f.r+12]);
    if(g.boss)th.push([g.boss.x,g.boss.y,0,0,95]);
    let tx=640;const it=g.items.find(i=>i.y<p.y+20);
    if(it)tx=it.x;else if(g.boss)tx=g.boss.x;else{let best=null;for(const f of g.foes)if(f.y<p.y-60&&(!best||f.y>best.y))best=f;if(best)tx=best.x;}
    let bd=null,bc=1e9;
    for(let ix=-1;ix<=1;ix++)for(let iy=-1;iy<=1;iy++){let vx=ix,vy=iy;if(ix&&iy){vx*=Math.SQRT1_2;vy*=Math.SQRT1_2;}let cost=0,x=p.x,y=p.y;
      for(let k=1;k<=12;k++){const t=k*.05;x=clamp(p.x+vx*S*t,SHMUP.x0+14,SHMUP.x1-14);y=clamp(p.y+vy*S*t,90,700);
        for(const [bx,by,bvx,bvy,r] of th){const dd=Math.hypot(bx+bvx*t-x,by+bvy*t-y)-r;if(dd<0)cost+=1000/k;else if(dd<24)cost+=(24-dd)*1.5/k;}}
      cost+=Math.abs(x-tx)*.025+Math.abs(y-600)*.012+(x<SHMUP.x0+40||x>SHMUP.x1-40?2:0);
      if(cost<bc){bc=cost;bd=[ix,iy];}}
    arrows(g,bd[0]<0,bd[0]>0,bd[1]<0,bd[1]>0);
    if(bc>=900&&p.inv<=0&&!p.shield&&g.bombs>0)tap(g,'KeyD');else hold(g,'KeyD',false);
  }

  // =====================================================================
  // Physique de plateforme partagée (AR10 Pixel Darse, MA20 Le Panier Vertical).
  // Tuiles : '#' plein, '-' passerelle franchissable par-dessous, 'H' échelle (son sommet porte), 'L' linge rebondissant.
  const PHYS=Object.freeze({g:1800,run:240,accG:2400,accA:1500,jump:640,cut:-230,maxFall:880,climb:150,bounce:930,coyote:.1,buffer:.12,w:24,h:36});
  const isSolid=ch=>ch==='#';
  function isTop(w,c,r){const ch=w.at(c,r);return ch==='-'||ch==='L'||(ch==='H'&&w.at(c,r-1)!=='H');}
  function platStep(p,inp,dt,w){
    const P=PHYS,ev=[];
    if(p.on!=null&&w.movers&&w.movers[p.on])p.x+=w.movers[p.on].dx;
    p.buf=inp.jumpPress?P.buffer:Math.max(0,p.buf-dt);
    const cx=p.x+P.w/2,col=Math.floor(cx/T),lcx=col*T+T/2,feet0=p.y+P.h;
    if(!p.climb&&Math.abs(cx-lcx)<14&&((inp.up&&w.at(col,Math.floor((feet0-1)/T))==='H')||(inp.down&&p.ground&&w.at(col,Math.floor((feet0+1)/T))==='H'))){p.climb=true;p.on=null;}
    if(p.climb){
      p.x=lcx-P.w/2;p.vx=0;
      if(p.buf>0){p.climb=false;p.buf=0;p.vy=-P.jump*.8;p.jumping=true;ev.push('jump');return ev;}
      if((inp.left||inp.right)&&!inp.up&&!inp.down){p.climb=false;return ev;}
      const dir=(inp.down?1:0)-(inp.up?1:0);p.vy=dir*P.climb;p.y+=p.vy*dt;p.ground=false;const feet=p.y+P.h;
      if(dir<0&&w.at(col,Math.floor((feet-1)/T))!=='H'){p.y=Math.ceil(feet/T)*T-P.h;p.climb=false;p.vy=0;p.ground=true;}
      else if(dir>0){const r=Math.floor(feet/T),ch=w.at(col,r);
        if(isSolid(ch)||(ch!=='H'&&isTop(w,col,r))){p.y=r*T-P.h;p.climb=false;p.vy=0;p.ground=true;}
        else if(w.at(col,Math.floor((feet-1)/T))!=='H'&&ch!=='H')p.climb=false;}
      return ev;
    }
    const dir=(inp.right?1:0)-(inp.left?1:0),acc=p.ground?P.accG:P.accA;
    p.vx+=clamp(dir*P.run-p.vx,-acc*dt,acc*dt);
    p.coyote=p.ground?P.coyote:Math.max(0,p.coyote-dt);
    if(p.buf>0&&p.coyote>0){p.vy=-P.jump;p.buf=0;p.coyote=0;p.ground=false;p.on=null;p.jumping=true;ev.push('jump');}
    if(p.jumping&&!inp.jump&&p.vy<P.cut)p.vy=P.cut;
    if(p.vy>=0)p.jumping=false;
    p.vy=Math.min(P.maxFall,p.vy+P.g*dt);
    p.x+=p.vx*dt;
    const r0=Math.floor(p.y/T),r1=Math.floor((p.y+P.h-.01)/T);
    if(p.vx>0){const c=Math.floor((p.x+P.w-.01)/T);for(let r=r0;r<=r1;r++)if(isSolid(w.at(c,r))){p.x=c*T-P.w;p.vx=0;break;}}
    else if(p.vx<0){const c=Math.floor(p.x/T);for(let r=r0;r<=r1;r++)if(isSolid(w.at(c,r))){p.x=(c+1)*T;p.vx=0;break;}}
    const prevTop=p.y,prevFeet=p.y+P.h;p.y+=p.vy*dt;p.ground=false;p.on=null;
    const c0=Math.floor((p.x+1)/T),c1=Math.floor((p.x+P.w-1)/T);
    if(p.vy<0){for(let r=Math.floor(prevTop/T);r>=Math.floor(p.y/T);r--){let hit=false;for(let c=c0;c<=c1;c++)if(isSolid(w.at(c,r))&&(r+1)*T<=prevTop+.01)hit=true;
        if(hit){p.y=(r+1)*T;p.vy=0;p.jumping=false;break;}}}
    else{
      const feet=p.y+P.h;let land=null,bounce=false,mover=null;
      for(let r=Math.floor(prevFeet/T);r<=Math.floor(feet/T)&&land==null;r++){const top=r*T;if(top<prevFeet-.01||top>feet)continue;
        let sup=false,nonL=false;for(let c=c0;c<=c1;c++){const ch=w.at(c,r);if(isSolid(ch)||isTop(w,c,r)){sup=true;if(ch!=='L')nonL=true;}}
        if(sup){land=top;bounce=!nonL;}}
      (w.movers||[]).forEach((m,i)=>{if(p.x+P.w>m.x+2&&p.x<m.x+m.w-2&&prevFeet<=m.y+.5&&feet>=m.y&&(land==null||m.y<land)){land=m.y;mover=i;bounce=false;}});
      if(land!=null){p.y=land-P.h;if(bounce){p.vy=-P.bounce;p.jumping=false;ev.push('bounce');}else{p.vy=0;p.ground=true;p.on=mover;}}
    }
    return ev;
  }
  function patrol(f,speed,dt,w,range){
    if(f.stun>0){f.stun-=dt;return;}
    const nx=f.x+f.dir*speed*dt,front=f.dir>0?nx+f.w:nx,c=Math.floor(front/T),body=Math.floor((f.y+f.h-1)/T),feet=Math.floor((f.y+f.h+1)/T);
    if(isSolid(w.at(c,body))||!(isSolid(w.at(c,feet))||isTop(w,c,feet))||Math.abs(nx-f.x0)>range)f.dir*=-1;else f.x=nx;
  }

  const DARSE_LEVELS=Object.freeze([
    {name:'Quai des Gabians',par:60,cranes:[[42,9,3,42,45,60]],rows:["....................................................................................",
      "....................................................................................",
      "....................................................................................",
      "....................................................................................",
      "....................................................................................",
      "...................................cc...............................................",
      "............c.............c....c..----.......c....c.........c....c.....c............",
      ".....cc.........c.................................#....................#............",
      ".P.......c......#.....r.................k.........#.....r.............##.....r...E..",
      "############..################..##########......################...#################",
      "############..################..##########......################...#################",
      "############..################..##########......################...#################"]},
    {name:'Darse des Grues',par:75,cranes:[[35,9,3,35,39,70],[87,9,3,87,91,70]],rows:["....................................................................................................................",
      "....................................................................................................................",
      "....................................................................................................................",
      "....................................................................................................................",
      "................................................c...................................................................",
      "...............................................---......c...c.......................................................",
      "...........c....c..............c......c...................................c....c..........c.........................",
      "....c.....................................................######....................c....................c...c......",
      ".P...........########.....r................k....r.........######k....r.........................k....r........#...E..",
      "##########...######################.......##############..####################...######.......######################",
      "##########...######################.......##############..####################...######.......######################",
      "##########...######################.......##############..####################...######.......######################"]},
    {name:'Môle du Large',par:90,cranes:[[42,9,3,42,46,80],[85,9,3,85,89,80]],rows:["........................................................................................................................",
      "........................................................................................................................",
      "........................................................................................................................",
      "........................................................................................................................",
      "........................................................................................................................",
      "..................c............................................c....c...................................................",
      ".........c....c...............c......c.......c.............c.....................c......c............c..................",
      "....c....................r...........#...........................######...........................................c.....",
      ".P.........######...##############...#............k....r.........######.....r................k................r.......E.",
      "########...######...######################.......##############..####################.......########...#################",
      "########...######...######################.......##############..####################.......########...#################",
      "########...######...######################.......##############..####################.......########...#################"]}]);
  const PANIER_SECTIONS=Object.freeze([
    {name:'Montée des Accoules',par:35,rows:["################",
      "#.........F....#",
      "#..............#",
      "#.......E.s....#",
      "#--------------#",
      "#..............#",
      "#..............#",
      "#...........s..#",
      "#----------H-L-#",
      "#.....F....H...#",
      "#..........H...#",
      "#...s....s.H...#",
      "#--------------#",
      "#..............#",
      "#..............#",
      "#......t.......#",
      "#-L----------H-#",
      "#.......F....H.#",
      "#............H.#",
      "#....s....s..H.#",
      "#--------------#",
      "#.....F........#",
      "#..............#",
      "#.......st.....#",
      "#--L--------H--#",
      "#...........H..#",
      "#...........H..#",
      "#.P...s..s..H..#",
      "################"]},
    {name:'Escaliers du Panier',par:40,rows:["################",
      "#.....F........#",
      "#..............#",
      "#......st.s.E..#",
      "#-H------------#",
      "#.H............#",
      "#.H............#",
      "#.H.s..........#",
      "#--------------#",
      "#....s.........#",
      "#....#.........#",
      "#....##..ts....#",
      "#-----------H--#",
      "#......F....H..#",
      "#...........H..#",
      "#.......s...H..#",
      "#--------------#",
      "#..............#",
      "#..............#",
      "#....s..ts.....#",
      "#-L-----------H#",
      "#.........F...H#",
      "#.............H#",
      "#..........s..H#",
      "#......s#------#",
      "#......##......#",
      "#.....###......#",
      "#.Ps.####......#",
      "################"]},
    {name:'Clocher des Accoules',par:45,rows:["################",
      "#.........F....#",
      "#..............#",
      "#....s..ts..E..#",
      "#--H-----------#",
      "#..H.....F.....#",
      "#..H...........#",
      "#..H..s.ts.....#",
      "#--------------#",
      "#.....F........#",
      "#..............#",
      "#.......t.s....#",
      "#-----------HL-#",
      "#........F..H..#",
      "#...........H..#",
      "#...s.t..s..H..#",
      "#--------------#",
      "#.......F......#",
      "#..............#",
      "#.....st.......#",
      "#-L----------H-#",
      "#....F.......H.#",
      "#............H.#",
      "#......t..s..H.#",
      "#--------------#",
      "#..............#",
      "#..............#",
      "#....s..s....P.#",
      "###L############"]}]);
  const DARSE=Object.freeze({lives:[5,3,3,2],time:[340,320,300,280],foe:[45,65,85,105],crane:[.8,1,1.15,1.3],range:80,respawn:true,upJump:true,pot:[3.6,3,2.6,2.2]});
  const PANIER=Object.freeze({lives:[5,3,3,2],time:[330,300,280,260],foe:[40,60,75,90],crane:[1,1,1,1],range:150,respawn:false,upJump:false,pot:[3.6,3,2.6,2.2]});

  class PlatGame extends Base{
    constructor(env,kind,levels,cfg){super(env,kind);this.levels=levels;this.cfg=cfg;this.lives=cfg.lives[this.d];this.limit=cfg.time[this.d];this.lv=0;this.got=0;this.stomps=0;
      this.deaths=0;this.bounces=0;this.splits=[];this.inv=0;this.jk=new Set();this.jumpPress=false;this.totalItems=levels.reduce((n,L)=>n+L.rows.join('').replace(/[^cs]/g,'').length,0);this.load(0);}
    load(i){const L=this.levels[i],g=pad(L.rows);this.cols=g[0].length;this.rows=g.length;this.items=[];this.foes=[];this.checks=[];this.drops=[];this.exit=null;
      this.tiles=g.map((line,r)=>[...line].map((ch,c)=>{const x=c*T,y=r*T;
        if(ch==='P'){this.home={x:x+8,y:y+T-PHYS.h};return '.';}
        if(ch==='c'||ch==='s'){this.items.push({x:x+T/2,y:y+T/2,got:false});return '.';}
        if(ch==='r'||ch==='t'){this.foes.push({x:x+5,y:y+T-30,w:30,h:30,dir:this.r()<.5?-1:1,x0:x+5,alive:true,stun:0});return '.';}
        if(ch==='k'){this.checks.push({x:x+T/2,y:y+T,on:false});return '.';}
        if(ch==='E'){this.exit={x,y,w:T,h:T};return '.';}
        if(ch==='F'){this.drops.push({x:x+T/2,y:y+T/2,row:r,col:c});return '.';}
        return ch;}));
      this.movers=(L.cranes||[]).map(([c,r,wd,a,b,sp])=>({x:a*T,y:r*T,w:wd*T,x0:a*T,x1:b*T,speed:sp*this.cfg.crane[this.d],dir:1,wait:.8,dx:0}));
      for(const d of this.drops){let r=d.row+1;while(r<this.rows&&!isSolid(this.at(d.col,r))&&!isTop(this,d.col,r))r++;d.land=r*T;d.period=this.cfg.pot[this.d];d.timer=d.period*(.4+.5*this.r());d.pots=[];}
      this.spawn={...this.home};this.lt=0;this.respawn();this.say(`${this.kind==='platform-darse'?'Niveau':'Section'} ${i+1} : ${L.name}`);}
    at(c,r){return c<0||c>=this.cols?'#':r<0||r>=this.rows?'.':this.tiles[r][c];}
    respawn(){this.p={x:this.spawn.x,y:this.spawn.y,vx:0,vy:0,ground:false,climb:false,coyote:0,buf:0,jumping:false,on:null};}
    key(code,down,ev){
      const jumpKey=code==='Space'||code==='KeyF'||code==='KeyK'||(this.cfg.upJump&&code==='ArrowUp');
      if(code==='ArrowUp')this.inp.up=!!down;else if(this.arrow(code,down))return true;
      if(jumpKey){if(down){if(!ev?.repeat&&!this.jk.size)this.jumpPress=true;this.jk.add(code);}else this.jk.delete(code);return true;}
      return code==='ArrowUp';}
    update(dt){
      if(this.finished)return;this.tick(dt);this.lt+=dt;
      if(this.time>=this.limit){this.end('Temps écoulé',false);return;}
      for(const m of this.movers){if(m.wait>0){m.wait-=dt;m.dx=0;continue;}let nx=m.x+m.dir*m.speed*dt;if(nx>=m.x1||nx<=m.x0){nx=clamp(nx,m.x0,m.x1);m.dir*=-1;m.wait=.9;}m.dx=nx-m.x;m.x=nx;}
      const p=this.p,prevFeet=p.y+PHYS.h;
      const ev=platStep(p,{...this.inp,jump:this.jk.size>0,jumpPress:this.jumpPress},dt,this);this.jumpPress=false;
      if(ev.includes('bounce')){this.bounces++;this.score+=10;}
      if(this.inv>0)this.inv-=dt;
      const pb={x:p.x,y:p.y,w:PHYS.w,h:PHYS.h},sp=this.cfg.foe[this.d];
      for(const f of this.foes){if(!f.alive)continue;patrol(f,sp,dt,this,this.cfg.range);
        if(f.stun<=0&&boxHit(pb,f)){if(p.vy>0&&prevFeet<=f.y+12){this.stomp(f);p.vy=-420;p.jumping=false;}else this.hurt(f.x+f.w/2<p.x+PHYS.w/2?1:-1);}}
      for(const d of this.drops){d.timer-=dt;if(d.timer<=0){d.timer+=d.period;d.pots.push({x:d.x,y:d.y,vy:0});}
        for(const q of d.pots){q.vy+=1300*dt;q.y+=q.vy*dt;if(q.y+12>=d.land)q.done=true;else if(boxHit(pb,{x:q.x-12,y:q.y-12,w:24,h:24})){q.done=true;this.hurt(0);}}
        d.pots=d.pots.filter(q=>!q.done);}
      if(this.finished)return;
      for(const it of this.items)if(!it.got&&Math.abs(it.x-(p.x+12))<26&&Math.abs(it.y-(p.y+18))<32){it.got=true;this.got++;this.score+=100;}
      for(const k of this.checks)if(!k.on&&p.x+12>=k.x&&Math.abs(p.y+PHYS.h-k.y)<8){k.on=true;this.spawn={x:k.x-12,y:k.y-PHYS.h};this.say('Point de passage',1.2);}
      if(this.exit&&boxHit(pb,this.exit)){this.levelDone();return;}
      if(p.y>this.rows*T+40)this.hurt(0,true);
    }
    stomp(f){if(this.cfg.respawn){f.alive=false;this.score+=200;}else{f.stun=3;this.score+=150;}this.stomps++;}
    hurt(dir,fall){if(this.finished||(!fall&&this.inv>0))return;this.lives--;this.deaths++;
      if(this.lives<=0){this.end(fall?'Tombé à l’eau':'Plus de vies',false);return;}
      this.inv=1.5;if(this.cfg.respawn||fall){this.respawn();this.say(fall?'Plouf ! Retour au point de passage':'Touché ! Retour au point de passage',1.4);}
      else{const p=this.p;p.climb=false;p.vy=-300;p.vx=(dir||1)*200;p.ground=false;this.say('Aïe !',1);}}
    levelDone(){const L=this.levels[this.lv];this.score+=500+Math.max(0,Math.round((L.par-this.lt)*10));this.splits.push(+this.lt.toFixed(1));this.lv++;
      if(this.lv>=this.levels.length){this.score+=this.lives*500;this.lv=this.levels.length-1;this.end(this.kind==='platform-darse'?'Fin du môle atteinte':'Clocher atteint',true);return;}
      this.load(this.lv);}
    result(){const score=Math.max(0,Math.round(this.score)),n=this.levels.length,done=this.splits.length;
      return {score,rank:rankOf(score,[[7500,'S'],[6000,'A'],[3500,'B'],[1,'C']]),completed:this.completed,
        detail:`${done}/${n} ${this.kind==='platform-darse'?'niveaux':'sections'} · ${this.got}/${this.totalItems} ${this.kind==='platform-darse'?'cristaux':'savonnettes'} · ${Math.max(0,this.lives)} vie(s)${done?` · chronos ${this.splits.join(' / ')} s`:''}`};}
    inspect(){const p=this.p;return {kind:this.kind,level:this.lv,levelName:this.levels[this.lv].name,lives:this.lives,score:Math.round(this.score),items:this.got,totalItems:this.totalItems,
      player:{x:Math.round(p.x),y:Math.round(p.y),ground:p.ground,climb:p.climb},foes:this.foes.filter(f=>f.alive).length,time:+this.time.toFixed(2),splits:this.splits.slice(),finished:this.finished};}
    draw(g,W,H){
      const env=this.env,hc=hcOf(env),darse=this.kind==='platform-darse',p=this.p;
      bg(g,W,H,env,darse?'#0a1622':'#1a1218');
      let ox,oy,vw,vh,camX=0,camY=0;
      if(darse){ox=0;oy=120;vw=W;vh=this.rows*T;camX=clamp(p.x-480,0,this.cols*T-vw);
        g.fillStyle=hc?'#000':'#0f2a3c';g.fillRect(0,oy+vh-80,W,H-oy-vh+50);
        if(!hc){g.fillStyle='#16263a';for(let i=0;i<9;i++){const x=((i*173-camX*.3)%1500+1500)%1500-100;g.fillRect(x,oy+60,40,vh-120);g.fillRect(x-30,oy+60,100,8);}}}
      else{ox=320;oy=56;vw=640;vh=H-oy-36;camY=clamp(p.y-vh/2,0,this.rows*T-vh);g.fillStyle=hc?'#000':'#2a1d22';g.fillRect(ox,oy,vw,vh);}
      g.save();g.beginPath();g.rect(ox,oy,vw,vh);g.clip();g.translate(ox-camX,oy-camY);
      const c0=Math.max(0,Math.floor(camX/T)),c1=Math.min(this.cols-1,Math.floor((camX+vw)/T)),r0=Math.max(0,Math.floor(camY/T)),r1=Math.min(this.rows-1,Math.floor((camY+vh)/T));
      for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const ch=this.tiles[r][c],x=c*T,y=r*T;
        if(ch==='#'){g.fillStyle=darse?(hc?'#2c3e4c':'#25343f'):(hc?'#6a5030':'#5a3f2c');g.fillRect(x,y,T,T);
          if(this.at(c,r-1)!=='#'){g.fillStyle=darse?C.amber:'#c79a62';g.fillRect(x,y,T,hc?6:4);}else if(!darse){g.strokeStyle='#3e2b20';g.lineWidth=1;g.strokeRect(x+1,y+1,T-2,T-2);}}
        else if(ch==='-'){g.fillStyle=darse?C.cyan:'#a0703f';g.fillRect(x,y,T,hc?8:6);g.fillStyle=darse?'#2a6f70':'#6e4a2a';g.fillRect(x+4,y+6,4,10);g.fillRect(x+T-8,y+6,4,10);}
        else if(ch==='H'){g.strokeStyle=C.paper;g.lineWidth=hc?4:3;g.beginPath();g.moveTo(x+8,y);g.lineTo(x+8,y+T);g.moveTo(x+T-8,y);g.lineTo(x+T-8,y+T);
          for(let k=6;k<T;k+=12){g.moveTo(x+8,y+k);g.lineTo(x+T-8,y+k);}g.stroke();}
        else if(ch==='L'){g.strokeStyle=C.paper;g.lineWidth=2;g.beginPath();g.moveTo(x,y+2);g.lineTo(x+T,y+2);g.stroke();
          g.fillStyle=C.magenta;g.fillRect(x+3,y+2,14,16);g.fillStyle=C.cyan;g.fillRect(x+21,y+2,15,12);text(g,'↑',x+T/2,y+32,{size:14,align:'center',color:C.amber,weight:700});}}
      for(const m of this.movers){g.strokeStyle=C.dim;g.lineWidth=2;g.beginPath();g.moveTo(m.x+m.w/2,0);g.lineTo(m.x+m.w/2,m.y);g.stroke();
        g.fillStyle=C.amber;g.fillRect(m.x,m.y,m.w,12);g.fillStyle=C.ink;for(let k=0;k<m.w;k+=20)g.fillRect(m.x+k,m.y,10,12);g.strokeStyle=C.paper;g.lineWidth=1;g.strokeRect(m.x,m.y,m.w,12);}
      for(const k of this.checks){g.strokeStyle=C.paper;g.lineWidth=3;g.beginPath();g.moveTo(k.x,k.y);g.lineTo(k.x,k.y-60);g.stroke();g.fillStyle=k.on?C.cyan:C.dim;
        g.beginPath();g.moveTo(k.x,k.y-60);g.lineTo(k.x+26,k.y-50);g.lineTo(k.x,k.y-40);g.fill();}
      if(this.exit){const e=this.exit,last=!darse&&this.lv===this.levels.length-1;g.strokeStyle=C.cyan;g.lineWidth=3;
        if(last){g.fillStyle=C.amber;g.beginPath();g.moveTo(e.x+6,e.y+T);g.quadraticCurveTo(e.x+T/2,e.y-30,e.x+T-6,e.y+T);g.fill();text(g,'CLOCHE',e.x+T/2,e.y-30,{size:12,align:'center',color:C.amber,weight:700});}
        else{g.strokeRect(e.x+2,e.y-40,T-4,T+40);text(g,'SORTIE',e.x+T/2,e.y-48,{size:12,align:'center',color:C.cyan,weight:700});}}
      for(const it of this.items){if(it.got)continue;if(darse){g.fillStyle=C.cyan;diamond(g,it.x,it.y,10);g.fill();g.strokeStyle=C.paper;g.lineWidth=1;g.stroke();}
        else{g.fillStyle=C.paper;g.fillRect(it.x-10,it.y-6,20,12);g.fillStyle=C.magenta;g.fillRect(it.x-4,it.y-2,8,4);}}
      for(const d of this.drops){g.fillStyle='#b5653a';g.fillRect(d.x-14,d.y-14,28,10);
        if(d.timer<.9&&!d.pots.length){g.fillStyle='#e7ba7488';g.beginPath();g.ellipse(d.x,d.land-3,18,5,0,0,7);g.fill();g.strokeStyle=C.amber;g.lineWidth=2;g.beginPath();g.ellipse(d.x,d.land-3,18,5,0,0,7);g.stroke();}
        for(const q of d.pots){g.fillStyle='#c0703f';g.beginPath();g.moveTo(q.x-12,q.y-10);g.lineTo(q.x+12,q.y-10);g.lineTo(q.x+8,q.y+12);g.lineTo(q.x-8,q.y+12);g.closePath();g.fill();
          g.fillStyle='#7bd88f';g.fillRect(q.x-8,q.y-16,16,6);}}
      for(const f of this.foes){if(!f.alive)continue;
        if(darse){g.fillStyle='#7d8a93';g.fillRect(f.x,f.y+4,f.w,f.h-4);g.fillStyle=C.red;g.fillRect(f.dir>0?f.x+f.w-12:f.x+4,f.y+10,8,6);g.fillStyle=C.ink;g.fillRect(f.x+4,f.y+f.h-6,f.w-8,6);}
        else{g.fillStyle=f.stun>0?C.dim:C.magenta;g.fillRect(f.x,f.y+10,f.w,f.h-10);g.beginPath();g.moveTo(f.x+2,f.y+10);g.lineTo(f.x+8,f.y);g.lineTo(f.x+14,f.y+10);g.moveTo(f.x+16,f.y+10);g.lineTo(f.x+22,f.y);g.lineTo(f.x+28,f.y+10);g.fill();
          g.fillStyle=C.cyan;g.fillRect(f.x+6,f.y+14,5,4);g.fillRect(f.x+19,f.y+14,5,4);if(f.stun>0)text(g,'zZ',f.x+f.w/2,f.y-4,{size:12,align:'center',color:C.paper});}}
      g.globalAlpha=this.inv>0?.5:1;g.fillStyle=C.cyan;g.fillRect(p.x,p.y+8,PHYS.w,PHYS.h-8);g.fillStyle=C.paper;g.fillRect(p.x+3,p.y,PHYS.w-6,12);
      g.fillStyle=C.magenta;g.fillRect(p.x+(p.vx<0?3:9),p.y+3,12,4);g.fillStyle=C.ink;g.fillRect(p.x+4,p.y+PHYS.h-6,6,6);g.fillRect(p.x+PHYS.w-10,p.y+PHYS.h-6,6,6);g.globalAlpha=1;
      g.restore();
      if(!darse){g.strokeStyle=C.cyan;g.lineWidth=hc?3:1;g.strokeRect(ox,oy,vw,vh);
        const prog=1-clamp((p.y)/(this.rows*T),0,1);g.fillStyle=C.dim;g.fillRect(ox+vw+30,oy,10,vh);g.fillStyle=C.amber;g.fillRect(ox+vw+30,oy+vh*(1-prog)-4,10,8);text(g,'Clocher',ox+vw+50,oy+14,{size:13});
        text(g,`Section ${this.lv+1}/3`,ox-30,oy+30,{size:15,align:'right',color:C.cyan});text(g,this.levels[this.lv].name,ox-30,oy+54,{size:13,align:'right'});
        text(g,'Linge ↑ : rebond',ox-30,oy+110,{size:13,align:'right',color:C.magenta});text(g,'Ombre ambre : pot',ox-30,oy+132,{size:13,align:'right',color:C.amber});text(g,'Chat : sauter dessus',ox-30,oy+154,{size:13,align:'right'});}
      const L=this.levels[this.lv];
      hudBar(g,W,env,`${darse?'PIXEL DARSE':'LE PANIER VERTICAL'} · ${darse?'Niveau':'Section'} ${this.lv+1}/3 · ${L.name}`,
        `Score ${Math.round(this.score)} · Vies ${Math.max(0,this.lives)} · ${darse?'Cristaux':'Savons'} ${this.got}/${this.totalItems} · Chrono ${this.lt.toFixed(1)} s · Reste ${Math.max(0,this.limit-this.time).toFixed(0)} s`);
      helpLine(g,W,H,env,darse?'← → courir · Espace / ↑ sauter (maintenir = plus haut) · sauter sur les robots · grues mobiles · atteindre la SORTIE':'← → marcher · ↑ ↓ échelles · Espace sauter · linge = rebond · éviter pots et chats · monter jusqu’au clocher');
      banner(g,W,H,env,this.msg);
    }
  }
  class DarseGame extends PlatGame{constructor(env){super(env,'platform-darse',DARSE_LEVELS,DARSE);}}
  class PanierGame extends PlatGame{constructor(env){super(env,'platform-panier',PANIER_SECTIONS,PANIER);}}

  function platJumpKeys(g,m,jump){const p=g.p;if(jump&&(p.ground||p.climb)){tap(g,'Space');m.jumping=true;}else{if(p.ground&&!jump)m.jumping=false;hold(g,'Space',m.jumping&&!p.ground&&p.vy<0);}}
  function darseBot(g){
    if(g.finished)return;const m=memo(g,()=>({jumping:false})),p=g.p,P=PHYS,feet=p.y+P.h,fr=Math.round(feet/T),front=p.x+P.w;
    const surf=c=>{for(let r=fr-2;r<=fr+3;r++)if((isSolid(g.at(c,r))||isTop(g,c,r))&&!isSolid(g.at(c,r-1)))return r;return null;};
    const onMover=x=>g.movers.some(q=>Math.abs(q.y-feet)<4&&x>=q.x&&x<=q.x+q.w);
    const nextGround=from=>{for(let k=from;k<=from+6;k++)if(surf(k)!=null)return k;return null;};
    let right=true,jump=false;
    if(p.ground){
      const onM=p.on!=null?g.movers[p.on]:null;
      if(onM){const edge=onM.x+onM.w;if(front+26>edge){const k=nextGround(Math.floor(edge/T)),gap=k==null?1e9:k*T-front;if(gap<=100)jump=true;else right=false;}}
      else{
        const ca=Math.floor((front+10)/T),s=surf(ca),cb=Math.floor((front+26)/T);
        if(surf(cb)==null&&!onMover(front+26)){let e=Math.floor(front/T);while(surf(e)!=null&&e<cb)e++;const k=nextGround(e),gap=k==null?1e9:k*T-front;
          if(gap>150){const q=g.movers.find(q=>Math.abs(q.y-feet)<4&&q.x<=e*T+6&&q.x+q.w>e*T+60);if(!q)right=false;}}
        if(right&&s==null&&!onMover(front+10)){const k=nextGround(ca),gap=k==null?1e9:k*T-front;if(gap<=150)jump=true;}
        else if(right&&s!=null&&s<fr)jump=true;
      }
      for(const f of g.foes)if(f.alive&&Math.abs(f.y+f.h-feet)<20&&f.x-front>-10&&f.x-front<110)jump=true;
    }
    arrows(g,false,right,false,false);platJumpKeys(g,m,jump);
  }
  const PANIER_ROUTES=Object.freeze([
    [['lad',12,24],['bounce',3],['lad',13,16],['bounce',2],['lad',11,8],['bounce',13],['go',8]],
    [['go',8],['lad',14,20],['bounce',2],['lad',12,12],['go',5],['hop',5,8],['lad',2,4],['go',12]],
    [['bounce',3],['lad',13,20],['bounce',2],['lad',12,12],['bounce',13],['lad',3,4],['go',12]]]);
  function panierBot(g){
    if(g.finished)return;const m=memo(g,()=>({lv:-1,i:0,air:false,jumping:false}));
    if(m.lv!==g.lv){m.lv=g.lv;m.i=0;m.air=false;}
    const p=g.p,P=PHYS,feet=p.y+P.h,cx=p.x+P.w/2,op=PANIER_ROUTES[g.lv][m.i]||['go',Math.floor((g.exit.x)/T)];
    const tx=op[1]*T+T/2,dx=tx-cx;let left=false,right=false,up=false,jump=false;
    if(op[0]==='bounce'&&!p.ground&&p.vy<-760)m.air=true;
    if(op[0]==='bounce'&&m.air){if(Math.abs(dx)>10){right=dx>0;left=dx<0;}if(p.ground){m.air=false;m.i++;}}
    else if(p.climb){up=true;}
    else if((op[0]==='lad'||op[0]==='hop')&&p.ground&&Math.abs(feet-op[2]*T)<2){m.i++;}
    else{
      const s=Math.sign(dx);let go=Math.abs(dx)>(op[0]==='go'?6:10);
      if(op[0]==='go'&&!go)m.i++;
      if(op[0]==='lad'&&!go&&Math.abs(p.vx)<60)up=true;
      if(op[0]==='hop'&&!go&&p.ground&&Math.abs(p.vx)<60)jump=true;
      if(go&&p.ground){
        const fx=s>0?p.x+P.w:p.x;
        if(isSolid(g.at(Math.floor((fx+s*8)/T),Math.floor((feet-1)/T))))jump=true;
        for(const d of g.drops){if(Math.abs(d.land-feet)>4)continue;const zl=d.x-16-P.w,zr=d.x+16;if(p.x>zl&&p.x<zr)continue;
          const toZone=s>0?zl-p.x:p.x-zr;if(toZone<0)continue;const beyond=s>0?tx-P.w/2>zl:tx-P.w/2<zr;if(!beyond)continue;
          const need=(toZone+(zr-zl)+8)/P.run+.25;if((d.pots.length||d.timer<need)&&toZone<44){go=false;jump=false;}}
      }
      if(p.ground)for(const f of g.foes)if(f.alive&&f.stun<=0&&Math.abs(f.y+f.h-feet)<8){
        const gap=f.x>p.x?f.x-(p.x+P.w):p.x-(f.x+f.w),toward=(f.x>p.x)===(go?s>0:f.dir<0);if(gap>-6&&gap<(go?70:50)&&toward)jump=true;}
      if(go){right=s>0;left=s<0;}
    }
    arrows(g,left,right,up,false);platJumpKeys(g,m,jump);
  }

  // =====================================================================
  // AR12 — Memory Maze : 4 labyrinthes, 3 effaceurs (traqueur, guetteur, rondier), pare-feu temporaires.
  const MAZES=Object.freeze([
    ['###################',
     '#........#........#',
     '#.##.###.#.###.##.#',
     '#.................#',
     '#.##.#.#####.#.##.#',
     '#....#...#...#....#',
     '#.##.###.#.###.##.#',
     '#.......EEE.......#',
     '#.##.#.#####.#.##.#',
     '#........#........#',
     '#.##.###.#.###.##.#',
     '#........P........#',
     '###################'],
    ['###################',
     '#........#........#',
     '#.####.#.#.#.####.#',
     '#......#...#......#',
     '###.##.##.##.##.###',
     '#.......EEE.......#',
     '#.###.#.....#.###.#',
     '#.....#######.....#',
     '###.#.........#.###',
     '#...#.###.###.#...#',
     '#.###...#P#...###.#',
     '#.................#',
     '###################'],
    ['###################',
     '#.................#',
     '#.##.#.#####.#.##.#',
     '#.#..#...#...#..#.#',
     '#.#.####.#.####.#.#',
     '#.......EEE.......#',
     '#.#.####.#.####.#.#',
     '#.#..#...#...#..#.#',
     '#.##.#.#####.#.##.#',
     '#.................#',
     '#.###.##...##.###.#',
     '#........P........#',
     '###################'],
    ['###################',
     '#....#.......#....#',
     '#.##.#.#####.#.##.#',
     '#.#.............#.#',
     '#.#.##.##.##.##.#.#',
     '#......#EEE#......#',
     '###.##.##.##.##.###',
     '#.................#',
     '#.##.#.#####.#.##.#',
     '#....#...P...#....#',
     '#.##.###.#.###.##.#',
     '#.................#',
     '###################']]);
  const MAZE=Object.freeze({cell:36,ox:298,oy:146,lives:[5,3,3,2],speed:[5.5,5.5,5.7,5.9],eraser:[3.3,3.85,4.3,4.7],err:[.3,.15,.08,.03],charges:[5,3,3,2],fw:4,maxFw:2,
    time:[350,345,335,320],release:[[3,7,11],[2,5,8],[1.5,4,6],[1,3,5]],names:['Traqueur','Guetteur','Rondier'],pace:[1,.92,.85],sense:[[5,7,8,9],[0,0,0,0],[3,4,5,6]]});
  const DIRS=Object.freeze({up:[0,-1],left:[-1,0],down:[0,1],right:[1,0]});
  const OPP=Object.freeze({left:'right',right:'left',up:'down',down:'up'});
  const DIR_ORDER=['up','left','down','right'];
  function mazeParse(rows){const out={w:rows[0].length,h:rows.length,wall:[],frag:[],start:null,homes:[]};
    rows.forEach((line,r)=>[...line].forEach((ch,c)=>{out.wall.push(ch==='#');out.frag.push(ch==='.');if(ch==='P')out.start=[c,r];if(ch==='E')out.homes.push([c,r]);}));return out;}
  function mazeOpen(m,c,r,blocked){return c>=0&&r>=0&&c<m.w&&r<m.h&&!m.wall[r*m.w+c]&&!(blocked&&blocked(r*m.w+c));}
  function mazeBfs(m,from,blocked){const d=new Int16Array(m.w*m.h).fill(-1),q=[];
    for(const [c,r] of from){const i=r*m.w+c;if(c>=0&&r>=0&&c<m.w&&r<m.h&&d[i]<0&&!m.wall[i]){d[i]=0;q.push(i);}}
    for(let k=0;k<q.length;k++){const i=q[k],c=i%m.w,r=(i/m.w)|0;for(const n of DIR_ORDER){const nc=c+DIRS[n][0],nr=r+DIRS[n][1];if(!mazeOpen(m,nc,nr,blocked))continue;const j=nr*m.w+nc;if(d[j]>=0)continue;d[j]=d[i]+1;q.push(j);}}
    return d;}
  function chooseDir(m,c,r,dir,target,blocked){const dd=mazeBfs(m,[target],blocked);let best=null,bd=1e9;
    for(const k of DIR_ORDER){if(dir&&k===OPP[dir])continue;const nc=c+DIRS[k][0],nr=r+DIRS[k][1];if(!mazeOpen(m,nc,nr,blocked))continue;const v=dd[nr*m.w+nc]<0?500:dd[nr*m.w+nc];if(v<bd){bd=v;best=k;}}
    if(!best&&dir&&mazeOpen(m,c+DIRS[OPP[dir]][0],r+DIRS[OPP[dir]][1],blocked))best=OPP[dir];return best;}
  function ambushTarget(m,cell,dir,steps=4){let [c,r]=cell;if(!dir)return [c,r];for(let i=0;i<steps;i++){const nc=c+DIRS[dir][0],nr=r+DIRS[dir][1];if(!mazeOpen(m,nc,nr))break;c=nc;r=nr;}return [c,r];}

  class MazeGame extends Base{
    constructor(env){super(env,'maze');const d=this.d;this.lives=MAZE.lives[d];this.limit=MAZE.time[d];this.idx=0;this.caught=0;this.fwUsed=0;this.eaten=0;this.load(0);}
    load(i){this.m=mazeParse(MAZES[i]);this.left=this.m.frag.filter(Boolean).length;this.total=this.left;this.charges=MAZE.charges[this.d];this.fws=[];this.mt=0;this.reset();this.say(`Labyrinthe ${i+1}/4`,1.5);}
    reset(){const [c,r]=this.m.start;this.pl={c,r,tc:c,tr:r,t:0,dir:null};this.fws=[];
      this.er=this.m.homes.slice(0,3).map(([c,r],i)=>({c,r,tc:c,tr:r,t:0,dir:null,kind:i,wait:MAZE.release[this.d][i],wp:0,seen:null}));}
    key(code,down,ev){if(this.arrow(code,down))return true;if(code==='Space'||code==='KeyF'||code==='KeyD'||code==='KeyK'){if(down&&!ev?.repeat)this.firewall();return true;}return false;}
    want(){if(this.last&&this.inp[this.last])return this.last;return DIR_ORDER.find(k=>this.inp[k])||null;}
    fwAt(j){return this.fws.some(f=>f.r*this.m.w+f.c===j);}
    firewall(){const pl=this.pl;if(this.finished||this.charges<=0||this.fws.length>=MAZE.maxFw)return false;const {c,r}=pl;
      if(this.er.some(e=>(e.c===c&&e.r===r)||(e.tc===c&&e.tr===r))||this.fwAt(r*this.m.w+c))return false;
      this.fws.push({c,r,t:MAZE.fw});this.charges--;this.fwUsed++;this.say('Pare-feu posé',.8);return true;}
    playerCell(){const p=this.pl;return p.t>.5?[p.tc,p.tr]:[p.c,p.r];}
    sees(e,pc,blk){const m=this.m;if(e.kind===1){if(e.c!==pc[0]&&e.r!==pc[1])return false;const dc=Math.sign(pc[0]-e.c),dr=Math.sign(pc[1]-e.r);let c=e.c,r=e.r;
        while(c!==pc[0]||r!==pc[1]){c+=dc;r+=dr;if(!mazeOpen(m,c,r))return false;}return true;}
      const dd=mazeBfs(m,[pc],blk)[e.r*m.w+e.c];return dd>=0&&dd<=MAZE.sense[e.kind][this.d];}
    eraserDir(e){const m=this.m,pc=this.playerCell(),blk=j=>this.fwAt(j);
      const wander=()=>{const opts=DIR_ORDER.filter(k=>k!==OPP[e.dir]&&mazeOpen(m,e.c+DIRS[k][0],e.r+DIRS[k][1],blk));return opts.length?opts[Math.floor(this.r()*opts.length)]:chooseDir(m,e.c,e.r,e.dir,[e.c,e.r],blk);};
      if(this.r()<MAZE.err[this.d])return wander();
      if(this.sees(e,pc,blk))e.seen=e.kind===1?ambushTarget(m,pc,this.pl.dir):pc.slice();
      if(e.seen&&e.c===e.seen[0]&&e.r===e.seen[1])e.seen=null;
      if(e.seen)return chooseDir(m,e.c,e.r,e.dir,e.seen,blk);
      if(e.kind===2){const corners=[[1,1],[m.w-2,1],[m.w-2,m.h-2],[1,m.h-2]];let w=corners[e.wp];if(e.c===w[0]&&e.r===w[1]){e.wp=(e.wp+1)%4;w=corners[e.wp];}return chooseDir(m,e.c,e.r,e.dir,w,blk);}
      return wander();}
    moveEnt(e,sp,dt,isP){
      const m=this.m,blk=isP?null:(j=>this.fwAt(j));let rem=sp*dt,guard=0;
      if(isP){const w=this.want();if(w&&e.t>0&&e.dir&&w===OPP[e.dir]){[e.c,e.tc]=[e.tc,e.c];[e.r,e.tr]=[e.tr,e.r];e.t=1-e.t;e.dir=w;}}
      else if(e.t>0&&this.fwAt(e.tr*m.w+e.tc)){[e.c,e.tc]=[e.tc,e.c];[e.r,e.tr]=[e.tr,e.r];e.t=1-e.t;e.dir=OPP[e.dir];}
      while(rem>1e-9&&guard++<4){
        if(e.t===0){if(isP){this.eat(e.c,e.r);if(e!==this.pl||this.finished)return;}
          let nd;if(isP){const w=this.want();nd=w&&mazeOpen(m,e.c+DIRS[w][0],e.r+DIRS[w][1])?w:(w&&e.dir&&mazeOpen(m,e.c+DIRS[e.dir][0],e.r+DIRS[e.dir][1])?e.dir:null);}
          else nd=this.eraserDir(e);
          if(!nd)break;e.dir=nd;e.tc=e.c+DIRS[nd][0];e.tr=e.r+DIRS[nd][1];if(!isP&&!mazeOpen(m,e.tc,e.tr,blk)){e.tc=e.c;e.tr=e.r;break;}}
        const step=Math.min(rem,1-e.t);e.t+=step;rem-=step;if(e.t>=1-1e-9){e.c=e.tc;e.r=e.tr;e.t=0;}}
      if(isP&&e.t===0)this.eat(e.c,e.r);}
    eat(c,r){const i=r*this.m.w+c;if(!this.m.frag[i])return;this.m.frag[i]=false;this.left--;this.eaten++;this.score+=10;if(this.left<=0)this.mazeDone();}
    mazeDone(){this.score+=1000+Math.max(0,Math.round((110-this.mt)*6));this.idx++;
      if(this.idx>=MAZES.length){this.idx=MAZES.length-1;this.score+=this.lives*500;this.end('4 labyrinthes vidés',true);return;}this.load(this.idx);}
    pos(e){return [e.c+(e.tc-e.c)*e.t,e.r+(e.tr-e.r)*e.t];}
    update(dt){
      if(this.finished)return;this.tick(dt);this.mt+=dt;if(this.time>=this.limit){this.end('Temps écoulé',false);return;}
      for(const f of this.fws)f.t-=dt;this.fws=this.fws.filter(f=>f.t>0);
      this.moveEnt(this.pl,MAZE.speed[this.d],dt,true);if(this.finished)return;
      for(const e of this.er){if(e.wait>0){e.wait-=dt;continue;}this.moveEnt(e,MAZE.eraser[this.d]*MAZE.pace[e.kind],dt,false);}
      const [px,py]=this.pos(this.pl);
      for(const e of this.er){const [ex,ey]=this.pos(e);if(Math.hypot(ex-px,ey-py)<.65){this.caughtBy(e);break;}}}
    caughtBy(e){this.lives--;this.caught++;if(this.lives<=0){this.end(`Effacé par le ${MAZE.names[e.kind]}`,false);return;}this.reset();for(const x of this.er)x.wait+=1;this.say(`Effacé par le ${MAZE.names[e.kind]} !`,1.5);}
    result(){const score=Math.max(0,Math.round(this.score)),done=this.completed?4:this.idx;
      return {score,rank:rankOf(score,[[11500,'S'],[9000,'A'],[5000,'B'],[1,'C']]),completed:this.completed,
        detail:`${done}/4 labyrinthes · ${this.eaten} fragments · ${this.caught} effacement(s) · ${this.fwUsed} pare-feu`};}
    inspect(){return {kind:'maze',maze:this.idx,left:this.left,total:this.total,lives:this.lives,charges:this.charges,firewalls:this.fws.map(f=>({c:f.c,r:f.r,t:+f.t.toFixed(2)})),
      player:{c:this.pl.c,r:this.pl.r,dir:this.pl.dir},erasers:this.er.map(e=>({name:MAZE.names[e.kind],c:e.c,r:e.r,wait:+Math.max(0,e.wait).toFixed(2)})),score:Math.round(this.score),finished:this.finished};}
    draw(g,W,H){
      const env=this.env,hc=hcOf(env),m=this.m,S=MAZE.cell,ox=MAZE.ox,oy=MAZE.oy;bg(g,W,H,env,'#0a0d1a');
      for(let r=0;r<m.h;r++)for(let c=0;c<m.w;c++){const i=r*m.w+c,x=ox+c*S,y=oy+r*S;
        if(m.wall[i]){g.fillStyle=hc?'#000':'#121a2e';g.fillRect(x,y,S,S);g.strokeStyle=C.cyan;g.lineWidth=hc?3:1.5;
          if(!m.wall[i-m.w]&&r>0){g.beginPath();g.moveTo(x,y+1);g.lineTo(x+S,y+1);g.stroke();}if(r<m.h-1&&!m.wall[i+m.w]){g.beginPath();g.moveTo(x,y+S-1);g.lineTo(x+S,y+S-1);g.stroke();}
          if(c>0&&!m.wall[i-1]){g.beginPath();g.moveTo(x+1,y);g.lineTo(x+1,y+S);g.stroke();}if(c<m.w-1&&!m.wall[i+1]){g.beginPath();g.moveTo(x+S-1,y);g.lineTo(x+S-1,y+S);g.stroke();}}
        else if(m.frag[i]){g.fillStyle=C.magenta;g.fillRect(x+S/2-4,y+S/2-4,8,8);g.fillStyle=C.paper;g.fillRect(x+S/2-1,y+S/2-1,2,2);}}
      for(const f of this.fws){const x=ox+f.c*S,y=oy+f.r*S;g.strokeStyle=C.amber;g.lineWidth=2;for(let k=4;k<S;k+=8){g.beginPath();g.moveTo(x+k,y+2);g.lineTo(x+k,y+S-2);g.stroke();}
        g.fillStyle=C.amber;g.fillRect(x,y+S-4,S*f.t/MAZE.fw,4);}
      const cols=[C.red,C.magenta,C.amber];
      this.er.forEach(e=>{const [ex,ey]=this.pos(e),x=ox+ex*S+S/2,y=oy+ey*S+S/2;g.globalAlpha=e.wait>0?.5:1;g.fillStyle=cols[e.kind];g.fillRect(x-14,y-14,28,28);
        g.fillStyle=C.ink;for(let k=-10;k<12;k+=7)g.fillRect(x-14,y+k,28,2);text(g,MAZE.names[e.kind][0],x,y+6,{size:16,align:'center',color:C.paper,weight:700});g.globalAlpha=1;});
      const [px,py]=this.pos(this.pl),x=ox+px*S+S/2,y=oy+py*S+S/2,a={right:0,down:Math.PI/2,left:Math.PI,up:-Math.PI/2}[this.pl.dir||'up'];
      g.fillStyle=C.cyan;g.beginPath();g.moveTo(x+Math.cos(a)*15,y+Math.sin(a)*15);g.lineTo(x+Math.cos(a+2.4)*13,y+Math.sin(a+2.4)*13);g.lineTo(x+Math.cos(a-2.4)*13,y+Math.sin(a-2.4)*13);g.closePath();g.fill();
      g.strokeStyle=C.paper;g.lineWidth=2;g.stroke();
      hudBar(g,W,env,`MEMORY MAZE · Labyrinthe ${this.idx+1}/4`,`Score ${Math.round(this.score)} · Fragments ${this.total-this.left}/${this.total} · Vies ${Math.max(0,this.lives)} · Pare-feu ${this.charges} · Reste ${Math.max(0,this.limit-this.time).toFixed(0)} s`);
      text(g,'Effaceurs :',40,180,{size:14,color:C.dim});MAZE.names.forEach((n,i)=>{g.fillStyle=cols[i];g.fillRect(40,198+i*30,18,18);text(g,`${n}`,66,212+i*30,{size:14});});
      text(g,'T flaire à courte portée',40,300,{size:12,color:C.dim});text(g,'G voit dans les couloirs',40,318,{size:12,color:C.dim});text(g,'et vous devance',40,336,{size:12,color:C.dim});text(g,'R fait sa ronde',40,354,{size:12,color:C.dim});
      helpLine(g,W,H,env,'← ↑ → ↓ se déplacer (relâcher = s’arrêter) · Espace : pare-feu 4 s (bloque les effaceurs) · collecter tous les fragments de mémoire');
      banner(g,W,H,env,this.msg);
    }
  }
  function mazeBot(g,dt=1/30){
    if(g.finished)return;const m=g.m,pl=g.pl,W=m.w,N=W*m.h,cells=[],ratio=MAZE.eraser[g.d]/MAZE.speed[g.d],mem=memo(g,()=>({cool:0}));mem.cool-=dt;
    for(const e of g.er){if(e.wait>1)continue;cells.push([e.c,e.r]);if(e.t>0)cells.push([e.tc,e.tr]);}
    const de=cells.length?mazeBfs(m,cells,j=>g.fwAt(j)):null,D=j=>!de||de[j]<0?99:de[j];
    const moving=pl.t>0,here=moving?pl.tr*W+pl.tc:pl.r*W+pl.c,back=pl.r*W+pl.c,dist=new Int16Array(N).fill(-1),par=new Int32Array(N).fill(-1),q=[];
    const hereOk=D(here)>ratio*(moving?1-pl.t:0)+.6;
    if(hereOk){dist[here]=0;par[here]=here;q.push(here);}
    for(let k=0;k<q.length;k++){const i=q[k],c=i%W,r=(i/W)|0;for(const n of DIR_ORDER){const nc=c+DIRS[n][0],nr=r+DIRS[n][1];if(!mazeOpen(m,nc,nr))continue;const j=nr*W+nc;
      if(dist[j]>=0||(dist[i]+1)*ratio+1>=D(j))continue;dist[j]=dist[i]+1;par[j]=i;q.push(j);}}
    const val=i=>dist[i]-Math.min(D(i),12)*.35;let goal=-1;for(const i of q)if(m.frag[i]&&dist[i]>0&&(goal<0||val(i)<val(goal)))goal=i;
    const safePath=goal>=0;
    if(goal<0)for(const i of q)if(dist[i]>0&&(goal<0||D(i)-dist[i]*ratio>D(goal)-dist[goal]*ratio))goal=i;
    let want=null;const hc=here%W,hr=(here/W)|0;
    if(!hereOk&&moving&&D(back)>D(here))want=OPP[pl.dir];
    else if(goal>=0){let j=goal;while(par[j]!==here)j=par[j];want=DIR_ORDER.find(k=>hc+DIRS[k][0]===j%W&&hr+DIRS[k][1]===((j/W)|0));}
    else if(!(g.fwAt(here)&&!moving)){let bv=-1;for(const k of DIR_ORDER){const nc=hc+DIRS[k][0],nr=hr+DIRS[k][1];if(!mazeOpen(m,nc,nr))continue;const v=D(nr*W+nc);if(v>bv){bv=v;want=k;}}}
    if(moving&&want===OPP[pl.dir]){if(mem.cool>0&&hereOk)want=pl.dir;else mem.cool=.5;}
    arrows(g,want==='left',want==='right',want==='up',want==='down');
    const near=Math.min(D(back),D(here));
    if(!safePath&&near<=1&&g.charges>0&&g.fws.length<MAZE.maxFw&&!g.fwAt(back))tap(g,'Space');else hold(g,'Space',false);
  }

  // =====================================================================
  // A08 — Calanque Dive : plongée en vue de côté, oxygène, lampe, courants, méduses, 8 artefacts.
  const DIVE_MAP=Object.freeze(["________________________________________________",
    "________________________________________________",
    "#.P.....................................########",
    "#.......................................########",
    "#.......................................########",
    "#...............................J.......########",
    "#.............................................##",
    "#.................J.........................A.##",
    "#.............................................##",
    "#...........A.................................##",
    "#......................................#########",
    "#.......................A.............##########",
    "#....................................###########",
    "#.........###.........###..........#############",
    "#.##....#######....########.....################",
    "######..######################..################",
    "######..######################..################",
    "#...........##............##...........#########",
    "#...........##............##.A.........#########",
    "#...........##..A.........##...........#########",
    "#...........##............##.....J.....#########",
    "#.........J.##.........................#########",
    "#.................................##...#########",
    "#...................##............##...#########",
    "#.......##..........##...J........##...#########",
    "#..A....##..........##............##.A.#########",
    "#.......##V.........##.A.......V..##...#########",
    "#.......##..........##............##...#########",
    "################################################",
    "################################################"]);
  const DIVE=Object.freeze({accel:620,drag:2.4,max:230,surface:80,dark:600,lampR:170,hw:13,hh:9,o2:[70,45,38,32],time:[300,240,200,170],lives:[4,3,3,2],
    jelly:[.7,1,1.2,1.4],current:[.6,1,1.15,1.3],battery:100,breath:30,vent:22,sting:10,
    currents:[[20,3,9,6,110,0],[14,17,7,5,-90,0],[30,10,2,7,0,-70],[33,21,5,6,0,80]],
    names:['Amphore du Lacydon','Capteur de houle','Ancre de tartane','Balise Frioul-7','Hélice de pointu','Coffre de sonar','Statuette votive','Boîte noire de drone']});
  function oxygenStep(o2,dt,{surface,vent,max}){return clamp(o2+(surface?DIVE.breath:vent?DIVE.vent-1:-1)*dt,0,max);}
  class DiveGame extends Base{
    constructor(env){super(env,'dive');const d=this.d;this.lives=DIVE.lives[d];this.limit=DIVE.time[d];this.o2max=DIVE.o2[d];this.o2=this.o2max;this.battery=DIVE.battery;this.lamp=false;
      this.arts=[];this.vents=[];this.jellies=[];this.inv=0;this.got=0;this.stings=0;this.drowned=0;
      this.tiles=DIVE_MAP.map((line,r)=>[...line].map((ch,c)=>{const x=c*T+T/2,y=r*T+T/2;
        if(ch==='P'){this.home={x,y:DIVE.surface+DIVE.hh+2};return '.';}
        if(ch==='A'){this.arts.push({x,y,name:DIVE.names[this.arts.length],got:false,seen:y<DIVE.dark});return '.';}
        if(ch==='V'){this.vents.push({x,y});return '.';}
        if(ch==='J'){this.jellies.push({ax:x,ay:y,amp:40+this.r()*40,w:(.8+this.r()*.6)*DIVE.jelly[d],ph:this.r()*6.28,x,y});return '.';}
        return ch;}));
      this.cols=this.tiles[0].length;this.rows=this.tiles.length;this.p={x:this.home.x,y:this.home.y,vx:0,vy:0};this.say('Trouvez 8 artefacts puis remontez',2.2);}
    at(c,r){return c<0||c>=this.cols||r<0||r>=this.rows?'#':this.tiles[r][c];}
    key(code,down,ev){if(this.arrow(code,down))return true;if(code==='KeyD'||code==='KeyF'||code==='KeyL'){if(down&&!ev?.repeat)this.toggleLamp();return true;}return code==='Space';}
    toggleLamp(){if(this.finished)return;if(!this.lamp&&this.battery<=0){this.say('Batterie vide',1);return;}this.lamp=!this.lamp;}
    atSurface(){return this.p.y-DIVE.hh<=DIVE.surface+6;}
    update(dt){
      if(this.finished)return;this.tick(dt);if(this.time>=this.limit){this.end('Temps écoulé',false);return;}
      const p=this.p,d=this.d;let ax=(this.inp.right?1:0)-(this.inp.left?1:0),ay=(this.inp.down?1:0)-(this.inp.up?1:0);if(ax&&ay){ax*=Math.SQRT1_2;ay*=Math.SQRT1_2;}
      let fx=0,fy=0;for(const [c,r,w,h,cx,cy] of DIVE.currents)if(p.x>=c*T&&p.x<(c+w)*T&&p.y>=r*T&&p.y<(r+h)*T){fx+=cx*DIVE.current[d];fy+=cy*DIVE.current[d];}
      p.vx+=(ax*DIVE.accel+fx)*dt;p.vy+=(ay*DIVE.accel+fy-15)*dt;const k=Math.exp(-DIVE.drag*dt);p.vx*=k;p.vy*=k;
      const sp=Math.hypot(p.vx,p.vy);if(sp>DIVE.max){p.vx*=DIVE.max/sp;p.vy*=DIVE.max/sp;}
      this.moveAxis(p.vx*dt,0);this.moveAxis(0,p.vy*dt);
      if(p.y-DIVE.hh<DIVE.surface){p.y=DIVE.surface+DIVE.hh;if(p.vy<0)p.vy=0;}
      if(this.inv>0)this.inv-=dt;
      const surf=this.atSurface(),vent=this.vents.some(v=>Math.hypot(v.x-p.x,v.y-p.y)<55);
      this.o2=oxygenStep(this.o2,dt,{surface:surf,vent,max:this.o2max});
      if(surf)this.battery=Math.min(DIVE.battery,this.battery+15*dt);
      if(this.lamp){this.battery-=dt;if(this.battery<=0){this.battery=0;this.lamp=false;}}
      for(const j of this.jellies){j.y=j.ay+Math.sin(this.time*j.w+j.ph)*j.amp;j.x=j.ax+Math.sin(this.time*j.w*.5+j.ph)*16;
        if(this.inv<=0&&Math.hypot(j.x-p.x,j.y-p.y)<30){this.inv=1.5;this.stings++;this.o2=Math.max(0,this.o2-DIVE.sting);const a=Math.atan2(p.y-j.y,p.x-j.x);p.vx=Math.cos(a)*260;p.vy=Math.sin(a)*260;this.say('Piqûre de méduse : −10 s d’O₂',1.2);}}
      for(const a of this.arts){if(a.got)continue;const dd=Math.hypot(a.x-p.x,a.y-p.y);if(!a.seen&&this.lamp&&dd<DIVE.lampR)a.seen=true;
        if(a.seen&&dd<34){a.got=true;this.got++;this.score+=500;this.say(`${a.name} (${this.got}/8)`,1.5);}}
      if(this.o2<=0){this.lives--;this.drowned++;if(this.lives<=0){this.end('Plus d’oxygène',false);return;}p.x=this.home.x;p.y=this.home.y;p.vx=p.vy=0;this.o2=this.o2max;this.inv=2;this.say('Remonté d’urgence !',1.5);}
      if(this.got>=this.arts.length&&surf){this.score+=2000+Math.round((this.limit-this.time)*10)+this.lives*300;this.end('Artefacts remontés',true);}
    }
    moveAxis(dx,dy){const p=this.p,hw=DIVE.hw,hh=DIVE.hh;p.x+=dx;p.y+=dy;
      const c0=Math.floor((p.x-hw)/T),c1=Math.floor((p.x+hw-.01)/T),r0=Math.floor((p.y-hh)/T),r1=Math.floor((p.y+hh-.01)/T);
      for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){if(this.at(c,r)!=='#')continue;
        if(dx>0){p.x=c*T-hw;p.vx=0;}else if(dx<0){p.x=(c+1)*T+hw;p.vx=0;}else if(dy>0){p.y=r*T-hh;p.vy=0;}else if(dy<0){p.y=(r+1)*T+hh;p.vy=0;}return;}}
    result(){const score=Math.max(0,Math.round(this.score));
      return {score,rank:rankOf(score,[[9500,'S'],[8000,'A'],[5000,'B'],[1,'C']]),completed:this.completed,
        detail:`${this.got}/8 artefacts · ${this.stings} piqûre(s) · ${this.drowned} remontée(s) d’urgence · ${this.time.toFixed(0)} s`};}
    inspect(){const p=this.p;return {kind:'dive',x:Math.round(p.x),y:Math.round(p.y),o2:+this.o2.toFixed(1),o2max:this.o2max,battery:+this.battery.toFixed(1),lamp:this.lamp,lives:this.lives,
      artifacts:this.arts.map(a=>({name:a.name,got:a.got,seen:a.seen})),got:this.got,score:Math.round(this.score),time:+this.time.toFixed(2),finished:this.finished};}
    draw(g,W,H){
      const env=this.env,hc=hcOf(env),rm=rmOf(env),p=this.p,top=46,vh=H-top-30,camX=clamp(p.x-W/2,0,this.cols*T-W),camY=clamp(p.y-vh/2,0,this.rows*T-vh);
      bg(g,W,H,env,'#02131c');g.save();g.beginPath();g.rect(0,top,W,vh);g.clip();g.translate(-camX,top-camY);
      g.fillStyle=hc?'#000':'#7fb2c8';g.fillRect(0,0,this.cols*T,DIVE.surface);
      for(let b=0;b<6;b++){g.fillStyle=hc?'#000':['#0e4a63','#0c3f56','#0a3449','#08293b','#061f2e','#041622'][b];g.fillRect(0,DIVE.surface+b*200,this.cols*T,200);}
      g.strokeStyle=C.paper;g.lineWidth=2;g.beginPath();g.moveTo(0,DIVE.surface);g.lineTo(this.cols*T,DIVE.surface);g.stroke();
      const c0=Math.floor(camX/T),c1=Math.ceil((camX+W)/T),r0=Math.floor(camY/T),r1=Math.ceil((camY+vh)/T);
      for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){if(this.at(c,r)!=='#'||r<2)continue;g.fillStyle=hc?'#3a3a3a':'#5c5248';g.fillRect(c*T,r*T,T,T);
        if(this.at(c,r-1)!=='#'){g.fillStyle=hc?C.paper:'#8a7c66';g.fillRect(c*T,r*T,T,4);}}
      g.strokeStyle='#59d9d244';g.lineWidth=2;for(const [c,r,w,h,cx,cy] of DIVE.currents){const ph=rm?0:(this.time*40)%T;
        for(let y=r*T+20;y<(r+h)*T;y+=T)for(let x=c*T+20;x<(c+w)*T;x+=T){const ox=cx?Math.sign(cx)*ph/3:0,oy=cy?Math.sign(cy)*ph/3:0;g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+Math.sign(cx)*12,y+oy+Math.sign(cy)*12);g.stroke();}}
      for(const v of this.vents){g.fillStyle='#3a3a3a';g.fillRect(v.x-14,v.y+8,28,12);g.strokeStyle=C.paper;g.lineWidth=1.5;
        for(let i=0;i<4;i++){const yy=v.y-((rm?i*30:(this.time*50+i*30)%120));g.beginPath();g.arc(v.x+(i%2?6:-6),yy,4+i%2*2,0,7);g.stroke();}}
      for(const a of this.arts){if(a.got||!a.seen)continue;g.fillStyle=C.amber;g.beginPath();g.moveTo(a.x-8,a.y+12);g.lineTo(a.x-12,a.y-4);g.lineTo(a.x,a.y-14);g.lineTo(a.x+12,a.y-4);g.lineTo(a.x+8,a.y+12);g.closePath();g.fill();
        g.strokeStyle=C.paper;g.lineWidth=2;g.stroke();}
      for(const j of this.jellies){g.fillStyle=C.magenta;g.beginPath();g.arc(j.x,j.y,16,Math.PI,0);g.closePath();g.fill();g.strokeStyle=C.magenta;g.lineWidth=2;
        for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(j.x+i*6,j.y);g.lineTo(j.x+i*6+(rm?0:Math.sin(this.time*3+i)*3),j.y+20);g.stroke();}}
      // obscurité de la grotte (trou pour la lampe)
      g.save();g.beginPath();g.rect(0,DIVE.dark,this.cols*T,this.rows*T-DIVE.dark);g.clip();g.fillStyle=hc?'#000000f0':'#000000e8';g.beginPath();g.rect(0,DIVE.dark,this.cols*T,this.rows*T-DIVE.dark);
      if(this.lamp){g.moveTo(p.x+DIVE.lampR,p.y);g.arc(p.x,p.y,DIVE.lampR,0,Math.PI*2,true);}else{g.moveTo(p.x+40,p.y);g.arc(p.x,p.y,40,0,Math.PI*2,true);}
      g.fill('evenodd');g.restore();
      if(this.lamp&&p.y>DIVE.dark-DIVE.lampR){g.strokeStyle='#e7ba7466';g.lineWidth=2;g.beginPath();g.arc(p.x,p.y,DIVE.lampR,0,7);g.stroke();}
      g.globalAlpha=this.inv>0?.5:1;g.fillStyle=C.cyan;g.beginPath();g.ellipse(p.x,p.y,DIVE.hw,DIVE.hh,0,0,7);g.fill();g.fillStyle=C.paper;g.beginPath();g.arc(p.x+(this.last==='left'?-8:8),p.y-2,5,0,7);g.fill();
      g.fillStyle=C.amber;g.fillRect(p.x-(this.last==='left'?-10:22),p.y-4,10,8);g.globalAlpha=1;
      g.restore();
      const o=this.o2/this.o2max;g.fillStyle='#000';g.fillRect(20,64,24,240);g.fillStyle=o<.3?C.red:C.cyan;g.fillRect(20,64+240*(1-o),24,240*o);g.strokeStyle=C.paper;g.lineWidth=2;g.strokeRect(20,64,24,240);
      text(g,'O₂',32,322,{size:14,align:'center',weight:700});g.fillStyle='#000';g.fillRect(54,64,14,240);g.fillStyle=C.amber;g.fillRect(54,64+240*(1-this.battery/DIVE.battery),14,240*this.battery/DIVE.battery);
      text(g,'Lampe',62,340,{size:12,align:'center',color:this.lamp?C.amber:C.dim});
      hudBar(g,W,env,`CALANQUE DIVE · Artefacts ${this.got}/8${this.got>=8?' · REMONTEZ !':''}`,`Score ${Math.round(this.score)} · O₂ ${this.o2.toFixed(0)} s · Vies ${Math.max(0,this.lives)} · Lampe ${this.lamp?'ON':'off'} · Reste ${Math.max(0,this.limit-this.time).toFixed(0)} s`);
      helpLine(g,W,H,env,'← ↑ → ↓ nager · D lampe (révèle les objets dans le noir) · bulles et surface = oxygène · éviter les méduses');
      banner(g,W,H,env,this.msg);
    }
  }
  function diveBot(g){
    if(g.finished)return;const p=g.p,M=memo(g,()=>({air:null,refill:false})),W=g.cols,Hh=g.rows,N=W*Hh;
    const pass=i=>{const c=i%W,r=(i/W)|0;return r>=2&&g.at(c,r)!=='#';};
    const bfs=(src,blocked)=>{const d=new Int16Array(N).fill(-1),q=[];for(const i of src)if(pass(i)&&d[i]<0){d[i]=0;q.push(i);}
      for(let k=0;k<q.length;k++){const i=q[k],c=i%W;for(const j of [i-W,i+W,c>0?i-1:-1,c<W-1?i+1:-1]){if(j<0||j>=N||d[j]>=0||!pass(j)||(blocked&&blocked(j)))continue;d[j]=d[i]+1;q.push(j);}}return d;};
    const cell=(x,y)=>Math.floor(y/T)*W+Math.floor(x/T);
    const surfCells=[];for(let c=0;c<W;c++)if(pass(2*W+c))surfCells.push(2*W+c);
    if(!M.air)M.air=bfs([...surfCells,...g.vents.map(v=>cell(v.x,v.y))]);
    const danger=new Set();for(const j of g.jellies){for(let y=j.ay-j.amp-30;y<=j.ay+j.amp+30;y+=T/2)for(const x of [j.ax-30,j.ax,j.ax+30])danger.add(cell(x,y));}
    const pc=cell(p.x,p.y);let dP=bfs([pc],i=>danger.has(i)&&i!==pc);
    const left=g.arts.filter(a=>!a.got);let target=null,tpt=null;
    const pick=list=>{let best=null,bd=1e9;for(const [i,pt] of list){const v=dP[i]<0?1e6:dP[i];if(v<bd){bd=v;best=[i,pt];}}return best;};
    if(left.length){[target,tpt]=pick(left.map(a=>[cell(a.x,a.y),[a.x,a.y]]));}
    else [target,tpt]=pick(surfCells.map(i=>[i,[(i%W)*T+T/2,DIVE.surface]]));
    const tt=.3,need=((dP[target]<0?40:dP[target])+(M.air[target]<0?20:M.air[target]))*tt+7;
    if(M.refill){if(g.o2>=g.o2max*.95)M.refill=false;}else if(left.length&&(g.o2<need||g.o2<(M.air[pc]<0?10:M.air[pc])*tt+6))M.refill=true;
    if(M.refill){[target,tpt]=pick([...surfCells.map(i=>[i,[(i%W)*T+T/2,DIVE.surface]]),...g.vents.map(v=>[cell(v.x,v.y),[v.x,v.y]])]);}
    let dT=bfs([target],i=>danger.has(i)&&i!==pc&&i!==target);if(dT[pc]<0)dT=bfs([target]);
    let nx=tpt[0],ny=tpt[1];
    if(pc!==target&&dT[pc]>0){const c=pc%W;let best=-1,bv=dT[pc];for(const j of [pc-W,pc+W,c>0?pc-1:-1,c<W-1?pc+1:-1])if(j>=0&&j<N&&dT[j]>=0&&dT[j]<bv){bv=dT[j];best=j;}
      if(best>=0){nx=(best%W)*T+T/2;ny=((best/W)|0)*T+T/2;}}
    const dx=nx-p.x,dy=ny-p.y;arrows(g,dx<-5,dx>5,dy<-5||(M.refill&&tpt[1]===DIVE.surface&&pc===target),dy>5);
    const wantLamp=p.y>DIVE.dark-80&&g.battery>3;if(wantLamp!==g.lamp)tap(g,'KeyD');else hold(g,'KeyD',false);
  }

  // =====================================================================
  const mod=(id,Game,controls,options,bot)=>Object.freeze({id,kind:'arcade',controls,options:options||(()=>[]),create:env=>new Game(env),bot});
  const MODULES=Object.freeze({
    shmup:mod('shmup',ShmupGame,['← ↑ → ↓ piloter le drone-gabian · Espace ou F : tir','D : bombe (charges limitées) · bonus ×2 et bouclier B','3 zones (Vieux-Port, Frioul, large) ; détruire le boss du large'],null,shmupBot),
    'platform-darse':mod('platform-darse',DarseGame,['← → courir · Espace ou ↑ : sauter (maintenir = plus haut)','Sauter sur les robots, prendre les grues mobiles, ramasser les cristaux','3 niveaux sur les docks, points de passage, 3 vies ; atteindre la sortie du môle'],null,darseBot),
    'platform-panier':mod('platform-panier',PanierGame,['← → marcher · ↑ ↓ échelles · Espace : sauter','Le linge fait rebondir ; ombre ambre = pot qui tombe ; chats robots','3 sections du Panier ; atteindre la cloche du clocher'],null,panierBot),
    maze:mod('maze',MazeGame,['← ↑ → ↓ se déplacer dans la mémoire','Espace : pare-feu 4 s (2 à la fois, charges limitées)','Vider 4 labyrinthes en évitant Traqueur, Guetteur et Rondier'],null,mazeBot),
    dive:mod('dive',DiveGame,['← ↑ → ↓ nager · D : lampe','Surface et bulles rechargent l’O₂ ; méduses et courants','Rapporter 8 artefacts de la calanque puis remonter avant la fin du temps'],null,diveBot)});
  const API=Object.freeze({version:'0.79.0',MODULES,rng,hash,
    shmup:{SHMUP,FOES,aimed,fan,ring,ShmupGame,bot:shmupBot},
    plat:{T,PHYS,isTop,platStep,patrol,DARSE,PANIER,DARSE_LEVELS,PANIER_SECTIONS,PANIER_ROUTES,PlatGame,DarseGame,PanierGame,darseBot,panierBot},
    maze:{MAZE,MAZES,DIRS,OPP,mazeParse,mazeOpen,mazeBfs,chooseDir,ambushTarget,MazeGame,bot:mazeBot},
    dive:{DIVE,DIVE_MAP,oxygenStep,DiveGame,bot:diveBot}});
  root.__SOMA_ARCADE79_RETRO__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
