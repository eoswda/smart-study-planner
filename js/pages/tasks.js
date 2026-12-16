/* pages/tasks.js — To-do list + Pomodoro
 * Pomodoro คำนวณเวลาที่เหลือจาก timestamp (endAt − Date.now())
 * ไม่ได้นับด้วย setInterval จึงยังถูกต้องแม้สลับแท็บหรือรีเฟรชหน้า
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
  var _t = function (k, v) { return SSP.t(k, v); };   // ข้อความหน้าจอผ่าน i18n

  /* =========================================================
     Pomodoro (state machine)
     ========================================================= */
  var MODES = { focus: _t('โฟกัส'), short: _t('พักสั้น'), long: _t('พักยาว') };
  var listeners = [];
  var ticker = null;

  function durations() { return SSP.data.settings().pomodoro; }
  function durationMs(mode) { return durations()[mode] * 60000; }
  function defaultState() { return { mode: 'focus', status: 'idle', endAt: null, remaining: durationMs('focus'), taskId: null, count: 0 }; }
  function load() { return SSP.Store.get('pomodoro', null) || defaultState(); }
  function save(s) { SSP.Store.set('pomodoro', s); emit(s); }
  function emit(s) { listeners.forEach(function (fn) { fn(s || load()); }); }

  var Pomodoro = {
    MODES: MODES,
    get: load,
    /** เวลาที่เหลือ (ms) — คำนวณจาก timestamp เสมอ */
    remaining: function (s) {
      s = s || load();
      if (s.status === 'running') return Math.max(0, s.endAt - Date.now());
      return s.remaining;
    },
    total: function (s) { return durationMs((s || load()).mode); },
    start: function () {
      var s = load();
      if (s.status === 'running') return;
      s.endAt = Date.now() + s.remaining;
      s.status = 'running';
      if (s.mode === 'focus' && !s.startedAt) s.startedAt = new Date().toISOString();
      save(s);
    },
    pause: function () {
      var s = load();
      if (s.status !== 'running') return;
      s.remaining = Math.max(0, s.endAt - Date.now());
      s.status = 'paused';
      s.endAt = null;
      save(s);
    },
    reset: function () {
      var s = load();
      s.status = 'idle'; s.endAt = null; s.remaining = durationMs(s.mode); s.startedAt = null;
      save(s);
    },
    setMode: function (mode) {
      var s = load();
      s.mode = mode; s.status = 'idle'; s.endAt = null; s.remaining = durationMs(mode); s.startedAt = null;
      save(s);
    },
    setTask: function (taskId) { var s = load(); s.taskId = taskId || null; save(s); },
    /** ข้ามไปช่วงถัดไปโดยไม่บันทึกสถิติ */
    skip: function () { var s = load(); Pomodoro._advance(s, false); },
    /** เมื่อตั้งค่าเวลาใหม่ ถ้ายังไม่เริ่มให้ใช้ค่าใหม่ทันที */
    syncDurations: function () { var s = load(); if (s.status === 'idle') { s.remaining = durationMs(s.mode); save(s); } },

    _advance: function (s, completed) {
      var d = durations();
      var finishedMode = s.mode;
      if (completed && finishedMode === 'focus') {
        var task = s.taskId ? SSP.data.list('tasks').filter(function (t) { return t.id === s.taskId; })[0] : null;
        var end = new Date(s.endAt || Date.now());
        var sessions = SSP.data.list('sessions');
        sessions.push({
          id: SSP.Store.uid('pom'),
          start: new Date(end.getTime() - d.focus * 60000).toISOString(),
          end: end.toISOString(),
          minutes: d.focus,
          taskId: task ? task.id : null,
          subjectId: task ? task.subjectId : null
        });
        SSP.data.save('sessions', sessions);
      }
      var next;
      if (finishedMode === 'focus') {
        s.count = (s.count || 0) + (completed ? 1 : 0);
        next = completed && s.count % d.longEvery === 0 ? 'long' : 'short';
      } else next = 'focus';
      s.mode = next; s.status = 'idle'; s.endAt = null; s.remaining = durationMs(next); s.startedAt = null;
      save(s);
      if (completed) {
        var msg = _t('จบรอบ') + MODES[finishedMode] + _t('แล้ว') + (finishedMode === 'focus' ? (' ' + _t('บันทึกลงสถิติ ')) + d.focus + (' ' + _t('นาที')) : '') + (' — ' + _t('ต่อไป: ')) + MODES[next] + ' ' + d[next] + (' ' + _t('นาที'));
        SSP.ui.announce(msg);   // ประกาศผ่าน aria-live เฉพาะตอนจบรอบ
        SSP.ui.toast(msg, 'success');
      }
    },

    /** ตัวตรวจทั่วแอป: ถ้าเวลาหมดให้จบรอบ (ทำงานแม้อยู่หน้าอื่น) */
    tick: function () {
      var s = load();
      if (s.status === 'running' && s.endAt - Date.now() <= 0) Pomodoro._advance(s, true);
      else emit(s);
    },
    startTicker: function () {
      if (ticker) return;
      Pomodoro.tick();
      ticker = setInterval(Pomodoro.tick, 250);
      document.addEventListener('visibilitychange', Pomodoro.tick);
    },
    stopTicker: function () {
      clearInterval(ticker); ticker = null;
      document.removeEventListener('visibilitychange', Pomodoro.tick);
    },
    subscribe: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (x) { return x !== fn; }); }; }
  };
  SSP.pomodoro = Pomodoro;

  function mmss(ms) {
    var sec = Math.ceil(ms / 1000);
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }

  function openDurations() {
    var ui = SSP.ui, data = SSP.data;
    var s = data.settings();
    var m = ui.modal({
      title: _t('ตั้งค่าเวลา Pomodoro'),
      body: '<form class="form-grid" novalidate>' +
        num('focus', _t('โฟกัส (นาที)'), s.pomodoro.focus) + num('short', _t('พักสั้น (นาที)'), s.pomodoro.short) +
        num('long', _t('พักยาว (นาที)'), s.pomodoro.long) + num('longEvery', _t('พักยาวทุกกี่รอบ'), s.pomodoro.longEvery) +
        ('<div class="form-actions full"><button type="button" class="btn" data-close>' + _t('ยกเลิก') + '</button><button type="submit" class="btn btn-primary">' + _t('บันทึก') + '</button></div></form>')
    });
    function num(name, label, v) {
      return '<div class="field"><label for="pd-' + name + '">' + label + '</label><input class="input" id="pd-' + name + '" name="' + name + '" type="number" min="1" max="120" step="1" value="' + v + '" inputmode="numeric"></div>';
    }
    var form = m.el.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = ui.formData(form), errors = {};
      ['focus', 'short', 'long', 'longEvery'].forEach(function (k) {
        var n = Number(v[k]);
        if (!Number.isInteger(n) || n < 1 || n > 120) errors[k] = _t('ใส่จำนวนเต็ม 1–120');
      });
      if (!ui.showErrors(form, errors)) return;
      s.pomodoro = { focus: +v.focus, short: +v.short, long: +v.long, longEvery: +v.longEvery };
      data.saveSettings(s);
      Pomodoro.syncDurations();
      m.close();
      ui.toast(_t('บันทึกเวลา Pomodoro แล้ว'), 'success');
      SSP.router.refresh();
    });
  }

  /* =========================================================
     To-do
     ========================================================= */
  var PRIORITY = { high: { label: _t('สำคัญมาก'), cls: 'badge-danger', rank: 0 }, medium: { label: _t('ปานกลาง'), cls: 'badge-warning', rank: 1 }, low: { label: _t('ทั่วไป'), cls: '', rank: 2 } };
  var filter = 'open';

  function openTaskForm(task) {
    var ui = SSP.ui, data = SSP.data;
    var isEdit = !!task;
    var m = ui.modal({
      title: isEdit ? _t('แก้ไขงาน') : _t('เพิ่มงาน'),
      body: '<form class="form-grid" novalidate>' +
        ('<div class="field full"><label for="tk-title">' + _t('ชื่องาน') + '</label><input class="input" id="tk-title" name="title" maxlength="120" value="') + ui.esc(task ? task.title : '') + ('" placeholder="' + _t('เช่น ทำแบบฝึกหัดบทที่ 2') + '" autofocus></div>') +
        ('<div class="field full"><label for="tk-sub">' + _t('วิชา') + '</label><select class="select" id="tk-sub" name="subjectId">') + data.subjectOptions(task ? task.subjectId : '', true) + '</select></div>' +
        ('<div class="field"><label for="tk-due">' + _t('วันครบกำหนด') + '</label><input class="input" id="tk-due" name="due" type="date" value="') + (task ? task.due : ui.toDateInput(new Date())) + '"></div>' +
        ('<div class="field"><label for="tk-pri">' + _t('ความสำคัญ') + '</label><select class="select" id="tk-pri" name="priority">') +
          ['high', 'medium', 'low'].map(function (p) { return '<option value="' + p + '"' + ((task ? task.priority : 'medium') === p ? ' selected' : '') + '>' + PRIORITY[p].label + '</option>'; }).join('') +
        '</select></div>' +
        ('<div class="form-actions full"><button type="button" class="btn" data-close>' + _t('ยกเลิก') + '</button><button type="submit" class="btn btn-primary">') + (isEdit ? _t('บันทึก') : _t('เพิ่มงาน')) + '</button></div></form>'
    });
    var form = m.el.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = ui.formData(form), errors = {};
      if (!v.title.trim()) errors.title = _t('กรุณากรอกชื่องาน');
      if (!v.due) errors.due = _t('กรุณาเลือกวันครบกำหนด');
      if (!ui.showErrors(form, errors)) return;
      var list = data.list('tasks');
      var fields = { title: v.title.trim(), subjectId: v.subjectId || null, due: v.due, priority: v.priority };
      if (isEdit) list = list.map(function (t) { return t.id === task.id ? Object.assign({}, t, fields) : t; });
      else list.push(Object.assign({ id: SSP.Store.uid('task'), done: false, doneAt: null, createdAt: new Date().toISOString() }, fields));
      data.save('tasks', list);
      m.close();
      ui.toast(isEdit ? _t('แก้ไขงานแล้ว') : _t('เพิ่มงานแล้ว'), 'success');
      SSP.router.refresh();
    });
  }

  var unsubscribe = null;

  function render(outlet) {
    var ui = SSP.ui, data = SSP.data, M = SSP.math, esc = ui.esc, icon = ui.icon;
    var todayKey = M.dayKey(new Date());
    var all = data.list('tasks');
    var tasks = all.filter(function (t) { return filter === 'all' ? true : filter === 'done' ? t.done : !t.done; })
      .sort(function (a, b) {
        if (a.done !== b.done) return a.done ? 1 : -1;
        if (a.due !== b.due) return a.due < b.due ? -1 : 1;
        return PRIORITY[a.priority].rank - PRIORITY[b.priority].rank;
      });
    var p = Pomodoro.get();
    var d = durations();
    var openTasks = all.filter(function (t) { return !t.done; });
    var sessions = data.list('sessions');
    var todayCount = sessions.filter(function (s) { return M.dayKey(s.start) === todayKey; }).length;
    var R = 88, C = 2 * Math.PI * R;

    var root = document.createElement('div');
    var listHtml;
    if (tasks.length) {
      listHtml = '<ul class="list">' + tasks.map(function (t) {
        var overdue = !t.done && t.due < todayKey;
        var pomos = sessions.filter(function (s) { return s.taskId === t.id; }).length;
        return '<li class="list-item' + (t.done ? ' is-done' : '') + '">' +
          '<label class="check"><input type="checkbox" data-action="toggle" data-id="' + esc(t.id) + '"' + (t.done ? ' checked' : '') + (' aria-label="' + _t('ทำเสร็จ: ')) + esc(t.title) + '"><span class="check-box">' + icon('check') + '</span></label>' +
          '<div class="list-main"><p class="list-title truncate" title="' + esc(t.title) + '">' + esc(t.title) + '</p>' +
          '<p class="list-meta"><span>' + esc(data.subjectName(t.subjectId)) + '</span><span' + (overdue ? ' class="text-danger"' : '') + ('>' + _t('ครบกำหนด ')) + ui.fmtDate(t.due) + (overdue ? (' (' + _t('เลยกำหนด)')) : '') + '</span>' +
          '<span class="badge ' + PRIORITY[t.priority].cls + '">' + PRIORITY[t.priority].label + '</span>' +
          (pomos ? '<span class="badge badge-outline">' + icon('clock') + pomos + (' ' + _t('รอบ') + '</span>') : '') + '</p></div>' +
          '<div class="list-actions"><button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="edit" data-id="' + esc(t.id) + ('" aria-label="' + _t('แก้ไขงาน ')) + esc(t.title) + '">' + icon('edit') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="delete" data-id="' + esc(t.id) + ('" aria-label="' + _t('ลบงาน ')) + esc(t.title) + '">' + icon('trash') + '</button></div></li>';
      }).join('') + '</ul>';
    } else if (!all.length) {
      listHtml = ui.empty({ icon: 'tasks', title: _t('ยังไม่มีงาน — เพิ่มงานแรก'), text: _t('ใส่วิชา วันครบกำหนด และความสำคัญ แล้วผูกกับรอบโฟกัสได้'), action: 'add', label: _t('เพิ่มงาน') });
    } else {
      listHtml = ui.empty({ icon: 'check', title: filter === 'done' ? _t('ยังไม่มีงานที่ทำเสร็จ') : _t('ไม่มีงานค้าง เก่งมาก'), text: filter === 'done' ? _t('ติ๊กงานที่ทำเสร็จแล้ว งานจะย้ายมาอยู่ที่นี่') : _t('เพิ่มงานใหม่ หรือดูงานทั้งหมด') });
    }

    root.innerHTML =
      ('<header class="page-head"><div><p class="page-eyebrow">To-do + Pomodoro</p><h1 class="page-title">' + _t('งาน & โฟกัส') + '</h1>') +
        ('<p class="page-desc">' + _t('จดงานที่ต้องทำ แล้วเริ่มรอบโฟกัสกับงานนั้น ทุกรอบที่เสร็จจะถูกบันทึกลงสถิติ') + '</p></div>') +
        '<button type="button" class="btn btn-primary" data-action="add">' + icon('plus') + (_t('เพิ่มงาน') + '</button></header>') +
      '<div class="tasks-layout">' +
        '<section class="card pomo-card" aria-labelledby="pomo-h">' +
          '<div class="card-head"><h2 class="card-title" id="pomo-h">' + icon('clock') + 'Pomodoro</h2>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="durations">' + icon('settings') + (_t('ตั้งค่าเวลา') + '</button></div>') +
          ('<div class="segmented pomo-modes" role="group" aria-label="' + _t('โหมดตัวจับเวลา') + '">') +
            ['focus', 'short', 'long'].map(function (m) { return '<button type="button" data-action="mode" data-id="' + m + '" aria-pressed="' + (p.mode === m) + '">' + MODES[m] + ' ' + d[m] + '</button>'; }).join('') +
          '</div>' +
          '<div class="pomo-ring">' +
            '<svg viewBox="0 0 200 200" aria-hidden="true"><circle class="ring-track" cx="100" cy="100" r="' + R + '"/>' +
            '<circle class="ring-progress" cx="100" cy="100" r="' + R + '" stroke-dasharray="' + C.toFixed(2) + '" stroke-dashoffset="' + C.toFixed(2) + '"/></svg>' +
            ('<div class="pomo-center"><p class="display-num" role="timer" aria-label="' + _t('เวลาที่เหลือ') + '" data-pomo-time>--:--</p><p class="muted" data-pomo-mode></p></div>') +
          '</div>' +
          ('<div class="field"><label for="pomo-task">' + _t('ผูกรอบโฟกัสกับงาน') + '</label><select class="select" id="pomo-task">') +
            ('<option value="">— ' + _t('ไม่ผูกกับงาน —') + '</option>') + openTasks.map(function (t) { return '<option value="' + esc(t.id) + '"' + (p.taskId === t.id ? ' selected' : '') + '>' + esc(t.title.length > 50 ? t.title.slice(0, 48) + '…' : t.title) + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="pomo-controls">' +
            ('<button type="button" class="btn btn-icon" data-action="reset" aria-label="' + _t('เริ่มรอบนี้ใหม่') + '">') + icon('reset') + '</button>' +
            '<button type="button" class="btn btn-primary pomo-main" data-action="startpause" id="pomo-main"></button>' +
            ('<button type="button" class="btn btn-icon" data-action="skip" aria-label="' + _t('ข้ามไปช่วงถัดไป') + '">') + icon('skip') + '</button>' +
          '</div>' +
          ('<p class="field-hint" style="text-align:center">' + _t('วันนี้โฟกัสไปแล้ว ')) + todayCount + (' ' + _t('รอบ · พักยาวทุก ')) + d.longEvery + (' ' + _t('รอบ') + '</p>') +
        '</section>' +
        '<section class="card" aria-labelledby="todo-h">' +
          '<div class="card-head"><h2 class="card-title" id="todo-h">' + icon('tasks') + (_t('รายการงาน') + '</h2>') +
            ('<div class="segmented" role="group" aria-label="' + _t('กรองงาน') + '">') +
              [['open', _t('ค้าง')], ['done', _t('เสร็จแล้ว')], ['all', _t('ทั้งหมด')]].map(function (f) { return '<button type="button" data-action="filter" data-id="' + f[0] + '" aria-pressed="' + (filter === f[0]) + '">' + f[1] + '</button>'; }).join('') +
            '</div></div>' + listHtml +
        '</section>' +
      '</div>';
    outlet.appendChild(root);

    var timeEl = root.querySelector('[data-pomo-time]');
    var modeEl = root.querySelector('[data-pomo-mode]');
    var ring = root.querySelector('.ring-progress');
    var mainBtn = root.querySelector('#pomo-main');
    var lastStatus = null;
    function paint(s) {
      var rem = Pomodoro.remaining(s), total = Pomodoro.total(s);
      timeEl.textContent = mmss(rem);
      modeEl.textContent = MODES[s.mode] + (s.status === 'paused' ? (' · ' + _t('หยุดชั่วคราว')) : s.status === 'running' ? (' · ' + _t('กำลังจับเวลา')) : '');
      ring.style.strokeDashoffset = (C * (rem / total)).toFixed(2);
      ring.classList.toggle('is-break', s.mode !== 'focus');
      if (lastStatus !== s.status) {
        lastStatus = s.status;
        mainBtn.innerHTML = s.status === 'running' ? icon('pause') + _t('หยุดชั่วคราว') : icon('play') + (s.status === 'paused' ? _t('ทำต่อ') : _t('เริ่ม') + MODES[s.mode]);
      }
      if (root.querySelector('[data-action="mode"][aria-pressed="true"]') && root.querySelector('[data-action="mode"][aria-pressed="true"]').getAttribute('data-id') !== s.mode) {
        root.querySelectorAll('[data-action="mode"]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-id') === s.mode)); });
        lastStatus = null;
      }
    }
    paint(p);
    unsubscribe = Pomodoro.subscribe(paint);

    root.querySelector('#pomo-task').addEventListener('change', function (e) { Pomodoro.setTask(e.target.value); });

    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-action]');
      if (!b || b.tagName === 'INPUT') return;
      var a = b.getAttribute('data-action'), id = b.getAttribute('data-id');
      if (a === 'add') openTaskForm(null);
      else if (a === 'edit') openTaskForm(data.list('tasks').filter(function (t) { return t.id === id; })[0]);
      else if (a === 'delete') {
        var t = data.list('tasks').filter(function (x) { return x.id === id; })[0];
        ui.confirm(_t('ลบงานนี้?'), '"' + t.title + ('" ' + _t('จะถูกลบถาวร'))).then(function (ok) {
          if (!ok) return;
          data.save('tasks', data.list('tasks').filter(function (x) { return x.id !== id; }));
          if (Pomodoro.get().taskId === id) Pomodoro.setTask(null);
          ui.toast(_t('ลบงานแล้ว'));
          SSP.router.refresh();
        });
      }
      else if (a === 'filter') { filter = id; SSP.router.refresh(); }
      else if (a === 'mode') { Pomodoro.setMode(id); }
      else if (a === 'startpause') { var s = Pomodoro.get(); if (s.status === 'running') Pomodoro.pause(); else Pomodoro.start(); }
      else if (a === 'reset') Pomodoro.reset();
      else if (a === 'skip') Pomodoro.skip();
      else if (a === 'durations') openDurations();
    });
    root.addEventListener('change', function (e) {
      var c = e.target.closest('[data-action="toggle"]');
      if (!c) return;
      var id = c.getAttribute('data-id');
      data.save('tasks', data.list('tasks').map(function (t) { return t.id === id ? Object.assign({}, t, { done: c.checked, doneAt: c.checked ? new Date().toISOString() : null }) : t; }));
      if (c.checked) ui.toast(_t('ทำงานเสร็จแล้ว'), 'success');
      setTimeout(function () { SSP.router.refresh(); }, 250);
    });
  }

  SSP.tasks = { openForm: openTaskForm, PRIORITY: PRIORITY };

  SSP.router.register('tasks', {
    title: _t('งาน & โฟกัส'),
    render: render,
    destroy: function () { if (unsubscribe) unsubscribe(); unsubscribe = null; }
  });
})();
