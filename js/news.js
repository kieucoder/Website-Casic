/* ==========================================================================
   CASIC.VN — Trang 1: Tin tức & Sự kiện Controller (js/news.js)
   - Section 1: Real data stats (total articles, category count, latest date)
   - Section 3: Featured Events Spotlight (1 Poster + up to 3 Tickets,
     sorted by start_at, strictly is_featured === true, plus All-Events modal)
   - Section 4: Featured News (1 Spotlight Hero + 3 Trending 96px numbered)
   - Section 5: Filter Tabs + Search + Time Range synced with ?category=&q=&range=&page=
   - Section 6: Latest News Grid (first card spans 2 cols) + Pagination
   ========================================================================== */
(function () {
  'use strict';

  let NEWS_DATA = [];
  let SPOTLIGHT_ITEMS = [];
  let SPOTLIGHT_IDS = new Set();
  const UI = window.CASIC_UI;
  const EV = window.CASIC_EVENTS;

  const el = {
    heroTotal: document.getElementById('newsHeroTotal'),
    heroCatCount: document.getElementById('newsHeroCatCount'),
    heroLatest: document.getElementById('newsHeroLatest'),
    eventsHeader: document.getElementById('eventsSpotlightHeader'),
    eventPosterSlot: document.getElementById('eventPosterSlot'),
    eventTicketsSlot: document.getElementById('eventTicketsSlot'),
    allEventsModal: document.getElementById('allEventsModal'),
    allEventsList: document.getElementById('allEventsList'),
    allEventsCount: document.getElementById('allEventsCount'),
    closeAllEventsBtn: document.getElementById('closeAllEventsBtn'),
    featuredNewsHeader: document.getElementById('featuredNewsHeader'),
    featuredContainer: document.getElementById('newsFeaturedContainer'),
    latestNewsHeader: document.getElementById('latestNewsHeader'),
    categoryTabs: document.getElementById('newsCategoryTabs'),
    searchInput: document.getElementById('newsSearchInput'),
    searchClear: document.getElementById('newsSearchClear'),
    timeFilter: document.getElementById('newsTimeFilter'),
    resetBtn: document.getElementById('newsResetBtn'),
    resultStatus: document.getElementById('newsResultStatus'),
    activeChips: document.getElementById('newsActiveChips'),
    grid: document.getElementById('newsPortalGrid'),
    pagination: document.getElementById('newsPagination')
  };

  if (!el.grid || !UI || !EV) return;

  const state = {
    category: 'all',
    q: '',
    range: 'all',
    pageSize: 8,
    page: 1
  };

  let allEventsCache = [];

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

  function refreshNewsDataset() {
    const raw = (window.CASIC_FRONTEND_NEWS && typeof window.CASIC_FRONTEND_NEWS.getMergedArticles === 'function')
      ? window.CASIC_FRONTEND_NEWS.getMergedArticles(window.CASIC_NEWS_DATA)
      : (Array.isArray(window.CASIC_NEWS_DATA) ? window.CASIC_NEWS_DATA.slice() : []);

    raw.sort(function (a, b) {
      const diff = parseIsoDate(b.date) - parseIsoDate(a.date);
      if (diff !== 0) return diff;
      return (a.order || 0) - (b.order || 0);
    });

    NEWS_DATA = raw;
    const featured = NEWS_DATA.filter(function (a) { return a.featured; });
    const rest = NEWS_DATA.filter(function (a) { return !a.featured; });
    SPOTLIGHT_ITEMS = featured.concat(rest).slice(0, 6);
    SPOTLIGHT_IDS = new Set(SPOTLIGHT_ITEMS.map(function (a) { return a.id; }));
  }

  refreshNewsDataset();

  const TECH_KEYWORDS = ['cong nghe', 'ai hien than', 'robot', 'luong tu', 'vqlab', 'tech showcase', 'hat gao xanh'];
  const INNOVATION_KEYWORDS = ['doi moi sang tao', 'dmst', 'khoi nghiep', 'pii', 'mentors', 'tai san tri tue', 'so huu tri tue', 'he sinh thai', 'quy phat trien'];

  function matchesKeywords(article, list) {
    const text = normalizeText((article.title || '') + ' ' + (article.summary || '') + ' ' + (Array.isArray(article.tags) ? article.tags.join(' ') : ''));
    return list.some(function (k) { return text.includes(k); });
  }

  const PORTAL_CATEGORIES = [
    { key: 'all', label: 'Tất cả tin tức', match: function () { return true; } },
    { key: 'hoat-dong-casic', label: 'Hoạt động CASIC', match: function (a) { return a.category === 'tin-tuc-casic' || a.category === 'hoat-dong'; } },
    { key: 'tin-cong-nghe', label: 'Tin công nghệ', match: function (a) { return a.category === 'cong-nghe-dmst' || matchesKeywords(a, TECH_KEYWORDS); } },
    { key: 'doi-moi-sang-tao', label: 'Đổi mới sáng tạo', match: function (a) { return matchesKeywords(a, INNOVATION_KEYWORDS); } },
    { key: 'su-kien', label: 'Sự kiện', match: function (a) { return a.category === 'su-kien'; } },
    { key: 'hop-tac-doi-tac', label: 'Hợp tác & Đối tác', match: function (a) { return a.category === 'hop-tac-phat-trien'; } }
  ];

  const LEGACY_CAT_MAP = {
    'tin-tuc-casic': 'hoat-dong-casic',
    'hoat-dong': 'hoat-dong-casic',
    'cong-nghe-dmst': 'tin-cong-nghe',
    'su-kien': 'su-kien',
    'hop-tac-phat-trien': 'hop-tac-doi-tac'
  };

  function getCategory(key) {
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
    return map[catKey] || 'Hoạt động CASIC';
  }

  function isDefaultView() {
    return state.category === 'all' && state.q.trim() === '' && state.range === 'all';
  }

  /* ------------------------------------------------------------------------
     1. Section Headings & Real Hero Stats
     ------------------------------------------------------------------------ */
  function renderStaticHeaders() {
    if (el.heroTotal) el.heroTotal.textContent = String(NEWS_DATA.length);
    if (el.heroCatCount) el.heroCatCount.textContent = String(PORTAL_CATEGORIES.length).padStart(2, '0');
    if (el.heroLatest && NEWS_DATA.length > 0) {
      el.heroLatest.textContent = NEWS_DATA[0].date || '[Cập nhật]';
    }

    if (el.eventsHeader) {
      el.eventsHeader.innerHTML = UI.SectionHeading({
        id: 'eventsSpotlightHeading',
        eyebrow: 'EVENTS SPOTLIGHT · ĐĂNG KÝ TRỰC TUYẾN',
        title: 'SỰ KIỆN NỔI BẬT & ĐANG TRIỂN KHAI',
        accentText: 'NỔI BẬT',
        accentStyle: 'stroke',
        theme: 'dark',
        rightHtml:
          '<button type="button" class="ed-events-all-link" id="openAllEventsBtn">' +
          '  <span>Xem toàn bộ lịch sự kiện</span>' +
          UI.ICONS.arrowRight +
          '</button>'
      });
    }

    if (el.featuredNewsHeader) {
      el.featuredNewsHeader.innerHTML = UI.SectionHeading({
        id: 'featuredHeading',
        eyebrow: 'TIÊU ĐIỂM CASIC',
        title: 'TIN TỨC NỔI BẬT',
        accentText: 'NỔI BẬT',
        accentStyle: 'brand',
        rightHtml: '<p class="ed-sec-meta">Nổi bật tin tức, lan tỏa giá trị đổi mới sáng tạo tại TP. Cần Thơ &amp; vùng ĐBSCL</p>'
      });
    }

    if (el.latestNewsHeader) {
      el.latestNewsHeader.innerHTML = UI.SectionHeading({
        id: 'newsListingHeading',
        eyebrow: 'DÒNG TIN CẬP NHẬT',
        title: 'TIN TỨC MỚI NHẤT',
        accentText: 'MỚI NHẤT',
        accentStyle: 'brand',
        rightHtml: '<span class="ed-sec-meta" id="newsListingMeta">Sắp xếp mới nhất</span>'
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. Section 3 — Featured Events Spotlight (1 Poster + up to 3 Tickets)
     ------------------------------------------------------------------------ */
  async function initEventsSpotlight() {
    const events = await EV.fetchEventsList();
    const sortEventsByPriority = function (a, b) {
      const sa = EV.computeEventStatus(a);
      const sb = EV.computeEventStatus(b);
      const rank = { ongoing: 0, upcoming: 1, full: 2, closed: 3, ended: 4 };
      const rDiff = (rank[sa.code] ?? 9) - (rank[sb.code] ?? 9);
      if (rDiff !== 0) return rDiff;
      return Date.parse(a.start_at || 0) - Date.parse(b.start_at || 0);
    };

    allEventsCache = events.slice().sort(sortEventsByPriority);

    // Filter is_featured === true, sort by start_at (prefer active/upcoming first, then chronological)
    const featured = allEventsCache.filter(function (ev) { return Boolean(ev.is_featured); });

    let eventsModalBound = false;
    const posterEvent = featured[0] || allEventsCache[0];
    const ticketEvents = (featured.length > 1 ? featured : allEventsCache).filter(function (ev) {
      return !posterEvent || ev.slug !== posterEvent.slug;
    }).slice(0, 3);

    if (el.eventPosterSlot) {
      el.eventPosterSlot.innerHTML = posterEvent ? UI.EventPoster(posterEvent) : '';
    }
    if (el.eventTicketsSlot) {
      el.eventTicketsSlot.innerHTML = ticketEvents.map(function (ev) {
        return UI.EventTicket(ev);
      }).join('');
    }
    if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      window.CASIC_MEDIA_STORE.hydrateImages(document);
    }

    const openBtn = document.getElementById('openAllEventsBtn');
    if (openBtn && !openBtn.dataset.boundAllEvents && el.allEventsModal && el.allEventsList) {
      openBtn.dataset.boundAllEvents = '1';
      openBtn.addEventListener('click', function () {
        el.allEventsList.innerHTML = allEventsCache.map(function (ev) {
          return UI.EventTicket(ev);
        }).join('');
        if (el.allEventsCount) {
          el.allEventsCount.textContent = String(allEventsCache.length).padStart(2, '0') + ' sự kiện';
        }
        el.allEventsModal.hidden = false;
        document.body.style.overflow = 'hidden';
        if (el.closeAllEventsBtn) el.closeAllEventsBtn.focus();
      });
    }
    if (!eventsModalBound && el.closeAllEventsBtn && el.allEventsModal && !el.allEventsModal.dataset.boundClose) {
      el.allEventsModal.dataset.boundClose = '1';
      eventsModalBound = true;
      const closeAll = function () {
        el.allEventsModal.hidden = true;
        document.body.style.overflow = '';
      };
      el.closeAllEventsBtn.addEventListener('click', closeAll);
      el.allEventsModal.addEventListener('click', function (e) {
        if (e.target === el.allEventsModal) closeAll();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !el.allEventsModal.hidden) closeAll();
      });
    }
  }

  /* ------------------------------------------------------------------------
     3. Section 4 — Featured News (1 Hero + 5 Trending Numbered Items)
     ------------------------------------------------------------------------ */
  function renderFeaturedNews() {
    if (!el.featuredContainer || SPOTLIGHT_ITEMS.length === 0) return;
    const main = SPOTLIGHT_ITEMS[0];
    const side = SPOTLIGHT_ITEMS.slice(1, 6);

    const mainHtml = UI.NewsCard(main, {
      variant: 'spotlight-main',
      badgeLabel: getArticleBadgeLabel(main.category)
    });

    const sideHtml =
      '<aside class="ed-trending-panel" aria-label="Tin đang chú ý">' +
      '  <div class="ed-trending-panel__head">' +
      '    <strong>TIN ĐANG CHÚ Ý</strong>' +
      '    <span>' + String(side.length).padStart(2, '0') + ' TIÊU ĐIỂM</span>' +
      '  </div>' +
      '  <div class="ed-trending-list">' +
      side.map(function (item, idx) {
        return UI.NewsCard(item, {
          variant: 'trending',
          index: idx,
          badgeLabel: getArticleBadgeLabel(item.category)
        });
      }).join('') +
      '  </div>' +
      '</aside>';

    el.featuredContainer.innerHTML = mainHtml + sideHtml;
    if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      window.CASIC_MEDIA_STORE.hydrateImages(el.featuredContainer);
    }
  }

  /* ------------------------------------------------------------------------
     4. Section 5 & 6 — Filters (?category=&q=&range=&page=), Grid & Pagination
     ------------------------------------------------------------------------ */
  function initTimeFilterOptions() {
    if (!el.timeFilter) return;
    const years = new Set();
    const months = new Map();
    NEWS_DATA.forEach(function (a) {
      if (a.year) years.add(String(a.year));
      if (a.date && a.date.includes('/')) {
        const p = a.date.split('/');
        if (p.length === 3) {
          const ym = p[2] + '-' + p[1];
          months.set(ym, (months.get(ym) || 0) + 1);
        }
      }
    });
    let html = '<option value="all">Tất cả thời gian</option>';
    Array.from(years).sort().reverse().forEach(function (y) {
      const cnt = NEWS_DATA.filter(function (a) { return String(a.year) === y; }).length;
      html += '<option value="year:' + y + '">Năm ' + y + ' (' + cnt + ')</option>';
    });
    const sortedM = Array.from(months.keys()).sort().reverse();
    if (sortedM.length > 0) {
      html += '<optgroup label="Theo tháng cập nhật">';
      sortedM.forEach(function (ym) {
        const p = ym.split('-');
        html += '<option value="month:' + ym + '">Tháng ' + p[1] + '/' + p[0] + ' (' + months.get(ym) + ')</option>';
      });
      html += '</optgroup>';
    }
    el.timeFilter.innerHTML = html;
  }

  function renderFilterTabs() {
    if (!el.categoryTabs) return;
    const catsWithCount = PORTAL_CATEGORIES.map(function (cat) {
      return {
        key: cat.key,
        label: cat.label,
        count: NEWS_DATA.filter(cat.match).length
      };
    });
    el.categoryTabs.innerHTML = UI.FilterTabs(catsWithCount, state.category);
  }

  function syncUrlQuery() {
    try {
      const params = new URLSearchParams();
      if (state.category !== 'all') params.set('category', state.category);
      if (state.q.trim()) params.set('q', state.q.trim());
      if (state.range !== 'all') params.set('range', state.range);
      if (state.page > 1) params.set('page', String(state.page));
      const qs = params.toString();
      const nextUrl = window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
      window.history.replaceState(null, '', nextUrl);
    } catch (_) {}
  }

  function readInitialQuery() {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawCat = params.get('category') || 'all';
      const mapped = LEGACY_CAT_MAP[rawCat] || rawCat;
      if (PORTAL_CATEGORIES.some(function (c) { return c.key === mapped; })) {
        state.category = mapped;
      }
      state.q = (params.get('q') || '').trim();
      state.range = params.get('range') || params.get('time') || 'all';
      const p = parseInt(params.get('page') || '1', 10);
      state.page = Number.isFinite(p) && p > 0 ? p : 1;

      if (el.searchInput) el.searchInput.value = state.q;
      if (el.timeFilter) el.timeFilter.value = state.range;
    } catch (_) {}
  }

  function getFilteredArticles() {
    const qNorm = normalizeText(state.q);
    const activeCat = getCategory(state.category);
    const defMode = isDefaultView();

    return NEWS_DATA.filter(function (a) {
      if (el.featuredContainer && defMode && SPOTLIGHT_IDS.has(a.id)) return false;
      if (!activeCat.match(a)) return false;

      if (state.range !== 'all') {
        if (state.range.startsWith('year:')) {
          if (String(a.year) !== state.range.slice(5)) return false;
        } else if (state.range.startsWith('month:')) {
          const p = (a.date || '').split('/');
          const ym = p.length === 3 ? p[2] + '-' + p[1] : '';
          if (ym !== state.range.slice(6)) return false;
        }
      }

      if (qNorm) {
        const hay = normalizeText(
          (a.title || '') + ' ' + (a.summary || '') + ' ' + (a.location || '') + ' ' + (a.sourceLabel || '') + ' ' + (Array.isArray(a.tags) ? a.tags.join(' ') : '')
        );
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });
  }

  function renderPagination(totalItems, totalPages, startIdx, endIdx) {
    if (!el.pagination) return;
    if (totalItems === 0) {
      el.pagination.hidden = true;
      el.pagination.innerHTML = '';
      return;
    }
    el.pagination.hidden = false;
    const nums = [];
    for (let i = 1; i <= totalPages; i++) {
      if (totalPages <= 7 || i === 1 || i === totalPages || Math.abs(i - state.page) <= 1) {
        nums.push(i);
      } else if (nums[nums.length - 1] !== '...') {
        nums.push('...');
      }
    }
    const btns = nums.map(function (n) {
      if (n === '...') return '<span class="ed-date-text" aria-hidden="true">…</span>';
      const active = n === state.page;
      return (
        '<button type="button" class="ed-page-btn' + (active ? ' is-active' : '') + '" data-news-page="' + n + '"' +
        (active ? ' aria-current="page"' : '') + '>' + n + '</button>'
      );
    }).join('');

    el.pagination.innerHTML =
      '<div class="ed-pagination__info">Trang <strong>' + state.page + '/' + totalPages + '</strong> · Hiển thị <strong>' + (startIdx + 1) + '–' + endIdx + '</strong> trong tổng số <strong>' + totalItems + '</strong> bài viết</div>' +
      '<div class="ed-pagination__controls">' +
      '  <button type="button" class="ed-page-btn" data-news-page="' + (state.page - 1) + '"' + (state.page <= 1 ? ' disabled' : '') + ' aria-label="Trang trước">←</button>' +
      btns +
      '  <button type="button" class="ed-page-btn" data-news-page="' + (state.page + 1) + '"' + (state.page >= totalPages ? ' disabled' : '') + ' aria-label="Trang sau">→</button>' +
      '</div>';
  }

  function renderNewsListing() {
    const filtered = getFilteredArticles();
    const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    if (state.page < 1) state.page = 1;

    const startIdx = (state.page - 1) * state.pageSize;
    const endIdx = Math.min(startIdx + state.pageSize, filtered.length);
    const items = filtered.slice(startIdx, endIdx);

    const hasActive = !isDefaultView();
    if (el.searchClear) el.searchClear.hidden = state.q.length === 0;
    if (el.resetBtn) el.resetBtn.disabled = !hasActive;

    const metaEl = document.getElementById('newsListingMeta');
    if (metaEl) metaEl.textContent = filtered.length + ' bài viết · Sắp xếp mới nhất';

    if (el.resultStatus) {
      if (filtered.length === 0) {
        el.resultStatus.innerHTML = 'Tìm thấy <strong>0</strong> bài viết phù hợp';
      } else if (isDefaultView()) {
        el.resultStatus.innerHTML = el.featuredContainer
          ? 'Tổng cộng <strong>' + NEWS_DATA.length + '</strong> bài viết (04 tiêu điểm nổi bật + ' + filtered.length + ' tin mới cập nhật)'
          : 'Tổng cộng <strong>' + filtered.length + '</strong> bài viết · Trang <strong>' + state.page + '/' + totalPages + '</strong>';
      } else {
        el.resultStatus.innerHTML = 'Tìm thấy <strong>' + filtered.length + '</strong> bài viết · Trang <strong>' + state.page + '/' + totalPages + '</strong>';
      }
    }

    if (el.activeChips) {
      const chips = [];
      if (state.category !== 'all') chips.push('<span class="ed-active-chip">Chuyên mục: ' + UI.esc(getCategory(state.category).label) + '</span>');
      if (state.q.trim()) chips.push('<span class="ed-active-chip">Từ khóa: “' + UI.esc(state.q.trim()) + '”</span>');
      if (state.range !== 'all' && el.timeFilter) {
        const opt = el.timeFilter.options[el.timeFilter.selectedIndex];
        chips.push('<span class="ed-active-chip">Thời gian: ' + UI.esc(opt ? opt.textContent.replace(/\s*\(\d+\)$/, '') : state.range) + '</span>');
      }
      el.activeChips.innerHTML = chips.join('');
    }

    syncUrlQuery();
    renderFilterTabs();

    if (items.length === 0) {
      el.grid.innerHTML =
        '<div class="ed-empty-state" role="status">' +
        '  <h3>Không tìm thấy bài viết phù hợp</h3>' +
        '  <p>Hãy thử từ khóa khác hoặc đặt lại bộ lọc để xem toàn bộ bài viết từ CASIC.</p>' +
        '  <button type="button" class="ed-btn ed-btn--brand" id="emptyResetBtn">Xem tất cả tin tức</button>' +
        '</div>';
      const emptyBtn = document.getElementById('emptyResetBtn');
      if (emptyBtn) emptyBtn.addEventListener('click', resetFilters);
      renderPagination(0, 0, 0, 0);
      return;
    }

    el.grid.innerHTML = items.map(function (article, idx) {
      return UI.NewsCard(article, {
        variant: 'grid',
        wide: idx === 0,
        badgeLabel: getArticleBadgeLabel(article.category)
      });
    }).join('');

    if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      window.CASIC_MEDIA_STORE.hydrateImages(el.grid);
    }

    renderPagination(filtered.length, totalPages, startIdx, endIdx);
  }

  function resetFilters() {
    state.category = 'all';
    state.q = '';
    state.range = 'all';
    state.page = 1;
    if (el.searchInput) el.searchInput.value = '';
    if (el.timeFilter) el.timeFilter.value = 'all';
    renderNewsListing();
  }

  function bindEvents() {
    if (el.categoryTabs) {
      el.categoryTabs.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-news-cat]');
        if (!btn) return;
        state.category = btn.getAttribute('data-news-cat') || 'all';
        state.page = 1;
        renderNewsListing();
      });
    }
    if (el.searchInput) {
      let timer = null;
      el.searchInput.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          state.q = el.searchInput.value || '';
          state.page = 1;
          renderNewsListing();
        }, 160);
      });
    }
    if (el.searchClear) {
      el.searchClear.addEventListener('click', function () {
        state.q = '';
        state.page = 1;
        if (el.searchInput) {
          el.searchInput.value = '';
          el.searchInput.focus();
        }
        renderNewsListing();
      });
    }
    if (el.timeFilter) {
      el.timeFilter.addEventListener('change', function () {
        state.range = el.timeFilter.value || 'all';
        state.page = 1;
        renderNewsListing();
      });
    }
    if (el.resetBtn) {
      el.resetBtn.addEventListener('click', resetFilters);
    }
    if (el.pagination) {
      el.pagination.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-news-page]');
        if (!btn || btn.disabled) return;
        const p = parseInt(btn.getAttribute('data-news-page'), 10);
        if (Number.isFinite(p) && p >= 1) {
          state.page = p;
          renderNewsListing();
          const sec = document.getElementById('newsListingSection');
          if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }
  }

  renderStaticHeaders();
  initTimeFilterOptions();
  readInitialQuery();
  renderFeaturedNews();
  renderNewsListing();
  bindEvents();
  initEventsSpotlight();

  // Live same-tab & cross-tab sync with CASIC ADMIN (Events + News)
  if (window.CASIC_FRONTEND_EVENTS && typeof window.CASIC_FRONTEND_EVENTS.subscribe === 'function') {
    window.CASIC_FRONTEND_EVENTS.subscribe(function () {
      initEventsSpotlight();
    });
  }
  if (window.CASIC_FRONTEND_NEWS && typeof window.CASIC_FRONTEND_NEWS.subscribe === 'function') {
    window.CASIC_FRONTEND_NEWS.subscribe(function () {
      refreshNewsDataset();
      renderStaticHeaders();
      initTimeFilterOptions();
      renderFeaturedNews();
      renderNewsListing();
    });
  }
})();
