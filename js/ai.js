/* ai.js — ฟีเจอร์ AI (ตอนนี้เป็นข้อมูลจำลอง / mock ทั้งหมด)
 *
 * AIProvider คือ "สัญญา" (interface) ที่ผู้ให้บริการ AI ทุกเจ้าต้องมี 3 เมธอด คืนค่าเป็น Promise
 *   summarize(text)              → Promise<{ summary: string, bullets: string[] }>
 *   generateQuiz(topic, n)       → Promise<{ question: string, choices: string[], answer: number }[]>
 *   generateFlashcards(text)     → Promise<{ front: string, back: string }[]>
 *
 * ตอนนี้ใช้ MockProvider (ไม่ส่งข้อมูลออกนอกเครื่อง) และตั้ง AI_ENABLED = false
 * ห้ามใส่ API key ในโค้ดฝั่งเบราว์เซอร์ — วิธีเชื่อม AI จริงอยู่ใน README.md
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});

  /** เปิด/ปิด AI จริง (false = ใช้ MockProvider) */
  var AI_ENABLED = false;

  /** คลาสฐาน: ผู้ให้บริการทุกเจ้าต้อง override ทั้ง 3 เมธอด */
  function AIProvider() {}
  AIProvider.prototype.summarize = function (text) { return Promise.reject(new Error('summarize() ยังไม่ได้ implement')); };
  AIProvider.prototype.generateQuiz = function (topic, n) { return Promise.reject(new Error('generateQuiz() ยังไม่ได้ implement')); };
  AIProvider.prototype.generateFlashcards = function (text) { return Promise.reject(new Error('generateFlashcards() ยังไม่ได้ implement')); };

  /** หน่วงเวลาจำลอง 800–1500ms */
  function fakeDelay() {
    var ms = 800 + Math.floor(Math.random() * 700);
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function sentences(text) {
    return String(text || '')
      .replace(/[#>*_`]/g, ' ')
      .split(/(?<=[.!?。])\s+|\n+/)
      .map(function (s) { return s.replace(/\s+/g, ' ').trim(); })
      .filter(function (s) { return s.length > 8; });
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /** MockProvider — คืนผลจำลองจากข้อความในเครื่อง ไม่เรียกเครือข่าย */
  function MockProvider() { AIProvider.call(this); }
  MockProvider.prototype = Object.create(AIProvider.prototype);
  MockProvider.prototype.constructor = MockProvider;

  MockProvider.prototype.summarize = function (text) {
    return fakeDelay().then(function () {
      var s = sentences(text);
      if (!s.length) return { summary: 'ไม่พบเนื้อหาที่สรุปได้ในไฟล์นี้', bullets: [] };
      return {
        summary: s.slice(0, 2).join(' '),
        bullets: s.slice(0, 5).map(function (x) { return x.length > 140 ? x.slice(0, 137) + '…' : x; })
      };
    });
  };

  /**
   * topic = { name, cards: [{front, back}] } — ถ้ามีการ์ดจะสร้างคำถามจากการ์ด
   * ถ้าไม่มีการ์ดจะใช้คำถามตัวอย่างทั่วไปเกี่ยวกับการทบทวน
   */
  MockProvider.prototype.generateQuiz = function (topic, n) {
    n = n || 5;
    return fakeDelay().then(function () {
      var cards = (topic && topic.cards) || [];
      if (cards.length >= 2) {
        return shuffle(cards).slice(0, n).map(function (c) {
          var wrong = shuffle(cards.filter(function (o) { return o.back !== c.back; })).slice(0, 3).map(function (o) { return o.back; });
          var choices = shuffle([c.back].concat(wrong));
          return { question: c.front, choices: choices, answer: choices.indexOf(c.back) };
        });
      }
      var name = (topic && topic.name) || 'หัวข้อนี้';
      var bank = [
        { q: 'ข้อใดเป็นแนวคิดหลักของ "' + name + '"', c: ['นิยามและหลักการสำคัญของหัวข้อ', 'ประวัติผู้แต่งตำรา', 'ราคาหนังสือ', 'จำนวนหน้าในบท'], a: 0 },
        { q: 'วิธีทบทวน "' + name + '" ที่ได้ผลที่สุดคือข้อใด', c: ['อ่านรอบเดียวก่อนสอบ', 'ทบทวนเป็นระยะตามเส้นโค้งการลืม', 'ไม่ทบทวนเลย', 'ท่องจำคืนก่อนสอบ'], a: 1 },
        { q: 'ถ้าทำแบบฝึกหัด "' + name + '" ผิด ควรทำอย่างไร', c: ['ข้ามไป', 'ลบทิ้ง', 'กลับไปดูหลักการแล้วลองใหม่', 'จำคำตอบ'], a: 2 },
        { q: 'ข้อใดช่วยให้จำ "' + name + '" ได้นานขึ้น', c: ['อ่านเร็วๆ', 'ทำ flashcard และทดสอบตัวเอง', 'ฟังเพลงเสียงดัง', 'อ่านแค่หัวข้อ'], a: 1 },
        { q: 'ก่อนเริ่มเรียน "' + name + '" ควรทำอะไร', c: ['ตั้งเป้าหมายและดูภาพรวมของบท', 'เปิดโซเชียล', 'ข้ามไปทำข้อสอบเลย', 'นอน'], a: 0 }
      ];
      return bank.slice(0, n).map(function (b) { return { question: b.q, choices: b.c, answer: b.a }; });
    });
  };

  MockProvider.prototype.generateFlashcards = function (text) {
    return fakeDelay().then(function () {
      var lines = String(text || '').split(/\n+/).map(function (l) { return l.replace(/^[-*#\d.\s]+/, '').trim(); }).filter(Boolean);
      var cards = [];
      lines.forEach(function (l) {
        var m = l.match(/^(.{2,80}?)\s*(?:[:：]|—|–| - | คือ )\s*(.{2,})$/);
        if (m) cards.push({ front: m[1].trim(), back: m[2].trim() });
      });
      if (!cards.length) {
        cards = sentences(text).slice(0, 5).map(function (s, i) {
          return { front: 'ใจความข้อที่ ' + (i + 1) + ' ของเนื้อหานี้คืออะไร', back: s };
        });
      }
      return cards.slice(0, 10);
    });
  };

  SSP.AI = {
    AI_ENABLED: AI_ENABLED,
    AIProvider: AIProvider,
    MockProvider: MockProvider,
    /** ผู้ให้บริการที่ใช้งานอยู่ (เปลี่ยนเป็นของจริงเมื่อ AI_ENABLED = true) */
    provider: new MockProvider(),
    /** ป้ายที่ต้องแสดงทุกจุดที่เป็น AI */
    LABEL: 'AI · ตัวอย่าง'
  };
})();
