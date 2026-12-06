/* Sporcu Duruş Analizi: hero girişi ve senkron üç kamera oynatıcısı */
(function () {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const tri = document.querySelector('.tri');
  if (tri) requestAnimationFrame(() => tri.classList.add('is-in'));

  // Her kamera için 6×8 karelik bir sprite: aynı indeks = aynı an
  const box = document.getElementById('senkron');
  if (!box) return;
  const views = [...box.querySelectorAll('.sync__f')];
  const range = document.getElementById('syncRange');
  const play = document.getElementById('syncPlay');
  const read = document.getElementById('syncRead');
  const N = 48, COLS = 6, ROWS = 8, DURATION = 9.85, STEP_MS = 110;
  let timer = null, ready = false, visible = false, userPaused = false;

  range.disabled = play.disabled = true;

  function show(i) {
    const x = (i % COLS) / (COLS - 1) * 100;
    const y = Math.floor(i / COLS) / (ROWS - 1) * 100;
    views.forEach(v => { v.style.backgroundPosition = `${x}% ${y}%`; });
    range.value = i;
    read.innerHTML = `<span>t = <b>${(i * DURATION / (N - 1)).toFixed(2)}</b> s</span><span><b>${i + 1}</b> / ${N}</span>`;
  }
  function stop() { clearInterval(timer); timer = null; play.classList.remove('is-playing'); }
  function start() {
    if (!ready) return;
    stop();
    play.classList.add('is-playing');
    timer = setInterval(() => show((+range.value + 1) % N), STEP_MS);
  }

  function load() {
    let left = views.length;
    views.forEach(v => {
      const im = new Image();
      im.onload = () => {
        v.style.backgroundImage = `url(${v.dataset.sprite})`;
        if (--left === 0) {
          ready = true;
          box.classList.add('is-ready');
          range.disabled = play.disabled = false;
          show(0);
          if (visible && !reduceMotion && !userPaused) start();
        }
      };
      im.src = v.dataset.sprite;
    });
  }

  range.addEventListener('input', () => { userPaused = true; stop(); show(+range.value); });
  play.addEventListener('click', () => {
    if (timer) { userPaused = true; stop(); } else { userPaused = false; start(); }
  });

  // Yaklaşınca sprite'ları yükle; ekrandayken oynat, çıkınca duraklat
  let loading = false;
  new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting && !loading) { loading = true; load(); } });
  }, { rootMargin: '600px 0px' }).observe(box);
  new IntersectionObserver(entries => {
    entries.forEach(en => {
      visible = en.isIntersecting;
      if (visible && ready && !userPaused && !reduceMotion) start();
      else if (!visible) stop();
    });
  }, { threshold: 0.35 }).observe(box);
})();
