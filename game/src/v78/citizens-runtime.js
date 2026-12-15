// Installed inside the district owner. Only ambient walkers get a pause.
// No positions, routes, clocks or flags are written to persistent state.
window.__SOMA_CITIZENS78__ = (() => {
  const meetings = new Map();
  const rest = new WeakMap();
  const landmarks = new Set(['v52RoadSurvey', 'v52PoiSurvey', 'v52SourceTerminal',
    'terminal', 'memory', 'service', 'repair', 'v51BuildingEntrance']);
  let scene, clock = 0, next = 0;
  const distance = (a, b) => Math.hypot(b.x-a.x, b.z-a.z);
  const wet = () => (currentWeather()?.rain || 0) >= .5;

  function civilian(a) {
    if (!a?.adult || a.name || a.characterId || a.police || a.hidden || a.nightAnchored ||
        a.nightActorId || a.v22ResidentId || a.v26Companion || a.panic > 0) return false;
    const prefix = zone.id + '-';
    return a.id?.startsWith(prefix) &&
      /^(?:(?:v21-)?npc-\d+|v22-ambient-\w+-\d+)$/.test(a.id.slice(prefix.length));
  }

  function release(a) {
    const peer = meetings.get(a)?.peer;
    meetings.delete(a);
    rest.set(a, clock + 16);
    if (peer && meetings.get(peer)?.peer === a) {
      meetings.delete(peer);
      rest.set(peer, clock + 16);
    }
  }

  function pair() {
    // At most three pairs, considered only twice per simulated second.
    const walkers = zone.actors.filter(a => civilian(a) && !meetings.has(a) &&
      !(rest.get(a) > clock) && distance(a, camera) < 48);
    for (const a of walkers) {
      if (meetings.size >= 6) break;
      if (meetings.has(a)) continue;
      let peer, best = 4.1;
      for (const b of walkers) {
        if (a === b || meetings.has(b)) continue;
        const d = distance(a, b);
        if (d < 1.15 || d >= best || onRoad(zone, a.x, a.z, -.2) ||
            onRoad(zone, b.x, b.z, -.2) || onRoad(zone, (a.x+b.x)/2, (a.z+b.z)/2, -.2) ||
            !onSidewalk(zone, a.x, a.z, .35) || !onSidewalk(zone, b.x, b.z, .35) ||
            lineBlocked(a.x, a.z, b.x, b.z)) continue;
        peer = b;
        best = d;
      }
      if (!peer) continue;
      const until = clock + (state.time >= 18 && state.time < 22 ? 9 : 6);
      meetings.set(a, {peer, start:clock, until, turn:0});
      meetings.set(peer, {peer:a, start:clock, until, turn:1});
    }
  }

  function tick(dt) {
    if (scene !== zone || state.driving || zone?.indoor) {
      scene = zone;
      meetings.clear();
      next = clock;
    }
    if (paused || !zone?.actors || zone.indoor || state.driving || !(dt > 0)) return;
    clock += dt;
    const rain = wet();
    for (const [a, m] of meetings) {
      if (m.until <= clock || !civilian(a) || !zone.actors.includes(a) ||
          (m.target && (m.target.hidden || !zone.interactables.includes(m.target))) ||
          (m.peer && (rain || distance(a,m.peer) > (clock-m.start > 2 ? 2.3 : 4.2)))) release(a);
    }
    if (clock >= next) {
      next = clock + .5;
      if (!rain && zone.sidewalks?.length) pair();
    }
  }

  function hold(a, dt) {
    const m = meetings.get(a);
    if (!m || state.driving || scene !== zone || !civilian(a)) return false;
    const p = m.peer || m.target;
    // For a short approach change only the walking intent. Let the existing
    // movement, road, vehicle and crowd checks commit or refuse each step.
    const d = distance(a, p);
    if (m.peer && d > 2.3) {
      const speed = Math.min(.72, (d-2.15)/dt);
      a.vx = speed*(p.x-a.x)/d;
      a.vz = speed*(p.z-a.z)/d;
      return false;
    }
    const angle = Math.atan2(p.x-a.x, p.z-a.z) - a.heading;
    const delta = Math.atan2(Math.sin(angle), Math.cos(angle));
    a.heading += Math.max(-5*dt, Math.min(5*dt, delta));
    a.vx = a.vz = 0;
    a.phase = 0;
    return true;
  }

  // Replace the walk cycle arms during the pause. Two connected segments
  // rotate in the actor's local vertical plane, with the hand at the wrist.
  function arm(g, a, side, coat, skin) {
    const m = meetings.get(a);
    if (!m || scene !== zone || state.driving || (m.peer && distance(a,m.peer) > 2.3)) return false;
    const t = clock - m.start, speaking = Math.floor(t/1.45)%2 === m.turn;
    const point = side === 1 && !!m.target;
    const lift = point ? Math.min(1, t*3, (m.until-clock)*3) :
      side === 1 && speaking && !state.settings?.reduceMotion ? .5-.5*Math.cos(2*Math.PI*t/1.45) : 0;
    const h = a.heading, fx = Math.sin(h), fz = Math.cos(h);
    const right = [fz, 0, -fx];
    const joint = [a.x + side*.39*fz, 1.62, a.z - side*.39*fx];
    function segment(angle, length) {
      const c = Math.cos(angle), s = Math.sin(angle);
      const axis = [-fx*s, c, -fz*s];
      g.obox(joint.map((v,i) => v-axis[i]*length/2), right, axis,
        [fx*c,s,fz*c], .16, length, .17, coat);
      for (let i=0; i<3; i++) joint[i] -= length*axis[i];
    }
    segment(lift*(point ? 1.38 : .38), .34);
    segment(.13 + lift*(point ? 1.43 : 1.35), .32);
    g.cyl(joint[0], joint[1]-.07, joint[2], .085, .15, skin, 8);
    return true;
  }

  function markers(a) {
    const result = [];
    for (const p of zone.interactables || []) {
      if (!landmarks.has(p.type) || p.hidden) continue;
      const label = p.type === 'v52RoadSurvey' ? p.v52Road?.v44Name : p.label;
      const meters = distance(a, p);
      if (!label || label === 'Point d’ancrage' || !(meters >= 4 && meters <= 240)) continue;
      result.push({p, label, meters});
    }
    result.sort((a,b) => a.meters-b.meters);
    return result.filter((m,i) => result.findIndex(q => q.label === m.label) === i).slice(0,3);
  }

  function conversation(a, paragraphs, choices) {
    if (zone.indoor || state.driving || !civilian(a) || distance(a,camera) > 3.2) return;
    const here = zone, m = meetings.get(a), places = markers(a);
    if (m?.peer) paragraphs.unshift('« On se croise toujours ici. Vous voulez un renseignement ? »');
    else if (wet()) paragraphs.unshift('« Je vais filer avant de finir trempé. Vous cherchez quelque chose ? »');
    if (!places.length) return;
    choices.unshift({label:'Demander son chemin', tone:'Quartier', close:false, action() {
      const options = places.map(({p,label,meters}) => ({
        label:label + ' · ' + Math.round(meters) + ' m',
        action() {
          if (zone !== here || !here.actors.includes(a) || !here.interactables.includes(p) ||
              !civilian(a) || state.driving || distance(a,camera) > 3.2) return;
          release(a);
          meetings.set(a, {target:p, start:clock, until:clock+4});
          showBark(a.role, 'Par là, à environ ' + Math.round(meters) + ' m à vol d’oiseau. ' + label + '.', 4);
        }
      }));
      options.push({label:'Merci, je vais me débrouiller.'});
      showDialogue(a.role, [wet() ? '« Vite, avant la prochaine averse. »' :
        state.time < 6 || state.time >= 22 ? '« Même de nuit, je reconnais ce coin. »' :
          '« Je peux vous montrer la direction d’ici. »',
        'Les distances sont à vol d’oiseau. Votre itinéraire reste inchangé.'],
        options, here.title, 'REPÈRES DU QUARTIER');
    }});
  }

  return Object.freeze({tick, hold, arm, conversation});
})();
