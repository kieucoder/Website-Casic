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
    activeTab: 'upcoming',   // 'upcoming' | 'past'
    confirmingCancelId: null // ID lịch đang mở hộp xác nhận hủy ngay trong thẻ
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
   * Dựng trạng thái trống khi không có lịch hẹn.
   */
  function createEmptyState(hasAnyBooking) {
    const wrap = document.createElement('div');
    wrap.className = 'bk-empty';

    const title = document.createElement('h2');
    title.className = 'bk-empty__title';
    title.textContent = 'Bạn chưa có lịch hẹn nào';

    const desc = document.createElement('p');
    desc.className = 'bk-empty__desc';
    desc.textContent = hasAnyBooking
      ? (state.activeTab === 'upcoming'
        ? 'Hiện chưa có lịch hẹn sắp tới nào. Bạn có thể chuyển sang tab Đã qua hoặc đặt lịch mới.'
        : 'Chưa có lịch hẹn nào trong mục Đã qua.')
      : 'Chọn chủ đề và khung giờ phù hợp để kết nối cùng chuyên viên CASIC.';

    const cta = document.createElement('a');
    cta.className = 'bk-btn bk-btn--primary';
    cta.href = 'dat-lich.html';
    cta.textContent = 'Đặt lịch mới';

    wrap.appendChild(title);
    wrap.appendChild(desc);
    wrap.appendChild(cta);
    return wrap;
  }

  /**
   * Tạo DOM thẻ lịch hẹn hoàn toàn bằng createElement + textContent (chống XSS tuyệt đối).
   */
  function createBookingCard(booking, nowDate) {
    const card = document.createElement('article');
    card.className = 'bk-my-card';
    card.setAttribute('data-booking-id', booking.id);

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
    badge.className = 'bk-badge bk-badge--' + (booking.status || 'pending');
    badge.textContent = STORE.getStatusLabel(booking.status);

    topRow.appendChild(topicEl);
    topRow.appendChild(badge);

    const modeInfo = STORE.getModeInfo(booking.mode);
    const meta = document.createElement('div');
    meta.className = 'bk-my-card__meta';
    meta.textContent =
      STORE.formatSlotRange(booking.slot) +
      ' • ' +
      modeInfo.label +
      ' • ' +
      modeInfo.locationText;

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

    // Bên phải: Nút "Đổi lịch" và "Hủy lịch" cho các lịch chờ xác nhận / đã xác nhận còn trong tương lai
    const isActiveUpcoming =
      (booking.status === 'pending' || booking.status === 'confirmed') &&
      STORE.isUpcomingBooking(booking, nowDate);

    let lockReason = '';

    if (isActiveUpcoming) {
      const modCheck = STORE.canModifyBooking(booking, nowDate);
      const actions = document.createElement('div');
      actions.className = 'bk-my-card__actions';

      if (modCheck.allowed) {
        const editLink = document.createElement('a');
        editLink.className = 'bk-btn bk-btn--outline bk-btn--sm';
        editLink.href = 'dat-lich.html?edit=' + encodeURIComponent(booking.id);
        editLink.textContent = 'Đổi lịch';

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'bk-btn bk-btn--danger-outline bk-btn--sm';
        cancelBtn.textContent = 'Hủy lịch';
        cancelBtn.setAttribute('aria-expanded', String(state.confirmingCancelId === booking.id));
        cancelBtn.addEventListener('click', function () {
          state.confirmingCancelId = state.confirmingCancelId === booking.id ? null : booking.id;
          render();
        });

        actions.appendChild(editLink);
        actions.appendChild(cancelBtn);
      } else {
        // Còn dưới 4 giờ: vô hiệu hóa 2 nút kèm dòng giải thích
        const editDisabled = document.createElement('button');
        editDisabled.type = 'button';
        editDisabled.className = 'bk-btn bk-btn--outline bk-btn--sm';
        editDisabled.disabled = true;
        editDisabled.textContent = 'Đổi lịch';

        const cancelDisabled = document.createElement('button');
        cancelDisabled.type = 'button';
        cancelDisabled.className = 'bk-btn bk-btn--danger-outline bk-btn--sm';
        cancelDisabled.disabled = true;
        cancelDisabled.textContent = 'Hủy lịch';

        actions.appendChild(editDisabled);
        actions.appendChild(cancelDisabled);
        lockReason = modCheck.reason;
      }

      mainRow.appendChild(actions);
    }

    card.appendChild(mainRow);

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
    const allBookings = STORE.getAllBookings();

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
      el.list.appendChild(createEmptyState(allBookings.length > 0));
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
  }

  bindEvents();
  render();
})();
