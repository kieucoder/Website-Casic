/* ============================================================================
   CASIC — SHARED EVENT STORE (assets/js/data/event-store.js)
   - Unified CRUD + Status + Deletion Preservation + Public Visibility Rules
   - Enforces Section VI: Events with registrations CANNOT be deleted!
   - Hidden / Inactive / Archived events are excluded from public pages &
     strictly blocked from new registrations.
   ============================================================================ */

(function (global) {
  'use strict';

  var Storage = global.CASIC_STORAGE_SERVICE;
  var Factory = global.CASIC_DATA_STORE;
  if (!Storage || !Factory) return;

  var HIDDEN_STATUSES = ['hidden', 'inactive', 'archived'];

  function parseEventEndTimestamp(ev) {
    if (!ev) return NaN;
    var startStr = String(ev.date || '').trim();
    var endStr = String(ev.endDate || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(endStr) || (startStr && endStr < startStr)) {
      endStr = /^\d{4}-\d{2}-\d{2}$/.test(startStr) ? startStr : '';
    }
    if (!endStr) return NaN;
    var timeStr = String(ev.time || ev.timeRange || '').trim();
    var times = timeStr.match(/(\d{1,2}:\d{2})/g) || [];
    var endTime = times.length >= 2 ? times[1].padStart(5, '0') : '23:59';
    return Date.parse(endStr + 'T' + endTime + ':00+07:00');
  }

  function isEventExpired(ev, nowMs) {
    var endMs = parseEventEndTimestamp(ev);
    if (isNaN(endMs)) return false;
    var now = typeof nowMs === 'number' ? nowMs : Date.now();
    return now >= endMs;
  }

  /**
   * Automatically transitions any upcoming/ongoing event whose endDate + endTime
   * has passed into status = 'ended' ("Đã kết thúc") and persists + broadcasts sync.
   */
  function syncExpiredEvents(opts) {
    var o = opts || {};
    var nowMs = typeof o.nowMs === 'number' ? o.nowMs : Date.now();
    var db = Storage.readDb();
    if (!db || !Array.isArray(db.events) || !db.events.length) return 0;

    var updatedCount = 0;
    var updatedTitles = [];
    db.events.forEach(function (ev) {
      if (!ev) return;
      var st = String(ev.status || 'upcoming').toLowerCase();
      if (HIDDEN_STATUSES.indexOf(st) !== -1 || st === 'ended') return;
      if (isEventExpired(ev, nowMs)) {
        ev.status = 'ended';
        ev.autoEndedAt = new Date(nowMs).toISOString();
        updatedCount += 1;
        updatedTitles.push(ev.title || ev.code || ev.id);
      }
    });

    if (updatedCount > 0) {
      Storage.writeDb(db, {
        collection: 'events',
        moduleLabel: 'Quản lý sự kiện',
        actionDetail: 'Tự động cập nhật trạng thái Đã kết thúc cho ' + updatedCount + ' sự kiện (' + updatedTitles.slice(0, 3).join(', ') + ')',
        silent: Boolean(o.silent)
      });
    }
    return updatedCount;
  }

  function isPublicVisible(ev) {
    if (!ev) return false;
    var st = String(ev.status || 'upcoming').toLowerCase();
    return HIDDEN_STATUSES.indexOf(st) === -1;
  }

  function isRegisterable(ev) {
    if (!ev) return { ok: false, reason: 'Sự kiện không tồn tại.' };
    var st = String(ev.status || 'upcoming').toLowerCase();
    if (st === 'hidden') return { ok: false, reason: 'Sự kiện hiện đang được ẩn và không tiếp nhận đăng ký.' };
    if (st === 'inactive' || st === 'archived') return { ok: false, reason: 'Sự kiện đã ngừng hoạt động và không còn tiếp nhận đăng ký mới.' };
    if (st === 'ended' || isEventExpired(ev)) return { ok: false, reason: 'Sự kiện đã kết thúc.' };
    return { ok: true };
  }

  function countEventRegistrations(ev, db) {
    if (!ev) return 0;
    var seen = new Set();
    var count = 0;
    var slugLower = String(ev.slug || '').toLowerCase();

    var admRegs = (db && Array.isArray(db.eventRegistrations)) ? db.eventRegistrations : [];
    admRegs.forEach(function (r) {
      if (!r) return;
      if (r.eventId === ev.id || (slugLower && String(r.eventSlug || '').toLowerCase() === slugLower)) {
        seen.add(String(r.code || r.id));
        count += 1;
      }
    });

    var pubRegs = Storage.readPublicList(Storage.PUB_KEYS.eventRegs);
    pubRegs.forEach(function (r) {
      if (!r) return;
      var codeKey = String(r.ticket_code || r.registration_code || r.id || '');
      if (seen.has(codeKey)) return;
      if (
        (r.event_id && r.event_id === ev.id) ||
        (slugLower && String(r.event_slug || '').toLowerCase() === slugLower)
      ) {
        count += 1;
      }
    });

    return count;
  }

  var store = Factory.createStore({
    collection: 'events',
    prefix: 'evt',
    moduleLabel: 'Quản lý sự kiện',
    matchBySlug: true,
    matchByCode: true,
    isPublicVisible: isPublicVisible,
    validate: function (data) {
      if (!String(data.title || '').trim()) return { ok: false, message: 'Vui lòng nhập Tên sự kiện.' };
      if (!String(data.date || '').trim()) return { ok: false, message: 'Vui lòng chọn Ngày tổ chức.' };
      if (!String(data.location || '').trim()) return { ok: false, message: 'Vui lòng nhập Địa điểm tổ chức.' };
      return { ok: true };
    },
    prepareCreate: function (data, db) {
      var list = Array.isArray(db.events) ? db.events : [];
      var slugBase = Storage.slugifyVN(data.slug || data.title);
      var slug = slugBase;
      var n = 2;
      while (list.some(function (e) { return e && String(e.slug || '').toLowerCase() === slug; })) {
        slug = slugBase + '-' + n;
        n += 1;
      }
      return Object.assign({
        code: data.code || Storage.generateSequentialCode('SK', new Date().getFullYear(), list, 2),
        slug: slug,
        category: data.category || 'Sự kiện CASIC',
        time: data.time || data.timeRange || '08:00 – 11:30',
        capacity: parseInt(data.capacity, 10) || 100,
        isFeatured: typeof data.isFeatured === 'boolean' ? data.isFeatured : true,
        status: data.status || 'upcoming'
      }, data, { slug: slug });
    },
    canDelete: function (ev, db) {
      var refCount = countEventRegistrations(ev, db);
      if (refCount > 0) {
        return {
          ok: false,
          blocked: true,
          refCount: refCount,
          suggestedStatus: 'hidden',
          reason: 'Không thể xóa sự kiện "' + ev.title + '" vì đã có ' + refCount + ' lượt đăng ký tham gia. Vui lòng chuyển sang trạng thái "Đang ẩn" hoặc "Ngừng hoạt động" để bảo toàn lịch sử.'
        };
      }
      return { ok: true, blocked: false, refCount: 0 };
    }
  });

  store.isPublicVisible = isPublicVisible;
  store.isRegisterable = isRegisterable;
  store.isEventExpired = isEventExpired;
  store.parseEventEndTimestamp = parseEventEndTimestamp;
  store.syncExpiredEvents = syncExpiredEvents;
  store.countRegistrations = function (ev) {
    return countEventRegistrations(ev, Storage.readDb());
  };

  // Run immediately on boot & every 60 seconds so events auto-end on schedule
  syncExpiredEvents({ silent: true });
  if (typeof global.setInterval === 'function') {
    global.setInterval(function () {
      syncExpiredEvents();
    }, 60000);
  }

  global.CASIC_EVENT_STORE = store;
})(window);
