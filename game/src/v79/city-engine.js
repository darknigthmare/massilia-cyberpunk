/* SOMA v79 — moteur de rendu de la ville réelle (WebGL 2, aucune dépendance).
 * Cible HDR, ciel diffusé, nuages volumétriques en carte hémisphérique, ombres en cascade, éclairement des fenêtres et
 * néons, sols mouillés avec reflets à l'écran, brume volumétrique, occlusion, exposition automatique.
 * La profondeur native est réécrite à la fin : panneaux, balises et créatures du jeu se composent ensuite sans changement. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,Mesh=root.__SOMA_CITY79_MESH__||(node?require('./city-mesh.js'):null),Water=root.__SOMA_CITY79_WATER__||(node?require('./city-water.js'):null),W_=Water.GLSL,Matter=root.__SOMA_CITY79_MATTER__||(node?require('./city-matter.js'):null),X_=Matter.GLSL,Grass=root.__SOMA_CITY79_GRASS__||(node?require('./city-grass.js'):null),Spray=root.__SOMA_CITY79_SPRAY__||(node?require('./city-spray.js'):null),DRESS=(root.__SOMA_VENUE79_ENGINE__||(node?require('./venue-engine.js'):{})).DRESS;
  const NEAR=.05,FAR=1500,NATIVE_FAR=420;
  const QUALITY=Object.freeze({
    /* `glass` : portée en mètres des vitres transparentes et des habitacles ; 0 : verre opaque partout */basse:Object.freeze({glass:0,grass:0,soft:0,mirror:0,msaa:0,shadow:1024,cascades:1,cloud:384,steps:20,ssao:0,ssr:0,seaSsr:0,fog:0,bloom:4,rooms:0,detail:0,farAll:false,wave:128,seaMin:16}),
    moyenne:Object.freeze({glass:28,grass:15,soft:0,mirror:0,msaa:2,shadow:1536,cascades:2,cloud:640,steps:32,ssao:6,ssr:0,seaSsr:20,fog:8,bloom:5,rooms:1,detail:1,farAll:true,wave:256,seaMin:8}),
    haute:Object.freeze({glass:44,grass:24,soft:9,mirror:0,msaa:4,shadow:2048,cascades:2,cloud:896,steps:44,ssao:10,ssr:22,seaSsr:22,fog:14,bloom:6,rooms:1,detail:1,farAll:true,wave:256,seaMin:8}),
    /* choix volontaire, jamais proposé seul : pénombre fine, reflet plan de la ville dans l'eau, brume et nuages plus denses */
    ultra:Object.freeze({glass:44,grass:32,soft:16,mirror:.5,msaa:4,shadow:3072,cascades:2,cloud:1024,steps:56,ssao:16,ssr:32,seaSsr:30,fog:24,bloom:7,rooms:1,detail:1,farAll:true,wave:256,seaMin:4})});
  const TILES=64;

  const H='#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;precision highp sampler2DShadow;precision highp sampler2DArrayShadow;precision highp sampler2DArray;\n';
  const QUAD_VS=H+'out vec2 uv;uniform float far;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,far,1.);}';
  const UTIL=`
const float PI=3.14159265;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h32(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
  /* Ciel clair pré-calculé : azimut × élévation (racine), luminance en cd/m². */
  const SKYMAP=`
vec2 skyUv(vec3 d){float e=asin(clamp(d.y,-1.,1.))/(PI*.5);return vec2(atan(d.z,d.x)/(2.*PI)+.5,.5+.5*sign(e)*sqrt(abs(e)));}
`;
  const SKY_FS=H+UTIL+`in vec2 uv;out vec4 o;uniform vec3 sunD;uniform float turb;
const float Rg=6360.,Rt=6460.;const vec3 bR=vec3(5.802e-3,13.558e-3,33.1e-3),bO=vec3(.65e-3,1.881e-3,.085e-3);const float bM=4.6e-3,bMe=5.1e-3;
float hit(vec3 p,vec3 d,float R){float b=dot(p,d),c=dot(p,p)-R*R,q=b*b-c;return q<0.?-1.:-b+sqrt(q);}
vec3 dens(float h){return vec3(exp(-h/8.),exp(-h/1.2)*turb,max(0.,1.-abs(h-25.)/15.));}
vec3 T(vec3 q){return exp(-(bR*q.x+bMe*q.y+bO*q.z));}
vec3 sunT(vec3 p){float g=dot(p,sunD),r2=dot(p,p);if(g<0.&&r2-g*g<Rg*Rg)return vec3(0.);float s=hit(p,sunD,Rt)/10.;vec3 q=vec3(0.);for(int i=0;i<10;i++)q+=dens(length(p+sunD*s*(float(i)+.5))-Rg)*s;return T(q);}
void main(){float a=(uv.x-.5)*2.*PI,v=uv.y*2.-1.,e=max(v*abs(v)*PI*.5,.004);vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a)),p0=vec3(0.,Rg+.05,0.);float t=hit(p0,d,Rt),mu=dot(d,sunD),g=.78;
 float pr=3./(16.*PI)*(1.+mu*mu),pm=3./(8.*PI)*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));vec3 od=vec3(0.),L=vec3(0.);float prev=0.,soft=smoothstep(-.12,.15,sunD.y)*.055,low=.25*smoothstep(-.1,.1,sunD.y);
 for(int i=0;i<24;i++){float k=float(i+1)/24.,nx=t*k*k,ds=nx-prev;vec3 p=p0+d*(prev+ds*.5),q=dens(length(p)-Rg);prev=nx;od+=q*ds*.5;vec3 S=sunT(p),r=bR*q.x;float m=bM*q.y;L+=T(od)*ds*(S*(r*pr+m*pm)+soft*(r+m)*max(S,vec3(low)));od+=q*ds*.5;}
 o=vec4(min(L*vec3(128000.,122000.,118000.),vec3(60000.)),1.);}`;

  /* Bruit 3D répétable : R Perlin-Worley, GBA Worley de fréquences croissantes. */
  const NOISE_FS=H+UTIL+`in vec2 uv;out vec4 o;uniform float z;
vec3 h33(vec3 p,float n){p=mod(p,n);vec3 q=fract(p*vec3(.1031,.103,.0973)+.013*n);q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yxx)*q.zyx);}
float wor(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i;float m=1.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int k=-1;k<2;k++){vec3 g=vec3(x,y,k),r=g+h33(i+g,n)-f;m=min(m,dot(r,r));}return 1.-sqrt(m);}
float per(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i,w=f*f*f*(f*(f*6.-15.)+10.);float r=0.;for(int k=0;k<8;k++){vec3 c=vec3(k&1,(k>>1)&1,(k>>2)&1);vec3 g=h33(i+c,n)*2.-1.;vec3 b=mix(1.-w,w,c);r+=b.x*b.y*b.z*dot(g,f-c);}return r;}
void main(){vec3 p=vec3(uv,z);float a=0.,s=.5;for(float n=4.;n<33.;n*=2.){a+=per(p,n)*s;s*=.5;}a=clamp(a*1.35+.5,0.,1.);
 float w1=wor(p,4.)*.625+wor(p,8.)*.25+wor(p,16.)*.125,w2=wor(p,8.)*.625+wor(p,16.)*.25+wor(p,32.)*.125,w3=wor(p,16.);o=vec4(clamp((a-(1.-w1))/max(w1,.01)*.62+.38*a,0.,1.),w1,w2,w3);}`;

  /* Nuages : une carte de l'hémisphère, recalculée par tuiles. rgb = luminance diffusée, a = transmittance. */
  const CLOUD_FS=H+UTIL+SKYMAP+`in vec2 uv;out vec4 o;uniform sampler3D noise;uniform sampler2D sky;uniform vec4 shape;uniform vec2 drift;uniform vec3 keyD,keyE,amb,under;uniform float cirrus,steps,vis,seed,overcast;
const float RE=6360.;
vec3 dirOf(vec2 q){q=q*2.-1.;float r=dot(q,q);return vec3(2.*q.x,1.-r,2.*q.y)/(1.+r);}
float shell(vec3 d,float h){float b=d.y*RE;return -b+sqrt(b*b+2.*RE*h+h*h);}
float dens(vec3 p,bool fine){float h=(length(vec3(p.x,p.y+RE,p.z))-RE-shape.x)/shape.y;if(h<0.||h>1.)return 0.;
 vec2 w=p.xz-drift;float big=texture(noise,vec3(w*.023+.37,.31)).g*.6+texture(noise,vec3(w*.061+.13,.73)).g*.4;float c=clamp(shape.z+(big-.56)*2.6*(1.-shape.z*.75),0.,1.);
 if(c<.02)return 0.;vec4 n=texture(noise,vec3(w*.19,h*.24*shape.y+.1));float tall=mix(.45,.95,clamp(shape.y/2.6,0.,1.));
 float g=smoothstep(0.,.1,h)*smoothstep(1.,tall*.55,h),s=clamp((n.r*.5+n.g*.5)*1.7-.16,0.,1.15)*g,d=clamp((s-(1.-c))/max(c,.05),0.,1.);
 if(fine&&d>0.){vec4 e=texture(noise,vec3(w*.83+.2,h*1.1*shape.y));float k=mix(1.-e.g,e.b,clamp(h*4.,0.,1.));vec4 e2=texture(noise,vec3(w*2.3+.6,h*2.6*shape.y));k=k*.72+(1.-e2.b)*.28;d=clamp((d-k*.52*(1.-d*.8))/(1.-k*.52*(1.-d*.8)),0.,1.);}
 return d*shape.w;}
float hg(float m,float g){return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*m,1.5));}
void main(){vec3 d=dirOf(uv);if(d.y<.004){d.y=.004;d=normalize(d);}float t0=shell(d,shape.x),t1=min(shell(d,shape.x+shape.y),t0+shape.y*9.+4.);vec3 L=vec3(0.);float T=1.,mu=dot(d,keyD),dist=0.,wsum=0.;
 float n=steps*mix(1.6,1.,d.y),ds=(t1-t0)/n,j=ign(gl_FragCoord.xy+seed*7.3);const float EXT=24.;float ph=mix(hg(mu,.72),hg(mu,-.18),.42)+.018;
 if(t0<46.)for(float i=0.;i<n;i++){float t=t0+(i+j)*ds;vec3 p=d*t;float q=dens(p,true);if(q<.004)continue;float hh=clamp((p.y-shape.x)/shape.y,0.,1.);
  float od=0.,ls=shape.y*.07;vec3 lp=p;for(int k=0;k<5;k++){lp+=keyD*ls;od+=dens(lp,k<2)*ls;ls*=1.75;}
  float beer=exp(-od*EXT),pow1=1.-exp(-q*9.);vec3 S=keyE*(beer*ph*mix(1.,pow1*1.5,.5)*2.+exp(-od*EXT*.22)*.085+exp(-od*EXT*.05)*.045)+amb*(.35+.65*hh)*.75+under*(1.-hh)*(1.-hh)*1.5;
  float a=exp(-q*EXT*ds),w=T*(1.-a);L+=w*S;dist+=w*t;wsum+=w;T*=a;if(T<.012){T=0.;break;}}
 if(cirrus>.02&&d.y>.03){float t=shell(d,8.5);vec2 q=(d.xz*t-drift*2.2);q=mat2(.8,.6,-.6,.8)*q;float a=texture(noise,vec3(q*vec2(.012,.05),.55)).r,b=texture(noise,vec3(q*vec2(.05,.19)+.3,.15)).g,c=smoothstep(.62-cirrus*.16,.98,a*.72+b*.42)*cirrus*.55*smoothstep(.03,.2,d.y);
  L+=T*c*(keyE*(hg(mu,.6)*.9+.05)+amb*.55);T*=1.-c*.75;}
 float far=wsum>0.?dist/wsum:30.,fade=exp(-far/max(vis*1.25,1.));vec3 back=texture(sky,skyUv(vec3(d.x,max(d.y,.02),d.z))).rgb;back=mix(back,amb*.95+under*.5,overcast*.92);float op=1.-T;L=mix(back*op,L,fade);
 o=vec4(L*min(1.,4e4/max(max(L.r,L.g),max(L.b,1.))),T);}`; // près du soleil la luminance dépasse le demi-flottant : borner en gardant la teinte

  const CLOUDS=`
uniform sampler2D cloudA,cloudB;uniform float cloudMix,cloudH;uniform vec2 cloudOffA,cloudOffB;
vec4 cloudAt(sampler2D m,vec3 d,vec2 off){d.y=max(d.y,.012);float h=max(d.y,.05);vec2 k=d.xz-off*h/cloudH;d=normalize(vec3(k.x,d.y,k.y));vec2 q=d.xz/(1.+d.y);return textureLod(m,q*.5+.5,0.);}
vec4 clouds(vec3 d){return mix(cloudAt(cloudA,d,cloudOffA),cloudAt(cloudB,d,cloudOffB),cloudMix);}
`;
  /* Ciel vu : atmosphère, étoiles, astres, nuages. `disc` désactive l'astre pour les reflets rugueux. */
  const SKY=SKYMAP+CLOUDS+`
uniform sampler2D skyT;uniform vec3 sunD,moonD,sunDisc,glow,cityHaze;uniform float nightK,flash,expo,skyGain,overcast;uniform vec3 overC;
vec3 baseSky(vec3 d){vec3 c=texture(skyT,skyUv(vec3(d.x,max(d.y,.003),d.z))).rgb*skyGain;c=mix(c,overC*(.85+.3*max(d.y,0.)),overcast*.92);float hz=pow(1.-clamp(d.y,0.,1.),5.);return c+glow*(.22+1.35*hz);}
vec3 stars(vec3 d){if(nightK<.02||d.y<.02)return vec3(0.);vec3 a=abs(d);vec2 q=a.y>a.x&&a.y>a.z?d.xz/a.y:a.x>a.z?d.zy/a.x+7.:d.xy/a.z+13.;vec2 g=q*85.,i=floor(g),f=g-i-.5;vec3 r=h32(i);if(r.z<.965)return vec3(0.);f-=(r.xy-.5)*.7;float s=exp(-dot(f,f)*70.)*pow((r.z-.965)/.035,6.)*1.4;
 return mix(vec3(1.,.82,.62),vec3(.68,.82,1.2),r.x)*s*7.*nightK*smoothstep(.02,.35,d.y);}
vec3 skyAt(vec3 d,float disc){if(skyGain<.5)return overC*(.45+.25*max(d.y,0.))*expo;vec3 c=baseSky(d);vec4 k=d.y>-.02?clouds(d):vec4(0.,0.,0.,1.);
 if(disc>0.){float m=dot(d,sunD);c+=sunDisc*smoothstep(.99998,.999992,m)*disc;float mm=dot(d,moonD);if(mm>.99985){vec3 t=normalize(cross(moonD,vec3(0.,1.,0.))),b=cross(t,moonD);vec2 q=vec2(dot(d,t),dot(d,b))/.0135;float r=dot(q,q);if(r<1.){vec3 n=vec3(q,sqrt(1.-r));float l=smoothstep(-.05,.35,dot(n,normalize(vec3(.62,.2,.75)))),s=.72+.28*smoothstep(.35,.6,h21(floor(q*5.+20.))*.5+.5*sin(q.x*5.+sin(q.y*7.)));c+=vec3(1.,.96,.88)*l*s*(4.+60.*nightK)*disc;}}
  c+=vec3(.75,.85,1.)*nightK*(exp(-(1.-mm)*900.)*1.1+exp(-(1.-mm)*70.)*.16);c+=stars(d);}
 c=c*k.a+k.rgb;c+=vec3(.75,.85,1.2)*flash*(1.-k.a*.75)*(6.);return c*expo;}
`;
  /* Brume : portée visuelle au sol, décroissance en altitude, couleur = ciel à l'horizon dans la même direction. */
  const HAZE=`
uniform vec3 eye;uniform vec2 haze;uniform vec3 hazeTint;
/* Perspective aérienne : les molécules d'air éteignent le bleu cinq fois plus que le rouge (coefficients de Rayleigh, par mètre) ;
 * leur part verte est retirée de la brume, dont la visibilité réglée ne change donc pas. */
vec3 hazeT(vec3 p){vec3 v=p-eye;float d=length(v),k=v.y/haze.y,a=exp(-max(eye.y,0.)/haze.y);float i=abs(k)<.01?1.:(1.-exp(-k))/k;return exp(-(vec3(max(haze.x-13.6e-6,0.))+vec3(5.8e-6,13.6e-6,33.1e-6))*a*d*i);}
vec3 hazeC(vec3 v){vec3 d=normalize(v);d.y=max(d.y*.35,.012);return (baseSky(normalize(d))*(1.-overcast*.15)+cityHaze)*hazeTint*expo;}
`;
  const LIT=`
