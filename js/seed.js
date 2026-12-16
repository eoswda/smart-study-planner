/* seed.js — ข้อมูลตัวอย่างสำหรับ "เข้าใช้บัญชีตัวอย่าง"
 * 4 วิชา, 3 การสอบ, งาน 8 ชิ้น, ประวัติ Pomodoro 14 วันย้อนหลัง, หัวข้อ 6 หัวข้อ, flashcard 12 ใบ
 * วันที่ทั้งหมดคิดจาก "วันนี้" เพื่อให้กราฟและปฏิทินมีข้อมูลเสมอตอนเดโม
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});

  function seeded(seed) { // ตัวสุ่มแบบกำหนดค่าเริ่มได้ (ผลเหมือนเดิมทุกครั้ง)
    var s = seed;
    return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  }
  function at(daysFromToday, hh, mm) {
    var d = new Date();
    d.setHours(hh || 0, mm || 0, 0, 0);
    d.setDate(d.getDate() + daysFromToday);
    return d;
  }
  function dateKey(daysFromToday) { return SSP.math.dayKey(at(daysFromToday)); }

  function load() {
    var Store = SSP.Store;
    var rnd = seeded(42);

    var subjects = [
      { id: 'sub_math', name: 'คณิตศาสตร์', difficulty: 4, creditPercent: 30 },
      { id: 'sub_phys', name: 'ฟิสิกส์', difficulty: 5, creditPercent: 25 },
      { id: 'sub_eng', name: 'ภาษาอังกฤษ', difficulty: 2, creditPercent: 20 },
      { id: 'sub_bio', name: 'ชีววิทยา', difficulty: 3, creditPercent: 25 }
    ];

    var exams = [
      { id: 'ex_1', subjectId: 'sub_math', title: 'สอบกลางภาค คณิตศาสตร์', at: at(6, 9, 0).toISOString() },
      { id: 'ex_2', subjectId: 'sub_phys', title: 'สอบย่อย ฟิสิกส์ บทที่ 3', at: at(13, 13, 0).toISOString() },
      { id: 'ex_3', subjectId: 'sub_eng', title: 'สอบปลายภาค ภาษาอังกฤษ', at: at(27, 9, 30).toISOString() }
    ];

    var now = new Date().toISOString();
    var tasks = [
      { title: 'ทำแบบฝึกหัดลิมิต ชุดที่ 2', subjectId: 'sub_math', due: dateKey(1), priority: 'high', done: false },
      { title: 'สรุปสูตรอนุพันธ์ลงสมุด', subjectId: 'sub_math', due: dateKey(3), priority: 'medium', done: false },
      { title: 'ทำโจทย์การเคลื่อนที่แนวตรง 20 ข้อ', subjectId: 'sub_phys', due: dateKey(2), priority: 'high', done: false },
      { title: 'ส่งรายงานการทดลองลูกตุ้มนาฬิกา', subjectId: 'sub_phys', due: dateKey(5), priority: 'medium', done: false },
      { title: 'ท่องคำศัพท์ Unit 5', subjectId: 'sub_eng', due: dateKey(0), priority: 'low', done: true },
      { title: 'เขียน essay เรื่อง My Future Career', subjectId: 'sub_eng', due: dateKey(8), priority: 'medium', done: false },
      { title: 'อ่านเรื่องการแบ่งเซลล์', subjectId: 'sub_bio', due: dateKey(-1), priority: 'medium', done: true },
      { title: 'วาดแผนภาพไมโทซิส', subjectId: 'sub_bio', due: dateKey(4), priority: 'low', done: false }
    ].map(function (t, i) {
      return Object.assign({ id: 'task_' + (i + 1), createdAt: now, doneAt: t.done ? at(0, 8, 0).toISOString() : null }, t);
    });

    // ประวัติ Pomodoro 14 วันย้อนหลัง (เว้นบางวันให้ streak ดูสมจริง)
    var sessions = [];
    var subIds = subjects.map(function (s) { return s.id; });
    var skip = { 11: true, 7: true };
    for (var d = 13; d >= 0; d--) {
      if (skip[d]) continue;
      var count = d === 0 ? 2 : 2 + Math.floor(rnd() * 4);
      var hour = 17;
      for (var i = 0; i < count; i++) {
        var start = at(-d, hour, Math.floor(rnd() * 20));
        var mins = 25;
        var end = new Date(start.getTime() + mins * 60000);
        sessions.push({ id: 'pom_' + d + '_' + i, start: start.toISOString(), end: end.toISOString(), minutes: mins, subjectId: subIds[Math.floor(rnd() * subIds.length)], taskId: null });
        hour += 1;
      }
    }

    // หัวข้อ (ความจำ) — มีทั้งที่ครบกำหนดทบทวนแล้วและยังไม่ครบ
    var topics = [
      { id: 'top_limit', subjectId: 'sub_math', name: 'ลิมิตของฟังก์ชัน', S: 6.25, lastReview: at(-3, 19).toISOString() },
      { id: 'top_deriv', subjectId: 'sub_math', name: 'อนุพันธ์เบื้องต้น', S: 2.5, lastReview: at(-2, 20).toISOString() },
      { id: 'top_motion', subjectId: 'sub_phys', name: 'การเคลื่อนที่แนวตรง', S: 3, lastReview: at(-1, 18).toISOString() },
      { id: 'top_vocab', subjectId: 'sub_eng', name: 'คำศัพท์ Unit 5', S: 15.625, lastReview: at(-4, 20).toISOString() },
      { id: 'top_cell', subjectId: 'sub_bio', name: 'การแบ่งเซลล์', S: 1, lastReview: at(-1, 21).toISOString() },
      { id: 'top_newton', subjectId: 'sub_phys', name: 'กฎของนิวตัน', S: 1, lastReview: null }
    ].map(function (t) { t.history = t.lastReview ? [{ at: t.lastReview, rating: 'good', S: t.S }] : []; return t; });

    var cardData = [
      ['top_limit', 'lim (x→2) ของ x² คือเท่าไร', '4'],
      ['top_limit', 'lim (x→0) ของ sin x / x', '1'],
      ['top_limit', 'ลิมิตมีค่าเมื่อใด', 'เมื่อลิมิตซ้ายเท่ากับลิมิตขวา'],
      ['top_deriv', 'อนุพันธ์ของ xⁿ', 'n·xⁿ⁻¹'],
      ['top_deriv', 'อนุพันธ์ของค่าคงตัว', '0'],
      ['top_deriv', 'อนุพันธ์ของ eˣ', 'eˣ'],
      ['top_motion', 'สูตร v = u + at ใช้เมื่อใด', 'เมื่อความเร่งคงตัว'],
      ['top_motion', 'หน่วยของความเร่ง', 'm/s²'],
      ['top_vocab', 'abundant', 'อุดมสมบูรณ์ มีมาก'],
      ['top_vocab', 'reluctant', 'ไม่เต็มใจ'],
      ['top_cell', 'ไมโทซิสได้เซลล์ลูกกี่เซลล์', '2 เซลล์ โครโมโซมเท่าเดิม'],
      ['top_cell', 'ไมโอซิสได้เซลล์ลูกกี่เซลล์', '4 เซลล์ โครโมโซมลดลงครึ่งหนึ่ง']
    ];
    var cards = cardData.map(function (c, i) {
      var reviewed = i % 3 !== 2;
      return { id: 'card_' + (i + 1), topicId: c[0], front: c[1], back: c[2], S: reviewed ? [1, 2.5, 1.2][i % 3] : 1, lastReview: reviewed ? at(-(i % 4), 19).toISOString() : null, createdAt: now };
    });

    var files = [{
      id: 'file_1', name: 'สรุปการแบ่งเซลล์.md', size: 612, kind: 'text', createdAt: now, summary: null,
      text: '# การแบ่งเซลล์\n\nการแบ่งเซลล์มี 2 แบบ คือ ไมโทซิส และ ไมโอซิส.\nไมโทซิส: การแบ่งเซลล์ที่ได้เซลล์ลูก 2 เซลล์ จำนวนโครโมโซมเท่าเดิม.\nไมโอซิส: การแบ่งเซลล์ที่ได้เซลล์ลูก 4 เซลล์ จำนวนโครโมโซมลดลงครึ่งหนึ่ง.\nอินเตอร์เฟส: ระยะเตรียมตัวก่อนแบ่งเซลล์ มีการจำลอง DNA.\nไมโทซิสพบในเซลล์ร่างกาย ส่วนไมโอซิสพบในการสร้างเซลล์สืบพันธุ์.'
    }];

    Store.set('subjects', subjects);
    Store.set('exams', exams);
    Store.set('tasks', tasks);
    Store.set('sessions', sessions);
    Store.set('topics', topics);
    Store.set('cards', cards);
    Store.set('files', files);
    Store.set('settings', SSP.defaults.settings());
    // ตารางแผนการเรียน สร้างด้วยฟังก์ชันจัดแผนอัตโนมัติ (ใช้สูตร x̄_w)
    Store.set('plan', { slots: SSP.planner.autoPlan(SSP.defaults.settings().dailyMinutes) });
  }

  SSP.seed = { load: load };
})();
