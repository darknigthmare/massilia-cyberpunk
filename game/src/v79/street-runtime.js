/* SOMA v79 — rue : feux de circulation, passages lumineux, piétons qui traversent, air brûlant des jours de canicule.
 * Les données embarquées ne portent ni feu ni passage relevé : ce mobilier est une invention de 2197, posée aux croisements
 * calculés depuis les voies réelles. Il ne change ni les voies, ni les sens de circulation, ni les collisions. Rien n'est sauvegardé. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,X=root.__SOMA_SPACES79__||(node?require('./spaces-runtime.js'):null),{tr}=X,{hypot,abs,sin,cos,PI,max,min}=Math;
  const T={note:tr('Feux et passages : mobilier fictif, posé aux croisements des voies réelles.','Lights and crossings: fictional equipment, set where the real roads meet.')};
  const CYCLE=34,MAX=10;
  /* Un cycle : axe A, axe B, puis tout le monde à pied. Aucun axe n'est vert pendant qu'un autre l'est, ni pendant le temps piéton. */
  function phase(t){const k=((t%CYCLE)+CYCLE)%CYCLE;const axis=k<10?['green','red']:k<12?['amber','red']:k<13?['red','red']:k<23?['red','green']:k<25?['red','amber']:['red','red'];return {k,axis,walk:k>=26&&k<32.5,left:k>=26&&k<32.5?32.5-k:0};}
  /* Croisements : points où se rejoignent au moins trois branches carrossables de directions distinctes. */
  function junctions(roads,limit=MAX,far=38){
    const ends=[],out=[];for(const r of roads||[]){if(!(r.length>3)||!(r.width>=3))continue;const c=cos(r.angle),s=sin(r.angle);for(const k of [-1,1])ends.push({x:r.x+c*r.length/2*k,z:r.z+s*r.length/2*k,ux:-c*k,uz:-s*k,len:r.length,w:r.width,r});}
    const used=new Set();for(const e of ends){if(used.has(e))continue;const g=ends.filter(q=>!used.has(q)&&hypot(q.x-e.x,q.z-e.z)<1.2);const arms=[];for(const q of g){used.add(q);if(!arms.some(a=>a.ux*q.ux+a.uz*q.uz>.8))arms.push(q);}
      if(arms.length<3)continue;const reach=max(...arms.map(a=>a.w))/2,good=arms.filter(a=>a.len>reach+7);if(good.length<2)continue;out.push({x:e.x,z:e.z,reach,arms:good,score:arms.length*4+arms.reduce((n,a)=>n+a.w,0)});}
    out.sort((a,b)=>b.score-a.score||a.x-b.x||a.z-b.z);const keep=[];for(const j of out){if(keep.length>=limit)break;if(keep.every(k=>hypot(k.x-j.x,k.z-j.z)>far))keep.push(j);}
    return keep.map((j,n)=>{const f=j.arms[0];return {x:j.x,z:j.z,shift:(n*7)%CYCLE,arms:j.arms.map(a=>({ux:a.ux,uz:a.uz,w:a.w,axis:abs(a.ux*f.ux+a.uz*f.uz)>.7?0:1,cross:j.reach+2.6,stop:j.reach+5,oneway:a.r.onewayDirection||0,len:a.len}))};});}
  /* Distance libre devant un véhicule jusqu'à la ligne d'arrêt, ou Infinity. `speed` : une ligne trop proche pour s'arrêter se franchit. */
  function stopAhead(list,t,v){let best=Infinity;const fx=sin(v.heading||0),fz=cos(v.heading||0);for(const j of list||[]){const dx=j.x-v.x,dz=j.z-v.z;if(abs(dx)>40||abs(dz)>40)continue;const p=phase(t+j.shift);for(const a of j.arms){if(p.axis[a.axis]==='green')continue;if(-(fx*a.ux+fz*a.uz)<.75)continue;const rx=v.x-j.x,rz=v.z-j.z,along=rx*a.ux+rz*a.uz,side=abs(rx*a.uz-rz*a.ux),d=along-a.stop-(v.half||2);if(side>a.w/2+1||d<-1.2||d>26)continue;const s=v.speed||0;if(p.axis[a.axis]==='amber'&&d<s*s/9)continue;best=min(best,max(0,d));}}return best;}
  /* Traversée : d'un trottoir à l'autre, sur la bande. */
  function lane(j,a){const nx=-a.uz,nz=a.ux,cx=j.x+a.ux*a.cross,cz=j.z+a.uz*a.cross,h=a.w/2+1;return {from:{x:cx-nx*h,z:cz-nz*h},to:{x:cx+nx*h,z:cz+nz*h},nx,nz,cx,cz};}
  const API={version:'0.79.0',CYCLE,phase,junctions,stopAhead,lane,heat:()=>0};root.__SOMA_STREET79__=API;if(node){module.exports=API;return;}

  const G=X.G,zone=()=>X.soma()?.zone,made=new Map();let clock=0,walkers=new Map(),stats={stops:0,crossed:0};
  const list=z=>{if(!z?.v52CellId||!z.static)return [];let m=made.get(z.id);if(!m||m.of!==z.static){const T56=root.__SOMA_TERRAIN56__,ok=junctions(z.roads).filter(j=>T56?.ground?.(z,j.x,j.z)!==null&&!j.arms.some(a=>G('waterContains')?.(z,j.x+a.ux*a.cross,j.z+a.uz*a.cross)));m={of:z.static,list:ok};made.set(z.id,m);if(made.size>12)made.delete(made.keys().next().value);}return m.list;};
  const calm=()=>!!X.S()?.settings?.reduceMotion;
  /* ---- piétons : seuls les passants sans rôle nommé, un trajet à la fois ---- */
  const plain=n=>n&&!n.name&&!n.police&&!n.nightAnchored&&!n.characterId&&!n.spaces79Post&&!(n.panic>0)&&n.health!==0;
  function people(z,dt){const c=X.soma().camera;for(const [n,w] of walkers){if(!z.actors.includes(n)||n.panic>0){walkers.delete(n);continue;}
      const p=phase(clock+w.j.shift),t=w.go?w.to:w.from,dx=t.x-n.x,dz=t.z-n.z,d=hypot(dx,dz);w.age+=dt;if(!w.go&&(w.age>40||hypot(n.x-w.from.x,n.z-w.from.z)>26)){walkers.delete(n);continue;}
      if(!w.go){n.targetX=t.x;n.targetZ=t.z;if(d<2.4&&p.walk&&p.left>w.time){w.go=true;w.age=0;n.x0=undefined;}else if(d<1){n.vx=n.vz=0;n.heading=Math.atan2(w.to.x-n.x,w.to.z-n.z);}continue;}
      if(d<.25||w.age>9){n.homeX=n.x;n.homeZ=n.z;n.targetX=n.x;n.targetZ=n.z;stats.crossed++;walkers.delete(n);continue;}
      const v=1.35,k=min(d,v*dt);n.x+=dx/d*k;n.z+=dz/d*k;n.vx=dx/d*v;n.vz=dz/d*v;n.heading=Math.atan2(dx,dz);n.targetX=t.x;n.targetZ=t.z;}
    if(walkers.size>=8)return;for(const j of list(z)){if(hypot(j.x-c.x,j.z-c.z)>70)continue;for(const a of j.arms){let L=lane(j,a);if([...walkers.values()].filter(w=>w.a===a).length>=2)continue;const n=z.actors.find(n=>plain(n)&&!walkers.has(n)&&min(hypot(n.x-L.from.x,n.z-L.from.z),hypot(n.x-L.to.x,n.z-L.to.z))<16);if(!n)continue;
        let from=L.from,to=L.to;if(hypot(n.x-to.x,n.z-to.z)<hypot(n.x-from.x,n.z-from.z))[from,to]=[to,from];if(G('blocked')?.(z,from.x,from.z,.3)||G('blocked')?.(z,to.x,to.z,.3))continue;walkers.set(n,{j,a,from,to,go:false,age:0,time:hypot(from.x-to.x,from.z-to.z)/1.35*.8});if(walkers.size>=8)return;}}}
  /* ---- image ---- */
  const COL={green:[.2,2.2,.9],amber:[2.4,1.3,.15],red:[2.4,.18,.12],off:[.03,.035,.04]},POLE=[.10,.12,.14],CY=[.25,1.5,1.45],MA=[1.3,.22,.8],DIM=[.30,.34,.36];
  function draw(g){const z=zone(),T56=root.__SOMA_TERRAIN56__,c=X.soma().camera;if(!z?.v52CellId||!g)return;const y=(x,q)=>T56?.activeFor?.(z)?T56.ground(z,x,q):0;
    for(const j of list(z)){const d=hypot(j.x-c.x,j.z-c.z);if(d>95)continue;const p=phase(clock+j.shift),blink=p.walk&&p.left<2.2&&!calm()&&(p.left*3%1)<.5;
      for(const a of j.arms){const L=lane(j,a),n=max(3,Math.floor(a.w/.95)),state=p.axis[a.axis],lit=p.walk&&!blink?CY:DIM;
        for(let i=0;i<n;i++){const k=(i+.5)/n*a.w-a.w/2,x=L.cx+L.nx*k,q=L.cz+L.nz*k,h=y(x,q);if(h===null)continue;g.obox([x,h+.085,q],[L.nx,0,L.nz],[0,1,0],[a.ux,0,a.uz],.46,.012,2.5,lit);}
        const sx=j.x+a.ux*a.stop,sz=j.z+a.uz*a.stop,h0=y(sx,sz);if(h0!==null)g.obox([sx,h0+.08,sz],[L.nx,0,L.nz],[0,1,0],[a.ux,0,a.uz],a.w*.92,.012,.2,state==='green'?DIM:MA);
        if(d>75)continue;const m=a.w/2+.7,px=j.x+a.ux*(a.stop+.2)-L.nx*m,pz=j.z+a.uz*(a.stop+.2)-L.nz*m,h=y(px,pz);if(h===null||G('blocked')?.(z,px,pz,.12))continue;
        g.cyl(px,h,pz,.055,3.1,POLE,8);const F=[a.ux,0,a.uz],R=[L.nx,0,L.nz],O=(u,w2,hh,dd,off,col)=>g.obox([px+a.ux*off,h+u,pz+a.uz*off],R,[0,1,0],F,w2,hh,dd,col);
        O(2.72,.30,.86,.16,.02,[.05,.06,.07]);['red','amber','green'].forEach((s,i)=>O(2.98-i*.26,.17,.17,.03,.115,state===s?COL[s]:COL.off));O(1.55,.22,.30,.10,.03,[.05,.06,.07]);O(1.55,.13,.19,.03,.09,p.walk?blink?COL.off:CY:COL.red.map(v=>v*.6));}}}
  /* ---- branchements ---- */
  const dyn=v=>v&&!G('isFlyingVehicleKind')?.(v.kind)&&!G('isWaterVehicleKind')?.(v.kind);
  X.every(()=>{X.wrap('vehicleAheadDistance',base=>function(v,...r){const d=base.call(this,v,...r);if(!dyn(v)||v.dispatch||v.id===X.S()?.driving)return d;const spec=G('vehicleSpec')(v),s=stopAhead(list(zone()),clock,{x:v.x,z:v.z,heading:v.heading,speed:v.speed,half:spec.length/2});if(s===Infinity)return d;stats.stops++;/* le moteur garde une marge de 1,45 longueur : on la lui rend pour s'arrêter à la ligne */return min(d,s+spec.length*1.35);});
    X.wrap('updateAI',base=>function(dt,...r){const o=base.call(this,dt,...r),z=zone();if(z?.v52CellId){const k=min(.1,Number(dt)||0);clock+=k;try{people(z,k);}catch(e){X.err(e);}}return o;});
    X.wrap('dynamicGeo',base=>function(...a){const g=base.apply(this,a);try{draw(g);}catch(e){X.err(e);}return g;});});
  /* ---- canicule : tremblement de l'air au loin et lumière blanche ; rien si les mouvements sont réduits ---- */
  let warm=0,veil=null;API.heat=()=>warm;
  X.every(()=>{const h=root.__SOMA_CIVIC79__?.scorching?.()?1:0;warm+=(h-warm)*.35;if(warm<.02)warm=h?warm:0;if(!veil&&warm>.1){veil=document.createElement('div');veil.id='heat79';veil.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity 1.5s;background:linear-gradient(#ffd9a033,#ffb14d1f 55%,#ff8a3d14)';document.body.appendChild(veil);}if(veil)veil.style.opacity=G('paused')===true?0:warm;});
  Object.assign(API,{list:()=>list(zone()),clock:()=>clock,setClock:t=>{clock=+t||0;},walkers:()=>[...walkers.entries()].map(([n,w])=>({id:n.id,go:w.go,x:n.x,z:n.z})),stats:()=>({...stats}),draw});
})(typeof window!=='undefined'?window:globalThis);
