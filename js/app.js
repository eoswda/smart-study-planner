/* app.js — ตัวช่วย UI, ข้อมูลกลางของแอป, โครงหน้า (shell), หน้า login และการเริ่มต้นแอป
 * โหลดเป็นไฟล์สุดท้าย (หลัง js/pages/*.js)
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
  var _t = function (k, v) { return SSP.t(k, v); };   // ข้อความหน้าจอผ่าน i18n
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
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    message: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    chevronUD: '<path d="M8 9l4-4 4 4M8 15l4 4 4-4"/>',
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
  function fmtNum(n, d) { return Number(n).toLocaleString(SSP.i18n.locale(), { minimumFractionDigits: d || 0, maximumFractionDigits: d === undefined ? 2 : d }); }
  function fmtDate(d, opts) { return new Date(d).toLocaleDateString(SSP.i18n.locale(), opts || { day: 'numeric', month: 'short', year: '2-digit' }); }
  function fmtDateLong(d) { return new Date(d).toLocaleDateString(SSP.i18n.locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
  function fmtTime(d) { return new Date(d).toLocaleTimeString(SSP.i18n.locale(), { hour: '2-digit', minute: '2-digit' }); }
  function fmtMinutes(min) {
    min = Math.round(min);
    var h = Math.floor(min / 60), m = min % 60;
    if (!h) return m + (' ' + _t('นาที'));
    return h + (' ' + _t('ชม.')) + (m ? ' ' + m + (' ' + _t('นาที')) : '');
  }
  function toDateInput(d) { return M.dayKey(d); }
  function toTimeInput(d) { var x = new Date(d); return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); }
  function startOfDay(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  /** วันจันทร์ของสัปดาห์ */
  function startOfWeek(d) { var x = startOfDay(d); var wd = (x.getDay() + 6) % 7; return addDays(x, -wd); }
  var DAY_NAMES = [_t('จันทร์'), _t('อังคาร'), _t('พุธ'), _t('พฤหัสบดี'), _t('ศุกร์'), _t('เสาร์'), _t('อาทิตย์')];
  var DAY_SHORT = [_t('จ.'), _t('อ.'), _t('พ.'), _t('พฤ.'), _t('ศ.'), _t('ส.'), _t('อา.')];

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
        ('<button type="button" class="btn btn-ghost btn-icon" data-close aria-label="' + _t('ปิดหน้าต่าง') + '">') + icon('close') + '</button></div>' +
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
          ('<button type="button" class="btn" data-close>' + _t('ยกเลิก') + '</button>') +
          '<button type="button" class="btn btn-danger" data-ok>' + esc(okLabel || _t('ลบ')) + '</button></div>',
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
    return '<button type="button" class="btn btn-ghost btn-sm" data-calc="' + id + '" aria-expanded="' + (openCalc[id] ? 'true' : 'false') + '" aria-controls="calc-' + id + '">' + icon('calc') + (_t('ดูการคำนวณ') + '</button>');
  }
  function calcPanel(id, html) {
    return '<div class="calc-panel" id="calc-' + id + ('" role="region" aria-label="' + _t('การคำนวณ') + '"') + (openCalc[id] ? '' : ' hidden') + '>' + html + '</div>';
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
    subjectName: function (id) { var s = data.subject(id); return s ? s.name : _t('ไม่ระบุวิชา'); },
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
      var html = allowNone ? ('<option value="">— ' + _t('ไม่ระบุวิชา —') + '</option>') : '';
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
    ratingLabel: function (r) { return { good: _t('จำได้ดี'), hard: _t('จำได้ยาก'), forget: _t('ลืม') }[r] || r; }
  };

  /* =========================================================
     โครงหน้าแอป
     ========================================================= */
  var NAV = [
    { route: 'dashboard', label: _t('แดชบอร์ด'), icon: 'dashboard', mobile: true },
    { route: 'tasks', label: _t('งาน & โฟกัส'), short: _t('งาน'), icon: 'tasks', mobile: true },
    { route: 'plan', label: _t('แผนการเรียน'), short: _t('แผน'), icon: 'plan', mobile: true },
    { route: 'calendar', label: _t('ปฏิทิน'), icon: 'calendar', mobile: true },
    { route: 'stats', label: _t('สถิติ'), icon: 'stats' },
    { route: 'flashcards', label: _t('หัวข้อ & Flashcard'), short: 'Flashcard', icon: 'cards' },
    { route: 'files', label: _t('ไฟล์เนื้อหา'), short: _t('ไฟล์'), icon: 'files' },
    { route: 'streak', label: 'Streak', icon: 'flame', mobile: true, streak: true }
  ];
  var DEMO_TEXT = _t('โหมดสาธิต — ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น');
  var CLOUD_TEXT = _t('บัญชีออนไลน์ — ข้อมูลซิงก์กับคลาวด์ เข้าจากเครื่องไหนก็ได้');
  var LOCAL_TEXT = _t('บัญชีในเครื่อง — ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น');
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
      ('<a class="skip-link" href="#outlet" data-skip>' + _t('ข้ามไปยังเนื้อหาหลัก') + '</a>') +
      '<div class="app-shell" id="app">' +
        ('<aside class="sidebar" aria-label="' + _t('เมนูหลัก') + '">') +
          '<div class="brand"><span class="brand-mark">' + icon('logo') + '</span><span class="truncate">Smart Study Planner</span></div>' +
          ('<nav aria-label="' + _t('เมนูหลัก') + '"><ul class="nav-list">') + NAV.map(function (n) {
            return '<li><a class="nav-link" href="#/' + n.route + '" data-route="' + n.route + '">' + navIcon(n) + '<span class="truncate">' + n.label + '</span>' + (n.streak ? streakCount() : '') + '</a></li>';
          }).join('') + '</ul></nav>' +
          '<div class="sidebar-foot">' +
            '<button type="button" class="account-btn" data-account aria-haspopup="menu" aria-expanded="false" aria-controls="account-menu" aria-label="' + esc(SSP.t('เมนูบัญชี') + ': ' + user.name) + '">' +
              '<span class="avatar" aria-hidden="true">' + initials(user.name) + '</span>' +
              '<span class="account-text"><span class="account-name truncate" style="display:block">' + esc(user.name) + '</span><span class="account-email truncate" style="display:block">' + esc(user.email) + '</span></span>' +
              icon('chevronUD') + '</button>' +
          '</div>' +
        '</aside>' +
        '<main class="main" id="main">' +
          '<div class="topbar"><span class="demo-badge" role="note"><span class="dot" aria-hidden="true"></span><span class="truncate">' + esc(badgeText()) + '</span></span>' +
            '<button type="button" class="account-avatar-btn" data-account aria-haspopup="menu" aria-expanded="false" aria-controls="account-menu" aria-label="' + esc(SSP.t('เมนูบัญชี') + ': ' + user.name) + '"><span class="avatar" aria-hidden="true">' + initials(user.name) + '</span></button></div>' +
          '<div id="outlet" class="page" tabindex="-1"></div>' +
        '</main>' +
        ('<nav class="bottom-nav" aria-label="' + _t('เมนูหลัก (มือถือ)') + '"><ul>') +
          NAV.filter(function (n) { return n.mobile; }).map(function (n) {
            return '<li><a href="#/' + n.route + '" data-route="' + n.route + '">' + navIcon(n) + '<span>' + (n.short || n.label) + '</span>' + (n.streak ? streakCount() : '') + '</a></li>';
          }).join('') +
          '<li><button type="button" data-more aria-haspopup="dialog">' + icon('more') + ('<span>' + _t('เพิ่มเติม') + '</span></button></li>') +
        '</ul></nav>' +
      '</div>';

    root.querySelectorAll('[data-account]').forEach(function (b) {
      b.addEventListener('click', function () { if (accountMenu.isOpen()) accountMenu.close(true); else accountMenu.open(b); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); accountMenu.open(b, e.key === 'ArrowUp' ? 'last' : 'first'); }
      });
    });
    root.querySelector('[data-more]').addEventListener('click', function () {
      var m = modal({
        title: _t('เมนูเพิ่มเติม'),
        body: '<ul class="list">' + NAV.filter(function (n) { return !n.mobile; }).map(function (n) {
          return '<li><a class="nav-link" href="#/' + n.route + '" data-close>' + icon(n.icon) + '<span>' + n.label + '</span></a></li>';
        }).join('') + '<li><button type="button" class="nav-link btn-block" data-logout2 style="border:0;background:none">' + icon('logout') + ('<span>' + _t('ออกจากระบบ') + '</span></button></li></ul>')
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

  /** ไอคอนเมนู (Streak ใช้ไฟสีตามสถานะ) */
  function navIcon(n) {
    if (!n.streak || !SSP.streakUI) return icon(n.icon);
    var s = SSP.streak.compute();
    return SSP.streakUI.flameSvg(s.todayLit ? 'is-lit is-small' : 'is-off', 20);
  }
  function streakCount(s) {
    s = s || SSP.streak.compute();
    return '<span class="nav-count' + (s.todayLit ? ' is-lit' : '') + '" data-streak-count aria-label="' + esc(SSP.t('{n} วันต่อเนื่อง', { n: s.current })) + '">' + s.current + '</span>';
  }
  /** อัปเดตตัวเลข streak ในเมนูโดยไม่วาดหน้าใหม่ */
  function updateStreakNav(s) {
    s = s || SSP.streak.compute();
    document.querySelectorAll('[data-route="streak"]').forEach(function (a) {
      var c = a.querySelector('[data-streak-count]');
      if (c) c.outerHTML = streakCount(s);
      var f = a.querySelector('svg');
      if (f) f.outerHTML = SSP.streakUI.flameSvg(s.todayLit ? 'is-lit is-small' : 'is-off', 20);
    });
  }

  /* =========================================================
     เมนูบัญชี (popover บนเดสก์ท็อป / bottom sheet บนมือถือ)
     role="menu" + "menuitem", ↑↓ เลื่อน, → เปิดเมนูย่อย, ← หรือ Esc ปิดแล้วคืน focus
     ========================================================= */
  var accountMenu = (function () {
    var el = null, back = null, opener = null, sub = null;
    function items(container) { return Array.prototype.slice.call(container.querySelectorAll(':scope > [role="menuitem"], :scope > [role="menuitemradio"], :scope > .menu-sub-wrap > [role="menuitem"]')).filter(function (b) { return !b.disabled; }); }
    function focusItem(list, i) { if (!list.length) return; list[(i + list.length) % list.length].focus(); }
    function isSheet() { return window.matchMedia('(max-width: 767px)').matches; }

    function build() {
      var user = SSP.auth.current, lang = SSP.i18n.lang(), T = SSP.t;
      var html =
        '<p class="menu-header truncate" role="presentation">' + esc(user.email) + '</p>' +
        '<button type="button" class="menu-item" role="menuitem" data-mi="settings">' + icon('settings') + '<span class="menu-label">' + T(_t('ตั้งค่า')) + '</span><kbd aria-hidden="true">Ctrl+,</kbd></button>' +
        '<div class="menu-sub-wrap">' +
          '<button type="button" class="menu-item" role="menuitem" data-mi="lang" aria-haspopup="menu" aria-expanded="false" aria-controls="lang-menu">' + icon('globe') + '<span class="menu-label">' + T(_t('ภาษา')) + '</span>' + icon('chevronR') + '</button>' +
          '<div class="menu menu-sub" id="lang-menu" role="menu" aria-label="' + T(_t('ภาษา')) + '" hidden>' +
            '<button type="button" class="menu-item" role="menuitemradio" data-lang="th" aria-checked="' + (lang === 'th') + ('"><span class="menu-label">' + _t('ไทย') + '</span>') + icon('check').replace('<svg', '<svg class="menu-check"') + '</button>' +
            '<button type="button" class="menu-item" role="menuitemradio" data-lang="en" aria-checked="' + (lang === 'en') + '"><span class="menu-label">English</span>' + icon('check').replace('<svg', '<svg class="menu-check"') + '</button>' +
          '</div></div>' +
        '<button type="button" class="menu-item" role="menuitem" data-mi="feedback">' + icon('message') + '<span class="menu-label">' + T(_t('ส่งความคิดเห็น')) + '</span></button>' +
        '<div class="menu-sep" role="separator"></div>' +
        '<button type="button" class="menu-item" role="menuitem" data-mi="logout">' + icon('logout') + '<span class="menu-label">' + T(_t('ออกจากระบบ')) + '</span></button>';
      el = document.createElement('div');
      el.className = 'menu' + (isSheet() ? ' is-sheet' : '');
      el.id = 'account-menu';
      el.setAttribute('role', 'menu');
      el.setAttribute('aria-label', T(_t('เมนูบัญชี')));
      el.innerHTML = html;
      back = document.createElement('div');
      back.className = 'menu-backdrop';
      back.addEventListener('mousedown', function () { close(false); });
      document.body.appendChild(back);
      document.body.appendChild(el);
    }
    function position() {
      if (isSheet()) return;
      var r = opener.getBoundingClientRect();
      el.style.left = Math.max(8, r.left) + 'px';
      el.style.width = Math.max(r.width, 248) + 'px';
      el.style.bottom = (window.innerHeight - r.top + 8) + 'px';
    }
    function openSub(focusFirst) {
      var trigger = el.querySelector('[data-mi="lang"]');
      sub = el.querySelector('#lang-menu');
      sub.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      if (focusFirst) focusItem(items(sub), 0);
    }
    function closeSub(focusTrigger) {
      if (!sub) return;
      sub.hidden = true;
      var trigger = el.querySelector('[data-mi="lang"]');
      trigger.setAttribute('aria-expanded', 'false');
      sub = null;
      if (focusTrigger) trigger.focus();
    }
    function activate(b) {
      var mi = b.getAttribute('data-mi'), lg = b.getAttribute('data-lang');
      if (lg) {
        if (lg === SSP.i18n.lang()) { close(true); return; }
        b.classList.add('is-loading'); b.setAttribute('aria-busy', 'true');
        SSP.i18n.set(lg);
        return;
      }
      if (mi === 'lang') { if (sub) closeSub(true); else openSub(true); return; }
      close(mi !== 'settings');
      if (mi === 'settings') SSP.router.go('settings');
      if (mi === 'feedback') openFeedback();
      if (mi === 'logout') logout();
    }
    function onKey(e) {
      if (!el) return;
      var inSub = sub && sub.contains(document.activeElement);
      var list = items(inSub ? sub : el);
      var i = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); focusItem(list, i + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); focusItem(list, i - 1); }
      else if (e.key === 'Home') { e.preventDefault(); focusItem(list, 0); }
      else if (e.key === 'End') { e.preventDefault(); focusItem(list, list.length - 1); }
      else if (e.key === 'ArrowRight' && document.activeElement.getAttribute('data-mi') === 'lang') { e.preventDefault(); openSub(true); }
      else if (e.key === 'ArrowLeft' || e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        if (inSub) closeSub(true); else close(true);
      }
      else if (e.key === 'Tab') close(false);
    }
    function open(btn, where) {
      if (el) close(false);
      opener = btn;
      build();
      position();
      document.querySelectorAll('[data-account]').forEach(function (b) { b.setAttribute('aria-expanded', b === btn ? 'true' : 'false'); });
      el.addEventListener('click', function (e) { var b = e.target.closest('.menu-item'); if (b) activate(b); });
      el.addEventListener('keydown', onKey);
      var list = items(el);
      focusItem(list, where === 'last' ? list.length - 1 : 0);
    }
    function close(returnFocus) {
      if (!el) return;
      el.remove(); back.remove(); el = back = sub = null;
      document.querySelectorAll('[data-account]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
      if (returnFocus && opener && document.contains(opener)) opener.focus();
    }
    window.addEventListener('resize', function () { if (el) close(false); });
    window.addEventListener('hashchange', function () { if (el) close(false); });
    return { open: open, close: close, isOpen: function () { return !!el; } };
  })();

  /** ส่งความคิดเห็น — บันทึกผ่าน Store */
  function openFeedback() {
    var T = SSP.t;
    var m = modal({
      title: T(_t('ส่งความคิดเห็น')),
      body: '<form class="stack" novalidate>' +
        '<div class="field"><label for="fb-text">' + T(_t('ความคิดเห็นหรือปัญหาที่พบ')) + '</label>' +
          '<textarea class="textarea" id="fb-text" name="text" rows="5" maxlength="2000" required></textarea></div>' +
        '<div class="form-actions"><button type="button" class="btn" data-close>' + T(_t('ยกเลิก')) + '</button><button type="submit" class="btn btn-primary">' + T(_t('ส่ง')) + '</button></div></form>'
    });
    var form = m.el.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = form.elements.text.value.trim();
      var btn = form.querySelector('[type="submit"]');
      if (!text) { showErrors(form, { text: T(_t('กรุณาพิมพ์ความคิดเห็นก่อนส่ง')) }); flashError(btn); return; }
      setLoading(btn, true);
      setTimeout(function () {
        var list = Store.get('feedback', []);
        list.push({ id: Store.uid('fb'), text: text, at: new Date().toISOString(), lang: SSP.i18n.lang(), route: SSP.router.currentName() });
        if (!Store.set('feedback', list)) { setLoading(btn, false); flashError(btn); return; }
        m.close();
        toast(T(_t('ขอบคุณสำหรับความคิดเห็น')), 'success');
      }, 300);
    });
  }

  /* ---------------- ธีมมืด / สว่าง ---------------- */
  SSP.theme = {
    get: function () { return Store.get('theme', 'dark', { global: true }) === 'light' ? 'light' : 'dark'; },
    set: function (name) {
      name = name === 'light' ? 'light' : 'dark';
      Store.set('theme', name, { global: true });
      var root = document.documentElement;
      root.classList.add('theme-switching');
      root.setAttribute('data-theme', name);
      clearTimeout(SSP.theme._t);
      SSP.theme._t = setTimeout(function () { root.classList.remove('theme-switching'); }, 260);
      SSP.app.redrawCharts();
    }
  };

  /* Ctrl+, เปิดหน้าตั้งค่าได้จากทุกหน้า */
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === ',' && SSP.auth.current) {
      e.preventDefault();
      accountMenu.close(false);
      SSP.router.go('settings');
    }
  });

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
    document.title = _t('เข้าสู่ระบบ · Smart Study Planner');
    var cloud = SSP.auth.cloudAvailable();
    var signup = loginMode === 'signup';
    var root = document.getElementById('root');
    var form;
    if (cloud) {
      form =
        ('<div class="segmented login-tabs" role="group" aria-label="' + _t('เลือกการทำงาน') + '">') +
          '<button type="button" data-mode="signin" aria-pressed="' + !signup + ('">' + _t('เข้าสู่ระบบ') + '</button>') +
          '<button type="button" data-mode="signup" aria-pressed="' + signup + ('">' + _t('สมัครใช้งาน') + '</button></div>') +
        '<form class="stack login-form" novalidate>' +
          (signup ? ('<div class="field"><label for="lg-name">' + _t('ชื่อ') + '</label><input class="input" id="lg-name" name="name" autocomplete="name" placeholder="' + _t('เช่น สมหญิง') + '" maxlength="40"></div>') : '') +
          ('<div class="field"><label for="lg-email">' + _t('อีเมล') + '</label><input class="input" id="lg-email" name="email" type="email" autocomplete="email" placeholder="name@school.ac.th"></div>') +
          ('<div class="field"><label for="lg-pass">' + _t('รหัสผ่าน') + '</label><div class="input-wrap"><input class="input" id="lg-pass" name="password" type="password" autocomplete="') + (signup ? 'new-password' : 'current-password') + '" placeholder="' + (signup ? _t('อย่างน้อย 6 ตัวอักษร') : '') + '">' +
            ('<button type="button" class="btn btn-ghost btn-icon btn-sm input-addon" data-toggle-pass aria-controls="lg-pass" aria-pressed="false" aria-label="' + _t('แสดงรหัสผ่าน') + '">') + icon('eye') + '</button></div></div>' +
          '<button type="submit" class="btn btn-primary btn-block">' + (signup ? _t('สร้างบัญชี') : _t('เข้าสู่ระบบ')) + '</button>' +
          (signup ? ('<p class="field-hint">' + _t('รหัสผ่านถูกเก็บโดย Firebase Authentication แอปนี้ไม่ได้เก็บรหัสผ่านเอง') + '</p>')
                  : ('<button type="button" class="btn btn-ghost btn-sm" data-reset style="align-self:center">' + _t('ลืมรหัสผ่าน?') + '</button>')) +
        '</form>';
    } else {
      form =
        '<form class="stack login-form" novalidate>' +
          ('<div class="field"><label for="lg-name">' + _t('ชื่อ') + '</label><input class="input" id="lg-name" name="name" autocomplete="name" placeholder="' + _t('เช่น สมหญิง') + '" maxlength="40"></div>') +
          ('<div class="field"><label for="lg-email">' + _t('อีเมล') + '</label><input class="input" id="lg-email" name="email" type="email" autocomplete="email" placeholder="name@school.ac.th"></div>') +
          ('<button type="submit" class="btn btn-primary btn-block">' + _t('เข้าสู่ระบบ / สมัครใช้งาน') + '</button>') +
          ('<p class="field-hint">' + _t('เปิดจากไฟล์ในเครื่อง: ไม่ต้องใช้รหัสผ่าน ข้อมูลเก็บในเบราว์เซอร์นี้ ถ้าอีเมลนี้เคยใช้แล้วจะเข้าบัญชีเดิม') + '</p>') +
        '</form>';
    }
    root.innerHTML =
      '<main class="login" id="main">' +
        '<div class="login-glow" aria-hidden="true"></div>' +
        '<section class="login-card page-enter" aria-labelledby="login-title">' +
          '<span class="brand-mark login-mark">' + icon('logo') + '</span>' +
          '<p class="page-eyebrow">Smart Study Planner</p>' +
          ('<h1 class="login-title" id="login-title">' + _t('อ่านให้ถูกเวลา') + '<br>' + _t('จำได้นานกว่าเดิม') + '</h1>') +
          ('<p class="page-desc login-desc">' + _t('จัดลำดับวิชาด้วยค่าเฉลี่ยถ่วงน้ำหนัก และวางรอบทบทวนตามเส้นโค้งการลืม') + '</p>') +
          form +
          ('<div class="login-or"><span>' + _t('หรือ') + '</span></div>') +
          '<button type="button" class="btn btn-block" data-demo>' + icon('sparkle') + (_t('เข้าใช้บัญชีตัวอย่าง') + '</button>') +
          ('<p class="field-hint" style="text-align:center">' + _t('บัญชีตัวอย่างเก็บข้อมูลในเครื่องนี้ และโหลดข้อมูลชุดใหม่ทุกครั้งที่กด') + '</p>') +
          '<p class="demo-badge login-badge" role="note"><span class="dot" aria-hidden="true"></span>' + (cloud ? _t('บัญชีออนไลน์ซิงก์ข้อมูลผ่าน Firebase') : LOCAL_TEXT) + '</p>' +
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
        startApp(res.isNew ? _t('ยินดีต้อนรับ ') + res.user.name + (' — ' + _t('เริ่มจากเพิ่มวิชาในหน้าแผนการเรียน')) : _t('ยินดีต้อนรับกลับ ') + res.user.name);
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
        startApp(r.isNew ? _t('สร้างบัญชีแล้ว ยินดีต้อนรับ ') + r.user.name + (' — ' + _t('เริ่มจากเพิ่มวิชาในหน้าแผนการเรียน')) : _t('ยินดีต้อนรับกลับ ') + r.user.name);
        if (r.syncError) toast(r.syncError, 'error');
      });
    });
    var tp = root.querySelector('[data-toggle-pass]');
    if (tp) tp.addEventListener('click', function () {
      var inp = root.querySelector('#lg-pass'), show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      tp.setAttribute('aria-pressed', String(show));
      tp.setAttribute('aria-label', show ? _t('ซ่อนรหัสผ่าน') : _t('แสดงรหัสผ่าน'));
      tp.innerHTML = icon(show ? 'eyeOff' : 'eye');
    });
    var reset = root.querySelector('[data-reset]');
    if (reset) reset.addEventListener('click', function () {
      var email = formEl.elements.email.value;
      var errs = SSP.auth.validate({ name: 'x', email: email }, 'local');
      if (errs.email) { showErrors(formEl, { email: (_t('กรอกอีเมลก่อน แล้วกด ') + '"' + _t('ลืมรหัสผ่าน?') + '" ' + _t('อีกครั้ง')) }); return; }
      setLoading(reset, true);
      SSP.auth.resetPassword(email).then(function (r) {
        setLoading(reset, false);
        if (!r.ok) { showErrors(formEl, r.errors); return; }
        toast(_t('ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่ ') + email + (' ' + _t('แล้ว (ดูในกล่องจดหมายขยะด้วย)')), 'success');
      });
    });
    root.querySelector('[data-demo]').addEventListener('click', function (e) {
      var b = e.currentTarget;
      setLoading(b, true);
      setTimeout(function () {
        try { SSP.auth.signInDemo(); startApp(_t('โหลดบัญชีตัวอย่างแล้ว')); }
        catch (err) { console.error(err); setLoading(b, false); flashError(b); }
      }, 350);
    });
    var first = root.querySelector('#lg-name') || root.querySelector('#lg-email');
    if (first && !root.querySelector('[data-mode]:focus')) first.focus();
  }

  function renderLoading() {
    document.getElementById('root').innerHTML = '<main class="login" id="main" aria-busy="true"><div class="login-glow" aria-hidden="true"></div>' +
      '<section class="login-card" style="align-items:center"><span class="brand-mark login-mark">' + icon('logo') + ('</span><p class="muted" role="status">' + _t('กำลังโหลดบัญชี…') + '</p></section></main>');
  }

  function startApp(welcome) {
    if (!data.list('subjects').length && !Store.get('settings', null)) Store.set('settings', SSP.defaults.settings());
    renderShell();
    if (!location.hash || !SSP.router.has(SSP.router.parse().name)) location.replace('#/dashboard');
    SSP.router.render();
    if (SSP.pomodoro) SSP.pomodoro.startTicker();
    if (SSP.streak) SSP.streak.watch();
    if (welcome) toast(welcome, 'success');
  }

  SSP.app = {
    onRoute: onRoute, startApp: startApp, updateStreakNav: updateStreakNav, logout: logout,
    /** วาดหน้าปัจจุบันใหม่หลังเปลี่ยนธีม (กราฟ SVG อ่านสีจาก CSS อยู่แล้ว แต่วาดใหม่เพื่อความชัวร์) */
    redrawCharts: function () { if (SSP.auth.current && SSP.router.currentName()) SSP.router.refresh(); }
  };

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