uniform mediump sampler2DArrayShadow shadowT;uniform mat4 shM0,shM1;uniform float shOn,shRes,shN,shLift,soft;uniform vec3 keyD,keyE,ambUp,ambMid,ambDn;uniform sampler3D gridT;uniform vec4 gridP;uniform sampler2D terrT;uniform vec4 terrP;
float ground(vec2 p){vec2 q=(p-terrP.xy)/terrP.z;vec2 s=vec2(textureSize(terrT,0));if(terrP.w<.5)return -999.;q=clamp(q,vec2(0.),s-1.001);ivec2 i=ivec2(q);vec2 f=q-vec2(i);float a=texelFetch(terrT,i,0).r,b=texelFetch(terrT,i+ivec2(1,0),0).r,c=texelFetch(terrT,i+ivec2(0,1),0).r,d=texelFetch(terrT,i+ivec2(1,1),0).r;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float tap(vec3 q,float l){return texture(shadowT,vec4(q.xy,l,q.z));}
float shadow(vec3 p,vec3 n){if(shOn<.01)return 1.;float nl=max(dot(n,keyD),0.);p+=keyD*shLift;vec3 q=(shM0*vec4(p+n*(.035+.09*(1.-nl)),1.)).xyz*.5+.5;float l=0.,px=1./shRes,s=0.;vec2 e=abs(q.xy-.5);float m=max(e.x,e.y);
 if(m>.485){if(shN<1.5)return 1.;q=(shM1*vec4(p+n*(.16+.35*(1.-nl)),1.)).xyz*.5+.5;l=1.;e=abs(q.xy-.5);m=max(e.x,e.y);if(m>.49||q.z>1.)return 1.;}
 float a=ign(gl_FragCoord.xy)*6.283;
 /* Pénombre : plus l'obstacle est loin du sol, plus le bord de l'ombre est doux. La carte ne rend que des comparaisons : trois
  * comparaisons décalées de 1,2, 5 et 14 m disent à quelle distance se trouve ce qui cache le soleil. */
 if(soft>.5){float mz=1./420.,c0=tap(q,l),f1=0.,f2=0.,f3=0.,w=c0;for(int i=0;i<4;i++){float g=a+float(i)*1.5708;vec2 e=vec2(cos(g),sin(g))*px*(l>.5?2.:6.);w+=tap(q+vec3(e,0.),l);f1+=1.-tap(q+vec3(e*.7,-1.2*mz),l);f2+=1.-tap(q+vec3(e*.8,-5.*mz),l);f3+=1.-tap(q+vec3(e,-14.*mz),l);}
  if(w>4.99)return 1.;float D=.35+f1*.45+f2*1.6+f3*3.2,R=clamp(D*.011/((l>.5?460.:68.)*px),1.1,l>.5?2.6:9.)*px;for(float i=0.;i<soft;i++){float g=a+i*2.39996,h=sqrt((i+.5)/soft);s+=tap(q+vec3(cos(g)*h*R,sin(g)*h*R,0.),l);}s/=soft;return mix(1.,s,shOn*(l>.5||shN<1.5?smoothstep(.49,.43,m):1.));}
 vec2 r=vec2(cos(a),sin(a))*px*1.35;s=tap(q,l)*2.+tap(q+vec3(r,0.),l)+tap(q-vec3(r,0.),l)+tap(q+vec3(-r.y,r.x,0.),l)+tap(q-vec3(-r.y,r.x,0.),l);s/=6.;
 return mix(1.,s,shOn*(l>.5||shN<1.5?smoothstep(.49,.43,m):1.));}
float cloudShade(vec3 p){vec2 o=p.xz*.001;float h=max(keyD.y,.08);vec2 k=keyD.xz+o*h/cloudH;vec3 d=normalize(vec3(k.x,keyD.y,k.y));return mix(1.,smoothstep(0.,.9,clouds(d).a),.88);}
uniform vec4 beamP[6];uniform vec3 beamD[6];uniform int beamN;
/* Feux de croisement : cône doux, éclairement en lux au point p. */
vec3 beams(vec3 p,vec3 n){float s=0.;for(int i=0;i<beamN;i++){vec3 v=p-beamP[i].xyz;float d2=dot(v,v),d=sqrt(d2);if(d>46.)continue;v/=d;float c=smoothstep(.80,.985,dot(v,beamD[i]));s+=beamP[i].w*c/(d2+2.)*smoothstep(46.,28.,d)*clamp(dot(n,-v)*1.4+.12,0.,1.);}return vec3(1.,.93,.80)*s;}
vec3 gridAt(vec3 p,vec3 n,out vec3 dir){float g=ground(p.xz);if(g<-900.)g=0.;float hh=max(p.y-g,0.),y=hh<1.?0.:hh<5.?(hh-1.)/4.:hh<12.?1.+(hh-5.)/7.:2.+min((hh-12.)/12.,1.);vec3 q=vec3((p.xz+n.xz*1.6-gridP.xy)*gridP.z+.5,(y+.5)/4.);dir=vec3(0.);if(any(lessThan(q.xy,vec2(.005)))||any(greaterThan(q.xy,vec2(.995))))return vec3(0.);
 vec3 c=texture(gridT,q).rgb;float e=gridP.z*3.2;float x=luma(texture(gridT,q+vec3(e,0.,0.)).rgb)-luma(texture(gridT,q-vec3(e,0.,0.)).rgb),z=luma(texture(gridT,q+vec3(0.,e,0.)).rgb)-luma(texture(gridT,q-vec3(0.,e,0.)).rgb);dir=vec3(x,.55*luma(c),z)/(luma(c)+1e-4);return c*.55*(1.-smoothstep(24.,40.,hh));}
`;
  const SEA_FS=H+W_.SEA_MAIN+UTIL+SKY+HAZE+LIT+W_.SURFACE+W_.SEA_BODY;
  /* Parois raides : la photo prise du ciel s'y étire. Calcaire interprété — lits, fissures, grain — sur la teinte photographiée.
   * La végétation photographiée garde son aspect. Chaque échelle s'efface avec la distance : la texture n'a pas de niveaux. */
  const ROCK=`float bed(vec3 q,float f1,float f2){float w=texture(noise,q*.021).r;float b=texture(noise,vec3(w*1.3,q.y*.055+w*.55,.37)).r*.55+texture(noise,q.zxy*vec3(.071,.019,.071)).g*.45;return b+(texture(noise,q*vec3(.23,.11,.23)).r-.5)*.55*f1+(texture(noise,q*1.13).g-.5)*.4*f2;}
void rock(inout vec3 c,inout vec3 n,vec3 q,float d,float amp){float k=smoothstep(.93,.70,n.y)*smoothstep(1.10,.98,c.g/max(c.r,.002));if(k<.01)return;float f1=smoothstep(520.,140.,d),f2=smoothstep(70.,12.,d),h=bed(q,f1,f2),e=mix(1.6,.22,f2);vec3 g=vec3(bed(q+vec3(e,0.,0.),f1,f2),bed(q+vec3(0.,e,0.),f1,f2),bed(q+vec3(0.,0.,e),f1,f2))-h;g-=n*dot(g,n);n=normalize(n-g*amp*k*mix(1.6,2.6,f1));c=mix(c,mix(c,vec3(luma(c))*vec3(1.05,1.,.92),.3)*(.56+1.1*h),k);}
`;
  const AERIAL=`
uniform sampler2D photoT,overT;uniform float photoK;uniform vec4 overP;
/* Photo aérienne IGN (BD ORTHO) : cellule proche à 25 cm, sinon vue d'ensemble. b : flou voulu, en niveaux. .a = disponible. */
float sandK=0.;vec4 aerial(vec2 p,vec2 o,vec2 a,float b){vec2 u=(p-o)/250.+.5,w=(a-overP.xy)/max(overP.zw,vec2(1.));vec2 m=min(w,1.-w);float k=overP.z>1.?step(0.,min(m.x,m.y)):0.;vec4 c=vec4(pow(texture(overT,w,max(b-2.6,0.)).rgb,vec3(2.2)),k);if(photoK>.5){vec4 q=texture(photoT,clamp(u,vec2(.0005),vec2(.9995)),b);sandK=clamp((1.-q.a)*2.,0.,1.);c=vec4(pow(q.rgb,vec3(2.2)),1.);}float l=luma(c.rgb);c.b=min(c.b,max(c.r,c.g)*1.04);c.g=max(c.g,min(c.r,c.b));c.rgb=mix(vec3(l),c.rgb,1.12)*.82;return c;}
`;
  /* Bâti proche, sol et objets natifs. */
  const CITY_VS=H+`layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aQ;uniform mat4 vp;uniform vec2 off;uniform float dyn,wind;uniform float time;
out vec3 wp,vn,vc;out vec2 quv;flat out vec4 info;void main(){vec3 p=aP+vec3(off.x,0.,off.y);wp=p;vn=normalize(aN.xyz);vc=dyn>.5?aC.rgb:aC.rgb*2.;float mat=dyn>.5?(max(aC.r,max(aC.g,aC.b))>=1.25?4.:12.):floor(aC.a*255./16.+.5),layer=dyn>.5?0.:floor(aN.w*127.+.5);quv=aQ.xy;info=vec4(mat,layer,aQ.zw*25.5);if(mat>9.5&&mat<10.5){float s=sin(time*1.7+p.x*.35+p.z*.27+aQ.x*6.)*.6+sin(time*3.9+p.x*1.3+p.y*.9)*.25;p.xz+=vec2(s,s*.6)*(.015+wind*.16)*(.4+aQ.y);wp=p;}gl_Position=vp*vec4(p,1.);gl_Position.z-=gl_Position.w*layer*2.4e-7;}`;
  const CITY_FS=H+UTIL+SKY+HAZE+LIT+AERIAL+`
in vec3 wp,vn,vc;in vec2 quv;flat in vec4 info;layout(location=0) out vec4 o;layout(location=1) out vec4 g1;uniform sampler3D noise;uniform vec2 anchor,off;uniform float time,wet,rain,awakeK,lampK,detail,rooms,ssrOn,calm,shCast,flipK;uniform vec4 nit;
`+W_.SURFACE+X_.MATTER+`
vec3 lin(vec3 c){return pow(max(c,vec3(0.)),vec3(2.2));}
/* Pièce éclairée derrière une vitre : boîte de 3,4 × 2,7 × 3,8 m, plafonnier, mobilier suggéré. Fiction assumée. */
vec3 room(vec2 q,vec2 size,vec3 v,vec3 n,float id,vec3 tint){vec3 t=vec3(n.z,0.,-n.x);vec3 d=vec3(dot(v,t),v.y,max(-dot(v,n),.05));vec3 B=vec3(3.4,2.7,2.6+1.6*h11(id+3.)),p=vec3((q.x-.5)*size.x+B.x*(.35+.3*h11(id)),q.y*size.y+.85,0.);
 vec3 inv=1./(abs(d)+1e-4)*sign(d+1e-5),k=(step(vec3(0.),d)*B-p)*inv;float m=min(k.x,min(k.y,k.z));vec3 h=p+d*m,nn=m==k.x?vec3(-sign(d.x),0.,0.):m==k.y?vec3(0.,-sign(d.y),0.):vec3(0.,0.,-1.);
 vec3 lamp=vec3(B.x*.5,B.y-.35,B.z*.55),l=lamp-h;float e=max(dot(normalize(l),nn),0.)*1.7/(dot(l,l)+.35)+.16;vec3 w=mix(vec3(.62,.55,.47),h32(vec2(id,7.))*.45+.3,.55);if(nn.y>.5)w=vec3(.24,.17,.11);
 if(nn.z<-.5){float s=step(h.y,.95+.7*h11(id+floor(h.x*1.4)))*step(.3,h11(id+9.));w=mix(w,w*.32,s);float a=step(abs(h.x-B.x*.62),.42)*step(abs(h.y-1.65),.3);w=mix(w,h32(vec2(id,21.)),a*.7);}
 vec3 c=w*e*tint;float dd=length(cross(lamp-p,d))/max(length(d),1e-3);c+=tint*smoothstep(.17,.1,dd)*1.6*step(dot(lamp-p,d),m*dot(d,d));return c;}
${ROCK}/* sable : trois échelles tournées et sans rapport entier, pour qu'aucun motif ne se répète */float sandH(vec2 a){vec2 q=mat2(.83,.56,-.56,.83)*a,r=mat2(.42,-.91,.91,.42)*a;return texture(noise,vec3(a*.217,.71)).r*.45+texture(noise,vec3(q*.463,.23)).r*.35+texture(noise,vec3(r*1.071,.47)).r*.2;}
void main(){if(flipK>.5&&wp.y<.03)discard;vec3 n=normalize(vn);int mat=int(info.x+.5);vec3 V=normalize(wp-eye);float dist=length(wp-eye);
 if(mat==7){if(wp.y<.3&&nearAt(wp.xz,1.).y>.9)discard;o=vec4(seaShade(wp,wp.xz,0.,V,dist,g1),1.);return;}
if((mat==5||mat==6||mat==0)&&n.y>.8&&wp.y<.3&&nearAt(wp.xz,1.).y>.9)discard;
vec3 c=mat==5||mat==6||mat==0&&n.y>.8?pow(max(vc,vec3(0.)),vec3(1.5))*.92:lin(vc);if(mat==9&&info.y>.5&&n.y>.7)c=mix(c,vec3(.058,.092,.029),.8);/* pelouse : réflectance d'herbe, la teinte native tirait vers le bleu */vec2 A=wp.xz+anchor;float rough=.85,refl=0.,spec=.04;vec3 em=vec3(0.);float gy=ground(wp.xz),hh=wp.y-gy,near=smoothstep(90.,18.,dist)*detail;
 float up=smoothstep(.6,.92,n.y),expo2=wet*up,ao=1.,mk=smoothstep(120.,35.,dist)*matK;const vec3 UP=vec3(0.,1.,0.),EX=vec3(1.,0.,0.),EZ=vec3(0.,0.,1.);
 if(mat==1){vec2 t=vec2(n.z,-n.x);float u=dot(A,t),y=wp.y;vec3 a=texture(noise,vec3(u*.045,y*.045,.2)).rgb,b=texture(noise,vec3(u*.42,y*.42,.6)).rgb;float run=texture(noise,vec3(u*.31,y*.018,.85)).g;c*=.80+.34*a.r;c*=mix(1.,.72+.5*b.g,.45+.55*near);c*=1.-.36*smoothstep(.48,.8,run)*detail;c*=mix(1.,.62,smoothstep(1.4,0.,hh)*.8);
  float key=h21(floor(vc.rg*61.));if(key>.86&&near>.01){vec2 q=vec2(u,y)/vec2(.92,.44);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5),w=fwidth(q)*1.2+.012;float j=max(smoothstep(.5-w.x,.5,f.x),smoothstep(.5-w.y*1.6,.5,f.y));c*=1.-.3*j*near;c*=1.+.12*(h21(floor(q))-.5)*near;}
  float e=.02;vec3 tn=vec3(t.x,0.,t.y);float bx=texture(noise,vec3((u+e)*.42,y*.42,.6)).g-b.g,by=texture(noise,vec3(u*.42,(y+e)*.42,.6)).g-b.g;n=normalize(n-(tn*bx+vec3(0.,1.,0.)*by)*near*1.1);ao=matter(c,n,rough,key>.86?vec2(u,y)/vec2(2.76,1.76):key>.70?vec2(u,y)/3.:vec2(u,y)/2.2,key>.86?1.:key>.70?2.:0.,tn,UP,mk,.85,.6);c*=1.-.28*wet*(1.-.4*smoothstep(3.,14.,hh));rough=mix(rough,rough*.62,wet*.5);}
 else if(mat==5||mat==6||mat==0&&n.y>.8||mat==9&&n.y>.8&&(info.y>.5||abs(wp.y-ground(wp.xz))<.4)){vec3 a=texture(noise,vec3(A*.021,.4)).rgb,b=texture(noise,vec3(A*.33,.1)).rgb;c*=.74+.46*a.r;c*=.82+.36*b.g;
  if(mat==6){float g=h21(floor(A*38.));c*=1.+.35*(g-.5)*smoothstep(16.,3.,dist)*detail;float k=abs(texture(noise,vec3(A*.055,.77)).r-.5);c*=1.-.45*smoothstep(.012,.0,k)*near;c*=1.-.3*smoothstep(.66,.8,a.g);rough=.8;}
  else if(mat==5){float cl=luma(c);c=mix(vec3(1.02,1.,.95)*cl,c,.4)*mix(2.2,1.,smoothstep(.05,.2,cl));vec2 q=A/vec2(.8,.6);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5),w=fwidth(q)*1.3+.012;float j=max(smoothstep(.5-w.x,.5,f.x),smoothstep(.5-w.y,.5,f.y));c*=1.-.34*j*near;c*=1.+.2*(h21(floor(q))-.5)*near;rough=.82;}
  if(photoK>-.5){/* chaussée (la plus sombre) et trottoir (le plus clair) gardent leur dessin ; pelouse, terre et esplanade suivent la photo */float tone=max(vc.r,max(vc.g,vc.b));bool lane=tone<.135,pave=lane||(mat==6||info.y>.5)&&tone>.29;vec4 ph=aerial(wp.xz,off,A,lane?3.5:0.);float g=lane?.45:pave?mix(.35,.75,smoothstep(12.,60.,dist)):mix(.74,.96,smoothstep(5.,35.,dist));vec3 q=ph.rgb*(.78+.44*b.g)*(1.+.3*(h21(floor(A*26.))-.5)*near);
   /* en ville, le vert hors pelouse déclarée est une couronne d'arbre, pas de l'herbe */bool crown=photoK>.6&&photoK<.9&&!(vc.g>vc.r*1.08&&vc.g>vc.b*1.05);if(pave||crown){float v=smoothstep(1.,1.12,ph.g/max(max(ph.r,ph.b),.003));q=mix(q,vec3(1.,.95,.87)*max(luma(q),crown?.075:.05),v);} // couronne d'arbre photographiée au-dessus d'une voie : le bitume reste gris
   if(ph.g>ph.r*1.02&&ph.g>ph.b*1.12&&!pave&&!crown){vec2 A2=mat2(.8,.6,-.6,.8)*A;float t=texture(noise,vec3(A*.83,.35)).g*.6+texture(noise,vec3(A2*1.37,.15)).r*.4,u2=texture(noise,vec3(A2*3.1,.65)).r*.6+texture(noise,vec3(A*5.3,.85)).g*.4;q*=1.+(.9*(t-.5)+.7*(u2-.5))*near;n=normalize(n+vec3(t-.5,0.,u2-.5)*.7*near);rough=.95;}c=mix(c,q,g*ph.a);if(!pave)rock(c,n,vec3(A.x,wp.y,A.y),dist,1.);
   /* la plage dessinée par OSM s'arrête avant l'eau : la frange basse voisine est du sable, un mur ou un quai plus haut n'en reçoit pas */
   sandK=mix(clamp(sandK*2.4,0.,1.),clamp(sandK*2.-1.,0.,1.),smoothstep(1.1,1.9,wp.y));
   if(sandK>.01){float s1=texture(noise,vec3(A*.16,.3)).g,s2=sandH(A),gr=h21(floor(A*170.)),tide=smoothstep(1.3,.5,wp.y+(s1-.5)*.5);vec3 sd=vec3(.66,.555,.405)*(.78+.24*s1+.24*s2)*(1.+.22*(gr-.5)*near);sd=mix(sd,vec3(.30,.235,.155)*(.85+.3*s1),tide*.8);
    /* sable remué par les pas, tassé et lissé par la vague */vec2 e2=vec2(.05,0.);vec2 dn=vec2(sandH(A+e2)-s2,sandH(A+e2.yx)-s2);n=normalize(n-vec3(dn.x,0.,dn.y)*3.*near*(1.-tide*.8)*sandK);c=mix(c,sd,sandK);rough=mix(rough,mix(.97,.5,tide),sandK);}}
  {float tn=max(vc.r,max(vc.g,vc.b)),b0=1.-sandK;bool lane=mat==6||photoK>-.5&&tn<.135;ao=matter(c,n,rough,lane?A/1.5:mat==5?A/vec2(3.2,2.4):A/2.1,lane?3.:mat==5?4.:6.,EX,EZ,mk*b0*(lane||mat==5?1.:.55),lane?.8:.7,lane?.5:.55);}
  float hollow=texture(noise,vec3(A*.047,.93)).g*.6+a.r*.4,pud=smoothstep(.60-.16*wet,.66-.12*wet,hollow)*smoothstep(.25,.8,wet)*up;c*=mix(1.,.52,wet);rough=mix(mix(rough,.34,wet*.75),.03,pud);spec=mix(spec,.05,pud);refl=max(pud*.95,wet*.38)*up;n=normalize(mix(n,normalize(vn),max(pud*.95,wet*.35)));
  if(rain>.05&&pud>.05&&dist<26.){vec2 q=A*2.6;vec2 r=vec2(0.);for(int k=0;k<2;k++){vec2 i=floor(q)+float(k)*17.,f=fract(q)-.5;float s=h21(i),p=fract(time*1.15+s),d=length(f-(h32(i).xy-.5)*.4),w=sin((d-p*.55)*46.)*smoothstep(.09,0.,abs(d-p*.55))*(1.-p);r+=normalize(f+1e-4)*w;q=q*1.37+3.1;}n=normalize(n+vec3(r.x,0.,r.y)*.16*rain*pud*(1.-calm));}
  else if(wet>.02&&pud<.5){vec2 q=(b.rb-.5);n=normalize(n+vec3(q.x,0.,q.y)*.12*near);}}
 else if(mat==8){vec3 a=texture(noise,vec3(A*.05,.5)).rgb;bool tile=vc.r>vc.b*1.3;if(photoK>-.5){vec4 ph=aerial(wp.xz,off,A,0.);c=mix(c*(.72+.5*a.r),ph.rgb*(.86+.28*texture(noise,vec3(A*.6,.2)).g),ph.a*.96);tile=c.r>c.b*1.35&&n.y<.985;}else c*=.72+.5*a.r;if(tile&&mk>.02){vec2 sl=normalize(n.xz+vec2(1e-4,0.)),al=vec2(-sl.y,sl.x);vec3 cs=c;ao=matter(cs,n,rough,vec2(dot(A,al)/1.26,dot(A,sl)/1.5),5.,vec3(al.x,0.,al.y),normalize(vec3(sl.x,-length(n.xz)/max(n.y,.2),sl.y)),mk,.95,.8);c=cs*mix(1.,1.18,mk);c*=1.+.30*(h21(floor(vec2(dot(A,al)*4.762,dot(A,sl)*2.667)))-.5)*mk;}
  else if(tile){vec2 s=abs(n.x)>abs(n.z)?A.yx:A.xy;float w=sin(s.x*30.)*.5+.5,f=smoothstep(42.,10.,dist)*detail;c*=1.-.4*w*f;c*=1.+.35*(h21(floor(s*vec2(4.77,2.6)))-.5)*f;}rough=mix(.9,.5,wet);refl=0.;}
 else if(mat==10){vec3 q=vec3(A.x,wp.y,A.y);float a=texture(noise,q*.55).g,b=texture(noise,q*1.7).g,h=a*.45+b*.55;if(dist<140.&&h<mix(.40,.30,smoothstep(20.,140.,dist)))discard;vec3 j=vec3(b,texture(noise,q.zxy*1.7).g,texture(noise,q.yzx*1.7).g)-.5;n=normalize(n+j*1.5);c*=.45+1.1*h;em=c*keyE/PI*max(dot(-n,keyD),0.)*.30*vec3(1.05,1.1,.5)*(shCast>.5?mix(.22,1.,shadow(wp,vec3(0.)))*cloudShade(wp):1.);rough=.7;}
 else if(mat==11){float s=texture(noise,vec3(A*2.2,wp.y*.6)).g;c*=.55+.9*s;rough=.92;bool sx=abs(n.x)>abs(n.z);if(abs(n.y)<.8)ao=matter(c,n,rough,vec2(sx?A.y:A.x,wp.y)/vec2(.9,1.8),8.,sx?EZ:EX,UP,mk,1.,.75);}
 else if(mat==9){vec3 a=texture(noise,vec3(A*.4,wp.y*.4)).rgb;c*=.6+.8*a.g;rough=.95;}
 else if(mat==2||mat==3){vec2 sz=max(info.zw,vec2(.1));vec2 mid=wp.xz-vec2(n.z,-n.x)*(quv.x-.5)*sz.x+anchor;float id=floor(mid.x*2.1)+floor(mid.y*2.3)*31.+floor((wp.y-quv.y*sz.y)*1.3)*173.;float r1=h11(id+.5);bool whole=sz.x>.55&&sz.y>.55;
  bool on=mat==3&&(!whole||r1<awakeK);vec3 tint=vc/max(max(vc.r,vc.g),max(vc.b,.01));tint=lin(tint);bool neon=vc.b>1.;vec2 e=min(quv,1.-quv)*sz;float fr=whole?max(smoothstep(.07,.05,min(e.x,e.y)),smoothstep(.035,.02,abs(quv.x-.5)*sz.x)):0.;float amount=neon?nit.y*.5:nit.x*(.55+.9*h11(id+4.));
  c=vec3(.012,.016,.02);if(on){vec3 k=whole&&rooms>.5&&dist<70.?mix(room(quv,sz,V,n,id,mix(vec3(1.),tint,neon?.9:.72))*1.45,tint,smoothstep(38.,70.,dist)*.85):tint*(whole?.9:1.6);float cur=whole&&rooms>.5?step(quv.x,.5*h11(id+6.))*step(.45,h11(id+8.)):0.;k=mix(k,tint*(.42+.12*sin(quv.x*sz.x*46.)),cur);em=k*amount*mix(.35,1.,lampK);}
  c=mix(c,vec3(.16,.155,.145),fr);em*=1.-fr;rough=.07;refl=0.;spec=fr>.5?.04:.06;
  if(fr<.5){vec3 R=reflect(V,n);float F=spec+(1.-spec)*pow(1.-max(dot(-V,n),0.),5.);vec3 s=R.y>-.05?skyAt(R,0.):ambDn*expo;float low=smoothstep(.35,-.05,R.y);s=mix(s,ambMid*.45*expo,low*.7);em+=s*F/expo;}}
 else if(mat==4){vec3 t=vc/max(max(vc.r,vc.g),max(vc.b,.01));em=lin(t)*nit.z*mix(.45,1.,lampK);c=lin(t)*.15;}
 else if(mat==12){rough=.6;c*=1.-.15*wet;}
 if(n.y<.6&&wp.y<.8&&wp.y>-.5&&shoreAt(wp.xz)>1.){float a=texture(noise,vec3(A*.5,wp.y)).g;c*=mix(vec3(.26,.32,.22),vec3(1.),smoothstep(.12,.62,wp.y+(a-.5)*.4));} // ligne d'eau des quais
 else if(up>.5&&wp.y<1.1&&gy<1.1&&shoreAt(wp.xz)+shoreAt(wp.xz+vec2(9.,0.))+shoreAt(wp.xz-vec2(9.,0.))+shoreAt(wp.xz+vec2(0.,9.))+shoreAt(wp.xz-vec2(0.,9.))>1.){float w=smoothstep(1.,.35,wp.y+(texture(noise,vec3(A*.09,.3)).g-.5)*.5);c*=mix(1.,.62,w);rough=mix(rough,.35,w);} // sable et béton mouillés par la vague
 if(mat!=2&&mat!=3&&mat!=4)c=clamp(c,vec3(.015),vec3(.88)); // albédo mesurable, du bitume neuf au plâtre blanc
 float nl=dot(n,keyD),sh=nl>0.&&shCast>.5?shadow(wp,normalize(vn))*cloudShade(wp):nl>0.?1.:0.;vec3 L=c/PI*keyE*max(nl,0.)*sh*mix(.72,1.,ao);vec3 amb=n.y>0.?mix(ambMid,ambUp,n.y):mix(ambMid,ambDn,-n.y);float sky=mix(.74,1.,smoothstep(0.,16.,hh));L+=c*amb*sky*ao;
 // lumière renvoyée par le sol et les façades au soleil : ce qui éclaire une rue à l'ombre
 L+=c/PI*keyE*max(keyD.y,0.)*vec3(1.,.88,.70)*(n.y>.5?.10:.12)*mix(1.,.55,smoothstep(4.,40.,hh));
 vec3 gd;vec3 E=gridAt(wp,normalize(vn),gd);float gl=clamp(dot(n,normalize(gd+vec3(0.,.12,0.)))*.95+.34,.05,1.25);L+=c/PI*(E*gl*mix(.6,1.,ao)+beams(wp,n)*(1.+wet*up*.6));
 // soleil renvoyé par les vagues sur les quais, les piles et les coques : même champ de rides que la surface
 if(matK>.5&&n.y<.7&&wp.y<5.&&wp.y>-.5&&keyD.y>.05&&dist<140.){vec2 w=wp.xz+normalize(vn).xz*(2.+wp.y);if(shoreAt(w)>.5){vec2 t=vec2(n.z,-n.x);float k=caustic(vec2(dot(A,t),wp.y*1.7+dot(A,vec2(t.y,-t.x))),1.6+wp.y*.5,seaK.y)-.72;L+=c/PI*keyE*keyD.y*max(k,0.)*.16*exp(-max(wp.y,0.)/1.7)*(shCast>.5?cloudShade(wp):1.)*smoothstep(140.,90.,dist)*(1.-wet*.6);}}
 vec3 Hh=normalize(keyD-V);float a2=pow(max(rough,.05),4.),nh=max(dot(n,Hh),0.),q2=nh*nh*(a2-1.)+1.;L+=keyE*max(nl,0.)*sh*min(a2/(PI*q2*q2),60.)*.25*(spec+(1.-spec)*pow(1.-max(dot(Hh,-V),0.),5.));
 if(wet>.05&&up>.4)L+=E*gl*.05*wet*(1.-rough);
 float F=spec+(1.-spec)*pow(1.-max(dot(-V,n),0.),5.);if(refl>.01&&ssrOn<.5){vec3 R=reflect(V,n);R.y=abs(R.y);L=mix(L,skyAt(R,0.)/expo*mix(.55,1.,sky)*.8,F*refl);}
 L+=em;vec3 col=L*expo;vec3 T=hazeT(wp);col=col*T+hazeC(V*dist)*(1.-T);o=vec4(min(col,vec3(900.)),1.);g1=vec4(refl*F*T.g,rough*.49,n.xz*.5+.5);}`;

  /* Volumes éloignés (emprises OSM) et relief IGN. */
  const FAR_VS=H+`layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;uniform mat4 vp;uniform vec3 off;uniform float dyn;out vec3 wp,vn,vc;flat out float mat;void main(){wp=aP+off;vn=aN.xyz;vc=aC.rgb*2.;mat=dyn>.5?20.:floor(aN.w*127.+.5);gl_Position=vp*vec4(wp,1.);}`;
  const FAR_FS=H+UTIL+SKY+HAZE+LIT+AERIAL+`in vec3 wp,vn,vc;flat in float mat;layout(location=0) out vec4 o;layout(location=1) out vec4 g1;uniform sampler3D noise;uniform vec2 anchor;uniform float awakeK,lampK,wet,time,edge;uniform vec4 nit,bounds;
