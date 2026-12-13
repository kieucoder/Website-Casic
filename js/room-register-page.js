/* ============================================================================
   CASIC DEDICATED 3-STEP ROOM REGISTRATION CONTROLLER (js/room-register-page.js)
   - Powers dang-ky-dat-phong.html (separate form page launched from "Đặt ngay")
   - Reads ?hub=<facId>&room=<roomId> or sessionStorage selection
   - Provides quick fallback facility/room selector if visited directly
   - Validates 3 steps -> Saves browser demo booking -> Displays confirmation
   ============================================================================ */

(function () {
  'use strict';

  const cat = window.CASIC_ROOMS_CATALOG;
  const sb = window.CASIC_SMART_BOOKING;
  const pageRoot = document.querySelector('[data-rs-page="register"]');
  if (!pageRoot || !cat || !sb) return;

  const state = {
    selectedRoomId: '',
    step: 1,
    maxReachedStep: 1
  };

  /* DOM References */
  const unselectedBox = document.getElementById('rsUnselectedBox');
  const quickFacilitySel = document.getElementById('rsQuickFacility');
  const quickRoomSel = document.getElementById('rsQuickRoom');

  const selectedBar = document.getElementById('rsSelectedBar');
  const selThumb = document.getElementById('rsSelThumb');
  const selHub = document.getElementById('rsSelHub');
  const selName = document.getElementById('rsSelName');
  const selSub = document.getElementById('rsSelSub');
  const selDetailLink = document.getElementById('rsSelDetailLink');

  const stepperEl = document.getElementById('rsStepper');
  const stepItems = Array.from(document.querySelectorAll('[data-rs-step-item]'));
  const panes = Array.from(document.querySelectorAll('[data-rs-pane]'));

  const step1Alert = document.getElementById('rsStep1Alert');
  const dateInput = document.getElementById('rsDate');
  const attendeesInput = document.getElementById('rsAttendees');
  const startSelect = document.getElementById('rsStartTime');
  const endSelect = document.getElementById('rsEndTime');
  const durationText = document.getElementById('rsDurationText');

  const fullNameInput = document.getElementById('rsFullName');
  const orgInput = document.getElementById('rsOrganization');
  const phoneInput = document.getElementById('rsPhone');
  const emailInput = document.getElementById('rsEmail');
  const eventTitleInput = document.getElementById('rsEventTitle');
  const eventDescInput = document.getElementById('rsEventDesc');
  const purposeInput = document.getElementById('rsPurpose');
  const noteInput = document.getElementById('rsNote');
  const policyInput = document.getElementById('rsPolicy');

  const reviewTable = document.getElementById('rsReviewTable');
  const submitBtn = document.getElementById('rsSubmitBtn');

  const successCodeEl = document.getElementById('rsSuccessCode');
  const copyCodeBtn = document.getElementById('rsCopyCodeBtn');
  const copyLabelEl = document.getElementById('rsCopyLabel');
  const successSummaryEl = document.getElementById('rsSuccessSummary');
  const successConfirmLink = document.getElementById('rsSuccessConfirmLink');
  const successLookupLink = document.getElementById('rsSuccessLookupLink');

  function scrollToTopOfForm() {
    const target = stepperEl && !stepperEl.hidden ? stepperEl : document.getElementById('rsBookingPanel');
    if (!target) return;
    const header = document.getElementById('siteHeader');
    const offset = (header ? header.offsetHeight : 82) + 18;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  function setError(inputEl, errId, msg) {
    const errEl = document.getElementById(errId);
    if (errEl) errEl.textContent = msg || '';
    if (inputEl) {
      inputEl.classList.toggle('is-invalid', Boolean(msg));
      if (msg) inputEl.setAttribute('aria-invalid', 'true');
      else inputEl.removeAttribute('aria-invalid');
    }
    return !msg;
  }

  function showStep1Alert(msg) {
    if (!step1Alert) return;
    if (msg) {
      step1Alert.innerHTML = '<div><strong>Chưa thể tiếp tục:</strong> ' + sb.escapeHtml(msg) + '</div>';
      step1Alert.hidden = false;
    } else {
      step1Alert.innerHTML = '';
      step1Alert.hidden = true;
    }
  }

  function renderReviewRows(container, rows) {
    if (!container) return;
    container.textContent = '';
    rows.forEach(function (r) {
      const div = document.createElement('div');
      div.className = 'rs-review-row';
      const lbl = document.createElement('span');
      lbl.textContent = r.label;
      const val = document.createElement('strong');
      val.textContent = r.value;
      div.appendChild(lbl);
      div.appendChild(val);
      container.appendChild(div);
    });
  }

  /* 1. Quick Fallback Picker (only displayed when no room is pre-selected) */
  function populateQuickPicker() {
    if (quickFacilitySel) {
      quickFacilitySel.innerHTML =
        '<option value="">-- Chọn cơ sở CASIC --</option>' +
        cat.FACILITIES.map(function (f) {
          return '<option value="' + sb.escapeHtml(f.id) + '">' + sb.escapeHtml(f.code + '. ' + f.name + ' (' + f.area + ')') + '</option>';
        }).join('');
    }
    populateQuickRooms('');
  }

  function populateQuickRooms(facilityId) {
    if (!quickRoomSel) return;
    const list = facilityId ? cat.getRoomsByFacility(facilityId) : [];
    if (!list.length) {
      quickRoomSel.innerHTML = '<option value="">-- Vui lòng chọn cơ sở trước --</option>';
      quickRoomSel.disabled = true;
      return;
    }
    quickRoomSel.disabled = false;
    quickRoomSel.innerHTML =
      '<option value="">-- Chọn phòng / không gian --</option>' +
      list.map(function (r) {
        return '<option value="' + sb.escapeHtml(r.id) + '">' + sb.escapeHtml(r.name + ' (' + r.capacityLabel + ')') + '</option>';
      }).join('');
  }

  function applySelectedRoom(roomId) {
    const room = cat.getRoomById(roomId);
    const fac = room ? cat.getFacilityById(room.facilityId) : null;

    if (room && fac) {
      state.selectedRoomId = room.id;
      cat.saveSelection(fac.id, room.id);
      document.title = 'Đăng ký ' + room.name + ' — CASIC SMART BOOKING';

      if (unselectedBox) unselectedBox.hidden = true;
      if (selectedBar) selectedBar.hidden = false;
      if (selThumb) {
        selThumb.src = room.coverImage;
        selThumb.alt = room.name;
      }
      if (selHub) selHub.textContent = fac.name.toUpperCase() + ' • ' + fac.address;
      if (selName) selName.textContent = room.name;
      if (selSub) selSub.textContent = room.category + ' • Sức chứa: ' + room.capacityLabel;
      if (selDetailLink) selDetailLink.href = 'chi-tiet-phong.html?room=' + encodeURIComponent(room.id);
      if (attendeesInput && (!attendeesInput.value || Number(attendeesInput.value) < 1)) {
        attendeesInput.value = String(room.defaultAttendees || 10);
      }
      showStep1Alert('');
    } else {
      state.selectedRoomId = '';
      if (unselectedBox) unselectedBox.hidden = false;
      if (selectedBar) selectedBar.hidden = true;
    }
  }

  /* 2. Time Controls */
  function populateTimeDropdowns() {
    if (!startSelect || !endSelect) return;
    const opts = sb.TIME_OPTIONS.map(function (t) {
      return '<option value="' + t + '">' + t + '</option>';
    }).join('');
    startSelect.innerHTML = opts;
    endSelect.innerHTML = opts;
    startSelect.value = '08:30';
    endSelect.value = '10:30';

    if (dateInput) {
      dateInput.min = sb.getTodayIso();
      const tmr = new Date();
      tmr.setDate(tmr.getDate() + 1);
      const pad = function (n) { return String(n).padStart(2, '0'); };
      dateInput.value = tmr.getFullYear() + '-' + pad(tmr.getMonth() + 1) + '-' + pad(tmr.getDate());
    }
    updateDurationOutput();
  }

  function updateDurationOutput() {
    if (!durationText || !startSelect || !endSelect) return;
    const label = sb.computeDurationLabel(startSelect.value, endSelect.value);
    if (label) {
      durationText.textContent = label + ' (' + startSelect.value + ' – ' + endSelect.value + ')';
    } else {
      durationText.textContent = 'Giờ kết thúc phải sau giờ bắt đầu';
    }
  }

  /* 3. 3-Step Transitions & Validation */
  function buildBookingSummaryRows() {
    const room = cat.getRoomById(state.selectedRoomId);
    const fac = room ? cat.getFacilityById(room.facilityId) : null;
    const st = startSelect ? startSelect.value : '';
    const et = endSelect ? endSelect.value : '';
    const dur = sb.computeDurationLabel(st, et);
    const rows = [
      { label: 'Cơ sở CASIC', value: fac ? fac.name : '—' },
      { label: 'Địa chỉ cơ sở', value: fac ? fac.address : '—' },
      { label: 'Tên phòng / Không gian', value: room ? room.name + ' (' + room.category + ')' : '—' },
      { label: 'Ngày sử dụng', value: sb.formatDateVN(dateInput ? dateInput.value : '') },
      { label: 'Thời gian đề xuất', value: st + ' – ' + et + (dur ? ' (' + dur + ')' : '') },
      { label: 'Số người tham gia', value: (attendeesInput ? attendeesInput.value : '1') + ' người' },
      { label: 'Họ và tên', value: (fullNameInput ? fullNameInput.value : '').trim() },
      { label: 'Đơn vị / Tổ chức', value: (orgInput ? orgInput.value : '').trim() || 'Cá nhân' },
      { label: 'Số điện thoại', value: (phoneInput ? phoneInput.value : '').trim() },
      { label: 'Email', value: (emailInput ? emailInput.value : '').trim() },
      { label: 'Tiêu đề sự kiện', value: (eventTitleInput ? eventTitleInput.value : '').trim() },
      { label: 'Mô tả sự kiện', value: (eventDescInput ? eventDescInput.value : '').trim() },
      { label: 'Mục đích sử dụng', value: (purposeInput ? purposeInput.value : '').trim() }
    ];
    const note = (noteInput ? noteInput.value : '').trim();
    if (note) rows.push({ label: 'Ghi chú bổ sung', value: note });
    return rows;
  }

  function goToStep(target, shouldScroll) {
    state.step = target;
    if (typeof target === 'number' && target > state.maxReachedStep) {
      state.maxReachedStep = target;
    }

    if (stepperEl) {
      stepperEl.hidden = target === 'success';
    }

    panes.forEach(function (pane) {
      const pKey = pane.getAttribute('data-rs-pane');
      pane.classList.toggle('is-active', String(pKey) === String(target));
    });

    if (typeof target === 'number') {
      stepItems.forEach(function (li) {
        const num = Number(li.getAttribute('data-rs-step-item'));
        const btn = li.querySelector('[data-rs-jump]');
        li.classList.toggle('is-active', num === target);
        li.classList.toggle('is-done', num < target);
        if (btn) {
          btn.disabled = num > state.maxReachedStep;
          if (num === target) btn.setAttribute('aria-current', 'step');
          else btn.removeAttribute('aria-current');
        }
      });

      if (target === 3) {
        renderReviewRows(reviewTable, buildBookingSummaryRows());
      }
    }

    if (shouldScroll !== false) {
      scrollToTopOfForm();
    }
  }

  function validateStep(stepNum) {
    if (stepNum === 1) {
      if (!state.selectedRoomId || !cat.getRoomById(state.selectedRoomId)) {
        showStep1Alert('Bạn chưa chọn cơ sở và phòng cần đặt. Vui lòng chọn nhanh cơ sở/phòng phía trên hoặc quay lại trang danh mục.');
        return false;
      }
      showStep1Alert('');

      let ok = true;
      const d = dateInput ? dateInput.value : '';
      if (!d) {
        ok = setError(dateInput, 'errRsDate', 'Vui lòng chọn ngày sử dụng.') && ok;
      } else if (d < sb.getTodayIso()) {
        ok = setError(dateInput, 'errRsDate', 'Ngày sử dụng không thể nhỏ hơn ngày hiện tại.') && ok;
      } else {
        setError(dateInput, 'errRsDate', '');
      }

      const att = Number(attendeesInput ? attendeesInput.value : 0);
      if (!att || att < 1) {
        ok = setError(attendeesInput, 'errRsAttendees', 'Vui lòng nhập số người tham gia hợp lệ (tối thiểu 1).') && ok;
      } else {
        setError(attendeesInput, 'errRsAttendees', '');
      }

      const st = startSelect ? startSelect.value : '';
      const et = endSelect ? endSelect.value : '';
      if (!st) {
        ok = setError(startSelect, 'errRsStartTime', 'Vui lòng chọn giờ bắt đầu.') && ok;
      } else {
        setError(startSelect, 'errRsStartTime', '');
      }
      if (!et) {
        ok = setError(endSelect, 'errRsEndTime', 'Vui lòng chọn giờ kết thúc.') && ok;
      } else if (st && sb.timeToMinutes(et) <= sb.timeToMinutes(st)) {
        ok = setError(endSelect, 'errRsEndTime', 'Giờ kết thúc phải lớn hơn giờ bắt đầu.') && ok;
      } else {
        setError(endSelect, 'errRsEndTime', '');
      }
      return ok;
    }

    if (stepNum === 2) {
      let ok = true;
      const name = (fullNameInput ? fullNameInput.value : '').trim();
      const phone = (phoneInput ? phoneInput.value : '').trim();
      const email = (emailInput ? emailInput.value : '').trim();
      const eventTitle = (eventTitleInput ? eventTitleInput.value : '').trim();
      const eventDesc = (eventDescInput ? eventDescInput.value : '').trim();
      const purpose = (purposeInput ? purposeInput.value : '').trim();
      const agreed = Boolean(policyInput && policyInput.checked);

      if (name.length < 2) {
        ok = setError(fullNameInput, 'errRsFullName', 'Vui lòng nhập họ và tên đầy đủ.') && ok;
      } else {
        setError(fullNameInput, 'errRsFullName', '');
      }
      if (!sb.validatePhoneVN(phone)) {
        ok = setError(phoneInput, 'errRsPhone', 'Số điện thoại không hợp lệ (9–11 chữ số, bắt đầu bằng 0 hoặc +84).') && ok;
      } else {
        setError(phoneInput, 'errRsPhone', '');
      }
      if (!sb.validateEmail(email)) {
        ok = setError(emailInput, 'errRsEmail', 'Vui lòng nhập đúng định dạng email (ví dụ: ten@donvi.vn).') && ok;
      } else {
        setError(emailInput, 'errRsEmail', '');
      }
      if (eventTitle.length < 3) {
        ok = setError(eventTitleInput, 'errRsEventTitle', 'Vui lòng nhập tiêu đề sự kiện hoặc chương trình.') && ok;
      } else {
        setError(eventTitleInput, 'errRsEventTitle', '');
      }
      if (eventDesc.length < 10) {
        ok = setError(eventDescInput, 'errRsEventDesc', 'Vui lòng nhập mô tả sự kiện ngắn gọn (tối thiểu 10 ký tự).') && ok;
      } else {
        setError(eventDescInput, 'errRsEventDesc', '');
      }
      if (purpose.length < 4) {
        ok = setError(purposeInput, 'errRsPurpose', 'Vui lòng mô tả ngắn gọn mục đích sử dụng phòng.') && ok;
      } else {
        setError(purposeInput, 'errRsPurpose', '');
      }
      if (!agreed) {
        ok = setError(null, 'errRsPolicy', 'Vui lòng xác nhận thông tin và đồng ý để CASIC liên hệ xác nhận lịch.') && ok;
      } else {
        setError(null, 'errRsPolicy', '');
      }
      return ok;
    }

    return true;
  }

  function handleSubmit() {
    if (!validateStep(1)) {
      goToStep(1);
      return;
    }
    if (!validateStep(2)) {
      goToStep(2);
      return;
    }

    const room = cat.getRoomById(state.selectedRoomId);
    const fac = room ? cat.getFacilityById(room.facilityId) : null;
    const st = startSelect ? startSelect.value : '';
    const et = endSelect ? endSelect.value : '';

    const saved = sb.saveDemoBooking({
      serviceType: room && room.category === 'Chỗ ngồi cá nhân' ? 'seat' : 'room',
      serviceLabel: 'Đặt phòng / Không gian CASIC',
      facilityId: fac ? fac.id : '',
      facilityName: fac ? fac.name : '',
      facilityAddress: fac ? fac.address : '',
      spaceId: room ? room.id : '',
      spaceName: room ? room.name + ' (' + room.category + ')' : '',
      date: dateInput ? dateInput.value : '',
      timeRange: st + ' – ' + et,
      durationLabel: sb.computeDurationLabel(st, et),
      attendees: (attendeesInput ? attendeesInput.value : '1') + ' người',
      fullName: (fullNameInput ? fullNameInput.value : '').trim(),
      organization: (orgInput ? orgInput.value : '').trim() || 'Cá nhân',
      phone: (phoneInput ? phoneInput.value : '').trim(),
      email: (emailInput ? emailInput.value : '').trim(),
      eventTitle: (eventTitleInput ? eventTitleInput.value : '').trim(),
      eventDesc: (eventDescInput ? eventDescInput.value : '').trim(),
      purpose: (purposeInput ? purposeInput.value : '').trim(),
      note: (noteInput ? noteInput.value : '').trim()
    });

    if (successCodeEl) successCodeEl.textContent = saved.code;
    if (successConfirmLink) {
      successConfirmLink.href = 'xac-nhan-dat-lich.html?code=' + encodeURIComponent(saved.code);
    }
    if (successLookupLink) {
      successLookupLink.href =
        'tra-cuu-dat-lich.html?code=' + encodeURIComponent(saved.code) +
        '&contact=' + encodeURIComponent(saved.email || saved.phone || '');
    }
    renderReviewRows(successSummaryEl, buildBookingSummaryRows().concat([
      { label: 'Trạng thái hiện tại', value: 'YÊU CẦU ĐẶT PHÒNG ĐÃ ĐƯỢC GỬI – CHỜ CASIC XÁC NHẬN.' }
    ]));

    goToStep('success', true);
  }

  /* 4. Bind Events */
  if (quickFacilitySel) {
    quickFacilitySel.addEventListener('change', function () {
      populateQuickRooms(quickFacilitySel.value);
    });
  }
  if (quickRoomSel) {
    quickRoomSel.addEventListener('change', function () {
      if (quickRoomSel.value) applySelectedRoom(quickRoomSel.value);
    });
  }

  if (startSelect) {
    startSelect.addEventListener('change', function () {
      setError(startSelect, 'errRsStartTime', '');
      setError(endSelect, 'errRsEndTime', '');
      updateDurationOutput();
    });
  }
  if (endSelect) {
    endSelect.addEventListener('change', function () {
      setError(endSelect, 'errRsEndTime', '');
      updateDurationOutput();
    });
  }
  if (dateInput) dateInput.addEventListener('change', function () { setError(dateInput, 'errRsDate', ''); });
  if (attendeesInput) attendeesInput.addEventListener('input', function () { setError(attendeesInput, 'errRsAttendees', ''); });
  if (fullNameInput) fullNameInput.addEventListener('input', function () { setError(fullNameInput, 'errRsFullName', ''); });
  if (phoneInput) phoneInput.addEventListener('input', function () { setError(phoneInput, 'errRsPhone', ''); });
  if (emailInput) emailInput.addEventListener('input', function () { setError(emailInput, 'errRsEmail', ''); });
  if (eventTitleInput) eventTitleInput.addEventListener('input', function () { setError(eventTitleInput, 'errRsEventTitle', ''); });
  if (eventDescInput) eventDescInput.addEventListener('input', function () { setError(eventDescInput, 'errRsEventDesc', ''); });
  if (purposeInput) purposeInput.addEventListener('input', function () { setError(purposeInput, 'errRsPurpose', ''); });
  if (policyInput) policyInput.addEventListener('change', function () { setError(null, 'errRsPolicy', ''); });

  document.querySelectorAll('[data-rs-next]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!validateStep(state.step)) return;
      goToStep(Number(btn.getAttribute('data-rs-next')), true);
    });
  });

  document.querySelectorAll('[data-rs-prev]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      goToStep(Number(btn.getAttribute('data-rs-prev')), true);
    });
  });

  document.querySelectorAll('[data-rs-jump]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const target = Number(btn.getAttribute('data-rs-jump'));
      if (target <= state.maxReachedStep && target !== state.step) {
        if (target > state.step && !validateStep(state.step)) return;
        goToStep(target, true);
      }
    });
  });

  if (submitBtn) submitBtn.addEventListener('click', handleSubmit);

  if (copyCodeBtn && successCodeEl) {
    copyCodeBtn.addEventListener('click', function () {
      const txt = successCodeEl.textContent.trim();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () {
          if (copyLabelEl) copyLabelEl.textContent = 'Đã sao chép';
          setTimeout(function () {
            if (copyLabelEl) copyLabelEl.textContent = 'Sao chép mã';
          }, 1800);
        }).catch(function () {});
      }
    });
  }

  /* 5. Boot Page: Resolve Room from ?room= or sessionStorage */
  populateQuickPicker();
  populateTimeDropdowns();

  const params = new URLSearchParams(window.location.search || '');
  const roomParam = (params.get('room') || '').trim();
  const hubParam = (params.get('hub') || '').trim();
  const savedSel = cat.loadSelection();

  if (roomParam && cat.getRoomById(roomParam)) {
    applySelectedRoom(roomParam);
  } else if (savedSel && savedSel.roomId && cat.getRoomById(savedSel.roomId) && !params.has('empty')) {
    applySelectedRoom(savedSel.roomId);
  } else {
    applySelectedRoom('');
    if (hubParam && quickFacilitySel) {
      const fac = cat.getFacilityById(hubParam);
      if (fac) {
        quickFacilitySel.value = fac.id;
        populateQuickRooms(fac.id);
      }
    }
  }
})();
