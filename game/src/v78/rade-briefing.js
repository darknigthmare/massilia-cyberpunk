/* Read the authored missions and their existing proof records. No parallel quest state. */
const v78Status43 = {locked:'Verrouillé', available:'Disponible', active:'En cours', return:'À remettre', done:'Clos'};
const v78Types43 = {combat:'Combat', infiltration:'Infiltration', recovery:'Récupération'};
const v78Text43 = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function v78Desk43(kind, item) {
  if (kind === 'story') return WORLD.zones['station-interiorA'];
  const boards = Object.values(WORLD.zones).filter(z => z.type === 'social' && z.district === item.district);
  return boards.length === 1 ? boards[0] : null;
}

function v78Access43(kind, item, record) {
  if (record.status === 'done') return record.paid ? 'Remise enregistrée et paiement effectué.' : 'Paiement non confirmé.';
  if (record.status === 'return') return 'Rapportez la preuve au mandant pour toucher votre prime.';
  if (record.status === 'active') {
    const stage = kind === 'story' ? item.steps[record.step] : item;
    if (['channel', 'recovery', 'infiltration'].includes(stage?.kind || stage?.type))
      return 'À pied, gardez le dispositif en vue. Une interruption oblige à recommencer la manipulation.';
    if (stage?.kind === 'choice') return 'Une fois validée, votre décision restera inscrite dans le dossier.';
    return 'Après la dernière neutralisation, approchez-vous à pied du dispositif pour relever la preuve.';
  }
  if (kind === 'story') {
    const previous = V43_STORY[v43StoryIndex(item.id) - 1];
    if (!v43StoryUnlocked(item.id))
      return previous ? 'Clôturez d’abord « ' + previous.title + ' ».' : 'Terminez d’abord la Charte des accès.';
    if (v43ActiveStory()) return 'Clôturez l’histoire en cours avant d’en ouvrir une autre.';
  } else if (v43ActiveGigs().length >= 3) return 'Trois mandats en cours. Remettez-en un avant de signer.';
  return '';
}

function v78Progress43(kind, item, record) {
  const count = kind === 'story' ? item.steps.length : 1;
  const signed = ['active', 'return', 'done'].includes(record.status);
  const proof = kind === 'story' ? Math.min(count, Math.max(0, Math.trunc(record.step) || 0))
    : Number(['return', 'done'].includes(record.status));
  // The field evidence and the paid hand-in are separate milestones.
  const paid = record.status === 'done' && record.paid;
  const completed = signed ? proof + Number(paid) : 0;
  const total = count + 1;
  return {completed, total, percent:Math.floor(completed * 100 / total), paid};
}

function v78Down43(encounter) {
  // zoneCombatState() creates missing records. Browsing must never do that.
  const saved = window.__SOMA_V32__?.getState?.()?.zoneCombat?.[encounter.zone]?.enemies;
  let down = 0;
  for (let i = 0; i < encounter.count; i++) {
    const id = 'v43-' + encounter.owner + '-' + i;
    const here = zone?.id === encounter.zone;
    const enemy = here ? zone.robots.find(q => q.id === id && q.v43Owner === encounter.owner) : saved?.[id];
    if (Number.isFinite(enemy?.health) && enemy.health <= 0 &&
        (here ? enemy.v32DownHandled : enemy.downHandled) === true) down++;
  }
  return down;
}

