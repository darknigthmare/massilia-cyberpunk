// People share the player rig's mesh builder, but have their own twelve
// rigid joints. Metres, +Z forward. Pose data never changes simulation state.
function createEscalePeople(gl,rig,world){
  const vertex=`#version 300 es
    precision highp float;
    layout(location=0) in vec4 point;
    layout(location=1) in vec4 normal;
    layout(location=2) in vec4 tint;
    layout(location=3) in vec4 finish;
    uniform mat4 vp;
    uniform mat4 joint[12];
    uniform vec3 palette[5];
    out vec3 n;
    out vec3 rel;
    out vec3 colour;
    out vec3 surface;
    out vec3 local;
    void main(){
      mat4 frame=joint[int(point.w)];
      local=point.xyz;
      rel=(frame*vec4(local,1.)).xyz;
      n=mat3(frame)*normal.xyz;
      colour=tint.rgb*palette[int(normal.w)];
      surface=finish.xyz;
      gl_Position=vp*vec4(rel,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec3 n;
    in vec3 rel;
    in vec3 colour;
    in vec3 surface;
    in vec3 local;
    out vec4 pixel;
    void main(){
      // Same western light as the street, cyan spill on the shaded edge.
      vec3 sun=vec3(-.875,.123,.468);
      vec3 N=normalize(n),V=-normalize(rel);
      if(dot(N,V)<0.)N=-N;
      float diffuse=max(0.,dot(N,sun));
      float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
      float rough=surface.x;
      float spec=pow(max(0.,dot(N,normalize(V+sun))),mix(72.,5.,rough));
      float weave=sin((local.y+local.x*.42)*870.);
      float atten=1.-smoothstep(.002,.006,fwidth(local.y));
      vec3 base=colour*(1.+rough*.065*weave*atten);
      vec3 light=vec3(.62,.67,.76)+vec3(.64,.48,.31)*diffuse+N.y*.135;
      vec3 c=light*base+colour*surface.z;
      c+=mix(vec3(1.,.86,.75),colour,surface.y)*spec*(.61-.52*rough);
      c+=rim*mix(vec3(.056,.241,.282),vec3(.52,.25,.102),diffuse)*(.99-rough*.52);
      pixel=vec4(mix(c,vec3(.58,.54,.56),smoothstep(22.,110.,length(rel))*.83),1.);
    }`;

  // Build two immutable meshes. Contiguous ranges allow hair, hand cargo and
  // the receiver's scanner to change without cloning or rebuilding a figure.
  function sculpt(near){
    const m=makeCigaleMesh(),{loft,box,oval,rod,tube}=m;
    const group=i=>m.group(m.names[i]);
    function paint(hex,slot=0,rough=.75,metal=0,glow=0){
      const c=m.mat(hex,rough,metal,glow);c[0]=slot;return c;
    }
    const coat=paint('#ffffff',1),trim=paint('#ffffff',2,.32,.2,.72);
    const skin=paint('#ffffff',3,.63),hair=paint('#ffffff',4,.51);
    const seam=paint('#141e2e'),pants=paint('#263349'),rubber=paint('#101826');
    const rim=paint('#73898e',0,.26,.7),silver=paint('#caddd7',0,.29,.45);
    const lens=paint('#14343f',0,.11,.73),ink=paint('#351d30'),amber=paint('#ff9f3c',0,.3,.2,.76);
    const profile=(rows,colour,power=.93,segments=near?12:6)=>
      loft('y',rows.map(([y,w,d,z=0,x=0])=>[y,x,z,w,d]),colour,segments,power);
    const round=(p,r,c,angles)=>oval(p,r,c,near?10:6,near?6:3,angles);
    const sides=[-1,1];
    // Waist, raised collar, work jacket, lumbar pack and reflective piping.
    group(0);
    profile([[-.103,.147,.097],[.01,.188,.115],[.106,.151,.094]],pants);
    profile([[.012,.179,.116],[.089,.162,.102],[.264,.185,.126,.012],
      [.399,.219,.138,.016],[.495,.209,.106],[.548,.09,.085]],coat);
    profile([[.005,.183,.118],[.058,.18,.117]],seam,.81);
    profile([[.454,.122,.111],[.546,.112,.103],[.588,.103,.096]],seam);
    profile([[.512,.062,.062],[.692,.061,.061,.012]],skin);
    box([0,.27,-.128],[.231,.259,.087],seam);
    box([0,.321,-.176],[.184,.027,.014],trim);
    box([0,.278,.145],[.014,.323,.016],seam,[-.096,0,0]);
    for(const s of sides){
      if(near){
        tube([[s*.067,.512,.083],[s*.105,.454,.125],[s*.136,.338,.119],
          [s*.106,.16,.099],[s*.107,.059,.093]],.014,seam,6);
        box([s*.118,.206,.115],[.093,.092,.032],pants,[0,s*.42,0]);
        box([s*.118,.236,.135],[.092,.014,.017],rim,[0,s*.42,0]);
        box([s*.116,.321,-.146],[.022,.23,.037],rim);
        rod([s*.117,.494,-.055],[s*.212,.484,-.07],.016,trim,6);
      }
    }
    if(near){
      box([0,.038,.122],[.075,.046,.023],rim);
      box([0,.038,.137],[.048,.02,.01],seam);
      box([0,.226,-.173],[.174,.11,.018],pants);
      for(let k=0;k<4;k++)box([-.057+.038*k,.221,-.185],[.02,.049,.008],silver,[0,0,-.38]);
      for(const s of sides)rod([s*.084,.525,.075],[s*.091,.565,.064],.011,trim,7);
    }

    // The chin, jaw, cheekbones, brow and temples are separate face rings.
    group(1);
    profile([[-.058,.032,.038,.058],[-.033,.061,.069,.037],[.022,.084,.085,.023],
      [.077,.088,.097,.012],[.139,.083,.089,.001],[.173,.058,.068]],skin,.89,near?18:8);
    profile([[.074,.095,.102,-.007],[.137,.098,.106,-.011],[.196,.069,.074,-.012],
      [.212,.037,.046,-.012]],hair);
    for(const s of sides){
      round([s*.084,.039,-.002],[.018,.034,.02],skin);
      if(!near)continue;
      // Eye whites, irises, upper lid and a dyed brow. Geometry follows
      // cheek curvature, including the recess beside the bridge of the nose.
      round([s*.035,.059,.102],[.018,.0065,.005],silver,[0,s*.28,0]);
      round([s*.033,.059,.107],[.006,.006,.003],rubber);
      rod([s*.018,.065,.108],[s*.053,.065,.098],.0025,ink,6);
      tube([[s*.014,.077,.11],[s*.041,.08,.105],[s*.058,.075,.092]],.004,hair,6);
      rod([s*.077,.104,.047],[s*.092,.045,.02],.011,hair,7);
      rod([s*.095,.014,.005],[s*.095,-.004,.005],.005,trim,6);
    }
    if(near){
      profile([[.014,.015,.013,.105],[.025,.014,.018,.112],[.073,.007,.01,.101]],skin,.93,8);
      tube([[-.022,-.005,.103],[0,-.008,.109],[.022,-.005,.103]],.0033,ink,6);
      // A monocular optic with a short luminous status strip.
      rod([.077,.04,-.002],[.11,.04,-.002],.03,rim,10);
      rod([.11,.04,-.002],[.115,.04,-.002],.019,trim,10);
      tube([[.1,.048,.009],[.085,.054,.072],[.063,.054,.102]],.005,seam,6);
      box([.051,.045,.106],[.038,.009,.006],trim,[0,.36,0]);
    }
    for(let i=0;i<2;i++){
      const s=sides[i];
      group(2+i*2); // Upper arm, shoulder seam, rank band.
      profile([[.062,.044,.052],[.01,.084,.091],[-.106,.079,.077],[-.255,.064,.066],
        [-.329,.048,.054]],coat);
      profile([[-.142,.081,.082],[-.109,.082,.084]],seam);
      profile([[-.136,.083,.084],[-.122,.084,.086]],trim);
      if(near){
        box([s*.079,-.04,0],[.017,.084,.109],pants);
        box([s*.09,-.04,0],[.009,.036,.051],silver);
      }
      group(3+i*2); // Forearm, gauntlet and hand.
      profile([[.036,.044,.053],[0,.058,.062],[-.108,.066,.059],[-.259,.045,.045]],seam);
      profile([[-.248,.052,.049],[-.206,.054,.052]],rim);
      round([0,-.313,.01],[.039,.078,.049],skin);
      if(near){
        box([s*.057,-.123,.006],[.027,.12,.064],rim, [0,0,-s*.1]);
        box([s*.074,-.106,.006],[.011,.048,.041],trim);
        round([-s*.027,-.316,.043],[.015,.043,.018],skin,[.57,0,-s*.22]);
        for(let j=0;j<4;j++)rod([0,-.35,(j-1)*.02],[0,-.393+Math.abs(j-1)*.005,(j-1)*.02],.0095,skin,6);
      }
      group(6+3*i); // Thigh at the hip.
      profile([[.065,.082,.095],[-.041,.103,.108],[-.193,.095,.089],[-.405,.067,.067],[-.46,.057,.058]],pants);
      if(near){
        box([s*.091,-.19,0],[.048,.163,.144],seam);
        box([s*.118,-.142,0],[.013,.028,.138],rim);
      }
      group(7+3*i); // Shin at the knee.
      profile([[.054,.058,.056],[.004,.067,.072],[-.145,.077,.079,-.006],
        [-.264,.055,.056],[-.401,.048,.047]],pants);
      profile([[-.306,.066,.071],[-.432,.054,.072]],rubber,.7);
      if(near){
        round([0,-.015,.058],[.064,.079,.037],seam);
        box([0,-.017,.096],[.061,.012,.008],rim);
      }
      group(8+3*i); // Foot at the ankle, independent pitch on the swing.
      profile([[-.081,.067,.149,.055],[-.032,.065,.146,.055],[.037,.057,.071,-.001]],rubber,.6);
      profile([[-.091,.069,.151,.056],[-.069,.069,.151,.056]],rim,.59);
      box([0,-.047,-.093],[.078,.019,.01],trim);
    }

    const body=m.vertices;
    function range(build){
      const start=m.vertices;
      build();return [start,m.vertices-start];
    }
    group(1);
    const heads=[
      range(()=>{ // Short textured crop.
        profile([[.124,.103,.111],[.188,.091,.092],[.215,.063,.071]],hair,.77);
        if(near)for(let k=-2;k<=2;k++)
          round([k*.027,.188-.004*k*k,.03],[.026,.03,.067],hair,[.19,.08,0]);
      }),
      range(()=>{ // High knot, copper clasp.
        round([0,.202,-.072],[.087,.076,.078],hair);
        rod([0,.16,-.052],[0,.179,-.052],.073,rim,10);
        if(near)for(const s of sides)
          tube([[s*.041,.163,.061],[s*.073,.121,.078],[s*.076,.036,.079]], [.021,.013,.003],hair,7);
      }),
      range(()=>{ // A swept ridge.
        profile([[.125,.043,.134,-.027],[.212,.037,.125,-.027],[.256,.012,.096,-.043]],hair,.71);
        if(near)rod([.031,.22,-.046],[.031,.184,.073],.005,trim,6);
      }),
      range(()=>{ // Asymmetrical bob.
        round([0,.079,-.08],[.116,.161,.077],hair);
        tube([[-.021,.18,.041],[-.074,.138,.058],[-.092,.021,.058],[-.094,-.065,.04]],
          [.057,.054,.034,.004],hair,near?10:6);
      })
    ];
    group(0);
    // Keep the high-visibility chest chevrons for couriers. Civilians get
    // either a clasped cross-body satchel or the lined hood of a raincoat.
    const jackets=[
      range(()=>{
        for(const s of sides){
          box([s*.117,.369,.136],[.116,.035,.017],trim,[0,s*.38,s*.24]);
          box([s*.131,.353,.142],[.062,.009,.012],silver,[0,s*.38,s*.24]);
        }
      }),
      range(()=>{
        tube([[-.142,.497,.089],[-.092,.408,.154],[.034,.261,.162],
          [.151,.101,.132]],.025,seam,6);
        box([.105,.159,.155],[.214,.172,.078],pants,[0,.36,-.21]);
        box([.116,.185,.193],[.223,.089,.02],coat,[0,.36,-.21]);
        box([.126,.139,.203],[.029,.041,.013],silver,[0,.36,-.21]);
        profile([[.52,.113,.113],[.57,.121,.122],[.601,.118,.098]],coat,.75);
      }),
      range(()=>{
        profile([[-.092,.221,.142],[.038,.202,.128],[.16,.172,.112]],coat,.72);
        profile([[-.095,.222,.143],[-.067,.219,.141]],pants,.72);
        profile([[.427,.189,.146,-.075],[.508,.197,.159,-.048],
          [.584,.132,.153,-.049]],coat,.93);
        tube([[-.116,.527,.08],[-.042,.476,.153],[.038,.494,.141],
          [.117,.546,.061]],.032,pants,8);
        for(const s of sides)rod([.049*s,.491,.16],[.056*s,.395,.158],.006,silver,5);
      })
    ];
    // Both handheld props use the left forearm's inner mount. The case is
    // held level in the carry pose and follows the palm during handover.
    group(3);
    const parcel=range(()=>{
      box([0,-.407,-.031],[.302,.186,.181],seam);
      for(const s of sides){
        box([s*.146,-.407,-.031],[.028,.187,.187],rim);
        box([s*.096,-.407,-.031],[.026,.19,.191],amber);
      }
      box([0,-.508,-.032],[.139,.023,.097],lens);
      box([0,-.521,-.032],[.083,.009,.024],trim);
      box([0,-.417,.066],[.105,.037,.011],silver);
    });
    const scanner=range(()=>{
      box([.014,-.342,.057],[.147,.19,.029],seam);
      box([.014,-.342,.076],[.124,.167,.011],lens);
      for(let j=0;j<3;j++)box([.014,-.373+j*.032,.083],[.084-j*.012,.013,.005],trim);
    });
    return {data:m.finish(),body,heads,jackets,parcel,scanner};
  }

  // Position the sole's support patch on the local triangle, even when the
  // other foot is still crossing a slope. A stance covers 64 cm of travel.
  const {min,max,sin,cos,atan2,acos,hypot}=Math;
  const joints=new Float32Array(16*12);
  const clothes=[0x336a78,0xc45c45,0xa53b70,0x446384,0x8069b3,0x957250,0xb7af93,0x386052];
  const skins=[0xb86c50,0x935746,0xf2bc96,0x734237,0xcb8669,0x925f51,0xe9aa88];
  const colours=[0x342839,0x201e29,0xa15a41,0xc6c5cc,0x574644,0x9a3460,0x236e7e];
  const palette=new Float32Array(15);
  function colour(index,rgb){
    palette[3*index]=(rgb>>16)/255;palette[3*index+1]=(rgb>>8&255)/255;
    palette[3*index+2]=(rgb&255)/255;
  }
  colour(0,0xffffff);
  function pose(actor,eye,time,still){
    const seed=actor.seed>>>0,receiver=actor.role==='receiver',sender=actor.role==='sender';
    const contact=sender||receiver;
    colour(1,sender?0xe68635:receiver?0x1da7a0:clothes[seed%clothes.length]);
    colour(2,sender?0x50e2d9:receiver?0xf9aa42:(seed&32)?0x714764:0x375369);
    colour(3,skins[(seed>>>5)%skins.length]);colour(4,colours[(seed>>>9)%colours.length]);
    const scale=.94+(seed>>>16)%14*.01,width=.91+(seed>>>20)%17*.011;
    const h=actor.heading,c=cos(h),s=sin(h);
    const x=actor.x-eye[0],y=actor.y-eye[1],z=actor.z-eye[2];
    // Write camera-relative transforms directly. The large Lambert origin
    // stays in double precision until sub-centimetre details are local.
    function joint(i,u,v,w,pitch=0,yaw=0){
      const o=i*16,k=cos(h+yaw),l=sin(h+yaw),p=sin(pitch)*scale,q=cos(pitch)*scale;
      joints[o]=k*scale*width;joints[o+1]=0;joints[o+2]=-l*scale*width;
      joints[o+4]=l*p;joints[o+5]=q;joints[o+6]=k*p;
      joints[o+8]=l*q;joints[o+9]=-p;joints[o+10]=k*q;
      joints[o+12]=x+(u*c+w*s)*scale;
      joints[o+13]=y+v*scale;
      joints[o+14]=z+(w*c-u*s)*scale;
      joints[o+15]=1;
    }
    const pace=min(1,Math.abs(actor.speed||0)/1.08);
    const phase=(actor.travel||0)/(scale*1.28)+(seed&15)*.0625;
    const swing=cos(phase*Math.PI*2)*pace;
    const wave=min(1,max(0,actor.gesture||0));
    const breath=still?0:sin(time*2.7+(seed&255))*.006;
    const hip=.924-.053*swing*swing;
    const chest=hip+breath;
    joint(0,0,chest,0,.033*pace,-.067*swing);
    joint(1,0,chest+.639,.015+.02*pace,-.045*wave,
      still||contact?0:.14*sin(time*.89+(seed&255)));
    for(let i=0;i<2;i++){
      const side=i*2-1;
      const t=(phase+.5*i)%1,flight=max(0,2*t-1);
      const step=pace*(flight>0?-.32+.64*flight*flight*(3-2*flight):.32-1.28*t);
      const u=side*.099*width;
      const X=actor.x+scale*(c*u+s*step),Z=actor.z+scale*(c*step-s*u);
      const level=world?.height(X,Z)??actor.y;
      const incline=atan2((world?.height(X+.19*s,Z+.19*c)??level)-level,.19);
      const curb=world?.road?.(X,Z) ? .035 : .014;
      const foot=.091+(curb+level-actor.y)/scale+.116*sin(flight*Math.PI)*pace;
      // Equal-length two-link inverse kinematics. The knee bends forward.
      const bend=acos(min(1,hypot(hip-foot,step)/.878));
      const angle=atan2(-step,hip-foot),thigh=angle-bend;
      joint(6+i*3,u,hip,0,thigh);
      joint(7+i*3,u,hip-.439*cos(thigh),-.439*sin(thigh),angle+bend);
      joint(8+i*3,u,foot,step,-incline+.12*pace*sin(2*flight*Math.PI));

      const carrying=!i&&(contact||actor.speaking),greet=i&&!actor.speaking?wave:0;
      const forward=carrying?-.18-.58*wave:-side*swing*.36-.49*greet;
      const forearm=carrying?-1.49:forward-.23-.18*pace-1.73*greet;
      const shoulder=.224*side*width;
      const shoulderZ=side*.016*swing+.012*pace;
      joint(2+i*2,shoulder,chest+.459,shoulderZ,forward);
      const turn=carrying ? .36 : greet*((still?0:.23*sin(5.3*time))+.18);
      joint(3+i*2,shoulder,chest+.459-.302*cos(forward),shoulderZ-.302*sin(forward),forearm,turn);
    }
    return (seed>>>13)%4;
  }

  const program=rig.program(gl,vertex,fragment);
  const locations=['vp','joint[0]','palette[0]'].map(key=>gl.getUniformLocation(program,key));
  const models=[];
  function model(near){
    const key=Number(near);
    if(models[key])return models[key];
    const {data,...mesh}=sculpt(near);
    mesh.vao=gl.createVertexArray();mesh.buffer=gl.createBuffer();
    gl.bindVertexArray(mesh.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    for(let i=0;i<4;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,i*16);
    }
    return models[key]=mesh;
  }
  let disposed=false;
  function draw(vp,eye,people,time,still){
    const stats={count:0,triangles:0};
    if(disposed||!people?.length||gl.isContextLost())return stats;
    const list=[];
    for(const actor of people){
      const x=actor.x-eye[0],y=actor.y+.9-eye[1],z=actor.z-eye[2];
      const d2=x*x+y*y+z*z;
      if(!(d2<86*86))continue;
      const depth=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];
      if(depth< -1.5||Math.abs(vp[0]*x+vp[4]*y+vp[8]*z+vp[12])>depth+4)continue;
      list.push({actor,d2});
    }
    if(!list.length)return stats;
    list.sort((a,b)=>a.d2-b.d2);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.useProgram(program);
    gl.uniformMatrix4fv(locations[0],false,vp);
    function range(start,count){
      gl.drawArrays(gl.TRIANGLES,start,count);
      stats.triangles+=count/3;
    }
    for(const {actor,d2} of list){
      if(stats.count>=14)break;
      const mesh=model(d2<16*16&&stats.count<4);
      const hair=pose(actor,eye,time,still);
      gl.bindVertexArray(mesh.vao);
      gl.uniformMatrix4fv(locations[1],false,joints);
      gl.uniform3fv(locations[2],palette);
      range(0,mesh.body);
      range(...mesh.heads[hair]);
      range(...mesh.jackets[actor.role==='walker'?1+((actor.seed>>>3)&1):0]);
      if(actor.parcel)range(...mesh.parcel);
      else if(actor.role==='receiver'||actor.speaking)range(...mesh.scanner);
      stats.count++;
    }
    gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);
    return stats;
  }
  function dispose(){
    if(disposed)return;
    for(const mesh of models)if(mesh){
      gl.deleteVertexArray(mesh.vao);gl.deleteBuffer(mesh.buffer);
    }
    gl.deleteProgram(program);models.length=0;disposed=true;
  }
  return {draw,dispose};
}