uniform float flipK;
${ROCK}void main(){if(flipK>.5&&wp.y<.03)discard;vec3 n=normalize(vn);vec3 V=wp-eye;float d=length(V);V/=d;if(mat<15.&&dot(n,V)>0.)n=-n;vec2 A=wp.xz+anchor;vec3 c=pow(vc,vec3(2.2)),em=vec3(0.);float hh=wp.y-ground(wp.xz);
 if(mat>15.){vec3 a=texture(noise,vec3(A*.004,.4)).rgb,b=texture(noise,vec3(A*.02,.7)).rgb;c=mix(vec3(.12,.115,.10),vec3(.06,.085,.04),smoothstep(.42,.62,a.r+.25*(b.g-.5)));c*=.7+.6*b.r;vec4 ph=aerial(vec2(0.),vec2(0.),A,0.);c=mix(c,ph.rgb,ph.a);rock(c,n,vec3(A.x,wp.y,A.y),d,1.);c*=1.-.35*wet;}
 else if(mat<1.5){vec2 t=vec2(n.z,-n.x);float u=dot(A,t),y=hh-.6;vec3 a=texture(noise,vec3(u*.045,wp.y*.045,.2)).rgb;c*=.78+.36*a.r;vec2 q=vec2(u/3.6,y/3.05),i=floor(q),f=fract(q);float w=smoothstep(1700.,420.,d),win=step(abs(f.x-.5),.155)*step(abs(f.y-.58),.19)*step(0.,q.y);float r=h21(i+floor(A.x/60.)*7.);
  float lit=step(r,.55*awakeK)*lampK;vec3 warm=vec3(1.,.36,.075);float s=h11(r*91.);if(s>.86)warm=s>.93?vec3(.02,.75,1.):vec3(1.,.03,.6);float cov=mix(.118,win,w);c=mix(c,vec3(.015),cov*.9);em=warm*nit.x*cov*mix(.55*awakeK*lampK,lit,w)*mix(.5,.8,w);}
 else {vec3 a=texture(noise,vec3(A*.03,.5)).rgb;c*=.7+.5*a.r;vec4 ph=aerial(vec2(0.),vec2(0.),A,0.);c=mix(c,ph.rgb,ph.a*.9);}
 float nl=max(dot(n,keyD),0.);vec3 L=c/PI*keyE*nl*cloudShade(wp)*mix(1.,.72,step(mat,1.5))+c*(n.y>0.?mix(ambMid,ambUp,n.y):ambMid)*.8;if(mat>15.&&mat<25.||hh<6.)L+=c/PI*vec3(1.,.55,.32)*lampK*2.2;
 L+=em;vec3 T=hazeT(wp);vec2 m=min(wp.xz-bounds.xy,bounds.zw-wp.xz);if(edge>1.5&&min(m.x,m.y)>25.)discard;if(edge>.5&&edge<1.5&&mat<25.)T*=smoothstep(0.,260.,min(m.x,m.y));vec3 col=L*expo*T+hazeC(V*d)*(1.-T);o=vec4(min(col,vec3(900.)),1.);g1=vec4(0.,.49,.5,.5);}`;
  const DEPTH_VS=H+'layout(location=0) in vec3 aP;uniform mat4 vp;uniform vec2 off;uniform vec4 hide;out float k;void main(){vec3 p=aP+vec3(off.x,0.,off.y);k=hide.w>.5?distance(p,hide.xyz)-1.1:1.;gl_Position=vp*vec4(p,1.);}';
  const DEPTH_FS=H+'in float k;void main(){if(k<0.)discard;}';
  const SKYDRAW_FS=H+UTIL+SKY+`in vec2 uv;layout(location=0) out vec4 o;layout(location=1) out vec4 g1;uniform vec3 fx,fy,fz,hazeTint;uniform float veil;void main(){vec2 q=uv*2.-1.;vec3 d=normalize(fz+fx*q.x+fy*q.y);vec3 c=skyAt(d,1.);vec3 h=(baseSky(normalize(vec3(d.x,max(d.y*.35,.012),d.z)))*(1.-overcast*.15)+cityHaze)*hazeTint*expo;c=mix(c,h,max(veil*exp(-max(d.y,0.)*mix(9.,1.2,veil)),smoothstep(.02,-.03,d.y)));o=vec4(min(c,vec3(900.)),1.);g1=vec4(0.,.49,.5,.5);}`;


  /* ---- modèles : os rigides ou à deux influences, matières par emplacement ---- */
  const RIG_VS=H+`layout(location=0) in vec3 aP;layout(location=1) in vec2 aS;layout(location=2) in vec3 aN;layout(location=3) in vec3 aJ;uniform mat4 vp;uniform vec3 boxO,boxS;uniform vec4 bones[72],root[3];uniform float weapon;out vec3 wp,vn,lp,ln;out float ao;flat out int slotF;
void main(){vec3 p=boxO+aP*boxS;lp=p;ln=aN;slotF=int(aS.x+.5);ao=aS.y/255.;int a=int(aJ.x+.5)*3,b=int(aJ.y+.5)*3;float w=aJ.z/255.;vec4 r0=mix(bones[b],bones[a],w),r1=mix(bones[b+1],bones[a+1],w),r2=mix(bones[b+2],bones[a+2],w),q=vec4(p,1.);
 q=vec4(dot(r0,q),dot(r1,q),dot(r2,q),1.);wp=vec3(dot(root[0],q),dot(root[1],q),dot(root[2],q));
 mat3 A=mat3(r0.x,r1.x,r2.x,r0.y,r1.y,r2.y,r0.z,r1.z,r2.z),B=mat3(root[0].x,root[1].x,root[2].x,root[0].y,root[1].y,root[2].y,root[0].z,root[1].z,root[2].z);A=B*A;vn=mat3(cross(A[1],A[2]),cross(A[2],A[0]),cross(A[0],A[1]))*aN;if(weapon>.5)vn=-vn;gl_Position=vp*vec4(wp,1.);if(weapon>.5)gl_Position.z=gl_Position.z*.12-gl_Position.w*.88;}`;
  const SHADE=`
uniform sampler3D noise;uniform vec4 nit;uniform float time,wet,rain,lampK,detail,calm;
/* Environnement vu par un reflet : ciel, façades en bas de voûte, sol. */
vec3 envAt(vec3 R,float rough,vec3 E){vec3 s=R.y>-.05?min(skyAt(normalize(vec3(R.x,max(R.y,.015),R.z)),0.)/expo,vec3(60.)):ambDn;s=mix(s,ambMid*.42+E*.03,smoothstep(.34,-.04,R.y)*.85);return mix(s,R.y>0.?mix(ambMid,ambUp,R.y):mix(ambMid,ambDn,-R.y),smoothstep(.12,.7,rough));}
float ggx(float nh,float a){float a2=a*a,q=nh*nh*(a2-1.)+1.;return min(a2/(PI*q*q),90.);}
float fres(float f0,float c){return f0+(1.-f0)*pow(1.-clamp(c,0.,1.),5.);}
struct Mat{vec3 c;float rough,metal,spec,coat,wrap,sheen;vec3 em;};
/* Albédo mesurable : du charbon (2 %) à la neige (90 %) ; hors de là, une matière mate fausse l'exposition. */
vec3 litMat(Mat m,vec3 p,vec3 n,vec3 ng,vec3 V,float occ,out float refl){m.c=mix(clamp(m.c,vec3(.012),vec3(.9)),min(m.c,vec3(.98)),m.metal);float nl=dot(n,keyD),nv=max(dot(-V,n),1e-3);vec3 gd,E=gridAt(p,ng,gd);float hh=max(p.y-ground(p.xz),0.),sky=mix(.62,1.,smoothstep(0.,14.,hh));
 float sh=nl>-m.wrap?shadow(p,ng)*cloudShade(p):0.;vec3 f0=mix(vec3(m.spec),m.c,m.metal),d=m.c*(1.-m.metal);
 vec3 kl=keyE*sh*smoothstep(-m.wrap-.01,.2-m.wrap,nl),w=vec3(max(nl,0.));float cv=0.;
 if(m.wrap>.3){/* diffusion sous la peau : le rouge va plus loin, et d'autant plus que la forme est fine (nez, oreilles, doigts) */cv=clamp(length(fwidth(ng))/max(length(fwidth(p)),1e-5)*.011,0.,1.);vec3 W=mix(vec3(.13,.085,.07),vec3(.55,.20,.12),cv);w=max((vec3(nl)+W)/(1.+W),vec3(0.));kl=keyE*mix(vec3(sh),pow(vec3(sh),vec3(.72,1.,1.08)),.8)*smoothstep(-.56,.1,nl);}
 else if(m.wrap>0.)w=max((vec3(nl)+m.wrap*vec3(1.,.42,.28))/(1.+m.wrap*vec3(1.,.42,.28)),vec3(0.));
 vec3 amb=(n.y>0.?mix(ambMid,ambUp,n.y):mix(ambMid,ambDn,-n.y))*sky*occ;float gl=clamp(dot(n,normalize(gd+vec3(0.,.12,0.)))*.95+.34,.05,1.25);vec3 Bm=beams(p,n);
 vec3 L=d/PI*kl*w+d*amb+d/PI*(E*gl*mix(.5,1.,occ)+Bm);
 if(m.wrap>.3&&cv>.12&&soft>.5&&keyD.y>0.){float th=pow(max(dot(V,keyD),0.),3.)*smoothstep(.12,.7,cv);if(th>.01)L+=sqrt(d)*vec3(1.,.24,.10)*keyE*shadow(p+keyD*.12,ng)*th*.05;}L+=d*m.sheen*pow(1.-max(nv,.12),3.)*(amb*1.6+E*.12+kl*w*.12);
 vec3 h=normalize(keyD-V);float nh=max(dot(n,h),0.),vh=max(dot(h,-V),0.),a=max(m.rough*m.rough,.004);L+=kl*max(nl,0.)*ggx(nh,a)*.25*mix(f0,vec3(1.),pow(1.-vh,5.))/mix(1.,max(nv,.25),m.metal);
 vec3 R=reflect(V,n);/* peau et tissu : le rasant ne devient pas miroir, sinon un liseré blanc souligne la mâchoire et les manches */float F=fres(m.spec,m.wrap>.05?max(nv,.3):nv)*mix(1.,.35,m.rough);L+=envAt(R,m.rough,E)*mix(vec3(F),f0*(1.-.35*m.rough)+vec3(pow(1.-nv,5.)*.4),m.metal)*mix(.4,1.,occ);
 if(m.coat>0.){float Fc=fres(.045,nv)*m.coat;L*=1.-Fc;L+=envAt(reflect(V,ng),.04,E)*Fc*mix(.35,1.,occ);L+=kl*max(dot(ng,keyD),0.)*ggx(max(dot(ng,h),0.),.012)*.25*fres(.045,vh)*m.coat;}
 refl=0.;return L+m.em;}
`;
  /* Lunette : la vue déjà rendue, prise avant l'arme, agrandie dans la lentille arrière. `scopeP` : largeur, hauteur, rayon à l'écran, ouverture. */
  const SCOPE_FS=`uniform sampler2D scopeT;uniform vec4 scopeP;
vec4 scoped(vec4 c){vec2 s=(gl_FragCoord.xy/scopeP.xy-.5)*vec2(scopeP.x/scopeP.y,1.);float r=length(s)/scopeP.z,e=fwidth(s.x);vec2 u=.5+s*(1.+.10*r*r)/2.6*vec2(scopeP.y/scopeP.x,1.);
 vec3 L=vec3(texture(scopeT,u+(u-.5)*.004).r,texture(scopeT,u).g,texture(scopeT,u-(u-.5)*.004).b)*vec3(.93,1.,.97);
 vec2 a=abs(s)/scopeP.z;float thin=step(min(abs(s.x),abs(s.y)),e*.75)*step(.05,max(a.x,a.y)),bar=step(min(a.x,a.y),.014)*step(.52,max(a.x,a.y)),mil=step(abs(fract(max(a.x,a.y)*10.)-.5),.06)*step(min(a.x,a.y),.03)*step(max(a.x,a.y),.52);
 L=mix(L,vec3(.004),max(max(thin,bar),mil)*.9);float dotK=smoothstep(e*2.6,e*1.2,length(s));L=mix(L,vec3(3.2,.25,.12),dotK);
 return vec4(mix(c.rgb,L*smoothstep(1.02,.80,r),scopeP.w),1.);}`;
  const RIG_FS=H+UTIL+SKY+HAZE+LIT+SHADE+SCOPE_FS+`
