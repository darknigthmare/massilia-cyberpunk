/* Civilian models use the native Geo stream, local axes and original rig heights.
 * Wheel poses belong only to the live render objects. No simulation writes. */
(function (root) {
  'use strict';
  const cars=new Set(['micro','hatch','sedan','coupe','taxi','limo']);
  const wheels=new WeakMap();
  const skin=[[.64,.42,.3],[.3,.19,.14],[.79,.58,.43],[.52,.32,.24],[.85,.7,.58],[.38,.25,.2]];
  const up=[0,1,0],dark=[.026,.035,.052],rubber=[.022,.026,.031],steel=[.47,.56,.61];
  const clamp=x=>Math.max(0,Math.min(1,x));
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  const shade=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
  function night(hour){
    if(!Number.isFinite(hour))return 0;
    return clamp(Math.abs(hour-12)-5.5);
  }

  // A local frame shared by the articulated parts. Rings are ordered from
  // front left to front right, then rear right to rear left.
  function frame(g,o){
    const h=o.heading||0,s=Math.sin(h),c=Math.cos(h);
    const R=[c,0,-s],F=[s,0,c];
    const p=(x,y,z)=>[o.x+c*x+s*z,y,o.z-s*x+c*z];
    const normal=(x,y,z)=>[c*x+s*z,y,-s*x+c*z];
    function band(x,y,z,w,d){return [p(x-w/2,y,z+d/2),p(x+w/2,y,z+d/2),
      p(x+w/2,y,z-d/2),p(x-w/2,y,z-d/2)];}
    const sides=[F,R,shade(F,-1),shade(R,-1)];
    function join(a,b,col,cap=false){
      for(let i=0;i<4;i++){
        const k=(i+1)%4;
        g.quad(a[i],a[k],b[k],b[i],sides[i],col);
      }
      if(cap)g.quad(...b,up,col);
    }
    const box=(x,y,z,w,height,d,col)=>g.obox(p(x,y,z),R,up,F,w,height,d,col);
    return {p,normal,band,join,box,F,R,sides};
  }

  function pedestrian(g,n,cam,state){
    if(n.police||n.nightAnchored||n.v26Companion||n.characterId||n.panic>0)return false;
    const dist=(n.x-cam.x)**2+(n.z-cam.z)**2;
    if(dist>=32*32)return false;
    const {p,band,join,F,sides}=frame(g,n);
    const tone=skin[(n.skin>>>0)%6],coat=n.coat||[.25,.32,.37],ink=mix(coat,dark,.76);
    const variant=(n.skin>>>0)%3,trim=[[.13,.84,.91],[1,.52,.15],[.98,.23,.53]][variant];
    const accent=shade(trim,.8+.95*night(state.time));
    const speed=state.settings?.reduceMotion?0:clamp(Math.hypot(n.vx||0,n.vz||0)/1.25);
    const phase=n.phase||0,stride=.235*speed*Math.sin(phase);
    const bob=.035*speed*Math.abs(Math.cos(phase));
    const strip=(x,y,z,w,h,col)=>g.quad(p(x-w/2,y,z),p(x+w/2,y,z),
      p(x+w/2,y+h,z),p(x-w/2,y+h,z),F,col);
    for(const side of [-1,1]){
      const advance=side*stride,lift=Math.max(0,side*Math.cos(phase))*.115*speed;
      const x=side*.132;
      const knee=band(x,.56+lift*.65,.055+advance*.48,.16,.19);
      join(band(x,.09+lift,advance,.134,.17),knee,dark);
      join(knee,band(x,1.03+bob,0,.204,.234),ink);
      join(band(x,lift,.04+advance,.176,.315),band(x,.145+lift,advance,.15,.22),dark,true);
      // A conversation or a direction gesture owns the whole sleeve and hand.
      if(root.__SOMA_CITIZENS78__?.arm(g,n,side,coat,tone))continue;
      const elbow=band(side*.345,1.29+bob,-advance*.55-.04,.139,.17);
      join(elbow,band(side*.285,1.69+bob,0,.18,.25),coat,true);
      join(band(side*.325,1.01+bob,.07-advance,.13,.145),elbow,ink);
      const wrist=band(side*.325,1.015+bob,.07-advance,.115,.115);
      const hand=band(side*.325,.875+bob,.1-advance,.083,.097);
      // The inner face is hidden by the coat.
      for(let i=0;i<4;i++)if(i!==(side>0?3:1)){
        const k=(i+1)%4;
        g.quad(hand[i],hand[k],wrist[k],wrist[i],sides[i],tone);
      }
    }
    const waist=band(0,1.19+bob,0,.44,.305);
    join(band(0,(variant===1?.74:.94)+bob,0,.54,.37),waist,ink);
    join(waist,band(0,1.69+bob,0,.59,.34),coat,true);
    join(band(0,1.65+bob,0,.38,.32),band(0,1.79+bob,0,.41,.33),ink,true);
    const jaw=band(0,1.77+bob,.044,.225,.224),brow=band(0,2.03+bob,0,.33,.315);
    join(jaw,brow,tone);
    join(brow,band(0,(variant===2?2.19:2.13)+bob,-.035,.277,.275),variant===2?coat:ink,true);
    strip(0,1.939+bob,.162,.324,.084,dark);
    strip(0,1.964+bob,.164,.28,.024,accent);
    strip(0,1.19+bob,.174,.027,.49,accent);
    strip(.13,1.51+bob,.175,.128,.046,trim);
    g.quad(p(.26,1.52+bob,-.174),p(-.26,1.52+bob,-.174),
      p(-.26,1.56+bob,-.174),p(.26,1.56+bob,-.174),sides[2],accent);
    return true;
  }

  function rotation(v,f,radius,still){
    const prev=wheels.get(v);
    let angle=0;
    if(prev&&!still){
      const x=v.x-prev.x,z=v.z-prev.z;
      if(x*x+z*z<16)angle=(prev.angle+(x*f[0]+z*f[2])/radius)%(Math.PI*2);
    }
    wheels.set(v,{x:v.x,z:v.z,angle});
    return angle;
  }

  function car(g,v,spec,cam,state,override){
    if(!cars.has(v.kind)||v.police||v.dispatch)return false;
    const d=(v.x-cam.x)**2+(v.z-cam.z)**2;
    const level=override??(d<32*32?0:d<72*72?1:2);
    if(level!==0&&level!==1)return false;
    const {p,normal,band,join,box,F,sides}=frame(g,v);
    const w=spec.width,l=spec.length,rad=spec.wheelRadius,axle=spec.wheelbase/2;
    const paint=v.paint||[.09,.52,.56],secondary=v.secondary||mix(paint,dark,.44);
    const evening=night(state.time),glazing=mix([.17,.39,.49],[.035,.1,.16],evening);
    const lamps=v.v44Headlights===false?0:evening;
    const ice=mix([.59,.85,.92],[.42,.92,1.55],lamps);
    const ember=mix([.75,.055,.04],[1.55,.085,.025],evening);
    const variant=v.kind,coupe=variant==='coupe',short=variant==='micro'||variant==='hatch';
    const top=coupe?1.32:short?1.53:1.45;
    const nose=.477*l,tail=-nose;
    function lamp(x,y,z,width,height,col){
      const a=width*.5*Math.sign(z),b=height*.5;
      g.quad(p(x-a,y-b,z),p(x+a,y-b,z),p(x+a,y+b,z),p(x-a,y+b,z),z>0?F:sides[2],col);
    }
    // Chamfered belts wrap the full perimeter. The two ends taper inwards.
    function belt(y,width,front,rear,cut){
      const x=width/2;
      return [p(-x+cut,y,front),p(x-cut,y,front),p(x,y,front-cut),
        p(x,y,rear+cut),p(x-cut,y,rear),p(-x+cut,y,rear),p(-x,y,rear+cut),p(-x,y,front-cut)];
    }
    const low=belt(.17,.83*w,nose-.05,tail+.05,.15),skirt=belt(.36,.95*w,nose,tail,.13);
    const rim=belt(.69,.93*w,nose-.045,tail+.018,.16),deck=belt(.81,.84*w,nose-.17,tail+.11,.18);
    for(let i=0;i<8;i++){
      const k=(i+1)%8,a=i*Math.PI/4,N=normal(Math.sin(a),0,Math.cos(a));
      g.quad(low[i],low[k],skirt[k],skirt[i],N,dark);
      g.quad(skirt[i],skirt[k],rim[k],rim[i],N,paint);
      g.quad(rim[i],rim[k],deck[k],deck[i],normal(.8*Math.sin(a),.6,.8*Math.cos(a)),mix(paint,steel,.15));
    }
    for(let i=1;i<7;i++)g.tri(deck[0],deck[i],deck[i+1],up,paint);
    const depth=variant==='limo'?.68:short?.62:.54;
    const z=-l*(short?.093:.056),cabin=l*depth;
    const bottom=band(0,.808,z,w*.83,cabin),roof=band(0,top-.065,z-.075,w*(coupe?.62:.70),cabin*.68);
    join(bottom,roof,glazing);
    join(roof,band(0,top,z-.075,w*.65,cabin*.65),paint,true);
    // Trim and split panes use the exact
    // sloping quadrilateral of the cabin instead of axis-aligned boxes.
    for(let i=0;i<4;i++){
      const k=(i+1)%4,N=sides[i];
      const point=(u,t)=>{
        const a=mix(bottom[i],bottom[k],u),b=mix(roof[i],roof[k],u);
        const q=mix(a,b,t);
        return [q[0]+N[0]*.009,q[1],q[2]+N[2]*.009];
      };
      const panel=(a,b,y,h,col)=>g.quad(point(a,y),point(b,y),point(b,h),point(a,h),N,col);
      panel(0,.048,0,1,paint);panel(.952,1,0,1,paint);
      panel(.048,.952,.0,.14,dark);panel(.048,.952,.86,.94,mix(glazing,steel,.44));
      if(i%2)panel(.47,.53,.14,.86,dark);
    }
    for(const side of [-1,1]){
      // The small central grille leaves room for paired cyan running lights.
      box(side*w*.286,.58,nose-.014,w*.235,.154,.065,dark);
      lamp(side*w*.29,.591,nose+.023,w*.196,.068,ice);
      lamp(side*w*.274,.593,tail-.009,w*.252,.117,ember);
      if(level===0){
        box(side*w*.444,1.01,z+cabin*.32,.142,.108,.24,secondary);
        box(side*w*.473,.405,0,.026,.05,l*.39,v.decalVariant%2===0?secondary:v.trim||steel);
        if(v.wear>.08)box(side*w*.468,.52,-l*.076*side,.035,.039,.34,shade(paint,.56));
        for(const row of [-1,1])box(side*w*.47,.65,row*l*.083,.033,.037,.184,steel);
      }
    }
    box(0,.36,nose,l*.16,.148,.034,dark);
    box(0,.524,tail-.008,w*.29,.122,.036,steel);
    if(variant==='taxi')box(0,top+.082,z,.62,.164,.28,[1.6,.64,.085]);
    if(level===0){
      lamp(0,.34,tail-.01,w*.68,.051,ember);
      for(const offset of [-.15,-.08,.08,.15])lamp(offset,.369,nose+.022,.02,.115,steel);
      if(v.bodyVariant===1)box(0,top+.009,z-.075,w*.53,.022,cabin*.46,dark);
      if(v.bodyVariant===2)box(0,.837,-l*.424,w*.68,.058,.117,secondary);
    }
    const angle=rotation(v,F,rad,state.settings?.reduceMotion),segments=level===0?14:9;
    const hub=v.wheelStyle===1?v.trim||steel:v.wheelStyle===2?secondary:steel;
    for(const front of [-1,1])for(const side of [-1,1]){
      const center=p(side*w*.432,rad,front*axle),steer=front>0?v.steering||0:0;
      const dir=normal(Math.cos(steer),0,-Math.sin(steer));
      const tangent=normal(Math.sin(steer),0,Math.cos(steer));
      const outward=shade(dir,side);
      g.cylAxis(center,dir,rad,.245,rubber,segments);
      g.cylAxis(center,dir,rad*.72,.26,inkHub,level===0?10:7);
      if(level===0){
        const point=(a,r)=>[center[0]+outward[0]*.136+tangent[0]*r*Math.sin(a),
          center[1]+r*Math.cos(a),center[2]+outward[2]*.136+tangent[2]*r*Math.sin(a)];
        for(let j=0;j<5;j++){
          const a=angle+j*2*Math.PI/5;
          const spoke=[point(a-.5,rad*.13),point(a-.19,rad*.65),point(a+.19,rad*.65),point(a+.5,rad*.13)];
          if(side<0)spoke.reverse();
          g.quad(...spoke,outward,j===0?ice:hub);
        }
      }
    }
    return true;
  }
  const inkHub=[.083,.11,.14];
  const api=Object.freeze({pedestrian,car});
  root.__SOMA_STREET78__=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
