// The courier's seated lower body. In the riding pose the inside of the knee
// compresses much more than the outside; the two contours are drawn separately.
function buildCigaleRider(m) {
  const {mat,group,loft,tube,rod,box,quad}=m;
  const cloth=mat('#303749',.78,0,0,'fabric'), seat=mat('#252c39',.8,0,0,'fabric');
  const gusset=mat('#1d2430',.77,0,0,'fabric'), trim=mat('#485264',.71,0,0,'fabric');
  const webbing=mat('#242933',.89,0,0,'fabric'), leather=mat('#2e323c',.48,0,0,'leather');
  const pad=mat('#20232d',.51,0,0,'leather'), sole=mat('#191d23',.8,0,0,'rubber');
  const thread=mat('#8d8e87',.8,0,0,'fabric'), pull=mat('#e17533',.72,0,0,'fabric');
  const alloy=mat('#82868a',.32,.79,0,'brushed'), gunmetal=mat('#424653',.37,.57,0,'brushed');
  const reflector=mat('#80d5d3',.26,.26,.33,'glass');
  const row=(steps,fn)=>Array.from({length:steps+1},(_,i)=>fn(i/steps));
  const pi=Math.PI;
  // Closed waist beneath the jacket hem and a flattened saddle contact.
  group('rider');
  loft('y',[
    [1.013,0,-.239,.138,.103],[.986,0,-.244,.154,.112],
    [.968,0,-.247,.164,.117],[.948,0,-.254,.173,.129],
    [.915,0,-.264,.186,.143],[.886,0,-.272,.187,.141],
    [.856,0,-.272,.177,.129],[.831,0,-.267,.155,.107],
    [.814,0,-.262,.118,.081],
  ],cloth,28,.92);
  loft('y',[
    [.985,0,-.245,.155,.115],[.981,0,-.245,.16,.117],
    [.953,0,-.252,.176,.13],[.949,0,-.253,.175,.129],
  ],webbing,28,.9,false);
  // Rear yoke, belt keepers, and a short centre-back fell seam.
  tube([[0,.95,-.384],[0,.917,-.409],[0,.886,-.415],[0,.855,-.402]],.0027,seat,6);
  for(const side of [-1,1]) {
    const x=n=>n*side;
    tube([[0,.917,-.409],[x(.056),.924,-.401],[x(.104),.933,-.375],
      [x(.149),.947,-.326],[x(.175),.950,-.267]],.0028,seat,6);
    box([x(.082),.969,-.363],[.024,.042,.012],cloth,[.43,-.39*side,0]);
    box([x(.162),.968,-.288],[.013,.044,.023],cloth,[0,0,.36*side]);
  }
  // Centre X, top/front YZ, underside/back YZ, half width. Along the calf
  // these sections become almost horizontal and continue into the boot.
  const cut=[
    [.076,.964,-.326,.850,-.326,.062],
    [.098,.968,-.285,.833,-.284,.076],
    [.130,.969,-.243,.811,-.240,.084],
    [.161,.964,-.201,.793,-.199,.089],
    [.190,.954,-.155,.774,-.162,.091],
    [.214,.944,-.114,.757,-.131,.086],
    [.231,.932,-.079,.746,-.106,.082],
    [.244,.919,-.045,.733,-.086,.078],
    [.253,.908,-.010,.724,-.069,.074],
    [.258,.896, .025,.717,-.056,.072],
    [.262,.887, .058,.711,-.048,.072],
    [.264,.876, .091,.705,-.044,.073],
    [.265,.856, .124,.701,-.042,.073],
    [.266,.827, .143,.696,-.041,.071],
    [.267,.794, .146,.691,-.044,.069],
    [.267,.763, .134,.686,-.051,.068],
    [.267,.729, .108,.681,-.066,.066],
    [.267,.701, .080,.673,-.086,.066],
    [.265,.674, .055,.655,-.115,.069],
    [.264,.642, .026,.632,-.145,.069],
    [.261,.608,-.009,.600,-.173,.066],
    [.258,.577,-.046,.571,-.199,.062],
    [.255,.546,-.083,.538,-.225,.059],
    [.250,.519,-.120,.512,-.247,.056],
    [.246,.495,-.147,.486,-.259,.053],
  ];
  const delta=(a,b)=>a.map((n,i)=>n-b[i]);
  // Sample the cloth and its overlaid panels as grids. Smooth adjacent faces
  // using a centred difference; mirror the winding on the other side.
  function drape(sign,w,h,point,dye,closed=false) {
    const grid=row(h,v=>row(w,u=>point(u,v)));
    const normals=grid.map((r,j)=>r.map((p,i)=>{
      const [a,b,c]=delta(r[i+1]||(closed?r[1]:p),r[i-1]||(closed?r[w-1]:p));
      const [x,y,z]=delta((grid[j+1]||r)[i],(grid[j-1]||r)[i]);
      const n=[b*z-c*y,c*x-a*z,a*y-b*x],len=Math.hypot(...n);
      return n.map(q=>sign*q/len);
    }));
    for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
      const l=sign>0?i:i+1,r=sign>0?i+1:i;
      const strip=data=>[data[j][l],data[j][r],data[j+1][r],data[j+1][l]];
      quad(...strip(grid),dye((i+.5)/w,(j+.5)/h),strip(normals));
    }
  }
  for(const side of [-1,1]) {
    group(side>0?'legL':'legR');
    // Localised diagonal folds. A valley and its rolled lip share one curve,
    // strongest at the compressed back of the knee and the top of the boot.
    function fit(t,a,lift=0) {
      const i=Math.min(Math.floor(t),cut.length-2);
      const [x,fy,fz,by,bz,r]=cut[i].map((k,j)=>k+(cut[i+1][j]-k)*(t-i));
      const sn=Math.sin(a),cs=Math.cos(a);
      function pinch(mid,angle,slope,breadth) {
        const d=a-angle,q=(t-mid-slope*Math.sin(d))/breadth;
        return (Math.exp(-q*q)-.65*Math.exp(-(q+.98)*(q+.98)))*Math.exp((Math.cos(d)-1)*3.4);
      }
      const fold=.005*pinch(3.9,1.16,-1.2,.47)+.005*pinch(7.7,.48,1.26,.54)
        +.006*pinch(9.3,.26,-1.3,.53)+.004*pinch(11,-.66,.94,.6)
        +.005*pinch(15.9,-.38,.68,.52)+.005*pinch(17.5,-.42,-.87,.56)
        +.005*pinch(19.6,.43,1.1,.52)+.006*pinch(20.9,.19,-.84,.46)
        +.006*pinch(21.8,-.58,.92,.44);
      const d=lift+fold;
      const f=.5+sn*(.5+d/Math.hypot(fy-by,fz-bz));
      return [side*(x+(r+d)*cs),by+f*(fy-by),bz+f*(fz-bz)];
    }
    drape(side,20,40,(u,v)=>fit(24*v,u*pi*2),
      (u,v)=>u>.48&&u<.82&&v<.78?seat:cloth,true);

    // Long reinforced side seams, knee gusset, and a moulded leather knee
    // panel with a shaped rim. All follow the underlying pattern.
    const seam=t=>-.31+.28*Math.cos(.47*t);
    tube(row(27,u=>fit(2.6+19*u,seam(2.6+19*u),.0018)),.0025,gusset,5);
    tube(row(24,u=>fit(6.5+15*u,seam(6.5+15*u)+.064,.0022)),.001,trim,4);
    const knee=(u,v)=>{
      const edge=Math.min(u,1-u,v,1-v),sideCut=(2*u-1)**2;
      const a=.09+2.8*u+.28*(.5-u)*(2*v-1)**4;
      return fit(9.1+.91*sideCut+v*(7.7-1.72*sideCut),a,
        -.001+.006*Math.min(1,edge*15)+.004*Math.sin(pi*u)*Math.sin(pi*v));
    };
    drape(side,14,12,knee,(u,v)=>Math.min(u,1-u,v,1-v)<.08?gusset:leather);
    tube(row(15,u=>knee(.09,.09+.82*u)),.0014,trim,5);
    // Accordion stretch panel above the patella.
    for(let i=0;i<4;i++) {
      tube(row(9,u=>fit(7.25+.46*i+.37*(2*u-1)**2,.54+2*u,.001-.006*(2*u-1)**6)),
        .0034,seat,5);
    }

    // Two cargo pockets cut on the bias with a softly rounded bellows, flap
    // and metal snaps. Bright binding is limited to the visible left pocket.
    const pocket=(u,v)=>{
      const t=2.38+4.04*v+.12*(2*u-1)**2*(1-2*v);
      const a=-.63+1.34*u-.13*v+.08*(1-2*u)*(2*v-1)**4;
      const edge=Math.min(u,1-u,v,1-v);
      const raised=.019*Math.min(1,edge*12)+.003*Math.sin(v*pi)-.001;
      return fit(t,a,raised);
    };
    drape(side,10,12,pocket,(u,v)=>Math.min(u,1-u,v,1-v)<.08?gusset:seat);
    const flap=(u,v)=>fit(2.36+4.09*v,.28+.45*u-.09*v-.12*(1-u)*Math.sin(pi*v),
      .023-.016*u**3-.012*(2*v-1)**6);
    drape(side,5,12,flap,(u,v)=>u<.17?gusset:cloth);
    tube(row(14,v=>flap(.14,v)),.0011,trim,5);
    for(const v of [.18,.79]) {
      const p=flap(.34,v);
      rod(p,[p[0]+side*.004,p[1]+.002,p[2]],.005,gunmetal,8);
    }
    tube(row(10,u=>pocket(.13,.14+.72*u)),.0013,trim,5);
    // The bag's suspension tape passes through the waistband keeper and
    // turns across the hip. Let the ends disappear under the two layers.
    const tape=[
      [.151,.982,-.287,.19],[.166,.973,-.283,.21],[.177,.954,-.279,.24],
      [.186,.944,-.268,.40],[.203,.936,-.251,.55],[.222,.923,-.232,.56],
      [.238,.912,-.219,.56],[.247,.902,-.208,.56],
    ];
    const strap=(u,v)=>{
      const [x,y,z,k]=tape[Math.round(v*(tape.length-1))],w=(.5-u)*.028;
      return [side*(x+k*w-.002*(2*u-1)**2),y+.42*w,z+.73*w];
    };
    drape(side,4,tape.length-1,strap,(u,v)=>v<.3?pad:webbing);
    tube(row(tape.length-1,v=>strap(.82,v)),.0012,trim,5);
    if(side>0) {
      // A narrow belt wraps the thigh beside the bag. Twin keeper bands.
      drape(side,20,4,(u,v)=>fit(6.52+.66*v+.1*Math.sin(u*2*pi),u*2*pi,.003),
        (u,v)=>v<.26?pull:webbing,true);
      const buckle=fit(6.9,.04,.005);
      box(buckle,[.013,.046,.021],gunmetal,[.23,.16,.03]);
      box([buckle[0]+.007,buckle[1],buckle[2]],[.004,.024,.012],webbing,[.23,.16,.03]);
      for(const v of [.45,.52]) tube(row(3,u=>pocket(.22+.19*u,v)),.0021,reflector,5);
    }

    // Boots. The sole meets the peg at y=.382, with separate heel, midsole,
    // toe spring, flex bellows and a swept cuff fitted over the lower leg.
    const x=.246*side;
    const at=(dx,y,z)=>[x+side*dx,y,z];
    const tread=[
      [-.324,.405,.038,.011],[-.318,.396,.049,.018],[-.293,.394,.056,.019],
      [-.259,.396,.057,.017],[-.23,.398,.053,.016],[-.193,.396,.055,.017],
      [-.152,.389,.061,.021],[-.096,.385,.064,.021],[-.064,.387,.057,.02],
      [-.046,.392,.039,.016],[-.044,.397,.019,.007],
    ];
    loft('z',tread.map(([z,y,r,h])=>[z,x,y,r,h]),sole,14,.57);
    for(const [z,y,w] of [[-.306,.375,.088],[-.285,.373,.099],[-.265,.375,.099],
        [-.153,.365,.106],[-.133,.362,.112],[-.113,.361,.114],[-.093,.361,.108],[-.073,.363,.091]]) {
      box([x,y,z],[w,.009,.014],sole,[0,.16*side,0]);
    }
    tube(tread.map(([z,y,r,h])=>at(.947*r,y+.56*h,z)),.0035,leather,6);
    loft('y',[
      [.503,x+.003*side,-.203,.054,.074],[.489,x+.004*side,-.216,.058,.078],
      [.47,x+.002*side,-.227,.055,.082],[.453,x,-.211,.057,.103],
      [.434,x,-.191,.059,.127],[.416,x,-.184,.06,.137],
      [.402,x,-.179,.059,.136],[.393,x,-.162,.051,.107],
    ],leather,16,.75);
    // Reinforced toe cap and heel counter.
    loft('z',[
      [-.139,x,.412,.061,.023],[-.119,x,.415,.065,.027],[-.094,x,.411,.064,.025],
      [-.066,x,.407,.057,.023],[-.047,x,.402,.043,.018],[-.041,x,.398,.024,.013],
    ],pad,14,.74);
    loft('y',[
      [.472,x,-.285,.039,.022],[.463,x,-.284,.052,.029],
      [.441,x,-.283,.059,.039],[.409,x,-.283,.058,.041],[.403,x,-.281,.056,.039],
    ],pad,14,.77);
    // The cuff follows an oblique section through the shin. Its inner lip
    // turns under the trousers; the last ring overlaps the ankle counter.
    const shaft=(a,v,lift=0)=>{
      const t=21.2+2.8*v+1.46*Math.sin(a)*(1-v);
      const rise=.011+.004*Math.sin(v*pi)-.015*Math.max(0,1-v*12);
      const q=fit(t,a,rise+lift);
      q[2]+=(.012*Math.sin(a)-.017)*v*v;
      return q;
    };
    drape(side,20,10,(u,v)=>shaft(2*pi*u,v),(u,v)=>v<.23?pad:leather,true);
    drape(side,20,2,(u,v)=>shaft(2*pi*u,.45+.24*v,.0035),()=>webbing,true);
    tube(row(7,u=>shaft(.08,u,.0018)),.0024,trim,5);
    const clasp=shaft(.04,.565,.005);
    box(clasp,[.009,.034,.029],alloy,[-.73,0,0]);
    box([clasp[0]+side*.005,clasp[1],clasp[2]],[.005,.023,.017],pad,[-.73,0,0]);
    drape(side,4,2,(u,v)=>shaft(.14+u*.38,.105+.087*v,.0017),()=>reflector);
    // Ankle disc, recessed fastener and heel pull tab.
    rod(at(.051,.465,-.253),at(.064,.465,-.253),.025,sole,14,.021);
    rod(at(.064,.465,-.253),at(.067,.465,-.253),.013,gunmetal,12);
    rod(at(.067,.465,-.253),at(.068,.465,-.253),.005,alloy,6);
    tube([at(0,.451,-.319),at(0,.47,-.32),at(0,.48,-.312),at(0,.472,-.302)],
      .0045,webbing,6);
    // Flex ridges sit across the instep, tapering into both sides.
    for(const [y,z] of [[.438,-.094],[.448,-.103],[.458,-.124],[.469,-.138]]) {
      tube([at(-.04,y,z-.024),at(-.026,y,z-.005),at(0,y,z+.0025),
        at(.026,y,z-.005),at(.04,y,z-.024)],.004,webbing,5);
    }
    tube([at(.053,.433,-.292),at(.059,.42,-.27),at(.057,.42,-.238)],.0014,thread,5);
  }
  group('frame');
}
