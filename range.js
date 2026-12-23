/* Giriş hedefi: nişangâh imleci yaylı-sönümlü bir kontrolcüyle takip eder, tıklayınca atış yapar.
   Ölçek: 1000 birim = 40 cm hedef yüzü (2,5 birim = 1 mm). */
(function () {
  const stage = document.getElementById('range');
  if (!stage) return;
  const svg = stage.querySelector('svg'), bot = stage.querySelector('.range__bot');
  const gShadow = svg.querySelector('#arShadow'), gArrows = svg.querySelector('#arrows');
  const grp = svg.querySelector('.grp'), sight = svg.querySelector('.sight');
  const oScore = document.getElementById('shotScore'), oGroup = document.getElementById('shotGroup');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MM = 2.5, SIGMA = 13.7 * MM, MAX = 12;   // sigma: 5 atışta ortalama ~42 mm grupman
  const TAIL = [104, 62];                        // okun hedeften dışarı uzanan kısmı
  const NS = 'http://www.w3.org/2000/svg';
  let hits = [], last = null, timers = [];

  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  const toFace = (cx, cy) => {
    const p = new DOMPoint(cx, cy).matrixTransform(svg.getScreenCTM().inverse());
    return [p.x - 500, p.y - 500];
  };

  function el(markup, parent) {
    const g = document.createElementNS(NS, 'g');
    g.innerHTML = markup;
    parent.appendChild(g);
    return g;
  }
  const [tx, ty] = TAIL;
  const L = Math.hypot(tx, ty), ux = tx / L, uy = ty / L;
  // Ok tüyü: gövde boyunca (geri) ve gövdeye dik (yan) koordinatlarla
  const vane = (cls, side) => `<path class="${cls}" d="M${[[44, 1], [33, 11], [9, 12], [3, 1]].map(([b, h]) =>
    `${(tx - ux * b + uy * h * side).toFixed(1)} ${(ty - uy * b - ux * h * side).toFixed(1)}`).join('L')}Z"/>`;
  const SHADOW = `<line class="ar-h" x1="0" y1="0" x2="${tx * .82}" y2="${ty + 40}"/>`;
  const ARROW = `<line class="ar-e" x1="0" y1="0" x2="${tx}" y2="${ty}"/><line class="ar-s" x1="0" y1="0" x2="${tx}" y2="${ty}"/>` +
    vane('ar-f', 1) + vane('ar-f2', -1);

  function write() {
    const en = document.documentElement.lang === 'en';
    oScore.textContent = last === null ? '·' : last === 0 ? (en ? 'Miss' : 'Iska') : last;
    let d = 0;
    hits.forEach((a, i) => hits.slice(i + 1).forEach(b => { d = Math.max(d, Math.hypot(a.x - b.x, a.y - b.y)); }));
    oGroup.textContent = hits.length > 1 ? Math.round(d / MM) + ' mm' : '·';
    if (hits.length > 1) {
      const cx = hits.reduce((s, h) => s + h.x, 0) / hits.length, cy = hits.reduce((s, h) => s + h.y, 0) / hits.length;
      grp.setAttribute('cx', cx); grp.setAttribute('cy', cy);
      grp.setAttribute('r', Math.max(...hits.map(h => Math.hypot(h.x - cx, h.y - cy))) + 9);
    } else grp.setAttribute('r', 0);
  }

  function land(x, y, sh, ar) {
    const d = Math.hypot(x, y);
    last = d >= 500 ? 0 : 10 - Math.floor(d / 50);
    if (last === 0) { sh.remove(); ar.remove(); }
    else {
      sh.style.visibility = 'visible';
      hits.push({ x, y, sh, ar });
      if (hits.length > MAX) { const o = hits.shift(); o.sh.remove(); o.ar.remove(); }
    }
    write();
  }

  function shoot(ax, ay, instant) {
    const x = ax + gauss() * SIGMA, y = ay + gauss() * SIGMA;
    const at = `translate(${x}px, ${y}px)`;
    const sh = el(SHADOW, gShadow), ar = el(ARROW, gArrows);
    sh.style.transform = ar.style.transform = at;
    sh.style.visibility = 'hidden';
    if (instant || reduce || !ar.animate) { land(x, y, sh, ar); return; }
    const b = bot.getBoundingClientRect();
    const [sx, sy] = toFace(b.left + b.width * .16, b.top + b.height * .24);   // yayın konumu
    bot.classList.remove('is-kick'); void bot.offsetWidth; bot.classList.add('is-kick');
    ar.animate([{ transform: `translate(${sx}px, ${sy}px) scale(1.7)` }, { transform: at + ' scale(1)' }],
      { duration: 230, easing: 'cubic-bezier(.3,.1,.7,1)' }).onfinish = () => {
      land(x, y, sh, ar);
      if (ar.isConnected) ar.animate([5, -3.5, 2, -1, 0].map(r => ({ transform: `${at} rotate(${r}deg)` })), { duration: 340 });
    };
  }

  function clear() {
    timers.forEach(clearTimeout); timers = [];
    hits = []; last = null; gShadow.textContent = ''; gArrows.textContent = '';
    write();
  }
  function series() {
    clear(); aim(0, 0);
    for (let i = 0; i < 5; i++) {
      if (reduce) shoot(0, 0, true);
      else timers.push(setTimeout(() => shoot(0, 0), 250 + i * 430));
    }
  }

  // Nişangâh: kapalı çevrim takip (yay + sönüm)
  const s = { x: 0, y: 0, vx: 0, vy: 0, gx: 0, gy: 0 };
  let raf = 0, t0 = 0;
  function tick(t) {
    const dt = Math.min((t - t0) / 1000, .032); t0 = t;
    s.vx += ((s.gx - s.x) * 130 - s.vx * 12) * dt; s.vy += ((s.gy - s.y) * 130 - s.vy * 12) * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    const rest = Math.abs(s.gx - s.x) + Math.abs(s.gy - s.y) + Math.abs(s.vx) + Math.abs(s.vy) < .6;
    if (rest) { s.x = s.gx; s.y = s.gy; s.vx = s.vy = 0; }
    sight.setAttribute('transform', `translate(${s.x} ${s.y})`);
    raf = rest ? 0 : requestAnimationFrame(tick);
  }
  function aim(x, y) {
    s.gx = x; s.gy = y;
    if (reduce) { s.x = x; s.y = y; sight.setAttribute('transform', `translate(${x} ${y})`); return; }
    if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(tick); }
  }

  const area = stage.closest('.range');
  area.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim(...toFace(e.clientX, e.clientY)); });
  area.addEventListener('pointerleave', () => aim(0, 0));
  stage.addEventListener('click', e => {
    timers.forEach(clearTimeout); timers = [];
    const p = toFace(e.clientX, e.clientY); aim(...p); shoot(...p);
  });
  document.getElementById('shotSeries').addEventListener('click', series);
  new MutationObserver(write).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  write();
  if (reduce) series(); else timers.push(setTimeout(series, 500));
})();
