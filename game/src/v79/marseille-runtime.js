/* SOMA v79 — Marseille mesurée : branche les relevés publics sur le jeu.
 * Hauteurs : embarquées, lues par toutes les règles existantes (murs, visée, collisions) via `heightReference`.
 * Toits, arbres et photo : fichiers `art/marseille/`, chargés autour du joueur, au plus huit cellules gardées.
 * Sources : IGN LiDAR HD, BD ORTHO, BD TOPO ; DGFiP cadastre (Licence Ouverte 2.0) ; emprises © OpenStreetMap (ODbL).
 * Sans fichier ou en cas d'erreur, le toit plat d'origine reste. Aucun état sauvegardé. */
(function(root){
  'use strict';
  const C=root.__SOMA_MARSEILLE79_CORE__,DIR='art/marseille/',errors=[],err=e=>{const t=String(e?.message||e);if(errors.length<8&&!errors.includes(t))errors.push(t);};
  let rows=new Map(),raw={};try{raw=JSON.parse(document.getElementById('soma-v79-marseille-heights').textContent);rows=C.table(raw);}catch(e){err(e);}
  /* Seules les cellules dont l'empreinte est celle de la source mesurée reçoivent les mesures. */
  const beyond=new Map(),folder=id=>beyond.get(id)||'';
  const real=z=>!!z?.v50Record?.v53Validated&&!z.v50Record.v53Synthetic&&!!z.v52CellId;
  let used=0;const wrap=f=>({...f,heightReference(p,id,z){if(real(z)){const m=C.reference(rows.get(id),p);if(m){used++;return m;}}return f.heightReference(p,id,z);}});
  if(root.__SOMA_FIDELITY59__)root.__SOMA_FIDELITY59__=wrap(root.__SOMA_FIDELITY59__);
  else{let v;Object.defineProperty(root,'__SOMA_FIDELITY59__',{configurable:true,enumerable:true,get:()=>v,set:f=>{v=wrap(f);}});}

  /* Enduits : la palette régionale interprétée suit l'année et l'usage du bâtiment réel ; une donnée OSM n'est jamais remplacée. */
  const M70=root.__SOMA_MATERIAL70_CORE__;if(M70)root.__SOMA_MATERIAL70_CORE__=Object.freeze({...M70,appearance(p,seed){const a=M70.appearance(p,seed),r=rows.get(p?.canonical_id);if(r)a.shutter=C.shutter(r,seed);if(r&&a.wallSource==='interpreted-marseille-palette'){a.wall=C.plaster(r,seed);a.trim=a.wall.map(v=>v*.71);}return a;}});
  const cells=new Map();let clock=0,over=null,far=null,bay=null,manifest=null,asked=false;
  const image=async(name)=>{const r=await fetch(DIR+name);if(!r.ok)throw Error('photo absente : '+name);return createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});};
  /* Le canal de transparence de la photo dit au moteur où est le sable : 255 partout, 127 sur une plage, bord adouci. */
  function sand(im,list){if(!list.length)return im;const w=im.width,h=im.height,cv=()=>new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true}),a=cv(),m=cv();a.drawImage(im,0,0);im.close?.();m.filter='blur(5px)';for(const g of list){const p=new Path2D();for(const r of g){r.forEach(([x,y],i)=>i?p.lineTo(x*w,y*h):p.moveTo(x*w,y*h));p.closePath();}m.lineWidth=w*14/250;m.lineJoin='round';m.strokeStyle='rgba(0,0,0,.45)';m.stroke(p);m.fill(p,'evenodd');}
    const d=a.getImageData(0,0,w,h),k=m.getImageData(0,0,w,h).data;for(let i=3;i<k.length;i+=4)d.data[i]=255-(k[i]>>1);return d;}
  /* Fonds marins : chargés au premier besoin, même quand le moteur de ville est coupé (la nage les lit). */
  let dived=false;const tide=()=>{if(!dived){dived=true;(async()=>{const q=await fetch(DIR+'mer.json.gz');if(!q.ok)throw Error('profondeurs absentes');bay=C.bay(await new Response(q.body.pipeThrough(new DecompressionStream('gzip'))).json());})().catch(err);}return bay;};
  const listing=()=>{if(asked)return;asked=true;fetch(DIR+'manifest.json').then(r=>{if(!r.ok)throw Error('relevés absents');return r.json();}).then(async m=>{if(m.schema!=='soma-v79/marseille-cells/1')throw Error('relevés d’une autre version');manifest=m;const o={...m.overview,image:await image('ensemble.webp')};over=o;
    const q=await fetch(DIR+'horizon.json.gz');if(!q.ok)throw Error('horizon absent');const h=await new Response(q.body.pipeThrough(new DecompressionStream('gzip'))).json();if(h.schema!=='soma-v79/marseille-horizon/1')throw Error('horizon d’une autre version');const s=atob(h.heights),b=new Uint8Array(s.length);for(let i=0;i<b.length;i++)b[i]=s.charCodeAt(i);
    far={...h,heights:Float32Array.from(new Int16Array(b.buffer),v=>v/10),over:{x:h.x,z:h.z,w:(h.cols-1)*h.step,h:(h.rows-1)*h.step},image:await image('horizon.webp')};}).catch(err);};
  async function load(z,c){try{const id=z.v52CellId,r=await fetch(DIR+folder(id)+id+'.m79');if(!r.ok)throw Error('relevé absent : '+id);const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),d=C.decode(b);if(d.cell!==id||d.source!==z.v50Record.contentSHA256)throw Error('relevé d’une autre version : '+id);c.photo=sand(await image(folder(id)+id+'.webp'),C.beaches(z.v50Record));c.data=d;c.state='ready';}catch(e){err(e);c.state='absent';}}
  /* Rend la cellule prête, ou null ; deux chargements à la fois. */
  function get(z){listing();if(!real(z)||!manifest)return null;const id=z.v52CellId;if(!manifest.files[id+'.m79']&&!beyond.get(id))return null;let c=cells.get(id);
    if(!c){if([...cells.values()].filter(q=>q.state==='wait').length>1)return null;cells.set(id,c={state:'wait'});load(z,c);while(cells.size>12){const old=[...cells].filter(([,q])=>q.state!=='wait').sort((a,b)=>a[1].at-b[1].at)[0];if(!old||old[1]===c)break;old[1].photo?.close?.();cells.delete(old[0]);}}
    c.at=++clock;return c.state==='ready'?c:null;}
  const centre=z=>{const b=z.v50Record.boundsL93;return [(b[0]+b[2])/2,(b[1]+b[3])/2];};
  /* Filtre des toits plats natifs, puis maillages mesurés des seuls bâtiments réellement construits par le jeu :
   * un lieu de fiction qui masque un immeuble réel masque donc aussi son toit. */
  function swap(z,c){const hits=new Set(),o=centre(z),features=z.v50Record.featureCollection.features;
    return {skip:C.flatRoofs(features,rows,o[0],o[1],hits),finish(){const look=root.__SOMA_MATERIAL70_CORE__?.appearance||root.__SOMA_ARCH68_CORE__.appearance,h=root.__SOMA_V50_CORE__.stableHash,keep=new Map();for(const f of features){const p=f.properties||{},id=p.canonical_id||f.id;if(hits.has(id)&&!keep.has(id))keep.set(id,{eave:rows.get(id).eave,wall:look(p,h(id)).wall,genoise:C.age(rows.get(id))==='ancien'&&rows.get(id).ridge-rows.get(id).eave>.9});}
      c.kept=keep;c.sample=null;return {roofs:C.roofs(c.data,keep),trees:C.trees(c.data.trees)};}};}
  /* Altitude du toit mesuré, pour marcher ou se poser dessus. */
  function roof(z,x,q){const c=cells.get(z?.v52CellId);if(c?.state!=='ready'||!c.kept)return null;c.sample||=C.sampler(c.data);return c.sample(x,q);}
  /* Cellules hors du centre : leurs hauteurs arrivent avec la cellule. `files` : dossier des toits et de la photo, s'ils existent. */
  function extend(id,text,files){if(text)for(const [k,v] of C.table({schema:'soma-v79/marseille-heights/1',units:'dm',verticalDatum:'NGF-IGN69',rows:text}))if(!rows.has(k))rows.set(k,v);beyond.set(id,files||'');}
  root.__SOMA_MARSEILLE79__={version:'0.79.0',extend,row:id=>rows.get(id)||null,get,swap,roof,overview:z=>root.__SOMA_AUTOUR79__?.window(z)&&root.__SOMA_AUTOUR79__.overview()||over,image,horizon:()=>far,sea:tide,/* x, z : repère commun, en mètres. */depth:(x,z)=>tide()&&C.depth(bay,x,z),openSea:(z,x,q)=>real(z)&&!!tide()&&C.openSea(bay,z.v52GridX*250+x,z.v52GridY*250+q),report:()=>raw.report||null,receipt:()=>raw.receipt||null,
    status:()=>({rows:rows.size,used,manifest:!!manifest,overview:!!over,errors:errors.slice(),cells:[...cells].map(([id,c])=>[id,c.state,c.kept?.size??null])})};
  /* Crédit des sources, dans la pause. */
  const credit=setInterval(()=>{const a=document.querySelector('#pause .actions');if(!a)return;clearInterval(credit);if(document.getElementById('marseille79-credit'))return;const p=document.createElement('p');p.id='marseille79-credit';p.style.cssText='font-size:11px;opacity:.75;max-width:62ch;margin:10px auto 0';p.textContent='Marseille mesurée : IGN LiDAR HD, BD ORTHO, BD TOPO ; DGFiP cadastre (Licence Ouverte 2.0) ; emprises © contributeurs OpenStreetMap (ODbL) ; fonds marins © EMODnet Bathymetry Consortium (CC-BY 4.0), impropres à la navigation. Murs, fenêtres et essences d’arbres interprétés ; enseignes et lieux SÔMA fictifs.';a.after(p);},1000);
})(window);
