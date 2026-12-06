/* ARC-HIT proje sayfası etkileşimleri */
(function () {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hero görseli: yüklenince hafif yakınlaşma
  const heroFig = document.querySelector('.ph__media');
  if (heroFig) requestAnimationFrame(() => heroFig.classList.add('is-in'));

  // Render ↔ Prototip ve PCB üst/alt yüz geçişleri
  document.querySelectorAll('.pair, .pcb').forEach(card => {
    card.querySelectorAll('.seg button').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        card.dataset.mode = btn.dataset.show;
        card.querySelectorAll('.seg button').forEach(b => b.classList.toggle('is-on', b === btn));
      });
    });
  });

  // Sekmeler (şemalar, arayüz)
  document.querySelectorAll('[data-tabs]').forEach(box => {
    const tabs = [...box.querySelectorAll('[data-tab]')];
    const panels = [...box.querySelectorAll('[data-panel]')];
    tabs.forEach(t => {
      t.setAttribute('aria-selected', t.classList.contains('is-on'));
      t.addEventListener('click', () => {
        tabs.forEach(x => { x.classList.toggle('is-on', x === t); x.setAttribute('aria-selected', x === t); });
        panels.forEach(p => p.classList.toggle('is-on', p.dataset.panel === t.dataset.tab));
      });
    });
  });

  // Montaj şeridi: ileri/geri
  const strip = document.getElementById('buildStrip');
  document.querySelectorAll('[data-strip]').forEach(b => {
    b.addEventListener('click', () => {
      const item = strip.querySelector('li');
      const step = item ? item.getBoundingClientRect().width + 16 : 280;
      strip.scrollBy({ left: step * 2 * +b.dataset.strip, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  // Kinematik simülasyon oynatıcı
  const KIN = [ { x: '0.0', a: '0.00' }, { x: '13.3', a: '1.16' }, { x: '40.6', a: '11.30' }, { x: '55.0', a: '20.94' } ];
  const kinImgs = [...document.querySelectorAll('#kinStage img')];
  const range = document.getElementById('kinRange');
  const read = document.getElementById('kinRead');
  const play = document.getElementById('kinPlay');
  let kinTimer = null, kinStarted = false;
  function kinShow(i) {
    kinImgs.forEach((im, j) => im.classList.toggle('is-on', j === i));
    range.value = i;
    read.innerHTML = `<span>X = <b>${KIN[i].x}</b> cm</span><span>α = <b>${KIN[i].a}°</b></span>`;
  }
  function kinStop() { clearInterval(kinTimer); kinTimer = null; play.classList.remove('is-playing'); }
  function kinStart() {
    kinStop();
    play.classList.add('is-playing');
    kinTimer = setInterval(() => kinShow((+range.value + 1) % KIN.length), 1400);
  }
  if (range) {
    range.addEventListener('input', () => { kinStop(); kinShow(+range.value); });
    play.addEventListener('click', () => (kinTimer ? kinStop() : kinStart()));
    // Ekrana girince kendiliğinden bir kez oynamaya başlasın
    if (!reduceMotion) {
      new IntersectionObserver((entries, obs) => {
        entries.forEach(en => { if (en.isIntersecting && !kinStarted) { kinStarted = true; kinStart(); obs.disconnect(); } });
      }, { threshold: 0.5 }).observe(document.getElementById('kinStage'));
    }
  }

  // Lightbox
  const lb = document.getElementById('lb');
  const lbImg = document.getElementById('lbImg');
  const lbCap = document.getElementById('lbCap');
  const lbCount = document.getElementById('lbCount');
  let group = [], idx = 0, lastFocus = null;

  function capOf(el) {
    const key = el.dataset.capKey;
    if (key) {
      const src = document.querySelector(`[data-i18n="${key}"]`);
      if (src) return src.textContent.trim();
    }
    return el.alt || '';
  }
  function show(i) {
    idx = (i + group.length) % group.length;
    const el = group[idx];
    lbImg.src = el.dataset.full || el.src;
    lbImg.alt = capOf(el);
    lbCap.textContent = capOf(el);
    lbCount.textContent = group.length > 1 ? `${idx + 1} / ${group.length}` : '';
    lb.querySelectorAll('.lb__nav').forEach(n => (n.hidden = group.length < 2));
    // yeniden animasyon
    lbImg.style.animation = 'none'; void lbImg.offsetWidth; lbImg.style.animation = '';
  }
  function open(el) {
    const g = el.dataset.lb;
    group = [...document.querySelectorAll(`[data-lb="${g}"]`)].filter(x => x.offsetParent !== null || x === el);
    lastFocus = document.activeElement;
    lb.hidden = false;
    document.body.classList.add('lb-open');
    show(group.indexOf(el));
    document.getElementById('lbClose').focus();
  }
  function close() {
    lb.hidden = true;
    document.body.classList.remove('lb-open');
    lbImg.removeAttribute('src');
    if (lastFocus) lastFocus.focus();
  }
  document.querySelectorAll('[data-lb]').forEach(el => {
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.addEventListener('click', () => open(el));
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(el); } });
  });
  document.getElementById('lbClose').addEventListener('click', close);
  document.getElementById('lbPrev').addEventListener('click', () => show(idx - 1));
  document.getElementById('lbNext').addEventListener('click', () => show(idx + 1));
  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') show(idx + 1);
    else if (e.key === 'ArrowLeft') show(idx - 1);
  });
  // Dokunmatik kaydırma
  let tx = null;
  lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
    tx = null;
  });
})();
