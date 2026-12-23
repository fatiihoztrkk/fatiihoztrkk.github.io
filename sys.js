/* Giriş sahnesi: robot teknik çizimden başlar, katmanlar eklendikçe çalışan makineye dönüşür. */
(function () {
  const sys = document.getElementById('sys');
  if (!sys) return;
  const buttons = [...sys.querySelectorAll('[data-go]')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STEP = n => ({ 3: 6000, 4: 5600 })[n] || 4000, WIPE = 1050, EASE = 'cubic-bezier(.62, 0, .28, 1)';   // theme.css ile aynı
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
  /* ---------- 3. katman: kol açısı için kapalı çevrim simülasyonu ----------
     Kol, mafsal etrafında döner; destek çubuğunun boyu sabittir, ayağı ray üzerinde kayar. */
  const arm = (function () {
    const $ = id => document.getElementById(id);
    const input = $('sysAngle'), cam = $('armCam');
    const O = [250, 296], P0 = [505, 480], F0 = [402, 685], D = [.82, .572], MAX = 12;
    const L = Math.hypot(P0[0] - F0[0], P0[1] - F0[1]);
    const SPAN = 4.5, X0 = 64, X1 = 724, Y = a => 1000 - a * 9.4;
    let set = 0, a = 0, v = 0, raf = 0, last = 0, T = 0, log = [], timers = [];

    function draw() {
      const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
      const dx = P0[0] - O[0], dy = P0[1] - O[1];
      const P = [O[0] + dx * c - dy * s, O[1] + dx * s + dy * c];
      const along = (P[0] - F0[0]) * D[0] + (P[1] - F0[1]) * D[1];
      const h = (P[0] - F0[0]) * D[1] - (P[1] - F0[1]) * D[0];
      const k = along + Math.sqrt(Math.max(L * L - h * h, 0));
      const F = [F0[0] + D[0] * k, F0[1] + D[1] * k];
      const turn = Math.atan2(F[1] - P[1], F[0] - P[0]) - Math.atan2(F0[1] - P0[1], F0[0] - P0[0]);
      $('aHead').setAttribute('transform', `rotate(${a} ${O})`);
      $('aGhost').setAttribute('transform', `rotate(${set} ${O})`);
      $('aStrut').setAttribute('transform', `translate(${P}) rotate(${turn * 180 / Math.PI}) translate(${-P0[0]} ${-P0[1]})`);
      $('aTop').setAttribute('transform', `translate(${P})`);
      $('aFoot').setAttribute('transform', `translate(${F})`);
      const x = t => Math.max(X0, X1 - (T - t) / SPAN * (X1 - X0)).toFixed(1);
      const line = i => 'M' + log.map(p => x(p[0]) + ' ' + Y(p[i]).toFixed(1)).join('L');
      $('gSet').setAttribute('d', line(1)); $('gAct').setAttribute('d', line(2));
      $('gDot').setAttribute('cx', X1); $('gDot').setAttribute('cy', Y(a));
      const f = n => { const q = Math.abs(n).toFixed(1); return (document.documentElement.lang === 'en' ? q : q.replace('.', ',')) + '°'; };
      $('tSet').textContent = f(set); $('tAct').textContent = f(a);
      input.value = set; input.style.setProperty('--v', set / MAX * 100 + '%');
    }
    function step(t) {
      const dt = Math.min((t - last) / 1000, .05); last = t;
      for (let i = 0; i < 5; i++) {                       // ikinci derece sistem, sönüm oranı ~0,4
        const d = dt / 5; v += (64 * (set - a) - 6 * v) * d; a += v * d;
      }
      T += dt; log.push([T, set, a]);
      while (log.length > 2 && log[1][0] < T - SPAN) log.shift();
      draw();
      const live = sys.dataset.s === '3' && log[0][0] < T - .01 && log.some(p => Math.abs(p[2] - a) > .02 || p[1] !== set);
      const rest = Math.abs(set - a) < .01 && Math.abs(v) < .01;
      raf = live || !rest ? requestAnimationFrame(step) : 0;
      if (!raf) { a = set; v = 0; draw(); }
    }
    function to(n) {
      n = Math.max(0, Math.min(MAX, n));
      if (reduce) { set = a = n; T += SPAN; log = [[T - SPAN, n, n], [T, n, n]]; draw(); return; }
      set = n;
      if (!raf) { T += .001; last = performance.now(); raf = requestAnimationFrame(step); }
    }
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const user = n => { clear(); stop(); to(n); };
    input.addEventListener('input', () => user(+input.value));

    // Fareyle kolu tutup çevirme (dokunmatikte sürgü kullanılır, sayfa kaydırması bozulmaz)
    let drag = null;
    const angle = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(cam.getScreenCTM().inverse()); return Math.atan2(p.y - O[1], p.x - O[0]) * 180 / Math.PI; };
    sys.addEventListener('pointerdown', e => {
      if (sys.dataset.s !== '3' || e.pointerType === 'touch' || e.button || e.target.closest('.sys__list')) return;
      drag = { from: angle(e), set }; sys.setPointerCapture(e.pointerId); sys.classList.add('is-drag'); clear(); stop();
    });
    sys.addEventListener('pointermove', e => { if (drag) user(drag.set + angle(e) - drag.from); });
    ['pointerup', 'pointercancel'].forEach(k => sys.addEventListener(k, () => { drag = null; sys.classList.remove('is-drag'); }));
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    log = [[-SPAN, 0, 0], [0, 0, 0]]; draw();
    return {
      demo() { clear(); if (reduce) { to(8); return; } to(0); timers = [setTimeout(to, 1100, 10), setTimeout(to, 3400, 4)]; },
      home() { clear(); if (set || a) to(0); }
    };
  })();

  /* ---------- 4. katman: hedefteki okları bulma ----------
     Hedef yüzü 40 cm: yarıçap 250 birim = 200 mm. Sapma, grup merkezinin hedef merkezine uzaklığıdır. */
  const vision = (function () {
    const $ = id => document.getElementById(id);
    const feed = $('feed'), CX = 320, CY = 340, MM = .8, N = 5;
    let hits = [];
    const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
    const arrow = (h, cls) => `<g transform="translate(${h.x} ${h.y})"><g class="${cls}"><path class="ae" d="M0 0L46 30"/><path class="as" d="M0 0L46 30"/><path class="av" d="M46 30L38 12L22 2L28 18ZM46 30L27 31L13 22L28 18Z"/></g></g>`;
    const box = (h, at) => `<g class="hit" style="--at:${at}s"><rect class="bx4" x="${h.x - 13}" y="${h.y - 13}" width="70" height="56" rx="5"/><circle class="tp" cx="${h.x}" cy="${h.y}" r="7"/></g>`;
    function text(at) {
      const en = document.documentElement.lang === 'en', n = hits.length;
      const mx = hits.reduce((s, h) => s + h.x, 0) / n - CX, my = CY - hits.reduce((s, h) => s + h.y, 0) / n;
      const f = v => (Math.round(v * MM) < 0 ? '−' : '+') + Math.abs(Math.round(v * MM));
      const put = (id, t, d) => { $(id).innerHTML = `<tspan class="late" style="--at:${d}s">${t}</tspan>`; };
      put('vCount', en ? `${n} arrows found` : `${n} ok bulundu`, at);
      put('vMiss', en ? 'miss from centre' : 'merkezden sapma', at + .25);
      put('vMiss2', `x ${f(mx)} · y ${f(my)} mm`, at + .25);
      const gx = CX + mx, gy = CY - my;
      $('vErr').innerHTML = `<g class="late" style="--at:${at + .25}s"><path class="eo" d="M${CX} ${CY}L${gx} ${gy}"/><path class="er" d="M${CX} ${CY}L${gx} ${gy}"/><circle class="gc" cx="${gx}" cy="${gy}" r="9"/></g>`;
    }
    function scan() {
      const ox = (Math.random() < .5 ? -1 : 1) * (30 + Math.random() * 40), oy = (Math.random() - .5) * 100;
      hits = [];
      for (let k = 0; hits.length < N && k < 400; k++) {          // oklar üst üste binmesin
        const h = { x: Math.round(CX + ox + gauss() * 72), y: Math.round(CY + oy + gauss() * 72) };
        if (Math.hypot(h.x - CX, h.y - CY) < 205 && hits.every(q => Math.hypot(q.x - h.x, q.y - h.y) > 84)) hits.push(h);
      }
      const t0 = 1.5;
      $('vArrows').innerHTML = hits.map(h => arrow(h, '')).join('');
      $('vBoxes').innerHTML = hits.map(h => box(h, (t0 + (h.y - 60) / 560 * 1.2).toFixed(2))).join('');
      feed.style.setProperty('--sd', t0 + 's'); feed.classList.add('is-scan');
      text(t0 + 1.3);
    }
    feed.addEventListener('click', e => {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(feed.getScreenCTM().inverse());
      if (Math.hypot(p.x - CX, p.y - CY) > 250) return;
      stop();
      feed.classList.remove('is-scan');
      const h = { x: Math.round(p.x), y: Math.round(p.y) };
      hits = hits.concat(h).slice(-N);
      $('vArrows').innerHTML = hits.map(q => arrow(q, q === h ? 'shot' : '')).join('');
      $('vBoxes').innerHTML = hits.map(q => box(q, q === h ? .35 : -1)).join('');
      text(.6);
    });
    new MutationObserver(() => { if (hits.length) text(-1); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    return { scan };
  })();

  function go(n) {
    const prev = +sys.dataset.s;
    if (n !== prev) sweep(n > prev);
    sys.dataset.s = n;
    if (n === 3 && prev !== 3) arm.demo(); else if (n !== 3) arm.home();
    if (n === 4 && prev !== 4) vision.scan();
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
    if (on) timer = setTimeout(() => play(n + 1), STEP(n));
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
