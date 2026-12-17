/* ============================================================================
   CASIC.VN — STANDALONE FACILITY DETAIL CONTROLLER (js/ecosystem-detail.js)
   - Reads ?id=<hubId> | ?co-so=<hubId> | ?hub=1..5
   - Hydrates chi-tiet-co-so.html from window.CASIC_ECOSYSTEM_HUBS and
     window.CASIC_ROOMS_CATALOG (real configured spaces per facility)
   - Replaces the former modal popup on he-sinh-thai.html with a dedicated page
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

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function resolveHub() {
    const params = new URLSearchParams(window.location.search || '');
    const key = (params.get('id') || params.get('co-so') || params.get('hub') || '').trim().toLowerCase();
    if (!key) return HUBS[0];
    const match = HUBS.find(function (h) {
      return (
        String(h.id || '').toLowerCase() === key ||
        String(h.hubNumber || '') === key ||
        String(h.index || '').toLowerCase() === key
      );
    });
    return match || HUBS[0];
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val || '';
  }

  function setHref(id, val) {
    const el = document.getElementById(id);
    if (el && val) el.href = val;
  }

  let hub = resolveHub();
  let photos = Array.isArray(hub.gallery) ? hub.gallery : [];

  function renderFacilityPage() {
    HUBS = loadLiveHubs();
    if (!HUBS.length) return;
    hub = resolveHub();
    photos = Array.isArray(hub.gallery) ? hub.gallery : [];
    const totalPad = String(HUBS.length).padStart(2, '0');

    // Page Title & Meta
    document.title = hub.name + ' — Chi tiết cơ sở | Hệ sinh thái CASIC.VN';
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && hub.shortDesc) {
      metaDesc.setAttribute('content', hub.name + ' (' + hub.address + ') — ' + hub.shortDesc);
    }

    // 1. Breadcrumb & Back Link
    setText('ecodCrumbName', hub.name);
    setHref('ecodBackLink', 'he-sinh-thai.html?co-so=' + encodeURIComponent(hub.id) + '#section-spaces');

    // 2. Hero Copy & Photo
    setText('ecodIndexPill', 'CƠ SỞ ' + hub.index + ' / ' + totalPad);
    setText('ecodAreaPill', hub.areaTag);
    setText('ecodRole', hub.role);
    setText('ecodTitle', hub.name);
    setText('ecodHeroAddr', hub.address);

    const bookUrl = 'dat-lich.html?service=room&hub=' + hub.hubNumber;
    const dirUrl = (hub.map && hub.map.directionsUrl) || 'https://www.google.com/maps';
    setHref('ecodHeroBookBtn', bookUrl);
    setHref('ecodHeroDirBtn', dirUrl);

    const heroImg = document.getElementById('ecodHeroImg');
    if (heroImg) {
      heroImg.src = hub.cardImage;
      heroImg.alt = hub.cardImageAlt || hub.name;
      if (hub.imageMediaKey) heroImg.setAttribute('data-media-key', hub.imageMediaKey);
      else heroImg.removeAttribute('data-media-key');
    }

    // 3. Highlights Strip
    const highlightsEl = document.getElementById('ecodHighlights');
    if (highlightsEl) {
      highlightsEl.innerHTML = (hub.highlights || [])
        .map(function (item) {
          return (
            '<article class="ecod-highlight-card">' +
            '  <span>' + escapeHtml(item.label) + '</span>' +
            '  <strong>' + escapeHtml(item.value) + '</strong>' +
            '</article>'
          );
        })
        .join('');
    }

    // 4A. Overview Prose
    const overviewEl = document.getElementById('ecodOverview');
    if (overviewEl) {
      const paragraphs = Array.isArray(hub.overview) && hub.overview.length ? hub.overview : [hub.shortDesc];
      overviewEl.innerHTML = paragraphs
        .map(function (p) { return '<p>' + escapeHtml(p) + '</p>'; })
        .join('');
    }

    // 4B. Functions, Activities & Optional 10 Labs Grid
    const funcEl = document.getElementById('ecodFunctions');
    if (funcEl) {
      funcEl.innerHTML = (hub.functions || [])
        .map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; })
        .join('');
    }

    const actEl = document.getElementById('ecodActivities');
    if (actEl) {
      actEl.innerHTML = (hub.activities || [])
        .map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; })
        .join('');
    }

    const labsWrap = document.getElementById('ecodLabsWrap');
    if (labsWrap) {
      if (Array.isArray(hub.labs) && hub.labs.length) {
        labsWrap.hidden = false;
        labsWrap.innerHTML =
          '<div class="ecod-labs-box">' +
          '  <div class="ecod-labs-box__title">Định hướng mạng lưới 10 Phòng thí nghiệm chuyên sâu</div>' +
          '  <div class="ecod-labs-grid">' +
          hub.labs.map(function (lab) { return '<span>' + escapeHtml(lab) + '</span>'; }).join('') +
          '  </div>' +
          '</div>';
      } else {
        labsWrap.hidden = true;
        labsWrap.innerHTML = '';
      }
    }

    // 4C. Rooms Configured for This Facility (hydrated live from CASIC_ROOMS_CATALOG)
    const roomsSection = document.getElementById('ecodRoomsSection');
    const roomsGrid = document.getElementById('ecodRoomsGrid');
    setHref('ecodRoomsBookAllBtn', bookUrl);
    if (roomsSection && roomsGrid && window.CASIC_ROOMS_CATALOG && typeof window.CASIC_ROOMS_CATALOG.getRoomsByFacility === 'function') {
      const rooms = window.CASIC_ROOMS_CATALOG.getRoomsByFacility(hub.id) || [];
      if (rooms.length) {
        roomsSection.hidden = false;
        setText('ecodRoomsHeading', 'Không gian & Phòng tại ' + hub.name + ' (' + rooms.length + ')');
        roomsGrid.innerHTML = rooms
          .map(function (rm) {
            const rmDetailUrl = 'chi-tiet-phong.html?room=' + encodeURIComponent(rm.id);
            const rmBookUrl = 'dat-lich.html?service=room&hub=' + hub.hubNumber + '&room=' + encodeURIComponent(rm.id);
            const rmMediaAttr = rm.imageMediaKey ? (' data-media-key="' + escapeHtml(rm.imageMediaKey) + '"') : '';
            return (
              '<article class="ecod-room-card">' +
              '  <div class="ecod-room-card__media">' +
              '    <img src="' + escapeHtml(rm.coverImage) + '"' + rmMediaAttr + ' alt="' + escapeHtml(rm.name) + '" loading="lazy">' +
              '    <span class="ecod-room-card__cat">' + escapeHtml(rm.category || 'Không gian') + '</span>' +
              '  </div>' +
              '  <div class="ecod-room-card__body">' +
              '    <h3 class="ecod-room-card__title">' + escapeHtml(rm.name) + '</h3>' +
              '    <p class="ecod-room-card__cap">Sức chứa: ' + escapeHtml(rm.capacityLabel || 'Theo nhu cầu') + '</p>' +
              '    <div class="ecod-room-card__foot">' +
              '      <a class="ecod-btn ecod-btn--outline" href="' + rmDetailUrl + '">Xem phòng</a>' +
              '      <a class="ecod-btn ecod-btn--gold" href="' + rmBookUrl + '">Đặt ngay</a>' +
              '    </div>' +
              '  </div>' +
              '</article>'
            );
          })
          .join('');
      } else {
        roomsSection.hidden = true;
      }
    }

    // 4D. Gallery Grid
    const gallerySection = document.getElementById('ecodGallerySection');
    const galleryGrid = document.getElementById('ecodGalleryGrid');
    if (gallerySection && galleryGrid) {
      if (photos.length) {
        gallerySection.hidden = false;
        galleryGrid.innerHTML = photos
          .map(function (photo, idx) {
            return (
              '<button type="button" class="ecod-gallery-item" data-ecod-photo-idx="' + idx + '"' +
              ' aria-label="Phóng to ảnh: ' + escapeHtml(photo.caption) + '">' +
              '  <span class="ecod-gallery-item__img"><img src="' + escapeHtml(photo.src) + '" alt="' + escapeHtml(photo.alt) + '" loading="lazy"></span>' +
              '  <span class="ecod-gallery-item__cap">' + escapeHtml(photo.caption) + '</span>' +
              '</button>'
            );
          })
          .join('');
      } else {
        gallerySection.hidden = true;
      }
    }

    // 5. Sticky Sidebar (Contact Info + Google Map)
    setText('ecodSideAddress', hub.address);
    if (hub.contact) {
      setText('ecodSidePhone', hub.contact.phone);
      setHref('ecodSidePhone', hub.contact.phoneHref);
      setHref('ecodSidePhoneIcon', hub.contact.phoneHref);
      setText('ecodSideEmail', hub.contact.email);
      setHref('ecodSideEmail', 'mailto:' + hub.contact.email);
      setHref('ecodSideEmailIcon', 'mailto:' + hub.contact.email);
      const noteEl = document.getElementById('ecodSideNote');
      if (noteEl) {
        if (hub.contact.note) {
          noteEl.hidden = false;
          noteEl.textContent = hub.contact.note;
        } else {
          noteEl.hidden = true;
        }
      }
    }

    setHref('ecodSideBookBtn', bookUrl);
    setHref('ecodSideDirBtn', dirUrl);
    setHref('ecodMapExtLink', dirUrl);

    const articleLink = document.getElementById('ecodSideArticleLink');
    if (articleLink) {
      if (hub.articleUrl) {
        articleLink.hidden = false;
        articleLink.href = hub.articleUrl;
        setText('ecodSideArticleText', hub.articleLabel || 'Xem bài viết liên quan');
      } else {
        articleLink.hidden = true;
      }
    }

    const mapIframe = document.getElementById('ecodMapIframe');
    if (mapIframe && hub.map && hub.map.embedUrl) {
      mapIframe.src = hub.map.embedUrl;
      mapIframe.title = 'Bản đồ Google Maps — ' + hub.name + ', ' + hub.address;
    }

    // 6. Quick Facility Switcher
    const switcherGrid = document.getElementById('ecodSwitcherGrid');
    if (switcherGrid) {
      switcherGrid.innerHTML = HUBS.map(function (item) {
        const isCurrent = item.id === hub.id;
        return (
          '<a class="ecod-switch-card' + (isCurrent ? ' is-current' : '') + '"' +
          ' href="chi-tiet-co-so.html?id=' + encodeURIComponent(item.id) + '"' +
          (isCurrent ? ' aria-current="page"' : '') + '>' +
          '  <span class="ecod-switch-card__num">' + escapeHtml(item.index) + '</span>' +
          '  <span class="ecod-switch-card__name">' + escapeHtml(item.name) + '</span>' +
          '  <span class="ecod-switch-card__area">' + escapeHtml(item.areaTag) + '</span>' +
          '</a>'
        );
      }).join('');
    }

    if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      window.CASIC_MEDIA_STORE.hydrateImages(document.body);
    }
  }

  renderFacilityPage();
  if (window.CASIC_FRONTEND_FACILITIES && typeof window.CASIC_FRONTEND_FACILITIES.subscribe === 'function') {
    window.CASIC_FRONTEND_FACILITIES.subscribe(renderFacilityPage);
  }

  // 7. Individual Photo Zoom Lightbox (for viewing photos in full resolution)
  const lightbox = document.getElementById('ecodLightbox');
  const lightboxDialog = lightbox ? lightbox.querySelector('.ecod-lightbox__dialog') : null;
  const lightboxImg = document.getElementById('ecodLightboxImg');
  const lightboxCap = document.getElementById('ecodLightboxCaption');
  let lastTrigger = null;

  function openPhoto(photo, trigger) {
    if (!lightbox || !photo) return;
    lastTrigger = trigger || document.activeElement;
    if (lightboxImg) {
      lightboxImg.src = photo.src;
      lightboxImg.alt = photo.alt || hub.name;
    }
    if (lightboxCap) lightboxCap.textContent = photo.caption || hub.name;
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (lightboxDialog) {
      setTimeout(function () { lightboxDialog.focus({ preventScroll: true }); }, 30);
    }
  }

  function closePhoto() {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  }

  const heroZoomBtn = document.getElementById('ecodHeroZoomBtn');
  if (heroZoomBtn) {
    heroZoomBtn.addEventListener('click', function () {
      openPhoto(
        {
          src: hub.cardImage,
          alt: hub.cardImageAlt || hub.name,
          caption: hub.name + ' — ' + hub.address
        },
        heroZoomBtn
      );
    });
  }

  document.addEventListener('click', function (e) {
    const thumb = e.target.closest('[data-ecod-photo-idx]');
    if (thumb) {
      const idx = parseInt(thumb.getAttribute('data-ecod-photo-idx'), 10);
      if (photos[idx]) openPhoto(photos[idx], thumb);
      return;
    }
    if (e.target.closest('[data-close-ecod-lightbox]')) {
      closePhoto();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && lightbox && lightbox.classList.contains('is-open')) {
      closePhoto();
    }
  });
})();
