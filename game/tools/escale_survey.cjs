#!/usr/bin/env node
// Rebuild the pedestrian out-and-back paths using the bundled world, OSM
// pins and production actor placements. Requires the v0.77 vehicle table.
// node game/tools/escale_survey.cjs [output.json]
// This solves travel in the simulation. The membership raster does not
// resolve individual streams or access rights. Endpoints are outdoor
// approaches to named pins, not surveyed doors or real-world directions.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const game=path.join(__dirname,'..'),dir=path.join(game,'data/v78');
const data=name=>JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'));
const info=data('rade-region'),routes=data('escale-routes'),towns=data('escale-streets').towns;
const {width:W,height:H,step:S}=info;
function unpack(rec){
  const b=zlib.gunzipSync(fs.readFileSync(path.join(dir,rec.file)));
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}
const html=fs.readFileSync(path.join(game,'SOMA_MASSILIA_URBAIN_v0_77.html'));
const start=html.indexOf('const VEHICLE_SPECS=');
if(start<0)throw Error('Missing v0.77 vehicle table');
const spec=html.toString('utf8',start,html.indexOf(';',start)+1);
const code=['world','scenery','beacons','lights','walkers','traffic','mobility','delivery','physics']
  .map(k=>fs.readFileSync(path.join(game,'src/v78/escale-'+k+'.js'),'utf8')).join('\n');
const [create,layout,mobility,delivery,mast]=Function(spec+code+
  '\nreturn [createEscaleWorld,escaleStreetLayout,createEscaleMobility,createEscaleDelivery,escaleSignalMast]')();
const grid=unpack(info.grid),world=create(info,grid,unpack(info.roads),unpack(info.buildings));
const mask=new Uint8Array(grid,2*W*H,W*H);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const round=n=>Math.round(n*100)/100;
const clearance=.55; // .29 m physical radius plus .26 m steering margin

// Full axis of the Riu de Savar, OSM way 28244480, in local Lambert-93.
// A 2.5 m exclusion on either side keeps the entire steering capsule
// off this mapped line. OSM does not define the actual bank width here.
const stream=[[79197.23,42234.95],[79161.35,42261.11],[79120.26,42298.61],
  [79069.82,42341.73],[79039.81,42358.36],[79020.86,42367.74],[78993.73,42393.26],[78948.48,42418.82]];
function obstacles(route,name,code){
  const sim=mobility(world,route,'foot'),job=delivery(name,route.points);
  sim.step(.016,{gas:0},job.state);
  const walls=[];
  function wall(a,b,r){
    walls.push({a,b,r,w:Math.min(a[0],b[0])-r,e:Math.max(a[0],b[0])+r,
      n:Math.min(a[1],b[1])-r,s:Math.max(a[1],b[1])+r});
  }
  if(code==='83120')for(let i=1;i<stream.length;i++)wall(stream[i-1],stream[i],2.5);
  // Reserve the entire walker's segment, independent of animation phase.
  for(const p of sim.people){
    const point=[p.x,p.z];
    if(p.path)wall(p.path[0],p.path[1],.31);
    else wall(point,point,.31);
  }
  // Circumscribe the parked OBB expanded by pedestrian clearance, then
  // subtract clearance as canWalk adds it to all bodies. A moving car can
  // still delay departure from B when starting the survey directly.
  for(const car of sim.cars){
    const q=car.parked?[car.x,car.z]:[car.parkX,car.parkZ];
    wall(q,q,Math.hypot(car.length/2+clearance,car.width/2+clearance)-clearance);
  }
  const {items}=layout(world,route,sim.people,sim.cars);
  for(const [type,x,z] of items)wall([x,z],[x,z],type==='bench'?1.1:type==='tree'?.52:.32);
  const used=[];
  for(const head of sim.lights.heads){
    const m=mast(world,head,sim.people,items,sim.cars,used);
    if(!m)continue;
    used.push(m);
    wall([m.x,m.z],[m.x,m.z],.2);
  }
  return walls;
}
function pointDist2(p,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],x=p[0]-a[0],z=p[1]-a[1];
  const t=Math.max(0,Math.min(1,(x*dx+z*dz)/(dx*dx+dz*dz||1)));
  return (x-t*dx)**2+(z-t*dz)**2;
}
function side(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function intersects(a,b,c,d,r){
  if(side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0)return true;
  return Math.min(pointDist2(a,c,d),pointDist2(b,c,d),pointDist2(c,a,b),pointDist2(d,a,b))<=r*r;
}

// At most 26 m per leg. Split at every edge of the 100 m terrain triangles
// for the exact grade on each linear piece, including the NE–SW diagonal.
function grade(a,b,length){
  const x=a[0],z=a[1],dx=b[0]-x,dz=b[1]-z;
  const cuts=[1];
  for(const [u,d] of [[x,dx],[z,dz],[x+z,dx+dz]]){
    if(!d)continue;
    const t=((Math.floor(Math.min(u,u+d)/S)+1)*S-u)/d;
    if(t>1e-8&&t<1-1e-8)cuts.push(t);
  }
  cuts.sort((p,q)=>p-q);
  let y=world.height(x,z),last=0,steepest=0;
  for(const t of cuts){
    if(t-last<=1e-8)continue;
    const h=world.height(x+t*dx,z+t*dz);
    steepest=Math.max(steepest,Math.abs(h-y)/(length*(t-last)));
    last=t;y=h;
  }
  return steepest;
}
function canWalk(id,walls,r,buildingRadius=r){
  return (a,b)=>{
    const w=Math.min(a[0],b[0])-r,e=Math.max(a[0],b[0])+r;
    const n=Math.min(a[1],b[1])-r,s=Math.max(a[1],b[1])+r;
    const x0=Math.round(w/S),x1=Math.round(e/S),z0=Math.round(n/S),z1=Math.round(s/S);
    if(x0<0||x1>=W||z0<0||z1>=H)return false;
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)if(mask[z*W+x]!==id)return false;
    for(const obj of walls)if(obj.w<=e&&obj.e>=w&&obj.n<=s&&obj.s>=n&&
      intersects(a,b,obj.a,obj.b,obj.r+r))return false;
    return !world.swept(a[0],a[1],b[0],b[1],buildingRadius)&&grade(a,b,dist(a,b))<=.7;
  };
}