in vec3 wp,vn,lp,ln;in float ao;flat in int slotF;layout(location=0) out vec4 o;layout(location=1) out vec4 g1;uniform vec4 pal[24],seam[8],lamps;/* paneK 1 : caisse vitrée, son envers est la garniture ; 2 : vitres seules, fondues sur l'image */uniform float paneK,clear,seamN,wear,kind,cut,flashK,seed,fade,weapon,flipK;
`+X_.MATTER+X_.FINISH+`
float n3(vec3 p){return texture(noise,p).g;}
/* Matière tissée : hauteur dans l'espace de repos, réduite avec la distance. */
float weaveH(vec3 q,float t){float a=sin(q.x*900.+q.z*900.),b=sin(q.y*900.);return t<1.5?sin(q.y*620.)*.5+sin((q.x+q.z)*520.)*sin(q.y*310.)*.5:t<2.5?sin((q.x+q.z+q.y)*780.):a*b;}
vec3 bent(vec3 n,vec2 u,vec2 h){vec3 dx=dFdx(wp),dy=dFdy(wp);vec2 a=dFdx(u),b=dFdy(u);vec3 p2=cross(dy,n),p1=cross(n,dx),T0=p2*a.x+p1*b.x,B0=p2*a.y+p1*b.y;float s=inversesqrt(max(max(dot(T0,T0),dot(B0,B0)),1e-12));return normalize(n+(T0*h.x+B0*h.y)*s);}
void main(){if(flipK>.5&&wp.y<.03)discard;if(fade>0.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+time*7.13))>fade)discard;if(cut>.5&&(slotF==17||slotF==18||slotF==19))discard;vec3 V=wp-eye;float dist=length(V);V/=dist;vec3 ng=normalize(vn),n=ng;if(!gl_FrontFacing&&dot(ng,V)>0.){ng=-ng;n=-n;}
 int slot=slotF;bool lining=paneK>.5&&paneK<1.5&&!gl_FrontFacing;vec4 P=pal[slot];if(lining)slot=24;Mat m;m.c=P.rgb;m.rough=.6;m.metal=0.;m.spec=.04;m.coat=0.;m.wrap=0.;m.sheen=0.;m.em=vec3(0.);float occ=ao*ao,near=smoothstep(26.,5.,dist)*detail,fine=smoothstep(4.5,1.2,dist)*detail;
 vec3 q=lp;float dirt=0.,wetK=1.;
 if(slot<=2){ // carrosserie, coque, pelage
  if(P.w<.5&&slot<2&&kind>.5){m.metal=.35;m.rough=.42;m.coat=1.;vec3 fl=h32(floor(q.xy*900.)+floor(q.z*900.)*7.)-.5;n=normalize(n+fl*.05*fine);}
  else if(P.w>19.){/* finition d'usine : acier phosphaté teinté */m.metal=slot==0?.85:.25;m.rough=slot==0?.40:.58;m.coat=.06;m.c*=.85+.3*n3(q*30.);}
  else if(P.w<1.5){m.rough=slot==2?.62:.44;m.spec=.045;m.coat=slot==2?0.:.25;n=normalize(n+(vec3(n3(q*9.),n3(q*9.+.3),n3(q*9.+.6))-.5)*.05*near);}
  else{float t=n3(vec3(q.x*14.,q.y*14.,q.z*3.)),u=n3(vec3(q.x*52.,q.y*46.,q.z*9.));m.c*=.62+.5*t+.35*u;m.rough=.78;m.sheen=1.4;m.wrap=.18;m.spec=.03;n=normalize(n+(vec3(u,n3(q.zxy*47.),n3(q.yzx*41.))-.5)*.42*max(near,.25));}
  if(kind>.5&&seamN>.5&&abs(normalize(ln).x)>.45){float e=1e3;for(int i=0;i<int(seamN);i++){vec2 a=seam[i].xy,b=seam[i].zw,p=q.zy-a,d=b-a;e=min(e,length(p-d*clamp(dot(p,d)/dot(d,d),0.,1.)));}float w=max(fwidth(q.z),fwidth(q.y));float s=smoothstep(.0045+w,.0045,e);m.c*=1.-.86*s;m.coat*=1.-s;occ*=1.-.6*s;n=normalize(n+vec3(0.,.35,0.)*smoothstep(.012+w,.004,e)*(1.-s));}
  if(kind>.5){float k=n3(vec3(q.xz*.9,q.y*.7)+seed);dirt=wear*(smoothstep(.62,.12,q.y)*.75+smoothstep(.55,.8,k)*.4)*(.6+.8*n3(q*5.));float sc=smoothstep(.79,.83,n3(vec3(q.z*2.3,q.y*31.,seed)))*wear*near;m.c=mix(m.c,vec3(.30,.31,.32),sc*.5);m.coat*=1.-sc*.7;}}
 if(fin.x>.5&&(slot==0||kind<.5&&slot==1)){float g=nit.y*mix(.35,.8,lampK)*.8;finish(m,n,q,normalize(ln),V,ao,g,time*(1.-calm),near);dirt*=.4;}
 if(slot==13&&P.w>.5&&P.w<1.5){/* œil humide */m.rough=.10;m.spec=.04;m.wrap=.25;m.coat=.6;}
 if(lining){/* envers de la tôle vu par les vitres : garniture sombre, ciel de toit clair */m.c=mix(vec3(.035,.036,.039),vec3(.20,.19,.18),smoothstep(.35,.9,-ng.y));m.rough=.9;m.sheen=.4;occ=mix(.42,.7,smoothstep(.35,.9,-ng.y));wetK=0.;}
 else if(slot==3||slot==23){m.c=P.rgb*.5;m.rough=.05;m.spec=kind>.5?mix(.20,.055,paneK>1.5?clear:0.):.06;m.coat=0.;dirt=wear*.25*smoothstep(.1,.8,n3(q*2.));}
 else if(slot==4||slot==6||slot==14){m.metal=1.;m.rough=slot==6?.3:.24;m.rough+=.2*n3(q*1.7)*near;}
 else if(slot==5){m.rough=.86;m.c*=.8+.5*n3(q*8.);dirt=.35;}
 else if(slot==7){float u=abs(fract(q.x*13.)-.5),l=smoothstep(.36,.22,u)*smoothstep(.0,.05,ao);m.c=mix(vec3(.05,.055,.06),vec3(.62),l);m.rough=.1;m.spec=.08;m.coat=1.;m.em=P.rgb*nit.w*(.25+4.2*l)*lamps.x*(lamps.x>.5?1.:.5*lampK);}
 else if(slot==8){m.c*=.45;m.rough=.12;m.coat=1.;m.em=P.rgb*nit.w*.62*lamps.y*(.55+.9*smoothstep(.3,.1,abs(fract(q.y*26.)-.5)));}
 else if(slot==9){m.rough=.15;m.em=P.rgb*nit.w*1.5*lamps.z*mix(.12,1.,step(.5,lamps.z)+lampK*.3);}
 else if(slot==10){if(P.w>1.5){m.rough=.5;}else{m.rough=.18;m.em=P.rgb*nit.w*1.1*lamps.w*mix(.12,1.,step(.5,lamps.w)+lampK*.3);}}
 else if(slot==12){m.rough=.3;m.em=P.rgb*nit.y*mix(.30,.9,lampK)*(kind>1.5?1.1:.8);}
 else if(slot==13&&P.w>1.5){m.rough=.8;m.sheen=.8;}
 else if(slot==11){m.rough=.68;m.c*=.8+.4*n3(q*20.);}
 else if(slot==15){float g=n3(vec3(q.x*3.,q.y*3.,q.z*22.));m.c*=.55+.8*g;m.rough=.5;m.coat=.3;}
 else if(slot==16){m.rough=.46;m.spec=.028;m.wrap=.38;m.c*=.94+.12*n3(q*38.)-.05*n3(q*7.);n=normalize(n+(vec3(n3(q*150.),n3(q*150.+.4),n3(q*150.+.7))-.5)*.16*fine);}
 else if(slot==17||slot==18){float t=P.w;m.rough=.86;m.sheen=.55;m.spec=.03;m.wrap=.06;
  if(t>9.){m.em=P.rgb*nit.y*.5*mix(.3,1.,lampK);}
  else{vec3 other=pal[35-slot].rgb;vec2 f=vec2(abs(ln.z)>abs(ln.x)?q.x:q.z,q.y);
   if(t>2.5&&t<3.5){float s=abs(fract(f.y*17.)-.5),w=fwidth(f.y*17.)+.03;m.c=mix(m.c,other,smoothstep(.2+w,.2-w,s)*(1.-smoothstep(.3,.8,w)));}
   else if(t>3.5&&t<4.5){vec2 g=abs(fract(f*12.)-.5),w=fwidth(f*12.)+.03;vec2 s=smoothstep(.18+w,.18-w,g)*(1.-smoothstep(.3,.8,w));m.c=mix(m.c,other,(s.x+s.y)*.36);}
   vec3 wq=fwidth(q);float k=weaveH(q,t)*(1.-smoothstep(.45,1.5,max(wq.x,max(wq.y,wq.z))*900.));/* s'efface avant de moirer */m.c*=1.+.16*k*fine;m.c*=.84+.3*n3(q*4.+seed);if(t>1.5&&t<2.5)m.c*=.9+.24*n3(vec3(q.x*60.,q.y*5.,q.z*60.));
   n=normalize(n+(vec3(n3(q*17.),n3(q*17.+.3),n3(q*17.+.6))-.5)*.20*near);n=normalize(n+vec3(dFdx(k),dFdy(k),0.)*.12*fine);}}
 else if(slot==19){m.rough=.42;m.spec=.045;m.coat=.18;m.c*=.75+.5*n3(q*12.);n=normalize(n+(vec3(n3(q*42.),n3(q*42.+.3),n3(q*42.+.6))-.5)*.22*near);}
 else if(slot==20){m.rough=.8;}
 else if(slot==21||slot==1&&P.w>4.5&&P.w<5.5){float a=n3(vec3(q.x*30.,q.y*7.,q.z*30.));m.c*=.45+.95*a;m.rough=.42;m.spec=.05;m.sheen=.5;m.wrap=.12;n=normalize(n+(vec3(n3(vec3(q.x*70.,q.y*12.,q.z*70.)),.5,n3(vec3(q.z*70.,q.y*12.,q.x*70.)))-.5)*.5*max(near,.2));}
 else if(slot==22){m.rough=.08;m.spec=.05;}
 if(matK>.5&&near>.02&&(slot==4||slot==6||slot==14||pal[0].w>19.&&slot<3&&fin.x<.5)){/* métal brossé et rayé, au centimètre */vec3 a=abs(ln);vec2 u=(a.x>=a.y&&a.x>=a.z?q.yz:a.y>=a.z?q.xz:q.xy)*(kind>.5?1.6:6.2);vec4 k=texture(matT,vec3(u,7.));n=bent(n,u,(k.rg*2.-1.)*.55*near);m.rough=clamp(m.rough+(k.a-.30)*.9*near,.10,.9);m.c*=mix(1.,.55+.6*k.b,near);}
 if(weapon>.5)m.em*=mix(1.,.22,lampK);/* tenue à 30 cm de l'œil : la nuit, l'exposition s'ouvre et brûlerait les parties lumineuses */
 dirt=clamp(dirt,0.,.85);m.c=mix(m.c,vec3(.17,.145,.115),dirt*.7);m.rough=mix(m.rough,.9,dirt);m.coat*=1.-dirt;
 float up=smoothstep(-.2,.8,ng.y),w=wet*wetK*(.45+.55*up);if(slot==17||slot==18||slot==19||slot==16||slot==21||slot<=2&&P.w>1.5&&P.w<19.){m.c*=1.-.38*w;m.rough=mix(m.rough,.38,w*.6);}else{m.rough=mix(m.rough,min(m.rough,.22),w*.7);if(kind>.5&&rain>.05&&near>.0&&!lining){vec3 d=vec3(q.xz*23.,floor(time*2.+n3(q*3.)*4.)*.13);float b=smoothstep(.66,.74,n3(d));n=normalize(n+(vec3(n3(d+.02),.5,n3(d+.05))-.5)*b*1.6*rain*near);}}
 float rf;vec3 L=litMat(m,wp,n,ng,V,occ,rf);if(flashK>.5)L+=m.c*vec3(1.,.62,.28)*nit.w*1.6*smoothstep(-.02,.25,q.z)*max(.2,ng.y*.4+.6);
 vec3 col=L*expo;vec3 T=hazeT(wp);col=col*T+hazeC(V*dist)*(1.-T);o=vec4(min(col,vec3(900.)),1.);g1=vec4(0.,.49,n.xz*.5+.5);if(paneK>1.5){/* verre : reflets entiers, fond atténué par la teinte (plus claire au pare-brise), le rasant, la saleté et les gouttes */
  float nv=abs(dot(n,V)),tint=mix(.44,.20,smoothstep(.25,.65,normalize(ln).z)),film=dirt*.55;if(rain>.05&&near>0.){vec3 d=vec3(q.xz*23.,floor(time*2.+n3(q*3.)*4.)*.13);film+=smoothstep(.70,.76,n3(d+vec3(0.,0.,q.y*3.)))*.20*rain*near;}if(!gl_FrontFacing)tint*=.25;
  float a=clamp(tint+film+fres(.05,nv)*.8,0.,1.);a=mix(1.,a,clear);col=(L*mix(1.,gl_FrontFacing?1.:.22,clear))*expo*T+hazeC(V*dist)*(1.-T)*a;o=vec4(min(col,vec3(900.)),a);}
 if(slot==23&&scopeP.w>0.){o=scoped(o);g1.r=0.;}}`;
  const HUMAN_VS=H+`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;layout(location=3) in uvec4 aJ;layout(location=4) in vec4 aW;uniform mat4 vp;uniform vec3 boxO,boxS;uniform vec4 bones[72],root[3];out vec3 wp,vn,H;out vec2 U;
void main(){vec3 p=boxO+aP*boxS;H=p;U=aU;vec4 r0=vec4(0.),r1=r0,r2=r0;for(int i=0;i<4;i++){int j=int(aJ[i])*3;float w=aW[i];r0+=bones[j]*w;r1+=bones[j+1]*w;r2+=bones[j+2]*w;}vec4 q=vec4(p,1.);q=vec4(dot(r0,q),dot(r1,q),dot(r2,q),1.);wp=vec3(dot(root[0],q),dot(root[1],q),dot(root[2],q));
 vec3 n=vec3(dot(r0.xyz,aN),dot(r1.xyz,aN),dot(r2.xyz,aN));vn=vec3(dot(root[0].xyz,n),dot(root[1].xyz,n),dot(root[2].xyz,n));gl_Position=vp*vec4(wp,1.);}`;
  const HUMAN_FS=H+UTIL+SKY+HAZE+LIT+SHADE+`in vec3 wp,vn,H;in vec2 U;layout(location=0) out vec4 o;layout(location=1) out vec4 g1;uniform sampler2D baseT,nrmT,maskT;uniform vec4 tint[4],dye[2],dyeP,hairO,weave,weaveC;uniform vec3 tref[4];uniform float dressed;
float vn_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`+String(DRESS).replace(/\bvn\(/g,'vn_(').replace(/\blu\(/g,'lu_(')+`
void main(){vec3 V=wp-eye;float dist=length(V);V/=dist;vec3 n=normalize(vn);if(!gl_FrontFacing)n=-n;vec3 ng=n;vec3 a=pow(texture(baseT,U).rgb,vec3(2.2));vec4 k=texture(nrmT,U);float skinK=0.,hairK=0.;
 if(dressed>.5){vec2 q=vec2(clamp(U.x,.002,.998)*.5,U.y);vec3 w=texture(maskT,q).rgb;float w2=texture(maskT,q+vec2(.5,0.)).r;skinK=w.r;hairK=w.g;a=recolor(a,2,calmed(woven(tint[2].rgb)),w.b);a=recolor(a,3,calmed(tint[3].rgb),w2);if(w.g>.01)a=recolor(a,1,dyed()*.8,w.g);a=mix(a,a*tint[0].rgb/max(tref[0],vec3(.004)),w.r*tint[0].a);}
 vec3 t=vec3(k.xy*2.-1.,0.);t.z=sqrt(max(1.-dot(t.xy,t.xy),.05));vec3 dx=dFdx(wp),dy=dFdy(wp);vec2 ux=dFdx(U),uy=dFdy(U);vec3 p2=cross(dy,n),p1=cross(n,dx),T0=p2*ux.x+p1*uy.x,B0=p2*ux.y+p1*uy.y;float s=inversesqrt(max(max(dot(T0,T0),dot(B0,B0)),1e-12));n=normalize(T0*s*t.x-B0*s*t.y+n*t.z);
 Mat m;m.c=min(a,vec3(.8));m.rough=clamp(mix(k.b,.44,skinK*.7),.24,1.);m.metal=0.;m.spec=mix(.036,.028,skinK);m.coat=0.;m.wrap=mix(.07,.36,skinK);m.sheen=mix(.4,.12,skinK);m.em=vec3(0.);float up=smoothstep(-.2,.8,ng.y),w=wet*(.45+.55*up);m.c*=1.-.34*w;m.rough=mix(m.rough,.36,w*.6);
 float rf;vec3 L=litMat(m,wp,n,ng,V,mix(1.,.75,smoothstep(.2,-.6,ng.y)),rf);vec3 col=L*expo;vec3 T=hazeT(wp);col=col*T+hazeC(V*dist)*(1.-T);o=vec4(min(col,vec3(900.)),1.);g1=vec4(0.,.49,n.xz*.5+.5);}`;
  const CAST_FS=H+'void main(){}';
  const BLOB_VS=H+`uniform vec4 blob[96];uniform mat4 vp;out vec2 q;out float k;out vec3 wp;void main(){int i=gl_InstanceID*3;vec2 c=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);q=c*1.35;wp=blob[i+2].xyz+blob[i].xyz*q.x+blob[i+1].xyz*q.y;k=blob[i+2].w;gl_Position=vp*vec4(wp,1.);gl_Position.z-=gl_Position.w*3e-5;}`;
  const BLOB_FS=H+`in vec2 q;in float k;in vec3 wp;layout(location=0) out vec4 o;layout(location=1) out vec4 g1;uniform vec3 eye;void main(){vec2 a=max(abs(q)-.45,0.);float d=length(a)/.9,s=1.-smoothstep(0.,1.,d);o=vec4(vec3(1.-k*s*s*smoothstep(90.,50.,distance(wp,eye))),1.);g1=vec4(1.);}`;

  const POS=`uniform sampler2D dT;uniform vec3 eye,fx,fy,fz;float zOf(float d){return 2.*${NEAR}*${FAR.toFixed(1)}/(${FAR.toFixed(1)}+${NEAR}-(2.*d-1.)*${(FAR-NEAR).toFixed(3)});}vec3 rayOf(vec2 q){return fz+fx*(q.x*2.-1.)+fy*(q.y*2.-1.);}`;
  const AO_FS=H+UTIL+POS+`in vec2 uv;out vec4 o;uniform float taps;uniform vec2 px;/* Le rayon doit passer au centre du texel lu, sinon l'écart de profondeur dessine des bandes sur les surfaces fuyantes. */
