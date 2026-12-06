/* Kamera-Lidar Füzyonu: kare seçici, güvenlik skoru hesaplayıcı, ondalık ayırıcı */
(function () {
  const root = document.documentElement;
  const en = () => root.lang === 'en';
  const num = (v, d) => { const s = v.toFixed(d); return en() ? s : s.replace('.', ','); };

  // Kare seçici: kamera ve BEV aynı anda değişir
  const fv = document.getElementById('fv');
  if (fv) {
    fv.querySelectorAll('.fv__seg button').forEach(b => b.addEventListener('click', () => {
      const f = b.dataset.f;
      fv.querySelectorAll('.fv__seg button').forEach(x => x.classList.toggle('is-on', x === b));
      fv.querySelectorAll('.fv__stage img').forEach(im => im.classList.toggle('is-on', im.dataset.f === f));
    }));
  }

  // Güvenlik skoru (student/safety_score.py ile aynı kural)
  const D = document.getElementById('scD'), V = document.getElementById('scV');
  function calc() {
    if (!D) return;
    const d = +D.value, v = +V.value;
    const ttc = v > 0 ? d / v : Infinity;
    const lvl = (ttc < 3 || d < 8) ? 'danger' : (ttc < 6 || d < 15) ? 'caution' : 'safe';
    document.getElementById('scDv').textContent = d;
    document.getElementById('scVv').textContent = num(v, v % 1 ? 1 : 0);
    document.getElementById('scT').textContent = isFinite(ttc) ? num(ttc, 1) + ' s' : '∞';
    document.getElementById('scDd').textContent = d + ' m';
    document.getElementById('scLvl').textContent = lvl.toUpperCase();
    document.getElementById('scOut').dataset.level = lvl;
    document.querySelectorAll('.sc__rules li').forEach(li => li.classList.toggle('is-on', li.dataset.l === lvl));
  }
  if (D) { D.addEventListener('input', calc); V.addEventListener('input', calc); }

  // Grafik ve KPI'lardaki ondalık ayırıcı
  const numEls = [...document.querySelectorAll('[data-num]')];
  function fixNums() {
    numEls.forEach(el => el.querySelectorAll('text, b').forEach(t => {
      t.textContent = en() ? t.textContent.replace(/(\d),(\d)/g, '$1.$2') : t.textContent.replace(/(\d)\.(\d)/g, '$1,$2');
    }));
  }
  const refresh = () => { calc(); fixNums(); };
  new MutationObserver(refresh).observe(root, { attributes: true, attributeFilter: ['lang'] });
  refresh();
})();
