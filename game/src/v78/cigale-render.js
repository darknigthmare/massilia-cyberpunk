// Shared material pass for the campaign and the optional 3D inspection view.
// Per-context resources are immutable after the first mesh upload.
function makeCigaleRender() {
  const pose=makeCigalePose(),contexts=new WeakMap();
  const vertex=`#version 300 es
    precision highp float;
    layout(location=0) in vec4 aPoint;
    layout(location=1) in vec4 aNormal;
    layout(location=2) in vec4 aTint;
    layout(location=3) in vec4 aFinish;
    uniform mat4 uVP,uJoint[12];
    out vec3 world,norm,local;
    out vec4 tint,finish;
    flat out float kind;
    void main() {
      int id=int(aPoint.w);
      mat4 m=uJoint[id];
      // The glove follows the grip, the shoulder follows the rib cage.
      local=aPoint.xyz;
      if(id==8||id==9){
        float w=smoothstep(.04,.31,local.z);
        m=uJoint[id]*(1.-w)+uJoint[1]*w;
      }
      world=(m*vec4(local,1.)).xyz;
      norm=mat3(m)*aNormal.xyz;
      kind=aNormal.w;tint=aTint;finish=aFinish;
      gl_Position=uVP*vec4(world,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec3 world,norm,local;
    in vec4 tint,finish;
    flat in float kind;
    uniform vec3 uEye, uLight, uFog;
    uniform vec4 uClimate;
    uniform vec4 uRoad;
    uniform vec4 uBody; // Half-length, waist height, blue and red circuits.
    uniform float uLamp,uBike,uArm;
    uniform vec3 uPaint;
    #ifdef HARBOUR
    uniform sampler2D uHarbour;
    #endif
    out vec4 pixel;
    float hash(vec3 p){
      vec3 a=fract(p*vec3(.1031,.1030,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    vec3 fresnel(float hv,vec3 f0){return f0+(1.-f0)*pow(1.-hv,5.);}
    // GGX normal distribution and Schlick-GGX visibility.
    vec3 source(vec3 v,vec3 n,vec3 l,vec3 base,float rough,float metal,vec3 lamp) {
      vec3 h=normalize(v+l);
      float nl=max(dot(n,l),0.),nv=max(dot(n,v),.001),nh=max(dot(n,h),0.);
      float a=rough*rough,a2=a*a,k=(rough+1.)*(rough+1.)*.125;
      float den=nh*nh*(a2-1.)+1.;
      float D=a2/(3.14159*den*den);
      float G=1./max(.001,4.*mix(nv,1.,k)*mix(nl,1.,k));
      vec3 F=fresnel(clamp(dot(v,h),0.,1.),mix(vec3(.035),base,metal));
      return ((1.-F)*(1.-metal)*base*.31831+F*D*G)*lamp*nl;
    }
    void main(){
      vec3 n=normalize(norm),v=normalize(uEye-world);
      if(dot(n,v)<0.)n=-n;
      float rough=finish.x,metal=finish.y,emit=finish.z;
      float fade=1.-smoothstep(.0008,.006,length(fwidth(local)));
      float grain=(hash(floor(local*710.))-.5)*fade;
      float alt=hash(floor(local*130.))-.5;
      vec3 albedo=finish.w>.5&&uPaint.r>=0.?uPaint:tint.rgb;
      vec3 base=pow(max(albedo,vec3(.001)),vec3(2.2));
      // Escale sends the live lamp states. With no driver (workshop)
      // keep display illumination, with no reversing lights.
      bool beacon=finish.w< -3.5;
      if(beacon){
        float level=finish.w> -4.5?uBody.z:uBody.w;
        // The unlit bar is smoked glass, with coloured lenses under it.
        // Keep the ribs opaque so the two sides remain distinct at night.
        base=mix(vec3(.006,.011,.022)+base*.025,base,level);
        emit*=level;
      }else if(finish.w<-.5){
        float level=finish.w>-1.5?(uRoad.x>0.?mix(.16,1.,uRoad.y):1.):
                    finish.w>-2.5?uRoad.z:step(.01,uRoad.w*local.x);
        base*=.09+.91*level;
        emit*=level;
      }
      if(uBike>.5&&local.z>.68&&local.y>.77&&kind==8.&&emit>2.){
        emit*=uLamp;
        base*=.18+.82*uLamp;
      }
      float warp=sin((local.x+local.z)*1570.+local.y*810.);
      float weft=cos((local.x-local.z)*1350.-local.y*1490.);
      if(kind==1.)base*=1.+.21*fade*sign(warp*weft);
      if(kind==2.||kind==6.)base*=1.+grain*.24+alt*.06;
      if(kind==3.)base*=1.+grain*.17+fade*warp*weft*.073;
      if(kind==4.)rough+=.055*grain;
      if(kind==5.)base*=1.+grain*.068;
      if(kind==7.)base*=1.+grain*.33;
      if(kind==9.)rough+=.13*fade*sin(local.y*1870.);
      bool panel=uRoad.x>0.&&finish.w>.5;
      bool glazing=uRoad.x>0.&&kind==8.&&tint.a<.99;
      if(panel){
        // Shape the clear coat over the shoulder and lower door return
        // without changing the silhouette, door seams or wheel contacts.
        float rise=smoothstep(.22,uBody.y+.05,local.y);
        n=normalize(n+vec3(0.,(.40*rise-.176)*(1.-abs(n.y)),0.));
        base*=mix(.45,1.14,rise);
        rough+=.13*(1.-rise);
      }
      rough=clamp(rough*(1.-.25*uClimate.z)+grain*.045,.19,.96);
      float sky=clamp(n.y*.5+.5,0.,1.);
      float day=uClimate.x;
      float ground=smoothstep(.0,.32,local.y);
      vec3 amb=mix(vec3(.10,.087,.095),vec3(.46,.606,.83),sky);
      vec3 env=reflect(-v,n);
      vec3 skySpec=mix(vec3(.055,.058,.098),vec3(.35,.52,.86),smoothstep(-.09,.5,env.y));
      skySpec+=vec3(.95,.49,.204)*pow(max(0.,1.-abs(env.y-.08)),20.);
      skySpec+=vec3(.19,.62,.9)*smoothstep(.92,.97,dot(env,normalize(vec3(.4,.65,-.4))));
      if(panel||glazing){
        // Abstract reflected shop bays follow the view across the doors.
        // Suppress their fine divisions when a whole bay is subpixel.
        float az=dot(env.xz,vec2(.71,.48))+.084*local.z+.034*local.x;
        float fins=smoothstep(.18,.68,cos(az*33.+env.y*4.));
        float band=1.-smoothstep(.015,.13,abs(env.y-.135));
        float firstFloor=1.-smoothstep(.058,.136,abs(env.y-.393));
        float visible=1.-smoothstep(20.,40.,length(uEye-world));
        vec3 shop=mix(vec3(.16,.85,.96),vec3(1.,.52,.185),smoothstep(-.07,.23,az));
        skySpec+=shop*(band*.56+(.95*band+.55*firstFloor)*fins*visible);
        skySpec+=vec3(.29,.50,.84)*smoothstep(.37,.78,env.y)*(1.-rough);
      }
      #ifdef HARBOUR
      vec2 uv=vec2(.5+atan(env.z,env.x)*.157,.706-.58*env.y);
      vec3 quay=textureLod(uHarbour,clamp(uv,.001,.999),rough*5.).rgb;
      skySpec=mix(skySpec,quay*quay*1.65,.62);
      #endif
      vec3 F=fresnel(clamp(dot(n,v),0.,1.),mix(vec3(.037),base,metal));
      vec3 lit=base*amb*(.73+.25*day)*(1.-metal*.65)+skySpec*F*(1.-.84*rough);
      lit+=source(v,n,uLight,base,rough,metal,vec3(4.5,3.55,2.95)*(.80+.2*day));
      lit+=source(v,n,normalize(vec3(-.2,.27,-1.)),base,rough,metal,vec3(.31,.82,1.48));
      lit+=source(v,n,normalize(vec3(-.81,.5,.31)),base,rough,metal,vec3(3.9,1.56,.63));
      // Recesses under the saddle and fork, plus contact on the tank.
      vec3 pt=vec3(abs(local.x),local.yz);
      float ao=1.-.54*exp(-length((pt-vec3(.04,.65,-.42))*vec3(6.,4.,3.)));
      ao-=.51*exp(-length((pt-vec3(.01,.58,.41))*vec3(6.,4.,5.)));
      float seat=length((pt-vec3(.122,.835,-.19))*vec3(9.,11.,4.));
      ao-=uClimate.w*.66*exp(-seat);
      float opacity=kind==8.?tint.a:1.;
      if(glazing)opacity=mix(.31,.68,1.-clamp(dot(n,v),0.,1.));
      lit*=mix(1.,ao,uBike)*mix(.42+.58*ground,1.,uArm);
      if(kind!=8.)lit*=tint.w;
      lit+=emit*base*2.;
      if(uRoad.x>0.){
        // Coloured light catches the deck above the tail strip, and the
        // nose just behind the headlights. Work entirely in vehicle metres.
        float aft=step(local.z,0.);
        vec2 delta=vec2(uBody.x-abs(local.z)-.04,local.y-uBody.y+.20);
        float lampFalloff=max(0.,1.-dot(delta,delta)*8.);
        float tailPower=.029+.155*uRoad.y;
        vec3 spill=mix(vec3(.05,.151,.208)*smoothstep(.14,.46,abs(local.x)),
                       vec3(1.,.017,.009)*tailPower,aft);
        lit+=spill*lampFalloff*lampFalloff;
        if(uBody.z+uBody.w>0.){
          // Local reflection of the active lightbar in roof and glazing.
          vec3 q=vec3(abs(local.x)-.24,local.y-1.647,local.z-(.208*uBody.x-.267));
          float hot=max(0.,1.-dot(q,q)*1.76);
          vec3 lamp=mix(vec3(1.,.035,.04)*uBody.w,vec3(.025,.25,1.)*uBody.z,
                        smoothstep(-.24,.24,local.x));
          lit+=lamp*hot*hot*.81;
        }
      }
      // Tail and running lights colour adjacent bodywork in the model's rest frame.
      float rear=length((local-vec3(0,.923,-1.006))*vec3(.44,1.,1.));
      lit+=uBike*vec3(.93,.018,.002)*.47*exp(-rear*24.);
      lit+=uBike*vec3(.004,.32,.49)*.072*exp(-abs(local.y-.49)*25.)*smoothstep(.155,.22,abs(local.x));
      vec3 c=pow(lit/(lit+.76),vec3(.45455));
      c=mix(c,min(vec3(1.),tint.rgb*1.7+.05),min(1.,emit*.6));
      float distanceFog=uClimate.y*length(uEye-world);
      pixel=vec4(mix(c,uFog,1.-exp(-distanceFog*distanceFog)),opacity);
    }`;
  function program(gl,vs,fs) {
    const p=gl.createProgram();
    for(const [type,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const s=gl.createShader(type);
      gl.shaderSource(s,code);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    return p;
  }
  function shadow(gl) {
    const p=program(gl,`#version 300 es
      uniform mat4 uMatrix;
      out vec2 local;
      void main(){
        local=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;
        gl_Position=uMatrix*vec4(local.x*.74,.024,local.y*1.35,1.);
      }`,`#version 300 es
      precision highp float;
      in vec2 local;
      out vec4 pixel;
      void main(){
        vec2 d=vec2(local.x*1.45,local.y);
        float body=1.-smoothstep(.0,1.,length(d));
        vec2 tyre=vec2(d.x,abs(d.y)-.54);
        float contact=1.-smoothstep(.02,.24,length(tyre*vec2(1.,1.4)));
        pixel=vec4(.008,.015,.029,.55*body+.54*contact);
      }`);
    return {p,matrix:gl.getUniformLocation(p,'uMatrix')};
  }
  function create(gl,harbour) {
    const p=program(gl,vertex,
      harbour?fragment.replace('#version 300 es','#version 300 es\n#define HARBOUR'):fragment);
    const loc=name=>gl.getUniformLocation(p,name);
    return {p,models:new Map(),bytes:0,shadow:harbour?null:shadow(gl),vp:loc('uVP'),joint:loc('uJoint[0]'),
      paint:loc('uPaint'),bike:loc('uBike'),arm:loc('uArm'),eye:loc('uEye'),lamp:loc('uLamp'),
      climate:loc('uClimate'),road:loc('uRoad'),body:loc('uBody'),fog:loc('uFog'),light:loc('uLight')};
  }
  // An inspection needs bounds before the first frame. Hand off that exact
  // mesh to the next upload rather than rebuilding the same vertex stream.
  let pending=null;
  const keyOf=(kind,arm)=>(arm?'arm:':'car:')+kind;
  function describe(kind,arm=false){
    const key=keyOf(kind,arm);
    if(pending?.key!==key)pending={key,model:makeRadeModel(kind,arm)};
    const {min,max,triangles}=pending.model.stats;
    return {min,max,triangles,bike:pending.model.bike};
  }
  function release(gl,ctx,key){
    const model=ctx.models.get(key);
    gl.deleteBuffer(model.buffer);gl.deleteVertexArray(model.vao);
    ctx.bytes-=model.stats.bytes;ctx.models.delete(key);
  }
  function getModel(gl,ctx,item){
    const kind=item.v.kind||'streetBike',key=keyOf(kind,item.arm);
    let model=ctx.models.get(key);
    if(model)ctx.models.delete(key);
    else {
      const start=performance.now();
      model=pending?.key===key?pending.model:makeRadeModel(kind,item.arm);
      if(pending?.key===key)pending=null;
      model.vao=gl.createVertexArray();model.buffer=gl.createBuffer();
      gl.bindVertexArray(model.vao);gl.bindBuffer(gl.ARRAY_BUFFER,model.buffer);
      gl.bufferData(gl.ARRAY_BUFFER,model.data,gl.STATIC_DRAW);
      for(let i=0;i<4;i++){
        gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,i*16);
      }
      gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);
      ctx.bytes+=model.data.byteLength;model.data=null;
      model.stats.uploadMs=performance.now()-start;
    }
    ctx.models.set(key,model);ctx.stats=model.stats;
    return model;
  }
  function draw(gl,vp,eye,instances,weather,hour,still=false,harbour=null) {
    if(!instances.length||gl.isContextLost())return;
    let ctx=contexts.get(gl);
    if(!ctx){ctx=create(gl,harbour);contexts.set(gl,ctx);}
    const frames=instances.map(item=>{
      const model=getModel(gl,ctx,item);
      return {model,item,...radeJoints(pose,model,item,still)};
    });
    gl.disable(gl.CULL_FACE);
    if(ctx.shadow) {
      gl.useProgram(ctx.shadow.p);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
      for(const {base,model} of frames){
        if(model.arm||model.spec.flying)continue;
        const scale=M4.create();
        scale[0]=model.bike?1:model.spec.width;scale[10]=model.spec.length/2.18;
        gl.uniformMatrix4fv(ctx.shadow.matrix,false,M4.mul(M4.create(),vp,pose.times(base,scale)));
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      }
      gl.depthMask(true);gl.disable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ZERO);
    } else {
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,harbour);
    }
    gl.useProgram(ctx.p);
    gl.uniformMatrix4fv(ctx.vp,false,vp);
    gl.uniform3fv(ctx.eye,eye);
    gl.uniform3f(ctx.light,.59,.65,.474);
    gl.uniform3fv(ctx.fog,weather.fogColor);
    const day=Math.max(0,Math.cos((hour-13)*Math.PI/12));
    function bind({model,item,matrices}){
      gl.bindVertexArray(model.vao);
      gl.uniform1f(ctx.lamp,harbour||item.headlight?1:0);
      gl.uniform1f(ctx.bike,model.bike?1:0);gl.uniform1f(ctx.arm,model.arm?1:0);
      const paint=item.v.paint;
      if(paint?.length===3&&typeof paint[0]==='number')gl.uniform3fv(ctx.paint,paint);
      else gl.uniform3f(ctx.paint,-1,-1,-1);
      gl.uniform4f(ctx.climate,day,weather.fog,weather.rain||0,item.ridden?1:0);
      const motion=model.road&&item.motion;
      gl.uniform4f(ctx.road,motion?1:0,motion?.brake?1:0,motion?.reverse?1:0,motion?.turn||0);
      const active=motion?.alert===true&&model.stats.kind==='patrol';
      // The phase is shared with the two world-space flares in Escale.
      // Never use wall time; pause and motion reduction also apply to glass.
      const wave=active&&!still?.5*Math.cos((item.preview?.time||0)*6.28):0;
      gl.uniform4f(ctx.body,motion?model.spec.length*.5:0,motion?2*model.spec.wheelRadius+.165:0,
        active?.5+wave:0,active?.5-wave:0);
      gl.uniformMatrix4fv(ctx.joint,false,matrices);
    }
    for(const frame of frames){
      bind(frame);
      const {model:m,item}=frame;
      const bodyOnly=m.bike&&!item.ridden||m.arm&&!item.held;
      const first=item.motion?.far?m.near:item.motion?.occupied?0:m.cabin;
      gl.drawArrays(gl.TRIANGLES,first,(bodyOnly?m.body:m.opaque)-first);
      if(item.motion)item.motion.omitted=first/3;
    }
    const glass=frames.filter(f=>f.model.count!==f.model.opaque);
    if(glass.length){
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
      for(const frame of glass){
        bind(frame);
        const {count,opaque}=frame.model;
        gl.drawArrays(gl.TRIANGLES,opaque,count-opaque);
      }
      gl.depthMask(true);gl.disable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ZERO);
    }
    gl.bindVertexArray(null);gl.enable(gl.CULL_FACE);
    while(ctx.bytes>64*1024*1024&&ctx.models.size>instances.length)release(gl,ctx,ctx.models.keys().next().value);
  }
  function dispose(gl){
    const c=contexts.get(gl);
    if(!c)return;
    if(c.shadow)gl.deleteProgram(c.shadow.p);
    for(const key of c.models.keys())release(gl,c,key);
    gl.deleteProgram(c.p);contexts.delete(gl);pending=null;
  }
  function stats(gl,kind,arm=false){
    const ctx=contexts.get(gl);
    return kind?ctx?.models.get(keyOf(kind,arm))?.stats:ctx?.stats;
  }
  return {draw,program,pose,dispose,stats,describe};
}
