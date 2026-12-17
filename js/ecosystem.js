/* ============================================================================
   CASIC.VN — HỆ SINH THÁI ĐỔI MỚI SÁNG TẠO Interactive Controller (js/ecosystem.js)
   - Reads structured 05-facility records from window.CASIC_ECOSYSTEM_HUBS
   - Drives Animated 5-Hub Showcase Slider (63% Photo Stage + 37% 5-Hub List)
   - Syncs Warm Cream Facility Detail Card directly below (Xem chi tiết → / Chỉ đường / Đặt lịch)
   - Supports URL deep-linking (?co-so=<id> | ?hub=1..5) and Admin live sync
   ============================================================================ */

(function () {
  'use strict';

  const BASE_HUBS = Array.isArray(window.CASIC_ECOSYSTEM_HUBS) ? window.CASIC_ECOSYSTEM_HUBS : [];
  function loadLiveHubs() {
    if (window.CASIC_FRONTEND_FACILITIES && typeof window.CASIC_FRONTEND_FACILITIES.getMergedHubs === 'function') {
      return window.CASIC_FRONTEND_FACILITIES.getMergedHubs(BASE_HUBS);
    }
    return BASE_HUBS.slice();
  }
  let HUBS = loadLiveHubs();
  if (!HUBS.length) return;

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AUTOPLAY_MS = 6000;

  let activeIdx = 0;
  let autoplayTimer = null;
  let userInteracted = false;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getActiveHub() {
    return HUBS[activeIdx] || HUBS[0];
  }

  function findHubIndex(idOrNum) {
    if (!idOrNum) return -1;
    const raw = String(idOrNum).trim().toLowerCase();
    return HUBS.findIndex(function (h) {
      return h.id === raw || String(h.hubNumber) === raw || h.index === raw;
    });
  }

  function smoothScrollTo(selector) {
    const target = document.querySelector(selector);
    if (!target) return;
    const header = document.getElementById('siteHeader');
    const offset = (header ? header.offsetHeight : 76) + 14;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({
      top: Math.max(0, top),
      behavior: reducedMotion ? 'auto' : 'smooth'
    });
  }

  // DOM Mount References
  const showcaseRoot = document.getElementById('ecoHubShowcase');
  const slidesMount = document.getElementById('ecoShowcaseSlides');
  const dotsMount = document.getElementById('ecoShowcaseDots');
  const listMount = document.getElementById('ecoShowcaseList');
  const stageBadge = document.getElementById('ecoStageBadge');
  const stageRole = document.getElementById('ecoStageRole');
  const stageTitle = document.getElementById('ecoStageTitle');
  const stageAddr = document.getElementById('ecoStageAddr');
  const showcaseCounter = document.getElementById('ecoShowcaseCounter');
  const prevBtn = document.getElementById('ecoShowcasePrev');
  const nextBtn = document.getElementById('ecoShowcaseNext');
  const stageEl = document.getElementById('ecoShowcaseStage');

  // Active Facility Detail Panel
  const detailCard = document.getElementById('ecoActiveDetail');
  const detailIndexPill = document.getElementById('ecoDetailIndexPill');
  const detailAreaPill = document.getElementById('ecoDetailAreaPill');
  const detailName = document.getElementById('ecoDetailName');
  const detailAddr = document.getElementById('ecoDetailAddr');
  const detailSummary = document.getElementById('ecoDetailSummary');
  const detailFunctions = document.getElementById('ecoDetailFunctions');
  const detailActivities = document.getElementById('ecoDetailActivities');
  const detailLabs = document.getElementById('ecoDetailLabs');
  const detailPageBtn = document.getElementById('ecoDetailPageBtn');
  const detailDirBtn = document.getElementById('ecoDetailDirBtn');
  const detailBookBtn = document.getElementById('ecoDetailBookBtn');

  function renderInitialMounts() {
    if (slidesMount) {
      slidesMount.innerHTML = HUBS.map(function (hub, idx) {
        const mAttr = hub.imageMediaKey ? (' data-media-key="' + escapeHtml(hub.imageMediaKey) + '"') : '';
        return (
          '<div class="eco-showcase__slide' + (idx === activeIdx ? ' is-active' : '') + '" data-slide-index="' + idx + '">' +
          '  <img src="' + escapeHtml(hub.cardImage) + '"' + mAttr + ' alt="' + escapeHtml(hub.cardImageAlt || hub.name) + '" width="960" height="540" loading="' + (idx === 0 ? 'eager' : 'lazy') + '">' +
          '</div>'
        );
      }).join('');
      if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
        window.CASIC_MEDIA_STORE.hydrateImages(slidesMount);
      }
    }

    if (dotsMount) {
      dotsMount.innerHTML = HUBS.map(function (hub, idx) {
        return (
          '<button type="button" class="eco-progress-seg' + (idx === activeIdx ? ' is-active' : '') + '"' +
          ' role="tab" aria-selected="' + String(idx === activeIdx) + '"' +
          ' data-hub-idx="' + idx + '" aria-label="Xem ' + escapeHtml(hub.index + '. ' + hub.name) + '">' +
          '  <span class="eco-progress-seg__fill"></span>' +
          '</button>'
        );
      }).join('');
    }

    if (listMount) {
      listMount.innerHTML = HUBS.map(function (hub, idx) {
        const isActive = idx === activeIdx;
        return (
          '<button type="button" class="eco-hub-selector' + (isActive ? ' is-active' : '') + '"' +
          ' role="tab" aria-selected="' + String(isActive) + '" data-hub-idx="' + idx + '">' +
          '  <span class="eco-hub-selector__num">' + hub.index + '</span>' +
          '  <span class="eco-hub-selector__body">' +
          '    <strong class="eco-hub-selector__name">' + escapeHtml(hub.name.toUpperCase()) + '</strong>' +
          '    <span class="eco-hub-selector__addr">' + escapeHtml(hub.address) + '</span>' +
          '  </span>' +
          '  <svg class="eco-hub-selector__arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">' +
          '    <path d="m9 18 6-6-6-6"/>' +
          '  </svg>' +
          '</button>'
        );
      }).join('');
    }
  }

  function restartProgressAnim(seg) {
    const fill = seg ? seg.querySelector('.eco-progress-seg__fill') : null;
    if (!fill) return;
    fill.style.animation = 'none';
    void fill.offsetWidth;
    fill.style.animation = '';
  }

  function updateDetailCard(hub) {
    const totalPad = String(HUBS.length).padStart(2, '0');
    if (detailIndexPill) detailIndexPill.textContent = 'CƠ SỞ ' + hub.index + ' / ' + totalPad;
    if (detailAreaPill) detailAreaPill.textContent = hub.areaTag || 'TP. Cần Thơ';
    if (detailName) detailName.textContent = hub.index + '. ' + hub.name;
    if (detailAddr) detailAddr.textContent = hub.address;
    if (detailSummary) detailSummary.textContent = hub.shortDesc || '';

    if (detailFunctions) {
      detailFunctions.innerHTML = (hub.functions || [])
        .map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; })
        .join('');
    }

    if (detailActivities) {
      detailActivities.innerHTML = (hub.activities || [])
        .map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; })
        .join('');
    }

    if (detailLabs) {
      if (Array.isArray(hub.labs) && hub.labs.length) {
        detailLabs.hidden = false;
        detailLabs.innerHTML =
          '<div class="eco-labs-box__title">Định hướng mạng lưới 10 Phòng thí nghiệm chuyên sâu</div>' +
          '<div class="eco-labs-grid">' +
          hub.labs.map(function (lab) { return '<span>' + escapeHtml(lab) + '</span>'; }).join('') +
          '</div>';
      } else {
        detailLabs.hidden = true;
        detailLabs.innerHTML = '';
      }
    }

    if (detailPageBtn) {
      detailPageBtn.href = 'chi-tiet-co-so.html?id=' + encodeURIComponent(hub.id);
    }
    if (detailDirBtn && hub.map) {
      detailDirBtn.href = hub.map.directionsUrl;
    }
    if (detailBookBtn) {
      if (hub.bookingSupported !== false) {
        detailBookBtn.hidden = false;
        detailBookBtn.href = 'dat-lich.html?service=room&hub=' + hub.hubNumber;
      } else {
        detailBookBtn.hidden = true;
      }
    }
  }

  function selectHubByIndex(nextIdx, options) {
    const opts = options || {};
    const normalized = ((nextIdx % HUBS.length) + HUBS.length) % HUBS.length;
    const changed = normalized !== activeIdx;
    activeIdx = normalized;
    const hub = getActiveHub();

    if (slidesMount) {
      slidesMount.querySelectorAll('.eco-showcase__slide').forEach(function (slide, idx) {
        slide.classList.toggle('is-active', idx === activeIdx);
      });
    }

    const totalPad = String(HUBS.length).padStart(2, '0');
    if (stageBadge) stageBadge.textContent = hub.index + ' / ' + totalPad + ' • ' + (hub.areaTag || '').split('•')[0].trim();
    if (stageRole) stageRole.textContent = hub.role;
    if (stageTitle) stageTitle.textContent = hub.index + '. ' + hub.name;
    if (stageAddr) stageAddr.textContent = hub.address;
    if (showcaseCounter) showcaseCounter.textContent = 'Cơ sở ' + hub.index + ' / ' + totalPad;

    if (dotsMount) {
      dotsMount.querySelectorAll('.eco-progress-seg').forEach(function (seg, idx) {
        const isActive = idx === activeIdx;
        seg.classList.toggle('is-active', isActive);
        seg.setAttribute('aria-selected', String(isActive));
        if (isActive) restartProgressAnim(seg);
      });
    }

    if (listMount) {
      listMount.querySelectorAll('.eco-hub-selector').forEach(function (btn, idx) {
        const isActive = idx === activeIdx;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });
    }

    if (changed && detailCard && !reducedMotion) {
      detailCard.classList.add('is-switching');
      setTimeout(function () {
        updateDetailCard(hub);
        requestAnimationFrame(function () { detailCard.classList.remove('is-switching'); });
      }, 110);
    } else {
      updateDetailCard(hub);
    }

    if (opts.scrollTo) smoothScrollTo(opts.scrollTo);
  }

  function stopAutoplay() {
    if (autoplayTimer) {
      clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
    if (showcaseRoot) showcaseRoot.classList.add('is-paused');
  }

  function startAutoplay() {
    if (reducedMotion || userInteracted || autoplayTimer) return;
    if (showcaseRoot) showcaseRoot.classList.remove('is-paused');
    autoplayTimer = setInterval(function () {
      if (document.hidden) return;
      selectHubByIndex(activeIdx + 1);
    }, AUTOPLAY_MS);
  }

  function pauseForUserInteraction() {
    userInteracted = true;
    stopAutoplay();
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', function () {
      pauseForUserInteraction();
      selectHubByIndex(activeIdx - 1);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', function () {
      pauseForUserInteraction();
      selectHubByIndex(activeIdx + 1);
    });
  }

  if (showcaseRoot) {
    showcaseRoot.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-hub-idx]');
      if (!btn) return;
      pauseForUserInteraction();
      const idx = parseInt(btn.getAttribute('data-hub-idx'), 10);
      if (!Number.isNaN(idx)) selectHubByIndex(idx);
    });
    showcaseRoot.addEventListener('mouseenter', function () { if (!userInteracted) stopAutoplay(); });
    showcaseRoot.addEventListener('mouseleave', function () { if (!userInteracted) startAutoplay(); });
  }

  if (stageEl) {
    let touchStartX = 0;
    let touchStartY = 0;
    stageEl.addEventListener('touchstart', function (e) {
      if (!e.touches || !e.touches.length) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });
    stageEl.addEventListener('touchend', function (e) {
      if (!e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        pauseForUserInteraction();
        selectHubByIndex(dx < 0 ? activeIdx + 1 : activeIdx - 1);
      }
    }, { passive: true });
  }

  document.querySelectorAll('.eco-page a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      if (document.querySelector(href)) {
        e.preventDefault();
        smoothScrollTo(href);
      }
    });
  });

  function initScrollReveal() {
    const els = document.querySelectorAll('.eco-page .reveal');
    if (!els.length) return;
    if (!('IntersectionObserver' in window) || reducedMotion) {
      els.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );
    els.forEach(function (el) { observer.observe(el); });
  }

  const params = new URLSearchParams(window.location.search || '');
  const requestedHub = params.get('co-so') || params.get('hub');
  const requestedIdx = findHubIndex(requestedHub);
  if (requestedIdx >= 0) activeIdx = requestedIdx;

  renderInitialMounts();
  selectHubByIndex(activeIdx);
  initScrollReveal();
  startAutoplay();

  function refreshLiveEcosystem() {
    const prevId = getActiveHub() ? getActiveHub().id : '';
    HUBS = loadLiveHubs();
    if (!HUBS.length) return;
    const nextIdx = prevId ? HUBS.findIndex(function (h) { return h.id === prevId; }) : 0;
    activeIdx = nextIdx >= 0 ? nextIdx : 0;
    renderInitialMounts();
    selectHubByIndex(activeIdx);
  }
  if (window.CASIC_FRONTEND_FACILITIES && typeof window.CASIC_FRONTEND_FACILITIES.subscribe === 'function') {
    window.CASIC_FRONTEND_FACILITIES.subscribe(refreshLiveEcosystem);
  }
})();
