/* ============================================================================
   CASIC ADMIN — UNIFIED DATA SERVICE & PUBLIC-WEBSITE SYNC BRIDGE
   File: admin/services/data-service.js
   - Single storage layer backed by localStorage (prepared for future REST API)
   - NEVER auto-resets Admin edits on reload; provides explicit restoreDemoData()
   - Bidirectional non-destructive sync with public CASIC localStorage keys:
       * casic_bookings
       * casic_booking_change_requests_v1
       * casic_room_schedule_v1
       * casic_booking_receipts_v1
       * casic_auth_accounts_v1
       * casic_auth_activity_v1
       * casic_event_registrations_local
   - Centralized Room Conflict Detection engine (enforced on Create, Edit,
     Confirm Room Booking & Approve Reschedule Request).
   ============================================================================ */

(function (global) {
  'use strict';

  var ADMIN_DB_KEY = 'casic_admin_db_v1';
  var ADMIN_SEEDED_KEY = 'casic_admin_seeded_v1';

  // Existing public CASIC website localStorage keys (NEVER wiped on Admin init!)
  var PUB_KEYS = {
    bookings: 'casic_bookings',
    changeRequests: 'casic_booking_change_requests_v1',
    roomSchedule: 'casic_room_schedule_v1',
    receipts: 'casic_booking_receipts_v1',
    accounts: 'casic_demo_accounts_v1',
    session: 'casic_auth_session_v1',
    activities: 'casic_user_activity_v1',
    eventRegs: 'casic_event_registrations_local',
    publicContacts: 'casic_public_contacts_v1'
  };

  var OPERATING_SLOTS = [
    { start: '07:00', end: '08:00' },
    { start: '08:00', end: '09:00' },
    { start: '09:00', end: '10:00' },
    { start: '10:00', end: '11:00' },
    { start: '13:00', end: '14:00' },
    { start: '14:00', end: '15:00' },
    { start: '15:00', end: '16:00' },
    { start: '16:00', end: '17:00' }
  ];

  function safeGet(key) {
    try { return global.localStorage.getItem(key); } catch (_) { return null; }
  }

  function safeSet(key, val) {
    try { global.localStorage.setItem(key, val); return true; } catch (_) { return false; }
  }

  function safeParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      var p = JSON.parse(raw);
      return p !== null && p !== undefined ? p : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function genId(prefix) {
    return (prefix || 'rec') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  }

  function timeToMin(hhmm) {
    var parts = String(hhmm || '').split(':');
    if (parts.length !== 2) return -1;
    var h = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m)) return -1;
    return h * 60 + m;
  }

  function formatDateVN(iso) {
    var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? (m[3] + '/' + m[2] + '/' + m[1]) : String(iso || '');
  }

  function getActorName() {
    var auth = global.CASIC_ADMIN_AUTH;
    var s = auth && typeof auth.getSession === 'function' ? auth.getSession() : null;
    return (s && s.fullName) || 'CASIC Administrator';
  }

  function loadDb() {
    var raw = safeGet(ADMIN_DB_KEY);
    var parsed = safeParse(raw, null);
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.users) && Array.isArray(parsed.rooms)) {
      if (!Array.isArray(parsed.staff) && global.CASIC_ADMIN_DEMO_SEED && typeof global.CASIC_ADMIN_DEMO_SEED.buildStaff === 'function') {
        parsed.staff = global.CASIC_ADMIN_DEMO_SEED.buildStaff();
        safeSet(ADMIN_DB_KEY, JSON.stringify(parsed));
      }
      if (global.CASIC_STORAGE_SERVICE && typeof global.CASIC_STORAGE_SERVICE.migrateSchemaIfNeeded === 'function') {
        return global.CASIC_STORAGE_SERVICE.migrateSchemaIfNeeded(parsed);
      }
      return parsed;
    }
    var seed = global.CASIC_ADMIN_DEMO_SEED.createDemoSeed();
    if (global.CASIC_STORAGE_SERVICE && typeof global.CASIC_STORAGE_SERVICE.migrateSchemaIfNeeded === 'function') {
      seed = global.CASIC_STORAGE_SERVICE.migrateSchemaIfNeeded(seed);
    }
    safeSet(ADMIN_DB_KEY, JSON.stringify(seed));
    safeSet(ADMIN_SEEDED_KEY, '1');
    return seed;
  }

  function saveDb(db, meta) {
    if (global.CASIC_STORAGE_SERVICE && typeof global.CASIC_STORAGE_SERVICE.writeDb === 'function') {
      global.CASIC_STORAGE_SERVICE.writeDb(db, Object.assign({ source: 'admin' }, meta || {}));
      return;
    }
    safeSet(ADMIN_DB_KEY, JSON.stringify(db));
    safeSet(ADMIN_SEEDED_KEY, '1');
  }

  function addLogInternal(db, action, moduleName, target, detail) {
    db.logs = Array.isArray(db.logs) ? db.logs : [];
    db.logs.unshift({
      id: genId('log'),
      action: action,
      module: moduleName,
      target: String(target || ''),
      detail: String(detail || ''),
      actor: getActorName(),
      createdAt: new Date().toISOString()
    });
    db.logs = db.logs.slice(0, 400);
  }

  function addLog(action, moduleName, target, detail) {
    var db = loadDb();
    addLogInternal(db, action, moduleName, target, detail);
    saveDb(db);
  }

  /* --------------------------------------------------------------------------
     BIDIRECTIONAL SYNC: PULL NEW RECORDS CREATED ON PUBLIC CASIC WEBSITE
     Preserves existing user data without ever wiping or overwriting it!
     -------------------------------------------------------------------------- */
  function syncFromPublicStores() {
    var db = loadDb();
    var changed = false;

    // 1. Pull public user accounts (casic_demo_accounts_v1)
    var Storage = global.CASIC_STORAGE_SERVICE;
    var pubAccounts = safeParse(safeGet(PUB_KEYS.accounts), []);
    if (Array.isArray(pubAccounts)) {
      pubAccounts.forEach(function (acc) {
        if (!acc || !acc.id) return;
        if (Storage && Storage.isDeletedInDb && Storage.isDeletedInDb(db, 'users', acc)) return;
        var existing = db.users.find(function (u) {
          return u.id === acc.id || (acc.email && u.email.toLowerCase() === String(acc.email).toLowerCase());
        });
        if (!existing) {
          db.users.unshift({
            id: acc.id,
            fullName: acc.fullName || acc.username || 'Người dùng CASIC',
            username: acc.username || '',
            email: acc.email || '',
            phone: acc.phone || '',
            unit: acc.address || 'Người dùng đăng ký trực tuyến',
            status: String(acc.status || 'ACTIVE').toUpperCase(),
            createdAt: acc.created_at || acc.createdAt || new Date().toISOString(),
            updatedAt: acc.updated_at || acc.updatedAt || new Date().toISOString(),
            fromPublicWebsite: true
          });
          changed = true;
        } else {
          // Only pull user-side profile edits when the public record is strictly newer than Admin's last edit
          var pubTs = Date.parse(acc.updated_at || acc.updatedAt || '') || 0;
          var admTs = Date.parse(existing.updatedAt || '') || 0;
          if (pubTs > admTs) {
            if (acc.fullName && existing.fullName !== acc.fullName) { existing.fullName = acc.fullName; changed = true; }
            if (acc.phone && existing.phone !== acc.phone) { existing.phone = acc.phone; changed = true; }
            if (acc.email && existing.email !== acc.email) { existing.email = acc.email; changed = true; }
            if (acc.address && existing.unit !== acc.address) { existing.unit = acc.address; changed = true; }
            existing.updatedAt = acc.updated_at || acc.updatedAt;
          }
        }
      });
    }

    // 2. Pull public bookings (casic_bookings) -> roomBookings, consultings, eventRegistrations, cancelRequests
    var pubBookings = safeParse(safeGet(PUB_KEYS.bookings), []);
    var pubReceipts = safeParse(safeGet(PUB_KEYS.receipts), []);
    var recMap = {};
    if (Array.isArray(pubReceipts)) {
      pubReceipts.forEach(function (r) { if (r && r.code) recMap[String(r.code).toUpperCase()] = r; });
    }

    if (Array.isArray(pubBookings)) {
      pubBookings.forEach(function (b) {
        if (!b || !b.id || !b.code) return;
        // Skip legacy static seed consultations (bk-seed-*) unless user created them
        if (String(b.id).indexOf('bk-seed-') === 0) return;

        var rec = recMap[String(b.code).toUpperCase()] || null;
        var sType = b.serviceType || (rec && rec.serviceType) || (String(b.topic || '').indexOf('Đặt phòng') === 0 ? 'room' : 'consult');

        if (sType === 'room') {
          if (Storage && Storage.isDeletedInDb && Storage.isDeletedInDb(db, 'roomBookings', b)) return;
          var roomId = b.roomId || (rec && rec.location && rec.location.roomId) || '';
          var facId = b.facilityId || (rec && rec.location && rec.location.facilityId) || '';
          if (!facId && roomId) {
            var rm = db.rooms.find(function (r) { return r.id === roomId; });
            if (rm) facId = rm.facilityId;
          }
          var startT = b.startTime || (rec && rec.schedule && rec.schedule.startTime) || b.slot || '08:00';
          var endT = b.endTime || (rec && rec.schedule && rec.schedule.endTime) || '09:00';
          var foundBk = db.roomBookings.find(function (x) { return x.publicBookingId === b.id || x.code === b.code; });

          if (!foundBk) {
            db.roomBookings.unshift({
              id: 'pub-' + b.id,
              publicBookingId: b.id,
              code: b.code,
              userId: b.userId || null,
              customerName: b.name || 'Khách đặt trực tuyến',
              phone: b.phone || '',
              email: b.email || '',
              unit: b.unit || '',
              facilityId: facId || (db.facilities[0] ? db.facilities[0].id : 'casic-hub'),
              roomId: roomId || (db.rooms[0] ? db.rooms[0].id : ''),
              date: b.date,
              startTime: startT,
              endTime: endT,
              attendees: b.attendees || (rec && rec.details && rec.details.attendees) || 10,
              purpose: b.eventTitle || b.purpose || b.topic || 'Đặt phòng từ website CASIC',
              note: b.extraNote || b.note || '',
              status: b.status || 'pending',
              adminNote: '',
              fromPublicWebsite: true,
              createdAt: b.createdAt || new Date().toISOString(),
              updatedAt: new Date().toISOString()
            });
            changed = true;
          } else if (b.status === 'canceled' && foundBk.status !== 'canceled') {
            foundBk.status = 'canceled';
            changed = true;
          }

          // If canceled on public website, ensure visible in Cancel Requests view
          if (b.status === 'canceled') {
            var hasCan = db.cancelRequests.some(function (c) { return c.bookingCode === b.code; });
            if (!hasCan) {
              db.cancelRequests.unshift({
                id: 'can-pub-' + b.id,
                code: 'HL-' + b.code,
                bookingId: 'pub-' + b.id,
                publicBookingId: b.id,
                bookingCode: b.code,
                userId: b.userId || null,
                customerName: b.name || '',
                phone: b.phone || '',
                facilityId: facId || 'casic-hub',
                roomId: roomId || '',
                date: b.date,
                startTime: startT,
                endTime: endT,
                reason: 'Khách hàng chủ động hủy lịch từ trang Lịch của tôi',
                status: 'confirmed',
                adminNote: 'Đã tự động đồng bộ trạng thái hủy từ website người dùng',
                fromPublicWebsite: true,
                requestedAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
              });
              changed = true;
            }
          }
        } else if (sType === 'consult') {
          if (Storage && Storage.isDeletedInDb && Storage.isDeletedInDb(db, 'consultings', b)) return;
          var foundCon = db.consultings.find(function (c) { return c.publicBookingId === b.id || c.code === b.code; });
          if (!foundCon) {
            db.consultings.unshift({
              id: 'pub-' + b.id,
              publicBookingId: b.id,
              code: b.code,
              userId: b.userId || null,
              customerName: b.name || '',
              phone: b.phone || '',
              email: b.email || '',
              unit: b.unit || '',
              type: (rec && rec.details && rec.details.domainTitle) || String(b.topic || 'Tư vấn khởi nghiệp').replace(/^Tư vấn:\s*/i, ''),
              mode: b.modeLabel || (b.mode === 'online' ? 'Trực tuyến' : 'Trực tiếp tại CASIC'),
              facilityId: b.facilityId || '',
              date: b.date,
              timeSlot: b.timeRange || b.slot || '08:00 – 09:30',
              advisor: b.advisorName || 'Chưa phân công',
              content: (rec && rec.details && rec.details.content) || b.note || b.topic || '',
              result: '',
              status: b.status || 'pending',
              history: [{ at: b.createdAt || new Date().toISOString(), text: 'Khách gửi đăng ký tư vấn từ website CASIC.' }],
              fromPublicWebsite: true,
              createdAt: b.createdAt || new Date().toISOString(),
              updatedAt: new Date().toISOString()
            });
            changed = true;
          }
        } else if (sType === 'event') {
          if (Storage && Storage.isDeletedInDb && Storage.isDeletedInDb(db, 'eventRegistrations', b)) return;
          var foundReg = db.eventRegistrations.find(function (er) { return er.publicBookingId === b.id || er.code === b.code; });
          if (!foundReg) {
            var matchedEv = db.events.find(function (ev) {
              return (b.topic && ev.title && b.topic.indexOf(ev.title.slice(0, 18)) !== -1) ||
                (rec && rec.details && rec.details.eventTitle && ev.title.toLowerCase().indexOf(String(rec.details.eventTitle).toLowerCase().slice(0, 18)) !== -1);
            }) || db.events[0];
            db.eventRegistrations.unshift({
              id: 'pub-reg-' + b.id,
              publicBookingId: b.id,
              code: b.code,
              userId: b.userId || null,
              fullName: b.name || '',
              email: b.email || '',
              phone: b.phone || '',
              unit: b.unit || '',
              eventId: matchedEv ? matchedEv.id : 'evt-001',
              eventTitle: (rec && rec.details && rec.details.eventTitle) || String(b.topic || '').replace(/^Sự kiện:\s*/i, '') || (matchedEv ? matchedEv.title : 'Sự kiện CASIC'),
              registeredAt: b.createdAt || new Date().toISOString(),
              status: b.status || 'pending',
              attendance: 'not_checked_in',
              fromPublicWebsite: true,
              updatedAt: new Date().toISOString()
            });
            changed = true;
          }
        }
      });
    }

    // 3. Pull public reschedule requests (casic_booking_change_requests_v1)
    var pubChanges = safeParse(safeGet(PUB_KEYS.changeRequests), []);
    if (Array.isArray(pubChanges)) {
      pubChanges.forEach(function (cr) {
        if (!cr || !cr.id) return;
        if (Storage && Storage.isDeletedInDb && Storage.isDeletedInDb(db, 'rescheduleRequests', { id: cr.id, publicChangeId: cr.id, bookingCode: cr.bookingCode })) return;
        var exists = db.rescheduleRequests.find(function (x) { return x.id === cr.id || x.publicChangeId === cr.id; });
        if (!exists) {
          db.rescheduleRequests.unshift({
            id: cr.id,
            publicChangeId: cr.id,
            publicBookingId: cr.bookingId,
            code: 'DL-' + String(cr.bookingCode || cr.id).slice(-6),
            bookingId: 'pub-' + cr.bookingId,
            bookingCode: cr.bookingCode || '',
            userId: (cr.requestedBy && cr.requestedBy.id) || null,
            requesterName: (cr.requestedBy && cr.requestedBy.fullName) || 'Khách hàng CASIC',
            facilityId: cr.facilityId || '',
            roomId: cr.roomId || '',
            originalDate: cr.originalDate || '',
            originalStartTime: cr.originalStartTime || '',
            originalEndTime: cr.originalEndTime || '',
            proposedDate: cr.proposedDate || '',
            proposedStartTime: cr.proposedStartTime || '',
            proposedEndTime: cr.proposedEndTime || '',
            reason: cr.reason || '',
            status: cr.status || 'PENDING_CHANGE',
            adminNote: cr.reviewNote || '',
            fromPublicWebsite: true,
            requestedAt: cr.requestedAt || new Date().toISOString(),
            updatedAt: cr.reviewedAt || cr.requestedAt || new Date().toISOString()
          });
          changed = true;
        }
      });
    }

    // 4. Pull public event registrations (casic_event_registrations_local)
    var pubEvRegs = safeParse(safeGet(PUB_KEYS.eventRegs), []);
    if (Array.isArray(pubEvRegs)) {
      pubEvRegs.forEach(function (er) {
        if (!er) return;
        var code = er.ticket_code || er.registration_code || er.code || '';
        if (!code) return;
        if (Storage && Storage.isDeletedInDb && Storage.isDeletedInDb(db, 'eventRegistrations', { id: 'pub-evloc-' + (er.id || code), code: code })) return;
        var exists = db.eventRegistrations.find(function (x) {
          return x.code === code || (er.id && x.id === 'pub-evloc-' + er.id);
        });
        if (!exists) {
          var erSlug = String(er.event_slug || '').toLowerCase();
          var matchedEv = db.events.find(function (ev) {
            return (er.event_id && ev.id === er.event_id) ||
              (erSlug && String(ev.slug || '').toLowerCase() === erSlug) ||
              (er.event_title && ev.title && ev.title.toLowerCase().indexOf(String(er.event_title).toLowerCase().slice(0, 18)) !== -1);
          }) || db.events[0];
          var matchedUsr = db.users.find(function (u) {
            return er.email && u.email && u.email.toLowerCase() === String(er.email).toLowerCase();
          });
          db.eventRegistrations.unshift({
            id: 'pub-evloc-' + (er.id || code),
            code: code,
            userId: er.userId || (matchedUsr ? matchedUsr.id : null),
            fullName: er.full_name || er.fullName || '',
            email: er.email || '',
            phone: er.phone || '',
            unit: er.organization || er.unit || '',
            eventId: matchedEv ? matchedEv.id : (er.event_id || 'evt-001'),
            eventSlug: erSlug || (matchedEv ? matchedEv.slug : ''),
            eventTitle: er.event_title || (matchedEv ? matchedEv.title : 'Sự kiện CASIC'),
            registeredAt: er.created_at || er.createdAt || new Date().toISOString(),
            status: 'pending',
            attendance: 'not_checked_in',
            fromPublicWebsite: true,
            updatedAt: new Date().toISOString()
          });
          changed = true;
        }
      });
    }

    // 5. Pull public contact form submissions (casic_public_contacts_v1)
    var pubContacts = safeParse(safeGet(PUB_KEYS.publicContacts), []);
    if (Array.isArray(pubContacts)) {
      db.contacts = Array.isArray(db.contacts) ? db.contacts : [];
      pubContacts.forEach(function (pc) {
        if (!pc || (!pc.code && !pc.id)) return;
        if (Storage && Storage.isDeletedInDb && Storage.isDeletedInDb(db, 'contacts', pc)) return;
        var exists = db.contacts.find(function (x) {
          return (pc.code && x.code === pc.code) || (pc.id && x.id === pc.id);
        });
        if (!exists) {
          db.contacts.unshift({
            id: pc.id || genId('ct-pub'),
            code: pc.code || ('LH-2026-' + String(db.contacts.length + 1).padStart(3, '0')),
            fullName: pc.fullName || '',
            email: pc.email || '',
            phone: pc.phone || '',
            organization: pc.organization || '',
            topic: pc.topic || 'Liên hệ chung',
            title: pc.title || (pc.topic ? (pc.topic + ' — ' + pc.fullName) : ('Liên hệ từ ' + pc.fullName)),
            content: pc.content || pc.message || '',
            sentAt: pc.sentAt || pc.submittedAt || new Date().toISOString(),
            status: pc.status || 'new',
            history: Array.isArray(pc.history) ? pc.history : [{ at: pc.sentAt || new Date().toISOString(), text: 'Khách gửi liên hệ trực tuyến từ trang contact.html.' }],
            fromPublicWebsite: true
          });
          changed = true;
        }
      });
    }

    // 6. Ensure HR collections (departments, positions, staffWorkHistory) derived strictly from real db.staff
    if (ensureHrCollectionsInDb(db)) changed = true;

    if (changed) saveDb(db, { collection: '*', action: 'sync-from-public', source: 'public-sync' });
    return db;
  }

  /* --------------------------------------------------------------------------
     HR MANAGEMENT ENGINE (NHÂN SỰ, PHÒNG BAN, CHỨC VỤ, QUÁ TRÌNH CÔNG TÁC)
     -------------------------------------------------------------------------- */
  function ensureHrCollectionsInDb(db) {
    if (!db || typeof db !== 'object') return false;
    var changed = false;
    if (!Array.isArray(db.staff)) { db.staff = []; changed = true; }
    if (!Array.isArray(db.departments)) { db.departments = []; changed = true; }
    if (!Array.isArray(db.positions)) { db.positions = []; changed = true; }
    if (!Array.isArray(db.staffWorkHistory)) { db.staffWorkHistory = []; changed = true; }

    var standardDepartments = [
      { code: 'PB-01', name: 'Ban giám đốc' },
      { code: 'PB-02', name: 'Phòng Thông Tin' },
      { code: 'PB-03', name: 'Phòng Dịch Vụ' },
      { code: 'PB-04', name: 'Phòng Khởi Nghiệp - Đổi Mới Sáng Tạo' }
    ];
    standardDepartments.forEach(function (dept, idx) {
      var exists = db.departments.some(function (d) { return d && d.name === dept.name; });
      if (!exists) {
        db.departments.push({
          id: 'dept-standard-' + (idx + 1),
          code: dept.code,
          name: dept.name,
          headName: '',
          description: '',
          status: 'active',
          createdAt: new Date().toISOString()
        });
        changed = true;
      }
    });

    var existingDeptByName = {};
    db.departments.forEach(function (d) {
      if (d && d.name) existingDeptByName[String(d.name).trim().toLowerCase()] = d;
    });
    var existingPosByName = {};
    db.positions.forEach(function (p) {
      if (p && p.name) existingPosByName[String(p.name).trim().toLowerCase()] = p;
    });

    db.staff.forEach(function (s, idx) {
      if (!s) return;
      if (!s.staffCode) {
        var num = String(s.stt || (idx + 1)).replace(/\D/g, '') || String(idx + 1);
        s.staffCode = 'CASIC-NS-' + num.padStart(3, '0');
        changed = true;
      }
      if (!s.status || s.status === 'active') s.status = 'active';
      if (!Array.isArray(s.documents)) { s.documents = []; changed = true; }
      if (s.linkedAccount === undefined) { s.linkedAccount = null; changed = true; }

      var deptName = String(s.category || '').trim();
      if (deptName && !existingDeptByName[deptName.toLowerCase()]) {
        var dCode = 'PB-' + String(db.departments.length + 1).padStart(2, '0');
        var newDept = {
          id: 'dept-' + (db.departments.length + 1),
          code: dCode,
          name: deptName,
          headName: '',
          description: '',
          status: 'active',
          createdAt: new Date().toISOString()
        };
        db.departments.push(newDept);
        existingDeptByName[deptName.toLowerCase()] = newDept;
        changed = true;
      }
      var posName = String(s.role || '').trim();
      if (posName && !existingPosByName[posName.toLowerCase()]) {
        var newPos = {
          id: 'pos-' + (db.positions.length + 1),
          name: posName,
          description: '',
          status: 'active',
          createdAt: new Date().toISOString()
        };
        db.positions.push(newPos);
        existingPosByName[posName.toLowerCase()] = newPos;
        changed = true;
      }
    });

    return changed;
  }

  function getActorName() {
    var sess = global.CASIC_ADMIN_AUTH && global.CASIC_ADMIN_AUTH.getSession ? global.CASIC_ADMIN_AUTH.getSession() : null;
    return (sess && sess.fullName) || 'CASIC Administrator';
  }

  function saveStaffMember(id, payload) {
    var db = loadDb();
    ensureHrCollectionsInDb(db);
    var nowIso = new Date().toISOString();
    var codeClean = String(payload.staffCode || '').trim().toUpperCase();
    if (!codeClean) {
      codeClean = 'CASIC-NS-' + String(db.staff.length + 1).padStart(3, '0');
    }

    var dupCode = db.staff.some(function (x) {
      return x && x.id !== id && String(x.staffCode || '').trim().toUpperCase() === codeClean;
    });
    if (dupCode) {
      return { ok: false, message: 'Mã nhân sự "' + codeClean + '" đã tồn tại trong hệ thống.' };
    }

    var actor = getActorName();
    var idx = id ? db.staff.findIndex(function (x) { return x && x.id === id; }) : -1;

    if (idx !== -1) {
      var prev = db.staff[idx];
      var next = Object.assign({}, prev, payload, {
        id: prev.id,
        staffCode: codeClean,
        updatedAt: nowIso
      });
      db.staff[idx] = next;

      if (prev.category !== next.category) {
        db.staffWorkHistory.unshift({
          id: 'wh-' + Date.now().toString(36) + '-d',
          staffId: next.id,
          staffCode: next.staffCode,
          staffName: next.name,
          eventType: 'Điều chuyển phòng ban',
          beforeInfo: prev.category || '—',
          afterInfo: next.category || '—',
          effectiveDate: nowIso.slice(0, 10),
          updatedBy: actor,
          note: 'Cập nhật từ hồ sơ nhân sự',
          createdAt: nowIso
        });
      }
      if (prev.role !== next.role) {
        db.staffWorkHistory.unshift({
          id: 'wh-' + Date.now().toString(36) + '-r',
          staffId: next.id,
          staffCode: next.staffCode,
          staffName: next.name,
          eventType: 'Thay đổi chức vụ',
          beforeInfo: prev.role || '—',
          afterInfo: next.role || '—',
          effectiveDate: nowIso.slice(0, 10),
          updatedBy: actor,
          note: 'Cập nhật từ hồ sơ nhân sự',
          createdAt: nowIso
        });
      }
      if (prev.status !== next.status) {
        var stEvt = next.status === 'resigned' ? 'Nghỉ việc' : (next.status === 'on_leave' ? 'Tạm nghỉ' : 'Quay lại làm việc');
        db.staffWorkHistory.unshift({
          id: 'wh-' + Date.now().toString(36) + '-s',
          staffId: next.id,
          staffCode: next.staffCode,
          staffName: next.name,
          eventType: stEvt,
          beforeInfo: prev.status === 'on_leave' ? 'Tạm nghỉ' : (prev.status === 'resigned' ? 'Đã nghỉ việc' : 'Đang công tác'),
          afterInfo: next.status === 'on_leave' ? 'Tạm nghỉ' : (next.status === 'resigned' ? 'Đã nghỉ việc' : 'Đang công tác'),
          effectiveDate: nowIso.slice(0, 10),
          updatedBy: actor,
          note: 'Cập nhật trạng thái làm việc',
          createdAt: nowIso
        });
      }

      addLogInternal(db, 'Cập nhật', 'Quản lý nhân sự', next.staffCode, 'Cập nhật hồ sơ nhân sự ' + next.name);
      saveDb(db, { collection: 'staff', action: 'update', id: next.id, record: next });
      return { ok: true, item: next };
    }

    var newId = 'stf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5);
    var created = Object.assign({
      id: newId,
      staffCode: codeClean,
      name: '',
      dob: '',
      gender: '',
      phone: '',
      email: '',
      address: '',
      contactAddress: '',
      category: '',
      role: '',
      workLocation: '',
      joinDate: nowIso.slice(0, 10),
      contractType: '',
      managerId: '',
      status: 'active',
      degree: '',
      major: '',
      tag: '',
      bio: '',
      internalNote: '',
      exp: '',
      strength: '',
      img: 'image/staff/Doi_Ngu_1.jpg',
      documents: [],
      linkedAccount: null,
      createdAt: nowIso,
      updatedAt: nowIso
    }, payload, { id: newId, staffCode: codeClean });

    db.staff.unshift(created);
    db.staffWorkHistory.unshift({
      id: 'wh-' + Date.now().toString(36) + '-init',
      staffId: created.id,
      staffCode: created.staffCode,
      staffName: created.name,
      eventType: 'Tiếp nhận nhân sự',
      beforeInfo: 'Chưa có',
      afterInfo: (created.role || 'Nhân sự') + (created.category ? (' • ' + created.category) : ''),
      effectiveDate: created.joinDate || nowIso.slice(0, 10),
      updatedBy: actor,
      note: 'Tiếp nhận hồ sơ nhân sự mới vào hệ thống CASIC',
      createdAt: nowIso
    });
    addLogInternal(db, 'Tạo mới', 'Quản lý nhân sự', created.staffCode, 'Thêm hồ sơ nhân sự ' + created.name);
    saveDb(db, { collection: 'staff', action: 'create', id: created.id, record: created });
    return { ok: true, item: created };
  }

  function addStaffWorkEvent(payload) {
    var db = loadDb();
    ensureHrCollectionsInDb(db);
    var stf = db.staff.find(function (x) { return x && x.id === payload.staffId; });
    if (!stf) return { ok: false, message: 'Không tìm thấy nhân sự tương ứng.' };
    var nowIso = new Date().toISOString();
    var rec = {
      id: 'wh-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
      staffId: stf.id,
      staffCode: stf.staffCode,
      staffName: stf.name,
      eventType: String(payload.eventType || 'Bổ nhiệm').trim(),
      beforeInfo: String(payload.beforeInfo || '').trim() || '—',
      afterInfo: String(payload.afterInfo || '').trim() || '—',
      effectiveDate: String(payload.effectiveDate || nowIso.slice(0, 10)).trim(),
      updatedBy: getActorName(),
      note: String(payload.note || '').trim(),
      createdAt: nowIso
    };
    db.staffWorkHistory.unshift(rec);

    if (payload.applyToProfile) {
      if (rec.eventType === 'Tạm nghỉ') stf.status = 'on_leave';
      else if (rec.eventType === 'Quay lại làm việc') stf.status = 'active';
      else if (rec.eventType === 'Nghỉ việc') { stf.status = 'resigned'; stf.resignDate = rec.effectiveDate; }
      else if (rec.eventType === 'Điều chuyển phòng ban' && payload.newDepartment) stf.category = payload.newDepartment;
      else if ((rec.eventType === 'Thay đổi chức vụ' || rec.eventType === 'Bổ nhiệm') && payload.newPosition) stf.role = payload.newPosition;
      stf.updatedAt = nowIso;
    }

    addLogInternal(db, 'Quá trình công tác', 'Quản lý nhân sự', stf.staffCode, rec.eventType + ': ' + stf.name);
    saveDb(db, { collection: 'staffWorkHistory', action: 'create', id: rec.id, record: rec });
    return { ok: true, item: rec };
  }

  function saveDepartment(id, payload) {
    var db = loadDb();
    ensureHrCollectionsInDb(db);
    var name = String(payload.name || '').trim();
    var code = String(payload.code || '').trim().toUpperCase();
    if (!name || !code) return { ok: false, message: 'Vui lòng nhập đầy đủ Mã phòng ban và Tên phòng ban.' };
    var dup = db.departments.some(function (d) {
      return d && d.id !== id && (String(d.code || '').toUpperCase() === code || String(d.name || '').toLowerCase() === name.toLowerCase());
    });
    if (dup) return { ok: false, message: 'Mã hoặc tên phòng ban đã tồn tại.' };

    var nowIso = new Date().toISOString();
    var idx = id ? db.departments.findIndex(function (d) { return d && d.id === id; }) : -1;
    if (idx !== -1) {
      var prevName = db.departments[idx].name;
      db.departments[idx] = Object.assign({}, db.departments[idx], {
        code: code,
        name: name,
        headName: String(payload.headName || '').trim(),
        description: String(payload.description || '').trim(),
        status: payload.status || 'active',
        updatedAt: nowIso
      });
      if (prevName && prevName !== name) {
        db.staff.forEach(function (s) {
          if (s && s.category === prevName) s.category = name;
        });
      }
      addLogInternal(db, 'Cập nhật', 'Phòng ban', code, 'Cập nhật phòng ban ' + name);
      saveDb(db, { collection: 'departments', action: 'update', id: id });
      return { ok: true, item: db.departments[idx] };
    }
    var created = {
      id: 'dept-' + Date.now().toString(36),
      code: code,
      name: name,
      headName: String(payload.headName || '').trim(),
      description: String(payload.description || '').trim(),
      status: payload.status || 'active',
      createdAt: nowIso
    };
    db.departments.push(created);
    addLogInternal(db, 'Tạo mới', 'Phòng ban', code, 'Thêm phòng ban ' + name);
    saveDb(db, { collection: 'departments', action: 'create', id: created.id, record: created });
    return { ok: true, item: created };
  }

  function savePosition(id, payload) {
    var db = loadDb();
    ensureHrCollectionsInDb(db);
    var name = String(payload.name || '').trim();
    if (!name) return { ok: false, message: 'Vui lòng nhập Tên chức vụ.' };
    var dup = db.positions.some(function (p) {
      return p && p.id !== id && String(p.name || '').toLowerCase() === name.toLowerCase();
    });
    if (dup) return { ok: false, message: 'Tên chức vụ đã tồn tại.' };

    var nowIso = new Date().toISOString();
    var idx = id ? db.positions.findIndex(function (p) { return p && p.id === id; }) : -1;
    if (idx !== -1) {
      var prevName = db.positions[idx].name;
      db.positions[idx] = Object.assign({}, db.positions[idx], {
        name: name,
        description: String(payload.description || '').trim(),
        status: payload.status || 'active',
        updatedAt: nowIso
      });
      if (prevName && prevName !== name) {
        db.staff.forEach(function (s) {
          if (s && s.role === prevName) s.role = name;
        });
      }
      addLogInternal(db, 'Cập nhật', 'Chức vụ', name, 'Cập nhật chức vụ ' + name);
      saveDb(db, { collection: 'positions', action: 'update', id: id });
      return { ok: true, item: db.positions[idx] };
    }
    var created = {
      id: 'pos-' + Date.now().toString(36),
      name: name,
      description: String(payload.description || '').trim(),
      status: payload.status || 'active',
      createdAt: nowIso
    };
    db.positions.push(created);
    addLogInternal(db, 'Tạo mới', 'Chức vụ', name, 'Thêm chức vụ ' + name);
    saveDb(db, { collection: 'positions', action: 'create', id: created.id, record: created });
    return { ok: true, item: created };
  }

  function linkStaffAccount(staffId, linkPayload) {
    var db = loadDb();
    ensureHrCollectionsInDb(db);
    var idx = db.staff.findIndex(function (s) { return s && s.id === staffId; });
    if (idx === -1) return { ok: false, message: 'Không tìm thấy hồ sơ nhân sự.' };

    var accId = String(linkPayload.accountId || '').trim();
    var accEmail = String(linkPayload.accountEmail || '').trim().toLowerCase();
    var accessRole = String(linkPayload.accessRole || 'Chuyên viên nghiệp vụ').trim();
    if (!accId || !accEmail) return { ok: false, message: 'Vui lòng chọn tài khoản hợp lệ để liên kết.' };
    if (accessRole.toLowerCase().indexOf('super admin') !== -1) {
      return { ok: false, message: 'Không được phép tự cấp quyền Super Admin thông qua chức năng liên kết tài khoản.' };
    }

    var alreadyLinked = db.staff.find(function (s) {
      return s && s.id !== staffId && s.linkedAccount && (
        String(s.linkedAccount.accountId) === accId ||
        String(s.linkedAccount.accountEmail || '').toLowerCase() === accEmail
      );
    });
    if (alreadyLinked) {
      return {
        ok: false,
        message: 'Tài khoản "' + accEmail + '" đã được liên kết với nhân sự ' + alreadyLinked.name + ' (' + alreadyLinked.staffCode + ').'
      };
    }

    var nowIso = new Date().toISOString();
    db.staff[idx].linkedAccount = {
      accountType: linkPayload.accountType === 'admin' ? 'admin' : 'website',
      accountId: accId,
      accountEmail: accEmail,
      accountName: String(linkPayload.accountName || accEmail).trim(),
      accessRole: accessRole,
      linkedAt: nowIso,
      linkedBy: getActorName()
    };
    db.staff[idx].updatedAt = nowIso;
    addLogInternal(db, 'Liên kết tài khoản', 'Quản lý nhân sự', db.staff[idx].staffCode, 'Liên kết ' + db.staff[idx].name + ' với ' + accEmail + ' (' + accessRole + ')');
    saveDb(db, { collection: 'staff', action: 'update', id: staffId, record: db.staff[idx] });
    return { ok: true, item: db.staff[idx] };
  }

  function unlinkStaffAccount(staffId) {
    var db = loadDb();
    ensureHrCollectionsInDb(db);
    var idx = db.staff.findIndex(function (s) { return s && s.id === staffId; });
    if (idx === -1) return { ok: false, message: 'Không tìm thấy hồ sơ nhân sự.' };
    var prevEmail = db.staff[idx].linkedAccount ? db.staff[idx].linkedAccount.accountEmail : '';
    db.staff[idx].linkedAccount = null;
    db.staff[idx].updatedAt = new Date().toISOString();
    addLogInternal(db, 'Hủy liên kết', 'Quản lý nhân sự', db.staff[idx].staffCode, 'Hủy liên kết tài khoản ' + prevEmail + ' khỏi ' + db.staff[idx].name);
    saveDb(db, { collection: 'staff', action: 'update', id: staffId, record: db.staff[idx] });
    return { ok: true, item: db.staff[idx] };
  }

  function addStaffDocument(staffId, doc) {
    var db = loadDb();
    ensureHrCollectionsInDb(db);
    var idx = db.staff.findIndex(function (s) { return s && s.id === staffId; });
    if (idx === -1) return { ok: false, message: 'Không tìm thấy hồ sơ nhân sự.' };
    if (!Array.isArray(db.staff[idx].documents)) db.staff[idx].documents = [];
    var rec = {
      id: 'doc-' + Date.now().toString(36),
      name: String(doc.name || '').trim(),
      docType: String(doc.docType || 'Hồ sơ nhân sự').trim(),
      sizeBytes: Number(doc.sizeBytes) || 0,
      uploadedAt: new Date().toISOString()
    };
    db.staff[idx].documents.unshift(rec);
    saveDb(db, { collection: 'staff', action: 'update', id: staffId, record: db.staff[idx] });
    return { ok: true, item: rec };
  }

  function removeStaffDocument(staffId, docId) {
    var db = loadDb();
    ensureHrCollectionsInDb(db);
    var idx = db.staff.findIndex(function (s) { return s && s.id === staffId; });
    if (idx === -1) return { ok: false, message: 'Không tìm thấy hồ sơ nhân sự.' };
    db.staff[idx].documents = (db.staff[idx].documents || []).filter(function (d) { return d && d.id !== docId; });
    saveDb(db, { collection: 'staff', action: 'update', id: staffId, record: db.staff[idx] });
    return { ok: true };
  }

  /* --------------------------------------------------------------------------
     PUSH ADMIN DECISIONS BACK TO PUBLIC CASIC LOCALSTORAGE STORES
     So lich-cua-toi.html, ho-so.html & tai-khoan.html immediately reflect changes!
     -------------------------------------------------------------------------- */
  function syncBookingStatusToPublic(booking, newStatus, extraUpdate) {
    if (!booking || !booking.code) return;
    var codeUpper = String(booking.code).toUpperCase();

    // 1. casic_bookings
    var pubBookings = safeParse(safeGet(PUB_KEYS.bookings), null);
    if (Array.isArray(pubBookings)) {
      var modified = false;
      pubBookings = pubBookings.map(function (b) {
        if (b && ((booking.publicBookingId && b.id === booking.publicBookingId) || String(b.code || '').toUpperCase() === codeUpper)) {
          modified = true;
          return Object.assign({}, b, { status: newStatus }, extraUpdate || {});
        }
        return b;
      });
      if (modified) safeSet(PUB_KEYS.bookings, JSON.stringify(pubBookings));
    }

    // 2. casic_booking_receipts_v1
    var pubReceipts = safeParse(safeGet(PUB_KEYS.receipts), null);
    if (Array.isArray(pubReceipts)) {
      var rMod = false;
      var labelMap = { pending: 'Đang chờ xác nhận', confirmed: 'Đã xác nhận', rejected: 'Đã từ chối', canceled: 'Đã hủy', completed: 'Đã hoàn thành' };
      pubReceipts = pubReceipts.map(function (r) {
        if (r && String(r.code || '').toUpperCase() === codeUpper) {
          rMod = true;
          return Object.assign({}, r, { status: newStatus, statusLabel: labelMap[newStatus] || newStatus });
        }
        return r;
      });
      if (rMod) safeSet(PUB_KEYS.receipts, JSON.stringify(pubReceipts));
    }

    // 3. casic_room_schedule_v1 (lock or free room slot!)
    if (booking.roomId) {
      var sched = safeParse(safeGet(PUB_KEYS.roomSchedule), null);
      if (sched && Array.isArray(sched.reservations)) {
        var sFound = false;
        sched.reservations = sched.reservations.map(function (r) {
          if (r && String(r.code || '').toUpperCase() === codeUpper) {
            sFound = true;
            var patch = { status: newStatus === 'completed' ? 'confirmed' : newStatus };
            if (extraUpdate && extraUpdate.date) patch.date = extraUpdate.date;
            if (extraUpdate && extraUpdate.startTime) patch.startTime = extraUpdate.startTime;
            if (extraUpdate && extraUpdate.endTime) patch.endTime = extraUpdate.endTime;
            return Object.assign({}, r, patch);
          }
          return r;
        });
        if (!sFound && (newStatus === 'confirmed' || newStatus === 'pending')) {
          sched.reservations.push({
            id: genId('res'),
            code: booking.code,
            roomId: booking.roomId,
            facilityId: booking.facilityId || '',
            date: (extraUpdate && extraUpdate.date) || booking.date,
            startTime: (extraUpdate && extraUpdate.startTime) || booking.startTime,
            endTime: (extraUpdate && extraUpdate.endTime) || booking.endTime,
            status: newStatus,
            title: booking.purpose || 'Đặt phòng CASIC',
            customerName: booking.customerName || '',
            userId: booking.userId || null,
            createdAt: new Date().toISOString()
          });
        }
        safeSet(PUB_KEYS.roomSchedule, JSON.stringify(sched));
      }
    }

    // 4. Push real activity into public user activity log if userId present
    if (booking.userId) {
      var acts = safeParse(safeGet(PUB_KEYS.activities), []);
      if (Array.isArray(acts)) {
        acts.unshift({
          id: genId('act'),
          userId: String(booking.userId),
          type: 'ADMIN_UPDATE',
          category: 'booking',
          title: 'CASIC cập nhật trạng thái lịch ' + booking.code,
          detail: 'Trạng thái mới: ' + newStatus + (extraUpdate && extraUpdate.adminNote ? ' • ' + extraUpdate.adminNote : ''),
          status: newStatus === 'confirmed' ? 'Đã xác nhận' : (newStatus === 'rejected' ? 'Đã từ chối' : newStatus),
          statusTone: newStatus === 'confirmed' ? 'success' : (newStatus === 'rejected' ? 'canceled' : 'pending'),
          createdAt: new Date().toISOString()
        });
        safeSet(PUB_KEYS.activities, JSON.stringify(acts.slice(0, 300)));
      }
    }
  }

  function syncRescheduleDecisionToPublic(req, nextStatus, reviewNote) {
    var nowIso = new Date().toISOString();
    var statusLabel = nextStatus === 'APPROVED_CHANGE' ? 'Đã chấp nhận đổi lịch' : 'Từ chối đổi lịch';

    // 1. casic_booking_change_requests_v1
    var pubChanges = safeParse(safeGet(PUB_KEYS.changeRequests), null);
    if (Array.isArray(pubChanges)) {
      var cMod = false;
      pubChanges = pubChanges.map(function (c) {
        if (c && (c.id === req.publicChangeId || c.id === req.id || (req.bookingCode && c.bookingCode === req.bookingCode && c.status === 'PENDING_CHANGE'))) {
          cMod = true;
          return Object.assign({}, c, {
            status: nextStatus,
            statusLabel: statusLabel,
            reviewedAt: nowIso,
            reviewedBy: getActorName(),
            reviewNote: reviewNote || ''
          });
        }
        return c;
      });
      if (cMod) safeSet(PUB_KEYS.changeRequests, JSON.stringify(pubChanges));
    }

    // 2. casic_bookings
    var pubBookings = safeParse(safeGet(PUB_KEYS.bookings), null);
    if (Array.isArray(pubBookings)) {
      var bMod = false;
      pubBookings = pubBookings.map(function (b) {
        if (!b) return b;
        var match = (req.publicBookingId && b.id === req.publicBookingId) ||
          (req.bookingCode && String(b.code || '').toUpperCase() === String(req.bookingCode).toUpperCase());
        if (!match) return b;
        bMod = true;
        var updatedCr = Object.assign({}, b.changeRequest || {}, {
          status: nextStatus,
          statusLabel: statusLabel,
          reviewedAt: nowIso,
          reviewedBy: getActorName(),
          reviewNote: reviewNote || ''
        });
        var patch = {
          changeStatus: nextStatus,
          changeRequest: updatedCr
        };
        if (nextStatus === 'APPROVED_CHANGE') {
          patch.date = req.proposedDate;
          patch.dateDisplay = formatDateVN(req.proposedDate);
          patch.slot = req.proposedStartTime;
          patch.startTime = req.proposedStartTime;
          patch.endTime = req.proposedEndTime;
          patch.timeRange = req.proposedStartTime + ' – ' + req.proposedEndTime;
          patch.status = 'confirmed';
        }
        return Object.assign({}, b, patch);
      });
      if (bMod) safeSet(PUB_KEYS.bookings, JSON.stringify(pubBookings));
    }

    // 3. Move room schedule slot if approved
    if (nextStatus === 'APPROVED_CHANGE' && req.bookingCode) {
      var sched = safeParse(safeGet(PUB_KEYS.roomSchedule), null);
      if (sched && Array.isArray(sched.reservations)) {
        var sMod = false;
        sched.reservations = sched.reservations.map(function (r) {
          if (r && String(r.code || '').toUpperCase() === String(req.bookingCode).toUpperCase()) {
            sMod = true;
            return Object.assign({}, r, {
              date: req.proposedDate,
              startTime: req.proposedStartTime,
              endTime: req.proposedEndTime,
              status: 'confirmed'
            });
          }
          return r;
        });
        if (sMod) safeSet(PUB_KEYS.roomSchedule, JSON.stringify(sched));
      }
    }
  }

  function syncUserToPublic(user, action, initialPassword) {
    if (!user) return;
    var act = action || 'update';
    var pubAccounts = safeParse(safeGet(PUB_KEYS.accounts), null);
    if (!Array.isArray(pubAccounts)) {
      pubAccounts = [
        {
          id: 'usr-casic-001',
          username: 'nguyenvana',
          email: 'nguyenvana@gmail.com',
          password: 'Casic@123',
          role: 'user',
          fullName: 'Nguyễn Văn A',
          phone: '0912345678',
          dob: '1994-05-18',
          gender: 'Nam',
          address: 'P. Ninh Kiều, TP. Cần Thơ',
          avatar: '',
          status: 'ACTIVE',
          created_at: '2026-01-15T08:30:00+07:00',
          last_login_at: '',
          isDemoSeed: true
        }
      ];
    }

    var nowIso = new Date().toISOString();
    var userEmailLower = String(user.email || '').trim().toLowerCase();
    var userNameLower = String(user.username || '').trim().toLowerCase();
    var normPhone = function (p) {
      var d = String(p || '').replace(/[\s.\-()]/g, '').trim();
      if (d.indexOf('+84') === 0) d = '0' + d.slice(3);
      else if (d.indexOf('84') === 0 && d.length >= 10) d = '0' + d.slice(2);
      return d;
    };
    var userPhoneCanon = normPhone(user.phone);

    if (act === 'delete') {
      pubAccounts = pubAccounts.filter(function (acc) {
        if (!acc) return false;
        if (acc.id === user.id) return false;
        if (userEmailLower && String(acc.email || '').trim().toLowerCase() === userEmailLower) return false;
        if (userNameLower && String(acc.username || '').trim().toLowerCase() === userNameLower) return false;
        if (userPhoneCanon && normPhone(acc.phone) === userPhoneCanon) return false;
        return true;
      });
      safeSet(PUB_KEYS.accounts, JSON.stringify(pubAccounts));

      // Clear active public session (both localStorage & sessionStorage) if this deleted user was logged in
      var matchSession = function (sess) {
        if (!sess) return false;
        return (
          String(sess.id || '') === String(user.id || '') ||
          (userNameLower && String(sess.username || '').trim().toLowerCase() === userNameLower) ||
          (userEmailLower && String(sess.email || '').trim().toLowerCase() === userEmailLower) ||
          (userPhoneCanon && normPhone(sess.phone) === userPhoneCanon)
        );
      };
      var curSessDel = safeParse(safeGet(PUB_KEYS.session), null);
      if (matchSession(curSessDel)) {
        try { global.localStorage.removeItem(PUB_KEYS.session); } catch (_) {}
      }
      try {
        var tabSessDel = safeParse(global.sessionStorage.getItem(PUB_KEYS.session), null);
        if (matchSession(tabSessDel)) global.sessionStorage.removeItem(PUB_KEYS.session);
      } catch (_) {}
      try {
        if (String(global.localStorage.getItem('casic_user_id') || '') === String(user.id || '')) {
          global.localStorage.removeItem('casic_user_id');
        }
      } catch (_) {}

      // Remove user's personal activity log entries
      var pubActs = safeParse(safeGet(PUB_KEYS.activities), null);
      if (Array.isArray(pubActs)) {
        pubActs = pubActs.filter(function (a) { return a && String(a.userId || '') !== String(user.id || ''); });
        safeSet(PUB_KEYS.activities, JSON.stringify(pubActs));
      }
      return;
    }

    var idx = pubAccounts.findIndex(function (acc) {
      return acc && (
        acc.id === user.id ||
        (userEmailLower && String(acc.email || '').trim().toLowerCase() === userEmailLower) ||
        (userNameLower && String(acc.username || '').trim().toLowerCase() === userNameLower)
      );
    });

    if (idx !== -1) {
      pubAccounts[idx] = Object.assign({}, pubAccounts[idx], {
        id: pubAccounts[idx].id || user.id,
        fullName: user.fullName || pubAccounts[idx].fullName,
        username: user.username || pubAccounts[idx].username,
        email: user.email || pubAccounts[idx].email,
        phone: user.phone !== undefined ? user.phone : pubAccounts[idx].phone,
        address: user.unit !== undefined ? user.unit : pubAccounts[idx].address,
        status: String(user.status || 'ACTIVE').toUpperCase(),
        updated_at: user.updatedAt || nowIso
      });
    } else {
      pubAccounts.push({
        id: user.id,
        username: user.username || ('user_' + String(user.id).slice(-5)),
        email: user.email || '',
        password: initialPassword || 'Casic@123',
        role: 'user',
        fullName: user.fullName || user.username || 'Người dùng CASIC',
        phone: user.phone || '',
        dob: '',
        gender: '',
        address: user.unit || '',
        avatar: '',
        status: String(user.status || 'ACTIVE').toUpperCase(),
        created_at: user.createdAt || nowIso,
        updated_at: user.updatedAt || nowIso,
        last_login_at: '',
        createdFromAdmin: true
      });
    }
    safeSet(PUB_KEYS.accounts, JSON.stringify(pubAccounts));

    // Synchronize active public session if this user is currently signed in
    var curSess = safeParse(safeGet(PUB_KEYS.session), null);
    if (curSess && (curSess.id === user.id || (userNameLower && String(curSess.username || '').toLowerCase() === userNameLower))) {
      if (String(user.status || 'ACTIVE').toUpperCase() !== 'ACTIVE') {
        try { global.localStorage.removeItem(PUB_KEYS.session); } catch (_) {}
      } else {
        curSess.fullName = user.fullName || curSess.fullName;
        curSess.email = user.email || curSess.email;
        curSess.phone = user.phone !== undefined ? user.phone : curSess.phone;
        safeSet(PUB_KEYS.session, JSON.stringify(curSess));
      }
    }
  }

  function syncRoomBookingToPublic(booking, action, db) {
    if (!booking || !booking.code) return;
    var act = action || 'update';
    var codeUpper = String(booking.code).toUpperCase();
    var roomName = db ? getRoomName(db, booking.roomId) : (booking.roomName || booking.roomId || '');
    var facName = db ? getFacilityName(db, booking.facilityId) : (booking.facilityName || booking.facilityId || '');
    var statusLabelMap = { pending: 'Đang chờ xác nhận', confirmed: 'Đã xác nhận', rejected: 'Đã từ chối', canceled: 'Đã hủy', completed: 'Đã hoàn thành', archived: 'Đã lưu trữ' };

    // 1. casic_bookings
    var pubBookings = safeParse(safeGet(PUB_KEYS.bookings), []);
    if (!Array.isArray(pubBookings)) pubBookings = [];
    var bkMatchFn = function (b) {
      return b && ((booking.publicBookingId && b.id === booking.publicBookingId) || String(b.code || '').toUpperCase() === codeUpper);
    };

    if (act === 'delete') {
      pubBookings = pubBookings.filter(function (b) { return !bkMatchFn(b); });
      safeSet(PUB_KEYS.bookings, JSON.stringify(pubBookings));
      var evReceipts = safeParse(safeGet(PUB_KEYS.receipts), null);
      if (Array.isArray(evReceipts)) {
        evReceipts = evReceipts.filter(function (r) { return !r || String(r.code || '').toUpperCase() !== codeUpper; });
        safeSet(PUB_KEYS.receipts, JSON.stringify(evReceipts));
      }
    } else {
      var pubObj = {
        id: booking.publicBookingId || ('adm-sync-' + booking.id),
        code: booking.code,
        serviceType: 'room',
        userId: booking.userId || null,
        name: booking.customerName || 'Khách đặt phòng',
        phone: booking.phone || '',
        email: booking.email || '',
        unit: booking.unit || '',
        facilityId: booking.facilityId || '',
        facilityName: facName,
        roomId: booking.roomId || '',
        roomName: roomName,
        mode: 'direct',
        modeLabel: 'Trực tiếp tại CASIC',
        location: (roomName ? (roomName + ' • ') : '') + facName,
        topic: 'Đặt phòng: ' + (booking.purpose || roomName || 'Sử dụng không gian CASIC'),
        eventTitle: booking.purpose || '',
        purpose: booking.purpose || '',
        attendees: booking.attendees || 10,
        note: booking.note || '',
        extraNote: booking.note || '',
        date: booking.date,
        dateDisplay: formatDateVN(booking.date),
        slot: booking.startTime,
        startTime: booking.startTime,
        endTime: booking.endTime,
        timeRange: booking.startTime + ' – ' + booking.endTime,
        status: booking.status || 'pending',
        adminNote: booking.adminNote || '',
        createdAt: booking.createdAt || new Date().toISOString(),
        updatedAt: booking.updatedAt || new Date().toISOString(),
        syncedFromAdmin: true
      };
      var bIdx = pubBookings.findIndex(bkMatchFn);
      if (bIdx !== -1) {
        pubBookings[bIdx] = Object.assign({}, pubBookings[bIdx], pubObj);
      } else {
        pubBookings.unshift(pubObj);
      }
      safeSet(PUB_KEYS.bookings, JSON.stringify(pubBookings));
    }

    // 2. casic_booking_receipts_v1
    var pubReceipts = safeParse(safeGet(PUB_KEYS.receipts), null);
    if (Array.isArray(pubReceipts)) {
      if (act === 'delete') {
        pubReceipts = pubReceipts.filter(function (r) { return !r || String(r.code || '').toUpperCase() !== codeUpper; });
      } else {
        pubReceipts = pubReceipts.map(function (r) {
          if (r && String(r.code || '').toUpperCase() === codeUpper) {
            return Object.assign({}, r, {
              status: booking.status,
              statusLabel: statusLabelMap[booking.status] || booking.status,
              schedule: Object.assign({}, r.schedule || {}, {
                date: booking.date,
                dateDisplay: formatDateVN(booking.date),
                startTime: booking.startTime,
                endTime: booking.endTime,
                timeRange: booking.startTime + ' – ' + booking.endTime
              })
            });
          }
          return r;
        });
      }
      safeSet(PUB_KEYS.receipts, JSON.stringify(pubReceipts));
    }

    // 3. casic_room_schedule_v1 (lock or free slot immediately on chi-tiet-phong.html!)
    if (booking.roomId) {
      var sched = safeParse(safeGet(PUB_KEYS.roomSchedule), null);
      if (!sched || !Array.isArray(sched.reservations)) {
        sched = { version: '1.0', reservations: [] };
      }
      if (act === 'delete') {
        sched.reservations = sched.reservations.filter(function (r) {
          return !r || String(r.code || '').toUpperCase() !== codeUpper;
        });
      } else {
        var rIdx = sched.reservations.findIndex(function (r) {
          return r && String(r.code || '').toUpperCase() === codeUpper;
        });
        var schedStatus = booking.status === 'completed' ? 'confirmed' : (booking.status === 'archived' ? 'canceled' : booking.status);
        var slotItem = {
          id: (rIdx !== -1 && sched.reservations[rIdx].id) || genId('res'),
          code: booking.code,
          roomId: booking.roomId,
          facilityId: booking.facilityId || '',
          date: booking.date,
          startTime: booking.startTime,
          endTime: booking.endTime,
          status: schedStatus,
          title: booking.purpose || 'Đặt phòng CASIC',
          customerName: booking.customerName || '',
          userId: booking.userId || null,
          createdAt: booking.createdAt || new Date().toISOString()
        };
        if (rIdx !== -1) {
          sched.reservations[rIdx] = Object.assign({}, sched.reservations[rIdx], slotItem);
        } else if (schedStatus === 'confirmed' || schedStatus === 'pending') {
          sched.reservations.push(slotItem);
        }
      }
      safeSet(PUB_KEYS.roomSchedule, JSON.stringify(sched));
    }

    // 4. Push activity into casic_user_activity_v1 if userId attached
    if (booking.userId && act !== 'delete') {
      var acts = safeParse(safeGet(PUB_KEYS.activities), []);
      if (Array.isArray(acts)) {
        acts.unshift({
          id: genId('act'),
          userId: String(booking.userId),
          type: 'BOOKING_ROOM',
          category: 'booking',
          title: (act === 'create' ? 'CASIC tạo lịch đặt phòng ' : 'CASIC cập nhật lịch đặt phòng ') + booking.code,
          detail: roomName + ' • ' + formatDateVN(booking.date) + ' (' + booking.startTime + ' – ' + booking.endTime + ') • ' + (statusLabelMap[booking.status] || booking.status) + (booking.adminNote ? ' • ' + booking.adminNote : ''),
          status: statusLabelMap[booking.status] || booking.status,
          statusTone: booking.status === 'confirmed' ? 'success' : (booking.status === 'rejected' || booking.status === 'canceled' ? 'canceled' : 'pending'),
          createdAt: new Date().toISOString()
        });
        safeSet(PUB_KEYS.activities, JSON.stringify(acts.slice(0, 300)));
      }
    }
  }

  function syncConsultingToPublic(rec, action, db) {
    if (!rec || !rec.code) return;
    var act = action || 'update';
    var codeUpper = String(rec.code).toUpperCase();
    var statusLabelMap = { pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', proposed: 'Đề xuất lịch khác', completed: 'Hoàn thành', rejected: 'Đã từ chối', canceled: 'Đã hủy', archived: 'Đã lưu trữ' };
    var resolvedUserId = rec.userId || null;
    if (!resolvedUserId && rec.email && db && Array.isArray(db.users)) {
      var matchedU = db.users.find(function (u) {
        return u && u.email && String(u.email).toLowerCase() === String(rec.email).toLowerCase();
      });
      if (matchedU) resolvedUserId = matchedU.id;
    }

    var pubBookings = safeParse(safeGet(PUB_KEYS.bookings), []);
    if (!Array.isArray(pubBookings)) pubBookings = [];
    var matchFn = function (b) {
      return b && ((rec.publicBookingId && b.id === rec.publicBookingId) || String(b.code || '').toUpperCase() === codeUpper);
    };

    if (act === 'delete') {
      pubBookings = pubBookings.filter(function (b) { return !matchFn(b); });
      safeSet(PUB_KEYS.bookings, JSON.stringify(pubBookings));
      var conReceipts = safeParse(safeGet(PUB_KEYS.receipts), null);
      if (Array.isArray(conReceipts)) {
        conReceipts = conReceipts.filter(function (r) { return !r || String(r.code || '').toUpperCase() !== codeUpper; });
        safeSet(PUB_KEYS.receipts, JSON.stringify(conReceipts));
      }
      return;
    }

    var slotStart = (String(rec.timeSlot || '').match(/\d{1,2}:\d{2}/) || ['08:00'])[0].padStart(5, '0');
    var pubStatus = rec.status === 'completed' ? 'done' : (rec.status === 'proposed' ? 'pending' : (rec.status || 'pending'));
    var pubObj = {
      id: rec.publicBookingId || ('adm-con-' + rec.id),
      code: rec.code,
      serviceType: 'consult',
      userId: resolvedUserId,
      name: rec.customerName || '',
      phone: rec.phone || '',
      email: rec.email || '',
      unit: rec.unit || '',
      facilityId: rec.facilityId || '',
      mode: String(rec.mode || '').toLowerCase().indexOf('trực tuyến') !== -1 ? 'online' : 'direct',
      modeLabel: rec.mode || 'Trực tiếp tại CASIC',
      topic: 'Tư vấn: ' + (rec.type || 'Tư vấn chuyên gia'),
      advisorName: rec.advisor || '',
      note: rec.content || '',
      adminNote: rec.result || '',
      date: rec.date,
      dateDisplay: formatDateVN(rec.date),
      slot: slotStart,
      timeRange: rec.timeSlot || '08:00 – 09:30',
      status: pubStatus,
      createdAt: rec.createdAt || new Date().toISOString(),
      updatedAt: rec.updatedAt || new Date().toISOString(),
      syncedFromAdmin: true
    };
    var idx = pubBookings.findIndex(matchFn);
    if (idx !== -1) pubBookings[idx] = Object.assign({}, pubBookings[idx], pubObj);
    else if (resolvedUserId) pubBookings.unshift(pubObj);
    safeSet(PUB_KEYS.bookings, JSON.stringify(pubBookings));

    if (resolvedUserId) {
      var acts = safeParse(safeGet(PUB_KEYS.activities), []);
      if (Array.isArray(acts)) {
        acts.unshift({
          id: genId('act'),
          userId: String(resolvedUserId),
          type: 'BOOKING_CONSULT',
          category: 'booking',
          title: 'CASIC cập nhật lịch tư vấn ' + rec.code,
          detail: (rec.type || 'Tư vấn') + ' • ' + formatDateVN(rec.date) + ' • ' + (statusLabelMap[rec.status] || rec.status) + (rec.result ? ' • ' + rec.result : ''),
          status: statusLabelMap[rec.status] || rec.status,
          statusTone: rec.status === 'confirmed' || rec.status === 'completed' ? 'success' : (rec.status === 'rejected' ? 'canceled' : 'pending'),
          createdAt: new Date().toISOString()
        });
        safeSet(PUB_KEYS.activities, JSON.stringify(acts.slice(0, 300)));
      }
    }
  }

  function syncEventRegToPublic(reg, action, db) {
    if (!reg || !reg.code) return;
    var act = action || 'update';
    var codeUpper = String(reg.code).toUpperCase();
    var ev = db && Array.isArray(db.events) ? db.events.find(function (e) { return e.id === reg.eventId; }) : null;

    // 1. casic_event_registrations_local
    var localRegs = safeParse(safeGet(PUB_KEYS.eventRegs), []);
    if (!Array.isArray(localRegs)) localRegs = [];
    var regMatchFn = function (r) {
      return r && String(r.ticket_code || r.registration_code || r.code || '').toUpperCase() === codeUpper;
    };
    if (act === 'delete') {
      localRegs = localRegs.filter(function (r) { return !regMatchFn(r); });
      safeSet(PUB_KEYS.eventRegs, JSON.stringify(localRegs));
    } else {
      var localObj = {
        id: reg.id,
        ticket_code: reg.code,
        registration_code: reg.code,
        code: reg.code,
        userId: reg.userId || null,
        event_id: reg.eventId || '',
        event_slug: reg.eventSlug || (ev ? ev.slug : ''),
        event_title: reg.eventTitle || (ev ? ev.title : 'Sự kiện CASIC'),
        full_name: reg.fullName || '',
        email: reg.email || '',
        phone: reg.phone || '',
        organization: reg.unit || '',
        status: reg.status || 'pending',
        attendance: reg.attendance || 'not_checked_in',
        created_at: reg.registeredAt || new Date().toISOString()
      };
      var rIdx = localRegs.findIndex(regMatchFn);
      if (rIdx !== -1) {
        var existingLocal = localRegs[rIdx] || {};
        localRegs[rIdx] = Object.assign({}, existingLocal, localObj, {
          userId: reg.userId || existingLocal.userId || null,
          event_time: existingLocal.event_time || (ev && (ev.time || ev.timeRange)) || '',
          event_location: existingLocal.event_location || (ev && ev.location) || 'TP. Cần Thơ'
        });
      } else {
        localRegs.unshift(localObj);
      }
      safeSet(PUB_KEYS.eventRegs, JSON.stringify(localRegs));
    }

    // 2. casic_bookings (if userId present so lich-cua-toi.html & ho-so.html stay synced)
    var pubBookings = safeParse(safeGet(PUB_KEYS.bookings), []);
    if (!Array.isArray(pubBookings)) pubBookings = [];
    var bkMatchFn = function (b) {
      return b && ((reg.publicBookingId && b.id === reg.publicBookingId) || String(b.code || '').toUpperCase() === codeUpper);
    };
    if (act === 'delete') {
      pubBookings = pubBookings.filter(function (b) { return !bkMatchFn(b); });
      safeSet(PUB_KEYS.bookings, JSON.stringify(pubBookings));
      var evReceipts = safeParse(safeGet(PUB_KEYS.receipts), null);
      if (Array.isArray(evReceipts)) {
        evReceipts = evReceipts.filter(function (r) { return !r || String(r.code || '').toUpperCase() !== codeUpper; });
        safeSet(PUB_KEYS.receipts, JSON.stringify(evReceipts));
      }
    } else if (reg.userId || pubBookings.some(bkMatchFn)) {
      var bIdx = pubBookings.findIndex(bkMatchFn);
      var existingBk = bIdx !== -1 ? (pubBookings[bIdx] || {}) : {};
      var evDate = (ev && ev.date) || existingBk.date || String(reg.registeredAt || new Date().toISOString()).slice(0, 10);
      var evTime = (ev && (ev.time || ev.timeRange)) || existingBk.timeRange || '08:00 – 17:00';
      var resolvedStatus = (reg.status === 'completed' || reg.attendance === 'checked_in') ? 'completed' : (reg.status || 'pending');
      var evObj = {
        id: existingBk.id || reg.publicBookingId || ('adm-evreg-' + reg.id),
        code: reg.code,
        serviceType: 'event',
        userId: reg.userId || existingBk.userId || null,
        name: reg.fullName || existingBk.name || '',
        phone: reg.phone || existingBk.phone || '',
        email: reg.email || existingBk.email || '',
        unit: reg.unit || existingBk.unit || '',
        mode: 'direct',
        modeLabel: 'Tham dự sự kiện',
        location: (ev && ev.location) || existingBk.location || 'TP. Cần Thơ',
        topic: 'Sự kiện: ' + (reg.eventTitle || (ev ? ev.title : 'Sự kiện CASIC')),
        date: evDate,
        dateDisplay: formatDateVN(evDate),
        slot: (evTime.match(/\d{1,2}:\d{2}/) || ['08:00'])[0].padStart(5, '0'),
        timeRange: evTime,
        status: resolvedStatus,
        attendance: reg.attendance || 'not_checked_in',
        createdAt: existingBk.createdAt || reg.registeredAt || new Date().toISOString(),
        syncedFromAdmin: true
      };
      if (bIdx !== -1) pubBookings[bIdx] = Object.assign({}, existingBk, evObj);
      else pubBookings.unshift(evObj);
      safeSet(PUB_KEYS.bookings, JSON.stringify(pubBookings));
    }
  }

  /* --------------------------------------------------------------------------
     CENTRALIZED ROOM CONFLICT CHECK ENGINE (DATA LAYER — NOT UI ONLY!)
     Checks exact facilityId + roomId + date + newStart < exEnd && newEnd > exStart
     Excludes ONLY excludeBookingId / excludeCode.
     -------------------------------------------------------------------------- */
  function checkRoomConflict(params) {
    var p = params || {};
    var db = loadDb();
    var sMin = timeToMin(p.startTime);
    var eMin = timeToMin(p.endTime);

    if (!p.roomId || !p.date) {
      return { ok: false, message: 'Thiếu thông tin phòng hoặc ngày sử dụng.' };
    }
    if (sMin < 0 || eMin < 0 || eMin <= sMin) {
      return { ok: false, message: 'Giờ kết thúc phải lớn hơn giờ bắt đầu trong cùng ngày.' };
    }
    if (sMin < timeToMin('07:00') || eMin > timeToMin('17:00')) {
      return { ok: false, message: 'Khung giờ phải nằm trong giờ hoạt động 07:00 – 17:00.' };
    }

    var room = db.rooms.find(function (r) { return r.id === p.roomId; });
    if (!room) {
      return { ok: false, message: 'Không tìm thấy phòng hợp lệ trong hệ thống cơ sở vật chất.' };
    }
    if (room.status !== 'active') {
      return { ok: false, message: 'Phòng "' + room.name + '" hiện đang ngừng hoạt động hoặc bảo trì.' };
    }

    var exId = String(p.excludeBookingId || '').trim();
    var exCode = String(p.excludeCode || '').trim().toUpperCase();

    function isExcluded(item) {
      if (exId && (item.id === exId || item.publicBookingId === exId || item.bookingId === exId)) return true;
      if (exCode && item.code && String(item.code).toUpperCase() === exCode) return true;
      return false;
    }

    var blockingStatuses = ['confirmed', 'pending'];

    // 1. Check against Admin roomBookings
    var conflictBk = db.roomBookings.find(function (b) {
      if (!b || b.roomId !== p.roomId || b.date !== p.date) return false;
      if (p.facilityId && b.facilityId && b.facilityId !== p.facilityId) return false;
      if (blockingStatuses.indexOf(String(b.status || '').toLowerCase()) === -1) return false;
      if (isExcluded(b)) return false;
      var bs = timeToMin(b.startTime);
      var be = timeToMin(b.endTime);
      return bs >= 0 && be >= 0 && sMin < be && eMin > bs;
    });

    if (conflictBk) {
      return {
        ok: false,
        conflict: conflictBk,
        message: 'Xung đột lịch phòng! Đã trùng với mã ' + conflictBk.code + ' (' + conflictBk.startTime + ' – ' + conflictBk.endTime + ', ' + (conflictBk.status === 'confirmed' ? 'Đã xác nhận' : 'Chờ xác nhận') + ').'
      };
    }

    // 2. Cross-check against public casic_room_schedule_v1
    var pubSched = safeParse(safeGet(PUB_KEYS.roomSchedule), null);
    if (pubSched && Array.isArray(pubSched.reservations)) {
      var pubHit = pubSched.reservations.find(function (r) {
        if (!r || r.roomId !== p.roomId || r.date !== p.date) return false;
        if (r.isDemoSeed) return false; // Admin bookings govern active demo collisions cleanly
        if (blockingStatuses.indexOf(String(r.status || '').toLowerCase()) === -1) return false;
        if (isExcluded(r)) return false;
        var rs = timeToMin(r.startTime);
        var re = timeToMin(r.endTime);
        return rs >= 0 && re >= 0 && sMin < re && eMin > rs;
      });
      if (pubHit) {
        return {
          ok: false,
          conflict: pubHit,
          message: 'Xung đột với lịch giữ phòng trên website người dùng (' + pubHit.code + ': ' + pubHit.startTime + ' – ' + pubHit.endTime + ').'
        };
      }
    }

    return { ok: true };
  }

  /* --------------------------------------------------------------------------
     GENERIC & DOMAIN-SPECIFIC CRUD API
     -------------------------------------------------------------------------- */
  function getDb() {
    return clone(syncFromPublicStores());
  }

  function getCollection(name) {
    var db = syncFromPublicStores();
    return clone(db[name] || []);
  }

  function getFacilityName(db, facilityId) {
    var f = (db.facilities || []).find(function (x) { return x.id === facilityId; });
    return f ? f.name : (facilityId || '—');
  }

  function getRoomName(db, roomId) {
    var r = (db.rooms || []).find(function (x) { return x.id === roomId; });
    return r ? r.name : (roomId || '—');
  }

  // --- ROOM BOOKINGS ---
  function createRoomBooking(payload) {
    var db = syncFromPublicStores();
    var check = checkRoomConflict({
      facilityId: payload.facilityId,
      roomId: payload.roomId,
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime
    });
    if (!check.ok && (payload.status === 'confirmed' || payload.status === 'pending' || !payload.status)) {
      return { ok: false, message: check.message };
    }
    var nowIso = new Date().toISOString();
    var seq = db.roomBookings.length + 1;
    var rec = {
      id: genId('adm-bk'),
      code: payload.code || ('BK-2026-' + String(seq).padStart(4, '0')),
      userId: payload.userId || null,
      customerName: String(payload.customerName || '').trim(),
      phone: String(payload.phone || '').trim(),
      email: String(payload.email || '').trim(),
      unit: String(payload.unit || '').trim(),
      facilityId: payload.facilityId,
      roomId: payload.roomId,
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      attendees: parseInt(payload.attendees, 10) || 10,
      purpose: String(payload.purpose || '').trim(),
      note: String(payload.note || '').trim(),
      status: payload.status || 'pending',
      adminNote: String(payload.adminNote || '').trim(),
      createdAt: nowIso,
      updatedAt: nowIso
    };
    db.roomBookings.unshift(rec);
    if (global.CASIC_STORAGE_SERVICE && global.CASIC_STORAGE_SERVICE.clearDeletedInDb) {
      global.CASIC_STORAGE_SERVICE.clearDeletedInDb(db, 'roomBookings', rec);
    }
    addLogInternal(db, 'Tạo dữ liệu', 'Đặt phòng', rec.code, 'Tạo yêu cầu đặt phòng ' + getRoomName(db, rec.roomId) + ' (' + rec.date + ' ' + rec.startTime + '–' + rec.endTime + ')');
    saveDb(db, { collection: 'roomBookings', action: 'create', id: rec.id, record: rec });
    syncRoomBookingToPublic(rec, 'create', db);
    return { ok: true, item: rec };
  }

  var COMPLETED_LOCK_COLLECTIONS = {
    roomBookings: { entityType: 'room_booking', table: 'room_bookings', moduleLabel: 'Đặt phòng' },
    consultings: { entityType: 'consulting_request', table: 'consulting_requests', moduleLabel: 'Quản lý tư vấn' },
    contacts: { entityType: 'contact_request', table: null, moduleLabel: 'Quản lý liên hệ' }
  };

  var STATUS_LABELS_VI = {
    pending: 'Chờ xác nhận',
    confirmed: 'Đã xác nhận',
    in_progress: 'Đang thực hiện',
    completed: 'Hoàn thành',
    rejected: 'Đã từ chối',
    canceled: 'Đã hủy',
    proposed: 'Đề xuất lịch khác',
    archived: 'Đã lưu trữ',
    new: 'Mới tiếp nhận',
    processing: 'Đang xử lý',
    replied: 'Đã phản hồi',
    closed: 'Đã đóng'
  };

  function getStatusLabel(st) {
    return STATUS_LABELS_VI[String(st || '').toLowerCase()] || String(st || '—');
  }

  function getCurrentActor() {
    var auth = global.CASIC_ADMIN_AUTH;
    var s = auth && typeof auth.getSession === 'function' ? auth.getSession() : null;
    var role = (s && s.role) ? String(s.role) : 'Super Admin';
    var roleLow = role.toLowerCase();
    var canReopen = /super\s*admin|quản trị viên cấp cao|admin_manager|super_admin|giám đốc/i.test(roleLow);
    return {
      name: (s && (s.fullName || s.username)) ? String(s.fullName || s.username) : 'CASIC Administrator',
      role: role,
      username: (s && s.username) ? String(s.username) : 'admin',
      canReopen: canReopen
    };
  }

  function isCompletedStatus(status) {
    var s = String(status || '').toLowerCase();
    return s === 'completed' || s === 'done';
  }

  function getSupabaseRestConfig() {
    var cfg = global.CASIC_SUPABASE_CONFIG || {};
    var url = cfg.url || 'https://iwmoplzrzuvedmkwkajo.supabase.co';
    var key = cfg.publishableKey || cfg.anonKey || 'sb_publishable_sIMCLANhBFb11EW4s0X8bg_Xbjq_3n3';
    return { url: url, key: key };
  }

  function pushStatusLogToSupabase(entry) {
    if (typeof global.fetch !== 'function' || !entry) return;
    var sb = getSupabaseRestConfig();
    var body = {
      entity_type: entry.entityType || 'service_request',
      entity_id: String(entry.entityId || ''),
      entity_code: entry.entityCode || null,
      previous_status: String(entry.previousStatus || ''),
      new_status: String(entry.newStatus || ''),
      action_type: entry.actionType || 'status_change',
      reason: String(entry.reason || ''),
      actor_name: String(entry.actor || 'CASIC Administrator'),
      actor_role: String(entry.actorRole || 'Admin')
    };
    global.fetch(sb.url + '/rest/v1/request_status_logs', {
      method: 'POST',
      headers: {
        'apikey': sb.key,
        'Authorization': 'Bearer ' + sb.key,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(body)
    }).catch(function () {});
  }

  function syncRequestStatusToSupabaseTable(collection, record, reopenMeta) {
    var cfg = COMPLETED_LOCK_COLLECTIONS[collection];
    if (!cfg || !cfg.table || typeof global.fetch !== 'function' || !record) return;
    var sb = getSupabaseRestConfig();
    var filterCol = record.code ? ('code=eq.' + encodeURIComponent(record.code)) : ('legacy_id=eq.' + encodeURIComponent(record.id));
    var patchBody = {
      status: record.status,
      updated_at: record.updatedAt || new Date().toISOString()
    };
    if (isCompletedStatus(record.status)) {
      patchBody.completed_at = record.completedAt || patchBody.updated_at;
    }
    if (reopenMeta) {
      patchBody.reopen_count = record.reopenCount || 1;
      patchBody.last_reopen_reason = reopenMeta.reason;
      patchBody.last_reopen_by = reopenMeta.actor;
      patchBody.last_reopen_at = reopenMeta.at;
    }
    global.fetch(sb.url + '/rest/v1/' + cfg.table + '?' + filterCol, {
      method: 'PATCH',
      headers: {
        'apikey': sb.key,
        'Authorization': 'Bearer ' + sb.key,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(patchBody)
    }).catch(function () {});
  }

  function appendImmutableStatusLog(collection, current, nextStatus, reason, actionType) {
    var actor = getCurrentActor();
    var nowIso = new Date().toISOString();
    var cfg = COMPLETED_LOCK_COLLECTIONS[collection] || { entityType: 'service_request' };
    var prevList = Array.isArray(current && current.statusHistory) ? current.statusHistory.slice() : [];
    var logEntry = {
      id: genId('slog'),
      at: nowIso,
      actor: actor.name,
      actorRole: actor.role,
      previousStatus: (current && current.status) || 'pending',
      newStatus: nextStatus,
      actionType: actionType || (isCompletedStatus(nextStatus) ? 'complete' : 'status_change'),
      reason: String(reason || '').trim(),
      immutable: true
    };
    prevList.push(logEntry);
    pushStatusLogToSupabase(Object.assign({}, logEntry, {
      entityType: cfg.entityType,
      entityId: (current && current.id) || '',
      entityCode: (current && current.code) || ''
    }));
    return { statusHistory: prevList, entry: logEntry };
  }

  function updateRoomBooking(id, patch) {
    var db = syncFromPublicStores();
    var idx = db.roomBookings.findIndex(function (b) { return b.id === id; });
    if (idx === -1) return { ok: false, message: 'Không tìm thấy yêu cầu đặt phòng.' };
    var current = db.roomBookings[idx];
    var cleanPatch = Object.assign({}, patch || {});
    var isReopenOp = cleanPatch._reopenAuthorized === true;
    var statusReason = cleanPatch._statusReason || cleanPatch.adminNote || '';
    delete cleanPatch._reopenAuthorized;
    delete cleanPatch._statusReason;
    // Prevent mutating or deleting immutable statusHistory
    if ('statusHistory' in cleanPatch && !isReopenOp) delete cleanPatch.statusHistory;

    var hasStatusChange = Object.prototype.hasOwnProperty.call(cleanPatch, 'status') && cleanPatch.status !== current.status;

    // 1. STRICT COMPLETED LOCK: never allow normal status change out of completed
    if (isCompletedStatus(current.status) && hasStatusChange && !isReopenOp) {
      return {
        ok: false,
        locked: true,
        message: 'Yêu cầu đặt phòng đã ở trạng thái HOÀN THÀNH và đã bị khóa. Chỉ Quản trị viên cấp cao mới có thể sử dụng chức năng "Mở lại yêu cầu" kèm lý do điều chỉnh.'
      };
    }

    // 2. Confirmed lock: allow forward progression to in_progress or completed, block backward edits via edit form
    if (current.status === 'confirmed' && hasStatusChange && !isReopenOp) {
      var allowedFromConfirmed = ['in_progress', 'completed'];
      if (allowedFromConfirmed.indexOf(cleanPatch.status) === -1) {
        return {
          ok: false,
          locked: true,
          message: 'Cảnh báo: Lịch đặt phòng đã ở trạng thái "Đã xác nhận", chỉ cho phép chuyển tiếp sang "Đang thực hiện" hoặc "Hoàn thành".'
        };
      }
    }

    var nowIso = new Date().toISOString();
    var next = Object.assign({}, current, cleanPatch, { updatedAt: nowIso });
    if (hasStatusChange && isCompletedStatus(next.status)) {
      next.completedAt = nowIso;
    }

    if (next.status === 'confirmed' || next.status === 'pending' || next.status === 'in_progress') {
      var check = checkRoomConflict({
        facilityId: next.facilityId,
        roomId: next.roomId,
        date: next.date,
        startTime: next.startTime,
        endTime: next.endTime,
        excludeBookingId: current.id,
        excludeCode: current.code
      });
      if (!check.ok) return { ok: false, message: check.message };
    }

    if (hasStatusChange) {
      var appended = appendImmutableStatusLog(
        'roomBookings',
        current,
        next.status,
        statusReason || ('Chuyển trạng thái từ ' + getStatusLabel(current.status) + ' sang ' + getStatusLabel(next.status)),
        isReopenOp ? 'reopen' : (isCompletedStatus(next.status) ? 'complete' : 'status_change')
      );
      next.statusHistory = appended.statusHistory;
    }

    db.roomBookings[idx] = next;
    var actionLabel = hasStatusChange
      ? (isReopenOp ? 'Mở lại yêu cầu' : (next.status === 'completed' ? 'Hoàn thành lịch' : (next.status === 'confirmed' ? 'Xác nhận lịch' : (next.status === 'rejected' ? 'Từ chối lịch' : 'Sửa dữ liệu'))))
      : 'Sửa dữ liệu';
    addLogInternal(db, actionLabel, 'Đặt phòng', next.code, 'Cập nhật lịch đặt phòng: ' + getStatusLabel(current.status) + ' → ' + getStatusLabel(next.status) + (statusReason ? ' | Lý do: ' + statusReason : ''));

    // Auto-create PRIVATE deduplicated notification on decision (never leaked to public feed!)
    if (hasStatusChange) {
      var dedupeKey = 'room-status:' + next.code + ':' + next.status + ':' + (next.reopenCount || 0);
      var dupExists = db.notifications.some(function (n) { return n && n.dedupeKey === dedupeKey; });
      if (!dupExists) {
        var stTitle = next.status === 'confirmed'
          ? ('Đã xác nhận đặt phòng ' + next.code)
          : (next.status === 'completed' ? ('Hoàn thành lịch đặt phòng ' + next.code)
            : (next.status === 'rejected' ? ('Từ chối yêu cầu đặt phòng ' + next.code) : ('Cập nhật lịch đặt phòng ' + next.code)));
        var stBody = getRoomName(db, next.roomId) + ' ngày ' + formatDateVN(next.date) + ' (' + next.startTime + ' – ' + next.endTime + ').' + (next.adminNote ? ' Ghi chú: ' + next.adminNote : '');
        db.notifications.unshift({
          id: genId('ntf'),
          code: 'TB-' + next.code,
          dedupeKey: dedupeKey,
          audience: 'PRIVATE',
          recipient: next.customerName || next.email || 'Người đăng ký',
          recipientUserIds: [next.userId, next.email].filter(Boolean),
          type: 'Đặt phòng',
          category: 'lich-hen',
          priority: next.status === 'rejected' ? 'important' : 'normal',
          title: stTitle,
          summary: stBody,
          content: stBody,
          relatedUrl: 'ho-so.html?tab=rooms',
          sentAt: next.updatedAt,
          publishedAt: next.updatedAt,
          status: next.userId || next.email ? 'published' : 'internal',
          source: 'module-room-booking',
          createdBy: getActorName(),
          isRead: false
        });
      }
    }

    saveDb(db, { collection: 'roomBookings', action: 'update', id: next.id, record: next });
    syncRoomBookingToPublic(next, 'update', db);
    if (hasStatusChange) {
      syncRequestStatusToSupabaseTable('roomBookings', next, isReopenOp ? {
        reason: next.lastReopenReason,
        actor: next.lastReopenBy,
        at: next.lastReopenAt
      } : null);
    }
    return { ok: true, item: next };
  }

  function reopenCompletedRequest(collection, id, opts) {
    var cfg = COMPLETED_LOCK_COLLECTIONS[collection];
    if (!cfg) return { ok: false, message: 'Loại yêu cầu không hỗ trợ chức năng mở lại.' };
    var actor = getCurrentActor();
    if (!actor.canReopen) {
      return {
        ok: false,
        forbidden: true,
        message: 'Tài khoản "' + actor.name + '" (' + actor.role + ') không có quyền Mở lại yêu cầu đã hoàn thành. Chức năng này chỉ dành cho Quản trị viên cấp cao (Super Admin).'
      };
    }
    var o = opts || {};
    var reason = String(o.reason || '').trim();
    if (reason.length < 5) {
      return { ok: false, message: 'Vui lòng nhập lý do điều chỉnh nghiệp vụ rõ ràng (tối thiểu 5 ký tự).' };
    }
    var targetStatus = String(o.targetStatus || (collection === 'contacts' ? 'processing' : 'in_progress')).trim();
    var allowedTargets = collection === 'contacts'
      ? ['processing', 'replied', 'new']
      : ['in_progress', 'confirmed', 'pending'];
    if (allowedTargets.indexOf(targetStatus) === -1) {
      return { ok: false, message: 'Trạng thái mở lại không hợp lệ.' };
    }

    var db = syncFromPublicStores();
    var list = db[collection] || [];
    var idx = list.findIndex(function (x) { return x.id === id; });
    if (idx === -1) return { ok: false, message: 'Không tìm thấy yêu cầu cần mở lại.' };
    var current = list[idx];
    if (!isCompletedStatus(current.status)) {
      return { ok: false, message: 'Yêu cầu hiện không ở trạng thái Hoàn thành.' };
    }

    var nowIso = new Date().toISOString();
    var reopenMeta = {
      reopenCount: (Number(current.reopenCount) || 0) + 1,
      lastReopenReason: reason,
      lastReopenBy: actor.name,
      lastReopenAt: nowIso
    };

    if (collection === 'roomBookings') {
      return updateRoomBooking(id, Object.assign({}, reopenMeta, {
        status: targetStatus,
        adminNote: (current.adminNote ? (current.adminNote + ' | ') : '') + '[Mở lại bởi ' + actor.name + ']: ' + reason,
        _reopenAuthorized: true,
        _statusReason: reason
      }));
    }

    var appended = appendImmutableStatusLog(collection, current, targetStatus, reason, 'reopen');
    var prevHist = Array.isArray(current.history) ? current.history.slice() : [];
    prevHist.push({
      at: nowIso,
      actor: actor.name,
      immutable: true,
      text: '[MỞ LẠI YÊU CẦU] ' + getStatusLabel(current.status) + ' → ' + getStatusLabel(targetStatus) + ' bởi ' + actor.name + ' (' + actor.role + '). Lý do: ' + reason
    });

    var next = Object.assign({}, current, reopenMeta, {
      status: targetStatus,
      statusHistory: appended.statusHistory,
      history: prevHist,
      updatedAt: nowIso
    });
    db[collection][idx] = next;
    addLogInternal(db, 'Mở lại yêu cầu', cfg.moduleLabel, next.code || next.id,
      getStatusLabel(current.status) + ' → ' + getStatusLabel(targetStatus) + ' bởi ' + actor.name + ' | Lý do: ' + reason);
    saveDb(db, { collection: collection, action: 'reopen', id: next.id, record: next });
    if (collection === 'consultings') syncConsultingToPublic(next, 'update', db);
    syncRequestStatusToSupabaseTable(collection, next, {
      reason: reason,
      actor: actor.name,
      at: nowIso
    });
    return { ok: true, item: next };
  }

  function deleteRoomBooking(id) {
    var db = syncFromPublicStores();
    var target = db.roomBookings.find(function (b) { return b.id === id; });
    if (!target) return { ok: false, message: 'Không tìm thấy bản ghi.' };
    db.roomBookings = db.roomBookings.filter(function (b) { return b.id !== id; });
    if (global.CASIC_STORAGE_SERVICE && global.CASIC_STORAGE_SERVICE.recordDeletedInDb) {
      global.CASIC_STORAGE_SERVICE.recordDeletedInDb(db, 'roomBookings', target);
    }
    addLogInternal(db, 'Xóa dữ liệu', 'Đặt phòng', target.code, 'Xóa yêu cầu đặt phòng ' + target.code);
    saveDb(db, { collection: 'roomBookings', action: 'delete', id: id, record: target });
    syncRoomBookingToPublic(target, 'delete', db);
    return { ok: true };
  }

  // --- RESCHEDULE REQUESTS ---
  function processRescheduleRequest(reqId, decision, adminNote) {
    var db = syncFromPublicStores();
    var idx = db.rescheduleRequests.findIndex(function (r) { return r.id === reqId; });
    if (idx === -1) return { ok: false, message: 'Không tìm thấy yêu cầu đổi lịch.' };
    var req = db.rescheduleRequests[idx];
    var nowIso = new Date().toISOString();

    if (decision === 'APPROVED_CHANGE') {
      // STRICT conflict validation in Data Service before approving!
      var check = checkRoomConflict({
        facilityId: req.facilityId,
        roomId: req.roomId,
        date: req.proposedDate,
        startTime: req.proposedStartTime,
        endTime: req.proposedEndTime,
        excludeBookingId: req.bookingId,
        excludeCode: req.bookingCode
      });
      if (!check.ok) {
        return { ok: false, message: 'Không thể duyệt đổi lịch do xung đột phòng: ' + check.message };
      }

      // Move parent booking schedule in Admin DB too
      var bIdx = db.roomBookings.findIndex(function (b) {
        return b.id === req.bookingId || (req.bookingCode && b.code === req.bookingCode);
      });
      if (bIdx !== -1) {
        db.roomBookings[bIdx] = Object.assign({}, db.roomBookings[bIdx], {
          date: req.proposedDate,
          startTime: req.proposedStartTime,
          endTime: req.proposedEndTime,
          status: 'confirmed',
          adminNote: adminNote || 'Đã chấp nhận đề xuất đổi lịch ' + req.code,
          updatedAt: nowIso
        });
      }
    }

    db.rescheduleRequests[idx] = Object.assign({}, req, {
      status: decision,
      adminNote: String(adminNote || '').trim(),
      updatedAt: nowIso
    });

    var actName = decision === 'APPROVED_CHANGE' ? 'Xác nhận lịch' : 'Từ chối lịch';
    addLogInternal(db, actName, 'Đổi lịch', req.bookingCode || req.code, (decision === 'APPROVED_CHANGE' ? 'Chấp nhận' : 'Từ chối') + ' đổi lịch sang ' + formatDateVN(req.proposedDate) + ' ' + req.proposedStartTime + '–' + req.proposedEndTime);

    db.notifications.unshift({
      id: genId('ntf'),
      recipient: req.requesterName || 'Người đăng ký',
      type: 'Đổi lịch',
      title: (decision === 'APPROVED_CHANGE' ? 'Chấp nhận đổi lịch ' : 'Từ chối đổi lịch ') + (req.bookingCode || req.code),
      content: 'Đề xuất mới: ' + req.proposedStartTime + ' – ' + req.proposedEndTime + ' ngày ' + formatDateVN(req.proposedDate) + (adminNote ? '. Phản hồi: ' + adminNote : ''),
      sentAt: nowIso,
      isRead: false
    });

    saveDb(db);
    syncRescheduleDecisionToPublic(db.rescheduleRequests[idx], decision, adminNote);
    return { ok: true, item: db.rescheduleRequests[idx] };
  }

  function createRescheduleDemo(payload) {
    var db = syncFromPublicStores();
    var bk = db.roomBookings.find(function (b) { return b.id === payload.bookingId; });
    if (!bk) return { ok: false, message: 'Vui lòng chọn lịch đặt phòng hợp lệ.' };
    var check = checkRoomConflict({
      facilityId: bk.facilityId,
      roomId: bk.roomId,
      date: payload.proposedDate,
      startTime: payload.proposedStartTime,
      endTime: payload.proposedEndTime,
      excludeBookingId: bk.id,
      excludeCode: bk.code
    });
    if (!check.ok) return { ok: false, message: check.message };

    var nowIso = new Date().toISOString();
    var item = {
      id: genId('chg-adm'),
      code: 'DL-2026-' + String(db.rescheduleRequests.length + 1).padStart(3, '0'),
      bookingId: bk.id,
      publicBookingId: bk.publicBookingId || null,
      bookingCode: bk.code,
      userId: bk.userId || null,
      requesterName: bk.customerName,
      facilityId: bk.facilityId,
      roomId: bk.roomId,
      originalDate: bk.date,
      originalStartTime: bk.startTime,
      originalEndTime: bk.endTime,
      proposedDate: payload.proposedDate,
      proposedStartTime: payload.proposedStartTime,
      proposedEndTime: payload.proposedEndTime,
      reason: String(payload.reason || '').trim(),
      status: 'PENDING_CHANGE',
      adminNote: '',
      requestedAt: nowIso,
      updatedAt: nowIso
    };
    db.rescheduleRequests.unshift(item);
    addLogInternal(db, 'Tạo dữ liệu', 'Đổi lịch', item.code, 'Tạo đề xuất đổi lịch demo cho ' + bk.code);
    saveDb(db);
    return { ok: true, item: item };
  }

  // --- CANCEL REQUESTS ---
  function upsertCancelRequest(id, payload) {
    var db = syncFromPublicStores();
    var nowIso = new Date().toISOString();
    if (id) {
      var idx = db.cancelRequests.findIndex(function (c) { return c.id === id; });
      if (idx === -1) return { ok: false, message: 'Không tìm thấy yêu cầu hủy lịch.' };
      var cur = db.cancelRequests[idx];
      var next = Object.assign({}, cur, payload, { updatedAt: nowIso });
      db.cancelRequests[idx] = next;
      if (next.status === 'confirmed' && next.bookingCode) {
        var bIdx = db.roomBookings.findIndex(function (b) { return b.code === next.bookingCode; });
        if (bIdx !== -1) {
          db.roomBookings[bIdx].status = 'canceled';
          syncBookingStatusToPublic(db.roomBookings[bIdx], 'canceled', { adminNote: next.adminNote });
        }
      }
      addLogInternal(db, next.status === 'confirmed' ? 'Xác nhận lịch' : 'Sửa dữ liệu', 'Hủy lịch', next.code, 'Cập nhật yêu cầu hủy lịch -> ' + next.status);
      saveDb(db);
      return { ok: true, item: next };
    }
    var item = Object.assign({
      id: genId('can-adm'),
      code: 'HL-2026-' + String(db.cancelRequests.length + 1).padStart(3, '0'),
      status: 'pending',
      adminNote: '',
      requestedAt: nowIso,
      updatedAt: nowIso
    }, payload);
    db.cancelRequests.unshift(item);
    addLogInternal(db, 'Tạo dữ liệu', 'Hủy lịch', item.code, 'Thêm bản ghi yêu cầu hủy lịch demo');
    saveDb(db);
    return { ok: true, item: item };
  }

  // --- GENERIC COLLECTION UPSERT / DELETE ---
  function upsertItem(collection, id, payload, meta) {
    var db = syncFromPublicStores();
    if (!Array.isArray(db[collection])) db[collection] = [];
    var nowIso = new Date().toISOString();
    var m = meta || {};
    var cleanPayload = Object.assign({}, payload || {});
    var initialPassword = cleanPayload.initialPassword;
    if ('initialPassword' in cleanPayload) delete cleanPayload.initialPassword;

    if (id) {
      var idx = db[collection].findIndex(function (x) { return x.id === id; });
      if (idx === -1) return { ok: false, message: 'Không tìm thấy bản ghi cần cập nhật.' };
      var currentItem = db[collection][idx];

      // Enforce COMPLETED status lock + append-only immutable statusHistory for service request collections
      if (COMPLETED_LOCK_COLLECTIONS[collection]) {
        var nextStatusVal = Object.prototype.hasOwnProperty.call(cleanPayload, 'status') ? cleanPayload.status : currentItem.status;
        var statusChanged = nextStatusVal !== currentItem.status;
        if (isCompletedStatus(currentItem.status) && statusChanged) {
          return {
            ok: false,
            locked: true,
            message: 'Yêu cầu đã ở trạng thái HOÀN THÀNH và đã bị khóa. Chỉ Quản trị viên cấp cao mới có thể dùng chức năng "Mở lại yêu cầu" kèm lý do điều chỉnh.'
          };
        }
        // Protect existing immutable history entries from being modified or truncated
        if ('statusHistory' in cleanPayload) delete cleanPayload.statusHistory;
        if (Array.isArray(currentItem.history) && Array.isArray(cleanPayload.history)) {
          if (cleanPayload.history.length < currentItem.history.length) {
            cleanPayload.history = currentItem.history.concat(cleanPayload.history);
          }
        }
        if (statusChanged) {
          var statusReasonText = m.reason || cleanPayload.result || m.detail || ('Chuyển trạng thái ' + getStatusLabel(currentItem.status) + ' → ' + getStatusLabel(nextStatusVal));
          var appendedLog = appendImmutableStatusLog(collection, currentItem, nextStatusVal, statusReasonText, isCompletedStatus(nextStatusVal) ? 'complete' : 'status_change');
          cleanPayload.statusHistory = appendedLog.statusHistory;
          if (isCompletedStatus(nextStatusVal)) cleanPayload.completedAt = nowIso;
        }
      }

      var next = Object.assign({}, currentItem, cleanPayload, { updatedAt: nowIso });
      db[collection][idx] = next;
      if (global.CASIC_STORAGE_SERVICE && global.CASIC_STORAGE_SERVICE.clearDeletedInDb) {
        global.CASIC_STORAGE_SERVICE.clearDeletedInDb(db, collection, next);
      }
      addLogInternal(db, m.action || 'Sửa dữ liệu', m.module || collection, next.code || next.name || next.title || next.id, m.detail || 'Cập nhật bản ghi');
      saveDb(db, { collection: collection, action: 'update', id: next.id, record: next });

      if (COMPLETED_LOCK_COLLECTIONS[collection] && next.status !== currentItem.status) {
        syncRequestStatusToSupabaseTable(collection, next, null);
      }
      if (collection === 'users') syncUserToPublic(next, 'update');
      if (collection === 'consultings') syncConsultingToPublic(next, 'update', db);
      if (collection === 'eventRegistrations') syncEventRegToPublic(next, 'update', db);
      return { ok: true, item: next };
    }

    var created = Object.assign({
      id: (global.CASIC_STORAGE_SERVICE ? global.CASIC_STORAGE_SERVICE.generateUniqueId(m.prefix || collection.slice(0, 3), db[collection]) : genId(m.prefix || collection.slice(0, 3))),
      createdAt: nowIso,
      updatedAt: nowIso
    }, cleanPayload);
    db[collection].unshift(created);
    if (global.CASIC_STORAGE_SERVICE && global.CASIC_STORAGE_SERVICE.clearDeletedInDb) {
      global.CASIC_STORAGE_SERVICE.clearDeletedInDb(db, collection, created);
    }
    addLogInternal(db, m.action || 'Tạo dữ liệu', m.module || collection, created.code || created.name || created.title || created.id, m.detail || 'Thêm mới bản ghi');
    saveDb(db, { collection: collection, action: 'create', id: created.id, record: created });

    if (collection === 'users') syncUserToPublic(created, 'create', initialPassword);
    if (collection === 'consultings') syncConsultingToPublic(created, 'create', db);
    if (collection === 'eventRegistrations') syncEventRegToPublic(created, 'create', db);
    return { ok: true, item: created };
  }

  function deleteItem(collection, id, meta) {
    var db = syncFromPublicStores();
    var list = db[collection] || [];
    var target = list.find(function (x) { return x.id === id; });
    if (!target) return { ok: false, message: 'Không tìm thấy bản ghi.' };

    // === STRICT DATA PRESERVATION RULES (Section VI — Data Layer Enforcement) ===
    // 1. Rooms with booking history -> NEVER delete
    if (collection === 'rooms') {
      var refCount = db.roomBookings.filter(function (b) { return b.roomId === id; }).length;
      if (refCount > 0) {
        return {
          ok: false,
          blocked: true,
          refCount: refCount,
          message: 'Không thể xóa phòng "' + target.name + '" vì đang có ' + refCount + ' lịch đặt phòng tham chiếu. Vui lòng chuyển sang trạng thái "Ngừng hoạt động" hoặc "Đang ẩn".'
        };
      }
    }

    // 2. Facilities that still own rooms -> NEVER delete
    if (collection === 'facilities') {
      var ownedRooms = db.rooms.filter(function (r) { return r.facilityId === id; }).length;
      if (ownedRooms > 0) {
        return {
          ok: false,
          blocked: true,
          refCount: ownedRooms,
          message: 'Không thể xóa cơ sở "' + target.name + '" khi vẫn còn ' + ownedRooms + ' phòng trực thuộc. Vui lòng chuyển sang trạng thái "Ngừng hoạt động".'
        };
      }
    }

    // 3. Events with registrations -> NEVER delete
    if (collection === 'events') {
      var evSlugLower = String(target.slug || '').toLowerCase();
      var evRegCount = db.eventRegistrations.filter(function (r) {
        return r && (r.eventId === id || (evSlugLower && String(r.eventSlug || '').toLowerCase() === evSlugLower));
      }).length;
      if (evRegCount > 0) {
        return {
          ok: false,
          blocked: true,
          refCount: evRegCount,
          message: 'Không thể xóa sự kiện "' + target.title + '" vì đã có ' + evRegCount + ' lượt người đăng ký tham gia. Vui lòng chuyển sang trạng thái "Đang ẩn" hoặc "Ngừng hoạt động".'
        };
      }
    }

    // 4. Consulting requests with registered customer / history -> NEVER delete
    if (collection === 'consultings') {
      var hasConsultOwner = Boolean(target.customerName || target.userId || target.fromPublicWebsite || (Array.isArray(target.history) && target.history.length > 0));
      if (hasConsultOwner) {
        return {
          ok: false,
          blocked: true,
          refCount: 1,
          message: 'Không thể xóa lịch tư vấn "' + (target.code || target.id) + '" vì đã có thông tin người đăng ký và lịch sử xử lý. Vui lòng chuyển sang trạng thái "Ngừng hoạt động / Lưu trữ" để bảo toàn lịch sử.'
        };
      }
    }

    // 5. Services / Solutions with consulting/usage history -> NEVER delete
    if (collection === 'solutions') {
      if (global.CASIC_SERVICE_STORE && typeof global.CASIC_SERVICE_STORE.canDelete === 'function') {
        var solCheck = global.CASIC_SERVICE_STORE.canDelete(id);
        if (!solCheck.ok) {
          return {
            ok: false,
            blocked: true,
            refCount: solCheck.refCount || 1,
            message: solCheck.reason
          };
        }
      }
    }

    // 6. Users with booking / consulting / event history -> NEVER delete
    if (collection === 'users') {
      var uRooms = db.roomBookings.filter(function (b) { return b.userId === id; }).length;
      var uConsults = db.consultings.filter(function (c) { return c.userId === id; }).length;
      var uEvents = db.eventRegistrations.filter(function (r) { return r.userId === id; }).length;
      var uTotal = uRooms + uConsults + uEvents;
      if (uTotal > 0) {
        return {
          ok: false,
          blocked: true,
          refCount: uTotal,
          message: 'Không thể xóa tài khoản "' + target.fullName + '" vì đang có ' + uTotal + ' bản ghi lịch sử (' + uRooms + ' đặt phòng, ' + uConsults + ' tư vấn, ' + uEvents + ' sự kiện). Vui lòng sử dụng chức năng "Khóa tài khoản" để bảo toàn lịch sử.'
        };
      }
    }

    db[collection] = list.filter(function (x) { return x.id !== id; });
    if (global.CASIC_STORAGE_SERVICE && global.CASIC_STORAGE_SERVICE.recordDeletedInDb) {
      global.CASIC_STORAGE_SERVICE.recordDeletedInDb(db, collection, target);
    }
    var m = meta || {};
    addLogInternal(db, 'Xóa dữ liệu', m.module || collection, target.code || target.name || target.title || target.id, m.detail || 'Xóa bản ghi');
    saveDb(db, { collection: collection, action: 'delete', id: id, record: target });

    if (collection === 'users') syncUserToPublic(target, 'delete');
    if (collection === 'roomBookings') syncRoomBookingToPublic(target, 'delete', db);
    if (collection === 'consultings') syncConsultingToPublic(target, 'delete', db);
    if (collection === 'eventRegistrations') syncEventRegToPublic(target, 'delete', db);
    if (collection === 'notifications') {
      var pubPersonalNtf = safeParse(safeGet('casic_notif_personal_v1'), null);
      if (Array.isArray(pubPersonalNtf)) {
        var delTitleLower = String(target.title || '').trim().toLowerCase();
        var delSlugLower = String(target.slug || '').trim().toLowerCase();
        pubPersonalNtf = pubPersonalNtf.filter(function (n) {
          if (!n) return false;
          if (n.id === target.id || n.adminId === target.id || n.id === ('adm-pub-' + target.id)) return false;
          if (delSlugLower && String(n.slug || '').trim().toLowerCase() === delSlugLower) return false;
          if (delTitleLower && String(n.title || '').trim().toLowerCase() === delTitleLower) return false;
          return true;
        });
        safeSet('casic_notif_personal_v1', JSON.stringify(pubPersonalNtf));
      }
    }
    if (collection === 'contacts') {
      var pubCt = safeParse(safeGet(PUB_KEYS.publicContacts), null);
      if (Array.isArray(pubCt)) {
        pubCt = pubCt.filter(function (c) {
          return c && c.id !== target.id && (!target.code || c.code !== target.code);
        });
        safeSet(PUB_KEYS.publicContacts, JSON.stringify(pubCt));
      }
    }
    if (collection === 'rescheduleRequests') {
      var pubChg = safeParse(safeGet(PUB_KEYS.changeRequests), null);
      if (Array.isArray(pubChg)) {
        pubChg = pubChg.filter(function (c) { return c && c.id !== target.id && c.id !== target.publicChangeId; });
        safeSet(PUB_KEYS.changeRequests, JSON.stringify(pubChg));
      }
    }
    return { ok: true };
  }

  function registerMediaAsset(payload) {
    var db = syncFromPublicStores();
    db.cms = db.cms || {};
    db.cms.media = Array.isArray(db.cms.media) ? db.cms.media : [];
    var p = payload || {};
    var fileName = String(p.fileName || p.title || '').trim();
    var sizeBytes = Number(p.sizeBytes || 0);
    var urlStr = String(p.url || '').trim();
    var mediaKey = String(p.imageMediaKey || (urlStr.indexOf('idb:') === 0 ? urlStr : '')).trim();
    var fp = p.fingerprint || (fileName && sizeBytes ? (fileName.toLowerCase() + ':' + sizeBytes) : '');

    // Deduplication: reuse existing asset if exact fingerprint, mediaKey, or URL already exists!
    var existing = db.cms.media.find(function (m) {
      if (!m) return false;
      if (fp && m.fingerprint && m.fingerprint === fp) return true;
      if (mediaKey && (m.imageMediaKey === mediaKey || m.url === mediaKey)) return true;
      if (urlStr && urlStr.indexOf('idb:') !== 0 && m.url === urlStr) return true;
      return false;
    });
    if (existing) {
      if (p.folder && existing.folder !== p.folder) {
        existing.folder = String(p.folder).trim();
        existing.updatedAt = new Date().toISOString();
        saveDb(db, { collection: 'media', action: 'update', id: existing.id, record: existing });
      }
      return { ok: true, item: existing, reused: true };
    }

    var nowIso = new Date().toISOString();
    var created = {
      id: p.id || genId('med'),
      title: String(p.title || fileName || 'Tệp đa phương tiện').trim(),
      fileName: fileName || (urlStr.split('/').pop() || 'image.jpg'),
      category: String(p.category || 'Tin tức').trim(),
      folder: String(p.folder || '').trim(),
      mediaType: String(p.mediaType || '').trim(),
      mime: String(p.mime || '').trim(),
      url: urlStr || mediaKey,
      imageMediaKey: mediaKey,
      imageTargetPath: String(p.imageTargetPath || urlStr || ''),
      dimensions: String(p.dimensions || ''),
      duration: String(p.duration || ''),
      format: String(p.format || ''),
      sizeBytes: sizeBytes,
      alt: String(p.alt || '').trim(),
      description: String(p.description || '').trim(),
      serverStored: Boolean(p.serverStored),
      fingerprint: fp,
      uploadedAt: p.uploadedAt || nowIso,
      createdAt: p.createdAt || nowIso,
      updatedAt: nowIso
    };
    db.cms.media.unshift(created);
    addLogInternal(db, 'Tạo dữ liệu', 'Thư viện hình ảnh', created.fileName, 'Tải lên hình ảnh ' + created.fileName);
    saveDb(db, { collection: 'media', action: 'create', id: created.id, record: created });
    return { ok: true, item: created, reused: false };
  }

  function reassignAndDeleteNewsCategory(catId, targetCatId) {
    var db = syncFromPublicStores();
    db.newsCategories = Array.isArray(db.newsCategories) ? db.newsCategories : [];
    var src = db.newsCategories.find(function (c) { return c && c.id === catId; });
    if (!src) return { ok: false, message: 'Không tìm thấy danh mục cần xóa.' };
    var usedArticles = (db.articles || []).filter(function (a) {
      return a && String(a.category || '').trim().toLowerCase() === String(src.name || '').trim().toLowerCase();
    });
    if (usedArticles.length > 0) {
      if (!targetCatId) {
        return {
          ok: false,
          blocked: true,
          refCount: usedArticles.length,
          message: 'Danh mục "' + src.name + '" đang có ' + usedArticles.length + ' bài viết. Vui lòng chọn danh mục đích để chuyển bài viết trước khi xóa.'
        };
      }
      var dst = db.newsCategories.find(function (c) { return c && c.id === targetCatId && c.id !== catId; });
      if (!dst) return { ok: false, message: 'Danh mục đích không hợp lệ.' };
      db.articles.forEach(function (a) {
        if (a && String(a.category || '').trim().toLowerCase() === String(src.name || '').trim().toLowerCase()) {
          a.category = dst.name;
          a.updatedAt = new Date().toISOString();
        }
      });
    }
    db.newsCategories = db.newsCategories.filter(function (c) { return c && c.id !== catId; });
    if (global.CASIC_STORAGE_SERVICE && global.CASIC_STORAGE_SERVICE.recordDeletedInDb) {
      global.CASIC_STORAGE_SERVICE.recordDeletedInDb(db, 'newsCategories', src);
    }
    addLogInternal(db, 'Xóa dữ liệu', 'Danh mục tin tức', src.name, 'Xóa danh mục ' + src.name + (usedArticles.length ? (' (chuyển ' + usedArticles.length + ' bài viết)') : ''));
    saveDb(db, { collection: 'newsCategories', action: 'delete', id: catId, record: src });
    return { ok: true, movedCount: usedArticles.length };
  }

  function getMediaItem(id) {
    var db = syncFromPublicStores();
    var list = (db.cms && Array.isArray(db.cms.media)) ? db.cms.media : [];
    return list.find(function (m) { return m.id === id; }) || null;
  }

  function upsertMediaItem(id, payload) {
    var db = syncFromPublicStores();
    db.cms = db.cms || {};
    db.cms.media = Array.isArray(db.cms.media) ? db.cms.media : [];
    var nowIso = new Date().toISOString();
    if (id) {
      var idx = db.cms.media.findIndex(function (m) { return m.id === id; });
      if (idx === -1) return { ok: false, message: 'Không tìm thấy mục hình ảnh / tài liệu.' };
      var updated = Object.assign({}, db.cms.media[idx], payload, { updatedAt: nowIso });
      db.cms.media[idx] = updated;
      addLogInternal(db, 'Sửa dữ liệu', 'Thư viện hình ảnh', updated.title || updated.id, 'Cập nhật mục thư viện');
      saveDb(db);
      return { ok: true, item: updated };
    }
    var created = Object.assign({
      id: genId('med'),
      createdAt: nowIso,
      updatedAt: nowIso
    }, payload);
    db.cms.media.unshift(created);
    addLogInternal(db, 'Tạo dữ liệu', 'Thư viện hình ảnh', created.title || created.id, 'Thêm mới vào thư viện hình ảnh & tài liệu');
    saveDb(db);
    return { ok: true, item: created };
  }

  function deleteMediaItem(id) {
    var db = syncFromPublicStores();
    db.cms = db.cms || {};
    var list = Array.isArray(db.cms.media) ? db.cms.media : [];
    var target = list.find(function (m) { return m.id === id; });
    if (!target) return { ok: false, message: 'Không tìm thấy mục cần xóa.' };
    db.cms.media = list.filter(function (m) { return m.id !== id; });
    addLogInternal(db, 'Xóa dữ liệu', 'Thư viện hình ảnh', target.title || target.id, 'Xóa mục khỏi thư viện hình ảnh');
    saveDb(db);
    return { ok: true };
  }

  function updateCmsSection(sectionKey, data, label) {
    var db = syncFromPublicStores();
    db.cms = db.cms || {};
    db.cms[sectionKey] = Object.assign({}, db.cms[sectionKey] || {}, data, { updatedAt: new Date().toISOString() });
    addLogInternal(db, 'Thay đổi nội dung', 'CMS Website', label || sectionKey, 'Cập nhật nội dung mục ' + (label || sectionKey));
    saveDb(db);
    return { ok: true, section: db.cms[sectionKey] };
  }

  function updateSettings(patch) {
    var db = syncFromPublicStores();
    db.settings = Object.assign({}, db.settings || {}, patch);
    addLogInternal(db, 'Sửa dữ liệu', 'Cài đặt', 'Cấu hình hệ thống', 'Cập nhật cấu hình CASIC Admin');
    saveDb(db, { collection: 'settings', action: 'update', record: db.settings });
    return { ok: true, settings: db.settings };
  }

  function markNotificationRead(id) {
    var db = loadDb();
    db.notifications = (db.notifications || []).map(function (n) {
      return n.id === id ? Object.assign({}, n, { isRead: true }) : n;
    });
    saveDb(db);
  }

  function markAllNotificationsRead() {
    var db = loadDb();
    db.notifications = (db.notifications || []).map(function (n) {
      return Object.assign({}, n, { isRead: true });
    });
    saveDb(db);
  }

  /* --------------------------------------------------------------------------
     LIVE COMPUTED METRICS FOR DASHBOARD & SIDEBAR (NEVER HARDCODED!)
     -------------------------------------------------------------------------- */
  function getDashboardMetrics() {
    var db = syncFromPublicStores();
    var pendingRooms = db.roomBookings.filter(function (b) { return b.status === 'pending'; }).length;
    var pendingResched = db.rescheduleRequests.filter(function (r) { return r.status === 'PENDING_CHANGE'; }).length;
    var pendingConsult = db.consultings.filter(function (c) { return c.status === 'pending'; }).length;
    var pendingCancel = db.cancelRequests.filter(function (c) { return c.status === 'pending'; }).length;
    var pendingEventRegs = db.eventRegistrations.filter(function (e) { return e.status === 'pending'; }).length;

    var confirmedTotal =
      db.roomBookings.filter(function (b) { return b.status === 'confirmed'; }).length +
      db.consultings.filter(function (c) { return c.status === 'confirmed'; }).length +
      db.eventRegistrations.filter(function (e) { return e.status === 'confirmed'; }).length;

    return {
      totalUsers: db.users.length,
      activeUsers: db.users.filter(function (u) { return u.status === 'ACTIVE'; }).length,
      totalRoomBookings: db.roomBookings.length,
      totalConsultings: db.consultings.length,
      totalEventRegistrations: db.eventRegistrations.length,
      totalEvents: db.events.length,
      pendingTotal: pendingRooms + pendingResched + pendingConsult + pendingCancel + pendingEventRegs,
      confirmedTotal: confirmedTotal,
      pendingRooms: pendingRooms,
      pendingResched: pendingResched,
      pendingConsult: pendingConsult
    };
  }

  function getSidebarCounters() {
    var db = loadDb();
    var roomPending = db.roomBookings.filter(function (b) { return b.status === 'pending'; }).length;
    var reschedulePending = db.rescheduleRequests.filter(function (r) { return r.status === 'PENDING_CHANGE'; }).length;
    var cancelCount = db.cancelRequests.filter(function (c) { return c.status === 'pending'; }).length;
    return {
      roomPending: roomPending,
      reschedulePending: reschedulePending,
      cancelCount: cancelCount,
      bookingsPending: roomPending + reschedulePending + cancelCount,
      consultPending: db.consultings.filter(function (c) { return c.status === 'pending'; }).length,
      unreadNotifs: db.notifications.filter(function (n) { return !n.isRead; }).length,
      newContacts: db.contacts.filter(function (c) { return c.status === 'new'; }).length
    };
  }

  function globalSearch(query) {
    var q = String(query || '').trim().toLowerCase();
    if (!q) return [];
    var db = loadDb();
    var hits = [];

    db.roomBookings.forEach(function (b) {
      if ((b.code + ' ' + b.customerName + ' ' + b.purpose).toLowerCase().indexOf(q) !== -1) {
        hits.push({ title: b.code + ' — ' + b.customerName, subtitle: getRoomName(db, b.roomId) + ' • ' + formatDateVN(b.date), typeLabel: 'Đặt phòng', href: 'booking-detail.html?id=' + encodeURIComponent(b.id) });
      }
    });
    db.consultings.forEach(function (c) {
      if ((c.code + ' ' + c.customerName + ' ' + c.type).toLowerCase().indexOf(q) !== -1) {
        hits.push({ title: c.code + ' — ' + c.customerName, subtitle: c.type + ' • ' + formatDateVN(c.date), typeLabel: 'Tư vấn', href: 'consulting-detail.html?id=' + encodeURIComponent(c.id) });
      }
    });
    db.users.forEach(function (u) {
      if ((u.fullName + ' ' + u.username + ' ' + u.email + ' ' + u.unit).toLowerCase().indexOf(q) !== -1) {
        hits.push({ title: u.fullName + ' (@' + u.username + ')', subtitle: u.email + ' • ' + u.unit, typeLabel: 'Người dùng', href: 'user-detail.html?id=' + encodeURIComponent(u.id) });
      }
    });
    db.rooms.forEach(function (r) {
      if ((r.name + ' ' + r.code + ' ' + r.id).toLowerCase().indexOf(q) !== -1) {
        hits.push({ title: r.name, subtitle: getFacilityName(db, r.facilityId) + ' • ' + r.capacityLabel, typeLabel: 'Phòng', href: 'room-detail.html?id=' + encodeURIComponent(r.id) });
      }
    });
    db.events.forEach(function (e) {
      if ((e.title + ' ' + e.code + ' ' + e.location).toLowerCase().indexOf(q) !== -1) {
        hits.push({ title: e.title, subtitle: formatDateVN(e.date) + ' • ' + e.location, typeLabel: 'Sự kiện', href: 'event-detail.html?id=' + encodeURIComponent(e.id) });
      }
    });
    (db.staff || []).forEach(function (s) {
      if ((s.name + ' ' + s.role + ' ' + s.category).toLowerCase().indexOf(q) !== -1) {
        hits.push({ title: s.name, subtitle: s.role + ' • ' + s.category, typeLabel: 'Nhân sự', href: 'staff-detail.html?id=' + encodeURIComponent(s.id) });
      }
    });
    return hits;
  }

  function restoreDemoData() {
    var seed = global.CASIC_ADMIN_DEMO_SEED.createDemoSeed();
    addLogInternal(seed, 'Khôi phục dữ liệu', 'Hệ thống', 'CASIC Admin DB', 'Khôi phục toàn bộ dữ liệu demo về trạng thái khởi tạo ban đầu');
    saveDb(seed);
    // Keep public user data intact by re-pulling any live public website submissions cleanly
    return syncFromPublicStores();
  }

  // Initialize once without overwriting existing data
  syncFromPublicStores();

  global.CASIC_ADMIN_DATA = {
    ADMIN_DB_KEY: ADMIN_DB_KEY,
    OPERATING_SLOTS: OPERATING_SLOTS,
    getDb: getDb,
    getCollection: getCollection,
    getFacilityName: getFacilityName,
    getRoomName: getRoomName,
    syncFromPublicStores: syncFromPublicStores,
    checkRoomConflict: checkRoomConflict,
    createRoomBooking: createRoomBooking,
    updateRoomBooking: updateRoomBooking,
    deleteRoomBooking: deleteRoomBooking,
    reopenCompletedRequest: reopenCompletedRequest,
    isCompletedStatus: isCompletedStatus,
    getStatusLabel: getStatusLabel,
    getCurrentActor: getCurrentActor,
    createRescheduleDemo: createRescheduleDemo,
    processRescheduleRequest: processRescheduleRequest,
    upsertCancelRequest: upsertCancelRequest,
    upsertItem: upsertItem,
    deleteItem: deleteItem,
    getMediaItem: getMediaItem,
    upsertMediaItem: upsertMediaItem,
    deleteMediaItem: deleteMediaItem,
    registerMediaAsset: registerMediaAsset,
    reassignAndDeleteNewsCategory: reassignAndDeleteNewsCategory,
    saveStaffMember: saveStaffMember,
    addStaffWorkEvent: addStaffWorkEvent,
    saveDepartment: saveDepartment,
    savePosition: savePosition,
    linkStaffAccount: linkStaffAccount,
    unlinkStaffAccount: unlinkStaffAccount,
    addStaffDocument: addStaffDocument,
    removeStaffDocument: removeStaffDocument,
    updateCmsSection: updateCmsSection,
    updateSettings: updateSettings,
    markNotificationRead: markNotificationRead,
    markAllNotificationsRead: markAllNotificationsRead,
    addLog: addLog,
    getDashboardMetrics: getDashboardMetrics,
    getSidebarCounters: getSidebarCounters,
    globalSearch: globalSearch,
    restoreDemoData: restoreDemoData
  };
})(window);
