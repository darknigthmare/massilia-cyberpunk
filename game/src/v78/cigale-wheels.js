// Axle coordinates match the streetBike contact circles. Angles start at the
// top of each wheel and progress towards the nose. All dimensions are metres.
function buildCigaleWheels(m) {
  const {mat,group,tri,quad,rod,box}=m;
  const tau=2*Math.PI, axisY=.33;
  const tread=mat('#242730',.81,0,0,'rubber');
  const cut=mat('#141820',.96,0,0,'rubber');
  const wall=mat('#20242b',.68,0,0,'rubber');
  const stamp=mat('#444953',.79,0,0,'rubber');
  const graphite=mat('#313944',.27,.79,0,'paint');
  const alloy=mat('#545f6e',.33,.85,0,'brushed');
  const bright=mat('#a8b0b5',.28,.92,0,'brushed');
  const rotor=mat('#919398',.43,.86,0,'brushed');
  const dark=mat('#242a34',.46,.6);
  const carbon=mat('#282e39',.36,.23,0,'carbon');
  const bronze=mat('#bf7a38',.32,.66,0,'brushed');
  const orange=mat('#bc5427',.29,.39,0,'paint');
  const enamel=mat('#141e29',.27,.45,0,'paint');
  const aqua=mat('#34ddeb',.26,.37,.53);
  const sides=[-1,1];

  // Smooth outward normals on the rubber and machined surfaces. Leave the
  // cut faces flat so their edges remain readable in moving highlights.
  function face(a,b,c,d,material,flip=false) {
    if(flip)[b,d]=[d,b];
    tri(a.p,b.p,c.p,material,[a.n,b.n,c.n]);
    tri(a.p,c.p,d.p,material,[a.n,c.n,d.n]);
  }

  for(const front of [false,true]){
    const z=front?.73:-.73, w=front?.073:.128, rimWidth=w*.835;
    const pos=(x,r,a)=>[x,axisY+r*Math.cos(a),z+r*Math.sin(a)];
    function point(x,r,a,tilt){
      return {p:pos(x,r,a),n:[Math.sin(tilt),Math.cos(tilt)*Math.cos(a),Math.cos(tilt)*Math.sin(a)]};
    }
    function pin(x,end,r,a,radius,material,n=8){
      rod(pos(x,r,a),pos(end,r,a),radius,material,n);
    }

    group(front?'wheelF':'wheelR');
    const repeats=front?16:18, steps=6, pitch=tau/repeats;
    const crown=front?.042:.048;
    const radius=u=>axisY-crown*Math.pow(u,2.4);
    const slope=u=>Math.atan(2.4*crown*Math.pow(u,1.4)/w);

    for(const side of sides){
      // Two sweeping rain channels per pitch, a long one and a short one.
      // Each has a recessed V section. Their ends taper into the smooth
      // crown and shoulder; the centre line shares vertices on both halves.
      const rows=[0,.055,.29,.52,.72,.875,.95];
      function patch(i,j){
        const u=rows[i], col=j%steps;
        const stagger=side*.109*Math.min(1,u*3);
        const phase=(front?.52:.75)*(u+.065*Math.sin(5*u))+stagger;
        const depth=col===1&&i>0&&i<6?.0037:col===4&&(i===3||i===4)?.0027:0;
        const delta=[0,.022,.044,.48,.5,.52][col];
        const a=pitch*(Math.floor(j/steps)+phase+delta);
        return point(side*w*u,radius(u)-depth,a,side*slope(u));
      }
      const profile=rows.map((_,i)=>Array.from({length:steps*repeats+1},(_,j)=>patch(i,j)));
      for(let i=0;i<rows.length-1;i++){
        for(let j=0;j<steps*repeats;j++){
          const a=profile[i][j],b=profile[i][j+1],c=profile[i+1][j+1],d=profile[i+1][j];
          const groove=j%steps<2||((j%steps===3||j%steps===4)&&i>=2&&i<=4);
          if(groove){
            if(side>0)quad(a.p,b.p,c.p,d.p,cut);else quad(a.p,d.p,c.p,b.p,cut);
          }else face(a,b,c,d,tread,side<0);
        }
      }

      // Continue from the same vertices as the last tread row to keep the
      // flexing sidewall watertight. Tilt is the meridian normal in radians.
      let last=profile.at(-1);
      const phase=(front?.52:.75)*(.95+.065*Math.sin(5*.95))+side*.109;
      // A smooth sidewall needs half the angular samples of the cut tread.
      // Stitch two adjacent shoulder edges to each sidewall edge, without
      // T-junctions. The new row reuses the same phase as the tread.
      const intervals=repeats*steps/2;
      for(const [u,r,t] of [[.992,.274,1.36],[1,.256,1.57],[.96,.239,2.05],[.812,.218,2.48]]){
        const next=Array.from({length:intervals+1},(_,j)=>point(side*w*u,r,pitch*(phase+j*2/steps),side*t));
        for(let j=0;j<intervals;j++){
          if(last.length===next.length){
            face(last[j],last[j+1],next[j+1],next[j],wall,side<0);
          }else{
            const a=last[2*j],b=last[2*j+1],c=last[2*j+2],d=next[j+1],e=next[j];
            face(a,b,d,e,wall,side<0);
            if(side>0)tri(b.p,c.p,d.p,wall,[b.n,c.n,d.n]);
            else tri(b.p,d.p,c.p,wall,[b.n,d.n,c.n]);
          }
        }
        last=next;
      }
      // Raised mould marks, including three slanted bars at the balance mark.
      const mark=(r,a)=>pos(side*(w*(.96+.04*(r-.239)/.017)+.00065),r,a);
      for(let k=0;k<3;k++){
        for(let i=0;i<6;i++){
          const a=k*tau/3+.032*i,high=i<3?.249:.246;
          quad(mark(.240,a),mark(.240,a+.019),mark(high,a+.037),mark(high,a+.018),stamp);
        }
      }
      // Rolled lips, turned pinstripe and a deep barrel. The lip covers the
      // tyre bead; the metallic bevels are surfaces rather than overlay lines.
      const lip=[[rimWidth-.011,.228,.0],[rimWidth,.228,.35],[rimWidth+.003,.225,1.5],
        [rimWidth+.003,.221,1.65],[rimWidth,.218,2.82],[0,.211,Math.PI]];
      let prior;
      for(let i=0;i<lip.length;i++){
        const [x,r,t]=lip[i];
        const row=Array.from({length:49},(_,j)=>point(side*x,r,tau*j/48,side*t));
        if(prior)for(let j=0;j<48;j++){
          const material=[null,graphite,alloy,bronze,graphite,dark][i];
          face(prior[j],prior[j+1],row[j+1],row[j],material,side<0);
        }
        prior=row;
      }
      // Two short enamel inlays break up the rim and reveal angular motion.
      for(const start of [.32,3.18]){
        for(let i=0;i<5;i++){
          const a=start+i*.07,x=side*(rimWidth+.00365);
          quad(pos(x,.2207,a),pos(x,.225,a),pos(x,.225,a+.07),pos(x,.2207,a+.07),aqua);
        }
      }
    }

    // Paired swept spokes. Each section is an octagon in the plane normal
    // to the radial direction, with machined facets on both outer edges.
    function blade(rows){
      let prev;
      for(const [r,a,width,depth] of rows){
        const section=[[1,-.63],[1,.63],[.73,1],[-.73,1],[-1,.63],[-1,-.63],[-.73,-1],[.73,-1]]
          .map(([x,t])=>pos(x*depth,Math.hypot(r,t*width),a+Math.atan2(t*width,r)));
        if(prev)for(let j=0;j<8;j++){
          const k=(j+1)%8;
          quad(prev[j],prev[k],section[k],section[j],j===0||j===4?alloy:j%2?graphite:dark);
        }
        prev=section;
      }
    }
    const hub=front?.086:.135;
    pin(-hub,hub,0,0,.039,alloy,16);
    pin(-hub*.55,hub*.55,0,0,.056,graphite,20);
    for(let i=0;i<5;i++){
      const a=i*tau/5;
      blade([[.044,a,.024,.032],[.065,a+.06,.018,.029],[.096,a+.195,.015,.024]]);
      for(const s of sides){
        blade([[.081,a+.13+s*.057,.010,.024],[.120,a+.255+s*.136,.009,.020],
          [.176,a+.37+s*.197,.008,.018],[.216,a+.431+s*.242,.012,.021]]);
      }
    }
    // Valve stems on the inside of the wheel between two spoke pairs.
    rod(pos(.015,.212,1.01),pos(.015,.192,1.01),.0038,wall,7);
    rod(pos(.015,.196,1.01),pos(.015,.190,1.01),.0046,bronze,7);

    const brakes=front?sides:[1];
    for(const side of brakes){
      const x=side*(front?.075:.12), outer=front?.16:.126, inner=outer*.716;
      const tracks=front?18:16, span=tau/tracks;
      const x1=x+side*.0025,x2=x-side*.0025;
      // Each sector has an open port with a solid bore, plus a very shallow
      // scallop on the outside edge. No alpha cutout or black decal.
      for(let i=0;i<tracks;i++){
        const a=span*(i+.5),mid=outer*(i%2?.82:.90), drill=front?.0056:.0047;
        const rim=[[inner,-.5],[inner,0],[inner,.5],[mid,.5],[outer-.0015,.5],
          [outer,0],[outer-.0015,-.5],[mid,-.5]];
        const edge=rim.map(([r,t])=>pos(x1,r,a+t*span));
        const port=rim.map((_,j)=>{
          const b=(j-1)*tau/8;
          return pos(x1,mid-drill*Math.cos(b),a+drill*Math.sin(b)/mid);
        });
        const back=p=>[x2,p[1],p[2]];
        for(let j=0;j<8;j++){
          const k=(j+1)%8;
          quad(edge[j],edge[k],port[k],port[j],rotor);
          quad(port[j],port[k],back(port[k]),back(port[j]),dark);
        }
        for(const j of [0,1,4,5])quad(edge[j],edge[j+1],back(edge[j+1]),back(edge[j]),bright);
      }
      const arms=front?5:4;
      for(let i=0;i<arms;i++){
        const a=tau*i/arms+.18;
        const row=(r,b,half)=>[pos(x,r,b-half),pos(x,r,b+half)];
        const [a0,a1]=row(.029,a,.49),[b0,b1]=row(inner*.8,a+.18,.12);
        const [c0,c1]=row(inner+.001,a+.25,.23);
        quad(a0,a1,b1,b0,graphite);
        quad(b0,b1,c1,c0,alloy);
        pin(x-side*.003,x+side*.004,inner+.003,a+.23,.008,bronze,8);
        pin(x+side*.004,x+side*.005,inner+.003,a+.23,.004,dark,6);
      }
      pin(x-side*.004,x+side*.004,0,0,.044,graphite,16);
      pin(x+side*.004,x+side*.008,0,0,.034,bronze,12);
    }

    group(front?'fork':'frame');
    for(const side of brakes){
      const x=side*(front?.083:.128),a=front?-1.02:.7,r=front?.143:.12;
      const body=pos(x,r,a);
      // Two opposing pads sit clear of the rotating disc. A bridge joins
      // the pads just outside its outer radius.
      box([x+side*.004,...body.slice(1)],[.022,.044,.094],orange,[a,0,0]);
      box(pos(x-side*.017,r,a),[.011,.039,.076],dark,[a,0,0]);
      box(pos(x-side*.004,r+.023,a),[.040,.011,.076],orange,[a,0,0]);
      for(const d of [-1,1]){
        const angle=a+d*.177;
        pin(x+side*.015,x+side*.018,r,angle,.014,bronze,8);
        pin(x+side*.018,x+side*.019,r,angle,.007,bright,6);
      }
      box(pos(x+side*.018,r,a),[.003,.022,.014],enamel,[a,0,0]);
      const fitting=front?[x,.452,.614]:[x,.453,-.666];
      rod(pos(x,r+.018,a-.19),fitting,.006,alloy,6);
    }

    // Moulded carbon mudguards. Their sides flare beyond the tyre, with an
    // upturned leading edge and an exposed folded lower return.
    const lanes=[-1,-.82,-.53,0,.53,.82,1],count=front?18:14;
    function shell(u,t){
      const edge=Math.abs(u),angle=front?-1.08+t*1.9+(.11-.27*t)*edge*edge:
        -.19+t*1.41+(.24-.31*t)*edge*edge;
      const width=w+(front?.010:.012);
      const outer=(front?.349:.352)+.004*Math.pow(t,6);
      return point(u*width,outer-(front?.056:.061)*Math.pow(edge,2.6),angle,
        Math.sign(u)*Math.atan((front?.146:.159)*Math.pow(edge,1.6)/width));
    }
    for(const side of sides){
      // Stays tie the mudguards to the steering legs and swingarm. Each
      // runs down the outside of the sidewall to clear the rotating rubber.
      const foot=front?[side*.111,.505,.657]:[side*.154,.368,-.503];
      const corner=shell(side,front?.335:.734).p;
      const brace=shell(side,front?.475:.908).p;
      const end=[foot[0],foot[1]+.022,foot[2]+.018];
      quad(corner,brace,end,foot,graphite);
      rod(corner,foot,front?.006:.009,graphite,6);
    }
    let prev;
    for(let i=0;i<=count;i++){
      const row=lanes.map(u=>shell(u,i/count));
      if(prev)for(let j=0;j<lanes.length-1;j++){
        face(prev[j],row[j],row[j+1],prev[j+1],j===0||j===5?enamel:carbon);
      }
      if(prev)for(const j of [0,lanes.length-1]){
        const a=prev[j].p,b=row[j].p;
        const inner=p=>[p[0]*.97,axisY+(p[1]-axisY)*.98,z+(p[2]-z)*.98];
        quad(a,b,inner(b),inner(a),front&&i>9&&i<15?bronze:graphite);
      }
      prev=row;
    }
  }
  group('frame');
}
