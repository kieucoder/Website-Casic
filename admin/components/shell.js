/* ============================================================================
   CASIC ADMIN — SHARED MPA SIDEBAR, HEADER, BREADCRUMB & GLOBAL SEARCH
   File: admin/components/shell.js
   PURE MPA VERSION:
   - Every Sidebar link, Breadcrumb link, Search result & Notification navigates
     directly to its dedicated .html page (zero popups / zero modals!).
   ============================================================================ */

(function (global) {
  'use strict';

  var COLLAPSE_KEY = 'casic_admin_sidebar_collapsed';
  var OPEN_GROUPS_KEY = 'casic_admin_open_groups_v1';

  var ICONS = {
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    bookings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    consulting: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    events: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    facilities: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/><path d="M9 9h.01M9 13h.01M9 17h.01"/></svg>',
    media: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
    hr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7 20v-1a5 5 0 0 1 10 0v1"/><line x1="8" y1="2" x2="8" y2="4"/><line x1="16" y1="2" x2="16" y2="4"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    cms: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    partners: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="19" r="3"/><line x1="10.5" y1="7.5" x2="6.5" y2="16.5"/><line x1="13.5" y1="7.5" x2="17.5" y2="16.5"/></svg>',
    notifications: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    contacts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>',
    reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    caret: '<svg class="adm-nav-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="9 18 15 12 9 6"/></svg>'
  };

  // Nhóm điều hướng có dropdown, gom các tính năng liên quan để dễ tìm
  var NAV_GROUPS = [
    { section: 'TỔNG QUAN', id: 'dashboard', label: 'Dashboard', icon: 'dashboard', route: 'dashboard', href: 'index.html' },
    {
      section: 'VẬN HÀNH DỊCH VỤ',
      id: 'bookings', label: 'Quản lý đặt phòng', icon: 'bookings', route: 'bookings',
      badgeKey: 'bookingsPending',
      children: [
        { label: 'Quản lý đặt lịch', icon: 'bookings', route: 'bookings', href: 'bookings.html', badgeKey: 'bookingsPending' },
        { label: 'Đổi lịch', route: 'reschedules', href: 'reschedules.html' },
        { label: 'Hủy lịch', route: 'cancellations', href: 'cancellations.html' },
        { label: 'Lịch phòng', route: 'room-calendar', href: 'room-calendar.html' }
      ]
    },
    {
      id: 'consulting', label: 'Quản lý tư vấn', icon: 'consulting', route: 'consulting',
      badgeKey: 'consultPending',
      children: [
        { label: 'Danh sách tư vấn', route: 'consulting', href: 'consulting.html', badgeKey: 'consultPending' }
      ]
    },
    {
      id: 'events', label: 'Sự kiện & đăng ký', icon: 'events', route: 'events',
      children: [
        { label: 'Quản lý sự kiện', route: 'events', href: 'events.html' },
        { label: 'Đăng ký tham gia', route: 'event-registrations', href: 'event-registrations.html' }
      ]
    },
    {
      section: 'TÀI NGUYÊN & CỘNG ĐỒNG',
      id: 'community', label: 'Cơ sở & cộng đồng', icon: 'facilities', route: 'rooms',
      children: [
        { label: 'Cơ sở vật chất', route: 'rooms', href: 'rooms.html' },
        { label: 'Quản lý nhân sự', route: 'staff', href: 'staff.html' },
        { label: 'Người dùng', route: 'users', href: 'users.html' }
      ]
    },
    {
      id: 'media', label: 'Thư viện đa phương tiện', icon: 'media', route: 'media',
      children: [
        { label: 'Tất cả tệp', route: 'media', href: 'media.html' },
        { label: 'Hình ảnh', route: 'media-images', href: 'media-images.html' },
        { label: 'Âm thanh', route: 'media-audio', href: 'media-audio.html' },
        { label: 'Video', route: 'media-videos', href: 'media-videos.html' },
        { label: 'Quản lý thư mục', route: 'media-folders', href: 'media-folders.html' }
      ]
    },
    {
      section: 'NỘI DUNG WEBSITE',
      id: 'cms', label: 'Nội dung website', icon: 'cms', route: 'news',
      children: [
        { label: 'Tin tức', route: 'news', href: 'news.html' }
      ]
    },
    {
      section: 'ĐỐI TÁC & KẾT NỐI',
      id: 'connections', label: 'Đối tác & kết nối', icon: 'partners', route: 'partners',
      children: [
        { label: 'Quản lý đối tác', route: 'partners', href: 'partners.html' },
        { label: 'Thông báo', route: 'notifications', href: 'notifications.html', badgeKey: 'unreadNotifs' },
        { label: 'Liên hệ', route: 'contacts', href: 'contacts.html', badgeKey: 'newContacts' }
      ]
    },
    {
      section: 'HỆ THỐNG',
      id: 'system', label: 'Hệ thống', icon: 'reports', route: 'reports',
      children: [
        { label: 'Báo cáo thống kê', route: 'reports', href: 'reports.html' },
        { label: 'Nhật ký hoạt động', route: 'logs', href: 'logs.html' },
        { label: 'Cài đặt & bảo mật', route: 'settings', href: 'settings.html' }
      ]
    }
  ];

  function loadOpenGroups() {
    try {
      var raw = global.sessionStorage.getItem(OPEN_GROUPS_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed) {
        if (parsed.operations && !parsed.bookings) parsed.bookings = parsed.operations;
        delete parsed.operations;
        return parsed;
      }
    } catch (_) {}
    return { bookings: true };
  }

  function saveOpenGroups(map) {
    try { global.sessionStorage.setItem(OPEN_GROUPS_KEY, JSON.stringify(map)); } catch (_) {}
  }

  var openGroupIds = loadOpenGroups();

  function getBadges() {
    var DS = global.CASIC_ADMIN_DATA;
    if (!DS || typeof DS.getSidebarCounters !== 'function') return {};
    return DS.getSidebarCounters();
  }

  function renderSidebar(activeNavKey) {
    var host = document.getElementById('admSidebar');
    if (!host) return;
    var UI = global.CASIC_ADMIN_UI;
    var sess = global.CASIC_ADMIN_AUTH.getSession() || { fullName: 'CASIC Administrator', role: 'Super Admin', initials: 'CA' };
    var badges = getBadges();

    NAV_GROUPS.forEach(function (g) {
      if (g.children && g.children.some(function (c) { return c.route === activeNavKey; })) {
        openGroupIds[g.id] = true;
      }
    });

    var navHtml = NAV_GROUPS.map(function (g) {
      var sectionHtml = g.section ? '<div class="adm-nav-section">' + UI.esc(g.section) + '</div>' : '';
      var hasKids = Array.isArray(g.children) && g.children.length > 0;
      var isGroupActive = g.route === activeNavKey || (hasKids && g.children.some(function (c) { return c.route === activeNavKey; }));
      var isOpen = Boolean(openGroupIds[g.id]);
      var pillVal = g.badgeKey ? '<span class="adm-nav-pill" data-badge-key="' + g.badgeKey + '"' + (badges[g.badgeKey] > 0 ? '' : ' hidden') + '>' + (badges[g.badgeKey] || 0) + '</span>' : '';

      var kidsHtml = '';
      if (hasKids) {
        kidsHtml =
          '<ul class="adm-subnav">' +
            g.children.map(function (c) {
              var subActive = c.route === activeNavKey ? ' is-active' : '';
              var subPill = c.badgeKey ? '<span class="adm-nav-pill" data-badge-key="' + c.badgeKey + '"' + (badges[c.badgeKey] > 0 ? '' : ' hidden') + '>' + (badges[c.badgeKey] || 0) + '</span>' : '';
              return (
                '<li><a class="adm-subnav__btn' + subActive + '" data-nav-route="' + UI.esc(c.route) + '" href="' + UI.esc(c.href) + '">' +
                  '<span>' + UI.esc(c.label) + '</span>' + subPill +
                '</a></li>'
              );
            }).join('') +
          '</ul>';
      }

      var triggerHtml = hasKids
        ? '<button type="button" class="adm-nav-btn' + (isGroupActive ? ' is-active' : '') + '" data-toggle-group="' + g.id + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
            '<span class="adm-nav-ico">' + (ICONS[g.icon] || ICONS.dashboard) + '</span>' +
            '<span class="adm-nav-label">' + UI.esc(g.label) + '</span>' +
            pillVal +
            ICONS.caret +
          '</button>'
        : '<a class="adm-nav-btn' + (isGroupActive ? ' is-active' : '') + '" data-nav-route="' + UI.esc(g.route) + '" href="' + UI.esc(g.href) + '" title="' + UI.esc(g.label) + '">' +
            '<span class="adm-nav-ico">' + (ICONS[g.icon] || ICONS.dashboard) + '</span>' +
            '<span class="adm-nav-label">' + UI.esc(g.label) + '</span>' +
            pillVal +
          '</a>';

      return (
        sectionHtml +
        '<div class="adm-nav-item' + (isOpen ? ' is-open' : '') + '" data-group-id="' + g.id + '">' +
          triggerHtml +
          kidsHtml +
        '</div>'
      );
    }).join('');

    host.innerHTML =
      '<a class="adm-sidebar__brand" href="index.html" style="text-decoration:none;">' +
        '<span class="adm-sidebar__logo-box"><img src="../image/V2 Logo CASIC Final - Den Than.png" alt="CASIC"></span>' +
        '<div class="adm-sidebar__brand-text">' +
          '<span class="adm-sidebar__brand-name">CASIC ADMIN</span>' +
          '<span class="adm-sidebar__brand-sub">Cổng quản trị ĐMST</span>' +
        '</div>' +
      '</a>' +
      '<nav class="adm-sidebar__nav">' + navHtml + '</nav>' +
      '<div class="adm-sidebar__foot">' +
        '<a class="adm-sidebar__public-link" href="../index.html" target="_blank" rel="noopener" title="Mở Website CASIC.VN">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>' +
          '<span>Mở Website người dùng</span>' +
        '</a>' +
      '</div>';

    host.querySelectorAll('[data-toggle-group]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var gid = btn.getAttribute('data-toggle-group');
        var shell = document.getElementById('admShell');
        if (shell && shell.classList.contains('is-collapsed') && window.innerWidth > 1024) {
          shell.classList.remove('is-collapsed');
          try { localStorage.setItem(COLLAPSE_KEY, '0'); } catch (_) {}
          openGroupIds[gid] = true;
        } else {
          openGroupIds[gid] = !openGroupIds[gid];
        }
        saveOpenGroups(openGroupIds);
        var wrap = btn.closest('.adm-nav-item');
        if (wrap) {
          var isOpen = Boolean(openGroupIds[gid]);
          wrap.classList.toggle('is-open', isOpen);
          btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        }
      });
    });

    host.querySelectorAll('.adm-nav-item').forEach(function (item) {
      var mainBtn = item.querySelector(':scope > .adm-nav-btn');
      if (mainBtn) {
        mainBtn.addEventListener('mouseenter', function () {
          item.classList.add('is-hovering-main');
        });
        mainBtn.addEventListener('mouseleave', function () {
          item.classList.remove('is-hovering-main');
        });
      }

      item.querySelectorAll(':scope > .adm-subnav .adm-subnav__btn').forEach(function (subBtn) {
        subBtn.addEventListener('mouseenter', function () {
          item.classList.add('is-hovering-sub');
        });
        subBtn.addEventListener('mouseleave', function () {
          item.classList.remove('is-hovering-sub');
        });
      });
    });
  }

  function closePopovers() {
    var bellPop = document.getElementById('admBellPopover');
    var accPop = document.getElementById('admAccountPopover');
    var searchPop = document.getElementById('admGlobalSearchResults');
    if (bellPop) bellPop.hidden = true;
    if (accPop) accPop.hidden = true;
    if (searchPop) searchPop.hidden = true;
  }

  function renderHeader() {
    var host = document.getElementById('admHeader');
    if (!host) return;
    var UI = global.CASIC_ADMIN_UI;
    var DS = global.CASIC_ADMIN_DATA;
    var sess = global.CASIC_ADMIN_AUTH.getSession();
    var isAuthenticated = Boolean(sess);
    sess = sess || { fullName: 'CASIC Administrator', role: 'Super Admin', email: 'admin@gmail.com', initials: 'CA' };
    var notifs = DS ? DS.getCollection('notifications') : [];
    var unread = notifs.filter(function (n) { return !n.isRead; });

    host.innerHTML =
      '<div class="adm-header__left">' +
        '<button type="button" class="adm-icon-btn" id="admSidebarToggle" aria-label="Thu gọn hoặc mở thanh điều hướng">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>' +
        '</button>' +
        '<div class="adm-global-search">' +
          '<svg class="adm-global-search__ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
          '<input type="search" class="adm-global-search__input" id="admGlobalSearchInput" placeholder="Tìm mã đặt lịch, người dùng, phòng, sự kiện, nhân sự..." autocomplete="off">' +
          '<div class="adm-search-results" id="admGlobalSearchResults" hidden></div>' +
        '</div>' +
      '</div>' +
      '<div class="adm-header__right">' +
        '<button type="button" class="adm-demo-chip" id="admSyncGitBtn" style="cursor:pointer;border:1px solid #86EFAC;background:#ECFDF5;color:#065F46;" title="Trạng thái đồng bộ Real-time với Supabase Cloud — Nhấn để đồng bộ ngay">Real-time Supabase</button>' +
        (isAuthenticated ?
        '<div class="adm-dropdown-wrap">' +
          '<button type="button" class="adm-icon-btn" id="admBellBtn" aria-label="Thông báo quản trị" aria-expanded="false">' +
            ICONS.notifications +
            (unread.length > 0 ? '<span class="adm-bell-badge">' + (unread.length > 99 ? '99+' : unread.length) + '</span>' : '') +
          '</button>' +
          '<div class="adm-popover adm-popover--bell" id="admBellPopover" hidden>' +
            '<div class="adm-popover__head">' +
              '<span>Thông báo (' + unread.length + ' chưa đọc)</span>' +
              '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" id="admMarkAllReadBtn">Đọc hết</button>' +
            '</div>' +
            '<div class="adm-popover__list">' +
              (notifs.slice(0, 6).map(function (n) {
                return (
                  '<a class="adm-bell-item' + (!n.isRead ? ' is-unread' : '') + '" href="notification-detail.html?id=' + encodeURIComponent(n.id) + '" style="text-decoration:none;">' +
                    '<span class="adm-bell-item__title">' + UI.esc(n.title) + '</span>' +
                    '<span class="adm-bell-item__desc">' + UI.esc(n.type + ' • ' + UI.formatDateTimeVN(n.sentAt)) + '</span>' +
                  '</a>'
                );
              }).join('') || '<div style="padding:18px;text-align:center;color:#64748B;font-size:0.8rem;">Không có thông báo</div>') +
            '</div>' +
            '<div class="adm-popover__foot">' +
              '<a class="adm-btn adm-btn--outline adm-btn--sm" href="notifications.html" style="width:100%;">Xem tất cả thông báo</a>' +
            '</div>' +
          '</div>' +
        '</div>' : '') +
        '<div class="adm-dropdown-wrap">' +
          '<button type="button" class="adm-account-trigger" id="admAccountBtn" aria-expanded="false">' +
            '<span class="adm-avatar-circle" style="width:32px;height:32px;font-size:0.76rem;">' + UI.esc(sess.initials || 'CA') + '</span>' +
            '<span class="adm-account-trigger__meta">' +
              '<span class="adm-account-trigger__name">' + UI.esc(sess.fullName) + '</span>' +
              '<span class="adm-account-trigger__role">' + UI.esc(sess.role) + '</span>' +
            '</span>' +
          '</button>' +
          '<div class="adm-popover" id="admAccountPopover" hidden>' +
            '<div style="padding:8px 11px;">' +
              '<strong style="display:block;font-size:0.82rem;color:var(--adm-navy);">' + UI.esc(sess.fullName) + '</strong>' +
              '<span style="display:block;font-size:0.73rem;color:var(--adm-muted);">' + UI.esc(sess.email) + '</span>' +
              '<span style="display:inline-block;margin-top:4px;" class="adm-badge adm-badge--info">' + UI.esc(sess.permissions || 'Toàn quyền hệ thống') + '</span>' +
            '</div>' +
            '<div class="adm-menu-divider"></div>' +
            '<a class="adm-menu-btn" href="settings.html" style="text-decoration:none;">Cài đặt &amp; Đổi mật khẩu</a>' +
            '<a class="adm-menu-btn" href="logs.html" style="text-decoration:none;">Nhật ký quản trị</a>' +
            '<div class="adm-menu-divider"></div>' +
            '<button type="button" class="adm-menu-btn adm-menu-btn--danger" id="admLogoutBtn">Đăng xuất</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var syncGitBtn = document.getElementById('admSyncGitBtn');
    if (syncGitBtn) {
      var applySyncBadge = function (st) {
        if (!syncGitBtn || !document.body.contains(syncGitBtn)) return;
        var s = st || {};
        if (s.status === 'saving') {
          syncGitBtn.textContent = 'Đang lưu...';
          syncGitBtn.style.background = '#EFF6FF';
          syncGitBtn.style.borderColor = '#93C5FD';
          syncGitBtn.style.color = '#1D4ED8';
        } else if (s.status === 'reconnecting' || s.status === 'syncing') {
          syncGitBtn.textContent = 'Đang đồng bộ lại...';
          syncGitBtn.style.background = '#FFFBEB';
          syncGitBtn.style.borderColor = '#FCD34D';
          syncGitBtn.style.color = '#B45309';
        } else if (s.status === 'offline') {
          syncGitBtn.textContent = 'Mất kết nối';
          syncGitBtn.style.background = '#FEF2F2';
          syncGitBtn.style.borderColor = '#FCA5A5';
          syncGitBtn.style.color = '#B91C1C';
        } else if (s.status === 'error') {
          syncGitBtn.textContent = 'Lưu thất bại • Thử lại';
          syncGitBtn.style.background = '#FEF2F2';
          syncGitBtn.style.borderColor = '#FCA5A5';
          syncGitBtn.style.color = '#B91C1C';
        } else if (s.realtimeConnected) {
          syncGitBtn.textContent = 'Real-time Supabase';
          syncGitBtn.style.background = '#ECFDF5';
          syncGitBtn.style.borderColor = '#86EFAC';
          syncGitBtn.style.color = '#065F46';
        } else {
          syncGitBtn.textContent = 'Đã lưu Cloud';
          syncGitBtn.style.background = '#FFFBEB';
          syncGitBtn.style.borderColor = '#E5B95C';
          syncGitBtn.style.color = '#92400E';
        }
        if (s.error) syncGitBtn.title = s.error;
        else syncGitBtn.title = 'Trạng thái đồng bộ Real-time với Supabase Cloud — Nhấn để đồng bộ ngay';
      };

      if (global.CASIC_STORAGE_SERVICE && typeof global.CASIC_STORAGE_SERVICE.onSyncStatus === 'function') {
        if (global.__casicSyncBadgeUnsub) {
          try { global.__casicSyncBadgeUnsub(); } catch (_) {}
        }
        global.__casicSyncBadgeUnsub = global.CASIC_STORAGE_SERVICE.onSyncStatus(applySyncBadge);
      }

      syncGitBtn.addEventListener('click', function () {
        var ST = global.CASIC_STORAGE_SERVICE;
        if (!ST || typeof ST.publishToLiveSystem !== 'function') return;
        syncGitBtn.disabled = true;
        applySyncBadge({ status: 'saving' });
        ST.publishToLiveSystem().then(function (res) {
          syncGitBtn.disabled = false;
          if (ST.getSyncStatus) applySyncBadge(ST.getSyncStatus());
          if (res && res.ok) {
            UI.toast(res.message || 'Đã đồng bộ dữ liệu thành công!', 'success');
          } else {
            UI.toast((res && res.error) || 'Không thể đồng bộ dữ liệu lúc này. Vui lòng thử lại.', 'danger');
          }
        });
      });
    }

    var toggleBtn = document.getElementById('admSidebarToggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        var shell = document.getElementById('admShell');
        var backdrop = document.getElementById('admBackdrop');
        if (!shell) return;
        if (window.innerWidth <= 1024) {
          var open = shell.classList.toggle('is-mobile-open');
          if (backdrop) backdrop.hidden = !open;
        } else {
          var collapsed = shell.classList.toggle('is-collapsed');
          try { localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0'); } catch (_) {}
        }
      });
    }

    var searchInput = document.getElementById('admGlobalSearchInput');
    var searchResults = document.getElementById('admGlobalSearchResults');
    if (searchInput && searchResults && DS) {
      searchInput.addEventListener('input', function () {
        var q = searchInput.value.trim();
        if (q.length < 2) {
          searchResults.hidden = true;
          return;
        }
        var hits = DS.globalSearch(q);
        if (!hits.length) {
          searchResults.innerHTML = '<div style="padding:14px;text-align:center;font-size:0.8rem;color:#64748B;">Không tìm thấy kết quả phù hợp với "' + UI.esc(q) + '"</div>';
        } else {
          searchResults.innerHTML = hits.slice(0, 8).map(function (h) {
            return (
              '<a class="adm-search-hit" href="' + UI.esc(h.href || 'index.html') + '" style="text-decoration:none;">' +
                '<div class="adm-search-hit__title">' + UI.esc(h.title) + '</div>' +
                '<div class="adm-search-hit__sub">' + UI.esc(h.typeLabel + ' • ' + h.subtitle) + '</div>' +
              '</a>'
            );
          }).join('');
        }
        searchResults.hidden = false;
      });
    }

    var bellBtn = document.getElementById('admBellBtn');
    var bellPop = document.getElementById('admBellPopover');
    if (bellBtn && bellPop) {
      bellBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var willOpen = bellPop.hidden;
        closePopovers();
        bellPop.hidden = !willOpen;
        bellBtn.setAttribute('aria-expanded', String(willOpen));
      });
    }

    var markAllBtn = document.getElementById('admMarkAllReadBtn');
    if (markAllBtn && DS) {
      markAllBtn.addEventListener('click', function () {
        DS.markAllNotificationsRead();
        UI.toast('Đã đánh dấu toàn bộ thông báo là đã đọc.', 'success');
        if (global.CASIC_ADMIN_APP) global.CASIC_ADMIN_APP.refresh();
      });
    }

    var accBtn = document.getElementById('admAccountBtn');
    var accPop = document.getElementById('admAccountPopover');
    if (accBtn && accPop) {
      accBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var willOpen = accPop.hidden;
        closePopovers();
        accPop.hidden = !willOpen;
        accBtn.setAttribute('aria-expanded', String(willOpen));
      });
    }

    var logoutBtn = document.getElementById('admLogoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        closePopovers();
        global.CASIC_ADMIN_AUTH.logout();
      });
    }
  }

  function renderBreadcrumb(crumbs) {
    var host = document.getElementById('admBreadcrumb');
    if (!host) return;
    var UI = global.CASIC_ADMIN_UI;
    var items = [{ label: 'CASIC Admin', href: 'index.html' }].concat(crumbs || []);
    host.innerHTML = items.map(function (c, idx) {
      var isLast = idx === items.length - 1;
      var sep = idx > 0 ? '<span class="adm-breadcrumb__sep">/</span>' : '';
      if (isLast || !c.href) {
        return sep + '<span class="adm-breadcrumb__cur">' + UI.esc(c.label) + '</span>';
      }
      return sep + '<a href="' + UI.esc(c.href) + '">' + UI.esc(c.label) + '</a>';
    }).join('');
  }

  function closeMobileSidebar() {
    var shell = document.getElementById('admShell');
    var backdrop = document.getElementById('admBackdrop');
    if (shell) shell.classList.remove('is-mobile-open');
    if (backdrop) backdrop.hidden = true;
  }

  function initShellGlobals() {
    var shell = document.getElementById('admShell');
    try {
      if (shell && localStorage.getItem(COLLAPSE_KEY) === '1' && window.innerWidth > 1024) {
        shell.classList.add('is-collapsed');
      }
    } catch (_) {}

    var backdrop = document.getElementById('admBackdrop');
    if (backdrop) backdrop.addEventListener('click', closeMobileSidebar);

    document.addEventListener('click', function (e) {
      if (!e.target.closest('.adm-dropdown-wrap') && !e.target.closest('.adm-global-search')) {
        closePopovers();
      }
    });
  }

  function syncSidebarState(activeNavKey) {
    var host = document.getElementById('admSidebar');
    if (!host) return;
    if (!host.querySelector('.adm-sidebar__nav')) {
      renderSidebar(activeNavKey);
      return;
    }
    var badges = getBadges();
    host.querySelectorAll('[data-badge-key]').forEach(function (el) {
      var k = el.getAttribute('data-badge-key');
      var v = Number(badges[k] || 0);
      el.textContent = String(v);
      el.hidden = v <= 0;
    });
    NAV_GROUPS.forEach(function (g) {
      var itemEl = host.querySelector('.adm-nav-item[data-group-id="' + g.id + '"]');
      if (!itemEl) return;
      var hasKids = Array.isArray(g.children) && g.children.length > 0;
      var isGroupActive = g.route === activeNavKey || (hasKids && g.children.some(function (c) { return c.route === activeNavKey; }));
      var mainBtn = itemEl.querySelector('.adm-nav-btn');
      if (mainBtn) {
        mainBtn.classList.toggle('is-active', isGroupActive);
      }
      if (hasKids && isGroupActive) {
        openGroupIds[g.id] = true;
        saveOpenGroups(openGroupIds);
        itemEl.classList.add('is-open');
      }
      if (hasKids && mainBtn) {
        mainBtn.setAttribute('aria-expanded', itemEl.classList.contains('is-open') ? 'true' : 'false');
      }
      if (hasKids) {
        itemEl.querySelectorAll('.adm-subnav__btn[data-nav-route]').forEach(function (subBtn) {
          subBtn.classList.toggle('is-active', subBtn.getAttribute('data-nav-route') === activeNavKey);
        });
      }
    });
  }

  function syncHeaderState() {
    var host = document.getElementById('admHeader');
    if (!host) return;
    if (!host.querySelector('#admBellBtn')) {
      renderHeader();
      return;
    }
    var UI = global.CASIC_ADMIN_UI;
    var DS = global.CASIC_ADMIN_DATA;
    var notifs = DS ? DS.getCollection('notifications') : [];
    var unread = notifs.filter(function (n) { return !n.isRead; });
    var bellBtn = document.getElementById('admBellBtn');
    if (bellBtn) {
      var badge = bellBtn.querySelector('.adm-bell-badge');
      if (unread.length > 0) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'adm-bell-badge';
          bellBtn.appendChild(badge);
        }
        badge.textContent = unread.length > 99 ? '99+' : String(unread.length);
      } else if (badge) {
        badge.remove();
      }
    }
    var popHead = host.querySelector('#admBellPopover .adm-popover__head span');
    if (popHead) popHead.textContent = 'Thông báo (' + unread.length + ' chưa đọc)';
    var popList = host.querySelector('#admBellPopover .adm-popover__list');
    if (popList && UI) {
      popList.innerHTML = notifs.slice(0, 6).map(function (n) {
        return (
          '<a class="adm-bell-item' + (!n.isRead ? ' is-unread' : '') + '" href="notification-detail.html?id=' + encodeURIComponent(n.id) + '" style="text-decoration:none;">' +
            '<span class="adm-bell-item__title">' + UI.esc(n.title) + '</span>' +
            '<span class="adm-bell-item__desc">' + UI.esc(n.type + ' • ' + UI.formatDateTimeVN(n.sentAt)) + '</span>' +
          '</a>'
        );
      }).join('') || '<div style="padding:18px;text-align:center;color:#64748B;font-size:0.8rem;">Không có thông báo</div>';
    }
  }

  global.CASIC_ADMIN_SHELL = {
    NAV_GROUPS: NAV_GROUPS,
    renderSidebar: renderSidebar,
    renderHeader: renderHeader,
    syncSidebarState: syncSidebarState,
    syncHeaderState: syncHeaderState,
    renderBreadcrumb: renderBreadcrumb,
    initShellGlobals: initShellGlobals,
    closeMobileSidebar: closeMobileSidebar,
    closePopovers: closePopovers
  };
})(window);
