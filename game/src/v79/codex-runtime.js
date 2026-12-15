/* SOMA v79 codex: faction codex and illustrated loading screen over existing owners. */
(function(root){
  'use strict';
  const ART='art/illustrations/';
  const FACTIONS=Object.freeze([
    {district:'couronne',faction:'SÔMA Concessions',place:'Couronne Phocéenne',accent:'#f06f60',
     contact:'Éva Giraud',role:'juriste dissidente',poster:'affiche-soma-concessions',portrait:'portrait-eva-giraud',
     lore:'Propriétaire des corps sous bail. Ses sièges de verre dominent l’Euroméditerranée ; chaque membre loué reste un actif récupérable.'},
    {district:'corniche',faction:'Directoire Euromed',place:'Corniche Haute',accent:'#e7ba74',
     contact:'Ariane Belvédère',role:'médiatrice clinique',poster:'affiche-directoire-euromed',portrait:'portrait-ariane-belvedere',
     lore:'Autorité du littoral : villas, cliniques et accès certifiés. Elle vend la sécurité et la santé à ceux qui peuvent les mériter.'},
    {district:'port',faction:'Phocée Libre',place:'Vieux-Port Vertical',accent:'#42d4c6',
     contact:'Yacine Lacydon',role:'fixeur des quais libres',poster:'affiche-phocee-libre',portrait:'portrait-yacine-lacydon',
     lore:'Dockers, pêcheuses et marchands des quais superposés. Le port appartient à ceux qui le portent.'},
    {district:'velours',faction:'Réseau Velours',place:'Docks de Velours',accent:'#df5ca4',
     contact:'Sofia Amari',role:'régisseuse du Réseau Velours',poster:'affiche-reseau-velours',portrait:'portrait-sofia-amari',
     lore:'Théâtres et entrepôts où les artistes adultes défendent leurs droits somatiques face aux concessions.'},
    {district:'forge',faction:'Chirurgiens de Craie',place:'Aubagne Forge',accent:'#ff8b43',
     contact:'Marin Rojas',role:'délégué des Paluds',poster:'affiche-chirurgiens-de-craie',portrait:'portrait-marin-rojas',
     lore:'Ateliers du réemploi : prothèses reconstruites, chaînes de production et chirurgie hors licence.'},
    {district:'if',faction:'Maison d’If',place:'Prison d’If',accent:'#77a8b2',
     contact:'Aïcha Ben Salem',role:'avocate des durées',poster:'affiche-maison-dif',portrait:'portrait-aicha-ben-salem',
     lore:'Forteresse de détention subjective. Dix ans de peine vécus en une nuit, avec consentement signé.'},
    {district:'calanques',faction:'Chœur du Mistral',place:'Calanques Noires',accent:'#4ab8d2',
     contact:'Ysée Arnaud',role:'océanographe de terrain',poster:'affiche-choeur-du-mistral',portrait:'portrait-ysee-arnaud',
     lore:'Plongeurs et chercheurs des falaises. Ils écoutent le vent et la mer, et ce qu’ils gardent en mémoire.'},
    {district:'station',faction:'Cellule NULL',place:'Station Zéro',accent:'#59d9d2',
     contact:'Mireille Cassar',role:'coordination tactique NULL',poster:'affiche-cellule-null',portrait:'portrait-mireille-cassar',
     lore:'Refuge ferroviaire de ceux qui ont effacé leur bail. Station Zéro accueille, répare et prépare la riposte.'}
  ]);
  const BY_DISTRICT=Object.freeze(Object.fromEntries(FACTIONS.map(f=>[f.district,f])));
  const TIPS=Object.freeze([
    'Une affiche examinée rejoint vos Archives.',
    'Le GPS guide ; seule une preuve physique valide un objectif.',
    'Accroupi, vos pas portent moins loin.',
    'Une radio ennemie permet une recherche, pas une vue à travers les murs.',
    'Le Cortex tactique consomme la charge neurale du cyberdeck.',
    'Payer la dette SÔMA réduit la pression des concessions.'
  ]);

  function esc(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function hash(text){let h=2166136261;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
  function currentDistrict(){return root.__SOMA__?.zone?.district||null;}
  function reputation(district){const value=root.__SOMA__?.state?.reputation?.[district];return Number.isFinite(value)?value:0;}
  function standing(value){return value>=5?'allié':value>=2?'favorable':value<=-5?'hostile':value<=-2?'méfiant':'neutre';}
  function loadingFor(district,seed){
    const known=BY_DISTRICT[district]?district:FACTIONS[hash(seed||'')%FACTIONS.length].district;
    return {district:known,image:ART+'chargement-'+known+'.webp',tip:TIPS[hash((seed||'')+known)%TIPS.length]};
  }

  const CSS=`
#v62-loading.v79-illustrated{background:#071118 center/cover no-repeat;justify-content:flex-end;padding-bottom:7%}
#v62-loading.v79-illustrated::before{content:'';position:absolute;inset:0;background:linear-gradient(transparent 45%,#071118f2 82%);z-index:-1}
#v62-loading.v79-illustrated{isolation:isolate}
#v62-loading .v79-tip{font-size:14px;color:#b9cfd2;max-width:640px}
#v79-codex{position:fixed;inset:0;z-index:9000;background:#060d12;color:#d8e4e6;display:flex;font:15px/1.45 system-ui,sans-serif}
#v79-codex[hidden]{display:none}
#v79-codex nav{width:270px;border-right:1px solid #1f3a40;overflow:auto;padding:18px 0}
#v79-codex nav h2{margin:0 18px 12px;font-size:16px;letter-spacing:.1em;color:#59d9d2}
#v79-codex nav button{display:flex;gap:10px;align-items:center;width:100%;padding:8px 18px;background:none;border:0;color:inherit;text-align:left;cursor:pointer}
#v79-codex nav button.active,#v79-codex nav button:hover{background:#12232b}
#v79-codex nav img{width:38px;height:38px;object-fit:contain}
#v79-codex nav small{display:block;color:#8aa3a8}
#v79-codex article{flex:1;overflow:auto;padding:24px 32px;display:grid;grid-template-columns:minmax(220px,340px) 1fr;gap:28px;align-content:start}
#v79-codex article .poster{width:100%;border-radius:4px}
#v79-codex article h3{margin:0;font-size:26px}
#v79-codex article .contact{display:flex;gap:14px;align-items:center;margin-top:18px}
#v79-codex article .contact img{width:96px;height:96px;border-radius:50%;object-fit:cover;border:2px solid var(--accent)}
#v79-codex .rep{display:inline-block;margin-top:10px;padding:3px 10px;border:1px solid var(--accent);border-radius:12px}
#v79-codex .close{position:absolute;top:14px;right:18px;background:#12232b;color:inherit;border:1px solid #2a4a52;padding:6px 14px;cursor:pointer}
#v79-codex .note{color:#8aa3a8;font-size:12px;margin-top:22px}`;

  let panel=null,selected=null;
  function build(){
    panel=document.createElement('div');panel.id='v79-codex';panel.hidden=true;panel.setAttribute('role','dialog');
    panel.setAttribute('aria-label','Codex des factions');
    panel.innerHTML='<nav><h2>CODEX DES FACTIONS</h2></nav><article></article><button class="close" type="button">Fermer</button>';
    const nav=panel.querySelector('nav');
    for(const f of FACTIONS){
      const b=document.createElement('button');b.type='button';b.dataset.district=f.district;
      b.innerHTML=`<img alt="" src="${ART}logo-${f.district}.webp"><span>${esc(f.faction)}<small>${esc(f.place)}</small></span>`;
      b.onclick=()=>show(f.district);nav.appendChild(b);
    }
    panel.querySelector('.close').onclick=close;
    for(const img of panel.querySelectorAll('img'))img.onerror=()=>{img.style.visibility='hidden';};
    document.body.appendChild(panel);
  }
  function show(district){
    const f=BY_DISTRICT[district]||FACTIONS[0];selected=f.district;
    for(const b of panel.querySelectorAll('nav button'))b.classList.toggle('active',b.dataset.district===f.district);
    const rep=reputation(f.district),art=panel.querySelector('article');
    art.style.setProperty('--accent',f.accent);
    art.innerHTML=`<img class="poster" alt="Affiche — ${esc(f.faction)}" src="${ART}${f.poster}.webp">
<div><h3 style="color:${f.accent}">${esc(f.faction)}</h3><div>${esc(f.place)}</div>
<div class="rep">Réputation du district : ${rep>0?'+':''}${Math.round(rep)} · ${standing(rep)}</div>
<p>${esc(f.lore)}</p>
<div class="contact"><img alt="${esc(f.contact)}" src="${ART}${f.portrait}.webp"><div><b>${esc(f.contact)}</b><br><small>${esc(f.role)}</small></div></div>
<p class="note">Illustrations générées et interprétées ; elles ne représentent aucun lieu réel.</p></div>`;
    for(const img of art.querySelectorAll('img'))img.onerror=()=>{img.style.visibility='hidden';};
  }
  function open(district){
    if(!panel)build();
    panel.hidden=false;show(district||currentDistrict()||selected);
    panel.querySelector('.close').focus();
  }
  function close(){if(panel)panel.hidden=true;}
  function isOpen(){return !!panel&&!panel.hidden;}

  function decorateLoading(node){
    if(!node||node.id!=='v62-loading')return;
    if(node.hidden){node.classList.remove('v79-illustrated');node.style.backgroundImage='';return;}
    const title=node.querySelector('b')?.textContent||'';
    const pick=loadingFor(currentDistrict(),title);
    node.classList.add('v79-illustrated');node.style.backgroundImage=`url("${pick.image}")`;
    let tip=node.querySelector('.v79-tip');
    if(!tip){tip=document.createElement('p');tip.className='v79-tip';node.appendChild(tip);}
    tip.textContent='Astuce · '+pick.tip;
  }

  function setup(){
    if(!root.__SOMA__||!document.body){setTimeout(setup,100);return;}
    const style=document.createElement('style');style.id='soma-v79-codex-style';style.textContent=CSS;
    document.head.appendChild(style);
    const actions=document.querySelector('#pause .actions');
    if(actions&&!document.getElementById('codex79Button')){
      const b=document.createElement('button');b.id='codex79Button';b.type='button';b.textContent='Codex des factions';
      // The 0.66 pause menu sorts buttons into sections when it opens; this one belongs to city & contacts.
      b.dataset.v66Category='city';
      b.onclick=()=>open();actions.appendChild(b);
    }
    // Escape stays owned by the native pause handler (window capture). The codex
    // lives on top of the pause menu, so it closes whenever that menu closes.
    const pause=document.getElementById('pause');
    if(pause)new MutationObserver(()=>{if(isOpen()&&!pause.classList.contains('open'))close();})
      .observe(pause,{attributes:true,attributeFilter:['class']});
    new MutationObserver(records=>{for(const r of records)decorateLoading(r.target);})
      .observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']});
  }

  root.__SOMA_CODEX79__=Object.freeze({version:'0.79.0',factions:FACTIONS,loadingFor,standing,open,close,isOpen,
    snapshot:()=>({owner:'soma-v79-codex',newPersistenceDomain:false,ephemeral:true,
      reputationOwner:'state.reputation',factions:FACTIONS.length})});
  if(typeof module!=='undefined'&&module.exports)module.exports=root.__SOMA_CODEX79__;
  else setup();
})(typeof window!=='undefined'?window:globalThis);
