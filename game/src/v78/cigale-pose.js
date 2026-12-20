// The two wheels and the rider follow the simulation. No extra physics ticks,
// animation clocks in the save or camera-driven odometry.
function makeCigalePose() {
  const specFor=v=>typeof VEHICLE_SPECS!=='undefined'?VEHICLE_SPECS[v.kind]:null;
  const states=new WeakMap(),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const transform=(right,up,forward,p)=>new Float32Array([
    ...right,0,...up,0,...forward,0,...p,1]);
  const times=(a,b)=>M4.mul(M4.create(),a,b);
  function pivot([x,y,z],[a,b,c],d=[0,0,0]) {
    const spin=v=>{
      let [i,j,k]=v;
      const turn=(u,w,r)=>[u*Math.cos(r)-w*Math.sin(r),u*Math.sin(r)+w*Math.cos(r)];
      [j,k]=turn(j,k,a);[k,i]=turn(k,i,b);[i,j]=turn(i,j,c);
      return [i,j,k];
    };
    const t=spin([x,y,z]);
    return transform(spin([1,0,0]),spin([0,1,0]),spin([0,0,1]),
      [x-t[0]+d[0],y-t[1]+d[1],z-t[2]+d[2]]);
  }
  function acquire(v) {
    if(!states.has(v))states.set(v,{rotation:0,time:0,spring:0,velocity:0,wind:0});
    return states.get(v);
  }
  function advance(v,dt,dx,dz) {
    if(!(dt>0&&dt<=.25)||!Number.isFinite(dx+dz))return;
    const a=acquire(v),h=v.heading||0;
    const ds=dx*Math.sin(h)+dz*Math.cos(h);
    if(Math.hypot(dx,dz)>Math.max(.5,dt*Math.max(24,(specFor(v)?.maxSpeed||0)*1.25)))return;
    a.rotation=(a.rotation+ds/(specFor(v)?.wheelRadius||.33))%(Math.PI*2);
    a.time=(a.time+dt)%(20*Math.PI);
    const speed=Math.abs(v.speed||0);
    const wind=clamp(speed/16,0,1);
    a.wind+=(wind-a.wind)*(1-Math.exp(-dt*5));
    const acceleration=(speed-a.velocity)/dt;
    a.velocity=speed;
    const target=clamp(-acceleration/250,-.027,.049);
    a.spring+=(target-a.spring)*(1-Math.exp(-dt*10));
  }
  function solve(v,ground,still=false,preview=null) {
    const a=preview||acquire(v),h=v.heading||0,c=Math.cos(h),s=Math.sin(h);
    const base=transform(ground?.right||[c,0,-s],ground?.up||[0,1,0],
      ground?.forward||[s,0,c],[v.x,ground?.height??(v.y||0),v.z]);
    const lean=v.kind==='trike'?0:clamp(v.lean||0,-.52,.52),steer=clamp(v.steering||0,-.52,.52);
    const roll=times(base,pivot([0,.075,0],[0,0,lean]));
    // Steer around the inclined head tube through the wheel hub. The
    // brakes follow the fork and only the tyre, spokes and disc spin.
    const spec=specFor(v),r=spec?.wheelRadius||.33,half=(spec?.wheelbase||1.46)/2;
    const hub=[0,r,half],rake=v.kind==='streetBike'||!spec?.wheelRadius ? .39:Math.atan((half-.49)/(.91-r));
    const fork=times(roll,times(pivot(hub,[-rake,0,0]),
      times(pivot(hub,[0,steer,0]),pivot(hub,[rake,0,0]))));
    const front=times(fork,pivot(hub,[a.rotation,0,0]));
    const back=times(roll,pivot([0,r,-half],[a.rotation,0,0]));
    const wind=still?0:a.wind,t=still?0:a.time;
    const breath=.005*Math.sin(t*2.2);
    const torso=times(roll,pivot([0,1.015,-.235],[.14*wind+a.spring+breath,0,lean*.18]));
    const head=times(torso,pivot([0,1.465,-.041],[-wind*.1+breath,steer*.42+.026*Math.sin(t*1.1),-.23*lean]));
    const hair=times(head,pivot([0,1.683,-.086],[wind*.52+.06*wind*Math.sin(t*16),
      .115*wind*Math.sin(t*7.3),.05*Math.sin(t*2.2)]));
    const matrices=new Float32Array(16*12);
    [roll,fork,front,back,roll,torso,head,hair,torso,torso,roll,roll].forEach((m,i)=>matrices.set(m,16*i));
    return {base,matrices};
  }
  return {advance,solve,pivot,times,transform,snapshot:v=>({...acquire(v)})};
}
