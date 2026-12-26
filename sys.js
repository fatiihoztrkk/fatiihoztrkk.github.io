/* Giriş sahnesi: robot teknik çizimden başlar, katmanlar eklendikçe çalışan makineye dönüşür. */
(function () {
  const sys = document.getElementById('sys');
  if (!sys) return;
  const buttons = [...sys.querySelectorAll('[data-go]')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STEP = n => ({ 2: 5400, 3: 6400, 4: 9000 })[n] || 4000, WIPE = 1050, EASE = 'cubic-bezier(.62, 0, .28, 1)';   // theme.css ile aynı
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
  /* ---------- Kol geometrisi (3. ve 4. katman) ----------
     Motor alttaki taşıyıcıyı ray üzerinde sürer, boyu sabit destek çubuğu yatar, kol üst mafsalda döner. */
  const RIG = { O: [541, 468], P: [839, 468], F: [839, 798], DEG: 180 / Math.PI };
  RIG.pose = (deg, head, strut, foot) => {
    const { O, P, F, DEG } = RIG, r = deg / DEG, LB = P[0] - O[0], LS = F[1] - P[1];
    const t = [O[0] + LB * Math.cos(r), O[1] + LB * Math.sin(r)], h = F[1] - t[1], fx = t[0] - Math.sqrt(Math.max(LS * LS - h * h, 0));
    const el = id => document.getElementById(id);
    el(head).setAttribute('transform', `rotate(${deg} ${O})`);
    el(strut).setAttribute('transform', `translate(${t}) rotate(${Math.atan2(h, fx - t[0]) * DEG - 90}) translate(${-P[0]} ${-P[1]})`);
    el(foot).setAttribute('transform', `translate(${fx - F[0]} 0)`);
  };

  /* ---------- 3. katman: kol açısı için kapalı çevrim simülasyonu ----------
     Gerçek mekanizma: motor alttaki taşıyıcıyı ray üzerinde sürer, boyu sabit destek çubuğu yatar, kol üst mafsalda döner.
     Açı, taşıyıcı konumundan kosinüs teoremiyle bulunur (α = φ − γ). */
  const arm = (function () {
    const $ = id => document.getElementById(id);
    const input = $('sysAngle'), cam = $('armCam');
    const O = [541, 468], P0 = [839, 468], F0 = [839, 798], MAX = 10, DEG = 180 / Math.PI;
    const LB = P0[0] - O[0], LS = F0[1] - P0[1];
    const SPAN = 4.5, X0 = 420, X1 = 738, Y = a => 1040 - a * 10.6;
    let set = 0, goal = 0, x = 0, v = 0, a = 0, raf = 0, last = 0, T = 0, log = [], timers = [];

    const slide = deg => {                                 // açı → taşıyıcı yolu
      const r = deg / DEG, h = LS - LB * Math.sin(r);
      return P0[0] - (O[0] + LB * Math.cos(r) - Math.sqrt(LS * LS - h * h));
    };
    const angleAt = s => {                                 // taşıyıcı yolu → açı
      const y = LB - s, d = Math.hypot(y, LS);
      return (Math.atan2(LS, y) - Math.acos((LB * LB + d * d - LS * LS) / (2 * LB * d))) * DEG;
    };
    function draw() {
      a = angleAt(x);
      const r = a / DEG, P = [O[0] + LB * Math.cos(r), O[1] + LB * Math.sin(r)], fx = F0[0] - x;
      const turn = Math.atan2(F0[1] - P[1], fx - P[0]) * DEG - 90;
      $('aHead').setAttribute('transform', `rotate(${a} ${O})`);
      $('aStrut').setAttribute('transform', `translate(${P}) rotate(${turn}) translate(${-P0[0]} ${-P0[1]})`);
      $('aFoot').setAttribute('transform', `translate(${-x} 0)`);
      $('aGrip').setAttribute('cx', fx); $('aGrip').setAttribute('cy', F0[1]);
      const way = `M${F0[0]} 882V904M${F0[0]} 893H${fx}M${fx + 13} 882L${fx} 893L${fx + 13} 904`;
      $('gTv').setAttribute('d', way); $('gTvO').setAttribute('d', way);
      $('gTv').parentNode.style.opacity = Math.min(1, x / 25);
      const px = t => X1 - (T - t) / SPAN * (X1 - X0);
      const line = i => 'M' + log.map(p => Math.max(X0, px(p[0])).toFixed(1) + ' ' + Y(p[i]).toFixed(1)).join('L');
      $('gSet').setAttribute('d', line(1)); $('gAct').setAttribute('d', line(2));
      $('gDot').setAttribute('cx', X1); $('gDot').setAttribute('cy', Y(a));
      const f = n => { const q = Math.abs(n).toFixed(1); return (document.documentElement.lang === 'en' ? q : q.replace('.', ',')) + '°'; };
      $('tSet').textContent = f(set); $('tAct').textContent = f(a);
      input.value = set; input.style.setProperty('--v', set / MAX * 100 + '%');
    }
    function step(t) {
      const dt = Math.min((t - last) / 1000, .05); last = t;
      for (let i = 0; i < 5; i++) {                        // hız ve ivme sınırlı taşıyıcı, hafif aşım
        const d = dt / 5, want = Math.max(-270, Math.min(270, 5.2 * (goal - x)));
        v += Math.max(-1500, Math.min(1500, 13 * (want - v))) * d;
        x += v * d; if (x < 0) { x = 0; v = 0; }
      }
      const rest = Math.abs(goal - x) < .15 && Math.abs(v) < .6;
      if (rest) { x = goal; v = 0; }
      T += dt; draw(); log.push([T, set, a]);
      while (log.length > 2 && log[1][0] < T - SPAN) log.shift();
      const live = sys.dataset.s === '3' && log.some(p => Math.abs(p[2] - a) > .02 || p[1] !== set);
      raf = live || !rest ? requestAnimationFrame(step) : 0;
    }
    function to(n) {
      set = Math.round(Math.max(0, Math.min(MAX, n)) * 2) / 2; goal = slide(set);
      if (reduce) { x = goal; T += SPAN; a = set; log = [[T - SPAN, set, set], [T, set, set]]; draw(); return; }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    }
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const user = n => { clear(); stop(); to(n); };
    input.addEventListener('input', () => user(+input.value));

    // Fareyle: alttaki taşıyıcı ray boyunca çekilir ya da kol tutulup çevrilir (dokunmatikte sürgü kullanılır)
    let drag = null;
    const at = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(cam.getScreenCTM().inverse());
    const turnOf = p => Math.atan2(p.y - O[1], p.x - O[0]) * DEG;
    sys.addEventListener('pointerdown', e => {
      if (sys.dataset.s !== '3' || e.pointerType === 'touch' || e.button || e.target.closest('.sys__list')) return;
      const p = at(e), foot = p.y > 640;
      drag = { foot, from: foot ? p.x : turnOf(p), set, s: slide(set) };
      sys.setPointerCapture(e.pointerId); sys.classList.add('is-drag'); clear(); stop();
    });
    sys.addEventListener('pointermove', e => {
      if (!drag) return;
      const p = at(e);
      user(drag.foot ? angleAt(Math.max(0, Math.min(slide(MAX), drag.s + drag.from - p.x))) : drag.set + turnOf(p) - drag.from);
    });
    ['pointerup', 'pointercancel'].forEach(k => sys.addEventListener(k, () => { drag = null; sys.classList.remove('is-drag'); }));
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    log = [[-SPAN, 0, 0], [0, 0, 0]]; draw();
    return {
      demo() { clear(); if (reduce) { to(8); return; } to(0); timers = [setTimeout(to, 1100, 10), setTimeout(to, 3700, 3)]; },
      home() { clear(); if (set || x) to(0); }
    };
  })();

  /* ---------- 4. katman: hedefin merkezine hizalanma ----------
     Kamera merkezi bulur → tabla yana kayar (yatay hata) → kol açılanır (dikey hata) → kilit → atış.
     Kamera sabit kolonda durduğu için yatay harekette görüntü kayar, dikeyde nişan noktası yükselir. */
  const vision = (function () {
    const $ = id => document.getElementById(id);
    const feed = $('feed'), CX = 400, MM = 1.6, FLY = 520, DIST = 6, NEAR = .75, LEN = .8;
    // tx: hedefin görüntüdeki yatay yeri, ty: dikey yeri, aim: nişanın yüksekliği, pan: tablanın toplam kayması
    const v = { tx: 590, ty: 215, aim: 395, pan: -190 };
    let step = 'wait', shot = null, tweens = [], timers = [], raf = 0, found = 0;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const clear = () => { timers.forEach(clearTimeout); timers = []; tweens = []; };
    const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const run = () => { if (!raf) raf = requestAnimationFrame(frame); };
    function tween(to, ms) { const from = {}; Object.keys(to).forEach(k => { from[k] = v[k]; }); tweens.push({ from, to, t0: performance.now(), ms: reduce ? 1 : ms }); run(); }

    function arrow(now) {
      const hx = v.tx + shot.ox - CX, hy = v.ty + shot.oy - 290, t = reduce ? 9 : (now - shot.t0) / FLY, u = Math.min(t, 1);
      const z = NEAR + (DIST - NEAR) * u, see = (x, y, d) => [CX + x * DIST / d, 290 + y * DIST / d, DIST / d];
      const pos = k => [30 + (hx - 30) * k, 40 + (hy - 40) * k - 70 * k * (1 - k)];        // alttan çıkar, hafif yay çizer
      const w = pos(u), tip = see(w[0], w[1], z), age = Math.max(0, (now - shot.t0 - FLY) / 1000);
      const buzz = t > 1 && age < .9 && !reduce ? 10 * Math.exp(-6.5 * age) * Math.sin(age * 62) : 0;   // saplanınca titrer
      const nk = see(w[0] + 34 - buzz * .5, w[1] + 28 + buzz, Math.max(.32, z - LEN)), dx = nk[0] - tip[0], dy = nk[1] - tip[1], roll = 1 + (1 - u) * 7;
      const p = (k, g, rad) => { const f = tip[2] + (nk[2] - tip[2]) * k; return `${(tip[0] + dx * k + Math.cos(g) * rad * f).toFixed(1)} ${(tip[1] + dy * k + Math.sin(g) * rad * f).toFixed(1)}`; };
      const line = `d="M${p(0, 0, 0)}L${p(1, 0, 0)}"`;
      let h = '';
      if (t < 1) { const k = Math.max(0, u - .1), b = pos(k), q = see(b[0], b[1], NEAR + (DIST - NEAR) * k); h += `<path class="tl" stroke-width="${6 * tip[2]}" d="M${tip[0]} ${tip[1]}L${q[0]} ${q[1]}"/>`; }
      else if (age < .4 && !reduce) h += `<circle class="rg" cx="${tip[0]}" cy="${tip[1]}" r="${8 + 60 * Math.sqrt(age / .4)}" stroke-width="${5 * (1 - age / .4)}" opacity="${1 - age / .4}"/>`;
      h += `<path class="ae" stroke-width="${8 * tip[2]}" ${line}/><path class="as" stroke-width="${4.5 * tip[2]}" ${line}/>`;
      [0, 1, 2].map(k => [k, roll + k * 2.0944]).sort((m, n) => Math.sin(m[1]) - Math.sin(n[1])).forEach(([k, g]) => {
        h += `<path class="v${k ? '' : ' v2'}" d="M${p(.52, g, 0)}L${p(.7, g, 10)}L${p(1, g, 12)}L${p(.94, g, 0)}Z"/>`;
      });
      return h + `<circle class="nk" cx="${nk[0]}" cy="${nk[1]}" r="${3.2 * nk[2]}"/>`;
    }
    function draw(now) {
      const en = document.documentElement.lang === 'en';
      const age = shot ? (now - shot.t0 - FLY) / 1000 : -1, jolt = age >= 0 && age < .5 && !reduce ? 4 * Math.exp(-9 * age) * Math.cos(age * 55) : 0;
      $('vTarget').setAttribute('transform', `translate(${v.tx} ${v.ty + jolt})`);
      $('vWall').setAttribute('transform', `translate(${-(((v.pan % 200) + 200) % 200)} 0)`);
      $('vAim').setAttribute('transform', `translate(${CX} ${v.aim})`);
      const s = 48 * Math.tanh(v.pan / 230); $('vPlate').setAttribute('transform', `translate(${.868 * s} ${-.497 * s})`);
      RIG.pose(Math.max(.4, Math.min(9.6, 9.6 - (v.aim - 90) * .0235)), 'bHead', 'bStrut', 'bFoot');
      $('vArrows').innerHTML = shot ? arrow(now) : '';
      const ex = v.tx - CX, ey = v.aim - v.ty, seen = step !== 'wait';
      let m = '';
      if (seen) {
        const k = reduce ? 1 : Math.min(1, (now - found) / 350), rr = 134 + 60 * (1 - k);
        m += `<g opacity="${k}"><circle class="vo" cx="${v.tx}" cy="${v.ty}" r="${rr}"/><circle class="vd" cx="${v.tx}" cy="${v.ty}" r="${rr}"/></g>`;
        if (Math.abs(ex) > 3 || Math.abs(ey) > 3) {
          const l = `M${CX} ${v.aim}H${v.tx}V${v.ty}`;
          m += `<g opacity="${k}"><path class="vxo" d="${l}"/><path class="vx" d="${l}"/></g>`;
        }
      }
      $('vMarks').innerHTML = m;
      feed.classList.toggle('is-lock', step === 'lock' || step === 'hit');
      $('figX').classList.toggle('is-on', step !== 'y'); $('figY').classList.toggle('is-on', step !== 'x');
      const T = { wait: ['hedef aranıyor', 'looking for target'], seen: ['merkez bulundu', 'centre found'], x: ['yatay hizalama', 'aligning sideways'], y: ['dikey hizalama', 'aligning height'], lock: ['hizalandı', 'aligned'], hit: ['atış yapıldı', 'arrow shot'] };
      $('vState').textContent = T[step][+en];
      const f = n => { n = Math.round(n * MM); return (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n); };
      $('vErr').textContent = seen ? (step === 'hit' ? `${en ? 'miss' : 'sapma'} ${Math.round(Math.hypot(shot.ox, shot.oy) * MM)} mm` : `x ${f(ex)} · y ${f(ey)} mm`) : '';
    }
    function frame(now) {
      tweens = tweens.filter(w => {
        const u = Math.min(1, Math.max(0, (now - w.t0) / w.ms));
        Object.keys(w.to).forEach(k => { v[k] = w.from[k] + (w.to[k] - w.from[k]) * ease(u); });
        return u < 1;
      });
      draw(now);
      raf = tweens.length || (shot && now - shot.t0 < FLY + 1000) || now - found < 400 ? requestAnimationFrame(frame) : 0;
    }
    const set = s => { step = s; run(); };
    // Merkez bulunduktan sonraki sıra
    function align(at) {
      later(() => { found = performance.now(); set('seen'); }, at);
      later(() => { set('x'); tween({ tx: CX, pan: v.pan + v.tx - CX }, 1200); }, at + 900);
      later(() => { set('y'); tween({ aim: v.ty }, 1200); }, at + 2300);
      later(() => set('lock'), at + 3650);
      later(() => { shot = { ox: 5, oy: -3, t0: performance.now() }; run(); }, at + 4350);
      later(() => set('hit'), at + 4350 + FLY);
    }
    function finish() { v.pan += v.tx - CX; v.tx = CX; v.aim = v.ty; shot = { ox: 5, oy: -3, t0: -1e4 }; set('hit'); }
    function scan() {
      clear(); shot = null; Object.assign(v, { tx: 590, ty: 215, aim: 395, pan: -190 });
      if (reduce) { finish(); return; }
      set('wait'); align(1500);
    }
    feed.addEventListener('click', e => {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(feed.getScreenCTM().inverse());
      stop(); clear(); shot = null; set('wait');
      const to = { tx: Math.max(130, Math.min(670, p.x)), ty: Math.max(130, Math.min(420, p.y)) };
      if (reduce) { Object.assign(v, to); finish(); return; }
      tween(to, 450); align(600);
    });
    new MutationObserver(run).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    draw(0);
    return { scan, clear };
  })();

  // 2. katman: kontrol kartına tıklayınca kart yakından görünür
  const zoomBtn = document.getElementById('sysZoom');
  function zoom(on) { sys.classList.toggle('is-zoom', on); zoomBtn.setAttribute('aria-pressed', on); }
  const flip = () => { stop(); zoom(!sys.classList.contains('is-zoom')); };
  zoomBtn.addEventListener('click', flip);
  sys.querySelectorAll('.ask, .bz').forEach(q => q.addEventListener('click', flip));

  function go(n) {
    zoom(false);
    const prev = +sys.dataset.s;
    if (n !== prev) sweep(n > prev);
    sys.dataset.s = n;
    if (n === 3 && prev !== 3) arm.demo(); else if (n !== 3) arm.home();
    if (n === 4 && prev !== 4) vision.scan(); else if (n !== 4) vision.clear();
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

  document.getElementById('sysPause').addEventListener('click', () => { if (on) stop(); else play(+sys.dataset.s); });

  if (reduce) { go(5); return; }
  go(1);
  requestAnimationFrame(() => requestAnimationFrame(() => sys.classList.add('is-ready')));
  // Sahne ekrana girince başlar (telefonda metnin altında kalıyor)
  const seen = new IntersectionObserver(es => {
    if (es[0].isIntersecting) { seen.disconnect(); if (sys.dataset.s === '1') play(1); }
  }, { threshold: .3 });
  seen.observe(sys);
})();
