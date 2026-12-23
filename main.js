document.documentElement.classList.add('js');

// Yıl
document.getElementById('year').textContent = new Date().getFullYear();

// Tema
const root = document.documentElement;
document.getElementById('themeToggle').addEventListener('click', () => {
  const current = root.dataset.theme ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = current === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
});

// Mobil menü
const menuBtn = document.getElementById('menuToggle');
const links = document.getElementById('navLinks');
menuBtn.addEventListener('click', () => {
  const open = links.classList.toggle('is-open');
  menuBtn.setAttribute('aria-expanded', open);
});
links.addEventListener('click', e => {
  if (e.target.tagName === 'A') {
    links.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
  }
});

// Navigasyon kenarlığı + okuma çubuğu
const nav = document.querySelector('.nav');
const bar = document.getElementById('progress');
// Okuma çubuğu: ok, sayfa ilerledikçe sağdaki küçük hedefe uçar
bar.innerHTML = '<svg viewBox="0 0 40 16"><path d="M2 8H34" stroke="currentColor" stroke-width="2"/><path d="M40 8L31 4.4V11.6Z" fill="currentColor"/><path d="M1 8L4 2H13L11 8Z" fill="#35d14a"/><path d="M1 8L4 14H13L11 8Z" fill="#1f9c33"/></svg>';
const goal = document.createElement('div');
goal.className = 'progress__t';
goal.setAttribute('aria-hidden', 'true');
bar.after(goal);
const onScroll = () => {
  nav.classList.toggle('is-scrolled', scrollY > 8);
  const max = document.documentElement.scrollHeight - innerHeight;
  const p = max > 0 ? Math.min(scrollY / max, 1) : 0;
  bar.style.setProperty('--p', p);
  goal.classList.toggle('is-hit', p > .995);
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Aktif bölüm
const navAnchors = [...links.querySelectorAll('a')];
const spy = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navAnchors.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + entry.target.id));
    }
  });
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('main section[id]').forEach(s => spy.observe(s));

// Kaydırınca beliren öğeler
const reveal = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      reveal.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });
document.querySelectorAll('.reveal').forEach(el => reveal.observe(el));

// Sayaç animasyonu
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const counter = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target, end = +el.dataset.count, t0 = performance.now();
    const step = t => {
      const p = Math.min((t - t0) / 900, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    counter.unobserve(el);
  });
});
if (!reduce) document.querySelectorAll('[data-count]').forEach(el => counter.observe(el));

// YouTube: tıklanınca yükle (sayfa hızlı açılsın)
document.querySelectorAll('.video[data-yt]').forEach(btn => {
  btn.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${btn.dataset.yt}?autoplay=1&rel=0`;
    f.title = 'ARC-HIT sistem demo videosu';
    f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
    f.allowFullscreen = true;
    btn.replaceWith(f);
  });
});

// Proje kartı videoları: ekrandayken oynat
(function () {
  const vids = document.querySelectorAll('video.project__vid');
  if (!vids.length) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { vids.forEach(v => { v.controls = true; }); return; }
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      const v = en.target;
      if (en.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
    });
  }, { threshold: 0.3 });
  vids.forEach(v => io.observe(v));
})();