function push(heap,node){
  let i=heap.length;
  while(i>0){
    const p=(i-1)>>1;
    if(node.f>=heap[p].f)break;
    heap[i]=heap[p];i=p;
  }
  heap[i]=node;
}
function pop(heap){
  const root=heap[0],last=heap.pop();
  if(heap.length){
    let i=0;
    while(2*i+1<heap.length){
      let j=2*i+1;
      if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;
      if(last.f<=heap[j].f)break;
      heap[i]=heap[j];i=j;
    }
    heap[i]=last;
  }
  return root;
}

// Weighted A* anchored exactly at B. Traversal away from the mapped
// carriageways costs more, but remains possible on plazas and approaches.
function search(origin,target,ok,step,scale=1.9){
  const first={p:origin,i:0,j:0,g:0,f:0,d:dist(origin,target)},heap=[first];
  const vertices=new Map([[0,{g:0}]]),stride=65536;
  let best=first,count=0,limit=12000;
  while(heap.length&&count++<limit){
    const current=pop(heap),vertex=vertices.get(current.i*stride+current.j);
    if(vertex.done)continue;
    vertex.done=true;
    if(current.d<best.d){
      best=current;
      if(best.d<=3)break;
      if(best.d<16)limit=Math.min(limit,count+600);
    }
    for(let i=current.i-1;i<=current.i+1;i++)for(let j=current.j-1;j<=current.j+1;j++){
      const index=i*stride+j;
      let v=vertices.get(index);
      if(!v){
        const p=[round(origin[0]+i*step),round(origin[1]+j*step)];
        v={p,g:Infinity,weight:world.road(...p)?1:4,d:dist(p,target)};
        vertices.set(index,v);
      }
      if(v.done)continue;
      const g=current.g+(i===current.i||j===current.j?step:step*Math.SQRT2)*v.weight;
      if(g>=v.g||!ok(current.p,v.p))continue;
      v.g=g;
      push(heap,{p:v.p,i,j,g,f:g+v.d*scale,d:v.d,prev:current});
    }
  }
  const path=[];
  for(let n=best;n;n=n.prev)path.push(n.p);
  return path.reverse();
}
function offRoad(a,b){
  const d=dist(a,b),n=Math.ceil(d);
  let miss=0;
  for(let i=0;i<n;i++){
    const t=(i+.5)/n;
    if(!world.road(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))miss++;
  }
  return d*miss/n;
}
function simplify(path,ok){
  const out=[path[0]],cost=[0];
  for(let j=1;j<path.length;j++)cost.push(cost[j-1]+offRoad(path[j-1],path[j]));
  for(let i=0;i<path.length-1;){
    let best=i+1;
    for(let j=i+2;j<path.length;j++){
      if(dist(path[i],path[j])>26)break;
      if(ok(path[i],path[j])&&offRoad(path[i],path[j])<=cost[j]-cost[i]+.5)best=j;
    }
    out.push(path[best]);
    i=best;
  }
  return out;
}

