/* SOMA v79 — cadastre public : les vraies parcelles du plan cadastral, lues par le personnage à travers son interface.
 * Le trait est posé sur le relief, là où passe la limite ; le cartouche dit la parcelle sous ses pieds, sa section et sa contenance
 * déclarée. Le plan cadastral n'est pas un bornage : rien n'en est déduit, ni mur, ni obstacle, ni propriétaire.
 * Données : DGFiP, `art/marseille/cadastre/`. Éphémère : rien n'est sauvegardé. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,X=root.__SOMA_SPACES79__||(node?require('./spaces-runtime.js'):null),{tr,tf}=X,{min,max,hypot,floor,round,ceil}=Math,HALF=125;
  const T={on:tr('Cadastre public affiché','Public land registry shown'),off:tr('Cadastre masqué','Land registry hidden'),title:tr('Cadastre public','Public land registry'),none:tr('Voie publique ou domaine non cadastré','Public road or unregistered land'),out:tr('Pas de plan cadastral ici','No land registry here'),load:tr('Lecture du plan…','Reading the plan…'),
    plot:tf('Section {0} · parcelle {1}','Section {0} · plot {1}'),area:tf('{0} m² déclarés','{0} m² declared'),src:tf('DGFiP, plan cadastral, {0} · limites indicatives','DGFiP land registry, {0} · indicative boundaries'),town:tf('Marseille {0}e','Marseille district {0}'),first:tr('Marseille 1er','Marseille district 1')};

  /* ---- règles pures ---- */
  /* Ligne du fichier : [commune, préfixe, section, numéro, contenance, contours en décimètres (point puis écarts)]. */
  const decode=rows=>rows.map(([town,prefix,section,number,area,rings])=>{const box=[1e9,1e9,-1e9,-1e9];return {id:town+prefix+section+'-'+number,town,prefix,section,number,area,box,rings:rings.map(r=>{let x=0,z=0;const out=[];for(let i=0;i<r.length;i+=2){x+=r[i];z+=r[i+1];const p=[x/10,z/10];out.push(p);box[0]=min(box[0],p[0]);box[1]=min(box[1],p[1]);box[2]=max(box[2],p[0]);box[3]=max(box[3],p[1]);}return out;})};});
  const inRing=(r,x,z)=>{let k=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])k=!k;}return k;};
  const has=(p,x,z)=>x>=p.box[0]&&x<=p.box[2]&&z>=p.box[1]&&z<=p.box[3]&&p.rings.reduce((k,r)=>k!==inRing(r,x,z),false);
  const find=(list,x,z)=>list.find(p=>has(p,x,z))||null;
  /* Morceau de segment dans le carré de la cellule ; null s'il n'y passe pas. */
  function clip(a,b,h=HALF){let t0=0,t1=1;const d=[b[0]-a[0],b[1]-a[1]];for(let i=0;i<2;i++)for(const s of [-1,1]){const q=h-s*a[i],p=s*d[i];if(!p){if(q<0)return null;}else if(p>0)t1=min(t1,q/p);else t0=max(t0,q/p);}return t0<t1?[[a[0]+d[0]*t0,a[1]+d[1]*t0],[a[0]+d[0]*t1,a[1]+d[1]*t1]]:null;}
  /* Une limite commune à deux parcelles n'est tracée qu'une fois. */
  function edges(list){const seen=new Set(),out=[];for(const p of list)for(const r of p.rings)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],k=a[0]<b[0]||a[0]===b[0]&&a[1]<b[1]?a+'|'+b:b+'|'+a;if(seen.has(k))continue;seen.add(k);const c=clip(a,b);if(c)out.push(c);}return out;}
  /* Bordure basse posée sur le relief (dessus et deux flancs) : assez large pour dépasser du mur qui suit la limite. 9 nombres par sommet, comme la géométrie des cellules. `ground` : altitude, null si inconnue. */
  function ribbon(lines,ground,rgb,half=.14,lift=.12,step=4){const v=[];for(const [a,b] of lines){const l=hypot(b[0]-a[0],b[1]-a[1]);if(l<.05)continue;const nx=-(b[1]-a[1])/l*half,nz=(b[0]-a[0])/l*half,n=max(1,ceil(l/step));let p=null;
      for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n,h=ground(x,z),q=Number.isFinite(h)?[x,h+lift,z]:null;if(p&&q){const A=[p[0]-nx,p[1],p[2]-nz],B=[p[0]+nx,p[1],p[2]+nz],C=[q[0]+nx,q[1],q[2]+nz],D=[q[0]-nx,q[1],q[2]-nz];for(const w of [A,B,C,A,C,D])v.push(...w,0,1,0,...rgb);const low=w=>[w[0],w[1]-lift-.1,w[2]],m=[nx/half,0,nz/half];for(const [P,Q,s] of [[A,D,-1],[C,B,1]])for(const w of [low(P),P,Q,low(P),Q,low(Q)])v.push(...w,m[0]*s,0,m[2]*s,...rgb.map(c=>c*.8));}p=q;}}
    return new Float32Array(v);}
  const digits=s=>String(s).replace(/^0+(?=.)/,''),town=c=>/^132(0[1-9]|1[0-6])$/.test(c)?(c==='13201'?T.first:T.town(+c.slice(3))):'';
  const label=p=>T.plot((p.prefix&&p.prefix!=='000'?p.prefix+' ':'')+p.section,digits(p.number)),area=n=>String(round(n)).replace(/\B(?=(\d{3})+$)/g,' ');
  const API={version:'0.79.0',T,decode,has,find,clip,edges,ribbon,label,area,town};root.__SOMA_CADASTRE79__=API;if(node){module.exports=API;return;}

  /* ================= navigateur ================= */
  const DIR='art/marseille/',G=X.G,zone=()=>X.soma()?.zone,cam=()=>X.soma()?.camera,CYAN=[.25,1.9,2.1],ROSE=[2,.45,1.25],plots=new Map(),mesh=new Map();let on=false,asked=null,index=null,here=null,panel=null,date='',drawn=0,lit=null;
  const engine=()=>root.__SOMA_CITY79__?.engine?.()||null,ground=z=>{const t=root.__SOMA_TERRAIN56__;return t?.activeFor?.(z)?(x,q)=>t.ground(z,x,q):()=>0;};
  const listing=()=>asked||=(async()=>{const m=new Map();for(const at of ['','local/'])try{const r=await fetch(DIR+at+'cadastre/index.json');if(!r.ok)continue;const o=await r.json();if(o.schema!=='soma-v79/marseille-cadastre/1')continue;date=o.date;for(const id of Object.keys(o.cells))if(!m.has(id))m.set(id,at+'cadastre/'+id+'.json.gz');}catch(e){X.err(e);}return index=m;})();
  function load(id){if(plots.has(id)||!index?.has(id))return;plots.set(id,null);fetch(DIR+index.get(id)).then(r=>{if(!r.ok)throw Error('plan cadastral absent : '+id);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}).then(d=>plots.set(id,decode(d))).catch(e=>{X.err(e);index.delete(id);plots.delete(id);});}
  const around=z=>[...(root.__SOMA_V52__?.zones?.().values()||[])].filter(q=>q.v52CellId&&Math.abs(q.v52GridX-z.v52GridX)<=1&&Math.abs(q.v52GridY-z.v52GridY)<=1);
  function clear(){const e=engine();for(const id of mesh.keys())e?.removeCell('cad/'+id);if(lit)e?.removeCell('ici/'+lit);lit=null;mesh.clear();here=null;}
  function draw(z){const e=engine(),M=root.__SOMA_CITY79_MESH__;if(!e||!M)return;const ring=around(z),ids=new Set(ring.map(q=>q.v52CellId));for(const id of [...mesh.keys()])if(!ids.has(id)){e.removeCell('cad/'+id);mesh.delete(id);}for(const id of [...plots.keys()])if(!ids.has(id)&&plots.get(id))plots.delete(id);
    ring.sort((a,b)=>(a!==z)-(b!==z));for(const q of ring){const id=q.v52CellId,list=plots.get(id);if(!list||!q.static||mesh.has(id)&&(!mesh.get(id)||e.hasCell('cad/'+id)))continue;const v=ribbon(edges(list),ground(q),CYAN);mesh.set(id,v.length/162);if(v.length)e.addCell('cad/'+id,M.pack(v,{w:q.w,h:q.h}));return;/* une cellule par passage */}}
  function read(z){const c=cam(),id=z.v52CellId,list=plots.get(id),p=list?find(list,c.x,c.z):null,k=id+(p?.id||'');if(k===here&&list)return;here=list?k:null;const e=engine(),M=root.__SOMA_CITY79_MESH__;if(lit)e?.removeCell('ici/'+lit);lit=null;if(p&&e&&M){const v=ribbon(edges([p]),ground(z),ROSE,.2,.16);if(v.length){e.addCell('ici/'+id,M.pack(v,{w:z.w,h:z.h}));lit=id;}}
    const box=panel.querySelector('[data-t]');box.replaceChildren();const line=(t,s)=>{const d=document.createElement('div');d.textContent=t;d.style.cssText=s;box.append(d);};
    line(T.title,'color:#59d9d2;font-size:11px;letter-spacing:.08em;text-transform:uppercase');line(!index?.has(id)?T.out:!list?T.load:p?label(p):T.none,'font-size:16px;color:#f4f1e8;margin:2px 0');if(p){line([town(p.town),p.area?T.area(area(p.area)):''].filter(Boolean).join(' · '),'color:#ff8fc2');}line(T.src(date),'color:#8fa9b0;font-size:10.5px;margin-top:3px');}
  /* Plan au nord, 90 m de côté, autour du personnage. */
  function plan(z){const cv=panel.querySelector('canvas'),g=cv.getContext('2d'),W=cv.width,k=W/90,c=cam(),list=plots.get(z.v52CellId);g.fillStyle='#07131a';g.fillRect(0,0,W,W);g.lineWidth=2;
    for(const q of around(z)){const l=plots.get(q.v52CellId);if(!l)continue;const ox=(q.v52GridX-z.v52GridX)*250-c.x,oz=(q.v52GridY-z.v52GridY)*250-c.z;for(const p of l){if(p.box[0]+ox>45||p.box[2]+ox<-45||p.box[1]+oz>45||p.box[3]+oz<-45)continue;const mine=q===z&&here===z.v52CellId+p.id;g.beginPath();for(const r of p.rings)r.forEach(([x,y],i)=>g[i?'lineTo':'moveTo']((x+ox+45)*k,(y+oz+45)*k)),g.closePath();if(mine){g.fillStyle='#ff5fa833';g.fill('evenodd');}g.strokeStyle=mine?'#ff5fa8':'#2f8f95';g.stroke();}}
    g.save();g.translate(W/2,W/2);g.rotate(Math.PI-c.yaw);g.fillStyle='#ffbe5c';g.beginPath();g.moveTo(0,-14);g.lineTo(10,12);g.lineTo(-10,12);g.fill();g.restore();return !!list;}
  function show(v){on=v;if(!panel){panel=document.createElement('div');panel.id='cadastre79';panel.setAttribute('role','status');panel.style.cssText='position:fixed;left:18px;top:calc(50% + 26px);transform:translateY(-50%);z-index:11;width:204px;padding:10px 12px;background:#06121ae0;border-left:3px solid #59d9d2;font:13px/1.35 system-ui,sans-serif;color:#dfeef0;pointer-events:none';panel.innerHTML='<canvas width="352" height="352" style="width:176px;height:176px;display:block;margin-bottom:8px" aria-hidden="true"></canvas><div data-t></div>';document.body.append(panel);}panel.hidden=!v;panel.style.display=v?'':'none';if(!v)clear();else{here=null;listing();}}
  function toggle(){const z=zone();if(!on&&!z?.v52District)return X.say(T.out,2.5);show(!on);X.say(on?T.on:T.off,1.6);}
  root.addEventListener('keydown',e=>{if(e.code!=='Comma'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||G('paused')===true||document.querySelector('.modal.open')||e.target?.closest?.('input,textarea,select'))return;if(!(X.S()?.health>0))return;toggle();});
  const frame=()=>{if(!on)return;const z=zone();if(!z?.v52District){show(false);return;}panel.style.visibility=G('paused')===true?'hidden':'';if(!index)return;for(const q of around(z))load(q.v52CellId);draw(z);read(z);plan(z);drawn=[...mesh.values()].reduce((a,b)=>a+b,0);};
  setInterval(()=>{try{frame();}catch(e){X.err(e);}},150);
  Object.assign(API,{toggle,on:()=>on,here:()=>{const z=zone(),l=z&&plots.get(z.v52CellId);return l?find(l,cam().x,cam().z):null;},plots:id=>plots.get(id)||null,status:()=>({on,date,known:index?.size??0,drawn:[...mesh.keys()],segments:drawn})});
})(typeof window!=='undefined'?window:globalThis);
