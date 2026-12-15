/* A trip to the campaign garage. Keep the existing vehicle, fleet and on-foot save. */
(() => {
  'use strict';
  const garage = 'port-garage';
  const bikeId = 'port-garage-pilot-streetBike';
  const unavailable = 'La moto est indisponible au dépôt.';
  const findBike = target => target.vehicles.find(v => v.id === bikeId);
  const engaged = records => Object.values(records || {}).some(r => ['active', 'return'].includes(r?.status));

  function refusal() {
    const map = window.__SOMA_EXPLORE62__;
    const travel = map?.departure78?.();
    if (!map?.ready || !travel || travel.busy || window.__SOMA_GROUP64__?.status().busy)
      return 'Attendez la fin de la transition en cours.';
    if (!travel.alive) return 'Reprenez vos forces avant le départ.';
    if (travel.driving) return 'Descendez de votre véhicule avant de partir.';
    if (travel.combat || travel.pursuit) return 'Rejoignez un endroit calme et attendez la fin de l’alerte.';
    const city = window.__SOMA_V45__?.state();
    const jobs = window.__SOMA_V43__?.state();
    if (travel.mission || window.V78Civic?.snapshot().objective ||
        [state.contracts, city?.calls, city?.operations, jobs?.story, jobs?.gigs].some(engaged))
      return 'Terminez l’activité en cours avant de partir.';
    const target = WORLD.zones[garage];
    if (!target) return unavailable;
    // Unvisited zones are built only after explicit confirmation.
    if (!target.static) return '';
    const bike = findBike(target);
    if (!bike || bike.kind !== 'streetBike' || !bike.pilotable || bike.hidden || bike.disabled ||
        bike.ai || !(bike.condition > 0) || Math.abs(bike.speed || 0) > .45 ||
        vehicleBlockedAt(bike, bike.x, bike.z, bike.heading, bike.id, target, bike.y || 0)) return unavailable;
    if (map.hostile(target, bike.x, bike.z, 24)) return 'Le dépôt n’est pas sûr pour le moment.';
    return '';
  }

  function arrival(target, bike) {
    // Match the native pedestrian clearance, but test it in the destination
    // before changing zones. A neighbouring trike may block one side.
    const boxes = target.vehicles.filter(v => v !== bike && !v.hidden).map(v => {
      const spec = vehicleSpec(v);
      return orientedAabb(v.x, v.z, spec.width, spec.length, v.heading || 0);
    });
    // Same path samples as lineBlocked(), which only accepts the current zone.
    function clearPath(x, z) {
      const dx = bike.x - x, dz = bike.z - z;
      const steps = Math.ceil(Math.hypot(dx, dz) / .6);
      for (let i = 1; i < steps; i++)
        if (blocked(target, x + dx * i / steps, z + dz * i / steps, .08) ||
            boxes.some(b => x + dx * i / steps >= b.x0 && x + dx * i / steps <= b.x1 &&
                            z + dz * i / steps >= b.z0 && z + dz * i / steps <= b.z1)) return false;
      return true;
    }
    const shoulder = rightVec(bike.heading);
    const forward = headingVec(bike.heading);
    for (const [side, along] of [[1.25, 0], [-1.25, 0], [1.25, 1.4], [1.25, -1.4],
                                  [-1.25, 1.4], [-1.25, -1.4], [0, 2.5], [0, -2.5]]) {
      const x = bike.x + shoulder.x * side + forward.x * along;
      const z = bike.z + shoulder.z * side + forward.z * along;
      if (!blocked(target, x, z, .45) && clearPath(x, z) &&
          !target.actors.some(actor => Math.hypot(x - actor.x, z - actor.z) < 1) &&
          !boxes.some(b => x + .4 > b.x0 && x - .4 < b.x1 && z + .4 > b.z0 && z - .4 < b.z1))
        return {x, z, yaw: Math.atan2(bike.x - x, bike.z - z)};
    }
    return null;
  }

  function board() {
    const target = WORLD.zones[garage];
    if (!target.static) buildZone(target);
    const reason = refusal();
    if (reason) return reason;
    const pose = arrival(target, findBike(target));
    if (!pose || !enterZone(garage, null, pose)) return 'Aucun accès libre près de la moto.';
    const bike = findBike(target);
    // interactionVisible() counts the bike itself as an obstruction. Verify the
    // approved approach still matches the native landing and the bike is alone.
    if (zone !== target || !bike || Math.hypot(camera.x - pose.x, camera.z - pose.z) > .05 ||
        Math.hypot(camera.x - bike.x, camera.z - bike.z) > 3.2 ||
        !enterVehicle(bike))
      return 'Vous êtes au dépôt, à pied. Approchez de la moto pour monter.';
    closeModals();
    return '';
  }

  function install() {
    const nav = document.querySelector('#pause .v66-pause-nav');
    if (!nav) return false;
    const style = document.createElement('style');
    style.textContent = `
      #pause #v78-cigale-go {
        grid-column:1/-1; display:flex; align-items:center; gap:14px; padding:9px 16px;
        min-height:46px; background:linear-gradient(100deg,#153f42,#10232c)!important;
        color:#fff9e9; border:1px solid #65dbc28a!important; text-align:left; font:700 15px Arial,sans-serif;
      }
      #v78-cigale-go svg {width:52px;color:#67f6d4}
      #v78-cigale-go span {margin-left:auto;color:#ffb35a;font-size:21px}
      #v78-cigale-access {z-index:1400;background:#030a13cf}
      #v78-cigale-access article {
        width:min(490px,94vw);max-height:90dvh;overflow:auto;box-sizing:border-box;
        padding:clamp(18px,4vw,36px);background:linear-gradient(140deg,#16383e,#08121b 60%);
        border:1px solid #40837f;border-top:3px solid #67f6d4;color:#fff9e9;font:16px/1.5 Arial,sans-serif;
      }
      #v78-cigale-access small {font:700 12px monospace;letter-spacing:.1em;color:#67f6d4}
      #v78-cigale-access h2 {margin:10px 0;font:800 30px Arial,sans-serif;color:inherit}
      #v78-cigale-access [role=status] {color:#ffbf78}
      #v78-cigale-access footer {display:flex;flex-wrap:wrap;gap:8px;margin-top:24px}
      #v78-cigale-access button {padding:12px;border:1px solid #65dbc2;background:#091921;color:white;
        min-height:46px;font:700 15px Arial,sans-serif;flex:auto}
      #v78-cigale-access button[data-cigale-board]:enabled {background:#67f6d4;color:#061518}
      #v78-cigale-access button:disabled {opacity:.55}
      #v78-cigale-access button:enabled:is(:hover,:focus-visible),#pause #v78-cigale-go:is(:hover,:focus-visible)
        {outline:2px solid #ffbf78;outline-offset:2px}
    `;
    document.head.append(style);
    const go = document.createElement('button');
    go.type = 'button';
    go.id = 'v78-cigale-go';
    go.setAttribute('aria-haspopup', 'dialog');
    go.innerHTML = `<svg aria-hidden="true" viewBox="0 0 64 32" fill="none" stroke="currentColor" stroke-width="2.8">
      <circle cx="11" cy="21" r="8"/><circle cx="53" cy="21" r="8"/>
      <path d="M11 21L25 11H15L7 7M11 21H32L45 9L35 7L25 11L31 21M53 21L41 3H35"/>
    </svg>Moto du port<span aria-hidden="true">→</span>`;
    nav.prepend(go);
    const dialog = document.createElement('section');
    dialog.id = 'v78-cigale-access';
    dialog.className = 'modal';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'v78-cigale-title');
    dialog.setAttribute('aria-describedby', 'v78-cigale-trip v78-cigale-status');
    dialog.innerHTML = `<article>
      <small>PORT　//　DÉPÔT DES REMORQUEURS</small>
      <h2 id="v78-cigale-title">Moto du port</h2>
      <p id="v78-cigale-trip">Vous rejoindrez la moto dans le port fictif de la campagne. Votre position y sera sauvegardée.</p>
      <p id="v78-cigale-status" role="status"></p>
      <footer><button type="button" data-cigale-back>Retour</button>
      <button type="button" data-cigale-board>Rejoindre la moto</button></footer>
    </article>`;
    document.body.append(dialog);
    const back = dialog.querySelector('[data-cigale-back]');
    const confirm = dialog.querySelector('[data-cigale-board]');
    let origin, session;
    function render(reason) {
      dialog.querySelector('[role=status]').textContent = reason || 'Z / W　Accélérer　　 E　Descendre';
      confirm.disabled = !!reason;
      (reason ? back : confirm).focus();
    }
    go.addEventListener('click', () => {
      if (!paused || !go.closest('#pause.open')) return;
      origin = zone;
      session = state;
      openModal(dialog.id);
      render(refusal());
    });
    back.addEventListener('click', () => {
      if (!dialog.classList.contains('open')) return;
      openModal('pause');
      queueMicrotask(() => go.focus());
    });
    confirm.addEventListener('click', () => {
      if (!paused || !dialog.classList.contains('open') || confirm.disabled) return;
      if (zone !== origin || state !== session) return render('La partie a changé. Revenez au menu de pause.');
      const reason = refusal() || board();
      if (reason) render(reason);
    });
    return true;
  }
  if (!install()) {
    const observer = new MutationObserver(() => { if (install()) observer.disconnect(); });
    observer.observe(document.querySelector('#pause'), {childList:true, subtree:true});
  }
})();
