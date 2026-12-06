/* EKG anomali tespiti sayfası: segmentasyon demosu, model karşılaştırması, sayı biçimi */
(function () {
  var html = document.documentElement;
  var isEn = function () { return html.lang === 'en'; };

  /* ---------- Sayı biçimi: kaynak metin her zaman TR (1.234,5 · %98,4); EN için ondan türetilir ---------- */
  var orig = new WeakMap();
  function toEn(s, pct) {
    s = s.replace(/\d[\d.,]*\d/g, function (m) { return m.replace(/[.,]/g, function (c) { return c === '.' ? ',' : '.'; }); });
    return pct ? s.replace(/%(\d[\d.,]*)/g, '$1%') : s;
  }
  function fixNums() {
    var en = isEn();
    document.querySelectorAll('[data-num], [data-pct]').forEach(function (el) {
      var pct = el.hasAttribute('data-pct');
      var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
      while ((n = w.nextNode())) {
        if (n.parentElement.closest('[data-i18n]') && n.parentElement.closest('[data-i18n]') !== el && el.contains(n.parentElement.closest('[data-i18n]'))) continue;
        if (!orig.has(n)) orig.set(n, n.nodeValue);
        var v = en ? toEn(orig.get(n), pct) : orig.get(n);
        if (v !== n.nodeValue) n.nodeValue = v;
      }
    });
  }
  var fmt = function (v, d) { var t = v.toFixed(d); return isEn() ? t : t.replace('.', ','); };

  /* ---------- Segmentasyon demosu: kayıt 101, MLII, ilk 800 örnek ---------- */
  var SIG = [-345,-345,-345,-345,-345,-345,-345,-344,-334,-323,-320,-324,-329,-326,-318,-308,-301,-310,-318,-315,-303,-294,-290,-292,-292,-292,-287,-264,-237,-208,-194,-169,-159,-165,-188,-200,-206,-209,-206,-209,-210,-219,-242,-251,-251,-256,-264,-273,-297,-318,-327,-322,-320,-318,-334,-347,-338,-323,-313,-327,-342,-348,-349,-352,-351,-353,-365,-362,-350,-330,-324,-334,-361,-391,-400,-393,-353,-237,-54,187,467,767,1011,1058,872,570,281,50,-106,-176,-226,-271,-285,-285,-289,-299,-325,-351,-361,-378,-393,-409,-427,-434,-415,-408,-407,-414,-433,-432,-419,-420,-416,-421,-427,-436,-428,-418,-422,-430,-426,-417,-421,-416,-418,-421,-432,-420,-415,-405,-398,-408,-421,-417,-407,-398,-398,-407,-417,-411,-398,-384,-387,-397,-412,-418,-394,-379,-379,-377,-366,-354,-349,-348,-343,-347,-347,-332,-321,-312,-310,-310,-305,-289,-273,-265,-264,-256,-243,-224,-212,-204,-192,-178,-173,-166,-156,-146,-134,-126,-131,-125,-112,-95,-100,-115,-120,-119,-112,-110,-126,-153,-163,-168,-170,-179,-200,-221,-233,-243,-251,-255,-262,-272,-282,-292,-293,-301,-314,-326,-338,-329,-324,-316,-313,-330,-349,-356,-362,-350,-344,-336,-346,-352,-345,-343,-346,-348,-349,-349,-346,-335,-338,-349,-356,-351,-342,-333,-323,-324,-320,-324,-321,-316,-322,-340,-346,-333,-322,-308,-306,-302,-315,-324,-324,-308,-294,-302,-317,-324,-323,-313,-310,-310,-322,-313,-310,-314,-310,-318,-327,-321,-316,-315,-316,-334,-339,-327,-313,-306,-316,-320,-328,-329,-333,-323,-320,-328,-338,-343,-336,-323,-328,-324,-320,-324,-324,-317,-315,-320,-331,-333,-326,-320,-328,-338,-347,-336,-333,-326,-316,-334,-349,-338,-322,-308,-310,-315,-321,-340,-323,-319,-320,-320,-320,-320,-311,-310,-315,-315,-309,-297,-284,-280,-288,-294,-294,-287,-272,-246,-223,-214,-212,-182,-151,-140,-150,-180,-203,-214,-214,-207,-209,-216,-232,-252,-251,-249,-244,-251,-266,-277,-294,-302,-319,-320,-324,-316,-307,-306,-312,-323,-346,-352,-348,-336,-321,-325,-338,-345,-329,-309,-311,-326,-352,-356,-359,-356,-359,-357,-273,-103,112,362,647,893,997,890,647,384,154,-22,-123,-180,-222,-237,-250,-269,-294,-315,-338,-364,-381,-398,-396,-385,-375,-366,-376,-393,-411,-418,-406,-395,-405,-402,-406,-395,-393,-391,-395,-410,-424,-419,-402,-393,-400,-404,-403,-397,-387,-384,-386,-397,-403,-404,-400,-392,-386,-397,-410,-407,-392,-377,-371,-383,-395,-387,-372,-361,-364,-366,-374,-377,-359,-344,-339,-338,-343,-334,-323,-316,-326,-317,-326,-316,-299,-279,-256,-244,-251,-245,-235,-220,-211,-209,-214,-203,-187,-171,-152,-141,-145,-137,-120,-120,-122,-117,-125,-121,-120,-122,-117,-125,-125,-126,-130,-138,-156,-169,-186,-195,-190,-182,-194,-220,-232,-237,-236,-236,-244,-264,-274,-278,-276,-274,-280,-298,-307,-310,-304,-297,-297,-309,-316,-307,-301,-298,-312,-315,-318,-308,-305,-298,-306,-306,-301,-303,-301,-307,-297,-294,-294,-290,-284,-279,-274,-275,-283,-287,-276,-278,-274,-283,-291,-292,-277,-269,-264,-264,-269,-264,-268,-262,-260,-267,-281,-284,-274,-263,-265,-278,-283,-278,-267,-264,-264,-264,-264,-269,-268,-257,-264,-279,-287,-280,-272,-269,-265,-269,-288,-284,-281,-268,-267,-277,-284,-284,-275,-274,-274,-275,-282,-283,-271,-264,-269,-275,-282,-278,-266,-265,-273,-270,-274,-274,-272,-262,-264,-274,-283,-280,-277,-263,-270,-274,-278,-278,-269,-253,-231,-235,-241,-239,-222,-211,-214,-218,-223,-232,-230,-217,-193,-182,-179,-150,-119,-104,-102,-123,-146,-154,-149,-161,-172,-185,-196,-191,-190,-182,-194,-209,-223,-221,-225,-236,-243,-262,-284,-286,-279,-268,-276,-293,-301,-295,-288,-278,-284,-294,-305,-316,-306,-297,-299,-304,-304,-294,-287,-291,-311,-339,-366,-353,-278,-137,65,295,549,829,1056,1144,1017,773,499,238,39,-67,-120,-180,-227,-241,-237,-242,-264,-300,-336,-352,-361,-354,-364,-377,-386,-376,-370,-370,-375,-385,-391,-396,-398,-393,-390,-399,-398,-389,-384,-384,-386,-394,-407,-399,-391,-387,-393,-398,-403,-401,-391,-380,-382,-394,-400,-405,-392,-384,-378,-386,-393,-393,-388,-382,-385,-390,-393,-386,-376,-367,-366,-370,-370,-363,-351,-343,-345,-347,-356,-344,-323,-304,-292,-297,-292,-292,-278,-255,-238,-244,-242,-234].map(function (v) { return v / 1000; });
  var ANN = [
    { i: 7, s: '+' }, { i: 83, s: 'N' }, { i: 396, s: 'N' }, { i: 711, s: 'N' }
  ];
  var YMIN = -0.6, YMAX = 1.3;
  var svg = document.getElementById('sgSvg');
  var cur = 1;
  function y(v, h) { return ((YMAX - v) / (YMAX - YMIN) * h).toFixed(1); }
  function pathOf(arr, h, x0) {
    var d = '';
    for (var k = 0; k < arr.length; k++) d += (k ? 'L' : 'M') + (x0 + k) + ' ' + y(arr[k], h);
    return d;
  }
  function segment(r) {
    var out = [], pad = 0;
    for (var k = r - 90; k <= r + 90; k++) {
      if (k < 0) { out.push(SIG[0]); pad++; } else out.push(SIG[Math.min(k, SIG.length - 1)]);
    }
    return { v: out, pad: pad };
  }
  function msg(a) {
    var en = isEn();
    if (a.s === '+') {
      return en
        ? '<span class="warn">Not a heartbeat.</span> "+" marks a rhythm change, yet the window is cut here anyway: 83 samples fall before the record starts and are edge-padded, and the segment gets label <b>A</b>.'
        : '<span class="warn">Bu bir kalp atışı değil.</span> "+" ritim değişimini işaret ediyor, ama pencere yine de kesiliyor: kaydın başlangıcından önceki 83 örnek kenar değeriyle dolduruluyor ve segment <b>A</b> etiketi alıyor.';
    }
    return en
      ? 'A normal beat: the window covers P wave, QRS complex and T wave, about 0.5 s around the R peak.'
      : 'Normal bir atım: pencere R tepesi etrafında yaklaşık 0,5 s boyunca P dalgasını, QRS kompleksini ve T dalgasını kapsıyor.';
  }
  function renderSg() {
    var a = ANN[cur], isA = a.s !== 'N';
    var win = document.getElementById('sgWin');
    win.setAttribute('x', a.i - 90); win.classList.toggle('is-a', isA);
    var sg = segment(a.i);
    document.getElementById('sgSeg').setAttribute('d', pathOf(sg.v, 120, 0));
    document.getElementById('sgPad').setAttribute('width', sg.pad);
    document.getElementById('sgMini').classList.toggle('is-a', isA);
    document.getElementById('sgIdx').textContent = a.i;
    document.getElementById('sgSym').textContent = a.s;
    var l = document.getElementById('sgLbl'); l.textContent = isA ? 'A' : 'N'; l.className = isA ? 'lbl-a' : 'lbl-n';
    document.getElementById('sgMsg').innerHTML = msg(a);
    document.querySelectorAll('#sgPick button').forEach(function (b, k) { b.classList.toggle('is-on', k === cur); b.setAttribute('aria-pressed', k === cur); });
  }
  if (svg) {
    document.getElementById('sgLine').setAttribute('d', pathOf(SIG, 260, 0));
    var marks = document.getElementById('sgMarks'), NS = 'http://www.w3.org/2000/svg';
    var pick = document.getElementById('sgPick');
    ANN.forEach(function (a, k) {
      var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'sg__mk ' + (a.s === 'N' ? 'sg__mk--n' : 'sg__mk--a'));
      var ln = document.createElementNS(NS, 'line'); ln.setAttribute('x1', a.i); ln.setAttribute('x2', a.i); ln.setAttribute('y1', 0); ln.setAttribute('y2', 260);
      g.appendChild(ln); marks.appendChild(g);
      var b = document.createElement('button'); b.type = 'button';
      b.innerHTML = '<span class="s">' + a.s + '</span>' + a.i;
      b.addEventListener('click', function () { cur = k; renderSg(); });
      pick.appendChild(b);
    });
    renderSg();
  }

  /* ---------- Denetimsiz model karşılaştırması (MLII test kümesi) ---------- */
  var MODELS = [
    { n: 'Autoencoder', acc: .8720, prec: .8609, rec: .6976, f1: .7707, auc: .9223 },
    { n: 'Local Outlier Factor', acc: .7776, prec: .5816, rec: .9943, f1: .7339, auc: .9782 },
    { n: 'Elliptic Envelope', acc: .7467, prec: .5571, rec: .8721, f1: .6799, auc: .8767 },
    { n: 'One-Class SVM (RBF)', acc: .6933, prec: .5020, rec: .6994, f1: .5845, auc: .7812 },
    { n: 'Isolation Forest', acc: .6753, prec: .4807, rec: .6552, f1: .5546, auc: .7550 },
    { n: 'One-Class SVM (Linear)', acc: .6100, prec: .3811, rec: .4242, f1: .4015, auc: .5601 }
  ];
  var NOTES = {
    auc: ['AUC ranks beats independently of the threshold: LOF separates normal and abnormal beats best (0.978).', 'AUC, eşikten bağımsız olarak atımları ne kadar iyi sıraladığını ölçer: normal ve anormal atımları en iyi LOF ayırıyor (0,978).'],
    f1: ['F1 balances missed anomalies and false alarms: the autoencoder gives the most balanced result.', 'F1, kaçırılan anomali ile yanlış alarm arasındaki dengeyi ölçer: en dengeli sonuç autoencoder\'da.'],
    rec: ['LOF catches 99.4% of abnormal beats, but at this threshold it pays for it with many false alarms.', 'LOF anormal atımların %99,4\'ünü yakalıyor, ama bu eşikte bunun bedelini çok sayıda yanlış alarmla ödüyor.'],
    prec: ['When the autoencoder raises an alarm, it is right 86% of the time.', 'Autoencoder alarm verdiğinde %86 oranında haklı.'],
    acc: ['About 69% of test beats are normal, so accuracy alone can be misleading here.', 'Test atımlarının yaklaşık %69\'u normal; bu yüzden tek başına doğruluk burada yanıltıcı olabilir.']
  };
  var metric = 'auc', rows = document.getElementById('mxRows');
  function renderMx() {
    if (!rows) return;
    var sorted = MODELS.slice().sort(function (a, b) { return b[metric] - a[metric]; });
    var best = sorted[0][metric];
    rows.innerHTML = sorted.map(function (m) {
      var v = m[metric];
      return '<li class="mx__r' + (v === best ? ' is-best' : '') + '"><span class="mx__n">' + m.n + '</span>' +
        '<span class="mx__t"><i style="width:' + (v * 100).toFixed(1) + '%"></i></span><span class="mx__v">' + fmt(v, 3) + '</span></li>';
    }).join('');
    document.getElementById('mxNote').textContent = NOTES[metric][isEn() ? 0 : 1];
    document.querySelectorAll('#mxPick button').forEach(function (b) { var on = b.dataset.m === metric; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
  }
  document.querySelectorAll('#mxPick button').forEach(function (b) {
    b.addEventListener('click', function () { metric = b.dataset.m; renderMx(); });
  });
  renderMx();

  fixNums();
  new MutationObserver(function () { fixNums(); if (svg) renderSg(); renderMx(); }).observe(html, { attributes: true, attributeFilter: ['lang'] });
})();
