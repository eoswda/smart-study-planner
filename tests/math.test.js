/* ทดสอบสูตรใน js/math.js ด้วย Node (ไม่ต้องติดตั้งอะไรเพิ่ม)
 * วิธีรัน:  node tests/math.test.js
 */
'use strict';
var assert = require('assert');
var M = require('../js/math.js');

var passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { console.error('  ✗ ' + name + '\n    ' + e.message); process.exitCode = 1; }
}
function near(actual, expected, eps, label) {
  assert.ok(Math.abs(actual - expected) < (eps || 1e-4), (label || '') + ' ได้ ' + actual + ' แต่ควรเป็น ' + expected);
}

console.log('สูตร 2: เส้นโค้งการลืม R(t) = R0·e^(−t/S)');
test('R(0) = 1', function () { assert.strictEqual(M.retention(0, 1), 1); assert.strictEqual(M.retention(0, 7.5), 1); });
test('R(S) ≈ 0.3679 (= e^-1)', function () { near(M.retention(1, 1), 0.3679); near(M.retention(6.25, 6.25), 0.3679); });
test('R(t) ลดลงเมื่อ t เพิ่ม', function () { assert.ok(M.retention(2, 3) < M.retention(1, 3)); });

console.log('สูตร 3: เวลาทบทวน t = −S·ln(R*)');
test('t(S=1, R*=0.7) ≈ 0.3567 วัน', function () { near(M.nextReviewDays(1, 0.7), 0.3567); });
test('t(S=2.5, R*=0.7) ≈ 0.8917 วัน', function () { near(M.nextReviewDays(2.5, 0.7), 0.8917); });
test('R(t) ที่เวลาทบทวนพอดี = R*', function () { var S = 6.25; near(M.retention(M.nextReviewDays(S, 0.7), S), 0.7); });
test('ปรับ S: ดี ×2.5, ยาก ×1.2, ลืม = 1', function () {
  assert.strictEqual(M.updateStrength(1, 'good'), 2.5);
  near(M.updateStrength(2.5, 'hard'), 3);
  assert.strictEqual(M.updateStrength(9, 'forget'), 1);
});
test('คะแนน Quiz → ระดับ (≥80 ดี, 50–79 ยาก, <50 ลืม)', function () {
  assert.strictEqual(M.ratingFromScore(80), 'good');
  assert.strictEqual(M.ratingFromScore(79), 'hard');
  assert.strictEqual(M.ratingFromScore(50), 'hard');
  assert.strictEqual(M.ratingFromScore(49), 'forget');
});

console.log('สูตร 1: ค่าเฉลี่ยถ่วงน้ำหนัก x̄_w = Σ(w·x)/Σw');
test('normalize เกณฑ์', function () {
  near(M.normalizeExamProximity(15), 0.75);
  near(M.normalizeExamProximity(90), 0);
  near(M.normalizeDifficulty(4), 0.75);
  near(M.normalizeCredit(30), 0.3);
});
// ชุดข้อมูลตัวอย่าง: คณิตศาสตร์ เหลือ 15 วัน ความยาก 4 น้ำหนักคะแนน 30%
// x = [0.75, 0.75, 0.30], w = [0.5, 0.3, 0.2]
// x̄_w = (0.5·0.75 + 0.3·0.75 + 0.2·0.30) / 1.0 = (0.375 + 0.225 + 0.06) / 1 = 0.66
test('x̄_w ของวิชาตัวอย่าง (15 วัน, ยาก 4, 30%) = 0.66', function () {
  var r = M.priorityScore({ difficulty: 4, creditPercent: 30 }, 15, M.DEFAULT_WEIGHTS);
  near(r.score, 0.66);
});
test('weightedMean หารด้วย Σw เมื่อ Σw ≠ 1', function () { near(M.weightedMean([1, 0], [2, 2]), 0.5); });
test('แบ่งเวลา 180 นาทีตามสัดส่วน 0.66 : 0.33 : 0.11 รวมเท่าเดิม', function () {
  var out = M.allocateByScore([{ id: 'a', score: 0.66 }, { id: 'b', score: 0.33 }, { id: 'c', score: 0.11 }], 180, 5);
  assert.strictEqual(out.a + out.b + out.c, 180);
  assert.ok(out.a > out.b && out.b > out.c);
});

console.log('สถิติ');
test('streak นับวันต่อเนื่อง', function () {
  assert.strictEqual(M.streak(['2026-12-14', '2026-12-15', '2026-12-16'], '2026-12-16'), 3);
  assert.strictEqual(M.streak(['2026-12-14', '2026-12-15'], '2026-12-16'), 2);
  assert.strictEqual(M.streak(['2026-12-13'], '2026-12-16'), 0);
});

console.log('\nผ่าน ' + passed + ' ข้อ' + (process.exitCode ? ' (มีข้อที่ไม่ผ่าน)' : ' ทั้งหมด'));
