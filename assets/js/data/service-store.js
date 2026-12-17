/* ============================================================================
   CASIC — SHARED SERVICE / SOLUTION STORE (assets/js/data/service-store.js)
   - Unified CRUD + Status + Deletion Preservation for CASIC Services/Solutions.
   - Enforces Section VI: Services referenced by consulting history CANNOT be
     deleted — use 'hidden' or 'inactive' instead!
   ============================================================================ */

(function (global) {
  'use strict';

  var Storage = global.CASIC_STORAGE_SERVICE;
  var Factory = global.CASIC_DATA_STORE;
  if (!Storage || !Factory) return;

  function isPublicVisible(sol) {
    if (!sol) return false;
    var st = String(sol.status || 'published').toLowerCase();
    return st === 'published' || st === 'active';
  }

  function normalizeNumId(sol) {
    var raw = String((sol && (sol.publicId || sol.id || sol.code)) || '');
    var m = raw.match(/(\d+)$/);
    return m ? String(parseInt(m[1], 10)).padStart(2, '0') : raw;
  }

  function countServiceReferences(sol, db) {
    if (!sol || !db) return 0;
    var consults = Array.isArray(db.consultings) ? db.consultings : [];
    var catNorm = Storage.slugifyVN(sol.category || '');
    var titleNorm = Storage.slugifyVN(sol.title || '');
    var numId = normalizeNumId(sol);

    return consults.filter(function (c) {
      if (!c) return false;
      if (c.serviceId && (c.serviceId === sol.id || c.serviceId === numId)) return true;
      var cTypeNorm = Storage.slugifyVN(c.type || '');
      if (!cTypeNorm) return false;
      if (catNorm && (cTypeNorm.indexOf(catNorm) !== -1 || catNorm.indexOf(cTypeNorm) !== -1)) return true;
      // Check core keywords matching the 6 consulting categories to services
      if (catNorm.indexOf('tri-tue') !== -1 && cTypeNorm.indexOf('tri-tue') !== -1) return true;
      if (catNorm.indexOf('khoi-nghiep') !== -1 && cTypeNorm.indexOf('khoi-nghiep') !== -1) return true;
      if (catNorm.indexOf('chuyen-doi-so') !== -1 && (cTypeNorm.indexOf('cong-nghe') !== -1 || cTypeNorm.indexOf('chuyen-doi-so') !== -1)) return true;
      if (titleNorm && cTypeNorm.length > 6 && titleNorm.indexOf(cTypeNorm) !== -1) return true;
      return false;
    }).length;
  }

  var store = Factory.createStore({
    collection: 'solutions',
    prefix: 'sol',
    moduleLabel: 'Dịch vụ & Giải pháp',
    matchByCode: true,
    matchBySlug: true,
    isPublicVisible: isPublicVisible,
    validate: function (data) {
      if (!String(data.title || '').trim()) return { ok: false, message: 'Vui lòng nhập Tên dịch vụ / giải pháp.' };
      if (!String(data.category || '').trim()) return { ok: false, message: 'Vui lòng nhập Nhóm danh mục.' };
      if (!String(data.content || '').trim()) return { ok: false, message: 'Vui lòng nhập Nội dung mô tả dịch vụ.' };
      return { ok: true };
    },
    prepareCreate: function (data, db) {
      var list = Array.isArray(db.solutions) ? db.solutions : [];
      var nextNum = String(list.length + 1).padStart(2, '0');
      return Object.assign({
        code: data.code || ('GP-' + nextNum),
        slug: data.slug || Storage.slugifyVN(data.title),
        status: data.status || 'published'
      }, data);
    },
    canDelete: function (sol, db) {
      var refCount = countServiceReferences(sol, db);
      if (refCount > 0) {
        return {
          ok: false,
          blocked: true,
          refCount: refCount,
          suggestedStatus: 'inactive',
          reason: 'Không thể xóa dịch vụ "' + sol.title + '" vì đã phát sinh ' + refCount + ' yêu cầu tư vấn / lịch sử sử dụng liên quan. Vui lòng chuyển sang trạng thái "Đang ẩn" hoặc "Ngừng hoạt động".'
        };
      }
      return { ok: true, blocked: false, refCount: 0 };
    }
  });

  store.isPublicVisible = isPublicVisible;
  store.normalizeNumId = normalizeNumId;
  store.countReferences = function (sol) {
    return countServiceReferences(sol, Storage.readDb());
  };

  global.CASIC_SERVICE_STORE = store;
})(window);
