// OSM point features stay at their Lambert-93 nodes. Do not silently move a
// lamp or a crossing onto an invented curb when the simplified road overlaps it.
// A small number of fictional signs are separate from that survey.
function escaleStreetLayout(world,route,people=[],cars=[]){
  const {objects,points}=route;
  const kept=[],occupied=new Map();
  function near(x,z){
    let best=Infinity,angle=0;
    for(let i=1;i<points.length;i++){
      const [u,v]=points[i-1],[a,b]=points[i],dx=a-u,dz=b-v;
      const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
      const d=(x-u-dx*t)**2+(z-v-dz*t)**2;
      if(d<best){best=d;angle=Math.atan2(dx,dz);}
    }
    return {best,angle};
  }
  function keep(item,angle){
    const [kind,x,z]=item;
    if(!world.inside(x,z)||world.road(x,z)||world.blocked(x,z,kind==='tree' ? .25 : .14))return false;
    const half=kind==='bench' ? .92 : kind==='sign' ? .66 : 0;
    for(const person of people){
      const [[a,b],[u,v]]=person.path||[[person.x,person.z],[person.x,person.z]];
      const dx=u-a,dz=v-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
      if((x-a-dx*t)**2+(z-b-dz*t)**2<(.64+half)**2)return false;
    }
    for(const car of cars){
      const a=car.parkX??car.x,b=car.parkZ??car.z;
      if((a-x)**2+(b-z)**2<(car.length*.5+.4+half)**2)return false;
    }
    if(half){
      const dx=half*Math.sin(angle),dz=half*Math.cos(angle);
      if(world.swept(x-dx,z-dz,x+dx,z+dz,.24)||world.road(x-dx,z-dz)||world.road(x+dx,z+dz))return false;
    }
    const a=Math.floor(x/2),b=Math.floor(z/2);
    for(let u=a-1;u<=a+1;u++)for(let v=b-1;v<=b+1;v++)
      for(const [sx,sz,r] of occupied.get(u+v*50000)||[])
        if((sx-x)**2+(sz-z)**2<(r+half+.46)**2)return false;
    const key=a+b*50000;
    if(!occupied.has(key))occupied.set(key,[]);
    occupied.get(key).push([x,z,half]);
    kept.push([...item,angle]);
    return true;
  }
  for(const item of objects){
    const {best,angle}=near(item[1],item[2]);
    if(best>(route.half+.14)**2)keep(item,angle);
  }
  // The courier network installs a double-sided street plaque at each end.
  // Search along the actual line. Keep the delivery points themselves free.
  for(const end of [0,1]){
    const path=end?points.slice().reverse():points;
    let travelled=0,placed=false;
    for(let i=1;i<path.length&&!placed&&travelled<54;i++){
      const [u,v]=path[i-1],[x,z]=path[i],dist=Math.hypot(x-u,z-v);
      const fx=(x-u)/dist,fz=(z-v)/dist;
      for(let t=Math.max(0,7-travelled);t<dist&&!placed;t+=2.5){
        for(const side of [1,-1]){
          const offset=(route.half+1.12)*side;
          const px=u+fx*t+fz*offset,pz=v+fz*t-fx*offset;
          if(near(px,pz).best<(route.half+.84)**2)continue;
          placed=keep(['sign',px,pz,-1-end],Math.atan2(fx,fz));
          if(placed)break;
        }
      }
      travelled+=dist;
    }
  }
  return {items:kept,name:route.name,way:route.way};
}

// Ignore an entire prop only while it obstructs the chase arm. This is
// independent of the tile cache, so orbiting restores the same OSM node.
function escaleObstructsView([kind,x,z],eye,player){
  const u=player.x-eye[0],v=player.z-eye[2],len=u*u+v*v;
  const dx=x-eye[0],dz=z-eye[2];
  if(len<.01)return dx*dx+dz*dz<.55**2;
  const t=(dx*u+dz*v)/len;
  const tree=kind==='tree';
  if(t>1||t<0&&dx*dx+dz*dz>(tree?2:.65)**2)return false;
  const w=Math.max(0,t);
  // A tree has a much wider silhouette at camera height than near the rider.
  const radius=tree?3.65-1.6*w:kind==='sign'||kind==='bench'?1.2:.68;
  return (dx-w*u)**2+(dz-w*v)**2<radius*radius;
}

