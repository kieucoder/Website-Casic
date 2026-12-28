/* ============================================================================
   CASIC — UNIFIED NOTIFICATION STORE (assets/js/data/notification-store.js)
   Single Source of Truth shared between CASIC ADMIN and Public Website
   (Header Bell, thong-bao.html, chi-tiet-thong-bao.html).
   - Canonical schema: id, code, title, summary, content, contentHtml, image,
     category, type, priority, audience (PUBLIC|PRIVATE), recipient,
     recipientUserIds, status (draft|published|withdrawn|hidden|internal),
     isPinned, attachments, relatedUrl, createdAt, updatedAt, publishedAt,
     startAt, endAt, createdBy, source.
   - Enforces lifecycle:
     * draft / withdrawn / hidden / internal -> NEVER visible on public site
     * published -> visible only when startAt <= now (if set) and endAt >= now (if set)
     * PUBLIC -> visible to everyone
     * PRIVATE -> visible ONLY to targeted authenticated user(s)
   - Preserves stable ID across edits (never duplicates or resets read-state).
   ============================================================================ */

(function (global) {
  'use strict';

  var Storage = global.CASIC_STORAGE_SERVICE;
  var Factory = global.CASIC_DATA_STORE;
  if (!Storage || !Factory) return;

  function mapAdminTypeToPublicCategory(type) {
    var s = Storage.slugifyVN(type || '');
    if (s.indexOf('su-kien') !== -1) return 'su-kien';
    if (s.indexOf('tin-tuc') !== -1 || s.indexOf('hoat-dong') !== -1) return 'tin-tuc';
    if (s.indexOf('dat-phong') !== -1 || s.indexOf('doi-lich') !== -1 || s.indexOf('huy-lich') !== -1 || s.indexOf('tu-van') !== -1 || s.indexOf('lich-hen') !== -1) return 'lich-hen';
    if (s.indexOf('cong-nghe') !== -1) return 'cong-nghe';
    return 'casic';
  }

  function normalizeStatus(rawStatus, recipient) {
    var st = String(rawStatus || '').trim().toLowerCase();
    if (st === 'withdrawn' || st === 'revoked') return 'withdrawn';
    if (st === 'draft') return 'draft';
    if (st === 'hidden' || st === 'inactive') return 'hidden';
    if (st === 'internal') return 'internal';
    if (st === 'published' || st === 'active') return 'published';
    return String(recipient || '').toLowerCase().indexOf('tất cả') !== -1 ? 'published' : 'internal';
  }

  function normalizeAudience(n) {
    var aud = String((n && n.audience) || '').trim().toUpperCase();
    if (aud === 'PUBLIC' || aud === 'PRIVATE') return aud;
    if (n && Array.isArray(n.recipientUserIds) && n.recipientUserIds.length > 0) return 'PRIVATE';
    var rec = String((n && n.recipient) || '').trim().toLowerCase();
    if (!rec || rec.indexOf('tất cả') !== -1 || rec === 'public' || rec === 'công khai') return 'PUBLIC';
    return 'PRIVATE';
  }

  function normalizePriority(raw) {
    var p = String(raw || 'normal').trim().toLowerCase();
    if (p === 'urgent' || p === 'high' || p === 'important' || p === 'quan-trong' || p === 'khan-cap') {
      return p === 'urgent' || p === 'khan-cap' ? 'urgent' : 'important';
    }
    return 'normal';
  }

  function parseTimeMs(val) {
    if (!val) return null;
    var s = String(val).trim();
    if (!s) return null;
    // Support YYYY-MM-DD (end of day for endAt is handled by caller)
    var t = Date.parse(s);
    return isNaN(t) ? null : t;
  }

  function isWithinDisplayWindow(n, nowMs) {
    var now = typeof nowMs === 'number' ? nowMs : Date.now();
    var startRaw = n.startAt || n.publishedAt || '';
    if (startRaw) {
      var stMs = parseTimeMs(startRaw);
      // Only gate future scheduled startAt (not historical publishedAt)
      if (n.startAt && stMs !== null && stMs > now) return false;
      if (!n.startAt && n.publishedAt && stMs !== null && stMs > now + 60000) return false;
    }
    if (n.endAt) {
      var endStr = String(n.endAt).trim();
      var endMs = /^\d{4}-\d{2}-\d{2}$/.test(endStr)
        ? Date.parse(endStr + 'T23:59:59+07:00')
        : parseTimeMs(endStr);
      if (endMs !== null && endMs < now) return false;
    }
    return true;
  }

  function matchesUserAudience(n, activeUser) {
    var aud = normalizeAudience(n);
    if (aud === 'PUBLIC') return true;
    if (!activeUser || (!activeUser.id && !activeUser.email && !activeUser.username)) return false;

    var uid = String(activeUser.id || '').trim().toLowerCase();
    var uEmail = String(activeUser.email || '').trim().toLowerCase();
    var uName = String(activeUser.username || '').trim().toLowerCase();
    var uFull = String(activeUser.fullName || '').trim().toLowerCase();

    var idList = Array.isArray(n.recipientUserIds) ? n.recipientUserIds : [];
    if (idList.some(function (x) {
      var v = String(x || '').trim().toLowerCase();
      return v && (v === uid || v === uEmail || v === uName);
    })) {
      return true;
    }

    var recRaw = String(n.recipient || '').trim().toLowerCase();
    if (!recRaw) return false;
    if (uid && recRaw === uid) return true;
    if (uEmail && recRaw.indexOf(uEmail) !== -1) return true;
    if (uName && (recRaw === uName || recRaw === '@' + uName)) return true;
    if (uFull && recRaw === uFull) return true;
    return false;
  }

  function isPublicVisible(n, opts) {
    if (!n) return false;
    var o = opts || {};
    var st = normalizeStatus(n.status, n.recipient);
    if (st !== 'published') return false;
    if (!isWithinDisplayWindow(n, o.nowMs)) return false;
    if (!o.ignoreAudience && !matchesUserAudience(n, o.activeUser || null)) return false;
    return true;
  }

  function normalizeNotificationRecord(n, existing) {
    var nowIso = new Date().toISOString();
    var prev = existing || {};
    var title = String(n.title !== undefined ? n.title : (prev.title || '')).trim();
    var contentPlain = String(n.content !== undefined ? n.content : (prev.content || prev.body || '')).trim();
    var summary = String(n.summary !== undefined ? n.summary : (prev.summary || '')).trim();
    if (!summary && contentPlain) {
      summary = contentPlain.replace(/\s+/g, ' ').slice(0, 220);
    }
    var status = normalizeStatus(n.status !== undefined ? n.status : prev.status, n.recipient !== undefined ? n.recipient : prev.recipient);
    var audience = normalizeAudience(Object.assign({}, prev, n));
    var priority = normalizePriority(n.priority !== undefined ? n.priority : prev.priority);
    var type = String(n.type !== undefined ? n.type : (prev.type || 'Hệ thống')).trim();
    var category = n.category || mapAdminTypeToPublicCategory(type);

    return Object.assign({}, prev, n, {
      code: n.code || prev.code || '',
      title: title,
      summary: summary,
      content: contentPlain,
      contentHtml: n.contentHtml !== undefined ? n.contentHtml : (prev.contentHtml || ''),
      type: type,
      category: category,
      priority: priority,
      audience: audience,
      recipient: n.recipient !== undefined ? String(n.recipient).trim() : (prev.recipient || (audience === 'PUBLIC' ? 'Tất cả người dùng' : '')),
      recipientUserIds: Array.isArray(n.recipientUserIds) ? n.recipientUserIds.filter(Boolean) : (Array.isArray(prev.recipientUserIds) ? prev.recipientUserIds : []),
      status: status,
      isPinned: Boolean(n.isPinned !== undefined ? n.isPinned : (prev.isPinned || prev.featured)),
      featured: Boolean(n.isPinned !== undefined ? n.isPinned : (n.featured !== undefined ? n.featured : (prev.isPinned || prev.featured))),
      attachments: Array.isArray(n.attachments) ? n.attachments : (Array.isArray(prev.attachments) ? prev.attachments : []),
      relatedUrl: String(n.relatedUrl !== undefined ? n.relatedUrl : (prev.relatedUrl || prev.relatedArticleUrl || '')).trim(),
      publishedAt: n.publishedAt || prev.publishedAt || (status === 'published' ? (n.sentAt || prev.sentAt || nowIso) : ''),
      sentAt: n.sentAt || prev.sentAt || n.publishedAt || prev.publishedAt || nowIso,
      startAt: n.startAt !== undefined ? String(n.startAt || '').trim() : (prev.startAt || ''),
      endAt: n.endAt !== undefined ? String(n.endAt || '').trim() : (prev.endAt || ''),
      createdBy: n.createdBy || prev.createdBy || 'CASIC Administrator',
      source: n.source || prev.source || 'admin'
    });
  }

  function toPublicNotificationItem(n) {
    var pubRaw = n.publishedAt || n.sentAt || n.createdAt || new Date().toISOString();
    var dt = new Date(pubRaw);
    if (isNaN(dt.getTime())) dt = new Date();
    var p = function (v) { return String(v).padStart(2, '0'); };
    var slug = n.slug || ('tb-' + Storage.slugifyVN(n.title || n.id) + '-' + String(n.id).slice(-4));
    var rawImg = (n.image && String(n.image).indexOf('idb:') !== 0)
      ? String(n.image).replace(/^(\.\.\/)+/, '')
      : 'image/hubs/01-casic-hub.jpg';
    if (rawImg.indexOf('uploads/') === 0 && global.CASIC_MEDIA_STORE && typeof global.CASIC_MEDIA_STORE.resolveRelativePath === 'function') {
      rawImg = global.CASIC_MEDIA_STORE.resolveRelativePath(rawImg, false);
    }
    var prio = normalizePriority(n.priority);
    var aud = normalizeAudience(n);
    var pinned = Boolean(n.isPinned || n.featured);
    var summaryText = String(n.summary || '').trim() || String(n.content || n.body || '').replace(/\s+/g, ' ').slice(0, 220);

    return {
      id: String(n.id),
      adminId: String(n.id),
      code: n.code || '',
      slug: slug,
      category: n.category || mapAdminTypeToPublicCategory(n.type),
      typeLabel: n.type || 'Thông báo CASIC',
      priority: prio,
      isImportant: prio === 'important' || prio === 'urgent',
      isPinned: pinned,
      featured: pinned,
      audience: aud,
      recipient: n.recipient || (aud === 'PUBLIC' ? 'Tất cả người dùng' : ''),
      recipientUserIds: Array.isArray(n.recipientUserIds) ? n.recipientUserIds.slice() : [],
      status: normalizeStatus(n.status, n.recipient),
      defaultUnread: true,
      title: n.title || 'Thông báo từ CASIC',
      summary: summaryText,
      publishedAt: dt.toISOString(),
      startAt: n.startAt || '',
      endAt: n.endAt || '',
      displayDate: p(dt.getDate()) + '/' + p(dt.getMonth() + 1) + '/' + dt.getFullYear(),
      displayTime: p(dt.getHours()) + ':' + p(dt.getMinutes()),
      period: 'q4-2026',
      location: n.location || 'TP. Cần Thơ',
      sourceLabel: n.sourceLabel || n.createdBy || 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
      image: rawImg,
      imageMediaKey: n.imageMediaKey || (String(n.image || '').indexOf('idb:') === 0 ? n.image : ''),
      contentHtml: n.contentHtml || '',
      content: String(n.content || n.body || '').split(/\n+/).filter(Boolean),
      highlights: Array.isArray(n.highlights) && n.highlights.length
        ? n.highlights
        : (n.type ? ['Phân loại: ' + n.type, 'Đối tượng nhận: ' + (aud === 'PUBLIC' ? 'Công khai (Tất cả người dùng)' : (n.recipient || 'Cá nhân'))] : []),
      gallery: Array.isArray(n.gallery) ? n.gallery : [],
      attachments: Array.isArray(n.attachments) ? n.attachments : [],
      relatedUrl: n.relatedUrl || n.relatedArticleUrl || '',
      relatedArticleUrl: n.relatedUrl || n.relatedArticleUrl || '',
      createdAt: n.createdAt || dt.toISOString(),
      updatedAt: n.updatedAt || dt.toISOString(),
      source: n.source || 'admin',
      fromAdmin: true
    };
  }

  var store = Factory.createStore({
    collection: 'notifications',
    prefix: 'ntf',
    moduleLabel: 'Quản lý thông báo',
    isPublicVisible: function (n) { return isPublicVisible(n, { ignoreAudience: true }); },
    validate: function (data) {
      if (!String(data.title || '').trim()) return { ok: false, message: 'Vui lòng nhập Tiêu đề thông báo.' };
      if (!String(data.content || '').trim()) return { ok: false, message: 'Vui lòng nhập Nội dung thông báo.' };
      return { ok: true };
    },
    prepareCreate: function (data) {
      return normalizeNotificationRecord(data, null);
    },
    prepareUpdate: function (data, existing) {
      return normalizeNotificationRecord(data, existing);
    }
  });

  store.isPublicVisible = isPublicVisible;
  store.normalizeStatus = normalizeStatus;
  store.normalizeAudience = normalizeAudience;
  store.normalizePriority = normalizePriority;
  store.normalizeNotificationRecord = normalizeNotificationRecord;
  store.isWithinDisplayWindow = isWithinDisplayWindow;
  store.matchesUserAudience = matchesUserAudience;
  store.mapAdminTypeToPublicCategory = mapAdminTypeToPublicCategory;
  store.toPublicNotificationItem = toPublicNotificationItem;

  store.getPublicFeedItems = function (opts) {
    var o = opts || {};
    var all = store.getAll();
    return all
      .filter(function (n) { return isPublicVisible(n, o); })
      .map(toPublicNotificationItem);
  };

  global.CASIC_NOTIFICATION_STORE = store;
})(window);
