// Orbit a real campaign mesh on the title screen. A single painted distant
// backdrop is projected behind the wet quay and sampled by glossy surfaces.
function makeCigaleStudio(render) {
  const dusk='@CIGALE_DUSK@';
  const vertex=`#version 300 es
    out vec2 ndc;
    void main(){
      ndc=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
      gl_Position=vec4(ndc,1.,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec2 ndc;
    uniform mat4 view;
    uniform vec3 eye;
    uniform vec4 lens;
    uniform sampler2D harbour;
    out vec4 pixel;
    float hash(vec2 p) {
      vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float noise(vec2 p) {
      vec2 i=floor(p),a=fract(p);
      a=a*a*(3.-2.*a);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),a.x),
                 mix(hash(i+vec2(0.,1.)),hash(i+1.),a.x),a.y);
    }
    void main(){
      vec2 p=ndc*.5+.5;
      vec3 ray=transpose(mat3(view))*vec3((ndc+lens.zw)/lens.xy,-1.);
      float aspect=lens.y/lens.x;
      vec2 uv=vec2(.5+(p.x-.5)*min(1.,aspect*.59),1.07-p.y*.99);
      vec3 c=textureLod(harbour,uv,1.36).rgb;
      float d=-eye.y/min(-.0001,ray.y);
      vec2 q=eye.xz+ray.xz*d;
      // The quay is horizontal in model space. Occlusion sits on the two
      // contact patches regardless of the current lens or azimuth.
      float radius=length(q);
      if(radius<3.12){
        float speck=hash(floor(q*370.));
        float wet=noise(q*5.)*.43+noise(q*36.)*.29+noise(q*101.)*.16+speck*.12;
        vec2 st=vec2(uv.x,.695-abs(ray.y)*.65)+vec2(.015,.19)*(wet-.5);
        vec3 reflection=textureLod(harbour,st,1.3).rgb;
        float grout=1.-smoothstep(.0,.012,min(abs(fract(q.x*.62)-.5),abs(fract(q.y*.86)-.5)));
        float ring=abs(radius-1.85);
        vec3 floorC=mix(vec3(.016,.047,.062),vec3(.072,.103,.134),wet);
        floorC+=reflection*reflection*(.25+1.45*wet)*(.18+.82*exp(-abs(ray.y)*4.));
        floorC*=1.-grout*.57;
        floorC+=vec3(.17,.62,.65)*(.34*exp(-ring*18.)+.83*(1.-smoothstep(.0,.012,ring)));
        floorC+=vec3(.15,.55,.64)*exp(-abs(ring-.05)*220.);
        float ao=exp(-length(q*vec2(3.2,1.22))*1.16);
        vec2 tyre=vec2(q.x,abs(q.y)-.73);
        float contact=exp(-dot(tyre,tyre)*39.);
        floorC*=max(.08,1.-1.56*ao-.74*contact);
        floorC+=vec3(.63,.026,.004)*wet*exp(-length((q+vec2(0,1.17))*vec2(3.,1.8)));
        floorC+=vec3(.03,.52,.65)*wet*exp(-length((q-vec2(0,.14))*vec2(3.9,3.8)));
        c=mix(floorC,c,smoothstep(3.09,3.12,radius));
      }
      float shade=1.-.33*dot(ndc,ndc);
      pixel=vec4(c*(.6+.4*shade),1.);
    }`;
  const presets={
    rider:{angle:2.47,height:.94,depth:0,range:4.7,tilt:.1,fov:29,width:1.04},
    face:{angle:.53,height:1.56,depth:-.04,range:1.12,tilt:.067,fov:26,width:.89},
    bike:{angle:1.1,height:.58,depth:0,range:4,tilt:.096,fov:25,width:1.48}
  };
  let shot='rider',angle=0,tilt=0,zoom=1,gl,background,dialog,canvas,texture,frame=0;
  let drag=null,triangles=0,loading=false;
  const bike={x:0,z:0};
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  const schedule=()=>{if(dialog?.open&&texture&&!frame)frame=requestAnimationFrame(paint);};
  function paint() {
    frame=0;
    if(!dialog.open||!texture||gl.isContextLost())return;
    const px=Math.min(window.devicePixelRatio||1,2,2560/canvas.clientWidth,1800/canvas.clientHeight);
    const w=Math.round(canvas.clientWidth*px),h=Math.round(canvas.clientHeight*px);
    if(!w||!h)return;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);
    const s=presets[shot],r=s.range*Math.cos(tilt),aspect=w/h;
    const eye=[r*Math.sin(angle),Math.max(.15,s.height+s.range*Math.sin(tilt)),s.depth+r*Math.cos(angle)];
    const view=M4.create(),proj=M4.create(),vp=M4.create();
    M4.lookAt(view,eye,[0,s.height,s.depth],[0,1,0]);
    const fov=2*Math.atan(Math.tan(s.fov*Math.PI/360)*Math.max(1,s.width/aspect)/zoom);
    M4.perspective(proj,fov,aspect,.018,240);
    proj[8]=-clamp((aspect-1)*.39,0,.24);
    proj[9]=aspect<.9?.035:shot==='face'?.02:-.055;
    M4.mul(vp,proj,view);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.depthFunc(gl.LEQUAL);gl.useProgram(background);
    gl.uniformMatrix4fv(gl.getUniformLocation(background,'view'),false,view);
    gl.uniform3fv(gl.getUniformLocation(background,'eye'),eye);
    gl.uniform4f(gl.getUniformLocation(background,'lens'),proj[0],proj[5],proj[8],proj[9]);
    gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS);
    render.draw(gl,vp,eye,[{v:bike,ridden:shot!=='bike'}],{fog:0,fogColor:[0,0,0]},18,true,texture);
    const stats=render.stats(gl);
    triangles=shot==='bike'?stats.bike:stats.triangles;
  }
  async function prepare() {
    if(texture||loading)return;
    loading=true;
    const status=dialog.querySelector('[role=status]');
    status.textContent='Préparation de la vue 3D…';
    try {
      const photo=new Image();
      photo.src=dusk;
      await photo.decode();
      gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
      if(!gl||gl.isContextLost())throw Error('WebGL 2');
      gl.enable(gl.DEPTH_TEST);
      background=render.program(gl,vertex,fragment);
      texture=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo);
      for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      status.textContent='';
      schedule();
    } catch {
      status.textContent='Vue 3D indisponible. Vérifiez que WebGL 2 est activé.';
    } finally {loading=false;}
  }
  function select(key){
    shot=key;angle=presets[key].angle;tilt=presets[key].tilt;zoom=1;
    for(const button of dialog.querySelectorAll('[data-shot]'))
      button.setAttribute('aria-pressed',String(button.dataset.shot===key));
    schedule();
  }
  const scale=direction=>{zoom=clamp(zoom*Math.exp(direction*.16),.75,2.4);schedule();};
  const turn=direction=>{angle+=direction*.22;schedule();};
  window.addEventListener('keydown',e=>{
    if(!dialog?.open)return;
    e.stopImmediatePropagation();
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==='Escape')dialog.close();
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')turn(e.key==='ArrowRight'?1:-1);
    else if(['+','=','-'].includes(e.key))scale(e.key==='-'?-1:1);
    else return;
    e.preventDefault();
  },true);
  function install() {
    const boot=document.querySelector('#boot');
    const open=document.createElement('button');
    open.type='button';open.id='cigale-preview';
    open.setAttribute('aria-haspopup','dialog');
    open.innerHTML=`<svg width="26" height="26" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
      <path d="M16 3 27 9v13l-11 7-11-7V9z M5 9l11 7 11-7M16 16v13 M10.5 6l11 6.5"/></svg>Moto en 3D`;
    boot.append(open);
    dialog=document.createElement('dialog');
    dialog.id='cigale-studio';
    dialog.setAttribute('aria-labelledby','cigale-name');
    dialog.innerHTML=`<canvas aria-label="Modèle 3D orientable de la Cigale et de sa pilote"></canvas>
      <header><span>PHOCÉE DYNAMICS</span><h2 id="cigale-name">CIGALE <em>RR</em></h2>
      <p>Vieux-Port　 /　 Marseille</p></header>
      <button type="button" data-close>Fermer <b aria-hidden="true">×</b></button>
      <div role="status"></div>
      <nav aria-label="Vues du modèle">
        <button data-shot="rider">En selle</button>
        <button data-shot="face">Portrait</button>
        <button data-shot="bike">Moto seule</button>
      </nav>
      <aside><button data-turn="-1" aria-label="Tourner à gauche">‹</button>
        <button data-turn="1" aria-label="Tourner à droite">›</button>
        <button data-zoom="-1" aria-label="Réduire">−</button>
        <button data-zoom="1" aria-label="Agrandir">+</button></aside>
      <footer>En campagne　 <strong>Échap</strong>　›　Moto du port</footer>`;
    document.body.append(dialog);
    canvas=dialog.querySelector('canvas');
    open.onclick=()=>{dialog.showModal();select('rider');prepare();};
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    for(const button of dialog.querySelectorAll('[data-shot]'))button.onclick=()=>select(button.dataset.shot);
    for(const button of dialog.querySelectorAll('[data-zoom]'))button.onclick=()=>scale(+button.dataset.zoom);
    for(const button of dialog.querySelectorAll('[data-turn]'))button.onclick=()=>turn(+button.dataset.turn);
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      canvas.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,angle,tilt,id:e.pointerId};
    });
    canvas.addEventListener('lostpointercapture',()=>{drag=null;});
    canvas.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      angle=drag.angle-(e.clientX-drag.x)*5/canvas.clientWidth;
      tilt=clamp(drag.tilt+(e.clientY-drag.y)*1.8/canvas.clientHeight,-.085,.8);
      schedule();
    });
    canvas.addEventListener('wheel',e=>{
      if(!e.ctrlKey){e.preventDefault();scale(-Math.sign(e.deltaY));}
    },{passive:false});
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();render.dispose(gl);texture=null;triangles=0;
    });
    canvas.addEventListener('webglcontextrestored',()=>{if(dialog.open)prepare();});
    window.addEventListener('resize',schedule);
    dialog.addEventListener('close',()=>{
      drag=null;
      if(frame)cancelAnimationFrame(frame);
      frame=0;
      if(texture){
        render.dispose(gl);gl.deleteTexture(texture);gl.deleteProgram(background);
        texture=null;triangles=0;
        canvas.width=canvas.height=1;
      }
    });
  }
  window.addEventListener('DOMContentLoaded',install,{once:true});
  return ()=>({open:!!dialog?.open,shot,angle,zoom,triangles});
}
