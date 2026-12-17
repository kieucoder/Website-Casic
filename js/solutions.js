/* ============================================================================
   CASIC.VN — GIỚI THIỆU GIẢI PHÁP (Interactive 08-Solution Showcase)
   - Sử dụng dữ liệu dùng chung từ window.CASIC_SOLUTIONS (js/solutions-data.js)
   - Desktop: Hover intent + Click + Keyboard Arrow switching (Zero page reload)
   - Mobile/Tablet (<= 960px): Synchronized Interactive Accordion
   - Nút "Xem chi tiết giải pháp" điều hướng sang trang phẳng riêng biệt:
     chi-tiet-giai-phap.html?id=01..08 (ZERO POPUP)
   - Scroll-triggered 5-Step Timeline Observer (prefers-reduced-motion safe)
   ============================================================================ */

(function () {
  'use strict';

  const api = window.CASIC_SOLUTIONS;
  if (!api || !Array.isArray(api.list) || !api.list.length) return;

  let SOLUTIONS = typeof api.getLiveList === 'function' ? api.getLiveList() : api.list.slice();
  let byId = {};
  function rebuildMap() {
    byId = {};
    SOLUTIONS.forEach(function (item) {
      byId[item.id] = item;
    });
  }
  rebuildMap();

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderItemsHtml(items) {
    return (items || [])
      .map(function (entry) {
        const lbl = entry.label ? '<strong>' + escapeHtml(entry.label) + (entry.text ? ' ' : '') + '</strong>' : '';
        const txt = entry.text ? escapeHtml(entry.text) : '';
        return '<li>' + lbl + txt + '</li>';
      })
      .join('');
  }

  /* --------------------------------------------------------------------------
     1. Interactive 08-Solution Split Showcase + Synchronized Mobile Accordion
     -------------------------------------------------------------------------- */
  const navListEl = document.getElementById('solNavList');
  let navItems = Array.from(document.querySelectorAll('[data-sol-item]'));
  let triggers = Array.from(document.querySelectorAll('[data-sol-trigger]'));
  const stagePanel = document.getElementById('solStagePanel');
  const stageImg = document.getElementById('solStageImg');
  const stageBadge = document.getElementById('solStageBadge');
  const stageCategory = document.getElementById('solStageCategory');
  const stageNum = document.getElementById('solStageNum');
  const stageTitle = document.getElementById('solStageTitle');
  const stageDesc = document.getElementById('solStageDesc');
  const stageHighlights = document.getElementById('solStageHighlights');
  const stageAudience = document.getElementById('solStageAudience');
  const stageDetailBtn = document.getElementById('solStageDetailBtn');
  const stageConsultBtn = document.getElementById('solStageConsultBtn');
  const activeCounter = document.getElementById('solActiveCounter');

  let activeId = '01';
  let switchTimer = null;
  let hoverTimer = null;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function buildDynamicCatalog() {
    SOLUTIONS = typeof api.getLiveList === 'function' ? api.getLiveList() : api.list.slice();
    rebuildMap();
    if (!SOLUTIONS.length) {
      if (navListEl) navListEl.innerHTML = '<div style="padding:18px;color:#475569;">Chưa có giải pháp nào đang hiển thị công khai.</div>';
      return;
    }
    if (!byId[activeId]) activeId = SOLUTIONS[0].id;

    if (navListEl) {
      navListEl.innerHTML = SOLUTIONS.map(function (sol, idx) {
        const isActive = sol.id === activeId;
        const bulletsHtml = renderItemsHtml(sol.items);
        const mAttr = sol.imageMediaKey ? (' data-media-key="' + escapeHtml(sol.imageMediaKey) + '"') : '';
        return (
          '<div class="sol-nav-item' + (isActive ? ' is-active' : '') + '" data-sol-item="' + escapeHtml(sol.id) + '">' +
            '<button type="button" class="sol-nav-trigger" id="sol-tab-' + escapeHtml(sol.id) + '" role="tab" aria-selected="' + String(isActive) + '"' +
              ' aria-controls="solStagePanel" data-sol-trigger="' + escapeHtml(sol.id) + '">' +
              '<span class="sol-nav-trigger__num">' + escapeHtml(String(idx + 1).padStart(2, '0')) + '</span>' +
              '<span class="sol-nav-trigger__text">' + escapeHtml(sol.title) + '</span>' +
              '<span class="sol-nav-trigger__arrow" aria-hidden="true">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>' +
              '</span>' +
            '</button>' +
            '<div class="sol-mobile-panel" data-sol-mobile="' + escapeHtml(sol.id) + '" aria-hidden="' + String(!isActive) + '">' +
              '<div class="sol-mobile-card">' +
                '<div class="sol-mobile-card__media">' +
                  '<img src="' + escapeHtml(sol.image) + '"' + mAttr + ' alt="' + escapeHtml(sol.alt || sol.title) + '" loading="lazy">' +
                  '<div class="sol-stage__media-badges">' +
                    '<span class="sol-stage__index-pill">GIẢI PHÁP ' + escapeHtml(sol.id) + '</span>' +
                    '<span class="sol-stage__cat-pill">' + escapeHtml(sol.category) + '</span>' +
                  '</div>' +
                '</div>' +
                '<ul class="sol-stage__highlights">' + bulletsHtml + '</ul>' +
                '<div class="sol-stage__audience">' +
                  '<span class="sol-stage__audience-label">Đối tượng phù hợp</span>' +
                  '<p class="sol-stage__audience-text">' + escapeHtml(sol.audience) + '</p>' +
                '</div>' +
                '<div class="sol-mobile-card__actions">' +
                  '<a class="sol-btn sol-btn--gold" href="' + escapeHtml(api.buildDetailUrl(sol)) + '">' +
                    '<span>Xem chi tiết giải pháp</span>' +
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>' +
                  '</a>' +
                  '<a class="sol-btn sol-btn--navy-outline" href="' + escapeHtml(api.buildContactUrl(sol)) + '">' +
                    '<span>Đăng ký tư vấn giải pháp này</span>' +
                  '</a>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }).join('');
      navItems = Array.from(navListEl.querySelectorAll('[data-sol-item]'));
      triggers = Array.from(navListEl.querySelectorAll('[data-sol-trigger]'));
      bindNavTriggers();
      if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
        window.CASIC_MEDIA_STORE.hydrateImages(navListEl);
      }
    }
  }

  // Preload solution imagery cleanly after idle so desktop switching feels instantaneous
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(function () {
      SOLUTIONS.forEach(function (sol) {
        const img = new Image();
        img.src = sol.image;
      });
    });
  }

  function applyStageContent(sol) {
    if (!sol) return;
    if (stageImg) {
      stageImg.src = sol.image;
      stageImg.alt = sol.alt || sol.title;
      if (sol.imageMediaKey) {
        stageImg.setAttribute('data-media-key', sol.imageMediaKey);
      } else {
        stageImg.removeAttribute('data-media-key');
      }
      if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
        window.CASIC_MEDIA_STORE.hydrateImages(stageImg.parentElement || document);
      }
    }
    if (stageBadge) stageBadge.textContent = 'GIẢI PHÁP ' + sol.id;
    if (stageCategory) stageCategory.textContent = sol.category;
    if (stageNum) stageNum.textContent = sol.id;
    if (stageTitle) stageTitle.textContent = sol.title;
    if (stageDesc) {
      stageDesc.textContent = sol.description || '';
      stageDesc.hidden = !sol.description;
    }
    if (stageHighlights) {
      stageHighlights.innerHTML = renderItemsHtml(sol.items);
    }
    if (stageAudience) {
      stageAudience.textContent = sol.audience || '';
    }
    if (stageDetailBtn) stageDetailBtn.href = api.buildDetailUrl(sol);
    if (stageConsultBtn) stageConsultBtn.href = api.buildContactUrl(sol);
    if (stagePanel) stagePanel.setAttribute('aria-labelledby', 'sol-tab-' + sol.id);
  }

  function selectSolution(id, options) {
    const sol = byId[id];
    if (!sol) return;
    const opts = options || {};

    // Allow mobile accordion toggle-close if tapping the already open item
    if (opts.allowCollapse && window.innerWidth <= 960 && id === activeId) {
      const currentItem = document.querySelector('[data-sol-item="' + id + '"]');
      if (currentItem && currentItem.classList.contains('is-active')) {
        currentItem.classList.remove('is-active');
        const btn = currentItem.querySelector('[data-sol-trigger]');
        const panel = currentItem.querySelector('[data-sol-mobile]');
        if (btn) btn.setAttribute('aria-selected', 'false');
        if (panel) panel.setAttribute('aria-hidden', 'true');
        return;
      }
    }

    const isChanged = id !== activeId;
    activeId = id;

    navItems.forEach(function (item) {
      const itemId = item.getAttribute('data-sol-item');
      const isActive = itemId === id;
      item.classList.toggle('is-active', isActive);
      const trigger = item.querySelector('[data-sol-trigger]');
      const mobilePanel = item.querySelector('[data-sol-mobile]');
      if (trigger) trigger.setAttribute('aria-selected', String(isActive));
      if (mobilePanel) mobilePanel.setAttribute('aria-hidden', String(!isActive));
    });

    if (activeCounter) {
      const idxPos = SOLUTIONS.findIndex(function (s) { return s.id === id; });
      const curStr = String(idxPos >= 0 ? idxPos + 1 : 1).padStart(2, '0');
      activeCounter.textContent = curStr + ' / ' + String(SOLUTIONS.length).padStart(2, '0');
    }

    if (!isChanged && !opts.force) return;

    if (switchTimer) clearTimeout(switchTimer);

    if (reducedMotion || !stagePanel || window.innerWidth <= 960) {
      applyStageContent(sol);
      return;
    }

    stagePanel.classList.add('is-transitioning');
    switchTimer = setTimeout(function () {
      applyStageContent(sol);
      requestAnimationFrame(function () {
        stagePanel.classList.remove('is-transitioning');
      });
    }, 135);
  }

  function bindNavTriggers() {
    triggers.forEach(function (btn, idx) {
      const id = btn.getAttribute('data-sol-trigger');

      btn.addEventListener('click', function () {
        if (hoverTimer) clearTimeout(hoverTimer);
        selectSolution(id, { allowCollapse: true });
      });

      btn.addEventListener('mouseenter', function () {
        if (window.innerWidth <= 960) return;
        if (hoverTimer) clearTimeout(hoverTimer);
        hoverTimer = setTimeout(function () {
          selectSolution(id);
        }, 110);
      });

      btn.addEventListener('mouseleave', function () {
        if (hoverTimer) clearTimeout(hoverTimer);
      });

      btn.addEventListener('keydown', function (e) {
        let targetIdx = null;
        if (e.key === 'ArrowDown') targetIdx = (idx + 1) % triggers.length;
        else if (e.key === 'ArrowUp') targetIdx = (idx - 1 + triggers.length) % triggers.length;
        else if (e.key === 'Home') targetIdx = 0;
        else if (e.key === 'End') targetIdx = triggers.length - 1;

        if (targetIdx !== null) {
          e.preventDefault();
          const nextBtn = triggers[targetIdx];
          nextBtn.focus();
          selectSolution(nextBtn.getAttribute('data-sol-trigger'));
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     2. 5-Step Timeline Scroll Reveal Observer
     -------------------------------------------------------------------------- */
  const timeline = document.getElementById('solTimeline');
  if (timeline) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      timeline.classList.add('is-visible');
    } else {
      const timelineObs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              timeline.classList.add('is-visible');
              timelineObs.unobserve(timeline);
            }
          });
        },
        { threshold: 0.18, rootMargin: '0px 0px -40px 0px' }
      );
      timelineObs.observe(timeline);
    }
  }

  /* --------------------------------------------------------------------------
     3. Smooth Anchor Scroll for Internal #section-solutions CTA
     -------------------------------------------------------------------------- */
  document.querySelectorAll('.sol-page a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      const targetId = link.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const target = document.querySelector(targetId);
      if (!target) return;
      e.preventDefault();
      const headerH = document.getElementById('siteHeader')
        ? document.getElementById('siteHeader').offsetHeight
        : 80;
      const top = target.getBoundingClientRect().top + window.scrollY - headerH - 12;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: reducedMotion ? 'auto' : 'smooth'
      });
    });
  });

  /* Support optional URL query deep-link (?giai-phap=01..08) & Live Admin Sync */
  buildDynamicCatalog();
  const params = new URLSearchParams(window.location.search);
  const requested = params.get('giai-phap');
  const matched = requested ? api.getByIdOrSlug(requested) : null;
  if (matched) {
    selectSolution(matched.id, { force: true });
  } else if (SOLUTIONS[0]) {
    selectSolution(SOLUTIONS[0].id, { force: true });
  }

  if (window.CASIC_FRONTEND_SERVICES && typeof window.CASIC_FRONTEND_SERVICES.subscribe === 'function') {
    window.CASIC_FRONTEND_SERVICES.subscribe(function () {
      buildDynamicCatalog();
      if (byId[activeId]) {
        selectSolution(activeId, { force: true });
      } else if (SOLUTIONS[0]) {
        selectSolution(SOLUTIONS[0].id, { force: true });
      }
    });
  }
})();
