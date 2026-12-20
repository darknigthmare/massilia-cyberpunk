// Centimetre-scale contact geometry for the right glove, in the same local
// frame as the weapon. Kept in a separate vertex range from display pieces.
function radeGlove(m,kind) {
  const {group,mat,oval,tube}=m;
  if(kind!=='blade'){
    group('wheelF');
    const flash=mat('#ff8c28',.3,.06,4,'glass'),core=mat('#fff5cc',.3,.01,6,'glass');
    oval([0,0,.043],[.032,.034,.084],flash,12,8);
    oval([0,0,.036],[.036,.022,.054],core,12,8);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4;
      tube([[0,0,.028],[.069*Math.cos(a),.069*Math.sin(a),.103]],[.015,.002],flash,8);
    }
  }
  group('frame');
  const glove=mat('#303347',.71,.04,0,'leather'),rubber=mat('#151924',.78,0,0,'rubber');
  const fabric=mat('#b64220',.73,.02,0,'fabric'),seam=mat('#ffac46',.66,.08);
  const at=t=>[-.058-.173*t,-.122-.156*t,-.053-.237*t];
  tube([at(.09),at(.16),at(.25),at(.31),at(.44),at(1)],[.046,.048,.054,.052,.066,.079],fabric,16);
  tube([at(-.04),at(.03),at(.1)],[.043,.05,.046],rubber,16);
  for(const t of [.135,.17,.326])tube([at(t),at(t+.009)],t>.3?.058:.051,seam,16);
  oval([-.029,-.081,-.019],[.034,.058,.053],glove,18,12,[.4,0,-.29]);
  for(let i=0;i<4;i++){
    const y=-.043-.019*i,z=i===0?.049:.021;
    tube([[-.041,y-.014,-.018],[-.03,y,.017],[-.006,y,z],[.013,y,z],[.023,y-.004,z-.021]],.011,glove,10);
    oval([-.038,y,.01],[.011,.009,.014],rubber,10,7);
  }
  tube([[-.021,-.088,-.043],[.013,-.064,-.04],[.026,-.058,-.012]],.014,glove);
}
function makeRadeModel(kind,arm) {
  const spec=arm?null:VEHICLE_SPECS[kind],m=makeCigaleMesh();
  const bike=!!spec?.motorcycle||kind==='trike',road=!bike&&!!spec?.wheelRadius;
  let turns=[],ranges;
  if(arm)buildRadeArsenal(m,kind);
  else if(kind==='streetBike'){buildCigaleBike(m);buildCigaleWheels(m);}
  else if(bike)buildRadeMoto(m,kind,spec);
  else if(road)ranges=buildRadeRoad(m,kind,spec);
  else turns=buildRadeMarine(m,kind,spec);
  const body=m.vertices;
  if(bike){buildCigaleRider(m);buildCigaleJacket(m);buildCigaleHead(m);}
  if(arm)radeGlove(m,kind);
  const data=m.finish(),count=m.vertices,end=arm?body:count;
  const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x);
  let opaque=count,axleMin=Infinity,axleMax=0;
  for(let i=0;i<end*16;i+=16){
    for(let d=0;d<3;d++){
      if(data[i+d]<min[d])min[d]=data[i+d];
      if(data[i+d]>max[d])max[d]=data[i+d];
    }
    if(road&&data[i+3]===2&&data[i]>0){
      data[i+3]=4;
      if(data[i+7]===6){axleMin=Math.min(axleMin,data[i]);axleMax=Math.max(axleMax,data[i]);}
    }
  }
  // Partition complete triangles, only road glass uses translucent coverage.
  if(road)for(let i=count-3;i>=0;i-=3){
    if(data[i*16+7]!==8||data[i*16+11]>=1)continue;
    opaque-=3;
    for(let j=0;j<48;j++){
      const a=i*16+j,b=opaque*16+j,t=data[b];data[b]=data[a];data[a]=t;
    }
  }
  return {data,count,body,bike,arm,road,spec,turns,opaque,near:ranges?.near||0,cabin:ranges?.cabin||0,
    axle:road?(axleMax+axleMin)/2:0,
    stats:{kind,min,max,triangles:end/3,bike:body/3,bytes:data.byteLength,nodes:m.counts}};
}
function radeJoints(pose,model,item,still) {
  const {v,preview,ground,held}=item,{spec,road,turns}=model;
  const solution=pose.solve(v,ground,still,preview);
  if(model.bike)return solution;
  const {times,pivot}=pose,zero=[0,0,0],{matrices}=solution;
  const a=preview||pose.snapshot(v);
  let base=solution.base;
  if(spec?.flying)base=times(base,pivot(zero,[0,0,v.bank||0]));
  if(held){
    base=pivot(zero,held.angle,held.position);
    if(held.left)for(const i of [0,4,8,12])base[i]*=-1;
    const muzzle=pivot(zero,zero,[0,.025,model.stats.max[2]]);
    if(!held.flash)muzzle[0]=muzzle[5]=muzzle[10]=0;
    matrices.set(times(base,muzzle),32);
  }
  matrices.set(base);
  if(road){
    const x=model.axle;
    const y=spec.wheelRadius,z=spec.wheelbase*.5;
    // Load transfer tilts only the sprung body. Shadow and rolling hubs
    // stay on the original contact plane, even under heavy braking.
    if(item.motion&&!still){
      const {pitch,roll}=item.motion;
      matrices.set(times(base,pivot([0,y,0],[pitch,0,roll])));
    }
    const steer=v.steering||0,tan=Math.tan(steer);
    for(const [id,p] of [[2,[-x,y,z]],[4,[x,y,z]],[3,[0,y,-z]]]){
      // Ackermann steering: the front hubs aim around a common turn centre.
      const lock=id===3?0:Math.atan2(tan,1-p[0]*tan/spec.wheelbase);
      const spin=pivot(p,[a.rotation||0,lock,0]);
      matrices.set(times(base,spin),16*id);
    }
  }
  for(const {node,center,axis,rate} of turns){
    const t=still?0:(a.time||0)*rate;
    matrices.set(times(base,pivot(center,axis==='y'?[0,t,0]:[0,0,t])),16*node);
  }
  if(model.arm)matrices.set(times(base,pivot(zero,zero,[0,-.16*(held?.reload||0),0])),16);
  return {base,matrices};
}
