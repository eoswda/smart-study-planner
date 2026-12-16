/* ai.js — ฟีเจอร์ AI
 *
 * - GeminiProvider: AI จริง (Gemini ผ่าน Firebase AI Logic) ใช้เมื่อเปิดผ่านเว็บ และตั้งค่า RECAPTCHA_SITE_KEY แล้ว
 *   ไม่มี API key ในโค้ด — Firebase ตรวจสิทธิ์ด้วย App Check (reCAPTCHA v3) แทน
 * - MockProvider: ข้อมูลจำลอง ใช้เมื่อเปิดผ่าน file:// ยังไม่ตั้งค่า หรือเรียก AI จริงไม่สำเร็จ
 *
 * AIProvider คือ "สัญญา" (interface) ที่ผู้ให้บริการ AI ทุกเจ้าต้องมี 3 เมธอด คืนค่าเป็น Promise
 *   summarize(text)              → Promise<{ summary: string, bullets: string[] }>
 *   generateQuiz(topic, n)       → Promise<{ question: string, choices: string[], answer: number }[]>
 *   generateFlashcards(text)     → Promise<{ front: string, back: string }[]>
 *
 *   extractText(base64, mimeType)  → Promise<string>   (อ่านข้อความจาก PDF — มีเฉพาะ AI จริง)
 *
 * ห้ามใส่ API key ในโค้ดฝั่งเบราว์เซอร์
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});

  /** site key ของ reCAPTCHA v3 (ค่าสาธารณะ ไม่ใช่รหัสลับ) — เว้นว่าง = ใช้ MockProvider */
  var RECAPTCHA_SITE_KEY = '6LdxW0kuAAAAAFQeTWUp7W5FbQm5AFw30OnQJmIb';
  /** รุ่นของ Gemini ที่ใช้ (ฟรีบนแพ็กเกจ Spark และอ่าน PDF ได้) */
  var GEMINI_MODEL = 'gemini-3.8-flash';
  var SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';

  /** เปิด AI จริงเมื่อเปิดผ่านเว็บและตั้ง site key แล้ว */
  var AI_ENABLED = location.protocol !== 'file:' && !!RECAPTCHA_SITE_KEY;

  /** คลาสฐาน: ผู้ให้บริการทุกเจ้าต้อง override ทั้ง 3 เมธอด */
  function AIProvider() {}
  AIProvider.prototype.summarize = function (text) { return Promise.reject(new Error('summarize() ยังไม่ได้ implement')); };
  AIProvider.prototype.generateQuiz = function (topic, n) { return Promise.reject(new Error('generateQuiz() ยังไม่ได้ implement')); };
  AIProvider.prototype.generateFlashcards = function (text) { return Promise.reject(new Error('generateFlashcards() ยังไม่ได้ implement')); };
  AIProvider.prototype.extractText = function () { return Promise.reject(new Error('อ่าน PDF ได้เฉพาะเมื่อเชื่อม AI จริง')); };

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

  /* ---------------- GeminiProvider (AI จริง) ---------------- */

  function GeminiProvider() { AIProvider.call(this); this._ready = null; }
  GeminiProvider.prototype = Object.create(AIProvider.prototype);
  GeminiProvider.prototype.constructor = GeminiProvider;

  /** โหลด SDK แบบ dynamic import (ใช้ได้เฉพาะตอนเปิดผ่านเว็บ) แล้วเตรียม App Check + โมเดล */
  GeminiProvider.prototype.ready = function () {
    if (this._ready) return this._ready;
    this._ready = Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-app-check.js'), import(SDK + 'firebase-ai.js')])
      .then(function (m) {
        var appMod = m[0], ac = m[1], ai = m[2];
        if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
        var app = appMod.initializeApp(SSP.FIREBASE_CONFIG, 'ssp-ai');
        ac.initializeAppCheck(app, { provider: new ac.ReCaptchaV3Provider(RECAPTCHA_SITE_KEY), isTokenAutoRefreshEnabled: true });
        return { ai: ai.getAI(app, { backend: new ai.GoogleAIBackend() }), mod: ai };
      });
    return this._ready;
  };

  /** ส่ง prompt (และไฟล์ถ้ามี) แล้วรับผลเป็น JSON ตาม schema */
  GeminiProvider.prototype._json = function (prompt, makeSchema, filePart) {
    return this.ready().then(function (r) {
      var model = r.mod.getGenerativeModel(r.ai, {
        model: GEMINI_MODEL,
        generationConfig: { responseMimeType: 'application/json', responseSchema: makeSchema(r.mod.Schema) }
      });
      var req = filePart ? [prompt, filePart] : prompt;
      // ถ้าเซิร์ฟเวอร์ Gemini ยุ่ง (429/503) ลองใหม่สูงสุด 2 ครั้ง ห่าง 1.5 และ 3 วินาที
      function attempt(n) {
        return model.generateContent(req).catch(function (err) {
          var busy = /\b(429|503)\b|OVERLOADED|UNAVAILABLE/.test(String(err && err.message));
          if (!busy || n >= 2) throw err;
          return new Promise(function (res) { setTimeout(res, 1500 * (n + 1)); }).then(function () { return attempt(n + 1); });
        });
      }
      return attempt(0);
    }).then(function (res) { return JSON.parse(res.response.text()); });
  };

  var TH = 'ตอบเป็นภาษาไทย สำหรับนักเรียนมัธยมปลาย ';
  function clip(text, max) { text = String(text || ''); return text.length > max ? text.slice(0, max) : text; }

  GeminiProvider.prototype.summarize = function (text) {
    return this._json(TH + 'สรุปใจความสำคัญของเนื้อหาต่อไปนี้ ให้ summary เป็นย่อหน้าสั้น 2–3 ประโยค และ bullets เป็นประเด็นสำคัญ 3–6 ข้อ\n\n' + clip(text, 200000),
      function (S) { return S.object({ properties: { summary: S.string(), bullets: S.array({ items: S.string() }) } }); });
  };

  GeminiProvider.prototype.generateQuiz = function (topic, n) {
    n = n || 5;
    var cards = (topic && topic.cards) || [];
    var ctx = cards.length ? '\nใช้เนื้อหาจากบัตรคำเหล่านี้:\n' + cards.map(function (c) { return '- ' + c.front + ': ' + c.back; }).join('\n') : '';
    return this._json(TH + 'สร้างข้อสอบปรนัย ' + n + ' ข้อ แต่ละข้อมี 4 ตัวเลือก หัวข้อ "' + ((topic && topic.name) || '') + '" answer คือ index (0–3) ของตัวเลือกที่ถูก' + clip(ctx, 50000),
      function (S) { return S.array({ items: S.object({ properties: { question: S.string(), choices: S.array({ items: S.string() }), answer: S.integer() } }) }); })
      .then(function (qs) {
        return qs.filter(function (q) { return q.choices && q.choices.length >= 2 && q.answer >= 0 && q.answer < q.choices.length; }).slice(0, n);
      });
  };

  GeminiProvider.prototype.generateFlashcards = function (text) {
    return this._json(TH + 'สร้างบัตรคำ (flashcard) 5–10 ใบจากเนื้อหาต่อไปนี้ front เป็นคำถามหรือคำศัพท์สั้นๆ back เป็นคำตอบสั้นๆ\n\n' + clip(text, 200000),
      function (S) { return S.array({ items: S.object({ properties: { front: S.string(), back: S.string() } }) }); })
      .then(function (cards) { return cards.slice(0, 10); });
  };

  GeminiProvider.prototype.extractText = function (base64, mimeType) {
    return this._json('ถอดข้อความทั้งหมดในไฟล์นี้ออกมาเป็นข้อความธรรมดา คงภาษาเดิมไว้ ไม่ต้องสรุป',
      function (S) { return S.object({ properties: { text: S.string() } }); },
      { inlineData: { data: base64, mimeType: mimeType || 'application/pdf' } })
      .then(function (r) { return r.text || ''; });
  };

  /* ---------------- ตัวเลือกผู้ให้บริการ ---------------- */

  var mock = new MockProvider();
  var gemini = AI_ENABLED ? new GeminiProvider() : null;
  var warned = false;

  /** เรียก AI จริงก่อน ถ้าไม่สำเร็จจะใช้ข้อมูลจำลองแทนและแจ้งเตือน 1 ครั้ง */
  function withFallback(method) {
    return function () {
      var args = arguments;
      if (!gemini) return mock[method].apply(mock, args);
      return gemini[method].apply(gemini, args).catch(function (err) {
        console.error('AI จริงใช้ไม่ได้', err);
        if (method === 'extractText') throw err;
        if (!warned && SSP.ui && SSP.ui.toast) { warned = true; SSP.ui.toast('เรียก AI จริงไม่สำเร็จ จึงแสดงผลแบบตัวอย่างแทน', 'error'); }
        return mock[method].apply(mock, args);
      });
    };
  }

  SSP.AI = {
    AI_ENABLED: AI_ENABLED,
    AIProvider: AIProvider,
    MockProvider: MockProvider,
    GeminiProvider: GeminiProvider,
    /** ผู้ให้บริการที่ใช้งานอยู่ — AI จริงพร้อมสำรองเป็นข้อมูลจำลอง */
    provider: {
      summarize: withFallback('summarize'),
      generateQuiz: withFallback('generateQuiz'),
      generateFlashcards: withFallback('generateFlashcards'),
      extractText: withFallback('extractText')
    },
    /** ป้ายที่ต้องแสดงทุกจุดที่เป็น AI */
    LABEL: AI_ENABLED ? 'AI · Gemini' : 'AI · ตัวอย่าง'
  };
})();
