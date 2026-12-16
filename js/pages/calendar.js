/* pages/calendar.js — ปฏิทินรายเดือน/รายสัปดาห์
 * แสดง: วันสอบ, กำหนดส่งงาน, คาบเรียน (จากแผนรายสัปดาห์), วันที่ต้องทบทวน (t = −S·ln R*)
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
  var _t = function (k, v) { return SSP.t(k, v); };   // ข้อความหน้าจอผ่าน i18n
  var TYPES = {
    exam: { label: _t('วันสอบ'), short: _t('สอบ') },
    task: { label: _t('กำหนดส่งงาน'), short: _t('งาน') },
    class: { label: _t('คาบเรียน'), short: _t('เรียน') },
    review: { label: _t('วันทบทวน'), short: _t('ทบทวน') }
  };
  var view = 'month';
  var cursor = null;    // วันที่อ้างอิงของมุมมอง
  var selected = null;  // วันที่เลือก (YYYY-MM-DD)

  /** รวมเหตุการณ์ทั้งหมดในช่วงวันที่ [from, to) จัดกลุ่มตาม YYYY-MM-DD */
  function eventsBetween(from, to) {
    var ui = SSP.ui, data = SSP.data, M = SSP.math;
    var out = {};
    function push(key, ev) { (out[key] = out[key] || []).push(ev); }
    var a = from.getTime(), b = to.getTime();
    data.list('exams').forEach(function (e) {
      var t = new Date(e.at).getTime();
      if (t >= a && t < b) push(M.dayKey(e.at), { type: 'exam', title: e.title, time: ui.fmtTime(e.at), sort: ui.toTimeInput(e.at) });
    });
    data.list('tasks').forEach(function (t) {
      var d = new Date(t.due + 'T00:00:00').getTime();
      if (d >= a && d < b) push(t.due, { type: 'task', title: t.title + (t.done ? (' (' + _t('เสร็จแล้ว)')) : ''), done: t.done, sort: '99' });
    });
    var slots = SSP.Store.get('plan', { slots: [] }).slots;
    for (var d = new Date(from); d < to; d = ui.addDays(d, 1)) {
      var wd = (d.getDay() + 6) % 7;
      var key = M.dayKey(d);
      slots.filter(function (s) { return s.day === wd; }).forEach(function (s) {
        push(key, { type: 'class', title: data.subjectName(s.subjectId) + ' ' + s.minutes + (' ' + _t('นาที')), time: s.start, sort: s.start });
      });
    }
    data.list('topics').forEach(function (tp) {
      var st = SSP.memory.state(tp);
      if (!st.learned) return;
      var t = st.due.getTime();
      if (t >= a && t < b) push(M.dayKey(st.due), { type: 'review', title: _t('ทบทวน: ') + tp.name, time: ui.fmtTime(st.due), sort: ui.toTimeInput(st.due) });
    });
    var rank = { exam: 0, review: 1, task: 2, class: 3 };
    Object.keys(out).forEach(function (k) {
      out[k].sort(function (x, y) { return rank[x.type] - rank[y.type] || String(x.sort).localeCompare(String(y.sort)); });
    });
    return out;
  }

  /** มุมมองเดือน: รวมคาบเรียนของวันเป็นชิปเดียว เพื่อไม่ให้บังวันสอบ/งาน */
  function compactForMonth(evs) {
    var classes = evs.filter(function (e) { return e.type === 'class'; });
    var others = evs.filter(function (e) { return e.type !== 'class'; });
    if (classes.length) others.push({ type: 'class', title: classes.length + (' ' + _t('คาบเรียน')) });
    return others;
  }

  function chip(ev) {
    var esc = SSP.ui.esc;
    return '<li class="ev ev-' + ev.type + (ev.done ? ' is-done' : '') + '"><span class="ev-tag">' + TYPES[ev.type].short + '</span><span class="truncate">' + (ev.time ? '<span class="tabular">' + esc(ev.time) + '</span> ' : '') + esc(ev.title) + '</span></li>';
  }

  function render(outlet) {
    var ui = SSP.ui, data = SSP.data, M = SSP.math, esc = ui.esc, icon = ui.icon;
    var today = ui.startOfDay(new Date());
    if (!cursor) cursor = today;
    if (!selected) selected = M.dayKey(today);

    var from, to, title;
    if (view === 'month') {
      var first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
      from = ui.startOfWeek(first);
      to = ui.addDays(from, 42);
      title = first.toLocaleDateString(SSP.i18n.locale(), { month: 'long', year: 'numeric' });
    } else {
      from = ui.startOfWeek(cursor);
      to = ui.addDays(from, 7);
      title = ui.fmtDate(from, { day: 'numeric', month: 'short' }) + ' – ' + ui.fmtDate(ui.addDays(from, 6), { day: 'numeric', month: 'short', year: 'numeric' });
    }
    var events = eventsBetween(from, to);
    var body;

    if (view === 'month') {
      body = ('<div class="cal-month" role="grid" aria-label="' + _t('ปฏิทิน ')) + esc(title) + '">' +
        '<div class="cal-row cal-weekdays" role="row">' + ui.DAY_SHORT.map(function (d, i) { return '<div role="columnheader" aria-label="' + ui.DAY_NAMES[i] + '">' + d + '</div>'; }).join('') + '</div>';
      for (var w = 0; w < 6; w++) {
        body += '<div class="cal-row" role="row">';
        for (var i = 0; i < 7; i++) {
          var d = ui.addDays(from, w * 7 + i), key = M.dayKey(d);
          var evs = events[key] || [];
          var compact = compactForMonth(evs);
          var other = d.getMonth() !== cursor.getMonth();
          var types = {};
          evs.forEach(function (e) { types[e.type] = true; });
          body += '<div role="gridcell"><button type="button" class="cal-cell' + (other ? ' is-other' : '') + (key === M.dayKey(today) ? ' is-today' : '') + (key === selected ? ' is-selected' : '') + '" data-action="select" data-id="' + key + '" aria-pressed="' + (key === selected) + '" aria-label="' + ui.fmtDateLong(d) + (evs.length ? (' ' + _t('มี ')) + evs.length + (' ' + _t('รายการ')) : (' ' + _t('ไม่มีรายการ'))) + '">' +
            '<span class="cal-num tabular">' + d.getDate() + '</span>' +
            '<ul class="cal-chips" aria-hidden="true">' + compact.slice(0, 3).map(chip).join('') + (compact.length > 3 ? '<li class="cal-more">+' + (compact.length - 3) + '</li>' : '') + '</ul>' +
            '<span class="cal-dots" aria-hidden="true">' + Object.keys(types).map(function (t) { return '<i class="dot-' + t + '"></i>'; }).join('') + '</span>' +
            '</button></div>';
        }
        body += '</div>';
      }
      body += '</div>';
      var selEvents = events[selected] || [];
      body += '<section class="card cal-detail" aria-live="polite" aria-labelledby="cal-sel-h"><h2 class="card-title" id="cal-sel-h">' + ui.fmtDateLong(new Date(selected + 'T00:00:00')) + '</h2>' +
        (selEvents.length ? '<ul class="ev-list">' + selEvents.map(chip).join('') + '</ul>' : ('<p class="muted" style="margin-top:var(--space-1a)">' + _t('ไม่มีรายการในวันนี้ — เพิ่มวันสอบที่แดชบอร์ด หรือเพิ่มงานที่หน้า งาน & โฟกัส') + '</p>')) +
        '</section>';
    } else {
      body = '<div class="cal-week">' + ui.DAY_NAMES.map(function (name, i) {
        var d = ui.addDays(from, i), key = M.dayKey(d), evs = events[key] || [];
        return '<section class="day-col' + (key === M.dayKey(today) ? ' is-today' : '') + '" aria-label="' + ui.fmtDateLong(d) + '"><header class="day-head"><div><p class="day-name">' + name + '</p><p class="list-meta">' + ui.fmtDate(d, { day: 'numeric', month: 'short' }) + '</p></div></header>' +
          (evs.length ? '<ul class="ev-list">' + evs.map(chip).join('') + '</ul>' : ('<p class="day-empty">' + _t('ไม่มีรายการ') + '</p>')) + '</section>';
      }).join('') + '</div>';
    }

    var rStar = data.settings().rStar;
    var learned = data.list('topics').filter(function (t) { return t.lastReview; });
    var calc = ('<div class="calc-block"><p class="calc-formula">t = −S · ln(R*)  ,  ' + _t('วันทบทวน = วันทบทวนล่าสุด + t') + '</p><p class="calc-step">R* = ') + rStar + ' → ln(' + rStar + ') = ' + ui.fmtNum(Math.log(rStar), 4) + '</p></div>' +
      (learned.length ? learned.map(function (t) {
        var days = M.nextReviewDays(t.S, rStar), due = M.nextReviewDate(t.lastReview, t.S, rStar);
        return '<div class="calc-block"><p class="calc-result">' + esc(t.name) + '</p><p class="calc-step">t = −' + ui.fmtNum(t.S, 3) + ' × (' + ui.fmtNum(Math.log(rStar), 4) + ') = <span class="calc-result">' + ui.fmtNum(days, 4) + (' ' + _t('วัน') + '</span> (') + ui.fmtNum(days * 24, 1) + (' ' + _t('ชั่วโมง)') + '</p>') +
          '<p class="calc-step">' + ui.fmtDate(t.lastReview) + ' ' + ui.fmtTime(t.lastReview) + ' + ' + ui.fmtNum(days, 2) + (' ' + _t('วัน = ')) + ui.fmtDate(due) + ' ' + ui.fmtTime(due) + '</p></div>';
      }).join('') : ('<p class="calc-step">' + _t('ยังไม่มีหัวข้อที่เรียนจบ จึงยังไม่มีวันทบทวน') + '</p>'));

    var root = document.createElement('div');
    root.innerHTML =
      ('<header class="page-head"><div><p class="page-eyebrow">' + _t('ปฏิทิน') + '</p><h1 class="page-title">') + esc(title) + '</h1>' +
        ('<p class="page-desc">' + _t('วันสอบ กำหนดส่งงาน คาบเรียน และวันที่ต้องทบทวนตามเส้นโค้งการลืม') + '</p></div>') +
        '<div class="row">' +
          ('<div class="segmented" role="group" aria-label="' + _t('มุมมอง') + '"><button type="button" data-action="view" data-id="month" aria-pressed="') + (view === 'month') + ('">' + _t('รายเดือน') + '</button><button type="button" data-action="view" data-id="week" aria-pressed="') + (view === 'week') + ('">' + _t('รายสัปดาห์') + '</button></div>') +
          '<button type="button" class="btn btn-icon" data-action="prev" aria-label="' + (view === 'month' ? _t('เดือนก่อน') : _t('สัปดาห์ก่อน')) + '">' + icon('chevronL') + '</button>' +
          ('<button type="button" class="btn btn-sm" data-action="today">' + _t('วันนี้') + '</button>') +
          '<button type="button" class="btn btn-icon" data-action="next" aria-label="' + (view === 'month' ? _t('เดือนถัดไป') : _t('สัปดาห์ถัดไป')) + '">' + icon('chevronR') + '</button>' +
        '</div></header>' +
      ('<div class="row-between cal-toolbar"><ul class="legend" aria-label="' + _t('คำอธิบายสี') + '">') + Object.keys(TYPES).map(function (t) { return '<li><i class="dot-' + t + '" aria-hidden="true"></i>' + TYPES[t].label + '</li>'; }).join('') + '</ul>' + ui.calcButton('cal') + '</div>' +
      ui.calcPanel('cal', calc) +
      body;
    outlet.appendChild(root);

    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-action]');
      if (!b) return;
      var a = b.getAttribute('data-action'), id = b.getAttribute('data-id');
      if (a === 'view') { view = id; }
      else if (a === 'prev') cursor = view === 'month' ? new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1) : ui.addDays(cursor, -7);
      else if (a === 'next') cursor = view === 'month' ? new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1) : ui.addDays(cursor, 7);
      else if (a === 'today') { cursor = today; selected = M.dayKey(today); }
      else if (a === 'select') { selected = id; }
      else return;
      SSP.router.refresh();
    });
    // ปุ่มลูกศรในตารางเดือน: เลื่อนวันที่เลือกด้วยคีย์บอร์ด
    root.addEventListener('keydown', function (e) {
      var cell = e.target.closest('.cal-cell');
      if (!cell) return;
      var delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (!delta) return;
      e.preventDefault();
      var d = ui.addDays(new Date(cell.getAttribute('data-id') + 'T00:00:00'), delta);
      selected = M.dayKey(d);
      if (d < from || d >= to) cursor = new Date(d.getFullYear(), d.getMonth(), 1);
      SSP.router.refresh();
      var next = document.querySelector('.cal-cell[data-id="' + selected + '"]');
      if (next) next.focus();
    });
  }

  SSP.router.register('calendar', { title: _t('ปฏิทิน'), render: render });
})();
