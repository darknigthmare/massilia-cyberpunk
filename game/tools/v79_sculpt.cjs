'use strict';
/* Sculpture locale et déterministe des modèles de la ville (aucune génération par IA, aucun service).
 * Volumes décrits par champs de distance, maillés par « dual contouring » (arêtes vives conservées), normales par coin,
 * occlusion précalculée, niveaux de détail, puis fichier binaire .s79 compact lu par city-models.js.
 * Dépendance de développement pour les niveaux de détail : meshoptimizer (npm, MIT), jamais livrée avec le jeu.
 * Usage : NODE_PATH=<node_modules> node tools/v79_sculpt.cjs [people|vehicles|creatures|weapons|beasts …] [--only=nom,…] [--out=dossier] */
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,hyp=Math.hypot;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],lerp3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
/* ---------------- champs : {d(x,y,z), b:[x0,y0,z0,x1,y1,z1]} ---------------- */
const F=(d,b)=>({d,b}),grow=(b,r)=>[b[0]-r,b[1]-r,b[2]-r,b[3]+r,b[4]+r,b[5]+r],union=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.min(a[2],b[2]),Math.max(a[3],b[3]),Math.max(a[4],b[4]),Math.max(a[5],b[5])];
const sphere=(c,r)=>F((x,y,z)=>hyp(x-c[0],y-c[1],z-c[2])-r,[c[0]-r,c[1]-r,c[2]-r,c[0]+r,c[1]+r,c[2]+r]);
const ball=(c,r)=>{const [a,b,e]=r;return F((x,y,z)=>{x-=c[0];y-=c[1];z-=c[2];const k=hyp(x/a,y/b,z/e),g=hyp(x/(a*a),y/(b*b),z/(e*e));return g<1e-9?-Math.min(a,b,e):k*(k-1)/g;},[c[0]-a,c[1]-b,c[2]-e,c[0]+a,c[1]+b,c[2]+e]);};
/* Cône arrondi de a (rayon ra) à b (rayon rb) ; `flat` écrase selon z (avant-arrière) autour de l'axe. */
const cone=(a,b,ra,rb=ra)=>{const v=sub(b,a),L=dot(v,v)||1e-9;return F((x,y,z)=>{const t=clamp(((x-a[0])*v[0]+(y-a[1])*v[1]+(z-a[2])*v[2])/L,0,1);return hyp(x-a[0]-v[0]*t,y-a[1]-v[1]*t,z-a[2]-v[2]*t)-mix(ra,rb,t);},grow([Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.min(a[2],b[2]),Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.max(a[2],b[2])],Math.max(ra,rb)));};
const chain=(p,r)=>smooth(.001,...p.slice(1).map((q,i)=>cone(p[i],q,r[i],r[i+1])));
const box=(c,h,r=.01)=>F((x,y,z)=>{const a=Math.abs(x-c[0])-h[0]+r,b=Math.abs(y-c[1])-h[1]+r,e=Math.abs(z-c[2])-h[2]+r;return hyp(Math.max(a,0),Math.max(b,0),Math.max(e,0))+Math.min(Math.max(a,b,e),0)-r;},[c[0]-h[0],c[1]-h[1],c[2]-h[2],c[0]+h[0],c[1]+h[1],c[2]+h[2]]);
const AX={x:[1,2,0],y:[0,2,1],z:[0,1,2]};
const cyl=(c,axis,r,h,e=.005)=>{const [i,j,k]=AX[axis],q=[0,0,0];const b=[...c.map((v,n)=>v-(n===k?h:r)),...c.map((v,n)=>v+(n===k?h:r))];return F((x,y,z)=>{q[0]=x-c[0];q[1]=y-c[1];q[2]=z-c[2];const a=hyp(q[i],q[j])-r+e,s=Math.abs(q[k])-h+e;return hyp(Math.max(a,0),Math.max(s,0))+Math.min(Math.max(a,s),0)-e;},b);};
const torus=(c,axis,R,r,sq=1)=>{const [i,j,k]=AX[axis],q=[0,0,0],b=[...c.map((v,n)=>v-(n===k?r*sq:R+r)),...c.map((v,n)=>v+(n===k?r*sq:R+r))];return F((x,y,z)=>{q[0]=x-c[0];q[1]=y-c[1];q[2]=z-c[2];return hyp(hyp(q[i],q[j])-R,q[k]/sq)-r;},b);};
/* Polygone (z,y) extrudé en x sur ±w(y,z) ; coins arrondis de r. Sert aux profils de carrosserie. */
/* Les profils galbés (nombreux segments) sont tabulés au pas de 5 mm, puis interpolés. */
function poly2(P){const f=exact2(P);if(P.length<17)return f;const h=.005,m=.12,u0=Math.min(...P.map(p=>p[0]))-m,v0=Math.min(...P.map(p=>p[1]))-m,nu=Math.ceil((Math.max(...P.map(p=>p[0]))+m-u0)/h)+2,nv=Math.ceil((Math.max(...P.map(p=>p[1]))+m-v0)/h)+2,T=new Float32Array(nu*nv).fill(NaN),at=(i,j)=>{const k=j*nu+i,t=T[k];return t===t?t:T[k]=f(u0+i*h,v0+j*h);};
  return (u,v)=>{const x=(u-u0)/h,y=(v-v0)/h;if(x<0||y<0||x>=nu-1||y>=nv-1)return f(u,v);const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;};}
