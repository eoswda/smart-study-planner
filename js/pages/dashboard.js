/* pages/dashboard.js — แดชบอร์ด + นับถอยหลังวันสอบ (เพิ่ม/แก้ไข/ลบการสอบได้ที่นี่) */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
  var _t = function (k, v) { return SSP.t(k, v); };   // ข้อความหน้าจอผ่าน i18n
  var timer = null;

  /** แยกเวลาที่เหลือเป็น วัน/ชั่วโมง/นาที */
  function countdown(at) {
    var ms = new Date(at).getTime() - Date.now();
    if (ms <= 0) return { d: 0, h: 0, m: 0, past: true };
    var mins = Math.floor(ms / 60000);
    return { d: Math.floor(mins / 1440), h: Math.floor((mins % 1440) / 60), m: mins % 60, past: false };
  }
  function countdownText(at) {
    var c = countdown(at);
    if (c.past) return _t('สอบแล้ว');
    return c.d + (' ' + _t('วัน ')) + c.h + (' ' + _t('ชม. ')) + c.m + (' ' + _t('นาที'));
  }

  /** ฟอร์มเพิ่ม/แก้ไขการสอบ */
  function openExamForm(exam, onSaved) {
    var ui = SSP.ui, data = SSP.data;
    var isEdit = !!exam;
    var d = exam ? new Date(exam.at) : ui.addDays(new Date(), 7);
    if (!exam) d.setHours(9, 0, 0, 0);
    var m = ui.modal({
      title: isEdit ? _t('แก้ไขการสอบ') : _t('เพิ่มวันสอบ'),
      body:
        '<form class="form-grid" novalidate>' +
          ('<div class="field full"><label for="ex-title">' + _t('ชื่อการสอบ') + '</label><input class="input" id="ex-title" name="title" maxlength="80" value="') + ui.esc(exam ? exam.title : '') + ('" placeholder="' + _t('เช่น สอบกลางภาค คณิตศาสตร์') + '" autofocus></div>') +
          ('<div class="field full"><label for="ex-sub">' + _t('วิชา') + '</label><select class="select" id="ex-sub" name="subjectId">') + data.subjectOptions(exam ? exam.subjectId : '', true) + '</select>' +
            ('<p class="field-hint">' + _t('ผูกกับวิชาเพื่อใช้คำนวณความใกล้วันสอบในแผนการเรียน') + '</p></div>') +
          ('<div class="field"><label for="ex-date">' + _t('วันที่สอบ') + '</label><input class="input" id="ex-date" name="date" type="date" value="') + ui.toDateInput(d) + '"></div>' +
          ('<div class="field"><label for="ex-time">' + _t('เวลา') + '</label><input class="input" id="ex-time" name="time" type="time" value="') + ui.toTimeInput(d) + '"></div>' +
          ('<div class="form-actions full"><button type="button" class="btn" data-close>' + _t('ยกเลิก') + '</button><button type="submit" class="btn btn-primary">') + (isEdit ? _t('บันทึก') : _t('เพิ่มวันสอบ')) + '</button></div>' +
        '</form>'
    });
    var form = m.el.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = ui.formData(form), errors = {};
      if (!v.title.trim()) errors.title = _t('กรุณาตั้งชื่อการสอบ');
      if (!v.date) errors.date = _t('กรุณาเลือกวันที่');
      if (!v.time) errors.time = _t('กรุณาเลือกเวลา');
      var at = new Date(v.date + 'T' + (v.time || '09:00'));
      if (!errors.date && isNaN(at.getTime())) errors.date = _t('วันที่ไม่ถูกต้อง');
      if (!ui.showErrors(form, errors)) return;
      var list = data.list('exams');
      if (isEdit) list = list.map(function (x) { return x.id === exam.id ? Object.assign({}, x, { title: v.title.trim(), subjectId: v.subjectId || null, at: at.toISOString() }) : x; });
      else list.push({ id: SSP.Store.uid('ex'), title: v.title.trim(), subjectId: v.subjectId || null, at: at.toISOString() });
      data.save('exams', list);
      m.close();
      ui.toast(isEdit ? _t('แก้ไขการสอบแล้ว') : _t('เพิ่มวันสอบแล้ว'), 'success');
      if (onSaved) onSaved();
    });
  }

  function render(outlet) {
    var ui = SSP.ui, data = SSP.data, M = SSP.math, esc = ui.esc, icon = ui.icon;
    var user = SSP.auth.current;
    var now = new Date();
    var todayKey = M.dayKey(now);
    var exams = data.list('exams').slice().sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
    var upcoming = exams.filter(function (e) { return new Date(e.at) >= now; });
    var nearest = upcoming[0];
    var tasks = data.list('tasks');
    var todayTasks = tasks.filter(function (t) { return !t.done && t.due && t.due <= todayKey; });
    var sessions = data.list('sessions');
    var focusToday = sessions.filter(function (s) { return M.dayKey(s.start) === todayKey; }).reduce(function (a, s) { return a + s.minutes; }, 0);
    var st = M.streak(sessions.map(function (s) { return M.dayKey(s.start); }), todayKey);
    var topics = data.list('topics');
    var dueTopics = topics.map(function (t) { return { t: t, s: SSP.memory.state(t) }; }).filter(function (x) { return x.s.isDue; });
    var plan = SSP.Store.get('plan', { slots: [] });
    var todayIdx = (now.getDay() + 6) % 7;
    var todaySlots = plan.slots.filter(function (s) { return s.day === todayIdx; }).sort(function (a, b) { return a.start.localeCompare(b.start); });
    var rStar = data.settings().rStar;

    var root = document.createElement('div');
    var hero;
    if (nearest) {
      var c = countdown(nearest.at);
      hero =
        '<section class="card card-glow hero" aria-labelledby="hero-t">' +
          '<div class="row-between" style="align-items:flex-start;flex-wrap:wrap"><div style="min-width:0">' +
            ('<p class="page-eyebrow">' + _t('การสอบที่ใกล้ที่สุด') + '</p>') +
            '<h2 class="hero-title wrap" id="hero-t">' + esc(nearest.title) + '</h2>' +
            '<p class="muted">' + esc(nearest.subjectId ? data.subjectName(nearest.subjectId) + ' · ' : '') + ui.fmtDateLong(nearest.at) + (' ' + _t('เวลา ')) + ui.fmtTime(nearest.at) + (' ' + _t('น.') + '</p>') +
          '</div><span class="badge badge-accent">' + icon('clock') + (_t('นับถอยหลัง') + '</span></div>') +
          '<div class="countdown" data-countdown="' + esc(nearest.at) + ('" role="timer" aria-label="' + _t('เวลาที่เหลือก่อนสอบ') + '">') +
            '<div><span class="display-num" data-cd="d">' + c.d + ('</span><span class="countdown-unit">' + _t('วัน') + '</span></div>') +
            '<div><span class="display-num" data-cd="h">' + c.h + ('</span><span class="countdown-unit">' + _t('ชั่วโมง') + '</span></div>') +
            '<div><span class="display-num" data-cd="m">' + c.m + ('</span><span class="countdown-unit">' + _t('นาที') + '</span></div>') +
          '</div>' +
        '</section>';
    } else {
      hero = '<section class="card card-glow hero">' + ui.empty({ icon: 'calendar', title: _t('ยังไม่มีวันสอบ — เพิ่มวันสอบแรก'), text: _t('เมื่อเพิ่มแล้วจะเห็นเวลานับถอยหลังของการสอบที่ใกล้ที่สุดตรงนี้'), action: 'add-exam', label: _t('เพิ่มวันสอบ') }) + '</section>';
    }

    var examList = exams.length ? '<ul class="list">' + exams.map(function (e) {
      var past = new Date(e.at) < now;
      return '<li class="list-item' + (e === nearest ? ' is-nearest' : '') + '">' +
        '<div class="list-main"><p class="list-title truncate">' + esc(e.title) + (e === nearest ? (' <span class="badge badge-accent">' + _t('ใกล้ที่สุด') + '</span>') : '') + '</p>' +
        '<p class="list-meta"><span>' + esc(e.subjectId ? data.subjectName(e.subjectId) : _t('ไม่ระบุวิชา')) + '</span><span>' + ui.fmtDate(e.at) + ' ' + ui.fmtTime(e.at) + '</span>' +
        '<span class="tabular ' + (past ? '' : 'countdown-inline') + '" data-countdown-text="' + esc(e.at) + '">' + (past ? _t('สอบแล้ว') : _t('อีก ') + countdownText(e.at)) + '</span></p></div>' +
        '<div class="list-actions"><button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="edit-exam" data-id="' + esc(e.id) + ('" aria-label="' + _t('แก้ไข ')) + esc(e.title) + '">' + icon('edit') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="del-exam" data-id="' + esc(e.id) + ('" aria-label="' + _t('ลบ ')) + esc(e.title) + '">' + icon('trash') + '</button></div></li>';
    }).join('') + '</ul>' : ui.empty({ icon: 'calendar', title: _t('ยังไม่มีวันสอบ — เพิ่มวันสอบแรก'), text: _t('เพิ่มได้หลายการสอบ ระบบจะไฮไลต์การสอบที่ใกล้ที่สุด'), action: 'add-exam', label: _t('เพิ่มวันสอบ') });

    var reviewList = dueTopics.length ? '<ul class="list">' + dueTopics.map(function (x) {
      return '<li class="list-item"><div class="list-main"><p class="list-title truncate">' + esc(x.t.name) + '</p>' +
        '<p class="list-meta"><span>' + esc(data.subjectName(x.t.subjectId)) + '</span><span class="tabular">R(t) = ' + ui.fmtNum(x.s.R * 100, 0) + '%</span></p></div>' +
        '<button type="button" class="btn btn-sm" data-action="review" data-id="' + esc(x.t.id) + '">' + icon('brain') + (_t('ทบทวน') + '</button></li>');
    }).join('') + '</ul>' : ui.empty({ icon: 'brain', title: _t('ยังไม่มีหัวข้อที่ต้องทบทวนวันนี้'), text: _t('เมื่อความจำของหัวข้อใดลดลงถึงเกณฑ์ R* จะขึ้นมาที่นี่ เพิ่มหัวข้อได้ที่หน้า Flashcard') });

    var calcReview = dueTopics.length ? dueTopics.map(function (x) {
      return '<div class="calc-block"><p class="calc-result">' + esc(x.t.name) + '</p>' +
        '<p class="calc-formula">R(t) = R₀ · e^(−t/S)</p>' +
        '<p class="calc-step">= 1 · e^(−' + ui.fmtNum(x.s.t, 2) + ' / ' + ui.fmtNum(x.t.S, 2) + ') = <span class="calc-result">' + ui.fmtNum(x.s.R, 4) + '</span></p>' +
        '<p class="calc-step">' + ui.fmtNum(x.s.R, 4) + ' ≤ R* = ' + rStar + (' → ' + _t('ถึงเวลาทบทวน (ครบกำหนดตั้งแต่ ')) + ui.fmtDate(x.s.due) + ' ' + ui.fmtTime(x.s.due) + ')</p></div>';
    }).join('') : ('<p class="calc-step">' + _t('ยังไม่มีหัวข้อที่ R(t) ') + '≤ R*</p>');

    var taskList = todayTasks.length ? '<ul class="list">' + todayTasks.slice(0, 6).map(function (t) {
      var overdue = t.due < todayKey;
      return '<li class="list-item"><label class="check"><input type="checkbox" data-action="toggle-task" data-id="' + esc(t.id) + ('" aria-label="' + _t('ทำเสร็จ: ')) + esc(t.title) + '"><span class="check-box">' + icon('check') + '</span></label>' +
        '<div class="list-main"><p class="list-title truncate">' + esc(t.title) + '</p><p class="list-meta"><span>' + esc(data.subjectName(t.subjectId)) + '</span>' +
        (overdue ? ('<span class="badge badge-danger">' + _t('เลยกำหนด') + '</span>') : ('<span class="badge badge-warning">' + _t('ครบกำหนดวันนี้') + '</span>')) + '</p></div></li>';
    }).join('') + '</ul>' : ui.empty({ icon: 'tasks', title: _t('ไม่มีงานค้างวันนี้'), text: _t('เพิ่มงานใหม่ได้ที่หน้า งาน & โฟกัส') });

    var slotList = todaySlots.length ? '<ul class="list">' + todaySlots.map(function (s) {
      return '<li class="list-item"><span class="slot-time tabular">' + esc(s.start) + '</span><div class="list-main"><p class="list-title truncate">' + esc(data.subjectName(s.subjectId)) + '</p><p class="list-meta">' + ui.fmtMinutes(s.minutes) + '</p></div></li>';
    }).join('') + '</ul>' : ui.empty({ icon: 'plan', title: _t('วันนี้ยังไม่มีคาบเรียน'), text: (_t('ไปที่หน้าแผนการเรียนแล้วกด ') + '"' + _t('จัดแผนอัตโนมัติ') + '"') });

    root.innerHTML =
      '<header class="page-head"><div><p class="page-eyebrow">' + ui.fmtDateLong(now) + ('</p><h1 class="page-title wrap">' + _t('สวัสดี, ')) + esc(user.name) + '</h1>' +
        ('<p class="page-desc">' + _t('ภาพรวมการเรียนของวันนี้') + '</p></div>') +
        '<button type="button" class="btn btn-primary" data-action="add-exam">' + icon('plus') + (_t('เพิ่มวันสอบ') + '</button></header>') +
      hero +
      '<div class="grid grid-4" style="margin-top:var(--space-2a)">' +
        stat(_t('งานค้างวันนี้'), todayTasks.length, _t('งาน')) +
        stat(_t('โฟกัสวันนี้'), focusToday, _t('นาที')) +
        stat('Streak', st, _t('วันติด')) +
        stat(_t('ต้องทบทวน'), dueTopics.length, _t('หัวข้อ')) +
      '</div>' +
      '<div class="grid grid-2" style="margin-top:var(--space-2a)">' +
        '<section class="card" aria-labelledby="ex-h"><div class="card-head"><h2 class="card-title" id="ex-h">' + icon('calendar') + (_t('การสอบทั้งหมด') + '</h2>') +
          '<button type="button" class="btn btn-sm" data-action="add-exam">' + icon('plus') + (_t('เพิ่ม') + '</button></div>') + examList + '</section>' +
        '<section class="card" aria-labelledby="rv-h"><div class="card-head"><h2 class="card-title" id="rv-h">' + icon('brain') + (_t('ถึงรอบทบทวน') + '</h2>') + ui.calcButton('dash-review') + '</div>' +
          reviewList + ui.calcPanel('dash-review', calcReview) + '</section>' +
        '<section class="card" aria-labelledby="tk-h"><div class="card-head"><h2 class="card-title" id="tk-h">' + icon('tasks') + (_t('งานที่ต้องทำวันนี้') + '</h2>') +
          ('<a class="btn btn-ghost btn-sm" href="#/tasks">' + _t('ดูทั้งหมด') + '</a></div>') + taskList + '</section>' +
        '<section class="card" aria-labelledby="pl-h"><div class="card-head"><h2 class="card-title" id="pl-h">' + icon('plan') + (_t('แผนการเรียนวันนี้') + '</h2>') +
          ('<a class="btn btn-ghost btn-sm" href="#/plan">' + _t('เปิดแผน') + '</a></div>') + slotList + '</section>' +
      '</div>';
    outlet.appendChild(root);

    function stat(label, value, unit) {
      return '<div class="card"><p class="stat-label">' + label + '</p><p class="stat-value">' + value + ' <span class="stat-unit">' + unit + '</span></p></div>';
    }

    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-action]');
      if (!b) return;
      var a = b.getAttribute('data-action'), id = b.getAttribute('data-id');
      if (a === 'add-exam') openExamForm(null, SSP.router.refresh.bind(SSP.router));
      if (a === 'edit-exam') openExamForm(data.list('exams').filter(function (x) { return x.id === id; })[0], SSP.router.refresh.bind(SSP.router));
      if (a === 'del-exam') {
        var ex = data.list('exams').filter(function (x) { return x.id === id; })[0];
        ui.confirm(_t('ลบการสอบนี้?'), '"' + ex.title + ('" ' + _t('จะถูกลบออกจากนับถอยหลังและปฏิทิน'))).then(function (ok) {
          if (!ok) return;
          data.save('exams', data.list('exams').filter(function (x) { return x.id !== id; }));
          ui.toast(_t('ลบการสอบแล้ว'));
          SSP.router.refresh();
        });
      }
      if (a === 'review') SSP.quiz.open(id, function () { SSP.router.refresh(); });
    });
    root.addEventListener('change', function (e) {
      var c = e.target.closest('[data-action="toggle-task"]');
      if (!c) return;
      var list = data.list('tasks').map(function (t) { return t.id === c.getAttribute('data-id') ? Object.assign({}, t, { done: c.checked, doneAt: c.checked ? new Date().toISOString() : null }) : t; });
      data.save('tasks', list);
      ui.toast(_t('ทำงานเสร็จแล้ว เยี่ยมมาก'), 'success');
      setTimeout(function () { SSP.router.refresh(); }, 300);
    });

    // อัปเดตนับถอยหลังทุก 15 วินาที (คำนวณจากเวลาจริง ไม่สะสมค่า)
    timer = setInterval(function () {
      var cd = root.querySelector('[data-countdown]');
      if (cd) {
        var c = countdown(cd.getAttribute('data-countdown'));
        cd.querySelector('[data-cd="d"]').textContent = c.d;
        cd.querySelector('[data-cd="h"]').textContent = c.h;
        cd.querySelector('[data-cd="m"]').textContent = c.m;
      }
      root.querySelectorAll('.countdown-inline').forEach(function (el) { el.textContent = _t('อีก ') + countdownText(el.getAttribute('data-countdown-text')); });
    }, 15000);
  }

  SSP.exams = { countdown: countdown, countdownText: countdownText, openForm: openExamForm };

  SSP.router.register('dashboard', {
    title: _t('แดชบอร์ด'),
    render: render,
    destroy: function () { clearInterval(timer); timer = null; }
  });
})();
