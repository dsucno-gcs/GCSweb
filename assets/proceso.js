/* Metodología: stepper animado. La línea se llena, la etapa avanza sola (5 s),
   se puede elegir una etapa con clic o teclado y pausar. Respeta reduced-motion. */
(function () {
  var root = document.querySelector('[data-proc]');
  if (!root) return;
  var stages = [].slice.call(root.querySelectorAll('.proc-stage'));
  var tabs = stages.map(function (s) { return s.querySelector('.proc-tab'); });
  var panels = [].slice.call(root.querySelectorAll('.proc-panel'));
  var pauseBtn = root.querySelector('.proc-pause');
  var n = stages.length, cur = 0;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.classList.add('js', 'is-away');
  if (reduce) root.classList.add('is-stopped');

  function select(i, focus) {
    cur = (i + n) % n;
    stages.forEach(function (s, k) {
      s.classList.toggle('is-done', k < cur);
      s.classList.toggle('is-active', k === cur);
      tabs[k].setAttribute('aria-selected', k === cur ? 'true' : 'false');
      tabs[k].tabIndex = k === cur ? 0 : -1;
    });
    panels.forEach(function (p, k) { p.hidden = k !== cur; });
    // reinicia la animación de la línea de la etapa activa
    var fill = stages[cur].querySelector('.proc-bar i');
    fill.style.animation = 'none';
    void fill.offsetWidth;
    fill.style.animation = '';
    if (focus) tabs[cur].focus();
  }

  tabs.forEach(function (t, k) {
    t.addEventListener('click', function () { select(k); });
    t.addEventListener('keydown', function (e) {
      var to = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = cur + 1;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to = cur - 1;
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = n - 1;
      if (to === null) return;
      e.preventDefault();
      select(to, true);
    });
  });

  // la línea de la etapa activa terminó de llenarse: pasa a la siguiente
  root.addEventListener('animationend', function (e) {
    if (e.animationName !== 'procFill') return;
    if (!stages[cur].contains(e.target)) return;
    select(cur + 1);
  });

  function setStopped(stop) {
    root.classList.toggle('is-stopped', stop);
    pauseBtn.setAttribute('aria-pressed', stop ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', stop ? 'Reanudar el avance automático' : 'Pausar el avance automático');
    if (!stop) select(cur);
  }
  pauseBtn.addEventListener('click', function () { setStopped(!root.classList.contains('is-stopped')); });
  if (reduce) pauseBtn.hidden = true;

  // solo avanza mientras la sección se ve
  if ('IntersectionObserver' in window) {
    var seen = false;
    new IntersectionObserver(function (entries) {
      var vis = entries[0].isIntersecting;
      if (vis && !seen) { seen = true; select(0); }
      root.classList.toggle('is-away', !vis);
    }, { threshold: 0.35 }).observe(root);
  } else {
    root.classList.remove('is-away');
  }

  select(0);
})();
