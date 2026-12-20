/* Preserve the mounted HUD, its native menu gates and live readouts. */
(function () {
  'use strict';
  // Small, local linework: each symbol is a mask coloured by its host.
  function glyph(path) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+path+'"/></svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") center / contain no-repeat';
  }
  const pin = glyph('M12 22S4.5 13.8 4.5 9a7.5 7.5 0 0 1 15 0C19.5 13.8 12 22 12 22ZM9.5 9a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0');
  const bag = glyph('M9 6V3h6v3M5 12V9l3-3h8l3 3v3m-14 0h14v9H5zM8 15h8m-7 0v2M2 13v5m20-5v5');
  const cargo = glyph('M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 4.3l9 5V13');
  const frame = glyph('M2 9V5h5m10 0h5v4m0 6v4h-5m-10 0H2v-4m5-3h10M12 9v6');
  const styleText = `
    :is(#v72-hud-layout, #inventory29, #loadout27) {
      --mint:#63f4d0; --sun:#ffb35a; --paper:#fff9e9; --silver:#bad1d2;
      --ink:#08121b; --hair:#7dc8bf54; --pane:linear-gradient(105deg,#08121bf2,#08151ed9);
      --narrow:"Bahnschrift SemiCondensed","Arial Narrow","DejaVu Sans Condensed",system-ui,sans-serif;
      --digits:ui-monospace,"Cascadia Mono",monospace;
      --clip:polygon(0 0,calc(100% - 11px) 0,100% 11px,100% 100%,0 100%);
    }
    #v78-view {display:none}
    /* Keep the native vehicle layout entirely in charge while driving. */
    body.soma-v72 #v72-hud-layout[data-visor78]:not(:has(#vehicleHud.on)) {
      inset:max(12px,env(safe-area-inset-top)) max(18px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left));
      grid-template-columns:clamp(250px,23vw,340px) minmax(0,1fr) clamp(247px,22vw,324px);
      grid-template-rows:auto auto minmax(0,1fr) auto auto;gap:6px 16px;
      color:var(--paper);font-variant-numeric:tabular-nums;
      & .v72-hud-slot {gap:4px}
      & .topbar {
        grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);
        background:linear-gradient(#08121bde,#08121b88,transparent);padding:0 0 7px;gap:12px;
      }
      & .brand {font:900 16px var(--narrow);letter-spacing:.025em;display:flex;align-items:center}
      & .brand::before {
        content:"";height:22px;width:26px;margin-right:9px;background:var(--mint);
        mask:${glyph('M2 18 9 6h5L7 18zm9 0 7-12h4l-7 12zm8 0 3-5')};
      }
      & .brand b {color:var(--sun)}
      & .brand small {font:10px var(--digits);color:var(--silver);margin-left:7px}
      & #cityClock {color:var(--mint);font:600 11px var(--digits);letter-spacing:.08em;
        background:linear-gradient(90deg,transparent,#08121bbc 20% 80%,transparent);border:0;padding:6px 20px}
      & #zoneTitle {font:700 12px/1.25 var(--narrow);color:var(--paper);letter-spacing:.025em}
      & #zoneTitle small {color:var(--silver);font:10px/1.45 var(--digits)}
      & :is(#v44-gps,#v45-route,#v45-tracker,#v34-route-hud,#nightObjective,#trackedObjective) {
        --edge:var(--mint);border:none;border-left:2px solid var(--edge);padding:7px 10px;
        background:linear-gradient(100deg,#08121bef 12%,#08121bc7 84%,#08121b9c);
        color:var(--paper);font:500 12px/1.38 system-ui,sans-serif;box-shadow:none;clip-path:var(--clip);
        backdrop-filter:none;
      }
      & :is(#v44-gps,#v45-route,#v45-tracker) small {color:var(--edge);font:700 10px/1.3 var(--narrow);letter-spacing:.1em}
      & :is(#v44-gps,#v45-route,#v45-tracker) b {
        color:var(--paper);font:750 15px/1.3 var(--narrow);letter-spacing:.01em;white-space:normal;
      }
      & :is(#v44-gps,#v45-route,#v45-tracker) span {color:var(--silver);font:11px/1.28 system-ui,sans-serif}
      & :is(#v44-gps,#v45-route) {position:relative!important;padding-left:40px}
      & :is(#v44-gps,#v45-route)::before {content:"";position:absolute;left:8px;top:11px;width:24px;height:24px;
        background:var(--edge);mask:${pin}}
      & #v45-route {order:-1;--edge:var(--sun)}
      & #v45-route::before {mask:${glyph('M3 12 21 3 13 21l-2-8zM11 13l10-10')}}
      & :is(#nightObjective,#trackedObjective,#v45-tracker,#v34-route-hud) {--edge:var(--sun)}
      & #v45-tracker {gap:1px}
      & #v42-city-hud {font-size:10px;line-height:1.26;padding:6px 10px;background:#08121bcc;color:var(--silver)}
      & #notice {justify-self:center;align-self:center;max-width:95%!important;width:fit-content!important;
        font:600 12px/1.4 system-ui,sans-serif;padding:7px 16px;border-left:2px solid var(--sun);
        background:#08121be8;color:var(--paper);clip-path:var(--clip)}
      & [data-v72-hud-slot="status"] {display:grid;grid-template-columns:1fr 1fr;gap:5px;align-items:center}
      & [data-v72-hud-slot="status"]>* {grid-column:1/-1}
      & #v43-cred {grid-template-columns:1fr auto auto;gap:8px;padding:5px 10px;background:#08121bc9;border:0}
      & #v43-cred span {grid-column:auto;color:var(--mint);font-size:10px}
      & #v43-cred small {font-size:10px;color:var(--silver)}
      & #modeText {color:var(--sun);font:700 13px var(--digits);padding:2px 0}
      & :is(#v34-launcher,#v78-view) {
        grid-column:auto;display:flex;align-items:center;justify-content:center;gap:8px;
        width:100%!important;min-width:0;padding:6px 3px;border:1px solid var(--hair);
        background:#08121bd9;color:var(--paper);font:700 11px var(--narrow);text-transform:uppercase;
        letter-spacing:.065em;cursor:pointer;
      }
      & #v78-view {order:2}
      & :is(#v34-launcher,#v78-view) b {margin:0;font:700 11px var(--digits);color:var(--mint)}
      & :is(#v34-launcher,#v78-view):hover {border-color:var(--mint);background:#10312f}
      & #v45-autosave {text-align:right;border:0;color:var(--silver);padding:5px;background:#08121b9c}
      & #level27 {background:var(--ink);border:0;padding:5px 14px 5px 10px;clip-path:var(--clip)}
      & #level27 b {color:var(--sun);font:700 12px var(--digits)}
      & #level27 span {color:var(--silver)}
      & .stats {border:0;border-left:2px solid var(--mint);background:var(--pane);padding:9px 11px;clip-path:var(--clip)}
      & .bars {gap:4px}
      & .stats .row {grid-template-columns:78px minmax(0,1fr) 54px;gap:6px;
        font:700 10px/1.25 var(--narrow);color:var(--silver);letter-spacing:.055em}
      & .stats .row>b {font:700 11px/1.2 var(--digits);color:var(--paper);text-align:right;letter-spacing:0}
      & .bar {height:5px;background:#849dbe40}
      & .stats .row:nth-child(-n+2) .bar {height:7px;mask:repeating-linear-gradient(90deg,#000 0 calc(10% - 2px), transparent calc(10% - 2px) 10%)}
      & #healthBar {background:var(--mint)}
      & #armorBar {background:#86d6ff}
      & #debtBar {background:var(--sun)}
      & #memoryBar {background:#c0b8ff}
      & #tensionBar {background:#ff8093}
      & .weapon {display:grid;grid-template-columns:1fr auto;gap:3px 16px;align-items:center;
        background:linear-gradient(100deg,#08121ba0,#08121bef);border:0;border-right:2px solid var(--sun);
        padding:9px 11px;box-shadow:none;clip-path:polygon(11px 0,100% 0,100% 100%,0 100%,0 11px)}
      & .weapon strong {font:700 14px/1.15 var(--narrow);color:var(--paper)}
      & .weapon .ammo {grid-area:1/2/3/3;font:700 clamp(20px,1.65vw,26px) var(--digits);letter-spacing:-.06em}
      & .weapon small {font:10px var(--digits);letter-spacing:.1em;color:var(--sun)}
      & #v70-hud {border:0;border-right:2px solid var(--mint);border-radius:0;font-size:11px;line-height:1.3;
        color:var(--silver);background:#08121bd6;text-align:right;padding:7px 10px}
      & #v70-hud b {color:var(--mint)}
      & #v70-hud p {margin:1px 0}
      & #v43-weapon {font-size:10px;color:var(--silver);background:#08121bad}
      & #v43-weapon small {font-size:10px;color:var(--silver)}
      & #stance28 {color:var(--paper)}
      & #v52-hud {padding:5px 10px;text-align:center;background:linear-gradient(90deg,transparent,#08121beb 16% 84%,transparent);
        box-shadow:none;border:0;gap:2px;line-height:1.2}
      & #v52-hud b {font:700 13px/1.3 var(--narrow);color:var(--paper)}
      & #v52-hud span {font:10px/1.25 var(--digits);color:var(--silver)}
      & #v52-hud em {font-size:11px;color:var(--sun)}
      & #terrain56-hud {align-self:center;width:fit-content!important;padding:2px 9px;line-height:1.3;
        border-radius:0;color:var(--silver);background:#08121bd9}
      & #quick28 {grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
      & #quick28 button {text-align:left;padding:5px 7px;line-height:1.2;letter-spacing:0;border:0;
        border-top:1px solid var(--hair);background:#08121bcc;color:var(--silver);font:500 11px/1.22 system-ui,sans-serif}
      & #quick28 button.empty {opacity:.78}
      & #quick28 button b {display:flex;align-items:center;gap:6px;color:var(--mint);font:700 11px var(--digits);margin-bottom:2px}
      & #quick28 button b::before {content:"";width:14px;height:14px;background:currentColor;mask:${glyph('M5 7h14v14H5zM8 3h8v4H8zM9 14h6m-3-3v6')}}
      & #quick28 button:nth-child(2) b::before {mask:${glyph('M4 6 12 2l8 4v7l-8 9-8-9zM8 9l4-2 4 2m-8 4 4 3 4-3')}}
      & #quick28 button:nth-child(3) b::before {mask:${glyph('M6 3h12v18H6zM13 6l-4 7h6l-4 5')}}
      & #quick28 button:nth-child(4) b::before {mask:${glyph('M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3')}}
      & #quick28 button:hover {background:#10312feb;border-color:var(--mint)}
      & #v54-attribution {padding:2px 5px;font:10px/1.35 system-ui,sans-serif;color:var(--silver);background:#08121bd9}
      & #v54-attribution a {color:var(--mint)}
      &[data-visor78="compact"] :is(#v42-city-hud,#v43-cred,#v42-posture-hud,#v43-weapon,#stance28,#v52-hud small,#v45-tracker small) {display:none!important}
      &[data-visor78="compact"] #v45-tracker b {font-size:13px}
      &[data-visor78="compact"] #v70-hud {font-size:10px}
      @media(max-width:1000px) {
        & {inset:10px;grid-template-columns:minmax(0,1fr) minmax(0,1.24fr) minmax(0,1fr);gap:5px}
        & .topbar {grid-template-columns:1fr auto}
        & #zoneTitle {grid-column:1/-1;text-align:left}
        & .stats .row {grid-template-columns:68px minmax(0,1fr) 50px;gap:3px}
        & #quick28 {grid-template-columns:repeat(2,minmax(0,1fr))}
        & #v52-hud {background:#08121bce}
        & .weapon {grid-template-columns:auto;gap:2px}
        & .weapon .ammo {grid-area:auto}
      }
      @media(max-width:700px) {
        & {grid-template-columns:minmax(0,1fr) minmax(0,1fr);
          grid-template-areas:"header header" "navigation status" "alerts alerts" ". ." "vitals combat" "context context" "footer footer";
          grid-template-rows:auto auto auto minmax(0,1fr) auto auto auto}
        & #cityClock {padding:2px;font-size:10px}
        & .brand {font-size:13px}
        & .brand::before,& .brand small {display:none}
        & .stats .row {grid-template-columns:60px minmax(0,1fr) auto;letter-spacing:0}
        & .stats {padding:5px}
        & #v43-cred {grid-template-columns:1fr auto}
        & #v43-cred small {grid-column:1/-1}
        & [data-v72-hud-slot="status"] {grid-template-columns:1fr}
      }
      /* Keep the middle of the first-person view clear on short displays.
         The objective, shortcut glyphs and their live counts remain in place. */
      @media(max-height:740px) {
        &[data-visor78="compact"] {
          & :is(#v52-hud b,#v52-hud span,#terrain56-hud) {display:none!important}
          & #v52-hud {padding:2px 6px;background:transparent;text-shadow:0 1px 3px #000}
          & #quick28 {grid-template-columns:repeat(4,minmax(0,1fr))}
          & #quick28:not(:hover):not(:focus-within) button {font-size:0;min-height:32px;padding:5px 2px}
          & #quick28 button b {justify-content:center;gap:4px;margin:0}
          & :is(#v70-hud,.weapon) {align-self:flex-end;width:fit-content!important;max-width:min(100%,225px)!important}
          & .weapon {grid-template-columns:1fr auto;gap:2px 12px}
          & .weapon .ammo {grid-area:1/2/3/3}
        }
      }
      /* The detailed panel adds an extra row of technical readings. Keep
         its footer and all quick actions inside small landscape windows. */
      @media(min-width:761px) and (max-height:650px) {
        &[data-visor78="full"] {
          zoom:.85;
          & .v72-hud-slot {gap:2px}
          & #quick28 {grid-template-columns:repeat(4,minmax(0,1fr))}
          & :is(#v52-hud,#v70-hud,#v42-city-hud,.stats,.weapon) {padding:4px 7px}
          & .stats .bars {gap:2px}
        }
      }
      @media(prefers-reduced-motion:no-preference) {
        & :is(#v78-view,#quick28 button,#v34-launcher) {transition:background-color .13s,border-color .13s}
        & .bar i {transition:width .1s linear}
      }
    }

    /* Inventory and body equipment only. The native tabs, controls, balances
       and the owner of each modal keep their normal lifecycle. */
    body.soma-v34 :is(#inventory29,#loadout27) {
      background:radial-gradient(ellipse at 52% 20%,#0e25348c,#02090fdf);
      & .panel {
        position:relative;max-height:92dvh;width:min(1100px,94vw);padding:clamp(16px,3vw,38px);
        color:var(--paper);scrollbar-color:#69ccbc #112331;scrollbar-width:thin;
        border:1px solid var(--hair);border-top:2px solid var(--mint);
        background:
          radial-gradient(ellipse at right top,#12443c66,transparent 56%),
          linear-gradient(120deg,#0d2029f7,#08121bfa 58%);
        clip-path:polygon(0 0,calc(100% - 23px) 0,100% 23px,100% 100%,23px 100%,0 calc(100% - 23px));
      }
      & h2 {
        display:flex;align-items:center;gap:16px;font:900 clamp(23px,3vw,36px)/1.12 var(--narrow);
        letter-spacing:-.03em;color:var(--paper);margin:0;text-transform:uppercase;
      }
      & h2::before {content:"";flex:0 0 1.2em;height:1.2em;background:var(--mint);mask:${bag}}
      & h2::after {content:"";flex:1;height:13px;margin-left:3%;opacity:.58;
        background:repeating-linear-gradient(-60deg,var(--mint) 0 2px,transparent 2px 7px);
        mask:linear-gradient(90deg,transparent,#000)}
      & h3 {color:var(--mint);font:700 15px var(--narrow);letter-spacing:.08em;text-transform:uppercase}
      & p.panel-intro {font:14px/1.5 system-ui,sans-serif;max-width:76ch;margin:12px 0 18px;color:var(--silver)}
      & :is(.v29-summary,.v27-summary) {background:#061119bf;border:0;border-left:2px solid var(--mint);
        padding:14px 18px;margin:0 0 18px;clip-path:var(--clip)}
      & .v29-summary {display:grid;grid-template-columns:1.1fr 1fr 1fr;gap:clamp(12px,3vw,40px)}
      & .v29-summary b {display:none}
      & .v29-summary span {font:600 13px/1.6 var(--narrow);color:var(--paper)}
      & .v29-summary label {color:var(--silver);font:600 12px var(--narrow);text-transform:uppercase;letter-spacing:.04em}
      & .v29-summary strong {float:right;color:var(--paper);font:700 12px var(--digits);text-transform:none;letter-spacing:0}
      & meter {width:100%;height:8px;display:block;margin-top:8px;background:#203842;border:0;
        mask:repeating-linear-gradient(90deg,#000 0 calc(5% - 2px), transparent calc(5% - 2px) 5%)}
      & meter::-webkit-meter-bar {height:8px;background:#203842;border:0;border-radius:0}
      & meter::-webkit-meter-optimum-value {background:var(--mint)}
      & meter::-webkit-meter-suboptimum-value {background:var(--sun)}
      & :is(select,button) {border:1px solid var(--hair);background:#0c222a;color:var(--paper);min-height:36px;
        padding:9px 14px;font:700 12px var(--narrow);letter-spacing:.04em}
      & :is(select,button):disabled {color:#a7bbc0;background:#0b171d;cursor:not-allowed}
      & :is(select,button):focus-visible {outline:2px solid var(--sun);outline-offset:2px}
      & :is(select,button):hover:not(:disabled) {border-color:var(--mint);background:#163b39;color:var(--paper)}
      & .v29-tabs {gap:5px;border-bottom:1px solid var(--hair);padding-bottom:8px}
      & .v29-tabs button {display:flex;align-items:center;gap:8px;text-transform:uppercase;padding:9px 16px;
        color:var(--silver);background:transparent;border:0}
      & .v29-tabs button::before {content:"";width:19px;height:19px;background:currentColor;mask:${bag}}
      & .v29-tabs [data-v29-tab="stash"]::before {mask:${cargo}}
      & .v29-tabs [data-v29-tab="loadout"]::before {mask:${frame}}
      & .v29-tabs [data-v29-tab="blueprints"]::before {mask:${glyph('M4 4h16v16H4zM8 8h8v8M8 13v3h3M2 8h3m11 11v3M2 16h3m11-14v3')}}
      & .v29-tabs button.active {color:var(--ink);background:var(--mint);clip-path:var(--clip)}
      & :is(.v29-item-list,.v29-recipes,.v29-blueprints,.v29-loadout,.v27-loadout-grid) {
        display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,264px),1fr));gap:10px;
      }
      & article {min-width:0;padding:16px;align-content:start;
        background:linear-gradient(125deg,#142c36c9,#0d1d27);border:1px solid #70a6b141;overflow-wrap:anywhere}
      & article:not(:has(button)) {grid-template-columns:1fr}
      & article :is(div,select) {min-width:0;max-width:100%}
      & article b {font:700 16px/1.2 var(--narrow);color:var(--paper)}
      & article small {font:11px/1.55 var(--digits);color:var(--mint);margin:6px 0}
      & article p {font:13px/1.5 system-ui,sans-serif;color:var(--silver)}
      & article:is(.active,.owned) {border-left:3px solid var(--mint)}
      & .actions {justify-content:flex-end;margin:20px 0 0}
      & .actions button {padding:10px 25px;color:var(--sun);border-color:#ffb35aa1}
      @media(max-width:780px) {
        & .v29-summary {grid-template-columns:1fr}
        & .v29-tabs button {padding:8px;gap:5px;font-size:11px}
        & article:has(button) {grid-template-columns:1fr}
      }
      @media(prefers-reduced-motion:no-preference) {
        & .panel {animation:visor-in78 .16s ease-out}
        & :is(article,button) {transition:background-color .15s,border-color .15s}
        & article:hover {border-color:#63f4d0b0}
      }
    }
    body.soma-v34 #loadout27 .panel h2::before {mask:${frame}}
    @keyframes visor-in78 {from{opacity:.25;translate:0 6px}to{opacity:1;translate:0 0}}
  `;

  function install() {
    const layout = document.getElementById('v72-hud-layout');
    const slot = layout?.querySelector('[data-v72-hud-slot="status"]');
    if (!slot || layout.dataset.visor78) return;
    const style = document.createElement('style');
    style.id = 'v78-visor-style';
    style.textContent = styleText;
    document.head.appendChild(style);
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.id = 'v78-view';
    toggle.setAttribute('aria-keyshortcuts', 'End');
    toggle.innerHTML = '<b>Fin</b><span></span>';
    slot.appendChild(toggle);
    function setDetailed(enabled) {
      layout.dataset.visor78 = enabled ? 'full' : 'compact';
      toggle.lastElementChild.textContent = enabled ? 'Alléger' : 'Détails';
      toggle.title = enabled ? 'Alléger la visière' : 'Afficher les détails de la visière';
    }
    function switchMode() {
      setDetailed(layout.dataset.visor78 === 'compact');
    }
    setDetailed(false);
    toggle.addEventListener('click', switchMode);
    window.addEventListener('keydown', event => {
      if (event.key !== 'End' || event.defaultPrevented || event.repeat ||
          event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
          event.target?.isContentEditable || event.target?.closest?.('input,textarea,select') ||
          document.querySelector('.modal.open,body.v34-menu-open,#vehicleHud.on') ||
          (typeof paused !== 'undefined' && paused) || !toggle.getClientRects().length) return;
      event.preventDefault();
      switchMode();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, {once:true});
  else install();
})();
