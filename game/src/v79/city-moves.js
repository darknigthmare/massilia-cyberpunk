/* v0.79 — Mouvements des personnages écrits dans le projet (aucune capture, aucun service externe).
 * Chaque mouvement est une suite de poses clés décrites en mètres et en degrés sur le squelette de la ville :
 * bassin, colonne, tête, mains et pieds. La cinématique inverse place les membres, puis les images
 * sont rangées au même format que les clips importés ; elles se mélangent donc avec eux. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,Models=node?require('./city-models.js'):root.__SOMA_CITY79_MODELS__;
  const {mul,about,point,reach}=Models,D=Math.PI/180,TAU=Math.PI*2,FPS=15,JOINTS=24,clamp=(v,a,b)=>v<a?a:v>b?b:v,smooth=t=>t*t*(3-2*t);
  const rx=a=>{const c=Math.cos(a),s=Math.sin(a);return [1,0,0,0, 0,c,-s,0, 0,s,c,0];},ry=a=>{const c=Math.cos(a),s=Math.sin(a);return [c,0,s,0, 0,1,0,0, -s,0,c,0];},rz=a=>{const c=Math.cos(a),s=Math.sin(a);return [c,-s,0,0, s,c,0,0, 0,0,1,0];};
  const turn=r=>mul(ry(r[1]*D),mul(rx(r[0]*D),rz(r[2]*D))),P=m=>[m[3],m[7],m[11]],rot=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[4]*v[0]+m[5]*v[1]+m[6]*v[2],m[8]*v[0]+m[9]*v[1]+m[10]*v[2]];
  const inv=m=>{const p=P(m),r=[m[0],m[4],m[8],m[1],m[5],m[9],m[2],m[6],m[10]];return [r[0],r[1],r[2],-(r[0]*p[0]+r[1]*p[1]+r[2]*p[2]), r[3],r[4],r[5],-(r[3]*p[0]+r[4]*p[1]+r[5]*p[2]), r[6],r[7],r[8],-(r[6]*p[0]+r[7]*p[1]+r[8]*p[2])];};
  const quat=m=>{const [a,b,c,,d,e,f,,g,h,i]=m,t=a+e+i;let q;if(t>0){const s=Math.sqrt(t+1)*2;q=[(h-f)/s,(c-g)/s,(d-b)/s,s/4];}else if(a>e&&a>i){const s=Math.sqrt(1+a-e-i)*2;q=[s/4,(b+d)/s,(c+g)/s,(h-f)/s];}else if(e>i){const s=Math.sqrt(1+e-a-i)*2;q=[(b+d)/s,s/4,(f+h)/s,(c-g)/s];}else{const s=Math.sqrt(1+i-a-e)*2;q=[(c+g)/s,(f+h)/s,s/4,(d-b)/s];}const l=Math.hypot(...q);return q.map(v=>v/l);};

  /* Pose debout. h : bassin (x,y,z) ; hr, sp, hd : rotations (tangage, lacet, roulis) du bassin, de la colonne, de la tête.
   * l, r : poignets ; pl, pr : côté des coudes ; aw : 0 repère du buste, 1 repère du sol. wl, wr : torsion et flexion du poignet.
   * fl, fr : chevilles ; tl, tr : lacet et tangage des pieds ; kl, kr : côté des genoux ; fw : 1 repère du sol, 0 repère du bassin. */
  const STAND=Object.freeze({h:[0,.888,0],hr:[0,0,0],sp:[0,0,0],hd:[0,0,0],l:[.25,.86,.05],r:[-.25,.86,.05],pl:[.5,0,-1],pr:[-.5,0,-1],aw:[0,0],wl:[0,0],wr:[0,0],sh:[0,0],fl:[.12,.133,0],fr:[-.12,.133,-.02],tl:[8,0],tr:[-8,0],kl:[.12,0,1],kr:[-.12,0,1],fw:[1]});
  const KEYS=Object.keys(STAND);
  function solve(rig,p){
    const B=rig.bind,W=B.map(m=>m.slice()),sub=(from,to,M)=>{for(let j=from;j<=to;j++)W[j]=mul(M,W[j]);};
    const R=turn(p.hr),h0=P(B[0]),o=rot(R,h0),H=[R[0],R[1],R[2],h0[0]+p.h[0]-o[0], R[4],R[5],R[6],p.h[1]-o[1], R[8],R[9],R[10],h0[2]+p.h[2]-o[2]];sub(0,23,H);
    const third=p.sp.map(v=>v/3),hip=[R[0],R[1],R[2],0,R[4],R[5],R[6],0,R[8],R[9],R[10],0],local=(M,F)=>mul(F,mul(M,inv(F))),frame=j=>{const m=mul(W[j],inv(B[j]));m[3]=m[7]=m[11]=0;return m;};
    for(const j of [1,2,3])sub(j,15,about(P(W[j]),local(turn(third),j===1?hip:frame(j-1))));
    const F=frame(3);for(const j of [4,5]){const M=about(P(W[j]),local(turn(p.hd.map(v=>v/2)),F));for(let k=j;k<=7;k++)W[k]=mul(M,W[k]);}
    if(p.sh[0])sub(8,11,about(P(W[8]),local(rz(p.sh[0]*D),F)));if(p.sh[1])sub(12,15,about(P(W[12]),local(rz(-p.sh[1]*D),F)));
    const C=mul(W[3],inv(B[3]));
    for(const [a,b,c,t,pole,w,wrist,e] of [[9,10,11,p.l,p.pl,p.aw[0],p.wl,1],[13,14,15,p.r,p.pr,p.aw[1],p.wr,-1]]){const g=point(C,t),q=rot(C,pole),mix=(x,y)=>x.map((v,i)=>v*(1-w)+y[i]*w);reach(W,a,b,c,mix(g,t),mix(q,pole));
      if(wrist[0]||wrist[1]){const A=P(W[b]),E=P(W[c]),d=[0,1,2].map(i=>E[i]-A[i]),l=Math.hypot(...d)||1,u=d.map(v=>v/l),an=wrist[0]*D*e,cs=Math.cos(an),s=Math.sin(an),k=1-cs,spin=[cs+u[0]*u[0]*k,u[0]*u[1]*k-u[2]*s,u[0]*u[2]*k+u[1]*s,0,u[1]*u[0]*k+u[2]*s,cs+u[1]*u[1]*k,u[1]*u[2]*k-u[0]*s,0,u[2]*u[0]*k-u[1]*s,u[2]*u[1]*k+u[0]*s,cs+u[2]*u[2]*k,0];
        let m=mul(about(E,spin),W[c]);if(wrist[1])m=mul(about(E,local(rx(-wrist[1]*D),C.map((v,i)=>i%4===3?0:v))),m);W[c]=m;}}
    for(const [a,b,c,t,q,pole,foot] of [[16,17,18,19,p.fl,p.kl,p.tl],[20,21,22,23,p.fr,p.kr,p.tr]]){const w=p.fw[0],g=point(H,q),v=rot(R,pole),mix=(x,y)=>x.map((s,i)=>s*(1-w)+y[i]*w);const E=reach(W,a,b,c,mix(g,q),mix(v,pole)),T=mul(ry(foot[0]*D),rx(-foot[1]*D)),Q=w>.5?T:mul(hip,T);
      const place=(j,from)=>{const m=mul(Q,B[j].map((v,i)=>i%4===3?0:v)),d=[0,1,2].map(i=>B[j][i*4+3]-B[from][i*4+3]),k=rot(Q,d);m[3]=E[0]+k[0];m[7]=E[1]+k[1];m[11]=E[2]+k[2];return m;};W[c]=place(c,c);W[t]=place(t,c);}
    return W;
  }

  /* ---- vocabulaire ---- */
  const s=Math.sin,cs=Math.cos,wave=(t,f,a,o=0)=>s(t*TAU*f+o)*a;
  const breathe=(p,t,k=1)=>{p.sp[0]+=wave(t,.25,1.1*k);p.hd[0]-=wave(t,.25,.9*k);p.sh[0]+=wave(t,.25,1.2*k);p.sh[1]+=wave(t,.25,1.2*k);};
  const CHAIR={h:[0,.53,-.02],hr:[-6,0,0],sp:[6,0,0],fl:[.13,.133,.40],fr:[-.13,.133,.38],kl:[.15,.6,1],kr:[-.15,.6,1],l:[.15,.90,.30],r:[-.15,.90,.30],pl:[.8,-.2,-.6],pr:[-.8,-.2,-.6]};
  const SQUAT={h:[0,.50,-.12],hr:[18,0,0],sp:[16,0,0],hd:[-16,0,0],fl:[.17,.133,.12],fr:[-.15,.19,-.14],tr:[-10,-34],kl:[.35,.4,1],kr:[-.3,.2,1]};
  const KNEEL={h:[0,.50,-.05],hr:[6,0,0],sp:[14,0,0],hd:[8,0,0],fl:[.13,.133,.26],fr:[-.12,.20,-.36],tr:[0,-62],kl:[.1,.5,1],kr:[-.05,-1,.6]};
  const FLAT={h:[0,.13,-.05],hr:[-88,0,0],sp:[-2,0,0],hd:[4,24,0],fw:[0],fl:[.16,.150,.0],fr:[-.14,.150,.02],tl:[26,-30],tr:[-24,-28],kl:[.5,0,1],kr:[-.5,0,1],l:[.46,1.05,-.03],r:[-.40,.98,.0],pl:[1,0,-.1],pr:[-1,0,-.1]};
  const PRONE={h:[0,.13,-.05],hr:[88,0,0],sp:[-2,4,0],hd:[-14,58,0],fw:[0],fl:[.17,.16,-.02],fr:[-.13,.15,-.03],tl:[26,-44],tr:[-20,-44],kl:[.6,0,1],kr:[-.5,0,1],l:[.34,1.44,.05],r:[-.42,.98,.02],pl:[1,0,.1],pr:[-1,0,.1]};
  const HANDSUP={l:[.36,1.62,.10],r:[-.36,1.62,.10],pl:[1,-.3,-.2],pr:[-1,-.3,-.2],wl:[40,0],wr:[40,0],sh:[14,14]};
  /* Foulée : u phase, jambe avancée de `o`. Appui au sol puis retour genou plié. */
  function stride(p,u,{front,back,lift,kick,stance,width=.09,bob,base}){for(const [k,o,e,t] of [['fl',0,1,'tl'],['fr',.5,-1,'tr']]){const f=(u+o)%1;let y,z,a;if(f<stance){const q=f/stance;z=front+(back-front)*q;y=.133+smooth(clamp((q-.72)/.28,0,1))*.075;a=q<.12?10*(1-q/.12):-34*smooth(clamp((q-.7)/.3,0,1));}
      else{const q=(f-stance)/(1-stance),e2=smooth(q);z=back+(front-back)*e2;y=.208+(kick-.208)*s(Math.min(1,q*1.7)*Math.PI*.5)*(1-smooth(clamp((q-.35)/.65,0,1)))+lift*s(q*Math.PI);if(q>.8)y=y*(1-(q-.8)/.2)+.14*(q-.8)/.2;a=-34*(1-e2)-20*s(q*Math.PI)+10*e2;}p[k]=[width*e,y,z];p[t]=[3*e,a];}
    p.h[1]=base+cs(u*TAU*2)*-bob;}
  const RUN=(p,u,x)=>{stride(p,u,{front:.30,back:-.42,lift:.05,kick:.52,stance:.36,bob:.028,base:.862});const a=cs(u*TAU);p.hr=[9,a*7,0];p.sp=[7,-a*17,0];p.hd=[-12,a*10,0];
      if(x)return;p.l=[.23,1.06-a*.05,.10-a*.24];p.r=[-.23,1.06+a*.05,.10+a*.24];p.pl=[.35,-.2,-1];p.pr=[-.35,-.2,-1];};
  /* nom : [durée s, { once, mask, speed }, poses clés ([instant 0-1, réglages]…), complément procédural] ; mask 1 : ne pilote que le haut du corps. */
  const LIB={
    run:[.64,{speed:3.1},[],(p,u)=>RUN(p,u)],
    flee:[.58,{speed:3.5},[],(p,u)=>{RUN(p,u,1);const a=cs(u*TAU);p.sp[0]=13;p.hd=[-18,a*8+18*s(u*TAU*.5)**2,0];p.l=[.30,1.32-a*.10,.20-a*.12];p.r=[-.30,1.32+a*.10,.20+a*.12];p.pl=[1,-.6,-.4];p.pr=[-1,-.6,-.4];p.sh=[10,10];}],
    sneak:[1.35,{speed:.95},[],(p,u)=>{stride(p,u,{front:.30,back:-.26,lift:.07,kick:.26,stance:.58,width:.12,bob:.010,base:.70});const a=cs(u*TAU);p.hr=[22,a*6,0];p.sp=[20,-a*9,0];p.hd=[-34,0,0];p.l=[.24,1.02,.26-a*.06];p.r=[-.24,1.02,.26+a*.06];p.pl=[1,-.5,-.6];p.pr=[-1,-.5,-.6];}],
    carrywalk:[1.12,{speed:1.1},[],(p,u)=>{stride(p,u,{front:.27,back:-.29,lift:.02,kick:.23,stance:.58,width:.10,bob:.014,base:.868});p.hr=[-2,cs(u*TAU)*4,0];p.sp=[-5,-cs(u*TAU)*4,0];p.l=[.19,1.03,.32];p.r=[-.19,1.03,.32];p.pl=[1,-.6,-.4];p.pr=[-1,-.6,-.4];p.wl=[70,0];p.wr=[70,0];}],
    carry:[4,{},[],(p,u,t)=>{p.sp=[-5,0,0];p.l=[.19,1.03,.32];p.r=[-.19,1.03,.32];p.pl=[1,-.6,-.4];p.pr=[-1,-.6,-.4];p.wl=[70,0];p.wr=[70,0];p.h[0]=wave(t,.25,.012);breathe(p,t);}],
    crouch:[4,{},[[0,SQUAT]],(p,u,t)=>{p.l=[.20,.98,.30];p.r=[-.16,.92,.32];p.hd[1]=wave(t,.25,26);breathe(p,t);}],
    cower:[2,{},[[0,{...SQUAT,h:[0,.44,-.12],hr:[26,0,0],sp:[40,0,0],hd:[34,0,0]}]],(p,u,t)=>{const j=wave(t,3,.006);p.l=[.13+j,1.47,.10];p.r=[-.13+j,1.45,.12];p.pl=[.7,-.2,1];p.pr=[-.7,-.2,1];p.sh=[18,18];p.h[0]=wave(t,3.5,.004);}],
    handsup:[4,{},[[0,HANDSUP]],(p,u,t)=>{p.sp=[-3,wave(t,.25,3),0];p.hd=[4,wave(t,.25,9,1),0];p.l[1]+=wave(t,.5,.012);p.r[1]+=wave(t,.5,.012,1);breathe(p,t,1.6);}],
    arrested:[4,{},[[0,{...KNEEL,h:[0,.46,-.12],fl:[.13,.20,-.42],tl:[0,-62],kl:[.05,-1,.6],hr:[4,0,0],sp:[10,0,0],hd:[24,0,0],l:[.05,.93,-.17],r:[-.05,.95,-.18],pl:[1,0,-.5],pr:[-1,0,-.5]}]],(p,u,t)=>{p.hd[1]=wave(t,.25,12);breathe(p,t,1.4);}],
    sit:[6,{seat:.46},[[0,CHAIR]],(p,u,t)=>{p.hd=[4+wave(t,1/6,4),wave(t,1/3,16),0];p.sp[1]=wave(t,1/6,3);breathe(p,t);}],
    sittalk:[5,{seat:.46},[[0,CHAIR],[.12,{l:[.24,1.10,.34]}],[.3,{l:[.30,1.16,.28],r:[-.22,1.06,.36]}],[.48,{l:[.16,1.02,.34],r:[-.28,1.18,.30],hd:[-4,12,4]}],[.7,{r:[-.18,1.08,.36],hd:[6,-6,0]}],[.86,{}]],(p,u,t)=>breathe(p,t)],
    sitphone:[6,{seat:.46},[[0,{...CHAIR,sp:[16,0,0],hd:[24,0,0]}]],(p,u,t)=>{p.l=[.10,1.10,.29];p.r=[-.07,1.09,.30+(s(t*7)>.7?.012:0)];p.pl=[1,-.8,-.2];p.pr=[-1,-.8,-.2];breathe(p,t);}],
    sitdrink:[7,{seat:.46},[[0,{r:[-.17,1.02,.36],...pick(CHAIR,'r')}],[.28,{r:[-.18,1.04,.35]}],[.42,{r:[-.07,1.36,.16],hd:[-9,0,0]}],[.55,{r:[-.07,1.38,.15],hd:[-14,0,0]}],[.70,{r:[-.18,1.04,.35]}]],(p,u,t)=>breathe(p,t)],
    sitground:[6,{seat:0},[[0,{h:[0,.17,-.08],hr:[-14,0,0],sp:[24,0,0],fl:[.17,.133,.44],fr:[-.16,.133,.40],kl:[.25,1,.6],kr:[-.25,1,.6],l:[.17,.46,.30],r:[-.17,.46,.28],aw:[1,1],pl:[1,.2,0],pr:[-1,.2,0]}]],(p,u,t)=>{p.hd=[4,wave(t,1/6,20),0];breathe(p,t);}],
    lean:[6,{wall:.24},[[0,{h:[.0,.862,-.10],hr:[-7,0,0],sp:[6,0,0],hd:[4,0,0],fl:[.11,.133,.17],fr:[-.09,.42,-.17],tr:[-6,8],kr:[-.1,.2,1],l:[-.06,1.10,.17],r:[.07,1.13,.18],pl:[1,-.3,.1],pr:[-1,-.3,.1],wl:[60,0],wr:[60,0]}]],(p,u,t)=>{p.hd[1]=wave(t,1/6,22);p.hd[0]+=wave(t,1/3,4);breathe(p,t);}],
    drink:[6,{mask:1},[[0,{r:[-.20,1.10,.24],pr:[-1,-.8,-.4]}],[.4,{r:[-.20,1.10,.24]}],[.52,{r:[-.06,1.38,.15],hd:[-9,0,0]}],[.66,{r:[-.06,1.40,.14],hd:[-15,0,0],sp:[-3,0,0]}],[.8,{r:[-.20,1.10,.24]}]],(p,u,t)=>breathe(p,t)],
    umbrella:[4,{mask:1},[[0,{r:[-.13,1.22,.22],pr:[-1,-.8,-.5],l:[.22,.88,.06]}]],(p,u,t)=>{p.r[1]+=wave(t,.5,.008);}],
    phonewalk:[4,{mask:1},[[0,{r:[-.09,1.16,.28],pr:[-1,-.8,-.4],hd:[20,-4,0],l:[.22,.88,.06]}],[.5,{r:[-.09,1.18,.28],hd:[12,-2,0]}]]],
    eat:[4,{mask:1},[[0,{l:[.12,1.12,.24],r:[-.16,1.12,.26],pl:[1,-.8,-.4],pr:[-1,-.8,-.4],hd:[8,0,0]}],[.3,{r:[-.04,1.36,.15],hd:[2,0,0]}],[.42,{r:[-.05,1.35,.16]}],[.62,{r:[-.16,1.12,.26],hd:[8,0,0]}]],(p,u,t)=>breathe(p,t)],
    type:[3.2,{},[[0,{sp:[7,0,0],hd:[13,0,0],pl:[1,-.7,-.4],pr:[-1,-.7,-.4]}]],(p,u,t)=>{const k=(f,o)=>Math.max(0,s(t*TAU*f+o))*.016;p.l=[.12+wave(t,.3125,.03),1.06+k(2.5,0),.33];p.r=[-.12+wave(t,.625,.03,1),1.06+k(3.125,2),.33];p.hd[1]=wave(t,.3125,9);p.wl=[-60,0];p.wr=[-60,0];breathe(p,t,.5);}],
    tap:[2.4,{once:1},[[0,{}],[.28,{r:[-.10,1.24,.40],pr:[-1,-.8,-.3],hd:[6,-6,0],sp:[4,6,0]}],[.40,{r:[-.10,1.24,.43]}],[.50,{r:[-.05,1.20,.40]}],[.60,{r:[-.05,1.20,.43]}],[.72,{r:[-.10,1.22,.38]}],[1,{}]]],
    repair:[3.6,{},[[0,{...KNEEL,sp:[26,0,0],hd:[14,0,0]}]],(p,u,t)=>{const q=s(t*TAU/1.2);p.l=[.15,.98,.34];p.r=[-.09+q*.03,1.00+cs(t*TAU/1.2)*.045,.37];p.pl=[1,-.4,-.3];p.pr=[-1,-.2,-.5];p.wr=[q*34,0];p.hd[1]=wave(t,1/3.6,10);breathe(p,t,.5);}],
    weld:[4,{},[[0,{...KNEEL,sp:[30,0,0],hd:[18,0,0]}]],(p,u,t)=>{p.l=[.13,1.02,.33];p.r=[-.06+wave(t,.25,.05),1.0,.40+wave(t,8,.002)];p.pl=[1,-.4,-.3];p.pr=[-1,-.2,-.5];breathe(p,t,.4);}],
    sweep:[2,{},[[0,{sp:[16,-16,0],hd:[8,14,0],l:[.06,1.12,.26],r:[-.18,.86,.34],pl:[1,-.4,-.4],pr:[-1,0,-.5]}],[.45,{sp:[18,20,0],hd:[8,-14,0],l:[.12,1.10,.24],r:[-.06,.84,.40]}],[.62,{sp:[15,14,0]}]],(p,u,t)=>{p.h[0]=wave(t,.5,.03);}],
    hammer:[1.4,{},[[0,{sp:[14,8,0],hd:[14,0,0],l:[.12,1.02,.34],r:[-.10,1.02,.36],pl:[1,-.5,-.4],pr:[-1,-.3,-.6]}],[.45,{r:[-.20,1.46,.18],sp:[4,-12,0]}],[.60,{r:[-.20,1.46,.16]}],[.74,{r:[-.09,1.00,.38],sp:[17,10,0]}],[.82,{r:[-.09,1.04,.37]}]]],
    medic:[4,{},[[0,{...KNEEL,sp:[34,0,0],hd:[10,0,0]}]],(p,u,t)=>{const k=Math.abs(s(t*TAU*.75))*.05;p.l=[.05,.93+k,.42];p.r=[-.05,.94+k,.42];p.pl=[1,.1,-.2];p.pr=[-1,.1,-.2];p.sp[0]+=k*60;}],
    fish:[6,{},[[0,{l:[.02,1.02,.26],r:[-.10,.98,.16],pl:[1,-.6,-.3],pr:[-1,-.5,-.6],sp:[-3,-6,0],hd:[10,6,0]}],[.55,{}],[.63,{l:[.03,1.20,.24],r:[-.10,1.08,.14],sp:[-9,-6,0]}],[.75,{l:[.02,1.05,.26]}]],(p,u,t)=>breathe(p,t)],
    photo:[5,{},[[0,{l:[.09,1.42,.24],r:[-.10,1.42,.24],pl:[.8,-1,0],pr:[-.8,-1,0],sp:[-2,0,0],hd:[4,0,0]}],[.5,{h:[0,.85,0],sp:[4,8,0],hd:[2,4,0]}],[.8,{}]],(p,u,t)=>breathe(p,t,.6)],
    stretch:[5,{once:1},[[0,{}],[.28,{l:[.12,1.70,.0],r:[-.12,1.70,.0],pl:[1,.2,-.3],pr:[-1,.2,-.3],sh:[20,20],sp:[-9,0,0],hd:[-14,0,0],h:[0,.90,0]}],[.55,{l:[.14,1.69,.0],r:[-.10,1.69,.0],sp:[-7,0,9],sh:[20,20]}],[.75,{l:[.34,1.2,-.05],r:[-.34,1.2,-.05]}],[1,{}]]],
    point:[3,{once:1,mask:1},[[0,{}],[.22,{r:[-.22,1.30,.40],pr:[-.6,-1,-.2],sp:[2,14,0],hd:[-2,-6,0]}],[.70,{r:[-.23,1.32,.40],sp:[2,14,0],hd:[-2,10,0]}],[1,{}]]],
    refuse:[2.4,{once:1,mask:1},[[0,{}],[.2,{l:[.20,1.22,.34],r:[-.20,1.22,.34],pl:[1,-.8,-.3],pr:[-1,-.8,-.3],wl:[-50,40],wr:[-50,40],hd:[0,16,0],sp:[-5,0,0]}],[.4,{l:[.27,1.24,.32],r:[-.27,1.24,.32],hd:[0,-16,0]}],[.6,{l:[.20,1.22,.34],r:[-.20,1.22,.34],hd:[0,14,0]}],[1,{}]]],
    agree:[2,{once:1,mask:1},[[0,{}],[.2,{hd:[16,0,0],sp:[4,0,0]}],[.38,{hd:[-3,0,0]}],[.56,{hd:[14,0,0]}],[.74,{hd:[0,0,0]}],[1,{}]]],
    laugh:[2.6,{},[[0,{l:[.10,1.08,.16],r:[-.26,.90,.10],pl:[1,-.4,-.3]}],[.3,{sp:[14,0,0],hd:[-6,0,4]}],[.65,{sp:[-6,0,0],hd:[-15,0,-4]}]],(p,u,t)=>{p.sh=[wave(t,5,4)+4,wave(t,5,4)+4];p.sp[0]+=wave(t,5,1.6);}],
    sad:[6,{},[[0,{sp:[15,0,0],hd:[24,0,0],l:[.18,.88,.10],r:[-.16,.89,.10],sh:[-6,-6]}],[.5,{hd:[27,-10,0]}]],(p,u,t)=>breathe(p,t,1.6)],
    guard:[6,{},[[0,{fl:[.17,.133,.02],fr:[-.17,.133,-.02],l:[.03,.86,-.17],r:[-.03,.87,-.18],pl:[1,0,-.4],pr:[-1,0,-.4],sp:[-4,0,0]}]],(p,u,t)=>{p.h[1]=.880;p.hd[1]=wave(t,1/6,38);p.sp[1]=wave(t,1/6,8);breathe(p,t);}],
    ready:[3,{},[[0,{h:[0,.80,-.02],hr:[8,-14,0],sp:[8,8,0],hd:[-10,4,0],fl:[.17,.133,.16],fr:[-.17,.133,-.20],tl:[4,0],tr:[-34,0],l:[.12,1.26,.26],r:[-.14,1.24,.18],pl:[.8,-1,0],pr:[-.8,-1,0]}]],(p,u,t)=>{p.h[1]+=wave(t,2/3,.012);p.h[0]=wave(t,1/3,.02);}],
    sitdown:[1.3,{once:1},[[0,{}],[.35,{h:[0,.76,-.10],hr:[26,0,0],sp:[16,0,0],l:[.16,.92,.26],r:[-.16,.92,.26],fl:[.13,.133,.06],fr:[-.13,.133,.04]}],[1,CHAIR]]],
    hit:[.55,{once:1,mask:1},[[0,{}],[.22,{sp:[-15,-16,5],hd:[-14,10,0],l:[.34,1.04,.12],r:[-.24,1.20,.20],sh:[8,14]}],[.5,{sp:[10,6,0],hd:[10,0,0],l:[.22,1.05,.22],r:[-.18,1.12,.22]}],[1,{}]]],
    hitback:[.7,{once:1},[[0,{}],[.25,{h:[0,.84,-.12],hr:[-8,0,0],sp:[-13,-14,0],hd:[-10,0,0],l:[.40,1.14,.10],r:[-.36,1.22,.10],fr:[-.15,.16,-.22]}],[.55,{h:[0,.83,-.13],sp:[12,4,0],hd:[8,0,0],l:[.24,1.02,.22],r:[-.20,1.04,.22],fr:[-.15,.133,-.30]}],[1,{}]]],
    fall:[1.5,{once:1,hold:1},[[0,{}],[.12,{h:[0,.86,-.05],sp:[-16,-12,0],hd:[-14,0,0],l:[.40,1.18,.12],r:[-.34,1.24,.12]}],[.34,{h:[0,.55,-.26],hr:[-26,0,0],sp:[-8,0,0],hd:[14,0,0],l:[.46,1.26,.16],r:[-.42,1.28,.14],fl:[.13,.133,.10],fr:[-.14,.133,.08],kl:[.3,.4,1],kr:[-.3,.4,1]}],[.56,{h:[0,.19,-.42],hr:[-56,0,0],sp:[10,0,0],hd:[20,0,0],l:[.50,1.16,.10],r:[-.46,1.16,.06],fl:[.17,.18,.26],fr:[-.16,.133,.22],kl:[.35,1,.5],kr:[-.35,1,.5]}],[.74,{...FLAT,h:[0,.13,-.46],fw:[1],fl:[.18,.12,.24],fr:[-.16,.11,.22],kl:[.4,1,.1],kr:[-.4,1,.1],hd:[-6,10,0]}],[.86,{...FLAT,h:[0,.13,-.46],fw:[.5],hd:[8,20,0]}],[1,{...FLAT,h:[0,.13,-.46]}]]],
    fallfront:[1.4,{once:1,hold:1},[[0,{}],[.16,{sp:[20,8,0],hd:[16,0,0],l:[.12,1.06,.20],r:[-.12,1.08,.20]}],[.40,{h:[0,.44,.06],hr:[14,0,0],sp:[24,0,0],hd:[16,0,0],fl:[.12,.20,-.26],fr:[-.12,.20,-.30],tl:[0,-60],tr:[0,-60],kl:[.1,-.6,1],kr:[-.1,-.6,1],l:[.20,1.06,.26],r:[-.18,1.06,.26]}],[.66,{h:[0,.20,.20],hr:[62,0,0],sp:[4,0,0],hd:[-10,20,0],fw:[.4],fl:[.14,.16,-.10],fr:[-.13,.16,-.12],tl:[6,-50],tr:[-6,-50],l:[.30,1.30,.18],r:[-.30,1.16,.16]}],[1,{...PRONE,h:[0,.13,.16]}]]],
    down:[4,{},[[0,{...FLAT,h:[0,.13,-.46]}]],(p,u,t)=>{p.sp[0]+=wave(t,.25,.8);}],
    downfront:[4,{},[[0,{...PRONE,h:[0,.13,.16]}]],(p,u,t)=>{p.sp[0]+=wave(t,.25,.6);}],
    wounded:[4,{},[[0,{...KNEEL,h:[0,.46,-.08],sp:[32,0,8],hd:[18,0,0],l:[.05,1.02,.16],r:[-.22,.60,.30],aw:[0,1],pl:[1,-.3,.2],pr:[-1,.2,-.2]}]],(p,u,t)=>{breathe(p,t,3);p.hd[1]=wave(t,.25,8);}],
    getup:[1.9,{once:1},[[0,{...FLAT,h:[0,.13,-.46]}],[.28,{h:[0,.18,-.40],hr:[-40,0,0],sp:[30,0,0],hd:[10,0,0],fl:[.15,.133,.10],fr:[-.15,.133,-.02],kl:[.2,1,.5],kr:[-.2,1,.5],l:[.32,.05,-.52],r:[-.30,.05,-.50],aw:[1,1],pl:[1,.4,-.4],pr:[-1,.4,-.4]}],[.58,{...KNEEL,h:[0,.50,-.14],sp:[28,0,0],l:[.14,.72,.20],r:[-.26,.30,-.10],aw:[1,1]}],[.8,{h:[0,.74,-.05],hr:[18,0,0],sp:[18,0,0]}],[1,{}]]],
    pickup:[1.8,{once:1},[[0,{}],[.42,{...SQUAT,h:[0,.50,-.10],sp:[30,8,0],hd:[6,0,0],r:[-.14,.16,.34],l:[.20,.62,.18],aw:[1,1],pr:[-1,.3,-.2],pl:[1,.2,-.2]}],[.55,{...SQUAT,h:[0,.52,-.10],sp:[28,6,0],hd:[4,0,0],r:[-.12,.20,.34],l:[.20,.62,.18],aw:[1,1],pr:[-1,.3,-.2],pl:[1,.2,-.2]}],[1,{}]]],
    melee:[.72,{once:1,mask:1},[[0,{r:[-.18,1.18,.24]}],[.26,{r:[-.30,1.50,-.06],pr:[-1,.2,-.3],sp:[-4,-30,0],hd:[0,18,0],l:[.16,1.16,.28]}],[.48,{r:[.06,1.16,.44],pr:[-1,.1,-.2],sp:[13,30,0],hd:[-6,-18,0],l:[.26,1.02,.02]}],[.62,{r:[.20,1.00,.34],sp:[14,34,0],hd:[-6,-18,0]}],[1,{r:[-.18,1.18,.24]}]]],
    throw:[1.1,{once:1,mask:1},[[0,{}],[.32,{r:[-.32,1.44,-.22],pr:[-1,-.2,-.6],sp:[-10,-34,0],hd:[-4,22,0],l:[.18,1.30,.36],pl:[1,-.7,0]}],[.52,{r:[-.12,1.52,.38],pr:[-1,0,.1],sp:[14,24,0],hd:[-8,-12,0],l:[.24,1.00,.04]}],[.68,{r:[.04,1.06,.38],sp:[18,28,0]}],[1,{}]]],
    draw:[.8,{once:1,mask:1},[[0,{}],[.35,{r:[-.20,.86,.02],pr:[-.7,.3,-1],sp:[3,-8,0],hd:[8,-8,0]}],[.6,{r:[-.16,1.16,.26],l:[.12,1.08,.24]}],[1,{r:[-.08,1.24,.30],l:[.06,1.22,.32]}]]],
    reload:[1.6,{once:1,mask:1},[[0,{r:[-.12,1.16,.24],l:[.06,1.18,.34],pr:[-1,-.6,-.4],pl:[1,-.7,-.2]}],[.22,{l:[.04,1.06,.26],hd:[18,-6,0]}],[.42,{l:[.20,.92,.08],hd:[20,8,0]}],[.62,{l:[.05,1.04,.26],hd:[18,-4,0]}],[.70,{l:[.04,1.12,.26],hd:[16,-4,0]}],[.84,{l:[-.06,1.22,.22],hd:[6,0,0]}],[1,{l:[.06,1.18,.34]}]]],
    salute:[1.8,{once:1,mask:1},[[0,{}],[.28,{r:[-.13,1.50,.12],pr:[-1,.1,.1],wr:[70,0],sp:[-4,0,0]}],[.68,{r:[-.13,1.50,.12],sp:[-4,0,0]}],[1,{}]]],
    shield:[3,{},[[0,{h:[0,.76,-.04],hr:[12,-10,0],sp:[18,0,0],hd:[-12,8,0],fl:[.16,.133,.18],fr:[-.17,.133,-.22],tr:[-30,0],l:[.10,1.30,.28],r:[-.12,1.34,.22],pl:[1,-.7,.3],pr:[-1,-.7,.3],wl:[40,0],wr:[40,0]}]],(p,u,t)=>{p.h[1]+=wave(t,1/3,.01);}],
    meditate:[6,{seat:0},[[0,{h:[0,.17,-.08],hr:[-4,0,0],sp:[4,0,0],fl:[-.06,.10,.24],fr:[.06,.13,.30],tl:[-60,0],tr:[60,0],kl:[1,.12,.3],kr:[-1,.12,.3],l:[.24,.92,.24],r:[-.24,.92,.24],pl:[1,-.3,-.4],pr:[-1,-.3,-.4],wl:[-120,0],wr:[-120,0]}]],(p,u,t)=>{breathe(p,t,1.4);p.hd[0]=6;}],
    offer:[2.6,{once:1,mask:1},[[0,{}],[.3,{r:[-.10,1.10,.42],pr:[-1,-.7,-.4],wr:[-110,0],sp:[8,4,0],hd:[2,0,0]}],[.7,{r:[-.10,1.10,.42],sp:[8,4,0],hd:[-2,0,4]}],[1,{}]]],
    doorpull:[1.1,{once:1},[[0,{}],[.32,{r:[-.14,1.00,.40],pr:[-1,-.3,-.5],sp:[7,8,0],hd:[8,0,0]}],[.62,{r:[-.32,1.00,.12],sp:[-3,-16,0],h:[0,.88,-.05]}],[1,{}]]],
  };
  function pick(o,...no){return Object.fromEntries(Object.entries(o).filter(([k])=>!no.includes(k)));}

  /* Interpolation des poses clés : chaque réglage absent garde celui de la pose de départ du mouvement. */
  function params(def,u){
    const [,o,K]=def,base={};for(const k of KEYS)base[k]=(K[0]?.[1][k]||STAND[k]);if(K.length<2)return Object.fromEntries(KEYS.map(k=>[k,base[k].slice()]));
    const at=i=>K[(i+K.length)%K.length],n=K.length,loop=!o.once;let i=0;while(i<n-1&&K[i+1][0]<=u)i++;
    const last=i===n-1,j=last?(loop?0:i):i+1,t0=K[i][0],t1=last?1:K[j][0],f=last&&!loop?0:clamp((u-t0)/Math.max(1e-6,t1-t0),0,1),e=smooth(f),out={};
    for(const k of KEYS){const a=at(i)[1][k]||(o.once?STAND[k]:base[k]),b=at(j)[1][k]||(o.once?STAND[k]:base[k]);out[k]=a.map((v,q)=>v*(1-e)+b[q]*e);}
    return out;
  }
  function pose(rig,name,u){const d=LIB[name],p=params(d,clamp(u,0,1));d[3]?.(p,u,u*d[0]);return solve(ready(rig),p);}
  /* Matrices de liaison du squelette, une fois par squelette. */
  function ready(rig){if(!rig.bind){const I=rig.inverse,B=[];for(let j=0;j<JOINTS;j++)B.push(inv(Array.from(I.slice(j*12,j*12+12))));Object.defineProperty(rig,'bind',{value:B});}return rig;}
  /* Clip au format partagé : quaternions locaux et translation du bassin rapportée à sa hauteur. */
  function bake(rig,name){
    const d=LIB[name],n=Math.max(3,Math.round(d[0]*FPS)+1),q=new Int16Array(n*JOINTS*4),p=new Float32Array(n*3),R=ready(rig);
    for(let i=0;i<n;i++){const W=pose(R,name,!d[1].once&&i===n-1?0:i/(n-1));for(let j=0;j<JOINTS;j++){const a=R.parents[j],Q=quat(a<0?W[j]:mul(inv(W[a]),W[j]));for(let k=0;k<4;k++)q[(i*JOINTS+j)*4+k]=Math.round(Q[k]*32767);}const h=P(W[0]);for(let k=0;k<3;k++)p[i*3+k]=h[k]/R.hipHeight;}
    return {frames:n,fps:(n-1)/d[0],q,p,...d[1],own:1};
  }
  /* Clips calculés à la demande : `clips` devient un dictionnaire qui complète les clips importés. */
  function extend(clips,rig){const out={...clips};for(const name of Object.keys(LIB)){let c;Object.defineProperty(out,name,{enumerable:true,configurable:true,get:()=>c??=bake(rig,name)});}return out;}
  const API=Object.freeze({version:'0.79.0',NAMES:Object.freeze(Object.keys(LIB)),info:n=>LIB[n]&&{seconds:LIB[n][0],...LIB[n][1]},STAND,solve:(rig,p)=>solve(ready(rig),{...STAND,...p}),pose,bake,extend});
  root.__SOMA_CITY79_MOVES__=API;if(node)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
