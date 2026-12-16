/* storage.js — ชั้นเก็บข้อมูลเพียงจุดเดียวของแอป
 * ทุกการอ่าน/เขียนข้อมูลต้องผ่าน SSP.Store เท่านั้น
 * ตอนนี้ใช้ localStorage ถ้าจะเปลี่ยนเป็น Firebase ให้แก้ไฟล์นี้ไฟล์เดียว
 * (ดูหัวข้อ "เชื่อม Firebase" ใน README.md)
 *
 * รูปแบบ key:  ssp:<userId>:<ชื่อข้อมูล>   เช่น ssp:u_ab12:tasks
 * ข้อมูลระดับเครื่อง (รายชื่อบัญชี, ผู้ใช้ที่ล็อกอินอยู่) ใช้ prefix  ssp:_global:
 *
 * บัญชีออนไลน์ (Firebase): localStorage ทำหน้าที่เป็น cache ส่วนข้อมูลจริงอยู่ที่ Firestore
 *   users/<uid>/data/<ชื่อข้อมูล>  = { json: "<ค่าแบบ JSON>", updatedAt }
 *   ตอนเข้าสู่ระบบดึงทุกเอกสารลง cache (Cloud.pull) และทุกครั้งที่ set จะส่งขึ้น Firestore (Cloud.push)
 *   หน้าอื่นจึงยังเรียก Store.get/set แบบเดิมได้โดยไม่ต้องแก้
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
  var _t = function (k, v) { return SSP.t(k, v); };   // ข้อความหน้าจอผ่าน i18n
  var PREFIX = 'ssp';
  var GLOBAL = '_global';
  var memoryFallback = {}; // ใช้เมื่อเบราว์เซอร์ปิด localStorage (เช่นโหมดส่วนตัวบางตัว)

  function backend() {
    try {
      var k = PREFIX + ':__test';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return window.localStorage;
    } catch (e) {
      return {
        getItem: function (k) { return Object.prototype.hasOwnProperty.call(memoryFallback, k) ? memoryFallback[k] : null; },
        setItem: function (k, v) { memoryFallback[k] = String(v); },
        removeItem: function (k) { delete memoryFallback[k]; },
        key: function (i) { return Object.keys(memoryFallback)[i] || null; },
        get length() { return Object.keys(memoryFallback).length; }
      };
    }
  }
  var ls = backend();

  /* ---------------- Firebase (บัญชีออนไลน์) ----------------
   * ค่า config ของเว็บแอป Firebase ไม่ใช่รหัสลับ (ความปลอดภัยมาจาก Security Rules ของ Firestore)
   */
  var FIREBASE_CONFIG = {
    apiKey: 'AIzaSyALQYbp3boahdg2XDP4mO9TtTSbIWC7oEw',
    authDomain: 'smart-study-planner-8aa57.firebaseapp.com',
    projectId: 'smart-study-planner-8aa57',
    storageBucket: 'smart-study-planner-8aa57.firebasestorage.app',
    messagingSenderId: '306018126584',
    appId: '1:306018126584:web:d8e16b1f58659143aa490d'
  };

  var Cloud = {
    available: false,
    auth: null,
    db: null,
    pending: {},   // name → timer ที่รอส่งขึ้น Firestore

    /** เปิดใช้ Firebase ได้เมื่อเปิดผ่านเว็บ (http/https) และโหลด SDK สำเร็จ ถ้าเปิดผ่าน file:// ใช้โหมดเก็บในเครื่อง */
    init: function () {
      if (location.protocol === 'file:' || !window.firebase) return false;
      try {
        if (!window.firebase.apps.length) window.firebase.initializeApp(FIREBASE_CONFIG);
        this.auth = window.firebase.auth();
        this.auth.languageCode = 'th';   // อีเมลจาก Firebase (เช่น ลืมรหัสผ่าน) เป็นภาษาไทย
        this.db = window.firebase.firestore();
        this.available = true;
      } catch (e) { console.warn(('Firebase ' + _t('ใช้งานไม่ได้ ใช้โหมดเก็บในเครื่องแทน')), e); }
      return this.available;
    },

    col: function (uid) { return this.db.collection('users').doc(uid).collection('data'); },

    /** ดึงข้อมูลทั้งหมดของผู้ใช้จาก Firestore ลง cache ในเครื่อง */
    pull: function (uid) {
      return this.col(uid).get().then(function (snap) {
        Store.clearUser(uid);
        snap.forEach(function (doc) {
          var d = doc.data();
          if (d && typeof d.json === 'string') ls.setItem(PREFIX + ':' + uid + ':' + doc.id, d.json);
        });
        return snap.size;
      });
    },

    /** ส่งค่าขึ้น Firestore (หน่วง 600ms รวมการแก้หลายครั้งติดกันเป็นครั้งเดียว) */
    push: function (uid, name) {
      var self = this;
      clearTimeout(this.pending[name]);
      this.pending[name] = setTimeout(function () { delete self.pending[name]; self._write(uid, name); }, 600);
    },
    _write: function (uid, name) {
      var raw = ls.getItem(PREFIX + ':' + uid + ':' + name);
      var ref = this.col(uid).doc(name);
      var p = raw === null ? ref.delete() : ref.set({ json: raw, updatedAt: window.firebase.firestore.FieldValue.serverTimestamp() });
      return p.catch(function (err) {
        console.error(err);
        if (SSP.ui && SSP.ui.toast) SSP.ui.toast(_t('ซิงก์ข้อมูลขึ้นคลาวด์ไม่สำเร็จ: ') + (err.code === 'permission-denied' ? _t('ยังไม่ได้ตั้ง Firestore Rules') : _t('ตรวจสอบอินเทอร์เน็ต')), 'error');
      });
    },
    /** ส่งทุกค่าที่ค้างอยู่ทันที (ใช้ก่อนออกจากระบบ) */
    flush: function (uid) {
      var self = this, jobs = [];
      Object.keys(this.pending).forEach(function (name) { clearTimeout(self.pending[name]); delete self.pending[name]; jobs.push(self._write(uid, name)); });
      return Promise.all(jobs);
    }
  };

  var Store = {
    /** id ของผู้ใช้ปัจจุบัน — ข้อมูลทุกชิ้นถูกแยกตามค่านี้ */
    userId: null,
    /** true เมื่อผู้ใช้ปัจจุบันเป็นบัญชีออนไลน์ (ซิงก์กับ Firestore) */
    cloud: false,

    setUser: function (id, opts) { this.userId = id || null; this.cloud = !!(id && opts && opts.cloud); },

    /** สร้าง key เต็ม  opts.global = true สำหรับข้อมูลที่ไม่ผูกกับผู้ใช้ */
    key: function (name, opts) {
      var scope = opts && opts.global ? GLOBAL : this.userId;
      if (!scope) throw new Error(('Store: ' + _t('ยังไม่ได้เลือกผู้ใช้')));
      return PREFIX + ':' + scope + ':' + name;
    },

    /** อ่านค่า (แปลง JSON ให้) ถ้าไม่มีคืน fallback */
    get: function (name, fallback, opts) {
      var raw = ls.getItem(this.key(name, opts));
      if (raw === null || raw === undefined) return fallback === undefined ? null : clone(fallback);
      try { return JSON.parse(raw); } catch (e) { return fallback === undefined ? null : clone(fallback); }
    },

    /** เขียนค่า (แปลงเป็น JSON) */
    set: function (name, value, opts) {
      try {
        ls.setItem(this.key(name, opts), JSON.stringify(value));
        if (this.cloud && !(opts && opts.global)) Cloud.push(this.userId, name);
        return true;
      } catch (e) {
        if (SSP.ui && SSP.ui.toast) SSP.ui.toast(_t('บันทึกไม่สำเร็จ: พื้นที่เก็บข้อมูลในเบราว์เซอร์เต็ม'), 'error');
        return false;
      }
    },

    remove: function (name, opts) {
      ls.removeItem(this.key(name, opts));
      if (this.cloud && !(opts && opts.global)) Cloud.push(this.userId, name);
    },

    /** ลบข้อมูลทั้งหมดของผู้ใช้คนหนึ่ง (ใช้ตอนรีเซ็ตบัญชีตัวอย่าง) */
    clearUser: function (userId) {
      var prefix = PREFIX + ':' + userId + ':';
      var keys = [];
      for (var i = 0; i < ls.length; i++) {
        var k = ls.key(i);
        if (k && k.indexOf(prefix) === 0) keys.push(k);
      }
      keys.forEach(function (k) { ls.removeItem(k); });
    },

    /** สร้าง id แบบสุ่มสั้นๆ */
    uid: function (p) {
      return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    }
  };

  function clone(v) { return v === null || typeof v !== 'object' ? v : JSON.parse(JSON.stringify(v)); }

  SSP.Store = Store;
  SSP.Cloud = Cloud;
  SSP.FIREBASE_CONFIG = FIREBASE_CONFIG;
})();
