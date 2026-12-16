/* auth.js — เข้าสู่ระบบแบบโหมดสาธิต
 * - ใช้ชื่อ + อีเมล เท่านั้น ไม่มีและไม่เก็บรหัสผ่าน
 * - ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น แยกตาม user id ผ่าน SSP.Store
 * - เมื่อย้ายไป Firebase ให้แทนที่ฟังก์ชันในไฟล์นี้ด้วย Firebase Authentication
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
  var Store = SSP.Store;
  var DEMO_ID = 'demo';
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function users() { return Store.get('users', [], { global: true }); }
  function saveUsers(list) { Store.set('users', list, { global: true }); }

  var Auth = {
    DEMO_ID: DEMO_ID,
    current: null,

    /** ตรวจข้อมูลฟอร์ม คืน object ของ error (ว่าง = ผ่าน) */
    validate: function (name, email) {
      var errors = {};
      if (!String(name || '').trim()) errors.name = 'กรุณากรอกชื่อ';
      else if (String(name).trim().length > 40) errors.name = 'ชื่อยาวได้ไม่เกิน 40 ตัวอักษร';
      if (!String(email || '').trim()) errors.email = 'กรุณากรอกอีเมล';
      else if (!EMAIL_RE.test(String(email).trim())) errors.email = 'รูปแบบอีเมลไม่ถูกต้อง เช่น name@school.ac.th';
      return errors;
    },

    /** สมัครหรือเข้าสู่ระบบ — ถ้าอีเมลนี้เคยใช้แล้วจะเข้าบัญชีเดิม */
    signIn: function (name, email) {
      var errors = this.validate(name, email);
      if (Object.keys(errors).length) return { ok: false, errors: errors };
      email = String(email).trim().toLowerCase();
      var list = users();
      var user = list.filter(function (u) { return u.email === email; })[0];
      var isNew = !user;
      if (!user) {
        user = { id: Store.uid('u'), name: String(name).trim(), email: email, createdAt: new Date().toISOString() };
        list.push(user);
      } else {
        user.name = String(name).trim();
      }
      saveUsers(list);
      this._start(user);
      return { ok: true, user: user, isNew: isNew };
    },

    /** เข้าใช้บัญชีตัวอย่าง — โหลดข้อมูล seed ใหม่ทุกครั้งเพื่อให้วันที่สัมพันธ์กับวันนี้ */
    signInDemo: function () {
      var user = { id: DEMO_ID, name: 'นักเรียนตัวอย่าง', email: 'demo@example.com', demo: true };
      Store.clearUser(DEMO_ID);
      this._start(user);
      SSP.seed.load();
      return { ok: true, user: user };
    },

    _start: function (user) {
      this.current = user;
      Store.setUser(user.id);
      Store.set('session', { userId: user.id, name: user.name, email: user.email, demo: !!user.demo }, { global: true });
    },

    /** กู้ session หลังรีเฟรช */
    restore: function () {
      var s = Store.get('session', null, { global: true });
      if (!s || !s.userId) return null;
      this.current = { id: s.userId, name: s.name, email: s.email, demo: !!s.demo };
      Store.setUser(s.userId);
      return this.current;
    },

    signOut: function () {
      this.current = null;
      Store.remove('session', { global: true });
      Store.setUser(null);
    },

    /** เปลี่ยนชื่อที่แสดง */
    rename: function (name) {
      if (!this.current || !String(name).trim()) return;
      this.current.name = String(name).trim();
      var list = users();
      var me = this.current;
      list.forEach(function (u) { if (u.id === me.id) u.name = me.name; });
      saveUsers(list);
      Store.set('session', { userId: me.id, name: me.name, email: me.email, demo: !!me.demo }, { global: true });
    }
  };

  SSP.auth = Auth;
})();
