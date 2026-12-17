/* ============================================================================
   CASIC.VN — ROOM RESCHEDULE WORKFLOW CONTROLLER (js/booking-reschedule.js)
   Activates inside dat-lich.html when URL has ?action=edit&bookingId=...
   (or ?edit=<roomBookingId>).
   - Loads full booking record directly from real Frontend stores (never relies
     only on URL params for room/branch metadata or ownership).
   - Strictly enforces logged-in account ownership before showing/submitting.
   - Checks room availability against real CASIC localStorage stores via
     CASIC_ROOM_SCHEDULE.checkRescheduleAvailability (excluding ONLY bookingId).
   - Renders Confirmation Modal and saves a non-destructive PENDING_CHANGE
     record linked to the original bookingId (original booking untouched).
   ============================================================================ */

(function () {
  'use strict';

  var TIME_OPTIONS = [
    '07:00', '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'
  ];

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDateTimeVN(isoStr) {
    if (!isoStr) return '—';
    var d = new Date(isoStr);
    if (isNaN(d.getTime())) return String(isoStr);
    var p = function (n) { return String(n).padStart(2, '0'); };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function getTodayIso() {
    var d = new Date();
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function getUrlEditContext() {
    var params = new URLSearchParams(window.location.search || '');
    var action = (params.get('action') || '').toLowerCase();
    var bookingId = (params.get('bookingId') || '').trim();
    var legacyEdit = (params.get('edit') || '').trim();
    var code = (params.get('code') || '').trim();

    if (action === 'edit' && (bookingId || code)) {
      return { active: true, bookingId: bookingId, code: code };
    }
    if (legacyEdit && window.CASIC_BOOKING_STORE && typeof window.CASIC_BOOKING_STORE.getBookingById === 'function') {
      var found = window.CASIC_BOOKING_STORE.getBookingById(legacyEdit);
      if (found && window.CASIC_BOOKING_STORE.isRoomBooking(found)) {
        return { active: true, bookingId: found.id, code: found.code || '' };
      }
    }
    return { active: false, bookingId: '', code: '' };
  }

  // Expose helper so booking-unified.js can yield cleanly in reschedule mode
  window.CASIC_IS_ROOM_RESCHEDULE_MODE = function () {
    return getUrlEditContext().active;
  };

  function initRescheduleMode() {
    var ctx = getUrlEditContext();
    if (!ctx.active) return;

    var mountEl = document.getElementById('bkRescheduleRoot');
    var wizardCanvas = document.getElementById('bkCanvas');
    if (!mountEl) return;

    // Hide standard new-booking wizard cleanly & mount reschedule workspace
    if (wizardCanvas) wizardCanvas.hidden = true;
    mountEl.hidden = false;

    // Update Hero heading & breadcrumb to reflect Reschedule mode
    updateHeroForReschedule();

    var STORE = window.CASIC_BOOKING_STORE;
    var SCHED = window.CASIC_ROOM_SCHEDULE;

    var uiState = {
      booking: null,
      rawBooking: null,
      facility: null,
      room: null,
      proposedDate: '',
      proposedStart: '',
      proposedEnd: '',
      reason: '',
      lastAvailability: null,
      slotAnchorIndex: null,
      isSubmitting: false
    };

    function updateHeroForReschedule() {
      document.title = 'Đề xuất thay đổi lịch đặt phòng — CASIC.VN';
      var titleEl = document.getElementById('bkHeroHeading');
      if (titleEl) {
        titleEl.innerHTML = 'ĐỀ XUẤT THAY ĐỔI <span>LỊCH ĐẶT PHÒNG</span>';
      }
      var sloganEl = document.querySelector('.bk-head__slogan');
      if (sloganEl) {
        sloganEl.textContent = 'Kiểm tra tình trạng phòng theo dữ liệu thực tế và gửi đề xuất điều chỉnh thời gian đến CASIC.';
      }
      var qEl = document.getElementById('bkHeadQuestion');
      if (qEl) {
        qEl.textContent = 'Lịch đặt ban đầu của bạn được giữ nguyên cho đến khi CASIC kiểm tra và xác nhận lịch mới.';
      }
      var crumbEl = document.querySelector('.bk-crumb');
      if (crumbEl) {
        crumbEl.innerHTML =
          '<a href="index.html"><span>Trang chủ</span></a>' +
          '<span class="bk-crumb__sep" aria-hidden="true">/</span>' +
          '<a href="lich-cua-toi.html"><span>Lịch hẹn của tôi</span></a>' +
          '<span class="bk-crumb__sep" aria-hidden="true">/</span>' +
          '<span class="bk-crumb__current" aria-current="page">Đổi lịch đặt phòng</span>';
      }
      var pillEl = document.getElementById('bkActiveServicePill');
      if (pillEl) pillEl.hidden = true;
    }

    function getActiveSession() {
      if (window.CASIC_AUTH_SESSION && typeof window.CASIC_AUTH_SESSION.getSession === 'function') {
        return window.CASIC_AUTH_SESSION.getSession();
      }
      return null;
    }

    function renderStateCard(type, title, desc, actionsHtml) {
      var cls = type === 'pending' ? 'rsch-state-card rsch-state-card--pending' : 'rsch-state-card rsch-state-card--error';
      mountEl.innerHTML =
        '<div class="' + cls + '" role="alert">' +
          '<h2 class="rsch-state-card__title">' + escapeHtml(title) + '</h2>' +
          '<p class="rsch-state-card__desc">' + escapeHtml(desc) + '</p>' +
          '<div class="rsch-state-card__actions">' + actionsHtml + '</div>' +
        '</div>';
    }

    function renderPendingExistingState(full) {
      var cr = full.changeRequest;
      var statusLabel = (STORE && STORE.getStatusLabel(cr.status)) || 'Chờ xác nhận đổi lịch';
      mountEl.innerHTML =
        '<div class="rsch-timeline-card">' +
          '<div class="rsch-timeline-head">' +
            '<span class="rsch-timeline-kicker">TIẾN TRÌNH ĐỔI LỊCH ĐẶT PHÒNG • ' + escapeHtml(full.code) + '</span>' +
            '<a class="rsch-back-link" href="lich-cua-toi.html">← Quay lại Lịch của tôi</a>' +
          '</div>' +
          '<ol class="rsch-timeline">' +
            '<li class="rsch-timeline__step is-done">' +
              '<span class="rsch-timeline__num">1</span>' +
              '<div><span class="rsch-timeline__title">Kiểm tra lịch &amp; phòng trống</span><span class="rsch-timeline__desc">Đã hoàn tất kiểm tra theo dữ liệu hiện có</span></div>' +
            '</li>' +
            '<li class="rsch-timeline__step is-pending">' +
              '<span class="rsch-timeline__num">2</span>' +
              '<div><span class="rsch-timeline__title">Đề xuất đổi lịch đang chờ duyệt</span><span class="rsch-timeline__desc">Đã gửi lúc ' + escapeHtml(formatDateTimeVN(cr.requestedAt)) + '</span></div>' +
            '</li>' +
            '<li class="rsch-timeline__step">' +
              '<span class="rsch-timeline__num">3</span>' +
              '<div><span class="rsch-timeline__title">CASIC xác nhận chính thức</span><span class="rsch-timeline__desc">Chờ cán bộ phụ trách kiểm tra &amp; phản hồi</span></div>' +
            '</li>' +
          '</ol>' +
        '</div>' +
        '<div class="rsch-state-card rsch-state-card--pending">' +
          '<span class="rsch-pill rsch-pill--pending" style="margin-bottom:10px;">' + escapeHtml(statusLabel) + '</span>' +
          '<h2 class="rsch-state-card__title">Lịch đặt ' + escapeHtml(full.code) + ' đang có yêu cầu đổi lịch chờ xác nhận</h2>' +
          '<p class="rsch-state-card__desc">Để tránh gửi yêu cầu trùng lặp, bạn không thể tạo thêm đề xuất mới khi yêu cầu hiện tại đang được xử lý. Lịch đặt ban đầu vẫn được giữ nguyên.</p>' +
          '<div class="rsch-compare">' +
            '<div class="rsch-compare__box rsch-compare__box--old">' +
              '<span class="rsch-compare__label">Thời gian ban đầu (đang giữ)</span>' +
              '<span class="rsch-compare__time">' + escapeHtml(full.timeRange) + '</span>' +
              '<span class="rsch-compare__date">Ngày ' + escapeHtml(full.dateDisplay) + '</span>' +
            '</div>' +
            '<div class="rsch-compare__box rsch-compare__box--new">' +
              '<span class="rsch-compare__label">Thời gian đề xuất mới</span>' +
              '<span class="rsch-compare__time">' + escapeHtml(cr.proposedTimeRange) + '</span>' +
              '<span class="rsch-compare__date">Ngày ' + escapeHtml(cr.proposedDateDisplay) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="rsch-modal-summary">' +
            '<div class="rsch-modal-summary__row"><span>Cơ sở / Phòng</span><strong>' + escapeHtml(full.facilityName + ' — ' + full.roomName) + '</strong></div>' +
            '<div class="rsch-modal-summary__row"><span>Lý do đổi lịch</span><strong>' + escapeHtml(cr.reason) + '</strong></div>' +
            '<div class="rsch-modal-summary__row"><span>Thời điểm gửi</span><strong>' + escapeHtml(formatDateTimeVN(cr.requestedAt)) + '</strong></div>' +
          '</div>' +
          '<div class="rsch-state-card__actions">' +
            '<a class="rsch-btn rsch-btn--navy" href="lich-cua-toi.html">Quay lại Lịch của tôi</a>' +
          '</div>' +
        '</div>';
    }

    function loadAndBootstrap() {
      if (!STORE || !SCHED) {
        renderStateCard(
          'error',
          'Thiếu mô-đun dữ liệu đặt lịch',
          'Không thể nạp bộ dữ liệu lịch phòng hoặc kho lưu trữ đặt lịch của CASIC. Vui lòng tải lại trang và thử lại.',
          '<button type="button" class="rsch-btn rsch-btn--navy" id="rschRetryLoadBtn">Thử tải lại</button>' +
          '<a class="rsch-btn rsch-btn--outline" href="lich-cua-toi.html">Quay lại Lịch của tôi</a>'
        );
        bindRetryButton();
        return;
      }

      var resolved = STORE.resolveBookingFullRecord(ctx.bookingId, ctx.code);
      if (!resolved.ok) {
        renderStateCard(
          'error',
          resolved.isDataError ? 'Lỗi nguồn dữ liệu lịch phòng' : 'Không tìm thấy lịch đặt phòng',
          resolved.error || 'Không thể tải dữ liệu lịch đặt phòng. Hệ thống không tự mặc định phòng trống.',
          '<button type="button" class="rsch-btn rsch-btn--navy" id="rschRetryLoadBtn">Thử tải lại dữ liệu</button>' +
          '<a class="rsch-btn rsch-btn--outline" href="lich-cua-toi.html">Quay lại Lịch của tôi</a>'
        );
        bindRetryButton();
        return;
      }

      var full = resolved.booking;
      var raw = resolved.rawBooking;

      // Verify room & facility exist in real catalog (fail closed if incomplete!)
      if (!resolved.isRoomBooking || !resolved.facility || !resolved.room) {
        renderStateCard(
          'error',
          'Thiếu thông tin cơ sở hoặc phòng trong dữ liệu hệ thống',
          'Bản ghi lịch đặt này không có mã cơ sở/phòng hợp lệ khớp với danh mục 05 cơ sở CASIC (js/rooms-data.js). Hệ thống không tự suy diễn phòng — vui lòng liên hệ CASIC qua Hotline 02923 824 031.',
          '<a class="rsch-btn rsch-btn--navy" href="lich-cua-toi.html">Quay lại Lịch của tôi</a>'
        );
        return;
      }

      // Strictly verify account ownership (NEVER rely on URL alone!)
      var session = getActiveSession();
      var ownerCheck = STORE.verifyBookingOwnership(raw, session);
      if (!ownerCheck.allowed) {
        var loginBtn = ownerCheck.errorCode === 'AUTH_REQUIRED'
          ? '<a class="rsch-btn rsch-btn--primary" href="tai-khoan.html?mode=login&next=' + encodeURIComponent(window.location.pathname + window.location.search) + '">Đăng nhập tài khoản</a>'
          : '';
        renderStateCard(
          'error',
          'Không có quyền thay đổi lịch đặt này',
          ownerCheck.reason,
          loginBtn + '<a class="rsch-btn rsch-btn--outline" href="lich-cua-toi.html">Quay lại Lịch của tôi</a>'
        );
        return;
      }

      // If already has an active PENDING_CHANGE, block duplicate request cleanly
      if (raw.changeRequest && String(raw.changeRequest.status || '').toUpperCase() === 'PENDING_CHANGE') {
        renderPendingExistingState(full);
        return;
      }

      // Check modifiable policy (status pending/confirmed and >= 4h before start)
      var modCheck = STORE.canModifyBooking(raw, new Date());
      if (!modCheck.allowed) {
        renderStateCard(
          'error',
          'Không thể gửi yêu cầu đổi lịch cho bản ghi này',
          modCheck.reason,
          '<a class="rsch-btn rsch-btn--navy" href="lich-cua-toi.html">Quay lại Lịch của tôi</a>'
        );
        return;
      }

      uiState.booking = full;
      uiState.rawBooking = raw;
      uiState.facility = resolved.facility;
      uiState.room = resolved.room;
      uiState.proposedDate = full.date || getTodayIso();
      uiState.proposedStart = full.startTime || '08:00';
      uiState.proposedEnd = full.endTime || '09:00';
      uiState.reason = '';
      uiState.slotAnchorIndex = null;

      renderWorkspace();
      evaluateAndRenderAvailability();
    }

    function bindRetryButton() {
      var retryBtn = document.getElementById('rschRetryLoadBtn');
      if (retryBtn) {
        retryBtn.addEventListener('click', function () {
          loadAndBootstrap();
        });
      }
    }

    function buildTimeSelectOptions(selectedValue, isEnd) {
      var list = isEnd ? TIME_OPTIONS.slice(1) : TIME_OPTIONS.slice(0, -1);
      return list.map(function (t) {
        var sel = t === selectedValue ? ' selected' : '';
        return '<option value="' + t + '"' + sel + '>' + t + '</option>';
      }).join('');
    }

    function renderWorkspace() {
      var b = uiState.booking;
      var fac = uiState.facility;
      var room = uiState.room;
      var statusLabel = STORE.getStatusLabel(b.status);
      var statusPillClass = b.status === 'confirmed' ? 'rsch-pill--confirmed' : 'rsch-pill--pending';

      var equipItems = Array.isArray(b.roomEquipment) ? b.roomEquipment : [];
      var equipHtml = '';
      if (b.requestedEquipment) {
        equipHtml = escapeHtml(b.requestedEquipment);
      } else if (equipItems.length > 0) {
        equipHtml =
          '<span class="rsch-info-sub" style="margin-top:0;margin-bottom:4px;">Thiết bị tiêu chuẩn cấu hình theo phòng (rooms-data.js):</span>' +
          '<div class="rsch-equip-tags">' +
            equipItems.map(function (eq) {
              return '<span class="rsch-equip-tag">' + escapeHtml(eq) + '</span>';
            }).join('') +
          '</div>';
      } else {
        equipHtml = 'Không có yêu cầu thiết bị bổ sung';
      }

      var capacityText = b.roomCapacity || room.capacityLabel || room.capacity || '';
      var roomSubParts = [];
      if (capacityText) roomSubParts.push('Sức chứa: ' + capacityText);
      roomSubParts.push('Mã phòng: ' + room.id);

      var attendeesText = b.attendees ? (b.attendees + ' người') : 'Chưa cung cấp';
      var purposeText = b.eventTitle || b.purpose || b.topic || 'Chưa cung cấp';
      var noteText = b.extraNote || (b.purpose && b.purpose !== b.eventTitle ? b.purpose : '') || b.note || 'Không có ghi chú bổ sung';

      mountEl.innerHTML =
        // 1. 3-STEP WORKFLOW TIMELINE
        '<div class="rsch-timeline-card">' +
          '<div class="rsch-timeline-head">' +
            '<span class="rsch-timeline-kicker">QUY TRÌNH ĐỀ XUẤT ĐỔI LỊCH ĐẶT PHÒNG</span>' +
            '<a class="rsch-back-link" href="lich-cua-toi.html">← Quay lại Lịch của tôi</a>' +
          '</div>' +
          '<ol class="rsch-timeline" aria-label="Tiến trình đổi lịch">' +
            '<li class="rsch-timeline__step is-active">' +
              '<span class="rsch-timeline__num">1</span>' +
              '<div>' +
                '<span class="rsch-timeline__title">Kiểm tra lịch phòng trống</span>' +
                '<span class="rsch-timeline__desc">Đối chiếu cơ sở, phòng và khung giờ từ dữ liệu hiện có</span>' +
              '</div>' +
            '</li>' +
            '<li class="rsch-timeline__step">' +
              '<span class="rsch-timeline__num">2</span>' +
              '<div>' +
                '<span class="rsch-timeline__title">Gửi đề xuất đổi lịch</span>' +
                '<span class="rsch-timeline__desc">Lưu trạng thái Chờ xác nhận đổi lịch (giữ lịch gốc)</span>' +
              '</div>' +
            '</li>' +
            '<li class="rsch-timeline__step">' +
              '<span class="rsch-timeline__num">3</span>' +
              '<div>' +
                '<span class="rsch-timeline__title">CASIC xác nhận lịch mới</span>' +
                '<span class="rsch-timeline__desc">Cán bộ phụ trách kiểm tra và phản hồi chính thức</span>' +
              '</div>' +
            '</li>' +
          '</ol>' +
        '</div>' +

        // 2. MAIN 2-COLUMN WORKSPACE
        '<div class="rsch-grid">' +
          // KHU VỰC 1 — THÔNG TIN LỊCH HIỆN TẠI (12 FIELDS)
          '<section class="rsch-card rsch-card--current" aria-labelledby="rschCurrentTitle">' +
            '<div class="rsch-card__head">' +
              '<div>' +
                '<span class="rsch-card__kicker">KHU VỰC 1 • LỊCH HIỆN TẠI</span>' +
                '<h2 class="rsch-card__title" id="rschCurrentTitle">Thông tin lịch đặt hiện tại</h2>' +
              '</div>' +
              '<span class="rsch-pill rsch-pill--locked">Giữ nguyên lịch gốc</span>' +
            '</div>' +
            '<div class="rsch-card__body">' +
              '<div class="rsch-current-banner">' +
                '<div>' +
                  '<span class="rsch-code-label">Mã đặt phòng</span>' +
                  '<span class="rsch-code-val" id="rschCurrentCode">' + escapeHtml(b.code) + '</span>' +
                '</div>' +
                '<span class="rsch-pill ' + statusPillClass + '">' + escapeHtml(statusLabel) + '</span>' +
              '</div>' +

              '<dl class="rsch-info-grid">' +
                '<div class="rsch-info-item rsch-info-item--full">' +
                  '<dt>Cơ sở</dt>' +
                  '<dd>' + escapeHtml(fac.name) +
                    '<span class="rsch-info-sub">' + escapeHtml(fac.address) + ' (Mã: ' + escapeHtml(fac.id) + ')</span>' +
                  '</dd>' +
                '</div>' +
                '<div class="rsch-info-item rsch-info-item--full">' +
                  '<dt>Phòng / Không gian</dt>' +
                  '<dd>' + escapeHtml(room.name) +
                    '<span class="rsch-info-sub">' + escapeHtml(roomSubParts.join(' • ')) + '</span>' +
                  '</dd>' +
                '</div>' +
                '<div class="rsch-info-item">' +
                  '<dt>Ngày đặt hiện tại</dt>' +
                  '<dd>' + escapeHtml(b.dateDisplay) + '</dd>' +
                '</div>' +
                '<div class="rsch-info-item">' +
                  '<dt>Số lượng người</dt>' +
                  '<dd>' + escapeHtml(attendeesText) + '</dd>' +
                '</div>' +
                '<div class="rsch-info-item">' +
                  '<dt>Giờ bắt đầu</dt>' +
                  '<dd>' + escapeHtml(b.startTime || '—') + '</dd>' +
                '</div>' +
                '<div class="rsch-info-item">' +
                  '<dt>Giờ kết thúc</dt>' +
                  '<dd>' + escapeHtml(b.endTime || '—') + '</dd>' +
                '</div>' +
                '<div class="rsch-info-item">' +
                  '<dt>Họ tên người đăng ký</dt>' +
                  '<dd>' + escapeHtml(b.name || '—') + '</dd>' +
                '</div>' +
                '<div class="rsch-info-item">' +
                  '<dt>Đơn vị / Tổ chức</dt>' +
                  '<dd>' + escapeHtml(b.unit || 'Chưa cung cấp') + '</dd>' +
                '</div>' +
                '<div class="rsch-info-item rsch-info-item--full">' +
                  '<dt>Mục đích sử dụng</dt>' +
                  '<dd>' + escapeHtml(purposeText) + '</dd>' +
                '</div>' +
                '<div class="rsch-info-item rsch-info-item--full">' +
                  '<dt>Thiết bị yêu cầu</dt>' +
                  '<dd>' + equipHtml + '</dd>' +
                '</div>' +
                '<div class="rsch-info-item rsch-info-item--full">' +
                  '<dt>Ghi chú</dt>' +
                  '<dd>' + escapeHtml(noteText) + '</dd>' +
                '</div>' +
              '</dl>' +

              '<div class="rsch-preserve-note">' +
                'Thông tin đăng ký (họ tên, đơn vị, số điện thoại, email) đã được tự động giữ nguyên từ lịch gốc. Bạn chỉ cần chọn thời gian đề xuất mới và nhập lý do đổi lịch.' +
              '</div>' +
            '</div>' +
          '</section>' +

          // KHU VỰC 2 — THỜI GIAN ĐỀ XUẤT MỚI
          '<section class="rsch-card rsch-card--proposed" aria-labelledby="rschProposedTitle">' +
            '<div class="rsch-card__head">' +
              '<div>' +
                '<span class="rsch-card__kicker">KHU VỰC 2 • THỜI GIAN ĐỀ XUẤT MỚI</span>' +
                '<h2 class="rsch-card__title" id="rschProposedTitle">Chọn ngày &amp; khung giờ đề xuất mới</h2>' +
              '</div>' +
            '</div>' +
            '<div class="rsch-card__body">' +
              '<div class="rsch-fixed-room">' +
                '<div class="rsch-fixed-room__main">' +
                  '<strong>' + escapeHtml(room.name) + '</strong>' +
                  '<span>' + escapeHtml(fac.name) + ' • Giờ hoạt động: ' + escapeHtml(SCHED.OPERATING_HOURS.open + ' – ' + SCHED.OPERATING_HOURS.close) + '</span>' +
                '</div>' +
                '<span class="rsch-fixed-room__tag">Giữ nguyên cơ sở &amp; phòng</span>' +
              '</div>' +

              '<form id="rschForm" novalidate>' +
                '<div class="rsch-form-row">' +
                  '<div class="rsch-field">' +
                    '<label class="rsch-label" for="rschDate">Ngày đề xuất mới <span class="rsch-req">*</span></label>' +
                    '<input type="date" class="rsch-input" id="rschDate" min="' + escapeHtml(getTodayIso()) + '" value="' + escapeHtml(uiState.proposedDate) + '" required>' +
                    '<span class="rsch-field-err" id="errRschDate" role="alert"></span>' +
                  '</div>' +
                  '<div class="rsch-field">' +
                    '<label class="rsch-label" for="rschStart">Giờ bắt đầu <span class="rsch-req">*</span></label>' +
                    '<select class="rsch-select" id="rschStart" required>' + buildTimeSelectOptions(uiState.proposedStart, false) + '</select>' +
                    '<span class="rsch-field-err" id="errRschStart" role="alert"></span>' +
                  '</div>' +
                  '<div class="rsch-field">' +
                    '<label class="rsch-label" for="rschEnd">Giờ kết thúc <span class="rsch-req">*</span></label>' +
                    '<select class="rsch-select" id="rschEnd" required>' + buildTimeSelectOptions(uiState.proposedEnd, true) + '</select>' +
                    '<span class="rsch-field-err" id="errRschEnd" role="alert"></span>' +
                  '</div>' +
                '</div>' +

                // VISUAL TIME SLOTS FOR THE SELECTED DATE
                '<div class="rsch-slots-panel">' +
                  '<div class="rsch-slots-head">' +
                    '<span class="rsch-slots-title" id="rschSlotsDateLabel">Tình trạng khung giờ phòng</span>' +
                    '<span class="rsch-slots-hint">Nhấn khung giờ trống để chọn nhanh hoặc chỉnh ở ô giờ bên trên</span>' +
                  '</div>' +
                  '<div class="rsch-slots-grid" id="rschSlotsGrid" role="group" aria-label="Tình trạng khung giờ trong ngày"></div>' +
                  '<div class="rsch-slots-legend">' +
                    '<span class="rsch-legend-dot rsch-legend-dot--free"><i></i>Còn trống</span>' +
                    '<span class="rsch-legend-dot rsch-legend-dot--selected"><i></i>Đang đề xuất</span>' +
                    '<span class="rsch-legend-dot rsch-legend-dot--self"><i></i>Lịch hiện tại của bạn</span>' +
                    '<span class="rsch-legend-dot rsch-legend-dot--pending"><i></i>Chờ xác nhận</span>' +
                    '<span class="rsch-legend-dot rsch-legend-dot--confirmed"><i></i>Đã có lịch</span>' +
                    '<span class="rsch-legend-dot rsch-legend-dot--past"><i></i>Đã qua</span>' +
                  '</div>' +
                '</div>' +

                // LIVE AVAILABILITY STATUS BANNER
                '<div class="rsch-avail-banner rsch-avail-banner--neutral" id="rschAvailBanner" role="status" aria-live="polite"></div>' +

                // REASON TEXTAREA
                '<div class="rsch-field">' +
                  '<label class="rsch-label" for="rschReason">Lý do đổi lịch <span class="rsch-req">*</span></label>' +
                  '<textarea class="rsch-textarea" id="rschReason" placeholder="Nhập lý do cần thay đổi thời gian sử dụng phòng (ví dụ: điều chỉnh lịch họp với đối tác, thay đổi lịch trình diễn giả...)" required></textarea>' +
                  '<span class="rsch-field-err" id="errRschReason" role="alert"></span>' +
                '</div>' +

                // HONEST FRONTEND SCOPE DISCLAIMER
                '<div class="rsch-scope-note">' +
                  '<strong>Lưu ý về phạm vi dữ liệu Frontend:</strong> Kết quả kiểm tra phòng trống dựa trên dữ liệu hiện có trong trình duyệt này (<code>localStorage</code>), chưa đồng bộ đa người dùng qua máy chủ. Gửi đề xuất chỉ tạo yêu cầu <strong>Chờ xác nhận đổi lịch</strong> — lịch mới chỉ có hiệu lực sau khi cán bộ CASIC kiểm tra và xác nhận chính thức.' +
                '</div>' +

                '<div class="rsch-actions">' +
                  '<a class="rsch-btn rsch-btn--outline" id="rschBtnBack" href="lich-cua-toi.html">Quay lại</a>' +
                  '<button type="submit" class="rsch-btn rsch-btn--primary" id="rschBtnSubmit">Gửi yêu cầu đổi lịch</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</section>' +
        '</div>' +

        // 3. CONFIRMATION MODAL
        '<div class="rsch-modal" id="rschConfirmModal" role="dialog" aria-modal="true" aria-labelledby="rschModalTitle" hidden>' +
          '<div class="rsch-modal__dialog">' +
            '<div class="rsch-modal__head">' +
              '<h3 class="rsch-modal__title" id="rschModalTitle">Xác nhận gửi đề xuất đổi lịch</h3>' +
              '<button type="button" class="rsch-modal__close" id="rschModalClose" aria-label="Đóng hộp xác nhận">&times;</button>' +
            '</div>' +
            '<div class="rsch-modal__body" id="rschModalBody"></div>' +
            '<div class="rsch-modal__foot">' +
              '<button type="button" class="rsch-btn rsch-btn--outline" id="rschModalCancel">Hủy bỏ</button>' +
              '<button type="button" class="rsch-btn rsch-btn--primary" id="rschModalConfirm">Xác nhận gửi đề xuất</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      bindWorkspaceEvents();
    }

    function setFieldErr(id, inputEl, msg) {
      var errEl = document.getElementById(id);
      if (errEl) errEl.textContent = msg || '';
      if (inputEl) inputEl.classList.toggle('is-invalid', Boolean(msg));
    }

    function renderDaySlotGrid() {
      var gridEl = document.getElementById('rschSlotsGrid');
      var headEl = document.getElementById('rschSlotsDateLabel');
      if (!gridEl) return;

      var dateIso = uiState.proposedDate;
      if (headEl) {
        headEl.textContent = 'Tình trạng phòng ngày ' + (dateIso ? SCHED.formatDisplayDate(dateIso) : '—');
      }

      if (!dateIso || !SCHED.parseIsoDate(dateIso)) {
        gridEl.innerHTML = '<div style="grid-column:1/-1;font-size:0.84rem;color:#64748B;">Chọn ngày hợp lệ để xem tình trạng khung giờ.</div>';
        return;
      }

      var dayInfo = SCHED.getRescheduleDaySlotStates(uiState.facility.id, uiState.room.id, dateIso, {
        excludeBookingId: uiState.rawBooking.id,
        excludeBookingCode: uiState.rawBooking.code
      });

      if (!dayInfo.ok) {
        gridEl.innerHTML =
          '<div style="grid-column:1/-1;padding:10px;border-radius:10px;background:#FEF2F2;border:1px solid #FCA5A5;color:#991B1B;font-size:0.82rem;">' +
            '<strong>Không thể tải khung giờ phòng:</strong> ' + escapeHtml(dayInfo.reason) +
          '</div>';
        return;
      }

      var selStartMin = SCHED.timeToMinutes(uiState.proposedStart);
      var selEndMin = SCHED.timeToMinutes(uiState.proposedEnd);

      var statusTagMap = {
        available: 'Trống',
        current_self: 'Lịch hiện tại',
        confirmed: 'Đã có lịch',
        pending: 'Chờ duyệt',
        past: 'Đã qua'
      };

      gridEl.innerHTML = dayInfo.slots.map(function (slot) {
        var sMin = SCHED.timeToMinutes(slot.start);
        var eMin = SCHED.timeToMinutes(slot.end);
        var isSelected = selStartMin >= 0 && selEndMin > selStartMin && sMin < selEndMin && eMin > selStartMin && slot.selectable;
        var cls = 'rsch-slot-btn rsch-slot-btn--' + slot.status + (isSelected ? ' rsch-slot-btn--selected' : '');
        var tagText = isSelected ? 'Đang chọn' : (statusTagMap[slot.status] || '');
        var disabledAttr = slot.selectable ? '' : ' disabled';

        return (
          '<button type="button" class="' + cls + '" data-slot-index="' + slot.index + '" data-slot-start="' + slot.start + '" data-slot-end="' + slot.end + '"' + disabledAttr + '>' +
            '<span class="rsch-slot-btn__time">' + slot.start + ' – ' + slot.end + '</span>' +
            '<span class="rsch-slot-btn__tag">' + escapeHtml(tagText) + '</span>' +
          '</button>'
        );
      }).join('');
    }

    function evaluateAndRenderAvailability() {
      var banner = document.getElementById('rschAvailBanner');
      var submitBtn = document.getElementById('rschBtnSubmit');
      var b = uiState.booking;

      renderDaySlotGrid();

      var res = SCHED.checkRescheduleAvailability({
        facilityId: uiState.facility.id,
        roomId: uiState.room.id,
        date: uiState.proposedDate,
        startTime: uiState.proposedStart,
        endTime: uiState.proposedEnd,
        excludeBookingId: uiState.rawBooking.id,
        excludeBookingCode: uiState.rawBooking.code
      });

      var isUnchanged =
        res.ok &&
        uiState.proposedDate === b.date &&
        uiState.proposedStart === b.startTime &&
        uiState.proposedEnd === b.endTime;

      uiState.lastAvailability = Object.assign({}, res, { isUnchanged: isUnchanged });

      if (!banner) return uiState.lastAvailability;

      if (res.isDataError) {
        banner.className = 'rsch-avail-banner rsch-avail-banner--error';
        banner.innerHTML =
          '<svg class="rsch-avail-banner__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>' +
          '<div>' +
            '<span class="rsch-avail-banner__title">Lỗi đọc dữ liệu lịch phòng — không thể xác minh phòng trống</span>' +
            '<div>' + escapeHtml(res.reason) + '</div>' +
            '<button type="button" class="rsch-btn rsch-btn--outline rsch-btn--sm" id="rschInlineRetryBtn" style="margin-top:8px;">Thử kiểm tra lại</button>' +
          '</div>';
        var inlineRetry = document.getElementById('rschInlineRetryBtn');
        if (inlineRetry) {
          inlineRetry.addEventListener('click', function () {
            evaluateAndRenderAvailability();
          });
        }
        if (submitBtn) submitBtn.disabled = true;
        return uiState.lastAvailability;
      }

      if (!res.ok) {
        banner.className = 'rsch-avail-banner rsch-avail-banner--conflict';
        banner.innerHTML =
          '<svg class="rsch-avail-banner__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>' +
          '<div>' +
            '<span class="rsch-avail-banner__title">' + (res.isConflict ? 'Phòng đã có lịch trong khung giờ này' : 'Khung giờ đề xuất chưa hợp lệ') + '</span>' +
            '<div>' + escapeHtml(res.reason) + '</div>' +
          '</div>';
        if (submitBtn) submitBtn.disabled = true;
        return uiState.lastAvailability;
      }

      if (isUnchanged) {
        banner.className = 'rsch-avail-banner rsch-avail-banner--neutral';
        banner.innerHTML =
          '<svg class="rsch-avail-banner__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>' +
          '<div>' +
            '<span class="rsch-avail-banner__title">Đang chọn trùng với thời gian lịch hiện tại</span>' +
            '<div>Vui lòng chọn ngày hoặc khung giờ mới khác với lịch ban đầu (' + escapeHtml(b.timeRange + ' ngày ' + b.dateDisplay) + ') để tạo đề xuất đổi lịch.</div>' +
          '</div>';
        if (submitBtn) submitBtn.disabled = true;
        return uiState.lastAvailability;
      }

      banner.className = 'rsch-avail-banner rsch-avail-banner--available';
      banner.innerHTML =
        '<svg class="rsch-avail-banner__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>' +
        '<div>' +
          '<span class="rsch-avail-banner__title">Phòng còn trống (theo dữ liệu hiện có)</span>' +
          '<div>Khung giờ <strong>' + escapeHtml(uiState.proposedStart + ' – ' + uiState.proposedEnd) + '</strong> ngày <strong>' + escapeHtml(SCHED.formatDisplayDate(uiState.proposedDate)) + '</strong> (' + escapeHtml(res.durationDisplay) + ') hiện chưa ghi nhận trùng lịch tại ' + escapeHtml(uiState.room.name) + '.</div>' +
        '</div>';
      if (submitBtn) submitBtn.disabled = false;
      return uiState.lastAvailability;
    }

    function openConfirmModal() {
      var modal = document.getElementById('rschConfirmModal');
      var body = document.getElementById('rschModalBody');
      var confirmBtn = document.getElementById('rschModalConfirm');
      if (!modal || !body) return;

      var b = uiState.booking;
      var dur = (uiState.lastAvailability && uiState.lastAvailability.durationDisplay) || '';

      body.innerHTML =
        '<div id="rschModalError" class="rsch-modal__err" hidden></div>' +
        '<div class="rsch-compare">' +
          '<div class="rsch-compare__box rsch-compare__box--old">' +
            '<span class="rsch-compare__label">Lịch hiện tại (giữ nguyên)</span>' +
            '<span class="rsch-compare__time">' + escapeHtml(b.timeRange) + '</span>' +
            '<span class="rsch-compare__date">Ngày ' + escapeHtml(b.dateDisplay) + '</span>' +
          '</div>' +
          '<div class="rsch-compare__box rsch-compare__box--new">' +
            '<span class="rsch-compare__label">Lịch đề xuất mới</span>' +
            '<span class="rsch-compare__time">' + escapeHtml(uiState.proposedStart + ' – ' + uiState.proposedEnd) + '</span>' +
            '<span class="rsch-compare__date">Ngày ' + escapeHtml(SCHED.formatDisplayDate(uiState.proposedDate)) + (dur ? ' (' + escapeHtml(dur) + ')' : '') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="rsch-modal-summary">' +
          '<div class="rsch-modal-summary__row"><span>Mã đặt phòng</span><strong>' + escapeHtml(b.code) + '</strong></div>' +
          '<div class="rsch-modal-summary__row"><span>Cơ sở</span><strong>' + escapeHtml(uiState.facility.name) + '</strong></div>' +
          '<div class="rsch-modal-summary__row"><span>Phòng</span><strong>' + escapeHtml(uiState.room.name) + '</strong></div>' +
          '<div class="rsch-modal-summary__row"><span>Lý do đổi lịch</span><strong>' + escapeHtml(uiState.reason) + '</strong></div>' +
        '</div>' +
        '<div class="rsch-modal__alert">' +
          'Sau khi gửi, hệ thống sẽ tạo bản ghi đề xuất gắn với mã <strong>' + escapeHtml(b.code) + '</strong> ở trạng thái <strong>Chờ xác nhận đổi lịch</strong>. Lịch đặt ban đầu không bị xóa hay ghi đè cho đến khi CASIC xác nhận.' +
        '</div>';

      if (confirmBtn) {
        confirmBtn.disabled = false;
        confirmBtn.textContent = 'Xác nhận gửi đề xuất';
      }
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      if (confirmBtn) confirmBtn.focus();
    }

    function closeConfirmModal() {
      var modal = document.getElementById('rschConfirmModal');
      if (modal) modal.hidden = true;
      document.body.style.overflow = '';
    }

    function showModalError(msg) {
      var err = document.getElementById('rschModalError');
      if (!err) return;
      err.textContent = msg;
      err.hidden = false;
    }

    function handleFinalConfirmSubmit() {
      if (uiState.isSubmitting) return;
      uiState.isSubmitting = true;

      var confirmBtn = document.getElementById('rschModalConfirm');
      var cancelBtn = document.getElementById('rschModalCancel');
      if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Đang lưu đề xuất...';
      }
      if (cancelBtn) cancelBtn.disabled = true;

      var result = STORE.submitChangeRequest({
        bookingId: uiState.rawBooking.id,
        bookingCode: uiState.rawBooking.code,
        newDate: uiState.proposedDate,
        newStartTime: uiState.proposedStart,
        newEndTime: uiState.proposedEnd,
        reason: uiState.reason,
        actor: getActiveSession()
      });

      if (!result.ok) {
        uiState.isSubmitting = false;
        if (confirmBtn) {
          confirmBtn.disabled = false;
          confirmBtn.textContent = 'Xác nhận gửi đề xuất';
        }
        if (cancelBtn) cancelBtn.disabled = false;
        showModalError(result.error || 'Không thể gửi đề xuất đổi lịch. Vui lòng kiểm tra lại khung giờ.');
        evaluateAndRenderAvailability();
        return;
      }

      // Redirect cleanly to My Bookings with rescheduled code feedback
      document.body.style.overflow = '';
      window.location.href = 'lich-cua-toi.html?rescheduled=' + encodeURIComponent(result.booking.code);
    }

    function bindWorkspaceEvents() {
      var dateInput = document.getElementById('rschDate');
      var startSelect = document.getElementById('rschStart');
      var endSelect = document.getElementById('rschEnd');
      var reasonInput = document.getElementById('rschReason');
      var slotsGrid = document.getElementById('rschSlotsGrid');
      var form = document.getElementById('rschForm');
      var modal = document.getElementById('rschConfirmModal');
      var modalClose = document.getElementById('rschModalClose');
      var modalCancel = document.getElementById('rschModalCancel');
      var modalConfirm = document.getElementById('rschModalConfirm');

      if (dateInput) {
        dateInput.addEventListener('change', function () {
          uiState.proposedDate = dateInput.value;
          uiState.slotAnchorIndex = null;
          setFieldErr('errRschDate', dateInput, '');
          evaluateAndRenderAvailability();
        });
      }

      if (startSelect) {
        startSelect.addEventListener('change', function () {
          uiState.proposedStart = startSelect.value;
          uiState.slotAnchorIndex = null;
          // Auto-bump end time by +1h if end <= start
          if (SCHED.timeToMinutes(uiState.proposedEnd) <= SCHED.timeToMinutes(uiState.proposedStart)) {
            var nextMin = Math.min(SCHED.timeToMinutes(uiState.proposedStart) + 60, SCHED.timeToMinutes('17:00'));
            var nextEnd = SCHED.pad2(Math.floor(nextMin / 60)) + ':' + SCHED.pad2(nextMin % 60);
            if (TIME_OPTIONS.indexOf(nextEnd) !== -1) {
              uiState.proposedEnd = nextEnd;
              if (endSelect) endSelect.value = nextEnd;
            }
          }
          setFieldErr('errRschStart', startSelect, '');
          setFieldErr('errRschEnd', endSelect, '');
          evaluateAndRenderAvailability();
        });
      }

      if (endSelect) {
        endSelect.addEventListener('change', function () {
          uiState.proposedEnd = endSelect.value;
          uiState.slotAnchorIndex = null;
          setFieldErr('errRschEnd', endSelect, '');
          evaluateAndRenderAvailability();
        });
      }

      if (reasonInput) {
        reasonInput.addEventListener('input', function () {
          uiState.reason = reasonInput.value;
          if (reasonInput.classList.contains('is-invalid') && reasonInput.value.trim().length >= 5) {
            setFieldErr('errRschReason', reasonInput, '');
          }
        });
      }

      if (slotsGrid) {
        slotsGrid.addEventListener('click', function (e) {
          var btn = e.target.closest('.rsch-slot-btn');
          if (!btn || btn.disabled) return;
          var idx = parseInt(btn.getAttribute('data-slot-index'), 10);
          var slotStart = btn.getAttribute('data-slot-start');
          var slotEnd = btn.getAttribute('data-slot-end');

          // Allow extending contiguous range when clicking a later slot in same session
          if (uiState.slotAnchorIndex !== null && idx > uiState.slotAnchorIndex) {
            var anchorSlot = SCHED.TIME_SLOTS[uiState.slotAnchorIndex];
            var testAvail = SCHED.checkRescheduleAvailability({
              facilityId: uiState.facility.id,
              roomId: uiState.room.id,
              date: uiState.proposedDate,
              startTime: anchorSlot.start,
              endTime: slotEnd,
              excludeBookingId: uiState.rawBooking.id,
              excludeBookingCode: uiState.rawBooking.code
            });
            if (testAvail.ok) {
              uiState.proposedStart = anchorSlot.start;
              uiState.proposedEnd = slotEnd;
              uiState.slotAnchorIndex = null;
            } else {
              uiState.proposedStart = slotStart;
              uiState.proposedEnd = slotEnd;
              uiState.slotAnchorIndex = idx;
            }
          } else {
            uiState.proposedStart = slotStart;
            uiState.proposedEnd = slotEnd;
            uiState.slotAnchorIndex = idx;
          }

          if (startSelect) startSelect.value = uiState.proposedStart;
          if (endSelect) endSelect.value = uiState.proposedEnd;
          setFieldErr('errRschStart', startSelect, '');
          setFieldErr('errRschEnd', endSelect, '');
          evaluateAndRenderAvailability();
        });
      }

      if (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var valid = true;

          // Step 1: Validate all fields
          if (!uiState.proposedDate || !SCHED.parseIsoDate(uiState.proposedDate)) {
            setFieldErr('errRschDate', dateInput, 'Vui lòng chọn ngày đề xuất hợp lệ.');
            valid = false;
          } else {
            setFieldErr('errRschDate', dateInput, '');
          }

          if (SCHED.timeToMinutes(uiState.proposedEnd) <= SCHED.timeToMinutes(uiState.proposedStart)) {
            setFieldErr('errRschEnd', endSelect, 'Giờ kết thúc phải lớn hơn giờ bắt đầu.');
            valid = false;
          } else {
            setFieldErr('errRschEnd', endSelect, '');
          }

          uiState.reason = reasonInput ? reasonInput.value.trim() : '';
          if (uiState.reason.length < 5) {
            setFieldErr('errRschReason', reasonInput, 'Vui lòng nhập lý do đổi lịch (tối thiểu 5 ký tự).');
            valid = false;
          } else {
            setFieldErr('errRschReason', reasonInput, '');
          }

          // Step 2: Re-check real-data room availability right before opening modal
          var latestAvail = evaluateAndRenderAvailability();
          if (!valid || !latestAvail.ok || latestAvail.isUnchanged) {
            return;
          }

          // Step 3: Open Confirmation Modal
          openConfirmModal();
        });
      }

      if (modalClose) modalClose.addEventListener('click', closeConfirmModal);
      if (modalCancel) modalCancel.addEventListener('click', closeConfirmModal);
      if (modal) {
        modal.addEventListener('click', function (e) {
          if (e.target === modal && !uiState.isSubmitting) closeConfirmModal();
        });
      }
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && modal && !modal.hidden && !uiState.isSubmitting) {
          closeConfirmModal();
        }
      });

      if (modalConfirm) {
        modalConfirm.addEventListener('click', handleFinalConfirmSubmit);
      }

      // React if auth changes (e.g. user signs out in header)
      window.addEventListener('casic:auth:changed', function () {
        closeConfirmModal();
        loadAndBootstrap();
      });
    }

    loadAndBootstrap();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRescheduleMode);
  } else {
    initRescheduleMode();
  }
})();
