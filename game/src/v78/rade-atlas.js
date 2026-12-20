/* Administrative chart for Marseille. All map coordinates are in Lambert-93.
 * The chart never marks a commune as traversable or requests a terrain tile. */
(function(root){
  'use strict';
  const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/\bst(e)?\b/g,(_,e)=>e?'sainte':'saint').replace(/[^a-z0-9]/g,'');
  const box=()=>[Infinity,Infinity,-Infinity,-Infinity];
  function extend(b,x,y){
    b[0]=Math.min(b[0],x); b[1]=Math.min(b[1],y);
    b[2]=Math.max(b[2],x); b[3]=Math.max(b[3],y);
  }
  function contains({polygons,bounds:[w,s,e,n]},x,y){
    if(x<w||x>e||y<s||y>n)return false;
    return polygons.some(poly=>{
      let hit=false;
      for(const ring of poly)for(let i=1;i<ring.length;i++){
        const [u,v]=ring[i-1],[a,b]=ring[i];
        if((v>y)!==(b>y)&&x<u+(a-u)*(y-v)/(b-v))hit=!hit;
      }
      return hit;
    });
  }
  function project(rows,forward){
    const bounds=box();
    const communes=rows.map(({geometry:g,name,code,anchorWGS84,anchorSource})=>{
      const local=box();
      let area=0;
      const polygons=(g.type==='Polygon'?[g.coordinates]:g.coordinates).map(poly=>poly.map((ring,index)=>{
        let twice=0,previous;
        const path=ring.map(p=>{
          const xy=forward(p);
          extend(local,...xy);extend(bounds,...xy);
          if(previous)twice+=previous[0]*xy[1]-previous[1]*xy[0];
          previous=xy;
          return xy;
        });
        area+=(index?-1:1)*Math.abs(twice)/2;
        return path;
      }));
      return {code,name,key:fold(name),polygons,bounds:local,area,anchorWGS84,anchorSource,point:forward(anchorWGS84)};
    }).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
    return {communes,bounds};
  }
  function groupCells(cells,communeAt){
    const groups=new Map();
    for(const {bounds:[w,s,e,n],status} of cells){
      const code=communeAt((w+e)/2,(s+n)/2)?.code;
      if(code){
        if(!groups.has(code))groups.set(code,{complete:0,partial:0,unknown:0});
        groups.get(code)[status]++;
      }
    }
    return groups;
  }
  if(typeof module==='object'&&module.exports)module.exports={fold,contains,project,groupCells};
  if(!root.document)return;
  const $=id=>document.getElementById(id);
  let dialog,openAtlas;
  root.addEventListener('keydown',e=>{
    if(!dialog?.open||!dialog.contains(e.target))return;
    e.stopImmediatePropagation();
    if(e.key==='Escape'){e.preventDefault();dialog.close();}
    else if(e.key==='Enter'&&e.target===$('rade-search78')){
      e.preventDefault();$('rade-list78').querySelector('button')?.click();
    }
  },true);

  function install(){
    const viewer=!!$('soma-viewer-data'),pause=$('pause');
    const trigger=document.createElement('button');
    trigger.id='rade-open78';trigger.type='button';
    trigger.textContent='Atlas • 92 communes';
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.style.cssText='grid-column:1/-1;color:#63f4d0;border:1px solid #37746c;padding:9px 16px;margin-bottom:8px';
    if(viewer)$('map-dialog').querySelector('h2').after(trigger);
    else if(pause){
      const attach=()=>{
        const nav=pause.querySelector('.v66-pause-nav');
        if(nav&&!nav.contains(trigger))nav.append(trigger);
      };
      new MutationObserver(attach).observe(pause,{childList:true,subtree:true});attach();
    }
    function open(code){
      if(!viewer&&!pause?.classList.contains('open'))return false;
      if(!openAtlas)openAtlas=create(viewer);
      openAtlas(code);return true;
    }
    trigger.onclick=()=>open();
    root.MassiliaAtlas78=Object.freeze({open,close:()=>dialog?.close()});
  }
  function create(viewer){
    const raw=JSON.parse($(viewer?'soma-viewer-data':'rade-data78').textContent);
    const {communes,bounds}=project((viewer?raw.territory:raw).communes,root.__SOMA_V53_CORE__.forward);
    const ctx=viewer?root.__SOMA_METRO_VIEWER__.narrowContext():null;
    const style=document.createElement('style');
    style.textContent=`
#rade-atlas78::backdrop{background:#010810cf}
#rade-atlas78{margin:auto;padding:0;inset:0;width:min(1240px,96vw);height:min(820px,94dvh);max-width:96vw;max-height:94dvh;border:1px solid #41746f;background:#08121b;color:#f8f6ea;font:14px/1.45 system-ui;text-align:left;overflow:auto;box-shadow:0 12px 48px #000b}
#rade-atlas78[open]{display:flex;flex-direction:column}
#rade-atlas78 [hidden]{display:none!important}
#rade-atlas78 *{box-sizing:border-box}
#rade-atlas78 button,#rade-atlas78 input{font:600 14px system-ui;color:#f4f4e9;background:#102633;border:1px solid #2a5357;padding:8px 12px;border-radius:4px;letter-spacing:normal;cursor:pointer;min-height:36px;width:auto;text-transform:none}
#rade-atlas78 button:hover,#rade-atlas78 [aria-current=true],#rade-atlas78 #rade-relief78{color:#08121b;background:#63f4d0}
#rade-atlas78 :focus-visible{outline:2px solid #ffb35a;outline-offset:-2px}
#rade-atlas78 button:disabled{opacity:.55;cursor:default}
#rade-atlas78 .r-top{display:flex;align-items:center;justify-content:space-between;padding:10px 18px;font-size:17px;font-weight:700;border-bottom:1px solid #294249}
#rade-atlas78 .r-main{display:grid;grid-template-columns:1fr 320px;min-height:0;flex:1}
#rade-chart78{position:relative;min-width:0;min-height:0;background:radial-gradient(ellipse at center,#15333b,#071321)}
#rade-chart78 canvas{display:block;width:100%;height:100%;position:absolute;inset:0;cursor:grab;touch-action:none;pointer-events:auto}
#rade-chart78 .r-tools{display:flex;gap:4px;position:absolute;left:12px;top:12px}
#rade-atlas78 .r-side{padding:16px;display:flex;flex-direction:column;gap:10px;overflow:auto;border-left:1px solid #294249}
#rade-atlas78 small{display:block;color:#a8c5c7;font:12px/1.45 system-ui}
#rade-atlas78 strong{font:700 23px/1.15 system-ui;display:block;margin:4px 0}
#rade-atlas78 .r-eyebrow{font:600 12px monospace;letter-spacing:1px;color:#63f4d0}
#rade-atlas78 .r-facts{background:#0d202a;padding:10px;border-left:2px solid #ffb35a}
#rade-atlas78 .r-row{display:flex;gap:6px;flex-wrap:wrap}
#rade-atlas78 #rade-search78{width:100%;cursor:text}
#rade-atlas78 #rade-list78{min-height:90px;flex:1;overflow:auto;scrollbar-color:#426068 #08121b}
#rade-atlas78 #rade-list78 button{display:flex;justify-content:space-between;width:100%;background-color:transparent;border:none;border-bottom:1px solid #1a333d;font-size:13px;font-weight:500;gap:8px;text-align:left}
#rade-atlas78 #rade-list78 button:hover,#rade-atlas78 #rade-list78 [aria-current=true]{background:#194542;color:#63f4d0}
@media(max-width:740px){#rade-atlas78 .r-main{display:flex;flex-direction:column;overflow:auto}#rade-chart78{flex:0 0 max(280px,43dvh)}#rade-atlas78 .r-side{overflow:visible}#rade-atlas78 #rade-list78{flex:0 0 170px}}
`;
    document.head.append(style);
    dialog=document.createElement('dialog');
    dialog.id='rade-atlas78';dialog.setAttribute('aria-label','Atlas métropolitain');
    dialog.innerHTML=`<div class="r-top">Aix-Marseille-Provence <button id="rade-close78">Fermer</button></div>
      <div class="r-main"><div id="rade-chart78">
      <canvas aria-label="Contours communaux et cellules de relief en Lambert-93"></canvas>
      <div class="r-tools"><button id="rade-out78" aria-label="Dézoomer">−</button><button id="rade-in78" aria-label="Zoomer">+</button><button id="rade-all78">Métropole</button><button id="rade-focus78">Commune</button></div>
      </div><div class="r-side">
        <div aria-live="polite"><div id="rade-code78" class="r-eyebrow"></div><strong id="rade-name78"></strong>
          <div id="rade-size78"></div><small id="rade-anchor78"></small></div>
        <div class="r-facts"><div id="rade-count78"></div><small id="rade-detail78"></small></div>
        <div class="r-row"><button id="rade-ride78" hidden>Escale au sol</button><button id="rade-relief78" hidden>Relief en 3D</button><button id="rade-go78" hidden>Survoler</button></div>
        <label for="rade-search78" class="r-eyebrow" id="rade-total78"></label>
        <input id="rade-search78" type="search" placeholder="Nom ou code INSEE" autocomplete="off">
        <div id="rade-list78"></div>
        <small>Limites · geo.api.gouv.fr, octobre 2026<br>Localités · © contributeurs OpenStreetMap<br>Surfaces projetées · Lambert-93</small>
      </div></div>`;
    document.body.append(dialog);
    const canvas=dialog.querySelector('canvas'),g=canvas.getContext('2d');
    const search=$('rade-search78'),list=$('rade-list78'),fly=$('rade-go78'),relief=$('rade-relief78');
    let active=communes.find(c=>c.code==='13055'),cells,groups,world;
    let x,y,scale,width,height,base,fitTarget,drag,frame;
    function refresh(){
      if(viewer){
        const index=ctx.index();
        if(!index||!ctx.world()){cells=[];groups=new Map();return;}
        if(world===ctx.world())return;
        world=ctx.world();
        const api=root.__SOMA_WORLD70_INDEX__;
        cells=world.tiles.filter(api.flightLayers).map(t=>({bounds:t.boundsL93,status:api.terrainStatus(t)}));
        groups=groupCells(cells,index.communeAt);
      }else{
        cells=[];
        for(const z of root.__SOMA_V52__?.zones?.().values()||[]){
          const grid=root.__SOMA_TERRAIN56__?.v69?.gridFor(z);
          const bounds=z.v50Record?.boundsL93;
          if(grid&&bounds)cells.push({bounds,status:grid.stats?.noData===0?'complete':grid.stats?.noData?'partial':'unknown'});
        }
        groups=groupCells(cells,(e,n)=>communes.find(c=>contains(c,e,n)));
      }
    }
    const km=value=>(value/1000).toLocaleString('fr-FR',{maximumFractionDigits:2});
    function detail(){
      const {code,name,area,anchorSource,anchorWGS84:[lon,lat],bounds:[w,s,e,n]}=active;
      $('rade-code78').textContent='INSEE · '+code;
      $('rade-name78').textContent=name;
      $('rade-size78').textContent=km(area/1000)+' km² · '+km(e-w)+' × '+km(n-s)+' km';
      $('rade-anchor78').textContent=(anchorSource==='osm-place-node'?'Localité OSM':'Repère dérivé du contour')+' · '+lat.toFixed(5)+'° N, '+lon.toFixed(5)+'° E';
      const {complete=0,partial=0,unknown=0}=groups.get(code)||{},total=complete+partial+unknown;
      $('rade-count78').textContent=(viewer?'Survol • ':'Campagne • ')+total+' cellules de 250 m';
      const destination=ctx?.index()?.destination(code);
      let text='Centres dans la commune · '+(viewer?'indexées':'chargées');
      if(total)text+=`. Complètes ${complete} · partielles ${partial} · indéterminées ${unknown}`;
      if(viewer)text+=destination?.available?(destination.fallback?' · point voisin à '+Math.round(destination.displacementM)+' m':' · repère direct')+' (altitude non vérifiée).':' · destination indisponible.';
      else text+='. Limites sans garantie de passage.';
      $('rade-detail78').textContent=text;
      fly.hidden=!viewer;fly.disabled=!destination?.available;
      $('rade-ride78').hidden=!root.MassiliaEscale78;
      relief.hidden=typeof root.MassiliaTerrain78?.open!=='function';
      for(const btn of list.children)btn.setAttribute('aria-current',String(btn.dataset.code===code));
      redraw();
    }
    function choose(c){active=c;detail();fit(active.bounds);}
    function results(){
      const key=fold(search.value);
      list.replaceChildren();
      for(const c of communes)if(c.key.includes(key)||c.code.includes(key)){
        const button=document.createElement('button');
        const code=document.createElement('span');code.textContent=c.code;
        button.append(c.name,code);button.dataset.code=c.code;
        button.setAttribute('aria-current',String(c===active));
        button.onclick=()=>choose(c);list.append(button);
      }
      $('rade-total78').textContent=list.children.length+' / '+communes.length+' communes';
      if(!list.children.length)list.textContent='Aucun résultat';
    }
    function fit(b){
      fitTarget=b;x=(b[0]+b[2])/2;y=(b[1]+b[3])/2;
      scale=Math.min(Math.max(1,width-36)/(b[2]-b[0]),Math.max(1,height-106)/(b[3]-b[1]));
      redraw();
    }
    function resize(){
      width=canvas.clientWidth;height=canvas.clientHeight;if(!width||!height)return;
      const ratio=Math.min(2,root.devicePixelRatio||1);
      canvas.width=width*ratio;canvas.height=height*ratio;g.setTransform(ratio,0,0,ratio,0,0);
      base=Math.min(Math.max(1,width-36)/(bounds[2]-bounds[0]),Math.max(1,height-106)/(bounds[3]-bounds[1]));
      if(fitTarget)fit(fitTarget);else if(!scale)fit(bounds);else redraw();
    }
    const X=e=>width/2+(e-x)*scale,Y=n=>height/2+(y-n)*scale;
    function zoom(factor,u=width/2,v=height/2){
      fitTarget=null;
      const next=Math.max(base,Math.min(base*180,scale*factor));
      x+=(u-width/2)*(1/scale-1/next);y-=(v-height/2)*(1/scale-1/next);
      scale=next;redraw();
    }
    function redraw(){if(!frame)frame=requestAnimationFrame(draw);}
    function draw(){
      frame=null;if(!dialog.open)return;
      g.clearRect(0,0,width,height);
      const tick=[50,100,250,500,1000,2000,5000,10000,20000,50000].find(v=>v*scale>50)||50000;
      g.fillStyle='#38708436';
      for(let e=Math.floor((x-width/2/scale)/tick)*tick;X(e)<width;e+=tick)g.fillRect(X(e),0,1,height);
      for(let n=Math.floor((y-height/2/scale)/tick)*tick;Y(n)>0;n+=tick)g.fillRect(0,Y(n),width,1);
      const visible=communes.filter(({bounds:[w,s,e,n]})=>X(w)<width&&X(e)>0&&Y(n)<height&&Y(s)>0);
      for(const c of [...visible.filter(c=>c!==active),active]){
        g.beginPath();
        for(const polygon of c.polygons)for(const ring of polygon){
          g.moveTo(X(ring[0][0]),Y(ring[0][1]));
          for(const [e,n] of ring)g.lineTo(X(e),Y(n));
          g.closePath();
        }
        g.fillStyle=c===active?'#206258':'#18313c';g.fill('evenodd');
        g.strokeStyle=c===active?'#63f4d0':'#608088';g.lineWidth=c===active?1.8:.7;g.stroke();
      }
      for(const {bounds:[w,s,e,n],status} of cells){
        if(X(w)>width||X(e)<0||Y(n)>height||Y(s)<0)continue;
        g.fillStyle=({complete:'#ffb35a',partial:'#ed7da1',unknown:'#b2a1ff'})[status];
        const gap=(e-w)*scale>5?1:0;
        g.fillRect(X(w),Y(n),(e-w)*scale-gap,(n-s)*scale-gap);
      }
      const occupied=[],prominent=['13055','13001','13056','13005','13103','13047','13117','84089','13028','13004','13039','83120'];
      for(const c of [active,...visible.filter(c=>prominent.includes(c.code)&&c!==active),...visible.filter(c=>!prominent.includes(c.code)&&c!==active)]){
        const u=X(c.point[0]),v=Y(c.point[1]),a=c===active;
        if(u<0||u>width||v<48||v>height-36)continue;
        g.font=a?'bold 14px system-ui':'12px system-ui';
        const w=g.measureText(c.name).width,h=Math.min(width-w-8,Math.max(8,u+7));
        if(!a&&occupied.some(([l,t,r])=>Math.abs(v-t)<20&&h<r+16&&h+w>l-16))continue;
        occupied.push([h,v,h+w]);
        g.fillStyle=a?'#63f4d0':'#d1e4e6';g.beginPath();g.arc(u,v,a?4:2,0,Math.PI*2);g.fill();
        g.strokeStyle='#061421';g.lineWidth=4;g.strokeText(c.name,h,v+4);g.fillText(c.name,h,v+4);
      }
      g.font='12px system-ui';g.fillStyle='#ddf2f1';
      g.fillText('↑ N',width-36,31);
      g.fillRect(15,height-14,tick*scale,2);g.fillText(tick>=1000?tick/1000+' km':tick+' m',15,height-21);
      const legends=[['#ffb35a','Complète'],['#ed7da1','Partielle'],['#b2a1ff','Inconnue']];
      let right=width-12;
      for(const [color,label] of legends.reverse()){
        if(!cells.some(c=>({complete:'Complète',partial:'Partielle',unknown:'Inconnue'})[c.status]===label))continue;
        right-=g.measureText(label).width+16;
        g.fillStyle=color;g.fillRect(right,height-23,8,8);g.fillText(label,right+13,height-15);
      }
    }
    $('rade-in78').onclick=()=>zoom(1.7);$('rade-out78').onclick=()=>zoom(1/1.7);
    $('rade-focus78').onclick=()=>fit(active.bounds);$('rade-all78').onclick=()=>fit(bounds);
    $('rade-close78').onclick=()=>dialog.close();
    fly.onclick=()=>{if(root.__SOMA_METRO_VIEWER__.teleportCommune(active.code))dialog.close();};
    $('rade-ride78').onclick=()=>root.MassiliaEscale78?.open(active.code);
    relief.onclick=()=>root.MassiliaTerrain78?.open(active.code);
    search.oninput=results;
    canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.25:.8,e.offsetX,e.offsetY);};
    canvas.onpointerdown=e=>{
      if(!e.isPrimary)return;
      canvas.setPointerCapture(e.pointerId);drag={x,y,u:e.offsetX,v:e.offsetY,id:e.pointerId};
    };
    canvas.onpointermove=e=>{
      if(e.pointerId!==drag?.id)return;
      const dx=e.offsetX-drag.u,dy=e.offsetY-drag.v;
      if(!drag.moved&&Math.hypot(dx,dy)<4)return;
      drag.moved=true;fitTarget=null;x=drag.x-dx/scale;y=drag.y+dy/scale;redraw();
    };
    canvas.onpointercancel=()=>{drag=null;};
    canvas.onpointerup=e=>{
      if(e.pointerId!==drag?.id)return;
      if(!drag.moved){
        const picked=communes.find(c=>contains(c,x+(e.offsetX-width/2)/scale,y-(e.offsetY-height/2)/scale));
        if(picked){active=picked;detail();}
      }
      drag=null;
    };
    new ResizeObserver(resize).observe(canvas);
    ctx?.onWorldChange(()=>{if(dialog.open){refresh();detail();}});
    return code=>{
      active=communes.find(c=>c.code===code)||active;
      search.value='';results();refresh();detail();
      if(!dialog.open)dialog.showModal();
      fitTarget=code?active.bounds:bounds;resize();
    };
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});
  else install();
})(globalThis);
