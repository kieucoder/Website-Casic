/* ==========================================================================
   CASIC.VN — Logic trang "Lịch hẹn của tôi" (js/my-bookings.js)
   - Phân loại tự động "Sắp tới" và "Đã qua" bằng so sánh Date cục bộ.
   - Hộp xác nhận hủy hiển thị ngay bên trong thẻ lịch hẹn.
   - Khóa nút Đổi lịch / Hủy lịch kèm giải thích khi còn dưới 4 giờ.
   - Toàn bộ dữ liệu người dùng hiển thị bằng textContent để chống XSS.
   ========================================================================== */

(function () {
  'use strict';

  const CONFIG = window.BOOKING_CONFIG;
  const STORE = window.CASIC_BOOKING_STORE;

  if (!CONFIG || !STORE) return;

  const state = {
    activeTab: 'upcoming',      // 'upcoming' | 'past'
    confirmingCancelId: null,   // ID lịch đang mở hộp xác nhận hủy ngay trong thẻ
    viewingChangeDetailId: null // ID lịch đang mở bảng xem chi tiết đề xuất đổi lịch
  };

  const el = {
    tabUpcoming: document.getElementById('myTabUpcoming'),
    tabPast: document.getElementById('myTabPast'),
    upcomingCount: document.getElementById('myUpcomingCount'),
    pastCount: document.getElementById('myPastCount'),
    list: document.getElementById('myBookingsList'),
    banner: document.getElementById('myStatusBanner')
  };

  /**
   * Hiển thị dòng thông báo phản hồi nhẹ ở đầu danh sách.
   */
  function showBanner(message, isError) {
    el.banner.hidden = false;
    el.banner.className = 'bk-banner ' + (isError ? 'bk-banner--error' : 'bk-banner--info');
    el.banner.textContent = message;
  }

  /**
   * Lấy số ngày (DD) và nhãn tháng (ThMM) cho ô ngày nền navy.
   */
  function getDateBlockParts(dateStr) {
    const d = STORE.buildLocalDateTime(dateStr, '00:00');
    if (!d) return { day: '--', month: 'Th--' };
    return {
      day: window.CASIC_BOOKING_HELPERS.pad2(d.getDate()),
      month: 'Th' + window.CASIC_BOOKING_HELPERS.pad2(d.getMonth() + 1)
    };
  }

  /**
   * Lấy phiên đăng nhập hiện tại (nếu có).
   */
  function getActiveSession() {
    if (window.CASIC_AUTH_SESSION && typeof window.CASIC_AUTH_SESSION.getSession === 'function') {
      return window.CASIC_AUTH_SESSION.getSession();
    }
    return null;
  }

  /**
   * Lọc danh sách lịch theo đúng quyền & chủ sở hữu tài khoản:
   * - Admin: xem toàn bộ lịch hẹn
   * - User đã đăng nhập: CHỈ xem lịch hẹn gắn với ID tài khoản của chính mình
   * - Chưa đăng nhập (khách): chỉ xem lịch khách đặt ẩn danh (không lộ lịch riêng của tài khoản đã đăng xuất)
   */
  function filterBookingsForSession(allBookings, session) {
    if (!Array.isArray(allBookings)) return [];
    if (session && session.role === 'admin') {
      return allBookings;
    }
    if (session && session.id) {
      return allBookings.filter(function (b) {
        return b && b.userId === session.id;
      });
    }
    return allBookings.filter(function (b) {
      return b && !b.userId;
    });
  }

  /**
   * Dựng trạng thái trống khi không có lịch hẹn.
   */
  function createEmptyState(hasAnyBooking, session, hasHiddenAccountBookings) {
    const wrap = document.createElement('div');
    wrap.className = 'bk-empty';

    const title = document.createElement('h2');
    title.className = 'bk-empty__title';
    title.textContent = session
      ? 'Tài khoản của bạn chưa có lịch hẹn nào'
      : 'Bạn chưa có lịch hẹn nào';

    const desc = document.createElement('p');
    desc.className = 'bk-empty__desc';
    if (hasAnyBooking) {
      desc.textContent = state.activeTab === 'upcoming'
        ? 'Hiện chưa có lịch hẹn sắp tới nào. Bạn có thể chuyển sang tab Đã qua hoặc đặt lịch mới.'
        : 'Chưa có lịch hẹn nào trong mục Đã qua.';
    } else if (session) {
      desc.textContent = 'Chưa có yêu cầu đặt lịch nào gắn với tài khoản ' + session.fullName + ' (@' + session.username + '). Hãy đặt phòng hoặc đăng ký tư vấn mới ngay.';
    } else if (hasHiddenAccountBookings) {
      desc.textContent = 'Bạn đã đăng xuất. Đăng nhập lại tài khoản để xem các lịch hẹn đã lưu của mình hoặc đặt lịch mới.';
    } else {
      desc.textContent = 'Chọn chủ đề và khung giờ phù hợp để kết nối cùng chuyên viên CASIC.';
    }

    const actionsRow = document.createElement('div');
    actionsRow.style.display = 'flex';
    actionsRow.style.flexWrap = 'wrap';
    actionsRow.style.justifyContent = 'center';
    actionsRow.style.gap = '0.65rem';

    const cta = document.createElement('a');
    cta.className = 'bk-btn bk-btn--primary';
    cta.href = 'dat-lich.html';
    cta.textContent = 'Đặt lịch mới';
    actionsRow.appendChild(cta);

    if (!session) {
      const loginLink = document.createElement('a');
      loginLink.className = 'bk-btn bk-btn--outline';
      loginLink.href = 'tai-khoan.html?mode=login';
      loginLink.textContent = 'Đăng nhập tài khoản';
      actionsRow.appendChild(loginLink);
    }

    wrap.appendChild(title);
    wrap.appendChild(desc);
    wrap.appendChild(actionsRow);
    return wrap;
  }

  /**
   * Định dạng mốc ISO thành DD/MM/YYYY HH:mm.
   */
  function formatDateTimeVN(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return String(isoStr);
    const pad2 = window.CASIC_BOOKING_HELPERS.pad2;
    return (
      pad2(d.getDate()) + '/' +
      pad2(d.getMonth() + 1) + '/' +
      d.getFullYear() + ' ' +
      pad2(d.getHours()) + ':' +
      pad2(d.getMinutes())
    );
  }

  /**
   * Đọc trạng thái thực tế của đề xuất đổi lịch (nếu có) gắn trên lịch đặt.
   */
  function getEffectiveChangeMeta(booking) {
    if (!booking || !booking.changeRequest) return null;
    if (booking.status === 'canceled' || booking.status === 'done') return null;

    const cr = booking.changeRequest;
    const st = String(cr.status || '').toUpperCase();

    if (st === 'PENDING_CHANGE') {
      return {
        kind: 'pending',
        request: cr,
        badgeClass: 'bk-badge--pending-change',
        boxClass: 'bk-change-box',
        label: STORE.getStatusLabel('PENDING_CHANGE')
      };
    }
    if (st === 'APPROVED_CHANGE' || st === 'APPROVED') {
      return {
        kind: 'approved',
        request: cr,
        badgeClass: 'bk-badge--approved-change',
        boxClass: 'bk-change-box bk-change-box--approved',
        label: STORE.getStatusLabel('APPROVED_CHANGE')
      };
    }
    if (st === 'REJECTED_CHANGE' || st === 'REJECTED') {
      return {
        kind: 'rejected',
        request: cr,
        badgeClass: 'bk-badge--rejected-change',
        boxClass: 'bk-change-box bk-change-box--rejected',
        label: STORE.getStatusLabel('REJECTED_CHANGE')
      };
    }
    return null;
  }

  /**
   * Tạo khối tóm tắt đề xuất đổi lịch hiển thị trực tiếp bên trong thẻ lịch đặt.
   */
  function buildChangeSummaryBox(booking, changeMeta) {
    const cr = changeMeta.request;
    const box = document.createElement('div');
    box.className = changeMeta.boxClass;
    box.setAttribute('data-change-status', cr.status);

    // Header
    const head = document.createElement('div');
    head.className = 'bk-change-box__head';

    const title = document.createElement('span');
    title.className = 'bk-change-box__title';
    title.textContent = 'Đề xuất thay đổi lịch đặt phòng';

    const timeMeta = document.createElement('span');
    timeMeta.className = 'bk-change-box__time-meta';
    timeMeta.textContent = 'Ngày gửi yêu cầu: ' + formatDateTimeVN(cr.requestedAt);

    head.appendChild(title);
    head.appendChild(timeMeta);
    box.appendChild(head);

    // Compare old vs new schedule
    const compare = document.createElement('div');
    compare.className = 'bk-change-compare';

    const oldBox = document.createElement('div');
    oldBox.className = 'bk-change-slot';
    const oldLabel = document.createElement('span');
    oldLabel.className = 'bk-change-slot__label';
    oldLabel.textContent = 'Thời gian đăng ký ban đầu (giữ nguyên)';
    const oldVal = document.createElement('span');
    oldVal.className = 'bk-change-slot__value';
    const origTime = cr.originalTimeRange || booking.timeRange || STORE.formatSlotRange(booking.slot);
    const origDate = cr.originalDateDisplay || booking.dateDisplay || STORE.formatDisplayDate(booking.date);
    oldVal.textContent = origTime + ' • Ngày ' + origDate;
    oldBox.appendChild(oldLabel);
    oldBox.appendChild(oldVal);

    const newBox = document.createElement('div');
    newBox.className = 'bk-change-slot bk-change-slot--new';
    const newLabel = document.createElement('span');
    newLabel.className = 'bk-change-slot__label';
    newLabel.textContent = 'Thời gian đề xuất mới';
    const newVal = document.createElement('span');
    newVal.className = 'bk-change-slot__value';
    newVal.textContent = (cr.proposedTimeRange || '') + ' • Ngày ' + (cr.proposedDateDisplay || STORE.formatDisplayDate(cr.proposedDate));
    newBox.appendChild(newLabel);
    newBox.appendChild(newVal);

    compare.appendChild(oldBox);
    compare.appendChild(newBox);
    box.appendChild(compare);

    // Meta lines: reason & processing status
    const metaWrap = document.createElement('div');
    metaWrap.className = 'bk-change-meta';

    const reasonLine = document.createElement('div');
    const reasonStrong = document.createElement('strong');
    reasonStrong.textContent = 'Lý do đổi lịch: ';
    reasonLine.appendChild(reasonStrong);
    reasonLine.appendChild(document.createTextNode(cr.reason || '—'));
    metaWrap.appendChild(reasonLine);

    const statusLine = document.createElement('div');
    const statusStrong = document.createElement('strong');
    statusStrong.textContent = 'Trạng thái xử lý: ';
    statusLine.appendChild(statusStrong);
    statusLine.appendChild(document.createTextNode(changeMeta.label + ' (Lịch gốc: ' + STORE.getStatusLabel(booking.status) + ')'));
    metaWrap.appendChild(statusLine);

    if (cr.reviewNote) {
      const reviewLine = document.createElement('div');
      const reviewStrong = document.createElement('strong');
      reviewStrong.textContent = 'Phản hồi CASIC: ';
      reviewLine.appendChild(reviewStrong);
      reviewLine.appendChild(document.createTextNode(cr.reviewNote));
      metaWrap.appendChild(reviewLine);
    }

    box.appendChild(metaWrap);

    // Mini 3-step timeline
    const timeline = document.createElement('ol');
    timeline.className = 'bk-change-timeline';
    timeline.setAttribute('aria-label', 'Tiến độ xử lý yêu cầu đổi lịch');

    const stepDefs = [
      { label: 'Lịch gốc được giữ', stateClass: 'is-done' },
      {
        label: 'Đã gửi đề xuất đổi lịch',
        stateClass: changeMeta.kind === 'pending' ? 'is-pending' : (changeMeta.kind === 'approved' ? 'is-done' : 'is-rejected')
      },
      {
        label: changeMeta.kind === 'approved'
          ? 'CASIC đã chấp nhận'
          : (changeMeta.kind === 'rejected' ? 'CASIC từ chối' : 'Chờ CASIC xác nhận'),
        stateClass: changeMeta.kind === 'approved' ? 'is-done' : (changeMeta.kind === 'rejected' ? 'is-rejected' : '')
      }
    ];

    stepDefs.forEach(function (sd) {
      const li = document.createElement('li');
      li.className = 'bk-change-timeline__step' + (sd.stateClass ? ' ' + sd.stateClass : '');
      const dot = document.createElement('span');
      dot.className = 'bk-change-timeline__dot';
      dot.setAttribute('aria-hidden', 'true');
      const txt = document.createElement('span');
      txt.textContent = sd.label;
      li.appendChild(dot);
      li.appendChild(txt);
      timeline.appendChild(li);
    });

    box.appendChild(timeline);
    return box;
  }

  /**
   * Tạo bảng chi tiết đầy đủ yêu cầu đổi lịch khi khách nhấn "Xem chi tiết yêu cầu".
   */
  function buildChangeDetailPanel(booking, changeMeta) {
    const cr = changeMeta.request;
    const panel = document.createElement('div');
    panel.className = 'bk-change-detail';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'Chi tiết yêu cầu đổi lịch');

    const head = document.createElement('div');
    head.className = 'bk-change-detail__head';

    const title = document.createElement('h3');
    title.className = 'bk-change-detail__title';
    title.textContent = 'Chi tiết yêu cầu đổi lịch (' + (cr.id || booking.code) + ')';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'bk-btn bk-btn--outline bk-btn--sm';
    closeBtn.textContent = 'Đóng chi tiết';
    closeBtn.addEventListener('click', function () {
      state.viewingChangeDetailId = null;
      render();
    });

    head.appendChild(title);
    head.appendChild(closeBtn);
    panel.appendChild(head);

    const grid = document.createElement('dl');
    grid.className = 'bk-change-detail__grid';

    const rows = [
      { label: 'Mã đặt phòng gốc', val: booking.code },
      { label: 'Trạng thái yêu cầu', val: changeMeta.label },
      { label: 'Cơ sở', val: cr.facilityName || booking.facilityName || '—' },
      { label: 'Phòng / Không gian', val: cr.roomName || booking.roomName || '—' },
      {
        label: 'Thời gian ban đầu (đang giữ)',
        val: (cr.originalTimeRange || booking.timeRange || STORE.formatSlotRange(booking.slot)) + ' • Ngày ' + (cr.originalDateDisplay || STORE.formatDisplayDate(booking.date))
      },
      {
        label: 'Thời gian đề xuất mới',
        val: (cr.proposedTimeRange || '') + ' • Ngày ' + (cr.proposedDateDisplay || STORE.formatDisplayDate(cr.proposedDate)) +
          (cr.proposedDurationDisplay ? ' (' + cr.proposedDurationDisplay + ')' : '')
      },
      {
        label: 'Người gửi yêu cầu',
        val: (cr.requestedBy && cr.requestedBy.fullName ? cr.requestedBy.fullName : booking.name) +
          (cr.requestedBy && cr.requestedBy.username ? ' (@' + cr.requestedBy.username + ')' : '')
      },
      { label: 'Thời điểm gửi yêu cầu', val: formatDateTimeVN(cr.requestedAt) },
      { label: 'Lý do đổi lịch', val: cr.reason || '—', full: true }
    ];

    rows.forEach(function (row) {
      const wrap = document.createElement('div');
      wrap.className = 'bk-change-detail__item' + (row.full ? ' bk-change-detail__item--full' : '');
      const dt = document.createElement('dt');
      dt.textContent = row.label;
      const dd = document.createElement('dd');
      dd.textContent = row.val;
      wrap.appendChild(dt);
      wrap.appendChild(dd);
      grid.appendChild(wrap);
    });

    panel.appendChild(grid);

    const note = document.createElement('p');
    note.className = 'bk-change-detail__note';
    note.textContent =
      'Phạm vi lưu trữ Frontend: Yêu cầu đổi lịch hiện được lưu cục bộ trên trình duyệt này (localStorage) gắn với mã lịch gốc ' +
      booking.code +
      '. Lịch đặt ban đầu không bị ghi đè hay xóa bỏ cho đến khi cán bộ CASIC xác nhận chính thức qua hệ thống quản trị.';
    panel.appendChild(note);

    return panel;
  }

  /**
   * Tạo DOM thẻ lịch hẹn hoàn toàn bằng createElement + textContent (chống XSS tuyệt đối).
   */
  function createBookingCard(booking, nowDate) {
    const card = document.createElement('article');
    card.className = 'bk-my-card';
    card.setAttribute('data-booking-id', booking.id);

    const changeMeta = getEffectiveChangeMeta(booking);
    const hasPendingChange = Boolean(changeMeta && changeMeta.kind === 'pending');

    const mainRow = document.createElement('div');
    mainRow.className = 'bk-my-card__main';

    // Bên trái: Khối ngày + thông tin lịch
    const left = document.createElement('div');
    left.className = 'bk-my-card__left';

    const dateParts = getDateBlockParts(booking.date);
    const dateBlock = document.createElement('div');
    dateBlock.className = 'bk-date-block';
    dateBlock.setAttribute('aria-label', 'Ngày ' + STORE.formatDisplayDate(booking.date));

    const daySpan = document.createElement('span');
    daySpan.className = 'bk-date-block__day';
    daySpan.textContent = dateParts.day;

    const monthSpan = document.createElement('span');
    monthSpan.className = 'bk-date-block__month';
    monthSpan.textContent = dateParts.month;

    dateBlock.appendChild(daySpan);
    dateBlock.appendChild(monthSpan);

    const info = document.createElement('div');
    info.className = 'bk-my-card__info';

    const topRow = document.createElement('div');
    topRow.className = 'bk-my-card__top';

    const topicEl = document.createElement('h2');
    topicEl.className = 'bk-my-card__topic';
    topicEl.textContent = booking.topic;

    const badge = document.createElement('span');
    if (changeMeta) {
      badge.className = 'bk-badge ' + changeMeta.badgeClass;
      badge.textContent = changeMeta.label;
    } else {
      badge.className = 'bk-badge bk-badge--' + (booking.status || 'pending');
      badge.textContent = STORE.getStatusLabel(booking.status);
    }

    topRow.appendChild(topicEl);
    topRow.appendChild(badge);

    const modeInfo = STORE.getModeInfo(booking.mode);
    const displayTime = booking.timeRange || (booking.serviceType === 'event' ? booking.dateDisplay : STORE.formatSlotRange(booking.slot));
    const displayMode = booking.modeLabel || modeInfo.label;
    const displayLocation = booking.locationText || modeInfo.locationText;
    const metaParts = [displayTime, displayMode, displayLocation].filter(Boolean);
    const meta = document.createElement('div');
    meta.className = 'bk-my-card__meta';
    meta.textContent = metaParts.join(' • ');

    const sub = document.createElement('div');
    sub.className = 'bk-my-card__sub';
    const subParts = ['Mã: ' + booking.code, booking.name];
    if (booking.unit) subParts.push(booking.unit);
    sub.textContent = subParts.join(' • ');

    info.appendChild(topRow);
    info.appendChild(meta);
    info.appendChild(sub);

    if (booking.note) {
      const noteLine = document.createElement('div');
      noteLine.className = 'bk-my-card__sub';
      noteLine.textContent = 'Nội dung: ' + booking.note;
      info.appendChild(noteLine);
    }

    left.appendChild(dateBlock);
    left.appendChild(info);
    mainRow.appendChild(left);

    // Bên phải: Nút thao tác
    const isActiveUpcoming =
      (booking.status === 'pending' || booking.status === 'confirmed') &&
      STORE.isUpcomingBooking(booking, nowDate);

    let lockReason = '';

    if (isActiveUpcoming) {
      const modCheck = STORE.canModifyBooking(booking, nowDate);
      const actions = document.createElement('div');
      actions.className = 'bk-my-card__actions';

      if (modCheck.allowed) {
        if (hasPendingChange) {
          // Đang có yêu cầu đổi lịch chờ duyệt -> chỉ hiển thị Xem chi tiết yêu cầu (ngăn gửi trùng lặp) + Hủy lịch
          const detailBtn = document.createElement('button');
          detailBtn.type = 'button';
          detailBtn.className = 'bk-btn bk-btn--outline bk-btn--sm';
          detailBtn.setAttribute('data-action', 'view-change-detail');
          detailBtn.setAttribute('aria-expanded', String(state.viewingChangeDetailId === booking.id));
          detailBtn.textContent = state.viewingChangeDetailId === booking.id ? 'Ẩn chi tiết' : 'Xem chi tiết yêu cầu';
          detailBtn.addEventListener('click', function () {
            state.viewingChangeDetailId = state.viewingChangeDetailId === booking.id ? null : booking.id;
            render();
          });
          actions.appendChild(detailBtn);
        } else {
          // Điều hướng động đến đúng cơ sở & phòng của lịch đặt
          const editLink = document.createElement('a');
          editLink.className = 'bk-btn bk-btn--outline bk-btn--sm';
          editLink.setAttribute('data-action', 'reschedule');
          editLink.setAttribute('data-booking-id', booking.id);
          editLink.setAttribute('data-booking-code', booking.code || '');
          editLink.href = typeof STORE.buildRescheduleUrl === 'function'
            ? STORE.buildRescheduleUrl(booking)
            : ('dat-lich.html?edit=' + encodeURIComponent(booking.id));
          editLink.textContent = 'Đổi lịch';
          actions.appendChild(editLink);

          if (changeMeta) {
            const detailBtn = document.createElement('button');
            detailBtn.type = 'button';
            detailBtn.className = 'bk-btn bk-btn--outline bk-btn--sm';
            detailBtn.setAttribute('data-action', 'view-change-detail');
            detailBtn.textContent = state.viewingChangeDetailId === booking.id ? 'Ẩn chi tiết' : 'Xem chi tiết yêu cầu';
            detailBtn.addEventListener('click', function () {
              state.viewingChangeDetailId = state.viewingChangeDetailId === booking.id ? null : booking.id;
              render();
            });
            actions.appendChild(detailBtn);
          }
        }

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'bk-btn bk-btn--danger-outline bk-btn--sm';
        cancelBtn.textContent = 'Hủy lịch';
        cancelBtn.setAttribute('aria-expanded', String(state.confirmingCancelId === booking.id));
        cancelBtn.addEventListener('click', function () {
          state.confirmingCancelId = state.confirmingCancelId === booking.id ? null : booking.id;
          render();
        });

        actions.appendChild(cancelBtn);
      } else {
        // Còn dưới 4 giờ: vô hiệu hóa nút kèm dòng giải thích
        if (changeMeta) {
          const detailBtn = document.createElement('button');
          detailBtn.type = 'button';
          detailBtn.className = 'bk-btn bk-btn--outline bk-btn--sm';
          detailBtn.textContent = state.viewingChangeDetailId === booking.id ? 'Ẩn chi tiết' : 'Xem chi tiết yêu cầu';
          detailBtn.addEventListener('click', function () {
            state.viewingChangeDetailId = state.viewingChangeDetailId === booking.id ? null : booking.id;
            render();
          });
          actions.appendChild(detailBtn);
        } else {
          const editDisabled = document.createElement('button');
          editDisabled.type = 'button';
          editDisabled.className = 'bk-btn bk-btn--outline bk-btn--sm';
          editDisabled.disabled = true;
          editDisabled.textContent = 'Đổi lịch';
          actions.appendChild(editDisabled);
        }

        const cancelDisabled = document.createElement('button');
        cancelDisabled.type = 'button';
        cancelDisabled.className = 'bk-btn bk-btn--danger-outline bk-btn--sm';
        cancelDisabled.disabled = true;
        cancelDisabled.textContent = 'Hủy lịch';

        actions.appendChild(cancelDisabled);
        lockReason = modCheck.reason;
      }

      mainRow.appendChild(actions);
    }

    card.appendChild(mainRow);

    // Hiển thị khối đề xuất đổi lịch & bảng chi tiết ngay bên dưới thông tin chính
    if (changeMeta) {
      card.appendChild(buildChangeSummaryBox(booking, changeMeta));
      if (state.viewingChangeDetailId === booking.id) {
        card.appendChild(buildChangeDetailPanel(booking, changeMeta));
      }
    }

    if (lockReason) {
      const lockNote = document.createElement('p');
      lockNote.className = 'bk-my-card__lock-note';
      lockNote.textContent = lockReason;
      card.appendChild(lockNote);
    }

    // Hộp xác nhận hủy hiển thị ngay bên trong thẻ khi khách bấm "Hủy lịch"
    if (isActiveUpcoming && state.confirmingCancelId === booking.id) {
      const confirmBox = document.createElement('div');
      confirmBox.className = 'bk-inline-confirm';
      confirmBox.setAttribute('role', 'region');
      confirmBox.setAttribute('aria-label', 'Xác nhận hủy lịch hẹn');

      const msg = document.createElement('span');
      msg.className = 'bk-inline-confirm__msg';
      msg.textContent = 'Bạn chắc chắn muốn hủy lịch này?';

      const btnWrap = document.createElement('div');
      btnWrap.className = 'bk-inline-confirm__btns';

      const keepBtn = document.createElement('button');
      keepBtn.type = 'button';
      keepBtn.className = 'bk-btn bk-btn--outline bk-btn--sm';
      keepBtn.textContent = 'Giữ lịch';
      keepBtn.addEventListener('click', function () {
        state.confirmingCancelId = null;
        render();
      });

      const confirmCancelBtn = document.createElement('button');
      confirmCancelBtn.type = 'button';
      confirmCancelBtn.className = 'bk-btn bk-btn--danger bk-btn--sm';
      confirmCancelBtn.textContent = 'Hủy lịch';
      confirmCancelBtn.addEventListener('click', function () {
        const res = STORE.cancelBooking(booking.id);
        state.confirmingCancelId = null;
        if (!res.ok) {
          showBanner(res.error || 'Không thể hủy lịch hẹn này.', true);
        } else {
          showBanner(
            'Đã hủy lịch hẹn ' + booking.code + '. Khung giờ ' + booking.slot + ' ngày ' + STORE.formatDisplayDate(booking.date) + ' đã được mở lại.',
            false
          );
        }
        render();
      });

      btnWrap.appendChild(keepBtn);
      btnWrap.appendChild(confirmCancelBtn);
      confirmBox.appendChild(msg);
      confirmBox.appendChild(btnWrap);
      card.appendChild(confirmBox);
    }

    return card;
  }

  /**
   * Vẽ toàn bộ danh sách lịch hẹn theo tab hiện tại ("Sắp tới" / "Đã qua").
   */
  function render() {
    const now = new Date();
    const session = getActiveSession();
    const rawBookings = STORE.getAllBookings();
    const allBookings = filterBookingsForSession(rawBookings, session).filter(function (b) {
      if (!b) return false;
      const st = String(b.status || '').trim().toLowerCase();
      const lbl = String(STORE.getStatusLabel(b.status) || '').trim().toLowerCase();
      // Không hiển thị các lịch đã xác nhận thành công trong trang Lịch hẹn của tôi
      if (st === 'confirmed' || st === 'approved' || lbl === 'đã xác nhận') {
        return false;
      }
      return true;
    });
    const hasHiddenAccountBookings = !session && rawBookings.some(function (b) { return b && Boolean(b.userId); });

    // Cập nhật dòng định danh tài khoản hiện tại trên đầu trang
    const eyebrowEl = document.querySelector('.bk-head .bk-eyebrow');
    if (eyebrowEl) {
      eyebrowEl.textContent = session
        ? ('TÀI KHOẢN: ' + session.fullName.toUpperCase() + ' (@' + session.username + ')')
        : 'TÀI KHOẢN CỦA BẠN';
    }

    const upcoming = [];
    const past = [];

    allBookings.forEach(function (booking) {
      if (STORE.isUpcomingBooking(booking, now)) {
        upcoming.push(booking);
      } else {
        past.push(booking);
      }
    });

    // Sắp tới: gần nhất lên trước; Đã qua: mới nhất lên trước
    upcoming.sort(function (a, b) {
      const da = STORE.buildLocalDateTime(a.date, a.slot);
      const db = STORE.buildLocalDateTime(b.date, b.slot);
      return (da ? da.getTime() : 0) - (db ? db.getTime() : 0);
    });

    past.sort(function (a, b) {
      const da = STORE.buildLocalDateTime(a.date, a.slot);
      const db = STORE.buildLocalDateTime(b.date, b.slot);
      return (db ? db.getTime() : 0) - (da ? da.getTime() : 0);
    });

    el.upcomingCount.textContent = '(' + upcoming.length + ')';
    el.pastCount.textContent = '(' + past.length + ')';

    el.tabUpcoming.setAttribute('aria-pressed', String(state.activeTab === 'upcoming'));
    el.tabPast.setAttribute('aria-pressed', String(state.activeTab === 'past'));

    const visibleList = state.activeTab === 'upcoming' ? upcoming : past;
    el.list.textContent = '';

    if (visibleList.length === 0) {
      el.list.appendChild(createEmptyState(allBookings.length > 0, session, hasHiddenAccountBookings));
      return;
    }

    visibleList.forEach(function (booking) {
      el.list.appendChild(createBookingCard(booking, now));
    });
  }

  function bindEvents() {
    el.tabUpcoming.addEventListener('click', function () {
      state.activeTab = 'upcoming';
      state.confirmingCancelId = null;
      render();
    });

    el.tabPast.addEventListener('click', function () {
      state.activeTab = 'past';
      state.confirmingCancelId = null;
      render();
    });

    document.addEventListener('casic:bookings:updated', function () {
      render();
    });

    window.addEventListener('casic:auth:changed', function () {
      state.confirmingCancelId = null;
      render();
    });

    window.addEventListener('storage', function (e) {
      if (!e || !e.key) return;
      if (
        e.key === CONFIG.storageKey ||
        e.key === 'casic_bookings' ||
        e.key === 'casic_booking_change_requests_v1' ||
        e.key === 'casic_admin_db_v1' ||
        e.key === 'casic_demo_accounts_v1'
      ) {
        render();
      }
    });
  }

  function checkRedirectBanner() {
    try {
      const params = new URLSearchParams(window.location.search || '');
      const rescheduledCode = (params.get('rescheduled') || '').trim();
      if (rescheduledCode) {
        showBanner(
          'Đã gửi đề xuất đổi lịch cho mã ' + rescheduledCode + '. Yêu cầu đang ở trạng thái Chờ xác nhận đổi lịch — lịch đặt ban đầu vẫn được giữ nguyên cho đến khi CASIC xác nhận.',
          false
        );
        if (window.history && typeof window.history.replaceState === 'function') {
          params.delete('rescheduled');
          const cleanSearch = params.toString();
          window.history.replaceState({}, '', window.location.pathname + (cleanSearch ? '?' + cleanSearch : ''));
        }
      }
    } catch (_) {}
  }

  bindEvents();
  checkRedirectBanner();
  render();
})();
