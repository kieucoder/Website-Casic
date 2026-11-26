/* ==========================================================================
   CASIC.VN — NOTIFICATION CENTER PAGE CONTROLLER (js/notifications-center.js)
   Powers thong-bao.html:
   - Live Search (Vietnamese accent-insensitive), 06 Category Filters, Date &
     Read-Status Filters, Clear Filters button
   - Featured Notification Spotlight
   - Responsive 3/2/1-col Notification Grid with Read/Unread State Badges
   - Pagination (Prev / Numbers / Next) + Progressive "Tải thêm thông báo"
   - Real-time synchronization with Header Bell Badge via CASIC_NOTIFICATIONS_API
   ========================================================================== */

(function () {
  'use strict';

  const api = window.CASIC_NOTIFICATIONS_API;
  if (!api) return;

  const PAGE_SIZE = 6;

  const state = {
    query: '',
    category: 'all',
    dateFilter: 'all',
    statusFilter: 'all',
    page: 1,
    extraLoaded: 0
  };

  // DOM References
  const statTotalEl = document.getElementById('ntfStatTotal');
  const statUnreadEl = document.getElementById('ntfStatUnread');
  const scopeLabelEl = document.getElementById('ntfScopeLabel');
  const markAllBtn = document.getElementById('ntfCenterMarkAll');
  const searchInput = document.getElementById('ntfSearchInput');
  const searchClear = document.getElementById('ntfSearchClear');
  const dateSelect = document.getElementById('ntfDateSelect');
  const statusSelect = document.getElementById('ntfStatusSelect');
  const resetBtn = document.getElementById('ntfResetFilters');
  const catPillsEl = document.getElementById('ntfCatPills');
  const resultMetaEl = document.getElementById('ntfResultMeta');
  const featuredSection = document.getElementById('ntfFeaturedSection');
  const featuredSlot = document.getElementById('ntfFeaturedSlot');
  const listHeading = document.getElementById('ntfListHeading');
  const gridEl = document.getElementById('ntfGrid');
  const paginationWrap = document.getElementById('ntfPaginationWrap');
  const loadMoreBtn = document.getElementById('ntfLoadMoreBtn');
  const paginationEl = document.getElementById('ntfPagination');
  const toastEl = document.getElementById('ntfToast');

  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2600);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .trim();
  }

  function hasActiveFilter() {
    return Boolean(
      state.query.trim() ||
      state.category !== 'all' ||
      state.dateFilter !== 'all' ||
      state.statusFilter !== 'all'
    );
  }

  function matchesDateFilter(item) {
    if (state.dateFilter === 'all') return true;
    if (state.dateFilter === '30d') {
      // Relative to latest verified CASIC publication date (2026-11-25)
      const refTime = new Date('2026-11-25T23:59:59+07:00').getTime();
      const itemTime = new Date(item.publishedAt).getTime();
      return refTime - itemTime <= 30 * 24 * 3600 * 1000;
    }
    return item.period === state.dateFilter;
  }

  function getFilteredItems(allItems) {
    const qNorm = normalizeText(state.query);
    return allItems.filter(function (item) {
      if (state.category !== 'all' && item.category !== state.category) return false;
      if (state.statusFilter === 'unread' && item.isRead) return false;
      if (state.statusFilter === 'read' && !item.isRead) return false;
      if (!matchesDateFilter(item)) return false;
      if (qNorm) {
        const hay = normalizeText(
          item.title + ' ' + item.summary + ' ' + (item.location || '') + ' ' + (item.sourceLabel || '') + ' ' + item.categoryMeta.label
        );
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });
  }

  function renderCategoryPills(allItems) {
    if (!catPillsEl) return;
    const counts = { all: allItems.length };
    allItems.forEach(function (n) {
      counts[n.category] = (counts[n.category] || 0) + 1;
    });

    const cats = api.getCategories();
    const allIcon =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>' +
      '<rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>';

    let html =
      '<button type="button" class="ntf-cat-pill' + (state.category === 'all' ? ' is-active' : '') + '" data-cat-key="all">' +
      '  <span class="ntf-cat-pill__icon">' + allIcon + '</span>' +
      '  <span>Tất cả</span>' +
      '  <span class="ntf-cat-pill__count">' + counts.all + '</span>' +
      '</button>';

    html += cats
      .map(function (c) {
        const active = state.category === c.key;
        return (
          '<button type="button" class="ntf-cat-pill' + (active ? ' is-active' : '') + '"' +
          ' data-cat-key="' + escapeHtml(c.key) + '"' +
          ' style="--cat-accent:' + escapeHtml(c.accent) + ';--cat-bg:' + escapeHtml(c.softBg) + ';">' +
          '  <span class="ntf-cat-pill__icon">' + c.icon + '</span>' +
          '  <span>' + escapeHtml(c.label) + '</span>' +
          '  <span class="ntf-cat-pill__count">' + (counts[c.key] || 0) + '</span>' +
          '</button>'
        );
      })
      .join('');

    catPillsEl.innerHTML = html;
  }

  function renderFeatured(allItems) {
    if (!featuredSection || !featuredSlot) return;
    if (hasActiveFilter()) {
      featuredSection.classList.add('is-hidden');
      return;
    }

    const feat = allItems.find(function (n) { return n.featured; }) || allItems[0];
    if (!feat) {
      featuredSection.classList.add('is-hidden');
      return;
    }

    featuredSection.classList.remove('is-hidden');
    const cat = feat.categoryMeta;
    const detailHref = 'chi-tiet-thong-bao.html?id=' + encodeURIComponent(feat.slug);
    const calSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
    const arrSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';

    const regFeatBtn =
      feat.category === 'su-kien'
        ? '      <button type="button" class="ntf-event-reg-btn" data-event-register' +
          ' data-event-slug="' + escapeHtml(feat.slug) + '"' +
          ' data-event-category="' + escapeHtml(cat.label) + '"' +
          ' data-event-title="' + escapeHtml(feat.title) + '"' +
          ' data-event-time="' + escapeHtml(feat.eventTime || feat.displayDate) + '"' +
          ' data-event-location="' + escapeHtml(feat.location || 'TP. Cần Thơ') + '"' +
          ' data-event-organizer="' + escapeHtml(feat.sourceLabel || 'Sở KH&CN TP. Cần Thơ • CASIC') + '">' +
          '<span>Đăng ký tham gia</span></button>'
        : '';

    featuredSlot.innerHTML =
      '<article class="ntf-featured-card" data-notif-card="' + escapeHtml(feat.id) + '">' +
      '  <a class="ntf-featured-card__media" href="' + escapeHtml(detailHref) + '" data-open-notif="' + escapeHtml(feat.id) + '">' +
      '    <span class="ntf-featured-ribbon">Thông báo nổi bật</span>' +
      '    <img src="' + escapeHtml(feat.image) + '" alt="' + escapeHtml(feat.title) + '">' +
      '  </a>' +
      '  <div class="ntf-featured-card__body">' +
      '    <div>' +
      '      <div class="ntf-card-badges">' +
      '        <span class="ntf-cat-chip" style="--cat-bg:' + escapeHtml(cat.softBg) + ';--cat-border:' + escapeHtml(cat.border) + ';--cat-accent:' + escapeHtml(cat.accent) + ';">' +
      cat.icon + '<span>' + escapeHtml(cat.label) + '</span></span>' +
      '        <span class="ntf-state-pill ' + (feat.isRead ? 'ntf-state-pill--read' : 'ntf-state-pill--unread') + '">' +
      (feat.isRead ? 'Đã đọc' : 'Chưa đọc') +
      '        </span>' +
      '      </div>' +
      '      <h2 class="ntf-featured-card__title"><a href="' + escapeHtml(detailHref) + '" data-open-notif="' + escapeHtml(feat.id) + '">' + escapeHtml(feat.title) + '</a></h2>' +
      '      <p class="ntf-featured-card__desc">' + escapeHtml(feat.summary) + '</p>' +
      '    </div>' +
      '    <div class="ntf-featured-card__foot">' +
      '      <span class="ntf-meta-time">' + calSvg + '<span>' + escapeHtml(feat.displayDate) + ' • ' + escapeHtml(feat.displayTime) + '</span></span>' +
      '      <div class="ntf-foot-actions">' +
      regFeatBtn +
      '      <a class="ntf-featured-cta" href="' + escapeHtml(detailHref) + '" data-open-notif="' + escapeHtml(feat.id) + '"><span>Xem chi tiết</span>' + arrSvg + '</a>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '</article>';
  }

  function renderCard(item) {
    const cat = item.categoryMeta;
    const detailHref = item.customUrl ? item.customUrl : 'chi-tiet-thong-bao.html?id=' + encodeURIComponent(item.slug);
    const calSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
    const arrSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';

    const cardRegBtn =
      item.category === 'su-kien'
        ? '<button type="button" class="ntf-card-reg-link" data-event-register' +
          ' data-event-slug="' + escapeHtml(item.slug) + '"' +
          ' data-event-category="' + escapeHtml(cat.label) + '"' +
          ' data-event-title="' + escapeHtml(item.title) + '"' +
          ' data-event-time="' + escapeHtml(item.eventTime || item.displayDate) + '"' +
          ' data-event-location="' + escapeHtml(item.location || 'TP. Cần Thơ') + '"' +
          ' data-event-organizer="' + escapeHtml(item.sourceLabel || 'Sở KH&CN TP. Cần Thơ • CASIC') + '">' +
          'Đăng ký tham gia</button>'
        : '';

    return (
      '<article class="ntf-card ' + (item.isRead ? 'is-read' : 'is-unread') + '" data-notif-card="' + escapeHtml(item.id) + '">' +
      '  <a class="ntf-card__media" href="' + escapeHtml(detailHref) + '" data-open-notif="' + escapeHtml(item.id) + '" aria-label="' + escapeHtml(item.title) + '">' +
      '    <img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.title) + '" loading="lazy">' +
      '    <span class="ntf-card__cat-float" style="--cat-accent:' + escapeHtml(cat.accent) + ';">' + cat.icon + '<span>' + escapeHtml(cat.shortLabel) + '</span></span>' +
      (item.isRead ? '' : '    <span class="ntf-card__unread-flag">Mới</span>') +
      '  </a>' +
      '  <div class="ntf-card__body">' +
      '    <div class="ntf-card__meta">' +
      '      <span class="ntf-meta-time">' + calSvg + '<span>' + escapeHtml(item.displayDate) + ' • ' + escapeHtml(item.displayTime) + '</span></span>' +
      '      <span class="ntf-state-pill ' + (item.isRead ? 'ntf-state-pill--read' : 'ntf-state-pill--unread') + '">' + (item.isRead ? 'Đã đọc' : 'Chưa đọc') + '</span>' +
      '    </div>' +
      '    <h3 class="ntf-card__title"><a href="' + escapeHtml(detailHref) + '" data-open-notif="' + escapeHtml(item.id) + '">' + escapeHtml(item.title) + '</a></h3>' +
      '    <p class="ntf-card__desc">' + escapeHtml(item.summary) + '</p>' +
      '    <div class="ntf-card__foot">' +
      cardRegBtn +
      '      <a class="ntf-card__cta" href="' + escapeHtml(detailHref) + '" data-open-notif="' + escapeHtml(item.id) + '"><span>Xem chi tiết</span>' + arrSvg + '</a>' +
      '    </div>' +
      '  </div>' +
      '</article>'
    );
  }

  function renderPagination(totalItems, totalPages, shownCount) {
    if (!paginationWrap || !paginationEl || !loadMoreBtn) return;

    if (totalItems === 0) {
      paginationWrap.style.display = 'none';
      return;
    }
    paginationWrap.style.display = '';

    // Progressive Load More button
    const startIdx = (state.page - 1) * PAGE_SIZE;
    const endIdx = startIdx + PAGE_SIZE + state.extraLoaded;
    const remaining = Math.max(0, totalItems - endIdx);
    if (remaining > 0) {
      loadMoreBtn.classList.remove('is-hidden');
      loadMoreBtn.querySelector('span').textContent = 'Tải thêm thông báo (còn ' + remaining + ')';
    } else {
      loadMoreBtn.classList.add('is-hidden');
    }

    if (totalPages <= 1) {
      paginationEl.innerHTML = '';
      return;
    }

    let html =
      '<button type="button" class="ntf-page-btn" data-page-nav="prev"' + (state.page <= 1 ? ' disabled' : '') + '>' +
      '← Trang trước</button>';

    for (let p = 1; p <= totalPages; p++) {
      html +=
        '<button type="button" class="ntf-page-btn' + (p === state.page ? ' is-active' : '') + '" data-page-num="' + p + '"' +
        (p === state.page ? ' aria-current="page"' : '') + '>' + p + '</button>';
    }

    html +=
      '<button type="button" class="ntf-page-btn" data-page-nav="next"' + (state.page >= totalPages ? ' disabled' : '') + '>' +
      'Trang sau →</button>';

    paginationEl.innerHTML = html;
  }

  function renderAll() {
    const allItems = api.getAll();
    const unreadCount = api.getUnreadCount();
    const filtered = getFilteredItems(allItems);

    // Update Hero Stats
    if (statTotalEl) statTotalEl.textContent = String(allItems.length);
    if (statUnreadEl) statUnreadEl.textContent = String(unreadCount);
    if (markAllBtn) markAllBtn.disabled = unreadCount === 0;
    if (scopeLabelEl) {
      const span = scopeLabelEl.querySelector('span:last-child');
      if (span) span.textContent = api.getUserScopeLabel();
    }

    // Update Controls state
    const activeFilter = hasActiveFilter();
    if (resetBtn) resetBtn.disabled = !activeFilter;
    if (searchClear) searchClear.classList.toggle('is-visible', Boolean(state.query.trim()));

    renderCategoryPills(allItems);
    renderFeatured(allItems);

    if (listHeading) {
      if (state.category !== 'all') {
        listHeading.textContent = api.getCategoryMeta(state.category).label;
      } else if (state.statusFilter === 'unread') {
        listHeading.textContent = 'Thông báo chưa đọc';
      } else if (state.statusFilter === 'read') {
        listHeading.textContent = 'Thông báo đã đọc';
      } else if (state.query.trim()) {
        listHeading.textContent = 'Kết quả tìm kiếm';
      } else {
        listHeading.textContent = 'Tất cả thông báo mới nhất';
      }
    }

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;

    const startIdx = (state.page - 1) * PAGE_SIZE;
    const endIdx = startIdx + PAGE_SIZE + state.extraLoaded;
    const visibleItems = filtered.slice(startIdx, endIdx);

    if (resultMetaEl) {
      resultMetaEl.innerHTML =
        'Hiển thị <strong>' + visibleItems.length + ' / ' + filtered.length + '</strong> thông báo' +
        (activeFilter ? ' phù hợp bộ lọc' : '');
    }

    if (gridEl) {
      if (visibleItems.length === 0) {
        gridEl.innerHTML =
          '<div class="ntf-empty-box">' +
          '  <span class="ntf-empty-box__icon" aria-hidden="true">' +
          '    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
          '  </span>' +
          '  <h3>Không tìm thấy thông báo phù hợp</h3>' +
          '  <p>Vui lòng thử từ khóa khác hoặc nhấn "Xóa bộ lọc" để xem toàn bộ thông báo từ CASIC.</p>' +
          '  <button type="button" class="btn btn--champagne btn--sm" id="ntfEmptyResetBtn">Xóa toàn bộ bộ lọc</button>' +
          '</div>';
      } else {
        gridEl.innerHTML = visibleItems.map(renderCard).join('');
      }
    }

    renderPagination(filtered.length, totalPages, visibleItems.length);
  }

  function resetAllFilters() {
    state.query = '';
    state.category = 'all';
    state.dateFilter = 'all';
    state.statusFilter = 'all';
    state.page = 1;
    state.extraLoaded = 0;
    if (searchInput) searchInput.value = '';
    if (dateSelect) dateSelect.value = 'all';
    if (statusSelect) statusSelect.value = 'all';
    renderAll();
  }

  // URL initial query support (?danh-muc=su-kien&q=...)
  const params = new URLSearchParams(window.location.search || '');
  const initCat = params.get('danh-muc');
  const initQ = params.get('q');
  const initStatus = params.get('trang-thai');
  if (initCat && api.getCategories().some(function (c) { return c.key === initCat; })) {
    state.category = initCat;
  }
  if (initQ) {
    state.query = initQ;
    if (searchInput) searchInput.value = initQ;
  }
  if (initStatus === 'unread' || initStatus === 'read') {
    state.statusFilter = initStatus;
    if (statusSelect) statusSelect.value = initStatus;
  }

  // Event Bindings
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      state.query = searchInput.value;
      state.page = 1;
      state.extraLoaded = 0;
      renderAll();
    });
  }

  if (searchClear) {
    searchClear.addEventListener('click', function () {
      state.query = '';
      state.page = 1;
      state.extraLoaded = 0;
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      renderAll();
    });
  }

  if (dateSelect) {
    dateSelect.addEventListener('change', function () {
      state.dateFilter = dateSelect.value;
      state.page = 1;
      state.extraLoaded = 0;
      renderAll();
    });
  }

  if (statusSelect) {
    statusSelect.addEventListener('change', function () {
      state.statusFilter = statusSelect.value;
      state.page = 1;
      state.extraLoaded = 0;
      renderAll();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', resetAllFilters);
  }

  if (markAllBtn) {
    markAllBtn.addEventListener('click', function () {
      if (api.markAllAsRead()) {
        showToast('Đã đánh dấu tất cả thông báo là đã đọc!');
      }
    });
  }

  if (catPillsEl) {
    catPillsEl.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-cat-key]');
      if (!btn) return;
      state.category = btn.getAttribute('data-cat-key') || 'all';
      state.page = 1;
      state.extraLoaded = 0;
      renderAll();
    });
  }

  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', function () {
      state.extraLoaded += PAGE_SIZE;
      renderAll();
    });
  }

  if (paginationEl) {
    paginationEl.addEventListener('click', function (e) {
      const numBtn = e.target.closest('[data-page-num]');
      const navBtn = e.target.closest('[data-page-nav]');
      if (numBtn) {
        state.page = parseInt(numBtn.getAttribute('data-page-num'), 10) || 1;
        state.extraLoaded = 0;
        renderAll();
        if (listHeading) listHeading.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (navBtn) {
        const dir = navBtn.getAttribute('data-page-nav');
        state.page = Math.max(1, state.page + (dir === 'next' ? 1 : -1));
        state.extraLoaded = 0;
        renderAll();
        if (listHeading) listHeading.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  // Click any notification card / CTA -> auto mark read immediately before navigation
  document.addEventListener('click', function (e) {
    if (e.target.closest('#ntfEmptyResetBtn')) {
      resetAllFilters();
      return;
    }
    const trigger = e.target.closest('[data-open-notif]');
    if (!trigger) return;
    const id = trigger.getAttribute('data-open-notif');
    if (id) api.markAsRead(id);
  });

  api.subscribe(renderAll);
  renderAll();
})();