// Opaque street furniture and foliage. A small local set is batched on the
// CPU. Only reselect it after 18 m of movement or when changing commune.
function createEscaleScenery(gl,rig,world){
  const program=rig.program(gl,`#version 300 es
    precision highp float;
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 albedo;
    layout(location=2) in vec3 custom;
    out vec3 rel,rgb,attr;
    uniform mat4 vp;
    uniform vec3 eye;
    void main(){
      rel=point-eye;rgb=albedo;attr=custom;
      gl_Position=vp*vec4(rel,1.);
    }`,`#version 300 es
    precision highp float;
    in vec3 rel,rgb,attr;
    uniform sampler2D label;
    out vec4 pixel;
    void main(){
      vec3 n=normalize(cross(dFdx(rel),dFdy(rel)));
      float d=length(rel);
      vec3 view=normalize(rel);
      vec3 sun=vec3(-.875,.123,.468);
      float diffuse=max(0.,dot(n,sun));
      float fresnel=pow(1.-clamp(dot(n,-view),0.,1.),4.);
      vec3 lit=rgb*(.62+diffuse*.42+.21*n.y)+fresnel*vec3(.039,.08,.096);
      if(attr.z>2.5)lit=texture(label,attr.xy).rgb;
      else if(attr.z>1.5){
        float noise=.36*sin(32.*attr.x+sin(25.*attr.y))+.16*cos(47.*attr.y)+.48;
        lit=mix(lit,lit*(.73+.61*noise),1.-smoothstep(25.,57.,d));
        lit+=vec3(.17,.13,.04)*fresnel;
      }else if(attr.z>.5)lit=rgb;
      float fog=smoothstep(35.,166.,d);
      float glow=max(0.,dot(view,sun));
      pixel=vec4(mix(lit,vec3(.588,.586,.657)+vec3(.397,.146,.047)*glow*glow,fog),1.);
    }`);
  const buffer=gl.createBuffer(),vao=gl.createVertexArray(),texture=gl.createTexture();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12);
  }
  gl.bindVertexArray(null);
  const view=gl.getUniformLocation(program,'vp'),camera=gl.getUniformLocation(program,'eye');
  const label=gl.getUniformLocation(program,'label');
  const ranges=[];
  let previous=null,cx=0,cz=0,vertices=0,disposed=false;
  function plaque(name){
    const canvas=document.createElement('canvas');
    canvas.width=1024;canvas.height=320;
    const c=canvas.getContext('2d');
    c.fillStyle='#061d31';c.fillRect(0,0,1024,320);
    c.fillStyle='#56e4c4';c.fillRect(0,0,25,320);
    c.fillStyle='#ffc279';c.font='700 41px monospace';c.fillText('SOMA   //   ESCALE',64,72);
    c.textAlign='right';c.fillText('2197',962,72);
    c.textAlign='left';c.fillStyle='#f9f8dd';c.font='bold 86px sans-serif';c.fillText(name,61,187,902);
    c.fillStyle='#72f8d3';c.font='700 43px monospace';c.fillText('MÉTROPOLE   •   COURSIERS',64,272,885);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  }
  function upload(set,eye){
    if(previous!==set)plaque(set.name||'Escale');
    previous=set;cx=eye[0];cz=eye[2];
    const data=[],near=[];
    for(const item of set.items){
      const distance=(item[1]-cx)**2+(item[2]-cz)**2;
      if(distance<170**2)near.push({item,distance});
    }
    near.sort((a,b)=>a.distance-b.distance);
    ranges.length=0;
    for(const {item} of near.slice(0,112)){
      const start=data.length/9;
      escaleStreetMesh(data,item,world);
      ranges.push({item,start,end:data.length/9});
    }
    vertices=data.length/9;
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
  }
  function draw(vp,eye,set,player){
    if(disposed||!set?.items)return {count:0,triangles:0,occluded:0};
    let hidden=0,occluded=0;
    if(previous!==set||(cx-eye[0])**2+(cz-eye[2])**2>18**2)upload(set,eye);
    if(vertices){
      gl.useProgram(program);gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(label,0);
      gl.uniform3fv(camera,eye);gl.uniformMatrix4fv(view,false,vp);
      gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);
      // Submit contiguous spans without rebuilding meshes or uploading again.
      let first=0;
      for(const {item,start,end} of ranges){
        if(!escaleObstructsView(item,eye,player))continue;
        if(start>first)gl.drawArrays(gl.TRIANGLES,first,start-first);
        hidden+=end-start;occluded++;first=end;
      }
      if(first<vertices)gl.drawArrays(gl.TRIANGLES,first,vertices-first);
      gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);
    }
    return {count:ranges.length-occluded,triangles:(vertices-hidden)/3,occluded};
  }
  function dispose(){
    if(disposed)return;
    disposed=true;previous=null;
    gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);gl.deleteTexture(texture);gl.deleteProgram(program);
  }
  return {draw,dispose};
}

