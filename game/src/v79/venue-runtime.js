/* SOMA v79 — vie des salles d'arcade : la Salle des Bornes du Quai et l'étage capture du Circuit 16.
 * Prend la main sur `renderer.draw` seulement dans ces deux intérieurs ; partout ailleurs le rendu natif est inchangé.
 * Écrans : vraies parties de démonstration des moteurs de borne, jouées par leur pilote. Son : synthèse, spatialisée.
 * État : `state.flags.venue79` (qualité choisie). Aucun domaine de sauvegarde, aucune clé de stockage.
 * Clients et équipe : personnages adultes fictifs, d'après les planches de mode du projet. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,EN=root.__SOMA_VENUE79_ENGINE__||(node?require('./venue-engine.js'):null),RM=root.__SOMA_VENUE79_ROOMS__||(node?require('./venue-rooms.js'):null),LK=root.__SOMA_VENUE79_LOOK__||(node?require('./venue-look.js'):null),WR=root.__SOMA_VENUE79_WEAR__||(node?require('./venue-wear.js'):null);
  const FLAG='venue79',MODELS='art/models/',ART='art/illustrations/',ROOMS=Object.freeze(['arcade','capture']);
  const QUALITIES=Object.freeze(['auto','haute','moyenne','basse','native']);
  const LABEL=Object.freeze({auto:'Automatique',haute:'Haute',moyenne:'Moyenne',basse:'Basse',native:'Rendu d’origine'});
  /* Clients : place, orientation (radians, 0 = vers le sud), animations alternées, trajet éventuel. */
  const CAST=Object.freeze([
    {id:'gothic-lolita',room:'arcade',name:'Séverine Ombrelle',role:'dentellière, gothic lolita',x:6.4,z:8.2,yaw:-1.2,clips:['talk2','idle','look'],
      lines:['La dentelle conduit le courant : chaque volant garde une partie en mémoire. Ma meilleure ligne de Neon Blocks est cousue sur l’ourlet.','Le gothic lolita n’est pas un déguisement. C’est une armure polie, en plus ponctuelle.'],tip:['memory-maze','Memory Maze se joue sans courir : comptez les virages à voix basse.']},
    {id:'punk-lolita',room:'arcade',name:'Clarence Tartan',role:'couturière, punk lolita',x:4.7,z:8.9,yaw:1.9,clips:['talk','sway','idle2'],
      lines:['J’ai retaillé trois kilts dans des bannières de stade. Rien ne se jette au Cours Julien.','Séverine coud droit, moi de travers. Ensemble, ça tient.'],tip:['riff-forge','À Riff Forge, laissez passer la première note : le rythme vient avec la deuxième.']},
    {id:'decora',room:'arcade',name:'Zéphyr Bonbec',role:'collection de badges, style decora',x:3.4,z:-9.5,yaw:-.9,clips:['dance','cheer','sway'],
      lines:['Un badge par borne terminée. Je tinte tellement que la machine à pas me compte comme percussion.','Le decora, c’est simple : si ça tient encore debout, il manque un accessoire.'],tip:['step-phocee','Sur Step Phocée, regardez la flèche d’après, jamais celle du moment.']},
    {id:'visual-kei',room:'arcade',name:'Lazare Mistral',role:'chant et lumière, visual kei',x:-6.7,z:-10.6,yaw:3.7,clips:['idle2','sway','clap'],
      lines:['Le tambour règle ma respiration avant le concert. Deux parties, puis je pars en répétition.','Trois heures de coiffure, une bourrasque de mistral. Voilà pourquoi je répète ici.'],tip:['doko-mistral','Doko Mistral pardonne l’avance, jamais le retard.']},
    {id:'cyber-goth',room:'arcade',name:'Noor Acier',role:'réglage de prothèses, cyber goth',walk:[[-3.6,2.7],[-14,2.7],[-14,-.6],[-3.6,2.7],[3.6,2.7],[14,2.7],[14,-1],[3.6,2.7]],clips:['idle','look'],
      lines:['Mon bras gauche a deux millisecondes d’avance sur le droit. Les bornes de rythme s’en plaignent.','Je fais le tour des écrans. Quand l’un clignote de travers, je le note pour Yuki.'],tip:['euromed-zero','Dans Euromed Zero, gardez une charge pour le dernier couloir.']},
    {id:'jirai-kei',room:'arcade',name:'Mina Sorbier',role:'photographe, jirai kei',x:16.9,z:-1.9,yaw:-1.9,clips:['phone','idle','wave'],
      lines:['La cabine photo a la meilleure lumière du port. Le reste, c’est du ruban et de la patience.','On me croit triste. Je suis en train de cadrer.'],tip:['purikura-prisma','Chez Purikura Prisma, la pose vient avant le décor.']},
    {id:'sweet-lolita',room:'capture',name:'Capucine Dragée',role:'pâtissière, sweet lolita',x:-11.4,z:-9.4,yaw:2.7,clips:['idle','look','talk2'],
      lines:['Je fais des navettes le matin et j’attrape des poulpes l’après-midi. Le même geste : fermer doucement.','Un jupon à six volants, c’est aussi une excellente réserve pour les peluches.'],tip:['panisse-catcher','Panisse Catcher : visez l’alvéole, pas la balle.']},
    {id:'fairy-kei',room:'capture',name:'Isaure Nacre',role:'illustratrice, fairy kei',x:3.9,z:1.6,yaw:-2.6,clips:['cheer','sway','idle2'],
      lines:['Ce gabian géant et moi, on se regarde depuis trois semaines. Il finira par céder.','Mes couleurs viennent des bonbons anglais et des façades de la Corniche, au petit matin.'],tip:['grand-gabian','Pour le Grand Gabian, recentrez-vous après chaque descente.']},
    {id:'gyaru',room:'capture',name:'Thaïs Solara',role:'coiffeuse, gyaru',x:15.6,z:.6,yaw:1.9,clips:['phone','talk2','sway'],
      lines:['Ces boucles tiennent au mistral force huit. Le secret, c’est le vernis à bateau. Je plaisante. À moitié.','Je joue une médaille quand la couleur de ma cliente repose. Toujours une seule.'],tip:['push-parade','À Push Parade, attendez que le plateau recule avant de lâcher.']},
    {id:'ouji',room:'capture',name:'Balthazar Phocéen',role:'tailleur, style ouji',walk:[[-5.6,5.6],[-13.2,5.4],[-13.4,-1],[-13.2,5.4],[-5.6,5.6],[5.6,5.6],[14.2,5],[5.6,5.6]],clips:['bow','idle','look'],
      lines:['Un prince de salle d’arcade ouvre la porte et laisse son tour. Le reste est affaire de boutons.','Je cherche la capsule du monument qui me manque. L’affichage dit une chance sur six. J’ai le temps.'],tip:['mur-de-gacha','Le stock du mur ne se remet pas : plus vous tirez, plus la pièce rare approche.']},
    {id:'kimono-futuriste',room:'capture',name:'Hanae Garrigue',role:'teinturière, kimono augmenté',x:-7.2,z:8.6,yaw:.4,clips:['bow','idle2','talk'],
      lines:['Le tram brodé avance d’un point chaque nuit. Dans un an, il arrivera à l’épaule.','Au Passage Hikari, on répare avant d’acheter. Même les capsules vides reviennent à l’atelier.'],tip:['navette-scoop','Navette Scoop aime les petites pelletées régulières.']}
  ].map(c=>Object.freeze(c)));
  const STAFF=Object.freeze({arcade:{model:'yuki',clips:['idle','talk2','look','sway']},capture:{model:'emi',clips:['idle2','talk','wave','look']}});
  /* Visiteurs de passage : [x, z, lacet]. Corps, visage, coiffure et teintes composés par la garde-robe ; ils changent chaque jour de jeu. */
  const CROWD=Object.freeze({arcade:[[-10.5,-8,1.57],[-9.1,-7.8,-1.6],[8,-8.2,1.5],[9.4,-8,-1.6],[-15,9,1.57],[-9.1,9.2,-1.6]],
    capture:[[-6,-7,1.57],[-4.6,-6.8,-1.6],[7,-7.4,1.5],[8.4,-7.2,-1.6],[-2.6,9,1.57],[-1.2,9.2,-1.6]]});
  const BY=Object.freeze(Object.fromEntries(CAST.map(c=>[c.id,c])));
  const guests=room=>CAST.filter(c=>c.room===room).map(c=>{const p=c.walk?c.walk[0]:[c.x,c.z];return {id:'venue79-'+c.id,places79Guest:c.id,name:c.name,role:c.role,x:p[0],z:p[1]};});
  function normalize(raw){return {v:1,quality:QUALITIES.includes(raw?.quality)?raw.quality:'auto'};}

  /* Marcheur : avance à vitesse d'homme, s'arrête aux étapes et devant le joueur. Pur. */
  function stepWalker(w,path,dt,player,speed=1.15){
    const near=player&&Math.hypot(player.x-w.x,player.z-w.z)<1.7;w.wait=Math.max(0,(w.wait||0)-dt);
    if(near||w.talk||w.wait>0){w.moving=false;if((near||w.talk)&&player)w.yaw=turn(w.yaw,Math.atan2(player.x-w.x,player.z-w.z),dt*4);return w;}
    const t=path[w.leg%path.length],dx=t[0]-w.x,dz=t[1]-w.z,d=Math.hypot(dx,dz);
    if(d<.08){w.leg=(w.leg+1)%path.length;w.wait=2.5+(w.leg*37%5);w.moving=false;return w;}
    const s=Math.min(d,speed*dt);w.x+=dx/d*s;w.z+=dz/d*s;w.yaw=turn(w.yaw,Math.atan2(dx,dz),dt*5);w.moving=true;return w;
  }
  function turn(a,b,k){let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return a+d*Math.min(1,k);}
  /* Adaptation : une décision par fenêtre de mesure, avec retour prudent vers le haut. */
  const LADDER=Object.freeze([['basse',.5],['basse',.75],['basse',1],['moyenne',.85],['moyenne',1],['haute',1]].map(Object.freeze));
  function adapt(step,ms,hold){if(ms>30&&step>0)return {step:step-1,hold:hold+(step>=3?2:1)};if(ms<14.5&&step<LADDER.length-1&&hold<=0)return {step:step+1,hold:0};return {step,hold:Math.max(0,hold-.25)};}

  const API={version:'0.79.0',FLAG,ROOMS,QUALITIES,LABEL,CAST,STAFF,CROWD,LADDER,guests,normalize,stepWalker,adapt,turn};
  if(node){module.exports=API;return;}
  root.__SOMA_VENUE79__=API;

  /* ================= navigateur ================= */
  const G=n=>{try{return (0,eval)(n);}catch{return undefined;}},soma=()=>root.__SOMA__,S=()=>soma()?.state,places=()=>root.__SOMA_PLACES79__,arcade=()=>root.__SOMA_ARCADE79__,spaces=()=>root.__SOMA_SPACES79__;
  const R={engine:null,room:null,ready:false,failed:null,errors:[],step:3,hold:0,frames:[],last:0,time:0,models:new Map(),batches:[],people:[],screens:[],sparks:[],mover:0,fade:0,loading:null,talk:null,shown:0,soft:false,installed:false,ownFrames:0};
  const err=e=>{const t=String(e?.message||e);if(R.errors.length<12&&!R.errors.includes(t))R.errors.push(t);};
  const setting=()=>normalize(S()?.flags?.[FLAG]).quality;
  function setQuality(q){const s=S();if(!s||!QUALITIES.includes(q))return false;s.flags??={};s.flags[FLAG]={v:1,quality:q};try{G('save')?.();}catch(e){err(e);}applyQuality();if(q==='native')leave();return true;}
  const kindOf=z=>ROOMS.includes(z?.places79)?z.places79:z?.spaces79&&z.spaces79Built?'x:'+z.spaces79:null;
  const calm=()=>!!S()?.settings?.reduceMotion;
  function applyQuality(){if(!R.engine)return;const q=setting();const [name,scale]=q==='auto'||q==='native'?LADDER[R.step]:[q,1];R.scale=scale;R.engine.setQuality(name);}

  /* ---- chargement ---- */
  const loadImage=src=>new Promise((ok,ko)=>{const i=new Image();i.decoding='async';i.onload=()=>ok(i);i.onerror=()=>ko(Error('image absente : '+src));i.src=src;});
  function textLayer(spec,w,h){const [,text,rgb,aspect='4']=spec.split(':'),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),[r,v,b]=rgb.split(',').map(Number);
    g.fillStyle='#04050a';g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';let px=h*.5;g.font=`800 ${px}px "Noto Sans JP","Hiragino Sans","Yu Gothic",sans-serif`;const m=g.measureText(text).width,ky=1.55,k=Math.min(ky*(w/h)/Number(aspect),(w*.94)/m);
    g.save();g.translate(w/2,h/2);g.scale(k,ky);for(const [blur,a] of [[34,.5],[14,.8]]){g.shadowColor=`rgb(${rgb})`;g.shadowBlur=blur;g.fillStyle=`rgba(${rgb},${a})`;g.fillText(text,0,0);}g.shadowBlur=0;g.fillStyle=`rgb(${[r,v,b].map(x=>Math.round(x+(255-x)*.62)).join(',')})`;g.fillText(text,0,0);g.restore();return c;}
  const slow=()=>new Promise(r=>setTimeout(r,0));
  function overlay(text){let el=document.getElementById('venue79-load');if(!text){el?.remove();return;}if(!el){el=document.createElement('div');el.id='venue79-load';el.setAttribute('role','status');
      el.style.cssText='position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 60%,#1a0d24,#04060c 70%);color:#eee9dd;font:600 17px/1.4 system-ui,sans-serif;letter-spacing:.04em;pointer-events:none;transition:opacity .5s';
      el.innerHTML='<div></div><i style="width:min(340px,60vw);height:3px;background:#ffffff1c;display:block"><b style="display:block;height:100%;width:0;background:linear-gradient(90deg,#59d9d2,#df5ca4);transition:width .2s"></b></i>';document.body.appendChild(el);}
    el.firstChild.textContent=text;return el;}
  const progress=v=>{const b=document.querySelector('#venue79-load b');if(b)b.style.width=Math.round(v*100)+'%';};
  async function model(name,skinned){
    if(R.models.has(name))return R.models.get(name);
    const p=(async()=>{const [buf,...im]=await Promise.all([fetch(MODELS+name+'.s79').then(r=>{if(!r.ok)throw Error('modèle absent : '+name);return r.arrayBuffer();}),loadImage(MODELS+name+'-base.webp'),...(skinned?[loadImage(MODELS+name+'-detail.webp'),loadImage(MODELS+name+'-mask.webp').then(im=>{const c=document.createElement('canvas');c.width=1024;c.height=512;c.getContext('2d').drawImage(im,0,0,1024,512);return c;}).catch(e=>{err(e);return null;})]:[])]);
      const m=EN.parseModel(buf);return {m,im};})();
    R.models.set(name,p);p.catch(()=>R.models.delete(name));return p;
  }
  let clipsP=null;const clips=()=>clipsP??=fetch(MODELS+'clips.s79').then(r=>{if(!r.ok)throw Error('animations absentes');return r.arrayBuffer();}).then(b=>{const m=EN.parseModel(b),o={};for(const [k,c] of Object.entries(m.clips))o[k]={...c,q:m.data['q_'+k],p:m.data['p_'+k],length:(c.frames-1)/c.fps};return o;}).catch(e=>{clipsP=null;throw e;});
  async function enter(kind){
    const token=R.loading={kind},live=()=>R.loading===token,g=G('renderer')?.gl;overlay('Ouverture de la salle…');R.ready=false;R.fade=0;
    const patience=setTimeout(()=>{if(live())overlay(null);},14000); // au-delà, le rendu natif reste visible
    try{
      if(kind.startsWith('x:')){await enterSpace(kind,live,g);return;}
      await slow();const P=places(),def=P.INTERIORS.find(d=>d.id===kind),plan=P.layout(def,P.prizeCount?.()||0),room=RM.build(def,plan);progress(.12);
      const W=512,H=320,imgs=Promise.all(room.art.map(n=>n.startsWith('texte:')?textLayer(n,W,H):loadImage(ART+n+'.webp').catch(()=>null)));
      const cast=CAST.filter(c=>c.room===kind),people=Promise.all([STAFF[kind].model,...cast.map(c=>c.id)].map(n=>model(n,true).catch(e=>{err(e);return null;}))),toys=Promise.all(Object.keys(room.props).map(n=>model(n,false).catch(e=>{err(e);return null;}))),motion=clips();
      const it=EN.bakeSteps(room);let r,t=performance.now();for(;;){r=it.next();if(r.done)break;if(performance.now()-t>10){progress(.12+r.value*.38);await slow();if(!live())return;t=performance.now();}}
      const [images,folk,toy,clip]=await Promise.all([imgs,people,toys,motion]);if(!live())return;progress(.8);
      R.engine??=EN.create(g);leaveGpu();applyQuality();const E=R.engine,art=E.texArray(W,H,room.art.length,true),scr=E.texArray(320,180,room.screens.length,false),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});
      for(const [i,im] of images.entries()){if(im instanceof HTMLCanvasElement)E.putLayer(art,i,im);else{x.fillStyle='#14202a';x.fillRect(0,0,W,H);if(im)x.drawImage(im,0,0,W,H);E.putLayer(art,i,c);}if(i%6===5){E.restore(G('renderer').vao);await slow();if(!live()){E.dropArray(art);E.dropArray(scr);return;}}}
      E.mipLayer(art);R.screens=room.screens.map((id,i)=>makeScreen(id,i,plan,images[room.art.indexOf('borne-'+id)]));for(const s of R.screens){poster(s);E.putLayer(scr,s.layer,s.canvas);}
      E.setRoom({...room,volume:r.value,screens:scr,art});
      R.uploaded=[];const up=(q,name)=>{if(!q)return null;const u=E.uploadModel(q.m,q.im.filter(Boolean));if(q.m.parts){hairFrame(u,q.m);u.marks=WR.measure(q.m);}Object.assign(u,{parts:q.m.parts,cap:q.m.cap,capFront:q.m.capFront,neck:q.m.neck,look:q.m.look,front:q.m.front});u.skel={parents:q.m.parents,offsets:q.m.data.offsets,inverse:q.m.data.inverse,hips:q.m.hips,head:q.m.head,hipHeight:q.m.hipHeight};u.name=name;R.uploaded.push(u);return u;};
      R.batches=Object.keys(room.props).map((n,i)=>{const u=up(toy[i],n);return u&&E.propBatch(u,room.props[n]);}).filter(Boolean);
      const have={};[STAFF[kind].model,...cast.map(c=>c.id)].forEach((n,i)=>{const u=up(folk[i],n);if(u)have[n]=u;});R.have=have;
      const st=plan.staff[0],mk=(q,name,o)=>{const u=have[name];return u&&{...o,model:u,clip:clip,t:Math.random()*9,cur:o.clips[0],prev:null,mix:1,left:4+Math.random()*6,look:0,pose:null,pose2:null};};
      R.people=[mk(folk[0],STAFF[kind].model,{actor:`places79-staff-${kind}-0`,x:st.x,z:st.z,yaw:Math.PI,clips:STAFF[kind].clips,staff:true}),...cast.map((q,i)=>mk(folk[i+1],q.id,{actor:'venue79-'+q.id,def:q,x:q.walk?q.walk[0][0]:q.x,z:q.walk?q.walk[0][1]:q.z,yaw:q.yaw||0,home:q.yaw||0,clips:q.clips,leg:1,wait:2})),...LK.crowd(`${kind}/${day()}`,CROWD[kind].length,Object.keys(have)).map((w,i)=>{const [x,z,yaw]=CROWD[kind][i];return mk(true,w.body,{actor:`venue79-visiteur-${i}`,crowd:i+1,wear:w,x,z,yaw,home:yaw,clips:[['idle','look','talk2'],['talk','idle2','sway'],['phone','idle','look'],['clap','sway','idle']][i%4]});})].filter(Boolean);
      for(const p of R.people)dress(p,p.wear||(p.staff?LK.signature(p.model.name):LK.outfit(p.def.id,R.wear.get(p.def.id)??day(),Object.keys(have))));
      E.restore(G('renderer').vao);R.kind=kind;R.roomData={movers:room.movers,emitters:room.emitters,size:room.size};R.zone=soma().zone;R.ready=true;R.failed=null;R.frames=[];R.last=0;progress(1);
      const el=document.getElementById('venue79-load');if(el){el.style.opacity=0;setTimeout(()=>overlay(null),500);}sound.enter(kind,plan);
    }catch(e){err(e);R.failed=kind;leaveGpu();R.engine?.restore(G('renderer')?.vao);overlay(null);}
    finally{clearTimeout(patience);if(R.loading===token)R.loading=null;}
  }
  /* ---- lieux du registre (spaces-runtime) : même moteur, peuplés par les modèles sculptés de la ville ---- */
  const PACK=new Map(),pack=n=>{if(!PACK.has(n)){const p=fetch(MODELS+'city-'+n+'.s79').then(r=>{if(!r.ok)throw Error('modèles absents : '+n);return r.arrayBuffer();}).then(b=>{const m=EN.parseModel(b);if(n==='people')for(const k in m.rigs){const q=m.rigs[k];q.inverse=Float32Array.from(q.inverse);q.offsets=Float32Array.from(q.offsets);}return m;});PACK.set(n,p);p.catch(()=>PACK.delete(n));}return PACK.get(n);};
  async function enterSpace(kind,live,g){
    const id=kind.slice(2),X=spaces(),sc=X.scene(id),room=sc.room,CM=root.__SOMA_CITY79_MODELS__,MV=root.__SOMA_CITY79_MOVES__,W=512,H=320;await slow();
    const imgs=Promise.all(room.art.map(n=>n.startsWith('texte:')?textLayer(n,W,H):loadImage(ART+n+'.webp').catch(()=>null))),names=sc.packs||[],soft=p=>p.catch(e=>{err(e);return null;}),packs=Promise.all(names.map(n=>soft(pack(n)))),folk=names.includes('people')?Promise.all((sc.heads||['emi','yuki','ouji','kimono-futuriste']).map(n=>soft(model(n,true)))):[],motion=names.length?soft(clips()):null;
    const it=EN.bakeSteps(room);let r,t=performance.now();for(;;){r=it.next();if(r.done)break;if(performance.now()-t>10){progress(.1+r.value*.5);await slow();if(!live())return;t=performance.now();}}
    const [images,P,heads,clip]=await Promise.all([imgs,packs,folk,motion]);if(!live())return;progress(.85);
    R.engine??=EN.create(g);leaveGpu();applyQuality();const E=R.engine,art=E.texArray(W,H,room.art.length,true),scr=E.texArray(16,16,1,false),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});
    for(const [i,im] of images.entries()){if(im instanceof HTMLCanvasElement)E.putLayer(art,i,im);else{x.fillStyle='#14202a';x.fillRect(0,0,W,H);if(im)x.drawImage(im,0,0,W,H);E.putLayer(art,i,c);}}
    E.mipLayer(art);E.setRoom({...room,volume:r.value,screens:scr,art});R.screens=[];R.uploaded=[];R.batches=[];R.people=[];R.have={};R.stage=null;R.packs=[];
    if(names.length&&CM&&MV&&clip&&P.every(Boolean)){const set={},hm=new Map();names.forEach((n,i)=>{E.addPack(n,P[i]);R.packs.push(n);set[n]=P[i];});
      heads.forEach((q,i)=>{if(!q)return;const u=E.uploadModel(q.m,q.im.filter(Boolean)),n=(sc.heads||['emi','yuki','ouji','kimono-futuriste'])[i];R.uploaded.push(u);R.have[n]=u;hm.set(n,CM.headOf(q.m));});
      const all=set.people?MV.extend({...clip},set.people.rigs.A):clip;R.stage=CM.stage({packs:set,clips:all,heads:hm});}
    E.restore(G('renderer').vao);R.kind=kind;R.space=sc;R.roomData={movers:room.movers||[],emitters:room.emitters||[],size:room.size};R.zone=soma().zone;R.ready=true;R.failed=null;R.frames=[];R.last=0;progress(1);
    const el=document.getElementById('venue79-load');if(el){el.style.opacity=0;setTimeout(()=>overlay(null),500);}sound.enter(kind,{machines:[],ambience:sc.sound||{}});
  }
  /* Une image de lieu : le groupe dépose ses personnages et ses engins, la salle les dessine. */
  function spaceFrame(cam,dt){
    const sc=R.space,st=R.stage,out={rigs:[],skins:[],movers:[]};if(!sc)return out;const t=calm()?0:R.time;out.movers=sc.movers?.(t,cam)||[];if(!st)return out;
    st.begin({dt,eye:[cam.x,cam.y,cam.z],night:.6,calm:calm(),busy:false});for(const p of sc.people||[])if(!p.if||p.if())st.person({id:R.kind+p.key,name:p.name,role:p.role,x:p.x,z:p.z,heading:p.yaw||0,...(p.police?{police:true,unitType:p.unit||'enquête'}:{})},p.y||0,{role:p.trade||p.role,act:p.act});sc.crew?.(st,t,cam);
    for(const q of st.take().list){if(!q.person){out.rigs.push(q);continue;}const u=R.have[q.person],k=q.tint,m=q.root,s=Math.hypot(m[0],m[4],m[8]);if(u)out.skins.push({model:u,bones:q.bones,pieces:[[{model:u,bones:q.bones,range:q.range,tint:k.tint,ref:k.ref,dye:k.dye,dyeP:k.dyeP,hairO:k.hairO,weave:k.weave,weaveC:k.weaveC}]].flatMap(a=>[a,a,a]),place:[m[3],m[7],m[11],Math.atan2(m[2],m[10])],size:s,lod:0,near:true});}
    return out;}
  function leaveGpu(){const E=R.engine;if(!E)return;for(const n of R.packs||[])E.removePack(n);R.packs=[];R.stage=null;R.space=null;for(const b of R.batches)E.freeBatch(b);for(const u of R.uploaded||[])u.free();R.batches=[];R.uploaded=[];R.people=[];E.clearRoom();}
  function leave(){R.loading=null;overlay(null);sound.leave();for(const s of R.screens)stopDemo(s);R.screens=[];if(R.engine){leaveGpu();R.engine.freeTargets();R.engine.restore(G('renderer')?.vao);}R.ready=false;R.kind=null;R.zone=null;R.sparks=[];R.failed=null;}

  /* ---- écrans : affiche du jeu, puis vraie partie de démonstration ---- */
  function makeScreen(id,layer,plan,image){const c=document.createElement('canvas');c.width=320;c.height=180;const q=plan.machines.find(m=>m.id===id);return {id,layer,canvas:c,g:c.getContext('2d',{alpha:false}),image,x:q.x,z:q.z,face:q.face,game:null,mode:'poster',until:R.time+Math.random()*4,due:0,runs:0,bad:false};}
  function stopDemo(s){if(s.game){try{s.game.stop?.();}catch{}s.game=null;}}
  function poster(s,t=null){const g=s.g,z=t===null?0:.06+.06*Math.sin(t*.45);g.setTransform(1,0,0,1,0,0);g.fillStyle='#071016';g.fillRect(0,0,320,180);if(s.image)g.drawImage(s.image,-160*z,-16-106*z,320*(1+z),213*(1+z));
    if(t!==null){const x=(t*90)%700-190,l=g.createLinearGradient(x,0,x+120,60);l.addColorStop(0,'#fff0');l.addColorStop(.5,'#ffffff40');l.addColorStop(1,'#fff0');g.fillStyle=l;g.fillRect(0,0,320,180);}const e=arcade()?.get?.(s.id);g.fillStyle='#04060cc8';g.fillRect(0,128,320,52);g.textAlign='center';g.fillStyle='#fff';g.font='800 21px system-ui,sans-serif';g.fillText((e?.title||'').toUpperCase(),160,151,306);g.fillStyle='#59d9d2';g.font='700 13px system-ui,sans-serif';if(t===null||t%1.2<.8)g.fillText('JETON GRATUIT',160,170);}
  function demoGame(s){const A=arcade(),e=A?.get?.(s.id),mod=A?.moduleOf?.(s.id);if(!mod?.bot||!e)return null;const o=A.presetOptions(mod.options?.(e)||[],{});
    return {mod,game:mod.create({difficulty:'normal',seed:`demo-${s.id}-${s.runs++}`,training:false,options:o,audio:null,settings:{reduceMotion:true,highContrast:false,volume:0,speed:1,offsetMs:0}})};}
  function updateScreens(cam,limit){
    const dir=[Math.sin(cam.yaw),Math.cos(cam.yaw)];let best=null,score=1e9;
    for(const s of R.screens){const dx=s.x-cam.x,dz=s.z-cam.z,d=Math.hypot(dx,dz);if(d>16||(d>2.5&&(dx*dir[0]+dz*dir[1])/d<.35)||-dx*Math.sin(s.face)-dz*Math.cos(s.face)<0||R.time<s.due)continue;const k=s.due+d*.02;if(k<score){score=k;best=s;}}
    if(!best||limit)return;const s=best;s.due=R.time+(calm()?1.2:.11);
    try{
      if(s.mode==='poster'){if(R.time>s.until&&!s.bad&&!calm()){const q=demoGame(s);if(q){Object.assign(s,q);s.game.start?.();s.mode='demo';s.until=R.time+22;s.at=R.time;}else s.bad=true;}else if(s.shownPoster&&(!s.bad||calm()))return;}
      if(s.mode==='demo'){let dt=Math.min(.4,R.time-s.at);s.at=R.time;while(dt>0&&!s.game.finished){const k=Math.min(.05,dt);s.mod.bot(s.game,k);s.game.update(k);dt-=k;}
        if(s.game.finished||R.time>s.until){stopDemo(s);s.mode='poster';s.until=R.time+5;s.shownPoster=false;}
        else{s.g.setTransform(.25,0,0,.25,0,0);s.g.globalAlpha=1;s.g.textAlign='left';s.g.textBaseline='alphabetic';s.g.save();s.game.draw(s.g,1280,720);s.g.restore();s.demoFrames=(s.demoFrames||0)+1;}}
      if(s.mode==='poster'){poster(s,s.bad&&!calm()?R.time:null);s.shownPoster=true;}else s.shownPoster=false;
      R.engine.putLayer(R.engine.room.screens,s.layer,s.canvas);
    }catch(e){err('écran '+s.id+' : '+(e?.message||e));s.bad=true;stopDemo(s);s.mode='poster';poster(s);}
  }

  /* ---- garde-robe ---- */
  /* Repère de coloration : position de la tête au repos, sommet et longueur de la coiffure. */
  function hairFrame(u,m){
    const o=m.head*12,I=m.data.inverse,at=[0,1,2].map(c=>-(I[o+c]*I[o+3]+I[o+4+c]*I[o+7]+I[o+8+c]*I[o+11])),[s,n]=m.parts.at(-1)[2],Y=[];
    for(let i=s;i<s+n;i+=3)Y.push(m.boxO[1]+m.data.pos[m.data.index[i]*4+1]/65535*m.boxS[1]);Y.sort((a,b)=>a-b);
    const hi=Y[Math.floor(Y.length*.985)]??at[1]+.2,lo=Y[Math.floor(Y.length*.02)]??at[1];Object.assign(u,{headAt:at,hairTop:hi-at[1],hairLength:Math.max(.12,hi-lo)});
  }
  const day=()=>Math.max(0,(Number(S()?.day)||1)-1);R.wear=new Map();
  function dress(p,look){
    const usable=id=>R.have[id]?.look&&R.have[id].tx.length>2;p.wear=look;p.model=R.have[look.body]||p.model;for(const u of p.extras||[]){u.free();R.uploaded=R.uploaded.filter(q=>q!==u);}p.extras=null;
    if(![look.body,look.face,look.hair].every(usable)){p.bones=new Float32Array(p.model.skel.parents.length*12);p.pieces=null;p.kits=null;return;} // masque absent : tenue d'origine
    const kits=p.kits=new Map(),n=p.model.skel.parents.length*12;
    p.pieces=[0,1,2].map(lod=>LK.pieces(look,id=>R.have[id],lod).map(q=>{const key=q.id+'/'+(q.shift||0),kit=kits.get(key)||{model:R.have[q.id],shift:q.shift||0,bones:new Float32Array(n)};kits.set(key,kit);
      const t=new Float32Array(16),f=new Float32Array(12);['skin','hair','a','b'].forEach((k,i)=>{f.set(q.tint.ref[k],i*3);if(q.tint[k]){t.set(q.tint[k],i*4);t[i*4+3]=1;}});
      const own=kit.model,H=R.have[look.hair],top=own.headAt[1]+H.hairTop,D=LK.dyeParams(look.dye),four=(c,k=1)=>c?[...c,k]:[0,0,0,0],w=look.color?.[3],ht=own.boxS[1];
      return {model:own,bones:kit.bones,range:q.range,tint:t,ref:f,dye:new Float32Array([...four(D.tip),...four(D.streak)]),dyeP:new Float32Array(D.p),hairO:new Float32Array([own.headAt[0],top,own.headAt[2]-(q.shift||0),1/H.hairLength]),
        weave:new Float32Array(w==='dégradé'?[1,ht*.56,ht*.2,0]:w?[LK.WEAVES[w],{carreaux:11,rayures:24,pois:17}[w],ht*.2,0]:[0,0,0,0]),weaveC:new Float32Array(w?four(LK.linear(look.color[4]),w==='dégradé'?.9:.8):[0,0,0,0])};}));
    p.bones=kits.get(look.body+'/0').bones;
    const V=R.have[look.face],H=R.have[look.hair],B=R.have[look.body];
    for(const e of look.extras||[])try{
      const K=WR.KINDS[e.kind],own=K.on==='body'?B:V,key=own.name+'/0',kit=kits.get(key)||{model:own,shift:0,bones:new Float32Array(n)},hm={...H.marks,front:(x,y)=>H.marks.front(x,y)+V.front-H.front};kits.set(key,kit);
      const u=R.engine.uploadModel(WR.build(e.kind,V.marks,hm,B.marks),[swatch(e.colors),swatch(K.glow?['#8080ff']:['#8080b0'])]);R.uploaded.push(u);(p.extras??=[]).push(u);
      for(const l of [0,1])p.pieces[l].push({model:u,bones:kit.bones,glow:K.glow||0});
    }catch(x){err(x);}
  }
  /* Palette d'accessoire : quatre cases unies, lues au centre. */
  function swatch(colors){const c=document.createElement('canvas');c.width=64;c.height=16;const g=c.getContext('2d');for(let i=0;i<4;i++){g.fillStyle=colors[i%colors.length];g.fillRect(i*16,0,16,16);}return c;}
  function changeLook(id){const p=R.people.find(q=>q.def?.id===id);if(!p)return null;const n=((R.wear.get(id)??day())+1)%60;R.wear.set(id,n);dress(p,LK.outfit(id,n,Object.keys(R.have)));burst(p.x,1.2,p.z,24);return p.wear;}
  /* La fenêtre se ferme : le changement se voit sur le personnage, face au joueur. */
  function restyle(id){try{G('closeModals')?.();}catch(e){err(e);}const w=changeLook(id);if(w)try{G('announce')?.(STYLE[(R.wear.get(id)||0)%STYLE.length],4);}catch(e){err(e);}return w;}
  function updatePeople(dt,cam){
    const crowd=R.engine.stats&&setting()==='basse'?2:R.step<3&&setting()==='auto'?2:99;
    const zone=soma().zone,skins=[];
    for(const p of R.people){if(p.crowd>crowd)continue;
      const a=zone.actors?.find(q=>q.id===p.actor),talk=R.talk===p.actor&&!!G('activeDialogue'),d=Math.hypot(cam.x-p.x,cam.z-p.z);p.talk=talk;
      if(p.def?.walk){stepWalker(p,p.def.walk,dt,cam);}
      else{const face=talk||d<2.4,want=face?Math.atan2(cam.x-p.x,cam.z-p.z):p.staff?Math.PI:p.home;p.yaw=turn(p.yaw,want,dt*(face?3.5:1.2));}
      if(a){a.x=p.x;a.z=p.z;a.homeX=p.x;a.homeZ=p.z;a.targetX=p.x;a.targetZ=p.z;a.heading=p.yaw;}
      p.left-=dt;let want=p.cur;if(p.moving)want='walk';else if(talk){if(!/^talk/.test(p.cur))want=p.actor.length%2?'talk':'talk2';}
      else if(p.cur==='walk'||(/^talk/.test(p.cur)&&!p.clips.includes(p.cur)))want=p.clips[0];else if(p.left<=0){p.n=((p.n||0)+1)%p.clips.length;want=p.clips[p.n];}
      if(want!==p.cur&&p.clip[want]){p.prev=p.cur;p.prevT=p.t;p.cur=want;p.t=0;p.mix=0;p.left=want==='walk'?1e9:p.clip[want].length*(p.clip[want].length<3?3:1)+Math.random()*3;}
      const v=calm()&&!talk?.35:1;p.t+=dt*(p.cur==='walk'?1.0:v);p.mix=Math.min(1,p.mix+dt*3);
      const dx=p.x-cam.x,dz=p.z-cam.z,ahead=dx*Math.sin(cam.yaw)+dz*Math.cos(cam.yaw);if(ahead<-1.5&&d>4)continue; // derrière la caméra
      const n=p.model.skel.parents.length;p.pose=EN.samplePose(p.clip[p.cur],p.t,n,p.pose||undefined);
      if(p.mix<1&&p.prev){p.prevT+=dt;p.pose2=EN.samplePose(p.clip[p.prev],p.prevT,n,p.pose2||undefined);const s=p.mix*p.mix*(3-2*p.mix);EN.blendPose(p.pose,p.pose2,1-s);}
      let look=0;if(d<4.5){let q=Math.atan2(cam.x-p.x,cam.z-p.z)-p.yaw;q=Math.atan2(Math.sin(q),Math.cos(q));if(Math.abs(q)<1.7)look=Math.max(-.85,Math.min(.85,q));}p.look+=(look-p.look)*Math.min(1,dt*4);
      EN.skinMatrices(p.model.skel,p.pose,p.bones,p.look);if(p.kits)for(const k of p.kits.values())if(k.bones!==p.bones)EN.bindMatrices(p.model.skel,k.model.skel.inverse,k.bones,k.shift);
      skins.push({model:p.model,bones:p.bones,pieces:p.pieces,place:[p.x,0,p.z,p.yaw],lod:d<6?0:d<13?1:2,near:d<9,size:1});
    }
    return skins;
  }
  /* ---- particules ---- */
  const TONE=[[.25,.95,.92],[1,.25,.62],[1,.68,.26],[.55,.36,1]];
  function burst(x,y,z,n=90){if(calm())n=16;for(let i=0;i<n&&R.sparks.length<500;i++){const a=Math.random()*6.283,s=1+Math.random()*3.2;R.sparks.push({p:[x,y,z],v:[Math.cos(a)*s*.6,2.2+Math.random()*2.6,Math.sin(a)*s*.6],c:TONE[i%4],l:1.4+Math.random(),t:0,s:.035+Math.random()*.03});}}
  const sparkData=new Float32Array(1024*8);
  function updateSparks(dt){
    let n=0;const add=(x,y,z,s,c,a)=>{if(n<1024){sparkData.set([x,y,z,s,c[0]*a,c[1]*a,c[2]*a,1],n++*8);}},E=R.roomData,t=calm()?0:R.time,[w,h,l]=E.size;
    for(const q of R.sparks){q.t+=dt;q.v[1]-=5.2*dt;for(let k=0;k<3;k++)q.p[k]+=q.v[k]*dt;if(q.p[1]<.03){q.p[1]=.03;q.v[1]*=-.35;q.v[0]*=.6;q.v[2]*=.6;}add(...q.p,q.s,q.c,5*Math.max(0,1-q.t/q.l));}
    R.sparks=R.sparks.filter(q=>q.t<q.l);
    for(const e of E.emitters){const [x,z]=e.p;
      if(e.kind==='disco'){for(let i=0;i<96;i++){const a=i*2.39996+t*.35,b=.25+((i*.618)%1)*2.1,d=[Math.sin(b)*Math.cos(a),Math.cos(b)*(i%3?-1:1),Math.sin(b)*Math.sin(a)],o=[x,e.y,z],lo=[-w/2,.02,-l/2],hi=[w/2,h-.02,l/2];let k=1e9;for(let q=0;q<3;q++)if(Math.abs(d[q])>1e-4)k=Math.min(k,((d[q]>0?hi[q]:lo[q])-o[q])/d[q]);if(k<9)add(o[0]+d[0]*k*.985,o[1]+d[1]*k*.985,o[2]+d[2]*k*.985,.17,TONE[i%4],.55*(1-k/9));}}
      else{const N=e.kind==='stage'?34:44;for(let i=0;i<N;i++){const f=((i*.618)%1+t*(.1+.05*(i%3)))%1,a=i*2.4+t*.3,r=e.kind==='stage'?1.1+.5*((i*.37)%1):2.6;add(x+Math.cos(a)*r,(e.kind==='stage'?.2:.9)+f*2.6,z+Math.sin(a)*r*.8,.03,e.c,2.2*Math.sin(f*3.14));}}
    }
    R.space?.sparks?.(add,t,soma().camera);
    return sparkData.subarray(0,n*8);
  }
  function movers(){const t=calm()?0:R.time;return R.roomData.movers.map(m=>{if(m.spin)return {part:m.part,at:[m.x,m.y,m.z,t*m.spin]};const q=t*.32+m.s,dx=Math.sin(q)*m.a,dz=Math.sin(q*.73+1)*m.b,dip=Math.max(0,Math.sin(q*.41))**18*.62,c=Math.cos(m.f),s=Math.sin(m.f);return {part:m.part,at:[m.x+c*dx+s*dz,m.y-dip*(m.part==='giant'?1.2:1),m.z-s*dx+c*dz,m.f]};});}

  /* ---- image ---- */
  function render(cam,own){
    const now=performance.now()/1000,raw=R.last?now-R.last:.016,dt=Math.min(.1,raw);R.last=now;R.time+=dt;R.fade=Math.min(1,R.fade+dt*1.6);
    if(!own&&!document.hidden&&raw<1)measure(raw*1000);
    if(!own&&S()?.driving)return false;
    updateScreens(cam,R.soft&&R.ownFrames%2);const skins=updatePeople(dt,cam),fov=G('currentFovRadians')?.()||1.17,s=S()?.settings||{};
    const cp=Math.cos(cam.pitch),bob=0,sp=spaceFrame(cam,dt);R.ownFrames++;
    R.engine.render({eye:[cam.x,cam.y+bob,cam.z],dir:[Math.sin(cam.yaw)*cp,Math.sin(cam.pitch),Math.cos(cam.yaw)*cp],fov,time:R.time,skins:sp.skins.length?skins.concat(sp.skins):skins,rigs:sp.rigs,props:R.batches,movers:sp.movers.length?movers().concat(sp.movers):movers(),sparks:updateSparks(dt),exposure:R.space?.exposure||(R.kind==='arcade'?1.18:1.05),fade:R.fade,calm:calm(),contrast:!!s.highContrast,scale:R.scale||1,haze:R.space?.haze??(R.kind==='arcade'?.004:.0035)});
    R.engine.restore(G('renderer').vao);sound.frame(cam,dt);R.shown++;return true;
  }
  function measure(ms){const f=R.frames;f.push(ms);if(f.length<50)return;f.sort((a,b)=>a-b);const med=f[25];R.median=med;R.frames=[];if(setting()!=='auto')return;const n=adapt(R.step,med,R.hold);R.hold=n.hold;if(n.step!==R.step){R.step=n.step;applyQuality();}}
  function active(){return R.ready&&setting()!=='native'&&soma()?.zone===R.zone&&kindOf(R.zone)===R.kind;}
  function install(){
    const r=G('renderer');if(R.installed||!r||typeof r.drawSigns!=='function')return false;
    const dbg=r.gl.getExtension('WEBGL_debug_renderer_info'),name=dbg?String(r.gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)):'';R.gpu=name;if(/swiftshader|llvmpipe|software|basic render/i.test(name)){R.soft=true;R.step=0;}
    const draw=r.draw,signs=r.drawSigns;let mine=false;
    r.draw=function(cam,geo,dyn,weather,...rest){mine=false;
      if(active()){try{this.resize();mine=render(cam,false);if(mine)return;}catch(e){err(e);R.failed=R.kind;try{leave();}catch{}R.failed=kindOf(soma()?.zone);}}
      return draw.call(this,cam,geo,dyn,weather,...rest);};
    r.drawSigns=function(...a){if(mine)return;return signs.apply(this,a);};
    R.installed=true;return true;
  }
  /* Dialogue ouvert : le jeu est en pause et ne dessine plus ; la salle, elle, continue de vivre. */
  function idleLoop(){requestAnimationFrame(idleLoop);try{if(document.hidden||!active()||G('paused')!==true||arcade()?.isOpen?.())return;const modal=document.querySelector('.modal.open');if(modal&&modal.id!=='dialogue')return;const t=performance.now();if(t-(R.idleAt||0)<30)return;R.idleAt=t;render(soma().camera,true);}catch(e){err(e);}}
  function tick(){
    if(!R.installed&&!install())return;const z=soma()?.zone,kind=setting()==='native'?null:kindOf(z);
    // Changement de salle, y compris pendant un chargement : on repart de zéro, jamais de salle à moitié ouverte.
    if((R.zone&&z!==R.zone)||(R.ready&&R.kind!==kind)||(R.loading&&R.loading.kind!==kind))leave();
    if(!kind)R.failed=null;else if(z.static&&!R.ready&&!R.loading&&R.failed!==kind)enter(kind);else if(R.ready&&R.space&&spaces().scene(kind.slice(2))!==R.space)leave(); // décor changé (étage, partie en cours)
    if(R.ready&&!G('activeDialogue'))R.talk=null;syncOption();sound.tick();
  }
  function syncOption(){
    const actions=document.querySelector('#pause .actions');if(!actions)return;let el=document.getElementById('venue79-quality');
    if(!el){el=document.createElement('label');el.id='venue79-quality';el.style.cssText='display:flex;gap:8px;align-items:center';el.innerHTML='<span>Rendu des salles d’arcade</span><select></select>';const s=el.querySelector('select');s.innerHTML=QUALITIES.map(q=>`<option value="${q}">${LABEL[q]}</option>`).join('');s.onchange=()=>setQuality(s.value);actions.appendChild(el);}
    const s=el.querySelector('select');if(document.activeElement!==s&&s.value!==setting())s.value=setting();
  }

  /* ================= son : tout est synthétisé, rien n'est enregistré ================= */
  const sound=(()=>{
    const A={ctx:null,on:false,machines:[],next:0,count:{},step:0,walked:0,pos:null};
    const vol=()=>{const v=S()?.settings?.volume;return Number.isFinite(v)?Math.max(0,Math.min(1,v)):.55;};
    const count=k=>{A.count[k]=(A.count[k]||0)+1;};
    function init(){if(A.ctx)return true;const C=root.AudioContext||root.webkitAudioContext;if(!C||!navigator.userActivation?.hasBeenActive&&navigator.userActivation)return false;
      const c=A.ctx=new C();A.master=c.createGain();A.master.gain.value=0;const comp=c.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=5;A.master.connect(comp).connect(c.destination);
      A.dry=c.createGain();A.dry.connect(A.master);A.wet=c.createGain();A.wet.gain.value=.42;const rv=c.createConvolver(),n=Math.floor(c.sampleRate*1.3),ir=c.createBuffer(2,n,c.sampleRate);
      for(let k=0;k<2;k++){const d=ir.getChannelData(k);let lp=0;for(let i=0;i<n;i++){const t=i/n;lp+=((Math.random()*2-1)-lp)*(.7-.55*t);d[i]=lp*(1-t)**3.2*(i<300?i/300:1);}}rv.buffer=ir;A.wet.connect(rv).connect(A.master);
      const len=c.sampleRate*3,b=A.noise=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;return true;}
    function loop(type,f,q,g){const c=A.ctx,s=c.createBufferSource(),fl=c.createBiquadFilter(),gn=c.createGain();s.buffer=A.noise;s.loop=true;fl.type=type;fl.frequency.value=f;fl.Q.value=q;gn.gain.value=g;s.connect(fl).connect(gn).connect(A.dry);s.start(0,Math.random()*2);A.beds.push({s,gn,fl});return {gn,fl};}
    function panner(x,y,z,ref=1.3){const p=A.ctx.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=ref;p.rolloffFactor=1.7;p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z;p.connect(A.dry);p.connect(A.wet);return p;}
    function note(out,t,f,len,type,g,slide){const c=A.ctx,o=c.createOscillator(),n=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+len);n.gain.setValueAtTime(.0001,t);n.gain.linearRampToValueAtTime(g,t+.006);n.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(n).connect(out);o.start(t);o.stop(t+len+.02);}
    function hit(out,t,f,len,g,type='bandpass'){const c=A.ctx,s=c.createBufferSource(),fl=c.createBiquadFilter(),n=c.createGain();s.buffer=A.noise;fl.type=type;fl.frequency.value=f;fl.Q.value=1.1;n.gain.setValueAtTime(g,t);n.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(fl).connect(n).connect(out);s.start(t,Math.random()*2,len+.05);}
    const SCALES=[[0,3,5,7,10],[0,2,4,7,9],[0,2,3,7,8],[0,4,5,7,11]],hz=m=>440*2**((m-69)/12),hash=t=>{let h=7;for(const c of t)h=(h*31+c.charCodeAt(0))>>>0;return h;};
    function enter(kind,plan){A.kind=kind;A.plan=plan;A.want=true;A.pos=null;start();}
    function start(){if(!A.want||A.on||!init())return;const c=A.ctx;c.resume?.();A.on=true;A.beds=[];
      const Y=A.plan.ambience;A.pad=null;A.crowd=null;if(Y){A.pad={...Y,next:0,i:0};if(Y.wind)loop('bandpass',Y.wind,.5,.05);loop('lowpass',Y.hum||110,.7,.09);if(Y.crowd)A.crowd=loop('bandpass',620,1.6,.02);}
      else{loop('lowpass',150,.6,.11);loop('bandpass',430,.8,.018);A.crowd=loop('bandpass',620,1.6,.035);loop('highpass',5200,.4,.0035);}
      A.machines=A.plan.machines.filter((m,i,l)=>l.findIndex(q=>q.id===m.id)===i).map(m=>{const h=hash(m.id);return {m,h,p:null,scale:SCALES[h%4],root:45+h%12,bpm:[104,116,126,138][h>>3&3],wave:['square','triangle','sawtooth'][h>>5&3]||'square',next:0,i:0};});
      A.master.gain.setTargetAtTime(vol()*.75,c.currentTime,.7);count('ouverture');}
    function leave(){A.want=false;if(!A.on)return;A.on=false;const c=A.ctx;A.master.gain.setTargetAtTime(0,c.currentTime,.12);const beds=A.beds,ms=A.machines;A.beds=[];A.machines=[];setTimeout(()=>{for(const b of beds)try{b.s.stop();b.gn.disconnect();}catch{}for(const m of ms)m.p?.disconnect();if(!A.on)c.suspend?.();},600);}
    function pattern(m,t){ // boucle de machine : basse, arpège, percussion selon la famille
      const s=60/m.bpm/2,k=m.i%16,b=m.scale,o=m.p,drum=m.m.kind==='drum'||m.m.kind==='stage';
      if(k%4===0)note(o,t,hz(m.root+(k===12?b[2]:0)),s*1.6,'triangle',.16);if(!((m.h>>k)&1))note(o,t,hz(m.root+24+b[(k*3+(m.h>>>4)+(m.i>>>4))%5]),s*.8,m.wave,.035);
      if(drum){if(k%4===0)note(o,t,130,.16,'sine',.5,42);if(k%8===4)hit(o,t,1800,.12,.25);if(k%2)hit(o,t,7000,.04,.06,'highpass');}
      if(m.m.kind==='racer'&&k===0)note(o,t,70,s*14,'sawtooth',.03,150);if((m.m.kind==='claw'||m.m.kind==='giant')&&k%8===0)note(o,t,190,s*5,'sawtooth',.012,240);
      m.i++;return s;}
    function jingle(m,t){[0,4,7,12,16].forEach((n,i)=>note(m.p,t+i*.07,hz(76+n),.16,'square',.06));count('jeton');}
    function frame(cam,dt){if(!A.on)return;const c=A.ctx,t=c.currentTime,L=c.listener,f=[Math.sin(cam.yaw),0,Math.cos(cam.yaw)];
      if(L.positionX){L.positionX.setTargetAtTime(cam.x,t,.03);L.positionY.setTargetAtTime(cam.y,t,.03);L.positionZ.setTargetAtTime(cam.z,t,.03);L.forwardX.setTargetAtTime(f[0],t,.03);L.forwardY.value=0;L.forwardZ.setTargetAtTime(f[2],t,.03);L.upY.value=1;}
      else{L.setPosition?.(cam.x,cam.y,cam.z);L.setOrientation?.(f[0],0,f[2],0,1,0);}
      if(A.pos){const d=Math.hypot(cam.x-A.pos[0],cam.z-A.pos[1]);if(d<1.5)A.walked+=d;if(A.walked>.78){A.walked=0;const soft=A.kind==='arcade'&&Math.abs(cam.x)>2.6&&(cam.z<1||cam.z>4.4);hit(A.dry,t,soft?240:900,soft?.09:.06,soft?.1:.13,soft?'lowpass':'bandpass');if(!soft)hit(A.wet,t,1500,.05,.06);count('pas');}}A.pos=[cam.x,cam.z];
      if(A.crowd&&Math.random()<dt*3)A.crowd.gn.gain.setTargetAtTime(.02+Math.random()*.035,t,.25);if(Math.random()<dt*2)A.crowd?.fl.frequency.setTargetAtTime(430+Math.random()*520,t,.2);}
    function tick(){
      if(A.want&&!A.on)start();if(!A.on)return;const c=A.ctx,t=c.currentTime,cam=soma().camera,open=arcade()?.isOpen?.(),talk=!!G('activeDialogue');
      A.master.gain.setTargetAtTime(document.hidden||open?0:vol()*(talk?.3:G('paused')===true?.18:.75),t,.25);if(open||document.hidden)return;
      const Y=A.pad;if(Y&&!document.hidden){if(Y.next<t)Y.next=t+.1;let q=0;while(Y.next<t+.9&&q++<4){const b=Y.scale||[0,3,5,7,10],k=Y.i++;for(const v of [0,2,4])note(A.wet,Y.next,hz((Y.root||45)+b[(k*2+v)%5]+(v>2?12:0)),2.6,'sine',.05);if(k%2)note(A.wet,Y.next+.5,hz((Y.root||45)+24+b[(k*3)%5]),1.4,Y.wave||'triangle',.018);Y.next+=Y.step||2.2;}}
      const near=A.machines.map(m=>[Math.hypot(m.m.x-cam.x,m.m.z-cam.z),m]).sort((a,b)=>a[0]-b[0]);
      near.forEach(([d,m],i)=>{if(i<7&&d<13){m.p??=panner(m.m.x,1.4,m.m.z);if(m.next<t)m.next=t+.06;let g=0;while(m.next<t+.55&&g++<12)m.next+=pattern(m,m.next);}else if(m.p&&m.next<t){m.p.disconnect();m.p=null;}});
      if(Math.random()<.05){const q=near.filter(([,m])=>m.p);if(q.length)jingle(q[Math.random()*q.length|0][1],t+.05);}}
    function win(x,z){if(!A.on)return;const c=A.ctx,t=c.currentTime+.35,p=panner(x,1.6,z,2.5);[0,4,7,12,7,12,16,19].forEach((n,i)=>note(p,t+i*.09,hz(72+n),.3,'triangle',.22));for(let i=0;i<8;i++)hit(p,t+.7+i*.05,3000+i*600,.12,.12);count('victoire');setTimeout(()=>p.disconnect(),4000);}
    return {enter,leave,frame,tick,win,status:()=>({on:A.on,ctx:A.ctx?.state||null,count:{...A.count},voices:A.machines.filter(m=>m.p).length})};
  })();

  /* ---- dialogues des clients ---- */
  const STYLE=['Une minute, je change. Voilà : même tête, autre humeur.','Le Passage Hikari prête ses portants. Dites-moi si la couleur tient sous les néons.','Bonne idée. On ne vient pas ici pour se ressembler deux jours de suite.'];API.STYLE=STYLE;API.changeLook=changeLook;API.dressed=()=>R.people.map(p=>({id:p.actor,...p.wear}));
  API.wear=(actor,look)=>{const p=R.people.find(q=>q.actor===actor);if(p)dress(p,look);return !!p;};
  API.holds=z=>!!kindOf(z)&&setting()!=='native'&&R.failed!==kindOf(z);
  API.talk=n=>{const c=BY[n?.places79Guest];if(!c)return false;R.talk=n.id;const P=places(),A=arcade(),tip=A?.get?.(c.tip[0]);
    const say=k=>P.dialogue(c.name,[k==='tip'?c.tip[1]:c.lines[k]],[
      ...(k===1?[]:[{label:'Parler de sa tenue',action:()=>setTimeout(()=>{R.talk=n.id;say(1);},0)}]),
      ...(k==='tip'||!tip?[]:[{label:`Demander un conseil — ${tip.title}`,action:()=>setTimeout(()=>{R.talk=n.id;say('tip');},0)}]),
      ...(k==='tip'&&tip?[{label:`Jouer à ${tip.title}`,tone:'borne',action:()=>setTimeout(()=>P.openCabinet(tip.id),0)}]:[]),{label:'Proposer un autre style',action:()=>setTimeout(()=>{restyle(c.id);},0)},{label:'Au revoir'}],c.role,'client de la salle',[{img:'mode-'+c.id,alt:c.name,round:true}]);
    say(0);return true;};
  API.staffTalk=id=>{R.talk=id;};
  API.setQuality=setQuality;API.burst=burst;
  API.opening=()=>!!R.loading; // salle en cours d'ouverture : rien de jouable ne doit avancer derrière l'écran d'attente
  API.status=()=>({installed:R.installed,ready:R.ready,kind:R.kind||null,loading:!!R.loading,quality:setting(),step:LADDER[R.step],gpu:R.gpu,software:R.soft,median:R.median||null,frames:R.shown,people:R.people.map(p=>({id:p.actor,model:p.model.name,clip:p.cur,x:p.x,z:p.z,moving:!!p.moving})),
    screens:R.screens.map(s=>({id:s.id,mode:s.mode,demoFrames:s.demoFrames||0,bad:s.bad})),stats:R.engine?{...R.engine.stats}:null,live:R.engine?.live()||null,sound:sound.status(),errors:R.errors.slice()});
  document.addEventListener('soma:arcade79',e=>{const d=e.detail;if(!active()||!d||d.aborted||!(d.completed||d.newRecord||d.firstClear))return;const cam=soma().camera,x=cam.x+Math.sin(cam.yaw)*1.3,z=cam.z+Math.cos(cam.yaw)*1.3;setTimeout(()=>{burst(x,1.7,z);sound.win(x,z);},250);});
  setInterval(()=>{try{tick();}catch(e){err(e);}},180);idleLoop();
})(typeof window!=='undefined'?window:globalThis);
