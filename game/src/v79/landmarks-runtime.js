/* SOMA v79 landmarks: places of the game's canon laid over chosen real buildings of the
 * 168 Marseille cells. The real building keeps its OSM identity, footprint, altitudes and
 * collider: only its triangles are collapsed in the cell's static buffer (a reversible
 * render mask) while a FICTIONAL volume is drawn on the same footprint, from the same
 * ground datum to the same height, so collision and display stay consistent. Signs and
 * crowns are holograms (light, no collider) hung above head height. Nothing is saved
 * except one boolean in the native settings owner (state.settings.showRealPlaces), which
 * removes every overlay and restores the real buildings. */
(function(root){
  'use strict';
  const ART='art/illustrations/';
  const VERSION='0.79.0';
  const SETTING='showRealPlaces';
  const MAX_TEXTURES=6,TEX_W=1024,TEX_H=512,DISCOVERY_RADIUS=45,HUD_RADIUS=140,WINDOW_CAP=14000;
  // Facade textures (art/illustrations/texture-facade-<style>.webp, repeatable): one GL texture per style, at most
  // MAX_TEXTURES, scaled to FACADE_SIDE, tiled every FACADE_TILE metres on the wall bodies.
  const FACADE_SIDE=512,FACADE_TILE=12;
  const facadeId=style=>'texture-facade-'+style;
  // Faction accents, contacts and art follow the v79 Codex (district -> faction).
  const FACTIONS=({
    station:{faction:'Cellule NULL',accent:'#59d9d2',contact:'Mireille Cassar',role:'coordination tactique NULL',portrait:'portrait-mireille-cassar',poster:'affiche-cellule-null'},
    couronne:{faction:'SÔMA Concessions',accent:'#f06f60',contact:'Éva Giraud',role:'juriste dissidente',portrait:'portrait-eva-giraud',poster:'affiche-soma-concessions'},
    velours:{faction:'Réseau Velours',accent:'#df5ca4',contact:'Sofia Amari',role:'régisseuse du Réseau Velours',portrait:'portrait-sofia-amari',poster:'affiche-reseau-velours'},
    forge:{faction:'Chirurgiens de Craie',accent:'#ff8b43',contact:'Marin Rojas',role:'délégué des Paluds',portrait:'portrait-marin-rojas',poster:'affiche-chirurgiens-de-craie'},
    port:{faction:'Phocée Libre',accent:'#42d4c6',contact:'Yacine Lacydon',role:'fixeur des quais libres',portrait:'portrait-yacine-lacydon',poster:'affiche-phocee-libre'},
    corniche:{faction:'Directoire Euromed',accent:'#e7ba74',contact:'Ariane Belvédère',role:'médiatrice clinique',portrait:'portrait-ariane-belvedere',poster:'affiche-directoire-euromed'}
  });
  // Facade interpretations (vertex colours of the native shader: a channel >= 1.25 is emissive).
  const STYLES=Object.freeze({
    hall:{wall:[.17,.22,.24],trim:[.30,.35,.36],roof:[.11,.13,.14],floor:5.2,plinth:4.2,win:[2.6,2.4],spacing:3.4,fins:0,lit:.55},
    tower:{wall:[.17,.13,.16],trim:[.26,.20,.23],roof:[.08,.08,.09],floor:3.6,plinth:6,win:[1.2,2.5],spacing:1.6,fins:4.8,lit:.38},
    civic:{wall:[.46,.42,.36],trim:[.60,.56,.48],roof:[.20,.19,.18],floor:4.2,plinth:3.6,win:[1.2,2.2],spacing:3.2,fins:0,lit:.45},
    vault:{wall:[.12,.12,.14],trim:[.22,.22,.25],roof:[.09,.09,.10],floor:3.4,plinth:2.4,win:[0,0],spacing:4,fins:2.2,lit:0},
    warehouse:{wall:[.30,.20,.22],trim:[.40,.30,.30],roof:[.14,.12,.13],floor:3.8,plinth:3.2,win:[1.6,1.8],spacing:2.8,fins:0,lit:.6},
    clinic:{wall:[.58,.58,.55],trim:[.70,.68,.62],roof:[.22,.23,.24],floor:3.5,plinth:3.5,win:[1.5,1.6],spacing:2.4,fins:0,lit:.5}
  });
  /* Canon places (conceptual zones keep their own titles and stories in the cyberspace).
   * target: OSM id of the real building recovered; cell: real cell carrying sign and E point. */
  const LANDMARKS=([
    {id:'station-zero',art:'lieu-station-zero',name:'Station Zéro',district:'station',zone:'station-exterior',style:'hall',
     target:'osm/way/67708158',realName:'Gare de Marseille-Saint-Charles',cell:'V52-MC-14',
     lore:'Les quais réquisitionnés de Saint-Charles sont devenus le refuge de ceux qui ont effacé leur bail. Ici, la Cellule NULL accueille, répare, et rend aux corps un nom qui n’appartient à aucun contrat. Les trains ne partent plus ; les gens, si.'},
    {id:'siege-soma',art:'lieu-siege-soma',name:'Siège de SÔMA Concessions',district:'couronne',zone:'couronne-exterior',style:'tower',
     target:'osm/way/613859001',realName:'Tour La Marseillaise',cell:'V52-MC-W03-N06',
     lore:'La plus haute tour de la Couronne Phocéenne. Trente-deux étages de baux somatiques : chaque fenêtre éclairée gère un corps loué, chaque étage vide attend une reprise. La direction n’y reçoit personne ; elle y signe.'},
    {id:'cadastre-corps',art:'lieu-cadastre-corps',name:'Cadastre des corps',district:'couronne',zone:'couronne-low',style:'vault',
     target:'osm/way/68941860',realName:'Archives et bibliothèque départementales Gaston Defferre',cell:'V52-MC-W03-N06',
     lore:'Le registre où chaque corps sous bail est inscrit comme une parcelle : surface, durée, rendement. C’est ici qu’Éva Giraud a retrouvé les relevés des rues réelles dont SÔMA se sert pour faire tourner Néo-Massilia.'},
    {id:'chambre-recours',art:'lieu-chambre-recours',name:'Chambre Civique des Recours',district:'couronne',zone:'couronne-annex',style:'civic',
     target:'osm/way/69136185',realName:'Palais de justice',cell:'V52-MC-W01-S03',
     lore:'Audiences publiques, médiation et contestation des licences. Le dernier endroit où un bail peut être lu à voix haute devant témoins — et le seul que SÔMA ne peut pas acheter sans que cela se voie.'},
    {id:'noyau-venus',art:'lieu-noyau-venus',name:'Noyau VÉNUS',district:'couronne',zone:'couronne-social',style:'vault',
     target:'osm/way/68940404',realName:'Digital Realty MRS1',cell:'V52-MC-W01-N06',
     lore:'Des salles froides sans fenêtres où tourne VÉNUS, l’administration qui tient la simulation. Personne n’y travaille ; tout le monde en dépend. Le bourdonnement des serveurs couvre celui de la ville qu’ils rêvent.'},
    {id:'docks-velours',art:'lieu-docks-velours',name:'Docks de Velours',district:'velours',zone:'velours-exterior',style:'warehouse',
     target:'osm/relation/1069945',realName:'Les Docks Village',cell:'V52-MC-W03-N04',
     lore:'Les entrepôts de la Joliette reconvertis en théâtres et ateliers. Le Réseau Velours y défend les droits somatiques des artistes adultes : ici, un consentement se vérifie, se retire, et ne se loue pas.'},
    {id:'refuge-noms',art:'lieu-refuge-noms',name:'Refuge des Noms',district:'station',zone:'station-interiorB',style:'warehouse',
     target:'osm/way/68949586',realName:'Friche de la Belle de Mai',cell:'V52-MC-E04-N05',
     lore:'Le repaire de la Cellule NULL derrière les voies. Des familles sans bail y dorment sous des noms d’emprunt ; les archives des personnes effacées y sont recopiées à la main, loin de tout réseau.'},
    {id:'clinique-craies',art:'lieu-clinique-craies',name:'Clinique des Craies',district:'forge',zone:'forge-interiorB',style:'warehouse',
     target:'osm/relation/1083608',realName:'Rotonde Pautrier',cell:'V52-MC-E06-N05',
     lore:'Dans l’ancienne rotonde ferroviaire, les Chirurgiens de Craie reconstruisent les prothèses que SÔMA a reprises. Chirurgie hors licence, pièces de réemploi, et une règle : personne ne repart avec une dette.'},
    {id:'criee-lacydon',art:'lieu-criee-lacydon',name:'Halle de la Criée Haute',district:'port',zone:'port-annex',style:'civic',
     target:'osm/way/70058140',realName:'La Criée',cell:'V52-MC-W03-S03',
     lore:'Le marché du Lacydon sous l’ancienne halle aux poissons : enchères, chambres froides et coopérative des petits bateaux. Phocée Libre y fixe le prix de ce que la mer donne encore, avant que les concessions ne le fassent.'},
    {id:'clinique-belvedere',art:'lieu-clinique-belvedere',name:'Clinique Belvédère',district:'corniche',zone:'corniche-interiorA',style:'clinic',
     target:'osm/relation/2725425',realName:'Hôpital Européen',cell:'V52-MC-W02-N05',
     lore:'La clinique du Directoire Euromed. Les soins y sont excellents et certifiés, pour ceux dont le dossier mérite d’être soigné. À l’accueil, on vérifie la solvabilité avant le pouls.'}
  ]);
  const BY_TARGET=Object.fromEntries(LANDMARKS.map(l=>[l.target,l]));
  const BY_ID=Object.fromEntries(LANDMARKS.map(l=>[l.id,l]));
  /* Other v79 runtimes add their own places with the same rule (e.g. the Passage Hikari). Must run
   * before the target cells are built (recording happens while a cell builds). Optional fields:
   * jp (second sign line), dive:false (no cyberspace zone), signOnly:true (shop sign on the real
   * building: nothing masked, no fictional volume, no crown), choices(lm) -> extra fiche choices,
   * lines(lm) -> extra fiche lines, ops(lm) -> operation rows for fiche and Codex. */
  function register(places,factions){
    for(const [k,f] of Object.entries(factions||{})){
      if(FACTIONS[k])continue;
      if(!f||!/^#[0-9a-f]{6}$/i.test(f.accent||'')||!f.faction||!f.contact||!f.portrait)throw new TypeError('Faction de lieu invalide : '+k);
      FACTIONS[k]=Object.freeze({...f});
    }
    const added=[];
    for(const raw of places||[]){
      const lm=Object.freeze({...raw});
      if(!lm.id||BY_ID[lm.id]||!/^osm\/(way|relation)\/\d+$/.test(lm.target||'')||BY_TARGET[lm.target]||!/^V52-MC-/.test(lm.cell||'')||
        !FACTIONS[lm.district]||!STYLES[lm.style]||!lm.name||!lm.realName)throw new TypeError('Lieu invalide : '+(lm.id||'?'));
      LANDMARKS.push(lm);BY_ID[lm.id]=lm;BY_TARGET[lm.target]=lm;added.push(lm.id);
    }
    return added;
  }

  // ---------------------------------------------------------------- pure helpers
  function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function hash(text){let h=2166136261;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
  function hex(c){const n=parseInt(String(c).slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];}
  function mul(c,k){return [c[0]*k,c[1]*k,c[2]*k];}
  function landmarkFor(id,anchorId){return BY_TARGET[id]||BY_TARGET[anchorId]||null;}
  function showReal(settings){return !!(settings&&settings[SETTING]===true);}
  /* Render mask: every vertex of [start,end) is moved onto the first one (zero-area
   * triangles are not rasterised). Returns the original floats for an exact restore. */
  function collapseRange(arr,start,end){
    if(!(start>=0&&end>start&&end<=arr.length&&(end-start)%9===0))return null;
    const backup=arr.slice(start,end),x=arr[start],y=arr[start+1],z=arr[start+2];
    for(let i=start;i<end;i+=9){arr[i]=x;arr[i+1]=y;arr[i+2]=z;}
    return backup;
  }
  function restoreRange(arr,start,backup){if(!backup||start+backup.length>arr.length)return false;arr.set?arr.set(backup,start):backup.forEach((v,i)=>{arr[start+i]=v;});return true;}
  const f32=typeof Math.fround==='function'?Math.fround:(v=>v);
  function fingerprint(arr,start,end){return [arr[start],arr[start+1],arr[start+2],arr[end-9],arr[end-8],arr[end-7]].map(Number);}
  function sameFingerprint(arr,range){
    if(!(range.end<=arr.length))return false;const now=fingerprint(arr,range.start,range.end);
    return now.every((v,i)=>v===f32(range.fp[i])||Math.abs(v-range.fp[i])<1e-4);
  }
  function inRings(rings,x,z){let c=false;for(const ring of rings||[])for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [xi,zi]=ring[i],[xj,zj]=ring[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c;}return c;}
  function cross(a,b,c){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];}
  /* Geometry writer with the native vertex layout (pos3, normal3, colour3), front faces
   * oriented like the native builder: the cross product follows the wanted normal. */
  function writer(){
    const v=[];
    function tri(a,b,c,n,col){const g=cross(a,b,c);if(g[0]*n[0]+g[1]*n[1]+g[2]*n[2]<0){const t=b;b=c;c=t;}
      for(const p of [a,b,c])v.push(p[0],p[1],p[2],n[0],n[1],n[2],col[0],col[1],col[2]);}
    function quad(a,b,c,d,n,col){tri(a,b,c,n,col);tri(a,c,d,n,col);}
    return {v,tri,quad};
  }
  /* A wall strip [u0,u1] (metres along the wall) x [y0,y1], pushed `off` along the outward normal. */
  function strip(w,wall,u0,u1,y0,y1,off,col){
    const {a,t,n}=wall,ox=n[0]*off,oz=n[2]*off,P=(u,y)=>[a[0]+t[0]*u+ox,y,a[1]+t[1]*u+oz];
    w.quad(P(u0,y0),P(u1,y0),P(u1,y1),P(u0,y1),n,col);
  }
  function wallsOf(mesh){
    const out=[];
    for(const seg of mesh.walls||[]){
      const [a,b]=seg;if(!a||!b)continue;const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(!(len>.05))continue;
      const t=[dx/len,dz/len];let n=[t[1],0,-t[0]];
      const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(inRings(mesh.rings,mx+n[0]*.05,mz+n[2]*.05))n=[-n[0],0,-n[2]];
      out.push({a,b,t,n,len,mid:[mx,mz]});
    }
    return out;
  }
  /* The fictional volume of one fragment: same footprint walls (4 cm outside, ends overlapped
   * to close corners), from the lowest ground under the walls to the source height, roof on
   * the same triangles. Facade details are coplanar strips a few cm further out. */
  /* The wall bodies come first in the returned array (`bodyFloats` floats): they are the faces that receive the
   * facade texture of the style; details and roof follow and keep their vertex colours. */
  function overlayGeometry(frag,lm){
    const st=STYLES[lm.style]||STYLES.civic,acc=hex(FACTIONS[lm.district]?.accent||'#59d9d2'),w=writer(),body=writer();
    const yb=frag.bottom,yt=frag.top;if(!(yt>yb+1))return Object.assign(new Float32Array(0),{bodyFloats:0});
    const glow=mul(acc,1.65),dim=mul(acc,.55),warm=[1.3,.84,.4],dark=[.06,.09,.11];
    const wallCol=st.wall.map((c,i)=>c*.82+acc[i]*.1);let windows=0;
    for(const wall of wallsOf(frag.mesh)){
      const L=wall.len,e=.06;
      strip(body,wall,-e,L+e,yb,yt,.04,wallCol);
      if(L<1.2)continue;
      const plinthTop=Math.min(yt-.6,frag.base+st.plinth);
      if(plinthTop>yb+.3)strip(w,wall,0,L,yb,plinthTop,.07,st.trim);
      if(plinthTop>yb+.3)strip(w,wall,0,L,plinthTop-.16,plinthTop,.1,glow);
      strip(w,wall,0,L,yt-.45,yt,.09,glow); // crown band at the cornice
      let k=0;
      for(let y=plinthTop+st.floor;y<yt-1.2;y+=st.floor,k++){
        strip(w,wall,0,L,y-.08,y+.06,.08,k%3===2?glow:dim);
        if(!(st.win[0]>0)||L<st.spacing)continue;
        const slots=Math.floor(L/st.spacing),pad=(L-slots*st.spacing)/2;
        for(let s=0;s<slots&&windows<WINDOW_CAP;s++,windows++){
          const u=pad+s*st.spacing+(st.spacing-st.win[0])/2,lit=(hash(lm.id+':'+k+':'+s+':'+Math.round(wall.mid[0]))%100)/100<st.lit;
          const y0=y-st.floor+(st.floor-st.win[1])*.55,y1=Math.min(y0+st.win[1],y-.2);
          if(y0>plinthTop&&y1>y0)strip(w,wall,u,u+st.win[0],y0,y1,.09,lit?warm:dark);
        }
      }
      if(st.fins>0)for(let u=st.fins/2;u<L-.3;u+=st.fins)strip(w,wall,u-.09,u+.09,plinthTop,yt-.45,.12,u%(st.fins*3)<st.fins?glow:dim);
      strip(w,wall,-.02,.22,yb,yt,.1,dim);strip(w,wall,L-.22,L+.02,yb,yt,.1,dim);
    }
    const up=[0,1,0];
    for(const t of frag.mesh.triangles||[]){if(t.length<3)continue;w.tri([t[0][0],yt+.03,t[0][1]],[t[1][0],yt+.03,t[1][1]],[t[2][0],yt+.03,t[2][1]],up,st.roof);}
    const out=new Float32Array(body.v.length+w.v.length);out.set(body.v,0);out.set(w.v,body.v.length);
    return Object.assign(out,{bodyFloats:body.v.length});
  }
  /* Draw ranges (in vertices) of one overlayGeometry part placed at `first`: the wall bodies carry the style (textured),
   * the rest is drawn with its vertex colours only. Empty ranges are dropped. */
  function drawRanges(first,count,body,style){
    const b=Math.max(0,Math.min(count,body|0));
    return [{first,count:b,style},{first:first+b,count:count-b,style:null}].filter(r=>r.count>0);
  }
  /* Sign wall: the longest wall whose outside is free (probe() true = walkable, outside other
   * buildings). Returns {wall, stand:[x,z]} with the E point 1.6–4 m in front of the wall. */
  function chooseSignWall(mesh,probe){
    let best=null;
    for(const wall of wallsOf(mesh)){
      if(wall.len<5)continue;
      let stand=null;for(const d of [1.6,2.4,3.2,4])
        {const x=wall.mid[0]+wall.n[0]*d,z=wall.mid[1]+wall.n[2]*d;if(probe(x,z)){stand=[x,z];break;}}
      if(!stand)continue;const score=wall.len+(probe(wall.mid[0]+wall.n[0]*9,wall.mid[1]+wall.n[2]*9)?6:0);
      if(!best||score>best.score)best={wall,stand,score};
    }
    return best;
  }
  /* ground: street ground in front of the wall (NGF). The sign's lower edge stays >= 3.4 m
   * above it; it shrinks rather than rising above the cornice of a low building. */
  function signPanel(wall,ground,top){
    let w=Math.max(4,Math.min(wall.len*.6,18));const room=top-.4-(ground+3.4);if(room<w/4)w=Math.max(4,room*4);
    const h=w/4,bottom=Math.max(ground+3.4,Math.min(ground+5.5,top-h-.4));
    return {x:wall.mid[0]+wall.n[0]*.55,z:wall.mid[1]+wall.n[2]*.55,y:bottom+h/2,nx:wall.n[0],nz:wall.n[2],w,h};
  }
  function crownPanel(frag){
    let sx=0,sz=0,n=0,minx=Infinity,maxx=-Infinity,minz=Infinity,maxz=-Infinity;
    for(const [x,z] of frag.mesh.rings?.[0]||[]){sx+=x;sz+=z;n++;minx=Math.min(minx,x);maxx=Math.max(maxx,x);minz=Math.min(minz,z);maxz=Math.max(maxz,z);}
    if(!n)return null;const span=Math.min(maxx-minx,maxz-minz),w=Math.max(8,Math.min(span*.9,40)),h=w/4;
    return {x:sx/n,z:sz/n,y:frag.top+1.6+h/2,w,h};
  }
  /* Operations and contracts that send the player to the landmark's conceptual zone. */
  function operationsFor(zoneId,ops,contracts){
    const out=[];
    for(const op of ops||[])(op.steps||[]).forEach((s,i)=>{if(s.zone===zoneId)out.push({kind:'operation',id:op.id,title:op.title,step:i+1,label:s.label});});
    for(const c of contracts||[]){
      (c.steps||[]).forEach((z,i)=>{if(z===zoneId)out.push({kind:'contract',id:c.id,title:c.title,step:i+1,label:c.stepLabels?.[i]||''});});
      if(c.deskZone===zoneId)out.push({kind:'contract',id:c.id,title:c.title,step:0,label:'Remise au bureau des contrats'});
    }
    return out;
  }
  function operationLine(o){return (o.kind==='operation'?'Opération':'Contrat')+` « ${o.title} » — `+(o.step?`étape ${o.step} : `:'')+o.label;}
  function zoneTitle(zones,id){return zones?.[id]?.title||id;}
  function codexHTML(rows,real){
    const lines=rows.map(r=>`<li><b style="color:${esc(r.accent)}">${esc(r.name)}</b> · ${esc(r.faction)}<br>
<small>Cellule réelle ${esc(r.cell)} · ${r.signOnly?'Enseigne sur':'Recouvre'} : ${esc(r.realName)} (${esc(r.target)})${r.zoneTitle?` · Cyberespace : ${esc(r.zoneTitle)}`:''}</small>${r.ops.length?`<br><small>${r.ops.map(o=>esc(operationLine(o))).join('<br>')}</small>`:''}</li>`).join('');
    return `<h3>Lieux de Néo-Massilia sur Marseille réelle</h3>
<p>Ces lieux du canon recouvrent des bâtiments réels choisis dans les 168 cellules du centre. Ce sont des <b>surcouches de fiction</b> : le bâtiment réel garde son identité OpenStreetMap, son emprise, ses altitudes et sa collision ; seul son rendu est remplacé.</p>
<p>${real?'<b>Lieux réels affichés</b> : les surcouches sont retirées.':'Les surcouches sont affichées.'} <button type="button" data-v79-landmarks-toggle>${real?'Afficher les lieux de fiction':'Afficher les lieux réels'}</button></p>
<ul>${lines}</ul>
<p class="note">Façades, enseignes et couronnements sont des interprétations fictives ; aucune donnée source n’est modifiée. Approchez un lieu et appuyez sur E pour sa fiche.</p>`;
  }
  function diveRefusal(s){
    if(s.busy)return 'Une transition est déjà en cours.';
    if(!s.alive)return 'Transition impossible dans cet état.';
    if(s.driving)return 'Sortez normalement du véhicule avant la transition.';
    return '';
  }

  // ---------------------------------------------------------------- browser side
  const S={installed:false,errors:[],zones:new Map(),gl:{},textures:new Map(),facades:new Map(),images:new Map(),failed:new Set(),drawnTextured:0,
    discovered:new Set(),real:false,drawnVolumes:0,drawnHolograms:0,maskedRanges:0,lastMode:null,refreshes:0,busy:false};
  const GLOBALS={renderer:()=>typeof renderer!=='undefined'?renderer:undefined,M4:()=>typeof M4!=='undefined'?M4:undefined,
    currentFovRadians:()=>typeof currentFovRadians!=='undefined'?currentFovRadians:undefined,
    v44RenderCamera:()=>typeof v44RenderCamera!=='undefined'?v44RenderCamera:undefined};
  function G(n){try{return GLOBALS[n]();}catch{return undefined;}}
  const ev=name=>{try{return (0,eval)(name);}catch{return undefined;}};
  function err(e){if(S.errors.length<8)S.errors.push(String(e?.message||e));}
  const soma=()=>root.__SOMA__;
  function settings(){return soma()?.state?.settings||null;}

  /* OSM convention: building:part features (and smaller outlines) drawn inside the chosen
   * outline belong to it. Index per source record, in Lambert-93 (soma:mesh53 rings). */
  function centroid(ring){let x=0,y=0;for(const q of ring){x+=q[0];y+=q[1];}return [x/ring.length,y/ring.length];}
  function ringsOf(p){return (p?.['soma:mesh53']||[]).map(m=>m.ringsL93||[]).filter(r=>r.length&&r[0].length>2);}
  function partsIndex(record){
    const out=new Map(),features=record?.featureCollection?.features||[],targets=[];
    for(const f of features){const lm=BY_TARGET[f.id];if(lm&&f.properties?.['soma:layer']==='buildings')
      targets.push({lm,rings:ringsOf(f.properties),area:(f.properties['soma:mesh53']||[]).reduce((s,m)=>s+(m.areaM2||0),0)});}
    if(!targets.length)return out;
    for(const f of features){const p=f.properties||{};if(p['soma:layer']!=='buildings'||BY_TARGET[f.id])continue;
      const rings=ringsOf(p);if(!rings.length)continue;const c=centroid(rings[0][0]),area=(p['soma:mesh53']||[]).reduce((s,m)=>s+(m.areaM2||0),0);
      for(const t of targets)if((p['building:part']||area<t.area)&&t.rings.some(r=>inRings(r,c[0],c[1]))){out.set(f.id,t.lm);break;}}
    return out;
  }
  const PARTS=new WeakMap();
  function partOf(z,id){const r=z?.v50Record;if(!r)return null;let m=PARTS.get(r);if(!m){m=partsIndex(r);PARTS.set(r,m);}return m.get(id)||null;}
  // Recording: the outermost building call of a real cell notes the vertex range it wrote.
  let depth=0;
  function record(z,g,p,id,partIndex,mesh,fn){
    if(depth>0||!z?.v52District||!g||!Array.isArray(g.v))return fn();
    const anchor=root.__SOMA_PARTS69__?.anchorId?.(z,p,id),own=landmarkFor(id,anchor),lm=own||partOf(z,id);if(!lm)return fn();
    depth++;const start=g.v.length,fpStart=(z.v50Footprints||[]).length;let out;
    try{out=fn();}finally{depth--;}
    try{
      const end=g.v.length;let info=z.__lm79;
      if(!info||info.g!==g)info=z.__lm79={g,ranges:[],frags:[],static:null,masked:false};
      const fps=(z.v50Footprints||[]).slice(fpStart).filter(f=>f.sourceId===id);
      if(end>start&&!lm.signOnly)info.ranges.push({landmark:lm.id,sourceId:id,start,end,fp:fingerprint(g.v,start,end)});
      // Mask as soon as the cell's build task ends, instead of waiting for the next 250 ms tick.
      if(end>start&&!lm.signOnly&&!S.syncQueued){S.syncQueued=true;queueMicrotask(()=>{S.syncQueued=false;try{syncMask();}catch(e){err(e);}});}
      const m=typeof mesh==='function'?mesh():mesh;
      if(m&&fps.length){
        const T=root.__SOMA_TERRAIN56__,active=!!T?.activeFor?.(z),datum=active?T.buildingDatum?.(z,p,id):null;
        let low=Infinity;if(active)for(const ring of m.rings||[])for(const [x,zz] of ring){const h=T.ground(z,x,zz);if(Number.isFinite(h))low=Math.min(low,h);}
        const base=Number.isFinite(datum?.base)?datum.base:0,ground=Number.isFinite(low)?low:base;
        const height=Math.max(...fps.map(f=>f.height)),minHeight=Math.min(...fps.map(f=>f.minHeight||0));
        info.frags.push({landmark:lm.id,sourceId:id,role:own?'target':'part',realName:own?(p?.name||null):null,mesh:m,base,ground,
          bottom:minHeight>0?base+minHeight:ground-.3,top:base+height,height,minHeight});
      }
    }catch(e){err(e);}
    return out;
  }
  function installRecorders(){
    const T=root.__SOMA_TERRAIN56__,A=root.__SOMA_ARCH68__;
    if(!T||typeof T.building!=='function'||!A||typeof A.render!=='function')return false;
    const tb=T.building,ar=A.render;
    T.building=function(z,g,mesh,p,id,fn){return record(z,g,p,id,0,mesh,()=>tb.apply(this,arguments));};
    // Cells without terrain go straight to the architecture renderer: rebuild its mesh there.
    A.render=function(z,g,rings,p,sourceId,index,partIndex,helpers){
      const mesh=()=>{try{return helpers?.geometryMesh53?.(z,rings,p,partIndex)||null;}catch{return null;}};
      if(depth>0)return ar.apply(this,arguments);
      return record(z,g,p,sourceId,partIndex,mesh,()=>ar.apply(this,arguments));
    };
    return true;
  }

  // Masking: applied to each built real cell's static buffer, reversibly.
  function realZones(){const m=root.__SOMA_V52__?.zones?.();return m?[...m.values()]:[];}
  function syncMask(){
    const want=!S.real;let changed=[];
    for(const z of realZones()){
      const info=z.__lm79;if(!info||!z.static||!info.ranges.length)continue;
      if(info.static!==z.static){info.static=z.static;info.masked=false;info.backups=null;
        info.valid=info.ranges.every(r=>sameFingerprint(z.static,r));if(!info.valid)err('Plage non retrouvée : '+z.id);}
      if(!info.valid||info.masked===want)continue;
      if(want){info.backups=info.ranges.map(r=>collapseRange(z.static,r.start,r.end));info.masked=true;}
      else{info.ranges.forEach((r,i)=>restoreRange(z.static,r.start,info.backups?.[i]));info.masked=false;info.backups=null;}
      changed.push(z);
    }
    if(changed.length){
      const P=root.__SOMA_PERF65__;for(const z of changed)P?.markDirty?.(z);
      const zone=soma()?.zone,r=G('renderer');
      if(zone?.v52District){if(!root.__SOMA_V54__?.refreshScene?.(true)&&changed.includes(zone)&&r)r.uploadStatic(zone.static);}
      S.refreshes++;P?.gate?.invalidate?.();
    }
    S.maskedRanges=realZones().reduce((n,z)=>n+(z.__lm79?.masked?z.__lm79.ranges.length:0),0);
  }

  // Per-zone GPU data for the fictional volumes and the signs of the primary cell.
  function zoneData(z){
    let d=S.zones.get(z);const info=z.__lm79;
    if(d&&d.info===info&&d.static===z.static)return d;
    if(d)freeZone(z);
    d={info,static:z.static,buffer:null,count:0,signs:[],landmarks:new Set(),ranges:[]};S.zones.set(z,d);
    if(!info?.frags.length)return d;
    const parts=[];
    for(const lm of LANDMARKS){
      const all=info.frags.filter(f=>f.landmark===lm.id);if(!all.length)continue;d.landmarks.add(lm.id);if(lm.signOnly)continue;
      // Parts inside the outline raise its volume (their colliders lie inside the outline's).
      const targets=all.filter(f=>f.role==='target'),top=Math.max(...all.map(f=>f.top));
      for(const f of targets.length?targets:all)parts.push({v:overlayGeometry({...f,top},lm),style:lm.style});
    }
    const n=parts.reduce((s,p)=>s+p.v.length,0),all=new Float32Array(n);let at=0;
    for(const p of parts){all.set(p.v,at);d.ranges.push(...drawRanges(at/9,p.v.length/9,(p.v.bodyFloats||0)/9,p.style));at+=p.v.length;}
    const g=G('renderer')?.gl;
    if(g&&n){ensurePrograms(g);d.buffer=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,d.buffer);g.bufferData(g.ARRAY_BUFFER,all,g.STATIC_DRAW);d.count=n/9;}
    // Signs, crowns and the E point live in the landmark's designated cell only.
    for(const lm of LANDMARKS){
      if(z.v52CellId!==lm.cell)continue;const all=info.frags.filter(f=>f.landmark===lm.id),frags=all.filter(f=>f.role==='target');if(!frags.length)continue;
      const main={...frags.reduce((a,b)=>(b.mesh.area||0)>(a.mesh.area||0)?b:a),top:Math.max(...all.map(f=>f.top))};
      const probe=(x,zz)=>!inRings(main.mesh.rings,x,zz)&&!soma()?.blockedIn?.(z.id,x,zz,.38);
      const pick=chooseSignWall(main.mesh,probe);
      d.signs.push({landmark:lm.id,realName:main.realName,sourceId:main.sourceId,sign:pick?signPanel(pick.wall,groundAt(z,pick.stand[0],pick.stand[1],main.ground),main.top):null,
        stand:pick?pick.stand:null,crown:lm.signOnly?null:crownPanel(main),ground:main.ground,top:main.top,bottom:main.bottom,height:main.height});
    }
    return d;
  }
  function groundAt(z,x,y,fallback){const T=root.__SOMA_TERRAIN56__;if(!T?.activeFor?.(z))return 0;const h=T.ground(z,x,y);return Number.isFinite(h)?h:fallback;}
  function freeZone(z){const d=S.zones.get(z),g=G('renderer')?.gl;if(d?.buffer&&g)g.deleteBuffer(d.buffer);S.zones.delete(z);}
  function visibleZones(){
    const active=soma()?.zone;if(!active?.v52District)return [];
    const shift=root.__SOMA_V54__?.metricShift,out=[];
    for(const z of realZones()){
      if(!z.static||!z.__lm79?.frags?.length)continue;
      if(z!==active&&(!(Math.abs(z.v52GridX-active.v52GridX)<=1&&Math.abs(z.v52GridY-active.v52GridY)<=1)||!shift||!z.v50Record||!active.v50Record))continue;
      const s=z===active?[0,0]:shift(active.v50Record,z.v50Record);out.push({z,shift:s});
    }
    return out;
  }

  // ---- textures (name, faction and logo rasterised locally; logo optional)
  function logoImage(district){
    if(S.images.has(district))return S.images.get(district);
    const img=new Image();img.decoding='async';img.src=ART+'logo-'+district+'.webp';S.images.set(district,img);
    img.decode().then(()=>{for(const [id,t] of S.textures)if(BY_ID[id].district===district)t.stale=true;root.__SOMA_PERF65__?.gate?.invalidate?.();})
      .catch(()=>S.failed.add('logo-'+district));
    return img;
  }
  function paint(lm){
    const c=document.createElement('canvas');c.width=TEX_W;c.height=TEX_H;const x=c.getContext('2d'),f=FACTIONS[lm.district],acc=f.accent;
    const img=logoImage(lm.district),logo=img.complete&&img.naturalWidth>0?img:null;
    // Upper half: street sign. Lower half: crown hologram.
    x.fillStyle='rgba(4,12,18,.78)';x.fillRect(0,0,TEX_W,256);x.strokeStyle=acc;x.lineWidth=8;x.strokeRect(6,6,TEX_W-12,244);
    x.shadowColor=acc;x.shadowBlur=18;
    if(logo)x.drawImage(logo,26,28,200,200);
    x.fillStyle='#f1f7f6';x.textBaseline='middle';x.textAlign='left';
    let size=82;x.font=`700 ${size}px system-ui,sans-serif`;const room=TEX_W-(logo?260:50)-30;
    while(x.measureText(lm.name.toUpperCase()).width>room&&size>40){size-=4;x.font=`700 ${size}px system-ui,sans-serif`;}
    if(lm.jp){
      // Bilingual sign: Japanese line first (CJK system font), French name below.
      x.font=`700 76px "Noto Sans CJK JP","IPAGothic","WenQuanYi Zen Hei",system-ui,sans-serif`;x.fillText(lm.jp,logo?250:40,80);
      size=60;x.font=`700 ${size}px system-ui,sans-serif`;while(x.measureText(lm.name.toUpperCase()).width>room&&size>32){size-=4;x.font=`700 ${size}px system-ui,sans-serif`;}
      x.fillText(lm.name.toUpperCase(),logo?250:40,158);
      x.font='600 28px system-ui,sans-serif';x.fillStyle=acc;x.fillText(f.faction,logo?252:42,214);
    }else{
    x.fillText(lm.name.toUpperCase(),logo?250:40,108);
    x.font='600 34px system-ui,sans-serif';x.fillStyle=acc;x.fillText(f.faction,logo?252:42,190);
    }
    x.shadowBlur=26;x.textAlign='center';
    if(logo){x.globalAlpha=.85;x.drawImage(logo,TEX_W/2-75,262,150,150);x.globalAlpha=1;}
    size=64;x.font=`800 ${size}px system-ui,sans-serif`;while(x.measureText(lm.name.toUpperCase()).width>TEX_W-40&&size>30){size-=4;x.font=`800 ${size}px system-ui,sans-serif`;}
    x.fillStyle=acc;x.fillText(lm.name.toUpperCase(),TEX_W/2,logo?460:384);
    if(lm.jp&&!logo){x.font=`700 72px "Noto Sans CJK JP","IPAGothic","WenQuanYi Zen Hei",system-ui,sans-serif`;x.fillText(lm.jp,TEX_W/2,300);}
    return {canvas:c,logo:!!logo};
  }
  function texture(lm){
    const g=G('renderer')?.gl;if(!g)return null;let t=S.textures.get(lm.id);
    if(t&&!t.stale){t.used=performance.now();return t.tex;}
    if(!t){if(S.textures.size>=MAX_TEXTURES){const old=[...S.textures.entries()].sort((a,b)=>a[1].used-b[1].used)[0];g.deleteTexture(old[1].tex);S.textures.delete(old[0]);}
      t={tex:g.createTexture(),used:0};S.textures.set(lm.id,t);}
    const p=paint(lm);g.bindTexture(g.TEXTURE_2D,t.tex);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,p.canvas);g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
    t.stale=false;t.logo=p.logo;t.used=performance.now();return t.tex;
  }

  /* Facade texture of a style: the image is decoded once, uploaded once (scaled to FACADE_SIDE, repeat wrap) and kept
   * while a visible place uses the style. null while loading or after an error (vertex-colour look). */
  function facadeTexture(g,style){
    const id=facadeId(style);if(S.failed.has(id))return null;
    let e=S.facades.get(style);
    if(!e){
      if(S.facades.size>=MAX_TEXTURES){const old=[...S.facades.entries()].sort((a,b)=>a[1].used-b[1].used)[0];if(old[1].tex)g.deleteTexture(old[1].tex);S.facades.delete(old[0]);}
      e={img:new Image(),tex:null,ready:false,used:0};S.facades.set(style,e);e.img.decoding='async';e.img.src=ART+id+'.webp';
      e.img.decode().then(()=>{e.ready=true;root.__SOMA_PERF65__?.gate?.invalidate?.();})
        .catch(()=>{S.failed.add(id);if(S.facades.get(style)===e)S.facades.delete(style);});
    }
    e.used=performance.now();
    if(!e.tex&&e.ready){
      const k=Math.min(1,FACADE_SIDE/Math.max(e.img.naturalWidth,e.img.naturalHeight)),c=document.createElement('canvas');
      c.width=Math.max(1,Math.round(e.img.naturalWidth*k));c.height=Math.max(1,Math.round(e.img.naturalHeight*k));c.getContext('2d').drawImage(e.img,0,0,c.width,c.height);
      const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c);g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.REPEAT);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.REPEAT);
      e.tex=t;e.img=null;
    }
    return e.tex;
  }

  // ---- GL programs
  function ensurePrograms(g){
    if(S.gl.vol)return;
    const sh=(type,src)=>{const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error('Landmark shader: '+g.getShaderInfoLog(s));return s;};
    const prog=(vs,fs,attrs)=>{const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,vs));g.attachShader(p,sh(g.FRAGMENT_SHADER,fs));
      attrs.forEach((a,i)=>g.bindAttribLocation(p,i,a));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('Landmark shader: '+g.getProgramInfoLog(p));return p;};
    // Same lighting, emission and fog rules as the native static shader.
    S.gl.vol=prog(`#version 300 es
precision highp float;in vec3 aPos;in vec3 aNormal;in vec3 aColor;uniform mat4 vp;uniform vec3 shift;uniform vec3 cam;uniform vec3 light;uniform float fog;out vec3 col;out float vf;out vec3 wp;out vec3 vn;out float vli;
void main(){vec3 p=aPos+shift;gl_Position=vp*vec4(p,1.);float li=max(0.,dot(normalize(aNormal),normalize(light)))*.56+.46;float e=step(1.25,max(aColor.r,max(aColor.g,aColor.b)));
col=mix(aColor*li,clamp(aColor,0.,1.),e);float d=distance(cam,p);vf=1.-exp(-fog*fog*d*d);wp=p;vn=aNormal;vli=li;}`,`#version 300 es
precision highp float;in vec3 col;in float vf;in vec3 wp;in vec3 vn;in float vli;uniform vec3 fogColor;uniform sampler2D tex;uniform float texMix;uniform float tile;out vec4 o;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 uv=vec2(abs(vn.x)>abs(vn.z)?wp.z:wp.x,-wp.y)/tile;vec3 b=mix(col,texture(tex,uv).rgb*vli*.82+col*.28,texMix);
vec3 c=b*(.94+h(floor(wp.xz*5.)+floor(wp.y*3.))*.09);o=vec4(mix(c,fogColor,clamp(vf,0.,.94)),1.);}`,['aPos','aNormal','aColor']);
    S.gl.volLoc=Object.fromEntries(['vp','shift','cam','light','fog','fogColor','tex','texMix','tile'].map(n=>[n,g.getUniformLocation(S.gl.vol,n)]));
    S.gl.holo=prog(`#version 300 es
precision highp float;in vec3 p;in vec2 uv;uniform mat4 vp;uniform vec3 cam;out vec2 t;out float d;void main(){gl_Position=vp*vec4(p,1.);t=uv;d=distance(cam,p);}`,`#version 300 es
precision highp float;in vec2 t;in float d;uniform sampler2D tex;uniform float fog;uniform vec3 fogColor;uniform float flicker;out vec4 o;
void main(){vec4 c=texture(tex,t);float scan=.86+.14*step(.5,fract(t.y*96.));float f=clamp(1.-exp(-fog*fog*d*d),0.,.85);
o=vec4(mix(c.rgb*1.08,fogColor,f),c.a*scan*flicker*(1.-f*.6));}`,['p','uv']);
    S.gl.holoLoc=Object.fromEntries(['vp','cam','tex','fog','fogColor','flicker'].map(n=>[n,g.getUniformLocation(S.gl.holo,n)]));
    S.gl.vao=g.createVertexArray();S.gl.holoBuf=g.createBuffer();
  }
  function quadVerts(c,right,w,h,v0,v1){
    const hw=w/2,hh=h/2,P=(a,b)=>[c[0]+right[0]*a,c[1]+b,c[2]+right[1]*a];
    const A=[...P(-hw,-hh),0,v1],B=[...P(hw,-hh),1,v1],C=[...P(hw,hh),1,v0],D=[...P(-hw,hh),0,v0];
    return [...A,...B,...C,...A,...C,...D];
  }
  function draw(cam,weather){
    S.drawnVolumes=0;S.drawnHolograms=0;S.drawnTextured=0;if(S.real||!weather||S.disabled)return;
    const list=visibleZones();if(!list.length)return;
    const r=G('renderer'),g=r?.gl,M4=G('M4'),fov=G('currentFovRadians');if(!g||!M4||!fov)return;ensurePrograms(g);
    const proj=M4.create(),view=M4.create(),vp=M4.create(),eye=[cam.x,cam.y,cam.z],
      dx=Math.sin(cam.yaw)*Math.cos(cam.pitch),dy=Math.sin(cam.pitch),dz=Math.cos(cam.yaw)*Math.cos(cam.pitch);
    M4.perspective(proj,fov(),r.c.width/r.c.height,.05,420);M4.lookAt(view,eye,[cam.x+dx,cam.y+dy,cam.z+dz],[0,1,0]);M4.mul(vp,proj,view);
    let light=[.45,.8,.35];try{const l=g.getUniform(r.p,r.loc.light);if(l&&l.length===3)light=[...l];}catch{}
    g.useProgram(S.gl.vol);const L=S.gl.volLoc;g.uniformMatrix4fv(L.vp,false,vp);g.uniform3fv(L.cam,eye);g.uniform3fv(L.light,light);
    g.uniform1f(L.fog,weather.fog);g.uniform3fv(L.fogColor,weather.fogColor);g.uniform1i(L.tex,0);g.uniform1f(L.tile,FACADE_TILE);
    g.activeTexture(g.TEXTURE0);g.bindVertexArray(S.gl.vao);
    const holo=[];
    for(const {z,shift} of list){
      const d=zoneData(z);if(d.buffer&&d.count){
        g.bindBuffer(g.ARRAY_BUFFER,d.buffer);for(const [i,o] of [[0,0],[1,12],[2,24]]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,36,o);}
        g.uniform3f(L.shift,shift[0],0,shift[1]);
        // Wall bodies take the facade texture of their style once it is uploaded; until then (or on error) the vertex colours.
        for(const r of d.ranges){const t=r.style?facadeTexture(g,r.style):null;g.uniform1f(L.texMix,t?1:0);if(t){g.bindTexture(g.TEXTURE_2D,t);S.drawnTextured++;}
          g.drawArrays(g.TRIANGLES,r.first,r.count);}
        S.drawnVolumes++;}
      for(const s of d.signs){
        const lm=BY_ID[s.landmark];
        if(s.sign){const p=s.sign,c=[p.x+shift[0],p.y,p.z+shift[1]];
          if((cam.x-c[0])*p.nx+(cam.z-c[2])*p.nz>0&&Math.hypot(cam.x-c[0],cam.z-c[2])<220)holo.push({lm,v:quadVerts(c,[p.nz,-p.nx],p.w,p.h,0,.5)});}
        if(s.crown){const p=s.crown,c=[p.x+shift[0],p.y,p.z+shift[1]];
          // Cylindrical hologram: always turned to the viewer, never solid.
          holo.push({lm,v:quadVerts(c,[-Math.cos(cam.yaw),Math.sin(cam.yaw)],p.w,p.h,.5,1)});}
      }
    }
    for(const i of [0,1,2])g.disableVertexAttribArray(i);
    // Texture budget: only the MAX_TEXTURES nearest places draw their holograms this frame.
    if(new Set(holo.map(h=>h.lm.id)).size>MAX_TEXTURES){
      const near=new Map();for(const h of holo){const d=Math.hypot(h.v[0]-cam.x,h.v[2]-cam.z);if(!(near.get(h.lm.id)<=d))near.set(h.lm.id,d);}
      const keep=new Set([...near].sort((a,b)=>a[1]-b[1]).slice(0,MAX_TEXTURES).map(e=>e[0]));
      for(let i=holo.length-1;i>=0;i--)if(!keep.has(holo[i].lm.id))holo.splice(i,1);
    }
    if(holo.length){
      const H=S.gl.holoLoc;g.useProgram(S.gl.holo);g.uniformMatrix4fv(H.vp,false,vp);g.uniform3fv(H.cam,eye);g.uniform1f(H.fog,weather.fog);
      g.uniform3fv(H.fogColor,weather.fogColor);g.uniform1i(H.tex,0);g.activeTexture(g.TEXTURE0);
      const calm=document.body.classList.contains('v79-reduce-motion')||document.body.classList.contains('reduce-flashes');
      g.uniform1f(H.flicker,calm?1:.93+.07*Math.sin(performance.now()/90));
      g.bindBuffer(g.ARRAY_BUFFER,S.gl.holoBuf);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,20,0);
      g.enableVertexAttribArray(1);g.vertexAttribPointer(1,2,g.FLOAT,false,20,12);
      const cull=g.isEnabled(g.CULL_FACE);if(cull)g.disable(g.CULL_FACE);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);
      for(const h of holo){const t=texture(h.lm);if(!t)continue;g.bindTexture(g.TEXTURE_2D,t);
        g.bufferData(g.ARRAY_BUFFER,new Float32Array(h.v),g.DYNAMIC_DRAW);g.drawArrays(g.TRIANGLES,0,6);S.drawnHolograms++;}
      g.depthMask(true);g.disable(g.BLEND);if(cull)g.enable(g.CULL_FACE);g.disableVertexAttribArray(0);g.disableVertexAttribArray(1);
    }
    g.bindVertexArray(r.vao);
  }
  function releaseFar(){
    const keep=new Set(visibleZones().map(v=>v.z));for(const z of [...S.zones.keys()])if(!keep.has(z))freeZone(z);
    const g=G('renderer')?.gl,ids=new Set();for(const z of keep)for(const s of S.zones.get(z)?.signs||[])ids.add(s.landmark);
    for(const [id,t] of S.textures)if(!ids.has(id)){if(g)g.deleteTexture(t.tex);S.textures.delete(id);}
    const styles=new Set();for(const z of keep)for(const r of S.zones.get(z)?.ranges||[])if(r.style)styles.add(r.style);
    for(const [style,e] of S.facades)if(!styles.has(style)){if(g&&e.tex)g.deleteTexture(e.tex);S.facades.delete(style);}
  }

  // ---- gameplay: E point, fiche, dive, HUD line, discovery
  function activeSigns(){
    const zone=soma()?.zone;if(!zone?.v52District||S.real)return [];
    const d=zone.__lm79?.frags?.length&&zone.static?zoneData(zone):null;return d?d.signs:[];
  }
  function syncInteractables(){
    const zone=soma()?.zone;if(!zone?.interactables)return;
    const want=new Map(activeSigns().filter(s=>s.stand).map(s=>['lm79-'+s.landmark,s]));
    zone.interactables=zone.interactables.filter(o=>o.type!=='v79Landmark'||want.has(o.id));
    for(const [id,s] of want)if(!zone.interactables.some(o=>o.id===id))
      zone.interactables.push({id,type:'v79Landmark',landmarkId:s.landmark,x:s.stand[0],z:s.stand[1],label:'Examiner — '+BY_ID[s.landmark].name});
  }
  function context(lm){
    const ops=root.__SOMA_V45__?.operations,contracts=ev('CONTRACTS');
    let own=null;try{own=typeof lm.ops==='function'?lm.ops(lm):null;}catch(e){err(e);}
    return {ops:Array.isArray(own)?own:operationsFor(lm.zone,Array.isArray(ops)?ops:[],Array.isArray(contracts)?contracts:[]),
      zoneTitle:zoneTitle(soma()?.world?.zones,lm.zone),f:FACTIONS[lm.district]};
  }
  function dive(id){
    const lm=BY_ID[id],s=soma();if(!lm||!s)return {ok:false,reason:'Lieu inconnu.'};
    if(lm.dive===false)return {ok:false,reason:'Ce lieu n’a pas de zone dans le cyberespace.'};
    const st=s.state||{},why=diveRefusal({busy:S.busy,alive:(st.health||0)>0&&!st.recovery?.pending,driving:!!st.driving});
    if(why){root.announce?.(why,3);return {ok:false,reason:why};}
    if(!s.world?.zones?.[lm.zone])return {ok:false,reason:'Zone du cyberespace absente.'};
    S.busy=true;
    try{const ok=s.enterZone(lm.zone);if(ok){root.closeModals?.();root.announce?.('Plongée · '+zoneTitle(s.world.zones,lm.zone)+' (cyberespace)',3);}
      return {ok:!!ok,zone:lm.zone};}
    finally{S.busy=false;}
  }
  function showFiche(id){
    const lm=BY_ID[id],show=root.showDialogue||ev('showDialogue');if(!lm||typeof show!=='function')return false;
    const c=context(lm),real=S.realNames?.[lm.id]||lm.realName;
    const text=[lm.lore,`Faction : ${c.f.faction} · contact : ${c.f.contact}, ${c.f.role}.`,
      ...(()=>{try{return typeof lm.lines==='function'?(lm.lines(lm)||[]).map(String):[];}catch(e){err(e);return [];}})(),
      ...c.ops.slice(0,4).map(operationLine),...(c.ops.length>4?[`… et ${c.ops.length-4} autre(s) opération(s) ou contrat(s) dans cette zone (Codex › Lieux).`]:[]),
      lm.signOnly?`Enseigne fictive posée sur : ${real} (${lm.target}, cellule ${lm.cell}). Le bâtiment réel reste affiché ; « Afficher les lieux réels » (Options) retire l’enseigne.`:
      `Recouvre : ${real} (${lm.target}, cellule ${lm.cell}). Lieu de fiction posé sur un bâtiment réel ; « Afficher les lieux réels » (Options) retire la surcouche.`];
    const choices=[];
    try{if(typeof lm.choices==='function')choices.push(...(lm.choices(lm)||[]));}catch(e){err(e);}
    if(lm.dive!==false&&soma()?.world?.zones?.[lm.zone])choices.push({label:`Plonger dans ${c.zoneTitle}`,tone:'cyberespace',action:()=>dive(lm.id)});
    choices.push({label:'Fermer'});
    show(lm.name,text,choices,c.f.faction,'LIEU');
    decorate(lm,c);return true;
  }
  let card=null;
  function decorate(lm,c){
    const host=document.getElementById('dialogueChoices');if(!host)return;
    card?.remove();card=document.createElement('div');card.id='v79-landmark-card';card.dataset.title=lm.name;
    card.style.cssText=`display:flex;gap:12px;align-items:center;margin:6px 0 10px;padding:8px;border-left:3px solid ${c.f.accent};background:#06121acc`;
    card.innerHTML=`${lm.art?`<img alt="${/^lieu-/.test(lm.art)?esc(lm.name):'Publicité in-lore liée au lieu'}" src="${ART}${lm.art}.webp" style="width:120px;height:80px;object-fit:cover;border:1px solid ${c.f.accent}">`:''}<img alt="${esc(c.f.contact)}" src="${ART}${c.f.portrait}.webp" style="width:72px;height:72px;border-radius:50%;object-fit:cover;border:2px solid ${c.f.accent}">
<div><b>${esc(c.f.contact)}</b><br><small>${esc(c.f.role)} · ${esc(c.f.faction)}</small><br><small style="opacity:.75">Lieu de fiction · illustration interprétée</small></div>`;
    for(const img of card.querySelectorAll('img'))img.onerror=()=>{img.remove();};
    host.before(card);
  }
  let hud=null;
  function syncHud(){
    const zone=soma()?.zone,cam=soma()?.camera,title=document.getElementById('zoneTitle');
    if(card&&document.getElementById('dialogueTitle')?.textContent!==card.dataset.title){card.remove();card=null;}
    if(!title)return;
    if(!hud){hud=document.createElement('div');hud.id='v79-landmark-hud';hud.setAttribute('role','status');
      hud.style.cssText='font:600 12px/1.35 system-ui,sans-serif;letter-spacing:.04em;margin-top:3px;padding:2px 8px;border-left:3px solid #59d9d2;background:#06121acc;color:#e8f3f2';
      title.after(hud);}
    let best=null;
    if(zone?.v52District&&cam&&!S.real)for(const {z,shift} of visibleZones())for(const s of zoneData(z).signs){
      const p=s.stand||[s.crown?.x,s.crown?.z];if(!Number.isFinite(p[0]))continue;
      const d=Math.hypot(p[0]+shift[0]-cam.x,p[1]+shift[1]-cam.z);if(d<HUD_RADIUS&&(!best||d<best.d))best={s,d,z};}
    if(!best){hud.hidden=true;return;}
    const lm=BY_ID[best.s.landmark],f=FACTIONS[lm.district];hud.hidden=false;hud.style.borderLeftColor=f.accent;
    const text=`◆ ${lm.name} · ${f.faction}`,small=`fiction · ${lm.signOnly?'enseigne sur':'recouvre'} ${best.s.realName||lm.realName}`;
    if(hud.dataset.key!==lm.id){hud.dataset.key=lm.id;hud.innerHTML=`${esc(text)}<br><small style="opacity:.75">${esc(small)}</small>`;}
    if(best.d<DISCOVERY_RADIUS&&!S.discovered.has(lm.id)){S.discovered.add(lm.id);root.announce?.('Lieu découvert — '+lm.name+' · '+f.faction,4);}
  }
  function syncMode(){
    const real=showReal(settings());
    if(real!==S.real){S.real=real;root.__SOMA_PERF65__?.gate?.invalidate?.();}
    const box=document.querySelector('[data-v79-opt="'+SETTING+'"]');if(box)box.checked=S.real;
  }
  function setRealPlaces(on){
    const s=settings();if(!s)throw new Error('Aucune partie chargée : réglages indisponibles.');
    // state.settings is the native options owner (saved by save()); the Bible's setOption
    // only accepts its own four keys, so this boolean is written the same way it does.
    s[SETTING]=!!on;try{root.save?.();}catch{}
    syncMode();syncMask();syncInteractables();return S.real;
  }
  function buildOptions(){
    const grid=document.querySelector('#options .panel .grid')||document.querySelector('#options .panel');
    if(!grid||document.getElementById('v79-landmarks-opt'))return;
    const f=document.createElement('fieldset');f.id='v79-landmarks-opt';
    f.innerHTML=`<legend>Lieux de Néo-Massilia</legend><label><input type="checkbox" data-v79-opt="${SETTING}"> Afficher les lieux réels (retire les surcouches de fiction)</label>`;
    grid.appendChild(f);f.querySelector('input').onchange=e=>setRealPlaces(e.target.checked);
  }
  function codexRows(){
    const zones=soma()?.world?.zones;
    return LANDMARKS.map(lm=>{const c=context(lm);return {name:lm.name,faction:c.f.faction,accent:c.f.accent,cell:lm.cell,
      realName:S.realNames?.[lm.id]||lm.realName,target:lm.target,signOnly:!!lm.signOnly,zoneTitle:lm.dive===false?null:zoneTitle(zones,lm.zone),ops:c.ops};});
  }
  function installObject(){
    const base=ev('objectDialogue');if(typeof base!=='function')return false;
    root.__lm79wrap=function(o,...rest){if(o?.type==='v79Landmark'){showFiche(o.landmarkId);return;}return base.call(this,o,...rest);};
    try{(0,eval)('objectDialogue=globalThis.__lm79wrap');}finally{delete root.__lm79wrap;}
    return ev('objectDialogue')!==base;
  }
  function loop(){
    try{syncMode();syncMask();syncInteractables();syncHud();releaseFar();
      for(const z of realZones())for(const f of z.__lm79?.frags||[])if(f.realName)(S.realNames||(S.realNames={}))[f.landmark]=f.realName;
    }catch(e){err(e);}
  }
  function install(){
    const r=G('renderer');
    if(S.installed||!r||typeof r.drawSigns!=='function'||!soma()?.state||!document.body)return false;
    if(!installRecorders())return false;
    const base=r.drawSigns;
    r.drawSigns=function(cam,weather,...rest){const out=base.call(this,cam,weather,...rest);
      try{draw(G('v44RenderCamera')||cam,weather);}catch(e){err(e);}return out;};
    S.object=installObject();
    buildOptions();
    try{root.__SOMA_CODEX79__?.registerPage?.({id:'lieux',label:'Lieux',small:'Néo-Massilia sur Marseille réelle',render:()=>codexHTML(codexRows(),S.real)});}catch(e){err(e);}
    document.addEventListener('click',e=>{const b=e.target?.closest?.('[data-v79-landmarks-toggle]');if(!b)return;
      try{setRealPlaces(!S.real);root.__SOMA_CODEX79__?.open?.('lieux');}catch(x){err(x);}});
    // Cells already built before this script ran are rebuilt by the native terrain refresh;
    // a cell built earlier without a recording simply shows its real building.
    setInterval(loop,250);S.installed=true;return true;
  }
  function setup(){if(!install())setTimeout(setup,200);}
  function list(){
    return LANDMARKS.map(lm=>{const out={...lm,faction:FACTIONS[lm.district].faction,accent:FACTIONS[lm.district].accent,fictionalOverlay:true,
      zones:[],realNameObserved:S.realNames?.[lm.id]||null};
      for(const z of realZones()){const info=z.__lm79;if(!info)continue;const fr=info.frags.filter(f=>f.landmark===lm.id);if(!fr.length&&!info.ranges.some(r=>r.landmark===lm.id))continue;
        const d=S.zones.get(z),s=d?.signs.find(x=>x.landmark===lm.id);
        out.zones.push({zoneId:z.id,cell:z.v52CellId,masked:!!info.masked,valid:info.valid!==false,
          ranges:info.ranges.filter(r=>r.landmark===lm.id).length,frags:fr.map(f=>({sourceId:f.sourceId,role:f.role,ground:+f.ground.toFixed(2),base:+f.base.toFixed(2),
            top:+f.top.toFixed(2),bottom:+f.bottom.toFixed(2),height:f.height,area:f.mesh.area||null})),
          sign:s?.sign||null,stand:s?.stand||null,crown:s?.crown||null});}
      return out;});
  }
  function snapshot(){
    return {owner:'soma-v79-landmarks',version:VERSION,newPersistenceDomain:false,settingsKey:'state.settings.'+SETTING,
      installed:S.installed,objectHook:!!S.object,real:S.real,maskedRanges:S.maskedRanges,refreshes:S.refreshes,
      zones:S.zones.size,textures:[...S.textures.keys()],maxTextures:MAX_TEXTURES,
      facadeTextures:[...S.facades].filter(([,e])=>e.tex).map(([style])=>facadeId(style)),facadeLoading:[...S.facades].filter(([,e])=>!e.tex).map(([style])=>facadeId(style)),drawnTexturedLastFrame:S.drawnTextured,drawnVolumesLastFrame:S.drawnVolumes,
      drawnHologramsLastFrame:S.drawnHolograms,discovered:[...S.discovered],failed:[...S.failed],errors:S.errors.slice(),
      colliders:0,note:'Surcouches de fiction : le bâtiment réel garde identité OSM, emprise, altitudes et collision ; seul son rendu est masqué.'};
  }
  function nearestLandmark(){
    const cam=soma()?.camera;let best=null;
    for(const s of activeSigns()){if(!s.stand)continue;const d=Math.hypot(s.stand[0]-cam.x,s.stand[1]-cam.z);if(!best||d<best.d)best={id:s.landmark,d,stand:s.stand};}
    return best;
  }

  const API={version:VERSION,SETTING,LANDMARKS,FACTIONS,STYLES,MAX_TEXTURES,BY_TARGET,
    FACADE_SIDE,FACADE_TILE,facadeId,drawRanges,
    hash,hex,landmarkFor,showReal,collapseRange,restoreRange,fingerprint,sameFingerprint,inRings,wallsOf,overlayGeometry,
    chooseSignWall,signPanel,crownPanel,operationsFor,operationLine,codexHTML,diveRefusal,
    list,snapshot,setRealPlaces,showFiche,dive,nearest:nearestLandmark,register,
    // Debug/measurement switch only (not persisted): hides the fictional pass, keeps the mask.
    setEnabled:on=>{S.disabled=!on;root.__SOMA_PERF65__?.gate?.invalidate?.();return !S.disabled;}};
  root.__SOMA_LANDMARKS79__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
  else setup();
})(typeof window!=='undefined'?window:globalThis);
