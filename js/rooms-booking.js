/* ============================================================================
   CASIC SPACE DISCOVERY CATALOG CONTROLLER (js/rooms-booking.js)
   - Powers dat-phong.html (pure space discovery & 4-criteria filtering)
   - Clicking "Đặt ngay" saves selected facility/room and opens dedicated
     form page: dang-ky-dat-phong.html?hub=<facId>&room=<roomId>
   ============================================================================ */

(function () {
  'use strict';

  const cat = window.CASIC_ROOMS_CATALOG;
  const sb = window.CASIC_SMART_BOOKING;
  const pageRoot = document.querySelector('[data-rs-page="catalog"]');
  if (!pageRoot || !cat || !sb) return;

  const state = {
    filterFacility: 'all',
    filterCategory: 'all',
    filterCapacity: 'all',
    filterPurpose: 'all',
    selectedRoomId: ''
  };

  /* DOM References */
  const hubsGrid = document.getElementById('rsHubsGrid');
  const catalogFacilityTitle = document.getElementById('rsCatalogFacilityTitle');
  const filterFacilityEl = document.getElementById('rsFilterFacility');
  const filterCategoryEl = document.getElementById('rsFilterCategory');
  const filterCapacityEl = document.getElementById('rsFilterCapacity');
  const filterPurposeEl = document.getElementById('rsFilterPurpose');
  const categoryPillsEl = document.getElementById('rsCategoryPills');
  const resultCountEl = document.getElementById('rsResultCount');
  const resetFiltersBtn = document.getElementById('rsResetFiltersBtn');
  const roomsGrid = document.getElementById('rsRoomsGrid');

  function smoothScrollTo(selector) {
    const target = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (!target) return;
    const header = document.getElementById('siteHeader');
    const offset = (header ? header.offsetHeight : 82) + 16;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  function populateFilters() {
    if (filterFacilityEl) {
      filterFacilityEl.innerHTML =
        '<option value="all">Tất cả 05 cơ sở CASIC</option>' +
        cat.FACILITIES.map(function (f) {
          return '<option value="' + sb.escapeHtml(f.id) + '">' + sb.escapeHtml(f.code + '. ' + f.name + ' (' + f.area + ')') + '</option>';
        }).join('');
    }
    if (filterCategoryEl) {
      filterCategoryEl.innerHTML =
        '<option value="all">Tất cả loại không gian</option>' +
        cat.SPACE_CATEGORIES.map(function (c) {
          return '<option value="' + sb.escapeHtml(c) + '">' + sb.escapeHtml(c) + '</option>';
        }).join('');
    }
    if (filterCapacityEl) {
      filterCapacityEl.innerHTML = cat.CAPACITY_RANGES.map(function (r) {
        return '<option value="' + sb.escapeHtml(r.id) + '">' + sb.escapeHtml(r.label) + '</option>';
      }).join('');
    }
    if (filterPurposeEl) {
      filterPurposeEl.innerHTML = cat.PURPOSE_OPTIONS.map(function (p) {
        return '<option value="' + sb.escapeHtml(p.id) + '">' + sb.escapeHtml(p.label) + '</option>';
      }).join('');
    }
  }

  function renderCategoryPills() {
    if (!categoryPillsEl) return;
    const allCats = [{ id: 'all', label: 'Tất cả không gian' }].concat(
      cat.SPACE_CATEGORIES.map(function (c) { return { id: c, label: c }; })
    );
    categoryPillsEl.innerHTML = allCats.map(function (item) {
      const active = state.filterCategory === item.id;
      return (
        '<button type="button" class="rs-cat-pill' + (active ? ' is-active' : '') + '" data-cat-pill="' +
        sb.escapeHtml(item.id) + '" aria-pressed="' + String(active) + '">' +
        sb.escapeHtml(item.label) +
        '</button>'
      );
    }).join('');
  }

  function renderFacilities() {
    if (!hubsGrid) return;
    const cardsHtml = cat.FACILITIES.map(function (fac) {
      const count = cat.getRoomsByFacility(fac.id).length;
      const selected = state.filterFacility === fac.id;
      return (
        '<article class="rs-hub-card' + (selected ? ' is-selected' : '') + '">' +
        '  <div class="rs-hub-card__media">' +
        '    <img src="' + sb.escapeHtml(fac.image) + '" alt="' + sb.escapeHtml(fac.alt) + '" width="480" height="300" loading="eager">' +
        '    <span class="rs-hub-card__num">Cơ sở ' + sb.escapeHtml(fac.code) + '</span>' +
        '    <span class="rs-hub-card__count">' + count + ' không gian</span>' +
        '  </div>' +
        '  <div class="rs-hub-card__body">' +
        '    <h3 class="rs-hub-card__title">' + sb.escapeHtml(fac.name) + '</h3>' +
        '    <p class="rs-hub-card__addr">' +
        '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>' +
        '      <span>' + sb.escapeHtml(fac.address) + '</span>' +
        '    </p>' +
        '    <p class="rs-hub-card__desc">' + sb.escapeHtml(fac.shortDesc) + '</p>' +
        '    <div class="rs-hub-card__foot">' +
        '      <button type="button" class="rs-hub-card__btn" data-select-facility="' + sb.escapeHtml(fac.id) + '">' +
        '        <span>' + (selected ? '✓ Đang xem cơ sở này' : 'Khám phá không gian') + '</span>' +
        '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>' +
        '      </button>' +
        '    </div>' +
        '  </div>' +
        '</article>'
      );
    }).join('');

    const allActive = state.filterFacility === 'all';
    const allCardHtml =
      '<article class="rs-hub-card rs-hub-card--all' + (allActive ? ' is-selected' : '') + '">' +
      '  <div>' +
      '    <span class="rs-hub-all__kicker">TOÀN HỆ THỐNG CASIC</span>' +
      '    <h3 class="rs-hub-all__title">Xem toàn bộ ' + cat.ROOMS.length + ' không gian tại 05 cơ sở</h3>' +
      '    <p class="rs-hub-all__desc">So sánh trực tiếp sức chứa, công năng và tiện nghi giữa các cơ sở CASIC trước khi chọn đặt phòng.</p>' +
      '  </div>' +
      '  <div class="rs-hub-all__actions">' +
      '    <button type="button" class="rs-btn rs-btn--gold rs-btn--sm" data-select-facility="all">' +
      '      <span>' + (allActive ? '✓ Đang hiển thị tất cả 05 cơ sở' : 'Xem toàn bộ không gian') + '</span>' +
      '    </button>' +
      '    <a class="rs-hub-all__link" href="dat-lich-tu-van.html">Cần chuyên viên tư vấn chọn phòng? →</a>' +
      '  </div>' +
      '</article>';

    hubsGrid.innerHTML = cardsHtml + allCardHtml;
  }

  function renderRooms() {
    if (!roomsGrid) return;
    const list = cat.filterRooms({
      facilityId: state.filterFacility,
      category: state.filterCategory,
      capacity: state.filterCapacity,
      purpose: state.filterPurpose
    });

    if (catalogFacilityTitle) {
      const activeFac = state.filterFacility !== 'all' ? cat.getFacilityById(state.filterFacility) : null;
      catalogFacilityTitle.textContent = activeFac ? 'tại ' + activeFac.name : 'tại toàn hệ thống CASIC';
    }

    if (resultCountEl) {
      resultCountEl.innerHTML =
        'Đang hiển thị <strong>' + list.length + '</strong> / ' + cat.ROOMS.length + ' không gian được cấu hình (dữ liệu minh họa)';
    }

    if (!list.length) {
      roomsGrid.innerHTML =
        '<div class="rs-empty-state">' +
        '  <h3>Chưa có không gian phù hợp với bộ lọc hiện tại</h3>' +
        '  <p>Mỗi cơ sở CASIC chỉ hiển thị các loại phòng phù hợp đặc thù vận hành. Bạn có thể mở rộng sang tất cả 05 cơ sở hoặc đặt lại bộ lọc để xem thêm lựa chọn.</p>' +
        '  <button type="button" class="rs-btn rs-btn--gold rs-btn--sm" id="rsEmptyResetBtn">Xem tất cả không gian CASIC</button>' +
        '</div>';
      const emptyBtn = document.getElementById('rsEmptyResetBtn');
      if (emptyBtn) emptyBtn.addEventListener('click', resetAllFilters);
      return;
    }

    roomsGrid.innerHTML = list.map(function (room) {
      const fac = cat.getFacilityById(room.facilityId);
      const selected = state.selectedRoomId === room.id;
      const photoCount = Array.isArray(room.gallery) ? room.gallery.length : 1;
      const detailHref = 'chi-tiet-phong.html?room=' + encodeURIComponent(room.id);
      const registerHref =
        'dang-ky-dat-phong.html?hub=' + encodeURIComponent(room.facilityId) +
        '&room=' + encodeURIComponent(room.id);

      return (
        '<article class="rs-room-card' + (selected ? ' is-selected' : '') + '" data-room-card="' + sb.escapeHtml(room.id) + '">' +
        '  <a class="rs-room-card__media" href="' + detailHref + '" aria-label="Xem chi tiết ' + sb.escapeHtml(room.name) + '">' +
        '    <img src="' + sb.escapeHtml(room.coverImage) + '" alt="' + sb.escapeHtml(room.name + ' — ' + (fac ? fac.name : 'CASIC')) + '" width="640" height="400" loading="eager">' +
        '    <div class="rs-room-card__top-badges">' +
        '      <span class="rs-room-cat-badge">' + sb.escapeHtml(room.category) + '</span>' +
        (room.isDemoData ? '<span class="rs-room-demo-badge">Dữ liệu minh họa</span>' : '') +
        '    </div>' +
        (selected ? '<span class="rs-room-selected-flag">✓ Phòng đã chọn gần nhất</span>' : '') +
        '    <span class="rs-room-photo-pill">' +
        '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>' +
        '      <span>' + photoCount + ' ảnh</span>' +
        '    </span>' +
        '  </a>' +
        '  <div class="rs-room-card__body">' +
        '    <div class="rs-room-card__meta-top">' +
        '      <span class="rs-room-hub-tag">' +
        '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>' +
        '        <span>' + sb.escapeHtml(fac ? fac.name : 'CASIC') + '</span>' +
        '      </span>' +
        '      <span class="rs-room-cap-pill">' +
        '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>' +
        '        <span>' + sb.escapeHtml(room.capacityLabel) + '</span>' +
        '      </span>' +
        '    </div>' +
        '    <h3 class="rs-room-card__title"><a href="' + detailHref + '">' + sb.escapeHtml(room.name) + '</a></h3>' +
        '    <p class="rs-room-card__desc">' + sb.escapeHtml(room.shortDesc) + '</p>' +
        '    <ul class="rs-room-amenities">' +
        (room.featuredAmenities || []).map(function (am) {
          return '<li>' + sb.escapeHtml(am) + '</li>';
        }).join('') +
        '    </ul>' +
        '    <div class="rs-room-card__foot">' +
        '      <a class="rs-btn rs-btn--outline rs-btn--sm" href="' + detailHref + '">' +
        '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>' +
        '        <span>Xem chi tiết</span>' +
        '      </a>' +
        '      <a class="rs-btn rs-btn--gold rs-btn--sm" href="' + registerHref + '" data-book-room="' + sb.escapeHtml(room.id) + '">' +
        '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' +
        '        <span>Đặt ngay</span>' +
        '      </a>' +
        '    </div>' +
        '  </div>' +
        '</article>'
      );
    }).join('');
  }

  function syncFiltersAndRender() {
    if (filterFacilityEl) filterFacilityEl.value = state.filterFacility;
    if (filterCategoryEl) filterCategoryEl.value = state.filterCategory;
    if (filterCapacityEl) filterCapacityEl.value = state.filterCapacity;
    if (filterPurposeEl) filterPurposeEl.value = state.filterPurpose;
    renderFacilities();
    renderCategoryPills();
    renderRooms();
  }

  function resetAllFilters() {
    state.filterFacility = 'all';
    state.filterCategory = 'all';
    state.filterCapacity = 'all';
    state.filterPurpose = 'all';
    syncFiltersAndRender();
  }

  /* Event Bindings */
  if (hubsGrid) {
    hubsGrid.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-select-facility]');
      if (!btn) return;
      state.filterFacility = btn.getAttribute('data-select-facility') || 'all';
      syncFiltersAndRender();
      smoothScrollTo('#section-catalog');
    });
  }

  if (filterFacilityEl) {
    filterFacilityEl.addEventListener('change', function () {
      state.filterFacility = filterFacilityEl.value;
      syncFiltersAndRender();
    });
  }
  if (filterCategoryEl) {
    filterCategoryEl.addEventListener('change', function () {
      state.filterCategory = filterCategoryEl.value;
      syncFiltersAndRender();
    });
  }
  if (filterCapacityEl) {
    filterCapacityEl.addEventListener('change', function () {
      state.filterCapacity = filterCapacityEl.value;
      syncFiltersAndRender();
    });
  }
  if (filterPurposeEl) {
    filterPurposeEl.addEventListener('change', function () {
      state.filterPurpose = filterPurposeEl.value;
      syncFiltersAndRender();
    });
  }

  if (categoryPillsEl) {
    categoryPillsEl.addEventListener('click', function (e) {
      const pill = e.target.closest('[data-cat-pill]');
      if (!pill) return;
      state.filterCategory = pill.getAttribute('data-cat-pill') || 'all';
      syncFiltersAndRender();
    });
  }

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', resetAllFilters);
  }

  if (roomsGrid) {
    roomsGrid.addEventListener('click', function (e) {
      const bookLink = e.target.closest('[data-book-room]');
      if (!bookLink) return;
      const room = cat.getRoomById(bookLink.getAttribute('data-book-room'));
      if (room) {
        cat.saveSelection(room.facilityId, room.id);
      }
    });
  }

  document.querySelectorAll('.rs-page a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      if (document.querySelector(href)) {
        e.preventDefault();
        smoothScrollTo(href);
      }
    });
  });

  /* Boot & Honor URL Query Params (?hub=..., ?room=...) */
  populateFilters();
  const params = new URLSearchParams(window.location.search || '');
  const hubParam = params.get('hub');
  const roomParam = params.get('room');
  const savedSel = cat.loadSelection();

  if (hubParam) {
    const fac = cat.getFacilityById(hubParam);
    if (fac) state.filterFacility = fac.id;
  }
  if (roomParam && cat.getRoomById(roomParam)) {
    state.selectedRoomId = roomParam;
  } else if (savedSel && savedSel.roomId && cat.getRoomById(savedSel.roomId)) {
    state.selectedRoomId = savedSel.roomId;
  }

  syncFiltersAndRender();
})();
