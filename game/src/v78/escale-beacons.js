// OSM supplies the centre of a signal, often on the centreline. Keep its
// light above that point. Verge supports and stop markings are interpreted.
function escaleSignalMast(world,head,people,items,cars,used){
  const {x,z,fx,fz,half}=head;
  function near(u,v,a,b,c,d,r){
    const dx=c-a,dz=d-b;
    const t=Math.max(0,Math.min(1,((u-a)*dx+(v-b)*dz)/(dx*dx+dz*dz||1)));
    return (u-a-t*dx)**2+(v-b-t*dz)**2<r*r;
  }
  // Prefer the driver's right. Check the foot of the column, the whole
  // overhead arm and the reserved paths, not just the notional road width.
  for(const side of [1,-1])for(const extra of [.57,1.08,1.62,2.18]){
    const span=(half+extra)*side,u=x-fz*span,v=z+fx*span;
    if(!world.inside(u,v)||world.swept(x,z,u,v,.24))continue;
    if(world.road(u,v)||world.road(u-.23,v)||world.road(u+.23,v)||
       world.road(u,v-.23)||world.road(u,v+.23))continue;
    if(used.some(p=>(p.x-u)**2+(p.z-v)**2<1))continue;
    if(items.some(([type,a,b])=>type==='tree'?near(a,b,x,z,u,v,3):
       (a-u)**2+(b-v)**2<(type==='bench'||type==='sign'?1.21:.6)**2))continue;
    if(cars.some(c=>((c.parkX??c.x)-u)**2+((c.parkZ??c.z)-v)**2<(c.length*.5+.32)**2))continue;
    if(people.some(p=>p.path?near(u,v,...p.path[0],...p.path[1],.74):
       (p.x-u)**2+(p.z-v)**2<.74**2))continue;
    return {x:u,z:v,span};
  }
  return null;
}

