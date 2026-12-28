/* SOMA v79 — mobilier des anciens lieux (hors ville réelle) : les volumes simples du jeu gardent collisions et
 * interactions, seule leur image est remplacée par des modèles de `city-furniture.s79`.
 * 1. `prefab` est enveloppé : chaque pose réussie laisse {type, place, empreinte exacte de ses triangles} ;
 * 2. au moment d'afficher un lieu, ces empreintes sont cherchées dans `zone.static` : un triangle n'est retiré que si toute
 *    la suite de sommets est identique, un mur ou un sol ne peut donc pas partir avec un meuble ;
 * 3. les volumes sans nom (comptoirs, baies, abris, portes…) sont reconnus par leurs dimensions exactes (RULES).
 * Rien n'est écrit dans le lieu ni dans la sauvegarde ; sans le paquet, l'ancien visuel reste. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,clamp=(v,a,b)=>v<a?a:v>b?b:v,F32=new Float32Array(1),U32=new Uint32Array(F32.buffer),PI=Math.PI;

  /* ---- empreintes ---- */
  function digest(a,o,n){let h=2166136261;for(let i=0;i<n;i++){F32[0]=a[o+i];h=Math.imul(h^U32[0],16777619);h^=h>>>13;}return h>>>0;}
  const RUN=27,front=(a,o)=>digest(a,o,RUN);

  /* ---- volumes d'origine relus dans la géométrie : boîte (12 triangles), cylindre (3 par pan) ou triangle isolé ---- */
  const close=(a,b)=>Math.abs(a-b)<2e-3;
  function solids(a,drop){const n=a.length/27,out=[],L=(i,j)=>Math.hypot(a[i]-a[j],a[i+1]-a[j+1],a[i+2]-a[j+2]);
    for(let t=0;t<n;){if(drop[t]){t++;continue;}const o=t*27;let k=0;
      if(t+12<=n){const q=s=>o+s*54+3,op=(i,j)=>close(a[i],-a[j])&&close(a[i+1],-a[j+1])&&close(a[i+2],-a[j+2]),f=q(0),r=q(2),u=q(4);
        if(op(f,q(1))&&op(r,q(3))&&op(u,q(5))&&close(Math.hypot(a[f],a[f+1],a[f+2]),1)&&a[u+1]>.999&&Math.abs(a[f]*a[r]+a[f+2]*a[r+2])<1e-3){const b=o+54;
          out.push({k:'b',t,n:12,x:(a[o]+a[o+18]+a[b]+a[b+18])/4,y:Math.min(a[o+1],a[o+19]),z:(a[o+2]+a[o+20]+a[b+2]+a[b+20])/4,w:L(o,o+9),h:L(o+9,o+18),d:L(o+9,b),r:Math.atan2(a[f],a[f+2]),c:[a[o+6]/1.055,a[o+7]/1.055,a[o+8]/1.055]});k=12;}}
      if(!k){let m=0;while(t+m+3<=n){const q=o+m*27;if(!(Math.abs(a[q+4])<1e-3&&close(a[q+3],a[q+30])&&a[q+58]>.99&&close(a[q+54],a[o+54])&&close(a[q+56],a[o+56])&&close(a[q+55],a[o+55])))break;m+=3;}
        if(m>=15){out.push({k:'c',t,n:m,x:a[o+54],y:a[o+19],z:a[o+56],r:0,w:2*Math.hypot(a[o]-a[o+54],a[o+2]-a[o+56]),h:a[o+1]-a[o+19],d:0,c:[a[o+6],a[o+7],a[o+8]]});k=m;}}
      if(!k){out.push({k:'t',t,n:1,x:(a[o]+a[o+9]+a[o+18])/3,y:Math.min(a[o+1],a[o+10],a[o+19]),z:(a[o+2]+a[o+11]+a[o+20])/3,w:0,h:0,d:0,r:0});k=1;}
      t+=k;}
    return out;}

  /* ---- poses de `prefab` ----
   * turn 0 : le volume d'origine ignore l'orientation (boîte droite) ; la façade regarde alors le côté dégagé.
   * sy : hauteur quand le jeu ne met pas l'altitude à l'échelle. Un type absent garde son visuel. */
  const PREFAB=Object.freeze({
    lamp:{m:'lamp',turn:1},pipe:{m:'pipe'},sign:{m:'sign',turn:1},crate:{m:['crate','crateB'],turn:2},workshop:{m:'crateB',turn:2},antenna:{m:'antenna',turn:1},console:{m:'console',turn:1},bin:{m:'bin',turn:0},bench:{m:'bench',turn:1},charger:{m:'charger',turn:1},archive:{m:'archive',turn:0},pallet:{m:'pallet'},
    chair:{m:'chair',turn:3,sy:s=>(.5+.15*s)/.65},trafficLight:{m:'trafficLight',turn:1},locker:{m:['locker','lockerB'],turn:0},barrier:{m:'barrier',turn:1},planter:{m:'planter',turn:0},table:{m:'table',sy:s=>(.9+.18*s)/1.08},deliveryLocker:{m:'deliveryLocker',turn:1},busStop:{m:'busStop',turn:1},parkingMeter:{m:'parkingMeter',turn:1},
    projector:{m:'projector'},tree:{m:'tree',turn:2},server:{m:'server'},hydrant:{m:'hydrant',turn:1},grille:{m:'grille',turn:1},vending:{m:'vending',turn:1},bikeRack:{m:'bikeRack',turn:1},consent:{m:'consent',turn:0},shrine:{m:'shrine',turn:0},bollard:{m:'bollard',turn:1},rock:{m:'rock',turn:2},mailbox:{m:'mailbox',turn:1},
    streetKiosk:{m:'streetKiosk',turn:1},toolCart:{m:'toolCart',turn:1},netRack:{m:'netRack',turn:1},clinic:{m:'clinic',sy:s=>(.55+.5*s)/1.05},mooringWinch:{m:'mooringWinch',turn:1},fuelPump:{m:'fuelPump',turn:1},market:{m:'market'},bodypod:{m:'bodypod',turn:0},sirenMast:{m:'sirenMast',turn:1},coldCrate:{m:'coldCrate',turn:1},
    compressor:{m:'compressor',turn:1},drumRack:{m:'drumRack',turn:1},bed:{m:'bed',sy:s=>(.35+.35*s)/.7},container:{m:'container',turn:1},forklift:{m:'forklift'},fountain:{m:'fountain'},crane:{m:'crane'},boat:{m:'boat'}});
  const hash=(x,z)=>{const v=Math.sin(x*12.9898+z*78.233)*43758.5453;return v-Math.floor(v);};

  /* ---- volumes sans nom ----
   * d : [largeur, hauteur, profondeur], y : altitude de la base, g : [côtés, dessus, dessous, avant-arrière] marge où les petites pièces
   * voisines dans la géométrie (plateau, voyants, dossier) partent avec le volume. out(p) : modèles [nom, x, y, z, sx, sy, sz, tour] dans son repère. */
  const span=(W,step)=>{const n=Math.max(1,Math.round(W/step));return Array.from({length:n},(_,i)=>[(i+.5)/n*W-W/2,W/n/step]);};
  const row=(m,W,step,y,sy,sz,z=0,turn=0)=>span(W,step).map(([x,s])=>[m,x,y,z,s,sy,sz,turn]);
  /* Meuble long : le côté le plus grand porte les modules ; profond : deux rangées dos à dos. */
  function block(m,p,step,H,D,deep=1.5*D){const flip=p.d>p.w*1.15,W=flip?p.d:p.w,E=flip?p.w:p.d,y=-p.y,sy=(p.y+p.h)/H,q=E>deep?[[-E/4,0,E/2],[E/4,PI,E/2]]:[[0,0,E]],o=[];
    for(const [z,t,e] of q)for(const [x,s] of span(W,step))o.push(flip?[m,-z,y,x,s,sy,e/D,t+PI/2,1]:[m,x,y,z,s,sy,e/D,t,1]);return o;}
  const bar=p=>[...block('counter',p,2,1.19,1),...(p.w>p.d?span(p.w,4.5).filter((_,i)=>i%2===0).map(([x])=>['till',x,p.h,p.d>1.5?-p.d/4:0,1,1,1,0]):[])];
  const RULES=[
    {k:'baie',d:[2.2,3.45,4.4],g:[.2,.3,.1,.2],out:p=>span(p.d,1.1).map(([z,s])=>['bay',0,-p.y,z,1,(p.y+p.h)/3.45,s,0])},
    {k:'abri',d:[4.2,1.15,0],out:p=>row('cover',p.w,2,-p.y,(p.y+p.h)/1.2,p.d/1.6)},{k:'abri',d:[3.6,1.25,0],out:p=>row('cover',p.w,2,-p.y,(p.y+p.h)/1.2,p.d/1.6)},{k:'abri',d:[5.2,1.25,0],out:p=>row('cover',p.w,2,-p.y,(p.y+p.h)/1.2,p.d/1.6)},{k:'abri',d:[4.8,.9,1.4],out:p=>row('cover',p.w,2,-p.y,(p.y+p.h)/1.2,p.d/1.6)},
    {k:'garde-corps',d:[5,1.05,.12],swap:1,out:p=>row('rail',p.w,2.5,-p.y,(p.y+p.h)/1.06,1)},{k:'garde-corps',d:[.08,1.05,.8],swap:1,out:p=>[['railEnd',0,-p.y,0,1,(p.y+p.h)/1.06,1,PI/2]]},
    {k:'plaque',d:[.92,1.42,.12],swap:1,face:1,g:[.1,.1,.1,.35],out:p=>[['plaque',0,0,0,1,1,1,0]]},{k:'plaque',d:[1.15,1.9,.12],swap:1,face:1,g:[.1,.1,.1,.35],out:p=>[['plaque',0,0,0,1.25,1.34,1.1,0]]},
    {k:'écran mural',d:[2.7,1.45,.08],swap:1,face:1,g:[.05,.05,.05,.12],out:p=>[['wallScreen',0,0,0,1.35,1.2,1,0]]},{k:'écran mural',d:[4.4,1.2,.08],swap:1,face:1,g:[.05,.05,.05,.15],out:p=>row('wallScreen',p.w,2.2,0,1,1)},
    {k:'écran mural',d:[.8,.45,.08],swap:1,face:1,g:[.05,.05,.05,.1],out:p=>[['wallScreen',0,0,0,.4,.375,.7,0]]},
    {k:'écran mural',d:[.65,.72,.06],swap:1,face:1,g:[.05,.05,.05,.1],out:p=>[['wallScreen',0,0,0,.33,.6,.7,0]]},
    {k:'console murale',d:[3,.62,.42],swap:1,g:[.12,.02,.35,.12],out:p=>row('counterBox',p.w,1,-p.y,p.y+p.h,.5)},
    {k:'pont élévateur',d:[4.5,.15,6],g:[.6,2.8,.1,.6],out:()=>[['lift',0,0,0,1,1,1,0]]},
    {k:'banquette',d:[1.35,.6,.9],g:[.3,.9,.25,.35],back:1,out:()=>[['sofa',0,-.2,0,1,1,1,0]]},{k:'banquette',d:[1.35,.7,1.25],g:[.05,.3,.2,.1],out:()=>[['sofa',0,-.2,0,1,.95,1.25,PI]]},{k:'banquette',d:[1.25,.42,1.1],g:[.2,.9,.05,.3],back:1,out:()=>[['sofa',0,0,0,.92,1,1.1,0]]},
    {k:'table ronde',c:[1.48,.1],g:[.05,.4,.95,.05],out:p=>[['roundTable',0,-p.y,0,p.w/1.1,(p.y+p.h)/.75,p.w/1.1,0]]},
    {k:'table',d:[3.25,.12,1.6],g:[.1,.3,1.1,.1],out:p=>row('bigTable',p.w,2,-p.y,(p.y+p.h),.85)},{k:'table',d:[6,1,2.5],g:[.1,.5,.3,.1],out:p=>row('bigTable',p.w,2,-p.y,1.1,1.25)},
    {k:'établi',d:[8,1.05,3],g:[.1,.6,.3,.1],out:p=>block('workbench',p,2.6,1.07,1.25)},
    {k:'baie d’atelier',d:[1.65,2.5,1.05],g:[.05,.1,.1,.3],out:p=>row('server',p.w,.85,-p.y,1.1,1.25).map(q=>(q[4]*=.77,q))},{k:'baie',d:[1,2.3,4.4],g:[.1,.3,.2,.1],out:p=>span(p.d,1.1).map(([z,s])=>['bay',0,-p.y,z,.48,(p.y+p.h)/3.45,s,0])},
    {k:'couchette',d:[5.4,.55,2.45],g:[.1,.4,.15,.1],out:p=>span(p.w,1.8).map(([x])=>['bed',x,-p.y,0,1.18,1,1.5,-PI/2])},{k:'armoire',d:[2,2.4,1.2],out:p=>[['wardrobe',0,-p.y,0,1,1,1,0]]},
    {k:'réglette',d:[2.2,.09,.35],swap:1,out:()=>[['ceilingLight',0,0,0,1,1,1,0]]},
    {k:'gondole',d:[2.1,2.6,4],g:[.2,.2,.1,.2],out:p=>[-.53,.53].flatMap(x=>[-1,1].map(z=>['shelf',x,-p.y,z,1,1,.94,PI/2]))},{k:'râtelier',d:[.2,1.5,4],g:[.6,.1,.1,.1],out:p=>[-1,1].map(z=>['shelf',0,-p.y,z,1,1,.72,PI/2])},
    {k:'rayonnage',d:[3.8,.18,4.7],g:[.3,3.3,.1,.3],out:p=>[-.95,.95].flatMap(x=>[-1.17,1.17].map(z=>['rack',x,-p.y,z,1.22,1.06,1.5,x<0?PI/2:-PI/2]))},
    {k:'paillasse',d:[7,.85,2.2],g:[.1,.8,.1,.1],out:p=>row('labbench',p.w,2.3,-p.y,1,1.08)},{k:'pupitre',d:[7,1.05,2.1],g:[.1,.3,.1,.05],face:1,out:p=>[...row('console',p.w,1.4,-p.y,1,1.15,-.5),...row('counterBox',p.w,1.4,-p.y,.9,.9,.55).map(q=>(q[4]*=1.4,q))]},
    {k:'comptoir',d:[15,1.1,2.4],swap:1,g:[.15,.7,.36,.25],out:bar},{k:'comptoir',d:[13,1.1,2.2],swap:1,g:[.15,.7,.36,.25],out:bar},
    {k:'machine',d:[4,1.6,3],g:[.1,.8,.1,.1],out:p=>row('compressor',p.d,1.5,-p.y,1.15,1.5).map(q=>['compressor',0,q[2],q[1],1.75,1.15,1.6,q[1]<0?0:PI])},{k:'machine',d:[5,1.6,3.5],g:[.1,.8,.1,.1],out:p=>[-1.1,1.1].flatMap(z=>[-1.25,1.25].map(x=>['compressor',x,-p.y,z,1.1,1.1,1.4,z<0?0:PI]))},{k:'machine',d:[3.2,1.3,2.4],out:p=>[-.62,.62].map(z=>['compressor',0,-p.y,z,1.42,.9,1.25,z<0?0:PI])},
    {k:'caisse isotherme',d:[1.8,1,1.15],g:[.05,.2,.05,.05],out:p=>[['coldCrate',0,-p.y,0,1.15,1.05,1,0]]},{k:'borne',d:[1.25,.35,1],g:[.05,1.7,.06,.05],face:1,out:p=>[['consent',0,-p.y,0,1,1,1,0]]},
    {k:'caisse technique',d:[.62,.46,.58],g:[.12,1.3,.1,.75],out:p=>[['crateB',0,-p.y,0,.58,.6,.54,0]]},{k:'caisse technique',d:[.58,.5,.55],out:p=>[['crateB',0,0,0,.48,.46,.46,0]]},{k:'caisse technique',d:[.9,.76,.68],g:[.02,.3,.4,.05],out:p=>[['toolCart',0,-p.y,0,.86,1.1,1,0]]},{k:'caisse technique',d:[.72,.52,.72],out:p=>[['crateB',0,0,0,.6,.48,.6,0]]},
    {k:'caisse technique',d:[.78,.82,.58],g:[.02,.3,.45,.05],out:p=>[['toolCart',0,-p.y,0,.76,1.1,.9,0]]},
    {k:'écran mural',d:[2.8,.9,.1],swap:1,face:1,out:p=>row('wallScreen',p.w,1.4,0,.75,1).map(q=>(q[4]*=.7,q))},{k:'écran mural',d:[3.7,1.4,.15],swap:1,face:1,g:[.05,.05,.05,.12],out:p=>row('wallScreen',p.w,1.85,0,1.16,1.2).map(q=>(q[4]*=.925,q))},
    {k:'baie d’atelier',d:[2.2,3,1.2],g:[.05,.1,.1,.3],out:p=>row('server',p.w,1.1,-p.y,1.28,1.4)},{k:'baie d’atelier',d:[1.8,3,1],g:[.05,.1,.1,.3],out:p=>row('server',p.w,.9,-p.y,1.26,1.2).map(q=>(q[4]*=.82,q))},
    {k:'fauteuil de soins',c:[3.1,1.4],g:[.05,.4,.1,.05],out:p=>[['clinic',0,-p.y,0,1.3,1.15,1.3,.5]]},{k:'cuve',c:[.56,1.7],g:[.05,.1,.05,.05],out:p=>[['tank',0,0,0,1,1,1,0]]},{k:'caisson',c:[1.14,1.65],g:[.1,.4,.15,.1],out:p=>[['bodypod',0,-p.y,0,1,.88,1,0]]},{k:'borne',c:[1.56,.18],g:[.05,1.7,.05,.05],out:p=>[['parkingMeter',0,-p.y,0,1.15,1.08,1.15,0]]},
    {k:'machine',d:[2.7,1.35,1.5],g:[.3,.3,.22,.35],out:p=>[['compressor',0,-p.y,0,1.22,.95,1.6,0]]},{k:'pupitre',d:[5.2,1.05,2.6],g:[.1,.3,.1,.05],out:p=>[...row('console',p.w,1.3,-p.y,1,1.3,-.6),...row('counterBox',p.w,1.3,-p.y,.95,1.1,.65).map(q=>(q[4]*=1.3,q))]},{k:'pupitre',d:[1.3,1.1,.8],g:[.05,.8,.1,.1],out:p=>[['console',0,-p.y,0,.93,1,1,0]]},
    {k:'barrière',d:[2.7,.85,.18],g:[.1,.3,.05,.1],swap:1,out:p=>[['barrier',0,-p.y,0,1.13,1.05,1,0]]},
    /* Portes : le linteau donne la largeur et la hauteur ; montants, seuil, vantail et enseigne le précèdent dans la géométrie. */
    {k:'porte',d:[0,.4,.55],swap:1,y:[2.25,3.2],w:[3.6,6.8],g:[.15,.05,3.2,.62],before:4,out:p=>[['gate',0,-p.y,0,(p.w+.08)/4.08,(p.y+p.h)/2.7,1,0]]}];
  const near=(a,b)=>!b||Math.abs(a-b)<.013;
  function rule(p){if(p.k==='t')return null;for(const r of RULES){if(p.k==='c'){if(r.c&&near(p.w,r.c[0])&&near(p.h,r.c[1]))return [r,0];continue;}if(!r.d||r.y&&(p.y<r.y[0]||p.y>r.y[1]))continue;const [w,h,d]=r.d;if(!near(p.h,h))continue;const fit=(a,b)=>near(a,w)&&near(b,d)&&(!r.w||a>=r.w[0]&&a<=r.w[1]);if(fit(p.w,p.d))return [r,0];if(r.swap&&fit(p.d,p.w))return [r,1];}return null;}
  /* Meuble bas ou comptoir de dimensions uniques, posé au sol d'un lieu fermé : modules courants. Murs, estrades et cloisons sont hors gabarit. */
  function common(p){if(p.k!=='b'||p.y>.36||p.y<-.05)return null;const a=Math.max(p.w,p.d),b=Math.min(p.w,p.d),top=p.y+p.h;if(b<.55||a>9.5/* au-delà : socle ou quai, pas un meuble */||b>3.3||p.h<.4)return null;
    if(top>=.8&&top<=1.45)return {k:'comptoir',g:[.15,.7,.36,.25],out:bar};if(top<.8&&a<6)return {k:'meuble bas',g:[.05,.4,.36,.05],out:p=>block('counterBox',p,1.1,1,1,9)};
    if(top>=1.7&&top<=2.9&&b<1.45&&a<9)return {k:'armoire',g:[.05,.2,.36,.2],out:p=>block('locker',p,1,2.1,.65,9)};return null;}

  /* ---- plan d'un lieu : triangles retirés et modèles posés ---- */
  function scan(a,poses,{closed=false,known=()=>true}={}){
    const n=a.length/27,drop=new Uint8Array(n),items=[],by=new Map(),count={poses:0,found:0,swapped:0,kinds:{}};
    for(const q of poses){const l=by.get(q.f);l?l.push(q):by.set(q.f,[q]);}
    const tally=k=>count.kinds[k]=(count.kinds[k]||0)+1,tables=[];
    if(by.size)for(let t=0;t<n;t++){const l=by.get(front(a,t*27));if(!l)continue;const q=l.find(q=>t+q.n<=n&&digest(a,t*27,q.n*27)===q.h);if(!q)continue;count.found++;const T=PREFAB[q.type];if(!T||!known([].concat(T.m)[0])){t+=q.n-1;continue;}
      /* Couleur et centre relus sur le premier volume : le jeu peut avoir décalé la pose. */
      let {x,z}=q;const c=a.subarray(t*27+6,t*27+9);if(q.type==='table'||q.type==='chair'){x=(a[t*27]+a[t*27+9])/2;z=(a[t*27+2]+a[(t+2)*27+2])/2;}
      if(q.type==='table')tables.push([x,z]);
      const names=[].concat(T.m),name=names[Math.floor(hash(x,z)*names.length)],s=q.s;items.push({name:known(name)?name:names[0],type:q.type,x,y:0,z,rot:q.rot,turn:T.turn,s:[s,T.sy?T.sy(s):s,s],c:[c[0]/1.055,c[1]/1.055,c[2]/1.055]});drop.fill(1,t,t+q.n);count.swapped++;tally(q.type);t+=q.n-1;}
    count.poses=by.size;
    const P=solids(a,drop),gone=new Set();
    const inside=(p,m,g,sw)=>{const ca=Math.cos(m.r),sa=Math.sin(m.r),W=sw?m.d:m.w,D=sw?m.w:m.d||m.w,gx=sw?g[3]:g[0],gz=sw?g[0]:g[3],hw=m.w/2+gx,hd=(m.d||m.w)/2+gz,dx=p.x-m.x,dz=p.z-m.z,u=dx*ca-dz*sa,v=dx*sa+dz*ca,k=p.r-m.r,ck=Math.abs(Math.cos(k)),sk=Math.abs(Math.sin(k)),pd=p.d||p.w,ew=(p.w*ck+pd*sk)/2,ed=(p.w*sk+pd*ck)/2;
      return Math.abs(u)+ew<=hw+1e-3&&Math.abs(v)+ed<=hd+1e-3&&p.y>=m.y-g[2]-1e-3&&p.y+p.h<=m.y+m.h+g[1]+1e-3?[u,v]:null;};
    for(const loose of [0,1])P.forEach((m,i)=>{if(gone.has(i))return;let r,sw=0;if(loose){r=closed?common(m):null;}else{const q=rule(m);if(q)[r,sw]=q;}if(!r)return;
      const L=r.out(m.k==='b'&&sw?{...m,w:m.d,d:m.w}:m);if(!L.every(q=>known(q[0])))return;
      const g=r.g||[.02,.02,.02,.02],own=[i];let fu=0,fv=0;for(let j=Math.max(0,i-(r.before||(loose?2:6)));j<Math.min(P.length,i+(r.before?7:40));j++){if(j===i||gone.has(j))continue;const p=P[j];if(p.k==='t'&&p.y<.15||!loose&&!r.before&&rule(p)&&rule(p)[0]!==r&&!/écran|caisse technique/.test(rule(p)[0].k))continue;if(p.k!=='t'&&rule(p)?.[0]===r)continue;const q=inside(p,m,g,sw);if(q){own.push(j);fu+=q[0];fv+=q[1];}}
      for(const j of own){gone.add(j);drop.fill(1,P[j].t,P[j].t+P[j].n);}
      /* Façade : du côté des petites pièces (écran) ou à l'opposé (dossier). À défaut, le côté dégagé. */
      const depth=sw?fu:fv;let half=0,free=0;if(r.back)half=depth<0?PI:0;else if(r.face){if(Math.abs(depth)>1e-3)half=depth>0?PI:0;else free=1;}else if(L.length&&L[0][8])free=0;
      const base=m.r+(sw?PI/2:0)+half,cb=Math.cos(base),sb=Math.sin(base);
      for(const [name,lx,ly,lz,sx,sy,sz,t] of L)items.push({name,type:r.k,x:m.x+cb*lx+sb*lz,y:m.y+ly,z:m.z-sb*lx+cb*lz,rot:base+t,turn:free?0:1,s:[sx,sy,sz],c:m.c,anon:1,group:free?i+1:0,pivot:free?[m.x,m.z]:null});
      tally(r.k);});
    count.items=items.length;count.triangles=drop.reduce((s,v)=>s+v,0);
    for(const q of items)if(q.type==='chair'){let d=2.4,b=null;for(const t of tables){const e=Math.hypot(t[0]-q.x,t[1]-q.z);if(e<d&&e>.3){d=e;b=t;}}if(b){const ax=b[0]-q.x,az=b[1]-q.z;q.rot=Math.abs(ax)>Math.abs(az)*1.3?(ax>0?-PI/2:PI/2):(az>0?PI:0);}else q.rot=0;q.turn=1;}
    return {drop,items,count};}
  /* Côté dégagé d'un meuble droit : ni collision ni limite du lieu devant la façade (−z). */
  function facing(q,zone){const f=(q.anon?q.rot:0),hit=(sx)=>{const x=q.x-Math.sin(f)*sx,z=q.z-Math.cos(f)*sx;let k=Math.abs(x)>zone.w/2-.5||Math.abs(z)>zone.h/2-.5?2:0;for(const c of zone.colliders||[])if(x>c.x0&&x<c.x1&&z>c.z0&&z<c.z1)k++;return k;},d=1.25;
    const a=hit(d),b=hit(-d);if(a!==b)return a<b?f:f+PI;return (Math.sin(f)*q.x+Math.cos(f)*q.z)>=0?f:f+PI;/* vers le milieu du lieu */}

  /* ---- couleurs ---- */
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),AMBER={amber:2};
  const LOOK={/* verre et fûts teintés, non lumineux, là où le modèle emploie la seconde étoffe */drumRack:{clothB:'#3f6f7c'},rack:{clothB:'#3a6076'},shelf:{clothB:'#4a7d8c'},till:{clothB:'#5c97a8'},vending:{clothB:'#4f9db5'},streetKiosk:{},shrine:{clothB:'#274a6b'},roundTable:{clothB:'#8fc3cc'},tree:{clothA:'#4c6b34',clothB:'#26401f'},planter:{clothA:'#527238',skin:'#d85a8a'},market:{clothA:'#e3d9c0',skin:'#d98a3a'},fountain:{lens:'#9fd0d8'},bed:{clothA:'#3b4f5e'},rock:{clothA:'#5d6b3a'},netRack:{clothA:'#3f6d5f'},workbench:{clothB:'#3d7fa0'}};
  function colors(q,d){const B=d.cBase,A=d.cAccent,S=d.cStone,lift=c=>{const m=Math.max(...c,.02);return c.map(v=>clamp(v*(m<.30?.30/m:1),0,1));};
    let paint=lift(q.c);if(/^(crate|table|bench|pallet|market|antenna|lamp|tree|rail|gate)$/.test(q.name)||q.anon&&!/cover|sofa/.test(q.name))paint=lift(mix(B,[.42,.46,.49],q.name==='gate'?.25:.35));if(/^(barrier|hydrant|bollard|forklift|crane|market)$/.test(q.name))paint=lift(mix(A,[.5,.4,.3],.35));if(/^(hydrant|bollard)$/.test(q.name))paint=paint.map(v=>v*.6);if(q.name==='crateB')paint=lift(mix(A,[.2,.22,.24],.6));
    if(q.name==='rock')paint=lift(mix(S,[.62,.58,.5],.45));
    const stone=mix(S,[.62,.61,.58],.5).map(v=>v*.82);return {paint,second:/cover|shrine|fountain/.test(q.name)?mix(S,[.5,.5,.48],.4).map(v=>v*.86):mix(stone,B,.12),neon:A.map(v=>clamp(v*1.08,0,1)),clothA:mix(B,[.3,.36,.42],.5),clothB:mix(A,[.25,.72,.95],.62),leather:mix(B,[.24,.15,.11],.55),wood:mix([.36,.26,.17],B,.15),...(LOOK[q.name]||{})};}

  const API={version:'0.79.0',PREFAB,RULES,digest,solids,scan,facing,colors,common,rule};
  if(node){module.exports=API;return;}
  root.__SOMA_MEUBLES79__=API;

  /* ================= navigateur ================= */
  const poses=new WeakMap(),plans=new WeakMap(),city=z=>!!(z?.v52District||z?.v50Geo);
  const base=root.prefab;if(typeof base==='function')root.prefab=function(zone,geo,type,x,z,rot=0,scale=1){const v=geo?.v,n=v?.length||0,ok=base.apply(this,arguments);
    try{if(ok&&v&&v.length>n&&!city(zone)&&PREFAB[type]){let l=poses.get(zone);if(!l)poses.set(zone,l=new Map());const h=digest(v,n,v.length-n);l.set(h,{type,x,z,rot,s:scale,n:(v.length-n)/27,f:front(v,n),h});}}catch{/* pose non notée : l'ancien visuel reste */}return ok;};
  const G=n=>{try{return (0,eval)(n);}catch{return undefined;}};
  /* `pack` : en-tête du paquet, ou null tant qu'il n'est pas là. */
  API.plan=(zone,a,pack,closed)=>{if(!pack||city(zone))return null;const old=plans.get(zone);if(old&&old.src===zone.static&&old.pack===pack&&old.len===a.length)return old;
    const p=scan(a,[...(poses.get(zone)?.values()||[])],{closed,known:n=>!!pack.meshes[n]}),d=G('D')?.[zone.district]||{cBase:[.3,.34,.36],cAccent:[.3,.8,.8],cStone:[.6,.58,.54]},M=root.__SOMA_CITY79_MODELS__,pals=new Map(),group=new Map();
    const pal=(q,extra,key='')=>{const c=colors(q,d),k=q.name+key+c.paint.map(v=>Math.round(v*24)).join();let r=pals.get(k);if(!r)pals.set(k,r=M.palette({...c,...extra},{paint:1,second:1,trim:1,...AMBER,...(q.name==='trafficLight'||q.name==='barrier'||q.name==='sirenMast'?{amber:0}:{}),clothA:LOOK[q.name]?.clothA?1:2,clothB:LOOK[q.name]?.clothB?1:10}));return r;};
    p.items=p.items.map(q=>{let r=q.rot||0;if(q.turn===undefined)r=0;else if(q.turn===2)r=Math.floor(hash(q.z,q.x)*4)*PI/2;else if(q.turn===0){if(q.group){let g=group.get(q.group);if(g===undefined)group.set(q.group,g=facing({...q,x:q.pivot[0],z:q.pivot[1]},zone)-q.rot);if(Math.abs(g)>.1){q.x=2*q.pivot[0]-q.x;q.z=2*q.pivot[1]-q.z;r=q.rot+PI;}}else r=facing(q,zone);}
      const c=Math.cos(r),s=Math.sin(r),[sx,sy,sz]=q.s,m=pack.meshes[q.name],lc=[0,1,2].map(i=>(m.o[i]+m.s[i]/2)*q.s[i]),X=[q.x+c*lc[0]+s*lc[2],q.y+lc[1],q.z-s*lc[0]+c*lc[2]],R=Math.hypot(m.s[0]*sx,m.s[1]*sy,m.s[2]*sz)/2;
      return {name:q.name,anon:!!q.anon,M:[c*sx,0,s*sz,q.x, 0,sy,0,q.y, -s*sx,0,c*sz,q.z],x:X,r:R,foot:q.y<.3&&!/lamp|sign|antenna|tree|rail|gate/.test(q.name)?[m.s[0]*.52,m.s[2]*.52]:null,pal:pal(q),alt:q.name==='trafficLight'?[pal(q,{neon:'#0d1f1c',tail:'#ff2414'},'r'),pal(q,{neon:'#37e08a',tail:'#2a0906'},'v')]:null,seed:hash(q.x,q.z)};});
    p.src=zone.static;p.pack=pack;p.len=a.length;plans.set(zone,p);return p;};
  /* Une image : ce qui est proche, au bon niveau ; les petits objets s'effacent avant les grands. */
  API.draw=(zone,stage,eye,low,night)=>{const p=plans.get(zone);if(!p||p.src!==zone.static)return 0;let n=0;const k=low?.62:1;
    for(const q of p.items){const dx=q.x[0]-eye[0],dy=q.x[1]-eye[1],dz=q.x[2]-eye[2],e=Math.max(0,Math.hypot(dx,dy,dz)-q.r),far=clamp(18+q.r*30,30,130)*k;if(e>far)continue;
      const size=clamp(q.r*.6,.4,1.3)*(low?.4:1),l=e<9*size?0:e<26*size?1:2,on=.25+.75*night;let pal=q.pal;if(q.alt)pal=q.alt[(stage.t+q.seed*14)%14<7?0:1];
      stage.furniture(q,l,{pal,lamps:[q.name==='lamp'?on:.5,q.alt?1:q.name==='sirenMast'?.5:.08,.35,q.name==='trafficLight'?((stage.t+q.seed*14)%7>6?1:.05):.8],ghost:e>(low?9:20)?1:0,fade:e>far*.86?Math.max(.03,(far-e)/(far*.14)):0,wear:.25+.5*q.seed});n++;}
    return n;};
  /* Lampadaires : leur halo entre dans la grille d'éclairage du lieu. */
  API.lights=zone=>(plans.get(zone)?.items||[]).filter(q=>q.name==='lamp'||q.name==='ceilingLight').map(q=>({x:q.M[3],y:q.x[1]+(q.name==='lamp'?q.r*.9:0),z:q.M[11],nx:0,nz:0,area:.35,rgb:[1.5,1.35,1.05],neon:false}));
  API.items=zone=>plans.get(zone)?.items||null;
  API.status=zone=>{const p=plans.get(zone);return p?{...p.count,noted:poses.get(zone)?.size||0}:null;};
})(typeof window!=='undefined'?window:globalThis);
