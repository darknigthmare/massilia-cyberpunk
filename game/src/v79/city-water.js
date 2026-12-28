/* SOMA v79 — mer et bassins de la ville (fonctions pures et sources de shaders ; le moteur de ville les emploie).
 * - `waves` : deux spectres de vagues périodiques (houle courte 4–96 m, rides 0,24–3,6 m), sommés par la carte à chaque image ;
 * - `field` : où se trouve la mer (relief IGN au niveau zéro) et à quelle distance de la terre, donc quel abri ;
 * - `nodes` : maillage adaptatif autour de la caméra, fin au pied du quai, large au large, sans fissure.
 * - `wide` : profondeur EMODnet (≈ 115 m) pour toute la rade ; elle dit où est le large et ce que l'œil voit du fond.
 * Vagues, herbiers et rives plus fines que cette maille sont une mise en scène ; aucune marée réelle n'est employée. */
(function(root){
  'use strict';
  const TAU=Math.PI*2,G=9.81,SIDE=16,SPLIT=2.5,LOOP=1000,COUNT=44,SWELL=96,RIPPLE=7.3,DIR=Object.freeze([.62,.7846]);
  function rng(s){return ()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
  /* Vagues de vecteur d'onde entier sur une tuile de `size` m. Axe x = sens du vent. Énergie : saturation en k⁻⁴ sous une crête de `peak` m.
   * Pulsations arrondies à la boucle de temps du moteur : pas de saut au rebouclage. `by` : 'height' ou 'slope' normalisé à 1 (écart type). */
  function waves(size,{from=1,to=24,peak=26,spread=2,by='height',seed=7,count=COUNT}={}){
    const all=[],kp=TAU/peak;
    for(let i=-to;i<=to;i++)for(let j=-to;j<=to;j++){const n=Math.hypot(i,j);if(n<from||n>to)continue;const k=TAU*n/size,c=i/n,dir=Math.pow(Math.max(0,.5+.5*c),spread);if(dir<.02)continue;
      const e=Math.exp(-1.25*Math.pow(kp/k,2))*Math.pow(k,-4)*dir;all.push({i,j,k,e,w:0});}
    // Tirage pondéré : quelques grandes, beaucoup de petites, jamais deux fois la même.
    const m=all.reduce((s,q)=>Math.max(s,q.e*q.k*q.k),0),r=rng(seed);for(const q of all)q.w=Math.pow(r(),1/(.02+Math.sqrt(q.e*q.k*q.k/m)));
    const pick=all.sort((a,b)=>b.w-a.w).slice(0,count).sort((a,b)=>a.k-b.k);let s=0;for(const q of pick){q.a=Math.sqrt(q.e);s+=(by==='slope'?q.a*q.a*q.k*q.k:q.a*q.a)/2;}
    s=1/Math.sqrt(s);const step=TAU/LOOP;
    return {size,count:pick.length,wave:new Float32Array(pick.flatMap(q=>[q.i,q.j,q.a*s,r()*TAU])),omega:new Float32Array(pick.map(q=>Math.max(1,Math.round(Math.sqrt(G*q.k)/step))*step))};
  }
  /* Écart type de hauteur (m) au large et de pente des rides, pour un vent de `u` m/s. */
  const strength=(u,calm)=>{const k=calm?.5:1;return {height:(.05+.0035*u*u)/4*k,slope:Math.sqrt(.004+.0042*u)*.62*k};};

  /* Relief → mer. dist : m jusqu'à la terre, par nœud ; sat : table sommée des mailles où l'eau peut affleurer. */
  const LEVEL=.35;
  function field(g){
    const {cols,rows,step,heights}=g,n=cols*rows,dist=new Float32Array(n),low=new Uint8Array(n),D=1.4142;let wet=0;
    for(let i=0;i<n;i++){const v=heights[i];low[i]=Number.isFinite(v)&&v<=LEVEL?1:0;dist[i]=low[i]?1e6:0;}
    const relax=(i,j,k)=>{if(dist[j]+k<dist[i])dist[i]=dist[j]+k;};
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const i=r*cols+c;if(!low[i])continue;if(c)relax(i,i-1,1);if(r){relax(i,i-cols,1);if(c)relax(i,i-cols-1,D);if(c<cols-1)relax(i,i-cols+1,D);}}
    for(let r=rows-1;r>=0;r--)for(let c=cols-1;c>=0;c--){const i=r*cols+c;if(!low[i])continue;if(c<cols-1)relax(i,i+1,1);if(r<rows-1){relax(i,i+cols,1);if(c)relax(i,i+cols-1,D);if(c<cols-1)relax(i,i+cols+1,D);}}
    for(let i=0;i<n;i++)dist[i]=Math.min(4000,dist[i]*step);
    const w=cols,sat=new Uint32Array(cols*rows);for(let r=1;r<rows;r++)for(let c=1;c<cols;c++){const a=(r-1)*cols+c-1,s=low[a]|low[a+1]|low[a+cols]|low[a+cols+1];wet+=s;sat[r*w+c]=s+sat[r*w+c-1]+sat[(r-1)*w+c]-sat[(r-1)*w+c-1];}
    return {cols,rows,step,x:g.x,z:g.z,dist,sat,wet};
  }
  /* Rade entière. o : { x, z, step, cols, rows, depth } en mètres, 0 = terre. */
  function wide(o){const f=field({...o,heights:Float32Array.from(o.depth,d=>d>0?0:9)});
    // `open` : plus grande profondeur à 300 m à la ronde. Nulle dans un port que la source ne voit pas ; franche au pied d'une plage.
    const K=Math.max(1,Math.round(300/f.step)),pass=(a,s,n,m,t)=>{const b=new Float32Array(a.length);for(let j=0;j<m;j++)for(let i=0;i<n;i++){let v=0;for(let k=Math.max(0,i-K);k<=Math.min(n-1,i+K);k++)v=Math.max(v,a[j*t+k*s]);b[j*t+i*s]=v;}return b;};
    return {...f,depth:o.depth,open:pass(pass(o.depth,1,f.cols,f.rows,f.cols),f.cols,f.rows,f.cols,1)};}
  const touch=(f,x0,z0,x1,z1)=>{const lo=(v,o,n)=>Math.max(0,Math.min(n-1,Math.floor((v-o)/f.step))),hi=(v,o,n)=>Math.max(0,Math.min(n-1,Math.ceil((v-o)/f.step))),a=lo(x0,f.x,f.cols),b=hi(x1,f.x,f.cols),p=lo(z0,f.z,f.rows),q=hi(z1,f.z,f.rows),S=f.sat,w=f.cols;return b>a&&q>p&&S[q*w+b]-S[q*w+a]-S[p*w+b]+S[p*w+a]>0;};
  /* De l'eau dans ce rectangle (repère commun) ? Hors du relief fin, la rade répond ; sans elle, la mer se prolonge au-delà du bord ouest, là où il est mouillé. */
  function hasWater(f,x0,z0,x1,z1,reach=9000){
    if(f?.wide){if(f.wet&&touch(f,x0,z0,x1,z1))return true;return (x0<f.x||z0<f.z||x1>f.x+(f.cols-1)*f.step||z1>f.z+(f.rows-1)*f.step)&&touch(f.wide,x0,z0,x1,z1);}
    if(!f?.wet)return false;const c=v=>Math.max(0,Math.min(f.cols-1,v)),r=v=>Math.max(0,Math.min(f.rows-1,v)),X1=(x1-f.x)/f.step,Z0=(z0-f.z)/f.step,Z1=(z1-f.z)/f.step;let X0=(x0-f.x)/f.step;
    if(Z1<0||Z0>f.rows-1||X0>f.cols-1||X1<-reach/f.step)return false;const a=c(Math.floor(X0)),b=Math.max(c(Math.ceil(X1)),1),p=r(Math.floor(Z0)),q=r(Math.ceil(Z1)),S=f.sat,w=f.cols;
    return S[q*w+b]-S[q*w+a]-S[p*w+b]+S[p*w+a]>0;
  }
  /* Carreaux à dessiner : [x,z,côté]… ; `see(x0,z0,x1,z1)` écarte ce qui est hors champ, `inside` limite l'étendue. */
  function nodes(f,eye,{min=8,root:R0=4096,reach=6500,see=()=>true,inside=null,max=1024}={}){
    const out=[],gap=(v,a,b)=>v<a?a-v:v>b?v-b:0;
    const walk=(x,z,s)=>{if(out.length>=max*3)return;const X=x+s,Z=z+s,d=Math.hypot(gap(eye[0],x,X),gap(eye[2],z,Z),eye[1]);if(d>reach||inside&&(X<=inside[0]||x>=inside[2]||Z<=inside[1]||z>=inside[3])||!hasWater(f,x,z,X,Z)||!see(x,z,X,Z))return;
      if(s>min&&d<s*SPLIT){const h=s/2;walk(x,z,h);walk(x+h,z,h);walk(x,z+h,h);walk(x+h,z+h,h);}else out.push(x,z,s);};
    if(!f?.wet&&!f?.wide)return new Float32Array(0);const a=Math.floor((eye[0]-reach-f.x)/R0),b=Math.floor((eye[0]+reach-f.x)/R0),c=Math.floor((eye[2]-reach-f.z)/R0),d=Math.floor((eye[2]+reach-f.z)/R0);
    for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)walk(f.x+i*R0,f.z+j*R0,R0);return new Float32Array(out);
  }
  function patch(){const v=[],idx=[];for(let j=0;j<=SIDE;j++)for(let i=0;i<=SIDE;i++)v.push(i,j);for(let j=0;j<SIDE;j++)for(let i=0;i<SIDE;i++){const a=j*(SIDE+1)+i,b=a+SIDE+1;idx.push(a,b,b+1,a,b+1,a+1);}return {vertices:new Float32Array(v),index:new Uint16Array(idx)};}

  /* ---------------- shaders ---------------- */
  /* Somme des vagues : déplacement (x, hauteur, z) puis pentes, carré des pentes (moment pour le lissage au loin) et resserrement des crêtes. */
  const WAVE_FS=`in vec2 uv;layout(location=0) out vec4 a;layout(location=1) out vec4 b;uniform vec4 wv[${COUNT}];uniform float om[${COUNT}];uniform float t,size;
void main(){vec3 D=vec3(0.);vec2 s=vec2(0.);float dv=0.;for(int i=0;i<${COUNT};i++){vec4 w=wv[i];float n=length(w.xy),K=6.2831853*n/size,q=6.2831853*dot(w.xy,uv)-om[i]*t+w.w,S=sin(q),C=cos(q);vec2 d=w.xy/n;D+=vec3(-d.x*S,C,-d.y*S)*w.z;s-=d*S*w.z*K;dv-=w.z*K*C;}
 a=vec4(D,1.);b=vec4(s,dot(s,s),dv);}`;
  /* Ce qui affleure autour de la caméra, vu de dessus : rouge = quai, coque, rocher ; vert = plan d'eau natif au niveau de la mer. */
  const TOP_VS=`layout(location=0) in vec3 aP;layout(location=2) in vec4 aC;uniform vec2 off;uniform vec4 box;out float y;out vec2 at;flat out float w;void main(){vec2 p=aP.xz+off;at=p;y=aP.y;w=floor(aC.a*255./16.+.5)==7.?1.:0.;/* le sol plat du jeu, posé sur le relief, affleure de quelques centimètres dans le bassin : le plan d'eau l'emporte sous 0,3 m */gl_Position=vec4((p-box.xy)*box.z,clamp((2.5-(w>.5?max(aP.y,.3):aP.y))/20.,-1.,1.)*.98,1.);}`;
  const TOP_FS=`in float y;in vec2 at;flat in float w;out vec4 o;uniform sampler2D shoreD;uniform vec4 terrP;void main(){if(y>2.5)discard;
/* plage : le sol sous 0,3 m et du côté mouillé du relief est de l'eau, même sans plan d'eau natif */float d=texture(shoreD,((at-terrP.xy)/terrP.z+.5)/vec2(textureSize(shoreD,0))).r;o=vec4(y>.3&&w<.5?1.:0.,w>.5?(y<.3?1.:0.):clamp(.5+(.3-y)*5.,0.,1.)*smoothstep(1.,3.,d),0.,1.);/* valeur continue : le rivage suit la pente au lieu des carrés de la grille */}`;
  const FIELD=`uniform sampler2D waveA,waveB,waveC,shoreD,nearM;uniform vec4 seaK,nearP;uniform vec2 seaD;uniform vec4 wakes[6];uniform int wakeN;uniform sampler2D seaT;uniform vec4 seaP;
bool fine(vec2 p){vec2 q=(p-terrP.xy)/terrP.z,s=vec2(textureSize(shoreD,0))-1.;return terrP.w>.5&&all(greaterThanEqual(q,vec2(0.)))&&all(lessThanEqual(q,s));}
vec3 wideAt(vec2 p){return texture(seaT,((p-seaP.xy)*seaP.z+.5)/vec2(textureSize(seaT,0))).rgb;}
vec2 toWind(vec2 v){return vec2(dot(seaD,v),seaD.x*v.y-seaD.y*v.x);}
vec2 fromWind(vec2 v){return vec2(seaD.x*v.x-seaD.y*v.y,seaD.y*v.x+seaD.x*v.y);}
float shoreAt(vec2 p){if(terrP.w<.5)return 0.;if(seaP.w>.5&&!fine(p))return wideAt(p).g;vec2 s=vec2(textureSize(shoreD,0));return texture(shoreD,((p-terrP.xy)/terrP.z+.5)/s).r;}
float openness(float d){return .12*smoothstep(0.,60.,d)+.88*smoothstep(40.,900.,d);}
`+(root.__SOMA_CITY79_MATTER__||(typeof module!=='undefined'?require('./city-matter.js'):null)).GLSL.CAUSTIC+`vec3 nearAt(vec2 p,float l){vec2 q=(p-nearP.xy)*nearP.z*.5+.5;if(nearP.w<.5||any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))return vec3(0.);vec2 e=abs(q-.5)*2.;return vec3(textureLod(nearM,q,l).rg,1.-smoothstep(.78,.96,max(e.x,e.y)));}
`;
  /* Surface éclairée. p : point au repos, h : hauteur de vague relative. Rend la luminance exposée et le tampon de reflets. */
  const SURFACE=FIELD+`
vec3 seaShade(vec3 wp,vec2 p,float h,vec3 V,float dist,out vec4 g){
 vec2 A=p+anchor,w=toWind(A);float d=shoreAt(p),o=openness(d),A0=seaK.x*o,T=time*(1.-calm);
 float gust=texture(noise,vec3(A*.0031-seaD*T*.006,.42)).r;gust=mix(.4,1.4,smoothstep(.36,.66,gust));float A1=seaK.y*gust*mix(.42,1.,o);
 vec4 b0=texture(waveB,w/seaK.z),b1=texture(waveC,w/seaK.w),b2=texture(waveC,mat2(.8,.6,-.6,.8)*w*2.9/seaK.w+.31);
 vec2 s0=b0.xy*A0,s1=b1.xy*A1*.8,s2=b2.xy*A1*.6;float var=max(b0.z-dot(b0.xy,b0.xy),0.)*A0*A0+(max(b1.z-dot(b1.xy,b1.xy),0.)*.64+max(b2.z-dot(b2.xy,b2.xy),0.)*.36)*A1*A1+.00035;
 vec2 sl=fromWind(s0+s1+s2);float foam=0.,crest=smoothstep(.17,.34,-b0.w*A0-b1.w*A1*.12)*smoothstep(5.,13.,seaK.x*100.);
 vec3 f1=texture(noise,vec3(A*.19-seaD*T*.02,.15)).rgb,f2=texture(noise,vec3(A*.9+f1.rg*.3,.7)).rgb;float lace=smoothstep(.42,.72,f1.g*.55+f2.b*.45);foam+=crest*mix(.35,1.,lace);
 // Longues traînées d'écume dans le lit du vent par grand mistral.
 foam+=smoothstep(.62,.8,texture(noise,vec3(w.x*.006,w.y*.11,.9)).g)*lace*smoothstep(.2,.34,seaK.x)*o*.5;
 vec3 nm=nearAt(p,2.6),nf=nearAt(p,1.);if(nf.z>0.){float lap=.5+.5*sin(T*1.1+f1.r*9.);float e=clamp(.35+o*4.+seaK.x*1.5,0.,1.);foam+=smoothstep(.06+.16*lap,.62,nm.x)*lace*e*.75*nm.z;foam+=smoothstep(.25,.5,nf.x)*smoothstep(.35,.6,f2.g)*e*.6*nf.z;}
 for(int i=0;i<wakeN;i++){vec4 k=wakes[i];vec2 q=p-k.xy,f=vec2(sin(k.z),cos(k.z));float a=-dot(q,f),c=q.x*f.y-q.y*f.x,sd=abs(c);if(a<-6.||a>90.||sd>45.)continue;float v=min(k.w/6.,1.4),e=sd-max(a,0.)*.35-1.6,fall=exp(-max(a,0.)*.035)*smoothstep(-6.,-1.,a)*v;
  foam+=(exp(-e*e*.8)*.8+exp(-sd*sd*.35)*exp(-max(a,0.)*.05)*1.1)*fall*mix(.35,1.,lace);sl+=vec2(f.y,-f.x)*sign(c)*sin(e*2.1)*exp(-e*e*.03)*.22*fall;}
 if(rain>.05&&dist<34.){vec2 q=A*2.4,r=vec2(0.);for(int k=0;k<3;k++){vec2 i=floor(q)+float(k)*17.,f=fract(q)-.5;float s=h21(i),u=fract(T*1.1+s),l=length(f-(h32(i).xy-.5)*.4),z=sin((l-u*.55)*44.)*smoothstep(.09,0.,abs(l-u*.55))*(1.-u);r+=normalize(f+1e-4)*z;q=q*1.41+3.1;}sl+=r*.2*rain*smoothstep(34.,16.,dist);}
 var+=rain*.006;foam=clamp(foam,0.,1.);sl=mix(sl,sl*.4,foam);
 vec3 n=normalize(vec3(-sl.x,1.,-sl.y));float nv=dot(-V,n);if(nv<.02){n=normalize(n-V*(.02-nv));nv=.02;}float sg=sqrt(var);
 float F=clamp(.02+.98*pow(1.-nv,5.*exp(-2.69*sg))/(1.+22.7*pow(sg,1.5)),.02,1.);
 float sh=shCast>.5&&keyD.y>0.?shadow(vec3(wp.x,max(wp.y,0.)+.42,wp.z),vec3(0.,1.,0.))*cloudShade(wp):1.;/* au-dessus du fond émergé : la plage noyée ne fait pas d'ombre sur l'eau qui la couvre */vec3 gd,E=gridAt(vec3(wp.x,wp.y+.4,wp.z),vec3(0.,1.,0.),gd);
 // Corps de l'eau. Profondeur connue : le fond (sable, herbiers) s'éteint avec la hauteur d'eau traversée, le rouge d'abord. Là où la source ne voit pas d'eau (port), l'eau est trouble.
 vec3 body;if(seaP.w>.5){vec3 wd=wideAt(p);float hz=wd.r,mud=1.-smoothstep(1.,4.,wd.b),ct=sqrt(1.-(1.-nv*nv)*.56),z=min(max(hz,min(.3+d*.06,4.)),.25+d*.3);vec2 b=A+V.xz*.75/ct*z+sl*z*.6;
  float weed=smoothstep(.44,.56,texture(noise,vec3(b*.0061,.31)).r*.6+texture(noise,vec3(b*.031,.62)).g*.4)*smoothstep(1.8,5.,z)*(1.-smoothstep(24.,34.,z)),grain=texture(noise,vec3(b*.11,.2)).b;
  vec3 floorC=mix(vec3(.50,.46,.355)*(.8+.4*grain),vec3(.020,.042,.026)*(.7+.6*grain),weed*.92);floorC*=mix(1.,caustic(b,z,A1),.85*exp(-z*.16)*smoothstep(.05,.3,keyD.y)*sh*smoothstep(160.,50.,dist)*(1.-mud*.7));
  vec3 K=vec3(.34,.068,.034)+mud*vec3(.30,.34,.62),inf=mix(vec3(.0035,.026,.052),vec3(.010,.028,.022),mud);body=inf+(floorC*.86-inf)*exp(-K*z*(1.+1./ct));
  foam=clamp(foam+(1.-mud)*smoothstep(8.,1.,d)*smoothstep(.35,.75,.5+.5*sin(d*.9-T*1.2+f1.r*6.))*lace*clamp(.4+seaK.x*2.,0.,1.),0.,1.);}
 else{float deep=smoothstep(60.,700.,d),clear=smoothstep(8.,90.,d)*(1.-deep);body=mix(mix(vec3(.010,.026,.021),vec3(.010,.066,.066),clear),vec3(.004,.021,.041),deep);}
 vec3 sun=keyE/PI*sh,L=body*(sun*max(keyD.y,0.)*1.15+ambUp+E/PI*.8);
 float back=pow(max(dot(normalize(V.xz+1e-5),normalize(keyD.xz+1e-5)),0.),3.)*(1.-abs(V.y));L+=vec3(.010,.075,.062)*sun*back*clamp(h*A0*2.2+dot(sl,sl)*.8,0.,1.);
 L=mix(L,vec3(.78,.80,.80)*(sun*max(dot(n,keyD),0.)+ambUp*.9+E/PI*.9),foam*.86);F*=1.-foam*.92;
 vec3 R=reflect(V,n);R.y=abs(R.y)+sg*.22;R=normalize(R);L=mix(L,skyAt(R,0.)/expo*mix(.72,1.,smoothstep(0.,.3,R.y))+E/PI*.35,F);
 vec3 Hh=normalize(keyD-V);float a2=max(var*1.25,.0009),nh=max(dot(n,Hh),0.),q2=nh*nh*(a2-1.)+1.,FH=.02+.98*pow(1.-max(dot(Hh,-V),0.),5.);if(keyD.y>0.)L+=keyE*sh*min(a2/(PI*q2*q2),900.)*FH/(4.*max(nv,.12))*(1.-foam);
 vec3 fg=hazeT(wp);vec3 col=L*expo*fg+hazeC(V*dist)*(1.-fg);
 vec2 dith=(vec2(ign(gl_FragCoord.xy),ign(gl_FragCoord.yx+9.))-.5)/255.;g=vec4(F*fg.g,clamp(sg*1.2,.02,.5)+.5,n.xz*.5+.5+dith);return min(col,vec3(900.));}
`;
  const SEA_VS=`layout(location=0) in vec2 aG;layout(location=1) in vec3 aI;uniform mat4 vp;uniform vec3 eye;uniform vec4 terrP;uniform vec2 anchor,off;uniform float close;`+FIELD+`
out vec3 wp;out vec2 rest;out float hh;void main(){float s=aI.z/${SIDE}.;vec2 o=aI.xy+off,p=aG*s+o;float d=length(vec3(p.x-eye.x,eye.y,p.y-eye.z)),k=clamp((d/aI.z-3.95)/1.,0.,1.);p-=fract(aG*.5)*2.*s*k;
 float A=seaK.x*openness(shoreAt(p));vec2 w=toWind(p+anchor)/seaK.z;vec3 q=textureLod(waveA,w,max(0.,log2(s*(1.+k)*float(textureSize(waveA,0).x)/seaK.z)+.6)).xyz;
 if(close>.5){vec3 m=nearAt(p,3.);A*=m.z*(1.-smoothstep(.05,.5,m.x)*.7);}
 vec2 D=fromWind(q.xz)*A*1.15;hh=q.y;rest=p;wp=vec3(p.x+D.x,(close>.5?.03:.02)+max(q.y*A,-.9),p.y+D.y);gl_Position=vp*vec4(wp,1.);}`;
  /* `close` : seulement là où la carte vue de dessus montre un plan d'eau ; sinon, là où le relief source est au niveau zéro. */
  const SEA_MAIN=`in vec3 wp;in vec2 rest;in float hh;layout(location=0) out vec4 o;layout(location=1) out vec4 g1;uniform sampler3D noise;uniform vec2 anchor;uniform float time,rain,ssrOn,calm,shCast,close;`;
  const SEA_BODY=`void main(){if(close>.5){if(nearAt(wp.xz,0.).y<.5)discard;}else if(fine(wp.xz)){if(ground(wp.xz)>.62)discard;}else if(seaP.w>.5){if(wideAt(wp.xz).r<.2)discard;}else{vec2 e=vec2(textureSize(terrT,0)-1)*terrP.z+terrP.xy;if(wp.x>e.x||wp.z<terrP.y||wp.z>e.y||ground(wp.xz)>.62)discard;}
 vec3 V=wp-eye;float d=length(V);o=vec4(seaShade(wp,rest,hh,V/d,d,g1),1.);}`;

  const API=Object.freeze({version:'0.79.0',SIDE,SPLIT,LOOP,COUNT,SWELL,RIPPLE,DIR,LEVEL,waves,strength,field,wide,hasWater,nodes,patch,GLSL:Object.freeze({WAVE_FS,TOP_VS,TOP_FS,FIELD,SURFACE,SEA_VS,SEA_MAIN,SEA_BODY})});
  root.__SOMA_CITY79_WATER__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
