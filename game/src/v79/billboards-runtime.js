/* SOMA v79 billboards (F1): illustrated faction posters and in-lore ads in the 3D city.
 * Conceptual city: the existing narrative kiosks (posters, public feeds) receive the
 * picture on their visible accent face; their objects, colliders and places are unchanged.
 * Real Marseille cells: a few FICTIONAL overlays are hung on sourced building walls that
 * face a street. They are decor only (no collider, no navigation change) and are never
 * presented as surveyed signage. One GL texture per picture, at most MAX_TEXTURES, scaled
 * down through a canvas; textures not needed by the next zone are deleted (same rule as
 * the native sign pass). Hacked state is ephemeral and per zone; nothing is saved. */
(function(root){
  'use strict';
  const ART='art/illustrations/';
  const MAX_TEXTURES=6,MAX_SIDE=512,MAX_OVERLAYS=4,MARGIN=4.6;
  // district -> faction poster (same table as the v79 Codex; relais has no faction).
  const AFFICHES=Object.freeze({couronne:'affiche-soma-concessions',corniche:'affiche-directoire-euromed',
    port:'affiche-phocee-libre',velours:'affiche-reseau-velours',forge:'affiche-chirurgiens-de-craie',
    if:'affiche-maison-dif',calanques:'affiche-choeur-du-mistral',station:'affiche-cellule-null'});
  const FACTION_BASE=Object.freeze({'affiche-soma-concessions':'SÔMA Concessions','affiche-directoire-euromed':'Directoire Euromed',
    'affiche-phocee-libre':'Phocée Libre','affiche-reseau-velours':'Réseau Velours','affiche-chirurgiens-de-craie':'Chirurgiens de Craie',
    'affiche-maison-dif':'Maison d’If','affiche-choeur-du-mistral':'Chœur du Mistral','affiche-cellule-null':'Cellule NULL',
    "pub-assurance-continuite":"Directoire Euromed","pub-bail-eveil":"SÔMA Concessions","pub-bail-somatique":"SÔMA Concessions","pub-cadastre-des-corps":"SÔMA Concessions","pub-cantine-zero":"Cellule NULL","pub-cellule-neurale":"SÔMA Concessions","pub-citoyennete-premium":"Directoire Euromed","pub-cles-null":"Cellule NULL","pub-clinique-corniche":"Directoire Euromed","pub-club-entrepot":"Réseau Velours","pub-cyberdeck-cortex":"SÔMA Concessions","pub-desinstallation-puces":"Chirurgiens de Craie","pub-detention-remuneree":"Maison d’If","pub-eau-calanques":"Chœur du Mistral","pub-emploi-corps":"SÔMA Concessions","pub-gel-somatique":"Chirurgiens de Craie","pub-location-emotions":"Réseau Velours","pub-marche-lacydon":"Phocée Libre","pub-mobilite-belvedere":"Directoire Euromed","pub-navette-frioul":"Phocée Libre","pub-neo-massilia-simulee":"SÔMA Concessions","pub-noyau-venus":"SÔMA Concessions","pub-peche-sans-puce":"Phocée Libre","pub-protheses-reemploi":"Chirurgiens de Craie","pub-radio-canebiere":"Phocée Libre","pub-recouvrement-amiable":"SÔMA Concessions","pub-residence-vallon":"Directoire Euromed","pub-retraite-mistral":"Chœur du Mistral","pub-revue-velours":"Réseau Velours","pub-securite-trame":"Directoire Euromed","pub-tampon-mnesique":"SÔMA Concessions","pub-voisins-vigilants":"Maison d’If",
    // v0.79 art wave: standalone ads of the transit, civic and energy operators (manifest.json "faction").
    "pub-garage-azur":"Azur Transit","pub-tram-phoceen":"Azur Transit","pub-taxi-azur":"Azur Transit","pub-zinc-lacydon":"indépendant","pub-salle-des-bornes":"indépendant","pub-euromed-recrutement":"Directoire Euromed","pub-neutralisation":"Directoire Euromed","pub-sodium-recharge":"Sodium Énergie","pub-permanence-recours":"Chambre Civique"});
  // In-lore ads and the district that runs them (manifest.json "district").
  const PUBS_BASE=Object.freeze([{image:"pub-assurance-continuite",district:"corniche"},{image:"pub-bail-eveil",district:"couronne"},{image:"pub-bail-somatique",district:"couronne"},{image:"pub-cadastre-des-corps",district:"couronne"},{image:"pub-cantine-zero",district:"station"},{image:"pub-cellule-neurale",district:"couronne"},{image:"pub-citoyennete-premium",district:"corniche"},{image:"pub-cles-null",district:"station"},{image:"pub-clinique-corniche",district:"corniche"},{image:"pub-club-entrepot",district:"velours"},{image:"pub-cyberdeck-cortex",district:"couronne"},{image:"pub-desinstallation-puces",district:"forge"},{image:"pub-detention-remuneree",district:"if"},{image:"pub-eau-calanques",district:"calanques"},{image:"pub-emploi-corps",district:"couronne"},{image:"pub-gel-somatique",district:"forge"},{image:"pub-location-emotions",district:"velours"},{image:"pub-marche-lacydon",district:"port"},{image:"pub-mobilite-belvedere",district:"corniche"},{image:"pub-navette-frioul",district:"port"},{image:"pub-neo-massilia-simulee",district:"couronne"},{image:"pub-noyau-venus",district:"couronne"},{image:"pub-peche-sans-puce",district:"port"},{image:"pub-protheses-reemploi",district:"forge"},{image:"pub-radio-canebiere",district:"port"},{image:"pub-recouvrement-amiable",district:"couronne"},{image:"pub-residence-vallon",district:"corniche"},{image:"pub-retraite-mistral",district:"calanques"},{image:"pub-revue-velours",district:"velours"},{image:"pub-securite-trame",district:"corniche"},{image:"pub-tampon-mnesique",district:"couronne"},{image:"pub-voisins-vigilants",district:"if"},
    {image:"pub-garage-azur",district:"port"},{image:"pub-tram-phoceen",district:"port"},{image:"pub-taxi-azur",district:"port"},{image:"pub-zinc-lacydon",district:"port"},{image:"pub-salle-des-bornes",district:"port"},{image:"pub-euromed-recrutement",district:"corniche"},{image:"pub-neutralisation",district:"corniche"},{image:"pub-sodium-recharge",district:"couronne"},{image:"pub-permanence-recours",district:"couronne"}]);
  const PUBS=PUBS_BASE;
  // manifest.json: contrepub-*.base -> contrepub-*.
  const COUNTER_BASE=Object.freeze({"pub-bail-eveil":"contrepub-bail-eveil","pub-bail-somatique":"contrepub-bail-somatique","pub-clinique-corniche":"contrepub-clinique-corniche","pub-cyberdeck-cortex":"contrepub-cyberdeck-cortex","pub-detention-remuneree":"contrepub-detention-remuneree","pub-mobilite-belvedere":"contrepub-mobilite-belvedere","pub-neo-massilia-simulee":"contrepub-neo-massilia-simulee","pub-residence-vallon":"contrepub-residence-vallon","affiche-soma-concessions":"contrepub-soma-concessions","pub-tampon-mnesique":"contrepub-tampon-mnesique",
    "pub-recouvrement-amiable":"contrepub-recouvrement-amiable","pub-noyau-venus":"contrepub-noyau-venus","pub-cadastre-des-corps":"contrepub-cadastre-des-corps","pub-cellule-neurale":"contrepub-cellule-neurale","pub-emploi-corps":"contrepub-emploi-corps","pub-assurance-continuite":"contrepub-assurance-continuite","pub-citoyennete-premium":"contrepub-citoyennete-premium","pub-securite-trame":"contrepub-securite-trame","pub-voisins-vigilants":"contrepub-voisins-vigilants","pub-location-emotions":"contrepub-location-emotions","affiche-directoire-euromed":"contrepub-directoire-euromed","affiche-maison-dif":"contrepub-maison-dif","pub-euromed-recrutement":"contrepub-euromed-recrutement","pub-neutralisation":"contrepub-neutralisation"});
  const TITLES_BASE=Object.freeze({"pub-assurance-continuite":"Publicité — Assurance continuité","pub-bail-eveil":"Publicité — Bail d'éveil","pub-bail-somatique":"Publicité — Bail somatique","pub-cadastre-des-corps":"Publicité — Cadastre des corps","pub-cantine-zero":"Publicité — Cantine zéro","pub-cellule-neurale":"Publicité — Cellule neurale","pub-citoyennete-premium":"Publicité — Citoyenneté premium","pub-cles-null":"Publicité — Effacez votre ombre","pub-clinique-corniche":"Publicité — Clinique de la Corniche","pub-club-entrepot":"Publicité — Entrepôt 7","pub-cyberdeck-cortex":"Publicité — Cyberdeck Cortex","pub-desinstallation-puces":"Publicité — Désinstallation de puces","pub-detention-remuneree":"Publicité — Détention rémunérée","pub-eau-calanques":"Publicité — Eau des calanques","pub-emploi-corps":"Publicité — Corps disponibles","pub-gel-somatique":"Publicité — Gel de réparation somatique","pub-location-emotions":"Publicité — Location d'émotions","pub-marche-lacydon":"Publicité — Marché du Lacydon","pub-mobilite-belvedere":"Publicité — Mobilité Belvédère","pub-navette-frioul":"Publicité — Navette lacydon – frioul","pub-neo-massilia-simulee":"Publicité — Néo-massilia simulée","pub-noyau-venus":"Publicité — Noyau vénus","pub-peche-sans-puce":"Publicité — Pêche du jour","pub-protheses-reemploi":"Publicité — Prothèses de réemploi","pub-radio-canebiere":"Publicité — Radio canebière 88.2","pub-recouvrement-amiable":"Publicité — Sôma recouvrement","pub-residence-vallon":"Publicité — Résidence vallon","pub-retraite-mistral":"Publicité — Retraite du chœur","pub-revue-velours":"Publicité — La revue somatique","pub-securite-trame":"Publicité — Trame sécurité","pub-tampon-mnesique":"Publicité — Tampon mnésique","pub-voisins-vigilants":"Publicité — Voisins vigilants 2.0",
    "pub-garage-azur":"Publicité — Garage-concession Azur","pub-tram-phoceen":"Publicité — Tram Phocéen","pub-taxi-azur":"Publicité — Taxi Azur","pub-zinc-lacydon":"Publicité — Le Zinc du Lacydon","pub-salle-des-bornes":"Publicité — Salle des Bornes du Quai","pub-euromed-recrutement":"Publicité — Euromed recrute","pub-neutralisation":"Publicité — Neutralisation Euromed Défense","pub-sodium-recharge":"Publicité — Sodium recharge","pub-permanence-recours":"Publicité — Permanence des recours"});
  // Mutable views: pools registered by other runtimes (registerPool) add their own pictures.
  const FACTION={...FACTION_BASE};
  const COUNTER={...COUNTER_BASE};
  const TITLES={...TITLES_BASE};
  // Vertical counter-ads (1024x1536): the ones painted over a faction affiche, kept as an explicit list.
  const POSTER_COUNTERS=new Set(['contrepub-soma-concessions','contrepub-directoire-euromed','contrepub-maison-dif']);
  function kindOf(image){return /^affiche-/.test(image)||POSTER_COUNTERS.has(image)?'affiche':'pub';}
  const ASPECT=im=>kindOf(im)==='affiche'?2/3:3/2; // width / height

  function hash(text){let h=2166136261;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
  function pubFor(district,seed){
    const own=PUBS.filter(p=>p.district===district),pool=own.length?own:PUBS;
    return pool[hash(seed)%pool.length].image;
  }
  function afficheFor(district,seed){return AFFICHES[district]||Object.values(AFFICHES)[hash(seed)%8];}
  function titleOf(image){return TITLES[image]||('Affiche — '+(FACTION[image]||'faction'));}
  function fit(image,w,h){const a=ASPECT(image);return w/h>a?{w:h*a,h}:{w,h:w/a};}

  /* Visible face of a native narrativeKiosk / fallbackNarrativePlaque, from its frozen
   * geometry (game: narrativeKiosk, fallbackNarrativePlaque). Returns null if unknown. */
  function kioskFace(zone,item){
    const kind=item.type==='poster'?'poster':'feed',eps=.02;
    if(/-fallback$/.test(item.id)){
      if(kind!=='poster')return null;
      const w=1.15*.82,h=1.9*.7;return {x:item.x,z:item.z-.08-.0175-.02,nx:0,nz:-1,y0:.18,w,h};
    }
    const W=kind==='poster'?2.3:1.45,H=kind==='poster'?3.25:1.9,face=.16+.03+.02;
    const w=W*.82,h=H*.72,hw=zone.w/2-MARGIN,hh=zone.h/2-MARGIN;
    if(Math.abs(item.z+hh)<eps)return {x:item.x,z:item.z+face,nx:0,nz:1,y0:.22,w,h};
    if(Math.abs(item.z-hh)<eps)return {x:item.x,z:item.z-face,nx:0,nz:-1,y0:.22,w,h};
    if(Math.abs(item.x+hw)<eps)return {x:item.x+face,z:item.z,nx:1,nz:0,y0:.22,w,h};
    if(Math.abs(item.x-hw)<eps)return {x:item.x-face,z:item.z,nx:-1,nz:0,y0:.22,w,h};
    return null;
  }
  function panelFrom(face,image,pad){
    const s=fit(image,face.w-pad,face.h-pad);
    return {x:face.x,z:face.z,y:face.y0+face.h/2,nx:face.nx,nz:face.nz,w:s.w,h:s.h};
  }
  function conceptualBillboards(zone){
    const out=[],skipped=[],items=(zone.narrativeInteractables||zone.interactables||[]).filter(o=>o.type==='poster'||o.type==='feed');
    for(const item of items){
      const face=kioskFace(zone,item);if(!face){skipped.push(item.id);continue;}
      const image=item.type==='poster'?afficheFor(zone.district,item.id):pubFor(zone.district,item.id);
      out.push({id:'bb79:'+item.id,source:item.type,posterId:item.type==='poster'?item.contentId||null:null,
        baseImage:image,panel:panelFrom(face,image,.12),frame:face});
    }
    return {list:out,skipped};
  }

  // ---- Real cells: fictional overlays on sourced walls facing a street ----
  function bbox(ring){let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;for(const [x,z] of ring){if(x<a)a=x;if(x>b)b=x;if(z<c)c=z;if(z>d)d=z;}return [a,b,c,d];}
  function insidePoly(p,x,z){const b=p.box||(p.box=bbox(p.ring));return x>=b[0]&&x<=b[1]&&z>=b[2]&&z<=b[3]&&inside(p.ring,x,z);}
  function inside(ring,x,z){let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [xi,zi]=ring[i],[xj,zj]=ring[j];
    if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c;}return c;}
  function segDist(px,pz,r){const h=(r.length||0)/2,c=Math.cos(r.angle||0),s=Math.sin(r.angle||0);
    // Native road segments are centred on (x,z) and run along (cos(angle),sin(angle)).
    const dx=px-r.x,dz=pz-r.z,t=Math.max(-h,Math.min(h,dx*c+dz*s));return Math.hypot(dx-c*t,dz-s*t);}
  /* polygons: [{ring:[[x,z],...], id}], roads: [{x,z,length,angle,width}], bounds {w,h}.
   * Picks up to max long outer walls whose outside faces a road, spread apart. */
  function wallSpots(polygons,roads,bounds,seed,max=MAX_OVERLAYS){
    const cand=[],hw=bounds.w/2-6,hh=bounds.h/2-6;
    for(const p of polygons){const ring=p.ring;if(!Array.isArray(ring)||ring.length<4)continue;
      for(let i=0;i<ring.length-1;i++){
        const [x0,z0]=ring[i],[x1,z1]=ring[i+1],L=Math.hypot(x1-x0,z1-z0);if(!(L>=7))continue;
        const mx=(x0+x1)/2,mz=(z0+z1)/2;if(Math.abs(mx)>hw||Math.abs(mz)>hh)continue;
        let nx=(z1-z0)/L,nz=-(x1-x0)/L;if(inside(ring,mx+nx*.6,mz+nz*.6)){nx=-nx;nz=-nz;}
        if(inside(ring,mx+nx*.6,mz+nz*.6))continue;
        const ox=mx+nx*2,oz=mz+nz*2;if(polygons.some(q=>q!==p&&insidePoly(q,ox,oz)))continue;
        let best=Infinity;for(const r of roads){const d=segDist(mx+nx*1.5,mz+nz*1.5,r)-(r.width||5)/2;if(d<best)best=d;}
        if(!(best<=9))continue;
        cand.push({x:mx,z:mz,nx,nz,len:L,building:p.id,score:hash(seed+':'+p.id+':'+i)});
      }}
    cand.sort((a,b)=>a.score-b.score);const out=[];
    for(const c of cand){if(out.length>=max)break;if(out.some(o=>Math.hypot(o.x-c.x,o.z-c.z)<30||o.building===c.building))continue;out.push(c);}
    return out;
  }
  function overlayBillboards(zone,polygons,roads,groundAt,opt={}){
    const spots=wallSpots(polygons,roads,{w:zone.w,h:zone.h},zone.id,opt.max||MAX_OVERLAYS),list=[];
    spots.forEach((s,i)=>{
      const image=opt.images?opt.images[i%opt.images.length]:
        i%2&&!opt.pubsOnly?afficheFor(zone.district,zone.id+i):pubFor(zone.district,zone.id+i+(opt.pubsOnly?':'+i:''));
      // Unknown ground (NoData) -> no overlay rather than a guessed altitude.
      const raw=groundAt?groundAt(s.x+s.nx*.8,s.z+s.nz*.8):0,base=raw==null?NaN:Number(raw);if(!Number.isFinite(base))return;
      const size=kindOf(image)==='pub'?fit(image,3.9,2.6):fit(image,1.9,2.85);
      list.push({id:`bb79:${zone.id}:overlay-${i}`,source:'overlay',posterId:null,baseImage:image,building:s.building,
        panel:{x:s.x+s.nx*.22,z:s.z+s.nz*.22,y:base+3.4+size.h/2,nx:s.nx,nz:s.nz,w:size.w,h:size.h}});
    });
    return list;
  }

  /* Quad corners of a panel (front faces +n). Returns 6 vertices x (x,y,z,u,v). */
  function quad(p){const rx=-p.nz,rz=p.nx,hw=p.w/2,hh=p.h/2,V=(a,b,u,v)=>[p.x+rx*a,p.y+b,p.z+rz*a,u,v];
    const A=V(-hw,-hh,1,1),B=V(hw,-hh,0,1),C=V(hw,hh,0,0),D=V(-hw,hh,1,0);
    // Seen from the front (+n), +r points to the viewer's left, hence u runs 1 -> 0.
    return [...A,...B,...C,...A,...C,...D];}
  function facing(p,cx,cz){return (cx-p.x)*p.nx+(cz-p.z)*p.nz>0;}
  function scaled(w,h,max=MAX_SIDE){const k=Math.min(1,max/Math.max(w,h));return {w:Math.max(1,Math.round(w*k)),h:Math.max(1,Math.round(h*k))};}

  // ---------------------------------------------------------------- browser side
  const S={zone:null,static:null,zoneId:null,items:[],skipped:[],hacked:new Map(),textures:new Map(),
    failed:new Set(),loading:new Set(),epoch:0,buffer:null,vao:null,program:null,loc:null,drawn:0,
    overBudget:[],errors:[],installed:false,lineOfSight:'none',enabled:true,cost:{frames:0,ms:0}};
  // Global lexical bindings of the game's classic scripts (let/const/class are not on window).
  const GLOBALS={
    renderer:()=>typeof renderer!=='undefined'?renderer:undefined,
    M4:()=>typeof M4!=='undefined'?M4:undefined,
    currentFovRadians:()=>typeof currentFovRadians!=='undefined'?currentFovRadians:undefined,
    lineBlocked:()=>typeof lineBlocked!=='undefined'?lineBlocked:undefined,
    v44RenderCamera:()=>typeof v44RenderCamera!=='undefined'?v44RenderCamera:undefined};
  function G(name){try{return GLOBALS[name]();}catch{return undefined;}}
  function gl(){const r=G('renderer');return r?.gl||null;}
  function currentImage(it){return S.hacked.get(it.id)&&COUNTER[it.baseImage]?COUNTER[it.baseImage]:it.baseImage;}
  function polygonsOf(zone,boxes){
    const out=[];for(const c of zone.colliders||[]){if(c.tag!=='building')continue;
      if(boxes){if([c.x0,c.x1,c.z0,c.z1].every(Number.isFinite))
        out.push({ring:[[c.x0,c.z0],[c.x1,c.z0],[c.x1,c.z1],[c.x0,c.z1],[c.x0,c.z0]],id:'box'+out.length});continue;}
      if(!Array.isArray(c.v53Polygon))continue;
      const rings=c.v53Polygon,outer=Array.isArray(rings[0]?.[0])?rings[0]:rings;
      if(Array.isArray(outer)&&outer.length>=4)out.push({ring:outer,id:c.sourceId||c.id||('b'+out.length)});}
    return out;
  }
  /* Pools and real cells registered by other runtimes (e.g. the Passage Hikari, Cours Julien):
   * registerPool(id,[{image,faction,title,counter?}]) declares pictures that are not district
   * ads; registerCells(cells,pool,max,{images,exclude}) gives those cells a denser layout drawn
   * from at most POOL_IMAGES distinct pictures (the 6-texture budget keeps a slot for a hacked
   * variant). images: explicit stable pick for those cells; exclude: building ids left bare
   * (e.g. buildings already carrying a fictional place). */
  const POOL_IMAGES=5,POOLS=new Map(),CELLS=new Map();
  const IMAGE_RE=/^(pub|affiche)-[a-z0-9-]+$/,COUNTER_RE=/^contrepub-[a-z0-9-]+$/;
  function registerPool(id,entries){
    if(typeof id!=='string'||!/^[a-z0-9-]+$/.test(id)||!Array.isArray(entries)||!entries.length)throw new TypeError('Lot de panneaux invalide.');
    for(const e of entries)if(!e||!IMAGE_RE.test(e.image||'')||FACTION_BASE[e.image]||TITLES_BASE[e.image]||PUBS_BASE.some(p=>p.image===e.image)||
      typeof e.faction!=='string'||typeof e.title!=='string'||(e.counter!=null&&!COUNTER_RE.test(e.counter)))throw new TypeError('Image de lot invalide : '+(e?.image||'?'));
    for(const e of entries){FACTION[e.image]=e.faction;TITLES[e.image]=e.title;if(e.counter)COUNTER[e.image]=e.counter;}
    POOLS.set(id,Object.freeze(entries.map(e=>e.image)));S.builtZone=null;return POOLS.get(id).slice();
  }
  /* A pool made only of the district pictures above (posters and ads of one faction): lets another runtime
   * (world79: dominant faction of a sector) choose which existing pictures a real cell shows. */
  function registerBasePool(id,images){
    if(typeof id!=='string'||!/^[a-z0-9-]+$/.test(id)||!Array.isArray(images)||!images.length||!images.every(i=>typeof i==='string'&&FACTION_BASE[i]))
      throw new TypeError('Lot de panneaux de district invalide.');
    POOLS.set(id,Object.freeze([...new Set(images)]));S.builtZone=null;return POOLS.get(id).slice();
  }
  // Removes the layout of cells that still belong to `pool` (never another runtime's cells).
  function unregisterCells(cells,pool){
    let n=0;for(const c of Array.isArray(cells)?cells:[])if(CELLS.get(c)?.pool===pool){CELLS.delete(c);n++;}
    if(n)S.builtZone=null;return n;
  }
  function poolImages(pool,seed){
    const all=POOLS.get(pool);if(!all)return null;
    return all.slice().sort((a,b)=>hash(seed+':'+a)-hash(seed+':'+b)).slice(0,POOL_IMAGES);
  }
  function registerCells(cells,pool,max=8,opt={}){
    if(!Array.isArray(cells)||!cells.every(c=>typeof c==='string')||!POOLS.has(pool))throw new TypeError('Cellules de panneaux invalides.');
    const images=opt.images==null?null:opt.images;
    if(images&&(!Array.isArray(images)||!images.length||images.length>POOL_IMAGES||!images.every(i=>POOLS.get(pool).includes(i))))
      throw new TypeError('Sélection de panneaux invalide.');
    const exclude=new Set(Array.isArray(opt.exclude)?opt.exclude.map(String):[]);
    for(const c of cells)CELLS.set(c,{pool,max:Math.max(1,Math.min(10,Math.round(max)||8)),images:images?images.slice():null,exclude});
    S.builtZone=null;return [...CELLS.keys()];
  }
  function build(zone){
    const cell=zone.v52District&&CELLS.get(zone.v52CellId);
    if(cell){
      const T=root.__SOMA_TERRAIN56__,ground=(x,z)=>T?.activeFor?.(zone)?T.ground(zone,x,z):0;
      const polys=polygonsOf(zone).filter(p=>!cell.exclude.has(String(p.id)));
      return {list:overlayBillboards(zone,polys,zone.roads||[],ground,{max:cell.max,images:cell.images||poolImages(cell.pool,zone.id)}),skipped:[]};
    }
    if(zone.v52District){
      const T=root.__SOMA_TERRAIN56__,ground=(x,z)=>T?.activeFor?.(zone)?T.ground(zone,x,z):0; // flat cell: y=0 like the native floor
      return {list:overlayBillboards(zone,polygonsOf(zone),zone.roads||[],ground),skipped:[]};
    }
    // Conceptual city (a simulation, no surveyed claim): kiosks get the faction affiche and
    // up to two ads hang on the native box buildings facing a street.
    const own=conceptualBillboards(zone),ads=overlayBillboards(zone,polygonsOf(zone,true),zone.roads||[],()=>0,{pubsOnly:true,max:2});
    return {list:own.list.concat(ads.map(a=>({...a,source:'wall'}))),skipped:own.skipped};
  }
  function release(keep){const g=gl();for(const [im,t] of S.textures)if(!keep||!keep.has(im)){if(g)g.deleteTexture(t);S.textures.delete(im);}}
  function prepare(zone){
    const g=gl();if(!g)return;
    if(zone.id!==S.zoneId){S.hacked.clear();S.failed.clear();}
    S.zone=zone;S.static=zone.static;S.zoneId=zone.id;S.epoch++;S.prepares=(S.prepares||0)+1;
    // A static re-upload of the same layout (composites, rebuilds) keeps the computed panels.
    const source=zone.v52District?zone.colliders:zone.narrativeInteractables;
    if(S.builtZone===zone&&S.builtSource===source)return syncTextures();
    S.builtZone=zone;S.builtSource=source;
    let built;try{built=build(zone);}catch(e){built={list:[],skipped:[]};S.errors.push(String(e?.message||e));}
    S.items=built.list;S.skipped=built.skipped;
    if(S.buffer){g.deleteBuffer(S.buffer);S.buffer=null;}
    if(S.items.length){const v=[];for(const it of S.items)v.push(...quad(it.panel));
      ensureProgram(g);S.buffer=g.createBuffer();g.bindVertexArray(S.vao);g.bindBuffer(g.ARRAY_BUFFER,S.buffer);
      g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,20,0);
      g.enableVertexAttribArray(1);g.vertexAttribPointer(1,2,g.FLOAT,false,20,12);g.bindVertexArray(G('renderer')?.vao||null);}
    syncTextures();
  }
  function wanted(){const set=new Set(),over=[];for(const it of S.items){const im=currentImage(it);if(set.has(im))continue;
    if(set.size<MAX_TEXTURES)set.add(im);else over.push(im);}S.overBudget=over;return set;}
  function syncTextures(){const need=wanted();release(need);for(const im of need)if(!S.textures.has(im))load(im);}
  function load(image){
    if(S.loading.has(image)||S.failed.has(image))return;S.loading.add(image);const epoch=S.epoch,img=new Image();
    img.decoding='async';img.src=ART+image+'.webp';
    img.decode().then(()=>{
      S.loading.delete(image);const g=gl();if(!g||!wanted().has(image)||S.textures.has(image))return;
      const s=scaled(img.naturalWidth,img.naturalHeight),c=document.createElement('canvas');c.width=s.w;c.height=s.h;
      c.getContext('2d').drawImage(img,0,0,s.w,s.h);
      const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c);g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
      S.textures.set(image,t);S.lastLoad={image,epoch,stale:epoch!==S.epoch,w:s.w,h:s.h};
      root.__SOMA_PERF65__?.gate?.invalidate?.();
    }).catch(()=>{S.loading.delete(image);S.failed.add(image);}); // the native kiosk face stays visible
  }
  function ensureProgram(g){
    if(S.program)return;
    const vs=`#version 300 es
precision highp float;in vec3 p;in vec2 uv;uniform mat4 vp;uniform vec3 cam;out vec2 t;out float dist;void main(){gl_Position=vp*vec4(p,1.);t=uv;dist=distance(cam,p);}`;
    const fs=`#version 300 es
precision highp float;in vec2 t;in float dist;uniform sampler2D tex;uniform float fog;uniform vec3 fogColor;out vec4 color;void main(){vec4 c=texture(tex,t);float f=clamp(1.-exp(-fog*fog*dist*dist),0.,.9);color=vec4(mix(c.rgb*.92,fogColor,f),1.);}`;
    const sh=(type,src)=>{const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error('Billboard shader: '+g.getShaderInfoLog(s));return s;};
    const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,vs));g.attachShader(p,sh(g.FRAGMENT_SHADER,fs));
    g.bindAttribLocation(p,0,'p');g.bindAttribLocation(p,1,'uv');g.linkProgram(p);
    if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('Billboard shader: '+g.getProgramInfoLog(p));
    S.program=p;S.loc=Object.fromEntries(['vp','cam','tex','fog','fogColor'].map(n=>[n,g.getUniformLocation(p,n)]));S.vao=g.createVertexArray();
  }
  function draw(cam,weather){
    const zone=root.__SOMA__?.zone;if(!zone)return;
    if(zone!==S.zone||zone.static!==S.static)prepare(zone);
    S.drawn=0;if(!S.buffer||!S.textures.size||!weather)return;
    const g=gl(),M4=G('M4'),fov=G('currentFovRadians'),r=G('renderer');if(!g||!M4||!fov)return;
    const proj=M4.create(),view=M4.create(),vp=M4.create(),eye=[cam.x,cam.y,cam.z],
      dx=Math.sin(cam.yaw)*Math.cos(cam.pitch),dy=Math.sin(cam.pitch),dz=Math.cos(cam.yaw)*Math.cos(cam.pitch);
    M4.perspective(proj,fov(),r.c.width/r.c.height,.05,420);M4.lookAt(view,eye,[cam.x+dx,cam.y+dy,cam.z+dz],[0,1,0]);M4.mul(vp,proj,view);
    g.useProgram(S.program);g.uniformMatrix4fv(S.loc.vp,false,vp);g.uniform3fv(S.loc.cam,eye);g.uniform1f(S.loc.fog,weather.fog);
    g.uniform3fv(S.loc.fogColor,weather.fogColor);g.activeTexture(g.TEXTURE0);g.uniform1i(S.loc.tex,0);g.bindVertexArray(S.vao);
    const cull=g.isEnabled(g.CULL_FACE);if(cull)g.disable(g.CULL_FACE); // like the native sign pass; facing() culls on CPU
    S.items.forEach((it,i)=>{const t=S.textures.get(currentImage(it));if(!t||!facing(it.panel,cam.x,cam.z))return;
      if(Math.hypot(it.panel.x-cam.x,it.panel.z-cam.z)>260)return;
      g.bindTexture(g.TEXTURE_2D,t);g.drawArrays(g.TRIANGLES,i*6,6);S.drawn++;});
    if(cull)g.enable(g.CULL_FACE);g.bindVertexArray(r.vao);
  }
  function install(){
    const r=G('renderer');if(S.installed||!r||typeof r.drawSigns!=='function'||!root.__SOMA__?.zone)return false;
    const base=r.drawSigns;
    r.drawSigns=function(cam,weather,...rest){const out=base.call(this,cam,weather,...rest);
      const t0=performance.now();
      try{if(S.enabled)draw(G('v44RenderCamera')||cam,weather);}catch(e){if(S.errors.length<5)S.errors.push(String(e?.message||e));}
      S.cost.frames++;S.cost.ms+=performance.now()-t0;return out;};
    S.installed=true;return true;
  }
  function publicItem(it){const image=currentImage(it),p=it.panel,zone=S.zone;
    return {id:it.id,zoneId:S.zoneId,district:zone?.district||null,faction:FACTION[it.baseImage]||null,kind:kindOf(it.baseImage),
      image,baseImage:it.baseImage,title:titleOf(it.baseImage),position:{x:p.x,y:p.y,z:p.z},x:p.x,y:p.y,z:p.z,
      normal:{x:p.nx,z:p.nz},width:p.w,height:p.h,hacked:!!S.hacked.get(it.id),hackable:!!COUNTER[it.baseImage],
      pool:CELLS.get(zone?.v52CellId)?.pool||null,building:it.building||null,source:it.source,posterId:it.posterId,fictionalOverlay:it.source==='overlay'||it.source==='wall',
      loaded:S.textures.has(image),failed:S.failed.has(image)};}
  function syncZone(){const z=root.__SOMA__?.zone;if(z&&(z!==S.zone||z.static!==S.static)&&gl())prepare(z);}
  function list(){syncZone();return S.items.map(publicItem);}
  function setHacked(id,on){syncZone();const it=S.items.find(x=>x.id===id);if(!it||!COUNTER[it.baseImage])return false;
    if(on)S.hacked.set(id,true);else S.hacked.delete(id);syncTextures();root.__SOMA_PERF65__?.gate?.invalidate?.();return true;}
  function nearest(maxDistance=8){
    syncZone();const cam=root.__SOMA__?.camera;if(!cam)return null;const lb=G('lineBlocked');
    S.lineOfSight=typeof lb==='function'?'lineBlocked':'none';let best=null,bd=Number(maxDistance)||8;
    for(const it of S.items){const p=it.panel,d=Math.hypot(p.x-cam.x,p.z-cam.z);if(d>bd||!facing(p,cam.x,cam.z))continue;
      const fx=p.x+p.nx*.45,fz=p.z+p.nz*.45;if(typeof lb==='function'&&Math.hypot(fx-cam.x,fz-cam.z)>.3&&lb(cam.x,cam.z,fx,fz))continue;
      best=it;bd=d;}
    return best?publicItem(best):null;
  }
  function snapshot(){syncZone();const g=gl();
    return {owner:'soma-v79-billboards',newPersistenceDomain:false,colliders:0,installed:S.installed,zoneId:S.zoneId,
      count:S.items.length,prepares:S.prepares||0,overlays:S.items.filter(i=>i.source==='overlay').length,skipped:S.skipped.slice(),drawnLastFrame:S.drawn,
      textures:[...S.textures.keys()],maxTextures:MAX_TEXTURES,maxSide:MAX_SIDE,loading:[...S.loading],failed:[...S.failed],
      overBudget:S.overBudget.slice(),enabled:S.enabled,cpuDrawMs:{frames:S.cost.frames,total:+S.cost.ms.toFixed(3)},hacked:[...S.hacked.keys()],lineOfSight:S.lineOfSight,errors:S.errors.slice(),
      approxTextureBytes:S.textures.size*MAX_SIDE*Math.round(MAX_SIDE*2/3)*4*4/3,glContext:!!g,
      note:'Overlays en Marseille réelle : panneaux fictifs posés sur des murs sourcés, sans collision ni relevé.'};}
  // Debug/measurement switch only (not persisted): hides the pass without touching textures.
  function setEnabled(on){S.enabled=!!on;S.cost={frames:0,ms:0};root.__SOMA_PERF65__?.gate?.invalidate?.();return S.enabled;}
  function setup(){if(!install())setTimeout(setup,200);}

  const API=Object.freeze({version:'0.79.0',ART,MAX_TEXTURES,MAX_SIDE,MAX_OVERLAYS,AFFICHES,PUBS,COUNTER,FACTION,POSTER_COUNTERS,
    POOL_IMAGES,poolImages,registerPool,registerBasePool,registerCells,unregisterCells,pools:()=>Object.fromEntries([...POOLS].map(([k,v])=>[k,v.slice()])),
    cells:()=>Object.fromEntries([...CELLS].map(([k,v])=>[k,{pool:v.pool,max:v.max,images:v.images,exclude:[...v.exclude]}])),
    hash,kindOf,pubFor,afficheFor,titleOf,fit,kioskFace,conceptualBillboards,inside,wallSpots,overlayBillboards,quad,facing,scaled,
    list,setHacked,nearest,snapshot,setEnabled});
  root.__SOMA_BILLBOARDS79__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
  else setup();
})(typeof window!=='undefined'?window:globalThis);
