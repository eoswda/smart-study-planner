/* storage.js — ชั้นเก็บข้อมูลเพียงจุดเดียวของแอป
 * ทุกการอ่าน/เขียนข้อมูลต้องผ่าน SSP.Store เท่านั้น
 * ตอนนี้ใช้ localStorage ถ้าจะเปลี่ยนเป็น Firebase ให้แก้ไฟล์นี้ไฟล์เดียว
 * (ดูหัวข้อ "เชื่อม Firebase" ใน README.md)
 *
 * รูปแบบ key:  ssp:<userId>:<ชื่อข้อมูล>   เช่น ssp:u_ab12:tasks
 * ข้อมูลระดับเครื่อง (รายชื่อบัญชี, ผู้ใช้ที่ล็อกอินอยู่) ใช้ prefix  ssp:_global:
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});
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

  var Store = {
    /** id ของผู้ใช้ปัจจุบัน — ข้อมูลทุกชิ้นถูกแยกตามค่านี้ */
    userId: null,

    setUser: function (id) { this.userId = id || null; },

    /** สร้าง key เต็ม  opts.global = true สำหรับข้อมูลที่ไม่ผูกกับผู้ใช้ */
    key: function (name, opts) {
      var scope = opts && opts.global ? GLOBAL : this.userId;
      if (!scope) throw new Error('Store: ยังไม่ได้เลือกผู้ใช้');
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
        return true;
      } catch (e) {
        if (SSP.ui && SSP.ui.toast) SSP.ui.toast('บันทึกไม่สำเร็จ: พื้นที่เก็บข้อมูลในเบราว์เซอร์เต็ม', 'error');
        return false;
      }
    },

    remove: function (name, opts) { ls.removeItem(this.key(name, opts)); },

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
})();
