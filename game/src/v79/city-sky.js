/* SOMA v79 — ciel, météo et photométrie de la ville (fonctions pures, sans WebGL ni DOM).
 * Unités réelles : lux pour les éclairements, cd/m² pour les luminances, km pour l'atmosphère.
 * Le soleil est calculé pour la latitude de Marseille à une date de jeu fixe ; heure et météo viennent du jeu
 * (`state.time`, `state.weather`), ce module ne fait que les lire. Lune, halo urbain et ennuagement sont des
 * choix de mise en scène, pas une éphéméride ni un relevé météo. */
(function(root){
  'use strict';
  const D=Math.PI/180,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
  const LAT=43.2965,DECL=9,MOON_DECL=11,MOON_TRANSIT=.5; // printemps ; lune gibbeuse culminant à 0 h 30

  /* Direction vers l'astre dans le repère du jeu : x = est, y = haut, z = sud. */
  function body(hour,decl,transit){
    const H=(hour-transit)*15*D,l=LAT*D,d=decl*D,up=Math.sin(l)*Math.sin(d)+Math.cos(l)*Math.cos(d)*Math.cos(H),north=Math.cos(l)*Math.sin(d)-Math.sin(l)*Math.cos(d)*Math.cos(H);
    return [-Math.cos(d)*Math.sin(H),up,-north];
  }
  const sun=h=>body(h,DECL,12),moon=h=>body(h,MOON_DECL,MOON_TRANSIT),elevation=v=>Math.asin(clamp(v[1],-1,1))/D;

  /* Éclairement direct normal du soleil (lux) : masse d'air de Kasten et Young, atténuation standard. */
  function sunLux(el){if(el<-.8)return 0;const m=1/(Math.sin(Math.max(el,-.3)*D)+.50572*Math.pow(Math.max(el,-.3)+6.07995,-1.6364));return 133000*Math.exp(-.21*m)*smooth(-.8,1.2,el);}
  /* Éclairement horizontal du ciel clair (lux), crépuscules compris. */
  const SKY=[[-18,.0008],[-12,.008],[-6,3.4],[-3,40],[0,420],[5,3600],[10,6500],[20,10500],[45,14500],[90,17000]];
  function skyLux(el){if(el<=-18)return SKY[0][1];for(let i=1;i<SKY.length;i++)if(el<=SKY[i][0]){const [a,b]=SKY[i-1],[c,d]=SKY[i];return Math.exp(mix(Math.log(b),Math.log(d),(el-a)/(c-a)));}return 17000;}
  const MOON_LUX=1.8; // une vraie pleine lune donne 0,25 lx : renforcée pour rester lisible sous le halo de la ville

  /* Luminances et flux de la ville la nuit. `nit` = cd/m², `lux` = halo diffus reçu au sol. */
  const LIGHT=Object.freeze({fenetre:46,neon:210,enseigne:150,phare:900,halo:3.4,allumage:[70,25]});
  const lampsOn=lux=>smooth(LIGHT.allumage[0],LIGHT.allumage[1],lux);
  /* Part des logements encore éclairés : pleine en soirée, creuse vers 4 h. */
  const awake=h=>{const t=(h+24-20)%24;return t<3?1:t<8?mix(1,.3,smooth(3,8,t)):t<11?mix(.3,.75,smooth(8,11,t)):t<20?.75:mix(.75,1,smooth(20,23.9,t));};

  /* Météo : cover 0–1, base/épaisseur en m, vis = portée visuelle en m, wind en m/s, rain 0–1. */
  const WEATHER=Object.freeze({
    clear:{cover:.36,dense:1,base:1500,thick:900,vis:26000,rain:0,wind:4,cirrus:.35,storm:0,tint:[1,1,1]},
    rain:{cover:.86,dense:1.2,base:900,thick:1700,vis:6500,rain:.65,wind:8,cirrus:.2,storm:0,tint:[.96,.98,1]},
    fog:{cover:.55,dense:.8,base:700,thick:600,vis:260,rain:0,wind:1.5,cirrus:.3,storm:0,tint:[.98,1,1]},
    mistral:{cover:.14,dense:.9,base:2100,thick:500,vis:55000,rain:0,wind:19,cirrus:.55,storm:0,tint:[1,1,1]},
    storm:{cover:.97,dense:1.7,base:750,thick:3200,vis:3200,rain:1,wind:15,cirrus:0,storm:1,tint:[.9,.96,1]},
    smog:{cover:.42,dense:.9,base:1300,thick:700,vis:1300,rain:.04,wind:1.5,cirrus:.4,storm:0,tint:[1,.86,.7]}
  });
  const KEYS=['cover','dense','base','thick','vis','rain','wind','cirrus','storm'];
  const target=id=>WEATHER[id]||WEATHER.clear;
  function start(id){const w=target(id);return {...w,tint:[...w.tint],wet:w.rain>.3?1:0,drift:[0,0],id};}
  /* Avance l'état : la météo change en une trentaine de secondes, le sol mouille en pluie et sèche au vent. */
  function advance(s,id,dt,sunny=0){
    const w=target(id),k=1-Math.exp(-dt/11);s.id=id;
    for(const q of KEYS)s[q]=q==='vis'?Math.exp(mix(Math.log(s.vis),Math.log(w.vis),k)):mix(s[q],w[q],k);
    for(let i=0;i<3;i++)s.tint[i]=mix(s.tint[i],w.tint[i],k);
    s.wet=clamp(s.wet+(s.rain>.08?s.rain*dt/22:-dt*(1+s.wind/8+sunny*3)/160),0,1);
    // Mistral : vent de nord-ouest ; les nuages dérivent donc vers le sud-est.
    s.drift[0]+=s.wind*1.6*dt*.62;s.drift[1]+=s.wind*1.6*dt*.78;return s;
  }

  /* Diffusion simple (Rayleigh, Mie, ozone) avec terme isotrope d'ordre supérieur ; même modèle que le shader. */
  const ATMO=Object.freeze({Rg:6360,Rt:6460,ray:[5.802e-3,13.558e-3,33.1e-3],HR:8,mie:4.6e-3,mieExt:5.1e-3,HM:1.2,ozone:[.65e-3,1.881e-3,.085e-3],g:.78,E:[128000,122000,118000]});
  const len=v=>Math.hypot(v[0],v[1],v[2]);
  function hitSphere(o,d,R){const b=o[0]*d[0]+o[1]*d[1]+o[2]*d[2],c=o[0]*o[0]+o[1]*o[1]+o[2]*o[2]-R*R,q=b*b-c;return q<0?-1:-b+Math.sqrt(q);}
  function density(h){return [Math.exp(-h/ATMO.HR),Math.exp(-h/ATMO.HM),Math.max(0,1-Math.abs(h-25)/15)];}
  function depthTo(p,d,n=12){const R=ATMO,g=p[0]*d[0]+p[1]*d[1]+p[2]*d[2],r2=p[0]*p[0]+p[1]*p[1]+p[2]*p[2];if(g<0&&r2-g*g<R.Rg*R.Rg)return null;
    const t=hitSphere(p,d,R.Rt),s=t/n,o=[0,0,0];for(let i=0;i<n;i++){const q=[0,1,2].map(k=>p[k]+d[k]*s*(i+.5)),e=density(len(q)-R.Rg);for(let k=0;k<3;k++)o[k]+=e[k]*s;}return o;}
  const through=o=>o?[0,1,2].map(k=>Math.exp(-(ATMO.ray[k]*o[0]+ATMO.mieExt*o[1]+ATMO.ozone[k]*o[2]))):[0,0,0];
  function skyColor(dir,light,E=ATMO.E,n=16){
    const R=ATMO,p0=[0,R.Rg+.05,0],d=[dir[0],Math.max(dir[1],.004),dir[2]],l=len(d);for(let k=0;k<3;k++)d[k]/=l;
    const t=hitSphere(p0,d,R.Rt),mu=clamp(d[0]*light[0]+d[1]*light[1]+d[2]*light[2],-1,1),pr=3/(16*Math.PI)*(1+mu*mu),g=R.g,pm=3/(8*Math.PI)*(1-g*g)*(1+mu*mu)/((2+g*g)*Math.pow(1+g*g-2*g*mu,1.5)),o=[0,0,0],out=[0,0,0];let prev=0;
    for(let i=0;i<n;i++){const a=(i+1)/n,next=t*a*a,ds=next-prev,q=[0,1,2].map(k=>p0[k]+d[k]*(prev+ds*.5)),e=density(len(q)-R.Rg);prev=next;for(let k=0;k<3;k++)o[k]+=e[k]*ds*.5;
      const T=through(o),S=through(depthTo(q,light,8)),soft=smooth(-.12,.15,light[1])*.055;
      for(let k=0;k<3;k++){const r=R.ray[k]*e[0],m=R.mie*e[1];out[k]+=T[k]*ds*E[k]*(S[k]*(r*pr+m*pm)+soft*(r+m)*Math.max(S[k],.25*smooth(-.1,.1,light[1])));}
      for(let k=0;k<3;k++)o[k]+=e[k]*ds*.5;}
    return out;
  }

  const luma=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722,scale=(c,k)=>c.map(v=>v*k),plus=(a,b)=>a.map((v,i)=>v+b[i]);
  /* Tout ce que le moteur doit savoir d'un instant : astre dominant, ambiance, brume, lampes, exposition. */
  function frame(hour,w){
    const S=sun(hour),M=moon(hour),es=elevation(S),em=elevation(M),day=sunLux(es),block=Math.exp(-3.2*Math.pow(w.cover,3)*w.dense);
    const Ts=through(depthTo([0,ATMO.Rg+.05,0],[S[0],Math.max(S[1],-.005),S[2]])||[60,60,0]),k=day/Math.max(luma(Ts),1e-4),sunC=scale(Ts,k*block);
    const moonL=em>0?MOON_LUX*smooth(0,12,em)*block:0,isSun=luma(sunC)*Math.max(S[1],.02)>moonL,dir=isSun?S:M,key=isSun?sunC:[.80,.93,1.14].map(v=>v*moonL);
    const clear=skyLux(es)+(em>0?.02*smooth(0,20,em):0),sky=mix(clear,clear*.62+day*Math.max(S[1],0)*.16,smooth(.4,1,w.cover)),daylight=sky+(isSun?luma(sunC)*Math.max(S[1],0):0);
    const lamps=lampsOn(daylight),halo=LIGHT.halo*lamps*(1+1.6*w.cover)*(w.vis<2000?1.5:1);
    // Couleur du ciel : trois directions de la même atmosphère, normalisées à l'éclairement diffus.
    const lit=S[1]>-.2,z=lit?skyColor([0,1,0],S):[1,1.4,2.2],side=lit?plus(skyColor([.96,.28,0],S),plus(skyColor([-.96,.28,0],S),plus(skyColor([0,.28,.96],S),skyColor([0,.28,-.96],S)))).map(v=>v/4):[1,1.2,1.7];
    // l'œil s'adapte : l'ombre garde un voile bleu, pas la pleine couleur du ciel
    const grey=Math.max(.45,smooth(.45,1,w.cover)*.85),norm=c=>{const l=Math.max(luma(c),1e-9);return c.map((v,i)=>mix(v/l,[.93,1,1.07][i],grey)*w.tint[i]);},zen=norm(z),hor=norm(side);
    const glow=[1.18,.93,1.02];
    const up=zen.map((v,i)=>v*sky/Math.PI*.95+glow[i]*halo/Math.PI*.8),mid=hor.map((v,i)=>v*sky/Math.PI*1.05+glow[i]*halo/Math.PI*1.25);
    const ground=[.24,.225,.2].map((v,i)=>v*((sky*zen[i]+(isSun?key[i]*Math.max(dir[1],0):0))/Math.PI+glow[i]*halo/Math.PI*1.6));
    const mean=Math.max((daylight+halo*1.7)*.2/Math.PI,luma(mid)*.34),ev=Math.log2(Math.max(mean,.05)*8),dark=smooth(7,0,ev),exposure=1/(1.2*Math.pow(2,ev))*mix(1,.6,dark);
    return {hour,sun:S,moon:M,sunElevation:es,moonElevation:em,dir,key,isSun,direct:luma(key),sky,halo,daylight,lamps,awake:awake(hour),up,mid,ground,exposure,ev,night:smooth(-1,-9,es),shadow:smooth(-.5,3,isSun?es:em)*(1-smooth(.75,1,w.cover)*.7)};
  }
  /* Lieu fermé : ni soleil ni ciel ; un éclairage moyen de local (≈ 120 lx) et les lampes du décor. */
  function room(hour){const f=frame(23,start('clear')),lit=[1.06,1,.9].map(v=>v*48);return {...f,hour,key:[0,0,0],direct:0,halo:0,up:lit.map(v=>v*1.15),mid:lit,ground:lit.map(v=>v*.42),exposure:.017,night:.5,awake:1,lamps:1,shadow:0};}
  /* Orage : instants d'éclair déterministes, au plus un toutes les six secondes environ, jamais de stroboscope. */
  function lightning(t,storm){if(storm<.5)return 0;const slot=Math.floor(t/6.5),r=Math.abs(Math.sin(slot*127.1+3.7)*43758.5453)%1;if(r<.45)return 0;const a=t-slot*6.5-r*4;return a<0||a>.9?0:Math.exp(-a*5.5)*(.55+.45*r);}

  const API=Object.freeze({version:'0.79.0',LAT,DECL,WEATHER,LIGHT,ATMO,sun,moon,elevation,sunLux,skyLux,lampsOn,awake,target,start,advance,skyColor,through,depthTo,frame,room,lightning,luma,smooth,mix,clamp});
  root.__SOMA_CITY79_SKY__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
