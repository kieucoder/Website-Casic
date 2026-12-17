/* ============================================================================
   CASIC.VN — ROOM DETAIL AVAILABILITY CALENDAR & TIME SLOT PICKER
   File: js/room-calendar.js
   - Powers the SIHUB-inspired "Lịch đặt phòng" section on chi-tiet-phong.html
   - Views: Tháng (Month) | Tuần (Week) | Danh sách (List)
   - Navigation: Prev / Next / Hôm nay
   - Time Slot Cards (07:00–11:00 & 13:00–17:00) with distinct states:
       Available | Confirmed (#059669) | Pending (#F59E0B) | Selected (#1565C0) | Past (#94A3B8)
   - Supports consecutive multi-slot selection, auto total duration calculation,
     strict overlap prevention, live booking summary & direct handoff to dat-lich.html
   ============================================================================ */

(function () {
  'use strict';

  var cat = window.CASIC_ROOMS_CATALOG;
  var sched = window.CASIC_ROOM_SCHEDULE;
  var sectionEl = document.getElementById('roomCalendarSection');
  if (!cat || !sched || !sectionEl) return;

  // Resolve current room identically to js/room-detail.js
  var params = new URLSearchParams(window.location.search || '');
  var roomParam = params.get('room') || '';
  var storedSel = cat.loadSelection();
  var room = cat.getRoomById(roomParam, { includeInactive: true }) || cat.getRoomById(storedSel.roomId, { includeInactive: true }) || cat.ROOMS[0];
  if (!room) return;
  var fac = cat.getFacilityById(room.facilityId, { includeInactive: true }) || cat.FACILITIES[0];
  var roomBookGuard = (typeof cat.isRoomBookable === 'function') ? cat.isRoomBookable(room.id) : { ok: true };

  // Ensure this room's independent schedule is initialized
  sched.ensureRoomSeeded(room.id);

  // DOM References
  var el = {
    roomPill: document.getElementById('rcRoomPill'),
    prevBtn: document.getElementById('rcPrevBtn'),
    nextBtn: document.getElementById('rcNextBtn'),
    todayBtn: document.getElementById('rcTodayBtn'),
    periodTitle: document.getElementById('rcPeriodTitle'),
    viewTabs: sectionEl.querySelectorAll('[data-rc-view]'),
    calShell: document.getElementById('rcCalendarBody'),
    selectedDateText: document.getElementById('rcSelectedDateText'),
    clearSelectionBtn: document.getElementById('rcClearSelectionBtn'),
    slotAlert: document.getElementById('rcSlotAlert'),
    morningSlotsGrid: document.getElementById('rcMorningSlots'),
    afternoonSlotsGrid: document.getElementById('rcAfternoonSlots'),
    startSelect: document.getElementById('rcStartTimeSelect'),
    endSelect: document.getElementById('rcEndTimeSelect'),
    sumRoomName: document.getElementById('rcSumRoomName'),
    sumDate: document.getElementById('rcSumDate'),
    sumStart: document.getElementById('rcSumStart'),
    sumEnd: document.getElementById('rcSumEnd'),
    sumDuration: document.getElementById('rcSumDuration'),
    sumDurationPill: document.getElementById('rcSumDurationPill'),
    sumAttendees: document.getElementById('rcSumAttendees'),
    sumAmenities: document.getElementById('rcSumAmenities'),
    continueBtn: document.getElementById('rcContinueBookingBtn'),
    sidebarBookBtn: document.getElementById('rsDetailBookNowBtn')
  };

  var WEEKDAY_LABELS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'];
  var todayDate = new Date();
  var todayStart = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate(), 0, 0, 0, 0);
  var todayIso = sched.toIsoDate(todayStart);

  // Determine default initial selectable date (today if any slot left, otherwise tomorrow)
  function pickInitialDate() {
    var todaySlots = sched.getDaySlotStates(room.id, todayIso, new Date());
    if (todaySlots.some(function (s) { return s.selectable; })) {
      return todayIso;
    }
    var tmr = new Date(todayStart.getFullYear(), todayStart.getMonth(), todayStart.getDate() + 1, 0, 0, 0, 0);
    return sched.toIsoDate(tmr);
  }

  var initDateIso = pickInitialDate();
  var initDateObj = sched.parseIsoDate(initDateIso) || todayStart;

  var state = {
    view: 'month', // 'month' | 'week' | 'list'
    anchorYear: initDateObj.getFullYear(),
    anchorMonth: initDateObj.getMonth(), // 0-indexed
    anchorWeekDate: initDateObj,
    selectedDate: initDateIso,
    selectedStartIdx: null,
    selectedEndIdx: null,
    customStartTime: '',
    customEndTime: '',
    attendees: String(room.defaultAttendees || room.minCap || 10)
  };

  /* --------------------------------------------------------------------------
     HELPERS
     -------------------------------------------------------------------------- */
  function showAlert(msg) {
    if (!el.slotAlert) return;
    if (!msg) {
      el.slotAlert.hidden = true;
      el.slotAlert.textContent = '';
    } else {
      el.slotAlert.hidden = false;
      el.slotAlert.textContent = msg;
    }
  }

  function getMondayOfWeek(d) {
    var copy = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
    var dow = copy.getDay(); // 0=Sun, 1=Mon...
    var diff = dow === 0 ? -6 : 1 - dow;
    copy.setDate(copy.getDate() + diff);
    return copy;
  }

  function isPastDay(dateIso) {
    var d = sched.parseIsoDate(dateIso);
    if (!d) return true;
    return d.getTime() < todayStart.getTime();
  }

  function getSelectedRange() {
    if (state.selectedStartIdx !== null && state.selectedEndIdx !== null) {
      var lo = Math.min(state.selectedStartIdx, state.selectedEndIdx);
      var hi = Math.max(state.selectedStartIdx, state.selectedEndIdx);
      var sSlot = sched.TIME_SLOTS[lo];
      var eSlot = sched.TIME_SLOTS[hi];
      if (sSlot && eSlot) {
        return {
          startTime: sSlot.start,
          endTime: eSlot.end,
          slotCount: hi - lo + 1,
          durationMinutes: (hi - lo + 1) * 60
        };
      }
    }
    if (state.customStartTime && state.customEndTime) {
      var mins = sched.timeToMinutes(state.customEndTime) - sched.timeToMinutes(state.customStartTime);
      if (mins > 0) {
        return {
          startTime: state.customStartTime,
          endTime: state.customEndTime,
          slotCount: 0,
          durationMinutes: mins
        };
      }
    }
    return null;
  }

  function clearTimeSelection() {
    state.selectedStartIdx = null;
    state.selectedEndIdx = null;
    state.customStartTime = '';
    state.customEndTime = '';
    showAlert('');
  }

  function getStartTimeOptions() {
    return sched.TIME_SLOTS.map(function (s) { return s.start; });
  }

  function getEndTimeOptions() {
    return sched.TIME_SLOTS.map(function (s) { return s.end; });
  }

  function buildBookingTargetUrl(range) {
    var url =
      'dat-lich.html?service=room' +
      '&hub=' + encodeURIComponent(fac.id) +
      '&room=' + encodeURIComponent(room.id);
    if (state.selectedDate) url += '&date=' + encodeURIComponent(state.selectedDate);
    if (range && range.startTime && range.endTime) {
      url += '&start=' + encodeURIComponent(range.startTime);
      url += '&end=' + encodeURIComponent(range.endTime);
    }
    if (state.attendees) url += '&attendees=' + encodeURIComponent(state.attendees);
    return url;
  }

  /* --------------------------------------------------------------------------
     1. RENDER TOOLBAR & CALENDAR VIEWS (MONTH / WEEK / LIST)
     -------------------------------------------------------------------------- */
  function updateToolbar() {
    el.viewTabs.forEach(function (tab) {
      var active = tab.getAttribute('data-rc-view') === state.view;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', String(active));
    });

    if (!el.periodTitle) return;
    if (state.view === 'week') {
      var mon = getMondayOfWeek(state.anchorWeekDate);
      var sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
      el.periodTitle.textContent =
        'Tuần ' + sched.pad2(mon.getDate()) + '/' + sched.pad2(mon.getMonth() + 1) +
        ' – ' + sched.pad2(sun.getDate()) + '/' + sched.pad2(sun.getMonth() + 1) + '/' + sun.getFullYear();
    } else {
      el.periodTitle.textContent = 'tháng ' + (state.anchorMonth + 1) + ' năm ' + state.anchorYear;
    }
  }

  function buildEventChipEl(text, variant, titleAttr) {
    var span = document.createElement('span');
    span.className = 'rc-event-chip rc-event-chip--' + variant;
    span.textContent = text;
    if (titleAttr) span.title = titleAttr;
    return span;
  }

  function renderMonthView() {
    var wrap = document.createElement('div');

    // Weekday Header Row (Mon -> Sun)
    var headRow = document.createElement('div');
    headRow.className = 'rc-weekdays';
    WEEKDAY_LABELS.forEach(function (lbl) {
      var cell = document.createElement('div');
      cell.className = 'rc-weekday';
      cell.textContent = lbl;
      headRow.appendChild(cell);
    });
    wrap.appendChild(headRow);

    var grid = document.createElement('div');
    grid.className = 'rc-month-grid';

    var firstOfMonth = new Date(state.anchorYear, state.anchorMonth, 1);
    var gridStart = getMondayOfWeek(firstOfMonth);
    var activeReservations = sched.getActiveReservationsForRoom(room.id);
    var byDate = {};
    activeReservations.forEach(function (r) {
      if (!byDate[r.date]) byDate[r.date] = [];
      byDate[r.date].push(r);
    });

    var activeRange = getSelectedRange();

    // 42 cells (6 weeks) or 35 cells (5 weeks) cleanly covering the month
    var lastOfMonth = new Date(state.anchorYear, state.anchorMonth + 1, 0);
    var daysFromGridStart = Math.round((lastOfMonth.getTime() - gridStart.getTime()) / (24 * 60 * 60 * 1000)) + 1;
    var totalCells = daysFromGridStart > 35 ? 42 : 35;

    for (var i = 0; i < totalCells; i += 1) {
      var cellDate = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      var iso = sched.toIsoDate(cellDate);
      var isOther = cellDate.getMonth() !== state.anchorMonth;
      var past = isPastDay(iso);
      var isToday = iso === todayIso;
      var isSel = iso === state.selectedDate;

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rc-day-cell';
      if (isOther) btn.classList.add('is-other-month');
      if (past) btn.classList.add('is-past-day');
      if (isToday) btn.classList.add('is-today');
      if (isSel) btn.classList.add('is-selected');
      btn.setAttribute('data-rc-date', iso);
      btn.setAttribute('aria-label', 'Ngày ' + sched.formatDisplayDate(iso) + (past ? ' (đã qua)' : ''));
      btn.setAttribute('aria-pressed', String(isSel));
      if (past) btn.disabled = true;

      var top = document.createElement('div');
      top.className = 'rc-day-top';
      if (isToday) {
        var todayTag = document.createElement('span');
        todayTag.className = 'rc-day-today-tag';
        todayTag.textContent = 'Hôm nay';
        top.appendChild(todayTag);
      }
      var num = document.createElement('span');
      num.className = 'rc-day-num';
      num.textContent = String(cellDate.getDate());
      top.appendChild(num);
      btn.appendChild(top);

      var evBox = document.createElement('div');
      evBox.className = 'rc-day-events';

      var dayList = (byDate[iso] || []).slice();
      var maxChips = 3;
      var shown = 0;

      dayList.forEach(function (res) {
        if (shown < maxChips) {
          var statusText = res.status === 'confirmed' ? 'Đã đặt' : 'Chờ xác nhận';
          evBox.appendChild(
            buildEventChipEl(
              res.startTime + ' - ' + res.endTime,
              res.status === 'confirmed' ? 'confirmed' : 'pending',
              statusText + ': ' + res.startTime + ' – ' + res.endTime + (res.title ? ' (' + res.title + ')' : '')
            )
          );
          shown += 1;
        }
      });

      // Live blue chip on selected day when user picked time slots
      if (isSel && activeRange) {
        evBox.appendChild(
          buildEventChipEl(
            activeRange.startTime + ' - ' + activeRange.endTime,
            'selected',
            'Đang chọn: ' + activeRange.startTime + ' – ' + activeRange.endTime
          )
        );
      }

      if (dayList.length > maxChips) {
        var more = document.createElement('span');
        more.className = 'rc-event-more';
        more.textContent = '+' + (dayList.length - maxChips) + ' lịch khác';
        evBox.appendChild(more);
      }

      btn.appendChild(evBox);
      grid.appendChild(btn);
    }

    wrap.appendChild(grid);
    return wrap;
  }

  function renderWeekView() {
    var grid = document.createElement('div');
    grid.className = 'rc-week-grid';

    var mon = getMondayOfWeek(state.anchorWeekDate);
    var activeRange = getSelectedRange();

    for (var i = 0; i < 7; i += 1) {
      var d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
      var iso = sched.toIsoDate(d);
      var past = isPastDay(iso);
      var isSel = iso === state.selectedDate;
      var dayRes = sched.getReservationsForDate(room.id, iso);
      var slotStates = sched.getDaySlotStates(room.id, iso, new Date());
      var availCount = slotStates.filter(function (s) { return s.selectable; }).length;

      var col = document.createElement('button');
      col.type = 'button';
      col.className = 'rc-week-col';
      if (past) col.classList.add('is-past-day');
      if (isSel) col.classList.add('is-selected');
      col.setAttribute('data-rc-date', iso);
      if (past) col.disabled = true;

      var head = document.createElement('div');
      head.className = 'rc-week-col__head';
      var dow = document.createElement('span');
      dow.className = 'rc-week-col__dow';
      dow.textContent = WEEKDAY_LABELS[i];
      var dt = document.createElement('span');
      dt.className = 'rc-week-col__date';
      dt.textContent = sched.pad2(d.getDate()) + '/' + sched.pad2(d.getMonth() + 1);
      head.appendChild(dow);
      head.appendChild(dt);
      col.appendChild(head);

      var evBox = document.createElement('div');
      evBox.className = 'rc-day-events';
      dayRes.forEach(function (res) {
        evBox.appendChild(
          buildEventChipEl(
            res.startTime + ' - ' + res.endTime,
            res.status === 'confirmed' ? 'confirmed' : 'pending',
            res.title || ''
          )
        );
      });
      if (isSel && activeRange) {
        evBox.appendChild(buildEventChipEl(activeRange.startTime + ' - ' + activeRange.endTime, 'selected'));
      }
      col.appendChild(evBox);

      var foot = document.createElement('div');
      foot.className = 'rc-week-col__avail';
      foot.textContent = past ? 'Đã qua' : (availCount > 0 ? 'Trống ' + availCount + ' khung' : 'Hết khung trống');
      col.appendChild(foot);

      grid.appendChild(col);
    }

    return grid;
  }

  function renderListView() {
    var listWrap = document.createElement('div');
    listWrap.className = 'rc-list-view';

    var monthRes = sched.getReservationsForMonth(room.id, state.anchorYear, state.anchorMonth);
    if (monthRes.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'rc-list-empty';
      empty.textContent = 'Chưa có lịch đặt phòng nào trong tháng ' + (state.anchorMonth + 1) + '/' + state.anchorYear + '. Tất cả khung giờ trong tháng đang còn trống.';
      listWrap.appendChild(empty);
      return listWrap;
    }

    // Group by date
    var groups = {};
    var order = [];
    monthRes.forEach(function (r) {
      if (!groups[r.date]) {
        groups[r.date] = [];
        order.push(r.date);
      }
      groups[r.date].push(r);
    });

    order.forEach(function (iso) {
      var card = document.createElement('div');
      card.className = 'rc-list-day';

      var head = document.createElement('div');
      head.className = 'rc-list-day__head';
      var dateLbl = document.createElement('span');
      dateLbl.className = 'rc-list-day__date';
      dateLbl.textContent = 'Ngày ' + sched.formatDisplayDate(iso);
      head.appendChild(dateLbl);

      if (!isPastDay(iso)) {
        var pickBtn = document.createElement('button');
        pickBtn.type = 'button';
        pickBtn.className = 'rc-list-day__pick';
        pickBtn.setAttribute('data-rc-date', iso);
        pickBtn.textContent = 'Xem khung giờ ngày này';
        head.appendChild(pickBtn);
      }
      card.appendChild(head);

      var itemsBox = document.createElement('div');
      itemsBox.className = 'rc-list-items';
      groups[iso].forEach(function (res) {
        var row = document.createElement('div');
        row.className = 'rc-list-row';

        var left = document.createElement('div');
        left.className = 'rc-list-row__left';

        var tm = document.createElement('span');
        tm.className = 'rc-list-row__time';
        tm.textContent = res.startTime + ' – ' + res.endTime;

        var ttl = document.createElement('span');
        ttl.className = 'rc-list-row__title';
        ttl.textContent = res.title || 'Lịch sử dụng phòng CASIC';

        left.appendChild(tm);
        left.appendChild(ttl);

        var badge = document.createElement('span');
        badge.className = 'rc-list-badge rc-list-badge--' + (res.status === 'confirmed' ? 'confirmed' : 'pending');
        badge.textContent = res.status === 'confirmed' ? 'Đã đặt' : 'Chờ xác nhận';

        row.appendChild(left);
        row.appendChild(badge);
        itemsBox.appendChild(row);
      });

      card.appendChild(itemsBox);
      listWrap.appendChild(card);
    });

    return listWrap;
  }

  function renderCalendar() {
    updateToolbar();
    if (!el.calShell) return;
    el.calShell.textContent = '';

    if (state.view === 'week') {
      el.calShell.appendChild(renderWeekView());
    } else if (state.view === 'list') {
      el.calShell.appendChild(renderListView());
    } else {
      el.calShell.appendChild(renderMonthView());
    }
  }

  /* --------------------------------------------------------------------------
     2. RENDER TIME SLOTS & SYNCHRONIZED START/END SELECTORS
     -------------------------------------------------------------------------- */
  function isSlotIndexSelected(idx) {
    if (state.selectedStartIdx !== null && state.selectedEndIdx !== null) {
      var lo = Math.min(state.selectedStartIdx, state.selectedEndIdx);
      var hi = Math.max(state.selectedStartIdx, state.selectedEndIdx);
      return idx >= lo && idx <= hi;
    }
    if (state.customStartTime && state.customEndTime) {
      var s = sched.TIME_SLOTS[idx];
      if (!s) return false;
      return sched.intervalsOverlap(s.start, s.end, state.customStartTime, state.customEndTime);
    }
    return false;
  }

  function renderSlotButton(slotState) {
    var selected = slotState.selectable && isSlotIndexSelected(slotState.index);
    var visualState = selected ? 'selected' : slotState.status;

    var statusLabelMap = {
      available: 'Còn trống',
      selected: 'Đang chọn',
      confirmed: 'Đã đặt',
      pending: 'Chờ xác nhận',
      past: 'Đã qua'
    };

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rc-slot-btn rc-slot-btn--' + visualState;
    btn.setAttribute('data-rc-slot-idx', String(slotState.index));
    btn.setAttribute('data-rc-slot-state', visualState);
    btn.setAttribute('aria-pressed', String(selected));
    btn.disabled = !slotState.selectable;

    var tSpan = document.createElement('span');
    tSpan.className = 'rc-slot-btn__time';
    tSpan.textContent = slotState.start + ' – ' + slotState.end;

    var sSpan = document.createElement('span');
    sSpan.className = 'rc-slot-btn__status';
    sSpan.textContent = statusLabelMap[visualState] || 'Còn trống';

    btn.appendChild(tSpan);
    btn.appendChild(sSpan);
    return btn;
  }

  function renderRangeSelects() {
    if (!el.startSelect || !el.endSelect) return;
    var range = getSelectedRange();

    el.startSelect.textContent = '';
    var optStartEmpty = document.createElement('option');
    optStartEmpty.value = '';
    optStartEmpty.textContent = '-- Chọn giờ bắt đầu --';
    el.startSelect.appendChild(optStartEmpty);

    getStartTimeOptions().forEach(function (t) {
      var o = document.createElement('option');
      o.value = t;
      o.textContent = t;
      if (range && range.startTime === t) o.selected = true;
      el.startSelect.appendChild(o);
    });

    el.endSelect.textContent = '';
    var optEndEmpty = document.createElement('option');
    optEndEmpty.value = '';
    optEndEmpty.textContent = '-- Chọn giờ kết thúc --';
    el.endSelect.appendChild(optEndEmpty);

    getEndTimeOptions().forEach(function (t) {
      var o = document.createElement('option');
      o.value = t;
      o.textContent = t;
      if (range && range.endTime === t) o.selected = true;
      el.endSelect.appendChild(o);
    });
  }

  function renderTimeSlots() {
    if (el.selectedDateText) {
      el.selectedDateText.textContent = sched.formatDisplayDate(state.selectedDate);
    }

    var slotStates = sched.getDaySlotStates(room.id, state.selectedDate, new Date());

    if (el.morningSlotsGrid) {
      el.morningSlotsGrid.textContent = '';
      slotStates.filter(function (s) { return s.session === 'morning'; }).forEach(function (s) {
        el.morningSlotsGrid.appendChild(renderSlotButton(s));
      });
    }

    if (el.afternoonSlotsGrid) {
      el.afternoonSlotsGrid.textContent = '';
      slotStates.filter(function (s) { return s.session === 'afternoon'; }).forEach(function (s) {
        el.afternoonSlotsGrid.appendChild(renderSlotButton(s));
      });
    }

    renderRangeSelects();
  }

  /* --------------------------------------------------------------------------
     3. RENDER BOOKING INFO SUMMARY & SYNC SIDEBAR CTA
     -------------------------------------------------------------------------- */
  function renderSummary() {
    var range = getSelectedRange();

    if (el.sumRoomName) el.sumRoomName.textContent = room.name;
    if (el.sumDate) el.sumDate.textContent = sched.formatDisplayDate(state.selectedDate);

    if (el.sumStart) {
      el.sumStart.textContent = range ? range.startTime : 'Chưa chọn';
      el.sumStart.classList.toggle('rc-summary-item__val--empty', !range);
    }
    if (el.sumEnd) {
      el.sumEnd.textContent = range ? range.endTime : 'Chưa chọn';
      el.sumEnd.classList.toggle('rc-summary-item__val--empty', !range);
    }
    if (el.sumDuration) {
      el.sumDuration.textContent = range ? sched.formatDurationVN(range.durationMinutes) : 'Chưa xác định';
      el.sumDuration.classList.toggle('rc-summary-item__val--empty', !range);
    }
    if (el.sumDurationPill) {
      if (range) {
        el.sumDurationPill.hidden = false;
        el.sumDurationPill.textContent = 'Tổng: ' + sched.formatDurationVN(range.durationMinutes);
      } else {
        el.sumDurationPill.hidden = true;
      }
    }

    if (el.clearSelectionBtn) {
      el.clearSelectionBtn.hidden = !range;
    }

    // Keep sidebar "Đặt phòng ngay" href updated with active selection
    if (el.sidebarBookBtn) {
      el.sidebarBookBtn.href = buildBookingTargetUrl(range);
    }
  }

  function renderAll() {
    renderCalendar();
    renderTimeSlots();
    renderSummary();
  }

  /* --------------------------------------------------------------------------
     4. INTERACTION HANDLERS (DATE CLICK, MULTI-SLOT SELECTION, START/END)
     -------------------------------------------------------------------------- */
  function selectDate(dateIso) {
    if (!dateIso || isPastDay(dateIso)) return;
    state.selectedDate = dateIso;
    var parsed = sched.parseIsoDate(dateIso);
    if (parsed) {
      state.anchorYear = parsed.getFullYear();
      state.anchorMonth = parsed.getMonth();
      state.anchorWeekDate = parsed;
    }
    clearTimeSelection();
    renderAll();
  }

  function handleSlotClick(idx) {
    var slotStates = sched.getDaySlotStates(room.id, state.selectedDate, new Date());
    var clicked = slotStates[idx];
    if (!clicked || !clicked.selectable) return;

    showAlert('');
    state.customStartTime = '';
    state.customEndTime = '';

    // Case 1: No current selection -> select single 1h slot
    if (state.selectedStartIdx === null || state.selectedEndIdx === null) {
      state.selectedStartIdx = idx;
      state.selectedEndIdx = idx;
      renderAll();
      return;
    }

    var lo = Math.min(state.selectedStartIdx, state.selectedEndIdx);
    var hi = Math.max(state.selectedStartIdx, state.selectedEndIdx);

    // Case 2: Clicking the only selected slot toggles it off
    if (lo === hi && idx === lo) {
      clearTimeSelection();
      renderAll();
      return;
    }

    // Case 3: Clicking a boundary of multi-slot range shrinks it by 1 slot
    if (idx === lo && hi > lo) {
      state.selectedStartIdx = lo + 1;
      state.selectedEndIdx = hi;
      renderAll();
      return;
    }
    if (idx === hi && hi > lo) {
      state.selectedStartIdx = lo;
      state.selectedEndIdx = hi - 1;
      renderAll();
      return;
    }

    // Case 4: Clicking inside an existing range shrinks to that single slot
    if (idx > lo && idx < hi) {
      state.selectedStartIdx = idx;
      state.selectedEndIdx = idx;
      renderAll();
      return;
    }

    // Case 5: Extending to a new slot — enforce same session (morning 0..3 or afternoon 4..7) & zero conflicts in between
    var currentSession = sched.TIME_SLOTS[lo].session;
    if (clicked.session !== currentSession) {
      // Switching cleanly between Morning and Afternoon sessions
      state.selectedStartIdx = idx;
      state.selectedEndIdx = idx;
      renderAll();
      return;
    }

    var newLo = Math.min(lo, idx);
    var newHi = Math.max(hi, idx);

    // Check every intermediate slot for confirmed/pending/past conflicts
    var blockedSlot = null;
    for (var k = newLo; k <= newHi; k += 1) {
      if (!slotStates[k] || !slotStates[k].selectable) {
        blockedSlot = slotStates[k];
        break;
      }
    }

    if (blockedSlot) {
      var reasonLbl = blockedSlot.status === 'confirmed' ? 'đã được đặt' : (blockedSlot.status === 'pending' ? 'đang chờ xác nhận' : 'không khả dụng');
      showAlert(
        'Không thể chọn khoảng giờ liên tiếp đi qua khung ' +
        blockedSlot.start + ' – ' + blockedSlot.end + ' (' + reasonLbl + '). Vui lòng chọn các khung giờ liên tiếp còn trống.'
      );
      return;
    }

    state.selectedStartIdx = newLo;
    state.selectedEndIdx = newHi;
    renderAll();
  }

  function handleRangeSelectChange() {
    if (!el.startSelect || !el.endSelect) return;
    var sVal = el.startSelect.value;
    var eVal = el.endSelect.value;

    showAlert('');
    if (!sVal || !eVal) {
      if (sVal && !eVal) {
        // Auto-select the 1-hour slot starting at sVal
        var matchedStartIdx = sched.TIME_SLOTS.findIndex(function (s) { return s.start === sVal; });
        if (matchedStartIdx !== -1) {
          var st = sched.getDaySlotStates(room.id, state.selectedDate, new Date())[matchedStartIdx];
          if (st && st.selectable) {
            state.selectedStartIdx = matchedStartIdx;
            state.selectedEndIdx = matchedStartIdx;
            state.customStartTime = '';
            state.customEndTime = '';
            renderAll();
            return;
          }
        }
      }
      return;
    }

    var check = sched.checkRangeAvailability(room.id, state.selectedDate, sVal, eVal, new Date());
    if (!check.ok) {
      showAlert(check.reason);
      renderRangeSelects();
      return;
    }

    // If start & end match slots in the same session, store via slot indices; otherwise custom range
    var sIdx = sched.TIME_SLOTS.findIndex(function (s) { return s.start === sVal; });
    var eIdx = sched.TIME_SLOTS.findIndex(function (s) { return s.end === eVal; });
    if (sIdx !== -1 && eIdx !== -1 && sIdx <= eIdx && sched.TIME_SLOTS[sIdx].session === sched.TIME_SLOTS[eIdx].session) {
      state.selectedStartIdx = sIdx;
      state.selectedEndIdx = eIdx;
      state.customStartTime = '';
      state.customEndTime = '';
    } else {
      state.selectedStartIdx = null;
      state.selectedEndIdx = null;
      state.customStartTime = sVal;
      state.customEndTime = eVal;
    }
    renderAll();
  }

  function handleContinueBooking() {
    showAlert('');
    var range = getSelectedRange();
    if (!state.selectedDate) {
      showAlert('Vui lòng chọn ngày sử dụng trên lịch đặt phòng.');
      return;
    }
    if (!range) {
      showAlert('Vui lòng chọn ít nhất một khung giờ sử dụng còn trống trước khi tiếp tục.');
      if (el.morningSlotsGrid) {
        el.morningSlotsGrid.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    // Re-validate availability right before handoff
    var check = sched.checkRangeAvailability(room.id, state.selectedDate, range.startTime, range.endTime, new Date());
    if (!check.ok) {
      showAlert(check.reason);
      renderAll();
      return;
    }

    var att = parseInt(state.attendees, 10);
    if (isNaN(att) || att < 1 || att > 500) {
      showAlert('Vui lòng nhập số lượng người tham gia hợp lệ (từ 1 đến 500 người).');
      if (el.sumAttendees) el.sumAttendees.focus();
      return;
    }

    cat.saveSelection(fac.id, room.id);
    sched.saveBookingHandoff({
      facilityId: fac.id,
      roomId: room.id,
      roomName: room.name,
      date: state.selectedDate,
      startTime: range.startTime,
      endTime: range.endTime,
      durationMinutes: range.durationMinutes,
      attendees: att,
      savedAt: new Date().toISOString()
    });

    window.location.href = buildBookingTargetUrl(range);
  }

  /* --------------------------------------------------------------------------
     5. INITIALIZE STATIC ROOM METADATA & EVENT LISTENERS
     -------------------------------------------------------------------------- */
  if (el.roomPill) el.roomPill.textContent = room.name;
  if (el.sumAttendees) {
    el.sumAttendees.value = state.attendees;
    el.sumAttendees.addEventListener('input', function () {
      state.attendees = el.sumAttendees.value;
      renderSummary();
    });
  }
  if (el.sumAmenities) {
    el.sumAmenities.textContent = '';
    var ams = Array.isArray(room.featuredAmenities) ? room.featuredAmenities : [];
    ams.forEach(function (am) {
      var tag = document.createElement('span');
      tag.className = 'rc-summary-amenity-tag';
      tag.textContent = am;
      el.sumAmenities.appendChild(tag);
    });
  }

  // Prev / Next / Today Navigation
  if (el.prevBtn) {
    el.prevBtn.addEventListener('click', function () {
      if (state.view === 'week') {
        state.anchorWeekDate = new Date(
          state.anchorWeekDate.getFullYear(),
          state.anchorWeekDate.getMonth(),
          state.anchorWeekDate.getDate() - 7
        );
        state.anchorYear = state.anchorWeekDate.getFullYear();
        state.anchorMonth = state.anchorWeekDate.getMonth();
      } else {
        var prev = new Date(state.anchorYear, state.anchorMonth - 1, 1);
        state.anchorYear = prev.getFullYear();
        state.anchorMonth = prev.getMonth();
        state.anchorWeekDate = prev;
      }
      renderCalendar();
    });
  }

  if (el.nextBtn) {
    el.nextBtn.addEventListener('click', function () {
      if (state.view === 'week') {
        state.anchorWeekDate = new Date(
          state.anchorWeekDate.getFullYear(),
          state.anchorWeekDate.getMonth(),
          state.anchorWeekDate.getDate() + 7
        );
        state.anchorYear = state.anchorWeekDate.getFullYear();
        state.anchorMonth = state.anchorWeekDate.getMonth();
      } else {
        var next = new Date(state.anchorYear, state.anchorMonth + 1, 1);
        state.anchorYear = next.getFullYear();
        state.anchorMonth = next.getMonth();
        state.anchorWeekDate = next;
      }
      renderCalendar();
    });
  }

  if (el.todayBtn) {
    el.todayBtn.addEventListener('click', function () {
      var targetIso = pickInitialDate();
      var targetObj = sched.parseIsoDate(targetIso) || todayStart;
      state.anchorYear = todayStart.getFullYear();
      state.anchorMonth = todayStart.getMonth();
      state.anchorWeekDate = todayStart;
      state.selectedDate = targetIso;
      clearTimeSelection();
      renderAll();
    });
  }

  // View Switcher (Tháng | Tuần | Danh sách)
  el.viewTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var nextView = tab.getAttribute('data-rc-view');
      if (!nextView || nextView === state.view) return;
      state.view = nextView;
      if (nextView === 'week') {
        var selObj = sched.parseIsoDate(state.selectedDate);
        if (selObj) state.anchorWeekDate = selObj;
      }
      renderCalendar();
    });
  });

  // Delegated Day Click in Calendar (Month, Week, List views)
  if (el.calShell) {
    el.calShell.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-rc-date]');
      if (!btn || btn.disabled) return;
      selectDate(btn.getAttribute('data-rc-date'));
    });
  }

  // Delegated Slot Click in Morning & Afternoon Grids
  [el.morningSlotsGrid, el.afternoonSlotsGrid].forEach(function (gridEl) {
    if (!gridEl) return;
    gridEl.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-rc-slot-idx]');
      if (!btn || btn.disabled) return;
      handleSlotClick(parseInt(btn.getAttribute('data-rc-slot-idx'), 10));
    });
  });

  if (el.startSelect) el.startSelect.addEventListener('change', handleRangeSelectChange);
  if (el.endSelect) el.endSelect.addEventListener('change', handleRangeSelectChange);
  if (el.clearSelectionBtn) {
    el.clearSelectionBtn.addEventListener('click', function () {
      clearTimeSelection();
      renderAll();
    });
  }
  if (el.continueBtn) {
    if (!roomBookGuard.ok) {
      el.continueBtn.disabled = true;
      el.continueBtn.textContent = 'Phòng tạm ngừng đặt lịch';
      showAlert(roomBookGuard.reason || 'Phòng này hiện đã ngừng hoạt động hoặc đang tạm ẩn — không thể tiếp tục đặt lịch.');
    } else {
      el.continueBtn.addEventListener('click', function () {
        var freshGuard = (typeof cat.isRoomBookable === 'function') ? cat.isRoomBookable(room.id) : { ok: true };
        if (!freshGuard.ok) {
          showAlert(freshGuard.reason || 'Phòng này vừa ngừng hoạt động và không thể đặt lịch.');
          return;
        }
        handleContinueBooking();
      });
    }
  }

  // Live refresh if schedule changes in another tab or store update
  window.addEventListener('casic:room-schedule:updated', function () {
    renderAll();
  });
  window.addEventListener('storage', function (e) {
    if (e && (e.key === 'casic_room_schedule_v1' || e.key === 'casic_bookings' || e.key === 'casic_admin_db_v1')) {
      renderAll();
    }
  });

  // Initial render
  renderAll();
})();
