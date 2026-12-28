/* SOMA v79 — Marseille mesurée (fonctions pures).
 * - `table` : altitudes NGF-IGN69 du sol, de l'égout et du faîte de chaque emprise OSM, lues dans le LiDAR HD de l'IGN,
 *   avec les attributs BD TOPO (étages, année, matériaux) quand un seul objet recouvre l'emprise.
 * - `decode` / `meshes` : toits maillés sur la surface LiDAR et arbres de la canopée, au format du moteur de ville.
 * Mesuré : emprise, altitudes, forme du toit, position, hauteur et envergure des arbres.
 * Interprété : essence et feuillage des arbres, fenêtres et matières des murs. Aucune de ces données n'est certifiée. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,MAT={mur:1,toit:8,feuille:10,tronc:11},TILE=42;
  const ACTIVE=new Set(['','no','false','0']),on=v=>v!==null&&v!==undefined&&!ACTIVE.has(String(v).trim().toLowerCase()),filled=v=>v!==null&&v!==undefined&&String(v).trim()!=='';
  /* Ce que déclare OSM (hauteur, partie, niveau) reste prioritaire sur la mesure de l'emprise entière. */
  const declared=p=>!p||filled(p.height)||on(p['building:part'])||String(p.building||'').toLowerCase()==='roof'||on(p.layer)||on(p.min_height)||on(p['building:min_level'])||/^(underground|underwater|overground)$/i.test(String(p.location||'').trim());
  function table(raw){
    if(raw?.schema!=='soma-v79/marseille-heights/1'||raw.units!=='dm'||raw.verticalDatum!=='NGF-IGN69'||typeof raw.rows!=='string')throw Error('Table des hauteurs mesurées invalide');
    const m=new Map(),n=s=>s===undefined||s===''?null:Number(s);
    for(const line of raw.rows.split('\n')){if(!line)continue;const c=line.split(','),id=c[0][0]==='w'?'osm/way/'+c[0].slice(1):c[0][0]==='r'?'osm/relation/'+c[0].slice(1):c[0],g=n(c[1]),e=n(c[2]),r=n(c[3]);
      m.set(id,{ground:g===null?null:g/10,eave:e===null?null:e/10,ridge:r===null?null:r/10,floors:n(c[4]),year:n(c[5]),walls:c[6]||null,roof:c[7]||null,use:n(c[8])});}
    return m;
  }
  function reference(row,p){
    if(!row||declared(p)||row.eave===null||row.ground===null)return null;const height=row.eave-row.ground;if(!(height>1.5&&height<320))return null;
    return {height,eaveHeight:height,minHeight:0,groundAltitude:row.ground,ridgeAltitude:row.ridge,heightKind:'eaves',heightSource:'ign-lidar-hd',source:'ign-lidar-hd',accuracy:'measured-not-certified',roofSurveyed:true,verified:false,ignId:null};
  }
  /* Enduit interprété selon l'année et l'usage BD TOPO. Une couleur ou une matière déclarée par OSM reste prioritaire. */
  const PALETTE={ancien:[[.91,.84,.70],[.93,.88,.77],[.89,.76,.64],[.94,.91,.83],[.87,.80,.70],[.91,.82,.73],[.85,.81,.74],[.92,.85,.70],[.90,.79,.70]],moderne:[[.80,.77,.70],[.86,.83,.76],[.74,.72,.67],[.88,.80,.70],[.70,.70,.68]],recent:[[.92,.91,.88],[.84,.84,.82],[.90,.84,.74],[.72,.70,.68]],atelier:[[.66,.67,.66],[.74,.70,.62],[.60,.64,.66]]};
  const age=r=>r?.use===3||r?.use===6?'atelier':!r?.year||r.year<1948?'ancien':r.year<1985?'moderne':'recent';
  const plaster=(r,seed)=>{const l=PALETTE[age(r)],n=Math.abs(seed|0),k=.94+.1*((n>>>9)%17)/16;return l[(n>>>3)%l.length].map(v=>Math.min(1,v*k));};
  /* Persiennes marseillaises : gris, verts, bruns, bleus passés. */
  const SHUTTERS=[[.58,.60,.58],[.44,.52,.46],[.66,.66,.62],[.40,.32,.27],[.46,.56,.62],[.74,.72,.66],[.50,.58,.50],[.36,.40,.42]];
  const shutter=(r,seed)=>age(r)==='ancien'?SHUTTERS[(Math.abs(seed|0)>>>5)%SHUTTERS.length]:[.70,.70,.68];
  /* En-tête JSON, sommets int16 (cm, en différences, par composante), triangles int32 (différences), arbres int16. */
  function decode(buffer){
    const b=new Uint8Array(buffer),v=new DataView(b.buffer,b.byteOffset,b.byteLength);if(String.fromCharCode(b[0],b[1],b[2],b[3])!=='SM79')throw Error('Cellule mesurée invalide');
    const n=v.getUint32(4,true),head=JSON.parse(new TextDecoder().decode(b.subarray(8,8+n))),V=head.vertices,T=head.triangles*3,W=head.trees;let o=8+n;const need=o+V*6+(V*6%4?2:0)+T*4+W*12;if(b.length!==need)throw Error('Cellule mesurée tronquée');
    const P=new Float32Array(V*3);for(let k=0;k<3;k++){let a=0;for(let i=0;i<V;i++,o+=2){a=(a+v.getInt16(o,true))<<16>>16;P[i*3+k]=a/100;}}if(V*6%4)o+=2;
    const I=new Uint32Array(T);let a=0;for(let i=0;i<T;i++,o+=4){a+=v.getInt32(o,true);if(a<0||a>=V)throw Error('Indice de toit invalide');I[i]=a;}
    const D=[100,100,100,10,20,100],trees=Array.from({length:W},()=>({}));'x y z h r g'.split(' ').forEach((k,j)=>{for(let i=0;i<W;i++,o+=2)trees[i][k]=v.getInt16(o,true)/D[j];});
    return {cell:head.cell,source:head.source,P,I,trees,buildings:head.buildings.map(([id,v0,vn,t0,tn,e0,en])=>({id,v0,vn,t0,tn,e0,en}))};
  }
  const hash=n=>{n=Math.imul(n^n>>>15,2246822519);n=Math.imul(n^n>>>13,3266489917);return ((n^n>>>16)>>>0)/4294967296;};

  /* Accumulateur de triangles rangés par bloc de 42 m et par rang de détail, comme `city-mesh.pack`. */
  function builder(cap){
    let F=new Float32Array(cap*6),U=new Uint8Array(F.buffer),I=new Int8Array(F.buffer),nv=0,tri=[],W=250,H=250;const nx=Math.ceil((W+8)/TILE);
    const grow=()=>{const G=new Float32Array(F.length*2);G.set(F);F=G;U=new Uint8Array(F.buffer);I=new Int8Array(F.buffer);};
    const vert=(x,y,z,nx,ny,nz,c,mat,u=0,v=0)=>{if((nv+1)*6>F.length)grow();const f=nv*6,b=nv*24;F[f]=x;F[f+1]=y;F[f+2]=z;I[b+12]=nx*127;I[b+13]=ny*127;I[b+14]=nz*127;I[b+15]=0;for(let k=0;k<3;k++)U[b+16+k]=Math.min(255,c[k]*127.5);U[b+19]=mat*16;U[b+20]=u*255;U[b+21]=v*255;return nv++;};
    const cellOf=(x,z)=>Math.max(0,Math.min(nx-1,Math.floor((z+H/2+4)/TILE)))*nx+Math.max(0,Math.min(nx-1,Math.floor((x+W/2+4)/TILE)));
    const face=(a,b,c,bucket)=>{const x=(F[a*6]+F[b*6]+F[c*6])/3,z=(F[a*6+2]+F[b*6+2]+F[c*6+2])/3;tri.push(cellOf(x,z)*3+bucket,a,b,c);};
    const done=()=>{const n=tri.length/4,count=new Uint32Array(nx*nx*3+1);for(let i=0;i<n;i++)count[tri[i*4]+1]+=3;for(let i=1;i<count.length;i++)count[i]+=count[i-1];const at=count.slice(),index=new Uint32Array(n*3),box=new Float32Array(nx*nx*6);for(let i=0;i<nx*nx;i++)box.set([1e9,1e9,1e9,-1e9,-1e9,-1e9],i*6);
      for(let i=0;i<n;i++){const k=tri[i*4],p=at[k],c=Math.floor(k/3)*6;for(let j=0;j<3;j++){const v=index[p+j]=tri[i*4+1+j];for(let q=0;q<3;q++){const w=F[v*6+q];if(w<box[c+q])box[c+q]=w;if(w>box[c+q+3])box[c+q+3]=w;}}at[k]=p+3;}
      const chunks=[];for(let c=0;c<nx*nx;c++)if(count[c*3+3]>count[c*3])chunks.push({box:Array.from(box.subarray(c*6,c*6+6)),start:count[c*3],end:[count[c*3+1],count[c*3+2],count[c*3+3]]});
      return {vertices:new Uint8Array(F.buffer.slice(0,nv*24)),index,chunks,triangles:n,count:nv};};
    return {vert,face,done};
  }
  /* Toits des bâtiments de `keep` (Map id → {eave, wall}) et raccord vertical entre l'égout du mur natif et le bord mesuré. */
  function roofs(d,keep){
    const {P,I}=d,b=builder(Math.max(1024,P.length)),TILECOL=[.62,.46,.36];
    /* Génoise : corniche de tuiles sous le toit des immeubles anciens (interprétée). */
    const genoise=(P,a,c,nx,nz,dx,dz,wall)=>{const O=.3,A=[P[a],P[a+1],P[a+2]],B=[P[c],P[c+1],P[c+2]],at=(p,o,h)=>[p[0]+nx*o,p[1]+h,p[2]+nz*o];
      for(const [o0,h0,o1,h1,n,col,mat] of [[0,.02,O,-.04,[nx*.1,.99,nz*.1],TILECOL,MAT.toit],[O,-.04,O,-.2,[nx,0,nz],TILECOL,MAT.mur],[O,-.2,.02,-.52,[nx*.6,-.8,nz*.6],wall,MAT.mur]]){const w=[at(A,o0,h0),at(B,o0,h0),at(B,o1,h1),at(A,o1,h1)],i=w.map(p=>b.vert(...p,...n,col,mat)),u=[0,1,2].map(j=>w[1][j]-w[0][j]),v=[0,1,2].map(j=>w[2][j]-w[0][j]),f=(u[1]*v[2]-u[2]*v[1])*n[0]+(u[2]*v[0]-u[0]*v[2])*n[1]+(u[0]*v[1]-u[1]*v[0])*n[2]>0;for(const t of [[0,1,2],[0,2,3]])b.face(i[t[0]],i[t[f?1:2]],i[t[f?2:1]],1);}};
    for(const q of d.buildings){const k=keep.get(q.id);if(!k)continue;const N=new Float32Array(q.vn*3),fn=new Float32Array(q.tn*3);
      for(let t=0;t<q.tn;t++){const i=(q.t0+t)*3,A=I[i]*3,B=I[i+1]*3,C=I[i+2]*3,ux=P[B]-P[A],uy=P[B+1]-P[A+1],uz=P[B+2]-P[A+2],vx=P[C]-P[A],vy=P[C+1]-P[A+1],vz=P[C+2]-P[A+2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1,s=y<-.02*l?-1:1;for(const v of [A,B,C]){const o=v-q.v0*3;N[o]+=x*s;N[o+1]+=y*s;N[o+2]+=z*s;}fn[t*3]=x*s/l;fn[t*3+1]=y*s/l;fn[t*3+2]=z*s/l;}
      const shared=new Int32Array(q.vn).fill(-1);for(let i=0;i<q.vn;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1;N[i*3]/=l;N[i*3+1]/=l;N[i*3+2]/=l;}
      for(let t=0;t<q.tn;t++){const i=(q.t0+t)*3,n=[fn[t*3],fn[t*3+1],fn[t*3+2]];if(Math.abs(n[1])<.02){const w=[0,1,2].map(j=>{const v=I[i+j]*3;return b.vert(P[v],P[v+1],P[v+2],...n,k.wall,MAT.mur);});b.face(w[0],w[1],w[2],0);continue;}
        const w=[0,1,2].map(j=>{const v=I[i+j],o=v-q.v0,same=N[o*3]*n[0]+N[o*3+1]*n[1]+N[o*3+2]*n[2]>.985;if(same&&shared[o]>=0)return shared[o];const m=same?[N[o*3],N[o*3+1],N[o*3+2]]:n,r=b.vert(P[v*3],P[v*3+1],P[v*3+2],...m,TILECOL,MAT.toit);if(same)shared[o]=r;return r;});
        // sens trigonométrique vu de dessus dans le repère du jeu (x est, z sud)
        const A=I[i]*3,B=I[i+1]*3,C=I[i+2]*3,up=(P[B+2]-P[A+2])*(P[C]-P[A])-(P[B]-P[A])*(P[C+2]-P[A+2]);if(up>0)b.face(w[0],w[1],w[2],0);else b.face(w[0],w[2],w[1],0);}
      // bords extérieurs : couples de sommets, le dehors à droite dans le repère de la carte
      for(let i=0;i<q.en;i++){const a=(q.e0+i*2)*3,c=a+3,ha=P[a+1]-k.eave,hc=P[c+1]-k.eave,dx=P[c]-P[a],dz=P[c+2]-P[a+2],l=Math.hypot(dx,dz);if(l<.02)continue;const nx=-dz/l,nz=dx/l;
        if(k.genoise&&Math.abs(ha)<1.2&&Math.abs(hc)<1.2)genoise(P,a,c,nx,nz,dx,dz,k.wall);if(Math.max(Math.abs(ha),Math.abs(hc))<.04)continue;
        for(const side of [1,-1]){if(side>0&&ha<=0&&hc<=0||side<0&&ha>=0&&hc>=0)continue;const y=side>0?[k.eave-.02,k.eave-.02,Math.max(P[c+1],k.eave),Math.max(P[a+1],k.eave)]:[Math.min(P[a+1],k.eave),Math.min(P[c+1],k.eave),k.eave,k.eave],m=[nx*side,nz*side],v=[[a,0],[c,1],[c,2],[a,3]].map(([p,j])=>b.vert(P[p],y[j],P[p+2],m[0],0,m[1],k.wall,MAT.mur));
          if(side>0){b.face(v[0],v[1],v[2],0);b.face(v[0],v[2],v[3],0);}else{b.face(v[0],v[2],v[1],0);b.face(v[0],v[3],v[2],0);}}}
    }
    return b.done();
  }
  /* Sphère à 20 puis 80 faces. */
  const ICO=(()=>{const t=(1+Math.sqrt(5))/2,V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(v=>{const l=Math.hypot(...v);return v.map(q=>q/l);}),F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]],W=V.map(v=>v.slice()),M=new Map(),mid=(a,b)=>{const k=a<b?a+'/'+b:b+'/'+a;if(!M.has(k)){const v=W[a].map((q,i)=>q+W[b][i]),l=Math.hypot(...v);M.set(k,W.push(v.map(q=>q/l))-1);}return M.get(k);},G=[];for(const [a,b,c] of F){const d=mid(a,b),e=mid(b,c),f=mid(c,a);G.push([a,d,f],[d,b,e],[f,e,c],[d,e,f]);}return [{V,F},{V:W,F:G}];})();
  function lump(b,ico,x,y,z,rx,ry,c,seed,bucket,cy){const ids=ico.V.map((v,i)=>{const k=.86+.3*hash(seed*131+i*17),px=x+v[0]*rx*k,py=y+v[1]*ry*k,pz=z+v[2]*rx*k,shade=.62+.5*Math.max(0,Math.min(1,(py-cy)/(ry*2)+.5));return b.vert(px,py,pz,...v,c.map(q=>q*shade),MAT.feuille,hash(seed),Math.max(0,Math.min(1,v[1]*.5+.5)));});for(const [i,j,k] of ico.F)b.face(ids[i],ids[k],ids[j],bucket);}
  /* Arbres : pied, hauteur et envergure mesurés ; silhouette choisie d'après leurs proportions. */
  function trees(list){
    const b=builder(4096);
    list.forEach((t,i)=>{const s=(Math.imul(Math.round(t.x*100),73856093)^Math.imul(Math.round(t.z*100),19349663))|0,q=k=>hash(s+k*7919),slim=t.h/t.r>5.2,bush=t.h<3.4,dry=1-Math.max(0,Math.min(1,(t.g-.05)/.35)),c=[.16+.10*dry+.05*q(1),.25+.03*dry+.06*q(2),.085+.05*q(3)].map(v=>v*1.25);
      const bottom=bush?.15:slim?t.h*.12:t.h*(.32+.1*q(4)),cy=t.y+(bottom+t.h)/2,ry=(t.h-bottom)/2,R=t.r;
      if(!bush){const w=.05+.018*t.h,n=6,top=t.y+bottom+ry*.7,lean=[(q(5)-.5)*.5,(q(6)-.5)*.5],bark=q(7)>.45&&t.h>9?[.46,.43,.34]:[.24,.19,.14],ring=[[t.y-.4,w*1.35,0],[top,w*.55,1]].map(([y,r,k])=>Array.from({length:n},(_,j)=>{const a=j/n*2*Math.PI;return b.vert(t.x+lean[0]*k+Math.cos(a)*r,y,t.z+lean[1]*k+Math.sin(a)*r,Math.cos(a),0,Math.sin(a),bark,MAT.tronc);}));for(let j=0;j<n;j++){const k=(j+1)%n;b.face(ring[0][j],ring[1][k],ring[0][k],0);b.face(ring[0][j],ring[1][j],ring[1][k],0);}}
      if(slim){for(let k=0;k<3;k++)lump(b,ICO[1],t.x,t.y+bottom+(t.h-bottom)*(.2+.3*k),t.z,R*(1-.24*k),(t.h-bottom)*.24,c,s+k,k?1:0,cy);return;}
      lump(b,ICO[0],t.x,cy,t.z,R*.8,ry*.86,c,s,0,cy);if(bush)return;
      const n=t.h>8?6:4;for(let k=0;k<n;k++){const a=(k+q(10+k)*.7)/n*2*Math.PI,d=R*(.42+.14*q(20+k)),r=R*(.44+.16*q(30+k));lump(b,ICO[1],t.x+Math.cos(a)*d,cy+ry*(-.28+.62*q(40+k)),t.z+Math.sin(a)*d,r,Math.min(r*.85,ry*.7),c.map(v=>v*(.88+.24*q(50+k))),s+k+1,1,cy);}
      lump(b,ICO[1],t.x,cy+ry*.4,t.z,R*.55,ry*.6,c,s+77,1,cy);});
    return b.done();
  }
  /* Altitude du toit mesuré à la verticale d'un point ; null hors toit. */
  function sampler(d){
    const S=5,M=new Map(),{P,I}=d;for(let t=0;t<I.length;t+=3){const x=[P[I[t]*3],P[I[t+1]*3],P[I[t+2]*3]],z=[P[I[t]*3+2],P[I[t+1]*3+2],P[I[t+2]*3+2]];for(let i=Math.floor(Math.min(...x)/S);i<=Math.floor(Math.max(...x)/S);i++)for(let j=Math.floor(Math.min(...z)/S);j<=Math.floor(Math.max(...z)/S);j++){const k=i+'/'+j;let l=M.get(k);if(!l)M.set(k,l=[]);l.push(t);}}
    return (x,z)=>{let best=null;for(const t of M.get(Math.floor(x/S)+'/'+Math.floor(z/S))||[]){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,D=(P[b+2]-P[c+2])*(P[a]-P[c])+(P[c]-P[b])*(P[a+2]-P[c+2]);if(Math.abs(D)<1e-9)continue;const u=((P[b+2]-P[c+2])*(x-P[c])+(P[c]-P[b])*(z-P[c+2]))/D,v=((P[c+2]-P[a+2])*(x-P[c])+(P[a]-P[c])*(z-P[c+2]))/D;if(u<-1e-4||v<-1e-4||u+v>1.0001)continue;const y=u*P[a+1]+v*P[b+1]+(1-u-v)*P[c+1];if(best===null||y>best)best=y;}return best;};
  }
  /* Toits plats natifs remplacés : triangle de la même emprise, à l'altitude de l'égout. `hits` reçoit les bâtiments trouvés. */
  function flatRoofs(features,rows,cx,cn,hits){
    const M=new Map(),K=(x,z)=>Math.round(x*8)+'/'+Math.round(z*8);
    for(const f of features){const p=f.properties||{},id=p.canonical_id||f.id;if(p['soma:layer']!=='buildings'||!p['soma:mesh53'])continue;const r=rows.get(id);if(!reference(r,p))continue;for(const m of p['soma:mesh53'])for(const t of m.trianglesL93){const x=(t[0][0]+t[1][0]+t[2][0])/3-cx,z=cn-(t[0][1]+t[1][1]+t[2][1])/3,k=K(x,z);let l=M.get(k);if(!l)M.set(k,l=[]);l.push([id,r.eave]);}}
    return (x,y,z)=>{for(const [i,j] of [[0,0],[.03,.03],[-.03,-.03],[.03,-.03],[-.03,.03]])for(const [id,e] of M.get(K(x+i,z+j))||[])if(Math.abs(y-e)<.08){hits.add(id);return true;}return false;};
  }
  /* Relief d'un seul tenant : décimètres NGF, différences le long des lignes. */
  function relief(o){
    if(o?.schema!=='soma-v79/marseille-relief/1'||o.units!=='dm'||o.verticalDatum!=='NGF-IGN69')throw Error('Relief étendu invalide');const s=atob(o.delta),n=o.cols*o.rows;if(s.length!==n*2)throw Error('Relief étendu tronqué');
    const H=new Float32Array(n);for(let r=0,i=0;r<o.rows;r++){let a=0;for(let c=0;c<o.cols;c++,i++){a=(a+(s.charCodeAt(i*2)|s.charCodeAt(i*2+1)<<8))<<16>>16;H[i]=a/10;}}return {cols:o.cols,rows:o.rows,step:o.step,gridX:o.gridX,gridY:o.gridY,heights:H};
  }
  /* Fenêtre carrée de `side` cellules centrée sur (gx, gy), bornée au relief disponible. x, z : repère commun, en mètres. */
  function cut(g,gx,gy,side=13){
    const k=250/g.step,half=(side-1)/2,clampTo=(v,lo,n)=>Math.max(lo,Math.min(lo+n-side,v-half)),x=clampTo(gx,g.gridX,(g.cols-1)/k),y=clampTo(gy,g.gridY,(g.rows-1)/k),n=side*k+1,H=new Float32Array(n*n);
    for(let r=0;r<n;r++){const a=((y-g.gridY)*k+r)*g.cols+(x-g.gridX)*k;H.set(g.heights.subarray(a,a+n),r*n);}return {cols:n,rows:n,step:g.step,heights:H,mask:null,x:x*250-125,z:y*250-125};
  }
  /* Fonds marins : mètres sous le zéro du modèle, 0 sur terre ; x, z dans le repère commun. */
  function bay(o){if(o?.schema!=='soma-v79/marseille-mer/1'||o.units!=='dm')throw Error('Profondeurs invalides');const s=atob(o.depth),n=o.cols*o.rows;if(s.length!==n*2)throw Error('Profondeurs tronquées');const D=new Float32Array(n);for(let i=0;i<n;i++)D[i]=((s.charCodeAt(i*2)|s.charCodeAt(i*2+1)<<8)<<16>>16)/10;return {x:o.x,z:o.z,step:o.step,cols:o.cols,rows:o.rows,depth:D};}
  function depth(b,x,z){const u=(x-b.x)/b.step,v=(z-b.z)/b.step;if(!(u>=0&&v>=0&&u<=b.cols-1&&v<=b.rows-1))return null;const i=Math.min(b.cols-2,Math.floor(u)),j=Math.min(b.rows-2,Math.floor(v)),f=u-i,g=v-j,D=b.depth,k=j*b.cols+i;return (D[k]*(1-f)+D[k+1]*f)*(1-g)+(D[k+b.cols]*(1-f)+D[k+b.cols+1]*f)*g;}
  /* Plages déclarées par OSM : anneaux dans l'image de la cellule (0–1), extérieur puis trous. Galets et rochers gardent leur photo. */
  function beaches(record){const b=record?.boundsL93,out=[];if(!b)return out;for(const f of record.featureCollection?.features||[]){const p=f.properties||{},m=p['soma:metricGeometry'];if(p.natural!=='beach'||p.surface&&!/sand|fine_gravel/.test(p.surface)||!m)continue;
      for(const g of m.type==='Polygon'?[m.coordinates]:m.type==='MultiPolygon'?m.coordinates:[])out.push(g.map(r=>r.map(([e,n])=>[(e-b[0])/(b[2]-b[0]),(b[3]-n)/(b[3]-b[1])])));}return out;}
  /* Mer ouverte à cet endroit : la source voit plus d'un mètre d'eau à 150 m à la ronde (plage, crique, large ; pas un bassin de port). */
  const openSea=(b,x,z)=>{for(const i of [0,-150,150])for(const j of [0,-150,150])if(depth(b,x+i,z+j)>1)return true;return false;};
  const API={version:'0.79.0',beaches,openSea,relief,cut,bay,depth,MAT,age,plaster,shutter,table,reference,declared,decode,roofs,trees,sampler,flatRoofs};
  root.__SOMA_MARSEILLE79_CORE__=API;if(node)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
