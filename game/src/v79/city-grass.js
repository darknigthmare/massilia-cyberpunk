/* SOMA v79 — herbe en volume sur les pelouses déclarées (surfaces végétales OSM déjà dessinées au sol), et là seulement.
 * Brins et touffes sont une mise en scène ; l'emprise vient de la source. Aucune collision. Dessin instancié en un appel. */
(function(root){
  'use strict';
  const CHUNK=8,GAP=.16,SOIL=9,STRIDE=24;
  const hash=(x,z,k=0)=>{let h=Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(k+11,1274126177);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
  /* Triangles de pelouse d'une cellule emballée, et surfaces posées au-dessus (allées, dalles) où rien ne pousse. */
  function lawns(p){const F=new Float32Array(p.vertices.buffer,p.vertices.byteOffset,p.vertices.byteLength>>2),I=new Int8Array(p.vertices.buffer,p.vertices.byteOffset,p.vertices.byteLength),U=p.vertices,grass=new Map(),hard=new Map();let area=0;
    const into=(m,t,a)=>{for(let i=Math.floor(Math.min(t[0],t[3],t[6])/CHUNK);i<=Math.floor(Math.max(t[0],t[3],t[6])/CHUNK);i++)for(let j=Math.floor(Math.min(t[2],t[5],t[8])/CHUNK);j<=Math.floor(Math.max(t[2],t[5],t[8])/CHUNK);j++){const k=i+','+j;(m.get(k)||m.set(k,[]).get(k)).push(t);}return a;};
    const kinds=[];for(let n=0;n<p.index.length;n+=3){const a=p.index[n],o=a*STRIDE,mat=U[o+19]>>4,layer=I[o+15];if(!layer||I[o+13]<100||mat!==SOIL&&mat!==5&&mat!==6)continue;const t=[];for(let k=0;k<3;k++){const v=p.index[n+k]*6;t.push(F[v],F[v+1],F[v+2]);}t.push(layer);
      const s=Math.abs((t[3]-t[0])*(t[8]-t[2])-(t[6]-t[0])*(t[5]-t[2]))/2;if(s<.02)continue;kinds.push([mat===SOIL,t]);if(mat===SOIL)area+=s;}
    if(!area)return null;for(const [g,t] of kinds)into(g?grass:hard,t);return {grass,hard,area};}
  /* Altitude du triangle au point, ou null hors de lui. */
  function over(t,x,z){const d=(t[5]-t[8])*(t[0]-t[6])+(t[6]-t[3])*(t[2]-t[8]);if(!d)return null;const a=((t[5]-t[8])*(x-t[6])+(t[6]-t[3])*(z-t[8]))/d,b=((t[8]-t[2])*(x-t[6])+(t[0]-t[6])*(z-t[8]))/d,c=1-a-b;return a<0||b<0||c<0?null:a*t[1]+b*t[4]+c*t[7];}
  /* Touffes d'un carreau de 8 m : grille secouée, toujours la même. x, y, z, graine ; ordre mêlé pour que tout début de liste soit une version clairsemée. */
  function tufts(l,key){const g=l.grass.get(key);if(!g)return new Float32Array(0);const h=l.hard.get(key)||[],[i,j]=key.split(',').map(Number),n=Math.ceil(CHUNK/GAP),out=[];
    for(let a=0;a<n;a++)for(let b=0;b<n;b++){const X=i*n+a,Z=j*n+b,x=i*CHUNK+(a+hash(X,Z))*CHUNK/n,z=j*CHUNK+(b+hash(X,Z,1))*CHUNK/n;let y=null,layer=0;for(const t of g){const v=over(t,x,z);if(v!==null&&(y===null||v>y)){y=v;layer=Math.max(layer,t[9]);}}
      if(y===null||h.some(t=>t[9]>layer&&over(t,x,z)!==null))continue;out.push([hash(X,Z,2),x,y,z,hash(X,Z,3)]);}
    out.sort((p,q)=>p[0]-q[0]);return new Float32Array(out.flatMap(q=>q.slice(1)));}
  /* Part des touffes gardée selon l'éloignement du carreau ; les brins restants s'élargissent d'autant. */
  const share=(d,k=1)=>k*(d<5?1:d<13?.42:.18);
  /* Carreaux à portée : [clé, distance]. */
  function around(l,x,z,reach){const out=[];for(const k of l.grass.keys()){const [i,j]=k.split(',').map(Number),dx=Math.max(i*CHUNK-x,x-(i+1)*CHUNK,0),dz=Math.max(j*CHUNK-z,z-(j+1)*CHUNK,0),d=Math.hypot(dx,dz);if(d<reach)out.push([k,d]);}return out.sort((a,b)=>a[1]-b[1]);}

  /* Trois brins par touffe, deux segments effilés ; vent en nappes, écartés sous les pas, réduits jusqu'à disparaître à `reach`. */
  const VERTS=27,VS=`layout(location=0) in vec4 aP;uniform mat4 vp;uniform vec3 eye;uniform vec2 anchor;uniform float time,wind,reach,rain;uniform sampler3D noise;out vec3 wp,vn;out float t;flat out float seed;
void main(){int b=gl_VertexID/9,v=gl_VertexID-b*9;const vec2 S[9]=vec2[9](vec2(-1.,0.),vec2(1.,0.),vec2(.72,.55),vec2(-1.,0.),vec2(.72,.55),vec2(-.72,.55),vec2(-.72,.55),vec2(.72,.55),vec2(0.,1.));vec2 q=S[v];
 float r=aP.w,d=distance(aP.xz,eye.xz),g=smoothstep(reach,reach*.55,d+r*reach*.25),f=fract(r*17.3+float(b)*.37),a=6.2832*(r*7.+float(b)*.333+f*.2);vec2 A=aP.xz+anchor;
 float tall=texture(noise,vec3(A*.045,.31)).r,h=(.075+.15*smoothstep(.3,.75,tall)+.06*f)*g,w=.0078*(1.+d*.17);vec2 side=vec2(cos(a),sin(a)),out2=vec2(-side.y,side.x);
 vec2 W=vec2(.62,.7846);float gust=texture(noise,vec3((A-W*time*2.6)*.021,.6)).r-.35+.18*sin(time*(3.+2.*f)+r*40.);float bend=(.22+.5*f)*(.6+.4*rain)+wind*1.5*max(gust,0.);vec2 lean=out2*(.18+.3*f)+W*wind*1.6*gust;vec2 away=aP.xz-eye.xz;float k=smoothstep(.55,.1,length(away))*step(eye.y-aP.y,2.2);lean+=normalize(away+1e-4)*k*2.2;
 float c=q.y*q.y;vec3 p=aP.xyz+vec3(out2.x,0.,out2.y)*.012*(f*2.-1.)*3.;p.xz+=side*q.x*w*(1.-q.y*.35)+lean*h*c*(.5+bend);p.y+=h*q.y*(1.-.55*k)-.006-.18*h*c*length(lean);wp=p;t=q.y;seed=r;vn=normalize(vec3(out2.x*.55+side.x*q.x*.3,1.,out2.y*.55+side.y*q.x*.3));gl_Position=vp*vec4(p,1.);}`;
  const FS=`in vec3 wp,vn;in float t;flat in float seed;layout(location=0) out vec4 o;layout(location=1) out vec4 g1;uniform sampler3D noise;uniform vec2 anchor;uniform float wet;
void main(){vec3 V=wp-eye;float dist=length(V);V/=dist;vec3 n=normalize(vn),e;vec2 A=wp.xz+anchor;float dry=smoothstep(.42,.7,texture(noise,vec3(A*.03,.77)).r+seed*.18);vec3 c=mix(vec3(.052,.098,.022),vec3(.20,.165,.070),dry*.75);vec4 ph=aerial(vec2(0.),vec2(0.),A,0.);c=mix(c,max(ph.rgb,vec3(.03))*vec3(.95,1.12,.72),.38*ph.a);c*=mix(.38,1.35,t)*(.82+.36*seed);
 float nl=max(dot(n,keyD),0.),sh=shadow(wp,vec3(0.,1.,0.))*cloudShade(wp),back=pow(max(dot(V,keyD),0.),3.);vec3 L=c/PI*keyE*sh*(nl*.85+back*t*1.1*vec3(1.1,1.2,.45))+c*mix(ambMid,ambUp,.7)*mix(.45,1.,t)+c/PI*(gridAt(wp,vec3(0.,1.,0.),e)+beams(wp,n));
 vec3 H=normalize(keyD-V);L+=keyE*sh*pow(max(dot(n,H),0.),24.)*.010*t*(1.+3.*wet);vec3 T=hazeT(wp);o=vec4(min(L*expo*T+hazeC(V*dist)*(1.-T),vec3(900.)),1.);g1=vec4(0.,.49,.5,.5);}`;

  const API=Object.freeze({version:'0.79.0',CHUNK,GAP,VERTS,hash,lawns,over,tufts,share,around,GLSL:Object.freeze({VS,FS})});
  root.__SOMA_CITY79_GRASS__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
