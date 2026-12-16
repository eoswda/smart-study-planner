/* router.js — hash routing (#/dashboard, #/tasks, ...)
 * ใช้ hash เพราะต้องเปิดผ่าน file:// ได้โดยไม่มีเซิร์ฟเวอร์
 */
(function () {
  'use strict';
  var SSP = (window.SSP = window.SSP || {});

  var routes = {};      // name → { title, render(el, params), destroy? }
  var current = null;   // หน้าที่แสดงอยู่

  var Router = {
    DEFAULT: 'dashboard',

    /** ลงทะเบียนหน้า */
    register: function (name, page) { routes[name] = page; },

    /** ชื่อ route จาก hash ปัจจุบัน */
    parse: function () {
      var h = (location.hash || '').replace(/^#\/?/, '');
      var parts = h.split('?');
      var name = parts[0] || '';
      var params = {};
      (parts[1] || '').split('&').forEach(function (kv) {
        if (!kv) return;
        var p = kv.split('=');
        params[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
      });
      return { name: name, params: params };
    },

    go: function (name) {
      if (location.hash === '#/' + name) this.render();
      else location.hash = '#/' + name;
    },

    has: function (name) { return !!routes[name]; },

    /** แสดงหน้าตาม hash — ถูกเรียกจาก app.js ทุกครั้งที่ hash เปลี่ยน */
    render: function () {
      var r = this.parse();
      if (!routes[r.name]) { location.replace('#/' + this.DEFAULT); return; }
      var outlet = document.getElementById('outlet');
      if (current && current.page.destroy) { try { current.page.destroy(); } catch (e) { console.error(e); } }
      var page = routes[r.name];
      current = { name: r.name, page: page };
      outlet.innerHTML = '';
      outlet.classList.remove('page-enter');
      void outlet.offsetWidth; // เริ่มแอนิเมชันใหม่
      outlet.classList.add('page-enter');
      page.render(outlet, r.params);
      document.title = page.title + ' · Smart Study Planner';
      if (SSP.app && SSP.app.onRoute) SSP.app.onRoute(r.name, page);
    },

    /** วาดหน้าปัจจุบันใหม่ (เช่นหลังแก้ข้อมูล) โดยไม่เล่นแอนิเมชัน */
    refresh: function () {
      if (!current) return;
      var outlet = document.getElementById('outlet');
      var y = window.scrollY;
      // จำ element ที่ focus อยู่ เพื่อคืน focus หลังวาดใหม่ (ไม่ให้ผู้ใช้คีย์บอร์ดหลงตำแหน่ง)
      var a = document.activeElement, sel = null;
      if (a && outlet.contains(a)) {
        if (a.id) sel = '#' + CSS.escape(a.id);
        else if (a.getAttribute('data-action')) {
          sel = '[data-action="' + a.getAttribute('data-action') + '"]' + (a.getAttribute('data-id') ? '[data-id="' + a.getAttribute('data-id') + '"]' : '');
        }
      }
      if (current.page.destroy) current.page.destroy();
      outlet.innerHTML = '';
      current.page.render(outlet, this.parse().params);
      window.scrollTo(0, y);
      if (sel) { var el = outlet.querySelector(sel); if (el) el.focus({ preventScroll: true }); }
    },

    currentName: function () { return current ? current.name : null; }
  };

  SSP.router = Router;
})();