function exact2(P){const n=P.length;return (u,v)=>{let d=1e9,s=1;for(let i=0,j=n-1;i<n;j=i++){const ex=P[j][0]-P[i][0],ey=P[j][1]-P[i][1],wx=u-P[i][0],wy=v-P[i][1],t=clamp((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1),bx=wx-ex*t,by=wy-ey*t;d=Math.min(d,bx*bx+by*by);const a=v>=P[i][1],b=v<P[j][1],c=ex*wy>ey*wx;if(a&&b&&c||!a&&!b&&!c)s=-s;}return s*Math.sqrt(d);};}
/* Courbe de Catmull-Rom échantillonnée, pour des profils galbés. Un point [z,y,1] est un angle vif. */
function curve(P,step=6){const n=P.length,out=[];for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],d=P[(i+2)%n],A=b[2]?b:a,D=c[2]?c:d;for(let k=0;k<step;k++){const t=k/step,t2=t*t,t3=t2*t;out.push([0,1].map(q=>.5*(2*b[q]+(c[q]-A[q])*t+(2*A[q]-5*b[q]+4*c[q]-D[q])*t2+(3*b[q]-A[q]-3*c[q]+D[q])*t3)));}}return out;}
const extrude=(P,half,r=.02,plane='zy')=>{const f=poly2(P),us=P.map(p=>p[0]),vs=P.map(p=>p[1]),W=typeof half==='function'?half:()=>half,m=typeof half==='function'?half.max:half,u0=Math.min(...us),u1=Math.max(...us),v0=Math.min(...vs),v1=Math.max(...vs);
  const d=(x,y,z,u,v)=>{const a=f(u,v)+r,b=Math.abs(x)-W(u,v)+r;return hyp(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-r;};
  return plane==='zy'?F((x,y,z)=>d(x,y,z,z,y),[-m,v0,u0,m,v1,u1]):plane==='xy'?F((x,y,z)=>d(z,0,0,x,y),[u0,v0,-m,u1,v1,m]):F((x,y,z)=>d(y,0,0,x,z),[u0,-m,v0,u1,m,v1]);};
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
function smooth(k,...s){s=s.flat();return F((x,y,z)=>{let d=s[0].d(x,y,z);for(let i=1;i<s.length;i++)d=smin(d,s[i].d(x,y,z),k);return d;},grow(s.map(q=>q.b).reduce(union),k*.3));}
const any=(...s)=>{s=s.flat();return F((x,y,z)=>{let d=1e9;for(const q of s)d=Math.min(d,q.d(x,y,z));return d;},s.map(q=>q.b).reduce(union));};
const cut=(a,b,k=0)=>F(k?(x,y,z)=>-smin(-a.d(x,y,z),b.d(x,y,z),k):(x,y,z)=>Math.max(a.d(x,y,z),-b.d(x,y,z)),a.b);
const both=(a,b,k=0)=>F(k?(x,y,z)=>-smin(-a.d(x,y,z),-b.d(x,y,z),k):(x,y,z)=>Math.max(a.d(x,y,z),b.d(x,y,z)),[0,1,2].map(i=>Math.max(a.b[i],b.b[i])).concat([3,4,5].map(i=>Math.min(a.b[i],b.b[i]))));
const off=(a,r)=>F((x,y,z)=>a.d(x,y,z)-r,grow(a.b,r)),shell=(a,t)=>F((x,y,z)=>Math.abs(a.d(x,y,z))-t,grow(a.b,t));
const half=(axis,at,sign=1)=>F((x,y,z)=>sign*((axis===0?x:axis===1?y:z)-at),[-1e3,-1e3,-1e3,1e3,1e3,1e3]); // garde le côté où sign·(p−at) < 0
const sym=a=>F((x,y,z)=>a.d(Math.abs(x),y,z),[-a.b[3],a.b[1],a.b[2],a.b[3],a.b[4],a.b[5]]);
const warp=(a,f,b)=>F((x,y,z)=>{const p=f(x,y,z);return a.d(p[0],p[1],p[2]);},b||grow(a.b,.05));
/* Rotation (rad) autour d'un point, axe x, y ou z. */
const spin=(a,axis,t,c=[0,0,0])=>{const [i,j]=axis==='x'?[1,2]:axis==='y'?[2,0]:[0,1],C=Math.cos(t),S=Math.sin(t),q=[0,0,0],bs=[];for(let k=0;k<8;k++){const p=[a.b[k&1?3:0],a.b[k&2?4:1],a.b[k&4?5:2]],u=p[i]-c[i],v=p[j]-c[j];p[i]=c[i]+C*u-S*v;p[j]=c[j]+S*u+C*v;bs.push([...p,...p]);}
  return F((x,y,z)=>{q[0]=x;q[1]=y;q[2]=z;const u=q[i]-c[i],v=q[j]-c[j];q[i]=c[i]+C*u+S*v;q[j]=c[j]-S*u+C*v;return a.d(q[0],q[1],q[2]);},bs.reduce(union));};
const move=(a,t)=>F((x,y,z)=>a.d(x-t[0],y-t[1],z-t[2]),[a.b[0]+t[0],a.b[1]+t[1],a.b[2]+t[2],a.b[3]+t[0],a.b[4]+t[1],a.b[5]+t[2]]);
const bump=(a,f)=>F((x,y,z)=>a.d(x,y,z)-f(x,y,z),grow(a.b,.03));

/* ---------------- maillage ---------------- */
/* parts : [{f, s:matière, j:os}] ; la surface est leur union. */
function meshParts(parts,h,{pad=2}={}){
  const B=parts.map(p=>p.f.b).reduce(union),n=[0,1,2].map(i=>Math.ceil((B[3+i]-B[i])/h)+pad*2+1),o=[0,1,2].map(i=>B[i]-pad*h+h*.137),NX=n[0],NY=n[1],NZ=n[2],at=(i,j,k)=>(k*NY+j)*NX+i;
  let who=0;const D=(x,y,z)=>{let d=1e9;for(let i=0;i<parts.length;i++){const b=parts[i].f.b,dx=Math.max(b[0]-x,0,x-b[3]),dy=Math.max(b[1]-y,0,y-b[4]),dz=Math.max(b[2]-z,0,z-b[5]);if(dx*dx+dy*dy+dz*dz>=(d>0?d*d:0)&&(dx||dy||dz))continue;const v=parts[i].f.d(x,y,z);if(v<d){d=v;who=i;}}return d;};
  const G=new Float32Array(NX*NY*NZ).fill(NaN),val=(i,j,k)=>{const q=at(i,j,k);let v=G[q];if(v!==v)v=G[q]=D(o[0]+i*h,o[1]+j*h,o[2]+k*h);return v;};
  const grad=(x,y,z,e=h*.3)=>{const g=[D(x+e,y,z)-D(x-e,y,z),D(x,y+e,z)-D(x,y-e,z),D(x,y,z+e)-D(x,y,z-e)],l=hyp(...g)||1;return [g[0]/l,g[1]/l,g[2]/l];};
  const cellV=new Int32Array(NX*NY*NZ).fill(-1),V=[],faces=[],S=6,R=h*S*Math.sqrt(3)/2*1.7;
  const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],C=(i,b)=>i+(b?1:0),live=[];
  for(let K=0;K<NZ-1;K+=S)for(let J=0;J<NY-1;J+=S)for(let I=0;I<NX-1;I+=S){if(Math.abs(D(o[0]+(I+S/2)*h,o[1]+(J+S/2)*h,o[2]+(K+S/2)*h))>R)continue;
    for(let k=K;k<Math.min(K+S,NZ-1);k++)for(let j=J;j<Math.min(J+S,NY-1);j++)for(let i=I;i<Math.min(I+S,NX-1);i++){
      const c=[];let m=0;for(let q=0;q<8;q++){c[q]=val(C(i,q&1),C(j,q&2),C(k,q&4));if(c[q]<0)m|=1<<q;}if(!m||m===255)continue;
      const A=[0,0,0,0,0,0],r=[0,0,0],mp=[0,0,0];let cnt=0;const pts=[];
      for(const [a,b] of E){if((c[a]<0)===(c[b]<0))continue;const p=q=>[o[0]+C(i,q&1)*h,o[1]+C(j,q&2)*h,o[2]+C(k,q&4)*h],P=p(a),Q=p(b);let lo=0,hi=1,fl=c[a],t=c[a]/(c[a]-c[b]);for(let z=0;z<3;z++){const x=lerp3(P,Q,t),v=D(...x);if((v<0)===(fl<0)){lo=t;}else hi=t;const nt=z<2?(lo+hi)/2:t;t=z===0?clamp(t+(v<0===(fl<0)?1:-1)*Math.abs(v)/h,lo,hi):nt;}const X=lerp3(P,Q,t);pts.push([X,grad(...X)]);mp[0]+=X[0];mp[1]+=X[1];mp[2]+=X[2];cnt++;}
      for(let q=0;q<3;q++)mp[q]/=cnt;for(const [X,N] of pts){const e=dot(N,sub(X,mp));A[0]+=N[0]*N[0];A[1]+=N[0]*N[1];A[2]+=N[0]*N[2];A[3]+=N[1]*N[1];A[4]+=N[1]*N[2];A[5]+=N[2]*N[2];r[0]+=N[0]*e;r[1]+=N[1]*e;r[2]+=N[2]*e;}
      const L=.06*cnt;const a=A[0]+L,b=A[1],d=A[2],e=A[3]+L,f=A[4],g=A[5]+L,c0=e*g-f*f,c1=d*f-b*g,c2=b*f-d*e,det=a*c0+b*c1+d*c2;let x=[0,0,0];if(Math.abs(det)>1e-12)x=[(c0*r[0]+c1*r[1]+c2*r[2])/det,(c1*r[0]+(a*g-d*d)*r[1]+(b*d-a*f)*r[2])/det,(c2*r[0]+(b*d-a*f)*r[1]+(a*e-b*b)*r[2])/det];
      const lo=[o[0]+i*h,o[1]+j*h,o[2]+k*h];const p=[0,1,2].map(q=>clamp(mp[q]+x[q],lo[q]-h*.05,lo[q]+h*1.05));cellV[at(i,j,k)]=V.length;V.push(p);live.push([i,j,k]);}}
  const quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;const q=flip?[a,d,c,b]:[a,b,c,d],l=(i,j)=>{const e=sub(V[i],V[j]);return dot(e,e);};if(l(q[0],q[2])<=l(q[1],q[3]))faces.push([q[0],q[1],q[2]],[q[0],q[2],q[3]]);else faces.push([q[0],q[1],q[3]],[q[1],q[2],q[3]]);};
  for(const [i,j,k] of live){const s=val(i,j,k)<0,q=(a,b,c)=>cellV[at(a,b,c)];
    if(j&&k&&(val(i+1,j,k)<0)!==s)quad(q(i,j-1,k-1),q(i,j,k-1),q(i,j,k),q(i,j-1,k),!s);
    if(i&&k&&(val(i,j+1,k)<0)!==s)quad(q(i-1,j,k-1),q(i-1,j,k),q(i,j,k),q(i,j,k-1),!s);
    if(i&&j&&(val(i,j,k+1)<0)!==s)quad(q(i-1,j-1,k),q(i,j-1,k),q(i,j,k),q(i-1,j,k),!s);}
  // Limites de matière : chaque sommet du bord glisse sur la surface jusqu'au changement de matière, cherché par dichotomie vers les faces d'en face.
  const mat=p=>{D(...p);return parts[who].s;},onto=p=>{for(let i=0;i<2;i++){const d=D(...p),n=grad(...p);p=p.map((x,q)=>x-n[q]*d);}return p;},mid=f=>[0,1,2].map(q=>(V[f[0]][q]+V[f[1]][q]+V[f[2]][q])/3),C3=faces.map(mid),face=C3.map(g=>{D(...g);return who;}),rim=new Map();
  faces.forEach((f,i)=>{for(const v of f){const e=rim.get(v);if(e)e.push(i);else rim.set(v,[i]);}});const moved=new Map();
  for(const [v,fs] of rim){const s0=parts[face[fs[0]]].s;if(fs.every(i=>parts[face[i]].s===s0))continue;const p0=V[v],here=mat(p0),far=fs.filter(i=>parts[face[i]].s!==here);if(!far.length)continue;
    const g=[0,1,2].map(q=>far.reduce((t,i)=>t+C3[i][q],0)/far.length-p0[q]),l=hyp(...g);if(l<1e-9)continue;const go=t=>onto(p0.map((x,q)=>x+g[q]/l*t));let lo=0,hi=0;for(let t=.2;t<=1.21;t+=.2)if(mat(go(t*h))!==here){hi=t*h;break;}else lo=t*h;if(!hi)continue;for(let i=0;i<7;i++){const t=(lo+hi)/2;if(mat(go(t))===here)lo=t;else hi=t;}
    const p=go((lo+hi)/2);if(p.every(Number.isFinite)&&hyp(...sub(p,p0))<h*1.5)moved.set(v,p);}
  for(const [v,p] of moved)V[v]=p;
  // Coins : une normale par face, regroupées si voisines ; matière lue au centre de la face.
  const groups=new Map(),out={p:[],n:[],s:[],j:[],idx:[]};
  let nf=0;for(const f of faces){const [a,b,c]=f.map(i=>V[i]),g=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,(a[2]+b[2]+c[2])/3];const w=face[nf++],P=parts[w],key=P.s*64+(P.j||0);const u=sub(b,a),v=sub(c,a),fn=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],fl=hyp(...fn);if(fl<1e-12)continue;
    for(const i of f){const p=V[i],m=lerp3(p,g,.22),N=grad(...m,h*.3);if(dot(N,fn)<0&&fl>1e-7){for(let q=0;q<3;q++)N[q]=fn[q]/fl;}let list=groups.get(i);if(!list)groups.set(i,list=[]);let e=list.find(e=>e.key===key&&dot(e.n0,N)>.8);if(!e){e={key,n0:N,sum:[0,0,0],id:out.p.length/3};list.push(e);out.p.push(...p);out.n.push(0,0,0);out.s.push(P.s);out.j.push(P.j||0);}
      for(let q=0;q<3;q++)out.n[e.id*3+q]+=N[q];out.idx.push(e.id);}}
  for(let i=0;i<out.n.length;i+=3){const l=hyp(out.n[i],out.n[i+1],out.n[i+2])||1;out.n[i]/=l;out.n[i+1]/=l;out.n[i+2]/=l;}
  return {...out,D};
}
/* Occlusion : part du ciel cachée par le modèle lui-même, dans un cône autour de la normale. */
function occlusion(m,D,{reach=.12,ground=null}={}){const o=[],G=[[0,0],[.75,0],[-.75,0],[0,.75],[0,-.75]];for(let i=0;i<m.p.length;i+=3){const n=[m.n[i],m.n[i+1],m.n[i+2]],u=Math.abs(n[1])<.9?[n[2],0,-n[0]]:[1,0,0],l=hyp(...u)||1,t=u.map(v=>v/l),b=[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]];let s=0,w=0;
    for(const [a,c] of G)for(const k of [.12,.35,1]){const d=[0,1,2].map(q=>n[q]+t[q]*a+b[q]*c),L=hyp(...d),r=reach*k,v=D(...[0,1,2].map(q=>m.p[i+q]+d[q]/L*r+n[q]*reach*.02)),e=1/(1+k);s+=e*clamp(1-Math.max(v,0)/r,0,1);w+=e;}
    let v=1-s/w*.92;if(ground!==null)v*=mix(.35,1,clamp((m.p[i+1]-ground)/.55+Math.max(n[1],0)*.6,0,1));o.push(clamp(v,.06,1));}return o;}

