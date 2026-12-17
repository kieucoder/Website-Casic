/* ============================================================================
   CASIC ROOM DETAIL & PHOTO LIGHTBOX CONTROLLER (js/room-detail.js)
   - Powers chi-tiet-phong.html
   - Loads room via ?room=<id>, renders multi-angle photo gallery + lightbox,
     equipment list, facility address, booking handoff & related spaces
   ============================================================================ */

(function () {
  'use strict';

  const cat = window.CASIC_ROOMS_CATALOG;
  const sb = window.CASIC_SMART_BOOKING;
  const pageRoot = document.querySelector('[data-rs-page="detail"]');
  if (!pageRoot || !cat || !sb) return;

  const params = new URLSearchParams(window.location.search || '');
  const roomParam = params.get('room') || '';
  const stored = cat.loadSelection();
  let room = cat.getRoomById(roomParam, { includeInactive: true }) || cat.getRoomById(stored.roomId, { includeInactive: true }) || (cat.getLiveRooms ? cat.getLiveRooms({ includeInactive: true })[0] : cat.ROOMS[0]);
  if (!room) return;

  const bookStatus = (typeof cat.isRoomBookable === 'function') ? cat.isRoomBookable(room.id) : { ok: true, status: 'active' };
  const fac = cat.getFacilityById(room.facilityId, { includeInactive: true }) || cat.FACILITIES[0];
  const gallery = Array.isArray(room.gallery) && room.gallery.length
    ? room.gallery
    : [{ src: room.coverImage, mediaKey: room.imageMediaKey || '', caption: room.name + ' — ' + fac.name }];

  let activePhotoIdx = 0;

  /* 1. Populate Document Metadata & Core Details */
  document.title = room.name + ' — KHÁM PHÁ KHÔNG GIAN CASIC';

  const setText = function (id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val || '';
  };

  setText('rsDetailCrumbName', room.name);
  setText('rsDetailCat', room.category);
  setText('rsDetailName', room.name);
  setText('rsDetailHubName', fac.name);
  setText('rsDetailSubAddr', fac.address);
  setText('rsDetailSubCap', room.capacityLabel);
  setText('rsDetailFacilityName', fac.name);
  setText('rsDetailFacilityAddr', fac.address);
  setText('rsDetailDemoNote', room.priceInfo ? (room.priceInfo + (room.demoNote ? ' • ' + room.demoNote : '')) : (room.demoNote || ''));
  setText('rsAsideRoomTitle', room.name);
  setText('rsAsideCategory', room.category);
  setText('rsAsideCapacity', room.capacityLabel);
  setText('rsAsideFacility', fac.name);

  const mapsLink = document.getElementById('rsDetailMapsLink');
  if (mapsLink && fac.mapsUrl) mapsLink.href = fac.mapsUrl;

  const bookNowBtn = document.getElementById('rsDetailBookNowBtn');
  if (bookNowBtn) {
    if (!bookStatus.ok) {
      bookNowBtn.removeAttribute('href');
      bookNowBtn.setAttribute('aria-disabled', 'true');
      bookNowBtn.style.opacity = '0.55';
      bookNowBtn.style.pointerEvents = 'none';
      bookNowBtn.textContent = 'Không gian tạm ngừng đặt lịch';
      const heroMeta = document.getElementById('rsDetailName');
      if (heroMeta && !document.getElementById('rsRoomUnavailableBanner')) {
        const banner = document.createElement('div');
        banner.id = 'rsRoomUnavailableBanner';
        banner.setAttribute('role', 'alert');
        banner.style.cssText = 'margin:14px 0;padding:14px 18px;border-radius:12px;background:#FEF2F2;border:1px solid #FECACA;color:#991B1B;font-size:0.92rem;font-weight:600;';
        banner.textContent = bookStatus.reason || 'Không gian này hiện đã ngừng hoạt động hoặc đang tạm ẩn và không tiếp nhận đặt lịch mới.';
        heroMeta.insertAdjacentElement('afterend', banner);
      }
    } else {
      bookNowBtn.href =
        'dat-lich.html?service=room&hub=' + encodeURIComponent(fac.id) +
        '&room=' + encodeURIComponent(room.id);
      bookNowBtn.addEventListener('click', function () {
        cat.saveSelection(fac.id, room.id);
      });
    }
  }

  const descHost = document.getElementById('rsDetailFunctionalDesc');
  if (descHost) {
    const paras = Array.isArray(room.functionalDesc) && room.functionalDesc.length
      ? room.functionalDesc
      : [room.shortDesc];
    descHost.innerHTML = paras.map(function (p) {
      return '<p>' + sb.escapeHtml(p) + '</p>';
    }).join('');
  }

  const purposesHost = document.getElementById('rsDetailPurposes');
  if (purposesHost) {
    purposesHost.innerHTML = (room.purposeLabels || []).map(function (lbl) {
      return '<li>Phù hợp: ' + sb.escapeHtml(lbl) + '</li>';
    }).join('');
  }

  const equipHost = document.getElementById('rsDetailEquipmentGrid');
  if (equipHost) {
    equipHost.innerHTML = (room.equipmentList || []).map(function (eq) {
      return (
        '<div class="rs-equip-item">' +
        '  <span class="rs-equip-item__ico" aria-hidden="true">' + cat.getIconSvg(eq.icon) + '</span>' +
        '  <span>' + sb.escapeHtml(eq.label) + '</span>' +
        '</div>'
      );
    }).join('');
  }

  /* 2. Multi-Angle Photo Gallery & Fullscreen Lightbox */
  const stageEl = document.getElementById('rsGalleryStage');
  const stageImg = document.getElementById('rsStageImg');
  const stageCaption = document.getElementById('rsStageCaption');
  const thumbsHost = document.getElementById('rsGalleryThumbs');
  const zoomBtn = document.getElementById('rsZoomBtn');

  const lightbox = document.getElementById('rsLightbox');
  const lbImg = document.getElementById('rsLbImg');
  const lbCap = document.getElementById('rsLbCap');
  const lbClose = document.getElementById('rsLbClose');
  const lbPrev = document.getElementById('rsLbPrev');
  const lbNext = document.getElementById('rsLbNext');

  function setStagePhoto(idx) {
    activePhotoIdx = ((idx % gallery.length) + gallery.length) % gallery.length;
    const photo = gallery[activePhotoIdx];
    if (stageImg) {
      stageImg.src = photo.src;
      stageImg.alt = photo.caption || room.name;
      if (photo.mediaKey) {
        stageImg.setAttribute('data-media-key', photo.mediaKey);
      } else {
        stageImg.removeAttribute('data-media-key');
      }
      if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
        window.CASIC_MEDIA_STORE.hydrateImages(stageImg.parentElement || document);
      }
    }
    if (stageCaption) {
      stageCaption.textContent = (activePhotoIdx + 1) + ' / ' + gallery.length + ' — ' + (photo.caption || room.name);
    }
    if (thumbsHost) {
      thumbsHost.querySelectorAll('.rs-thumb-btn').forEach(function (btn, i) {
        btn.classList.toggle('is-active', i === activePhotoIdx);
        btn.setAttribute('aria-pressed', String(i === activePhotoIdx));
      });
    }
    if (lightbox && lightbox.classList.contains('is-open')) {
      syncLightboxImage();
    }
  }

  function syncLightboxImage() {
    const photo = gallery[activePhotoIdx];
    if (lbImg) {
      lbImg.src = photo.src;
      lbImg.alt = photo.caption || room.name;
    }
    if (lbCap) {
      lbCap.textContent = (activePhotoIdx + 1) + ' / ' + gallery.length + ' — ' + (photo.caption || room.name);
    }
  }

  function openLightbox() {
    if (!lightbox) return;
    syncLightboxImage();
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (zoomBtn) zoomBtn.focus();
  }

  if (thumbsHost) {
    thumbsHost.innerHTML = gallery.map(function (photo, i) {
      const mAttr = photo.mediaKey ? (' data-media-key="' + sb.escapeHtml(photo.mediaKey) + '"') : '';
      return (
        '<button type="button" class="rs-thumb-btn' + (i === 0 ? ' is-active' : '') + '" data-thumb-idx="' + i + '" aria-pressed="' + String(i === 0) + '" aria-label="Xem ảnh ' + (i + 1) + ': ' + sb.escapeHtml(photo.caption) + '">' +
        '  <img src="' + sb.escapeHtml(photo.src) + '"' + mAttr + ' alt="' + sb.escapeHtml(photo.caption) + '" loading="eager">' +
        '</button>'
      );
    }).join('');
    if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      window.CASIC_MEDIA_STORE.hydrateImages(thumbsHost);
    }

    thumbsHost.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-thumb-idx]');
      if (!btn) return;
      setStagePhoto(Number(btn.getAttribute('data-thumb-idx')));
    });
  }

  setStagePhoto(0);
  syncLightboxImage();

  if (stageEl) {
    stageEl.addEventListener('click', function () { openLightbox(); });
    stageEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox();
      }
    });
  }
  if (zoomBtn) {
    zoomBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openLightbox();
    });
  }
  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', function () { setStagePhoto(activePhotoIdx - 1); });
  if (lbNext) lbNext.addEventListener('click', function () { setStagePhoto(activePhotoIdx + 1); });

  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') setStagePhoto(activePhotoIdx - 1);
    if (e.key === 'ArrowRight') setStagePhoto(activePhotoIdx + 1);
  });

  /* 3. Render Related Spaces (Up to 2 Spaces) */
  const relatedHost = document.getElementById('rsRelatedGrid');
  if (relatedHost) {
    const sameFac = cat.ROOMS.filter(function (r) { return r.id !== room.id && r.facilityId === room.facilityId; });
    const otherFac = cat.ROOMS.filter(function (r) { return r.id !== room.id && r.facilityId !== room.facilityId; });
    const related = sameFac.concat(otherFac).slice(0, 2);

    relatedHost.innerHTML = related.map(function (item) {
      const rFac = cat.getFacilityById(item.facilityId);
      const dHref = 'chi-tiet-phong.html?room=' + encodeURIComponent(item.id);
      const bHref = 'dat-lich.html?service=room&hub=' + encodeURIComponent(item.facilityId) + '&room=' + encodeURIComponent(item.id);
      return (
        '<article class="rs-room-card">' +
        '  <a class="rs-room-card__media" href="' + dHref + '">' +
        '    <img src="' + sb.escapeHtml(item.coverImage) + '" alt="' + sb.escapeHtml(item.name) + '" width="640" height="400" loading="lazy">' +
        '    <div class="rs-room-card__top-badges">' +
        '      <span class="rs-room-cat-badge">' + sb.escapeHtml(item.category) + '</span>' +
        '      <span class="rs-room-demo-badge">Dữ liệu minh họa</span>' +
        '    </div>' +
        '  </a>' +
        '  <div class="rs-room-card__body">' +
        '    <div class="rs-room-card__meta-top">' +
        '      <span class="rs-room-hub-tag">' + sb.escapeHtml(rFac ? rFac.name : 'CASIC') + '</span>' +
        '      <span class="rs-room-cap-pill">' + sb.escapeHtml(item.capacityLabel) + '</span>' +
        '    </div>' +
        '    <h3 class="rs-room-card__title"><a href="' + dHref + '">' + sb.escapeHtml(item.name) + '</a></h3>' +
        '    <p class="rs-room-card__desc">' + sb.escapeHtml(item.shortDesc) + '</p>' +
        '    <div class="rs-room-card__foot">' +
        '      <a class="rs-btn rs-btn--outline rs-btn--sm" href="' + dHref + '">Xem chi tiết</a>' +
        '      <a class="rs-btn rs-btn--gold rs-btn--sm" href="' + bHref + '">Đặt ngay</a>' +
        '    </div>' +
        '  </div>' +
        '</article>'
      );
    }).join('');
  }
})();
