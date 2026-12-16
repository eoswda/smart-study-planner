/* app.js — ตัวช่วย UI, ข้อมูลกลางของแอป, โครงหน้า (shell), หน้า login และการเริ่มต้นแอป
 * โหลดเป็นไฟล์สุดท้าย (หลัง js/pages/*.js)
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
  var Store = SSP.Store;
  var M = SSP.math;

  /* =========================================================
     ไอคอน (inline SVG, stroke = currentColor)
     ========================================================= */
  var ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>',
    tasks: '<path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>',
    plan: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 10h18M9 4v17"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
    stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    cards: '<rect x="2" y="7" width="15" height="13" rx="2"/><path d="M7 4h13a2 2 0 0 1 2 2v11"/>',
    files: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
    close: '<path d="M18 6L6 18M6 6l12 12"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    pause: '<path d="M7 4h4v16H7zM13 4h4v16h-4z"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    skip: '<path d="M5 4l10 8-10 8zM19 5v14"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    flame: '<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-9-1 2-2 3-4 3 0-2-1-4-2-6-2 3-4 6-4 12 0 4 3 7 7 7z"/>',
    brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    upload: '<path d="M12 16V4M6 10l6-6 6 6"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    chevronL: '<path d="M15 18l-6-6 6-6"/>',
    chevronR: '<path d="M9 18l6-6-6-6"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    calc: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h2M14 11h2M8 15h2M14 15h2M8 19h2M14 19h2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    move: '<path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    logo: '<path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"/>'
  };
  function icon(name, label) {
    var a = label ? ' role="img" aria-label="' + esc(label) + '"' : ' aria-hidden="true" focusable="false"';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"' + a + '>' + (ICONS[name] || '') + '</svg>';
  }

  /* =========================================================
     ตัวช่วยทั่วไป
     ========================================================= */
  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fmtNum(n, d) { return Number(n).toLocaleString('th-TH', { minimumFractionDigits: d || 0, maximumFractionDigits: d === undefined ? 2 : d }); }
  function fmtDate(d, opts) { return new Date(d).toLocaleDateString('th-TH', opts || { day: 'numeric', month: 'short', year: '2-digit' }); }
  function fmtDateLong(d) { return new Date(d).toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
  function fmtTime(d) { return new Date(d).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }); }
  function fmtMinutes(min) {
    min = Math.round(min);
    var h = Math.floor(min / 60), m = min % 60;
    if (!h) return m + ' นาที';
    return h + ' ชม.' + (m ? ' ' + m + ' นาที' : '');
  }
  function toDateInput(d) { return M.dayKey(d); }
  function toTimeInput(d) { var x = new Date(d); return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); }
  function startOfDay(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  /** วันจันทร์ของสัปดาห์ */
  function startOfWeek(d) { var x = startOfDay(d); var wd = (x.getDay() + 6) % 7; return addDays(x, -wd); }
  var DAY_NAMES = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
  var DAY_SHORT = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'];

  function formData(form) {
    var o = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') o[el.name] = el.checked;
      else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
      else o[el.name] = el.value;
    });
    return o;
  }

  /** แสดง error ใต้ช่องกรอก  errors = { ชื่อช่อง: ข้อความ } */
  function showErrors(form, errors) {
    form.querySelectorAll('.field-error').forEach(function (e) { e.remove(); });
    form.querySelectorAll('[aria-invalid]').forEach(function (e) { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); });
    var first = null;
    Object.keys(errors).forEach(function (name) {
      var input = form.elements[name];
      if (!input) return;
      var id = 'err-' + name + '-' + Math.random().toString(36).slice(2, 6);
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', id);
      var p = document.createElement('p');
      p.className = 'field-error'; p.id = id;
      p.innerHTML = icon('alert') + '<span>' + esc(errors[name]) + '</span>';
      input.insertAdjacentElement('afterend', p);
      if (!first) first = input;
    });
    if (first) first.focus();
    return !first;
  }

  /* ---------------- toast + aria-live ---------------- */
  function toast(msg, type) {
    var region = document.getElementById('toast-region');
    if (!region) return;
    var t = document.createElement('div');
    t.className = 'toast' + (type ? ' is-' + type : '');
    t.textContent = msg;
    region.appendChild(t);
    setTimeout(function () { t.remove(); }, 3800);
  }
  /** ประกาศให้โปรแกรมอ่านหน้าจอ (ใช้ตอนจบรอบ Pomodoro เท่านั้น ไม่ประกาศทุกวินาที) */
  function announce(msg) {
    var live = document.getElementById('live-assertive');
    if (!live) return;
    live.textContent = '';
    setTimeout(function () { live.textContent = msg; }, 50);
  }

  /* ---------------- modal (ดัก focus, Esc ปิด, คืน focus) ---------------- */
  var openModals = [];
  function focusables(root) {
    return Array.prototype.filter.call(
      root.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      function (el) { return el.offsetParent !== null || el === document.activeElement; }
    );
  }
  /** selector สำหรับหา element เดิมอีกครั้ง หลังหน้าถูกวาดใหม่ */
  function selectorFor(el) {
    if (!el || el === document.body) return null;
    if (el.id) return '#' + CSS.escape(el.id);
    var a = el.getAttribute && el.getAttribute('data-action');
    if (a) return '[data-action="' + a + '"]' + (el.getAttribute('data-id') ? '[data-id="' + el.getAttribute('data-id') + '"]' : '');
    return null;
  }
  function modal(opts) {
    var opener = document.activeElement;
    var openerSel = selectorFor(opener);
    var id = 'm' + Math.random().toString(36).slice(2, 8);
    var back = document.createElement('div');
    back.className = 'modal-backdrop';
    back.innerHTML =
      '<div class="modal' + (opts.wide ? ' modal-wide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="' + id + '-t">' +
        '<div class="modal-head"><div style="min-width:0"><h2 class="modal-title wrap" id="' + id + '-t">' + esc(opts.title) + '</h2>' +
        (opts.subtitle ? '<p class="card-sub">' + opts.subtitle + '</p>' : '') + '</div>' +
        '<button type="button" class="btn btn-ghost btn-icon" data-close aria-label="ปิดหน้าต่าง">' + icon('close') + '</button></div>' +
        '<div class="modal-body">' + (opts.body || '') + '</div></div>';
    document.body.appendChild(back);
    var shell = document.getElementById('app');
    if (shell) shell.setAttribute('inert', '');
    var dialog = back.querySelector('.modal');

    var api = {
      el: dialog,
      body: dialog.querySelector('.modal-body'),
      close: function (result) {
        if (api.closed) return;
        api.closed = true;
        document.removeEventListener('keydown', onKey, true);
        back.remove();
        openModals.splice(openModals.indexOf(api), 1);
        if (!openModals.length && shell) shell.removeAttribute('inert');
        // คืน focus ให้ปุ่มที่เปิด (ถ้าหน้าถูกวาดใหม่ ให้หาปุ่มเดิมจาก selector)
        if (opener && !document.contains(opener) && openerSel) opener = document.querySelector(openerSel);
        if (!opener || opener === document.body || !document.contains(opener)) opener = document.getElementById('outlet');
        if (opener && opener.focus) opener.focus();
        if (opts.onClose) opts.onClose(result);
      }
    };
    function onKey(e) {
      if (openModals[openModals.length - 1] !== api) return;
      if (e.key === 'Escape') { e.preventDefault(); api.close(); return; }
      if (e.key === 'Tab') {
        var f = focusables(dialog);
        if (!f.length) { e.preventDefault(); return; }
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey, true);
    back.addEventListener('mousedown', function (e) { if (e.target === back) api.close(); });
    dialog.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) api.close(); });
    openModals.push(api);
    if (opts.onOpen) opts.onOpen(api);
    var auto = dialog.querySelector('[autofocus]') || focusables(dialog.querySelector('.modal-body'))[0] || dialog.querySelector('[data-close]');
    if (auto) auto.focus();
    return api;
  }

  function confirmDialog(title, text, okLabel) {
    return new Promise(function (resolve) {
      var done = false;
      var m = modal({
        title: title,
        body: '<p class="muted wrap">' + esc(text) + '</p><div class="form-actions">' +
          '<button type="button" class="btn" data-close>ยกเลิก</button>' +
          '<button type="button" class="btn btn-danger" data-ok>' + esc(okLabel || 'ลบ') + '</button></div>',
        onClose: function () { if (!done) resolve(false); }
      });
      m.el.querySelector('[data-ok]').addEventListener('click', function () { done = true; m.close(); resolve(true); });
    });
  }

  /* ---------------- empty state ---------------- */
  function empty(o) {
    return '<div class="empty"><div class="empty-icon">' + icon(o.icon || 'plus') + '</div>' +
      '<p class="empty-title">' + esc(o.title) + '</p>' +
      (o.text ? '<p class="empty-text">' + esc(o.text) + '</p>' : '') +
      (o.action ? '<button type="button" class="btn btn-primary btn-sm" data-action="' + o.action + '">' + icon('plus') + esc(o.label) + '</button>' : '') +
      '</div>';
  }

  /* ---------------- ป้าย AI ---------------- */
  function aiBadge() { return '<span class="badge badge-ai">' + icon('sparkle') + esc(SSP.AI.LABEL) + '</span>'; }

  function skeleton(lines) {
    var s = '<div class="skeleton" aria-hidden="true">';
    for (var i = 0; i < (lines || 4); i++) s += '<span></span>';
    return s + '</div>';
  }

  /* ---------------- ปุ่ม "ดูการคำนวณ" ---------------- */
  var openCalc = {};
  function calcButton(id) {
    return '<button type="button" class="btn btn-ghost btn-sm" data-calc="' + id + '" aria-expanded="' + (openCalc[id] ? 'true' : 'false') + '" aria-controls="calc-' + id + '">' + icon('calc') + 'ดูการคำนวณ</button>';
  }
  function calcPanel(id, html) {
    return '<div class="calc-panel" id="calc-' + id + '" role="region" aria-label="การคำนวณ"' + (openCalc[id] ? '' : ' hidden') + '>' + html + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-calc]');
    if (!b) return;
    var id = b.getAttribute('data-calc');
    var panel = document.getElementById('calc-' + id);
    if (!panel) return;
    openCalc[id] = panel.hidden;
    panel.hidden = !panel.hidden;
    b.setAttribute('aria-expanded', String(!panel.hidden));
  });

  /** สร้าง loading state ให้ปุ่ม คืนฟังก์ชันสำหรับยกเลิก */
  function setLoading(btn, on) {
    if (!btn) return;
    btn.classList.toggle('is-loading', !!on);
    btn.setAttribute('aria-busy', on ? 'true' : 'false');
    btn.disabled = !!on;
  }
  function flashError(btn) {
    if (!btn) return;
    btn.classList.remove('is-error'); void btn.offsetWidth; btn.classList.add('is-error');
    setTimeout(function () { btn.classList.remove('is-error'); }, 1200);
  }

  SSP.ui = {
    icon: icon, esc: esc, fmtNum: fmtNum, fmtDate: fmtDate, fmtDateLong: fmtDateLong, fmtTime: fmtTime, fmtMinutes: fmtMinutes,
    toDateInput: toDateInput, toTimeInput: toTimeInput, startOfDay: startOfDay, addDays: addDays, startOfWeek: startOfWeek,
    DAY_NAMES: DAY_NAMES, DAY_SHORT: DAY_SHORT,
    formData: formData, showErrors: showErrors, toast: toast, announce: announce, modal: modal, confirm: confirmDialog,
    empty: empty, aiBadge: aiBadge, skeleton: skeleton, calcButton: calcButton, calcPanel: calcPanel,
    setLoading: setLoading, flashError: flashError
  };

  /* =========================================================
     ข้อมูลกลาง
     ========================================================= */
  SSP.defaults = {
    settings: function () {
      return {
        weights: { exam: M.DEFAULT_WEIGHTS.exam, difficulty: M.DEFAULT_WEIGHTS.difficulty, credit: M.DEFAULT_WEIGHTS.credit },
        rStar: M.DEFAULT_R_STAR,
        pomodoro: { focus: 25, short: 5, long: 15, longEvery: 4 },
        dailyMinutes: 180,
        planStart: '18:00'
      };
    }
  };

  var data = {
    list: function (name) { return Store.get(name, []); },
    save: function (name, arr) { return Store.set(name, arr); },
    settings: function () {
      var d = SSP.defaults.settings();
      var s = Store.get('settings', d);
      s.weights = Object.assign({}, d.weights, s.weights);
      s.pomodoro = Object.assign({}, d.pomodoro, s.pomodoro);
      if (!(s.rStar > 0 && s.rStar < 1)) s.rStar = d.rStar;
      if (!s.dailyMinutes) s.dailyMinutes = d.dailyMinutes;
      if (!s.planStart) s.planStart = d.planStart;
      return s;
    },
    saveSettings: function (s) { Store.set('settings', s); },
    subject: function (id) { return data.list('subjects').filter(function (s) { return s.id === id; })[0] || null; },
    subjectName: function (id) { var s = data.subject(id); return s ? s.name : 'ไม่ระบุวิชา'; },
    /** การสอบที่ยังไม่ถึงของวิชา (ใกล้ที่สุด) เทียบกับเวลา ref */
    nextExamFor: function (subjectId, ref) {
      var t = ref ? new Date(ref).getTime() : Date.now();
      return data.list('exams').filter(function (e) { return e.subjectId === subjectId && new Date(e.at).getTime() >= t; })
        .sort(function (a, b) { return new Date(a.at) - new Date(b.at); })[0] || null;
    },
    upcomingExams: function () {
      var now = Date.now();
      return data.list('exams').filter(function (e) { return new Date(e.at).getTime() >= now; })
        .sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
    },
    subjectOptions: function (selected, allowNone) {
      var subs = data.list('subjects');
      var html = allowNone ? '<option value="">— ไม่ระบุวิชา —</option>' : '';
      subs.forEach(function (s) { html += '<option value="' + esc(s.id) + '"' + (s.id === selected ? ' selected' : '') + '>' + esc(s.name) + '</option>'; });
      return html;
    }
  };
  SSP.data = data;

  /* ---------------- ตัวจัดแผน (ใช้สูตร 1: x̄_w) ---------------- */
  SSP.planner = {
    /**
     * คำนวณคะแนนความสำคัญของทุกวิชา ณ วันที่ refDate
     * ไม่นับวิชาที่สอบไปแล้ว (มีการสอบในอดีตแต่ไม่มีการสอบที่ยังไม่ถึง)
     */
    scores: function (refDate) {
      var s = data.settings();
      var ref = refDate ? new Date(refDate) : new Date();
      var exams = data.list('exams');
      return data.list('subjects').map(function (sub) {
        var ex = data.nextExamFor(sub.id, ref);
        var hadExam = exams.some(function (e) { return e.subjectId === sub.id; });
        var daysLeft = ex ? M.daysUntil(ex.at, ref) : Infinity;
        var r = M.priorityScore(sub, daysLeft, s.weights);
        return { subject: sub, exam: ex, daysLeft: daysLeft, x: r.x, w: r.w, score: r.score, finished: hadExam && !ex };
      }).filter(function (r) { return !r.finished; })
        .sort(function (a, b) { return b.score - a.score; });
    },

    /**
     * จัดแผน 7 วัน (จันทร์–อาทิตย์ ของสัปดาห์นี้) แบ่งนาทีต่อวันตามสัดส่วน x̄_w ของวันนั้น
     * @returns {{id,day,start,minutes,subjectId}[]}
     */
    autoPlan: function (dailyMinutes) {
      var s = data.settings();
      var monday = startOfWeek(new Date());
      var slots = [];
      for (var day = 0; day < 7; day++) {
        var date = addDays(monday, day);
        var scores = SSP.planner.scores(date);
        var alloc = M.allocateByScore(scores.map(function (r) { return { id: r.subject.id, score: r.score }; }), dailyMinutes, 5);
        var parts = (s.planStart || '18:00').split(':');
        var cursor = (+parts[0]) * 60 + (+parts[1] || 0);
        scores.forEach(function (r) {
          var mins = alloc[r.subject.id];
          if (!mins) return;
          slots.push({ id: Store.uid('slot'), day: day, start: String(Math.floor(cursor / 60) % 24).padStart(2, '0') + ':' + String(cursor % 60).padStart(2, '0'), minutes: mins, subjectId: r.subject.id });
          cursor += mins;
        });
      }
      return slots;
    }
  };

  /* ---------------- ความจำ (ใช้สูตร 2 และ 3) ---------------- */
  SSP.memory = {
    /** สถานะความจำของหัวข้อหรือการ์ด ณ ตอนนี้ */
    state: function (item, now) {
      var rStar = data.settings().rStar;
      if (!item.lastReview) return { learned: false, R: null, t: null, interval: null, due: null, isDue: false, rStar: rStar };
      var t = M.daysBetween(item.lastReview, now || new Date());
      var R = M.retention(t, item.S);
      var interval = M.nextReviewDays(item.S, rStar);
      var due = M.nextReviewDate(item.lastReview, item.S, rStar);
      return { learned: true, R: R, t: t, interval: interval, due: due, isDue: due.getTime() <= (now ? new Date(now).getTime() : Date.now()), rStar: rStar };
    },
    /** ปรับ S หลังทบทวน คืนค่า item ใหม่ */
    apply: function (item, rating, extra) {
      var before = item.lastReview ? item.S : M.INITIAL_S;
      var S = M.updateStrength(before, rating);
      var nowIso = new Date().toISOString();
      var h = (item.history || []).concat([Object.assign({ at: nowIso, rating: rating, Sbefore: before, S: S }, extra || {})]);
      return Object.assign({}, item, { S: S, lastReview: nowIso, history: h.slice(-30) });
    },
    ratingLabel: function (r) { return { good: 'จำได้ดี', hard: 'จำได้ยาก', forget: 'ลืม' }[r] || r; }
  };

  /* =========================================================
     โครงหน้าแอป
     ========================================================= */
  var NAV = [
    { route: 'dashboard', label: 'แดชบอร์ด', icon: 'dashboard', mobile: true },
    { route: 'tasks', label: 'งาน & โฟกัส', short: 'งาน', icon: 'tasks', mobile: true },
    { route: 'plan', label: 'แผนการเรียน', short: 'แผน', icon: 'plan', mobile: true },
    { route: 'calendar', label: 'ปฏิทิน', icon: 'calendar', mobile: true },
    { route: 'stats', label: 'สถิติ', icon: 'stats' },
    { route: 'flashcards', label: 'หัวข้อ & Flashcard', short: 'Flashcard', icon: 'cards' },
    { route: 'files', label: 'ไฟล์เนื้อหา', short: 'ไฟล์', icon: 'files' },
    { route: 'settings', label: 'ตั้งค่า', icon: 'settings' }
  ];
  var DEMO_TEXT = 'โหมดสาธิต — ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น';
  var CLOUD_TEXT = 'บัญชีออนไลน์ — ข้อมูลซิงก์กับคลาวด์ เข้าจากเครื่องไหนก็ได้';
  var LOCAL_TEXT = 'บัญชีในเครื่อง — ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น';
  /** ป้ายด้านบน: บัญชีตัวอย่าง / บัญชีในเครื่อง / บัญชีออนไลน์ */
  function badgeText() {
    var u = SSP.auth.current || {};
    return u.demo ? DEMO_TEXT : u.cloud ? CLOUD_TEXT : LOCAL_TEXT;
  }

  function initials(name) { return esc(String(name || '?').trim().charAt(0).toUpperCase()); }

  function renderShell() {
    var user = SSP.auth.current;
    var root = document.getElementById('root');
    root.innerHTML =
      '<a class="skip-link" href="#outlet" data-skip>ข้ามไปยังเนื้อหาหลัก</a>' +
      '<div class="app-shell" id="app">' +
        '<aside class="sidebar" aria-label="เมนูหลัก">' +
          '<div class="brand"><span class="brand-mark">' + icon('logo') + '</span><span class="truncate">Smart Study Planner</span></div>' +
          '<nav aria-label="เมนูหลัก"><ul class="nav-list">' + NAV.map(function (n) {
            return '<li><a class="nav-link" href="#/' + n.route + '" data-route="' + n.route + '">' + icon(n.icon) + '<span class="truncate">' + n.label + '</span></a></li>';
          }).join('') + '</ul></nav>' +
          '<div class="sidebar-foot">' +
            '<div class="user-chip"><span class="avatar" aria-hidden="true">' + initials(user.name) + '</span>' +
              '<div style="min-width:0"><p class="truncate" style="font-size:var(--font-size-sm)">' + esc(user.name) + '</p><p class="truncate muted" style="font-size:var(--font-size-xs)">' + esc(user.email) + '</p></div></div>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-logout style="justify-content:flex-start">' + icon('logout') + 'ออกจากระบบ</button>' +
          '</div>' +
        '</aside>' +
        '<main class="main" id="main">' +
          '<div class="topbar"><span class="demo-badge" role="note"><span class="dot" aria-hidden="true"></span><span class="truncate">' + esc(badgeText()) + '</span></span></div>' +
          '<div id="outlet" class="page" tabindex="-1"></div>' +
        '</main>' +
        '<nav class="bottom-nav" aria-label="เมนูหลัก (มือถือ)"><ul>' +
          NAV.filter(function (n) { return n.mobile; }).map(function (n) {
            return '<li><a href="#/' + n.route + '" data-route="' + n.route + '">' + icon(n.icon) + '<span>' + (n.short || n.label) + '</span></a></li>';
          }).join('') +
          '<li><button type="button" data-more aria-haspopup="dialog">' + icon('more') + '<span>เพิ่มเติม</span></button></li>' +
        '</ul></nav>' +
      '</div>';

    root.querySelector('[data-logout]').addEventListener('click', logout);
    root.querySelector('[data-more]').addEventListener('click', function () {
      var m = modal({
        title: 'เมนูเพิ่มเติม',
        body: '<ul class="list">' + NAV.filter(function (n) { return !n.mobile; }).map(function (n) {
          return '<li><a class="nav-link" href="#/' + n.route + '" data-close>' + icon(n.icon) + '<span>' + n.label + '</span></a></li>';
        }).join('') + '<li><button type="button" class="nav-link btn-block" data-logout2 style="border:0;background:none">' + icon('logout') + '<span>ออกจากระบบ</span></button></li></ul>'
      });
      m.el.querySelector('[data-logout2]').addEventListener('click', function () { m.close(); logout(); });
    });
    root.querySelector('[data-skip]').addEventListener('click', function (e) { e.preventDefault(); document.getElementById('outlet').focus(); });
  }

  function logout() {
    if (SSP.pomodoro) SSP.pomodoro.stopTicker();
    SSP.auth.signOut().catch(function (e) { console.error(e); });
    history.replaceState(null, '', location.pathname + location.search);
    renderLogin();
  }

  function onRoute(name) {
    document.querySelectorAll('[data-route]').forEach(function (a) {
      if (a.getAttribute('data-route') === name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    var more = document.querySelector('[data-more]');
    if (more) {
      var isMore = NAV.some(function (n) { return !n.mobile && n.route === name; });
      if (isMore) more.setAttribute('aria-current', 'page'); else more.removeAttribute('aria-current');
    }
    window.scrollTo(0, 0);
  }

  /* =========================================================
     หน้า Login
     - เปิดผ่านเว็บ: บัญชีออนไลน์ (Firebase) อีเมล + รหัสผ่าน
     - เปิดผ่าน file://: โหมดเก็บในเครื่อง ชื่อ + อีเมล
     ========================================================= */
  var loginMode = 'signin';

  function renderLogin() {
    document.title = 'เข้าสู่ระบบ · Smart Study Planner';
    var cloud = SSP.auth.cloudAvailable();
    var signup = loginMode === 'signup';
    var root = document.getElementById('root');
    var form;
    if (cloud) {
      form =
        '<div class="segmented login-tabs" role="group" aria-label="เลือกการทำงาน">' +
          '<button type="button" data-mode="signin" aria-pressed="' + !signup + '">เข้าสู่ระบบ</button>' +
          '<button type="button" data-mode="signup" aria-pressed="' + signup + '">สมัครใช้งาน</button></div>' +
        '<form class="stack login-form" novalidate>' +
          (signup ? '<div class="field"><label for="lg-name">ชื่อ</label><input class="input" id="lg-name" name="name" autocomplete="name" placeholder="เช่น สมหญิง" maxlength="40"></div>' : '') +
          '<div class="field"><label for="lg-email">อีเมล</label><input class="input" id="lg-email" name="email" type="email" autocomplete="email" placeholder="name@school.ac.th"></div>' +
          '<div class="field"><label for="lg-pass">รหัสผ่าน</label><div class="input-wrap"><input class="input" id="lg-pass" name="password" type="password" autocomplete="' + (signup ? 'new-password' : 'current-password') + '" placeholder="' + (signup ? 'อย่างน้อย 6 ตัวอักษร' : '') + '">' +
            '<button type="button" class="btn btn-ghost btn-icon btn-sm input-addon" data-toggle-pass aria-controls="lg-pass" aria-pressed="false" aria-label="แสดงรหัสผ่าน">' + icon('eye') + '</button></div></div>' +
          '<button type="submit" class="btn btn-primary btn-block">' + (signup ? 'สร้างบัญชี' : 'เข้าสู่ระบบ') + '</button>' +
          (signup ? '<p class="field-hint">รหัสผ่านถูกเก็บโดย Firebase Authentication แอปนี้ไม่ได้เก็บรหัสผ่านเอง</p>'
                  : '<button type="button" class="btn btn-ghost btn-sm" data-reset style="align-self:center">ลืมรหัสผ่าน?</button>') +
        '</form>';
    } else {
      form =
        '<form class="stack login-form" novalidate>' +
          '<div class="field"><label for="lg-name">ชื่อ</label><input class="input" id="lg-name" name="name" autocomplete="name" placeholder="เช่น สมหญิง" maxlength="40"></div>' +
          '<div class="field"><label for="lg-email">อีเมล</label><input class="input" id="lg-email" name="email" type="email" autocomplete="email" placeholder="name@school.ac.th"></div>' +
          '<button type="submit" class="btn btn-primary btn-block">เข้าสู่ระบบ / สมัครใช้งาน</button>' +
          '<p class="field-hint">เปิดจากไฟล์ในเครื่อง: ไม่ต้องใช้รหัสผ่าน ข้อมูลเก็บในเบราว์เซอร์นี้ ถ้าอีเมลนี้เคยใช้แล้วจะเข้าบัญชีเดิม</p>' +
        '</form>';
    }
    root.innerHTML =
      '<main class="login" id="main">' +
        '<div class="login-glow" aria-hidden="true"></div>' +
        '<section class="login-card page-enter" aria-labelledby="login-title">' +
          '<span class="brand-mark login-mark">' + icon('logo') + '</span>' +
          '<p class="page-eyebrow">Smart Study Planner</p>' +
          '<h1 class="login-title" id="login-title">อ่านให้ถูกเวลา<br>จำได้นานกว่าเดิม</h1>' +
          '<p class="page-desc login-desc">จัดลำดับวิชาด้วยค่าเฉลี่ยถ่วงน้ำหนัก และวางรอบทบทวนตามเส้นโค้งการลืม</p>' +
          form +
          '<div class="login-or"><span>หรือ</span></div>' +
          '<button type="button" class="btn btn-block" data-demo>' + icon('sparkle') + 'เข้าใช้บัญชีตัวอย่าง</button>' +
          '<p class="field-hint" style="text-align:center">บัญชีตัวอย่างเก็บข้อมูลในเครื่องนี้ และโหลดข้อมูลชุดใหม่ทุกครั้งที่กด</p>' +
          '<p class="demo-badge login-badge" role="note"><span class="dot" aria-hidden="true"></span>' + (cloud ? 'บัญชีออนไลน์ซิงก์ข้อมูลผ่าน Firebase' : LOCAL_TEXT) + '</p>' +
        '</section>' +
      '</main>';

    var formEl = root.querySelector('form');
    root.querySelectorAll('[data-mode]').forEach(function (b) {
      b.addEventListener('click', function () {
        loginMode = b.getAttribute('data-mode');
        renderLogin();
        var t = document.querySelector('[data-mode="' + loginMode + '"]');
        if (t) t.focus();
      });
    });
    formEl.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = formData(formEl);
      if (!cloud) {
        var res = SSP.auth.signIn(v.name, v.email);
        if (!res.ok) { showErrors(formEl, res.errors); return; }
        startApp(res.isNew ? 'ยินดีต้อนรับ ' + res.user.name + ' — เริ่มจากเพิ่มวิชาในหน้าแผนการเรียน' : 'ยินดีต้อนรับกลับ ' + res.user.name);
        return;
      }
      var mode = signup ? 'signup' : 'signin';
      var errors = SSP.auth.validate(v, mode);
      if (!showErrors(formEl, errors)) return;
      var btn = formEl.querySelector('[type="submit"]');
      setLoading(btn, true);
      var p = signup ? SSP.auth.cloudSignUp(v.name, v.email, v.password) : SSP.auth.cloudSignIn(v.email, v.password);
      p.then(function (r) {
        setLoading(btn, false);
        if (!r.ok) { flashError(btn); showErrors(formEl, r.errors); return; }
        startApp(r.isNew ? 'สร้างบัญชีแล้ว ยินดีต้อนรับ ' + r.user.name + ' — เริ่มจากเพิ่มวิชาในหน้าแผนการเรียน' : 'ยินดีต้อนรับกลับ ' + r.user.name);
        if (r.syncError) toast(r.syncError, 'error');
      });
    });
    var tp = root.querySelector('[data-toggle-pass]');
    if (tp) tp.addEventListener('click', function () {
      var inp = root.querySelector('#lg-pass'), show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      tp.setAttribute('aria-pressed', String(show));
      tp.setAttribute('aria-label', show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
      tp.innerHTML = icon(show ? 'eyeOff' : 'eye');
    });
    var reset = root.querySelector('[data-reset]');
    if (reset) reset.addEventListener('click', function () {
      var email = formEl.elements.email.value;
      var errs = SSP.auth.validate({ name: 'x', email: email }, 'local');
      if (errs.email) { showErrors(formEl, { email: 'กรอกอีเมลก่อน แล้วกด "ลืมรหัสผ่าน?" อีกครั้ง' }); return; }
      setLoading(reset, true);
      SSP.auth.resetPassword(email).then(function (r) {
        setLoading(reset, false);
        if (!r.ok) { showErrors(formEl, r.errors); return; }
        toast('ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่ ' + email + ' แล้ว (ดูในกล่องจดหมายขยะด้วย)', 'success');
      });
    });
    root.querySelector('[data-demo]').addEventListener('click', function (e) {
      var b = e.currentTarget;
      setLoading(b, true);
      setTimeout(function () {
        try { SSP.auth.signInDemo(); startApp('โหลดบัญชีตัวอย่างแล้ว'); }
        catch (err) { console.error(err); setLoading(b, false); flashError(b); }
      }, 350);
    });
    var first = root.querySelector('#lg-name') || root.querySelector('#lg-email');
    if (first && !root.querySelector('[data-mode]:focus')) first.focus();
  }

  function renderLoading() {
    document.getElementById('root').innerHTML = '<main class="login" id="main" aria-busy="true"><div class="login-glow" aria-hidden="true"></div>' +
      '<section class="login-card" style="align-items:center"><span class="brand-mark login-mark">' + icon('logo') + '</span><p class="muted" role="status">กำลังโหลดบัญชี…</p></section></main>';
  }

  function startApp(welcome) {
    if (!data.list('subjects').length && !Store.get('settings', null)) Store.set('settings', SSP.defaults.settings());
    renderShell();
    if (!location.hash || !SSP.router.has(SSP.router.parse().name)) location.replace('#/dashboard');
    SSP.router.render();
    if (SSP.pomodoro) SSP.pomodoro.startTicker();
    if (welcome) toast(welcome, 'success');
  }

  SSP.app = { onRoute: onRoute, startApp: startApp };

  /* =========================================================
     เริ่มแอป
     ========================================================= */
  function boot() {
    window.addEventListener('hashchange', function () { if (SSP.auth.current) SSP.router.render(); });
    var saved = SSP.auth.savedSession();
    if (!SSP.Cloud.init()) {
      // เปิดผ่าน file:// หรือโหลด Firebase ไม่ได้ → โหมดเก็บในเครื่อง
      if (saved && saved.cloud) SSP.Store.remove('session', { global: true });
      if (SSP.auth.restore()) startApp(); else renderLogin();
      return;
    }
    if (SSP.auth.restore()) { startApp(); return; }   // บัญชีตัวอย่าง/บัญชีในเครื่อง
    renderLoading();
    // รอ Firebase บอกสถานะการล็อกอินครั้งแรก (กู้ session หลังรีเฟรช)
    var first = true;
    SSP.Cloud.auth.onAuthStateChanged(function (fbUser) {
      if (!first) return;
      first = false;
      if (!fbUser) { renderLogin(); return; }
      SSP.auth.startCloud(fbUser).then(function (r) {
        startApp();
        if (r.syncError) toast(r.syncError, 'error');
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
