// Port de Massilia. Measured dimensions come from the live vehicle specs.
// The body is cut around the two contact circles, independently of paint.
// Only the glass panels use the renderer's translucent material channel.
function buildRadeRoad(m,kind,spec) {
  const {mat,group,loft,tube,rod,box,tri,quad,ring}=m;
  // Family, nominal height, glazing spans at waist and roof (fractions of
  // full length), window divisions, default paint, enamel trim, spoke count.
  const shapes={
    micro:      [0,1.56,-.39,.281,-.314,.126,2,'#298f98','#ffe7ba',4],
    hatch:      [0,1.49,-.41,.257,-.327,.093,3,'#da6846','#19384b',6],
    sedan:      [0,1.43,-.34,.234,-.204,.083,2,'#537490','#c0d0cf',7],
    coupe:      [0,1.28,-.38,.215,-.153,.054,2,'#c94152','#ee9757',5],
    taxi:       [0,1.57,-.376,.259,-.281,.104,3,'#ebac38','#17334a',6],
    limo:       [0,1.47,-.354,.308,-.255,.178,4,'#293249','#bc995d',10],
    van:        [1,2.01,-.43,.345,-.398,.246,3,'#42819b','#d9e7d6',5],
    cargoVan:   [1,2.38,-.43,.357,-.416,.262,3,'#dcd3bd','#258f95',6],
    minibus:    [1,2.48,-.43,.419,-.419,.356,5,'#328990','#fff1be',7],
    service:    [1,1.97,-.43,.339,-.414,.229,3,'#e1a34b','#176079',5],
    medevac:    [1,2.42,-.43,.376,-.416,.283,3,'#e0e5df','#00a6a2',6],
    security:   [1,2.18,-.43,.342,-.412,.235,3,'#495267','#d1ab66',6],
    prison:     [1,2.57,-.43,.374,-.408,.292,4,'#515864','#d57c45',8],
    rover:      [1,2.06,-.408,.248,-.353,.117,3,'#9b7955','#d7b87e',5],
    industrial: [2,2.63,.118,.417,.128,.35,1,'#d7842c','#f5c965',8],
    truck:      [2,2.71,.143,.424,.151,.363,1,'#498270','#c9ddcd',7],
    cargoTruck: [2,2.96,.171,.428,.186,.383,1,'#bd5945','#e9d8b3',8],
    tanker:     [2,2.78,.179,.425,.187,.38,1,'#277186','#ef8e47',8],
    patrol:     [0,1.56,-.332,.229,-.215,.104,2,'#28456b','#e6e9d8',5],
    riotVan:    [1,2.66,-.43,.359,-.41,.277,4,'#333b4c','#8298b1',8]
  };
  if(!Object.hasOwn(shapes,kind))return;
  const [family,H,rear,front,upperRear,upperFront,windows,color,accent,spokes]=shapes[kind];
  const oneOf=(...names)=>names.includes(kind);
  const car=family===0,truck=family===2,offroad=oneOf('rover','industrial','riotVan');
  const enclosed=oneOf('security','prison','riotVan','service','medevac','cargoVan');
  const armoured=oneOf('prison','security','riotVan');
  const sport=oneOf('hatch','coupe'),luxury=kind==='limo',small=kind==='micro';
  const w=spec.width/2,L=spec.length,R=spec.wheelRadius,A=spec.wheelbase/2;
  const B=2*R+(truck?.31:car?.165:offroad?.26:.27),floor=R*(offroad?.87:truck?.71:.55);
  const W=w*.91,F=L*.5-(armoured||offroad?.049:.041),sides=[-1,1],tau=Math.PI*2;
  const paint=mat(color,.235,.52,0,'paint');paint[8]=1;
  const trim=mat(accent,.27,.39,0,'paint'),night=mat('#202733',.32,.39,0,'paint');
  const metal=mat('#9eafb8',.22,.81,0,'brushed'),steel=mat('#606975',.32,.7,0,'brushed');
  const bronze=mat('#b97943',.34,.66,0,'brushed'),carbon=mat('#272d38',.43,.44,0,'carbon');
  const tyre=mat('#21232b',.72,.05,0,'rubber'),rubber=mat('#131923',.7,0,0,'rubber');
  const seat=mat(luxury?'#764939':'#343543',.61,.12,0,'leather');
  const window=mat('#265271',.17,.43,0,'glass');window[4]=.28;
  const smoke=mat('#172b3b',.15,.42,0,'glass'),signal=mat('#ffad38',.19,.28,1.6,'glass');
  const ice=mat('#c7f7ff',.16,.22,2.3,'glass'),cyan=mat('#3cdeee',.23,.16,1.1,'glass');
  const red=mat('#ff2f36',.18,.18,1.97,'glass'),blue=mat('#268aff',.17,.13,1.85,'glass');
  const pearl=mat('#e2e4d7',.3,.33,0,'paint'),honey=mat('#e8ac55',.3,.41,0,'paint');
  const darkRed=mat('#861c30',.23,.32,.16,'glass');
  // Negative finish tags are reserved for the lamp circuits. A value of
  // one still denotes the paint that can be changed in the workshop.
  const stop=red.slice(),reverse=ice.slice(),repeater=signal.slice();
  stop[8]=-1;reverse[8]=-2;repeater[8]=-3;
  // Keep the patrol circuits independent of decorative lights, taxi signs
  // and plates. Each face has a single circuit, including the distant LOD.
  const patrolBlue=mat('#126fff',.2,.12,3,'glass'),patrolRed=mat('#ff2137',.2,.12,3,'glass');
  patrolBlue[8]=-4;patrolRed[8]=-5;
  const mix=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x));
  const line=(path,r,c,n=6)=>tube(path,r,c,n);
  const unit=t=>Math.max(0,Math.min(t,1));
  // Swept rims and tires. All spoke faces, tread nibs and wheel bolts are
  // local to one of the rotating axles, never to the body.
  const section=R*(sport?.695:offroad?.72:.607),outer=W+.019;
  // An occupied cabin is a separate vertex range. Its seat and wheel
  // anchors match the dashboard below, including the low coupe canopy.
  if(car){
    const x=(W-.058)*.474,z=L*front-.744,h=H-.069-B;
    const jacket=kind==='coupe'?mat('#d55d31',.71,.06,0,'fabric'):night;
    const head=B+Math.min(.403,h*.692);
    const shoulder=head-.121;
    loft('y',[[B+.021,x,z+.128,.156,.073],[shoulder,x,z+.088,.197,.082],
      [shoulder+.044,x,z+.084,.105,.065]],jacket,10);
    loft('y',[[head-.088,x,z+.117,.065,.074],[head-.035,x,z+.111,.088,.101],
      [head+.038,x,z+.094,.09,.11],[head+.087,x,z+.092,.056,.075]],carbon,12);
    box([x,head+.002,z+.194],[.162,.041,.018],smoke);
    box([x,head+.008,z+.205],[.137,.008,.004],cyan);
    for(const s of sides){
      line([[x+s*.161,shoulder,z+.09],[x+s*.201,shoulder-.039,z+.187],
        [x+s*.136,B+.17,z+.314]],.042,jacket,7);
      rod([x+s*.136,B+.17,z+.29],[x+s*.136,B+.17,z+.34],.048,rubber,8);
    }
    line([[x+.152,shoulder+.022,z+.149],[x-.112,B+.033,z+.214]],.019,rubber);
  }
  const cabin=m.vertices;
  // Keep the near fittings in one opaque prefix of the same VBO. The
  // distant draw skips this range, retaining the complete car silhouette,
  // glazing and running lights. No separate LOD mesh or material pass.
  if(car){
    for(const s of sides)for(const e of sides){
      group(e>0?'wheelF':'wheelR');
      const z=e*A,pos=d=>s*(outer+d);
      const radial=(a,r,d)=>[pos(d),R*(1+r*Math.cos(a)),z+R*r*Math.sin(a)];
      const rim=sport?.741:.682;
      for(let i=0;i<5;i++){
        const a=i*tau/5;
        rod(radial(a,.153,.025),radial(a,.153,.029),.008,metal,5);
      }
      // Ventilated rotor holes and paired, directional turbine vanes.
      for(let i=0;i<spokes*2;i++){
        const a=i*tau/(spokes*2);
        const p=(angle,r,d)=>radial(angle,r*rim,d);
        quad(p(a+.179,.69,.008),p(a+.249,.69,.008),
          p(a+.258,.78,.008),p(a+.188,.78,.008),rubber);
        if(sport&&i%2===0){
          quad(p(a+.14,.97,.015),p(a+.26,.958,.012),
            p(a+.03,.38,.023),p(a-.12,.314,.02),bronze);
        }
      }
      // Small reflectors on the shoulder make rolling visible at low speed.
      for(let i=0;i<3;i++){
        const a=i*.142+.404;
        quad(radial(a,.804,.002),radial(a+.103,.804,.002),
          radial(a+.136,.884,.001),radial(a+.033,.884,.001),i===2?trim:metal);
      }
    }
    group('frame');
    // Narrow horizontal cabin lights and gauge markings are only visible
    // through the near glass. Keep all geometry below the roof plane.
    for(const s of sides){
      box([s*W*.545,B+.118,L*front-.261],[.362,.009,.013],cyan);
      for(let j=0;j<4;j++)box([s*(W*.323+j*.053),B+.087,L*front-.355],[.033,.016,.014],metal);
    }
    if(kind==='coupe'){
      const tail=-F,h=B-.07;
      // Diffuser, inset ducts with staggered vanes and ceramic edges.
      for(const s of sides){
        const x=s*W*.64;
        box([x,floor+.203,tail-.008],[.341,.091,.028],carbon);
        for(let i=-2;i<=2;i++)
          box([x+i*.055,floor+.203,tail-.025],[.019,.063,.016],steel,[0,0,s*.27]);
        for(let i=0;i<3;i++){
          const u=s*(.143+.137*i);
          box([u,floor-.006,tail+.075],[.029,.096,.185],carbon,[.113,0,0]);
          box([u,floor-.055,tail+.075],[.017,.008,.179],trim,[.113,0,0]);
        }
        // A chiseled shoulder intake and layered copper blades.
        const p=(d,y,z)=>[s*(W+d),y,z];
        quad(p(.012,B-.185,-.743),p(.012,B-.231,-.158),
          p(.012,floor+.176,-.49),p(.012,floor+.172,-.782),carbon);
        for(let i=0;i<4;i++){
          const z=-.721+i*.083;
          quad(p(.016,B-.228,z),p(.036,B-.228,z+.034),
            p(.041,floor+.197,z+.079),p(.015,floor+.197,z+.034),i===0?trim:steel);
        }
        // Shot-peened upper grille behind the segmented stop lamps.
        for(let i=0;i<8;i++){
          const u=s*(.047+i*.041);
          box([u,h-.152,tail-.016],[.018,.041,.013],steel,[0,0,s*.48]);
        }
      }
      // Copper division down the carbon roof with two flanking keylines.
      for(const x of [-.087,-.049,.049,.087])
        box([x,H+.002,L*(upperFront+upperRear)/2],[Math.abs(x)<.06?.041:.011,.006,(upperFront-upperRear)*L-.12],trim);
    }
  }
  const near=m.vertices;
  for(const s of sides)for(const e of sides){
    group(e>0?'wheelF':'wheelR');
    const z=e*A,pos=d=>s*(outer+d);
    const radial=(a,r,d)=>[pos(d),R*(1+r*Math.cos(a)),z+R*r*Math.sin(a)];
    const rim=(d,a,b,c,n=16)=>rod([pos(d),R,z],[pos(a),R,z],R*b,c,n);
    const low=offroad?.55:truck?.6:sport?.741:.682;
    loft('x',[[-1,low],[-1,.84],[-.91,.956],[-.76,1],[-.235,1],[-.092,.966],
      [0,.87],[0,low]].map(([x,r])=>[pos(section*x),R,z,r*R,r*R]),tyre,24);
    rim(-.012,.003,low,rubber,24);
    rim(.003,.007,low*.835,steel,20);
    rim(.007,.012,low*.6,night,16);
    ring([pos(.008),R,z],[1,0,0],R*low,R*.035,luxury?trim:metal,24,5);
    for(let i=0;i<spokes;i++){
      const a=i*tau/spokes,u=truck?.165:.112;
      const p=radial(a-.22,.17,.019),q=radial(a+.22,.17,.019);
      const b=radial(a+u+.128,low,.012),c=radial(a-u+.128,low,.012);
      const ridge=radial(a+.1,.44,.026);
      tri(p,q,ridge,steel);tri(q,b,ridge,metal);tri(b,c,ridge,metal);
      tri(c,p,ridge,offroad?bronze:steel);
    }
    rim(.014,.025,truck?.267:.19,offroad?steel:metal,12);
    rim(.025,.028,.106,night,10);
    rim(.028,.03,.067,sport?cyan:trim,8);
    if(!car)for(let i=0;i<5;i++){
      const a=i*tau/5;
      rod(radial(a,.153,.025),radial(a,.153,.029),.008,metal,5);
    }
    for(let i=0;i<24;i++){
      const a=tau*i/24,b=a+.071;
      if(offroad||truck)quad(radial(a,.938,-section*.05),radial(b,.938,-section*.05),
        radial(b+.036,.825,.002),radial(a+.036,.825,.002),rubber);
      if(i%6===0)quad(radial(a,.82,.001),radial(a+.23,.82,.001),
        radial(a+.23,.847,.001),radial(a,.847,.001),i===0?trim:steel);
    }
  }
  group('frame');

  // Cross-sections of the lower body are cut around each wheel. The raised
  // chine and inset deck bend towards the front and rear end caps.
  const arch=R+.045;
  const stations=[[-F,floor],[-.472*L,floor]];
  for(const e of sides){
    const mid=e*A;
    stations.push([mid-arch,floor]);
    for(let i=0;i<=14;i++){
      const a=i*Math.PI/14;
      stations.push([mid-arch*Math.cos(a),R+arch*Math.sin(a)]);
    }
    stations.push([mid+arch,floor]);
  }
  stations.push([.472*L,floor],[F,floor]);
  const xAt=z=>W*(1-.103*Math.pow(unit((Math.abs(z)/L-.424)/.066),2));
  function belt(z){
    const f=z/L;
    return B-(truck?.034:sport?.129:.092)*Math.pow(unit((f-(car?.245:.427))/(car?.245:.063)),1.6)
      -.07*unit((-f-.433)/.057);
  }
  function strip(rows,colors){
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i];
      for(let j=1;j<a.length;j++)quad(a[j-1],b[j-1],b[j],a[j],colors[j-1]);
    }
  }
  const bodyTop=truck?steel:paint;
  for(const s of sides){
    const rows=stations.map(([z,y])=>{
      const x=xAt(z),b=belt(z),k=Math.max(y+.012,b-.116);
      return [[s*(x-section-.05),y,z],[s*x,y,z],[s*x,k,z],[s*(x-.033),b-.014,z],
        [s*(x-.117),b+.017,z],[0,b+.03,z]];
    });
    strip(rows,[rubber,paint,paint,bodyTop,bodyTop]);
    for(const e of sides){
      const shape=[[s*W,floor,e*A-arch]];
      for(let i=0;i<=14;i++){
        const a=i*Math.PI/14,z=e*A-arch*Math.cos(a);
        shape.push([s*(xAt(z)+.005),R+arch*Math.sin(a),z]);
      }
      shape.push([s*W,floor,e*A+arch]);
      line(shape,offroad?.035:truck?.028:.019,offroad||truck?carbon:night,6);
      if(!car)line(shape.slice(1,-1).map(([x,y,z])=>[x+s*.012,y+.025,z]),.009,steel);
    }
    const length=2*(A-arch);
    box([s*(W-.036),floor+.038,0],[.101,.097,length],carbon);
    box([s*(W+.009),floor+.079,0],[.02,.024,length*.953],trim);
    if(offroad||truck){
      box([s*(W-.01),floor-.031,0],[.158,.048,length*.89],steel);
      for(let i=-3;i<=3;i++)box([s*(W+.026),floor-.002,i*length*.111],[.069,.013,.046],rubber);
    }
  }
  box([0,(floor+B-.066)/2,0],[2*(W-section-.042),B-.066-floor,F*1.94],carbon);
  // Separate nose and tail fascias, glazing, flush lamps and plate recess.
  for(const e of sides){
    const z=F*e,h=belt(z),width=xAt(z);
    const face=(x,y,d,w,h,l,c)=>box([x,y,z+e*d],[w,h,l],c);
    face(0,(floor+h)/2,-.024,width*2,h-floor,.052,paint);
    face(0,floor+.075,-.003,width*2.045,.153,.055,carbon);
    face(0,floor+.023,.022,width*1.96,.036,.012,steel);
    const y=h-.115;
    face(0,y,-.002,width*1.994,.156,.022,e===1?night:smoke);
    if(e>0){
      const gh=truck?.32:armoured?.245:.132;
      face(0,y-.101,.011,width*.922,gh,.013,rubber);
      for(let i=0;i<5;i++)face(0,y-.101+gh*(i-2)*.185,.018,width*.825,.008,.009,steel);
      for(const s of sides)line([[s*.074,y+.024,z+.013],[0,y-.025,z+.018]],.012,metal);
    }else{
      face(0,y+.024,.017,width*1.53,.022,.014,car?stop:red);
      face(0,h-.006,.008,width*1.845,.019,.02,trim);
    }
    for(const s of sides){
      const x=width*s,x1=width*.69*s,c=e>0?ice:red;
      if((small||offroad)&&e>0){
        const disc=(r,d,f)=>rod([x1,y,z],[x1,y,z+d],r,f,18);
        disc(.105,.012,steel);disc(.09,.016,smoke);
        ring([x1,y,z+.021],[0,0,1],.066,.009,ice,16,5);
        disc(.036,.024,small?ice:cyan);
      }else{
        face(.735*x,y,.012,width*.479,.102,.018,e>0?smoke:darkRed);
        line([[x*.509,y+.032,z+e*.023],[x*.872,y+.032,z+e*.024],
          [x*.937,y+.017,z+e*.022],[x*.965,y-.047,z+e*.017]],.013,c);
        const count=sport?3:luxury?6:4;
        for(let i=0;i<count;i++)face((.555+i*.34/count)*x,y-.017,.022,
          width*.197/count,.035,.01,car&&e<0?stop:c);
        if(car&&e<0)face(.409*x,y-.018,.024,width*.095,.027,.014,reverse);
      }
      face(.955*x,y-.085,.012,.06,.025,.02,car?repeater:signal);
      if(kind==='patrol'){
        // Front grille and boot repeaters stay visible behind tall traffic.
        face(.323*x,y-.108,.024,.154,.055,.013,rubber);
        for(const i of [-1,1])face(.323*x+i*.034,y-.108,.034,.057,.032,.006,
          s>0?patrolBlue:patrolRed);
      }
      face(.736*x,floor+.078,.028,width*.301,.047,.009,rubber);
      face(.736*x,floor+.081,.033,width*.238,.015,.006,e>0?cyan:red);
      if(armoured||offroad)box([x*.46,floor+.17,z+e*.025],[.052,.32,.045],steel);
    }
    const plateY=floor+(truck?.165:.118);
    face(0,plateY,.029,.358,.095,.009,pearl);
    face(-.148,plateY,.036,.046,.09,.007,blue);
    for(let i=-3;i<=3;i++)face(i*.032+.018,plateY,.036,i%2?.02:.011,.051,.003,steel);
  }

  // A pair of raised bonnet creases tracks the break in the deck. The
  // sporting bodies have a pair of recessed vents with aluminium vanes.
  if(car||kind==='rover'){
    for(const s of sides){
      const ridge=[];
      for(let i=0;i<8;i++){
        const f=i/7,z=L*(front+.012+(.458-front)*f);
        const x=s*W*(.72-f*.18);
        ridge.push([[x,belt(z)+.024,z],[x+s*.018,belt(z)+.038,z],
          [x+s*.089,belt(z)+.019,z]]);
      }
      strip(ridge,[paint,paint]);
      if(sport||kind==='rover'){
        for(let i=0;i<4;i++){
          const z=(front+.044)*L+i*.054;
          box([s*W*.34,belt(z)+.031,z],[.193,.024,.038],carbon,[.076,0,0]);
          box([s*W*.34,belt(z)+.041,z+.016],[.182,.016,.009],steel);
        }
      }
      const z=F-.094;
      line([z,z-.097,z-.157].map(a=>[s*xAt(a),belt(a)-.11,a]),.01,signal);
    }
  }

  // The glasshouse is an independent tapered shell. Each pane, pillar,
  // shade band and door gasket shares its boundaries in window coordinates.
  const X=W-.058,U=X*(sport?.775:car?.833:truck?.958:.916);
  const D=B+.007,T=H-.069;
  const z0=L*rear,z1=L*front,t0=L*upperRear,t1=L*upperFront;
  const shell=(u,v)=>[X+(U-X)*v,D+(T-D)*v,z0+(z1-z0)*u+v*(t0-z0+(t1-t0-z1+z0)*u)];
  const sidePoint=(s,u,v,d=0)=>{
    const [x,y,z]=shell(u,v);
    return [s*(x+d),y,z];
  };
  const topMaterial=small||oneOf('taxi','minibus','patrol')?trim:sport||luxury?night:paint;
  loft('y',[[T-.012,0,(t1+t0)/2,U+.011,(t1-t0)/2+.021],
    [T+.036,0,(t1+t0)/2,U+.001,(t1-t0)/2+.009],
    [H,0,(t1+t0)/2,U-.076,(t1-t0)/2-.056]],topMaterial,28,.26);
  for(const s of sides){
    const surf=(a,b,u,v,c,d=0)=>quad(sidePoint(s,a,u,d),sidePoint(s,b,u,d),
      sidePoint(s,b,v,d),sidePoint(s,a,v,d),c);
    const low=truck?.16:armoured?.43:car?.061:.189;
    const high=armoured?.845:truck?.869:.945;
    const entry=1-1/windows;
    surf(0,1,0,low,paint);
    surf(0,1,high,1,paint);
    for(let i=0;i<windows;i++){
      const a=i/windows,b=(i+1)/windows;
      const end=i===windows-1,blind=enclosed&&!end;
      const edgeA=a+(i===0?.025:.011),edgeB=b-(end?.021:.011);
      surf(a,edgeA,low,high,i===0||enclosed?paint:night);
      surf(edgeB,b,low,high,end||enclosed?paint:night);
      const barred=blind&&oneOf('prison','riotVan');
      surf(edgeA,edgeB,low,high,blind&&!barred?paint:barred?smoke:window);
      if(!blind||barred){
        const pane=(y,c)=>surf(edgeA,edgeB,y,y+.034,c,.003);
        pane(high-.034,smoke);pane(low,night);
        if(!end||truck)surf(edgeA,edgeB,high-.146,high-.035,smoke,.003);
        if(barred)for(let k=1;k<=5;k++){
          const r=edgeA+k*(edgeB-edgeA)/6;
          surf(r,r+.007,low,high,steel,.016);
        }
      }
      if(!blind&&(end||!sport&&!small)){
        const k=edgeA+.024;
        line([sidePoint(s,k,low,.012),sidePoint(s,k+.045,low,.012)],.016,luxury?metal:night);
      }
      if(i>0&&(!blind||armoured)){
        line([sidePoint(s,a,high,.004),sidePoint(s,a,low,.004),sidePoint(s,a,0,.005)],
          .006,rubber,5);
        const z=shell(a,0)[2],archGap=Math.abs(Math.abs(z)-A)-arch;
        line([[s*(X+.005),D,z],[s*(W+.005),B-.103,z],
          [s*(W+.005),archGap<=0?2*R+.05:floor+.09,z]],.006,rubber,5);
      }
    }
    const edge=(v,d=.008)=>[sidePoint(s,0,v,d),sidePoint(s,1,v,d)];
    line(edge(low),luxury?.016:.011,luxury?metal:carbon);
    for(const i of [0,1])line([sidePoint(s,i,0),sidePoint(s,i,1)],truck?.041:.03,paint,8);
    // Folding mirror, support, housing, repeater and mirror glass.
    const mp=sidePoint(s,1-.092/windows,low+.09);
    line([mp,[s*(w-.065),mp[1]+.045,mp[2]-.033]],.019,night);
    const mz=mp[2]-.052,my=mp[1]+.073;
    loft('z',[[mz-.063,s*(w-.081),my,.077,.045],[mz-.002,s*(w-.081),my,.079,.049],
      [mz+.052,s*(w-.075),my,.047,.03]],armoured?steel:paint,10,.59);
    box([s*(w-.081),my,mz-.065],[.118,.062,.007],metal);
    box([s*(w-.081),my,mz+.051],[.093,.012,.008],car?repeater:signal);
    // Angular accent flashes and a low sill stripe. All anchors remain
    // ahead of the rear wheel opening and behind the front opening.
    const span=A-arch-.08;
    const p=(u,v)=>[s*(W+.004),v,u*span];
    quad(p(-1,floor+.116),p(.93,floor+.116),p(.72,floor+.15),p(-1,floor+.155),trim);
    if(!car||kind==='taxi'){
      const y=B-.224;
      quad(p(-1,y),p(.32,y),p(.49,y+.091),p(-1,y+.091),trim);
      for(let j=0;j<3;j++){
        const a=.38+j*.149;
        quad(p(a,y),p(a+.082,y),p(a+.252,y+.091),p(a+.17,y+.091),j===1?pearl:trim);
      }
    }
    if(kind==='patrol'){
      // Reverse the longitudinal reading direction on the opposite door.
      // The lettering is opaque geometry, without an extra texture pass.
      const mark=(u,v,d=.01)=>[s*(W+d),B-.347+v,-s*u];
      const band=(u,v,a,b,c,d,slant=0)=>quad(mark(u,v,d),mark(a,v,d),
        mark(a+slant,b,d),mark(u+slant,b,d),c);
      const navy=mat('#091735',.37,.14,0,'paint');
      band(-.948,-.127,.928,.161,trim,.012,.023);
      band(-.948,-.127,.928,-.098,navy,.013);
      for(const side of sides){
        const x=side*.701;
        band(x-.141,-.097,x-.055,.161,navy,.014,.078);
        band(x-.007,-.097,x+.041,.161,side===s?honey:night,.014,.078);
      }
      // POLICE in a compact block alphabet on a 15 cm cap height.
      const glyphs=['75744','75557','44447','72227','74447','74747'];
      for(let j=0;j<glyphs.length;j++)for(let row=0;row<5;row++){
        const mask=Number(glyphs[j][row]),v=.103-.032*row;
        for(let i=0;i<3;i++)if(mask&(4>>i)){
          const x=(j*4+i-11.5)*.043;
          band(x,v-.032,x+.043,v,navy,.014);
        }
      }
    }
    if(kind==='taxi'){
      for(let i=0;i<12;i++){
        const z=-span*.948+i*span*.158;
        box([s*(W+.011),B-.199+(i%2)*.048,z],[.009,.044,span*.133],i<9?honey:night);
      }
    }
    if(kind==='minibus'){
      for(let i=1;i<4;i++){
        const z=z0+(z1-z0)*i/4;
        box([s*W,B-.161,z],[.028,.051,.081],signal);
      }
      if(s===-1){
        surf(.57,.786,0,.94,smoke,.011);
        for(const a of [.57,.679,.786])line([sidePoint(s,a,.94,.021),sidePoint(s,a,0,.021),
          [s*W,B-.125,shell(a,0)[2]],[s*W,floor+.12,shell(a,0)[2]]],.021,metal);
      }
    }
    if(armoured){
      for(let i=1;i<4;i++){
        const v=low+i*(high-low)/4;
        surf(entry+.012,.978,v,v+.022,steel,.022);
      }
    }
  }
  for(const e of sides){
    const facePoint=(u,v,d=0)=>{
      const [x,y,z]=shell(e>0?1:0,v);
      return [u*x,y,z+e*d];
    };
    function pane(a,b,u,v,c,d=0){
      quad(facePoint(a,u,d),facePoint(b,u,d),facePoint(b,v,d),facePoint(a,v,d),c);
    }
    const back=e<0&&(enclosed||truck);
    const low=truck?.13:armoured?.334:car?.064:.153;
    const high=armoured?.839:truck?.866:.939;
    pane(-1,1,0,low,paint);
    pane(-1,1,low,high,back?paint:window);
    pane(-1,1,high,1,topMaterial);
    if(back){
      pane(-.01,.01,0,1,rubber,.006);
      for(const s of sides){
        for(const v of [.184,.765])pane(s*.86,s*.981,v,v+.041,steel,.013);
        pane(s*.075,s*.232,.319,.353,carbon,.013);
      }
    }else{
      pane(-1,1,low,low+.036,smoke,.004);
      pane(-1,1,high-.064,high,smoke,.004);
      for(const s of sides){
        pane(s*.954,s,low,high,night,.005);
        if(e>0){
          line([facePoint(s*.42,low+.016,.019),facePoint(s*.32-.186,low+.116,.017)],.009,steel);
          line([facePoint(s*.35-.47,low+.126,.018),facePoint(s*.35+.227,low+.102,.018)],.009,rubber);
        }
      }
      if(e<0&&sport)for(let i=0;i<5;i++)pane(-.93,.93,.239+i*.13,.26+i*.13,carbon,.02);
      if(e>0&&armoured){
        for(let i=-4;i<=4;i++)pane(i*.2-.009,i*.2+.009,low,high,steel,.023);
        for(const v of [.482,.643])pane(-1,1,v,v+.017,steel,.025);
      }
    }
  }

  // A low console, separate headrests, bolsters, wheel and binnacle are
  // visible through the glazing. Keep the driver's view under the visor.
  box([0,B+.033,(z0+z1)/2],[X*1.953,.014,z1-z0-.039],carbon);
  const sh=Math.min(.48,(T-B)*.605),seatZ=z1-(car?.744:.86);
  const count=kind==='minibus'?4:enclosed||truck||small||sport?1:2;
  for(let k=0;k<count;k++){
    const z=seatZ-k*(seatZ-z0-.45)/Math.max(1,count-1);
    for(const s of sides){
      const x=s*X*.474;
      loft('y',[[B+.022,x,z,.201,.096],[B+sh*.674,x,z-.068,.195,.068],
        [B+sh*.818,x,z-.071,.145,.041]],seat,10,.47);
      box([x,B+.847*sh,z-.069],[.22,.057,.086],carbon);
      box([x,B+.945*sh,z-.076],[.243,.121,.109],seat,[-.14,0,0]);
      box([x,B+.032,z+.162],[.389,.093,.37],seat);
      if(k===0)line([[x-s*.15,B+.105,z+.074],[x-s*.139,B+sh*.678,z+.007]],.008,trim);
    }
  }
  loft('y',[[B+.028,0,z1-.195,X*.961,.178],[B+.098,0,z1-.232,X*.894,.123],
    [B+.119,0,z1-.256,X*.833,.079]],carbon,12,.42);
  if(small||sport){
    const bench=z0+(seatZ-z0)*.39;
    box([0,B+.068,bench],[1.696*X,.058,(seatZ-z0)*.538],seat);
    for(let i=-3;i<=3;i++)box([i*.211*X,B+.101,bench],[.019,.009,(seatZ-z0)*.457],carbon);
  }
  box([0,B+.15,z1-.27],[.28,.108,.067],night);
  box([0,B+.166,z1-.306],[.246,.073,.011],cyan);
  const helm=[X*.474,B+.168,z1-.425];
  ring(helm,[0,.397,.918],.144,.016,rubber,16,5);
  rod(helm,[helm[0],B+.076,z1-.231],.043,steel,8);
  box(helm,[.253,.044,.035],night);
  // Running-light bars and fleet equipment.
  function beacon(y,z,width,c1,c2){
    box([0,y+.021,z],[width+.04,.063,.193],night);
    for(const s of sides){
      const x=width*.248*s;
      box([x,y+.087,z],[width*.478,.079,.157],s>0?c1:c2);
      for(let i=-1;i<=1;i++)box([x+i*width*.125,y+.09,z],[.016,.087,.164],offroad?steel:metal);
    }
  }
  if(oneOf('patrol','riotVan','security','medevac','service','prison')){
    if(kind==='patrol')beacon(H,t1-.267,U*1.467,patrolBlue,patrolRed);
    else beacon(H,t1-.267,U*1.467,kind==='service'?signal:blue,kind==='medevac'?blue:kind==='service'?signal:red);
  }
  if(kind==='taxi'){
    const z=(t0+t1)/2;
    loft('y',[[H-.006,0,z,.342,.134],[H+.108,0,z,.288,.101],[H+.146,0,z,.242,.085]],signal,12,.43);
    for(const e of sides){
      box([0,H+.071,z+e*.115],[.464,.093,.016],night);
      for(let i=-3;i<=3;i++)box([i*.059,H+.071,z+e*.125],[.037,.041,.007],i%2?signal:pearl);
    }
  }
  if(luxury||kind==='sedan'){
    box([0,H+.002,(t0+t1)/2],[U*1.34,.011,(t1-t0)*.753],smoke);
    for(const s of sides)line([[s*U*.742,H+.006,t0+.13],[s*U*.742,H+.006,t1-.13]],.009,metal);
  }
  if(sport){
    const wing=kind==='hatch',z=wing?t0-.044:-.426*L,h=wing?H+.034:B+.167;
    for(const s of sides)box([s*X*.58,h-.056,z+.045],[.054,.129,.118],night);
    box([0,h,z],[X*1.932,.051,.194],carbon,[.115,0,0]);
    box([0,h-.012,z-.092],[X*1.181,.022,.021],stop);
    if(!wing){
      // Swept wing tips, end plates and a pair of aft stabilisers.
      for(const s of sides){
        const x=s*X*.932;
        box([x,h+.012,z],[.026,.108,.267],paint,[.106,0,0]);
        box([x,h+.071,z],[.028,.01,.278],trim,[.106,0,0]);
        line([[s*X*.76,h-.013,z-.031],[s*X*.558,h-.119,z+.069]],.016,steel);
        for(let i=0;i<3;i++)
          box([s*(.551+i*.05),h-.004,z-.099],[.026,.025,.012],stop);
      }
    }
  }
  if(oneOf('rover','service','van','security')){
    for(const s of sides){
      const x=U*.763*s;
      line([[x,H-.017,t0+.164],[x,H+.093,t0+.261],
        [x,H+.093,t1-.347],[x,H-.017,t1-.252]],.023,metal,8);
    }
    for(let i=1;i<=3;i++)box([0,H+.071,t0+i*(t1-t0)*.221],[U*1.67,.041,.067],night);
    if(kind==='service'){
      const d=(t1-t0)*.704,z=t0+.18+d/2;
      for(const s of sides)box([.254+s*.216,H+.129,z],[.049,.067,d],metal);
      for(let i=0;i<9;i++)box([.254,H+.13,z+d*(i-4)/9],[.414,.041,.029],steel);
      box([-.334,H+.186,z],[.426,.176,d*.61],trim);
    }
    if(kind==='rover'){
      for(let i=-2;i<=2;i++){
        const x=i*.213;
        rod([x,H+.074,t1-.306],[x,H+.074,t1-.193],.087,night,12);
        rod([x,H+.074,t1-.193],[x,H+.074,t1-.181],.064,ice,12);
      }
    }
  }
  if(oneOf('minibus','medevac','prison','riotVan')){
    const z=t0+(t1-t0)*.339;
    loft('y',[[H-.019,0,z,.529,.661],[H+.123,0,z,.48,.56],
      [H+.148,0,z,.446,.519]],steel,14,.32);
    for(let i=-4;i<=4;i++)box([0,H+.15,z+i*.1],[.692,.008,.05],night);
  }
  if(!car&&!truck){
    for(const s of sides){
      // Painted marks follow the inclined glazing plane. The segmented
      // rescue pulse and coastal fleet sun are geometry, not an external decal.
      const mark=(u,v)=>sidePoint(s,u,v,.017);
      if(kind==='medevac'){
        const center=mark(.28,.62);
        const point=(a,r)=>mark(.28+r*Math.cos(a)/(z1-z0),.62+r*Math.sin(a)/(T-D));
        for(let i=0;i<6;i++){
          const a=tau*i/6;
          quad(center,point(a-.28,.311),point(a+.28,.311),point(a+.46,.071),trim);
        }
        line([[.156,.583],[.246,.583],[.265,.669],[.286,.517],[.304,.583],[.402,.583]]
          .map(([u,v])=>sidePoint(s,u,v,.03)),.013,pearl);
      }else if(oneOf('cargoVan','service','security')){
        for(let i=0;i<14;i++){
          const point=a=>mark(.29+.085*Math.cos(a),.487+.216*Math.sin(a));
          tri(mark(.29,.487),point(i*Math.PI/14),point((i+1)*Math.PI/14),honey);
        }
        for(const v of [.398,.45]){
          line([[.118,v],[.212,v+.017],[.281,v-.014],[.372,v+.014],[.466,v]]
            .map(([u,v])=>mark(u,v)),.018,trim,5);
        }
      }
      if(enclosed){
        const edge=(u,v)=>sidePoint(s,u,v,.023);
        line([edge(.041,.193),edge(.041,.872),edge(.60,.872),
          edge(.60,.193),edge(.041,.193)],.008,steel,5);
        line([edge(.553,.279),edge(.553,.394)],.022,carbon);
      }
      if(offroad||armoured){
        for(let j=0;j<4;j++)box([s*(W+.009),floor+.169+j*.039,0],
          [.032,.02,(A-arch)*1.391],steel);
      }
    }
  }
  if(!truck)return {near,cabin};

  // Commercial bodies share the cab and the reinforced flat deck. Leave a
  // gap for the back of the cab and the cargo container's hinge hardware.
  const tail=-.46*L,head=z0-.174,z=(head+tail)/2,d=head-tail,b=B+.067;
  box([0,b-.057,z],[W*1.994,.107,d],steel);
  for(const s of sides){
    box([s*W,b-.054,z],[.037,.123,d],carbon);
    for(let k=0;k<8;k++)box([s*(W+.023),b-.048,tail+d*(k+.5)/8],[.01,.036,.094],signal);
    line([[s*(X+.032),B+.24,z0-.09],[s*(X+.032),H-.169,z0-.09],
      [s*(X+.032),H+.067,z0-.136]],.05,steel,9);
  }
  if(kind==='tanker'){
    const r=W*.791,y=b+r+.103;
    loft('z',[
      [tail,0,y,.461*r,.461*r],[tail+.053,0,y,.762*r,.762*r],
      [tail+.165,0,y,.943*r,.943*r],[tail+.325,0,y,r,r],
      [head-.329,0,y,r,r],[head-.16,0,y,.934*r,.934*r],
      [head-.043,0,y,.694*r,.694*r],[head,0,y,.398*r,.398*r]
    ],metal,28);
    for(let i=0;i<5;i++){
      const a=tail+.354+(d-.708)*i/4;
      rod([0,y,a-.038],[0,y,a+.038],r+.008,i%2?trim:steel,28);
      box([0,b+.1,a],[W*1.253,.203,.116],carbon);
    }
    for(const s of sides){
      for(let i=0;i<2;i++){
        const a=i*.223,b=a+.16;
        const p=(t,Z)=>[s*(r+.013)*Math.cos(t),y+(r+.013)*Math.sin(t),Z];
        quad(p(a,tail+.311),p(b,tail+.311),p(b,head-.305),p(a,head-.305),i?paint:trim);
      }
      line([[s*.37,y+r-.12,tail+.33],[s*.37,y+r+.166,tail+.33],
        [s*.37,y+r+.166,head-.37],[s*.37,y+r-.12,head-.37]],.024,steel);
      line([[s*.191,b+.064,tail-.137],[s*.191,y+r+.094,tail-.137],
        [s*.191,y+r+.094,tail+.223],[s*.191,y+r-.025,tail+.339]],.026,steel);
    }
    for(const a of [-.24,0,.24]){
      rod([0,y+r-.053,z+a*d],[0,y+r+.085,z+a*d],.208,steel,16);
      rod([0,y+r+.085,z+a*d],[0,y+r+.119,z+a*d],.224,trim,16);
    }
    for(let i=0;i<8;i++)box([0,b+.164+i*.226,tail-.135],[.41,.039,.037],metal);
  }else if(kind==='industrial'){
    // Open tipper, sloped inner walls, raised lip and exposed braces.
    const bottom=b+.168,top=H-.153;
    box([0,b+.11,z],[W*1.604,.142,d-.19],carbon);
    for(const s of sides){
      const a=[s*.794*W,bottom,tail+.088],c=[s*.982*W,top,tail];
      const q=[s*.794*W,bottom,head-.19],r=[s*.982*W,top,head];
      quad(a,c,r,q,paint);line([c,r],.065,trim);
      for(let i=0;i<=6;i++)line([mix(a,q,i/6),mix(c,r,i/6)],.051,trim,5);
      const end=(p)=>[0,p[1],p[2]];
      quad(a,c,end(c),end(a),paint);quad(q,r,end(r),end(q),paint);
    }
    for(const a of [tail,head])box([0,top,a],[W*1.959,.095,.105],trim);
    for(let i=-3;i<=3;i++)box([i*.264,(top+bottom)/2,tail+.018],[.081,top-bottom,.093],trim);
  }else if(kind==='truck'){
    // Open produce bed with slatted crates and webbing straps.
    for(let i=0;i<3;i++)for(const s of sides){
      const x=s*W*.429,a=z+(i-1)*d*.294;
      const h=i===1?.93:.734;
      box([x,b+h/2,a],[W*.784,h,d*.262],i===1?trim:bronze);
      for(let k=0;k<5;k++)box([s*.827*W,b+.088+k*h/5,a],[.037,.05,d*.258],honey);
      for(const e of sides)box([x+e*W*.304,b+h+.008,a],[.054,.031,d*.263],night);
      line([[0,b+h+.026,a],[s*.865*W,b+h+.026,a],[s*W,b,a]],.032,carbon,5);
    }
    for(const s of sides){
      for(let i=0;i<3;i++)box([s*W,b+.073+.15*i,z],[.041,.103,d],paint);
      for(let i=0;i<5;i++)box([s*(W+.021),b+.247,z+(i-2)*d*.244],[.047,.54,.093],steel);
      box([0,b+.227,z+s*d*.494],[W*2,.453,.06],paint);
    }
  }else{
    // Reefer, continuous corner rails, pressed flutes and twin locking bars.
    const h=H-b+.093;
    box([0,b+h/2,z],[W*1.883,h,d],pearl);
    for(const s of sides){
      for(let i=0;i<23;i++){
        const a=tail+d*(i+.5)/23;
        box([s*W*.949,b+h/2,a],[.042,h-.104,.076],i>14&&i<19?trim:pearl);
      }
      for(const y of [b+.048,b+h-.048])box([s*W*.967,y,z],[.074,.095,d+.012],paint);
      for(const a of [tail,head])box([s*W*.959,b+h/2,a],[.082,h,.077],paint);
      for(const x of [.181,.755]){
        rod([x*s,b+.063,tail-.035],[x*s,b+h-.067,tail-.035],.024,steel,8);
        for(const v of [.124,.444,.872])box([x*s,b+v*h,tail-.04],[.124,.068,.066],steel);
      }
      box([s*.49,b+.441*h,tail-.052],[.294,.047,.044],night);
      for(let i=0;i<3;i++){
        const a=z+(i-1)*.349;
        const corner=(u,v)=>[s*(W*.982),b+h*v,a+u];
        quad(corner(-.471,.307),corner(-.21,.307),corner(.343,.708),corner(.082,.708),i===1?trim:paint);
      }
    }
    box([0,b+h/2,tail-.009],[.018,h,.027],carbon);
  }
}
