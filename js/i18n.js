/* i18n.js — ภาษาของหน้าจอ (ไทย / English)
 *
 * t(key, vars)  คืนข้อความตามภาษาที่เลือก
 *   - key คือข้อความภาษาไทยต้นฉบับ (ภาษาไทยจึงคืน key ตรงๆ)
 *   - vars แทนค่าใน {ชื่อ} เช่น t('อีก {n} วัน', { n: 3 })
 * ข้อความที่ผู้ใช้กรอกเอง (ชื่อวิชา ชื่องาน ฯลฯ) ไม่ผ่าน t() จึงไม่ถูกแปล
 * ค่าภาษาเก็บผ่าน Store แบบ global (ใช้ได้ตั้งแต่หน้า login) และคงอยู่หลังรีเฟรช
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
  var Store = SSP.Store;
  var LANGS = ['th', 'en'];

  var lang = Store.get('lang', 'th', { global: true });
  if (LANGS.indexOf(lang) < 0) lang = 'th';
  document.documentElement.setAttribute('lang', lang);

  /** พจนานุกรม: th ใช้ข้อความต้นฉบับ (key) ส่วน en ระบุคำแปลไว้ใน SSP.I18N_EN (js/i18n-en.js) */
  var DICT = { th: {}, en: {} };

  function fill(str, vars) {
    if (!vars) return str;
    return String(str).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; });
  }

  function t(key, vars) {
    var table = DICT[lang] || {};
    var out = Object.prototype.hasOwnProperty.call(table, key) ? table[key] : key;
    return fill(out, vars);
  }

  SSP.i18n = {
    LANGS: LANGS,
    t: t,
    lang: function () { return lang; },
    /** locale สำหรับวันที่/ตัวเลข */
    locale: function () { return lang === 'en' ? 'en-GB' : 'th-TH'; },
    /** เพิ่มคำแปล (เรียกจาก i18n-en.js) */
    extend: function (code, table) { DICT[code] = Object.assign(DICT[code] || {}, table); },
    /** เปลี่ยนภาษา บันทึกแล้วโหลดหน้าใหม่ให้ข้อความทุกจุดเปลี่ยน */
    set: function (code) {
      if (LANGS.indexOf(code) < 0 || code === lang) return Promise.resolve(false);
      Store.set('lang', code, { global: true });
      var uid = Store.userId;
      var flush = Store.cloud && SSP.Cloud ? SSP.Cloud.flush(uid) : Promise.resolve();
      return flush.catch(function () {}).then(function () { location.reload(); return true; });
    }
  };
  SSP.t = t;
})();
