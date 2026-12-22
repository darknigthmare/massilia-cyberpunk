/* SOMA v79 — trousse de décor des lieux ajoutés (spaces-runtime). Un même appel pose ce qui se voit, ce qui arrête le
 * joueur et ce qui fait de l'ombre : l'image et la collision ne peuvent pas diverger. Repère : x vers l'est, z vers le sud,
 * sortie au sud. Module pur, testé dans Node. Lieux, mobilier et machines fictifs. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,EN=root.__SOMA_VENUE79_ENGINE__||(node?require('./venue-engine.js'):null),{Mesh,MAT}=EN,TAU=Math.PI*2;
  const C=Object.freeze({cyan:[.25,.95,.92],magenta:[1,.25,.62],amber:[1,.68,.26],violet:[.55,.36,1],white:[1,.95,.86],green:[.35,1,.6],red:[1,.24,.16],blue:[.3,.55,1],dark:[.06,.065,.08],steel:[.62,.65,.7],stone:[.66,.6,.5],wood:[.42,.26,.16],paper:[.86,.82,.72],ink:[.1,.12,.16],leaf:[.16,.36,.16],terra:[.62,.3,.18]});
  const hash=t=>{let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
  const rng=seed=>{let a=hash(seed);return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};};
  const lacquer=(c,r=.3)=>({c,r}),metal=(c=C.steel,r=.24)=>({c,r,k:1,t:MAT.metal}),glow=(c,e=4,fl=0)=>({c,e,r:.4,l:fl?-1-fl:0}),wood=(c=C.wood,r=.42)=>({c,r,t:MAT.wood}),cloth=c=>({c,r:.8,t:MAT.fabric});

  function kit({w,h,height=4.6,floor='stone',floorColor=null,wall=[.14,.15,.19],ceil=[.05,.05,.065],accent=C.cyan,second=C.amber,ambient=[.12,.12,.15],bounce=.95,light=2,open=false,sky=null,seed='lieu',cell,panels=1}){
    const m=new Mesh(),gl=new Mesh(),W=w-1,H=h-1,solids=[],points=[],people=[],lights=[],occ=[],art=[],parts={},movers=[],emitters=[],r=rng(seed);let X=0,Z=0,F=0;
    const at=(x=0,z=0,f=0)=>{X=x;Z=z;F=f;m.at(x,z,f);gl.at(x,z,f);},world=(x,z)=>[X+Math.cos(F)*x+Math.sin(F)*z,Z-Math.sin(F)*x+Math.cos(F)*z];
    const K={m,gl,W,H,height,C,r,accent,second,at,world,solids,points,people,lights,movers,emitters,parts,MAT};
    const layer=n=>{let i=art.indexOf(n);if(i<0)i=art.push(n)-1;return i;};
    K.lamp=(x,y,z,c,k=1,range=7,soft=.6)=>{const [a,b]=world(x,z);lights.push({p:[a,y,b],c:c.map(v=>v*k*light),range,soft});return K;};
    /* Volume plein : collision, ombre. Dimensions dans le repère local ; les quarts de tour sont exacts. */
    K.stop=(x,z,sw,sh,sd,tag='prop',shade=true)=>{const [a,b]=world(x,z),q=Math.abs(Math.sin(F))>.5,cw=q?sd:sw,cd=q?sw:sd;solids.push({x:a,z:b,w:cw,h:sh,d:cd,tag});if(shade)occ.push([a-cw/2,0,b-cd/2,a+cw/2,sh,b+cd/2]);return K;};
    K.point=(key,x,z,label,o)=>{const [a,b]=world(x,z);points.push({key,x:a,z:b,label,...o});return K;};
    K.person=(key,x,z,yaw,name,role,o)=>{const [a,b]=world(x,z);people.push({key,x:a,z:b,yaw:F+yaw,name,role,...o});return K;};
    K.part=(name,fn)=>{const q=new Mesh();fn(q);parts[name]=q.data();return K;};
    K.image=(x,y,z,sw,sh,name,{e=1.1,f=0,tilt=0,frame=true,c=[1,1,1]}={})=>{const s=Math.sin(f),k=Math.cos(f);if(frame){m.mat(lacquer(C.dark));const [cx,cz]=[x-s*.05,z-k*.05];m.box(cx,y-sh/2-.05,cz,Math.abs(k)>.5?sw+.12:.08,sh+.1,Math.abs(k)>.5?.08:sw+.12,.012);}m.mat({c,e,r:.25,t:MAT.art,l:layer(name)});m.panel(x+s*.004,y,z+k*.004,sw,sh,s,k,tilt);return K;};
    K.neon=(x,y,z,sw,sh,text,c=accent,f=0,k=1.6)=>{K.image(x,y,z,sw,sh,`texte:${text}:${c.map(v=>Math.round(v*255)).join(',')}:${(sw/sh).toFixed(2)}`,{e:3,f});const s=Math.sin(f),q=Math.cos(f);K.lamp(x+s*.7,y,z+q*.7,c,k,6.5);return K;};
    K.tube=(x0,z0,x1,z1,y,c=C.white,k=3)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/2.6));m.mat(lacquer(C.dark));m.box((x0+x1)/2,y+.05,(z0+z1)/2,Math.abs(x1-x0)+.14,.07,Math.abs(z1-z0)+.14,.01);m.mat(glow(c,6));m.tube([x0,y,z0],[x1,y,z1],.034,8);for(let i=0;i<n;i++){const t=(i+.5)/n;K.lamp(x0+(x1-x0)*t,y-.12,z0+(z1-z0)*t,c,k/Math.sqrt(n)*1.3,9.5,.8);}return K;};
    K.line=(pts,c,e=3,rad=.02,seg=5)=>{m.mat(glow(c,e));for(let i=1;i<pts.length;i++)m.tube(pts[i-1],pts[i],rad,seg);return K;};
    K.ring=(x,y,z,R,c,{e=3,rad=.03,n=48,axis='y',a0=0,a1=TAU,sx=1}={})=>{m.mat(glow(c,e));const P=a=>axis==='y'?[x+Math.cos(a)*R*sx,y,z+Math.sin(a)*R]:axis==='z'?[x+Math.cos(a)*R*sx,y+Math.sin(a)*R,z]:[x,y+Math.sin(a)*R,z+Math.cos(a)*R*sx];for(let i=0;i<n;i++)m.tube(P(a0+(a1-a0)*i/n),P(a0+(a1-a0)*(i+1)/n),rad,5);return K;};

    /* ---- coque ---- */
    const FL={stone:{c:[.3,.28,.25],r:.42,t:MAT.floor},lacquer:{c:[.08,.085,.11],r:.14,t:MAT.floor},wood:{c:[.36,.23,.14],r:.36,t:MAT.wood},metal:{c:[.26,.28,.31],r:.4,k:.6,t:MAT.floor},carpet:{c:accent.map(v=>v*.09+.1),r:.95,t:MAT.fabric},white:{c:[.72,.74,.74],r:.24,t:MAT.floor},concrete:{c:[.32,.32,.33],r:.7,t:MAT.floor},void:{c:[.012,.014,.022],r:.08,t:MAT.floor},earth:{c:[.24,.19,.13],r:.95,t:MAT.fabric},water:{c:[.01,.035,.045],r:.04,t:MAT.floor}};
    K.shell=()=>{at();const L=W/2,D=H/2,q=FL[floor];m.mat(floorColor?{...q,c:floorColor}:q);m.quad([-L,0,D],[L,0,D],[L,0,-D],[-L,0,-D],[0,1,0]);
      if(open){m.mat(sky?glow(sky,1):{c:[.004,.006,.012],r:.95});}else m.mat({c:ceil,r:.9,t:MAT.ceiling});m.quad([-L,height,-D],[L,height,-D],[L,height,D],[-L,height,D],[0,-1,0]);
      m.mat(open?sky?glow(sky,.55):{c:[.006,.008,.016],r:.95}:{c:wall,r:.5,t:MAT.wall});
      m.quad([-L,0,-D],[L,0,-D],[L,height,-D],[-L,height,-D],[0,0,1]);m.quad([L,0,D],[-L,0,D],[-L,height,D],[L,height,D],[0,0,-1]);m.quad([-L,0,D],[-L,0,-D],[-L,height,-D],[-L,height,D],[1,0,0]);m.quad([L,0,-D],[L,0,D],[L,height,D],[L,height,-D],[-1,0,0]);
      if(!open){m.mat(lacquer(C.dark));for(const [x,z,a,d] of [[0,-D+.05,W,.1],[0,D-.05,W,.1],[-L+.05,0,.1,H],[L-.05,0,.1,H]])m.box(x,0,z,a,.2,d,.02);
        for(const [x,z,a,d,c] of [[0,-D+.1,W-.6,.04,accent],[-L+.1,0,.04,H-.6,second],[L-.1,0,.04,H-.6,second]]){m.mat(glow(c,2.8));m.box(x,height-.5,z,a,.04,d,0);}
        /* Structure : pilastres, plinthe haute, poutres et dalles lumineuses — le relief que la lumière accroche. */
        const pil={c:wall.map(v=>v*1.25+.02),r:.55},beam={c:ceil.map(v=>v*1.7+.02),r:.6};for(const s of [-1,1]){const nx=Math.max(3,Math.round(W/4.6)),nz=Math.max(3,Math.round(H/4.6));for(let i=0;i<=nx;i++){const x=-L+W*i/nx;if(s>0&&Math.abs(Math.abs(x)-6.4)<1.6||s>0&&Math.abs(x)<2)continue;m.mat(pil);m.box(x,.2,s*(D-.1),.5,height-.72,.2,.03);m.mat(glow(accent,1.6));m.box(x,1.1,s*(D-.205),.05,1.2,.015,0);}for(let i=1;i<nz;i++){m.mat(pil);m.box(s*(L-.1),.2,-D+H*i/nz,.2,height-.72,.5,.03);}
          m.mat({c:wall.map(v=>v*.62),r:.4});m.box(0,.2,s*(D-.03),W,.95,.05,.01);m.box(s*(L-.03),.2,0,.05,.95,H,.01);}
        const nb=Math.max(2,Math.round(H/4.6));for(let i=0;i<=nb;i++){m.mat(beam);m.box(0,height-.34,-D+H*i/nb,W,.34,.36,.02);}for(let i=0;i<nb;i++)for(const x of [-W*.3,0,W*.3]){m.mat(lacquer(C.dark));m.box(x,height-.1,-D+H*(i+.5)/nb,W*.17,.08,1.3,.01);m.mat(glow(C.white,panels));m.box(x,height-.115,-D+H*(i+.5)/nb,W*.16,.02,1.15,0);if(i%2===0)K.lamp(x,height-.7,-D+H*(i+.5)/nb,C.white,1.5*panels,8.5,1);}
        const n=Math.max(2,Math.round(W/7));for(let i=0;i<n;i++)K.lamp(-L+W*(i+.5)/n,height-.6,-D+.7,accent,1.3,6.5);const e=Math.max(2,Math.round(H/7));for(let i=0;i<e;i++)for(const s of [-1,1])K.lamp(s*(L-.7),height-.6,-D+H*(i+.5)/e,second,1,6.5);}
      return K;};
    /* Porte de sortie : au milieu du mur sud, avec son point d'usage. */
    K.exit=(label,text='SORTIE',c=C.green)=>{at(0,H/2,Math.PI);m.mat(lacquer(C.dark));m.box(0,0,.06,2.9,2.7,.12,.03);m.mat({c:[.4,.7,.9],e:.4,r:.08});m.panel(-.66,1.25,.13,1.2,2.3,0,1);m.panel(.66,1.25,.13,1.2,2.3,0,1);at();K.neon(0,2.98,H/2-.13,1.9,.34,text,c,Math.PI,1);K.point('exit',0,H/2-1.7,label);return K;};
    K.lift=(x,z,f,label,key='lift')=>{at(x,z,f);m.mat(metal([.5,.53,.58],.3));m.box(0,0,0,2.4,2.8,.5,.03);m.mat(metal([.72,.74,.78],.2));m.box(-.52,.05,.27,1,2.3,.05,.01);m.box(.52,.05,.27,1,2.3,.05,.01);m.mat(glow(accent,4));m.box(0,2.5,.27,1.4,.09,.03,.004);m.box(1.02,1.2,.27,.06,.22,.02,.004);K.lamp(0,2.3,1,accent,1.4,5);K.stop(0,0,2.4,2.8,.5,'lift');K.point(key,0,1.5,label);at();return K;};

    /* ---- mobilier : origine au centre, face vers +z local ---- */
    const box=(mt,...a)=>{m.mat(mt);m.box(...a);};
    const F_={
      counter(w=5){box(wood([.3,.2,.14]),0,0,0,w,1,.9,.03);box(lacquer([.08,.08,.1],.12),0,1,0,w+.12,.06,1.02,.02);box(glow(accent,4),0,.1,.46,w-.2,.03,.02,.004);box(lacquer(C.dark),-w*.3,1.06,-.1,.6,.36,.05,.01);m.mat({c:accent,e:1.4,r:.3});m.panel(-w*.3,1.25,-.07,.5,.28,0,-1);K.stop(0,0,w,1.06,1);K.lamp(0,.5,1,accent,.7,4);},
      desk(){box(wood(),0,.7,0,1.7,.05,.8,.015);for(const x of [-.75,.75])box(metal(),x,0,0,.05,.7,.7,.01);box(lacquer(C.dark),.2,.75,-.2,.7,.42,.04,.01);m.mat({c:accent,e:1.2,r:.3});m.panel(.2,.97,-.17,.62,.34,0,1);box(cloth([.18,.2,.24]),0,.42,.85,.5,.07,.5,.03);box(cloth([.18,.2,.24]),0,.5,1.08,.5,.55,.07,.03);m.mat(metal());m.cyl(0,0,.85,.04,.42,8);K.stop(0,.1,1.7,.8,1);K.lamp(.2,1.2,.5,accent,.5,3);},
      shelf(w=3,h=2.4){box(wood([.26,.17,.12]),0,0,-.2,w,h,.05,.01);for(let y=.1;y<h;y+=.55)box(wood([.26,.17,.12]),0,y,0,w,.04,.42,.008);for(const s of [-1,1])box(wood([.26,.17,.12]),s*w/2,0,0,.05,h,.42,.01);for(let y=.14;y<h-.3;y+=.55)for(let x=-w/2+.12;x<w/2-.12;){const a=.04+r()*.05,b=.24+r()*.16;if(r()<.86)box(lacquer([[.5,.2,.14],[.14,.28,.34],[.62,.5,.28],[.2,.2,.24],[.66,.62,.54]][r()*5|0],.6),x,y,.02,a,b,.24,.006);x+=a+.012;}K.stop(0,0,w,h,.5);},
      rack(c=accent){box(lacquer([.05,.055,.07],.35),0,0,0,.9,2.2,.9,.02);for(let i=0;i<9;i++){box(metal([.2,.22,.25],.4),0,.16+i*.22,.45,.8,.17,.02,.006);for(let k=0;k<4;k++)if(r()<.7)box(glow([c,C.green,C.amber][r()*3|0],3.4,1+(r()*7|0)),-.3+k*.09,.23+i*.22,.464,.03,.02,.008,0);}box(glow(c,3),.42,.1,.455,.02,2,.012,0);K.stop(0,0,.9,2.2,.9);K.lamp(0,1.2,.9,c,.45,3);},
      locker(n=4){for(let i=0;i<n;i++){box(metal([.3,.36,.4],.5),(i-(n-1)/2)*.62,0,0,.58,2,.5,.015);box(lacquer(C.dark),(i-(n-1)/2)*.62+.2,1,.255,.03,.18,.02,.004);}K.stop(0,0,n*.62,2,.5);},
      bench(w=2.2){box(wood(),0,.42,0,w,.06,.46,.015);for(const s of [-1,1])box(metal(),s*(w/2-.2),0,0,.06,.42,.4,.01);K.stop(0,0,w,.5,.5,'prop',false);},
      sofa(w=2.6,c=[.32,.16,.22]){box(cloth(c),0,.1,0,w,.34,.95,.08);box(cloth(c),0,.4,-.38,w,.5,.24,.09);for(const s of [-1,1])box(cloth(c),s*(w/2-.1),.1,0,.22,.55,.95,.07);K.stop(0,0,w,.85,1);},
      table(d=1.2,c=null){m.mat(metal());m.cyl(0,0,0,.3,.04,20);m.cyl(0,.04,0,.045,.68,10);m.mat(c?lacquer(c,.2):wood());m.cyl(0,.72,0,d/2,.05,28,.015);K.stop(0,0,d*.8,.78,d*.8,'prop',false);},
      chair(c=[.24,.27,.32]){box(cloth(c),0,.42,0,.46,.07,.46,.03);box(cloth(c),0,.5,-.2,.46,.5,.06,.03);m.mat(metal());for(const x of [-.19,.19])for(const z of [-.19,.19])m.tube([x,0,z],[x,.42,z],.014,6);K.stop(0,0,.46,.9,.46,'prop',false);},
      bed(c=accent){box(metal([.4,.42,.46],.4),0,.12,0,1.1,.22,2.1,.03);box(cloth([.74,.72,.68]),0,.34,0,1.02,.18,2,.07);box(cloth(c.map(v=>v*.4+.05)),0,.5,.3,1.06,.06,1.4,.03);box(cloth([.86,.85,.82]),0,.5,-.75,.7,.12,.4,.05);K.stop(0,0,1.1,.6,2.1);},
      medbed(){F_.bed(C.cyan);m.mat(metal());m.tube([-.7,0,-.8],[-.7,2,-.8],.02,8);box(lacquer(C.dark),-.7,1.5,-.76,.5,.36,.05,.01);m.mat({c:C.green,e:1.3,r:.3});m.panel(-.7,1.68,-.72,.44,.28,0,1);K.lamp(-.4,1.6,-.3,C.white,.9,4);},
      plant(h=1.5){m.mat({c:C.terra,r:.8});m.lathe(0,0,0,[[.2,0],[.27,.42],[.29,.46],[.24,.46]],16);for(let i=0;i<16;i++){const a=i*2.4,l=h*(.5+r()*.5),k=.18+r()*.4;m.mat({c:[.1+r()*.1,.26+r()*.2,.1],r:.6});const p=[Math.cos(a)*k,.46+l*.8,Math.sin(a)*k],q=[Math.cos(a)*k*1.7,.46+l*.62,Math.sin(a)*k*1.7];m.tube([0,.45,0],p,.012,5);m.panel((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,.13,.42,Math.cos(a+1.2),Math.sin(a+1.2),.8);m.panel(p[0],p[1],p[2],.12,.36,Math.cos(a),Math.sin(a),1);}K.stop(0,0,.5,.9,.5,'prop',false);},
      tree(h=3.4){box({c:[.3,.28,.26],r:.8},0,0,0,1.5,.5,1.5,.05);m.mat({c:[.2,.13,.08],r:.9,t:MAT.wood});m.tube([0,.5,0],[.1,h*.6,.05],.09,9);for(let i=0;i<34;i++){const a=i*2.4,b=r(),R=.35+.9*Math.sqrt(b),y=h*(.62+.4*r()*(1-b*.4));m.mat({c:[.12+r()*.12,.28+r()*.2,.12],r:.65});m.panel(Math.cos(a)*R,y,Math.sin(a)*R,.5,.5,Math.cos(a),Math.sin(a),.4+r());m.panel(Math.cos(a)*R*.7,y+.2,Math.sin(a)*R*.7,.5,.5,Math.cos(a+1.5),Math.sin(a+1.5),.3+r());}K.stop(0,0,1.5,1,1.5);},
      crate(s=1,c=null){const q=c||[[.45,.3,.18],[.2,.34,.36],[.5,.24,.14],[.3,.32,.34]][r()*4|0];box(c?metal(q,.5):wood(q),0,0,0,s,s*.9,s,.02);box(metal(),0,s*.42,0,s+.02,.05,s+.02,.006);K.stop(0,0,s,s*.9,s);},
      container(c=[.55,.22,.14]){box({c,r:.55},0,.1,0,2.4,2.5,6,.03);for(let i=0;i<19;i++)for(const s of [-1,1])box({c:c.map(v=>v*.8),r:.6},s*1.21,.25,-2.8+i*.31,.05,2.2,.14,.01);box(metal(),-.3,.3,3.02,.05,2.1,.04,.006);box(metal(),.3,.3,3.02,.05,2.1,.04,.006);K.stop(0,0,2.45,2.6,6.05);},
      pillar(h=height,c=C.stone){box({c,r:.7},0,0,0,.9,.4,.9,.04);m.mat({c,r:.65});m.lathe(0,.4,0,[[.34,0],[.36,.1],[.3,.2],[.28,h-1],[.34,h-.8],[.42,h-.6]],22);K.stop(0,0,.8,h,.8);},
      console(c=accent){box(lacquer(C.dark),0,0,0,1.5,.9,.6,.04);m.mat(lacquer([.12,.13,.16]));m.panel(0,1.02,.05,1.4,.5,0,1,1);for(let i=0;i<14;i++)box(glow([c,C.amber,C.red,C.white][r()*4|0],2.6,1+(r()*6|0)),-.6+(i%7)*.2,.93+(i/7|0)*.06,.18-(i/7|0)*.18,.07,.02,.05,.004);m.mat({c,e:1.3,r:.3});m.panel(0,1.5,-.2,1.3,.62,0,1);box(lacquer(C.dark),0,1.16,-.26,1.42,.72,.05,.012);K.stop(0,0,1.5,1.2,.7);K.lamp(0,1.5,.6,c,.9,4);},
      machine(c=C.amber){box({c:[.2,.24,.27],r:.5},0,0,0,2.2,1.1,1.3,.05);box({c:c.map(v=>v*.6),r:.4},-.5,1.1,0,.9,.9,1,.05);m.mat(metal());m.tube([.2,1.1,0],[.2,2.1,0],.07,10);m.tube([.2,2.05,0],[.9,2.05,0],.06,10);m.cyl(.85,1.2,0,.12,.8,14);box(glow(c,4),.4,.85,.66,.8,.05,.02,.004);box(glow(C.red,4,3),-.9,2,0,.1,.1,.1,.02);K.stop(0,0,2.2,2,1.3);K.lamp(.4,1.5,.9,c,.8,4);},
      tank(c=C.cyan,h=2.6){m.mat(metal([.3,.33,.36],.35));m.cyl(0,0,0,.75,.3,26);m.cyl(0,h-.3,0,.75,.3,26);m.mat({c:c.map(v=>v*.5),e:.9,r:.2});m.lathe(0,.3,0,[[.6,0],[.6,h-.6]],26);gl.mat({c:[.7,.9,1],r:.05});gl.lathe(0,.3,0,[[.68,0],[.68,h-.6]],26);K.stop(0,0,1.4,h,1.4);K.lamp(1,1.4,1,c,1.3,5);},
      statue(c=C.stone){box({c,r:.6},0,0,0,.9,.9,.9,.03);m.mat({c,r:.55});m.lathe(0,.9,0,[[.3,0],[.26,.5],[.2,.9],[.3,1.15],[.26,1.35],[.08,1.42]],18);m.lathe(0,2.34,0,[[.02,0],[.13,.08],[.15,.2],[.1,.32],[0,.36]],16);K.stop(0,0,.9,2.6,.9);},
      capsule(c=C.magenta){m.mat(lacquer([.8,.82,.84],.2));m.lathe(0,0,0,[[.75,0],[.8,.2],[.72,.35]],26);m.mat(metal());m.lathe(0,2.35,0,[[.72,0],[.6,.25],[.1,.34]],26);gl.mat({c:[.7,.9,1],r:.04});gl.lathe(0,.35,0,[[.7,0],[.7,2]],26);K.ring(0,.37,0,.66,c,{e:5,rad:.025,n:30});K.ring(0,2.33,0,.66,c,{e:5,rad:.025,n:30});K.stop(0,0,1.5,2.6,1.5);K.lamp(0,1.4,0,c,1.6,4.5);},
      pallet(){box(wood([.5,.36,.22],.7),0,0,0,1.2,.13,1,.01);const n=2+(r()*3|0);for(let i=0;i<n;i++)box({c:[[.6,.45,.28],[.3,.4,.42],[.55,.52,.45]][r()*3|0],r:.8},(r()-.5)*.1,.13+i*.36,(r()-.5)*.1,1.05,.34,.85,.02);K.stop(0,0,1.2,.13+n*.36,1);},
      rail(w=4){m.mat(metal());for(let x=-w/2;x<=w/2+.01;x+=w/Math.max(1,Math.round(w/1.4)))m.tube([x,0,0],[x,1.05,0],.02,7);for(const y of [.55,1.05])m.tube([-w/2,y,0],[w/2,y,0],y>1?.028:.014,7);K.stop(0,0,w,1.1,.15,'prop',false);},
      stairs(w=2,n=8){for(let i=0;i<n;i++)box({c:[.34,.33,.32],r:.7},0,0,-i*.3,w,(i+1)*.19,.31,.008);K.stop(0,-(n-1)*.15,w,n*.19,n*.3);},
      pipes(w=4,y=3.4){m.mat(metal([.42,.3,.2],.4));m.tube([-w/2,y,0],[w/2,y,0],.12,12);m.mat(metal());m.tube([-w/2,y-.3,.05],[w/2,y-.3,.05],.07,10);for(let x=-w/2+.4;x<w/2;x+=1.3)m.box(x,y-.42,0,.05,.6,.3,.006);},
      screen(w=3.2,h=1.8,img){box(lacquer(C.dark),0,1.1,0,w+.16,h+.16,.1,.02);if(img)K.image(0,1.18+h/2,.06,w,h,img,{frame:false,e:1.3});else{m.mat({c:accent.map(v=>v*.5),e:1.2,r:.3});m.panel(0,1.18+h/2,.06,w,h,0,1);}K.lamp(0,1.8,1,accent,1.1,5);},
      board(w=2.4,h=1.4,img){K.image(0,1.7,0,w,h,img||'texte:AVIS:255,190,90:1.7',{e:.8});},
      bollard(){m.mat(metal([.2,.2,.22],.5));m.lathe(0,0,0,[[.24,0],[.2,.1],[.16,.5],[.26,.62],[.24,.74],[0,.78]],18);K.stop(0,0,.5,.8,.5,'prop',false);},
      cell(){for(const s of [-1,1])box({c:C.stone.map(v=>v*.7),r:.85,t:MAT.wall},s*1.5,0,-1.4,.24,3,2.8,.02);m.mat(metal([.3,.3,.32],.45));for(let x=-1.3;x<=1.31;x+=.2)if(Math.abs(x)>.42||x<-.3)m.tube([x,0,0],[x,2.8,0],.022,7);box(metal([.3,.3,.32],.45),0,2.8,0,3,.1,.1,.01);F_bed(0,-2);for(const s of [-1,1]){K.stop(s*1.5,-1.4,.24,3,2.8);}K.stop(-.85,0,1,2.8,.12,'prop',false);K.lamp(0,2.4,-1.4,C.amber,.9,4);},
      press(){F_.machine(C.red);},
      stage(w=9,d=4){box(wood([.22,.13,.1]),0,0,0,w,.5,d,.03);box(glow(C.amber,3),0,.44,d/2+.01,w-.4,.03,.02,.004);K.stop(0,0,w,.5,d);for(const s of [-1,1]){for(let i=0;i<7;i++)box(cloth([.42,.05,.09]),s*(w/2-.2-i*.09),.5,-d/2+.4+(i%2)*.1,.14,height-.9,.12,.04);}for(let i=0;i<4;i++)K.lamp(-w/2+w*(i+.5)/4,height-.7,d*.4,[C.white,C.amber,C.magenta,C.white][i],2.6,8);},
      seats(n=8){for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.62;box(cloth([.4,.08,.12]),x,.36,0,.54,.12,.5,.05);box(cloth([.4,.08,.12]),x,.46,-.24,.54,.6,.12,.05);}K.stop(0,0,n*.62,.95,.7);}
    };
    const F_bed=(x,z)=>{const o=[X,Z,F],[a,b]=world(x,z);at(a,b,F+Math.PI/2);F_.bed();at(...o);};
    K.put=(name,x,z,f=0,...a)=>{if(!F_[name])throw Error('Meuble inconnu : '+name);at(x,z,f*Math.PI/2);F_[name](...a);at();return K;};
    K.furniture=F_;
    K.finish=(o={})=>{at();if(!art.length)layer('texte:MASSILIA:89,217,210:4');return {w,h,spawn:o.spawn||{x:0,z:h/2-4,yaw:Math.PI},solids,points,people,accent,packs:o.packs||(people.length?['people','weapons','beasts']:[]),heads:o.heads,sound:o.sound,exposure:o.exposure,haze:o.haze,movers:o.movers,crew:o.crew,sparks:o.sparks,
      room:{mesh:m.data(),glass:gl.data(),parts,ambient,bounce,lights,occluders:occ,screens:[],art,props:{},movers,emitters,carpet:[accent,second],center:o.center||[0,1.9,0],size:[W,height,H],origin:[-W/2,0,-H/2],...(cell?{cell}:{}),triangles:m.v.length/EN.STRIDE/3}};};
    return K;
  }
  const API=Object.freeze({version:'0.79.0',C,kit,lacquer,metal,glow,wood,cloth,rng,hash});
  root.__SOMA_SPACES79_KIT__=API;if(node)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
