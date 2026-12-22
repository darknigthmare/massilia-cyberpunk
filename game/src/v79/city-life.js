/* SÔMA v0.79 — vie de la rue : rames de tramway et états visibles des unités.
 * Les quais sont réels (OpenStreetMap). L'axe de la voie est une ESTIMATION : la rue nommée la plus proche du quai,
 * décalée vers lui. Aucune voie ferrée n'existe dans les données de la carte. Rame et livrée sont fictives.
 * Tout est visuel : ni collision, ni dégât, ni transport ; la rame s'arrête devant le joueur et les véhicules. */
(root=>{
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),hyp=Math.hypot;
  const STREET=/^(pedestrian|residential|tertiary|secondary|living_street|unclassified)$/;
  const CFG=Object.freeze({near:16,min:45,side:2.4,maxSide:8,car:8.7,cars:3,speed:7,accel:1.1,brake:1.6,dwell:11,pause:34,look:9,width:2.2,body:45,fade:3});
  function project(p,line){let best=null,at=0;for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],dx=b[0]-a[0],dy=b[1]-a[1],l=hyp(dx,dy)||1e-6,t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(l*l),0,1),x=a[0]+dx*t,y=a[1]+dy*t,d=hyp(p[0]-x,p[1]-y);if(!best||d<best.d)best={d,s:at+t*l,side:Math.sign((p[0]-x)*dy-(p[1]-y)*dx)||1};at+=l;}return best&&{...best,length:at};}
  /* Axe estimé d'un arrêt : points locaux de la cellule [x,z], longueur et abscisse du quai ; null si aucune rue ne convient. */
  function tramLine(record,stop){
    const b=record?.boundsL93;if(!b||!stop?.metric)return null;let best=null;
    for(const f of record.featureCollection?.features||[]){const p=f.properties||{},g=p['soma:metricGeometry'];if(!STREET.test(p.highway||'')||!p.name||g?.type!=='LineString'||p.tunnel&&p.tunnel!=='no')continue;const q=project(stop.metric,g.coordinates);if(!q||q.d>CFG.near||q.length<CFG.min)continue;const score=q.d-Math.min(q.length,200)*.03;if(!best||score<best.score)best={score,q,line:g.coordinates,street:p.name,source:String(p.canonical_id||'')};}
    if(!best)return null;const {q,line}=best,off=clamp(q.d-CFG.side,0,CFG.maxSide)*q.side,cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2,pts=line.map((a,i)=>{const u=line[Math.max(0,i-1)],v=line[Math.min(line.length-1,i+1)],dx=v[0]-u[0],dy=v[1]-u[1],l=hyp(dx,dy)||1;return [a[0]+dy/l*off-cx,cy-(a[1]-dx/l*off)];});
    const at=[0];for(let i=1;i<pts.length;i++)at.push(at[i-1]+hyp(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
    return {id:stop.id,name:stop.name,street:best.street,source:best.source,estimated:true,pts,at,length:at.at(-1),stop:clamp(q.s/q.length*at.at(-1),0,at.at(-1))};
  }
  function pointAt(L,s){const n=L.pts.length;let i=1;while(i<n-1&&L.at[i]<s)i++;const a=L.pts[i-1],b=L.pts[i],k=(s-L.at[i-1])/((L.at[i]-L.at[i-1])||1),dx=b[0]-a[0],dz=b[1]-a[1];return {x:a[0]+dx*k,z:a[1]+dz*k,heading:Math.atan2(dx,dz)};}
  /* Avance d'une rame : entre par un bout, s'arrête au quai, repart, disparaît à l'autre bout. `blocks` : [x,z,rayon]. */
  function stepTram(L,T,dt,blocks=[]){
    const len=CFG.car*CFG.cars;if(T.wait>0){T.wait-=dt;T.v=0;if(T.wait<=0&&T.gone){T.gone=false;T.s=0;T.dir=-T.dir;T.served=false;}T.held=false;return T;}
    const front=T.s,stop=(T.dir>0?L.stop:L.length-L.stop)+len*.5;let room=Infinity;if(!T.served)room=Math.max(0,stop-front);T.held=false;
    for(const [x,z,r] of blocks)for(let d=-2;d<=CFG.look;d+=1.5){const s=front+d;if(s<0||s>L.length)continue;const p=pointAt(L,T.dir>0?s:L.length-s);if(hyp(p.x-x,p.z-z)<CFG.width*.5+r+.3){room=Math.min(room,Math.max(0,d-2.5));T.held=true;break;}}
    const cap=Math.min(CFG.speed,Math.sqrt(2*CFG.brake*room));T.v=T.v<cap?Math.min(cap,T.v+CFG.accel*dt):Math.max(cap,T.v-CFG.brake*2.5*dt);T.s+=T.v*dt;
    if(!T.served&&!T.held&&stop-T.s<.15){T.served=true;T.wait=CFG.dwell;T.v=0;}
    if(T.s-len>L.length){T.gone=true;T.wait=CFG.pause;T.v=0;}return T;
  }
  function newTram(seed=0){return {s:0,v:0,dir:seed%2?-1:1,wait:0,served:false,gone:false,held:false};}
  /* Caisses visibles : position, cap, opacité (fondu aux deux bouts de l'axe connu). */
  function trainCars(L,T){const out=[];if(T.gone)return out;for(let i=0;i<CFG.cars;i++){const s=T.s-CFG.car*(i+.5),a=clamp(Math.min(s,L.length-s)/CFG.fade+.5,0,1);if(a<=0)continue;const p=pointAt(L,T.dir>0?s:L.length-s),q=pointAt(L,clamp(T.dir>0?s+2.6:L.length-s-2.6,0,L.length)),r=pointAt(L,clamp(T.dir>0?s-2.6:L.length-s+2.6,0,L.length)),h=Math.atan2(q.x-r.x,q.z-r.z);out.push({x:p.x,z:p.z,heading:i===CFG.cars-1?h+Math.PI:h,mid:i>0&&i<CFG.cars-1,fade:a>=1?0:Math.max(.03,a),brake:T.v<.2});}return out;}

  /* ---- états visibles d'une unité : lus dans le jeu, jamais écrits ---- */
  function watch(){const seen=new Map(),bodies=new Map();let zone=null;
    /* `prep` : {charge, lourd, soin, reseau} — préparations en cours selon les propriétaires du jeu. */
    function state(q,now,prep={}){let m=seen.get(q.id);if(!m){m={hp:q.health,clock:q.attackClock||0,hits:0,shots:0,at:now,alive:q.health>0};seen.set(q.id,m);}m.at=now;
      if(q.health<m.hp-.01){m.hits++;m.hitAt=now;}m.hp=q.health;const c=Number(q.attackClock)||0;if(c>m.clock+.25){m.shots++;m.shotAt=now;}m.clock=c;const down=q.health<=0;if(!down)m.alive=true;
      const role=q.v32Role||'',melee=/blade|breach|melee|lame/i.test(role),recent=(t,d)=>t!==undefined&&now-t<d;let act=null,shot=['hit',m.hits];
      if(recent(m.shotAt,.7)&&(!recent(m.hitAt,.5)||m.shotAt>m.hitAt))shot=[melee?'melee':m.shots%6===0?'reload':'hit',melee||m.shots%6===0?'s'+m.shots:m.hits];
      if(prep.soin)act='medic';else if(prep.reseau)act='type';else if((Number(q.suppressed)||0)>0&&!melee&&!prep.charge)act='crouch';
      return {down,hit:m.hits,shot,act,strike:recent(m.shotAt,.28)?1-(now-m.shotAt)/.28:0,yield:!!q.v26Hold||q.state==='surrender',fired:recent(m.shotAt,.07)};}
    /* Unités vues vivantes puis tombées : le rendu natif les efface, on garde le corps un moment. */
    function fallen(list,z,now){if(z!==zone){zone=z;seen.clear();bodies.clear();}for(const q of list||[]){if(q.health>0){bodies.delete(q.id);continue;}if(seen.get(q.id)?.alive&&!bodies.has(q.id))bodies.set(q.id,{q:{...q},t:now});}
      for(const [id,b] of bodies)if(now-b.t>CFG.body){bodies.delete(id);seen.delete(id);}while(bodies.size>10)bodies.delete(bodies.keys().next().value);return [...bodies.values()].map(b=>b.q);}
    return {state,fallen,reset(){seen.clear();bodies.clear();zone=null;},get size(){return seen.size;}};}
  const API=Object.freeze({version:'0.79.0',CFG,project,tramLine,pointAt,stepTram,newTram,trainCars,watch});
  root.__SOMA_CITY79_LIFE__=API;if(node)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
