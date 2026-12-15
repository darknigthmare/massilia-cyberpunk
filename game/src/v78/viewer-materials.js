/* Original, interpreted Marseille finishes. A pair of monochrome channels
 * stores baked relief/luminance and a tint mask. No imagery or survey claims. */
(function (root) {
  'use strict';
  const SIZE=256, LAYERS=8, METRES=4;
  const RAW=0, MINERAL=1, CANAL=2, ASPHALT=3, PAVING=4, BAY=5, GLASS=6, TERRACE=7;
  // Vertex tag 8 shares the baked CANAL layer. Window bays start at 9.
  const RIDGE=8;
  const fract=x=>x-Math.floor(x);
  const clamp=x=>Math.min(1,Math.max(0,x));
  function random(x,y){
    let k=Math.imul(x,1597334677)^Math.imul(y,3812015801);
    k=Math.imul(k^(k>>>16),2246822507);
    return ((k^(k>>>13))>>>0)/4294967296;
  }
  function noise(u,v,n){
    const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),t=x-i,s=y-j;
    const a=i%n,b=j%n,c=(i+1)%n,d=(j+1)%n;
    return (1-s)*(random(a,b)*(1-t)+random(c,b)*t)+s*(random(a,d)*(1-t)+random(c,d)*t)-.5;
  }
  function bake(){
    const out=new Uint8Array(SIZE*SIZE*LAYERS*2);
    for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
      const u=(x+.5)/SIZE,v=(y+.5)/SIZE;
      const grain=random(x,y)-.5,wear=noise(u,v,4),rough=noise(u,v,16);
      function write(layer,shade,tint=0){
        const i=((layer*SIZE+y)*SIZE+x)*2;
        out[i]=Math.round(255*clamp(shade/2));
        out[i+1]=Math.round(255*clamp(tint));
      }
      write(RAW,1);
      const lime=1+.18*grain+.09*rough+.125*wear;
      write(MINERAL,lime);
      // Short interlocking rolls with lapped edges, in a four-metre repeat.
      const roll=u*16,lap=v*12+.048*Math.cos(roll*Math.PI*2);
      const barrel=Math.cos(2*Math.PI*(roll+.13));
      const variation=random(Math.floor(roll),Math.floor(lap+12)%12);
      const joint=fract(lap)<.09?.52:fract(lap)<.17?1.14:1;
      write(CANAL,(1+.21*barrel+.19*(variation-.5)+.14*wear+.085*grain)*joint,variation);
      const fleck=grain>.425?.35:grain<-.44?-.2:0;
      write(ASPHALT,1.19+.5*grain+.3*wear+.18*rough+fleck,wear+.5);
      const course=Math.floor(v*10),stone=u*6+.5*(course%2);
      const s=fract(stone),t=fract(v*10),chip=.01+.025*grain;
      const seam=s<.027+chip||t<.037+chip?.57:s>.95||t>.93?1.14:1;
      write(PAVING,(.97+.21*(random(Math.floor(stone)%6,course)-.5)+.14*grain+.12*wear)*seam);
      const panel=Math.min(fract(u*3),fract(v*3));
      write(TERRACE,lime*(panel<.016?.72:panel<.03?1.12:1));
      // One 3.6 m wide bay per native panel slot. Coordinates of the original
      // glowing quads are retained, including clipped windows at the tile edge.
      const a=(u-.5)*3.6,b=v*3.05-1.85,d=Math.abs(a);
      let shade=lime,tint=0;
      if(v<.021)shade*=1.24;
      if(v>.963)shade*=.73;
      if(v>.934&&v<.953)shade*=1.1;
      if(b<-.64&&b>-.99&&Math.abs(a+.08)<.86)shade*=.7+.3*(-b-.64)/.35;
      if(d<.72&&b>-.66&&b<.73)shade*=b>.65||a<-.64?1.23:.80;
      if(d<.82&&b>-.72&&b<-.6)shade=b<-.67?.62:1.36;
      if(d<.83&&b>.69&&b<.78)shade=b<.73?.68:1.25;
      if(d>.72&&d<1.13&&Math.abs(b)<.62){
        const edge=d<.77||d>1.08||Math.abs(b)>.56;
        shade=edge?.68:.43+.17*fract((b+.62)*14)+grain*.08;
        tint=.94;
      }
      if(d<.60&&Math.abs(b)<.60){
        shade=.25+.13*(b+.6);
        if(d<.035||Math.abs(b-.21)<.03||d>.54||Math.abs(b)>.54)shade=.12;
        tint=.72;
      }
      write(BAY,shade,tint);
      const frame=d>.49||Math.abs(b)>.49||d<.027||Math.abs(b-.20)<.023;
      const blind=b>.24&&fract((b-.24)*18)<.19;
      write(GLASS,frame?.075:blind?.56:.86+.16*b+.095*Math.cos(13*a),frame?0:.8);
    }
    return out;
  }

  // Same direction convention, origin and phase as v68 facadePanels. The
  // local endpoints remain doubles until after the metric phase reduction.
  function bayFrame({id,aa,bb},center){
    let x=bb[0]-aa[0],y=bb[1]-aa[1];
    const len=Math.hypot(x,y);x/=len;y/=len;
    if(Math.abs(x)<1e-8){x=0;y=Math.sign(y);}
    if(Math.abs(y)<1e-8){y=0;x=Math.sign(x);}
    if(x<0||(x===0&&y<0)){x=-x;y=-y;}
    const angle=Math.round(Math.atan2(y,x)/1e-8)*1e-8;
    x=Math.cos(angle);y=Math.sin(angle);
    let hash=2166136261;
    for(const c of String(id))hash=Math.imul(hash^c.charCodeAt(0),16777619);
    const phase=(hash>>>0)/4294967296;
    return {x:x/3.6,y:y/3.6,offset:fract(((center[0]-900000)*x+(center[1]-6250000)*y)/3.6-phase+.5)};
  }

  // The inspection mesh stays unchanged on the CPU. Repack only the upload:
  // 3 float positions, signed normalized byte normal, byte finish, 2 float UVs,
  // 3 float colours. Same 36 bytes/vertex, including the untextured GPS layer.
  function pack(vertices,geometry,bays=[]){
    const f=new Float32Array(vertices.length),bytes=new Int8Array(f.buffer);
    const center=geometry?.centerL93||[0,0];
    const ox=fract(center[0]/METRES),oy=fract(center[1]/METRES);
    for(let i=0;i<vertices.length;i+=9){
      for(let k=0;k<3;k++){
        f[i+k]=vertices[i+k];
        bytes[4*(i+3)+k]=Math.round(vertices[i+3+k]*127);
        f[i+6+k]=vertices[i+6+k];
      }
      f[i+4]=ox+vertices[i]/METRES;
      f[i+5]=oy-vertices[i+2]/METRES;
    }
    const pin=(i,code)=>{bytes[i*4+15]=code;};
    // Only the prepared terrain prefix, never inferred markings or GPS.
    for(let i=0;i<(geometry?.counts?.terrainTriangles||0)*27;i+=9)pin(i,MINERAL);
    for(const {start,end,kind} of geometry?.roads72?.ranges||[]){
      const code=kind==='road'?ASPHALT:['foot','paved','walk'].includes(kind)?PAVING:RAW;
      for(let i=start*9;i<end*9;i+=9)pin(i,code);
    }
    for(const {start,end,facts} of geometry?.architecture71?.ranges||[]){
      const material=facts.sourceTags?.['roof:material'];
      const profile=facts.lidar78?.plane || facts.step78 || facts.partial78?.patch;
      const slope=profile?Math.hypot(profile.dx,profile.dy):0;
      const x=slope?profile.dx/slope:0,y=slope?profile.dy/slope:1;
      // Build one metric frame per source roof, not per clipped fragment.
      // U follows the crest, V climbs each roof face to the shared ridge.
      // The geometry already splits every triangle crossing that line.
      const gabled=slope>0 && facts.lidar78?.gabled;
      const tx=profile?.tiltX??0,ty=profile?.tiltY??0;
      const acrossTilt=tx*x+ty*y;
      const alongScale=gabled?Math.hypot(1,tx*y-ty*x):1;
      const negativeScale=slope?Math.hypot(1,slope+acrossTilt):1;
      const positiveScale=gabled?Math.hypot(1,slope-acrossTilt):negativeScale;
      const east=gabled?center[0]-profile.east:center[0];
      const north=gabled?center[1]-profile.north:center[1];
      const across=fract((y*east-x*north)*alongScale/METRES);
      const along=gabled?x*east+y*north:fract((x*east+y*north)*negativeScale/METRES);
      for(let i=start*9;i<end*9;i+=9){
        if(vertices[i+4]>.01){
          const terracotta=material?/^(roof_tiles|tile|tiles|clay)$/i.test(material):
            vertices[i+6]>vertices[i+8]*1.22;
          pin(i,terracotta?(gabled?RIDGE:CANAL):TERRACE);
          f[i+4]=across+(y*vertices[i]+x*vertices[i+2])*alongScale/METRES;
          const offset=x*vertices[i]-y*vertices[i+2];
          if(facts.partial78?.patch){
            // Preserve a common phase at the transition to the level fallback.
            const d=x*(center[0]-profile.centre[0])+y*(center[1]-profile.centre[1])+offset-profile.offset;
            f[i+5]=d*(d>0?positiveScale:1)/METRES;
          }else if(gabled){
            const d=along+offset;
            f[i+5]=-Math.abs(d)*(d<0?negativeScale:positiveScale)/METRES;
          }else f[i+5]=along+offset*negativeScale/METRES;
        }else if(Math.abs(vertices[i+4])<.01){
          pin(i,MINERAL);
          f[i+4]=Math.abs(vertices[i+3])>.71?f[i+5]:f[i+4];
          f[i+5]=vertices[i+1]/METRES;
        }
      }
    }
    for(const bay of bays){
      const frame=bayFrame(bay,center);
      const rows=Math.min(99,Math.floor((bay.height-1)/3.05));
      for(let i=bay.start*9;i<bay.end*9;i+=9){
        pin(i,i<bay.windows*9?(rows>0?8+rows:MINERAL):GLASS);
        f[i+4]=frame.offset+frame.x*vertices[i]-frame.y*vertices[i+2];
        f[i+5]=(vertices[i+1]-bay.floor)/3.05;
      }
    }
    return f;
  }

  // Cull only when the entire uploaded AABB is outside one frustum plane.
  // Window offsets, raised roofs and skirts all participate in its bounds.
  function bounds(vertices){
    const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    for(let i=0;i<vertices.length;i+=9)for(let k=0;k<3;k++){
      box[k]=Math.min(box[k],vertices[i+k]);
      box[k+3]=Math.max(box[k+3],vertices[i+k]);
    }
    return box;
  }
  function visible(m,box,x,z){
    for(let row=0;row<3;row++)for(let sign=-1;sign<=1;sign+=2){
      const a=m[3]+sign*m[row],b=m[7]+sign*m[row+4],c=m[11]+sign*m[row+8];
      const max=a*(x+box[a>0?3:0])+b*box[b>0?4:1]+c*(z+box[c>0?5:2])+m[15]+sign*m[row+12];
      if(max<-.01)return false;
    }
    return true;
  }

  const vertexSource=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in float finish;