// The denser mesh is useful near town centres. Larger cells allow a
// longer road search outside town before trying a more direct approach.
function plan(origin,target,ok){
  let best;
  for(const [step,scale] of [[2.5,1.9],[4,2.9],[2.5,4.5]]){
    const path=search(origin,target,ok,step,scale);
    if(!best||dist(target,path.at(-1))<dist(target,best.at(-1)))best=path;
    if(dist(target,best.at(-1))<=18)break;
  }
  return simplify(best,ok);
}
// Intermediate hints from OSM track and path vertices in Lambert-93
// (amp.osm.pbf, rounded to the metre). These paths are absent from the
// five rendered carriageway classes. Hints bias the search only.
const trails={
  // Meyreuil · ways 25489319, 25489333
  6788679559:[[61626,32206],[61645,32278],[61649,32360]],
  // Saint-Antonin-sur-Bayon · way 27791169
  12208900075:[[71537,27412],[71644,27334],[71643,27190]]
};
function follow(origin,target,ok,node){
  const points=[origin];
  for(const hint of trails[node]||[]){
    const path=search(points.at(-1),hint,ok,2.5,3.8);
    if(dist(path.at(-1),hint)<12)points.push(...path.slice(1));
  }
  return [...simplify(points,ok),...plan(points.at(-1),target,ok).slice(1)];
}

// If the coarse mesh stops outside the target radius, try a
// final approach from the last two vertices. Keep full capsule clearance,
// bounded lengths and at least 2.5 m between successive guide points.
function approach(points,target,ok){
  if(points.length<2)return;
  for(let tenth=10;tenth<100;tenth++){
    const r=tenth/10;
    let best;
    for(let i=0;i<180;i++){
      const a=i*Math.PI/90;
      const p=[round(target[0]+r*Math.cos(a)),round(target[1]+r*Math.sin(a))];
      // Rounding each coordinate to centimetres can move a point just
      // outside the desired five-metre range. Check the real endpoints.
      if(tenth===50&&dist(target,p)>5+1e-8)continue;
      for(const skip of [1,0]){
        const from=points.at(-1-skip),length=dist(from,p);
        if(length<2.5||length>26||!ok(from,p))continue;
        const cost=length+(skip?0:dist(points.at(-2),from));
        if(!best||cost<best.cost)best={p,cost,skip};
      }
    }
    if(best){
      points.splice(points.length-best.skip,best.skip,best.p);
      return;
    }
  }
}

