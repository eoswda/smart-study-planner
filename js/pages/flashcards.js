/* pages/flashcards.js — หัวข้อ, Flashcard, Quiz หลังเรียน
 * ทุกครั้งที่ทบทวน ปรับ S:  จำได้ดี S×2.5 | จำได้ยาก S×1.2 | ลืม S=1
 * Quiz: คะแนน ≥80% = ดี, 50–79% = ยาก, <50% = ลืม  (คำถามมาจาก AI mock)
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
  var _t = function (k, v) { return SSP.t(k, v); };   // ข้อความหน้าจอผ่าน i18n
  var cardTopicFilter = '';

  function topicById(id) { return SSP.data.list('topics').filter(function (t) { return t.id === id; })[0]; }
  function saveTopic(t) { SSP.data.save('topics', SSP.data.list('topics').map(function (x) { return x.id === t.id ? t : x; })); }

  /** แสดงการแทนค่าการปรับ S และวันทบทวนถัดไป */
  function strengthCalc(before, rating, after, rStar) {
    var ui = SSP.ui, M = SSP.math, n = ui.fmtNum;
    var rule = rating === 'good' ? ('S ' + _t('ใหม่ = S × 2.5 = ')) + n(before, 3) + ' × 2.5' : rating === 'hard' ? ('S ' + _t('ใหม่ = S × 1.2 = ')) + n(before, 3) + ' × 1.2' : _t('ลืม → S ใหม่ = 1');
    var t = M.nextReviewDays(after, rStar);
    return '<p class="calc-step">' + rule + ' = <span class="calc-result">' + n(after, 3) + (' ' + _t('วัน') + '</span></p>') +
      '<p class="calc-step">t = −S · ln(R*) = −' + n(after, 3) + ' × ln(' + rStar + ') = <span class="calc-result">' + n(t, 4) + (' ' + _t('วัน') + '</span> (') + n(t * 24, 1) + (' ' + _t('ชั่วโมง)') + '</p>');
  }

  /* =========================================================
     Quiz
     ========================================================= */
  var Quiz = {
    /** เปิด Quiz ของหัวข้อ  onDone() เรียกเมื่อบันทึกผลแล้ว */
    open: function (topicId, onDone) {
      var ui = SSP.ui, esc = ui.esc, M = SSP.math;
      var topic = topicById(topicId);
      if (!topic) return;
      var firstTime = !topic.lastReview;
      var m = ui.modal({
        title: (firstTime ? ('Quiz ' + _t('หลังเรียน: ')) : ('Quiz ' + _t('ทบทวน: '))) + topic.name,
        subtitle: aiNote(),
        wide: true,
        body: '<div data-quiz-body aria-busy="true">' + ('<p class="muted" style="margin-bottom:var(--space-2)">' + _t('กำลังสร้างคำถาม…') + '</p>') + ui.skeleton(5) + '</div>'
      });
      var bodyEl = m.el.querySelector('[data-quiz-body]');
      var cards = SSP.data.list('cards').filter(function (c) { return c.topicId === topicId; });
      SSP.AI.provider.generateQuiz({ name: topic.name, cards: cards }, 5).then(function (qs) {
        if (m.closed) return;
        bodyEl.setAttribute('aria-busy', 'false');
        showQuestions(qs);
      }).catch(function (err) {
        bodyEl.setAttribute('aria-busy', 'false');
        bodyEl.innerHTML = ('<p class="alert alert-error" role="alert">' + _t('สร้างคำถามไม่สำเร็จ: ')) + esc(err.message) + ('</p><div class="form-actions"><button type="button" class="btn" data-close>' + _t('ปิด') + '</button></div>');
      });

      function showQuestions(qs) {
        bodyEl.innerHTML = '<form class="stack" novalidate>' + qs.map(function (q, i) {
          return ('<fieldset class="quiz-q"><legend class="quiz-legend">' + _t('ข้อ ')) + (i + 1) + '. ' + esc(q.question) + '</legend>' +
            q.choices.map(function (c, j) {
              return '<label class="quiz-choice"><input type="radio" name="q' + i + '" value="' + j + '"><span class="wrap">' + esc(c) + '</span></label>';
            }).join('') + '</fieldset>';
        }).join('') +
          '<p class="field-error" data-quiz-err hidden></p>' +
          ('<div class="form-actions"><button type="button" class="btn" data-close>' + _t('ยกเลิก') + '</button><button type="submit" class="btn btn-primary">' + _t('ส่งคำตอบ') + '</button></div></form>');
        var form = bodyEl.querySelector('form');
        var first = form.querySelector('input');
        if (first) first.focus();
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var v = ui.formData(form);
          var missing = qs.map(function (q, i) { return v['q' + i] === undefined ? i + 1 : null; }).filter(Boolean);
          var err = form.querySelector('[data-quiz-err]');
          if (missing.length) {
            err.hidden = false;
            err.textContent = _t('ยังไม่ได้ตอบข้อ ') + missing.join(', ');
            form.querySelector('input[name="q' + (missing[0] - 1) + '"]').focus();
            return;
          }
          var correct = qs.filter(function (q, i) { return Number(v['q' + i]) === q.answer; }).length;
          var percent = correct / qs.length * 100;
          var rating = M.ratingFromScore(percent);
          var fresh = topicById(topicId);
          var before = fresh.lastReview ? fresh.S : M.INITIAL_S;
          var updated = SSP.memory.apply(fresh, rating, { score: Math.round(percent) });
          saveTopic(updated);
          showResult(qs, v, correct, percent, rating, before, updated);
          if (onDone) onDone();
        });
      }

      function showResult(qs, v, correct, percent, rating, before, updated) {
        var rStar = SSP.data.settings().rStar;
        var due = M.nextReviewDate(updated.lastReview, updated.S, rStar);
        var cls = rating === 'good' ? 'badge-success' : rating === 'hard' ? 'badge-warning' : 'badge-danger';
        bodyEl.innerHTML =
          '<div class="quiz-result" role="status"><p class="display-num">' + Math.round(percent) + '%</p>' +
          ('<p>' + _t('ตอบถูก ')) + correct + (' ' + _t('จาก ')) + qs.length + (' ' + _t('ข้อ ') + '<span class="badge ') + cls + '">' + SSP.memory.ratingLabel(rating) + '</span></p>' +
          ('<p class="muted">' + _t('ทบทวนครั้งถัดไป: ')) + ui.fmtDateLong(due) + (' ' + _t('เวลา ')) + ui.fmtTime(due) + (' ' + _t('น.') + '</p></div>') +
          ('<div class="calc-panel"><p class="calc-formula">' + _t('คะแนน → ระดับ: ') + '≥80% ' + _t('ดี · 50–79% ยาก · &lt;50% ลืม') + '</p>') +
            '<p class="calc-step">' + correct + '/' + qs.length + ' × 100 = ' + ui.fmtNum(percent, 1) + '% → ' + SSP.memory.ratingLabel(rating) + '</p>' +
            strengthCalc(before, rating, updated.S, rStar) + '</div>' +
          '<ol class="quiz-review">' + qs.map(function (q, i) {
            var ok = Number(v['q' + i]) === q.answer;
            return '<li class="' + (ok ? 'is-correct' : 'is-wrong') + '"><p class="wrap">' + (i + 1) + '. ' + esc(q.question) + '</p><p class="list-meta">' + (ok ? _t('ถูก') : _t('ผิด — คำตอบที่ถูก: ') + esc(q.choices[q.answer])) + '</p></li>';
          }).join('') + '</ol>' +
          ('<div class="form-actions"><button type="button" class="btn btn-primary" data-close>' + _t('เสร็จสิ้น') + '</button></div>');
        bodyEl.querySelector('[data-close]').focus();
      }
    }
  };
  function aiNote() { return SSP.ui.aiBadge() + ' <span class="muted">' + (SSP.AI.AI_ENABLED ? _t('คำถามสร้างโดย AI ควรตรวจความถูกต้องอีกครั้ง') : _t('คำถามจำลอง ยังไม่ได้เชื่อม AI จริง')) + '</span>'; }
  SSP.quiz = Quiz;

  /* =========================================================
     ฟอร์มหัวข้อ / การ์ด
     ========================================================= */
  function openTopicForm(topic) {
    var ui = SSP.ui, data = SSP.data;
    var isEdit = !!topic;
    var m = ui.modal({
      title: isEdit ? _t('แก้ไขหัวข้อ') : _t('เพิ่มหัวข้อ'),
      body: '<form class="form-grid" novalidate>' +
        ('<div class="field full"><label for="tp-name">' + _t('ชื่อหัวข้อ') + '</label><input class="input" id="tp-name" name="name" maxlength="80" value="') + ui.esc(topic ? topic.name : '') + ('" placeholder="' + _t('เช่น ลิมิตของฟังก์ชัน') + '" autofocus></div>') +
        ('<div class="field full"><label for="tp-sub">' + _t('วิชา') + '</label><select class="select" id="tp-sub" name="subjectId">') + data.subjectOptions(topic ? topic.subjectId : '', true) + '</select></div>' +
        ('<div class="form-actions full"><button type="button" class="btn" data-close>' + _t('ยกเลิก') + '</button><button type="submit" class="btn btn-primary">') + (isEdit ? _t('บันทึก') : _t('เพิ่มหัวข้อ')) + '</button></div></form>'
    });
    var form = m.el.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = ui.formData(form);
      if (!ui.showErrors(form, v.name.trim() ? {} : { name: _t('กรุณากรอกชื่อหัวข้อ') })) return;
      var list = data.list('topics');
      if (isEdit) list = list.map(function (t) { return t.id === topic.id ? Object.assign({}, t, { name: v.name.trim(), subjectId: v.subjectId || null }) : t; });
      else list.push({ id: SSP.Store.uid('top'), name: v.name.trim(), subjectId: v.subjectId || null, S: SSP.math.INITIAL_S, lastReview: null, history: [] });
      data.save('topics', list);
      m.close();
      ui.toast(isEdit ? _t('แก้ไขหัวข้อแล้ว') : (_t('เพิ่มหัวข้อแล้ว — เมื่อเรียนจบให้กด ') + '"' + _t('เรียนจบหัวข้อนี้') + '"'), 'success');
      SSP.router.refresh();
    });
  }

  function openCardForm(card, topicId) {
    var ui = SSP.ui, data = SSP.data, esc = ui.esc;
    var topics = data.list('topics');
    if (!topics.length) { ui.toast(_t('เพิ่มหัวข้อก่อน แล้วจึงสร้างการ์ด'), 'error'); return; }
    var isEdit = !!card;
    var sel = card ? card.topicId : topicId || cardTopicFilter || topics[0].id;
    var m = ui.modal({
      title: isEdit ? _t('แก้ไขการ์ด') : _t('สร้างการ์ด'),
      body: '<form class="form-grid" novalidate>' +
        ('<div class="field full"><label for="cd-topic">' + _t('หัวข้อ') + '</label><select class="select" id="cd-topic" name="topicId">') + topics.map(function (t) { return '<option value="' + esc(t.id) + '"' + (t.id === sel ? ' selected' : '') + '>' + esc(t.name) + '</option>'; }).join('') + '</select></div>' +
        ('<div class="field full"><label for="cd-front">' + _t('ด้านหน้า (คำถาม)') + '</label><textarea class="textarea" id="cd-front" name="front" maxlength="300" rows="3" autofocus>') + esc(card ? card.front : '') + '</textarea></div>' +
        ('<div class="field full"><label for="cd-back">' + _t('ด้านหลัง (คำตอบ)') + '</label><textarea class="textarea" id="cd-back" name="back" maxlength="500" rows="3">') + esc(card ? card.back : '') + '</textarea></div>' +
        ('<div class="form-actions full"><button type="button" class="btn" data-close>' + _t('ยกเลิก') + '</button><button type="submit" class="btn btn-primary">') + (isEdit ? _t('บันทึก') : _t('สร้างการ์ด')) + '</button></div></form>'
    });
    var form = m.el.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = ui.formData(form), errors = {};
      if (!v.front.trim()) errors.front = _t('กรุณากรอกด้านหน้า');
      if (!v.back.trim()) errors.back = _t('กรุณากรอกด้านหลัง');
      if (!ui.showErrors(form, errors)) return;
      var list = data.list('cards');
      if (isEdit) list = list.map(function (c) { return c.id === card.id ? Object.assign({}, c, { topicId: v.topicId, front: v.front.trim(), back: v.back.trim() }) : c; });
      else list.push({ id: SSP.Store.uid('card'), topicId: v.topicId, front: v.front.trim(), back: v.back.trim(), S: SSP.math.INITIAL_S, lastReview: null, createdAt: new Date().toISOString() });
      data.save('cards', list);
      m.close();
      ui.toast(isEdit ? _t('แก้ไขการ์ดแล้ว') : _t('สร้างการ์ดแล้ว'), 'success');
      SSP.router.refresh();
    });
  }

  /** สร้างการ์ดด้วย AI (mock) จากไฟล์ที่อัปโหลดหรือข้อความที่วาง */
  function openAIGenerate() {
    var ui = SSP.ui, data = SSP.data, esc = ui.esc;
    var topics = data.list('topics');
    if (!topics.length) { ui.toast(_t('เพิ่มหัวข้อก่อน แล้วจึงสร้างการ์ดด้วย AI'), 'error'); return; }
    var files = data.list('files').filter(function (f) { return f.kind === 'text'; });
    var m = ui.modal({
      title: _t('สร้างการ์ดด้วย AI'),
      subtitle: aiNote(),
      wide: true,
      body: '<form class="stack" data-src novalidate>' +
        (files.length ? ('<div class="field"><label for="ai-file">' + _t('ใช้เนื้อหาจากไฟล์') + '</label><select class="select" id="ai-file" name="fileId"><option value="">— ' + _t('วางข้อความเอง —') + '</option>') + files.map(function (f) { return '<option value="' + esc(f.id) + '">' + esc(f.name) + '</option>'; }).join('') + '</select></div>' : '') +
        ('<div class="field"><label for="ai-text">' + _t('ข้อความ') + '</label><textarea class="textarea" id="ai-text" name="text" rows="6" placeholder="' + _t('วางเนื้อหา เช่น  ไมโทซิส: การแบ่งเซลล์ที่ได้ 2 เซลล์') + '"></textarea><p class="field-hint">' + _t('บรรทัดรูปแบบ ') + '"' + _t('คำ: ความหมาย') + '" ' + _t('จะกลายเป็นการ์ด 1 ใบ') + '</p></div>') +
        ('<div class="field"><label for="ai-topic">' + _t('เพิ่มลงหัวข้อ') + '</label><select class="select" id="ai-topic" name="topicId">') + topics.map(function (t) { return '<option value="' + esc(t.id) + '"' + (t.id === cardTopicFilter ? ' selected' : '') + '>' + esc(t.name) + '</option>'; }).join('') + '</select></div>' +
        ('<div class="form-actions"><button type="button" class="btn" data-close>' + _t('ยกเลิก') + '</button><button type="submit" class="btn btn-primary">') + ui.icon('sparkle') + (_t('สร้างการ์ด') + '</button></div></form>') +
        '<div data-ai-out></div>'
    });
    var form = m.el.querySelector('[data-src]');
    var out = m.el.querySelector('[data-ai-out]');
    var fileSel = form.querySelector('#ai-file');
    if (fileSel) fileSel.addEventListener('change', function () {
      var f = files.filter(function (x) { return x.id === fileSel.value; })[0];
      form.elements.text.value = f ? f.text : '';
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = ui.formData(form);
      if (!ui.showErrors(form, v.text.trim() ? {} : { text: _t('ใส่ข้อความหรือเลือกไฟล์ก่อน') })) return;
      var btn = form.querySelector('[type="submit"]');
      ui.setLoading(btn, true);
      out.innerHTML = ('<div class="card" aria-busy="true" style="margin-top:var(--space-2a)"><p class="muted" style="margin-bottom:var(--space-2)">' + _t('กำลังสร้างการ์ด…') + '</p>') + ui.skeleton(4) + '</div>';
      SSP.AI.provider.generateFlashcards(v.text).then(function (cards) {
        ui.setLoading(btn, false);
        if (!cards.length) { out.innerHTML = ('<p class="alert alert-warning" role="alert">' + _t('ไม่พบเนื้อหาที่สร้างการ์ดได้ ลองใช้รูปแบบ ') + '"' + _t('คำ: ความหมาย') + '"</p>'); return; }
        out.innerHTML = ('<form class="stack" data-pick style="margin-top:var(--space-2a)"><div class="row-between"><p class="card-title">' + _t('ได้การ์ด ')) + cards.length + (' ' + _t('ใบ') + '</p>') + ui.aiBadge() + '</div><ul class="list">' + cards.map(function (c, i) {
          return '<li class="list-item"><label class="check"><input type="checkbox" name="c' + i + ('" checked aria-label="' + _t('เลือกการ์ด ')) + esc(c.front) + '"><span class="check-box">' + ui.icon('check') + '</span></label><div class="list-main"><p class="wrap">' + esc(c.front) + '</p><p class="list-meta wrap">' + esc(c.back) + '</p></div></li>';
        }).join('') + ('</ul><div class="form-actions"><button type="submit" class="btn btn-primary">' + _t('เพิ่มการ์ดที่เลือก') + '</button></div></form>');
        out.querySelector('[data-pick]').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var pv = ui.formData(ev.target);
          var list = data.list('cards');
          var added = 0;
          cards.forEach(function (c, i) {
            if (!pv['c' + i]) return;
            list.push({ id: SSP.Store.uid('card'), topicId: v.topicId, front: c.front, back: c.back, S: SSP.math.INITIAL_S, lastReview: null, createdAt: new Date().toISOString(), ai: true });
            added++;
          });
          data.save('cards', list);
          m.close();
          ui.toast(_t('เพิ่มการ์ด ') + added + (' ' + _t('ใบแล้ว')), 'success');
          SSP.router.refresh();
        });
        out.querySelector('input').focus();
      }).catch(function () { ui.setLoading(btn, false); ui.flashError(btn); out.innerHTML = ('<p class="alert alert-error" role="alert">' + _t('สร้างการ์ดไม่สำเร็จ ลองใหม่อีกครั้ง') + '</p>'); });
    });
  }

  /* =========================================================
     โหมดฝึก Flashcard (พลิกการ์ด + ให้คะแนนตัวเอง)
     ========================================================= */
  function openStudy(topicId) {
    var ui = SSP.ui, esc = ui.esc, M = SSP.math;
    var all = SSP.data.list('cards').filter(function (c) { return !topicId || c.topicId === topicId; });
    if (!all.length) { ui.toast(_t('หัวข้อนี้ยังไม่มีการ์ด'), 'error'); return; }
    // การ์ดที่ถึงรอบหรือยังไม่เคยทบทวนมาก่อน
    var queue = all.slice().sort(function (a, b) {
      var sa = SSP.memory.state(a), sb = SSP.memory.state(b);
      return (sa.learned ? sa.R : -1) - (sb.learned ? sb.R : -1);
    });
    var idx = 0, tally = { good: 0, hard: 0, forget: 0 };
    var t = topicId ? topicById(topicId) : null;
    var m = ui.modal({ title: _t('ฝึก Flashcard') + (t ? ': ' + t.name : ''), wide: true, body: '<div data-study></div>' });
    var box = m.el.querySelector('[data-study]');

    function show() {
      if (idx >= queue.length) {
        box.innerHTML = '<div class="quiz-result" role="status"><p class="display-num">' + queue.length + ('</p><p>' + _t('ทบทวนครบทุกใบแล้ว') + '</p>') +
          ('<p class="muted">' + _t('จำได้ดี ')) + tally.good + (' · ' + _t('จำได้ยาก ')) + tally.hard + (' · ' + _t('ลืม ')) + tally.forget + '</p></div>' +
          ('<div class="form-actions"><button type="button" class="btn btn-primary" data-close>' + _t('เสร็จสิ้น') + '</button></div>');
        box.querySelector('[data-close]').focus();
        SSP.router.refresh();
        return;
      }
      var c = queue[idx];
      var st = SSP.memory.state(c);
      box.innerHTML =
        ('<p class="muted tabular" style="margin-bottom:var(--space-2)">' + _t('ใบที่ ')) + (idx + 1) + ' / ' + queue.length + (st.learned ? (' · ' + _t('ความจำตอนนี้ ')) + Math.round(st.R * 100) + '%' : (' · ' + _t('ใบใหม่'))) + '</p>' +
        ('<div class="progress" style="margin-bottom:var(--space-2a)" role="img" aria-label="' + _t('ความคืบหน้า ')) + idx + (' ' + _t('จาก ')) + queue.length + '"><span style="width:' + (idx / queue.length * 100) + '%"></span></div>' +
        ('<button type="button" class="flip" data-flip aria-pressed="false" aria-label="' + _t('การ์ด กดเพื่อพลิกดูคำตอบ') + '">') +
          ('<span class="flip-inner"><span class="flip-face flip-front"><span class="flip-label">' + _t('คำถาม') + '</span><span class="flip-text wrap">') + esc(c.front) + ('</span><span class="field-hint">' + _t('กด Space หรือ Enter เพื่อพลิก') + '</span></span>') +
          ('<span class="flip-face flip-back"><span class="flip-label">' + _t('คำตอบ') + '</span><span class="flip-text wrap">') + esc(c.back) + '</span></span></span>' +
        '</button>' +
        ('<div class="rate-row" data-rate hidden><p class="field-label" id="rate-l">' + _t('จำได้แค่ไหน?') + '</p><div class="row" role="group" aria-labelledby="rate-l">') +
          ('<button type="button" class="btn btn-danger" data-r="forget">' + _t('ลืม ') + '<span class="muted">S = 1</span></button>') +
          ('<button type="button" class="btn" data-r="hard">' + _t('จำได้ยาก ') + '<span class="muted">S×1.2</span></button>') +
          ('<button type="button" class="btn btn-primary" data-r="good">' + _t('จำได้ดี ') + '<span>S×2.5</span></button>') +
        '</div><div data-card-calc></div></div>';
      var flip = box.querySelector('[data-flip]');
      flip.focus();
      flip.addEventListener('click', function () {
        var on = flip.getAttribute('aria-pressed') !== 'true';
        flip.setAttribute('aria-pressed', String(on));
        flip.setAttribute('aria-label', on ? _t('คำตอบ: ') + c.back + (' — ' + _t('กดเพื่อพลิกกลับ')) : _t('การ์ด กดเพื่อพลิกดูคำตอบ'));
        box.querySelector('[data-rate]').hidden = false;
      });
      box.querySelectorAll('[data-r]').forEach(function (b) {
        b.addEventListener('click', function () {
          var rating = b.getAttribute('data-r');
          var before = c.lastReview ? c.S : M.INITIAL_S;
          var updated = SSP.memory.apply(c, rating);
          delete updated.history;
          SSP.data.save('cards', SSP.data.list('cards').map(function (x) { return x.id === c.id ? updated : x; }));
          tally[rating]++;
          box.querySelector('[data-card-calc]').innerHTML = '<div class="calc-panel">' + strengthCalc(before, rating, updated.S, SSP.data.settings().rStar) + '</div>';
          box.querySelectorAll('[data-r]').forEach(function (x) { x.disabled = true; });
          setTimeout(function () { idx++; if (!m.closed) show(); }, 900);
        });
      });
    }
    show();
  }

  /* =========================================================
     หน้า
     ========================================================= */
  function render(outlet) {
    var ui = SSP.ui, data = SSP.data, M = SSP.math, esc = ui.esc, icon = ui.icon, n = ui.fmtNum;
    var topics = data.list('topics');
    var cards = data.list('cards');
    var rStar = data.settings().rStar;
    if (cardTopicFilter && !topics.some(function (t) { return t.id === cardTopicFilter; })) cardTopicFilter = '';

    var topicList = topics.length ? '<ul class="list">' + topics.map(function (t) {
      var st = SSP.memory.state(t);
      var count = cards.filter(function (c) { return c.topicId === t.id; }).length;
      var status = !st.learned ? ('<span class="badge">' + _t('กำลังเรียน') + '</span>') : st.isDue ? ('<span class="badge badge-danger">' + _t('ถึงรอบทบทวน') + '</span>') : ('<span class="badge badge-success">' + _t('ความจำ ')) + Math.round(st.R * 100) + '%</span>';
      return '<li class="list-item topic-item"><div class="list-main"><p class="list-title truncate">' + esc(t.name) + ' ' + status + '</p>' +
        '<p class="list-meta"><span>' + esc(data.subjectName(t.subjectId)) + '</span><span>' + count + (' ' + _t('การ์ด') + '</span>') +
        (st.learned ? '<span>S = ' + n(t.S, 2) + (' ' + _t('วัน') + '</span><span>') + (st.isDue ? _t('ครบกำหนดแล้ว') : _t('ทบทวน ') + ui.fmtDate(st.due) + ' ' + ui.fmtTime(st.due)) + '</span>' : '') + '</p></div>' +
        '<div class="list-actions topic-actions">' +
          (!st.learned ? '<button type="button" class="btn btn-primary btn-sm" data-action="finish" data-id="' + esc(t.id) + '">' + icon('check') + (_t('เรียนจบหัวข้อนี้') + '</button>')
            : '<button type="button" class="btn ' + (st.isDue ? 'btn-primary ' : '') + 'btn-sm" data-action="quiz" data-id="' + esc(t.id) + '">' + icon('brain') + (_t('ทำ Quiz') + '</button>')) +
          '<button type="button" class="btn btn-sm" data-action="study" data-id="' + esc(t.id) + '"' + (count ? '' : ' disabled') + '>' + icon('cards') + (_t('ฝึกการ์ด') + '</button>') +
          '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="edit-topic" data-id="' + esc(t.id) + ('" aria-label="' + _t('แก้ไขหัวข้อ ')) + esc(t.name) + '">' + icon('edit') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="del-topic" data-id="' + esc(t.id) + ('" aria-label="' + _t('ลบหัวข้อ ')) + esc(t.name) + '">' + icon('trash') + '</button>' +
        '</div></li>';
    }).join('') + '</ul>' : ui.empty({ icon: 'brain', title: _t('ยังไม่มีหัวข้อ — เพิ่มหัวข้อแรก'), text: _t('หัวข้อคือบทที่เรียน เมื่อเรียนจบจะมี Quiz และระบบจะคำนวณวันทบทวนให้'), action: 'add-topic', label: _t('เพิ่มหัวข้อ') });

    var shown = cards.filter(function (c) { return !cardTopicFilter || c.topicId === cardTopicFilter; });
    var cardGrid = shown.length ? '<ul class="card-grid">' + shown.map(function (c) {
      var st = SSP.memory.state(c);
      var tp = topicById(c.topicId);
      return '<li class="mini-card"><p class="mini-front wrap">' + esc(c.front) + '</p><p class="mini-back wrap muted">' + esc(c.back) + '</p>' +
        '<div class="row-between"><span class="list-meta"><span class="truncate">' + esc(tp ? tp.name : '') + '</span>' + (c.ai ? ui.aiBadge() : '') +
        (st.learned ? '<span class="tabular">' + Math.round(st.R * 100) + '%</span>' : ('<span>' + _t('ใหม่') + '</span>')) + '</span>' +
        '<span class="list-actions"><button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="edit-card" data-id="' + esc(c.id) + ('" aria-label="' + _t('แก้ไขการ์ด ')) + esc(c.front) + '">' + icon('edit') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="del-card" data-id="' + esc(c.id) + ('" aria-label="' + _t('ลบการ์ด ')) + esc(c.front) + '">' + icon('trash') + '</button></span></div></li>';
    }).join('') + '</ul>' : ui.empty({ icon: 'cards', title: cards.length ? _t('หัวข้อนี้ยังไม่มีการ์ด') : _t('ยังไม่มีการ์ด — สร้างการ์ดใบแรก'), text: _t('เขียนคำถามด้านหน้าและคำตอบด้านหลัง หรือให้ AI ช่วยสร้างจากเนื้อหา'), action: topics.length ? 'add-card' : 'add-topic', label: topics.length ? _t('สร้างการ์ด') : _t('เพิ่มหัวข้อก่อน') });

    var calc = ('<div class="calc-block"><p class="calc-formula">' + _t('ปรับ S หลังทบทวน') + '</p><p class="calc-step">' + _t('จำได้ดี: S × 2.5 · จำได้ยาก: S × 1.2 · ลืม: S = 1 (เริ่มต้น S = 1 วัน)') + '</p>') +
      '<p class="calc-formula" style="margin-top:var(--space-1a)">t = −S · ln(R*) , R* = ' + rStar + '</p></div>' +
      [1, 2.5, 6.25, 15.625].map(function (S) { return '<p class="calc-step">S = ' + n(S, 3) + ' → t = −' + n(S, 3) + ' × ln(' + rStar + ') = <span class="calc-result">' + n(M.nextReviewDays(S, rStar), 4) + (' ' + _t('วัน') + '</span></p>'); }).join('') +
      ('<p class="calc-step">' + _t('ตัวอย่าง: จำได้ดีต่อเนื่อง S: 1 → 2.5 → 6.25 → 15.625 ช่วงห่างการทบทวนจึงยาวขึ้นเรื่อยๆ') + '</p>');

    var root = document.createElement('div');
    root.innerHTML =
      ('<header class="page-head"><div><p class="page-eyebrow">' + _t('เส้นโค้งการลืม') + '</p><h1 class="page-title">' + _t('หัวข้อ & Flashcard') + '</h1>') +
        ('<p class="page-desc">' + _t('เรียนจบหัวข้อแล้วทำ Quiz เพื่อเริ่มนับความจำ ฝึกการ์ดแล้วให้คะแนนตัวเอง ระบบจะปรับความแข็งแรงของความจำ (S) ให้') + '</p></div>') +
        '<div class="row"><button type="button" class="btn" data-action="ai">' + icon('sparkle') + (_t('สร้างด้วย AI') + '</button><button type="button" class="btn btn-primary" data-action="add-topic">') + icon('plus') + (_t('เพิ่มหัวข้อ') + '</button></div></header>') +
      '<section class="card" aria-labelledby="tp-h"><div class="card-head"><h2 class="card-title" id="tp-h">' + icon('brain') + (_t('หัวข้อที่เรียน') + '</h2>') + ui.calcButton('fc') + '</div>' + topicList + ui.calcPanel('fc', calc) + '</section>' +
      '<section class="card" style="margin-top:var(--space-2a)" aria-labelledby="cd-h"><div class="card-head"><h2 class="card-title" id="cd-h">' + icon('cards') + (_t('การ์ดทั้งหมด ') + '<span class="badge">') + shown.length + '</span></h2>' +
        ('<div class="row"><label class="sr-only" for="cd-filter">' + _t('กรองตามหัวข้อ') + '</label><select class="select" id="cd-filter" style="width:auto;max-width:220px"><option value="">' + _t('ทุกหัวข้อ') + '</option>') + topics.map(function (t) { return '<option value="' + esc(t.id) + '"' + (t.id === cardTopicFilter ? ' selected' : '') + '>' + esc(t.name) + '</option>'; }).join('') + '</select>' +
        '<button type="button" class="btn btn-sm" data-action="study-all"' + (shown.length ? '' : ' disabled') + '>' + icon('play') + (_t('ฝึก') + '</button>') +
        '<button type="button" class="btn btn-sm" data-action="add-card"' + (topics.length ? '' : ' disabled') + '>' + icon('plus') + (_t('สร้างการ์ด') + '</button></div></div>') + cardGrid + '</section>';
    outlet.appendChild(root);

    root.querySelector('#cd-filter').addEventListener('change', function (e) { cardTopicFilter = e.target.value; SSP.router.refresh(); });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-action]');
      if (!b) return;
      var a = b.getAttribute('data-action'), id = b.getAttribute('data-id');
      if (a === 'add-topic') openTopicForm(null);
      else if (a === 'edit-topic') openTopicForm(topicById(id));
      else if (a === 'del-topic') {
        var t = topicById(id);
        ui.confirm((_t('ลบหัวข้อ ') + '"') + t.name + '"?', _t('การ์ดทั้งหมดในหัวข้อนี้จะถูกลบด้วย')).then(function (ok) {
          if (!ok) return;
          data.save('topics', data.list('topics').filter(function (x) { return x.id !== id; }));
          data.save('cards', data.list('cards').filter(function (x) { return x.topicId !== id; }));
          ui.toast(_t('ลบหัวข้อแล้ว'));
          SSP.router.refresh();
        });
      }
      else if (a === 'finish' || a === 'quiz') Quiz.open(id, function () { SSP.router.refresh(); });
      else if (a === 'study') openStudy(id);
      else if (a === 'study-all') openStudy(cardTopicFilter || null);
      else if (a === 'add-card') openCardForm(null, cardTopicFilter);
      else if (a === 'edit-card') openCardForm(data.list('cards').filter(function (c) { return c.id === id; })[0]);
      else if (a === 'del-card') {
        ui.confirm(_t('ลบการ์ดนี้?'), _t('การ์ดจะถูกลบถาวร')).then(function (ok) {
          if (!ok) return;
          data.save('cards', data.list('cards').filter(function (x) { return x.id !== id; }));
          ui.toast(_t('ลบการ์ดแล้ว'));
          SSP.router.refresh();
        });
      }
      else if (a === 'ai') openAIGenerate();
    });
  }

  SSP.router.register('flashcards', { title: _t('หัวข้อ & Flashcard'), render: render });
})();
