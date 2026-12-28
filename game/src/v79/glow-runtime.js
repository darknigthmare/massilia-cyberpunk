/* SOMA v79 — lumière de rue : hologrammes géants au-dessus des voies, bouches de vapeur, faisceaux de toit et dirigeable publicitaire
 * la nuit. Tout est fictif et posé au-dessus des rues réelles, sans collision ni effet sur le jeu. Points tournés vers la caméra, sous un
 * budget fixe. Désactivable ; « réduire les mouvements » fige tout. Seul le choix est enregistré (`state.flags.glow79`). */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,X=root.__SOMA_SPACES79__||(node?require('./spaces-runtime.js'):null),{tr}=X,FLAG='glow79',{sin,cos,abs,min,max,hypot,PI,floor}=Math,TAU=PI*2;
  const CFG=Object.freeze({holos:3,vents:6,far:150,budget:1500,tile:700});
  /* Police 5×7, colonnes en bits, du haut vers le bas. */
  const FONT=Object.freeze({A:[126,9,9,9,126],B:[127,73,73,73,54],C:[62,65,65,65,34],D:[127,65,65,65,62],E:[127,73,73,73,65],F:[127,9,9,9,1],G:[62,65,73,73,58],H:[127,8,8,8,127],I:[0,65,127,65,0],J:[32,64,65,63,1],K:[127,8,20,34,65],L:[127,64,64,64,64],M:[127,2,12,2,127],N:[127,4,8,16,127],O:[62,65,65,65,62],P:[127,9,9,9,6],Q:[62,65,81,33,94],R:[127,9,25,41,70],S:[38,73,73,73,50],T:[1,1,127,1,1],U:[63,64,64,64,63],V:[31,32,64,32,31],W:[63,64,56,64,63],X:[99,20,8,20,99],Y:[7,8,112,8,7],Z:[97,81,73,69,67],' ':[0,0,0,0,0],'.':[0,96,96,0,0],'?':[2,1,81,9,6],':':[0,54,54,0,0]});
  const columns=t=>[...t].flatMap(c=>[...(FONT[c]||FONT[' ']),0]);
  const MSG=Object.freeze([tr('SOMA : OUBLIEZ LE PRIX','SOMA : FORGET THE PRICE'),tr('DORMEZ. NOUS VEILLONS.','SLEEP. WE STAY AWAKE.'),tr('LA MER N EST PAS A VENDRE','THE SEA IS NOT FOR SALE'),tr('VOTRE VOISIN VAUT MIEUX QU UNE COPIE','YOUR NEIGHBOUR BEATS A COPY'),tr('AIR PUR : ESSAI GRATUIT','CLEAN AIR : FREE TRIAL')]);
  const T={tab:tr('Lumière de rue','Street light'),lead:tr('Hologrammes, vapeur, faisceaux et dirigeable. Décor fictif, sans effet sur le jeu.','Holograms, steam, beams and airship. Fictional scenery, with no effect on play.'),on:tr('Afficher','Show'),off:tr('Masquer','Hide'),is:tr('Affiché','Shown'),no:tr('Masqué','Hidden')};
  const normalize=r=>({v:1,off:r?.off?1:0});
  /* Sujets : fonction du temps qui rend des points [x, y, taille, teinte 0–1], centrés, en mètres. */
  const SUBJECT=Object.freeze({
    poulpe(t){const o=[];for(let i=0;i<46;i++){const a=i*2.4,r=1.5*Math.sqrt(i/46);o.push([cos(a)*r,1.7+sin(a)*r*1.15,.17,.1]);}for(let k=0;k<8;k++)for(let i=0;i<11;i++){const u=i/10,b=(k-3.5)*.42;o.push([b*(1+u*1.3)+sin(t*1.3+k+u*4)*.36*u,.3-u*3.1+cos(t+k)*.2*u,.16-.08*u,.3+u*.7]);}o.push([-.55,1.7,.34,2],[.55,1.7,.34,2]);return o;},
    gabian(t){const o=[],w=sin(t*2.2);for(let i=0;i<20;i++){const u=i/19;o.push([-1.5+u*3,.25*sin(u*PI)+.1,.24*sin(u*PI)+.1,.1]);}for(const s of [-1,1])for(let i=0;i<16;i++)for(const q of [0,.26]){const u=i/15;o.push([s*u*.7+(q-.1)*(1-u),.3+u*2.5*w*.8+u*.8+q,.17-.05*u,.4+u*.6]);}o.push([1.72,.3,.16,2]);return o;},
    rascasse(t){const o=[];for(let i=0;i<70;i++){const u=(i%14)/13,v=floor(i/14)/4-.5,h=1.15*sin(PI*min(1,u*1.15+.05));o.push([-2+u*3.6,v*2*h+.12*sin(t*2+u*5),.19,abs(v)+.15*(i%3)]);}for(let i=0;i<9;i++)o.push([-1.2+i*.3,1.2+.35*sin(i*1.8)+.1*sin(t*2+i),.1,1]);for(let i=0;i<12;i++)o.push([1.7+(i%4)*.22,(i%3-1)*(.25+(i%4)*.22)+.16*sin(t*3),.15,.8]);o.push([-1.35,.35,.26,2]);return o;},
    soleil(t){const o=[];for(let i=0;i<48;i++){const a=i/48*TAU;o.push([cos(a)*1.3,sin(a)*1.3,.15,.2]);}for(let k=0;k<12;k++)for(let i=0;i<5;i++){const a=k/12*TAU+t*.12,r=1.7+i*.24*(1+.3*sin(t*1.7+k));o.push([cos(a)*r,sin(a)*r,.15-.02*i,.5+i*.1]);}o.push([-.42,.3,.2,2],[.42,.3,.2,2]);for(let i=0;i<9;i++){const u=i/8-.5;o.push([u*1.1,-.35-.5*(.25-u*u),.12,2]);}return o;},
    main(t){const o=[],f=.5+.5*sin(t*.8);for(let i=0;i<30;i++)o.push([(i%6-2.5)*.28,-1.3+floor(i/6)*.3,.17,.1]);for(let k=0;k<4;k++)for(let i=0;i<8;i++)o.push([(k-1.5)*.42+(k-1.5)*i*.03*f,.3+i*.26*(k===1||k===2?1.08:.92),.15,.3+i*.08]);for(let i=0;i<6;i++)o.push([-.95-i*.17,-.7+i*.24,.15,.4+i*.1]);return o;}});
  const NAMES=Object.keys(SUBJECT),TINT=Object.freeze([[[.25,1.7,1.7],[1.9,.4,1.3]],[[1.9,.45,1.3],[2,1.3,.4]],[[2,1.3,.35],[.3,1.6,1.8]]]);
  /* Emplacements d'une cellule : au-dessus des voies, espacés, toujours les mêmes. */
  function places(seed,spots,n,gap,name){const R=X.rng(name+'/'+seed),out=[],pool=spots.slice();while(pool.length&&out.length<n){const i=floor(R()*pool.length),p=pool[i];pool[i]=pool.at(-1);pool.pop();if(out.some(q=>hypot(q.x-p.x,q.z-p.z)<gap))continue;out.push({x:p.x,z:p.z,h:p.h||0,k:floor(R()*1000),s:R()*TAU});}return out;}
  /* Dirigeable : un par grande maille Lambert-93, en orbite lente. Même place vue de deux cellules. */
  function airship(t,e,n){const i=floor(e/CFG.tile),j=floor(n/CFG.tile),h=X.hash(i+'/'+j),a=t*.016+h%628/100,R=190+h%60;return {e:(i+.5)*CFG.tile+cos(a)*R,n:(j+.5)*CFG.tile+sin(a)*R,alt:118+h%30,dir:[-sin(a),cos(a)],msg:h%MSG.length,id:h};}
  const API={version:'0.79.0',CFG,FONT,MSG,SUBJECT,NAMES,columns,normalize,places,airship};root.__SOMA_GLOW79__=API;if(node){module.exports=API;return;}

  const G=X.G,zone=()=>X.soma()?.zone,cam=()=>X.soma()?.camera,DB=X.store(FLAG,normalize),rec=DB.get,real=z=>!!z?.v52CellId&&!!z.static&&!X.current(),cells=new Map();let count=0,t0=0,last=0,night=0;
  const ground=(z,x,q)=>{const g=root.__SOMA_TERRAIN56__;return g?.activeFor?.(z)?g.ground(z,x,q)??0:0;};
  function set(z){let c=cells.get(z.id);if(c?.of===z.static)return c;const mid=[],side=[];for(const r of z.vehicleRoutes||[])for(let i=0;i+1<(r.points?.length||0);i++){const p=r.points[i],q=r.points[i+1],l=hypot(q.x-p.x,q.z-p.z);if(l<6)continue;const h=Math.atan2(q.x-p.x,q.z-p.z);for(let s=4;s<l&&mid.length<700;s+=12){const x=p.x+(q.x-p.x)*s/l,y=p.z+(q.z-p.z)*s/l;if(abs(x)>z.w/2-8||abs(y)>z.h/2-8)continue;mid.push({x,z:y,h});side.push({x:x+cos(h)*2.7,z:y-sin(h)*2.7,h});}}
    c={of:z.static,holos:places(z.v52CellId,mid,CFG.holos,70,'holo'),vents:places(z.v52CellId,side,CFG.vents,30,'vapeur')};cells.set(z.id,c);if(cells.size>6)cells.delete(cells.keys().next().value);return c;}
  function dot(g,x,y,z,s,col,r){if(count>=CFG.budget)return;count++;const a=r[0]*s/2,b=r[1]*s/2,h=s/2;g.quad([x-a,y-h,z-b],[x+a,y-h,z+b],[x+a,y+h,z+b],[x-a,y+h,z-b],[-r[1],0,r[0]],col);}
  const facing=(c,x,z)=>{const dx=x-c.x,dz=z-c.z,l=hypot(dx,dz)||1;return [-dz/l,dx/l];};
  function draw(g){const z=zone(),c=cam();if(!g||!real(z)||rec().off)return;const s=X.S(),still=!!s?.settings?.reduceMotion,now=performance.now()/1000;if(G('paused')!==true&&!still)t0+=min(.2,max(0,now-last));last=now;const t=t0,h=X.hour(),dark=h>=19.5||h<6.5?1:h>=18||h<8?.6:.28;night=dark;count=0;const L=set(z);
    /* les deux hologrammes les plus proches, une ligne sur deux qui balaie */
    for(const q of L.holos.map(q=>({q,d:hypot(q.x-c.x,q.z-c.z)})).filter(q=>q.d<CFG.far&&q.d>5).sort((a,b)=>a.d-b.d).slice(0,2)){const p=q.q,y=ground(z,p.x,p.z)+11.5+sin(t*.5+p.s)*.3,r=facing(c,p.x,p.z),[A,B]=TINT[p.k%3],pts=SUBJECT[NAMES[p.k%NAMES.length]](t+p.s);for(const [x,v,w,k] of pts){const line=.72+.28*sin((v+t*2.2)*5),m=k>=2?[2.2,2.1,1.9]:A.map((a,i)=>a+(B[i]-a)*min(1,k));dot(g,p.x+r[0]*x*1.25,y+v*1.25,p.z+r[1]*x*1.25,w*1.25,m.map(a=>a*line*dark),r);}
      if(q.d<70){const by=ground(z,p.x,p.z)+6.6;for(let i=0;i<9;i++){const a=i/9*TAU+t*.3;dot(g,p.x+cos(a)*.8,by,p.z+sin(a)*.8,.13,A.map(v=>v*dark*.8),r);}}}
    /* vapeur : volutes grises qui montent et s'ouvrent */
    for(const p of L.vents){const d=hypot(p.x-c.x,p.z-c.z);if(d>48)continue;const y=ground(z,p.x,p.z);g.box(p.x,y+.012,p.z,.9,.02,.55,[.09,.1,.11]);const r=facing(c,p.x,p.z);for(let i=0;i<9;i++){const u=(t*.2+i/9+p.s)%1,w=.18+u*.85,k=(1-u)*min(1,u*6)*(.32+.2*dark);if(k<.06)continue;const a=i*2.4+t*.3;if(root.__SOMA_CITY79__?.puff?.(p.x+cos(a)*u*.3+u*.5,y+.15+u*2.7,p.z+sin(a)*u*.3,.24+u*.95,[.78,.8,.82],.42*(1-u)*min(1,u*6),p.s+i*.37))continue;dot(g,p.x+cos(a)*u*.45+u*.5,y+.1+u*2.7,p.z+sin(a)*u*.45,w*k*1.8,[.42,.46,.5].map(v=>v*(.6+.5*(1-u))),r);}}
    if(dark<.6)return;
    /* faisceaux : grains le long de deux rayons balayants, loin au-dessus des toits */
    for(let k=0;k<2;k++){const p=L.holos[k+1]||L.holos[k];if(!p)continue;const y=ground(z,p.x,p.z)+34,a=t*.11*(k?1:-1)+p.s,e=.95+.16*sin(t*.17+k*2),r=facing(c,p.x,p.z);for(let i=1;i<34;i++){const l=i*3.4,w=.12+i*.012;dot(g,p.x+cos(a)*cos(e)*l,y+sin(e)*l,p.z+sin(a)*cos(e)*l,w,[.8,1.05,1.2].map(v=>v*(1-i/36)*dark*.75),r);}}
    const b=z.v50Record?.boundsL93;if(!b)return;const cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2,w=airship(t,cx+c.x,cy-c.z),x=w.e-cx,q=cy-w.n,d=hypot(x-c.x,q-c.z);if(d>420)return;
    const f=[w.dir[0],-w.dir[1]],y=w.alt,S=[f[1],-f[0]];for(let i=0;i<11;i++){const u=i/10*2-1,R=6.2*Math.sqrt(max(.02,1-u*u)),o=[x+f[0]*u*19,y,q+f[1]*u*19];g.obox(o,[f[0],0,f[1]],[0,1,0],[S[0],0,S[1]],3.9,R*1.7,R*1.35,[.085,.095,.12]);g.obox(o,[f[0],0,f[1]],[0,1,0],[S[0],0,S[1]],3.9,R*1.25,R*1.75,[.075,.085,.11]);}
    g.obox([x-f[0]*2,y-6.4,q-f[1]*2],[f[0],0,f[1]],[0,1,0],[S[0],0,S[1]],8,1.6,2.4,[.3,.27,.2]);for(const e of [-1,1])g.obox([x-f[0]*18,y+e*3.6,q-f[1]*18],[f[0],0,f[1]],[0,1,0],[S[0],0,S[1]],4,3.4,.3,[.4,.12,.26]);
    const cols=columns(I18(MSG[w.msg])+'     '),off=floor(t*7),side=(c.x-x)*S[0]+(c.z-q)*S[1]>0?1:-1,dir=side*(S[0]*-f[1]+S[1]*f[0])>0?1:-1;for(let i=0;i<44;i++){const bits=cols[(i+off)%cols.length];for(let j=0;j<7;j++)if(bits>>j&1){const u=(i-21.5)*.56*dir;dot(g,x+f[0]*u+S[0]*5.75*side,y+(3-j)*.6,q+f[1]*u+S[1]*5.75*side,.5,w.id%2?[2.2,1.4,.5]:[.5,2,1.9],[f[0]*dir,f[1]*dir]);}}}
  const I18=s=>{const n=root.__SOMA_I18N79__;try{return String(n?.lang?.()==='en'?X.EN[s]||s:s);}catch{return s;}};
  X.every(()=>X.wrap('dynamicGeo',base=>function(...a){const g=base.apply(this,a);try{draw(g);}catch(e){X.err(e);}return g;}));
  X.panel({id:'glow79',label:T.tab,render(){const o=rec().off;return `<p>${X.esc(T.lead)}</p><p><b>${X.esc(o?T.no:T.is)}</b> ${X.button(o?T.on:T.off,'t')}</p>`;},on(){const r=rec();r.off=r.off?0:1;DB.set(r);X.persist();}});
  Object.assign(API,{set:()=>real(zone())?set(zone()):null,status:()=>({points:count,off:!!rec().off,night}),record:rec});
})(typeof window!=='undefined'?window:globalThis);
