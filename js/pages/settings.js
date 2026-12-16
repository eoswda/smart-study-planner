/* pages/settings.js — ตั้งค่า: น้ำหนักเกณฑ์ w, เกณฑ์ความจำ R*, เวลา Pomodoro, บัญชี */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});

  function render(outlet) {
    var ui = SSP.ui, data = SSP.data, M = SSP.math, esc = ui.esc, icon = ui.icon, n = ui.fmtNum;
    var s = data.settings();
    var user = SSP.auth.current;
    var w = s.weights;
    var sumW = w.exam + w.difficulty + w.credit;

    function num(name, label, value, min, max, step, hint) {
      return '<div class="field"><label for="st-' + name + '">' + label + '</label><input class="input" id="st-' + name + '" name="' + name + '" type="number" min="' + min + '" max="' + max + '" step="' + step + '" inputmode="decimal" value="' + value + '">' + (hint ? '<p class="field-hint">' + hint + '</p>' : '') + '</div>';
    }

    var calc = '<div class="calc-block"><p class="calc-formula">x̄_w = Σ(w_i · x_i) / Σ w_i</p>' +
      '<p class="calc-step">Σw = ' + w.exam + ' + ' + w.difficulty + ' + ' + w.credit + ' = ' + n(sumW, 2) + '</p>' +
      '<p class="calc-step">สัดส่วนจริงของแต่ละเกณฑ์ = w / Σw → ใกล้สอบ ' + n(w.exam / sumW * 100, 1) + '% · ยาก ' + n(w.difficulty / sumW * 100, 1) + '% · น้ำหนักคะแนน ' + n(w.credit / sumW * 100, 1) + '%</p></div>' +
      '<div class="calc-block"><p class="calc-formula">t = −S · ln(R*)</p><p class="calc-step">R* = ' + s.rStar + ', S = 1 → t = −1 × ln(' + s.rStar + ') = <span class="calc-result">' + n(M.nextReviewDays(1, s.rStar), 4) + ' วัน</span></p>' +
      '<p class="calc-step">R* สูงขึ้น → ทบทวนถี่ขึ้น · R* ต่ำลง → ทบทวนห่างขึ้น</p></div>';

    var root = document.createElement('div');
    root.innerHTML =
      '<header class="page-head"><div><p class="page-eyebrow">ตั้งค่า</p><h1 class="page-title">ตั้งค่า</h1><p class="page-desc">ปรับน้ำหนักของสูตรและเวลาจับเวลาให้เหมาะกับตัวเอง</p></div></header>' +
      '<div class="grid grid-2">' +
        '<section class="card" aria-labelledby="w-h"><div class="card-head"><h2 class="card-title" id="w-h">' + icon('target') + 'น้ำหนักเกณฑ์ (w)</h2>' + ui.calcButton('settings') + '</div>' +
          '<form class="stack" data-form="weights" novalidate>' +
            num('exam', 'ความใกล้วันสอบ', w.exam, 0, 1, 0.05) +
            num('difficulty', 'ความยาก', w.difficulty, 0, 1, 0.05) +
            num('credit', 'น้ำหนักคะแนนของวิชา', w.credit, 0, 1, 0.05) +
            '<p class="field-hint">ค่าเริ่มต้น 0.5 / 0.3 / 0.2 · ผลรวมไม่จำเป็นต้องเท่ากับ 1 เพราะสูตรหารด้วย Σw</p>' +
            '<div class="form-actions" style="margin-top:0"><button type="button" class="btn" data-action="reset-weights">คืนค่าเริ่มต้น</button><button type="submit" class="btn btn-primary">บันทึก</button></div>' +
          '</form>' + ui.calcPanel('settings', calc) + '</section>' +
        '<section class="card" aria-labelledby="r-h"><div class="card-head"><h2 class="card-title" id="r-h">' + icon('brain') + 'เกณฑ์ความจำ (R*)</h2></div>' +
          '<form class="stack" data-form="rstar" novalidate>' +
            num('rStar', 'R* (0.50–0.95)', s.rStar, 0.5, 0.95, 0.05, 'เมื่อความจำ R(t) ลดลงถึงค่านี้ ระบบจะนัดทบทวน ค่าเริ่มต้น 0.7') +
            '<div class="form-actions" style="margin-top:0"><button type="submit" class="btn btn-primary">บันทึก</button></div>' +
          '</form></section>' +
        '<section class="card" aria-labelledby="p-h"><div class="card-head"><h2 class="card-title" id="p-h">' + icon('clock') + 'Pomodoro (นาที)</h2></div>' +
          '<form class="form-grid" data-form="pomo" novalidate>' +
            num('focus', 'โฟกัส', s.pomodoro.focus, 1, 120, 1) + num('short', 'พักสั้น', s.pomodoro.short, 1, 120, 1) +
            num('long', 'พักยาว', s.pomodoro.long, 1, 120, 1) + num('longEvery', 'พักยาวทุกกี่รอบ', s.pomodoro.longEvery, 1, 12, 1) +
            '<div class="form-actions full" style="margin-top:0"><button type="submit" class="btn btn-primary">บันทึก</button></div>' +
          '</form></section>' +
        '<section class="card" aria-labelledby="a-h"><div class="card-head"><h2 class="card-title" id="a-h">' + icon('settings') + 'บัญชี</h2>' + (user.demo ? '<span class="badge badge-warning">บัญชีตัวอย่าง</span>' : '') + '</div>' +
          '<form class="stack" data-form="profile" novalidate>' +
            '<div class="field"><label for="st-name">ชื่อที่แสดง</label><input class="input" id="st-name" name="name" maxlength="40" value="' + esc(user.name) + '"></div>' +
            '<div class="field"><span class="field-label">อีเมล</span><p class="truncate">' + esc(user.email) + '</p></div>' +
            '<p class="demo-badge" role="note"><span class="dot" aria-hidden="true"></span>' + (user.cloud ? 'บัญชีออนไลน์ — ข้อมูลซิงก์กับคลาวด์ (Firebase)' : 'โหมดสาธิต — ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น') + '</p>' +
            '<div class="form-actions" style="margin-top:0"><button type="button" class="btn btn-danger" data-action="logout">' + icon('logout') + 'ออกจากระบบ</button><button type="submit" class="btn btn-primary">บันทึกชื่อ</button></div>' +
          '</form></section>' +
      '</div>';
    outlet.appendChild(root);

    root.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, kind = f.getAttribute('data-form'), v = ui.formData(f), errors = {};
      var st = data.settings();
      if (kind === 'weights') {
        ['exam', 'difficulty', 'credit'].forEach(function (k) { var x = Number(v[k]); if (v[k] === '' || isNaN(x) || x < 0 || x > 1) errors[k] = 'ใส่ค่า 0–1'; });
        if (!Object.keys(errors).length && Number(v.exam) + Number(v.difficulty) + Number(v.credit) <= 0) errors.exam = 'ผลรวมของน้ำหนักต้องมากกว่า 0';
        if (!ui.showErrors(f, errors)) return;
        st.weights = { exam: Number(v.exam), difficulty: Number(v.difficulty), credit: Number(v.credit) };
      } else if (kind === 'rstar') {
        var r = Number(v.rStar);
        if (!(r >= 0.5 && r <= 0.95)) errors.rStar = 'ใส่ค่า 0.50–0.95';
        if (!ui.showErrors(f, errors)) return;
        st.rStar = r;
      } else if (kind === 'pomo') {
        ['focus', 'short', 'long', 'longEvery'].forEach(function (k) { var x = Number(v[k]); if (!Number.isInteger(x) || x < 1 || x > (k === 'longEvery' ? 12 : 120)) errors[k] = k === 'longEvery' ? 'ใส่ 1–12' : 'ใส่จำนวนเต็ม 1–120'; });
        if (!ui.showErrors(f, errors)) return;
        st.pomodoro = { focus: +v.focus, short: +v.short, long: +v.long, longEvery: +v.longEvery };
      } else if (kind === 'profile') {
        if (!ui.showErrors(f, v.name.trim() ? {} : { name: 'กรุณากรอกชื่อ' })) return;
        SSP.auth.rename(v.name);
        ui.toast('บันทึกชื่อแล้ว', 'success');
        SSP.app.startApp();
        return;
      }
      data.saveSettings(st);
      if (kind === 'pomo') SSP.pomodoro.syncDurations();
      ui.toast('บันทึกการตั้งค่าแล้ว', 'success');
      SSP.router.refresh();
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-action]');
      if (!b) return;
      if (b.getAttribute('data-action') === 'reset-weights') {
        var st = data.settings();
        st.weights = Object.assign({}, M.DEFAULT_WEIGHTS);
        data.saveSettings(st);
        ui.toast('คืนค่าน้ำหนักเริ่มต้นแล้ว');
        SSP.router.refresh();
      }
      if (b.getAttribute('data-action') === 'logout') document.querySelector('[data-logout]').click();
    });
  }

  SSP.router.register('settings', { title: 'ตั้งค่า', render: render });
})();
