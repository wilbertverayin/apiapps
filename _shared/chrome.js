(function () {
  var d = document.documentElement;
  var key = 'apiapps-theme:' + location.pathname.replace(/\/index\.html$/, '/').split('/').filter(Boolean).pop();
  var read = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var write = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  d.setAttribute('data-theme', read(key) || read('apiapps-theme') || system);

  function init() {
    var head = document.querySelector('.aa-head');
    var btn = document.querySelector('.aa-theme');
    var tint = document.head.appendChild(document.createElement('meta'));
    tint.name = 'theme-color';
    function sync() {
      tint.content = getComputedStyle(head || document.body).backgroundColor;
      var dark = d.getAttribute('data-theme') === 'dark';
      btn.setAttribute('aria-label', dark ? 'Use the light theme' : 'Use the dark theme');
      btn.title = btn.getAttribute('aria-label');
    }
    btn.addEventListener('click', function () {
      var next = d.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      d.setAttribute('data-theme', next);
      write(key, next);
      write('apiapps-theme', next);
      sync();
      document.dispatchEvent(new CustomEvent('apiapps:theme', { detail: next }));
    });
    sync();
    if (!head) return;
    var slug = key.split(':')[1], recent = [];
    try { recent = JSON.parse(read('apiapps-recent')) || []; } catch (e) {}
    write('apiapps-recent', JSON.stringify([slug].concat(recent.filter(function (s) { return s !== slug; })).slice(0, 6)));
    var measure = function () { d.style.setProperty('--aa-head-h', head.offsetHeight + 'px'); };
    measure();
    new ResizeObserver(measure).observe(head);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
