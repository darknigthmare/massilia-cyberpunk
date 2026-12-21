/* SOMA v79 garage: purchase, summon and battery of the 18 bible vehicles, Tram Phocéen and Taxi Azur
 * (decisions 5–8 of docs/specs/v79-ville-affichee/decisions-30-questions.md). Proposition de jeu.
 *
 * Owners. A purchased model is a native pilotable vehicle (createVehicle, native physics of its
 * mapped kind) registered in the existing v45 fleet (__SOMA_V45__.registerVehicle: wear, upgrades,
 * paint, its own existing storage key). Battery drain and the empty-battery rule run inside the
 * native mechanics chain (integrateVehicle wrapper, like v23/v44/v45). Ownership, battery and parking place live in one bounded
 * record of the native save, state.flags.garage79, next to the credits that paid for them: a new
 * continuity therefore owns nothing, whatever the v45 key still holds. Fast travel uses
 * __SOMA_V54__.enter and the v52 visit counters (state().cells[id].visits). Summons, countdowns and
 * the HUD are ephemeral. No storage key, no save domain.
 *
 * Real Marseille has no native garage zone (zone.type is 'geo'): garage-concessions are fictional
 * services placed where the OSM extract records a motor trade (shop=car_repair, car, motorcycle…,
 * amenity=car_rental), without using the name of the real business. Tram stops stand on the real
 * tram platforms of the extract (public_transport=platform, tram=yes, named). */
