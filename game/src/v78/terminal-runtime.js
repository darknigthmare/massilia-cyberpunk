/* The native menu owns the buttons, saves and modals. Only decorate its final layout. */
(() => {
  'use strict';
  const wordmark = `<svg aria-hidden="true" focusable="false" viewBox="0 0 490 138" fill="currentColor">
    <g transform="translate(15 0) skewX(-9)" fill-rule="evenodd">
      <path d="M7 0H107L104 21H29V34H95L107 46V78L95 90H0L3 68H78V55H13L0 42V8Z"/>
      <path d="M131 0H217L229 12V77L216 90H131L118 77V13ZM147 22V68H200V22Z"/>
      <path d="M241 90V0H275L308 42L341 0H374V90H345V34L309 78H306L270 34V90Z"/>
      <path d="M380 90L420 0H455L491 90H460L454 73H417L410 90ZM424 53H447L436 23Z" transform="translate(21 0) scale(.95 1)"/>
    </g>
    <g fill="#67f6d4"><path d="M3 112H50L39 132H0ZM56 112H71L60 132H45ZM77 112H92L81 132H66Z"/>
    <path d="M399 112H414L403 132H388ZM420 112H435L424 132H409ZM441 112H483L479 132H430Z"/></g>
    <text x="107" y="133" font-family="Arial,sans-serif" font-size="32" font-weight="800" textLength="261" lengthAdjust="spacing">MASSILIA</text>
  </svg>`;
  function install() {
    const boot = document.getElementById('boot');
    const pause = document.getElementById('pause');
    const actions = pause?.querySelector('.v66-player-menu');
    const copy = boot?.querySelector('.v34-boot-copy');
    if (!actions || !copy?.querySelector('.v66-version-secret') || !copy.querySelector('#v69-metropole-entry')) return false;
    if (boot.hasAttribute('data-harbour')) return true;

    const title = copy.querySelector('h1');
    title.setAttribute('aria-label', 'SOMA // MASSILIA');
    title.innerHTML = wordmark;
    const edition = copy.querySelector('.v34-edition');
    edition.firstChild.nodeValue = 'SOMA // ';
    const foot = boot.querySelector('.v34-boot-foot');
    foot.innerHTML = `<span><kbd>↑</kbd> <kbd>↓</kbd> Choisir</span><span><kbd>Entrée</kbd> Valider</span>`;
    copy.querySelector('.v34-lead').setAttribute('hidden', '');
    const secondary = copy.querySelector('.v34-boot-secondary');
    const icons = ['M3 6h7l2 2h9v12H3z M6 12h12 M6 16h7',
      'M2 5h20v14H2z M5 9h2m2 0h2m2 0h2m2 0h2M6 12h2m2 0h2m2 0h2M8 15h8',
      'M5 21v-3a7 5 0 0114 0v3M16 7a4 4 0 11-8 0 4 4 0 018 0'];
    secondary.querySelectorAll('button').forEach((button, i) => {
      if (icons[i]) button.insertAdjacentHTML('afterbegin',
        `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="${icons[i]}"/></svg>`);
    });
    const pauseTitle = pause.querySelector('h2');
    pauseTitle.textContent = 'Pause';
    const civic = document.createElement('button');
    civic.type = 'button';
    civic.className = 'v78-desk';
    civic.textContent = 'Objets trouvés';
    civic.addEventListener('click', () => window.V78Civic?.open());
    actions.querySelector('.v66-resume').after(civic);

    const main = copy.querySelector('#v34-boot-actions');
    const resume = actions.querySelector('.v66-resume');
    function mark(button) {
      main.querySelector('[data-current]')?.removeAttribute('data-current');
      if (button && main.contains(button)) button.setAttribute('data-current', '');
    }
    const primary = () => main.querySelector('button:enabled');
    mark(primary());
    main.addEventListener('pointerover', e => {
      const button = e.target.closest('button:enabled');
      if (button) mark(button);
    });
    boot.addEventListener('focusin', e => mark(e.target));
    main.addEventListener('pointerleave', () => mark(main.contains(document.activeElement) ? document.activeElement : primary()));
    for (const host of [boot, pause]) {
      host.setAttribute('data-harbour', '');
      new MutationObserver(() => {
        if (host.classList.contains('open')) {
          if (host === boot) mark(primary());
          else resume.focus({preventScroll:true});
        }
      }).observe(host, {attributes:true, attributeFilter:['class']});
    }

    // Only the two menus participate. Keep Escape, tabbing and auxiliary dialogs native.
    window.addEventListener('keydown', e => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey ||
          !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','Home','End'].includes(e.key)) return;
      const host = boot.matches('.open') ? boot : pause.matches('.open') ? pause : null;
      if (!host || document.querySelector('.modal.open:not(#boot):not(#pause)') ||
          e.target.closest?.('input,textarea,select,summary,[contenteditable]')) return;
      const choices = [...host.querySelectorAll('button:enabled')].filter(b =>
        b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden');
      if (!choices.length) return;
      const active = choices.indexOf(document.activeElement);
      const current = active >= 0 ? active : Math.max(0, choices.indexOf(main.querySelector('[data-current]')));
      if (e.key === 'Enter' && active >= 0) return; // native button activation
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key === 'Enter') {
        if (!e.repeat) choices[current].click();
        return;
      }
      const step = ['ArrowUp','ArrowLeft'].includes(e.key) ? -1 : 1;
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? choices.length - 1 :
        (current + step + choices.length) % choices.length;
      choices[next].focus({preventScroll:true});
      choices[next].scrollIntoView({block:'nearest', inline:'nearest'});
    }, true);
    return true;
  }
  if (!install()) {
    const observer = new MutationObserver(() => { if (install()) observer.disconnect(); });
    observer.observe(document.querySelector('.game'), {childList:true, subtree:true});
  }
})();
