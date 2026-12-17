/* ============================================================================
   CASIC ADMIN — NEWS BUSINESS CONTROLLER (assets/js/admin/admin-news.js)
   ============================================================================ */

(function (global) {
  'use strict';

  function getStore() { return global.CASIC_NEWS_STORE; }

  global.CASIC_ADMIN_NEWS_BIZ = {
    getAll: function (opts) {
      var st = getStore();
      return st ? st.getAll(opts) : [];
    },
    getById: function (id) {
      var st = getStore();
      return st ? st.getById(id) : null;
    },
    save: function (id, payload) {
      var st = getStore();
      if (!st) return { ok: false, message: 'News store chưa sẵn sàng.' };
      return id ? st.update(id, payload) : st.create(payload);
    },
    updateStatus: function (id, status) {
      var st = getStore();
      return st ? st.updateStatus(id, status) : { ok: false, message: 'News store chưa sẵn sàng.' };
    },
    remove: function (id) {
      var st = getStore();
      return st ? st.delete(id) : { ok: false, message: 'News store chưa sẵn sàng.' };
    },
    subscribe: function (cb) {
      var st = getStore();
      return st ? st.subscribe(cb) : function () {};
    }
  };
})(window);
