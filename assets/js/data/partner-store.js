/* ============================================================================
   CASIC — SHARED PARTNER STORE (assets/js/data/partner-store.js)
   - Manages the 06 official CASIC ecosystem partner groups across Admin & Web.
   - Maps Vietnamese group labels <-> public category keys seamlessly.
   ============================================================================ */

(function (global) {
  'use strict';

  var Storage = global.CASIC_STORAGE_SERVICE;
  var Factory = global.CASIC_DATA_STORE;
  if (!Storage || !Factory) return;

  var GROUP_MAP = {
    'Cơ quan quản lý nhà nước': 'gov',
    'Viện nghiên cứu': 'institute',
    'Trường đại học': 'university',
    'Doanh nghiệp': 'business',
    'Chuyên gia và nhà khoa học': 'experts',
    'Startup và nhà đầu tư': 'startup'
  };

  var KEY_TO_GROUP = {
    gov: 'Cơ quan quản lý nhà nước',
    institute: 'Viện nghiên cứu',
    university: 'Trường đại học',
    business: 'Doanh nghiệp',
    experts: 'Chuyên gia và nhà khoa học',
    startup: 'Startup và nhà đầu tư'
  };

  function mapGroupToCategoryKey(groupName) {
    if (!groupName) return 'business';
    if (GROUP_MAP[groupName]) return GROUP_MAP[groupName];
    var s = Storage.slugifyVN(groupName);
    if (s.indexOf('nha-nuoc') !== -1 || s.indexOf('co-quan') !== -1) return 'gov';
    if (s.indexOf('vien') !== -1) return 'institute';
    if (s.indexOf('dai-hoc') !== -1 || s.indexOf('truong') !== -1) return 'university';
    if (s.indexOf('chuyen-gia') !== -1 || s.indexOf('khoa-hoc') !== -1) return 'experts';
    if (s.indexOf('startup') !== -1 || s.indexOf('dau-tu') !== -1) return 'startup';
    return 'business';
  }

  function isPublicVisible(p) {
    if (!p) return false;
    var st = String(p.status || 'active').toLowerCase();
    if (st === 'hidden' || st === 'inactive') return false;
    if (p.visible === false) return false;
    return true;
  }

  var store = Factory.createStore({
    collection: 'partners',
    prefix: 'prt',
    moduleLabel: 'Đối tác CASIC',
    isPublicVisible: isPublicVisible,
    validate: function (data) {
      if (!String(data.name || '').trim()) return { ok: false, message: 'Vui lòng nhập Tên đối tác.' };
      if (!String(data.group || '').trim()) return { ok: false, message: 'Vui lòng chọn Nhóm đối tác.' };
      return { ok: true };
    },
    onStatusPatch: function (status, patch) {
      var isVis = (status === 'active' || status === 'visible');
      return Object.assign({}, patch, { visible: isVis, status: isVis ? 'active' : status });
    }
  });

  store.GROUP_MAP = GROUP_MAP;
  store.KEY_TO_GROUP = KEY_TO_GROUP;
  store.mapGroupToCategoryKey = mapGroupToCategoryKey;
  store.isPublicVisible = isPublicVisible;

  global.CASIC_PARTNER_STORE = store;
})(window);
