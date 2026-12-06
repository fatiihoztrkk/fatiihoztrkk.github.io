/* ROS Ball Chaser: videolar ve üç bölgeli görüş demosu */
(function () {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  // Videolar: ekrandayken oynat, çıkınca duraklat
  const vids = [...document.querySelectorAll('video.rvid')];
  if (reduceMotion) vids.forEach(v => { v.removeAttribute('autoplay'); v.controls = true; v.pause(); });
  else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        const v = en.target;
        if (en.isIntersecting) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); }
        else v.pause();
      });
    }, { threshold: 0.25 });
    vids.forEach(v => io.observe(v));
  }

  // Üç bölgeli demo
  const cam = document.getElementById('zdCam');
  if (!cam) return;
  const ball = document.getElementById('zdBall');
  const scan = document.getElementById('zdScan');
  const hint = document.getElementById('zdHint');
  const elCol = document.getElementById('zdCol');
  const elZone = document.getElementById('zdZone');
  const elAct = document.getElementById('zdAct');
  const elTw = document.getElementById('zdTwist');
  const arrow = document.getElementById('zdArrow');
  const toggle = document.getElementById('zdToggle');
  const zones = [...cam.querySelectorAll('.zd__zones span')];
  const rows = [...document.querySelectorAll('.ztab tbody tr')];
  const W = 800;

  const T = {
    tr: { z: ['Sol', 'Orta', 'Sağ'], none: 'Top yok', act: ['Sola dön', 'İleri git', 'Sağa dön'], stop: 'Dur', hide: 'Topu kaldır', show: 'Topu geri koy' },
    en: { z: ['Left', 'Center', 'Right'], none: 'No ball', act: ['Turn left', 'Drive forward', 'Turn right'], stop: 'Stop', hide: 'Remove ball', show: 'Put ball back' }
  };
  const CMD = [[0, 0.5], [0.5, 0], [0, -0.5]];
  const ARROW = ['rotate(-90deg)', 'none', 'rotate(90deg)'];

  let x = 400, present = true, dragging = false;

  function render() {
    const t = T[root.lang === 'en' ? 'en' : 'tr'];
    ball.hidden = !present;
    ball.style.left = (x / W * 100) + '%';
    ball.setAttribute('aria-valuenow', Math.round(x));
    const z = present ? (x < W / 3 ? 0 : x < 2 * W / 3 ? 1 : 2) : -1;
    zones.forEach((s, i) => s.classList.toggle('is-on', i === z));
    rows.forEach(r => r.classList.toggle('is-on', +r.dataset.z === z));
    scan.style.left = present ? (x / W * 100) + '%' : '';
    scan.hidden = !present;
    elCol.textContent = present ? Math.round(x) : '-1';
    elZone.textContent = z < 0 ? t.none : t.z[z];
    const [lx, az] = z < 0 ? [0, 0] : CMD[z];
    elAct.textContent = z < 0 ? t.stop : t.act[z];
    elTw.textContent = `linear_x = ${lx.toFixed(1)} · angular_z = ${az.toFixed(1)}`;
    arrow.classList.toggle('is-stop', z < 0);
    arrow.style.transform = z < 0 ? '' : ARROW[z];
    toggle.textContent = present ? t.hide : t.show;
    ball.setAttribute('aria-valuetext', z < 0 ? t.none : `${Math.round(x)} · ${t.z[z]} · ${t.act[z]}`);
  }

  function setFromPointer(e) {
    const r = cam.getBoundingClientRect();
    x = Math.min(W - 1, Math.max(0, (e.clientX - r.left) / r.width * W));
    render();
  }
  cam.addEventListener('pointerdown', e => {
    if (!present) return;
    dragging = true; cam.setPointerCapture(e.pointerId); cam.classList.add('is-drag');
    hint.classList.add('is-gone'); setFromPointer(e); e.preventDefault();
  });
  cam.addEventListener('pointermove', e => { if (dragging) setFromPointer(e); });
  const end = () => { dragging = false; cam.classList.remove('is-drag'); };
  cam.addEventListener('pointerup', end);
  cam.addEventListener('pointercancel', end);
  ball.addEventListener('keydown', e => {
    const step = e.shiftKey ? 80 : 20;
    if (e.key === 'ArrowLeft') x = Math.max(0, x - step);
    else if (e.key === 'ArrowRight') x = Math.min(W - 1, x + step);
    else if (e.key === 'Home') x = 0;
    else if (e.key === 'End') x = W - 1;
    else return;
    e.preventDefault(); hint.classList.add('is-gone'); render();
  });
  toggle.addEventListener('click', () => { present = !present; render(); });

  // Dil değişince metinleri yenile
  new MutationObserver(render).observe(root, { attributes: true, attributeFilter: ['lang'] });

  // Kısa bir tanıtım: top bölgeler arasında gezinir, kullanıcı dokununca durur
  if (!reduceMotion) {
    let touched = false, t0 = null, raf = null;
    const stopIntro = () => { touched = true; if (raf) cancelAnimationFrame(raf); };
    cam.addEventListener('pointerdown', stopIntro);
    ball.addEventListener('keydown', stopIntro);
    toggle.addEventListener('click', stopIntro);
    const loop = ts => {
      if (touched) return;
      if (t0 == null) t0 = ts;
      const p = (ts - t0) / 1000;
      if (p > 14) { x = 400; render(); return; } // iki tur sonra ortada bırak
      x = 400 + Math.sin(p * 0.9) * 330;
      render();
      raf = requestAnimationFrame(loop);
    };
    new IntersectionObserver((ents, obs) => {
      if (ents[0].isIntersecting && !touched) { raf = requestAnimationFrame(loop); obs.disconnect(); }
    }, { threshold: 0.5 }).observe(cam);
  }
  render();
})();
