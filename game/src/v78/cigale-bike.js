// Cigale — electric roadster. Coordinates in metres, authored in riding pose.
// Hard-edged folded panels alternate with smooth painted and upholstered shells.
function buildCigaleBike(m) {
  const {mat,group,loft,tube,rod,box,tri,quad,ring}=m;
  const graphite=mat('#383f4e',.26,.64,0,'paint'), shade=mat('#252933',.32,.56,0,'paint');
  const highlight=mat('#535d6b',.23,.62,0,'paint'), trim=mat('#828d98',.3,.82,0,'brushed');
  const alloy=mat('#464c55',.42,.73,0,'brushed'), steel=mat('#aebbc5',.2,.9,0,'brushed');
  const brass=mat('#bf7a38',.25,.76,0,'brushed'), bronze=mat('#804327',.35,.74,0,'brushed');
  const carbon=mat('#252833',.43,.28,0,'carbon'), iron=mat('#242730',.44,.7);
  const rubber=mat('#1b1d24',.74,.03,0,'rubber'), saddle=mat('#26242a',.64,.06,0,'leather');
  const welt=mat('#625154',.57,.16,0,'leather'), smoked=mat('#151820',.16,.49,0,'glass');
  const teal=mat('#158899',.22,.62), cyan=mat('#37e9ff',.16,.27,1.65,'glass');
  const warm=mat('#ffc778',.19,.28,1.6,'glass'), glass=mat('#91daf1',.16,.48,.24,'glass');
  const lamp=mat('#dbfaff',.13,.31,2.1,'glass'), ruby=mat('#7a1219',.17,.25,.36,'glass');
  const red=mat('#ff2524',.14,.25,2.1,'glass'), core=mat('#ff9b70',.14,.09,2.8);
  const sides=[-1,1], tau=Math.PI*2;
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const mean=ps=>[0,1,2].map(i=>ps.reduce((sum,p)=>sum+p[i],0)/ps.length);
  function band(a,b,finish) {
    for(let i=1;i<a.length;i++)quad(a[i-1],a[i],b[i],b[i-1],finish);
  }
  // Convex perimeter extruded towards a chosen axis. A narrow bevel picks
  // up the harbour lights along the edges, including on the smallest covers.
  function panel(perimeter,offset,finish,rim=alloy,bevel=.055) {
    const center=mean(perimeter);
    const top=perimeter.map(p=>mix(p,center,bevel));
    const edge=perimeter.map(p=>p.map((v,j)=>v+offset[j]*.22));
    const base=perimeter.map(p=>p.map((v,j)=>v+offset[j])),back=mean(base);
    for(let i=0;i<top.length;i++){
      const k=(i+1)%top.length;
      tri(center,top[i],top[k],finish);
      quad(top[i],edge[i],edge[k],top[k],rim);
      quad(edge[i],base[i],base[k],edge[k],iron);
      tri(back,base[k],base[i],iron);
    }
  }
  // A folded shell narrows towards its ends. Each station gives the height
  // at the keel, chine and crown, then the half-width at those three levels.
  function shell(rows,lower,upper,crown) {
    let prev;
    for(const [z,a,b,c,x,y,w] of rows){
      const next=[[-x,a,z],[-y,b,z],[-w,c,z],[w,c,z],[y,b,z],[x,a,z]];
      if(prev){
        for(let i=0;i<6;i++){
          const k=(i+1)%6;
          quad(prev[i],prev[k],next[k],next[i],[lower,upper,crown,upper,lower,iron][i]);
        }
      }
      if(!prev||z===rows[rows.length-1][0]){
        for(let i=0;i<6;i++)tri(mean(next),next[i],next[(i+1)%6],lower);
      }
      prev=next;
    }
  }
  function axle(y,z,x1,x2,r,material,n=16){
    rod([x1,y,z],[x2,y,z],r,material,n);
  }

  group('frame');
  // Undertray, overhanging tail and passenger cowl.
  shell([
    [-1.021,.825,.888,.959,.098,.157,.146],
    [-.935,.801,.877,.969,.104,.17,.154],
    [-.716,.749,.828,.937,.096,.157,.142],
    [-.475,.645,.758,.861,.08,.156,.137],
    [-.264,.518,.675,.786,.081,.153,.128],
    [-.091,.498,.656,.799,.098,.154,.122]
  ],carbon,shade,graphite);
  loft('z',[
    [-1.026,0,.953,.132,.012],[-.994,0,.958,.151,.017],
    [-.885,0,.954,.159,.024],[-.77,0,.936,.15,.025],
    [-.653,0,.901,.142,.028],[-.572,0,.871,.134,.02]
  ],graphite,18,.57);
  loft('z',[
    [-.745,0,.903,.116,.022],[-.616,0,.882,.144,.039],
    [-.492,0,.832,.152,.043],[-.388,0,.792,.159,.045],
    [-.301,0,.782,.158,.042],[-.258,0,.782,.154,.041],
    [-.163,0,.79,.138,.04],[-.079,0,.804,.116,.039],
    [.003,0,.818,.081,.027]
  ],saddle,20,.63);
  panel([[-.149,.941,-1.028],[.149,.941,-1.028],[.171,.915,-1.028],
    [.132,.858,-1.028],[-.132,.858,-1.028],[-.171,.915,-1.028]],
    [0,0,.043],smoked,graphite);
  const stop=[[-.124,.86],[-.162,.905],[-.16,.916],[-.143,.922],
    [-.085,.925],[0,.926],[.085,.925],[.143,.922],[.16,.916],[.162,.905],[.124,.86]];
  for(const [z,r,finish] of [[-1.03,.015,ruby],[-1.041,.009,red],[-1.048,.004,core]]){
    tube(stop.map(([x,y])=>[x,y,z]),r,finish,8);
  }
  for(let i=-4;i<=4;i++)box([i*.018,.897,-1.03],[.013,.006,.006],i%2?ruby:red);
  box([0,.85,-1.02],[.066,.014,.014],iron);
  box([0,.844,-1.022],[.042,.004,.008],glass);

  // Pressed battery case, coolant stack and bash plate.
  loft('y',[
    [.209,0,-.039,.099,.198],[.249,0,-.032,.137,.24],
    [.412,0,-.01,.143,.278],[.558,0,.042,.135,.265],
    [.713,0,.119,.124,.216],[.78,0,.153,.107,.154]
  ],iron,14,.38);
  shell([
    [-.36,.17,.195,.252,.06,.12,.096],
    [-.215,.136,.185,.257,.086,.155,.141],
    [.16,.14,.18,.268,.099,.156,.143],
    [.31,.224,.252,.312,.093,.14,.114]
  ],shade,graphite,alloy);
  box([0,.515,.308],[.24,.296,.059],iron,[.24,0,0]);
  for(let i=0;i<13;i++)box([0,.385+i*.022,.307+i*.00536],[.226,.008,.022],alloy,[.48,0,0]);
  box([0,.348,.25],[.21,.096,.066],carbon,[.24,0,0]);
  rod([0,.516,.17],[0,.89,.465],.083,iron,14,.064);
  rod([0,.77,.548],[0,.935,.48],.059,alloy,16);
  // A split, rising crown with a brushed access cap.
  loft('z',[
    [-.068,0,.796,.092,.046],[-.023,0,.809,.118,.071],
    [.057,0,.824,.147,.103],[.133,0,.838,.178,.124],
    [.215,0,.84,.193,.136],[.292,0,.831,.19,.133],
    [.364,0,.807,.157,.119],[.411,0,.799,.112,.079],
    [.425,0,.799,.085,.043]
  ],graphite,24,.76);
  loft('z',[[.018,0,.896,.025,.012],[.105,0,.945,.052,.011],
    [.212,0,.966,.061,.012],[.301,0,.948,.061,.017],[.385,0,.885,.036,.012]],
    carbon,12,.65);
  rod([0,.971,.23],[0,.98,.23],.05,trim,22);
  rod([0,.98,.23],[0,.982,.23],.042,iron,22);
  box([0,.983,.23],[.043,.004,.014],alloy);

  for(const s of sides){
    const pt=(x,y,z)=>[s*x,y,z];
    const line=(path,r,c,n=7)=>tube(path.map(p=>pt(...p)),r,c,n);
    const plate=(path,c,depth=.026,rim=alloy)=>panel(path.map(p=>pt(...p)),[-s*depth,0,0],c,rim);
    function bolt(x,y,z,r=.009){
      axle(y,z,s*(x-.006),s*(x+.003),r,steel,8);
      axle(y,z,s*(x+.003),s*(x+.004),r*.56,iron,6);
    }
    // Two overlapping tail blades and an inset light pipe, visible under
    // the thigh. The lower blade follows the continuous frame rail.
    plate([[.167,.919,-.995],[.171,.901,-.854],[.166,.854,-.697],
      [.163,.753,-.478],[.162,.687,-.437],[.161,.759,-.651],[.16,.867,-.977]],
      graphite,.035,highlight);
    plate([[.17,.878,-.916],[.166,.783,-.646],[.164,.636,-.395],
      [.154,.542,-.316],[.156,.62,-.33],[.172,.755,-.473],[.174,.868,-.798]],
      carbon,.028,shade);
    line([[.168,.928,-1.002],[.175,.929,-.941],[.175,.912,-.84],[.17,.858,-.696]],
      .005,trim);
    line([[.16,.886,-1.022],[.171,.894,-.965],[.172,.894,-.904]],.0048,red);
    plate([[.172,.915,-.972],[.179,.903,-.865],[.173,.876,-.779],
      [.178,.839,-.722],[.168,.869,-.93]],shade,.013,highlight);
    bolt(.177,.866,-.801,.006);
    line([[.112,.917,-.668],[.136,.881,-.58],[.144,.833,-.465],[.144,.811,-.394],
      [.143,.803,-.313],[.14,.801,-.25],[.122,.814,-.15],[.102,.827,-.08]],.0022,welt,5);
    const slash=[[.178,.81,-.673],[.177,.754,-.533],[.176,.708,-.426],[.175,.673,-.351]];
    line(slash,.016,smoked);
    line(slash.map(([x,y,z])=>[x+.015,y,z]),[.003,.007,.007,.002],cyan);
    line([[.164,.753,-.576],[.168,.666,-.401],[.144,.476,-.264],
      [.143,.348,-.193]],.036,shade,9);
    line([[.144,.522,-.274],[.147,.712,-.11],[.154,.745,.097],
      [.148,.764,.264],[.071,.827,.439]],.023,alloy,9);

    // Sculpted radiator shroud with overlapping blades and a ram-air inlet.
    plate([[.177,.74,-.028],[.188,.842,.115],[.203,.871,.247],
      [.19,.826,.371],[.166,.663,.393],[.174,.571,.292],[.178,.591,.148]],
      shade,.061,graphite);
    plate([[.193,.787,.089],[.207,.88,.211],[.19,.889,.298],[.186,.834,.384],
      [.193,.768,.319],[.211,.735,.172]],graphite,.035,highlight);
    plate([[.192,.736,.128],[.21,.721,.174],[.191,.758,.341],
      [.18,.722,.351],[.186,.666,.277],[.194,.68,.191]],smoked,.017,alloy);
    line([[.188,.794,.386],[.194,.774,.352],[.21,.74,.174],[.194,.77,.099]],
      [.002,.005,.005,.001],cyan);
    for(let i=0;i<3;i++)line([[.206-i*.006,.712+i*.005,.206+i*.038],
      [.201-i*.006,.68+i*.002,.227+i*.038]],.005,trim,5);
    // Small three-stroke insignia on the wide shoulder.
    for(let i=0;i<3;i++)line([[.213,.805,.223+i*.017],[.213,.839-i*.005,.203+i*.017]],.0033,steel,5);
    plate([[.15,.384,-.143],[.159,.593,.051],[.164,.602,.223],
      [.159,.537,.305],[.16,.308,.251],[.151,.245,.151],[.151,.249,-.081]],
      carbon,.037,graphite);
    for(let i=0;i<7;i++){
      const z=.004+i*.034;
      line([[.16,.319,z],[.165,.341,z+.013],[.166,.505,z+.077]],.0064,alloy,5);
    }
    plate([[.158,.159,-.173],[.161,.184,.165],[.158,.25,.27],
      [.156,.28,.22],[.157,.216,-.104]],graphite,.047,trim);
    line([[.161,.188,-.091],[.164,.199,.147],[.163,.235,.226]],.0034,teal);
    line([[.124,.555,-.166],[.145,.52,-.141],[.151,.476,-.082],[.162,.455,.012],
      [.168,.465,.045],[.166,.53,.094],[.166,.59,.122],[.139,.621,.116]],.012,bronze);
    plate([[.176,.647,.377],[.161,.55,.309],[.132,.389,.303],[.127,.344,.278],
      [.143,.333,.213],[.163,.413,.221],[.173,.582,.291]],shade,.037,graphite);
    line([[.121,.325,.239],[.129,.349,.265],[.168,.558,.306],[.183,.65,.37]],.005,trim,5);
    bolt(.162,.26,.201);bolt(.163,.343,-.09);bolt(.18,.624,.22);

    // Hollow-looking, faceted swing arm. The belt and brake disc run on
    // opposite sides, between this casting and the rotating wheel.
    plate([[.184,.377,-.767],[.187,.395,-.634],[.182,.443,-.375],
      [.176,.44,-.286],[.172,.29,-.24],[.178,.258,-.332],[.184,.275,-.76]],
      graphite,.043,highlight);
    plate([[.187,.363,-.693],[.185,.408,-.371],[.19,.406,-.348],
      [.19,.286,-.357],[.187,.289,-.687]],shade,.012,alloy);
    plate([[.193,.379,-.53],[.192,.399,-.365],[.19,.291,-.357],
      [.193,.292,-.519]],iron,.015,graphite);
    line([[.194,.394,-.4],[.193,.375,-.534],[.192,.354,-.656]],.005,alloy,5);
    axle(.33,-.73,s*.116,s*.187,.048,iron,16);
    axle(.33,-.73,s*.187,s*.195,.037,trim,14);
    axle(.33,-.73,s*.195,s*.198,.027,shade,8);
    axle(.33,-.73,s*.198,s*.199,.014,iron,6);
    bolt(.19,.32,-.669,.007);bolt(.19,.32,-.632,.007);
    // Transmission housing, luminous bearing ring and six cap screws.
    axle(.345,-.284,s*.083,s*.161,.125,iron,22);
    axle(.345,-.284,s*.16,s*.181,.111,alloy,24);
    axle(.345,-.284,s*.181,s*.19,.092,shade,24);
    axle(.345,-.284,s*.19,s*.195,.068,carbon,24);
    ring(pt(.193,.345,-.284),[1,0,0],.077,.005,cyan,32,6);
    axle(.345,-.284,s*.195,s*.2,.034,iron,10);
    ring(pt(.2,.345,-.284),[1,0,0],.029,.0027,alloy,20,5);
    axle(.345,-.284,s*.2,s*.203,.018,graphite,8);
    for(let i=0;i<6;i++)bolt(.183,.345+.102*Math.cos(i*tau/6),-.284+.102*Math.sin(i*tau/6),.006);
    // Peg carriers slant forward, leaving heel room behind the pegs.
    plate([[.196,.46,-.191],[.183,.455,-.117],[.188,.302,-.152],
      [.202,.334,-.206],[.208,.396,-.217]],graphite,.05,trim);
    axle(.365,-.23,s*.151,s*.296,.014,steel,10);
    axle(.365,-.23,s*.184,s*.21,.029,alloy,10);
    axle(.365,-.23,s*.201,s*.292,.017,rubber,10);
    for(let k=0;k<5;k++)box(pt(.213+k*.017,.381,-.23),[.006,.005,.024],alloy);
    bolt(.203,.424,-.184);
  }
  // Belt run and driven pulley on the right. Its round shroud occludes
  // the teeth so nothing has to slide with respect to the hub animation.
  axle(.33,-.73,-.13,-.105,.116,iron,28);
  ring([-.132,.33,-.73],[1,0,0],.089,.006,trim,24,5);
  for(const side of sides){
    const y=.33+side*.113,top=.345+side*.087;
    const arc=[[-.132,y,-.73],[-.132,top,-.284]];
    band(arc,arc.map(([x,y,z])=>[x+.022,y,z]),rubber);
    band(arc,arc.map(([x,y,z])=>[x,y+side*.007,z]),alloy);
  }
  // Brake-line standoff above the left swing arm.
  rod([.14,.357,-.628],[.133,.427,-.651],.021,alloy,8);
  tube([[.128,.453,-.666],[.137,.46,-.641],[.145,.449,-.598],
    [.156,.417,-.538],[.153,.441,-.367],[.149,.45,-.238]],.005,iron,6);
  // A single offset coil over a damped, telescoping piston. Spring geometry
  // is perpendicular to the damper axis throughout the compression stroke.
  const lower=[.084,.408,-.321],upper=[.084,.674,-.476];
  const axis=upper.map((v,i)=>v-lower[i]),length=Math.hypot(...axis);
  const shock=t=>mix(lower,upper,t);
  axle(.411,-.321,-.132,.146,.033,alloy);
  axle(.674,-.476,-.133,.145,.03,iron);
  rod(lower,upper,.016,steel,12);
  rod(shock(.46),shock(.935),.032,bronze,14);
  for(const t of [.085,.185,.829,.912])rod(shock(t-.029),shock(t+.029),.061,alloy,16);
  const coil=[];
  for(let i=0;i<=90;i++){
    const t=i/90,a=t*tau*6.25,[x,y,z]=shock(.18+.66*t);
    coil.push([x+.047*Math.cos(a),y-.047*axis[2]/length*Math.sin(a),z+.047*axis[1]/length*Math.sin(a)]);
  }
  tube(coil,.0098,brass,8);
  rod([-.066,.448,-.296],[-.065,.64,-.397],.033,iron,12);
  rod([-.066,.621,-.385],[-.065,.647,-.401],.036,brass,12);

  group('fork');
  // All the controls and front lighting rotate with the steering head.
  // The fork line passes through both the steering pivot and the wheel axle.
  const rake=.24/.58;
  const fork=(s,y)=>[s*.112,y,.73-(y-.33)*rake];
  for(const y of [.729,.901]){
    const z=fork(0,y)[2];
    box([0,y,z],[.241,.039,.072],alloy,[-.392,0,0]);
    rod([0,y-.025,z+.01],[0,y+.028,z-.012],.048,iron,12);
  }
  for(const s of sides){
    const pt=(x,y,z)=>[s*x,y,z];
    const line=(path,r,c,n=7)=>tube(path.map(p=>pt(...p)),r,c,n);
    function sleeve(a,b,r,finish,r2=r){
      rod(fork(s,a),fork(s,b),r,finish,12,r2);
    }
    sleeve(.322,.953,.022,steel);
    sleeve(.305,.414,.031,shade,.026);
    sleeve(.412,.454,.026,iron);
    sleeve(.523,.704,.028,brass,.03);
    sleeve(.567,.583,.031,alloy);
    sleeve(.7,.947,.035,graphite);
    for(const y of [.512,.539,.729,.901])sleeve(y-.009,y+.009,.036,iron);
    sleeve(.932,.952,.029,brass);
    sleeve(.952,.956,.017,steel);
    axle(.33,.73,s*.065,s*.137,.032,alloy,12);
    axle(.33,.73,s*.137,s*.143,.019,iron,8);
    axle(.33,.73,s*.143,s*.145,.011,steel,6);
    rod(pt(.103,.405,.606),fork(s,.389),.018,alloy,8);
    rod(pt(.103,.439,.607),fork(s,.427),.012,iron,8);
    line([[.083,.452,.614],[.1,.479,.607],[.125,.49,.595],
      [.141,.534,.59],[.142,.606,.563],[.138,.714,.528],
      [.155,.79,.496],[.164,.88,.449],[.195,.932,.4],[.212,.981,.36]],.0047,rubber);
    // Split clip-ons and switch pods. Each curved lever sits ahead of
    // the grip and wraps slightly towards the bar end.
    line([[.032,.926,.48],[.078,.949,.46],[.134,.976,.413],
      [.195,1.005,.361],[.25,1.005,.34],[.379,1.005,.34]],.012,steel,10);
    rod(pt(.103,.916,.476),pt(.104,.969,.431),.022,graphite,10);
    axle(1.005,.34,s*.235,s*.371,.018,rubber,12);
    for(const x of [.24,.362,.373])axle(1.005,.34,s*(x-.004),s*(x+.004),.022,alloy,10);
    axle(1.005,.34,s*.376,s*.382,.018,teal,12);
    axle(1.005,.34,s*.382,s*.383,.011,graphite,8);
    for(let k=0;k<4;k++)axle(1.005,.34,s*(.25+k*.029),s*(.253+k*.029),.019,iron,8);
    box(pt(.22,1.005,.351),[.042,.057,.07],iron,[0,-s*.28,0]);
    box(pt(.222,1.024,.323),[.021,.016,.017],s>0?teal:ruby);
    box(pt(.229,1.007,.391),[.041,.039,.051],alloy);
    line([[.229,1.013,.397],[.252,1.012,.416],[.291,1.01,.423],
      [.348,1.004,.424],[.369,1.001,.414]], [.009,.008,.007,.006,.009],trim,7);
    line([[.205,.99,.376],[.178,.959,.414],[.145,.945,.471],
      [.132,.939,.511],[.086,.91,.554],[.074,.847,.566]],.005,iron);
    // Flush lever pivot and knurled adjuster.
    rod(pt(.23,.984,.396),pt(.23,1.031,.396),.008,trim,8);
    rod(pt(.23,1.031,.396),pt(.23,1.034,.396),.006,iron,6);
    line([[.132,.861,.524],[.153,.878,.526],[.199,.883,.552]],.01,iron);
    box(pt(.19,.883,.549),[.071,.02,.029],graphite,[0,s*.23,s*.045]);
    box(pt(.193,.884,.564),[.062,.01,.006],warm,[0,s*.23,s*.045]);
  }
  // An asymmetric brake reservoir on the right-hand clip-on.
  rod([-.195,1.001,.385],[-.195,1.029,.385],.02,smoked,12);
  rod([-.195,1.029,.385],[-.195,1.036,.385],.023,alloy,12);
  box([-.195,1.018,.406],[.025,.005,.004],brass);
  // Flat instrument binnacle tilted towards the rider.
  box([0,.981,.481],[.174,.036,.09],shade,[.56,0,0]);
  box([0,.997,.491],[.149,.006,.07],smoked,[.56,0,0]);
  for(let i=0;i<7;i++)box([-.052+i*.009,1.003,.489],[.006,.002,.021],i===6?warm:cyan,[.56,0,0]);
  box([.038,1.005,.484],[.047,.002,.007],glass,[.56,0,0]);
  // Inverted trapezoid headlamp with a cut in the centre of the brow.
  shell([[.527,.764,.879,.975,.072,.101,.086],[.587,.738,.867,.994,.089,.132,.098],
    [.681,.749,.851,.928,.065,.125,.097],[.705,.76,.843,.878,.064,.109,.101]],
    shade,graphite,carbon);
  panel([[-.067,.761,.71],[.067,.761,.71],[.117,.838,.71],[.107,.874,.71],
    [-.107,.874,.71],[-.117,.838,.71]],[0,0,-.034],smoked,highlight);
  for(const s of sides){
    panel([[.134*s,.844,.546],[.129*s,.94,.587],[.121*s,.907,.679],
      [.13*s,.856,.689],[.126*s,.811,.608]],[-s*.044,0,0],graphite,highlight,.1);
    tube([[.135*s,.92,.57],[.134*s,.896,.643],[.126*s,.883,.67]],.004,teal,6);
    axle(.871,.591,s*.128,s*.138,.009,trim,8);
    axle(.871,.591,s*.138,s*.14,.006,iron,6);
    const brow=[[.014*s,.839,.714],[.049*s,.846,.714],[.101*s,.853,.714],
      [.105*s,.84,.714],[.081*s,.802,.714]];
    tube(brow,.011,glass,8);
    tube(brow.map(([x,y])=>[x,y,.723]),.005,lamp,7);
  }
  panel([[-.043,.783,.716],[.043,.783,.716],[.066,.813,.716],[-.066,.813,.716]],
    [0,0,-.011],alloy,trim);
  for(let k=-2;k<=2;k++){
    box([k*.02,.799,.718],[.017,.019,.006],glass);
    box([k*.02,.799,.722],[.016,.011,.004],lamp);
  }
  // A short curved flyscreen protects the instruments. Its free rim sits
  // ahead of the display, keeping the rider's sightline clear.
  function brow(y,z,w,sweep){
    return Array.from({length:11},(_,i)=>{
      const t=(i-5)/5;
      return [t*w,y-.009*t*t,z-sweep*t*t];
    });
  }
  const foot=brow(.895,.71,.104,.016),middle=brow(.962,.673,.119,.04);
  const lip=brow(1.036,.577,.107,.032);
  band(foot,middle,smoked);
  band(middle,lip,smoked);
  tube(lip,.004,iron,6);
  tube(foot,.0045,trim,6);
  for(const i of [0,10])tube([foot[i],middle[i],lip[i]],.005,alloy,6);
  for(const s of sides){
    rod([s*.086,.932,.621],[s*.086,.941,.666],.007,steel,8);
    rod([s*.086,.941,.666],[s*.086,.942,.669],.004,iron,6);
  }
  group('frame');
}
