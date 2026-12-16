/* pages/plan.js — วิชา + อันดับความสำคัญ (x̄_w) + ตารางแผนการเรียนรายสัปดาห์
 * จัดแผนอัตโนมัติ: นาทีของวิชา i ในวันนั้น = round(x̄_w,i / Σx̄_w × นาทีเรียนต่อวัน)
 * ผู้ใช้ลากคาบไปวันอื่น หรือคลิกเพื่อแก้ไขได้
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});

  function openSubjectForm(sub) {
    var ui = SSP.ui, data = SSP.data;
    var isEdit = !!sub;
    var m = ui.modal({
      title: isEdit ? 'แก้ไขวิชา' : 'เพิ่มวิชา',
      body: '<form class="form-grid" novalidate>' +
        '<div class="field full"><label for="sb-name">ชื่อวิชา</label><input class="input" id="sb-name" name="name" maxlength="60" value="' + ui.esc(sub ? sub.name : '') + '" placeholder="เช่น คณิตศาสตร์" autofocus></div>' +
        '<div class="field"><label for="sb-diff">ความยาก (1–5)</label><select class="select" id="sb-diff" name="difficulty">' +
          [1, 2, 3, 4, 5].map(function (n) { return '<option value="' + n + '"' + ((sub ? sub.difficulty : 3) === n ? ' selected' : '') + '>' + n + ' — ' + ['ง่ายมาก', 'ง่าย', 'ปานกลาง', 'ยาก', 'ยากมาก'][n - 1] + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label for="sb-credit">น้ำหนักคะแนนของวิชา (%)</label><input class="input" id="sb-credit" name="creditPercent" type="number" min="0" max="100" step="1" inputmode="numeric" value="' + (sub ? sub.creditPercent : 25) + '">' +
          '<p class="field-hint">สัดส่วนคะแนนของวิชานี้ต่อคะแนนรวม 0–100</p></div>' +
        '<div class="form-actions full"><button type="button" class="btn" data-close>ยกเลิก</button><button type="submit" class="btn btn-primary">' + (isEdit ? 'บันทึก' : 'เพิ่มวิชา') + '</button></div></form>'
    });
    var form = m.el.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = ui.formData(form), errors = {};
      var credit = Number(v.creditPercent);
      if (!v.name.trim()) errors.name = 'กรุณากรอกชื่อวิชา';
      if (v.creditPercent === '' || isNaN(credit) || credit < 0 || credit > 100) errors.creditPercent = 'ใส่ตัวเลข 0–100';
      if (!ui.showErrors(form, errors)) return;
      var list = data.list('subjects');
      var fields = { name: v.name.trim(), difficulty: Number(v.difficulty), creditPercent: credit };
      if (isEdit) list = list.map(function (s) { return s.id === sub.id ? Object.assign({}, s, fields) : s; });
      else list.push(Object.assign({ id: SSP.Store.uid('sub') }, fields));
      data.save('subjects', list);
      m.close();
      ui.toast(isEdit ? 'แก้ไขวิชาแล้ว' : 'เพิ่มวิชาแล้ว', 'success');
      SSP.router.refresh();
    });
  }

  function openSlotForm(slot, day) {
    var ui = SSP.ui, data = SSP.data;
    var isEdit = !!slot;
    if (!data.list('subjects').length) { ui.toast('เพิ่มวิชาก่อน แล้วจึงเพิ่มคาบเรียน', 'error'); return; }
    var m = ui.modal({
      title: isEdit ? 'แก้ไขคาบเรียน' : 'เพิ่มคาบเรียน',
      body: '<form class="form-grid" novalidate>' +
        '<div class="field full"><label for="sl-sub">วิชา</label><select class="select" id="sl-sub" name="subjectId">' + data.subjectOptions(slot ? slot.subjectId : '', false) + '</select></div>' +
        '<div class="field"><label for="sl-day">วัน</label><select class="select" id="sl-day" name="day">' +
          ui.DAY_NAMES.map(function (n, i) { return '<option value="' + i + '"' + ((slot ? slot.day : day) === i ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="sl-start">เวลาเริ่ม</label><input class="input" id="sl-start" name="start" type="time" value="' + (slot ? slot.start : data.settings().planStart) + '"></div>' +
        '<div class="field full"><label for="sl-min">ระยะเวลา (นาที)</label><input class="input" id="sl-min" name="minutes" type="number" min="5" max="600" step="5" inputmode="numeric" value="' + (slot ? slot.minutes : 60) + '"></div>' +
        '<div class="form-actions full">' + (isEdit ? '<button type="button" class="btn btn-danger" data-del>' + ui.icon('trash') + 'ลบคาบ</button><span class="spacer"></span>' : '') +
          '<button type="button" class="btn" data-close>ยกเลิก</button><button type="submit" class="btn btn-primary">' + (isEdit ? 'บันทึก' : 'เพิ่มคาบ') + '</button></div></form>'
    });
    var form = m.el.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = ui.formData(form), errors = {};
      var mins = Number(v.minutes);
      if (!v.start) errors.start = 'กรุณาเลือกเวลาเริ่ม';
      if (!Number.isFinite(mins) || mins < 5 || mins > 600) errors.minutes = 'ใส่ 5–600 นาที';
      if (!ui.showErrors(form, errors)) return;
      var plan = SSP.Store.get('plan', { slots: [] });
      var fields = { subjectId: v.subjectId, day: Number(v.day), start: v.start, minutes: Math.round(mins) };
      if (isEdit) plan.slots = plan.slots.map(function (s) { return s.id === slot.id ? Object.assign({}, s, fields) : s; });
      else plan.slots.push(Object.assign({ id: SSP.Store.uid('slot'), createdAt: new Date().toISOString() }, fields));   // createdAt ใช้ตรวจภารกิจรายวัน
      SSP.Store.set('plan', plan);
      m.close();
      ui.toast(isEdit ? 'แก้ไขคาบแล้ว' : 'เพิ่มคาบแล้ว', 'success');
      SSP.router.refresh();
    });
    var del = form.querySelector('[data-del]');
    if (del) del.addEventListener('click', function () {
      var plan = SSP.Store.get('plan', { slots: [] });
      plan.slots = plan.slots.filter(function (s) { return s.id !== slot.id; });
      SSP.Store.set('plan', plan);
      m.close();
      ui.toast('ลบคาบแล้ว');
      SSP.router.refresh();
    });
  }

  function moveSlot(id, day) {
    var plan = SSP.Store.get('plan', { slots: [] });
    plan.slots = plan.slots.map(function (s) { return s.id === id ? Object.assign({}, s, { day: day }) : s; });
    SSP.Store.set('plan', plan);
    SSP.ui.toast('ย้ายคาบไปวัน' + SSP.ui.DAY_NAMES[day] + 'แล้ว');
    SSP.router.refresh();
  }

  function render(outlet) {
    var ui = SSP.ui, data = SSP.data, M = SSP.math, esc = ui.esc, icon = ui.icon, n = ui.fmtNum;
    var settings = data.settings();
    var subjects = data.list('subjects');
    var scores = SSP.planner.scores(new Date());
    var plan = SSP.Store.get('plan', { slots: [] });
    var todayIdx = (new Date().getDay() + 6) % 7;
    var monday = ui.startOfWeek(new Date());
    var maxScore = Math.max.apply(null, scores.map(function (r) { return r.score; }).concat([0.0001]));
    var w = settings.weights;
    var sumW = w.exam + w.difficulty + w.credit;
    var alloc = M.allocateByScore(scores.map(function (r) { return { id: r.subject.id, score: r.score }; }), settings.dailyMinutes, 5);
    var sumScore = scores.reduce(function (a, r) { return a + r.score; }, 0);

    var subjectList = subjects.length ? '<ul class="list">' + subjects.map(function (s) {
      var ex = data.nextExamFor(s.id);
      return '<li class="list-item"><div class="list-main"><p class="list-title truncate">' + esc(s.name) + '</p>' +
        '<p class="list-meta"><span>ความยาก ' + s.difficulty + '/5</span><span>น้ำหนักคะแนน ' + s.creditPercent + '%</span>' +
        '<span>' + (ex ? 'สอบ ' + ui.fmtDate(ex.at) : 'ยังไม่มีวันสอบ') + '</span></p></div>' +
        '<div class="list-actions"><button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="edit-sub" data-id="' + esc(s.id) + '" aria-label="แก้ไขวิชา ' + esc(s.name) + '">' + icon('edit') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="del-sub" data-id="' + esc(s.id) + '" aria-label="ลบวิชา ' + esc(s.name) + '">' + icon('trash') + '</button></div></li>';
    }).join('') + '</ul>' : ui.empty({ icon: 'book', title: 'ยังไม่มีวิชา — เพิ่มวิชาแรก', text: 'ใส่ความยาก 1–5 และน้ำหนักคะแนน (%) เพื่อให้ระบบจัดลำดับความสำคัญ', action: 'add-sub', label: 'เพิ่มวิชา' });

    var ranking = scores.length ? '<ol class="rank-list">' + scores.map(function (r, i) {
      return '<li class="rank-item"><span class="rank-no tabular">' + (i + 1) + '</span><div class="list-main"><div class="row-between"><p class="truncate">' + esc(r.subject.name) + '</p>' +
        '<span class="tabular rank-score">' + n(r.score, 3) + '</span></div>' +
        '<div class="progress" role="img" aria-label="คะแนน ' + n(r.score, 3) + '"><span style="width:' + (r.score / maxScore * 100).toFixed(1) + '%"></span></div>' +
        '<p class="list-meta"><span>' + (isFinite(r.daysLeft) ? 'เหลือ ' + r.daysLeft + ' วันก่อนสอบ' : 'ยังไม่มีวันสอบ') + '</span><span>วันนี้ ' + ui.fmtMinutes(alloc[r.subject.id] || 0) + '</span></p></div></li>';
    }).join('') + '</ol>' : ui.empty({ icon: 'target', title: 'ยังจัดอันดับไม่ได้', text: 'เพิ่มวิชาอย่างน้อย 1 วิชาก่อน' });

    var calc =
      '<div class="calc-block"><p class="calc-formula">x̄_w = Σ(w_i · x_i) / Σ w_i</p>' +
      '<p class="calc-step">x_ใกล้สอบ = 1 − min(วันที่เหลือ, 60)/60 · x_ยาก = (ค่า − 1)/4 · x_น้ำหนัก = ค่า/100</p>' +
      '<p class="calc-step">w = { ใกล้สอบ: ' + w.exam + ', ยาก: ' + w.difficulty + ', น้ำหนักคะแนน: ' + w.credit + ' } · Σw = ' + n(sumW, 2) + '</p></div>' +
      (scores.length ? '<div class="calc-block" style="overflow-x:auto"><table class="calc-table"><thead><tr><th>วิชา</th><th>วันเหลือ</th><th>x ใกล้สอบ</th><th>x ยาก</th><th>x น้ำหนัก</th><th>x̄_w</th></tr></thead><tbody>' +
        scores.map(function (r) {
          return '<tr><td>' + esc(r.subject.name) + '</td><td>' + (isFinite(r.daysLeft) ? r.daysLeft : '—') + '</td><td>' + n(r.x.exam, 3) + '</td><td>' + n(r.x.difficulty, 3) + '</td><td>' + n(r.x.credit, 3) + '</td><td class="calc-result">' + n(r.score, 3) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        scores.slice(0, 1).map(function (r) {
          return '<div class="calc-block"><p class="calc-result">ตัวอย่างแทนค่า: ' + esc(r.subject.name) + '</p>' +
            '<p class="calc-step">x_ใกล้สอบ = 1 − min(' + (isFinite(r.daysLeft) ? r.daysLeft : '60+') + ', 60)/60 = ' + n(r.x.exam, 3) + '</p>' +
            '<p class="calc-step">x_ยาก = (' + r.subject.difficulty + ' − 1)/4 = ' + n(r.x.difficulty, 3) + ' · x_น้ำหนัก = ' + r.subject.creditPercent + '/100 = ' + n(r.x.credit, 3) + '</p>' +
            '<p class="calc-step">x̄_w = (' + w.exam + '·' + n(r.x.exam, 3) + ' + ' + w.difficulty + '·' + n(r.x.difficulty, 3) + ' + ' + w.credit + '·' + n(r.x.credit, 3) + ') / ' + n(sumW, 2) + ' = <span class="calc-result">' + n(r.score, 3) + '</span></p></div>';
        }).join('') +
        '<div class="calc-block"><p class="calc-formula">นาทีของวิชา = round(x̄_w / Σx̄_w × ' + settings.dailyMinutes + ')</p>' +
        scores.map(function (r) {
          return '<p class="calc-step">' + esc(r.subject.name) + ': ' + n(r.score, 3) + ' / ' + n(sumScore, 3) + ' × ' + settings.dailyMinutes + ' = ' + n(sumScore ? r.score / sumScore * settings.dailyMinutes : 0, 1) + ' → <span class="calc-result">' + (alloc[r.subject.id] || 0) + ' นาที</span> (ปัดเป็นทวีคูณของ 5)</p>';
        }).join('') + '</div>' : '');

    var week = '<div class="week-grid" role="list">' + ui.DAY_NAMES.map(function (name, day) {
      var slots = plan.slots.filter(function (s) { return s.day === day; }).sort(function (a, b) { return a.start.localeCompare(b.start); });
      var total = slots.reduce(function (a, s) { return a + s.minutes; }, 0);
      return '<section class="day-col' + (day === todayIdx ? ' is-today' : '') + '" role="listitem" data-drop-day="' + day + '" aria-label="วัน' + name + '">' +
        '<header class="day-head"><div><p class="day-name">' + name + (day === todayIdx ? ' <span class="badge badge-accent">วันนี้</span>' : '') + '</p><p class="list-meta">' + ui.fmtDate(ui.addDays(monday, day), { day: 'numeric', month: 'short' }) + ' · ' + ui.fmtMinutes(total) + '</p></div>' +
        '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="add-slot" data-id="' + day + '" aria-label="เพิ่มคาบวัน' + name + '">' + icon('plus') + '</button></header>' +
        (slots.length ? '<ul class="slot-list">' + slots.map(function (s) {
          return '<li><button type="button" class="slot" draggable="true" data-slot="' + esc(s.id) + '" data-action="edit-slot" data-id="' + esc(s.id) + '" aria-label="' + esc(data.subjectName(s.subjectId)) + ' ' + s.start + ' น. ' + s.minutes + ' นาที — กดเพื่อแก้ไขหรือย้ายวัน">' +
            '<span class="slot-time tabular">' + esc(s.start) + '</span><span class="slot-name truncate">' + esc(data.subjectName(s.subjectId)) + '</span><span class="slot-min tabular">' + s.minutes + ' น.</span></button></li>';
        }).join('') + '</ul>' : '<p class="day-empty">ว่าง — กด + เพื่อเพิ่มคาบ</p>') +
        '</section>';
    }).join('') + '</div>';

    var root = document.createElement('div');
    root.innerHTML =
      '<header class="page-head"><div><p class="page-eyebrow">ค่าเฉลี่ยเลขคณิตถ่วงน้ำหนัก</p><h1 class="page-title">แผนการเรียน</h1>' +
        '<p class="page-desc">ระบบจัดอันดับวิชาด้วยคะแนน x̄_w แล้วแบ่งเวลาเรียนแต่ละวันตามสัดส่วนคะแนน ลากคาบไปวันอื่นหรือกดเพื่อแก้ไขได้</p></div>' +
        '<button type="button" class="btn btn-primary" data-action="auto"' + (subjects.length ? '' : ' disabled') + '>' + icon('sparkle') + 'จัดแผนอัตโนมัติ</button></header>' +
      '<div class="grid grid-2">' +
        '<section class="card" aria-labelledby="sub-h"><div class="card-head"><h2 class="card-title" id="sub-h">' + icon('book') + 'วิชาของฉัน</h2>' +
          '<button type="button" class="btn btn-sm" data-action="add-sub">' + icon('plus') + 'เพิ่มวิชา</button></div>' + subjectList +
          '<form class="form-grid plan-settings" data-plan-form novalidate>' +
            '<div class="field"><label for="pl-hours">ชั่วโมงเรียนต่อวัน</label><input class="input" id="pl-hours" name="hours" type="number" min="0.5" max="12" step="0.5" inputmode="decimal" value="' + (settings.dailyMinutes / 60) + '"></div>' +
            '<div class="field"><label for="pl-start">เริ่มเรียนเวลา</label><input class="input" id="pl-start" name="start" type="time" value="' + esc(settings.planStart) + '"></div>' +
            '<div class="full"><button type="submit" class="btn btn-sm">บันทึกเวลาเรียน</button></div>' +
          '</form></section>' +
        '<section class="card" aria-labelledby="rk-h"><div class="card-head"><h2 class="card-title" id="rk-h">' + icon('target') + 'อันดับความสำคัญวันนี้</h2>' + ui.calcButton('plan') + '</div>' +
          ranking + ui.calcPanel('plan', calc) + '</section>' +
      '</div>' +
      '<h2 class="section-title">ตารางรายสัปดาห์ · ' + ui.fmtDate(monday, { day: 'numeric', month: 'short' }) + ' – ' + ui.fmtDate(ui.addDays(monday, 6), { day: 'numeric', month: 'short', year: 'numeric' }) + '</h2>' +
      week +
      '<p class="field-hint" style="margin-top:var(--space-2)">ใช้คีย์บอร์ด: กด Tab ไปที่คาบ แล้วกด Enter เพื่อแก้ไขวันและเวลา</p>';
    outlet.appendChild(root);

    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-action]');
      if (!b) return;
      var a = b.getAttribute('data-action'), id = b.getAttribute('data-id');
      if (a === 'add-sub') openSubjectForm(null);
      else if (a === 'edit-sub') openSubjectForm(data.subject(id));
      else if (a === 'del-sub') {
        var s = data.subject(id);
        ui.confirm('ลบวิชา "' + s.name + '"?', 'คาบเรียนของวิชานี้ในตารางจะถูกลบด้วย ส่วนงานและการสอบจะยังอยู่แต่ไม่ระบุวิชา').then(function (ok) {
          if (!ok) return;
          data.save('subjects', data.list('subjects').filter(function (x) { return x.id !== id; }));
          var p = SSP.Store.get('plan', { slots: [] });
          p.slots = p.slots.filter(function (x) { return x.subjectId !== id; });
          SSP.Store.set('plan', p);
          ui.toast('ลบวิชาแล้ว');
          SSP.router.refresh();
        });
      }
      else if (a === 'auto') {
        var go = function () {
          var slots = SSP.planner.autoPlan(data.settings().dailyMinutes);
          SSP.Store.set('plan', { slots: slots });
          ui.toast('จัดแผนอัตโนมัติแล้ว ' + slots.length + ' คาบ', 'success');
          SSP.router.refresh();
        };
        if (plan.slots.length) ui.confirm('จัดแผนใหม่ทั้งสัปดาห์?', 'คาบที่แก้ไขเองจะถูกแทนที่ด้วยแผนที่คำนวณใหม่', 'จัดแผนใหม่').then(function (ok) { if (ok) go(); });
        else go();
      }
      else if (a === 'add-slot') openSlotForm(null, Number(id));
      else if (a === 'edit-slot') openSlotForm(plan.slots.filter(function (s) { return s.id === id; })[0]);
    });

    root.querySelector('[data-plan-form]').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, v = ui.formData(f), errors = {};
      var h = Number(v.hours);
      if (!(h >= 0.5 && h <= 12)) errors.hours = 'ใส่ 0.5–12 ชั่วโมง';
      if (!v.start) errors.start = 'กรุณาเลือกเวลา';
      if (!ui.showErrors(f, errors)) return;
      var s = data.settings();
      s.dailyMinutes = Math.round(h * 60);
      s.planStart = v.start;
      data.saveSettings(s);
      ui.toast('บันทึกแล้ว กด "จัดแผนอัตโนมัติ" เพื่อคำนวณตารางใหม่', 'success');
      SSP.router.refresh();
    });

    // ลากคาบไปวางวันอื่น (HTML5 drag & drop)
    root.addEventListener('dragstart', function (e) {
      var s = e.target.closest('[data-slot]');
      if (!s) return;
      e.dataTransfer.setData('text/plain', s.getAttribute('data-slot'));
      e.dataTransfer.effectAllowed = 'move';
      s.classList.add('is-dragging');
    });
    root.addEventListener('dragend', function (e) {
      var s = e.target.closest('[data-slot]');
      if (s) s.classList.remove('is-dragging');
      root.querySelectorAll('.is-drop').forEach(function (c) { c.classList.remove('is-drop'); });
    });
    root.addEventListener('dragover', function (e) {
      var col = e.target.closest('[data-drop-day]');
      if (!col) return;
      e.preventDefault();
      root.querySelectorAll('.is-drop').forEach(function (c) { if (c !== col) c.classList.remove('is-drop'); });
      col.classList.add('is-drop');
    });
    root.addEventListener('drop', function (e) {
      var col = e.target.closest('[data-drop-day]');
      if (!col) return;
      e.preventDefault();
      var id = e.dataTransfer.getData('text/plain');
      if (id) moveSlot(id, Number(col.getAttribute('data-drop-day')));
    });
  }

  SSP.router.register('plan', { title: 'แผนการเรียน', render: render });
})();
