(function () {
  var d = document.documentElement;
  var key = 'apiapps-theme:' + location.pathname.replace(/\/index\.html$/, '/').split('/').filter(Boolean).pop();
  var read = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var write = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var own = d.getAttribute('data-default-theme');
  var system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  d.setAttribute('data-theme', read(key) || own || read('apiapps-theme') || system);

  var icon = function (inner) { return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' + inner + '</svg>'; };
  var SHADOW =
    '<style>' +
    ':host { --lift: oklch(100% 0 0 / 0.45); position: fixed; z-index: 55; top: 10px; right: 14px; display: flex; gap: 4px; color: var(--aa-ink); font: 400 15px/1.4 Bitter, Georgia, serif; text-align: left; letter-spacing: 0; text-transform: none; }' +
    ':host([dark]) { --lift: oklch(100% 0 0 / 0.14); }' +
    '* { box-sizing: border-box; margin: 0; }' +
    '[hidden] { display: none !important; }' +
    'button { position: relative; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: var(--aa-paper); color: inherit; opacity: 0.5; cursor: pointer; transition: opacity 0.15s; -webkit-tap-highlight-color: transparent; }' +
    'button:hover, button:focus-visible, :host([open]) button { opacity: 1; }' +
    ':host([open]) button { background: none; }' +
    ':host([open]) button:hover { background: var(--lift); }' +
    ':focus-visible { outline: 2px solid var(--aa-ink); outline-offset: 2px; }' +
    'section { position: fixed; top: 10px; left: 14px; right: 14px; padding: 2px 112px 12px 18px; background: var(--aa-paper); border-radius: 10px; box-shadow: 0 6px 24px oklch(20% 0 0 / 0.25); }' +
    'nav { display: flex; flex-wrap: wrap; gap: 0 20px; }' +
    'a { display: inline-flex; align-items: center; min-height: 44px; color: inherit; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }' +
    'a:hover { text-decoration-thickness: 2px; }' +
    '.facts { display: flex; flex-wrap: wrap; gap: 4px 28px; }' +
    '@media (max-width: 640px) {' +
    ':host { top: 8px; right: 8px; } button { width: 40px; height: 44px; }' +
    'section { top: 8px; left: 8px; right: 8px; padding: 2px 16px 14px; } nav { padding-right: 84px; } .facts { flex-direction: column; } }' +
    '@media (prefers-reduced-motion: reduce) { button { transition: none; } }' +
    '@media print { :host { display: none; } }' +
    '</style>' +
    '<section id="about" aria-label="About this tool" hidden><nav aria-label="Tools"></nav><div class="facts"></div></section>' +
    '<button class="theme" type="button">' + icon('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/>') + '</button>' +
    '<button class="info" type="button" aria-controls="about" aria-expanded="false"></button>';

  function themeButton(btn, changed) {
    function sync() {
      btn.setAttribute('aria-label', d.getAttribute('data-theme') === 'dark' ? 'Use the light theme' : 'Use the dark theme');
      btn.title = btn.getAttribute('aria-label');
      changed();
    }
    btn.addEventListener('click', function () {
      var next = d.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      d.setAttribute('data-theme', next);
      write(key, next);
      if (!own) write('apiapps-theme', next);
      sync();
      document.dispatchEvent(new CustomEvent('apiapps:theme', { detail: next }));
    });
    sync();
  }

  function keepClear(bar) {
    var r = bar.getBoundingClientRect(), seen = [];
    for (var y = r.top + 4; y < r.bottom; y += 10) for (var x = r.left + 2; x < r.right; x += 12) {
      document.elementsFromPoint(x, y).forEach(function (el) {
        var host = el;
        while (host && host !== document.body && host !== d && !/^(NAV|HEADER)$/.test(host.tagName) && !/^(fixed|sticky)$/.test(getComputedStyle(host).position)) host = host.parentElement;
        if (!host || host === document.body || host === d || host === bar || host.classList.contains('aa-head') || seen.indexOf(host) >= 0) return;
        var box = host.getBoundingClientRect();
        if (box.top > r.bottom || box.height > 200) return;
        seen.push(host);
        if (!/^(fixed|absolute)$/.test(getComputedStyle(host).position) || box.width > innerWidth * 0.85) {
          host.style.setProperty('padding-right', Math.max(0, box.right - r.left + 12) + 'px', 'important');
        } else {
          var shift = box.right - r.left + 10, room = Math.max(0, box.left - 8);
          if (shift > 0) host.style.setProperty('translate', -Math.min(shift, room) + 'px 0');
          if (shift > room) host.style.setProperty('max-width', r.left - 18 + 'px', 'important');
        }
      });
    }
  }

  function fill(bar) {
    var root = bar.attachShadow({ mode: 'open' }), $ = function (s) { return root.querySelector(s); };
    root.innerHTML = SHADOW;
    bar.querySelectorAll('a').forEach(function (a) { $('nav').append(a); });
    bar.querySelectorAll('p').forEach(function (p) { $('.facts').append(p); });
    var info = $('.info');
    function show(open) {
      $('section').hidden = !open;
      bar.toggleAttribute('open', open);
      info.innerHTML = icon(open ? '<path d="M6 12h12"/>' : '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.1"/>');
      info.setAttribute('aria-expanded', open);
      info.setAttribute('aria-label', open ? 'Minimize' : 'About this tool');
      info.title = info.getAttribute('aria-label');
    }
    info.addEventListener('click', function () { show(!bar.hasAttribute('open')); });
    root.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !bar.hasAttribute('open')) return;
      e.stopPropagation();
      show(false);
      info.focus();
    });
    show(false);
    return $('.theme');
  }

  function init() {
    var bar = document.querySelector('aa-bar'), head = document.querySelector('.aa-head');
    var tint = document.head.appendChild(document.createElement('meta'));
    tint.name = 'theme-color';
    themeButton(bar ? fill(bar) : document.querySelector('.aa-theme'), function () {
      if (bar) bar.toggleAttribute('dark', d.getAttribute('data-theme') === 'dark');
      tint.content = getComputedStyle(document.body).backgroundColor;
    });
    if (!bar) return;
    var slug = key.split(':')[1], recent = [];
    try { recent = JSON.parse(read('apiapps-recent')) || []; } catch (e) {}
    write('apiapps-recent', JSON.stringify([slug].concat(recent.filter(function (s) { return s !== slug; })).slice(0, 6)));
    keepClear(bar);
    addEventListener('load', function () { keepClear(bar); });
    if (!head) return;
    var measure = function () { d.style.setProperty('--aa-head-h', head.offsetHeight + 'px'); };
    measure();
    new ResizeObserver(measure).observe(head);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
