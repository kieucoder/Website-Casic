/* ============================================================================
   CASIC FRONTEND — REAL-TIME SERVICES / SOLUTIONS SYNC ADAPTER
   File: assets/js/frontend/frontend-services.js
   - Hydrates CASIC_SOLUTIONS live from casic_admin_db_v1.solutions
   - Reflects Admin Add / Edit / Image Upload / Hide / Deactivate immediately
   - Excludes hidden / inactive / draft services from gioi-thieu-giai-phap.html,
     chi-tiet-giai-phap.html, index.html, and dat-lich.html!
   ============================================================================ */

(function (global) {
  'use strict';

  var Storage = global.CASIC_STORAGE_SERVICE;
  var ServiceStore = global.CASIC_SERVICE_STORE;

  function toPublicSolution(admSol, baseMatch) {
    var numId = (baseMatch && baseMatch.id) || (ServiceStore ? ServiceStore.normalizeNumId(admSol) : String(admSol.id));
    var hasIdb = Boolean(admSol.imageMediaKey || String(admSol.image || '').indexOf('idb:') === 0);
    var mediaKey = hasIdb ? (admSol.imageMediaKey || admSol.image) : '';
    var imgPath = (admSol.image && String(admSol.image).indexOf('idb:') !== 0)
      ? admSol.image
      : ((baseMatch && baseMatch.image) || 'image/solutions/01-tai-san-tri-tue.jpg');

    var items = (baseMatch && Array.isArray(baseMatch.items) && baseMatch.items.length)
      ? baseMatch.items.slice()
      : [{ label: 'Nội dung dịch vụ:', text: admSol.content || '' }];

    // If Admin customized content text, reflect it prominently in description & items!
    var desc = admSol.content || (baseMatch && baseMatch.description) || '';
    if (admSol.editedInAdmin || !baseMatch) {
      var lines = String(admSol.content || '').split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (lines.length) {
        items = lines.map(function (line) {
          var colon = line.indexOf(':');
          if (colon > 0 && colon < 60) {
            return { label: line.slice(0, colon + 1).trim(), text: line.slice(colon + 1).trim() };
          }
          return { label: '', text: line };
        });
      }
    }

    return Object.assign({
      slug: admSol.slug || (Storage ? Storage.slugifyVN(admSol.title) : numId),
      alt: admSol.title || 'Giải pháp CASIC',
      audience: 'Doanh nghiệp, tổ chức, hợp tác xã, dự án khởi nghiệp và viện – trường tại TP. Cần Thơ & vùng ĐBSCL.',
      topic: admSol.category || 'Tư vấn giải pháp CASIC'
    }, baseMatch || {}, {
      id: numId,
      adminId: admSol.id,
      code: admSol.code || ('GP-' + numId),
      title: admSol.title || (baseMatch && baseMatch.title) || '',
      category: admSol.category || (baseMatch && baseMatch.category) || 'Giải pháp CASIC',
      description: desc,
      image: imgPath,
      imageMediaKey: mediaKey,
      items: items,
      status: admSol.status || 'published',
      fromAdmin: true
    });
  }

  function getMergedServices(baseSolutions, opts) {
    var o = opts || {};
    var includeHidden = Boolean(o.includeHidden);
    var base = Array.isArray(baseSolutions) ? baseSolutions : [];
    var db = Storage ? Storage.readDb() : null;
    if (!db || !Array.isArray(db.solutions)) {
      return base.slice();
    }
    if (!db.solutions.length) {
      if (db._deleted && Array.isArray(db._deleted.solutions) && db._deleted.solutions.length) return [];
      return base.slice();
    }

    var baseByNum = {};
    base.forEach(function (b) { if (b && b.id) baseByNum[String(b.id).padStart(2, '0')] = b; });

    var matchedBaseIds = new Set();
    var adminMerged = [];

    db.solutions.forEach(function (adm) {
      if (!adm) return;
      var numKey = ServiceStore ? ServiceStore.normalizeNumId(adm) : '';
      var baseMatch = baseByNum[numKey] || null;
      if (baseMatch) matchedBaseIds.add(baseMatch.id);

      var visible = ServiceStore ? ServiceStore.isPublicVisible(adm) : (adm.status === 'published' || adm.status === 'active');
      if (!visible && !includeHidden) return;

      adminMerged.push(toPublicSolution(adm, baseMatch));
    });

    // Preserve unmapped base solutions EXCEPT those explicitly deleted in Admin
    base.forEach(function (b) {
      if (!b || matchedBaseIds.has(b.id)) return;
      var isDel = Storage && Storage.isDeletedInDb && Storage.isDeletedInDb(db, 'solutions', [
        'sol-' + b.id, 'gp-' + b.id, b.id, b.title ? Storage.slugifyVN(b.title) : ''
      ]);
      if (isDel) return;
      adminMerged.push(Object.assign({}, b));
    });

    adminMerged.sort(function (a, b) {
      return String(a.id).localeCompare(String(b.id), undefined, { numeric: true });
    });

    return adminMerged;
  }

  function subscribe(cb) {
    if (!Storage || typeof cb !== 'function') return function () {};
    return Storage.subscribe('solutions', cb);
  }

  global.CASIC_FRONTEND_SERVICES = {
    getMergedServices: getMergedServices,
    subscribe: subscribe
  };
})(window);
