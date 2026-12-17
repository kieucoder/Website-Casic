/* ============================================================================
   CASIC — SHARED ROOM STORE (assets/js/data/room-store.js)
   - Unified CRUD + Status + Booking Guard + Deletion Preservation for rooms.
   - Enforces Section VI: Rooms with booking history CANNOT be deleted!
   - Hidden / Inactive / Maintenance rooms are hidden from public booking lists
     and strictly blocked from new booking submissions.
   ============================================================================ */

(function (global) {
  'use strict';

  var Storage = global.CASIC_STORAGE_SERVICE;
  var Factory = global.CASIC_DATA_STORE;
  if (!Storage || !Factory) return;

  function isRoomActive(room, db) {
    if (!room) return false;
    var st = String(room.status || 'active').toLowerCase();
    if (st !== 'active') return false;
    if (db && Array.isArray(db.facilities) && room.facilityId) {
      var fac = db.facilities.find(function (f) { return f && f.id === room.facilityId; });
      if (fac && String(fac.status || 'active').toLowerCase() !== 'active') return false;
    }
    return true;
  }

  function countRoomBookings(room, db) {
    if (!room) return 0;
    var codes = new Set();
    var count = 0;

    var admBks = (db && Array.isArray(db.roomBookings)) ? db.roomBookings : [];
    admBks.forEach(function (b) {
      if (b && b.roomId === room.id) {
        if (b.code) codes.add(String(b.code).toUpperCase());
        count += 1;
      }
    });

    var pubBks = Storage.readPublicList(Storage.PUB_KEYS.bookings);
    pubBks.forEach(function (b) {
      if (!b || b.roomId !== room.id) return;
      var codeKey = String(b.code || '').toUpperCase();
      if (codeKey && codes.has(codeKey)) return;
      count += 1;
    });

    return count;
  }

  var store = Factory.createStore({
    collection: 'rooms',
    prefix: 'rm',
    moduleLabel: 'Quản lý phòng',
    matchByCode: true,
    isPublicVisible: function (r) {
      return isRoomActive(r, Storage.readDb());
    },
    validate: function (data) {
      if (!String(data.code || '').trim()) return { ok: false, message: 'Vui lòng nhập Mã phòng.' };
      if (!String(data.name || '').trim()) return { ok: false, message: 'Vui lòng nhập Tên phòng / không gian.' };
      if (!String(data.facilityId || '').trim()) return { ok: false, message: 'Vui lòng chọn Cơ sở trực thuộc.' };
      return { ok: true };
    },
    canDelete: function (room, db) {
      var refCount = countRoomBookings(room, db);
      if (refCount > 0) {
        return {
          ok: false,
          blocked: true,
          refCount: refCount,
          suggestedStatus: 'inactive',
          reason: 'Không thể xóa phòng "' + room.name + '" vì đang có ' + refCount + ' lịch sử đặt phòng tham chiếu. Vui lòng chuyển sang trạng thái "Ngừng hoạt động" hoặc "Đang ẩn" để bảo toàn lịch sử.'
        };
      }
      return { ok: true, blocked: false, refCount: 0 };
    }
  });

  store.isBookable = function (roomId) {
    var db = Storage.readDb();
    if (!db || !Array.isArray(db.rooms)) {
      return { ok: true, status: 'active' };
    }
    var room = db.rooms.find(function (r) { return r && r.id === roomId; });
    if (!room) {
      // Room might exist only in static catalog if DB wasn't updated, check static
      return { ok: false, status: 'not_found', reason: 'Không tìm thấy phòng yêu cầu trong hệ thống.' };
    }
    var st = String(room.status || 'active').toLowerCase();
    if (st === 'inactive') {
      return { ok: false, status: st, reason: 'Phòng "' + room.name + '" hiện đã ngừng hoạt động và không tiếp nhận đặt lịch mới.' };
    }
    if (st === 'hidden') {
      return { ok: false, status: st, reason: 'Phòng "' + room.name + '" hiện đang tạm ẩn và không khả dụng để đặt lịch.' };
    }
    if (st === 'maintenance') {
      return { ok: false, status: st, reason: 'Phòng "' + room.name + '" hiện đang bảo trì và tạm ngưng đặt lịch.' };
    }
    if (Array.isArray(db.facilities) && room.facilityId) {
      var fac = db.facilities.find(function (f) { return f && f.id === room.facilityId; });
      if (fac && String(fac.status || 'active').toLowerCase() !== 'active') {
        return { ok: false, status: 'facility_inactive', reason: 'Cơ sở "' + fac.name + '" hiện đang tạm ngừng hoạt động.' };
      }
    }
    return { ok: true, status: 'active', room: Storage.clone(room) };
  };

  store.countBookings = function (room) {
    return countRoomBookings(room, Storage.readDb());
  };

  global.CASIC_ROOM_STORE = store;
})(window);
