/* ==========================================================================
   CASIC.VN — Shared Header Notification Center Widget (js/notifications-header.js)
   Premium Corporate SaaS Popup:
   - Header Bell Icon (unread badge w/ subtle pop, pulsing dot, ring animation)
   - Fixed Header ("Thông báo" + badge + subtitle + "Đánh dấu tất cả đã đọc")
   - Fixed Tabs ("Tất cả" & "Chưa đọc" with live counts & underline animation)
   - Independently Scrollable List (up to 8 latest items, uniform thumbnails,
     category pills, time, read/unread styling, detail arrow)
   - Mandatory Fixed Footer with full-width CASIC Navy "Xem tất cả thông báo" CTA
   - Mobile Bottom Sheet support with backdrop & close button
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
  let badgePopTimer = null;
  let lastUnreadCount = null;
  let globalEventsBound = false;

  const POPUP_MAX_ITEMS = 6;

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
    const mobileCloseBtn = document.getElementById('notifMobileClose');
    const backdropEl = document.getElementById('notifBackdrop');
    const listEl = document.getElementById('notifList');
    const allCountEl = document.getElementById('notifAllCount');
    const unreadCountEl = document.getElementById('notifUnreadCount');
    const filterBtns = Array.from(notifPanel.querySelectorAll('[data-notif-filter]'));
    const viewAllLink = document.getElementById('notifViewAll');
    const myBookingsLink = document.getElementById('notifMyBookings');

    if (viewAllLink) {
      viewAllLink.setAttribute('href', root + 'thong-bao.html');
    }
    if (myBookingsLink) {
      myBookingsLink.setAttribute('href', root + 'lich-cua-toi.html');
    }

    function setOpenState(open, restoreFocus) {
      notifWrap.classList.toggle('is-open', open);
      notifToggle.setAttribute('aria-expanded', String(open));
      if (backdropEl) {
        backdropEl.setAttribute('aria-hidden', String(!open));
      }
      // Lock background scroll only when open as mobile bottom sheet
      if (window.innerWidth <= 540) {
        document.body.style.overflow = open ? 'hidden' : '';
      } else if (!open) {
        document.body.style.overflow = '';
      }
      if (open) {
        render();
      } else if (restoreFocus) {
        notifToggle.focus();
      }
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

    function triggerBadgePop() {
      if (!badgeEl) return;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      badgeEl.classList.remove('is-pop');
      void badgeEl.offsetWidth;
      badgeEl.classList.add('is-pop');
      clearTimeout(badgePopTimer);
      badgePopTimer = setTimeout(function () {
        badgeEl.classList.remove('is-pop');
      }, 240);
    }

    function render() {
      const allItems = api.getAll();
      const unreadItems = allItems.filter(function (n) { return !n.isRead; });
      const unreadCount = unreadItems.length;
      const visibleItems =
        activeFilter === 'unread'
          ? unreadItems.slice(0, POPUP_MAX_ITEMS)
          : allItems.slice(0, POPUP_MAX_ITEMS);

      // 1. Update Header Bell Badge, Ping & ARIA Label
      if (badgeEl) {
        badgeEl.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
        badgeEl.classList.toggle('is-hidden', unreadCount === 0);
        if (lastUnreadCount !== null && lastUnreadCount !== unreadCount && unreadCount > 0) {
          triggerBadgePop();
        }
      }
      lastUnreadCount = unreadCount;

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

      // 2. Update Popup Header Badge & Mark-All-Read Button
      if (headCountEl) {
        headCountEl.textContent = unreadCount > 0 ? unreadCount + ' mới' : 'Đã đọc hết';
        headCountEl.classList.toggle('is-zero', unreadCount === 0);
      }
      if (markAllBtn) {
        markAllBtn.disabled = unreadCount === 0;
      }

      // 3. Update Filter Tabs & Counts
      if (allCountEl) allCountEl.textContent = String(allItems.length);
      if (unreadCountEl) unreadCountEl.textContent = String(unreadCount);

      filterBtns.forEach(function (btn) {
        const key = btn.getAttribute('data-notif-filter');
        const active = key === activeFilter;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
        if (key === 'unread' && !unreadCountEl) {
          const cntSpan = btn.querySelector('.notif-tab__count');
          if (cntSpan) cntSpan.textContent = String(unreadCount);
        }
      });

      // 4. Render Scrollable Notification List (or Empty State)
      if (!listEl) return;
      if (visibleItems.length === 0) {
        const isUnreadTab = activeFilter === 'unread';
        listEl.innerHTML =
          '<div class="notif-empty">' +
          '  <span class="notif-empty__icon" aria-hidden="true">' +
          '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>' +
          '  </span>' +
          '  <strong>' + (isUnreadTab ? 'Bạn đã đọc tất cả thông báo' : 'Chưa có thông báo nào') + '</strong>' +
          '  <span>' +
          (isUnreadTab
            ? 'Mọi cập nhật mới nhất từ CASIC đều đã được xem.'
            : 'Các thông báo mới nhất từ CASIC sẽ hiển thị tại đây.') +
          '  </span>' +
          '</div>';
        return;
      }

      const chevronSvg =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="m9 18 6-6-6-6"/>' +
        '</svg>';

      listEl.innerHTML = visibleItems
        .map(function (item) {
          const cat = item.categoryMeta || api.getCategoryMeta(item.category);
          const detailUrl = item.customUrl
            ? root + item.customUrl
            : root + 'chi-tiet-thong-bao.html?id=' + encodeURIComponent(item.id);
          const styleVars =
            '--cat-color:' + escapeHtml(cat.accent) +
            ';--cat-bg:' + escapeHtml(cat.softBg) +
            ';--cat-border:' + escapeHtml(cat.border) + ';';

          const bellMediaAttr = item.imageMediaKey ? (' data-media-key="' + escapeHtml(item.imageMediaKey) + '"') : '';
          var bellRawImg = String(item.image || 'image/hubs/01-casic-hub.jpg').trim();
          var bellImgSrc = /^(https?:|blob:|data:|\/)/i.test(bellRawImg)
            ? bellRawImg
            : (bellRawImg.indexOf('uploads/') === 0 && window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.resolveRelativePath === 'function'
              ? window.CASIC_MEDIA_STORE.resolveRelativePath(bellRawImg, false)
              : (root + bellRawImg));
          const mediaHtml = (item.image || item.imageMediaKey)
            ? '<span class="notif-item__media">' +
            '  <span class="notif-item__thumb"><img src="' + escapeHtml(bellImgSrc) + '"' + bellMediaAttr + ' alt="" loading="lazy"></span>' +
            '  <span class="notif-item__cat-icon" style="' + styleVars + '" aria-hidden="true">' + cat.icon + '</span>' +
            '</span>'
            : '<span class="notif-item__media notif-item__media--icon">' +
            '  <span class="notif-item__cat-icon notif-item__cat-icon--lg" style="' + styleVars + '" aria-hidden="true">' + cat.icon + '</span>' +
            '</span>';

          return (
            '<a class="notif-item' + (item.isRead ? ' is-read' : ' is-unread') + '"' +
            ' href="' + escapeHtml(detailUrl) + '"' +
            ' data-notif-id="' + escapeHtml(item.id) + '">' +
            mediaHtml +
            '  <span class="notif-item__body">' +
            '    <span class="notif-item__meta-row">' +
            '      <span class="notif-item__cat-tag" style="' + styleVars + '">' + escapeHtml(cat.shortLabel) + '</span>' +
            '      <span class="notif-item__meta-right">' +
            '        <span class="notif-item__time">' + escapeHtml(item.displayDate) + ' • ' + escapeHtml(item.displayTime) + '</span>' +
            '        <span class="notif-item__state" title="' + (item.isRead ? 'Đã đọc' : 'Chưa đọc') + '" aria-hidden="true"></span>' +
            '      </span>' +
            '    </span>' +
            '    <strong class="notif-item__title">' + escapeHtml(item.title) + '</strong>' +
            '    <span class="notif-item__summary">' + escapeHtml(item.summary) + '</span>' +
            '  </span>' +
            '  <span class="notif-item__chevron" aria-hidden="true">' + chevronSvg + '</span>' +
            '</a>'
          );
        })
        .join('');
      if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
        window.CASIC_MEDIA_STORE.hydrateImages(listEl);
      }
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
        setOpenState(willOpen, false);
      });

      if (mobileCloseBtn) {
        mobileCloseBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          setOpenState(false, true);
        });
      }

      if (backdropEl) {
        backdropEl.addEventListener('click', function (e) {
          e.stopPropagation();
          setOpenState(false, false);
        });
      }

      filterBtns.forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          activeFilter = btn.getAttribute('data-notif-filter') || 'all';
          if (listEl) listEl.scrollTop = 0;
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
          setOpenState(false, false);
        });
      }

      if (viewAllLink) {
        viewAllLink.addEventListener('click', function () {
          setOpenState(false, false);
        });
      }

      if (myBookingsLink) {
        myBookingsLink.addEventListener('click', function () {
          setOpenState(false, false);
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
          document.body.style.overflow = '';
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          const w = document.getElementById('notifWrap');
          const t = document.getElementById('notifToggle');
          if (w && w.classList.contains('is-open')) {
            w.classList.remove('is-open');
            document.body.style.overflow = '';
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
