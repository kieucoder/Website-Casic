/* ============================================================================
   CASIC.VN — UNIFIED USER ACTIVITY HISTORY & STATISTICS ENGINE
   File: js/user-activity-history.js
   - Strictly scoped to the authenticated user's ID (zero cross-account leakage)
   - Aggregates real source-of-truth records from:
       1) casic_bookings (Room Bookings, Consulting Requests, synced Events)
       2) casic_event_registrations_local (Event Registrations)
       3) casic_admin_db_v1 (live Admin status, advisor, attendance updates)
   - Deduplicates by unique request code so NO record is ever double-counted
   - Computes exact statistics:
       * eventRegistrationsTotal + distinctEventsCount
       * roomBookingsTotal
       * consultBookingsTotal
       * totalActivities (= events + rooms + consults)
   - Preserves canceled & rejected records distinctly from confirmed/completed
   - Read-only on original data; supports safe cancellation following CASIC rules
   - Backend-ready API surface for future REST API replacement
   ============================================================================ */

(function (global) {
  'use strict';

  var KEYS = {
    bookings: 'casic_bookings',
    eventRegs: 'casic_event_registrations_local',
    receipts: 'casic_booking_receipts_v1',
    roomSchedule: 'casic_room_schedule_v1',
    adminDb: 'casic_admin_db_v1'
  };

  var FACILITY_NAMES = {
    'casic-hub': 'CASIC Hub — 29 Cách Mạng Tháng Tám, P. Ninh Kiều',
    'casic-coworking': 'CASIC Coworking Space — 118/3 Trần Phú, P. Cái Khế',
    'casic-services': 'CASIC Services Hub — 07 Điện Biên Phủ, P. Vị Tân',
    'casic-local': 'CASIC Local Hub — 217 Trần Bình Trọng, P. Phú Lợi',
    'casic-complex': 'CASIC Complex Hub — Đường Nguyễn Huệ, P. Vị Tân'
  };

  var STATUS_META = {
    pending: { key: 'pending', label: 'Chờ xác nhận', tone: 'pending' },
    confirmed: { key: 'confirmed', label: 'Đã xác nhận', tone: 'confirmed' },
    completed: { key: 'completed', label: 'Đã hoàn thành', tone: 'completed' },
    canceled: { key: 'canceled', label: 'Đã hủy', tone: 'canceled' },
    rejected: { key: 'rejected', label: 'Từ chối', tone: 'rejected' }
  };

  var TYPE_META = {
    event: { key: 'event', label: 'Đăng ký sự kiện', shortLabel: 'Sự kiện' },
    room: { key: 'room', label: 'Đặt phòng', shortLabel: 'Đặt phòng' },
    consult: { key: 'consult', label: 'Đặt lịch tư vấn', shortLabel: 'Tư vấn' }
  };

  function safeParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      var parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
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

  function normalizeStatus(rawStatus, attendance) {
    var st = String(rawStatus || 'pending').trim().toLowerCase();
    var att = String(attendance || '').trim().toLowerCase();
    if (st === 'completed' || st === 'done' || st === 'finished' || att === 'checked_in') {
      return 'completed';
    }
    if (st === 'confirmed' || st === 'approved' || st === 'active') {
      return 'confirmed';
    }
    if (st === 'canceled' || st === 'cancelled') {
      return 'canceled';
    }
    if (st === 'rejected' || st === 'declined' || st === 'denied') {
      return 'rejected';
    }
    return 'pending';
  }

  function normalizeServiceType(rawType, rec) {
    var t = String(rawType || '').trim().toLowerCase();
    if (t === 'event' || t === 'su-kien') return 'event';
    if (t === 'room' || t === 'phong' || t === 'dat-phong') return 'room';
    if (t === 'consult' || t === 'consultation' || t === 'tu-van') return 'consult';
    if (rec && (rec.roomId || rec.roomName || rec.room)) return 'room';
    if (rec && (rec.event_slug || rec.eventSlug || rec.event_title || rec.eventTitle)) return 'event';
    return 'consult';
  }

  function formatDateVN(raw) {
    if (!raw) return '—';
    var s = String(raw).trim();
    var iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return iso[3] + '/' + iso[2] + '/' + iso[1];
    var d = new Date(s);
    if (!isNaN(d.getTime())) {
      return String(d.getDate()).padStart(2, '0') + '/' +
        String(d.getMonth() + 1).padStart(2, '0') + '/' +
        d.getFullYear();
    }
    return s;
  }

  function formatDateTimeVN(raw) {
    if (!raw) return '—';
    var d = new Date(raw);
    if (isNaN(d.getTime())) return formatDateVN(raw);
    var hh = String(d.getHours()).padStart(2, '0');
    var mm = String(d.getMinutes()).padStart(2, '0');
    return formatDateVN(d.toISOString()) + ' ' + hh + ':' + mm;
  }

  function toTimestamp(raw) {
    if (!raw) return 0;
    var t = Date.parse(raw);
    if (!isNaN(t)) return t;
    var m = String(raw).match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])).getTime();
    return 0;
  }

  function splitTimeRange(timeRange, fallbackStart, fallbackEnd) {
    var start = String(fallbackStart || '').trim();
    var end = String(fallbackEnd || '').trim();
    if ((!start || !end) && timeRange) {
      var matches = String(timeRange).match(/\d{1,2}:\d{2}/g);
      if (matches && matches.length >= 2) {
        start = start || matches[0].padStart(5, '0');
        end = end || matches[1].padStart(5, '0');
      } else if (matches && matches.length === 1) {
        start = start || matches[0].padStart(5, '0');
      }
    }
    return { startTime: start, endTime: end };
  }

  function resolveFacilityName(facilityId, fallbackName) {
    if (fallbackName && String(fallbackName).trim()) return String(fallbackName).trim();
    if (facilityId && FACILITY_NAMES[facilityId]) return FACILITY_NAMES[facilityId];
    return facilityId || 'CASIC TP. Cần Thơ';
  }

  function resolveRoomName(roomId, fallbackName) {
    if (fallbackName && String(fallbackName).trim()) return String(fallbackName).trim();
    if (roomId && global.CASIC_ROOMS_DATA && Array.isArray(global.CASIC_ROOMS_DATA.rooms)) {
      var found = global.CASIC_ROOMS_DATA.rooms.find(function (r) { return r && r.id === roomId; });
      if (found && found.name) return found.name;
    }
    return roomId || 'Phòng họp / Không gian CASIC';
  }

  function cleanTitle(raw, prefixRegex) {
    var s = String(raw || '').trim();
    if (!s) return '';
    return prefixRegex ? s.replace(prefixRegex, '').trim() : s;
  }

  /**
   * Build the canonical deduplicated list of activities STRICTLY for `userId`.
   * Never returns any record owned by another account.
   */
  function getUserActivities(userId) {
    var uid = String(userId || '').trim();
    if (!uid) return [];

    var byKey = {};
    var orderKeys = [];

    function upsertCanonical(key, patch) {
      var k = String(key || '').trim().toUpperCase();
      if (!k) return;
      if (!byKey[k]) {
        byKey[k] = Object.assign({
          key: k,
          code: patch.code || k,
          userId: uid,
          type: patch.type || 'consult',
          title: '',
          status: 'pending',
          createdAt: '',
          scheduleDate: '',
          scheduleDateDisplay: '',
          startTime: '',
          endTime: '',
          timeRange: '',
          facilityName: '',
          roomName: '',
          location: '',
          purpose: '',
          consultType: '',
          advisorName: '',
          note: '',
          adminNote: '',
          eventSlug: '',
          eventId: '',
          attendance: '',
          participants: '',
          unit: '',
          fullName: '',
          phone: '',
          email: '',
          _updatedTs: 0
        }, patch);
        orderKeys.push(k);
      } else {
        var cur = byKey[k];
        var nextTs = patch._updatedTs || 0;
        var preferIncoming = nextTs >= (cur._updatedTs || 0) || patch._fromAdmin === true;

        // Always fill missing descriptive fields, and prefer fresher status/admin fields
        Object.keys(patch).forEach(function (prop) {
          var v = patch[prop];
          if (v === undefined || v === null || v === '') return;
          if (prop === 'status' || prop === 'advisorName' || prop === 'attendance' || prop === 'adminNote' || prop === '_updatedTs') {
            if (preferIncoming || !cur[prop]) cur[prop] = v;
          } else if (prop === 'createdAt') {
            if (!cur.createdAt) cur.createdAt = v;
          } else if (!cur[prop] || (preferIncoming && (prop === 'scheduleDate' || prop === 'startTime' || prop === 'endTime' || prop === 'timeRange'))) {
            cur[prop] = v;
          }
        });
      }
    }

    var admDb = safeParse(safeGet(KEYS.adminDb), null);
    function isRecordDeletedInAdmin(collection, rec) {
      if (!admDb || !admDb._deleted || !Array.isArray(admDb._deleted[collection]) || !admDb._deleted[collection].length) {
        return false;
      }
      if (global.CASIC_STORAGE_SERVICE && typeof global.CASIC_STORAGE_SERVICE.isDeletedInDb === 'function') {
        if (global.CASIC_STORAGE_SERVICE.isDeletedInDb(admDb, collection, rec)) return true;
      }
      var delList = admDb._deleted[collection];
      var checks = [
        rec && rec.id,
        rec && rec.code,
        rec && rec.registration_code,
        rec && rec.ticket_code,
        rec && rec.publicBookingId
      ];
      return checks.some(function (v) {
        var s = String(v == null ? '' : v).trim().toLowerCase();
        return Boolean(s) && delList.indexOf(s) !== -1;
      });
    }

    // 1. Read casic_bookings (Room, Consulting, synced Events) — STRICTLY matching userId
    var pubBookings = safeParse(safeGet(KEYS.bookings), []);
    if (Array.isArray(pubBookings)) {
      pubBookings.forEach(function (b) {
        if (!b || String(b.userId || '').trim() !== uid) return;
        var type = normalizeServiceType(b.serviceType, b);
        var colName = type === 'room' ? 'roomBookings' : (type === 'event' ? 'eventRegistrations' : 'consultings');
        if (isRecordDeletedInAdmin(colName, b)) return;
        var code = String(b.code || b.id || '').trim();
        if (!code) return;
        var times = splitTimeRange(b.timeRange, b.startTime || b.slot, b.endTime);
        var title = '';
        if (type === 'room') {
          title = resolveRoomName(b.roomId, b.roomName || b.room || cleanTitle(b.topic, /^Đặt phòng:\s*/i));
        } else if (type === 'event') {
          title = cleanTitle(b.eventTitle || b.topic, /^Sự kiện:\s*/i) || 'Sự kiện CASIC';
        } else {
          title = cleanTitle(b.topic || b.consultType, /^Tư vấn:\s*/i) || 'Đăng ký tư vấn CASIC';
        }

        upsertCanonical(code, {
          id: b.id || code,
          code: code,
          type: type,
          title: title,
          status: normalizeStatus(b.status, b.attendance),
          createdAt: b.createdAt || b.created_at || b.date || '',
          scheduleDate: b.date || '',
          scheduleDateDisplay: b.dateDisplay || formatDateVN(b.date),
          startTime: times.startTime,
          endTime: times.endTime,
          timeRange: b.timeRange || (times.startTime && times.endTime ? (times.startTime + ' – ' + times.endTime) : (times.startTime || '')),
          facilityId: b.facilityId || '',
          facilityName: resolveFacilityName(b.facilityId, b.facilityName || b.facility),
          roomId: b.roomId || '',
          roomName: type === 'room' ? resolveRoomName(b.roomId, b.roomName || b.room) : '',
          location: b.location || b.address || resolveFacilityName(b.facilityId, b.facilityName || ''),
          purpose: b.purpose || b.eventTitle || b.note || '',
          consultType: type === 'consult' ? title : '',
          advisorName: b.advisorName || b.advisor || '',
          note: b.note || b.eventDescription || '',
          adminNote: b.adminNote || '',
          eventSlug: b.eventSlug || b.event_slug || '',
          eventId: b.eventId || b.event_id || '',
          attendance: b.attendance || '',
          participants: b.participants || '',
          unit: b.unit || b.organization || '',
          fullName: b.name || b.fullName || '',
          phone: b.phone || '',
          email: b.email || '',
          _updatedTs: toTimestamp(b.updatedAt || b.createdAt || b.created_at)
        });
      });
    }

    // 2. Read casic_event_registrations_local — STRICTLY matching userId
    var localEvRegs = safeParse(safeGet(KEYS.eventRegs), []);
    if (Array.isArray(localEvRegs)) {
      localEvRegs.forEach(function (r) {
        if (!r || String(r.userId || '').trim() !== uid) return;
        if (isRecordDeletedInAdmin('eventRegistrations', r)) return;
        var code = String(r.registration_code || r.ticket_code || r.code || r.id || '').trim();
        if (!code) return;
        var evDate = r.event_date || '';
        var evTime = r.event_time || '';
        upsertCanonical(code, {
          id: r.id || code,
          code: code,
          type: 'event',
          title: r.event_title || r.eventTitle || 'Sự kiện CASIC',
          status: normalizeStatus(r.status, r.attendance),
          createdAt: r.created_at || r.createdAt || '',
          scheduleDate: evDate,
          scheduleDateDisplay: evDate ? formatDateVN(evDate) : (evTime || 'Theo lịch công bố'),
          timeRange: evTime,
          location: r.event_location || r.location || 'TP. Cần Thơ',
          eventSlug: r.event_slug || r.eventSlug || '',
          eventId: r.event_id || r.eventId || '',
          attendance: r.attendance || '',
          unit: r.organization || r.unit || '',
          fullName: r.full_name || r.fullName || '',
          phone: r.phone || '',
          email: r.email || '',
          _updatedTs: toTimestamp(r.updatedAt || r.created_at || r.createdAt)
        });
      });
    }

    // 3. Enrich & merge from casic_admin_db_v1 (strictly for this userId OR already-owned codes)
    if (admDb && typeof admDb === 'object') {
      // 3A. Room bookings in Admin DB
      if (Array.isArray(admDb.roomBookings)) {
        admDb.roomBookings.forEach(function (rb) {
          if (!rb) return;
          var code = String(rb.code || '').trim();
          var keyUp = code.toUpperCase();
          var owned = String(rb.userId || '').trim() === uid || Boolean(keyUp && byKey[keyUp]);
          if (!owned || !code) return;
          var times = splitTimeRange(rb.timeRange, rb.startTime, rb.endTime);
          upsertCanonical(code, {
            id: rb.id || code,
            code: code,
            type: 'room',
            title: resolveRoomName(rb.roomId, rb.roomName),
            status: normalizeStatus(rb.status),
            createdAt: rb.createdAt || rb.date || '',
            scheduleDate: rb.date || '',
            scheduleDateDisplay: formatDateVN(rb.date),
            startTime: times.startTime,
            endTime: times.endTime,
            timeRange: times.startTime && times.endTime ? (times.startTime + ' – ' + times.endTime) : (rb.timeRange || ''),
            facilityId: rb.facilityId || '',
            facilityName: resolveFacilityName(rb.facilityId, rb.facilityName),
            roomId: rb.roomId || '',
            roomName: resolveRoomName(rb.roomId, rb.roomName),
            location: resolveFacilityName(rb.facilityId, rb.facilityName),
            purpose: rb.purpose || rb.eventTitle || rb.note || '',
            note: rb.note || '',
            adminNote: rb.adminNote || rb.rejectReason || '',
            participants: rb.participants || '',
            unit: rb.unit || '',
            fullName: rb.customerName || '',
            phone: rb.phone || '',
            email: rb.email || '',
            _fromAdmin: true,
            _updatedTs: toTimestamp(rb.updatedAt || rb.createdAt)
          });
        });
      }

      // 3B. Consultings in Admin DB
      if (Array.isArray(admDb.consultings)) {
        admDb.consultings.forEach(function (c) {
          if (!c) return;
          var code = String(c.code || '').trim();
          var keyUp = code.toUpperCase();
          var owned = String(c.userId || '').trim() === uid || Boolean(keyUp && byKey[keyUp]);
          if (!owned || !code) return;
          var times = splitTimeRange(c.timeSlot || c.timeRange, c.startTime, c.endTime);
          upsertCanonical(code, {
            id: c.id || code,
            code: code,
            type: 'consult',
            title: c.type || 'Tư vấn chuyên gia CASIC',
            consultType: c.type || 'Tư vấn chuyên gia CASIC',
            status: normalizeStatus(c.status),
            createdAt: c.createdAt || c.date || '',
            scheduleDate: c.date || '',
            scheduleDateDisplay: formatDateVN(c.date),
            startTime: times.startTime,
            endTime: times.endTime,
            timeRange: c.timeSlot || c.timeRange || (times.startTime && times.endTime ? (times.startTime + ' – ' + times.endTime) : ''),
            advisorName: c.advisor || '',
            note: c.content || c.note || '',
            adminNote: c.result || c.adminNote || '',
            location: c.mode || 'Trực tiếp tại CASIC',
            unit: c.unit || '',
            fullName: c.customerName || '',
            phone: c.phone || '',
            email: c.email || '',
            _fromAdmin: true,
            _updatedTs: toTimestamp(c.updatedAt || c.createdAt)
          });
        });
      }

      // 3C. Event Registrations in Admin DB
      if (Array.isArray(admDb.eventRegistrations)) {
        var eventsById = {};
        if (Array.isArray(admDb.events)) {
          admDb.events.forEach(function (ev) { if (ev && ev.id) eventsById[ev.id] = ev; });
        }
        admDb.eventRegistrations.forEach(function (er) {
          if (!er) return;
          var code = String(er.code || '').trim();
          var keyUp = code.toUpperCase();
          var owned = String(er.userId || '').trim() === uid || Boolean(keyUp && byKey[keyUp]);
          if (!owned || !code) return;
          var ev = er.eventId ? eventsById[er.eventId] : null;
          var evDate = (ev && ev.date) || '';
          var evTime = (ev && (ev.time || ev.timeRange)) || '';
          upsertCanonical(code, {
            id: er.id || code,
            code: code,
            type: 'event',
            title: er.eventTitle || (ev && ev.title) || 'Sự kiện CASIC',
            status: normalizeStatus(er.status, er.attendance),
            createdAt: er.registeredAt || er.createdAt || '',
            scheduleDate: evDate,
            scheduleDateDisplay: evDate ? formatDateVN(evDate) : '',
            timeRange: evTime,
            location: (ev && ev.location) || '',
            eventId: er.eventId || '',
            eventSlug: er.eventSlug || (ev && ev.slug) || '',
            attendance: er.attendance || '',
            unit: er.unit || '',
            fullName: er.fullName || '',
            phone: er.phone || '',
            email: er.email || '',
            _fromAdmin: true,
            _updatedTs: toTimestamp(er.updatedAt || er.registeredAt)
          });
        });
      }
    }

    // Finalize array, sorted newest createdAt first
    var list = orderKeys.map(function (k) {
      var item = byKey[k];
      item.statusMeta = STATUS_META[item.status] || STATUS_META.pending;
      item.typeMeta = TYPE_META[item.type] || TYPE_META.consult;
      item.createdAtTs = toTimestamp(item.createdAt) || toTimestamp(item.scheduleDate) || 0;
      item.canCancel = (item.status === 'pending' || item.status === 'confirmed');
      return item;
    });

    list.sort(function (a, b) {
      return (b.createdAtTs || 0) - (a.createdAtTs || 0);
    });

    return list;
  }

  /**
   * Compute exact non-duplicated statistics strictly for `userId`.
   */
  function computeStats(userId, preloadedList) {
    var list = Array.isArray(preloadedList) ? preloadedList : getUserActivities(userId);
    var stats = {
      eventRegistrationsTotal: 0,
      distinctEventsCount: 0,
      eventActiveCount: 0,
      roomBookingsTotal: 0,
      roomActiveCount: 0,
      consultBookingsTotal: 0,
      consultActiveCount: 0,
      totalActivities: 0,
      pendingCount: 0,
      confirmedCount: 0,
      completedCount: 0,
      canceledCount: 0,
      rejectedCount: 0
    };

    var distinctEventKeys = new Set();

    list.forEach(function (item) {
      var isClosedNegative = item.status === 'canceled' || item.status === 'rejected';
      if (item.type === 'event') {
        stats.eventRegistrationsTotal += 1;
        if (!isClosedNegative) stats.eventActiveCount += 1;
        var evKey = String(item.eventSlug || item.eventId || item.title || item.code).trim().toLowerCase();
        if (evKey) distinctEventKeys.add(evKey);
      } else if (item.type === 'room') {
        stats.roomBookingsTotal += 1;
        if (!isClosedNegative) stats.roomActiveCount += 1;
      } else {
        stats.consultBookingsTotal += 1;
        if (!isClosedNegative) stats.consultActiveCount += 1;
      }

      if (item.status === 'pending') stats.pendingCount += 1;
      else if (item.status === 'confirmed') stats.confirmedCount += 1;
      else if (item.status === 'completed') stats.completedCount += 1;
      else if (item.status === 'canceled') stats.canceledCount += 1;
      else if (item.status === 'rejected') stats.rejectedCount += 1;
    });

    stats.distinctEventsCount = distinctEventKeys.size;
    stats.totalActivities = stats.eventRegistrationsTotal + stats.roomBookingsTotal + stats.consultBookingsTotal;
    return stats;
  }

  /**
   * Filter activities by type, status, time range (7d/30d/90d/all/custom), and search query.
   */
  function filterActivities(list, filters) {
    var f = filters || {};
    var typeFilter = f.type || 'all';
    var statusFilter = f.status || 'all';
    var rangeFilter = f.timeRange || 'all';
    var fromDate = f.dateFrom ? new Date(f.dateFrom + 'T00:00:00').getTime() : 0;
    var toDate = f.dateTo ? new Date(f.dateTo + 'T23:59:59').getTime() : 0;
    var q = String(f.q || '').trim().toLowerCase();

    var nowMs = Date.now();
    var cutoffMs = 0;
    if (rangeFilter === '7d') cutoffMs = nowMs - 7 * 86400000;
    else if (rangeFilter === '30d') cutoffMs = nowMs - 30 * 86400000;
    else if (rangeFilter === '90d') cutoffMs = nowMs - 90 * 86400000;

    return (list || []).filter(function (item) {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;

      var ts = item.createdAtTs || 0;
      if (cutoffMs > 0 && ts > 0 && ts < cutoffMs) return false;
      if (rangeFilter === 'custom') {
        if (fromDate > 0 && ts > 0 && ts < fromDate) return false;
        if (toDate > 0 && ts > 0 && ts > toDate) return false;
      }

      if (q) {
        var hay = [
          item.code,
          item.title,
          item.facilityName,
          item.roomName,
          item.location,
          item.purpose,
          item.consultType,
          item.advisorName,
          item.note
        ].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }

      return true;
    });
  }

  /**
   * Cancel an eligible activity owned by `userId` (pending / confirmed only).
   * Preserves the record in history with status = 'canceled' and syncs to all stores.
   */
  function cancelActivity(userId, code) {
    var uid = String(userId || '').trim();
    var codeUpper = String(code || '').trim().toUpperCase();
    if (!uid || !codeUpper) {
      return { ok: false, message: 'Thiếu thông tin tài khoản hoặc mã yêu cầu.' };
    }

    var all = getUserActivities(uid);
    var target = all.find(function (x) { return String(x.code || '').toUpperCase() === codeUpper; });
    if (!target) {
      return { ok: false, message: 'Không tìm thấy yêu cầu thuộc tài khoản của bạn.' };
    }
    if (!target.canCancel) {
      return { ok: false, message: 'Yêu cầu ở trạng thái "' + target.statusMeta.label + '" không thể hủy.' };
    }

    var nowIso = new Date().toISOString();

    // 1. Update casic_bookings
    var pubBookings = safeParse(safeGet(KEYS.bookings), []);
    if (Array.isArray(pubBookings)) {
      var bMod = false;
      pubBookings = pubBookings.map(function (b) {
        if (b && String(b.userId || '') === uid && String(b.code || '').toUpperCase() === codeUpper) {
          bMod = true;
          return Object.assign({}, b, { status: 'canceled', canceledAt: nowIso, updatedAt: nowIso });
        }
        return b;
      });
      if (bMod) safeSet(KEYS.bookings, JSON.stringify(pubBookings));
    }

    // 2. Update casic_event_registrations_local
    var localEvs = safeParse(safeGet(KEYS.eventRegs), []);
    if (Array.isArray(localEvs)) {
      var eMod = false;
      localEvs = localEvs.map(function (r) {
        var rCode = String(r && (r.registration_code || r.ticket_code || r.code) || '').toUpperCase();
        if (r && String(r.userId || '') === uid && rCode === codeUpper) {
          eMod = true;
          return Object.assign({}, r, { status: 'canceled', canceledAt: nowIso, updatedAt: nowIso });
        }
        return r;
      });
      if (eMod) safeSet(KEYS.eventRegs, JSON.stringify(localEvs));
    }

    // 3. Release room schedule slot if room booking
    if (target.type === 'room') {
      var sched = safeParse(safeGet(KEYS.roomSchedule), null);
      if (sched && Array.isArray(sched.reservations)) {
        var sMod = false;
        sched.reservations = sched.reservations.map(function (r) {
          if (r && String(r.code || '').toUpperCase() === codeUpper) {
            sMod = true;
            return Object.assign({}, r, { status: 'canceled', updatedAt: nowIso });
          }
          return r;
        });
        if (sMod) safeSet(KEYS.roomSchedule, JSON.stringify(sched));
      }
    }

    // 4. Sync to casic_admin_db_v1 so CASIC ADMIN immediately reflects cancellation
    var admDb = safeParse(safeGet(KEYS.adminDb), null);
    if (admDb && typeof admDb === 'object') {
      var admMod = false;
      ['roomBookings', 'consultings', 'eventRegistrations'].forEach(function (col) {
        if (!Array.isArray(admDb[col])) return;
        admDb[col] = admDb[col].map(function (rec) {
          if (rec && String(rec.code || '').toUpperCase() === codeUpper) {
            admMod = true;
            return Object.assign({}, rec, { status: 'canceled', updatedAt: nowIso });
          }
          return rec;
        });
      });
      if (admMod) safeSet(KEYS.adminDb, JSON.stringify(admDb));
    }

    // 5. Log account audit entry
    if (global.CASIC_AUTH_SESSION && typeof global.CASIC_AUTH_SESSION.logActivity === 'function') {
      try {
        global.CASIC_AUTH_SESSION.logActivity(uid, {
          type: 'BOOKING_CANCELED',
          category: 'booking',
          title: 'Hủy yêu cầu ' + target.typeMeta.shortLabel.toLowerCase() + ' (' + target.code + ')',
          detail: target.title,
          status: 'Đã hủy',
          statusTone: 'danger'
        });
      } catch (_) {}
    }

    global.dispatchEvent(new CustomEvent('casic:activity-history:updated', { detail: { userId: uid, code: codeUpper } }));
    return { ok: true, message: 'Đã hủy yêu cầu ' + target.code + ' thành công.' };
  }

  global.CASIC_USER_ACTIVITY_HISTORY = {
    STATUS_META: STATUS_META,
    TYPE_META: TYPE_META,
    formatDateVN: formatDateVN,
    formatDateTimeVN: formatDateTimeVN,
    getUserActivities: getUserActivities,
    computeStats: computeStats,
    filterActivities: filterActivities,
    cancelActivity: cancelActivity
  };
})(window);