// Original pins 528992045 and 305120632 lie more than 10 m inside
// solid footprints. Keep both in the street inventory and use these two
// nearby OSM nodes for surveys only. Extracted from the same Geofabrik
// PBF as escale-streets.json, by node ID. Project EPSG:4326 -> EPSG:2154,
// subtract west and invert north at the local origin, then round to 0.1 m.
// Rows: [OSM name, x, z, node ID, longitude, latitude].
const extraPlaces={
  '13041':[['Pharmacie Caselles Cohen',60545.3,35585.9,5774628809,5.4769,43.4505185]],
  '13111':[['Hôtel Sainte Victoire',70588.5,23600.5,7588236297,5.6057368,43.5553874]]
};
function measure(points,target){
  let distance=0,off=0;
  for(let j=1;j<points.length;j++){
    distance+=dist(points[j-1],points[j]);
    off+=offRoad(points[j-1],points[j]);
  }
  return {distance,off,gap:round(dist(target,points.at(-1)))};
}
// Local bends picked from the existing footprint geometry. These are
// route hints, never changes to a place, footprint or collision rule.
// Each row has an existing guide point, corner(s) if needed and a rough
// exterior probe. The west side of Roquefort's town hall requires going
// around the whole wing. The nearest point across its wall is not visible.
const facades={
  9063982519:[[58568.5,26458],[58575.1,26439],[58573.5,26437]], // Naya
  5774628809:[[60536.77,35582.45],[60540.8,35574.9],[60548,35579]], // Gardanne
  690066380:[[41980,13964],[41971.2,13967.2]], // Lambesc
  8174683603:[[33851.36,16409],[33867.3,16390.4],[33871.9,16388.5]], // Pélissanne
  1373831389:[[70500,57868],[70523.25,57856.75],[70524.75,57835.75],
    [70524.75,57816.25],[70531.5,57814.75],[70557,57811],[70560.75,57810.25],
    [70574.25,57818.5],[70574.5,57821.5]], // Roquefort-la-Bédoule
  475373630:[[57200,37929.5],[57204.9,37950.2],[57211.3,37948.5]] // Simiane
};
function refineFacade(pick,id,walls,ok){
  const hints=facades[pick.node];
  if(!hints)return;
  const join=pick.points.findIndex(p=>dist(p,hints[0])<.001);
  if(join<0)throw Error('Missing approach connection for '+pick.title);
  const points=pick.points.slice(0,join+1).concat(hints.slice(1,-1));
  for(let i=join+1;i<points.length;i++){
    const a=points[i-1],b=points[i],d=dist(a,b);
    if(d<2.5||d>26||!ok(a,b))throw Error('Blocked corner for '+pick.title);
  }
  // Keep the 0.55 m envelope on the route and around all actors. Only the
  // final straight line at these two walls has less building clearance,
  // still 0.20 m and 0.13 m beyond the 0.29 m player radius respectively.
  const radius={8174683603:.49,1373831389:.42}[pick.node]||clearance;
  const straight=canWalk(id,walls,clearance,radius);
  const [x,z]=hints.at(-1),from=points.at(-1);
  let stop,gap=pick.gap-.1;
  for(let i=-25;i<=25;i++)for(let j=-25;j<=25;j++){
    const p=[round(x+i/100),round(z+j/100)],d=dist(p,pick.target),length=dist(from,p);
    if(d>=gap||length<2.5||length>26||!straight(from,p))continue;
    stop=p;gap=d;
  }
  if(!stop)throw Error('No safe facade approach for '+pick.title);
  points.push(stop);
  Object.assign(pick,measure(points,pick.target),{points});
}

const digest=name=>require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(dir,name+'.json'))).digest('hex');
const result={source:{attribution:'© OpenStreetMap contributors · ODbL 1.0',routesSha256:digest('escale-routes'),streetsSha256:digest('escale-streets'),extraPlaces},towns:{}};
for(const [i,{code,name}] of info.anchors.entries()){
  const route={...routes[code],...towns[code]},origin=route.points.at(-1),walls=obstacles(route,name,code);
  const candidates=(extraPlaces[code]||route.places).map(([title,x,z,node])=>({title,target:[x,z],node,range:dist(origin,[x,z])}))
    .filter(p=>p.range>=48).sort((a,b)=>a.range-b.range);
  const ok=canWalk(i+1,walls,clearance);
  let pick;
  for(const candidate of candidates.slice(0,4)){
    const {target,node,title,range}=candidate;
    const points=follow(origin,target,ok,node);
    const {distance,off,gap}=measure(points,target);
    const score=gap+off*.12+distance*.01;
    if(!pick||score<pick.score)pick={node,title,range,target,points,gap,distance,off,score};
    if(gap<=6&&off<20)break;
  }
  // Select the place before refining its approach, so a change to the
  // final few metres cannot displace a reachable town landmark.
  if(pick&&pick.gap>=10){
    approach(pick.points,pick.target,ok);
    Object.assign(pick,measure(pick.points,pick.target));
  }
  // Once a valid site exists, refine just the last leg. Keep its original
  // approach if a closer point would make the survey too short.
  if(pick&&pick.gap>5){
    const refined=pick.points.slice();
    approach(refined,pick.target,ok);
    const trial=measure(refined,pick.target);
    if(trial.gap<pick.gap&&trial.distance>=48)Object.assign(pick,trial,{points:refined});
  }
  if(pick)refineFacade(pick,i+1,walls,ok);
  if(!pick||pick.gap>=10||pick.distance<48||!Number.isSafeInteger(pick.node)||pick.node<=0)
    throw Error('No safe survey approach for '+code);
  const {node,points,gap,range,distance,off,title}=pick;
  console.log(code,name,Math.round(range),Math.round(distance),Math.round(off),gap,title);
  result.towns[code]={node,points,gap};
}
fs.writeFileSync(process.argv[2]||path.join(dir,'escale-survey.json'),JSON.stringify(result)+'\n');
