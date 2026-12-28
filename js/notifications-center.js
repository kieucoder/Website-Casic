/* ==========================================================================
   CASIC.VN — PREMIUM NOTIFICATION CENTER PAGE CONTROLLER (js/notifications-center.js)
   Powers thong-bao.html:
   - Status Tabs (Tất cả / Chưa đọc / Đã đọc) with live counts
   - Live Search (Vietnamese accent-insensitive), Category Dropdown & Pills
   - Sort Order (Mới nhất / Cũ nhất) & Mark All Read
   - Featured Notification Spotlight + 3/2/1-col Notification Card Grid
   - Full Pagination (Range display, Prev / Page Numbers / Next, Page-size 6/9/12)
   - Live sync with Header Bell Badge via CASIC_NOTIFICATIONS_API
   ========================================================================== */

(function () {
  'use strict';

  const api = window.CASIC_NOTIFICATIONS_API;
  if (!api) return;

  const state = {
    query: '',
    category: 'all',
    statusFilter: 'all', // 'all' | 'unread' | 'read'
    sortOrder: 'newest', // 'newest' | 'oldest'
    pageSize: 6,
    page: 1
  };

  // DOM References
  const statTotalEl = document.getElementById('ntfStatTotal');
  const statUnreadEl = document.getElementById('ntfStatUnread');
  const scopeLabelEl = document.getElementById('ntfScopeLabel');
  const heroMarkAllBtn = document.getElementById('ntfCenterMarkAll');
  const toolbarMarkAllBtn = document.getElementById('ntfToolbarMarkAll');
  const statusTabBtns = Array.from(document.querySelectorAll('[data-status-tab]'));
  const tabAllCountEl = document.getElementById('ntfTabAllCount');
  const tabUnreadCountEl = document.getElementById('ntfTabUnreadCount');
  const tabReadCountEl = document.getElementById('ntfTabReadCount');
  const tabImportantCountEl = document.getElementById('ntfTabImportantCount');
  const searchInput = document.getElementById('ntfSearchInput');
  const searchClear = document.getElementById('ntfSearchClear');
  const categorySelect = document.getElementById('ntfCategorySelect');
  const sortSelect = document.getElementById('ntfSortSelect');
  const resetBtn = document.getElementById('ntfResetFilters');
  const catPillsEl = document.getElementById('ntfCatPills');
  const resultMetaEl = document.getElementById('ntfResultMeta');
  const featuredSection = document.getElementById('ntfFeaturedSection');
  const featuredSlot = document.getElementById('ntfFeaturedSlot');
  const listHeading = document.getElementById('ntfListHeading');
  const gridEl = document.getElementById('ntfGrid');
  const paginationWrap = document.getElementById('ntfPaginationWrap');
  const pageRangeInfo = document.getElementById('ntfPageRangeInfo');
  const paginationEl = document.getElementById('ntfPagination');
  const pageSizeSelect = document.getElementById('ntfPageSizeSelect');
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
      state.statusFilter !== 'all' ||
      state.sortOrder !== 'newest'
    );
  }

  function getFilteredItems(allItems) {
    const qNorm = normalizeText(state.query);
    const filtered = allItems.filter(function (item) {
      if (state.category !== 'all' && item.category !== state.category) return false;
      if (state.statusFilter === 'unread' && item.isRead) return false;
      if (state.statusFilter === 'read' && !item.isRead) return false;
      if (state.statusFilter === 'important' && !item.isImportant && !item.isPinned && !item.featured) return false;
      if (qNorm) {
        const hay = normalizeText(
          item.title + ' ' + item.summary + ' ' + (item.location || '') + ' ' + (item.sourceLabel || '') + ' ' + item.categoryMeta.label
        );
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });

    filtered.sort(function (a, b) {
      const ta = new Date(a.publishedAt).getTime();
      const tb = new Date(b.publishedAt).getTime();
      return state.sortOrder === 'oldest' ? ta - tb : tb - ta;
    });

    return filtered;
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
      '<button type="button" class="ntf-cat-pill' + (state.category === 'all' ? ' is-active' : '') + '" data-cat-key="all" aria-pressed="' + (state.category === 'all') + '">' +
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
          ' aria-pressed="' + active + '"' +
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
    const detailHref = feat.customUrl ? feat.customUrl : 'chi-tiet-thong-bao.html?id=' + encodeURIComponent(feat.id);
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

    const featMediaAttr = feat.imageMediaKey ? (' data-media-key="' + escapeHtml(feat.imageMediaKey) + '"') : '';
    featuredSlot.innerHTML =
      '<article class="ntf-featured-card" data-notif-card="' + escapeHtml(feat.id) + '">' +
      '  <a class="ntf-featured-card__media" href="' + escapeHtml(detailHref) + '" data-open-notif="' + escapeHtml(feat.id) + '">' +
      '    <span class="ntf-featured-ribbon">Thông báo nổi bật</span>' +
      '    <img src="' + escapeHtml(feat.image) + '"' + featMediaAttr + ' alt="' + escapeHtml(feat.title) + '">' +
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
    const detailHref = item.customUrl ? item.customUrl : 'chi-tiet-thong-bao.html?id=' + encodeURIComponent(item.id);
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

    const cardMediaAttr = item.imageMediaKey ? (' data-media-key="' + escapeHtml(item.imageMediaKey) + '"') : '';
    return (
      '<article class="ntf-card ' + (item.isRead ? 'is-read' : 'is-unread') + '" data-notif-card="' + escapeHtml(item.id) + '">' +
      '  <a class="ntf-card__media" href="' + escapeHtml(detailHref) + '" data-open-notif="' + escapeHtml(item.id) + '" aria-label="' + escapeHtml(item.title) + '">' +
      '    <img src="' + escapeHtml(item.image) + '"' + cardMediaAttr + ' alt="' + escapeHtml(item.title) + '" loading="lazy">' +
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

  function renderPagination(totalItems, totalPages, startIdx, endIdx) {
    if (!paginationWrap || !paginationEl) return;

    if (totalItems === 0) {
      paginationWrap.style.display = 'none';
      return;
    }
    paginationWrap.style.display = '';

    if (pageRangeInfo) {
      const from = startIdx + 1;
      const to = Math.min(endIdx, totalItems);
      pageRangeInfo.innerHTML =
        'Hiển thị <strong>' + from + '–' + to + '</strong> trên tổng số <strong>' + totalItems + '</strong> thông báo';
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

  function handleMarkAllRead() {
    if (api.markAllAsRead()) {
      showToast('Đã đánh dấu tất cả thông báo là đã đọc!');
    }
  }

  function renderAll() {
    const allItems = api.getAll();
    const unreadCount = allItems.filter(function (n) { return !n.isRead; }).length;
    const readCount = allItems.length - unreadCount;
    const importantCount = allItems.filter(function (n) { return Boolean(n.isImportant || n.isPinned || n.featured); }).length;
    const filtered = getFilteredItems(allItems);

    // Update Hero KPI Stats & Mark-all buttons
    if (statTotalEl) statTotalEl.textContent = String(allItems.length);
    if (statUnreadEl) statUnreadEl.textContent = String(unreadCount);
    if (heroMarkAllBtn) heroMarkAllBtn.disabled = unreadCount === 0;
    if (toolbarMarkAllBtn) toolbarMarkAllBtn.disabled = unreadCount === 0;
    if (scopeLabelEl) {
      const span = scopeLabelEl.querySelector('span:last-child');
      if (span) span.textContent = api.getUserScopeLabel();
    }

    // Update Toolbar Status Tabs
    if (tabAllCountEl) tabAllCountEl.textContent = String(allItems.length);
    if (tabUnreadCountEl) tabUnreadCountEl.textContent = String(unreadCount);
    if (tabReadCountEl) tabReadCountEl.textContent = String(readCount);
    if (tabImportantCountEl) tabImportantCountEl.textContent = String(importantCount);
    statusTabBtns.forEach(function (btn) {
      const key = btn.getAttribute('data-status-tab');
      const active = key === state.statusFilter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    // Sync dropdown controls
    if (categorySelect && categorySelect.value !== state.category) {
      categorySelect.value = state.category;
    }
    if (sortSelect && sortSelect.value !== state.sortOrder) {
      sortSelect.value = state.sortOrder;
    }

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
      } else if (state.statusFilter === 'important') {
        listHeading.textContent = 'Thông báo quan trọng & nổi bật';
      } else if (state.query.trim()) {
        listHeading.textContent = 'Kết quả tìm kiếm';
      } else {
        listHeading.textContent = state.sortOrder === 'oldest' ? 'Thông báo từ cũ nhất' : 'Tất cả thông báo mới nhất';
      }
    }

    const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;

    const startIdx = (state.page - 1) * state.pageSize;
    const endIdx = startIdx + state.pageSize;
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
          '  <p>Vui lòng thử từ khóa khác hoặc nhấn "Xóa toàn bộ bộ lọc" để xem đầy đủ thông báo từ CASIC.</p>' +
          '  <button type="button" class="ntf-empty-reset-btn" id="ntfEmptyResetBtn">Xóa toàn bộ bộ lọc</button>' +
          '</div>';
      } else {
        gridEl.innerHTML = visibleItems.map(renderCard).join('');
      }
    }

    renderPagination(filtered.length, totalPages, startIdx, endIdx);
    if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      window.CASIC_MEDIA_STORE.hydrateImages(document.body);
    }
  }

  function resetAllFilters() {
    state.query = '';
    state.category = 'all';
    state.statusFilter = 'all';
    state.sortOrder = 'newest';
    state.page = 1;
    if (searchInput) searchInput.value = '';
    if (categorySelect) categorySelect.value = 'all';
    if (sortSelect) sortSelect.value = 'newest';
    renderAll();
  }

  // URL initial query support (?danh-muc=su-kien&q=...&trang-thai=unread)
  const params = new URLSearchParams(window.location.search || '');
  const initCatRaw = params.get('danh-muc');
  const initQ = params.get('q');
  const initStatus = params.get('trang-thai');
  if (initCatRaw) {
    const meta = api.getCategoryMeta(initCatRaw);
    if (meta && api.getCategories().some(function (c) { return c.key === meta.key; })) {
      state.category = meta.key;
    }
  }
  if (initQ) {
    state.query = initQ;
    if (searchInput) searchInput.value = initQ;
  }
  if (initStatus === 'unread' || initStatus === 'read') {
    state.statusFilter = initStatus;
  }

  // Event Bindings
  statusTabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.statusFilter = btn.getAttribute('data-status-tab') || 'all';
      state.page = 1;
      renderAll();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      state.query = searchInput.value;
      state.page = 1;
      renderAll();
    });
  }

  if (searchClear) {
    searchClear.addEventListener('click', function () {
      state.query = '';
      state.page = 1;
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      renderAll();
    });
  }

  if (categorySelect) {
    categorySelect.addEventListener('change', function () {
      state.category = categorySelect.value || 'all';
      state.page = 1;
      renderAll();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', function () {
      state.sortOrder = sortSelect.value === 'oldest' ? 'oldest' : 'newest';
      state.page = 1;
      renderAll();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', resetAllFilters);
  }

  if (heroMarkAllBtn) {
    heroMarkAllBtn.addEventListener('click', handleMarkAllRead);
  }

  if (toolbarMarkAllBtn) {
    toolbarMarkAllBtn.addEventListener('click', handleMarkAllRead);
  }

  if (catPillsEl) {
    catPillsEl.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-cat-key]');
      if (!btn) return;
      state.category = btn.getAttribute('data-cat-key') || 'all';
      state.page = 1;
      renderAll();
    });
  }

  if (pageSizeSelect) {
    pageSizeSelect.addEventListener('change', function () {
      const val = parseInt(pageSizeSelect.value, 10);
      state.pageSize = val === 9 || val === 12 ? val : 6;
      state.page = 1;
      renderAll();
    });
  }

  if (paginationEl) {
    paginationEl.addEventListener('click', function (e) {
      const numBtn = e.target.closest('[data-page-num]');
      const navBtn = e.target.closest('[data-page-nav]');
      if (numBtn) {
        state.page = parseInt(numBtn.getAttribute('data-page-num'), 10) || 1;
        renderAll();
        if (listHeading) listHeading.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (navBtn) {
        const dir = navBtn.getAttribute('data-page-nav');
        state.page = Math.max(1, state.page + (dir === 'next' ? 1 : -1));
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
