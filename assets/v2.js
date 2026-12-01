/* Namma Toppers v2: menu, class-page tabs, search, analytics */
(function () {
  function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }

  // Mobile menu
  var menuBtn = document.getElementById('nt-menu');
  var nav = document.getElementById('nt-nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.textContent = open ? '✕' : '☰';
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.textContent = '☰';
      }
    });
  }

  // Track resource opens
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-res]');
    if (a) {
      track('resource_open', {
        class: a.getAttribute('data-class') || '',
        assessment: a.getAttribute('data-exam') || '',
        subject: a.getAttribute('data-subject') || '',
        resource_type: a.getAttribute('data-res'),
        resource_url: a.getAttribute('href')
      });
    }
    var t = e.target.closest('a[data-track]');
    if (t) track(t.getAttribute('data-track'), { href: t.getAttribute('href') });
  });

  // Class page tabs
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab2[role="tab"]'));
  if (tabs.length) {
    var panes = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    function select(id, push) {
      var found = false;
      tabs.forEach(function (t, i) {
        var on = t.getAttribute('data-tab') === id;
        if (on) found = true;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        if (panes[i]) panes[i].hidden = !on;
      });
      if (!found) return false;
      if (push) {
        var u = new URL(location.href);
        u.searchParams.set('exam', id);
        history.replaceState(null, '', u);
        track('assessment_select', { class: document.body.getAttribute('data-class') || '', assessment: id });
      }
      return true;
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t.getAttribute('data-tab'), true); });
      t.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        n.focus(); n.click();
      });
    });
    var want = new URLSearchParams(location.search).get('exam');
    if (want === 'unit-test') want = 'unit-tests';
    if (!want || !select(want, false)) select(tabs[0].getAttribute('data-tab'), false);
  }

  // Search
  var input = document.getElementById('nt-search');
  var box = document.getElementById('nt-search-results');
  if (input && box) {
    var index = null, active = -1, timer = null;
    function load() {
      if (index) return Promise.resolve(index);
      return fetch('/data/search-index.json').then(function (r) { return r.json(); }).then(function (d) { index = d; return d; });
    }
    function norm(s) { return (s || '').toLowerCase().replace(/[^a-z0-9ಀ-೿ ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
    var alias = { maths: ['mathematics'], math: ['mathematics'], ss: ['social', 'science'], sci: ['science'], eng: ['english'], kan: ['kannada'], key: ['answer', 'key'], qp: ['question', 'paper'], '10th': ['class 10'], sslc: ['class 10'], class: [], std: [], standard: [] };
    function render(q) {
      // "FA-3", "fa 3", "FA3" -> fa3 ; "class 6" / "6th" -> 6
      var nq = norm(String(q).replace(/\b(fa|sa)\s*-?\s*(\d)\b/gi, '$1$2').replace(/\b(\d+)(st|nd|rd|th)\b/gi, '$1'));
      if (!nq) { box.classList.remove('is-open'); box.innerHTML = ''; return; }
      var words = [];
      nq.split(' ').forEach(function (w) {
        var m = /^(fa|sa)(\d)$/.exec(w);
        if (m) { words.push(m[1] + '-' + m[2]); return; }
        if (/^\d+$/.test(w)) { words.push('class ' + w); return; }
        if (alias.hasOwnProperty(w)) { words.push.apply(words, alias[w]); return; }
        words.push(w);
      });
      if (!words.length) { box.classList.remove('is-open'); return; }
      var res = index.map(function (it) {
        var hay = norm(it.t + ' ' + (it.k || '')).replace(/fa (\d)/g, 'fa-$1').replace(/sa (\d)/g, 'sa-$1');
        hay = ' ' + hay.replace(/\bfa(\d)\b/g, 'fa-$1').replace(/\bsa(\d)\b/g, 'sa-$1') + ' ';
        var score = 0;
        for (var i = 0; i < words.length; i++) {
          var w = words[i];
          if (w.indexOf('class ') === 0) { if (hay.indexOf(' ' + w + ' ') === -1) return null; score += 3; continue; }
          if (hay.indexOf(' ' + w) === -1) return null;
          score += 1;
        }
        return { it: it, s: score + (it.w || 0) };
      }).filter(Boolean).sort(function (a, b) { return b.s - a.s; }).slice(0, 8);
      active = -1;
      if (!res.length) {
        box.innerHTML = '<div class="search2-empty">No match yet. Try “class 6 science” or “FA-3”.</div>';
      } else {
        box.innerHTML = res.map(function (r) {
          return '<a href="' + r.it.u + '" data-track="search_result"><span>' + r.it.t.replace(/</g, '&lt;') + '</span><small>' + (r.it.g || '') + '</small></a>';
        }).join('');
      }
      box.classList.add('is-open');
    }
    input.addEventListener('focus', load);
    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { load().then(function () { render(input.value); }); }, 80);
    });
    input.addEventListener('keydown', function (e) {
      var items = box.querySelectorAll('a');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!items.length) return;
        e.preventDefault();
        active = (active + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
        items.forEach(function (a, i) { a.classList.toggle('is-active', i === active); });
      } else if (e.key === 'Enter') {
        var target = items[active >= 0 ? active : 0];
        if (target) { e.preventDefault(); track('search', { search_term: input.value }); location.href = target.getAttribute('href'); }
      } else if (e.key === 'Escape') {
        box.classList.remove('is-open');
      }
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.search2')) box.classList.remove('is-open');
    });
  }
})();
