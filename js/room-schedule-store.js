/* ============================================================================
   CASIC.VN — PER-ROOM AVAILABILITY & TIME-SLOT SCHEDULE STORE
   File: js/room-schedule-store.js
   - Manages independent per-room reservations in localStorage (Backend-ready)
   - Time slots: 07:00–11:00 (Morning) & 13:00–17:00 (Afternoon), 1h intervals
   - Enforces strict overlap prevention against 'confirmed' and 'pending' slots
   - Releases slots automatically when a reservation is 'canceled' or 'rejected'
   - Seeds structured demo reservations once per room without duplicates so the
     SIHUB-inspired availability calendar renders realistically right away
   ============================================================================ */

(function (global) {
  'use strict';

  var STORAGE_KEY = 'casic_room_schedule_v1';
  var HANDOFF_KEY = 'casic_room_booking_handoff_v1';

  // Standard 8 hourly time slots for CASIC room booking
  var TIME_SLOTS = [
    { id: '07:00-08:00', start: '07:00', end: '08:00', session: 'morning' },
    { id: '08:00-09:00', start: '08:00', end: '09:00', session: 'morning' },
    { id: '09:00-10:00', start: '09:00', end: '10:00', session: 'morning' },
    { id: '10:00-11:00', start: '10:00', end: '11:00', session: 'morning' },
    { id: '13:00-14:00', start: '13:00', end: '14:00', session: 'afternoon' },
    { id: '14:00-15:00', start: '14:00', end: '15:00', session: 'afternoon' },
    { id: '15:00-16:00', start: '15:00', end: '16:00', session: 'afternoon' },
    { id: '16:00-17:00', start: '16:00', end: '17:00', session: 'afternoon' }
  ];

  // Shared operating-hours rule derived from CASIC room schedule config
  var OPERATING_HOURS = {
    open: '07:00',
    close: '17:00',
    minDurationMinutes: 30,
    sameDayOnly: true
  };

  var KNOWN_RESERVATION_STATUSES = ['confirmed', 'pending', 'canceled', 'rejected', 'done', 'pending_change'];
  var MY_BOOKINGS_STORAGE_KEY = 'casic_bookings';
  var RECEIPTS_STORAGE_KEY = 'casic_booking_receipts_v1';
  var CHANGE_REQUESTS_STORAGE_KEY = 'casic_booking_change_requests_v1';

  // Future Backend REST API hook configuration
  var API_CONFIG = {
    apiBaseUrl: (global.CASIC_BOOKING_CONFIG && global.CASIC_BOOKING_CONFIG.apiBaseUrl) || '',
    endpoints: {
      roomSchedule: '/api/rooms/:roomId/schedule',
      checkAvailability: '/api/rooms/:roomId/availability'
    }
  };

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toIsoDate(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function parseIsoDate(iso) {
    var m = String(iso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0);
    return isNaN(d.getTime()) ? null : d;
  }

  function formatDisplayDate(iso) {
    var d = parseIsoDate(iso);
    if (!d) return String(iso || '');
    return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  function timeToMinutes(hhmm) {
    var parts = String(hhmm || '').split(':');
    if (parts.length !== 2) return -1;
    var h = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m)) return -1;
    return h * 60 + m;
  }

  function formatDurationVN(totalMinutes) {
    if (!totalMinutes || totalMinutes <= 0) return '0 giờ';
    var h = Math.floor(totalMinutes / 60);
    var m = totalMinutes % 60;
    if (h > 0 && m > 0) return h + ' giờ ' + m + ' phút';
    if (h > 0) return h + ' giờ';
    return m + ' phút';
  }

  function intervalsOverlap(startA, endA, startB, endB) {
    var sA = timeToMinutes(startA);
    var eA = timeToMinutes(endA);
    var sB = timeToMinutes(startB);
    var eB = timeToMinutes(endB);
    if (sA < 0 || eA < 0 || sB < 0 || eB < 0) return false;
    return sA < eB && sB < eA;
  }

  function safeGet(key) {
    try {
      return global.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSet(key, val) {
    try {
      global.localStorage.setItem(key, val);
      return true;
    } catch (_) {
      return false;
    }
  }

  function safeParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      var parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function addDays(baseDate, offsetDays) {
    return new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offsetDays, 0, 0, 0, 0);
  }

  /* --------------------------------------------------------------------------
     1. STRUCTURED PER-ROOM DEMO SCHEDULE SEED (IDEMPOTENT)
     Generates distinct, realistic confirmed & pending intervals per room
     relative to today's date so every room has its own independent calendar.
     -------------------------------------------------------------------------- */
  function buildSeedForRoom(roomId, baseDate) {
    var today = baseDate instanceof Date ? baseDate : new Date();
    var hash = 0;
    var idStr = String(roomId || 'default');
    for (var i = 0; i < idStr.length; i += 1) {
      hash = ((hash << 5) - hash + idStr.charCodeAt(i)) | 0;
    }
    var shift = Math.abs(hash) % 3; // 0, 1, or 2 — differentiates schedules across rooms

    var patterns = [
      { dayOffset: 1 + shift, start: '08:00', end: '11:00', status: 'confirmed', title: 'Họp chuyên đề hệ sinh thái ĐMST' },
      { dayOffset: 2 + shift, start: '13:00', end: '16:00', status: 'confirmed', title: 'Phiên làm việc cùng đối tác công nghệ' },
      { dayOffset: 3 + shift, start: '08:00', end: '10:00', status: 'confirmed', title: 'Tư vấn sở hữu trí tuệ doanh nghiệp' },
      { dayOffset: 3 + shift, start: '14:00', end: '16:00', status: 'pending', title: 'Đăng ký họp nhóm dự án khởi nghiệp' },
      { dayOffset: 5 + shift, start: '09:00', end: '11:00', status: 'pending', title: 'Đề xuất hội thảo chuyên đề chuyển đổi số' },
      { dayOffset: 6 + shift, start: '07:00', end: '10:00', status: 'confirmed', title: 'Tập huấn kỹ năng thương mại hóa sản phẩm' },
      { dayOffset: 8 + shift, start: '13:00', end: '17:00', status: 'pending', title: 'Họp kết nối viện – trường & doanh nghiệp' },
      { dayOffset: 10 + shift, start: '08:00', end: '11:00', status: 'confirmed', title: 'Diễn đàn kết nối cung cầu công nghệ' },
      { dayOffset: 12 + shift, start: '14:00', end: '17:00', status: 'pending', title: 'Thuyết trình gọi vốn nhóm startup' }
    ];

    return patterns.map(function (p, idx) {
      var targetDate = addDays(today, p.dayOffset);
      return {
        id: 'seed-' + idStr + '-' + (idx + 1),
        code: 'SEED-' + idStr.slice(0, 6).toUpperCase() + '-' + pad2(idx + 1),
        roomId: idStr,
        date: toIsoDate(targetDate),
        startTime: p.start,
        endTime: p.end,
        status: p.status, // 'confirmed' | 'pending' | 'canceled' | 'rejected'
        title: p.title,
        isDemoSeed: true
      };
    });
  }

  function loadStoreMap() {
    var raw = safeGet(STORAGE_KEY);
    var parsed = safeParse(raw, null);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { seededRooms: {}, reservations: [] };
    }
    if (!parsed.seededRooms || typeof parsed.seededRooms !== 'object') parsed.seededRooms = {};
    if (!Array.isArray(parsed.reservations)) parsed.reservations = [];
    return parsed;
  }

  function saveStoreMap(storeObj) {
    safeSet(STORAGE_KEY, JSON.stringify(storeObj));
    global.dispatchEvent(new CustomEvent('casic:room-schedule:updated'));
  }

  function ensureRoomSeeded(roomId) {
    var cleanId = String(roomId || '').trim();
    if (!cleanId) return loadStoreMap();

    var store = loadStoreMap();
    if (!store.seededRooms[cleanId]) {
      var seeds = buildSeedForRoom(cleanId, new Date());
      store.reservations = store.reservations.concat(seeds);
      store.seededRooms[cleanId] = true;
      saveStoreMap(store);
    }
    return store;
  }

  /* --------------------------------------------------------------------------
     2. READ / QUERY ROOM RESERVATIONS & AVAILABILITY
     -------------------------------------------------------------------------- */
  function isBlockingStatus(status) {
    var s = String(status || '').toLowerCase();
    return s === 'confirmed' || s === 'pending';
  }

  /**
   * Returns all active (confirmed or pending) reservations for a specific room.
   * Canceled / rejected bookings are excluded so their slots are automatically freed.
   */
  function getActiveReservationsForRoom(roomId) {
    var cleanId = String(roomId || '').trim();
    if (!cleanId) return [];
    var store = ensureRoomSeeded(cleanId);
    return store.reservations
      .filter(function (r) {
        return r && r.roomId === cleanId && isBlockingStatus(r.status);
      })
      .map(function (r) {
        return Object.assign({}, r);
      })
      .sort(function (a, b) {
        if (a.date !== b.date) return a.date < b.date ? -1 : 1;
        return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
      });
  }

  function getReservationsForDate(roomId, dateIso) {
    return getActiveReservationsForRoom(roomId).filter(function (r) {
      return r.date === dateIso;
    });
  }

  function getReservationsForMonth(roomId, year, monthIndex0) {
    var prefix = year + '-' + pad2(monthIndex0 + 1) + '-';
    return getActiveReservationsForRoom(roomId).filter(function (r) {
      return r.date && r.date.indexOf(prefix) === 0;
    });
  }

  function isSlotInPast(dateIso, slotStart, nowDate) {
    var now = nowDate instanceof Date ? nowDate : new Date();
    var d = parseIsoDate(dateIso);
    if (!d) return true;
    var todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    if (d.getTime() < todayStart.getTime()) return true;
    if (d.getTime() > todayStart.getTime()) return false;

    // Same day -> check start hour vs current local time
    var startMins = timeToMinutes(slotStart);
    var nowMins = now.getHours() * 60 + now.getMinutes();
    return startMins <= nowMins;
  }

  /**
   * Evaluate all 8 hourly slots for a given room + date.
   * Status values: 'available' | 'confirmed' | 'pending' | 'past'
   */
  function getDaySlotStates(roomId, dateIso, nowDate) {
    var now = nowDate instanceof Date ? nowDate : new Date();
    var dayReservations = getReservationsForDate(roomId, dateIso);

    return TIME_SLOTS.map(function (slot, index) {
      var overlapping = dayReservations.filter(function (r) {
        return intervalsOverlap(slot.start, slot.end, r.startTime, r.endTime);
      });

      var past = isSlotInPast(dateIso, slot.start, now);
      var status = 'available';
      var reservation = null;

      // Confirmed takes precedence over pending; past slots cannot be booked
      var confirmedHit = overlapping.find(function (r) { return r.status === 'confirmed'; });
      var pendingHit = overlapping.find(function (r) { return r.status === 'pending'; });

      if (confirmedHit) {
        status = 'confirmed';
        reservation = confirmedHit;
      } else if (pendingHit) {
        status = 'pending';
        reservation = pendingHit;
      } else if (past) {
        status = 'past';
      }

      return {
        index: index,
        id: slot.id,
        start: slot.start,
        end: slot.end,
        session: slot.session,
        status: status,
        selectable: status === 'available',
        reservation: reservation
      };
    });
  }

  /**
   * Check whether a requested time range [startTime, endTime) on dateIso for roomId
   * conflicts with any confirmed/pending reservation or falls in the past.
   */
  function checkRangeAvailability(roomId, dateIso, startTime, endTime, nowDate) {
    var sMin = timeToMinutes(startTime);
    var eMin = timeToMinutes(endTime);
    if (!dateIso || !parseIsoDate(dateIso)) {
      return { ok: false, reason: 'Ngày sử dụng không hợp lệ.' };
    }
    if (sMin < 0 || eMin < 0 || eMin <= sMin) {
      return { ok: false, reason: 'Giờ kết thúc phải sau giờ bắt đầu.' };
    }
    if (isSlotInPast(dateIso, startTime, nowDate)) {
      return { ok: false, reason: 'Khung giờ đã qua hoặc không còn khả dụng. Vui lòng chọn thời gian khác.' };
    }

    var dayReservations = getReservationsForDate(roomId, dateIso);
    var conflict = dayReservations.find(function (r) {
      return intervalsOverlap(startTime, endTime, r.startTime, r.endTime);
    });

    if (conflict) {
      var label = conflict.status === 'confirmed' ? 'đã được xác nhận đặt' : 'đang chờ xác nhận';
      return {
        ok: false,
        conflict: conflict,
        reason:
          'Khung giờ bạn chọn bị trùng với lịch ' + label + ' (' +
          conflict.startTime + ' – ' + conflict.endTime + '). Vui lòng chọn khung giờ khác.'
      };
    }

    return { ok: true, durationMinutes: eMin - sMin };
  }

  /* --------------------------------------------------------------------------
     3. MUTATIONS: ADD RESERVATION & SYNC STATUS (CONFIRM / CANCEL / REJECT)
     -------------------------------------------------------------------------- */
  function addReservation(entry) {
    if (!entry || !entry.roomId || !entry.date || !entry.startTime || !entry.endTime) {
      return null;
    }
    var store = ensureRoomSeeded(entry.roomId);
    var code = String(entry.code || '').trim();

    // Prevent duplicate entry with same booking code
    if (code) {
      var dup = store.reservations.find(function (r) {
        return r && r.code && String(r.code).toUpperCase() === code.toUpperCase();
      });
      if (dup) return dup;
    }

    var rec = {
      id: 'res-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      code: code || ('CASIC-RES-' + Date.now()),
      roomId: String(entry.roomId).trim(),
      facilityId: String(entry.facilityId || '').trim(),
      date: String(entry.date).trim(),
      startTime: String(entry.startTime).trim(),
      endTime: String(entry.endTime).trim(),
      status: entry.status === 'confirmed' ? 'confirmed' : 'pending',
      title: String(entry.title || 'Yêu cầu đặt phòng CASIC').trim(),
      customerName: String(entry.customerName || '').trim(),
      userId: entry.userId || null,
      createdAt: entry.createdAt || new Date().toISOString(),
      isDemoSeed: false
    };

    store.reservations.push(rec);
    saveStoreMap(store);
    return rec;
  }

  /**
   * Update reservation status by booking code ('confirmed' | 'pending' | 'canceled' | 'rejected').
   * Marking 'canceled' or 'rejected' immediately frees those time slots on the room calendar.
   */
  function updateStatusByCode(code, nextStatus) {
    var target = String(code || '').trim().toUpperCase();
    if (!target) return false;

    var store = loadStoreMap();
    var updated = false;
    store.reservations = store.reservations.map(function (r) {
      if (r && String(r.code || '').toUpperCase() === target) {
        updated = true;
        return Object.assign({}, r, { status: String(nextStatus || '').toLowerCase() });
      }
      return r;
    });

    if (updated) {
      saveStoreMap(store);
    }
    return updated;
  }

  /* --------------------------------------------------------------------------
     3B. REAL-DATA AVAILABILITY ENGINE FOR RESCHEDULING (STRICT & FAIL-CLOSED)
     - Validates localStorage & CASIC_ROOMS_CATALOG integrity before checking.
     - Filters strictly by facilityId, roomId, and dateIso.
     - Applies overlap rule: newStart < existingEnd && newEnd > existingStart.
     - Excludes ONLY the exact bookingId / bookingCode currently being edited
       (NEVER excludes other bookings of the same user or other users).
     - Accounts for confirmed, pending, and PENDING_CHANGE holds while freeing
       canceled / rejected / done reservations.
     -------------------------------------------------------------------------- */
  function parseTimeRangeFromRecord(record) {
    if (!record) return { start: '', end: '' };
    var start = String(record.startTime || '').trim();
    var end = String(record.endTime || '').trim();
    if (!start || !end) {
      var rangeStr = String(record.timeRange || '').trim();
      var m = rangeStr.match(/(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})/);
      if (m) {
        if (!start) start = pad2(parseInt(m[1].split(':')[0], 10)) + ':' + m[1].split(':')[1];
        if (!end) end = pad2(parseInt(m[2].split(':')[0], 10)) + ':' + m[2].split(':')[1];
      }
    }
    if (!start && record.slot) {
      start = String(record.slot).trim();
    }
    if (start && !end) {
      var sMin = timeToMinutes(start);
      if (sMin >= 0) {
        var eMin = sMin + 60;
        end = pad2(Math.floor(eMin / 60)) + ':' + pad2(eMin % 60);
      }
    }
    return { start: start, end: end };
  }

  function validateDataIntegrity() {
    var catalog = global.CASIC_ROOMS_CATALOG;
    if (!catalog || !Array.isArray(catalog.FACILITIES) || !Array.isArray(catalog.ROOMS) || catalog.ROOMS.length === 0) {
      return {
        ok: false,
        errorCode: 'CATALOG_UNAVAILABLE',
        reason: 'Không thể tải danh mục cơ sở và phòng từ dữ liệu hệ thống CASIC. Vui lòng tải lại trang và thử lại.'
      };
    }

    var rawSchedule = null;
    var rawBookings = null;
    var rawReceipts = null;
    var rawChanges = null;
    try {
      rawSchedule = global.localStorage.getItem(STORAGE_KEY);
      rawBookings = global.localStorage.getItem(MY_BOOKINGS_STORAGE_KEY);
      rawReceipts = global.localStorage.getItem(RECEIPTS_STORAGE_KEY);
      rawChanges = global.localStorage.getItem(CHANGE_REQUESTS_STORAGE_KEY);
    } catch (_) {
      return {
        ok: false,
        errorCode: 'STORAGE_UNREACHABLE',
        reason: 'Trình duyệt đang chặn truy cập bộ nhớ lưu trữ cục bộ (localStorage). Không thể kiểm tra tình trạng phòng trống.'
      };
    }

    var scheduleStore = { seededRooms: {}, reservations: [] };
    if (rawSchedule !== null) {
      try {
        var parsedSchedule = JSON.parse(rawSchedule);
        if (!parsedSchedule || typeof parsedSchedule !== 'object' || Array.isArray(parsedSchedule) || !Array.isArray(parsedSchedule.reservations)) {
          return {
            ok: false,
            errorCode: 'SCHEDULE_DATA_CORRUPT',
            reason: 'Dữ liệu lịch phòng (casic_room_schedule_v1) không đúng cấu trúc. Hệ thống không tự mặc định phòng trống — vui lòng thử tải lại.'
          };
        }
        scheduleStore = parsedSchedule;
      } catch (_) {
        return {
          ok: false,
          errorCode: 'SCHEDULE_JSON_CORRUPT',
          reason: 'Dữ liệu lịch phòng hiện tại bị lỗi định dạng JSON. Không thể kiểm tra tình trạng phòng trống — vui lòng thử lại.'
        };
      }
    }

    var bookingsList = [];
    if (rawBookings !== null) {
      try {
        var parsedBookings = JSON.parse(rawBookings);
        if (!Array.isArray(parsedBookings)) {
          return {
            ok: false,
            errorCode: 'BOOKINGS_DATA_CORRUPT',
            reason: 'Dữ liệu danh sách lịch đặt (casic_bookings) không hợp lệ. Không thể xác minh phòng trống.'
          };
        }
        bookingsList = parsedBookings;
      } catch (_) {
        return {
          ok: false,
          errorCode: 'BOOKINGS_JSON_CORRUPT',
          reason: 'Dữ liệu danh sách lịch đặt (casic_bookings) bị lỗi định dạng JSON. Vui lòng thử lại.'
        };
      }
    }

    var receiptsList = [];
    if (rawReceipts !== null) {
      try {
        var parsedReceipts = JSON.parse(rawReceipts);
        if (Array.isArray(parsedReceipts)) receiptsList = parsedReceipts;
      } catch (_) {
        return {
          ok: false,
          errorCode: 'RECEIPTS_JSON_CORRUPT',
          reason: 'Dữ liệu phiếu đăng ký (casic_booking_receipts_v1) bị lỗi định dạng. Vui lòng thử lại.'
        };
      }
    }

    var changeRequestsList = [];
    if (rawChanges !== null) {
      try {
        var parsedChanges = JSON.parse(rawChanges);
        if (!Array.isArray(parsedChanges)) {
          return {
            ok: false,
            errorCode: 'CHANGE_REQUESTS_CORRUPT',
            reason: 'Dữ liệu yêu cầu đổi lịch (casic_booking_change_requests_v1) không hợp lệ. Vui lòng thử lại.'
          };
        }
        changeRequestsList = parsedChanges;
      } catch (_) {
        return {
          ok: false,
          errorCode: 'CHANGE_REQUESTS_JSON_CORRUPT',
          reason: 'Dữ liệu yêu cầu đổi lịch bị lỗi định dạng JSON. Vui lòng thử lại.'
        };
      }
    }

    return {
      ok: true,
      catalog: catalog,
      scheduleStore: scheduleStore,
      bookingsList: bookingsList,
      receiptsList: receiptsList,
      changeRequestsList: changeRequestsList
    };
  }

  function matchesExcludedTarget(entry, excludeBookingId, excludeBookingCode) {
    var exId = String(excludeBookingId || '').trim();
    var exCode = String(excludeBookingCode || '').trim().toUpperCase();
    if (!entry) return false;

    if (exId) {
      if (entry.bookingId && String(entry.bookingId).trim() === exId) return true;
      if (entry.id && String(entry.id).trim() === exId) return true;
    }
    if (exCode) {
      if (entry.code && String(entry.code).trim().toUpperCase() === exCode) return true;
      if (entry.bookingCode && String(entry.bookingCode).trim().toUpperCase() === exCode) return true;
    }
    return false;
  }

  function resolveBookingRoomLink(booking, receiptsMap, scheduleByCode, catalog) {
    var roomId = String(booking.roomId || '').trim();
    var facilityId = String(booking.facilityId || '').trim();
    var codeUpper = String(booking.code || '').trim().toUpperCase();

    var receipt = codeUpper ? receiptsMap[codeUpper] : null;
    var schedRec = codeUpper ? scheduleByCode[codeUpper] : null;

    if (!roomId && receipt && receipt.location && receipt.location.roomId) {
      roomId = String(receipt.location.roomId).trim();
    }
    if (!facilityId && receipt && receipt.location && receipt.location.facilityId) {
      facilityId = String(receipt.location.facilityId).trim();
    }
    if (!roomId && schedRec && schedRec.roomId) {
      roomId = String(schedRec.roomId).trim();
    }
    if (!facilityId && schedRec && schedRec.facilityId) {
      facilityId = String(schedRec.facilityId).trim();
    }
    if (roomId && !facilityId && catalog && typeof catalog.getRoomById === 'function') {
      var rm = catalog.getRoomById(roomId);
      if (rm) facilityId = rm.facilityId;
    }
    return { facilityId: facilityId, roomId: roomId };
  }

  /**
   * Collect real room occupancy entries for an exact facilityId + roomId + dateIso.
   * Strictly checks data integrity and excludes ONLY excludeBookingId / excludeBookingCode.
   */
  function collectRoomOccupancyForDate(facilityId, roomId, dateIso, options) {
    var opts = options || {};
    var integrity = validateDataIntegrity();
    if (!integrity.ok) {
      return {
        ok: false,
        isDataError: true,
        errorCode: integrity.errorCode,
        reason: integrity.reason,
        blockingEntries: [],
        selfEntries: []
      };
    }

    var catalog = integrity.catalog;
    var cleanFacilityId = String(facilityId || '').trim();
    var cleanRoomId = String(roomId || '').trim();
    var cleanDate = String(dateIso || '').trim();

    if (!cleanFacilityId || !cleanRoomId) {
      return {
        ok: false,
        isDataError: true,
        errorCode: 'MISSING_ROOM_OR_FACILITY',
        reason: 'Thiếu thông tin mã cơ sở hoặc mã phòng hợp lệ. Không thể kiểm tra lịch phòng trống.',
        blockingEntries: [],
        selfEntries: []
      };
    }

    var facility = typeof catalog.getFacilityById === 'function' ? catalog.getFacilityById(cleanFacilityId) : null;
    var room = typeof catalog.getRoomById === 'function' ? catalog.getRoomById(cleanRoomId) : null;

    if (!facility || !room) {
      return {
        ok: false,
        isDataError: true,
        errorCode: 'ROOM_OR_FACILITY_NOT_FOUND',
        reason: 'Không tìm thấy cơ sở hoặc phòng tương ứng trong danh mục dữ liệu thực tế của CASIC.',
        blockingEntries: [],
        selfEntries: []
      };
    }

    if (room.facilityId !== facility.id) {
      return {
        ok: false,
        isDataError: true,
        errorCode: 'ROOM_FACILITY_MISMATCH',
        reason: 'Phòng được chọn không thuộc cơ sở tương ứng trong hệ thống dữ liệu CASIC.',
        blockingEntries: [],
        selfEntries: []
      };
    }

    // Ensure per-room baseline schedule is initialized (only AFTER integrity validation passed)
    var scheduleStore = ensureRoomSeeded(cleanRoomId);

    var receiptsMap = {};
    integrity.receiptsList.forEach(function (rec) {
      if (rec && rec.code) receiptsMap[String(rec.code).toUpperCase()] = rec;
    });

    var scheduleByCode = {};
    scheduleStore.reservations.forEach(function (r) {
      if (r && r.code) scheduleByCode[String(r.code).toUpperCase()] = r;
    });

    var blockingEntries = [];
    var selfEntries = [];
    var seenKeys = new Set();

    function pushOccupancy(item, isSelf) {
      var dedupKey = [
        item.code ? String(item.code).toUpperCase() : (item.bookingId || item.id || ''),
        item.date,
        item.startTime,
        item.endTime,
        item.isPendingChangeHold ? 'chg' : 'orig'
      ].join('|');
      if (seenKeys.has(dedupKey)) return;
      seenKeys.add(dedupKey);
      if (isSelf) {
        selfEntries.push(item);
      } else {
        blockingEntries.push(item);
      }
    }

    // Source 1: casic_room_schedule_v1 reservations (strict roomId + facilityId + date)
    for (var i = 0; i < scheduleStore.reservations.length; i += 1) {
      var r = scheduleStore.reservations[i];
      if (!r || r.roomId !== cleanRoomId || r.date !== cleanDate) continue;
      if (r.facilityId && r.facilityId !== cleanFacilityId) continue;

      var rStatus = String(r.status || '').toLowerCase();
      if (KNOWN_RESERVATION_STATUSES.indexOf(rStatus) === -1) {
        return {
          ok: false,
          isDataError: true,
          errorCode: 'UNKNOWN_RESERVATION_STATUS',
          reason: 'Phát hiện lịch phòng có trạng thái không xác định (' + String(r.status || 'rỗng') + '). Không thể tự mặc định phòng trống.',
          blockingEntries: [],
          selfEntries: []
        };
      }

      if (!isBlockingStatus(rStatus)) continue;

      var rIsSelf = matchesExcludedTarget(r, opts.excludeBookingId, opts.excludeBookingCode);
      pushOccupancy({
        id: r.id || '',
        bookingId: r.bookingId || '',
        code: r.code || '',
        facilityId: cleanFacilityId,
        roomId: cleanRoomId,
        date: r.date,
        startTime: r.startTime,
        endTime: r.endTime,
        status: rStatus,
        title: r.title || '',
        source: 'casic_room_schedule_v1',
        isPendingChangeHold: false
      }, rIsSelf);
    }

    // Source 2: casic_bookings (checks both original slot & any active PENDING_CHANGE proposed slot)
    for (var j = 0; j < integrity.bookingsList.length; j += 1) {
      var b = integrity.bookingsList[j];
      if (!b) continue;

      var link = resolveBookingRoomLink(b, receiptsMap, scheduleByCode, catalog);
      var bStatus = String(b.status || '').toLowerCase();
      var isRoomMatch = link.roomId === cleanRoomId && link.facilityId === cleanFacilityId;

      if (isRoomMatch && KNOWN_RESERVATION_STATUSES.indexOf(bStatus) === -1) {
        return {
          ok: false,
          isDataError: true,
          errorCode: 'UNKNOWN_BOOKING_STATUS',
          reason: 'Phát hiện lịch đặt có trạng thái không xác định (' + String(b.status || 'rỗng') + '). Không thể xác minh phòng trống.',
          blockingEntries: [],
          selfEntries: []
        };
      }

      var bIsSelf = matchesExcludedTarget(b, opts.excludeBookingId, opts.excludeBookingCode);

      // 2a. Original booking interval (still occupies room if confirmed or pending, even when PENDING_CHANGE exists)
      if (isRoomMatch && b.date === cleanDate && isBlockingStatus(bStatus)) {
        var times = parseTimeRangeFromRecord(b);
        if (times.start && times.end) {
          pushOccupancy({
            id: b.id || '',
            bookingId: b.id || '',
            code: b.code || '',
            facilityId: cleanFacilityId,
            roomId: cleanRoomId,
            date: b.date,
            startTime: times.start,
            endTime: times.end,
            status: bStatus,
            title: b.topic || b.eventTitle || '',
            source: 'casic_bookings',
            isPendingChangeHold: false
          }, bIsSelf);
        }
      }

      // 2b. Active PENDING_CHANGE proposed interval of ANOTHER booking holds that slot to prevent double proposals
      var cr = b.changeRequest;
      if (
        cr &&
        String(cr.status || '').toUpperCase() === 'PENDING_CHANGE' &&
        isBlockingStatus(bStatus) &&
        cr.roomId === cleanRoomId &&
        cr.facilityId === cleanFacilityId &&
        cr.proposedDate === cleanDate &&
        cr.proposedStartTime &&
        cr.proposedEndTime
      ) {
        pushOccupancy({
          id: cr.id || '',
          bookingId: b.id || '',
          code: b.code || '',
          facilityId: cleanFacilityId,
          roomId: cleanRoomId,
          date: cr.proposedDate,
          startTime: cr.proposedStartTime,
          endTime: cr.proposedEndTime,
          status: 'pending',
          title: 'Đề xuất đổi lịch đang chờ duyệt (' + (b.code || '') + ')',
          source: 'pending_change_request',
          isPendingChangeHold: true
        }, bIsSelf);
      }
    }

    // Source 3: Standalone casic_booking_change_requests_v1 (safety net for pending change requests)
    var bookingStatusById = {};
    integrity.bookingsList.forEach(function (b) {
      if (b && b.id) bookingStatusById[b.id] = String(b.status || '').toLowerCase();
    });

    for (var k = 0; k < integrity.changeRequestsList.length; k += 1) {
      var req = integrity.changeRequestsList[k];
      if (!req || String(req.status || '').toUpperCase() !== 'PENDING_CHANGE') continue;
      if (req.roomId !== cleanRoomId || req.facilityId !== cleanFacilityId || req.proposedDate !== cleanDate) continue;

      // Ignore if parent booking was already canceled or rejected
      var parentStatus = bookingStatusById[req.bookingId];
      if (parentStatus && !isBlockingStatus(parentStatus)) continue;

      var reqIsSelf = matchesExcludedTarget(req, opts.excludeBookingId, opts.excludeBookingCode);
      if (req.proposedStartTime && req.proposedEndTime) {
        pushOccupancy({
          id: req.id || '',
          bookingId: req.bookingId || '',
          code: req.bookingCode || '',
          facilityId: cleanFacilityId,
          roomId: cleanRoomId,
          date: req.proposedDate,
          startTime: req.proposedStartTime,
          endTime: req.proposedEndTime,
          status: 'pending',
          title: 'Đề xuất đổi lịch đang chờ duyệt (' + (req.bookingCode || '') + ')',
          source: 'casic_booking_change_requests_v1',
          isPendingChangeHold: true
        }, reqIsSelf);
      }
    }

    return {
      ok: true,
      facility: facility,
      room: room,
      blockingEntries: blockingEntries,
      selfEntries: selfEntries
    };
  }

  /**
   * Check whether a proposed reschedule range [startTime, endTime) on date for
   * (facilityId, roomId) is available using real Frontend stores.
   * Uses exact interval intersection: newStart < existingEnd && newEnd > existingStart.
   */
  function checkRescheduleAvailability(params) {
    var p = params || {};
    var now = p.nowDate instanceof Date ? p.nowDate : new Date();

    if (!p.date || !parseIsoDate(p.date)) {
      return { ok: false, isValidationError: true, reason: 'Vui lòng chọn ngày đề xuất hợp lệ.' };
    }

    var sMin = timeToMinutes(p.startTime);
    var eMin = timeToMinutes(p.endTime);
    var openMin = timeToMinutes(OPERATING_HOURS.open);
    var closeMin = timeToMinutes(OPERATING_HOURS.close);

    if (sMin < 0 || eMin < 0) {
      return { ok: false, isValidationError: true, reason: 'Vui lòng chọn giờ bắt đầu và giờ kết thúc hợp lệ.' };
    }
    if (eMin <= sMin) {
      return { ok: false, isValidationError: true, reason: 'Giờ kết thúc phải lớn hơn giờ bắt đầu trong cùng ngày (hệ thống phòng CASIC không hỗ trợ đặt qua ngày).' };
    }
    if (sMin < openMin || eMin > closeMin) {
      return {
        ok: false,
        isValidationError: true,
        reason: 'Thời gian đề xuất nằm ngoài khung giờ hoạt động của hệ thống phòng CASIC (' + OPERATING_HOURS.open + ' – ' + OPERATING_HOURS.close + ').'
      };
    }
    if (eMin - sMin < OPERATING_HOURS.minDurationMinutes) {
      return {
        ok: false,
        isValidationError: true,
        reason: 'Thời lượng sử dụng phòng tối thiểu là ' + OPERATING_HOURS.minDurationMinutes + ' phút.'
      };
    }

    // Check data integrity & fetch real occupancy for exact facility + room + date
    var occ = collectRoomOccupancyForDate(p.facilityId, p.roomId, p.date, {
      excludeBookingId: p.excludeBookingId,
      excludeBookingCode: p.excludeBookingCode
    });

    if (!occ.ok) {
      return {
        ok: false,
        isDataError: true,
        errorCode: occ.errorCode,
        reason: occ.reason
      };
    }

    if (isSlotInPast(p.date, p.startTime, now)) {
      return {
        ok: false,
        isPast: true,
        reason: 'Khung giờ đề xuất đã qua thời điểm hiện tại. Vui lòng chọn ngày hoặc giờ trong tương lai.'
      };
    }

    // Exact overlap formula: newStart < existingEnd && newEnd > existingStart
    var conflicts = occ.blockingEntries.filter(function (entry) {
      var exStart = timeToMinutes(entry.startTime);
      var exEnd = timeToMinutes(entry.endTime);
      if (exStart < 0 || exEnd < 0) return false;
      return sMin < exEnd && eMin > exStart;
    });

    if (conflicts.length > 0) {
      var primary = conflicts.find(function (c) { return c.status === 'confirmed'; }) || conflicts[0];
      var statusDesc = primary.status === 'confirmed'
        ? 'đã được xác nhận'
        : (primary.isPendingChangeHold ? 'đang giữ chỗ theo một đề xuất đổi lịch chờ duyệt khác' : 'đang chờ xác nhận');

      return {
        ok: false,
        isConflict: true,
        conflict: primary,
        conflicts: conflicts,
        facility: occ.facility,
        room: occ.room,
        reason:
          'Phòng đã có lịch ' + statusDesc + ' trong khung giờ ' +
          primary.startTime + ' – ' + primary.endTime + ' ngày ' + formatDisplayDate(p.date) +
          '. Vui lòng chọn khung giờ khác.'
      };
    }

    return {
      ok: true,
      available: true,
      durationMinutes: eMin - sMin,
      durationDisplay: formatDurationVN(eMin - sMin),
      facility: occ.facility,
      room: occ.room,
      blockingCount: occ.blockingEntries.length,
      selfEntries: occ.selfEntries
    };
  }

  /**
   * Evaluate all 8 standard hourly slots for the reschedule picker UI,
   * excluding ONLY excludeBookingId / excludeBookingCode (marked as 'current_self').
   */
  function getRescheduleDaySlotStates(facilityId, roomId, dateIso, options) {
    var opts = options || {};
    var now = opts.nowDate instanceof Date ? opts.nowDate : new Date();
    var occ = collectRoomOccupancyForDate(facilityId, roomId, dateIso, {
      excludeBookingId: opts.excludeBookingId,
      excludeBookingCode: opts.excludeBookingCode
    });

    if (!occ.ok) {
      return {
        ok: false,
        isDataError: true,
        errorCode: occ.errorCode,
        reason: occ.reason,
        slots: []
      };
    }

    var slots = TIME_SLOTS.map(function (slot, index) {
      var sMin = timeToMinutes(slot.start);
      var eMin = timeToMinutes(slot.end);

      var blockingHits = occ.blockingEntries.filter(function (entry) {
        var exStart = timeToMinutes(entry.startTime);
        var exEnd = timeToMinutes(entry.endTime);
        return exStart >= 0 && exEnd >= 0 && sMin < exEnd && eMin > exStart;
      });

      var selfHit = occ.selfEntries.find(function (entry) {
        var exStart = timeToMinutes(entry.startTime);
        var exEnd = timeToMinutes(entry.endTime);
        return exStart >= 0 && exEnd >= 0 && sMin < exEnd && eMin > exStart;
      });

      var past = isSlotInPast(dateIso, slot.start, now);
      var confirmedHit = blockingHits.find(function (r) { return r.status === 'confirmed'; });
      var pendingHit = blockingHits.find(function (r) { return r.status === 'pending'; });

      var status = 'available';
      var reservation = null;

      if (confirmedHit) {
        status = 'confirmed';
        reservation = confirmedHit;
      } else if (pendingHit) {
        status = 'pending';
        reservation = pendingHit;
      } else if (past) {
        status = 'past';
      } else if (selfHit) {
        status = 'current_self';
        reservation = selfHit;
      }

      return {
        index: index,
        id: slot.id,
        start: slot.start,
        end: slot.end,
        session: slot.session,
        status: status,
        selectable: status === 'available' || status === 'current_self',
        reservation: reservation
      };
    });

    return {
      ok: true,
      facility: occ.facility,
      room: occ.room,
      slots: slots,
      blockingEntries: occ.blockingEntries,
      selfEntries: occ.selfEntries
    };
  }

  /* --------------------------------------------------------------------------
     4. HANDOFF BETWEEN chi-tiet-phong.html AND dat-lich.html
     -------------------------------------------------------------------------- */
  function saveBookingHandoff(data) {
    try {
      global.sessionStorage.setItem(HANDOFF_KEY, JSON.stringify(data || {}));
    } catch (_) {}
  }

  function loadBookingHandoff() {
    try {
      var raw = global.sessionStorage.getItem(HANDOFF_KEY);
      return safeParse(raw, null);
    } catch (_) {
      return null;
    }
  }

  function clearBookingHandoff() {
    try {
      global.sessionStorage.removeItem(HANDOFF_KEY);
    } catch (_) {}
  }

  // Listen for cross-tab storage updates
  global.addEventListener('storage', function (e) {
    if (e.key === STORAGE_KEY) {
      global.dispatchEvent(new CustomEvent('casic:room-schedule:updated'));
    }
  });

  global.CASIC_ROOM_SCHEDULE = {
    STORAGE_KEY: STORAGE_KEY,
    HANDOFF_KEY: HANDOFF_KEY,
    TIME_SLOTS: TIME_SLOTS,
    OPERATING_HOURS: OPERATING_HOURS,
    API_CONFIG: API_CONFIG,
    pad2: pad2,
    toIsoDate: toIsoDate,
    parseIsoDate: parseIsoDate,
    formatDisplayDate: formatDisplayDate,
    timeToMinutes: timeToMinutes,
    formatDurationVN: formatDurationVN,
    intervalsOverlap: intervalsOverlap,
    ensureRoomSeeded: ensureRoomSeeded,
    getActiveReservationsForRoom: getActiveReservationsForRoom,
    getReservationsForDate: getReservationsForDate,
    getReservationsForMonth: getReservationsForMonth,
    getDaySlotStates: getDaySlotStates,
    checkRangeAvailability: checkRangeAvailability,
    validateDataIntegrity: validateDataIntegrity,
    collectRoomOccupancyForDate: collectRoomOccupancyForDate,
    checkRescheduleAvailability: checkRescheduleAvailability,
    getRescheduleDaySlotStates: getRescheduleDaySlotStates,
    addReservation: addReservation,
    updateStatusByCode: updateStatusByCode,
    saveBookingHandoff: saveBookingHandoff,
    loadBookingHandoff: loadBookingHandoff,
    clearBookingHandoff: clearBookingHandoff
  };
})(window);
