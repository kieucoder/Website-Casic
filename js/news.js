/* ==========================================================================
   CASIC.VN — Hero News Spotlight & Interactive Portal Controller (js/news.js)
   - Section 2: Hero News Spotlight (65% Main Featured + 35% 3-Item Editorial Stack)
   - Section 3: 6 Horizontal Categories (Tất cả tin tức, Hoạt động CASIC,
     Tin công nghệ, Đổi mới sáng tạo, Sự kiện, Hợp tác & Đối tác) + Search & Time
   - Section 4 & 6: 3-Column Latest News Grid + Smooth Transition + Pagination
   - Data source: window.CASIC_NEWS_DATA (34 Verified Authentic CASIC Articles)
   ========================================================================== */

(function () {
  'use strict';

  const NEWS_DATA = Array.isArray(window.CASIC_NEWS_DATA) ? window.CASIC_NEWS_DATA.slice() : [];
  const SOURCE_CATEGORIES = Array.isArray(window.CASIC_NEWS_CATEGORIES) ? window.CASIC_NEWS_CATEGORIES : [];

  const el = {
    heroTotal: document.getElementById('newsHeroTotal'),
    heroCatCount: document.getElementById('newsHeroCatCount'),
    heroLatest: document.getElementById('newsHeroLatest'),
    searchInput: document.getElementById('newsSearchInput'),
    searchClear: document.getElementById('newsSearchClear'),
    timeFilter: document.getElementById('newsTimeFilter'),
    resetBtn: document.getElementById('newsResetBtn'),
    categoryTabs: document.getElementById('newsCategoryTabs'),
    resultStatus: document.getElementById('newsResultStatus'),
    activeChips: document.getElementById('newsActiveChips'),
    featuredSection: document.getElementById('newsFeaturedSection'),
    featuredContainer: document.getElementById('newsFeaturedContainer'),
    listingSection: document.getElementById('newsListingSection'),
    listingHeading: document.getElementById('newsListingHeading'),
    listingMeta: document.getElementById('newsListingMeta'),
    grid: document.getElementById('newsPortalGrid'),
    pagination: document.getElementById('newsPagination')
  };

  if (!el.grid) return;

  const state = {
    query: '',
    category: 'all',
    time: 'all',
    pageSize: 9,
    currentPage: 1
  };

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

  function parseIsoDate(dateStr) {
    if (!dateStr) return 0;
    const parts = dateStr.split('/');
    if (parts.length !== 3) return 0;
    const ts = Date.parse(parts[2] + '-' + parts[1] + '-' + parts[0] + 'T00:00:00Z');
    return Number.isNaN(ts) ? 0 : ts;
  }

  // Strictly newest-first using verified dates from CASIC source
  NEWS_DATA.sort(function (a, b) {
    const diff = parseIsoDate(b.date) - parseIsoDate(a.date);
    if (diff !== 0) return diff;
    return (a.order || 0) - (b.order || 0);
  });

  // Top 4 Spotlight articles (1 Main Featured + 3 Editorial Stack, all unique authentic imagery)
  const SPOTLIGHT_ITEMS = (function () {
    const featured = NEWS_DATA.filter(function (a) { return a.featured; });
    const rest = NEWS_DATA.filter(function (a) { return !a.featured; });
    return featured.concat(rest).slice(0, 4);
  })();
  const SPOTLIGHT_IDS = new Set(SPOTLIGHT_ITEMS.map(function (a) { return a.id; }));

  // 6 Editorial Category Filters mapped accurately onto real CASIC articles (zero fake counts)
  const TECH_KEYWORDS = [
    'cong nghe', 'ai hien than', 'robot', 'luong tu', 'vqlab',
    'tech showcase', 'hat gao xanh', 'cung - cau', 'cung – cau', 'thi truong'
  ];
  const INNOVATION_KEYWORDS = [
    'doi moi sang tao', 'dmst', 'khoi nghiep', 'pii', 'mentors',
    'tai san tri tue', 'so huu tri tue', 'he sinh thai', 'quy phat trien'
  ];

  function articleMatchesKeywords(article, keywords) {
    const text = normalizeText(
      (article.title || '') + ' ' +
      (article.summary || '') + ' ' +
      (Array.isArray(article.tags) ? article.tags.join(' ') : '')
    );
    return keywords.some(function (kw) {
      return text.includes(kw);
    });
  }

  const PORTAL_CATEGORIES = [
    {
      key: 'all',
      label: 'Tất cả tin tức',
      match: function () { return true; }
    },
    {
      key: 'hoat-dong-casic',
      label: 'Hoạt động CASIC',
      match: function (a) {
        return a.category === 'tin-tuc-casic' || a.category === 'hoat-dong';
      }
    },
    {
      key: 'tin-cong-nghe',
      label: 'Tin công nghệ',
      match: function (a) {
        return a.category === 'cong-nghe-dmst' || articleMatchesKeywords(a, TECH_KEYWORDS);
      }
    },
    {
      key: 'doi-moi-sang-tao',
      label: 'Đổi mới sáng tạo',
      match: function (a) {
        return articleMatchesKeywords(a, INNOVATION_KEYWORDS);
      }
    },
    {
      key: 'su-kien',
      label: 'Sự kiện',
      match: function (a) {
        return a.category === 'su-kien';
      }
    },
    {
      key: 'hop-tac-doi-tac',
      label: 'Hợp tác & Đối tác',
      match: function (a) {
        return a.category === 'hop-tac-phat-trien';
      }
    }
  ];

  // Backward-compatible mapping for links from index.html & detail pages (?category=...)
  const LEGACY_CATEGORY_MAP = {
    'tin-tuc-casic': 'hoat-dong-casic',
    'hoat-dong': 'hoat-dong-casic',
    'cong-nghe-dmst': 'tin-cong-nghe',
    'su-kien': 'su-kien',
    'hop-tac-phat-trien': 'hop-tac-doi-tac'
  };

  function getPortalCategory(key) {
    return PORTAL_CATEGORIES.find(function (c) { return c.key === key; }) || PORTAL_CATEGORIES[0];
  }

  function getArticleBadgeLabel(catKey) {
    const map = {
      'tin-tuc-casic': 'Hoạt động CASIC',
      'hoat-dong': 'Hoạt động CASIC',
      'cong-nghe-dmst': 'Tin công nghệ',
      'su-kien': 'Sự kiện',
      'hop-tac-phat-trien': 'Hợp tác & Đối tác'
    };
    if (map[catKey]) return map[catKey];
    const found = SOURCE_CATEGORIES.find(function (c) { return c.key === catKey; });
    return found ? found.label : 'Hoạt động CASIC';
  }

  function isDefaultView() {
    return state.query.trim() === '' && state.category === 'all' && state.time === 'all';
  }

  const CAL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
  const PIN_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
  const ARROW_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';

  /* --------------------------------------------------------------------------
     1. Hero Stats & Filter Controls Initialization
     -------------------------------------------------------------------------- */
  function initHeroStats() {
    if (el.heroTotal) el.heroTotal.textContent = String(NEWS_DATA.length);
    if (el.heroCatCount) el.heroCatCount.textContent = String(PORTAL_CATEGORIES.length).padStart(2, '0');
    if (el.heroLatest && NEWS_DATA.length > 0) {
      el.heroLatest.textContent = NEWS_DATA[0].date || '2026';
    }
  }

  function initTimeOptions() {
    if (!el.timeFilter) return;
    const yearsSet = new Set();
    const monthsMap = new Map();

    NEWS_DATA.forEach(function (a) {
      if (a.year) yearsSet.add(String(a.year));
      if (a.date && a.date.includes('/')) {
        const parts = a.date.split('/');
        if (parts.length === 3) {
          const ym = parts[2] + '-' + parts[1];
          monthsMap.set(ym, (monthsMap.get(ym) || 0) + 1);
        }
      }
    });

    const years = Array.from(yearsSet).sort(function (a, b) { return Number(b) - Number(a); });
    let html = '<option value="all">Tất cả thời gian</option>';
    years.forEach(function (y) {
      const count = NEWS_DATA.filter(function (a) { return String(a.year) === y; }).length;
      html += '<option value="year:' + y + '">Năm ' + y + ' (' + count + ')</option>';
    });

    const sortedMonths = Array.from(monthsMap.keys()).sort().reverse();
    if (sortedMonths.length > 0) {
      html += '<optgroup label="Theo tháng có dữ liệu">';
      sortedMonths.forEach(function (ym) {
        const parts = ym.split('-');
        html += '<option value="month:' + ym + '">Tháng ' + parts[1] + '/' + parts[0] + ' (' + monthsMap.get(ym) + ')</option>';
      });
      html += '</optgroup>';
    }

    el.timeFilter.innerHTML = html;
  }

  function initCategoryTabs() {
    if (!el.categoryTabs) return;
    el.categoryTabs.innerHTML = PORTAL_CATEGORIES.map(function (cat) {
      const count = NEWS_DATA.filter(cat.match).length;
      const active = state.category === cat.key;
      return (
        '<button type="button" role="tab" class="news-cat-btn' + (active ? ' is-active' : '') + '"' +
        ' data-news-cat="' + escapeHtml(cat.key) + '"' +
        ' aria-selected="' + (active ? 'true' : 'false') + '">' +
        '  <span>' + escapeHtml(cat.label) + '</span>' +
        '  <span class="news-cat-btn__count">' + count + '</span>' +
        '</button>'
      );
    }).join('');
  }

  function syncCategoryButtons() {
    if (!el.categoryTabs) return;
    el.categoryTabs.querySelectorAll('[data-news-cat]').forEach(function (btn) {
      const active = btn.getAttribute('data-news-cat') === state.category;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  /* --------------------------------------------------------------------------
     2. SECTION 2 — HERO NEWS SPOTLIGHT (65% Featured + 35% 3-Item Stack)
     -------------------------------------------------------------------------- */
  function renderHeroSpotlight() {
    if (!el.featuredContainer || SPOTLIGHT_ITEMS.length === 0) return;

    const main = SPOTLIGHT_ITEMS[0];
    const sideItems = SPOTLIGHT_ITEMS.slice(1, 4);

    const locationHtml = main.location
      ? '<span class="spotlight-main__location">' + PIN_ICON + '<span>' + escapeHtml(main.location) + '</span></span>'
      : '';

    const mainHtml =
      '<article class="spotlight-main">' +
      '  <a class="spotlight-main__media" href="' + escapeHtml(main.url) + '" aria-label="' + escapeHtml(main.title) + '">' +
      '    <span class="spotlight-main__badge"><span class="spotlight-main__badge-dot" aria-hidden="true"></span>TIN NỔI BẬT</span>' +
      '    <img src="' + escapeHtml(main.image) + '" alt="' + escapeHtml(main.title) + '" fetchpriority="high">' +
      '    <div class="spotlight-main__media-foot">' + locationHtml + '</div>' +
      '  </a>' +
      '  <div class="spotlight-main__body">' +
      '    <div class="news-meta-row">' +
      '      <span class="news-cat-badge news-cat-badge--' + escapeHtml(main.category) + '">' + escapeHtml(getArticleBadgeLabel(main.category)) + '</span>' +
      '      <span class="news-date">' + CAL_ICON + '<time>' + escapeHtml(main.date) + '</time></span>' +
      '    </div>' +
      '    <h3 class="spotlight-main__title"><a href="' + escapeHtml(main.url) + '">' + escapeHtml(main.title) + '</a></h3>' +
      '    <p class="spotlight-main__desc">' + escapeHtml(main.summary) + '</p>' +
      '    <div class="spotlight-main__foot">' +
      '      <span class="spotlight-main__source">' + escapeHtml(main.sourceLabel || 'CASIC TP. Cần Thơ') + '</span>' +
      '      <a class="news-btn news-btn--primary" href="' + escapeHtml(main.url) + '"><span>ĐỌC BÀI VIẾT</span>' + ARROW_ICON + '</a>' +
      '    </div>' +
      '  </div>' +
      '</article>';

    const stackHtml =
      '<aside class="spotlight-stack" aria-label="Tin tiêu điểm tiếp theo">' +
      '  <div class="spotlight-stack__header">' +
      '    <span class="spotlight-stack__heading">TIN ĐÁNG CHÚ Ý</span>' +
      '    <span class="spotlight-stack__count">03 tiêu điểm</span>' +
      '  </div>' +
      '  <div class="spotlight-stack__list">' +
      sideItems.map(function (item) {
        return (
          '<article class="spotlight-item">' +
          '  <a class="spotlight-item__thumb" href="' + escapeHtml(item.url) + '" aria-label="' + escapeHtml(item.title) + '">' +
          '    <img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.title) + '" loading="eager">' +
          '  </a>' +
          '  <div class="spotlight-item__body">' +
          '    <div class="spotlight-item__meta">' +
          '      <span class="spotlight-item__cat">' + escapeHtml(getArticleBadgeLabel(item.category)) + '</span>' +
          '      <span class="spotlight-item__dot" aria-hidden="true"></span>' +
          '      <time class="spotlight-item__date">' + escapeHtml(item.date) + '</time>' +
          '    </div>' +
          '    <h3 class="spotlight-item__title"><a href="' + escapeHtml(item.url) + '">' + escapeHtml(item.title) + '</a></h3>' +
          '    <a class="spotlight-item__link" href="' + escapeHtml(item.url) + '"><span>Xem chi tiết</span>' + ARROW_ICON + '</a>' +
          '  </div>' +
          '</article>'
        );
      }).join('') +
      '  </div>' +
      '</aside>';

    el.featuredContainer.innerHTML = mainHtml + stackHtml;
  }

  /* --------------------------------------------------------------------------
     3. Filtering, Grid Rendering & Pagination
     -------------------------------------------------------------------------- */
  function getFilteredArticles() {
    const q = normalizeText(state.query);
    const activeCat = getPortalCategory(state.category);
    const defaultMode = isDefaultView();

    return NEWS_DATA.filter(function (a) {
      // Avoid repeating the 4 Spotlight hero articles immediately in default grid
      if (defaultMode && SPOTLIGHT_IDS.has(a.id)) return false;

      if (!activeCat.match(a)) return false;

      if (state.time !== 'all') {
        if (state.time.startsWith('year:')) {
          const targetYear = state.time.slice(5);
          if (String(a.year) !== targetYear) return false;
        } else if (state.time.startsWith('month:')) {
          const targetYm = state.time.slice(6);
          const parts = (a.date || '').split('/');
          const itemYm = parts.length === 3 ? parts[2] + '-' + parts[1] : '';
          if (itemYm !== targetYm) return false;
        }
      }

      if (q) {
        const haystack = normalizeText(
          (a.title || '') + ' ' +
          (a.summary || '') + ' ' +
          (a.location || '') + ' ' +
          (a.sourceLabel || '') + ' ' +
          (Array.isArray(a.tags) ? a.tags.join(' ') : '')
        );
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }

  function buildPageNumbers(current, total) {
    if (total <= 7) {
      return Array.from({ length: total }, function (_, idx) { return idx + 1; });
    }
    const pages = [1];
    if (current > 3) pages.push('...');
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let p = start; p <= end; p++) pages.push(p);
    if (current < total - 2) pages.push('...');
    pages.push(total);
    return pages;
  }

  function renderPagination(totalItems, totalPages, startIdx, endIdx) {
    if (!el.pagination) return;
    if (totalItems === 0 || totalPages <= 1) {
      el.pagination.hidden = true;
      el.pagination.innerHTML = '';
      return;
    }

    el.pagination.hidden = false;
    const nums = buildPageNumbers(state.currentPage, totalPages);
    const buttonsHtml = nums.map(function (item) {
      if (item === '...') {
        return '<span class="news-page-ellipsis" aria-hidden="true">…</span>';
      }
      const isActive = item === state.currentPage;
      return (
        '<button type="button" class="news-page-btn' + (isActive ? ' is-active' : '') + '" data-news-page="' + item + '"' +
        (isActive ? ' aria-current="page"' : '') + '>' + item + '</button>'
      );
    }).join('');

    el.pagination.innerHTML =
      '<div class="news-pagination__info">Trang <strong>' + state.currentPage + ' / ' + totalPages + '</strong> • Hiển thị <strong>' + (startIdx + 1) + ' – ' + endIdx + '</strong> trong tổng số <strong>' + totalItems + '</strong> bài viết</div>' +
      '<div class="news-pagination__controls">' +
      '  <button type="button" class="news-page-btn" data-news-page="' + (state.currentPage - 1) + '"' + (state.currentPage <= 1 ? ' disabled' : '') + ' aria-label="Trang trước">' +
      '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>' +
      '    <span>Trang trước</span>' +
      '  </button>' +
      buttonsHtml +
      '  <button type="button" class="news-page-btn" data-news-page="' + (state.currentPage + 1) + '"' + (state.currentPage >= totalPages ? ' disabled' : '') + ' aria-label="Trang tiếp theo">' +
      '    <span>Trang tiếp theo</span>' +
      '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
      '  </button>' +
      '</div>';
  }

  function updateStatusBar(filteredCount, startIdx, endIdx, totalPages) {
    const activeFilters = !isDefaultView();
    if (el.searchClear) el.searchClear.hidden = state.query.length === 0;
    if (el.resetBtn) {
      el.resetBtn.disabled = !activeFilters;
      el.resetBtn.classList.toggle('is-active', activeFilters);
    }

    if (el.resultStatus) {
      if (filteredCount === 0) {
        el.resultStatus.innerHTML = 'Tìm thấy <strong>0</strong> bài viết phù hợp';
      } else if (isDefaultView()) {
        el.resultStatus.innerHTML = 'Tổng cộng <strong>' + NEWS_DATA.length + '</strong> bài viết thực tế (04 tiêu điểm nổi bật + ' + filteredCount + ' tin mới tiếp theo)';
      } else if (totalPages > 1) {
        el.resultStatus.innerHTML = 'Tìm thấy <strong>' + filteredCount + '</strong> bài viết • Đang xem <strong>' + (startIdx + 1) + ' – ' + endIdx + '</strong> (Trang ' + state.currentPage + '/' + totalPages + ')';
      } else {
        el.resultStatus.innerHTML = 'Tìm thấy <strong>' + filteredCount + '</strong> bài viết phù hợp';
      }
    }

    if (el.activeChips) {
      const chips = [];
      if (state.category !== 'all') {
        chips.push('<span class="news-filter-chip">Chuyên mục: ' + escapeHtml(getPortalCategory(state.category).label) + '</span>');
      }
      if (state.query.trim()) {
        chips.push('<span class="news-filter-chip">Từ khóa: “' + escapeHtml(state.query.trim()) + '”</span>');
      }
      if (state.time !== 'all' && el.timeFilter) {
        const selectedOpt = el.timeFilter.options[el.timeFilter.selectedIndex];
        const label = selectedOpt ? selectedOpt.textContent.replace(/\s*\(\d+\)$/, '') : state.time;
        chips.push('<span class="news-filter-chip">Thời gian: ' + escapeHtml(label) + '</span>');
      }
      el.activeChips.innerHTML = chips.join('');
    }

    if (el.listingHeading) {
      el.listingHeading.textContent = isDefaultView()
        ? 'TIN TỨC MỚI NHẤT'
        : getPortalCategory(state.category).label.toUpperCase();
    }
    if (el.listingMeta) {
      el.listingMeta.textContent = filteredCount + ' bài viết • Sắp xếp mới nhất';
    }
  }

  function syncUrlQuery() {
    try {
      const params = new URLSearchParams();
      if (state.category !== 'all') params.set('category', state.category);
      if (state.time !== 'all') params.set('time', state.time);
      if (state.query.trim()) params.set('q', state.query.trim());
      if (state.currentPage > 1) params.set('page', String(state.currentPage));
      const qs = params.toString();
      const nextUrl = window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
      window.history.replaceState(null, '', nextUrl);
    } catch (_) {}
  }

  function renderNewsGrid(animate) {
    const filtered = getFilteredArticles();
    const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
    if (state.currentPage > totalPages) state.currentPage = totalPages;
    if (state.currentPage < 1) state.currentPage = 1;

    const startIdx = (state.currentPage - 1) * state.pageSize;
    const endIdx = Math.min(startIdx + state.pageSize, filtered.length);
    const pageItems = filtered.slice(startIdx, endIdx);

    updateStatusBar(filtered.length, startIdx, endIdx, totalPages);
    syncUrlQuery();

    const paint = function () {
      if (filtered.length === 0) {
        el.grid.innerHTML =
          '<div class="news-empty-state" role="status">' +
          '  <span class="news-empty-state__icon" aria-hidden="true">' +
          '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/><path d="M8 11h6"/></svg>' +
          '  </span>' +
          '  <h3>Không tìm thấy bài viết phù hợp</h3>' +
          '  <p>Không có tin tức hoặc sự kiện nào khớp với điều kiện tìm kiếm và bộ lọc bạn đang chọn. Hãy thử từ khóa khác hoặc đặt lại bộ lọc.</p>' +
          '  <button type="button" class="news-btn news-btn--primary" id="newsEmptyResetBtn">Xem tất cả tin tức</button>' +
          '</div>';
        const emptyReset = document.getElementById('newsEmptyResetBtn');
        if (emptyReset) emptyReset.addEventListener('click', resetAllFilters);
        renderPagination(0, 0, 0, 0);
        return;
      }

      el.grid.innerHTML = pageItems.map(function (item) {
        const badgeLabel = getArticleBadgeLabel(item.category);
        return (
          '<article class="news-portal-card">' +
          '  <a class="news-portal-card__media" href="' + escapeHtml(item.url) + '" aria-label="' + escapeHtml(item.title) + '">' +
          '    <span class="news-portal-card__badge-float">' + escapeHtml(badgeLabel) + '</span>' +
          '    <img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.title) + '" loading="lazy">' +
          '  </a>' +
          '  <div class="news-portal-card__body">' +
          '    <div class="news-meta-row">' +
          '      <span class="news-date">' + CAL_ICON + '<time>' + escapeHtml(item.date) + '</time></span>' +
          '    </div>' +
          '    <h3 class="news-portal-card__title"><a href="' + escapeHtml(item.url) + '">' + escapeHtml(item.title) + '</a></h3>' +
          '    <p class="news-portal-card__desc">' + escapeHtml(item.summary) + '</p>' +
          '    <div class="news-portal-card__foot">' +
          '      <span class="news-portal-card__source" title="' + escapeHtml(item.sourceLabel || 'CASIC Cần Thơ') + '">' + escapeHtml(item.sourceLabel || 'CASIC Cần Thơ') + '</span>' +
          '      <a class="news-read-link" href="' + escapeHtml(item.url) + '"><span>Xem Chi Tiết</span>' + ARROW_ICON + '</a>' +
          '    </div>' +
          '  </div>' +
          '</article>'
        );
      }).join('');

      renderPagination(filtered.length, totalPages, startIdx, endIdx);
    };

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (animate && !reducedMotion) {
      el.grid.classList.add('is-updating');
      setTimeout(function () {
        paint();
        requestAnimationFrame(function () {
          el.grid.classList.remove('is-updating');
        });
      }, 120);
    } else {
      paint();
    }
  }

  function resetAllFilters() {
    state.query = '';
    state.category = 'all';
    state.time = 'all';
    state.currentPage = 1;
    if (el.searchInput) el.searchInput.value = '';
    if (el.timeFilter) el.timeFilter.value = 'all';
    syncCategoryButtons();
    renderNewsGrid(true);
  }

  function hydrateStateFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawCat = params.get('category');
      if (rawCat) {
        const mapped = LEGACY_CATEGORY_MAP[rawCat] || rawCat;
        if (PORTAL_CATEGORIES.some(function (c) { return c.key === mapped; })) {
          state.category = mapped;
        }
      }
      const q = params.get('q');
      if (q) {
        state.query = q;
        if (el.searchInput) el.searchInput.value = q;
      }
      const t = params.get('time');
      if (t && el.timeFilter && Array.from(el.timeFilter.options).some(function (o) { return o.value === t; })) {
        state.time = t;
        el.timeFilter.value = t;
      }
      const pg = parseInt(params.get('page') || '', 10);
      if (!Number.isNaN(pg) && pg >= 1) state.currentPage = pg;
    } catch (_) {}
  }

  /* --------------------------------------------------------------------------
     4. Event Bindings
     -------------------------------------------------------------------------- */
  if (el.categoryTabs) {
    el.categoryTabs.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-news-cat]');
      if (!btn) return;
      const nextCat = btn.getAttribute('data-news-cat') || 'all';
      if (nextCat === state.category) return;
      state.category = nextCat;
      state.currentPage = 1;
      syncCategoryButtons();
      renderNewsGrid(true);
    });
  }

  if (el.searchInput) {
    el.searchInput.addEventListener('input', function () {
      state.query = el.searchInput.value;
      state.currentPage = 1;
      renderNewsGrid(false);
    });
    el.searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        state.query = el.searchInput.value;
        state.currentPage = 1;
        renderNewsGrid(true);
        if (el.listingSection) {
          const y = el.listingSection.getBoundingClientRect().top + window.scrollY - 92;
          window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        }
      }
    });
  }

  if (el.searchClear && el.searchInput) {
    el.searchClear.addEventListener('click', function () {
      state.query = '';
      state.currentPage = 1;
      el.searchInput.value = '';
      renderNewsGrid(true);
      el.searchInput.focus();
    });
  }

  if (el.timeFilter) {
    el.timeFilter.addEventListener('change', function () {
      state.time = el.timeFilter.value || 'all';
      state.currentPage = 1;
      renderNewsGrid(true);
    });
  }

  if (el.resetBtn) {
    el.resetBtn.addEventListener('click', resetAllFilters);
  }

  if (el.pagination) {
    el.pagination.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-news-page]');
      if (!btn || btn.disabled) return;
      const targetPage = parseInt(btn.getAttribute('data-news-page'), 10);
      if (Number.isNaN(targetPage) || targetPage === state.currentPage) return;
      state.currentPage = targetPage;
      renderNewsGrid(true);
      if (el.listingSection) {
        const y = el.listingSection.getBoundingClientRect().top + window.scrollY - 88;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    });
  }

  // Boot
  initHeroStats();
  initTimeOptions();
  initCategoryTabs();
  hydrateStateFromUrl();
  syncCategoryButtons();
  renderHeroSpotlight();
  renderNewsGrid(false);
})();
