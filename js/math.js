/* math.js — สูตรคณิตศาสตร์ทั้งหมดของโครงงาน (pure functions)
 * ไม่มีการอ่าน/เขียน DOM หรือ storage ในไฟล์นี้ จึงทดสอบด้วย Node ได้:
 *     node tests/math.test.js
 *
 * สูตรที่ใช้ (จากรายงานโครงงาน ห้ามเปลี่ยน)
 *  1) ค่าเฉลี่ยเลขคณิตถ่วงน้ำหนัก   x̄_w = Σ(w_i · x_i) / Σ w_i
 *  2) เส้นโค้งการลืม (เอกซ์โพเนนเชียล)   R(t) = R₀ · e^(−t/S)
 *  3) เวลาทบทวนครั้งถัดไป (ลอการิทึมธรรมชาติ)   t = −S · ln(R*)
 */
(function (root) {
  'use strict';

  var DAY_MS = 24 * 60 * 60 * 1000;

  /** น้ำหนักเริ่มต้นของเกณฑ์ (ปรับได้ในหน้าตั้งค่า) */
  var DEFAULT_WEIGHTS = { exam: 0.5, difficulty: 0.3, credit: 0.2 };
  /** เกณฑ์ความจำเริ่มต้น R* */
  var DEFAULT_R_STAR = 0.7;
  /** ความแข็งแรงของความจำเริ่มต้น S (วัน) */
  var INITIAL_S = 1;
  /** ตัวคูณปรับ S หลังทบทวน */
  var S_MULTIPLIER = { good: 2.5, hard: 1.2 };

  /**
   * จำกัดค่าให้อยู่ในช่วง [min, max]
   * @param {number} v @param {number} min @param {number} max @returns {number}
   */
  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  /**
   * ปัดทศนิยม
   * @param {number} v @param {number} [digits=2] @returns {number}
   */
  function round(v, digits) {
    var p = Math.pow(10, digits === undefined ? 2 : digits);
    return Math.round(v * p) / p;
  }

  /**
   * จำนวนวันที่เหลือจาก now ถึง target (ไม่ติดลบ ปัดขึ้นเป็นจำนวนวันเต็ม)
   * @param {Date|string|number} target @param {Date|string|number} [now] @returns {number}
   */
  function daysUntil(target, now) {
    var t = new Date(target).getTime();
    var n = now === undefined ? Date.now() : new Date(now).getTime();
    return Math.max(0, Math.ceil((t - n) / DAY_MS));
  }

  /**
   * จำนวนวัน (ทศนิยม) ระหว่างสองเวลา  b − a
   * @param {Date|string|number} a @param {Date|string|number} b @returns {number}
   */
  function daysBetween(a, b) { return (new Date(b).getTime() - new Date(a).getTime()) / DAY_MS; }

  /* ---------------- สูตร 1: ค่าเฉลี่ยเลขคณิตถ่วงน้ำหนัก ---------------- */

  /**
   * normalize ความใกล้วันสอบ:  x = 1 − min(วันที่เหลือ, 60)/60
   * @param {number} daysLeft จำนวนวันที่เหลือก่อนสอบ @returns {number} 0–1
   */
  function normalizeExamProximity(daysLeft) { return 1 - Math.min(Math.max(daysLeft, 0), 60) / 60; }

  /**
   * normalize ความยาก (1–5):  x = (ค่า − 1)/4
   * @param {number} level 1–5 @returns {number} 0–1
   */
  function normalizeDifficulty(level) { return (clamp(level, 1, 5) - 1) / 4; }

  /**
   * normalize น้ำหนักคะแนนของวิชา (%):  x = ค่า/100
   * @param {number} percent 0–100 @returns {number} 0–1
   */
  function normalizeCredit(percent) { return clamp(percent, 0, 100) / 100; }

  /**
   * ค่าเฉลี่ยเลขคณิตถ่วงน้ำหนัก  x̄_w = Σ(w_i · x_i) / Σ w_i
   * @param {number[]} values ค่า x_i @param {number[]} weights น้ำหนัก w_i
   * @returns {number} ถ้า Σw = 0 คืน 0
   */
  function weightedMean(values, weights) {
    var num = 0, den = 0;
    for (var i = 0; i < values.length; i++) { num += weights[i] * values[i]; den += weights[i]; }
    return den === 0 ? 0 : num / den;
  }

  /**
   * คะแนนความสำคัญของวิชา (ใช้สูตร 1)
   * @param {{difficulty:number, creditPercent:number}} subject
   * @param {number} daysLeft วันที่เหลือก่อนสอบ (ไม่มีวันสอบให้ส่ง Infinity)
   * @param {{exam:number, difficulty:number, credit:number}} [weights]
   * @returns {{x:{exam:number,difficulty:number,credit:number}, w:{exam:number,difficulty:number,credit:number}, score:number}}
   */
  function priorityScore(subject, daysLeft, weights) {
    var w = weights || DEFAULT_WEIGHTS;
    var x = {
      exam: normalizeExamProximity(isFinite(daysLeft) ? daysLeft : 60),
      difficulty: normalizeDifficulty(subject.difficulty),
      credit: normalizeCredit(subject.creditPercent)
    };
    var score = weightedMean([x.exam, x.difficulty, x.credit], [w.exam, w.difficulty, w.credit]);
    return { x: x, w: { exam: w.exam, difficulty: w.difficulty, credit: w.credit }, score: score };
  }

  /**
   * แบ่งเวลาตามสัดส่วนคะแนน  นาทีของวิชา i = round(score_i / Σscore × นาทีทั้งหมด)
   * ใช้วิธีเศษเหลือมากสุด (largest remainder) เพื่อให้ผลรวมเท่ากับนาทีทั้งหมดพอดี
   * @param {{id:string, score:number}[]} items @param {number} totalMinutes
   * @param {number} [step=1] ปัดเป็นทวีคูณของ step นาที
   * @returns {Object<string, number>} map id → นาที
   */
  function allocateByScore(items, totalMinutes, step) {
    step = step || 1;
    var out = {};
    var sum = items.reduce(function (s, it) { return s + Math.max(0, it.score); }, 0);
    if (!items.length || sum <= 0 || totalMinutes <= 0) { items.forEach(function (it) { out[it.id] = 0; }); return out; }
    var units = Math.floor(totalMinutes / step);
    var parts = items.map(function (it) {
      var exact = (Math.max(0, it.score) / sum) * units;
      return { id: it.id, base: Math.floor(exact), rem: exact - Math.floor(exact) };
    });
    var left = units - parts.reduce(function (s, p) { return s + p.base; }, 0);
    parts.slice().sort(function (a, b) { return b.rem - a.rem; }).forEach(function (p) { if (left > 0) { p.base++; left--; } });
    parts.forEach(function (p) { out[p.id] = p.base * step; });
    return out;
  }

  /* ---------------- สูตร 2: เส้นโค้งการลืม ---------------- */

  /**
   * ระดับความจำ  R(t) = R₀ · e^(−t/S)
   * @param {number} t จำนวนวันนับจากการทบทวนครั้งล่าสุด
   * @param {number} S ความแข็งแรงของความจำ (วัน)
   * @param {number} [R0=1] @returns {number} 0–1
   */
  function retention(t, S, R0) {
    if (R0 === undefined) R0 = 1;
    if (!(S > 0)) return 0;
    return R0 * Math.exp(-Math.max(0, t) / S);
  }

  /* ---------------- สูตร 3: เวลาทบทวนครั้งถัดไป ---------------- */

  /**
   * จำนวนวันจนถึงทบทวนครั้งถัดไป  t = −S · ln(R*)
   * @param {number} S ความแข็งแรงของความจำ (วัน) @param {number} [Rstar=0.7] เกณฑ์ความจำ
   * @returns {number} วัน (ทศนิยม)
   */
  function nextReviewDays(S, Rstar) {
    if (Rstar === undefined) Rstar = DEFAULT_R_STAR;
    return -S * Math.log(clamp(Rstar, 0.01, 0.99));
  }

  /**
   * วันเวลาที่ต้องทบทวนครั้งถัดไป = เวลาทบทวนล่าสุด + t
   * @param {Date|string|number} lastReview @param {number} S @param {number} [Rstar]
   * @returns {Date}
   */
  function nextReviewDate(lastReview, S, Rstar) {
    return new Date(new Date(lastReview).getTime() + nextReviewDays(S, Rstar) * DAY_MS);
  }

  /**
   * ปรับความแข็งแรงของความจำหลังทบทวน
   * จำได้ดี S ×= 2.5 | จำได้ยาก S ×= 1.2 | ลืม S = 1
   * @param {number} S @param {'good'|'hard'|'forget'} rating @returns {number}
   */
  function updateStrength(S, rating) {
    if (rating === 'good') return S * S_MULTIPLIER.good;
    if (rating === 'hard') return S * S_MULTIPLIER.hard;
    return INITIAL_S;
  }

  /**
   * แปลงคะแนน Quiz (%) เป็นระดับการจำ  ≥80 ดี | 50–79 ยาก | <50 ลืม
   * @param {number} percent @returns {'good'|'hard'|'forget'}
   */
  function ratingFromScore(percent) {
    if (percent >= 80) return 'good';
    if (percent >= 50) return 'hard';
    return 'forget';
  }

  /* ---------------- สถิติพื้นฐาน ---------------- */

  /**
   * จำนวนวันต่อเนื่อง (streak) ที่มีการเรียน นับย้อนจากวันนี้
   * ถ้าวันนี้ยังไม่ได้เรียน เริ่มนับจากเมื่อวาน
   * @param {string[]} dayKeys วันที่มีการเรียน รูปแบบ YYYY-MM-DD
   * @param {string} todayKey วันนี้ รูปแบบ YYYY-MM-DD @returns {number}
   */
  function streak(dayKeys, todayKey) {
    var set = {};
    dayKeys.forEach(function (k) { set[k] = true; });
    var d = new Date(todayKey + 'T00:00:00');
    if (!set[todayKey]) d.setDate(d.getDate() - 1);
    var n = 0;
    while (set[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  /**
   * แปลงวันที่เป็น key YYYY-MM-DD ตามเวลาท้องถิ่น
   * @param {Date|string|number} date @returns {string}
   */
  function dayKey(date) {
    var d = new Date(date);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  var api = {
    DAY_MS: DAY_MS,
    DEFAULT_WEIGHTS: DEFAULT_WEIGHTS,
    DEFAULT_R_STAR: DEFAULT_R_STAR,
    INITIAL_S: INITIAL_S,
    S_MULTIPLIER: S_MULTIPLIER,
    clamp: clamp,
    round: round,
    daysUntil: daysUntil,
    daysBetween: daysBetween,
    normalizeExamProximity: normalizeExamProximity,
    normalizeDifficulty: normalizeDifficulty,
    normalizeCredit: normalizeCredit,
    weightedMean: weightedMean,
    priorityScore: priorityScore,
    allocateByScore: allocateByScore,
    retention: retention,
    nextReviewDays: nextReviewDays,
    nextReviewDate: nextReviewDate,
    updateStrength: updateStrength,
    ratingFromScore: ratingFromScore,
    streak: streak,
    dayKey: dayKey
  };

  if (root) { root.SSP = root.SSP || {}; root.SSP.math = api; }
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : null);
