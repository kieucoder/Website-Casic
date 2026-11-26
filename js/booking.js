/* ==========================================================================
   CASIC.VN — Logic trang Đặt lịch làm việc 3 bước (js/booking.js)
   - Luồng 3 bước: Nội dung -> Ngày giờ -> Thông tin -> Màn hình thành công.
   - Hỗ trợ chế độ đổi lịch qua ?edit=<id> (kiểm tra >= 4 giờ trước giờ hẹn).
   - Toàn bộ dữ liệu người dùng chỉ hiển thị bằng textContent để chống XSS.
   ========================================================================== */

(function () {
  'use strict';

  const CONFIG = window.BOOKING_CONFIG;
  const STORE = window.CASIC_BOOKING_STORE;

  if (!CONFIG || !STORE) return;

  // Định dạng hợp lệ cho số điện thoại Việt Nam (sau khi bỏ khoảng trắng, dấu chấm, dấu gạch) và email
  const PHONE_REGEX = /^(0|\+84)\d{9,10}$/;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const todayNow = new Date();
  const state = {
    step: 1,
    maxReachedStep: 1,
    editId: null,
    editingBooking: null,
    viewYear: todayNow.getFullYear(),
    viewMonth: todayNow.getMonth(), // 0..11
    topic: '',
    mode: '',
    date: '',
    slot: ''
  };

  const el = {
    pageTitle: document.getElementById('bkPageTitle'),
    pageSubtitle: document.getElementById('bkPageSubtitle'),
    topBanner: document.getElementById('bkTopBanner'),
    stepNav: document.getElementById('bkStepNav'),
    mainLayout: document.getElementById('bkMainLayout'),

    topicSelect: document.getElementById('bkTopicSelect'),
    modeDirect: document.getElementById('bkModeDirect'),
    modeOnline: document.getElementById('bkModeOnline'),
    modeLocationNote: document.getElementById('bkModeLocationNote'),
    errTopic: document.getElementById('errTopic'),
    errMode: document.getElementById('errMode'),
    step1Next: document.getElementById('bkStep1Next'),

    calMonthTitle: document.getElementById('bkCalMonthTitle'),
    calPrev: document.getElementById('bkCalPrev'),
    calNext: document.getElementById('bkCalNext'),
    calGrid: document.getElementById('bkCalGrid'),
    selectedDateHeading: document.getElementById('bkSelectedDateHeading'),
    selectedDateSub: document.getElementById('bkSelectedDateSub'),
    morningGrid: document.getElementById('bkMorningGrid'),
    afternoonGrid: document.getElementById('bkAfternoonGrid'),
    errDateTime: document.getElementById('errDateTime'),
    step2Back: document.getElementById('bkStep2Back'),
    step2Next: document.getElementById('bkStep2Next'),

    contactForm: document.getElementById('bkContactForm'),
    fullName: document.getElementById('bkFullName'),
    phone: document.getElementById('bkPhone'),
    email: document.getElementById('bkEmail'),
    unit: document.getElementById('bkUnit'),
    note: document.getElementById('bkNote'),
    errFullName: document.getElementById('errFullName'),
    errPhone: document.getElementById('errPhone'),
    errEmail: document.getElementById('errEmail'),
    errFormGeneral: document.getElementById('errFormGeneral'),
    step3Back: document.getElementById('bkStep3Back'),
    submitBtn: document.getElementById('bkSubmitBtn'),

    successView: document.getElementById('bkSuccessView'),
    successStatus: document.getElementById('bkSuccessStatus'),
    successHeading: document.getElementById('bkSuccessHeading'),
    successMessage: document.getElementById('bkSuccessMessage'),
    successCode: document.getElementById('bkSuccessCode'),
    successDetails: document.getElementById('bkSuccessDetails'),
    bookAnotherBtn: document.getElementById('bkBookAnotherBtn'),

    sumTopic: document.getElementById('sumTopic'),
    sumMode: document.getElementById('sumMode'),
    sumTime: document.getElementById('sumTime'),
    sumLocation: document.getElementById('sumLocation')
  };

  /**
   * Hiển thị thông báo đầu trang bằng DOM an toàn (không chèn HTML thô từ dữ liệu người dùng).
   */
  function showTopBanner(type, message, linkHref, linkLabel) {
    el.topBanner.hidden = false;
    el.topBanner.className = 'bk-banner bk-banner--' + (type === 'error' ? 'error' : 'info');
    el.topBanner.textContent = '';

    const textSpan = document.createElement('span');
    textSpan.textContent = message;
    el.topBanner.appendChild(textSpan);

    if (linkHref && linkLabel) {
      el.topBanner.appendChild(document.createTextNode(' '));
      const a = document.createElement('a');
      a.href = linkHref;
      a.textContent = linkLabel;
      el.topBanner.appendChild(a);
    }
  }

  function hideTopBanner() {
    el.topBanner.hidden = true;
    el.topBanner.textContent = '';
  }

  /**
   * Đổ danh sách chủ đề từ BOOKING_CONFIG vào thẻ <select>.
   */
  function populateTopics() {
    while (el.topicSelect.options.length > 1) {
      el.topicSelect.remove(1);
    }
    CONFIG.topics.forEach(function (topicLabel) {
      const opt = document.createElement('option');
      opt.value = topicLabel;
      opt.textContent = topicLabel;
      el.topicSelect.appendChild(opt);
    });
  }

  /**
   * Cập nhật thẻ tóm tắt "Lịch hẹn của bạn" theo trạng thái hiện tại.
   */
  function updateSummaryCard() {
    if (state.topic) {
      el.sumTopic.textContent = state.topic;
      el.sumTopic.classList.remove('is-empty');
    } else {
      el.sumTopic.textContent = 'Chưa chọn';
      el.sumTopic.classList.add('is-empty');
    }

    if (state.mode) {
      const modeInfo = STORE.getModeInfo(state.mode);
      el.sumMode.textContent = modeInfo.label;
      el.sumMode.classList.remove('is-empty');

      el.sumLocation.textContent = modeInfo.locationText;
      el.sumLocation.classList.remove('is-empty');
    } else {
      el.sumMode.textContent = 'Chưa chọn';
      el.sumMode.classList.add('is-empty');

      el.sumLocation.textContent = 'Chưa chọn';
      el.sumLocation.classList.add('is-empty');
    }

    if (state.date && state.slot) {
      el.sumTime.textContent = STORE.formatSlotRange(state.slot) + ' • ' + STORE.formatDisplayDate(state.date);
      el.sumTime.classList.remove('is-empty');
    } else if (state.date) {
      el.sumTime.textContent = STORE.formatDisplayDate(state.date) + ' (chưa chọn giờ)';
      el.sumTime.classList.remove('is-empty');
    } else {
      el.sumTime.textContent = 'Chưa chọn';
      el.sumTime.classList.add('is-empty');
    }
  }

  /**
   * Cập nhật giao diện chọn hình thức làm việc & ghi chú địa điểm ở Bước 1.
   */
  function syncModeButtons() {
    const isDirect = state.mode === 'direct';
    const isOnline = state.mode === 'online';
    el.modeDirect.setAttribute('aria-pressed', String(isDirect));
    el.modeOnline.setAttribute('aria-pressed', String(isOnline));

    if (isDirect) {
      el.modeLocationNote.hidden = false;
      el.modeLocationNote.textContent = 'Địa điểm làm việc: ' + CONFIG.directAddress;
    } else if (isOnline) {
      el.modeLocationNote.hidden = false;
      el.modeLocationNote.textContent = 'Hình thức trực tuyến: ' + CONFIG.onlineLocationNote;
    } else {
      el.modeLocationNote.hidden = true;
      el.modeLocationNote.textContent = '';
    }
  }

  /**
   * Chuyển bước hiện tại (1, 2, 3) và đồng bộ thanh tiến trình.
   */
  function goToStep(stepNum) {
    state.step = stepNum;
    if (stepNum > state.maxReachedStep) {
      state.maxReachedStep = stepNum;
    }

    el.stepNav.hidden = false;
    el.successView.hidden = true;

    document.querySelectorAll('[data-pane]').forEach(function (pane) {
      pane.classList.toggle('is-active', Number(pane.getAttribute('data-pane')) === stepNum);
    });

    document.querySelectorAll('[data-step-item]').forEach(function (item) {
      const idx = Number(item.getAttribute('data-step-item'));
      const btn = item.querySelector('[data-step-jump]');
      item.classList.toggle('is-active', idx === stepNum);
      item.classList.toggle('is-done', idx < stepNum);
      if (btn) {
        btn.disabled = idx > state.maxReachedStep;
        if (idx === stepNum) {
          btn.setAttribute('aria-current', 'step');
        } else {
          btn.removeAttribute('aria-current');
        }
      }
    });

    if (stepNum === 2) {
      renderCalendar();
      renderSlots();
    }

    updateSummaryCard();
  }

  /**
   * Kiểm tra hợp lệ Bước 1.
   */
  function validateStep1() {
    let valid = true;

    if (!state.topic) {
      el.errTopic.textContent = 'Vui lòng chọn chủ đề cần trao đổi.';
      el.topicSelect.classList.add('is-invalid');
      el.topicSelect.setAttribute('aria-invalid', 'true');
      valid = false;
    } else {
      el.errTopic.textContent = '';
      el.topicSelect.classList.remove('is-invalid');
      el.topicSelect.removeAttribute('aria-invalid');
    }

    if (!state.mode) {
      el.errMode.textContent = 'Vui lòng chọn hình thức làm việc.';
      valid = false;
    } else {
      el.errMode.textContent = '';
    }

    if (!valid) {
      if (!state.topic) el.topicSelect.focus();
      else el.modeDirect.focus();
    }
    return valid;
  }

  /**
   * Tìm tháng nhỏ nhất và lớn nhất nằm trong khoảng [hôm nay, hôm nay + 30 ngày].
   */
  function getCalendarMonthBounds() {
    const now = new Date();
    const minMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const maxDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + CONFIG.maxAdvanceDays);
    const maxMonth = new Date(maxDay.getFullYear(), maxDay.getMonth(), 1);
    return { minMonth: minMonth, maxMonth: maxMonth };
  }

  /**
   * Vẽ lịch tháng động theo state.viewYear & state.viewMonth (tuần bắt đầu từ Thứ hai).
   */
  function renderCalendar() {
    const now = new Date();
    const todayIso = window.CASIC_BOOKING_HELPERS.formatIsoDate(now);
    const bounds = getCalendarMonthBounds();
    const currentMonthDate = new Date(state.viewYear, state.viewMonth, 1);

    el.calMonthTitle.textContent = CONFIG.monthNames[state.viewMonth] + ' / ' + state.viewYear;
    el.calPrev.disabled = currentMonthDate.getTime() <= bounds.minMonth.getTime();
    el.calNext.disabled = currentMonthDate.getTime() >= bounds.maxMonth.getTime();

    el.calGrid.textContent = '';

    // Chuyển đổi getDay() (CN=0..T7=6) sang hệ bắt đầu từ Thứ hai (T2=0..CN=6)
    const firstWeekday = (currentMonthDate.getDay() + 6) % 7;
    const daysInMonth = new Date(state.viewYear, state.viewMonth + 1, 0).getDate();

    for (let i = 0; i < firstWeekday; i += 1) {
      const blank = document.createElement('span');
      blank.className = 'bk-cal__blank';
      blank.setAttribute('aria-hidden', 'true');
      el.calGrid.appendChild(blank);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const dObj = new Date(state.viewYear, state.viewMonth, day);
      const info = STORE.getDateStatus(dObj, state.editId, now);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bk-cal-day';
      btn.textContent = String(day);
      btn.setAttribute('data-date', info.iso);

      const isSelected = state.date === info.iso;
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.setAttribute('aria-label', 'Ngày ' + STORE.formatDisplayDate(info.iso) + ' — ' + info.label);
      btn.title = info.label;

      if (info.iso === todayIso) {
        btn.classList.add('is-today');
      }

      if (info.selectable) {
        btn.classList.add('is-available');
        btn.addEventListener('click', function () {
          if (state.date !== info.iso) {
            state.date = info.iso;
            state.slot = '';
          }
          el.errDateTime.textContent = '';
          renderCalendar();
          renderSlots();
          updateSummaryCard();
          const activeDayBtn = el.calGrid.querySelector('[data-date="' + info.iso + '"]');
          if (activeDayBtn) activeDayBtn.focus();
        });
      } else {
        btn.disabled = true;
        btn.classList.add(info.status === 'full' ? 'is-full' : 'is-disabled');
      }

      el.calGrid.appendChild(btn);
    }
  }

  /**
   * Vẽ danh sách 6 khung giờ (mỗi buổi 1 tiếng) cho ngày đã chọn.
   */
  function renderSlots() {
    el.morningGrid.textContent = '';
    el.afternoonGrid.textContent = '';

    if (!state.date) {
      el.selectedDateHeading.textContent = 'Vui lòng chọn ngày trên lịch';
      el.selectedDateSub.textContent = 'Các khung giờ làm việc 1 tiếng (sáng & chiều) sẽ hiển thị ngay khi bạn chọn ngày.';
      renderPlaceholderSlots();
      return;
    }

    const now = new Date();
    const slots = STORE.getDaySlotsStatus(state.date, state.editId, now);
    const availableCount = slots.filter(function (s) { return s.available; }).length;

    el.selectedDateHeading.textContent = 'Ngày ' + STORE.formatDisplayDate(state.date);
    el.selectedDateSub.textContent =
      availableCount > 0
        ? 'Còn ' + availableCount + ' khung giờ trống. Chọn 1 khung giờ bên dưới.'
        : 'Ngày này hiện không còn khung giờ khả dụng. Vui lòng chọn ngày khác.';

    // Nếu khung giờ đang chọn bỗng không còn hợp lệ (vd: quá sát giờ) thì xóa lựa chọn
    const currentSlotObj = slots.find(function (s) { return s.time === state.slot; });
    if (state.slot && (!currentSlotObj || !currentSlotObj.available)) {
      state.slot = '';
      updateSummaryCard();
    }

    slots.forEach(function (slotInfo) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bk-slot-btn';
      btn.setAttribute('data-slot', slotInfo.time);

      const isSelected = state.slot === slotInfo.time && slotInfo.available;
      btn.setAttribute('aria-pressed', String(isSelected));

      const timeSpan = document.createElement('span');
      timeSpan.className = 'bk-slot-btn__time';
      timeSpan.textContent = slotInfo.time;

      const metaSpan = document.createElement('span');
      metaSpan.className = 'bk-slot-btn__meta';

      if (slotInfo.booked) {
        btn.disabled = true;
        btn.classList.add('is-booked');
        metaSpan.textContent = 'Đã đặt';
        btn.setAttribute('aria-label', 'Khung giờ ' + slotInfo.time + ' đã có người đặt');
      } else if (slotInfo.lockedByNotice) {
        btn.disabled = true;
        btn.classList.add('is-locked');
        metaSpan.textContent = 'Khóa < 4h';
        btn.setAttribute('aria-label', 'Khung giờ ' + slotInfo.time + ' bị khóa do cách hiện tại dưới 4 giờ');
      } else {
        metaSpan.textContent = isSelected ? 'Đang chọn' : slotInfo.time + '–' + slotInfo.end;
        btn.setAttribute('aria-label', 'Chọn khung giờ ' + slotInfo.time + ' đến ' + slotInfo.end);
        btn.addEventListener('click', function () {
          state.slot = slotInfo.time;
          el.errDateTime.textContent = '';
          renderSlots();
          updateSummaryCard();
          const activeSlotBtn = document.querySelector('[data-slot="' + slotInfo.time + '"]');
          if (activeSlotBtn) activeSlotBtn.focus();
        });
      }

      btn.appendChild(timeSpan);
      btn.appendChild(metaSpan);

      if (slotInfo.session === 'morning') {
        el.morningGrid.appendChild(btn);
      } else {
        el.afternoonGrid.appendChild(btn);
      }
    });
  }

  /**
   * Hiển thị khung giờ ở trạng thái chờ khi người dùng chưa chọn ngày.
   */
  function renderPlaceholderSlots() {
    CONFIG.slots.forEach(function (slotDef) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bk-slot-btn is-locked';
      btn.disabled = true;
      btn.setAttribute('aria-pressed', 'false');

      const timeSpan = document.createElement('span');
      timeSpan.className = 'bk-slot-btn__time';
      timeSpan.textContent = slotDef.time;

      const metaSpan = document.createElement('span');
      metaSpan.className = 'bk-slot-btn__meta';
      metaSpan.textContent = 'Chọn ngày';

      btn.appendChild(timeSpan);
      btn.appendChild(metaSpan);

      if (slotDef.session === 'morning') {
        el.morningGrid.appendChild(btn);
      } else {
        el.afternoonGrid.appendChild(btn);
      }
    });
  }

  /**
   * Kiểm tra hợp lệ Bước 2 trước khi sang Bước 3.
   */
  function validateStep2() {
    if (!state.date) {
      el.errDateTime.textContent = 'Vui lòng chọn ngày làm việc trên lịch.';
      return false;
    }
    if (!state.slot) {
      el.errDateTime.textContent = 'Vui lòng chọn một khung giờ còn trống.';
      return false;
    }
    if (STORE.isSlotBooked(state.date, state.slot, state.editId)) {
      el.errDateTime.textContent = 'Khung giờ bạn chọn đã có người đặt. Vui lòng chọn khung giờ khác.';
      renderSlots();
      return false;
    }
    if (STORE.isSlotWithinNoticeWindow(state.date, state.slot, new Date())) {
      el.errDateTime.textContent = 'Khung giờ phải cách thời điểm hiện tại tối thiểu ' + CONFIG.minNoticeHours + ' giờ.';
      renderSlots();
      return false;
    }
    el.errDateTime.textContent = '';
    return true;
  }

  /**
   * Gắn/xóa lỗi cho từng ô nhập ở Bước 3.
   */
  function setInputError(inputEl, errEl, message) {
    if (message) {
      inputEl.classList.add('is-invalid');
      inputEl.setAttribute('aria-invalid', 'true');
      errEl.textContent = message;
    } else {
      inputEl.classList.remove('is-invalid');
      inputEl.removeAttribute('aria-invalid');
      errEl.textContent = '';
    }
  }

  /**
   * Kiểm tra toàn bộ thông tin liên hệ ở Bước 3.
   */
  function validateStep3() {
    let firstInvalid = null;
    el.errFormGeneral.textContent = '';

    const nameVal = el.fullName.value.trim();
    if (!nameVal) {
      setInputError(el.fullName, el.errFullName, 'Vui lòng nhập họ và tên.');
      firstInvalid = firstInvalid || el.fullName;
    } else {
      setInputError(el.fullName, el.errFullName, '');
    }

    const rawPhone = el.phone.value.trim();
    const normalizedPhone = rawPhone.replace(/[\s.-]/g, '');
    if (!rawPhone) {
      setInputError(el.phone, el.errPhone, 'Vui lòng nhập số điện thoại.');
      firstInvalid = firstInvalid || el.phone;
    } else if (!PHONE_REGEX.test(normalizedPhone)) {
      setInputError(
        el.phone,
        el.errPhone,
        'Số điện thoại không hợp lệ (ví dụ: 0912345678 hoặc +84912345678).'
      );
      firstInvalid = firstInvalid || el.phone;
    } else {
      setInputError(el.phone, el.errPhone, '');
    }

    const emailVal = el.email.value.trim();
    if (!emailVal) {
      setInputError(el.email, el.errEmail, 'Vui lòng nhập địa chỉ email.');
      firstInvalid = firstInvalid || el.email;
    } else if (!EMAIL_REGEX.test(emailVal)) {
      setInputError(el.email, el.errEmail, 'Địa chỉ email không đúng định dạng (ví dụ: ten@domain.vn).');
      firstInvalid = firstInvalid || el.email;
    } else {
      setInputError(el.email, el.errEmail, '');
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return false;
    }
    return true;
  }

  /**
   * Hiển thị màn hình thành công sau khi lưu lịch hẹn vào localStorage (100% textContent).
   */
  function showSuccessScreen(booking, isEdited) {
    el.stepNav.hidden = true;
    hideTopBanner();

    document.querySelectorAll('[data-pane]').forEach(function (pane) {
      pane.classList.remove('is-active');
    });
    el.successView.hidden = false;

    el.successStatus.textContent = STORE.getStatusLabel(booking.status);
    el.successHeading.textContent = 'Đã gửi yêu cầu đặt lịch';

    const actionLead = isEdited
      ? 'Yêu cầu đổi lịch hẹn của '
      : 'Cảm ơn ';
    el.successMessage.textContent =
      actionLead +
      booking.name +
      ' cho khung giờ ' +
      STORE.formatSlotRange(booking.slot) +
      ' ngày ' +
      STORE.formatDisplayDate(booking.date) +
      ' đã được ghi nhận. Thông tin xác nhận sẽ được gửi về email ' +
      booking.email +
      '.';

    el.successCode.textContent = 'Mã lịch hẹn: ' + booking.code;

    const modeInfo = STORE.getModeInfo(booking.mode);
    const rows = [
      { label: 'Chủ đề', value: booking.topic },
      { label: 'Thời gian', value: STORE.formatSlotRange(booking.slot) + ' • ' + STORE.formatDisplayDate(booking.date) },
      { label: 'Hình thức', value: modeInfo.label },
      { label: 'Địa điểm', value: modeInfo.locationText },
      { label: 'Khách hàng', value: booking.name + ' • ' + booking.phone },
      { label: 'Email nhận thông báo', value: booking.email }
    ];

    el.successDetails.textContent = '';
    rows.forEach(function (row) {
      const box = document.createElement('div');
      const lbl = document.createElement('span');
      lbl.className = 'bk-success__detail-label';
      lbl.textContent = row.label;

      const val = document.createElement('span');
      val.className = 'bk-success__detail-val';
      val.textContent = row.value;

      box.appendChild(lbl);
      box.appendChild(val);
      el.successDetails.appendChild(box);
    });

    // Cập nhật thẻ tóm tắt khớp đúng bản ghi vừa lưu
    state.topic = booking.topic;
    state.mode = booking.mode;
    state.date = booking.date;
    state.slot = booking.slot;
    updateSummaryCard();

    el.successHeading.setAttribute('tabindex', '-1');
    el.successHeading.focus();
  }

  /**
   * Đặt lại toàn bộ form về trạng thái đặt lịch mới (Bước 1).
   */
  function resetForNewBooking() {
    const now = new Date();
    state.step = 1;
    state.maxReachedStep = 1;
    state.editId = null;
    state.editingBooking = null;
    state.viewYear = now.getFullYear();
    state.viewMonth = now.getMonth();
    state.topic = '';
    state.mode = '';
    state.date = '';
    state.slot = '';

    el.pageTitle.textContent = 'Hẹn gặp chuyên viên CASIC';
    el.pageSubtitle.textContent = 'Chọn nội dung, ngày giờ và để lại thông tin. CASIC sẽ xác nhận lịch của bạn.';
    el.submitBtn.textContent = 'Xác nhận đặt lịch';

    el.topicSelect.value = '';
    el.contactForm.reset();
    setInputError(el.fullName, el.errFullName, '');
    setInputError(el.phone, el.errPhone, '');
    setInputError(el.email, el.errEmail, '');
    el.errTopic.textContent = '';
    el.errMode.textContent = '';
    el.errDateTime.textContent = '';
    el.errFormGeneral.textContent = '';
    hideTopBanner();

    // Xóa tham số ?edit trên thanh địa chỉ mà không tải lại trang
    if (window.location.search.indexOf('edit=') !== -1 && window.history && window.history.replaceState) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    syncModeButtons();
    goToStep(1);
  }

  /**
   * Khởi tạo chế độ đổi lịch nếu URL có ?edit=<id>.
   */
  function initEditModeIfRequested() {
    const params = new URLSearchParams(window.location.search);
    const editId = params.get('edit');
    if (!editId) return true;

    const existing = STORE.getBookingById(editId);
    const check = STORE.canModifyBooking(existing, new Date());

    if (!existing || !check.allowed) {
      const reason = !existing
        ? 'Không tìm thấy lịch hẹn cần đổi.'
        : check.reason;
      showTopBanner(
        'error',
        reason + ' Hệ thống sẽ đưa bạn quay lại trang Lịch hẹn của tôi.',
        'lich-cua-toi.html',
        'Quay lại ngay'
      );
      el.stepNav.hidden = true;
      el.mainLayout.hidden = true;
      setTimeout(function () {
        window.location.href = 'lich-cua-toi.html';
      }, 2200);
      return false;
    }

    state.editId = existing.id;
    state.editingBooking = existing;
    state.topic = existing.topic;
    state.mode = existing.mode;
    state.date = existing.date;
    state.slot = existing.slot;
    state.maxReachedStep = 3;

    // Mở đúng tháng của lịch cũ nếu còn nằm trong phạm vi 30 ngày
    const existingDateObj = STORE.buildLocalDateTime(existing.date, '00:00');
    if (existingDateObj) {
      state.viewYear = existingDateObj.getFullYear();
      state.viewMonth = existingDateObj.getMonth();
    }

    // Nếu chủ đề cũ không nằm trong danh sách hiện tại thì thêm tạm 1 option để không mất dữ liệu
    if (state.topic && !CONFIG.topics.includes(state.topic)) {
      const extraOpt = document.createElement('option');
      extraOpt.value = state.topic;
      extraOpt.textContent = state.topic;
      el.topicSelect.appendChild(extraOpt);
    }

    el.topicSelect.value = state.topic;
    el.fullName.value = existing.name || '';
    el.phone.value = existing.phone || '';
    el.email.value = existing.email || '';
    el.unit.value = existing.unit || '';
    el.note.value = existing.note || '';

    el.pageTitle.textContent = 'Đổi lịch hẹn làm việc';
    el.pageSubtitle.textContent =
      'Cập nhật nội dung, ngày giờ hoặc thông tin liên hệ. Mã lịch hẹn giữ nguyên và trạng thái sẽ chuyển về Chờ xác nhận.';
    el.submitBtn.textContent = 'Xác nhận đặt lịch';

    showTopBanner(
      'info',
      'Đang đổi lịch hẹn mã ' + existing.code + ' (lịch hiện tại: ' + STORE.formatSlotRange(existing.slot) + ' ngày ' + STORE.formatDisplayDate(existing.date) + ').',
      'lich-cua-toi.html',
      'Hủy thao tác đổi lịch'
    );

    syncModeButtons();
    updateSummaryCard();
    return true;
  }

  /**
   * Gắn toàn bộ sự kiện tương tác cho trang đặt lịch.
   */
  function bindEvents() {
    el.topicSelect.addEventListener('change', function () {
      state.topic = el.topicSelect.value;
      if (state.topic) {
        el.errTopic.textContent = '';
        el.topicSelect.classList.remove('is-invalid');
        el.topicSelect.removeAttribute('aria-invalid');
      }
      updateSummaryCard();
    });

    [el.modeDirect, el.modeOnline].forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.mode = btn.getAttribute('data-mode-choice') || '';
        el.errMode.textContent = '';
        syncModeButtons();
        updateSummaryCard();
      });
    });

    el.step1Next.addEventListener('click', function () {
      if (validateStep1()) {
        goToStep(2);
      }
    });

    el.calPrev.addEventListener('click', function () {
      const bounds = getCalendarMonthBounds();
      const prev = new Date(state.viewYear, state.viewMonth - 1, 1);
      if (prev.getTime() >= bounds.minMonth.getTime()) {
        state.viewYear = prev.getFullYear();
        state.viewMonth = prev.getMonth();
        renderCalendar();
      }
    });

    el.calNext.addEventListener('click', function () {
      const bounds = getCalendarMonthBounds();
      const next = new Date(state.viewYear, state.viewMonth + 1, 1);
      if (next.getTime() <= bounds.maxMonth.getTime()) {
        state.viewYear = next.getFullYear();
        state.viewMonth = next.getMonth();
        renderCalendar();
      }
    });

    el.step2Back.addEventListener('click', function () {
      goToStep(1);
    });

    el.step2Next.addEventListener('click', function () {
      if (validateStep2()) {
        goToStep(3);
      }
    });

    el.step3Back.addEventListener('click', function () {
      goToStep(2);
    });

    // Cho phép bấm thanh tiến trình để quay lại bước đã qua hoặc đã mở khóa
    document.querySelectorAll('[data-step-jump]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const targetStep = Number(btn.getAttribute('data-step-jump'));
        if (targetStep === state.step || targetStep > state.maxReachedStep) return;
        if (targetStep > state.step) {
          if (state.step === 1 && !validateStep1()) return;
          if (state.step === 2 && !validateStep2()) return;
        }
        goToStep(targetStep);
      });
    });

    // Xóa lỗi ngay khi người dùng chỉnh sửa trường nhập
    el.fullName.addEventListener('input', function () {
      if (el.fullName.value.trim()) setInputError(el.fullName, el.errFullName, '');
    });
    el.phone.addEventListener('input', function () {
      const cleaned = el.phone.value.trim().replace(/[\s.-]/g, '');
      if (PHONE_REGEX.test(cleaned)) setInputError(el.phone, el.errPhone, '');
    });
    el.email.addEventListener('input', function () {
      if (EMAIL_REGEX.test(el.email.value.trim())) setInputError(el.email, el.errEmail, '');
    });

    // Gửi biểu mẫu đặt lịch hoặc cập nhật đổi lịch
    el.contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validateStep1()) {
        goToStep(1);
        return;
      }
      if (!validateStep2()) {
        goToStep(2);
        return;
      }
      if (!validateStep3()) return;

      const payload = {
        topic: state.topic,
        mode: state.mode,
        date: state.date,
        slot: state.slot,
        name: el.fullName.value.trim(),
        phone: el.phone.value.trim().replace(/[\s.-]/g, ''),
        email: el.email.value.trim(),
        unit: el.unit.value.trim(),
        note: el.note.value.trim()
      };

      const isEdit = Boolean(state.editId);
      const result = isEdit
        ? STORE.updateBooking(state.editId, payload)
        : STORE.createBooking(payload);

      if (!result.ok) {
        el.errFormGeneral.textContent = result.error || 'Không thể lưu lịch hẹn. Vui lòng thử lại.';
        return;
      }

      showSuccessScreen(result.booking, isEdit);
    });

    el.bookAnotherBtn.addEventListener('click', resetForNewBooking);

    // Tự làm mới trạng thái khung giờ nếu tab khác vừa đặt/hủy lịch
    document.addEventListener('casic:bookings:updated', function () {
      if (state.step === 2 && el.successView.hidden) {
        renderCalendar();
        renderSlots();
      }
    });
  }

  // Khởi chạy trang
  populateTopics();
  bindEvents();
  if (initEditModeIfRequested()) {
    goToStep(1);
  }
})();
