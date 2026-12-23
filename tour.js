/* Robot turu: modelin bir noktasına tıklayınca oraya yaklaşır, ardından o bölgenin fotoğrafı açılır. */
(function () {
  const box = document.getElementById('tur');
  if (!box) return;
  const $ = id => document.getElementById(id);
  const stage = box.querySelector('.xb__stage'), world = $('rtWorld'), pic = $('rtPic'), img = $('rtImg'), thumbs = $('rtThumbs'), bubble = $('rtBubble');
  const pins = [...world.querySelectorAll('.xb__s')], arts = [...bubble.querySelectorAll('.xb__a')];
  const small = matchMedia('(max-width: 860px)'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const FULL = [0, 0, 800, 1080];                           // modelin görüntüdeki sınırları
  let open = null, timer = 0;

  function put(s, x, y) { world.style.setProperty('--s', s.toFixed(4)); world.style.setProperty('--x', x.toFixed(1)); world.style.setProperty('--y', y.toFixed(1)); }
  function area() {
    const W = stage.clientWidth;
    if (!small.matches) return [W - 440, stage.clientHeight];
    const h = Math.round(Math.min(W * 1.12, 560)); stage.style.setProperty('--vh', h + 'px'); return [W, h];
  }
  // Modeli yerleştir: kapalıyken bütün robot, açıkken seçilen nokta ortada
  function frame() {
    const [W, H] = area(), s = Math.min((W - 32) / (FULL[2] - FULL[0]), (H - 32) / (FULL[3] - FULL[1]));
    if (!open) { put(s, W / 2 - (FULL[0] + FULL[2]) / 2 * s, H / 2 - (FULL[1] + FULL[3]) / 2 * s); return; }
    const p = pins.find(q => q.dataset.id === open), z = s * p.dataset.z;
    put(z, W / 2 - parseFloat(p.style.left) * z, H / 2 - parseFloat(p.style.top) * z);
  }
  function show(b) {
    const model = b.dataset.src.startsWith('render') || b.dataset.src.endsWith('render');
    thumbs.querySelectorAll('button').forEach(q => { q.classList.toggle('is-on', q === b); q.setAttribute('aria-pressed', q === b); });
    pic.classList.toggle('is-model', model);
    img.src = `assets/arc-hit/${b.dataset.src}.webp`; img.style.objectPosition = b.dataset.pos || '';
    pic.classList.remove('is-swap'); void pic.offsetWidth; pic.classList.add('is-swap');
  }
  function pick(id) {
    clearTimeout(timer);
    const art = arts.find(a => a.dataset.for === id), n = pins.findIndex(p => p.dataset.id === id), name = art.querySelector('h4').textContent;
    open = id;
    box.classList.add('is-open'); box.classList.remove('is-pic'); $('rtBack').hidden = false;
    arts.forEach(a => { a.hidden = a !== art; });
    bubble.hidden = false; bubble.style.animation = 'none'; void bubble.offsetWidth; bubble.style.animation = '';
    $('rtNum').textContent = `${n + 1} / ${pins.length}`;
    frame();
    const list = art.dataset.pics.split(' ').map(t => t.split(':'));
    new Image().src = `assets/arc-hit/${list[0][0]}.webp`;
    // Fotoğraf, model o noktaya vardıktan sonra açılır
    timer = setTimeout(() => {
      thumbs.innerHTML = list.map(([f, p], i) => `<button type="button" data-src="${f}" data-pos="${p ? p.split(',').map(v => v + '%').join(' ') : ''}" aria-label="${name} ${i + 1}"><img src="assets/arc-hit/${f}-t.webp" alt=""></button>`).join('');
      img.alt = name; pic.setAttribute('aria-hidden', 'false');
      show(thumbs.firstElementChild);
      const go = () => { if (open === id) box.classList.add('is-pic'); };
      img.decode().then(go, go);
    }, still.matches ? 0 : 1000);
    if (small.matches) stage.scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' });
  }
  function close() {
    if (!open) return;
    const id = open; clearTimeout(timer); open = null;
    box.classList.remove('is-open', 'is-pic'); bubble.hidden = true; $('rtBack').hidden = true; pic.setAttribute('aria-hidden', 'true');
    frame(); pins.find(p => p.dataset.id === id).focus({ preventScroll: true });
  }
  const move = d => pick(pins[(pins.findIndex(p => p.dataset.id === open) + d + pins.length) % pins.length].dataset.id);

  box.addEventListener('click', e => {
    const b = e.target.closest('.xb__s'), l = e.target.closest('[data-pick]'), t = e.target.closest('#rtThumbs button');
    if (b) pick(b.dataset.id); else if (l) { pick(l.dataset.pick); $('rtNext').focus({ preventScroll: true }); } else if (t) show(t);
  });
  ['pointerover', 'pointerout', 'focusin', 'focusout'].forEach(ev => $('rtList').addEventListener(ev, e => {
    const l = e.target.closest('[data-pick]'); if (l) pins.find(p => p.dataset.id === l.dataset.pick).classList.toggle('is-hot', ev === 'pointerover' || ev === 'focusin');
  }));
  $('rtClose').addEventListener('click', close); $('rtBack').addEventListener('click', close);
  $('rtPrev').addEventListener('click', () => move(-1)); $('rtNext').addEventListener('click', () => move(1));
  box.addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); move(e.key === 'ArrowRight' ? 1 : -1); }
  });
  let lastW = 0;
  new ResizeObserver(() => { if (stage.clientWidth === lastW) return; lastW = stage.clientWidth; box.classList.remove('is-on'); frame(); void box.offsetWidth; requestAnimationFrame(() => box.classList.add('is-on')); }).observe(stage);
})();
