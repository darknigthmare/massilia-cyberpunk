// Face and swept hair sculpted in millimetres about the head pivot.
function buildCigaleHead(m) {
  const {mat, group, tri} = m;
  const {PI, sin, cos, abs, sqrt, exp, min, max, hypot} = Math;
  const tau = 2 * PI;
  const point = ([x,y,z]) => [x/1000, 1.605+y/1000, .010+z/1000];
  const scale = a => a.map(x => x/1000);
  const ell = (p,r,c,n=12,l=7,rotation) => m.oval(point(p),scale(r),c,n,l,rotation);
  const loop = (o,d,r,t,c,n=17) => m.ring(point(o),d,r/1000,t/1000,c,n,6);
  const line = (pts,r,c,s=6) =>
    m.tube(pts.map(point),Array.isArray(r) ? scale(r) : r/1000,c,s,false);
  const ramp = (a,b,t) => a + t*(b-a);
  const gaussian = (u,v) => exp(-u*u-v*v);
  const range = (n,f) => Array.from({length:n+1},(_,i) => f(i/n,i));
  const stroke = (n,f,r,c,s) => line(range(n,f),range(n,r),c,s);
  const wave = (array,t) => {
    const x=t*(array.length-1), i=min(Math.floor(x),array.length-2), f=x-i;
    const a=array[max(0,i-1)], b=array[i], c=array[i+1], d=array[min(array.length-1,i+2)];
    return b.map((v,k) => v+.5*f*(c[k]-a[k]+f*(2*a[k]-5*v+4*c[k]-d[k]+f*(3*(v-c[k])+d[k]-a[k]))));
  };
  const lock = (p,n,r,c,s=6) => stroke(n,t=>wave(p,t),r,c,s);

  // A continuous normal field over each patch keeps cheeks, lid rims and
  // lips smooth even where the knot spacing changes around small features.
  function patch(nx,ny,fn,material,flip=false,seam=false) {
    const rows=range(ny,(v,j)=>range(nx,(u,i)=>fn(u,v,i,j)));
    const normals=rows.map((row,j)=>row.map((_,i)=>{
      const left=row[i ? i-1 : seam ? nx-1 : 0], right=row[i<nx ? i+1 : seam ? 1 : nx];
      const below=rows[max(0,j-1)][i], above=rows[min(ny,j+1)][i];
      const a=right[0]-left[0], b=right[1]-left[1], c=right[2]-left[2];
      const x=above[0]-below[0], y=above[1]-below[1], z=above[2]-below[2];
      const n=[b*z-c*y,c*x-a*z,a*y-b*x], len=hypot(...n)||1;
      return n.map(v=>v*(flip?-1:1)/len);
    }));
    const coords=rows.map(row=>row.map(point));
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const a=coords[j][i],b=coords[j][i+1],c=coords[j+1][i+1],d=coords[j+1][i];
      const na=normals[j][i],nb=normals[j][i+1],nc=normals[j+1][i+1],nd=normals[j+1][i];
      const col=typeof material==='function'?material(i,j):material;
      if(flip){
        tri(a,d,c,col,[na,nd,nc]);
        tri(a,c,b,col,[na,nc,nb]);
      }else{
        tri(a,b,c,col,[na,nb,nc]);
        tri(a,c,d,col,[na,nc,nd]);
      }
    }
  }

  const flesh=mat('#bf7f61',.60,0,0,'skin'), shell=mat('#b77159',.61,0,0,'skin');
  const blush=mat('#945044',.66), crease=mat('#70372f',.65), shadow=mat('#482225',.67);
  const ink=mat('#251923',.49), brow=mat('#41272a',.63,0,0,'hair');
  const hair=['#17151c','#211c23','#30242a','#423038','#534044'].map(hex=>mat(hex,.42,.05,0,'hair'));
  const brass=mat('#e3a15a',.28,.83), red=mat('#b74524',.30,.56,0,'paint');
  const gunmetal=mat('#343441',.33,.73,0,'brushed'), enamel=mat('#191e29',.34,.28);
  const diode=mat('#5de8e3',.24,.12,1.3);

  group('head');
  // Horizontal skull sections, chin to crown. Columns after height are
  // breadth radius, depth at temple, forehead, occiput and bridge relief.
  const skull=[
    [-110, 4, 61, 65, 58,0],[-108,17,56,77,35,0],[-102,28,44,83,10,0],
    [-93,41,27,85,-17,0],[-83,49,13,84,-34,0],[-76,52, 6,84,-42,0],
    [-67,55, 2,86,-50,0],[-61,57,0,88,-56,0],[-51,60,-1,88,-65,0],
    [-47,61,-1,88,-69,1],[-44,61.8,-1,88,-71,5],[-42,62.4,-1,88,-73,10],
    [-40,63,-1,88,-74,14],[-37,64,-1,88,-76,18],[-34,65,-1,88,-78,20],
    [-30,66.3,-1,88,-80,18.5],[-25,67.6,-1,88,-83,16],[-19,69,-1,87,-86,14],
    [-13,69,-1,86,-88,12],[-8,69,-1,85,-90,10],[-3,69,-1,84,-92,9],
    [  2,69,-1,84,-94,7],[  7,69,-1,85,-95,5],[ 12,69,-2,87,-96,3],
    [ 18,69,-3,88,-97,1],[ 25,69,-4,87,-97,0],[ 33,70,-5,86,-97,0],
    [ 44,70,-6,84,-96,0],[ 53,70,-7,81,-94,0],[ 62,69,-7,77,-91,0],
    [ 73,66,-7,71,-87,0],[ 84,60,-7,62,-80,0],[ 94,51,-8,51,-69,0],
    [104,39,-9,36,-56,0],[111,27,-9,22,-42,0],[116,13,-9, 6,-25,0],
    [117, 1,-9,-8,-10,0]
  ];
  function section(y){
    let i=1;
    while(i<skull.length-1&&skull[i][0]<y)i++;
    const a=skull[i-1],b=skull[i];
    return a.map((v,k)=>ramp(v,b[k],(y-a[0])/(b[0]-a[0])));
  }
  function front(x,y,row=section(y)){
    const [,w,z,depth]=row, q=abs(x), u=min(1,q/w);
    const edge=max(0,1-u*u), fade=min(1,edge*3);
    const cheek=5*gaussian((q-40)/20,(y+21)/15) - 2.1*gaussian((q-45)/11,(y+52)/17);
    const orbit=-6.5*gaussian((q-31)/16,(y-1)/11)+2*gaussian((q-29)/21,(y-14)/8);
    const bridge=row[5]*exp(-(x*x)/((y < -40 ? 5.8 : 9.4)**2));
    const nose=8.4*gaussian((q-11.7)/5.2,(y+38)/5.4) + 1.2*gaussian((q-4)/2.5,(y+51)/5.8);
    const mouth=3.2*gaussian(x/24,(y+61)/12)-1.6*gaussian((q-24)/4.7,(y+59)/5);
    return z+(depth-z)*edge**.43+fade*(cheek+orbit+bridge+nose+mouth);
  }
  // Subdivide the midface more densely than the hidden back of the skull.
  const angles=[...range(44,t=>Math.asin((t-.5)*1.84)),
    ...range(16,t=>ramp(Math.asin(.92),tau-Math.asin(.92),t)).slice(1)];
  patch(angles.length-1,skull.length-1,(_,__,i,j)=>{
    const a=angles[i], row=skull[j], [y,w,z,,rear]=row, x=sin(a)*w;
    return [x,y,cos(a)>0 ? front(x,y,row) : z+(z-rear)*cos(a)];
  },flesh,false,true);
  ell([0,-107,60],[14,3.4,12],flesh);
  m.loft('y',[
    [1.415,0,-.055,.057,.054],[1.437,0,-.050,.052,.050],
    [1.465,0,-.041,.048,.047],[1.490,0,-.032,.047,.045],
    [1.522,0,-.020,.049,.050],[1.558,0,-.012,.054,.059],
    [1.590,0,-.010,.054,.052]
  ],flesh,24);

  // The lid opening cuts the iris and the pupil. Neither is a ball placed
  // on top of the eye. The lens curves along the orbital surface.
  const white=mat('#f6e3d3',.29), star=mat('#fff9df',.18,0,.55);
  const iris=[mat('#272220',.3),mat('#684431',.31),mat('#ac733b',.27),mat('#211719',.23)];
  for(const s of [-1,1]){
    const face=(x,y,h=0)=>[s*x,y,front(x,y)+h];
    const lids=u=>{
      const arch=max(0,1-u*u)**.81, base=2.1*u+.6;
      return [base-4.3*arch,base+5.68*arch*(1-.21*u)];
    };
    const eye=(u,y,h=0)=>{
      const x=31.7+16*u;
      return face(x,y,.72+4.1*(1-u*u)-.026*(y-.6-2.1*u)**2+h);
    };
    patch(20,6,(a,b)=>{
      const u=1.998*a-.999;
      return eye(u,ramp(...lids(u),b));
    },white,s<0);
    const gaze=31.7+.6*s, eyeY=1.92;
    for(const [i,r] of [6.85,6.13,4.75,3.48].entries()){
      patch(14,2,(a,b)=>{
        const angle=(a-.5)*3.10,x=gaze+r*sin(angle),u=(x-31.7)/16;
        const [floor,ceil]=lids(u),h=r*cos(angle);
        const y=ramp(max(floor,eyeY-h),min(ceil,eyeY+h),b);
        return eye(u,y,.17+i*.12);
      },iris[i],s<0);
    }
    for(const [dx,dy,r] of [[-2.1,2.15,1.12],[2.2,-1.2,.42]]){
      ell(eye((gaze+dx*s-31.7)/16,eyeY+dy,.82),[r,r,.52],star,8,5);
    }
    for(const upper of [0,1]){
      const rim=(t,h=0)=>{
        const u=2*t-1;
        return eye(u,lids(u)[upper],h);
      };
      // Roll the upper and lower lids into the socket, then edge the
      // opening with a fine line that tapers at the tear duct.
      patch(16,4,(u,v)=>{
        const [x,y,z]=rim(u), yy=y+(upper?5.4:-4.2)*v*(.2+.8*sin(PI*u)**.48);
        const depth=ramp(z,front(x,yy)-.4,v)+1.25*sin(PI*v);
        return [x,yy,depth];
      },upper?shell:flesh,!!upper===(s<0));
      stroke(16,t=>rim(t,.44),t=>.16+(upper?1.02:.30)*sin(PI*t)**.54,upper?ink:crease,5);
    }
    stroke(11,t=>{
      const u=t*1.76-.85;
      return face(31.7+u*16,lids(u)[1]+4.85*(.35+.65*sin(PI*t)**.46),1.1);
    },t=>.05+.28*sin(PI*t),blush,5);
    lock([eye(.52,lids(.52)[1],.9),eye(.84,lids(.84)[1],.75),
      eye(1,lids(1)[1],.8),face(52,5,.84)],7,t=>.91-.84*t,ink,5);
    // A gently asymmetric tapered brow with individual guard hairs.
    const arch=(t)=>[13+41*t,16.7+4.7*sin(PI*t)-1.1*t+1.25*s*sin(PI*t)];
    patch(16,3,(t,v)=>{
      const [x,y]=arch(t);
      const w=.18+2.85*(1-t)**.7*(1-.77*exp(-t*23));
      return face(x,y+(v*2-1)*w,.82+.55*sin(PI*v));
    },brow,s<0);
    for(let k=0;k<5;k++){
      const t=.02+.15*k,[x,y]=arch(t);
      lock([face(x,y-1,1.1),face(x+1.8,y+.9,1.55),face(x+5,y+2.7,1)],
        3,u=>.36-.30*u,ink,4);
    }
    stroke(9,t=>face(5.2+9.1*t,-42+1.9*sin(PI*t)+.5*t,.55),
      t=>.18+1.1*sin(PI*t)**.8,shadow,6);
    stroke(7,t=>face(15.1+1.8*sin(t*PI),-42+6*t,.52),t=>.04+.35*sin(t*PI),blush,4);
  }

  const upperLip=mat('#9f4344',.45,0,0,'skin'), lowerLip=mat('#c46459',.36,0,0,'skin');
  const seamY=u=>-62.8+3.12*u*u+.4*sin(2*PI*abs(u))+.92*u;
  for(const upper of [false,true]){
    patch(24,5,(a,v)=>{
      const u=2*a-1,x=u*23.8, f=max(.005,1-u*u)**.76;
      const size=upper?4.6+1.69*gaussian((abs(u)-.29)/.21,0):6.0;
      const y=seamY(u)+(upper?1:-1)*size*v*f;
      const z=front(x,y)+.34+f*(2.65*(1-v)+(upper?1.2:1.85)*sin(v*PI));
      return [x,y,z];
    },upper?upperLip:lowerLip,!upper);
  }
  stroke(24,t=>{
    const u=2*t-1,x=u*23.8,y=seamY(u);
    return [x,y,front(x,y)+.74+2.68*(1-u*u)**.76];
  },t=>.12+.54*sin(PI*t)**.5,shadow,5);
  ell([40,-34,front(40,-34)+.2],[.77,.76,.64],crease,8,4);

  // Outer helix, recessed concha, antihelix and paired lobes. Only the
  // left ear has an in-ear transceiver and a temple contact.
  for(const s of [-1,1]){
    const side=(x,y,z)=>[x*s,y,z];
    ell(side(68,-17,-2),[10,27,14],flesh,14,10,[-.18,0,-s*.18]);
    ell(side(72,-11,-3),[7.4,18,9.5],blush,12,7,[-.18,0,-s*.14]);
    ell(side(67,-38,2),[8,8.6,8],flesh,10,6);
    lock([[73,-8,9],[76,4,4],[76,7,-5],[74,2,-14],[73,-14,-15],
      [72,-26,-10],[71,-34,-4],[70,-40,1]].map(([x,y,z])=>side(x,y,z)),16,
      t=>ramp(2.8,1.7,t),flesh,7);
    lock([[78,-22,-3],[80,-13,-6],[80,-7,-5],[78,-2,0]].map(p=>side(...p)),
      8,t=>1.1+sin(t*PI),shell,6);
    ell(side(76,-20,7),[3.2,4,3],flesh,8,5);
    loop(side(69,-47,3),[1,.07,.18],7.8,1.25,brass,15);
    ell(side(75,-37,2),[2.9,3,2.9],brass,9,5);
  }
  const speaker=[78,-18,2];
  m.rod(point([74,-18,2]),point([83,-18,2]),.0085,gunmetal,18,.0074);
  loop(speaker,[1,0,0],8.5,1.1,red);
  loop([83.25,-18,2],[1,0,0],5.8,.94,brass,15);
  ell([84,-18,2],[1.46,4.6,4.6],enamel,12,7);
  ell([85.4,-18,2],[.6,1.4,1.4],diode,8,4);
  lock([[80,-18,7],[78,-19,13],[74,-14,23],[67,-14,34],[61,-18,47]],
    12,t=>ramp(1.85,.6,t),gunmetal);
  lock([[79,-16,9],[77,-17,14],[73,-13,23],[68,-13,34],[62,-17,47]],
    11,t=>ramp(.65,.32,t),brass,5);
  for(let i=0;i<3;i++){
    const x=60-i*1.8,y=-18+i*.85;
    ell([x,y,front(x,y)+.62],[1,.77,1.5],i===2?diode:gunmetal,8,4);
  }

  // A radial hairline rising above the brow and breaking at the temples.
  // Use the same skull sections, including the nape, to anchor every root.
  function roots(angle){
    const a=abs(Math.atan2(sin(angle),cos(angle)));
    const keys=[[0,57],[.31,61],[.63,56],[.85,46],[1,37],
      [1.14,30],[1.28,8],[1.36,-7],[1.49,2],[1.68,5],[1.89,-23],[2.2,-46],[PI,-61]];
    let i=1;
    while(a>keys[i][0]&&i<keys.length-1)i++;
    const [x,y]=keys[i-1],[u,v]=keys[i];
    return ramp(y,v,(a-x)/(u-x))+3.6*sin(3*angle);
  }
  function cap(a,t){
    const q=sin(t*PI/2), y=ramp(roots(a),117,q);
    const row=section(y),[,w,z,,rear]=row, x=w*sin(a);
    const depth=cos(a)>0?front(x,y,row):z+(z-rear)*cos(a);
    const fill=3.1+12.8*(1-exp(-t*16))*(.88+.16*sin(5*a+.7)+.08*sin(13*a));
    const lift=fill*cos(t*PI/2);
    return [x+sin(a)*lift,y+q*fill,depth+cos(a)*lift];
  }
  patch(40,14,(u,v)=>cap((u-.5)*tau,v),hair[0],false,true);
  ell([0,124,-9],[22,6,25],hair[1],12,6);
  // Flow from brow to crown, then taper into the gathering band.
  // Alternating ridges carry a fine contrasting strand.
  for(const s of [-1,1]){
    for(let j=0;j<8;j++){
      const a=.055+j*.175+s*.033, t=j/7;
      const pts=[cap(s*a,.004),cap(s*a,.105),cap(s*(a+.09),.27),
        [s*(8+64*sin(t*1.53)),118-74*t*t,17+12*cos(t*PI)],
        [s*(13+57*sin(t*1.52)),125-69*t*t,-21],
        [s*(12+44*sin(t*1.5)),109-53*t*t,-65],
        [s*(8+13*t),80-10*t,-96]];
      lock(pts,11,u=>1+6.9*sin(PI*u)**.55,hair[1+(j%3===1?1:0)],5);
      const highlights=pts.map(([x,y,z],i)=>[x+s*(2+6*t),y+(i>2?6:2)*(1-t),z+(i<3?3:-2)]);
      if(j%2)lock(highlights,11,u=>.24+sin(PI*u),hair[2+j%2],4);
    }
    // Locks above the temples cross the denser crown and nape layers.
    for(let j=0;j<2;j++){
      const sweep=[[69,11,27],[79,21,12],[83,32,-13],[76,45,-40],
        [61,53,-67],[39,68,-89],[17,74,-96]];
      lock(sweep.map(([x,y,z])=>[x*s,y+j*10,z]),12,
        t=>.58+4.75*sin(PI*t)**.65,hair[1+j],5);
    }
    for(let j=0;j<6;j++){
      const a=1.36+j*.235;
      const [x,y,z]=cap(s*a,.037);
      const pts=[[x,y,z],
        [s*(75-4*j),y+12,z-21],
        [s*(74-4*j),y+39,-43-j*8],
        [s*(58-4*j),y+63+j*4,-77-j*5],
        [s*(36-2*j),65-j*4,-92-j*2],
        [s*(13-2*j),72-j*2,-98]];
      lock(pts,10,t=>1+6.2*sin(t*PI)**.65,hair[j%2],5);
    }
  }

  // Windblown locks at the hairline and separate fine flyaways. The left
  // cheek remains visible from the cover angle.
  const wisps=[
    [[-22,66,75],[19,65,89],[50,50,76],[64,21,59],[60,-4,65],[55,-33,67],[63,-54,47]],
    [[-30,66,68],[-48,53,79],[-56,23,70],[-53,7,75],[-58,-21,65],[-72,-36,33]],
    [[40,68,56],[54,52,66],[65,28,59],[71,3,34],[73,-25,28],[68,-41,39]],
    [[-40,66,54],[-53,48,64],[-69,16,43],[-70,-8,40],[-69,-40,30],[-82,-56,-5]],
    [[7,60,77],[33,71,83],[61,64,62],[75,42,35],[81,31,-10]],
    [[-36,61,75],[-26,100,70],[14,130,25],[47,127,-31],[57,103,-60]]
  ];
  wisps.forEach((points,i)=>{
    lock(points,15,t=>.24+(i<4?3.7:1.7)*(1-t)**.7,hair[1],5);
    const wispy=points.map(([x,y,z],j)=>[x+2+3*sin(i+j),y+4*cos(j+1),z+2.2]);
    lock(wispy,14,t=>.17+.72*(1-t),hair[3],4);
  });
  // Lower sideburns partly frame the ears, visible below the swept mass.
  for(const s of [-1,1]){
    lock([[s*62,41,44],[s*68,19,37],[s*69,0,26],[s*70,-15,24]],
      10,t=>.64+5.3*(1-t),hair[0],6);
  }
  ell([0,75,-87],[36,30,28],hair[1],14,9);
  m.rod(point([0,76,-92]),point([0,80,-113]),.026,enamel,22,.023);
  for(const [y,z,r,c] of [[76,-96,26,brass],[78,-103,25,red],[80,-110,24,brass]])
    loop([0,y,z],[0,-.2,1],r,1.66,c,17);

  // Locks are combed together at the root. Free ends spiral with different
  // amplitudes and lengths so the tail keeps its silhouette when animated.
  group('hair');
  const tail=t=>[
    -26*t-9*sin(PI*t)+12*t*t*sin(6*t),
    78+35*sin(2*PI*t)*exp(-1.35*t)-89*t+8*t*sin(2*PI*t+.5),
    -104-204*t
  ];
  stroke(17,tail,t=>.8+(18+14*sin(t*PI*1.32))*(1-t)**.72,hair[0],9);
  for(let k=0;k<11;k++){
    const angle=k*tau/11,len=.85+.15*sin(2.64*k+1.3);
    const strand=t=>{
      const [x,y,z]=tail(t*len), a=angle+.49*sin(5*t-.2);
      const radius=13+12*sin(t*PI)+6*t;
      return [x+cos(a)*radius+8*t*sin(7*t+angle),
        y+sin(a)*(radius+6*t)+t*t*(15*cos(t*8+angle)-11+28*sin(2*angle)),
        z+5*t*sin(t*6+angle)];
    };
    stroke(17,strand,t=>.22+(9.7+4.8*sin(t*PI*1.5))*(1-t)**.73,hair[k%3],5);
    if(k%2===0){
      stroke(14,t=>{
        const [x,y,z]=strand(t);
        return [x+6*cos(angle),y+6*sin(angle)+8*t*sin(6*t),z-8*t];
      },t=>.19+1.42*(1-t),hair[3],4);
    }
  }
  for(const points of [
    [[8,91,-111],[17,118,-146],[36,90,-192],[17,63,-230],[5,76,-268],[-14,42,-312]],
    [[-15,83,-113],[-42,100,-142],[-32,58,-190],[-57,-2,-225],[-40,-10,-272],[-60,-39,-288]],
    [[-3,72,-113],[8,44,-140],[15,-15,-165],[5,-43,-198],[14,-75,-242]],
    [[-3,87,-110],[-3,124,-131],[5,123,-155],[-8,91,-183],[-9,79,-231]]
  ]) lock(points,16,t=>.20+1.92*(1-t),hair[2],5);
  group('frame');
}
