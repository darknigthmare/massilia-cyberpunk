// Coordinates in metres, +Y up, +Z in the direction of travel. Baked once,
// independent of the geography stream. A rigid node index travels with each vertex.
function makeCigaleMesh() {
  const names=['frame','fork','wheelF','wheelR','rider','chest','head','hair','armL','armR','legL','legR'];
  const textures=['plain','carbon','leather','fabric','paint','skin','rubber','hair','glass','brushed'];
  const tau=Math.PI*2, stride=16, counts=Array(names.length).fill(0);
  let data=new Float32Array(stride*16384),at=0,node=0;
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
  const unit=a=>mul(a,1/(Math.hypot(...a)||1));
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const axis=n=>unit(cross(n,Math.abs(n[1])<.9?[0,1,0]:[1,0,0]));
  const radial=(u,v,t)=>add(mul(u,Math.cos(t)),mul(v,Math.sin(t)));
  function rotate([x,y,z],[a,b,c]) {
    const turn=(p,q,t)=>[p*Math.cos(t)-q*Math.sin(t),p*Math.sin(t)+q*Math.cos(t)];
    [y,z]=turn(y,z,a);[z,x]=turn(z,x,b);[x,y]=turn(x,y,c);
    return [x,y,z];
  }
  function mat(hex,rough=.55,metal=0,emit=0,type='plain') {
    const id=textures.indexOf(type);
    if(!/^#[\da-f]{6}$/i.test(hex)||id<0)throw Error('Invalid Cigale material '+hex+' '+type);
    const rgb=parseInt(hex.slice(1),16);
    return [id,(rgb>>16)/255,(rgb>>8&255)/255,(rgb&255)/255,1,rough,metal,emit,0];
  }
  function group(name) {
    node=names.indexOf(name);
    if(node<0)throw Error('Unknown Cigale node '+name);
  }
  function vertex(p,n,color) {
    if(at+stride>data.length) {
      const copy=new Float32Array(data.length*2);
      copy.set(data);data=copy;
    }
    data[at]=p[0];data[at+1]=p[1];data[at+2]=p[2];data[at+3]=node;
    data[at+4]=n[0];data[at+5]=n[1];data[at+6]=n[2];
    data.set(color,at+7);
    at+=stride;
  }
  function tri(a,b,c,material,n) {
    const normal=cross(sub(b,a),sub(c,a)),size=Math.hypot(...normal);
    if(size<1e-12)return;
    const flat=n?null:mul(normal,1/size);
    vertex(a,flat||n[0],material);vertex(b,flat||n[1],material);vertex(c,flat||n[2],material);
    counts[node]++;
  }
  function quad(a,b,c,d,material,n) {
    tri(a,b,c,material,n);tri(a,c,d,material,n&&[n[0],n[2],n[3]]);
  }
  // Loft circular sections with smooth, shared normals. Tangents follow the
  // adjacent rings so an oblique bend keeps its highlight across the seam.
  function skin(rows,material,capped,closed=false) {
    const N=rows.length,S=rows[0].length;
    const normals=rows.map((r,j)=>{
      const lo=rows[j-1]||(closed?rows[N-1]:r),hi=rows[j+1]||(closed?rows[0]:r);
      return r.map((p,i)=>{
        const tangent=sub(r[(i+1)%S],r[(i+S-1)%S]);
        const across=add(unit(sub(hi[i],p)),unit(sub(p,lo[i])));
        return unit(cross(tangent,across));
      });
    });
    for(let j=0;j<N-(closed?0:1);j++) {
      const k=(j+1)%N,a=rows[j],b=rows[k],na=normals[j],nb=normals[k];
      for(let i=0;i<S;i++){
        const h=(i+1)%S;
        quad(a[i],a[h],b[h],b[i],material,[na[i],na[h],nb[h],nb[i]]);
      }
    }
    if(capped) for(const row of [rows[0],rows[N-1]]){
      const center=mul(row.reduce(add),1/S);
      for(let i=0;i<S;i++)tri(center,row[i],row[(i+1)%S],material);
    }
  }
  const circle=(sides,fn)=>Array.from({length:sides},(_,i)=>fn(i*tau/sides));
  function loft(dir,rows,color,sides=20,exponent=1,capped=true) {
    const power=a=>Math.sign(a)*Math.pow(Math.abs(a),exponent);
    skin(rows.map(([h,u,v,w,d])=>circle(sides,t=>{
      const a=u+w*power(Math.cos(t)),b=v+d*power(Math.sin(t));
      return dir==='y'?[a,h,b]:dir==='z'?[a,b,h]:[h,a,b];
    })),color,capped);
  }
  function tube(path,radius,color,sides=10,capped=true) {
    let v;
    const rows=path.map((p,i)=>{
      const n=unit(sub(path[i+1]||p,path[i-1]||p));
      const u=v?unit(cross(v,n)):axis(n);
      v=unit(cross(n,u));
      const r=typeof radius==='number'?radius:radius[i];
      return circle(sides,t=>add(p,mul(radial(u,v,t),r)));
    });
    skin(rows,color,capped);
  }
  function rod(a,b,r,color,sides=12,r2=r){tube([a,b],[r,r2],color,sides);}
  function ring(c,n,r,d,color,sides=36,profile=8){
    n=unit(n);
    const u=axis(n),v=cross(n,u);
    skin(circle(sides,t=>{
      const dir=radial(u,v,t),p=add(c,mul(dir,r));
      return circle(profile,k=>add(p,mul(radial(dir,n,k),d)));
    }),color,false,true);
  }
  function oval(c,[rx,ry,rz],color,sides=18,stacks=12,angles=[0,0,0]) {
    const rows=[],normals=[];
    for(let i=0;i<=stacks;i++){
      const a=Math.PI*(i/stacks-.5),y=Math.sin(a),s=Math.cos(a),ns=[];
      rows.push(circle(sides,t=>{
        const x=s*Math.cos(t),z=s*Math.sin(t);
        ns.push(rotate(unit([x/rx,y/ry,z/rz]),angles));
        return add(c,rotate([x*rx,y*ry,z*rz],angles));
      }));
      normals.push(ns);
    }
    for(let j=1;j<=stacks;j++)for(let i=0;i<sides;i++){
      const k=(i+1)%sides,a=rows[j-1],b=rows[j],s=normals[j-1],t=normals[j];
      quad(a[i],b[i],b[k],a[k],color,[s[i],t[i],t[k],s[k]]);
    }
  }
  function box(center,[w,h,d],color,angles=[0,0,0]) {
    const p=Array.from({length:8},(_,i)=>add(center,rotate([(i&1?.5:-.5)*w,
      (i&2?.5:-.5)*h,(i&4?.5:-.5)*d],angles)));
    for(const f of [[0,2,3,1],[4,5,7,6],[1,3,7,5],[0,4,6,2],[0,1,5,4],[2,6,7,3]])
      quad(...f.map(i=>p[i]),color);
  }
  return {mat,group,loft,tube,rod,ring,quad,tri,oval,box,names,counts,
    get vertices(){return at/stride;},
    finish(){return data.slice(0,at);}};
}
