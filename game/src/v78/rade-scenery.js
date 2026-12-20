/* Interpreted artwork. No new openings or addresses in the surveyed centre.
 * The fictional blocks exchange each 12-triangle window for at most 5 quads.
 * No extra draw, sampler, vertex attributes or collision geometry. */
(function(root) {
  'use strict';
  const kinds = Object.freeze({glass:5, shutter:6, sill:7, plaster:8, road:9, walk:10, skyline:11, fascia:12});

  // Keep the nine-float interleaved layout. Ordinary and emissive colours
  // are in [0,2]. Only designated architectural vertices use signed red,
  // then two upper bits in the other channels for panel corners.
  function surface(g, start, kind) {
    const v=g.v, code=kinds[kind];
    for (let i=start; i<v.length; i+=9) {
      if ((code===8 || code===11) && Math.abs(v[i+4])>.5) continue;
      if ((code===9 || code===10) && v[i+4]<.5) continue;
      v[i+6]=-4*code-v[i+6];
    }
  }
  function panel(g, start, kind) {
    const v=g.v;
    if (v.length-start!==54) return;
    surface(g,start,kind);
    // v68 reverses its four corners for the opposite wall orientation.
    const topFirst=v[start+1]>v[start+19];
    for (let n=0; n<6; n++) {
      const i=start+n*9;
      if (n===1 || n===2 || n===4) v[i+7]+=4;
      if ((n===2 || n>=4)!==topFirst) v[i+8]+=4;
    }
  }

  const lime=[[.76,.56,.4],[.74,.69,.56],[.62,.39,.33],[.48,.61,.64]];
  const wood=[[.11,.36,.33],[.29,.43,.55],[.43,.24,.18],[.16,.22,.33]];
  const amber=[1.6,.72,.34], lagoon=[.14,1.5,.97], dark=[.035,.06,.085];
  function blend(a,b,t) { return a.map((v,i)=>v+(b[i]-v)*t); }

  function facade(g,x,z,w,d,h,base,trim,style) {
    const tower=style==='tower';
    const industrial=style==='factory' || style==='garage' || style==='docks';
    const shop=style!=='villa' && style!=='cells' && style!=='basilica';
    const seed=Math.abs(Math.round(x*193+z*227+w*37+h*13));
    const wall=blend(base,tower?[.28,.45,.53]:industrial?[.52,.46,.39]:lime[seed%4],.58);
    const shutter=blend(wood[(seed>>3)%4],trim,.15);
    const ledge=blend(wall,[.86,.8,.69],.52);
    const start=g.v.length;
    g.box(x,0,z,w,h,d,wall);
    surface(g,start,'plaster');
    g.box(x,h,z,w+.2,.25,d+.2,ledge);
    let slot=0;
    function bay(cx,cz,nx,nz,row) {
      // A second mix breaks up the diagonals along alternating front/back bays.
      const hash=Math.imul(seed+slot++,2654435761);
      const key=(Math.imul(hash^(hash>>>16),2246822519)>>>8)%97;
      const y=1.28+row*2.2;
      function face(kind,offset,level,width,height,depth,color) {
        const a=g.v.length;
        const p=(u,v)=>[cx+nz*(offset+u*width)+nx*depth,level+v*height,cz-nx*(offset+u*width)+nz*depth];
        g.quad(p(-.5,-.5),p(.5,-.5),p(.5,.5),p(-.5,.5),[nx,0,nz],color);
        panel(g,a,kind);
      }
      if (tower || industrial) {
        const glass=key<17?amber:key<33?lagoon:dark;
        face('glass',0,y,1.93,tower?1.77:.99,.029,glass);
        face('sill',0,y-(tower ? .94 : .58),1.98,.11,.056,tower && row%4===0?lagoon:ledge);
        if(industrial) face('shutter',0,y-.82,1.79,.32,.035,shutter);
        return;
      }
      if (!row && shop && key<55) {
        const color=key<28?amber:lagoon;
        face('glass',0,.91,1.74,1.74,.032,key%4?dark:amber);
        face('fascia',0,1.965,1.83,.34,.075,color);
        face('sill',0,1.775,1.85,.06,.085,ledge);
        return;
      }
      face('glass',0,y,1.03,1.39,.022,key<31?amber:key<39?lagoon:dark);
      for (const sign of [-1,1]) face('shutter',sign*.733,y,.389,1.44,.05,shutter);
      face('sill',0,y-.755,1.23,.12,.08,ledge);
      face('sill',0,y+.76,1.31,.102,.056,ledge);
    }
    const floors=Math.max(2,Math.floor(h/2.3));
    for (let f=0; f<floors && 2.2*f+2.14<=h; f++) {
      for (let xx=x-w/2+1; xx<x+w/2-1; xx+=2.3) {
        bay(xx,z-d/2,0,-1,f);
        bay(xx,z+d/2,0,1,f);
      }
      for (let zz=z-d/2+1; zz<z+d/2-1; zz+=2.4) {
        bay(x-w/2,zz,-1,0,f);
        bay(x+w/2,zz,1,0,f);
      }
    }
  }

  const vertex=`
vec3 pigment78=aColor;
vRade=0.0;
uvRade=vec2(0.0);
if(aColor.r<=-20.0) {
  vRade=floor(-aColor.r*.25);
  uvRade=step(vec2(4.0),aColor.gb);
  pigment78=vec3(-aColor.r-vRade*4.0,aColor.gb-4.0*uvRade);
}
`;
  const fragment=`
flat in float vRade;
in vec2 uvRade;

float stripe78(float dist,float width,float aa) {
  return 1.0-smoothstep(width-aa,width+aa,abs(dist));
}

vec3 joinery78() {
  vec2 p=uvRade, a=max(vec2(.0002),fwidth(p)*.6);
  vec2 edge=min(p,1.0-p);
  float nearDetail=1.0-smoothstep(.03,.16,max(a.x,a.y));
  float lit=step(.99,max(vColor.r,max(vColor.g,vColor.b)));
  float border=max(stripe78(edge.x,.065,a.x),stripe78(edge.y,.048,a.y));
  vec3 iron=vec3(.035,.058,.075);
  if(vRade==5.0) {
    // Chamfered reveal, two casements, high transom, folded curtains and
    // wrought iron guard. Unlit glazing catches the sky as the eye moves.
    vec3 ray=normalize(uCam-vPos);
    float sky=smoothstep(.08,.88,p.y-ray.y*.35);
    float glare=stripe78(p.x+p.y*.47+.19*ray.z-.83,.095,a.x+a.y);
    vec3 glass=vec3(.045,.088,.123)+vec3(.115,.21,.26)*(sky+.37*glare);
    float curtain=smoothstep(.18,.24,edge.x+p.y*.05);
    float folds=sin(p.x*62.83)*nearDetail;
    glass=mix(glass,vColor*(.48+.38*curtain+.12*p.y+.085*folds),lit);
    glass*=.58+.42*smoothstep(.05,.24,edge.y);
    float bars=max(stripe78(p.x-.5,.024,a.x),stripe78(p.y-.7,.022,a.y));
    float inner=max(stripe78(edge.x-.068,.008,a.x),stripe78(edge.y-.05,.008,a.y));
    vec3 frame=iron+vec3(.21,.19,.16)*inner;
    glass=mix(glass,frame,max(border,bars));
    float guard=stripe78(p.y-.239,.016,a.y);
    guard=max(guard,stripe78(fract(9.0*p.x)-.5,.069,9.0*a.x)*step(p.y,.239));
    glass=mix(glass,iron,guard*nearDetail);
    return mix(vec3(.09,.15,.19),glass,.74+.26*nearDetail);
  }
  if(vRade==6.0) {
    float slat=fract(p.y*18.0);
    float bevel=(slat-.5)*.51-.43*stripe78(slat-.09,.09,a.y*18.0);
    float rail=max(border,stripe78(p.y-.45,.035,a.y));
    vec3 wood=(vColor+vec3(.028,.052,.059))*(1.12+bevel*(1.0-smoothstep(.006,.035,a.y)));
    return mix(wood,vColor*1.35+.027,rail);
  }
  if(vRade==12.0) {
    // Illuminated blade with a lozenge motif, brass end caps and light tube.
    vec2 q=vec2(fract(p.x*6.0)-.5,p.y-.5);
    float glyph=stripe78(abs(q.x)+abs(q.y)-.301,.046,a.y+6.0*a.x);
    float line=stripe78(edge.y-.116,.034,a.y);
    return mix(iron+vColor*.109,vColor,max(line,glyph*nearDetail)*step(.036,edge.x));
  }
  float tube=stripe78(p.y-.56,.169,a.y)*step(.036,edge.x);
  return mix(vColor*(.59+.69*p.y),mix(iron,vColor,.16+.84*tube),lit);
}

vec3 scenery78(vec3 col) {
  if(vRade==5.0||vRade==6.0||vRade==7.0||vRade==12.0) return joinery78();
  vec2 world=vPos.xz+(vRade==0.0?uOrigin78:vec2(0.0));
  vec2 wall=vec2(dot(world,vec2(vNormal.z,-vNormal.x)),vPos.y);
  if(vRade==11.0) {
    vec2 uv=wall/vec2(2.18,2.77);
    vec2 w=fwidth(uv);
    vec2 e=abs(fract(uv)-.5);
    float light=stone78(uv);
    float glow=(1.0-smoothstep(.12,.22+w.x,e.x))*(1.0-smoothstep(.15,.23+w.y,e.y));
    return col*1.23+glow*step(.215,light)*mix(vec3(.17,.48,.54),vec3(.75,.49,.25),step(.29,light));
  }
  if(vRade==8.0||vFinish78==8.0) {
    bool fiction=vRade==8.0;
    float rise=fiction?vPos.y:vRise78;
    float course=fiction?2.2:3.05;
    float aa=max(.001,fwidth(rise));
    float lip=mod(rise+.26,course)-.5;
    float cornice=.24*stripe78(lip,.051,aa)-.37*stripe78(lip+.083,.043,aa);
    if(fiction) {
      float wash=noise78(wall*vec2(6.2,.56));
      float grain=noise78(wall*48.0);
      vec2 uv=wall/vec2(.71,.32);
      float blocks=joints78(uv,fwidth(uv));
      col=(vColor+.035)*(1.12+.27*wash+.19*grain+(blocks-.19)*(1.0-smoothstep(.3,.52,rise)));
    }
    return col*(1.0+cornice*(1.0-smoothstep(.042,.23,aa)));
  }
  // Aggregate, recessed repair seams and pavers. Anchor to Lambert space
  // across centre cells. The fiction has its own local frame per district.
  float stain=noise78(world*.76);
  float grit=noise78(world*64.0);
  float flecks=noise78(world*11.0);
  vec2 uv=world/vec2(.62,.44);
  float seam=joints78(uv,fwidth(uv));
  if(vRade==10.0) col=(col+vec3(.111,.105,.093))*(1.0+seam+.2*grit+.18*stain);
  else {
    float tar=stain+.16*flecks+.072*grit;
    float aa=max(.015,fwidth(tar));
    float crack=stripe78(tar-.24,.015,aa)*(1.0-smoothstep(.04,.21,aa));
    float repair=smoothstep(.216-aa,.246+aa,tar);
    if(vRade==9.0) col=(col+vec3(.046,.051,.056))*(1.0+.45*grit+.27*flecks+.27*stain);
    col*=1.0-.12*repair-.32*crack;
  }
  if(vRade>0.0 && uWet>0.0) col=rain78(col,world,stain,grit,flecks,vRade==10.0?seam:0.0);
  return col;
}
`;
  const api=Object.freeze({surface,panel,facade,vertex,fragment});
  root.__SOMA_RADE_SCENERY78__=api;
  if(typeof module!=='undefined' && module.exports) module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