function v78Stage43(kind, item, record, stage, index) {
  const story = kind === 'story';
  const type = story ? stage.kind : item.type;
  const current = record.status === 'active' && (!story || record.step === index);
  const owner = story ? 'story-' + item.id + '-' + index : 'gig-' + item.id;
  const fight = v76Encounters.find(e => e.owner === owner && e.zone === stage.zone);
  const lines = [];
  if (type === 'choice') {
    const chosen = stage.choices.find(([id]) => id === record.choice);
    if (index < record.step) lines.push(chosen ? 'Décision consignée · ' + chosen[1] : 'Décision non renseignée.');
    else lines.push('Sur place, appuyez sur E pour ouvrir le dialogue.', ...stage.choices.map(([,label]) => '› ' + label));
  } else if (['combat','fight','boss'].includes(type)) {
    if (fight) {
      const targets = fight.count === 1 ? 'cible' : 'cibles';
      lines.push(current ? 'Neutralisations confirmées · ' + v78Down43(fight) + ' / ' + fight.count :
        'Neutralisation de ' + fight.count + ' ' + targets + '.');
    }
    lines.push('Validez ensuite la preuve sur le dispositif avec E.');
  } else {
    if (type === 'infiltration') lines.push('Évitez les gardes ou neutralisez-les. Seule la copie est exigée.');
    const duration = story ? stage.duration || 2.4 : type === 'recovery' ? 1.25 : 2.45;
    lines.push('Maintenez E pendant ' + String(duration).replace('.', ',') + ' s sans bouger, tirer ou subir de dégâts.');
  }
  return {label:story ? stage.label : {combat:'Relever la preuve de terrain', recovery:'Récupérer la cache',
    infiltration:'Copier les données du terminal'}[type], place:WORLD.zones[stage.zone]?.title || 'Lieu non renseigné', lines};
}

function v78File43(kind, item) {
  const story = kind === 'story';
  const record = story ? v43StoryState(item.id) : v43GigState(item.id);
  const desk = v78Desk43(kind, item);
  const access = v78Access43(kind, item, record);
  const place = story ? 'Station Zéro · intérieur A' : desk?.title || 'Lieu de remise non confirmé';
  const counter = story ? 'Table de campagne' : 'Borne de mandats';
  const tasks = (story ? item.steps : [item]).map((stage, i) => v78Stage43(kind, item, record, stage, i));
  tasks.push({label:'Remettre le dossier', place, lines:[counter + ' · ' + (story ? 'Clore' : 'Remettre') + ' avec E sur place.']});
  return {
    ...v78Progress43(kind, item, record), tasks, desk, status:record.status,
    contact:story ? item.contact : 'Réseau des fixeurs',
    situation:story ? item.intro.join(' ') : item.brief,
    district:D[item.district]?.name || item.district,
    instructions:access || 'Acceptez sur place avec E.',
    office:counter + ' · ' + place,
    canPlot:!!desk && !access && !record.paid && record.status === 'available' && zone?.id !== desk.id,
    xp:story ? 180 : 80, rep:story ? 3 : item.rep
  };
}

function v78Plot43(kind, item, message) {
  const file = v78File43(kind, item);
  const city = window.__SOMA_V45__;
  if (!file.canPlot || !city?.setDestination?.(file.desk.id, file.office, false)) {
    message.textContent = 'Tracé indisponible depuis ce secteur. Votre destination est conservée.';
    return;
  }
  closeModals();
  announce('GPS · ' + file.office, 3);
}