layout(location=3) in vec2 coord;
layout(location=4) in vec3 albedo;
uniform mat4 uVP;
uniform vec3 uTile,uCamera;
uniform bool uSky;
out vec3 colour;
out vec2 uv;
out float fog;
flat out int kind;
void main(){
  if(uSky){
    uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
    gl_Position=vec4(2.*uv-1.,1.,1.);
    colour=vec3(0.);fog=0.;kind=-1;return;
  }
  vec3 p=position+uTile;
  gl_Position=uVP*vec4(p,1.);
  vec3 n=length(normal)>.1?normalize(normal):vec3(0,1,0);
  uv=coord;
  kind=int(finish+.5);
  float sun=max(0.,dot(n,normalize(vec3(-.38,.79,.48))));
  float light=.5+.5*max(0.,dot(n,normalize(vec3(-.35,.85,.28))));
  vec3 lit=vec3(light);
  if(kind>0){
    vec3 cool=vec3(.42,.5,.61)+.095*max(0.,n.y);
    lit=cool+sun*vec3(.64,.49,.34);
  }
  float emission=step(1.25,max(albedo.r,max(albedo.g,albedo.b)));
  colour=mix(albedo*lit,clamp(albedo,0.,1.),emission);
  fog=kind==0?smoothstep(550.,2300.,distance(p,uCamera)):smoothstep(65.,600.,distance(p,uCamera));
}`;
  const fragmentSource=`#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray uMaps;
