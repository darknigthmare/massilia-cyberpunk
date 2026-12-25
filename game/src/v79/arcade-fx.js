/* SOMA v79 arcade — image des bornes : halo, grille d'écran, ambiance, particules, secousse, fondus.
 * Une couche de présentation : elle lit l'image dessinée par le moteur du jeu et ne change ni règle, ni score, ni entrée.
 * « Réduire les mouvements » retire particules, secousse et dérive ; « Contraste renforcé » retire halo et grille.
 * Aucun éclair plein écran, à aucun réglage. */
(function(root){
  'use strict';
  const W=1280,H=720,LIMIT=260,TONES=['#59d9d2','#df5ca4','#e7ba74','#8b6cff'];
  /* Ce que chaque événement du jeu montre : nombre de particules, force de la secousse, halo passager. */
  const EVENTS=Object.freeze({touche:{n:3,shake:0,pulse:.05},gain:{n:22,shake:.6,pulse:.35},perte:{n:16,shake:6,pulse:0,tone:'#ff5a5a'},depart:{n:40,shake:0,pulse:.5},
    decompte:{n:0,shake:0,pulse:.2},reussite:{n:150,shake:0,pulse:.6,rain:true},echec:{n:0,shake:3,pulse:0}});
  function create(seed=1){
    let a=(seed>>>0)||1;const rnd=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};
    const fx={parts:[],shake:0,pulse:0,fade:1,time:0,at:[W/2,H*.62],count:{}};
    fx.aim=(x,y)=>{if(Number.isFinite(x)&&Number.isFinite(y))fx.at=[Math.max(0,Math.min(W,x)),Math.max(0,Math.min(H,y))];};
    fx.event=(kind,o={})=>{const e=EVENTS[kind];if(!e)return false;fx.count[kind]=(fx.count[kind]||0)+1;if(o.still)return true;
      fx.shake=Math.max(fx.shake,e.shake);fx.pulse=Math.max(fx.pulse,e.pulse);
      for(let i=0;i<e.n&&fx.parts.length<LIMIT;i++){const r=rnd()*6.283,v=60+rnd()*260;
        fx.parts.push(e.rain?{x:rnd()*W,y:-20-rnd()*260,vx:(rnd()-.5)*60,vy:120+rnd()*160,g:60,t:0,l:2.6+rnd()*1.6,s:5+rnd()*7,c:TONES[i%4],r:rnd()*6,w:(rnd()-.5)*9}
          :{x:fx.at[0],y:fx.at[1],vx:Math.cos(r)*v,vy:Math.sin(r)*v-120,g:420,t:0,l:.35+rnd()*.5,s:2+rnd()*4,c:e.tone||TONES[i%4],r:r,w:0});}
      return true;};
    fx.enter=()=>{fx.fade=1;};
    fx.update=dt=>{fx.time+=dt;fx.shake=Math.max(0,fx.shake-dt*24);fx.pulse=Math.max(0,fx.pulse-dt*1.8);fx.fade=Math.max(0,fx.fade-dt*3.2);
      for(const p of fx.parts){p.t+=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.w*dt;}fx.parts=fx.parts.filter(p=>p.t<p.l&&p.y<H+30);};
    fx.offset=()=>fx.shake>.05?[Math.sin(fx.time*83)*fx.shake,Math.cos(fx.time*97)*fx.shake*.7]:[0,0];
    fx.clear=()=>{fx.parts=[];fx.shake=0;fx.pulse=0;};
    return fx;
  }
  /* Tampons partagés : le halo est l'image du jeu réduite, rendue par addition. */
  let small=null,tiny=null,grid=null;
  const make=(w,h)=>{const c=root.document.createElement('canvas');c.width=w;c.height=h;return c;};
  function grade(g,fx,o={}){
    const c=g.canvas,k=c.width/W;
    if(!o.contrast){
      small??=make(320,180);tiny??=make(80,45);const s=small.getContext('2d'),t=tiny.getContext('2d');
      s.globalCompositeOperation='copy';s.drawImage(c,0,0,320,180);s.globalCompositeOperation='multiply';s.drawImage(small,0,0); // carré : seules les zones claires diffusent
      t.globalCompositeOperation='copy';t.imageSmoothingQuality='high';t.drawImage(small,0,0,80,45);
      g.setTransform(1,0,0,1,0,0);g.save();g.globalCompositeOperation='lighter';g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
      g.globalAlpha=.34+fx.pulse*.3;g.drawImage(small,0,0,c.width,c.height);g.globalAlpha=.3+fx.pulse*.35;g.drawImage(tiny,0,0,c.width,c.height);g.restore();
    }
    g.setTransform(k,0,0,k,0,0);
    if(!o.still)for(const p of fx.parts){g.save();g.globalAlpha=Math.min(1,(1-p.t/p.l)*1.6);g.translate(p.x,p.y);g.rotate(p.r);g.fillStyle=p.c;g.fillRect(-p.s/2,-p.s/2,p.s,p.g===60?p.s*.55:p.s);g.restore();}
    if(!o.contrast){
      if(!grid){grid=make(4,4);const q=grid.getContext('2d');q.fillStyle='#0000002e';q.fillRect(0,3,4,1);q.fillStyle='#ff30400a';q.fillRect(0,0,1,3);q.fillStyle='#30ff800a';q.fillRect(1,0,1,3);q.fillStyle='#4060ff0c';q.fillRect(2,0,1,3);}
      g.setTransform(1,0,0,1,0,0);g.fillStyle=g.createPattern(grid,'repeat');g.fillRect(0,0,c.width,c.height);
      const v=g.createRadialGradient(c.width/2,c.height/2,c.height*.45,c.width/2,c.height/2,c.width*.62);v.addColorStop(0,'#0000');v.addColorStop(1,'#0007');g.fillStyle=v;g.fillRect(0,0,c.width,c.height);
      g.setTransform(k,0,0,k,0,0);
    }
    if(fx.fade>0&&!o.still){g.fillStyle=`rgba(3,8,12,${fx.fade})`;g.fillRect(0,0,W,H);}
  }
  /* Matière : pendant le dessin d'un jeu, les aplats opaques de taille moyenne reçoivent biseau, volume et ombre portée.
   * Le tracé du moteur n'est pas modifié ; textes, traits, fonds et zones sombres passent tels quels. */
  const lum=c=>{if(typeof c!=='string'||c[0]!=='#')return 0;const f=c.length<6,h=f?c.slice(1,4).replace(/./g,'$&$&'):c.slice(1,7);if(f?c.length>4:c.length>7)return 0;const n=parseInt(h,16);return ((n>>16)*.3+(n>>8&255)*.59+(n&255)*.11)/255;};
  const solid=(c,w,h,a)=>a>.6&&w>=9&&h>=9&&w<=230&&h<=230&&w/h<9&&h/w<9&&lum(c)>.17;
  let bevel=null,sphere=null;
  function sprites(){
    if(bevel)return;bevel=make(64,64);let q=bevel.getContext('2d'),l=q.createLinearGradient(0,0,0,64);l.addColorStop(0,'#ffffff70');l.addColorStop(.35,'#ffffff14');l.addColorStop(.6,'#00000000');l.addColorStop(1,'#0000006b');q.fillStyle=l;q.fillRect(0,0,64,64);
    q.fillStyle='#ffffff59';q.fillRect(0,0,64,5);q.fillRect(0,0,4,64);q.fillStyle='#00000059';q.fillRect(0,59,64,5);q.fillRect(60,0,4,64);
    sphere=make(96,96);q=sphere.getContext('2d');q.beginPath();q.arc(48,48,48,0,7);q.clip();l=q.createRadialGradient(34,28,2,48,48,50);l.addColorStop(0,'#ffffffd0');l.addColorStop(.22,'#ffffff4d');l.addColorStop(.55,'#00000000');l.addColorStop(1,'#0000008c');q.fillStyle=l;q.fillRect(0,0,96,96);
  }
  function dress(g){
    if(g.__a79dress)return g.__a79dress;const P=Object.getPrototypeOf(g),o={};let on=false,arcs=0,last=null,other=false;
    for(const k of ['fillRect','fill','arc','beginPath','moveTo','lineTo','rect','ellipse','quadraticCurveTo','bezierCurveTo'])o[k]=P[k];
    g.fillRect=function(x,y,w,h){const c=on&&this.fillStyle,ok=on&&this.globalCompositeOperation==='source-over'&&solid(c,w,h,this.globalAlpha);
      if(ok){this.fillStyle='#0000004d';o.fillRect.call(this,x+w*.06+2,y+h*.06+4,w,h);this.fillStyle=c;}o.fillRect.call(this,x,y,w,h);if(ok)this.drawImage(bevel,x,y,w,h);};
    g.beginPath=function(){arcs=0;other=false;last=null;o.beginPath.call(this);};
    g.arc=function(x,y,r,a,b,...q){arcs++;last=[x,y,r,Math.abs(b-a)];o.arc.call(this,x,y,r,a,b,...q);};
    for(const k of ['moveTo','lineTo','rect','ellipse','quadraticCurveTo','bezierCurveTo'])g[k]=function(...q){other=true;return o[k].apply(this,q);};
    g.fill=function(...q){o.fill.apply(this,q);if(on&&!other&&arcs===1&&last[3]>6.2&&this.globalCompositeOperation==='source-over'&&solid(this.fillStyle,last[2]*2,last[2]*2,this.globalAlpha))this.drawImage(sphere,last[0]-last[2],last[1]-last[2],last[2]*2,last[2]*2);};
    return g.__a79dress={on(){sprites();on=true;},off(){on=false;}};
  }
  /* Décor : l'illustration de la borne, floutée et assombrie, n'apparaît que dans les zones sombres du jeu (mode « éclaircir »). */
  let scene=null,sceneOf=null;
  function backdrop(g,image,time,o={}){
    if(!image||o.contrast)return;
    if(sceneOf!==image){sceneOf=image;scene=make(480,300);const q=scene.getContext('2d');q.filter='blur(3px) saturate(1.35)';q.drawImage(image,-12,-12,504,324);q.filter='none';q.fillStyle='#02040acc';q.globalAlpha=.86;q.fillRect(0,0,480,300);
      q.globalAlpha=1;const l=q.createRadialGradient(240,150,40,240,150,300);l.addColorStop(0,'#02040a88');l.addColorStop(1,'#02040a00');q.fillStyle=l;q.fillRect(0,0,480,300);}
    const t=o.still?0:time,x=Math.sin(t*.11)*22,y=Math.cos(t*.09)*14;g.save();g.globalCompositeOperation='lighten';g.drawImage(scene,-40+x,-32+y,W+80,H+90);
    if(!o.still){g.globalCompositeOperation='lighter';for(let i=0;i<3;i++){const u=((t*.05+i/3)%1)*1.6-.3,l=g.createLinearGradient(u*W-190,0,u*W+190,H*.35);l.addColorStop(0,'#0000');l.addColorStop(.5,['#07191b','#190913','#0f0b20'][i]);l.addColorStop(1,'#0000');g.fillStyle=l;g.fillRect(0,0,W,H);}}
    g.restore();
  }
  /* Ambiance : l'image du jeu, minuscule, étirée et floutée derrière la borne. */
  function ambient(target,source){const g=target.getContext('2d');g.globalAlpha=.22;g.drawImage(source,0,0,target.width,target.height);}
  const API=Object.freeze({version:'0.79.0',EVENTS,LIMIT,create,grade,ambient,dress,backdrop,solid});
  root.__SOMA_ARCADE79_FX__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
