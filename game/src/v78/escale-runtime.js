// Regional courier. Keep controls, timing, WebGL resources and records
// independent from the campaign, including while its atlas is open.
(function(root){
  if(!root.document)return;
  const meta=@ESCALE_META@,routes=@ESCALE_ROUTES@;
  const names=new Map(meta.anchors.map(a=>[a.code,a.name]));
  const kinds=['streetBike','coupe','foot'],labels=['Cigale RR','Coupé','À pied'];
  const elements=new Map();
  const $=key=>elements.get(key);
  const held=new Set(),touch=new Map();
  const motion=root.matchMedia?.('(prefers-reduced-motion: reduce)');
  const still=()=>!!motion?.matches;
  const limit=(v,min,max)=>Math.max(min,Math.min(v,max));
  let dialog,world,canvas,render,drive,delivery,code,controller,frame,last,stats,paused;
  let drag,offset=0,tilt=0,holdUntil=0,flashUntil=0,lastRadar=0,toast='',rideKind;
  let audio,street,lastSignal=-Infinity,heard=0,clean=true,announced=false,marker=null;
  let patrol,upcoming,preview,previewRoute,previewWalk=false,hazard=null,lastWarning=-Infinity;
  let relief=null,profile=null,terrain=null;
  let survey=null,legs,siteName,voices,quoteUntil=0;
  const placeName=r=>r.places.find(p=>p[3]===r.survey.node)[0];
  const returning=m=>m.phase==='back'||m.phase==='report'||m.phase==='done';
  const phaseInfo={
    green:['Vert','#78f7d1'],amber:['Orange','#ffbe55'],red:['Rouge','#ff8080']
  };
  function inspectRelief(){
    if(!relief)return;
    const at=Number($('seek').value),n=relief.ground(at);
    const text=Math.round(at)+' m depuis A  ·  '+(n===null?'Aucune mesure':Math.round(n)+' m NGF');
    $('measure').textContent=text;
    $('seek').setAttribute('aria-valuetext',text);
    relief.draw($('relief'),at);
  }
  function focusStation(zoom){
    const id=$('town').value,r=routes[id],active=zoom&&previewWalk;
    $('map').hidden=active;
    $('station').hidden=$('detail').hidden=!active;
    $('legend').hidden=active;
    $('zoom').hidden=!previewWalk;
    $('zoom').setAttribute('aria-pressed',String(active));
    $('zoom').textContent=active?'← Voir tout le trajet':'Agrandir la station S';
    if(active){
      const plan=drawEscaleStation($('station'),world,r,id===code?drive.state:null);
      const note='Station S à '+plan.gap.toFixed(2).replace('.',',')+' m du repère OSM';
      $('station').setAttribute('aria-label',placeName(r)+' · '+note);
      $('detail').textContent=note+' (losange). La position du lieu ne désigne pas nécessairement son entrée.'+
        (plan.playerVisible?' Flèche blanche · votre position.':'');
    }
  }
  function showMap(){
    const id=$('town').value,here=id===code,r=routes[id];
    const job=here?delivery.state:createEscaleDelivery(names.get(id),r.points).state;
    $('survey').setAttribute('aria-pressed',String(previewWalk));
    $('courier').setAttribute('aria-pressed',String(!previewWalk));
    previewRoute=previewWalk?{...r,surveyMode:true,points:r.survey.points}:r;
    preview=previewWalk?null:here?drive.lights:createEscaleLights(world,r);
    if(previewWalk){
      const {total}=createEscaleSurvey(world,r.survey).state;
      $('caption').textContent=placeName(r);
      $('span').textContent=Math.round(total)+' m aller-retour　/　À pied';
      $('mission').textContent='Depuis B, suivez le ruban rose. Faites le relevé à la station S puis rapportez-le à B.';
      $('legend').textContent='B　Dépôt　　S　Station à '+r.survey.gap.toFixed(2).replace('.',',')+' m du lieu　　○　Position';
      const best=records[id+'-survey'];
      $('best').textContent=best?'Relevé en '+best.toFixed(1)+' s':'Balise à relever';
    }else{
      const n=preview.stops.length;
      $('caption').textContent=r.name;
      $('span').textContent=Math.round(job.total)+' m　/　'+(r.oneway?'Sens unique':'Parcours balisé');
      $('mission').textContent=job.brief;
      $('legend').textContent='A　Départ　　B　Remise　　○　Position'+
        (n?'　　┃ '+n+(n===1?' feu sur le trajet':' feux sur le trajet'):'');
      const best=[...kinds,'mixed'].map(k=>records[id+'-'+k]).filter(Boolean);
      $('best').textContent=best.length?'Record '+Math.min(...best).toFixed(1)+' s'+
        (records[id+'-clean']?'　·　Sans accroc':''):'Contrat à livrer';
      if(records[id+'-voices'])$('best').textContent+=' · Radio libre';
    }
    const sent=!!records[id+'-voices']&&!previewWalk;
    $('archive').open=false;
    $('archive').hidden=!sent;
    const tape=sent?escaleTranscript(r.way):null;
    $('first').textContent=tape?'01　'+tape[0]:'';
    $('second').textContent=tape?'02　'+tape[1]:'';
    $('profile').hidden=previewWalk;
    relief=null;
    if(!previewWalk){
      relief=here?profile:createEscaleProfile(r);
      const seek=$('seek');
      seek.max=String(relief.end);
      seek.value=String(here?profile.locate(drive.state)?.at||0:0);
      inspectRelief();
    }
    $('map').setAttribute('aria-label','Aperçu de '+$('caption').textContent+' à '+names.get(id));
    drawEscaleChart($('map'),world,previewRoute,here?drive.state:null,here?marker:null,preview);
    focusStation(!$('station').hidden);
    const picker=$('place');
    picker.replaceChildren(new Option('Aucun repère personnel',''));
    const [x,z]=here?[drive.state.x,drive.state.z]:previewRoute.points[0];
    const byRange=r.places.map(([name,u,v,node,status])=>({name,node,status,d:Math.round(Math.hypot(u-x,v-z))}));
    byRange.sort((a,b)=>a.d-b.d||String(a.node).localeCompare(String(b.node),'fr',{numeric:true}));
    for(const {name,node,d,status} of byRange){
      const origin=status?' · IGN, nom '+status.toLowerCase():'';
      picker.add(new Option(name+' · '+d+' m'+origin,String(node)));
    }
    $('landmarkTitle').textContent=here?'Repère · distance à vol d’oiseau':'Repère · distance à vol d’oiseau depuis '+(previewWalk?'B':'A');
    picker.value=here&&marker?String(marker[3]):'';
    $('landmarks').hidden=!r.places.length;
    $('depart').textContent=here&&previewWalk===!!survey?'Repartir du début':
      previewWalk?'Partir à pied depuis B':'Lancer la livraison';
  }
  function mark(){
    marker=routes[code].places.find(p=>String(p[3])===$('place').value)||null;
    lastRadar=0;
  }
  const records={};
  const store='massilia.escale78.scores.v1';
  function remember(){
    const t=delivery.state.elapsed,key=code+'-'+rideKind;
    records[key]=Math.min(records[key]||Infinity,t);
    if(clean)records[code+'-clean']=Math.min(records[code+'-clean']||Infinity,t);
    save();
  }
  function save(){
    try{localStorage.setItem(store,JSON.stringify(records));}catch{}
    options();
  }
  function options(){
    const choice=$('town');
    let complete=0,polished=0,mapped=0,transmitted=0;
    for(const option of choice.options){
      const done=records[option.value+'-mixed']||kinds.some(k=>records[option.value+'-'+k]);
      const walked=records[option.value+'-survey'];
      if(walked)mapped++;
      if(records[option.value+'-voices'])transmitted++;
      option.textContent=(done?'✓　':'')+(walked?'◇　':'')+names.get(option.value);
      if(done)complete++;
      if(records[option.value+'-clean'])polished++;
    }
    $('count').textContent='✓ '+complete+'/'+names.size+' livrées · '+polished+' sans accroc · ◇ '+mapped+'/'+names.size+' balises · '+transmitted+(transmitted>1?' radios':' radio');
  }

  function install(){
    const style=document.createElement('style');
    style.textContent=`
body #boot #escale-open78{position:absolute;z-index:5;right:calc(var(--edge,6%) + 180px);top:clamp(10px,2.4vh,36px);
 display:inline-flex;align-items:center;justify-content:center;gap:10px;margin:0;padding:0 18px;min-height:46px;color:#0a1a1e!important;
 background:#74f6d5!important;clip-path:none;box-shadow:none;border:0;border-radius:0;font:700 15px Arial;
 letter-spacing:.055em;text-shadow:none;text-transform:uppercase;cursor:pointer;transform:none}
body #boot #escale-open78:is(:hover,:focus-visible){background:#ffc173!important}
@media(max-width:780px),(max-aspect-ratio:1/1){
 body #boot #escale-open78{min-height:40px;padding:0 12px;top:12px;right:calc(var(--edge,6%) + 148px);font-size:12px}}
@media(max-width:680px){
 body #boot[data-harbour] .v34-edition{display:none!important}
 body #boot #escale-open78{left:var(--edge,6%);right:auto}}
#escale78::backdrop{background:#030d16}
body #escale78{position:fixed;inset:0;box-sizing:border-box;overflow:hidden;padding:0;margin:0;
 width:100vw;height:100dvh;max-width:none;max-height:none;border:0;border-radius:0;background:#081822;
 color:#f7f8f2;text-align:left;font:500 15px/1.35 system-ui,sans-serif;letter-spacing:normal;
 text-transform:none;--ice:#73f9d6;--fire:#ffc46d;--pad:clamp(16px,3vw,52px);user-select:none}
#escale78 *{box-sizing:border-box}
#escale78 [hidden]{display:none!important}
#escale78 [data-es=scene],#escale78 .es-screen,#escale78 [data-es=menu]{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#escale78 .es-screen{pointer-events:none;background:linear-gradient(180deg,#031322a6,transparent 23%,transparent 66%,#020d18be)}
#escale78 button,#escale78 select{pointer-events:auto;background:#061924ea;cursor:pointer;border:1px solid #a1e5e661;
 color:#e8fafa;margin:0;min-height:40px;font:650 14px/1.15 system-ui;letter-spacing:normal;padding:10px 14px;
 text-transform:none;text-shadow:none;box-shadow:none;border-radius:3px;clip-path:none;width:auto;touch-action:none}
#escale78 .es-hot{color:#031720;background:var(--ice);border-color:transparent}
#escale78 button:is(:hover,:focus-visible),#escale78 button[aria-pressed=true]{color:#09192a;background:var(--fire)}
#escale78 :focus-visible{outline:2px solid white;outline-offset:3px}
#escale78 .es-job{position:absolute;top:var(--pad);left:var(--pad);width:min(390px,48vw);border-left:3px solid var(--ice);
 padding:12px 20px 14px;background:linear-gradient(100deg,#021624ef,#021624cc 78%,#02162444);text-shadow:1px 2px 6px #000}
#escale78 .es-lbl{font:700 12px/1.45 ui-monospace,monospace;text-transform:uppercase;color:var(--ice);letter-spacing:.115em}
#escale78 [data-es=title]{display:block;font:760 clamp(18px,2vw,29px)/1.07 system-ui;letter-spacing:-.03em;margin:4px 0}
#escale78 [data-es=story]{margin:10px 0 0;color:#d4e4e6;max-width:38ch;line-height:1.42}
#escale78 .es-bar{background:#54758175;height:3px;margin:9px 0 6px}
#escale78 [data-es=progress]{height:100%;background:var(--ice);transform-origin:left}
#escale78 [data-es=timer],#escale78 [data-es=client]{color:var(--fire);font-size:14px;font-variant-numeric:tabular-nums}
#escale78 .es-top{position:absolute;display:flex;gap:8px;top:var(--pad);right:var(--pad)}
#escale78 .es-nav{position:absolute;left:var(--pad);bottom:var(--pad);max-width:36vw;text-shadow:1px 1px 4px #071319}
#escale78 [data-es=radar]{width:clamp(132px,16vw,230px);display:block;border:1px solid #88ceb994;
 background:#031727e6;clip-path:polygon(0 0,92% 0,100% 11%,100% 100%,0 100%);margin-bottom:6px}
#escale78 .es-drive{position:absolute;right:var(--pad);bottom:var(--pad);text-align:right;text-shadow:1px 2px 8px #000}
#escale78 [data-es=speed]{font:italic 780 clamp(42px,5vw,82px)/1 system-ui;letter-spacing:-.06em}
#escale78 [data-es=speed] small{font:700 14px ui-monospace;color:var(--ice);letter-spacing:0}
#escale78 [data-es=warning]{margin-bottom:6px;color:#ffdfb1;background:#381725ed;
 border-right:3px solid #ff9778;font:700 clamp(11px,1.3vw,16px)/1.2 system-ui;padding:7px 10px}
#escale78 [data-es=light]{display:inline-flex;align-items:center;gap:8px;color:var(--lamp);
 background:#051724f5;border-bottom:2px solid currentColor;padding:7px 10px;margin-bottom:8px;
 font:700 14px/1.26 ui-monospace,monospace;font-variant-numeric:tabular-nums}
#escale78 [data-es=light]::before{content:'';width:10px;height:10px;border-radius:50%;background:currentColor;box-shadow:0 0 8px currentColor}
#escale78 [data-es=radio]{margin-top:8px;padding:8px 9px;border-left:3px solid var(--unit);color:#e3f3ff;
 background:#081734ed;font:650 13px/1.35 system-ui}
#escale78 [data-es=radio]::before{content:attr(data-unit);display:block;color:var(--unit);letter-spacing:.08em;
 font:700 11px/1.5 ui-monospace,monospace}
#escale78 [data-es=radio]::after{content:'';display:block;height:3px;margin-top:6px;
 background:linear-gradient(90deg,var(--unit) var(--check),#29466c var(--check))}
#escale78 [data-es=speed].es-fast{color:#ffb179}
#escale78 [data-es=band]{display:flex;gap:8px;align-items:center;margin-top:8px;
 border-top:1px solid #d5c1ff61;padding-top:7px;color:#eedfff;font:650 13px/1.26 system-ui}
#escale78 [data-es=band] svg{width:24px;min-width:20px;height:20px;color:#dec0ff}
#escale78 [data-es=tag]{position:absolute;transform:translate(-50%,-100%);pointer-events:none;
 padding:5px 9px;border-bottom:2px solid #cc9eff;background:#120d29e8;color:#f9f2ff;
 font:700 13px/1.18 system-ui;white-space:nowrap;letter-spacing:.02em}
#escale78 [data-es=tag]::after{content:'';position:absolute;left:calc(50% - 5px);
 bottom:-7px;border-top:6px solid #cc9eff;border-left:5px solid transparent;border-right:5px solid transparent}
#escale78 [data-es=listen]{color:#fff3ff;background:#24193aeb;border:1px solid #c299ff;
 position:relative;min-width:min(214px,98%);overflow:hidden}
#escale78 [data-es=listen]:hover{background:#402367}
#escale78 [data-es=listen]::before{content:'';position:absolute;bottom:0;left:0;right:0;
 height:4px;background:#d8b8ff;transform:scaleX(var(--tape,0));transform-origin:left}
#escale78 [data-es=quote]{max-width:38ch;color:#fff4ff;font:600 16px/1.34 system-ui;
 padding:10px 16px;background:#120d29e8;border-left:3px solid #cfabff}
@media(max-width:600px){
 #escale78 [data-es=tag]{font-size:11px}
 #escale78 [data-es=quote]{font-size:13px;padding:6px 9px}
 #escale78 [data-es=band] svg{display:none}}
#escale78 .es-center{position:absolute;bottom:var(--pad);left:50%;transform:translateX(-50%);text-align:center;
 display:grid;justify-items:center;gap:10px;width:42%;text-shadow:0 1px 5px #000}
#escale78 [data-es=hint]{background:#071927db;color:#fff4db;font-weight:650;padding:7px 14px}
#escale78 [data-es=menu]{background:#03111cc4;display:grid;place-items:center;overflow:auto;touch-action:auto;padding:16px}
#escale78 .es-sheet{width:min(1120px,100%);display:grid;grid-template-columns:minmax(0,1.04fr) minmax(0,1fr);gap:30px;background:#071826f7;border-top:3px solid var(--ice);padding:clamp(20px,4vw,36px)}
#escale78 .es-sheet section{display:grid;grid-template-columns:minmax(0,1fr);align-content:center;min-width:0;gap:10px;background:none;border:0;margin:0;padding:0}
#escale78 [data-es=station],#escale78 [data-es=map]{width:100%;height:auto;max-height:43vh;border:1px solid #63948677;object-fit:contain;background:#061823}
#escale78 [data-es=zoom]{border-color:#be6996;background:#301c32;color:#ffb5d8;font-size:14px}
#escale78 [data-es=zoom]:is(:focus-visible,:hover){color:#071927;background:#ffb5d8}
#escale78 [data-es=archive]{background:#161c32;border-left:3px solid #c29afb;padding:8px 12px}
#escale78 [data-es=archive] summary{cursor:pointer;color:#ecd1ff;font-weight:700}
#escale78 [data-es=archive] p{font-size:14px;padding-top:6px;line-height:1.35}
#escale78 [data-es=caption]{font-size:clamp(18px,2.1vw,30px);letter-spacing:-.02em;line-height:1.14}
#escale78 [data-es=best],#escale78 [data-es=pin]{color:var(--fire);font-variant-numeric:tabular-nums}
#escale78 [data-es=pin]{max-width:26vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#escale78 .es-sheet strong{font:780 34px/1 system-ui;letter-spacing:-.04em}
#escale78 .es-sheet p{margin:0;color:#c9dcdf}
#escale78 .es-sheet small{color:#98b3be;font-size:12px}
#escale78 .es-sheet label{display:grid;gap:5px;grid-template-columns:minmax(0,1fr)}
#escale78 .es-sheet .es-mode{display:grid;grid-template-columns:1fr 1fr;gap:4px}
#escale78 .es-mode button{border:0;border-bottom:2px solid #426274;color:#b1c6d3;padding:8px 4px}
#escale78 .es-mode [aria-pressed=true]{background:#143845;color:var(--ice);border-color:currentColor}
#escale78 .es-mode [data-es=survey][aria-pressed=true]{background:#42243c;color:#ffabd8}
#escale78 [data-es=caption],#escale78 .es-job strong{overflow-wrap:anywhere}
#escale78 [data-es=menu]{place-items:safe center}
#escale78 [data-es=profile]{display:block;padding:7px 10px 6px;background:#06151fde;border:1px solid #5db0a94d}
#escale78 .es-level{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:4px;
 color:#87e8da;font:700 12px/1.3 ui-monospace,monospace}
#escale78 [data-es=measure]{color:#ffcd86}
#escale78 .es-trace{display:block;position:relative;margin:3px 0 0}
#escale78 [data-es=relief]{display:block;width:100%;height:43px}
#escale78 [data-es=seek]{position:absolute;inset:0;width:100%;height:100%;margin:0;cursor:ew-resize;opacity:0}
#escale78 .es-trace:focus-within{outline:2px solid #ffbd62;outline-offset:1px}
#escale78 [data-es=alt]{margin-top:5px;color:#8effe2;font:650 clamp(11px,1vw,14px)/1.4 ui-monospace,monospace;
 background:#041820e0;padding:4px 7px;border-right:2px solid currentColor}
@media(min-width:831px) and (max-height:760px){#escale78 [data-es=map]{max-height:38vh}}
@media(max-width:600px),(max-height:540px){#escale78 [data-es=alt]{display:none}}
#escale78 .es-sheet [data-es=count]{letter-spacing:.06em}
@media(min-width:831px) and (max-height:760px){
 #escale78 .es-sheet{padding:20px;font-size:14px}
 #escale78 .es-sheet section{gap:7px}}
#escale78 .es-sheet select{width:100%;min-width:0}
#escale78 .es-row{display:flex;gap:8px;flex-wrap:wrap}
#escale78 [data-es=status]{position:absolute;inset:0;display:grid;align-content:center;justify-items:center;gap:20px;
 padding:30px;text-align:center;background:#061423;color:var(--ice);font-size:20px}
#escale78 .es-touch{display:none}
@media(max-width:830px),(max-height:560px){
 #escale78 .es-sheet{grid-template-columns:minmax(0,1fr);gap:20px;max-width:540px}
 #escale78 .es-top button{padding:6px 9px;min-height:34px}
 #escale78 .es-job{padding:8px 12px;font-size:13px;width:min(56vw,340px)}
 #escale78 .es-lbl{font-size:10px}#escale78 .es-top{flex-direction:column}
 #escale78 .es-nav{font-size:12px}#escale78 [data-es=radar]{width:116px}
 #escale78 .es-center{font-size:13px}
 #escale78 .es-help{display:none}}
@media(max-height:520px){
 #escale78 [data-es=story],#escale78 [data-es=client]{display:none}
 #escale78 [data-es=radar]{width:100px}
 #escale78 [data-es=pin]{display:none}}
@media(max-width:520px){
 #escale78 [data-es=light]{font-size:11px;gap:5px;padding:5px 6px}
 #escale78 .es-job{width:calc(100vw - 150px)}
 #escale78 .es-center{width:90%;bottom:176px}}
@media(pointer:coarse){
 #escale78 .es-touch{display:flex;position:absolute;left:12px;right:12px;bottom:6px;gap:6px}
 #escale78 .es-touch button{min-width:46px;height:50px;font-size:18px}
 #escale78 .es-touch button:nth-child(3){margin-left:auto}
 #escale78 .es-drive,#escale78 .es-nav{bottom:62px}#escale78 .es-center{bottom:70px}
 #escale78 .es-help{display:none}}
@media(pointer:coarse) and (max-width:520px){#escale78 .es-center{bottom:218px}}
`;
    document.head.append(style);
    const launch=document.createElement('button');
    launch.id='escale-open78';launch.type='button';launch.setAttribute('aria-haspopup','dialog');
    launch.innerHTML=`<svg width="20" height="22" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
      <path d="M10 2 2 19l8-5 8 5Z"/></svg>Escale`;
    launch.onclick=()=>open();
    document.getElementById('boot')?.append(launch);
    dialog=document.createElement('dialog');dialog.id='escale78';
    dialog.setAttribute('aria-label','Escale · Livraisons métropolitaines');
    dialog.innerHTML=`
    <canvas data-es="scene" tabindex="-1" aria-label="Vue depuis la chaussée"></canvas>
    <div class="es-screen" data-es="hud">
      <div class="es-job">
        <div class="es-lbl" data-es="city"></div>
        <strong data-es="title"></strong>
        <div data-es="client"></div><p data-es="story"></p>
        <div class="es-bar"><div data-es="progress"></div></div>
        <div data-es="timer"></div>
        <div data-es="radio" role="status" hidden></div>
        <div data-es="band" hidden>
          <svg viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M2 9v2M6 5v10M10 2v16M14 7v6M18 4v12M22 9v2"/></svg>
          <span data-es="frequency"></span>
        </div>
      </div>
      <div class="es-top"><button data-es="pause">Pause</button><button data-es="sound" aria-pressed="false">Son</button><button data-es="call">H　Klaxon</button><button data-es="swap"></button></div>
      <div class="es-nav"><canvas width="460" height="306" data-es="radar" aria-label="Navigation dans le sens de la marche"></canvas>
        <div data-es="pin" hidden></div><div data-es="street"></div><div class="es-lbl">© OpenStreetMap</div></div>
      <div class="es-drive"><div data-es="warning" role="status" hidden></div><div data-es="light" hidden></div><div class="es-lbl" data-es="kind"></div>
        <div data-es="speed"><span data-es="km"></span> <small>km/h</small></div>
        <div data-es="surface"></div><div data-es="alt" hidden></div></div>
      <div data-es="tag" hidden></div>
      <div class="es-center">
        <div data-es="quote" role="status" hidden></div>
        <div data-es="hint" role="status"></div>
        <button data-es="listen" hidden></button>
        <button data-es="transfer" class="es-hot"></button>
        <div class="es-help">ZQSD / flèches　·　Espace freiner　·　M carte</div></div>
      <div class="es-touch"><button data-move="ArrowLeft" aria-label="Gauche">◀</button><button data-move="ArrowRight" aria-label="Droite">▶</button>
        <button data-move="ArrowDown" aria-label="Reculer">↓</button><button data-move="Space" aria-label="Freiner">■</button>
        <button data-move="ArrowUp" aria-label="Avancer">↑</button></div>
    </div>
    <div data-es="menu" hidden><div class="es-sheet"><section>
      <div class="es-lbl" data-es="count"></div><strong>Escale</strong>
      <div class="es-mode" role="group" aria-label="Type de mission">
        <button data-es="courier">Livraison</button><button data-es="survey">Balise à pied</button>
      </div>
      <p data-es="mission"></p>
      <label>Commune de départ<select data-es="town"></select></label>
      <div data-es="best"></div>
      <button data-es="depart">Partir de cette commune</button>
      <details data-es="archive" hidden><summary>Radio libre · Relire les deux témoignages</summary>
        <p data-es="first"></p><p data-es="second"></p></details>
      <p>ZQSD, WASD ou flèches pour avancer et tourner. Maj pour accélérer, Espace pour freiner.
      Faites glisser la vue ou maintenez C en véhicule pour regarder derrière vous.</p>
      <p>E à l’arrêt pour le colis ou la balise. V pour changer de véhicule en livraison. H pour saluer ou klaxonner. R pour recommencer.</p>
      <p>Radio libre · Pendant la livraison, F à l’arrêt pour enregistrer deux passants différents. Transmettez avec le colis.</p>
      <p>Sans accroc · Respectez les feux, évitez chocs et klaxon. Radar de patrouille à 54 km/h. Lors d’un contrôle, restez à l’arrêt 3 s en vue de la voiture.</p>
      <div class="es-row"><button data-es="resume" class="es-hot">Reprendre</button>
        <button data-es="exit">Quitter</button></div>
      <small>Mode indépendant de la campagne. Records et mentions enregistrés localement si le stockage est disponible.</small>
      </section><section>
      <div class="es-lbl" data-es="span"></div><b data-es="caption"></b>
      <canvas data-es="map" width="860" height="660"></canvas>
      <canvas data-es="station" width="960" height="512" hidden></canvas>
      <small data-es="legend"></small><small data-es="detail" hidden></small>
      <button data-es="zoom" hidden aria-pressed="false"></button>
      <label data-es="profile" hidden>
        <span class="es-level">SOL IGN　/　A → B <span data-es="measure"></span></span>
        <span class="es-trace"><canvas data-es="relief" width="900" height="90" aria-hidden="true"></canvas>
          <input type="range" min="0" step="any" value="0" data-es="seek" aria-label="Explorer le profil du sol IGN sur la livraison"></span>
      </label>
      <label data-es="landmarks"><span data-es="landmarkTitle"></span><select data-es="place"></select></label>
      <small>© contributeurs OpenStreetMap · ODbL 1.0 · BDNB CSTB 2026-02.b, IGN BD TOPO 09/2026 et toponymie sous Licence Ouverte · Copernicus WorldDEM-30.
      Profil du sol IGN RGE ALTI, hors tabliers des ponts. Relief 3D à 100 m, hauteurs partielles, décors et cycles des feux simulés.</small></section>
    </div></div>
    <div data-es="status"><span data-es="message"></span><button data-es="cancel">Retour</button></div>`;
    document.body.append(dialog);
    for(const element of dialog.querySelectorAll('[data-es]'))elements.set(element.dataset.es,element);
    for(const [id,name] of [...names].sort((a,b)=>a[1].localeCompare(b[1],'fr')))
      $('town').add(new Option(name,id));
    try{
      const data=JSON.parse(localStorage.getItem(store));
      if(data)for(const [k,v] of Object.entries(data))if(Number.isFinite(v)&&v>0)records[k]=v;
    }catch{}
    options();
    canvas=$('scene');
    $('cancel').onclick=$('exit').onclick=close;
    $('resume').onclick=()=>pause(false);
    $('pause').onclick=()=>pause(true);
    $('town').onchange=showMap;
    $('seek').oninput=inspectRelief;
    $('zoom').onclick=()=>focusStation($('station').hidden);
    $('survey').onclick=()=>{previewWalk=true;showMap();};
    $('courier').onclick=()=>{previewWalk=false;showMap();};
    $('place').onchange=()=>{
      const id=$('town').value,r=routes[id],here=id===code;
      if(here)mark();
      focusStation(false);
      const pin=r.places.find(p=>String(p[3])===$('place').value);
      drawEscaleChart($('map'),world,previewRoute,here?drive.state:null,pin,preview);
    };
    $('depart').onclick=()=>{
      const choice=$('place').value;
      start($('town').value,previewWalk?'foot':drive.state.kind,previewWalk);
      $('place').value=choice;mark();
    };
    $('call').onclick=signal;
    $('swap').onclick=swap;
    $('sound').hidden=!root.AudioContext;
    $('sound').onclick=()=>{
      if(audio){audio.dispose();audio=null;}
      else try{audio=createEscaleAudio();audio.chime('active');}
      catch{flash('Son indisponible sur cet appareil.');}
      $('sound').setAttribute('aria-pressed',String(!!audio));
      canvas.focus({preventScroll:true});
    };
    $('transfer').onclick=transfer;
    $('listen').onclick=listen;
    dialog.oncancel=e=>{e.preventDefault();if(!drive)close();else pause(!paused);};
    dialog.onclose=()=>{if(!dialog.open&&controller)close();};
    root.addEventListener('blur',()=>pause(true));
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true);});
    canvas.addEventListener('webglcontextlost',()=>fail(Error('Contexte graphique interrompu. Rouvrez Escale.')));
    controls();
  }

  async function unpack(rec,signal){
    const block=document.getElementById(rec.file);
    let response;
    if(block){
      const text=block.textContent;
      const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(text):
        Uint8Array.from(atob(text),c=>c.charCodeAt(0));
      response=new Response(bytes);
    }else response=await fetch('data/v78/'+rec.file,{signal});
    if(!response.ok)throw Error('Fichier absent · '+rec.file);
    const raw=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    if(raw.byteLength!==rec.rawBytes)throw Error('Flux incomplet · '+rec.file);
    return raw;
  }
  async function open(id='13055'){
    if(!dialog||dialog.open||!names.has(id))return false;
    controller=new AbortController();
    const {signal}=controller;
    $('hud').hidden=$('menu').hidden=true;
    $('status').hidden=false;
    $('message').textContent='Synchronisation de la carte · '+names.get(id);
    dialog.showModal();
    try{
      const [grid,roads,blocks,h]=await Promise.all([meta.grid,meta.roads,meta.buildings,meta.heights]
        .map(layer=>unpack(layer,signal)));
      if(signal.aborted)return false;
      const heights=new DataView(h);
      world=createEscaleWorld(meta,grid,roads,blocks,(_,i)=>heights.getUint16(2*i,true)*.1);
      render=createEscaleRender(canvas,world,makeCigaleRender());
      start(id,'streetBike');
      return !!drive;
    }catch(error){if(!signal.aborted)fail(error);return false;}
  }
  function release(){
    controller?.abort();controller=null;
    cancelAnimationFrame(frame);clear();
    if(audio){audio.dispose();audio=null;$('sound').setAttribute('aria-pressed','false');}
    render?.dispose();
    render=drive=delivery=world=stats=street=marker=preview=patrol=upcoming=null;
    survey=legs=previewRoute=voices=relief=profile=terrain=null;
  }
  function fail(error){
    release();
    $('menu').hidden=$('hud').hidden=true;$('status').hidden=false;
    $('message').textContent='Escale indisponible · '+error.message;
    console.error(error);
  }
  function close(){
    release();
    if(dialog?.open)dialog.close();
  }
  function clear(){
    held.clear();touch.clear();drag=null;
    for(const b of dialog.querySelectorAll('[data-move]'))b.removeAttribute('aria-pressed');
  }
  function start(id,kind,direct=false){
    code=id;survey=legs=null;
    const {points,name}=routes[id];
    profile=createEscaleProfile(routes[id]);
    relief=terrain=null;
    drive=createEscaleMobility(world,routes[id],kind,direct?routes[id].survey.points:undefined);
    patrol=createEscalePatrol(world,drive.cars,drive.obscured);
    voices=createEscaleVoices(world,drive,routes[id].way);
    quoteUntil=0;
    upcoming=preview=hazard=null;lastWarning=-Infinity;
    lastSignal=-Infinity;heard=0;clean=true;announced=false;marker=null;street=null;
    if(!drive.state.valid){fail(Error('Départ impraticable.'));return;}
    delivery=createEscaleDelivery(names.get(id),points);
    const {state:m}=delivery;
    $('title').textContent=m.title;
    $('story').textContent=m.brief;
    $('mission').textContent=m.brief;
    $('client').textContent=m.client+'　/　'+m.cargo;
    $('city').textContent='Escale　/　'+names.get(id);
    $('street').textContent=name;
    $('town').value=id;
    $('hud').hidden=false;$('status').hidden=true;
    tilt=offset=holdUntil=flashUntil=lastRadar=0;
    stats=drawn=null;
    if(direct&&!beginSurvey()){fail(Error('Station de départ inaccessible.'));return;}
    pause(false);
  }
  function pause(value){
    if(!drive||!dialog.open)return;
    cancelAnimationFrame(frame);clear();
    paused=value;audio?.pause(value);
    $('menu').hidden=!value;
    $('hud').hidden=value;
    if(value){
      $('town').value=code;previewWalk=!!survey;
      $('station').hidden=!(survey?.state.phase==='scan');
      showMap();
      $('resume').focus({preventScroll:true});
    }else{
      canvas.focus({preventScroll:true});
      last=performance.now();frame=requestAnimationFrame(loop);
    }
  }
  function flash(text){
    toast=text;flashUntil=drive.state.time+2.2;
  }
  function swap(){
    if(survey)return;
    const s=drive.state;
    const kind=kinds[(kinds.indexOf(s.kind)+1)%kinds.length];
    if(Math.abs(s.speed)>.45)flash('Arrêtez-vous pour changer de véhicule.');
    else if(!drive.setKind(kind))flash('Pas assez de place. Rejoignez la chaussée.');
    else{
      if(delivery.state.phase==='active')rideKind='mixed';
      tilt=offset=holdUntil=0;
      flash(labels[kinds.indexOf(s.kind)]);
    }
    canvas.focus({preventScroll:true});
  }
  function signal(){
    if(!drive||paused||drive.state.time-lastSignal<1.15)return;
    const s=drive.state,onFoot=s.kind==='foot';
    if(!onFoot&&delivery.state.phase==='active')clean=false;
    heard=drive.signal();lastSignal=s.time;
    audio?.signal(onFoot);
    flash(onFoot?'Vous saluez les passants.':'Coup de klaxon');
    canvas.focus({preventScroll:true});
  }
  function beginSurvey(){
    const r=routes[code],s=drive.state,job=createEscaleSurvey(world,r.survey);
    // Check clearance before dismounting, without moving the player.
    if(!job.canInteract({...s,kind:'foot'})||!drive.setKind('foot')||!job.interact(s)){
      flash('Revenez à B et arrêtez-vous à découvert.');return false;
    }
    survey=job;
    const {points,turn}=job.state;
    legs=[points.slice(0,turn+1),points.slice(turn)];
    siteName=placeName(r);
    $('title').textContent=siteName;
    $('street').textContent='Balise　/　Relevé de terrain';
    tilt=offset=holdUntil=lastRadar=0;
    audio?.chime('active');
    flash('Suivez le ruban rose à pied');
    return true;
  }
  function reading(){
    const s=survey.state;
    if(s.phase==='done'){pause(true);return;}
    if(!survey.interact(drive.state)){
      flash(s.phase==='scan'||s.phase==='report'?'Arrêtez-vous près de la balise.':'Suivez les jalons dans l’ordre.');
      return;
    }
    if(s.phase==='done'){
      const key=code+'-survey';
      records[key]=Math.min(records[key]||Infinity,s.elapsed);
      save();flash('Relevé transmis');
    }else{
      $('street').textContent='Balise　/　Retour au dépôt';
      flash('Relevé mémorisé · demi-tour vers B');
    }
    lastRadar=0;audio?.chime(s.phase==='done'?'done':'active');
  }
  function listen(){
    if(!drive||paused||survey||delivery.state.phase!=='active'||patrol.state.phase!=='idle')return;
    if(voices.begin(delivery.state,patrol.state)){
      audio?.radio('link');quoteUntil=0;
    }else if(voices.state.phase==='idle')flash('À l’arrêt, à moins de 8 m d’un passant visible.');
    canvas.focus({preventScroll:true});
  }
  function transfer(){
    const {state:m}=delivery;
    if(survey){reading();if(!paused)canvas.focus({preventScroll:true});return;}
    const before=m.phase;
    if(patrol.state.phase!=='idle'){
      flash(patrol.state.phase==='search'?'Attendez la fin de la recherche.':'Contrôle en cours · restez à l’arrêt 3 s');return;
    }
    if(m.phase==='done'){beginSurvey();canvas.focus({preventScroll:true});return;}
    if(!drive.canTransfer(m)){
      if(m.range>4||m.missed||m.phase==='active'&&m.index!==routes[code].points.length-1)
        flash(m.phase==='ready'?'Revenez au point de départ.':m.hint);
      else if(Math.abs(drive.state.speed)>.45)flash('Immobilisez-vous près du contact.');
      else flash('Rapprochez-vous du contact, sans obstacle.');
      canvas.focus({preventScroll:true});return;
    }
    flash(delivery.interact(drive.state));
    if(before==='ready'&&m.phase==='active')rideKind=drive.state.kind;
    if(m.phase!==before)audio?.chime(m.phase);
    if(m.phase==='done'){
      const sent=voices.deliver(m);
      if(sent){
        const key=code+'-voices';
        records[key]=Math.min(records[key]||Infinity,m.elapsed);
        flash('Radio libre · deux voix transmises');
      }else if(clean)flash('Colis remis　·　Sans accroc');
      remember();
    }
    canvas.focus({preventScroll:true});
  }
  function controls(){
    for(const b of dialog.querySelectorAll('[data-move]')){
      b.onpointerdown=e=>{
        e.preventDefault();b.setPointerCapture(e.pointerId);
        touch.set(e.pointerId,b.dataset.move);
        b.setAttribute('aria-pressed','true');
      };
      b.onlostpointercapture=e=>{touch.delete(e.pointerId);b.removeAttribute('aria-pressed');};
    }
    canvas.onpointerdown=e=>{
      if(!drive||paused||drag)return;
      canvas.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,id:e.pointerId};
    };
    canvas.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=(e.clientX-drag.x)*.006;
      if(drive.state.kind==='foot')drive.state.heading-=dx;
      else offset-=dx;
      tilt=limit(tilt-(e.clientY-drag.y)*.005,-.7,.7);
      drag.x=e.clientX;drag.y=e.clientY;
      holdUntil=drive.state.time+.65;
    };
    canvas.onlostpointercapture=()=>{drag=null;};
  }
  const keys=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
              'Space','ShiftLeft','ShiftRight','KeyE','KeyV','KeyR','KeyP','KeyM','KeyH','KeyF','KeyC','Escape'];
  function capture(event){
    if(!dialog?.open)return;
    event.stopImmediatePropagation();
    const key=event.code;
    if(event.type==='keyup'){held.delete(key);return;}
    if(event.ctrlKey||event.metaKey||event.altKey||!keys.includes(key))return;
    if(key==='Escape'||(key==='KeyP'||key==='KeyM')&&drive&&event.target?.tagName!=='SELECT'){
      event.preventDefault();
      if(!event.repeat){if(drive)pause(!paused);else close();}
      return;
    }
    if(!drive||paused||key==='Space'&&event.target?.tagName==='BUTTON')return;
    event.preventDefault();
    if(event.repeat)return;
    if(key==='KeyE')transfer();
    else if(key==='KeyF')listen();
    else if(key==='KeyH')signal();
    else if(key==='KeyV')swap();
    else if(key==='KeyR')start(code,drive.state.kind,!!survey);
    else held.add(key);
  }

  // Heading-up map. Right in camera space is -X when facing south (+Z).
  function radar(s,m){
    const ctx=$('radar').getContext('2d');
    const scale=s.kind==='foot'?3.3:1.75;
    const x=s.x,z=s.z;
    ctx.resetTransform();ctx.clearRect(0,0,460,306);
    ctx.save();ctx.translate(230,194);ctx.rotate(s.heading+Math.PI);ctx.scale(scale,scale);ctx.translate(-x,-z);
    const layers=world.tiles(x,z,190);
    ctx.fillStyle='#153746';
    for(const tile of layers)for(const {ring} of tile.buildings){
      ctx.beginPath();
      for(const p of ring)ctx.lineTo(...p);
      ctx.fill();
    }
    ctx.lineCap=ctx.lineJoin='round';
    ctx.strokeStyle='#456775';
    for(const tile of layers)for(const {a,b,half} of tile.roads){
      ctx.lineWidth=half*1.6;
      ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
    }
    if(m.target){
      ctx.beginPath();ctx.lineWidth=6/scale;ctx.strokeStyle=survey&&!returning(m)?'#ff81be':'#69fadb';
      const path=survey?m.points:routes[code].points;
      const end=survey&&!returning(m)?m.turn+1:path.length;
      for(let j=Math.max(0,m.index-1);j<end;j++)ctx.lineTo(...path[j]);
      ctx.stroke();
      ctx.fillStyle='#ffbb5c';ctx.beginPath();ctx.arc(...m.target,9/scale,0,2*Math.PI);ctx.fill();
    }
    for(const stop of drive.lights.stops){
      const size=8/scale;
      ctx.fillStyle=phaseInfo[stop.phase][1];
      ctx.strokeStyle='#031320';ctx.lineWidth=3/scale;
      ctx.beginPath();ctx.arc(stop.x,stop.z,size,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
    if(hazard){
      ctx.beginPath();ctx.arc(hazard.x,hazard.z,11/scale,0,Math.PI*2);
      ctx.strokeStyle='#ff825d';ctx.lineWidth=5/scale;ctx.stroke();
    }
    // Never draw a position through an obstruction or during search.
    if(patrol.state.visible){
      const car=patrol.unit;
      ctx.save();ctx.translate(car.x,car.z);ctx.rotate(-car.heading);
      ctx.lineWidth=3/scale;ctx.strokeStyle='#e7f8ff';ctx.fillStyle='#2671e3';
      ctx.beginPath();ctx.moveTo(0,12/scale);ctx.lineTo(9/scale,-8/scale);
      ctx.lineTo(-9/scale,-8/scale);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    }
    const contact=drive.people[m.phase==='ready'?0:1];
    if(!survey&&m.phase!=='done'){
      ctx.fillStyle='#ffcb73';ctx.beginPath();ctx.arc(contact.x,contact.z,7/scale,0,Math.PI*2);ctx.fill();
    }
    if(marker){
      ctx.beginPath();ctx.arc(marker[1],marker[2],9/scale,0,Math.PI*2);
      ctx.strokeStyle='#ff9ac4';ctx.lineWidth=4/scale;ctx.stroke();
    }
    ctx.restore();
    // Public map pins, without through-wall tracking of pedestrians or cars.
    if(marker){
      const dx=marker[1]-x,dz=marker[2]-z;
      ctx.save();ctx.translate(230,194);ctx.rotate(s.heading-Math.atan2(dx,dz));
      if(Math.hypot(dx,dz)*scale>95){
        ctx.fillStyle='#ff9ac4';ctx.beginPath();ctx.moveTo(0,-95);ctx.lineTo(9,-74);ctx.lineTo(-9,-74);ctx.fill();
      }
      ctx.restore();
    }
    ctx.fillStyle='#fff';ctx.strokeStyle='#08202d';ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(230,171);ctx.lineTo(247,214);ctx.lineTo(230,205);ctx.lineTo(213,214);
    ctx.closePath();ctx.fill();ctx.stroke();
    if(m.target&&m.range*scale>104){
      ctx.translate(230,194);
      ctx.rotate(s.heading-Math.atan2(m.target[0]-x,m.target[1]-z));
      ctx.beginPath();ctx.moveTo(0,-104);ctx.lineTo(9,-88);ctx.lineTo(-9,-88);
      ctx.fillStyle='#ffbf57';ctx.fill();
    }
  }
  function trafficDisplay(){
    const light=$('light'),radio=$('radio'),check=patrol.state;
    light.hidden=!upcoming;
    if(upcoming){
      const {phase,distance,remaining}=upcoming,[label,color]=phaseInfo[phase];
      const text=label+' · '+Math.ceil(distance)+' m · '+Math.ceil(remaining)+' s';
      if(light.textContent!==text){
        light.style.setProperty('--lamp',color);
        light.textContent=text;
      }
    }
    const warning=check.fast>0,search=check.phase==='search',halt=check.phase==='checking';
    radio.hidden=check.phase==='idle'&&!warning;
    $('speed').classList.toggle('es-fast',!!patrol.unit&&drive.state.speed>15);
    if(!radio.hidden){
      const turning=check.visible&&patrol.unit?.diversion;
      const range=check.visible?'   /   '+Math.round(check.range)+' M':'';
      radio.dataset.unit=warning?'VIGIE   /   RADAR':search?'VIGIE   /   RECHERCHE':
        'VIGIE   /   '+(halt?'CONTRÔLE':check.mode==='hold'?'INTERCEPTION':turning?'BIFURCATION':'POURSUITE')+range;
      const ratio=warning?check.fast:search?1-check.unseen/8:halt?check.during/3:1;
      radio.style.setProperty('--unit',warning||search?'#ffcd79':halt?'#75fadd':'#90caff');
      radio.style.setProperty('--check',Math.round(100*limit(ratio,0,1))+'%');
      radio.textContent=warning?'Ralentissez · seuil de 54 km/h':halt?
        'Gardez l’arrêt · '+Math.ceil(3-check.during)+' s':search?
        'Contact perdu · '+Math.ceil(8-check.unseen)+' s':check.reason+' · arrêtez-vous 3 s';
    }
  }
  function surveyDisplay(s,m){
    const done=m.phase==='done',back=returning(m),use=survey.canInteract(s);
    const metres=Math.round(m.remaining);
    $('timer').textContent=done?'Relevé en '+m.elapsed.toFixed(1)+' s　/　Record '+records[code+'-survey'].toFixed(1)+' s':
      (back?'Retour B':'Station S')+'　·　'+metres+(metres>1?' m restants':' m restant')+'　/　'+Math.floor(m.elapsed)+' s';
    $('transfer').hidden=!done&&!use;
    $('transfer').textContent=done?'E　Carte':back?'E　Transmettre':'E　Faire le relevé';
    const bearing=done?0:Math.atan2(m.target[0]-s.x,m.target[1]-s.z)-s.heading;
    const turn=Math.atan2(Math.sin(bearing),Math.cos(bearing));
    const action=m.rejoin?'Dernier jalon':m.phase==='scan'||m.phase==='report'?'Arrêtez-vous à la balise':
      Math.abs(turn)>2.6?'Faites demi-tour':Math.abs(turn)>.42?
        (turn>0?'← À gauche':'À droite →'):back?'Retour au dépôt':'Prochain jalon';
    const scan=m.phase==='scan'&&use;
    $('hint').hidden=use&&!scan&&s.time>=flashUntil;
    $('hint').textContent=s.time<flashUntil?toast:done?'Balise terminée':scan?'M　Plan rapproché de la station':s.blocked?'Passage bloqué · contournez':
      action+'　·　'+Math.round(m.range)+' m';
  }
  function voiceDisplay(s,m){
    const v=voices.state,active=m.phase==='active'&&!survey,live=v.phase==='recording';
    const sent=!survey&&v.phase==='delivered',point=stats?.voicePin;
    $('band').hidden=!active&&!sent||patrol.state.phase!=='idle';
    $('tag').hidden=!active||!v.alias||!point||point[0]<.07||point[0]>.93||point[1]<.14||point[1]>.8;
    $('quote').hidden=!active||s.time>=quoteUntil||patrol.state.phase!=='idle';
    $('listen').hidden=!active||!v.available;
    if(!active&&!sent)return;
    $('frequency').textContent=sent?'Radio libre · voix transmises':v.count===2?
      'Radio libre · à transmettre au point B':'Radio libre　'+v.count+'/2 · '+(live?'Gardez l’arrêt':v.range!==null?
        (v.range<=8?'F à l’arrêt':'Approchez le passant'):'Témoignages facultatifs');
    if(!$('listen').hidden){
      $('listen').style.setProperty('--tape',v.ratio);
      $('listen').textContent=live?'Enregistrement　'+Math.round(100*v.ratio)+' %':'F　Écouter '+v.alias;
    }
    if(!$('tag').hidden){
      $('tag').textContent=v.alias+'　·　'+Math.round(v.range)+' m';
      $('tag').style.left=100*point[0]+'%';$('tag').style.top=100*point[1]+'%';
    }
  }
  function display(s,m){
    voiceDisplay(s,m);
    $('warning').hidden=!hazard;
    if(hazard){
      const message=hazard.type+' '+hazard.side+' · '+Math.ceil(hazard.distance)+' m';
      if($('warning').textContent!==message)$('warning').textContent=message;
    }
    trafficDisplay();
    const ready=m.phase==='ready',done=m.phase==='done',i=kinds.indexOf(s.kind);
    const atEnd=m.index===routes[code].points.length-1;
    const range=Math.round(m.range)+' m';
    $('story').hidden=!ready||m.range>8;
    $('client').hidden=!ready;
    $('pin').hidden=!marker;
    if(marker)$('pin').textContent=Math.round(Math.hypot(s.x-marker[1],s.z-marker[2]))+' m · '+marker[0];
    $('call').textContent=s.kind==='foot'?'H　Saluer':'H　Klaxon';
    $('km').textContent=String(Math.round(Math.abs(s.speed)*3.6)).padStart(2,'0');
    $('kind').textContent=rearView(s)?'VUE ARRIÈRE':labels[i];
    $('swap').textContent='V　'+labels[(i+1)%kinds.length];
    terrain=survey?null:profile.locate(s);
    const measured=Number.isFinite(terrain?.height);
    $('surface').textContent=(s.speed<-.1?'Marche arrière':s.onRoad?'Sur route':'Hors route')+
      (measured?'':' · modèle '+Math.round(s.y)+' m');
    $('alt').hidden=!measured;
    if(measured){
      const delta=terrain.next===null?null:Math.round(terrain.next-terrain.height);
      $('alt').textContent='Sol IGN '+Math.round(terrain.height)+' m'+
        (delta===null?'':'  /  '+(delta>0?'+':'')+delta+' m sur 40 m');
    }
    $('progress').style.transform='scaleX('+m.progress+')';
    $('swap').hidden=!!survey;
    if(!lastRadar||s.time-lastRadar>.09){radar(s,m);lastRadar=s.time;}
    if(survey){surveyDisplay(s,m);return;}
    $('timer').textContent=done?'Livré en '+m.elapsed.toFixed(1)+' s　/　Record '+records[code+'-'+rideKind].toFixed(1)+' s':
      ready?Math.round(m.total)+' m　·　Contrat disponible':
      Math.round(m.remaining)+' m restants　/　'+Math.floor(m.elapsed)+' s　·　Objectif '+m.par+' s';
    const close=!done&&(ready||atEnd)&&m.range<=4;
    $('transfer').hidden=!(done||close)||!done&&patrol.state.phase!=='idle';
    $('transfer').textContent=done?'E　Balise à pied':ready?'E　Prendre le colis':'E　Remettre le colis';
    $('hint').hidden=ready&&close&&s.time>=flashUntil&&!s.blocked&&drive.canTransfer(m);
    const reason={pedestrian:'Piéton · laissez le passage',vehicle:'Véhicule · gardez vos distances',boundary:'Limite du territoire',terrain:'Relief indisponible',slope:'Pente trop forte',building:'Façade · reculez'};
    const hint=s.blocked?reason[s.reason]:s.time<flashUntil?toast:
      done?'Colis remis'+(clean?'　·　Sans accroc':'')+'　/　M Carte':close&&!drive.canTransfer(m)?
        (Math.abs(s.speed)>.45?'Freinez pour la remise.':'Approchez le contact à découvert.'):
      ready&&m.range<=4?'Prenez le colis ou explorez librement':
      (ready?'Rejoignez le départ':m.hint)+'　·　'+range;
    if($('hint').textContent!==hint)$('hint').textContent=hint;
  }
  const rearView=s=>s.kind!=='foot'&&held.has('KeyC');
  const down=(...keys)=>Number(keys.some(k=>held.has(k)||[...touch.values()].includes(k)));
  // Drop only the 3D canvas resolution under sustained pressure. DOM and
  // instruments retain their native resolution. Hysteresis avoids resizing
  // buffers every time a new block enters the view.
  let scale=1,slow=0,fast=0,drawn;
  function loop(now){
    if(paused||!drive)return;
    try{
      const elapsed=now-last,dt=limit(elapsed/1000,0,.1);last=now;
      const gas=down('KeyW','ArrowUp')-down('KeyS','ArrowDown');
      const before=drive.lights.violations;
      const s=drive.step(dt,{
        gas,
        steer:down('KeyA','ArrowLeft')-down('KeyD','ArrowRight'),
        brake:down('Space'),boost:down('ShiftLeft','ShiftRight')
      },survey?{phase:'survey'}:delivery.state,patrol);
      const red=drive.lights.violations>before;
      const seen=patrol.state.visible;
      const event=patrol.step(dt,s,red);
      if(seen!==patrol.state.visible)lastRadar=0;
      if(event==='request'&&delivery.state.phase==='active')clean=false;
      if(red){
        if(delivery.state.phase==='active')clean=false;
        flash('Feu rouge franchi');
      }
      const next=survey?null:drive.lights.ahead(s);
      if(event==='cleared')flash('Contrôle terminé · circulez');
      if(event==='lost')flash('Fin de recherche');
      if(event)audio?.radio(event);
      else if(red)audio?.radio('red');
      else if(upcoming&&next?.id===upcoming.id&&upcoming.phase==='red'&&next.phase==='green'&&
              next.distance<15&&Math.abs(s.speed)<.5)audio?.radio('green');
      upcoming=next;
      const previousHazard=hazard;
      hazard=escaleProximity(world,drive);
      if(!!hazard!==!!previousHazard)lastRadar=0;
      if(hazard&&hazard.seconds<1.35&&s.time-lastWarning>3&&!event){
        audio?.radio('warning');lastWarning=s.time;
      }
      if(!street)street=escaleStreetLayout(world,routes[code],drive.people,drive.cars);
      if(delivery.state.phase==='active'&&s.blocked)clean=false;
      if(!drag&&s.time>holdUntil&&Math.abs(s.speed)>.5)offset*=Math.exp(-dt*5);
      audio?.tick(s,gas,drive.cars,patrol);
      if(survey)survey.step(dt,s);
      else delivery.step(dt,s);
      const m=survey?survey.state:delivery.state;
      const voiceEvent=!survey&&voices.step(dt,m,patrol.state);
      if(voiceEvent){
        audio?.radio(voiceEvent);
        if(voiceEvent==='recorded'){
          $('quote').textContent=voices.state.line;quoteUntil=s.time+4.8;
        }else flash('Liaison interrompue · recommencez à l’arrêt');
      }
      if(!announced&&m.phase==='active'&&m.index===routes[code].points.length-1&&m.range<22){
        flash('Dernier arrêt　·　Freinez près du destinataire');announced=true;
      }
      const braking=down('Space')||gas*s.speed<0;
      const rear=rearView(s);
      const pos=[s.x,s.z,s.heading,s.kind,rear,offset,tilt,code,m.phase,m.index,lastSignal,voices.state.alias,voices.state.phase,
        braking,patrol.state.phase,canvas.clientWidth,canvas.clientHeight];
      const changed=!drawn||pos.some((v,i)=>v!==drawn[i]);
      // Traffic keeps moving when the camera is stationary. In reduced
      // motion mode keep the state and the submitted mesh in sync at 10 Hz.
      if(changed||!stats||!still()||s.time-(stats.sampleTime||0)>=.1){
        slow=elapsed>45?slow+1:0;
        fast=elapsed<21?fast+1:0;
        if(slow>=8){scale=Math.max(.56,scale-.15);slow=0;}
        if(fast>=140){scale=Math.min(1,scale+.1);fast=0;}
        stats=render.draw(s,{braking,yaw:s.heading+(rear?Math.PI:offset),
          pitch:rear?-.22:(s.kind==='foot'?0:-.126)+tilt,
          route:survey?legs[Number(returning(m))]:routes[code].points,
          index:survey&&returning(m)?m.index-m.turn:m.index,target:m.target,still:still(),scale,
          survey:survey&&m.phase!=='done'?surveyInfo():null,
          voice:survey?null:voices.pin(),
          objects:street,cars:drive.cars,people:drive.people,lights:drive.lights,
          control:patrol.state.phase!=='idle'?patrol.unit:null});
        if(stats)stats.sampleTime=s.time;
        drawn=pos;
      }
      display(s,m);
      frame=requestAnimationFrame(loop);
    }catch(error){fail(error);}
  }
  function surveyInfo(){
    const {node,phase,site,home,remaining,progress,index,elapsed,target}=survey.state;
    return {node,phase,name:siteName,site:site.slice(),home:home.slice(),remaining,progress,index,elapsed,
      target:target?.slice()||null,canInteract:survey.canInteract(drive.state)};
  }
  function snapshot(){
    if(!drive)return null;
    return {code,paused,rearView:rearView(drive.state),terrain:terrain&&{...terrain},voices:survey?null:{...voices.state},survey:survey?surveyInfo():null,player:{...drive.state},task:{...delivery.state,target:delivery.state.target?.slice()||null},
      hazard:hazard?{...hazard}:null,
      junctions:{signals:drive.lights.heads.length,stops:drive.lights.stops.length,
        violations:drive.lights.violations,next:upcoming?{...upcoming}:null,
        patrol:patrol.unit?{...patrol.state,diversion:patrol.state.visible&&patrol.unit.diversion?
          {...patrol.unit.diversion}:null}:null},
      streetLife:{cars:drive.cars.length,people:drive.people.length,heard,lastSignal,clean,
        canTransfer:!survey&&patrol.state.phase==='idle'&&drive.canTransfer(delivery.state),places:routes[code].places.length,pin:marker?.[3]??null,
        firstCar:drive.cars[0]?.travel,walked:drive.people.reduce((sum,p)=>sum+p.travel,0)},
      scene:stats&&{...stats},osmWay:routes[code].way,street:routes[code].name};
  }
  root.MassiliaEscale78=Object.freeze({open,close,capture,snapshot});
  root.addEventListener('DOMContentLoaded',install,{once:true});
})(globalThis);
