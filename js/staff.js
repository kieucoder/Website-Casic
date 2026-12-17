/* ==========================================================================
   CASIC.VN — Official Staff Directory (31 Members)
   - Consumes shared dataset window.CASIC_STAFF_DATA (js/staff-data.js)
   - Navigates directly to dedicated profile detail page: nhan-su.html?id=<id>
   - Zero modal popups / overlays / prev-next modal navigation
   - Preserves filter, search, pagination, and scroll position when returning
   ========================================================================== */

(function () {
  'use strict';

  const DATA = window.CASIC_STAFF_DATA;
  if (!DATA) return;

  const IS_SUBDIR = Boolean(
    window.location &&
    window.location.pathname &&
    window.location.pathname.toLowerCase().includes('/gioithieu/')
  );

  function loadLiveDirectory() {
    if (window.CASIC_FRONTEND_STAFF && typeof window.CASIC_FRONTEND_STAFF.getMergedDirectory === 'function') {
      return window.CASIC_FRONTEND_STAFF.getMergedDirectory(DATA);
    }
    return { LEADERS: DATA.LEADERS, MEMBERS: DATA.MEMBERS };
  }

  let liveDir = loadLiveDirectory();
  let LEADERS = liveDir.LEADERS;
  let MEMBERS = liveDir.MEMBERS;

  const execGrid = document.getElementById('execTeamGrid');
  const staffGrid = document.getElementById('staffTeamGrid');
  const PAGE_SIZE = (staffGrid && parseInt(staffGrid.getAttribute('data-page-size'), 10)) || 12;
  const filterBar = document.getElementById('staffFilterBar');
  const searchInput = document.getElementById('staffSearchInput');
  const searchClearBtn = document.getElementById('staffSearchClear');
  const countLabel = document.getElementById('staffCountLabel');
  const paginationEl = document.getElementById('staffPagination');
  const directorySection = document.getElementById('doi-ngu-can-bo');

  let activeFilter = 'all';
  let searchQuery = '';
  let currentPage = 1;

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
      .replace(/đ/g, 'd');
  }

  function saveReturnState(staffId) {
    try {
      sessionStorage.setItem(
        DATA.RETURN_STATE_KEY,
        JSON.stringify({
          filter: activeFilter,
          query: searchQuery,
          page: currentPage,
          scrollY: Math.round(window.scrollY || 0),
          staffId: staffId || null,
          ts: Date.now()
        })
      );
    } catch {}
  }

  function readAndConsumeReturnState() {
    const params = new URLSearchParams(window.location.search || '');
    const shouldRestore =
      params.get('restoreStaff') === '1' ||
      window.location.hash === '#doi-ngu-nhan-su';
    if (!shouldRestore) return null;

    try {
      const raw = sessionStorage.getItem(DATA.RETURN_STATE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.ts || Date.now() - parsed.ts > 30 * 60 * 1000) {
        sessionStorage.removeItem(DATA.RETURN_STATE_KEY);
        return null;
      }
      sessionStorage.removeItem(DATA.RETURN_STATE_KEY);
      return parsed;
    } catch {
      return null;
    }
  }

  function renderLeaders() {
    if (!execGrid) return;
    execGrid.innerHTML = LEADERS.map(function (leader) {
      const cardClass = leader.isDirector ? 'exec-card exec-card--director' : 'exec-card';
      const href = DATA.getDetailUrl(leader, IS_SUBDIR);
      const imgSrc = DATA.resolveImg(leader.img, IS_SUBDIR);
      const mAttr = leader.imageMediaKey ? (' data-media-key="' + escapeHtml(leader.imageMediaKey) + '"') : '';
      return (
        '<a class="' + cardClass + '" href="' + escapeHtml(href) + '" data-staff-id="' + escapeHtml(leader.id) + '" aria-label="Xem hồ sơ chi tiết ' + escapeHtml(leader.name) + ' — ' + escapeHtml(leader.role) + '">' +
        '  <div class="exec-card__top">' +
        '    <div class="exec-card__photo">' +
        '      <img src="' + escapeHtml(imgSrc) + '"' + mAttr + ' alt="' + escapeHtml(leader.name) + ' — ' + escapeHtml(leader.role) + '" loading="eager">' +
        '    </div>' +
        '  </div>' +
        '  <div class="exec-card__body">' +
        '    <span class="exec-card__role">' + escapeHtml(leader.role) + '</span>' +
        '    <h3 class="exec-card__name">' + escapeHtml(leader.name) + '</h3>' +
        '    <p class="exec-card__degree">' + escapeHtml(leader.degree) + '</p>' +
        '    <p class="exec-card__summary">' + escapeHtml(leader.strength) + '</p>' +
        '    <span class="exec-card__cta">Xem hồ sơ chi tiết <span aria-hidden="true">→</span></span>' +
        '  </div>' +
        '</a>'
      );
    }).join('');
    if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      window.CASIC_MEDIA_STORE.hydrateImages(execGrid);
    }
  }

  function renderPagination(totalItems, totalPages, startIdx, endIdx) {
    if (!paginationEl) return;
    if (totalPages <= 1) {
      paginationEl.hidden = true;
      paginationEl.innerHTML = '';
      return;
    }

    paginationEl.hidden = false;
    const pageButtons = [];
    for (let p = 1; p <= totalPages; p++) {
      pageButtons.push(
        '<button type="button" class="staff-page-btn' + (p === currentPage ? ' is-active' : '') + '" data-staff-page="' + p + '"' +
        (p === currentPage ? ' aria-current="page"' : '') + '>' + p + '</button>'
      );
    }

    paginationEl.innerHTML =
      '<span class="staff-pagination__info">Trang <strong>' + currentPage + ' / ' + totalPages + '</strong> • Đang hiển thị <strong>' + (startIdx + 1) + ' – ' + endIdx + '</strong> trên tổng ' + totalItems + ' nhân sự</span>' +
      '<div class="staff-pagination__controls">' +
      '  <button type="button" class="staff-page-btn" data-staff-page="' + (currentPage - 1) + '"' + (currentPage <= 1 ? ' disabled' : '') + ' aria-label="Trang trước">' +
      '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>' +
      '    <span>Trước</span>' +
      '  </button>' +
      pageButtons.join('') +
      '  <button type="button" class="staff-page-btn" data-staff-page="' + (currentPage + 1) + '"' + (currentPage >= totalPages ? ' disabled' : '') + ' aria-label="Trang tiếp theo">' +
      '    <span>Tiếp</span>' +
      '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
      '  </button>' +
      '</div>';
  }

  function renderStaff() {
    if (!staffGrid) return;
    const q = normalizeText(searchQuery.trim());
    const filtered = MEMBERS.filter(function (m) {
      const matchGroup = activeFilter === 'all' || m.group === activeFilter;
      if (!matchGroup) return false;
      if (!q) return true;
      return (
        normalizeText(m.name).includes(q) ||
        normalizeText(m.role).includes(q) ||
        normalizeText(m.tag).includes(q) ||
        normalizeText(m.category).includes(q)
      );
    });

    if (searchClearBtn) {
      searchClearBtn.hidden = searchQuery.length === 0;
    }

    if (filtered.length === 0) {
      if (countLabel) {
        countLabel.textContent = '0 kết quả phù hợp';
      }
      if (paginationEl) {
        paginationEl.hidden = true;
        paginationEl.innerHTML = '';
      }
      staffGrid.innerHTML =
        '<div class="staff-empty">' +
        '  <p>Không tìm thấy nhân sự phù hợp với từ khóa "<strong>' + escapeHtml(searchQuery) + '</strong>".</p>' +
        '  <button type="button" class="btn btn--outline btn--sm" id="staffResetFilter">Xem tất cả nhân sự</button>' +
        '</div>';
      const resetBtn = document.getElementById('staffResetFilter');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          activeFilter = 'all';
          searchQuery = '';
          currentPage = 1;
          if (searchInput) searchInput.value = '';
          syncFilterButtons();
          renderStaff();
        });
      }
      return;
    }

    const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const startIdx = (currentPage - 1) * PAGE_SIZE;
    const endIdx = Math.min(startIdx + PAGE_SIZE, filtered.length);
    const pageItems = filtered.slice(startIdx, endIdx);

    if (countLabel) {
      if (totalPages > 1) {
        countLabel.textContent = 'Hiển thị ' + (startIdx + 1) + ' – ' + endIdx + ' / ' + filtered.length + ' cán bộ – chuyên viên (Trang ' + currentPage + '/' + totalPages + ')';
      } else {
        countLabel.textContent = 'Hiển thị ' + filtered.length + ' cán bộ – chuyên viên';
      }
    }

    staffGrid.innerHTML = pageItems.map(function (member) {
      const href = DATA.getDetailUrl(member, IS_SUBDIR);
      const imgSrc = DATA.resolveImg(member.img, IS_SUBDIR);
      const mAttr = member.imageMediaKey ? (' data-media-key="' + escapeHtml(member.imageMediaKey) + '"') : '';
      return (
        '<a class="staff-card" href="' + escapeHtml(href) + '" data-staff-id="' + escapeHtml(member.id) + '" aria-label="Xem hồ sơ chi tiết ' + escapeHtml(member.name) + ' — ' + escapeHtml(member.role) + '">' +
        '  <div class="staff-card__photo">' +
        '    <img src="' + escapeHtml(imgSrc) + '"' + mAttr + ' alt="' + escapeHtml(member.name) + ' — ' + escapeHtml(member.role) + '" loading="lazy">' +
        '  </div>' +
        '  <span class="staff-card__tag">' + escapeHtml(member.tag) + '</span>' +
        '  <h3 class="staff-card__name">' + escapeHtml(member.name) + '</h3>' +
        '  <p class="staff-card__role">' + escapeHtml(member.role) + '</p>' +
        '  <span class="staff-card__more">Chi tiết hồ sơ <span aria-hidden="true">→</span></span>' +
        '</a>'
      );
    }).join('');

    renderPagination(filtered.length, totalPages, startIdx, endIdx);
    if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      window.CASIC_MEDIA_STORE.hydrateImages(staffGrid);
    }
  }

  function syncFilterButtons() {
    if (!filterBar) return;
    filterBar.querySelectorAll('[data-staff-filter]').forEach(function (btn) {
      const isActive = btn.getAttribute('data-staff-filter') === activeFilter;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function handleCardLinkClick(e) {
    const card = e.target.closest('a[data-staff-id]');
    if (!card) return;
    const id = parseInt(card.getAttribute('data-staff-id'), 10);
    saveReturnState(Number.isNaN(id) ? null : id);
  }

  if (execGrid) execGrid.addEventListener('click', handleCardLinkClick);
  if (staffGrid) staffGrid.addEventListener('click', handleCardLinkClick);

  if (filterBar) {
    filterBar.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-staff-filter]');
      if (!btn) return;
      activeFilter = btn.getAttribute('data-staff-filter');
      currentPage = 1;
      syncFilterButtons();
      renderStaff();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      searchQuery = searchInput.value;
      currentPage = 1;
      renderStaff();
    });
  }

  if (searchClearBtn && searchInput) {
    searchClearBtn.addEventListener('click', function () {
      searchQuery = '';
      currentPage = 1;
      searchInput.value = '';
      renderStaff();
      searchInput.focus();
    });
  }

  if (paginationEl) {
    paginationEl.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-staff-page]');
      if (!btn || btn.disabled) return;
      const nextPage = parseInt(btn.getAttribute('data-staff-page'), 10);
      if (Number.isNaN(nextPage) || nextPage === currentPage) return;
      currentPage = nextPage;
      renderStaff();
      if (directorySection) {
        const y = directorySection.getBoundingClientRect().top + window.scrollY - 120;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    });
  }

  // Restore saved filter / pagination / scroll position when returning from nhan-su.html
  const restored = readAndConsumeReturnState();
  if (restored) {
    if (restored.filter) activeFilter = restored.filter;
    if (typeof restored.query === 'string') {
      searchQuery = restored.query;
      if (searchInput) searchInput.value = searchQuery;
    }
    if (typeof restored.page === 'number' && restored.page >= 1) {
      currentPage = restored.page;
    }
    syncFilterButtons();
  }

  renderLeaders();
  renderStaff();

  if (window.CASIC_FRONTEND_STAFF && typeof window.CASIC_FRONTEND_STAFF.subscribe === 'function') {
    window.CASIC_FRONTEND_STAFF.subscribe(function () {
      liveDir = loadLiveDirectory();
      LEADERS = liveDir.LEADERS;
      MEMBERS = liveDir.MEMBERS;
      renderLeaders();
      renderStaff();
    });
  }

  if (restored) {
    if (window.history && window.history.replaceState) {
      const cleanUrl = window.location.pathname + '#doi-ngu-nhan-su';
      window.history.replaceState(null, '', cleanUrl);
    }

    const scrollBack = function () {
      const targetCard = restored.staffId
        ? document.querySelector('a[data-staff-id="' + restored.staffId + '"]')
        : null;
      if (targetCard) {
        const y = Math.max(0, Math.round(targetCard.getBoundingClientRect().top + window.scrollY - 180));
        window.scrollTo({ top: y, behavior: 'auto' });
      } else if (typeof restored.scrollY === 'number' && restored.scrollY > 0) {
        window.scrollTo({ top: restored.scrollY, behavior: 'auto' });
      }
    };

    requestAnimationFrame(function () {
      scrollBack();
      setTimeout(scrollBack, 180);
    });
  }
})();
