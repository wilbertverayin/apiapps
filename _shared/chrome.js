/* Shared chrome for every API app: light/dark theme + a fixed "All apps" button, top right.
   Theme choice is remembered per app; first visit uses the app's data-default-theme. */
(function () {
  var d = document.documentElement;
  var key = 'apiapps-theme:' + location.pathname.replace(/\/index\.html$/, '/').split('/').filter(Boolean).pop();
  var saved = null;
  try { saved = localStorage.getItem(key); } catch (e) {}
  d.setAttribute('data-theme', saved || d.getAttribute('data-default-theme') || d.getAttribute('data-base-theme') || 'dark');

  var SUN = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

  function init() {
    // Hide each app's own "All Apps" / back link: the shared button replaces it.
    var anchors = document.querySelectorAll('a[href]');
    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i], href = a.getAttribute('href');
      if (/(^|\/)\.\.\/(index\.html|00-homepage)?/.test(href) && /all apps|back/i.test(a.textContent + (a.getAttribute('aria-label') || ''))) {
        a.setAttribute('data-aa-hidden', '');
      }
    }
    var bar = document.createElement('div');
    bar.className = 'aa-chrome';
    bar.innerHTML = '<a class="aa-btn aa-home" href="../00-homepage/index.html" aria-label="All apps"><span aria-hidden="true">←</span><span class="aa-label">All apps</span></a>' +
                    '<button class="aa-btn aa-theme" type="button"></button>';
    document.body.appendChild(bar);
    var btn = bar.querySelector('.aa-theme');
    function sync() {
      var dark = d.getAttribute('data-theme') === 'dark';
      btn.innerHTML = dark ? SUN : MOON;
      btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      btn.title = btn.getAttribute('aria-label');
    }
    btn.addEventListener('click', function () {
      var next = d.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      d.setAttribute('data-theme', next);
      try { localStorage.setItem(key, next); } catch (e) {}
      sync();
      document.dispatchEvent(new CustomEvent('apiapps:theme', { detail: next }));
    });
    sync();
    // Keep app header bars clear of the fixed button: pad full-width bars, shift floating pills.
    function clear() {
      var r = bar.getBoundingClientRect(), seen = [];
      for (var y = r.top + 4; y < r.bottom; y += 10) {
        for (var x = r.left + 2; x < r.right; x += 12) {
          var els = document.elementsFromPoint(x, y);
          for (var k = 0; k < els.length; k++) {
            var el = els[k];
            if (bar.contains(el) || el === document.body || el === d) continue;
            var host = el;   // climb to the header bar that owns this element
            while (host && host !== document.body) {
              var cs = getComputedStyle(host);
              if (/^(fixed|sticky)$/.test(cs.position) || /^(NAV|HEADER)$/.test(host.tagName)) break;
              host = host.parentElement;
            }
            if (!host || host === document.body || seen.indexOf(host) >= 0) continue;
            var hr = host.getBoundingClientRect();
            if (hr.top > r.bottom || hr.height > 200) continue;
            seen.push(host);
            var floating = /^(fixed|absolute)$/.test(getComputedStyle(host).position);
            if (!floating || hr.width > innerWidth * 0.85) {
              host.style.setProperty('padding-right', Math.max(0, hr.right - r.left + 12) + 'px', 'important');
            } else {
              var shift = hr.right - r.left + 10, room = Math.max(0, hr.left - 8);
              if (shift > 0) host.style.setProperty('translate', (-Math.min(shift, room)) + 'px 0');
              if (shift > room) host.style.setProperty('max-width', (r.left - 18) + 'px', 'important');
            }
          }
        }
      }
    }
    clear();
    addEventListener('load', clear);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
