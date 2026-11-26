/* ==========================================================================
   CASIC.VN — Shared Header Notification Center Widget (js/notifications-header.js)
   - Powers Bell Icon (unread badge, pulsing red dot, subtle ring animation, tooltip)
   - Powers Floating Dropdown Panel (Header + Unread Badge + Mark All Read +
     All/Unread Filter Tabs + 5 Latest Items w/ Category Icon, Thumbnail, Date/Time,
     Read/Unread State + "Xem tất cả thông báo" CTA)
   - Synchronized automatically across all pages via window.CASIC_NOTIFICATIONS_API
   ========================================================================== */

(function () {
  'use strict';

  if (window.CASIC_INIT_NOTIFICATIONS_HEADER) return;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let activeFilter = 'all'; // 'all' | 'unread'
  let ringTimer = null;
  let globalEventsBound = false;

  function initHeaderNotificationWidget(rootPath) {
    const api = window.CASIC_NOTIFICATIONS_API;
    const notifWrap = document.getElementById('notifWrap');
    const notifToggle = document.getElementById('notifToggle');
    const notifPanel = document.getElementById('notifPanel');
    if (!api || !notifWrap || !notifToggle || !notifPanel) return;

    const root = typeof rootPath === 'string' ? rootPath : '';
    notifWrap.dataset.rootPath = root;

    const badgeEl = document.getElementById('notifBadge');
    const pingEl = document.getElementById('notifPing');
    const headCountEl = document.getElementById('notifHeadCount');
    const markAllBtn = document.getElementById('notifMarkAll');
    const listEl = document.getElementById('notifList');
    const filterBtns = Array.from(notifPanel.querySelectorAll('[data-notif-filter]'));
    const viewAllLink = document.getElementById('notifViewAll');
    const myBookingsLink = document.getElementById('notifMyBookings');

    if (viewAllLink) {
      viewAllLink.setAttribute('href', root + 'thong-bao.html');
    }
    if (myBookingsLink) {
      myBookingsLink.setAttribute('href', root + 'lich-cua-toi.html');
    }

    function triggerRingAnimation() {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      notifToggle.classList.remove('is-ringing');
      void notifToggle.offsetWidth;
      notifToggle.classList.add('is-ringing');
      clearTimeout(ringTimer);
      ringTimer = setTimeout(function () {
        notifToggle.classList.remove('is-ringing');
      }, 950);
    }

    function render() {
      const allItems = api.getAll();
      const unreadCount = api.getUnreadCount();
      const latestFive = allItems.slice(0, 5);
      const visibleItems =
        activeFilter === 'unread'
          ? allItems.filter(function (n) { return !n.isRead; }).slice(0, 5)
          : latestFive;

      // 1. Update Header Bell Badge, Pulsing Red Dot & ARIA label
      if (badgeEl) {
        badgeEl.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
        badgeEl.classList.toggle('is-hidden', unreadCount === 0);
      }
      if (pingEl) {
        pingEl.classList.toggle('is-hidden', unreadCount === 0);
      }
      notifWrap.classList.toggle('has-unread', unreadCount > 0);
      notifToggle.setAttribute(
        'aria-label',
        unreadCount > 0
          ? 'Thông báo (' + unreadCount + ' chưa đọc)'
          : 'Thông báo (đã đọc tất cả)'
      );

      // 2. Update Dropdown Header Badge & Mark-All Button
      if (headCountEl) {
        headCountEl.textContent = unreadCount > 0 ? unreadCount + ' mới' : 'Đã đọc hết';
        headCountEl.classList.toggle('is-zero', unreadCount === 0);
      }
      if (markAllBtn) {
        markAllBtn.disabled = unreadCount === 0;
      }

      // 3. Update Filter Tabs
      filterBtns.forEach(function (btn) {
        const key = btn.getAttribute('data-notif-filter');
        const active = key === activeFilter;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
        if (key === 'unread') {
          const cntSpan = btn.querySelector('.notif-tab__count');
          if (cntSpan) cntSpan.textContent = String(unreadCount);
        }
      });

      // 4. Render 5 Latest Notifications (or clean empty state for Unread tab)
      if (!listEl) return;
      if (visibleItems.length === 0) {
        listEl.innerHTML =
          '<div class="notif-empty">' +
          '  <span class="notif-empty__icon" aria-hidden="true">' +
          '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>' +
          '  </span>' +
          '  <strong>Bạn đã đọc tất cả thông báo</strong>' +
          '  <span>Mọi thông báo mới nhất từ CASIC đều đã được cập nhật.</span>' +
          '</div>';
        return;
      }

      listEl.innerHTML = visibleItems
        .map(function (item) {
          const cat = item.categoryMeta || api.getCategoryMeta(item.category);
          const detailUrl = item.customUrl
            ? root + item.customUrl
            : root + 'chi-tiet-thong-bao.html?id=' + encodeURIComponent(item.slug);
          const mediaHtml = item.image
            ? '<span class="notif-item__media">' +
              '  <span class="notif-item__thumb"><img src="' + escapeHtml(root + item.image) + '" alt="" loading="lazy"></span>' +
              '  <span class="notif-item__cat-icon" style="--cat-color:' + escapeHtml(cat.accent) + ';--cat-bg:' + escapeHtml(cat.softBg) + ';--cat-border:' + escapeHtml(cat.border) + ';" aria-hidden="true">' + cat.icon + '</span>' +
              '</span>'
            : '<span class="notif-item__media notif-item__media--icon">' +
              '  <span class="notif-item__cat-icon notif-item__cat-icon--lg" style="--cat-color:' + escapeHtml(cat.accent) + ';--cat-bg:' + escapeHtml(cat.softBg) + ';--cat-border:' + escapeHtml(cat.border) + ';" aria-hidden="true">' + cat.icon + '</span>' +
              '</span>';

          return (
            '<a class="notif-item' + (item.isRead ? ' is-read' : ' is-unread') + '"' +
            ' href="' + escapeHtml(detailUrl) + '"' +
            ' data-notif-id="' + escapeHtml(item.id) + '">' +
            mediaHtml +
            '  <span class="notif-item__body">' +
            '    <span class="notif-item__meta-row">' +
            '      <span class="notif-item__cat-tag" style="color:' + escapeHtml(cat.accent) + ';">' + escapeHtml(cat.shortLabel) + '</span>' +
            '      <span class="notif-item__meta-right">' +
            '        <span class="notif-item__time">' + escapeHtml(item.displayDate) + ' • ' + escapeHtml(item.displayTime) + '</span>' +
            '        <span class="notif-item__state" title="' + (item.isRead ? 'Đã đọc' : 'Chưa đọc') + '" aria-hidden="true"></span>' +
            '      </span>' +
            '    </span>' +
            '    <strong class="notif-item__title">' + escapeHtml(item.title) + '</strong>' +
            '    <span class="notif-item__summary">' + escapeHtml(item.summary) + '</span>' +
            '  </span>' +
            '</a>'
          );
        })
        .join('');
    }

    if (notifWrap.dataset.notifWidgetBound !== '1') {
      notifWrap.dataset.notifWidgetBound = '1';

      notifToggle.addEventListener('click', function (e) {
        e.stopPropagation();
        const willOpen = !notifWrap.classList.contains('is-open');
        // Close any open desktop nav dropdown first
        document.querySelectorAll('.primary-nav__item[data-dropdown].is-open').forEach(function (dd) {
          dd.classList.remove('is-open');
          const trig = dd.querySelector('.primary-nav__link');
          if (trig) trig.setAttribute('aria-expanded', 'false');
        });
        notifWrap.classList.toggle('is-open', willOpen);
        notifToggle.setAttribute('aria-expanded', String(willOpen));
        if (willOpen) render();
      });

      filterBtns.forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          activeFilter = btn.getAttribute('data-notif-filter') || 'all';
          render();
        });
      });

      if (markAllBtn) {
        markAllBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          api.markAllAsRead();
        });
      }

      if (listEl) {
        listEl.addEventListener('click', function (e) {
          const itemEl = e.target.closest('.notif-item[data-notif-id]');
          if (!itemEl) return;
          const id = itemEl.getAttribute('data-notif-id');
          if (id) api.markAsRead(id);
          notifWrap.classList.remove('is-open');
          notifToggle.setAttribute('aria-expanded', 'false');
        });
      }

      api.subscribe(function (detail) {
        render();
        if (detail && detail.reason === 'new-notification') {
          triggerRingAnimation();
        }
      });

      // Gentle entrance bell ring once when unread notifications exist
      if (api.getUnreadCount() > 0) {
        setTimeout(triggerRingAnimation, 650);
      }
    }

    if (!globalEventsBound) {
      globalEventsBound = true;
      document.addEventListener('click', function (e) {
        const w = document.getElementById('notifWrap');
        const t = document.getElementById('notifToggle');
        if (w && w.classList.contains('is-open') && !e.target.closest('#notifWrap')) {
          w.classList.remove('is-open');
          if (t) t.setAttribute('aria-expanded', 'false');
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          const w = document.getElementById('notifWrap');
          const t = document.getElementById('notifToggle');
          if (w && w.classList.contains('is-open')) {
            w.classList.remove('is-open');
            if (t) {
              t.setAttribute('aria-expanded', 'false');
              t.focus();
            }
          }
        }
      });
    }

    render();
  }

  window.CASIC_INIT_NOTIFICATIONS_HEADER = initHeaderNotificationWidget;
})();
