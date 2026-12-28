/* SOMA v79 — ville réelle : branche le moteur dédié sur le jeu.
 * Prend la main sur `renderer.draw` uniquement dans les cellules géographiques réelles ; partout ailleurs, sur un rendu
 * logiciel, au choix « natif » ou en cas d'échec, le rendu natif dessine.
 * Ne change ni l'heure, ni la météo choisie, ni les collisions, ni la visée : il les lit et les montre.
 * État : `state.flags.city79` (qualité choisie). Aucun domaine de sauvegarde, aucune clé de stockage. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,Sky=root.__SOMA_CITY79_SKY__||(node?require('./city-sky.js'):null),Mesh=root.__SOMA_CITY79_MESH__||(node?require('./city-mesh.js'):null),Water=root.__SOMA_CITY79_WATER__||(node?require('./city-water.js'):null),Grass=root.__SOMA_CITY79_GRASS__||(node?require('./city-grass.js'):null),Models=root.__SOMA_CITY79_MODELS__||(node?require('./city-models.js'):null),EN=root.__SOMA_VENUE79_ENGINE__||(node?require('./venue-engine.js'):null),Engine=root.__SOMA_CITY79_ENGINE__||(node?require('./city-engine.js'):null);
  const FLAG='city79',QUALITIES=Object.freeze(['auto','native','basse','moyenne','haute','ultra']),LABEL=Object.freeze({auto:'Automatique',native:'Rendu d’origine',basse:'Basse',moyenne:'Moyenne',haute:'Haute',ultra:'Ultra (carte graphique puissante)'});
  const LADDER=Object.freeze([['native',1],['basse',.5],['basse',.65],['basse',.85],['basse',1],['moyenne',.8],['moyenne',1],['haute',1]].map(Object.freeze)),CELL=250;
  const normalize=raw=>({v:1,quality:QUALITIES.includes(raw?.quality)?raw.quality:'auto'});
  /* Une décision par fenêtre de mesure. Descendu au rendu natif, on n'en remonte pas tout seul. */
  /* `low` : palier le plus bas permis. Sur une vraie carte graphique, jamais le rendu d'origine en blocs. */
  function adapt(step,ms,hold,low=0){if(ms>30&&step>low)return {step:step-1,hold:hold+2};if(step>0&&ms<14&&step<LADDER.length-1&&hold<=0)return {step:step+1,hold:0};return {step,hold:Math.max(0,hold-.25)};}
  /* Brume du rendu natif (panneaux, créatures) équivalente à la portée visuelle du moteur. */
  const nativeFog=vis=>Math.min(.05,3.6/vis);
  function displayTone(c){return c.map(v=>{const x=Math.max(0,v)*1.55*.6;return Math.pow(Math.min(1,(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14)),1/2.2);});}
  /* Volumes éloignés d'un enregistrement OSM ; `h` fournit hauteur, altitude de base et couleurs déjà employées par le jeu. */
  function farItems(record,h,ox,oz){const out=[];for(const f of record.featureCollection?.features||[]){const p=f.properties||{};if(p['soma:layer']!=='buildings'||!Array.isArray(p['soma:mesh53']))continue;const b=h(p,p.canonical_id||f.id);if(!b)continue;const q=v=>[v[0]-ox,oz-v[1]];
      for(const m of p['soma:mesh53'])if(m.areaM2>=12)out.push({...b,area:m.areaM2,walls:b.open?[]:m.wallsL93.map(w=>w.map(q)),roof:m.trianglesL93.map(t=>t.map(q))});}return out;}
  const API={version:'0.79.0',ownsBeasts:()=>false,FLAG,QUALITIES,LABEL,LADDER,normalize,adapt,nativeFog,displayTone,farItems};
  if(node){module.exports=API;return;}
  API.puff=(...a)=>!!(R.on&&X.stage?.puff(...a));
  root.__SOMA_CITY79__=API;

  /* ================= navigateur ================= */
  const G=n=>{try{return (0,eval)(n);}catch{return undefined;}},soma=()=>root.__SOMA__,S=()=>soma()?.state,V52=()=>root.__SOMA_V52__,PERF=()=>root.__SOMA_PERF65__,TERR=()=>root.__SOMA_TERRAIN56__;
  const R={engine:null,on:false,failed:null,errors:[],step:5,hold:0,frames:[],soft:false,installed:false,wx:null,state:null,last:0,time:0,epoch:0,packed:new Map(),lights:new Map(),job:null,far:{todo:null,done:0,buildings:0,revision:null},grid:{G:null,key:'',at:null,job:null},ms:{pack:0,packMax:0,far:0,grid:0},light:null,lightAt:0,bursts:[],skipped:0,avoided:0,median:null,shown:0};
  const EMPTY=new Float32Array(0),err=e=>{const t=String(e?.message||e);if(R.errors.length<12&&!R.errors.includes(t))R.errors.push(t);};
  const setting=()=>normalize(S()?.flags?.[FLAG]).quality,plan=()=>{const q=setting();return q==='auto'?LADDER[R.step]:[q,1];};
  const real=z=>!!z?.v52District&&!z.indoor&&!!root.__SOMA_V53_CORE__?.isSourceDeclared(z.v50Record);
  /* Lieux hors de la ville relevée (anciennes zones, intérieurs, repaires) : même moteur, sans relief ni lointain. Le cyberespace et les salles déjà tenues par le moteur des lieux gardent leur rendu. */
  const plain=z=>!!z?.static?.length&&!real(z)&&z.type!=='v27-cyber'&&!root.__SOMA_VENUE79__?.holds?.(z);
  const CLOSED=/interior|metro|garage|service|shop|hideout|nightlife|transit|social|police|annex/,closed=z=>!!(z.indoor||z.v51Interior||CLOSED.test(z.type||''));
  /* Les lieux fermés d'origine n'ont pas de plafond (le rendu natif le cachait dans le noir) : dalle et réglettes ajoutées à l'image seulement, sans collision. */
  function roofed(a,z){if(real(z)||!closed(z))return a;let top=0,has=0;const hx=z.w/2,hz=z.h/2;for(let i=0;i<a.length;i+=27){for(let k=1;k<27;k+=9)if(a[i+k]>top&&a[i+k]<14)top=a[i+k];if(a[i+4]<-.5&&a[i+1]>2.2&&Math.abs((a[i+9]-a[i])*(a[i+20]-a[i+2])-(a[i+18]-a[i])*(a[i+11]-a[i+2]))>hx*hz)has=1;}
    if(has||top<2.2||!(hx>0))return a;const o=[],y=Math.min(top,9),q=(x0,z0,x1,z1,h,c)=>{const v=(x,w)=>o.push(x,h,w,0,-1,0,...c);v(x0,z0);v(x1,z0);v(x1,z1);v(x0,z0);v(x1,z1);v(x0,z1);};q(-hx,-hz,hx,hz,y,[.3,.31,.33]);for(const [x0,z0,x1,z1,nx,nz] of [[-hx,-hz,hx,-hz,0,1],[hx,hz,-hx,hz,0,-1],[-hx,hz,-hx,-hz,1,0],[hx,-hz,hx,hz,-1,0]]){const v=(x,h,w)=>o.push(x,h,w,nx,0,nz,.2,.22,.25);v(x0,0,z0);v(x1,0,z1);v(x1,y,z1);v(x0,0,z0);v(x1,y,z1);v(x0,y,z0);}
    const nx=Math.max(1,Math.min(5,Math.round(z.w/14))),nz=Math.max(1,Math.min(5,Math.round(z.h/12)));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=(i+.5)/nx*z.w-hx,w=(j+.5)/nz*z.h-hz;q(x-1.6,w-.16,x+1.6,w+.16,y-.03,[1.5,1.42,1.25]);}
    const f=new Float32Array(a.length+o.length);f.set(a);f.set(o,a.length);return f;}
  const cid=z=>z.v52CellId||'lieu:'+z.id,gx=z=>real(z)?z.v52GridX:0,gy=z=>real(z)?z.v52GridY:0,known=z=>real(z)||plain(z);
  const wanted=()=>R.installed&&!R.failed&&plan()[0]!=='native'&&!root.document?.hidden;
  const active=()=>wanted()&&known(soma()?.zone)&&!!soma().zone.static;
  const calm=()=>!!S()?.settings?.reduceMotion;

  function setQuality(q){const s=S();if(!s||!QUALITIES.includes(q))return false;s.flags??={};s.flags[FLAG]={v:1,quality:q};R.failed=null;R.frames=[];try{G('save')?.();}catch(e){err(e);}sync(true);return true;}
  /* Bascule natif ⇄ moteur : le tampon composite natif (jusqu'à 80 Mo) n'existe que quand il sert. */
  function sync(force){const on=active();if(on===R.on&&!force)return;R.on=on;document.body.classList.toggle('city79',on);const z=soma()?.zone;
    if(on){R.engine.setQuality(plan()[0]);if(known(z))recompose();}
    else{if(plan()[0]==='native'||R.failed){stopJobs();dropModels();R.engine?.sleep(true);R.packed.clear();R.lights.clear();R.far={todo:null,done:0,buildings:0,revision:null};R.grid={G:null,key:'',at:null,job:null};}else R.engine?.sleep(false);if(known(z)&&z.static)recompose();}
    PERF()?.gate?.invalidate?.();}
  function recompose(){try{PERF().cache.clear();root.__SOMA_V54__?.refreshScene(true);}catch(e){err(e);}}
  function stopJobs(){R.job=null;R.grid.job=null;}

  /* ---- cellules ---- */
  const near=z=>!real(z)?[z]:[...V52().zones().values()].filter(q=>q.static&&real(q)&&Math.abs(q.v52GridX-z.v52GridX)<=1&&Math.abs(q.v52GridY-z.v52GridY)<=1&&q.v50Record.sourceReceipt.sha256===z.v50Record.sourceReceipt.sha256);
  const stamp=q=>R.packed.get(cid(q)),M79=()=>root.__SOMA_MARSEILLE79__,fresh=q=>{const p=stamp(q);return !!p&&p.a===q.static&&p.n===q.static.length&&p.r===(q.__v65Revision||0)&&p.m===(real(q)&&!!M79()?.get(q))&&p.f===furnished(q);};
  /* Mobilier des anciens lieux (meuble-runtime) : ses boîtes ne quittent l'image qu'une fois les modèles là. */
  const F79=()=>root.__SOMA_MEUBLES79__,furnished=q=>!real(q)&&!!X.packs.furniture&&!!F79(),plan79=(q,a)=>{if(!furnished(q))return null;try{return F79().plan(q,a,X.packs.furniture,closed(q));}catch(e){err(e);return null;}};
  /* Relevés publics de la cellule : toits plats natifs remplacés, arbres et photo ajoutés. */
  const survey=q=>{const c=real(q)&&M79()?.get(q);return c?{c,...M79().swap(q,c)}:null;};
  function commit(q,p,s){const id=cid(q);R.engine.addCell(id,p);R.engine.addLawn(id,real(q)?Grass.lawns(p):null);if(s){const m=s.finish();R.engine.addCell('toit/'+id,m.roofs);R.engine.addCell('arbre/'+id,m.trees);R.engine.addPhoto(id,s.c.photo,null,s.c.kept.size>24);R.roofs=m.roofs.triangles;}else forget(id);R.packed.set(id,{a:q.static,n:q.static.length,r:q.__v65Revision||0,m:!!s,f:furnished(q)});R.lights.set(id,{gx:gx(q),gy:gy(q),flat:!real(q),list:furnished(q)?p.lights.concat(F79().lights(q)):p.lights});R.epoch++;}
  const forget=id=>{R.engine.removeCell('toit/'+id);R.engine.removeCell('arbre/'+id);R.engine.removePhoto(id);};
  function packNow(q){const t=performance.now(),s=survey(q),a=PERF().asFloat32(q.static);commit(q,Mesh.pack(roofed(a,q),{w:q.w,h:q.h,skip:s?.skip,drop:plan79(q,a)?.drop,dry:real(q)?0:closed(q)?2:1}),s);const ms=performance.now()-t;R.ms.pack=ms;R.ms.packMax=Math.max(R.ms.packMax,ms);}
  /* Travail étalé : au plus `budget` ms par image, une tâche à la fois, abandonnée si sa cellule a changé. */
  function work(z,budget){
    const end=performance.now()+budget,ring=near(z);
    const o=real(z)&&M79()?.overview(z);if(o&&(R.over!==o||!R.engine.hasOverview())){R.over=o;R.engine.addPhoto(null,o.image,o);}
    const h=real(z)&&M79()?.horizon?.();if(h&&!R.engine.hasHorizon()){R.engine.setHorizon(h.mesh||=Mesh.horizon(h),h.image,h.over);return;}
    const b=real(z)&&M79()?.sea?.();if(b&&!R.engine.hasSea()){R.wide||=Water.wide(b);R.engine.setSea(R.wide);R.far.revision=null;return;}
    for(const id of R.engine.cellIds()){if(id.includes('/')||id===cid(z))continue;const q=[...V52().zones().values()].find(c=>c.v52CellId===id);if(!q?.static||Math.abs(q.v52GridX-z.v52GridX)>2||Math.abs(q.v52GridY-z.v52GridY)>2){R.engine.removeCell(id);forget(id);R.packed.delete(id);R.lights.delete(id);R.epoch++;}}
    if(R.job&&(R.job.q.static!==R.job.a||!ring.includes(R.job.q)))R.job=null;
    if(!R.job){const q=ring.find(c=>!fresh(c));if(q){const b=PERF().asFloat32(q.static),a=roofed(b,q),s=survey(q);R.job={q,s,a:q.static,it:Mesh.packSteps(a,{w:q.w,h:q.h,slice:3000,skip:s?.skip,drop:plan79(q,b)?.drop,dry:real(q)?0:closed(q)?2:1}),ms:0};}}
    if(R.job){const j=R.job;while(performance.now()<end){const t=performance.now(),r=j.it.next();j.ms+=performance.now()-t;if(r.done){commit(j.q,r.value,j.s);R.ms.pack=j.ms;R.job=null;break;}}return;}
    light(z,ring,end);if(real(z)&&performance.now()<end)farWork(z,end);
  }
  function light(z,ring,end){const g=R.grid,key=ring.map(q=>cid(q)+':'+(q.__v65Revision||0)).sort().join()+'@'+cid(z)+'|'+Math.round((R.light?.awake||1)*8);
    if(g.key===key&&!g.job)return;if(g.key!==key){g.key=key;g.next={G:Mesh.grid(),x:gx(z),y:gy(z),list:ring.map(q=>R.lights.get(cid(q))).filter(Boolean)};const aw=R.light?.awake??1;
      g.job=(function*(){for(const c of g.next.list)yield* Mesh.splatSteps(g.next.G,c.list,{ox:(c.gx-g.next.x)*CELL,oz:(c.gy-g.next.y)*CELL,slice:120,ground:l=>groundAt(c,l),nit:l=>l.neon?Sky.LIGHT.neon:Sky.LIGHT.fenetre*(.55+.45*aw)*1.25});})();}
    while(performance.now()<end){const t=performance.now(),r=g.job.next();R.ms.grid+=performance.now()-t;if(r.done){R.engine.setGrid(g.next.G,0,0);g.at=[g.next.x,g.next.y];g.job=null;break;}}}
  function groundAt(c,l){if(c.flat)return 0;{const o=origin(),m=root.__SOMA_AUTOUR79__?.ground(o[0]+c.gx*CELL+l.x,o[1]-c.gy*CELL-l.z);if(Number.isFinite(m))return m;}const g=TERR()?.grid;if(!g)return 0;const o=origin(),x=(o[0]+c.gx*CELL+l.x-g.x0)/g.step,y=(g.n0-(o[1]-c.gy*CELL-l.z))/g.step,i=Math.max(0,Math.min(g.cols-1,Math.round(x))),j=Math.max(0,Math.min(g.rows-1,Math.round(y))),h=g.heights[j*g.cols+i];return Number.isFinite(h)?h:0;}
  let O=null;const origin=()=>{if(O)return O;const z=[...V52().zones().values()].find(q=>q.v50Record?.boundsL93),b=z.v50Record.boundsL93;return O=[(b[0]+b[2])/2-z.v52GridX*CELL,(b[1]+b[3])/2+z.v52GridY*CELL];};

  /* ---- horizon ---- */
  function heights(z){const C50=root.__SOMA_V50_CORE__,K=root.__SOMA_ARCH68_CORE__,F=root.__SOMA_FIDELITY59__,FC=root.__SOMA_FIDELITY59_CORE__,T=TERR(),look=root.__SOMA_MATERIAL70_CORE__?.appearance||K.appearance;
    return (p,id)=>{try{const ref=F?.heightReference(p,id,z),dim=K.roofDimensions(p,FC.dimension(p,C50.buildingHeight(p,id),ref));if(!dim.valid)return null;const datum=T.buildingDatum(z,p,id);if(!datum)return null;const m=look(p,C50.stableHash(id));return {base:datum.base,height:dim.height,floor:dim.minHeight,open:dim.openStructure,wall:m.wall,tile:m.roof};}catch(e){err(e);return null;}};}
  function farWork(z,end){const F=R.far,T=TERR(),grid=T?.grid;if(!grid)return;const W=root.__SOMA_AUTOUR79__?.window(z),rev=W||grid;
    if(F.revision!==rev){F.revision=rev;const o=origin(),base=W||{cols:grid.cols,rows:grid.rows,step:grid.step,heights:grid.heights,mask:grid.mask,x:grid.x0-o[0],z:o[1]-grid.n0},t=Mesh.terrain(base);R.engine.setTerrain({...base,...t,water:Object.assign(Water.field(base),{wide:R.wide||null})});F.done=0;F.buildings=0;F.seen=new Set();F.todo=[...V52().zones().values()].filter(real);F.zones=V52().zones().size;return;}
    if(F.zones!==V52().zones().size){F.zones=V52().zones().size;F.seen||=new Set();const now=new Map([...V52().zones().values()].filter(real).map(q=>[q.v52CellId,q]));for(const id of F.seen)if(!now.has(id)){R.engine.removeFar(id);F.seen.delete(id);}F.todo=(F.todo||[]).filter(q=>now.has(q.v52CellId));for(const [id,q] of now)if(!F.seen.has(id)&&!F.todo.includes(q))F.todo.push(q);}
    if(!F.todo?.length)return;const d=q=>Math.hypot(q.v52GridX-z.v52GridX,q.v52GridY-z.v52GridY);let k=0;for(let i=1;i<F.todo.length;i++)if(d(F.todo[i])<d(F.todo[k]))k=i;const q=F.todo.splice(k,1)[0],t=performance.now(),o=origin();F.seen.add(q.v52CellId);
    const p=Mesh.farCell(farItems(q.v50Record,heights(q),o[0],o[1]));R.engine.addFar(q.v52CellId,p);F.done++;F.buildings+=p.buildings;const ms=performance.now()-t;R.ms.far+=ms;R.ms.farMax=Math.max(R.ms.farMax||0,ms);}

  /* ---- modèles : chargés une fois, versés un par image ; le rendu natif des objets reste en place tant qu'ils manquent ---- */
  const FILES='art/models/',Life=root.__SOMA_CITY79_LIFE__,X={watch:Life.watch(),now:0,trams:new Map(),driving:null,stage:null,packs:{},heads:new Map(),clips:null,queue:[],asked:false,token:0,failed:null,at:0,drawn:0,hooked:false,tries:0,again:0,since:0};
  const picture=src=>new Promise((ok,ko)=>{const i=new Image();i.decoding='async';i.onload=()=>ok(i);i.onerror=()=>ko(Error('image absente : '+src));i.src=src;}),binary=n=>fetch(FILES+n+'.s79').then(q=>{if(!q.ok)throw Error('modèle absent : '+n);return q.arrayBuffer();}).then(b=>EN.parseModel(b));
  const shrink=(im,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);return c;};
  function dropModels(){X.token++;X.cabins=null;X.props=null;X.stage=null;X.packs={};X.heads=new Map();X.clips=null;X.queue=[];X.asked=false;X.done=false;X.failed=null;X.tries=0;X.again=0;}
  async function askModels(){X.asked=true;X.since=performance.now();const token=++X.token,live=()=>X.token===token,small=plan()[0]==='basse';
    try{
      const all=new Map(['clips',...Models.PACKS.map(n=>'city-'+n)].map(n=>{const q=binary(n);q.catch(()=>{});return [n,q];}));
      for(const n of Models.PACKS){const m=await all.get('city-'+n);if(!live())return;X.queue.push(()=>{R.engine.addPack(n,m);const {data,...head}=m;if(n==='people')for(const k in head.rigs){const q=head.rigs[k];q.inverse=Float32Array.from(q.inverse);q.offsets=Float32Array.from(q.offsets);}X.packs[n]=head;});}
      const c=await all.get('clips');if(!live())return;const o={};for(const [k,q] of Object.entries(c.clips))o[k]={...q,q:c.data['q_'+k],p:c.data['p_'+k],length:(q.frames-1)/q.fps};X.queue.push(()=>{X.clips=root.__SOMA_CITY79_MOVES__.extend(o,X.packs.people.rigs.A);X.stage=Models.stage({packs:X.packs,clips:X.clips,heads:X.heads});});
      for(const id of Models.cast('jour '+(S()?.day||1),small?4:7)){const [m,base,detail,mask]=await Promise.all([binary(id),picture(FILES+id+'-base.webp'),picture(FILES+id+'-detail.webp'),picture(FILES+id+'-mask.webp')]);if(!live())return;const e=small?512:1024;
        X.queue.push(()=>{R.engine.addPerson(id,m,[shrink(base,e,e),shrink(detail,512,512),shrink(mask,1024,512)]);X.heads.set(id,Models.headOf(m));});}
      X.queue.push(()=>{X.done=true;});
    }catch(e){err(e);if(live()){X.failed=String(e?.message||e);X.again=performance.now()+2500*(++X.tries);}}
  }
  /* Habitacles : demandés seulement quand le rendu montre des vitres claires. Fichier absent : vitres opaques, sans autre effet. */
  const glass=()=>Engine.QUALITY[plan()[0]]?.glass||0;
  function askCabins(){if(X.cabins||!glass()||!X.stage)return;X.cabins='attente';const token=X.token;binary('city-'+Models.CABINS).then(m=>{if(X.token===token)X.queue.push(()=>{R.engine.addPack(Models.CABINS,m);const {data,...head}=m;X.packs[Models.CABINS]=head;X.cabins='prêt';});}).catch(e=>{X.cabins='absent';err(e);});}
  /* Mobilier : demandé en entrant dans un ancien lieu, ou quand le reste est chargé. Fichier absent : les volumes d'origine restent. */
  function askFurniture(){if(X.props||!X.stage||!F79()||!X.done&&real(soma()?.zone))return;X.props='attente';const token=X.token,n=Models.PROPS79;binary('city-'+n).then(m=>{if(X.token===token)X.queue.push(()=>{R.engine.addPack(n,m);const {data,...head}=m;X.packs[n]=head;X.props='prêt';});}).catch(e=>{X.props='absent';err(e);});}
  /* Pendant le chargement, rien plutôt que les anciennes silhouettes en blocs ; elles ne restent que si les fichiers manquent vraiment. */
  const loading=()=>R.on&&!X.done&&(!X.failed||X.tries<4);
  function retry(){if(X.failed&&X.again&&X.tries<4&&performance.now()>X.again){const t=X.tries;for(const n of Object.keys(X.packs))R.engine.removePack(n);dropModels();X.tries=t;askModels();}}
  function notice(){const lost=R.on&&X.failed&&X.tries>=4,text=lost?'Modèles 3D introuvables. Lancez le jeu avec LANCER_JEU.cmd ; le dossier art doit rester à côté du jeu.':loading()&&performance.now()-X.since>1500?'Chargement des modèles 3D…':'';let el=document.getElementById('city79-notice');if(!text){el?.remove();return;}
    if(!el){el=document.createElement('div');el.id='city79-notice';el.setAttribute('role','status');el.style.cssText='position:fixed;left:50%;bottom:7%;transform:translateX(-50%);z-index:40;max-width:min(620px,86vw);padding:8px 14px;background:rgba(2,7,11,.82);border-left:3px solid #35d6e6;color:#d9f5f2;font:13px/1.4 monospace;pointer-events:none';document.body.append(el);}if(el.textContent!==text)el.textContent=text;}
  function modelWork(){retry();if(!X.asked&&!X.failed)askModels();if(X.done)askCabins();askFurniture();const f=X.queue.shift();if(f)try{f();}catch(e){err(e);X.failed=String(e?.message||e);X.again=performance.now()+2500*(++X.tries);X.stage=null;X.queue=[];}}
  const has=k=>R.on&&X.stage&&!X.failed&&!!X.packs[k]&&(k!=='people'||X.heads.size>2);
  const sunk=y=>y<=SEA&&real(soma().zone),SEA=.02; // m NGF : altitude sous laquelle le relief source, plat, est le plan d'eau
  function hookModels(){if(X.hooked)return;X.hooked=true;
    const T=TERR(),limit=(k,d)=>{const v=G('visualLimit')?.(k);return Number.isFinite(v)?v:d;},cam=()=>G('camera'),off=(x,z)=>Math.hypot(x-cam().x,z-cam().z),level=(x,z)=>T.activeFor(soma().zone)?T.ground(soma().zone,x,z):0;
    const wrapGeo=(name,own)=>{const base=root[name];if(typeof base!=='function')return;root[name]=function(...a){try{if(own(...a))return;}catch(e){err(e);}return base.apply(this,a);};};
    const accent=()=>G('D')?.[soma().zone.district]?.cAccent||[.3,.8,.8],mark=(g,n,f)=>T.pointObject(soma().zone,g,n.x,n.z,f);
    const dynamic=root.dynamicGeo;root.dynamicGeo=function(...a){if(R.on&&X.stage){const now=performance.now(),c=G('v44RenderCamera')||cam();X.stage.begin({dt:G('paused')===true?0:(now-X.at)/1000,eye:[c.x,c.y,c.z],night:R.light?.night||0,calm:calm(),rain:R.wx?.rain||0,glass:glass()});X.at=now;try{street(c);}catch(e){err(e);}try{const z=soma().zone;if(!real(z)&&stamp(z)?.f&&furnished(z))X.props79=F79().draw(z,X.stage,[c.x,c.y,c.z],plan()[0]==='basse',R.light?.night||0);}catch(e){err(e);}}return dynamic.apply(this,a);};
    /* Poste de conduite : on se fie à la place réelle de la caméra, pas au nom du mode (l'état v0.44 est clos dans son parent). Tant qu'elle est
       à bord, l'habitacle calé sur elle remplace la caisse coupée ; dès qu'elle sort du véhicule, la caisse normale revient. */
    function poste(s,z,c){X.aboard=false;const v=s.driving&&X.packs.cabins&&(z.vehicles||[]).find(q=>q.id===s.driving);if(!v||Math.hypot(c.x-v.x,c.z-v.z)>1.2)return;const land=T.activeFor(z)&&!Models.OFFROAD.has(v.kind)&&!G('isFlyingVehicleKind')?.(v.kind);X.aboard=X.stage.cockpit(v,land?T.poseVehicle(v):null,{skin:root.__SOMA_SKIN79__?.forCar?.(v)||null});}
    const level2=(x,z)=>{const y=level(x,z);return y===null?null:y;};
    /* Rames, bestiaire aquatique, corps tombés, portières : tout ce que la liste native n'appelle pas. */
    function street(c){const s=S(),z=soma().zone,dt=X.stage.dt,own=has('beasts');X.now+=dt;poste(s,z,c);if(!own)return;
      if(X.driving!==s.driving){const id=s.driving||X.driving;if(X.driving!==undefined&&id)X.stage.door(id,1);X.driving=s.driving;}
      if(real(z)){let l=X.trams.get(z.v52CellId);if(!l){const G79=root.__SOMA_GARAGE79__,L=[];for(const q of G79?.stops?.()||[])if(q.cell===z.v52CellId){const t=Life.tramLine(z.v50Record,q);if(t&&!L.some(k=>k.line.street===t.street))L.push({line:t,train:Life.newTram(L.length)});}l=L;X.trams.set(z.v52CellId,l);}
        if(l.length){const me=[cam().x,cam().z,s.driving?1.6:.5],near2=[me,...(z.vehicles||[]).filter(v=>!v.hidden).map(v=>[v.x,v.z,1.4]),...(z.actors||[]).map(n=>[n.x,n.z,.35])];for(const q of l){Life.stepTram(q.line,q.train,dt,near2);for(const k of Life.trainCars(q.line,q.train)){const y=level2(k.x,k.z);if(y!==null)X.stage.tram(q.line.id,k,y);}}}}
      for(const q of root.__SOMA_WORLD79__?.aquatics?.()||[]){const y=level2(q.x,q.z);if(y!==null)X.stage.creature(q.beast,q,y+(q.kind==='jelly'?.02:q.kind==='mussels'?0:-.12),{});}
      for(const q of X.watch.fallen(z.robots,z,X.now)){const y=level2(q.x,q.z);if(y!==null&&off(q.x,q.z)<limit('robot',105)&&!root.__SOMA_VISUALS37__?.handles?.(q)&&!q.v27ICE)X.stage.robot(q,y,X.watch.state(q,X.now));}}
    const prep=q=>({charge:!!root.__SOMA_COMBAT75__?.isPreparing?.(q)||!!root.__SOMA_COMBAT76__?.isPreparing?.(q),soin:!!root.__SOMA_COMBAT_SUPPORT74__?.isPreparing?.(q),reseau:!!root.__SOMA_NETRUNNER72__?.isPreparing?.(q)});
    wrapGeo('actorGeo',(g,n)=>{if(!has('people')||!n)return loading();const d=off(n.x,n.z);if(d>(n.name||n.characterId||n.police?170:limit('actor',92)))return true;const y=level(n.x,n.z);if(y===null)return true;
      const talk=!!G('activeDialogue')&&d<3.2;const sea=sunk(y);if(!X.stage.person(n,sea?y+X.stage.afloat(n.id,n.x,n.z,y,n.heading||0):y,{talk,afloat:sea,act:n.v42Neutralized?'down':n.people79State==='abri'?'cower':n.people79State==='sur place'?'look':n.panic>0?undefined:n.act79||undefined,trade:n.v22Job||n.job||n.role||''}))return false;
      if(n.characterId)mark(g,n,()=>{g.box(n.x,2.32,n.z,.32,.06,.06,accent());g.box(n.x,2.18,n.z,.06,.32,.06,accent());});if(n.panic>0)mark(g,n,()=>g.box(n.x,2.2,n.z,.08,.4,.08,[1,.2,.15]));return true;});
    wrapGeo('vehicleGeo',(g,v)=>{if(!has('vehicles')||!v)return loading();const own=v.id===S().driving;if(own&&X.aboard)return true;const now=G('v44CurrentVehicle')?.()===v;if(!own&&!now&&!v.dispatch&&off(v.x,v.z)>(v.air79t?460:limit('vehicle',155)*1.3))return true;
      const land=T.activeFor(soma().zone)&&!Models.OFFROAD.has(v.kind)&&!G('isFlyingVehicleKind')?.(v.kind),pose=land?T.poseVehicle(v):null;if(land&&!pose)return true;const deck=pose&&sunk(pose.height)?{...pose,height:pose.height+X.stage.afloat(v.id,v.x,v.z,pose.height,v.heading||0,2.3)}:pose;return X.stage.vehicle(v,deck,{driven:own||now,skin:root.__SOMA_SKIN79__?.forCar?.(v)||null});});
    wrapGeo('robotGeo',(g,q)=>{if(loading()&&!q?.v26BossId&&!root.__SOMA_VISUALS37__?.handles?.(q)&&!(has('creatures')&&(!q?.v32Enemy||has('people'))))return true;if(!has('creatures')||!q||q.v26BossId||root.__SOMA_VISUALS37__?.handles?.(q)||q.v32Enemy&&!has('people'))return false;if(!q.hostile&&!q.dispatch&&off(q.x,q.z)>limit('robot',105))return true;const y=level(q.x,q.z);if(y===null)return true;const lift=sunk(y)&&q.kind!=='policeDrone'&&q.v32Role!=='drone'?X.stage.afloat(q.id,q.x,q.z,y,q.heading||0,1.15):0;if(!X.stage.robot(q,y+lift,X.watch.state(q,X.now,q.v32Enemy?prep(q):{})))return false;
      if(q.v32Enemy&&(q.v32Elite||q.v32Role==='boss'))mark(g,q,()=>g.cyl(q.x,2.3,q.z,.42,.04,[1.3,.4,.12],18));return true;});
    wrapGeo('animalGeo',(g,a)=>{if(!has('creatures')||!a)return loading();if(off(a.x,a.z)>limit('animal',68))return true;const y=level(a.x,a.z);return y===null||X.stage.animal(a,sunk(y)&&a.kind!=='gull'?y+X.stage.afloat(a.id,a.x,a.z,y,a.heading||0,.7):y);});
    const hand=()=>{const v=G('v28VM')||{},a=G('v29Anim')||{};return {ads:v.ads,draw:v.draw,sprint:v.sprint,reload:v.reload,blade:v.blade,inspect:a.inspectDuration?a.inspectLeft/a.inspectDuration:0,casing:a.casing,jammed:!!root.__SOMA_V30__?.getState?.()?.durability?.[G('WEAPONS')?.[S().weapon]?.name]?.jammed,side:G('v28State')?.()?.view?.weaponSide==='left'?-1:1};};
    wrapGeo('weaponGeo',g=>{/* pendant le chargement du modèle : mains vides plutôt que l'ancien bloc plein écran */if(!has('weapons'))return loading();const w=G('WEAPONS')?.[S().weapon],muzzle=Number(G('muzzle'))||0;if(!w)return false;const tip=X.stage.weapon(w.id,cam(),{...hand(),recoil:Number(G('recoil'))||0,muzzle,color:w.col||w.c,skin:root.__SOMA_SKIN79__?.worn?.('arm',w.id)||null});if(!tip)return false;if(muzzle>0)g.box(tip[0]-.02,tip[1]-.02,tip[2]-.02,.05,.05,.05,[1.6,1.05,.4]);return true;});
    // Les deux barres claires posées devant les phares par la vue extérieure font double emploi avec les optiques du modèle.
    const object=T.vehicleObject;if(typeof object==='function')T.vehicleObject=function(g,v,fn){return has('vehicles')||loading()?true:object.call(this,g,v,fn);};
  }

  /* ---- image ---- */
  function render(cam,dyn){
    const z=soma().zone,s=S(),now=performance.now(),raw=R.last?(now-R.last)/1000:.016,dt=Math.min(.1,raw),id=G('currentWeather')?.().id||'clear';R.last=now;R.time+=dt;if(raw<1)measure(raw*1000);
    const snap=R.state!==s||!R.wx;if(snap){R.state=s;R.wx=Sky.start(id);}else Sky.advance(R.wx,id,Math.min(1,raw),Math.max(0,R.light?.sun[1]||0)*(1-R.wx.cover));
    const shut=!real(z)&&closed(z),wx=shut?R.calmWx||=Sky.start('clear'):R.wx,L=R.light=shut?Sky.room(Number(s.time)||0):Sky.frame(Number(s.time)||0,R.wx),flash=calm()||shut?0:Sky.lightning(R.time,R.wx.storm);
    if(!fresh(z)&&!R.packed.has(cid(z)))packNow(z);
    const ring=near(z),cells=ring.filter(q=>R.packed.has(cid(q))).flatMap(q=>(root.__SOMA_CADASTRE79__?.on?.()?['','toit/','arbre/','cad/','ici/']:['','toit/','arbre/']).map(k=>({id:k+cid(q),photo:cid(q),x:(gx(q)-gx(z))*CELL,z:(gy(q)-gy(z))*CELL}))),cp=Math.cos(cam.pitch),g=R.grid.at||[gx(z),gy(z)];
    const N=Sky.LIGHT,ok=R.engine.render({eye:[cam.x+.0007,cam.y,cam.z+.0011]/* au point d'apparition, des sommets tombaient exactement sur le plan de l'œil et leur triangle disparaissait */,dir:[Math.sin(cam.yaw)*cp,Math.sin(cam.pitch),Math.cos(cam.yaw)*cp],fov:G('currentFovRadians')(),time:R.time,dt,light:L,wx,flat:!real(z),dim:shut,turb:Math.min(9,1+14000/wx.vis),flash,snap,cells,farSkip:new Set(cells.map(c=>c.id)),farOff:[-gx(z)*CELL,-gy(z)*CELL],anchor:[gx(z)*CELL,gy(z)*CELL],gridOff:[(g[0]-gx(z))*CELL,(g[1]-gy(z))*CELL],
      dynamic:dyn?.v||[],scale:plan()[1],calm:calm(),heat:root.__SOMA_STREET79__?.heat?.()||0,contrast:!!s.settings?.highContrast,nit:[N.fenetre,N.neon,N.enseigne,N.phare],cloudKey:1,cloudUnder:[1.2,.72,.95].map(v=>v*L.halo*.02),cloudTiles:calm()?1:2,epoch:R.epoch,wakes:wakes(z),live:G('paused')===true?0:dt,jets:jets(z,cam),ground:ground(z),bursts:R.bursts.splice(0),hazeH:id==='fog'?70:420,models:X.stage?X.stage.take():null});
    R.engine.restore(G('renderer').vao);work(z,R.shown<4?1:3);modelWork();R.shown++;return ok;
  }
  const BOATS=new Set(['boat','tug','ferry']);
  const wakes=z=>(z.vehicles||[]).filter(v=>BOATS.has(v.kind)&&Math.abs(v.speed||0)>.6).slice(0,6).map(v=>[v.x,v.z,v.heading||0,Math.abs(v.speed)]);
  /* Ce qui projette de l'eau : roues au sol en mouvement (demi-voie en m), relief sous la pluie, plongeons. */
  const jets=(z,c)=>real(z)?(z.vehicles||[]).filter(v=>!v.hidden&&!BOATS.has(v.kind)&&!((v.y||0)>1.5)&&Math.abs(v.speed||0)>4&&Math.hypot(v.x-c.x,v.z-c.z)<70).slice(0,8).map(v=>[v.x,TERR().ground(z,v.x,v.z)??0,v.z,v.heading||0,Math.abs(v.speed),/bike|moto/i.test(v.kind)?.1:.78]):[];
  const ground=z=>real(z)&&TERR()?.activeFor?.(z)?(x,q)=>TERR().ground(z,x,q):null;
  root.addEventListener('soma79:outdoor',e=>{const c=G('camera');if(e.detail?.kind==='splash'&&c&&R.bursts.length<4)R.bursts.push([c.x+Math.sin(c.yaw)*.7,.05,c.z+Math.cos(c.yaw)*.7,1]);});
  function measure(ms){const f=R.frames;f.push(ms);if(f.length<60)return;f.sort((a,b)=>a-b);R.median=f[30];R.frames=[];if(setting()!=='auto'||document.hidden)return;const n=adapt(R.step,R.median,R.hold,R.soft?0:1);R.hold=n.hold;if(n.step!==R.step){R.step=n.step;sync(true);}}
  const STOP={};
  function install(){
    const r=G('renderer'),P=PERF();if(R.installed||!r||!root.__SOMA_V79__?.ready||!P?.compose||typeof r.drawSigns!=='function'||!V52()?.zones||!root.__SOMA_V54__?.ready&&!root.__SOMA_V55__?.ready)return false;
    const dbg=r.gl.getExtension('WEBGL_debug_renderer_info'),name=dbg?String(r.gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)):'';R.gpu=name;if(/swiftshader|llvmpipe|software|basic render/i.test(name)){R.soft=true;R.step=0;}
    R.engine=Engine.create(r.gl);
    const draw=r.draw,signs=r.drawSigns,compose=P.compose,upload=P.uploadStatic;let mine=false;
    // La chaîne native pose d'abord la caméra (véhicule compris) ; on l'arrête juste avant qu'elle ne dessine.
    const camera=(cam,args)=>{const own=Object.getOwnPropertyDescriptor(r,'resize');r.resize=()=>{throw STOP;};try{draw.call(r,cam,...args);}catch(e){if(e!==STOP)throw e;}finally{if(own)Object.defineProperty(r,'resize',own);else delete r.resize;}return G('v44RenderCamera')||cam;};
    r.draw=function(cam,geo,dyn,weather,...rest){mine=false;sync(false);
      if(R.on)try{const c=camera(cam,[geo,dyn,weather,...rest]);r.resize();mine=render(c,dyn);if(mine)return;}catch(e){err(e);R.failed=String(e?.message||e);try{R.engine.restore(r.vao);}catch{}sync(true);}
      return draw.call(this,cam,geo,dyn,weather,...rest);};
    r.drawSigns=function(cam,weather,...rest){return signs.call(this,cam,mine&&weather?{...weather,fog:nativeFog(R.wx.vis),fogColor:displayTone(R.light.mid.map(v=>v*R.light.exposure*1.3))}:weather,...rest);};
    P.compose=function(a,n,make){if(active()){R.skipped++;return {vertices:EMPTY,cells:near(a).map(cid),bytes:0};}return compose.call(this,a,n,make);};
    P.uploadStatic=function(rr,input){if(wanted()&&input?.length&&(soma()?.zone?.static===input&&active()||[...V52().zones().values()].some(q=>q.static===input&&real(q)))){R.avoided+=input.byteLength||0;return upload.call(this,rr,EMPTY);}return upload.call(this,rr,input);};
    // Pluie et voile de smog dessinés à plat par-dessus l'image : remplacés par ceux de la scène.
    /* « Nuit claire » restait affiché en plein jour. */const clear=G('WEATHER')?.[0];if(clear?.name==='Nuit claire')Object.defineProperty(clear,'name',{configurable:true,enumerable:true,get:()=>{const h=S()?.time;return h>=6.5&&h<20.5?'Ciel clair':'Nuit claire';}});
    const fx=root.drawFX,cw=root.currentWeather;if(typeof fx==='function'&&typeof cw==='function')root.drawFX=function(...a){if(!mine||!R.on)return fx.apply(this,a);root.currentWeather=()=>({...cw(),rain:0,id:'city79'});try{return fx.apply(this,a);}finally{root.currentWeather=cw;}};
    r.gl.canvas.addEventListener('webglcontextlost',()=>{R.failed='contexte WebGL perdu';});
    // Le ciel de jour est clair : les textes du HUD posés sans cadre restent lisibles.
    const css=document.createElement('style');css.textContent='body.city79 #v72-hud-layout{text-shadow:0 0 3px #02070b,0 1px 2px #02070b}body.city79 #v72-hud-layout .topbar .zone{background:rgba(2,7,11,.62);padding:4px 8px;color:#d9f5f2}';document.head.append(css);
    try{hookModels();}catch(e){err(e);}
    R.installed=true;return true;
  }
  function syncOption(){const actions=document.querySelector('#pause .actions');if(!actions)return;let el=document.getElementById('city79-quality');
    if(!el){el=document.createElement('label');el.id='city79-quality';el.style.cssText='display:flex;gap:8px;align-items:center';el.innerHTML='<span>Rendu de la ville</span><select></select>';const s=el.querySelector('select');s.innerHTML=QUALITIES.map(q=>`<option value="${q}">${LABEL[q]}</option>`).join('');s.onchange=()=>setQuality(s.value);actions.appendChild(el);}
    const s=el.querySelector('select');if(document.activeElement!==s&&s.value!==setting())s.value=setting();}
  /* ---- son : pluie, vent et tonnerre synthétisés, suivant l'état montré à l'image ---- */
  const A={ctx:null,strikes:0,slot:-1};
  function sound(){
    const live=R.on&&R.wx&&!document.hidden&&G('paused')!==true&&performance.now()-R.last<1500,v=Number(S()?.settings?.volume),vol=Number.isFinite(v)?Math.max(0,Math.min(1,v)):.55;
    if(!A.ctx){const C=root.AudioContext;if(!live||!C||navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;const c=A.ctx=new C(),b=A.noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;A.out=c.createGain();A.out.gain.value=0;A.out.connect(c.destination);
      const bed=(type,f,q)=>{const s=c.createBufferSource(),l=c.createBiquadFilter(),g=c.createGain();s.buffer=b;s.loop=true;l.type=type;l.frequency.value=f;l.Q.value=q;g.gain.value=0;s.connect(l).connect(g).connect(A.out);s.start(0,Math.random()*3);return {l,g};};A.rain=bed('highpass',2600,.3);A.drum=bed('bandpass',700,.6);A.wind=bed('bandpass',320,1.4);}
    const c=A.ctx,t=c.currentTime;A.out.gain.setTargetAtTime(live?vol:0,t,.4);if(!live){if(!A.idle)A.idle=setTimeout(()=>c.suspend(),1800);return;}if(A.idle){clearTimeout(A.idle);A.idle=0;c.resume();}
    const w=R.wx,gust=.65+.35*Math.sin(t*.37)+.25*Math.sin(t*1.13);A.rain.g.gain.setTargetAtTime(w.rain*.05,t,1.2);A.drum.g.gain.setTargetAtTime(w.rain*.035,t,1.2);A.wind.g.gain.setTargetAtTime(Math.min(.11,Math.pow(w.wind/19,1.6)*.1)*gust,t,.6);A.wind.l.frequency.setTargetAtTime(240+w.wind*16*gust,t,.8);
    const slot=Math.floor(R.time/6.5);if(w.storm>.5&&slot!==A.slot&&Sky.lightning(R.time,w.storm)>.02){A.slot=slot;A.strikes++;const at=t+.9+Math.random()*2.6,s=c.createBufferSource(),l=c.createBiquadFilter(),g=c.createGain();s.buffer=A.noise;l.type='lowpass';l.frequency.setValueAtTime(420,at);l.frequency.exponentialRampToValueAtTime(60,at+3.2);g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(.42,at+.09);g.gain.exponentialRampToValueAtTime(.0001,at+3.8);s.loop=true;s.connect(l).connect(g).connect(A.out);s.start(at);s.stop(at+4);}
  }
  function tick(){if(!R.installed&&!install())return;syncOption();
    // Dès l'écran d'accueil : les modèles sont prêts avant la première image de la rue.
    if(!R.on&&wanted()&&!X.done){modelWork();R.engine.restore(G('renderer').vao);}notice();try{sound();}catch(e){err(e);}}
  API.setQuality=setQuality;API.ownsBeasts=()=>has('beasts');
  /* Termine d'un coup le travail étalé (captures et tests) ; le jeu n'en a pas besoin. */
  API.drawsWeapons=()=>!!R.on&&!X.failed;
  API.settle=(max=400)=>{const z=soma()?.zone;if(!R.on||!known(z))return false;R.state=null;for(let i=0;i<max;i++){work(z,50);modelWork();if(!R.job&&!R.grid.job&&R.grid.at&&(!real(z)||!R.far.todo?.length)&&near(z).every(fresh))return true;}return false;};
  API.engine=()=>R.on?R.engine:null; // couches ajoutées (cadastre) : elles passent par `addCell`
  API.hand=()=>R.on&&X.stage?.hand||null;API.models=()=>X.stage; // lecture seule : essais et captures
  /* Contrôle du LOD : hauteurs du volume éloigné comparées aux emprises réellement construites de la cellule courante. */
  API.lodCheck=()=>{const z=soma()?.zone;if(!real(z))return null;const h=heights(z),built=new Map((z.v50Footprints||[]).map(f=>[f.sourceId,f]));let compared=0,max=0,absent=0;
    for(const f of z.v50Record.featureCollection.features){const p=f.properties||{},b=built.get(p.canonical_id||f.id);if(p['soma:layer']!=='buildings'||!b)continue;const q=h(p,p.canonical_id||f.id);if(!q){absent++;continue;}compared++;max=Math.max(max,Math.abs(q.height-b.height));}
    return {cell:z.v52CellId,compared,absent,maxHeightErrorM:max};};
  API.status=()=>({installed:R.installed,on:R.on,quality:setting(),plan:plan(),software:R.soft,gpu:R.gpu||null,median:R.median,frames:R.shown,failed:R.failed,errors:R.errors.slice(),weather:R.wx&&{...R.wx},light:R.light&&{hour:R.light.hour,sun:R.light.sunElevation,direct:R.light.direct,sky:R.light.sky,halo:R.light.halo,ev:R.light.ev,night:R.light.night,isSun:R.light.isSun},
    cells:(R.engine?.cellIds()||[]).filter(id=>!id.includes('/')),survey:M79()?.status()||null,far:{done:R.far.done,left:R.far.todo?.length??null,buildings:R.far.buildings},grid:!!R.grid.at&&!R.grid.job,ms:{...R.ms},models:{ready:!!X.stage&&!!X.done,failed:X.failed,packs:Object.keys(X.packs),heads:[...X.heads.keys()],waiting:X.queue.length,tracked:X.stage?.size||0},sound:{on:A.ctx?.state==='running',strikes:A.strikes},avoidedBytes:R.avoided,skippedComposites:R.skipped,stats:R.engine?{...R.engine.stats}:null,live:R.engine?.live()||null});
  setInterval(()=>{try{tick();}catch(e){err(e);R.failed=String(e?.message||e);R.installed=true;}},200);
})(typeof window!=='undefined'?window:globalThis);
