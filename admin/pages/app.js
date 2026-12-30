/* ============================================================================
   CASIC ADMIN — CENTRAL MPA PAGE BOOTSTRAP & ROUTE REGISTRY (admin/pages/app.js)
   - Reads <body data-admin-page="..."> on every standalone HTML page
   - Renders shared Sidebar, Header, multi-level Breadcrumb & active page handler
   - Consumes cross-page Flash Toast notifications automatically after redirects
   - Maintains backward-compatible #hash redirect on index.html
   ============================================================================ */

(function (global) {
  'use strict';

  // Legacy SPA hash -> MPA standalone HTML page mapping
  var HASH_REDIRECTS = {
    dashboard: 'index.html',
    'bookings-rooms': 'bookings.html',
    'bookings-reschedule': 'reschedules.html',
    'bookings-cancel': 'cancellations.html',
    'bookings-calendar': 'room-calendar.html',
    consulting: 'consulting.html',
    events: 'events.html',
    'event-registrations': 'event-registrations.html',
    'facilities-branches': 'rooms.html',
    'facilities-rooms': 'rooms.html',
    users: 'users.html',
    'cms-home': 'cms-home.html',
    'cms-about': 'cms-about.html',
    'cms-news': 'news.html',
    'cms-contact': 'cms-contact.html',
    'cms-media': 'media.html',
    staff: 'staff.html',
    partners: 'partners.html',
    notifications: 'notifications.html',
    contacts: 'contacts.html',
    reports: 'reports.html',
    logs: 'logs.html',
    settings: 'settings.html'
  };

  // Complete MPA Page Registry (title, sidebar active key, breadcrumbs)
  var PAGE_META = {
    dashboard: { title: 'Dashboard', nav: 'dashboard', crumbs: [{ label: 'Dashboard' }] },

    // Đặt phòng
    bookings: { title: 'Quản lý Đặt phòng', nav: 'bookings', crumbs: [{ label: 'Quản lý đặt lịch', href: 'bookings.html' }, { label: 'Đặt phòng' }] },
    'booking-create': { title: 'Tạo lịch đặt phòng mới', nav: 'bookings', crumbs: [{ label: 'Quản lý đặt lịch', href: 'bookings.html' }, { label: 'Đặt phòng', href: 'bookings.html' }, { label: 'Thêm mới' }] },
    'booking-edit': { title: 'Chỉnh sửa lịch đặt phòng', nav: 'bookings', crumbs: [{ label: 'Quản lý đặt lịch', href: 'bookings.html' }, { label: 'Đặt phòng', href: 'bookings.html' }, { label: 'Chỉnh sửa' }] },
    'booking-detail': { title: 'Chi tiết lịch đặt phòng', nav: 'bookings', crumbs: [{ label: 'Quản lý đặt lịch', href: 'bookings.html' }, { label: 'Đặt phòng', href: 'bookings.html' }, { label: 'Chi tiết' }] },
    'booking-delete': { title: 'Xác nhận xóa lịch đặt phòng', nav: 'bookings', crumbs: [{ label: 'Quản lý đặt lịch', href: 'bookings.html' }, { label: 'Đặt phòng', href: 'bookings.html' }, { label: 'Xóa' }] },

    // Đổi lịch
    reschedules: { title: 'Quản lý Đổi lịch', nav: 'reschedules', crumbs: [{ label: 'Quản lý đặt lịch', href: 'bookings.html' }, { label: 'Đổi lịch' }] },
    'reschedule-create': { title: 'Tạo đề xuất đổi lịch', nav: 'reschedules', crumbs: [{ label: 'Đổi lịch', href: 'reschedules.html' }, { label: 'Thêm mới' }] },
    'reschedule-detail': { title: 'Chi tiết & Xử lý Đổi lịch', nav: 'reschedules', crumbs: [{ label: 'Đổi lịch', href: 'reschedules.html' }, { label: 'Chi tiết' }] },
    'reschedule-delete': { title: 'Xác nhận xóa yêu cầu đổi lịch', nav: 'reschedules', crumbs: [{ label: 'Đổi lịch', href: 'reschedules.html' }, { label: 'Xóa' }] },

    // Hủy lịch
    cancellations: { title: 'Quản lý Hủy lịch', nav: 'cancellations', crumbs: [{ label: 'Quản lý đặt lịch', href: 'bookings.html' }, { label: 'Hủy lịch' }] },
    'cancellation-create': { title: 'Tạo yêu cầu hủy lịch', nav: 'cancellations', crumbs: [{ label: 'Hủy lịch', href: 'cancellations.html' }, { label: 'Thêm mới' }] },
    'cancellation-detail': { title: 'Chi tiết & Xử lý Hủy lịch', nav: 'cancellations', crumbs: [{ label: 'Hủy lịch', href: 'cancellations.html' }, { label: 'Chi tiết' }] },
    'cancellation-delete': { title: 'Xác nhận xóa bản ghi hủy lịch', nav: 'cancellations', crumbs: [{ label: 'Hủy lịch', href: 'cancellations.html' }, { label: 'Xóa' }] },

    // Lịch phòng
    'room-calendar': { title: 'Lịch phòng trực quan', nav: 'room-calendar', crumbs: [{ label: 'Quản lý đặt lịch', href: 'bookings.html' }, { label: 'Lịch phòng' }] },

    // Tư vấn chuyên gia
    consulting: { title: 'Quản lý Tư vấn', nav: 'consulting', crumbs: [{ label: 'Quản lý tư vấn' }] },
    'consulting-create': { title: 'Tạo yêu cầu tư vấn mới', nav: 'consulting', crumbs: [{ label: 'Quản lý tư vấn', href: 'consulting.html' }, { label: 'Thêm mới' }] },
    'consulting-edit': { title: 'Chỉnh sửa yêu cầu tư vấn', nav: 'consulting', crumbs: [{ label: 'Quản lý tư vấn', href: 'consulting.html' }, { label: 'Chỉnh sửa' }] },
    'consulting-detail': { title: 'Chi tiết & Xử lý Tư vấn', nav: 'consulting', crumbs: [{ label: 'Quản lý tư vấn', href: 'consulting.html' }, { label: 'Chi tiết' }] },
    'consulting-delete': { title: 'Xác nhận xóa yêu cầu tư vấn', nav: 'consulting', crumbs: [{ label: 'Quản lý tư vấn', href: 'consulting.html' }, { label: 'Xóa' }] },

    // Sự kiện
    events: { title: 'Quản lý Sự kiện', nav: 'events', crumbs: [{ label: 'Quản lý sự kiện' }] },
    'event-create': { title: 'Tạo sự kiện mới', nav: 'events', crumbs: [{ label: 'Quản lý sự kiện', href: 'events.html' }, { label: 'Thêm mới' }] },
    'event-edit': { title: 'Chỉnh sửa sự kiện', nav: 'events', crumbs: [{ label: 'Quản lý sự kiện', href: 'events.html' }, { label: 'Chỉnh sửa' }] },
    'event-detail': { title: 'Chi tiết sự kiện', nav: 'events', crumbs: [{ label: 'Quản lý sự kiện', href: 'events.html' }, { label: 'Chi tiết' }] },
    'event-delete': { title: 'Xác nhận xóa sự kiện', nav: 'events', crumbs: [{ label: 'Quản lý sự kiện', href: 'events.html' }, { label: 'Xóa' }] },

    // Đăng ký tham gia sự kiện
    'event-registrations': { title: 'Đăng ký tham gia sự kiện', nav: 'event-registrations', crumbs: [{ label: 'Quản lý sự kiện', href: 'events.html' }, { label: 'Đăng ký tham gia' }] },
    'event-registration-create': { title: 'Thêm người đăng ký sự kiện', nav: 'event-registrations', crumbs: [{ label: 'Đăng ký tham gia', href: 'event-registrations.html' }, { label: 'Thêm mới' }] },
    'event-registration-edit': { title: 'Chỉnh sửa đăng ký sự kiện', nav: 'event-registrations', crumbs: [{ label: 'Đăng ký tham gia', href: 'event-registrations.html' }, { label: 'Chỉnh sửa' }] },
    'event-registration-detail': { title: 'Chi tiết & Điểm danh đại biểu', nav: 'event-registrations', crumbs: [{ label: 'Đăng ký tham gia', href: 'event-registrations.html' }, { label: 'Chi tiết' }] },
    'event-registration-delete': { title: 'Xác nhận xóa đăng ký sự kiện', nav: 'event-registrations', crumbs: [{ label: 'Đăng ký tham gia', href: 'event-registrations.html' }, { label: 'Xóa' }] },

    // Cơ sở vật chất
    // Phòng họp
    rooms: { title: 'Quản lý Phòng & Không gian', nav: 'rooms', crumbs: [{ label: 'Cơ sở vật chất', href: 'rooms.html' }, { label: 'Quản lý phòng' }] },
    'room-create': { title: 'Thêm phòng mới', nav: 'rooms', crumbs: [{ label: 'Quản lý phòng', href: 'rooms.html' }, { label: 'Thêm mới' }] },
    'room-edit': { title: 'Chỉnh sửa phòng', nav: 'rooms', crumbs: [{ label: 'Quản lý phòng', href: 'rooms.html' }, { label: 'Chỉnh sửa' }] },
    'room-detail': { title: 'Chi tiết phòng & Lịch sử sử dụng', nav: 'rooms', crumbs: [{ label: 'Quản lý phòng', href: 'rooms.html' }, { label: 'Chi tiết' }] },
    'room-delete': { title: 'Xác nhận xóa phòng', nav: 'rooms', crumbs: [{ label: 'Quản lý phòng', href: 'rooms.html' }, { label: 'Xóa' }] },

    // Người dùng
    users: { title: 'Quản lý Người dùng', nav: 'users', crumbs: [{ label: 'Quản lý người dùng' }] },
    'user-create': { title: 'Thêm người dùng mới', nav: 'users', crumbs: [{ label: 'Quản lý người dùng', href: 'users.html' }, { label: 'Thêm mới' }] },
    'user-detail': { title: 'Chi tiết hồ sơ người dùng', nav: 'users', crumbs: [{ label: 'Quản lý người dùng', href: 'users.html' }, { label: 'Chi tiết hồ sơ' }] },
    'user-delete': { title: 'Xác nhận xóa người dùng', nav: 'users', crumbs: [{ label: 'Quản lý người dùng', href: 'users.html' }, { label: 'Xóa' }] },

    // CMS Trang chủ, Về CASIC, Liên hệ
    'cms-home': { title: 'CMS Trang chủ', nav: 'cms-home', crumbs: [{ label: 'Nội dung website', href: 'cms-home.html' }, { label: 'Trang chủ' }] },
    'cms-about': { title: 'CMS Giới thiệu & Về CASIC', nav: 'cms-about', crumbs: [{ label: 'Nội dung website', href: 'cms-home.html' }, { label: 'Giới thiệu & Về CASIC' }] },
    'cms-contact': { title: 'CMS Thông tin Liên hệ', nav: 'cms-contact', crumbs: [{ label: 'Nội dung website', href: 'cms-home.html' }, { label: 'Liên hệ (CMS)' }] },

    // Quản lý nhân sự
    staff: { title: 'Quản lý Nhân sự', nav: 'staff', crumbs: [{ label: 'Quản lý nhân sự' }] },
    'staff-create': { title: 'Thêm nhân sự mới', nav: 'staff', crumbs: [{ label: 'Quản lý nhân sự', href: 'staff.html' }, { label: 'Thêm nhân sự' }] },
    'staff-edit': { title: 'Chỉnh sửa hồ sơ nhân sự', nav: 'staff', crumbs: [{ label: 'Quản lý nhân sự', href: 'staff.html' }, { label: 'Chỉnh sửa hồ sơ' }] },
    'staff-detail': { title: 'Chi tiết hồ sơ nhân sự', nav: 'staff', crumbs: [{ label: 'Quản lý nhân sự', href: 'staff.html' }, { label: 'Hồ sơ nhân sự' }] },
    'staff-delete': { title: 'Xác nhận xóa hồ sơ nhân sự', nav: 'staff', crumbs: [{ label: 'Quản lý nhân sự', href: 'staff.html' }, { label: 'Xóa hồ sơ' }] },

    // Quản lý Tin tức
    news: { title: 'Quản lý Tin tức', nav: 'news', crumbs: [{ label: 'Nội dung website', href: 'news.html' }, { label: 'Quản lý tin tức', href: 'news.html' }, { label: 'Danh sách bài viết' }] },
    'news-create': { title: 'Viết bài mới', nav: 'news', crumbs: [{ label: 'Quản lý tin tức', href: 'news.html' }, { label: 'Viết bài mới' }] },
    'news-edit': { title: 'Chỉnh sửa bài viết', nav: 'news', crumbs: [{ label: 'Quản lý tin tức', href: 'news.html' }, { label: 'Chỉnh sửa bài viết' }] },
    'news-detail': { title: 'Chi tiết bài viết', nav: 'news', crumbs: [{ label: 'Quản lý tin tức', href: 'news.html' }, { label: 'Chi tiết bài viết' }] },
    'news-delete': { title: 'Xác nhận xóa bài viết', nav: 'news', crumbs: [{ label: 'Quản lý tin tức', href: 'news.html' }, { label: 'Xóa bài viết' }] },

    // Thư viện đa phương tiện (Media Library)
    media: { title: 'Thư viện đa phương tiện', nav: 'media', crumbs: [{ label: 'Thư viện đa phương tiện', href: 'media.html' }, { label: 'Tất cả tệp' }] },
    'media-images': { title: 'Quản lý Hình ảnh', nav: 'media-images', crumbs: [{ label: 'Thư viện đa phương tiện', href: 'media.html' }, { label: 'Hình ảnh' }] },
    'media-audio': { title: 'Quản lý Âm thanh', nav: 'media-audio', crumbs: [{ label: 'Thư viện đa phương tiện', href: 'media.html' }, { label: 'Âm thanh' }] },
    'media-videos': { title: 'Quản lý Video', nav: 'media-videos', crumbs: [{ label: 'Thư viện đa phương tiện', href: 'media.html' }, { label: 'Video' }] },
    'media-folders': { title: 'Quản lý Thư mục Media', nav: 'media-folders', crumbs: [{ label: 'Thư viện đa phương tiện', href: 'media.html' }, { label: 'Quản lý thư mục' }] },
    'media-create': { title: 'Thêm hình ảnh / tài liệu', nav: 'media', crumbs: [{ label: 'Thư viện đa phương tiện', href: 'media.html' }, { label: 'Thêm mới' }] },
    'media-edit': { title: 'Chỉnh sửa hình ảnh / tài liệu', nav: 'media', crumbs: [{ label: 'Thư viện đa phương tiện', href: 'media.html' }, { label: 'Chỉnh sửa' }] },
    'media-detail': { title: 'Chi tiết hình ảnh / tài liệu', nav: 'media', crumbs: [{ label: 'Thư viện đa phương tiện', href: 'media.html' }, { label: 'Chi tiết' }] },
    'media-delete': { title: 'Xác nhận xóa hình ảnh / tài liệu', nav: 'media', crumbs: [{ label: 'Thư viện đa phương tiện', href: 'media.html' }, { label: 'Xóa' }] },

    // Đối tác
    partners: { title: 'Quản lý Đối tác CASIC', nav: 'partners', crumbs: [{ label: 'Quản lý đối tác' }] },
    'partner-create': { title: 'Thêm đối tác mới', nav: 'partners', crumbs: [{ label: 'Quản lý đối tác', href: 'partners.html' }, { label: 'Thêm mới' }] },
    'partner-edit': { title: 'Chỉnh sửa đối tác', nav: 'partners', crumbs: [{ label: 'Quản lý đối tác', href: 'partners.html' }, { label: 'Chỉnh sửa' }] },
    'partner-detail': { title: 'Chi tiết đối tác', nav: 'partners', crumbs: [{ label: 'Quản lý đối tác', href: 'partners.html' }, { label: 'Chi tiết' }] },
    'partner-delete': { title: 'Xác nhận xóa đối tác', nav: 'partners', crumbs: [{ label: 'Quản lý đối tác', href: 'partners.html' }, { label: 'Xóa' }] },

    // Thông báo
    notifications: { title: 'Quản lý Thông báo', nav: 'notifications', crumbs: [{ label: 'Quản lý thông báo' }] },
    'notification-create': { title: 'Tạo thông báo mới', nav: 'notifications', crumbs: [{ label: 'Quản lý thông báo', href: 'notifications.html' }, { label: 'Thêm mới' }] },
    'notification-edit': { title: 'Chỉnh sửa thông báo', nav: 'notifications', crumbs: [{ label: 'Quản lý thông báo', href: 'notifications.html' }, { label: 'Chỉnh sửa' }] },
    'notification-detail': { title: 'Chi tiết & Xem trước thông báo', nav: 'notifications', crumbs: [{ label: 'Quản lý thông báo', href: 'notifications.html' }, { label: 'Chi tiết' }] },
    'notification-delete': { title: 'Xác nhận xóa thông báo', nav: 'notifications', crumbs: [{ label: 'Quản lý thông báo', href: 'notifications.html' }, { label: 'Xóa' }] },

    // Liên hệ
    contacts: { title: 'Quản lý Liên hệ', nav: 'contacts', crumbs: [{ label: 'Quản lý liên hệ' }] },
    'contact-create': { title: 'Thêm yêu cầu liên hệ', nav: 'contacts', crumbs: [{ label: 'Quản lý liên hệ', href: 'contacts.html' }, { label: 'Thêm mới' }] },
    'contact-detail': { title: 'Chi tiết & Phản hồi Liên hệ', nav: 'contacts', crumbs: [{ label: 'Quản lý liên hệ', href: 'contacts.html' }, { label: 'Chi tiết' }] },
    'contact-delete': { title: 'Xác nhận xóa yêu cầu liên hệ', nav: 'contacts', crumbs: [{ label: 'Quản lý liên hệ', href: 'contacts.html' }, { label: 'Xóa' }] },

    // Báo cáo, Nhật ký, Cài đặt
    reports: { title: 'Báo cáo thống kê', nav: 'reports', crumbs: [{ label: 'Hệ thống', href: 'reports.html' }, { label: 'Báo cáo' }] },
    logs: { title: 'Nhật ký hoạt động', nav: 'logs', crumbs: [{ label: 'Hệ thống', href: 'reports.html' }, { label: 'Nhật ký' }] },
    settings: { title: 'Cài đặt hệ thống', nav: 'settings', crumbs: [{ label: 'Hệ thống', href: 'reports.html' }, { label: 'Cài đặt' }] }
  };

  var currentPage = 'dashboard';
  var currentSearch = global.location.search || '';
  var routerBound = false;

  function resolvePageKeyFromPath(pathname) {
    var file = String(pathname || '').split('/').pop().replace(/\.html$/i, '');
    if (file === 'index' || !file) return 'dashboard';
    return PAGE_META[file] ? file : null;
  }

  function resolveCurrentPageKey() {
    var fromPath = resolvePageKeyFromPath(global.location.pathname);
    if (fromPath) return fromPath;
    var attr = document.body ? document.body.getAttribute('data-admin-page') : '';
    if (attr && PAGE_META[attr]) return attr;
    return 'dashboard';
  }

  function parseInternalTarget(rawTarget) {
    if (!rawTarget) return null;
    var s = String(rawTarget).trim();
    if (!s || s === '#' || s.charAt(0) === '#') return null;
    if (/^(mailto:|tel:|javascript:|blob:|data:)/i.test(s)) return null;

    // Shorthand route keys (e.g. 'dashboard', 'bookings-rooms', 'events')
    if (!/\.html(\?|#|$)/i.test(s) && s.indexOf('/') === -1 && s.indexOf(':') === -1) {
      var mapped = HASH_REDIRECTS[s] || (PAGE_META[s] ? (s === 'dashboard' ? 'index.html' : (s + '.html')) : null);
      if (!mapped) return null;
      s = mapped;
    }

    // Reject parent traversal (e.g. ../index.html) or login page
    if (s.indexOf('../') === 0 || /(^|\/)login\.html(\?|#|$)/i.test(s)) return null;

    try {
      var curUrl = new URL(global.location.href);
      var nextUrl = new URL(s, curUrl);
      if (curUrl.protocol !== 'file:' && nextUrl.origin !== curUrl.origin) return null;

      var curDir = curUrl.pathname.replace(/[^/]*$/, '');
      var nextDir = nextUrl.pathname.replace(/[^/]*$/, '');
      if (curDir !== nextDir) return null;

      var pageKey = resolvePageKeyFromPath(nextUrl.pathname);
      if (!pageKey || !PAGE_META[pageKey]) return null;

      var fileName = nextUrl.pathname.split('/').pop() || 'index.html';
      var relHref = fileName + (nextUrl.search || '') + (nextUrl.hash || '');
      return {
        pageKey: pageKey,
        href: relHref,
        search: nextUrl.search || ''
      };
    } catch (_) {
      return null;
    }
  }

  function canHandleHref(rawHref) {
    return Boolean(parseInternalTarget(rawHref));
  }

  function applySavedDensity() {
    var DS = global.CASIC_ADMIN_DATA;
    if (!DS) return;
    var db = DS.getDb();
    document.body.classList.toggle('adm-density-compact', db.settings && db.settings.density === 'compact');
  }

  function navigate(target, opts) {
    var o = opts || {};
    var parsed = parseInternalTarget(target);
    if (!parsed) {
      if (o.flashMsg && global.CASIC_ADMIN_UI) {
        global.CASIC_ADMIN_UI.setFlashToast(o.flashMsg, o.flashTone || 'success');
      }
      global.location.href = target || 'index.html';
      return;
    }

    if (!o.fromPopState) {
      try {
        var method = o.replace ? 'replaceState' : 'pushState';
        if (global.history && typeof global.history[method] === 'function') {
          global.history[method]({ pageKey: parsed.pageKey, href: parsed.href }, '', parsed.href);
        }
      } catch (_) {}
    }

    currentPage = parsed.pageKey;
    currentSearch = parsed.search;
    if (document.body) {
      document.body.setAttribute('data-admin-page', currentPage);
    }

    if (global.CASIC_ADMIN_SHELL) {
      if (typeof global.CASIC_ADMIN_SHELL.closePopovers === 'function') global.CASIC_ADMIN_SHELL.closePopovers();
      if (typeof global.CASIC_ADMIN_SHELL.closeMobileSidebar === 'function') global.CASIC_ADMIN_SHELL.closeMobileSidebar();
    }

    var searchInput = document.getElementById('admGlobalSearchInput');
    var searchResults = document.getElementById('admGlobalSearchResults');
    if (searchResults) searchResults.hidden = true;
    if (searchInput && document.activeElement !== searchInput) searchInput.value = '';

    renderCurrent({ isSpaNav: true, preserveScroll: Boolean(o.preserveScroll) });

    if (o.flashMsg && global.CASIC_ADMIN_UI) {
      global.CASIC_ADMIN_UI.toast(o.flashMsg, o.flashTone || 'success');
    }
  }

  var newsModuleLoading = false;
  function ensureNewsManagerAssets(onReady) {
    if (!document.querySelector('link[href*="admin-news.css"]')) {
      var lk = document.createElement('link');
      lk.rel = 'stylesheet';
      lk.href = 'css/admin-news.css?v=20261225a';
      document.head.appendChild(lk);
    }
    if (global.__CASIC_NEWS_MANAGER_LOADED__) {
      onReady();
      return;
    }
    if (newsModuleLoading) return;
    newsModuleLoading = true;
    var sc = document.createElement('script');
    sc.src = 'modules/news-manager.js?v=20261225a';
    sc.onload = function () {
      newsModuleLoading = false;
      onReady();
    };
    sc.onerror = function () {
      newsModuleLoading = false;
      onReady();
    };
    document.body.appendChild(sc);
  }

  function ensureHrAssets() {
    if (!document.querySelector('link[href*="admin-hr.css"]')) {
      var lk = document.createElement('link');
      lk.rel = 'stylesheet';
      lk.href = 'css/admin-hr.css?v=20261216e';
      document.head.appendChild(lk);
    }
  }

  var wordEditorLoading = false;
  var WORD_EDITOR_PAGES = /^(news-(create|edit)|notification-(create|edit)|event-(create|edit)|facility-(create|edit)|partner-(create|edit)|cms-about)$/;
  function ensureWordEditorAssets(onReady) {
    if (!document.querySelector('link[href*="admin-word-editor.css"]')) {
      var lk = document.createElement('link');
      lk.rel = 'stylesheet';
      lk.href = 'css/admin-word-editor.css?v=20261216w';
      document.head.appendChild(lk);
    }
    if (global.CASIC_WORD_EDITOR) {
      onReady();
      return;
    }
    if (wordEditorLoading) return;
    wordEditorLoading = true;
    var sc = document.createElement('script');
    sc.src = 'components/word-editor.js?v=20261216w';
    sc.onload = function () { wordEditorLoading = false; onReady(); };
    sc.onerror = function () { wordEditorLoading = false; onReady(); };
    document.body.appendChild(sc);
  }

  var mediaLibLoading = false;
  function ensureMediaLibraryAssets(onReady) {
    if (!document.querySelector('link[href*="admin-media-library.css"]')) {
      var lk = document.createElement('link');
      lk.rel = 'stylesheet';
      lk.href = 'css/admin-media-library.css?v=20261225b';
      document.head.appendChild(lk);
    }
    if (global.__CASIC_MEDIA_LIBRARY_LOADED__) {
      if (typeof onReady === 'function') onReady();
      return;
    }
    if (mediaLibLoading) return;
    mediaLibLoading = true;
    var sc = document.createElement('script');
    sc.src = 'modules/media-library.js?v=20261229x';
    sc.onload = function () { mediaLibLoading = false; if (typeof onReady === 'function') onReady(); };
    sc.onerror = function () { mediaLibLoading = false; if (typeof onReady === 'function') onReady(); };
    document.body.appendChild(sc);
  }

  function renderCurrent(opts) {
    var o = opts || {};
    var AUTH = global.CASIC_ADMIN_AUTH;
    if (!AUTH || !AUTH.requireAuth()) return;

    if (/^media($|-)/.test(currentPage) && !global.__CASIC_MEDIA_LIBRARY_LOADED__) {
      ensureMediaLibraryAssets(function () {
        renderCurrent(o);
      });
      return;
    }
    // Preload Media Library Picker in background so ALL modules have instant "Chọn từ thư viện"
    if (!global.__CASIC_MEDIA_LIBRARY_LOADED__) {
      ensureMediaLibraryAssets();
    }

    if (/^staff($|-)/.test(currentPage)) {
      ensureHrAssets();
    }

    if (WORD_EDITOR_PAGES.test(currentPage) && !global.CASIC_WORD_EDITOR) {
      ensureWordEditorAssets(function () {
        renderCurrent(o);
      });
      return;
    }

    if (/^news($|-)/.test(currentPage) && !global.__CASIC_NEWS_MANAGER_LOADED__) {
      ensureNewsManagerAssets(function () {
        renderCurrent(o);
      });
      return;
    }

    var SHELL = global.CASIC_ADMIN_SHELL;
    var MODULES = global.CASIC_ADMIN_MODULES || {};
    var main = document.getElementById('admMain');
    if (!main || !SHELL) return;

    var meta = PAGE_META[currentPage] || PAGE_META.dashboard;
    document.title = meta.title + ' — CASIC ADMIN';

    applySavedDensity();

    if (o.isSpaNav && typeof SHELL.syncSidebarState === 'function' && typeof SHELL.syncHeaderState === 'function') {
      SHELL.syncSidebarState(meta.nav || currentPage);
      SHELL.syncHeaderState();
    } else {
      SHELL.renderSidebar(meta.nav || currentPage);
      SHELL.renderHeader();
    }
    SHELL.renderBreadcrumb(meta.crumbs);

    var mod = MODULES[currentPage];
    if (mod && typeof mod.render === 'function') {
      mod.render(main, {
        page: currentPage,
        route: currentPage,
        id: global.CASIC_ADMIN_UI ? global.CASIC_ADMIN_UI.getQueryParam('id') : '',
        navigate: navigate,
        refresh: function () { renderCurrent({ isSpaNav: true, preserveScroll: true }); }
      });
    } else {
      main.innerHTML =
        '<div class="adm-notfound-card">' +
          '<h1 class="adm-page-title">Không tìm thấy trang quản trị</h1>' +
          '<p class="adm-page-sub" style="margin:8px 0 18px;">Mã trang: <code>' + currentPage + '</code></p>' +
          '<a class="adm-btn adm-btn--primary" href="index.html">← Về Dashboard</a>' +
        '</div>';
    }

    if (global.CASIC_MEDIA_STORE && typeof global.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      global.CASIC_MEDIA_STORE.hydrateImages(main);
    }

    if (global.CASIC_ADMIN_UI && typeof global.CASIC_ADMIN_UI.upgradeSearchFields === 'function') {
      global.CASIC_ADMIN_UI.upgradeSearchFields(main);
    }

    if (global.CASIC_ADMIN_UI && typeof global.CASIC_ADMIN_UI.upgradeRowActions === 'function') {
      global.CASIC_ADMIN_UI.upgradeRowActions(main);
      if (!main.__admRowActionsObserved && typeof MutationObserver === 'function') {
        main.__admRowActionsObserved = true;
        new MutationObserver(function () {
          global.CASIC_ADMIN_UI.upgradeRowActions(main);
          if (typeof global.CASIC_ADMIN_UI.upgradeSearchFields === 'function') {
            global.CASIC_ADMIN_UI.upgradeSearchFields(main);
          }
        }).observe(main, { childList: true, subtree: true });
      }
    }

    if (o.isSpaNav && !o.preserveScroll) {
      main.classList.remove('is-entering');
      void main.offsetWidth;
      main.classList.add('is-entering');
      try { global.scrollTo({ top: 0, behavior: 'instant' }); } catch (_) { global.scrollTo(0, 0); }
    }
  }

  function bindSpaRouter() {
    if (routerBound) return;
    routerBound = true;

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var targetEl = e.target && e.target.nodeType === 1 ? e.target : (e.target && e.target.parentElement);
      var anchor = targetEl && targetEl.closest ? targetEl.closest('a[href]') : null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download') || anchor.getAttribute('data-no-spa') === '1') return;
      var rawHref = anchor.getAttribute('href');
      if (!canHandleHref(rawHref)) return;
      e.preventDefault();
      navigate(rawHref);
    }, true);

    global.addEventListener('popstate', function () {
      var nextKey = resolveCurrentPageKey();
      currentSearch = global.location.search || '';
      var fileName = nextKey === 'dashboard' ? 'index.html' : (nextKey + '.html');
      navigate(fileName + currentSearch, { fromPopState: true });
    });
  }

  function boot() {
    var AUTH = global.CASIC_ADMIN_AUTH;
    if (!AUTH || !AUTH.requireAuth()) return;

    currentPage = resolveCurrentPageKey();
    currentSearch = global.location.search || '';
    var rawHash = String(global.location.hash || '').replace(/^#\/?/, '').trim();
    if (currentPage === 'dashboard' && rawHash && HASH_REDIRECTS[rawHash] && HASH_REDIRECTS[rawHash] !== 'index.html') {
      global.CASIC_ADMIN_SHELL.initShellGlobals();
      bindSpaRouter();
      navigate(HASH_REDIRECTS[rawHash], { replace: true });
      return;
    }

    global.CASIC_ADMIN_SHELL.initShellGlobals();
    bindSpaRouter();
    renderCurrent({ isSpaNav: false });

    if (global.CASIC_ADMIN_UI && typeof global.CASIC_ADMIN_UI.consumeFlashToast === 'function') {
      global.CASIC_ADMIN_UI.consumeFlashToast();
    }

    // Global double-submit guard inside #admMain (prevents duplicate records on rapid double-clicks)
    var mainHost = document.getElementById('admMain');
    if (mainHost && !mainHost.__casicSubmitGuardBound) {
      mainHost.__casicSubmitGuardBound = true;
      mainHost.addEventListener('submit', function (ev) {
        var form = ev.target;
        if (!form || form.tagName !== 'FORM') return;
        if (form.dataset.casicSubmitting === '1') {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          return;
        }
        form.dataset.casicSubmitting = '1';
        var submitBtns = form.querySelectorAll('button[type="submit"], input[type="submit"]');
        submitBtns.forEach(function (b) { b.disabled = true; });
        setTimeout(function () {
          form.dataset.casicSubmitting = '';
          submitBtns.forEach(function (b) { b.disabled = false; });
        }, 900);
      }, true);
    }

    // Same-tab live hydration when Supabase Realtime or data/casic-live-data.json updates
    global.addEventListener('casic:data:changed', function (ev) {
      var detail = ev && ev.detail;
      if (!detail || detail.source !== 'live-json') return;
      if (!/-(create|edit)$/.test(currentPage)) {
        renderCurrent({ isSpaNav: true, preserveScroll: true });
      } else if (global.CASIC_ADMIN_SHELL) {
        var meta = PAGE_META[currentPage] || PAGE_META.dashboard;
        if (typeof global.CASIC_ADMIN_SHELL.syncSidebarState === 'function') {
          global.CASIC_ADMIN_SHELL.syncSidebarState(meta.nav || currentPage);
          global.CASIC_ADMIN_SHELL.syncHeaderState();
        }
      }
    });

    // Live cross-tab sync when public CASIC website updates bookings/users/events/contacts
    global.addEventListener('storage', function (e) {
      if (!e.key) return;
      if (
        e.key === 'casic_bookings' ||
        e.key === 'casic_booking_change_requests_v1' ||
        e.key === 'casic_auth_accounts_v1' ||
        e.key === 'casic_event_registrations_local' ||
        e.key === 'casic_public_contacts_v1' ||
        e.key === 'casic_admin_db_v1'
      ) {
        // Avoid wiping unsaved form input if Admin is actively editing a create/edit form
        if (!/-(create|edit)$/.test(currentPage)) {
          renderCurrent({ isSpaNav: true, preserveScroll: true });
        } else if (global.CASIC_ADMIN_SHELL) {
          var meta = PAGE_META[currentPage] || PAGE_META.dashboard;
          if (typeof global.CASIC_ADMIN_SHELL.syncSidebarState === 'function') {
            global.CASIC_ADMIN_SHELL.syncSidebarState(meta.nav || currentPage);
            global.CASIC_ADMIN_SHELL.syncHeaderState();
          } else {
            global.CASIC_ADMIN_SHELL.renderSidebar(meta.nav || currentPage);
            global.CASIC_ADMIN_SHELL.renderHeader();
          }
        }
      }
    });
  }

  global.CASIC_ADMIN_APP = {
    PAGE_META: PAGE_META,
    navigate: navigate,
    canHandleHref: canHandleHref,
    getSearchString: function () { return currentSearch; },
    refresh: function () { renderCurrent({ isSpaNav: true, preserveScroll: true }); },
    getCurrentRoute: function () { return currentPage; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
