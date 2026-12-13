/* ==========================================================================
   CASIC.VN — Flat Event Registration Page Router (js/event-register-modal.js)
   - Thay thế hoàn toàn cơ chế Modal Popup cũ: KHÔNG tạo popup, KHÔNG overlay,
     KHÔNG làm mờ nền trang.
   - Khi người dùng nhấn bất kỳ nút [data-event-register] nào trên website
     (Trang thông báo, Chi tiết thông báo, Bài viết sự kiện trong /tintuc/chi-tiet/),
     hoặc gọi window.CASIC_OPEN_EVENT_REGISTER(eventInfo), hệ thống tự động điều hướng
     sang trang đăng ký phẳng riêng biệt: dang-ky-su-kien.html
   ========================================================================== */

(function () {
  'use strict';

  if (window.__CASIC_EVENT_MODAL_INIT__) return;
  window.__CASIC_EVENT_MODAL_INIT__ = true;

  const PENDING_EVENT_KEY = 'casic_pending_event_registration';

  function detectRootPath() {
    const scripts = document.querySelectorAll('script[src]');
    for (let i = 0; i < scripts.length; i++) {
      const src = scripts[i].getAttribute('src') || '';
      const match = src.match(/^(.*?)js\/(?:event-register-modal|components)\.js(?:\?.*)?$/i);
      if (match) {
        return match[1] || '';
      }
    }
    const path = (window.location.pathname || '').toLowerCase();
    if (path.includes('/tintuc/chi-tiet/')) return '../../';
    if (path.includes('/gioithieu/') || path.includes('/tintuc/') || path.includes('/su-kien/')) return '../';
    return '';
  }

  function computeRelativeBackUrl(rootPath) {
    const depth = (String(rootPath || '').match(/\.\.\//g) || []).length;
    const rawPath = window.location.pathname || '';
    const segments = rawPath.split('/').filter(Boolean);
    const needed = depth + 1;
    let relPath = 'tin-tuc.html';

    if (segments.length >= needed) {
      relPath = segments.slice(-needed).join('/');
    } else if (segments.length > 0) {
      relPath = segments[segments.length - 1];
    } else {
      relPath = 'index.html';
    }

    const search = window.location.search || '';
    const hash = window.location.hash || '';
    return relPath + search + hash;
  }

  function navigateToEventRegisterPage(eventInfo) {
    const rootPath = detectRootPath();
    const backUrl = computeRelativeBackUrl(rootPath);

    const payload = {
      slug: (eventInfo && eventInfo.slug) ? String(eventInfo.slug).trim() : '',
      category: (eventInfo && eventInfo.category) ? String(eventInfo.category).trim() : 'Sự kiện & hoạt động',
      title: (eventInfo && eventInfo.title) ? String(eventInfo.title).trim() : 'Sự kiện đổi mới sáng tạo CASIC TP. Cần Thơ',
      time: (eventInfo && eventInfo.time) ? String(eventInfo.time).trim() : 'Theo lịch công bố của ban tổ chức',
      location: (eventInfo && eventInfo.location) ? String(eventInfo.location).trim() : 'TP. Cần Thơ',
      organizer: (eventInfo && eventInfo.organizer) ? String(eventInfo.organizer).trim() : 'Sở KH&CN TP. Cần Thơ • CASIC',
      back: backUrl
    };

    try {
      sessionStorage.setItem(PENDING_EVENT_KEY, JSON.stringify(payload));
    } catch (_) {}

    const params = new URLSearchParams();
    if (payload.slug) params.set('slug', payload.slug);
    if (payload.category) params.set('category', payload.category);
    if (payload.title) params.set('title', payload.title);
    if (payload.time) params.set('time', payload.time);
    if (payload.location) params.set('location', payload.location);
    if (payload.organizer) params.set('organizer', payload.organizer);
    if (payload.back) params.set('back', payload.back);

    const targetUrl = rootPath + 'dang-ky-su-kien.html?' + params.toString();
    window.location.href = targetUrl;
  }

  document.addEventListener('click', function (e) {
    const trigger = e.target.closest('[data-event-register]');
    if (!trigger) return;
    e.preventDefault();
    navigateToEventRegisterPage({
      slug: trigger.getAttribute('data-event-slug') || '',
      category: trigger.getAttribute('data-event-category') || 'Sự kiện & hoạt động',
      title: trigger.getAttribute('data-event-title') || '',
      time: trigger.getAttribute('data-event-time') || '',
      location: trigger.getAttribute('data-event-location') || '',
      organizer: trigger.getAttribute('data-event-organizer') || 'Sở KH&CN TP. Cần Thơ • CASIC'
    });
  });

  window.CASIC_OPEN_EVENT_REGISTER = navigateToEventRegisterPage;
})();
