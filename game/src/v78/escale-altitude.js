// Advisory bare-earth elevation along the courier line. This is not a
// terrain replacement. Never infer the altitude of a bridge or a rider.
function createEscaleProfile(route){
  const samples=route.altitude,legs=[];
  let total=0,low=Infinity,high=-Infinity;
  for(let i=1;i<route.points.length;i++){
    const [x,z]=route.points[i-1],[u,v]=route.points[i];
    const length=Math.hypot(u-x,v-z);
    if(length>0){
      legs.push({x,z,fx:(u-x)/length,fz:(v-z)/length,at:total,length});
      total+=length;
    }
  }
  for(const [,h] of samples)if(Number.isFinite(h)){
    low=Math.min(low,h);high=Math.max(high,h);
  }
  const end=samples.at(-1)[0];
  function ground(at){
    if(!Number.isFinite(at)||at<0||at>end)return null;
    let a=0,b=samples.length-1;
    while(b-a>1){
      const mid=(a+b)>>1;
      if(samples[mid][0]<at)a=mid;else b=mid;
    }
    const [from,h]=samples[a],[to,k]=samples[b];
    if(at===from)return h;
    if(at===to)return k;
    if(h===null||k===null)return null;
    return h+(k-h)*(at-from)/(to-from);
  }
  function locate(s){
    let best=0,offset=Math.max(4,route.half||0)**2;
    let found=false;
    for(const leg of legs){
      const dx=s.x-leg.x,dz=s.z-leg.z;
      const t=Math.max(0,Math.min(leg.length,dx*leg.fx+dz*leg.fz));
      const d=(dx-t*leg.fx)**2+(dz-t*leg.fz)**2;
      if(d<=offset){offset=d;best=leg.at+t;found=true;}
    }
    if(!found)return null;
    const at=Math.min(end,best===total?end:best);
    return {at,height:ground(at),next:at+40<=end?ground(at+40):null};
  }
  // The range control shares the canvas's entire horizontal extent.
  // Never connect a profile line across an unknown ground sample.
  function draw(canvas,at){
    const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    const span=Math.max(6,high-low),mid=(low+high)*.5;
    const y=n=>h*.5-(n-mid)/span*(h-22);
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle='#234350';
    for(let i=1;i<10;i++)ctx.fillRect(Math.round(w*i/10),0,1,h);
    for(const n of [.25,.5,.75])ctx.fillRect(0,Math.round(h*n),w,1);
    const ink=ctx.createLinearGradient(0,0,0,h);
    ink.addColorStop(0,'#52dccc96');ink.addColorStop(1,'#52dccc14');
    ctx.fillStyle=ink;ctx.strokeStyle='#7bf4dd';ctx.lineWidth=3;
    let start=null,last;
    function close(){
      if(start===null)return;
      ctx.stroke();ctx.lineTo(last,h);ctx.lineTo(start,h);ctx.closePath();ctx.fill();
      start=null;
    }
    for(const [d,n] of samples){
      if(n===null){close();continue;}
      last=w*d/end;
      if(start===null){start=last;ctx.beginPath();ctx.moveTo(last,y(n));}
      else ctx.lineTo(last,y(n));
    }
    close();
    const x=Math.max(3,Math.min(w-3,at/end*w)),value=ground(at);
    ctx.fillStyle='#ffc170';ctx.fillRect(x-1.5,0,3,h);
    if(value!==null){
      ctx.beginPath();ctx.arc(x,y(value),7,0,2*Math.PI);ctx.fill();
    }
  }
  return {end,low,high,ground,locate,draw};
}
