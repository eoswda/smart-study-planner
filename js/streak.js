/* streak.js — Streak และภารกิจรายวัน
 *
 * Streak: วันไหนเวลาโฟกัส Pomodoro รวม ≥ เป้าหมายรายวัน (ค่าเริ่มต้น 30 นาที) = "จุดไฟ"
 *   - คำนวณจากประวัติ Pomodoro ที่มีอยู่ (Store 'sessions') ไม่สร้างแหล่งข้อมูลใหม่
 *   - นับวันตามเวลาท้องถิ่นของเครื่อง (M.dayKey)
 *   - วันนี้ถ้ายังไม่ถึงเป้า ยังไม่ถือว่าขาด จนกว่าจะผ่านเที่ยงคืน
 * ภารกิจรายวัน: สุ่ม 3 ข้อจาก 7 ข้อ โดยใช้วันที่เป็น seed (ผลเดิมทั้งวัน) ตรวจความคืบหน้าจากข้อมูลจริง
 *   ภารกิจไม่เกี่ยวกับเงื่อนไข streak
 *
 * ข้อมูลใหม่ที่เก็บ: 'streakGoal' (เป้านาที/วัน), 'streakCelebrated' (วันที่ฉลองไปแล้ว)
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
  var M = SSP.math;
  var DEFAULT_GOAL = 30, MIN_GOAL = 5, MAX_GOAL = 240;
  var MILESTONES = [3, 7, 14, 30, 60, 100];

  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function startOfDay(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }

  function goal() {
    var g = Number(SSP.Store.get('streakGoal', DEFAULT_GOAL));
    return g >= MIN_GOAL && g <= MAX_GOAL ? Math.round(g) : DEFAULT_GOAL;
  }
  function setGoal(min) { SSP.Store.set('streakGoal', Math.round(min)); }

  /** นาทีโฟกัสรวมต่อวัน { 'YYYY-MM-DD': นาที } */
  function minutesByDay(sessions) {
    var by = {};
    (sessions || SSP.data.list('sessions')).forEach(function (s) {
      var k = M.dayKey(s.start);
      by[k] = (by[k] || 0) + (Number(s.minutes) || 0);
    });
    return by;
  }

  /**
   * สรุปสถานะ streak ณ เวลา now
   * @returns {{goal, today, todayMinutes, todayLit, current, longest, state, remaining, next, week}}
   *   state: 'lit' (วันนี้จุดแล้ว) | 'pending' (วันนี้ยังไม่จุด แต่ streak ยังไม่ขาด) | 'out' (ไฟดับ) | 'new' (ยังไม่เคยจุด)
   */
  function compute(now) {
    now = now || new Date();
    var g = goal();
    var by = minutesByDay();
    var todayKey = M.dayKey(now);
    var lit = function (d) { return (by[M.dayKey(d)] || 0) >= g; };
    var todayLit = lit(now);

    // streak ปัจจุบัน: นับย้อนจากวันนี้ (ถ้าจุดแล้ว) หรือจากเมื่อวาน (ถ้าวันนี้ยังไม่จุด)
    var current = 0;
    var d = todayLit ? startOfDay(now) : addDays(startOfDay(now), -1);
    while (lit(d)) { current++; d = addDays(d, -1); }

    // streak นานที่สุด: ไล่ทุกวันตั้งแต่วันแรกที่มีประวัติจนถึงวันนี้
    var keys = Object.keys(by).sort();
    var longest = 0, run = 0;
    if (keys.length) {
      var p = keys[0].split('-');
      for (var day = new Date(+p[0], +p[1] - 1, +p[2]); day <= now; day = addDays(day, 1)) {
        if (lit(day)) { run++; if (run > longest) longest = run; }
        else if (M.dayKey(day) !== todayKey) run = 0;   // วันนี้ยังไม่จบ ไม่ตัด streak
      }
    }

    var everLit = longest > 0;
    var state = todayLit ? 'lit' : current > 0 ? 'pending' : everLit ? 'out' : 'new';
    var next = MILESTONES.filter(function (m) { return m > current; })[0] || null;

    // แถวสัปดาห์นี้ (จันทร์–อาทิตย์)
    var monday = addDays(startOfDay(now), -((now.getDay() + 6) % 7));
    var week = [];
    for (var i = 0; i < 7; i++) {
      var wd = addDays(monday, i), k = M.dayKey(wd);
      var st = k === todayKey ? (todayLit ? 'today-lit' : 'today') : k > todayKey ? 'future' : lit(wd) ? 'lit' : 'out';
      week.push({ key: k, date: wd, minutes: by[k] || 0, state: st });
    }

    var todayMinutes = by[todayKey] || 0;
    return {
      goal: g, today: todayKey, todayMinutes: todayMinutes, todayLit: todayLit,
      current: current, longest: Math.max(longest, current), state: state,
      remaining: Math.max(0, g - todayMinutes), next: next, nextIn: next ? next - current : 0, week: week
    };
  }

  /* ---------------- ฉลองครั้งแรกของวัน ---------------- */
  var lastLit = null, lastCount = null, unwatch = null;
  /** เรียกเมื่อมี session ใหม่: ถ้าวันนี้เพิ่งจุดไฟ แสดง toast ฉลองวันละครั้ง แล้วอัปเดตตัวเลขในเมนู */
  function onSessionsChanged() {
    var s = compute();
    if (s.todayLit && lastLit === false && SSP.Store.get('streakCelebrated', null) !== s.today) {
      SSP.Store.set('streakCelebrated', s.today);
      SSP.ui.toast(SSP.t('🔥 จุดไฟวันนี้แล้ว! Streak {n} วันต่อเนื่อง', { n: s.current }), 'success');
    }
    lastLit = s.todayLit;
    if (SSP.app && SSP.app.updateStreakNav) SSP.app.updateStreakNav(s);
    if (SSP.router.currentName() === 'streak') SSP.router.refresh();
  }
  /** ผูกกับ Pomodoro: ทำงานเมื่อจำนวนรอบที่จบเปลี่ยน */
  function watch() {
    lastLit = compute().todayLit;
    if (!SSP.pomodoro) return;
    lastCount = SSP.pomodoro.get().count || 0;
    if (unwatch) unwatch();
    unwatch = SSP.pomodoro.subscribe(function (st) {
      var c = st.count || 0;
      if (c === lastCount) return;
      lastCount = c;
      onSessionsChanged();
    });
  }

  /* =========================================================
     ภารกิจรายวัน
     ========================================================= */
  function isToday(iso, todayKey) { return !!iso && M.dayKey(iso) === todayKey; }

  /** แต่ละภารกิจคืนค่า { done: จำนวนที่ทำแล้ว, target } จากข้อมูลจริง */
  var MISSIONS = [
    { id: 'focus1', icon: 'clock', title: 'โฟกัสครบ 1 รอบ Pomodoro', target: 1, count: function (k) { return SSP.data.list('sessions').filter(function (s) { return isToday(s.start, k); }).length; } },
    { id: 'focus3', icon: 'clock', title: 'โฟกัสครบ 3 รอบ', target: 3, count: function (k) { return SSP.data.list('sessions').filter(function (s) { return isToday(s.start, k); }).length; } },
    { id: 'task1', icon: 'tasks', title: 'ติ๊กงานเสร็จ 1 ชิ้น', target: 1, count: function (k) { return SSP.data.list('tasks').filter(function (t) { return t.done && isToday(t.doneAt, k); }).length; } },
    { id: 'cards10', icon: 'cards', title: 'ทบทวน flashcard 10 ใบ', target: 10, count: function (k) {
      return SSP.data.list('cards').reduce(function (a, c) { return a + (c.history || []).filter(function (h) { return isToday(h.at, k); }).length; }, 0);
    } },
    { id: 'quiz1', icon: 'brain', title: 'ทำ quiz 1 ชุด', target: 1, count: function (k) {
      return SSP.data.list('topics').reduce(function (a, t) { return a + (t.history || []).filter(function (h) { return isToday(h.at, k) && h.score !== undefined; }).length; }, 0);
    } },
    { id: 'due1', icon: 'reset', title: 'ทบทวนหัวข้อที่ถึงรอบตามเส้นโค้งการลืม 1 หัวข้อ', target: 1, count: function (k) {
      var rStar = SSP.data.settings().rStar;
      return SSP.data.list('topics').filter(function (t) {
        var h = t.history || [];
        return h.some(function (e, i) {
          if (!isToday(e.at, k) || i === 0) return false;
          var prev = h[i - 1], S = e.Sbefore !== undefined ? e.Sbefore : prev.S;
          return M.nextReviewDate(prev.at, S, rStar).getTime() <= new Date(e.at).getTime();   // ตอนทบทวนถึงรอบแล้ว
        });
      }).length;
    } },
    { id: 'slot1', icon: 'plan', title: 'เพิ่มคาบเรียนในตารางแผน 1 คาบ', target: 1, count: function (k) {
      var plan = SSP.Store.get('plan', { slots: [] });
      return (plan.slots || []).filter(function (s) { return isToday(s.createdAt, k); }).length;
    } }
  ];

  /** ตัวสุ่มที่ใช้วันที่เป็น seed (ผลเดิมตลอดวัน) */
  function seeded(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  }

  /** ภารกิจ 3 ข้อของวันนี้ พร้อมความคืบหน้า */
  function missions(now) {
    var k = M.dayKey(now || new Date());
    var rnd = seeded('ssp-missions-' + k);
    var pool = MISSIONS.slice();
    for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
    return pool.slice(0, 3).map(function (m) {
      var done = Math.min(m.target, m.count(k));
      return { id: m.id, icon: m.icon, title: m.title, target: m.target, done: done, complete: done >= m.target };
    });
  }

  SSP.streak = {
    DEFAULT_GOAL: DEFAULT_GOAL, MIN_GOAL: MIN_GOAL, MAX_GOAL: MAX_GOAL, MILESTONES: MILESTONES,
    goal: goal, setGoal: setGoal, minutesByDay: minutesByDay, compute: compute,
    missions: missions, watch: watch, onSessionsChanged: onSessionsChanged
  };
})();
