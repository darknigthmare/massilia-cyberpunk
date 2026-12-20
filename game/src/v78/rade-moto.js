// Rade — five chassis derived from the Cigale. Riding position, controls
// and steering pivot stay in the pilot's coordinate system (metres).
function buildRadeMoto(m,kind,spec) {
  const {group,mat,loft,tube,rod,box,ring}=m;
  const courier=kind==='courierBike', cruiser=kind==='cruiserBike';
  const trail=kind==='offroadBike', police=kind==='policeBike', trike=kind==='trike';
  const [base,shadow,edge,line,light]={
    courierBike:['#ffc12b','#183050','#ffe169','#f15b2e','#fff594'],
    cruiserBike:['#9d2538','#321b28','#da5243','#d49450','#ffbd5b'],
    offroadBike:['#a4d52c','#163132','#effb99','#4b8986','#bcff45'],
    policeBike:['#ecf5f9','#142345','#879ab7','#2342ae','#347fff'],
    trike:['#eb5229','#293146','#ff9442','#1b999b','#51ffea']
  }[kind];
  const paint=c=>mat(c,.24,.53,0,'paint');
  const coat=paint(base),dark=paint(shadow),trim=paint(edge),stripe=paint(line);
  const led=mat(light,.19,.3,1.55,'glass'), lens=mat('#ebfcff',.14,.28,2.1,'glass');
  const brake=mat('#fa2a21',.16,.22,1.7,'glass'), smoke=mat('#192b39',.12,.62,0,'glass');
  const black=mat('#1e212b',.43,.5,0,'carbon'), tread=mat('#292b30',.86,0,0,'rubber');
  const steel=mat('#bdc6ce',.22,.91,0,'brushed'), brass=mat('#df9e55',.3,.77,0,'brushed');
  const hide=mat('#552f27',.66,.08,0,'leather'), strap=mat('#2a1c1d',.56,.09,0,'leather');
  const sides=[-1,1], r=spec.wheelRadius, h=spec.wheelbase*.5;
  const dr=r-.33, dz=h-.73, lift=2*Math.max(0,dr);
  const shell=makeCigaleMesh();
  buildCigaleBike(shell);
  const split=shell.vertices*16;
  buildCigaleWheels(shell);
  const src=shell.finish();
  function enamel(i) {
    const tex=src[i+7],red=Math.round(src[i+8]*255);
    if(tex===4){
      if(red===56)return coat;
      if(red===37)return dark;
      if(red===83)return trim;
    }
    if(tex===8&&red===55)return led;
    if(tex===0&&red===21)return stripe;
    if(tex===0&&red===52)return led;
    if(cruiser&&tex===2&&red===38)return hide;
    return src.subarray(i+7,i+16);
  }
  // Jacobian of the local stretch in YZ. Normals follow the inverse
  // transpose, including the shear that changes the angle of the fork.
  const unit=t=>Math.max(0,Math.min(1,t));
  let node=-1;
  for(let i=0;i<src.length;i+=48){
    if(node!==src[i+3])group(m.names[node=src[i+3]]);
    const wheel=i>=split, sign=src[i+2]>0?1:-1;
    const pair=wheel&&trike&&sign<0, color=enamel(i);
    const points=[], normals=[];
    for(let k=i;k<i+48;k+=16){
      let x=src[k],y=src[k+1],z=src[k+2];
      let a=1,b=0,c=0,d=1;
      if(wheel){
        a=d=(r-(trail&&node>=2?.012:0))/.33;
        y=r+(y-.33)*a;
        z=sign*h+(z-sign*.73)*a;
        if(pair)x-=.345;
      }else if(node===1){
        const t=Math.max(0,(.91-y)/.58);
        const u=unit((z-.55)/.15),v=unit((y-.55)/.16);
        const rise=Math.max(0,lift-.02);
        a+=-(t>0?dr/.58:0)+(v>0&&v<1?rise*u/.16:0);
        b=u>0&&u<1?rise*v/.15:0;
        c=t>0?-dz/.58:0;
        y+=dr*t+rise*u*v;
        z+=dz*t;
      }else if(z<-.34){
        const u=unit((-z-.34)/.34),v=unit((y-.43)/.28);
        const dy=dr+(lift-dr)*v;
        a+=v>0&&v<1?(lift-dr)*u/.28:0;
        b=u<1?-dy/.34:0;
        d+=u<1?dz/.34:0;
        y+=dy*u;
        z-=dz*u;
      }
      const nx=(a*d-b*c)*src[k+4],ny=d*src[k+5]-c*src[k+6],nz=a*src[k+6]-b*src[k+5];
      const len=Math.hypot(nx,ny,nz)||1;
      points.push([x,y,z]); normals.push([nx/len,ny/len,nz/len]);
    }
    m.tri(...points,color,normals);
    if(pair){
      for(const p of points)p[0]+=.69;
      m.tri(...points,color,normals);
    }
  }

  // Rounded pressed cases, each with a separate overhanging lid and seal.
  function casework(x,y,z,w,t,l,body,lid) {
    const row=(dy,k)=>[y+dy,x,z,w*k,l*k];
    loft('y',[row(0,.82),row(.035,.96),row(t-.04,1),row(t-.03,.96)],body,20,.32);
    loft('y',[row(t-.031,.97),row(t-.019,.97)],black,16,.31);
    loft('y',[row(t-.02,1.013),row(t+.013,1.013),row(t+.036,.91)],lid,20,.3);
  }
  group('frame');
  if(courier){
    // Isothermal box, anodised bumpers, reflective corner tabs and
    // envelope motif. Leave a gap behind the rider for torso articulation.
    box([0,.999,-.845],[.502,.043,.481],black);
    casework(0,1.015,-.845,.27,.374,.25,coat,dark);
    box([0,1.427,-.845],[.34,.009,.29],stripe);
    box([0,1.201,-1.094],[.406,.173,.013],dark);
    for(const s of sides){
      tube([[s*.137,.891,-.646],[s*.21,.949,-.697],[s*.21,.992,-.963]],.017,steel,8);
      rod([s*.179,1.263,-1.105],[0,1.161,-1.105],.009,trim,6);
      rod([s*.179,1.138,-1.105],[s*.065,1.197,-1.105],.006,coat,6);
      box([s*.174,1.364,-1.096],[.046,.086,.016],black);
      box([s*.174,1.366,-1.106],[.032,.04,.008],steel);
      box([s*.268,1.189,-.845],[.013,.105,.38],dark);
      box([s*.273,1.187,-.845],[.011,.019,.287],led);
      for(const t of sides){
        box([s*.238,1.198,-.845+t*.225],[.049,.293,.051],stripe);
        box([s*.238,1.228,-.845+t*.226],[.051,.045,.053],trim);
      }
      box([s*.184,1.075,-1.094],[.081,.02,.018],brake);
    }
  }
  if(police||cruiser){
    for(const s of sides){
      const x=s*.279,z=-h+.006,y=police?.559:.49;
      tube([[s*.127,.844,z+.216],[x,.813,z+.16],[x,.758,z-.173],[s*.122,.873,z-.179]],.019,steel,8);
      casework(x,y,z,.107,.31,.267,police?coat:hide,police?dark:strap);
      box([x,y+.209,z-.263],[.138,.041,.016],brake);
      if(police){
        box([s*.384,y+.179,z],[.01,.102,.434],stripe);
        for(let i=-2;i<=2;i++)
          box([s*.391,y+.179,z+i*.077],[.005,.047,.034],trim,[-.57,0,0]);
        rod([x,y+.34,z-.153],[x,1.023,z-.153],.02,black,10);
        for(const [dy,w,c] of [[0,.047,black],[.023,.043,led],[.066,.046,steel],[.079,.039,led]]){
          const p=z-.153;
          rod([x,1.023+dy,p],[x,1.023+dy+(c===led?.047:.023),p],w,c,12);
        }
      }else{
        for(const t of sides){
          const p=z+t*.121;
          box([s*.383,y+.166,p],[.015,.269,.046],strap);
          box([s*.392,y+.17,p],[.008,.051,.056],brass);
          box([s*.397,y+.17,p],[.006,.032,.038],strap);
          rod([s*.273,y+.33,p],[s*.371,y+.294,p],.019,strap,8);
        }
        tube([[s*.201,y+.212,z-.285],[s*.411,y+.212,z-.285],[s*.411,y+.094,z-.25],
          [s*.411,y+.094,z+.242],[s*.39,y+.198,z+.285],[s*.191,y+.284,z+.28]],.012,steel,8);
      }
    }
    if(police){
      rod([.194,.895,-.924],[.194,1.55,-1.024],.006,black,7,.003);
      rod([.194,1.53,-1.021],[.194,1.57,-1.027],.007,led,7);
    }else{
      // Pillion backrest and ivory sidewalls.
      for(const s of sides)tube([[s*.117,.83,-.874],[s*.134,1.021,-.978],
        [s*.127,1.187,-1.009],[0,1.213,-1.009]],.014,steel,9);
      loft('y',[[1.039,0,-.979,.113,.028],[1.073,0,-.979,.146,.041],
        [1.186,0,-1,.143,.044],[1.217,0,-1,.108,.028]],hide,16,.5);
      const ivory=mat('#e4d7b4',.63,.02,0,'rubber');
      for(const f of sides){
        group(f>0?'wheelF':'wheelR');
        for(const s of sides)ring([s*(f>0?.068:.124),r,f*h],[1,0,0],.786*r,.012,ivory,48,6);
      }
    }
  }
  if(trike){
    // Common axle. Both rear contact circles rotate around the same X axis.
    rod([-.37,r,-h],[.37,r,-h],.052,steel,18);
    rod([-.15,r,-h],[.15,r,-h],.102,black,18);
    for(const s of sides){
      const x=s*.345;
      tube([[s*.164,.385,-.378],[s*.174,r,-h],[s*.21,.638,-.886],
        [s*.416,.686,-.917]],.032,black,10);
      rod([s*.17,r,-h],[s*.17,.724,-.59],.028,steel,10);
      rod([s*.17,.482,-.68],[s*.17,.724,-.59],.04,stripe,10);
      tube([[s*.116,.76,-.596],[x,.725,-.606],[x,.686,-.913],[s*.131,.787,-.957]],.029,steel,10);
      casework(x,.658,-h,.152,.172,.29,black,coat);
      box([x,.763,-1.04],[.221,.056,.011],dark);
      box([x,.769,-1.048],[.19,.022,.008],brake);
      for(let j=0;j<4;j++)box([s*.495,.749,-.85+j*.066],[.012,.076,.033],stripe,[.43,0,0]);
      for(const side of sides){
        const p=x+side*.078;
        rod([p,.923,-.988],[p,.923,-.546],.067,dark,14);
        for(const z of [-.932,-.602])rod([p,.923,z],[p,.923,z+.035],.073,steel,14);
        rod([p,.923,-.997],[p,.923,-.988],.047,stripe,12);
        rod([p,.923,-1],[p,.923,-.997],.028,led,12);
      }
    }
  }
  if(trail){
    // Staggered three-lane tread, with the contact row at the spec radius.
    for(const f of sides){
      const w=f>0?.073:.128;
      group(f>0?'wheelF':'wheelR');
      for(let j=0;j<36;j++)for(const lane of [-1,0,1]){
        const a=(j+(lane?.48:0))*Math.PI/18, q=r-(lane?.027:.01);
        box([lane*.61*w,r+q*Math.cos(a),f*h+q*Math.sin(a)],
          [.55*w,.02,.042],tread,[a,0,0]);
      }
    }
    group('frame');
    for(const s of sides){
      tube([[s*.133,.668,.296],[s*.245,.616,.281],[s*.25,.379,.285],
        [s*.194,.281,.185],[s*.133,.271,-.079]],.019,trim,10);
      rod([s*.249,.425,.284],[s*.132,.445,.152],.014,steel,8);
      tube([[s*.131,.923,-.62],[s*.215,1.098,-.739],[s*.215,1.147,-.984],
        [s*.128,1.088,-1.045]],.014,black,8);
    }
    for(const z of [-.8,-.909])rod([-.216,1.119,z],[.216,1.119,z],.012,steel,8);
    group('fork');
    loft('z',[[.59,0,.888,.086,.033],[.794,0,.905,.118,.043],[1.013,0,.878,.123,.022],
      [1.117,0,.85,.063,.01]],coat,16,.5);
    for(const s of sides){
      tube([[s*.192,.987,.392],[s*.217,1.022,.505],[s*.389,1.016,.498],
        [s*.411,1.001,.456],[s*.378,1.005,.338]],.012,steel,8);
      box([s*.302,1.021,.504],[.184,.079,.031],dark);
      box([s*.302,1.027,.521],[.166,.036,.012],coat);
    }
  }
  if(police||cruiser){
    group('fork');
    const y=police?1.311:1.168;
    loft('y',[[.894,0,.684,.133,.043],[.974,0,.66,.217,.048],
      [y-.042,0,.554,.184,.023],[y,0,.544,.128,.012]],smoke,24,.7);
    for(const s of sides){
      tube([[s*.112,.871,.517],[s*.213,.974,.66],[s*.183,y-.042,.554],
        [s*.128,y,.544],[0,y+.004,.544]],.009,police?dark:steel,8);
      rod([s*.065,.87,.582],[s*.207,.876,.69],.023,steel,8);
      const x=s*.19;
      rod([x,.878,.642],[x,.878,.731],.065,police?dark:steel,16);
      rod([x,.878,.731],[x,.878,.74],.054,police?led:lens,16);
      ring([x,.878,.74],[0,0,1],.055,.006,police?steel:brass,18,6);
    }
    if(police){
      box([0,.993,.707],[.341,.069,.023],coat);
      box([0,.994,.72],[.264,.034,.01],stripe);
    }
  }
  group('frame');
}
