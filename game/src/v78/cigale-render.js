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
    uniform float uLamp;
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
      vec3 base=pow(max(tint.rgb,vec3(.001)),vec3(2.2));
      if(local.z>.68&&local.y>.77&&kind==8.&&emit>2.){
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
      rough=clamp(rough*(1.-.25*uClimate.z)+grain*.045,.19,.96);
      float sky=clamp(n.y*.5+.5,0.,1.);
      float day=uClimate.x;
      float ground=smoothstep(.0,.32,local.y);
      vec3 amb=mix(vec3(.10,.087,.095),vec3(.46,.606,.83),sky);
      vec3 env=reflect(-v,n);
      vec3 skySpec=mix(vec3(.055,.058,.098),vec3(.35,.52,.86),smoothstep(-.09,.5,env.y));
      skySpec+=vec3(.95,.49,.204)*pow(max(0.,1.-abs(env.y-.08)),20.);
      skySpec+=vec3(.19,.62,.9)*smoothstep(.92,.97,dot(env,normalize(vec3(.4,.65,-.4))));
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
      lit*=tint.w*ao*(.42+.58*ground);
      lit+=emit*base*2.;
      // Tail and running lights colour adjacent bodywork in the model's rest frame.
      float rear=length((local-vec3(0,.923,-1.006))*vec3(.44,1.,1.));
      lit+=vec3(.93,.018,.002)*.47*exp(-rear*24.);
      lit+=vec3(.004,.32,.49)*.072*exp(-abs(local.y-.49)*25.)*smoothstep(.155,.22,abs(local.x));
      vec3 c=pow(lit/(lit+.76),vec3(.45455));
      c=mix(c,min(vec3(1.),tint.rgb*1.7+.05),min(1.,emit*.6));
      float distanceFog=uClimate.y*length(uEye-world);
      pixel=vec4(mix(c,uFog,1.-exp(-distanceFog*distanceFog)),1.);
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
    const start=performance.now(),p=program(gl,vertex,
      harbour?fragment.replace('#version 300 es','#version 300 es\n#define HARBOUR'):fragment);
    const loc=name=>gl.getUniformLocation(p,name);
    const m=makeCigaleMesh();
    buildCigaleBike(m);buildCigaleWheels(m);
    const bikeCount=m.vertices;
    buildCigaleRider(m);buildCigaleJacket(m);buildCigaleHead(m);
    const mesh=m.finish(),vao=gl.createVertexArray(),buffer=gl.createBuffer();
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
    for(let i=0;i<4;i++){
      gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,i*16);
    }
    gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);
    const stats={triangles:m.vertices/3,bike:bikeCount/3,bytes:mesh.byteLength,nodes:m.counts,
      uploadMs:performance.now()-start};
    return {p,vao,buffer,shadow:harbour?null:shadow(gl),count:m.vertices,bikeCount,stats,vp:loc('uVP'),joint:loc('uJoint[0]'),
      eye:loc('uEye'),lamp:loc('uLamp'),climate:loc('uClimate'),fog:loc('uFog'),light:loc('uLight')};
  }
  function draw(gl,vp,eye,instances,weather,hour,still=false,harbour=null) {
    if(!instances.length||gl.isContextLost())return;
    let ctx=contexts.get(gl);
    if(!ctx){ctx=create(gl,harbour);contexts.set(gl,ctx);}
    const poses=instances.map(item=>pose.solve(item.v,item.ground,still,item.preview));
    gl.disable(gl.CULL_FACE);
    if(ctx.shadow) {
      gl.useProgram(ctx.shadow.p);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
      for(const {base} of poses){
        gl.uniformMatrix4fv(ctx.shadow.matrix,false,M4.mul(M4.create(),vp,base));
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      }
      gl.depthMask(true);gl.disable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ZERO);
    } else {
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,harbour);
    }
    gl.useProgram(ctx.p);gl.bindVertexArray(ctx.vao);
    gl.uniformMatrix4fv(ctx.vp,false,vp);
    gl.uniform3fv(ctx.eye,eye);
    gl.uniform3f(ctx.light,.59,.65,.474);
    gl.uniform3fv(ctx.fog,weather.fogColor);
    const day=Math.max(0,Math.cos((hour-13)*Math.PI/12));
    for(let i=0;i<instances.length;i++){
      const item=instances[i],joints=poses[i];
      gl.uniform1f(ctx.lamp,harbour||item.headlight?1:0);
      gl.uniform4f(ctx.climate,day,weather.fog,weather.rain||0,item.ridden?1:0);
      gl.uniformMatrix4fv(ctx.joint,false,joints.matrices);
      gl.drawArrays(gl.TRIANGLES,0,item.ridden?ctx.count:ctx.bikeCount);
    }
    gl.bindVertexArray(null);gl.enable(gl.CULL_FACE);
  }
  function dispose(gl){
    const c=contexts.get(gl);
    if(!c)return;
    if(c.shadow)gl.deleteProgram(c.shadow.p);
    gl.deleteBuffer(c.buffer);gl.deleteVertexArray(c.vao);gl.deleteProgram(c.p);contexts.delete(gl);
  }
  return {draw,program,pose,dispose,stats:gl=>contexts.get(gl)?.stats};
}
