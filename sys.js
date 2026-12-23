/* Giriş sahnesi: robot teknik çizimden başlar, katmanlar eklendikçe çalışan makineye dönüşür. */
(function () {
  const sys = document.getElementById('sys');
  if (!sys) return;
  const buttons = [...sys.querySelectorAll('[data-go]')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STEP = n => ({ 2: 5400, 3: 6400, 4: 8000 })[n] || 4000, WIPE = 1050, EASE = 'cubic-bezier(.62, 0, .28, 1)';   // theme.css ile aynı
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

  /* ---------- 4. katman: okları bulma ve atışı düzeltme ----------
     Oklar kameranın önünden hedefe perspektifle uçar. Hedef yüzü 40 cm: yarıçap 250 birim = 200 mm. */
  const vision = (function () {
    const $ = id => document.getElementById(id);
    const feed = $('feed'), C = [320, 340], MM = .8, FLY = 520, KEEP = 5;
    const DIST = 6, NEAR = .75, LEN = .8;                  // hedef uzaklığı, çıkış derinliği, ok boyu (m)
    let shots = [], timers = [], raf = 0, fixed = false;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const clear = () => { timers.forEach(clearTimeout); timers = []; };

    // Hedef düzlemi ölçüsündeki (wx, wy) noktasının z derinliğindeki görüntüsü
    const see = (wx, wy, z) => { const f = DIST / z; return [C[0] + wx * f, C[1] + wy * f, f]; };
    function shape(s, now) {
      const t = reduce ? 9 : (now - s.t0) / FLY;
      if (t < 0) return '';
      const u = Math.min(t, 1), z = NEAR + (DIST - NEAR) * u, hx = s.x - C[0], hy = s.y - C[1];
      const pos = q => [38 + (hx - 38) * q, 46 + (hy - 46) * q - 90 * q * (1 - q)];   // alttan çıkar, hafif yay çizer
      const w = pos(u), tip = see(w[0], w[1], z);
      const age = Math.max(0, (now - s.t0 - FLY) / 1000);
      const buzz = t > 1 && age < .9 && !reduce ? 13 * Math.exp(-6.5 * age) * Math.sin(age * 62) : 0;   // saplanınca titrer
      const zn = Math.max(.32, z - LEN), nk = see(w[0] + 40 - buzz * .5, w[1] + 33 + buzz, zn);
      const dx = nk[0] - tip[0], dy = nk[1] - tip[1], roll = s.roll + (1 - u) * 7;
      const p = (q, ang, rad) => { const f = tip[2] + (nk[2] - tip[2]) * q; return [tip[0] + dx * q + Math.cos(ang) * rad * f, tip[1] + dy * q + Math.sin(ang) * rad * f].map(n => n.toFixed(1)).join(' '); };
      let h = '';
      if (t < 1) {
        const b = pos(Math.max(0, u - .1)), bz = NEAR + (DIST - NEAR) * Math.max(0, u - .1), tl = see(b[0], b[1], bz);
        h += `<path class="tl" stroke-width="${7 * tip[2]}" d="M${tip[0]} ${tip[1]}L${tl[0]} ${tl[1]}"/>`;
      } else {
        h += `<path class="sh" stroke-width="6" d="M${tip[0]} ${tip[1]}l${-dx * .75} ${dy * .8 + 6}"/>`;
        if (age < .4 && !reduce) h += `<circle class="rg" cx="${tip[0]}" cy="${tip[1]}" r="${8 + 70 * Math.sqrt(age / .4)}" stroke-width="${5 * (1 - age / .4)}" opacity="${1 - age / .4}"/>`;
      }
      const line = `d="M${p(0, 0, 0)}L${p(1, 0, 0)}"`;
      h += `<path class="ae" stroke-width="${9 * tip[2]}" ${line}/><path class="as" stroke-width="${5 * tip[2]}" ${line}/>`;
      [0, 1, 2].map(k => roll + k * 2.0944).sort((m, n) => Math.sin(m) - Math.sin(n)).forEach(g => {
        const main = Math.abs(((g - roll) % 6.2832 + 6.2832) % 6.2832) < .01;
        h += `<path class="v${main ? ' v2' : ''}" d="M${p(.52, g, 0)}L${p(.7, g, 12)}L${p(1, g, 14)}L${p(.94, g, 0)}Z"/>`;
      });
      return h + `<circle class="nk" cx="${nk[0]}" cy="${nk[1]}" r="${3.6 * nk[2]}"/>`;
    }
    function frame() {
      const now = performance.now();
      $('vArrows').innerHTML = shots.map(s => shape(s, now)).join('');
      const last = Math.max(...shots.map(s => s.t0 + FLY).filter(t => t <= now), 0), g = (now - last) / 1000;
      const jolt = last && g < .5 && !reduce ? 5 * Math.exp(-9 * g) * Math.cos(g * 55) : 0;
      $('vFace').setAttribute('transform', `translate(${(jolt * .4).toFixed(2)} ${jolt.toFixed(2)})`);
      raf = !reduce && shots.some(s => now - s.t0 < FLY + 1000) ? requestAnimationFrame(frame) : 0;
    }
    function fire(x, y) {
      shots = shots.concat({ x, y, t0: performance.now(), roll: Math.random() * 6 }).slice(-KEEP);
      if (!raf) raf = requestAnimationFrame(frame);
    }
    const box = (s, at) => {
      const n = see(s.x - C[0] + 40, s.y - C[1] + 33, DIST - LEN), x = Math.min(s.x, n[0]) - 17, y = Math.min(s.y, n[1]) - 17;
      return `<g class="hit" style="--at:${at}s"><rect class="bx4" x="${x}" y="${y}" width="${Math.abs(n[0] - s.x) + 34}" height="${Math.abs(n[1] - s.y) + 34}" rx="5"/><circle class="tp" cx="${s.x}" cy="${s.y}" r="7"/></g>`;
    };
    const boxes = atOf => { $('vBoxes').innerHTML = shots.map(s => box(s, atOf(s))).join(''); };
    function report(at) {
      const en = document.documentElement.lang === 'en', n = shots.length, g = fixed ? shots.slice(-1) : shots;
      const mx = g.reduce((q, s) => q + s.x, 0) / g.length - C[0], my = C[1] - g.reduce((q, s) => q + s.y, 0) / g.length;
      const f = v => (Math.round(v * MM) < 0 ? '−' : '+') + Math.abs(Math.round(v * MM));
      const put = (id, t, d) => { $(id).innerHTML = `<tspan class="late" style="--at:${d}s">${t}</tspan>`; };
      put('vCount', en ? `${n} arrow${n > 1 ? 's' : ''} found` : `${n} ok bulundu`, at);
      put('vMiss', fixed ? (en ? 'after correction' : 'düzeltme sonrası') : (en ? 'miss from centre' : 'merkezden sapma'), at + .2);
      put('vMiss2', `x ${f(mx)} · y ${f(my)} mm`, at + .2);
      const p = `M${C}L${C[0] + mx} ${C[1] - my}`;
      $('vErr').innerHTML = fixed ? '' : `<g class="late" style="--at:${at + .2}s"><path class="eo" d="${p}"/><path class="er" d="${p}"/><circle class="gc" cx="${C[0] + mx}" cy="${C[1] - my}" r="9"/></g>`;
    }
    const blank = () => { $('vBoxes').innerHTML = $('vErr').innerHTML = $('vCount').innerHTML = $('vMiss').innerHTML = $('vMiss2').innerHTML = ''; feed.classList.remove('is-scan'); };

    // Gösteri: üç atış → tarama → sapma → düzeltilmiş atış
    function scan() {
      clear(); shots = []; fixed = false; blank(); $('vArrows').innerHTML = '';
      const side = Math.random() < .5 ? -1 : 1, gx = C[0] + side * (92 + Math.random() * 25), gy = C[1] - 20 + Math.random() * 70, r0 = Math.random() * 6.28;
      const group = [0, 1, 2].map(k => [gx + Math.cos(r0 + k * 2.09) * 52, gy + Math.sin(r0 + k * 2.09) * 52].map(Math.round));
      const look = () => { boxes(s => ((s.y - 60) / 560 * 1.1).toFixed(2)); feed.style.setProperty('--sd', '0s'); feed.classList.add('is-scan'); report(1.15); };
      if (reduce) { group.forEach(h => fire(...h)); look(); return; }
      group.forEach((h, k) => later(() => fire(...h), 1450 + k * 480));
      later(look, 3300);
      later(() => fire(C[0] + 6, C[1] - 5), 5500);
      later(() => { fixed = true; boxes(s => s === shots[shots.length - 1] ? 0 : -1); report(.1); }, 5500 + FLY + 260);
    }
    feed.addEventListener('click', e => {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(feed.getScreenCTM().inverse());
      if (Math.hypot(p.x - C[0], p.y - C[1]) > 245) return;
      stop(); clear(); fixed = false; blank();
      fire(Math.round(p.x), Math.round(p.y));
      later(() => { boxes(s => s === shots[shots.length - 1] ? 0 : -1); report(.15); }, reduce ? 0 : FLY + 260);
    });
    new MutationObserver(() => { if ($('vCount').innerHTML) report(-1); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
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

  if (reduce) { go(5); return; }
  go(1);
  requestAnimationFrame(() => requestAnimationFrame(() => sys.classList.add('is-ready')));
  // Sahne ekrana girince başlar (telefonda metnin altında kalıyor)
  const seen = new IntersectionObserver(es => {
    if (es[0].isIntersecting) { seen.disconnect(); if (sys.dataset.s === '1') play(1); }
  }, { threshold: .3 });
  seen.observe(sys);
})();
