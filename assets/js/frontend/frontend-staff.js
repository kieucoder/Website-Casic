/* ============================================================================
   CASIC FRONTEND — REAL-TIME STAFF DIRECTORY SYNC ADAPTER
   File: assets/js/frontend/frontend-staff.js
   - Merges casic_admin_db_v1.staff with window.CASIC_STAFF_DATA
   - Reflects Admin Add / Edit / Portrait Upload / Hide / Delete immediately
   - Powers about.html (#doi-ngu-nhan-su) and nhan-su.html?id=...
   ============================================================================ */

(function (global) {
  'use strict';

  var Storage = global.CASIC_STORAGE_SERVICE;

  function normKey(str) {
    return Storage ? Storage.slugifyVN(str || '') : String(str || '').toLowerCase().trim();
  }

  function inferGroup(category, role, fallbackGroup) {
    if (fallbackGroup && fallbackGroup !== 'specialist') return fallbackGroup;
    var cat = normKey(category || '');
    var rl = normKey(role || '');
    if (cat.indexOf('ban-giam-doc') !== -1 || rl.indexOf('giam-doc') !== -1) return 'leadership';
    if (cat.indexOf('hanh-chinh') !== -1 || cat.indexOf('tong-hop') !== -1 || cat.indexOf('ke-toan') !== -1) return 'admin';
    if (cat.indexOf('thong-tin') !== -1 || cat.indexOf('truyen-thong') !== -1 || cat.indexOf('chuyen-doi-so') !== -1) return 'info';
    if (cat.indexOf('dich-vu') !== -1 || cat.indexOf('tu-van') !== -1) return 'service';
    if (cat.indexOf('doi-moi') !== -1 || cat.indexOf('khoi-nghiep') !== -1) return 'innovation';
    return fallbackGroup || 'innovation';
  }

  function getMergedDirectory(baseData) {
    var base = baseData || global.CASIC_STAFF_DATA;
    var baseAll = (base && Array.isArray(base.ORDERED_ALL)) ? base.ORDERED_ALL : [];
    var defaultExp = (base && base.DEFAULT_EXP) || 'Cán bộ, viên chức công tác tại Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC).';
    var db = Storage ? Storage.readDb() : null;

    if (!db || !Array.isArray(db.staff)) {
      return {
        LEADERS: (base && Array.isArray(base.LEADERS)) ? base.LEADERS.slice() : [],
        MEMBERS: (base && Array.isArray(base.MEMBERS)) ? base.MEMBERS.slice() : [],
        ORDERED_ALL: baseAll.slice(),
        DEFAULT_EXP: defaultExp
      };
    }

    var baseByAdminId = {};
    var baseByName = {};
    baseAll.forEach(function (m, idx) {
      if (!m) return;
      var admKey = 'stf-' + String(m.id || (idx + 1)).padStart(2, '0');
      baseByAdminId[admKey] = m;
      baseByAdminId[String(m.id)] = m;
      if (m.name) baseByName[normKey(m.name)] = m;
    });

    var leaders = [];
    var members = [];
    var all = [];

    db.staff.forEach(function (as, idx) {
      if (!as || !as.name) return;
      var st = String(as.status || 'active').toLowerCase();
      if (st !== 'active') return;

      var b = baseByAdminId[String(as.id)] || baseByName[normKey(as.name)] || null;
      var hasIdb = Boolean(as.imageMediaKey || String(as.img || '').indexOf('idb:') === 0);
      var mediaKey = hasIdb ? (as.imageMediaKey || as.img) : '';
      var imgPath = (as.img && String(as.img).indexOf('idb:') !== 0)
        ? as.img
        : ((b && b.img) || 'image/staff/Doi_Ngu_1.jpg');

      var group = inferGroup(as.category, as.role, (b && b.group) || as.group);
      var isLeader = group === 'leadership' || normKey(as.category || '').indexOf('ban-giam-doc') !== -1;
      var isDirector = (b && b.isDirector) || (/^giám đốc/i.test(String(as.role || '').trim()) && !/phó/i.test(String(as.role || '')));

      var person = Object.assign({}, b || {}, {
        id: b ? b.id : as.id,
        adminId: as.id,
        slug: (b && b.slug) || normKey(as.name),
        stt: as.stt || (b && b.stt) || String(idx + 1).padStart(2, '0'),
        name: as.name,
        role: as.role || (b && b.role) || 'Chuyên viên CASIC',
        group: group,
        category: as.category || (b && b.category) || 'Phòng Chuyên môn',
        tag: as.tag || (b && b.tag) || as.category || 'CASIC',
        img: imgPath,
        imageMediaKey: mediaKey,
        degree: as.degree !== undefined ? as.degree : ((b && b.degree) || ''),
        exp: as.exp || (b && b.exp) || defaultExp,
        strength: as.strength || (b && b.strength) || '',
        isDirector: Boolean(isDirector),
        status: st
      });

      all.push(person);
      if (isLeader) leaders.push(person);
      else members.push(person);
    });

    return {
      LEADERS: leaders,
      MEMBERS: members,
      ORDERED_ALL: all,
      DEFAULT_EXP: defaultExp
    };
  }

  function findPerson(baseData, idOrSlug) {
    var dir = getMergedDirectory(baseData);
    var key = String(idOrSlug || '').trim().toLowerCase();
    if (!key) return null;
    return dir.ORDERED_ALL.find(function (p) {
      return (
        String(p.id).toLowerCase() === key ||
        String(p.adminId || '').toLowerCase() === key ||
        String(p.slug || '').toLowerCase() === key ||
        normKey(p.name) === key
      );
    }) || null;
  }

  function subscribe(cb) {
    if (!Storage || typeof cb !== 'function') return function () {};
    return Storage.subscribe('staff', cb);
  }

  global.CASIC_FRONTEND_STAFF = {
    getMergedDirectory: getMergedDirectory,
    findPerson: findPerson,
    subscribe: subscribe
  };
})(window);
