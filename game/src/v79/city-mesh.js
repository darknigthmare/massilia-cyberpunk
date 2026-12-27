/* SOMA v79 — géométrie de la ville pour le moteur dédié (fonctions pures).
 * - `pack` : recopie sans la déformer la géométrie native d'une cellule dans un format compact indexé (24 octets par
 *   sommet au lieu de 36), rangée par blocs de 42 m et par taille de triangle ; le LOD proche saute les petits triangles
 *   au loin, il ne déplace aucun sommet.
 * - `farCell` : volume éloigné d'une cellule non construite : emprises OSM et hauteurs du jeu, toit plat, sans ouverture.
 * - `terrain` : le relief IGN déjà embarqué, au pas d'origine ; un nœud sans donnée reste un trou.
 * - `lights` / `splat` : éclairement des surfaces émissives déjà présentes, réparti dans une grille. */
(function(root){
  'use strict';
  const STRIDE=24,TILE=42,BUCKETS=3,FAR_STRIDE=20;
  const MAT=Object.freeze({divers:0,mur:1,vitre:2,fenetre:3,neon:4,sol:5,chaussee:6,eau:7,toit:8,vegetal:9,acteur:12});
  const LOD=Object.freeze({small:95,medium:330}); // m : au-delà, triangles < 0,5 m puis < 2,5 m omis

  /* `top` : altitude la plus haute du triangle. Le relief source est plat au niveau zéro sur l'eau : sans plan d'eau natif, ces mailles de sol sont donc la mer. */
  function classify(r,g,b,ny,layer,area,quad,top=1e9){
    if(!layer&&ny>.998&&top<=.02&&area>4)return MAT.eau;
    const m=Math.max(r,g,b);if(m>=1.25)return quad&&area>.12&&Math.abs(ny)<.3?MAT.fenetre:MAT.neon;
    if(layer>0||ny>.72){
      if(b>r*1.9&&b>g*.95&&m<.6&&area>4)return MAT.eau;if(g>r*1.12&&g>b*1.12)return MAT.vegetal;
      if(layer>0)return m<.27?MAT.chaussee:MAT.sol;return area>1.2?(r>b*1.04&&g>=b*.98?MAT.toit:MAT.sol):MAT.divers;}
    if(Math.abs(ny)<.3){if(m<.12&&area>.1&&area<9&&b>r)return MAT.vitre;if(area>2.2)return MAT.mur;}
    if(ny>.2&&area>3)return MAT.toit;return MAT.divers;
  }

  /* `skip(x,y,z)` : triangle horizontal remplacé par une surface mesurée. `drop[t]` : triangle dont un modèle prend la place à l'image. */
  function* packSteps(a,{slice=24000,w=250,h=250,skip=null,drop=null,dry=0}={}){
    if(!(a instanceof Float32Array)||a.length%27)throw TypeError('Géométrie de cellule invalide');
    const tris=a.length/27,nx=Math.max(1,Math.ceil((w+8)/TILE)),nz=Math.max(1,Math.ceil((h+8)/TILE)),chunks=nx*nz,key=new Uint16Array(tris);
    const F=new Float32Array(tris*3*6),U8=new Uint8Array(F.buffer),I=new Int8Array(F.buffer),index=new Uint32Array(tris*3),count=new Uint32Array(chunks*BUCKETS+1);
    const box=new Float32Array(chunks*6);for(let i=0;i<chunks;i++)box.set([1e9,1e9,1e9,-1e9,-1e9,-1e9],i*6);
    const glow=new Map();let nv=0,quads=0;const vid=[0,0,0,0];
    const put=(o,mat,layer,nl,u,v,qw,qh)=>{const f=nv*6,b=nv*24;F[f]=a[o];F[f+1]=a[o+1];F[f+2]=a[o+2];
      I[b+12]=Math.round(Math.max(-1,Math.min(1,a[o+3]/nl))*127);I[b+13]=Math.round(Math.max(-1,Math.min(1,a[o+4]/nl))*127);I[b+14]=Math.round(Math.max(-1,Math.min(1,a[o+5]/nl))*127);I[b+15]=layer;
      U8[b+16]=Math.min(255,Math.max(0,a[o+6]*127.5));U8[b+17]=Math.min(255,Math.max(0,a[o+7]*127.5));U8[b+18]=Math.min(255,Math.max(0,a[o+8]*127.5));U8[b+19]=mat*16;
      U8[b+20]=u*255;U8[b+21]=v*255;U8[b+22]=Math.min(255,Math.round(qw*10));U8[b+23]=Math.min(255,Math.round(qh*10));return nv++;};
    let t=0,work=0,m=0;
    while(t<tris){if(drop&&drop[t]){t++;continue;}
      const o=t*27,nl=Math.hypot(a[o+3],a[o+4],a[o+5])||1,layer=nl>16.5&&nl<26.5?Math.floor(nl-16+.5):0,n1=layer?nl:Math.max(nl,1e-6),ny=a[o+4]/n1;
      if(skip&&ny>.99&&!layer&&skip((a[o]+a[o+9]+a[o+18])/3,(a[o+1]+a[o+10]+a[o+19])/3,(a[o+2]+a[o+11]+a[o+20])/3)){t++;if(++work>=slice){work=0;yield t/tris;}continue;}
      const ux=a[o+9]-a[o],uy=a[o+10]-a[o+1],uz=a[o+11]-a[o+2],vx=a[o+18]-a[o],vy=a[o+19]-a[o+1],vz=a[o+20]-a[o+2];
      let area=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2,quad=false;
      if(t+1<tris){const q=o+27;quad=a[q]===a[o]&&a[q+1]===a[o+1]&&a[q+2]===a[o+2]&&a[q+9]===a[o+18]&&a[q+10]===a[o+19]&&a[q+11]===a[o+20]&&a[q+4]===a[o+4]&&a[q+6]===a[o+6]&&a[q+7]===a[o+7]&&a[q+8]===a[o+8];}
      if(quad)area*=2;
      const kind=classify(a[o+6],a[o+7],a[o+8],ny,layer,area,quad,dry?9:Math.max(a[o+1],a[o+10],a[o+19])),mat=dry>1&&(kind===MAT.eau||kind===MAT.vegetal)?MAT.sol:kind/* lieu fermé : ni mer ni herbe */,size=Math.sqrt(area),bucket=mat===MAT.neon||layer?0:size>=2.5?0:size>=.5?1:2;
      const cx=(a[o]+a[o+18])/2,cy=(a[o+1]+a[o+19])/2,cz=(a[o+2]+a[o+20])/2,ix=Math.max(0,Math.min(nx-1,Math.floor((cx+w/2+4)/TILE))),iz=Math.max(0,Math.min(nz-1,Math.floor((cz+h/2+4)/TILE))),c=iz*nx+ix,k=c*BUCKETS+bucket;
      const n=quad?4:3;let w1=0,h1=0,flip=false;
      if(quad){quads++;w1=Math.hypot(ux,uy,uz);h1=Math.hypot(a[o+18]-a[o+9],a[o+19]-a[o+10],a[o+20]-a[o+11]);flip=Math.abs(ny)<.3&&a[o+1]>a[o+19];}
      for(let i=0;i<n;i++){const p=i<3?o+i*9:o+45,u=i===1||i===2?1:0,v0=i>=2?1:0;vid[i]=put(p,mat,layer,n1,quad?u:0,quad?(flip?1-v0:v0):0,w1,h1);
        for(let q=0;q<3;q++){const v=a[p+q],b=c*6+q;if(v<box[b])box[b]=v;if(v>box[b+3])box[b+3]=v;}}
      index[m*3]=vid[0];index[m*3+1]=vid[1];index[m*3+2]=vid[2];key[m++]=k;count[k+1]+=3;
      if(quad){index[m*3]=vid[0];index[m*3+1]=vid[2];index[m*3+2]=vid[3];key[m++]=k;count[k+1]+=3;}
      if(mat===MAT.fenetre||mat===MAT.neon){const fam=a[o+6]>1.2?(a[o+8]>1?2:0):1,g=Math.floor(cx/6)+','+Math.floor(cy/5)+','+Math.floor(cz/6)+','+fam+','+Math.round(a[o+3]/n1)+','+Math.round(a[o+5]/n1);
        let e=glow.get(g);if(!e)glow.set(g,e={x:0,y:0,z:0,nx:0,nz:0,area:0,r:a[o+6],g:a[o+7],b:a[o+8],fam});e.x+=cx*area;e.y+=cy*area;e.z+=cz*area;e.nx+=a[o+3]/n1*area;e.nz+=a[o+5]/n1*area;e.area+=area;}
      t+=quad?2:1;if(++work>=slice){work=0;yield t/tris;}
    }
    for(let i=1;i<count.length;i++)count[i]+=count[i-1];
    const sorted=new Uint32Array(m*3),at=count.slice();
    for(let i=0;i<m;i++){const k=key[i],p=at[k];sorted[p]=index[i*3];sorted[p+1]=index[i*3+1];sorted[p+2]=index[i*3+2];at[k]=p+3;}
    yield 1;
    const list=[];for(let c=0;c<chunks;c++){const s=c*BUCKETS;if(count[s+BUCKETS]>count[s])list.push({box:Array.from(box.subarray(c*6,c*6+6)),start:count[s],end:[count[s+1],count[s+2],count[s+3]]});}
    const lights=[...glow.values()].filter(e=>e.area>.1).map(e=>{const l=Math.hypot(e.nx,e.nz)||1;return {x:e.x/e.area,y:e.y/e.area,z:e.z/e.area,nx:e.nx/l,nz:e.nz/l,area:e.area,rgb:[e.r,e.g,e.b],neon:e.fam!==0};});
    return {vertices:new Uint8Array(F.buffer.slice(0,nv*STRIDE)),index:sorted,chunks:list,lights,triangles:m,replaced:tris-m,quads,count:nv,sourceBytes:a.byteLength};
  }
  const run=it=>{let r;do r=it.next();while(!r.done);return r.value;},pack=(a,o)=>run(packSteps(a,{slice:Infinity,...o}));

  /* items : [{walls:[[x,z],[x,z]][], roof:[[x,z]×3][], base, height, floor, wall:[r,g,b], tile:[r,g,b], seed}] en mètres, repère commun. */
  function farCell(items){
    let nv=0,ni=0;const list=items.map(b=>({b,size:b.area||0})).sort((p,q)=>q.b.height*Math.sqrt(q.size)-p.b.height*Math.sqrt(p.size)).map(q=>q.b);
    for(const b of list){nv+=b.walls.length*4+b.roof.length*3;ni+=b.walls.length*6+b.roof.length*3;}
    const F=new Float32Array(nv*5),I=new Int8Array(F.buffer),U=new Uint8Array(F.buffer),index=new Uint32Array(ni),box=[1e9,1e9,1e9,-1e9,-1e9,-1e9];let v=0,n=0,major=0;
    const put=(x,y,z,nx,ny,nz,c,mat)=>{const f=v*5,b=v*20;F[f]=x;F[f+1]=y;F[f+2]=z;I[b+12]=nx*127;I[b+13]=ny*127;I[b+14]=nz*127;I[b+15]=mat;U[b+16]=Math.min(255,c[0]*127.5);U[b+17]=Math.min(255,c[1]*127.5);U[b+18]=Math.min(255,c[2]*127.5);U[b+19]=0;
      if(x<box[0])box[0]=x;if(y<box[1])box[1]=y;if(z<box[2])box[2]=z;if(x>box[3])box[3]=x;if(y>box[4])box[4]=y;if(z>box[5])box[5]=z;return v++;};
    for(const b of list){const y0=b.base+(b.floor||0),y1=b.base+b.height;
      for(const [p,q] of b.walls){const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);if(l<.05)continue;const nx=dz/l,nz=-dx/l,a=put(p[0],y0-(b.floor?0:3),p[1],nx,0,nz,b.wall,MAT.mur);put(q[0],y0-(b.floor?0:3),q[1],nx,0,nz,b.wall,MAT.mur);put(q[0],y1,q[1],nx,0,nz,b.wall,MAT.mur);put(p[0],y1,p[1],nx,0,nz,b.wall,MAT.mur);
        index.set([a,a+1,a+2,a,a+2,a+3],n);n+=6;}
      for(const t of b.roof){const a=v;for(const p of t)put(p[0],y1,p[1],0,1,0,b.tile,MAT.toit);index.set([a,a+1,a+2],n);n+=3;}
      if(b.height>7||b.area>260)major=n;}
    return {vertices:new Uint8Array(F.buffer,0,v*FAR_STRIDE),index:index.subarray(0,n),major,box,buildings:list.length,triangles:n/3};
  }

  /* Relief : { cols, rows, step, heights, mask } ; origine au nœud nord-ouest. Sommets xyz + normale dans le repère (x est, z sud). */
  function terrain(g){
    const {cols,rows,step,heights,mask}=g,ok=i=>(!mask||mask[i])&&Number.isFinite(heights[i]),v=new Float32Array(cols*rows*6),idx=[];
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const i=r*cols+c,H=j=>ok(j)?heights[j]:heights[i]||0,l=H(c?i-1:i),q=H(c<cols-1?i+1:i),u=H(r?i-cols:i),d=H(r<rows-1?i+cols:i),nx=(l-q)/(2*step),nz=(u-d)/(2*step),n=Math.hypot(nx,1,nz);
      v.set([c*step,ok(i)?heights[i]:0,r*step,nx/n,1/n,nz/n],i*6);}
    let holes=0;for(let r=0;r<rows-1;r++)for(let c=0;c<cols-1;c++){const a=r*cols+c,b=a+1,d=a+cols,e=d+1;for(const t of [[a,d,b],[b,d,e]])if(t.every(ok))idx.push(...t);else holes++;}
    return {vertices:v,index:new Uint32Array(idx),holes};
  }

  /* Grand relief : blocs de `size` mailles, chacun avec son emprise ; la mer (0) descend sous la nappe d'eau du moteur. */
  function horizon(g,size=32,sea=-4){
    const {cols,rows,step}=g,H=new Float32Array(cols*rows);let peak=0;for(let i=0;i<H.length;i++){H[i]=g.heights[i]>0?g.heights[i]:sea;peak=Math.max(peak,H[i]);}
    const v=new Float32Array(cols*rows*6),idx=[],chunks=[],at=(c,r)=>H[Math.max(0,Math.min(rows-1,r))*cols+Math.max(0,Math.min(cols-1,c))];
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const nx=(at(c-1,r)-at(c+1,r))/(2*step),nz=(at(c,r-1)-at(c,r+1))/(2*step),n=Math.hypot(nx,1,nz);v.set([g.x+c*step,at(c,r),g.z+r*step,nx/n,1/n,nz/n],(r*cols+c)*6);}
    for(let R=0;R<rows-1;R+=size)for(let K=0;K<cols-1;K+=size){const start=idx.length,r1=Math.min(rows-1,R+size),c1=Math.min(cols-1,K+size);let lo=1e9,hi=-1e9;
      for(let r=R;r<r1;r++)for(let c=K;c<c1;c++){const a=r*cols+c,q=[H[a],H[a+1],H[a+cols],H[a+cols+1]];lo=Math.min(lo,...q);hi=Math.max(hi,...q);idx.push(a,a+cols,a+1,a+1,a+cols,a+cols+1);}
      chunks.push({start,end:idx.length,box:[g.x+K*step,lo,g.z+R*step,g.x+c1*step,hi,g.z+r1*step]});}
    return {vertices:v,index:new Uint32Array(idx),chunks,peak};
  }

  /* Plans du volume de vue, extraits de la matrice colonne. */
  function planes(m){const r=[];for(const [i,s] of [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){const p=[m[3]+s*m[i],m[7]+s*m[4+i],m[11]+s*m[8+i],m[15]+s*m[12+i]],l=Math.hypot(p[0],p[1],p[2])||1;r.push(p.map(q=>q/l));}return r;}
  function visible(P,b,ox=0,oz=0){for(const p of P){const x=p[0]>0?b[3]+ox:b[0]+ox,y=p[1]>0?b[4]:b[1],z=p[2]>0?b[5]+oz:b[2]+oz;if(p[0]*x+p[1]*y+p[2]*z+p[3]<0)return false;}return true;}
  function distance(b,e,ox=0,oz=0){const f=(v,a,c)=>v<a?a-v:v>c?v-c:0;return Math.hypot(f(e[0],b[0]+ox,b[3]+ox),f(e[1],b[1],b[4]),f(e[2],b[2]+oz,b[5]+oz));}
  /* Plages d'indices à dessiner pour un bloc visible à la distance d ; les blocs voisins complets fusionnent. */
  function ranges(cell,P,eye,ox,oz,out=[],bias=1,most=3){let last=null;for(const c of cell.chunks){if(!visible(P,c.box,ox,oz))continue;const d=distance(c.box,eye,ox,oz)*bias,k=Math.min(most,d>LOD.medium?1:d>LOD.small?2:3),end=c.end[k-1];if(end<=c.start)continue;
      if(last&&last[1]===c.start)last[1]=end;else out.push(last=[c.start,end]);}return out;}

  /* Grille d'éclairement : nx×nz×couches, RGB en lux. Chaque source est un petit panneau lambertien. */
  const LAYERS=Object.freeze([1,5,12,24]);
  function grid(size=192,cell=4){return {size,cell,data:new Float32Array(size*size*LAYERS.length*4)};}
  function* splatSteps(G,list,{ox=0,oz=0,ground=()=>0,nit=()=>40,reach=15,slice=400}={}){
    const {size,cell,data}=G,half=size*cell/2,r=Math.ceil(reach/cell);let n=0;
    for(const l of list){const X=l.x+ox,Z=l.z+oz,cx=(X+half)/cell-.5,cz=(Z+half)/cell-.5;if(cx<-r||cz<-r||cx>size+r||cz>size+r)continue;const g=ground(l),hy=l.y-g,L=nit(l),m=Math.max(...l.rgb),k=L*l.area;
      for(let j=Math.max(0,Math.ceil(cz-r));j<=Math.min(size-1,cz+r);j++)for(let i=Math.max(0,Math.ceil(cx-r));i<=Math.min(size-1,cx+r);i++){const dx=(i-cx)*cell,dz=(j-cz)*cell,q=dx*dx+dz*dz;if(q>reach*reach)continue;const fade=1-q/(reach*reach);
        for(let y=0;y<LAYERS.length;y++){const dy=LAYERS[y]-hy,d2=q+dy*dy,d=Math.sqrt(d2)||1,face=Math.max(0,(dx*l.nx+dz*l.nz)/d)*.8+.12,e=k*face*fade/(d2+2.5+l.area),o=((y*size+j)*size+i)*4;data[o]+=e*l.rgb[0]/m;data[o+1]+=e*l.rgb[1]/m;data[o+2]+=e*l.rgb[2]/m;}}
      if(++n%slice===0)yield n;}
    return G;
  }

  const API=Object.freeze({version:'0.79.0',horizon,STRIDE,FAR_STRIDE,TILE,MAT,LOD,LAYERS,classify,pack,packSteps,farCell,terrain,planes,visible,distance,ranges,grid,splatSteps,splat:(G,l,o)=>run(splatSteps(G,l,{...o,slice:Infinity}))});
  root.__SOMA_CITY79_MESH__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
