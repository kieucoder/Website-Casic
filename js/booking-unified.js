/* ============================================================================
   CASIC.VN — UNIFIED 3-STEP BOOKING WIZARD CONTROLLER (js/booking-unified.js)
   - Powers dat-lich.html (Single centralized page combining Room & Consultation)
   - Zero page reloads between Step 1 -> Step 2 -> Step 3; preserves all inputs
     when navigating backward or editing from Step 3.
   - Reuses shared datasets:
       * window.CASIC_ROOMS_CATALOG (js/rooms-data.js)
       * window.CASIC_SOLUTIONS     (js/solutions-data.js)
       * window.CASIC_STAFF_DATA    (js/staff-data.js)
   - Backend-ready architecture via window.CASIC_BOOKING_CONFIG with ZERO fake
     booking confirmation when Backend API is not yet connected.
   ============================================================================ */

(function () {
  'use strict';

  /* --------------------------------------------------------------------------
     1. BACKEND INTEGRATION CONFIG
     -------------------------------------------------------------------------- */
  var DEFAULT_CONFIG = {
    apiBaseUrl: '',
    endpoints: {
      facilities: '/api/facilities',
      rooms: '/api/rooms',
      availability: '/api/availability',
      advisors: '/api/advisors',
      submitRoom: '/api/bookings/room',
      submitConsult: '/api/bookings/consult'
    }
  };

  var userCfg = window.CASIC_BOOKING_CONFIG || {};
  var CONFIG = {
    apiBaseUrl: typeof userCfg.apiBaseUrl === 'string' ? userCfg.apiBaseUrl.replace(/\/+$/, '') : '',
    endpoints: Object.assign({}, DEFAULT_CONFIG.endpoints, userCfg.endpoints || {})
  };
  window.CASIC_BOOKING_CONFIG = CONFIG;

  /* --------------------------------------------------------------------------
     2. STATIC DEFINITIONS & SHARED DATA SOURCES
     -------------------------------------------------------------------------- */
  var ROOM_SLOTS = [
    { id: 'morning', label: '08:00 – 11:30', sub: 'Buổi sáng', start: '08:00', end: '11:30' },
    { id: 'afternoon', label: '13:30 – 17:00', sub: 'Buổi chiều', start: '13:30', end: '17:00' },
    { id: 'fullday', label: '08:00 – 17:00', sub: 'Cả ngày', start: '08:00', end: '17:00' },
    { id: 'custom', label: 'Tùy chọn giờ', sub: 'Tự chọn khung', start: '09:00', end: '11:00' }
  ];

  var CONSULT_SLOTS = [
    { id: '08:00-09:30', label: '08:00 – 09:30', sub: 'Buổi sáng' },
    { id: '09:30-11:00', label: '09:30 – 11:00', sub: 'Buổi sáng' },
    { id: '13:30-15:00', label: '13:30 – 15:00', sub: 'Buổi chiều' },
    { id: '15:00-16:30', label: '15:00 – 16:30', sub: 'Buổi chiều' }
  ];

  var TIME_OPTIONS = [
    '07:00', '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'
  ];

  var CONSULT_DOMAINS = [
    {
      id: 'khoi-nghiep',
      title: 'Khởi nghiệp & Thương mại hóa',
      desc: 'Ươm tạo ý tưởng, hoàn thiện mô hình kinh doanh, thương mại hóa sản phẩm KH&CN.',
      solutionIds: ['08'],
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/></svg>'
    },
    {
      id: 'tai-san-tri-tue',
      title: 'Tài sản trí tuệ & Thương hiệu',
      desc: 'Đăng ký nhãn hiệu, sáng chế, bản quyền, kiểu dáng và nhận diện thương hiệu.',
      solutionIds: ['01', '02'],
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>'
    },
    {
      id: 'chuyen-doi-so',
      title: 'Chuyển đổi số & Truyền thông số',
      desc: 'Số hóa tài liệu, phần mềm quản lý, website/UI-UX và truyền thông đa phương tiện.',
      solutionIds: ['03', '04'],
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/></svg>'
    },
    {
      id: 'ket-noi-dau-tu',
      title: 'Kết nối đầu tư & Cung cầu công nghệ',
      desc: 'Kết nối nhà đầu tư, đối tác chuyển giao công nghệ và truy xuất nguồn gốc.',
      solutionIds: ['07'],
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>'
    },
    {
      id: 'dao-tao-su-kien',
      title: 'Đào tạo & Tổ chức sự kiện',
      desc: 'Tập huấn nâng cao năng lực doanh nghiệp, hội thảo khoa học và diễn đàn ĐMST.',
      solutionIds: ['05', '06'],
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>'
    },
    {
      id: 'khong-gian',
      title: 'Tư vấn không gian làm việc CASIC',
      desc: 'Khảo sát và tư vấn lựa chọn không gian làm việc chung, phòng nhóm tại 05 cơ sở.',
      solutionIds: [],
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M10 6h4M10 10h4M10 14h4"/></svg>'
    }
  ];

  var KEY_ADVISOR_IDS = [2, 3, 4, 5, 7];

  var ICON_CHECK =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polyline points="20 6 9 17 4 12"/>' +
    '</svg>';

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var VN_PHONE_RE = /^(?:\+84|84|0)(?:3|5|7|8|9|2)[0-9]{7,9}$/;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizePhone(raw) {
    return String(raw || '').replace(/[\s.\-()]/g, '');
  }

  function getTodayIso() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function formatDateVi(iso) {
    if (!iso || iso.indexOf('-') === -1) return '';
    var p = iso.split('-');
    if (p.length !== 3) return iso;
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  function timeToMinutes(t) {
    var p = String(t || '').split(':');
    if (p.length !== 2) return -1;
    return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
  }

  /* --------------------------------------------------------------------------
     3. MAIN WIZARD CONTROLLER
     -------------------------------------------------------------------------- */
  function initUnifiedBooking() {
    if (typeof window.CASIC_IS_ROOM_RESCHEDULE_MODE === 'function' && window.CASIC_IS_ROOM_RESCHEDULE_MODE()) {
      return;
    }
    var root = document.querySelector('[data-bk-unified]');
    if (!root) return;

    var catalog = window.CASIC_ROOMS_CATALOG || { FACILITIES: [], ROOMS: [] };
    var facilities = [];
    var rooms = [];
    var solutions = [];

    function refreshLiveCatalogs() {
      facilities = (typeof catalog.getLiveFacilities === 'function')
        ? catalog.getLiveFacilities()
        : (Array.isArray(catalog.FACILITIES) ? catalog.FACILITIES : []);
      rooms = (typeof catalog.getLiveRooms === 'function')
        ? catalog.getLiveRooms()
        : (Array.isArray(catalog.ROOMS) ? catalog.ROOMS : []);
      solutions = (window.CASIC_SOLUTIONS && typeof window.CASIC_SOLUTIONS.getLiveList === 'function')
        ? window.CASIC_SOLUTIONS.getLiveList()
        : ((window.CASIC_SOLUTIONS && Array.isArray(window.CASIC_SOLUTIONS.list)) ? window.CASIC_SOLUTIONS.list : []);
    }

    refreshLiveCatalogs();
    var staffAll = (window.CASIC_STAFF_DATA && Array.isArray(window.CASIC_STAFF_DATA.ORDERED_ALL))
      ? window.CASIC_STAFF_DATA.ORDERED_ALL
      : [];

    var advisors = KEY_ADVISOR_IDS
      .map(function (id) { return staffAll.find(function (s) { return s.id === id; }); })
      .filter(Boolean);

    // Core DOM Elements
    var bkCanvas = document.getElementById('bkCanvas');
    var bkHeadQuestion = document.getElementById('bkHeadQuestion');
    var bkActiveServicePill = document.getElementById('bkActiveServicePill');
    var bkActiveServiceName = document.getElementById('bkActiveServiceName');
    var bkStep1 = document.getElementById('bkStep1');
    var bkWorkspace = document.getElementById('bkWorkspace');
    var bkStep2 = document.getElementById('bkStep2');
    var bkStep3 = document.getElementById('bkStep3');
    var bkCardRoom = document.getElementById('bkCardRoom');
    var bkCardConsult = document.getElementById('bkCardConsult');

    var bkStep2Eyebrow = document.getElementById('bkStep2Eyebrow');
    var bkStep2Title = document.getElementById('bkStep2Title');
    var bkStep2Desc = document.getElementById('bkStep2Desc');
    var bkBranchRoom = document.getElementById('bkBranchRoom');
    var bkBranchConsult = document.getElementById('bkBranchConsult');

    // Room branch DOM
    var bkHubGrid = document.getElementById('bkHubGrid');
    var bkRoomFilterBar = document.getElementById('bkRoomFilterBar');
    var bkRoomGrid = document.getElementById('bkRoomGrid');
    var bkRoomCountMeta = document.getElementById('bkRoomCountMeta');
    var bkRoomDate = document.getElementById('bkRoomDate');
    var bkRoomAttendees = document.getElementById('bkRoomAttendees');
    var bkRoomSlotGrid = document.getElementById('bkRoomSlotGrid');
    var bkRoomCustomTimeRow = document.getElementById('bkRoomCustomTimeRow');
    var bkRoomStartTime = document.getElementById('bkRoomStartTime');
    var bkRoomEndTime = document.getElementById('bkRoomEndTime');
    var bkEventTitle = document.getElementById('bkEventTitle');
    var bkEventDesc = document.getElementById('bkEventDesc');

    // Consult branch DOM
    var bkDomainGrid = document.getElementById('bkDomainGrid');
    var bkSolutionDetailSelect = document.getElementById('bkSolutionDetailSelect');
    var bkConsultModeGrid = document.getElementById('bkConsultModeGrid');
    var bkConsultHubWrap = document.getElementById('bkConsultHubWrap');
    var bkConsultHubSelect = document.getElementById('bkConsultHubSelect');
    var bkAdvisorGrid = document.getElementById('bkAdvisorGrid');
    var bkConsultDate = document.getElementById('bkConsultDate');
    var bkConsultSlotGrid = document.getElementById('bkConsultSlotGrid');
    var bkConsultNote = document.getElementById('bkConsultNote');

    // Step 3 DOM
    var bkReviewDl = document.getElementById('bkReviewDl');
    var bkCustomerForm = document.getElementById('bkCustomerForm');
    var bkFullName = document.getElementById('bkFullName');
    var bkPhone = document.getElementById('bkPhone');
    var bkEmail = document.getElementById('bkEmail');
    var bkOrg = document.getElementById('bkOrg');
    var bkExtraNote = document.getElementById('bkExtraNote');
    var bkConfirmCheck = document.getElementById('bkConfirmCheck');
    var bkSubmitFeedback = document.getElementById('bkSubmitFeedback');
    var btnSubmitBooking = document.getElementById('btnSubmitBooking');

    // Summary Sidebar DOM
    var bkSummaryServiceTitle = document.getElementById('bkSummaryServiceTitle');
    var bkSummaryList = document.getElementById('bkSummaryList');

    // Wizard State (Single Source of Truth — preserved across all back/next transitions)
    var todayIso = getTodayIso();
    var state = {
      step: 1,
      service: '', // 'room' | 'consult'
      room: {
        facilityId: facilities[0] ? facilities[0].id : '',
        categoryFilter: 'all',
        roomId: '',
        date: '',
        attendees: '',
        slotId: 'morning',
        startTime: '08:00',
        endTime: '11:30',
        eventTitle: '',
        eventDesc: ''
      },
      consult: {
        domainId: CONSULT_DOMAINS[0].id,
        solutionId: '',
        mode: 'onsite',
        facilityId: facilities[0] ? facilities[0].id : '',
        advisorId: 'auto',
        date: '',
        slotId: CONSULT_SLOTS[0].id,
        note: ''
      },
      customer: {
        fullName: '',
        phone: '',
        email: '',
        org: '',
        extraNote: '',
        confirmed: false
      }
    };

    // Set min dates to today
    if (bkRoomDate) bkRoomDate.setAttribute('min', todayIso);
    if (bkConsultDate) bkConsultDate.setAttribute('min', todayIso);

    /* ------------------------------------------------------------------------
       DATA LOOKUP HELPERS
       ------------------------------------------------------------------------ */
    function getFacilityById(id) {
      return facilities.find(function (f) { return f.id === id; }) || null;
    }

    function resolveFacilityParam(raw) {
      if (!raw) return null;
      var val = String(raw).trim().toLowerCase();
      if (/^[1-5]$/.test(val)) {
        var num = parseInt(val, 10);
        return facilities.find(function (f) { return f.hubNumber === num; }) || null;
      }
      return facilities.find(function (f) {
        return f.id.toLowerCase() === val || String(f.code) === val;
      }) || null;
    }

    function getRoomsForFacility(facilityId) {
      return rooms.filter(function (r) { return r.facilityId === facilityId; });
    }

    function getRoomById(roomId) {
      return rooms.find(function (r) { return r.id === roomId; }) || null;
    }

    function getDomainById(domainId) {
      return CONSULT_DOMAINS.find(function (d) { return d.id === domainId; }) || null;
    }

    function getSolutionById(solId) {
      if (!solId) return null;
      var norm = /^\d+$/.test(String(solId)) ? String(solId).padStart(2, '0') : String(solId).toLowerCase();
      return solutions.find(function (s) { return s.id === norm || s.slug === norm; }) || null;
    }

    function getAdvisorById(id) {
      if (!id || id === 'auto') return null;
      return advisors.find(function (a) { return String(a.id) === String(id); }) || null;
    }

    function getRoomTimeDisplay() {
      var slot = ROOM_SLOTS.find(function (s) { return s.id === state.room.slotId; });
      if (!slot) return '';
      if (slot.id === 'custom') {
        return state.room.startTime + ' – ' + state.room.endTime + ' (Tùy chọn)';
      }
      return slot.label + ' (' + slot.sub + ')';
    }

    function getConsultSlotDisplay() {
      var slot = CONSULT_SLOTS.find(function (s) { return s.id === state.consult.slotId; });
      return slot ? slot.label + ' (' + slot.sub + ')' : '';
    }

    function setError(errId, inputEl, msg) {
      var el = document.getElementById(errId);
      if (el) el.textContent = msg || '';
      if (inputEl) {
        if (msg) {
          inputEl.classList.add('is-invalid');
          inputEl.setAttribute('aria-invalid', 'true');
        } else {
          inputEl.classList.remove('is-invalid');
          inputEl.removeAttribute('aria-invalid');
        }
      }
      return !msg;
    }

    /* ------------------------------------------------------------------------
       RENDERING: ROOM BRANCH CONTROLS
       ------------------------------------------------------------------------ */
    function renderHubGrid() {
      if (!bkHubGrid) return;
      bkHubGrid.innerHTML = facilities.map(function (fac) {
        var selected = state.room.facilityId === fac.id;
        return (
          '<button type="button" class="bk-hub-card' + (selected ? ' is-selected' : '') + '"' +
          ' data-hub-id="' + escapeHtml(fac.id) + '" role="radio" aria-checked="' + String(selected) + '">' +
            '<span class="bk-hub-card__thumb">' +
              '<img src="' + escapeHtml(fac.image) + '" alt="' + escapeHtml(fac.name) + '" loading="lazy">' +
            '</span>' +
            '<span class="bk-hub-card__info">' +
              '<strong class="bk-hub-card__name">' + escapeHtml(fac.code + '. ' + fac.name) + '</strong>' +
              '<span class="bk-hub-card__addr">' + escapeHtml(fac.address) + '</span>' +
            '</span>' +
          '</button>'
        );
      }).join('');
    }

    function renderRoomFiltersAndList() {
      var facRooms = getRoomsForFacility(state.room.facilityId);
      var categories = [];
      facRooms.forEach(function (r) {
        if (categories.indexOf(r.category) === -1) categories.push(r.category);
      });

      if (state.room.categoryFilter !== 'all' && categories.indexOf(state.room.categoryFilter) === -1) {
        state.room.categoryFilter = 'all';
      }

      if (bkRoomFilterBar) {
        var filterHtml =
          '<button type="button" class="bk-chip-btn' + (state.room.categoryFilter === 'all' ? ' is-active' : '') + '" data-room-cat="all">Tất cả (' + facRooms.length + ')</button>';
        categories.forEach(function (cat) {
          var cnt = facRooms.filter(function (r) { return r.category === cat; }).length;
          filterHtml +=
            '<button type="button" class="bk-chip-btn' + (state.room.categoryFilter === cat ? ' is-active' : '') + '" data-room-cat="' + escapeHtml(cat) + '">' +
              escapeHtml(cat) + ' (' + cnt + ')' +
            '</button>';
        });
        bkRoomFilterBar.innerHTML = filterHtml;
      }

      var visibleRooms = state.room.categoryFilter === 'all'
        ? facRooms
        : facRooms.filter(function (r) { return r.category === state.room.categoryFilter; });

      // Ensure a valid active room is selected for this facility
      var currentStillInFac = facRooms.some(function (r) { return r.id === state.room.roomId; });
      if (!currentStillInFac) {
        if (facRooms.length) {
          state.room.roomId = facRooms[0].id;
          if (!state.room.attendees && facRooms[0].defaultAttendees) {
            state.room.attendees = String(facRooms[0].defaultAttendees);
            if (bkRoomAttendees) bkRoomAttendees.value = state.room.attendees;
          }
        } else {
          state.room.roomId = '';
        }
      }

      var fac = getFacilityById(state.room.facilityId);
      if (bkRoomCountMeta) {
        bkRoomCountMeta.textContent = visibleRooms.length + ' không gian khả dụng tại ' + (fac ? fac.name : 'CASIC');
      }

      if (bkRoomGrid) {
        if (!visibleRooms.length) {
          bkRoomGrid.innerHTML =
            '<div style="grid-column:1/-1;padding:18px;border:1px dashed #cbd5e1;border-radius:14px;text-align:center;color:#475569;background:#f8fafc;">' +
              'Hiện tại cơ sở này không có không gian nào đang mở đặt lịch. Vui lòng chọn cơ sở CASIC khác.' +
            '</div>';
        } else {
          bkRoomGrid.innerHTML = visibleRooms.map(function (room) {
            var selected = state.room.roomId === room.id;
            var amenitiesHtml = (room.featuredAmenities || []).slice(0, 3).map(function (a) {
              return '<span>' + escapeHtml(a) + '</span>';
            }).join('');
            var mediaAttr = room.imageMediaKey ? (' data-media-key="' + escapeHtml(room.imageMediaKey) + '"') : '';

            return (
              '<article class="bk-room-card' + (selected ? ' is-selected' : '') + '" data-room-id="' + escapeHtml(room.id) + '" role="radio" aria-checked="' + String(selected) + '" tabindex="0">' +
                '<div class="bk-room-card__media">' +
                  '<img src="' + escapeHtml(room.coverImage) + '"' + mediaAttr + ' alt="' + escapeHtml(room.name) + '" loading="lazy">' +
                  '<span class="bk-room-card__cat">' + escapeHtml(room.category) + '</span>' +
                  '<span class="bk-room-card__check" aria-hidden="true">' + ICON_CHECK + '</span>' +
                '</div>' +
                '<div class="bk-room-card__body">' +
                  '<h4 class="bk-room-card__name">' + escapeHtml(room.name) + '</h4>' +
                  '<div class="bk-room-card__cap">Sức chứa: ' + escapeHtml(room.capacityLabel) + '</div>' +
                  (room.priceInfo ? '<div class="bk-room-card__cap" style="color:#b45309;font-size:0.78rem;margin-top:-2px;">' + escapeHtml(room.priceInfo) + '</div>' : '') +
                  '<div class="bk-room-card__tags">' + amenitiesHtml + '</div>' +
                  '<div class="bk-room-card__foot">' +
                    '<span class="bk-room-card__pick">' + (selected ? '✓ Đã chọn không gian' : 'Nhấn để chọn') + '</span>' +
                    '<a class="bk-room-card__detail-link" href="chi-tiet-phong.html?room=' + encodeURIComponent(room.id) + '" data-stop-card-select>Xem chi tiết →</a>' +
                  '</div>' +
                '</div>' +
              '</article>'
            );
          }).join('');
          if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
            window.CASIC_MEDIA_STORE.hydrateImages(bkRoomGrid);
          }
        }
      }
    }

    function renderRoomTimeControls() {
      if (bkRoomSlotGrid) {
        bkRoomSlotGrid.innerHTML = ROOM_SLOTS.map(function (slot) {
          var selected = state.room.slotId === slot.id;
          return (
            '<button type="button" class="bk-slot-btn' + (selected ? ' is-selected' : '') + '" data-room-slot="' + slot.id + '" role="radio" aria-checked="' + String(selected) + '">' +
              '<strong>' + escapeHtml(slot.label) + '</strong>' +
              '<span>' + escapeHtml(slot.sub) + '</span>' +
            '</button>'
          );
        }).join('');
      }

      if (bkRoomStartTime && !bkRoomStartTime.options.length) {
        bkRoomStartTime.innerHTML = TIME_OPTIONS.slice(0, -1).map(function (t) {
          return '<option value="' + t + '">' + t + '</option>';
        }).join('');
      }
      if (bkRoomEndTime && !bkRoomEndTime.options.length) {
        bkRoomEndTime.innerHTML = TIME_OPTIONS.slice(1).map(function (t) {
          return '<option value="' + t + '">' + t + '</option>';
        }).join('');
      }

      if (bkRoomStartTime) bkRoomStartTime.value = state.room.startTime;
      if (bkRoomEndTime) bkRoomEndTime.value = state.room.endTime;
      if (bkRoomCustomTimeRow) bkRoomCustomTimeRow.hidden = state.room.slotId !== 'custom';
    }

    /* ------------------------------------------------------------------------
       RENDERING: CONSULTATION BRANCH CONTROLS
       ------------------------------------------------------------------------ */
    function renderConsultDomains() {
      if (bkDomainGrid) {
        bkDomainGrid.innerHTML = CONSULT_DOMAINS.map(function (dom) {
          var selected = state.consult.domainId === dom.id;
          return (
            '<button type="button" class="bk-domain-card' + (selected ? ' is-selected' : '') + '" data-domain-id="' + dom.id + '" role="radio" aria-checked="' + String(selected) + '">' +
              '<span class="bk-domain-card__ico" aria-hidden="true">' + dom.icon + '</span>' +
              '<span>' +
                '<strong class="bk-domain-card__title">' + escapeHtml(dom.title) + '</strong>' +
                '<span class="bk-domain-card__desc">' + escapeHtml(dom.desc) + '</span>' +
              '</span>' +
            '</button>'
          );
        }).join('');
      }

      if (bkSolutionDetailSelect && bkSolutionDetailSelect.options.length <= 1) {
        solutions.forEach(function (sol) {
          var opt = document.createElement('option');
          opt.value = sol.id;
          opt.textContent = 'Giải pháp ' + sol.id + ': ' + sol.title;
          bkSolutionDetailSelect.appendChild(opt);
        });
      }
      if (bkSolutionDetailSelect) {
        bkSolutionDetailSelect.value = state.consult.solutionId || '';
      }
    }

    function renderConsultModeAndHub() {
      if (bkConsultModeGrid) {
        bkConsultModeGrid.querySelectorAll('[data-consult-mode]').forEach(function (btn) {
          var isSel = btn.getAttribute('data-consult-mode') === state.consult.mode;
          btn.classList.toggle('is-selected', isSel);
          btn.setAttribute('aria-pressed', String(isSel));
        });
      }

      if (bkConsultHubSelect && !bkConsultHubSelect.options.length) {
        facilities.forEach(function (fac) {
          var opt = document.createElement('option');
          opt.value = fac.id;
          opt.textContent = fac.name + ' — ' + fac.address;
          bkConsultHubSelect.appendChild(opt);
        });
      }
      if (bkConsultHubSelect) {
        bkConsultHubSelect.value = state.consult.facilityId || (facilities[0] ? facilities[0].id : '');
      }
      if (bkConsultHubWrap) {
        bkConsultHubWrap.hidden = state.consult.mode !== 'onsite';
      }
    }

    function renderAdvisors() {
      if (!bkAdvisorGrid) return;
      var autoSelected = state.consult.advisorId === 'auto';
      var html =
        '<button type="button" class="bk-advisor-card' + (autoSelected ? ' is-selected' : '') + '" data-advisor-id="auto" role="radio" aria-checked="' + String(autoSelected) + '">' +
          '<span class="bk-advisor-card__avatar" aria-hidden="true">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>' +
          '</span>' +
          '<span class="bk-advisor-card__body">' +
            '<strong class="bk-advisor-card__name">CASIC phân công chuyên viên phù hợp</strong>' +
            '<span class="bk-advisor-card__role">Khuyến nghị • Phản hồi lịch nhanh nhất</span>' +
          '</span>' +
        '</button>';

      advisors.forEach(function (person) {
        var selected = String(state.consult.advisorId) === String(person.id);
        html +=
          '<div class="bk-advisor-card' + (selected ? ' is-selected' : '') + '" data-advisor-id="' + person.id + '" role="radio" aria-checked="' + String(selected) + '" tabindex="0">' +
            '<span class="bk-advisor-card__avatar">' +
              '<img src="' + escapeHtml(person.img) + '" alt="' + escapeHtml(person.name) + '" loading="lazy">' +
            '</span>' +
            '<span class="bk-advisor-card__body">' +
              '<strong class="bk-advisor-card__name">' + escapeHtml(person.name) + '</strong>' +
              '<span class="bk-advisor-card__role">' + escapeHtml(person.role + ' • ' + person.tag) + '</span>' +
              '<a class="bk-advisor-card__profile" href="nhan-su.html?id=' + encodeURIComponent(person.id) + '" target="_blank" rel="noopener" data-stop-card-select>Xem hồ sơ ↗</a>' +
            '</span>' +
          '</div>';
      });

      bkAdvisorGrid.innerHTML = html;
    }

    function renderConsultSlots() {
      if (!bkConsultSlotGrid) return;
      bkConsultSlotGrid.innerHTML = CONSULT_SLOTS.map(function (slot) {
        var selected = state.consult.slotId === slot.id;
        return (
          '<button type="button" class="bk-slot-btn' + (selected ? ' is-selected' : '') + '" data-consult-slot="' + slot.id + '" role="radio" aria-checked="' + String(selected) + '">' +
            '<strong>' + escapeHtml(slot.label) + '</strong>' +
            '<span>' + escapeHtml(slot.sub) + '</span>' +
          '</button>'
        );
      }).join('');
    }

    /* ------------------------------------------------------------------------
       LIVE SUMMARY SIDEBAR & STEP 3 REVIEW TABLE
       ------------------------------------------------------------------------ */
    function buildSummaryRows() {
      var rows = [];
      if (state.service === 'room') {
        var fac = getFacilityById(state.room.facilityId);
        var room = getRoomById(state.room.roomId);
        rows.push({ label: 'Dịch vụ', value: 'Đặt phòng làm việc' });
        rows.push({ label: 'Cơ sở CASIC', value: fac ? (fac.name + ' (' + fac.address + ')') : '', placeholder: 'Chưa chọn cơ sở' });
        rows.push({ label: 'Phòng / Không gian', value: room ? (room.name + ' • ' + room.category) : '', placeholder: 'Chưa chọn phòng' });
        rows.push({ label: 'Ngày sử dụng', value: formatDateVi(state.room.date), placeholder: 'Chưa chọn ngày' });
        rows.push({ label: 'Khung giờ', value: getRoomTimeDisplay(), placeholder: 'Chưa chọn khung giờ' });
        rows.push({ label: 'Số người dự kiến', value: state.room.attendees ? (state.room.attendees + ' người') : '', placeholder: 'Chưa nhập' });
        rows.push({ label: 'Tiêu đề sự kiện', value: state.room.eventTitle, placeholder: 'Chưa nhập tiêu đề' });
      } else if (state.service === 'consult') {
        var dom = getDomainById(state.consult.domainId);
        var sol = getSolutionById(state.consult.solutionId);
        var cFac = getFacilityById(state.consult.facilityId);
        var adv = getAdvisorById(state.consult.advisorId);
        rows.push({ label: 'Dịch vụ', value: 'Đặt lịch tư vấn' });
        rows.push({ label: 'Lĩnh vực tư vấn', value: dom ? dom.title : '', placeholder: 'Chưa chọn lĩnh vực' });
        if (sol) {
          rows.push({ label: 'Nhóm giải pháp', value: 'Giải pháp ' + sol.id + ': ' + sol.title });
        }
        rows.push({
          label: 'Hình thức tư vấn',
          value: state.consult.mode === 'online'
            ? 'Trực tuyến (Google Meet / Zoom)'
            : ('Trực tiếp tại ' + (cFac ? cFac.name : 'cơ sở CASIC'))
        });
        if (adv) {
          rows.push({
            label: 'Chuyên viên',
            value: adv.name + ' (' + adv.role + ')'
          });
        }
        rows.push({ label: 'Ngày mong muốn', value: formatDateVi(state.consult.date), placeholder: 'Chưa chọn ngày' });
        rows.push({ label: 'Khung giờ', value: getConsultSlotDisplay(), placeholder: 'Chưa chọn giờ' });
      }
      return rows;
    }

    function updateSummaryAndReview() {
      var serviceName = state.service === 'consult' ? 'Đặt lịch tư vấn' : 'Đặt phòng làm việc';
      if (bkSummaryServiceTitle) bkSummaryServiceTitle.textContent = serviceName;
      if (bkActiveServiceName) bkActiveServiceName.textContent = serviceName;

      var rows = buildSummaryRows();
      if (bkSummaryList) {
        bkSummaryList.innerHTML = rows.map(function (r) {
          var isEmpty = !r.value;
          return (
            '<li>' +
              '<span>' + escapeHtml(r.label) + '</span>' +
              '<strong class="' + (isEmpty ? 'is-placeholder' : '') + '">' +
                escapeHtml(isEmpty ? (r.placeholder || '—') : r.value) +
              '</strong>' +
            '</li>'
          );
        }).join('');
      }

      if (bkReviewDl) {
        bkReviewDl.innerHTML = rows.map(function (r) {
          return (
            '<div>' +
              '<dt>' + escapeHtml(r.label) + '</dt>' +
              '<dd>' + escapeHtml(r.value || '—') + '</dd>' +
            '</div>'
          );
        }).join('');
      }
    }

    /* ------------------------------------------------------------------------
       WIZARD STEP NAVIGATION (IN-PAGE — ZERO RELOAD, PRESERVES ALL DATA)
       ------------------------------------------------------------------------ */
    function updateStepperUi() {
      var items = root.querySelectorAll('[data-step-indicator]');
      items.forEach(function (li) {
        var n = parseInt(li.getAttribute('data-step-indicator'), 10);
        var isActive = n === state.step;
        var isDone = n < state.step;
        li.classList.toggle('is-active', isActive);
        li.classList.toggle('is-done', isDone);

        var numEl = li.querySelector('[data-step-num]');
        if (numEl) {
          numEl.innerHTML = isDone ? ICON_CHECK : String(n);
        }

        var btn = li.querySelector('[data-step-nav]');
        if (btn) {
          if (isActive) btn.setAttribute('aria-current', 'step');
          else btn.removeAttribute('aria-current');
        }
      });
    }

    function syncUrlState() {
      if (!window.history || !window.history.replaceState) return;
      try {
        var url = new URL(window.location.href);
        if (state.service) {
          url.searchParams.set('service', state.service);
          if (state.service === 'room' && state.room.facilityId) {
            url.searchParams.set('hub', state.room.facilityId);
          } else {
            url.searchParams.delete('hub');
            url.searchParams.delete('room');
          }
          if (state.service === 'consult' && state.consult.solutionId) {
            url.searchParams.set('solution', state.consult.solutionId);
          } else {
            url.searchParams.delete('solution');
          }
        } else {
          url.searchParams.delete('service');
        }
        window.history.replaceState({ step: state.step, service: state.service }, '', url.pathname + url.search + url.hash);
      } catch (err) {
        // Gracefully ignore file:// origin restrictions
      }
    }

    function syncServiceCardsUi() {
      var cards = [
        { el: bkCardRoom, key: 'room' },
        { el: bkCardConsult, key: 'consult' }
      ];
      cards.forEach(function (c) {
        if (!c.el) return;
        var selected = state.service === c.key;
        c.el.classList.toggle('is-selected', selected);
        var badge = c.el.querySelector('.bk-service-card__selected-tag');
        if (badge) badge.hidden = !selected;
      });
    }

    function goToStep(nextStep, options) {
      var opts = options || {};
      if (nextStep > 1 && !state.service) nextStep = 1;
      state.step = nextStep;

      if (bkCanvas) bkCanvas.setAttribute('data-active-step', String(nextStep));
      if (bkHeadQuestion) bkHeadQuestion.hidden = nextStep !== 1;
      if (bkActiveServicePill) bkActiveServicePill.hidden = nextStep === 1 || !state.service;

      if (bkStep1) bkStep1.hidden = nextStep !== 1;
      if (bkWorkspace) bkWorkspace.hidden = nextStep === 1;
      if (bkStep2) bkStep2.hidden = nextStep !== 2;
      if (bkStep3) bkStep3.hidden = nextStep !== 3;

      if (nextStep >= 2) {
        var isRoom = state.service === 'room';
        if (bkBranchRoom) bkBranchRoom.hidden = !isRoom;
        if (bkBranchConsult) bkBranchConsult.hidden = isRoom;

        if (bkStep2Eyebrow) {
          bkStep2Eyebrow.textContent = isRoom
            ? 'BƯỚC 2 / 3 • ĐẶT PHÒNG LÀM VIỆC'
            : 'BƯỚC 2 / 3 • ĐẶT LỊCH TƯ VẤN';
        }
        if (bkStep2Title) {
          bkStep2Title.textContent = isRoom
            ? 'Chọn cơ sở, phòng làm việc và khung giờ'
            : 'Chọn lĩnh vực, hình thức và thời gian tư vấn';
        }
        if (bkStep2Desc) {
          bkStep2Desc.textContent = isRoom
            ? 'Chọn cơ sở, loại phòng phù hợp và thời gian sử dụng. Dữ liệu đã nhập sẽ được giữ nguyên khi quay lại.'
            : 'Chọn lĩnh vực quan tâm, hình thức làm việc và khung giờ mong muốn để đội ngũ CASIC chuẩn bị tốt nhất.';
        }

        if (isRoom) {
          renderHubGrid();
          renderRoomFiltersAndList();
          renderRoomTimeControls();
        } else {
          renderConsultDomains();
          renderConsultModeAndHub();
          renderAdvisors();
          renderConsultSlots();
        }
      }

      if (nextStep === 3 && bkSubmitFeedback) {
        bkSubmitFeedback.hidden = true;
        bkSubmitFeedback.innerHTML = '';
      }

      syncServiceCardsUi();
      updateStepperUi();
      updateSummaryAndReview();
      if (opts.syncUrl !== false) syncUrlState();

      if (opts.scroll !== false) {
        var topAnchor = document.getElementById('bkCanvas');
        if (topAnchor) {
          var rect = topAnchor.getBoundingClientRect();
          if (rect.top < 80 || rect.top > 300) {
            window.scrollTo({ top: Math.max(0, window.scrollY + rect.top - 105), behavior: 'smooth' });
          }
        }
      }
    }

    var authNoticeTimer = null;

    function isUserAuthenticated() {
      var authApi = window.CASIC_AUTH_SESSION;
      if (!authApi || typeof authApi.isLoggedIn !== 'function') return false;
      return Boolean(authApi.isLoggedIn());
    }

    function showLoginRequiredNotice(serviceKey) {
      var svc = serviceKey === 'consult' ? 'consult' : 'room';
      var returnTarget = 'dat-lich.html?service=' + encodeURIComponent(svc);
      if (svc === 'room' && state.room.facilityId) {
        returnTarget += '&hub=' + encodeURIComponent(state.room.facilityId);
        if (state.room.roomId) returnTarget += '&room=' + encodeURIComponent(state.room.roomId);
      }
      if (window.CASIC_AUTH_SESSION && typeof window.CASIC_AUTH_SESSION.saveReturnUrl === 'function') {
        window.CASIC_AUTH_SESSION.saveReturnUrl(returnTarget);
      }
      var loginHref = 'tai-khoan.html?mode=login&redirect=' + encodeURIComponent(returnTarget);
      var serviceText = svc === 'consult' ? 'đặt lịch tư vấn' : 'đặt phòng làm việc';

      var existing = document.getElementById('bkAuthRequiredToast');
      if (existing) existing.remove();
      if (authNoticeTimer) { clearTimeout(authNoticeTimer); authNoticeTimer = null; }

      var toast = document.createElement('div');
      toast.id = 'bkAuthRequiredToast';
      toast.className = 'bk-auth-toast';
      toast.setAttribute('role', 'alert');
      toast.setAttribute('aria-live', 'assertive');
      toast.innerHTML =
        '<span class="bk-auth-toast__ico" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1">' +
            '<rect x="3" y="11" width="18" height="11" rx="2"/>' +
            '<path d="M7 11V7a5 5 0 0 1 10 0v4"/>' +
          '</svg>' +
        '</span>' +
        '<div class="bk-auth-toast__body">' +
          '<p class="bk-auth-toast__title">Yêu cầu đăng nhập mới được đặt lịch</p>' +
          '<p class="bk-auth-toast__desc">Vui lòng đăng nhập tài khoản CASIC để thực hiện ' + serviceText + ' và theo dõi lịch đặt của bạn.</p>' +
          '<div class="bk-auth-toast__actions">' +
            '<a class="bk-auth-toast__login" href="' + loginHref + '">Đăng nhập ngay</a>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="bk-auth-toast__close" aria-label="Đóng thông báo">&times;</button>';

      document.body.appendChild(toast);
      var closeBtn = toast.querySelector('.bk-auth-toast__close');
      if (closeBtn) {
        closeBtn.addEventListener('click', function () {
          toast.remove();
          if (authNoticeTimer) { clearTimeout(authNoticeTimer); authNoticeTimer = null; }
        });
      }
      authNoticeTimer = setTimeout(function () {
        if (toast && toast.parentNode) toast.remove();
      }, 7000);
    }

    function selectServiceAndAdvance(serviceKey, options) {
      var opts = options || {};
      var normalized = serviceKey === 'consult' ? 'consult' : 'room';
      state.service = normalized;
      goToStep(2, opts);
    }

    /* ------------------------------------------------------------------------
       STEP 2 & STEP 3 VALIDATION
       ------------------------------------------------------------------------ */
    function validateStep2() {
      if (state.service === 'room') {
        var okHub = setError('errBkHub', null, state.room.facilityId ? '' : 'Vui lòng chọn cơ sở CASIC.');
        var roomErrMsg = state.room.roomId ? '' : 'Vui lòng chọn một phòng hoặc không gian sử dụng.';
        if (!roomErrMsg && typeof catalog.isRoomBookable === 'function') {
          var bookCheck = catalog.isRoomBookable(state.room.roomId);
          if (!bookCheck.ok) {
            roomErrMsg = bookCheck.reason || 'Phòng đã chọn hiện ngừng hoạt động và không thể đặt lịch.';
          }
        }
        var okRoom = setError('errBkRoom', null, roomErrMsg);

        var dateMsg = '';
        if (!state.room.date) dateMsg = 'Vui lòng chọn ngày sử dụng phòng.';
        else if (state.room.date < todayIso) dateMsg = 'Ngày sử dụng không được nhỏ hơn ngày hiện tại.';
        var okDate = setError('errBkRoomDate', bkRoomDate, dateMsg);

        var attNum = parseInt(state.room.attendees, 10);
        var attMsg = '';
        if (!state.room.attendees) attMsg = 'Vui lòng nhập số lượng người dự kiến.';
        else if (isNaN(attNum) || attNum < 1 || attNum > 500) attMsg = 'Số lượng người dự kiến từ 1 đến 500.';
        var okAtt = setError('errBkRoomAttendees', bkRoomAttendees, attMsg);

        var timeMsg = '';
        var effectiveStart = '';
        var effectiveEnd = '';
        if (!state.room.slotId) {
          timeMsg = 'Vui lòng chọn khung giờ sử dụng.';
        } else if (state.room.slotId === 'custom') {
          effectiveStart = state.room.startTime;
          effectiveEnd = state.room.endTime;
          if (timeToMinutes(effectiveEnd) <= timeToMinutes(effectiveStart)) {
            timeMsg = 'Giờ kết thúc phải sau giờ bắt đầu.';
          }
        } else {
          var presetSlot = ROOM_SLOTS.find(function (s) { return s.id === state.room.slotId; });
          if (presetSlot) {
            effectiveStart = presetSlot.start;
            effectiveEnd = presetSlot.end;
          }
        }

        // Verify live per-room schedule conflict against confirmed & pending reservations
        if (!timeMsg && okRoom && okDate && effectiveStart && effectiveEnd && window.CASIC_ROOM_SCHEDULE) {
          var availCheck = window.CASIC_ROOM_SCHEDULE.checkRangeAvailability(
            state.room.roomId,
            state.room.date,
            effectiveStart,
            effectiveEnd
          );
          if (!availCheck.ok) {
            timeMsg = availCheck.reason;
          }
        }
        var okTime = setError('errBkRoomTime', null, timeMsg);

        var titleVal = String(state.room.eventTitle || '').trim();
        var okTitle = setError(
          'errBkEventTitle',
          bkEventTitle,
          titleVal.length >= 3 ? '' : 'Vui lòng nhập tiêu đề sự kiện hoặc cuộc họp (tối thiểu 3 ký tự).'
        );

        if (!okDate && bkRoomDate) bkRoomDate.focus();
        else if (!okAtt && bkRoomAttendees) bkRoomAttendees.focus();
        else if (!okTitle && bkEventTitle) bkEventTitle.focus();

        return okHub && okRoom && okDate && okAtt && okTime && okTitle;
      }

      // Consulting validation
      var okDom = setError('errBkDomain', null, state.consult.domainId ? '' : 'Vui lòng chọn lĩnh vực tư vấn.');

      var cDateMsg = '';
      if (!state.consult.date) cDateMsg = 'Vui lòng chọn ngày tư vấn mong muốn.';
      else if (state.consult.date < todayIso) cDateMsg = 'Ngày tư vấn không được nhỏ hơn ngày hiện tại.';
      var okCDate = setError('errBkConsultDate', bkConsultDate, cDateMsg);

      var okCSlot = setError('errBkConsultSlot', null, state.consult.slotId ? '' : 'Vui lòng chọn khung giờ tư vấn.');

      var noteVal = String(state.consult.note || '').trim();
      var okCNote = setError(
        'errBkConsultNote',
        bkConsultNote,
        noteVal.length >= 10 ? '' : 'Vui lòng mô tả ngắn gọn nội dung cần tư vấn (tối thiểu 10 ký tự).'
      );

      if (!okCDate && bkConsultDate) bkConsultDate.focus();
      else if (!okCNote && bkConsultNote) bkConsultNote.focus();

      return okDom && okCDate && okCSlot && okCNote;
    }

    function validateStep3() {
      var nameVal = String(state.customer.fullName || '').trim();
      var okName = setError('errBkFullName', bkFullName, nameVal.length >= 2 ? '' : 'Vui lòng nhập họ và tên người đặt.');

      var phoneVal = String(state.customer.phone || '').trim();
      var phoneMsg = !phoneVal
        ? 'Vui lòng nhập số điện thoại liên hệ.'
        : (!VN_PHONE_RE.test(normalizePhone(phoneVal)) ? 'Số điện thoại Việt Nam chưa đúng định dạng (ví dụ: 0909 123 456).' : '');
      var okPhone = setError('errBkPhone', bkPhone, phoneMsg);

      var emailVal = String(state.customer.email || '').trim();
      var emailMsg = !emailVal
        ? 'Vui lòng nhập địa chỉ email.'
        : (!EMAIL_RE.test(emailVal) ? 'Định dạng email chưa hợp lệ (ví dụ: ten@donvi.vn).' : '');
      var okEmail = setError('errBkEmail', bkEmail, emailMsg);

      var okConfirm = setError(
        'errBkConfirmCheck',
        null,
        state.customer.confirmed ? '' : 'Vui lòng tích chọn xác nhận thông tin trước khi gửi yêu cầu.'
      );

      if (!okName && bkFullName) bkFullName.focus();
      else if (!okPhone && bkPhone) bkPhone.focus();
      else if (!okEmail && bkEmail) bkEmail.focus();
      else if (!okConfirm && bkConfirmCheck) bkConfirmCheck.focus();

      return okName && okPhone && okEmail && okConfirm;
    }

    function buildRequestPayload() {
      if (state.service === 'room') {
        var fac = getFacilityById(state.room.facilityId);
        var room = getRoomById(state.room.roomId);
        var slot = ROOM_SLOTS.find(function (s) { return s.id === state.room.slotId; }) || ROOM_SLOTS[0];
        return {
          serviceType: 'room',
          facility: fac ? { id: fac.id, name: fac.name, address: fac.address } : null,
          room: room ? { id: room.id, name: room.name, category: room.category } : null,
          schedule: {
            date: state.room.date,
            slotId: state.room.slotId,
            startTime: slot.id === 'custom' ? state.room.startTime : slot.start,
            endTime: slot.id === 'custom' ? state.room.endTime : slot.end,
            attendees: parseInt(state.room.attendees, 10)
          },
          event: {
            title: state.room.eventTitle.trim(),
            description: state.room.eventDesc.trim()
          },
          customer: {
            fullName: state.customer.fullName.trim(),
            phone: normalizePhone(state.customer.phone),
            email: state.customer.email.trim(),
            organization: state.customer.org.trim(),
            extraNote: state.customer.extraNote.trim()
          }
        };
      }

      var dom = getDomainById(state.consult.domainId);
      var sol = getSolutionById(state.consult.solutionId);
      var cFac = getFacilityById(state.consult.facilityId);
      var adv = getAdvisorById(state.consult.advisorId);
      return {
        serviceType: 'consult',
        consulting: {
          domainId: state.consult.domainId,
          domainTitle: dom ? dom.title : '',
          solutionId: sol ? sol.id : null,
          solutionTitle: sol ? sol.title : null,
          mode: state.consult.mode,
          facility: state.consult.mode === 'onsite' && cFac
            ? { id: cFac.id, name: cFac.name, address: cFac.address || '' }
            : null,
          advisor: adv ? { id: adv.id, name: adv.name, role: adv.role } : { id: 'auto', name: 'CASIC phân công' },
          content: state.consult.note.trim()
        },
        schedule: {
          date: state.consult.date,
          slotId: state.consult.slotId
        },
        customer: {
          fullName: state.customer.fullName.trim(),
          phone: normalizePhone(state.customer.phone),
          email: state.customer.email.trim(),
          organization: state.customer.org.trim(),
          extraNote: state.customer.extraNote.trim()
        }
      };
    }

    var isSubmittingBooking = false;

    function buildReceiptInput(payload, serverCode, backendSynced) {
      if (payload.serviceType === 'room') {
        var st = payload.schedule.startTime || '';
        var et = payload.schedule.endTime || '';
        return {
          code: serverCode || '',
          serviceType: 'room',
          serviceLabel: 'Đặt phòng',
          customer: {
            fullName: payload.customer.fullName,
            phone: payload.customer.phone,
            email: payload.customer.email,
            organization: payload.customer.organization
          },
          schedule: {
            date: payload.schedule.date,
            startTime: st,
            endTime: et,
            timeDisplay: st && et ? st + ' – ' + et : (st || et)
          },
          location: {
            facilityId: payload.facility ? payload.facility.id : '',
            facilityName: payload.facility ? payload.facility.name : '',
            roomId: payload.room ? payload.room.id : '',
            roomName: payload.room ? payload.room.name : '',
            address: payload.facility ? payload.facility.address : '',
            mode: 'onsite',
            modeLabel: 'Trực tiếp tại CASIC'
          },
          details: {
            eventTitle: payload.event ? payload.event.title : '',
            attendees: payload.schedule.attendees || null,
            content: payload.event ? payload.event.description : '',
            extraNote: payload.customer.extraNote || ''
          },
          sourcePage: 'dat-lich.html',
          backendSynced: Boolean(backendSynced),
          apiEndpoint: CONFIG.endpoints.submitRoom
        };
      }

      var cSlot = CONSULT_SLOTS.find(function (s) { return s.id === payload.schedule.slotId; });
      var slotParts = String(payload.schedule.slotId || '').split('-');
      var cStart = slotParts[0] || '';
      var cEnd = slotParts[1] || '';
      var cTimeDisplay = cSlot ? cSlot.label : (cStart && cEnd ? cStart + ' – ' + cEnd : payload.schedule.slotId);
      var isOnline = payload.consulting.mode === 'online';
      var advObj = payload.consulting.advisor || null;

      return {
        code: serverCode || '',
        serviceType: 'consult',
        serviceLabel: 'Đăng ký tư vấn',
        customer: {
          fullName: payload.customer.fullName,
          phone: payload.customer.phone,
          email: payload.customer.email,
          organization: payload.customer.organization
        },
        schedule: {
          date: payload.schedule.date,
          startTime: cStart,
          endTime: cEnd,
          timeDisplay: cTimeDisplay
        },
        location: {
          facilityId: !isOnline && payload.consulting.facility ? (payload.consulting.facility.id || '') : '',
          facilityName: !isOnline && payload.consulting.facility ? payload.consulting.facility.name : '',
          roomName: '',
          address: !isOnline && payload.consulting.facility ? (payload.consulting.facility.address || '') : '',
          mode: isOnline ? 'online' : 'onsite',
          modeLabel: isOnline ? 'Trực tuyến (Google Meet / Zoom)' : 'Trực tiếp tại CASIC'
        },
        details: {
          domainTitle: payload.consulting.domainTitle || '',
          solutionTitle: payload.consulting.solutionTitle || '',
          advisorName: advObj && advObj.id !== 'auto' ? advObj.name : '',
          advisorRole: advObj && advObj.id !== 'auto' ? (advObj.role || '') : '',
          content: payload.consulting.content || '',
          extraNote: payload.customer.extraNote || ''
        },
        sourcePage: 'dat-lich.html',
        backendSynced: Boolean(backendSynced),
        apiEndpoint: CONFIG.endpoints.submitConsult
      };
    }

    function setSubmitLoadingState(loading) {
      isSubmittingBooking = loading;
      if (!btnSubmitBooking) return;
      btnSubmitBooking.disabled = loading;
      btnSubmitBooking.setAttribute('aria-busy', String(loading));
      var sp = btnSubmitBooking.querySelector('span');
      if (sp) sp.textContent = loading ? 'ĐANG GỬI YÊU CẦU...' : 'GỬI YÊU CẦU ĐẶT LỊCH';
    }

    function showSubmitError(msg) {
      if (!bkSubmitFeedback) return;
      bkSubmitFeedback.hidden = false;
      bkSubmitFeedback.innerHTML =
        '<div class="bk-notice bk-notice--error" role="alert">' +
          '<div><strong>Gửi yêu cầu chưa thành công:</strong> ' + escapeHtml(msg) + '</div>' +
        '</div>';
      bkSubmitFeedback.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function saveAndRedirectToSuccess(payload, serverCode, backendSynced) {
      var receiptApi = window.CASIC_BOOKING_RECEIPT;
      if (!receiptApi || typeof receiptApi.saveReceipt !== 'function') {
        setSubmitLoadingState(false);
        showSubmitError('Không thể khởi tạo phiếu xác nhận đặt lịch. Vui lòng tải lại trang và thử lại.');
        return;
      }
      try {
        var saved = receiptApi.saveReceipt(buildReceiptInput(payload, serverCode, backendSynced));
        if (!saved || !saved.code) {
          throw new Error('Empty receipt code');
        }
        // Keep button disabled while browser navigates to prevent duplicate submissions
        window.location.href = receiptApi.buildSuccessUrl(saved.code);
      } catch (_) {
        setSubmitLoadingState(false);
        showSubmitError('Đã xảy ra sự cố khi lưu thông tin đặt lịch. Vui lòng thử lại hoặc gọi Hotline 02923 824 031.');
      }
    }

    function submitBookingRequest() {
      if (isSubmittingBooking) return;

      // Strict final status guard right before submit (blocks deactivated / hidden rooms!)
      if (state.service === 'room' && typeof catalog.isRoomBookable === 'function') {
        var liveCheck = catalog.isRoomBookable(state.room.roomId);
        if (!liveCheck.ok) {
          showSubmitError(liveCheck.reason || 'Phòng đã chọn hiện đã ngừng hoạt động hoặc đang tạm ẩn. Vui lòng quay lại Bước 2 chọn không gian khác.');
          return;
        }
      }

      var payload = buildRequestPayload();
      var endpoint = state.service === 'consult' ? CONFIG.endpoints.submitConsult : CONFIG.endpoints.submitRoom;

      if (bkSubmitFeedback) {
        bkSubmitFeedback.hidden = true;
        bkSubmitFeedback.innerHTML = '';
      }

      setSubmitLoadingState(true);

      // Frontend-only mode (no Backend API configured yet): persist locally & redirect to Booking Success page
      if (!CONFIG.apiBaseUrl) {
        saveAndRedirectToSuccess(payload, '', false);
        return;
      }

      // Backend API mode: strictly require server HTTP 2xx before redirecting
      fetch(CONFIG.apiBaseUrl + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (data) {
            return { ok: res.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok) {
            setSubmitLoadingState(false);
            showSubmitError(
              (result.data && result.data.message) ||
              'Máy chủ không thể tiếp nhận yêu cầu đặt lịch lúc này. Vui lòng thử lại sau.'
            );
            return;
          }
          var refCode = (result.data && (result.data.bookingCode || result.data.code || result.data.id)) || '';
          saveAndRedirectToSuccess(payload, refCode, true);
        })
        .catch(function () {
          setSubmitLoadingState(false);
          showSubmitError('Không thể kết nối máy chủ đặt lịch lúc này. Vui lòng thử lại sau hoặc gọi Hotline 02923 824 031.');
        });
    }

    /* ------------------------------------------------------------------------
       EVENT LISTENERS
       ------------------------------------------------------------------------ */
    // Step 1 Service Card Clicks & Keyboard
    root.querySelectorAll('[data-select-service]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        selectServiceAndAdvance(el.getAttribute('data-select-service'));
      });
      if (el.tagName === 'ARTICLE') {
        el.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectServiceAndAdvance(el.getAttribute('data-select-service'));
          }
        });
      }
    });

    // Stepper & Jump Links ("Đổi dịch vụ", "Chỉnh sửa thông tin lịch")
    root.querySelectorAll('[data-step-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetStep = parseInt(btn.getAttribute('data-step-nav'), 10);
        if (targetStep < state.step) {
          goToStep(targetStep);
        } else if (targetStep === 2 && state.step === 1 && state.service) {
          goToStep(2);
        } else if (targetStep === 3 && state.step === 2 && validateStep2()) {
          if (!isUserAuthenticated()) {
            showLoginRequiredNotice(state.service || 'room');
            return;
          }
          goToStep(3);
        }
      });
    });

    root.querySelectorAll('[data-jump-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = parseInt(btn.getAttribute('data-jump-step'), 10);
        goToStep(target);
      });
    });

    // Step 2 Back & Next
    var btnStep2Back = document.getElementById('btnStep2Back');
    var btnStep2Next = document.getElementById('btnStep2Next');
    if (btnStep2Back) btnStep2Back.addEventListener('click', function () { goToStep(1); });
    if (btnStep2Next) {
      btnStep2Next.addEventListener('click', function () {
        if (!isUserAuthenticated()) {
          showLoginRequiredNotice(state.service || 'room');
          return;
        }
        if (validateStep2()) goToStep(3);
      });
    }

    // Step 3 Back & Submit
    var btnStep3Back = document.getElementById('btnStep3Back');
    if (btnStep3Back) btnStep3Back.addEventListener('click', function () { goToStep(2); });

    if (bkCustomerForm) {
      bkCustomerForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!isUserAuthenticated()) {
          showLoginRequiredNotice(state.service || 'room');
          return;
        }
        if (!validateStep3()) return;
        submitBookingRequest();
      });
    }

    // Room Branch Interactive Delegations
    if (bkHubGrid) {
      bkHubGrid.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-hub-id]');
        if (!btn) return;
        state.room.facilityId = btn.getAttribute('data-hub-id');
        state.room.categoryFilter = 'all';
        setError('errBkHub', null, '');
        renderHubGrid();
        renderRoomFiltersAndList();
        updateSummaryAndReview();
      });
    }

    if (bkRoomFilterBar) {
      bkRoomFilterBar.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-room-cat]');
        if (!btn) return;
        state.room.categoryFilter = btn.getAttribute('data-room-cat');
        renderRoomFiltersAndList();
      });
    }

    if (bkRoomGrid) {
      bkRoomGrid.addEventListener('click', function (e) {
        if (e.target.closest('[data-stop-card-select]')) return;
        var card = e.target.closest('[data-room-id]');
        if (!card) return;
        state.room.roomId = card.getAttribute('data-room-id');
        var rm = getRoomById(state.room.roomId);
        if (rm && !state.room.attendees && rm.defaultAttendees) {
          state.room.attendees = String(rm.defaultAttendees);
          if (bkRoomAttendees) bkRoomAttendees.value = state.room.attendees;
        }
        setError('errBkRoom', null, '');
        renderRoomFiltersAndList();
        updateSummaryAndReview();
      });
      bkRoomGrid.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        if (e.target.closest('[data-stop-card-select]')) return;
        var card = e.target.closest('[data-room-id]');
        if (!card) return;
        e.preventDefault();
        card.click();
      });
    }

    if (bkRoomSlotGrid) {
      bkRoomSlotGrid.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-room-slot]');
        if (!btn) return;
        state.room.slotId = btn.getAttribute('data-room-slot');
        var found = ROOM_SLOTS.find(function (s) { return s.id === state.room.slotId; });
        if (found && found.id !== 'custom') {
          state.room.startTime = found.start;
          state.room.endTime = found.end;
        }
        setError('errBkRoomTime', null, '');
        renderRoomTimeControls();
        updateSummaryAndReview();
      });
    }

    if (bkRoomStartTime) {
      bkRoomStartTime.addEventListener('change', function () {
        state.room.startTime = bkRoomStartTime.value;
        setError('errBkRoomTime', null, '');
        updateSummaryAndReview();
      });
    }
    if (bkRoomEndTime) {
      bkRoomEndTime.addEventListener('change', function () {
        state.room.endTime = bkRoomEndTime.value;
        setError('errBkRoomTime', null, '');
        updateSummaryAndReview();
      });
    }

    // Room field live bindings
    if (bkRoomDate) {
      bkRoomDate.addEventListener('change', function () {
        state.room.date = bkRoomDate.value;
        setError('errBkRoomDate', bkRoomDate, '');
        updateSummaryAndReview();
      });
    }
    if (bkRoomAttendees) {
      bkRoomAttendees.addEventListener('input', function () {
        state.room.attendees = bkRoomAttendees.value;
        setError('errBkRoomAttendees', bkRoomAttendees, '');
        updateSummaryAndReview();
      });
    }
    if (bkEventTitle) {
      bkEventTitle.addEventListener('input', function () {
        state.room.eventTitle = bkEventTitle.value;
        if (bkEventTitle.classList.contains('is-invalid')) setError('errBkEventTitle', bkEventTitle, '');
        updateSummaryAndReview();
      });
    }
    if (bkEventDesc) {
      bkEventDesc.addEventListener('input', function () {
        state.room.eventDesc = bkEventDesc.value;
      });
    }

    // Consult Branch Interactive Delegations
    if (bkDomainGrid) {
      bkDomainGrid.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-domain-id]');
        if (!btn) return;
        state.consult.domainId = btn.getAttribute('data-domain-id');
        setError('errBkDomain', null, '');
        renderConsultDomains();
        updateSummaryAndReview();
      });
    }

    if (bkSolutionDetailSelect) {
      bkSolutionDetailSelect.addEventListener('change', function () {
        state.consult.solutionId = bkSolutionDetailSelect.value;
        if (state.consult.solutionId) {
          var matchDom = CONSULT_DOMAINS.find(function (d) {
            return d.solutionIds.indexOf(state.consult.solutionId) !== -1;
          });
          if (matchDom) state.consult.domainId = matchDom.id;
          renderConsultDomains();
        }
        updateSummaryAndReview();
      });
    }

    if (bkConsultModeGrid) {
      bkConsultModeGrid.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-consult-mode]');
        if (!btn) return;
        state.consult.mode = btn.getAttribute('data-consult-mode');
        renderConsultModeAndHub();
        updateSummaryAndReview();
      });
    }

    if (bkConsultHubSelect) {
      bkConsultHubSelect.addEventListener('change', function () {
        state.consult.facilityId = bkConsultHubSelect.value;
        updateSummaryAndReview();
      });
    }

    if (bkAdvisorGrid) {
      bkAdvisorGrid.addEventListener('click', function (e) {
        if (e.target.closest('[data-stop-card-select]')) return;
        var card = e.target.closest('[data-advisor-id]');
        if (!card) return;
        state.consult.advisorId = card.getAttribute('data-advisor-id');
        renderAdvisors();
        updateSummaryAndReview();
      });
      bkAdvisorGrid.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        if (e.target.closest('[data-stop-card-select]')) return;
        var card = e.target.closest('[data-advisor-id]');
        if (!card) return;
        e.preventDefault();
        card.click();
      });
    }

    if (bkConsultSlotGrid) {
      bkConsultSlotGrid.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-consult-slot]');
        if (!btn) return;
        state.consult.slotId = btn.getAttribute('data-consult-slot');
        setError('errBkConsultSlot', null, '');
        renderConsultSlots();
        updateSummaryAndReview();
      });
    }

    if (bkConsultDate) {
      bkConsultDate.addEventListener('change', function () {
        state.consult.date = bkConsultDate.value;
        setError('errBkConsultDate', bkConsultDate, '');
        updateSummaryAndReview();
      });
    }

    if (bkConsultNote) {
      bkConsultNote.addEventListener('input', function () {
        state.consult.note = bkConsultNote.value;
        if (bkConsultNote.classList.contains('is-invalid')) setError('errBkConsultNote', bkConsultNote, '');
      });
    }

    // Step 3 Shared Customer Field Bindings (preserved cleanly on Back/Next)
    if (bkFullName) bkFullName.addEventListener('input', function () { state.customer.fullName = bkFullName.value; if (bkFullName.classList.contains('is-invalid')) setError('errBkFullName', bkFullName, ''); });
    if (bkPhone) bkPhone.addEventListener('input', function () { state.customer.phone = bkPhone.value; if (bkPhone.classList.contains('is-invalid')) setError('errBkPhone', bkPhone, ''); });
    if (bkEmail) bkEmail.addEventListener('input', function () { state.customer.email = bkEmail.value; if (bkEmail.classList.contains('is-invalid')) setError('errBkEmail', bkEmail, ''); });
    if (bkOrg) bkOrg.addEventListener('input', function () { state.customer.org = bkOrg.value; });
    if (bkExtraNote) bkExtraNote.addEventListener('input', function () { state.customer.extraNote = bkExtraNote.value; });
    if (bkConfirmCheck) bkConfirmCheck.addEventListener('change', function () { state.customer.confirmed = bkConfirmCheck.checked; if (bkConfirmCheck.checked) setError('errBkConfirmCheck', null, ''); });

    /* ------------------------------------------------------------------------
       BOOT FROM URL DEEP-LINKS (?service=room|consult, ?hub=, ?room=, ?solution=)
       ------------------------------------------------------------------------ */
    function bootFromUrlParams() {
      var params = new URLSearchParams(window.location.search || '');
      var serviceParam = (params.get('service') || params.get('type') || params.get('mode') || '').toLowerCase();
      var hubParam = params.get('hub') || params.get('facility') || '';
      var roomParam = params.get('room') || '';
      var dateParam = params.get('date') || '';
      var startParam = params.get('start') || '';
      var endParam = params.get('end') || '';
      var attendeesParam = params.get('attendees') || '';
      var solParam = params.get('solution') || params.get('giai-phap') || '';
      var domainParam = params.get('domain') || '';
      var advisorParam = params.get('advisor') || '';

      // Optional sessionStorage handoff from chi-tiet-phong.html calendar
      var handoff = window.CASIC_ROOM_SCHEDULE && typeof window.CASIC_ROOM_SCHEDULE.loadBookingHandoff === 'function'
        ? window.CASIC_ROOM_SCHEDULE.loadBookingHandoff()
        : null;
      if (handoff && (!roomParam || handoff.roomId === roomParam)) {
        if (!roomParam && handoff.roomId) roomParam = handoff.roomId;
        if (!hubParam && handoff.facilityId) hubParam = handoff.facilityId;
        if (!dateParam && handoff.date) dateParam = handoff.date;
        if (!startParam && handoff.startTime) startParam = handoff.startTime;
        if (!endParam && handoff.endTime) endParam = handoff.endTime;
        if (!attendeesParam && handoff.attendees) attendeesParam = String(handoff.attendees);
      }

      // 1. Pre-populate room params if given (including date, startTime, endTime, attendees from room calendar!)
      if (roomParam) {
        var foundRoom = getRoomById(roomParam);
        if (foundRoom) {
          state.room.facilityId = foundRoom.facilityId;
          state.room.roomId = foundRoom.id;
          if (foundRoom.defaultAttendees) {
            state.room.attendees = String(foundRoom.defaultAttendees);
            if (bkRoomAttendees) bkRoomAttendees.value = state.room.attendees;
          }
        }
      }
      if (hubParam) {
        var foundFac = resolveFacilityParam(hubParam);
        if (foundFac) {
          state.room.facilityId = foundFac.id;
          state.consult.facilityId = foundFac.id;
        }
      }
      if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
        state.room.date = dateParam;
        if (bkRoomDate) bkRoomDate.value = dateParam;
      }
      if (startParam && endParam && TIME_OPTIONS.indexOf(startParam) !== -1 && TIME_OPTIONS.indexOf(endParam) !== -1) {
        var matchedPreset = ROOM_SLOTS.find(function (s) {
          return s.id !== 'custom' && s.start === startParam && s.end === endParam;
        });
        state.room.slotId = matchedPreset ? matchedPreset.id : 'custom';
        state.room.startTime = startParam;
        state.room.endTime = endParam;
      }
      if (attendeesParam && !isNaN(parseInt(attendeesParam, 10))) {
        state.room.attendees = String(parseInt(attendeesParam, 10));
        if (bkRoomAttendees) bkRoomAttendees.value = state.room.attendees;
      }
      if (handoff && window.CASIC_ROOM_SCHEDULE && typeof window.CASIC_ROOM_SCHEDULE.clearBookingHandoff === 'function') {
        window.CASIC_ROOM_SCHEDULE.clearBookingHandoff();
      }

      // 2. Pre-populate consulting params if given
      if (solParam) {
        var foundSol = getSolutionById(solParam);
        if (foundSol) {
          state.consult.solutionId = foundSol.id;
          var matchDom = CONSULT_DOMAINS.find(function (d) {
            return d.solutionIds.indexOf(foundSol.id) !== -1;
          });
          if (matchDom) state.consult.domainId = matchDom.id;
        }
      }
      if (domainParam && getDomainById(domainParam)) {
        state.consult.domainId = domainParam;
      }
      if (advisorParam && getAdvisorById(advisorParam)) {
        state.consult.advisorId = advisorParam;
      }

      // 3. Determine initial service & step
      if (serviceParam === 'room' || serviceParam === 'dat-phong' || roomParam || (!serviceParam && hubParam)) {
        selectServiceAndAdvance('room', { syncUrl: false, scroll: false });
      } else if (serviceParam === 'consult' || serviceParam === 'tu-van' || solParam || domainParam || advisorParam) {
        selectServiceAndAdvance('consult', { syncUrl: false, scroll: false });
      } else {
        goToStep(1, { syncUrl: false, scroll: false });
      }
    }

    // Gently prefill customer name & email from signed-in session (editable by user)
    function prefillFromAuthSession() {
      var authApi = window.CASIC_AUTH_SESSION;
      if (!authApi || typeof authApi.getSession !== 'function') return;
      var sess = authApi.getSession();
      if (!sess) return;
      if (!state.customer.fullName && sess.fullName) {
        state.customer.fullName = sess.fullName;
        if (bkFullName) bkFullName.value = sess.fullName;
      }
      if (!state.customer.email && sess.email) {
        state.customer.email = sess.email;
        if (bkEmail) bkEmail.value = sess.email;
      }
      if (!state.customer.phone && sess.phone) {
        state.customer.phone = sess.phone;
        if (bkPhone) bkPhone.value = sess.phone;
      }
    }

    // Expose clean API for future Backend / QA hooks
    window.CASIC_BOOKING_API = {
      getState: function () { return JSON.parse(JSON.stringify(state)); },
      goToStep: goToStep,
      selectService: selectServiceAndAdvance,
      config: CONFIG
    };

    prefillFromAuthSession();
    bootFromUrlParams();

    // Live sync when Admin edits / hides / deactivates rooms or services in another tab
    function handleCatalogLiveSync() {
      refreshLiveCatalogs();
      if (!facilities.some(function (f) { return f.id === state.room.facilityId; }) && facilities[0]) {
        state.room.facilityId = facilities[0].id;
      }
      renderHubGrid();
      renderRoomFiltersAndList();
      renderConsultDomains();
      updateSummaryAndReview();
    }
    if (window.CASIC_FRONTEND_ROOMS && typeof window.CASIC_FRONTEND_ROOMS.subscribe === 'function') {
      window.CASIC_FRONTEND_ROOMS.subscribe(handleCatalogLiveSync);
    }
    if (window.CASIC_FRONTEND_SERVICES && typeof window.CASIC_FRONTEND_SERVICES.subscribe === 'function') {
      window.CASIC_FRONTEND_SERVICES.subscribe(handleCatalogLiveSync);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initUnifiedBooking);
  } else {
    initUnifiedBooking();
  }
})();