uniform float uPitch;
in vec3 colour;
in vec2 uv;
in float fog;
flat in int kind;
out vec4 pixel;
void main(){
  if(kind<0){
    float h=max(0.,uPitch+atan((uv.y-.5)*1.10862));
    vec3 dusk=mix(vec3(.92,.64,.52),vec3(.32,.48,.63),smoothstep(0.,.29,h));
    pixel=vec4(mix(dusk,vec3(.07,.19,.34),smoothstep(.22,1.04,h)),1.);return;
  }
  bool bay=kind>8;
  int layer=bay?(uv.y>=0.&&uv.y<float(kind-8)?5:1):(kind==8?2:kind);
  vec2 texel=texture(uMaps,vec3(uv,float(layer))).rg;
  vec3 c=colour;
  if(kind>0){
    c*=texel.r*2.;
    if(layer==2)c*=mix(vec3(.91,.92,1.04),vec3(1.07,1.03,.90),texel.g);
    if(kind==8){
      // Rounded clay cap, 26 cm wide with a joint every 40 cm.
      // Filter both the seam and the silhouette as the ridge recedes.
      vec2 footprint=max(fwidth(uv)*4.,vec2(.0001));
      float d=abs(uv.y)*4.;
      float fade=1.-smoothstep(.055,.22,max(footprint.x,footprint.y));
      float cap=1.-smoothstep(.13-footprint.y*.5,.13+footprint.y*.5,d);
      float joint=abs(fract(uv.x*10.+.5)-.5)*.4;
      float seam=1.-smoothstep(.008-footprint.x*.5,.008+footprint.x*.5,joint);
      float roll=1.21-.52*smoothstep(.01,.13,d)-.31*seam;
      c=mix(c,colour*vec3(1.04,.96,.91)*roll,cap*fade);
    }
    if(layer==3)c+=vec3(.025,.038,.05)*texel.g;
    if(layer==5){
      vec3 shutters=mix(vec3(.37,.87,1.09),vec3(.61,.9,.77),smoothstep(.48,.61,colour.r));
      c=mix(c,c*shutters+vec3(.014,.04,.055),texel.g);
    }
    if(layer==6){
      if(max(colour.r,max(colour.g,colour.b))<.15)c+=vec3(.08,.175,.24)*texel.g;
      else c+=vec3(.14,.115,.08)*texel.g;
    }
    if(bay){
      float h=uv.y*3.05;
      c*=.64+.36*smoothstep(0.,3.1,h);
      if(h<.74)c*=vec3(.64,.71,.77);
    }
  }
  pixel=vec4(mix(c,kind==0?vec3(.024,.055,.075):vec3(.72,.65,.62),fog*.88),1.);
}`;

  function create(gl,shader){
    const vertex=shader(gl.VERTEX_SHADER,vertexSource),fragment=shader(gl.FRAGMENT_SHADER,fragmentSource);
    const program=gl.createProgram();
    gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
    gl.deleteShader(vertex);gl.deleteShader(fragment);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    const uniform=name=>gl.getUniformLocation(program,name);
    const loc={vp:uniform('uVP'),tile:uniform('uTile'),camera:uniform('uCamera'),
      sky:uniform('uSky'),pitch:uniform('uPitch')};
    const target=gl.TEXTURE_2D_ARRAY,texture=gl.createTexture(),levels=1+Math.log2(SIZE);
    gl.useProgram(program);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(target,texture);
    gl.uniform1i(uniform('uMaps'),0);
    gl.texStorage3D(target,levels,gl.RG8,SIZE,SIZE,LAYERS);
    gl.texSubImage3D(target,0,0,0,0,SIZE,SIZE,LAYERS,gl.RG,gl.UNSIGNED_BYTE,bake());
    gl.generateMipmap(target);
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    let disposed=false;
    const driver={
      upload(vertices,geometry,bays){
        const packed=pack(vertices,geometry,bays);
        const vao=gl.createVertexArray(),buffer=gl.createBuffer();
        gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,packed,gl.STATIC_DRAW);
        function attribute(index,size,type,normalized,offset){
          gl.enableVertexAttribArray(index);
          gl.vertexAttribPointer(index,size,type,normalized,36,offset);
        }
        attribute(0,3,gl.FLOAT,false,0);
        attribute(1,3,gl.BYTE,true,12);
        attribute(2,1,gl.UNSIGNED_BYTE,false,15);
        attribute(3,2,gl.FLOAT,false,16);
        attribute(4,3,gl.FLOAT,false,24);
        return {vao,buffer,count:vertices.length/9,box:bounds(vertices)};
      },
      release(handle){gl.deleteBuffer(handle.buffer);gl.deleteVertexArray(handle.vao);}
    };
    return {program,driver,loc,visible,
      sky(pitch){
        // One full-screen triangle at far depth, behind all opaque meshes.
        gl.bindVertexArray(null);gl.uniform1i(loc.sky,1);gl.uniform1f(loc.pitch,pitch);
        gl.drawArrays(gl.TRIANGLES,0,3);gl.uniform1i(loc.sky,0);
      },
      snapshot:()=>({interpreted:true,layers:LAYERS,size:SIZE,levels,disposed,
        textureBytes:disposed?0:LAYERS*2*(4*SIZE*SIZE-1)/3,vertexStride:36}),
      dispose(){
        if(disposed)return;
        gl.deleteTexture(texture);gl.useProgram(null);gl.deleteProgram(program);disposed=true;
      }
    };
  }
  const api=Object.freeze({create,bake,pack,bayFrame,bounds,visible});
  root.__SOMA_VIEWER_MATERIALS78__=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
