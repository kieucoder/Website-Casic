/* ============================================================================
   CASIC.VN — HỆ SINH THÁI ĐỔI MỚI SÁNG TẠO Interactive Controller (js/ecosystem.js)
   - Reads structured 05-facility records from window.CASIC_ECOSYSTEM_HUBS
   - Drives Animated 5-Hub Showcase Slider (autoplay with pause-on-interact,
     manual Prev/Next, progress track, vertical 5-hub selector & touch swipe)
   - Syncs live Facility Detail Panel, Live Google Maps Section & Marker Card
   - Supports URL deep-linking (?co-so=<id> | ?hub=1..5)
   - Accessible Facility Detail Modal + Real Photo Gallery Lightbox
   ============================================================================ */

(function () {
  'use strict';

  const HUBS = Array.isArray(window.CASIC_ECOSYSTEM_HUBS) ? window.CASIC_ECOSYSTEM_HUBS : [];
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

  /* --------------------------------------------------------------------------
     1. DOM Mount References
     -------------------------------------------------------------------------- */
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
  const detailNote = document.getElementById('ecoDetailNote');
  const detailModalBtn = document.getElementById('ecoDetailModalBtn');
  const detailDirBtn = document.getElementById('ecoDetailDirBtn');
  const detailBookBtn = document.getElementById('ecoDetailBookBtn');

  // Section 03 — Live Map & Info Card
  const mapListMount = document.getElementById('ecoMapList');
  const mapPinbarMount = document.getElementById('ecoMapPinbar');
  const coordStatusEl = document.getElementById('ecoCoordStatus');
  const mapIframe = document.getElementById('ecoMapIframe');
  const mapPopup = document.getElementById('ecoMapPopup');
  const popupCloseBtn = document.getElementById('ecoPopupClose');
  const popupReopenBtn = document.getElementById('ecoPopupReopen');
  const popupImg = document.getElementById('ecoPopupImg');
  const popupBadge = document.getElementById('ecoPopupBadge');
  const popupTitle = document.getElementById('ecoPopupTitle');
  const popupRole = document.getElementById('ecoPopupRole');
  const popupAddr = document.getElementById('ecoPopupAddr');
  const popupDirBtn = document.getElementById('ecoPopupDirBtn');
  const popupDetailBtn = document.getElementById('ecoPopupDetailBtn');

  /* --------------------------------------------------------------------------
     2. Initial Render of 5-Hub Showcase & Map Lists
     -------------------------------------------------------------------------- */
  function renderInitialMounts() {
    if (slidesMount) {
      slidesMount.innerHTML = HUBS.map(function (hub, idx) {
        return (
          '<div class="eco-showcase__slide' + (idx === activeIdx ? ' is-active' : '') + '" data-slide-index="' + idx + '">' +
          '  <img src="' + escapeHtml(hub.cardImage) + '" alt="' + escapeHtml(hub.cardImageAlt) + '" width="960" height="540" loading="' + (idx === 0 ? 'eager' : 'lazy') + '">' +
          '</div>'
        );
      }).join('');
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

    if (mapListMount) {
      mapListMount.innerHTML = HUBS.map(function (hub, idx) {
        const isActive = idx === activeIdx;
        return (
          '<button type="button" class="eco-map-item' + (isActive ? ' is-active' : '') + '"' +
          ' data-map-idx="' + idx + '" aria-pressed="' + String(isActive) + '">' +
          '  <span class="eco-map-item__pin" aria-hidden="true">' + hub.index + '</span>' +
          '  <span class="eco-map-item__info">' +
          '    <strong class="eco-map-item__name">' + escapeHtml(hub.name) + '</strong>' +
          '    <span class="eco-map-item__addr">' + escapeHtml(hub.address) + '</span>' +
          '  </span>' +
          '</button>'
        );
      }).join('');
    }

    if (mapPinbarMount) {
      mapPinbarMount.innerHTML = HUBS.map(function (hub, idx) {
        return (
          '<button type="button" class="eco-pin-pill' + (idx === activeIdx ? ' is-active' : '') + '"' +
          ' data-map-idx="' + idx + '" title="' + escapeHtml(hub.name + ' — ' + hub.address) + '">' +
          '  <span>' + hub.index + '</span>' +
          '  <span>' + escapeHtml(hub.shortName) + '</span>' +
          '</button>'
        );
      }).join('');
    }
  }

  /* --------------------------------------------------------------------------
     3. Sync Active Hub across Showcase, Live Detail Card, and Live Map
     -------------------------------------------------------------------------- */
  function restartProgressAnim(seg) {
    const fill = seg ? seg.querySelector('.eco-progress-seg__fill') : null;
    if (!fill) return;
    fill.style.animation = 'none';
    void fill.offsetWidth;
    fill.style.animation = '';
  }

  function updateDetailCard(hub) {
    if (detailIndexPill) detailIndexPill.textContent = 'CƠ SỞ ' + hub.index + ' / 05';
    if (detailAreaPill) detailAreaPill.textContent = hub.areaTag;
    if (detailName) detailName.textContent = hub.index + '. ' + hub.name;
    if (detailAddr) detailAddr.textContent = hub.address;
    if (detailSummary) detailSummary.textContent = hub.shortDesc;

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

    if (detailNote) {
      if (hub.updateNote) {
        detailNote.hidden = false;
        detailNote.innerHTML = '<strong>Ghi chú cập nhật:</strong> ' + escapeHtml(hub.updateNote);
      } else {
        detailNote.hidden = true;
        detailNote.innerHTML = '';
      }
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

  function setPopupVisible(visible) {
    if (mapPopup) mapPopup.classList.toggle('is-open', visible);
    if (popupReopenBtn) popupReopenBtn.hidden = visible;
  }

  function syncMap(hub, openPopup) {
    if (mapIframe && hub.map && hub.map.embedUrl) {
      if (mapIframe.getAttribute('src') !== hub.map.embedUrl) {
        mapIframe.setAttribute('src', hub.map.embedUrl);
      }
      mapIframe.title = 'Bản đồ Google Maps — ' + hub.name + ', ' + hub.address;
    }

    if (coordStatusEl && hub.map) {
      const coords = hub.map.coordinates;
      if (coords && coords.verified && coords.lat !== null && coords.lng !== null) {
        coordStatusEl.textContent = 'Tọa độ xác thực: ' + coords.lat.toFixed(4) + ', ' + coords.lng.toFixed(4);
      } else {
        coordStatusEl.textContent = 'Định vị theo địa chỉ chính thức';
      }
    }

    if (popupImg) {
      popupImg.src = hub.cardImage;
      popupImg.alt = hub.cardImageAlt;
    }
    if (popupBadge) popupBadge.textContent = 'Cơ sở ' + hub.index + ' / 05';
    if (popupTitle) popupTitle.textContent = hub.name;
    if (popupRole) popupRole.textContent = hub.role;
    if (popupAddr) popupAddr.textContent = hub.address;
    if (popupDirBtn && hub.map) popupDirBtn.href = hub.map.directionsUrl;

    if (openPopup !== false) {
      setPopupVisible(true);
    }

    document.querySelectorAll('[data-map-idx]').forEach(function (btn) {
      const match = parseInt(btn.getAttribute('data-map-idx'), 10) === activeIdx;
      btn.classList.toggle('is-active', match);
      if (btn.hasAttribute('aria-pressed')) {
        btn.setAttribute('aria-pressed', String(match));
      }
    });
  }

  function selectHubByIndex(nextIdx, options) {
    const opts = options || {};
    const normalized = ((nextIdx % HUBS.length) + HUBS.length) % HUBS.length;
    const changed = normalized !== activeIdx;
    activeIdx = normalized;
    const hub = getActiveHub();

    // 1. Slides crossfade
    if (slidesMount) {
      slidesMount.querySelectorAll('.eco-showcase__slide').forEach(function (slide, idx) {
        slide.classList.toggle('is-active', idx === activeIdx);
      });
    }

    // 2. Stage overlay labels
    if (stageBadge) stageBadge.textContent = hub.index + ' / 05 • ' + hub.areaTag.split('•')[0].trim();
    if (stageRole) stageRole.textContent = hub.role;
    if (stageTitle) stageTitle.textContent = hub.index + '. ' + hub.name;
    if (stageAddr) stageAddr.textContent = hub.address;
    if (showcaseCounter) showcaseCounter.textContent = 'Cơ sở ' + hub.index + ' / 05';

    // 3. Progress bars
    if (dotsMount) {
      dotsMount.querySelectorAll('.eco-progress-seg').forEach(function (seg, idx) {
        const isActive = idx === activeIdx;
        seg.classList.toggle('is-active', isActive);
        seg.setAttribute('aria-selected', String(isActive));
        if (isActive) restartProgressAnim(seg);
      });
    }

    // 4. Right 5-hub selector list
    if (listMount) {
      listMount.querySelectorAll('.eco-hub-selector').forEach(function (btn, idx) {
        const isActive = idx === activeIdx;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });
    }

    // 5. Live Detail Card
    if (changed && detailCard && !reducedMotion) {
      detailCard.classList.add('is-switching');
      setTimeout(function () {
        updateDetailCard(hub);
        requestAnimationFrame(function () {
          detailCard.classList.remove('is-switching');
        });
      }, 110);
    } else {
      updateDetailCard(hub);
    }

    // 6. Map sync
    syncMap(hub, opts.openPopup !== false);

    if (opts.scrollTo) {
      smoothScrollTo(opts.scrollTo);
    }
  }

  /* --------------------------------------------------------------------------
     4. Autoplay Controller (Pauses cleanly on any user interaction / touch / hover)
     -------------------------------------------------------------------------- */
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
      selectHubByIndex(activeIdx + 1, { openPopup: false });
    }, AUTOPLAY_MS);
  }

  function pauseForUserInteraction() {
    userInteracted = true;
    stopAutoplay();
  }

  /* --------------------------------------------------------------------------
     5. Facility Full Detail Modal & Real Photo Lightbox
     -------------------------------------------------------------------------- */
  const hubModal = document.getElementById('ecoHubModal');
  const hubModalDialog = hubModal ? hubModal.querySelector('.eco-hub-modal__dialog') : null;
  const hubModalImg = document.getElementById('ecoHubModalImg');
  const hubModalIndex = document.getElementById('ecoHubModalIndex');
  const hubModalArea = document.getElementById('ecoHubModalArea');
  const hubModalRole = document.getElementById('ecoHubModalRole');
  const hubModalTitle = document.getElementById('ecoHubModalTitle');
  const hubModalOverview = document.getElementById('ecoHubModalOverview');
  const hubModalAddress = document.getElementById('ecoHubModalAddress');
  const hubModalPhone = document.getElementById('ecoHubModalPhone');
  const hubModalEmail = document.getElementById('ecoHubModalEmail');
  const hubModalNote = document.getElementById('ecoHubModalNote');
  const hubModalHighlights = document.getElementById('ecoHubModalHighlights');
  const hubModalFunctions = document.getElementById('ecoHubModalFunctions');
  const hubModalLabsWrap = document.getElementById('ecoHubModalLabsWrap');
  const hubModalGalleryWrap = document.getElementById('ecoHubModalGalleryWrap');
  const hubModalGallery = document.getElementById('ecoHubModalGallery');
  const hubModalBookBtn = document.getElementById('ecoHubModalBookBtn');
  const hubModalDirBtn = document.getElementById('ecoHubModalDirBtn');
  const hubModalArticleLink = document.getElementById('ecoHubModalArticleLink');
  const hubModalArticleText = document.getElementById('ecoHubModalArticleText');
  let lastModalTrigger = null;

  function openHubModal(triggerEl) {
    const hub = getActiveHub();
    if (!hubModal || !hub) return;

    pauseForUserInteraction();
    lastModalTrigger = triggerEl || document.activeElement;

    if (hubModalImg) {
      hubModalImg.src = hub.cardImage;
      hubModalImg.alt = hub.cardImageAlt;
    }
    if (hubModalIndex) hubModalIndex.textContent = 'CƠ SỞ ' + hub.index + ' / 05';
    if (hubModalArea) hubModalArea.textContent = hub.areaTag;
    if (hubModalRole) hubModalRole.textContent = hub.role;
    if (hubModalTitle) hubModalTitle.textContent = hub.name;

    if (hubModalOverview) {
      hubModalOverview.innerHTML = (hub.overview || [hub.shortDesc])
        .map(function (p) { return '<p>' + escapeHtml(p) + '</p>'; })
        .join('');
    }

    if (hubModalAddress) hubModalAddress.textContent = hub.address;
    if (hubModalPhone && hub.contact) {
      hubModalPhone.textContent = hub.contact.phone;
      hubModalPhone.href = hub.contact.phoneHref;
    }
    if (hubModalEmail && hub.contact) {
      hubModalEmail.textContent = hub.contact.email;
      hubModalEmail.href = 'mailto:' + hub.contact.email;
    }
    if (hubModalNote && hub.contact) {
      hubModalNote.textContent = hub.contact.note || '';
    }

    if (hubModalHighlights) {
      hubModalHighlights.innerHTML = (hub.highlights || [])
        .map(function (item) {
          return (
            '<div class="eco-highlight-box">' +
            '  <span>' + escapeHtml(item.label) + '</span>' +
            '  <strong>' + escapeHtml(item.value) + '</strong>' +
            '</div>'
          );
        })
        .join('');
    }

    if (hubModalFunctions) {
      hubModalFunctions.innerHTML = (hub.functions || [])
        .map(function (line) { return '<li>' + escapeHtml(line) + '</li>'; })
        .join('');
    }

    if (hubModalLabsWrap) {
      if (Array.isArray(hub.labs) && hub.labs.length) {
        hubModalLabsWrap.hidden = false;
        hubModalLabsWrap.innerHTML =
          '<div class="eco-labs-box">' +
          '<div class="eco-labs-box__title">Định hướng mạng lưới 10 Phòng thí nghiệm chuyên sâu</div>' +
          '<div class="eco-labs-grid">' +
          hub.labs.map(function (l) { return '<span>' + escapeHtml(l) + '</span>'; }).join('') +
          '</div></div>';
      } else {
        hubModalLabsWrap.hidden = true;
        hubModalLabsWrap.innerHTML = '';
      }
    }

    if (hubModalGalleryWrap && hubModalGallery) {
      const photos = hub.gallery || [];
      if (photos.length) {
        hubModalGalleryWrap.hidden = false;
        hubModalGallery.innerHTML = photos
          .map(function (photo, idx) {
            return (
              '<button type="button" class="eco-gallery-item" data-lightbox-idx="' + idx + '" aria-label="Phóng to ảnh: ' + escapeHtml(photo.caption) + '">' +
              '  <span class="eco-gallery-item__img"><img src="' + escapeHtml(photo.src) + '" alt="' + escapeHtml(photo.alt) + '" loading="lazy"></span>' +
              '  <span class="eco-gallery-item__cap">' + escapeHtml(photo.caption) + '</span>' +
              '</button>'
            );
          })
          .join('');
      } else {
        hubModalGalleryWrap.hidden = true;
        hubModalGallery.innerHTML = '';
      }
    }

    if (hubModalBookBtn) {
      hubModalBookBtn.href = 'dat-lich.html?service=room&hub=' + hub.hubNumber;
    }
    if (hubModalDirBtn && hub.map) {
      hubModalDirBtn.href = hub.map.directionsUrl;
    }
    if (hubModalArticleLink) {
      if (hub.articleUrl) {
        hubModalArticleLink.hidden = false;
        hubModalArticleLink.href = hub.articleUrl;
        if (hubModalArticleText) hubModalArticleText.textContent = hub.articleLabel || 'Xem bài viết liên quan';
      } else {
        hubModalArticleLink.hidden = true;
      }
    }

    hubModal.classList.add('is-open');
    hubModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    if (hubModalDialog) {
      hubModalDialog.scrollTop = 0;
      setTimeout(function () {
        hubModalDialog.focus({ preventScroll: true });
      }, 30);
    }
  }

  function closeHubModal() {
    if (!hubModal || !hubModal.classList.contains('is-open')) return;
    hubModal.classList.remove('is-open');
    hubModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
      lastModalTrigger.focus();
    }
  }

  const lightbox = document.getElementById('ecoLightbox');
  const lightboxDialog = lightbox ? lightbox.querySelector('.eco-lightbox__dialog') : null;
  const lightboxImg = document.getElementById('ecoLightboxImg');
  const lightboxCap = document.getElementById('ecoLightboxCaption');
  let lastLightboxTrigger = null;

  function openLightbox(photo, triggerEl) {
    if (!lightbox || !photo) return;
    lastLightboxTrigger = triggerEl || document.activeElement;
    if (lightboxImg) {
      lightboxImg.src = photo.src;
      lightboxImg.alt = photo.alt;
    }
    if (lightboxCap) lightboxCap.textContent = photo.caption;
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    if (lightboxDialog) {
      setTimeout(function () { lightboxDialog.focus({ preventScroll: true }); }, 30);
    }
  }

  function closeLightbox() {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    if (lastLightboxTrigger && typeof lastLightboxTrigger.focus === 'function') {
      lastLightboxTrigger.focus();
    }
  }

  /* --------------------------------------------------------------------------
     6. Event Bindings (Click, Touch Swipe, Keyboard, Scroll Reveal)
     -------------------------------------------------------------------------- */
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

    showcaseRoot.addEventListener('mouseenter', function () {
      if (!userInteracted) stopAutoplay();
    });

    showcaseRoot.addEventListener('mouseleave', function () {
      if (!userInteracted) startAutoplay();
    });
  }

  // Mobile Touch Swipe Support on Showcase Stage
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

  // Section 03 Map Selectors & Quick Marker Pills
  document.addEventListener('click', function (e) {
    const mapBtn = e.target.closest('[data-map-idx]');
    if (mapBtn) {
      pauseForUserInteraction();
      const idx = parseInt(mapBtn.getAttribute('data-map-idx'), 10);
      if (!Number.isNaN(idx)) selectHubByIndex(idx, { openPopup: true });
      return;
    }

    const galleryBtn = e.target.closest('[data-lightbox-idx]');
    if (galleryBtn) {
      const idx = parseInt(galleryBtn.getAttribute('data-lightbox-idx'), 10);
      const hub = getActiveHub();
      if (hub.gallery && hub.gallery[idx]) {
        openLightbox(hub.gallery[idx], galleryBtn);
      }
      return;
    }

    if (e.target.closest('[data-close-hub-modal]')) {
      closeHubModal();
      return;
    }

    if (e.target.closest('[data-close-lightbox]')) {
      closeLightbox();
    }
  });

  if (detailModalBtn) {
    detailModalBtn.addEventListener('click', function () {
      openHubModal(detailModalBtn);
    });
  }

  if (popupDetailBtn) {
    popupDetailBtn.addEventListener('click', function () {
      openHubModal(popupDetailBtn);
    });
  }

  if (popupCloseBtn) {
    popupCloseBtn.addEventListener('click', function () {
      setPopupVisible(false);
    });
  }

  if (popupReopenBtn) {
    popupReopenBtn.addEventListener('click', function () {
      setPopupVisible(true);
    });
  }

  // Smooth anchor scrolling within page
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

  // Keyboard Escape for Modals
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (lightbox && lightbox.classList.contains('is-open')) {
        closeLightbox();
      } else if (hubModal && hubModal.classList.contains('is-open')) {
        closeHubModal();
      }
    }
  });

  // Scroll Reveal Observer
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

  // Deep-link support (?co-so=casic-complex | ?hub=1..5)
  const params = new URLSearchParams(window.location.search || '');
  const requestedHub = params.get('co-so') || params.get('hub');
  const requestedIdx = findHubIndex(requestedHub);
  if (requestedIdx >= 0) {
    activeIdx = requestedIdx;
  }

  renderInitialMounts();
  selectHubByIndex(activeIdx, { openPopup: true });
  initScrollReveal();
  startAutoplay();
})();
