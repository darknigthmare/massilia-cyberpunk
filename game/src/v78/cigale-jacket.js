/* La Cigale · waxed cotton courier jacket. Coordinates in the bike's rest frame.
   Trim, pockets and prints follow the cut of the garment, including its folds. */
function buildCigaleJacket(m) {
  const {mat,group,loft,tube,oval,box,tri,quad}=m;
  const {PI,sin,cos,pow,abs,sign}=Math,TAU=2*PI;
  const fabric=hex=>mat(hex,.68,.015,0,'fabric');
  const saffron=fabric('#f34a0e'),tangerine=fabric('#ff6116'),ochre=fabric('#c3390f'),
    rust=fabric('#a53112'),burnt=fabric('#74301e'),ink=fabric('#222936'),knit=fabric('#303039'),
    leather=mat('#282733',.62,.04,0,'leather'),reinforced=mat('#38404b',.53,.08,0,'leather'),
    black=mat('#171d27',.49,.08,0,'rubber'),kevlar=mat('#33383f',.48,.20,0,'carbon'),
    silver=mat('#a0aaa9',.36,.78,0,'brushed'),brass=mat('#de9650',.35,.69,0,'brushed'),
    cream=mat('#f7e5c6',.46,.12,.08,'fabric'),stitch=fabric('#fc9d53'),
    aqua=mat('#35f4ef',.29,.17,1.82,'glass'),ice=mat('#b7fff5',.28,.28,.85,'glass');
  const sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function unit(v){const r=Math.hypot(...v)||1;return v.map(x=>x/r);}
  const spow=(x,n)=>sign(x)*pow(abs(x),n);
  const path=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
  const mix=(a,b,t)=>a+(b-a)*t;
  function sample(rows,k){
    k=Math.max(0,Math.min(k,rows.length-1));
    const i=Math.min(rows.length-2,Math.floor(k)),v=k-i;
    return rows[i].map((a,j)=>mix(a,rows[i+1][j],v));
  }
  // Smooth normal joins at closed seams. Each panel has its own normal field,
  // so a raised pocket keeps a defined, folded edge against the softer cloth.
  function cloth(fn,cols,rows,material,reverse=false,wrap=false){
    const grid=path(rows,v=>path(cols,u=>fn(u,v)));
    const normals=grid.map((row,j)=>row.map((p,i)=>{
      const a=row[i?i-1:wrap?cols-1:0],b=row[i<cols?i+1:wrap?1:cols];
      const c=grid[Math.max(j-1,0)][i],d=grid[Math.min(j+1,rows)][i];
      return unit(cross(reverse?sub(a,b):sub(b,a),sub(d,c)));
    }));
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i+1],d=grid[j+1][i];
      const A=normals[j][i],B=normals[j][i+1],C=normals[j+1][i+1],D=normals[j+1][i];
      const dye=typeof material==='function'?material((i+.5)/cols,(j+.5)/rows):material;
      if(reverse){tri(a,c,b,dye,[A,C,B]);tri(a,d,c,dye,[A,D,C]);}
      else{tri(a,b,c,dye,[A,B,C]);tri(a,c,d,dye,[A,C,D]);}
    }
  }
  group('chest');
  // The back bows out from the waist and flattens across the shoulder blades.
  // Tight changes of section near the waist form compression creases.
  const jacket=[
    [.988,-.239,.162,.122],[1.002,-.235,.166,.123],[1.024,-.230,.164,.121],
    [1.030,-.229,.174,.130],[1.044,-.225,.181,.137],[1.058,-.221,.178,.133],
    [1.067,-.216,.161,.125],[1.075,-.214,.164,.126],[1.091,-.207,.172,.137],
    [1.099,-.202,.163,.129],[1.112,-.195,.158,.126],[1.133,-.186,.154,.121],
    [1.156,-.173,.157,.125],[1.174,-.166,.160,.129],[1.196,-.155,.164,.137],
    [1.228,-.142,.172,.147],[1.261,-.131,.179,.153],[1.292,-.120,.184,.149],
    [1.320,-.108,.192,.142],[1.346,-.099,.198,.133],[1.368,-.090,.193,.120],
    [1.388,-.078,.173,.104],[1.403,-.071,.143,.091],[1.416,-.062,.109,.079],
    [1.426,-.055,.075,.067],[1.431,-.054,.049,.048]
  ];
  function body(k,a,lift=0){
    let [y,z,w,d]=sample(jacket,k);
    const t=sin(a),c=cos(a),side=t*t;
    const slack=Math.exp(-((k-7)**2)/26),chest=Math.exp(-((k-16)**2)/5);
    const drag=Math.exp(-((k-17)**2)/25);
    y+=slack*(.017*sin(2*a+.7)+.007*sin(5*a-1))+.011*drag*t*c;
    y+=.012*Math.max(c,0)*Math.exp(-((k-2)**2)/6);
    const flanks=.5+.5*t*t;
    const tuck=Math.exp(-((k-12)**2)/15)*flanks;
    const fold=.008*tuck*(cos(5*a+1.44*k)+.52*sin(4*a-2.1*k))+slack*(.005*sin(7*a+k*.38)+.004*cos(11*a-k*.17))+
      drag*(.004*sin(5*a+k*.6)+.005*sin(10*a-k*.47)*side);
    const shape=.91-.12*drag;
    const front=chest*Math.max(0,c)*(.012-.017*Math.exp(-30*t*t));
    return [spow(t,shape)*(w+fold+lift),y,z+spow(c,shape)*(d+fold+lift)+front];
  }
  cloth((u,v)=>body(25*v,u*TAU),40,25,(u,v)=>v<.08?knit:v<.12?rust:v<.24?ochre:saffron,false,true);
  // Rib-knit hem and floating drawcord keeper.
  for(const k of [.15,1.82,3.35])tube(path(34,u=>body(k,u*TAU,.001)),.0024,k<2?black:rust,4,false);
  function quadRib(a){
    quad(body(.2,a-.013,.002),body(.2,a+.013,.002),body(1.82,a+.013,.002),body(1.82,a-.013,.002),black);
  }
  for(let i=0;i<40;i++)quadRib(TAU*i/40);
  // Inverted storm flap across the spine with reinforced ends. Its tip
  // follows the upper back instead of cutting straight through the fabric.
  const flap=(u,v,extra=0)=>{
    const k=15.84+1.25*abs(2*u-1)+.64*v;
    return body(k,PI+(u-.5)*1.45,.003+extra+.005*(1-v));
  };
  cloth(flap,22,3,(u,v)=>v<.25?burnt:ochre);
  tube(path(22,u=>flap(u,.02,.0005)),.0018,rust,4,false);
  for(const u of [.02,.89]){
    cloth((a,b)=>flap(u+a*.092,.3+b*.3,.0018),4,1,cream);
  }
  for(let i=0;i<34;i++){
    const u=.13+.74*i/34;
    quad(flap(u,.47,.001),flap(u+.012,.47,.001),flap(u+.012,.54,.001),flap(u,.54,.001),stitch);
  }
  for(const s of [-1,1]){
    // Continuous side gusset, angled zip pockets and bartacks.
    const hip=v=>1.53+.16*sin(v*PI)-.10*v;
    cloth((u,v)=>body(4+11*v,s*(hip(v)+(.5-u)*(.24+.35*v)),v>.8?.0055:.002),6,11,
      (u,v)=>v>.83?ink:u<.25?rust:ochre,s>0);
    const pocket=(v,a=0,lift=.007)=>body(5.15+7*v,s*(.68+v*.46+a),lift);
    cloth((u,v)=>pocket(v,.16*(u-.5),.006),3,13,leather,s<0);
    tube(path(9,v=>pocket(v)),.0025,silver,4,false);
    tube(path(9,v=>pocket(v,-.115,.006)),.0016,stitch,4,false);
    const pull=pocket(.94,0,.013);
    oval(pull,[.006,.01,.007],brass,8,5);
    tube([pull,[pull[0]+s*.006,pull[1]-.032,pull[2]-.013]],.004,black,6);
    // Split back yoke with a recessed luminous running stripe.
    const strap=(v,w=0,lift=.008)=>{
      const [k,angle,width]=sample([[10,1.56,.15],[13,1.86,.19],[15,2.11,.21],
        [16,2.22,.22],[19,2.20,.19],[20,2.19,.20],[21,2.27,.22],[22,2.38,.23],[23,2.42,.23]],v*8);
      return body(k,s*(angle+width*w),lift+.006*Math.max(0,1-3*v));
    };
    cloth((u,v)=>strap(v,u*2-1),5,16,(u,v)=>u<.20||u>.8?black:v<.33?leather:kevlar,s<0);
    for(const edge of [-1,1])tube(path(16,v=>strap(v,edge,.011)),.0032,black,4,false);
    tube(path(9,v=>strap(.368+.404*v,.31,.013)),.0065,black,5,false);
    tube(path(9,v=>strap(.40+.344*v,.31,.020)),.0043,aqua,5);
    for(const at of [.363,.385,.75])tube([strap(at,.09,.017),strap(at,.57,.017)],.0019,ice,4,false);
    for(const v of [.28,.805]){
      const bar=u=>strap(v,u,.014);
      tube([bar(-.8),bar(0),bar(.8)],.0048,reinforced,4,false);
      for(const j of [-.65,.65])oval(bar(j),[.0038,.0038,.0038],silver,5,3);
    }
    // Adjustable buckles sewn into the rear of the waist.
    cloth((u,v)=>body(3.4+1.6*v,s*(1.61+.84*u),.006),7,2,leather,s<0);
    for(const k of [3.45,4.92])tube(path(7,u=>body(k,s*(1.62+.74*u),.01)),.0015,stitch,4,false);
    tube([body(3.23,s*2.27,.012),body(4,s*2.27,.012),body(5.14,s*2.27,.012)],.005,black,7);
    oval(body(4,s*2.05,.012),[.006,.006,.006],brass,6,4);
  }
  // Embroidered cicada. The chevrons and six wing cells are individually cut
  // onto the rounded back rather than put on a floating rectangular plaque.
  function print(x,y,offset=.005){
    const k=19.7+y/24;
    const width=sample(jacket,k)[2];
    return body(k,PI-Math.asin(spow(.001*x/width,1.24)),offset);
  }
  function wing(s,coords,dye,offset){
    const points=coords.map(([x,y])=>print(x*s,y,offset));
    for(let i=1;i<points.length-1;i++)tri(points[0],points[i],points[i+1],dye);
  }
  for(const s of [-1,1]){
    wing(s,[[5,5],[37,24],[66,18],[39,-3],[11,-10]],ink,.006);
    wing(s,[[9,-14],[36,-8],[24,-30],[7,-38]],burnt,.006);
    wing(s,[[7,4],[36,20],[52,17],[23,6]],cream,.0085);
    wing(s,[[8,-1],[52,14],[35,1],[11,-6]],stitch,.0085);
    wing(s,[[12,-16],[29,-12],[21,-25],[9,-32]],cream,.0085);
    tube([print(2*s,10,.007),print(12*s,26,.007)],.0018,ink,5);
  }
  tube([print(0,10,.009),print(0,-11,.009),print(0,-41,.009)],[.005,.0065,.001],black,7);
  tube([print(0,7,.015),print(0,-12,.015)],.0022,aqua,6);
  // Front opening and two independent zipper tracks.
  for(const s of [-1,1]){
    cloth((u,v)=>body(.4+23*v,s*(.016+.075*u),.005),1,22,s>0?rust:ochre,s<0);
    tube(path(23,v=>body(.5+23*v,s*.018,.008)),.003,ink,4,false);
    tube(path(16,v=>body(4+18*v,s*.115,.005)),.0016,stitch,4,false);
  }
  for(let j=2;j<45;j++){
    const k=.5+j*.493;
    quad(body(k,-.025,.011),body(k,.025,.011),body(k+.134,.025,.011),body(k+.134,-.025,.011),j%3?silver:brass);
  }
  const tab=body(21.8,0,.019);
  box(tab,[.013,.019,.007],silver,[-.2,0,0]);
  tube([tab,[.011,tab[1]-.031,tab[2]+.008]],[.004,.006],ink,6);
  // Standing two-ply collar. Lower front opening clears the chin.
  const collar=[
    [1.395,-.069,.113,.096],[1.406,-.062,.120,.103],[1.417,-.056,.115,.097],
    [1.442,-.049,.099,.089],[1.457,-.044,.103,.094],[1.476,-.040,.111,.103],
    [1.482,-.040,.105,.097],[1.480,-.040,.079,.082],[1.472,-.040,.068,.078],
    [1.429,-.055,.058,.062],[1.413,-.059,.067,.065]
  ];
  function neck(k,a,lift=0){
    const [y,z,w,d]=sample(collar,k),front=Math.exp(-a*a/.24);
    return [sin(a)*(w+lift),y-.026*front+.003*sin(a*3),z+cos(a)*(d+lift)+.022*front];
  }
  cloth((u,v)=>neck(v*10,(u-.5)*TAU),28,10,(u,v)=>v>.68?knit:v>.59?black:v<.18?rust:tangerine,false,true);
  for(const k of [1.2,4.9,5.8])tube(path(28,t=>neck(k,TAU*(t-.5),.0015)),k<3?.003:.0018,k<3?leather:rust,4,false);
  for(const s of [-1,1]){
    tube(path(5,t=>neck(1+5*t,.078*s,.003)),.0035,black,4,false);
    for(const k of [2.7,4.8])oval(neck(k,.24*s,.004),[.005,.005,.004],brass,6,3);
  }
  // Across the elbow the cross-section turns from horizontal to vertical.
  // The sleeve remains a single surface from the shoulder cap to the wrist.
  // [lateral, height, advance, width, depth, turn]
  const sleeve=[
    [.157,1.400,-.082,.016,.031,.05],[.166,1.392,-.082,.041,.056,.09],
    [.183,1.373,-.080,.059,.076,.13],[.191,1.349,-.078,.068,.081,.19],
    [.200,1.322,-.074,.070,.079,.22],[.208,1.297,-.069,.069,.078,.23],
    [.216,1.270,-.064,.068,.077,.24],[.223,1.243,-.059,.068,.073,.28],
    [.230,1.215,-.052,.065,.071,.29],[.235,1.202,-.048,.062,.069,.29],
    [.240,1.190,-.044,.066,.073,.31],[.246,1.172,-.039,.067,.070,.32],
    [.250,1.158,-.034,.062,.063,.37],[.255,1.144,-.028,.065,.068,.44],
    [.261,1.126,-.018,.067,.067,.59],[.266,1.109,-.004,.067,.069,.76],
    [.271,1.096,.014,.067,.068,.93],[.276,1.085,.034,.063,.067,1.14],
    [.278,1.079,.052,.061,.064,1.25],[.279,1.075,.068,.065,.067,1.33],
    [.281,1.073,.081,.061,.060,1.37],[.283,1.070,.098,.065,.064,1.39],
    [.285,1.067,.118,.061,.061,1.40],[.287,1.063,.147,.058,.061,1.41],
    [.289,1.058,.165,.057,.056,1.41],[.291,1.056,.179,.051,.052,1.42],
    [.292,1.054,.193,.056,.057,1.43],[.293,1.052,.209,.052,.054,1.43],
    [.295,1.050,.224,.049,.049,1.43],[.295,1.048,.237,.045,.045,1.43],
    [.296,1.045,.251,.040,.041,1.43]
  ];
  for(const s of [1,-1]){
    group(s===1?'armL':'armR');
    function arm(k,a,lift=0){
      const [x,y,z,w,d,t]=sample(sleeve,k);
      const bunch=Math.min(1,k/6,(30-k)/4);
      const flex=Math.exp(-((k-15)**2)/9),cosine=cos(a),sine=sin(a);
      const ridge=.0042*bunch*(sin(5*a-k*.77+s)+.8*sin(4*a+k*.9));
      const fold=.007*bunch*sin(3*a+k*.54)*(.4+.6*cosine*cosine);
      const h=sine*(d+lift+ridge)-.012*flex*Math.max(0,sine)**2;
      return [s*(x+(w+lift+ridge)*cosine),y+sin(t)*h-cos(t)*fold,z+cos(t)*h+sin(t)*fold];
    }
    cloth((u,v)=>arm(v*30,u*TAU),20,30,(u,v)=>{
      const a=u*TAU;
      if(v>.94)return rust;
      if(cos(a)<-.72&&v>.2)return ochre;
      return v<.17?tangerine:v>.80?ochre:saffron;
    },s<0,true);
    const band=(k,width,material,lift=.003)=>{
      cloth((u,v)=>arm(k+width*v,u*TAU,lift),20,1,material,s<0,true);
    };
    // Reflective courier chevron. The ends turn under the long sleeve seam.
    const chevron=u=>4.05+1.24*abs(2*u-1);
    cloth((u,v)=>arm(chevron(u)+.91*v,(u-.5)*2.92,.004),12,2,cream,s<0);
    cloth((u,v)=>arm(chevron(u)+1.14+.15*v,(u-.5)*2.92,.004),12,1,stitch,s<0);
    tube(path(12,u=>arm(chevron(u)-.11,(u-.5)*2.92,.005)),.0019,rust,4,false);
    for(const t of [-1.21,1.35]){
      tube(path(16,u=>arm(5.95+22*u,t,.002)),.0019,rust,4,false);
    }
    // Upper arm utility pocket with a shield-shaped flap, textile loop and
    // riveted reflective ID. The smaller right pocket carries a stripe motif.
    band(6.90,.68,leather);
    const patch=(u,v,lift=.007)=>arm(7.1+4.9*v-.17*cos(u*TAU)*v,(u-.5)*1.06-.095,lift);
    cloth((u,v)=>patch(u,v,.007+.003*sin(u*PI)*sin(v*PI)),5,6,ink,s<0);
    cloth((u,v)=>patch(.05+.90*u,.055+.28*v,.015),5,2,reinforced,s<0);
    tube(path(5,t=>patch(t,.33,.016)),.002,black,4,false);
    tube(path(6,t=>patch(.09,.05+.84*t,.010)),.0014,stitch,4,false);
    for(const u of [.27,.46,.65]){
      cloth((x,y)=>patch(u+.088*x+.12*y,.5+.24*y,.013),1,2,
        u===.65?aqua:s>0?cream:ochre,s<0);
    }
    oval(patch(.49,.2,.017),[.004,.005,.005],brass,6,4);
    // Leather elbow cap and segmented abrasion pads.
    const guard=(u,v,delta)=>arm(12.6+6.45*v,-1.27+(u-.5)*(1.2+.85*sin(v*PI)),delta);
    cloth((u,v)=>guard(u,v,.005),9,7,leather,s<0);
    for(const r of [.14,.40,.66]){
      cloth((u,v)=>guard(.11+.78*u,r+.18*v,.008+.004*sin(v*PI)),7,2,kevlar,s<0);
    }
    // Zipped forearm seam and elasticated leather cuff.
    tube(path(8,t=>arm(20+7*t,.11+.35*t,.003)),.0046,ink,4,false);
    tube(path(8,t=>arm(20+7*t,.11+.35*t,.007)),.0018,silver,4,false);
    const zip=arm(20.1,.13,.007);
    tube([zip,[zip[0]+s*.008,zip[1]-.012,zip[2]+.021]],.0035,brass,6);
    band(27.3,1.18,black,.004);
    tube(path(20,u=>arm(28.1,TAU*u,.005)),.0016,stitch,5,false);
    loft('z',[[.227,s*.295,1.049,.047,.044],[.237,s*.296,1.047,.048,.044],
      [.25,s*.296,1.044,.044,.041],[.262,s*.296,1.041,.043,.040],
      [.27,s*.297,1.039,.038,.035]],leather,12,.91,false);
    loft('z',[[.244,s*.296,1.045,.047,.044],[.258,s*.296,1.042,.045,.043]],black,12,.89,false);
    box([s*.341,1.043,.251],[.007,.029,.018],silver,[.08,0,0]);
    box([s*.345,1.044,.251],[.003,.021,.011],black,[.08,0,0]);
    // Palm raised over the grip. Four fingers flex forward and down, while
    // the opposed thumb comes up from below on the inside of the bar.
    loft('z',[[.253,s*.296,1.040,.034,.028],[.269,s*.296,1.038,.035,.025],
      [.289,s*.298,1.035,.038,.025],[.308,s*.301,1.035,.040,.024],
      [.324,s*.303,1.037,.042,.020],[.341,s*.304,1.037,.043,.016],
      [.350,s*.303,1.035,.038,.013]],leather,12,.87);
    oval([s*.301,1.055,.306],[.034,.008,.026],kevlar,10,5,[.01,0,0]);
    for(let i=0;i<4;i++){
      const x=s*(.272+.021*i),tip=i===3?.009:i===0?.004:0;
      const r=[.0115,.012,.011,.0095][i];
      const finger=[[x,1.039,.328],[x,1.037,.343],[x,1.030,.356],
        [x,1.015,.368],[x,1.000,.368],[x,.985+tip*.3,.361],
        [x,.978+tip*.5,.347+tip],[x,.979+tip,.336+tip]];
      tube(finger,[r,r*1.07,r,r,r*.92,r*.87,r*.84,r*.63],black,7);
      oval([x,1.047,.339],[r*.88,r*.66,r*1.12],reinforced,6,4,[.10,0,0]);
      tube([[x,1.038,.356],[x,1.027,.367],[x,1.018,.371]],r*.51,reinforced,5,false);
      if(i<2)tube([[x-.007,1.040,.356],[x+.007,1.040,.356]],.0016,stitch,4,false);
    }
    tube([[s*.28,1.033,.292],[s*.272,1.021,.299],[s*.262,1.011,.308],
      [s*.258,.996,.316],[s*.260,.984,.324],[s*.266,.979,.337]],
      [.018,.018,.015,.014,.012,.009],leather,7);
    tube([[s*.281,1.061,.297],[s*.300,1.064,.300],[s*.319,1.061,.297]],.0019,cream,4,false);
  }
  group('frame');
}
