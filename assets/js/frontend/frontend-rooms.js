/* ============================================================================
   CASIC FRONTEND — REAL-TIME ROOMS SYNC ADAPTER
   File: assets/js/frontend/frontend-rooms.js
   - Hydrates CASIC_ROOMS_CATALOG live from casic_admin_db_v1 (rooms & facilities)
   - Reflects Admin edits: name, capacity, priceInfo, equipment, uploaded image
   - Hides inactive / hidden / maintenance rooms from public booking lists
   - Strictly blocks booking inactive / hidden / maintenance rooms!
   ============================================================================ */

(function (global) {
  'use strict';

  var Storage = global.CASIC_STORAGE_SERVICE;
  var RoomStore = global.CASIC_ROOM_STORE;

  function mapEquipmentStrings(list) {
    if (!Array.isArray(list) || !list.length) {
      return [{ icon: 'wifi', label: 'Wi-Fi tốc độ cao & trang thiết bị tiêu chuẩn CASIC' }];
    }
    return list.map(function (eq) {
      if (eq && typeof eq === 'object' && eq.label) return eq;
      var txt = String(eq || '').trim();
      var lower = txt.toLowerCase();
      var icon = 'layout';
      if (lower.indexOf('wifi') !== -1 || lower.indexOf('mạng') !== -1) icon = 'wifi';
      else if (lower.indexOf('màn hình') !== -1 || lower.indexOf('chiếu') !== -1 || lower.indexOf('led') !== -1 || lower.indexOf('maxhub') !== -1) icon = 'screen';
      else if (lower.indexOf('micro') !== -1 || lower.indexOf('âm thanh') !== -1 || lower.indexOf('loa') !== -1) icon = 'mic';
      else if (lower.indexOf('trực tuyến') !== -1 || lower.indexOf('camera') !== -1 || lower.indexOf('video') !== -1) icon = 'video';
      else if (lower.indexOf('bảng') !== -1) icon = 'board';
      else if (lower.indexOf('điện') !== -1) icon = 'power';
      else if (lower.indexOf('lạnh') !== -1 || lower.indexOf('điều hòa') !== -1) icon = 'ac';
      return { icon: icon, label: txt };
    });
  }

  function getMergedFacilities(baseFacilities, opts) {
    var o = opts || {};
    var includeInactive = Boolean(o.includeInactive);
    var base = Array.isArray(baseFacilities) ? baseFacilities : [];
    var db = Storage ? Storage.readDb() : null;
    if (!db || !Array.isArray(db.facilities)) {
      return base.slice();
    }
    if (!db.facilities.length) {
      if (db._deleted && Array.isArray(db._deleted.facilities) && db._deleted.facilities.length) return [];
      return base.slice();
    }

    var baseById = {};
    base.forEach(function (f) { if (f && f.id) baseById[f.id] = f; });
    var result = [];

    db.facilities.forEach(function (af, idx) {
      if (!af) return;
      var st = String(af.status || 'active').toLowerCase();
      if (!includeInactive && st !== 'active') return;
      var b = baseById[af.id] || {};
      var hasIdb = Boolean(af.imageMediaKey || String(af.image || '').indexOf('idb:') === 0);
      result.push(Object.assign({}, b, {
        id: af.id,
        hubNumber: af.hubNumber || b.hubNumber || (idx + 1),
        code: af.code || b.code || ('0' + (idx + 1)),
        name: af.name || b.name || '',
        address: af.address || b.address || '',
        shortDesc: af.description || b.shortDesc || '',
        operatingHours: af.operatingHours || b.operatingHours || '07:00 – 17:00 (Thứ 2 – Thứ 6)',
        image: (af.image && String(af.image).indexOf('idb:') !== 0) ? af.image : (b.image || 'image/hubs/05-casic-complex.png'),
        imageMediaKey: hasIdb ? (af.imageMediaKey || af.image) : '',
        status: st
      }));
    });

    return result;
  }

  function getMergedRooms(baseRooms, opts) {
    var o = opts || {};
    var includeInactive = Boolean(o.includeInactive);
    var base = Array.isArray(baseRooms) ? baseRooms : [];
    var db = Storage ? Storage.readDb() : null;
    if (!db || !Array.isArray(db.rooms)) {
      return base.slice();
    }

    var baseById = {};
    base.forEach(function (r) { if (r && r.id) baseById[r.id] = r; });

    var facStatusMap = {};
    (db.facilities || []).forEach(function (f) {
      if (f && f.id) facStatusMap[f.id] = String(f.status || 'active').toLowerCase();
    });

    var result = [];
    db.rooms.forEach(function (ar) {
      if (!ar || !ar.id) return;
      var st = String(ar.status || 'active').toLowerCase();
      var facSt = facStatusMap[ar.facilityId] || 'active';
      var isActive = (st === 'active' && facSt === 'active');
      if (!includeInactive && !isActive) return;

      var b = baseById[ar.id] || null;
      var maxCap = parseInt(ar.capacity, 10) || (b && b.maxCap) || 20;
      var minCap = (b && b.minCap && b.minCap <= maxCap) ? b.minCap : Math.max(1, Math.round(maxCap * 0.4));
      var hasIdb = Boolean(ar.imageMediaKey || String(ar.image || '').indexOf('idb:') === 0);
      var mediaKey = hasIdb ? (ar.imageMediaKey || ar.image) : '';
      var coverImg = (ar.image && String(ar.image).indexOf('idb:') !== 0)
        ? ar.image
        : ((b && b.coverImage) || 'image/hubs/05-casic-complex.png');
      if (String(coverImg).indexOf('uploads/') === 0 && global.CASIC_MEDIA_STORE && typeof global.CASIC_MEDIA_STORE.resolveRelativePath === 'function') {
        coverImg = global.CASIC_MEDIA_STORE.resolveRelativePath(coverImg, false);
      }

      var equipList = Array.isArray(ar.equipment) && ar.equipment.length
        ? mapEquipmentStrings(ar.equipment)
        : ((b && b.equipmentList) || mapEquipmentStrings([]));

      var resolveGalSrc = function (srcStr) {
        var s = String(srcStr || '').trim();
        if (s.indexOf('uploads/') === 0 && global.CASIC_MEDIA_STORE && typeof global.CASIC_MEDIA_STORE.resolveRelativePath === 'function') {
          return global.CASIC_MEDIA_STORE.resolveRelativePath(s, false);
        }
        return s;
      };
      var gallery = Array.isArray(ar.gallery) && ar.gallery.length
        ? ar.gallery.map(function (g) {
            return {
              src: resolveGalSrc(g && (g.src || g.url)),
              mediaKey: (g && g.mediaKey) || '',
              caption: (g && g.caption) || ar.name
            };
          }).filter(function (g) { return g.src || g.mediaKey; })
        : ((b && Array.isArray(b.gallery)) ? b.gallery.slice() : []);

      if (hasIdb) {
        if (!gallery.some(function (g) { return g.mediaKey === mediaKey; })) {
          gallery.unshift({ src: coverImg, mediaKey: mediaKey, caption: ar.name + ' (Ảnh cập nhật)' });
        }
      } else if (!gallery.length || gallery[0].src !== coverImg) {
        gallery.unshift({ src: coverImg, caption: ar.name });
      }

      var merged = Object.assign({
        minCap: minCap,
        maxCap: maxCap,
        defaultAttendees: Math.min(maxCap, Math.max(minCap, 10)),
        purposes: ['hop', 'dao-tao', 'lam-viec'],
        purposeLabels: ['Họp & làm việc', 'Đào tạo / hội thảo', 'Kết nối đối tác'],
        isDemoData: true,
        demoNote: 'Vui lòng gửi yêu cầu để CASIC kiểm tra và xác nhận thời gian sử dụng.'
      }, b || {}, {
        id: ar.id,
        code: ar.code || (b && b.code) || '',
        facilityId: ar.facilityId || (b && b.facilityId) || 'casic-hub',
        name: ar.name || (b && b.name) || 'Không gian CASIC',
        category: ar.category || (b && b.category) || 'Phòng họp',
        maxCap: maxCap,
        capacityLabel: ar.capacityLabel || (minCap + ' – ' + maxCap + ' người'),
        priceInfo: ar.priceInfo || 'Liên hệ CASIC để xác nhận chính sách hỗ trợ sử dụng',
        shortDesc: ar.description || (b && b.shortDesc) || '',
        functionalDesc: ar.description ? String(ar.description).split(/\n+/).filter(Boolean) : ((b && b.functionalDesc) || []),
        featuredAmenities: equipList.slice(0, 4).map(function (e) { return e.label; }),
        equipmentList: equipList,
        coverImage: coverImg,
        imageMediaKey: mediaKey,
        gallery: gallery,
        status: st,
        isBookable: isActive
      });

      result.push(merged);
    });

    return result;
  }

  function checkRoomBookable(roomId) {
    if (RoomStore && typeof RoomStore.isBookable === 'function') {
      return RoomStore.isBookable(roomId);
    }
    return { ok: true, status: 'active' };
  }

  function subscribe(cb) {
    if (!Storage || typeof cb !== 'function') return function () {};
    var u1 = Storage.subscribe('rooms', cb);
    var u2 = Storage.subscribe('facilities', cb);
    return function () { u1(); u2(); };
  }

  global.CASIC_FRONTEND_ROOMS = {
    getMergedFacilities: getMergedFacilities,
    getMergedRooms: getMergedRooms,
    checkRoomBookable: checkRoomBookable,
    subscribe: subscribe
  };
})(window);
