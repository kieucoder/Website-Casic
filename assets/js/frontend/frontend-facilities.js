/* ============================================================================
   CASIC FRONTEND — REAL-TIME FACILITIES / ECOSYSTEM HUBS SYNC ADAPTER
   File: assets/js/frontend/frontend-facilities.js
   - Merges casic_admin_db_v1.facilities with window.CASIC_ECOSYSTEM_HUBS
   - Reflects Admin Add / Edit / Image Upload / Deactivate / Delete immediately
   - Powers he-sinh-thai.html, chi-tiet-co-so.html, and Footer 05-Hub cards
   ============================================================================ */

(function (global) {
  'use strict';

  var Storage = global.CASIC_STORAGE_SERVICE;

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function normKey(str) {
    return Storage ? Storage.slugifyVN(str || '') : String(str || '').toLowerCase().trim();
  }

  function buildGoogleMapForAddress(name, address) {
    var q = encodeURIComponent((address || name || 'TP. Cần Thơ') + ', Việt Nam');
    return {
      embedUrl: 'https://maps.google.com/maps?q=' + q + '&t=&z=15&ie=UTF8&iwloc=&output=embed',
      directionsUrl: 'https://www.google.com/maps/search/?api=1&query=' + q,
      coordinates: { verified: false, lat: null, lng: null }
    };
  }

  function getMergedHubs(baseHubs, opts) {
    var o = opts || {};
    var includeInactive = Boolean(o.includeInactive);
    var base = Array.isArray(baseHubs) ? baseHubs : (Array.isArray(global.CASIC_ECOSYSTEM_HUBS) ? global.CASIC_ECOSYSTEM_HUBS : []);
    var db = Storage ? Storage.readDb() : null;

    if (!db || !Array.isArray(db.facilities)) {
      return base.slice();
    }

    var baseById = {};
    var baseByNorm = {};
    base.forEach(function (h) {
      if (!h) return;
      if (h.id) baseById[String(h.id).toLowerCase()] = h;
      if (h.name) baseByNorm[normKey(h.name)] = h;
    });

    var settings = db.settings || {};
    var sitePhone = settings.hotline || '02923 824 031';
    var sitePhoneHref = 'tel:' + String(sitePhone).replace(/[^\d+]/g, '');
    var siteEmail = settings.email || 'casic@cantho.gov.vn';

    var out = [];
    db.facilities.forEach(function (af, idx) {
      if (!af || !af.id) return;
      var st = String(af.status || 'active').toLowerCase();
      if (!includeInactive && st !== 'active') return;

      var b = baseById[String(af.id).toLowerCase()] || baseByNorm[normKey(af.name)] || null;
      var hubNum = af.hubNumber || (b && b.hubNumber) || (idx + 1);
      var idxStr = pad2(out.length + 1);
      var hasIdb = Boolean(af.imageMediaKey || String(af.image || '').indexOf('idb:') === 0);
      var mediaKey = hasIdb ? (af.imageMediaKey || af.image) : '';
      var imgPath = (af.image && String(af.image).indexOf('idb:') !== 0)
        ? af.image
        : ((b && b.cardImage) || 'image/hubs/05-casic-complex.png');

      var addr = af.address || (b && b.address) || 'TP. Cần Thơ';
      var name = af.name || (b && b.name) || 'Cơ sở CASIC';
      var desc = af.description || (b && b.shortDesc) || '';
      var hours = af.operatingHours || '07:00 – 17:00 (Thứ 2 – Thứ 6)';

      var mapObj = (b && b.map && addr === b.address)
        ? b.map
        : buildGoogleMapForAddress(name, addr);

      var contactObj = Object.assign({
        phone: sitePhone,
        phoneHref: sitePhoneHref,
        email: siteEmail,
        note: 'Giờ hoạt động: ' + hours
      }, (b && b.contact) || {}, {
        phone: sitePhone,
        phoneHref: sitePhoneHref,
        email: siteEmail
      });

      var overviewArr = (b && Array.isArray(b.overview) && (!af.description || af.description === b.shortDesc))
        ? b.overview
        : (desc ? String(desc).split(/\n+/).filter(Boolean) : [name + ' — ' + addr]);

      var highlightsArr = (b && Array.isArray(b.highlights) && b.highlights.length)
        ? b.highlights.map(function (hl) {
            if (hl && String(hl.label || '').toLowerCase().indexOf('giờ') !== -1) {
              return { label: hl.label, value: hours };
            }
            return hl;
          })
        : [
            { label: 'Mã cơ sở', value: af.code || ('CS-' + idxStr) },
            { label: 'Giờ hoạt động', value: hours },
            { label: 'Trạng thái', value: st === 'active' ? 'Đang hoạt động' : 'Tạm ngừng' }
          ];

      out.push(Object.assign({
        areaTag: 'TP. Cần Thơ • Hệ sinh thái CASIC',
        role: 'Cơ sở thuộc Hệ thống Đổi mới sáng tạo CASIC',
        functions: desc ? [desc] : ['Hỗ trợ hoạt động khởi nghiệp, đổi mới sáng tạo và kết nối doanh nghiệp tại TP. Cần Thơ.'],
        activities: ['Tiếp đón tổ chức, doanh nghiệp, startup và triển khai hoạt động theo lịch đăng ký.'],
        labs: [],
        gallery: [],
        bookingSupported: true
      }, b || {}, {
        id: af.id,
        code: af.code || ('CS-' + idxStr),
        hubNumber: hubNum,
        index: idxStr,
        name: name,
        shortName: (b && b.name === name) ? (b.shortName || name) : name,
        address: addr,
        shortDesc: desc,
        operatingHours: hours,
        overview: overviewArr,
        highlights: highlightsArr,
        cardImage: imgPath,
        cardImageAlt: name + ' — ' + addr,
        imageMediaKey: mediaKey,
        map: mapObj,
        contact: contactObj,
        status: st
      }));
    });

    return out;
  }

  function findHub(baseHubs, idOrNum) {
    var list = getMergedHubs(baseHubs, { includeInactive: false });
    if (!list.length) return null;
    var key = String(idOrNum || '').trim().toLowerCase();
    if (!key) return list[0];
    return list.find(function (h) {
      return (
        String(h.id || '').toLowerCase() === key ||
        String(h.hubNumber || '') === key ||
        String(h.index || '').toLowerCase() === key ||
        String(h.code || '').toLowerCase() === key
      );
    }) || list[0];
  }

  function subscribe(cb) {
    if (!Storage || typeof cb !== 'function') return function () {};
    var u1 = Storage.subscribe('facilities', cb);
    var u2 = Storage.subscribe('rooms', cb);
    var u3 = Storage.subscribe('settings', cb);
    return function () { u1(); u2(); u3(); };
  }

  global.CASIC_FRONTEND_FACILITIES = {
    getMergedHubs: getMergedHubs,
    findHub: findHub,
    subscribe: subscribe
  };
})(window);
