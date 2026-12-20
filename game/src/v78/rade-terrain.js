// Orthographic local Lambert-93 scene. The renderer owns no game state and
// loads only the three locally bundled streams on opening the survey.
function createTerrain(canvas,meta){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true});
  if(!gl)throw Error('WebGL 2 requis pour le relief.');
  const {width:W,height:H,step:S}=meta,N=W*H;
  const controller=new AbortController(),program=gl.createProgram();
  const vertex=`#version 300 es
    precision highp float;
    layout(location=0) in vec4 data;
    uniform vec3 target,side,up,depth;
    uniform float span,aspect,layer,exaggerate;
    out vec3 world;
    out float detail;
    void main(){
      world=data.xyz;detail=data.w;
      vec3 p=world-target;
      p.y*=exaggerate;
      gl_Position=vec4(2.*dot(p,side)/span,2.*dot(p,up)*aspect/span,
        (dot(p,depth)-(layer==1.?2.:0.))/(span*2.+4500.),1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec3 world;
    in float detail;
    uniform float layer,span;
    out vec4 pixel;
    void main(){
      vec3 n=normalize(cross(dFdx(world),dFdy(world)));
      if(layer==0.&&n.y<0.)n=-n;
      float sun=clamp(dot(n,normalize(vec3(-.72,.68,-.46))),-.6,1.);
      vec3 c;
      if(layer==2.){
        float roof=step(.93,abs(n.y));
        c=mix(vec3(.33,.45,.51),mix(vec3(.72,.76,.72),vec3(.97,.75,.53),detail),roof);
        c*=.81+sun*.37;
        vec2 st=vec2(dot(world.xz,vec2(n.z,-n.x))/3.35,world.y/3.15);
        float pattern=step(.36,fract(st.x))*step(.39,fract(st.y));
        c=mix(c,vec3(.19,.28,.34),pattern*.51*(1.-roof)*(1.-smoothstep(330.,1300.,span)));
      }else if(layer==1.){
        c=mix(vec3(1.,.53,.145),vec3(.95,.83,.62),clamp((detail-1.)*.22,0.,1.));
      }else{
        float h=world.y;
        float urban=max(0.,detail);
        vec3 rock=mix(vec3(.12,.27,.25),vec3(.55,.53,.42),smoothstep(115.,710.,h));
        rock=mix(rock,vec3(.76,.71,.58),smoothstep(550.,1050.,h));
        c=mix(rock,vec3(.32,.39,.43),min(1.,urban*.78));
        c*=.52+.8*sun+.42*clamp((1.-n.y)*4.,0.,1.);
        float contour=abs(fract(h*.02+.5)-.5);
        float ink=1.-smoothstep(0.,max(.004,fwidth(h)*.024),contour);
        if(h>12.)c*=1.-ink*.23;
        if(h<.5&&detail<.015)c=mix(vec3(.026,.11,.18),vec3(.042,.244,.33),
          .48+.14*sin(world.x*.025+world.z*.062));
        if(detail<0.)c*=.6;
      }
      pixel=vec4(c,1.);
    }`;
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const loc={};
  for(const name of ['target','side','up','depth','span','aspect','layer','exaggerate'])
    loc[name]=gl.getUniformLocation(program,name);
  async function load(rec){
    const response=await fetch('data/v78/'+rec.file,{signal:controller.signal});
    if(!response.ok)throw Error(rec.file+' indisponible');
    const data=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    if(data.byteLength!==rec.rawBytes)throw Error('Flux géographique incomplet');
    return data;
  }
  const buildingTiles=new Map(),roadTiles=new Map(),overview=[],buffers=new Map();
  let elevation,member,density,buildings,land,disposed=false;
  // Same diagonal as the triangles below. Roads and foundations meet the
  // surface on slopes without introducing a second elevation datum.
  function height(x,z){
    const i=Math.max(0,Math.min(W-1.00001,x/S)),j=Math.max(0,Math.min(H-1.00001,z/S));
    const a=Math.floor(i),b=Math.floor(j),p=a+b*W,u=i-a,v=j-b;
    return u+v<=1?elevation[p]*(1-u-v)+elevation[p+1]*u+elevation[p+W]*v:
      elevation[p+W+1]*(u+v-1)+elevation[p+W]*(1-u)+elevation[p+1]*(1-v);
  }
  function tile(map,x,z){
    const id=Math.floor(x/400)+Math.floor(z/400)*512;
    if(!map.has(id))map.set(id,[]);
    return map.get(id);
  }
  function indexRoads(raw){
    const v=new DataView(raw),sets=[[],[],[],[],[],[]];
    let i=0;
    while(i<raw.byteLength){
      const road=v.getUint8(i+4),n=v.getUint16(i+5,true);
      i+=7;
      let a,b;
      for(let j=0;j<n;j++,i+=4){
        const x=2*v.getUint16(i,true),z=2*v.getUint16(i+2,true);
        if(j&&(x!==a||z!==b)){
          const steps=Math.ceil(Math.hypot(x-a,z-b)/55);
          let u=a,w=b;
          for(let k=1;k<=steps;k++){
            const l=a+(x-a)*k/steps,r=b+(z-b)*k/steps;
            tile(roadTiles,u,w).push(u,w,l,r,road);
            if(road<5)sets[road].push(u,height(u,w),w,road,l,height(l,r),r,road);
            u=l;w=r;
          }
        }
        a=x;b=z;
      }
    }
    for(let k=1;k<5;k++)overview.push(upload(sets[k]));
  }
  function indexBuildings(raw,heights){
    let building=0;
    buildings=new DataView(raw);
    const v=buildings;
    for(let i=0;i<raw.byteLength;){
      const x=v.getUint8(i)*2000,z=v.getUint8(i+1)*2000,end=i+6+v.getUint32(i+2,true);
      i+=6;
      while(i<end){
        const n=v.getUint8(i+6),faces=v.getUint8(i+7);
        const h=heights.getUint16(building++*2,true);
        if(h>0&&v.getInt16(i+4,true)<=0)v.setInt16(i+4,h,true);
        tile(buildingTiles,x+v.getInt16(i+8,true)*.1,z+v.getInt16(i+10,true)*.1).push(i,x,z);
        i+=8+n*4+faces*3;
      }
      if(i!==end)throw Error('Îlot incomplet');
    }
  }
  function blocks(list){
    const out=[],v=buildings;
    for(let j=0;j<list.length;j+=3){
      const i=list[j],h=v.getInt16(i+4,true),n=v.getUint8(i+6),faces=v.getUint8(i+7);
      const H=h>0?h*.1:h<0?-3*h:8,shade=.15+v.getUint32(i,true)%11*.07;
      let at=i+8,y=-Infinity;
      const x=[],z=[],floor=[];
      for(let k=0;k<n;k++,at+=4){
        x[k]=list[j+1]+v.getInt16(at,true)*.1;z[k]=list[j+2]+v.getInt16(at+2,true)*.1;
        floor[k]=height(x[k],z[k])-1;y=Math.max(y,floor[k]+1);
      }
      const top=k=>out.push(x[k],y+H,z[k],shade);
      const base=k=>out.push(x[k],floor[k],z[k],shade);
      for(let k=0;k<faces*3;k++)top(v.getUint8(at++));
      for(let k=0;k<n;k++){
        const a=(k+1)%n;
        base(k);base(a);top(k);top(k);base(a);top(a);
      }
    }
    return out;
  }
  function routes(list){
    const out=[];
    for(let i=0;i<list.length;i+=5){
      const x=list[i],z=list[i+1],u=list[i+2],v=list[i+3],type=list[i+4];
      const half=[0,5.6,4.6,3.8,3.2,2.4][type],d=Math.hypot(u-x,v-z);
      const dx=half*(v-z)/d,dz=half*(x-u)/d;
      const pt=(a,b)=>out.push(a,height(a,b)+.6,b,type);
      pt(x+dx,z+dz);pt(u+dx,v+dz);pt(x-dx,z-dz);
      pt(u+dx,v+dz);pt(x-dx,z-dz);pt(u-dx,v-dz);
    }
    return out;
  }
  function upload(values){
    const b=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,b);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);
    return {b,n:values.length/4};
  }
  function render(layer,buf,mode=gl.TRIANGLES){
    gl.uniform1f(loc.layer,layer);
    gl.bindBuffer(gl.ARRAY_BUFFER,buf.b);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);
    gl.drawArrays(mode,0,buf.n);
  }
  function terrain(x,z,r){
    const stride=r>21000?3:r>10000?2:1;
    const a=Math.max(0,Math.floor((x-r)/S)),b=Math.max(0,Math.floor((z-r)/S));
    const c=Math.min(W-1,Math.ceil((x+r)/S)),d=Math.min(H-1,Math.ceil((z+r)/S));
    if(land&&land.key===[a,b,c,d,stride].join())return;
    if(land)gl.deleteBuffer(land.b);
    const out=[];
    const vertex=(i,j)=>{
      const p=i+j*W;
      out.push(i*S,elevation[p],j*S,!member[p]?-1:Math.min(1,density[p]*.15));
    };
    for(let j=b;j<d;j+=stride)for(let i=a;i<c;i+=stride){
      const l=Math.min(c,i+stride),k=Math.min(d,j+stride);
      vertex(i,j);vertex(l,j);vertex(i,k);vertex(l,j);vertex(l,k);vertex(i,k);
    }
    land=upload(out);land.key=[a,b,c,d,stride].join();
  }
  function draw({x,z,range,yaw,tilt}){
    if(disposed||!elevation)return;
    const {width,height:h}=canvas,aspect=width/h,sy=Math.sin(yaw),cy=Math.cos(yaw);
    const st=Math.sin(tilt),ct=Math.cos(tilt),r=range*.5*Math.hypot(1,1/(aspect*st));
    gl.viewport(0,0,width,h);gl.clearColor(.027,.08,.14,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
    gl.useProgram(program);
    gl.uniform3f(loc.target,x,height(x,z),z);
    gl.uniform3f(loc.side,cy,0,sy);gl.uniform3f(loc.up,sy*st,ct,-cy*st);
    gl.uniform3f(loc.depth,sy*ct,-st,-cy*ct);
    gl.uniform1f(loc.aspect,aspect);gl.uniform1f(loc.span,range);
    gl.uniform1f(loc.exaggerate,Math.min(3.2,Math.max(1,range/16000)));
    terrain(x,z,r*1.35+600);render(0,land);
    function detail(map,layer,bake){
      for(let b=Math.max(0,Math.floor((z-r-350)/400));b<=(z+r+350)/400;b++)
        for(let a=Math.max(0,Math.floor((x-r-350)/400));a<=(x+r+350)/400;a++){
          const tile=a+b*512,key=layer+'-'+tile;
          if(!map.has(tile))continue;
          const buf=buffers.get(key)||upload(bake(map.get(tile)));
          buffers.delete(key);buffers.set(key,buf);render(layer,buf);
        }
    }
    if(r<5200)detail(roadTiles,1,routes);
    else overview.forEach((v,i)=>{if(i<2||range<42000||i===2)render(1,v,gl.LINES);});
    if(r<2350)detail(buildingTiles,2,blocks);
    let retained=0;
    for(const [key,buf] of Array.from(buffers).reverse()){
      retained+=buf.n*16;
      if(retained>64000000){gl.deleteBuffer(buf.b);buffers.delete(key);}
    }
  }
  const ready=Promise.all([load(meta.grid),load(meta.roads),load(meta.buildings),load(meta.heights)]).then(([g,r,b,h])=>{
    if(disposed)return;
    elevation=new Int16Array(g,0,N);member=new Uint8Array(g,2*N,N);density=new Uint8Array(g,3*N,N);
    indexRoads(r);indexBuildings(b,new DataView(h));
  });
  function dispose(){
    disposed=true;controller.abort();
    for(const v of [...overview,...buffers.values(),land])if(v)gl.deleteBuffer(v.b);
    gl.deleteProgram(program);buffers.clear();buildingTiles.clear();roadTiles.clear();
  }
  return {draw,ready,dispose};
}
