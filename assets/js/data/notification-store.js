/* ============================================================================
   CASIC — SHARED NOTIFICATION STORE (assets/js/data/notification-store.js)
   - Synchronizes Admin-published announcements with the public Header Bell,
     unread badge counter, thong-bao.html, and chi-tiet-thong-bao.html.
   - Hidden / Draft / Internal notifications are excluded from the public feed.
   ============================================================================ */

(function (global) {
  'use strict';

  var Storage = global.CASIC_STORAGE_SERVICE;
  var Factory = global.CASIC_DATA_STORE;
  if (!Storage || !Factory) return;

  function mapAdminTypeToPublicCategory(type) {
    var s = Storage.slugifyVN(type || '');
    if (s.indexOf('su-kien') !== -1) return 'su-kien';
    if (s.indexOf('dat-phong') !== -1 || s.indexOf('doi-lich') !== -1 || s.indexOf('huy-lich') !== -1) return 'hoat-dong';
    if (s.indexOf('tu-van') !== -1) return 'hop-tac';
    if (s.indexOf('cong-nghe') !== -1) return 'cong-nghe';
    return 'casic';
  }

  function isPublicVisible(n) {
    if (!n) return false;
    var st = String(n.status || '').toLowerCase();
    if (st === 'hidden' || st === 'draft' || st === 'inactive' || st === 'internal') return false;
    if (st === 'published') return true;
    // Legacy compatibility: announcements addressed to "Tất cả người dùng"
    return String(n.recipient || '').toLowerCase().indexOf('tất cả') !== -1;
  }

  function toPublicNotificationItem(n) {
    var dt = new Date(n.sentAt || n.createdAt || Date.now());
    if (isNaN(dt.getTime())) dt = new Date();
    var p = function (v) { return String(v).padStart(2, '0'); };
    var slug = n.slug || ('tb-' + Storage.slugifyVN(n.title || n.id) + '-' + String(n.id).slice(-4));
    return {
      id: 'adm-pub-' + n.id,
      adminId: n.id,
      slug: slug,
      category: mapAdminTypeToPublicCategory(n.type),
      featured: Boolean(n.featured),
      defaultUnread: true,
      title: n.title || 'Thông báo từ CASIC',
      summary: n.content || n.body || '',
      publishedAt: dt.toISOString(),
      displayDate: p(dt.getDate()) + '/' + p(dt.getMonth() + 1) + '/' + dt.getFullYear(),
      displayTime: p(dt.getHours()) + ':' + p(dt.getMinutes()),
      period: 'q4-2026',
      location: n.location || 'TP. Cần Thơ',
      sourceLabel: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
      image: (n.image && String(n.image).indexOf('idb:') !== 0) ? n.image : 'image/hubs/01-casic-hub.jpg',
      imageMediaKey: n.imageMediaKey || (String(n.image || '').indexOf('idb:') === 0 ? n.image : ''),
      content: String(n.content || n.body || '').split(/\n+/).filter(Boolean),
      highlights: n.type ? ['Phân loại: ' + n.type, 'Đối tượng nhận: ' + (n.recipient || 'Tất cả người dùng')] : [],
      gallery: [],
      attachments: [],
      fromAdmin: true
    };
  }

  var store = Factory.createStore({
    collection: 'notifications',
    prefix: 'ntf',
    moduleLabel: 'Quản lý thông báo',
    isPublicVisible: isPublicVisible,
    validate: function (data) {
      if (!String(data.title || '').trim()) return { ok: false, message: 'Vui lòng nhập Tiêu đề thông báo.' };
      if (!String(data.content || '').trim()) return { ok: false, message: 'Vui lòng nhập Nội dung thông báo.' };
      return { ok: true };
    },
    prepareCreate: function (data) {
      return Object.assign({
        recipient: data.recipient || 'Tất cả người dùng',
        type: data.type || 'Hệ thống',
        status: data.status || 'published',
        isRead: Boolean(data.isRead),
        sentAt: data.sentAt || new Date().toISOString()
      }, data);
    }
  });

  store.isPublicVisible = isPublicVisible;
  store.mapAdminTypeToPublicCategory = mapAdminTypeToPublicCategory;
  store.getPublicFeedItems = function () {
    return store.getPublicVisible().map(toPublicNotificationItem);
  };

  global.CASIC_NOTIFICATION_STORE = store;
})(window);
