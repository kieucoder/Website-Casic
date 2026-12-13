/* ============================================================================
   CASIC SMART BOOKING — Multi-Step Interactive Form Controller (js/booking-form.js)
   Powers all 3 Smart Booking workflows cleanly with zero backend dependency:
   - dat-phong.html       (data-sb-flow="room",    5 steps)
   - dat-cho.html         (data-sb-flow="seat",    5 steps)
   - dat-lich-tu-van.html (data-sb-flow="consult", 4 steps)
   ============================================================================ */

(function () {
  'use strict';

  const api = window.CASIC_SMART_BOOKING;
  const root = document.querySelector('[data-sb-flow]');
  if (!root || !api) return;

  const flow = root.getAttribute('data-sb-flow'); // 'room' | 'seat' | 'consult'
  const totalSteps = flow === 'consult' ? 4 : 5;

  const state = {
    step: 1,
    maxReachedStep: 1,
    facilityId: '',
    spaceId: '',
    domainId: '',
    consultMode: 'Trực tiếp tại CASIC',
    consultSlot: ''
  };

  /* --------------------------------------------------------------------------
     SHARED STEPPER & FIELD VALIDATION HELPERS
     -------------------------------------------------------------------------- */
  const stepperItems = Array.from(document.querySelectorAll('[data-step-item]'));
  const panes = Array.from(document.querySelectorAll('[data-pane]'));

  function setError(inputId, errId, msg) {
    const errEl = document.getElementById(errId);
    if (errEl) errEl.textContent = msg || '';
    if (inputId) {
      const inp = document.getElementById(inputId);
      if (inp) {
        inp.classList.toggle('is-invalid', Boolean(msg));
        if (msg) inp.setAttribute('aria-invalid', 'true');
        else inp.removeAttribute('aria-invalid');
      }
    }
    return !msg;
  }

  function showPaneAlert(alertId, msg) {
    const el = document.getElementById(alertId);
    if (!el) return;
    if (msg) {
      el.textContent = msg;
      el.hidden = false;
    } else {
      el.textContent = '';
      el.hidden = true;
    }
  }

  function scrollToStepper() {
    const stepper = document.getElementById('sbStepper');
    if (!stepper) return;
    const headerH = document.getElementById('siteHeader')
      ? document.getElementById('siteHeader').offsetHeight
      : 82;
    const top = stepper.getBoundingClientRect().top + window.scrollY - headerH - 14;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  let onRenderReviewTable = function () {};
  let onUpdateLiveSummary = function () {};

  function goToStep(targetStep) {
    const stepNum = Math.max(1, Math.min(totalSteps, Number(targetStep) || 1));
    state.step = stepNum;
    if (stepNum > state.maxReachedStep) {
      state.maxReachedStep = stepNum;
    }

    panes.forEach(function (pane) {
      const p = Number(pane.getAttribute('data-pane'));
      pane.classList.toggle('is-active', p === stepNum);
    });

    stepperItems.forEach(function (li) {
      const num = Number(li.getAttribute('data-step-item'));
      const btn = li.querySelector('[data-step-jump]');
      li.classList.toggle('is-active', num === stepNum);
      li.classList.toggle('is-done', num < stepNum);
      if (btn) {
        btn.disabled = num > state.maxReachedStep;
        if (num === stepNum) btn.setAttribute('aria-current', 'step');
        else btn.removeAttribute('aria-current');
      }
    });

    if (stepNum === totalSteps) {
      onRenderReviewTable();
    }
    onUpdateLiveSummary();
    scrollToStepper();
  }

  function renderReviewRows(container, rows) {
    if (!container) return;
    container.textContent = '';
    rows.forEach(function (r) {
      const div = document.createElement('div');
      div.className = 'sb-review-row';
      const lbl = document.createElement('span');
      lbl.textContent = r.label;
      const val = document.createElement('strong');
      val.textContent = r.value;
      div.appendChild(lbl);
      div.appendChild(val);
      container.appendChild(div);
    });
  }

  /* --------------------------------------------------------------------------
     A. ROOM & SEAT 5-STEP WORKFLOW (dat-phong.html & dat-cho.html)
     -------------------------------------------------------------------------- */
  if (flow === 'room' || flow === 'seat') {
    const facilityGrid = document.getElementById('sbFacilityGrid');
    const spaceGrid = document.getElementById('sbSpaceGrid');
    const selectedFacilityLabel = document.getElementById('sbSelectedFacilityLabel');
    const dateInput = document.getElementById('sbDate');
    const attendeesInput = document.getElementById('sbAttendees');
    const attendeesConfirmInput = document.getElementById('sbAttendeesConfirm');
    const startSelect = document.getElementById('sbStartTime');
    const endSelect = document.getElementById('sbEndTime');
    const durationText = document.getElementById('sbDurationText');

    function populateTimeSelects() {
      if (!startSelect || !endSelect) return;
      startSelect.innerHTML =
        '<option value="">-- Chọn giờ bắt đầu --</option>' +
        api.TIME_OPTIONS.slice(0, -1).map(function (t) {
          return '<option value="' + t + '">' + t + '</option>';
        }).join('');
      endSelect.innerHTML =
        '<option value="">-- Chọn giờ kết thúc --</option>' +
        api.TIME_OPTIONS.slice(1).map(function (t) {
          return '<option value="' + t + '">' + t + '</option>';
        }).join('');

      startSelect.value = '08:30';
      endSelect.value = '10:30';
      updateDuration();
    }

    function updateDuration() {
      if (!startSelect || !endSelect || !durationText) return;
      const label = api.computeDurationLabel(startSelect.value, endSelect.value);
      if (label) {
        durationText.textContent = label + ' (' + startSelect.value + ' – ' + endSelect.value + ')';
      } else if (startSelect.value && endSelect.value) {
        durationText.textContent = 'Giờ kết thúc phải sau giờ bắt đầu';
      } else {
        durationText.textContent = 'Chưa chọn khung giờ';
      }
      updateLiveSummary();
    }

    function renderFacilities() {
      if (!facilityGrid) return;
      facilityGrid.innerHTML = api.FACILITIES.map(function (fac) {
        const selected = state.facilityId === fac.id;
        return (
          '<article class="sb-select-card' + (selected ? ' is-selected' : '') + '" data-pick-facility="' + api.escapeHtml(fac.id) + '" tabindex="0" role="radio" aria-checked="' + selected + '">' +
          '  <div class="sb-select-card__media">' +
          '    <img src="' + api.escapeHtml(fac.image) + '" alt="' + api.escapeHtml(fac.alt) + '" loading="lazy">' +
          '    <span class="sb-select-card__badge">Cơ sở ' + api.escapeHtml(fac.code) + '</span>' +
          '  </div>' +
          '  <div class="sb-select-card__body">' +
          '    <h3 class="sb-select-card__title">' + api.escapeHtml(fac.name) + '</h3>' +
          '    <p class="sb-select-card__addr">' +
          '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>' +
          '      <span>' + api.escapeHtml(fac.address) + '</span>' +
          '    </p>' +
          '    <p class="sb-select-card__desc">' + api.escapeHtml(fac.shortDesc) + '</p>' +
          '    <div class="sb-select-card__foot">' +
          '      <button type="button" class="sb-pick-btn" data-pick-facility="' + api.escapeHtml(fac.id) + '">' +
          (selected ? '✓ Đã chọn cơ sở' : 'Chọn cơ sở') +
          '      </button>' +
          '    </div>' +
          '  </div>' +
          '</article>'
        );
      }).join('');
    }

    function renderSpaces() {
      if (!spaceGrid) return;
      const fac = api.getFacilityById(state.facilityId);
      if (selectedFacilityLabel) {
        selectedFacilityLabel.textContent = fac ? fac.name : 'cơ sở đã chọn';
      }
      const list = fac ? api.getSpacesForFacility(flow, fac.id) : [];
      if (!list.length) {
        spaceGrid.innerHTML =
          '<p class="sb-pane__desc">Hiện chưa có không gian cấu hình cho cơ sở này. Vui lòng chọn cơ sở khác hoặc liên hệ trực tiếp CASIC.</p>';
        return;
      }

      spaceGrid.innerHTML = list.map(function (sp) {
        const selected = state.spaceId === sp.id;
        const amenitiesHtml = (sp.amenities || []).map(function (a) {
          return '<li>' + api.escapeHtml(a) + '</li>';
        }).join('');
        return (
          '<article class="sb-select-card' + (selected ? ' is-selected' : '') + '" data-pick-space="' + api.escapeHtml(sp.id) + '" tabindex="0" role="radio" aria-checked="' + selected + '">' +
          '  <div class="sb-select-card__media">' +
          '    <img src="' + api.escapeHtml(sp.image) + '" alt="' + api.escapeHtml(sp.name) + '" loading="lazy">' +
          '    <span class="sb-select-card__badge">' + api.escapeHtml(sp.type) + '</span>' +
          '    <span class="sb-select-card__demo-pill">Dữ liệu mẫu</span>' +
          '  </div>' +
          '  <div class="sb-select-card__body">' +
          '    <h3 class="sb-select-card__title">' + api.escapeHtml(sp.name) + '</h3>' +
          '    <p class="sb-select-card__addr">' +
          '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>' +
          '      <span>' + api.escapeHtml(sp.capacityRef) + '</span>' +
          '    </p>' +
          '    <p class="sb-select-card__desc">' + api.escapeHtml(sp.shortDesc) + '</p>' +
          '    <ul class="sb-amenities">' + amenitiesHtml + '</ul>' +
          '    <div class="sb-select-card__foot">' +
          '      <button type="button" class="sb-pick-btn" data-pick-space="' + api.escapeHtml(sp.id) + '">' +
          (selected ? '✓ Đã chọn không gian này' : 'Chọn không gian này') +
          '      </button>' +
          '    </div>' +
          '  </div>' +
          '</article>'
        );
      }).join('');
    }

    function selectFacility(id) {
      if (state.facilityId !== id) {
        state.facilityId = id;
        state.spaceId = '';
      }
      showPaneAlert('sbAlertStep1', '');
      renderFacilities();
      renderSpaces();
      updateLiveSummary();
    }

    function selectSpace(id) {
      state.spaceId = id;
      showPaneAlert('sbAlertStep2', '');
      renderSpaces();
      updateLiveSummary();
    }

    if (facilityGrid) {
      facilityGrid.addEventListener('click', function (e) {
        const target = e.target.closest('[data-pick-facility]');
        if (!target) return;
        selectFacility(target.getAttribute('data-pick-facility'));
      });
      facilityGrid.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const card = e.target.closest('[data-pick-facility]');
        if (!card) return;
        e.preventDefault();
        selectFacility(card.getAttribute('data-pick-facility'));
      });
    }

    if (spaceGrid) {
      spaceGrid.addEventListener('click', function (e) {
        const target = e.target.closest('[data-pick-space]');
        if (!target) return;
        selectSpace(target.getAttribute('data-pick-space'));
      });
      spaceGrid.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const card = e.target.closest('[data-pick-space]');
        if (!card) return;
        e.preventDefault();
        selectSpace(card.getAttribute('data-pick-space'));
      });
    }

    if (dateInput) {
      const today = api.getTodayIso();
      dateInput.min = today;
      // Default to tomorrow for convenience
      const tmr = new Date();
      tmr.setDate(tmr.getDate() + 1);
      const pad = function (n) { return String(n).padStart(2, '0'); };
      dateInput.value = tmr.getFullYear() + '-' + pad(tmr.getMonth() + 1) + '-' + pad(tmr.getDate());
      dateInput.addEventListener('change', function () {
        setError('sbDate', 'errSbDate', '');
        updateLiveSummary();
      });
    }

    if (attendeesInput) {
      attendeesInput.value = flow === 'seat' ? '1' : '10';
      attendeesInput.addEventListener('input', function () {
        setError('sbAttendees', 'errSbAttendees', '');
        if (attendeesConfirmInput) attendeesConfirmInput.value = attendeesInput.value;
        updateLiveSummary();
      });
    }

    if (attendeesConfirmInput && attendeesInput) {
      attendeesConfirmInput.value = attendeesInput.value;
      attendeesConfirmInput.addEventListener('input', function () {
        setError('sbAttendeesConfirm', 'errSbAttendeesConfirm', '');
        attendeesInput.value = attendeesConfirmInput.value;
        updateLiveSummary();
      });
    }

    if (startSelect) {
      startSelect.addEventListener('change', function () {
        setError('sbStartTime', 'errSbStartTime', '');
        setError('sbEndTime', 'errSbEndTime', '');
        updateDuration();
      });
    }
    if (endSelect) {
      endSelect.addEventListener('change', function () {
        setError('sbEndTime', 'errSbEndTime', '');
        updateDuration();
      });
    }

    // Clear inline errors on input in Step 4
    [
      ['sbFullName', 'errSbFullName'],
      ['sbPhone', 'errSbPhone'],
      ['sbEmail', 'errSbEmail'],
      ['sbPurpose', 'errSbPurpose']
    ].forEach(function (pair) {
      const el = document.getElementById(pair[0]);
      if (el) {
        el.addEventListener('input', function () { setError(pair[0], pair[1], ''); });
      }
    });
    const policyEl = document.getElementById('sbPolicy');
    if (policyEl) {
      policyEl.addEventListener('change', function () { setError('', 'errSbPolicy', ''); });
    }

    function validateStep(stepNum) {
      if (stepNum === 1) {
        if (!state.facilityId) {
          showPaneAlert('sbAlertStep1', 'Vui lòng chọn 01 cơ sở CASIC trước khi tiếp tục.');
          return false;
        }
        showPaneAlert('sbAlertStep1', '');
        return true;
      }
      if (stepNum === 2) {
        if (!state.spaceId) {
          showPaneAlert('sbAlertStep2', 'Vui lòng chọn 01 loại phòng hoặc không gian trước khi tiếp tục.');
          return false;
        }
        showPaneAlert('sbAlertStep2', '');
        return true;
      }
      if (stepNum === 3) {
        let ok = true;
        const d = dateInput ? dateInput.value : '';
        if (!d) {
          ok = setError('sbDate', 'errSbDate', 'Vui lòng chọn ngày sử dụng.') && ok;
        } else if (d < api.getTodayIso()) {
          ok = setError('sbDate', 'errSbDate', 'Ngày sử dụng không thể nhỏ hơn ngày hiện tại.') && ok;
        } else {
          setError('sbDate', 'errSbDate', '');
        }

        const count = Number(attendeesInput ? attendeesInput.value : 0);
        if (!count || count < 1) {
          ok = setError('sbAttendees', 'errSbAttendees', 'Vui lòng nhập số lượng người hợp lệ (tối thiểu 1).') && ok;
        } else {
          setError('sbAttendees', 'errSbAttendees', '');
        }

        const st = startSelect ? startSelect.value : '';
        const et = endSelect ? endSelect.value : '';
        if (!st) {
          ok = setError('sbStartTime', 'errSbStartTime', 'Vui lòng chọn giờ bắt đầu.') && ok;
        } else {
          setError('sbStartTime', 'errSbStartTime', '');
        }
        if (!et) {
          ok = setError('sbEndTime', 'errSbEndTime', 'Vui lòng chọn giờ kết thúc.') && ok;
        } else if (st && api.timeToMinutes(et) <= api.timeToMinutes(st)) {
          ok = setError('sbEndTime', 'errSbEndTime', 'Giờ kết thúc phải lớn hơn giờ bắt đầu.') && ok;
        } else {
          setError('sbEndTime', 'errSbEndTime', '');
        }

        if (ok && attendeesConfirmInput && attendeesInput) {
          attendeesConfirmInput.value = attendeesInput.value;
        }
        return ok;
      }
      if (stepNum === 4) {
        let ok = true;
        const fullName = (document.getElementById('sbFullName')?.value || '').trim();
        const phone = (document.getElementById('sbPhone')?.value || '').trim();
        const email = (document.getElementById('sbEmail')?.value || '').trim();
        const att = Number(attendeesConfirmInput ? attendeesConfirmInput.value : 0);
        const purpose = (document.getElementById('sbPurpose')?.value || '').trim();
        const policyChecked = !!(policyEl && policyEl.checked);

        if (fullName.length < 2) {
          ok = setError('sbFullName', 'errSbFullName', 'Vui lòng nhập họ và tên đầy đủ.') && ok;
        } else {
          setError('sbFullName', 'errSbFullName', '');
        }
        if (!api.validatePhoneVN(phone)) {
          ok = setError('sbPhone', 'errSbPhone', 'Số điện thoại không hợp lệ (9–11 chữ số, bắt đầu bằng 0 hoặc +84).') && ok;
        } else {
          setError('sbPhone', 'errSbPhone', '');
        }
        if (!api.validateEmail(email)) {
          ok = setError('sbEmail', 'errSbEmail', 'Vui lòng nhập đúng định dạng email (ví dụ: ten@donvi.vn).') && ok;
        } else {
          setError('sbEmail', 'errSbEmail', '');
        }
        if (!att || att < 1) {
          ok = setError('sbAttendeesConfirm', 'errSbAttendeesConfirm', 'Số lượng người tham gia phải lớn hơn 0.') && ok;
        } else {
          setError('sbAttendeesConfirm', 'errSbAttendeesConfirm', '');
        }
        if (purpose.length < 4) {
          ok = setError('sbPurpose', 'errSbPurpose', 'Vui lòng nêu ngắn gọn mục đích sử dụng.') && ok;
        } else {
          setError('sbPurpose', 'errSbPurpose', '');
        }
        if (!policyChecked) {
          ok = setError('', 'errSbPolicy', 'Vui lòng xác nhận đồng ý với chính sách xử lý thông tin.') && ok;
        } else {
          setError('', 'errSbPolicy', '');
        }
        return ok;
      }
      return true;
    }

    function getSelectedFacility() {
      return api.getFacilityById(state.facilityId);
    }

    function getSelectedSpace() {
      const list = api.getSpacesForFacility(flow, state.facilityId);
      return list.find(function (s) { return s.id === state.spaceId; }) || null;
    }

    function updateLiveSummary() {
      const fac = getSelectedFacility();
      const sp = getSelectedSpace();
      const sumFac = document.getElementById('sumFacility');
      const sumSpace = document.getElementById('sumSpace');
      const sumDT = document.getElementById('sumDateTime');
      const sumAtt = document.getElementById('sumAttendees');

      if (sumFac) sumFac.textContent = fac ? fac.name + ' (' + fac.address + ')' : 'Chưa chọn cơ sở';
      if (sumSpace) sumSpace.textContent = sp ? sp.name + ' — ' + sp.type : (flow === 'seat' ? 'Chưa chọn khu vực' : 'Chưa chọn phòng');

      const d = dateInput ? dateInput.value : '';
      const st = startSelect ? startSelect.value : '';
      const et = endSelect ? endSelect.value : '';
      const dur = api.computeDurationLabel(st, et);
      if (sumDT) {
        if (d && st && et && dur) {
          sumDT.textContent = api.formatDateVN(d) + ' • ' + st + ' – ' + et + ' (' + dur + ')';
        } else if (d) {
          sumDT.textContent = api.formatDateVN(d);
        } else {
          sumDT.textContent = 'Chưa chọn ngày & giờ';
        }
      }

      const attVal = attendeesInput ? attendeesInput.value : '';
      if (sumAtt) sumAtt.textContent = attVal ? attVal + ' người' : 'Chưa nhập';
    }

    function renderReviewTable() {
      const fac = getSelectedFacility();
      const sp = getSelectedSpace();
      const st = startSelect ? startSelect.value : '';
      const et = endSelect ? endSelect.value : '';
      const dur = api.computeDurationLabel(st, et);
      const rows = [
        { label: 'Loại dịch vụ', value: flow === 'seat' ? 'Đặt chỗ làm việc (Coworking)' : 'Đặt phòng CASIC' },
        { label: 'Cơ sở CASIC', value: fac ? fac.name + ' — ' + fac.address : '—' },
        { label: flow === 'seat' ? 'Không gian làm việc' : 'Phòng sử dụng', value: sp ? sp.name + ' (' + sp.type + ')' : '—' },
        { label: 'Ngày sử dụng', value: api.formatDateVN(dateInput ? dateInput.value : '') },
        { label: 'Thời gian', value: st + ' – ' + et + (dur ? ' (' + dur + ')' : '') },
        { label: 'Số lượng người', value: (attendeesConfirmInput?.value || attendeesInput?.value || '1') + ' người' },
        { label: 'Họ và tên', value: (document.getElementById('sbFullName')?.value || '').trim() },
        { label: 'Đơn vị / Tổ chức', value: (document.getElementById('sbOrganization')?.value || '').trim() || 'Cá nhân' },
        { label: 'Số điện thoại', value: (document.getElementById('sbPhone')?.value || '').trim() },
        { label: 'Email', value: (document.getElementById('sbEmail')?.value || '').trim() },
        { label: 'Mục đích sử dụng', value: (document.getElementById('sbPurpose')?.value || '').trim() }
      ];
      const noteVal = (document.getElementById('sbNote')?.value || '').trim();
      if (noteVal) rows.push({ label: 'Ghi chú bổ sung', value: noteVal });
      renderReviewRows(document.getElementById('sbReviewTable'), rows);
    }

    // Step navigation clicks
    document.querySelectorAll('[data-next-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const nextStep = Number(btn.getAttribute('data-next-step'));
        if (!validateStep(state.step)) return;
        goToStep(nextStep);
      });
    });

    document.querySelectorAll('[data-prev-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        goToStep(Number(btn.getAttribute('data-prev-step')));
      });
    });

    document.querySelectorAll('[data-step-jump]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = Number(btn.getAttribute('data-step-jump'));
        if (target <= state.maxReachedStep && target !== state.step) {
          if (target > state.step && !validateStep(state.step)) return;
          goToStep(target);
        }
      });
    });

    const submitBtn = document.getElementById('sbSubmitBookingBtn');
    if (submitBtn) {
      submitBtn.addEventListener('click', function () {
        if (!validateStep(1) || !validateStep(2) || !validateStep(3) || !validateStep(4)) return;
        const fac = getSelectedFacility();
        const sp = getSelectedSpace();
        const st = startSelect ? startSelect.value : '';
        const et = endSelect ? endSelect.value : '';
        const saved = api.saveDemoBooking({
          serviceType: flow,
          serviceLabel: flow === 'seat' ? 'Đặt chỗ làm việc' : 'Đặt phòng',
          facilityId: fac ? fac.id : '',
          facilityName: fac ? fac.name : '',
          facilityAddress: fac ? fac.address : '',
          spaceId: sp ? sp.id : '',
          spaceName: sp ? sp.name + ' (' + sp.type + ')' : '',
          date: dateInput ? dateInput.value : '',
          timeRange: st + ' – ' + et,
          durationLabel: api.computeDurationLabel(st, et),
          attendees: (attendeesConfirmInput?.value || attendeesInput?.value || '1') + ' người',
          fullName: (document.getElementById('sbFullName')?.value || '').trim(),
          organization: (document.getElementById('sbOrganization')?.value || '').trim() || 'Cá nhân',
          phone: (document.getElementById('sbPhone')?.value || '').trim(),
          email: (document.getElementById('sbEmail')?.value || '').trim(),
          purpose: (document.getElementById('sbPurpose')?.value || '').trim(),
          note: (document.getElementById('sbNote')?.value || '').trim()
        });
        window.location.href = 'xac-nhan-dat-lich.html?code=' + encodeURIComponent(saved.code);
      });
    }

    // Bind outer step hooks to this flow's renderers
    onRenderReviewTable = renderReviewTable;
    onUpdateLiveSummary = updateLiveSummary;

    // Boot Room / Seat flow + honor optional ?hub= query param
    populateTimeSelects();
    const params = new URLSearchParams(window.location.search || '');
    const hubParam = params.get('hub');
    const preFac = hubParam ? api.getFacilityById(hubParam) : null;
    if (preFac) {
      state.facilityId = preFac.id;
    }
    renderFacilities();
    renderSpaces();
    updateLiveSummary();
  }

  /* --------------------------------------------------------------------------
     B. CONSULTING 4-STEP WORKFLOW (dat-lich-tu-van.html)
     -------------------------------------------------------------------------- */
  if (flow === 'consult') {
    const domainGrid = document.getElementById('sbDomainGrid');
    const domainDisplay = document.getElementById('sbConsultDomainText');
    const specialistSelect = document.getElementById('sbSpecialist');
    const locationWrap = document.getElementById('sbConsultLocationWrap');
    const locationSelect = document.getElementById('sbConsultLocation');
    const dateInput = document.getElementById('sbConsultDate');
    const slotGrid = document.getElementById('sbConsultSlots');

    function populateSpecialistsAndLocations() {
      if (locationSelect) {
        locationSelect.innerHTML =
          '<option value="">-- Chọn cơ sở CASIC mong muốn gặp trực tiếp --</option>' +
          api.FACILITIES.map(function (f) {
            return '<option value="' + api.escapeHtml(f.id) + '">' + api.escapeHtml(f.name + ' — ' + f.address) + '</option>';
          }).join('');
        locationSelect.value = 'casic-coworking';
      }

      if (specialistSelect) {
        let html = '<option value="">Để CASIC phân công chuyên viên phù hợp (Khuyến nghị)</option>';
        const staffList =
          window.CASIC_STAFF_DATA && Array.isArray(window.CASIC_STAFF_DATA.ORDERED_ALL)
            ? window.CASIC_STAFF_DATA.ORDERED_ALL
            : [];
        if (staffList.length) {
          staffList.slice(0, 14).forEach(function (st) {
            const label = st.name + ' — ' + st.role + (st.tag ? ' (' + st.tag + ')' : '');
            html += '<option value="' + api.escapeHtml(label) + '">' + api.escapeHtml(label) + '</option>';
          });
        }
        specialistSelect.innerHTML = html;
      }
    }

    function renderDomains() {
      if (!domainGrid) return;
      domainGrid.innerHTML = api.CONSULTING_DOMAINS.map(function (dom) {
        const selected = state.domainId === dom.id;
        return (
          '<article class="sb-select-card' + (selected ? ' is-selected' : '') + '" data-pick-domain="' + api.escapeHtml(dom.id) + '" tabindex="0" role="radio" aria-checked="' + selected + '">' +
          '  <div class="sb-select-card__media">' +
          '    <img src="' + api.escapeHtml(dom.image) + '" alt="' + api.escapeHtml(dom.alt) + '" loading="lazy">' +
          '    <span class="sb-select-card__badge">Lĩnh vực ' + api.escapeHtml(dom.num) + '</span>' +
          '    <span class="sb-domain-icon-pill">' + dom.iconSvg + '</span>' +
          '  </div>' +
          '  <div class="sb-select-card__body">' +
          '    <h3 class="sb-select-card__title">' + api.escapeHtml(dom.title) + '</h3>' +
          '    <p class="sb-select-card__desc">' + api.escapeHtml(dom.shortDesc) + '</p>' +
          '    <div class="sb-select-card__foot">' +
          '      <button type="button" class="sb-pick-btn" data-pick-domain="' + api.escapeHtml(dom.id) + '">' +
          (selected ? '✓ Đã chọn lĩnh vực này' : 'Chọn lĩnh vực này') +
          '      </button>' +
          '    </div>' +
          '  </div>' +
          '</article>'
        );
      }).join('');
    }

    function renderConsultSlots() {
      if (!slotGrid) return;
      slotGrid.innerHTML = api.CONSULT_TIME_SLOTS.map(function (sl) {
        const selected = state.consultSlot === sl.label;
        return (
          '<button type="button" class="sb-slot-btn' + (selected ? ' is-selected' : '') + '" data-pick-slot="' + api.escapeHtml(sl.label) + '" aria-pressed="' + selected + '">' +
          '  <strong>' + api.escapeHtml(sl.label) + '</strong>' +
          '  <span>' + api.escapeHtml(sl.period) + ' (Khung giờ đề xuất)</span>' +
          '</button>'
        );
      }).join('');
    }

    function selectDomain(id) {
      state.domainId = id;
      const dom = api.getDomainById(id);
      if (domainDisplay && dom) {
        domainDisplay.value = dom.title;
      }
      showPaneAlert('sbAlertConsultStep1', '');
      renderDomains();
      updateLiveSummary();
    }

    if (domainGrid) {
      domainGrid.addEventListener('click', function (e) {
        const target = e.target.closest('[data-pick-domain]');
        if (!target) return;
        selectDomain(target.getAttribute('data-pick-domain'));
      });
      domainGrid.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const card = e.target.closest('[data-pick-domain]');
        if (!card) return;
        e.preventDefault();
        selectDomain(card.getAttribute('data-pick-domain'));
      });
    }

    if (slotGrid) {
      slotGrid.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-pick-slot]');
        if (!btn) return;
        state.consultSlot = btn.getAttribute('data-pick-slot');
        setError('', 'errSbConsultSlot', '');
        renderConsultSlots();
        updateLiveSummary();
      });
    }

    document.querySelectorAll('input[name="consultMode"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        if (!radio.checked) return;
        state.consultMode = radio.value;
        if (locationWrap) {
          locationWrap.hidden = state.consultMode !== 'Trực tiếp tại CASIC';
        }
        updateLiveSummary();
      });
    });

    if (dateInput) {
      dateInput.min = api.getTodayIso();
      const tmr = new Date();
      tmr.setDate(tmr.getDate() + 1);
      const pad = function (n) { return String(n).padStart(2, '0'); };
      dateInput.value = tmr.getFullYear() + '-' + pad(tmr.getMonth() + 1) + '-' + pad(tmr.getDate());
      dateInput.addEventListener('change', function () {
        setError('sbConsultDate', 'errSbConsultDate', '');
        updateLiveSummary();
      });
    }

    if (locationSelect) {
      locationSelect.addEventListener('change', function () {
        setError('sbConsultLocation', 'errSbConsultLocation', '');
        updateLiveSummary();
      });
    }

    [
      ['sbConsultNeed', 'errSbConsultNeed'],
      ['sbFullName', 'errSbFullName'],
      ['sbPhone', 'errSbPhone'],
      ['sbEmail', 'errSbEmail']
    ].forEach(function (pair) {
      const el = document.getElementById(pair[0]);
      if (el) el.addEventListener('input', function () { setError(pair[0], pair[1], ''); });
    });

    const policyEl = document.getElementById('sbPolicy');
    if (policyEl) policyEl.addEventListener('change', function () { setError('', 'errSbPolicy', ''); });

    function validateConsultStep(stepNum) {
      if (stepNum === 1) {
        if (!state.domainId) {
          showPaneAlert('sbAlertConsultStep1', 'Vui lòng chọn 01 lĩnh vực tư vấn trước khi tiếp tục.');
          return false;
        }
        showPaneAlert('sbAlertConsultStep1', '');
        return true;
      }
      if (stepNum === 2) {
        let ok = true;
        const need = (document.getElementById('sbConsultNeed')?.value || '').trim();
        if (need.length < 10) {
          ok = setError('sbConsultNeed', 'errSbConsultNeed', 'Vui lòng mô tả nội dung cần tư vấn tối thiểu 10 ký tự.') && ok;
        } else {
          setError('sbConsultNeed', 'errSbConsultNeed', '');
        }

        if (state.consultMode === 'Trực tiếp tại CASIC' && locationSelect && !locationSelect.value) {
          ok = setError('sbConsultLocation', 'errSbConsultLocation', 'Vui lòng chọn cơ sở CASIC mong muốn tư vấn trực tiếp.') && ok;
        } else {
          setError('sbConsultLocation', 'errSbConsultLocation', '');
        }

        const d = dateInput ? dateInput.value : '';
        if (!d) {
          ok = setError('sbConsultDate', 'errSbConsultDate', 'Vui lòng chọn ngày mong muốn.') && ok;
        } else if (d < api.getTodayIso()) {
          ok = setError('sbConsultDate', 'errSbConsultDate', 'Ngày mong muốn không thể nhỏ hơn ngày hiện tại.') && ok;
        } else {
          setError('sbConsultDate', 'errSbConsultDate', '');
        }

        if (!state.consultSlot) {
          ok = setError('', 'errSbConsultSlot', 'Vui lòng chọn khung giờ mong muốn.') && ok;
        } else {
          setError('', 'errSbConsultSlot', '');
        }
        return ok;
      }
      if (stepNum === 3) {
        let ok = true;
        const fullName = (document.getElementById('sbFullName')?.value || '').trim();
        const phone = (document.getElementById('sbPhone')?.value || '').trim();
        const email = (document.getElementById('sbEmail')?.value || '').trim();
        const policyChecked = !!(policyEl && policyEl.checked);

        if (fullName.length < 2) {
          ok = setError('sbFullName', 'errSbFullName', 'Vui lòng nhập họ và tên đầy đủ.') && ok;
        } else {
          setError('sbFullName', 'errSbFullName', '');
        }
        if (!api.validatePhoneVN(phone)) {
          ok = setError('sbPhone', 'errSbPhone', 'Số điện thoại không hợp lệ (9–11 chữ số, bắt đầu bằng 0 hoặc +84).') && ok;
        } else {
          setError('sbPhone', 'errSbPhone', '');
        }
        if (!api.validateEmail(email)) {
          ok = setError('sbEmail', 'errSbEmail', 'Vui lòng nhập địa chỉ email hợp lệ.') && ok;
        } else {
          setError('sbEmail', 'errSbEmail', '');
        }
        if (!policyChecked) {
          ok = setError('', 'errSbPolicy', 'Vui lòng xác nhận đồng ý với chính sách xử lý thông tin.') && ok;
        } else {
          setError('', 'errSbPolicy', '');
        }
        return ok;
      }
      return true;
    }

    function updateLiveSummary() {
      const dom = api.getDomainById(state.domainId);
      const fac = locationSelect && locationSelect.value ? api.getFacilityById(locationSelect.value) : null;
      const sumDomain = document.getElementById('sumDomain');
      const sumMode = document.getElementById('sumConsultMode');
      const sumDT = document.getElementById('sumDateTime');

      if (sumDomain) sumDomain.textContent = dom ? dom.title : 'Chưa chọn lĩnh vực';
      if (sumMode) {
        sumMode.textContent =
          state.consultMode === 'Trực tiếp tại CASIC'
            ? state.consultMode + (fac ? ' (' + fac.name + ')' : '')
            : state.consultMode;
      }
      if (sumDT) {
        const d = dateInput ? dateInput.value : '';
        if (d && state.consultSlot) {
          sumDT.textContent = api.formatDateVN(d) + ' • ' + state.consultSlot;
        } else if (d) {
          sumDT.textContent = api.formatDateVN(d);
        } else {
          sumDT.textContent = 'Chưa chọn ngày & khung giờ';
        }
      }
    }

    function renderReviewTable() {
      const dom = api.getDomainById(state.domainId);
      const fac =
        state.consultMode === 'Trực tiếp tại CASIC' && locationSelect && locationSelect.value
          ? api.getFacilityById(locationSelect.value)
          : null;
      const rows = [
        { label: 'Loại dịch vụ', value: 'Đặt lịch tư vấn chuyên viên CASIC' },
        { label: 'Lĩnh vực tư vấn', value: dom ? dom.title : '—' },
        { label: 'Hình thức tư vấn', value: state.consultMode },
        {
          label: 'Địa điểm tư vấn',
          value: state.consultMode === 'Trực tiếp tại CASIC'
            ? (fac ? fac.name + ' — ' + fac.address : 'CASIC TP. Cần Thơ')
            : 'Trực tuyến (Google Meet / Zoom — gửi qua email sau khi xác nhận)'
        },
        { label: 'Ngày mong muốn', value: api.formatDateVN(dateInput ? dateInput.value : '') },
        { label: 'Khung giờ mong muốn', value: state.consultSlot || '—' },
        { label: 'Chuyên viên đề xuất', value: (specialistSelect?.value || '').trim() || 'CASIC phân công chuyên viên phù hợp' },
        { label: 'Nội dung cần tư vấn', value: (document.getElementById('sbConsultNeed')?.value || '').trim() }
      ];
      const outcome = (document.getElementById('sbConsultOutcome')?.value || '').trim();
      if (outcome) rows.push({ label: 'Kết quả mong muốn', value: outcome });
      rows.push(
        { label: 'Họ và tên', value: (document.getElementById('sbFullName')?.value || '').trim() },
        { label: 'Đơn vị / Doanh nghiệp', value: (document.getElementById('sbOrganization')?.value || '').trim() || 'Cá nhân' },
        { label: 'Số điện thoại', value: (document.getElementById('sbPhone')?.value || '').trim() },
        { label: 'Email', value: (document.getElementById('sbEmail')?.value || '').trim() }
      );
      const note = (document.getElementById('sbNote')?.value || '').trim();
      if (note) rows.push({ label: 'Ghi chú', value: note });
      renderReviewRows(document.getElementById('sbReviewTable'), rows);
    }

    document.querySelectorAll('[data-next-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!validateConsultStep(state.step)) return;
        goToStep(Number(btn.getAttribute('data-next-step')));
      });
    });

    document.querySelectorAll('[data-prev-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        goToStep(Number(btn.getAttribute('data-prev-step')));
      });
    });

    document.querySelectorAll('[data-step-jump]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = Number(btn.getAttribute('data-step-jump'));
        if (target <= state.maxReachedStep && target !== state.step) {
          if (target > state.step && !validateConsultStep(state.step)) return;
          goToStep(target);
        }
      });
    });

    const submitBtn = document.getElementById('sbSubmitBookingBtn');
    if (submitBtn) {
      submitBtn.addEventListener('click', function () {
        if (!validateConsultStep(1) || !validateConsultStep(2) || !validateConsultStep(3)) return;
        const dom = api.getDomainById(state.domainId);
        const fac =
          state.consultMode === 'Trực tiếp tại CASIC' && locationSelect && locationSelect.value
            ? api.getFacilityById(locationSelect.value)
            : null;
        const saved = api.saveDemoBooking({
          serviceType: 'consult',
          serviceLabel: 'Đặt lịch tư vấn',
          domainId: dom ? dom.id : '',
          spaceName: dom ? dom.title : '',
          consultMode: state.consultMode,
          facilityName: fac ? fac.name : (state.consultMode === 'Trực tuyến' ? 'Trực tuyến qua Google Meet / Zoom' : 'CASIC TP. Cần Thơ'),
          facilityAddress: fac ? fac.address : '',
          specialist: (specialistSelect?.value || '').trim() || 'CASIC phân công chuyên viên phù hợp',
          date: dateInput ? dateInput.value : '',
          timeRange: state.consultSlot,
          durationLabel: '1 giờ 30 phút (đề xuất)',
          fullName: (document.getElementById('sbFullName')?.value || '').trim(),
          organization: (document.getElementById('sbOrganization')?.value || '').trim() || 'Cá nhân',
          phone: (document.getElementById('sbPhone')?.value || '').trim(),
          email: (document.getElementById('sbEmail')?.value || '').trim(),
          purpose: (document.getElementById('sbConsultNeed')?.value || '').trim(),
          expectedOutcome: (document.getElementById('sbConsultOutcome')?.value || '').trim(),
          note: (document.getElementById('sbNote')?.value || '').trim()
        });
        window.location.href = 'xac-nhan-dat-lich.html?code=' + encodeURIComponent(saved.code);
      });
    }

    // Bind outer step hooks to consult flow renderers
    onRenderReviewTable = renderReviewTable;
    onUpdateLiveSummary = updateLiveSummary;

    // Boot Consult flow
    populateSpecialistsAndLocations();
    renderDomains();
    renderConsultSlots();
    updateLiveSummary();
  }
})();