(function(root){
  'use strict';
  const VERSION='0.79.0',FLAG='garage79',ART='art/illustrations/';

  /* ---------------- Player-visible strings (one table: an English table will follow) ---------------- */
  const T={
    fiction:'Fiction 2197 : service de jeu, sans lien avec le commerce réel relevé à cet endroit.',
    garageName:'Garage-concession Azur',
    garageLabel:'Garage-concession Azur (fiction) — achat, recharge',
    garageMeta:'Concession · recharge',
    garageIntro:n=>`Concession des modèles de la bible : ${n} modèles pilotables, livrés sur la voie la plus proche. Recharge payante des véhicules garés ici.`,
    garageReal:id=>`Emplacement : un commerce automobile est relevé ici par OpenStreetMap (${id}). Le garage, lui, est une fiction.`,
    garageCyber:'Dépôt simulé de Néo-Massilia : le terminal de flotte natif (révision, peinture, améliorations) reste disponible.',
    nativeTerminal:'Terminal de flotte (révision, peinture, améliorations)',
    concession:'Concession — acheter un véhicule',
    recharge:(name,cost)=>`Recharger ${name} · ${cost} CR`,
    rechargeDone:(name,cost)=>`${name} rechargé à 100 % · −${cost} CR`,
    rechargeFull:'Batterie déjà pleine.',
    rechargeAway:'Ce véhicule n’est pas garé ici : amenez-le au garage ou demandez un dépannage depuis le menu Pause.',
    rescue:(name,cost)=>`Dépannage ${name} · ${cost} CR`,
    rescueDone:(name,cost)=>`Dépannage effectué : ${name} rechargé à 100 % · −${cost} CR`,
    close:'Fermer',back:'Retour',next:'Suite',
    tone:{sale:'vente',energy:'énergie',fleet:'flotte',buy:'achat',tram:'tram'},
    owned:'possédé',
    saleLine:(v,price)=>`${v.name} · ${v.type} · ${price} CR`,
    modelMeta:v=>`${v.brand} · ${v.type}`,
    modelStats:v=>`Bible : ${v.speed} km/h · ${v.seats} place(s) · intégrité ${v.integrity} · autonomie ${v.autonomy} min · ${v.special}.`,
    modelNative:label=>`En jeu : ${label}, physique native de ce type. Autonomie simulée : la batterie ne baisse qu’en roulant.`,
    modelDepot:{water:'Livraison sur un plan d’eau navigable : ce modèle attend au dépôt jusqu’à votre appel depuis un quai desservi.',
      air:'Livraison sur une aire d’atterrissage : ce modèle attend au dépôt jusqu’à votre appel depuis une aire.'},
    buy:price=>`Acheter · ${price} CR`,
    bought:(name,price)=>`${name} acheté · −${price} CR · enregistré dans la flotte`,
    boughtDepot:(name,price)=>`${name} acheté · −${price} CR · au dépôt : appelez-le depuis le menu Pause`,
    notForSale:'Ce modèle n’est pas en vente.',
    alreadyOwned:'Vous possédez déjà ce modèle.',
    notAtGarage:'Aucun garage-concession à portée.',
    noCredits:price=>`Crédits insuffisants (${price} CR).`,
    onFoot:'Descendez du véhicule d’abord.',
    notLoaded:'Partie non chargée.',
    hudBattery:(name,pct)=>`BATTERIE ${pct} % · ${name}`,
    hudLimp:'MODE DÉGRADÉ',hudEmpty:'BATTERIE VIDE',
    lowBattery:(name,pct)=>`${name} : batterie à ${pct} %. Recharge au garage-concession.`,
    limp:name=>`${name} : batterie vide. Mode dégradé — vitesse réduite jusqu’à la fin de la mission.`,
    empty:name=>`${name} : batterie vide, véhicule immobilisé. Dépannage depuis le menu Pause ou recharge au garage.`,
    pauseButton:'Garage et transports',
    panelTitle:'Garage et transports',
    panelFleet:'Flotte de la bible',panelTaxi:'Taxi Azur',panelTram:'Tram Phocéen',panelGarages:'Garages-concessions',
    panelNone:'Aucun véhicule de la bible. Les garages-concessions en vendent ; « Tracer » en indique un.',
    panelBattery:pct=>`batterie ${pct} %`,
    panelWhere:{here:'garé dans cette zone',away:label=>`garé : ${label}`,depot:'au dépôt',driving:'en cours de conduite',coming:s=>`en approche · ${s} s`},
    summon:'Appeler',summonCancel:'Annuler l’appel',
    summonStart:(name,s)=>`${name} appelé · arrivée dans ${s} s`,
    summonArrived:(name,m)=>`${name} est arrivé : garé à ${m} m, sur la voie libre la plus proche.`,
    summonCancelled:name=>`Appel de ${name} annulé.`,
    summonWaiting:(name,why)=>`${name} attend : ${why}`,
    summonDropped:(name,why)=>`Appel de ${name} abandonné : ${why}`,
    refuse:{busy:'Une opération est déjà en cours.',dead:'Impossible dans cet état.',driving:'Impossible en conduisant.',
      combat:'Refusé : combat en cours.',alert:'Refusé : alerte de police en cours.',critical:'Refusé : une étape de mission en cours ne peut pas être quittée.',
      interior:'Refusé : aucun accès véhicule depuis un intérieur.',
      noSpot:{road:'Aucune voie carrossable libre à proximité.',water:'Aucun plan d’eau navigable ici.',air:'Aucune aire d’atterrissage libre ici.'},
      pending:'Un véhicule est déjà en approche.',emptyBattery:'Batterie vide : demandez un dépannage.',near:'Ce véhicule est déjà à côté de vous.',
      notOwned:'Vous ne possédez pas ce véhicule.',onlyReal:'Service disponible dans Marseille réelle seulement.',unknownCell:'Destination inconnue.',
      sameCell:'Vous êtes déjà dans ce secteur.',notVisited:'Destination jamais visitée : le voyage rapide ne dessert que les cellules déjà parcourues.',
      noStop:'Aucun arrêt de tram dans ce secteur.',failed:'Le trajet n’a pas pu être effectué. Rien n’a été débité.'},
    taxiIntro:(base,per)=>`Appel depuis le menu Pause : course immédiate vers une cellule déjà visitée. ${base} CR de prise en charge + ${per} CR par cellule.`,
    taxiGo:(label,price)=>`${label} · ${price} CR`,
    taxiDone:(label,price)=>`Taxi Azur · ${label} · −${price} CR`,
    taxiNone:'Aucune autre cellule visitée pour l’instant.',
    tramLabel:name=>`Tram Phocéen — arrêt ${name}`,
    tramMeta:'Tram Phocéen · ligne fixe',
    tramIntro:(name,price)=>`Arrêt ${name}. Ticket ${price} CR, trajet immédiat vers un arrêt d’une cellule déjà visitée.`,
    tramSource:id=>`Quai réel du tramway relevé par OpenStreetMap (${id}). Le Tram Phocéen et son tarif sont une fiction.`,
    tramGo:(name,price)=>`${name} · ${price} CR`,
    tramDone:(name,price)=>`Tram Phocéen · arrêt ${name} · −${price} CR`,
    tramNone:'Aucun autre arrêt dans une cellule déjà visitée.',
    tramPanel:(n,total)=>`${n} arrêt(s) desservi(s) sur ${total} : montez depuis un arrêt (E).`,
    trace:'Tracer',traced:label=>`Itinéraire tracé : ${label}`,traceFailed:'Itinéraire indisponible.',
    garageRow:(label,n)=>`${label} · ${n} cellule(s)`,
    cellLabel:id=>`Cellule ${id.replace('V52-MC-','')}`,
    codexLabel:'Garage et transports',codexSmall:'Achat, appel, batterie, tram, taxi',
    codexTitle:'Garage, flotte et transports',
    codexIntro:'Proposition de jeu. Les modèles pilotables de la bible s’achètent dans un garage-concession, rejoignent la flotte native (révision, peinture, améliorations) et se garent là où vous les laissez.',
    codexRules:['Achat : un exemplaire par modèle, crédits débités une seule fois, prix de la bible ajusté par la réputation du district.',
      'Appel : depuis le menu Pause, arrivée après un délai sur une voie libre ; refusé en combat, sous alerte de police, en conduisant ou depuis un intérieur.',
      'Autonomie : minutes de la bible, consommées seulement en roulant. À 0 %, le véhicule s’immobilise ; pendant une mission, un contrat ou une opération, il passe en mode dégradé au lieu de s’arrêter.',
      'Recharge : payante au garage-concession pour les véhicules garés sur place ; dépannage à distance plus cher.',
      'Tram Phocéen : arrêts sur les quais réels du tramway ; Taxi Azur : appel depuis le menu Pause. Trajets immédiats, payants, vers des cellules déjà visitées seulement.'],
    codexNotSold:'Hors vente : Taxi Azur et Tram Phocéen (services), Nautile et Gabian Cargo (non pilotables dans cette édition).',
    codexCounts:(g,s)=>`${g} garage(s)-concession(s) et ${s} arrêt(s) de tram dans les cellules installées. Garages : emplacements de commerces automobiles relevés par OpenStreetMap, noms réels non repris ; le service est une fiction.`,
    codexDomain:{water:'livraison sur plan d’eau',air:'livraison sur aire d’atterrissage',road:'livraison sur voirie'}
  };

  const CONFIG=Object.freeze({
    priceFactor:1,            // bible prices
    lowBattery:15,            // % warning
    moveThreshold:.5,         // m/s under which the battery does not drain
    limpFactor:.25,limpMin:2.5,
    rechargePerMinute:1.2,rechargeMin:5,rescueFactor:3,
    garageRange:14,deliveryMin:4,deliveryMax:60,
    summonSame:8,summonBase:15,summonPerCell:3,summonMax:45,summonMin:6,summonMaxR:160,summonNear:12,summonWait:60,
    taxiBase:25,taxiPerCell:8,tramTicket:12,
    combatRadius:25,hurtMemory:6,
    maxOwned:15,page:5
  });
  const GARAGE_SHOPS=Object.freeze(['car_repair','car','car_parts','motorcycle','motorcycle_repair']);
  const WATER_KINDS=Object.freeze(['boat','tug','ferry']);
  const AIR_KINDS=Object.freeze(['airTaxi','airSedan','airVan','airBus','policeVTOL']);

  /* ---------------- Pure helpers (exported for tests) ---------------- */
  const finite=Number.isFinite;
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function domainOf(kind){return WATER_KINDS.includes(kind)?'water':AIR_KINDS.includes(kind)?'air':'road';}
  // Sold: pilotable (native kind) and priced. Taxi Azur (price 0) is a service, not a product.
  function saleList(catalog){return (catalog||[]).filter(v=>v&&v.kind&&v.price>0&&v.autonomy>0);}
  function priceFor(base,shift=0){return Math.max(1,Math.round(base*CONFIG.priceFactor*(1+(finite(shift)?shift:0))));}
  function fresh(){return {v:1,owned:{},trips:{tram:0,taxi:0}};}
  function normalize(raw,slugs){
    const out=fresh();if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
    const known=slugs?new Set(slugs):null;
    if(raw.owned&&typeof raw.owned==='object'&&!Array.isArray(raw.owned))for(const [slug,o] of Object.entries(raw.owned)){
      if(Object.keys(out.owned).length>=CONFIG.maxOwned)break;
      if(!/^[a-z0-9-]{1,40}$/.test(slug)||(known&&!known.has(slug))||!o||typeof o!=='object')continue;
      const zone=typeof o.zone==='string'&&o.zone.length<=80?o.zone:null;
      out.owned[slug]={battery:finite(o.battery)?clamp(o.battery,0,100):100,zone,
        x:zone&&finite(o.x)?o.x:0,z:zone&&finite(o.z)?o.z:0,heading:zone&&finite(o.heading)?o.heading:0,
        vin:typeof o.vin==='string'&&/^[A-Z0-9-]{4,24}$/.test(o.vin)?o.vin:null};
    }
    for(const k of ['tram','taxi']){const n=raw.trips?.[k];out.trips[k]=finite(n)?clamp(Math.floor(n),0,1e6):0;}
    return out;
  }
  // Battery in %, autonomy in minutes of driving (bible value).
  function drain(battery,autonomy,seconds){
    if(!(autonomy>0)||!(seconds>0))return clamp(battery,0,100);
    return clamp(battery-seconds/(autonomy*60)*100,0,100);
  }
  function batteryMode(battery,mission){return battery>CONFIG.lowBattery?'ok':battery>0?'low':mission?'limp':'stopped';}
  function limpCap(maxSpeed){return Math.max(CONFIG.limpMin,(finite(maxSpeed)?maxSpeed:10)*CONFIG.limpFactor);}
  function rechargeCost(battery,autonomy,shift=0,remote=false){
    const missing=clamp(100-battery,0,100);if(missing<=0)return 0;
    const base=Math.max(CONFIG.rechargeMin,Math.round(missing/100*autonomy*CONFIG.rechargePerMinute));
    return Math.max(1,Math.round(base*(remote?CONFIG.rescueFactor:1)*(1+(finite(shift)?shift:0))));
  }
  function cellDistance(a,b){return a&&b&&finite(a.x)&&finite(a.y)&&finite(b.x)&&finite(b.y)?Math.abs(a.x-b.x)+Math.abs(a.y-b.y):null;}
  function taxiFare(from,to){const d=cellDistance(from,to);return d==null?null:CONFIG.taxiBase+CONFIG.taxiPerCell*d;}
  function summonDelay(sameZone,cells){return sameZone?CONFIG.summonSame:Math.min(CONFIG.summonMax,CONFIG.summonBase+CONFIG.summonPerCell*(finite(cells)?cells:5));}
  // Shared refusals of both services; the order is the order of the player's obstacles.
  function commonRefusal(c){
    const R_=T.refuse;
    if(c.busy)return R_.busy;if(!c.alive)return R_.dead;if(c.driving)return R_.driving;
    if(c.alert)return R_.alert;if(c.combat)return R_.combat;return '';
  }
  function travelRefusal(c){
    const R_=T.refuse,base=commonRefusal(c);if(base)return base;
    if(c.critical)return R_.critical;if(!c.real)return R_.onlyReal;if(!c.known)return R_.unknownCell;
    if(c.same)return R_.sameCell;if(!c.visited)return R_.notVisited;
    if(!(c.credits>=c.price))return T.noCredits(c.price);return '';
  }
  function summonRefusal(c){
    const R_=T.refuse;if(!c.owned)return R_.notOwned;
    const base=commonRefusal(c);if(base)return base;
    if(c.pending)return R_.pending;if(c.interior)return R_.interior;if(c.near)return R_.near;
    if(!(c.battery>0))return R_.emptyBattery;if(!c.spot)return R_.noSpot[c.domain]||R_.noSpot.road;return '';
  }
  function flat(coords,out=[]){if(!Array.isArray(coords))return out;if(finite(coords[0])&&finite(coords[1])){out.push(coords);return out;}for(const c of coords)flat(c,out);return out;}
  function centroid(feature){
    const pts=flat(feature?.properties?.['soma:metricGeometry']?.coordinates);if(!pts.length)return null;
    let x=0,y=0;for(const p of pts){x+=p[0];y+=p[1];}return [x/pts.length,y/pts.length];
  }
  function inside(bounds,p){return Array.isArray(bounds)&&p&&p[0]>=bounds[0]&&p[0]<bounds[2]&&p[1]>=bounds[1]&&p[1]<bounds[3];}
  function entries(records){return records instanceof Map?[...records.entries()]:Object.entries(records||{});}
  /* Tram stops: one per named real tram platform, attached to the cell that holds its centroid.
   * A feature repeated in the neighbouring cell's extract is kept once. */
  function tramStops(records){
    const by=new Map();
    for(const [cell,r] of entries(records).sort((a,b)=>a[0]<b[0]?-1:1))for(const f of r?.featureCollection?.features||[]){
      const p=f.properties||{};if(p.tram!=='yes'||p.public_transport!=='platform'||typeof p.name!=='string'||!p.name.trim())continue;
      const c=centroid(f);if(!c||!inside(r.boundsL93,c))continue;
      const name=p.name.trim(),id=String(p.canonical_id||''),old=by.get(name);
      if(!old||id<old.source)by.set(name,{id:'tram-'+id.replace(/[^a-z0-9]+/gi,'-'),name,cell,source:id,metric:c});
    }
    return [...by.values()].sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  }
  /* Garage-concessions: at most one per cell, at a motor trade recorded by the extract. The real
   * business name is deliberately not kept. */
  function garagePoints(records){
    const out=[];
    for(const [cell,r] of entries(records).sort((a,b)=>a[0]<b[0]?-1:1)){
      let best=null;
      for(const f of r?.featureCollection?.features||[]){
        const p=f.properties||{};if(!GARAGE_SHOPS.includes(p.shop)&&p.amenity!=='car_rental')continue;
        const c=centroid(f);if(!c||!inside(r.boundsL93,c))continue;
        const id=String(p.canonical_id||'');if(!best||id<best.source)best={id:'garage-'+cell,cell,source:id,metric:c,trade:p.shop||p.amenity};
      }
      if(best)out.push(best);
    }
    return out;
  }
  function pageOf(list,page){const n=Math.max(1,Math.ceil(list.length/CONFIG.page)),p=clamp(Math.floor(page)||0,0,n-1);
    return {items:list.slice(p*CONFIG.page,(p+1)*CONFIG.page),page:p,pages:n};}

  /* ---------------- Runtime over the live owners ---------------- */
  const R={installed:{},errors:[],stateRef:null,summon:null,busy:false,hurtAt:-1e9,lastHealth:null,lastDriving:null,warned:{},
    stops:null,garages:null,points:[],lastTick:0,dirty:false,mode:null,physics:0,settled:0};
  const HOOKS={critical:[],mission:[],blockers:[]};
  function err(e){if(R.errors.length<12)R.errors.push(String(e?.message||e));}
  function g(name){try{return (0,eval)(name);}catch{return undefined;}}
  function soma(){return root.__SOMA__;}
  function S(){return soma()?.state||null;}
  function persist(){try{g('save')?.();}catch(e){err(e);}}
  function say(t,sec=3){try{(root.announce||g('announce'))?.(t,sec);}catch{}}
  function isPaused(){try{return !!g('paused');}catch{return false;}}
  function catalog(){return root.__SOMA_ARSENAL79__?.BIBLE_VEHICLES||[];}
  function defOf(slug){return catalog().find(v=>v.slug===slug)||null;}
  function rec(){const s=S();return normalize(s?.flags?.[FLAG],catalog().length?catalog().map(v=>v.slug):null);}
  function write(r){const s=S();if(!s)return;s.flags??={};s.flags[FLAG]=r;}
  function mutate(fn){const r=rec();fn(r);write(r);return r;}
  function v45(){return root.__SOMA_V45__;}
  function fleet(){try{return v45()?.state?.()?.fleet||null;}catch{return null;}}
  function v52(){return root.__SOMA_V52__;}
  function records(){try{return v52()?.records?.()||null;}catch{return null;}}
  function isReal(z=soma()?.zone){return !!z?.v52District;}
  function cellOf(zoneId){return typeof zoneId==='string'&&zoneId.startsWith('geo:')?zoneId.slice(4):null;}
  function gridOf(cell){return records()?.get?.(cell)?.grid||null;}
  function visited(cell){try{return (v52()?.state?.()?.cells?.[cell]?.visits||0)>0;}catch{return false;}}
  function zoneLabel(zoneId){
    const cell=cellOf(zoneId);
    try{const z=cell?v52()?.zones?.().get(cell):soma()?.world?.zones?.[zoneId];
      if(z?.title)return String(z.title).replace(/^Marseille · /,'');}catch{}
    return cell?T.cellLabel(cell):String(zoneId||'');
  }
  function shift(){try{const F=root.__SOMA_FACTIONS79__,d=soma()?.zone?.district;return F?.priceShift?.(F.standing(d).value)||0;}catch{return 0;}}
  function serviceRefusal(){try{const F=root.__SOMA_FACTIONS79__,d=soma()?.zone?.district;return F?.serviceRefusal?.(d,F.standing(d).value)||'';}catch{return '';}}
  function credits(){const s=S();return finite(s?.credits)?s.credits:0;}
  function pay(n){const s=S();if(!s||!finite(s.credits)||s.credits<n)return false;s.credits-=n;return true;}

  // ---- situation ----
  function inCombat(){
    const z=soma()?.zone,cam=soma()?.camera;if(!z||!cam)return false;
    if(performance.now()/1000-R.hurtAt<CONFIG.hurtMemory)return true;
    return (z.robots||[]).some(r=>r&&r.health>0&&r.hostile&&Math.hypot(r.x-cam.x,r.z-cam.z)<CONFIG.combatRadius);
  }
  function inAlert(){const s=S();return (Number(s?.police?.level)||0)>0||!!v45()?.state?.()?.pursuit?.active;}
  function anyHook(list){for(const fn of list)try{const r=fn();if(r)return r;}catch(e){err(e);}return null;}
  // A step that cannot be left: timed run, accepted timed call, or a hook of another extension.
  function critical(){
    try{const V=v45()?.state?.();if(V?.raceActive)return true;
      if(Object.values(V?.calls||{}).some(c=>c?.status==='active'))return true;}catch(e){err(e);}
    return !!anyHook(HOOKS.critical);
  }
  // A mission, contract or operation is running: an empty battery limps instead of stopping.
  function missionActive(){
    const s=S();
    try{if(Object.values(s?.contracts||{}).some(c=>c?.status==='active'))return true;
      const V=v45()?.state?.();if(V?.raceActive)return true;
      if(Object.values(V?.operations||{}).some(o=>o?.status==='active'||o?.status==='return'))return true;
      if(Object.values(V?.calls||{}).some(c=>c?.status==='active'))return true;}catch(e){err(e);}
    return !!anyHook(HOOKS.mission);
  }
  function situation(){
    const s=S();
    return {busy:R.busy,alive:(s?.health||0)>0&&!s?.recovery?.pending,driving:!!s?.driving,combat:inCombat(),alert:inAlert()};
  }

  // ---- places computed from the installed cells ----
  function stops(){if(!R.stops){const r=records();if(!r)return [];try{R.stops=tramStops(r);}catch(e){err(e);R.stops=[];}}return R.stops;}
  function garages(){if(!R.garages){const r=records();if(!r)return [];try{R.garages=garagePoints(r);}catch(e){err(e);R.garages=[];}}return R.garages;}
  function free(z,x,zz,r=.6){const b=soma()?.blockedIn;if(typeof b==='function')return !b(z.id,x,zz,r);const f=g('blocked');return typeof f==='function'?!f(z,x,zz,r):true;}
  function localPoint(z,metric){
    try{const q=z.v50Projector?.toLocal?.(metric);if(!q||!finite(q[0])||!finite(q[1]))return null;
      const half=(z.w||250)/2-3,x=clamp(q[0],-half,half),zz=clamp(q[1],-half,half);
      if(free(z,x,zz))return {x,z:zz};
      for(let r=1.5;r<=18;r+=1.5)for(let k=0;k<12;k++){const a=k/12*Math.PI*2,px=x+Math.sin(a)*r,pz=zz+Math.cos(a)*r;
        if(Math.abs(px)<half&&Math.abs(pz)<half&&free(z,px,pz))return {x:px,z:pz};}
    }catch(e){err(e);}
    return null;
  }
  function wantedPoints(z){
    const out=[],cell=z.v52CellId;if(!cell||!z.v50Projector)return out;
    for(const gp of garages()){if(gp.cell!==cell)continue;const p=localPoint(z,gp.metric);
      if(p)out.push({id:'garage79-'+gp.id,type:'garage79Point',garageId:gp.id,x:p.x,z:p.z,label:T.garageLabel});}
    for(const st of stops()){if(st.cell!==cell)continue;const p=localPoint(z,st.metric);
      if(p)out.push({id:'garage79-'+st.id,type:'garage79Tram',stopId:st.id,x:p.x,z:p.z,label:T.tramLabel(st.name)});}
    return out;
  }
  function syncPoints(){
    const z=soma()?.zone;if(!z?.interactables)return;
    if(R.pointsZone===z&&R.points.every(p=>z.interactables.some(o=>o.id===p.id)))return;
    const want=isReal(z)?wantedPoints(z):[],ids=new Set(want.map(o=>o.id));
    z.interactables=z.interactables.filter(o=>!/^garage79/.test(o.type||'')||ids.has(o.id));
    for(const o of want){const old=z.interactables.find(x=>x.id===o.id);if(old)Object.assign(old,o);else z.interactables.push(o);}
    R.points=want;R.pointsZone=z;
  }
  function distTo(p){const c=soma()?.camera;return p&&c?Math.hypot(p.x-c.x,p.z-c.z):Infinity;}
  function garageHere(){
    const z=soma()?.zone;if(!z)return null;
    if(z.type==='garage')return {id:'native-'+z.id,native:true};
    const p=R.points.filter(o=>o.type==='garage79Point'&&distTo(o)<=CONFIG.garageRange).sort((a,b)=>distTo(a)-distTo(b))[0];
    return p?{id:p.garageId,native:false,point:p,source:garages().find(x=>x.id===p.garageId)?.source||''}:null;
  }

  // ---- native vehicles ----
  function instance(slug,z=soma()?.zone){return (z?.vehicles||[]).find(v=>v.garage79===slug)||null;}
  function drivenSlug(){const s=S(),z=soma()?.zone;if(!s?.driving)return null;return (z?.vehicles||[]).find(v=>v.id===s.driving)?.garage79||null;}
  function candidate(z,def,p){
    const make=g('createVehicle');if(typeof make!=='function')return null;
    const v=make(z,{id:'garage79-'+def.slug,x:p.x,z:p.z,heading:p.heading||0,kind:def.kind,pilotable:true,ai:false,parked:true,targetSpeed:0,
      ...(p.y!==undefined?{y:p.y}:{})});
    // createVehicle draws an identity from the native model pool: the purchased model is this one.
    v.brand=def.brand;v.model=def.name;v.displayName=def.brand+' '+def.name;v.garage79=def.slug;v.police=false;
    return v;
  }
  function blockedAt(v,z,x,zz,heading){const f=g('vehicleBlockedAt');try{return typeof f==='function'?!!f(v,x,zz,heading,v.id,z):false;}catch(e){err(e);return true;}}
  /* A free place for this model near a point: road shoulder (native parking lateral), water route
   * point or landing pad, never inside the zone margin. */
  function findSpot(z,def,near,minR,maxR){
    if(!z||!def)return null;
    const domain=domainOf(def.kind),spec=g('VEHICLE_SPECS')?.[def.kind]||{width:1.8},heading=g('routeHeading'),half=Math.min(z.w||60,z.h||z.w||60)/2-2,out=[];
    const push=(x,zz,h,y)=>{const d=Math.hypot(x-near.x,zz-near.z);if(d>=minR&&d<=maxR&&Math.abs(x)<half&&Math.abs(zz)<half)out.push({x,z:zz,heading:h,d,y});};
    try{
      if(domain==='road'){
        const seg=g('segmentPoint'),allows=g('roadAllowsKind');
        for(const road of z.roads||[]){
          if(typeof allows==='function'&&!allows(road,def.kind))continue;
          if(Math.hypot(road.x-near.x,road.z-near.z)>maxR+(road.length||0)/2)continue;
          const route=(z.vehicleRoutes||[]).find(r=>r.roadId===road.id);if(!route||typeof seg!=='function')continue;
          const h=typeof heading==='function'?heading(route,0):road.angle||0,lat=road.width/2-spec.width*.62;
          for(const ratio of [-.34,-.17,0,.17,.34])for(const side of [lat,-lat]){const p=seg(road,road.length*ratio,side);push(p.x,p.z,h);}
        }
      }else if(domain==='water'){
        for(const route of z.waterRoutes||[])route.points?.forEach((p,i)=>push(p.x,p.z,typeof heading==='function'?heading(route,i):0));
      }else for(const pad of z.landingPads||[])push(pad.x,pad.z,pad.heading||0,pad.y);
    }catch(e){err(e);}
    out.sort((a,b)=>a.d-b.d);
    const probe=candidate(z,def,{x:0,z:0});if(!probe)return null;
    for(const p of out.slice(0,80)){if(p.y!==undefined)probe.y=p.y;if(!blockedAt(probe,z,p.x,p.z,p.heading))return p;}
    return null;
  }
  function applyFleetRecord(v,vin){
    const r=fleet()?.vehicles?.[vin];if(!r)return false;
    v.v45Vin=vin;v.v45Upgrades={...(r.upgrades||{})};
    if(Array.isArray(r.paint))v.paint=r.paint;if(Array.isArray(r.secondary))v.secondary=r.secondary;if(Array.isArray(r.trim))v.trim=r.trim;
    const body=finite(r.components?.body)?r.components.body:100;v.condition=Math.min(finite(v.condition)?v.condition:100,clamp(body,0,100));
    if(v.condition<=0)v.disabled=true;
    return true;
  }
  // Puts the owned model in the current zone. register=true goes through the v45 owner (purchase,
  // lost record); otherwise the existing fleet record is applied without changing the active vehicle.
  function spawn(slug,p,register){
    const z=soma()?.zone,def=defOf(slug);if(!z||!def)return null;
    z.vehicles??=[];z.vehicles=z.vehicles.filter(v=>v.garage79!==slug);
    const v=candidate(z,def,p);if(!v)return null;
    const o=rec().owned[slug];if(o?.vin)v.v45Vin=o.vin;
    z.vehicles.push(v);
    let vin=o?.vin||null;
    if(register||!vin||!applyFleetRecord(v,vin)){
      try{const r=v45()?.registerVehicle?.(v);if(r){vin=r.vin;r.garage79=slug;v45().save?.();}}catch(e){err(e);}
    }
    mutate(r=>{const q=r.owned[slug];if(q){q.zone=z.id;q.x=v.x;q.z=v.z;q.heading=v.heading||0;q.vin=vin||q.vin;}});
    return v;
  }
  function purgeElsewhere(slug){
    const cur=soma()?.zone,seen=new Set();
    const sweep=z=>{if(!z||z===cur||seen.has(z)||!Array.isArray(z.vehicles))return;seen.add(z);z.vehicles=z.vehicles.filter(v=>v.garage79!==slug);};
    try{for(const z of Object.values(soma()?.world?.zones||{}))sweep(z);}catch(e){err(e);}
    try{for(const z of v52()?.zones?.().values()||[])sweep(z);}catch(e){err(e);}
  }
  function syncVehicles(){
    const s=S(),z=soma()?.zone;if(!s||!z||!Array.isArray(z.vehicles))return;
    const r=rec();let changed=false,save=false;
    for(const v of z.vehicles.slice())if(v.garage79&&!r.owned[v.garage79]&&s.driving!==v.id)z.vehicles=z.vehicles.filter(q=>q!==v); // other continuity
    for(const [slug,o] of Object.entries(r.owned)){
      const v=instance(slug,z);
      if(v){
        if(s.driving===v.id){if(o.zone!==z.id){o.zone=z.id;save=true;}o.x=v.x;o.z=v.z;o.heading=v.heading||0;changed=true;}
        else if(o.zone!==z.id){z.vehicles=z.vehicles.filter(q=>q!==v);}
        else if(Math.hypot(v.x-o.x,v.z-o.z)>.5){o.x=v.x;o.z=v.z;o.heading=v.heading||0;changed=true;R.dirty=true;}
      }else if(o.zone===z.id&&R.summon?.slug!==slug){
        write(r);changed=false;
        const def=defOf(slug),p={x:o.x,z:o.z,heading:o.heading},probe=def&&candidate(z,def,p);
        const place=probe&&!blockedAt(probe,z,p.x,p.z,p.heading)?p:findSpot(z,def,p,0,40);
        if(place)spawn(slug,place,false);
        Object.assign(r,rec());
      }
    }
    if(changed)write(r);
    const driven=drivenSlug();
    if(R.lastDriving&&!driven){save=true;}
    R.lastDriving=driven;
    if(save||(R.dirty&&!driven)){R.dirty=false;persist();}
  }
  /* A fleet record tagged by this extension but not owned in the loaded continuity is removed from
   * the fleet list (the v45 key outlives a new game); untagged native records are never touched.
   * Only once the continuity is really in play: the state seen behind the boot menu is not the save. */
  function inPlay(){
    const boot=document.getElementById('boot');
    const open=!!boot&&getComputedStyle(boot).display!=='none'&&!boot.classList.contains('hidden');
    return !!soma()?.zone&&!open&&!isPaused();
  }
  function pruneFleet(){
    const f=fleet();if(!f?.vehicles)return;const r=rec();let n=0;
    for(const [vin,q] of Object.entries(f.vehicles))if(q&&typeof q.garage79==='string'&&!r.owned[q.garage79]){delete f.vehicles[vin];if(f.activeVin===vin)f.activeVin=null;n++;}
    if(n)try{v45().save?.();}catch(e){err(e);}
  }

  // ---- purchase ----
  function quote(slug){const def=defOf(slug);return def?priceFor(def.price,shift()):null;}
  function buy(slug){
    const s=S(),def=defOf(slug);if(!s)return {ok:false,reason:T.notLoaded};
    if(!def||!saleList([def]).length)return {ok:false,reason:T.notForSale};
    if(s.driving)return {ok:false,reason:T.onFoot};
    const where=garageHere();if(!where)return {ok:false,reason:T.notAtGarage};
    const no=serviceRefusal();if(no)return {ok:false,reason:no};
    const r=rec();if(r.owned[slug])return {ok:false,reason:T.alreadyOwned};
    const price=quote(slug);if(credits()<price)return {ok:false,reason:T.noCredits(price)};
    const z=soma().zone,cam=soma().camera,place=findSpot(z,def,cam,CONFIG.deliveryMin,CONFIG.deliveryMax);
    if(!pay(price))return {ok:false,reason:T.noCredits(price)};
    mutate(q=>{q.owned[slug]={battery:100,zone:null,x:0,z:0,heading:0,vin:null};});
    let v=null;if(place)v=spawn(slug,place,true);
    persist();
    say(v?T.bought(def.name,price):T.boughtDepot(def.name,price),4);
    return {ok:true,price,delivered:!!v,vin:rec().owned[slug]?.vin||null,vehicleId:v?.id||null};
  }

  // ---- battery ----
  function recharge(slug,remote=false){
    const s=S(),def=defOf(slug),r=rec(),o=r.owned[slug];if(!s||!def||!o)return {ok:false,reason:T.refuse.notOwned};
    if(o.battery>=100)return {ok:false,reason:T.rechargeFull};
    if(remote){const c=commonRefusal({...situation(),driving:false});if(c)return {ok:false,reason:c};}
    else{if(s.driving)return {ok:false,reason:T.onFoot};if(!garageHere())return {ok:false,reason:T.notAtGarage};
      if(o.zone!==soma().zone.id)return {ok:false,reason:T.rechargeAway};
      const no=serviceRefusal();if(no)return {ok:false,reason:no};}
    const cost=rechargeCost(o.battery,def.autonomy,remote?0:shift(),remote);
    if(!pay(cost))return {ok:false,reason:T.noCredits(cost)};
    mutate(q=>{q.owned[slug].battery=100;});delete R.warned[slug];persist();
    say((remote?T.rescueDone:T.rechargeDone)(def.name,cost),3);
    return {ok:true,cost};
  }
  /* Runs inside the native mechanics owner (integrateVehicle wrapper, simulation dt): drains the
   * driven model while it moves and returns the empty-battery rule to apply to this step. An
   * aircraft never stops in flight: it limps. */
  function drive(v,dt){
    const slug=v.garage79,def=defOf(slug),r=rec(),o=r.owned[slug];R.mode=null;if(!def||!o||!(dt>0))return null;
    const moving=Math.abs(v.speed||0)>CONFIG.moveThreshold||Math.abs(v.verticalSpeed||0)>CONFIG.moveThreshold;
    if(moving&&o.battery>0){o.battery=drain(o.battery,def.autonomy,dt);write(r);R.dirty=true;}
    const mode=batteryMode(o.battery,o.battery>0?false:missionActive()||domainOf(def.kind)==='air');R.mode=mode;R.physics++;
    if(mode==='low'&&!R.warned[slug]){R.warned[slug]='low';say(T.lowBattery(def.name,Math.ceil(o.battery)),4);}
    if((mode==='limp'||mode==='stopped')&&R.warned[slug]!==mode){R.warned[slug]=mode;say((mode==='limp'?T.limp:T.empty)(def.name),5);R.dirty=true;}
    return {mode,cap:limpCap(g('VEHICLE_SPECS')?.[def.kind]?.maxSpeed)};
  }
  function physics(base){return function(v,input,dt,player=false){
    let gate=null;
    if(player&&v&&v.garage79)try{gate=drive(v,dt);}catch(e){err(e);}
    if(gate?.mode==='stopped')input={...input,throttle:0,brake:1};
    const out=base.call(this,v,input,dt,player);
    if(gate?.mode==='limp'&&Math.abs(v.speed||0)>gate.cap)v.speed=Math.sign(v.speed)*gate.cap;
    return out;
  };}
  // Every frame: remembers a recent hit (combat refusal) and advances a pending summon.
  function tick(dt){
    const s=S();if(!s||!(dt>0)||isPaused())return;
    if(finite(s.health)){if(R.lastHealth!=null&&s.health<R.lastHealth-.01)R.hurtAt=performance.now()/1000;R.lastHealth=s.health;}
    if(!s.driving)R.mode=null;
    tickSummon(dt);
  }

  // ---- summon ----
  function summonContext(slug){
    const z=soma()?.zone,cam=soma()?.camera,def=defOf(slug),o=rec().owned[slug],sit=situation();
    const domain=def?domainOf(def.kind):'road',blocker=anyHook(HOOKS.blockers);
    const hasWay=!!z&&(domain==='road'?(z.vehicleRoutes||[]).some(r=>r.kind==='road'||r.roadId):domain==='water'?(z.waterRoutes||[]).length>0:(z.landingPads||[]).length>0);
    const here=!!o&&!!z&&o.zone===z.id&&!!instance(slug,z);
    const spot=def&&z&&cam&&hasWay?findSpot(z,def,cam,CONFIG.summonMin,CONFIG.summonMaxR):null;
    return {...sit,owned:!!o,pending:!!R.summon&&R.summon.slug!==slug,interior:!!blocker||(domain==='road'&&!hasWay),blocker:typeof blocker==='string'?blocker:'',
      near:here&&distTo(instance(slug,z))<CONFIG.summonNear,battery:o?.battery||0,spot,domain,here};
  }
  function summon(slug){
    const s=S(),def=defOf(slug);if(!s)return {ok:false,reason:T.notLoaded};
    if(R.summon?.slug===slug)return {ok:false,reason:T.refuse.pending};
    const c=summonContext(slug),why=c.blocker||summonRefusal(c);if(why)return {ok:false,reason:why};
    const o=rec().owned[slug],z=soma().zone,from=cellOf(o.zone),to=cellOf(z.id);
    const delay=summonDelay(o.zone===z.id,from&&to?cellDistance(gridOf(from),gridOf(to)):null);
    R.summon={slug,left:delay,total:delay,waited:0,stateRef:s,note:''};
    say(T.summonStart(def.name,Math.ceil(delay)),4);
    return {ok:true,delay};
  }
  function cancelSummon(silent){
    const q=R.summon;if(!q)return false;R.summon=null;
    if(!silent)say(T.summonCancelled(defOf(q.slug)?.name||q.slug),3);return true;
  }
  function tickSummon(dt){
    const q=R.summon;if(!q)return;
    const def=defOf(q.slug);if(q.stateRef!==S()||!def||!rec().owned[q.slug]){R.summon=null;return;}
    q.left-=dt;if(q.left>0)return;
    // Arrival re-checks the situation: it waits rather than appearing in a fight or under alert.
    const c=summonContext(q.slug),why=c.blocker||summonRefusal({...c,pending:false,near:false});
    if(why){q.waited+=dt;
      if(q.waited>CONFIG.summonWait){R.summon=null;say(T.summonDropped(def.name,why),4);return;}
      if(q.note!==why){q.note=why;say(T.summonWaiting(def.name,why),3);}
      return;}
    R.summon=null;purgeElsewhere(q.slug);
    const v=spawn(q.slug,c.spot,false);
    if(v){persist();say(T.summonArrived(def.name,Math.round(distTo(v))),4);}
  }

  // ---- fast travel ----
  function travelContext(cell,price){
    const z=soma()?.zone;
    return {...situation(),critical:critical()||!!anyHook(HOOKS.blockers),real:isReal(z),known:!!records()?.get?.(cell),same:z?.v52CellId===cell,
      visited:visited(cell),credits:credits(),price};
  }
  function taxiPrice(cell){const z=soma()?.zone;return taxiFare(gridOf(z?.v52CellId),gridOf(cell));}
  function destinations(){
    const out=[],z=soma()?.zone,r=records();if(!r||!isReal(z))return out;
    for(const cell of r.keys()){if(cell===z.v52CellId||!visited(cell))continue;const price=taxiPrice(cell);if(price==null)continue;
      out.push({cell,label:zoneLabel('geo:'+cell),price,stops:stops().filter(s=>s.cell===cell).map(s=>s.name)});}
    return out.sort((a,b)=>a.price-b.price||a.label.localeCompare(b.label,'fr'));
  }
  async function go(kind,cell,price,after){
    const why=travelRefusal(travelContext(cell,price));if(why){say(why,3);return {ok:false,reason:why};}
    const v54=root.__SOMA_V54__;if(typeof v54?.enter!=='function')return {ok:false,reason:T.refuse.failed};
    R.busy=true;
    try{
      closePanel();try{g('closeModals')?.();}catch(e){err(e);}
      let ok=false;try{ok=await v54.enter(cell);}catch(e){err(e);}
      if(!ok||soma()?.zone?.v52CellId!==cell){say(T.refuse.failed,4);return {ok:false,reason:T.refuse.failed};}
      // Debited once, after the arrival is established.
      if(!pay(price)){return {ok:true,price:0,cell};}
      mutate(r=>{r.trips[kind]++;});
      try{after?.();}catch(e){err(e);}
      persist();
      return {ok:true,price,cell};
    }finally{R.busy=false;}
  }
  async function taxi(cell){
    const price=taxiPrice(cell);if(price==null){say(T.refuse.unknownCell,3);return {ok:false,reason:T.refuse.unknownCell};}
    const r=await go('taxi',cell,price);if(r.ok)say(T.taxiDone(zoneLabel('geo:'+cell),r.price),4);return r;
  }
  function stopHere(){
    const p=R.points.filter(o=>o.type==='garage79Tram').sort((a,b)=>distTo(a)-distTo(b))[0];
    return p&&distTo(p)<=CONFIG.garageRange?stops().find(s=>s.id===p.stopId)||null:null;
  }
  function tramTargets(fromId){return stops().filter(s=>s.id!==fromId&&s.cell!==soma()?.zone?.v52CellId&&visited(s.cell));}
  async function tram(stopId){
    const to=stops().find(s=>s.id===stopId);if(!to){say(T.refuse.unknownCell,3);return {ok:false,reason:T.refuse.unknownCell};}
    if(!stopHere()){say(T.refuse.noStop,3);return {ok:false,reason:T.refuse.noStop};}
    const r=await go('tram',to.cell,CONFIG.tramTicket,()=>{
      // Step off at the platform when it is a free place of the arrival cell.
      const z=soma().zone,cam=soma().camera,p=localPoint(z,to.metric);if(p&&cam){cam.x=p.x;cam.z=p.z;}
      R.pointsZone=null;syncPoints();});
    if(r.ok)say(T.tramDone(to.name,r.price),4);return r;
  }

  // ---- dialogues ----
  // Interpreted pictures of the fictional dealership and of a Tram Phocéen stop (art wave), shown before the vehicle.
  const PLACE_ART=Object.freeze({garage:'lieu-garage-azur',tram:'lieu-arret-tram-phoceen'});
  function img(name,alt=''){return `<img alt="${esc(alt)}" src="${ART}${esc(name)}.webp" onerror="this.remove()">`;}
  function decorate(card){
    document.getElementById('v79-garage-card')?.remove();if(!card)return;
    const host=document.getElementById('dialogueChoices');if(!host)return;
    const el=document.createElement('div');el.id='v79-garage-card';
    el.innerHTML=`${card.place?img(card.place,card.name):''}${card.img?img(card.img):''}<div><b>${esc(card.name)}</b><br><small>${esc(card.sub||'')}</small></div>`;host.before(el);
  }
  function show(title,lines,choices,card,meta=''){const f=root.showDialogue||g('showDialogue');if(typeof f!=='function')return false;
    setTimeout(()=>{try{f(title,lines,choices,meta,'garage');decorate(card);}catch(e){err(e);}},0);return true;}
  function paged(list,page,row,again){
    const p=pageOf(list,page),choices=p.items.map(row);
    if(p.pages>1)choices.push({label:`${T.next} (${p.page+1}/${p.pages})`,action:()=>again((p.page+1)%p.pages)});
    return choices;
  }
  function garageDialogue(nativeBase){
    const where=garageHere()||(soma()?.zone?.type==='garage'?{native:true}:null);
    if(!where){say(T.notAtGarage,3);return false;}
    const r=rec(),zid=soma().zone.id,lines=[T.garageIntro(saleList(catalog()).length),where.native?T.garageCyber:T.garageReal(where.source),T.fiction];
    const no=serviceRefusal();if(no)lines.push(no);
    const choices=[{label:T.concession,tone:T.tone.sale,action:()=>concessionDialogue(0)}];
    for(const [slug,o] of Object.entries(r.owned)){const def=defOf(slug);
      if(def&&o.zone===zid&&o.battery<100)choices.push({label:T.recharge(def.name,rechargeCost(o.battery,def.autonomy,shift())),tone:T.tone.energy,
        action:()=>{const x=recharge(slug);if(!x.ok)say(x.reason,3);}});}
    if(where.native&&typeof nativeBase==='function')choices.push({label:T.nativeTerminal,tone:T.tone.fleet,action:()=>setTimeout(nativeBase,0)});
    choices.push({label:T.close});
    return show(T.garageName,lines,choices,{place:PLACE_ART.garage,name:T.garageName,sub:T.garageMeta},T.garageMeta);
  }
  function concessionDialogue(page=0){
    const r=rec(),k=shift();
    const choices=paged(saleList(catalog()),page,v=>({label:T.saleLine(v,priceFor(v.price,k))+(r.owned[v.slug]?' · '+T.owned:''),tone:v.brand,action:()=>modelDialogue(v.slug,page)}),concessionDialogue);
    choices.push({label:T.back,action:()=>garageDialogue()},{label:T.close});
    return show(T.garageName,[T.garageIntro(saleList(catalog()).length),T.fiction],choices,{place:PLACE_ART.garage,name:T.garageName,sub:T.garageMeta},T.garageMeta);
  }
  function modelDialogue(slug,page=0){
    const def=defOf(slug);if(!def)return false;
    const price=quote(slug),own=!!rec().owned[slug],L=g('VEHICLE_TYPE_LABELS')||{},dom=domainOf(def.kind);
    const lines=[T.modelStats(def),T.modelNative(L[def.kind]||def.kind)];if(T.modelDepot[dom])lines.push(T.modelDepot[dom]);
    const choices=[];
    if(own)lines.push(T.alreadyOwned);
    else choices.push({label:T.buy(price),tone:T.tone.buy,action:()=>{const x=buy(slug);if(!x.ok)say(x.reason,4);}});
    choices.push({label:T.back,action:()=>concessionDialogue(page)},{label:T.close});
    return show(def.name,lines,choices,{img:def.art,name:def.name,sub:T.modelMeta(def)},T.garageMeta);
  }
  function tramDialogue(stopId,page=0){
    const here=stops().find(s=>s.id===stopId);if(!here)return false;
    const targets=tramTargets(here.id),lines=[T.tramIntro(here.name,CONFIG.tramTicket),T.tramSource(here.source)];
    if(!targets.length)lines.push(T.tramNone);
    const why=targets.length?travelRefusal({...travelContext(targets[0].cell,CONFIG.tramTicket)}):'';if(why)lines.push(why);
    const choices=paged(targets,page,s=>({label:T.tramGo(s.name,CONFIG.tramTicket),tone:T.tone.tram,action:()=>{tram(s.id);}}),p=>tramDialogue(stopId,p));
    choices.push({label:T.close});
    return show(T.panelTram,lines,choices,{place:PLACE_ART.tram,img:'vehicule-tram-phoceen',name:T.panelTram,sub:here.name},T.tramMeta);
  }

  // ---- Pause panel ----
  let panel=null;
  function closePanel(){if(panel)panel.hidden=true;}
  function whereText(slug,o){
    const z=soma()?.zone;
    if(R.summon?.slug===slug)return T.panelWhere.coming(Math.max(0,Math.ceil(R.summon.left)));
    if(drivenSlug()===slug)return T.panelWhere.driving;if(!o.zone)return T.panelWhere.depot;
    return o.zone===z?.id?T.panelWhere.here:T.panelWhere.away(zoneLabel(o.zone));
  }
  function nearestGarages(n=3){
    const z=soma()?.zone,here=gridOf(z?.v52CellId);if(!here)return [];
    return garages().map(gp=>({...gp,d:cellDistance(here,gridOf(gp.cell))})).filter(x=>x.d!=null).sort((a,b)=>a.d-b.d||(a.cell<b.cell?-1:1)).slice(0,n);
  }
  function trace(cell){
    let ok=false;try{ok=v45()?.setDestination?.('geo:'+cell,T.garageName)===true;}catch(e){err(e);}
    say(ok?T.traced(zoneLabel('geo:'+cell)):T.traceFailed,3);return ok;
  }
  function renderPanel(note=''){
    if(!panel||panel.hidden)return;
    const r=rec(),own=Object.entries(r.owned).filter(([slug])=>defOf(slug)),dest=destinations(),st=stops(),served=st.filter(s=>visited(s.cell)).length;
    const fleetHTML=own.length?own.map(([slug,o])=>{const def=defOf(slug),pct=Math.ceil(o.battery),coming=R.summon?.slug===slug;
      return `<article class="v79-gx-item">${img(def.art,def.name)}<div><b>${esc(def.name)}</b> <small>${esc(def.brand)} · ${esc(def.type)}</small>
<div class="v79-gx-bar"><i style="width:${pct}%"></i></div><small>${esc(T.panelBattery(pct))} · ${esc(whereText(slug,o))}</small></div>
<footer><button type="button" data-gx-${coming?'cancel':'summon'}="${slug}">${esc(coming?T.summonCancel:T.summon)}</button>
${o.battery<100?`<button type="button" data-gx-rescue="${slug}">${esc(T.rescue(def.name,rechargeCost(o.battery,def.autonomy,0,true)))}</button>`:''}</footer></article>`;}).join(''):`<p class="v79-gx-note">${esc(T.panelNone)}</p>`;
    const taxiHTML=dest.length?dest.slice(0,24).map(d=>`<button type="button" data-gx-taxi="${esc(d.cell)}">${esc(T.taxiGo(d.label,d.price))}</button>`).join(''):`<p class="v79-gx-note">${esc(isReal()?T.taxiNone:T.refuse.onlyReal)}</p>`;
    const garageHTML=nearestGarages().map(x=>`<li>${esc(T.garageRow(zoneLabel('geo:'+x.cell),x.d))} <button type="button" data-gx-trace="${esc(x.cell)}">${esc(T.trace)}</button></li>`).join('');
    panel.querySelector('.v79-gx-body').innerHTML=`<h2>${esc(T.panelTitle)}</h2>${note?`<p class="v79-gx-msg" role="status">${esc(note)}</p>`:''}
<h3>${esc(T.panelFleet)}</h3><section class="v79-gx-grid">${fleetHTML}</section>
<h3>${esc(T.panelTaxi)}</h3><p class="v79-gx-note">${esc(T.taxiIntro(CONFIG.taxiBase,CONFIG.taxiPerCell))}</p><section class="v79-gx-list">${taxiHTML}</section>
<h3>${esc(T.panelTram)}</h3><p class="v79-gx-note">${esc(T.tramPanel(served,st.length))}</p>
<h3>${esc(T.panelGarages)}</h3><ul class="v79-gx-garages">${garageHTML}</ul><p class="v79-gx-note">${esc(T.fiction)}</p>`;
  }
  function openPanel(){
    if(!panel){panel=document.createElement('div');panel.id='v79-garage';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label',T.panelTitle);
      panel.innerHTML=`<button type="button" class="close">${esc(T.close)}</button><div class="v79-gx-body"></div>`;document.body.appendChild(panel);
      panel.querySelector('.close').onclick=closePanel;
      panel.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b)return;const d=b.dataset;let x=null;
        try{
          if(d.gxSummon)x=summon(d.gxSummon);else if(d.gxCancel)x={ok:cancelSummon(false)};else if(d.gxRescue)x=recharge(d.gxRescue,true);
          else if(d.gxTrace){trace(d.gxTrace);x={ok:true};}
          else if(d.gxTaxi){const why=travelRefusal(travelContext(d.gxTaxi,taxiPrice(d.gxTaxi)));if(why)x={ok:false,reason:why};else{taxi(d.gxTaxi);return;}}
        }catch(er){err(er);}
        if(x)renderPanel(x.ok?'':x.reason||'');});}
    panel.hidden=false;renderPanel();return true;
  }
  function pauseButtons(){
    const actions=document.querySelector('#pause .actions');if(!actions)return;
    if(!document.getElementById('garage79Button')){const b=document.createElement('button');b.id='garage79Button';b.type='button';b.textContent=T.pauseButton;
      b.dataset.v66Category='city';b.onclick=()=>openPanel();actions.appendChild(b);}
    const pause=document.getElementById('pause');
    if(pause&&!R.installed.pauseObserver){R.installed.pauseObserver=true;
      new MutationObserver(()=>{if(!pause.classList.contains('open'))closePanel();}).observe(pause,{attributes:true,attributeFilter:['class']});}
  }

  // ---- HUD ----
  let gauge=null;
  function hud(){
    if(!gauge){gauge=document.createElement('div');gauge.id='v79-garage-battery';gauge.setAttribute('role','status');gauge.hidden=true;
      gauge.innerHTML='<span></span><div><i></i></div><b></b>';document.body.appendChild(gauge);}
    const slug=drivenSlug(),def=slug&&defOf(slug),o=def&&rec().owned[slug],q=R.summon,qd=q&&defOf(q.slug);
    if(!o&&!qd){gauge.hidden=true;return;}
    gauge.hidden=false;
    if(o){const pct=Math.ceil(o.battery),mode=batteryMode(o.battery,o.battery>0?false:missionActive());
      gauge.dataset.mode=mode;gauge.querySelector('span').textContent=T.hudBattery(def.name,pct);gauge.querySelector('i').style.width=pct+'%';
      gauge.querySelector('b').textContent=mode==='limp'?T.hudLimp:mode==='stopped'?T.hudEmpty:'';}
    else{gauge.dataset.mode='summon';gauge.querySelector('span').textContent=`${qd.name} · ${T.panelWhere.coming(Math.max(0,Math.ceil(q.left)))}`;
      gauge.querySelector('i').style.width=clamp(100-q.left/q.total*100,0,100)+'%';gauge.querySelector('b').textContent='';}
    if(document.getElementById('dialogueTitle')?.offsetParent===null)document.getElementById('v79-garage-card')?.remove();
  }

  // ---- Codex ----
  function codexPage(){
    const L=g('VEHICLE_TYPE_LABELS')||{},r=rec(),k=shift();
    const rows=saleList(catalog()).map(v=>`<tr><td>${esc(v.code)} ${esc(v.name)}</td><td>${esc(L[v.kind]||v.kind)}</td><td>${v.autonomy} min</td><td>${priceFor(v.price,k)} CR</td><td>${esc(T.codexDomain[domainOf(v.kind)])}</td><td>${r.owned[v.slug]?esc(T.owned)+' · '+Math.ceil(r.owned[v.slug].battery)+' %':'—'}</td></tr>`).join('');
    return `<h3>${esc(T.codexTitle)}</h3><p>${esc(T.codexIntro)}</p><ul>${T.codexRules.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
<table class="gx-table"><tr><th>Modèle</th><th>Type natif</th><th>Autonomie</th><th>Prix</th><th>Livraison</th><th>Flotte</th></tr>${rows}</table>
<p class="note">${esc(T.codexNotSold)}</p><p class="note">${esc(T.codexCounts(garages().length,stops().length))}</p>
<p>${esc(T.panelTram)} : ${stops().map(s=>esc(s.name)).join(' · ')||'—'}</p>`;
  }
  function registerAll(){
    const C=root.__SOMA_CODEX79__,I=R.installed;
    if(C?.registerPage&&!I.codex)try{C.registerPage({id:'garage-transports',label:T.codexLabel,small:T.codexSmall,render:codexPage});I.codex=true;}catch(e){err(e);}
  }

  // ---- installation ----
  function installGlobal(name,make){
    const base=g(name);if(typeof base!=='function')return false;
    root.__garage79wrap=make(base);try{(0,eval)(`${name}=globalThis.__garage79wrap`);}finally{delete root.__garage79wrap;}
    return g(name)!==base;
  }
  function install(){
    R.installed.object=installGlobal('objectDialogue',base=>function(o,...rest){
      try{
        if(o?.type==='garage79Point'){garageDialogue();return;}
        if(o?.type==='garage79Tram'){tramDialogue(o.stopId);return;}
        if(o?.type==='v45FleetTerminal'){garageDialogue(()=>base.call(this,o,...rest));return;}
      }catch(e){err(e);return;}
      return base.call(this,o,...rest);});
    R.installed.physics=installGlobal('integrateVehicle',physics);
  }
  const CSS=`#v79-garage-battery{position:fixed;left:50%;bottom:178px;transform:translateX(-50%);z-index:45;display:flex;gap:10px;align-items:center;padding:4px 12px;
 background:#06121acc;border-left:3px solid #59d9d2;color:#d8f4f2;font:600 12px/1.4 system-ui,sans-serif;letter-spacing:.06em;pointer-events:none}
#v79-garage-battery[hidden],#v79-garage[hidden]{display:none}
#v79-garage-battery div{width:120px;height:6px;background:#12232b}#v79-garage-battery i{display:block;height:100%;background:#59d9d2}
#v79-garage-battery[data-mode=low]{border-color:#e7ba74}#v79-garage-battery[data-mode=low] i{background:#e7ba74}
#v79-garage-battery[data-mode=limp],#v79-garage-battery[data-mode=stopped]{border-color:#df5ca4}#v79-garage-battery b{color:#df5ca4}
#v79-garage-battery[data-mode=summon]{border-color:#e7ba74}#v79-garage-battery[data-mode=summon] i{background:#e7ba74}
#v79-garage-card{display:flex;gap:12px;align-items:center;margin:6px 0 10px;padding:8px;border-left:3px solid #59d9d2;background:#06121acc}
#v79-garage-card img{width:120px;height:80px;object-fit:cover;border:1px solid #59d9d2}
#v79-garage{position:fixed;inset:0;z-index:9000;background:#060d12f2;color:#d8e4e6;overflow:auto;font:14px/1.45 system-ui,sans-serif}
#v79-garage .v79-gx-body{max-width:1000px;margin:0 auto;padding:24px 32px}#v79-garage h2{color:#59d9d2;letter-spacing:.1em}#v79-garage h3{color:#e7ba74;margin:18px 0 6px}
#v79-garage .close{position:fixed;top:14px;right:18px}#v79-garage button{background:#12232b;color:#d8e4e6;border:1px solid #59d9d2;padding:4px 10px;cursor:pointer}
.v79-gx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px}
.v79-gx-item{display:grid;grid-template-columns:96px 1fr;gap:4px 10px;border:1px solid #2a4a52;padding:8px;background:#0b1c24}
.v79-gx-item img{width:96px;height:64px;object-fit:cover}.v79-gx-item small{color:#9fb6ba}.v79-gx-item footer{grid-column:1/3;display:flex;gap:6px;flex-wrap:wrap}
.v79-gx-bar{height:6px;background:#12232b;margin:4px 0}.v79-gx-bar i{display:block;height:100%;background:#59d9d2}
.v79-gx-list{display:flex;flex-wrap:wrap;gap:6px}.v79-gx-note{color:#8aa3a8;font-size:12px}.v79-gx-msg{color:#df5ca4}
.v79-gx-garages{list-style:none;padding-left:0}.v79-gx-garages li{margin:4px 0}
#v79-codex .gx-table{border-collapse:collapse;font-size:13px}#v79-codex .gx-table td,#v79-codex .gx-table th{border:1px solid #2a4a52;padding:3px 8px}`;
  function frame(now){
    const dt=Math.min(.5,Math.max(0,(now-R.lastTick)/1000));R.lastTick=now;
    try{if(dt>0)tick(dt);}catch(e){err(e);}
    root.requestAnimationFrame?.(frame);
  }
  function slow(){
    const s=S();if(!s)return;
    if(s!==R.stateRef){R.stateRef=s;R.summon=null;R.busy=false;R.warned={};R.lastHealth=null;R.lastDriving=null;R.pointsZone=null;R.dirty=false;R.settled=0;}
    if(R.settled<5&&inPlay()&&++R.settled===5)pruneFleet();
    registerAll();pauseButtons();syncPoints();syncVehicles();hud();
    if(panel&&!panel.hidden&&R.summon)renderPanel();
  }
  function setup(){
    if(!S()||!document.body){setTimeout(setup,150);return;}
    const style=document.createElement('style');style.id='soma-v79-garage-style';style.textContent=CSS;document.head.appendChild(style);
    setInterval(()=>{try{slow();}catch(e){err(e);}},400);
    R.lastTick=performance.now();root.requestAnimationFrame?.(frame);
  }
  const API={version:VERSION,FLAG,CONFIG,T,GARAGE_SHOPS,PLACE_ART,
    domainOf,saleList,priceFor,fresh,normalize,drain,batteryMode,limpCap,rechargeCost,cellDistance,taxiFare,summonDelay,
    commonRefusal,travelRefusal,summonRefusal,centroid,tramStops,garagePoints,pageOf,
    record:()=>rec(),catalog:()=>saleList(catalog()),quote,buy,recharge,rescue:slug=>recharge(slug,true),summon,cancelSummon:()=>cancelSummon(false),
    pending:()=>R.summon?{slug:R.summon.slug,left:R.summon.left,total:R.summon.total,note:R.summon.note}:null,
    taxi,tram,destinations,stops:()=>stops().map(s=>({...s,visited:visited(s.cell)})),garages:()=>garages().map(x=>({...x})),
    points:()=>R.points.map(o=>({id:o.id,type:o.type,x:o.x,z:o.z,label:o.label,garageId:o.garageId,stopId:o.stopId})),
    garageHere:()=>{const w=garageHere();return w?{id:w.id,native:w.native}:null;},stopHere:()=>stopHere(),
    garage:garageDialogue,concession:concessionDialogue,model:modelDialogue,tramStop:tramDialogue,openPanel,closePanel,trace,
    situation:()=>({...situation(),critical:critical(),mission:missionActive(),real:isReal()}),
    // Hooks for other extensions: fn() -> truthy (a string is shown as the refusal).
    registerCritical:fn=>{if(typeof fn!=='function')return false;if(!HOOKS.critical.includes(fn))HOOKS.critical.push(fn);return true;},
    registerMission:fn=>{if(typeof fn!=='function')return false;if(!HOOKS.mission.includes(fn))HOOKS.mission.push(fn);return true;},
    registerBlocker:fn=>{if(typeof fn!=='function')return false;if(!HOOKS.blockers.includes(fn))HOOKS.blockers.push(fn);return true;},
    snapshot:()=>({owner:'soma-v79-garage',version:VERSION,newPersistenceDomain:false,recordOwner:`state.flags["${FLAG}"]`,
      fleetOwner:'__SOMA_V45__ fleet.vehicles (registerVehicle ; fiche marquée garage79)',mechanicsOwner:'integrateVehicle (chaîne native v23/v44/v45)',travelOwner:'__SOMA_V54__.enter / v52 cells[id].visits',
      ephemeral:'appel en cours, compte à rebours, jauge',installed:{...R.installed},garages:garages().length,stops:stops().length,
      driven:drivenSlug(),mode:R.mode,physicsSteps:R.physics,record:rec(),errors:R.errors.slice()})};
  if(typeof module!=='undefined'&&module.exports){module.exports=API;return;}
  root.__SOMA_GARAGE79__=API;
  try{install();}catch(e){err(e);}
  setup();
})(typeof window!=='undefined'?window:globalThis);