function v78Read43(root, kind, item, card, button) {
  const file = v78File43(kind, item);
  const esc = v78Text43;
  const detail = document.createElement('section');
  detail.className = 'v78-brief';
  detail.setAttribute('aria-labelledby', 'v78-brief-title');
  const current = ['active', 'return'].includes(file.status);
  const next = current ? file.tasks[file.completed] : null;
  const bar = file.completed + ' / ' + file.total + ' validations · ' + file.percent + ' %';
  const actions = card.querySelector('footer');
  const grid = root.querySelector('.v43-card-grid');
  const head = root.querySelector('.v43-career-head');
  detail.innerHTML = `
    <div class="v78-brief-nav">
      <button type="button" data-rade-back>← Retour à la liste</button>
      <span>${v78Status43[file.status]}　//　${esc(file.district)}</span>
    </div>
    <header>
      <small>${esc(file.contact)}</small>
      <h3 id="v78-brief-title">${esc(item.title)}</h3>
      <p>${esc(file.situation)}</p>
    </header>
    <div class="v78-brief-grid">
      <div>
        <h4>Preuves et remise　·　${bar}</h4>
        <progress value="${file.completed}" max="${file.total}" aria-label="Validations">${bar}</progress>
        <ol>${file.tasks.map((task, i) => `
          <li ${i < file.completed ? 'data-validated' : next === task ? 'aria-current="step"' : ''}>
            <small>${i < file.completed ? 'Validé' : next === task ? 'Maintenant' : 'Étape ' + (i + 1)}　/　${esc(task.place)}</small>
            <b>${esc(task.label)}</b>
            ${task.lines.map(line => '<p>' + esc(line) + '</p>').join('')}
          </li>`).join('')}</ol>
      </div>
      <aside>
        <h4>${file.paid ? 'Dossier clos' : next && file.status === 'active' ? 'Objectif actuel' : 'Point de contact'}</h4>
        <strong>${esc(next && file.status === 'active' ? next.place : file.office)}</strong>
        <p>${esc(file.instructions)}</p>
        <div class="v78-brief-actions">${file.canPlot ? '<button type="button" data-rade-plot>Tracer vers le mandant</button>' : ''}</div>
        <p role="status">${file.canPlot || current ? 'Tracer remplace la destination GPS si un trajet existe.' : ''}</p>
        <h4>Prime de base　//　${file.paid ? 'Versée' : 'À la remise'}</h4>
        <dl>
          <dt>Crédits</dt><dd>${item.reward} CR</dd>
          <dt>Expérience</dt><dd>${file.xp} XP</dd>
          <dt>Crédibilité</dt><dd>+${item.cred}</dd>
          <dt>Réputation locale</dt><dd>+${file.rep}</dd>
        </dl>
        <p>Les bonus et plafonds s’appliquent à la remise. Un seul paiement par dossier.</p>
      </aside>
    </div>`;
  const controls = detail.querySelector('.v78-brief-actions');
  // Move the original controls with their handlers. No duplicated tracking or GPS commands.
  for (const action of actions.querySelectorAll('button')) controls.append(action);
  detail.querySelector('[data-rade-plot]')?.addEventListener('click', () =>
    v78Plot43(kind, item, detail.querySelector('[role=status]')));
  grid.hidden = head.hidden = true;
  root.append(detail);
  const back = detail.querySelector('[data-rade-back]');
  back.onclick = () => {
    for (const action of controls.querySelectorAll('[data-v43-track],[data-v77-trace]')) actions.append(action);
    detail.remove();
    grid.hidden = head.hidden = false;
    button.focus();
  };
  back.focus();
  detail.scrollIntoView({block:'start'});
}

