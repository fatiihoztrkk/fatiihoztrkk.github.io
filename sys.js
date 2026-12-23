/* Giriş sahnesi: robot teknik çizimden başlar, katmanlar eklendikçe çalışan makineye dönüşür. */
(function () {
  const sys = document.getElementById('sys');
  if (!sys) return;
  const buttons = [...sys.querySelectorAll('[data-go]')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STEP = 3400, WIPE = 1050, EASE = 'cubic-bezier(.62, 0, .28, 1)';   // theme.css ile aynı
  const edge = sys.querySelector('.sys__edge');
  let timer = 0, on = false;

  // Tarama çizgisi: sahne değişirken açılan kenarla birlikte hareket eder
  function sweep(up) {
    if (reduce || !edge.animate || !sys.classList.contains('is-ready')) return;
    edge.getAnimations().forEach(a => a.cancel());
    const h = sys.clientHeight, y = up ? [h, 0] : [0, h];
    edge.animate(y.map(v => ({ transform: `translateY(${v}px)` })), { duration: WIPE, easing: EASE });
    edge.animate({ opacity: [0, 1, 1, 0], offset: [0, .12, .88, 1] }, { duration: WIPE });
  }
  function go(n) {
    const prev = +sys.dataset.s;
    if (n !== prev) sweep(n > prev);
    sys.dataset.s = n;
    buttons.forEach(b => {
      const open = +b.dataset.go === n;
      b.setAttribute('aria-expanded', open);
      b.parentNode.querySelector('.sys__d').inert = !open;
    });
  }
  function stop() { clearTimeout(timer); on = false; sys.classList.remove('is-auto'); }
  function play(n) {
    go(n);
    on = n < 5;
    sys.classList.toggle('is-auto', on);
    clearTimeout(timer);
    if (on) timer = setTimeout(() => play(n + 1), STEP);
  }
  buttons.forEach(b => b.addEventListener('click', () => { stop(); go(+b.dataset.go); }));
  document.getElementById('sysReplay').addEventListener('click', () => { play(1); buttons[0].focus({ preventScroll: true }); });

  if (reduce) { go(5); return; }
  go(1);
  requestAnimationFrame(() => requestAnimationFrame(() => sys.classList.add('is-ready')));
  // Sahne ekrana girince başlar (telefonda metnin altında kalıyor)
  const seen = new IntersectionObserver(es => {
    if (es[0].isIntersecting) { seen.disconnect(); if (sys.dataset.s === '1') play(1); }
  }, { threshold: .3 });
  seen.observe(sys);
})();