// Object-space tangent follows the closest road segment. Form, scale and
// orientation are art direction. Only the base node position comes from OSM.
function escaleStreetMesh(out,[kind,x,z,id,angle],world){
  const y=world.height(x,z),fx=Math.sin(angle),fz=Math.cos(angle);
  const p=(u,v,w)=>[x+fx*u+fz*w,y+v,z+fz*u-fx*w];
  const metal=[.108,.162,.213],trim=[.48,.57,.6],amber=[1,.72,.26],mint=[.17,.992,.81];
  const black=[.041,.079,.095],tau=2*Math.PI;
  function vertex(a,c,m,u=0,v=0){out.push(...a,...c,u,v,m);}
  function quad(a,b,c,d,col,mode=0){
    vertex(a,col,mode,0,1);vertex(b,col,mode,1,1);vertex(c,col,mode,1,0);
    vertex(a,col,mode,0,1);vertex(c,col,mode,1,0);vertex(d,col,mode,0,0);
  }
  function box(u,v,w,a,b,c,col,mode=0){
    const layers=[v-b/2,v+b/2].map(h=>[p(u-a/2,h,w-c/2),p(u+a/2,h,w-c/2),
      p(u+a/2,h,w+c/2),p(u-a/2,h,w+c/2)]);
    const [l,h]=layers;
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(l[i],l[j],h[j],h[i],col,mode);}
    quad(...l,col,mode);quad(...h,col,mode);
  }
  function shaft(u,v,w,a,b,c,r,s,col,n=6){
    for(let i=0;i<n;i++){
      const lo=t=>p(u+r*Math.sin(t),v,w+r*Math.cos(t));
      const hi=t=>p(a+s*Math.sin(t),b,c+s*Math.cos(t));
      const t=i*tau/n,t2=(i+1)*tau/n;
      quad(lo(t),lo(t2),hi(t2),hi(t),col);
    }
  }
  if(kind==='tree'){
    let seed=(id%4294967296)>>>0;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const slim=random()<.22,h=slim?3.5+random()*2:3.1+random()*2.2;
    const wood=[.31,.235,.164],tilt=random()*.48-.24;
    shaft(0,-.22,0,tilt,h,0,.203,.096,wood,8);
    // Lobed crowns, branch forks and tapering trunks share one opaque pass.
    // The thin profile and umbrella crown are regional interpretations.
    const leaf=[.115+.084*random(),.206+.107*random(),.114+.043*random()];
    for(let k=0;k<6;k++){
      const theta=tau*k/5.23;
      const radius=k===5?0:slim ? .31 : 1.04+random()*.59;
      const ax=tilt+Math.sin(theta)*radius,az=Math.cos(theta)*radius;
      const top=h+(k===5?1.17:random()*.67);
      const width=(slim ? .55 : 1.18)+random()*.52;
      if(k!==5)shaft(tilt*.66,h*.68,0,ax,top,az,.091,.044,wood,4);
      const scale=slim?2.45:.84+random()*.54;
      const col=leaf.map(c=>c*(.86+random()*.26+(k===5 ? .18 : 0)));
      const points=[];
      for(let j=0;j<9;j++){
        const angle=theta+tau*j/9,bump=.8+random()*.35;
        points.push(p(ax+width*bump*Math.cos(angle),top+scale*(random()-.5)*.54,az+width*bump*Math.sin(angle)));
      }
      for(let j=0;j<9;j++){
        const a=points[j],b=points[(j+1)%9];
        quad(p(ax,top+scale,az),a,p(ax,top-scale*.73,az),b,col,2);
      }
    }
    return;
  }
  if(kind==='bench'){
    for(const side of [-.68,.68]){
      box(side,.18,0,.084,.53,.42,metal);
      box(side,.64,.223,.071,.54,.058,metal);
      box(side,.31,0,.096,.04,.45,trim);
    }
    for(let i=0;i<5;i++)box(0,.448,.097*(i-2),1.8,.072,.088,[.621,.343+.02*i,.192]);
    for(let i=0;i<3;i++)box(0,.636+.118*i,.244,1.8,.103,.071,[.594,.323,.187]);
    return;
  }
  const lamp=kind==='lamp',sign=kind==='sign',signal=kind==='signal';
  const h=lamp?5.56:sign?2.72:signal?3.01:2.81;
  shaft(0,-.15,0,0,h,0,.082,.046,metal);
  shaft(0,-.13,0,0,.38,0,.133,.105,trim);
  shaft(0,.42,0,0,.467,0,.095,.095,amber);
  if(lamp){
    box(0,h,0,.94,.13,.43,metal);box(0,h-.078,0,.85,.051,.365,amber,1);
    box(0,h-.23,0,.28,.13,.28,trim);
  }else if(signal){
    // Position indicator only. No invented live timing or traffic priority.
    box(0,h-.29,0,.32,1.03,.39,black);
    for(const dir of [-1,1])for(let j=0;j<3;j++){
      box(.184*dir,h-.29+(j-1)*.299,0,.048,.199,.201,j===1?amber:metal,j===1?1:0);
    }
  }else if(sign){
    box(0,h-.13,0,.17,.58,1.55,metal);
    box(0,h+.153,0,.192,.032,1.568,mint,1);
    for(const s of [-1,1]){
      const face=(w,v)=>p(-s*.089,h-.13+v,-s*w);
      quad(face(-.742,-.237),face(.742,-.237),face(.742,.237),face(-.742,.237),black,3);
    }
  }else{
    box(0,1.35,0,.14,1.47,.445,metal);
    box(0,h-.24,0,.144,.51,.5,black);
    for(const d of [-1,1]){
      box(.077*d,h-.25,0,.024,.395,.395,[.083,.372,.644],1);
      box(.091*d,h-.25,0,.015,.19,.28,mint,1);
      for(let j=0;j<9;j++)box(.077*d,1.68-j*.078,0,.011,.029,.312,j===0?amber:trim,1);
    }
    box(0,h+.034,0,.184,.073,.51,mint,1);
  }
}