function v78Briefings43(root, tab) {
  if (tab !== 'story' && tab !== 'gigs') return;
  const story = tab === 'story';
  const kind = story ? 'story' : 'gig';
  const items = story ? V43_STORY : V43_GIGS;
  if (!document.getElementById('v78-rade-style')) {
    const style = document.createElement('style');
    style.id = 'v78-rade-style';
    style.textContent = `
      #v43Career .v43-card-grid[hidden],#v43Career .v43-career-head[hidden]{display:none!important}
      #v43Career .v43-card{align-content:start;min-width:0}
      #v43Career .v43-card[data-status=locked]{opacity:1;border-style:dashed}
      #v43Career .v43-card footer{flex-wrap:wrap}
      #v43Career .v43-card footer span{flex:1;min-width:min(100%,160px);color:#ffc480}
      #v43Career [data-rade-file],#v43Career .v78-brief button{
        padding:9px 13px;background:#0e302f;color:#89ffe0;border:1px solid #498e83;
        font:700 13px Arial,sans-serif;min-height:40px
      }
      #v43Career [data-rade-file]{display:flex;justify-content:space-between;align-items:center;text-align:left;gap:8px}
      #v43Career [data-rade-file] span{font:12px monospace}
      #v43Career :is([data-rade-file],.v78-brief button):is(:hover,:focus-visible){
        outline:2px solid #ffbc70;outline-offset:1px
      }
      #v43Career .v78-brief{scroll-margin-top:14px;color:#f3f5e9;font:15px/1.45 Arial,sans-serif;overflow-wrap:anywhere}
      #v43Career .v78-brief :is(small,h4,.v78-brief-nav span){
        display:block;color:#78efd1;font:700 12px/1.5 monospace;text-transform:uppercase;letter-spacing:.045em
      }
      #v43Career .v78-brief-nav,#v43Career .v78-brief-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
      #v43Career .v78-brief-nav{justify-content:space-between}
      #v43Career .v78-brief header{background:linear-gradient(105deg,#163d41,#07161f);padding:16px;
        margin:12px 0 18px;border-left:3px solid #78efd1}
      #v43Career .v78-brief h3{margin:4px 0;font:700 clamp(22px,3vw,32px) Arial,sans-serif;color:inherit}
      #v43Career .v78-brief h4{margin:0 0 9px}
      #v43Career .v78-brief p{color:#c3d6dc;font:14px/1.45 Arial,sans-serif;margin:4px 0;max-width:85ch}
      #v43Career .v78-brief-grid{display:grid;grid-template-columns:1.75fr 1fr;gap:22px}
      #v43Career .v78-brief progress{width:100%;height:5px;display:block;accent-color:#69f2ce;border:0}
      #v43Career .v78-brief progress::-webkit-progress-bar{background:#35515a}
      #v43Career .v78-brief progress::-webkit-progress-value{background:#69f2ce}
      #v43Career .v78-brief ol{padding:0;list-style:none;margin:10px 0}
      #v43Career .v78-brief li{padding:10px 14px;border-left:2px solid #42626c;background:#0b1c26;margin:5px 0}
      #v43Career .v78-brief li small{color:#a1b7c5}
      #v43Career .v78-brief li[data-validated]{border-color:#69f2ce}
      #v43Career .v78-brief li[data-validated] small{color:#69f2ce}
      #v43Career .v78-brief li[aria-current]{background:#352a20;border-color:#ffc480}
      #v43Career .v78-brief li[aria-current] small{color:#ffc480}
      #v43Career .v78-brief aside{padding:16px;background:#06131d;align-self:start;border:1px solid #30515b}
      #v43Career .v78-brief-actions:not(:empty){margin-top:12px}
      #v43Career .v78-brief [role=status]{font-size:13px;color:#ffc480;margin-bottom:20px}
      #v43Career .v78-brief dl{display:grid;grid-template-columns:1fr auto;gap:5px}
      #v43Career .v78-brief dd{margin:0;color:#ffca91;text-align:right;font:700 15px monospace}
      @media(max-width:760px){
        #v43Career :is(.v43-card-grid,.v78-brief-grid){grid-template-columns:minmax(0,1fr)}
        #v43Career .v78-brief aside{grid-row:1}
      }`;
    document.head.append(style);
  }
  root.querySelectorAll('.v43-card').forEach((card, i) => {
    const item = items[i];
    const record = story ? v43StoryState(item.id) : v43GigState(item.id);
    const progress = v78Progress43(kind, item, record);
    const status = card.querySelector('footer span');
    const step = story && record.status === 'active' && item.steps[record.step];
    status.textContent = v78Status43[record.status] + ' · ' + (step ? step.label : item.reward + ' CR de base');
    if (!story) card.querySelector('header small').textContent = v78Types43[item.type];
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.radeFile = kind + ':' + item.id;
    button.setAttribute('aria-label', 'Fiche de terrain · ' + item.title);
    button.innerHTML = 'Fiche de terrain <span>' + progress.percent + ' %　→</span>';
    button.onclick = () => v78Read43(root, kind, item, card, button);
    card.querySelector('footer').before(button);
  });
}
