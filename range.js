/* ARC-HIT sayfası: "Sen ve ARC-HIT" atış turu.
   Ziyaretçinin nişangâhı el titremesiyle salınır; ARC-HIT merkeze küçük bir dağılımla atar.
   Ölçek: 1000 birim = 40 cm hedef yüzü (2,5 birim = 1 mm). */
(function () {
  const stage = document.getElementById('range');
  if (!stage) return;
  const $ = id => document.getElementById(id);
  const svg = stage.querySelector('svg'), bot = stage.querySelector('.range__bot');
  const gShadow = svg.querySelector('#arShadow'), gArrows = svg.querySelector('#arrows');
  const grp = svg.querySelector('.grp'), sight = svg.querySelector('.sight');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MM = 2.5, N = 5;
  const SIGMA = 13.7 * MM;                       // 5 atışta ortalama ~42 mm grupman
  const TAIL = [104, 62];                        // okun hedeften dışarı uzanan kısmı
  const NS = 'http://www.w3.org/2000/svg';
  const sides = {
    you: { hits: [], fired: 0, group: $('youGroup'), dots: $('youDots') },
    bot: { hits: [], fired: 0, group: $('botGroup'), dots: $('botDots') }
  };
  let timers = [];

  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  const toFace = (cx, cy) => {
    const p = new DOMPoint(cx, cy).matrixTransform(svg.getScreenCTM().inverse());
    return [p.x - 500, p.y - 500];
  };

  /* ---------- Ok çizimi ---------- */
  function el(markup, parent, cls) {
    const g = document.createElementNS(NS, 'g');
    if (cls) g.setAttribute('class', cls);
    g.innerHTML = markup;
    parent.appendChild(g);
    return g;
  }
  const [tx, ty] = TAIL, L = Math.hypot(tx, ty), ux = tx / L, uy = ty / L;
  // Ok tüyü: gövde boyunca (geri) ve gövdeye dik (yan) koordinatlarla
  const vane = (cls, side) => `<path class="${cls}" d="M${[[44, 1], [33, 11], [9, 12], [3, 1]].map(([b, h]) =>
    `${(tx - ux * b + uy * h * side).toFixed(1)} ${(ty - uy * b - ux * h * side).toFixed(1)}`).join('L')}Z"/>`;
  const SHADOW = `<line class="ar-h" x1="0" y1="0" x2="${tx * .82}" y2="${ty + 40}"/>`;
  const ARROW = `<line class="ar-e" x1="0" y1="0" x2="${tx}" y2="${ty}"/><line class="ar-s" x1="0" y1="0" x2="${tx}" y2="${ty}"/>` +
    vane('ar-f', 1) + vane('ar-f2', -1);

  /* ---------- Sonuçlar ---------- */
  function spread(hits) {
    let d = 0;
    hits.forEach((a, i) => hits.slice(i + 1).forEach(b => { d = Math.max(d, Math.hypot(a.x - b.x, a.y - b.y)); }));
    return Math.round(d / MM);
  }
  const zone = v => v >= 9 ? 'z9' : v >= 7 ? 'z7' : v >= 5 ? 'z5' : v >= 3 ? 'z3' : '';

  function write() {
    const en = document.documentElement.lang === 'en';
    for (const k in sides) {
      const p = sides[k];
      p.group.textContent = p.hits.length > 1 ? spread(p.hits) + ' mm' : '·';
      p.dots.innerHTML = Array.from({ length: N }, (_, i) => {
        const h = p.hits[i];
        return h ? `<i class="${zone(h.score)}">${h.score || '×'}</i>` : '<i></i>';
      }).join('');
    }
    const you = sides.you.hits, b = sides.bot.hits, left = N - you.length;
    const yg = spread(you), bg = spread(b);
    let m;
    if (!you.length) m = en
      ? 'Five arrows each, smallest group wins. Your sight shakes like a real hand. ARC-HIT’s scatter is tuned to its measured 42 mm average.'
      : 'Beşer ok, en dar grupman kazanır. Senin nişangâhın gerçek bir el gibi titrer. ARC-HIT’in dağılımı, testlerde ölçülen 42 mm ortalamaya ayarlı.';
    else if (left > 0) m = en ? `${left} arrow${left > 1 ? 's' : ''} left. Hold still and the sight settles.` : `${left} okun kaldı. Sabit tutarsan nişangâh durulur.`;
    else if (b.length < N) m = en ? `Your group: <strong>${yg} mm</strong>. Now let ARC-HIT shoot.` : `Grupmanın <strong>${yg} mm</strong>. Şimdi ARC-HIT atsın.`;
    else if (yg > bg) m = en
      ? `<strong>ARC-HIT is tighter by ${yg - bg} mm.</strong> That gap is the human factor this project removes.`
      : `<strong>ARC-HIT ${yg - bg} mm daha dar.</strong> Aradaki fark, bu projenin ortadan kaldırdığı insan faktörü.`;
    else m = en
      ? '<strong>You matched the robot.</strong> Can you do it again? Repeating it is the hard part.'
      : '<strong>Robotu yakaladın.</strong> Bir daha yapabilir misin? Zor olan tekrarlamak.';
    if ($('duelMsg').innerHTML !== m) $('duelMsg').innerHTML = m;

    const g = you.length > 1 ? you : b;          // çember: ziyaretçi attıysa onun grubu
    if (g.length > 1) {
      const cx = g.reduce((a, h) => a + h.x, 0) / g.length, cy = g.reduce((a, h) => a + h.y, 0) / g.length;
      grp.setAttribute('cx', cx); grp.setAttribute('cy', cy);
      grp.setAttribute('r', Math.max(...g.map(h => Math.hypot(h.x - cx, h.y - cy))) + 9);
    } else grp.setAttribute('r', 0);
  }

  /* ---------- Atış ---------- */
  function clear(k) {
    const p = sides[k];
    p.token = {}; p.fired = 0;
    p.hits.forEach(h => { h.sh.remove(); h.ar.remove(); });
    p.hits = [];
    write();
  }

  function shoot(k, x, y) {
    const side = sides[k], token = side.token, at = `translate(${x}px, ${y}px)`;
    const sh = el(SHADOW, gShadow), ar = el(ARROW, gArrows, k === 'you' ? 'ar-u' : '');
    side.fired++;
    sh.style.transform = ar.style.transform = at;
    sh.style.visibility = 'hidden';
    const land = () => {
      if (side.token !== token) { sh.remove(); ar.remove(); return; }
      const d = Math.hypot(x, y), score = d >= 500 ? 0 : 10 - Math.floor(d / 50);
      if (score) sh.style.visibility = 'visible'; else ar.style.visibility = 'hidden';
      side.hits.push({ x, y, sh, ar, score });
      write();
    };
    if (reduce || !ar.animate) { land(); return; }
    let from = `translate(${x * .4}px, 900px) scale(3.4)`;   // ziyaretçinin oku ekranın önünden gelir
    if (k === 'bot') {
      const b = bot.getBoundingClientRect();
      const [sx, sy] = toFace(b.left + b.width * .16, b.top + b.height * .24);
      from = `translate(${sx}px, ${sy}px) scale(1.7)`;
      bot.classList.remove('is-kick'); void bot.offsetWidth; bot.classList.add('is-kick');
    }
    ar.animate([{ transform: from }, { transform: at + ' scale(1)' }], { duration: 230, easing: 'cubic-bezier(.3,.1,.7,1)' }).onfinish = () => {
      land();
      if (ar.isConnected) ar.animate([5, -3.5, 2, -1, 0].map(r => ({ transform: `${at} rotate(${r}deg)` })), { duration: 340 });
    };
  }

  function series(delay) {
    timers.forEach(clearTimeout); timers = [];
    clear('bot');
    for (let i = 0; i < N; i++) {
      const go = () => shoot('bot', gauss() * SIGMA, gauss() * SIGMA);
      if (reduce) go(); else timers.push(setTimeout(go, delay + i * 430));
    }
  }

  function release() {
    if (sides.you.fired >= N) clear('you');
    shoot('you', s.x, s.y);
    s.vx += gauss() * 420; s.vy -= 520;            // geri tepme
  }

  /* ---------- Nişangâh: yay-sönüm takibi + el titremesi ---------- */
  const s = { x: 0, y: 0, vx: 0, vy: 0, gx: 0, gy: 0, hold: 0 };
  let raf = 0, t0 = 0, manual = false, onScreen = true, pointer = 'mouse';
  function tick(t) {
    const dt = Math.max(0, Math.min((t - t0) / 1000, .032)), T = t / 1000; t0 = t;
    s.hold = manual ? Math.min(s.hold + dt / 2.2, 1) : 0;
    const amp = manual ? 125 - 50 * s.hold : 0;     // nişan tutuldukça titreme azalır, hiç bitmez
    const gx = s.gx + amp * (Math.sin(T * 1.9) * .6 + Math.sin(T * 4.3 + 1) * .3 + Math.sin(T * 11) * .1);
    const gy = s.gy + amp * (Math.cos(T * 1.5) * .6 + Math.sin(T * 3.7 + 2) * .3 + Math.cos(T * 12) * .1);
    s.vx += ((gx - s.x) * 130 - s.vx * 13) * dt; s.vy += ((gy - s.y) * 130 - s.vy * 13) * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    const rest = !manual && Math.abs(s.x - s.gx) + Math.abs(s.y - s.gy) + Math.abs(s.vx) + Math.abs(s.vy) < .6;
    sight.setAttribute('transform', `translate(${s.x} ${s.y})`);
    raf = rest || !onScreen ? 0 : requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && onScreen) { t0 = performance.now(); raf = requestAnimationFrame(tick); } };
  function aim(x, y, on) {
    if (Math.hypot(x - s.gx, y - s.gy) > 60) s.hold = 0;
    s.gx = x; s.gy = y; manual = on; wake();
  }

  stage.addEventListener('pointerdown', e => { pointer = e.pointerType; });
  const onFace = p => Math.hypot(...p) < 520;      // hedefin dışında nişangâh merkeze döner, atış yapılmaz
  stage.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const p = toFace(e.clientX, e.clientY);
    if (onFace(p)) aim(...p, true); else if (manual) aim(0, 0, false);
  });
  stage.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') aim(0, 0, false); });
  stage.addEventListener('click', e => {
    // Dokunmatikte ilk dokunuş nişanı açar, sonrakiler oku bırakır
    if (pointer !== 'mouse' && !manual) { aim(0, 0, true); return; }
    const p = toFace(e.clientX, e.clientY);
    if (pointer === 'mouse' && !onFace(p)) return;
    if (!manual) aim(...p, true);
    release();
  });
  $('youShoot').addEventListener('click', () => {
    const r = stage.getBoundingClientRect();
    if (r.top < 0) stage.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    if (manual) release(); else aim(0, 0, true);   // ilk basış nişan alır, sonraki basışlar atar
  });
  $('botShoot').addEventListener('click', () => series(150));
  new IntersectionObserver(es => { onScreen = es[0].isIntersecting; if (onScreen && manual) wake(); }).observe(stage);
  new MutationObserver(write).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  write();
  // Robotun ilk serisi, bölüm ekrana girince başlar
  const first = new IntersectionObserver(es => { if (es[0].isIntersecting) { first.disconnect(); series(500); } }, { threshold: .35 });
  first.observe(stage);
})();