vec2 snap(vec2 q){vec2 s=vec2(textureSize(dT,0));return (floor(q*s)+.5)/s;}
void main(){vec2 uw=snap(uv);float d=texture(dT,uw).r;if(d>=1.){o=vec4(1.,0.,0.,1.);return;}float z=zOf(d);vec3 p=rayOf(uw)*z,a=rayOf(uw+vec2(px.x,0.))*zOf(texture(dT,uw+vec2(px.x,0.)).r)-p,b=rayOf(uw+vec2(0.,px.y))*zOf(texture(dT,uw+vec2(0.,px.y)).r)-p,a2=p-rayOf(uw-vec2(px.x,0.))*zOf(texture(dT,uw-vec2(px.x,0.)).r),b2=p-rayOf(uw-vec2(0.,px.y))*zOf(texture(dT,uw-vec2(0.,px.y)).r);if(dot(a2,a2)<dot(a,a))a=a2;if(dot(b2,b2)<dot(b,b))b=b2;vec3 n=normalize(cross(a,b));
 float j=ign(gl_FragCoord.xy)*6.283,s=0.,R=mix(.7,2.6,smoothstep(3.,60.,z)),k=R/z/length(fx);for(float i=0.;i<taps;i++){float t=(i+.5)/taps,g=j+i*2.399;vec2 q=snap(uw+vec2(cos(g),sin(g)*length(fx)/length(fy))*sqrt(t)*min(k,.12));vec3 v=rayOf(q)*zOf(texture(dT,q).r)-p;float l=dot(v,v);s+=max(dot(v,n)-.02*z*.12,0.)/(sqrt(l)+.02)*smoothstep(R*R*2.2,0.,l);}
 o=vec4(clamp(1.-s/taps*2.1,0.,1.)*smoothstep(260.,120.,z)+smoothstep(120.,260.,z),0.,0.,1.);}`;
  const BLUR_FS=H+'in vec2 uv;out vec4 o;uniform sampler2D a;uniform vec2 px;void main(){vec4 s=vec4(0.);for(int y=-1;y<3;y++)for(int x=-1;x<3;x++)s+=texture(a,uv+(vec2(x,y)-.5)*px);o=s/16.;}';
  /* Rayons, brume lumineuse des rues : ombres et grille d'éclairement le long du regard. */
  const FOG_FS=H+UTIL+SKY+LIT+POS.replace('uniform vec3 eye,fx','uniform vec3 eye;uniform vec3 fx')+`in vec2 uv;out vec4 o;uniform float taps,fogD,frame;uniform vec2 haze;void main(){vec3 r=rayOf(uv);float z=min(zOf(texture(dT,uv).r),110.),l=length(r),mu=dot(r/l,keyD),g=.62,ph=(1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*mu,1.5));vec3 s=vec3(0.);float j=ign(gl_FragCoord.xy+mod(frame,8.)*5.588),tr=1.;
 for(float i=0.;i<taps;i++){float a=(i+j)/taps,t=z*a*a,ds=z*2.*a/taps*l;vec3 p=eye+r*t,q;float v=shadow(p,vec3(0.));vec3 e=gridAt(p,vec3(0.),q);float k=fogD;s+=tr*ds*k*(keyE*ph*v*.9+e/(4.*PI)*1.6);tr*=exp(-k*ds);}o=vec4(min(s*expo,vec3(60.)),1.);}`;
  /* Tampon de reflets : r = part réfléchie, g = rugosité (0–.5 ville, .5–1 mer). La mer calcule elle-même le reflet net du ciel ; l'écran ne lui ajoute que ce que le rayon touche. */
  const SSR_FS=H+UTIL+SKY+POS+`in vec2 uv;out vec4 o;uniform sampler2D colT,gT;uniform float taps,seaOnly,mirK;uniform sampler2D mirT;uniform vec3 ambMid;void main(){vec4 g=texture(gT,uv);float d=texture(dT,uv).r;bool sea=g.g>.5;g.g=sea?g.g*2.-1.:g.g*2.;vec3 r=rayOf(uv);if(g.r<.004||(d>=1.&&(!sea||r.y>-.0004))||(seaOnly>.5&&!sea)){o=vec4(0.);return;}vec3 p=d>=1.?r*(eye.y/-r.y):r*zOf(d),V=normalize(r);vec2 q=g.ba*2.-1.;vec3 n=normalize(vec3(q.x,sqrt(max(0.,1.-dot(q,q))),q.y)),R=reflect(V,n);vec2 hj=(vec2(ign(gl_FragCoord.xy+31.),ign(gl_FragCoord.yx+17.))-.5)*g.g*.3;R=normalize(R+vec3(hj.x,0.,hj.y));if(sea){float k=smoothstep(12.,140.,length(p));vec3 m=normalize(mix(n,vec3(0.,1.,0.),k*.85));R=reflect(V,m);R.y=abs(R.y)*(1.+k*ign(gl_FragCoord.xy+13.)*1.6);R=normalize(R);}R.y=max(R.y,sea?.002:.01); // au loin, les facettes étirent le reflet à la verticale
 float ix=1./dot(fx,fx),iy=1./dot(fy,fy),st=.12+length(p)*.03,j=ign(gl_FragCoord.xy);vec3 h=p+R*st*j;float hit=0.,gr=sea?1.25:1.24;vec2 at=uv;float z0=0.;for(float i=0.;i<taps;i++){h+=R*st;st*=gr;float z=dot(h,fz);if(z<.1)break;vec2 s=vec2(dot(h,fx)*ix,dot(h,fy)*iy)/z*.5+.5;if(any(lessThan(s,vec2(0.)))||any(greaterThan(s,vec2(1.))))break;float zz=zOf(textureLod(dT,s,0.).r);if(z>zz&&z-zz<st*1.6+.4){hit=1.;at=s;break;}}
 if(hit>.5){vec3 lo=h-R*st/gr;for(int i=0;i<4;i++){vec3 m=(lo+h)*.5;float z=dot(m,fz);vec2 s=vec2(dot(m,fx)*ix,dot(m,fy)*iy)/z*.5+.5;if(z>zOf(textureLod(dT,s,0.).r)){h=m;at=s;}else lo=m;}}
 vec2 b=min(at,1.-at);float edge=smoothstep(0.,.07,min(b.x,b.y))*hit;if(sea){
  // Rien touché de près : la ville lointaine n'a plus de profondeur ici, on lit l'image de l'horizon dans la direction réfléchie.
  if(edge<.01){h=p+R*2500.;float z=dot(h,fz);vec2 s=vec2(dot(h,fx)*ix,dot(h,fy)*iy)/max(z,.1)*.5+.5;if(z>1.&&all(greaterThan(s,vec2(0.)))&&all(lessThan(s,vec2(1.)))&&textureLod(dT,s,0.).r>=1.){at=s;b=min(s,1.-s);edge=smoothstep(0.,.05,min(b.x,b.y))*(1.-smoothstep(.10,.24,R.y));}}
  /* reflet plan : la ville redessinée à l'envers sous l'eau, donc aussi ce que l'écran ne montre pas ; la pente des vagues le brise */
  if(mirK>.5){vec3 s=vec3(q.x,0.,q.y);float far=smoothstep(4.,90.,length(p));vec2 dn=vec2(dot(s,normalize(fx)),dot(s,normalize(vec3(fz.x,1e-4,fz.z)))),at2=clamp(uv+dn*vec2(.16,.42)*mix(1.,.35,far)+vec2(0.,(ign(gl_FragCoord.xy+7.)-.5)*.02*far),vec2(.002),vec2(.998));o=vec4(min(textureLod(mirT,at2,0.).rgb,vec3(40.)),1.);return;}
  o=vec4(min(textureLod(colT,at,0.).rgb,vec3(40.))*edge,edge);return;}vec3 far=mix(ambMid*.5*expo,skyAt(R,0.),smoothstep(.02,.45,R.y));o=vec4(min(mix(far,textureLod(colT,at,0.).rgb,edge),vec3(40.)),1.);}`;
  /* Rayons du soleil : la lumière du ciel visible autour de l'astre est traînée depuis lui ; immeubles et nuages y découpent les faisceaux. */
  const SHAFT_FS=H+UTIL+`in vec2 uv;out vec4 o;uniform sampler2D colT,dT;uniform vec4 sunP;uniform float taps;void main(){vec2 d=sunP.xy-uv,q=d*vec2(sunP.z,1.);float far=length(q);vec3 s=vec3(0.);float j=ign(gl_FragCoord.xy),w=0.;for(float i=0.;i<taps;i++){float a=(i+j)/taps;vec2 p=uv+d*a*.96;float k=exp(-a*1.1);w+=k;if(any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.))))continue;vec2 e=(p-sunP.xy)*vec2(sunP.z,1.);s+=min(textureLod(colT,p,0.).rgb,vec3(5.))*step(1.,textureLod(dT,p,0.).r)*exp(-dot(e,e)*26.)*k;}o=vec4(s/w*sunP.w*smoothstep(1.25,.05,far),1.);}`;
  const MERGE_FS=H+UTIL+POS+`in vec2 uv;out vec4 o;uniform sampler2D colT,gT,aoT,fogT,ssrT,shaftT;uniform vec4 on;uniform vec2 wind;uniform float rain,time,far;uniform vec3 rainC;
/* Pluie : quatre rideaux cylindriques fixes dans le monde, occultés par la profondeur. */
float drops(vec3 r,float R,float z){vec2 h=r.xz;float k=length(h),pa=(length(dFdx(h))+length(dFdy(h)))/max(k,.08)/6.2831;if(k<.08)return 0.;float t=R/k;if(t*1.>z)return 0.;vec3 p=r*t;float a=atan(p.x,p.z);p.y+=0.;float sl=wind.x*.06;float n=floor(R*42.);vec2 q=vec2((a/6.2831+.5)*n+p.y*sl*4.,(p.y+eye.y*.3+time*(8.5+R*.12))/(1.5+R*.07));float c=floor(q.x);q.y+=h11(c+R)*37.;vec2 i=vec2(c,floor(q.y)),f=vec2(fract(q.x)-.5,fract(q.y));float s=h21(i+R);if(s>rain*.62)return 0.;float w0=.026+.004*R,w=max(w0,1.3*pa*n);/* jamais plus fin qu'un pixel, sinon le trait se pointille */return sqrt(w0/w)*smoothstep(w,0.,abs(f.x+(h11(s*77.)-.5)*.7))*smoothstep(0.,.1,f.y)*smoothstep(.42,.2,f.y);}
void main(){vec4 c=texture(colT,uv);float d=texture(dT,uv).r,z=zOf(d);vec3 col=c.rgb;if(on.z>.5){vec4 g=texture(gT,uv),q=texture(ssrT,uv);if(g.g>.5)col=mix(col,q.rgb/max(q.a,.01),min(g.r*1.15,1.)*q.a);else if(on.z>.8)col=mix(col,q.rgb/max(q.a,.05),g.r*smoothstep(.05,.3,q.a));}if(on.x>.5){float a=texture(aoT,uv).r;col*=mix(1.,a,.85*smoothstep(6.,1.2,luma(col)));}if(on.y>.5)col+=texture(fogT,uv).rgb;if(on.w>.5)col+=texture(shaftT,uv).rgb;
 if(rain>.03){vec3 r=rayOf(uv);float s=drops(r,1.7,z)*.55+drops(r,3.6,z)*.5+drops(r,7.5,z)*.42+drops(r,15.,z)*.34;col+=rainC*s*rain;}o=vec4(max(col,vec3(0.)),1.);}`;
  const GRASS_FS=H+UTIL+SKY+HAZE+LIT+AERIAL+Grass.GLSL.FS;
  const SPRAY_FS=H+UTIL+SKY+HAZE+LIT+POS.replace('uniform vec3 eye,fx','uniform vec3 fx')+Spray.GLSL.FS;
  const DOWN_FS=H+'in vec2 uv;out vec4 o;uniform sampler2D a;uniform vec2 px;uniform float first;vec3 s(vec2 d){vec3 c=texture(a,uv+d*px).rgb;if(first>.5)c/=1.+max(c.r,max(c.g,c.b))*.08;return c;}void main(){o=vec4(s(vec2(0.))*.25+(s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*.125+(s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625,1.);}';
  const UP_FS=H+'in vec2 uv;out vec4 o;uniform sampler2D a;uniform vec2 px;uniform float k;void main(){vec3 c=texture(a,uv).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i<2?1.:-1.,(i&1)==0?1.:-1.);c+=texture(a,uv+d*px).rgb*2.+texture(a,uv+vec2(d.x*(i<2?1.:1.),0.)*px*1.4*float(i%2)).rgb*.5+texture(a,uv+vec2(0.,d.y)*px*1.4*float(1-i%2)).rgb*.5;}o=vec4(c/14.*k,1.);}';
  const ADAPT_FS=H+UTIL+'out vec4 o;uniform sampler2D a,prev;uniform float k,key;void main(){float s=0.,w=0.;for(int y=0;y<8;y++)for(int x=0;x<8;x++){vec2 q=(vec2(x,y)+.5)/8.;float e=1.-.6*length(q-.5);s+=log(max(luma(textureLod(a,q,0.).rgb),1e-4))*e;w+=e;}float v=clamp(key/exp(s/w),.62,1.75),p=texelFetch(prev,ivec2(0),0).r;o=vec4(p>0.?mix(p,v,k):v,0.,0.,1.);}';
  const FINAL_FS=H+UTIL+`in vec2 uv;out vec4 o;uniform sampler2D a,bloomT,dT,adT;uniform float bloomK,time,contrast,calm,fade,night,heat;uniform vec2 size;
