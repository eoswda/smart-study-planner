/* pages/settings.js — ตั้งค่า: น้ำหนักเกณฑ์ w, เกณฑ์ความจำ R*, เวลา Pomodoro, บัญชี */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
  var _t = function (k, v) { return SSP.t(k, v); };   // ข้อความหน้าจอผ่าน i18n

  function render(outlet) {
    var ui = SSP.ui, data = SSP.data, M = SSP.math, esc = ui.esc, icon = ui.icon, n = ui.fmtNum;
    var s = data.settings();
    var user = SSP.auth.current;
    var w = s.weights;
    var sumW = w.exam + w.difficulty + w.credit;

    function num(name, label, value, min, max, step, hint) {
      return '<div class="field"><label for="st-' + name + '">' + label + '</label><input class="input" id="st-' + name + '" name="' + name + '" type="number" min="' + min + '" max="' + max + '" step="' + step + '" inputmode="decimal" value="' + value + '">' + (hint ? '<p class="field-hint">' + hint + '</p>' : '') + '</div>';
    }

    /** ช่องเลือกเปอร์เซ็นต์ — เก็บค่าจริงเป็นทศนิยม (เช่น 50% = 0.5) สูตรเดิมไม่เปลี่ยน */
    function pctSelect(name, label, value, options, hint) {
      var cur = Math.round(value * 100);
      if (options.every(function (o) { return o[0] !== cur; })) options = options.concat([[cur, cur + ('% (' + _t('ค่าเดิม)'))]]);
      return '<div class="field"><label for="st-' + name + '">' + label + '</label><select class="select" id="st-' + name + '" name="' + name + '"' + (hint ? ' aria-describedby="st-' + name + '-hint"' : '') + '>' +
        options.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
        '</select>' + (hint ? '<p class="field-hint" id="st-' + name + '-hint">' + hint + '</p>' : '') + '</div>';
    }
    var WEIGHT_OPTS = [];
    for (var p = 0; p <= 100; p += 10) WEIGHT_OPTS.push([p, p + '%']);
    var RSTAR_OPTS = [[50, ('50% — ' + _t('ทบทวนห่าง (เสี่ยงลืม)'))], [60, '60%'], [70, ('70% — ' + _t('แนะนำ'))], [80, '80%'], [90, ('90% — ' + _t('ทบทวนถี่ (จำแม่น)'))], [95, '95%']];
    function pct(x) { return Math.round(x * 100) + '%'; }

    var calc = '<div class="calc-block"><p class="calc-formula">x̄_w = Σ(w_i · x_i) / Σ w_i</p>' +
      ('<p class="calc-step">' + _t('หน้านี้แสดงเป็น % แต่ในสูตรใช้ทศนิยม: ')) + pct(w.exam) + ' = ' + w.exam + ', ' + pct(w.difficulty) + ' = ' + w.difficulty + ', ' + pct(w.credit) + ' = ' + w.credit + '</p>' +
      '<p class="calc-step">Σw = ' + w.exam + ' + ' + w.difficulty + ' + ' + w.credit + ' = ' + n(sumW, 2) + '</p>' +
      ('<p class="calc-step">' + _t('สัดส่วนจริงของแต่ละเกณฑ์ = w / ') + 'Σw → ' + _t('ใกล้สอบ ')) + n(w.exam / sumW * 100, 1) + ('% · ' + _t('ยาก ')) + n(w.difficulty / sumW * 100, 1) + ('% · ' + _t('น้ำหนักคะแนน ')) + n(w.credit / sumW * 100, 1) + '%</p></div>' +
      '<div class="calc-block"><p class="calc-formula">t = −S · ln(R*)</p><p class="calc-step">R* = ' + s.rStar + ', S = 1 → t = −1 × ln(' + s.rStar + ') = <span class="calc-result">' + n(M.nextReviewDays(1, s.rStar), 4) + (' ' + _t('วัน') + '</span></p>') +
      ('<p class="calc-step">R* ' + _t('สูงขึ้น → ทบทวนถี่ขึ้น · R* ต่ำลง → ทบทวนห่างขึ้น') + '</p></div>');

    var root = document.createElement('div');
    root.innerHTML =
      ('<header class="page-head"><div><p class="page-eyebrow">' + _t('ตั้งค่า') + '</p><h1 class="page-title">' + _t('ตั้งค่า') + '</h1><p class="page-desc">' + _t('ปรับน้ำหนักของสูตรและเวลาจับเวลาให้เหมาะกับตัวเอง') + '</p></div></header>') +
      '<div class="grid grid-2">' +
        '<section class="card" aria-labelledby="w-h"><div class="card-head"><h2 class="card-title" id="w-h">' + icon('target') + (_t('น้ำหนักเกณฑ์ (w)') + '</h2>') + ui.calcButton('settings') + '</div>' +
          '<form class="stack" data-form="weights" novalidate>' +
            ('<p class="field-hint">' + _t('แอปใช้ 3 เรื่องนี้ตัดสินว่าควรอ่านวิชาไหนก่อน เรื่องที่ได้ % มากจะมีผลมาก ทั้ง 3 ช่องต้องรวมกันได้ 100%') + '</p>') +
            pctSelect('exam', _t('ความใกล้วันสอบ'), w.exam, WEIGHT_OPTS) +
            pctSelect('difficulty', _t('ความยากของวิชา'), w.difficulty, WEIGHT_OPTS) +
            pctSelect('credit', _t('น้ำหนักคะแนนของวิชา'), w.credit, WEIGHT_OPTS) +
            '<p class="field-hint" data-wsum aria-live="polite"></p>' +
            ('<p class="field-hint">' + _t('ค่าเริ่มต้น 50% / 30% / 20%') + '</p>') +
            ('<div class="form-actions" style="margin-top:0"><button type="button" class="btn" data-action="reset-weights">' + _t('คืนค่าเริ่มต้น') + '</button><button type="submit" class="btn btn-primary">' + _t('บันทึก') + '</button></div>') +
          '</form>' + ui.calcPanel('settings', calc) + '</section>' +
        '<section class="card" aria-labelledby="r-h"><div class="card-head"><h2 class="card-title" id="r-h">' + icon('brain') + (_t('เกณฑ์ความจำ (R*)') + '</h2></div>') +
          '<form class="stack" data-form="rstar" novalidate>' +
            pctSelect('rStar', _t('เตือนให้ทบทวนเมื่อความจำเหลือ'), s.rStar, RSTAR_OPTS, _t('อ่านแล้วจะค่อยๆ ลืม เมื่อความจำลดลงถึงค่านี้ แอปจะนัดทบทวน ค่าเริ่มต้น 70%')) +
            ('<div class="form-actions" style="margin-top:0"><button type="submit" class="btn btn-primary">' + _t('บันทึก') + '</button></div>') +
          '</form></section>' +
        '<section class="card" aria-labelledby="p-h"><div class="card-head"><h2 class="card-title" id="p-h">' + icon('clock') + ('Pomodoro (' + _t('นาที)') + '</h2></div>') +
          '<form class="form-grid" data-form="pomo" novalidate>' +
            num('focus', _t('โฟกัส'), s.pomodoro.focus, 1, 120, 1) + num('short', _t('พักสั้น'), s.pomodoro.short, 1, 120, 1) +
            num('long', _t('พักยาว'), s.pomodoro.long, 1, 120, 1) + num('longEvery', _t('พักยาวทุกกี่รอบ'), s.pomodoro.longEvery, 1, 12, 1) +
            ('<div class="form-actions full" style="margin-top:0"><button type="submit" class="btn btn-primary">' + _t('บันทึก') + '</button></div>') +
          '</form></section>' +
        '<section class="card" aria-labelledby="ap-h"><div class="card-head"><h2 class="card-title" id="ap-h">' + icon('sparkle') + (_t('รูปลักษณ์') + '</h2></div>') +
          ('<div class="field"><span class="field-label" id="theme-l">' + _t('ธีม') + '</span>') +
          '<div class="segmented" role="group" aria-labelledby="theme-l">' +
            '<button type="button" data-action="theme" data-id="dark" aria-pressed="' + (SSP.theme.get() === 'dark') + ('">' + _t('มืด') + '</button>') +
            '<button type="button" data-action="theme" data-id="light" aria-pressed="' + (SSP.theme.get() === 'light') + ('">' + _t('สว่าง') + '</button></div>') +
          ('<p class="field-hint">' + _t('บันทึกไว้ในเบราว์เซอร์นี้ และใช้ตั้งแต่เปิดหน้าครั้งถัดไป') + '</p></div></section>') +
        '<section class="card" aria-labelledby="a-h"><div class="card-head"><h2 class="card-title" id="a-h">' + icon('settings') + (_t('บัญชี') + '</h2>') + (user.demo ? ('<span class="badge badge-warning">' + _t('บัญชีตัวอย่าง') + '</span>') : '') + '</div>' +
          '<form class="stack" data-form="profile" novalidate>' +
            ('<div class="field"><label for="st-name">' + _t('ชื่อที่แสดง') + '</label><input class="input" id="st-name" name="name" maxlength="40" value="') + esc(user.name) + '"></div>' +
            ('<div class="field"><span class="field-label">' + _t('อีเมล') + '</span><p class="truncate">') + esc(user.email) + '</p></div>' +
            '<p class="demo-badge" role="note"><span class="dot" aria-hidden="true"></span>' + (user.cloud ? _t('บัญชีออนไลน์ — ข้อมูลซิงก์กับคลาวด์ (Firebase)') : user.demo ? _t('บัญชีตัวอย่าง — ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น') : _t('บัญชีในเครื่อง — ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น')) + '</p>' +
            '<div class="form-actions" style="margin-top:0"><button type="button" class="btn btn-danger" data-action="logout">' + icon('logout') + (_t('ออกจากระบบ') + '</button><button type="submit" class="btn btn-primary">' + _t('บันทึกชื่อ') + '</button></div>') +
          '</form></section>' +
      '</div>';
    outlet.appendChild(root);

    // แสดงผลรวม % ของน้ำหนักทันทีที่เปลี่ยนค่า
    var wForm = root.querySelector('[data-form="weights"]');
    function updateSum() {
      var t = ['exam', 'difficulty', 'credit'].reduce(function (a, k) { return a + Number(wForm.elements[k].value); }, 0);
      var el = wForm.querySelector('[data-wsum]');
      el.textContent = t === 100 ? (_t('รวม 100% ') + '✓') : _t('รวม ') + t + ('% — ' + _t('ต้องรวมกันได้ 100% (')) + (t < 100 ? _t('ขาดอีก ') + (100 - t) : _t('เกินมา ') + (t - 100)) + '%)';
      el.style.color = t === 100 ? 'var(--color-success)' : 'var(--color-warning)';
    }
    wForm.addEventListener('change', updateSum);
    updateSum();

    root.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, kind = f.getAttribute('data-form'), v = ui.formData(f), errors = {};
      var st = data.settings();
      if (kind === 'weights') {
        var total = Number(v.exam) + Number(v.difficulty) + Number(v.credit);
        if (total !== 100) errors.exam = _t('ทั้ง 3 ช่องต้องรวมกันได้ 100% (ตอนนี้ ') + total + '%)';
        if (!ui.showErrors(f, errors)) return;
        st.weights = { exam: Number(v.exam) / 100, difficulty: Number(v.difficulty) / 100, credit: Number(v.credit) / 100 };
      } else if (kind === 'rstar') {
        var r = Number(v.rStar) / 100;
        if (!(r >= 0.5 && r <= 0.95)) errors.rStar = _t('เลือกค่า 50%–95%');
        if (!ui.showErrors(f, errors)) return;
        st.rStar = r;
      } else if (kind === 'pomo') {
        ['focus', 'short', 'long', 'longEvery'].forEach(function (k) { var x = Number(v[k]); if (!Number.isInteger(x) || x < 1 || x > (k === 'longEvery' ? 12 : 120)) errors[k] = k === 'longEvery' ? _t('ใส่ 1–12') : _t('ใส่จำนวนเต็ม 1–120'); });
        if (!ui.showErrors(f, errors)) return;
        st.pomodoro = { focus: +v.focus, short: +v.short, long: +v.long, longEvery: +v.longEvery };
      } else if (kind === 'profile') {
        if (!ui.showErrors(f, v.name.trim() ? {} : { name: _t('กรุณากรอกชื่อ') })) return;
        SSP.auth.rename(v.name);
        ui.toast(_t('บันทึกชื่อแล้ว'), 'success');
        SSP.app.startApp();
        return;
      }
      data.saveSettings(st);
      if (kind === 'pomo') SSP.pomodoro.syncDurations();
      ui.toast(_t('บันทึกการตั้งค่าแล้ว'), 'success');
      SSP.router.refresh();
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-action]');
      if (!b) return;
      if (b.getAttribute('data-action') === 'reset-weights') {
        var st = data.settings();
        st.weights = Object.assign({}, M.DEFAULT_WEIGHTS);
        data.saveSettings(st);
        ui.toast(_t('คืนค่าน้ำหนักเริ่มต้นแล้ว'));
        SSP.router.refresh();
      }
      if (b.getAttribute('data-action') === 'theme') { SSP.theme.set(b.getAttribute('data-id')); return; }
      if (b.getAttribute('data-action') === 'logout') SSP.app.logout();
    });
  }

  SSP.router.register('settings', { title: _t('ตั้งค่า'), render: render });
})();
