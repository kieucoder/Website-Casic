/* ============================================================================
   CASIC ADMIN — SERVICES BUSINESS CONTROLLER (assets/js/admin/admin-services.js)
   ============================================================================ */

(function (global) {
  'use strict';

  function getStore() { return global.CASIC_SERVICE_STORE; }

  global.CASIC_ADMIN_SERVICES_BIZ = {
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
      if (!st) return { ok: false, message: 'Service store chưa sẵn sàng.' };
      return id ? st.update(id, payload) : st.create(payload);
    },
    updateStatus: function (id, status) {
      var st = getStore();
      return st ? st.updateStatus(id, status) : { ok: false, message: 'Service store chưa sẵn sàng.' };
    },
    canDelete: function (id) {
      var st = getStore();
      return st ? st.canDelete(id) : { ok: false, blocked: true, reason: 'Không xác định được trạng thái dữ liệu.' };
    },
    remove: function (id) {
      var st = getStore();
      return st ? st.delete(id) : { ok: false, message: 'Service store chưa sẵn sàng.' };
    },
    subscribe: function (cb) {
      var st = getStore();
      return st ? st.subscribe(cb) : function () {};
    }
  };
})(window);
