/* Regional exploration in local Lambert-93 metres (+X east, +Z south).
 * Read the compact streams once. Index offsets, not a million JS objects.
 * A footprint has one drawing owner but as many contact cells as it touches. */
function createEscaleWorld(info,gridRaw,roadsRaw,buildingsRaw,heights=null){
  const {width:W,height:H,step:S}=info,N=W*H,X=(W-1)*S,Z=(H-1)*S;
  const SIZE=200,cols=Math.ceil(X/SIZE),rows=Math.ceil(Z/SIZE);
  const halfWidth=[0,5.6,4.6,3.8,3.2,2.4];
  function invalid(){throw Error('Flux géographique régional invalide.');}
  if(!Number.isInteger(W)||!Number.isInteger(H)||W<2||H<2||!Number.isFinite(S)||S<=0||
     X>131070||Z>131070||gridRaw.byteLength!==4*N)invalid();
  for(const [rec,raw] of [[info.grid,gridRaw],[info.roads,roadsRaw],[info.buildings,buildingsRaw]]){
    if(rec?.rawBytes!=null&&rec.rawBytes!==raw.byteLength)invalid();
  }
  const elevation=new Int16Array(gridRaw,0,N),mask=new Uint8Array(gridRaw,2*N,N);
  const densityGrid=new Uint8Array(gridRaw,3*N,N);
  const roads=new DataView(roadsRaw),blocks=new DataView(buildingsRaw);

  // Identical NE–SW diagonal and outer-edge clamp to rade-terrain.
  function height(x,z){
    const i=Math.max(0,Math.min(W-1.00001,x/S)),j=Math.max(0,Math.min(H-1.00001,z/S));
    const a=Math.floor(i),b=Math.floor(j),p=a+b*W,u=i-a,v=j-b;
    return u+v<=1?elevation[p]*(1-u-v)+elevation[p+1]*u+elevation[p+W]*v:
      elevation[p+W+1]*(u+v-1)+elevation[p+W]*(1-u)+elevation[p+1]*(1-v);
  }
  // Rasterised membership belongs to the nearest sample, not the NW corner.
  // Never extrapolate it past the grid, or infer land from a positive DSM.
  function sample(x,z){
    return x>=0&&z>=0&&x<=X&&z<=Z?Math.round(x/S)+W*Math.round(z/S):-1;
  }
  function inside(x,z){return !!mask[sample(x,z)];}
  function density(x,z){return densityGrid[sample(x,z)]||0;}

  const column=x=>Math.max(0,Math.min(cols-1,Math.floor(x/SIZE)));
  const row=z=>Math.max(0,Math.min(rows-1,Math.floor(z/SIZE)));
  const tileAt=(x,z)=>column(x)+cols*row(z);
  // Packed linked lists. Each entry holds next (high bit = secondary),
  // source byte offset, origin or road header, and source ordinal.
  // Pages avoid a large allocation spike while the index grows.
  const SECONDARY=0x80000000,NEXT=0x7fffffff;
  function index(){
    const heads=new Uint32Array(cols*rows),pages=[];
    let used=0;
    function put(offset,origin,ordinal,x0,z0,x1,z1){
      const owner=tileAt((x0+x1)*.5,(z0+z1)*.5);
      const west=column(x0),east=column(x1),north=row(z0),south=row(z1);
      for(let j=north;j<=south;j++)for(let i=west;i<=east;i++){
        const key=j*cols+i;
        const id=++used,p=id>>>14,k=(id&16383)*4;
        if(!pages[p])pages[p]=new Uint32Array(65536);
        const page=pages[p];
        page[k]=heads[key]|(key===owner?0:SECONDARY);
        page[k+1]=offset;page[k+2]=origin;page[k+3]=ordinal;
        heads[key]=id;
      }
    }
    function each(key,visit){
      let id=heads[key];
      while(id){
        const page=pages[id>>>14],k=(id&16383)*4,link=page[k];
        visit(page[k+1],page[k+2],page[k+3],!(link&SECONDARY));
        id=link&NEXT;
      }
    }
    return {put,each,bytes:()=>heads.byteLength+pages.length*262144};
  }
  const ways=index(),houses=index();
  function indexRoads(){
    let i=0;
    while(i<roads.byteLength){
      const header=i,type=roads.getUint8(i+4),n=roads.getUint16(i+5,true),half=halfWidth[type];
      i+=7;
      if(!half||n<2||i+4*n>roads.byteLength)invalid();
      let ax,az;
      for(let k=0;k<n;k++,i+=4){
        const bx=2*roads.getUint16(i,true),bz=2*roads.getUint16(i+2,true);
        if(k&&(ax!==bx||az!==bz)){
          const steps=Math.ceil(Math.hypot(bx-ax,bz-az)/55);
          let x=ax,z=az;
          for(let t=1;t<=steps;t++){
            const u=ax+(bx-ax)*t/steps,v=az+(bz-az)*t/steps;
            ways.put(i-4,header,(steps<<16)|t,Math.min(x,u)-half,Math.min(z,v)-half,
              Math.max(x,u)+half,Math.max(z,v)+half);
            x=u;z=v;
          }
        }
        ax=bx;az=bz;
      }
    }
  }
  function indexBuildings(){
    let count=0;
    for(let i=0;i<blocks.byteLength;){
      const x=blocks.getUint8(i),z=blocks.getUint8(i+1),end=i+6+blocks.getUint32(i+2,true);
      if(end>blocks.byteLength)invalid();
      i+=6;
      while(i<end){
        const n=blocks.getUint8(i+6),faces=blocks.getUint8(i+7),start=i+8;
        const next=start+n*4+faces*3;
        if(n<3||!faces||next>end)invalid();
        let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity;
        for(let j=start;j<start+n*4;j+=4){
          const a=blocks.getInt16(j,true),b=blocks.getInt16(j+2,true);
          west=Math.min(west,a);east=Math.max(east,a);
          north=Math.min(north,b);south=Math.max(south,b);
        }
        houses.put(i,x|(z<<8),count++,x*2000+west*.1,z*2000+north*.1,
          x*2000+east*.1,z*2000+south*.1);
        i=next;
      }
    }
    if(info.stats?.buildings!=null&&count!==info.stats.buildings)invalid();
  }
  indexRoads();indexBuildings();

  // Contact candidates include adjacent owners. Only the owner exposes a
  // feature to the renderer. Roof triangles and height lookup are deferred
  // even further, until a visible tile is actually requested.
  const cache=new Map();
  let decoded=0,vertices=0;
  function load(key){
    const hit=cache.get(key);
    if(hit){cache.delete(key);cache.set(key,hit);return hit;}
    const roadContacts=[],footprints=[];
    const tile={id:key,x:(key%cols)*SIZE,z:Math.floor(key/cols)*SIZE,roads:[],buildings:[]};
    let size=0;
    ways.each(key,(at,header,packed,owner)=>{
      const x=2*roads.getUint16(at,true),z=2*roads.getUint16(at+2,true);
      const dx=2*roads.getUint16(at+4,true)-x,dz=2*roads.getUint16(at+6,true)-z;
      const t=packed&65535,n=packed>>>16,type=roads.getUint8(header+4);
      const edge={id:roads.getUint32(header,true),type,half:halfWidth[type],
        a:[x+dx*(t-1)/n,z+dz*(t-1)/n],b:[x+dx*t/n,z+dz*t/n]};
      roadContacts.push(edge);
      if(owner)tile.roads.push(edge);
      size+=2;
    });
    houses.each(key,(at,origin,ordinal,owner)=>{
      const n=blocks.getUint8(at+6),ox=(origin&255)*2000,oz=(origin>>>8)*2000;
      const ring=[];
      let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity;
      for(let k=0,p=at+8;k<n;k++,p+=4){
        const x=ox+blocks.getInt16(p,true)*.1,z=oz+blocks.getInt16(p+2,true)*.1;
        west=Math.min(west,x);east=Math.max(east,x);
        north=Math.min(north,z);south=Math.max(south,z);
        ring.push([x,z]);
      }
      footprints.push({ring,west,east,north,south,at,ordinal,owner});
      size+=n;
    });
    const data={tile,roadContacts,footprints,size,ready:false};
    vertices+=size;decoded++;
    cache.set(key,data);
    while(cache.size>1&&(cache.size>64||vertices>125000)){
      const oldest=cache.keys().next().value;
      vertices-=cache.get(oldest).size;
      cache.delete(oldest);
    }
    return data;
  }
  function visible(key){
    const data=load(key);
    if(data.ready)return data.tile;
    const buildings=[];
    for(const {at,ordinal,ring,owner} of data.footprints){
      if(!owner)continue;
      const id=blocks.getUint32(at,true),h=blocks.getInt16(at+4,true);
      const measured=h<=0?heights?.(id,ordinal):null;
      const metres=h>0?h*.1:Number.isFinite(measured)&&measured>0?measured:h<0?-3*h:8;
      let base=Infinity,max=-Infinity;
      for(const [x,z] of ring){
        const y=height(x,z);
        base=Math.min(base,y);max=Math.max(max,y);
      }
      const indices=new Uint8Array(buildingsRaw,at+8+ring.length*4,3*blocks.getUint8(at+7));
      for(const i of indices)if(i>=ring.length)invalid();
      buildings.push({ring,indices:Array.from(indices),height:metres,base,top:max+metres,id});
    }
    data.tile.buildings=buildings;
    data.ready=true;
    return data.tile;
  }

  function tiles(x,z,r){
    if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(r)||r<0||
       x+r<0||z+r<0||x-r>X||z-r>Z)return [];
    const west=column(x-r),east=column(x+r),north=row(z-r),south=row(z+r);
    // This is a local scene. Prevent accidental whole-region materialisation.
    if((east-west+1)*(south-north+1)>256)throw RangeError('Vue régionale trop étendue.');
    const result=[];
    for(let j=north;j<=south;j++)for(let i=west;i<=east;i++)result.push(visible(j*cols+i));
    return result;
  }

  function distance2(x,z,a,b,c,d){
    const dx=c-a,dz=d-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
    const u=x-a-t*dx,v=z-b-t*dz;
    return u*u+v*v;
  }
  function road(x,z){
    if(!(x>=0&&x<=X&&z>=0&&z<=Z))return false;
    for(const {a,b,half} of load(tileAt(x,z)).roadContacts){
      if(distance2(x,z,a[0],a[1],b[0],b[1])<=half*half+1e-10)return true;
    }
    return false;
  }

  // A capsule, including both end discs. End-to-edge distances alone miss a
  // fast crossing through the middle of a thin wall, hence the cross test.
  function touches(ring,x,z,u,v,r2){
    let inRing=false;
    const dx=u-x,dz=v-z,moving=dx!==0||dz!==0;
    let [a,b]=ring[ring.length-1];
    for(const [c,d] of ring){
      if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))inRing=!inRing;
      if(distance2(x,z,a,b,c,d)<=r2)return true;
      if(moving){
        if(distance2(u,v,a,b,c,d)<=r2||distance2(a,b,x,z,u,v)<=r2)return true;
        const ex=c-a,ez=d-b,cross=dx*ez-dz*ex;
        if(cross!==0){
          const s=((a-x)*ez-(b-z)*ex)/cross,t=((a-x)*dz-(b-z)*dx)/cross;
          if(s>=0&&s<=1&&t>=0&&t<=1)return true;
        }
      }
      a=c;b=d;
    }
    return inRing;
  }
  function swept(x,z,u,v,r=0){
    if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(u)||!Number.isFinite(v)||
       !Number.isFinite(r)||r<0)return true;
    const w=Math.min(x,u)-r,e=Math.max(x,u)+r,n=Math.min(z,v)-r,s=Math.max(z,v)+r;
    if(e<0||s<0||w>X||n>Z)return false;
    const west=column(w),east=column(e),north=row(n),south=row(s);
    for(let j=north;j<=south;j++)for(let i=west;i<=east;i++){
      for(const p of load(j*cols+i).footprints){
        if(p.west<=e&&p.east>=w&&p.north<=s&&p.south>=n&&touches(p.ring,x,z,u,v,r*r+1e-10))return true;
      }
    }
    return false;
  }
  const blocked=(x,z,r=0)=>swept(x,z,x,z,r);
  const stats=()=>({decoded,retained:cache.size,vertices,indexBytes:ways.bytes()+houses.bytes()});
  return {height,inside,density,tiles,road,blocked,swept,stats};
}
