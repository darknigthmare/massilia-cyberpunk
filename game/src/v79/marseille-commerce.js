/* SOMA v79 — commerces réels utilisables : manger, boire, se soigner, regarder.
 * Le lieu, le métier et, quand la source les donne, les horaires viennent d'OpenStreetMap. Les prix, les gens et les mots sont inventés.
 * Le premier jour de la partie compte comme un lundi. Crédits et santé restent chez leur propriétaire ; rien n'est sauvegardé ici. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,X=root.__SOMA_SPACES79__||(node?require('./spaces-runtime.js'):null),R=root.__SOMA_RUE79__||(node?require('./marseille-rue.js'):null),{tr,tf}=X,{min,max,hypot}=Math;
  const I=(fr,en,cost,health,calm=0)=>Object.freeze({name:tr(fr,en),cost,health,calm});
  /* Familles : horaires habituels, si la source n'en dit rien, et ce qu'on y prend. */
  const F=Object.freeze({
    pain:{of:['bakery','pastry','confectionery'],h:[6,20],say:tr('La vitrine a encore quelque chose de chaud. Personne ne vous demande votre identifiant.','Something in the window is still warm. No one asks for your ID.'),items:[I('Pain au levain','Sourdough loaf',4,6),I('Navette à la fleur d’oranger','Orange-blossom biscuit',3,4,2)]},
    epicerie:{of:['convenience','supermarket','deli','cheese','greengrocer','butcher','seafood'],h:[8,21],say:tr('Des fruits qui ont poussé quelque part, et le prix écrit à la main.','Fruit that grew somewhere, with the price written by hand.'),items:[I('Fruit et eau fraîche','Fruit and cold water',5,8),I('De quoi tenir la journée','Enough for the day',14,16)]},
    cafe:{of:['cafe','tea','coffee','internet_cafe'],h:[7,20],say:tr('Une table, un verre d’eau, un silence sans abonnement.','A table, a glass of water, a silence with no subscription.'),items:[I('Café serré','Short coffee',3,3,6),I('Menthe et glace','Mint and ice',5,5,8)]},
    table:{of:['restaurant','fast_food','ice_cream'],h:[11,23],say:tr('L’ardoise change tous les jours. Le patron, jamais.','The slate changes every day. The owner never does.'),items:[I('Plat du jour','Dish of the day',16,20,4),I('Panisses à partager','Chickpea fritters to share',8,10,3)]},
    comptoir:{of:['bar','pub','nightclub','wine','alcohol'],h:[17,26],say:tr('On parle bas quand un drone passe, puis on reprend.','People lower their voices when a drone passes, then carry on.'),items:[I('Sirop d’orgeat','Almond syrup',4,3,8),I('Assiette du comptoir','Counter plate',11,12,5)]},
    soin:{of:['pharmacy','clinic','doctors'],h:[8,20],say:tr('Une vraie personne regarde votre bras avant de regarder votre dossier.','A real person looks at your arm before looking at your file.'),items:[I('Pansement et antiseptique','Dressing and antiseptic',18,25),I('Soin complet','Full treatment',45,60)]},
    mode:{of:['clothes','shoes','fashion_accessories','jewelry','fabric','second_hand','boutique','tailor','cosmetics','optician'],h:[10,19],say:tr('On vous tend un miroir, pas une caméra.','You are handed a mirror, not a camera.'),items:[I('Ourlet repris sur vous','Hem mended while you wait',9,1,8),I('Écharpe de laine recousue','Re-stitched wool scarf',18,2,12)]},
    livre:{of:['books','newsagent','music','gift','toys','antiques','library'],h:[10,19],say:tr('Prenez votre temps. Ici, personne ne mesure combien.','Take your time. No one here measures how much.'),items:[I('Journal imprimé','Printed newspaper',3,1,6),I('Roman d’occasion','Second-hand novel',9,1,14)]},
    coiffure:{of:['hairdresser','beauty','tattoo'],h:[9,19],say:tr('Une chaise se libère. On ne vous demandera pas de sourire.','A chair frees up. No one will ask you to smile.'),items:[I('Serviette chaude','Hot towel',6,2,10),I('Coupe et silence','Haircut and silence',22,3,18)]},
    atelier:{of:['electronics','mobile_phone','computer','bicycle','car_repair','shoemaker','copyshop','handicraft'],h:[9,18],say:tr('L’établi est en désordre, mais chaque vis a sa place.','The workbench is a mess, but every screw has its place.'),items:[I('Contacts nettoyés','Contacts cleaned',8,2,5),I('Sangle et attache refaites','Strap and clasp redone',16,4,6)]}
  });
  const HOURS={hotel:[0,24],hostel:[0,24],bank:[9,17],post_office:[9,18],library:[10,19],museum:[10,18],cinema:[13,24],theatre:[14,23],hairdresser:[9,19]};
  const T={tab:tr('Commerce réel','Real shop'),closed:tf('Fermé. Ouvre {0}.','Closed. Opens {0}.'),at:tf('à {0}','at {0}'),day:tf('{0} à {1}','on {0} at {1}'),never:tr('Fermé. Aucune réouverture annoncée.','Closed. No reopening announced.'),src:tr('Horaires : OpenStreetMap.','Hours: OpenStreetMap.'),usual:tr('Horaires habituels supposés.','Assumed usual hours.'),fiction:tr('Emplacement et métier réels ; prix et rencontres inventés.','Real location and trade; prices and encounters are made up.'),
    vacant:tr('Rideau baissé. Quelqu’un a peint la mer dessus.','Shutter down. Someone painted the sea on it.'),look:tr('Rien à acheter pour vous ici. Vous restez un moment devant la vitrine, comme tout le monde.','Nothing for you to buy here. You linger at the window, like everyone else.'),poor:tr('Crédits insuffisants.','Not enough credits.'),busy:tr('Pas maintenant : on vous cherche.','Not now: someone is after you.'),cost:tf('{0} CR','{0} CR'),done:tf('{0} : santé {1}.','{0}: health {1}.'),full:tr('Vous allez bien. C’était pour le plaisir.','You are fine. It was for pleasure.'),bye:tr('Continuer','Move on'),into:tr('Entrer','Go in'),push:tf('{0} — entrer','{0} — go in'),shut:tf('{0} — fermé','{0} — closed'),
    days:['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'].map((d,i)=>tr(d,['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][i]))};
  const family=k=>Object.values(F).find(f=>f.of.includes(k))||null,D=['Mo','Tu','We','Th','Fr','Sa','Su'];
  /* Horaires OSM courants → sept listes [début, fin] en heures ; null si la règle sort de cette grammaire. */
  function parse(text){
    const s=String(text||'').trim();if(!s)return null;if(s==='24/7')return D.map(()=>[[0,24]]);const week=D.map(()=>[]);
    for(const rule of s.split(';').map(v=>v.trim()).filter(Boolean)){if(/^(PH|SH)\b/.test(rule))continue;const m=/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?(?:\s*,\s*)?)*)\s*(.*)$/.exec(rule),days=new Set();
      for(const p of m[1].split(',').map(v=>v.trim()).filter(Boolean)){const [a,b=a]=p.split('-').map(v=>D.indexOf(v));for(let i=a;;i=(i+1)%7){days.add(i);if(i===b)break;}}
      if(!days.size)for(let i=0;i<7;i++)days.add(i);const out=[];
      if(!/^(off|closed)$/.test(m[2]))for(const t of m[2].split(',')){const h=/^\s*(\d\d?):(\d\d)\s*-\s*(\d\d?):(\d\d)\s*$/.exec(t);if(!h)return null;const a=+h[1]+h[2]/60;let b=+h[3]+h[4]/60;if(a>24||b>30)return null;if(b<=a)b+=24;out.push([a,b]);}
      for(const d of days)week[d]=out;}
    return week;
  }
  const kindOf=k=>Object.keys(F).find(n=>F[n].of.includes(k))||null,usual=k=>{const h=family(k)?.h||HOURS[k]||[9,19];return D.map(()=>[h]);};
  /* Ouvert maintenant ? Sinon, prochaine ouverture {in: jours, day, at}. */
  function state(week,day,hour){
    const d=((day-1)%7+7)%7;if(week[d].some(([a,b])=>hour>=a&&hour<b)||week[(d+6)%7].some(([,b])=>b>24&&hour<b-24))return {open:true};
    for(let i=0;i<8;i++){const k=(d+i)%7,n=week[k].map(q=>q[0]).filter(a=>i||a>hour).sort((a,b)=>a-b)[0];if(n!==undefined)return {open:false,in:i,day:k,at:n};}return {open:false,in:null};
  }
  const clock=h=>`${Math.floor(h)%24} h${h%1?' '+String(Math.round(h%1*60)).padStart(2,'0'):''}`;
  const API={version:'0.79.0',F,T,family,kindOf,parse,usual,state,clock};root.__SOMA_COMMERCE79__=API;if(node){module.exports=API;return;}

  /* ================= navigateur ================= */
  const G=X.G,S=()=>X.S(),zone=()=>X.soma()?.zone,cam=()=>X.soma()?.camera,NEAR=26,stats={visits:0,bought:0};let list=[],of=null;
  const threatened=()=>(zone()?.robots||[]).some(q=>q.hostile&&q.health>0&&hypot(q.x-cam().x,q.z-cam().z)<28);
  const week=f=>f.week||(f.known=parse(f.hours),f.week=f.known||usual(f.k)),status=f=>state(week(f),X.day(),X.hour());
  const word=f=>{const w=R.TRADES[f.k][0];return w?w[0]+w.slice(1).toLowerCase():'Local vide';};
  function sync(){const z=zone(),c=cam();if(!z?.v52CellId||!z.interactables||!c)return;if(of!==z.v50Footprints){of=z.v50Footprints;list=R.fronts(z);}
    const B=G('blocked'),want=new Map();if(!S()?.driving)for(const f of list){const d=hypot(f.x-c.x,f.z-c.z);if(d>NEAR)continue;if(f.free===undefined)f.free=[1.1,1.5,2].map(k=>({x:f.x+f.nx*k,z:f.z+f.nz*k})).find(p=>!B?.(z,p.x,p.z,.35))||null;if(f.free)want.set('commerce79-'+f.poi,f);}
    if(z.interactables.some(o=>o.type==='commerce79'&&!want.has(o.id)))z.interactables=z.interactables.filter(o=>o.type!=='commerce79'||want.has(o.id));
    for(const [id,f] of want){const label=(f.k!=='vacant'&&status(f).open?T.push:T.shut)(word(f)),o=z.interactables.find(q=>q.id===id);if(o)o.label=label;else z.interactables.push({id,type:'commerce79',commerce79:f.poi,x:f.free.x,z:f.free.z,label});}}
  function open(id){const f=list.find(q=>q.poi===id);if(!f)return false;stats.visits++;const name=word(f),bye={label:T.bye};if(f.k==='vacant')return X.talk(name,[T.vacant],[bye],'',T.tab);
    const s=status(f),known=()=>f.known?T.src:T.usual;if(!s.open)return X.talk(name,[s.in===null?T.never:T.closed(s.in?T.day(T.days[s.day],clock(s.at)):T.at(clock(s.at))),known()],[bye],'',T.tab);if(threatened())return X.talk(name,[T.busy],[bye],'',T.tab);
    const m=family(f.k);return X.talk(name,[m?m.say:T.look,T.fiction,known()],[...(m&&root.__SOMA_SHOP79__?[X.choice(T.into,()=>root.__SOMA_SHOP79__.visit(f))]:[]),...(m?m.items.map((q,i)=>X.choice(q.name,()=>buy(id,i),T.cost(q.cost))):[]),bye],'',T.tab);}
  const buy=(id,i)=>serve(list.find(q=>q.poi===id),i);
  /* f : commerce de la rue, ou celui où l'on se trouve (`inside` : la dernière commande est servie même à l'heure de fermer) */
  function serve(f,i,inside=false){const q=f&&family(f.k)?.items[i],s=S();if(!q||!inside&&!status(f).open||threatened())return {ok:false};if(!(s.credits>=q.cost)){X.say(T.poor,3);return {ok:false};}
    X.pay(q.cost);const before=s.health;s.health=min(100,before+q.health);if(q.calm)s.tension=max(0,(s.tension||0)-q.calm);stats.bought++;X.persist();X.say(s.health>before?T.done(q.name,Math.round(s.health)):T.full,3.5);root.dispatchEvent(new CustomEvent('soma79:commerce',{detail:{trade:f.k}}));return {ok:true,health:s.health};}
  X.every(()=>{sync();X.wrap('objectDialogue',base=>function(o,...r){if(o?.type==='commerce79'){open(o.commerce79);return;}return base.call(this,o,...r);});});
  Object.assign(API,{sync,open,buy,serve,word,isOpen:f=>status({...f}).open,list:()=>list,status:()=>({...stats,known:list.length})});
})(typeof window!=='undefined'?window:globalThis);
