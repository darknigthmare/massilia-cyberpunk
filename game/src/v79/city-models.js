/* SOMA v79 — modèles de la ville réelle : garde-robe, poses, articulations et placement.
 * Traduit les objets du jeu (habitants, véhicules, robots, animaux, arme en main) en pièces à dessiner par `city-engine`.
 * Lit les objets, n'en modifie aucun : ni position, ni volume d'impact, ni visée, ni comportement.
 * Les maillages `city-*.s79` sont sculptés localement (tools/v79_sculpt.cjs) ; tenues, engins et robots sont fictifs. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,LK=root.__SOMA_VENUE79_LOOK__||(node?require('./venue-look.js'):null),EN=root.__SOMA_VENUE79_ENGINE__||(node?require('./venue-engine.js'):null);
  const SLOT=Object.freeze(Object.fromEntries('paint second trim glass metal tyre rim head tail blue amber dark neon white gold wood skin clothA clothB leather sole hair eye lens'.split(' ').map((k,i)=>[k,i]))),SLOTS=24;
  /* `cabins` (habitacles) est facultatif : sans lui, les vitres restent opaques. */
  const CABINS='cabins',PROPS79='furniture',PACKS=Object.freeze(['vehicles','people','creatures','weapons','beasts']),TAU=Math.PI*2;
  const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822519);return (h^h>>>13)>>>0;},unit=s=>hash(s)/4294967296;
  const rng=seed=>{let s=hash(seed);return ()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};},pick=(r,a)=>a[Math.min(a.length-1,Math.floor(r()*a.length))];
  const clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

  /* ---- couleurs ---- */
  const lin=c=>typeof c==='string'?LK.linear(c):[0,1,2].map(i=>Math.pow(clamp(Number(c?.[i])||0,0,1),2.2));
  const BASE=Object.freeze({paint:'#7b828a',second:'#4a5058',trim:'#23272c',glass:'#0a0f13',metal:'#b9bec4',tyre:'#17181a',rim:'#9ba1a8',head:'#fff3dc',tail:'#ff2414',blue:'#2f7bff',amber:'#ff9a2e',dark:'#15171a',neon:'#38e0dc',white:'#dcdcd6',gold:'#c9a44e',wood:'#6b4529',skin:'#b98658',clothA:'#2a3440',clothB:'#8a857a',leather:'#33261e',sole:'#cfccc4',hair:'#241a16',eye:'#101010',lens:'#0c1a20'});
  /* `x` : paramètre par matière (peinture 0 vernie, 1 satinée, 2 pelage ; tissu 1 maille, 2 toile sergée, 3 rayures, 4 carreaux, > 9 lumineux). */
  function palette(over={},x={}){const p=new Float32Array(SLOTS*4);for(const k in SLOT){p.set(lin(over[k]??BASE[k]),SLOT[k]*4);p[SLOT[k]*4+3]=x[k]||0;}return p;}

  /* ---- garde-robe ----
   * [nom, haut, doublure ou garniture, bas, collant ou second bas, chaussure, cuir]. Accords vérifiés par `harmony` dans les tests. */
  const OUTFITS=Object.freeze([
    ['sel et encre','#d9d2c2','#22303f','#26323f','#1a222b','#d6d1c6','#3a2a20'],['ocre du Panier','#b9743c','#e5d8c0','#3b3a38','#2a2725','#c9c0b0','#4a3020'],['bleu de chauffe','#2f4f74','#c9a25e','#2b3440','#20262e','#b8b2a6','#5a3c26'],
    ['calcaire','#c7bda8','#8a7c66','#5b564c','#3b3832','#e2ddd0','#6a4c33'],['garrigue','#66704c','#d6cba8','#3f3e34','#2d2c26','#bcb59f','#4b3826'],['nuit portuaire','#171d28','#38506e','#1c222b','#12161c','#2b3038','#1c1a1a'],
    ['tuile','#9c4a33','#2b2523','#38322f','#241f1d','#cbbfae','#3d261c'],['asphalte','#3a3d42','#9aa0a6','#24272b','#191b1e','#c3c6c9','#222120'],['écume','#a9c2c4','#eceae2','#41505a','#2b363d','#e6e4dc','#4a4038'],
    ['bordeaux mat','#5a1f2b','#c9b29a','#2c2628','#1d1819','#b7a999','#33201c'],['safran','#c9922f','#3a2f24','#4a4238','#2c2722','#d8cfbd','#50361f'],['prune et gris','#4b3450','#a79fae','#34333a','#212026','#c2bec6','#2b2227'],
    ['sauge','#8a9b84','#f0ebdc','#5c5a4e','#3a392f','#e4dfd0','#5e4631'],['cobalt','#24459a','#dfe3ea','#262c3a','#191d27','#e8e8e8','#26242a'],['corail pâle','#cf8a74','#f2e6d8','#4b4f58','#2f3238','#ece5da','#6b4a36'],
    ['graphite et cyan','#22262b','#1f8f92','#1b1e22','#131518','#30353b','#17181a'],['graphite et magenta','#25222a','#a63a77','#1e1c22','#141317','#33303a','#1a171a'],['lin brut','#cdbf9f','#a5895f','#8a795d','#584c3a','#dcd3bd','#7a5636'],
    ['pin d’Alep','#2f4a3c','#b9a77c','#2f302a','#1f201c','#b3ab97','#443122'],['mistral','#7d93a8','#dfe4e6','#39424c','#262d34','#d5d9db','#3c342e']].map(Object.freeze));
  const TROOPS=Object.freeze({rifle:'#5a5745',sniper:'#6d6a50',medic:'#7d8583',netrunner:'#453a5c',blade:'#5e3a36'});
  const TOPS=Object.freeze({tee:3,shirt:2.4,hoodie:2.4,jacket:2.6,coat:1.2,blazer:1.8}),BOTTOMS=Object.freeze({jeans:3.2,wide:2,cargo:2,skirt:1.6,leggings:.7});
  /* Coupes sculptées sur le crâne commun ; `second` : mèches colorées. */
  const CUTS=Object.freeze({A:{bob:1.3,long:1.7,tail:1.2,bun:1.1,curls:1.2,crop:.7,locs:.8,buzz:.25},B:{crop:2,curls:1.3,buzz:1.3,locs:1,bun:.45,tail:.4,long:.3,bob:.2}}),IRIS=Object.freeze(['#2c170c','#3b2212','#4c2f18','#2c170c','#6a4b24','#4d5a33','#48626e','#3c4a56']),VISAGES=5;
  const LOCAL_HAIR=Object.freeze(Object.keys(CUTS.A)),JOBS=Object.freeze([[/répar|mainten|dock|chantier|quai|technic|ouvri/i,'hivis'],[/pâtiss|cuisin|marchand|barista|tenanc|fleur|artisan|coutur/i,'apron'],[/juriste|avocat|dirig|cadre|médiat|délégu|régiss|contact/i,'blazer']]);
  const weighted=(r,o)=>{const e=Object.entries(o);let t=r()*e.reduce((s,q)=>s+q[1],0);for(const [k,w] of e)if((t-=w)<=0)return k;return e[0][0];};
  /* Compose un personnage. `from` : têtes déjà chargées ; `kind` : habitant, police ou l'un des rôles adverses. */
  function wardrobe(seed,{from=LK.MODELS,kind='habitant',unitType='',role='',accent=null,main=null}={}){
    const r=rng('ville/'+seed),neon=LK.LIGHTS[Math.floor(r()*LK.LIGHTS.length)];
    const rig=r()<.5?'A':'B',skin=pick(r,LK.SKINS)[1],out={rig,face:null,hair:null,skin,dye:null,scale:.955+.09*r(),items:[],name:'',full:null,weapon:null};
    const add=(mesh,pal,x)=>out.items.push({mesh:rig+'-'+mesh,pal:palette({skin,...pal},x)});
    /* Visage sculpté : cinq physionomies par gabarit, teint, iris, lèvres et sourcils assortis. */
    const visage=()=>{const n=1+Math.floor(r()*VISAGES),s=[1,3,5].map(i=>parseInt(skin.slice(i,i+2),16)/255),made=rig==='A'&&r()<.34,lip=pick(r,[[.62,.12,.17],[.50,.14,.24],[.72,.30,.28],[.36,.09,.14]]),k=made?.55:0,root=out.dye?.family==='naturel'?out.dye.root:'#2a1c14';out.face=null;out.visage=n;add('face'+n,{paint:s.map((v,i)=>v*[.80,.58,.58][i]*(1-k)+lip[i]*k),eye:pick(r,IRIS),white:'#d9d4cb',dark:'#0c0908',glass:'#050505',hair:root},{white:1});};
    if(kind==='habitant'&&r()<.24){const bodies=from.filter(b=>LK.BODIES.includes(b));if(bodies.length){out.full=LK.visitor(seed,from);out.scale=.98+.05*r();out.name='boutique '+out.full.name;return out;}}
    const o=pick(r,OUTFITS),dyes=LK.DYES.filter(d=>(r()<.72?['naturel']:['naturel','sombre','vif','pastel']).includes(d.family)&&LK.matches(d,o));out.dye=pick(r,dyes.length?dyes:LK.DYES.filter(d=>d.family==='naturel'));out.name=o[0];
    const hair={hair:out.dye.root,second:out.dye.second||out.dye.root},locks={second:5};
    if(kind!=='habitant'){
      const P=kind==='police',mediator=P&&unitType==='médiation',dress=P?{clothA:mediator?'#b9c6c9':'#1b2a3c',clothB:mediator?'#24465e':'#2f4f74',trim:'#161c23',dark:'#0f1318',leather:'#16171a',neon:mediator?'#7be0d8':'#4aa3ff'}:{clothA:TROOPS[role]||main||'#4a4a44',clothB:accent||'#8a3a2a',trim:'#1b1d20',dark:'#0e0f11',leather:'#19181a',neon:accent||'#ff6a3a'};
      const hard=P?unitType==='intervention':role!=='netrunner'&&role!=='medic';out.scale=1.1; // même gabarit que les volumes d'impact du jeu
      add(P&&unitType==='enquête'?'coat':mediator?'hivis':'armour',mediator?{...dress,clothA:'#c5a11f',clothB:'#24303c',white:'#e6e8e6'}:dress,{clothA:1});add('cargo',dress,{clothA:2});add('boots',dress);add('gloves',dress);
      if(role==='netrunner'||role==='medic')add('backpack',role==='medic'?{...dress,clothB:'#2f7a54'}:{...dress,clothB:'#3a2458'});
      if(hard)add('helmet',dress);else{visage();if(P)add('cap',{...dress,...hair});else add('visor',dress);if(!P)add('mask',dress);out.hair='crop';add('crop',hair,locks);}
      if(!P)out.weapon={rifle:'rifle',sniper:'sniper',netrunner:'pistol',medic:'smg',blade:'blade',heavy:'shotgun'}[role]||'rifle';
      return out;}
    const job=JOBS.find(([re])=>re.test(role))?.[1],cloth={clothA:o[1],clothB:o[2],leather:o[6],neon,trim:'#24272b'},weave=r()<.2?3+Math.floor(r()*2):0;
    let top=job==='hivis'?'hivis':job==='blazer'?'blazer':weighted(r,TOPS),bottom=weighted(r,rig==='A'?BOTTOMS:{...BOTTOMS,skirt:.12,leggings:.15});if(top==='coat'&&bottom==='skirt')bottom='wide';if(bottom==='leggings'&&!['hoodie','coat'].includes(top))top='hoodie';
    add('arms');visage();
    add(top,top==='hivis'?{...cloth,clothA:'#c8641e',clothB:'#26384c',white:'#e9ece9'}:cloth,{clothA:weave&&(top==='shirt'||top==='tee'||top==='coat')?weave:top==='hoodie'?1:top==='jacket'?0:2,clothB:1});
    const low={clothA:o[3],clothB:o[4],leather:o[6]};add(bottom,low,{clothA:2,clothB:1});if(bottom==='skirt')add('leggings',{...low,clothB:o[4]},{clothB:1});
    if(r()<.68)add('sneakers',{clothB:o[5],clothA:r()<.5?'#d8d5cc':o[4],sole:r()<.7?'#dedbd2':'#1d1e20',neon});else add('boots',{leather:o[6],sole:'#1a1919'});
    if(job==='apron')add('apron',{clothB:o[3]},{clothB:2});
    if(top==='tee'&&r()<.24)add('cyberarm',{neon,trim:'#1d2125',metal:r()<.4?'#c2a05a':'#8f979f'});
    const bag=r();if(bag<.2)add('backpack',{clothB:o[3],trim:'#1c1f23',neon});else if(bag<.38)add('satchel',{...cloth,clothB:o[2]});
    // Coiffure : chevelure d'un autre modèle, coupe locale, ou couvre-chef posé sur une coupe courte.
    const hat=r()<.17?pick(r,['cap','beanie']):null;
    if(hat){out.hair='crop';add('crop',hair,locks);add(hat,{clothA:o[2],clothB:o[3],...hair},{clothA:hat==='beanie'?1:2,clothB:1});}
    else{out.hair=weighted(r,CUTS[rig]);add(out.hair,hair,locks);}
    if(['crop','curls','buzz','bob','long'].includes(out.hair)&&!hat&&r()<.12)add('phones',{clothB:o[1],neon});
    const eyes=r();if(eyes<.1)add('visor',{neon});else if(eyes<.17)add('mask',{clothB:o[2]},{clothB:1});
    return out;
  }
  /* Têtes chargées pour une cellule : les deux gabarits de base, une troisième figure, puis des silhouettes tournantes. */
  function cast(seed,count=7){const r=rng('tetes/'+seed),out=['ouji','emi','yuki'],pool=LK.BODIES.filter(b=>!out.includes(b));while(out.length<count&&pool.length)out.push(pool.splice(Math.floor(r()*pool.length),1)[0]);return out.slice(0,count);}

  /* ---- matrices 3×4, par lignes ---- */
  const I34=[1,0,0,0, 0,1,0,0, 0,0,1,0];
  function mul(a,b){const o=new Array(12);for(let r=0;r<12;r+=4)for(let c=0;c<4;c++)o[r+c]=a[r]*b[c]+a[r+1]*b[4+c]+a[r+2]*b[8+c]+(c===3?a[r+3]:0);return o;}
  const place=(yaw,x,y,z,s=1)=>{const c=Math.cos(yaw)*s,n=Math.sin(yaw)*s;return [c,0,n,x, 0,s,0,y, -n,0,c,z];};
  const basis=(r,u,f,o)=>[r[0],u[0],f[0],o[0], r[1],u[1],f[1],o[1], r[2],u[2],f[2],o[2]];
  const rotX=a=>{const c=Math.cos(a),s=Math.sin(a);return [1,0,0,0, 0,c,-s,0, 0,s,c,0];},rotY=a=>{const c=Math.cos(a),s=Math.sin(a);return [c,0,s,0, 0,1,0,0, -s,0,c,0];},rotZ=a=>{const c=Math.cos(a),s=Math.sin(a);return [c,-s,0,0, s,c,0,0, 0,0,1,0];};
  const at=(p,m=I34)=>{const o=m.slice();o[3]=p[0];o[7]=p[1];o[11]=p[2];return o;},about=(p,m)=>mul(at(p),mul(m,at([-p[0],-p[1],-p[2]]))),scaled=(p,sx,sy,sz)=>[sx,0,0,p[0], 0,sy,0,p[1], 0,0,sz,p[2]];
  const point=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3],m[4]*p[0]+m[5]*p[1]+m[6]*p[2]+m[7],m[8]*p[0]+m[9]*p[1]+m[10]*p[2]+m[11]];
  /* Plus petite rotation menant la direction a sur b (vecteurs unitaires). */
  function between(a,b){const v=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],c=a[0]*b[0]+a[1]*b[1]+a[2]*b[2];if(c<-.9999)return [-1,0,0,0, 0,1,0,0, 0,0,-1,0];const k=1/(1+c);
    return [v[0]*v[0]*k+c,v[0]*v[1]*k-v[2],v[0]*v[2]*k+v[1],0, v[1]*v[0]*k+v[2],v[1]*v[1]*k+c,v[1]*v[2]*k-v[0],0, v[2]*v[0]*k-v[1],v[2]*v[1]*k+v[0],v[2]*v[2]*k+c,0];}
  const P3=m=>[m[3],m[7],m[11]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>Math.hypot(a[0],a[1],a[2])||1e-9,nrm=a=>{const l=len(a);return [a[0]/l,a[1]/l,a[2]/l];};
  const turnAt=(m,R,p)=>{const o=mul(R,[m[0],m[1],m[2],0,m[4],m[5],m[6],0,m[8],m[9],m[10],0]);o[3]=p[0];o[7]=p[1];o[11]=p[2];return o;};
  /* Chaîne à deux os : place l'extrémité `c` sur `target`, coude ou genou du côté de `pole`. `tail` suit l'extrémité. */
  function reach(W,a,b,c,target,pole,tail=[]){
    const A=P3(W[a]),B=P3(W[b]),C=P3(W[c]),la=len(sub(B,A)),lb=len(sub(C,B)),v=sub(target,A),d=clamp(len(v),Math.abs(la-lb)+1e-3,la+lb-1e-3),dir=nrm(v),k=(la*la+d*d-lb*lb)/(2*la*d),h=Math.sqrt(Math.max(0,1-k*k)),q=pole[0]*dir[0]+pole[1]*dir[1]+pole[2]*dir[2],up=nrm([pole[0]-dir[0]*q,pole[1]-dir[1]*q,pole[2]-dir[2]*q]);
    const K=[0,1,2].map(i=>A[i]+(dir[i]*k+up[i]*h)*la),E=[0,1,2].map(i=>A[i]+dir[i]*d),R1=between(nrm(sub(B,A)),nrm(sub(K,A))),R2=between(nrm(sub(C,B)),nrm(sub(E,K)));
    for(const t of tail){const o=sub(P3(W[t]),C),r=point(R2,o);W[t]=turnAt(W[t],R2,[E[0]+r[0],E[1]+r[1],E[2]+r[2]]);}
    W[a]=turnAt(W[a],R1,A);W[b]=turnAt(W[b],R2,K);W[c]=turnAt(W[c],R2,E);return E;
  }
  const UPPER=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15];
  function lean(W,a){const h=P3(W[0]),M=about(h,rotX(a));for(const j of UPPER)W[j]=mul(M,W[j]);}
  /* Os articulés d'un maillage rigide : `rot[j]` autour du pivot `pivots[j]`, enfant de `parents[j]`. */
  function jointed(pivots,rot,parents=[]){const M=[];for(let j=0;j<pivots.length;j++){const m=rot[j]?about(pivots[j],rot[j]):I34,p=parents[j];M[j]=p===undefined||p<0?m:mul(M[p],m);}return M;}
  const flat=(list,out)=>{out??=new Float32Array(list.length*12);for(let j=0;j<list.length;j++)out.set(list[j],j*12);return out;};
  const lod=(d,size=1)=>d<11*size?0:d<34*size?1:2;

  const MOTO=new Set(['streetBike','courierBike','cruiserBike','offroadBike','policeBike']),AIR=new Set(['airTaxi','airSedan','airVan','airBus','policeVTOL']),BOAT=new Set(['boat','tug','ferry']);
  const POLICE=new Set(['patrol','policeBike','riotVan','policeVTOL','prison','security']);
  const GUARD=[-1,0,1,0,3,0,5,0,7,0],GULL=[-1,0,0,0,0,0,1,2];
  const COATS=Object.freeze({dog:[['#5c3d24','#3a2616'],['#b08a5a','#8a6538'],['#26211d','#15120f'],['#d8cbb2','#a88d63'],['#7a6a58','#4d4238']],cat:[['#4b4a48','#2c2b2a'],['#c0793a','#8c5222'],['#1d1b1b','#0f0e0e'],['#d9d2c5','#8f8578'],['#6d5a47','#3a2f26']],rat:[['#4d463f','#8a6f63'],['#393432','#7a6258']]});

  /* ---- scène : une image, une liste ----
   * packs : { vehicles, people, creatures, weapons } analysés ; heads : Map id → { m, tint }. `begin` puis un appel par objet, puis `take`. */
  /* Hauteur du guidon des armes sans optique. */
  const IRON=Object.freeze({pistol:.041,pacifier:.041,'bx-gabian-9':.041,'bx-craie-p7':.041,'bx-silex':.041,'bx-veilleur':.041,shotgun:.056,'alt-planier':.056});
  function stage({packs,clips,heads}){
    const S={list:[],beams:[],blobs:[],puffs:[],t:0,dt:0,eye:[0,0,0],night:0,calm:false,state:new Map(),n:0,far:1};
    const looks=new Map(),V=packs.vehicles?.meshes||{},C=packs.creatures?.meshes||{},Z=packs.beasts?.meshes||{},K=()=>packs.cabins?.meshes||{},A=packs.weapons?.meshes||{},H=packs.people?.meshes||{},rigs=packs.people?.rigs||{};
    const IDENT=flat([I34]);
    /* Mémoire d'affichage par objet : vitesse lissée, phases de marche, angle des roues. */
    function memory(id,x,z,yaw){let m=S.state.get(id);if(!m){m={id,x,z,yaw,speed:0,walk:unit(id)*9,spin:0,t:unit(id)*40,mix:1,cur:null,seen:S.n};S.state.set(id,m);}else{const d=Math.hypot(x-m.x,z-m.z),v=S.dt>1e-4?d/S.dt:m.speed;m.speed+=((d>6?0:v)-m.speed)*Math.min(1,S.dt*7);m.yaw=wrap(m.yaw+wrap(yaw-m.yaw)*Math.min(1,S.dt*9));m.x=x;m.z=z;m.seen=S.n;}return m;}
    function begin(f){S.n++;S.glass=f.glass||0;S.crew=0;S.list=[];S.beams=[];S.blobs=[];S.puffs=[];S.fx=0;Object.assign(S,{dt:clamp(f.dt||0,0,.1),eye:f.eye,night:f.night||0,calm:!!f.calm,busy:!!f.busy,rain:f.rain||0});S.t+=S.dt;if(S.n%600===0)for(const [k,m] of S.state)if(S.n-m.seen>600)S.state.delete(k);}
    const dist=(x,y,z)=>Math.hypot(x-S.eye[0],y-S.eye[1],z-S.eye[2]);
    const push=(pack,name,l,root,bones,pal,x)=>{const q={pack,name,lod:l,root,bones,pal,...x};S.list.push(q);return q;};
    const blob=(M,w,l,k,y=.03)=>S.blobs.push(M[0]*w,M[4]*w,M[8]*w,M[2]*l,M[6]*l,M[10]*l,M[3]+M[1]*y,M[7]+M[5]*y,M[11]+M[9]*y,k);

    /* pose : repère du sol sous le véhicule { right, up, forward, x, height, z } ou null (plat, air, eau). */
    function vehicle(v,pose,{driven=false,style=null,skin=null}={}){
      const kind=V[v.kind]?v.kind:BOAT.has(v.kind)?'boat':AIR.has(v.kind)||v.flying?'airSedan':'sedan',m=V[kind];if(!m)return false;
      const h=v.heading||0,mem=memory('v'+v.id,v.x,v.z,h),air=AIR.has(kind),boat=BOAT.has(kind),speed=Number.isFinite(v.speed)?v.speed:mem.speed,t=S.t+unit(v.id)*50;
      let M;if(air)M=mul(place(h,v.x,(v.y||.35)+Math.sin(t*1.43)*.045-.1,v.z),mul(rotZ(v.bank||0),rotX(clamp(speed*.006,-.12,.12))));
      else if(boat){const k=S.calm?.3:1;M=mul(place(h,v.x,(v.y||0)+Math.sin(t*.9)*.05*k,v.z),mul(rotZ(Math.sin(t*.73)*.022*k+(v.bank||0)*.4),rotX(Math.sin(t*.61+1)*.014*k-clamp(speed*.004,0,.05))));}
      else if(pose)M=basis(pose.right,pose.up,pose.forward,[pose.x,pose.height,pose.z]);else M=place(h,v.x,v.y||0,v.z);
      /* Suspension : la caisse plonge au freinage, se cabre à l'accélération, prend du roulis en virage et vibre avec la route. */
      const wear100=Number.isFinite(v.condition)?v.condition:100,dead=v.disabled||wear100<=0,dt=Math.max(S.dt,1e-3),raw=clamp((speed-(mem.vel??speed))/dt,-9,9);mem.vel=speed;mem.acc=(mem.acc||0)+(raw-(mem.acc||0))*Math.min(1,S.dt*4);const yawV=clamp(wrap(h-(mem.h0??h))/dt,-2,2);mem.h0=h;mem.roll=(mem.roll||0)+(clamp(yawV*speed*.010,-.055,.055)-(mem.roll||0))*Math.min(1,S.dt*5);
      const soft=air||boat?0:1,k2=S.calm?.25:1,road=soft*k2*clamp(Math.abs(speed)/9,0,1),pitch=soft*k2*clamp(-mem.acc*.0075,-.04,.045),bounce=road*(Math.sin(t*9.1)*.006+Math.sin(t*14.7+1)*.004)-(dead&&soft?.05:0)+(soft&&!dead&&driven&&Math.abs(speed)<.2?Math.sin(S.t*46)*.0008*k2:0);let body=null;
      const bike=!!m.bike;if(soft&&!bike&&(pitch||mem.roll||bounce))body=mul(M,mul(at([0,bounce,0]),mul(rotX(pitch),rotZ(mem.roll*k2+(dead?.025:0)))));if(bike&&v.lean)M=mul(M,rotZ(v.lean));else if(v.bank&&!air&&!boat)M=mul(M,rotZ(v.bank*.35));
      const d=dist(M[3],M[7],M[11]),L=lod(d,boat||air?1.6:1.35),police=POLICE.has(kind)||v.police,key='v'+v.id+kind;
      let look=looks.get(key);if(!look){const u=unit('teinte'+v.id);look={pal:palette({paint:v.paint||'#7b828a',second:v.secondary||undefined,rim:u<.3?'#2a2d31':u<.8?'#a5abb2':'#8d7a4f',neon:police?'#4aa3ff':LK.LIGHTS[Math.floor(u*4.99)]},{paint:u>.86&&!police?1:0}),wheel:style??(Number.isFinite(v.wheelStyle)?v.wheelStyle%3:Math.floor(u*2.99)),wear:clamp(Number(v.wear)||.12+.35*unit('usure'+v.id),0,1)};looks.set(key,look);}
      const lit=S.night>.25&&(Math.abs(speed)>.2||driven||v.v44Headlights)||v.v44Headlights?1:0,brake=Number(v.brake)>.1||mem.last!==undefined&&speed<mem.last-.02&&speed>.3?1:0,siren=police&&(v.dispatch||v.siren||v.pursuit)?1:0,beat=S.calm?.5:(S.t*2.6)%1;mem.last=speed;
      const x={x:[M[3],M[7]+1,M[11]],r:boat?6:air||m.s[2]>5?4.5:3,lamps:[lit?1:.06,(brake?1:0)+(lit?.28:.03),siren?beat<.5?1:.04:.06,siren?beat>=.5?1:.04:.1],seams:m.seams||null,wear:look.wear,car:1};
      /* Vitres claires et habitacle : seulement si le modèle a l'un et l'autre, à portée, et si l'œil n'est pas pris dans la caisse (vue du capot). */
      const cab=S.glass>0&&m.panes&&L<2?K()[kind]:null,far=Math.min(S.glass,34*(boat||air?1.6:1.35)-2),clear=cab&&!within(M,m)?clamp((far-d)/(far*.3),0,1):0;if(clear>0)x.clear=clear;
      const sk=skin;if(sk){x.fin=[sk.k,1.6,1,.35];if(look.sk!==sk){look.sk=sk;look.skp=palette({paint:sk.pal[0],second:sk.pal[1],rim:'#2a2d31',neon:sk.pal[2],gold:sk.pal[3]},{paint:0});}}
      push('vehicles',kind,L,body||M,IDENT,sk?look.skp:look.pal,x);
      if(clear>0)inside(v,body||M,cab,kind,d,look,x,{driven,speed,police,dead,mem,air});
      if(!S.calm||driven)mem.spin=(mem.spin+(speed*S.dt)/(m.wheels?.[0]?.[3]||.35))%TAU;
      const steer=clamp((v.steering||0)*(bike?.7:1),-.6,.6);
      for(const w of m.wheels||[]){const side=w[0]<-.01?-1:1,name=bike?'wheelBike':'wheel'+look.wheel;if(L===2&&d>70&&!bike&&w[5]===undefined)continue;
        const R=mul(at([w[0],w[1],w[2]]),mul(w[5]?rotY(steer+(side<0?Math.PI:0)):side<0?rotY(Math.PI):I34,mul(rotX(side<0?-mem.spin:mem.spin),[w[4]*.5,0,0,0, 0,w[3],0,0, 0,0,w[3],0])));
        push('vehicles',name,L,mul(M,R),IDENT,look.pal,{x:x.x,r:x.r,lamps:x.lamps,wear:look.wear,wheel:1});}
      if(m.fans&&L<2)for(const w of m.fans)push('vehicles','rotor',L,mul(M,mul(at([w[0],w[1],w[2]]),mul(rotY((S.calm?.2:S.t*(26+w[0]*3))%TAU),[w[3],0,0,0, 0,w[3],0,0, 0,0,w[3],0]))),IDENT,look.pal,{x:x.x,r:x.r,lamps:x.lamps,wear:0,ghost:1});
      if(!air&&!boat)blob(M,m.s[0]*.5+.12,m.s[2]*.5+.1,bike?.45:.8);
      if(lit&&!boat&&d<75){const f=[M[2],M[6],M[10]],q=point(M,[0,air?.3:.62,m.s[2]*.5+.05]);S.beams.push({p:q,d:nrm([f[0],f[1]-.12,f[2]]),k:driven?1.25:1,at:d});}
      if(d<70&&!boat){const f=[M[2],M[6],M[10]],nose=point(M,[0,air?.7:Math.min(1.05,m.s[1]*.6),m.s[2]*.36]);if(wear100<38||dead)smoke('f'+v.id,nose,dead?1:.6,dead?'#26282b':'#8f9499');else if(!air&&Math.abs(speed)<.4&&driven||mem.acc>1.8&&!bike&&!air)smoke('e'+v.id,point(M,[-m.s[0]*.3,.28,-m.s[2]*.5]),.22,'#a9adb0');if(!air&&S.rain>.2&&Math.abs(speed)>5)smoke('g'+v.id,point(M,[0,.18,-m.s[2]*.5-.2]),clamp(speed/22,.2,.6),'#b9c4cb');}
      doors(v,m,body||M,L,look,{bike,air,boat,driven,d,clear});
      if(bike&&(Math.abs(speed)>.3||driven)&&d<90)rider(v,M,mem,L,police,m.ride||[.29,1.05,.24,.85]);
      return true;
    }
    /* L'œil est-il dans le volume de la caisse ? */
    function within(M,m){const e=[S.eye[0]-M[3],S.eye[1]-M[7],S.eye[2]-M[11]],q=[0,1,2].map(i=>e[0]*M[i]+e[1]*M[4+i]+e[2]*M[8+i]);return q.every((a,i)=>a>m.o[i]-.12&&a<m.o[i]+m.s[i]+.12);}
    /* Selleries : coutures et panneaux ; la teinte suit le véhicule, sobre pour les services. */
    const TRIMS=Object.freeze([['#2b3036','#1d1b1a','#6d6a63'],['#4a4f55','#2a2522','#8b867b'],['#5b4636','#3a2a1f','#8a7f6e'],['#26343d','#17191b','#78807f'],['#7a7469','#4b3a2c','#a59f92'],['#4a2226','#231a1a','#7d756c']].map(Object.freeze));
    const cabinPal=(v,police)=>{const i=police?0:Math.floor(unit('sellerie'+v.id)*TRIMS.length),dim=S.night>.4,k='sellerie'+i+(dim?'n':'');let p=looks.get(k);if(!p){const [a,b,c]=TRIMS[i];p=palette({clothA:a,leather:b,clothB:c,trim:'#1e2124',dark:'#101214',second:'#3a4046',neon:dim?'#2c4a4c':'#7fc4c6'/* écrans en veilleuse la nuit */,lens:'#0a0f13',wood:'#5e4430'},{paint:1,second:1,clothA:1,clothB:1});looks.set(k,p);}return p;};
    /* Axe du volant : incliné vers le conducteur, d'un angle donné par le modèle. */
    const helm=(w,a)=>about(w,mul(rotX(w[4]-Math.PI/2),mul(rotY(a),rotX(Math.PI/2-w[4]))));
    function inside(v,M,cab,kind,d,look,x,o){const turn=clamp(v.steering||0,-.6,.6),near=o.cabin||d<9;
      push('cabins',kind,near?0:1,M,flat([I34,helm(cab.wheel,-turn*(o.air?.6:2.2))]),cabinPal(v,o.police),{x:x.x,r:x.r,lamps:[1,.05,.1,.1],inside:1,ghost:1,dry:1});
      /* Quelqu'un au volant dès que l'engin roule, et tant qu'il reste dans la circulation ; garé ou hors service : personne. */
      if(Math.abs(o.speed)>.3)o.mem.crew=S.t;const on=o.driven||!o.dead&&(v.ai&&!v.parked||S.t-(o.mem.crew??-99)<6);if(on&&(o.cabin||S.crew<5&&d<34)){S.crew++;crew(v,M,cab,o,o.cabin?0:d<8?1:2,turn);}}
    /* Son ombre est omise : celle de la caisse la couvre, et elle coûtait autant de tracés que le corps. */
    /* Conducteur : un habitant assis, mains sur la jante, ramené à la hauteur libre sous le pavillon. */
    function crew(v,M,cab,o,L,turn){const st=memory('r'+v.id,v.x,v.z,v.heading||0),look=S.look((o.police?'agent':'chauffeur')+v.id,o.police?{kind:'police',unitType:''}:{plain:1}),k=look.scale*cab.k,H=cab.hip,w=cab.wheel;animate(st,clips.sit?'sit':'idle');
      const q=p=>[(p[0]-H[0])/k,p[1]/k,p[2]/k];
      dress(st,look,M,L,W=>{const h=P3(W[0]),dy=H[1]/k+.02-h[1],dz=(H[2]-.02)/k-h[2];for(let j=0;j<24;j++){W[j]=W[j].slice();W[j][3]-=h[0];W[j][7]+=dy;W[j][11]+=dz;}lean(W,-.10);
        const T=helm(w,-turn*(o.air?.6:2.2)),c=Math.cos(w[4]),s=Math.sin(w[4]);
        for(const [e,a,b,z] of [[1,9,10,11],[-1,13,14,15]]){const p=point(T,[w[0]+e*w[3]*.94,w[1]+c*w[3]*(o.air?.45:.25),w[2]+s*w[3]*(o.air?.45:.25)]);reach(W,a,b,z,q([p[0]+e*.015,p[1]-.01,p[2]-.075*k]),[e*.55,-1,-.15]);}
        for(const [e,a,b,z,t] of [[1,16,17,18,19],[-1,20,21,22,23]])reach(W,a,b,z,q([H[0]+e*.10,cab.foot[0]+.03,cab.foot[1]-(e>0?.10:.02)]),[e*.18,1,.25],[t]);},place(0,H[0],0,0,k),o.cabin,true);}
    /* Vue depuis la place du conducteur : le véhicule entier est décalé pour que son œil tombe sur la caméra du jeu, qui ne bouge pas. */
    function cockpit(v,pose,{skin=null}={}){const kind=V[v.kind]?v.kind:BOAT.has(v.kind)?'boat':AIR.has(v.kind)||v.flying?'airSedan':'sedan',m=V[kind],cab=K()[kind];if(!S.glass||!m?.panes||!cab)return false;
      const h=v.heading||0,mem=memory('v'+v.id,v.x,v.z,h),air=AIR.has(kind),speed=Number.isFinite(v.speed)?v.speed:mem.speed,k=S.calm?0:1,R=pose?basis(pose.right,pose.up,pose.forward,[0,0,0]):mul(place(h,0,0,0),mul(rotZ(clamp(v.bank||0,-.5,.5)*.6),rotX(air?clamp(speed*.004,-.08,.08):0)));
      const e=point(R,[cab.eye[0],cab.eye[1],cab.eye[2]+.04]),shake=k*Math.min(1,Math.abs(speed)/12)*(Math.sin(S.t*11)*.0016+Math.sin(S.t*17.3)*.0010),M=mul(at([S.eye[0]-e[0],S.eye[1]-e[1]+shake,S.eye[2]-e[2]]),R),u=unit('teinte'+v.id),police=POLICE.has(kind)||v.police,key='v'+v.id+kind;
      let look=looks.get(key+'/poste');if(!look){look={pal:palette({paint:v.paint||'#7b828a',second:v.secondary||undefined,neon:police?'#4aa3ff':LK.LIGHTS[Math.floor(u*4.99)]}),wear:clamp(Number(v.wear)||.12+.35*unit('usure'+v.id),0,1)};looks.set(key+'/poste',look);}
      const lit=S.night>.25||v.v44Headlights?1:0,x={x:[M[3],M[7]+1,M[11]],r:BOAT.has(kind)?6:4.5,lamps:[lit?1:.06,.05,.05,.1],seams:m.seams||null,wear:look.wear*.6,car:1,clear:1,cabin:1,ghost:1};let pal=look.pal;if(skin){x.fin=[skin.k,1.6,1,.35];if(look.sk!==skin){look.sk=skin;look.skp=palette({paint:skin.pal[0],second:skin.pal[1],rim:'#2a2d31',neon:skin.pal[2],gold:skin.pal[3]},{paint:0});}pal=look.skp;}
      push('vehicles',kind,0,M,IDENT,pal,x);inside(v,M,cab,kind,0,look,x,{driven:true,speed,police,mem,air,cabin:1});
      for(const w of m.fans||[])push('vehicles','rotor',0,mul(M,mul(at([w[0],w[1],w[2]]),mul(rotY((S.calm?.2:S.t*(26+w[0]*3))%TAU),[w[3],0,0,0, 0,w[3],0,0, 0,0,w[3],0]))),IDENT,pal,{x:x.x,r:x.r,lamps:x.lamps,wear:0,ghost:1});
      if(lit&&!BOAT.has(kind))S.beams.push({p:point(M,[0,air?.3:.62,m.s[2]*.5+.05]),d:nrm([M[2],M[6]-.12,M[10]]),k:1.25,at:0});return true;}
    /* Volutes : bouffées qui montent, grossissent et se dissipent ; budget commun par image, rien en mode calme. */
    const PUFF=new Map();
    /* Bouffée posée par un autre système (bouche de vapeur, moteur, grenade à brume). Faux : au système de la dessiner lui-même. */
    function puff(x,y,z,r,tone,alpha,seed=.5){if(S.calm||S.puffs.length>=150)return false;if([x,y,z,r,alpha].every(Number.isFinite)&&r>0&&alpha>0)S.puffs.push([x,y,z,r,tone[0],tone[1],tone[2],Math.min(1,alpha),4.05+.9*(Math.abs(seed)%1)]);return true;}
    /* Mobilier des anciens lieux : place, niveau et teintes viennent de meuble-runtime. */
    function furniture(q,l,x){push(PROPS79,q.name,l,q.M,IDENT,q.pal,{x:q.x,r:q.r,robot:1,dry:1,...x});if(l<2&&q.foot)blob(q.M,q.foot[0],q.foot[1],.5);}
    function smoke(id,p,k,color,n=4){if(S.calm||S.fx>=26)return;const C=PUFF.get(color)||PUFF.set(color,[1,3,5].map(i=>(parseInt(color.slice(i,i+2),16)/255)**2.2)).get(color);const u=unit(id);for(let i=0;i<n&&S.fx<26;i++){const a=(S.t*(.34+.1*u)+i/n+u)%1,w=(.22+a*1.15)*k,o=Math.sin(i*4.1+u*20);S.fx++;/* bouffée douce : centre, rayon, teinte, opacité, graine ; dessinée avec les particules */S.puffs.push([p[0]+o*.12*k+a*a*.5*k,p[1]+a*1.5*k,p[2]+Math.cos(i*3.3+u*9)*.12*k,w*.62,...C,clamp(.55*(1-a)*Math.min(1,a*7),.02,.55),4.05+.9*((u*7+i*.37)%1)]);}}
    /* Étincelles d'un choc ou d'une panne. */
    function sparks(id,p,k=1){if(S.calm||!Z.spark||S.fx>=26)return;const n=Math.floor(S.t*9+unit(id)*9),u=unit(id+n);if(u<.35)return;S.fx++;const w=(.35+u*.7)*k;push('beasts','spark',0,mul(at(p),mul(rotY(u*9),mul(rotX(u*5),[w,0,0,0, 0,w,0,0, 0,0,w,0]))),IDENT,propPal('spark',id),{x:p,r:1,lamps:[1,1,1,1],robot:1,ghost:1});}
    /* Portière : s'ouvre et se referme quand on monte ou descend. */
    S.doorEvents=new Map();
    function doors(v,m,M,L,look,o){const e=S.doorEvents.get(v.id);if(!e||!Z.door)return;e.t+=S.dt;const T=1.5;if(e.t>=T){S.doorEvents.delete(v.id);return;}if(o.bike||o.boat||L>1)return;const a=Math.sin(Math.min(1,e.t/T)*Math.PI)**.6*1.12,side=e.side||1,y=o.air?.55:.62,k=clamp(m.s[1]/1.45,.85,1.5);
      push('beasts','door',L,mul(M,mul(at([side*(m.s[0]*.5-.02),y*k,.50*k]),mul(rotY(side*-a),mul(at([0,0,-.46*k]),[side*k,0,0,0, 0,k,0,0, 0,0,k,0])))),IDENT,look.pal,{x:[M[3],M[7]+1,M[11]],r:3,lamps:[.06,.03,.05,.05],wear:look.wear,car:1,...(o.clear>0&&Z.door.panes?{clear:o.clear}:{})});}
    function door(id,side=1){S.doorEvents.set(id,{t:0,side});if(S.doorEvents.size>8)S.doorEvents.delete(S.doorEvents.keys().next().value);}
    /* Bestiaire : `rig` du modèle, exécuté selon la marche (`pas`), la respiration (`vie`) ou le regard. */
    const AXIS={x:rotX,y:rotY,z:rotZ,s:a=>[1+a,0,0,0, 0,1-a,0,0, 0,0,1+a,0]};
    function beast(name,n,ground,o={}){const m=Z[name];if(!m)return false;const st=memory('z'+n.id,n.x,n.z,n.heading||0),sc=o.scale||1,u=unit(n.id)*9,calm=S.calm?.3:1,down=st.down=clamp((st.down||0)+S.dt*(o.down?1.4:-1.4),0,1);st.walk+=st.speed*S.dt*(m.pace||5)/sc;const go=clamp(st.speed*1.4,0,1)*(1-down),beat=S.t*(m.beat||2)*calm+u,
      rot=(m.rig||[]).map(q=>{if(!q)return null;const [ax,a,p,mode]=q,v=mode==='pas'?Math.sin(st.walk+p)*a*go+Math.sin(beat*.4+p)*.02-down*.5*Math.sign(a||1)*(p%2>1?1:-1)*.4:mode==='regard'?(o.gaze||Math.sin(S.t*.5+u)*a)*(1-down):Math.sin(beat+p)*a*(1-down*.9);return AXIS[ax](v);});
      const fly=m.fans?.length||o.fly,hover=fly?Math.sin(S.t*1.6+u)*.07*calm:0,sink=down*(fly?1.05*(o.drop||1):.30*(m.s?.[1]||.6)*.6),M=mul(place(st.yaw,n.x,ground+hover-sink*sc,n.z,sc),mul(rotX(fly?clamp(st.speed*.09,0,.3)+down*.35:o.pitch||0),rotZ(down*.22+(o.roll||0)))),d=dist(n.x,ground+.8,n.z),L=lod(d,sc),x={x:[n.x,ground+.8,n.z],r:1.9*sc,lamps:down>.5?[0,0,0,0]:[1,1,(S.t*1.6+u)%1<.5?1:.1,.75],robot:1};
      push('beasts',name,L,M,(m.joints||[]).length?flat(jointed(m.joints,rot,m.parents||[])):IDENT,o.pal||robotPal('z'+name,o.colors||{},{paint:1}),x);
      if(L<2&&down<.6)for(const w of m.fans||[])push('vehicles','rotor',L,mul(M,mul(at([w[0],w[1],w[2]]),mul(rotY((S.t*34+w[0]*9)%TAU),[w[3],0,0,0, 0,w[3],0,0, 0,0,w[3],0]))),IDENT,o.pal||robotPal('z'+name,o.colors||{},{paint:1}),{...x,ghost:1,wear:0});
      if(!o.swim)blob(place(st.yaw,n.x,ground,n.z,sc),(m.s?.[0]||.8)*.42,(m.s?.[2]||.8)*.42,fly?.3:.6);if(o.broken||down>.3&&down<1){const p=[n.x,ground+(fly?1.3:.6)*sc-sink,n.z];sparks('k'+n.id,p,.7);if(o.broken)smoke('k'+n.id,p,.35,'#7f858a',2);}return true;}
    /* Fiche du bestiaire → modèle et couleurs. */
    const BEASTS=Object.freeze({B01:['gullDrone',{paint:'#d9dcd8',second:'#4c6a7e',neon:'#59d9d2'}],B02:['mule',{paint:'#c98a2e',second:'#34383c',amber:'#ffb03a'}],B03:['hound',{paint:'#2a3138',second:'#c9ced2',neon:'#4aa3ff',blue:'#4aa3ff'}],B04:['halo',{paint:'#4a4f57',second:'#b8bcc0',neon:'#ff9a3a'}],B05:['spider',{paint:'#e6e2d6',second:'#5d8f8a',neon:'#7fe9c0'}],B06:['manta',{paint:'#1f4f66',second:'#2f86a0',neon:'#5fe6ff'}],B07:['crab',{paint:'#b5482c',second:'#d6cdb8',neon:'#ffd27a'}],B08:['lantern',{paint:'#8a7a55',second:'#d8cba4',amber:'#ffc35a'}],B09:['scout',{paint:'#cfd6d9',second:'#2f5f86',neon:'#8fe0ff'}],B11:['halo',{paint:'#e8e4da',second:'#cfa75a',neon:'#59d9d2'}],B13:['eel',{paint:'#2a1f3e',second:'#5a3f7a',neon:'#e04ac0'}],B14:['jelly',{paint:'#3f8f9a',second:'#7fc7cf',neon:'#7ff0ea',amber:'#ff8ad0'}],B15:['mussels',{paint:'#20283a',second:'#38415c',neon:'#7fd9ff'}],B18:['octopus',{paint:'#a8432f',second:'#d98a5a',neon:'#ffb45e'}],B19:['hullCrab',{paint:'#3f6f94',second:'#c9cdd0',amber:'#ffb03a'}],B20:['buoy',{paint:'#d8562c',second:'#e8e4da',amber:'#fff0b0'}]});
    const BEAST_SCALE={B04:1.15,B02:1.1,B07:.95,B19:1.15};
    function creature(id,q,ground,o={}){const b=BEASTS[id];if(!b||!Z[b[0]])return false;const w=b[0]==='manta'||b[0]==='jelly'||b[0]==='octopus'||b[0]==='eel';return beast(b[0],q,ground,{...o,swim:o.swim??w,scale:(BEAST_SCALE[id]||1)*(o.scale||1),pal:robotPal('b'+id,b[1],w?{paint:1,second:1}:{paint:1})});}
    function rider(v,M,mem,L,police,R){const st=memory('r'+v.id,v.x,v.z,v.heading||0),look=S.look('pilote'+v.id,police?{kind:'police',unitType:'intervention'}:{kind:'pilote',main:'#24282e',accent:v.paint});animate(st,'idle');st.ride={M,steer:clamp(v.steering||0,-.5,.5)};dress(st,look,M,L,W=>{
        const h=P3(W[0]),k=1/look.scale,dy=(R[3]+.10)*k-h[1],dz=-.38*k-h[2];for(let j=0;j<24;j++){W[j]=W[j].slice();W[j][7]+=dy;W[j][11]+=dz;W[j][3]-=h[0];}lean(W,R[1]-R[3]>.3?.2:.4);
        for(const [e,a,b,c] of [[1,9,10,11],[-1,13,14,15]])reach(W,a,b,c,[e*R[0]*k,(R[1]+.03)*k,(R[2]-.07-e*st.ride.steer*R[0])*k],[e*.8,-.5,-.35]);
        for(const [e,a,b,c,t] of [[1,16,17,18,19],[-1,20,21,22,23]])reach(W,a,b,c,[e*.17*k,.42*k,-.16*k],[e*.35,.25,1],[t]);},place(0,0,0,0,look.scale));}

    /* ---- habitants ---- */
    const usable=()=>[...heads.keys()];
    S.look=(id,o)=>{const key='p'+id;let k=looks.get(key);if(!k||k.set!==heads.size){k=wardrobe(id,{...o,from:o.plain?[]:usable(),kind:o.kind==='pilote'?'rider':o.kind});k.set=heads.size;looks.set(key,k);}return k;};
    const scratch={w:new Float32Array(288)};
    /* Dessine un personnage posé. `adjust(W)` retouche les os monde du squelette ; `inner` : échelle propre au personnage. */
    function dress(st,look,M,L,adjust,inner,bodiless=false,seated=false){
      const full=look.full,B=full&&heads.get(full.body),rig=B?B.skel:rigs[look.rig];if(!rig)return false;if(inner)M=mul(M,inner);
      const step=L===0?1:L===1?2:4;st.sets??=new Map();const due=!st.sets.size||st.look!==look||(S.n+hash(look.name))%step===0||adjust;
      if(st.look!==look){st.sets.clear();st.look=look;st.pieces=null;}
      const bones=(key,inverse,shift=0)=>{let b=st.sets.get(key);if(!b){b={m:new Float32Array(288),inverse,shift};st.sets.set(key,b);b.fresh=true;}return b;};
      if(!st.pieces)compose(st,look,rig,bones);
      if(due){st.pose=EN.samplePose(clips[st.cur],st.t,24,st.pose||undefined);if(st.mix<1&&st.prev){st.pose2=EN.samplePose(clips[st.prev],st.prevT,24,st.pose2||undefined);const s=st.mix*st.mix*(3-2*st.mix);EN.blendPose(st.pose,st.pose2,1-s);}mixLayer(st);
        EN.skinMatrices(rig,st.pose,scratch.w,st.gaze||0);const W=EN.skinMatrices.w;if(adjust)adjust(W);if(L<2){const g=st.hands??={};for(const [h,f] of [[11,10],[15,14]]){const a=P3(W[f]),b=P3(W[h]);g[h]={p:b,d:nrm(sub(b,a))};}g[3]=P3(W[3]);}for(const b of st.sets.values())EN.bindMatrices(rig,b.inverse,b.m,b.shift);}
      const box={x:[M[3],M[7]+.95,M[11]],r:1.35};
      for(const q of st.pieces){if(L>0&&q.near&&L>1||seated&&BULKY.test(q.mesh||'')||bodiless&&(q.head||!ARMS.test(q.mesh)))continue;if(q.head)S.list.push({person:q.id,range:q.ranges[Math.min(L,q.ranges.length-1)],root:M,bones:q.set.m,tint:q.tint,lod:L,...box});else push('people',q.mesh,L,M,q.set.m,q.pal,{...box,body:1,...(seated?{dry:1,ghost:1}:{})});}
      if(seated)return true;const lie=FLOOR.has(st.cur)?1.7:1;blob([M[0],0,M[2],M[3],M[4],1,M[6],M[7],M[8],0,M[10],M[11]],.42,.42*lie,.55);return true;
    }
    /* Au volant : ni sac ni tablier ; vu de ses propres yeux, on ne garde que les bras et les jambes. */
    const BULKY=/-(backpack|satchel|apron)$/,ARMS=/-(arms|gloves|tee|shirt|hoodie|jacket|coat|blazer|hivis|armour|jeans|wide|cargo|skirt|leggings|sneakers|boots|cyberarm)$/;
    const NEAR_ONLY=/-(gloves|satchel|phones|visor|mask|cyberarm)$/;
    function compose(st,look,rig,bones){const P=st.pieces=[],own=()=>bones('rig',rig.inverse);
      const headPiece=(id,ranges,tint,shift=0)=>{const h=heads.get(id);if(h&&ranges[0]?.[1])P.push({head:true,id,ranges,tint:tintOf(h,tint,look.full?look.full.dye:look.dye,look.full?.hair||look.hair,shift,look.full?.color),set:bones(id+'/'+shift.toFixed(4),h.skel.inverse,shift)});};
      if(look.full){const by=new Map();for(const l of [0,1,2])LK.pieces(look.full,id=>heads.get(id).m,l).forEach((q,i)=>{const k=i;(by.get(k)||by.set(k,{id:q.id,ranges:[],tint:q.tint,shift:q.shift||0}).get(k)).ranges.push(q.range);});for(const q of by.values())headPiece(q.id,q.ranges,q.tint,q.shift);return;}
      const F=look.face&&heads.get(look.face)?.m,local=LOCAL_HAIR.includes(look.hair),Hm=!local&&look.hair&&heads.get(look.hair)?.m,skin=LK.linear(look.skin),dye=look.dye?LK.linear(look.dye.root):null,shiftHair=F?F.front-rig.front:0;
      for(const q of look.items){const hairish=/-(phones|visor|mask)$/.test(q.mesh),hair=/-(crop|curls|bun|cap|beanie)$/.test(q.mesh);P.push({mesh:q.mesh,pal:q.pal,near:NEAR_ONLY.test(q.mesh),set:hair&&F?bones('coiffure/'+look.face,fitHair(rig,heads.get(look.face))):hairish&&F?bones('coiffe',rig.inverse,shiftHair):own()});}
      if(!F)return;const all=(m,i)=>m.parts.map(p=>p[i]);headPiece(look.face,all(F,1),{skin,hair:dye||null,ref:F.look});
      if(local||Hm&&look.hair!==look.face){headPiece(look.face,[F.cap],{skin,hair:local&&dye?dye.map(v=>v*.3):dye,ref:F.look});headPiece(look.face,[F.capFront],{skin,hair:local||LK.HAIRDOS[look.hair]?.open?skin:dye,ref:F.look});}
      if(Hm)headPiece(look.hair,all(Hm,2),{skin,hair:dye,ref:Hm.look},F.front-Hm.front);
    }
    /* Uniformes de coloration d'une pièce texturée (mêmes conventions que les salles). */
    function tintOf(h,t,dye,hair,shift,color){const T=new Float32Array(16),R=new Float32Array(12),D=LK.dyeParams(dye),Hh=heads.get(hair)||h,top=h.headAt[1]+(Hh.hairTop||.2),four=(c,k=1)=>c?[...c,k]:[0,0,0,0],w=color?.[3],ht=h.m.boxS[1];
      ['skin','hair','a','b'].forEach((k,i)=>{R.set(t.ref[k],i*3);if(t[k]){T.set(t[k],i*4);T[i*4+3]=1;}});
      return {tint:T,ref:R,dye:new Float32Array([...four(D.tip),...four(D.streak)]),dyeP:new Float32Array(D.p),hairO:new Float32Array([h.headAt[0],top,h.headAt[2]-shift,1/(Hh.hairLength||.2)]),weave:new Float32Array(w==='dégradé'?[1,ht*.56,ht*.2,0]:w?[LK.WEAVES[w],{carreaux:11,rayures:24,pois:17}[w],ht*.2,0]:[0,0,0,0]),weaveC:new Float32Array(w?four(LK.linear(color[4]),w==='dégradé'?.9:.8):[0,0,0,0])};}
    /* Clip voulu d'après ce que fait l'habitant dans le jeu. `act` : mouvement demandé par une scène. */
    const WORK=Object.freeze({docker:['carry','idle','hammer','look'],mecano:['repair','weld','look','repair'],marchand:['talk2','type','offer','look'],soin:['type','phone','look','talk'],garde:['guard','guard','look','salute'],pecheur:['fish','fish','look','repair'],cuisine:['eat','talk2','offer','sweep'],bureau:['phone','type','talk','look'],culte:['meditate','look','bow','sad'],art:['dance','photo','stretch','talk2'],entretien:['sweep','sweep','repair','look'],defaut:['phone','idle','look','type']});
    const TRADE=[[/dock|cargo|fret|livr|manut|contreb/i,'docker'],[/m[ée]can|r[ée]par|soud|forge|techn|ouvrier|plomb|[ée]lectr/i,'mecano'],[/vend|march|commer|courtier|caiss|recrut/i,'marchand'],[/infirm|chirurg|m[ée]dec|soign|secour|pharma/i,'soin'],[/garde|gardien|agent|s[ée]cur|mercen|vigile|police|milit/i,'garde'],[/p[êe]ch|plong|marin|pilote|batel/i,'pecheur'],[/cuisin|serv|bar|caf|resta|boulang/i,'cuisine'],[/avocat|huissier|journal|bureau|juge|archiv|m[ée]diat|ing[ée]n|cadre/i,'bureau'],[/p[èe]ler|pr[êe]tre|cyberman|moine|ch[œo]e?ur|foi/i,'culte'],[/artist|dans|music|chant|peint|photo|com[ée]d|mod/i,'art'],[/net+oy|balay|entretien|jardin|voirie/i,'entretien']];
    const tradeOf=s=>{for(const [r,k] of TRADE)if(r.test(s||''))return k;return null;};
    const FLOOR=new Set(['down','downfront','fall','fallfront']),SEATED=new Set(['sit','sittalk','sitphone','sitdrink','sitground','meditate']);
    function clipOf(n,st,x){
      if(x.act&&clips[x.act])return x.act;if(x.down)return unit(n.id+'chute')<.5&&clips.downfront?'downfront':'down';if(x.yield)return clips.handsup?'handsup':'look';
      const v=st.speed;if(n.panic>0&&clips.flee)return v>1.5?'flee':v>.35?'run':'cower';if(v>(st.cur==='run'?1.75:2.15)&&clips.run)return 'run';if(v>.22)return 'walk';if(x.talk)return 'talk';if(n.panic>0)return 'look';
      const a=n.v22Activity,u=unit(n.id+'/'+Math.floor((S.t+unit(n.id)*30)/14));let q;
      if(a==='travail'){q=WORK[tradeOf(x.trade||n.job||n.v22Job||n.role)||'defaut'];q=q[Math.floor(u*q.length)];}
      else if(a==='loisir')q=['talk2','idle2','sway','phone','laugh','photo','stretch','sitground'][Math.floor(u*8)];
      else if(a==='trajet')q=u<.5?'phone':'idle2';else q=['idle','idle2','look','phone','talk2','laugh','guard'][Math.floor(u*7)];
      return clips[q]?q:clips[{stretch:'sway',laugh:'talk2',photo:'phone'}[q]]?{stretch:'sway',laugh:'talk2',photo:'phone'}[q]:'idle';}
    /* Passages obligés : on s'assoit, on tombe et on se relève au lieu de sauter d'une pose à l'autre. */
    const ENTER={down:'fall',downfront:'fallfront',sit:'sitdown',sittalk:'sitdown',sitphone:'sitdown',sitdrink:'sitdown'},span=c=>(c.frames-1)/c.fps;
    function animate(st,want){
      if(!clips[want])want='idle';if(!st.cur||!clips[st.cur])st.cur=want;
      let c=clips[st.cur];const done=c.once&&st.t>=span(c)-.02,low=FLOOR.has(st.cur);let next=want;
      if(want!==st.goal){if(st.goal!==undefined&&ENTER[want]&&clips[ENTER[want]]&&!FLOOR.has(st.cur)&&!SEATED.has(st.cur))st.via=ENTER[want];else if(low&&!FLOOR.has(want)&&clips.getup)st.via='getup';else st.via=null;st.goal=want;}
      if(st.via){next=st.via;if(st.cur===st.via&&done){st.via=null;next=want;}}
      else if(c.once&&!done&&st.cur!==want)next=st.cur;
      if(next!==st.cur&&(st.mix>=1||FLOOR.has(next))){st.prev=st.cur;st.prevT=st.t;st.cur=next;st.mix=0;c=clips[next];st.t=c.once?0:next==='walk'?st.walk:unit(next+st.id)*span(c);}
      const rate=st.cur==='walk'?clamp(st.speed/1.22,.35,2.1):c.speed?clamp(st.speed/c.speed,.45,1.7):S.calm&&!c.once?.4:1;st.t+=S.dt*rate;if(c.once)st.t=Math.min(st.t,span(c)*.9998);
      const o=clips[st.prev];if(o){st.prevT+=S.dt*(st.prev==='walk'?.7:1);if(o.once)st.prevT=Math.min(st.prevT,span(o)*.9998);}st.mix=Math.min(1,st.mix+S.dt*(c.once?6:3.4));}
    /* Geste du haut du corps joué par-dessus la marche ou l'attente. `loop` : tant qu'on le demande ; sinon une fois par `key`. */
    function gesture(st,name,{key=null,rate=1}={}){const c=name&&clips[name],L=st.layer;
      if(key!==null&&c&&st.key!==key){st.key=key;st.layer={name,t:0,w:0,shot:1,rate};}
      else if(key===null&&(!L||!L.shot)){if(c&&L?.name!==name)st.layer={name,t:unit(st.id+name)*span(c),w:L?.w||0,rate};if(!c&&L)L.out=1;else if(st.layer)st.layer.out=0;}
      const q=st.layer;if(!q)return;const d=span(clips[q.name]);q.t+=S.dt*q.rate;const end=q.shot&&q.t>d-.16||q.out;q.w=clamp(q.w+S.dt*(end?-6:7),0,1);if(q.shot&&q.t>=d||q.out&&q.w<=0)st.layer=null;}
    const HAND={l:[9,10,11],r:[13,14,15]};
    function mixLayer(st){const q=st.layer;if(!q||q.w<=0)return;const c=clips[q.name],p=st.pose3=EN.samplePose(c,Math.min(q.t,span(c)*.9998),24,st.pose3||undefined),A=st.pose.q,B=p.q,w=q.w*q.w*(3-2*q.w);
      for(const j of UPPER){let d=0;const i=j*4;for(let k=0;k<4;k++)d+=A[i+k]*B[i+k];const e=(d<0?-1:1)*w,f=1-w;let l=0;for(let k=0;k<4;k++){A[i+k]=A[i+k]*f+B[i+k]*e;l+=A[i+k]*A[i+k];}l=Math.sqrt(l)||1;for(let k=0;k<4;k++)A[i+k]/=l;}}
    /* Accessoires tenus : [maillage, main, décalage, rotation]. Dessinés seulement si le modèle existe. */
    const HELD=Object.freeze({drink:['cup',15,[0,0,0]],sitdrink:['cup',15,[0,0,0]],sweep:['broom',15,[0,0,0]],carry:['crate',0,[0,1.02,.44]],carrywalk:['crate',0,[0,1.02,.44]],repair:['wrench',15,[0,0,0]],hammer:['mallet',15,[0,0,0]],weld:['torch',15,[0,0,0]],fish:['rod',15,[0,0,0]],photo:['camera',15,[.10,0,0]],phone:['handset',15,[0,0,0]],sitphone:['handset',15,[.03,0,0]],eat:['snack',15,[0,0,0]],umbrella:['umbrella',15,[0,0,0]]});
    function held(st,M,L,x){const name=st.layer&&HELD[st.layer.name]?st.layer.name:st.mix>.5?st.cur:null,h=name&&HELD[name];if(!h||L>1||!Z[h[0]]||!st.hands)return;const W=h[1]?st.hands[h[1]]:null;let Q;
      if(!W){const b=st.hands[3];Q=mul(M,at([b[0],b[1]-.16,b[2]+.36]));}else{const p=W.p,d=W.d,up=h[0]==='umbrella'||h[0]==='cup'||h[0]==='rod'||h[0]==='broom';Q=mul(M,mul(at([p[0]+d[0]*.07+h[2][0],p[1]+d[1]*.07+h[2][1],p[2]+d[2]*.07+h[2][2]]),up?h[0]==='rod'?rotX(.95):h[0]==='broom'?mul(rotX(.42),rotZ(.18)):I34:between([0,1,0],d)));}
      push('beasts',h[0],Math.min(2,L+1),Q,IDENT,propPal(h[0],st.id),{...x,r:1.4,lamps:[1,1,(S.t*11)%1<.6?1:.4,1],robot:1});}
    const PROPS=Object.freeze({umbrella:['#24303e','#7a2433','#1d5f63','#c9a24a','#3b3f45'],crate:['#8a5a34','#3f6f74','#a33e2a','#55605a'],cup:['#e9e4d8','#c94f33','#2d6e73'],handset:['#17191c','#d9d4c8','#5d2745'],casing:['#c9a24a']});
    const propPal=(k,id)=>{const a=PROPS[k]||['#7a858c'],i=Math.floor(unit(k+id)*a.length);return robotPal('o'+k+i,{paint:a[i],second:'#d8d2c4',trim:'#22262a',dark:'#15171a',wood:'#8a6238',neon:'#7fe9e4',amber:'#ffb45e',metal:'#b3b9be'},{paint:1});};
    function person(n,ground,x={}){
      const h=n.heading||0,st=memory('a'+n.id,n.x,n.z,h),d=dist(n.x,ground+1,n.z),L=lod(d,.8),look=S.look(n.id,{kind:n.police?'police':x.kind||'habitant',unitType:n.unitType||'',role:x.role??n.role??'',accent:x.accent,main:x.main});
      animate(st,clipOf(n,x.afloat?{...st,speed:0,cur:st.cur}:st,x));const low=FLOOR.has(st.cur),moving=st.cur==='walk'||st.cur==='run',u=unit(n.id+'main');
      if(x.shot)gesture(st,x.shot[0],{key:x.shot[1],rate:x.shot[2]||1});else gesture(st,low?null:S.rain>.25&&!look.weapon&&!n.police&&(st.cur==='walk'||st.cur==='idle'||st.cur==='idle2')&&u<.55?'umbrella':moving&&st.cur==='walk'&&!look.weapon&&!n.police&&u>.62?u>.90?'carry':u>.80?'drink':'phonewalk':null);
      let gaze=0;if(d<4.2&&!x.aim&&!low){const q=wrap(Math.atan2(S.eye[0]-n.x,S.eye[2]-n.z)-st.yaw);if(Math.abs(q)<1.6)gaze=clamp(q,-.8,.8);}st.gaze=(st.gaze||0)+(gaze-(st.gaze||0))*Math.min(1,S.dt*4);
      const s=look.scale*(x.scale||1),M=place(st.yaw,n.x,ground,n.z,s),fast=st.speed>1.7&&st.cur==='walk';
      let adjust=fast&&!look.full?W=>lean(W,clamp((st.speed-1.7)*.16,0,.2)):null;
      if(look.weapon&&A[look.weapon]&&low){push('weapons',look.weapon,Math.min(2,L+1),mul(M,mul(at([-.72,.035,-.35]),mul(rotY(.7),rotZ(Math.PI/2)))),IDENT,weaponPal(look.weapon,x.accent||'#8a3a2a'),{x:[n.x,ground+.1,n.z],r:1.8,cut:1});}
      else if(look.weapon&&A[look.weapon]&&st.cur!=='handsup'&&st.cur!=='cower'){const busy=st.layer?.shot?st.layer.name:'';const blade=look.weapon==='blade',small=look.weapon==='pistol',g=blade?[-.24,1.05,.30]:small?[-.05,1.36,.46]:[-.13,1.27,.26],f=blade?null:small?[-.02,1.345,.43]:[-.05,1.29,.26+(look.weapon==='smg'?.22:.34)],up=x.aim?0:-.16,G=[g[0],g[1]+up,g[2]],Q=f&&[f[0],f[1]+up*(small?1:1.4),f[2]];
        adjust=W=>{if(fast)lean(W,.12);if(busy==='melee')return;reach(W,13,14,15,[G[0]-.01,G[1]-.03,G[2]-.07],[-.8,-.75,-.2]);if(Q&&busy!=='reload')reach(W,9,10,11,[Q[0]+.02,Q[1]-.05,Q[2]-.06],[.75,-.8,.1]);};
        if(L<2||d<60)push('weapons',look.weapon,Math.min(2,L+1),mul(M,mul(at(G),rotX(x.aim?0:.16))),IDENT,weaponPal(look.weapon,x.accent||'#8a3a2a'),{x:[n.x,ground+1,n.z],r:1.4,cut:1});}
      const ok=dress(st,look,M,L,adjust);if(ok&&!look.weapon)held(st,M,L,{x:[n.x,ground+1,n.z]});return ok;
    }
    /* Le jeu place parfois quelqu'un sur le plan d'eau : une barque fictive le porte. Rend la hauteur de pont à ajouter. */
    function afloat(id,x,z,y,yaw,size=1){const m=C.skiff;if(!m)return 0;const t=S.t+unit(id)*40,k=S.calm?.3:1,u=unit('barque'+id),M=mul(place(yaw,x,y+.06+Math.sin(t*1.1)*.03*k,z,size),mul(rotZ(Math.sin(t*.8)*.02*k),rotX(Math.sin(t*.63)*.015*k)));
      push('creatures','skiff',lod(dist(x,y,z),size),M,IDENT,robotPal('b'+Math.floor(u*5),{paint:['#e6e3da','#2f5f86','#b0462f','#d9a02e','#3f7f74'][Math.floor(u*5)],second:'#e9e6dd',trim:'#23272c',dark:'#1a1c1f'},{paint:1}),{x:[x,y+.3,z],r:1.7*size,lamps:[.06,.03,.05,.05],robot:1});return .06+(m.deck||.16)*size;}
    S.afloat=afloat;
    /* ---- robots et créatures ---- */
    const robotPal=(key,o,x)=>{let p=looks.get(key);if(!p){p=palette(o,x);looks.set(key,p);}return p;};
    function walker(name,n,ground,scale,pal,o={}){const m=C[name],st=memory('m'+n.id,n.x,n.z,n.heading||0);st.walk+=st.speed*S.dt*5.2/scale;const k=clamp(st.speed*.9,0,1),a=Math.sin(st.walk)*.55*k,b=Math.sin(st.walk+Math.PI)*.55*k,bend=q=>Math.max(0,Math.sin(q+.9))*.7*k,idle=Math.sin(S.t*1.3+unit(n.id)*9)*.04*(S.calm?.2:1),aim=o.aim?1:0,strike=o.strike||0;
      const es=collapse(st,o.down,1.5),live=1-es,hitK=flinch(st,o.hit),buckle=es*(1-Math.max(0,es-.6)*.6);
      const rot=[null,rotX(-a*live-buckle*1.15),rotX(bend(st.walk+Math.PI)*live+buckle*1.9),rotX(-b*live-buckle*.75),rotX(bend(st.walk)*live+buckle*1.6),rotX((aim?-1.25+strike*.5:a*.7+idle)*live+es*.5),rotX((aim?-.25:-.25*k)*live-es*.3),rotX((aim?-1.35-strike*.6:b*.7-idle)*live+es*.25),rotX((aim?-.15:-.25*k)*live-es*.6),mul(rotY(((o.gaze||0)+Math.sin(S.t*.5+unit(n.id)*7)*.25*(aim?0:1))*live),rotX(es*.55-hitK*.3))],M=mul(place(st.yaw,n.x,ground+Math.abs(Math.sin(st.walk))*.02*k*live-es*.42*scale,n.z,scale),mul(rotX(es*.34-hitK*.12),rotZ(es*.12+Math.sin(hitK*9)*hitK*.05))),L=lod(dist(n.x,ground+1,n.z),scale),c=[n.x,ground+1.1*scale*(1-es*.55),n.z];
      push('creatures',name,L,M,flat(jointed(m.joints,rot,GUARD)),pal,{x:[n.x,ground+1,n.z],r:1.7*scale,lamps:dying(es,n.id,[1,1,(S.t*2)%1<.5?1:.1,.6]),robot:1});blob(M,.45+es*.12,.42+es*.2,.6);wreck(n.id,c,es,hitK);return true;}
    /* Machine hors service : affaissement progressif, témoins qui vacillent, étincelles puis fumée. */
    function collapse(st,down,rate){const v=st.down=clamp((st.down||0)+S.dt*(down?rate:-1.2),0,1);return v*v*(3-2*v);}
    function flinch(st,key){if(key!==undefined&&key!==null&&st.hitKey!==key){if(st.hitKey!==undefined)st.hitT=1;st.hitKey=key;}else if(st.hitKey===undefined)st.hitKey=key??null;return st.hitT=Math.max(0,(st.hitT||0)-S.dt*3.4);}
    const dying=(es,id,on)=>es<=0?on:es>=1?[0,0,0,0]:on.map(v=>v*(Math.sin(S.t*47+unit(id)*9)>es*2-1?1:.05));
    function wreck(id,p,es,hit){if(hit>.35||es>.05&&es<1||es>=1&&(S.t*.35+unit(id))%1<.08)sparks('w'+id,p,.75);if(es>.5)smoke('w'+id,p,.42,'#6c7176',3);}
    function flyer(name,q,ground,pal,o={}){const m=C[name],st=memory('m'+q.id,q.x,q.z,q.heading||0),y=ground+Math.sin((q.phase||S.t)*(q.phase?3:1.6))*.08*(S.calm?.3:1)+(o.lift||0),es=collapse(st,o.down,1.7),hitK=flinch(st,o.hit),M=mul(place(st.yaw+es*2.4,q.x,y-es*es*1.12+Math.sin(hitK*12)*hitK*.05,q.z,o.scale||1),mul(rotX(clamp(st.speed*.09,0,.3)*(1-es)+es*.28-hitK*.2),rotZ(es*.36+Math.sin(hitK*15)*hitK*.16))),L=lod(dist(q.x,y+1.2,q.z)),c={x:[q.x,y+1.2,q.z],r:1.3,lamps:dying(es,q.id,[1,1,(S.t*2.4)%1<.5?1:.08,1]),robot:1};wreck(q.id,[q.x,y+1.25-es*1.05,q.z],es,hitK);if(es<1&&!o.down||es<.6)blob(place(st.yaw,q.x,ground,q.z),.34,.34,.3);
      push('creatures',name,L,M,IDENT,pal,c);if(L<2&&es<.9)for(const w of m.fans||[])push('vehicles','rotor',L,mul(M,mul(at([w[0],w[1],w[2]]),mul(rotY((S.t*34*(1-es)+w[0]*9)%TAU),[w[3],0,0,0, 0,w[3],0,0, 0,0,w[3],0]))),IDENT,pal,{...c,ghost:1,wear:0});return true;}
    function robot(q,ground,e={}){
      const hostile=!!q.hostile,ds={down:e.down,hit:e.hit,strike:e.strike||0};
      if(q.w79Beast&&creature(q.w79Beast,q,ground,{down:e.down,broken:q.w79State==='panne'}))return true;
      if(q.v32Enemy){const role=q.v32Role||'rifle',c=q.v32Color||[.5,.2,.1],aim=/attack|combat|fire|alert|engage|cover/i.test(q.state||'')||q.detect>.8;
        if(role==='drone'&&C.droneHostile)return flyer('droneHostile',q,ground,robotPal('q'+q.id,{paint:c,second:'#1b1d20',neon:'#ff4a2e'},{paint:1}),ds);
        if(role==='turret'&&C.turret){const st=memory('m'+q.id,q.x,q.z,q.heading||0),es=collapse(st,e.down,1.1),hk=flinch(st,e.hit),M=place(0,q.x,ground,q.z);wreck(q.id,[q.x,ground+1.1,q.z],es,hk);push('creatures','turret',lod(dist(q.x,ground+1,q.z)),M,flat([I34,about(C.turret.joints[1],mul(rotY(st.yaw+Math.sin(hk*14)*hk*.12),rotX(es*.42-ds.strike*.07)))]),robotPal('q'+q.id,{paint:c,second:'#3a3e43',neon:'#ff4a2e'},{paint:1}),{x:[q.x,ground+1,q.z],r:2,lamps:dying(es,q.id,[1,1,1,1]),robot:1});blob(M,.7,.7,.6);return true;}
        if(role==='heavy'||role==='boss')return walker('guardHeavy',q,ground,.95,robotPal('q'+q.id,{paint:c,second:'#24272b',trim:'#17191c',neon:'#ff5a2e'},{paint:1}),{aim,...ds});
        return person({id:q.id,x:q.x,z:q.z,heading:q.heading,role:''},ground,{kind:'garde',role,accent:c,main:'#2a2c30',aim:aim&&!e.down,down:e.down,yield:e.yield,act:e.act,shot:e.shot});}
      if(q.kind==='policeDrone')return flyer(hostile?'droneHostile':'drone',q,ground,robotPal(hostile?'dh':'dp',hostile?{paint:'#7a1f1a',second:'#1d1e21',neon:'#ff4a2e'}:{paint:'#25405e',second:'#dfe3e6',neon:'#4aa3ff'},{paint:1}),ds);
      if(q.kind==='security'||hostile)return walker(q.v26BossId?'guardHeavy':'guard',q,ground,1.06,robotPal((hostile?'gh':'gp')+(q.v26BossId||''),q.v26BossId?{paint:q.v26BossColor||'#8a2a22',second:'#202226',neon:q.v26Shield?'#5ad9ff':'#ff4a2e'}:hostile?{paint:'#6e2019',second:'#202226',neon:'#ff4a2e'}:{paint:'#6f7a82',second:'#e2e4e2',neon:'#4aa3ff'},{paint:1}),{aim:hostile,...ds});
      const m=C.service;if(!m)return false;const st=memory('m'+q.id,q.x,q.z,q.heading||0),u=unit(q.id),es=collapse(st,e.down,1.2),hk=flinch(st,e.hit),M=mul(place(st.yaw,q.x,ground,q.z,1.05),mul(rotX(clamp(st.speed*.05,0,.1)-hk*.12),rotZ(es*.22+Math.sin(hk*12)*hk*.06)));wreck(q.id,[q.x,ground+.8,q.z],es,hk);
      push('creatures','service',lod(dist(q.x,ground+1,q.z)),M,flat([I34,about(m.joints[1],mul(rotY(Math.sin(S.t*.4+u*9)*.5*(1-es)),rotX(es*.6)))]),robotPal('s'+Math.floor(u*4),{paint:['#e4e1d6','#3f8f94','#d08a3a','#c9cdd0'][Math.floor(u*4)],second:'#d9dad6',trim:'#2a2e33',neon:'#59d9d2'},{paint:1}),{x:[q.x,ground+.7,q.z],r:1.1,lamps:dying(es,q.id,[1,1,.4,.6]),robot:1});blob(M,.42,.38,.6);return true;
    }
    function animal(a,ground){
      if(a.w79Beast&&creature(a.w79Beast,a,ground))return true;
      const kind=C[a.kind]?a.kind:'cat',m=C[kind];if(!m)return false;const st=memory('b'+a.id,a.x,a.z,a.heading||0),u=unit(a.id),fur=COATS[kind]?.[Math.floor(u*COATS[kind].length)];
      if(kind==='gull'){ // au sol quand il s'arrête, en vol bas sinon
        st.lift=(st.lift??0)+((st.speed>.16||dist(a.x,ground+1.6,a.z)<3.4?1:0)-(st.lift??0))*Math.min(1,S.dt*1.8);const up=st.lift,y=ground+up*(2.6+u*2.4+Math.sin(S.t*.5+u*9)*.4),flap=Math.sin(S.t*(6+u*2)+u*9)*(Math.sin(S.t*.45+u*20)>-.1?.55:.08)*up*(S.calm?.4:1),fold=1-up;
        const wing=e=>mul(rotZ(e*(flap+up*.08)),mul(rotY(e*1.38*fold),mul(rotZ(-e*.1*fold),[1-.45*fold,0,0,0, 0,1,0,0, 0,0,1-.25*fold,0]))),rot=[null,wing(1),wing(-1),rotY(Math.sin(S.t*.8+u*5)*.5*fold),up>.5?rotX(1.2):null,up>.5?rotX(1.2):null,mul(rotY(e2(1,fold)),rotZ(flap*.7)),mul(rotY(e2(-1,fold)),rotZ(-flap*.7))];
        push('creatures','gull',lod(dist(a.x,y,a.z),.6),place(st.yaw,a.x,y,a.z,1.05),flat(jointed(m.joints,rot,GULL)),robotPal('gull',{paint:'#e9e9e4',second:'#a9b2b8',dark:'#17181a',amber:'#d8962a',trim:'#9aa4ab'},{paint:2,second:2,trim:2,white:2}),{x:[a.x,y,a.z],r:.9,robot:1});if(up<.3)blob(place(0,a.x,ground,a.z),.14,.14,.5);return true;}
      const s={dog:1,cat:1.05,rat:1.1}[kind]||1;st.walk+=st.speed*S.dt*(kind==='dog'?6.5:kind==='cat'?11:26);const k=clamp(st.speed*1.6,0,1),q=(o)=>rotX(Math.sin(st.walk+o)*.5*k),rot=[null,q(0),q(Math.PI),q(Math.PI*1.1),q(.1),mul(rotY(Math.sin(S.t*.7+u*6)*.35*(1-k*.6)),rotX(Math.sin(S.t*.31+u*4)*.12)),mul(rotY(Math.sin(S.t*(kind==='dog'?7:1.4)+u)*.4*(S.calm?.3:1)),rotX(-.1))];
      push('creatures',kind,lod(dist(a.x,ground,a.z),.55),place(st.yaw,a.x,ground+Math.abs(Math.sin(st.walk))*.012*k,a.z,s),flat(jointed(m.joints,rot)),robotPal(a.kind+Math.floor(u*9),{paint:fur?.[0]||'#6d6257',second:fur?.[1]||'#3a332d',skin:'#a8796a',leather:'#7a2a22'},{paint:2,second:2}),{x:[a.x,ground+.3,a.z],r:.8*s,robot:1});blob(place(st.yaw,a.x,ground,a.z),kind==='rat'?.07:.16,kind==='rat'?.16:.42,.55);return true;
    }
    /* Caisse de tramway : `c` vient de city-life ; fondu tramé aux bouts de l'axe connu. */
    function tram(id,c,ground){const n=c.mid?'tramMid':'tram';if(!Z[n])return false;const u=unit(id),M=place(c.heading,c.x,ground,c.z),night=S.night>.25?1:.35;push('beasts',n,lod(dist(c.x,ground+1.5,c.z),4.5),M,IDENT,robotPal('tram'+Math.floor(u*3),{paint:['#e8e6de','#d9b23e','#2f7f8c'][Math.floor(u*3)],second:'#2a3138',trim:'#3c4248',neon:['#e04ac0','#3fd8d0','#ffb45e'][Math.floor(u*3)],amber:'#ffb03a'},{paint:0}),{x:[c.x,ground+1.6,c.z],r:5.2,lamps:[night,c.brake?1:.12,1,night],car:1,wear:.15,...(c.fade?{fade:c.fade,ghost:1}:{})});blob(M,1.35,4.3,.55);
      if(!c.mid&&S.night>.25&&!c.fade&&S.beams.length<10){const f=[M[2],M[6],M[10]],p=point(M,[0,.95,4.3]);S.beams.push({p,d:nrm([f[0],f[1]-.12,f[2]]),k:1.1,at:dist(...p)});}return true;}
    const e2=(e,f)=>e*.35*f;
    /* Arme d'usine : acier teinté d'un soupçon de la couleur du modèle, l'accent reste sur les parties lumineuses (classe 20 du moteur). */
    const steel=c=>{const h=/^#([0-9a-f]{6})$/i.exec(c)?.[1]||'5a6a70',b=[34,37,42];return '#'+[0,1,2].map(i=>Math.round(b[i]+parseInt(h.substr(i*2,2),16)*.20).toString(16).padStart(2,'0')).join('');};
    const weaponPal=(id,c,skin)=>skin?robotPal('w'+id+'/'+skin.id,{paint:skin.pal[0],second:skin.pal[1],trim:'#24272b',dark:'#141518',metal:'#8d949b',leather:'#1d1c1e',clothA:'#23292f',clothB:skin.pal[2],neon:skin.pal[2],gold:skin.pal[3],lens:'#0c1a20'},{paint:1,clothB:12}):robotPal('w'+id+String(c),{paint:steel(String(c)),trim:'#24272b',dark:'#141518',metal:'#8d949b',leather:'#1d1c1e',clothA:'#23292f',clothB:'#38c9c5',neon:c,lens:'#0c1a20'},{paint:20,clothB:12});
    /* Arme tenue par le joueur, à droite de l'image. Le maillage est décrit x vers la droite : son repère est donc inversé (`hand`). */
    function weapon(id,cam,o){const m=A[id];if(!m)return null;const cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch),sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),f=[sy*cp,sp,cy*cp],r=[-cy,0,sy],u=[-sy*sp,cp,-cy*sp],re=(Number(o.recoil)||0)*.035,k=S.calm?0:1,mem=memory('main',cam.x,cam.z,cam.yaw);mem.walk+=S.dt*clamp(mem.speed,0,5)*3.1;const sw=clamp(mem.speed/3,0,1)*k,bx=Math.sin(mem.walk)*.006*sw,by=-Math.abs(Math.cos(mem.walk))*.007*sw+Math.sin(S.t*1.4)*.0012*k;
      /* États de l'arme fournis par le jeu, tous facultatifs : visée, sortie, course, rechargement, coup, lame, examen, enrayage. */
      const E=v=>{v=clamp(Number(v)||0,0,1);return v*v*(3-2*v);},ads=E(o.ads),draw=E(o.draw),run=E(o.sprint)*(1-ads),rl=clamp(Number(o.reload)||0,0,1),load=rl>0?Math.sin(Math.PI*Math.min(1,(1-rl)*1.12))**.7||0:0,seat=rl>0?Math.max(0,1-Math.abs((1-rl)-.72)*14):0,cutK=clamp(Number(o.blade)||0,0,1),swing=cutK>0?Math.sin((1-cutK)*Math.PI):0,look2=clamp(Number(o.inspect)||0,0,1),insp=look2>0?Math.min(1,Math.sin(look2*Math.PI)*1.6):0,jam=o.jammed?1:0,side=o.side<0?-1:1,sway=1-ads*.75;
      const right=(.135+bx*sway)*(1-ads)*side-swing*.13+run*.02,upK=-.135*(1-ads)+by*sway-ads*(m.sight||(IRON[id]||.09))-draw*.26-load*.055+seat*.018-run*.045+insp*.045,ahead=.30-re*(1-ads*.35)-ads*(IRON[id]===.041?-.11:.045)+swing*.13-load*.03-insp*.05;
      const at3=[0,1,2].map(i=>[cam.x,cam.y,cam.z][i]+f[i]*ahead+r[i]*right+u[i]*upK),M=mul(basis(r,u,f,at3),mul(mul(rotX(-re*3.2*(1-ads*.4)+draw*1.05+load*-.32+run*.42+swing*.35+insp*-.12),rotY(-.035*(1-ads)+run*.62-swing*1.1+insp*(.55*Math.sin(look2*TAU)))),rotZ(load*.62+seat*.1+run*.16+insp*.9*Math.sin(look2*TAU)-swing*.7+jam*(.34+Math.sin(S.t*22)*.02*k)+Math.sin(mem.walk*.5)*.012*sw*sway)));
      push('weapons',id,0,M,IDENT,weaponPal(id,o.color||'#5a6a70',o.skin),{x:at3,r:1.2,hand:1,...(m.glass&&ads>.6?{scope:[m.glass[0]/Math.max(.05,ahead+m.glass[1]),(ads-.6)/.4]}:{}),flash:o.muzzle>0?1:0,...(o.skin?{fin:[o.skin.k,26,1,.5]}:{})});
      if(o.casing>0&&!S.calm&&Z.casing){const c=clamp(o.casing,0,1),q=1-c,p=[0,1,2].map(i=>at3[i]+f[i]*.10+r[i]*(.05+q*.42)*side+u[i]*(.05+q*.34-q*q*.75));push('beasts','casing',0,mul(at(p),mul(mul(rotX(q*19),rotZ(q*13)),[1,0,0,0, 0,1,0,0, 0,0,1,0])),IDENT,propPal('casing',''),{x:p,r:.4,robot:1,ghost:1});}
      S.hand={p:point(M,[0,-.13,-.075]),side,n:S.n};return point(M,m.tip||[0,.02,.3]);}
    function take(){S.beams.sort((a,b)=>a.at-b.at);return {list:S.list,beams:S.beams.slice(0,6),blobs:S.blobs,puffs:S.puffs};}
    return {begin,furniture,vehicle,cockpit,person,robot,animal,weapon,creature,beast,tram,door,smoke,puff,sparks,afloat,take,look:S.look,get hand(){return S.hand&&S.hand.n===S.n?S.hand:null;},reset(){S.state.clear();looks.clear();},get size(){return S.state.size;},get dt(){return S.dt;}};
  }
  /* Tête prête à l'emploi : squelette, position de la tête au repos, sommet et longueur de la chevelure. Ne garde pas les sommets. */
  /* Articulation de la tête dans la pose de repos. */
  const jointAt=(I,j)=>{const o=j*12;return [0,1,2].map(c=>-(I[o+c]*I[o+3]+I[o+4+c]*I[o+7]+I[o+8+c]*I[o+11]));};
  /* Coiffures sculptées ici posées sur une tête stylée : le crâne de sculpture (centre 11,2 cm au-dessus de l'articulation, 1,8 cm devant)
   * est ramené à la taille et à la place du crâne d'accueil, dans le repère de repos de cette tête. */
  const SKULL=Object.freeze({scale:.86,from:[0,.112,.018],to:.085});
  function fitHair(rig,face){const s=SKULL.scale,a=jointAt(rig.inverse,rig.head),t=[0,1,2].map(i=>face.headAt[i]+[0,SKULL.to,face.capZ][i]-s*(a[i]+SKULL.from[i])),I=face.skel.inverse,out=new Float32Array(I.length);for(let r=0;r<I.length;r+=4){out[r]=I[r]*s;out[r+1]=I[r+1]*s;out[r+2]=I[r+2]*s;out[r+3]=I[r]*t[0]+I[r+1]*t[1]+I[r+2]*t[2]+I[r+3];}return out;}
  function headOf(m){const I=m.data.inverse,headAt=jointAt(I,m.head),C=m.cap?Array.from({length:m.cap[1]},(_,i)=>m.boxO[2]+m.data.pos[m.data.index[m.cap[0]+i]*4+2]/65535*m.boxS[2]-headAt[2]):[0],capZ=(Math.min(...C)+Math.max(...C))/2,[a,n]=m.parts.at(-1)[2],Y=[];for(let i=a;i<a+n;i+=3)Y.push(m.boxO[1]+m.data.pos[m.data.index[i]*4+1]/65535*m.boxS[1]);Y.sort((x,y)=>x-y);const hi=Y[Math.floor(Y.length*.985)]??headAt[1]+.2,lo=Y[Math.floor(Y.length*.02)]??headAt[1],{data,...rest}=m;
    return {m:rest,skel:{parents:m.parents,offsets:data.offsets.slice(),inverse:data.inverse.slice(),hips:m.hips,head:m.head,hipHeight:m.hipHeight},headAt,capZ,hairTop:hi-headAt[1],hairLength:Math.max(.12,hi-lo)};}
  const API=Object.freeze({version:'0.79.0',headOf,fitHair,jointAt,OFFROAD:new Set([...AIR,...BOAT]),SLOT,SLOTS,PACKS,CABINS,PROPS79,BASE,OUTFITS,TOPS,BOTTOMS,LOCAL_HAIR,COATS,palette,wardrobe,cast,hash,unit,lod,place,mul,about,point,between,reach,jointed,stage});
  root.__SOMA_CITY79_MODELS__=API;if(node)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
