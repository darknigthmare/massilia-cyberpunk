// Massilia 2197. Workshop props only, sharing the camera rig's palm and
// light pivots. The visual cassette lives on the second rigid node.
function buildRadeArsenal(m,id) {
  const finishes={
    pistol:   ['#65d7d2','#187073','#bbc9c6'],
    pacifier: ['#73bfe8','#edebe0','#26578a'],
    blade:    ['#f05b74','#a32f47','#d6d2c7'],
    smg:      ['#46d6c7','#209f92','#d1d8cc'],
    rifle:    ['#dc8a4d','#bf5d28','#d6b88a'],
    shotgun:  ['#c86d49','#854230','#c48d5a'],
    sniper:   ['#84aeb7','#83969c','#d6ddd8'],
    arc:      ['#a6e5ff','#e1e2d9','#3a6699'],
    sibylle:  ['#a98df4','#573d87','#c5bfe3'],
    nocturne: ['#d15a9b','#512940','#97708c'],
    brasier:  ['#ff7045','#cd4a27','#efa845'],
    choeur:   ['#8ed0ff','#304b88','#b4dde5'],
    lacydon:  ['#4bbbc7','#157a81','#e3b362'],
    breach:   ['#e19b55','#db9137','#f7dec3']
  };
  if(!Object.hasOwn(finishes,id))throw Error('Unknown Rade prop '+id);
  const [color,paint,trim]=finishes[id], {mat,group}=m;
  const lamp=mat(color,.21,.08,1.32,'glass'), lens=mat(color,.16,.42,.28,'glass');
  const coat=mat(paint,.37,.31,0,'paint'), enamel=mat(trim,.32,.44,0,'paint');
  const brass=mat('#d8914c',.28,.79,0,'brushed'), steel=mat('#879199',.31,.84,0,'brushed');
  const bright=mat('#dfe7df',.23,.83,0,'brushed'), iron=mat('#4a5361',.39,.74,0,'brushed');
  const frame=mat('#29313d',.41,.63,0,'brushed'), carbon=mat('#272934',.49,.18,0,'carbon');
  const rubber=mat('#191e26',.78,.01,0,'rubber'), voids=mat('#0e121a',.91);
  const wrap=mat('#3d3840',.63,.02,0,'leather'), sides=[-1,1], {cos,sin,PI}=Math;
  const tau=2*PI;
  // Author in millimetres. Horizontal plate outlines are ordered [z,y].
  const mm=p=>p.map(x=>x*.001);
  const box=(x,y,z,w,h,d,c,rot)=>m.box(mm([x,y,z]),mm([w,h,d]),c,rot);
  const rod=(a,b,r,c,n=12,r2=r)=>m.rod(mm(a),mm(b),r*.001,c,n,r2*.001);
  const hose=(p,r,c,n=8)=>m.tube(p.map(mm),r*.001,c,n);
  const ring=(x,y,z,r,w,c,n=20)=>m.ring(mm([x,y,z]),[0,0,1],r*.001,w*.001,c,n,6);
  const drum=(x,y,z,r,d,c,n=20)=>rod([x-d/2,y,z],[x+d/2,y,z],r,c,n);
  const axis=(z,end,r,c,y=25,x=0,n=16,r2=r)=>rod([x,y,z],[x,y,end],r,c,n,r2);
  const shell=(rows,c,e=.52,n=12)=>m.loft('z',rows.map(mm),c,n,e);
  function panel(path,width,c,x=0,bevel=2,edge=c){
    const cy=path.reduce((sum,p)=>sum+p[1],0)/path.length;
    const cz=path.reduce((sum,p)=>sum+p[0],0)/path.length;
    const half=width/2,b=Math.min(bevel,half*.9);
    const rims=[];
    for(const side of sides){
      const center=mm([x+side*half,cy,cz]),rim=[],face=[];
      for(const [z,y] of path){
        const scale=1-b/Math.max(1,Math.hypot(y-cy,z-cz));
        face.push(mm([x+side*half,cy+(y-cy)*scale,cz+(z-cz)*scale]));
        rim.push(mm([x+side*(half-b),y,z]));
      }
      for(let i=0;i<rim.length;i++){
        const j=(i+1)%rim.length;
        m.tri(center,face[i],face[j],c);
        if(b)m.quad(face[i],rim[i],rim[j],face[j],edge);
      }
      rims.push(rim);
    }
    for(let i=0;i<path.length;i++){
      const j=(i+1)%path.length;
      m.quad(rims[0][i],rims[1][i],rims[1][j],rims[0][j],c);
    }
  }
  function bolt(x,y,z,r=3.3) {
    const s=Math.sign(x);
    drum(x,y,z,r,2.4,steel,8);
    drum(x+s*1.35,y,z,r*.58,.64,voids,6);
  }
  function fins(x,y,z,count,step,height,tilt,c=voids) {
    for(let i=0;i<count;i++)box(x,y,z+i*step,2,height,step*.57,c,[tilt,0,0]);
  }
  // Hull numbers are embossed in seven-segment enamel on the side plates.
  function numerals(x,y,z,num) {
    for(const [i,d] of String(num).padStart(2,'0').split('').entries()){
      const mask=[63,6,91,79,102,109,125,7,127,111][+d];
      const bars=[[0,6],[3,3],[3,-3],[0,-6],[-3,-3],[-3,3],[0,0]];
      for(let j=0;j<7;j++){
        if(!(mask & (1<<j)))continue;
        const [u,v]=bars[j];
        box(x,y+v,z+Math.sign(x)*(u+(i-.5)*9),.8,u?5:1.28,u?1.28:5.5,enamel);
      }
    }
  }
  function grip(){
    const rows=[[-153,0,-12,21,30],[-146,0,-12,23,31],[-136,0,-10,21,27],
      [-112,0,-5,19,25],[-75,0,3,18,24],[-48,0,7,21,29],[-23,0,10,23,34],[-9,0,8,21,34]];
    m.loft('y',rows.map(mm),carbon,14,.64);
    for(const s of sides){
      panel([[-37,-142],[8,-140],[30,-55],[13,-42],[-14,-50]],5,wrap,s*18,1.4);
      for(let i=0;i<9;i++){
        box(21*s,-131+9*i,-12+i*2,2,4.1,30,rubber,[.16,0,0]);
      }
      bolt(21*s,-136,-22,3);
      bolt(21*s,-55,13,3);
    }
    if(id==='blade')return;
    hose([[0,-55,16],[0,-66,41],[0,-67,66],[0,-57,80],[0,-24,87],[0,-11,75]],6,iron,8);
    hose([[0,-51,45],[0,-46,50],[0,-34,54],[0,-21,48],[0,-14,44]],4,brass);
  }
  function core(length,width,height,number){
    const w=width/2;
    panel([[-60,-12],[-42,-30],[length-20,-30],[length,-7],[length,height-14],
      [length-17,height],[-45,height],[-60,height-16]],width,frame,0,5,iron);
    shell([[-54,0,height-3,w-7,5],[-45,0,height-2,w-1,10],
      [length-8,0,height-2,w-1,10],[length+2,0,height-5,w-7,5]],coat,.38);
    for(const s of sides){
      panel([[-53,9],[-46,height-8],[length-17,height-8],[length-6,13],
        [length-22,1],[44,1],[30,-15],[-25,-15]],5,coat,s*w,1.7);
      panel([[-42,12],[-34,height-16],[38,height-16],[28,8],[-36,8]],3,carbon,s*(w+3),1);
      numerals(s*(w+4.8),22,9,number);
      fins(s*(w+5),22,-32,4,6,16,-.28,iron);
      box(s*(w+3),height-14,(length+28)*.5,2,3,length-64,lamp);
      bolt(s*(w+3),-6,17);
      bolt(s*(w+3),15,length-26);
      bolt(s*(w+3),1,-31);
      panel([[55,-10],[72,-19],[length-8,-19],[length-1,-9]],5,steel,s*(w-1),1);
    }
    // Rear status window and flanking retainers are visible to the rider.
    box(0,20,-60,width-12,31,5,iron);
    box(0,22,-63,width-19,18,2,voids);
    for(let i=-2;i<=2;i++)box(i*5,22,-64.3,3,i===0?12:7,1,lamp);
    for(const s of sides)axis(-64,-60,2.2,brass,8,s*(w-10),8);
  }
  function cassette(z,size,tilt=0) {
    group('fork');
    const end=-size, center=z+tilt;
    m.loft('y',[[end,0,center,21,32],[end+9,0,center,23,35],
      [end+17,0,center,21,30],[-58,0,z,20,28],[-14,0,z,20,29]].map(mm),iron,12,.44);
    for(const s of sides){
      panel([[z-24,-36],[z+24,-36],[center+23,end+23],[center-24,end+23]],4,
        carbon,s*20,1);
      hose([[23*s,-45,z-12],[23*s,-58,z-12],[23*s,end+32,center-12]],2,lamp,6);
      hose([[23*s,-45,z+8],[23*s,-58,z+8],[23*s,end+32,center+8]],3,steel,6);
    }
    box(0,end+7,center,49,10,69,coat);
    group('frame');
  }
  function stock(back,solid) {
    const end=-back;
    if(solid){
      panel([[end,-53],[end+2,28],[end+27,43],[-43,43],[-40,-5],
        [-104,-8],[end+27,-53]],65,frame,0,6,iron);
      shell([[end+20,0,31,30,15],[end+45,0,40,36,17],
        [-112,0,41,34,16],[-65,0,35,26,8]],carbon,.64);
      for(const s of sides){
        panel([[end+12,-35],[end+13,26],[-81,25],[-104,4],[end+37,-35]],5,
          coat,s*32,1.5);
        fins(s*35,14,end+42,5,11,15,-.5);
        bolt(s*35,-22,end+28);
      }
    }else{
      for(const s of sides){
        const x=s*19;
        hose([[x,24,-48],[x,25,end+28],[x,10,end+13],[x,-40,end+11]],8,iron);
        rod([x,-41,end+10],[x,-12,-45],6,frame,8);
        rod([x,32,end+35],[x,32,-71],3,enamel,8);
      }
    }
    panel([[end-10,-49],[end-13,17],[end-6,36],[end+17,35],[end+16,-55],[end-1,-61]],
      69,rubber,0,4);
    for(let i=0;i<7;i++)box(0,-44+i*10,end-11,61,5,6,carbon);
    for(const s of sides)box(s*35,-5,end+7,2,48,3,lamp);
  }
  function halo(z,y,r,c=frame) {
    box(0,y-r-6,z,r*1.55,16,30,iron);
    ring(0,y,z,r,4.8,c,18);
    ring(0,y,z-4,r-2,1.2,lamp,18);
    for(const s of sides)box(s*r,y,z,8,5,15,steel);
    box(0,y-r+3,z,3,7,3,lamp);
  }
  function port(z,r,x=0,y=25,c=steel){
    axis(z-r*1.37,z-4,r,c,y,x,12);
    axis(z-5,z,r*1.05,frame,y,x,12);
    axis(z,z+.4,r*.75,voids,y,x);
    ring(x,y,z,r*.85,r*.078,c,16);
    axis(z+.4,z+.9,r*.44,lens,y,x);
  }
  function bridge(z,end,w,y,h,c){
    shell([[z,0,y,w*.74,h*.84],[z+15,0,y,w,h],[end-18,0,y,w,h],
      [end,0,y,w*.83,h*.7]],c,.39);
    for(const s of sides){
      const count=Math.floor((end-z-40)/16);
      fins(s*w,y,z+22,count,16,h*.96,-.37);
      box(s*w,y-h*.62,(z+end)/2,2.2,2.9,end-z-44,steel);
      bolt(s*w,y,z+11);bolt(s*w,y,end-13);
    }
  }
  function rail(z,end,y,w=30){
    box(0,y,z+(end-z)/2,w,6,end-z,frame);
    const n=Math.floor((end-z)/12);
    for(let i=0;i<n;i++)box(0,y+4,z+6+i*12,w+6,5,7,iron);
  }
  group('frame');
  grip();
  if(id==='blade'){
    // Éclat's folded ribbon and asymmetrical basket guard.
    panel([[-46,12],[-14,-29],[49,-30],[89,-6],[97,29],[34,59],[-21,54]],46,carbon,0,6,iron);
    shell([[-54,0,24,16,14],[-30,0,26,25,24],[39,0,24,27,19],[91,0,17,14,18]],coat,.58);
    for(const s of sides){
      const x=22*s;
      hose([[x,-136,12],[x,-125,55],[x,-102,72],[x,-55,90],[x,11,101],
        [x,52,84],[x,73,53]],6.5,iron);
      hose([[x,-122,43],[x,-99,64],[x,-56,83],[x,10,94],[x,49,78]],2.5,lamp);
      drum(x,17,11,23,11,iron);
      drum(28*s,17,11,17,5,voids);
      m.ring(mm([31*s,17,11]),[1,0,0],.014,.002,lamp,20,6);
      drum(31*s,17,11,9,6,brass,8);
      drum(35*s,17,11,5,3,rubber,6);
      for(let j=0;j<6;j++){
        const a=tau*j/6;
        bolt(28*s,17+19*cos(a),11+19*sin(a),2.3);
      }
    }
    const edge=[[76,1,1.05],[107,6,1],[147,14,.91],[218,22,.80],
      [307,29,.72],[392,40,.63],[473,58,.51],[536,85,.33],[606,132,.008]];
    for(const s of sides){
      const sections=edge.map(([z,y,w])=>[
        [0,y-18*w,z],[s*7*w,y-4*w,z],[s*10*w,y+21*w,z],
        [s*10*w,y+32*w,z],[s*3*w,y+43*w,z],[0,y+44*w,z]
      ].map(mm));
      const lanes=[bright,steel,frame,iron,lamp];
      for(let i=1;i<sections.length;i++)for(let j=0;j<lanes.length;j++){
        const a=sections[i-1],b=sections[i];
        m.quad(a[j],a[j+1],b[j+1],b[j],lanes[j]);
      }
      const trace=edge.map(([z,y,w])=>mm([s*10.4*w,y+24*w,z]));
      m.tube(trace,edge.map(row=>.00252*row[2]),lamp,6);
      for(let i=0;i<8;i++)
        box(s*(10.3-i*.26),31+i*.93,119+12*i,1.5,10,3.8,coat,[-.42,0,0]);
    }
    for(let i=0;i<5;i++){
      const z=100+29*i;
      panel([[z,47],[z+29,45+i*2],[z+39,61+i*2],[z+10,64+i*2]],10,frame,0,2,steel);
    }
    box(0,-153,-12,43,9,58,iron);
    box(0,-158,-12,28,2,45,coat);
    return;
  }

  if(['pistol','nocturne','pacifier'].includes(id)){
    const peace=id==='pacifier', stealth=id==='nocturne';
    core(peace?138:165,peace?66:54,peace?51:45,peace?1:stealth?3:12);
    group('fork');
    m.loft('y',[[-170,0,-13,22,32],[-165,0,-13,25,34],[-153,0,-12,24,32],
      [-148,0,-12,17,23],[-99,0,-8,15,20]].map(mm),iron,12,.54);
    box(0,-161,-13,50,5,66,coat);
    box(0,-160,-46,24,3,2,lamp);
    group('frame');
    if(peace){
      // A ceramic rescue tool with a floating blue pulse inside a halo.
      shell([[105,0,25,29,32],[130,0,25,41,43],[156,0,25,38,38],
        [175,0,25,27,28]],coat,.75,18);
      axis(158,206,23,frame);
      for(const z of [173,202])ring(0,25,z,37,5.4,enamel,22);
      ring(0,25,187,32,3.3,lamp);
      for(let i=0;i<6;i++){
        const a=tau*i/6;
        const x=36*cos(a),y=25+36*sin(a);
        rod([x,y,144],[x,y,213],5.3,steel,8);
        rod([x,y,208],[x,y,221],6.1,coat,10,4);
      }
      m.oval(mm([0,25,204]),mm([21,21,15]),lens,16,9);
      ring(0,25,212,19,1.8,lamp);
      for(const s of sides){
        drum(s*35,19,89,20,9,enamel);
        box(s*40,19,89,2,23,6,coat);
        box(s*40,19,89,2,6,23,coat);
      }
      halo(-9,84,17,enamel);
    }else{
      const end=stealth?334:223;
      axis(141,end-9,16,steel);
      bridge(114,193,25,23,28,stealth?carbon:coat);
      if(stealth){
        shell([[175,0,25,20,20],[194,0,25,27,25],[308,0,25,27,25],
          [318,0,25,22,21]],carbon,.71,10);
        for(const z of [195,205,292,302])ring(0,25,z,26,2,coat,14);
        for(const s of sides){
          box(s*27,25,250,2.4,6,75,enamel);
          box(s*27.9,25,249,1.7,2,60,lamp);
        }
        rail(-26,113,55);
      }else{
        shell([[60,0,-17,22,12],[127,0,-27,24,18],[168,0,-21,23,12]],iron);
        rail(84,163,-43,26);
        for(const s of sides)fins(s*29,21,67,6,8,14,.28);
      }
      port(end,stealth?21:18);
      for(const s of sides){
        box(s*14,58,-32,11,15,25,iron);
        box(s*13,60,-45,4.2,5,2,lamp);
      }
      box(0,59,158,9,16,18,iron);
      box(0,61,148,4,8,3,lamp);
    }
    return;
  }

  switch(id) {
    case 'smg':
      core(169,70,53,9);
      stock(166,false);
      cassette(121,205,28);
      bridge(144,253,36,19,38,coat);
      axis(235,300,17,iron);
      for(const z of [261,276])ring(0,25,z,19,3.6,enamel,14);
      port(314,19);
      rail(103,240,64);
      halo(7,86,20);
      for(const s of sides){
        hose([[s*31,-15,163],[s*33,-66,211],[s*29,-66,229],[s*27,-10,229]],7,frame);
        panel([[91,-22],[158,-23],[151,-54],[101,-54]],6,coat,s*23,2,steel);
        box(s*27,-36,125,2,3,32,lamp);
      }
      break;
    case 'rifle':
      core(205,78,59,47);
      stock(254,true);
      cassette(136,181,37);
      bridge(172,397,35,22,40,coat);
      rail(86,322,67);
      halo(11,101,25);
      axis(367,515,16,steel);
      for(const z of [393,405,458])ring(0,25,z,19,3.4,iron);
      port(513,24);
      shell([[195,0,-22,27,7],[227,0,-32,30,17],[353,0,-30,29,16],[382,0,-14,24,9]],carbon);
      for(const s of sides){
        fins(s*29,-31,236,10,11,19,.25,iron);
        hose([[s*26,-7,309],[s*24,-8,374],[s*15,11,428],[s*11,11,452]],4,iron);
      }
      break;
    case 'shotgun':
      core(223,85,58,12);
      stock(278,true);
      axis(192,572,26,frame);
      axis(182,476,21,steel,-24);
      for(const y of [25,-24])for(const z of [236,412,469])ring(0,y,z,y>0?27:21,4,brass,18);
      bridge(247,406,38,-13,42,wrap);
      for(let i=0;i<9;i++){
        const z=266+i*15;
        box(0,-53,z,62,7,8,frame);
        for(const s of sides)box(s*38,-15,z,4,67,8,iron);
      }
      port(583,30);
      rail(-19,156,69);
      for(const s of sides){
        for(let i=0;i<4;i++){
          const z=71+i*30;
          rod([48*s,-17,z],[48*s,37,z],12,coat,12);
          rod([48*s,31,z],[48*s,43,z],13,brass,12);
          rod([48*s,43,z],[48*s,44,z],7,frame,10);
        }
      }
      cassette(142,111);
      break;
    case 'sniper': {
      core(243,68,54,6);
      stock(307,false);
      cassette(158,121,-8);
      bridge(182,461,30,22,33,coat);
      axis(433,772,17,iron);
      axis(475,717,19,carbon);
      for(const z of [469,488,691,703])ring(0,25,z,19,2.5,steel);
      port(798,26);
      rail(-23,312,65);
      // Long two-tone optical hood, twin braces and recessed glass.
      const eye=119;
      for(const z of [24,146]){
        box(0,86,z,39,36,26,iron);
        ring(0,eye,z,27,5,frame);
        for(const s of sides)bolt(20*s,81,z,4);
      }
      axis(-64,200,23,frame,eye);
      axis(-93,-42,33,rubber,eye);
      axis(186,226,24,coat,eye,0,20,39);
      axis(223,280,39,iron,eye);
      for(const z of [-96,282]){
        const r=z<0?32:38;
        axis(z-3,z+3,r,voids,eye);
        ring(0,eye,z,r-4,4,enamel);
        m.oval(mm([0,eye,z]),mm([r-7,r-7,5]),lens,20,8);
        ring(0,eye,z,r-9,1.5,brass,24);
      }
      for(const z of [-77,-68,238,251])ring(0,eye,z,z<0?33:39,2,brass,20);
      drum(0,eye,90,20,75,iron);
      rod([0,135,90],[0,157,90],18,rubber,16);
      rod([0,153,90],[0,155,90],19,enamel,16);
      for(const s of sides){
        drum(39*s,eye,90,14,5,brass,16);
        hose([[s*26,-1,395],[s*37,-28,372],[s*47,-49,204]],7,iron);
        rod([s*47,-49,214],[s*48,-51,190],11,rubber);
      }
      break;
    }
    case 'arc':
      core(195,83,63,7);
      stock(231,false);
      cassette(131,156,9);
      halo(25,109,29,coat);
      // Suspended arc across an open cage, with four swept ceramic fins.
      axis(167,510,9,lamp);
      for(let i=0;i<4;i++){
        const a=tau*(i+.5)/4, x=cos(a), y=sin(a);
        const at=(d,z)=>[x*d,25+y*d,z];
        hose([at(39,156),at(58,219),at(61,395),at(39,481),at(23,532)],11,coat,10);
        hose([at(54,180),at(68,225),at(70,397),at(47,486)],3,enamel);
        rod(at(32,208),at(32,437),4.4,brass);
      }
      for(const z of [206,251,296,341,386,431]){
        ring(0,25,z,48,5,iron,18);
        ring(0,25,z+6,44,2.4,lamp,18);
        ring(0,25,z-7,47,2.3,brass,18);
      }
      port(537,26,0,25,enamel);
      break;
    case 'sibylle':
      core(176,76,58,6);
      cassette(130,131);
      stock(189,false);
      shell([[103,0,21,28,30],[137,0,25,50,47],[223,0,26,55,48],
        [271,0,22,41,37],[300,0,25,25,23]],coat,.89,18);
      axis(278,379,21,carbon);
      port(383,22);
      for(const s of sides){
        const x=s*48;
        panel([[139,10],[163,53],[231,65],[320,45],[241,22],[193,5]],18,enamel,x,4,steel);
        hose([[s*57,26,153],[s*57,38,211],[s*48,43,296],[s*26,37,347]],4,lamp);
        drum(s*54,39,191,19,15,iron,16);
        drum(s*63,39,191,15,5,voids,16);
        drum(s*66,39,191,10,5,lens,16);
        drum(s*69,39,191,5,3,lamp,12);
      }
      box(0,76,54,58,26,62,frame);
      m.oval(mm([0,96,55]),mm([33,24,46]),enamel,18,10);
      axis(-2,33,19,iron,97);
      ring(0,97,-2,15,2,lamp);
      m.oval(mm([0,97,-4]),mm([13,13,5]),lens,16,8);
      break;
    case 'brasier':
      core(235,100,66,9);
      stock(295,true);
      group('fork');
      drum(0,-96,167,76,140,carbon,24);
      for(const s of sides){
        drum(s*70,-96,167,71,12,coat,24);
        drum(s*78,-96,167,56,7,iron,24);
        m.ring(mm([82*s,-96,167]),[1,0,0],.045,.0037,lamp,28,5);
        drum(s*86,-96,167,29,12,brass,10);
        drum(s*93,-96,167,16,6,frame,8);
        for(let i=0;i<8;i++)bolt(s*78,-96+63*sin(i*PI/4),167+63*cos(i*PI/4),4.8);
      }
      group('frame');
      bridge(187,292,62,25,60,coat);
      for(let i=0;i<6;i++){
        const x=41*cos(i*PI/3), y=25+41*sin(i*PI/3);
        axis(254,542,15,iron,y,x);
        axis(292,437,12,brass,y,x);
        port(555,16,x,y);
      }
      for(const z of [303,420,492]){
        ring(0,25,z,57,7,frame,24);
        ring(0,25,z+8,56,3,coat,24);
      }
      for(const s of sides){
        hose([[s*35,51,33],[s*39,115,75],[s*39,118,184],[s*35,70,206]],9,iron);
        rod([s*39,118,94],[s*39,118,171],14,rubber,10);
      }
      break;
    case 'choeur':
      core(173,90,53,88);
      cassette(126,148);
      stock(184,false);
      halo(3,98,25,enamel);
      axis(147,362,38,iron);
      for(let i=0;i<5;i++){
        const z=188+40*i,r=42+i*7;
        axis(z-12,z+6,r,coat,25,0,24,r+10);
        ring(0,25,z+6,r+8,3.8,steel,24);
        ring(0,25,z+11,r+4,2.9,lamp,24);
      }
      axis(348,399,48,voids,25,0,24,76);
      for(let i=0;i<4;i++)ring(0,25,399+i*3,67-15*i,4,i%2?lamp:enamel,28);
      m.oval(mm([0,25,408]),mm([20,20,9]),lens,16,9);
      for(const s of sides)rod([46*s,26,135],[72*s,26,346],5,brass);
      break;
    case 'lacydon':
      core(195,76,53,16);
      cassette(133,155,-7);
      stock(243,true);
      bridge(169,298,42,21,41,coat);
      axis(260,442,22,iron);
      for(const s of sides){
        const x=s*39;
        panel([[208,39],[262,66],[441,49],[465,33],[362,27],[240,17]],15,
          enamel,x,3,brass);
        panel([[199,-18],[274,-52],[402,-25],[416,-11],[308,3],[249,2]],
          13,coat,x,3,steel);
        hose([[x,-26,248],[x,-35,268],[x,-10,405],[s*17,13,434]],4,lamp);
        fins(s*47,43,264,7,11,17,.36);
      }
      for(const z of [318,368,418])ring(0,25,z,24,3,enamel,16);
      port(458,24);
      rail(-12,163,64);
      halo(46,102,24);
      break;
    case 'breach':
      core(179,107,68,4);
      cassette(133,144,14);
      stock(149,false);
      bridge(152,266,64,25,67,coat);
      for(const x of [-29,29])for(const y of [-3,53]){
        axis(203,322,25,iron,y,x);
        ring(x,y,281,24,3,brass,14);
        port(333,25,x,y);
      }
      for(const s of sides){
        panel([[191,-54],[217,-69],[287,-49],[318,79],[297,108],[225,93]],
          14,frame,s*62,4,steel);
        panel([[210,-46],[227,-49],[258,-42],[289,78],[230,79]],6,coat,s*69,2);
        fins(s*72,40,234,4,13,50,-.27);
        bolt(73*s,69,240,6);
        bolt(73*s,-28,240,6);
        box(62*s,103,260,11,11,26,iron);
      }
      rail(-15,144,80,54);
      break;
  }
}
