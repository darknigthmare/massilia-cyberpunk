/* SOMA v79 — matières de la ville : sources de shaders, sans état ni ressource.
 * - `GEN` calcule une fois, sur la carte graphique, neuf matières répétables : relief → normale (rg), occlusion de cavité (b), rugosité (a).
 *   Avec leurs niveaux réduits, elles ne scintillent pas au loin. Rien n'est téléchargé ; toutes sont interprétées, aucune n'est relevée.
 * - `MATTER` les pose sur murs, sols, toits, troncs et armes ; `CAUSTIC` concentre la lumière du soleil par la courbure des vagues affichées.
 * - `FINISH` dessine les finitions spéciales (skins) d'armes et de véhicules : l'aspect seul change, jamais les dégâts ni la visée. */
(function(root){
  'use strict';
  /* [nom, taille du motif en m (u, v), force du relief] */
  const LAYERS=Object.freeze([['enduit',[2.2,2.2],2.2],['pierre',[2.76,1.76],4.5],['béton',[3,3],2],['bitume',[1.5,1.5],3.4],['dalles',[3.2,2.4],3.2],['tuiles',[1.26,1.5],6],['gravier',[2.1,2.1],4.5],['métal',[.16,.16],1.1],['écorce',[.9,1.8],6]].map(Object.freeze)),SIZE=512;
  const GEN=`in vec2 uv;out vec4 o;uniform float layer,relief;
float pn(vec2 u,vec2 n){vec2 p=u*n,i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);vec2 s=vec2(layer*17.3+n.x*.37,n.y*.71);float a=h21(mod(i,n)+s),b=h21(mod(i+vec2(1.,0.),n)+s),c=h21(mod(i+vec2(0.,1.),n)+s),d=h21(mod(i+1.,n)+s);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fb(vec2 u,float n){return pn(u,vec2(n))*.5+pn(u,vec2(n*2.))*.26+pn(u,vec2(n*4.))*.15+pn(u,vec2(n*8.))*.09;}
vec3 wo(vec2 u,float n){vec2 p=u*n,i=floor(p),f=p-i;float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=mod(i+g,n);vec3 r=h32(c+layer*7.7+n);vec2 d=g+r.xy-f;float l=dot(d,d);if(l<a){b=a;a=l;id=r.z;}else b=min(b,l);}return vec3(sqrt(a),sqrt(b),id);}
float joint(vec2 q,vec2 w){vec2 f=abs(fract(q)-.5);vec2 k=smoothstep(vec2(.5)-w*.35,vec2(.5)-w,f);return k.x*k.y;}
float H(vec2 u){u=fract(u);
 if(layer<.5){float a=fb(u,5.),t=abs(pn(u,vec2(7.,31.))-.5)+abs(pn(u+a*.03,vec2(27.,9.))-.5);return a*.62+t*.22+pn(u,vec2(96.))*.09;}
 if(layer<1.5){vec2 q=u*vec2(3.,4.);q.x+=.5*mod(floor(q.y),2.);vec2 c=vec2(mod(floor(q.x),3.),mod(floor(q.y),4.));float s=h21(c+3.),j=joint(q+(pn(u,vec2(40.))-.5)*.025,vec2(.030,.055));vec3 w=wo(u,34.);float pit=smoothstep(.34,.10,w.x)*step(.62,w.z);return j*(.62+.16*s+.20*fb(u,18.)-.22*pit)+(1.-j)*.22*pn(u,vec2(60.));}
 if(layer<2.5){vec3 w=wo(u,26.);float b=smoothstep(.20,.06,w.x)*step(.78,w.z),l=smoothstep(.0,.006,abs(fract(u.y*2.)-.5)*.5);return .55+.16*fb(u,6.)+.10*pn(u,vec2(5.,120.))+.05*pn(u,vec2(128.))-.30*b-.16*(1.-l);}
 if(layer<3.5){vec3 a=wo(u,58.),b=wo(u,104.);return max((1.-a.x)*(.62+.38*a.z),(1.-b.x)*.72*(.5+.5*b.z))*.8+.16*fb(u,4.);}
 if(layer<4.5){vec2 q=u*4.;q.x+=.5*mod(floor(q.y),2.);vec2 c=mod(floor(q),4.);float j=joint(q,vec2(.018,.024)),s=h21(c+5.);return j*(.66+.14*s+.16*fb(u,14.)+.05*pn(u,vec2(140.)))+(1.-j)*.20;}
 if(layer<5.5){float c=floor(u.x*6.),x=fract(u.x*6.)-.5,s=h21(vec2(c,2.)),y=fract(u.y*4.+s*.18),r=floor(u.y*4.+s*.18),e=h21(vec2(c,mod(r,4.)));float k=.36-.05*y,a=sqrt(max(0.,1.-x*x/(k*k))),v=1.-sqrt(max(0.,1.-pow(max(abs(x)-.30,0.)/.24,2.)));return max(a*(.66+.10*e)+.16*(1.-y)*step(.001,a),.14+.2*v)+.07*fb(u,20.);}
 if(layer<6.5){vec3 a=wo(u,22.),b=wo(u,54.);return max((1.-a.x*1.25)*step(.52,a.z),(1.-b.x)*.55)*.7+.30*fb(u,5.);}
 if(layer<7.5){float l=pn(u,vec2(4.,240.))*.45+pn(u,vec2(9.,130.))*.25,a=smoothstep(.018,.0,abs(pn(u,vec2(5.,8.))-.5))*step(.45,pn(u+.3,vec2(11.))),b=smoothstep(.014,.0,abs(pn(u+.37,vec2(9.,4.))-.47))*step(.56,pn(u+.7,vec2(13.)));return .7+.22*l+.10*fb(u,24.)-.42*a-.34*b;}
 float a=pn(u+vec2(fb(u,6.)*.05,0.),vec2(19.,4.)),b=pn(u,vec2(43.,9.));return pow(abs(a*2.-1.),.7)*.62+abs(b*2.-1.)*.26+.12*fb(u,30.);}
void main(){vec2 e=vec2(1./${SIZE}.,0.);float h=H(uv),x=H(uv+e)-H(uv-e),y=H(uv+e.yx)-H(uv-e.yx);vec2 g=-vec2(x,y)*relief;g/=sqrt(1.+dot(g,g));
 float m=0.;for(int i=0;i<6;i++){float a=float(i)*1.0472+.3;m+=H(uv+vec2(cos(a),sin(a))*(i%2==0?.007:.018));}m/=6.;float ao=clamp(1.-max(m-h,0.)*2.6,.25,1.)*mix(.86,1.,smoothstep(.1,.75,h));
 float r=layer<.5?.90:layer<1.5?.84:layer<2.5?.74:layer<3.5?.88:layer<4.5?.66:layer<5.5?.72:layer<6.5?.95:layer<7.5?.30:.92;r+=(.55-h)*(layer>6.5&&layer<7.5?.75:.24);o=vec4(g*.5+.5,ao,clamp(r,.08,1.));}`;

  const MATTER=`uniform sampler2DArray matT;uniform float matK;
/* Pose une matière : T et B sont les directions du monde de u et v. Rend l'occlusion de cavité. */
float matter(inout vec3 c,inout vec3 n,inout float r,vec2 u,float l,vec3 T,vec3 B,float k,float amp,float tone){if(matK*k<.01)return 1.;vec4 q=texture(matT,vec3(u,l));vec2 h=(q.rg*2.-1.)*amp*k;n=normalize(n+T*h.x+B*h.y);c*=mix(1.,.42+.66*q.b,tone*k);r=mix(r,q.a,k*.75);return mix(1.,q.b,k);}
`;
  /* Même champ de rides que la surface : là où la vague fait loupe, la lumière se resserre. z = hauteur d'eau, a = pente type. */
  const CAUSTIC=`float caustic(vec2 p,float z,float a){vec2 w=toWind(p);float d=texture(waveC,w/seaK.w).w+texture(waveC,mat2(.8,.6,-.6,.8)*w*1.63/seaK.w+.27).w;float f=clamp(z,.25,3.5)*a*.34;return clamp(1./max(abs(1.+d*f),.20),.45,4.2);}
`;
  /* ---- finitions ---- ; quatre couleurs : peinture, seconde, néon, or. `fin` : motif, échelle (1/m), animation, usure. */
  const PATTERNS=Object.freeze(['aucun','calanque','damas','circuit','houle','fêlure','bronze','irisé','nacre','faïence','carbone','ruche','bombe','gravure','flux','givre','chantier','constellation','écaille']);
  const FINISH=`uniform vec4 fin;
vec2 f_cell(vec2 p){vec2 i=floor(p),f=p-i;float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),d=g+h32(i+g).xy-f;float l=dot(d,d);if(l<a){b=a;a=l;}else b=min(b,l);}return vec2(sqrt(a),sqrt(b));}
vec3 f_film(float x){return .5+.5*cos(6.2831853*(x+vec3(0.,.33,.67)));}
void finish(inout Mat m,inout vec3 n,vec3 q,vec3 ln,vec3 V,float ao,float glow,float t,float near){int k=int(fin.x+.5);if(k==0)return;vec3 A=pal[0].rgb,B=pal[1].rgb,N=pal[12].rgb,G=pal[14].rgb;vec3 a=abs(ln);vec2 f=(a.x>=a.y&&a.x>=a.z?q.zy:a.y>=a.z?q.zx+vec2(0.,.31):q.xy+vec2(.17,0.))*fin.y;float w=max(fwidth(f.x),fwidth(f.y)),nv=max(dot(-V,n),0.),lod=smoothstep(.9,.25,w);vec3 em=vec3(0.),p3=q*fin.y;float hgt=0.;m.metal=0.;m.rough=.36;m.coat=.55;m.spec=.045;
 if(k==1){float u=texture(noise,p3*.11).r+.35*texture(noise,p3*.31).g,v=texture(noise,p3.zxy*.13+.4).r+.3*texture(noise,p3*.29+.2).g;m.c=A;m.c=mix(m.c,B,smoothstep(.0,.03+w*.1,u-.72));m.c=mix(m.c,G,smoothstep(.0,.03+w*.1,v-.80));m.rough=.62;m.coat=.1;}
 else if(k==2){float h=texture(noise,p3*vec3(.05,.05,.05)).r*2.2+texture(noise,p3*.17).g*.5+f.y*.12,s=abs(fract(h*7.)-.5)*2.;s=mix(.5,smoothstep(.18,.82,s),lod);m.metal=1.;m.c=mix(A,B,s);m.rough=mix(.20,.42,s);m.coat=.15;hgt=s*.3;}
 else if(k==3){vec2 i=floor(f*1.5),g=fract(f*1.5)-.5;float r=h21(i);if(r<.5)g=g.yx;float l=r<.8?abs(g.x):abs(length(g-.5*sign(g.x+g.y+1e-4))-.5),d=smoothstep(.07+w,.05,l),dot_=smoothstep(.17+w,.14,length(g))*step(.72,h21(i+9.));float run=.35+.65*smoothstep(.55,1.,sin((i.x+i.y*3.)*.9+f.x*2.-t*2.6));m.c=mix(A,mix(B,N*.7,run*.8),max(d,dot_));em=N*max(d*run,dot_)*lod*1.1;m.rough=.32;hgt=max(d,dot_);}
 else if(k==4){vec2 p=f*vec2(1.,1.9);float s=0.,best=9.;for(int i=0;i<3;i++){float y=floor(p.y)+float(i)-1.;vec2 c=vec2(floor(p.x-.5*mod(y,2.)+.5)+.5*mod(y,2.),y);float d=length((p-c)*vec2(1.,.62));if(d<.58&&p.y>=c.y-.02){best=d;s=1.;break;}}float r=abs(fract(best*7.)-.5)*2.,l=smoothstep(.45,.62,r)*step(best,.57);l=mix(.45,l,lod);m.c=mix(A,B,l);m.rough=mix(.30,.5,l);m.coat=.8;hgt=l*.4;}
 else if(k==5){vec2 c=f_cell(f*.75+texture(noise,p3*.07).rg*.6);float d=c.y-c.x,l=smoothstep(.055+w,.03,d);m.c=A*(.8+.4*texture(noise,p3*.2).g);m.rough=.16;m.coat=1.;m.c=mix(m.c,G,l);m.metal=l;m.rough=mix(m.rough,.22,l);m.coat*=1.-l;hgt=l*.8;}
 else if(k==6){float u=texture(noise,p3*.12).r*.6+texture(noise,p3*.5).g*.4+(1.-ao)*.55;float v=smoothstep(.42,.70,u);m.metal=1.-v;m.c=mix(A,B,v)*(.7+.5*texture(noise,p3*.9).b);m.rough=mix(.30,.88,v);m.coat=0.;m.spec=.03;hgt=v*.5;}
 else if(k==7){float x=nv*1.35+texture(noise,p3*.05).r*.8+f.y*.05;m.c=mix(A,f_film(x),.82);m.metal=.9;m.rough=.17;m.coat=1.;}
 else if(k==8){vec2 c=f_cell(f*1.3+texture(noise,p3*.09).rg);float x=texture(noise,p3*.16).r+c.x*.35+nv*.6;m.c=A*(.72+.28*f_film(x));m.metal=.25;m.rough=.20;m.coat=1.;hgt=c.x*.2;}
 else if(k==9){vec2 i=floor(f*.9),g=fract(f*.9)-.5;vec2 z=abs(g);float r=length(g),s=atan(g.y,g.x),pet=smoothstep(.02+w,.0,abs(r-.25-.10*cos(s*4.))-.018),dia=smoothstep(.02+w,.0,abs(z.x+z.y-.47)-.014),cor=smoothstep(.03+w,.0,length(z-.5)-.13),mid=smoothstep(.02+w,.0,r-.07);float jt=smoothstep(.485,.495,max(z.x,z.y));m.c=mix(A,B,max(max(pet,dia),cor)*.94);m.c=mix(m.c,G,mid);m.c=mix(m.c,vec3(.30,.28,.25),jt);m.rough=mix(.10,.8,jt);m.coat=1.-jt;hgt=-jt*.6;}
 else if(k==10){vec2 g=f*5.;float s=mod(floor(g.x)+floor(g.y),2.),b=s>.5?abs(fract(g.x)-.5):abs(fract(g.y)-.5);b=mix(.25,b,smoothstep(1.2,.4,w*5.));m.c=mix(A*.35,A*1.5,1.-b*2.)*(s>.5?1.15:.8);m.rough=.34;m.coat=1.;hgt=(1.-b)*.3;float st=smoothstep(.03+w,.0,abs(q.y*fin.y-.55)-.05);m.c=mix(m.c,B,st);}
 else if(k==11){vec2 r=vec2(1.,1.7320508),h=r*.5,p=f*1.25,u=mod(p,r)-h,v=mod(p-h,r)-h,g=dot(u,u)<dot(v,v)?u:v,id=floor((p-g)*2.+.5);vec2 z=abs(g);float d=max(z.x,dot(z,vec2(.5,.8660254))),e=smoothstep(.40-w,.46,d),b=h21(id),pulse=pow(.5+.5*sin(t*1.7+b*30.+f.x*.7),6.);m.c=mix(A*(.7+.6*b),mix(B,N*.55,.7),e);em=N*(e*.32+(1.-e)*pulse*step(.55,b)*.9)*lod;m.rough=mix(.25,.5,e);hgt=-e*.7;}
 else if(k==12){float u=texture(noise,p3*.07).r,v=texture(noise,p3.yzx*.09+.3).r,s=texture(noise,p3*.8).g,d=h21(floor(f*26.));m.c=A;m.c=mix(m.c,B,smoothstep(.44,.60,u+(s-.5)*.12+(d-.5)*.10*lod));m.c=mix(m.c,N,smoothstep(.56,.66,v+(s-.5)*.14+(d-.5)*.14*lod));m.c=mix(m.c,G,smoothstep(.02+w,.0,abs(texture(noise,p3*vec3(.05,.10,.05)+.6).r-.5)-.006)*.9);m.rough=.72;m.coat=0.;}
 else if(k==13){vec2 p=f*.8;float s=0.;for(int i=0;i<3;i++){vec2 c=floor(p)+.5,g=p-c;float an=atan(g.y,g.x),r=length(g);s=max(s,smoothstep(.05+w,.02,abs(fract(r*3.-an/6.2831853*(mod(c.x+c.y,2.)*2.-1.))-.5)-.02)*step(r,.5));p=p*1.37+vec2(.31,.17);}s*=lod;m.metal=1.;m.c=mix(A,G,s);m.rough=mix(.26,.18,s);m.coat=.2;hgt=-s*.8;}
 else if(k==14){float u=f.y*1.6+texture(noise,vec3(q.zy*fin.y*.05,t*.02)).r*3.,l=smoothstep(.10+w,.03,abs(fract(u)-.5)),run=pow(.5+.5*sin(f.x*1.1-t*3.2+floor(u)*2.1),3.);m.c=mix(A,B,.35*smoothstep(.2,.8,fract(u)));em=mix(N,G,step(.5,h11(floor(u))))*l*(.18+run)*lod;m.rough=.14;m.coat=1.;}
 else if(k==15){vec2 c=f_cell(f*vec2(1.5,.9));float d=c.y-c.x,s=texture(noise,p3*.6).g;m.c=mix(A,B,smoothstep(.0,.6,c.x));m.c=mix(m.c,vec3(.92,.97,1.),smoothstep(.10+w,.02,d)*.8+smoothstep(.62,.8,s)*.4);m.rough=.12+.35*smoothstep(.6,.8,s);m.coat=1.;m.wrap=.2;em=B*.05*pow(1.-nv,3.);hgt=c.x*.5;}
 else if(k==16){float s=abs(fract((f.x+f.y)*.8)-.5),e=smoothstep(.25-w,.25+w,s),wn=smoothstep(.70,.80,texture(noise,p3*.35).g+(1.-ao)*.35);m.c=mix(A,B,e);m.c=mix(m.c,vec3(.33,.33,.34),wn*.8);m.metal=wn*.7;m.rough=mix(.5,.4,wn);m.coat=.1;hgt=-wn*.3;}
 else if(k==17){vec2 i=floor(f*2.2),g=fract(f*2.2)-.5;vec3 r=h32(i);float s=exp(-dot(g-(r.xy-.5)*.6,g-(r.xy-.5)*.6)*420.)*step(.45,r.z),tw=.5+.5*sin(t*2.+r.x*40.);float neb=smoothstep(.40,.75,texture(noise,p3*.08).r);m.c=mix(A,B,neb*.8);em=(vec3(1.,.95,.85)*s*(.5+tw)*1.6+N*neb*neb*.16)*lod;m.rough=.10;m.coat=1.;}
 else{vec2 p=f*vec2(1.6,2.4);float y=floor(p.y);p.x+=.5*mod(y,2.);vec2 g=vec2(fract(p.x)-.5,fract(p.y));float d=length(vec2(g.x,g.y-.15)*vec2(1.,.8)),e=smoothstep(.40,.52,d);m.metal=.8;m.c=mix(A,B,clamp(g.y+.2*h21(vec2(floor(p.x),y)),0.,1.))*mix(1.,.35,e*lod);m.c=mix(m.c,f_film(nv+g.y*.3),.14);m.rough=.24;m.coat=.6;hgt=-e;}
 /* relief du motif, éteint avec la distance ; usure des arêtes et des creux */
 vec3 dx=dFdx(wp),dy=dFdy(wp),r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);vec3 gr=sign(det)*(dFdx(hgt)*r1+dFdy(hgt)*r2);n=normalize(abs(det)*n-gr*.0007*lod*near);
 float sc=smoothstep(.80,.84,texture(noise,q.zyx*vec3(9.,46.,9.)+fin.y).g)*fin.w*near;m.c=mix(m.c,vec3(.42,.43,.45),sc*.6);m.metal=mix(m.metal,1.,sc*.6);m.coat*=1.-sc;m.em+=em*glow;}
`;
  const API=Object.freeze({version:'0.79.0',LAYERS,SIZE,PATTERNS,GLSL:Object.freeze({GEN,MATTER,CAUSTIC,FINISH})});
  root.__SOMA_CITY79_MATTER__=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
