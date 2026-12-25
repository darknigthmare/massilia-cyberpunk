/* SOMA v79 — moteur de rendu des salles d'arcade (Salle des Bornes du Quai, étage capture du Circuit 16).
 * WebGL 2 sur le contexte natif, sans bibliothèque. Le moteur natif garde tout le reste du jeu.
 *  - lumière : volume 3D d'harmoniques sphériques (L0+L1) calculé une fois au chargement, avec occultation par les meubles ;
 *  - matière : diffus du volume, spéculaire GGX sur la direction dominante, réflexions d'une carte cube captée dans la salle ;
 *  - sol : reflet plan de la salle réelle ; personnages : peau à 24 os, ombre portée ;
 *  - image : HDR, anticrénelage 4x, occlusion en espace écran, brume volumique, halo, courbe filmique.
 * Les parties sans GL (volume, os, animations) sont pures et testées dans Node. */
(function(root){
  'use strict';
  const STRIDE=16; // position 3, normale 3, uv 2, couleur 3, rugosité, métal, émission, matière, couche
  const MAT=Object.freeze({plain:0,carpet:1,wall:2,ceiling:3,wood:4,metal:5,fabric:6,art:7,screen:8,floor:9});
  const QUALITY=Object.freeze({
    haute:Object.freeze({scale:1.5,msaa:4,reflect:.5,ssao:true,fog:12,bloom:5,shadow:1024,dust:420}),
    moyenne:Object.freeze({scale:1,msaa:4,reflect:.34,ssao:true,fog:8,bloom:5,shadow:1024,dust:260}),
    basse:Object.freeze({scale:.72,msaa:0,reflect:.25,ssao:false,fog:0,bloom:4,shadow:0,dust:120})});
  const lin=c=>Math.pow(Math.max(0,c),2.2);
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;

  /* ---------------- maillage statique ---------------- */
  class Mesh{
    constructor(){this.v=[];this.m={c:[1,1,1],r:.6,k:0,e:0,t:0,l:0};this.at();}
    /* Repère local : origine au sol, +z vers l'avant de la machine, tournée de `f` radians. */
    at(x=0,z=0,f=0,y=0){this.o=[x,y,z,Math.cos(f),Math.sin(f)];return this;}
    mat(o){this.m={c:[1,1,1],r:.6,k:0,e:0,t:0,l:0,...o};return this;}
    vert(p,n,u=0,w=0){const m=this.m,[X,Y,Z,c,s]=this.o;this.v.push(X+c*p[0]+s*p[2],Y+p[1],Z-s*p[0]+c*p[2],c*n[0]+s*n[2],n[1],c*n[2]-s*n[0],u,w,lin(m.c[0]),lin(m.c[1]),lin(m.c[2]),m.r,m.k,m.e,m.t,m.l);}
    quad(a,b,c,d,n){this.vert(a,n,0,1);this.vert(b,n,1,1);this.vert(c,n,1,0);this.vert(a,n,0,1);this.vert(c,n,1,0);this.vert(d,n,0,0);}
    /* Boîte à arêtes adoucies : `b` est la largeur du chanfrein, éclairé par des normales de sommet interpolées. */
    box(x,y,z,w,h,d,b=.02){
      const X=w/2,Y=h/2,Z=d/2,cy=y+Y;b=Math.min(b,X*.45,Y*.45,Z*.45);
      const faces=[[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]];
      const dot=(q,r)=>q[0]*r[0]+q[1]*r[1]+q[2]*r[2],ext=a=>Math.abs(a[0])*X+Math.abs(a[1])*Y+Math.abs(a[2])*Z;
      for(const [n,u,v] of faces){
        const N=ext(n),U=ext(u),V=ext(v),P=(s,t,k)=>[x+n[0]*k+u[0]*s+v[0]*t,cy+n[1]*k+u[1]*s+v[1]*t,z+n[2]*k+u[2]*s+v[2]*t];
        this.quad(P(-U+b,-V+b,N),P(U-b,-V+b,N),P(U-b,V-b,N),P(-U+b,V-b,N),n);
        if(b<=.001)continue;
        // chanfreins : chaque face pose les siens vers +u et +v pour ne pas les doubler
        for(const [e,E,f,F] of [[u,U,v,V],[v,V,u,U]])for(const s of [-1,1]){
          const m=[e[0]*s,e[1]*s,e[2]*s];if(dot(n,[1,2,4])<dot(m,[1,2,4]))continue;
          const A=q=>[x+n[0]*N+m[0]*(E-b)+f[0]*q,cy+n[1]*N+m[1]*(E-b)+f[1]*q,z+n[2]*N+m[2]*(E-b)+f[2]*q],
            B=q=>[x+n[0]*(N-b)+m[0]*E+f[0]*q,cy+n[1]*(N-b)+m[1]*E+f[1]*q,z+n[2]*(N-b)+m[2]*E+f[2]*q];
          this.strip(A(-F+b),A(F-b),B(F-b),B(-F+b),n,m);
        }
      }
      return this;
    }
    strip(a,b,c,d,n,m){for(const [p,q] of [[a,n],[b,n],[c,m],[a,n],[c,m],[d,m]])this.vert(p,q);} // aucun tri par orientation : le moteur dessine les deux faces
    /* Panneau plat orienté : centre, normale horizontale (nx,nz), penché de `tilt` radians vers le haut. */
    panel(x,y,z,w,h,nx,nz,tilt=0,{curve=0,band=[0,1]}={}){
      const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;const r=[nz,0,-nx],ct=Math.cos(tilt),st=Math.sin(tilt),n=[nx*ct,st,nz*ct],u=[-nx*st,ct,-nz*st];
      const N=curve?8:1,P=(s,t)=>{const k=curve?-curve*s*s*4:0;return [x+r[0]*s*w+u[0]*t*h+n[0]*k,y+r[1]*s*w+u[1]*t*h+n[1]*k,z+r[2]*s*w+u[2]*t*h+n[2]*k];};
      for(let i=0;i<N;i++){const a=i/N-.5,b=(i+1)/N-.5,A=P(a,-.5),B=P(b,-.5),C=P(b,.5),D=P(a,.5);
        this.vert(A,n,a+.5,band[1]);this.vert(B,n,b+.5,band[1]);this.vert(C,n,b+.5,band[0]);this.vert(A,n,a+.5,band[1]);this.vert(C,n,b+.5,band[0]);this.vert(D,n,a+.5,band[0]);}
      return this;
    }
    lathe(x,y,z,profile,seg=20){ // profil [rayon, hauteur], du bas vers le haut
      for(let j=0;j<profile.length-1;j++){const [r0,y0]=profile[j],[r1,y1]=profile[j+1],dy=y1-y0,dr=r1-r0,q=Math.hypot(dy,dr)||1;
        for(let i=0;i<seg;i++){const a=i/seg*Math.PI*2,b=(i+1)/seg*Math.PI*2,P=(r,h,t)=>[x+Math.cos(t)*r,y+h,z+Math.sin(t)*r],n=t=>[Math.cos(t)*dy/q,-dr/q,Math.sin(t)*dy/q];
          const A=P(r0,y0,a),B=P(r0,y0,b),C=P(r1,y1,b),D=P(r1,y1,a),na=n(a),nb=n(b),u0=i/seg,u1=(i+1)/seg;
          if(r0>1e-5){this.vert(A,na,u0,1);this.vert(C,nb,u1,0);this.vert(B,nb,u1,1);}
          if(r1>1e-5){this.vert(A,na,u0,1);this.vert(D,na,u0,0);this.vert(C,nb,u1,0);}}}
      return this;
    }
    cyl(x,y,z,r,h,seg=20,b=.01){return this.lathe(x,y,z,[[0,0],[r-b,0],[r,b],[r,h-b],[r-b,h],[0,h]],seg);}
    ball(x,y,z,r,sy=1,seg=16){const p=[];for(let i=0;i<=10;i++){const a=i/10*Math.PI;p.push([Math.sin(a)*r,-Math.cos(a)*r*sy]);}return this.lathe(x,y,z,p,seg);}
    tube(a,b,r,seg=10){ // tube lumineux ou barre entre deux points
      const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d)||1,D=d.map(v=>v/L),h=Math.abs(D[1])<.9?[0,1,0]:[1,0,0];
      const u=norm(cross(D,h)),v=cross(D,u);
      for(let i=0;i<seg;i++){const s=i/seg*Math.PI*2,t=(i+1)/seg*Math.PI*2,n=q=>[u[0]*Math.cos(q)+v[0]*Math.sin(q),u[1]*Math.cos(q)+v[1]*Math.sin(q),u[2]*Math.cos(q)+v[2]*Math.sin(q)];
        const m=n(s),k=n(t),P=(o,q)=>[o[0]+q[0]*r,o[1]+q[1]*r,o[2]+q[2]*r],A=P(a,m),B=P(b,m),C=P(b,k),E=P(a,k);
        for(const [p,q] of [[A,m],[C,k],[B,m],[A,m],[E,k],[C,k]])this.vert(p,q);
        for(const [o,sg] of [[a,-1],[b,1]]){const N=D.map(w=>w*sg),X=P(o,m),Y=P(o,k);for(const p of sg>0?[o,X,Y]:[o,Y,X])this.vert(p,N);}}
      return this;
    }
    data(){return new Float32Array(this.v);}
  }
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const norm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];};

  /* ---------------- volume de lumière ---------------- */
  function segmentHits(o,t,b){ // segment o→t contre la boîte b = [x0,y0,z0,x1,y1,z1]
    let a=.002,z=.998;
    for(let i=0;i<3;i++){const d=t[i]-o[i];if(Math.abs(d)<1e-9){if(o[i]<b[i]||o[i]>b[i+3])return false;continue;}
      let p=(b[i]-o[i])/d,q=(b[i+3]-o[i])/d;if(p>q){const s=p;p=q;q=s;}if(p>a)a=p;if(q<z)z=q;if(a>z)return false;}
    return true;
  }
  const inside=(p,b)=>p[0]>b[0]&&p[0]<b[3]&&p[1]>b[1]&&p[1]<b[4]&&p[2]>b[2]&&p[2]<b[5];
  /* Générateur : rend la main régulièrement, pour étaler le calcul sur plusieurs images. */
  function* bakeSteps({size,origin,cell=[.5,.4,.5],lights,occluders,ambient=[.02,.022,.03],bounce=.55}){
    const nx=Math.max(2,Math.round(size[0]/cell[0])),ny=Math.max(2,Math.round(size[1]/cell[1])),nz=Math.max(2,Math.round(size[2]/cell[2])),N=nx*ny*nz;
    const sh=[new Float32Array(N*4),new Float32Array(N*4),new Float32Array(N*4)],solid=new Uint8Array(N);
    const near=lights.map(l=>occluders.filter(b=>!inside(l.p,b)&&Math.hypot(clamp(l.p[0],b[0],b[3])-l.p[0],clamp(l.p[1],b[1],b[4])-l.p[1],clamp(l.p[2],b[2],b[5])-l.p[2])<l.range));
    const at=(x,y,z)=>x+nx*(y+ny*z),pos=(x,y,z)=>[origin[0]+(x+.5)*size[0]/nx,origin[1]+(y+.5)*size[1]/ny,origin[2]+(z+.5)*size[2]/nz];
    for(let z=0;z<nz;z++){for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
      const i=at(x,y,z),p=pos(x,y,z);if(occluders.some(b=>inside(p,b))){solid[i]=1;continue;}
      for(let k=0;k<3;k++)sh[k][i*4]=ambient[k];
      for(let li=0;li<lights.length;li++){const l=lights[li],d=[l.p[0]-p[0],l.p[1]-p[1],l.p[2]-p[2]],r=Math.hypot(d[0],d[1],d[2]);if(r>l.range)continue;
        for(let a=0;a<3;a++)d[a]/=r||1;
        let f=1/(r*r+(l.soft||.4));const w=1-(r/l.range)**4;f*=w*w;
        if(l.dir){const c=-(d[0]*l.dir[0]+d[1]*l.dir[1]+d[2]*l.dir[2]);f*=clamp((c-(l.cos||0))/(1-(l.cos||0)),0,1);}
        if(f<1e-4)continue;
        let hit=0;for(const b of near[li])if(segmentHits(p,l.p,b)){hit=1;break;}
        if(hit)f*=.06; // fuite douce : la lumière contourne les meubles
        for(let k=0;k<3;k++){const e=l.c[k]*f,s=sh[k];s[i*4]+=e*.25;for(let a=0;a<3;a++)s[i*4+1+a]+=e*d[a]*.5;}
      }}yield z/nz*.7;}
    // Rebond diffus : moyenne glissante séparable de l'éclairement, réinjectée sans direction.
    for(let k=0;k<3;k++){
      let a=new Float32Array(N);for(let i=0;i<N;i++)a[i]=sh[k][i*4];
      for(const [st,n,R] of [[1,nx,5],[nx,ny,3],[nx*ny,nz,5]]){const b=new Float32Array(N);
        for(let i=0;i<N;i++){const c=Math.floor(i/st)%n;let s=0,q=0;for(let j=-R;j<=R;j++){const e=c+j;if(e<0||e>=n)continue;const t=i+j*st;if(solid[t])continue;s+=a[t];q++;}b[i]=q?s/q:0;}
        a=b;}
      for(let i=0;i<N;i++)if(!solid[i])sh[k][i*4]+=a[i]*bounce;yield .7+.08*(k+1);
    }
    // Cellules prises dans un meuble : moyenne des voisines éclairées, sinon le filtrage noircit les bords.
    for(let pass=0;pass<2;pass++){const fill=[];
      for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const i=at(x,y,z);if(solid[i]!==1)continue;let q=0;const s=new Float32Array(12);
        for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const X=x+dx,Y=y+dy,Z=z+dz;if(X<0||Y<0||Z<0||X>=nx||Y>=ny||Z>=nz)continue;const j=at(X,Y,Z);if(solid[j]===1)continue;
          q++;for(let k=0;k<3;k++)for(let c=0;c<4;c++)s[k*4+c]+=sh[k][j*4+c];}
        if(q)fill.push([i,s.map(v=>v/q)]);}
      for(const [i,s] of fill){solid[i]=2;for(let k=0;k<3;k++)for(let c=0;c<4;c++)sh[k][i*4+c]=s[k*4+c];}}
    return {nx,ny,nz,sh,size,origin};
  }
  function bake(o){const it=bakeSteps(o);let r;do r=it.next();while(!r.done);return r.value;}

  /* ---------------- modèles .s79 : en-tête JSON puis blocs binaires ----------------
   * octets 0-3 « S79M », 4-7 longueur de l'en-tête, en-tête JSON, alignement 4, données. */
  function parseModel(buf){
    const dv=new DataView(buf);if(buf.byteLength<8||dv.getUint32(0,true)!==0x4d393753)throw Error('Modèle .s79 invalide');
    const n=dv.getUint32(4,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,n))),base=(8+n+3)&~3;
    const T={f32:Float32Array,i16:Int16Array,u16:Uint16Array,i8:Int8Array,u8:Uint8Array,u32:Uint32Array},out={...head,data:{}};
    for(const [k,[type,off,len]] of Object.entries(head.blocks))out.data[k]=new T[type](buf,base+off,len);
    return out;
  }
  /* ---------------- os et animations ---------------- */
  const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
  function nlerp(a,ai,b,bi,t,o,oi){let d=0;for(let k=0;k<4;k++)d+=a[ai+k]*b[bi+k];const s=d<0?-t:t,u=1-t;let l=0;
    for(let k=0;k<4;k++){o[oi+k]=a[ai+k]*u+b[bi+k]*s;l+=o[oi+k]*o[oi+k];}l=Math.sqrt(l)||1;for(let k=0;k<4;k++)o[oi+k]/=l;}
  /* Pose locale d'un clip partagé. Un clip stocke par image 24 quaternions et la translation des hanches, normalisée par leur hauteur. */
  function samplePose(clip,time,joints,out={q:new Float32Array(joints*4),p:new Float32Array(3)}){
    const n=clip.frames,f=(((time*clip.fps)%(n-1))+(n-1))%(n-1),i=Math.floor(f),t=f-i,Q=clip.q,P=clip.p,tmp=samplePose.tmp??=[new Float32Array(4),new Float32Array(4)];
    for(let j=0;j<joints;j++){for(let k=0;k<4;k++){tmp[0][k]=Q[(i*joints+j)*4+k]/32767;tmp[1][k]=Q[((i+1)*joints+j)*4+k]/32767;}nlerp(tmp[0],0,tmp[1],0,t,out.q,j*4);}
    for(let k=0;k<3;k++)out.p[k]=P[i*3+k]*(1-t)+P[(i+1)*3+k]*t;
    return out;
  }
  function blendPose(a,b,t,out=a){for(let j=0;j<a.q.length;j+=4)nlerp(a.q,j,b.q,j,t,out.q,j);for(let k=0;k<3;k++)out.p[k]=a.p[k]*(1-t)+b.p[k]*t;return out;}
  /* Matrices de peau 3x4 (lignes) : monde de l'os x inverse de la pose de liaison. */
  function skinMatrices(skel,pose,out=new Float32Array(skel.parents.length*12),look=null){
    const n=skel.parents.length,W=skinMatrices.w??=[];
    for(let j=0;j<n;j++){
      let x=pose.q[j*4],y=pose.q[j*4+1],z=pose.q[j*4+2],w=pose.q[j*4+3];
      if(look&&j===skel.head){const h=Math.sin(look/2),c=Math.cos(look/2),r=qmul([x,y,z,w],[0,h,0,c]);[x,y,z,w]=r;}
      const t=j===skel.hips?[pose.p[0]*skel.hipHeight,pose.p[1]*skel.hipHeight,pose.p[2]*skel.hipHeight]:[skel.offsets[j*3],skel.offsets[j*3+1],skel.offsets[j*3+2]];
      const m=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),t[0],2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),t[1],2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y),t[2]];
      const p=skel.parents[j];W[j]=p<0?m:mul34(W[p],m);
      const B=skel.inverse,o=j*12;const r=mul34(W[j],B.subarray?B.subarray(o,o+12):B.slice(o,o+12));for(let k=0;k<12;k++)out[o+k]=r[k];
    }
    return out;
  }
  /* Même pose, autre modèle : à appeler juste après skinMatrices. Avance la pièce de `shift` (m) vers l'avant, au repos. */
  function bindMatrices(skel,inverse,out,shift=0){const W=skinMatrices.w;for(let j=0,o=0;j<skel.parents.length;j++,o+=12){const B=Array.from(inverse.subarray(o,o+12));if(shift)for(let r=0;r<3;r++)B[r*4+3]+=B[r*4+2]*shift;const r=mul34(W[j],B);for(let k=0;k<12;k++)out[o+k]=r[k];}return out;}
  function mul34(a,b){const o=new Array(12);for(let r=0;r<3;r++)for(let c=0;c<4;c++)o[r*4+c]=a[r*4]*b[c]+a[r*4+1]*b[4+c]+a[r*4+2]*b[8+c]+(c===3?a[r*4+3]:0);return o;}

  /* ---------------- matrices 4x4 (colonnes) ---------------- */
  const M={
    persp(f,a,n,z){const t=1/Math.tan(f/2),k=1/(n-z);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)*k,-1,0,0,2*z*n*k,0]);},
    ortho(w,h,n,z){return new Float32Array([2/w,0,0,0,0,2/h,0,0,0,0,-2/(z-n),0,0,0,-(z+n)/(z-n),1]);},
    look(e,d,u){const z=norm([-d[0],-d[1],-d[2]]),x=norm(cross(u,z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-(x[0]*e[0]+x[1]*e[1]+x[2]*e[2]),-(y[0]*e[0]+y[1]*e[1]+y[2]*e[2]),-(z[0]*e[0]+z[1]*e[1]+z[2]*e[2]),1]);},
    mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;},
    inv(m){const o=new Float32Array(16),a=Array.from(m),b=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
      for(let i=0;i<4;i++){let p=i;for(let r=i+1;r<4;r++)if(Math.abs(a[i*4+r])>Math.abs(a[i*4+p]))p=r;
        if(p!==i)for(let c=0;c<4;c++){[a[c*4+i],a[c*4+p]]=[a[c*4+p],a[c*4+i]];[b[c*4+i],b[c*4+p]]=[b[c*4+p],b[c*4+i]];}
        const d=a[i*4+i]||1e-12;for(let c=0;c<4;c++){a[c*4+i]/=d;b[c*4+i]/=d;}
        for(let r=0;r<4;r++)if(r!==i){const f=a[i*4+r];for(let c=0;c<4;c++){a[c*4+r]-=f*a[c*4+i];b[c*4+r]-=f*b[c*4+i];}}}
      o.set(b);return o;}
  };

  /* ---------------- shaders ---------------- */
  const HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;precision highp sampler2DArray;precision highp sampler2DShadow;\n';
  const VOLUME=`uniform sampler3D shR,shG,shB;uniform vec3 volO,volS;
vec3 volUV(vec3 p){return clamp((p-volO)/volS,.004,.996);}
vec3 irradiance(vec3 p,vec3 n){vec3 u=volUV(p);vec4 e=vec4(1.,n);return max(vec3(dot(texture(shR,u),e),dot(texture(shG,u),e),dot(texture(shB,u),e)),0.);}
vec3 fluence(vec3 p){vec3 u=volUV(p);return vec3(texture(shR,u).x,texture(shG,u).x,texture(shB,u).x);}
vec4 dominant(vec3 p){vec3 u=volUV(p);vec4 r=texture(shR,u),g=texture(shG,u),b=texture(shB,u);vec3 d=r.yzw*.3+g.yzw*.59+b.yzw*.11;float l=length(d);return vec4(d/max(l,1e-4),clamp(l/max(dot(vec3(r.x,g.x,b.x),vec3(.3,.59,.11))*2.,1e-4),0.,1.));}
`;
  const LIGHTING=`uniform samplerCube env;uniform vec3 cam,envP;uniform float time,envMip;uniform highp sampler2DShadow shadowMap;uniform mat4 shadowVP;uniform float shadowOn;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 envAt(vec3 p,vec3 r,float rough){vec3 a=(volO+vec3(.0)-p)/r,b=(volO+volS-p)/r,m=max(a,b);float t=min(min(m.x,m.y),m.z);return textureLod(env,p+r*max(t,0.)-envP,rough*envMip).rgb;}
float shade(vec3 p){if(shadowOn<.5)return 1.;vec4 q=shadowVP*vec4(p,1.);vec3 s=q.xyz*.5+.5;if(any(lessThan(s.xy,vec2(.01)))||any(greaterThan(s.xy,vec2(.99))))return 1.;
 float a=0.,k=1.7/float(textureSize(shadowMap,0).x);for(int i=0;i<9;i++)a+=texture(shadowMap,vec3(s.xy+vec2(float(i%3)-1.,float(i/3)-1.)*k,s.z-.0016));return mix(.42,1.,a/9.);}
vec3 lit(vec3 p,vec3 n,vec3 v,vec3 alb,float rough,float metal,float ao,float wrap){
 vec3 E=irradiance(p+n*.22,n);if(wrap>0.)E=mix(E,fluence(p+n*.22)*1.15,wrap);float s=shade(p+n*.02);
 vec3 f0=mix(vec3(.04),alb,metal);float nv=max(dot(n,v),.02);
 vec4 d=dominant(p+n*.25);vec3 h=normalize(d.xyz+v);float a=max(rough*rough,.02),nh=max(dot(n,h),0.),q=nh*nh*(a*a-1.)+1.,D=a*a/(3.1416*q*q),nl=max(dot(n,d.xyz),0.);
 vec3 fr=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
 vec3 spec=min(D,40.)*fr*nl*d.w*fluence(p+n*.25)*.5+envAt(p,reflect(-v,n),rough)*fr*mix(1.,.35,rough);
 return (alb*(1.-metal)*E*s+spec*mix(.55,1.,s))*ao;}
`;
  const STATIC_VS=HEAD+`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;layout(location=3) in vec3 aC;layout(location=4) in vec3 aM;layout(location=5) in vec2 aT;
uniform mat4 vp;uniform float mirror;uniform vec4 obj;out vec3 P,N,C,R;out vec2 U;flat out vec2 T;void main(){float k=cos(obj.w),s=sin(obj.w);P=vec3(k*aP.x+s*aP.z,aP.y,k*aP.z-s*aP.x)+obj.xyz;N=vec3(k*aN.x+s*aN.z,aN.y,k*aN.z-s*aN.x);C=aC;R=aM;U=aU;T=aT;vec3 q=P;q.y*=mirror;gl_Position=vp*vec4(q,1.);}`;
  const STATIC_FS=HEAD+`in vec3 P,N,C,R;in vec2 U;flat in vec2 T;out vec4 o;`+VOLUME+LIGHTING+`
uniform sampler2DArray art,screens;uniform sampler2D refl;uniform vec2 res;uniform float mirror,simple,pulse;uniform vec3 carpetA,carpetB;
vec3 toLin(vec3 c){return pow(c,vec3(2.2));}
void main(){int t=int(T.x+.5);vec3 n=normalize(N),v=normalize(cam-P),alb=C;float ro=R.x,me=R.y,em=R.z,ao=1.;vec3 add=vec3(0.);
 vec2 g=abs(n.y)>.6?P.xz:abs(n.x)>.6?P.zy:P.xy;
 if(t==1){vec2 q=g*1.15;vec2 id=floor(q),f=fract(q)-.5;float r=h21(id),an=r*6.283;f=mat2(cos(an),-sin(an),sin(an),cos(an))*f;float d=r<.33?abs(length(f)-.2)-.035:r<.66?max(abs(f.x),abs(f.y))-.09:abs(f.y+.09*sin(f.x*16.))-.028;if(r>.66)d=max(d,abs(f.x)-.3);
  float w=fwidth(d)+.004,k=1.-smoothstep(-w,w,d);vec3 c=r<.4?carpetA:r<.75?carpetB:vec3(.9,.45,.08);float pile=.72+.5*vn(g*85.);alb=mix(C,c*.55,k*step(.18,h21(id+7.)))*pile;add=c*k*step(.18,h21(id+7.))*.035;ro=.97;}
 else if(t==2){vec2 q=vec2(g.x/1.6,g.y/1.25),f=abs(fract(q)-.5);float j=smoothstep(.5,.488,f.x)*smoothstep(.5,.484,f.y);alb*=mix(.32,1.,j)*(.9+.16*vn(g*7.));ro=clamp(ro+.2*vn(g*3.)-.1,.1,1.);}
 else if(t==3){vec2 f=abs(fract(g/1.2)-.5);alb*=mix(.4,1.,smoothstep(.5,.485,max(f.x,f.y)))*(.85+.2*vn(g*20.));}
 else if(t==4){float w=vn(vec2(g.x*2.2,g.y*34.))*.6+vn(vec2(g.x*7.,g.y*110.))*.4;alb*=.55+.75*w;ro=clamp(ro+.2*(w-.5),.15,1.);}
 else if(t==5){float w=vn(vec2(g.x*6.,g.y*260.));alb*=.82+.3*w;ro=clamp(ro+.22*(w-.5),.08,1.);}
 else if(t==6){alb*=.6+.7*vn(g*120.);}
 else if(t==7){vec4 a=texture(art,vec3(U,T.y));alb=toLin(a.rgb)*C;add=alb*em;em=0.;}
 else if(t==8){vec2 u=U;vec3 a=toLin(texture(screens,vec3(u,T.y)).rgb);vec2 pq=u*vec2(320.,180.);float px=.82+.18*sin(pq.y*6.283);alb=vec3(.01);vec2 e=smoothstep(vec2(0.),vec2(.03),u)*smoothstep(vec2(0.),vec2(.03),1.-u);add=a*em*px*e.x*e.y;em=0.;ro=.12;}
 else if(t==9){vec2 f=abs(fract(g/1.5)-.5);float j=smoothstep(.5,.494,max(f.x,f.y)),s=vn(g*1.7)*.5+vn(g*9.)*.25;alb*=mix(.25,1.,j)*(.8+.3*vn(g*60.));ro=clamp(ro+s*.3-.1+(1.-j)*.5,.04,1.);}
 vec3 c=lit(P,n,v,alb,ro,me,ao,0.)+add;
 if(t==9&&mirror>0.&&simple<.5){vec2 q=gl_FragCoord.xy/res;q+=(vec2(vn(P.xz*14.),vn(P.xz*14.+9.))-.5)*.012;float nv=max(dot(n,v),0.),fr=.05+.72*pow(1.-nv,3.5);c+=textureLod(refl,q,ro*5.5).rgb*fr*(1.-ro*.55);}
 if(em>0.){float fl=T.y<0.?.93+.07*sin(time*(37.+T.y)):1.;c+=C*em*fl;}
 o=vec4(min(c,vec3(60.)),1.);}`;
  const SKIN_VS=HEAD+`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;layout(location=3) in uvec4 aJ;layout(location=4) in vec4 aW;
uniform mat4 vp;uniform vec4 bones[90];uniform vec3 boxO,boxS;uniform vec4 place;uniform float mirror,size;out vec3 P,N,H;out vec2 U;
void main(){vec3 p=boxO+aP*boxS;H=p;vec4 r0=vec4(0.),r1=r0,r2=r0;for(int i=0;i<4;i++){int j=int(aJ[i])*3;float w=aW[i];r0+=bones[j]*w;r1+=bones[j+1]*w;r2+=bones[j+2]*w;}
 vec4 q=vec4(p,1.);p=vec3(dot(r0,q),dot(r1,q),dot(r2,q))*size;vec3 n=vec3(dot(r0.xyz,aN),dot(r1.xyz,aN),dot(r2.xyz,aN));
 float c=cos(place.w),s=sin(place.w);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+place.xyz;N=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);P=p;U=aU;p.y*=mirror;gl_Position=vp*vec4(p,1.);}`;
  const PROP_VS=HEAD+`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;layout(location=3) in vec4 aI;layout(location=4) in vec3 aS;uniform mat4 vp;uniform vec3 boxO,boxS;uniform float mirror;out vec3 P,N,H;out vec2 U;
void main(){vec3 p=(boxO+aP*boxS)*aS.x;H=p;float c=cos(aI.w),s=sin(aI.w),a=cos(aS.y),b=sin(aS.y);p.yz=vec2(a*p.y-b*p.z,b*p.y+a*p.z);vec3 n=vec3(aN.x,a*aN.y-b*aN.z,b*aN.y+a*aN.z);P=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x)+aI.xyz;N=vec3(c*n.x+s*n.z,n.y,c*n.z-s*n.x);U=aU;vec3 q=P;q.y*=mirror;gl_Position=vp*vec4(q,1.);}`;
  /* Teintures et tissus : partagés avec la ville. Entrées : H (pose de repos), tint, dye, dyeP, hairO, weave, weaveC, tref, vn(). */
  const DRESS=`/* Coloration : racine tint[1], pointes dye[0], mèches dye[1]. dyeP = début et fin du dégradé, technique, racine ombrée. */
vec3 dyed(){float t=(hairO.y-H.y)*hairO.w;vec2 h=H.xz-hairO.xz;float a=atan(h.x,h.y),j=vn(vec2(a*11.,t*1.5))-.5,k=dyeP.z,w=0.;
 vec3 c=mix(tint[1].rgb,dye[0].rgb,smoothstep(dyeP.x,dyeP.y,t+j*.16)*dye[0].a);
 if(k>.5&&k<1.5)w=smoothstep(.56,.64,vn(vec2(a*5.2+7.,t*.35)));                       // mèches larges
 else if(k<2.5&&k>1.5)w=smoothstep(.45,.75,vn(vec2(a*21.,t*.5)))*.75;                  // mèches fines
 else if(k<3.5&&k>2.5)w=smoothstep(.012,.0,abs(abs(h.x)-.066)-.016+j*.008)*smoothstep(-.01,.03,h.y); // mèches de visage
 else if(k<4.5&&k>3.5)w=smoothstep(-.004,.004,h.x+j*.004);                             // bicolore
 else if(k<5.5&&k>4.5)w=smoothstep(.0,.05,t+j*.06-.3)*smoothstep(.0,.05,.46-t-j*.06);   // halo
 c=mix(c,dye[1].rgb,w*dye[1].a);return c*mix(1.,.45+.55*smoothstep(.02,.24,t+j*.08),dyeP.w);}
/* Tissu principal : dégradé vers l'ourlet, carreaux, rayures ou pois, dans l'espace de la pose de repos. */
vec3 woven(vec3 b){if(weave.x<.5)return b;if(weave.x<1.5)return mix(b,weaveC.rgb,smoothstep(weave.y,weave.z,H.y)*weaveC.a);
 vec3 n=abs(cross(dFdx(H),dFdy(H)));vec2 q=(n.z>=n.x?H.xy:H.zy)*weave.y,f=fwidth(H.xy)*weave.y;float e=clamp(length(f)*1.4,.02,.5),w;vec2 g=abs(fract(q)-.5);
 if(weave.x<2.5){vec2 s=smoothstep(.17+e,.17-e,g)*.5+smoothstep(.02+e,.02,abs(g-.36))*.4;w=(s.x+s.y)*.8;}
 else if(weave.x<3.5)w=smoothstep(.2+e,.2-e,g.x);
 else w=smoothstep(.2+e,.2-e,length(g));
 return mix(b,weaveC.rgb,w*weaveC.a*smoothstep(weave.z,weave.z+.06,H.y)*(1.-smoothstep(.25,.6,length(f))));}
float lu(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 calmed(vec3 c){float l=lu(c);return max(mix(vec3(l),c,mix(.8,1.45,smoothstep(.3,.65,l))),vec3(0.))*mix(.74,.62,smoothstep(.3,.65,l));} // sous les néons, une teinte pleine vire au fluo
vec3 recolor(vec3 a,int i,vec3 to,float w){float R=max(lu(tref[i]),.0015),r=lu(a)/R;float k=pow(clamp(r,.03,9.),R<.03?.55:.8);k=k>1.?1.+(k-1.)/(1.+(k-1.)*2.2):k;return mix(a,min(to*k,vec3(.66)),clamp(w*tint[i].a,0.,1.)*.94);}
`;
  const SKIN_FS=HEAD+`in vec3 P,N,H;in vec2 U;out vec4 o;`+VOLUME+LIGHTING+`uniform sampler2D base,nrm,mask;uniform float simple,glow,dress;uniform vec4 tint[4],dye[2],dyeP,hairO,weave,weaveC;uniform vec3 tref[4];
`+DRESS+`void main(){vec3 n=normalize(N),v=normalize(cam-P);if(!gl_FrontFacing)n=-n;vec3 a=pow(texture(base,U).rgb,vec3(2.2));vec4 m=texture(nrm,U);
 if(dress>.5){vec2 q=vec2(clamp(U.x,.002,.998)*.5,U.y);vec3 w=texture(mask,q).rgb;float w2=texture(mask,q+vec2(.5,0.)).r;a=recolor(a,2,calmed(woven(tint[2].rgb)),w.b);a=recolor(a,3,calmed(tint[3].rgb),w2);if(w.g>.01)a=recolor(a,1,dyed()*.8,w.g);a=mix(a,a*tint[0].rgb/max(tref[0],vec3(.004)),w.r*tint[0].a);}float ro=.62,me=0.;
 if(simple<.5){vec3 t=vec3(m.xy*2.-1.,0.);t.z=sqrt(max(1.-dot(t.xy,t.xy),.05));vec3 dx=dFdx(P),dy=dFdy(P);vec2 ux=dFdx(U),uy=dFdy(U);vec3 p2=cross(dy,n),p1=cross(n,dx),T=p2*ux.x+p1*uy.x,B=p2*ux.y+p1*uy.y;float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));n=normalize(T*k*t.x-B*k*t.y+n*t.z);ro=clamp(m.b,.18,1.);me=0.;}
 vec3 F=fluence(P+n*.5),c=lit(P,n,v,a,ro,me,1.,.4);float rim=pow(1.-max(dot(n,v),0.),3.);c+=a*F*(.45+.75*max(dot(n,normalize(v+vec3(0.,.55,0.))),0.));c+=F*rim*.5*(.4+a);c+=a*glow;float L=max(c.r,max(c.g,c.b));c*=L>.55?(.55+(L-.55)/(1.+(L-.55)*1.5))/L:1.;o=vec4(c,1.);}`; // les tissus clairs gardent leur matière sous les néons
  /* Modèles sculptés de la ville (habitants, robots, véhicules) : mêmes pièces que city-models, éclairées par la salle. */
  const RIG_VS=HEAD+`layout(location=0) in vec3 aP;layout(location=1) in vec2 aS;layout(location=2) in vec3 aN;layout(location=3) in vec3 aJ;uniform mat4 vp;uniform vec3 boxO,boxS;uniform vec4 bones[72],root[3];uniform float mirror;out vec3 P,N,H;out float ao;flat out int slot;
void main(){vec3 p=boxO+aP*boxS;H=p;slot=int(aS.x+.5);ao=aS.y/255.;int a=int(aJ.x+.5)*3,b=int(aJ.y+.5)*3;float w=aJ.z/255.;vec4 r0=mix(bones[b],bones[a],w),r1=mix(bones[b+1],bones[a+1],w),r2=mix(bones[b+2],bones[a+2],w),q=vec4(p,1.);
 q=vec4(dot(r0,q),dot(r1,q),dot(r2,q),1.);P=vec3(dot(root[0],q),dot(root[1],q),dot(root[2],q));
 mat3 A=mat3(r0.x,r1.x,r2.x,r0.y,r1.y,r2.y,r0.z,r1.z,r2.z),B=mat3(root[0].x,root[1].x,root[2].x,root[0].y,root[1].y,root[2].y,root[0].z,root[1].z,root[2].z);A=B*A;N=mat3(cross(A[1],A[2]),cross(A[2],A[0]),cross(A[0],A[1]))*aN;p=P;p.y*=mirror;gl_Position=vp*vec4(p,1.);}`;
  const RIG_FS=HEAD+`in vec3 P,N,H;in float ao;flat in int slot;out vec4 o;`+VOLUME+LIGHTING+`uniform vec4 pal[24],lamps;uniform float cut,fade;
void main(){if(cut>.5&&(slot==17||slot==18||slot==19))discard;if(fade>0.&&h21(gl_FragCoord.xy+fract(time)*7.)>fade)discard;vec3 n=normalize(N),v=normalize(cam-P);if(dot(n,v)<0.&&!gl_FrontFacing)n=-n;vec4 q=pal[slot];vec3 c=q.rgb,e=vec3(0.);float ro=.6,me=0.,wr=0.,sh=0.;
 if(slot<=1){ro=.3;if(q.w<.5)me=.25;if(q.w>1.5){ro=.9;sh=.6;c*=.7+.6*vn(H.xy*60.+H.z*30.);}}else if(slot==2||slot==11){ro=.6;}else if(slot==3||slot==23){c*=.5;ro=.05;}else if(slot==4||slot==6||slot==14){me=1.;ro=.26;}else if(slot==5||slot==20){ro=.88;}
 else if(slot==7)e=c*6.*lamps.x;else if(slot==8)e=c*3.*lamps.y;else if(slot==9)e=c*5.*lamps.z;else if(slot==10)e=c*4.*lamps.w;else if(slot==12){ro=.3;e=c*2.6;}
 else if(slot==15){ro=.5;c*=.55+.8*vn(H.xy*vec2(20.,4.));}else if(slot==16){ro=.46;wr=.4;}
 else if(slot==17||slot==18){float t=q.w;ro=.86;sh=.5;wr=.1;if(t>9.)e=c*1.6;else if(t>3.5)c*=mix(.62,1.,step(.5,fract(H.x*11.)))*mix(.7,1.,step(.5,fract(H.y*11.)));else if(t>2.5)c*=mix(.62,1.,step(.4,fract(H.x*26.)));else c*=.86+.22*vn((H.xy+H.zz)*170.);}
 else if(slot==19){ro=.42;c*=.8+.4*vn(H.xy*40.);}else if(slot==21){ro=.42;sh=.4;c*=.5+.9*vn(vec2(H.x+H.z,H.y*.2)*90.);}else if(slot==22)ro=.08;
 vec3 l=lit(P,n,v,c,ro,me,.35+.65*ao*ao,wr);if(sh>0.)l+=c*fluence(P+n*.3)*pow(1.-max(dot(n,v),0.),3.)*sh;o=vec4(min(l+e,vec3(60.)),1.);}`;
  const DEPTH_FS=HEAD+'out vec4 o;void main(){o=vec4(1.);}';
  const GLASS_FS=HEAD+`in vec3 P,N,C,R;in vec2 U;flat in vec2 T;out vec4 o;`+VOLUME+LIGHTING+`void main(){vec3 n=normalize(N),v=normalize(cam-P);if(dot(n,v)<0.)n=-n;float nv=max(dot(n,v),0.),f=.035+.6*pow(1.-nv,5.);vec3 e=envAt(P,reflect(-v,n),.04);float sm=vn(P.xy*3.+P.z*3.);o=vec4(e*f*(.8+.4*sm)+C*fluence(P)*.03+C*R.z,f*.35+.015);}`;
  const QUAD_VS=HEAD+'out vec2 U;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);U=p;gl_Position=vec4(p*2.-1.,0.,1.);}';
  const WORLD=`uniform sampler2D depth;uniform mat4 ivp;uniform vec3 cam;vec3 world(vec2 u){float d=texture(depth,u).r;vec4 q=ivp*vec4(vec3(u,d)*2.-1.,1.);return q.xyz/q.w;}
`;
  const SSAO_FS=HEAD+'in vec2 U;out vec4 o;'+WORLD+`uniform mat4 vp;uniform vec2 px;
void main(){vec3 p=world(U),n=normalize(cross(dFdx(p),dFdy(p)));if(dot(n,cam-p)<0.)n=-n;float dist=length(cam-p);float a=0.,rn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
 for(int i=0;i<10;i++){float f=(float(i)+.5)/10.,t=float(i)*2.39996+rn,z=1.-f*.92,r=sqrt(max(0.,1.-z*z));vec3 up=abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0),x=normalize(cross(up,n)),y=cross(n,x);vec3 s=p+(x*cos(t)*r+y*sin(t)*r+n*z)*.42*(.2+.8*f)+n*.02;
  vec4 q=vp*vec4(s,1.);vec2 u=q.xy/q.w*.5+.5;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))continue;vec3 h=world(u);float ds=length(cam-s),dh=length(cam-h);a+=step(dh+.015+dist*.002,ds)*smoothstep(1.,.2,(ds-dh)/.9);}
 o=vec4(1.-a/10.*1.15,0.,0.,1.);}`;
  const FOG_FS=HEAD+'in vec2 U;out vec4 o;'+WORLD+VOLUME+`uniform float time,density;uniform int steps;
float n3(vec3 p){return sin(p.x*1.3+time*.13)*sin(p.y*2.1-time*.1)*sin(p.z*1.1+time*.09)*.5+.5;}
void main(){vec3 p=world(U),d=p-cam;float L=min(length(d),26.);d=normalize(d);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+time*.37)),dt=L/float(steps);vec3 a=vec3(0.);float T=1.;
 for(int i=0;i<steps;i++){vec3 q=cam+d*(float(i)+j)*dt;float k=density*(.45+1.1*n3(q))*(1.+.8*smoothstep(1.4,3.6,q.y));a+=fluence(q)*k*dt*T;T*=exp(-k*dt*.6);}o=vec4(a,T);}`;
  const BLUR_FS=HEAD+'in vec2 U;out vec4 o;uniform sampler2D src;uniform vec2 px;void main(){vec4 s=vec4(0.);for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++)s+=texture(src,U+(vec2(x,y)-.5)*px);o=s/16.;}';
  const DOWN_FS=HEAD+`in vec2 U;out vec4 o;uniform sampler2D src;uniform vec2 px;uniform float first;void main(){vec3 s=vec3(0.);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=texture(src,U+vec2(x,y)*px).rgb;float k=(x==0?2.:1.)*(y==0?2.:1.);if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.9,2.6,l);k/=1.+l*.25;}s+=c*k;w+=k;}o=vec4(s/w,1.);}`;
  const UP_FS=HEAD+`in vec2 U;out vec4 o;uniform sampler2D src;uniform vec2 px;uniform float gain;void main(){vec3 s=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture(src,U+vec2(x,y)*px*1.2).rgb*(x==0?2.:1.)*(y==0?2.:1.);o=vec4(s/16.*gain,1.);}`;
  const FINAL_FS=HEAD+`in vec2 U;out vec4 o;uniform sampler2D hdr,bloom,ao,fog;uniform float time,useAO,useFog,exposure,fade,calm,contrast;
vec3 aces(vec3 x){x*=.62;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 d=U-.5;float r2=dot(d,d),ca=calm>.5?0.:r2*.0045;vec3 c=vec3(texture(hdr,U+d*ca).r,texture(hdr,U).g,texture(hdr,U-d*ca).b);
 float l=max(c.r,max(c.g,c.b));if(useAO>.5)c*=mix(texture(ao,U).r,1.,smoothstep(.8,2.2,l));if(useFog>.5){vec4 f=texture(fog,U);c=c*f.a+f.rgb;}
 c+=texture(bloom,U).rgb*.34;c*=exposure*(1.-r2*.62);c=aces(c);float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,1.1);c=mix(c,c*c*(3.-2.*c),.22+contrast*.3);c=pow(c,vec3(1./2.2));
 float n=fract(sin(dot(gl_FragCoord.xy+fract(calm>.5?0.:time)*61.,vec2(12.9898,78.233)))*43758.5453);o=vec4(c*fade+(n-.5)*.014,1.);}`;
  const DUST_VS=HEAD+`layout(location=0) in vec4 aP;uniform mat4 vp;uniform float time,px,calm;uniform vec3 volO,volS;out vec4 K;flat out float S;void main(){float t=calm>.5?0.:time;vec3 p=volO+fract(aP.xyz+vec3(sin(t*.05+aP.w*6.),-t*.006*(.5+aP.w),cos(t*.04+aP.w*9.))*.03)*volS;K=vec4(p,aP.w);S=aP.w;gl_Position=vp*vec4(p,1.);gl_PointSize=clamp(px*(.006+.012*aP.w)/gl_Position.w,1.,9.);}`;
  const DUST_FS=HEAD+'in vec4 K;flat in float S;out vec4 o;uniform float time;'+VOLUME+'void main(){vec2 d=gl_PointCoord-.5;float a=smoothstep(.5,.0,length(d))*(.35+.65*sin(time*.7+S*40.)*.5+.3);o=vec4(fluence(K.xyz)*a*.55,0.);}';
  const SPARK_VS=HEAD+'layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;uniform mat4 vp;uniform float px;out vec4 C;void main(){C=aC;gl_Position=vp*vec4(aP.xyz,1.);gl_PointSize=clamp(px*aP.w/gl_Position.w,1.,60.);}';
  const SPARK_FS=HEAD+'in vec4 C;out vec4 o;void main(){vec2 d=abs(gl_PointCoord-.5);float a=smoothstep(.5,0.,length(d))+.6*smoothstep(.06,0.,min(d.x,d.y))*smoothstep(.5,.1,max(d.x,d.y));o=vec4(C.rgb*a*C.a,0.);}';

  /* ---------------- moteur ---------------- */
  function create(g){
    if(!g.getExtension('EXT_color_buffer_float')&&!g.getExtension('EXT_color_buffer_half_float'))throw Error('Cible HDR indisponible');
    g.getExtension('OES_texture_float_linear');const aniso=g.getExtension('EXT_texture_filter_anisotropic');
    const programs=[],owned={tex:new Set(),buf:new Set(),vao:new Set(),fbo:new Set(),rb:new Set()};
    const sh=(type,src)=>{const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);return s;};
    function program(vs,fs){const p=g.createProgram(),a=sh(g.VERTEX_SHADER,vs),b=sh(g.FRAGMENT_SHADER,fs);g.attachShader(p,a);g.attachShader(p,b);g.linkProgram(p);
      if(!g.getProgramParameter(p,g.LINK_STATUS)){const e=[g.getShaderInfoLog(a),g.getShaderInfoLog(b),g.getProgramInfoLog(p)].filter(Boolean).join(' | ');throw Error('Shader salle : '+e.slice(0,600));}
      g.deleteShader(a);g.deleteShader(b);const u={};for(let i=0,n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i<n;i++){const q=g.getActiveUniform(p,i),k=q.name.replace('[0]','');u[k]={l:g.getUniformLocation(p,q.name),t:q.type};}
      const o={p,u};programs.push(p);return o;}
    const SAMPLERS=new Set([g.SAMPLER_2D,g.SAMPLER_3D,g.SAMPLER_CUBE,g.SAMPLER_2D_ARRAY,g.SAMPLER_2D_SHADOW]);
    function use(pr,vals){g.useProgram(pr.p);for(const k in vals)set(pr,k,vals[k]);}
    function set(pr,k,v){const q=pr.u[k];if(!q)return;const T=q.t;
      if(T===g.FLOAT)g.uniform1f(q.l,v);else if(T===g.FLOAT_VEC2)g.uniform2fv(q.l,v);else if(T===g.FLOAT_VEC3)g.uniform3fv(q.l,v);else if(T===g.FLOAT_VEC4)g.uniform4fv(q.l,v);
      else if(T===g.FLOAT_MAT4)g.uniformMatrix4fv(q.l,false,v);else if(T===g.INT||SAMPLERS.has(T))g.uniform1i(q.l,v);}
    const bindTex=(unit,target,t)=>{g.activeTexture(g.TEXTURE0+unit);g.bindTexture(target,t);};
    const P={room:program(STATIC_VS,STATIC_FS),glass:program(STATIC_VS,GLASS_FS),skin:program(SKIN_VS,SKIN_FS),cast:program(SKIN_VS,DEPTH_FS),prop:program(PROP_VS,SKIN_FS),rig:program(RIG_VS,RIG_FS),rigcast:program(RIG_VS,DEPTH_FS),ssao:program(QUAD_VS,SSAO_FS),fog:program(QUAD_VS,FOG_FS),
      blur:program(QUAD_VS,BLUR_FS),down:program(QUAD_VS,DOWN_FS),up:program(QUAD_VS,UP_FS),final:program(QUAD_VS,FINAL_FS),dust:program(DUST_VS,DUST_FS),spark:program(SPARK_VS,SPARK_FS)};
    const keep=(set,x)=>{owned[set].add(x);return x;},emptyVao=keep('vao',g.createVertexArray());
    const drop=(set,x)=>{if(!x||!owned[set].delete(x))return;({tex:()=>g.deleteTexture(x),buf:()=>g.deleteBuffer(x),vao:()=>g.deleteVertexArray(x),fbo:()=>g.deleteFramebuffer(x),rb:()=>g.deleteRenderbuffer(x)})[set]();};
    function tex2D(w,h,fmt,filter,mips){const t=keep('tex',g.createTexture());g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,mips||1,fmt,w,h);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,mips>1?g.LINEAR_MIPMAP_LINEAR:filter);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,filter);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t;}
    function target(w,h,{fmt=g.RGBA16F,mips=1,depth=false}={}){const t=tex2D(w,h,fmt,g.LINEAR,mips),f=keep('fbo',g.createFramebuffer());g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);
      const o={t,f,w,h,mips};if(depth){o.rb=keep('rb',g.createRenderbuffer());g.bindRenderbuffer(g.RENDERBUFFER,o.rb);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,o.rb);}
      if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Cible de rendu incomplète');return o;}
    const freeTarget=o=>{if(!o)return;drop('tex',o.t);drop('tex',o.d);drop('fbo',o.f);drop('rb',o.rb);drop('rb',o.cb);};
    let T=null,Q=QUALITY.moyenne,shadow=null,env=null,room=null,dust=null,spark=null;const stats={frames:0,draws:0,triangles:0,targetBytes:0};

    function setQuality(name){const q=QUALITY[name]||QUALITY.moyenne;if(q===Q&&T)return;Q=q;freeTargets();}
    function freeTargets(){if(!T)return;for(const o of [T.main,T.res,T.refl,T.ao,T.ao2,T.fog,T.fog2,...T.bloom])freeTarget(o);T=null;if(shadow){freeTarget(shadow);shadow=null;}}
    function ensureTargets(w,h){
      w=Math.max(16,w);h=Math.max(16,h);if(T&&T.w===w&&T.h===h)return;freeTargets();
      const half=(k,min=8)=>[Math.max(min,Math.round(w*k)),Math.max(min,Math.round(h*k))];T={w,h,bloom:[]};
      const res=target(w,h);res.d=tex2D(w,h,g.DEPTH_COMPONENT24,g.NEAREST);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,res.d,0);T.res=res;
      const ms=Math.min(Q.msaa,g.getInternalformatParameter?.(g.RENDERBUFFER,g.RGBA16F,g.SAMPLES)?.[0]||0);
      if(ms>1){const f=keep('fbo',g.createFramebuffer()),cb=keep('rb',g.createRenderbuffer()),rb=keep('rb',g.createRenderbuffer());g.bindFramebuffer(g.FRAMEBUFFER,f);
        g.bindRenderbuffer(g.RENDERBUFFER,cb);g.renderbufferStorageMultisample(g.RENDERBUFFER,ms,g.RGBA16F,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.RENDERBUFFER,cb);
        g.bindRenderbuffer(g.RENDERBUFFER,rb);g.renderbufferStorageMultisample(g.RENDERBUFFER,ms,g.DEPTH_COMPONENT24,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,rb);
        T.main={f,cb,rb,w,h};if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){freeTarget(T.main);T.main=null;}}
      const [rw,rh]=half(Q.reflect);T.refl=target(rw,rh,{mips:Math.floor(Math.log2(Math.max(rw,rh))),depth:true});
      const [aw,ah]=half(.5);if(Q.ssao){T.ao=target(aw,ah,{fmt:g.RGBA8});T.ao2=target(aw,ah,{fmt:g.RGBA8});}
      if(Q.fog){const [fw,fh]=half(.34);T.fog=target(fw,fh);T.fog2=target(fw,fh);}
      for(let i=0,k=.5;i<Q.bloom;i++,k*=.5)T.bloom.push(target(...half(k,2)));
      stats.targetBytes=Math.round(w*h*(8+4+(T.main?ms*12:0))+rw*rh*12+(Q.ssao?aw*ah*8:0)+w*h*8*.34);
      if(Q.shadow){const t=tex2D(Q.shadow,Q.shadow,g.DEPTH_COMPONENT24,g.LINEAR),f=keep('fbo',g.createFramebuffer());g.bindTexture(g.TEXTURE_2D,t);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_FUNC,g.LEQUAL);
        g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,t,0);g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);shadow={t,f,w:Q.shadow,h:Q.shadow};}
    }
    function staticVao(data){const vao=keep('vao',g.createVertexArray()),buf=keep('buf',g.createBuffer());g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);
      let o=0;for(const [i,n] of [[0,3],[1,3],[2,2],[3,3],[4,3],[5,2]]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,STRIDE*4,o);o+=n*4;}g.bindVertexArray(null);return {vao,buf,count:data.length/STRIDE};}
    function texArray(w,h,n,mips){const t=keep('tex',g.createTexture());g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_2D_ARRAY,t);g.texStorage3D(g.TEXTURE_2D_ARRAY,mips?Math.floor(Math.log2(Math.max(w,h)))+1:1,g.RGBA8,w,h,Math.max(1,n));
      g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_MIN_FILTER,mips?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
      if(mips&&aniso)g.texParameterf(g.TEXTURE_2D_ARRAY,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);return {t,w,h,n,mips};}
    function putLayer(a,layer,source){g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_2D_ARRAY,a.t);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,layer,a.w,a.h,1,g.RGBA,g.UNSIGNED_BYTE,source);}
    const mipLayer=a=>{g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_2D_ARRAY,a.t);g.generateMipmap(g.TEXTURE_2D_ARRAY);};
    function volumeTextures(v){return v.sh.map(d=>{const t=keep('tex',g.createTexture());g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_3D,t);g.texImage3D(g.TEXTURE_3D,0,g.RGBA16F,v.nx,v.ny,v.nz,0,g.RGBA,g.FLOAT,d);
      for(const [k,x] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_R,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_3D,k,x);return t;});}
    /* r : {mesh, glass, volume, art, screens, carpet, center} */
    function setRoom(r){
      clearRoom();room={...r,s:staticVao(r.mesh),gl:r.glass?.length?staticVao(r.glass):null,vol:volumeTextures(r.volume),parts:Object.fromEntries(Object.entries(r.parts||{}).map(([k,d])=>[k,staticVao(d)])),size:r.volume.size,origin:r.volume.origin};
      room.mesh=room.glass=room.volume=null;captureEnv();
    }
    function clearRoom(){if(!room)return;for(const o of [room.s,room.gl,...Object.values(room.parts)])if(o){drop('vao',o.vao);drop('buf',o.buf);}room.vol.forEach(t=>drop('tex',t));drop('tex',room.art?.t);drop('tex',room.screens?.t);if(env){drop('tex',env.t);env=null;}room=null;}
    function common(extra){return {volO:room.origin,volS:room.size,shR:0,shG:1,shB:2,env:3,shadowMap:4,art:5,screens:6,refl:7,base:8,nrm:9,mask:12,dress:0,...extra};}
    function bindRoom(){room.vol.forEach((t,i)=>bindTex(i,g.TEXTURE_3D,t));bindTex(3,g.TEXTURE_CUBE_MAP,env?.t||null);bindTex(4,g.TEXTURE_2D,shadow?.t||null);bindTex(5,g.TEXTURE_2D_ARRAY,room.art.t);bindTex(6,g.TEXTURE_2D_ARRAY,room.screens.t);}
    let blackCube=null;
    function captureEnv(){
      const n=128,mips=7;blackCube??=(()=>{const t=keep('tex',g.createTexture());g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_CUBE_MAP,t);g.texStorage2D(g.TEXTURE_CUBE_MAP,1,g.RGBA8,1,1);return t;})();
      const t=keep('tex',g.createTexture());g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_CUBE_MAP,t);g.texStorage2D(g.TEXTURE_CUBE_MAP,mips,g.RGBA16F,n,n);
      g.texParameteri(g.TEXTURE_CUBE_MAP,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_CUBE_MAP,g.TEXTURE_MAG_FILTER,g.LINEAR);
      const f=g.createFramebuffer(),rb=g.createRenderbuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.bindRenderbuffer(g.RENDERBUFFER,rb);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,n,n);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,rb);
      env={t:blackCube};bindRoom();g.viewport(0,0,n,n);g.enable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.disable(g.BLEND);g.depthMask(true);
      const proj=M.persp(Math.PI/2,1,.05,120),D=[[[1,0,0],[0,-1,0]],[[-1,0,0],[0,-1,0]],[[0,1,0],[0,0,1]],[[0,-1,0],[0,0,-1]],[[0,0,1],[0,-1,0]],[[0,0,-1],[0,-1,0]]];
      D.forEach(([d,u],i)=>{g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_CUBE_MAP_POSITIVE_X+i,t,0);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
        use(P.room,common({vp:M.mul(proj,M.look(room.center,d,u)),cam:room.center,envP:room.center,envMip:0,time:0,shadowOn:0,mirror:1,simple:1,res:[n,n],carpetA:room.carpet[0],carpetB:room.carpet[1]}));g.bindVertexArray(room.s.vao);g.drawArrays(g.TRIANGLES,0,room.s.count);});
      g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_CUBE_MAP,t);g.generateMipmap(g.TEXTURE_CUBE_MAP);g.bindFramebuffer(g.FRAMEBUFFER,null);g.deleteFramebuffer(f);g.deleteRenderbuffer(rb);env={t,mips};
    }
    /* ---- personnages ---- */
    function uploadModel(m,images){
      const D=m.data,vao=keep('vao',g.createVertexArray()),bufs=[];g.bindVertexArray(vao);
      const attr=(i,data,n,type,normed,int)=>{const b=keep('buf',g.createBuffer());bufs.push(b);g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);g.enableVertexAttribArray(i);if(int)g.vertexAttribIPointer(i,n,type,0,0);else g.vertexAttribPointer(i,n,type,normed,0,0);};
      attr(0,D.pos,4,g.UNSIGNED_SHORT,true);attr(1,D.nrm,4,g.BYTE,true);attr(2,D.uv,2,g.UNSIGNED_SHORT,true);attr(3,D.joints,4,g.UNSIGNED_BYTE,false,true);attr(4,D.weights,4,g.UNSIGNED_BYTE,true);
      const ib=keep('buf',g.createBuffer());bufs.push(ib);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,D.index,g.STATIC_DRAW);g.bindVertexArray(null);
      const tx=images.map(im=>{const t=keep('tex',g.createTexture());g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);if(aniso)g.texParameterf(g.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);return t;});
      return {vao,bufs,tx,lods:m.lods,boxO:m.boxO,boxS:m.boxS,free(){drop('vao',vao);bufs.forEach(b=>drop('buf',b));tx.forEach(t=>drop('tex',t));}};
    }
    /* Peluches et figurines : un modèle, plusieurs exemplaires [x,y,z,lacet, taille, bascule, 0]. */
    function propBatch(model,list){const vao=keep('vao',g.createVertexArray()),ib=keep('buf',g.createBuffer());g.bindVertexArray(vao);
      for(const [i,b,n,t] of [[0,model.bufs[0],4,g.UNSIGNED_SHORT],[1,model.bufs[1],4,g.BYTE],[2,model.bufs[2],2,g.UNSIGNED_SHORT]]){g.bindBuffer(g.ARRAY_BUFFER,b);g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,t,true,0,0);}
      g.bindBuffer(g.ARRAY_BUFFER,ib);g.bufferData(g.ARRAY_BUFFER,new Float32Array(list.flat()),g.STATIC_DRAW);for(const [i,n,o] of [[3,4,0],[4,3,16]]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,28,o);g.vertexAttribDivisor(i,1);}
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,model.bufs.at(-1));g.bindVertexArray(null);return {vao,ib,model,count:list.length};}
    const freeBatch=b=>{if(b){drop('vao',b.vao);drop('buf',b.ib);}};
    function drawProps(list,vals){if(!list?.length)return;use(P.prop,vals);for(const b of list){const m=b.model;set(P.prop,'boxO',m.boxO);set(P.prop,'boxS',m.boxS);bindTex(8,g.TEXTURE_2D,m.tx[0]);bindTex(9,g.TEXTURE_2D,m.tx[1]||m.tx[0]);const l=m.lods.at(-1);g.bindVertexArray(b.vao);g.drawElementsInstanced(g.TRIANGLES,l[1],g.UNSIGNED_SHORT,l[0]*2,b.count);stats.draws++;stats.triangles+=l[1]/3*b.count;}}
    /* ---- modèles de la ville : un tampon par lot, un tableau d'attributs par maillage ---- */
    const packs=new Map(),rootB=new Float32Array(12);
    function addPack(name,m){removePack(name);const vb=keep('buf',g.createBuffer()),ib=keep('buf',g.createBuffer());g.bindVertexArray(null);g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,m.data.v,g.STATIC_DRAW);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,m.data.i,g.STATIC_DRAW);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,null);packs.set(name,{vb,ib,meshes:m.meshes,vao:new Map()});}
    function removePack(name){const p=packs.get(name);if(!p)return;for(const v of p.vao.values())drop('vao',v);drop('buf',p.vb);drop('buf',p.ib);packs.delete(name);}
    function packVao(p,name){let v=p.vao.get(name);if(v)return v;const o=p.meshes[name].v[0]*16;v=keep('vao',g.createVertexArray());g.bindVertexArray(v);g.bindBuffer(g.ARRAY_BUFFER,p.vb);for(const [i,n,t,nr,at] of [[0,3,g.UNSIGNED_SHORT,true,0],[1,2,g.UNSIGNED_BYTE,false,6],[2,3,g.BYTE,true,8],[3,3,g.UNSIGNED_BYTE,false,11]]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,t,nr,16,o+at);}g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,p.ib);p.vao.set(name,v);return v;}
    function drawRigs(pr,list,vals,bias=0){if(!list?.length)return;use(pr,vals);const u=pr.u,v4=(k,a)=>u[k]&&g.uniform4fv(u[k].l,a);
      for(const q of list){const p=packs.get(q.pack),m=p?.meshes[q.name];if(!m||(bias&&q.ghost))continue;const l=m.lods[Math.min(m.lods.length-1,q.lod+bias)];g.bindVertexArray(packVao(p,q.name));set(pr,'boxO',m.o);set(pr,'boxS',m.s);v4('bones',q.bones);rootB.set(q.root);v4('root',rootB);
        if(pr===P.rig){v4('pal',q.pal);set(pr,'lamps',q.lamps||[0,0,0,0]);set(pr,'cut',q.cut?1:0);set(pr,'fade',q.fade||0);}g.drawElements(g.TRIANGLES,l[1],g.UNSIGNED_SHORT,(m.i[0]+l[0])*2);stats.draws++;stats.triangles+=l[1]/3;}}
    /* Pièces mobiles (pinces, boule à facettes) : maillages statiques déplacés par un uniforme. */
    function drawMovers(f){for(const o of f.movers||[]){const m=room.parts[o.part];if(!m)continue;set(P.room,'obj',o.at);g.bindVertexArray(m.vao);g.drawArrays(g.TRIANGLES,0,m.count);stats.draws++;}set(P.room,'obj',[0,0,0,0]);}
    function drawSkins(pr,list,vals,lodBias=0){if(!list.length)return;use(pr,vals);
      for(const c of list)for(const q of c.pieces?.[Math.min(2,(c.lod||0)+lodBias)]||[{model:c.model,bones:c.bones}]){const m=q.model;g.uniform4fv(pr.u.bones.l,q.bones);set(pr,'boxO',m.boxO);set(pr,'boxS',m.boxS);set(pr,'place',c.place);set(pr,'size',c.size||1);set(pr,'glow',q.glow||c.glow||0);
        if(pr===P.skin){bindTex(8,g.TEXTURE_2D,m.tx[0]);bindTex(9,g.TEXTURE_2D,m.tx[1]);const t=q.tint&&m.tx[2];set(pr,'dress',t?1:0);if(t){bindTex(12,g.TEXTURE_2D,m.tx[2]);g.uniform4fv(pr.u.tint.l,q.tint);g.uniform3fv(pr.u.tref.l,q.ref);g.uniform4fv(pr.u.dye.l,q.dye);for(const k of ['dyeP','hairO','weave','weaveC'])g.uniform4fv(pr.u[k].l,q[k]);}}
        const l=q.range||m.lods[Math.min(m.lods.length-1,(c.lod||0)+lodBias)];g.bindVertexArray(m.vao);g.drawElements(g.TRIANGLES,l[1],g.UNSIGNED_SHORT,l[0]*2);stats.draws++;stats.triangles+=l[1]/3;}}
    const quad=(pr,to,vals)=>{g.bindFramebuffer(g.FRAMEBUFFER,to?to.f:null);g.viewport(0,0,to?to.w:g.canvas.width,to?to.h:g.canvas.height);use(pr,vals);g.drawArrays(g.TRIANGLES,0,3);stats.draws++;};
    /* f : {eye,dir,fov,time,skins,sparks,exposure,fade,calm,contrast} */
    function render(f){
      if(!room)return false;const cw=g.canvas.width,ch=g.canvas.height,dpr=cw/Math.max(1,g.canvas.clientWidth),k=Math.min(1,Q.scale/dpr)*(f.scale||1);
      ensureTargets(Math.round(cw*k),Math.round(ch*k));stats.frames++;stats.draws=0;stats.triangles=0;
      const proj=M.persp(f.fov,cw/ch,.05,120),view=M.look(f.eye,f.dir,[0,1,0]),vp=M.mul(proj,view),skins=f.skins||[];
      const all={cam:f.eye,envP:room.center,envMip:env.mips-1,time:f.calm?0:f.time,carpetA:room.carpet[0],carpetB:room.carpet[1]};
      g.disable(g.BLEND);g.enable(g.DEPTH_TEST);g.depthMask(true);g.depthFunc(g.LEQUAL);g.disable(g.CULL_FACE);g.colorMask(true,true,true,true);g.disable(g.SCISSOR_TEST);g.disable(g.STENCIL_TEST);
      let sVP=new Float32Array(16);
      if(shadow){bindTex(4,g.TEXTURE_2D,null);const c=[f.eye[0]+f.dir[0]*5,0,f.eye[2]+f.dir[2]*5],d=norm([.24,-1,.16]);sVP=M.mul(M.ortho(20,20,.1,20),M.look([c[0]-d[0]*10,c[1]-d[1]*10,c[2]-d[2]*10],d,[0,0,1]));
        g.bindFramebuffer(g.FRAMEBUFFER,shadow.f);g.viewport(0,0,shadow.w,shadow.h);g.clear(g.DEPTH_BUFFER_BIT);drawSkins(P.cast,skins,{vp:sVP,mirror:1},1);drawRigs(P.rigcast,f.rigs,{vp:sVP,mirror:1},1);}
      bindRoom();const lightVals=common({...all,shadowVP:sVP,shadowOn:shadow?1:0});
      // reflet du sol : la salle retournée sous y = 0
      bindTex(12,g.TEXTURE_2D,null);bindTex(7,g.TEXTURE_2D,null);g.bindFramebuffer(g.FRAMEBUFFER,T.refl.f);g.viewport(0,0,T.refl.w,T.refl.h);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
      use(P.room,{...lightVals,vp,mirror:-1,simple:1,res:[T.refl.w,T.refl.h]});g.bindVertexArray(room.s.vao);g.drawArrays(g.TRIANGLES,0,room.s.count);stats.draws++;drawMovers(f);
      drawSkins(P.skin,skins.filter(s=>s.near),{...lightVals,vp,mirror:-1,simple:1},1);
      drawRigs(P.rig,f.rigs,{...lightVals,vp,mirror:-1},1);
      bindTex(7,g.TEXTURE_2D,T.refl.t);g.generateMipmap(g.TEXTURE_2D);
      const main=T.main||T.res;g.bindFramebuffer(g.FRAMEBUFFER,main.f);g.viewport(0,0,T.w,T.h);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
      use(P.room,{...lightVals,vp,mirror:1,simple:0,res:[T.w,T.h]});g.bindVertexArray(room.s.vao);g.drawArrays(g.TRIANGLES,0,room.s.count);stats.draws++;stats.triangles+=room.s.count/3;drawMovers(f);drawProps(f.props,{...lightVals,vp,mirror:1,simple:1,glow:0});
      drawSkins(P.skin,skins,{...lightVals,vp,mirror:1,simple:0});drawRigs(P.rig,f.rigs,{...lightVals,vp,mirror:1});
      g.enable(g.BLEND);g.depthMask(false);
      if(room.gl){g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);use(P.glass,{...lightVals,vp,mirror:1});g.bindVertexArray(room.gl.vao);g.drawArrays(g.TRIANGLES,0,room.gl.count);stats.draws++;}
      g.blendFunc(g.ONE,g.ONE);drawDust(vp,f);drawSparks(vp,f);g.disable(g.BLEND);g.depthMask(true);
      if(T.main){g.bindFramebuffer(g.READ_FRAMEBUFFER,T.main.f);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,T.res.f);g.blitFramebuffer(0,0,T.w,T.h,0,0,T.w,T.h,g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT,g.NEAREST);}
      // image
      g.disable(g.DEPTH_TEST);g.bindVertexArray(emptyVao);const ivp=M.inv(vp);
      if(T.ao||T.fog)bindTex(10,g.TEXTURE_2D,T.res.d);
      if(T.ao){quad(P.ssao,T.ao,{depth:10,ivp,vp,cam:f.eye,px:[1/T.ao.w,1/T.ao.h]});bindTex(11,g.TEXTURE_2D,T.ao.t);quad(P.blur,T.ao2,{src:11,px:[1/T.ao.w,1/T.ao.h]});}
      if(T.fog){quad(P.fog,T.fog,common({depth:10,ivp,cam:f.eye,time:f.calm?0:f.time,density:f.haze??.028,steps:Q.fog}));bindTex(11,g.TEXTURE_2D,T.fog.t);quad(P.blur,T.fog2,{src:11,px:[1/T.fog.w,1/T.fog.h]});}
      let src=T.res;T.bloom.forEach((b,i)=>{bindTex(11,g.TEXTURE_2D,src.t);quad(P.down,b,{src:11,px:[1/src.w,1/src.h],first:i?0:1});src=b;});
      g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);for(let i=T.bloom.length-1;i>0;i--){const b=T.bloom[i];bindTex(11,g.TEXTURE_2D,b.t);quad(P.up,T.bloom[i-1],{src:11,px:[1/b.w,1/b.h],gain:.8});}g.disable(g.BLEND);
      bindTex(11,g.TEXTURE_2D,T.res.t);bindTex(12,g.TEXTURE_2D,T.bloom[0].t);bindTex(13,g.TEXTURE_2D,T.ao2?.t||null);bindTex(14,g.TEXTURE_2D,T.fog2?.t||null);
      quad(P.final,null,{hdr:11,bloom:12,ao:13,fog:14,useAO:T.ao?1:0,useFog:T.fog?1:0,time:f.time,exposure:f.exposure??1,fade:f.fade??1,calm:f.calm?1:0,contrast:f.contrast?1:0});
      return true;
    }
    function drawDust(vp,f){if(!dust){const d=new Float32Array(420*4);let s=7;for(let i=0;i<d.length;i++){s=(s*16807)%2147483647;d[i]=s/2147483647;}const vao=keep('vao',g.createVertexArray()),buf=keep('buf',g.createBuffer());g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,d,g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,0,0);dust={vao};}
      use(P.dust,common({vp,time:f.time,px:T.h,calm:f.calm?1:0}));g.bindVertexArray(dust.vao);g.drawArrays(g.POINTS,0,Q.dust);stats.draws++;}
    function drawSparks(vp,f){const d=f.sparks;if(!d?.length)return;if(!spark){const vao=keep('vao',g.createVertexArray()),buf=keep('buf',g.createBuffer());g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,1024*32,g.DYNAMIC_DRAW);for(const i of [0,1]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,4,g.FLOAT,false,32,i*16);}spark={vao,buf};}
      const n=Math.min(1024,d.length/8|0);g.bindVertexArray(spark.vao);g.bindBuffer(g.ARRAY_BUFFER,spark.buf);g.bufferSubData(g.ARRAY_BUFFER,0,d.subarray?d.subarray(0,n*8):new Float32Array(d.slice(0,n*8)));use(P.spark,{vp,px:T.h});g.drawArrays(g.POINTS,0,n);stats.draws++;}
    /* Rend le contexte au moteur natif : son `resize` ne repose la fenêtre que si la taille change. */
    function restore(nativeVao){for(let i=15;i>=0;i--){g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,null);g.bindTexture(g.TEXTURE_2D_ARRAY,null);g.bindTexture(g.TEXTURE_3D,null);g.bindTexture(g.TEXTURE_CUBE_MAP,null);}
      g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindRenderbuffer(g.RENDERBUFFER,null);g.viewport(0,0,g.canvas.width,g.canvas.height);g.enable(g.DEPTH_TEST);g.depthFunc(g.LESS);g.depthMask(true);g.disable(g.BLEND);g.enable(g.CULL_FACE);g.cullFace(g.BACK);g.bindVertexArray(nativeVao||null);}
    function dispose(){freeTargets();clearRoom();for(const k of Object.keys(owned))for(const x of [...owned[k]])drop(k,x);programs.forEach(p=>g.deleteProgram(p));}
    return {setQuality,addPack,removePack,setRoom,clearRoom,freeTargets,texArray,putLayer,mipLayer,dropArray:a=>drop('tex',a?.t),uploadModel,propBatch,freeBatch,render,restore,dispose,stats,get room(){return room;},live:()=>Object.fromEntries(Object.entries(owned).map(([k,s])=>[k,s.size]))};
  }
  const API=Object.freeze({version:'0.79.0',STRIDE,MAT,QUALITY,Mesh,bake,bakeSteps,segmentHits,parseModel,samplePose,blendPose,skinMatrices,bindMatrices,DRESS,M,create});
  root.__SOMA_VENUE79_ENGINE__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