vec3 aces(vec3 c){const mat3 I=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=I*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(O*c,0.,1.);}
float zOf(float d){return 2.*${NEAR}*${FAR.toFixed(1)}/(${FAR.toFixed(1)}+${NEAR}-(2.*d-1.)*${(FAR-NEAR).toFixed(3)});}
void main(){/* Air brûlant : seul le lointain ondule, davantage près du sol ; jamais ce qui est à portée de main. */vec2 st=uv;if(heat>.01&&calm<.5){float zz=zOf(texture(dT,uv).r),k=heat*smoothstep(22.,120.,zz)*smoothstep(.86,.42,uv.y);st+=vec2(sin(uv.y*190.-time*7.)+.6*sin(uv.y*71.+uv.x*34.-time*4.3),.5*sin(uv.x*120.+time*5.))*k*.0011;}vec3 c=texture(a,st).rgb;c=mix(c,texture(bloomT,st).rgb,bloomK);c*=texelFetch(adT,ivec2(0),0).r*1.55;vec2 q=uv-.5;c*=1.-dot(q,q)*.42;c*=1.+1.1*(1.-night)*exp(-luma(c)/.07);/* de jour, le pied de la courbe écrasait une ombre juste (20 % du soleil) à 4 % */c=aces(c);c=pow(c,vec3(1./2.2));float l=luma(c);c=mix(c,c*mix(vec3(.93,1.,1.07),vec3(1.05,1.,.95),smoothstep(.05,.7,l)),.55);c=mix(vec3(l),c,1.08);if(contrast>.5)c=clamp((c-.5)*1.22+.54,0.,1.);
 c+=(h21(gl_FragCoord.xy+fract(time)*61.*(1.-calm))-.5)*.014;o=vec4(c*fade,1.);
 float d=texture(dT,uv).r,z=zOf(d),f=${NATIVE_FAR}.,n=${NEAR};gl_FragDepth=d>=1.||z>f-.5?1.:.5+.5*((f+n)-2.*f*n/z)/(f-n);}`;

  const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
  function view(eye,dir){const f=norm(dir),r=norm(cross(f,[0,1,0])),u=cross(r,f);return {f,r,u,m:new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,eye),-dot(u,eye),dot(f,eye),1])};}
  function perspective(fov,asp,n,f){const t=1/Math.tan(fov/2),m=new Float32Array(16);m[0]=t/asp;m[5]=t;m[10]=-(f+n)/(f-n);m[11]=-1;m[14]=-2*f*n/(f-n);return m;}
  /* Matrice orthographique d'une cascade, calée au texel pour que l'ombre ne scintille pas en marchant. */
  function cascade(center,dir,half,res,depth=420){const f=dir.map(v=>-v),r=norm(cross(f,Math.abs(f[1])>.98?[1,0,0]:[0,1,0])),u=cross(r,f),t=half*2/res,x=Math.round(dot(r,center)/t)*t,y=Math.round(dot(u,center)/t)*t,z=dot(f,center);
    const s=1/half,k=2/depth;return new Float32Array([r[0]*s,u[0]*s,f[0]*k,0,r[1]*s,u[1]*s,f[1]*k,0,r[2]*s,u[2]*s,f[2]*k,0,-x*s,-y*s,-z*k,1]);}

  function create(g){
    if(!g.getExtension('EXT_color_buffer_float')&&!g.getExtension('EXT_color_buffer_half_float'))throw Error('Cible HDR indisponible');
    g.getExtension('OES_texture_float_linear');
    const owned={tex:new Set(),buf:new Set(),vao:new Set(),fbo:new Set(),rb:new Set()},programs=[],stats={frames:0,draws:0,triangles:0,nearTriangles:0,farTriangles:0,fullTriangles:0,shadowTriangles:0,targetBytes:0,meshBytes:0,cells:0,farCells:0,cloudMaps:0};
    const keep=(k,x)=>{owned[k].add(x);return x;},DEL={tex:'deleteTexture',buf:'deleteBuffer',vao:'deleteVertexArray',fbo:'deleteFramebuffer',rb:'deleteRenderbuffer'},drop=(k,x)=>{if(x&&owned[k].delete(x))g[DEL[k]](x);};
    function program(name,vs,fs){const p=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){const q=g.createShader(t);g.shaderSource(q,s);g.compileShader(q);g.attachShader(p,q);if(!g.getShaderParameter(q,g.COMPILE_STATUS))throw Error('Shader ville '+name+' : '+String(g.getShaderInfoLog(q)).slice(0,500));g.deleteShader(q);}
      g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('Shader ville '+name+' : '+String(g.getProgramInfoLog(p)).slice(0,500));programs.push(p);
      const u={};for(let i=0,n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i<n;i++){const q=g.getActiveUniform(p,i);u[q.name.replace('[0]','')]={l:g.getUniformLocation(p,q.name),t:q.type};}return {p,u};}
    function set(pr,k,v){const q=pr.u[k];if(!q||v===undefined||v===null)return;switch(q.t){case g.FLOAT:if(v.length)g.uniform1fv(q.l,v);else g.uniform1f(q.l,v);break;case g.FLOAT_VEC2:g.uniform2fv(q.l,v);break;case g.FLOAT_VEC3:g.uniform3fv(q.l,v);break;case g.FLOAT_VEC4:g.uniform4fv(q.l,v);break;case g.FLOAT_MAT4:g.uniformMatrix4fv(q.l,false,v);break;default:g.uniform1i(q.l,v);}}
    const use=(pr,v)=>{g.useProgram(pr.p);for(const k in v)set(pr,k,v[k]);};
    const lazy={},SRC={sky:[QUAD_VS,SKY_FS],noise:[QUAD_VS,NOISE_FS],matter:[QUAD_VS,H+UTIL+X_.GEN],cloud:[QUAD_VS,CLOUD_FS],city:[CITY_VS,CITY_FS],far:[FAR_VS,FAR_FS],wave:[QUAD_VS,H+W_.WAVE_FS],top:[H+W_.TOP_VS,H+W_.TOP_FS],sea:[H+W_.SEA_VS,SEA_FS],rig:[RIG_VS,RIG_FS],human:[HUMAN_VS,HUMAN_FS],rigcast:[RIG_VS,CAST_FS],humancast:[HUMAN_VS,CAST_FS],blob:[BLOB_VS,BLOB_FS],depth:[DEPTH_VS,DEPTH_FS],skydraw:[QUAD_VS,SKYDRAW_FS],ao:[QUAD_VS,AO_FS],blur:[QUAD_VS,BLUR_FS],fog:[QUAD_VS,FOG_FS],ssr:[QUAD_VS,SSR_FS],merge:[QUAD_VS,MERGE_FS],shaft:[QUAD_VS,SHAFT_FS],spray:[H+Spray.GLSL.VS,SPRAY_FS],grass:[H+Grass.GLSL.VS,GRASS_FS],down:[QUAD_VS,DOWN_FS],up:[QUAD_VS,UP_FS],adapt:[QUAD_VS,ADAPT_FS],final:[QUAD_VS,FINAL_FS]};
    const P=k=>lazy[k]||=program(k,...SRC[k]);
    const bind=(unit,target,t)=>{g.activeTexture(g.TEXTURE0+unit);g.bindTexture(target,t);};
    function tex(target,w,h,fmt,filter=g.LINEAR,wrap=g.CLAMP_TO_EDGE,d=0){const t=keep('tex',g.createTexture());bind(15,target,t);if(d)g.texStorage3D(target,1,fmt,w,h,d);else g.texStorage2D(target,1,fmt,w,h);for(const [k,v] of [[g.TEXTURE_MIN_FILTER,filter],[g.TEXTURE_MAG_FILTER,filter],[g.TEXTURE_WRAP_S,wrap],[g.TEXTURE_WRAP_T,wrap],...(d?[[g.TEXTURE_WRAP_R,wrap]]:[])])g.texParameteri(target,k,v);return t;}
    function target(w,h,fmt=g.RGBA16F){const t=tex(g.TEXTURE_2D,w,h,fmt),f=keep('fbo',g.createFramebuffer());g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Cible de ville incomplète');return {t,f,w,h};}
    const free=o=>{if(!o)return;for(const t of [o.t,o.d,o.n])drop('tex',t);for(const f of [o.f,...(o.fs||[])])drop('fbo',f);for(const r of o.rbs||[])drop('rb',r);};
    const none=keep('vao',g.createVertexArray()),full=(t)=>{if(t){g.bindFramebuffer(g.FRAMEBUFFER,t.f);g.viewport(0,0,t.w,t.h);}g.bindVertexArray(none);g.drawArrays(g.TRIANGLES,0,3);stats.draws++;};
    let Q=null,qn='',T=null,shadow=null,frameN=0;

    /* ---- textures durables ---- */
    const NS=64;let noise=null,skyT=null,skyKey='';const cloud={maps:null,ages:[],tile:0,ready:0,off:[[0,0],[0,0],[0,0]],front:0,at:0,size:0};
    function ensureNoise(){if(noise)return;noise=tex(g.TEXTURE_3D,NS,NS,g.RGBA8,g.LINEAR,g.REPEAT,NS);const f=keep('fbo',g.createFramebuffer());g.bindFramebuffer(g.FRAMEBUFFER,f);g.viewport(0,0,NS,NS);use(P('noise'),{far:0});for(let i=0;i<NS;i++){g.framebufferTextureLayer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,noise,0,i);set(P('noise'),'z',(i+.5)/NS);full();}drop('fbo',f);}
    /* Matières : une couche par image, pour ne pas bloquer l'arrivée en ville. */
    let mats=null,matN=0;function ensureMats(){if(!Q.detail||matN>=Matter.LAYERS.length)return;const n=Matter.SIZE;if(!mats){const l=Math.log2(n)+1;mats=keep('tex',g.createTexture());bind(15,g.TEXTURE_2D_ARRAY,mats);g.texStorage3D(g.TEXTURE_2D_ARRAY,l,g.RGBA8,n,n,Matter.LAYERS.length);g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_MAG_FILTER,g.LINEAR);if(aniso)g.texParameterf(g.TEXTURE_2D_ARRAY,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);}
      bind(15,g.TEXTURE_2D_ARRAY,null);const f=keep('fbo',g.createFramebuffer());g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTextureLayer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,mats,0,matN);g.viewport(0,0,n,n);use(P('matter'),{far:0,layer:matN,relief:Matter.LAYERS[matN][2]});full();drop('fbo',f);if(++matN===Matter.LAYERS.length){bind(15,g.TEXTURE_2D_ARRAY,mats);g.generateMipmap(g.TEXTURE_2D_ARRAY);}}
    function ensureSky(S){const k=S.sun.map(v=>v.toFixed(3)).join()+S.turb.toFixed(1);if(!skyT)skyT=target(160,96);if(k===skyKey)return;skyKey=k;use(P('sky'),{far:0,sunD:S.sun,turb:S.turb});full(skyT);}
    /* Trois cartes : deux affichées en fondu, une en cours. Une tuile par image, tout d'un coup à la première. */
    function updateClouds(f){const W=f.wx;if(!cloud.maps||cloud.size!==Q.cloud){cloud.maps?.forEach(free);cloud.maps=[0,1,2].map(()=>target(Q.cloud,Q.cloud));cloud.size=Q.cloud;cloud.ready=0;cloud.tile=0;cloud.front=0;}
      // Saut d'heure (repos, chargement) : on repart d'une carte juste plutôt que d'un fondu trompeur.
      if(cloud.hour!==undefined&&Math.abs(f.light.hour-cloud.hour)>.25&&Math.abs(f.light.hour-cloud.hour)<23.75||f.snap)cloud.ready=0;cloud.hour=f.light.hour;
      const p=P('cloud'),n=8,s=Q.cloud/n;const km=.001;
      const go=(map,from,to)=>{if(from===0||!cloud.vals)cloud.vals={shape:[W.base*km,W.thick*km,W.cover,W.dense],drift:[W.drift[0]*km,W.drift[1]*km],keyD:f.light.dir,keyE:f.light.key.map((v,i)=>v*f.cloudKey),amb:f.light.up,under:f.cloudUnder,cirrus:W.cirrus,overcast:Math.pow(Math.min(1,W.cover),4),steps:Q.steps,vis:Math.max(W.vis*km,6),seed:0};
        bind(0,g.TEXTURE_3D,noise);bind(1,g.TEXTURE_2D,skyT.t);use(p,{far:0,noise:0,sky:1,...cloud.vals});g.bindFramebuffer(g.FRAMEBUFFER,cloud.maps[map].f);g.viewport(0,0,Q.cloud,Q.cloud);g.enable(g.SCISSOR_TEST);for(let i=from;i<to;i++){g.scissor((i%n)*s,Math.floor(i/n)*s,s,s);full();}g.disable(g.SCISSOR_TEST);if(from===0)cloud.start=[W.drift[0],W.drift[1]];cloud.off[map]=cloud.start;};
      if(!cloud.ready){cloud.vals=null;go(0,0,TILES);cloud.front=cloud.prev=0;cloud.ready=1;cloud.tile=0;cloud.vals=null;stats.cloudMaps++;cloud.mix=1;return;}
      const step=Math.min(TILES-cloud.tile,f.cloudTiles||1),into=[0,1,2].find(i=>i!==cloud.front&&i!==cloud.prev);go(into,cloud.tile,cloud.tile+step);cloud.tile+=step;cloud.mix=Math.min(1,cloud.tile/TILES);
      if(cloud.tile>=TILES){cloud.prev=cloud.front;cloud.front=into;cloud.tile=0;cloud.mix=0;cloud.vals=null;stats.cloudMaps++;}}
    function cloudUniforms(W){const a=cloud.maps[cloud.prev],b=cloud.maps[cloud.front],o=i=>[(W.drift[0]-cloud.off[i][0])*.001,(W.drift[1]-cloud.off[i][1])*.001];return {cloudA:2,cloudB:3,cloudMix:cloud.prev===cloud.front?1:cloud.mix,cloudH:(W.base+W.thick*.3)*.001,cloudOffA:o(cloud.prev),cloudOffB:o(cloud.front),a,b};}

    /* ---- géométrie ---- */
    const cells=new Map(),far=new Map();let terr=null,sea=null,shoreT=null,seaT=null,seaP=[0,0,1,0],gridTex=null,gridP=[0,0,0,0],terrTex=null;
    function mesh(v,index,stride,attrs){const vao=keep('vao',g.createVertexArray()),vb=keep('buf',g.createBuffer()),ib=keep('buf',g.createBuffer());g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,v,g.STATIC_DRAW);for(const [i,n,t,nrm,o] of attrs){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,t,nrm,stride,o);}
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,index,g.STATIC_DRAW);g.bindVertexArray(null);const bytes=v.byteLength+index.byteLength;stats.meshBytes+=bytes;return {vao,vb,ib,count:index.length,bytes};}
    const release=m=>{if(!m)return;drop('vao',m.vao);drop('buf',m.vb);drop('buf',m.ib);stats.meshBytes-=m.bytes;};
    function addCell(id,p){removeCell(id);cells.set(id,{...mesh(p.vertices,p.index,24,[[0,3,g.FLOAT,false,0],[1,4,g.BYTE,true,12],[2,4,g.UNSIGNED_BYTE,true,16],[3,4,g.UNSIGNED_BYTE,true,20]]),chunks:p.chunks,triangles:p.triangles});stats.cells=cells.size;}
    function removeCell(id){if(lawn.delete(id))tuft.key='';const c=cells.get(id);if(c){release(c);cells.delete(id);stats.cells=cells.size;}}
    function addFar(id,p){removeFar(id);if(!p.triangles)return;far.set(id,{...mesh(p.vertices,p.index,20,[[0,3,g.FLOAT,false,0],[1,4,g.BYTE,true,12],[2,4,g.UNSIGNED_BYTE,true,16]]),box:p.box,major:p.major,triangles:p.triangles});stats.farCells=far.size;}
    /* Photo d'une cellule ou vue d'ensemble : mipmaps et filtrage anisotrope ; `over` : {x,z,w,h} dans le repère commun. */
    const photos=new Map(),towns=new Set();let overview=null,far32=null;
    /* Relief et photo au-delà de la ville : h = { vertices, index, chunks }, im, over = { x, z, w, h }. */
    /* Pelouses : touffes des carreaux à portée, réunies dans un tampon refait seulement quand on change de carreau. */
    const lawn=new Map(),tuft={key:'',n:0,vao:null,b:null,made:new Map()};
    function addLawn(id,l){tuft.key='';if(l)lawn.set(id,l);else lawn.delete(id);for(const k of tuft.made.keys())if(k.startsWith(id+'|'))tuft.made.delete(k);}
    function drawGrass(f,common,vpm){if(!Q.grass||!lawn.size||f.flat)return;const list=[];for(const c of f.cells){const l=lawn.get(c.id);if(l)for(const [k,d] of Grass.around(l,f.eye[0]-c.x,f.eye[2]-c.z,Q.grass))list.push([d,c,l,k]);}if(!list.length)return;
      let fresh=2;const ready=[];for(const q of list){const [d,c,l,k]=q,at=c.id+'|'+k;let a=tuft.made.get(at);if(!a){if(!fresh)continue;fresh--;if(tuft.made.size>300)tuft.made.clear();tuft.made.set(at,a=Grass.tufts(l,k));}/* deux carreaux semés par image, jamais tout le parc d'un coup */const m=Math.floor(a.length/4*Grass.share(d,Q.grass<20?.5:1))*4;if(m)ready.push([at+m,a,m,c]);}
      const key=qn+f.anchor+ready.map(q=>q[0]).sort().join(';');if(key!==tuft.key){tuft.key=key;const parts=[];let n=0;for(const [,a,m,c] of ready){const b=a.slice(0,m);for(let i=0;i<m;i+=4){b[i]+=c.x;b[i+2]+=c.z;}parts.push(b);n+=m;}
        const all=new Float32Array(n);let o=0;for(const b of parts){all.set(b,o);o+=b.length;}if(!tuft.vao){tuft.vao=keep('vao',g.createVertexArray());tuft.b=keep('buf',g.createBuffer());g.bindVertexArray(tuft.vao);g.bindBuffer(g.ARRAY_BUFFER,tuft.b);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,16,0);g.vertexAttribDivisor(0,1);}g.bindVertexArray(null);g.bindBuffer(g.ARRAY_BUFFER,tuft.b);g.bufferData(g.ARRAY_BUFFER,all,g.DYNAMIC_DRAW);tuft.n=n/4;}
      stats.tufts=tuft.n;if(!tuft.n)return;g.disable(g.CULL_FACE);use(P('grass'),{...common,soft:0,vp:vpm,photoK:0,reach:Q.grass});g.bindVertexArray(tuft.vao);g.drawArraysInstanced(g.TRIANGLES,0,Grass.VERTS,tuft.n);stats.draws++;g.enable(g.CULL_FACE);}
    function setHorizon(h,im,over){if(far32){release(far32);drop('tex',far32.t);far32=null;}if(h)far32={...mesh(h.vertices,h.index,24,[[0,3,g.FLOAT,false,0],[1,3,g.FLOAT,false,12]]),chunks:h.chunks,t:photoTex(im),p:[over.x,over.z,over.w,over.h]};}
    function photoTex(im){const t=keep('tex',g.createTexture());bind(15,g.TEXTURE_2D,t);const n=Math.floor(Math.log2(Math.max(im.width,im.height)))+1;g.texStorage2D(g.TEXTURE_2D,n,g.RGBA8,im.width,im.height);g.texSubImage2D(g.TEXTURE_2D,0,0,0,g.RGBA,g.UNSIGNED_BYTE,im);g.generateMipmap(g.TEXTURE_2D);for(const [k,v] of [[g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);if(aniso)g.texParameterf(g.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);return t;}
    function addPhoto(id,im,over,town){if(over){if(overview)drop('tex',overview.t);overview={t:photoTex(im),p:[over.x,over.z,over.w,over.h]};}else{removePhoto(id);photos.set(id,photoTex(im));if(town)towns.add(id);else towns.delete(id);}stats.photos=photos.size;}
    function removePhoto(id){const t=photos.get(id);if(t){drop('tex',t);photos.delete(id);stats.photos=photos.size;}}
    function removeFar(id){const c=far.get(id);if(c){release(c);far.delete(id);stats.farCells=far.size;}}
    /* t : { vertices, index, cols, rows, step, heights, x, z } position du nœud nord-ouest dans le repère commun. */
    function setTerrain(t){release(terr);drop('tex',terrTex);drop('tex',shoreT);terr=terrTex=shoreT=sea=null;if(!t)return;terr={...mesh(t.vertices,t.index,24,[[0,3,g.FLOAT,false,0],[1,3,g.FLOAT,false,12]]),x:t.x,z:t.z,cols:t.cols,rows:t.rows,step:t.step};terrTex=tex(g.TEXTURE_2D,t.cols,t.rows,g.R32F,g.NEAREST);const h=new Float32Array(t.heights.length);for(let i=0;i<h.length;i++)h[i]=Number.isFinite(t.heights[i])?t.heights[i]:0;g.texSubImage2D(g.TEXTURE_2D,0,0,0,t.cols,t.rows,g.RED,g.FLOAT,h);
      sea=t.water?.wet||t.water?.wide?t.water:null;drop('tex',shoreT);shoreT=null;top.key='';if(sea){shoreT=tex(g.TEXTURE_2D,sea.cols,sea.rows,g.R16F,g.LINEAR);g.texSubImage2D(g.TEXTURE_2D,0,0,0,sea.cols,sea.rows,g.RED,g.FLOAT,sea.dist);}}
    /* ---- eau : deux spectres animés, carte des quais autour de la caméra, carreaux instanciés ---- */
    const spectra=[Water.waves(Water.SWELL,{from:1,to:24,peak:26,spread:2,by:'height',seed:7}),Water.waves(Water.RIPPLE,{from:2,to:30,peak:3,spread:1,by:'slope',seed:19})];let wave=null,sheet=null,seaMs=0;
    const top={t:null,f:null,rb:null,key:'',x:0,z:0,half:96,size:512,on:0};
    const levels=n=>Math.floor(Math.log2(n))+1,aniso=g.getExtension('EXT_texture_filter_anisotropic');
    function mipTex(n,fmt){const t=keep('tex',g.createTexture());bind(15,g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,levels(n),fmt,n,n);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);return t;}
    function freeWater(){if(wave){for(const t of wave.t)drop('tex',t);for(const f of wave.f)drop('fbo',f);wave=null;}if(top.t){drop('tex',top.t);drop('fbo',top.f);drop('rb',top.rb);top.t=null;top.key='';top.on=0;}}
    function updateWaves(t){const n=Q.wave;if(wave&&wave.n!==n)freeWater();if(!wave){const T3=[0,1,2].map(()=>{const t=mipTex(n,g.RGBA16F);if(aniso)g.texParameterf(g.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);return t;});wave={n,t:T3,f:[],at:null};
        for(const at of [[T3[0],T3[1]],[null,T3[2]]]){const f=keep('fbo',g.createFramebuffer());wave.f.push(f);g.bindFramebuffer(g.FRAMEBUFFER,f);at.forEach((t,i)=>t&&g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0+i,g.TEXTURE_2D,t,0));g.drawBuffers([at[0]?g.COLOR_ATTACHMENT0:g.NONE,g.COLOR_ATTACHMENT1]);}}
      if(wave.at===t)return;wave.at=t;bind(9,g.TEXTURE_2D,null);bind(10,g.TEXTURE_2D,null);bind(11,g.TEXTURE_2D,null);use(P('wave'),{far:0,t});spectra.forEach((s,i)=>{g.uniform4fv(P('wave').u.wv.l,s.wave);g.uniform1fv(P('wave').u.om.l,s.omega);set(P('wave'),'size',s.size);full({f:wave.f[i],w:n,h:n});});for(const t of wave.t){bind(15,g.TEXTURE_2D,t);g.generateMipmap(g.TEXTURE_2D);}}
    function updateTop(f){const e=f.eye,H2=top.half,ox=f.farOff[0],oz=f.farOff[1];top.on=sea&&e[1]<160&&Water.hasWater(sea,e[0]-ox-H2,e[2]-oz-H2,e[0]-ox+H2,e[2]-oz+H2)?1:0;if(!top.on)return;
      const key=f.epoch+'|'+f.anchor.join();if(top.key===key&&Math.hypot(e[0]-top.x,e[2]-top.z)<22)return;const n=top.size;
      if(!top.t){top.t=mipTex(n,g.RGBA8);top.f=keep('fbo',g.createFramebuffer());top.rb=keep('rb',g.createRenderbuffer());g.bindFramebuffer(g.FRAMEBUFFER,top.f);g.bindRenderbuffer(g.RENDERBUFFER,top.rb);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,n,n);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,top.rb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,top.t,0);}
      const q=H2*2/n;top.key=key;top.x=Math.round(e[0]/q)*q;top.z=Math.round(e[2]/q)*q;bind(8,g.TEXTURE_2D,null);g.bindFramebuffer(g.FRAMEBUFFER,top.f);g.viewport(0,0,n,n);g.enable(g.DEPTH_TEST);g.depthMask(true);g.depthFunc(g.LESS);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
      const pr=P('top');bind(12,g.TEXTURE_2D,shoreT);use(pr,{box:[top.x,top.z,1/H2,0],shoreD:12,terrP:[terr.x+ox,terr.z+oz,terr.step,1]});for(const c of f.cells){const m=cells.get(c.id);if(!m)continue;set(pr,'off',[c.x,c.z]);g.bindVertexArray(m.vao);for(const k of m.chunks)if(k.end[0]>k.start&&k.box[0]+c.x<top.x+H2&&k.box[3]+c.x>top.x-H2&&k.box[2]+c.z<top.z+H2&&k.box[5]+c.z>top.z-H2){g.drawElements(g.TRIANGLES,k.end[0]-k.start,g.UNSIGNED_INT,k.start*4);stats.draws++;}}
      bind(15,g.TEXTURE_2D,top.t);g.generateMipmap(g.TEXTURE_2D);stats.topMaps=(stats.topMaps||0)+1;g.disable(g.DEPTH_TEST);g.depthMask(false);}
    const wakeBuf=new Float32Array(24);
    /* Rade entière : profondeur et distance à la terre, une fois pour toutes. */
    function setSea(w){drop('tex',seaT);seaT=null;seaP=[0,0,1,0];if(!w)return;const a=new Float32Array(w.cols*w.rows*4);for(let i=0;i<w.depth.length;i++)a.set([w.depth[i],w.dist[i],w.open[i],0],i*4);seaT=tex(g.TEXTURE_2D,w.cols,w.rows,g.RGBA16F,g.LINEAR);g.texSubImage2D(g.TEXTURE_2D,0,0,0,w.cols,w.rows,g.RGBA,g.FLOAT,a);seaP=[w.x,w.z,1/w.step,1];}
    function waterUniforms(f){const s=Water.strength(f.wx.wind,f.calm),w=(f.wakes||[]).slice(0,6);wakeBuf.fill(0);w.forEach((v,i)=>wakeBuf.set(v,i*4));return {seaT:14,seaP:[seaP[0]+f.farOff[0],seaP[1]+f.farOff[1],seaP[2],seaP[3]],waveA:9,waveB:10,waveC:11,shoreD:12,nearM:8,seaK:[s.height,s.slope,Water.SWELL,Water.RIPPLE],seaD:Water.DIR,nearP:[top.x,top.z,1/top.half,top.on],wakes:wakeBuf,wakeN:w.length};}
    function drawSea(f,common,vpm,planes,close){const ox=f.farOff[0],oz=f.farOff[1],e=[f.eye[0]-ox,f.eye[1],f.eye[2]-oz],box=[0,-3,0,0,3,0],see=(x0,z0,x1,z1)=>{box[0]=x0-2;box[2]=z0-2;box[3]=x1+2;box[5]=z1+2;return Mesh.visible(planes,box,ox,oz);};
      const list=Water.nodes(sea,e,close?{min:4,root:4096,reach:top.half*1.42,see,inside:[top.x-ox-top.half,top.z-oz-top.half,top.x-ox+top.half,top.z-oz+top.half]}:{min:Q.seaMin,reach:Math.min(6500,f.wx.vis*1.6),see});const n=list.length/3;if(!n)return;bind(14,g.TEXTURE_2D,seaT);
      if(!sheet){const m=Water.patch();sheet={vao:keep('vao',g.createVertexArray()),b:[0,1,2].map(()=>keep('buf',g.createBuffer())),count:m.index.length};g.bindVertexArray(sheet.vao);g.bindBuffer(g.ARRAY_BUFFER,sheet.b[0]);g.bufferData(g.ARRAY_BUFFER,m.vertices,g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,sheet.b[1]);g.bufferData(g.ELEMENT_ARRAY_BUFFER,m.index,g.STATIC_DRAW);g.bindBuffer(g.ARRAY_BUFFER,sheet.b[2]);g.enableVertexAttribArray(1);g.vertexAttribPointer(1,3,g.FLOAT,false,0,0);g.vertexAttribDivisor(1,1);}
      g.bindVertexArray(sheet.vao);g.bindBuffer(g.ARRAY_BUFFER,sheet.b[2]);g.bufferData(g.ARRAY_BUFFER,list,g.STREAM_DRAW);use(P('sea'),{...common,vp:vpm,off:[ox,oz],close:close?1:0,shCast:close?1:0});g.drawElementsInstanced(g.TRIANGLES,sheet.count,g.UNSIGNED_SHORT,0,n);stats.draws++;stats.seaTriangles+=n*sheet.count/3;}
    const beamA=new Float32Array(24),beamB=new Float32Array(18);
    function beamUniforms(f){const b=f.models?.beams||[];b.forEach((q,i)=>{beamA.set([...q.p,2600*q.k],i*4);beamB.set(q.d,i*3);});return {beamP:beamA,beamD:beamB,beamN:b.length};}
    function setGrid(G,x,z){const n=Mesh.LAYERS.length;if(gridTex&&gridTex.size79!==G.size){drop('tex',gridTex);gridTex=null;}if(!gridTex)gridTex=tex(g.TEXTURE_3D,G.size,G.size,g.RGBA16F,g.LINEAR,g.CLAMP_TO_EDGE,n);gridTex.size79=G.size;bind(15,g.TEXTURE_3D,gridTex);g.texSubImage3D(g.TEXTURE_3D,0,0,0,0,G.size,G.size,n,g.RGBA,g.FLOAT,G.data);gridP=[x,z,1/(G.size*G.cell),0];}
    let dyn=null;function dynamic(data){if(!dyn){dyn={vao:keep('vao',g.createVertexArray()),vb:keep('buf',g.createBuffer()),cap:0,count:0,scratch:new Float32Array(0)};g.bindVertexArray(dyn.vao);g.bindBuffer(g.ARRAY_BUFFER,dyn.vb);for(let i=0;i<3;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,36,i*12);}g.bindVertexArray(null);}
      const n=data.length;dyn.count=n/9;if(!n)return;if(dyn.scratch.length<n)dyn.scratch=new Float32Array(Math.ceil(n*1.5));dyn.scratch.set(data);g.bindBuffer(g.ARRAY_BUFFER,dyn.vb);if(dyn.cap<n){dyn.cap=dyn.scratch.length;g.bufferData(g.ARRAY_BUFFER,dyn.cap*4,g.DYNAMIC_DRAW);}g.bufferSubData(g.ARRAY_BUFFER,0,dyn.scratch.subarray(0,n));}


    /* ---- modèles : un tampon par lot, un tableau d'attributs par maillage, créé au premier usage ---- */
    const packs=new Map(),people=new Map();
    function addPack(name,m){removePack(name);const vb=keep('buf',g.createBuffer()),ib=keep('buf',g.createBuffer());g.bindVertexArray(null);g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,m.data.v,g.STATIC_DRAW);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,m.data.i,g.STATIC_DRAW);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,null);const bytes=m.data.v.byteLength+m.data.i.byteLength;packs.set(name,{vb,ib,meshes:m.meshes,vao:new Map(),bytes});stats.modelBytes=(stats.modelBytes||0)+bytes;}
    function removePack(name){const p=packs.get(name);if(!p)return;for(const v of p.vao.values())drop('vao',v);drop('buf',p.vb);drop('buf',p.ib);stats.modelBytes-=p.bytes;packs.delete(name);}
    function meshVao(p,name){let v=p.vao.get(name);if(v)return v;const o=p.meshes[name].v[0]*16;v=keep('vao',g.createVertexArray());g.bindVertexArray(v);g.bindBuffer(g.ARRAY_BUFFER,p.vb);for(const [i,n,t,nr,at] of [[0,3,g.UNSIGNED_SHORT,true,0],[1,2,g.UNSIGNED_BYTE,false,6],[2,3,g.BYTE,true,8],[3,3,g.UNSIGNED_BYTE,false,11]]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,t,nr,16,o+at);}g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,p.ib);p.vao.set(name,v);return v;}
    /* Personnage texturé (visage, chevelure, tenue complète) ; `size` borne la texture de couleur. */
    function addPerson(id,m,images){removePerson(id);const D=m.data,vao=keep('vao',g.createVertexArray()),bufs=[];g.bindVertexArray(vao);let bytes=0;const attr=(i,data,n,type,nr,int)=>{const b=keep('buf',g.createBuffer());bufs.push(b);bytes+=data.byteLength;g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);g.enableVertexAttribArray(i);if(int)g.vertexAttribIPointer(i,n,type,0,0);else g.vertexAttribPointer(i,n,type,nr,0,0);};
      attr(0,D.pos,4,g.UNSIGNED_SHORT,true);attr(1,D.nrm,4,g.BYTE,true);attr(2,D.uv,2,g.UNSIGNED_SHORT,true);attr(3,D.joints,4,g.UNSIGNED_BYTE,false,true);attr(4,D.weights,4,g.UNSIGNED_BYTE,true);const ib=keep('buf',g.createBuffer());bufs.push(ib);bytes+=D.index.byteLength;g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,D.index,g.STATIC_DRAW);g.bindVertexArray(null);
      const tx=images.map(im=>{const t=keep('tex',g.createTexture());bind(15,g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);bytes+=im.width*im.height*5.33;return t;});
      people.set(id,{vao,bufs,tx,boxO:m.boxO,boxS:m.boxS,bytes});stats.modelBytes=(stats.modelBytes||0)+bytes;}
    function removePerson(id){const p=people.get(id);if(!p)return;drop('vao',p.vao);p.bufs.forEach(b=>drop('buf',b));p.tx.forEach(t=>drop('tex',t));stats.modelBytes-=p.bytes;people.delete(id);}
    let flip=false;const NOFIN=new Float32Array(4),boxB=[0,0,0,0,0,0],seamB=new Float32Array(32),rootB=new Float32Array(12);
    const inView=(pl,q)=>{const [x,y,z]=q.x,r=q.r;boxB[0]=x-r;boxB[1]=y-r;boxB[2]=z-r;boxB[3]=x+r;boxB[4]=y+r;boxB[5]=z+r;return Mesh.visible(pl,boxB,0,0);};
    function drawRigs(list,pl,vals,cast,pane=false){let tris=0,seen=0,cull=true;const eye=cast?.eye;
      for(const human of [false,true]){if(!cast){g[human?'disable':'enable'](g.CULL_FACE);g.frontFace(flip?g.CW:g.CCW);}const pr=P((human?'human':'rig')+(cast?'cast':'')),u=pr.u;let begun=false,lastB=null,lastR=null,lastP=null,lastT=null,lastS=undefined,lastW=-1;const v4=(k,a)=>u[k]&&g.uniform4fv(u[k].l,a),f1=(k,v)=>u[k]&&g.uniform1f(u[k].l,v);
        for(const q of list){if(!!q.person!==human||cast&&(q.hand||q.ghost||Math.hypot(q.x[0]-eye[0],q.x[2]-eye[2])>cast.reach)||!inView(pl,q))continue;let vao,range,oB,sB;
          if(human){const m=people.get(q.person);if(!m||!q.range?.[1])continue;vao=m.vao;range=q.range;oB=m.boxO;sB=m.boxS;if(!cast&&lastT!==m){lastT=m;if(!begun){use(pr,vals);begun=true;}bind(13,g.TEXTURE_2D,m.tx[0]);bind(14,g.TEXTURE_2D,m.tx[1]);bind(7,g.TEXTURE_2D,m.tx[2]||null);f1('dressed',m.tx[2]?1:0);}}
          else{const p=packs.get(q.pack),m=p?.meshes[q.name];if(!m)continue;vao=meshVao(p,q.name);const l=m.lods[Math.min(m.lods.length-1,q.lod+(cast?1:0))];range=[m.i[0]+l[0],l[1]];oB=m.o;sB=m.s;
            /* Vitres rangées en fin de niveau : sautées avec la caisse (l'ombre laisse aussi entrer le jour), puis dessinées seules. */const n=q.clear>0&&!flip?m.panes?.[Math.min(m.lods.length-1,q.lod+(cast?1:0))]||0:0;if(n)range=pane?[range[0]+range[1]-n,n]:[range[0],range[1]-n];
            if(!cast){if(!begun){use(pr,vals);begun=true;}const c=pane?!q.cabin:!n;if(c!==cull){cull=c;g[c?'enable':'disable'](g.CULL_FACE);}f1('paneK',n?pane?2:1:0);f1('clear',q.clear||0);}}
          if(!begun){use(pr,vals);begun=true;}g.bindVertexArray(vao);g.uniform3fv(u.boxO.l,oB);g.uniform3fv(u.boxS.l,sB);if(lastB!==q.bones){v4('bones',q.bones);lastB=q.bones;}if(lastR!==q.root){rootB.set(q.root);v4('root',rootB);lastR=q.root;}
          if(!cast){const wt=q.dry?0:vals.wet;if(wt!==lastW){lastW=wt;f1('wet',wt);}if(human){const t=q.tint;v4('tint',t.tint);g.uniform3fv(u.tref.l,t.ref);v4('dye',t.dye);for(const k of ['dyeP','hairO','weave','weaveC'])v4(k,t[k]);}
            else{if(lastP!==q.pal){v4('pal',q.pal);lastP=q.pal;}const ss=q.seams||null;if(ss!==lastS){lastS=ss;if(ss){seamB.fill(0);ss.slice(0,8).forEach((v,i)=>seamB.set(v,i*4));v4('seam',seamB);}f1('seamN',ss?Math.min(8,ss.length):0);}v4('lamps',q.lamps||[0,0,0,0]);v4('fin',q.fin||NOFIN);f1('kind',q.car||q.wheel?1:q.robot?2:0);f1('wear',q.wear||0);f1('cut',q.cut?1:0);f1('flashK',q.flash||0);f1('fade',q.fade||0);f1('weapon',q.hand?1:0);g.frontFace(!!q.hand!==flip?g.CW:g.CCW);f1('seed',(q.pal[0]*7+q.pal[4]*13)%1);}}
          g.drawElements(g.TRIANGLES,range[1],g.UNSIGNED_SHORT,range[0]*2);stats.draws++;seen++;tris+=range[1]/3;}}
      if(!cast){g.enable(g.CULL_FACE);g.frontFace(flip?g.CW:g.CCW);}return [tris,seen];}
    /* Vitres des véhicules : deuxième passe fondue, du plus loin au plus près, sans écrire ni profondeur ni normales ;
     * brume, reflets et particules lisent donc toujours ce qui est derrière le verre. */
    function drawPanes(list,pl,vals){const eye=vals.eye,L=list.filter(q=>q.clear>0&&packs.get(q.pack)?.meshes[q.name]?.panes);if(!L.length)return [0,0];const d=q=>(q.x[0]-eye[0])**2+(q.x[1]-eye[1])**2+(q.x[2]-eye[2])**2;L.sort((a,b)=>(a.cabin||0)-(b.cabin||0)||d(b)-d(a));
      g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);g.drawBuffers([g.COLOR_ATTACHMENT0,g.NONE]);const r=drawRigs(L,pl,vals,null,true);g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1]);g.depthMask(true);g.disable(g.BLEND);return r;}
    const blobB=new Float32Array(384);
    function drawBlobs(list,vpm,eye){const n=list.length/10;if(!n)return;const pr=P('blob');use(pr,{vp:vpm,eye});g.bindVertexArray(none);g.enable(g.BLEND);g.blendFunc(g.ZERO,g.SRC_COLOR);g.depthMask(false);g.disable(g.CULL_FACE);for(let a=0;a<n;a+=32){const c=Math.min(32,n-a);for(let i=0;i<c;i++){const s=(a+i)*10,d=i*12;for(let k=0;k<3;k++){blobB[d+k]=list[s+k];blobB[d+4+k]=list[s+3+k];blobB[d+8+k]=list[s+6+k];}blobB[d+11]=list[s+9];}g.uniform4fv(pr.u.blob.l,blobB);g.drawArraysInstanced(g.TRIANGLES,0,6,c);stats.draws++;}g.disable(g.BLEND);g.depthMask(true);g.enable(g.CULL_FACE);}

    /* ---- cibles ---- */
    function setQuality(n){n=QUALITY[n]?n:'moyenne';if(n===qn)return;qn=n;Q=QUALITY[n];freeTargets();}
    function freeTargets(){if(T){for(const k of ['mir','main','res','merge','ao','ao2','fog','fog2','ssr','ssr2','shaft','shaft2'])free(T[k]);T.bloom.forEach(free);T=null;}free(shadow);shadow=null;freeWater();}
    function ensure(w,h){if(T&&T.w===w&&T.h===h)return;const keepShadow=shadow;shadow=null;freeTargets();shadow=keepShadow;T={w,h,bloom:[]};let bytes=0;const add=(k,...a)=>{T[k]=target(...a);bytes+=T[k].w*T[k].h*(a[2]===g.RGBA8?4:8);};
      add('res',w,h);T.res.n=tex(g.TEXTURE_2D,w,h,g.RGBA8,g.NEAREST);T.res.d=tex(g.TEXTURE_2D,w,h,g.DEPTH_COMPONENT24,g.NEAREST);g.bindFramebuffer(g.FRAMEBUFFER,T.res.f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT1,g.TEXTURE_2D,T.res.n,0);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,T.res.d,0);g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1]);if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Cible de ville incomplète');bytes+=w*h*8;
      const lim=g.getInternalformatParameter(g.RENDERBUFFER,g.RGBA16F,g.SAMPLES)?.[0]||0,ms=Math.min(Q.msaa,lim);
      if(ms>1){const f=keep('fbo',g.createFramebuffer()),rbs=[];g.bindFramebuffer(g.FRAMEBUFFER,f);for(const [fmt,at] of [[g.RGBA16F,g.COLOR_ATTACHMENT0],[g.RGBA8,g.COLOR_ATTACHMENT1],[g.DEPTH_COMPONENT24,g.DEPTH_ATTACHMENT]]){const r=keep('rb',g.createRenderbuffer());rbs.push(r);g.bindRenderbuffer(g.RENDERBUFFER,r);g.renderbufferStorageMultisample(g.RENDERBUFFER,ms,fmt,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,at,g.RENDERBUFFER,r);}
        g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1]);if(g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE){T.main={f,rbs,w,h};bytes+=w*h*16*ms;}else free({f,rbs});}
      const half=k=>[Math.max(8,Math.round(w*k)),Math.max(8,Math.round(h*k))];add('merge',w,h);add('shaft',...half(.25));add('shaft2',...half(.25));if(Q.ssao){add('ao',...half(.5),g.RGBA8);add('ao2',...half(.5),g.RGBA8);}if(Q.fog){add('fog',...half(.25));add('fog2',...half(.25));}if(Q.seaSsr){add('ssr',...half(.5));add('ssr2',...half(.5));}
      if(Q.mirror){add('mir',...half(Q.mirror));const b=keep('rb',g.createRenderbuffer());g.bindRenderbuffer(g.RENDERBUFFER,b);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,T.mir.w,T.mir.h);g.bindFramebuffer(g.FRAMEBUFFER,T.mir.f);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,b);T.mir.rbs=[b];bytes+=T.mir.w*T.mir.h*4;}
      for(let i=0,k=.5;i<Q.bloom;i++,k/=2)T.bloom.push(target(...half(k)));bytes+=w*h*8*.34;stats.targetBytes=Math.round(bytes);}
    function ensureShadow(){if(shadow)return;const s=Q.shadow,t=tex(g.TEXTURE_2D_ARRAY,s,s,g.DEPTH_COMPONENT24,g.LINEAR,g.CLAMP_TO_EDGE,Q.cascades);g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_COMPARE_FUNC,g.LEQUAL);
      const fs=[];for(let i=0;i<Q.cascades;i++){const f=keep('fbo',g.createFramebuffer());g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTextureLayer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,t,0,i);g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);fs.push(f);}shadow={t,fs,m:[new Float32Array(16),new Float32Array(16)],last:null,s};}
    let adapt=null;
    /* Où est le soleil à l'écran, et combien l'air le montre ; 0 : derrière, couché, couvert ou lieu fermé. */
    function shafts(f,V,t,asp){const L=f.light,s=L.sun,z=V.f[0]*s[0]+V.f[1]*s[1]+V.f[2]*s[2];if(f.flat||!L.isSun||L.sunElevation<-.5||z<.18)return false;const x=(V.r[0]*s[0]+V.r[1]*s[1]+V.r[2]*s[2])/z/(t*asp)*.5+.5,y=(V.u[0]*s[0]+V.u[1]*s[1]+V.u[2]*s[2])/z/t*.5+.5,off=Math.max(0,Math.abs(x-.5)-.5,Math.abs(y-.5)-.5);
      const k=.30*Math.min(1,.35+9000/f.wx.vis)*(1-Math.pow(f.wx.cover,3))*Math.max(0,1-off*2.2)*Math.min(1,(z-.18)*4);if(k<.004)return false;
      bind(8,g.TEXTURE_2D,T.res.t);use(P('shaft'),{far:0,colT:8,dT:7,sunP:[x,y,asp,k],taps:Q.fog?28:16});full(T.shaft);for(const [a,b] of [[T.shaft,T.shaft2],[T.shaft2,T.shaft]]){bind(8,g.TEXTURE_2D,a.t);use(P('blur'),{far:0,a:8,px:[1/a.w,1/a.h]});full(b);}stats.draws+=3;return true;}
    /* Projections d'eau : simulées au processeur, dessinées en un appel instancié, estompées contre le décor. */
    let mist=null;function drawSpray(f,common,ray,vpm){if(f.calm){mist?.pool.clear();return;}if(!mist){const vao=keep('vao',g.createVertexArray()),b=keep('buf',g.createBuffer()),S=Spray.STRIDE*4;g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,(Spray.MAX+Spray.EXTRA)*S,g.STREAM_DRAW);for(const [i,n,o] of [[0,4,0],[1,3,16],[2,2,28]]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,S,o);g.vertexAttribDivisor(i,1);}g.bindVertexArray(null);mist={vao,b,pool:Spray.pool(),at:f.anchor.slice()};}
      const M=mist.pool,W=f.wx,dt=Math.min(.05,f.live??f.dt),s=Water.strength(W.wind,false),wind=[Water.DIR[0]*W.wind*.32,Water.DIR[1]*W.wind*.32];if(f.snap)M.clear();if(f.anchor[0]!==mist.at[0]||f.anchor[1]!==mist.at[1]){M.shift(mist.at[0]-f.anchor[0],mist.at[1]-f.anchor[1]);mist.at=f.anchor.slice();}
      if(dt>0){if(!f.dim)M.emit(dt,{eye:f.eye,time:f.time,rain:W.rain,wet:W.wet,waves:s.height,sea:top.on?sea:null,seaOff:f.farOff,wakes:f.wakes,jets:f.jets,ground:f.ground,share:Q.fog?1:.5});for(const b of f.bursts||[])M.burst(...b);M.step(dt,wind);}
      const d=M.pack(f.models?.puffs),n=d.length/Spray.STRIDE;stats.particles=n;if(!n)return;g.bindBuffer(g.ARRAY_BUFFER,mist.b);g.bufferSubData(g.ARRAY_BUFFER,0,d);bind(13,g.TEXTURE_2D,overview?.t||null);bind(7,g.TEXTURE_2D,T.res.d);use(P('spray'),{...common,...ray,vp:vpm,soft:0,shLift:.02});g.bindFramebuffer(g.FRAMEBUFFER,T.merge.f);g.viewport(0,0,T.merge.w,T.merge.h);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.bindVertexArray(mist.vao);g.drawArraysInstanced(g.TRIANGLES,0,6,n);g.bindVertexArray(none);g.disable(g.BLEND);stats.draws++;}

    function drawCells(list,P_,eye,pr,most,lodEye){let tris=0,fullT=0;const lit=!!pr.u.photoT;for(const c of list){const m=cells.get(c.id);if(!m)continue;if(lit){const t=photos.get(c.photo||c.id);bind(7,g.TEXTURE_2D,t||overview?.t||null);set(pr,'photoK',t?towns.has(c.photo||c.id)?.75:1:0);}const r=Mesh.ranges(m,P_,lodEye||eye,c.x,c.z,[],1,most);if(!r.length)continue;set(pr,'off',[c.x,c.z]);g.bindVertexArray(m.vao);for(const [a,b] of r){g.drawElements(g.TRIANGLES,b-a,g.UNSIGNED_INT,a*4);stats.draws++;tris+=(b-a)/3;}fullT+=m.triangles;}return [tris,fullT];}
    function shadows(f,eye){ensureShadow();const L=f.light;if(L.shadow<.02){shadow.on=0;return;}shadow.on=L.shadow;const key=L.dir.map(v=>v.toFixed(2)).join()+f.epoch;
      g.enable(g.DEPTH_TEST);g.depthMask(true);g.depthFunc(g.LESS);g.disable(g.CULL_FACE);g.enable(g.POLYGON_OFFSET_FILL);const pr=P('depth');
      for(let i=0;i<Q.cascades;i++){const half=Q.cascades===1?70:i?230:34;if(i&&shadow.last&&shadow.last.key===key&&Math.hypot(eye[0]-shadow.last.x,eye[2]-shadow.last.z)<14&&frameN-shadow.last.n<90)continue;
        const m=cascade([eye[0],eye[1],eye[2]],L.dir,half,shadow.s);shadow.m[i]=m;if(i)shadow.last={key,x:eye[0],z:eye[2],n:frameN};g.bindFramebuffer(g.FRAMEBUFFER,shadow.fs[i]);g.viewport(0,0,shadow.s,shadow.s);g.clear(g.DEPTH_BUFFER_BIT);g.polygonOffset(i?2.2:1.6,i?6:4);use(pr,{vp:m,hide:[0,0,0,0]});
        const pl=Mesh.planes(m);const [t]=drawCells(f.cells,pl,eye,pr,i?1:2);stats.shadowTriangles+=t;if(!i&&dyn?.count){set(pr,'off',[0,0]);set(pr,'hide',[...eye,1]);g.bindVertexArray(dyn.vao);g.drawArrays(g.TRIANGLES,0,dyn.count);stats.draws++;}
        if(!i&&f.models?.list.length){const [t]=drawRigs(f.models.list,pl,{vp:m,weapon:0},{eye,reach:half*1.3});stats.shadowTriangles+=t;}}
      g.disable(g.POLYGON_OFFSET_FILL);g.enable(g.CULL_FACE);}

    /* Reflet plan : le monde est retourné sous le niveau zéro (y → −y) et dessiné du même point de vue, à demi-définition.
     * Le pixel de mer lit alors l'image au même endroit de l'écran. Bâti, lointain et objets mobiles ; ni mer ni lames d'eau. */
    function mirror(f,common,V,asp,ray){const Y=new Float32Array([1,0,0,0, 0,-1,0,0, 0,0,1,0, 0,0,0,1]),vm=mul(V.m,Y),eye=[f.eye[0],-f.eye[1],f.eye[2]],dn=v=>[v[0],-v[1],v[2]],co={...common,eye,flipK:1,soft:0,ssrOn:0,matK:0,rooms:0},m=T.mir;let tr=0;
      g.bindFramebuffer(g.FRAMEBUFFER,m.f);g.viewport(0,0,m.w,m.h);g.disable(g.CULL_FACE);g.disable(g.DEPTH_TEST);g.depthMask(false);use(P('skydraw'),{...co,far:1,fx:dn(ray.fx),fy:dn(ray.fy),fz:dn(ray.fz),veil:Math.min(1,Math.pow(700/f.wx.vis,1.1))});g.bindVertexArray(none);g.drawArrays(g.TRIANGLES,0,3);g.enable(g.DEPTH_TEST);g.depthMask(true);g.depthFunc(g.LEQUAL);g.clear(g.DEPTH_BUFFER_BIT);
      const vf=mul(perspective(f.fov,asp,12,6500),vm),pf=Mesh.planes(vf),pr=P('far');use(pr,{...co,vp:vf,off:[f.farOff[0],0,f.farOff[1]],dyn:0,edge:0,bounds:[-1e9,-1e9,1e9,1e9]});
      for(const [id,q] of far){if(f.farSkip.has(id)||Mesh.distance(q.box,f.eye,f.farOff[0],f.farOff[1])>1600||!Mesh.visible(pf,q.box,f.farOff[0],f.farOff[1])||!q.major)continue;g.bindVertexArray(q.vao);g.drawElements(g.TRIANGLES,q.major,g.UNSIGNED_INT,0);stats.draws++;tr+=q.major/3;}
      if(terr){set(pr,'dyn',1);set(pr,'off',[terr.x+f.farOff[0],-.6,terr.z+f.farOff[1]]);g.vertexAttrib4f(2,.2,.2,.2,1);g.bindVertexArray(terr.vao);g.drawElements(g.TRIANGLES,terr.count,g.UNSIGNED_INT,0);stats.draws++;tr+=terr.count/3;}
      g.clear(g.DEPTH_BUFFER_BIT);flip=true;g.enable(g.CULL_FACE);g.cullFace(g.BACK);g.frontFace(g.CW);const vp=mul(perspective(f.fov,asp,NEAR,FAR),vm),pl=Mesh.planes(vp),pc=P('city');use(pc,{...co,vp,dyn:0,shCast:1});tr+=drawCells(f.cells,pl,f.eye,pc,1)[0];
      if(f.models)tr+=drawRigs(f.models.list.filter(q=>!q.hand&&!q.inside),pl,{...co,shLift:.03,vp,baseT:13,nrmT:14,maskT:7,weapon:0},null)[0];flip=false;g.frontFace(g.CCW);stats.mirror=tr;bind(13,g.TEXTURE_2D,overview?.t||null);bind(14,g.TEXTURE_2D,seaT);bind(7,g.TEXTURE_2D,overview?.t||null);}

    /* f : { eye, dir, fov, time, dt, light (sky.frame), wx (sky.start), turb, flash, cells:[{id,x,z}], farSkip:Set, farOff:[x,z], anchor, dynamic, scale, calm, contrast, nit } */
    /* Lieu hors relief : terrain, horizon et mer restent en mémoire, simplement ignorés. */
    function render(f){if(!f.flat)return paint(f);const keep=[terr,far32,sea,overview,top.on];terr=far32=sea=overview=null;top.on=0;try{return paint({...f,farSkip:{has:()=>true}});}finally{[terr,far32,sea,overview,top.on]=keep;}}
    function paint(f){
      const c=g.canvas,w=Math.max(16,Math.round(c.width*f.scale)),h=Math.max(16,Math.round(c.height*f.scale)),L=f.light,W=f.wx;Object.assign(stats,{draws:0,triangles:0,nearTriangles:0,farTriangles:0,fullTriangles:0,shadowTriangles:0,seaTriangles:0,mirror:0});frameN++;
      g.disable(g.BLEND);g.disable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.depthMask(false);ensureNoise();ensureMats();ensureSky({sun:L.sun,turb:f.turb});updateClouds(f);ensure(w,h);dynamic(f.dynamic||[]);updateWaves(f.calm?0:f.time%Water.LOOP);updateTop(f);
      const eye=f.eye,asp=c.width/c.height,V=view(eye,f.dir),t=Math.tan(f.fov/2),fx=V.r.map(v=>v*t*asp),fy=V.u.map(v=>v*t),fz=V.f,vp=mul(perspective(f.fov,asp,NEAR,FAR),V.m),K=cloudUniforms(W);shadows(f,eye);
      const over=Math.pow(Math.min(1,W.cover),4),lumUp=L.up,sunVis=L.sunElevation>-1.2?1:0;
      const common={skyT:1,cloudA:2,cloudB:3,cloudMix:K.cloudMix,cloudH:K.cloudH,cloudOffA:K.cloudOffA,cloudOffB:K.cloudOffB,sunD:L.sun,moonD:L.moon,sunDisc:[3e6,2.6e6,2.1e6].map((v,i)=>sunVis*Math.min(6e4,v*Math.max(.001,L.isSun?L.key[i]/128000:0))),glow:[1.25,.72,.98].map(v=>v*L.halo*.045),cityHaze:[1.1,.62,.8].map(v=>v*L.halo*.03*Math.min(3,2600/W.vis)),nightK:L.night*(1-over),flash:f.flash,expo:L.exposure,skyGain:f.dim?0:1,overcast:over,overC:lumUp,
        eye,haze:[3.0/W.vis,f.hazeH||420],hazeTint:W.tint,shadowT:4,shM0:shadow.m[0],shM1:shadow.m[1],shOn:shadow.on,shRes:shadow.s,shLift:0,shN:Q.cascades,soft:Q.soft,flipK:0,matT:15,matK:Q.detail&&matN>=Matter.LAYERS.length?1:0,keyD:L.dir,keyE:L.key,ambUp:L.up.map(v=>v+f.flash*9*(L.night*.9+.1)),ambMid:L.mid.map(v=>v+f.flash*6*(L.night*.9+.1)),ambDn:L.ground,gridT:5,gridP:[gridP[0]+f.gridOff[0],gridP[1]+f.gridOff[1],gridP[2],0],terrT:6,terrP:terr?[terr.x+f.farOff[0],terr.z+f.farOff[1],terr.step,1]:[0,0,1,0],noise:0,photoT:7,overT:13,overP:overview?.p||[0,0,0,0],photoK:0,wind:f.calm?0:Math.min(1,(W.wind||0)/16),anchor:f.anchor,time:f.time%1000,wet:W.wet,rain:W.rain,awakeK:L.awake,lampK:Math.max(L.lamps,.02),nit:f.nit,detail:Q.detail,rooms:Q.rooms,ssrOn:Q.ssr?1:0,calm:f.calm?1:0,...beamUniforms(f),...waterUniforms(f)};
      const bindAll=()=>{bind(0,g.TEXTURE_3D,noise);bind(1,g.TEXTURE_2D,skyT.t);bind(2,g.TEXTURE_2D,K.a.t);bind(3,g.TEXTURE_2D,K.b.t);bind(4,g.TEXTURE_2D_ARRAY,shadow.t);bind(5,g.TEXTURE_3D,gridTex);bind(6,g.TEXTURE_2D,terrTex);bind(8,g.TEXTURE_2D,top.t);wave.t.forEach((t,i)=>bind(9+i,g.TEXTURE_2D,t));bind(12,g.TEXTURE_2D,shoreT);bind(14,g.TEXTURE_2D,seaT);bind(13,g.TEXTURE_2D,overview?.t||null);bind(7,g.TEXTURE_2D,overview?.t||null);bind(15,g.TEXTURE_2D_ARRAY,mats);};
      if(!gridTex)setGrid(Mesh.grid(8,4),0,0);bindAll();if(T.mir&&sea&&top.on)mirror(f,common,V,asp,{fx,fy,fz});const main=T.main||T.res;g.bindFramebuffer(g.FRAMEBUFFER,main.f);g.viewport(0,0,w,h);g.enable(g.DEPTH_TEST);g.depthMask(true);g.depthFunc(g.LEQUAL);g.clearBufferfv(g.COLOR,0,[0,0,0,1]);g.clearBufferfv(g.COLOR,1,[0,1,.5,.5]);g.clear(g.DEPTH_BUFFER_BIT);
      // 1. lointain : projection à part (12 m – 6 km), puis profondeur remise à zéro.
      use(P('skydraw'),{...common,far:1,fx,fy,fz,veil:Math.min(1,Math.pow(700/W.vis,1.1))});g.depthMask(false);g.bindVertexArray(none);g.drawArrays(g.TRIANGLES,0,3);g.depthMask(true);
      const vf=mul(perspective(f.fov,asp,12,far32?34000:6500),V.m),pf=Mesh.planes(vf),pr=P('far');g.disable(g.CULL_FACE);const B=terr?[terr.x+f.farOff[0],terr.z+f.farOff[1],terr.x+f.farOff[0]+(terr.cols-1)*terr.step,terr.z+f.farOff[1]+(terr.rows-1)*terr.step]:[-1e9,-1e9,1e9,1e9];
      const reach=Math.min(6500,W.vis*1.6);use(pr,{...common,vp:vf,off:[f.farOff[0],0,f.farOff[1]],dyn:0,edge:far32?0:1,bounds:B});
      if(far32){set(pr,'dyn',1);set(pr,'edge',2);set(pr,'overP',far32.p);bind(13,g.TEXTURE_2D,far32.t);g.vertexAttrib4f(2,.2,.2,.2,1);g.bindVertexArray(far32.vao);for(const c of far32.chunks){if(!Mesh.visible(pf,c.box,f.farOff[0],f.farOff[1])||c.box[4]<=0&&Mesh.distance(c.box,eye,f.farOff[0],f.farOff[1])<5000&&sea)continue;const n=c.end-c.start;g.drawElements(g.TRIANGLES,n,g.UNSIGNED_INT,c.start*4);stats.draws++;stats.farTriangles+=n/3;}bind(13,g.TEXTURE_2D,overview?.t||null);set(pr,'overP',overview?.p||[0,0,0,0]);set(pr,'dyn',0);set(pr,'edge',0);}
      for(const [id,m] of far){if(f.farSkip.has(id))continue;const d=Mesh.distance(m.box,eye,f.farOff[0],f.farOff[1]);if(d>reach||!Mesh.visible(pf,m.box,f.farOff[0],f.farOff[1]))continue;const n=d>(Q.farAll?1400:700)?m.major:m.count;if(!n)continue;g.bindVertexArray(m.vao);g.drawElements(g.TRIANGLES,n,g.UNSIGNED_INT,0);stats.draws++;stats.farTriangles+=n/3;}
      if(terr){set(pr,'dyn',1);set(pr,'off',[B[0],-.6,B[1]]);g.vertexAttrib4f(2,.2,.2,.2,1);g.bindVertexArray(terr.vao);g.drawElements(g.TRIANGLES,terr.count,g.UNSIGNED_INT,0);stats.draws++;stats.farTriangles+=terr.count/3;}
      if(sea)drawSea(f,common,vf,pf,false);
      g.clear(g.DEPTH_BUFFER_BIT);
      // 2. ville native, puis objets mobiles.
      g.enable(g.CULL_FACE);g.cullFace(g.BACK);const pc=P('city'),pl=Mesh.planes(vp);use(pc,{...common,vp,dyn:0,shCast:1});const [nt,ft]=drawCells(f.cells,pl,eye,pc,3);stats.nearTriangles=nt;stats.fullTriangles=ft;
      stats.tufts=0;drawGrass(f,common,vp);use(pc,{});
      if(dyn.count){set(pc,'photoK',-1);set(pc,'dyn',1);set(pc,'off',[0,0]);g.vertexAttrib4f(3,0,0,0,0);g.bindVertexArray(dyn.vao);g.drawArrays(g.TRIANGLES,0,dyn.count);stats.draws++;}
      let glazed=null,tally=null;if(f.models){g.bindBuffer(g.ARRAY_BUFFER,null);drawBlobs(f.models.blobs,vp,eye);const all=f.models.list,sc=all.find(q=>q.scope),vals={...common,shLift:.03,vp,baseT:13,nrmT:14,maskT:7,weapon:0,scopeT:13,scopeP:[w,h,1,0]};let [mt,ms]=drawRigs(sc?all.filter(q=>q!==sc):all,pl,vals,null);const panes=()=>{const [t,n]=drawPanes(all,pl,vals);stats.panes=n;mt+=t;};if(sc)panes();else glazed=panes;
        if(sc){const at=T.main||T.res;g.bindFramebuffer(g.READ_FRAMEBUFFER,at.f);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,T.merge.f);g.readBuffer(g.COLOR_ATTACHMENT0);g.blitFramebuffer(0,0,w,h,0,0,w,h,g.COLOR_BUFFER_BIT,g.NEAREST);g.bindFramebuffer(g.FRAMEBUFFER,at.f);bind(13,g.TEXTURE_2D,T.merge.t);
          mt+=drawRigs([sc],pl,{...vals,scopeP:[w,h,sc.scope[0]/Math.tan(f.fov/2)/2,Math.min(1,sc.scope[1]*1.5)]},null)[0];ms++;bind(13,g.TEXTURE_2D,overview?.t||null);}
        stats.models=ms;tally=()=>{stats.modelTriangles=mt;};}
      if(sea&&top.on){g.disable(g.CULL_FACE);drawSea(f,common,vp,pl,true);g.enable(g.CULL_FACE);}
      if(f.models){glazed?.();tally();}
      stats.triangles=stats.seaTriangles+nt+stats.farTriangles+(stats.modelTriangles||0)+dyn.count/3;
      if(T.main){g.bindFramebuffer(g.READ_FRAMEBUFFER,T.main.f);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,T.res.f);g.readBuffer(g.COLOR_ATTACHMENT0);g.drawBuffers([g.COLOR_ATTACHMENT0,g.NONE]);g.blitFramebuffer(0,0,w,h,0,0,w,h,g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT,g.NEAREST);g.readBuffer(g.COLOR_ATTACHMENT1);g.drawBuffers([g.NONE,g.COLOR_ATTACHMENT1]);g.blitFramebuffer(0,0,w,h,0,0,w,h,g.COLOR_BUFFER_BIT,g.NEAREST);g.bindFramebuffer(g.FRAMEBUFFER,T.res.f);g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1]);}
      // 3. écran.
      g.disable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.depthMask(false);const ray={eye,fx,fy,fz,dT:7};bind(7,g.TEXTURE_2D,T.res.d);
      if(Q.ssao){use(P('ao'),{far:0,...ray,taps:Q.ssao,px:[1/w,1/h]});full(T.ao);bind(8,g.TEXTURE_2D,T.ao.t);use(P('blur'),{far:0,a:8,px:[1/T.ao.w,1/T.ao.h]});full(T.ao2);}
      if(Q.fog){use(P('fog'),{far:0,...common,...ray,taps:Q.fog,fogD:Math.min(.02,.0022+2.2/W.vis),frame:f.calm?0:frameN});full(T.fog);bind(8,g.TEXTURE_2D,T.fog.t);use(P('blur'),{far:0,a:8,px:[1/T.fog.w,1/T.fog.h]});full(T.fog2);}
      const ssr=Q.ssr||(stats.seaTriangles?Q.seaSsr:0);if(ssr){bind(10,g.TEXTURE_2D,T.mir?.t||null);bind(8,g.TEXTURE_2D,T.res.t);bind(9,g.TEXTURE_2D,T.res.n);use(P('ssr'),{far:0,...common,...ray,colT:8,gT:9,mirT:10,mirK:T.mir&&stats.mirror?1:0,taps:ssr,seaOnly:Q.ssr?0:1});full(T.ssr);for(const [a,b] of [[T.ssr,T.ssr2],[T.ssr2,T.ssr]]){bind(8,g.TEXTURE_2D,a.t);use(P('blur'),{far:0,a:8,px:[1/a.w,1/a.h]});full(b);}}
      const sunny=shafts(f,V,t,asp);bind(13,g.TEXTURE_2D,T.shaft.t);
      bind(8,g.TEXTURE_2D,T.res.t);bind(9,g.TEXTURE_2D,T.res.n);bind(10,g.TEXTURE_2D,T.ao2?.t||null);bind(11,g.TEXTURE_2D,T.fog2?.t||null);bind(12,g.TEXTURE_2D,T.ssr?.t||null);
      use(P('merge'),{far:0,...ray,colT:8,gT:9,aoT:10,fogT:11,ssrT:12,shaftT:13,on:[Q.ssao?1:0,Q.fog?1:0,ssr?(Q.ssr?1:.6):0,sunny?1:0],wind:[W.wind,0],rain:f.calm?0:W.rain,time:f.time%1000,rainC:L.mid.map((v,i)=>(v*1.5+[.9,.75,1][i]*L.halo*.16)*L.exposure)});full(T.merge);drawSpray(f,common,ray,vp);
      for(let i=0;i<T.bloom.length;i++){const s=i?T.bloom[i-1]:T.merge;bind(8,g.TEXTURE_2D,s.t);use(P('down'),{far:0,a:8,px:[1/s.w,1/s.h],first:i?0:1});full(T.bloom[i]);}
      if(!adapt)adapt=[target(1,1),target(1,1)];adapt.reverse();bind(8,g.TEXTURE_2D,T.bloom[Math.min(3,T.bloom.length-1)].t);bind(9,g.TEXTURE_2D,adapt[1].t);use(P('adapt'),{a:8,prev:9,far:0,k:1-Math.exp(-f.dt*1.6),key:.13*(1-.45*L.night)});full(adapt[0]);
      g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);for(let i=T.bloom.length-1;i>0;i--){const s=T.bloom[i];bind(8,g.TEXTURE_2D,s.t);use(P('up'),{far:0,a:8,px:[1/s.w,1/s.h],k:.85});full(T.bloom[i-1]);}g.disable(g.BLEND);
      g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,c.width,c.height);g.enable(g.DEPTH_TEST);g.depthFunc(g.ALWAYS);g.depthMask(true);bind(8,g.TEXTURE_2D,T.merge.t);bind(9,g.TEXTURE_2D,T.bloom[0].t);bind(10,g.TEXTURE_2D,adapt[0].t);
      use(P('final'),{far:0,a:8,bloomT:9,adT:10,dT:7,bloomK:.045+.05*L.night,time:f.time%100,contrast:f.contrast?1:0,calm:f.calm?1:0,fade:f.fade??1,night:L.night,heat:f.heat||0,size:[w,h]});full(null);stats.frames++;return true;
    }
    function restore(vao){for(let i=15;i>=0;i--){g.activeTexture(g.TEXTURE0+i);for(const t of [g.TEXTURE_2D,g.TEXTURE_2D_ARRAY,g.TEXTURE_3D])g.bindTexture(t,null);}g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindRenderbuffer(g.RENDERBUFFER,null);g.viewport(0,0,g.canvas.width,g.canvas.height);g.enable(g.DEPTH_TEST);g.depthFunc(g.LESS);g.depthMask(true);g.disable(g.BLEND);g.enable(g.CULL_FACE);g.cullFace(g.BACK);g.bindVertexArray(vao||null);}
    /* Rend la mémoire de travail ; `all` libère aussi la ville (contexte perdu, retour au rendu natif). */
    function sleep(all){freeTargets();if(!all)return;setHorizon(null);setSea(null);for(const id of [...cells.keys()])removeCell(id);for(const id of [...far.keys()])removeFar(id);setTerrain(null);for(const k of [...photos.keys()])removePhoto(k);if(overview){drop('tex',overview.t);overview=null;}for(const k of [...packs.keys()])removePack(k);for(const k of [...people.keys()])removePerson(k);sea=sheet=null;for(const k of Object.keys(owned))for(const x of [...owned[k]])if(x!==none)drop(k,x);noise=skyT=gridTex=dyn=adapt=mats=null;matN=0;skyKey='';cloud.maps=null;cloud.ready=0;stats.meshBytes=0;stats.targetBytes=0;}
    /* Compile tout de suite chaque programme : une carte incompatible se découvre avant d'entrer en ville. */
    const warm=()=>{for(const k in SRC)P(k);return Object.keys(lazy).length;};
    return {warm,setQuality,addCell,removeCell,addLawn,addPhoto,removePhoto,hasOverview:()=>!!overview,setHorizon,hasHorizon:()=>!!far32,setSea,hasSea:()=>!!seaT,hasCell:id=>cells.has(id),cellIds:()=>[...cells.keys()],addFar,removeFar,setTerrain,setGrid,addPack,removePack,hasPack:k=>packs.has(k),addPerson,removePerson,people:()=>[...people.keys()],render,restore,sleep,stats,get quality(){return qn;},peek:()=>({noise,sky:skyT,cloud:cloud.maps&&cloud.maps[cloud.front],T,shadow}),live:()=>Object.fromEntries(Object.entries(owned).map(([k,s])=>[k,s.size]))};
  }
  const API=Object.freeze({version:'0.79.0',QUALITY,NEAR,FAR,NATIVE_FAR,view,perspective,cascade,mul,create});
  root.__SOMA_CITY79_ENGINE__=API;
  if(node)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
