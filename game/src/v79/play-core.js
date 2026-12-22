/* SOMA v79 — activités et rencontres : règles pures (URBAN_SIMULATION_SPEC § Services et activités, GAMEPLAY_BIBLE § 10,
 * SYSTEMS_SPEC § Boss et rencontres). Tir de précision, arène non létale, quatre rencontres à jauge de contention, pêche
 * technologique, plongée, duel social. Rien ne meurt ici : une jauge pleine immobilise, un échec fait ressortir.
 * Testé dans Node ; dessiné et branché par play-runtime. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,X=root.__SOMA_SPACES79__||(node?require('./spaces-runtime.js'):null),{tr,rng}=X,{sin,cos,hypot,PI}=Math,clamp=(v,a,b)=>v<a?a:v>b?b:v,TAU=PI*2;
  /* L'angle entre le regard et une cible, en radians, et sa distance ; caméra : cap 0 vers +z, tangage positif vers le haut. */
  function aim(cam,p){const dx=p.x-cam.x,dy=(p.y??1)-(cam.y??1.72),dz=p.z-cam.z,d=hypot(dx,dy,dz)||1e-6,c=cos(cam.pitch||0),v=(sin(cam.yaw)*c*dx+sin(cam.pitch||0)*dy+cos(cam.yaw)*c*dz)/d;return {a:Math.acos(clamp(v,-1,1)),d};}
  const COOL=.34,RANGE=26;
  const MODES=Object.freeze({precision:Object.freeze({dur:45,lives:99}),arene:Object.freeze({dur:60,lives:3})});
  /* ---- quatre rencontres : un signal lisible, un contre-jeu, une sortie ---- */
  const BOSS=Object.freeze({
    bastion:Object.freeze({beast:'B11',scale:2.4,name:tr('Bastion Euromed','Euromed Bastion'),cell:'V52-MC-W01-N03',text:tr('Un gardien de quai qui protège son propre bouclier. Personne ne l’a prévenu que la guerre des quais était finie.','A quay guardian protecting its own shield. No one told it the quay war was over.'),hint:tr('Trois relais tiennent le bouclier. Coupez-les quand ils s’ouvrent, puis visez le cœur.','Three relays hold the shield. Cut them when they open, then aim for the core.')}),
    archiviste:Object.freeze({beast:'B08',scale:1.7,name:tr('Archiviste d’If','Archivist of If'),cell:'V52-MC-W04-S01',text:tr('Il a fait cinq copies de lui-même pour ne rien oublier. Une seule se souvient encore de votre visage.','It made five copies of itself so as to forget nothing. Only one still remembers your face.'),hint:tr('La vraie lanterne se tourne vers vous. Les copies regardent ailleurs, et mordent si on les touche.','The real lantern turns towards you. The copies look elsewhere, and bite if you hit them.')}),
    hydre:Object.freeze({beast:'B13',scale:1.6,name:tr('Hydre des Calanques','Hydra of the Calanques'),cell:'V52-MC-E02-S05',text:tr('Trois anguilles de maintenance soudées par une mauvaise mise à jour. Elles ont mal, toutes les trois.','Three maintenance eels welded together by a bad update. They hurt, all three of them.'),hint:tr('Une tête ne compte que hors de l’eau. Touchez-en deux en quatre secondes, sinon elles se réparent.','A head only counts out of the water. Hit two within four seconds, or they mend.')}),
    veilleur:Object.freeze({beast:'B04',scale:2.2,name:tr('Veilleur du Garlaban','Watcher of the Garlaban'),cell:'V52-MC-E05-N04',text:tr('Il garde un relais que tout le monde a oublié. Il a gardé aussi quarante-deux messages de sa famille.','It guards a relay everyone has forgotten. It has also kept forty-two messages from its family.'),hint:tr('Quatre batteries le nourrissent. Approchez-vous pour les couper ; ses rayons se tracent au sol avant de tomber.','Four batteries feed it. Get close to cut them; its beams are drawn on the ground before they fall.')})
  });
  const foe=(id,kind,x,z,y,o)=>({id,kind,x,z,y,yaw:0,r:.55,stun:0,...o});
  function start(mode,{seed=1,w=36,h=32}={}){const R=rng(mode+seed),s={mode,t:0,seed,R,w,h,score:0,hits:0,shots:0,taken:0,gauge:0,cool:0,foes:[],zones:[],done:null,n:0,next:2,inv:0};
    if(MODES[mode]){s.dur=MODES[mode].dur;s.lives=MODES[mode].lives;}else{if(!BOSS[mode])throw Error(mode);s.dur=150;s.lives=99;s.boss=true;}
    if(mode==='precision')for(let i=0;i<4;i++)spawn(s,i);
    if(mode==='bastion'){s.foes.push(foe('core','core',0,-7,1.7,{r:1.1}));for(let i=0;i<3;i++)s.foes.push(foe('r'+i,'relay',[-10,10,0][i],[-6,-6,-12.4][i],[2.1,2.1,4.5][i],{r:.6,down:0}));}
    if(mode==='archiviste')for(let i=0;i<5;i++)s.foes.push(foe('c'+i,'copy',0,0,1.5,{r:.7,i}));
    if(mode==='archiviste')deal(s);if(mode==='hydre')for(let i=0;i<3;i++)s.foes.push(foe('h'+i,'head',(i-1)*8,-8,-2,{r:.75,i,hit:-9}));
    if(mode==='veilleur'){s.foes.push(foe('core','core',0,-8,4.2,{r:1.1}));for(let i=0;i<4;i++)s.foes.push(foe('b'+i,'battery',[-12,12,-9,9][i],[-9,-9,5,5][i],.8,{r:.7,charge:1}));}
    return s;}
  function spawn(s,i){const R=s.R,f=foe('d'+s.n++,'drone',0,0,2,{r:.42,p:R()*TAU,k:.5+R()*.7,ax:4+R()*8,az:2+R()*3,oz:-5-R()*6,oy:1.6+R()*2.2,slot:i,life:6+R()*4});s.foes=s.foes.filter(q=>q.slot!==i);s.foes.push(f);place(s,f);}
  function place(s,f){const a=s.t*f.k+f.p,px=f.x,pz=f.z;f.x=sin(a)*f.ax;f.z=f.oz+cos(a*1.3)*f.az;f.y=f.oy+sin(a*2.1)*.5;f.yaw=Math.atan2(f.x-px,f.z-pz);}
  function deal(s){const R=s.R,a0=R()*TAU;s.real='c'+(R()*5|0);for(const f of s.foes){const a=a0+f.i/5*TAU;f.x=sin(a)*9;f.z=-2+cos(a)*8;f.off=(R()<.5?-1:1)*(1+R()*1.4);}s.shuffle=s.t+9;s.veil=s.t+1.8;}
  /* Impulsion du joueur : la cible la plus proche du centre de l'image, dans la portée. */
  function shoot(s,cam){if(s.done||s.cool>s.t)return null;s.cool=s.t+COOL;s.shots++;let best=null;for(const f of s.foes){if(f.gone||f.y<-1||f.kind==='battery')continue;const q=aim(cam,f),r=Math.max(.035,Math.atan2(f.r,q.d));if(q.d<RANGE&&q.a<r&&(!best||q.d<best.d))best={f,d:q.d};}
    if(!best)return {miss:true};const f=best.f,hit=n=>{s.hits++;s.gauge=clamp(s.gauge+n,0,100);return {hit:f.id,n};};
    if(f.kind==='drone'){s.hits++;s.score+=10+Math.round(Math.max(0,best.d-6));spawn(s,f.slot);return {hit:f.id,n:1};}
    if(f.kind==='hound'){f.hp--;f.stun=s.t+1.4;f.wind=0;s.hits++;s.score+=15;if(f.hp<=0){f.gone=true;s.score+=25;}return {hit:f.id,n:1};}
    if(f.kind==='relay'){if(!f.open||f.down>s.t)return {block:true};f.down=s.t+14;s.hits++;if(s.foes.every(q=>q.kind!=='relay'||q.down>s.t))s.bare=s.t+6;return {hit:f.id,n:0};}
    if(f.kind==='core'){if(s.mode==='bastion'&&!(s.bare>s.t))return {block:true};if(s.mode==='veilleur')return hit(.8+1.1*s.foes.filter(q=>q.kind==='battery'&&q.charge<=0).length);return hit(3);}
    if(f.kind==='copy'){if(s.veil>s.t)return {block:true};if(f.id===s.real){const r=hit(9);deal(s);return r;}s.zones.push({x:cam.x,z:cam.z,r:2.6,at:s.t+.9,n:7});return {block:true,copy:true};}
    if(f.kind==='head'){f.hit=s.t;const two=s.foes.filter(q=>s.t-q.hit<4).length>=2;s.hits++;if(two){for(const q of s.foes)q.hit=-9;return hit(6);}return {hit:f.id,n:0};}
    return {miss:true};}
  /* Un pas : déplacements, coups annoncés au sol, durée. `me` : position du joueur. Rend les événements. */
  function step(s,dt,me){if(s.done)return [];const ev=[];s.t+=dt;const hurt=(n,why)=>{if(s.inv>s.t)return;s.inv=s.t+1.1;s.taken++;ev.push({k:'hurt',n,why});if(MODES[s.mode]&&--s.lives<=0)s.done='lost';};
    for(const z of s.zones)if(!z.fired&&s.t>=z.at){z.fired=true;z.end=s.t+.35;ev.push({k:'blast',x:z.x,z:z.z});if(hypot(me.x-z.x,me.z-z.z)<z.r)hurt(z.n||8,'zone');}s.zones=s.zones.filter(z=>!z.fired||s.t<z.end);
    const zone=(x,z,r,wait,n)=>s.zones.push({x,z,r,at:s.t+wait,n});
    if(s.mode==='precision')for(const f of s.foes){place(s,f);f.life-=dt;if(f.life<0){spawn(s,f.slot);}}
    else if(s.mode==='arene'){const alive=s.foes.filter(f=>!f.gone).length;if(s.t>s.next&&alive<3+Math.floor(s.t/15)){s.next=s.t+3;const a=s.R()*TAU,f=foe('a'+s.n++,'hound',sin(a)*(s.w/2-3),-Math.abs(cos(a))*(s.h/2-4)-1,.7,{r:.6,hp:2,wind:0});s.foes.push(f);ev.push({k:'spawn'});}
      for(const f of s.foes){if(f.gone||f.stun>s.t)continue;const dx=me.x-f.x,dz=me.z-f.z,d=hypot(dx,dz)||1;f.yaw=Math.atan2(dx,dz);if(f.wind){if(s.t>=f.wind){f.wind=0;f.stun=s.t+.8;ev.push({k:'lunge',id:f.id});if(d<2.3)hurt(6,'contact');}}else if(d<1.9){f.wind=s.t+.75;ev.push({k:'wind',id:f.id});}else{const v=3.1*dt/d;f.x+=dx*v;f.z+=dz*v;}}}
    else if(s.mode==='bastion'){for(const f of s.foes)if(f.kind==='relay')f.open=sin(s.t*1.1+'r0r1r2'.indexOf(f.id)*1.05)>-.1;const bare=s.bare>s.t;if(!bare&&s.bare&&!s.reset){s.reset=1;for(const f of s.foes)if(f.kind==='relay')f.down=0;}if(bare)s.reset=0;const c=s.foes[0];c.yaw=Math.atan2(me.x-c.x,me.z-c.z);if(s.t>s.next){s.next=s.t+(bare?4.2:3);zone(me.x,me.z,2.8,1.3,8);}}
    else if(s.mode==='archiviste'){for(const f of s.foes){const to=Math.atan2(me.x-f.x,me.z-f.z);f.yaw=f.id===s.real?to:to+f.off;f.y=1.5+sin(s.t*1.4+f.i)*.12;}if(s.t>s.shuffle){deal(s);ev.push({k:'shuffle'});}if(s.t>s.next){s.next=s.t+3.4;zone(me.x,me.z,2.4,1.4,7);}}
    else if(s.mode==='hydre'){for(const f of s.foes){const c=(s.t+f.i*1.9)%7.4;f.y=c<3.2?clamp(c*3-2,-2,1.7):clamp(1.7-(c-3.2)*3,-2,1.7);if(c<dt*1.5){f.x=(f.i-1)*8+(s.R()-.5)*5;f.z=-9+s.R()*7;}f.yaw=Math.atan2(me.x-f.x,me.z-f.z);if(c>2.1&&c-dt<=2.1)zone(me.x,me.z,2.2,1.2,7);}}
    else if(s.mode==='veilleur'){const c=s.foes[0];c.x=sin(s.t*.4)*6;c.yaw=Math.atan2(me.x-c.x,me.z-c.z);for(const f of s.foes)if(f.kind==='battery'){if(f.charge>0&&hypot(me.x-f.x,me.z-f.z)<2.2){f.charge-=dt/2.2;if(f.charge<=0){f.back=s.t+18;ev.push({k:'cut',id:f.id});}}else if(f.charge<=0&&s.t>f.back)f.charge=1;else if(f.charge>0&&f.charge<1)f.charge=Math.min(1,f.charge+dt*.3);}
      if(s.t>s.next){s.next=s.t+3.6;const a=Math.atan2(me.x-c.x,me.z-c.z);for(let i=1;i<=5;i++)zone(c.x+sin(a)*i*4.2,c.z+cos(a)*i*4.2,1.9,1.1+i*.1,8);}}
    if(s.boss&&s.gauge>=100)s.done='won';else if(s.t>=s.dur&&!s.done)s.done=s.boss?'timeout':'won';return ev;}

  /* ---- pêche technologique : lancer, sentir, ramener ---- */
  const FISH=Object.freeze([['M',tr('un servo de treuil','a winch servo')],['E',tr('une carte de sonar','a sonar board')],['B',tr('une algue filtrante','a filter seaweed')],['C',tr('une cellule de balise','a beacon cell')],['L',tr('une bouteille : « Si tu lis ceci, il fait encore beau. »','a bottle: “If you read this, the weather is still fine.”')]]);
  function fish(seed){const R=rng('peche'+seed);return {phase:'attente',t:0,bite:2.4+R()*4,R,ten:.5,pull:0,prog:0,hold:false,item:R()<.08?4:R()*4|0};}
  function fishStep(f,dt,hold){f.t+=dt;f.hold=hold;if(f.phase==='attente'){if(f.t>=f.bite){f.phase='touche';f.t=0;return 'touche';}return null;}if(f.phase==='touche'){if(f.t>1.1){f.phase='rate';return 'rate';}return null;}
    if(f.phase==='lutte'){f.pull=.5*sin(f.t*2.1)+.35*sin(f.t*3.7+1);f.ten=clamp(f.ten+(hold?.62:-.5)*dt+f.pull*.34*dt,0,1);if(f.ten>.28&&f.ten<.78)f.prog+=dt/5;else f.prog=Math.max(0,f.prog-dt/9);if(f.ten>=1||f.ten<=0){f.phase='rate';return 'rate';}if(f.prog>=1){f.phase='pris';return 'pris';}}return null;}
  function strike(f){if(f.phase==='attente'){f.phase='rate';return 'tot';}if(f.phase==='touche'){f.phase='lutte';f.t=0;return 'ferre';}return null;}

  /* ---- plongée : l'air est la seule horloge ---- */
  const DIVE=Object.freeze({air:75,slow:.62,fin:.85,warn:20,relics:4});
  const swim=(extra=0)=>({air:DIVE.air+extra*30,max:DIVE.air+extra*30,found:[]});
  function swimStep(q,dt,bubble){const b=q.air;q.air=bubble?Math.min(q.max,q.air+dt*22):Math.max(0,q.air-dt);return q.air<=0?'surface':b>DIVE.warn&&q.air<=DIVE.warn?'warn':null;}

  /* ---- Régisseur Velours : une confrontation sans arme ; nommer le procédé suffit ---- */
  const TRICK=Object.freeze([
    [tr('flatterie','flattery'),tr('« Vous, au moins, vous avez du goût. Les autres ne méritent pas d’explication. »','“You, at least, have taste. The others do not deserve an explanation.”'),tr('Parlons des autres, justement.','Let us talk about the others, then.')],
    [tr('faux choix','false choice'),tr('« Vous signez ce soir, ou la salle ferme demain. Il n’y a rien entre les deux. »','“You sign tonight, or the hall closes tomorrow. There is nothing in between.”'),tr('Il y a un entre-deux : une semaine et un avocat.','There is something in between: a week and a lawyer.')],
    [tr('menace polie','polite threat'),tr('« Je serais navré qu’on interprète mal votre présence ici. »','“I would be sorry if your presence here were misinterpreted.”'),tr('Interprétée par qui ? Dites son nom.','Interpreted by whom? Say their name.')],
    [tr('dette inventée','invented debt'),tr('« Après tout ce que cette maison a fait pour vous… »','“After everything this house has done for you…”'),tr('Montrez-moi la ligne où je l’ai demandé.','Show me the line where I asked for it.')],
    [tr('fausse évidence','false obviousness'),tr('« Tout le monde a déjà accepté. Vous êtes le dernier. »','“Everyone has already accepted. You are the last one.”'),tr('Alors leurs signatures sont ici. Lisons-les.','Then their signatures are here. Let us read them.')],
    [tr('diversion','diversion'),tr('« Écoutez cette musique, plutôt. On règlera les chiffres un autre soir. »','“Listen to this music instead. We will settle the figures another evening.”'),tr('Elle est belle. Les chiffres aussi, page douze.','It is beautiful. So are the figures, page twelve.')]
  ].map(Object.freeze));
  function duel(seed){const R=rng('duel'+seed),o=TRICK.map((_,i)=>i).sort((a,b)=>R()-.5);return {order:o.slice(0,5),i:0,calm:3,R};}
  function duelView(d){const i=d.order[d.i],T=TRICK[i],R=rng('vue'+d.order.join()+d.i),bad=TRICK.map((_,k)=>k).filter(k=>k!==i).sort(()=>R()-.5).slice(0,2),opts=[i,...bad].sort(()=>R()-.5);return {line:T[1],options:opts.map(k=>({label:TRICK[k][2],ok:k===i,name:TRICK[k][0]})),name:T[0]};}
  function duelAnswer(d,ok){if(ok)d.i++;else d.calm--;return d.calm<=0?'lost':d.i>=d.order.length?'won':null;}

  /* ---- courses chronométrées entre cellules réelles : le temps vient de la distance ---- */
  const xz=c=>{const m=/-([WE])(\d\d)-([NS])(\d\d)$/.exec(c);if(m)return [(m[1]==='W'?-1:1)*m[2],(m[3]==='N'?1:-1)*m[4]];const q=/-(\d)(\d)$/.exec(c);return [+q[2]-3,3-+q[1]];};
  const RACES=Object.freeze([
    {id:'mistral',name:tr('Course du Mistral','Mistral Race'),cells:['V52-MC-E03-N02','V52-MC-E04-N04','V52-MC-E02-N05','V52-MC-W01-N04','V52-MC-W03-N03'],prize:220},
    {id:'corniche',name:tr('Montée de la Corniche','Corniche Climb'),cells:['V52-MC-W03-S03','V52-MC-W04-S04','V52-MC-W02-S05','V52-MC-E01-S04'],prize:180},
    {id:'nuit',name:tr('Boucle de minuit','Midnight Loop'),cells:['V52-MC-E03-S01','V52-MC-E05-S02','V52-MC-E04-S05','V52-MC-E01-S05','V52-MC-E03-S03'],prize:240}
  ].map(r=>{let m=0;r.cells.reduce((a,b)=>{const [x,y]=xz(a),[u,v]=xz(b);m+=hypot(u-x,v-y)*250;return b;});return Object.freeze({...r,cells:Object.freeze(r.cells),meters:Math.round(m),time:Math.round(m*1.45/8.5)+30});}));
  const API=Object.freeze({version:'0.79.0',MODES,BOSS,COOL,FISH,DIVE,TRICK,RACES,xz,aim,start,shoot,step,fish,fishStep,strike,swim,swimStep,duel,duelView,duelAnswer});
  root.__SOMA_PLAY79_CORE__=API;if(node)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
