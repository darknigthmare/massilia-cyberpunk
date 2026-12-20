// Street-level view of the regional survey. All distances are metres.
// No simulation, requestAnimationFrame or edits to the streamed records here.
function createEscaleRender(canvas,world,rig) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,stencil:true});
  if(!gl)throw Error('WebGL 2 requis pour la vue au sol.');
  const clamp=(a,b,c)=>Math.min(c,Math.max(a,b));
  const tau=Math.PI*2;
  const skyVertex=`#version 300 es
    precision highp float;
    uniform mat4 view;
    uniform vec2 lens;
    out vec3 direction;
    void main(){
      vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
      direction=transpose(mat3(view))*vec3(p/lens,-1.);
      gl_Position=vec4(p,1.,1.);
    }`;
  // A soft western light. Reflections, fog and horizon use the same gradient.
  const air=`
    const vec3 sun=vec3(-.875,.123,.468);
    vec3 haze(vec3 ray){
      float glow=max(0.,dot(ray,sun));
      return vec3(.588,.586,.657)+vec3(.397,.146,.047)*glow*glow;
    }
  `;
  // The roof pass and the actual fascia use the same local light colour.
  const shops=`
    vec3 tube(float seed){
      return seed>.83?vec3(1.,.315,.438):seed>.62?vec3(.22,.985,.915):vec3(1.,.638,.292);
    }
  `;
  const roofVertex=`#version 300 es
    precision highp float;
    layout(location=0) in vec4 position;
    layout(location=1) in vec4 surface;
    uniform vec2 centre;
    flat out float seed;
    void main(){
      gl_Position=vec4((position.xz-centre)/64.,0.,1.);
      seed=surface.z;
    }`;
  const roofFragment=`#version 300 es
    precision highp float;
    flat in float seed;
    out vec4 pixel;
    ${shops}
    void main(){pixel=vec4(tube(seed)*step(.49,seed),1.);}`;
  const skyFragment=`#version 300 es
    precision highp float;
    in vec3 direction;
    uniform sampler2D grain;
    out vec4 pixel;
    ${air}
    void main(){
      vec3 d=normalize(direction);
      float y=max(.0,d.y),sunDist=length(d-sun);
      vec3 c=mix(haze(d),vec3(.093,.235,.373),1.-exp(-y*4.45));
      c+=vec3(.082,.017,.041)*exp(-abs(y-.112)*9.);
      vec2 uv=d.xz*vec2(.65,1.21)/(y+.072);
      vec2 wisps=texture(grain,uv*.021).rg;
      float cloud=.61*texture(grain,uv*.006+.006*wisps).r+.26*wisps.y+.13*texture(grain,uv*.052).g;
      vec3 rim=mix(vec3(.39,.395,.52),vec3(1.,.693,.541),exp(-sunDist*.94));
      c=mix(c,rim,smoothstep(.43,.74,cloud)*smoothstep(.0,.118,y)*.57);
      c+=vec3(1.,.55,.238)*(.71*exp(-sunDist*11.)+.047*exp(-sunDist*2.7));
      c=mix(c,vec3(1.,.963,.773),1.-smoothstep(.031,.035,sunDist));
      pixel=vec4(c,1.);
    }`;
  // A chunk contains only position, surface class and four local parameters.
  // Subtraction before projection keeps façade trim stable far from the origin.
  const vertex=`#version 300 es
    precision highp float;
    layout(location=0) in vec4 position;
    layout(location=1) in vec4 surface;
    uniform mat4 vp;
    uniform vec3 eye;
    out vec3 rel;
    out vec4 detail;
    flat out float kind;
    flat out vec2 wallKey;
    void main(){
      rel=position.xyz-eye;
      kind=position.w;
      detail=surface;
      // Quantise per vertex. A constant wall length can straddle two
      // integer bins after perspective interpolation in the fragment.
      wallKey=floor(surface.zw*vec2(157.,11.));
      gl_Position=vp*vec4(rel,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec3 rel;
    in vec4 detail;
    flat in float kind;
    flat in vec2 wallKey;
    uniform sampler2D grain;
    uniform vec3 eye;
    uniform vec4 lamp;
    uniform float drive;
    uniform sampler2D roofs;
    uniform vec2 centre;
    out vec4 pixel;
    ${air}
    ${shops}
    float hash(vec2 p){
      vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
      v+=dot(v,v.zxy+33.33);
      return fract((v.x+v.y)*v.z);
    }
    float band(float a,float halfWidth,float aa){
      return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(a));
    }
    float panel(vec2 p,vec2 size,vec2 aa){
      vec2 edge=1.-smoothstep(size-aa,size+aa,abs(p));
      return edge.x*edge.y;
    }
    const vec3 foam=vec3(.885,.887,.826);
    const vec3 night=vec3(.048,.104,.152);
    const vec3 sky=vec3(.416,.617,.705);
    const vec3 teal=vec3(.22,.985,.915);
    const vec3 honey=vec3(1.,.638,.292);
    // Staggered limestone. Keep mortar and chamfer in the same footprint
    // as the individual slab's colour. Let sub-pixel joints average away.
    vec3 paving(vec2 uv,vec2 aa,vec2 grit){
      uv.x+=.5*mod(floor(uv.y),2.);
      vec2 p=fract(uv)-.5;
      float id=hash(floor(uv));
      vec2 q=abs(p);
      float joint=max(band(q.x-.5,.011,aa.x),band(q.y-.5,.016,aa.y));
      float bevel=band(p.x+.464,.013,aa.x)+band(p.y+.455,.019,aa.y);
      float relief=(1.-smoothstep(.056,.41,max(aa.x,aa.y)));
      vec3 stone=mix(vec3(.348,.375,.401),vec3(.53,.48,.399),.29+.48*id);
      return stone*(.812+.176*grit.x+.14*grit.y+
                    relief*(.149*bevel-.433*joint+.098*(id-.5)));
    }
    // Flat footprints are not changed by the simulated recesses, shutters,
    // transoms, lights, shopfronts and limestone string courses below.
    vec3 facade(vec3 ray,vec3 n,float shade,float dist,vec2 grit){
      vec2 st=detail.xy,cell=floor(st),p=fract(st)-vec2(.5,.46);
      vec2 aa=clamp(fwidth(st)*.62,.00045,.3);
      float seed=detail.z,story=cell.y;
      float id=hash(cell+wallKey);
      vec3 lime=mix(vec3(.861,.671,.519),vec3(.888,.832,.724),fract(seed*6.8));
      if(seed<.19)lime=mix(vec3(.418,.54,.572),vec3(.685,.7,.664),seed*4.);
      if(seed>.78)lime=mix(vec3(.72,.404,.337),vec3(.784,.657,.539),id*.34);
      vec3 wood=seed<.57?vec3(.112,.301,.309):vec3(.221,.194,.233);
      float shop=step(.49,seed)*(1.-step(1.,abs(story)));
      vec3 wall=lime*(.938+.103*grit.y+.052*(grit.x-.5));
      if(story<1.){
        vec2 mortar=st*vec2(4.,8.);
        mortar.x+=mod(floor(mortar.y),2.)*.5;
        vec2 groove=abs(fract(mortar)-.5);
        float joints=max(band(groove.x-.5,.015,aa.x*4.),
                         band(groove.y-.5,.023,aa.y*8.));
        wall=mix(wall,vec3(.61,.577,.536),.54);
        wall*=.952+.068*hash(floor(mortar)+seed)-.21*joints;
        wall*=1.-.33*(1.-smoothstep(.02,.24,st.y));
        wall+=.082*band(st.y-.108,.007,aa.y);
      }
      float course=band(p.y-.412,.016,aa.y);
      wall*=1.-.265*band(p.y-.378,.021,aa.y);
      wall=mix(wall,foam,course*.62);
      float door=(1.-step(1.,abs(cell.x)))*(1.-step(1.,abs(story)));
      // Short returns should read as masonry, never a compressed shop.
      if(detail.w<1.38)return wall*shade;
      vec2 size=vec2(mix(.174,.407,shop),mix(.242,.335,max(shop,door)));
      p.y+=.113*max(shop,door);
      float surround=panel(p,size+vec2(.041,.043),aa);
      float glass=panel(p,size,aa);
      float open=step(.18,id);
      // The louvres flank the pane. Some pairs are pulled shut.
      if(shop<.5&&door<.5){
        float shutter=panel(vec2(abs(p.x)-.302*open,p.y),vec2(mix(.19,.084,open),.244),aa);
        float slat=band(fract(p.y*35.)-.5,.199,aa.y*35.);
        vec3 leaf=wood*(.677+.4*slat+.18*id);
        float stile=abs(abs(p.x)-.302*open);
        leaf+=.091*band(stile-mix(.17,.067,open),.009,aa.x);
        leaf*=1.-.58*band(abs(p.y)-.171,.009,aa.y);
        wall*=1.-.291*panel(vec2(abs(p.x+.022)-.302,p.y+.029),vec2(.087,.245),aa);
        wall=mix(wall,leaf,shutter);
        glass*=open;surround*=open;
      }
      // The stone frame projects slightly. Its shadow falls down and to
      // one side, with a deeper reveal below the lintel.
      float undercut=panel(p+vec2(.021,.036),size+vec2(.041,.045),aa);
      wall*=1.-.262*undercut;
      wall=mix(wall,vec3(.857,.788,.691)*(.89+.133*grit.x),surround);
      wall*=1.-.34*panel(p+vec2(.008,-.006),size+.011,aa)*surround;
      vec3 stone=wall*shade;
      // Sky glints shift with view direction. A still interior has a
      // separate warm light, blinds, recessed side and central mullion.
      vec3 reflection=reflect(ray,n);
      vec3 pane=mix(night,sky,smoothstep(-.26,.65,reflection.y+.22*p.y));
      // A broken skyline in the glass is an optical approximation. The
      // direction changes with the camera, the pattern stays in world space.
      float lateral=dot(reflection.xz,vec2(n.z,-n.x));
      float skyline=.09+.26*hash(vec2(floor(lateral*11.),floor(seed*97.)));
      float silhouette=1.-smoothstep(skyline-.025,skyline+.025,reflection.y);
      pane*=1.-.42*silhouette;
      pane+=vec3(.614,.321,.162)*pow(max(0.,dot(reflection,sun)),14.);
      float lit=step(.665,id);
      vec3 glow=mix(vec3(1.,.685,.376),vec3(.456,.832,.843),step(.924,id));
      float curtains=band(abs(p.x)-size.x*.714,.042,aa.x);
      float blinds=band(fract(p.y*17.)-.5,.24,aa.y*17.)*step(.106,p.y);
      pane=mix(pane,glow*(.86+.175*p.y-.171*curtains-.194*blinds),lit);
      float grazing=1.-clamp(dot(n,-ray),0.,1.);
      if(shop>.5&&dist<56.){
        // A second plane behind the glazing. Clipped shelves, cabinets
        // and light boxes shift relative to the stationary mullions.
        float depth=.203/max(.32,1.-grazing);
        vec2 room=p+vec2(lateral,ray.y)*depth;
        vec2 bay=room*vec2(4.,5.);
        vec2 part=fract(bay)-.5;
        float stock=hash(floor(bay)+cell.x+wallKey);
        float strip=band(part.y-.39,.036,aa.y*5.);
        float box=panel(part,vec2(.397,.27),aa*vec2(4.,5.));
        float reveal=panel(room,vec2(.519,.376),aa*2.);
        vec3 light=tube(seed);
        vec3 shelf=night*(.61+stock)+box*mix(vec3(.067),light*.49,stock*stock);
        shelf+=light*strip*(.13+.47*step(.08,room.y));
        shelf+=honey*.45*band(room.y-.273,.025,aa.y);
        vec3 interior=mix(night*.71,shelf,reveal);
        float visibility=(1.-smoothstep(27.,56.,dist))*(.79-.38*grazing);
        pane=mix(pane,interior,visibility);
        pane+=light*.147*band(p.y+.176,.013,aa.y)*visibility;
      }
      float awning=band(fract((lateral+.4*reflection.y)*3.2)-.5,.035,.038);
      pane+=grazing*grazing*(vec3(.091,.161,.188)+.14*teal*awning)*silhouette;
      float frame=max(band(p.x,.011,aa.x),band(p.y-size.y*.422,.012,aa.y));
      frame=max(frame,panel(p,size,aa)-panel(p,size-.018,aa));
      pane=mix(pane,night*.78,frame*.95);
      float recess=smoothstep(-size.x,-size.x+.065,p.x)*(1.-smoothstep(size.y-.065,size.y,p.y));
      pane*=.62+.38*recess;
      stone=mix(stone,pane,glass);
      if(shop>.5){
        vec3 neon=tube(seed);
        float fascia=panel(p-vec2(0.,.458),vec2(.462,.079),aa);
        stone=mix(stone,night,fascia);
        float bar=band(p.y-.405,.01,aa.y)+.4*band(p.y-.53,.009,aa.y);
        float slots=step(.415,hash(vec2(floor((p.x+.5)*27.),cell.x+seed)));
        stone+=neon*fascia*(bar+.67*slots*band(p.y-.474,.019,aa.y));
        stone+=.202*neon*exp(-abs(p.y-.415)*21.);
        // Brushed kick plate and a recessed lower edge beneath shop glass.
        float kick=panel(vec2(p.x,p.y+.277),vec2(.405,.055),aa);
        stone=mix(stone,vec3(.141,.187,.209)*(.71+.46*grit.y),kick);
        stone+=.135*band(p.y+.224,.005,aa.y)*glass;
      }
      float sill=panel(vec2(p.x,p.y+size.y+.025),vec2(size.x+.053,.016),aa)*(1.-max(shop,door));
      stone+=vec3(.137,.133,.122)*sill;
      stone*=.59+.41*smoothstep(-.03,.099,st.y);
      return mix(stone,shade*lime*.81,smoothstep(105.,294.,dist)*.55);
    }
    vec3 road(vec3 ray,vec2 grit,float dist,vec2 fine){
      float across=abs(detail.x),along=detail.y,halfWidth=detail.z;
      float edge=halfWidth-across;
      vec2 aa=max(vec2(.001),fwidth(detail.xy)*.5);
      float fade=1.-smoothstep(53.,174.,dist);
      float wheel=abs(abs(across-.49*halfWidth)-.738);
      float wear=1.-smoothstep(.02,.31,wheel);
      vec3 asphalt=mix(vec3(.094,.119,.149),vec3(.191,.211,.242),grit.y);
      asphalt+=(grit.x-.5)*.092-.027*wear;
      // Fine exposed aggregate, darker binder in the wheel paths and
      // irregular resurfacing seams, in lane space for sloping streets.
      float chips=smoothstep(.57,.89,fine.r)-smoothstep(.59,.87,fine.g);
      asphalt+=chips*(.113-.044*wear);
      float tar=band(across-.68*halfWidth+.14*(grit.y-.5)+.028*(grit.x-.5),.016,aa.x);
      asphalt*=1.-.33*tar*fade*smoothstep(.3,.57,grit.y);
      float damp=smoothstep(.42,.77,grit.y+.14*(grit.x-.5));
      float sheen=(.119+.65*damp+.11*wear)*pow(1.-abs(ray.y),3.);
      asphalt+=mix(vec3(.086,.126,.177),vec3(.501,.258,.141),
        pow(max(0.,dot(ray.xz,sun.xz)),9.))*sheen;
      // Streaks in the two wheel tracks catch the cold storefront light.
      float streak=band(wheel-.082,.012,aa.x)+band(wheel-.194,.016,aa.x);
      asphalt+=vec3(.039,.099,.131)*sheen*(wear+.67*streak);
      // A recessed runnel and a slotted drain against the curb.
      asphalt*=.51+.49*smoothstep(.012,.22,edge);
      float drain=mod(along,15.2)-3.8;
      float grate=panel(vec2(edge-.091,drain),vec2(.078,.345),aa);
      float slot=band(mod(drain,.066)-.033,.017,aa.y)*band(edge-.09,.06,aa.x);
      asphalt=mix(asphalt,vec3(.236,.247,.259)*(.95-.81*slot),grate*fade);
      float rim=band(edge-.278,.064,aa.x);
      float dash=band(mod(along,5.6)-2.8,1.42,aa.y);
      float axis=halfWidth<3.1?0.:band(across,.059,aa.x)*dash;
      float pale=max(axis,rim)*(.67+.24*grit.x)*smoothstep(.02,.24,grit.x)*fade;
      pale*=.45+.55*smoothstep(.076,.29,fine.g);
      asphalt=mix(asphalt,mix(foam,honey*.88,step(4.5,halfWidth)*.46),pale);
      float studs=band(edge-.09,.048,aa.x)*band(mod(along,3.8)-1.9,.103,aa.y);
      asphalt+=studs*teal*.512*fade;
      // Flush cast iron service covers stay in lane coordinates even on
      // slopes. Suppress the small rings before they become sub-pixel.
      vec2 lid=vec2(detail.x-.42*halfWidth,mod(along,26.6)-13.3);
      float r=length(lid),blur=max(aa.x,aa.y);
      float rimLight=band(r-.296,.011,blur);
      float ribs=band(mod(r,.051)-.0255,.012,blur);
      vec3 iron=vec3(.151,.169,.197)*(.86+.33*grit.x-.28*ribs)+.096*rimLight;
      float cover=(1.-smoothstep(.32-blur,.32+blur,r))*(1.-smoothstep(.032,.19,blur));
      asphalt=mix(asphalt,iron,cover);
      return asphalt;
    }
    void main(){
      float dist=length(rel);
      vec3 ray=rel/max(.001,dist);
      vec3 n=normalize(cross(dFdx(rel),dFdy(rel)));
      vec2 world=rel.xz+eye.xz;
      vec2 uv=kind==2.?detail.xy*3.:world;
      // Independent, mipmapped scales from the same resident RG texture.
      vec2 chips=texture(grain,uv*.079).rg;
      vec2 mottling=texture(grain,uv*.0053).rg;
      vec2 fine=texture(grain,uv*.312).rg;
      vec2 grit=vec2(chips.r,.74*mottling.g+.26*chips.g);
      float direct=max(0.,dot(n,sun));
      float shade=.549+.394*direct+.111*n.y;
      vec3 c;
      if(kind==2.){
        c=facade(ray,n,shade,dist,grit);
        c*=.976+.048*fine.g;
      }
      else if(kind==3.)c=road(ray,grit,dist,fine);
      else if(kind==0.){
        float h=rel.y+eye.y;
        float urban=smoothstep(.008,.292,detail.x);
        // Dry scrub and pale mineral seams on exposed ground. Broad
        // meandering patches break up the 100 m density interpolation.
        vec2 field=texture(grain,world*.00039).rg;
        float earth=smoothstep(.23,.72,.56*field.g+.27*grit.y+.17*grit.x);
        vec3 soil=mix(vec3(.174,.236,.127),vec3(.548,.451,.317),earth);
        soil*=.545+.31*grit.x+.18*grit.y+.31*mottling.x+.13*field.r;
        soil+=vec3(.16,.15,.117)*smoothstep(.46,.79,fine.g+.32*chips.y-.21);
        // Continue the pavement across dense blocks. The density grid is
        // a material cue, not a land-use or pedestrian access survey.
        vec2 slabs=world*vec2(1.038,1.56);
        vec3 plaza=paving(slabs,max(vec2(.001),fwidth(slabs)*.53),grit);
        c=mix(soil,plaza*.881,urban)*(.945+.183*direct);
        if(h<.5&&detail.x<.015){
          c=mix(vec3(.063,.197,.263),haze(ray)*.73,
                smoothstep(.5,.98,1.-abs(ray.y))*(.47+.462*grit.y));
        }
      }else if(kind==1.){
        vec2 uv=world*vec2(4.35,3.11),aa=fwidth(uv);
        float roll=cos(uv.x*6.283)*(1.-smoothstep(.18,.92,aa.x));
        float seam=band(fract(uv.y)-.5,.049,aa.y);
        c=mix(vec3(.591,.329,.262),vec3(.737,.491,.322),detail.z);
        c*=.886+.08*roll-.156*seam+.088*grit.y;
      }else if(kind==4.){
        float lip=abs(detail.x)-detail.z;
        vec2 p=vec2(detail.y*1.52,(lip-.173)*3.);
        vec2 aa=max(vec2(.001),fwidth(p)*.51);
        c=paving(p,aa,grit);
        float cut=band(fract(detail.y*1.13)-.5,.009,aa.x);
        float top=band(lip-.083,.083,aa.y/3.);
        vec3 curb=vec3(.654,.643,.603)*(.914+.133*grit.x-.42*cut);
        c=mix(c,curb,top);
        c*=.53+.47*smoothstep(.012,.049,lip);
        c*=1.-.33*band(lip-.171,.009,aa.y/3.);
        c*=1.-.227*smoothstep(.858,1.18,lip);
      }else if(kind==5.)c=vec3(.839,.767,.661)*shade;
      else if(kind==6.)c=vec3(.117,.162,.204)*(.86+.55*direct);
      else c=mix(honey,teal,detail.z)*1.24;
      // Read the local sky mask at fixed widths, independent of screen
      // resolution. A short directional penumbra suggests the western sun.
      bool ground=kind==0.||kind==3.||kind==4.;
      if(ground&&dist<49.){
        vec2 q=(world-centre)/128.+.5;
        float nearWall=textureLod(roofs,q,2.).a;
        float shelter=textureLod(roofs,q+sun.xz*(3.3/128.),3.).a;
        vec4 spill=textureLod(roofs,q+ray.xz*(1.17/128.),4.);
        float local=1.-smoothstep(33.,49.,dist);
        c*=1.-local*min(.69,.61*nearWall+.28*shelter+.19*spill.a);
        float wet=smoothstep(.33,.69,grit.y+.27*(grit.x-.5));
        c+=spill.rgb*local*(.082+.32*wet)*(.78+.46*fine.r);
      }
      if(kind==4.||kind==0.)c*=.876+.248*fine.r;
      // The lamp is attached to the physical vehicle, not to the orbit.
      vec2 d=world-lamp.xy;
      float range=dot(d,lamp.zw),offset=abs(dot(d,vec2(lamp.w,-lamp.z)));
      float beam=(1.-smoothstep(.32,1.,offset/(.89+max(range,0.)*.214)))*
          smoothstep(.64,2.,range)*(1.-smoothstep(6.,19.,range));
      c+=min(1.,drive)*beam*vec3(.212,.293,.311)*clamp(n.y+.24,0.,1.);
      // Two contact patches and a broad penumbra keep the tyres anchored.
      if(ground){
        float width=drive>1.5?.92:.36;
        float axle=drive>1.5?1.30:.73;
        vec2 uv=vec2(offset/(width+.21),range/(axle+.59));
        vec2 tyre=vec2((offset-(drive>1.5?.78:0.))/.19,(abs(range)-axle)/.32);
        float contact=.43*exp(-dot(tyre,tyre))+.51*exp(-dot(uv,uv)*1.12);
        c*=1.-min(1.,drive)*contact;
      }
      float fog=smoothstep(21.,350.,dist);
      c=mix(c,haze(ray),fog);
      pixel=vec4(c,1.);
    }`;
  const guidance=`#version 300 es
    precision highp float;
    in vec3 rel;
    in vec4 detail;
    flat in float kind;
    uniform float t, outbound;
    out vec4 pixel;
    void main(){
      vec3 cyan=mix(vec3(.183,1.,.888),vec3(1.,.268,.712),outbound);
      float dist=length(rel);
      if(kind==13.){
        // A tight footprint and a softer lateral penumbra on the pavement.
        vec2 p=detail.xy;
        float contact=exp(-6.*dot(p,p));
        vec2 offset=(p-vec2(.31,0.))*vec2(.72,1.34);
        float penumbra=1.-smoothstep(.0,.48,dot(offset,offset));
        pixel=vec4(.023,.037,.06,(.58*contact+.26*penumbra)*detail.z);
      }else if(kind==14.){
        vec2 p=detail.xy;
        float side=detail.z;
        float brightness=.66+.3*cos(t*6.28+side*3.141593);
        vec3 hue=mix(vec3(.026,.38,1.),vec3(1.,.04,.08),side);
        float r=dot(p,p);
        pixel=vec4(hue+vec3(.62)*exp(-r*32.),brightness*exp(-r*4.8));
      }else if(kind==11.){
        // Extra intensity on the physical brake strip while stopping.
        vec2 uv=abs(detail.xy);
        float glow=exp(-uv.y*3.)*(1.-smoothstep(.48,1.,uv.x));
        float hot=(1.-smoothstep(.08,.31,uv.y))*(1.-smoothstep(.68,.77,uv.x));
        pixel=vec4(1.,.017+.32*hot,.018+.17*hot,.78*glow+.56*hot);
      }else if(kind==12.){
        // A soft spill on the road, draped on the same triangles as the lane.
        float across=abs(detail.x),along=detail.y;
        float falloff=(1.-smoothstep(.12,1.,along))*smoothstep(.0,.13,along);
        float strength=1.-smoothstep(.0,1.,across);
        pixel=vec4(mix(vec3(.81,.939,1.),vec3(1.,.074,.042),detail.z),
                   strength*falloff*mix(.27,.44,detail.z));
      }else if(kind==8.){
        float x=abs(detail.x),s=detail.y;
        float aa=max(.008,fwidth(x)*.53);
        float core=(1.-smoothstep(.028,.057+aa,x));
        float signal=1.-smoothstep(.045,.127+aa,abs(mod(s+x*.84,4.8)-2.4));
        signal*=1.-smoothstep(.296,.35,x);
        float edge=1.-smoothstep(.22,.403,x);
        float fade=1.-smoothstep(66.,138.,dist);
        float light=.48+.19*sin(1.309*s-3.*t);
        pixel=vec4(mix(cyan,vec3(.83,1.,1.),signal),(.125*edge+max(signal,core*light))*fade);
      }else{
        vec3 c=mix(cyan,vec3(1.,.672,.276),detail.z);
        vec2 p=detail.xy;
        float pulse=.86+.14*cos(t*2.7);
        float strength;
        if(kind==9.){
          float r=length(p);
          float angle=atan(p.y,p.x);
          float d=abs(r-.82);
          float arc=smoothstep(-.4,.15,cos(4.*angle+t));
          strength=.27*exp(-r*r*5.)+.58*exp(-d*14.)+.74*arc*(1.-smoothstep(.014,.028,d));
          strength+=.5*(1.-smoothstep(.007,.017,abs(r-.707)));
        }else{
          float width=abs(p.x);
          float diamond=width+abs(p.y-.38);
          float outline=abs(diamond-.372);
          float shape=1.-smoothstep(.017,.041,outline);
          float stem=(1.-smoothstep(.018,.038,width))*step(p.y,.018);
          float inner=1.-smoothstep(.117,.173,diamond);
          c=mix(c,vec3(1.),inner*.83);
          strength=shape+inner+stem*.7+.38*exp(-outline*13.)+.23*exp(-width*12.);
        }
        pixel=vec4(c,min(1.,strength*pulse)*(1.-smoothstep(180.,326.,dist)));
      }
    }`;

  let people,scenery,beacons,relay,city,sky,nav,grain,path,disposed=false,cachedBytes=0;
  let roofPass,roofMap,roofTarget,mapX,mapZ;
  const cache=new Map();
  function material(vs,fs,uniforms){
    const p=rig.program(gl,vs,fs);
    const loc={p};
    for(const key of uniforms.split(' '))loc[key]=gl.getUniformLocation(p,key);
    return loc;
  }
  function storage(){
    const vao=gl.createVertexArray(),buffer=gl.createBuffer();
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for(let i=0;i<2;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
    }
    gl.bindVertexArray(null);
    return {vao,buffer,count:0};
  }
  function release({buffer,vao}){
    gl.deleteBuffer(buffer);
    gl.deleteVertexArray(vao);
  }
  function initialize(){
    sky=material(skyVertex,skyFragment,'view lens');
    city=material(vertex,fragment,'eye vp lamp drive centre roofs');
    roofPass=material(roofVertex,roofFragment,'centre');
    roofTarget=gl.createFramebuffer();
    roofMap=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,roofMap);
    gl.texStorage2D(gl.TEXTURE_2D,10,gl.RGBA8,512,512);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER,roofTarget);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,roofMap,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    nav=material(vertex,guidance,'eye vp t outbound');
    path=storage();
    people=createEscalePeople(gl,rig,world);
    scenery=createEscaleScenery(gl,rig,world);
    beacons=createEscaleBeacons(gl,rig,world);
    relay=createEscaleRelay(gl,rig,world);
    // Two stable bands of grit, mipmapped in hardware. No network imagery.
    const noise=new Uint8Array(256*256*2);
    let seed=137;
    for(let i=0;i<noise.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)|0;
      noise[i]=seed>>>24;
    }
    grain=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,grain);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,256,256,0,gl.RG,gl.UNSIGNED_BYTE,noise);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.clearDepth(1);
  }
  // The regional height field consists of two triangles in each 100 m
  // square. Cut a ribbon on x, z and x+z so no chord can bridge a crest.
  // Interpolate both texture coordinates at each clipped intersection.
  function cut(poly,axis,c){
    const left=[],right=[];
    const dist=p=>(axis===2?p[0]+p[1]:p[axis])-c;
    let a=poly[poly.length-1],s=dist(a);
    for(const b of poly){
      const t=dist(b);
      if(s*t<0){
        const hit=a.map((u,j)=>u+(b[j]-u)*s/(s-t));
        left.push(hit);right.push(hit);
      }
      if(t<=0)left.push(b);
      if(t>=0)right.push(b);
      a=b;s=t;
    }
    return [left,right].filter(p=>p.length>2);
  }
  function drape(out,poly,layer,offset,p0,p1){
    let parts=[poly];
    for(let axis=0;axis<3;axis++){
      const values=poly.map(p=>axis===2?p[0]+p[1]:p[axis]);
      const first=100*(1+Math.floor(Math.min(...values)/100)),last=Math.max(...values);
      for(let edge=first;edge<last;edge+=100)
        parts=parts.flatMap(p=>cut(p,axis,edge));
    }
    for(const face of parts){
      const a=face.map(([x,z,u,v])=>[x,world.height(x,z)+offset,z,layer,u,v,p0,p1]);
      for(let j=2;j<a.length;j++)out.push(...a[0],...a[j-1],...a[j]);
    }
  }
  function ribbon(out,a,b,half,kind,offset,start,extra=0){
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    if(length<.002)return;
    const tx=dx/length,tz=dz/length;
    const point=(u,v)=>[a[0]+tx*v+tz*u,a[1]+tz*v-tx*u,u,v+start];
    const w=half+extra,join=kind===8?.047:w*.41;
    const shape=[point(-w,-join),point(w,-join),point(w,length+join),point(-w,length+join)];
    drape(out,shape,kind,offset,half,length);
  }
  function quad(out,a,b,c,d,kind,seed=0){
    for(const p of [a,b,c,a,c,d])out.push(...p,kind,0,0,seed,0);
  }
  function block(out,roofs,building){
    const {ring,top,base,indices,id}=building;
    const shade=(Math.imul(Number(id),0x9e3779b1)>>>0)/4294967296;
    let winding=0;
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[u,w]=ring[(i+1)%ring.length];
      winding+=x*w-z*u;
    }
    const sign=winding<0?-1:1;
    const height=top-base,levels=Math.max(1,Math.round(height/3.22));
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[u,w]=ring[(i+1)%ring.length];
      const length=Math.hypot(u-x,w-z);
      if(length<.01)continue;
      const bays=Math.max(1,Math.round(length/(2.79+.56*shade)));
      // Course heights are shared on all returns of a given footprint.
      const below=-1.24,low=below*levels/Math.max(.5,height);
      const a=[x,base+below,z,2,0,low,shade,length];
      const b=[u,base+below,w,2,bays,low,shade,length];
      const c=[u,top,w,2,bays,levels,shade,length];
      const d=[x,top,z,2,0,levels,shade,length];
      out.push(...a,...b,...c,...a,...c,...d);
      if(length<2.8||height<3.1)continue;
      // Wrought-iron gallery at the first floor. Span only continuous walls
      // with enough space and keep the extrusion above a van's roof.
      if(shade>.32&&shade<.83&&length>6.7&&height>=6&&levels>=2&&
         Math.abs(world.height(x,z)-world.height(u,w))<.8&&
         world.road((x+u)*.5+(w-z)*sign*3/length,(z+w)*.5+(x-u)*sign*3/length)){
        const h=base+height/levels+.04;
        const edge=(t,y,depth)=>[x+((u-x)*t+(w-z)*sign*depth)/length,h+y,
          z+((w-z)*t+(x-u)*sign*depth)/length];
        const left=.21,right=length-.21;
        quad(out,edge(left,0,0),edge(right,0,0),edge(right,0,.7),edge(left,0,.7),5);
        quad(out,edge(left,0,.7),edge(right,0,.7),edge(right,-.13,.7),edge(left,-.13,.7),5);
        for(const y of [.15,.88,1.01])
          quad(out,edge(left,y,.68),edge(right,y,.68),edge(right,y+.046,.68),edge(left,y+.046,.68),6);
        for(let i=0;i<=bays;i++){
          const t=left+(right-left)*i/bays;
          quad(out,edge(t-.035,0,.68),edge(t+.035,0,.68),edge(t+.035,1.05,.68),edge(t-.035,1.05,.68),6);
        }
      }
      const nx=.138*(w-z)*sign/length,nz=.138*(x-u)*sign/length;
      const l=[x+nx,top,z+nz],r=[u+nx,top,w+nz];
      quad(out,[x,top,z],[u,top,w],r,l,5);
      quad(out,l,r,[u+nx,top-.161,w+nz],[x+nx,top-.161,z+nz],5);
    }
    for(const k of indices)roofs.push(ring[k][0],top,ring[k][1],1,0,0,shade,0);
  }
  // Decorative promenade lamps are placed on a shoulder, never used as
  // route evidence or added to the geographic collision layer.
  function lantern(out,road,length){
    const {a,b,id,half}=road;
    const seed=Math.imul(id^(a[0]*79+a[1]*31),2654435761)>>>0;
    if(length<16||(seed%3===0&&length<34))return;
    const f=(b[0]-a[0])/length,g=(b[1]-a[1])/length,s=seed%2?1:-1;
    const x=(a[0]+b[0])*.5+s*g*(half+.64),z=(a[1]+b[1])*.5-s*f*(half+.64);
    if(world.blocked(x,z,.15))return;
    const y=world.height(x,z),h=half>3.7?5.92:4.54;
    const p=(u,v,w)=>[x+g*s*u+f*w,y+v,z-f*s*u+g*w];
    for(let i=0;i<4;i++){
      const j=i*tau/4,k=j+tau/4;
      const post=(t,r,v)=>p(r*Math.cos(t),v,r*Math.sin(t));
      quad(out,post(j,.095,0),post(k,.095,0),post(k,.054,h),post(j,.054,h),6);
      if(i<2){
        const dz=i?.121:-.121;
        quad(out,p(.044,h,dz),p(-1.087,h+.196,dz),p(-1.087,h+.33,dz),p(.044,h+.134,dz),6);
        quad(out,p(-.214,h+.044,dz),p(-1.063,h+.19,dz),p(-1.063,h+.238,dz),p(-.214,h+.092,dz),7);
      }
    }
    quad(out,p(-.208,h+.039,-.121),p(-1.083,h+.194,-.121),
      p(-1.083,h+.194,.121),p(-.208,h+.039,.121),7);
  }
  function bake(tile){
    const out=[],roofs=[];
    for(const item of tile.buildings)block(out,roofs,item);
    const streets=[],walks=[];
    // Keep major roads continuous at crossings within this tile.
    const roads=tile.roads.slice().sort((a,b)=>b.half-a.half||a.id-b.id);
    for(const road of roads){
      const {a,b,half}=road,dx=b[0]-a[0],dz=b[1]-a[1];
      const length=Math.hypot(dx,dz);
      if(length<.002)continue;
      const start=((dx*a[0]+dz*a[1])/length)%106.4;
      lantern(out,road,length);
      ribbon(streets,a,b,half,3,.034,start);
      ribbon(walks,a,b,half,4,.013,start,1.18);
    }
    const x0=tile.x,z0=tile.z;
    // Density is interpolated for colour only. It never changes altitude.
    const ground=(x,z)=>[x,world.height(x,z),z,0,(world.density?.(x,z)||0)/255,0,0,0];
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const x=x0+i*100,z=z0+100*j;
      const a=ground(x,z),b=ground(x+100,z),c=ground(x,z+100),d=ground(x+100,z+100);
      out.push(...a,...b,...c,...b,...c,...d);
    }
    const chunk=storage();
    chunk.roofs=roofs.length/8;
    chunk.solids=out.length/8+chunk.roofs;
    chunk.streets=streets.length/8;
    chunk.walks=walks.length/8;
    chunk.count=chunk.solids+chunk.streets+chunk.walks;
    const data=new Float32Array(chunk.count*8);
    data.set(out);data.set(roofs,out.length);
    data.set(streets,chunk.solids*8);data.set(walks,(chunk.solids+chunk.streets)*8);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    cachedBytes+=data.byteLength;
    return chunk;
  }
  function chunkFor(tile){
    const mesh=cache.get(tile.id)||bake(tile);
    cache.delete(tile.id);
    cache.set(tile.id,mesh);
    while(cache.size>36||(cachedBytes>44*1024*1024&&cache.size>1)){
      const key=cache.keys().next().value,old=cache.get(key);
      cache.delete(key);
      cachedBytes-=old.count*32;
      release(old);
    }
    return mesh;
  }

  function navigation(state,view,eye,yaw){
    const {route,target}=view;
    if(!target)return [];
    const out=[];
    const last=route?.length?route[route.length-1]:target;
    const final=Math.hypot(last[0]-target[0],last[1]-target[1])<.25;
    // Only trace supplied legs, starting at the perpendicular projection on
    // the current one. Never draw a new shortcut across a block on a miss.
    if(route?.length>1){
      let distance=0;
      const start=Math.max(1,view.index||0);
      for(let i=start;i<route.length&&distance<142&&i<start+96;i++){
        const a=route[i-1],b=route[i];
        const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
        if(length<.01)continue;
        const u=i===start?clamp(((state.x-a[0])*dx+(state.z-a[1])*dz)/(length*length),0,1):0;
        const v=Math.min(1,u+(142-distance)/length);
        const point=t=>[a[0]+t*dx,a[1]+t*dz];
        ribbon(out,point(u),point(v),.408,8,.079,distance+state.travel);
        distance+=(v-u)*length;
      }
    }
    function beacon([x,z],destination){
      const dist=Math.hypot(eye[0]-x,eye[2]-z);
      if(dist>326)return;
      const y=world.height(x,z),r=destination?2.36:1.32;
      const floor=(u,v)=>[x+r*u,z+r*v,u,v];
      drape(out,[floor(-1,-1),floor(1,-1),floor(1,1),floor(-1,1)],9,.089,destination,0);
      if(destination&&view.survey)return;
      if(!destination&&Math.hypot(x-state.x,z-state.z)<4)return;
      // Billboard and floor ring share the same surveyed point. Both are
      // tested against depth, so the beacon cannot shine through buildings.
      const k=(destination?1.38:.876)+dist*.038;
      const h=destination?2.34:1.51;
      const point=(u,v)=>[x+Math.cos(yaw)*u*k,y+h+v*k,z-Math.sin(yaw)*u*k,10,u,v,destination,0];
      const l=-h/k;
      const a=point(-.55,l),b=point(.55,l),c=point(.55,1.),d=point(-.55,1.);
      out.push(...a,...b,...c,...a,...c,...d);
    }
    if(!final)beacon(target,0);
    beacon(last,1);
    return out;
  }

  function chase(state,view,aspect){
    const {x,y,z,kind}=state,foot=kind==='foot',bike=kind==='streetBike';
    const yaw=view.yaw??state.heading;
    let pitch=clamp(view.pitch??(foot?0:-.15),-1.29,1.22);
    const sx=Math.sin(yaw),sz=Math.cos(yaw);
    const speed=view.still?0:Math.min(1,Math.abs(state.speed)/17.2);
    let eye;
    if(foot){
      const bob=Math.min(1,speed*5)*.032*Math.sin(state.travel*7.17);
      eye=[x,y+1.66+bob,z];
    }else{
      const width=Math.max(1,Math.min(1.38,.83/aspect));
      const arm=((bike?5.08:7.02)+.34*speed)*width;
      const clear=d=>{
        if(world.swept)return !world.swept(x,z,x-sx*d,z-sz*d,.184);
        const n=Math.ceil(d/.226);
        for(let i=1;i<=n;i++)
          if(world.blocked(x-sx*d*i/n,z-sz*d*i/n,.184))return false;
        return true;
      };
      let dist=arm;
      if(!clear(dist)){
        let a=0,b=dist;
        for(let i=0;i<7;i++){
          const mid=(a+b)*.5;
          if(clear(mid))a=mid;else b=mid;
        }
        dist=a;
      }
      // A wall shortens the boom. Lift above the vehicle as it retracts,
      // retaining a clear sight line to the pilot even in a tight corner.
      const ex=x-sx*dist,ez=z-sz*dist;
      const focus=y+(bike?.94:.744);
      const elevation=clamp(.175-pitch,.092,1.17);
      const lift=(bike?3.77:5.74)*Math.max(0,1-dist/arm);
      const altitude=Math.max(focus+dist*Math.tan(elevation)+lift,world.height(ex,ez)+.73);
      eye=[ex,altitude,ez];
      pitch=Math.atan2(focus-altitude,dist)+.106;
    }
    const dir=[sx*Math.cos(pitch),Math.sin(pitch),sz*Math.cos(pitch)];
    const fov=((foot?65:60)+6.8*speed+clamp((.88-aspect)*27,0,13))*Math.PI/180;
    return {eye,dir,yaw,fov};
  }
  function roadPose(state){
    const {x,z,heading,kind}=state;
    const s=Math.sin(heading),c=Math.cos(heading);
    const vehicle=VEHICLE_SPECS[kind];
    const span=vehicle.wheelbase*.5,side=kind==='streetBike'?.31:vehicle.width*.425;
    const at=(u,v)=>world.height(x+c*u+s*v,z-s*u+c*v);
    const slope=(at(0,span)-at(0,-span))/(span*2);
    const camber=(at(side,0)-at(-side,0))/(side*2);
    const unit=a=>{
      const r=1/Math.hypot(...a);
      return a.map(x=>x*r);
    };
    const forward=unit([s,slope,c]);
    const up=unit([-camber*c-slope*s,1,camber*s-slope*c]);
    const right=[up[1]*forward[2]-up[2]*forward[1],up[2]*forward[0]-up[0]*forward[2],
      up[0]*forward[1]-up[1]*forward[0]];
    return {forward,up,right,height:state.onRoad===false?0:.034};
  }

  // All traffic models share the native axle rig. Each transform is relative
  // to the player to preserve millimetre details at the east of the region.
  const suspension=new WeakMap();
  function bodyMotion(car,time,brake,still,far){
    // Sample only the simulation clock. Repeated draws at the same instant
    // are inert. Discontinuities (restart, swap, off-camera) clear the pose.
    let a=suspension.get(car);
    if(!a||time<a.time||time-a.time>.25||still){
      a={time,speed:car.speed,pitch:0,roll:0};
      suspension.set(car,a);
    }
    if(time>a.time){
      const dt=time-a.time,spec=VEHICLE_SPECS[car.kind];
      const accel=(car.speed-a.speed)/dt;
      const lateral=car.speed**2*Math.tan(car.steering||0)/spec.wheelbase;
      const ease=1-Math.exp(-dt*12);
      // Positive pitch lowers the nose. Keep combined travel under the
      // 45 mm clearance between the tyre crown and wheel arch.
      a.pitch+=ease*(clamp(-accel*.00155,-.012,.014)-a.pitch);
      a.roll+=ease*(clamp(lateral*.0031,-.022,.022)-a.roll);
      a.time=time;a.speed=car.speed;
    }
    const turn=Math.abs(car.steering)>.105&&Math.abs(car.speed)>.5&&
      (still||time%.76<.38)?Math.sign(car.steering):0;
    return {pitch:a.pitch,roll:a.roll,brake,turn,reverse:car.speed<-.08,far,occupied:!car.parked};
  }
  function vehicleFrame(car,player,ridden,view,far=false){
    const ground=roadPose(car);
    ground.height+=car.y-player.y;
    const v={kind:car.kind,x:car.x-player.x,z:car.z-player.z,heading:car.heading,
      steering:car.steering,speed:car.speed,lean:car.lean||0};
    const preview={rotation:car.rotation,time:player.time,wind:Math.min(1,Math.abs(car.speed)/16),spring:0};
    let motion;
    if(car.kind==='streetBike')suspension.delete(car);
    else motion=bodyMotion(car,player.time,!!(ridden?view.braking:car.braking),view.still,far);
    if(motion&&car.kind==='patrol')motion.alert=view.control===car;
    return {v,ground,ridden,headlight:true,preview,motion};
  }
  function contacts(out,view,eye){
    // Share the guidance pass. Each quad follows the same relief splits as
    // the ground and is depth-tested, including against the pedestrians.
    function shade(x,z,r,alpha){
      const on=(u,v)=>[x+r*(.876*u+.48*v),z+r*(-.48*u+.876*v),u,v];
      drape(out,[on(-1,-1),on(1,-1),on(1,1),on(-1,1)],13,.041,alpha,0);
    }
    for(const p of view.people||[]){
      const d=Math.hypot(p.x-eye[0],p.z-eye[2]);
      if(d<48)shade(p.x,p.z,.67,clamp((48-d)/16,0,1));
    }
    for(const [type,x,z] of view.objects?.items||[]){
      const d=Math.hypot(x-eye[0],z-eye[2]);
      if(d>=50)continue;
      const a=clamp((50-d)/20,0,1);
      if(type==='tree')shade(x,z,2.7,a*.58);
      shade(x,z,type==='bench'?1.1:.51,a*.86);
    }
  }
  function policeLight(out,car,ground,yaw){
    // The light bar of buildRadeRoad's patrol sedan sits 8.7 cm over
    // its 1.56 m roof. Depth testing occludes flares behind buildings.
    const {up,right,forward}=ground;
    for(const side of [0,1]){
      const x=(side?-1:1)*(car.width*.455-.058)*.833*1.467*.248;
      const z=car.length*.104-.267;
      const axis=k=>x*right[k]+1.647*up[k]+z*forward[k];
      const p=(u,v)=>[car.x+axis(0)+u*.82*Math.cos(yaw),car.y+.034+axis(1)+v*.42,
        car.z+axis(2)-u*.82*Math.sin(yaw),14,u,v,side,0];
      const a=p(-1,-1),b=p(1,-1),c=p(1,1),d=p(-1,1);
      out.push(...a,...b,...c,...a,...c,...d);
    }
  }
  function lights(out,car,ground,motion,player=false){
    const spec=VEHICLE_SPECS[car.kind];
    const sin=Math.sin(car.heading),cos=Math.cos(car.heading);
    const rear=-spec.length*.5;
    const tail=motion.brake||motion.reverse;
    for(const end of [-1,1]){
      if(end<0?!tail:player)continue; // Player headlamps use the city pass.
      const ray=end<0?2.36:7.8;
      const spill=(u,v)=>{
        const x=u*(spec.width*.58+v*ray*.29),z=end*(v*ray-rear-.03);
        return [car.x+cos*x+sin*z,car.z-sin*x+cos*z,u,v];
      };
      drape(out,[spill(-1,0),spill(1,0),spill(1,1),spill(-1,1)],12,.047,end<0&&motion.brake?1:0,0);
    }
    if(!motion.brake)return;
    const {right,up,forward}=ground;
    // Match the sedan family's rear belt and light strip in buildRadeRoad.
    const h=2*spec.wheelRadius+.165-.115+.024-.07*clamp((.067-.041/spec.length)/.057,0,1);
    const lamp=(u,v)=>{
      const x=u*spec.width*.48,y=h+v*.146,z=rear-.012;
      const axis=k=>x*right[k]+y*up[k]+z*forward[k];
      return [car.x+axis(0),car.y+.034+axis(1),car.z+axis(2),11,u,v,0,0];
    };
    const a=lamp(-1,-1),b=lamp(1,-1),c=lamp(1,1),d=lamp(-1,1);
    out.push(...a,...b,...c,...a,...c,...d);
  }

  const rotation=M4.create(),proj=M4.create(),vp=M4.create();
  // Project only existing roof triangles, once per 16 m cell. The 25 cm
  // texels and all sampled mip levels stay aligned as the view translates.
  // Alpha approximates sky occlusion, RGB carries the shop light spill.
  function projectRoofs(visible,eye,w,h){
    const x=Math.round(eye[0]/16)*16,z=Math.round(eye[2]/16)*16;
    if(x===mapX&&z===mapZ)return 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER,roofTarget);
    gl.viewport(0,0,512,512);
    gl.disable(gl.DEPTH_TEST);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(roofPass.p);
    gl.uniform2f(roofPass.centre,x,z);
    let triangles=0;
    for(const {tile} of visible){
      if(Math.abs(tile.x+100-x)>212||Math.abs(tile.z+100-z)>212||!tile.buildings.length)continue;
      const mesh=chunkFor(tile);
      gl.bindVertexArray(mesh.vao);
      gl.drawArrays(gl.TRIANGLES,mesh.solids-mesh.roofs,mesh.roofs);
      triangles+=mesh.roofs/3;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindTexture(gl.TEXTURE_2D,roofMap);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.enable(gl.DEPTH_TEST);gl.viewport(0,0,w,h);
    mapX=x;mapZ=z;
    return triangles;
  }
  function draw(state,view){
    if(disposed||gl.isContextLost())return;
    if(!canvas.clientWidth||!canvas.clientHeight)return;
    const ratio=(view.scale||1)*Math.min(1.5,globalThis.devicePixelRatio||1,1536/canvas.clientWidth,960/canvas.clientHeight);
    const w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const aspect=w/h,{eye,dir,yaw,fov}=chase(state,view,aspect);
    const ridden=state.kind!=='foot';
    M4.lookAt(rotation,[0,0,0],dir,[0,1,0]);
    M4.perspective(proj,fov,aspect,.086,386);
    M4.mul(vp,proj,rotation);
    gl.viewport(0,0,w,h);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.depthMask(true);gl.depthFunc(gl.LESS);
    gl.stencilMask(0xff);gl.clearStencil(0);gl.disable(gl.STENCIL_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
    let triangles=0,tiles=0;
    // A 200 m square fits within 142 m of
    // its centre, with an additional margin for overhanging footprints.
    const visible=[];
    for(const tile of world.tiles(eye[0],eye[2],390)){
      const dx=tile.x+100-eye[0],dz=tile.z+100-eye[2];
      const d2=dx*dx+dz*dz;
      if(d2>550*550||dx*Math.sin(yaw)+dz*Math.cos(yaw)<-197)continue;
      visible.push({tile,d2});
    }
    // Give each sample a single painted surface instead of competing
    // equal-depth fragments. Bit 0 claims the road, bit 1 the shoulder.
    // A road may cover a shoulder from another tile but never vice versa.
    // Stable tile order keeps ownership independent of camera movement.
    visible.sort((a,b)=>a.tile.id-b.tile.id);
    gl.activeTexture(gl.TEXTURE1);
    triangles+=projectRoofs(visible,eye,w,h);
    gl.bindTexture(gl.TEXTURE_2D,roofMap);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,grain);
    gl.useProgram(city.p);
    gl.uniform1i(city.roofs,1);gl.uniform2f(city.centre,mapX,mapZ);
    gl.uniformMatrix4fv(city.vp,false,vp);
    gl.uniform3fv(city.eye,eye);
    gl.uniform4f(city.lamp,state.x,state.z,Math.sin(state.heading),Math.cos(state.heading));
    gl.uniform1f(city.drive,ridden?(state.kind==='coupe'?2:1):0);
    gl.stencilOp(gl.KEEP,gl.KEEP,gl.INVERT);
    for(const entry of visible){
      const mesh=chunkFor(entry.tile);
      gl.bindVertexArray(mesh.vao);
      gl.drawArrays(gl.TRIANGLES,0,mesh.solids);
      if(mesh.streets){
        gl.enable(gl.STENCIL_TEST);
        gl.stencilMask(1);gl.stencilFunc(gl.EQUAL,0,1);
        gl.drawArrays(gl.TRIANGLES,mesh.solids,mesh.streets);
        gl.stencilMask(2);gl.stencilFunc(gl.EQUAL,0,3);
        gl.drawArrays(gl.TRIANGLES,mesh.solids+mesh.streets,mesh.walks);
        gl.disable(gl.STENCIL_TEST);
      }
      triangles+=mesh.count/3;
      tiles++;
    }
    gl.stencilMask(0xff);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);
    gl.bindVertexArray(null);
    gl.useProgram(sky.p);
    gl.uniformMatrix4fv(sky.view,false,rotation);
    gl.uniform2f(sky.lens,proj[0],proj[5]);
    gl.depthFunc(gl.LEQUAL);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS);
    const props=scenery.draw(vp,eye,view.objects||[],state);
    const signals=beacons.draw(vp,eye,view.lights,state,view.people,view.objects,view.cars);
    const crowd=people.draw(vp,eye,view.people||[],state.time,view.still);
    triangles+=props.triangles+crowd.triangles+signals.triangles;
    const trail=[],instances=[];
    contacts(trail,view,eye);
    let traffic=0;
    for(const car of view.cars||[]){
      if(traffic===3)break;
      const dx=car.x-eye[0],dz=car.z-eye[2];
      if(dx*dx+dz*dz>148*148||dx*dir[0]+dz*dir[2]<-3)continue;
      const item=vehicleFrame(car,state,false,view,dx*dx+dz*dz>42*42);
      instances.push(item);traffic++;
      lights(trail,car,item.ground,item.motion);
      if(view.control===car)policeLight(trail,car,item.ground,yaw);
    }
    if(ridden){
      const vehicle=vehicleFrame(state,state,true,view);
      instances.push(vehicle);
      if(vehicle.motion)lights(trail,state,vehicle.ground,vehicle.motion,true);
    }else suspension.delete(state);
    if(instances.length){
      gl.bindVertexArray(null);
      const actorEye=[eye[0]-state.x,eye[1]-state.y,eye[2]-state.z];
      const viewModel=M4.create(),modelVP=M4.create();
      M4.lookAt(viewModel,actorEye,dir.map((v,i)=>actorEye[i]+v),[0,1,0]);
      M4.mul(modelVP,proj,viewModel);
      rig.draw(gl,modelVP,actorEye,instances,{fog:.0044,fogColor:[.59,.59,.65]},18,!!view.still);
      for(const {v,motion} of instances)
        triangles+=(rig.stats(gl,v.kind)?.triangles||0)-(motion?.omitted||0);
    }
    const station=relay.draw(vp,eye,view,state);
    triangles+=station.triangles;
    trail.push(...navigation(state,view,eye,yaw));
    if(trail.length){
      gl.useProgram(nav.p);
      gl.uniformMatrix4fv(nav.vp,false,vp);
      gl.uniform3fv(nav.eye,eye);
      gl.uniform1f(nav.outbound,Number(!!view.survey&&['out','scan'].includes(view.survey.phase)));
      gl.uniform1f(nav.t,view.still?.25:state.time);
      gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
      gl.bindVertexArray(path.vao);gl.bindBuffer(gl.ARRAY_BUFFER,path.buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(trail),gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES,0,trail.length/8);
      triangles+=trail.length/24;
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER,null);
    let voicePin=null;
    if(view.voice){
      const x=view.voice.x-eye[0],y=view.voice.y-eye[1],z=view.voice.z-eye[2];
      const clip=i=>vp[i]*x+vp[i+4]*y+vp[i+8]*z+vp[i+12];
      const w=clip(3),u=clip(0),v=clip(1);
      if(w>0&&Math.abs(u)<=w&&Math.abs(v)<=w&&Math.abs(clip(2))<=w)
        voicePin=[.5+.5*u/w,.5-.5*v/w];
    }
    return {tiles,triangles,eye,ridden,cachedBytes,traffic,pedestrians:crowd.count,props:props.count,signals:signals.count,relay:station.count,occluded:props.occluded,voicePin};
  }

  function releaseAll(){
    people?.dispose();scenery?.dispose();beacons?.dispose();relay?.dispose();
    people=scenery=beacons=relay=null;
    rig.dispose(gl);
    for(const item of cache.values())release(item);
    cache.clear();cachedBytes=0;
    if(path)release(path);
    for(const material of [sky,city,nav,roofPass])if(material)gl.deleteProgram(material.p);
    if(roofTarget)gl.deleteFramebuffer(roofTarget);
    if(roofMap)gl.deleteTexture(roofMap);
    roofTarget=roofMap=roofPass=mapX=mapZ=null;
    if(grain)gl.deleteTexture(grain);
    sky=city=nav=grain=path=null;
  }
  function lost(e){
    e.preventDefault();
    releaseAll();
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    canvas.removeEventListener('webglcontextlost',lost);
    canvas.removeEventListener('webglcontextrestored',initialize);
    releaseAll();
    gl.useProgram(null);
    gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);
    gl.bindTexture(gl.TEXTURE_2D,null);
  }
  try{initialize();}catch(e){releaseAll();throw e;}
  canvas.addEventListener('webglcontextlost',lost);
  canvas.addEventListener('webglcontextrestored',initialize);
  return {draw,dispose};
}
