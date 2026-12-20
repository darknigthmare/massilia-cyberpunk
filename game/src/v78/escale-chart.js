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

// Detail of the final approach. The sight line describes a distance only:
// no entrance, passage or association with a building is inferred.
function drawEscaleStation(canvas,world,route,player=null){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const {points,node}=route.survey;
  const target=route.places.find(p=>p[3]===node);
  if(!target)throw Error('Lieu de reconnaissance absent.');
  const [name,tx,tz]=target,[sx,sz]=points[points.length-1];
  const gap=Math.hypot(tx-sx,tz-sz),x=(sx+tx)/2,z=(sz+tz)/2;
  const k=Math.min(w/960,h/512);
  // Keep the two symbols apart even on the shortest measured sight lines.
  // Leave room above and below for the title, north arrow and scale.
  const scale=Math.min(Math.max(32,128/Math.max(.5,gap)),(h/k-244)/Math.max(.5,gap))*k;
  const map=(a,b)=>[w/2+(a-x)*scale,h/2+8*k+(b-z)*scale];
  const station=map(sx,sz),landmark=map(tx,tz);
  const cyan='#6effe1',amber='#ffca75',pink='#ff8fc9',ink='#051523';
  const unit=[.25,.5,1,2,5,10].find(m=>scale*m>=82*k)||10;
  const radius=Math.max(w,h)/2/scale;
  // A footprint is owned by its centre tile, not necessarily the tile
  // containing the node. Include neighbouring owners, then cull in metres.
  const tiles=world.tiles(x,z,radius+200);
  let highlighted=0,playerVisible=false;
  function stroke(col,width){
    c.strokeStyle=col;c.lineWidth=width*k;c.stroke();
  }
  function line(a,b){
    c.beginPath();c.moveTo(...a);c.lineTo(...b);
  }
  function polygon(vertices){
    c.beginPath();c.moveTo(...vertices[0]);
    for(let i=1;i<vertices.length;i++)c.lineTo(...vertices[i]);
    c.closePath();
  }
  function text(label,u,v,size,color,align='center'){
    c.font='700 '+size*k+'px system-ui';c.textAlign=align;
    c.fillStyle=color;c.fillText(label,u,v);
  }
  function disc([a,b],r,color){
    c.beginPath();c.arc(a,b,r*k,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  function diamond([a,b],r){
    r*=k;
    polygon([[a,b-r],[a+r,b],[a,b+r],[a-r,b]]);
    c.fillStyle=amber;c.fill();stroke(ink,5);
  }
  c.save();
  c.lineCap=c.lineJoin='round';c.textBaseline='middle';c.setLineDash([]);
  c.fillStyle='#061d2a';c.fillRect(0,0,w,h);
  const grid=scale*unit;
  c.beginPath();
  for(let i=w/2%grid;i<w;i+=grid){c.moveTo(i,0);c.lineTo(i,h);}
  for(let j=h/2%grid;j<h;j+=grid){c.moveTo(0,j);c.lineTo(w,j);}
  stroke('#143746',1.8);
  for(const tile of tiles)for(const r of tile.roads){
    const limit=radius+r.half;
    if(Math.max(r.a[0],r.b[0])<x-limit||Math.min(r.a[0],r.b[0])>x+limit||
       Math.max(r.a[1],r.b[1])<z-limit||Math.min(r.a[1],r.b[1])>z+limit)continue;
    line(map(...r.a),map(...r.b));
    stroke('#254653',r.half*scale*2/k);
  }
  for(const tile of tiles)for(const {ring} of tile.buildings){
    if(ring.every(p=>p[0]<x-radius)||ring.every(p=>p[0]>x+radius)||
       ring.every(p=>p[1]<z-radius)||ring.every(p=>p[1]>z+radius))continue;
    polygon(ring.map(([a,b])=>map(a,b)));
    // Use the same even-odd rule for testing and drawing concave rings.
    const contains=c.isPointInPath(...landmark,'evenodd');
    if(contains)highlighted++;
    c.fillStyle=contains?'#574537':'#173e51';c.fill('evenodd');
    stroke(contains?'#dca465':'#427185',contains?4:2.5);
  }
  const routeLine=points.map(([a,b])=>map(a,b));
  c.beginPath();c.moveTo(...routeLine[0]);
  for(let i=1;i<routeLine.length;i++)c.lineTo(...routeLine[i]);
  stroke(ink,19);stroke(cyan,9);
  // Place direction marks along the approach, never on the sight line.
  let next=84*k;
  for(let i=routeLine.length-1;i>0;i--){
    const [a,b]=routeLine[i],[u,v]=routeLine[i-1];
    const length=Math.hypot(a-u,b-v);
    if(!length)continue;
    const dx=(a-u)/length,dy=(b-v)/length;
    for(;next<length;next+=115*k){
      const px=a-next*dx,py=b-next*dy;
      if(px<0||py<0||px>w||py>h)continue;
      c.beginPath();
      c.moveTo(px-(dx+dy)*13*k,py+(dx-dy)*13*k);c.lineTo(px,py);
      c.lineTo(px+(dy-dx)*13*k,py-(dx+dy)*13*k);
      stroke(ink,14);stroke(cyan,7);
    }
    next-=length;
  }
  line(station,landmark);stroke(ink,13);
  c.setLineDash([12*k,13*k]);stroke(amber,6);c.setLineDash([]);
  disc(station,40,ink);disc(station,33,pink);
  text('S',station[0],station[1],41,ink);
  diamond(landmark,35);disc(landmark,9,ink);
  if(player){
    const [a,b]=map(player.x,player.z);
    playerVisible=a>32*k&&a<w-32*k&&b>104*k&&b<h-94*k;
    if(playerVisible){
      const overlap=[station,landmark].some(([u,v])=>Math.hypot(a-u,b-v)<58*k);
      // Keep the marker at the actual position. Use a hollow heading ring
      // when a solid arrow would obscure the survey symbols.
      c.save();c.translate(a,b);c.rotate(Math.PI-(player.heading||0));
      if(overlap){
        c.beginPath();c.arc(0,0,45*k,0,Math.PI*2);stroke(ink,9);stroke('#fff',5);
        polygon([[-13*k,-44*k],[0,-62*k],[13*k,-44*k]]);
      }else polygon([[0,-26*k],[19*k,21*k],[0,13*k],[-19*k,21*k]]);
      stroke(ink,6);c.fillStyle='#fff';c.fill();c.restore();
    }
  }
  c.fillStyle='rgba(4,18,30,.94)';c.fillRect(0,0,w,72*k);c.fillRect(0,h-62*k,w,62*k);
  diamond([36*k,36*k],18);
  c.font='700 '+36*k+'px system-ui';
  let title=name;
  if(c.measureText(title).width>w-312*k){
    const chars=Array.from(title);
    while(chars.length&&c.measureText(chars.join('')+'…').width>w-312*k)chars.pop();
    title=chars.join('')+'…';
  }
  text(title,68*k,36*k,36,'#effaff','left');
  text(gap.toFixed(2).replace('.',',')+' m',w-24*k,36*k,42,amber,'right');
  const foot=h-31*k;
  line([28*k,foot],[28*k+grid,foot]);stroke('#d6eef4',5);
  for(const u of [28*k,28*k+grid]){
    line([u,foot-9*k],[u,foot+9*k]);stroke('#d6eef4',5);
  }
  text(String(unit).replace('.',',')+' m',47*k+grid,foot,31,'#def7ff','left');
  text('Approche',w/2-9*k,foot,31,cyan,'right');
  text('·  Écart direct',w/2+7*k,foot,31,amber,'left');
  text('N',w-80*k,foot,32,'#ecfbff');
  polygon([[w-36*k,foot-19*k],[w-22*k,foot+15*k],[w-36*k,foot+8*k],[w-50*k,foot+15*k]]);
  c.fillStyle='#ecfbff';c.fill();
  c.restore();
  return {gap,scale,station,landmark,playerVisible,highlighted};
}
