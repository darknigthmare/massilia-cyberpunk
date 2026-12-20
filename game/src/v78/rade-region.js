/* Regional survey camera in local metres. The detailed game world and the
 * regional surface have separate lifecycles, coordinates and controls. */
(function(root){
  'use strict';
  const info=@REGION@;
  // @TERRAIN@

  const maxX=(info.width-1)*info.step,maxZ=(info.height-1)*info.step;
  const byCode=new Map(info.anchors.map(anchor=>[anchor.code,anchor]));
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const radians=Math.PI/180,turn=Math.PI*2;
  const $=id=>document.getElementById('region-'+id+'78');
  let dialog,canvas,choice,status,renderer,view,frame,drag;
  let overview=false,ready=false;

  function mount(){
    const style=document.createElement('style');
    style.textContent=`
#region78::backdrop{background:#030d16}
#region78{position:fixed;inset:0;background:#08121b;color:#f6f7ee;box-sizing:border-box;font:14px/1.35 system-ui;text-align:left;overflow:hidden;padding:0;border:none;border-radius:0;margin:0;width:100vw;max-width:none;height:100dvh;max-height:none;box-shadow:none}
#region78[open]{display:flex;flex-direction:column}
#region78 *{box-sizing:border-box}
#region78 [hidden]{display:none!important}
#region78 button,#region78 select{display:inline-flex;align-items:center;justify-content:center;cursor:pointer;color:#f6f7ee;background:#0a1a25ed;border:1px solid #33535b;font:600 14px system-ui;letter-spacing:normal;text-transform:none;min-height:38px;min-width:38px;width:auto;margin:0;padding:7px 12px;border-radius:5px}
#region78 button:hover,#region78 select:hover{background:#193840;border-color:#63f4d0}
#region78 :focus-visible{outline:2px solid #ffb35a;outline-offset:-2px}
#region78 :focus:not(:focus-visible){outline:none}
#region78 #region-close78{color:#63f4d0}
#region78 .rg-bar,#region78 .rg-base{display:flex;align-items:center;gap:12px;padding:12px 18px;flex-wrap:wrap}
#region78 .rg-bar{border-bottom:1px solid #37515a}
#region78 .rg-title{display:flex;align-items:center;gap:10px;font-size:18px;font-weight:650;margin-right:auto}
#region78 .rg-title svg{color:#63f4d0}
#region78 .rg-bar select{color:#f6f7ee;font-weight:550;min-width:170px;max-width:100%}
#region78 .rg-nav{display:flex;gap:5px}
#region78 .rg-scene{position:relative;flex:1;min-height:0;isolation:isolate;overflow:hidden}
#region78 #region-canvas78{display:block;position:absolute;inset:0;z-index:0;cursor:grab;width:100%;height:100%;padding:0;margin:0;touch-action:none;pointer-events:auto;background:#102732}
#region78 #region-canvas78:active{cursor:grabbing}
#region78:not([data-ready="true"]) #region-canvas78,#region78:not([data-ready="true"]) .rg-readout{opacity:0}
#region78 .rg-tools,#region78 .rg-dial,#region78 .rg-readout,#region78 .rg-more{position:absolute;z-index:1}
#region78 .rg-tools{right:18px;top:104px;display:grid;grid-template-columns:repeat(2,42px);gap:5px}
#region78 .rg-tools button{font:500 22px/1 system-ui;padding:4px}
#region78 .rg-tools svg{color:#63f4d0}
#region78 .rg-dial{top:14px;right:26px;height:72px;width:72px;border:1px solid #7bb4ae77;border-radius:50%;background:#08121bde;text-align:center;padding:5px;pointer-events:none}
#region78 .rg-readout,#region78 .rg-more{left:18px;max-width:calc(100% - 150px);background:#08121be8;border:1px solid #426364;padding:10px 14px;pointer-events:none}
#region78 .rg-readout{bottom:15px;border-left:3px solid #63f4d0}
#region78 .rg-more{top:15px;border-left:3px solid #ffb35a}
#region78 .rg-small{display:block;font:12px/1.45 system-ui;color:#b9cfd2}
#region78 .rg-id{font:600 12px/1.45 monospace;letter-spacing:1px;color:#63f4d0}
#region78 .rg-base{padding:9px 18px;justify-content:space-between;border-top:1px solid #37515a;gap:4px 14px;background:#08121b}
#region78 .rg-legend{display:flex;align-items:center;gap:14px;font-size:13px;font-weight:500;flex-wrap:wrap}
#region78 .rg-legend i{display:inline-block;width:10px;height:10px;margin-right:6px;border-radius:1px}
#region78 #region-status78{position:absolute;z-index:2;top:50%;left:50%;transform:translate(-50%,-50%);max-width:92%;padding:20px;background:#08121b;color:#f6f7ee;border:1px solid #376262;border-top:3px solid #63f4d0}
#region78 #region-status78[data-error]{border-top-color:#ffb35a}
@media(max-width:850px){
  #region78 .rg-bar{gap:6px;padding:7px 10px}
  #region78 .rg-title{font-size:15px}
  #region78 .rg-bar select{order:2;flex:1;width:40%;min-width:0}
  #region78 .rg-nav{order:3}
  #region78 .rg-tools{right:10px;top:86px;grid-template-columns:repeat(2,38px)}
  #region78 .rg-dial{top:9px;right:20px;width:60px;height:60px}
  #region78 .rg-more,#region78 .rg-readout{left:10px;max-width:calc(100% - 112px);padding:7px 10px;font-size:13px}
  #region78 .rg-more{top:9px}
  #region78 .rg-readout{bottom:9px}
  #region78 .rg-help{display:none}
  #region78 .rg-base{padding:7px 10px}
}
@media(max-width:620px){
  #region78 .rg-bar{display:grid;grid-template-columns:minmax(0,1fr) auto}
  #region78 .rg-bar select{grid-row:2;grid-column:1;width:100%;font-size:13px;padding:5px}
  #region78 .rg-nav{grid-row:2;grid-column:2}
  #region78 #region-close78{grid-row:1;grid-column:2;justify-self:end}
  #region78 .rg-bar button{padding:6px 9px;font-size:13px}
  #region78 .rg-base .rg-small{font-size:11px}
  #region78 .rg-legend{font-size:12px;gap:9px}
}
@media(max-height:500px){
  #region78 .rg-title,#region78 .rg-help,#region78 .rg-dial,#region78 .rg-more{display:none}
  #region78 .rg-bar{padding:5px 8px;gap:5px;display:flex}
  #region78 .rg-bar select{width:auto}
  #region78 .rg-tools{top:8px;right:8px}
  #region78 .rg-base{padding:5px 8px}
  #region78 .rg-base .rg-small{font-size:11px}
}
`;
    document.head.append(style);
    dialog=document.createElement('dialog');
    dialog.id='region78';dialog.setAttribute('aria-label','Relief métropolitain en 3D');
    dialog.innerHTML=`
      <div class="rg-bar">
        <div class="rg-title"><svg viewBox="0 0 36 30" width="36" height="30" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path d="M2 23 11 8l5 8L24 3l10 20H2Zm9 0 5-7m1 7 7-13 6 13M2 27h32"/>
        </svg>Relief en 3D</div>
        <select id="region-code78" aria-label="Commune de référence"></select>
        <div class="rg-nav"><button id="region-focus78">Recentrer</button><button id="region-all78">Tout voir</button></div>
        <button id="region-close78">Fermer</button>
      </div>
      <div class="rg-scene">
        <canvas id="region-canvas78" tabindex="0" aria-label="Relief régional. Flèches ou ZQSD pour se déplacer, + et − pour zoomer, A et E pour tourner, R et F pour incliner."></canvas>
        <div class="rg-dial" aria-hidden="true">
          <svg id="region-compass78" width="100%" height="100%" viewBox="-30 -30 60 60">
            <circle r="26" fill="none" stroke="#90c7bd" stroke-width="3" stroke-dasharray="1 9.21"/>
            <text text-anchor="middle" fill="#63f4d0" font-family="system-ui" font-weight="700" font-size="10" y="-16">N</text>
            <path d="M0 -12 7 6 0 2 -7 6Z" fill="#63f4d0"/><path d="M0 17 6 8 0 5 -6 8Z" fill="#e1efe8"/>
          </svg>
        </div>
        <div class="rg-tools">
          <button id="region-zoom78" title="Zoomer (+)" aria-label="Zoomer">+</button>
          <button id="region-back78" title="Dézoomer (−)" aria-label="Dézoomer">−</button>
          <button id="region-left78" title="Tourner à gauche (A)" aria-label="Tourner à gauche">↶</button>
          <button id="region-right78" title="Tourner à droite (E)" aria-label="Tourner à droite">↷</button>
          <button id="region-up78" title="Vue plus verticale (R)" aria-label="Vue plus verticale">
            <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
              <path d="M3 19h20M13 16V4M9 8l4-4 4 4"/>
            </svg>
          </button>
          <button id="region-down78" title="Vue plus rasante (F)" aria-label="Vue plus rasante">
            <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
              <path d="M3 19h20M13 4v12M9 12l4 4 4-4"/>
            </svg>
          </button>
        </div>
        <div class="rg-more"><div id="region-reference78"></div>
          <span class="rg-small">Hauteurs partielles · CSTB BDNB 2026-02.b, IGN BD TOPO 09/2026, © OpenStreetMap</span></div>
        <div class="rg-readout">
          <div class="rg-id" id="region-distance78"></div><div class="rg-small" id="region-coordinate78"></div>
          <div class="rg-small rg-help">Glisser ou ZQSD pour explorer · molette pour zoomer · clic droit glissé pour orienter</div>
        </div>
        <div id="region-status78" role="status"></div>
      </div>
      <div class="rg-base">
        <div class="rg-legend"><span><i style="background:#569488"></i>Relief</span>
          <span><i style="background:#ffb35a"></i>Routes</span>
          <span><i style="background:#f8f6ea"></i>Bâti</span></div>
        <div class="rg-small">Copernicus GLO-30 rééchantillonné à 100 m · © contributeurs OpenStreetMap, ODbL 1.0 · Geofabrik 19/12/2026</div>
      </div>`;
    document.body.append(dialog);
    canvas=$('canvas');choice=$('code');status=$('status');
    for(const a of [...info.anchors].sort((a,b)=>a.name.localeCompare(b.name,'fr'))){
      choice.add(new Option(a.name+' · '+a.code,a.code));
    }
    choice.onchange=()=>focusAnchor(choice.value);
    $('focus').onclick=()=>focusAnchor(choice.value);
    $('all').onclick=seeAll;
    $('close').onclick=close;
    dialog.oncancel=e=>{e.preventDefault();close();};
    dialog.onclose=()=>{if(!dialog.open)release();};
    $('zoom').onclick=()=>zoom(1/1.5);
    $('back').onclick=()=>zoom(1.5);
    $('left').onclick=()=>orient(-15,0);
    $('right').onclick=()=>orient(15,0);
    $('up').onclick=()=>orient(0,10);
    $('down').onclick=()=>orient(0,-10);
    canvas.oncontextmenu=e=>e.preventDefault();
    canvas.onwheel=e=>{
      e.preventDefault();
      if(e.deltaY)zoom(e.deltaY>0?1.18:1/1.18);
    };
    canvas.onpointerdown=e=>{
      if(!e.isPrimary||![0,2].includes(e.button))return;
      canvas.focus({preventScroll:true});
      canvas.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,id:e.pointerId,rotate:e.button===2||e.shiftKey};
    };
    canvas.onpointermove=e=>{
      if(e.pointerId!==drag?.id)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      drag.x=e.clientX;drag.y=e.clientY;
      if(drag.rotate)orient(dx*.36,dy*.28);
      else {
        const unit=view.range/Math.max(1,canvas.clientWidth);
        pan(-dx*unit,-dy*unit/Math.sin(view.tilt));
      }
    };
    canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
      if(drag?.id===e.pointerId)drag=null;
    };
    new ResizeObserver(()=>{if(dialog.open)resize();}).observe(canvas);
  }
  function focusAnchor(code){
    const a=byCode.get(code);
    choice.value=a.code;
    const source=a.fallback?'repère de contour':'repère OSM';
    $('reference').textContent=a.name+' · '+source;
    view={x:a.x,z:a.z,range:1200,yaw:0,tilt:.82,code};
    overview=false;resize();
  }

  function seeAll(){
    overview=true;
    view={...view,x:maxX/2,z:maxZ/2,yaw:0,tilt:1.57,range:115000};
    resize();
  }

  function resize(){
    // For the entire territory, inset the canvas on wide displays to include
    // both the northern and southern edges within the maximum camera range.
    const host=canvas.parentElement;
    const width=host.clientWidth,height=host.clientHeight;
    if(!width||!height)return;
    const w=overview?Math.min(width,Math.round(height*115000/(maxZ*1.14))):width;
    canvas.style.width=w+'px';
    canvas.style.left=(width-w)/2+'px';
    const ratio=Math.min(root.devicePixelRatio||1,2,Math.sqrt(4e6/(w*height)));
    const pixelWidth=Math.max(1,Math.round(w*ratio)),pixelHeight=Math.max(1,Math.round(height*ratio));
    if(canvas.width!==pixelWidth)canvas.width=pixelWidth;
    if(canvas.height!==pixelHeight)canvas.height=pixelHeight;
    requestDraw();
  }

  function changed(){
    if(overview){overview=false;resize();}
    else requestDraw();
  }

  function pan(right,back){
    const c=Math.cos(view.yaw),s=Math.sin(view.yaw);
    view.x=clamp(view.x+c*right-s*back,0,maxX);
    view.z=clamp(view.z+s*right+c*back,0,maxZ);
    changed();
  }

  function zoom(factor){
    view.range=clamp(view.range*factor,120,115000);
    changed();
  }

  function orient(yaw,tilt){
    view.yaw=(view.yaw+yaw*radians+turn)%turn;
    view.tilt=clamp(view.tilt+tilt*radians,.35,1.57);
    changed();
  }

  function requestDraw(){
    if(!ready||frame||!dialog.open)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      if(!ready||!dialog.open)return;
      try{
        renderer.draw({...view});
        dialog.dataset.ready='true';
        status.hidden=true;
        const {x,z,range,yaw,tilt}=view;
        $('compass').style.transform='rotate('+(-yaw)+'rad)';
        const span=range>=1000?(range/1000).toLocaleString('fr-FR',{maximumFractionDigits:2})+' km':Math.round(range)+' m';
        $('distance').textContent='Vue '+span+' · cap '+(Math.round(yaw/radians)%360)+'° · plongée '+Math.round(tilt/radians)+'°';
        $('coordinate').textContent='Lambert-93 · E '+Math.round(info.west+x)+' · N '+Math.round(info.north-z);
      }catch(error){failed(error);}
    });
  }

  function release(){
    cancelAnimationFrame(frame);
    frame=0;ready=false;drag=null;
    dialog.dataset.ready='false';
    const previous=renderer;
    renderer=null;
    previous?.dispose();
  }

  function failed(error){
    release();
    status.hidden=false;status.dataset.error='';
    status.textContent='Relief indisponible. '+(error?.message||'Les données régionales n’ont pas pu être lues.');
  }

  function close(){
    if(!dialog?.open)return;
    dialog.close();
    release();
  }

  function open(code='13055'){
    if(!document.body||!byCode.has(code))return false;
    if(!dialog)mount();
    if(!dialog.open){
      release();
      dialog.showModal();
    }
    focusAnchor(code);
    canvas.focus({preventScroll:true});
    if(renderer)return true;
    status.hidden=false;
    delete status.dataset.error;
    status.textContent='Chargement du relief et des emprises…';
    try{
      const current=createTerrain(canvas,info);
      renderer=current;
      // A late resolution after closing or changing sessions cannot repaint.
      Promise.resolve(current.ready).then(()=>{
        if(current!==renderer||!dialog.open)return;
        ready=true;resize();
      }).catch(error=>{if(current===renderer)failed(error);});
    }catch(error){failed(error);}
    return true;
  }

  function keys(event){
    if(!dialog?.open||!dialog.contains(event.target))return;
    event.stopImmediatePropagation();
    if(event.type==='keyup')return;
    const k=event.key.toLowerCase();
    if(k==='escape'){
      event.preventDefault();
      close();return;
    }
    if(event.target===choice||event.ctrlKey||event.metaKey||event.altKey)return;
    const d=view.range*(event.shiftKey ? .14 : .05);
    switch(k){
      case 'arrowup':case 'z':case 'w':pan(0,-d);break;
      case 'arrowdown':case 's':pan(0,d);break;
      case 'arrowleft':case 'q':pan(-d,0);break;
      case 'arrowright':case 'd':pan(d,0);break;
      case '+':case '=':zoom(.8);break;
      case '-':zoom(1.25);break;
      case 'a':orient(-5,0);break;
      case 'e':orient(5,0);break;
      case 'r':orient(0,5);break;
      case 'f':orient(0,-5);break;
      case 'home':focusAnchor(choice.value);break;
      default:return;
    }
    event.preventDefault();
  }
  root.addEventListener('keydown',keys,true);
  root.addEventListener('keyup',keys,true);
  root.MassiliaTerrain78=Object.freeze({open,close});
})(globalThis);