/* ---------------- niveaux de détail et écriture ---------------- */
const MO=require('meshoptimizer');
function finish(name,parts,h,o={}){const m=meshParts(parts,h);return pack(name,m,occlusion(m,m.D,{reach:o.reach??.12,ground:o.ground??null}),o);}
/* Mèches de cheveux : morceaux séparés de moins de 200 triangles. Rend une fonction qui n'en garde qu'une part, les plus longues d'abord. */
function strandFilter(P,idx){const n=P.length/3,f=new Int32Array(n).map((_,i)=>i),root=i=>{while(f[i]!==i)i=f[i]=f[f[i]];return i;},at=new Map();for(let i=0;i<n;i++){const k=P[i*3]+','+P[i*3+1]+','+P[i*3+2],j=at.get(k);if(j===undefined)at.set(k,i);else f[root(i)]=root(j);}
  for(let i=0;i<idx.length;i+=3){f[root(idx[i+1])]=root(idx[i]);f[root(idx[i+2])]=root(idx[i]);}const C=new Map();for(let i=0;i<idx.length;i+=3){const r=root(idx[i]),c=C.get(r)||C.set(r,{t:0,lo:[9,9,9],hi:[-9,-9,-9]}).get(r);c.t++;for(let q=0;q<3;q++){c.lo[q]=Math.min(c.lo[q],P[idx[i]*3+q]);c.hi[q]=Math.max(c.hi[q],P[idx[i]*3+q]);}}
  const list=[...C].filter(([,c])=>c.t<200).map(([r,c],i)=>({r,k:((i*.618034)%1)*.6+.4*(1-Math.min(1,Math.hypot(...c.hi.map((v,q)=>v-c.lo[q]))/.08))})).sort((a,b)=>a.k-b.k),rank=new Map(list.map((c,i)=>[c.r,i/list.length]));return (from,part)=>from.filter((_,i)=>(rank.get(root(from[i-i%3]))??-1)<part);}
