// Temporary neighbourhood errands. Nothing is added to the save, GPS, actors or zone arrays.
const v78Civic=(()=>{
  const cases=[
    {name:'Appareil argentique',color:[.11,.28,.29],icon:'M5 14h8l3-5h13l3 5h11v24H5z M24 18a8 8 0 1 0 0 16 8 8 0 1 0 0-16 M10 19h4 M35 19h4',
      call:'Une photographe a oublié son appareil en pliant son stand. La pellicule contient les derniers portraits du quartier.',
      clue:'Une sardine brodée sur la sangle et le numéro 36 gravé sous le boîtier.',
      claims:[['Milo','Une sangle noire et le numéro 36.'],['Nora','Une sardine sur la sangle. Mon père avait gravé le 36 dessous.'],['Inès','Une sardine sur le bouchon rouge de l’objectif.']],
      owner:1,reply:'Nora a récupéré ses portraits. « On les projette sur le mur de la traverse ce soir. Passez nous voir ! »'},
    {name:'Mallette de régie',color:[.48,.23,.11],icon:'M5 15h38v24H5z M16 15V9h16v6 M5 25h14m10 0h14 M19 22h10v7H19z',
      call:'Le collectif de radio cherche sa mallette de câbles. L’émission des minots commence dans une heure.',
      clue:'Deux loquets dépareillés, une étiquette orange portant les initiales R.L.',
      claims:[['Lila','Mes initiales L.R. sur une étiquette orange.'],['Sam','Les deux loquets sont bleus et le nom de la radio est peint dessus.'],['Rami','Loquet gauche en laiton, droit en acier. J’ai écrit R.L. sur du ruban orange.']],
      owner:2,reply:'Rami a rebranché la console. « Les enfants vous dédient le premier morceau depuis le studio. »'},
    {name:'Carnet de bord',color:[.15,.25,.48],icon:'M10 7h29v34H10z M16 7v34 M6 14h7 M6 24h7 M6 34h7 M22 16h11 M22 22h8',
      call:'Un carnet de collecte a glissé d’une sacoche de vélo. Les adresses de la tournée solidaire sont à l’intérieur.',
      clue:'Une couverture bleu nuit et un ticket du ferry plié en bateau.',
      claims:[['Salomé','Mon carnet bleu, avec un petit bateau en papier fait avec un ticket du ferry.'],['Jo','Un cahier bleu avec une carte des îles collée au dos.'],['Lou','Une couverture verte et un ancien ticket de cinéma.']],
      owner:0,reply:'Salomé a repris sa tournée. « Merci, les paniers du soir arriveront avant la pluie. »'}
  ];
  let owner,job=null,done=0,notice='',panel;
  function sync(){
    if(owner!==state){owner=state;job=null;done=0;notice='';}
    if(job&&(job.zone!==zone||!v74PlayerReady())){
      job=null;notice='Le bureau a repris le dossier. Vous pouvez le rouvrir ici à pied.';
    }
    return job;
  }
  function target(){
    const active=sync();
    return active&&(active.carry?active.desk:active.item);
  }
  function point(x,z,label){return {type:'v45CivicPoint',x,z,label};}
  function ground(x,z){
    const relief=window.__SOMA_TERRAIN56__;
    return relief?.activeFor(zone)?relief.ground(zone,x,z):0;
  }
  // A short out-and-back on the same free corridor. Scan on acceptance only.
  function plan(){
    const {x,z,yaw}=camera;
    if(![x,z,yaw].every(Number.isFinite)||!zone)return null;
    const start=ground(x,z);
    if(!Number.isFinite(start))return null;
    for(const length of [14+done*3,10,7]){
      for(let n=0;n<16;n++){
        const a=yaw+(n%2?1:-1)*Math.ceil(n/2)*Math.PI/8,dx=Math.sin(a),dz=Math.cos(a);
        let clear=true,last=start;
        for(let i=1;i<=length*3;i++){
          const X=x+dx*i/3,Z=z+dz*i/3,h=ground(X,Z);
          if(!Number.isFinite(h)||Math.abs(h-last)>.28||blocked(zone,X,Z,.43)){
            clear=false;break;
          }
          last=h;
        }
        if(!clear)continue;
        const item=point(x+length*dx,z+length*dz,'Ramasser · '+cases[done].name);
        if((zone.portals||[]).some(o=>v45Dist(item,o)<4)||
          (zone.interactables||[]).some(o=>v45Dist(item,o)<2)||
          (zone.vehicles||[]).some(o=>!o.hidden&&v45Dist(item,o)<3))continue;
        return {zone,carry:false,item,desk:point(x,z,'Borne mobile · Objets trouvés')};
      }
    }
    return null;
  }
  function near(o){
    return o&&o===target()&&!state.driving&&v74PlayerReady()&&v45Dist(camera,o)<=2.6&&interactionVisible(o);
  }
  function interact(o){
    if(paused||!near(o))return false;
    if(job.carry)return open();
    job.carry=true;
    notice=cases[done].clue;
    announce('Objet récupéré · Retour à la borne ambre au point de départ. Appuyez sur E.',4);
    return true;
  }
  function hint(){
    const o=target();
    if(!o||!V45.settings.routePlanner||V45.route?.targetZone||state.driving)return '';
    return '<small>OBJETS TROUVÉS · À PIED</small><b>'+v78Bearing45(o)+'</b><span>'+
      (near(o)?'E · ':job.carry?'Ambre · ':'Turquoise · ')+o.label+'</span>';
  }
  function draw(g){
    const o=target();
    if(!o||v45Dist(camera,o)>65)return;
    const {x,z}=o,y=ground(x,z);
    if(!Number.isFinite(y))return;
    const ink=[.035,.075,.115],light=job.carry?[1,.57,.14]:[.19,.98,.8],paint=cases[done].color;
    const box=(dx,h,dz,w,t,d,c)=>g.box(x+dx,y+h-t/2,z+dz,w,t,d,c);
    // Open corner marks keep the parcel visible from either end of the street.
    for(const i of [-1,1])for(const j of [-1,1]){
      box(.36*i,.055,.45*j,.21,.035,.033,light);
      box(.45*i,.055,.36*j,.033,.035,.21,light);
    }
    if(job.carry){
      box(0,.55,0,.44,1.1,.35,ink);box(0,.95,0,.47,.09,.38,light);
      box(0,1.22,0,.55,.32,.16,ink);box(0,1.22,0,.4,.14,.17,light);
    }else if(done===0){
      box(0,.21,0,.53,.31,.24,paint);box(0,.2,0,.26,.24,.38,ink);
      box(0,.2,0,.16,.14,.4,light);box(.14,.39,0,.12,.06,.09,ink);
    }else if(done===1){
      box(0,.23,0,.63,.4,.24,paint);box(0,.48,0,.23,.09,.05,ink);
      for(const i of [-1,1])box(.21*i,.3,0,.06,.16,.26,light);
    }else{
      box(0,.11,0,.49,.12,.33,paint);box(0,.11,0,.5,.069,.32,[.88,.82,.69]);
      box(-.14,.11,0,.06,.14,.35,light);
    }
    for(const i of [-1,1]){
      box(.17*i,1.91,0,.045,.45,.045,light);box(0,1.91,.17*i,.045,.45,.045,light);
    }
    box(0,1.69,0,.18,.18,.18,light);
  }
  function install(){
    const baseNearest=nearest,baseDialogue=objectDialogue,baseGeo=dynamicGeo;
    nearest=function(){
      const n=baseNearest(),o=target();
      if(!near(o)||n&&(!n.ref||v45Dist(camera,n.ref)<=v45Dist(camera,o)))return n;
      return {kind:'object',ref:o,label:o.label};
    };
    objectDialogue=function(o){return o?.type==='v45CivicPoint'?interact(o):baseDialogue(o);};
    dynamicGeo=function(){const g=baseGeo();draw(g);return g;};
    panel=document.createElement('section');
    panel.id='v78Civic';panel.className='modal';
    panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','v78-civic-title');
    document.body.appendChild(panel);
    const style=document.createElement('style');
    style.textContent=styles;document.head.appendChild(style);
  }
  function open(){
    if(!panel||!zone)return false;
    openModal(panel.id);render();return true;
  }
  function guide(root){
    if(root.querySelector('[data-civic-guide]'))return;
    const b=document.createElement('button');b.type='button';b.className='v34-btn';
    b.dataset.civicGuide='';b.textContent='Police municipale · Objets trouvés';b.onclick=open;
    root.prepend(b);
  }
  function button(action,text,primary=false){
    return '<button type="button" data-civic="'+action+'" class="'+(primary?'primary':'')+'">'+text+'</button>';
  }
  function render(){
    const o=target(),task=cases[done],ready=task&&near(o);
    const desc=!task?'Les trois personnes ont retrouvé leurs affaires. Merci pour votre tournée.':
      !o?task.call:!job.carry?'Rejoignez la balise turquoise. Appuyez sur E près de l’objet.':
      ready?'Comparez les déclarations avec les détails relevés sur l’objet.':'Retournez au point de départ. Appuyez sur E près de la borne ambre.';
    let controls='';
    if(task){
      if(!state.driving&&v74PlayerReady()){
        if(!o)controls=button('take','Prendre le dossier',true);
        else if(ready&&job.carry)controls=task.claims.map(([name,text],i)=>button('claim'+i,'<strong>'+name+'</strong> « '+text+' »')).join('');
        else if(ready)controls=button('collect','Ramasser l’objet',true);
        else controls=button('close','Reprendre la tournée',true);
      }else controls='<p>Revenez à pied pour poursuivre la tournée.</p>';
      if(o)controls+=button('stop','Rendre le dossier au bureau');
    }
    panel.innerHTML=`<div class="panel civic-sheet"><header><span>POLICE MUNICIPALE · MASSILIA</span>${button('close','Fermer · Échap')}</header>
      <div class="civic-top"><div><small>SERVICE DE PROXIMITÉ</small><h2 id="v78-civic-title">Objets trouvés</h2></div>
      <div class="civic-progress"><b>${done} / 3</b> restitutions<br>Session en cours</div></div>
      <ol>${cases.map((c,i)=>`<li class="${done>i?'done':done===i?'current':''}"><svg aria-hidden="true" viewBox="0 0 48 48"><path d="${c.icon}"/></svg><div><small>${done>i?'RESTITUÉ':done===i?'DOSSIER OUVERT':'À SUIVRE'}</small><b>${c.name}</b></div></li>`).join('')}</ol>
      <section class="civic-record"><small>${!task?'TOURNÉE TERMINÉE':!o?'APPEL DU BUREAU':job.carry?'02 / RETOUR À LA BORNE':'01 / COLLECTE'}</small>
      <h3>${task?.name||'Service accompli'}</h3><p>${desc}</p>
      ${o?'<b class="civic-location">'+v78Bearing45(o)+' · '+v78GPSText45(zone.title||zone.id)+'</b>':''}
      ${job?.carry?'<p><strong>Indice</strong> · '+task.clue+'</p>':''}
      <div role="status">${notice&&notice!==task?.clue?notice:''}</div>
      <div class="civic-controls">${controls}</div></section>
      <footer>Trajet local à pied · Changer de secteur rend le dossier actif au bureau. Les restitutions restent acquises pour cette session.</footer>
      </div>`;
    const token=job,index=done,session=owner;
    for(const b of panel.querySelectorAll('[data-civic]'))b.onclick=()=>{
      sync();
      if(!panel.classList.contains('open')||!panel.contains(b)||!paused)return;
      const action=b.dataset.civic;
      if(action==='close'){closeModals();return;}
      if(index!==done||token!==job||session!==owner||!task){render();return;}
      if(action==='stop'){job=null;notice='Dossier rendu au bureau. La tournée peut reprendre ici.';}
      else if(!state.driving&&v74PlayerReady()){
        if(action==='take'&&!job){
          job=plan();
          if(job){notice='';closeModals();announce('Objets trouvés · Balise turquoise à pied. E pour ramasser.',4);return;}
          notice='Passage trop étroit. Rejoignez un espace dégagé à pied puis réessayez.';
        }else if(action==='collect'&&job&&!job.carry&&near(o)){
          closeModals();interact(o);return;
        }else if(job?.carry&&near(o)&&/^claim[0-2]$/.test(action)){
          if(action==='claim'+task.owner){notice=task.reply;done++;job=null;}
          else notice='Le bureau conserve l’objet. Un détail de cette déclaration ne correspond pas.';
        }
      }
      render();
    };
    (panel.querySelector('.civic-controls button')||panel.querySelector('button'))?.focus();
  }
  const styles=`
  #v78Civic {background:rgba(3,10,16,.83);color:#f8f2e7;z-index:1450}
  #v78Civic .civic-sheet{box-sizing:border-box;width:min(840px,95vw);max-width:95vw;max-height:92vh;overflow:auto;padding:clamp(14px,3vw,32px);background:linear-gradient(123deg,#0c242c,#08121b 54%);border:1px solid #356166;clip-path:polygon(0 0,calc(100% - 20px) 0,100% 20px,100% 100%,20px 100%,0 calc(100% - 20px));color:#f8f2e7;font:15px/1.45 system-ui,sans-serif}
  #v78Civic header,#v78Civic .civic-top{display:flex;align-items:center;justify-content:space-between;gap:12px}
  #v78Civic header{padding:0 0 12px;border-bottom:1px solid #2e4a53}
  #v78Civic header span,#v78Civic small,#v78Civic .civic-location{font:700 11px/1.4 ui-monospace,monospace;letter-spacing:.09em;color:#63f4d0}
  #v78Civic .civic-top{margin:19px 0}
  #v78Civic h2,#v78Civic h3{font:800 clamp(26px,4vw,44px)/1.03 "Arial Narrow","Liberation Sans Narrow",sans-serif;color:#f8f2e7;letter-spacing:-.02em;margin:4px 0;text-transform:uppercase}
  #v78Civic h3{font-size:clamp(20px,3vw,28px)}
  #v78Civic .civic-progress{text-align:right;color:#b3cacf;font:12px/1.4 ui-monospace,monospace}
  #v78Civic .civic-progress b{color:#63f4d0;font-size:20px}
  #v78Civic ol{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:0;margin:0;list-style:none}
  #v78Civic li{display:flex;align-items:center;gap:10px;background:#0d1d28;border-top:2px solid #39515a;padding:12px;color:#9eb7be;font-size:14px}
  #v78Civic li small{display:block;font-size:10px;color:inherit}
  #v78Civic li.current{color:#ffb35a;border-color:currentColor;background:#28211e}
  #v78Civic li.done{color:#63f4d0;border-color:currentColor}
  #v78Civic svg{width:38px;height:38px;fill:none;stroke:currentColor;stroke-width:2.2;flex-shrink:0}
  #v78Civic .civic-record{padding:20px 0 14px}
  #v78Civic p{max-width:76ch;color:#dce9e7;margin:8px 0;font-size:15px;line-height:1.5}
  #v78Civic [role=status]:not(:empty){margin:10px 0;padding:8px 12px;border-left:2px solid #ffb35a;background:#281f19;color:#ffe6c1}
  #v78Civic .civic-controls{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
  #v78Civic button,[data-civic-guide]{cursor:pointer;background:#102530;color:#ecf5f0;border:1px solid #47666c;font:700 13px/1.4 system-ui,sans-serif;padding:10px 14px;min-height:42px;white-space:normal;letter-spacing:normal;text-transform:none}
  #v78Civic [data-civic^=claim]{width:100%;text-align:left;font-weight:400}
  #v78Civic [data-civic^=claim] strong{color:#63f4d0;margin-right:7px}
  #v78Civic button.primary{background:#63f4d0;border-color:#63f4d0;color:#08121b}
  #v78Civic button:hover,#v78Civic button:focus-visible,[data-civic-guide]:focus-visible{outline:2px solid #ffb35a;outline-offset:1px}
  #v78Civic footer{display:block;border-top:1px solid #2e4a53;color:#a4bcc3;padding-top:12px;font-size:12px}
  [data-civic-guide]{margin:0 0 12px;color:#63f4d0}
  @media(max-width:610px){
    #v78Civic ol{grid-template-columns:1fr;gap:4px}
    #v78Civic li{padding:6px;font-size:13px}
    #v78Civic li div{display:flex;align-items:center;gap:8px}
    #v78Civic svg{width:24px;height:24px}
    #v78Civic .civic-top{margin:12px 0}
    #v78Civic .civic-record{padding-top:12px}
  }`;
  function snapshot(){
    const o=target();
    return {completed:done,total:cases.length,stage:!o?(done===cases.length?'done':'available'):job.carry?'return':'collect',
      objective:o?{zone:job.zone.id,x:o.x,z:o.z,label:o.label}:null,sessionOnly:true};
  }
  window.V78Civic=Object.freeze({open,guide,snapshot});
  return {install,hint};
})();
