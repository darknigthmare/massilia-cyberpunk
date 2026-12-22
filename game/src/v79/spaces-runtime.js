/* SOMA v79 — registre des lieux ajoutés : cyberespace profond, mégastructures, logements, base.
 * Chaque lieu est un intérieur fictif ouvert par une porte posée dans une cellule réelle ; aucun ne décrit le bâtiment
 * qui porte la porte. Le registre tient les zones, les portes, le point de retour exact, les dialogues et le carnet
 * (menu pause) ; les règles et les décors appartiennent aux groupes (deep-, mega-, home-…).
 * État : `state.flags.spaces79` (point de retour). Aucun domaine de sauvegarde, aucune clé de stockage. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,FLAG='spaces79',PREFIX='spaces79:';
  /* ---- textes : le français est la source, l'anglais est rangé à côté puis confié au module de langue ---- */
  const EN={},RULES=[],rx=s=>s.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&');
  const tr=(fr,en)=>{if(en)EN[fr]=en;return fr;};
  const translate=s=>root.__SOMA_I18N79__?.translate?.(s,'en')??EN[s]??s;
  /* Phrase à trous {0} {1}… : rend la fonction qui la remplit et enregistre la règle anglaise. */
  const tf=(fr,en)=>{const order=[],re=new RegExp('^'+fr.split(/(\{\d\})/).map(p=>/^\{\d\}$/.test(p)?(order.push(+p[1]),'([\\s\\S]*?)'):rx(p)).join('')+'$');
    RULES.push([re,(m,...g)=>en.replace(/\{(\d)\}/g,(q,i)=>translate(g[order.indexOf(+i)]))]);return (...a)=>fr.replace(/\{(\d)\}/g,(q,i)=>String(a[i]??''));};
  /* La règle la plus précise d'abord : « {0} : {1} » ne doit pas masquer « Pièce réunie : {0} ». */
  const fixed=r=>r[0].source.replace(/\(\[\\s\\S\]\*\?\)/g,'').length,rules=()=>RULES.slice().sort((a,b)=>fixed(b)-fixed(a));
  const finite=Number.isFinite,hash=t=>{let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
  const rng=seed=>{let a=hash(seed);return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};};
  const normPose=p=>p&&typeof p==='object'&&[p.x,p.z].every(finite)&&Math.abs(p.x)<1e5&&Math.abs(p.z)<1e5?{x:+p.x,z:+p.z,yaw:finite(p.yaw)?+p.yaw:0}:null;
  const CELL=/^V52-MC-[A-Z0-9-]{1,20}$/;
  function normalize(raw){const out={v:1,inside:null};if(!raw||typeof raw!=='object'||raw.v!==1)return out;const p=normPose(raw.inside);
    if(p&&CELL.test(raw.inside.cell||'')&&typeof raw.inside.id==='string'&&raw.inside.id.length<60)out.inside={id:raw.inside.id,cell:raw.inside.cell,...p};return out;}

  const T={
    door:tf('Entrer — {0}','Enter — {0}'),fiction:tr('Lieu fictif de Marseille 2197, posé sur un bâtiment réel qu’il ne décrit pas.','Fictional place of Marseille 2197, set on a real building it does not describe.'),
    enter:tr('Entrer','Enter'),outside:tr('Rester dehors','Stay outside'),exit:tr('Sortie vers la rue','Exit to the street'),
    exitAsk:tr('La porte rend exactement l’endroit d’où vous êtes entré.','The door gives back the exact spot you came in from.'),leave:tr('Sortir','Leave'),stay:tr('Rester','Stay'),
    driving:tr('Descendez du véhicule avant d’entrer.','Leave the vehicle before going in.'),dead:tr('Impossible pour le moment.','Not possible right now.'),
    route:tf('Itinéraire tracé : {0}.','Route set: {0}.'),noRoute:tr('Cette adresse n’est pas joignable depuis ici.','That address cannot be reached from here.'),
    book:tr('Carnet de la ville','City notebook'),bookLead:tr('Lieux profonds, mégastructures, logement, corps, base, contrats et messages : ce que vous avez ouvert et ce qui reste.','Deep places, megastructures, housing, body, base, contracts and messages: what you have opened and what is left.'),
    close:tr('Fermer','Close'),trace:tr('Tracer l’itinéraire','Set the route'),back:tr('Retour','Back')};

  const SPACES=new Map(),GROUPS=new Map(),PANELS=[],DOORS=[],DAILY=[],FX=[];
  /* g : { id, use(def,point), scene(def), door(def,door), refuse(def), entered(def), left(def), frame(def,ctx) } */
  const group=g=>{GROUPS.set(g.id,g);return g;};
  /* d : { id, group, name, w, h, type?, district?, indoor } — `scene` vient du groupe. */
  const add=d=>{if(SPACES.has(d.id))throw Error('Lieu en double : '+d.id);SPACES.set(d.id,Object.freeze({type:'geo-interior',district:'station',...d}));return d;};
  /* Porte réelle : { key, space, cell, landmark?, label } */
  const door=d=>{if(!SPACES.has(d.space))throw Error('Porte sans lieu : '+d.space);DOORS.push(Object.freeze(d));return d;};
  /* Poste de rue, sans lieu derrière : { key, cell, landmark?, label, if?, use, who?:{name,role} }. Avec `who`, une personne s'y tient. */
  const post=d=>{DOORS.push(Object.freeze({...d,post:true}));return d;};
  const panel=p=>{PANELS.push(p);return p;};
  const zoneIdOf=id=>PREFIX+id;
  const kept=new Map();
  /* Décor du lieu : même construction pour les collisions, les points d'usage et l'image. Trois décors gardés au plus. */
  function scene(id,fresh){const d=SPACES.get(id);if(!d)return null;const g=GROUPS.get(d.group),key=String(g.version?.(d)??''),old=kept.get(id);if(!fresh&&old?.key===key)return old.scene;
    const s=g.scene(d);kept.delete(id);kept.set(id,{key,scene:s});if(kept.size>3)kept.delete(kept.keys().next().value);return s;}

  const API={version:'0.79.0',FLAG,PREFIX,T,EN,RULES,rules,tr,tf,hash,rng,normalize,SPACES,GROUPS,DOORS,PANELS,FX,group,add,door,post,panel,scene,zoneIdOf};
  const G=n=>{try{return (0,eval)(n);}catch{return undefined;}};
  /* Une enveloppe se pose une seule fois : d'autres modules enveloppent la même fonction après nous, et la reposer ferait agir la nôtre deux fois.
   * top : la reposer quand une fonction étrangère l'a recouverte ; l'appelant ne doit alors agir que dans la dernière. Être sous une autre
   * enveloppe de ce fichier suffit : sinon deux modules « top » se recouvriraient l'un l'autre à chaque passage et la chaîne grossirait sans fin. */
  /* L'auteur entre dans la clé : deux modules peuvent écrire la même enveloppe mot pour mot, chacun doit poser la sienne. */
  let author='';const as=(who,f)=>{author=who;try{return f();}finally{author='';}};
  const WRAPPED=new Set(),UNDER=new WeakMap(),onTop=(f,key)=>{for(;UNDER.has(f);f=UNDER.get(f).base)if(UNDER.get(f).key===key)return true;return false;};
  function wrap(name,make,top=false){const base=G(name),key=name+'#'+author+'#'+make;if(typeof base!=='function')return false;if(top?onTop(base,key):WRAPPED.has(key))return true;const w=Object.assign(make(base),base);/* garder les marques « déjà enveloppée » des autres modules, sinon ils se reposent sans fin */UNDER.set(w,{base,key});WRAPPED.add(key);root.__spaces79wrap=w;try{(0,eval)(`${name}=globalThis.__spaces79wrap`);}finally{delete root.__spaces79wrap;}return G(name)===w;}
  root.__SOMA_SPACES79__=API;if(node){module.exports=Object.assign(API,{wrap,as});return;}

  /* ================= navigateur ================= */
  const soma=()=>root.__SOMA__,S=()=>soma()?.state,places=()=>root.__SOMA_PLACES79__,errors=[];
  const err=e=>{const t=String(e?.message||e);if(errors.length<20&&!errors.includes(t))errors.push(t);};
  const say=(t,sec=3)=>{try{(root.announce||G('announce'))?.(t,sec);}catch{}},persist=()=>{try{G('save')?.();}catch(e){err(e);}};
  const rec=()=>normalize(S()?.flags?.[FLAG]),write=r=>{const s=S();if(s){s.flags??={};s.flags[FLAG]=r;}};
  const own=z=>z?.spaces79?SPACES.get(z.spaces79)||null:null;
  const later=f=>()=>setTimeout(()=>{try{f();}catch(e){err(e);}},0),choice=(label,action,tone='')=>({label,tone,action:later(action)});
  function talk(title,lines,choices=[],meta='',mood='',art){const P=places();return P?.dialogue?P.dialogue(title,[].concat(lines),choices.length?choices:[{label:T.close}],meta,mood,art):false;}
  let busy=false;
  function freshZone(d){return {id:zoneIdOf(d.id),district:d.district,type:d.type,title:d.name,subtitle:d.subtitle||d.kicker||'',w:d.w,h:d.h,portals:[],colliders:[],interactables:[],actors:[],vehicles:[],animals:[],robots:[],clusters:[],roads:[],sidewalks:[],crosswalks:[],
    vehicleRoutes:[],waterRoutes:[],airRoutes:[],landingPads:[],roadblocks:[],reserved:[],portalRepairs:[],nightInteractables:[],static:null,spawn:{x:0,z:d.h/2-4,yaw:Math.PI},indoor:true,v51Interior:true,v51ParentCellId:d.cell||'V52-MC-14',spaces79:d.id};}
  function register(){const W=G('WORLD');if(!W?.zones)return false;for(const d of SPACES.values())W.zones[zoneIdOf(d.id)]??=freshZone(d);return true;}
  function fillPoints(z,d,sc){
    z.interactables=sc.points.filter(p=>!p.if||p.if()).map(p=>({id:`spaces79-${d.id}-${p.key}`,type:p.native||'spaces79',x:p.x,z:p.z,label:p.label,spaces79Point:p.key}));
    z.actors=(sc.people||[]).filter(p=>!p.if||p.if()).map(p=>({id:`spaces79-${d.id}-${p.key}`,spaces79Actor:p.key,name:p.name,role:p.role,x:p.x,z:p.z,homeX:p.x,homeZ:p.z,targetX:p.x,targetZ:p.z,vx:0,vz:0,heading:p.yaw||0,personality:'named',skin:hash(p.key)%6,coat:[.4,.45,.5],adult:true,panic:0,phase:0,nightAnchored:true}));}
  function build(z){
    const d=own(z),sc=scene(d.id),Geo=G('Geo'),geo=new Geo(),a=sc.accent||[.35,.85,.82];
    for(const k of ['colliders','clusters','roads','sidewalks','crosswalks','vehicleRoutes','waterRoutes','airRoutes','landingPads','roadblocks','robots','animals','vehicles'])z[k]=[];
    try{root.setupReserved?.(z);root.prepareAccess?.(z);root.buildFloor(z,geo);}catch(e){err(e);}
    geo.plane(0,-.02,0,z.w-.6,z.h-.6,[.2,.22,.26]);
    // Rendu de secours (moteur de salle indisponible) : les volumes qui arrêtent, en blocs simples.
    sc.solids.forEach((s,i)=>{z.colliders.push(root.aabb(s.x,s.z,s.w,s.d,s.tag||'prop'));geo.box(s.x,.02,s.z,s.w,s.h,s.d,i%4?[.32,.35,.4]:a);});
    for(const p of sc.points)geo.box(p.x,.02,p.z,.5,.04,.5,a.map(v=>v*1.6));
    try{root.finishAccess?.(z);}catch(e){err(e);}
    fillPoints(z,d,sc);z.spawn={...sc.spawn};z.static=geo.v;z.spaces79Built=true;return z;}
  function refreshPoints(){const z=soma()?.zone,d=own(z);if(d&&z.static)fillPoints(z,d,scene(d.id));}
  let installed=false;
  function install(){
    if(installed)return;register();
    wrap('buildZone',base=>function(z,...r){return own(z)?build(z):base.call(this,z,...r);});
    wrap('objectDialogue',base=>function(o,...r){if(o?.spaces79Door){doorTalk(o.spaces79Door);return;}if(o?.type==='spaces79'){const d=own(soma()?.zone);try{if(d)use(d,o.spaces79Point);}catch(e){err(e);}return;}return base.call(this,o,...r);});
    wrap('npcDialogue',base=>function(n,...r){if(n?.spaces79Post){doorTalk(n.spaces79Post);return true;}if(n?.spaces79Actor){const d=own(soma()?.zone);try{if(d)use(d,n.spaces79Actor,n);}catch(e){err(e);}return true;}return base.call(this,n,...r);});
    installed=true;
  }
  function use(d,key,actor){
    if(key==='exit')return exitTalk(d);
    const g=GROUPS.get(d.group);return g.use(d,key,actor);}
  function exitTalk(d){const g=GROUPS.get(d.group);if(g.exit)return g.exit(d);return talk(T.exit,[T.exitAsk],[choice(T.leave,()=>leave()),{label:T.stay}],d.name,d.kicker||'');}
  /* ---- portes de la ville ---- */
  const spots=new Map();
  function syncDoors(){
    const z=soma()?.zone,P=places()?.kit;if(!z?.interactables||!z.static||!P||!P.isRealZone(z))return;const cell=z.v52CellId;
    const want=DOORS.filter(d=>d.cell===cell&&(!d.if||d.if()));if(!want.length&&!spots.has(z.id))return;
    let c=spots.get(z.id);if(!c||c.static!==z.static){c={static:z.static,at:new Map()};spots.set(z.id,c);}
    const others=z.interactables.filter(o=>!o.spaces79Door).map(o=>({x:o.x,z:o.z}));
    for(const d of want){
      let p=c.at.get(d.key);
      if(!p){const st=d.landmark&&z.interactables.find(o=>o.type==='v79Landmark'&&o.landmarkId===d.landmark),taken=[...others,...c.at.values()],E=P.facadeEntries(z),near=[...(st?[st]:[]),...E.map((e,i)=>E[(hash(d.key)+i)%E.length])];
        search:for(const [ring,seam] of [[P.ring,true],[P.ringWide,true],[P.ring,false]])for(const e of near){p=P.freeNear(z,e.x,e.z,'space:'+d.key,taken,ring,seam);if(p)break search;}
        if(!p&&z.spawn)p=P.freeNear(z,z.spawn.x,z.spawn.z,'space:'+d.key,taken,P.ringWide,true);if(!p)continue;c.at.set(d.key,p);}
      const id='spaces79-door-'+d.key,old=z.interactables.find(o=>o.id===id),o={id,type:'spaces79Door',spaces79Door:d.key,x:p.x,z:p.z,label:d.post?d.label:T.door(d.label||SPACES.get(d.space).name)};
      if(d.who){if(z.actors&&!z.actors.some(a=>a.id===id)){const h=hash(d.key);z.actors.push({id,spaces79Post:d.key,name:d.who.name,role:d.who.role,x:p.x,z:p.z,homeX:p.x,homeZ:p.z,targetX:p.x,targetZ:p.z,vx:0,vz:0,heading:h%6,personality:'named',skin:h%6,coat:[[.5,.3,.34],[.24,.42,.46],[.5,.42,.24],[.34,.34,.5]][h%4],adult:true,panic:0,phase:0,nightAnchored:true});}continue;}
      if(old)Object.assign(old,o);else z.interactables.push(o);}
    if(z.actors?.some(a=>a.spaces79Post&&!want.some(d=>d.key===a.spaces79Post)))z.actors=z.actors.filter(a=>!a.spaces79Post||want.some(d=>d.key===a.spaces79Post));
    if(z.interactables.some(o=>o.spaces79Door&&!want.some(d=>d.key===o.spaces79Door)))z.interactables=z.interactables.filter(o=>!o.spaces79Door||want.some(d=>d.key===o.spaces79Door));
  }
  const spot=key=>{const z=soma()?.zone;return z&&spots.get(z.id)?.at.get(key)||null;};
  function doorTalk(key){const q=DOORS.find(d=>d.key===key),d=q&&SPACES.get(q.space);if(q?.post)return q.use(q);if(!d)return false;const g=GROUPS.get(d.group);if(g.door)return g.door(d,q);
    return talk(d.name,[d.text||'',T.fiction].filter(Boolean),[choice(T.enter,()=>enter(d.id)),{label:T.outside}],d.kicker||'','',d.art?[{img:d.art,alt:d.name}]:undefined);}
  /* ---- entrer, passer d'un lieu à l'autre, sortir ---- */
  function enter(id,{spawn=null,back=null}={}){
    const s=soma(),st=S(),d=SPACES.get(id),z=s?.zone;if(!d||!z||busy)return {ok:false,reason:T.dead};
    if(!(st.health>0)||st.recovery?.pending)return {ok:false,reason:T.dead};if(st.driving){say(T.driving);return {ok:false,reason:T.driving};}
    const g=GROUPS.get(d.group),why=g.refuse?.(d);if(why){say(why,4);return {ok:false,reason:why};}
    const from=own(z),r=rec();if(!from){const P=places()?.kit,c=s.camera;if(back)r.inside={id,...back};else if(P?.isRealZone(z))r.inside={id,cell:z.v52CellId,x:c.x,z:c.z,yaw:c.yaw};else r.inside={id,cell:d.cell||'V52-MC-14',...normPose({x:0,z:0,yaw:0}),virtual:1};}else if(r.inside)r.inside.id=id;
    busy=true;try{const t=s.world.zones[zoneIdOf(id)]||(s.world.zones[zoneIdOf(id)]=freshZone(d));if(from&&from!==d)GROUPS.get(from.group).left?.(from,id);
      kept.delete(id);t.spaces79Built=false;t.v51Built=false;build(t);const ok=s.enterZone(t.id,null,spawn||undefined);if(ok){write(r);persist();try{root.closeModals?.();}catch{}g.entered?.(d,from);}return {ok:!!ok,zone:t.id};}finally{busy=false;}}
  async function leave(){
    const s=soma(),d=own(s?.zone);if(!d||busy)return {ok:false};const r=rec(),q=r.inside,P=places()?.kit,cell=q?.cell||d.cell||'V52-MC-14',pose=q&&(q.x||q.z)?{x:q.x,z:q.z,yaw:q.yaw+Math.PI}:null;
    busy=true;try{let real=P.realZoneOf(cell),ok=false;if(real)ok=s.enterZone(real.id,null,pose||real.spawn);else ok=!!(await root.__SOMA_V54__?.enter?.(cell));
      if(ok){if(pose)P.placeCamera(s.zone,pose);r.inside=null;write(r);persist();try{root.closeModals?.();}catch{}GROUPS.get(d.group).left?.(d,null);}return {ok:!!ok,cell,pose};}catch(e){err(e);return {ok:false,reason:String(e?.message||e)};}finally{busy=false;}}
  /* Partie rechargée à l'intérieur : la zone est rebâtie par ce module, jamais par la coque native. */
  function heal(){const z=soma()?.zone,d=own(z);if(!d||busy||(z.static&&z.spaces79Built))return;if(!z.static&&!z.v51Built)return;busy=true;try{z.v51Built=false;build(z);soma().enterZone(z.id);GROUPS.get(d.group).entered?.(d,d);}catch(e){err(e);}finally{busy=false;}}
  const route=(cell,label)=>{const ok=!!places()?.route?.(cell,label);say(ok?T.route(label):T.noRoute);return ok;};

  /* ---- carnet ---- */
  const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let tab=null;
  const CSS=`#spaces79 .panel{max-width:1040px}#spaces79 nav{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 14px}#spaces79 nav button[aria-selected=true]{background:#59d9d2;color:#04121a;border-color:#59d9d2}
#spaces79-body{max-height:min(62vh,640px);overflow:auto;padding-right:6px}#spaces79-body h3{margin:16px 0 6px;color:#f2ead7;font-size:1.05rem}#spaces79-body p{color:#b9ccd0;line-height:1.5;margin:4px 0}#spaces79-body .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(258px,1fr));gap:10px}
#spaces79-body article{border:1px solid #2b4650;background:#0b1a22cc;padding:11px 13px;display:flex;flex-direction:column;gap:5px}#spaces79-body article.ok{border-color:#59d9d2}#spaces79-body article.off{opacity:.62}#spaces79-body article b{color:#fff}#spaces79-body small{color:#8fb0b3}#spaces79-body article .r{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto;padding-top:6px}
#spaces79-body .bar{height:6px;background:#ffffff18}#spaces79-body .bar i{display:block;height:100%;background:linear-gradient(90deg,#59d9d2,#df5ca4)}#spaces79-body button:disabled{opacity:.45}`;
  function ui(){
    const acts=document.querySelector('#pause .actions');if(!acts||!PANELS.length)return;
    if(!document.getElementById('spaces79')){const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);const m=document.createElement('section');m.id='spaces79';m.className='modal';m.setAttribute('role','dialog');m.setAttribute('aria-label',T.book);
      m.innerHTML=`<div class="panel"><h2>${T.book}</h2><p>${T.bookLead}</p><nav role="tablist"></nav><div id="spaces79-body"></div><div class="actions"><button type="button" data-sp-close>${T.close}</button></div></div>`;document.body.appendChild(m);
      m.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if('spClose' in b.dataset){root.closeModals?.();return;}if(b.dataset.spTab){tab=b.dataset.spTab;render();return;}if(b.dataset.spRoute){route(b.dataset.spRoute,b.dataset.spLabel||'');return;}
        const p=PANELS.find(q=>q.id===tab);if(p&&b.dataset.do){try{const r=p.on?.(b.dataset.do,b.dataset.arg||'');if(r!=='close')render();}catch(x){err(x);}}});}
    if(!document.getElementById('spaces79-open')){const b=document.createElement('button');b.id='spaces79-open';b.type='button';b.textContent=T.book;b.onclick=()=>open();acts.appendChild(b);}
  }
  function render(){const m=document.getElementById('spaces79');if(!m)return;const list=PANELS.filter(p=>!p.if||p.if());if(!list.some(p=>p.id===tab))tab=list[0]?.id;m.querySelector('nav').innerHTML=list.map(p=>`<button type="button" role="tab" aria-selected="${p.id===tab}" data-sp-tab="${p.id}">${esc(p.label)}</button>`).join('');
    const b=document.getElementById('spaces79-body'),y=b.dataset.tab===tab?b.scrollTop:0;b.dataset.tab=tab;try{b.innerHTML=list.find(p=>p.id===tab)?.render()||'';}catch(e){err(e);b.textContent=String(e?.message||e);}b.scrollTop=y;}
  function open(id){ui();if(id)tab=id;root.openModal?.('spaces79');render();return true;}
  const button=(label,act,arg='',off=false)=>`<button type="button" data-do="${esc(act)}" data-arg="${esc(arg)}"${off?' disabled':''}>${esc(label)}</button>`;
  const routeButton=(cell,label)=>`<button type="button" data-sp-route="${esc(cell)}" data-sp-label="${esc(label)}">${T.trace}</button>`;
  const card=(title,lines,acts='',cls='')=>`<article class="${cls}"><b>${esc(title)}</b>${[].concat(lines).filter(Boolean).map(l=>`<small>${esc(l)}</small>`).join('')}${acts?`<div class="r">${acts}</div>`:''}</article>`;

  /* ---- boucle ---- */
  let lastT=0;
  function frame(){requestAnimationFrame(frame);const now=performance.now()/1000,dt=Math.min(.1,now-lastT);lastT=now;const z=soma()?.zone,d=own(z);if(!d||G('paused')===true||document.hidden||root.__SOMA_VENUE79__?.opening?.())return;try{GROUPS.get(d.group).frame?.(d,{dt,now,camera:soma().camera,zone:z});}catch(e){err(e);}}
  function tick(){install();heal();syncDoors();ui();DAILY.forEach((f,i)=>{try{as(i,f);}catch(e){err(e);}});}
  Object.assign(API,{spot,wrap,add:d=>{add(d);register();return d;},enter,leave,route,talk,choice,say,persist,err,esc,button,routeButton,card,open,render,refreshPoints,own,G,soma,S,later,every:f=>DAILY.push(f),
    current:()=>own(soma()?.zone),day:()=>{const d=S()?.city?.day;return finite(d)&&d>=1?Math.floor(d):1;},hour:()=>Number(S()?.time)||0,
    /* Domaine d'un groupe dans les drapeaux de la sauvegarde existante. */
    store:(flag,norm)=>({get:()=>norm(S()?.flags?.[flag]),set(r){const s=S();if(!s)return;s.flags??={};s.flags[flag]=norm(r);}}),
    pay:n=>{const s=S();if(!s||!(s.credits>=n))return false;s.credits-=n;return true;},gain:(cr,xp,why)=>{const s=S();if(!s)return;s.credits=(Number(s.credits)||0)+(cr||0);if(xp)try{G('v27GrantXP')?.(xp,why);}catch(e){err(e);}},
    status:()=>({spaces:SPACES.size,doors:DOORS.length,inside:own(soma()?.zone)?.id||null,record:rec(),errors:errors.slice()})});
  try{install();}catch(e){err(e);} // avant la restauration de la sauvegarde, comme les autres intérieurs
  setInterval(()=>{try{tick();}catch(e){err(e);}},400);requestAnimationFrame(frame);
})(typeof window!=='undefined'?window:globalThis);