/* m : positions, normales, matières, os et indices ; `lods` : parts de `tris` ; `strands` : part des mèches gardées à chaque niveau. */
function pack(name,m,ao,{lods=[1,.3,.09],tris=6000,error=.02,skin=null,info={},strands=null}={}){
  const P=new Float32Array(m.p),n=P.length/3,A=new Float32Array(n*4);for(let i=0;i<n;i++){A[i*4]=m.n[i*3];A[i*4+1]=m.n[i*3+1];A[i*4+2]=m.n[i*3+2];A[i*4+3]=ao[i];}
  let idx=new Uint32Array(m.idx);const L=[],sift=strands&&strandFilter(P,idx);let from=idx;const full=idx.length/3;
  for(let l=0;l<lods.length;l++){const want=Math.max(24,Math.floor(tris*lods[l]))*3;if(sift&&strands[l]<1)from=sift(from,strands[l]);let r=from;if(from.length>want)[r]=MO.MeshoptSimplifier.simplifyWithAttributes(from,P,3,A,4,[.9,.9,.9,.3],null,want,[error*.35,error*2,error*9][l],l===2?['Prune']:[]);L.push(MO.MeshoptEncoder.reorderMesh?r:r);from=r;}
  const map=new Int32Array(n).fill(-1);let c=0;const order=[];for(const l of L)for(const i of l)if(map[i]<0){map[i]=c++;order.push(i);}if(c>65535){if(tris<4000)throw Error(name+' : trop de sommets '+c);return pack(name,m,ao,{lods,tris:Math.floor(tris*.85),error,skin,info,strands});}
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const i of order)for(let q=0;q<3;q++){lo[q]=Math.min(lo[q],P[i*3+q]);hi[q]=Math.max(hi[q],P[i*3+q]);}const s=hi.map((v,q)=>Math.max(v-lo[q],1e-4)),v=Buffer.alloc(c*16);
  order.forEach((i,k)=>{const b=k*16;for(let q=0;q<3;q++){v.writeUInt16LE(Math.round((P[i*3+q]-lo[q])/s[q]*65535),b+q*2);v.writeInt8(Math.round(clamp(m.n[i*3+q],-1,1)*127),b+8+q);}v[b+6]=m.s[i];v[b+7]=Math.round(ao[i]*255);const w=m.w?m.w(i):skin?skin(P[i*3],P[i*3+1],P[i*3+2],m.s[i],m.j[i]):[m.j[i],0,1];v[b+11]=w[0];v[b+12]=w[1];v[b+13]=Math.round(w[2]*255);});
  const at=[];let len=0;for(const l of L){at.push([len,l.length]);len+=l.length;}const ix=Buffer.alloc(len*2);let k=0;for(const l of L)for(const i of l)ix.writeUInt16LE(map[i],2*k++);
  console.log(name.padEnd(22),'maillage',String(full).padStart(7),'→',L.map(l=>l.length/3).join('/'),'tri ·',c,'sommets');
  return {name,v,ix,meta:{o:lo.map(q=>+q.toFixed(5)),s:s.map(q=>+q.toFixed(5)),lods:at,...info}};
}
function write(file,kind,meshes,extra={}){
  const head={kind,...extra,meshes:{},blocks:{}},data=[];let at=0;const push=b=>{data.push(b);const p=at;at+=b.length;const r=(4-at%4)%4;if(r){data.push(Buffer.alloc(r));at+=r;}return p;};
  for(const m of meshes)head.meshes[m.name]={...m.meta,v:[0,m.v.length/16],i:[0,m.ix.length/2]};
  const vs=Buffer.concat(meshes.map(m=>m.v)),is=Buffer.concat(meshes.map(m=>m.ix));let a=0,b=0;for(const m of meshes){head.meshes[m.name].v[0]=a;head.meshes[m.name].i[0]=b;a+=m.v.length/16;b+=m.ix.length/2;}
  head.blocks.v=['u8',push(vs),vs.length];head.blocks.i=['u16',push(is),is.length/2];const j=Buffer.from(JSON.stringify(head)),pad=(4-(8+j.length)%4)%4,h=Buffer.alloc(8);h.write('S79M',0,'latin1');h.writeUInt32LE(j.length,4);
  const out=Buffer.concat([h,j,Buffer.alloc(pad),...data]);require('node:fs').writeFileSync(file,out);console.log(file,out.length,'octets',meshes.length,'modèles');return out;
}
module.exports={clamp,mix,hyp,sub,add,dot,lerp3,F,grow,union,sphere,ball,cone,chain,box,cyl,torus,poly2,curve,extrude,smin,smooth,any,cut,both,off,shell,half,sym,warp,spin,move,bump,meshParts,occlusion,finish,pack,write};

