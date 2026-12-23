/* Elektronik gezgini: tepsideki baloncuklar parçayı anlatır, kontrol kartına tıklayınca kartın içine girilir. */
(function () {
  const box = document.getElementById('kart');
  if (!box) return;
  const $ = id => document.getElementById(id);
  const stage = box.querySelector('.xb__stage'), bubble = $('xbBubble');
  const worlds = {}; box.querySelectorAll('[data-world]').forEach(w => { worlds[w.dataset.world] = w; });
  const arts = [...bubble.querySelectorAll('.xb__a')];
  const small = matchMedia('(max-width: 860px)');
  let open = null;                                          // açık parçanın kimliği

  const parse = t => t.split(';').map(r => r.split(',').map(Number));
  const rects = b => parse(b.dataset.r || b.dataset[box.dataset.view]);
  const bound = rs => [Math.min(...rs.map(r => r[0])), Math.min(...rs.map(r => r[1])), Math.max(...rs.map(r => r[2])), Math.max(...rs.map(r => r[3]))];
  const mid = r => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
  const spots = w => [...w.querySelectorAll('.xb__s')];
  const FULL = { tray: { cad: [250, 250, 1630, 870], photo: [130, 200, 1700, 1130] }, board: [0, 0, 808, 848] };

  function put(w, s, x, y) { w.style.setProperty('--s', s.toFixed(4)); w.style.setProperty('--x', x.toFixed(1)); w.style.setProperty('--y', y.toFixed(1)); }
  function size() {
    const W = stage.clientWidth;
    if (small.matches) { const h = Math.round(Math.min(W * (box.dataset.scene === 'board' ? 1.06 : .72), 520)); stage.style.setProperty('--vh', h + 'px'); return [W, h]; }
    return [W, stage.clientHeight];
  }
  function fit(name) {
    const [W, Hh] = size(), f = name === 'board' ? FULL.board : FULL.tray[box.dataset.view];
    const s = Math.min((W - 32) / (f[2] - f[0]), (Hh - 32) / (f[3] - f[1]));
    return [s, W / 2 - (f[0] + f[2]) / 2 * s, Hh / 2 - (f[1] + f[3]) / 2 * s];
  }
  // Baloncuk yerleri: birden çok bölgesi olan parçada en büyük bölgenin ortası
  function place() {
    spots(worlds.tray).concat(spots(worlds.board)).forEach(b => {
      const rs = rects(b), big = rs.slice().sort((p, q) => (q[2] - q[0]) * (q[3] - q[1]) - (p[2] - p[0]) * (p[3] - p[1]))[0], c = mid(big);
      b.style.left = c[0] + 'px'; b.style.top = c[1] + 'px';
    });
  }
  // Sinyal/güç yolu: iki parça arasında köşeleri kırık hat
  function wire(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.min(Math.abs(dx), Math.abs(dy)), sx = Math.sign(dx), sy = Math.sign(dy);
    return Math.abs(dx) > Math.abs(dy) ? `M${a}H${b[0] - sx * k}L${b}` : `M${a}V${b[1] - sy * k}L${b}`;
  }
  function mark(w, b) {
    const W = +w.dataset.w, Hh = +w.dataset.h, dim = w.querySelector('.xb__dim'), hl = w.querySelector('.xb__hl'), fl = w.querySelector('.xb__fl');
    if (!b) { hl.innerHTML = ''; if (fl) fl.innerHTML = ''; return; }
    const rs = rects(b), extra = [];
    let lines = '';
    if (fl) {
      const all = Object.fromEntries(spots(w).map(q => [q.dataset.id, q]));
      const add = (from, to) => { const d = wire(from, to); lines += `<path d="${d}"/><path class="f" d="${d}"/>`; };
      const mcu = mid(rects(all.mcu)[0]);
      if (b.dataset.id === 'mcu') {
        ['lc', 'imu', 'pi', 'lim'].forEach(k => rects(all[k]).forEach(r => add(mid(r), mcu)));
        ['mot', 'srv'].forEach(k => rects(all[k]).forEach(r => add(mcu, mid(r))));
      }
      b.dataset.flow.split(' ').filter(Boolean).forEach(f => {
        const o = all[f.slice(1)], t = rects(o)[0]; extra.push(...rects(o));
        rs.forEach(r => f[0] === '>' ? add(mid(r), mid(t)) : add(mid(t), mid(r)));
      });
      fl.innerHTML = lines;
    }
    dim.setAttribute('d', `M-3000-3000H${W + 3000}V${Hh + 3000}H-3000Z` + rs.concat(extra).map(r => `M${r[0]} ${r[1]}H${r[2]}V${r[3]}H${r[0]}Z`).join(''));
    hl.innerHTML = rs.map(r => `<rect x="${r[0]}" y="${r[1]}" width="${r[2] - r[0]}" height="${r[3] - r[1]}" rx="4"/>`).join('');
  }

  function view() {
    const name = box.dataset.scene, w = worlds[name], b = open && w.querySelector(`[data-id="${open}"]`);
    Object.keys(worlds).forEach(k => { if (k !== name) worlds[k].inert = true; });
    w.inert = false;
    box.classList.toggle('is-open', !!b);
    bubble.hidden = !b;
    const f = fit(name), [W, Hh] = size();
    if (!b) { put(w, ...f); mark(w, null); return; }
    const r = bound(rects(b)), rw = r[2] - r[0], rh = r[3] - r[1], c = mid(r), m = small.matches;
    const room = m ? W - 40 : W - 380 - 28 - 90;
    const s = Math.max(f[0] * .7, Math.min(f[0] * 1.75, room / rw, Hh * (m ? .8 : .62) / rh));
    const used = Math.min(rw * s, room), ax = m ? W / 2 : Math.max(40 + used / 2, (W - used - 408) / 2 + used / 2);
    put(w, s, ax - c[0] * s, Hh / 2 - c[1] * s);
    mark(w, b);
    arts.forEach(a => { a.hidden = a.dataset.for !== open; });
    const list = spots(w).filter(q => q.dataset.id !== 'brd');
    $('xbNum').textContent = `${list.indexOf(b) + 1} / ${list.length}`;
    bubble.style.left = Math.min(ax + used / 2 + 30, W - 396) + 'px'; bubble.style.top = Hh / 2 + 'px';
    bubble.style.animation = 'none'; void bubble.offsetWidth; bubble.style.animation = '';
  }
  function pick(id) {
    if (id === 'brd') { enter(); return; }
    open = id; view();
    if (small.matches) stage.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  // Kartın içine giriş: tepsi karta doğru yaklaşırken kart sahnesi oradan büyür
  function enter() {
    const b = worlds.tray.querySelector('[data-id="brd"]'), r = rects(b)[0], c = mid(r), t = fit('tray'), bw = worlds.board;
    const from = [t[1] + c[0] * t[0], t[2] + c[1] * t[0]], s0 = (r[3] - r[1]) * t[0] / 848;
    open = null; mark(worlds.tray, null);
    box.dataset.scene = 'board';
    const [W, Hh] = size(), s = t[0] * 3.4;
    box.classList.remove('is-on');
    put(bw, s0, from[0] - 404 * s0, from[1] - 424 * s0);
    void bw.offsetWidth; box.classList.add('is-on');
    put(worlds.tray, s, W / 2 - c[0] * s, Hh / 2 - c[1] * s);
    view();
    $('xbBack').focus({ preventScroll: true });
  }
  function leave() { open = null; box.dataset.scene = 'tray'; mark(worlds.board, null); view(); worlds.tray.querySelector('[data-id="brd"]').focus({ preventScroll: true }); }
  function close() { const id = open, w = worlds[box.dataset.scene]; if (!id) return; open = null; view(); w.querySelector(`[data-id="${id}"]`).focus({ preventScroll: true }); }
  function move(d) {
    const l = spots(worlds[box.dataset.scene]).map(b => b.dataset.id).filter(i => i !== 'brd');
    open = l[(l.indexOf(open) + d + l.length) % l.length]; view();
  }

  box.addEventListener('click', e => {
    const b = e.target.closest('.xb__s'), sch = e.target.closest('[data-sch]'), v = e.target.closest('.xb__seg [data-view]');
    if (b) pick(b.dataset.id);
    else if (sch) {
      const tab = document.querySelector(`#elektronik [data-tab="${sch.dataset.sch}"]`);
      tab.click(); tab.closest('[data-tabs]').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      tab.focus({ preventScroll: true });
    } else if (v) {
      box.dataset.view = v.dataset.view;
      box.querySelectorAll('.xb__seg button').forEach(q => { q.classList.toggle('is-on', q === v); q.setAttribute('aria-pressed', q === v); });
      place(); view();
    } else if (open && e.target.closest('.xb__stage') && !e.target.closest('.xb__b')) close();
  });
  $('xbBack').addEventListener('click', leave);
  $('xbClose').addEventListener('click', close);
  $('xbPrev').addEventListener('click', () => move(-1));
  $('xbNext').addEventListener('click', () => move(1));
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (open) close(); else if (box.dataset.scene === 'board') leave(); }
    if (open && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); move(e.key === 'ArrowRight' ? 1 : -1); }
  });
  let lastW = 0;
  new ResizeObserver(() => { if (stage.clientWidth !== lastW) { lastW = stage.clientWidth; box.classList.remove('is-on'); view(); void box.offsetWidth; requestAnimationFrame(() => box.classList.add('is-on')); } }).observe(stage);
  place(); view();
  if (/[?&]kart\b/.test(location.search)) enter();
})();
