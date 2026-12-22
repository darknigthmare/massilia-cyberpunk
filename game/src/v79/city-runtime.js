/* SOMA v79 — ville réelle : branche le moteur dédié sur le jeu.
 * Prend la main sur `renderer.draw` uniquement dans les cellules géographiques réelles ; partout ailleurs, sur un rendu
 * logiciel, au choix « natif » ou en cas d'échec, le rendu natif dessine.
 * Ne change ni l'heure, ni la météo choisie, ni les collisions, ni la visée : il les lit et les montre.
 * État : `state.flags.city79` (qualité choisie). Aucun domaine de sauvegarde, aucune clé de stockage. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,Sky=root.__SOMA_CITY79_SKY__||(node?require('./city-sky.js'):null),Mesh=root.__SOMA_CITY79_MESH__||(node?require('./city-mesh.js'):null),Engine=root.__SOMA_CITY79_ENGINE__||(node?require('./city-engine.js'):null);
  const FLAG='city79',QUALITIES=Object.freeze(['auto','native','basse','moyenne','haute']),LABEL=Object.freeze({auto:'Automatique',native:'Rendu d’origine',basse:'Basse',moyenne:'Moyenne',haute:'Haute'});
  const LADDER=Object.freeze([['native',1],['basse',.65],['basse',.85],['basse',1],['moyenne',.8],['moyenne',1],['haute',1]].map(Object.freeze)),CELL=250;
  const normalize=raw=>({v:1,quality:QUALITIES.includes(raw?.quality)?raw.quality:'auto'});
  /* Une décision par fenêtre de mesure. Descendu au rendu natif, on n'en remonte pas tout seul. */
  function adapt(step,ms,hold){if(ms>30&&step>0)return {step:step-1,hold:hold+2};if(step>0&&ms<14&&step<LADDER.length-1&&hold<=0)return {step:step+1,hold:0};return {step,hold:Math.max(0,hold-.25)};}
  /* Brume du rendu natif (panneaux, créatures) équivalente à la portée visuelle du moteur. */
  const nativeFog=vis=>Math.min(.05,3.6/vis);
  function displayTone(c){return c.map(v=>{const x=Math.max(0,v)*1.55*.6;return Math.pow(Math.min(1,(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14)),1/2.2);});}
  /* Volumes éloignés d'un enregistrement OSM ; `h` fournit hauteur, altitude de base et couleurs déjà employées par le jeu. */
  function farItems(record,h,ox,oz){const out=[];for(const f of record.featureCollection?.features||[]){const p=f.properties||{};if(p['soma:layer']!=='buildings'||!Array.isArray(p['soma:mesh53']))continue;const b=h(p,p.canonical_id||f.id);if(!b)continue;const q=v=>[v[0]-ox,oz-v[1]];
      for(const m of p['soma:mesh53'])if(m.areaM2>=12)out.push({...b,area:m.areaM2,walls:b.open?[]:m.wallsL93.map(w=>w.map(q)),roof:m.trianglesL93.map(t=>t.map(q))});}return out;}
  /* Mer : seulement là où le relief source vaut le niveau zéro, prolongée au large sur le seul bord ouest. */
  function seaQuads(g,reach=9000){const {cols,rows,step,heights}=g,low=(r,c)=>{const v=heights[r*cols+c];return Number.isFinite(v)&&v<=.35;},out=[],quad=(x0,z0,x1,z1)=>{for(const [x,z] of [[x0,z0],[x0,z1],[x1,z1],[x0,z0],[x1,z1],[x1,z0]])out.push(g.x+x,.02,g.z+z,0,1,0);};
    for(let r=0;r<rows-1;r++){let from=-1;for(let c=0;c<cols;c++){const s=c<cols-1&&(low(r,c)||low(r+1,c)||low(r,c+1)||low(r+1,c+1));if(s&&from<0)from=c;if(!s&&from>=0){quad(from*step,r*step,c*step,(r+1)*step);from=-1;}}if(low(r,0)&&low(r+1,0))quad(-reach,r*step,0,(r+1)*step);}
    return out;}

  const API={version:'0.79.0',FLAG,QUALITIES,LABEL,LADDER,normalize,adapt,nativeFog,displayTone,farItems,seaQuads};
  if(node){module.exports=API;return;}
  root.__SOMA_CITY79__=API;

  /* ================= navigateur ================= */
  const G=n=>{try{return (0,eval)(n);}catch{return undefined;}},soma=()=>root.__SOMA__,S=()=>soma()?.state,V52=()=>root.__SOMA_V52__,PERF=()=>root.__SOMA_PERF65__,TERR=()=>root.__SOMA_TERRAIN56__;
  const R={engine:null,on:false,failed:null,errors:[],step:4,hold:0,frames:[],soft:false,installed:false,wx:null,state:null,last:0,time:0,epoch:0,packed:new Map(),lights:new Map(),job:null,far:{todo:null,done:0,buildings:0,revision:null},grid:{G:null,key:'',at:null,job:null},ms:{pack:0,packMax:0,far:0,grid:0},light:null,lightAt:0,skipped:0,avoided:0,median:null,shown:0};
  const EMPTY=new Float32Array(0),err=e=>{const t=String(e?.message||e);if(R.errors.length<12&&!R.errors.includes(t))R.errors.push(t);};
  const setting=()=>normalize(S()?.flags?.[FLAG]).quality,plan=()=>{const q=setting();return q==='auto'?LADDER[R.step]:[q,1];};
  const real=z=>!!z?.v52District&&!z.indoor&&!!root.__SOMA_V53_CORE__?.isSourceDeclared(z.v50Record);
  const wanted=()=>R.installed&&!R.failed&&plan()[0]!=='native'&&!root.document?.hidden;
  const active=()=>wanted()&&real(soma()?.zone)&&!!soma().zone.static;
  const calm=()=>!!S()?.settings?.reduceMotion;

  function setQuality(q){const s=S();if(!s||!QUALITIES.includes(q))return false;s.flags??={};s.flags[FLAG]={v:1,quality:q};R.failed=null;R.frames=[];try{G('save')?.();}catch(e){err(e);}sync(true);return true;}
  /* Bascule natif ⇄ moteur : le tampon composite natif (jusqu'à 80 Mo) n'existe que quand il sert. */
  function sync(force){const on=active();if(on===R.on&&!force)return;R.on=on;document.body.classList.toggle('city79',on);const z=soma()?.zone;
    if(on){R.engine.setQuality(plan()[0]);if(real(z))recompose();}
    else{if(plan()[0]==='native'||R.failed){stopJobs();R.engine?.sleep(true);R.packed.clear();R.lights.clear();R.far={todo:null,done:0,buildings:0,revision:null};R.grid={G:null,key:'',at:null,job:null};}else R.engine?.sleep(false);if(real(z)&&z.static)recompose();}
    PERF()?.gate?.invalidate?.();}
  function recompose(){try{PERF().cache.clear();root.__SOMA_V54__?.refreshScene(true);}catch(e){err(e);}}
  function stopJobs(){R.job=null;R.grid.job=null;}

  /* ---- cellules ---- */
  const near=z=>[...V52().zones().values()].filter(q=>q.static&&real(q)&&Math.abs(q.v52GridX-z.v52GridX)<=1&&Math.abs(q.v52GridY-z.v52GridY)<=1&&q.v50Record.sourceReceipt.sha256===z.v50Record.sourceReceipt.sha256);
  const stamp=q=>R.packed.get(q.v52CellId),fresh=q=>{const p=stamp(q);return !!p&&p.a===q.static&&p.n===q.static.length&&p.r===(q.__v65Revision||0);};
  function commit(q,p){R.engine.addCell(q.v52CellId,p);R.packed.set(q.v52CellId,{a:q.static,n:q.static.length,r:q.__v65Revision||0});R.lights.set(q.v52CellId,{gx:q.v52GridX,gy:q.v52GridY,list:p.lights});R.epoch++;}
  function packNow(q){const t=performance.now();commit(q,Mesh.pack(PERF().asFloat32(q.static),{w:q.w,h:q.h}));const ms=performance.now()-t;R.ms.pack=ms;R.ms.packMax=Math.max(R.ms.packMax,ms);}
  /* Travail étalé : au plus `budget` ms par image, une tâche à la fois, abandonnée si sa cellule a changé. */
  function work(z,budget){
    const end=performance.now()+budget,ring=near(z);
    for(const id of R.engine.cellIds()){const q=[...V52().zones().values()].find(c=>c.v52CellId===id);if(!q?.static||Math.abs(q.v52GridX-z.v52GridX)>2||Math.abs(q.v52GridY-z.v52GridY)>2){R.engine.removeCell(id);R.packed.delete(id);R.lights.delete(id);R.epoch++;}}
    if(R.job&&(R.job.q.static!==R.job.a||!ring.includes(R.job.q)))R.job=null;
    if(!R.job){const q=ring.find(c=>!fresh(c));if(q){const a=PERF().asFloat32(q.static);R.job={q,a:q.static,it:Mesh.packSteps(a,{w:q.w,h:q.h,slice:3000}),ms:0};}}
    if(R.job){const j=R.job;while(performance.now()<end){const t=performance.now(),r=j.it.next();j.ms+=performance.now()-t;if(r.done){commit(j.q,r.value);R.ms.pack=j.ms;R.job=null;break;}}return;}
    light(z,ring,end);if(performance.now()<end)farWork(z,end);
  }
  function light(z,ring,end){const g=R.grid,key=ring.map(q=>q.v52CellId+':'+(q.__v65Revision||0)).sort().join()+'@'+z.v52CellId+'|'+Math.round((R.light?.awake||1)*8);
    if(g.key===key&&!g.job)return;if(g.key!==key){g.key=key;g.next={G:Mesh.grid(),x:z.v52GridX,y:z.v52GridY,list:ring.map(q=>R.lights.get(q.v52CellId)).filter(Boolean)};const aw=R.light?.awake??1;
      g.job=(function*(){for(const c of g.next.list)yield* Mesh.splatSteps(g.next.G,c.list,{ox:(c.gx-g.next.x)*CELL,oz:(c.gy-g.next.y)*CELL,slice:120,ground:l=>groundAt(c,l),nit:l=>l.neon?Sky.LIGHT.neon:Sky.LIGHT.fenetre*(.55+.45*aw)*1.25});})();}
    while(performance.now()<end){const t=performance.now(),r=g.job.next();R.ms.grid+=performance.now()-t;if(r.done){R.engine.setGrid(g.next.G,0,0);g.at=[g.next.x,g.next.y];g.job=null;break;}}}
  function groundAt(c,l){const g=TERR()?.grid;if(!g)return 0;const o=origin(),x=(o[0]+c.gx*CELL+l.x-g.x0)/g.step,y=(g.n0-(o[1]-c.gy*CELL-l.z))/g.step,i=Math.max(0,Math.min(g.cols-1,Math.round(x))),j=Math.max(0,Math.min(g.rows-1,Math.round(y))),h=g.heights[j*g.cols+i];return Number.isFinite(h)?h:0;}
  let O=null;const origin=()=>{if(O)return O;const z=[...V52().zones().values()].find(q=>q.v50Record?.boundsL93),b=z.v50Record.boundsL93;return O=[(b[0]+b[2])/2-z.v52GridX*CELL,(b[1]+b[3])/2+z.v52GridY*CELL];};

  /* ---- horizon ---- */
  function heights(z){const C50=root.__SOMA_V50_CORE__,K=root.__SOMA_ARCH68_CORE__,F=root.__SOMA_FIDELITY59__,FC=root.__SOMA_FIDELITY59_CORE__,T=TERR(),look=root.__SOMA_MATERIAL70_CORE__?.appearance||K.appearance;
    return (p,id)=>{try{const ref=F?.heightReference(p,id,z),dim=K.roofDimensions(p,FC.dimension(p,C50.buildingHeight(p,id),ref));if(!dim.valid)return null;const datum=T.buildingDatum(z,p,id);if(!datum)return null;const m=look(p,C50.stableHash(id));return {base:datum.base,height:dim.height,floor:dim.minHeight,open:dim.openStructure,wall:m.wall,tile:m.roof};}catch(e){err(e);return null;}};}
  function farWork(z,end){const F=R.far,T=TERR(),grid=T?.grid;if(!grid)return;const rev=T.v69?.revision??grid;
    if(F.revision!==rev){F.revision=rev;const o=origin(),base={cols:grid.cols,rows:grid.rows,step:grid.step,heights:grid.heights,mask:grid.mask,x:grid.x0-o[0],z:o[1]-grid.n0},t=Mesh.terrain(base);R.engine.setTerrain({...base,...t,sea:seaQuads(base)});F.done=0;F.buildings=0;F.todo=[...V52().zones().values()].filter(real);return;}
    if(!F.todo?.length)return;const d=q=>Math.hypot(q.v52GridX-z.v52GridX,q.v52GridY-z.v52GridY);let k=0;for(let i=1;i<F.todo.length;i++)if(d(F.todo[i])<d(F.todo[k]))k=i;const q=F.todo.splice(k,1)[0],t=performance.now(),o=origin();
    const p=Mesh.farCell(farItems(q.v50Record,heights(q),o[0],o[1]));R.engine.addFar(q.v52CellId,p);F.done++;F.buildings+=p.buildings;const ms=performance.now()-t;R.ms.far+=ms;R.ms.farMax=Math.max(R.ms.farMax||0,ms);}

  /* ---- image ---- */
  function render(cam,dyn){
    const z=soma().zone,s=S(),now=performance.now(),raw=R.last?(now-R.last)/1000:.016,dt=Math.min(.1,raw),id=G('currentWeather')?.().id||'clear';R.last=now;R.time+=dt;if(raw<1)measure(raw*1000);
    const snap=R.state!==s||!R.wx;if(snap){R.state=s;R.wx=Sky.start(id);}else Sky.advance(R.wx,id,Math.min(1,raw),Math.max(0,R.light?.sun[1]||0)*(1-R.wx.cover));
    const L=R.light=Sky.frame(Number(s.time)||0,R.wx),flash=calm()?0:Sky.lightning(R.time,R.wx.storm);
    if(!fresh(z)&&!R.packed.has(z.v52CellId))packNow(z);
    const ring=near(z),cells=ring.filter(q=>R.packed.has(q.v52CellId)).map(q=>({id:q.v52CellId,x:(q.v52GridX-z.v52GridX)*CELL,z:(q.v52GridY-z.v52GridY)*CELL})),cp=Math.cos(cam.pitch),g=R.grid.at||[z.v52GridX,z.v52GridY];
    const N=Sky.LIGHT,ok=R.engine.render({eye:[cam.x,cam.y,cam.z],dir:[Math.sin(cam.yaw)*cp,Math.sin(cam.pitch),Math.cos(cam.yaw)*cp],fov:G('currentFovRadians')(),time:R.time,dt,light:L,wx:R.wx,turb:Math.min(9,1+14000/R.wx.vis),flash,snap,cells,farSkip:new Set(cells.map(c=>c.id)),farOff:[-z.v52GridX*CELL,-z.v52GridY*CELL],anchor:[z.v52GridX*CELL,z.v52GridY*CELL],gridOff:[(g[0]-z.v52GridX)*CELL,(g[1]-z.v52GridY)*CELL],
      dynamic:dyn?.v||[],scale:plan()[1],calm:calm(),contrast:!!s.settings?.highContrast,nit:[N.fenetre,N.neon,N.enseigne,N.phare],cloudKey:1,cloudUnder:[1.2,.72,.95].map(v=>v*L.halo*.02),cloudTiles:calm()?1:2,epoch:R.epoch,hazeH:id==='fog'?70:420});
    R.engine.restore(G('renderer').vao);work(z,R.shown<4?1:3);R.shown++;return ok;
  }
  function measure(ms){const f=R.frames;f.push(ms);if(f.length<60)return;f.sort((a,b)=>a-b);R.median=f[30];R.frames=[];if(setting()!=='auto'||document.hidden)return;const n=adapt(R.step,R.median,R.hold);R.hold=n.hold;if(n.step!==R.step){R.step=n.step;sync(true);}}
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
    P.compose=function(a,n,make){if(active()){R.skipped++;return {vertices:EMPTY,cells:near(a).map(q=>q.v52CellId),bytes:0};}return compose.call(this,a,n,make);};
    P.uploadStatic=function(rr,input){if(wanted()&&input?.length&&[...V52().zones().values()].some(q=>q.static===input&&real(q))){R.avoided+=input.byteLength||0;return upload.call(this,rr,EMPTY);}return upload.call(this,rr,input);};
    // Pluie et voile de smog dessinés à plat par-dessus l'image : remplacés par ceux de la scène.
    const fx=root.drawFX,cw=root.currentWeather;if(typeof fx==='function'&&typeof cw==='function')root.drawFX=function(...a){if(!mine||!R.on)return fx.apply(this,a);root.currentWeather=()=>({...cw(),rain:0,id:'city79'});try{return fx.apply(this,a);}finally{root.currentWeather=cw;}};
    r.gl.canvas.addEventListener('webglcontextlost',()=>{R.failed='contexte WebGL perdu';});
    // Le ciel de jour est clair : les textes du HUD posés sans cadre restent lisibles.
    const css=document.createElement('style');css.textContent='body.city79 #v72-hud-layout{text-shadow:0 0 3px #02070b,0 1px 2px #02070b}body.city79 #v72-hud-layout .topbar .zone{background:rgba(2,7,11,.62);padding:4px 8px;color:#d9f5f2}';document.head.append(css);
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
  function tick(){if(!R.installed&&!install())return;syncOption();try{sound();}catch(e){err(e);}}
  API.setQuality=setQuality;
  /* Termine d'un coup le travail étalé (captures et tests) ; le jeu n'en a pas besoin. */
  API.settle=(max=400)=>{const z=soma()?.zone;if(!R.on||!real(z))return false;R.state=null;for(let i=0;i<max;i++){work(z,50);if(!R.job&&!R.grid.job&&R.grid.at&&!R.far.todo?.length&&near(z).every(fresh))return true;}return false;};
  /* Contrôle du LOD : hauteurs du volume éloigné comparées aux emprises réellement construites de la cellule courante. */
  API.lodCheck=()=>{const z=soma()?.zone;if(!real(z))return null;const h=heights(z),built=new Map((z.v50Footprints||[]).map(f=>[f.sourceId,f]));let compared=0,max=0,absent=0;
    for(const f of z.v50Record.featureCollection.features){const p=f.properties||{},b=built.get(p.canonical_id||f.id);if(p['soma:layer']!=='buildings'||!b)continue;const q=h(p,p.canonical_id||f.id);if(!q){absent++;continue;}compared++;max=Math.max(max,Math.abs(q.height-b.height));}
    return {cell:z.v52CellId,compared,absent,maxHeightErrorM:max};};
  API.status=()=>({installed:R.installed,on:R.on,quality:setting(),plan:plan(),software:R.soft,gpu:R.gpu||null,median:R.median,frames:R.shown,failed:R.failed,errors:R.errors.slice(),weather:R.wx&&{...R.wx},light:R.light&&{hour:R.light.hour,sun:R.light.sunElevation,direct:R.light.direct,sky:R.light.sky,halo:R.light.halo,ev:R.light.ev,night:R.light.night,isSun:R.light.isSun},
    cells:R.engine?.cellIds()||[],far:{done:R.far.done,left:R.far.todo?.length??null,buildings:R.far.buildings},grid:!!R.grid.at&&!R.grid.job,ms:{...R.ms},sound:{on:A.ctx?.state==='running',strikes:A.strikes},avoidedBytes:R.avoided,skippedComposites:R.skipped,stats:R.engine?{...R.engine.stats}:null,live:R.engine?.live()||null});
  setInterval(()=>{try{tick();}catch(e){err(e);R.failed=String(e?.message||e);R.installed=true;}},200);
})(typeof window!=='undefined'?window:globalThis);
