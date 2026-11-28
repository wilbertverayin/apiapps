(() => {
  const { APPS, DOMAINS } = window.APIAPPS || {};
  if (!APPS) return;

  const HOME = '../00-homepage/';
  const segment = location.pathname.split('/').filter(Boolean).find(s => /^\d+-/.test(s));
  const index = APPS.findIndex(a => a.slug === segment);
  const current = APPS[index];
  const hrefFor = app => `../${app.slug}/`;
  const pad = n => String(n).padStart(2, '0');
  const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const fold = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const isMac =/Mac|iPhone|iPad/.test(navigator.platform);

  let dialog;

  function buildDialog() {
    dialog = document.createElement('dialog');
    dialog.className = 'aa-jump';
    dialog.setAttribute('aria-label', 'Jump to an app');
    dialog.innerHTML = '<input type="search" placeholder="Jump to an app: name, number or category" aria-label="Search apps" autocomplete="off" spellcheck="false"><ul role="listbox"></ul>';
    document.body.appendChild(dialog);

    const input = dialog.querySelector('input');
    const list = dialog.querySelector('ul');
    let results = [];
    let active = 0;

    const render = () => {
      const q = fold(input.value.trim());
      results = APPS.filter(a => !q || fold(a.name).includes(q) || String(a.num) === q.replace(/^#?0*/, '') || fold(DOMAINS[a.domain].label).includes(q));
      active = Math.min(active, Math.max(results.length - 1, 0));
      list.replaceChildren(...results.map((a, i) => {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.href = hrefFor(a);
        link.setAttribute('role', 'option');
        link.setAttribute('aria-selected', String(i === active));
        link.style.setProperty('--aa-hue', `oklch(68% 0.15 ${DOMAINS[a.domain].hue})`);
        link.innerHTML = '<span class="aa-n"></span><span class="aa-name"></span><span class="aa-d"><span class="aa-dot"></span><span class="aa-dl"></span></span>';
        link.querySelector('.aa-n').textContent = '#' + pad(a.num);
        link.querySelector('.aa-name').textContent = a.name;
        link.querySelector('.aa-dl').textContent = DOMAINS[a.domain].label;
        li.appendChild(link);
        return li;
      }));
      if (!results.length) list.innerHTML = '<li class="aa-empty">No app matches that search.</li>';
    };

    const select = next => {
      if (!results.length) return;
      active = (next + results.length) % results.length;
      list.querySelectorAll('a').forEach((a, i) => a.setAttribute('aria-selected', String(i === active)));
      list.querySelectorAll('a')[active].scrollIntoView({ block: 'nearest' });
    };

    input.addEventListener('input', () => { active = 0; render(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); select(active + 1); }
      if (e.key === 'ArrowUp') { e.preventDefault(); select(active - 1); }
      if (e.key === 'Enter' && results[active]) { e.preventDefault(); location.href = hrefFor(results[active]); }
    });
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => { input.value = ''; active = 0; });
    dialog._render = render;
  }

  function openJump() {
    if (!dialog) buildDialog();
    dialog._render();
    dialog.showModal();
    dialog.querySelector('input').focus();
  }

  const typing = el => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openJump(); return; }
    if (!current || typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '[') location.href = hrefFor(APPS[(index - 1 + APPS.length) % APPS.length]);
    if (e.key === ']') location.href = hrefFor(APPS[(index + 1) % APPS.length]);
  });

  window.APIAPPS.openJump = openJump;

  document.querySelectorAll('a[href="../index.html"], a[href="../"]').forEach(a => { a.href = HOME; });

  document.querySelectorAll(`a[href="${HOME}"]`).forEach(link => {
    for (let el = link, depth = 0; el && el !== document.body && depth < 4; el = el.parentElement, depth++) {
      const { position } = getComputedStyle(el);
      if (position === 'fixed' || position === 'absolute' || position === 'sticky') {
        const box = el.getBoundingClientRect();
        const otherControls = el.querySelectorAll(`input, select, textarea, button, h1, h2, a:not([href="${HOME}"])`).length;
        const brandText = el.innerText.replace(link.innerText, '').trim();
        const isSmallPill = box.height <= 72 && otherControls === 0 && !el.querySelector('[tabindex], [role], [onclick]') && brandText.length <= 20;
        if (isSmallPill) el.classList.add('aa-legacy-nav');
        break;
      }
    }
  });

  if (!current) return;

  const prev = APPS[(index - 1 + APPS.length) % APPS.length];
  const next = APPS[(index + 1) % APPS.length];
  const dock = document.createElement('nav');
  dock.className = 'aa-dock';
  dock.setAttribute('aria-label', 'API Apps navigation');
  dock.innerHTML = `
    <a href="${HOME}" title="All apps">${icon('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>')}<span class="aa-label">All apps</span></a>
    <a href="${hrefFor(prev)}" rel="prev" title="Previous: ${prev.name} ( [ )" aria-label="Previous app: ${prev.name}">${icon('<path d="m15 18-6-6 6-6"/>')}</a>
    <button type="button" title="Jump to an app (${isMac ? '⌘' : 'Ctrl+'}K)"><span class="aa-dock-num">${pad(current.num)}</span><span class="aa-label">/ ${APPS.length}</span><kbd>${isMac ? '⌘' : 'Ctrl'} K</kbd></button>
    <a href="${hrefFor(next)}" rel="next" title="Next: ${next.name} ( ] )" aria-label="Next app: ${next.name}">${icon('<path d="m9 18 6-6-6-6"/>')}</a>`;
  dock.querySelector('button').addEventListener('click', openJump);
  document.body.appendChild(dock);

  let lastY = scrollY;
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY;
      const nearBottom = innerHeight + y >= document.documentElement.scrollHeight - 80;
      dock.dataset.hidden = String(y > lastY + 4 && y > 120 && !nearBottom);
      if (Math.abs(y - lastY) > 4) lastY = y;
      ticking = false;
    });
  }, { passive: true });
})();
