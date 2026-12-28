/* ============================================================================
   CASIC FRONTEND — REAL-TIME EVENTS SYNC ADAPTER
   File: assets/js/frontend/frontend-events.js
   - Merges Admin events (CASIC_EVENT_STORE) with verified SEED_EVENTS
   - Reflects Admin Add / Edit / Image Upload / Hide / Deactivate immediately
   - Blocks registration for hidden / inactive / archived / ended events
   - Writes public registrations cleanly so CASIC ADMIN sees them immediately
   ============================================================================ */

(function (global) {
  'use strict';

  var Storage = global.CASIC_STORAGE_SERVICE;
  var EventStore = global.CASIC_EVENT_STORE;

  var HIDDEN_STATUSES = ['hidden', 'inactive', 'archived'];

  function parseStartEndFromAdmin(ae) {
    var dateStr = String((ae && ae.date) || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      var future = new Date();
      future.setDate(future.getDate() + 10);
      dateStr = future.toISOString().slice(0, 10);
    }
    var endDateStr = String((ae && ae.endDate) || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(endDateStr) || endDateStr < dateStr) {
      endDateStr = dateStr;
    }
    var timeStr = String((ae && (ae.time || ae.timeRange)) || '08:00 – 17:00');
    var times = timeStr.match(/(\d{1,2}:\d{2})/g) || [];
    var sTime = times[0] ? times[0].padStart(5, '0') : '08:00';
    var eTime = times[1] ? times[1].padStart(5, '0') : '17:00';

    var startIso = dateStr + 'T' + sTime + ':00+07:00';
    var endIso = endDateStr + 'T' + eTime + ':00+07:00';
    var st = String((ae && ae.status) || 'upcoming').toLowerCase();
    var nowMs = Date.now();
    // Respect actual endDate/time so passed events automatically become 'ended';
    // only shift to past if Admin manually marked a future event as 'ended'.
    if (st === 'ended' && Date.parse(endIso) > nowMs) {
      var prevWeek = new Date(nowMs - 7 * 86400000);
      var prevIso = prevWeek.toISOString().slice(0, 10);
      startIso = prevIso + 'T' + sTime + ':00+07:00';
      endIso = prevIso + 'T' + eTime + ':00+07:00';
    }
    return { start_at: startIso, end_at: endIso, registration_deadline: endIso };
  }

  function adminToPublicEvent(ae, idx, regCountMap) {
    var dates = parseStartEndFromAdmin(ae);
    var slug = String(ae.slug || (Storage ? Storage.slugifyVN(ae.title) : ('su-kien-' + idx)));
    var hasIdb = Boolean(ae.imageMediaKey || String(ae.image || '').indexOf('idb:') === 0);
    var coverImg = (ae.image && String(ae.image).indexOf('idb:') !== 0) ? ae.image : 'image/hubs/05-casic-complex.png';
    if (String(coverImg).indexOf('uploads/') === 0 && global.CASIC_MEDIA_STORE && typeof global.CASIC_MEDIA_STORE.resolveRelativePath === 'function') {
      coverImg = global.CASIC_MEDIA_STORE.resolveRelativePath(coverImg, false);
    }
    var mediaKey = ae.imageMediaKey || (String(ae.image || '').indexOf('idb:') === 0 ? ae.image : '');
    var st = String(ae.status || 'upcoming').toLowerCase();
    if (HIDDEN_STATUSES.indexOf(st) === -1 && Date.parse(dates.end_at) <= Date.now()) {
      st = 'ended';
    }
    var isHidden = HIDDEN_STATUSES.indexOf(st) !== -1;

    return {
      id: ae.id,
      adminId: ae.id,
      code: ae.code || '',
      slug: slug,
      title: ae.title || 'Sự kiện CASIC',
      short_title: ae.short_title || ae.title || 'Sự kiện CASIC',
      summary: ae.shortDescription || ae.description || 'Sự kiện thuộc hệ sinh thái khởi nghiệp và đổi mới sáng tạo TP. Cần Thơ (CASIC).',
      description: ae.description || 'Sự kiện thuộc hệ sinh thái khởi nghiệp và đổi mới sáng tạo TP. Cần Thơ (CASIC).',
      type: ae.category || 'Sự kiện CASIC',
      mode: ae.mode || 'offline',
      start_at: dates.start_at,
      end_at: dates.end_at,
      registration_deadline: dates.registration_deadline,
      venue_name: ae.location || 'CASIC TP. Cần Thơ',
      venue_address: ae.location || 'TP. Cần Thơ',
      capacity: parseInt(ae.capacity, 10) || 100,
      registered_count: (regCountMap && regCountMap[ae.id]) || 0,
      scale_label: (ae.capacity ? (ae.capacity + ' đại biểu') : 'Theo kế hoạch'),
      scale_note: ae.category || 'Hệ sinh thái ĐMST',
      is_featured: typeof ae.isFeatured === 'boolean' ? ae.isFeatured : true,
      cover_image: coverImg,
      cover_media_key: hasIdb ? mediaKey : '',
      status: isHidden ? st : 'published',
      adminStatus: st,
      organizer: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
      co_organizer: 'Trực thuộc Sở Khoa học và Công nghệ TP. Cần Thơ',
      support_phone: '02923 824 031',
      support_email: 'casic@cantho.gov.vn',
      tags: ['CASIC', 'ĐMST', 'CanTho'],
      agenda: Array.isArray(ae.agenda) ? ae.agenda : [],
      scheduleDays: Array.isArray(ae.scheduleDays) ? ae.scheduleDays : [],
      fromAdmin: true
    };
  }

  function getMergedEvents(seedEvents, opts) {
    if (EventStore && typeof EventStore.syncExpiredEvents === 'function') {
      EventStore.syncExpiredEvents({ silent: true });
    }
    var o = opts || {};
    var includeHidden = Boolean(o.includeHidden);
    var db = Storage ? Storage.readDb() : null;
    var adminEvents = (db && Array.isArray(db.events)) ? db.events : [];
    var admRegs = (db && Array.isArray(db.eventRegistrations)) ? db.eventRegistrations : [];
    var localRegs = Storage ? Storage.readPublicList(Storage.PUB_KEYS.eventRegs) : [];

    var regCountByEventId = {};
    admRegs.forEach(function (r) {
      if (r && r.eventId && r.status !== 'canceled') {
        regCountByEventId[r.eventId] = (regCountByEventId[r.eventId] || 0) + 1;
      }
    });

    var bySlug = {};
    adminEvents.forEach(function (ae) {
      if (ae && ae.slug) bySlug[String(ae.slug).toLowerCase()] = ae;
    });

    var matchedAdminIds = new Set();
    var merged = [];

    // 1. Hydrate SEED_EVENTS with Admin overrides (respecting Admin Hide & Delete tombstones!)
    (seedEvents || []).forEach(function (ev) {
      var slugLower = String(ev.slug || '').toLowerCase();
      if (db && Storage && Storage.isDeletedInDb && Storage.isDeletedInDb(db, 'events', ev)) {
        return;
      }
      var adm = bySlug[slugLower] || null;
      var extraLocal = localRegs.filter(function (t) {
        return t && String(t.event_slug || '').toLowerCase() === slugLower && t._localOnly;
      }).length;

      if (adm) {
        matchedAdminIds.add(adm.id);
        var admStatus = String(adm.status || 'upcoming').toLowerCase();
        var isHidden = HIDDEN_STATUSES.indexOf(admStatus) !== -1;
        if (isHidden && !includeHidden) return;

        var dates = parseStartEndFromAdmin(adm);
        var hasIdb = Boolean(adm.imageMediaKey || String(adm.image || '').indexOf('idb:') === 0);
        var mediaKey = adm.imageMediaKey || (String(adm.image || '').indexOf('idb:') === 0 ? adm.image : '');
        var patch = {
          adminId: adm.id,
          code: adm.code || ev.code || '',
          title: adm.title || ev.title,
          short_title: adm.title || ev.short_title || ev.title,
          type: adm.category || ev.type,
          venue_name: adm.location || ev.venue_name,
          venue_address: adm.location || ev.venue_address,
          capacity: parseInt(adm.capacity, 10) || ev.capacity,
          summary: adm.shortDescription || adm.description || ev.summary,
          description: adm.description || ev.description,
          start_at: dates.start_at,
          end_at: dates.end_at,
          registration_deadline: dates.registration_deadline,
          is_featured: typeof adm.isFeatured === 'boolean' ? adm.isFeatured : ev.is_featured,
          scheduleDays: Array.isArray(adm.scheduleDays) ? adm.scheduleDays : (Array.isArray(ev.scheduleDays) ? ev.scheduleDays : []),
          registered_count: Math.max((typeof ev.registered_count === 'number' ? ev.registered_count : 0) + extraLocal, regCountByEventId[adm.id] || 0),
          status: isHidden ? admStatus : 'published',
          adminStatus: admStatus
        };
        if (hasIdb) {
          patch.cover_media_key = mediaKey;
        } else {
          patch.cover_media_key = '';
        }
        if (adm.image && String(adm.image).indexOf('idb:') !== 0) {
          patch.cover_image = adm.image;
        }
        merged.push(Object.assign({}, ev, patch));
      } else if (!db || db.eventsSeedSource !== 'casic-vn-20261215') {
        merged.push(Object.assign({}, ev, {
          registered_count: (typeof ev.registered_count === 'number' ? ev.registered_count : 0) + extraLocal
        }));
      }
    });

    // 2. Prepend newly created Admin events so they appear immediately on Website!
    var adminNewItems = [];
    adminEvents.forEach(function (ae, idx) {
      if (!ae || matchedAdminIds.has(ae.id)) return;
      var st = String(ae.status || 'upcoming').toLowerCase();
      if (HIDDEN_STATUSES.indexOf(st) !== -1 && !includeHidden) return;
      adminNewItems.push(adminToPublicEvent(ae, idx, regCountByEventId));
    });

    return adminNewItems.concat(merged);
  }

  function checkCanRegister(slugOrId) {
    if (!slugOrId) return { ok: true };
    var target = String(slugOrId).trim().toLowerCase();
    var db = Storage ? Storage.readDb() : null;
    if (db && Array.isArray(db.events)) {
      var found = db.events.find(function (e) {
        return e && (String(e.id).toLowerCase() === target || String(e.slug || '').toLowerCase() === target);
      });
      if (found && EventStore && typeof EventStore.isRegisterable === 'function') {
        return EventStore.isRegisterable(found);
      }
    }
    return { ok: true };
  }

  function recordPublicRegistration(input) {
    var data = input || {};
    var check = checkCanRegister(data.eventId || data.eventSlug || data.event_slug);
    if (!check.ok) {
      return { ok: false, message: check.reason || 'Sự kiện hiện không tiếp nhận đăng ký.' };
    }

    var nowIso = new Date().toISOString();
    var activeUser = null;
    try {
      if (global.CASIC_AUTH_SESSION && typeof global.CASIC_AUTH_SESSION.getSession === 'function') {
        activeUser = global.CASIC_AUTH_SESSION.getSession();
      }
    } catch (_) {}

    var db = Storage ? Storage.readDb() : null;
    var matchedEv = null;
    if (db && Array.isArray(db.events)) {
      var sl = String(data.eventSlug || data.event_slug || '').toLowerCase();
      matchedEv = db.events.find(function (e) {
        return e && ((data.eventId && e.id === data.eventId) || (sl && String(e.slug || '').toLowerCase() === sl));
      }) || null;
    }

    var regCode = data.code || data.ticket_code || (Storage
      ? Storage.generateSequentialCode('EV', new Date().getFullYear(), (db && db.eventRegistrations) || [], 4)
      : ('EV-2026-' + String(Date.now()).slice(-4)));

    if (db && Array.isArray(db.eventRegistrations)) {
      var dup = db.eventRegistrations.find(function (r) {
        return r && r.code && String(r.code).toUpperCase() === String(regCode).toUpperCase();
      });
      if (!dup) {
        var newRec = {
          id: Storage.generateUniqueId('reg-pub', db.eventRegistrations),
          code: regCode,
          userId: data.userId || (activeUser && activeUser.id) || null,
          fullName: data.fullName || data.full_name || '',
          email: data.email || '',
          phone: data.phone || '',
          unit: data.unit || data.organization || '',
          eventId: (matchedEv && matchedEv.id) || data.eventId || '',
          eventSlug: (matchedEv && matchedEv.slug) || data.eventSlug || data.event_slug || '',
          eventTitle: (matchedEv && matchedEv.title) || data.eventTitle || data.event_title || 'Sự kiện CASIC',
          registeredAt: nowIso,
          status: 'pending',
          attendance: 'not_checked_in',
          fromPublicWebsite: true,
          updatedAt: nowIso
        };
        db.eventRegistrations.unshift(newRec);
        Storage.writeDb(db, {
          collection: 'eventRegistrations',
          action: 'create',
          id: newRec.id,
          record: newRec,
          source: 'public'
        });
      }
    } else if (Storage) {
      Storage.notifyChange({ collection: 'eventRegistrations', action: 'create', source: 'public' });
    }

    return { ok: true, code: regCode };
  }

  function subscribe(cb) {
    if (!Storage || typeof cb !== 'function') return function () {};
    var u1 = Storage.subscribe('events', cb);
    var u2 = Storage.subscribe('eventRegistrations', cb);
    return function () { u1(); u2(); };
  }

  global.CASIC_FRONTEND_EVENTS = {
    getMergedEvents: getMergedEvents,
    checkCanRegister: checkCanRegister,
    recordPublicRegistration: recordPublicRegistration,
    subscribe: subscribe
  };
})(window);