/* Exécution : les modèles sont répartis sur quelques fils ; le résultat ne dépend pas de leur nombre. */
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),dir=path.join(__dirname,'../art/models');
if(!isMainThread&&workerData?.sculpt)(async()=>{await MO.MeshoptSimplifier.ready;MO.MeshoptSimplifier.useExperimentalFeatures=true;const {pack,only,shard,shards}=workerData,M=require('./v79_sculpt_models.cjs');let k=0;
  M[pack]((name,m,o={})=>{const n=k++;if(only&&!only.includes(name)||n%shards!==shard)return;const t=Date.now(),q=finish(name,m.parts,m.h,{tris:m.tris||6500,ground:m.ground??null,info:m.info,skin:m.skin,reach:m.reach||.22,error:m.error||.008,...o});parentPort.postMessage({n,q,ms:Date.now()-t});},dir);})();
if(isMainThread&&require.main===module)(async()=>{
  const args=process.argv.slice(2),only=args.find(a=>a.startsWith('--only='))?.slice(7).split(','),dest=args.find(a=>a.startsWith('--out='))?.slice(6)||dir,shards=Number(process.env.SCULPT_THREADS)||3,packs=args.filter(a=>!a.startsWith('--')),files={};
  for(const pack of packs.length?packs:Object.keys(require('./v79_sculpt_models.cjs'))){const got=[];await Promise.all(Array.from({length:shards},(_,shard)=>new Promise((ok,ko)=>{const w=new Worker(__filename,{workerData:{sculpt:true,pack,only,shard,shards}});w.on('message',m=>got.push(m));w.on('error',ko);w.on('exit',ok);})));
    got.sort((a,b)=>a.n-b.n);console.log(pack,'calcul',Math.round(got.reduce((s,q)=>s+q.ms,0)/1000)+' s');files[`city-${pack}.s79`]=write(path.join(dest,`city-${pack}.s79`),'city',got.map(({q})=>({...q,v:Buffer.from(q.v),ix:Buffer.from(q.ix)})),require('./v79_sculpt_models.cjs').head?.[pack]);}
  if(dest!==dir||only)return;const mf=path.join(dir,'manifest.json'),man=JSON.parse(fs.readFileSync(mf,'utf8'));for(const [n,b] of Object.entries(files))man.files[n]={bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')};
  man.files=Object.fromEntries(Object.entries(man.files).sort(([a],[b])=>a<b?-1:1));man.sculpted={files:Object.keys(man.files).filter(n=>n.startsWith('city-')),note:'Modèles de la ville sculptés localement par tools/v79_sculpt.cjs : champs de distance déterministes, sans IA ni service. Véhicules, robots, animaux, armes et vêtements fictifs.'};
  fs.writeFileSync(mf,JSON.stringify(man,null,1)+'\n');
})().catch(e=>{console.error(e);process.exit(1);});
