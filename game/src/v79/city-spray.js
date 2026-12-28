/* SOMA v79 — projections d'eau de la ville : embruns des rives, étraves, pneus sur chaussée mouillée, pluie au sol, plongeons.
 * Mise en scène à partir d'états réels du jeu (vent, pluie, sol mouillé, vitesses) ; image seulement : ni collision, ni visée, ni sauvegarde.
 * Réserve fixe de particules, un seul appel de dessin instancié. */
(function(root){
  'use strict';
  const MAX=1400,STRIDE=9,NEARBY=46,EXTRA=160,G=9.81;
  /* genre : durée (s), taille initiale et croissance (m, m/s), freinage de l'air (1/s), part de la gravité, opacité */
  const KINDS=Object.freeze([
    Object.freeze({id:'embrun',life:1.5,size:.10,grow:.52,drag:1.5,fall:.42,alpha:.34}),
    Object.freeze({id:'goutte',life:.55,size:.012,grow:0,drag:.25,fall:1,alpha:.8}),
    Object.freeze({id:'brume',life:.85,size:.16,grow:1.15,drag:2.6,fall:.12,alpha:.15}),
    Object.freeze({id:'eclat',life:.20,size:.014,grow:.16,drag:0,fall:.55,alpha:.42})]);
  /* Distance à la terre au nœud le plus proche ; 0 = terre ferme ou hors du relevé. */
  function shore(f,x,z){if(!f?.dist)return 0;const c=Math.round((x-f.x)/f.step),r=Math.round((z-f.z)/f.step);return c<0||r<0||c>=f.cols||r>=f.rows?0:f.dist[r*f.cols+c];}
  /* Vers la terre : la vague y pousse l'embrun. */
  function inland(f,x,z){const h=f.step,a=shore(f,x-h,z)-shore(f,x+h,z),b=shore(f,x,z-h)-shore(f,x,z+h),l=Math.hypot(a,b);return l<1e-6?null:[a/l,b/l];}

  function pool(max=MAX,random=Math.random){
    const P=new Float32Array(max*8),K=new Uint8Array(max),S=new Float32Array(max),out=new Float32Array((max+EXTRA)*STRIDE);let n=0,debt={rain:0,shore:0,wake:0,jet:0};
    /* x,y,z,vx,vy,vz,âge,durée */
    function add(k,x,y,z,vx,vy,vz,scale=1){if(n>=max)return false;const q=KINDS[k];P.set([x,y,z,vx,vy,vz,0,q.life*(.7+.6*random())],n*8);K[n]=k;S[n]=scale;n++;return true;}
    const drop=i=>{n--;if(i!==n){P.copyWithin(i*8,n*8,n*8+8);K[i]=K[n];S[i]=S[n];}};
    const many=(k,rate,dt,cap)=>{debt[k]=Math.min(debt[k]+rate*dt,cap);const c=Math.floor(debt[k]);debt[k]-=c;return c;};
    function step(dt,wind){for(let i=n-1;i>=0;i--){const o=i*8,q=KINDS[K[i]];P[o+6]+=dt;if(P[o+6]>=P[o+7]){drop(i);continue;}const k=Math.exp(-q.drag*dt);P[o+3]=wind[0]+(P[o+3]-wind[0])*k;P[o+4]=P[o+4]*k-G*q.fall*dt;P[o+5]=wind[1]+(P[o+5]-wind[1])*k;P[o]+=P[o+3]*dt;P[o+1]+=P[o+4]*dt;P[o+2]+=P[o+5]*dt;}}
    /* e : { eye, wind (m/s), dir, rain, wet, waves (écart type, m), sea, seaOff, wakes, jets, ground(x,z), share } */
    function emit(dt,e){const [ex,,ez]=e.eye,share=e.share??1,R=()=>random()*2-1;
      if(e.sea&&e.waves>.02){/* un point tiré au hasard ne compte que s'il tombe dans l'eau, au pied d'une rive */
        for(let i=many('shore',2600*share*Math.min(1,e.waves/.16),dt,140);i>0;i--){const x=ex+R()*NEARBY,z=ez+R()*NEARBY,sx=x-e.seaOff[0],sz=z-e.seaOff[1],d=shore(e.sea,sx,sz);if(!(d>0&&d<=e.sea.step*1.6))continue;const to=inland(e.sea,sx,sz);if(!to)continue;
          /* la vague frappe par endroits et par moments, pas partout à la fois */if(Math.sin(x*.21+e.time*1.1)*Math.sin(z*.17-e.time*.83)<.05)continue;
          const p=.55+Math.min(2.6,e.waves*11);for(let k=0;k<4;k++)add(k?0:1,x+to[0]*.6+R()*.4,.08,z+to[1]*.6+R()*.4,to[0]*p*.5*random()+R()*.35,p*(.7+random()*.9),to[1]*p*.5*random()+R()*.35,.6+random()*.8);}}
      for(const [x,z,h,v] of e.wakes||[]){if(v<2.5||Math.hypot(x-ex,z-ez)>120)continue;const s=Math.sin(h),c=Math.cos(h),p=Math.min(1,v/12);for(let i=many('wake',90*share*p,dt,30);i>0;i--){const a=random()<.5?-1:1;add(random()<.3?1:0,x+s*2.4+c*a*.7,.15,z+c*2.4-s*a*.7,s*v*.45+c*a*(1+2.6*p*random()),1.1+2.4*p*random(),c*v*.45-s*a*(1+2.6*p*random()),.8+random());}}
      if(e.wet>.25)for(const [x,y,z,h,v,w] of e.jets||[]){if(v<4||Math.hypot(x-ex,z-ez)>70)continue;const s=Math.sin(h),c=Math.cos(h),p=Math.min(1,v/22)*e.wet;for(let i=many('jet',150*share*p,dt,40);i>0;i--){const a=random()<.5?-1:1,b=random()<.5?-1.3:1.2;add(random()<.22?1:2,x+s*b+c*a*w,y+.10,z+c*b-s*a*w,s*v*.35+c*a*.9*random()+R()*.3,.5+1.7*p*random(),c*v*.35-s*a*.9*random()+R()*.3,.7+random()*.7);}}
      if(e.rain>.05&&e.ground)for(let i=many('rain',420*share*e.rain,dt,50);i>0;i--){const a=random()*6.2832,r=1.2+Math.sqrt(random())*11,x=ex+Math.sin(a)*r,z=ez+Math.cos(a)*r,y=e.ground(x,z);if(!Number.isFinite(y)||y>e.eye[1]+3)continue;add(3,x,y+.012,z,R()*.45,.75+random()*.7,R()*.45,.7+random()*.8);}}
    /* Gerbe ponctuelle : plongeon, chute dans l'eau. */
    function burst(x,y,z,power=1){for(let i=0;i<46*power;i++){const a=random()*6.2832,v=(.6+1.9*random())*power;add(i%3?1:0,x+Math.sin(a)*.3,y+.05,z+Math.cos(a)*.3,Math.sin(a)*v,1.6+3.1*random()*power,Math.cos(a)*v,.8+random());}}
    function shift(dx,dz){for(let i=0;i<n;i++){P[i*8]+=dx;P[i*8+2]+=dz;}}
    /* `more` : bouffées de fumée déjà placées par les modèles, au même format (la vitesse y est remplacée par la teinte). */
    /* Par instance : position, taille, vitesse (étirement des gouttes), opacité, graine. */
    function pack(more=[]){for(let i=0;i<n;i++){const o=i*8,a=P[o+6]/P[o+7],q=KINDS[K[i]],w=i*STRIDE,drops=q.drag<1;out[w]=P[o];out[w+1]=P[o+1];out[w+2]=P[o+2];out[w+3]=(q.size+q.grow*P[o+6])*S[i];out[w+4]=drops?P[o+3]:0;out[w+5]=drops?P[o+4]:0;out[w+6]=drops?P[o+5]:0;out[w+7]=q.alpha*Math.min(1,a*9)*(1-a)*(1-a*.35);out[w+8]=(K[i]+.05+.9*((S[i]*7.31+P[o+7]*13.7)%1));}const m=Math.min(more.length,EXTRA);for(let i=0;i<m;i++)out.set(more[i],(n+i)*STRIDE);return out.subarray(0,(n+m)*STRIDE);}
    return {add,step,emit,burst,shift,pack,clear(){n=0;},get count(){return n;},at:i=>P.slice(i*8,i*8+8)};
  }

  /* Coin de l'image, étiré le long de la vitesse apparente. Éclairé comme l'eau blanche : ombre portée, ciel, lampes, contre-jour. */
  const VS=`layout(location=0) in vec4 aP;layout(location=1) in vec3 aV;layout(location=2) in vec2 aA;uniform mat4 vp;uniform vec3 eye,fx,fy;out vec2 q;out vec3 wp;flat out vec2 k;flat out vec3 tone;
void main(){vec2 c=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);vec3 r=normalize(fx),u=normalize(fy);vec2 v=vec2(dot(aV,r),dot(aV,u));float l=length(v);float s=1.;if(l>.05&&aA.y<4.){vec2 d=v/l;vec3 a=r*d.y-u*d.x,b=r*d.x+u*d.y;r=a;u=b;s=1.+min(l*.55,5.);}
 q=c;k=aA;tone=aA.y<4.?vec3(.82):aV;wp=aP.xyz+(r*c.x+u*c.y*s)*aP.w;gl_Position=vp*vec4(wp,1.);}`;
  const FS=`in vec2 q;in vec3 wp;flat in vec2 k;flat in vec3 tone;out vec4 o;uniform sampler3D noise;uniform vec2 size;uniform float lampK;
void main(){float d=length(q);if(d>1.)discard;float z=zOf(texelFetch(dT,ivec2(gl_FragCoord.xy),0).r),me=dot(wp-eye,fz),soft=clamp((z-me)/(k.y<1.||k.y>=2.&&k.y<3.||k.y>=4.?.45:.05),0.,1.)*smoothstep(.12,.7,me);if(soft<=0.)discard;
 float seed=fract(k.y),puff=k.y<1.||k.y>=2.&&k.y<3.||k.y>=4.?1.:0.,n=mix(1.,smoothstep(.25,.75,texture(noise,vec3(q*.17+seed*3.,seed)).r*.6+texture(noise,vec3(q*.43+seed*5.,seed*.7)).g*.4+(1.-d)*.22),puff),a=k.x*soft*n*(1.-smoothstep(.15,1.,d));
 vec3 V=normalize(wp-eye),e;float mu=dot(V,keyD),ph=.55+1.9*pow(max(mu,0.),6.),sh=shadow(wp,vec3(0.))*cloudShade(wp);vec3 E=gridAt(wp,vec3(0.),e),L=tone*(keyE/PI*.42*ph*sh+(ambUp+ambMid)*.5+E/(2.*PI)+beams(wp,-V)/PI*.6);
 float T=hazeT(wp).g;o=vec4(min(L*expo,vec3(60.))*T*a,a);}`;

  const API=Object.freeze({version:'0.79.0',MAX,EXTRA,STRIDE,KINDS,shore,inland,pool,GLSL:Object.freeze({VS,FS})});
  root.__SOMA_CITY79_SPRAY__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
