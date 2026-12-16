/* auth.js — การเข้าสู่ระบบ มี 2 โหมด
 *
 * 1) บัญชีออนไลน์ (Firebase Authentication) — ใช้เมื่อเปิดผ่านเว็บ เช่น GitHub Pages
 *    อีเมล + รหัสผ่าน โดย Firebase เป็นผู้เก็บรหัสผ่าน แอปไม่ได้เก็บเอง
 *    ข้อมูลซิงก์กับ Firestore เข้าจากเครื่องไหนก็เห็นข้อมูลเดิม
 * 2) โหมดเก็บในเครื่อง — ใช้เมื่อเปิดไฟล์ด้วย file:// หรือโหลด Firebase ไม่ได้
 *    ใช้ชื่อ + อีเมล ไม่มีรหัสผ่าน ข้อมูลอยู่ในเบราว์เซอร์นี้เท่านั้น
 *
 * บัญชีตัวอย่าง (seed) เป็นโหมดเก็บในเครื่องเสมอ
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
  var _t = function (k, v) { return SSP.t(k, v); };   // ข้อความหน้าจอผ่าน i18n
  var Store = SSP.Store;
  var DEMO_ID = 'demo';
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function users() { return Store.get('users', [], { global: true }); }
  function saveUsers(list) { Store.set('users', list, { global: true }); }

  /** แปลง error ของ Firebase เป็นข้อความภาษาไทย คืน { field, message } */
  function firebaseError(err) {
    var code = (err && err.code) || '';
    var map = {
      'auth/invalid-email': ['email', _t('รูปแบบอีเมลไม่ถูกต้อง')],
      'auth/user-not-found': ['email', (_t('ไม่พบบัญชีนี้ — กด ') + '"' + _t('สมัครใช้งาน') + '" ' + _t('เพื่อสร้างบัญชีใหม่'))],
      'auth/wrong-password': ['password', _t('รหัสผ่านไม่ถูกต้อง')],
      'auth/invalid-credential': ['password', _t('อีเมลหรือรหัสผ่านไม่ถูกต้อง')],
      'auth/invalid-login-credentials': ['password', _t('อีเมลหรือรหัสผ่านไม่ถูกต้อง')],
      'auth/email-already-in-use': ['email', (_t('อีเมลนี้มีบัญชีแล้ว — กด ') + '"' + _t('เข้าสู่ระบบ') + '" ' + _t('แทน'))],
      'auth/weak-password': ['password', _t('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร')],
      'auth/too-many-requests': ['password', _t('ลองผิดหลายครั้งเกินไป รอสักครู่แล้วลองใหม่')],
      'auth/network-request-failed': ['email', _t('เชื่อมต่ออินเทอร์เน็ตไม่ได้')],
      'auth/operation-not-allowed': ['email', _t('ยังไม่ได้เปิด Email/Password ใน Firebase Authentication')],
      'auth/unauthorized-domain': ['email', _t('โดเมนนี้ยังไม่ได้รับอนุญาตใน Firebase (Authorized domains)')]
    };
    var m = map[code] || ['email', _t('เข้าสู่ระบบไม่สำเร็จ (') + (code || _t('ไม่ทราบสาเหตุ')) + ')'];
    return { field: m[0], message: m[1] };
  }
  function fail(err) { var e = firebaseError(err); var o = {}; o[e.field] = e.message; return { ok: false, errors: o }; }

  var Auth = {
    DEMO_ID: DEMO_ID,
    current: null,

    /** true เมื่อใช้บัญชีออนไลน์ได้ (เปิดผ่านเว็บและโหลด Firebase สำเร็จ) */
    cloudAvailable: function () { return !!(SSP.Cloud && SSP.Cloud.available); },

    /** ตรวจข้อมูลฟอร์ม คืน object ของ error (ว่าง = ผ่าน)  mode: 'local' | 'signin' | 'signup' */
    validate: function (v, mode) {
      var errors = {};
      var name = String(v.name || '').trim(), email = String(v.email || '').trim();
      if (mode !== 'signin') {
        if (!name) errors.name = _t('กรุณากรอกชื่อ');
        else if (name.length > 40) errors.name = _t('ชื่อยาวได้ไม่เกิน 40 ตัวอักษร');
      }
      if (!email) errors.email = _t('กรุณากรอกอีเมล');
      else if (!EMAIL_RE.test(email)) errors.email = _t('รูปแบบอีเมลไม่ถูกต้อง เช่น name@school.ac.th');
      if (mode === 'signin' || mode === 'signup') {
        if (!v.password) errors.password = _t('กรุณากรอกรหัสผ่าน');
        else if (mode === 'signup' && String(v.password).length < 6) errors.password = _t('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
      }
      return errors;
    },

    /* ---------------- โหมดเก็บในเครื่อง ---------------- */

    /** สมัครหรือเข้าสู่ระบบในเครื่อง — ถ้าอีเมลนี้เคยใช้แล้วจะเข้าบัญชีเดิม */
    signIn: function (name, email) {
      var errors = this.validate({ name: name, email: email }, 'local');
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
      var user = { id: DEMO_ID, name: _t('นักเรียนตัวอย่าง'), email: 'demo@example.com', demo: true };
      if (this.cloudAvailable() && SSP.Cloud.auth.currentUser) SSP.Cloud.auth.signOut();
      Store.clearUser(DEMO_ID);
      this._start(user);
      SSP.seed.load();
      return { ok: true, user: user };
    },

    _start: function (user) {
      this.current = user;
      Store.setUser(user.id, { cloud: !!user.cloud });
      Store.set('session', { userId: user.id, name: user.name, email: user.email, demo: !!user.demo, cloud: !!user.cloud }, { global: true });
    },

    /* ---------------- บัญชีออนไลน์ (Firebase) ---------------- */

    /** เข้าสู่ระบบด้วยอีเมล + รหัสผ่าน คืน Promise<{ok, user} | {ok:false, errors}> */
    cloudSignIn: function (email, password) {
      var self = this;
      return SSP.Cloud.auth.signInWithEmailAndPassword(String(email).trim(), password)
        .then(function (cred) { return self.startCloud(cred.user); }, fail);
    },

    /** สมัครบัญชีใหม่ */
    cloudSignUp: function (name, email, password) {
      var self = this;
      return SSP.Cloud.auth.createUserWithEmailAndPassword(String(email).trim(), password)
        .then(function (cred) { return cred.user.updateProfile({ displayName: String(name).trim() }).then(function () { return cred.user; }); })
        .then(function (user) { return self.startCloud(user, true); }, fail);
    },

    /** ส่งอีเมลตั้งรหัสผ่านใหม่ */
    resetPassword: function (email) {
      return SSP.Cloud.auth.sendPasswordResetEmail(String(email).trim())
        .then(function () { return { ok: true }; }, function (err) { return { ok: false, errors: { email: firebaseError(err).message } }; });
    },

    /** เริ่ม session ของบัญชีออนไลน์ แล้วดึงข้อมูลจาก Firestore ลงเครื่อง */
    startCloud: function (fbUser, isNew) {
      var user = { id: fbUser.uid, name: fbUser.displayName || String(fbUser.email).split('@')[0], email: fbUser.email, cloud: true };
      this._start(user);
      return SSP.Cloud.pull(user.id)
        .then(function () { return { ok: true, user: user, isNew: !!isNew }; })
        .catch(function (err) {
          console.error(err);
          return { ok: true, user: user, isNew: !!isNew, syncError: err.code === 'permission-denied' ? _t('ยังไม่ได้ตั้ง Firestore Rules — ข้อมูลจะยังไม่ซิงก์') : _t('ดึงข้อมูลจากคลาวด์ไม่สำเร็จ ใช้ข้อมูลในเครื่องไปก่อน') };
        });
    },

    /* ---------------- ทั่วไป ---------------- */

    /** session ที่บันทึกไว้ในเครื่อง */
    savedSession: function () { return Store.get('session', null, { global: true }); },

    /** กู้ session แบบเก็บในเครื่องหลังรีเฟรช (บัญชีออนไลน์กู้ผ่าน Firebase ใน app.js) */
    restore: function () {
      var s = this.savedSession();
      if (!s || !s.userId || s.cloud) return null;
      this.current = { id: s.userId, name: s.name, email: s.email, demo: !!s.demo };
      Store.setUser(s.userId);
      return this.current;
    },

    /** ออกจากระบบ คืน Promise (บัญชีออนไลน์จะส่งข้อมูลที่ค้างขึ้นคลาวด์ก่อน) */
    signOut: function () {
      var wasCloud = this.current && this.current.cloud;
      var uid = this.current && this.current.id;
      this.current = null;
      Store.remove('session', { global: true });
      var done = wasCloud ? SSP.Cloud.flush(uid).then(function () { return SSP.Cloud.auth.signOut(); }) : Promise.resolve();
      Store.setUser(null);
      return done;
    },

    /** เปลี่ยนชื่อที่แสดง */
    rename: function (name) {
      if (!this.current || !String(name).trim()) return;
      var me = this.current;
      me.name = String(name).trim();
      if (me.cloud && SSP.Cloud.auth.currentUser) SSP.Cloud.auth.currentUser.updateProfile({ displayName: me.name });
      else {
        var list = users();
        list.forEach(function (u) { if (u.id === me.id) u.name = me.name; });
        saveUsers(list);
      }
      Store.set('session', { userId: me.id, name: me.name, email: me.email, demo: !!me.demo, cloud: !!me.cloud }, { global: true });
    }
  };

  SSP.auth = Auth;
})();
