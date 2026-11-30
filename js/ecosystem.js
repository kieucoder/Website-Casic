/* ============================================================================
   CASIC.VN — HỆ SINH THÁI CASIC Interactive Controller (js/ecosystem.js)
   - Reads structured facility records from window.CASIC_ECOSYSTEM_HUBS
   - Synchronizes Section 2 Infographic, Section 3 Cards, Section 4 Dual-Mode Map
     + Info Popup, and Section 5 5-Hub Detail Switcher + 4 Content Tabs
   - Supports URL deep-linking (?co-so=casic-complex | ?hub=1..5)
   - Accessible Gallery Lightbox & Reduced-Motion Safe Smooth Scrolling
   ============================================================================ */

(function () {
  'use strict';

  const HUBS = Array.isArray(window.CASIC_ECOSYSTEM_HUBS) ? window.CASIC_ECOSYSTEM_HUBS : [];
  if (!HUBS.length) return;

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeHubId = HUBS[0].id;
  let activeDetailTab = 'overview';
  let activeMapMode = 'google';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getHubById(id) {
    return HUBS.find(function (h) { return h.id === id; }) || HUBS[0];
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
     1. Render Section 2 Infographic Nodes, Section 3 Cards, Section 4 Map Controls
        and Section 5 Switcher Bar from Modular Data
     -------------------------------------------------------------------------- */
  const infographicMount = document.getElementById('ecoInfographicNodes');
  const facilitiesGrid = document.getElementById('ecoFacilitiesGrid');
  const mapListMount = document.getElementById('ecoMapList');
  const mapPinbarMount = document.getElementById('ecoMapPinbar');
  const schematicPinsMount = document.getElementById('ecoSchematicPins');
  const switcherMount = document.getElementById('ecoHubSwitcher');

  function renderStaticMounts() {
    // Section 2: 5 Interactive Infographic Nodes
    if (infographicMount) {
      infographicMount.innerHTML = HUBS.map(function (hub) {
        return (
          '<button type="button" class="eco-node' + (hub.id === activeHubId ? ' is-active' : '') + '"' +
          ' data-select-hub="' + hub.id + '" data-jump-target="#section-facility-detail"' +
          ' aria-label="Xem chi tiết ' + escapeHtml(hub.name) + '">' +
          '<span class="eco-node__top">' +
          '<span class="eco-node__num">' + hub.index + '</span>' +
          '<svg class="eco-node__arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">' +
          '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>' +
          '</svg>' +
          '</span>' +
          '<strong class="eco-node__name">' + escapeHtml(hub.name) + '</strong>' +
          '<span class="eco-node__role">' + escapeHtml(hub.role) + '</span>' +
          '<span class="eco-node__area">' + escapeHtml(hub.areaTag) + '</span>' +
          '</button>'
        );
      }).join('');
    }

    // Section 3: 5 Facility Discovery Cards (Complex Hub featured larger)
    if (facilitiesGrid) {
      facilitiesGrid.innerHTML = HUBS.map(function (hub) {
        const featuredCls = hub.featured ? ' eco-facility-card--featured' : '';
        const labsPreview =
          hub.featured && Array.isArray(hub.labs)
            ? '<div class="eco-facility-card__labs" aria-label="Định hướng phòng thí nghiệm chuyên sâu">' +
              hub.labs.slice(0, 6).map(function (lab) {
                return '<span class="eco-lab-chip">' + escapeHtml(lab) + '</span>';
              }).join('') +
              '<span class="eco-lab-chip">+4 Lab chuyên sâu</span>' +
              '</div>'
            : '';

        return (
          '<article class="eco-facility-card' + featuredCls + (hub.id === activeHubId ? ' is-selected' : '') + '"' +
          ' data-card-hub="' + hub.id + '">' +
          '<div class="eco-facility-card__media">' +
          '<img src="' + escapeHtml(hub.cardImage) + '" alt="' + escapeHtml(hub.cardImageAlt) + '" loading="lazy">' +
          '<span class="eco-facility-card__num">' + hub.index + ' • CASIC</span>' +
          '<span class="eco-facility-card__area">' + escapeHtml(hub.areaTag) + '</span>' +
          '</div>' +
          '<div class="eco-facility-card__body">' +
          '<span class="eco-facility-card__role">' + escapeHtml(hub.role) + '</span>' +
          '<h3 class="eco-facility-card__title">' + escapeHtml(hub.name) + '</h3>' +
          '<div class="eco-facility-card__addr">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
          '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>' +
          '</svg>' +
          '<span>' + escapeHtml(hub.address) + '</span>' +
          '</div>' +
          '<p class="eco-facility-card__desc">' + escapeHtml(hub.shortDesc) + '</p>' +
          labsPreview +
          '<div class="eco-facility-card__foot">' +
          '<button type="button" class="eco-card-cta" data-select-hub="' + hub.id + '" data-jump-target="#section-facility-detail">' +
          '<span>Khám phá chi tiết</span>' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">' +
          '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>' +
          '</svg>' +
          '</button>' +
          '<button type="button" class="eco-card-map-btn" data-select-hub="' + hub.id + '" data-jump-target="#section-map" title="Xem vị trí trên bản đồ">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
          '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>' +
          '</svg>' +
          '<span>Bản đồ</span>' +
          '</button>' +
          '</div>' +
          '</div>' +
          '</article>'
        );
      }).join('');
    }

    // Section 4 Left List: 5 Map Selectors
    if (mapListMount) {
      mapListMount.innerHTML = HUBS.map(function (hub) {
        const isActive = hub.id === activeHubId;
        return (
          '<button type="button" class="eco-map-item' + (isActive ? ' is-active' : '') + '"' +
          ' data-map-hub="' + hub.id + '" aria-pressed="' + String(isActive) + '">' +
          '<span class="eco-map-item__pin" aria-hidden="true">' + hub.index + '</span>' +
          '<span class="eco-map-item__info">' +
          '<strong class="eco-map-item__name">' + escapeHtml(hub.name) + '</strong>' +
          '<span class="eco-map-item__addr">' + escapeHtml(hub.address) + '</span>' +
          '</span>' +
          '</button>'
        );
      }).join('');
    }

    // Section 4 Quick Marker Pills
    if (mapPinbarMount) {
      mapPinbarMount.innerHTML = HUBS.map(function (hub) {
        return (
          '<button type="button" class="eco-pin-pill' + (hub.id === activeHubId ? ' is-active' : '') + '"' +
          ' data-map-hub="' + hub.id + '" title="' + escapeHtml(hub.name + ' — ' + hub.address) + '">' +
          '<span>' + hub.index + '</span>' +
          '<span>' + escapeHtml(hub.shortName) + '</span>' +
          '</button>'
        );
      }).join('');
    }

    // Section 4 Mode 2 Schematic Pins
    if (schematicPinsMount) {
      schematicPinsMount.innerHTML = HUBS.map(function (hub) {
        const pos = hub.map.schematicPos || { x: 50, y: 50 };
        return (
          '<button type="button" class="eco-sch-pin' + (hub.id === activeHubId ? ' is-active' : '') + '"' +
          ' data-map-hub="' + hub.id + '"' +
          ' style="left:' + pos.x + '%; top:' + pos.y + '%;"' +
          ' aria-label="Điểm đánh dấu ' + escapeHtml(hub.name + ' — ' + hub.address) + '">' +
          '<span class="eco-sch-pin__dot">' + hub.index + '</span>' +
          '<span class="eco-sch-pin__label">' + escapeHtml(hub.shortName) + '</span>' +
          '</button>'
        );
      }).join('');
    }

    // Section 5 Top Switcher Bar
    if (switcherMount) {
      switcherMount.innerHTML = HUBS.map(function (hub) {
        const isActive = hub.id === activeHubId;
        return (
          '<button type="button" class="eco-hub-tab' + (isActive ? ' is-active' : '') + '"' +
          ' role="tab" aria-selected="' + String(isActive) + '" data-switch-hub="' + hub.id + '">' +
          '<span class="eco-hub-tab__num">' + hub.index + '</span>' +
          '<span class="eco-hub-tab__text">' +
          '<strong>' + escapeHtml(hub.shortName) + '</strong>' +
          '<span>' + escapeHtml(hub.areaTag) + '</span>' +
          '</span>' +
          '</button>'
        );
      }).join('');
    }
  }

  /* --------------------------------------------------------------------------
     2. Update Map + Popup (Section 4)
     -------------------------------------------------------------------------- */
  const mapIframe = document.getElementById('ecoMapIframe');
  const mapPopup = document.getElementById('ecoMapPopup');
  const popupReopenBtn = document.getElementById('ecoPopupReopen');
  const popupImg = document.getElementById('ecoPopupImg');
  const popupBadge = document.getElementById('ecoPopupBadge');
  const popupTitle = document.getElementById('ecoPopupTitle');
  const popupRole = document.getElementById('ecoPopupRole');
  const popupAddr = document.getElementById('ecoPopupAddr');
  const popupDirBtn = document.getElementById('ecoPopupDirBtn');
  const popupDetailBtn = document.getElementById('ecoPopupDetailBtn');
  const popupCloseBtn = document.getElementById('ecoPopupClose');

  function setPopupVisible(visible) {
    if (mapPopup) mapPopup.classList.toggle('is-open', visible);
    if (popupReopenBtn) popupReopenBtn.hidden = visible;
  }

  function syncMapForHub(hub, openPopup) {
    if (mapIframe && hub.map && hub.map.embedUrl) {
      if (mapIframe.getAttribute('src') !== hub.map.embedUrl) {
        mapIframe.setAttribute('src', hub.map.embedUrl);
      }
      mapIframe.title = 'Bản đồ Google Maps — ' + hub.name + ', ' + hub.address;
    }

    if (popupImg) {
      popupImg.src = hub.cardImage;
      popupImg.alt = hub.cardImageAlt;
    }
    if (popupBadge) popupBadge.textContent = 'Cơ sở ' + hub.index + ' / 05';
    if (popupTitle) popupTitle.textContent = hub.name;
    if (popupRole) popupRole.textContent = hub.role;
    if (popupAddr) popupAddr.textContent = hub.address;
    if (popupDirBtn) popupDirBtn.href = hub.map.directionsUrl;
    if (popupDetailBtn) popupDetailBtn.setAttribute('data-active-hub', hub.id);

    if (openPopup !== false) {
      setPopupVisible(true);
    }

    document.querySelectorAll('[data-map-hub]').forEach(function (btn) {
      const match = btn.getAttribute('data-map-hub') === hub.id;
      btn.classList.toggle('is-active', match);
      if (btn.hasAttribute('aria-pressed')) {
        btn.setAttribute('aria-pressed', String(match));
      }
    });
  }

  function setMapMode(mode) {
    activeMapMode = mode === 'schematic' ? 'schematic' : 'google';
    const googleView = document.getElementById('ecoGoogleView');
    const schematicView = document.getElementById('ecoSchematicView');
    const btnGoogle = document.getElementById('ecoModeGoogle');
    const btnSchematic = document.getElementById('ecoModeSchematic');

    if (googleView) googleView.hidden = activeMapMode !== 'google';
    if (schematicView) schematicView.hidden = activeMapMode !== 'schematic';
    if (btnGoogle) {
      btnGoogle.classList.toggle('is-active', activeMapMode === 'google');
      btnGoogle.setAttribute('aria-selected', String(activeMapMode === 'google'));
    }
    if (btnSchematic) {
      btnSchematic.classList.toggle('is-active', activeMapMode === 'schematic');
      btnSchematic.setAttribute('aria-selected', String(activeMapMode === 'schematic'));
    }
  }

  /* --------------------------------------------------------------------------
     3. Render Section 5 Detail Stage + 4 Content Tabs
     -------------------------------------------------------------------------- */
  const detailStage = document.getElementById('ecoDetailStage');
  const detailImg = document.getElementById('ecoDetailImg');
  const detailBadge = document.getElementById('ecoDetailBadge');
  const detailArea = document.getElementById('ecoDetailArea');
  const detailAddressBox = document.getElementById('ecoDetailAddressBox');
  const detailPhone = document.getElementById('ecoDetailPhone');
  const detailEmail = document.getElementById('ecoDetailEmail');
  const detailContactNote = document.getElementById('ecoDetailContactNote');
  const detailBookBtn = document.getElementById('ecoDetailBookBtn');
  const detailRole = document.getElementById('ecoDetailRole');
  const detailName = document.getElementById('ecoDetailName');
  const detailAddrLine = document.getElementById('ecoDetailAddrLine');
  const tabPanel = document.getElementById('ecoTabPanel');
  const articleLink = document.getElementById('ecoDetailArticleLink');
  const articleText = document.getElementById('ecoDetailArticleText');

  function renderDetailTabContent(hub, tabKey) {
    if (!tabPanel) return;

    if (tabKey === 'overview') {
      const paras = (hub.overview || [])
        .map(function (p) { return '<p>' + escapeHtml(p) + '</p>'; })
        .join('');
      const highlights = (hub.highlights || [])
        .map(function (item) {
          return (
            '<div class="eco-highlight-box">' +
            '<span>' + escapeHtml(item.label) + '</span>' +
            '<strong>' + escapeHtml(item.value) + '</strong>' +
            '</div>'
          );
        })
        .join('');

      tabPanel.innerHTML =
        '<div class="eco-prose">' +
        paras +
        '<div class="eco-highlights-grid">' + highlights + '</div>' +
        '</div>';
      return;
    }

    if (tabKey === 'functions') {
      const items = (hub.functions || [])
        .map(function (line) { return '<li>' + escapeHtml(line) + '</li>'; })
        .join('');
      tabPanel.innerHTML = '<ul class="eco-bullet-list">' + items + '</ul>';
      return;
    }

    if (tabKey === 'activities') {
      const items = (hub.activities || [])
        .map(function (line) { return '<li>' + escapeHtml(line) + '</li>'; })
        .join('');
      const labsHtml =
        Array.isArray(hub.labs) && hub.labs.length
          ? '<div class="eco-labs-box">' +
            '<div class="eco-labs-box__title">Định hướng mạng lưới 10 Phòng thí nghiệm chuyên sâu</div>' +
            '<div class="eco-labs-grid">' +
            hub.labs.map(function (l) { return '<span>' + escapeHtml(l) + '</span>'; }).join('') +
            '</div></div>'
          : '';
      const noteHtml = hub.updateNote
        ? '<div class="eco-update-note"><strong>Ghi chú cập nhật:</strong> ' + escapeHtml(hub.updateNote) + '</div>'
        : '';

      tabPanel.innerHTML = '<ul class="eco-bullet-list">' + items + '</ul>' + labsHtml + noteHtml;
      return;
    }

    if (tabKey === 'gallery') {
      const photos = hub.gallery || [];
      tabPanel.innerHTML =
        '<div class="eco-gallery-grid">' +
        photos.map(function (photo, idx) {
          return (
            '<button type="button" class="eco-gallery-item" data-lightbox-idx="' + idx + '"' +
            ' aria-label="Phóng to hình ảnh: ' + escapeHtml(photo.caption) + '">' +
            '<span class="eco-gallery-item__img">' +
            '<img src="' + escapeHtml(photo.src) + '" alt="' + escapeHtml(photo.alt) + '" loading="lazy">' +
            '</span>' +
            '<span class="eco-gallery-item__cap">' + escapeHtml(photo.caption) + '</span>' +
            '</button>'
          );
        }).join('') +
        '</div>';
    }
  }

  function applyDetailForHub(hub, resetTab) {
    if (resetTab) activeDetailTab = 'overview';

    if (detailImg) {
      detailImg.src = hub.cardImage;
      detailImg.alt = hub.cardImageAlt;
    }
    if (detailBadge) detailBadge.textContent = 'CƠ SỞ ' + hub.index + ' / 05';
    if (detailArea) detailArea.textContent = hub.areaTag;
    if (detailAddressBox) detailAddressBox.textContent = hub.address;
    if (detailPhone && hub.contact) {
      detailPhone.textContent = hub.contact.phone;
      detailPhone.href = hub.contact.phoneHref;
    }
    if (detailEmail && hub.contact) {
      detailEmail.textContent = hub.contact.email;
      detailEmail.href = 'mailto:' + hub.contact.email;
    }
    if (detailContactNote && hub.contact) {
      detailContactNote.textContent = hub.contact.note || '';
    }
    if (detailBookBtn) {
      detailBookBtn.href = 'contact.html?hub=' + hub.hubNumber + '#contact-form';
    }
    if (detailRole) detailRole.textContent = hub.role;
    if (detailName) detailName.textContent = hub.name;
    if (detailAddrLine) detailAddrLine.textContent = hub.address;

    if (articleLink) {
      if (hub.articleUrl) {
        articleLink.hidden = false;
        articleLink.href = hub.articleUrl;
        if (articleText) articleText.textContent = hub.articleLabel || 'Xem bài viết liên quan';
      } else {
        articleLink.hidden = true;
      }
    }

    document.querySelectorAll('[data-detail-tab]').forEach(function (btn) {
      const match = btn.getAttribute('data-detail-tab') === activeDetailTab;
      btn.classList.toggle('is-active', match);
      btn.setAttribute('aria-selected', String(match));
    });

    renderDetailTabContent(hub, activeDetailTab);
  }

  /* --------------------------------------------------------------------------
     4. Unified Hub State Synchronizer across ALL Sections
     -------------------------------------------------------------------------- */
  function selectHub(hubId, options) {
    const opts = options || {};
    const hub = getHubById(hubId);
    const changed = hub.id !== activeHubId;
    activeHubId = hub.id;

    // Sync Section 2 Infographic nodes
    document.querySelectorAll('.eco-node[data-select-hub]').forEach(function (node) {
      node.classList.toggle('is-active', node.getAttribute('data-select-hub') === hub.id);
    });

    // Sync Section 3 Facility cards
    document.querySelectorAll('.eco-facility-card[data-card-hub]').forEach(function (card) {
      card.classList.toggle('is-selected', card.getAttribute('data-card-hub') === hub.id);
    });

    // Sync Section 5 Switcher tabs
    document.querySelectorAll('.eco-hub-tab[data-switch-hub]').forEach(function (tab) {
      const match = tab.getAttribute('data-switch-hub') === hub.id;
      tab.classList.toggle('is-active', match);
      tab.setAttribute('aria-selected', String(match));
    });

    // Sync Section 4 Map & Popup
    syncMapForHub(hub, opts.openPopup !== false);

    // Sync Section 5 Detail with gentle fade
    if (changed && detailStage && !reducedMotion) {
      detailStage.classList.add('is-switching');
      setTimeout(function () {
        applyDetailForHub(hub, opts.resetTab !== false);
        requestAnimationFrame(function () {
          detailStage.classList.remove('is-switching');
        });
      }, 120);
    } else {
      applyDetailForHub(hub, opts.resetTab === true);
    }

    if (opts.scrollTo) {
      smoothScrollTo(opts.scrollTo);
    }
  }

  /* --------------------------------------------------------------------------
     5. Headquarters Info Popup Modal & Lightbox Modal
     -------------------------------------------------------------------------- */
  const hubModal = document.getElementById('ecoHubModal');
  const hubModalDialog = hubModal ? hubModal.querySelector('.eco-hub-modal__dialog') : null;
  const hubModalImg = document.getElementById('ecoHubModalImg');
  const hubModalIndex = document.getElementById('ecoHubModalIndex');
  const hubModalArea = document.getElementById('ecoHubModalArea');
  const hubModalRole = document.getElementById('ecoHubModalRole');
  const hubModalTitle = document.getElementById('ecoHubModalTitle');
  const hubModalDesc = document.getElementById('ecoHubModalDesc');
  const hubModalAddress = document.getElementById('ecoHubModalAddress');
  const hubModalPhone = document.getElementById('ecoHubModalPhone');
  const hubModalEmail = document.getElementById('ecoHubModalEmail');
  const hubModalNote = document.getElementById('ecoHubModalNote');
  const hubModalHighlights = document.getElementById('ecoHubModalHighlights');
  const hubModalFunctions = document.getElementById('ecoHubModalFunctions');
  const hubModalLabsWrap = document.getElementById('ecoHubModalLabsWrap');
  const hubModalBookBtn = document.getElementById('ecoHubModalBookBtn');
  const hubModalDirBtn = document.getElementById('ecoHubModalDirBtn');
  const hubModalJumpBtn = document.getElementById('ecoHubModalJumpBtn');
  let lastHubModalTrigger = null;

  function openHubModal(hubId, triggerEl) {
    const hub = getHubById(hubId || activeHubId);
    if (!hubModal || !hub) return;

    lastHubModalTrigger = triggerEl || document.activeElement;

    if (hubModalImg) {
      hubModalImg.src = hub.cardImage;
      hubModalImg.alt = hub.cardImageAlt;
    }
    if (hubModalIndex) hubModalIndex.textContent = 'CƠ SỞ ' + hub.index + ' / 05';
    if (hubModalArea) hubModalArea.textContent = hub.areaTag;
    if (hubModalRole) hubModalRole.textContent = hub.role;
    if (hubModalTitle) hubModalTitle.textContent = hub.name;
    if (hubModalDesc) hubModalDesc.textContent = (hub.overview && hub.overview[0]) || hub.shortDesc || '';
    if (hubModalAddress) hubModalAddress.textContent = hub.address;
    if (hubModalPhone && hub.contact) {
      hubModalPhone.textContent = hub.contact.phone;
      hubModalPhone.href = hub.contact.phoneHref;
    }
    if (hubModalEmail && hub.contact) {
      hubModalEmail.textContent = hub.contact.email;
      hubModalEmail.href = 'mailto:' + hub.contact.email;
    }
    if (hubModalNote) {
      hubModalNote.textContent = (hub.contact && hub.contact.note) || '';
    }
    if (hubModalHighlights) {
      hubModalHighlights.innerHTML = (hub.highlights || [])
        .map(function (item) {
          return (
            '<div class="eco-highlight-box">' +
            '<span>' + escapeHtml(item.label) + '</span>' +
            '<strong>' + escapeHtml(item.value) + '</strong>' +
            '</div>'
          );
        })
        .join('');
    }
    if (hubModalFunctions) {
      hubModalFunctions.innerHTML = (hub.functions || [])
        .map(function (line) {
          return '<li>' + escapeHtml(line) + '</li>';
        })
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
    if (hubModalBookBtn) {
      hubModalBookBtn.href = 'contact.html?hub=' + hub.hubNumber + '#contact-form';
    }
    if (hubModalDirBtn && hub.map) {
      hubModalDirBtn.href = hub.map.directionsUrl;
    }

    hubModal.classList.add('is-open');
    hubModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    if (hubModalDialog) {
      hubModalDialog.scrollTop = 0;
      setTimeout(function () {
        hubModalDialog.focus({ preventScroll: true });
      }, 40);
    }
  }

  function closeHubModal(restoreFocus) {
    if (!hubModal || !hubModal.classList.contains('is-open')) return;
    hubModal.classList.remove('is-open');
    hubModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (restoreFocus !== false && lastHubModalTrigger && typeof lastHubModalTrigger.focus === 'function') {
      lastHubModalTrigger.focus();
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
    document.body.style.overflow = 'hidden';
    if (lightboxDialog) {
      setTimeout(function () { lightboxDialog.focus({ preventScroll: true }); }, 40);
    }
  }

  function closeLightbox() {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastLightboxTrigger && typeof lastLightboxTrigger.focus === 'function') {
      lastLightboxTrigger.focus();
    }
  }

  /* --------------------------------------------------------------------------
     6. Event Delegation & Keyboard Support
     -------------------------------------------------------------------------- */
  document.addEventListener('click', function (e) {
    // Infographic node / Section 3 Card CTAs
    const selectTrigger = e.target.closest('[data-select-hub]');
    if (selectTrigger) {
      e.preventDefault();
      const id = selectTrigger.getAttribute('data-select-hub');
      const jump = selectTrigger.getAttribute('data-jump-target');
      selectHub(id, { scrollTo: jump, resetTab: true, openPopup: true });
      return;
    }

    // Section 4 Map selectors, Quick Pins, Schematic Pins
    const mapTrigger = e.target.closest('[data-map-hub]');
    if (mapTrigger) {
      e.preventDefault();
      selectHub(mapTrigger.getAttribute('data-map-hub'), { resetTab: false, openPopup: true });
      return;
    }

    // Section 4 Map Mode toggle
    const modeTrigger = e.target.closest('[data-map-mode]');
    if (modeTrigger) {
      e.preventDefault();
      setMapMode(modeTrigger.getAttribute('data-map-mode'));
      return;
    }

    // Section 5 Switcher tabs
    const switchTab = e.target.closest('[data-switch-hub]');
    if (switchTab) {
      e.preventDefault();
      selectHub(switchTab.getAttribute('data-switch-hub'), { resetTab: true, openPopup: true });
      return;
    }

    // Section 5 Content tabs (Overview / Functions / Activities / Gallery)
    const dtab = e.target.closest('[data-detail-tab]');
    if (dtab) {
      e.preventDefault();
      activeDetailTab = dtab.getAttribute('data-detail-tab');
      applyDetailForHub(getHubById(activeHubId), false);
      return;
    }

    // Gallery photo click -> Lightbox
    const galleryBtn = e.target.closest('[data-lightbox-idx]');
    if (galleryBtn) {
      e.preventDefault();
      const idx = parseInt(galleryBtn.getAttribute('data-lightbox-idx'), 10);
      const hub = getHubById(activeHubId);
      if (hub.gallery && hub.gallery[idx]) {
        openLightbox(hub.gallery[idx], galleryBtn);
      }
      return;
    }

    // Headquarters Modal close
    if (e.target.closest('[data-close-hub-modal]')) {
      e.preventDefault();
      closeHubModal();
      return;
    }

    // Lightbox close
    if (e.target.closest('[data-close-lightbox]')) {
      e.preventDefault();
      closeLightbox();
    }
  });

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

  if (popupDetailBtn) {
    popupDetailBtn.addEventListener('click', function () {
      openHubModal(activeHubId, popupDetailBtn);
    });
  }

  if (hubModalJumpBtn) {
    hubModalJumpBtn.addEventListener('click', function () {
      closeHubModal(false);
      selectHub(activeHubId, { scrollTo: '#section-facility-detail', resetTab: true });
    });
  }

  const prevHubBtn = document.getElementById('ecoPrevHubBtn');
  const nextHubBtn = document.getElementById('ecoNextHubBtn');
  if (prevHubBtn) {
    prevHubBtn.addEventListener('click', function () {
      const idx = HUBS.findIndex(function (h) { return h.id === activeHubId; });
      const prev = HUBS[(idx - 1 + HUBS.length) % HUBS.length];
      selectHub(prev.id, { resetTab: true });
    });
  }
  if (nextHubBtn) {
    nextHubBtn.addEventListener('click', function () {
      const idx = HUBS.findIndex(function (h) { return h.id === activeHubId; });
      const next = HUBS[(idx + 1) % HUBS.length];
      selectHub(next.id, { resetTab: true });
    });
  }

  // Smooth anchor scroll for Hero CTAs and Detail Map button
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

  // Keyboard Escape for Headquarters Modal & Lightbox + Arrow navigation on 5-Hub Switcher
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (lightbox && lightbox.classList.contains('is-open')) {
        closeLightbox();
      } else if (hubModal && hubModal.classList.contains('is-open')) {
        closeHubModal();
      }
    }
  });

  if (switcherMount) {
    switcherMount.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const tabs = Array.from(switcherMount.querySelectorAll('.eco-hub-tab'));
      const curIdx = tabs.indexOf(document.activeElement);
      if (curIdx < 0) return;
      e.preventDefault();
      const nextIdx = e.key === 'ArrowRight' ? (curIdx + 1) % tabs.length : (curIdx - 1 + tabs.length) % tabs.length;
      tabs[nextIdx].focus();
      selectHub(tabs[nextIdx].getAttribute('data-switch-hub'), { resetTab: true });
    });
  }

  /* --------------------------------------------------------------------------
     6B. Hero Banner Animated 5-Facility Slideshow (Auto-Advance + Live Inset Sync)
     -------------------------------------------------------------------------- */
  function initHeroSlideshow() {
    const slider = document.getElementById('ecoHeroSlider');
    if (!slider) return;
    const slides = Array.from(slider.querySelectorAll('.eco-hero__slide'));
    if (slides.length < 2) return;

    const segs = Array.from(slider.querySelectorAll('.eco-hero__seg'));
    const prevBtn = document.getElementById('ecoHeroPrev');
    const nextBtn = document.getElementById('ecoHeroNext');
    const nextThumbBtn = document.getElementById('ecoHeroNextThumbBtn');
    const nextThumbImg = document.getElementById('ecoHeroNextThumb');
    const tagText = document.getElementById('ecoHeroTagText');
    const insetJump = document.getElementById('ecoHeroInsetJump');
    const insetKicker = document.getElementById('ecoHeroInsetKicker');
    const insetTitle = document.getElementById('ecoHeroInsetTitle');
    const insetSub = document.getElementById('ecoHeroInsetSub');

    const INTERVAL_MS = 4200;
    let curIdx = 0;
    let timerId = null;
    let isPaused = false;

    function restartAnim(el) {
      if (!el) return;
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
    }

    function goToSlide(nextIndex) {
      const targetIdx = (nextIndex + slides.length) % slides.length;
      const prevIdx = curIdx;
      curIdx = targetIdx;

      slides.forEach(function (slide, idx) {
        slide.classList.remove('is-leaving');
        if (idx === prevIdx && prevIdx !== targetIdx) {
          slide.classList.add('is-leaving');
          slide.classList.remove('is-active');
        } else if (idx === targetIdx) {
          slide.classList.add('is-active');
          restartAnim(slide.querySelector('img'));
        } else {
          slide.classList.remove('is-active');
        }
      });

      segs.forEach(function (seg, idx) {
        seg.classList.remove('is-done', 'is-active');
        seg.setAttribute('aria-selected', idx === targetIdx ? 'true' : 'false');
        const fill = seg.querySelector('.eco-hero__seg-fill');
        if (fill) {
          fill.style.animation = 'none';
          void fill.offsetWidth;
          fill.style.animation = '';
        }
        if (idx < targetIdx) seg.classList.add('is-done');
        if (idx === targetIdx) seg.classList.add('is-active');
      });

      const activeSlide = slides[targetIdx];
      const upcomingSlide = slides[(targetIdx + 1) % slides.length];
      const numLabel = String(targetIdx + 1).padStart(2, '0') + '/' + String(slides.length).padStart(2, '0');

      if (tagText) tagText.textContent = activeSlide.getAttribute('data-badge') || '';
      if (insetKicker) insetKicker.textContent = numLabel + ' • HẠ TẦNG ĐỒNG BỘ';
      if (insetTitle) insetTitle.textContent = activeSlide.getAttribute('data-name') || '';
      if (insetSub) insetSub.textContent = activeSlide.getAttribute('data-sub') || '';
      if (insetJump) insetJump.setAttribute('data-hub-jump', activeSlide.getAttribute('data-hub-id') || 'casic-hub');

      if (nextThumbImg && upcomingSlide) {
        const upcomingThumb = upcomingSlide.getAttribute('data-thumb');
        const upcomingName = upcomingSlide.getAttribute('data-name') || 'cơ sở tiếp theo';
        if (upcomingThumb) nextThumbImg.src = upcomingThumb;
        nextThumbImg.alt = 'Ảnh xem trước ' + upcomingName;
        if (nextThumbBtn) {
          nextThumbBtn.title = 'Tiếp theo: ' + upcomingName;
        }
      }
    }

    function stopAuto() {
      if (timerId) {
        window.clearInterval(timerId);
        timerId = null;
      }
    }

    function startAuto() {
      stopAuto();
      if (reducedMotion || isPaused || document.hidden) return;
      timerId = window.setInterval(function () {
        goToSlide(curIdx + 1);
      }, INTERVAL_MS);
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        goToSlide(curIdx - 1);
        startAuto();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        goToSlide(curIdx + 1);
        startAuto();
      });
    }
    if (nextThumbBtn) {
      nextThumbBtn.addEventListener('click', function () {
        goToSlide(curIdx + 1);
        startAuto();
      });
    }
    segs.forEach(function (seg) {
      seg.addEventListener('click', function () {
        const idx = parseInt(seg.getAttribute('data-slide-idx') || '0', 10);
        if (!Number.isNaN(idx)) {
          goToSlide(idx);
          startAuto();
        }
      });
    });

    if (insetJump) {
      insetJump.addEventListener('click', function () {
        const hubId = insetJump.getAttribute('data-hub-jump');
        if (hubId) {
          selectHub(hubId, { scrollTo: '#section-facility-detail', resetTab: true });
        }
      });
    }

    slider.addEventListener('mouseenter', function () {
      isPaused = true;
      slider.classList.add('is-paused');
      stopAuto();
    });
    slider.addEventListener('mouseleave', function () {
      isPaused = false;
      slider.classList.remove('is-paused');
      startAuto();
    });
    slider.addEventListener('focusin', function () {
      isPaused = true;
      slider.classList.add('is-paused');
      stopAuto();
    });
    slider.addEventListener('focusout', function (e) {
      if (!slider.contains(e.relatedTarget)) {
        isPaused = false;
        slider.classList.remove('is-paused');
        startAuto();
      }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stopAuto();
      } else {
        startAuto();
      }
    });

    goToSlide(0);
    startAuto();
  }

  /* --------------------------------------------------------------------------
     7. Initial Mount + Deep-Link Support (?co-so=casic-complex or ?hub=1..5)
     -------------------------------------------------------------------------- */
  const params = new URLSearchParams(window.location.search);
  const reqSlug = params.get('co-so');
  const reqNum = parseInt(params.get('hub'), 10);
  if (reqSlug && HUBS.some(function (h) { return h.id === reqSlug; })) {
    activeHubId = reqSlug;
  } else if (!Number.isNaN(reqNum) && reqNum >= 1 && reqNum <= HUBS.length) {
    activeHubId = HUBS[reqNum - 1].id;
  }

  renderStaticMounts();
  selectHub(activeHubId, { resetTab: true, openPopup: true });
  initHeroSlideshow();

  if (reqSlug || (!Number.isNaN(reqNum) && reqNum >= 1 && reqNum <= HUBS.length)) {
    setTimeout(function () {
      smoothScrollTo('#section-facility-detail');
    }, 280);
  }
})();
