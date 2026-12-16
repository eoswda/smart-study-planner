/* pages/files.js — เพิ่มไฟล์เนื้อหา + สรุปด้วย AI
 * .txt / .md อ่านในเครื่องด้วย FileReader
 * .pdf ส่งให้ AI จริง (Gemini) ถอดข้อความ แล้วเก็บเฉพาะข้อความ — ใช้ได้เมื่อเชื่อม AI จริงแล้วเท่านั้น
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
  var _t = function (k, v) { return SSP.t(k, v); };   // ข้อความหน้าจอผ่าน i18n
  var MAX_BYTES = 300 * 1024; // จำกัดขนาดเพื่อไม่ให้ localStorage เต็ม
  var MAX_PDF_BYTES = 10 * 1024 * 1024; // PDF ส่งให้ AI ได้ไม่เกิน 10 MB
  var openId = null;

  function fmtSize(b) { return b < 1024 ? b + ' B' : (b / 1024).toFixed(1) + ' KB'; }

  function handleFiles(fileList, statusEl) {
    var ui = SSP.ui, data = SSP.data;
    Array.prototype.forEach.call(fileList, function (file) {
      var ext = (file.name.split('.').pop() || '').toLowerCase();
      if (ext === 'pdf' && SSP.AI.AI_ENABLED) { readPdf(file, statusEl); return; }
      if (ext === 'pdf') {
        var list = data.list('files');
        list.unshift({ id: SSP.Store.uid('file'), name: file.name, size: file.size, kind: 'pdf', text: '', summary: null, createdAt: new Date().toISOString() });
        data.save('files', list);
        ui.toast(_t('เพิ่ม ') + file.name + (' ' + _t('แล้ว — ไฟล์ PDF จะอ่านได้เมื่อเชื่อม AI จริง')));
        SSP.router.refresh();
        return;
      }
      if (ext !== 'txt' && ext !== 'md') { showError(statusEl, '"' + file.name + ('" ' + _t('ไม่รองรับ ใช้ได้เฉพาะ .txt, .md (และ .pdf เมื่อเชื่อม AI จริง)'))); return; }
      if (file.size > MAX_BYTES) { showError(statusEl, '"' + file.name + ('" ' + _t('ใหญ่เกิน 300 KB'))); return; }
      var reader = new FileReader();
      reader.onload = function () {
        var list = data.list('files');
        list.unshift({ id: SSP.Store.uid('file'), name: file.name, size: file.size, kind: 'text', text: String(reader.result), summary: null, createdAt: new Date().toISOString() });
        if (data.save('files', list)) { ui.toast(_t('เพิ่มไฟล์ ') + file.name + (' ' + _t('แล้ว')), 'success'); SSP.router.refresh(); }
      };
      reader.onerror = function () { showError(statusEl, (_t('อ่านไฟล์ ') + '"') + file.name + ('" ' + _t('ไม่สำเร็จ'))); };
      reader.readAsText(file, 'utf-8');
    });
  }
  /** ส่ง PDF ให้ AI ถอดข้อความ แล้วเก็บเป็นไฟล์ข้อความ */
  function readPdf(file, statusEl) {
    var ui = SSP.ui, data = SSP.data;
    if (file.size > MAX_PDF_BYTES) { showError(statusEl, '"' + file.name + ('" ' + _t('ใหญ่เกิน 10 MB'))); return; }
    var reader = new FileReader();
    reader.onload = function () {
      ui.toast(_t('กำลังให้ AI อ่าน ') + file.name + ' …');
      var base64 = String(reader.result).split(',')[1];
      SSP.AI.provider.extractText(base64, 'application/pdf').then(function (text) {
        text = String(text || '').slice(0, MAX_BYTES);
        if (!text.trim()) { showError(statusEl, ('AI ' + _t('อ่านข้อความจาก ') + '"') + file.name + ('" ' + _t('ไม่ได้ (อาจเป็นไฟล์รูปภาพล้วน)'))); return; }
        var list = data.list('files');
        list.unshift({ id: SSP.Store.uid('file'), name: file.name, size: file.size, kind: 'text', fromPdf: true, text: text, summary: null, createdAt: new Date().toISOString() });
        if (data.save('files', list)) { ui.toast(_t('อ่าน ') + file.name + (' ' + _t('แล้ว')), 'success'); SSP.router.refresh(); }
      }, function () { showError(statusEl, ('AI ' + _t('อ่าน ') + '"') + file.name + ('" ' + _t('ไม่สำเร็จ ลองใหม่อีกครั้ง หรือใช้ไฟล์ .txt / .md แทน'))); });
    };
    reader.onerror = function () { showError(statusEl, (_t('อ่านไฟล์ ') + '"') + file.name + ('" ' + _t('ไม่สำเร็จ'))); };
    reader.readAsDataURL(file);
  }

  function showError(el, msg) {
    if (!el) return SSP.ui.toast(msg, 'error');
    el.hidden = false;
    el.textContent = msg;
  }

  function render(outlet) {
    var ui = SSP.ui, data = SSP.data, esc = ui.esc, icon = ui.icon;
    var files = data.list('files');

    var list = files.length ? '<ul class="list">' + files.map(function (f) {
      var isOpen = openId === f.id;
      return '<li class="file-item">' +
        '<div class="list-item"><span class="empty-icon" aria-hidden="true">' + icon('files') + '</span>' +
        '<div class="list-main"><p class="list-title truncate" title="' + esc(f.name) + '">' + esc(f.name) + '</p><p class="list-meta"><span>' + fmtSize(f.size) + '</span><span>' + ui.fmtDate(f.createdAt) + '</span>' +
          (f.kind === 'pdf' ? ('<span class="badge badge-warning">PDF · ' + _t('รอเชื่อม AI') + '</span>') : (f.fromPdf ? '<span class="badge">PDF</span>' : '') + (f.summary ? ('<span class="badge badge-success">' + _t('สรุปแล้ว') + '</span>') : '')) + '</p></div>' +
        '<div class="list-actions">' +
          (f.kind === 'text' ? '<button type="button" class="btn btn-sm" data-action="toggle" data-id="' + esc(f.id) + '" aria-expanded="' + isOpen + '">' + (isOpen ? _t('ซ่อน') : _t('เปิดดู')) + '</button>' +
            '<button type="button" class="btn btn-sm" data-action="summarize" data-id="' + esc(f.id) + '">' + icon('sparkle') + (_t('สรุป') + '</button>') : ('<button type="button" class="btn btn-sm" disabled title="' + _t('รองรับเมื่อเชื่อม AI จริง') + '">') + icon('sparkle') + (_t('สรุป') + '</button>')) +
          '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="delete" data-id="' + esc(f.id) + ('" aria-label="' + _t('ลบไฟล์ ')) + esc(f.name) + '">' + icon('trash') + '</button>' +
        '</div></div>' +
        (f.kind === 'pdf' ? ('<p class="alert" style="margin-bottom:var(--space-2)">' + _t('ไฟล์ PDF จะอ่านและสรุปได้เมื่อเชื่อม AI จริง (ดูวิธีใน README) ตอนนี้ใช้ไฟล์ .txt หรือ .md แทน') + '</p>') : '') +
        '<div class="file-summary" data-summary="' + esc(f.id) + '" aria-live="polite">' + (f.summary ? summaryHtml(f.summary) : '') + '</div>' +
        (isOpen ? ('<pre class="file-text wrap" tabindex="0" aria-label="' + _t('เนื้อหาไฟล์ ')) + esc(f.name) + '">' + esc(f.text) + '</pre>' : '') +
        '</li>';
    }).join('') + '</ul>' : ui.empty({ icon: 'upload', title: _t('ยังไม่มีไฟล์ — เพิ่มไฟล์เนื้อหาแรก'), text: SSP.AI.AI_ENABLED ? _t('รองรับ .txt, .md และ .pdf') : _t('รองรับ .txt และ .md') });

    var root = document.createElement('div');
    root.innerHTML =
      ('<header class="page-head"><div><p class="page-eyebrow">' + _t('เนื้อหา') + '</p><h1 class="page-title">' + _t('ไฟล์เนื้อหา') + '</h1>') +
        ('<p class="page-desc">' + _t('เพิ่มสรุปบทเรียนของตัวเอง แล้วให้ AI ช่วยสรุปใจความ หรือนำไปสร้าง Flashcard') + '</p></div>') + ui.aiBadge() + '</header>' +
      '<label class="dropzone" for="file-input" data-drop>' +
        '<span class="empty-icon" aria-hidden="true">' + icon('upload') + '</span>' +
        ('<span class="empty-title">' + _t('ลากไฟล์มาวาง หรือกดเพื่อเลือกไฟล์') + '</span>') +
        '<span class="empty-text">' + (SSP.AI.AI_ENABLED ? ('.txt, .md (' + _t('สูงสุด 300 KB) · .pdf (สูงสุด 10 MB ให้ AI อ่าน)')) : ('.txt, .md (' + _t('สูงสุด 300 KB) · .pdf รองรับเมื่อเชื่อม AI จริง'))) + '</span>' +
        '<input id="file-input" class="sr-only" type="file" accept=".txt,.md,.pdf,text/plain,text/markdown,application/pdf" multiple>' +
      '</label>' +
      '<p class="field-error" data-file-err role="alert" hidden></p>' +
      '<section class="card" style="margin-top:var(--space-2a)" aria-labelledby="fl-h"><div class="card-head"><h2 class="card-title" id="fl-h">' + icon('files') + (_t('ไฟล์ของฉัน') + '</h2></div>') + list + '</section>';
    outlet.appendChild(root);

    var errEl = root.querySelector('[data-file-err]');
    var input = root.querySelector('#file-input');
    input.addEventListener('change', function () { errEl.hidden = true; handleFiles(input.files, errEl); input.value = ''; });
    var drop = root.querySelector('[data-drop]');
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('is-drop'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.remove('is-drop'); }); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); errEl.hidden = true; handleFiles(e.dataTransfer.files, errEl); });

    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-action]');
      if (!b) return;
      var a = b.getAttribute('data-action'), id = b.getAttribute('data-id');
      var f = data.list('files').filter(function (x) { return x.id === id; })[0];
      if (!f) return;
      if (a === 'toggle') { openId = openId === id ? null : id; SSP.router.refresh(); }
      else if (a === 'delete') {
        ui.confirm((_t('ลบไฟล์ ') + '"') + f.name + '"?', _t('เนื้อหาและสรุปของไฟล์นี้จะถูกลบ')).then(function (ok) {
          if (!ok) return;
          data.save('files', data.list('files').filter(function (x) { return x.id !== id; }));
          ui.toast(_t('ลบไฟล์แล้ว'));
          SSP.router.refresh();
        });
      }
      else if (a === 'summarize') {
        var box = root.querySelector('[data-summary="' + id + '"]');
        ui.setLoading(b, true);
        box.setAttribute('aria-busy', 'true');
        box.innerHTML = ('<div class="summary-card"><div class="row-between" style="margin-bottom:var(--space-2)"><p class="card-title">' + _t('กำลังสรุป…') + '</p>') + ui.aiBadge() + '</div>' + ui.skeleton(4) + '</div>';
        SSP.AI.provider.summarize(f.text).then(function (res) {
          ui.setLoading(b, false);
          box.setAttribute('aria-busy', 'false');
          data.save('files', data.list('files').map(function (x) { return x.id === id ? Object.assign({}, x, { summary: res }) : x; }));
          box.innerHTML = summaryHtml(res);
        }).catch(function () {
          ui.setLoading(b, false); ui.flashError(b);
          box.innerHTML = ('<p class="alert alert-error">' + _t('สรุปไม่สำเร็จ ลองใหม่อีกครั้ง') + '</p>');
        });
      }
    });
  }

  function summaryHtml(s) {
    var esc = SSP.ui.esc;
    return ('<div class="summary-card"><div class="row-between" style="margin-bottom:var(--space-1a)"><p class="card-title">' + _t('สรุปใจความ') + '</p>') + SSP.ui.aiBadge() + '</div>' +
      '<p class="wrap">' + esc(s.summary) + '</p>' +
      (s.bullets && s.bullets.length ? '<ul class="bullets">' + s.bullets.map(function (b) { return '<li class="wrap">' + esc(b) + '</li>'; }).join('') + '</ul>' : '') +
      ('<p class="field-hint">' + _t('ผลสรุปจำลองจากประโยคในไฟล์ ยังไม่ได้เชื่อม AI จริง') + '</p></div>');
  }

  SSP.router.register('files', { title: _t('ไฟล์เนื้อหา'), render: render });
})();
