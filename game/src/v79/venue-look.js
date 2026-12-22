/* SOMA v79 — garde-robe modulaire des salles d'arcade.
 * Un personnage = un corps habillé + un visage + une coiffure (trois modèles possibles, même squelette), une peau,
 * une coloration de cheveux, un coloris de tenue et des accessoires. Module pur : aucun accès au jeu, au réseau ni au hasard.
 * Le tirage choisit des combinaisons préparées, puis `harmony` écarte celles qui jurent : varié, jamais quelconque.
 * Les carnations sont une échelle continue proposée à tous les visages ; aucune n'est liée à un rôle ou à un style. */
(function(root){
  'use strict';
  const F=o=>{for(const v of Object.values(o))if(v&&typeof v==='object'&&!Object.isFrozen(v))F(v);return Object.freeze(o);};
  const SKINS=F([['porcelaine','#e0bfae'],['ivoire','#d9b398'],['rosé','#d2a18a'],['sable','#cb9c78'],['olive','#c4986e'],['miel','#b98658'],['ambre','#a4714a'],['caramel','#8f5f3f'],['noisette','#7a4e34'],['brun','#623c29'],['acajou','#4d2e21'],['ébène','#39231b']]);
  /* Techniques : uni ; ombre (dégradé long) ; pointes (trempées, bord net) ; larges, fines, visage (mèches) ; bicolore ; halo. */
  const TECH=F({uni:[2,3,0],ombre:[.25,.85,0],pointes:[.62,.7,0],larges:[2,3,1],fines:[2,3,2],visage:[2,3,3],bicolore:[2,3,4],halo:[2,3,5]});
  /* [nom, famille, technique, racine, seconde couleur, racine ombrée 0–1, troisième couleur éventuelle (pointes d'une chevelure à mèches)] */
  const DYES=F([
    ['Noir encre','naturel','uni','#17151a',null,0],['Brun café','naturel','uni','#3b261c',null,.3],['Châtain','naturel','uni','#6a442c',null,.4],['Auburn','naturel','uni','#7a3222',null,.4],['Roux','naturel','uni','#b2562a',null,.4],['Miel','naturel','uni','#b58a4e',null,.7],['Argent','naturel','uni','#a9adb5',null,.5],
    ['Balayage caramel','naturel','fines','#3b261c','#b07a45',.3],['Ombré blond','naturel','ombre','#4a3022','#d9bd84',.2],['Cuivre fondu','naturel','ombre','#7a3222','#e09a55',.3],['Mèches miel','naturel','larges','#6a442c','#cfa565',.4],['Platine racines noires','naturel','uni','#e6dfd2',null,1],
    ['Barbe à papa','pastel','ombre','#f0a8c4','#a9c8ee',0],['Rose lavande','pastel','ombre','#eda6c6','#b7a0e0',.25],['Lavande menthe','pastel','ombre','#bba5e2','#9bdcc8',.2],['Pêche rosée','pastel','ombre','#f5c3a0','#ee9dbd',.2],['Blond pointes roses','pastel','pointes','#ead7ab','#ec92b6',.5],['Rose et bleu','pastel','bicolore','#ee9fc0','#9cc6ee',0],['Lilas mèches crème','pastel','larges','#b9a2dd','#f2e6d2',.2],['Menthe halo blanc','pastel','halo','#95d8c4','#f1efe6',.15],['Platine mèches roses','pastel','visage','#e6dfd2','#ee94b8',.5],
    ['Noir pointes rouges','sombre','pointes','#17151a','#b3202e',0],['Noir et platine','sombre','bicolore','#17151a','#e4ddd0',0],['Noir mèches de visage blondes','sombre','visage','#1c181b','#dcc08a',0],['Noir et bordeaux','sombre','bicolore','#17151a','#7d1a2c',0],['Nuit bleue','sombre','ombre','#141620','#3158a8',0],['Prune fumée','sombre','ombre','#1d141f','#7b4596',0],['Noir halo violet','sombre','halo','#17151a','#7d52b8',0],['Noir mèches argent','sombre','fines','#17151a','#aeb2ba',0],['Vert sapin','sombre','ombre','#121a18','#2f7a62',0],
    ['Cyan noir','vif','larges','#17151a','#22b5cf',0],['Magenta violet','vif','ombre','#c22f7f','#5a3aa8',.3],['Corail soleil','vif','ombre','#e0533f','#f2a94a',.3],['Bleu turquoise','vif','ombre','#2747a5','#35b9b4',.3],['Rouge pointes orange','vif','pointes','#a51e2b','#ec8a3a',.3],['Violet mèches cyan','vif','larges','#4b2f92','#4cc6d6',.2],['Rose noir','vif','larges','#d8488a','#1b171d',0],['Vert acide','vif','ombre','#1a1f1a','#9ac83e',0],['Coucher de soleil','vif','ombre','#8a2a6a','#f2975a',.2]
  ].map(([name,family,tech,root_,second,shadow])=>({name,family,tech,root:root_,second,shadow})));
  /* Coloris : [nom, tissu principal, secondaire, matière, couleur du motif]. Matières : uni, dégradé, carreaux, rayures, pois. */
  const COLORS=F({
    'gothic-lolita':[['bordeaux','#56162a','#a98d92'],['sapin','#163c33','#94a79d','rayures','#0c211c'],['améthyste','#3a2358','#a898b8','dégradé','#120b1d'],['ivoire','#cfc4b2','#7d6450'],['nuit étoilée','#161a33','#9aa3c4','pois','#8f97c2']],
    'sweet-lolita':[['menthe','#cfe8dc','#8fc6b4','pois','#ffffff'],['fraise','#f6d3da','#d8788f','rayures','#fff4f2'],['citron','#f5ebc2','#d9b75c'],['myrtille','#cdd6ef','#6f7fc0','carreaux','#93a2da'],['barbe à papa','#f7cfe0','#8fb9e6','dégradé','#c6d8f5']],
    'jirai-kei':[['prune','#45223f','#cfa4c8'],['bleu craie','#26324d','#a9c3e2','carreaux','#5e779f'],['cacao','#3f2a24','#d8b6a2'],['cerise','#4a141f','#e6a3aa','rayures','#2a0a11']],
    'decora':[['mandarine','#d7793a','#cc3f74','pois','#ffe08a'],['citron vert','#7fb344','#3b6fc0','rayures','#d9ef8c'],['fuchsia','#c23c86','#4a4bb0','carreaux','#ef8fc4'],['ciel','#4fa3d1','#e0b23e','dégradé','#c9a2ea']],
    'fairy-kei':[['menthe','#d3efe4','#8ed3c1'],['pêche','#fbe0d0','#f0a78c','pois','#ffffff'],['ciel','#d5e7f7','#8bb6e2','dégradé','#f3cfe3'],['citron','#f6f0c9','#e5cf6d','rayures','#ffffff']],
    'visual-kei':[['sang','#4a0f1a','#8c5a4a','dégradé','#120508'],['pétrole','#0e3440','#4f8a93'],['violet','#2c1748','#7b62a8','rayures','#150a24'],['cendre','#4d4a50','#a09a98']],
    'cyber-goth':[['toxique','#23331a','#8fbf4a','dégradé','#7fb03c'],['rouille','#4b2718','#b77a4a'],['cobalt','#1b2a4e','#7d97c4','rayures','#0a1230'],['os','#a59d8e','#5b5348']],
    'punk-lolita':[['tartan vert','#13281e','#2f6b45','carreaux','#4d8f63'],['tartan bleu','#14203f','#34569c','carreaux','#5b80c4'],['tartan jaune','#2b2413','#b18b2f','carreaux','#c9a443'],['tartan violet','#24152f','#6d3f94','carreaux','#8f61b8']],
    'gyaru':[['rose vif','#5e1740','#e08ab4'],['turquoise','#0f4448','#6cc3bd','dégradé','#0a1f28'],['sable','#4a3220','#c99a5e','pois','#1e130b'],['minuit','#1b1c46','#8a88d0','rayures','#393b7a']],
    'ouji':[['nuit','#2a3560','#c0a468','rayures','#1b2344'],['bordeaux','#6a2032','#2b1a22'],['vert impérial','#25513f','#17261f','carreaux','#3b7159'],['lilas','#b9a8d4','#41345c']],
    'kimono-futuriste':[['garance','#8c2230','#eadfd0','dégradé','#e3a37a'],['mousse','#3c5a3a','#e6e3cd'],['glycine','#5d4690','#ece4f2','dégradé','#d8a9cf'],['encre','#1b1d24','#c9ccd2','rayures','#2f3440']]
  });
  /* Familles de coloration qui vont à chaque vestiaire. */
  const TASTE=F({'gothic-lolita':['sombre','naturel'],'sweet-lolita':['pastel','naturel'],'jirai-kei':['sombre','pastel','naturel'],'decora':['vif','pastel'],'fairy-kei':['pastel'],'visual-kei':['sombre','vif'],'cyber-goth':['vif','sombre'],'punk-lolita':['vif','sombre'],'gyaru':['naturel','pastel'],'ouji':['naturel','sombre'],'kimono-futuriste':['naturel','sombre'],'emi':['naturel'],'yuki':['naturel']});
  const BODIES=F(Object.keys(COLORS)),MODELS=F([...BODIES,'emi','yuki']);
  /* visual-kei et fairy-kei sont en partie modelés sous leur mèche : leur visage garde sa coiffure. */
  const FACES=F(['gothic-lolita','sweet-lolita','jirai-kei','decora','cyber-goth','punk-lolita','gyaru','ouji','kimono-futuriste','emi','yuki']);
  const LOLITA=['gothic-lolita','sweet-lolita','punk-lolita','jirai-kei'];
  /* `open` : front dégagé ; `for` : tenues auxquelles les ornements fixés à la coiffure conviennent ; `full` : pas de place pour un casque. */
  const HAIRDOS=F({'gothic-lolita':{for:LOLITA,full:true},'sweet-lolita':{for:LOLITA,full:true},'jirai-kei':{full:true},'decora':{open:true,full:true},'fairy-kei':{open:true,full:true},'visual-kei':{full:true},'cyber-goth':{full:true},'punk-lolita':{full:true},'gyaru':{open:true,full:true},'ouji':{open:true},'kimono-futuriste':{open:true,full:true},'emi':{open:true},'yuki':{}});
  function compatible(body,face,hair){
    if(!MODELS.includes(body)||!MODELS.includes(face)||!HAIRDOS[hair])return false;
    if(hair!==face&&!FACES.includes(face))return false;
    const f=HAIRDOS[hair].for;return !f||f.includes(body)||hair===body;
  }
  const options=(body,face,from=MODELS)=>from.filter(h=>compatible(body,face,h));
  const linear=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255)**2.2);
  /* Teinte (degrés), chroma et clarté perçues (OKLab). */
  function tone(hex){const [r,g,b]=linear(hex),l=Math.cbrt(.4122*r+.5363*g+.0515*b),m=Math.cbrt(.2119*r+.6807*g+.1074*b),s=Math.cbrt(.0883*r+.2817*g+.63*b),A=1.978*l-2.4286*m+.4506*s,B=.0259*l+.7828*m-.8087*s;
    return {h:(Math.atan2(B,A)*180/Math.PI+360)%360,c:Math.hypot(A,B),l:.2105*l+.7936*m-.0041*s};}
  /* Accord d'un ensemble de couleurs : neutres libres ; teintes voisines (≤ 76°) ou franchement opposées (≥ 116°) ; trois familles de teinte au plus. */
  function harmony(colors){
    const T=colors.filter(Boolean).map(tone).filter(t=>t.c>.055&&t.l>.2),fam=[];let ok=true;
    for(const t of T){if(!fam.some(f=>gap(f,t)<=38))fam.push(t);for(const u of T){const d=gap(t,u),strong=Math.min(t.c,u.c)>.1;if(strong&&d>76&&d<116)ok=false;}}
    return ok&&fam.length<=3;
  }
  const gap=(a,b)=>{const d=Math.abs(a.h-b.h)%360;return Math.min(d,360-d);};
  /* Une coloration garde l'accord interne voulu par sa recette ; on juge sa rencontre avec la tenue. */
  const matches=(d,c)=>harmony([d.root,c[1],c[2]])&&(!d.second||harmony([d.second,c[1],c[2]]));
  const dyesFor=(body,color,hair)=>{const t=DYES.filter(d=>!(d.tech==='visage'&&HAIRDOS[hair]?.open)&&TASTE[body].includes(d.family)&&(!color||matches(d,color)));return t.length?t:DYES.filter(d=>d.family==='naturel');};
  function rng(seed){let s=2166136261;for(const c of String(seed))s=Math.imul(s^c.charCodeAt(0),16777619);return ()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
  const pick=(r,a)=>a[Math.min(a.length-1,Math.floor(r()*a.length))];
  const signature=id=>({body:id,face:id,hair:id,skin:null,dye:null,color:null,extras:[],name:'signature'});
  /* Habitué nommé : même visage, même peau ; la tenue, la coloration et parfois la coiffure changent. n = 0 : tenue signature. */
  function outfit(id,n,from=MODELS){
    if(!n||!COLORS[id])return signature(id);
    const r=rng(id+'/'+n),color=COLORS[id][(n-1)%COLORS[id].length],hair=r()<.5?id:pick(r,options(id,id,from)),dye=r()<.2?null:pick(r,dyesFor(id,color,hair));
    return {body:id,face:id,hair,skin:null,dye,color,extras:extrasFor(r,id,id,hair,color),name:color[0]};
  }
  /* Visiteur de passage, composé avec les seuls modèles déjà chargés (`from`). */
  function visitor(seed,from=MODELS){
    const r=rng('visiteur/'+seed),body=pick(r,from.filter(b=>COLORS[b])),faces=from.filter(f=>FACES.includes(f)),face=pick(r,faces.length?faces:[body]),hairs=options(body,face,from),hair=pick(r,hairs.length?hairs:[face]),color=pick(r,COLORS[body]);
    return {body,face,hair,skin:pick(r,SKINS)[1],dye:pick(r,dyesFor(body,color,hair)),color,extras:extrasFor(r,body,face,hair,color),name:color[0]};
  }
  /* Une petite foule : jamais deux fois la même tenue, chaque vestiaire deux fois au plus. */
  function crowd(seed,count,from=MODELS){
    const out=[],seen=new Set();for(let i=0,t=0;out.length<count&&t<400;t++){const v=visitor(`${seed}/${i}/${t}`,from),key=v.body+'/'+v.name,limit=t<200?Math.ceil(count/Math.max(1,from.filter(b=>COLORS[b]).length)):count;if(seen.has(key)||out.filter(o=>o.body===v.body).length>=limit||(t<200&&out.some(o=>o.hair===v.hair&&o.dye.name===v.dye.name)))continue;seen.add(key);out.push(v);i++;}
    return out;
  }
  /* Accessoires portés : emplacement, visages déjà équipés exclus, coiffures volumineuses exclues pour le casque. */
  const EXTRAS=F({ // qui porte quoi : `like` tenues qui l'appellent, `not` visages ou tenues déjà équipés
    lunettes:{at:'visage',like:['ouji','sweet-lolita','decora','fairy-kei','emi','yuki','kimono-futuriste'],not:['cyber-goth']},
    visiere:{at:'visage',like:['cyber-goth','punk-lolita','visual-kei','gyaru'],not:['cyber-goth'],tone:'accent'},
    masque:{at:'visage',like:['jirai-kei','punk-lolita','cyber-goth','visual-kei'],not:[]},
    casque:{at:'tete',like:['decora','cyber-goth','ouji','kimono-futuriste'],not:[],flat:true},
    barrettes:{at:'cheveux',like:['decora','fairy-kei','sweet-lolita','jirai-kei','gyaru'],not:[]},
    noeud:{at:'tete',like:['jirai-kei','fairy-kei','gyaru','kimono-futuriste','decora'],not:[],flat:true},
    sac:{at:'dos',like:['decora','fairy-kei','jirai-kei','punk-lolita','gyaru'],not:[],flat:true},
    bracelets:{at:'poignets',like:['decora','cyber-goth','punk-lolita','visual-kei','gyaru'],not:[],tone:'accent'}
  });
  const LIGHTS=F(['#38e0dc','#ff5cae','#ffb347','#9a78ff','#b6f04a']);
  function wearable(kind,body,face,hair){const e=EXTRAS[kind];return !!e&&e.like.includes(body)&&!e.not.includes(face)&&!(e.flat&&HAIRDOS[hair].full);}
  /* Zéro à deux accessoires, un par emplacement, dans les couleurs de la tenue ; les pièces lumineuses prennent un néon accordé. */
  function extrasFor(r,body,face,hair,color){
    const pool=Object.keys(EXTRAS).filter(k=>wearable(k,body,face,hair)),n=Math.floor(r()*2.6),out=[],used=new Set();
    while(out.length<n&&pool.length){const k=pool.splice(Math.floor(r()*pool.length),1)[0],e=EXTRAS[k];if(used.has(e.at))continue;used.add(e.at);
      const neon=LIGHTS.filter(c=>harmony([c,color[1],color[2]]));out.push({kind:k,colors:e.tone==='accent'?[pick(r,neon.length?neon:LIGHTS),color[2],'#1a1a20']:[color[2],color[1],'#b9b4aa']});}
    return out;
  }
  /* Pièces à dessiner : `m(id)` rend l'en-tête du modèle. */
  function pieces(look,m,lod=0){
    const {body,face,hair}=look,B=m(body),V=m(face),H=m(hair),skin=look.skin?linear(look.skin):V.look.skin,root_=look.dye?linear(look.dye.root):null,L=x=>x.parts[Math.min(lod,x.parts.length-1)],out=[],c=look.color;
    const tint=(id,x,mixed)=>({skin:look.skin||id!==face?skin:null,hair:root_||(mixed?H.look.hair:null),a:c&&id===body?linear(c[1]):null,b:c&&id===body?linear(c[2]):null,ref:x.look});
    if(body===face&&face===hair)return [{id:body,range:B.lods[Math.min(lod,B.lods.length-1)],tint:tint(body,B)}];
    out.push({id:body,range:L(B)[0],tint:tint(body,B)},{id:face,range:L(V)[1],tint:tint(face,V)},{id:hair,range:L(H)[2],tint:tint(hair,H),shift:V.front-H.front});
    if(face!==body)out.push({id:face,range:V.neck,tint:{...tint(face,V),skin}});
    if(hair!==face)out.push({id:face,range:V.cap,tint:tint(face,V,true)},{id:face,range:V.capFront,tint:{...tint(face,V),skin:HAIRDOS[hair].open?skin:root_||H.look.hair}});
    return out.filter(p=>p.range[1]>0);
  }
  /* Paramètres de rendu d'une coloration. */
  function dyeParams(d){
    if(!d)return {tip:null,streak:null,p:[2,3,0,0]};const t=TECH[d.tech],grad=d.tech==='ombre'||d.tech==='pointes',s=d.second?linear(d.second):null;
    return {tip:grad?s:null,streak:grad?null:s,p:[...t,d.shadow]};
  }
  const WEAVES=F({'dégradé':1,'carreaux':2,'rayures':3,'pois':4});
  const API=F({version:'0.79.0',SKINS,TECH,DYES,COLORS,TASTE,WEAVES,EXTRAS,LIGHTS,wearable,BODIES,MODELS,FACES,HAIRDOS,compatible,options,signature,outfit,visitor,crowd,pieces,linear,tone,harmony,matches,dyesFor,dyeParams});
  root.__SOMA_VENUE79_LOOK__=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
