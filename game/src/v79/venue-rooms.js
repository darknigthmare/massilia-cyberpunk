/* SOMA v79 — décor des deux salles d'arcade pour le moteur de salle (venue-engine.js).
 * Entrée : le plan de places-runtime.js (meubles avec collision, machines, équipe). Sortie : maillages, lampes,
 * occulteurs, écrans et enseignes. Les volumes suivent l'encombrement du plan : ce qui se voit est ce qui arrête.
 * Lieux et machines fictifs. Module pur, testé dans Node. */
(function(root){
  'use strict';
  const EN=root.__SOMA_VENUE79_ENGINE__||(typeof require==='function'?require('./venue-engine.js'):null),{Mesh,MAT}=EN;
  const CY=[.25,.95,.92],MG=[1,.25,.62],AM=[1,.68,.26],VI=[.55,.36,1],WH=[1,.95,.86],TONES=[CY,MG,AM,VI];
  const DARK=[.09,.1,.13],STEEL=[.62,.65,.7],HEIGHT=4.6;
  const PLUSH=['peluche-gabian','peluche-poulpe','peluche-chat','peluche-renard'];
  const hash=t=>{let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
  const rnd=seed=>{let a=hash(seed);return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};};

  function build(def,plan){
    const m=new Mesh(),gl=new Mesh(),W=def.w,H=def.h,N=-H/2,S=H/2,lights=[],occ=[],screens=[],art=[],props={},movers=[],emitters=[],arcade=def.kind==='arcade';
    const layer=n=>{let i=art.indexOf(n);if(i<0)i=art.push(n)-1;return i;},screen=id=>{let i=screens.indexOf(id);if(i<0)i=screens.push(id)-1;return i;};
    const put=(name,x,y,z,yaw,size,tilt=0)=>{(props[name]??=[]).push([x,y,z,yaw,size,tilt,0]);};
    let F=0,X=0,Z=0;const at=(x,z,f)=>{X=x;Z=z;F=f;m.at(x,z,f);gl.at(x,z,f);};
    const world=(x,z)=>[X+Math.cos(F)*x+Math.sin(F)*z,Z-Math.sin(F)*x+Math.cos(F)*z];
    const lamp=(x,y,z,c,k,range,extra)=>{const [a,b]=world(x,z);lights.push({p:[a,y,b],c:c.map(v=>v*k),range,...extra});};
    const glow=(c,e=5,fl=0)=>({c,e,r:.4,l:fl?-1-fl:0});
    const lacquer=(c,r=.28)=>({c,r}),chrome={c:STEEL,r:.22,k:1,t:MAT.metal};
    const accent=id=>TONES[hash(id)%4];

    /* ---- coque de la salle ---- */
    at(0,0,0);
    const w=W-1,h=H-1,floor=arcade?{c:[.13,.09,.2],r:.95,t:MAT.carpet}:{c:[.1,.11,.15],r:.16,t:MAT.floor};
    if(arcade){ // moquette, avec allée laquée en croix et piste devant la scène
      const tile={c:[.08,.085,.12],r:.13,t:MAT.floor},slab=(x0,z0,x1,z1,mt)=>{m.mat(mt);m.quad([x0,0,z1],[x1,0,z1],[x1,0,z0],[x0,0,z0],[0,1,0]);};
      const L=-w/2,R=w/2,B=-h/2,E=h/2;
      slab(L,B,-2.6,1,floor);slab(2.6,B,R,1,floor);slab(L,1,R,4.4,tile);slab(-2.6,B,2.6,1,tile);slab(L,4.4,-2.6,E,floor);slab(-2.6,4.4,2.6,E,tile);slab(2.6,4.4,R,E,floor);
      m.mat(glow(MG,3));for(const x of [-2.6,2.6]){m.box(x,0,(B+1)/2,.05,.012,1-B,0);m.box(x,0,(E+4.4)/2,.05,.012,E-4.4,0);}m.mat(glow(CY,3));for(const [z,a,b] of [[1,L,-2.6],[1,2.6,R],[4.4,L,-2.6],[4.4,2.6,R]])m.box((a+b)/2,0,z,b-a,.012,.05,0);
    }else{m.mat(floor);m.quad([-w/2,0,h/2],[w/2,0,h/2],[w/2,0,-h/2],[-w/2,0,-h/2],[0,1,0]);
      m.mat(glow(CY,2.6));for(const r of [5.2]){for(let i=0;i<96;i++){const a=i/96*6.283,b=(i+1)/96*6.283;m.tube([Math.cos(a)*r,.004,-1.5+Math.sin(a)*r*.8],[Math.cos(b)*r,.004,-1.5+Math.sin(b)*r*.8],.022,5);}}
      m.mat(glow(MG,2.6));for(const x of [-3,3])m.box(x,0,9,.05,.012,9,0);}
    m.mat({c:[.035,.036,.05],r:.9,t:MAT.ceiling});m.quad([-w/2,HEIGHT,-h/2],[w/2,HEIGHT,-h/2],[w/2,HEIGHT,h/2],[-w/2,HEIGHT,h/2],[0,-1,0]);
    const wall=arcade?[.13,.1,.2]:[.1,.13,.2];m.mat({c:wall,r:.42,t:MAT.wall});
    m.quad([-w/2,0,-h/2],[w/2,0,-h/2],[w/2,HEIGHT,-h/2],[-w/2,HEIGHT,-h/2],[0,0,1]);m.quad([w/2,0,h/2],[-w/2,0,h/2],[-w/2,HEIGHT,h/2],[w/2,HEIGHT,h/2],[0,0,-1]);
    m.quad([-w/2,0,h/2],[-w/2,0,-h/2],[-w/2,HEIGHT,-h/2],[-w/2,HEIGHT,h/2],[1,0,0]);m.quad([w/2,0,-h/2],[w/2,0,h/2],[w/2,HEIGHT,h/2],[w/2,HEIGHT,-h/2],[-1,0,0]);
    m.mat(lacquer([.05,.05,.07],.3));for(const [x,z,a,d] of [[0,-h/2+.05,w,.1],[0,h/2-.05,w,.1],[-w/2+.05,0,.1,h],[w/2-.05,0,.1,h]])m.box(x,0,z,a,.22,d,.02);
    // gorges lumineuses en haut des murs
    for(const [x,z,a,d,c] of [[0,-h/2+.12,w-.6,.05,MG],[0,h/2-.12,w-.6,.05,VI],[-w/2+.12,0,.05,h-.6,CY],[w/2-.12,0,.05,h-.6,AM]]){m.mat(lacquer([.05,.05,.07]));m.box(x,3.72,z,a+(d>1?.18:0),.16,d+(a>1?.18:0),.02);m.mat(glow(c,4.2));m.box(x,3.9,z,a,.05,d,0);}
    for(let i=0;i<7;i++){const x=-w/2+w*(i+.5)/7;lights.push({p:[x,3.95,-h/2+.5],c:MG.map(v=>v*3.4),range:7},{p:[x,3.95,h/2-.5],c:VI.map(v=>v*2.6),range:7});}
    for(let i=0;i<5;i++){const z=-h/2+h*(i+.5)/5;lights.push({p:[-w/2+.5,3.95,z],c:CY.map(v=>v*3),range:7},{p:[w/2-.5,3.95,z],c:AM.map(v=>v*3),range:7});}
    // plafond technique : gaines, chemins de câbles, rails et tubes
    m.mat({c:[.3,.31,.34],r:.35,k:1,t:MAT.metal});for(const z of [-9,7.5])m.tube([-w/2,4.12,z],[w/2,4.12,z],.24,16);for(const x of [-15,0,15])m.box(x,4.32,0,.36,.12,h,.01);
    m.mat(lacquer([.02,.02,.025],.5));for(let x=-18;x<=18;x+=6)m.box(x,4.42,0,.12,.18,h,.01);
    const tube=(x0,z0,x1,z1,c,y=3.86)=>{m.mat(lacquer([.04,.04,.05]));const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/2.2));m.box((x0+x1)/2,y+.06,(z0+z1)/2,Math.abs(x1-x0)+.14,.07,Math.abs(z1-z0)+.14,.01);m.mat(glow(c,7,hash(x0+','+z0)%9));m.tube([x0,y,z0],[x1,y,z1],.035,8);
      m.mat(chrome);for(const t of [.12,.88])m.tube([x0+(x1-x0)*t,y+.1,z0+(z1-z0)*t],[x0+(x1-x0)*t,HEIGHT,z0+(z1-z0)*t],.012,5);
      for(let i=0;i<n;i++){const t=(i+.5)/n;lights.push({p:[x0+(x1-x0)*t,y-.1,z0+(z1-z0)*t],c:c.map(v=>v*7.5/Math.sqrt(n)*1.3),range:9.5,soft:.8});}};
    if(arcade){for(const [x,c] of [[-16,WH],[-8,MG],[8,CY],[16,WH]])tube(x-2.4,-9.6,x+2.4,-9.6,c);for(const [x,c] of [[-14,CY],[-7,WH],[7,WH],[14,MG]])tube(x-2.4,-.6,x+2.4,-.6,c);for(const [x,c] of [[-12,AM],[12,WH]])tube(x-2.6,8.6,x+2.6,8.6,c);tube(0,1,0,5,WH);tube(0,8,0,12,MG);}
    else{for(const [x,c] of [[-14,WH],[-5,MG],[5,WH],[14,CY]])tube(x-2.6,-8.6,x+2.6,-8.6,c);for(const x of [-13,13])tube(x,-3,x,3,x<0?CY:AM);tube(-3,5.2,3,5.2,WH);tube(12-2.4,9.2,12+2.4,9.2,WH);tube(-10,9,-5,9,VI);
      // couronne au-dessus de la pince géante
      for(const [r,c,y] of [[3.6,MG,3.95],[2.9,CY,4.12]]){m.mat(glow(c,6));for(let i=0;i<40;i++){const a=i/40*6.283,b=(i+1)/40*6.283;m.tube([Math.cos(a)*r,y,-1.5+Math.sin(a)*r*.8],[Math.cos(b)*r,y,-1.5+Math.sin(b)*r*.8],.03,6);}for(let i=0;i<4;i++)lights.push({p:[Math.cos(i*1.57+.8)*r,y-.12,-1.5+Math.sin(i*1.57+.8)*r*.8],c:c.map(v=>v*3.4),range:8,soft:.6});}}

    /* ---- enseignes murales : images du projet et lettrages dessinés par le module de salle ---- */
    const sign=(x,y,z,sw,sh,nx,nz,name,e=1.5,tilt=0)=>{at(0,0,0);const f=[nx,nz];m.mat(lacquer([.03,.03,.04]));m.box(x-f[0]*.05,y-sh/2-.05,z-f[1]*.05,nx?.09:sw+.12,sh+.1,nz?.09:sw+.12,.015);m.mat({c:[1,1,1],e,r:.25,t:MAT.art,l:layer(name)});m.panel(x+f[0]*.004,y,z+f[1]*.004,sw,sh,nx,nz,tilt);};
    const neon=(x,y,z,sw,sh,nx,nz,text,c)=>{sign(x,y,z,sw,sh,nx,nz,`texte:${text}:${c.map(v=>Math.round(v*255)).join(',')}:${(sw/sh).toFixed(2)}`,3);lights.push({p:[x+nx*.6,y,z+nz*.6],c:c.map(v=>v*4),range:7});};
    if(arcade){neon(0,3.3,-h/2+.12,6.4,.72,0,1,'SALLE DES BORNES',CY);neon(-w/2+.12,3.1,-4.4,5,.62,1,0,'マルセイユ GP',AM);neon(w/2-.12,3.1,-3.6,4.6,.62,-1,0,'フォト & 歌',MG);neon(-13,3,h/2-.12,4.6,.62,0,-1,'PAUSE CLUB',VI);
      const P=['borne-tram-express-2197','borne-garlaban-rescue','borne-savon-factory','borne-stade-phoceen'];P.forEach((n,i)=>sign(-w/2+.1,1.9,3.2+i*2.7,2.2,1.46,1,0,n,.55));['borne-hikari-idols','borne-mecha-deck','borne-bowling-orbit','borne-table-nova'].forEach((n,i)=>sign(w/2-.1,1.9,3.2+i*2.7,2.2,1.46,-1,0,n,.55));}
    else{neon(0,3.3,-h/2+.12,7,.72,0,1,'CIRCUIT 16 キャプチャー',MG);neon(-w/2+.12,3.35,-1.4,5.4,.62,1,0,'ガチャの壁',AM);neon(w/2-.12,3.3,-3,5,.62,-1,0,'MÉDAILLES',CY);neon(12,3.3,h/2-.12,4.8,.62,0,-1,'COMPTOIR DES LOTS',AM);
      ['borne-gabian-catch','borne-hikari-claw','borne-ring-lift'].forEach((n,i)=>sign(-17+i*4,1.9,h/2-.1,3,2,0,-1,n,.55));['borne-stack-light','borne-lucky-route'].forEach((n,i)=>sign(w/2-.1,1.8,7.4+i*3.2,2.6,1.73,-1,0,n,.55));}

    // galerie de mode : les planches du projet, encadrées de lumière, le long du mur d'entrée
    const gallery=(x,name,c)=>{sign(x,1.72,h/2-.1,1.06,1.6,0,-1,name,.8);m.mat(glow(c,3.4));m.box(x,2.62,h/2-.14,1.2,.03,.03,0);lights.push({p:[x,2.2,h/2-.8],c:c.map(v=>v*1.1),range:3.4});};
    (arcade?[[-4,'mode-visual-kei'],[-6,'mode-cyber-goth'],[4,'mode-gothic-lolita'],[6,'mode-punk-lolita'],[16.6,'mode-decora'],[18.6,'mode-jirai-kei'],[20.4,'mode-ouji']]:[[4,'mode-sweet-lolita'],[6,'mode-fairy-kei'],[-3.6,'mode-gyaru'],[-5.6,'mode-kimono-futuriste'],[17.4,'mode-ouji']]).filter(g=>Math.abs(g[0])<w/2-.9).forEach(([x,n],i)=>gallery(x,n,TONES[i%4]));

    /* ---- suspensions : bannières recto verso et arches lumineuses, au-dessus des têtes (2,75 m et plus) ---- */
    const banner=(x,z,f,name,c)=>{const bw=1.7,bh=1.13,y=3.36;at(x,z,f);m.mat(lacquer([.03,.03,.04]));m.box(0,y-bh/2-.04,0,bw+.1,bh+.08,.05,.01);m.mat(chrome);for(const s of [-1,1])m.tube([s*.7,y+bh/2,0],[s*.7,HEIGHT,0],.008,5);
      for(const s of [-1,1]){m.mat({c:[1,1,1],e:.85,r:.3,t:MAT.art,l:layer(name)});m.panel(0,y,s*.03,bw,bh,0,s);}m.mat(glow(c,4));m.box(0,y-bh/2-.07,0,bw+.1,.02,.06,0);lamp(0,y,0,c,.8,3.6);at(0,0,0);};
    const arch=(z,r,c)=>{m.mat(glow(c,5));for(let i=0;i<14;i++){const a=.62+i/14*1.9,b=.62+(i+1)/14*1.9,q=t=>[Math.cos(t)*r,1.35+Math.sin(t)*2.75,z];m.tube(q(a),q(b),.03,7);}lights.push({p:[0,3.9,z],c:c.map(v=>v*2.6),range:6.5,soft:.6});};
    if(arcade){['borne-doko-mistral','borne-riff-forge','borne-step-phocee','borne-orbit-beat'].forEach((n,i)=>banner([-10.5,-5.5,5.5,10.5][i],-4.4,0,n,TONES[i]));['borne-mistral-drift','borne-neon-blocks','borne-hikari-idols','borne-purikura-prisma'].forEach((n,i)=>banner([-15,-6.8,6.8,15][i],2.7,i%2?0:.0,n,TONES[(i+1)%4]));for(const [z,c] of [[-4.6,MG],[-1.8,VI],[1,CY]])arch(z,2.9,c);}
    else{['borne-panisse-catcher','borne-gabian-catch','borne-push-parade','borne-navette-scoop'].forEach((n,i)=>banner([-11.5,-8.6,8.6,11.8][i],i<2?1.2+i*3.2:1.2+(3-i)*3.2,Math.PI/2,n,TONES[i]));for(const [z,c] of [[6.4,CY],[8.6,VI],[10.8,MG]])arch(z,2.9,c);}

    /* ---- machines ---- */
    const band=[.3,.52],picture=id=>({c:[1,1,1],r:.3,t:MAT.art,l:layer('borne-'+id)});
    const crt=(id,x,y,z,sw,sh,tilt=.18,curve=.02,e=2.1)=>{m.mat({c:[1,1,1],r:.12,e,t:MAT.screen,l:screen(id)});m.panel(x,y,z,sw,sh,0,1,tilt,{curve});};
    const buttons=(x,y,z,n,step,cs=TONES)=>{for(let i=0;i<n;i++){m.mat(lacquer(DARK));m.cyl(x+i*step,y,z,.034,.012,12,.004);m.mat({...glow(cs[i%cs.length],2.2),r:.2});m.cyl(x+i*step,y+.012,z,.024,.014,12,.005);}};
    const stick=(x,y,z)=>{m.mat(chrome);m.cyl(x,y,z,.05,.012,14,.003);m.tube([x,y,z],[x+.012,y+.09,z+.01],.009,6);m.mat(lacquer([.8,.08,.12],.15));m.ball(x+.013,y+.115,z+.01,.032,1,12);};
    const coin=(x,y,z,c)=>{m.mat(chrome);m.box(x,y,z,.26,.34,.02,.006);for(const k of [-.06,.06]){m.mat({...glow(c,2.4)});m.box(x+k,y+.2,z+.012,.05,.07,.01,.004);}m.mat(lacquer([.01,.01,.012],.6));m.box(x,y+.05,z+.012,.16,.08,.006,.002);};
    const KIND={
      upright(id,c){const [fw,fd,fh]=[1.02,1.02,2.12],k=hash(id)%3;
        // flancs profilés, joncs lumineux
        for(const s of [-1,1]){const x=s*(fw/2-.03),prof=k===0?[[-fd/2,0],[fd/2-.12,0],[fd/2-.12,.72],[fd/2,.92],[fd/2,1.02],[.12,1.2],[-.02,1.72],[.3,1.86],[.3,fh],[-fd/2,fh]]:k===1?[[-fd/2,0],[fd/2-.2,0],[fd/2-.05,.95],[fd/2-.05,1.06],[.08,1.16],[-.06,1.74],[.34,1.9],[.2,fh],[-fd/2,fh]]:[[-fd/2,0],[fd/2-.1,0],[fd/2-.18,.8],[fd/2,1.0],[.1,1.18],[0,1.76],[.24,1.8],[.36,fh],[-fd/2,fh]];
          m.mat({c:[.94,.94,.96],r:.3,t:MAT.art,l:layer('borne-'+id)});const A=[-fd/2,fh*.5],uv=(q)=>[(q[0]+fd/2)/fd*.55+.22,1-q[1]/fh];
          for(let i=1;i<prof.length-1;i++){const t=[prof[0],prof[i],prof[i+1]];for(const d of [-.03,.03])for(const q of t)m.vert([x+d,q[1],q[0]],[Math.sign(d),0,0],...uv(q));}void A;
          m.mat(glow(c,3));for(let i=1;i<prof.length-1;i++){const p=prof[i],q=prof[i+1];m.tube([x+s*.031,p[1],p[0]],[x+s*.031,q[1],q[0]],.011,5);}}
        m.mat(lacquer(DARK,.4));m.box(0,.08,-.06,fw-.1,.72,fd-.28,.01);m.box(0,0,-.05,fw-.16,.08,fd-.2,.01);m.box(0,.8,-.35,fw-.1,fh-.82,.28,.01);
        m.mat(lacquer([.03,.03,.04],.35));m.panel(0,1.015,.24,fw-.1,.56,0,1,1.36);stick(-.27,1.035,.26);buttons(-.06,1.03,.2,3,.085);buttons(-.04,1.015,.31,3,.085,[c,WH,c]);
        crt(id,0,1.45,.03,fw-.16,.54,.2);m.mat(lacquer([.015,.015,.02],.25));m.box(0,1.74,.02,fw-.1,.05,.3,.01);
        m.mat({...picture(id),e:1.7});m.panel(0,1.98,.3,fw-.08,.24,0,1,-.05,{band});m.mat(lacquer(DARK));m.box(0,fh-.02,0,fw,.05,fd*.62,.012);coin(0,.32,fd/2-.19,c);
        lamp(0,1.45,.62,[.55,.8,1],1.5,4.2);lamp(0,2,.75,c,1.3,4);},
      drum(id,c){m.mat(lacquer([.5,.05,.09]));m.box(0,0,-.35,1.9,1.05,.8,.05);m.box(0,1.05,-.6,1.9,1.45,.3,.05);m.mat(lacquer(DARK));m.box(0,0,.36,1.9,.5,.7,.04);
        crt(id,0,1.68,-.42,1.6,.9,.06,0,2.2);m.mat({...picture(id),e:1.6});m.panel(0,2.32,-.43,1.8,.3,0,1,-.06,{band});
        for(const x of [-.46,.46]){m.at(X+Math.cos(F)*x+Math.sin(F)*.2,Z-Math.sin(F)*x+Math.cos(F)*.2,F);m.mat({c:[.42,.2,.1],r:.35,t:MAT.wood});m.lathe(0,.5,0,[[.3,0],[.37,.16],[.36,.3],[.33,.36]],26);m.mat({c:[.94,.88,.74],r:.6});m.lathe(0,.86,0,[[.33,0],[.29,.014],[0,.02]],26);m.mat(glow(x<0?MG:CY,3.4));for(let i=0;i<26;i++){const a=i/26*6.283,b=(i+1)/26*6.283;m.tube([Math.cos(a)*.35,.86,Math.sin(a)*.35],[Math.cos(b)*.35,.86,Math.sin(b)*.35],.014,5);}m.at(X,Z,F);
          m.mat({c:[.85,.7,.45],r:.5});m.tube([x-.1,.94,.05],[x+.14,.95,.42],.014,7);}
        m.mat(glow(c,3.6));for(const x of [-.94,.94])m.tube([x,.1,.02],[x,2.45,-.44],.018,6);lamp(0,1.7,.35,[.7,.8,1],2.6,5);lamp(0,2.3,.4,c,2,5);},
      stage(id,c){m.mat({c:[.2,.21,.25],r:.3,k:1,t:MAT.metal});m.box(0,0,.35,3.1,.2,2.2,.03);m.mat(lacquer(DARK));m.box(0,.2,-1.15,2.7,2.8,.55,.06);crt(id,0,1.75,-.86,2.3,1.3,0,0,2.3);
        m.mat({...picture(id),e:1.8});m.panel(0,2.72,-.86,2.4,.42,0,1,-.04,{band});
        for(const p of [-.78,.78])for(const [i,[dx,dz]] of [[-.4,0],[0,.4],[0,-.4],[.4,0]].entries()){m.mat({c:TONES[i],e:1.9,r:.15});m.box(p+dx,.2,.42+dz,.36,.018,.36,.006);m.mat(lacquer([.02,.02,.03],.12));m.box(p+dx,.216,.42+dz,.2,.006,.2,.002);}
        m.mat(chrome);for(const p of [-.78,.78]){m.tube([p-.55,.2,-.42],[p-.55,1.15,-.42],.03,10);m.tube([p+.55,.2,-.42],[p+.55,1.15,-.42],.03,10);m.tube([p-.55,1.15,-.42],[p+.55,1.15,-.42],.03,10);}
        for(const s of [-1,1]){m.mat(lacquer(DARK));m.box(s*1.47,.2,-1.05,.24,2.8,.4,.03);m.mat(glow(s<0?MG:CY,4.6,3));m.box(s*1.47,.4,-.84,.07,2.4,.03,.01);for(let i=0;i<3;i++){m.mat(lacquer([.02,.02,.02],.7));m.at(X,Z,F);m.panel(s*1.47,.7+i*.8,-.835,.22,.3,0,1);}}
        lamp(0,1.8,.2,[.8,.75,1],5,6.5);lamp(-1.4,1.6,-.2,MG,3,6);lamp(1.4,1.6,-.2,CY,3,6);emitters.push({p:[...world(0,.4)],y:.3,c,kind:'stage'});},
      racer(id,c){m.mat(lacquer(c.map(v=>v*.8),.16));m.box(0,.08,-.7,1.2,.5,1.1,.08);m.box(0,.05,.45,1.0,.22,1.6,.07);m.mat(lacquer(DARK));m.box(0,.5,-1.05,1.25,1.42,.3,.05);crt(id,0,1.36,-.83,1.14,.68,.05,.05,2.1);m.mat({...picture(id),e:1.6});m.panel(0,1.82,-.86,1.2,.26,0,1,-.1,{band});
        m.mat({c:[.1,.1,.12],r:.7,t:MAT.fabric});m.box(0,.27,.62,.62,.2,.62,.07);m.box(0,.42,.98,.6,.9,.18,.07);m.box(0,1.22,.98,.36,.24,.14,.05);m.mat({c,e:.6,r:.6});for(const x of [-.31,.31])m.box(x,.5,.88,.05,.8,.06,.02);
        m.mat(lacquer(DARK));m.box(0,.62,-.42,.9,.2,.34,.05);m.mat(chrome);m.tube([0,.8,-.36],[0,.88,-.2],.03,8);m.mat(lacquer([.02,.02,.025],.5));for(let i=0;i<22;i++){const a=i/22*6.283,b=(i+1)/22*6.283,P=t=>[Math.cos(t)*.19,.9+Math.sin(t)*.17,-.18-Math.sin(t)*.08];m.tube(P(a),P(b),.022,6);}m.box(0,.87,-.19,.32,.05,.03,.01);
        m.mat(glow(c,4));for(const x of [-.56,.56])m.box(x,.06,.0,.03,.03,2.3,.01);lamp(0,1.36,-.25,[.6,.8,1],1.7,4.4);lamp(0,.12,.4,c,.9,2.6);},
      pod(id,c){m.mat(lacquer([.13,.16,.2],.24));m.box(0,0,-.3,2.2,.3,1.9,.08);for(const s of [-1,1]){m.box(s*1.02,.3,-.35,.2,2.1,1.7,.08);m.mat(glow(c,3.6));m.box(s*1.13,.6,.3,.02,1.5,.05,.005);m.mat(lacquer([.13,.16,.2],.24));}m.box(0,2.3,-.35,2.24,.22,1.8,.09);m.box(0,.3,-1.1,2,2,.2,.03);
        crt(id,0,1.4,-.86,1.7,.95,0,.12,2.3);m.mat({...picture(id),e:1.6});m.panel(0,2.42,.57,1.9,.24,0,1,0,{band});m.mat({c:[.12,.12,.14],r:.7,t:MAT.fabric});m.box(0,.3,.35,.66,.26,.66,.08);m.box(0,.52,.7,.64,1,.18,.08);for(const x of [-.5,.5]){m.mat(lacquer(DARK));m.box(x,.3,.05,.2,.5,.6,.04);stick(x,.8,-.1);buttons(x-.05,.805,.05,2,.09);}
        m.mat({c:[.95,.75,.1],r:.35});for(const s of [-1,1])m.box(s*.86,.32,.62,.16,.05,.2,.01);lamp(0,1.4,-.2,[.5,.85,1],2.6,4.6);lamp(0,2.3,.9,c,1.6,4.4);},
      pinball(id,c){m.mat(lacquer(c.map(v=>v*.55),.2));m.box(0,.78,.15,.78,.24,1.5,.03);m.mat(chrome);for(const x of [-.34,.34])for(const z of [-.5,.82])m.tube([x*1.05,0,z],[x,.8,z],.028,8);m.mat(lacquer(DARK));m.box(0,1.02,-.68,.84,1.04,.26,.03);m.mat({...picture(id),e:1.9});m.panel(0,1.62,-.545,.74,.62,0,1);
        crt(id,0,1.075,.16,.66,1.28,1.45,0,1.7);m.mat(chrome);for(const x of [-.38,.38])m.box(x,1.0,.15,.04,.06,1.5,.01);gl.mat({c:[.5,.8,.9],r:.05});gl.box(0,1.1,.15,.7,.01,1.44,0);
        for(const [x,z] of [[-.16,-.2],[.14,-.3],[0,-.02]]){m.mat(glow(TONES[hash(x)%4],3,4));m.cyl(x,1.04,z,.055,.06,14,.01);}lamp(0,1.6,0,c,1.7,4);lamp(0,1.35,.3,WH,.8,3);},
      booth(id,c){const photo=/purikura/.test(id);m.mat(lacquer(photo?[.8,.5,.66]:[.2,.12,.34],.3));for(const s of [-1,1])m.box(s*1.18,0,0,.14,2.35,1.9,.05);m.box(0,0,-.85,2.4,2.35,.16,.03);m.box(0,2.3,0,2.5,.26,1.95,.06);crt(id,0,1.45,-.75,1.5,.85,0,0,2.2);
        m.mat({...picture(id),e:1.7});m.panel(0,2.43,.985,2.2,.25,0,1,0,{band});m.mat(glow(photo?[1,.92,.95]:c,photo?3.2:3));for(const x of [-.95,.95])m.box(x,.7,-.74,.1,1.4,.04,.01);
        m.mat({c:photo?[.9,.4,.62]:[.3,.1,.34],r:.9,t:MAT.fabric});for(let i=0;i<9;i++)m.cyl(-1.06+i*.07,.35,.86+(i%2)*.04,.045,1.94,8,.004);m.mat({c:[.3,.22,.4],r:.8,t:MAT.fabric});m.box(0,0,.1,1.5,.42,.42,.06);
        lamp(0,1.6,-.3,photo?[1,.9,.95]:c,photo?1.3:1.5,4.6);lamp(0,2.4,1.3,c,2,4.6);},
      table(id,c){m.mat(lacquer(DARK,.25));m.box(0,.12,0,1.3,.62,2.2,.06);m.mat(chrome);for(const x of [-.56,.56])for(const z of [-.98,.98])m.cyl(x,0,z,.05,.14,12,.01);crt(id,0,.775,0,1.14,2.02,1.5707,0,1.5);m.mat(chrome);for(let i=0;i<6;i++){const z=-.85+i*.34;m.tube([-.86,.9,z],[.86,.9,z],.014,6);m.mat(lacquer(i%2?CY:MG,.25));m.tube([i%2?.68:-.86,.9,z],[i%2?.86:-.68,.9,z],.03,8);for(const x of [-.3,0,.3])m.box(x,.8,z,.05,.16,.03,.01);m.mat(chrome);}
        m.mat(lacquer(DARK,.25));for(const s of [-1,1])m.box(s*.62,.74,0,.08,.2,2.2,.02);for(const s of [-1,1])m.box(0,.74,s*1.08,1.3,.2,.08,.02);m.mat(glow(c,3.6));for(const s of [-1,1])m.box(s*.665,.2,0,.012,.04,2,.004);lamp(0,1.25,0,[.6,.9,1],1.8,4);},
      claw(id,c){cabinet(id,2.4,2,2.62,c,.86);const r=rnd(id),base=.9;for(let i=0;i<26;i++){const a=i%5,b=i/5|0;put(PLUSH[(hash(id)+(r()*4|0))%4],...((p)=>[p[0],base+(i>20?.2:0),p[1]])(world(-.86+a*.42+(r()-.5)*.14,-.66+(b%4)*.4+(r()-.5)*.12)),F+(r()-.5)*2.4,.3+r()*.09,(r()-.5)*.5);}
        m.mat(lacquer([.02,.02,.025],.4));m.box(-.86,.87,.62,.48,.02,.48,.004);gl.mat({c:[.6,.9,1],r:.05});for(const [x,z,a,b] of [[-.62,.62,.012,.5],[-.86,.38,.5,.012]])gl.box(x,.87,z,a,.34,b,0);
        const [wx,wz]=world(0,-.1);movers.push({part:'claw',x:wx,z:wz,y:2.2,f:F,a:.62,b:.5,s:(hash(id)%100)/10});m.mat(chrome);for(const z of [-.82,.72])m.box(0,2.3,z,2.2,.04,.04,.005);},
      giant(id,c){cabinet(id,5.4,3.8,3.35,c,.86);const p=(x,z)=>world(x,z);let q=p(.2,-.1);put('peluche-gabian',q[0],.88,q[1],F+.2,1.55);for(const [x,z,n,s,y] of [[-1.7,-.8,1,.75,.4],[1.9,-.7,2,.8,-.5],[-1.6,.8,3,.7,.9],[1.75,.8,1,.7,-.8],[-.7,1.1,2,.5,.3],[.95,1.2,3,.5,0]]){q=p(x,z);put(PLUSH[n],q[0],.88,q[1],F+y,s);}
        const [wx,wz]=world(0,0);movers.push({part:'giant',x:wx,z:wz,y:2.95,f:F,a:1.5,b:.7,s:2});m.mat(chrome);for(const z of [-1.4,1.3])m.box(0,3.02,z,5.1,.07,.07,.01);emitters.push({p:world(0,0),y:3.3,c,kind:'halo'});lamp(0,2.2,2.6,c,4,6.5);},
      capsule(id,c){cabinet(id,2,1.7,2.32,c,.86);const r=rnd(id);for(let i=0;i<90;i++)capsule(-.78+r()*1.56,.92+(i/45|0)*.13,-.6+r()*1.2,.072,TONES[r()*4|0]);if(id==='navette-scoop'){const [x,z]=world(0,0);movers.push({part:'claw',x,z,y:2.0,f:F,a:.4,b:.2,s:5});}},
      pusher(id,c){m.mat(lacquer(DARK,.3));m.box(0,0,.05,2.2,.92,1.6,.05);m.box(0,.92,-.55,2.2,1.62,.4,.05);crt(id,0,1.82,-.32,1.9,.8,0,0,2.1);m.mat({...picture(id),e:1.7});m.panel(0,2.38,-.33,2,.26,0,1,0,{band});m.mat({c:[.12,.05,.2],r:.2});m.box(0,.92,.2,2,.03,1.1,.005);
        const r=rnd(id);m.mat({c:[1,.74,.24],r:.24,k:1});for(let i=0;i<130;i++){const y=.955+(i%3)*.016;m.cyl(-.9+r()*1.8,y,-.25+r()*.95,.045,.013,10,.003);}gl.mat({c:[.6,.9,1],r:.05});gl.box(0,.92,.77,2.1,.62,.014,0);for(const s of [-1,1])gl.box(s*1.05,.92,.22,.014,.62,1.1,0);
        m.mat(chrome);m.box(0,1.54,.22,2.16,.05,1.16,.01);m.mat(glow(c,4));m.box(0,1.52,.76,2,.02,.02,.004);buttons(-.2,.93,.82,5,.1);coin(.75,.4,.86,c);lamp(0,1.8,.4,[.8,.8,1],2.2,5);lamp(0,1.45,.3,AM,1.8,3);},
      gacha(id,c,serie,i){m.mat(lacquer(i%2?[.92,.93,.96]:[.95,.8,.86],.22));m.box(0,0,-.08,1.6,2.46,.86,.05);const col=TONES[i%4];
        for(const y of [.28,1.38]){m.mat(lacquer([.04,.05,.07],.3));m.box(0,y+.4,.33,1.36,.6,.04,.02);const r=rnd(serie+y);for(let k=0;k<34;k++)capsule(-.58+(k%9)*.145+(r()-.5)*.02,y+.47+(k/9|0)*.115,.4+(k%2)*.03,.062,TONES[(k*3+i)%4]);gl.mat({c:[.7,.9,1],r:.05});gl.box(0,y+.4,.53,1.36,.58,.012,0);
          m.mat(lacquer(col,.2));m.box(0,y,.38,1.42,.38,.12,.03);m.mat(chrome);m.box(0,y+.14,.46,.3,.05,.05,.015);m.mat(chrome);m.box(-.42,y+.1,.445,.12,.16,.02,.01);m.mat(lacquer([.02,.02,.02],.5));m.box(.42,y+.06,.44,.3,.22,.02,.02);m.mat(glow(col,2.8));m.box(0,y+1.01,.47,1.4,.03,.05,.01);}
        m.mat({c:[1,1,1],e:1.25,r:.3,t:MAT.art,l:layer('gacha-'+serie)});m.panel(0,2.3,.36,1.5,.24,0,1);lamp(0,1.9,.9,col,1.2,3.6);}
    };
    function capsule(x,y,z,r,c){m.mat({c:[.94,.95,.97],r:.16});m.lathe(x,y,z,[[0,-r],[r*.5,-r*.87],[r*.87,-r*.5],[r,0]],12);m.mat({c,r:.12});m.lathe(x,y,z,[[r,0],[r*.87,r*.5],[r*.5,r*.87],[0,r]],12);}
    function cabinet(id,fw,fd,fh,c,base){ // vitrine : socle, montants, fronton, vitres
      m.mat(lacquer(c.map(v=>v*.62+.05),.2));m.box(0,0,0,fw,base-.02,fd,.05);m.mat(lacquer([.5,.52,.6],.3));m.box(0,base-.05,0,fw-.04,.05,fd-.04,.015);
      m.mat(chrome);for(const x of [-1,1])for(const z of [-1,1])m.box(x*(fw/2-.05),base,z*(fd/2-.05),.07,fh-base-.36,.07,.02);
      m.mat(lacquer(c.map(v=>v*.62+.05),.2));m.box(0,fh-.38,0,fw+.04,.38,fd+.04,.06);m.mat({...picture(id),e:1.7});m.panel(0,fh-.19,fd/2+.026,fw*.9,.28,0,1,0,{band});
      m.mat(glow(WH,4));for(const z of [-1,1])m.box(0,fh-.41,z*(fd/2-.16),fw-.4,.025,.05,.004);m.mat(glow(c,4.2,2));for(const x of [-1,1])m.box(x*(fw/2+.005),.12,fd/2-.02,.02,fh-.6,.02,.004);m.box(0,.06,fd/2+.004,fw-.2,.025,.012,.003);
      m.mat({c:[.12,.13,.18],r:.12});m.quad([-fw/2+.1,base,-fd/2+.07],[fw/2-.1,base,-fd/2+.07],[fw/2-.1,fh-.4,-fd/2+.07],[-fw/2+.1,fh-.4,-fd/2+.07],[0,0,1]);
      gl.mat({c:[.7,.9,1],r:.05,e:0});gl.box(0,base,fd/2-.05,fw-.16,fh-base-.4,.012,0);for(const x of [-1,1])gl.box(x*(fw/2-.05),base,0,.012,fh-base-.4,fd-.16,0);
      m.mat(lacquer(DARK,.3));m.box(0,base-.12,fd/2+.12,fw*.5,.09,.26,.02);stick(-fw*.12,base-.03,fd/2+.13);buttons(fw*.03,base-.032,fd/2+.13,2,.11);m.mat(lacquer([.015,.015,.02],.5));m.box(-fw/2+.42,.24,fd/2+.002,.46,.32,.012,.004);coin(fw/2-.36,.24,fd/2+.012,c);
      lamp(0,fh-.5,0,WH,.62*fw/2.4,3.4);lamp(0,fh-.2,fd/2+.5,c,1.8,4.6);
    }
    plan.machines.forEach((q,i)=>{at(q.x,q.z,q.face);KIND[q.kind](q.id,accent(q.id),q.serie,i);
      const [fw,fd,fh]=q.size,s=Math.abs(Math.sin(q.face))>.5,a=(s?fd:fw)/2,b=(s?fw:fd)/2,open=['claw','giant','capsule'].includes(q.kind);occ.push([q.x-a,0,q.z-b,q.x+a,open?.86:q.kind==='table'?.9:q.kind==='stage'?.2:fh-.15,q.z+b]);
      if(q.kind==='stage')occ.push([q.x-1.4,0,q.z-1.45,q.x+1.4,3,q.z-.9]);});

    /* ---- mobilier hors machines ---- */
    at(0,0,0);
    for(const s of plan.solids){if(s.tag==='cabinet'||s.tag==='gacha')continue;occ.push([s.x-s.w/2,0,s.z-s.d/2,s.x+s.w/2,s.h,s.z+s.d/2]);
      if(s.tag==='counter'){m.mat({c:[.34,.2,.13],r:.3,t:MAT.wood});m.box(s.x,0,s.z,s.w,s.h-.06,s.d,.03);m.mat(lacquer([.06,.06,.08],.1));m.box(s.x,s.h-.06,s.z,s.w+.12,.06,s.d+.12,.02);m.mat(glow(AM,4.4));m.box(s.x,.1,s.z-s.d/2-.01,s.w-.2,.03,.02,.004);m.box(s.x,s.h-.1,s.z-s.d/2-.02,s.w-.1,.018,.02,.004);
        lights.push({p:[s.x,.5,s.z-1.1],c:AM.map(v=>v*1.6),range:4.4});m.mat(lacquer(DARK));m.box(s.x-1.9,s.h,s.z,.62,.05,.42,.01);m.mat({c:[1,1,1],e:1.6,r:.2,t:MAT.art,l:layer('texte:MERCI !:89,217,210:1.5')});m.panel(s.x-1.9,s.h+.3,s.z-.05,.6,.4,0,-1,.2);m.mat(lacquer(MG));m.lathe(s.x+1.7,s.h,s.z,[[.14,0],[.17,.2],[.15,.32],[.13,.33]],18);
        for(let k=0;k<14;k++)capsule(s.x+1.7+Math.cos(k*2.4)*.08,s.h+.3+(k%3)*.05,s.z+Math.sin(k*2.4)*.08,.05,TONES[k%4]);}
      else if(s.tag==='shelf'){m.mat({c:[.2,.13,.1],r:.4,t:MAT.wood});m.box(s.x,0,s.z+s.d/2-.06,s.w,s.h,.08,.01);for(let y=0;y<=s.h;y+=.75)m.box(s.x,y,s.z,s.w,.05,s.d,.01);for(const x of [-1,-.33,.33,1])m.box(s.x+x*(s.w/2-.04),0,s.z,.06,s.h,s.d,.01);m.mat(glow(WH,4));for(let y=.72;y<=s.h;y+=.75)m.box(s.x,y-.03,s.z-s.d/2+.05,s.w-.2,.015,.02,.002);
        lights.push({p:[s.x-2,1.6,s.z-1.2],c:WH.map(v=>v*2.2),range:5},{p:[s.x+2,1.6,s.z-1.2],c:WH.map(v=>v*2.2),range:5});
        const n=arcade?18:Math.min(24,plan.balls.filter(b=>b.r<.2&&b.z>S-3).length/2);for(let i=0;i<n;i++)put(PLUSH[(i*7+(i/8|0))%4],s.x-s.w/2+.45+(i%8)*(s.w-.9)/7,.05+(i/8|0)*.75,s.z-.08,Math.PI+Math.sin(i*5)*.3,.46);}
      else if(s.tag==='seat'){m.mat({c:[.42,.12,.34],r:.75,t:MAT.fabric});m.box(s.x,.1,s.z,s.w,.34,s.d,.09);const back=s.z>9?1:-1;m.box(s.x,.3,s.z+back*(s.d/2-.14),s.w,.62,.26,.1);for(const x of [-1,0,1])m.box(s.x+x*s.w*.31,.42,s.z-back*.08,s.w*.3,.14,s.d*.66,.06);m.mat(glow(MG,3));m.box(s.x,.05,s.z,s.w-.2,.03,s.d-.1,.004);}
      else if(s.tag==='table'){m.mat(chrome);m.cyl(s.x,0,s.z,.34,.04,22);m.cyl(s.x,.04,s.z,.05,s.h-.08,12);m.mat(lacquer([.08,.07,.12],.1));m.cyl(s.x,s.h-.05,s.z,s.w/2,.05,30,.015);m.mat(glow(CY,3));for(let i=0;i<30;i++){const a=i/30*6.283,b=(i+1)/30*6.283,r=s.w/2+.004;m.tube([s.x+Math.cos(a)*r,s.h-.03,s.z+Math.sin(a)*r],[s.x+Math.cos(b)*r,s.h-.03,s.z+Math.sin(b)*r],.01,5);}
        m.mat({c:[.93,.93,.95],r:.3});for(const [x,z] of [[-.3,.1],[.24,-.2]]){m.lathe(s.x+x,s.h,s.z+z,[[.035,0],[.05,.13],[.046,.135],[.034,.02]],14);}lights.push({p:[s.x,1.5,s.z],c:VI.map(v=>v*1.5),range:4});}
      else{m.mat(lacquer(DARK));m.box(s.x,0,s.z,s.w,s.h,s.d,.04);}
    }
    // porte de sortie
    m.mat(lacquer([.05,.06,.08],.3));m.box(0,0,h/2-.06,2.9,2.7,.12,.03);m.mat({c:[.4,.7,.9],e:.5,r:.08});m.panel(-.66,1.25,h/2-.13,1.2,2.3,0,-1);m.panel(.66,1.25,h/2-.13,1.2,2.3,0,-1);neon(0,2.98,h/2-.12,1.9,.36,0,-1,'SORTIE 出口',[.3,1,.6]);
    if(arcade){ // boule à facettes au-dessus de l'allée centrale
      m.at();m.mat(chrome);m.tube([0,3.75,-7.4],[0,HEIGHT,-7.4],.015,6);movers.push({part:'disco',x:0,z:-7.4,y:3.45,f:0,a:0,b:0,s:0,spin:.35});emitters.push({p:[0,-7.4],y:3.45,c:WH,kind:'disco'});}
    /* ---- pièces mobiles ---- */
    const part=fn=>{const q=new Mesh();fn(q);return q.data();},parts={
      claw:part(q=>{q.mat(chrome);q.tube([0,0,0],[0,.62,0],.012,8);q.mat(lacquer(MG,.2));q.lathe(0,-.12,0,[[.03,0],[.1,.02],[.1,.1],[.04,.14]],18);q.mat({c:STEEL,r:.15,k:1});for(let i=0;i<3;i++){const a=i/3*6.283,c=Math.cos(a),s=Math.sin(a);q.tube([c*.08,-.08,s*.08],[c*.2,-.2,s*.2],.012,6);q.tube([c*.2,-.2,s*.2],[c*.16,-.36,s*.16],.012,6);q.tube([c*.16,-.36,s*.16],[c*.08,-.4,s*.08],.01,6);}}),
      disco:part(q=>{q.mat({c:[.95,.96,1],r:.06,k:1});const U=26,V=14,R=.3;for(let j=0;j<V;j++)for(let i=0;i<U;i++){const P=(a,b)=>[Math.sin(b/V*3.1416)*Math.cos(a/U*6.2832)*R,Math.cos(b/V*3.1416)*R,Math.sin(b/V*3.1416)*Math.sin(a/U*6.2832)*R],n=P(i+.5,j+.5).map(v=>v/R);q.quad(P(i,j+1),P(i+1,j+1),P(i+1,j),P(i,j),n);}})};
    parts.giant=(()=>{const d=parts.claw.slice(),K=2.3;for(let i=0;i<d.length;i+=EN.STRIDE)for(let k=0;k<3;k++)d[i+k]*=K;return d;})();
    const gain=arcade?2.3:2;for(const l of lights)l.c=l.c.map(v=>v*gain);
    return {mesh:m.data(),glass:gl.data(),parts,ambient:arcade?[.085,.07,.13]:[.12,.12,.16],bounce:.95,lights,occluders:occ,screens,art,props,movers,emitters,carpet:[CY,MG],center:[0,1.9,arcade?3:6],size:[W-1,HEIGHT,H-1],origin:[-(W-1)/2,0,-(H-1)/2],
      triangles:m.v.length/EN.STRIDE/3};
  }
  const API=Object.freeze({version:'0.79.0',build,HEIGHT,PLUSH,TONES});
  root.__SOMA_VENUE79_ROOMS__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
