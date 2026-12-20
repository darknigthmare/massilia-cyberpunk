// Fictional instrument projected at the current survey stop. It never adds
// geometry to the survey, to collisions or to the pedestrian network.
function createEscaleRelay(gl,rig,world){
  const empty={count:0,triangles:0};
  let program,vao,buffer,texture,canvas,uniforms,scanner,receiver,lastLabel,disposed=false;

  function init(){
    program=rig.program(gl,`#version 300 es
      precision highp float;
      layout(location=0) in vec4 position;
      layout(location=1) in vec3 detail;
      uniform mat4 vp;
      uniform vec3 anchor;
      uniform vec2 forward;
      uniform float size,clock;
      out vec3 local;
      out vec2 uv;
      flat out float mode;
      void main(){
        float a=detail.z*clock;
        local=position.xyz;
        local.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*local.xy;
        uv=detail.xy;
        mode=position.w;
        vec3 p=local*size;
        p.y+=max(1.66-.25*size,.68*size);
        if(mode==7.&&uv.y==0.)p.y=.12;
        vec3 rel=anchor+vec3(-forward.y*p.x+forward.x*p.z,p.y,forward.x*p.x+forward.y*p.z);
        gl_Position=vp*vec4(rel,1.);
      }`,`#version 300 es
      precision highp float;
      in vec3 local;
      in vec2 uv;
      flat in float mode;
      uniform float clock,opacity,labelOpacity;
      uniform vec3 accent;
      uniform sampler2D label;
      out vec4 pixel;
      void main(){
        vec3 n=normalize(cross(dFdx(local),dFdy(local)));
        float pulse=.93+.07*sin(2.6*clock);
        if(mode==8.){
          pixel=texture(label,uv);
          pixel.a*=opacity*labelOpacity;
          return;
        }
        if(mode==7.){
          float beam=exp(-uv.x*uv.x*4.);
          float wave=pow(.5+.5*cos(uv.y*26.-clock*4.),8.);
          pixel=vec4(accent,opacity*beam*(.17+.59*wave)*(.3+.7*uv.y));
          return;
        }
        if(mode==6.){
          float r=length(uv);
          float glow=exp(-r*r*5.)+.72*exp(-abs(r-.51)*21.);
          pixel=vec4(accent,opacity*pulse*glow*.32);
          return;
        }
        float light=.54+.42*dot(n,vec3(-.44,.78,-.44));
        float rim=1.-abs(n.z);
        vec3 tint=mix(vec3(.032,.068,.107),vec3(.39,.55,.63),mode)*light;
        tint+=.27*rim*accent;
        if(mode==2.)tint=accent*pulse;
        if(mode==3.)tint=vec3(.92,1.,1.);
        if(mode==4.)tint=vec3(1.,.69,.2);
        if(mode==5.){
          float r=length(uv);
          if(r>1.)discard;
          float line=exp(-24.*abs(uv.y-.73*sin(clock*1.6)));
          float radial=1.-smoothstep(.0,.94,r);
          tint=accent*(radial+.34+.1*cos(uv.y*50.))+.55*line+vec3(pow(radial,3.));
        }
        pixel=vec4(tint,opacity);
      }`);
    uniforms={};
    for(const key of ['vp','anchor','forward','size','clock','opacity','labelOpacity','accent','label'])
      uniforms[key]=gl.getUniformLocation(program,key);

    // Both instruments share one local-space buffer. Negative Z faces the
    // observer. The transparent projection and plaque are drawn last.
    const data=[],turn=Math.PI*2;
    const cursor=()=>data.length/7;
    function quad(m,a,b,c,d,spin=0){
      const put=(p,u,v)=>data.push(...p,m,u,v,spin);
      const lo=m===8?0:-1;
      put(a,lo,m>=7?0:-1);put(b,1,m>=7?0:-1);put(c,1,1);
      put(a,lo,m>=7?0:-1);put(c,1,1);put(d,lo,1);
    }
    function band(material,r,z,R,Z,start,end,steps,spin=0){
      const point=(a,b,c)=>[Math.cos(a)*b,Math.sin(a)*b,c];
      for(let j=0;j<steps;j++){
        const a=start+(end-start)*j/steps,b=start+(end-start)*(j+1)/steps;
        quad(material,point(a,r,z),point(b,r,z),point(b,R,Z),point(a,R,Z),spin);
      }
    }
    function face(m,x,y,z,w,h){
      quad(m,[x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z]);
    }
    function instrument(back){
      const start=cursor();
      // Machined bezel, recessed iris and individually illuminated teeth.
      band(0,.35,.078,.35,-.056,0,turn,48);
      band(1,.35,-.056,.318,-.096,0,turn,48);
      band(0,.318,-.096,.222,-.096,0,turn,48);
      band(1,.222,-.096,.186,-.042,0,turn,48);
      band(2,.207,-.078,.19,-.053,0,turn,48);
      for(let k=0;k<36;k++){
        const a=k*turn/36;
        band(k%3?2:3,.255,-.098,k%3?.274:.301,-.098,a,a+.043,1,.28);
      }
      for(let k=0;k<6;k++){
        const a=k*turn/6;
        band(0,.382,.01,.43,-.014,a,a+.79,7,-.39);
        band(k%3?2:4,.393,-.02,.413,-.02,a,a+.76,7,-.39);
        band(3,.413,-.02,.427,-.02,a,a+.115,1,-.39);
      }
      if(back){
        // A receiving tray and twin gold arrows replace the optical lens.
        face(0,0,0,.012,.19,.19);
        for(const y of [.123,.028])for(const s of [-1,1]){
          quad(4,[0,y-.06,-.06],[s*.105,y,-.06],[s*.105,y-.052,-.06],[0,y-.112,-.06]);
        }
        face(1,0,-.139,-.047,.139,.032);
        face(2,0,-.128,-.049,.112,.009);
      }else{
        face(5,0,0,-.043,.187,.187);
        for(let k=0;k<4;k++){
          const a=k*turn/4;
          band(3,.098,-.066,.109,-.066,a,a+.81,6,-.61);
        }
      }
      const effects=cursor();
      face(7,0,-.5,.04,.063,.17);
      face(6,0,0,-.105,.73,.73);
      // Canvas pixels run from top to bottom, unlike the local Y axis.
      face(8,0,.763,0,.99,-.2475);
      return {start,effects,end:cursor()};
    }
    scanner=instrument(false);receiver=instrument(true);
    vao=gl.createVertexArray();buffer=gl.createBuffer();
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    for(let i=0;i<2;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,4-i,gl.FLOAT,false,28,i*16);
    }
    gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);
    canvas=document.createElement('canvas');
    canvas.width=768;canvas.height=192;
    texture=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  }

  function plaque(name,back,ready){
    if(lastLabel&&lastLabel.name===name&&lastLabel.back===back&&lastLabel.ready===ready)return;
    const c=canvas.getContext('2d'),accent=back?'#60daff':'#ff73bd';
    c.clearRect(0,0,768,192);
    c.fillStyle='#061522f5';
    c.beginPath();c.moveTo(0,0);c.lineTo(735,0);c.lineTo(768,33);
    c.lineTo(768,192);c.lineTo(33,192);c.lineTo(0,159);c.fill();
    c.fillStyle=accent;
    c.fillRect(0,0,11,156);c.fillRect(40,185,728,7);
    for(let i=0;i<5;i++)c.fillRect(683+i*13,144,6,18);
    // Balance long place names over two lines, reserving room for the key.
    const width=ready?553:618;
    c.font='bold 57px sans-serif';
    let split=0;
    if(c.measureText(name).width>width*1.22){
      for(let i=1;i<name.length-1;i++)
        if(name[i]===' '&&Math.abs(i-name.length/2)<Math.abs(split-name.length/2))split=i;
    }
    c.font=split?'bold 36px monospace':'bold 41px monospace';
    c.fillText(back?'02  /  DÉPÔT':'01  /  RELEVÉ',43,split?47:62);
    c.fillStyle='#f6fafc';c.font=split?'bold 46px sans-serif':'bold 57px sans-serif';
    if(split){
      c.fillText(name.slice(0,split),40,103,width);
      c.fillText(name.slice(split+1),40,158,width);
    }else c.fillText(name,40,143,width);
    if(ready){
      c.fillStyle='#ffcb70';c.fillRect(628,34,101,101);
      c.fillStyle='#081829';c.font='bold 74px monospace';c.fillText('E',657,111);
    }
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    lastLabel={name,back,ready};
  }
  function draw(vp,eye,view,state){
    const survey=view.survey;
    if(disposed||!survey)return empty;
    const {phase,name}=survey,back=phase==='back'||phase==='report';
    if(!back&&phase!=='out'&&phase!=='scan')return empty;
    const [x,z]=back?survey.home:survey.site;
    const dx=x-eye[0],dz=z-eye[2],d=Math.hypot(dx,dz);
    const yaw=view.yaw??state.heading;
    if(d<.45||d>=100||dx*Math.sin(yaw)+dz*Math.cos(yaw)<0)return empty;
    if(world.swept(eye[0],eye[2],x,z,.035))return empty;
    if(!program)init();
    const ready=!!survey.canInteract&&state.kind==='foot'&&(phase==='scan'||phase==='report');
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
    plaque(name,back,ready);
    gl.useProgram(program);gl.bindVertexArray(vao);
    const u=uniforms;
    gl.uniformMatrix4fv(u.vp,false,vp);
    gl.uniform3f(u.anchor,dx,world.height(x,z)-eye[1],dz);
    gl.uniform2f(u.forward,dx/d,dz/d);
    gl.uniform1f(u.size,Math.min(.29*d,.87+.043*d,3.8));
    gl.uniform1f(u.clock,view.still?0:state.time);
    gl.uniform1f(u.opacity,Math.min(1,(d-.45)*3,(100-d)/28));
    gl.uniform1f(u.labelOpacity,Math.min(1,Math.max(0,(14-d)/5)));
    gl.uniform3f(u.accent,back?.076:1,back?.79:.125,back?1:.56);
    gl.uniform1i(u.label,0);
    const {start,effects,end}=back?receiver:scanner;
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(true);gl.drawArrays(gl.TRIANGLES,start,effects-start);
    gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,effects,end-effects);
    gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.bindTexture(gl.TEXTURE_2D,null);
    return {count:1,triangles:(end-start)/3};
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    if(!program)return;
    gl.deleteTexture(texture);gl.deleteVertexArray(vao);gl.deleteBuffer(buffer);gl.deleteProgram(program);
    canvas=null;lastLabel=null;
  }
  return {draw,dispose};
}
