/* SOMA v79 — six logements du Revenant (URBAN_SIMULATION_SPEC, « Habitation du Revenant ») : capsule, chambre refuge,
 * appartement populaire, loft, atelier-logement, cabine de navire. Location ou achat, prix annoncé ; lit, réserve et
 * garde-robe natifs (type « v28-hideout ») ; décor au choix ; vitrine des souvenirs. Une expulsion ferme la porte, elle ne
 * prend rien : la réserve native est commune à tous les logements. État : `state.flags.home79`. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,X=root.__SOMA_SPACES79__||(node?require('./spaces-runtime.js'):null),K79=root.__SOMA_SPACES79_KIT__||(node?require('./spaces-kit.js'):null),{tr,tf}=X,{C,lacquer,metal,glow,wood,cloth}=K79,FLAG='home79',PI=Math.PI;
  const H=(id,name,en,cell,w,h,rent,price,text,enText,landmark)=>Object.freeze({id,name:tr(name,en),cell:'V52-MC-'+cell,w,h,rent,price,text:tr(text,enText),landmark});
  const HOMES=Object.freeze([
    H('capsule','Capsule du Cours','Cours capsule','23',14,13,12,700,'Une seule pièce, un écran pour fenêtre. On y dort bien : il n’y a la place pour rien d’autre.','A single room, a screen for a window. You sleep well: there is no room for anything else.'),
    H('refuge','Chambre du Refuge des Noms','Room at the Refuge of Names','E04-N05',18,16,8,1200,'Une chambre dans une maison pleine. Le loyer est petit, la vaisselle est commune.','A room in a full house. The rent is small, the washing-up is shared.','refuge-noms'),
    H('populaire','Appartement populaire','Working-class flat','E06-N05',22,19,22,2600,'Troisième étage, linge aux fenêtres, voisins au courant. On vous a déjà gardé une assiette.','Third floor, laundry at the windows, neighbours in the know. They already saved you a plate.'),
    H('loft','Loft de la Corniche','Corniche loft','W06-S05',28,24,70,9500,'Trop de lumière, trop de silence. La mer tient toute la place que les meubles laissent.','Too much light, too much silence. The sea takes all the room the furniture leaves.'),
    H('atelier','Atelier-logement','Workshop home','E05-S05',26,22,30,4200,'Le lit est derrière la presse. On s’endort avec l’huile et on se réveille avec une idée.','The bed is behind the press. You fall asleep with the oil and wake up with an idea.'),
    H('cabine','Cabine de navire','Ship’s cabin','W04-N03',16,14,16,1800,'Un bateau qui ne part plus, à quai depuis huit ans. Par grand vent, il fait semblant.','A boat that no longer leaves, docked for eight years. In high winds, it pretends.')
  ]);
  const BY=Object.freeze(Object.fromEntries(HOMES.map(h=>[h.id,h]))),COLORS=Object.freeze([['cyan',tr('cyan','cyan')],['magenta',tr('magenta','magenta')],['amber',tr('ambre','amber')],['violet',tr('violet','violet')],['green',tr('vert','green')],['white',tr('blanc','white')]]),
    ART=Object.freeze(['lieu-station-zero','lieu-refuge-noms','lieu-criee-lacydon','lieu-noyau-venus','megastructure-chantier-leviathan','megastructure-habitat-des-terrasses','affiche-reseau-velours','lieu-docks-velours']),FABRIC=Object.freeze([[.32,.16,.22],[.16,.26,.32],[.3,.28,.2],[.18,.28,.2],[.24,.2,.32]]);
  const T={tab:tr('Logement','Housing'),kick:tr('Logement fictif','Fictional home'),lead:tr('Six logements possibles, plus votre chambre de Station Zéro. Une seule réserve pour tous ; une expulsion ferme la porte et ne vous prend rien.','Six possible homes, plus your room at Station Zéro. One stash for all of them; an eviction closes the door and takes nothing from you.'),
    terms:tf('Loyer : {0} crédits par jour. Achat : {1} crédits.','Rent: {0} credits a day. Purchase: {1} credits.'),rent:tf('Louer — {0} crédits par jour','Rent — {0} credits a day'),buy:tf('Acheter — {0} crédits','Buy — {0} credits'),enter:tr('Rentrer chez soi','Go home'),later:tr('Plus tard','Later'),end:tr('Rendre les clés','Return the keys'),poor:tr('Il vous manque des crédits.','You are short of credits.'),
    rented:tr('Vous avez les clés. Le premier jour est payé.','You have the keys. The first day is paid.'),bought:tr('C’est à vous. Personne ne peut plus vous le louer.','It is yours. No one can rent it to you anymore.'),ended:tr('Clés rendues. La réserve vous suit.','Keys returned. The stash follows you.'),evicted:tf('Loyer impayé : {0} ferme sa porte. Vos objets restent dans la réserve commune.','Unpaid rent: {0} closes its door. Your belongings stay in the shared stash.'),paid:tf('Loyers réglés : {0} crédits.','Rents paid: {0} credits.'),
    own:tr('Propriétaire','Owner'),tenant:tr('Locataire','Tenant'),free:tr('Libre','Available'),bed:tr('Se reposer','Rest'),stash:tr('Ouvrir la réserve','Open the stash'),wardrobe:tr('Ouvrir la garde-robe','Open the wardrobe'),term:tr('Terminal — carnet de la ville','Terminal — city notebook'),shelf:tr('Vitrine des souvenirs','Keepsake cabinet'),style:tr('Changer la décoration','Change the decor'),exit:tr('Sortie vers la rue','Exit to the street'),
    noWard:tr('La garde-robe n’est pas disponible.','The wardrobe is not available.'),styleAsk:tr('Lumière, tissu, image au mur : tout se change, rien ne se paie.','Light, fabric, picture on the wall: everything can change, nothing costs.'),light:tf('Lumière : {0}','Light: {0}'),fabric:tr('Changer le tissu','Change the fabric'),pic:tr('Changer l’image','Change the picture'),keeps:tr('Ce que vous avez rendu à la ville, posé là où l’on peut le voir.','What you gave back to the city, placed where it can be seen.'),none:tr('La vitrine est vide. Elle attend.','The cabinet is empty. It waits.'),deep:tf('Espaces profonds résolus : {0}','Deep spaces solved: {0}'),mega:tf('Objectifs de mégastructures : {0}','Megastructure objectives: {0}'),close:tr('Fermer','Close')};
  function normalize(raw){const o={v:1,own:{},style:{},day:0};if(!raw||typeof raw!=='object'||raw.v!==1)return o;for(const h of HOMES){if(raw.own?.[h.id]==='rent'||raw.own?.[h.id]==='own')o.own[h.id]=raw.own[h.id];const s=raw.style?.[h.id];if(s&&typeof s==='object')o.style[h.id]=styleOf(s);}o.day=Number.isInteger(raw.day)&&raw.day>0?raw.day:0;return o;}
  const mod=(v,n)=>((Math.floor(Number(v)||0)%n)+n)%n,styleOf=s=>({c:mod(s?.c,COLORS.length),f:mod(s?.f,FABRIC.length),a:mod(s?.a,ART.length)});
  /* Règle les loyers jusqu'au jour donné. Trois jours au plus sont dus après une longue absence. */
  function settle(rec,credits,day){const o=normalize(rec),n=o.day?Math.min(3,Math.max(0,day-o.day)):0;let paid=0;const out=[];o.day=day;if(n)for(const h of HOMES)if(o.own[h.id]==='rent'){const due=h.rent*n;if(credits-paid>=due)paid+=due;else{delete o.own[h.id];out.push(h.id);}}return {rec:o,paid,evicted:out};}

  /* Six plans : lit, réserve, garde-robe, terminal, vitrine, tableau de décoration. */
  function build(h,style){
    const c=C[COLORS[style.c][0]],fab=FABRIC[style.f],ship=h.id==='cabine',forge=h.id==='atelier',loft=h.id==='loft',caps=h.id==='capsule',k=K79.kit({w:h.w,h:h.h,height:loft?5.6:caps?3.2:ship?3.1:3.9,floor:forge?'concrete':caps?'lacquer':'wood',accent:c,second:C.amber,wall:loft?[.62,.6,.56]:ship?[.3,.2,.13]:forge?[.26,.27,.3]:caps?[.42,.44,.48]:[.42,.34,.27],ceil:[.24,.22,.2],ambient:[.26,.24,.22],light:2.6,panels:.35,seed:'home'+h.id,cell:[.5,.5,.5]}),{put,m,at,W,H:D}=k,x=W/2,z=D/2;
    k.shell();k.exit(T.exit);
    const bed=[-x+1.4,-z+1.9],st=[x-.8,-z+3.4],wa=[-x+.8,z-4.2],te=[x-1.6,z-4],sh=[0,-z+.7];
    put('bed',bed[0],bed[1],0,fab.map(v=>v*2));k.point('bed',bed[0]+1.3,bed[1]+.4,T.bed,{native:'v28Bed'});
    put('locker',st[0],st[1],3,3);k.point('stash',st[0]-1.3,st[1],T.stash,{native:'v28Stash'});
    put('shelf',wa[0],wa[1],1,2.2,2.3);k.point('wardrobe',wa[0]+1.3,wa[1],T.wardrobe);
    put('desk',te[0],te[1],3);k.point('term',te[0]-1.9,te[1]-1.2,T.term);
    at(sh[0],sh[1]);m.mat(wood());m.box(0,0,0,2.6,.8,.5,.02);k.gl.mat({c:[.8,.95,1],r:.04});k.gl.box(0,.8,0,2.6,.9,.5,.01);m.mat(glow(C.amber,3));m.box(0,1.7,0,2.6,.03,.5,0);const got=h.keeps||0;for(let i=0;i<8;i++){m.mat(i<got?glow([c,C.amber,C.magenta][i%3],4):lacquer(C.dark));m.lathe(-1.1+i*.31,1,0,[[0,-.12],[.09,0],[0,.14]],6);}k.stop(0,0,2.6,1.7,.5,'vitrine');k.lamp(0,1.5,.9,C.amber,1.4,4);at();k.point('shelf',sh[0],sh[1]+1.4,T.shelf);
    k.image(Math.min(x-3.2,3.6),2,-z+.14,1.9,1.2,ART[style.a],{e:.9});k.point('style',Math.min(x-3.2,3.6),-z+1.6,T.style);
    if(!caps&&!ship){put('sofa',-1.6,1.4,2,loft?3.4:2.4,fab);put('table',-1.6,-1,0,loft?1.5:1.1);m.mat(cloth(fab.map(v=>v*.6)));m.box(-1.6,.01,0,4.2,.02,4.4,.01);put('plant',-x+1,1.6);}else put('plant',x-.9,.6);
    if(h.id==='populaire'||loft){put('counter',x-3.4,-1.2,3,3.4);put('table',3,1.6,0,1.3);put('chair',3,2.9,2);put('chair',3,.3,0);}
    if(h.id==='refuge'){put('bed',-x+1.4,0,0,[.4,.36,.24]);put('chair',2.6,-1,1);}
    if(forge){put('machine',4.4,-4.6,0,C.amber);put('pallet',6.4,0);put('crate',8.8,2.4,0,1);put('pipes',2,-z+1,0,12,3.2);}
    if(loft){for(const q of [-9,-4.6,8,11.6]){at(q,-z+.09);m.mat({c:[.12,.3,.46],e:1.5,r:.06});m.panel(0,2.5,.03,3.2,3.9,0,1);for(let i=0;i<5;i++){m.mat(glow([.5,.8,1],1.6));m.box((k.r()-.5)*2.6,.8+k.r(),.05,.3+k.r()*.5,.02,.01,0);}m.mat(lacquer(C.dark));m.box(0,.5,.05,.06,4,.05,0);at();k.lamp(q,2.6,-z+1.8,[.5,.75,1],2.2,8);}put('statue',9,3);put('tree',-9.6,4.6,0,3.4);}
    if(ship){for(const q of [-1.8,1.8]){at(q*2,-z+.12);m.mat({c:[.08,.3,.42],e:1.4,r:.05});m.lathe(0,0,0,[[0,0]],3);k.ring(0,1.9,.04,.44,[.9,.7,.35],{axis:'z',e:.5,rad:.07,n:28});m.panel(0,1.9,.03,.62,.62,0,1);at();k.lamp(q*2,1.9,-z+1,[.3,.7,.9],1,4);}put('pipes',0,-1,0,W-2,2.8);put('bollard',2.4,2.4);}
    if(caps){m.mat({c,e:1.3,r:.3});m.panel(x-.12,1.7,.4,1.8,1.2,-1,0);k.lamp(x-1,1.7,.4,c,1.4,4);k.image(-x+.14,1.8,-1.2,1.4,.9,ART[(style.a+1)%ART.length],{f:PI/2,e:.8});}
    k.tube(-W*.22,.6,W*.22,.6,k.height-.45,c,1.8);
    return k.finish({spawn:{x:0,z:h.h/2-3.4,yaw:PI},sound:{root:52,step:3.4,hum:ship?60:110,wind:ship||loft?260:0},exposure:1.05});}

  let styleNow=id=>styleOf(null),keeps=()=>0;
  X.group({id:'home',version:d=>JSON.stringify(styleNow(d.home))+keeps(),scene:d=>build({...BY[d.home],keeps:keeps()},styleNow(d.home)),door:d=>door(d),refuse:d=>refuse(d),use:(d,k)=>use(d,k)});
  for(const h of HOMES){X.add({id:'home-'+h.id,group:'home',home:h.id,name:h.name,w:h.w,h:h.h,type:'v28-hideout',district:'station',cell:h.cell,kicker:T.kick});X.door({key:'home-'+h.id,space:'home-'+h.id,cell:h.cell,landmark:h.landmark});}
  const API={version:'0.79.0',FLAG,T,HOMES,COLORS,ART,normalize,settle,styleOf,build};
  root.__SOMA_HOME79__=API;if(node){module.exports=API;return;}
  /* ================= navigateur ================= */
  const store=X.store(FLAG,normalize),rec=store.get,say=X.say;styleNow=id=>styleOf(rec().style[id]);
  const solved=()=>Object.keys(root.__SOMA_DEEP79__?.record?.().solved||{}).length,ended=()=>Object.keys(root.__SOMA_MEGA79__?.record?.().end||{}).length;keeps=()=>Math.min(8,solved()+ended());
  function door(d){const h=BY[d.home],own=rec().own[h.id],cr=X.S().credits;if(own)return X.talk(h.name,[h.text],[X.choice(T.enter,()=>X.enter(d.id)),...(own==='rent'?[X.choice(T.buy(h.price),()=>buy(h.id)),X.choice(T.end,()=>end(h.id))]:[]),{label:T.later}],own==='own'?T.own:T.tenant,T.kick);
    return X.talk(h.name,[h.text,T.terms(h.rent,h.price),X.T.fiction],[X.choice(T.rent(h.rent),()=>rent(h.id)),X.choice(T.buy(h.price),()=>buy(h.id)),{label:T.later}],T.free,T.kick);}
  const refuse=d=>rec().own[d.home]?null:T.terms(BY[d.home].rent,BY[d.home].price);
  function rent(id){const h=BY[id],r=rec();if(r.own[id])return false;if(!X.pay(h.rent)){say(T.poor);return false;}r.own[id]='rent';r.day||=X.day();store.set(r);X.persist();say(T.rented,4);return true;}
  function buy(id){const h=BY[id],r=rec();if(r.own[id]==='own')return false;if(!X.pay(h.price)){say(T.poor);return false;}r.own[id]='own';store.set(r);X.persist();say(T.bought,4);return true;}
  function end(id){const r=rec();if(r.own[id]!=='rent'||X.current()?.home===id)return false;delete r.own[id];store.set(r);X.persist();say(T.ended,4);return true;}
  function restyle(d,k,n){const r=rec(),s=styleOf(r.style[d.home]);s[k]+=1;r.style[d.home]=styleOf(s);store.set(r);X.persist();return styleTalk(d);}
  function styleTalk(d){const s=styleNow(d.home);return X.talk(T.style,[T.styleAsk],[X.choice(T.light(COLORS[s.c][1]),()=>restyle(d,'c')),X.choice(T.fabric,()=>restyle(d,'f')),X.choice(T.pic,()=>restyle(d,'a')),{label:T.close}],BY[d.home].name);}
  function use(d,k){if(k==='wardrobe'){const A=root.__SOMA_ARSENAL79__;if(A?.openWardrobe)A.openWardrobe();else say(T.noWard);return;}if(k==='term')return X.open('home');if(k==='style')return styleTalk(d);if(k==='shelf'){const a=solved(),b=ended();return X.talk(T.shelf,a+b?[T.keeps,T.deep(a),T.mega(b)]:[T.none],[{label:T.close}],BY[d.home].name);}}
  let last=0;X.every(()=>{const s=X.S(),day=X.day();if(!s||day===last)return;last=day;const r=rec();if(!Object.keys(r.own).length){if(r.day){r.day=0;store.set(r);}return;}const q=settle(r,s.credits,day),here=X.current()?.home;if(q.evicted.includes(here)){q.rec.own[here]='rent';q.evicted=q.evicted.filter(i=>i!==here);}if(q.paid){X.pay(q.paid);say(T.paid(q.paid),4);}for(const id of q.evicted)say(T.evicted(BY[id].name),6);store.set(q.rec);X.persist();});
  X.panel({id:'home',label:T.tab,render(){const r=rec();return `<p>${T.lead}</p><div class="g">${HOMES.map(h=>X.card(h.name,[h.text,T.terms(h.rent,h.price),r.own[h.id]==='own'?T.own:r.own[h.id]?T.tenant:T.free],X.routeButton(h.cell,h.name)+(r.own[h.id]==='rent'?X.button(T.end,'end',h.id,X.current()?.home===h.id):''),r.own[h.id]?'ok':'')).join('')}</div>`;},on(k,a){if(k==='end')end(a);}});
  Object.assign(API,{record:rec,rent,buy,end,status:()=>({record:rec()})});
})(typeof window!=='undefined'?window:globalThis);