function createEscaleBeacons(gl,rig,world){
  // The largest current extract has 14 heads. All geometry is immutable
  // for one contract. Changing colour only requires a uniform update.
  const limit=32,phases=new Float32Array(limit);
  const program=rig.program(gl,`#version 300 es
    precision highp float;
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 material;
    layout(location=2) in vec4 detail;
    uniform mat4 vp;
    uniform vec3 eye;
    uniform float phases[32];
    out vec3 rel,rgb;
    out vec2 uv;
    flat out float mode,phase;
    void main(){
      rel=point-eye;rgb=material;uv=detail.xy;
      mode=detail.z;
      float lamp=phases[int(detail.w)];
      phase=abs(lamp);
      gl_Position=vp*vec4(rel,1.);
      if(lamp==0.||(mode<0.&&lamp<0.))gl_Position=vec4(3.,3.,3.,1.);
    }`,`#version 300 es
    precision highp float;
    in vec3 rel,rgb;
    in vec2 uv;
    flat in float mode,phase;
    out vec4 pixel;
    void main(){
      float d=length(rel);
      vec3 ray=rel/max(.001,d);
      vec3 sun=vec3(-.875,.123,.468);
      vec3 n=normalize(cross(dFdx(rel),dFdy(rel)));
      vec3 hue=phase<1.5?vec3(1.,.045,.049):phase<2.5?vec3(1.,.52,.025):vec3(.025,1.,.39);
      float rim=pow(1.-clamp(dot(n,-ray),0.,1.),4.);
      vec3 color=rgb*(.69+.41*max(dot(n,sun),0.)+.2*n.y)+rim*vec3(.064,.12,.17);
      if(mode>4.5){
        // Convex glow on the approach side and a shorter light spill on
        // the asphalt. Depth testing keeps both behind solid objects.
        float r2=dot(uv,uv);
        float a=exp(-r2*5.)*(1.-smoothstep(.65,1.,r2));
        if(mode<5.5){
          if(abs(phase-rgb.z)>.1)discard;
          a*=smoothstep(.25,.78,dot(ray.xz,rgb.xy))*(.62+smoothstep(20.,95.,d));
        }else a*=.24;
        pixel=vec4(hue*a*(1.-smoothstep(110.,168.,d)),0.);
        return;
      }
      if(mode>3.5)color=hue;
      else if(mode>2.5)color=rgb;
      else if(mode>1.5){
        // Interlaced edge of a projected housing without a physical pole.
        color=vec3(.082,.57,.66)*(.76+.23*sin(78.*rel.y));
      }else if(mode>.5){
        float r=length(uv);
        if(r>1.)discard;
        float facing=smoothstep(.19,.62,dot(ray.xz,rgb.xy));
        float grit=sin(uv.x*50.)*sin(uv.y*50.)*(1.-smoothstep(3.,13.,d));
        color=vec3(.043,.069,.083)+.06*max(uv.y,0.);
        if(abs(phase-rgb.z)<.1){
          vec3 beam=hue*(1.15+.14*grit)+vec3(.38)*(1.-smoothstep(.0,.79,r));
          color=mix(color,beam,facing);
        }
        color=mix(color,vec3(.02,.031,.042),smoothstep(.84,1.,r));
      }
      float spec=max(dot(ray,sun),0.);
      float fog=smoothstep(42.,170.,d);
      if(mode==1.||mode==4.)fog*=.55;
      pixel=vec4(mix(color,vec3(.588,.586,.657)+vec3(.397,.146,.047)*spec*spec,fog),1.);
    }`);
  const vao=gl.createVertexArray(),buffer=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,12*i);
  }
  gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);
  const view=gl.getUniformLocation(program,'vp'),camera=gl.getUniformLocation(program,'eye');
  const lamps=gl.getUniformLocation(program,'phases[0]');
  let previous=null,solid=0,glow=0,disposed=false;
  const supports=[];
  function upload(lights,people,items,cars){
    const {heads,stops}=lights;
    if(heads.length>limit)throw RangeError('Trop de feux dans la scène.');
    const data=[],halos=[],used=[];
    supports.length=0;
    for(let i=0;i<heads.length;i++){
      const head=heads[i],{x,z,fx,fz}=head;
      const base=world.height(x,z);
      const mast=escaleSignalMast(world,head,people,items,cars,used);
      supports.push(mast);
      if(mast)used.push(mast);
      // Local axes are camera right, vertical and direction of travel.
      const p=(u,v,w)=>[x-fz*u+fx*w,base+v,z+fx*u+fz*w];
      function quad(a,b,c,d,rgb,mode=0){
        const out=mode>=5?halos:data;
        const vertex=(q,u,v)=>out.push(...q,...rgb,u,v,mode,i);
        vertex(a,-1,-1);vertex(b,1,-1);vertex(c,1,1);
        vertex(a,-1,-1);vertex(c,1,1);vertex(d,-1,1);
      }
      function box(u,v,w,b,h,l,color,mode){
        const [low,high]=[-1,1].map(s=>[p(u-b,v+s*h,w-l),p(u+b,v+s*h,w-l),
          p(u+b,v+s*h,w+l),p(u-b,v+s*h,w+l)]);
        for(let j=0;j<4;j++){
          const k=(j+1)%4;
          quad(low[j],low[k],high[k],high[j],color,mode);
        }
        quad(...low,color,mode);quad(...high,color,mode);
      }
      const steel=[.18,.255,.292],black=[.034,.058,.075],trim=[.62,.76,.76];
      const amber=[1,.64,.22];
      if(mast){
        const a=mast.span,lo=world.height(mast.x,mast.z)-base-.13,top=5.96;
        box(a,(top+lo)*.5,0,.079,(top-lo)*.5,.079,steel,-1);
        box(a,lo+.35,0,.14,.35,.14,black,-1);
        for(const y of [.29,.55])box(a,lo+y,0,.145,.045,.145,amber,-1);
        box(a*.5,top,0,Math.abs(a)*.5+.09,.086,.084,steel,-1);
        box(0,5.78,0,.077,.14,.073,steel,-1);
        box(a,top+.11,0,.092,.032,.092,amber,-1);
      }
      // Dark back and contrast rim, three separate lenses with sun hoods.
      box(0,4.93,0,.317,.79,.124,mast?trim:steel,mast?0:2);
      box(0,4.93,-.117,.283,.752,.046,black);
      for(let j=1;j<=3;j++){
        const h=4.93+(2-j)*.474,paint=[fx,fz,j];
        const panel=(size,w,mode)=>quad(p(-size,h-size,w),p(size,h-size,w),
          p(size,h+size,w),p(-size,h+size,w),paint,mode);
        panel(.217,-.174,1);
        panel(.91,-.365,5);
        for(let k=0;k<8;k++){
          const hood=(q,w)=>p(.222*Math.sin(q),h+.222*Math.cos(q),w);
          const a=(k-4)*.367,b=a+.367;
          quad(hood(a,-.16),hood(b,-.16),hood(b,-.32),hood(a,-.32),steel);
        }
      }
      if(!mast)for(const y of [4.025,4.11,5.79]){
        box(0,y,0,.34,.012,.09,steel,2);
      }
      // One dashed line per controlled approach, even if a junction has
      // several synchronised signal heads. Sample the relief at each corner.
      for(const s of stops){
        if(s.id!==head.id)continue;
        const ground=(u,w)=>{
          const a=s.x-s.fz*u+s.fx*w,b=s.z+s.fx*u+s.fz*w;
          return [a,world.height(a,b)+.074,b];
        };
        const stripe=(u,b,w,l,rgb,mode)=>quad(ground(u-b,w-l),ground(u+b,w-l),
          ground(u+b,w+l),ground(u-b,w+l),rgb,mode);
        const n=Math.max(1,Math.floor((s.half-.54)/.89));
        for(let k=-n;k<=n;k++)stripe(k*.89,.258,0,.159,[.94,.96,.93],3);
        for(const sign of [-1,1]){
          const u=sign*(s.half-.38);
          stripe(u,.126,-.32,.08,steel,4);
          stripe(u,.38,-.50,.72,steel,6);
        }
      }
    }
    solid=data.length/10;glow=halos.length/10;
    const vertices=new Float32Array(data.length+halos.length);
    vertices.set(data);vertices.set(halos,data.length);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,null);
    previous=lights;
  }
  function draw(vp,eye,lights,state,people=[],objects,cars=[]){
    if(disposed||!lights?.heads?.length)return {count:0,triangles:0};
    if(previous!==lights)upload(lights,people,objects?.items||[],cars);
    let count=0;
    const dx=state.x-eye[0],dz=state.z-eye[2];
    for(let i=0;i<lights.heads.length;i++){
      const h=lights.heads[i],mast=supports[i];
      if((h.x-eye[0])**2+(h.z-eye[2])**2>170**2){phases[i]=0;continue;}
      const phase=h.phase==='red'?1:h.phase==='amber'?2:3;
      let hidden=false;
      if(mast){
        const u=mast.x-eye[0],v=mast.z-eye[2];
        const t=Math.min(1,Math.max(0,(u*dx+v*dz)/(dx*dx+dz*dz||1)));
        hidden=(u-t*dx)**2+(v-t*dz)**2<.68**2;
      }
      phases[i]=hidden?-phase:phase;
      count++;
    }
    if(!count)return {count,triangles:0};
    gl.useProgram(program);gl.bindVertexArray(vao);
    gl.uniformMatrix4fv(view,false,vp);gl.uniform3fv(camera,eye);gl.uniform1fv(lamps,phases);
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);
    gl.drawArrays(gl.TRIANGLES,0,solid);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES,solid,glow);
    gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);
    return {count,triangles:(solid+glow)/3};
  }
  function dispose(){
    if(disposed)return;
    previous=null;disposed=true;supports.length=0;
    gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);gl.deleteProgram(program);
  }
  return {draw,dispose};
}
