/* SOMA v79 — accessoires portés, construits par le jeu et ajustés aux mesures de chaque visage, coiffure et corps.
 * Module pur : reçoit un modèle lu par venue-engine, rend des maillages attachés à un seul os. Aucun téléchargement. */
(function(root){
  'use strict';
  const TAU=Math.PI*2,sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);},mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  /* Mesures (mètres) au repos, relatives à l'os de tête pour le visage et la coiffure. */
  function measure(m){
    const D=m.data,I=D.inverse,at=j=>{const o=j*12;return [0,1,2].map(c=>-(I[o+c]*I[o+3]+I[o+4+c]*I[o+7]+I[o+8+c]*I[o+11]));},P=i=>[0,1,2].map(k=>m.boxO[k]+D.pos[i*4+k]/65535*m.boxS[k]),J=n=>m.joints.indexOf(n),head=at(m.head);
    const verts=([s,n])=>[...new Set(D.index.subarray(s,s+n))].map(P),[body,face,hair]=m.parts[0].map(verts),rel=v=>sub(v,head),F=face.map(rel),H=hair.map(rel),C=verts(m.cap).map(rel);
    const nose=F.filter(v=>Math.abs(v[0])<.015&&v[1]>.03&&v[1]<.1).reduce((a,b)=>b[2]>a[2]?b:a,[0,0,-9]),eye=nose[1]+.032,ring=H.concat(C).filter(v=>v[1]>eye-.02&&v[1]<eye+.05),top=Math.max(...H.concat(C).filter(v=>Math.abs(v[0])<.04&&v[2]>-.06&&v[2]<.06).map(v=>v[1]));
    const skull=Math.max(...C.map(v=>Math.abs(v[0]))),side=Math.max(skull,...ring.filter(v=>Math.abs(v[2])<.04).map(v=>Math.abs(v[0])));
    const front=(x,y,r=.018)=>H.concat(C,F).filter(v=>Math.hypot(v[0]-x,v[1]-y)<r).reduce((a,v)=>Math.max(a,v[2]),-9);
    const arm=j=>{const o=[];for(const i of new Set(D.index.subarray(m.parts[0][0][0],m.parts[0][0][0]+m.parts[0][0][1]))){let w=0,q=0;for(let k=0;k<4;k++)if(D.weights[i*4+k]>w){w=D.weights[i*4+k];q=D.joints[i*4+k];}if(q===j)o.push(P(i));}return o;};
    const wrist=s=>{const own=arm(J(s+'ForeArm')),a=at(J(s+'ForeArm')),b=at(J(s+'Hand')),d=unit(sub(b,a)),l=Math.hypot(...sub(b,a));const R=[];for(const v of own){const q=sub(v,a),t=(q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/l;if(t>.8&&t<.9)R.push(Math.hypot(...sub(q,d.map(k=>k*t*l))));}R.sort((a,b)=>a-b);const r=Math.max(.02,R[Math.floor(R.length*.9)]||.03);return {at:mix(a,b,.85),dir:d,r:Math.min(r,.075),joint:J(s+'ForeArm')};};
    const sp=at(J('Spine')),back=body.filter(v=>Math.abs(v[0])<.09&&Math.abs(v[1]-sp[1]+.02)<.12).reduce((a,v)=>Math.min(a,v[2]),0);
    return {head,headJoint:m.head,nose,eye,top,skull,side,front,wrists:[wrist('Left'),wrist('Right')],spine:{joint:J('Spine'),at:sp,back}};
  }
  /* ---- petites formes ---- */
  function Shape(){const p=[],n=[],s=[],j=[],idx=[];
    const quadGrid=(U,V,f,slot,joint)=>{const o=p.length/3;for(let a=0;a<=U;a++)for(let b=0;b<=V;b++){const q=f(a/U,b/V),e=1e-3,du=sub(f(a/U+e,b/V),f(a/U-e,b/V)),dv=sub(f(a/U,b/V+e),f(a/U,b/V-e));p.push(...q);n.push(...unit(cross(du,dv)));s.push(slot);j.push(joint);}
      for(let a=0;a<U;a++)for(let b=0;b<V;b++){const q=o+a*(V+1)+b;idx.push(q,q+V+1,q+1,q+1,q+V+1,q+V+2);}};
    return {p,n,s,j,idx,quadGrid,
      ball(c,r,slot,joint,U=10,V=6){const R=Array.isArray(r)?r:[r,r,r];quadGrid(U,V,(a,b)=>{const t=a*TAU,q=.001+b*(Math.PI-.002);return [c[0]+R[0]*Math.sin(q)*Math.cos(t),c[1]+R[1]*Math.cos(q),c[2]+R[2]*Math.sin(q)*Math.sin(t)];},slot,joint);},
      tube(path,r,slot,joint,N=24,V=6,flat=1){quadGrid(N,V,(a,b)=>{const c=path(a),d=unit(sub(path(a+1e-3),path(a-1e-3))),u=unit(cross(Math.abs(d[1])>.9?[1,0,0]:[0,1,0],d)),w=cross(d,u),t=b*TAU;return c.map((v,k)=>v+r*(Math.cos(t)*u[k]*flat+Math.sin(t)*w[k]));},slot,joint);},
      sheet(f,slot,joint,U=14,V=6){quadGrid(U,V,f,slot,joint);}};}
  const KINDS=Object.freeze({
    /* id : emplacement et tracé. m = mesures du visage ; h = de la coiffure (même repère) ; b = du corps. */
    lunettes:{slot:'visage',label:'lunettes rondes',on:'face',draw(S,m,h,b,J){const z=m.nose[2]-.006,x=.033,r=.0235,w=m.skull+.003;for(const k of [-1,1]){S.tube(t=>[k*x+Math.cos(t*TAU)*r,m.eye-.002+Math.sin(t*TAU)*r,z-.004-Math.abs(Math.cos(t*TAU)*r+x)*.12],.0018,1,J,28,6);S.tube(t=>mix([k*(x+r),m.eye+.002,z-.012],[k*w,m.eye+.004,-.005],t),.0016,1,J,4,5);}S.tube(t=>[(t-.5)*(2*(x-r)),m.eye+.002+Math.sin(t*Math.PI)*.004,z-.004],.0017,1,J,6,5);}},
    visiere:{slot:'visage',label:'visière lumineuse',on:'face',glow:.9,draw(S,m,h,b,J){const w=m.skull+.006,z=m.nose[2]+.002,f=(t,v)=>{const a=(t-.5)*Math.PI*.98;return [Math.sin(a)*w,m.eye+.012-v*(.03-.012*Math.abs(Math.sin(a))),-.004+(z+.004)*Math.cos(a)];};S.sheet(f,0,J,22,2);for(const v of [0,1])S.tube(t=>f(t,v),.0016,1,J,22,5);}},
    masque:{slot:'bouche',label:'masque de tissu',on:'face',draw(S,m,h,b,J){const y0=m.nose[1]-.004,y1=m.nose[1]-.078,w=m.skull-.004,f=(t,v)=>{const a=(t-.5)*Math.PI*.86,bulge=1-(v*v)*.22;return [Math.sin(a)*w*(1-.14*v),y0+(y1-y0)*v-Math.abs(Math.sin(a))*.004*(1-v),(m.nose[2]+.007)*Math.cos(a)*bulge];};S.sheet(f,0,J,20,8);S.tube(t=>f(t,0),.0016,1,J,20,5);S.tube(t=>f(t,1),.0016,1,J,20,5);for(const k of [0,1])S.tube(t=>mix(f(k,.15),[(k?1:-1)*(m.skull+.002),m.eye-.01,-.008],t),.0012,1,J,4,4);}},
    casque:{slot:'tete',label:'casque audio',on:'face',glow:.1,draw(S,m,h,b,J){const w=Math.max(m.skull,h.side)+.012,y=m.eye-.012,t0=Math.max(h.top,m.top)+.012;S.tube(t=>{const a=t*Math.PI;return [Math.cos(a)*w,y+.03+Math.sin(a)*(t0-y-.03),-.006];},.0075,0,J,24,8,1.5);for(const k of [-1,1]){S.ball([k*(w-.004),y,-.006],[.02,.037,.034],2,J,14,8);S.ball([k*(w+.009),y,-.006],[.013,.029,.027],0,J,14,8);S.tube(t=>[k*(w+.021),y+Math.sin(t*TAU)*.014,-.006+Math.cos(t*TAU)*.014],.002,1,J,16,5);}}},
    barrettes:{slot:'cheveux',label:'barrettes assorties',on:'hair',draw(S,m,h,b,J){for(const [x,y,k] of [[.05,.052,0],[.066,.034,1],[-.058,.048,1]]){const z=h.front(x,m.eye+y);if(z<-1)continue;const c=[x,m.eye+y,z+.004];if(k)for(let i=0;i<5;i++){const a=i/5*TAU+1.57;S.ball([c[0]+Math.cos(a)*.0075,c[1]+Math.sin(a)*.0075,c[2]],[.0055,.0055,.004],i%2?0:1,J,7,4);}else{S.ball([c[0]-.005,c[1]+.003,c[2]],[.0075,.0075,.004],0,J,8,5);S.ball([c[0]+.005,c[1]+.003,c[2]],[.0075,.0075,.004],0,J,8,5);S.ball([c[0],c[1]-.005,c[2]],[.008,.009,.004],0,J,8,5);}}}},
    noeud:{slot:'tete',label:'nœud de tête',on:'hair',draw(S,m,h,b,J){const c=[.045,h.top-.004,.0];for(const k of [-1,1]){S.sheet((t,v)=>{const a=v*TAU;return [c[0]+k*(.006+t*.052),c[1]+.012+Math.sin(a)*(.007+.021*t)+t*.008,c[2]+Math.cos(a)*(.007+.009*Math.sin(t*Math.PI))];},0,J,8,12);S.ball([c[0]+k*.058,c[1]+.02,c[2]],[.004,.0275,.0075],1,J,8,6);}S.ball([c[0],c[1]+.012,c[2]],[.0105,.0125,.0125],1,J,9,6);}},
    sac:{slot:'dos',label:'mini-sac à dos',on:'body',draw(S,m,h,b,J){const c=[0,b.spine.at[1]-.03,b.spine.back-.048],box=(o,r,s)=>S.sheet((t,v)=>{const a=t*TAU,q=.02+v*(Math.PI-.04),pw=(k,e=.38)=>Math.sign(k)*Math.abs(k)**e;return [o[0]+r[0]*pw(Math.cos(a))*pw(Math.sin(q),.3),o[1]+r[1]*pw(Math.cos(q)),o[2]-r[2]*pw(Math.sin(a))*pw(Math.sin(q),.3)];},s,b.spine.joint,28,12);box(c,[.105,.125,.05],0);box([0,c[1]-.045,c[2]-.05],[.075,.055,.018],1);S.tube(t=>[(t-.5)*.07,c[1]+.122+Math.sin(t*Math.PI)*.03,c[2]],.006,2,b.spine.joint,10,6);S.ball([.05,c[1]+.01,c[2]-.052],[.012,.012,.006],2,b.spine.joint,10,6);}},
    bracelets:{slot:'poignets',label:'bracelets lumineux',on:'body',glow:1.1,draw(S,m,h,b){for(const w of b.wrists){const u=unit(cross([0,0,1],w.dir)),v=cross(w.dir,u);for(const [o,s] of [[0,0],[.013,1]])S.tube(t=>w.at.map((c,k)=>c+w.dir[k]*o+(w.r+.006)*(Math.cos(t*TAU)*u[k]+Math.sin(t*TAU)*v[k])),.0042,s,w.joint,22,6);}}}
  });
  /* Un maillage prêt à charger. Couleurs : trois cases d'une petite palette. Les points sont dans la pose de repos du modèle porteur. */
  function build(kind,face,hair,body){
    const K=KINDS[kind],S=Shape(),owner=K.on==='body'?body:face;K.draw(S,face,hair,body,face.headJoint);const off=K.on==='body'?[0,0,0]:owner.head,N=S.p.length/3,lo=[9,9,9],hi=[-9,-9,-9];
    for(let i=0;i<N;i++)for(let k=0;k<3;k++){const v=S.p[i*3+k]+=off[k];lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v);}
    const size=lo.map((v,k)=>Math.max(1e-4,hi[k]-v)),pos=new Uint16Array(N*4),nrm=new Int8Array(N*4),uv=new Uint16Array(N*2),joints=new Uint8Array(N*4),weights=new Uint8Array(N*4);
    for(let i=0;i<N;i++){for(let k=0;k<3;k++){pos[i*4+k]=Math.round((S.p[i*3+k]-lo[k])/size[k]*65535);nrm[i*4+k]=Math.round(S.n[i*3+k]*127);}uv[i*2]=Math.round((S.s[i]+.5)/4*65535);uv[i*2+1]=32768;joints[i*4]=S.j[i];weights[i*4]=255;}
    return {data:{pos,nrm,uv,joints,weights,index:new Uint16Array(S.idx)},lods:[[0,S.idx.length]],boxO:lo,boxS:size};
  }
  const API=Object.freeze({version:'0.79.0',KINDS,measure,build});
  root.__SOMA_VENUE79_WEAR__=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
