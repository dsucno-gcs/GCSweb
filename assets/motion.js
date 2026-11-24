/* Movimiento de la home: videos con carga diferida, reveal al hacer scroll y cifras que cuentan.
   Respeta prefers-reduced-motion (solo póster, sin animar) y el ahorro de datos. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  var hasIO = 'IntersectionObserver' in window;
  window.__motionReady = true; /* avisa al failsafe del <head> */

  /* ---- Videos: cargan al acercarse y se pausan fuera de pantalla ---- */
  var vids = [].slice.call(document.querySelectorAll('video[data-src]'));
  function load(v) {
    if (v.getAttribute('src')) return;
    v.src = v.getAttribute('data-src');
    v.load();
  }
  if (hasIO && !reduce && !saveData) {
    function play(v) {
      var p = v.play();
      if (p && p.catch) p.catch(function () { /* autoplay bloqueado: queda el póster */ });
    }
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        v.__vis = e.isIntersecting;
        if (e.isIntersecting) {
          load(v);
          play(v);
        } else {
          v.pause();
        }
      });
    }, { rootMargin: '200px 0px', threshold: 0.15 });
    vids.forEach(function (v) { vio.observe(v); });
    document.addEventListener('visibilitychange', function () {
      vids.forEach(function (v) { if (document.hidden) v.pause(); else if (v.__vis) play(v); });
    });
  }
  /* con reduce o saveData no se descarga nada: se ve solo el póster */

  /* ---- Más elementos que entran al hacer scroll (los que ya se ven al cargar quedan quietos) ---- */
  if (hasIO && !reduce) {
    var extra = '.sec-head, .plat-visual, .plat-copy, .aris-panel, .intro, .partners .wrap > *, .faq-item, .contact .wrap > *, .case-grid, .clientes-panel, .sec-media';
    [].slice.call(document.querySelectorAll(extra)).forEach(function (el) {
      if (el.classList.contains('reveal') || el.closest('.hero')) return;
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add('reveal');
    });
  }

  /* ---- Reveal al hacer scroll ---- */
  var revs = [].slice.call(document.querySelectorAll('.reveal'));
  if (hasIO && !reduce) {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in-view'); rio.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revs.forEach(function (el) { rio.observe(el); });
    /* los .reveal que se crean por JS (verticales) */
    var mo = new MutationObserver(function () {
      [].slice.call(document.querySelectorAll('.reveal:not(.in-view)')).forEach(function (el) {
        if (!el.__obs) { el.__obs = true; rio.observe(el); }
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
  } else {
    revs.forEach(function (el) { el.classList.add('in-view'); });
  }

  /* ---- Cifras que cuentan ---- */
  var nums = [].slice.call(document.querySelectorAll('[data-count-to]'));
  function fmt(n, el) { return (el.getAttribute('data-prefix') || '') + n + (el.getAttribute('data-suffix') || ''); }
  function run(el) {
    var to = parseInt(el.getAttribute('data-count-to'), 10);
    if (!to) return;
    var t0 = null, dur = 1400;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(to * eased), el);
      if (p < 1) requestAnimationFrame(step); else el.textContent = fmt(to, el);
    }
    el.textContent = fmt(0, el);
    requestAnimationFrame(step);
  }
  if (hasIO && !reduce) {
    var nio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { run(e.target); nio.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    nums.forEach(function (el) { nio.observe(el); });
  }

  /* ---- Panel de plataforma: barras y números que cambian (datos de muestra) ---- */
  var plat = document.querySelector('.plat-card');
  if (plat && hasIO && !reduce) {
    var bars = [].slice.call(plat.querySelectorAll('.bars i'));
    var base = bars.map(function (b) { return parseFloat(b.style.getPropertyValue('--h')) || 50; });
    var kp = plat.querySelectorAll('.plat-kpis > div');
    var timer = null;
    function swap(el, txt) { el.classList.add('is-tick'); setTimeout(function () { el.textContent = txt; el.classList.remove('is-tick'); }, 220); }
    function tick() {
      bars.forEach(function (b, i) { b.style.setProperty('--h', Math.max(18, Math.min(100, base[i] + (Math.random() * 22 - 11))).toFixed(0) + '%'); });
      var calls = 9 + Math.floor(Math.random() * 7), queue = Math.floor(Math.random() * 5), ag = 6 + Math.floor(Math.random() * 4);
      if (kp[0]) { swap(kp[0].querySelector('b'), String(calls)); swap(kp[0].querySelector('em'), queue + ' en cola'); }
      if (kp[1]) swap(kp[1].querySelector('b'), String(ag));
    }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { plat.classList.add('is-live'); if (!timer) timer = setInterval(tick, 2400); }
        else if (timer) { clearInterval(timer); timer = null; }
      });
    }, { threshold: 0.3 }).observe(plat);
  }

  /* ---- Metodología: los pasos se encienden uno a uno ---- */
  var steps = document.querySelector('.steps');
  if (steps && hasIO && !reduce) {
    var sdone = false;
    new IntersectionObserver(function (entries, o) {
      if (sdone || !entries[0].isIntersecting) return;
      sdone = true; o.disconnect();
      [].slice.call(steps.querySelectorAll('.step')).forEach(function (st, i) {
        setTimeout(function () { st.classList.add('is-on'); }, 250 + i * 650);
      });
    }, { threshold: 0.35 }).observe(steps);
  }

  /* ---- ARIS: la conversación aparece en secuencia y vuelve a empezar ---- */
  var panel = document.querySelector('.call-panel');
  if (panel && hasIO && !reduce) {
    var lines = [].slice.call(panel.querySelectorAll('.transcript .t'));
    var tm = [], running = false;
    function clear() { tm.forEach(clearTimeout); tm = []; }
    function play() {
      clear(); lines.forEach(function (l) { l.classList.remove('is-on'); });
      lines.forEach(function (l, i) { tm.push(setTimeout(function () { l.classList.add('is-on'); }, 600 + i * 1500)); });
      tm.push(setTimeout(function () { if (running) play(); }, 600 + lines.length * 1500 + 4500));
    }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && !running) { running = true; play(); }
        else if (!e.isIntersecting && running) { running = false; clear(); }
      });
    }, { threshold: 0.35 }).observe(panel);
  }
})();
