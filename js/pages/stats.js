/* pages/stats.js — สถิติการเรียน (กราฟวาดด้วย SVG เอง ไม่ใช้ไลบรารี)
 * เวลาโฟกัสรวม, เวลาต่อวิชา, streak, กราฟ 7/30 วัน, ระดับความจำ R(t) ของแต่ละหัวข้อ
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
  var _t = function (k, v) { return SSP.t(k, v); };   // ข้อความหน้าจอผ่าน i18n
  var range = 7;
  var curveTopic = null;
  var onResize = null;

  function svgEl(w, h, label, inner) {
    return '<svg class="chart" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + SSP.ui.esc(label) + '">' + inner + '</svg>';
  }

  /** กราฟแท่งนาทีโฟกัสต่อวัน */
  function barChart(el, days) {
    var w = Math.max(280, el.clientWidth), h = 220;
    var pad = { l: 36, r: 8, t: 12, b: 28 };
    var max = Math.max(60, Math.max.apply(null, days.map(function (d) { return d.v; })));
    max = Math.ceil(max / 30) * 30;
    var cw = (w - pad.l - pad.r) / days.length;
    var bw = Math.max(3, Math.min(28, cw * 0.6));
    var inner = '';
    [0, 0.5, 1].forEach(function (f) {
      var y = pad.t + (h - pad.t - pad.b) * (1 - f);
      inner += '<line class="grid-line" x1="' + pad.l + '" x2="' + (w - pad.r) + '" y1="' + y + '" y2="' + y + '"/>' +
        '<text class="axis-text" x="' + (pad.l - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + Math.round(max * f) + '</text>';
    });
    var every = days.length > 10 ? Math.ceil(days.length / 7) : 1;
    days.forEach(function (d, i) {
      var bh = (h - pad.t - pad.b) * (d.v / max);
      var x = pad.l + cw * i + (cw - bw) / 2;
      var y = h - pad.b - bh;
      inner += '<rect class="bar' + (d.today ? ' is-today' : '') + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0, bh).toFixed(1) + '" rx="' + Math.min(6, bw / 2).toFixed(1) + '"><title>' + d.label + ': ' + d.v + (' ' + _t('นาที') + '</title></rect>');
      if (i % every === 0 || i === days.length - 1) inner += '<text class="axis-text" x="' + (pad.l + cw * i + cw / 2).toFixed(1) + '" y="' + (h - 8) + '" text-anchor="middle">' + d.short + '</text>';
    });
    var total = days.reduce(function (a, d) { return a + d.v; }, 0);
    el.innerHTML = svgEl(w, h, _t('กราฟแท่งเวลาโฟกัสย้อนหลัง ') + days.length + (' ' + _t('วัน รวม ')) + total + (' ' + _t('นาที')), inner);
  }

  /** กราฟเส้นโค้งการลืม R(t) ของหัวข้อที่เลือก + เส้นประที่ R* */
  function curveChart(el, topic, rStar) {
    var M = SSP.math, ui = SSP.ui;
    var w = Math.max(280, el.clientWidth), h = 220;
    var pad = { l: 40, r: 12, t: 12, b: 28 };
    var st = SSP.memory.state(topic);
    var horizon = Math.max(3, Math.ceil(Math.max(st.interval * 2.2, st.t + 1)));
    var X = function (t) { return pad.l + (w - pad.l - pad.r) * (t / horizon); };
    var Y = function (r) { return pad.t + (h - pad.t - pad.b) * (1 - r); };
    var d = '';
    for (var i = 0; i <= 80; i++) {
      var t = horizon * i / 80;
      d += (i ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(M.retention(t, topic.S)).toFixed(1);
    }
    var inner = '';
    [0, 0.5, 1].forEach(function (f) {
      inner += '<line class="grid-line" x1="' + pad.l + '" x2="' + (w - pad.r) + '" y1="' + Y(f) + '" y2="' + Y(f) + '"/><text class="axis-text" x="' + (pad.l - 6) + '" y="' + (Y(f) + 4) + '" text-anchor="end">' + Math.round(f * 100) + '%</text>';
    });
    var step = horizon > 10 ? Math.ceil(horizon / 6) : 1;
    for (var k = 0; k <= horizon; k += step) inner += '<text class="axis-text" x="' + X(k) + '" y="' + (h - 8) + '" text-anchor="middle">' + k + (' ' + _t('วัน') + '</text>');
    inner += '<line class="threshold" x1="' + pad.l + '" x2="' + (w - pad.r) + '" y1="' + Y(rStar) + '" y2="' + Y(rStar) + '"/>' +
      '<text class="axis-text threshold-text" x="' + (w - pad.r) + '" y="' + (Y(rStar) - 6) + '" text-anchor="end">R* = ' + Math.round(rStar * 100) + '%</text>' +
      '<path class="curve" d="' + d + '"/>' +
      '<line class="due-line" x1="' + X(st.interval) + '" x2="' + X(st.interval) + '" y1="' + pad.t + '" y2="' + (h - pad.b) + '"/>';
    var nowT = Math.min(st.t, horizon);
    inner += '<circle class="now-dot" cx="' + X(nowT).toFixed(1) + '" cy="' + Y(M.retention(nowT, topic.S)).toFixed(1) + ('" r="5"><title>' + _t('ตอนนี้ R = ')) + ui.fmtNum(st.R * 100, 1) + '%</title></circle>';
    el.innerHTML = svgEl(w, h, _t('เส้นโค้งการลืมของ ') + topic.name + (' ' + _t('ตอนนี้ความจำ ')) + Math.round(st.R * 100) + ('% ' + _t('ครบกำหนดทบทวนหลังทบทวนล่าสุด ')) + ui.fmtNum(st.interval, 2) + (' ' + _t('วัน')), inner);
  }

  function render(outlet) {
    var ui = SSP.ui, data = SSP.data, M = SSP.math, esc = ui.esc, icon = ui.icon, n = ui.fmtNum;
    var sessions = data.list('sessions');
    var today = ui.startOfDay(new Date());
    var todayKey = M.dayKey(today);
    var totalMin = sessions.reduce(function (a, s) { return a + s.minutes; }, 0);
    var st = M.streak(sessions.map(function (s) { return M.dayKey(s.start); }), todayKey);
    var byDay = {};
    sessions.forEach(function (s) { var k = M.dayKey(s.start); byDay[k] = (byDay[k] || 0) + s.minutes; });
    var days = [];
    for (var i = range - 1; i >= 0; i--) {
      var d = ui.addDays(today, -i), k = M.dayKey(d);
      days.push({ key: k, v: byDay[k] || 0, today: i === 0, label: ui.fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' }), short: range === 7 ? ui.DAY_SHORT[(d.getDay() + 6) % 7] : String(d.getDate()) });
    }
    var rangeTotal = days.reduce(function (a, x) { return a + x.v; }, 0);
    var activeDays = days.filter(function (x) { return x.v > 0; }).length;

    var bySub = {};
    sessions.forEach(function (s) { var k = s.subjectId || '_none'; bySub[k] = (bySub[k] || 0) + s.minutes; });
    var subRows = Object.keys(bySub).map(function (k) { return { name: k === '_none' ? _t('ไม่ผูกวิชา') : data.subjectName(k), v: bySub[k] }; }).sort(function (a, b) { return b.v - a.v; });
    var maxSub = Math.max.apply(null, subRows.map(function (r) { return r.v; }).concat([1]));

    var rStar = data.settings().rStar;
    var topics = data.list('topics');
    var learned = topics.filter(function (t) { return t.lastReview; });
    if (!curveTopic || !learned.some(function (t) { return t.id === curveTopic; })) curveTopic = learned[0] ? learned[0].id : null;
    var memRows = topics.map(function (t) { return { t: t, s: SSP.memory.state(t) }; }).sort(function (a, b) { return (a.s.R === null ? 2 : a.s.R) - (b.s.R === null ? 2 : b.s.R); });

    var memList = memRows.length ? '<ul class="list">' + memRows.map(function (x) {
      if (!x.s.learned) return '<li class="list-item"><div class="list-main"><div class="row-between"><p class="truncate">' + esc(x.t.name) + ('</p><span class="badge">' + _t('ยังไม่เรียนจบ') + '</span></div><p class="list-meta">') + esc(data.subjectName(x.t.subjectId)) + '</p></div></li>';
      var cls = x.s.R <= rStar ? 'is-danger' : x.s.R <= rStar + 0.1 ? 'is-warning' : '';
      return '<li class="list-item"><div class="list-main"><div class="row-between"><p class="truncate">' + esc(x.t.name) + '</p><span class="tabular' + (cls === 'is-danger' ? ' text-danger' : '') + '">' + n(x.s.R * 100, 0) + '%</span></div>' +
        '<div class="progress ' + cls + ('" role="img" aria-label="' + _t('ระดับความจำ ')) + Math.round(x.s.R * 100) + (' ' + _t('เปอร์เซ็นต์') + '"><span style="width:') + (x.s.R * 100).toFixed(1) + '%"></span></div>' +
        '<p class="list-meta"><span>' + esc(data.subjectName(x.t.subjectId)) + '</span><span>S = ' + n(x.t.S, 2) + (' ' + _t('วัน') + '</span><span>') + (x.s.isDue ? _t('ถึงรอบทบทวนแล้ว') : _t('ทบทวน ') + ui.fmtDate(x.s.due) + ' ' + ui.fmtTime(x.s.due)) + '</span></p></div></li>';
    }).join('') + '</ul>' : ui.empty({ icon: 'brain', title: _t('ยังไม่มีหัวข้อ'), text: (_t('เพิ่มหัวข้อที่หน้า Flashcard แล้วกด ') + '"' + _t('เรียนจบหัวข้อนี้') + '" ' + _t('เพื่อเริ่มติดตามความจำ')) });

    var calc = ('<div class="calc-block"><p class="calc-formula">R(t) = R₀ · e^(−t/S) , R₀ = 1</p><p class="calc-step">t = ' + _t('จำนวนวันนับจากการทบทวนครั้งล่าสุด, S = ความแข็งแรงของความจำ (วัน)') + '</p></div>') +
      (memRows.filter(function (x) { return x.s.learned; }).map(function (x) {
        return '<div class="calc-block"><p class="calc-result">' + esc(x.t.name) + '</p><p class="calc-step">t = ' + n(x.s.t, 3) + (' ' + _t('วัน, S = ')) + n(x.t.S, 3) + '</p><p class="calc-step">R = 1 · e^(−' + n(x.s.t, 3) + ' / ' + n(x.t.S, 3) + ') = e^(' + n(-x.s.t / x.t.S, 4) + ') = <span class="calc-result">' + n(x.s.R, 4) + '</span> (' + n(x.s.R * 100, 1) + '%)</p></div>';
      }).join('') || '');

    var root = document.createElement('div');
    root.innerHTML =
      ('<header class="page-head"><div><p class="page-eyebrow">' + _t('สถิติ') + '</p><h1 class="page-title">' + _t('สถิติการเรียน') + '</h1><p class="page-desc">' + _t('ข้อมูลจากรอบ Pomodoro ที่ทำเสร็จ และระดับความจำจากเส้นโค้งการลืม') + '</p></div></header>') +
      '<div class="grid grid-4">' +
        tile(_t('เวลาโฟกัสรวม'), ui.fmtMinutes(totalMin), sessions.length + (' ' + _t('รอบ'))) +
        tile('Streak', st + (' <span class="stat-unit">' + _t('วันติด') + '</span>'), _t('นับวันที่มีรอบโฟกัสต่อเนื่อง')) +
        tile(range + (' ' + _t('วันล่าสุด')), ui.fmtMinutes(rangeTotal), _t('เรียน ') + activeDays + (' ' + _t('จาก ')) + range + (' ' + _t('วัน'))) +
        tile(_t('เฉลี่ยต่อวัน'), n(rangeTotal / range, 1) + (' <span class="stat-unit">' + _t('นาที') + '</span>'), _t('ช่วง ') + range + (' ' + _t('วัน'))) +
      '</div>' +
      '<section class="card" style="margin-top:var(--space-2a)" aria-labelledby="ch-h"><div class="card-head"><h2 class="card-title" id="ch-h">' + icon('stats') + (_t('เวลาโฟกัสต่อวัน (นาที)') + '</h2>') +
        ('<div class="segmented" role="group" aria-label="' + _t('ช่วงเวลา') + '"><button type="button" data-action="range" data-id="7" aria-pressed="') + (range === 7) + ('">7 ' + _t('วัน') + '</button><button type="button" data-action="range" data-id="30" aria-pressed="') + (range === 30) + ('">30 ' + _t('วัน') + '</button></div></div>') +
        (rangeTotal ? '<div class="chart-wrap" data-bar></div>' : ui.empty({ icon: 'clock', title: _t('ยังไม่มีรอบโฟกัสในช่วงนี้'), text: _t('เริ่ม Pomodoro ที่หน้า งาน & โฟกัส แล้วกราฟจะขึ้นที่นี่') })) +
        ('<table class="sr-only"><caption>' + _t('นาทีโฟกัสต่อวัน') + '</caption><tr><th>' + _t('วัน') + '</th><th>' + _t('นาที') + '</th></tr>') + days.map(function (x) { return '<tr><td>' + x.label + '</td><td>' + x.v + '</td></tr>'; }).join('') + '</table>' +
      '</section>' +
      '<div class="grid grid-2" style="margin-top:var(--space-2a)">' +
        '<section class="card" aria-labelledby="sb-h"><div class="card-head"><h2 class="card-title" id="sb-h">' + icon('book') + (_t('เวลาต่อวิชา') + '</h2></div>') +
          (subRows.length ? '<ul class="stack">' + subRows.map(function (r) {
            return '<li><div class="row-between"><span class="truncate">' + esc(r.name) + '</span><span class="tabular muted">' + ui.fmtMinutes(r.v) + '</span></div><div class="progress" role="img" aria-label="' + esc(r.name) + ' ' + r.v + (' ' + _t('นาที') + '"><span style="width:') + (r.v / maxSub * 100).toFixed(1) + '%"></span></div></li>';
          }).join('') + '</ul>' : ui.empty({ icon: 'book', title: _t('ยังไม่มีข้อมูลเวลาต่อวิชา'), text: _t('ผูกรอบโฟกัสกับงานที่มีวิชา เวลาจะถูกนับให้วิชานั้น') })) +
        '</section>' +
        '<section class="card" aria-labelledby="mm-h"><div class="card-head"><h2 class="card-title" id="mm-h">' + icon('brain') + (_t('ระดับความจำ R(t) ตอนนี้') + '</h2>') + ui.calcButton('stats-mem') + '</div>' +
          memList + ui.calcPanel('stats-mem', calc) + '</section>' +
      '</div>' +
      (learned.length ? '<section class="card" style="margin-top:var(--space-2a)" aria-labelledby="cv-h"><div class="card-head"><h2 class="card-title" id="cv-h">' + icon('brain') + (_t('เส้นโค้งการลืม') + '</h2>') +
        ('<div class="field" style="min-width:200px"><label class="sr-only" for="cv-topic">' + _t('เลือกหัวข้อ') + '</label><select class="select" id="cv-topic">') + learned.map(function (t) { return '<option value="' + esc(t.id) + '"' + (t.id === curveTopic ? ' selected' : '') + '>' + esc(t.name) + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="chart-wrap" data-curve></div>' +
        ('<ul class="legend"><li><i class="dot-curve" aria-hidden="true"></i>R(t)</li><li><i class="dot-threshold" aria-hidden="true"></i>' + _t('เกณฑ์ R* (เส้นประ)') + '</li><li><i class="dot-due" aria-hidden="true"></i>' + _t('วันที่ต้องทบทวน') + '</li><li><i class="dot-now" aria-hidden="true"></i>' + _t('ตอนนี้') + '</li></ul>') +
      '</section>' : '');
    outlet.appendChild(root);

    function tile(label, value, sub) {
      return '<div class="card"><p class="stat-label">' + label + '</p><p class="stat-value">' + value + '</p><p class="field-hint">' + sub + '</p></div>';
    }
    function draw() {
      var bar = root.querySelector('[data-bar]');
      if (bar) barChart(bar, days);
      var cv = root.querySelector('[data-curve]');
      var t = learned.filter(function (x) { return x.id === curveTopic; })[0];
      if (cv && t) curveChart(cv, t, rStar);
    }
    draw();
    var timer = null;
    onResize = function () { clearTimeout(timer); timer = setTimeout(draw, 120); };
    window.addEventListener('resize', onResize);

    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-action="range"]');
      if (!b) return;
      range = Number(b.getAttribute('data-id'));
      SSP.router.refresh();
    });
    var sel = root.querySelector('#cv-topic');
    if (sel) sel.addEventListener('change', function () { curveTopic = sel.value; draw(); });
  }

  SSP.router.register('stats', {
    title: _t('สถิติ'),
    render: render,
    destroy: function () { if (onResize) window.removeEventListener('resize', onResize); onResize = null; }
  });
})();
