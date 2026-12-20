// Rade air and sea fleet. Fixed geometry is local to the vehicle at rest,
// in metres. The animated pieces share that coordinate system until drawn.
function buildRadeMarine(m,kind,spec) {
  const {mat,group,loft,tube,rod,oval,box,tri,quad,ring}=m;
  const colors={
    airTaxi:'#eda640',airSedan:'#428996',airVan:'#dd7542',airBus:'#24869b',
    policeVTOL:'#304565',boat:'#197580',tug:'#bb4f32',ferry:'#337997',
  };
  if(!Object.hasOwn(colors,kind))throw Error('Unknown Rade model '+kind);
  const W=spec.width/2,L=spec.length/2, sides=[-1,1], turns=[], tau=Math.PI*2;
  const taxi=kind==='airTaxi',sedan=kind==='airSedan',cargo=kind==='airVan';
  const patrol=kind==='policeVTOL',bus=kind==='airBus';
  const runabout=kind==='boat',tug=kind==='tug',ferry=kind==='ferry';
  const paint=mat(colors[kind],.275,.39,0,'paint');
  paint[8]=1;
  const ivory=mat('#f2e7cb',.32,.24,0,'paint');
  const hull=mat('#20384b',.36,.51,0,'paint');
  const trim=mat('#3f5061',.32,.77,0,'brushed');
  const bright=mat('#b8c5c6',.22,.84,0,'brushed');
  const brass=mat('#c68946',.29,.71,0,'brushed');
  const safety=mat('#ed7738',.36,.29,0,'paint');
  const rubber=mat('#23272f',.76,.04,0,'rubber');
  const shadow=mat('#101f29',.62,.24),carbon=mat('#242e39',.38,.41,0,'carbon');
  const glass=mat('#214b60',.125,.36,.065,'glass');
  const tint=mat('#133445',.14,.36,0,'glass');
  const glazing=mat('#538093',.14,.57,.05,'glass');
  const leather=mat('#834b38',.66,.08,0,'leather');
  const teak=mat('#b5764c',.48,.06,0,'brushed');
  const lamp=mat('#deffff',.14,.15,1.9,'glass');
  const sea=mat('#4beddb',.21,.2,1.1,'glass');
  const red=mat('#ff4836',.26,.19,1.23,'glass');
  const blue=mat('#3b83ff',.24,.19,1.32,'glass');
  const gold=mat('#ffb849',.22,.14,1.32,'glass');
  const stripe=patrol?blue:taxi||cargo?gold:sea;
  const mix=(p,q,t)=>p.map((a,i)=>a+(q[i]-a)*t);
  const line=(points,r,color,n=6)=>tube(points,r,color,n);
  const beam=(p,q,r,color,n=7)=>rod(p,q,r,color,n);
  function pivot(center,axis,rate){
    const node=turns.length+1;
    group(m.names[node]);
    turns.push({node,center,axis,rate});
  }
  group('frame');

  // Round-shouldered deck fittings, deckhouses and pressings. The chamfer
  // is structural, so the highlight stays on the rim under different skies.
  function pressing(x,y,z,w,h,d,color,cut=.15,n=16){
    const t=h*cut;
    loft('y',[[y-h/2,x,z,w*.46,d*.46],[y-h/2+t,x,z,w*.5,d*.5],
      [y+h/2-t,x,z,w*.5,d*.5],[y+h/2,x,z,w*.46,d*.46]],color,n,.39);
  }
  function chair(x,y,z,k,finish){
    pressing(x,y+.13*k,z,.52*k,.24*k,.5*k,finish,.27,12);
    loft('y',[[y+.10*k,x,z-.2*k,.27*k,.093*k],[y+.39*k,x,z-.24*k,.265*k,.085*k],
      [y+.58*k,x,z-.285*k,.221*k,.075*k],[y+.64*k,x,z-.29*k,.154*k,.06*k]],finish,12,.55);
    line([[x-.21*k,y+.22*k,z-.148*k],[x-.2*k,y+.54*k,z-.21*k],
      [x+.2*k,y+.54*k,z-.21*k],[x+.21*k,y+.22*k,z-.148*k]],.012*k,ivory);
  }
  function instruments(x,y,z,k){
    box([x,y,z],[.68*k,.16*k,.18*k],carbon,[.43,0,0]);
    for(const s of sides){
      box([x+s*.149*k,y+.04*k,z-.087*k],[.24*k,.102*k,.016*k],tint,[.43,0,0]);
      for(let j=0;j<4;j++)box([x+s*.149*k+(j-1.5)*.045*k,y+.041*k,z-.097*k],
        [.018*k,(.03+j*.012)*k,.011*k],j===3?gold:sea,[.43,0,0]);
    }
  }
  // An enamel transit number built out of the sign's individual light bars.
  function routeSign(y,z,k){
    box([0,y,z],[.62*k,.26*k,.095*k],shadow);
    for(const x of [-.137,.135]){
      for(const row of [-1,1])box([x*k,y+row*.046*k,z+.051*k],[.024*k,.084*k,.012*k],gold);
    }
    for(const row of [-1,0,1])box([.073*k,y+row*.09*k,z+.051*k],[.139*k,.019*k,.012*k],gold);
  }
  // Open annular duct with a turned lip. Its fixed stators are separate
  // from the moving, progressively twisted blades and their retaining cone.
  function propeller(center,r,axis,rate,count){
    const [x,y,z]=center;
    const spinAxis=axis==='y'?[0,1,0]:[0,0,1];
    const p=(u,a,h=0)=>axis==='y'?[x+r*u*Math.cos(a),y+r*h,z+r*u*Math.sin(a)]:
      [x+r*u*Math.cos(a),y+r*u*Math.sin(a),z-r*h];
    const section=[[-.28,.97],[-.20,1],[.22,1],[.29,.96],[.29,.83],[.21,.79],[-.26,.8],[-.28,.97]];
    const rings=section.map(([h,u])=>Array.from({length:25},(_,i)=>p(u,tau*i/24,h)));
    for(let i=1;i<rings.length;i++)for(let j=0;j<24;j++){
      const c=[null,trim,paint,bright,carbon,trim,shadow,trim][i];
      const a=rings[i-1],b=rings[i];
      quad(a[j],a[j+1],b[j+1],b[j],c);
    }
    ring(p(0,0,.285),spinAxis,.877*r,.022*r,axis==='y'?stripe:brass,24,5);
    for(let j=0;j<3;j++)beam(p(.11,j*tau/3,-.17),p(.83,j*tau/3,-.2),.047*r,trim,5);
    pivot(center,axis,rate);
    rod(p(0,0,-.17),p(0,0,.16),.207*r,carbon,14,.183*r);
    rod(p(0,0,.16),p(0,0,.28),.18*r,bright,14,.09*r);
    for(let i=0;i<count;i++){
      const a=tau*i/count,b=Math.sign(rate),sweep=axis==='y'?.32:.48;
      const stations=[[.157,0,.22,.076],[.39,.06,.225,.064],[.68,.22,.142,.037],[.772,sweep,.084,.018]];
      let last;
      for(const [u,t,w,h] of stations){
        const edge=[p(u,a+b*(t-w),-h),p(u,a+b*t,.022),p(u,a+b*(t+w),h)];
        if(last){
          quad(last[0],last[1],edge[1],edge[0],u>.7?brass:trim);
          quad(last[1],last[2],edge[2],edge[1],u>.7?brass:bright);
        }
        last=edge;
      }
    }
    group('frame');
  }

  // Wrap a stepped visor around the helm. Two open front lights let the
  // recessed controls and seat backs show through without alpha sorting.
  function cabin(y,back,nose,w,h,bays,roof,slant,open){
    const depth=nose-back, top=y+h,mid=(nose+back)/2;
    const front=nose-slant,rear=back+Math.min(slant*.48,.18*depth),rim=.861*w;
    const post=Math.min(.042,h*.045);
    pressing(0,y+.021,mid,w*2.045,.108,depth,roof);
    pressing(0,top,(front+rear)/2,1.97*w,.127,front-rear+.20,roof,.36,20);
    const edge=(x,row,t)=>mix([x*w,y,row],[x*rim,top,row===nose?front:rear],t);
    for(const side of sides){
      const base0=edge(side,back,0),base1=edge(side,nose,0),top0=edge(side,back,1),top1=edge(side,nose,1);
      const sidePt=(u,t)=>mix(mix(base0,base1,u),mix(top0,top1,u),t);
      for(let j=0;j<bays;j++){
        const a=j/bays,b=(j+1)/bays;
        const split=open&&j===bays-1?.34:1;
        quad(sidePt(a,0),sidePt(b,0),sidePt(b,split),sidePt(a,split),j%3?tint:glass);
        if(split<1)beam(sidePt(a,split),sidePt(b,split),post*.43,bright);
        if(j>0)beam(sidePt(a,0),sidePt(a,1),post*(bays>3?.81:1),carbon);
      }
      beam(base0,top0,post*1.14,roof);
      beam(base1,top1,post*1.14,roof);
      beam(base1,base0,post*.68,bright);
      beam(top1,top0,post,carbon);
      const a=edge(0,nose,0),b=edge(side,nose,0);
      const t=open?.365:.87;
      quad(a,b,edge(side,nose,t),edge(0,nose,t),glass);
      if(open)beam(edge(0,nose,t),edge(side,nose,t),post*.56,bright);
      // A reflective band follows the rake at the windscreen header.
      quad(edge(0,nose,.87),edge(side,nose,.87),top1,edge(0,nose,1),tint);
      beam(mix(a,b,.12),edge(side*.66,nose,Math.min(.31,t)),.011,shadow,5);
    }
    quad(edge(-1,back,0),edge(1,back,0),edge(1,back,1),edge(-1,back,1),tint);
    beam(edge(0,nose,0),edge(0,nose,1),post*.74,carbon);
    for(const s of sides){
      const k=Math.min(1.09,h*1.11,w*1.37);
      chair(s*w*.42,y+.028,nose-depth*.46,k,sedan||runabout?leather:carbon);
      instruments(s*w*.41,y+h*.32,nose-slant*.4-.13,k*.76);
    }
    return top;
  }

  function landingGear(){
    const x=W*.375;
    for(const side of sides){
      const offset=side*x;
      line([[offset,.14,-L*.61],[offset,.056,-L*.49],[offset,.056,L*.5],[offset,.126,L*.61]],
        .045,carbon,8);
      for(const d of sides){
        beam([offset,.065,d*L*.46],[offset*.74,.36,d*L*.35],.047,trim,8);
        beam([offset,.072,d*L*.46],[offset*.89,.179,d*L*.42],.06,bright,8);
        box([offset,.023,d*L*.45],[.128,.046,.33],rubber);
      }
    }
  }
  function tailFin(side,x,y,z,height,span,finish){
    const fin=(dx)=>[[x+dx,y,z],[x+dx+side*.106,y+height,z-span*.18],
      [x+dx+side*.132,y+height,z+span*.046],[x+dx,y,z+span]];
    const a=fin(-.036),b=fin(.036);
    quad(...a,finish);quad(...b,finish);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      quad(a[j],b[j],b[k],a[k],j===1?stripe:trim);
    }
    line([a[0],a[1],a[2]],.012,bright);
    line([b[0],b[1],b[2]],.012,bright);
  }
  function airframe(){
    const level=bus?1.12:cargo?1.04:sedan?.79:patrol?.91:.94;
    const girth=bus?.783:cargo?.74:sedan?.685:patrol?.65:.742;
    const wing=bus?.505:cargo?.422:.377;
    const crown=sedan?.58:patrol?.76:bus?1.31:cargo?1.07:.88;
    const fanRows=bus?[-.748,0,.749]:cargo?[-.64,.66]:[-.657,.645];
    const spinRadius=W*(bus?.241:patrol?.282:.258);
    // A pinched lower keel gives the fans clearance. The cabin shoulders
    // sit above the ducts, and the air bus gains a third pair at midspan.
    const profiles=sedan?
      [[-.99,.20,.55,.12],[-.85,.42,.55,.29],[-.57,.45,.54,.35],[-.18,.66,.54,.44],
       [.24,.61,.535,.41],[.58,.44,.53,.34],[.84,.39,.465,.213],[.99,.186,.421,.072]]:
      [[-.976,.32,.577,.22],[-.9,.45,.58,.34],[-.67,.43,.55,.379],[-.24,.52,.52,.46],
       [.28,.52,.52,.46],[.68,.43,.56,.39],[.88,.412,.56,.302],[.992,.21,.536,.129]];
    loft('z',profiles.map(([u,f,y,h])=>[u*L,0,.13+level*y,W*f,level*h*.84]),carbon,24,.55);
    const shoulder=bus?.233:cargo?.22:.178;
    const upper=sedan?
      [[-.982,.31,-.064,.075],[-.8,.51,-.008,.134],[-.4,.69,.008,.158],
        [.05,.73,.02,.162],[.55,.635,-.024,.123],[.822,.503,-.125,.117],[.973,.18,-.21,.045]]:
      [[-.976,.36,-.036,.102],[-.89,.63,0,shoulder],[-.62,girth,.008,shoulder],
        [-.25,girth+.028,.003,shoulder],[.36,girth+.025,0,shoulder],[.7,girth,-.02,shoulder],
        [.884,girth*.835,-.062,shoulder*.91],[.976,.258,-.115,.075]];
    loft('z',upper.map(([u,f,dy,h])=>[u*L,0,level-.113+dy,W*f,h]),paint,28,patrol?.436:.62);
    landingGear();
    for(const s of sides){
      for(const [j,u] of fanRows.entries()){
        const x=s*(W-spinRadius-.012),z=L*u;
        const base=wing+(patrol&&u<0?.122:0);
        const attach=x-s*spinRadius*.935;
        for(const d of sides){
          const a=[s*.27*W,base+.073,z+d*.52*spinRadius],b=[attach,base,z+d*.28*spinRadius];
          beam(a,b,.103,trim,8);beam(mix(a,b,.34),mix(a,b,.58),.108,brass,8);
        }
        propeller([x,base,z],spinRadius,'y',(j%2?1:-1)*s*(bus?12:19),bus?8:9);
        const marker=[x+s*spinRadius*.963,base,z];
        box(marker,[.03,.024,.153],s===1?red:sea);
      }
      // A single curved sill unifies the body over the outboard pylons.
      const rail=upper.map(([u,f,dy])=>[s*(f*W+.004),level-.103+dy,u*L]);
      line(rail,.023,trim);
      line(rail.slice(1,-1).map(([x,y,z])=>[x+s*.013,y+.012,z]),.011,stripe);
      const rear=[s*W*.294,level-.17,-L*.968];
      const lens=[[s*.09*W,level-.148,-.964*L],rear,[s*.555*W,level-.107,-.893*L]];
      line(lens,.055,shadow,8);
      line(lens.map(([x,y,z])=>[x,y+.01,z-.039]),.024,red,8);
      const front=upper.slice(-3).map(([u,f,dy])=>[s*(W*f+.009),level-.092+dy,u*L]);
      line(front,.042,shadow,8);
      line(front.map(([x,y,z])=>[x+s*.016,y+.014,z+.017]),.023,lamp,8);
      for(let j=0;j<4;j++){
        const x=s*(W*(girth+.025)-.01);
        box([x,level-.158,(j-1.5)*.067],[.052,.08,.037],shadow,[.36,0,0]);
      }
      // Dorsal thrust outlets use stationary ceramic vanes behind blue glass.
      const r=bus?.146:.107,x=s*W*.209,y=level*.554;
      rod([x,y,-L*.84],[x,y,-L*.971],r*1.23,trim,16,r);
      ring([x,y,-L*.974],[0,0,1],r*.905,r*.103,bright,16,5);
      rod([x,y,-L*.972],[x,y,-L*.976],r*.725,sea,12);
      if(patrol||sedan){
        const h=patrol?.79:.34;
        tailFin(s,s*W*.414,level-.098,-L*.866,h,L*.49,patrol?ivory:paint);
      }
    }
    const deck=level+(sedan?.015:bus?.096:cargo?.091:.065);
    const back=bus?-.842:cargo?.154:sedan?-.476:patrol?-.28:-.616;
    const nose=bus?.838:cargo?.842:sedan?.523:patrol?.651:.715;
    const top=cabin(deck,L*back,L*nose,W*girth*.941,crown,bus?8:taxi?3:2,
      patrol?carbon:sedan?hull:ivory,sedan?.73:bus?.50:patrol?.84:.472,true);
    if(taxi||bus){
      const k=bus?1.24:.84;
      const y=top+.102+.10*k,z=L*(taxi?.136:.593);
      pressing(0,y-.111*k,z,.73*k,.072,.237,carbon);
      routeSign(y,z,k);
      for(const s of sides){
        if(taxi)for(let j=0;j<12;j++){
          box([s*W*(girth+.028),level-.07+(j%2)*.044,(j-5.5)*.061],[.022,.044,.061],j%4<2?ivory:shadow);
        }
        if(bus){
          for(let j=0;j<6;j++){
            const dz=(j-2.7)*1.02;
            box([s*W*.657,deck+.48,dz],[.05,.34,.43],tint);
            box([s*W*.676,deck+.53,dz],[.038,.047,.212],sea);
          }
          for(const j of [-.69,.525]){
            const x=s*W*girth*.956;
            box([x,deck+.383,L*j],[.115,1.49,.77],ivory);
            for(const d of sides)box([x+s*.065,deck+.597,L*j+d*.172],[.027,.80,.269],tint);
            box([x+s*.06,deck-.263,L*j],[.08,.074,.70],gold);
          }
        }
      }
      if(bus)for(let j=0;j<3;j++){
        const z=L*(j*.365-.47);
        pressing(0,top+.077,z,W*1.17,.16,1.33,trim);
        for(let i=0;i<8;i++)box([0,top+.167,z+(i-3.5)*.131],[W*.98,.032,.069],carbon);
      }
    }else if(cargo){
      const mid=-L*.369,depth=L*.98;
      pressing(0,deck+.578,mid,W*1.41,1.267,depth,ivory,.13,20);
      pressing(0,deck+1.179,mid,W*1.384,.102,depth*.96,trim);
      for(const s of sides){
        const x=s*W*.708;
        box([x,deck+.577,mid],[.042,.912,depth*.86],paint);
        for(let j=0;j<8;j++){
          const z=mid+(j-3.5)*depth*.109;
          box([x+s*.032,deck+.583,z],[.053,.844,.062],trim);
          box([x+s*.064,deck+.232,z],[.015,.084,.067],gold);
        }
        box([x+s*.045,deck+.85,mid],[.055,.126,depth*.841],ivory);
        const door=-L*.871;
        box([s*.425,deck+.552,door],[.81,1.078,.086],carbon);
        box([s*.425,deck+.552,door-.05],[.725,.984,.043],paint);
        beam([s*.189,deck+.132,door-.088],[s*.189,deck+.982,door-.088],.027,bright);
        for(let j=0;j<4;j++)box([s*(.25+j*.14),deck+.42,door-.077],[.072,.162,.024],safety,[0,0,s*.392]);
      }
    }else if(patrol){
      pressing(0,top+.081,.32,1.27,.14,.245,shadow);
      for(const s of sides){
        box([s*.32,top+.14,.313],[.535,.087,.202],s>0?blue:red);
        for(let j=0;j<3;j++)box([s*W*.674,level-.037,-.515+j*.17],[.065,.228,.076],ivory,[.35,0,0]);
        beam([s*.50,level+.01,-1.03],[s*.48,level+.58,-1.28],.022,trim);
      }
      oval([0,.462,L*.901],[.213,.196,.223],carbon,16,8);
      rod([0,.441,L*.921],[0,.409,L*.982],.152,bright,20,.14);
      rod([0,.409,L*.982],[0,.408,L*.987],.118,lamp,20);
    }else{
      // The executive's panoramic spine flows into a cantilevered foil.
      pressing(0,top+.043,-.232,W*.921,.063,.982,tint);
      for(const s of sides){
        line([[s*.514,level,-1.922],[s*.52,level+.173,-2.116],[s*.62,level+.199,-2.22]],.042,trim);
      }
      loft('x',[[-.88,level+.237,-2.27,.025,.165],[-.63,level+.206,-2.22,.037,.213],
        [0,level+.174,-2.16,.038,.221],[.63,level+.206,-2.22,.037,.213],[.88,level+.237,-2.27,.025,.165]],carbon,12,.65);
    }
  }

  // Hard chines, sheer line and narrow boot stripe follow each station
  // separately. The ferry has two independent keels and a raised bridge.
  function watercraft(){
    const deck=runabout?.67:tug?.96:1.04;
    const sections=[[-.949,.75,0],[-.83,.931,0],[-.55,1,0],[.22,1,0],
      [.56,tug?.945:.84,.05],[.79,tug?.81:.59,.09],[.938,tug?.56:.26,.13],[.984,tug?.20:.046,.19]];
    const B=ferry?.824:W*(tug?.845:.956);
    for(const cx of ferry?[-1.22,1.22]:[0]){
      for(const s of sides){
        const spans=sections.map(([u,f,rise])=>{
          const x=s*B*f,h=deck+rise,z=u*L;
          return [[cx,-.08,z],[cx+.79*x,.018,z],[cx+.91*x,.21*h,z],
            [cx+.947*x,.31*h,z],[cx+x,h-.119,z],[cx+.976*x,h,z],[cx,h,z]];
        });
        const colors=[carbon,hull,safety,paint,ivory,runabout?teak:trim];
        for(let i=1;i<spans.length;i++){
          const a=spans[i-1],b=spans[i];
          colors.forEach((c,j)=>quad(a[j],a[j+1],b[j+1],b[j],c));
        }
        for(const a of [spans[0],spans[spans.length-1]])
          colors.forEach((c,j)=>tri(a[j],a[j+1],mix(a[0],a[6],.47),c));
        line(spans.map(a=>a[4]),.041,tug?rubber:bright,8);
        line(spans.map(a=>a[5]),.021,bright);
        const rail=spans.slice(runabout?3:1,-1).map(a=>a[5]);
        for(const p of rail)beam(p,[p[0],p[1]+.31,p[2]],.018,bright);
        line(rail.map(([x,y,z])=>[x,y+.31,z]),.021,bright);
        for(let i=0;i<4;i++){
          const z=(i*.197-.46)*L;
          const p=[cx+s*B,deck*.59,z];
          rod([cx+s*B*.9,p[1],z],p,.095,tint,16);
          ring(p,[1,0,0],.097,.017,bright,16,5);
        }
        const lampX=cx+s*.76*B;
        pressing(lampX,deck+.102,.53*L,.162,.116,.22,carbon);
        pressing(lampX,deck+.17,.53*L,.132,.065,.201,s>0?red:sea);
      }
    }
    const r=runabout?.194:tug?.268:.286;
    for(const x of tug?[0]:ferry?[-1.22,1.22]:[-.425,.425]){
      beam([x,r-.069,-.79*L],[x,r-.069,-L+.099],.10,trim);
      propeller([x,r-.069,-L+.099],r,'z',x<0?-17:17,6);
    }
    if(runabout){
      // Teak caulking, two leather buckets and an open-backed spray screen.
      for(let j=-7;j<=7;j++)box([j*.102,deck+.002,-.57],[.011,.007,3.54],hull);
      pressing(0,.957,-1.62,1.60,.55,.49,leather);
      pressing(0,.821,-1.195,1.59,.281,.52,ivory);
      pressing(0,.918,.688,1.631,.523,.473,paint);
      for(const s of sides){
        chair(s*.421,.688,-.24,1.31,leather);
        instruments(s*.405,1.23,.54,1.04);
        const pts=[[s*.94,.68,-.96],[s*.89,1.66,-1.235],[s*.701,1.844,-1.299],[0,1.871,-1.335]];
        line(pts,.053,bright,8);
        beam(pts[1],[s*.865,.70,-1.611],.038,bright);
        beam(pts[2],pts[3],.057,lamp);
        const a=[[0,1.128,.946],[s*.64,1.123,.849],[s*.869,1.03,.582],[s*.905,.836,-.32]];
        const b=[[0,1.58,.65],[s*.6,1.543,.55],[s*.831,1.419,.28],[s*.894,.899,-.43]];
        for(let j=1;j<4;j++)quad(a[j-1],a[j],b[j],b[j-1],j===2?glazing:glass);
        line(b,.024,bright);line(a,.028,carbon);
        line([[s*.84,.688,-.91],a[3],a[2],[s*.848,.728,.735]],.037,ivory);
        for(let j=0;j<7;j++)box([s*.327,.739,-1.982-j*.078],[.52,.118,.043],trim,[.31,0,0]);
      }
      beam([-.41,1.176,.58],[-.41,1.226,.202],.041,trim);
      ring([-.41,1.226,.202],[0,0,1],.17,.019,leather,20,6);
      for(let j=0;j<3;j++)
        beam([-.41,1.226,.202],[-.41+.17*Math.sin(j*tau/3),1.226+.17*Math.cos(j*tau/3),.202],.016,bright);
      return;
    }
    const base=ferry?1.193:deck;
    if(ferry)pressing(0,1.054,0,4.03,.279,10.72,ivory,.21,24);
    const y=base+(tug?.69:.58),back=tug?-.71:-4.21,nose=tug?2.16:4.29,w=tug?1.02:1.685;
    pressing(0,(base+y)*.5,(back+nose)/2,2*w,y-base+.047,nose-back,ivory);
    const roof=cabin(y,back,nose,w,tug?1.03:1.248,tug?3:9,ivory,.327,tug);
    const high=ferry?cabin(roof+.079,.16,3.38,1.242,1.091,4,ivory,.421,true):roof;
    const mastZ=tug?.127:.74;
    beam([0,high,mastZ],[0,high+.921,mastZ],.061,trim);
    for(const s of sides){
      beam([s*.506,high,mastZ-.213],[0,high+.605,mastZ],.038,bright);
      beam([s*.68,high,mastZ],[s*.722,high+.664,mastZ],.014,carbon);
      oval([s*.722,high+.664,mastZ],[.036,.05,.036],s>0?red:sea,10,5);
      const x=s*(w+.031),z=tug?.495:2.55;
      ring([x,y-.269,z],[1,0,0],.195,.049,safety,20,7);
      for(const a of sides){
        box([x,y-.269+a*.197,z],[.105,.107,.068],ivory);
        box([x,y-.269,z+a*.197],[.105,.068,.107],ivory);
      }
      rod([s*.56,high, nose-.63],[s*.56,high+.12,nose-.31],.083,trim,12);
      rod([s*.56,high+.12,nose-.31],[s*.56,high+.12,nose-.29],.065,lamp,12);
      if(tug){
        for(let i=0;i<5;i++){
          const z=-2.487+i*1.082;
          ring([s*1.389,.658,z],[1,0,0],.239,.078,rubber,18,7);
          for(const d of sides)beam([s*1.389,.84,z+d*.15],[s*1.201,1.026,z+d*.18],.021,brass);
        }
        const x=s*.834;
        line([[x,base,-1.119],[x,2.733,-1.18],[x,3.086,-1.414]],.16,carbon,14);
        for(let j=0;j<3;j++)ring([x,2.27+j*.126,-1.16],[0,1,0],.159,.022,safety,14,6);
        box([s*.474,base+.315,-2.337],[.124,.635,.48],paint);
        beam([s*.605,base,-3.22],[s*.605,base+.46,-3.22],.101,trim,12);
        beam([s*.605,base+.41,-3.22],[s*.605,base+.488,-3.22],.157,bright,12);
      }else{
        const x=s*1.792;
        for(let j=0;j<9;j++)beam([x,base,j*1.142-4.609],[x,base+.66,j*1.142-4.609],.029,bright);
        for(const h of [.311,.66])beam([x,base+h,-4.609],[x,base+h,4.527],.026,bright);
        for(let j=0;j<6;j++){
          const z=-3.37+j*.57;
          box([s*.669,roof+.081,z],[1.245,.054,.525],tint);
          for(let k=0;k<4;k++)box([s*(.211+k*.304),roof+.108,z],[.014,.009,.505],glazing);
        }
        box([s*.568,base+.796,-4.257],[1.038,1.53,.125],paint);
        box([s*.568,base+1.037,-4.338],[.846,.786,.06],glass);
        box([s*.568,base+.571,-4.335],[.854,.063,.071],gold);
      }
    }
    if(tug){
      beam([-.56,1.401,-2.337],[.56,1.401,-2.337],.22,trim,18);
      for(let i=-5;i<=5;i++)ring([i*.073,1.401,-2.337],[1,0,0],.233,.038,brass,16,6);
    }else routeSign(high+.182,2.54,1.099);
    pivot([0,high+.916,mastZ],'y',1.72);
    pressing(0,high+.916,mastZ,1.179,.122,.16,ivory);
    box([0,high+.928,mastZ+.081],[1.062,.037,.023],gold);
    group('frame');
  }
  if(runabout||tug||ferry)watercraft();else airframe();
  return turns;
}
