/* pages/streak.js — หน้า Streak (#/streak): ไฟ streak, สถิติ, ภารกิจวันนี้, สัปดาห์นี้, เป้าหมายรายวัน */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
  var _t = function (k, v) { return SSP.t(k, v); };   // ข้อความหน้าจอผ่าน i18n
  var t = SSP.t;

  var FLAME_PATH = 'M32 4c2 9 9 14 13 21 4 7 5 15 1 23-3 6-9 10-14 10s-11-4-14-10c-4-8-2-16 2-22 2 5 5 8 8 9-2-9 0-20 4-31z';
  var INNER_PATH = 'M32 30c1 5 5 7 7 11 2 5 0 10-3 12-2 1-3 2-4 2s-2-1-4-2c-3-2-5-7-3-12 1 2 3 4 5 4-1-5 0-10 2-15z';

  /** ไอคอนไฟ (SVG ใช้สีจาก token ผ่าน CSS) */
  function flameSvg(cls, size) {
    var id = 'fg' + Math.random().toString(36).slice(2, 7);
    return '<svg class="flame ' + cls + '" viewBox="0 0 64 64" width="' + size + '" height="' + size + '" aria-hidden="true" focusable="false">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="1" x2="0" y2="0"><stop offset="0" class="flame-stop-from"/><stop offset="1" class="flame-stop-to"/></linearGradient></defs>' +
      '<path class="flame-outer" d="' + FLAME_PATH + '" style="--flame-fill:url(#' + id + ')"/>' +
      '<path class="flame-inner" d="' + INNER_PATH + '"/></svg>';
  }

  function statusText(s) {
    if (s.state === 'lit') return t('วันนี้จุดไฟแล้ว!');
    if (s.state === 'pending') return t((_t('อีก ') + '{n} ' + _t('นาทีจะจุดไฟวันนี้')), { n: s.remaining });
    if (s.state === 'out') return t((_t('ไฟดับแล้ว — โฟกัส ') + '{n} ' + _t('นาทีวันนี้เพื่อเริ่มใหม่')), { n: s.goal });
    return t('พร้อมจุดประกาย streak แรกไหม?');
  }

  function ring(value, max) {
    var r = 52, c = 2 * Math.PI * r, pct = Math.min(1, max ? value / max : 0);
    return '<svg class="goal-ring" viewBox="0 0 120 120" aria-hidden="true" focusable="false">' +
      '<circle class="goal-ring-track" cx="60" cy="60" r="' + r + '"/>' +
      '<circle class="goal-ring-value' + (pct >= 1 ? ' is-done' : '') + '" cx="60" cy="60" r="' + r + '" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + (c * (1 - pct)).toFixed(2) + '"/></svg>';
  }

  function render(outlet) {
    var ui = SSP.ui, esc = ui.esc, icon = ui.icon;
    var s = SSP.streak.compute();
    var ms = SSP.streak.missions();
    var doneCount = ms.filter(function (m) { return m.complete; }).length;
    var flameCls = s.state === 'lit' ? 'is-lit' : s.state === 'out' ? 'is-out' : 'is-off';

    var weekHtml = s.week.map(function (d, i) {
      var label = { lit: t('จุดแล้ว'), out: t('ไฟดับ'), today: t('วันนี้ — ยังไม่จุด'), 'today-lit': t('วันนี้ — จุดแล้ว'), future: t('ยังไม่ถึง') }[d.state];
      return '<li class="week-day is-' + d.state + '">' +
        '<span class="week-dot" role="img" aria-label="' + esc(ui.DAY_NAMES[i] + ' ' + ui.fmtDate(d.date, { day: 'numeric', month: 'short' }) + ': ' + label + ' (' + d.minutes + ' ' + t('นาที') + ')') + '">' +
          (d.state === 'lit' || d.state === 'today-lit' ? flameSvg('is-lit is-small', 20) : d.state === 'out' ? flameSvg('is-out-static is-small', 18) : '') + '</span>' +
        '<span class="week-label" aria-hidden="true">' + ui.DAY_SHORT[i] + '</span></li>';
    }).join('');

    var missionHtml = '<ul class="mission-list">' + ms.map(function (m) {
      var pct = Math.round(m.done / m.target * 100);
      return '<li class="mission' + (m.complete ? ' is-done' : '') + '">' +
        '<span class="mission-icon" aria-hidden="true">' + icon(m.complete ? 'check' : m.icon) + '</span>' +
        '<div class="mission-main"><p class="mission-title wrap">' + esc(t(m.title)) + '</p>' +
          '<div class="progress" role="progressbar" aria-label="' + esc(t(m.title)) + '" aria-valuemin="0" aria-valuemax="' + m.target + '" aria-valuenow="' + m.done + '"><span style="width:' + pct + '%"></span></div></div>' +
        '<span class="mission-count tabular">' + m.done + '/' + m.target + '</span></li>';
    }).join('') + '</ul>';

    var root = document.createElement('div');
    root.innerHTML =
      '<header class="page-head"><div><p class="page-eyebrow">Streak</p><h1 class="page-title">' + t(('Streak ' + _t('การเรียน'))) + '</h1>' +
        '<p class="page-desc">' + t('โฟกัส Pomodoro ให้ถึงเป้าหมายทุกวันเพื่อจุดไฟต่อเนื่อง') + '</p></div></header>' +
      '<section class="card streak-hero" aria-labelledby="sk-num">' +
        '<div class="streak-flame">' + flameSvg(flameCls, 120) + '</div>' +
        '<p class="streak-num tabular" id="sk-num"><span>' + s.current + '</span> <span class="streak-unit">' + t('วันต่อเนื่อง') + '</span></p>' +
        '<p class="streak-status" aria-live="polite">' + esc(statusText(s)) + '</p>' +
      '</section>' +
      '<div class="grid grid-2 streak-pair">' +
        '<section class="card stat"><p class="stat-label">' + t(('Streak ' + _t('นานที่สุด'))) + '</p><p class="stat-value tabular">' + s.longest + ' <span class="stat-unit">' + t('วัน') + '</span></p></section>' +
        '<section class="card stat"><p class="stat-label">' + t('เป้าหมาย streak ถัดไป') + '</p>' +
          (s.next ? '<p class="stat-value tabular">' + s.next + ' <span class="stat-unit">' + t('วัน') + '</span></p><p class="stat-sub">' + t((_t('อีก ') + '{n} ' + _t('วัน')), { n: s.nextIn }) + '</p>'
                  : '<p class="stat-value">100+</p><p class="stat-sub">' + t('ทำครบทุกเป้าแล้ว') + '</p>') + '</section>' +
      '</div>' +
      '<div class="grid grid-2">' +
        '<section class="card" aria-labelledby="sk-ms"><div class="card-head"><h2 class="card-title" id="sk-ms">' + icon('target') + t('ภารกิจวันนี้') + '</h2><span class="badge">' + doneCount + '/3</span></div>' +
          missionHtml + '<p class="field-hint">' + t('ระบบตรวจความคืบหน้าให้อัตโนมัติ ภารกิจใหม่ทุกเที่ยงคืน และไม่มีผลกับ streak') + '</p></section>' +
        '<section class="card" aria-labelledby="sk-goal"><div class="card-head"><h2 class="card-title" id="sk-goal">' + icon('clock') + t('เป้าหมายการเรียนรายวัน') + '</h2>' +
          '<button type="button" class="btn btn-sm" data-action="edit-goal">' + icon('edit') + t('แก้ไข') + '</button></div>' +
          '<div class="goal-box"><div class="goal-ring-wrap" role="img" aria-label="' + esc(t((_t('โฟกัสวันนี้ ') + '{x} ' + _t('จาก ') + '{g} ' + _t('นาที')), { x: s.todayMinutes, g: s.goal })) + '">' + ring(s.todayMinutes, s.goal) +
            '<p class="goal-ring-text tabular" aria-hidden="true"><strong>' + s.todayMinutes + '</strong> / ' + s.goal + '<span>' + t('นาที') + '</span></p></div>' +
          '<p class="muted wrap">' + t((_t('โฟกัส Pomodoro รวมให้ถึง ') + '{g} ' + _t('นาทีในวันเดียวเพื่อจุดไฟวันนั้น')), { g: s.goal }) + '</p></div></section>' +
      '</div>' +
      '<section class="card" aria-labelledby="sk-week" style="margin-top:var(--space-2a)"><div class="card-head"><h2 class="card-title" id="sk-week">' + icon('calendar') + t('สัปดาห์นี้') + '</h2></div>' +
        '<ol class="week-row">' + weekHtml + '</ol></section>';
    outlet.appendChild(root);

    root.querySelector('[data-action="edit-goal"]').addEventListener('click', openGoal);
  }

  function openGoal() {
    var ui = SSP.ui, st = SSP.streak;
    var m = ui.modal({
      title: t('เป้าหมายการเรียนรายวัน'),
      body: '<form class="stack" novalidate>' +
        '<div class="field"><label for="goal-min">' + t((_t('นาทีโฟกัสต่อวัน (') + '{a}–{b})'), { a: st.MIN_GOAL, b: st.MAX_GOAL }) + '</label>' +
          '<input class="input" id="goal-min" name="minutes" type="number" inputmode="numeric" min="' + st.MIN_GOAL + '" max="' + st.MAX_GOAL + '" step="5" value="' + st.goal() + '" required></div>' +
        '<p class="field-hint">' + t('เปลี่ยนเป้าแล้ว streak จะคำนวณใหม่จากประวัติทั้งหมดด้วยเป้าใหม่') + '</p>' +
        '<div class="form-actions"><button type="button" class="btn" data-close>' + t('ยกเลิก') + '</button><button type="submit" class="btn btn-primary">' + t('บันทึก') + '</button></div></form>'
    });
    var form = m.el.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = Number(form.elements.minutes.value);
      if (!Number.isInteger(v) || v < st.MIN_GOAL || v > st.MAX_GOAL) {
        ui.showErrors(form, { minutes: t((_t('ใส่จำนวนเต็ม ') + '{a}–{b} ' + _t('นาที')), { a: st.MIN_GOAL, b: st.MAX_GOAL }) });
        ui.flashError(form.querySelector('[type="submit"]'));
        return;
      }
      st.setGoal(v);
      m.close();
      ui.toast(t('บันทึกเป้าหมายแล้ว'), 'success');
      if (SSP.app.updateStreakNav) SSP.app.updateStreakNav();
      SSP.router.refresh();
    });
  }

  SSP.router.register('streak', { title: 'Streak', render: render });
  SSP.streakUI = { flameSvg: flameSvg };
})();
