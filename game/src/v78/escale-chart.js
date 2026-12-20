// Static survey preview, drawn only on pause and on a change of destination.
// North is up. Real landmarks are cartographic references, never waypoints.
function drawEscaleChart(canvas,world,route,player,pin=null,lights=null){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const {points,places}=route;
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
  if(pin){xs.push(pin[1]);zs.push(pin[2]);}
  const x=(Math.min(...xs)+Math.max(...xs))*.5,z=(Math.min(...zs)+Math.max(...zs))*.5;
  const scale=Math.min((w-88)/(Math.max(...xs)-Math.min(...xs)+140),
                       (h-100)/(Math.max(...zs)-Math.min(...zs)+150));
  const map=(u,v)=>[w/2+(u-x)*scale,h/2+(v-z)*scale];
  // The regional index permits 16 × 16 local tiles. Keep the route and
  // distant pin visible even when the outer map margin is beyond this area.
  const tiles=world.tiles(x,z,Math.min(1499,Math.max(w,h)*.5/scale+48));
  c.fillStyle='#061823';c.fillRect(0,0,w,h);
  c.beginPath();c.strokeStyle='#122f40';c.lineWidth=1;
  for(let i=0;i<w;i+=50){c.moveTo(i,0);c.lineTo(i,h);}
  for(let j=0;j<h;j+=50){c.moveTo(0,j);c.lineTo(w,j);}
  c.stroke();c.fillStyle='#193949';
  for(const tile of tiles)for(const {ring} of tile.buildings){
    c.beginPath();
    for(const p of ring)c.lineTo(...map(...p));
    c.fill();
  }
  c.lineCap=c.lineJoin='round';
  for(const tile of tiles)for(const r of tile.roads){
    c.strokeStyle=r.half>3?'#3d6069':'#2a4b5c';
    c.lineWidth=Math.max(2,r.half*scale*1.6);
    c.beginPath();c.moveTo(...map(...r.a));c.lineTo(...map(...r.b));c.stroke();
  }
  c.beginPath();
  for(const p of points)c.lineTo(...map(...p));
  c.strokeStyle='#04121d';c.lineWidth=16;c.stroke();
  c.strokeStyle=route.surveyMode?'#ff81be':'#6bfad6';c.lineWidth=8;c.stroke();
  const labels=[];
  function dot(a,b,r,color){
    c.beginPath();c.arc(a,b,r,0,Math.PI*2);c.fillStyle=color;c.fill();
    c.strokeStyle='#071828';c.lineWidth=3;c.stroke();
  }
  // Only draw the stop bars relevant to the courier's direction.
  // Source signal nodes from neighbouring roads are not driving orders.
  for(const line of lights?.stops||[]){
    const [u,v]=map(line.x,line.z);
    const dx=line.fz*15,dz=-line.fx*15;
    c.beginPath();c.moveTo(u-dx,v-dz);c.lineTo(u+dx,v+dz);
    c.strokeStyle='#021729';c.lineWidth=12;c.stroke();
    c.strokeStyle='#ffe9a4';c.lineWidth=6;c.stroke();
    labels.push([u-18,v-18,u+18,v+18]);
  }
  for(const [letter,p,color] of [[route.surveyMode?'B':'A',points[0],'#74f3dc'],[route.surveyMode?'S':'B',points[points.length-1],route.surveyMode?'#ff81be':'#ffbd67']]){
    const [u,v]=map(...p);
    dot(u,v,21,color);
    c.fillStyle='#061625';c.font='bold 24px sans-serif';c.textAlign='center';c.fillText(letter,u,v+8);
    labels.push([u-35,v-35,u+35,v+35]);
  }
  if(player){
    const [a,b]=map(player.x,player.z);
    const u=Math.max(22,Math.min(w-22,a)),v=Math.max(22,Math.min(h-22,b));
    if(labels.some(([a,b,x,z])=>u>a&&u<x&&v>b&&v<z)){
      c.lineWidth=4;c.strokeStyle='#ffffff';c.beginPath();c.arc(u,v,28,0,Math.PI*2);c.stroke();
    }else{
      c.save();c.translate(u,v);// Outside the map, point toward the actual position.
      const off=u!==a||v!==b;
      c.rotate(off?Math.atan2(a-u,v-b):Math.PI-player.heading);
      c.fillStyle='white';c.beginPath();c.moveTo(0,-18);c.lineTo(13,15);c.lineTo(0,8);c.lineTo(-13,15);c.fill();
      c.restore();labels.push([u-24,v-24,u+24,v+24]);
    }
  }
  c.font='600 21px system-ui';c.textAlign='left';
  if(pin){
    const [u,v]=map(pin[1],pin[2]);
    c.lineWidth=5;c.strokeStyle='#ff84c3';c.beginPath();c.arc(u,v,16,0,Math.PI*2);c.stroke();
  }
  let named=0;
  const ordered=pin?[pin,...places.filter(p=>p[3]!==pin[3])]:places;
  for(const [name,px,pz] of ordered){
    if(named>=7)break;
    const [u,v]=map(px,pz);
    if(u<22||v<47||u>w-25||v>h-65)continue;
    const length=Math.min(300,c.measureText(name).width);
    const left=u+length+28>w?u-16-length:u+14;
    if(left<12||labels.some(([a,b,x,z])=>a<left+length+15&&x>left-15&&b<v+20&&z>v-20))continue;
    dot(u,v,6,'#ffb3da');c.lineWidth=6;c.strokeStyle='#041622';c.fillStyle='#ffe9f5';
    c.strokeText(name,left,v+7,length);c.fillText(name,left,v+7,length);
    labels.push([left,v-18,left+length,v+18]);named++;
  }
  const span=scale>1.6?50:100;
  c.fillStyle='#b8e4ed';c.font='bold 20px monospace';
  c.fillRect(28,h-32,scale*span,4);c.fillText(span+' m',28,h-44);c.fillText('N ↑',w-70,36);
  return named;
}
