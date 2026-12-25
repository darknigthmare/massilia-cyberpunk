/* SOMA v79 — au-delà du centre : cellules réelles voisines, chargées quand on s'en approche.
 * Même extrait OpenStreetMap que le centre, relief IGN RGE ALTI 5 m du même millésime : les raccords sont vérifiés par
 * les propriétaires existants (`v69.register`, `TERRAIN56.v69.attach`), qui refusent toute rupture.
 * Aucune donnée de monde n'est sauvegardée ; une partie enregistrée hors du centre recharge d'abord ses cellules. */
(function(root){
  'use strict';
  const DIR='art/marseille/autour/',NEAR=2,KEEP=3,V=()=>root.__SOMA_V52__,T=()=>root.__SOMA_TERRAIN56__,F=()=>root.__SOMA_FIDELITY59__,soma=()=>root.__SOMA__;
  const errors=[],err=e=>{const t=String(e?.message||e);if(errors.length<8&&!errors.includes(t))errors.push(t);},on=new Map(),busy=new Map();
  let index=null,asked=null,off='',last='';
  const gunzip=async(r)=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
  const listing=()=>asked||=fetch(DIR+'index.json').then(r=>{if(!r.ok)throw Error('cellules voisines absentes');return r.json();}).then(o=>{if(o.schema!=='soma-v79/marseille-around/1')throw Error('cellules voisines d’une autre version');index=new Map(o.cells.map(c=>[c.id,c]));root.__SOMA_AUTOUR79__.info=o;return index;}).catch(e=>{err(e);return null;});
  /* Le relief doit être le modèle 5 m : c'est lui que prolongent les nouvelles cellules. */
  const usable=()=>!!V()?.v69&&!!T()?.v69&&T().grid?.step===5&&!!F();
  async function fetchCell(c){const r=await fetch(DIR+c.id+'.json.gz');if(!r.ok)throw Error('cellule absente : '+c.id);return gunzip(r);}
  function attach(c,d){root.__SOMA_MARSEILLE79__?.extend(c.id,d.heights,c.survey);T().v69.attach(c.id,d.terrain,c.boundsL93);try{if(d.surfaces){F().data.cells[c.id]=d.surfaces;Object.assign(F().data.roadMetadata,d.roadMetadata);}V().v69.register({id:c.id,gridX:c.gridX,gridY:c.gridY,boundsL93:c.boundsL93,title:c.title},d.vector);}catch(e){T().v69.detach([c.id]);throw e;}on.set(c.id,c);root.dispatchEvent(new CustomEvent('soma79:cellule',{detail:{id:c.id}}));}
  async function bring(list){if(!index||!usable())return 0;let n=0;await Promise.all(list.filter(c=>!on.has(c.id)).map(async c=>{if(busy.has(c.id))return busy.get(c.id);const p=(async()=>{try{const d=await fetchCell(c);if(!on.has(c.id)){attach(c,d);n++;}}catch(e){err(e);index.delete(c.id);}finally{busy.delete(c.id);last='';}})();busy.set(c.id,p);return p;}));return n;}
  const around=(x,y,r)=>[...(index?.values()||[])].filter(c=>Math.abs(c.gridX-x)<=r&&Math.abs(c.gridY-y)<=r);
  /* Rien n'est retiré tant qu'une entrée se prépare ou que l'écran d'ouverture attend la reprise : le joueur est encore ailleurs. */
  let entering=0;
  function evict(z){if(entering||document.querySelector('#boot.open'))return;const out=[...on.values()].filter(c=>Math.max(Math.abs(c.gridX-z.v52GridX),Math.abs(c.gridY-z.v52GridY))>KEEP).map(c=>c.id);if(!out.length)return;try{V().v69.remove(out);T().v69.detach(out);for(const id of out){on.delete(id);delete F().data.cells[id];}}catch(e){err(e);}}
  /* Relief IGN 5 m par défaut : tant qu'aucun relief n'a été choisi (cache du propriétaire vide). Un choix du joueur reste maître. */
  const chosen=()=>new Promise(ok=>{try{const r=indexedDB.open('SOMA-MASSILIA-TERRAIN-58',1);r.onupgradeneeded=()=>{r.transaction.abort();};r.onerror=()=>ok(false);r.onsuccess=()=>{const d=r.result;if(!d.objectStoreNames.contains('terrain')){d.close();ok(false);return;}const q=d.transaction('terrain').objectStore('terrain').get('active');q.onsuccess=()=>{d.close();ok(!!q.result);};q.onerror=()=>{d.close();ok(true);};};}catch{ok(false);}});
  const relief=(async()=>{const H=()=>root.__SOMA_TERRAIN75__;if(!await until(()=>H()?.ready,30000)||H().active()||await chosen())return;await H().select('native5m');})().catch(err);
  /* Lointain hors du centre : fenêtre de 13 × 13 cellules, déplacée par pas de trois. null dans le centre, où le relief embarqué suffit. */
  let photo=null,wide=null,wideAsked=false,view=null;
  function window13(z){if(!z?.v52CellId||!usable()||!index)return null;const s=v=>Math.round(v/3)*3,x=s(z.v52GridX),y=s(z.v52GridY);if(Math.max(Math.abs(x),Math.abs(y))<3)return null;
    if(!wideAsked){wideAsked=true;fetch(DIR+'relief.json.gz').then(r=>{if(!r.ok)throw Error('relief étendu absent');return gunzip(r);}).then(o=>{wide=root.__SOMA_MARSEILLE79_CORE__.relief(o);}).catch(err);const o=root.__SOMA_AUTOUR79__.info?.overview;if(o)root.__SOMA_MARSEILLE79__.image('autour/ensemble.webp').then(image=>{photo={...o,image};}).catch(err);}
    if(!wide)return null;const k=x+'/'+y;if(view?.key!==k)view={key:k,...root.__SOMA_MARSEILLE79_CORE__.cut(wide,x,y)};return view;}
  /* Altitude NGF en Lambert-93 : relief embarqué, sinon relief étendu, sinon null. */
  function ground(e,n){const at=(g,i,j)=>i<0||j<0||i>g.cols-1||j>g.rows-1?null:g.heights[Math.round(j)*g.cols+Math.round(i)],g=T()?.grid;let h=g?at(g,(e-g.x0)/g.step,(g.n0-n)/g.step):null;if(h===null&&wide){const o=origin();if(o)h=at(wide,(e-o[0])/wide.step-(wide.gridX*250-125)/wide.step,(o[1]-n)/wide.step-(wide.gridY*250-125)/wide.step);}return Number.isFinite(h)?h:null;}
  const origin=()=>{for(const q of V()?.zones?.().values()||[]){const b=q.v50Record?.boundsL93;if(b)return [(b[0]+b[2])/2-q.v52GridX*250,(b[1]+b[3])/2+q.v52GridY*250];}return null;};
  function tick(){const z=soma()?.zone;if(!z?.v52CellId||!root.__SOMA_V79__?.ready)return;if(!index){listing();return;}if(!usable()){off='relief';return;}off='';const k=z.v52CellId;if(k===last&&!busy.size)return;last=k;
    // une cellule par passage pour ne jamais figer l'image ; les plus proches d'abord
    const want=around(z.v52GridX,z.v52GridY,NEAR).filter(c=>!on.has(c.id)&&!busy.has(c.id)).sort((a,b)=>Math.hypot(a.gridX-z.v52GridX,a.gridY-z.v52GridY)-Math.hypot(b.gridX-z.v52GridX,b.gridY-z.v52GridY));if(want.length&&busy.size<2){last='';bring(want.slice(0,1));}else if(!want.length)evict(z);}
  setInterval(()=>{try{tick();}catch(e){err(e);}},350);
  /* Partie enregistrée hors du centre : ses cellules sont chargées avant la reprise, sinon la sauvegarde serait refusée. */
  const outside=text=>[...new Set([...text.matchAll(/"zone":\s*"geo:(V52-MC-[EW]\d+-[NS]\d+)"/g)].map(m=>m[1]))].filter(id=>!V()?.zones?.().has(id));
  const saved=()=>{let all='';try{for(let i=0;i<localStorage.length;i++)all+=localStorage.getItem(localStorage.key(i))||'';}catch{}return outside(all);};
  /* Fichier de partie importé : même besoin. Rend le texte inchangé, ses cellules chargées. */
  async function imported(text){const ids=outside(text);if(!ids.length||!usable()||!await listing())return text;entering++;try{for(const id of ids){const c=index.get(id);if(c)await bring(around(c.gridX,c.gridY,1));}}finally{setTimeout(()=>{entering--;},0);}return text;}
  let resume=null;async function until(f,ms){const t=performance.now();while(!f()){if(performance.now()-t>ms)return false;await new Promise(r=>setTimeout(r,60));}return true;}
  /* La lecture de la partie attend `restored` : validée trop tôt, une position hors du centre passerait pour illisible. */
  let restored=false;const restore=()=>resume||=(async()=>{if(!await until(()=>V()?.zones?.().size,30000)||!saved().length)return;await relief;if(!await until(usable,20000)||!await listing())return;for(const id of saved()){const c=index.get(id);if(c)await bring(around(c.gridX,c.gridY,1));}})().catch(err).finally(()=>{restored=true;});
  restore();
  document.addEventListener('click',e=>{const b=e.target?.closest?.('#continueGame');if(!b||b.dataset.autour79||!saved().length)return;e.preventDefault();e.stopImmediatePropagation();if(b.disabled)return;b.disabled=true;restore().finally(()=>{b.disabled=false;b.dataset.autour79='1';b.click();delete b.dataset.autour79;});},true);
  /* Prépare une cellule et ses voisines, puis y entre. */
  async function enter(id){await listing();const c=index?.get(id);if(!c)return false;entering++;try{await bring(around(c.gridX,c.gridY,1));if(!on.has(id))return false;return root.__SOMA_V54__.enter(id);}finally{entering--;}}
  root.__SOMA_AUTOUR79__={version:'0.79.0',listing,enter,imported,window:window13,ground,overview:()=>photo,get restored(){return restored;},ready:id=>on.has(id),prepare:async id=>{await listing();const c=index?.get(id);return c?bring(around(c.gridX,c.gridY,1)):0;},status:()=>({known:index?.size??0,attached:[...on.keys()],waiting:busy.size,off,errors:errors.slice()})};
})(window);
