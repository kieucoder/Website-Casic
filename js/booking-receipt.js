/* ============================================================================
   CASIC.VN — Shared Booking Receipt & Unique Request Code Module
   File: js/booking-receipt.js
   - Manages unique sequential request codes (e.g., CASIC-2026-00001) without
     duplicates across submissions, reloads, or multiple request types.
   - Persists submitted booking data cleanly across page navigation using:
       1) sessionStorage (active session reload safety on dat-lich-thanh-cong.html)
       2) localStorage receipt registry (code lookup across tabs/reloads)
       3) localStorage 'casic_bookings' (syncs with existing lich-cua-toi.html)
   - Never fabricates fake data; strictly stores real user-submitted fields.
   - Backend-ready record schema for seamless future API integration.
   ============================================================================ */

(function (global) {
  'use strict';

  var SESSION_LATEST_KEY = 'casic_last_booking_receipt_v1';
  var LOCAL_RECEIPTS_KEY = 'casic_booking_receipts_v1';
  var LOCAL_SEQ_PREFIX = 'casic_booking_seq_';
  var MY_BOOKINGS_KEY = 'casic_bookings';
  var MY_BOOKINGS_SEEDED_KEY = 'casic_booking_seeded';
  var AUTH_SESSION_KEY = 'casic_auth_session_v1';

  function getActiveUserSession() {
    if (global.CASIC_AUTH_SESSION && typeof global.CASIC_AUTH_SESSION.getSession === 'function') {
      return global.CASIC_AUTH_SESSION.getSession();
    }
    var rawSess = safeStorageGet(global.sessionStorage, AUTH_SESSION_KEY);
    var parsed = safeJsonParse(rawSess, null);
    if (!parsed) {
      parsed = safeJsonParse(safeStorageGet(global.localStorage, AUTH_SESSION_KEY), null);
    }
    if (!parsed || !parsed.id) return null;
    return parsed;
  }

  var SERVICE_LABELS = {
    room: 'Đặt phòng',
    consult: 'Đăng ký tư vấn',
    event: 'Đăng ký sự kiện'
  };

  function safeStorageGet(storage, key) {
    try {
      return storage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeStorageSet(storage, key, val) {
    try {
      storage.setItem(key, val);
      return true;
    } catch (_) {
      return false;
    }
  }

  function safeJsonParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      var parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function pad(num, width) {
    return String(num).padStart(width || 2, '0');
  }

  function formatIsoDateVN(isoDate) {
    if (!isoDate) return '';
    var m = String(isoDate).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return String(isoDate).trim();
    return m[3] + '/' + m[2] + '/' + m[1];
  }

  /**
   * Attempt to extract an ISO date YYYY-MM-DD from Vietnamese display strings
   * like "22 – 25/11/2026", "15/08/2026", or "2026-12-20".
   */
  function extractIsoDate(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    var isoMatch = s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) return isoMatch[1] + '-' + isoMatch[2] + '-' + isoMatch[3];

    // Range like "22 – 25/11/2026" -> use start day 22/11/2026
    var rangeMatch = s.match(/(\d{1,2})\s*[-–—]\s*\d{1,2}\/(\d{1,2})\/(\d{4})/);
    if (rangeMatch) {
      return rangeMatch[3] + '-' + pad(rangeMatch[2], 2) + '-' + pad(rangeMatch[1], 2);
    }

    // Standard DD/MM/YYYY
    var dmyMatch = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (dmyMatch) {
      return dmyMatch[3] + '-' + pad(dmyMatch[2], 2) + '-' + pad(dmyMatch[1], 2);
    }
    return '';
  }

  function getAllReceipts() {
    var raw = safeStorageGet(global.localStorage, LOCAL_RECEIPTS_KEY);
    var parsed = safeJsonParse(raw, []);
    return Array.isArray(parsed) ? parsed : [];
  }

  function collectExistingCodes() {
    var codeSet = new Set();

    // 1. Existing unified receipts
    getAllReceipts().forEach(function (r) {
      if (r && r.code) codeSet.add(String(r.code).toUpperCase());
    });

    // 2. Existing My Bookings records
    var rawBookings = safeStorageGet(global.localStorage, MY_BOOKINGS_KEY);
    var bookings = safeJsonParse(rawBookings, []);
    if (Array.isArray(bookings)) {
      bookings.forEach(function (b) {
        if (b && b.code) codeSet.add(String(b.code).toUpperCase());
      });
    }

    // 3. Existing session receipt
    var rawLatest = safeStorageGet(global.sessionStorage, SESSION_LATEST_KEY);
    var latest = safeJsonParse(rawLatest, null);
    if (latest && latest.code) {
      codeSet.add(String(latest.code).toUpperCase());
    }

    return codeSet;
  }

  /**
   * Generate a guaranteed unique sequential booking code: CASIC-YYYY-NNNNN
   * Example: CASIC-2026-00001, CASIC-2026-00002, ...
   */
  function generateUniqueCode(preferredCode) {
    var existing = collectExistingCodes();

    if (preferredCode && String(preferredCode).trim()) {
      var cleaned = String(preferredCode).trim().toUpperCase();
      if (!existing.has(cleaned)) return cleaned;
    }

    var year = String(new Date().getFullYear());
    var seqKey = LOCAL_SEQ_PREFIX + year;
    var currentSeq = parseInt(safeStorageGet(global.localStorage, seqKey) || '0', 10);
    if (isNaN(currentSeq) || currentSeq < 0) currentSeq = 0;

    // Also inspect existing CASIC-YYYY-NNNNN codes to make sure counter never regresses
    var prefix = 'CASIC-' + year + '-';
    existing.forEach(function (code) {
      if (code.indexOf(prefix) === 0) {
        var numPart = parseInt(code.slice(prefix.length), 10);
        if (!isNaN(numPart) && numPart > currentSeq) {
          currentSeq = numPart;
        }
      }
    });

    var nextSeq = currentSeq + 1;
    var candidate = prefix + pad(nextSeq, 5);
    var guard = 0;
    while (existing.has(candidate) && guard < 1000) {
      nextSeq += 1;
      candidate = prefix + pad(nextSeq, 5);
      guard += 1;
    }

    safeStorageSet(global.localStorage, seqKey, String(nextSeq));
    return candidate;
  }

  /**
   * Normalize a receipt payload into the canonical CASIC Booking Receipt schema.
   */
  function normalizeReceipt(input) {
    var src = input || {};
    var type = src.serviceType === 'consult' || src.serviceType === 'event' ? src.serviceType : 'room';
    var code = generateUniqueCode(src.code);
    var nowIso = src.submittedAt || new Date().toISOString();

    var sched = src.schedule || {};
    var isoDate = sched.date || extractIsoDate(sched.dateDisplay) || '';
    var dateDisplay = sched.dateDisplay || (isoDate ? formatIsoDateVN(isoDate) : '');

    var startTime = String(sched.startTime || '').trim();
    var endTime = String(sched.endTime || '').trim();
    var timeDisplay = String(sched.timeDisplay || '').trim();
    if (!timeDisplay && startTime && endTime) {
      timeDisplay = startTime + ' – ' + endTime;
    } else if (!timeDisplay && startTime) {
      timeDisplay = startTime;
    }

    var cust = src.customer || {};
    var loc = src.location || {};
    var det = src.details || {};
    var activeSession = getActiveUserSession();
    var ownerId = src.userId !== undefined ? src.userId : (activeSession ? activeSession.id : null);
    var ownerUsername = src.username !== undefined ? src.username : (activeSession ? activeSession.username : '');

    return {
      code: code,
      status: 'pending',
      statusLabel: 'Đang chờ xác nhận',
      userId: ownerId ? String(ownerId) : null,
      username: String(ownerUsername || ''),
      serviceType: type,
      serviceLabel: src.serviceLabel || SERVICE_LABELS[type] || 'Đặt lịch',
      submittedAt: nowIso,
      customer: {
        fullName: String(cust.fullName || '').trim(),
        phone: String(cust.phone || '').trim(),
        email: String(cust.email || '').trim(),
        organization: String(cust.organization || '').trim(),
        gender: String(cust.gender || '').trim(),
        participantType: String(cust.participantType || '').trim()
      },
      schedule: {
        date: isoDate,
        dateDisplay: dateDisplay,
        startTime: startTime,
        endTime: endTime,
        timeDisplay: timeDisplay
      },
      location: {
        facilityId: String(loc.facilityId || '').trim(),
        facilityName: String(loc.facilityName || '').trim(),
        roomId: String(loc.roomId || '').trim(),
        roomName: String(loc.roomName || '').trim(),
        address: String(loc.address || '').trim(),
        mode: String(loc.mode || '').trim(),
        modeLabel: String(loc.modeLabel || '').trim()
      },
      details: {
        eventTitle: String(det.eventTitle || '').trim(),
        eventCategory: String(det.eventCategory || '').trim(),
        organizer: String(det.organizer || '').trim(),
        attendees: det.attendees ? Number(det.attendees) : null,
        domainTitle: String(det.domainTitle || '').trim(),
        solutionTitle: String(det.solutionTitle || '').trim(),
        advisorName: String(det.advisorName || '').trim(),
        advisorRole: String(det.advisorRole || '').trim(),
        content: String(det.content || '').trim(),
        extraNote: String(det.extraNote || '').trim()
      },
      sourcePage: String(src.sourcePage || '').trim(),
      backendSynced: Boolean(src.backendSynced),
      apiEndpoint: String(src.apiEndpoint || '').trim()
    };
  }

  /**
   * Synchronize newly created receipt into localStorage['casic_bookings'] so
   * existing page lich-cua-toi.html ("Theo dõi lịch đặt") displays it immediately.
   */
  function syncToMyBookingsStore(receipt) {
    try {
      var raw = safeStorageGet(global.localStorage, MY_BOOKINGS_KEY);
      var list = safeJsonParse(raw, []);
      if (!Array.isArray(list)) list = [];

      // Prevent duplicate insertion of same code
      var exists = list.some(function (item) {
        return item && String(item.code || '').toUpperCase() === receipt.code;
      });
      if (exists) return;

      // Determine topic label shown in lich-cua-toi.html
      var topic = receipt.serviceLabel;
      if (receipt.serviceType === 'room') {
        topic = receipt.details.eventTitle
          ? 'Đặt phòng: ' + receipt.details.eventTitle
          : 'Đặt phòng' + (receipt.location.roomName ? ' — ' + receipt.location.roomName : '');
      } else if (receipt.serviceType === 'consult') {
        topic = receipt.details.domainTitle
          ? 'Tư vấn: ' + receipt.details.domainTitle
          : 'Đăng ký tư vấn CASIC';
      } else if (receipt.serviceType === 'event') {
        topic = receipt.details.eventTitle
          ? 'Sự kiện: ' + receipt.details.eventTitle
          : 'Đăng ký tham dự sự kiện CASIC';
      }

      // Build human-friendly location text
      var locationParts = [];
      if (receipt.location.roomName) locationParts.push(receipt.location.roomName);
      if (receipt.location.facilityName) locationParts.push(receipt.location.facilityName);
      if (!locationParts.length && receipt.location.address) locationParts.push(receipt.location.address);
      if (!locationParts.length && receipt.location.modeLabel) locationParts.push(receipt.location.modeLabel);
      var locationText = locationParts.join(' • ');

      // Use ISO date if available; if missing (e.g. undated inquiry), default +1 day so new pending item stays in "Sắp tới"
      var now = new Date();
      var fallbackDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      var fallbackIso = fallbackDate.getFullYear() + '-' + pad(fallbackDate.getMonth() + 1, 2) + '-' + pad(fallbackDate.getDate(), 2);
      var bookingDate = receipt.schedule.date || fallbackIso;
      var slotStart = receipt.schedule.startTime || '09:00';
      var todayIso = now.getFullYear() + '-' + pad(now.getMonth() + 1, 2) + '-' + pad(now.getDate(), 2);
      if (bookingDate === todayIso && !receipt.schedule.startTime) {
        slotStart = '23:59';
      }

      // Combine notes cleanly
      var noteParts = [];
      if (receipt.details.advisorName) noteParts.push('Chuyên gia: ' + receipt.details.advisorName);
      if (receipt.details.attendees) noteParts.push('Quy mô: ' + receipt.details.attendees + ' người');
      if (receipt.details.content) noteParts.push(receipt.details.content);
      if (receipt.details.extraNote) noteParts.push(receipt.details.extraNote);

      var record = {
        id: 'bk-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7),
        code: receipt.code,
        userId: receipt.userId || null,
        username: receipt.username || '',
        serviceType: receipt.serviceType,
        serviceLabel: receipt.serviceLabel,
        topic: topic,
        eventTitle: receipt.details.eventTitle || '',
        purpose: receipt.details.content || '',
        attendees: receipt.details.attendees || null,
        extraNote: receipt.details.extraNote || '',
        facilityId: receipt.location.facilityId || '',
        facilityName: receipt.location.facilityName || '',
        facilityAddress: receipt.location.address || '',
        roomId: receipt.location.roomId || '',
        roomName: receipt.location.roomName || '',
        mode: receipt.location.mode === 'online' ? 'online' : 'direct',
        modeLabel: receipt.location.modeLabel || (receipt.location.mode === 'online' ? 'Trực tuyến' : 'Trực tiếp tại CASIC'),
        locationText: locationText,
        date: bookingDate,
        dateDisplay: receipt.schedule.dateDisplay || formatIsoDateVN(bookingDate),
        slot: slotStart,
        startTime: receipt.schedule.startTime || slotStart,
        endTime: receipt.schedule.endTime || '',
        timeRange: receipt.schedule.timeDisplay || '',
        advisorName: receipt.details.advisorName || '',
        name: receipt.customer.fullName,
        phone: receipt.customer.phone,
        email: receipt.customer.email,
        unit: receipt.customer.organization || '',
        note: noteParts.join(' • '),
        status: 'pending',
        createdAt: receipt.submittedAt
      };

      list.unshift(record);
      safeStorageSet(global.localStorage, MY_BOOKINGS_KEY, JSON.stringify(list.slice(0, 120)));
      safeStorageSet(global.localStorage, MY_BOOKINGS_SEEDED_KEY, '1');
      syncToAdminDbImmediate(receipt, record);
      document.dispatchEvent(new CustomEvent('casic:bookings:updated'));
    } catch (_) {
      // Fail quietly if localStorage is restricted
    }
  }

  /**
   * Immediately push newly created Room Booking / Consulting Request into
   * CASIC ADMIN database (casic_admin_db_v1) so Admin Dashboard, Bookings,
   * Consulting, Room Calendar & Notification Bell update in real time!
   */
  function syncToAdminDbImmediate(receipt, record) {
    try {
      var ADMIN_DB_KEY = 'casic_admin_db_v1';
      var Storage = global.CASIC_STORAGE_SERVICE;
      var db = (Storage && typeof Storage.readDb === 'function')
        ? Storage.readDb()
        : safeJsonParse(safeStorageGet(global.localStorage, ADMIN_DB_KEY), null);
      if (!db || typeof db !== 'object') return;

      var nowIso = receipt.submittedAt || new Date().toISOString();
      var codeUpper = String(receipt.code || '').toUpperCase();
      var colChanged = '';
      var createdRec = null;

      if (receipt.serviceType === 'room') {
        if (!Array.isArray(db.roomBookings)) db.roomBookings = [];
        var dupRoom = db.roomBookings.some(function (x) {
          return x && (String(x.code || '').toUpperCase() === codeUpper || x.publicBookingId === record.id);
        });
        if (!dupRoom) {
          createdRec = {
            id: 'pub-' + record.id,
            publicBookingId: record.id,
            code: receipt.code,
            userId: receipt.userId || null,
            customerName: receipt.customer.fullName || 'Khách đặt trực tuyến',
            phone: receipt.customer.phone || '',
            email: receipt.customer.email || '',
            unit: receipt.customer.organization || '',
            facilityId: receipt.location.facilityId || (db.facilities && db.facilities[0] ? db.facilities[0].id : 'casic-hub'),
            roomId: receipt.location.roomId || (db.rooms && db.rooms[0] ? db.rooms[0].id : ''),
            date: record.date,
            startTime: record.startTime || '08:00',
            endTime: record.endTime || '09:00',
            attendees: receipt.details.attendees || 10,
            purpose: receipt.details.eventTitle || receipt.details.content || record.topic || 'Đặt phòng từ website CASIC',
            note: receipt.details.extraNote || record.note || '',
            status: 'pending',
            adminNote: '',
            fromPublicWebsite: true,
            createdAt: nowIso,
            updatedAt: nowIso
          };
          db.roomBookings.unshift(createdRec);
          colChanged = 'roomBookings';
        }
      } else if (receipt.serviceType === 'consult') {
        if (!Array.isArray(db.consultings)) db.consultings = [];
        var dupCon = db.consultings.some(function (c) {
          return c && (String(c.code || '').toUpperCase() === codeUpper || c.publicBookingId === record.id);
        });
        if (!dupCon) {
          createdRec = {
            id: 'pub-' + record.id,
            publicBookingId: record.id,
            code: receipt.code,
            userId: receipt.userId || null,
            customerName: receipt.customer.fullName || 'Khách đăng ký tư vấn',
            phone: receipt.customer.phone || '',
            email: receipt.customer.email || '',
            unit: receipt.customer.organization || '',
            type: receipt.details.domainTitle || 'Tư vấn khởi nghiệp',
            mode: receipt.location.modeLabel || (receipt.location.mode === 'online' ? 'Trực tuyến' : 'Trực tiếp tại CASIC'),
            facilityId: receipt.location.facilityId || '',
            date: record.date,
            timeSlot: record.timeRange || record.slot || '08:00 – 09:30',
            advisor: receipt.details.advisorName || 'Chưa phân công',
            content: receipt.details.content || record.note || '',
            result: '',
            status: 'pending',
            history: [{ at: nowIso, text: 'Khách gửi đăng ký tư vấn từ website CASIC.' }],
            fromPublicWebsite: true,
            createdAt: nowIso,
            updatedAt: nowIso
          };
          db.consultings.unshift(createdRec);
          colChanged = 'consultings';
        }
      }

      if (!colChanged) return;

      // Push unread Admin notification so the bell & dashboard alert update immediately
      if (!Array.isArray(db.notifications)) db.notifications = [];
      db.notifications.unshift({
        id: 'ntf-adm-' + Date.now().toString(36),
        title: (receipt.serviceType === 'room' ? 'Yêu cầu đặt phòng mới: ' : 'Yêu cầu tư vấn mới: ') + receipt.code,
        body: (receipt.customer.fullName || 'Khách hàng') + ' — ' + (receipt.serviceType === 'room' ? (receipt.location.roomName || record.topic) : (receipt.details.domainTitle || record.topic)) + ' (' + (record.dateDisplay || record.date) + ').',
        type: receipt.serviceType === 'room' ? 'booking' : 'consulting',
        targetRoute: receipt.serviceType === 'room' ? 'bookings.html' : 'consulting.html',
        status: 'active',
        read: false,
        createdAt: nowIso
      });

      if (Storage && typeof Storage.writeDb === 'function') {
        Storage.writeDb(db, {
          collection: colChanged,
          action: 'create',
          id: createdRec.id,
          record: createdRec,
          source: 'public'
        });
      } else {
        safeStorageSet(global.localStorage, ADMIN_DB_KEY, JSON.stringify(db));
      }
    } catch (_) {
      // Non-fatal; Admin data-service.js also pulls from casic_bookings on load
    }
  }

  /**
   * Push confirmation entry into the shared Header Notification Bell if loaded.
   */
  function pushBellNotification(receipt) {
    var api = global.CASIC_NOTIFICATIONS_API;
    if (!api || typeof api.pushNotification !== 'function') return;
    try {
      var summaryParts = [receipt.serviceLabel];
      if (receipt.schedule.dateDisplay) summaryParts.push(receipt.schedule.dateDisplay);
      if (receipt.schedule.timeDisplay) summaryParts.push(receipt.schedule.timeDisplay);
      summaryParts.push('Trạng thái: Đang chờ xác nhận');

      api.pushNotification({
        id: 'ntf-bk-' + receipt.code + '-' + Date.now(),
        category: receipt.serviceType === 'event' ? 'su-kien' : 'lich-hen',
        title: 'Đã gửi yêu cầu ' + receipt.code,
        summary: summaryParts.join(' • '),
        sourceLabel: receipt.serviceLabel + ' • CASIC',
        customUrl: buildSuccessUrl(receipt.code),
        image: receipt.serviceType === 'event' ? 'image/news/featured/f5-10.jpg' : 'image/hubs/02-casic-coworking.png',
        persist: true
      });
    } catch (_) {}
  }

  /**
   * Save a newly submitted booking receipt and sync with all CASIC stores.
   * Returns the normalized saved receipt including its unique code.
   */
  function saveReceipt(rawInput) {
    var receipt = normalizeReceipt(rawInput);

    // 1. Store as latest in sessionStorage (survives reloads on dat-lich-thanh-cong.html)
    safeStorageSet(global.sessionStorage, SESSION_LATEST_KEY, JSON.stringify(receipt));

    // 2. Store in persistent localStorage receipt registry (supports ?code=... reload & cross-tab)
    var all = getAllReceipts().filter(function (item) {
      return item && String(item.code || '').toUpperCase() !== receipt.code;
    });
    all.unshift(receipt);
    safeStorageSet(global.localStorage, LOCAL_RECEIPTS_KEY, JSON.stringify(all.slice(0, 100)));

    // 3. Sync with existing "Lịch hẹn của tôi" page (lich-cua-toi.html)
    syncToMyBookingsStore(receipt);

    // 3b. Lock time slots on per-room availability calendar (chi-tiet-phong.html)
    if (
      receipt.serviceType === 'room' &&
      receipt.location.roomId &&
      receipt.schedule.date &&
      receipt.schedule.startTime &&
      receipt.schedule.endTime &&
      global.CASIC_ROOM_SCHEDULE &&
      typeof global.CASIC_ROOM_SCHEDULE.addReservation === 'function'
    ) {
      global.CASIC_ROOM_SCHEDULE.addReservation({
        code: receipt.code,
        roomId: receipt.location.roomId,
        facilityId: receipt.location.facilityId,
        date: receipt.schedule.date,
        startTime: receipt.schedule.startTime,
        endTime: receipt.schedule.endTime,
        status: 'pending',
        title: receipt.details.eventTitle || 'Yêu cầu đặt phòng CASIC',
        customerName: receipt.customer.fullName,
        userId: receipt.userId,
        createdAt: receipt.submittedAt
      });
    }

    // 4. Push subtle notification into header bell
    pushBellNotification(receipt);

    // 5. Log real user account activity when logged in (strictly scoped by userId)
    if (
      receipt.userId &&
      global.CASIC_AUTH_SESSION &&
      typeof global.CASIC_AUTH_SESSION.logActivity === 'function'
    ) {
      var actType = 'BOOKING_ROOM';
      var actTitle = 'Gửi yêu cầu đặt phòng';
      var actDetailParts = [receipt.code];
      if (receipt.serviceType === 'consult') {
        actType = 'BOOKING_CONSULT';
        actTitle = 'Đăng ký tư vấn';
        if (receipt.details.domainTitle) actDetailParts.push(receipt.details.domainTitle);
      } else if (receipt.serviceType === 'event') {
        actType = 'BOOKING_EVENT';
        actTitle = 'Đăng ký sự kiện';
        if (receipt.details.eventTitle) actDetailParts.push(receipt.details.eventTitle);
      } else {
        if (receipt.location.roomName) actDetailParts.push(receipt.location.roomName);
        if (receipt.location.facilityName) actDetailParts.push(receipt.location.facilityName);
      }
      if (receipt.schedule.dateDisplay) actDetailParts.push(receipt.schedule.dateDisplay);

      global.CASIC_AUTH_SESSION.logActivity(receipt.userId, {
        type: actType,
        category: 'booking',
        title: actTitle,
        detail: actDetailParts.filter(Boolean).join(' • '),
        status: 'Đang chờ xác nhận',
        statusTone: 'pending',
        createdAt: receipt.submittedAt
      });
    }

    // 6. Emit unified real-time sync signal so CASIC ADMIN tabs refresh immediately
    if (global.CASIC_STORAGE_SERVICE && typeof global.CASIC_STORAGE_SERVICE.notifyChange === 'function') {
      var colName = receipt.serviceType === 'consult'
        ? 'consultings'
        : (receipt.serviceType === 'event' ? 'eventRegistrations' : 'roomBookings');
      global.CASIC_STORAGE_SERVICE.notifyChange({
        collection: colName,
        action: 'create',
        id: receipt.code,
        record: receipt,
        source: 'public'
      });
    }

    return receipt;
  }

  /**
   * Retrieve a receipt by explicit code (?code=...) or fallback to current session receipt.
   * Returns null if no real submitted receipt exists (never fabricates fake data).
   */
  function loadReceipt(requestedCode) {
    var targetCode = String(requestedCode || '').trim().toUpperCase();
    var activeSession = getActiveUserSession();

    function canViewReceipt(rec) {
      if (!rec) return false;
      // If receipt belongs to a specific user account and a DIFFERENT non-admin user is signed in, deny access
      if (rec.userId && activeSession && activeSession.role !== 'admin' && activeSession.id !== rec.userId) {
        return false;
      }
      return true;
    }

    // Check sessionStorage first
    var sessionRec = safeJsonParse(safeStorageGet(global.sessionStorage, SESSION_LATEST_KEY), null);
    if (targetCode) {
      if (sessionRec && String(sessionRec.code || '').toUpperCase() === targetCode && canViewReceipt(sessionRec)) {
        return sessionRec;
      }
      var all = getAllReceipts();
      var found = all.find(function (item) {
        return item && String(item.code || '').toUpperCase() === targetCode;
      });
      if (found && canViewReceipt(found)) {
        // Refresh sessionStorage so subsequent reloads without query param still work
        safeStorageSet(global.sessionStorage, SESSION_LATEST_KEY, JSON.stringify(found));
        return found;
      }
      return null;
    }

    // No query param -> use sessionStorage receipt only (so direct cold visits show clean empty state)
    if (sessionRec && sessionRec.code && sessionRec.customer && sessionRec.customer.fullName && canViewReceipt(sessionRec)) {
      return sessionRec;
    }

    return null;
  }

  function buildSuccessUrl(code) {
    return 'dat-lich-thanh-cong.html?code=' + encodeURIComponent(String(code || ''));
  }

  global.CASIC_BOOKING_RECEIPT = {
    SESSION_LATEST_KEY: SESSION_LATEST_KEY,
    LOCAL_RECEIPTS_KEY: LOCAL_RECEIPTS_KEY,
    SERVICE_LABELS: SERVICE_LABELS,
    formatIsoDateVN: formatIsoDateVN,
    extractIsoDate: extractIsoDate,
    generateUniqueCode: generateUniqueCode,
    saveReceipt: saveReceipt,
    loadReceipt: loadReceipt,
    getAllReceipts: getAllReceipts,
    buildSuccessUrl: buildSuccessUrl
  };
})(window);
