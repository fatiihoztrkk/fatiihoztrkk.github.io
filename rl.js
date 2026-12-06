/* RL kod ajanı sayfası: Thompson örnekleme simülasyonu, ödül eğrisi, sayı biçimi */
(function () {
  var html = document.documentElement;
  var isEn = function () { return html.lang === 'en'; };

  /* ---------- Sayı biçimi (TR: 1,67 · %83 / EN: 1.67 · 83%) ---------- */
  function walk(el, fn) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { var v = fn(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
  }
  function fixNums() {
    var en = isEn();
    document.querySelectorAll('[data-num]').forEach(function (el) {
      walk(el, function (s) { return en ? s.replace(/(\d),(\d)/g, '$1.$2') : s.replace(/(\d)\.(\d)/g, '$1,$2'); });
    });
    document.querySelectorAll('[data-pct]').forEach(function (el) {
      walk(el, function (s) { return en ? s.replace(/%(\d+)/g, '$1%') : s.replace(/(\d+)%/g, '%$1'); });
    });
  }

  /* ---------- Ödül S eğrisi ---------- */
  var sc = document.getElementById('sCurve');
  if (sc) {
    var d = '';
    for (var i = 0; i <= 60; i++) {
      var r = -1 + i / 30, s = (3 * r - r * r * r) / 2, p = (s + 1) / 2;
      d += (i ? ' L' : 'M') + (50 + (r + 1) * 165).toFixed(1) + ' ' + (250 - p * 200).toFixed(1);
    }
    sc.setAttribute('d', d);
  }

  /* ---------- Thompson örnekleme ---------- */
  var svg = document.getElementById('tsSvg');
  if (!svg) { fixNums(); return; }
  var NS = 'http://www.w3.org/2000/svg';
  var ARMS = [
    { id: 'direct.warm', a0: 2.0, b0: 1.0, p: 0.85, c: '#0b63e5' },
    { id: 'direct.baseline', a0: 1.9, b0: 1.0, p: 0.72, c: '#12a37f' },
    { id: 'direct.cold', a0: 2.2, b0: 1.0, p: 0.58, c: '#8b3fd1' },
    { id: 'direct.no_think', a0: 1.0, b0: 1.5, p: 0.40, c: '#f59e0b' },
    { id: 'direct.hot', a0: 1.0, b0: 2.0, p: 0.30, c: '#e5484d' }
  ];
  var X0 = 40, X1 = 620, Y0 = 260, Y1 = 24;
  var gC = document.getElementById('tsCurves'), gS = document.getElementById('tsSamples');
  var list = document.getElementById('tsArms'), log = document.getElementById('tsLog');
  var state, last = null, timer = null;

  function lgamma(z) {
    var g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z);
    z -= 1; var x = c[0];
    for (var i = 1; i < g + 2; i++) x += c[i] / (z + i);
    var t = z + g + 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }
  function pdf(x, a, b) {
    return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) + lgamma(a + b) - lgamma(a) - lgamma(b));
  }
  function randn() { var u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function gamma(k) {
    if (k < 1) return gamma(k + 1) * Math.pow(Math.random(), 1 / k);
    var d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) {
      var x, v; do { x = randn(); v = 1 + c * x; } while (v <= 0);
      v = v * v * v; var u = Math.random();
      if (u < 1 - 0.0331 * x * x * x * x || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
    }
  }
  function beta(a, b) { var x = gamma(a), y = gamma(b); return x / (x + y); }

  function reset() {
    state = { n: 0, arms: ARMS.map(function (A) { return { a: A.a0, b: A.b0, n: 0 }; }) };
    last = null; render();
  }

  function step() {
    var samples = state.arms.map(function (s) { return beta(s.a, s.b); });
    var k = 0; samples.forEach(function (v, i) { if (v > samples[k]) k = i; });
    var ok = Math.random() < ARMS[k].p;
    var s = state.arms[k];
    s.a += ok ? 1 : 0; s.b += ok ? 0 : 1; s.n++;
    state.n++;
    last = { k: k, ok: ok, samples: samples };
  }

  function curvePath(a, b, ymax) {
    var d = '';
    for (var i = 1; i < 120; i++) {
      var x = i / 120, y = Math.min(pdf(x, a, b) / ymax, 1);
      d += (i > 1 ? ' L' : 'M') + (X0 + x * (X1 - X0)).toFixed(1) + ' ' + (Y0 - y * (Y0 - Y1)).toFixed(1);
    }
    return d;
  }

  function render() {
    var ymax = 0;
    state.arms.forEach(function (s) {
      for (var i = 1; i < 120; i++) ymax = Math.max(ymax, pdf(i / 120, s.a, s.b));
    });
    ymax = Math.max(Math.min(ymax, 14), 2.4);
    gC.textContent = ''; gS.textContent = '';
    state.arms.forEach(function (s, i) {
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('class', 'ts__c' + (last && last.k === i ? ' is-on' : ''));
      p.setAttribute('stroke', ARMS[i].c);
      p.setAttribute('d', curvePath(s.a, s.b, ymax));
      gC.appendChild(p);
    });
    if (last) {
      last.samples.forEach(function (v, i) {
        var x = X0 + v * (X1 - X0), on = i === last.k;
        var l = document.createElementNS(NS, 'line');
        l.setAttribute('class', 'ts__smp'); l.setAttribute('stroke', ARMS[i].c);
        l.setAttribute('x1', x); l.setAttribute('x2', x); l.setAttribute('y1', Y0); l.setAttribute('y2', on ? Y1 + 6 : Y0 - 26);
        l.setAttribute('opacity', on ? 1 : 0.45);
        gS.appendChild(l);
        var c = document.createElementNS(NS, 'circle');
        c.setAttribute('class', 'ts__dot'); c.setAttribute('fill', ARMS[i].c);
        c.setAttribute('cx', x); c.setAttribute('cy', Y0); c.setAttribute('r', on ? 7 : 4.5);
        gS.appendChild(c);
      });
    }
    var en = isEn(), fmt = function (v) { var t = v.toFixed(2); return en ? t : t.replace('.', ','); };
    list.innerHTML = ARMS.map(function (A, i) {
      var s = state.arms[i];
      return '<li class="ts__arm' + (last && last.k === i ? ' is-on' : '') + '"><i style="background:' + A.c + '"></i><span>' + A.id + '</span>' +
        '<span class="n">' + s.n + '×</span><span class="m" title="' + (en ? 'mean' : 'ortalama') + '">' + fmt(s.a / (s.a + s.b)) + '</span></li>';
    }).join('');
    if (!last) {
      log.innerHTML = en ? 'Curves show the priors. Run a task to start sampling.' : 'Eğriler ön dağılımları gösteriyor. Örneklemeyi başlatmak için bir görev çalıştır.';
    } else {
      var res = last.ok ? '<span class="ok">' + (en ? 'success' : 'başarılı') + '</span>' : '<span class="no">' + (en ? 'failed' : 'başarısız') + '</span>';
      log.innerHTML = (en ? 'Task ' : 'Görev ') + state.n + ': <b>' + ARMS[last.k].id + '</b> ' + (en ? 'picked' : 'seçildi') + ' → ' + res;
    }
  }

  function stopRun() { if (timer) { clearInterval(timer); timer = null; } }
  document.getElementById('tsStep').addEventListener('click', function () { stopRun(); step(); render(); });
  document.getElementById('tsRun').addEventListener('click', function () {
    stopRun();
    var left = 20, reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { while (left--) step(); render(); return; }
    timer = setInterval(function () { step(); render(); if (--left <= 0) stopRun(); }, 140);
  });
  document.getElementById('tsReset').addEventListener('click', function () { stopRun(); reset(); });

  reset();
  fixNums();
  new MutationObserver(function () { fixNums(); render(); }).observe(html, { attributes: true, attributeFilter: ['lang'] });
})();
