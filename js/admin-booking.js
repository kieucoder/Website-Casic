/* ==========================================================================
   CASIC.VN — Admin Work Appointment Management Frontend (js/admin-booking.js)
   - Connects to Node.js + SQLite REST API (/api/admin/*)
   - Dashboard KPIs, Filtering, Detail Modal, Confirm/Reject/Reschedule/Complete/Cancel
   - Day / Week / Month Calendar Views & Working-Hours / Holidays Settings Editor
   ========================================================================== */

(function () {
  'use strict';

  const API_ORIGIN = window.CASIC_API_BASE
    ? String(window.CASIC_API_BASE).replace(/\/+$/, '')
    : (window.location.port === '3000' || window.location.pathname.startsWith('/api')
      ? ''
      : (window.location.protocol === 'file:' ||
         window.location.port === '5500' ||
         window.location.port === '5501')
        ? window.location.protocol + '//' + window.location.hostname + ':3000'
        : '');

  const STATUS_META = {
    PENDING: { label: 'Chờ xác nhận', short: 'Chờ xác nhận' },
    CONFIRMED: { label: 'Đã xác nhận', short: 'Đã xác nhận' },
    RESCHEDULE_PROPOSED: { label: 'Đề xuất đổi lịch', short: 'Đề xuất đổi' },
    COMPLETED: { label: 'Đã hoàn thành', short: 'Hoàn thành' },
    REJECTED: { label: 'Đã từ chối', short: 'Từ chối' },
    CANCELLED: { label: 'Đã hủy', short: 'Đã hủy' }
  };

  const MAIL_TYPE_LABELS = {
    CASIC_NEW: 'Email 1 — Thông báo cho CASIC',
    CUSTOMER_RECEIVED: 'Email 2 — Tiếp nhận khách hàng',
    CUSTOMER_CONFIRMED: 'Email 3 — Xác nhận chính thức',
    CUSTOMER_RESCHEDULED: 'Email 4 — Đề xuất đổi lịch',
    CUSTOMER_REJECTED: 'Email 4 — Thông báo từ chối',
    CUSTOMER_CANCELLED: 'Email 4 — Thông báo hủy lịch',
    REMINDER_24H: 'Email 5 — Nhắc lịch trước 24h'
  };

  const state = {
    adminKey: sessionStorage.getItem('casic_admin_key') || '',
    services: [],
    locations: [],
    staff: [],
    settings: null,
    smtp: null,
    stats: null,
    appointments: [],
    allAppointments: [],
    activeTab: 'list',
    calView: 'month',
    calAnchor: new Date(),
    activeModalAppt: null,
    activeActionPane: 'confirm',
    holidaysDraft: []
  };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDateVN(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}/.test(isoDate)) return isoDate || '—';
    const [y, m, d] = isoDate.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  }

  function formatDateTimeVN(isoTs) {
    if (!isoTs) return '—';
    const dt = new Date(isoTs);
    if (Number.isNaN(dt.getTime())) return isoTs;
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(dt.getDate())}/${pad(dt.getMonth() + 1)}/${dt.getFullYear()} ${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
  }

  function toYmd(dateObj) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())}`;
  }

  async function api(path, options = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    if (state.adminKey) headers['X-Admin-Key'] = state.adminKey;
    const res = await fetch(API_ORIGIN + path, Object.assign({}, options, { headers }));
    let data = {};
    try {
      data = await res.json();
    } catch {
      data = { ok: false, error: `Lỗi phản hồi HTTP ${res.status}` };
    }
    if (!res.ok) {
      const err = new Error(data.error || `Yêu cầu thất bại (${res.status})`);
      err.status = res.status;
      err.payload = data;
      throw err;
    }
    return data;
  }

  function showToast(type, htmlMsg) {
    const el = document.getElementById('admToast');
    if (!el) return;
    el.className = `adm-toast adm-toast--${type} is-show`;
    el.innerHTML = htmlMsg;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      el.classList.remove('is-show');
    }, 8000);
  }

  function renderEmailSummaryNote(delivery) {
    if (!delivery) return '';
    if (delivery.status === 'SENT') {
      return `<strong>Email đã gửi thành công</strong> tới ${esc(delivery.recipient)}.`;
    }
    if (delivery.status === 'NOT_CONFIGURED') {
      return `<strong>Chưa cấu hình SMTP</strong> (${esc(delivery.error || 'thiếu biến môi trường .env')}) — Hệ thống KHÔNG gửi giả lập; xem tab <em>Cấu hình lịch &amp; Email SMTP</em>.`;
    }
    return `<strong>Gửi email thất bại:</strong> ${esc(delivery.error || 'Lỗi SMTP')}`;
  }

  /* ---------------- AUTH FLOW ---------------- */
  function setLoggedIn(isIn) {
    document.getElementById('admAuthSection').style.display = isIn ? 'none' : 'block';
    document.getElementById('admWorkspace').style.display = isIn ? 'block' : 'none';
    document.getElementById('admLogoutBtn').style.display = isIn ? 'inline-flex' : 'none';
  }

  async function attemptBootstrap() {
    if (!state.adminKey) {
      setLoggedIn(false);
      return;
    }
    try {
      await loadDashboardAndList();
      setLoggedIn(true);
    } catch (err) {
      if (err.status === 401) {
        sessionStorage.removeItem('casic_admin_key');
        state.adminKey = '';
        setLoggedIn(false);
      } else {
        setLoggedIn(false);
        const errBox = document.getElementById('admLoginError');
        errBox.style.display = 'block';
        errBox.textContent =
          'Không thể kết nối máy chủ đặt lịch (' + (API_ORIGIN || window.location.origin) + '). Vui lòng chạy lệnh "npm start" trong thư mục dự án.';
      }
    }
  }

  /* ---------------- DATA LOADING ---------------- */
  async function loadDashboardAndList() {
    const dash = await api('/api/admin/dashboard');
    state.services = dash.services || [];
    state.locations = dash.locations || [];
    state.staff = dash.staff || [];
    state.settings = dash.settings || null;
    state.smtp = dash.smtp || null;
    state.stats = dash.stats || null;

    populateFilterOptions();
    renderStats();
    renderSmtpStatus();
    renderSettingsForm();

    await Promise.all([loadFilteredAppointments(), loadAllAppointmentsForCalendar()]);
  }

  async function loadFilteredAppointments() {
    const params = new URLSearchParams();
    const q = (document.getElementById('fltSearch').value || '').trim();
    const status = document.getElementById('fltStatus').value;
    const serviceId = document.getElementById('fltService').value;
    const locationId = document.getElementById('fltLocation').value;
    const staffId = document.getElementById('fltStaff').value;

    if (q) params.set('q', q);
    if (status && status !== 'ALL') params.set('status', status);
    if (serviceId && serviceId !== 'ALL') params.set('service_id', serviceId);
    if (locationId && locationId !== 'ALL') params.set('location_id', locationId);
    if (staffId && staffId !== 'ALL') params.set('staff_id', staffId);

    const data = await api('/api/admin/appointments?' + params.toString());
    state.appointments = data.appointments || [];
    if (data.stats) {
      state.stats = data.stats;
      renderStats();
    }
    renderAppointmentsTable();
  }

  async function loadAllAppointmentsForCalendar() {
    const data = await api('/api/admin/appointments');
    state.allAppointments = data.appointments || [];
    renderCalendar();
  }

  function populateFilterOptions() {
    const srvSel = document.getElementById('fltService');
    const locSel = document.getElementById('fltLocation');
    const stfSel = document.getElementById('fltStaff');
    const curSrv = srvSel.value;
    const curLoc = locSel.value;
    const curStf = stfSel.value;

    srvSel.innerHTML =
      '<option value="ALL">Tất cả 06 dịch vụ</option>' +
      state.services.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
    locSel.innerHTML =
      '<option value="ALL">Tất cả 05 cơ sở</option>' +
      state.locations.map((l) => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('');
    stfSel.innerHTML =
      '<option value="ALL">Tất cả cán bộ</option>' +
      state.staff.map((st) => `<option value="${esc(st.id)}">${esc(st.name)}</option>`).join('');

    if (curSrv) srvSel.value = curSrv;
    if (curLoc) locSel.value = curLoc;
    if (curStf) stfSel.value = curStf;
  }

  function renderStats() {
    const st = state.stats || { total: 0, pending: 0, confirmed: 0, completed: 0, cancelled: 0, rejected: 0 };
    document.getElementById('kpiTotal').textContent = st.total;
    document.getElementById('kpiPending').textContent = st.pending;
    document.getElementById('kpiConfirmed').textContent = st.confirmed;
    document.getElementById('kpiCompleted').textContent = st.completed;
    document.getElementById('kpiCancelled').textContent = st.cancelled;
    const rejCount = st.rejected || 0;
    const cancelOnly = Math.max(0, (st.cancelled || 0) - rejCount);
    document.getElementById('kpiCancelledSub').textContent = `${cancelOnly} hủy • ${rejCount} từ chối`;
  }

  function renderSmtpStatus() {
    const badge = document.getElementById('admSmtpBadge');
    const detail = document.getElementById('cfgSmtpDetail');
    const smtp = state.smtp || { configured: false, missing: [] };

    if (smtp.configured) {
      badge.className = 'adm-smtp-pill adm-smtp-pill--ok';
      badge.innerHTML = `<span class="adm-smtp-dot"></span><span>SMTP sẵn sàng: ${esc(smtp.host)}:${esc(smtp.port)} → ${esc(smtp.casicEmail)}</span>`;
      if (detail) {
        detail.innerHTML = `
          <div class="adm-toast adm-toast--ok is-show" style="margin-bottom:0;">
            <div>
              <strong>Dịch vụ Email SMTP đang hoạt động thực tế.</strong><br>
              Máy chủ: <code>${esc(smtp.host)}:${esc(smtp.port)}</code> • Người gửi: <code>${esc(smtp.mailFrom)}</code> • Hộp thư CASIC: <code>${esc(smtp.casicEmail)}</code>
            </div>
          </div>`;
      }
    } else {
      badge.className = 'adm-smtp-pill adm-smtp-pill--warn';
      badge.innerHTML = `<span class="adm-smtp-dot"></span><span>SMTP chưa cấu hình (${esc((smtp.missing || []).join(', '))}) — Không gửi email giả lập</span>`;
      if (detail) {
        detail.innerHTML = `
          <div class="adm-toast adm-toast--warn is-show" style="margin-bottom:0;">
            <div>
              <strong>SMTP chưa được cấu hình.</strong> Thiếu biến môi trường: <code>${esc((smtp.missing || []).join(', '))}</code>.<br>
              Khi khách đặt lịch hoặc quản trị viên xác nhận/hủy, lịch hẹn vẫn lưu đầy đủ vào SQLite và nhật ký email sẽ ghi rõ trạng thái <code>NOT_CONFIGURED</code>. Hãy tạo tệp <code>.env</code> theo mẫu bên dưới rồi khởi động lại máy chủ.
            </div>
          </div>`;
      }
    }
  }

  /* ---------------- TABLE RENDERING ---------------- */
  function renderAppointmentsTable() {
    const tbody = document.getElementById('admTableBody');
    const countEl = document.getElementById('admListCount');
    countEl.textContent = `${state.appointments.length} lịch hẹn`;

    if (!state.appointments.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="adm-empty">Không có lịch hẹn nào phù hợp với bộ lọc hiện tại.</td></tr>`;
      return;
    }

    tbody.innerHTML = state.appointments
      .map((a) => {
        const stMeta = STATUS_META[a.status] || { label: a.status };
        const isOnline = a.meeting_mode === 'ONLINE';
        const modeTag = isOnline
          ? `<span class="adm-mode-tag adm-mode-tag--online">Trực tuyến</span>`
          : `<span class="adm-mode-tag adm-mode-tag--inperson">Trực tiếp</span>`;
        const attachNote = a.attachment_name ? `<div class="adm-cell-sub">📎 ${esc(a.attachment_name)}</div>` : '';

        return `
          <tr>
            <td>
              <span class="adm-code">${esc(a.appointment_code)}</span>
              <div>${modeTag}</div>
            </td>
            <td>
              <div class="adm-cell-main">${esc(a.customer_name)}</div>
              <div class="adm-cell-sub">${esc(a.organization || 'Cá nhân / Đối tác')}</div>
              <div class="adm-cell-sub">${esc(a.customer_email)} • ${esc(a.customer_phone)}</div>
            </td>
            <td>
              <div class="adm-cell-main">${esc(a.service_name)}</div>
              ${attachNote}
            </td>
            <td>
              <div class="adm-cell-main">${esc(a.location_name)}</div>
              <div class="adm-cell-sub">${esc(a.attendees_count || 1)} người tham dự</div>
            </td>
            <td>
              <div class="adm-cell-main">${formatDateVN(a.appointment_date)}</div>
              <div class="adm-cell-sub">${esc(a.start_time)} – ${esc(a.end_time)}</div>
            </td>
            <td>
              <span class="adm-badge adm-badge--${esc(a.status)}">${esc(stMeta.label)}</span>
              ${a.reminder_sent_at ? `<div class="adm-cell-sub" style="color:#059669;">✓ Đã nhắc 24h</div>` : ''}
            </td>
            <td>
              <div class="adm-cell-main">${esc(a.staff_name || 'Chưa phân công')}</div>
              <div style="margin-top:8px;">
                <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-open-appt="${a.id}">
                  Xem &amp; Xử lý
                </button>
              </div>
            </td>
          </tr>`;
      })
      .join('');
  }

  /* ---------------- CALENDAR VIEWS (DAY / WEEK / MONTH) ---------------- */
  function getMonday(d) {
    const dt = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const day = dt.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    dt.setDate(dt.getDate() + diff);
    return dt;
  }

  function groupAppointmentsByDate() {
    const map = new Map();
    for (const a of state.allAppointments) {
      if (!map.has(a.appointment_date)) map.set(a.appointment_date, []);
      map.get(a.appointment_date).push(a);
    }
    for (const arr of map.values()) {
      arr.sort((x, y) => String(x.start_time).localeCompare(String(y.start_time)));
    }
    return map;
  }

  function renderCalendar() {
    const body = document.getElementById('admCalBody');
    const periodEl = document.getElementById('calPeriodLabel');
    if (!body || !periodEl) return;

    const byDate = groupAppointmentsByDate();
    const todayStr = toYmd(new Date());
    const anchor = state.calAnchor;

    if (state.calView === 'month') {
      const y = anchor.getFullYear();
      const m = anchor.getMonth();
      periodEl.textContent = `Tháng ${m + 1} / ${y}`;

      const firstDay = new Date(y, m, 1);
      const startGrid = getMonday(firstDay);
      const dows = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

      let html = `<div class="adm-month-grid">`;
      html += dows.map((d) => `<div class="adm-month-dow">${d}</div>`).join('');

      for (let i = 0; i < 42; i++) {
        const cellDate = new Date(startGrid.getFullYear(), startGrid.getMonth(), startGrid.getDate() + i);
        const ymd = toYmd(cellDate);
        const isOther = cellDate.getMonth() !== m;
        const isToday = ymd === todayStr;
        const items = byDate.get(ymd) || [];

        const pills = items
          .slice(0, 4)
          .map(
            (a) => `
            <button type="button" class="adm-cal-pill adm-cal-pill--${esc(a.status)}" data-open-appt="${a.id}"
              title="${esc(a.start_time)} - ${esc(a.customer_name)} (${esc(a.service_name)})">
              <strong>${esc(a.start_time)}</strong> ${esc(a.customer_name)}
            </button>`
          )
          .join('');
        const more = items.length > 4 ? `<div class="adm-cell-sub">+${items.length - 4} lịch khác</div>` : '';

        html += `
          <div class="adm-month-cell ${isOther ? 'is-other' : ''} ${isToday ? 'is-today' : ''}">
            <div class="adm-month-cell__top">
              <span class="adm-month-cell__num">${cellDate.getDate()}</span>
              ${items.length ? `<span style="font-size:11px;color:#0b63ce;">${items.length} lịch</span>` : ''}
            </div>
            ${pills}${more}
          </div>`;
      }
      html += `</div>`;
      body.innerHTML = html;
      return;
    }

    if (state.calView === 'week') {
      const mon = getMonday(anchor);
      const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
      periodEl.textContent = `Tuần ${formatDateVN(toYmd(mon))} – ${formatDateVN(toYmd(sun))}`;
      const dows = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

      let html = `<div class="adm-week-grid">`;
      for (let i = 0; i < 7; i++) {
        const dt = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
        const ymd = toYmd(dt);
        const items = byDate.get(ymd) || [];
        const cards = items.length
          ? items
              .map(
                (a) => `
                <button type="button" class="adm-cal-card adm-cal-card--${esc(a.status)}" data-open-appt="${a.id}">
                  <div class="adm-cal-card__time">${esc(a.start_time)} – ${esc(a.end_time)}</div>
                  <div class="adm-cal-card__name">${esc(a.customer_name)}</div>
                  <div class="adm-cal-card__meta">${esc(a.service_name)}</div>
                  <div class="adm-cal-card__meta">${esc(a.location_name)} • ${esc((STATUS_META[a.status] || {}).short || a.status)}</div>
                </button>`
              )
              .join('')
          : `<div style="font-size:12px;color:#94a3b8;text-align:center;padding:18px 4px;">Trống lịch</div>`;

        html += `
          <div class="adm-week-col ${ymd === todayStr ? 'is-today' : ''}">
            <div class="adm-week-col__head">
              <div class="adm-week-col__dow">${dows[i]}</div>
              <div class="adm-week-col__date">${dt.getDate()}/${dt.getMonth() + 1}</div>
            </div>
            <div class="adm-week-col__body">${cards}</div>
          </div>`;
      }
      html += `</div>`;
      body.innerHTML = html;
      return;
    }

    // Day view
    const ymd = toYmd(anchor);
    const vnWeekdays = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
    periodEl.textContent = `${vnWeekdays[anchor.getDay()]}, ${formatDateVN(ymd)}`;
    const items = byDate.get(ymd) || [];
    if (!items.length) {
      body.innerHTML = `<div class="adm-empty">Không có lịch hẹn nào trong ngày ${formatDateVN(ymd)}.</div>`;
      return;
    }
    body.innerHTML = `
      <div class="adm-day-list">
        ${items
          .map((a) => {
            const stMeta = STATUS_META[a.status] || { label: a.status };
            return `
              <div class="adm-day-row">
                <div class="adm-day-row__time">${esc(a.start_time)} – ${esc(a.end_time)}</div>
                <button type="button" class="adm-cal-card adm-cal-card--${esc(a.status)}" data-open-appt="${a.id}" style="padding:12px 14px;">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                    <span class="adm-code">${esc(a.appointment_code)}</span>
                    <span class="adm-badge adm-badge--${esc(a.status)}">${esc(stMeta.label)}</span>
                  </div>
                  <div class="adm-cal-card__name" style="margin-top:6px;">${esc(a.customer_name)} ${a.organization ? `(${esc(a.organization)})` : ''}</div>
                  <div class="adm-cal-card__meta">${esc(a.service_name)} • ${esc(a.location_name)} • ${a.meeting_mode === 'ONLINE' ? 'Trực tuyến' : 'Trực tiếp'}</div>
                  <div class="adm-cal-card__meta">Phụ trách: <strong>${esc(a.staff_name)}</strong></div>
                </button>
              </div>`;
          })
          .join('')}
      </div>`;
  }

  /* ---------------- SETTINGS FORM ---------------- */
  function renderSettingsForm() {
    const cfg = state.settings;
    if (!cfg) return;
    document.getElementById('cfgMorningStart').value = cfg.morningStart || '07:30';
    document.getElementById('cfgMorningEnd').value = cfg.morningEnd || '11:00';
    document.getElementById('cfgAfternoonStart').value = cfg.afternoonStart || '13:30';
    document.getElementById('cfgAfternoonEnd').value = cfg.afternoonEnd || '17:00';
    document.getElementById('cfgSlotDuration').value = String(cfg.slotDurationMinutes || 30);

    const closed = new Set((cfg.closedWeekdays || []).map(Number));
    document.querySelectorAll('#cfgClosedWeekdays input[type="checkbox"]').forEach((cb) => {
      cb.checked = closed.has(Number(cb.value));
    });

    state.holidaysDraft = Array.isArray(cfg.holidays) ? cfg.holidays.slice() : [];
    renderHolidayChips();
  }

  function renderHolidayChips() {
    const wrap = document.getElementById('cfgHolidayList');
    if (!state.holidaysDraft.length) {
      wrap.innerHTML = `<span style="font-size:12.5px;color:#64748b;">Chưa có ngày lễ nào được cấu hình.</span>`;
      return;
    }
    wrap.innerHTML = state.holidaysDraft
      .map(
        (d) => `
        <span class="adm-holiday-chip">
          <span>${formatDateVN(d)}</span>
          <button type="button" data-del-holiday="${esc(d)}" aria-label="Xóa ngày ${esc(d)}">×</button>
        </span>`
      )
      .join('');
  }

  /* ---------------- DETAIL & ACTION MODAL ---------------- */
  async function openAppointmentModal(id, feedbackHtml, feedbackType) {
    try {
      const data = await api(`/api/admin/appointments/${id}`);
      const a = data.appointment;
      state.activeModalAppt = a;
      state.activeActionPane = a.status === 'CONFIRMED' ? 'complete' : 'confirm';
      renderModalContent(a, feedbackHtml, feedbackType);
      document.getElementById('admModalBackdrop').classList.add('is-open');
    } catch (err) {
      showToast('err', esc(err.message));
    }
  }

  function closeModal() {
    document.getElementById('admModalBackdrop').classList.remove('is-open');
    state.activeModalAppt = null;
  }

  function renderModalContent(a, feedbackHtml, feedbackType) {
    const stMeta = STATUS_META[a.status] || { label: a.status };
    document.getElementById('admModalTitle').innerHTML = `
      <span>Hồ sơ lịch hẹn ${esc(a.appointment_code)}</span>
      <span class="adm-badge adm-badge--${esc(a.status)}">${esc(stMeta.label)}</span>`;

    const staffOpts = state.staff
      .map(
        (s) =>
          `<option value="${esc(s.id)}" ${s.id === a.assigned_staff_id ? 'selected' : ''}>${esc(s.name)} — ${esc(s.department)}</option>`
      )
      .join('');

    const attachHtml = a.attachment_name
      ? `<a class="adm-btn adm-btn--outline adm-btn--sm" href="${API_ORIGIN}/api/admin/appointments/${a.id}/attachment?key=${encodeURIComponent(state.adminKey)}" target="_blank" rel="noopener">
           📎 Tải tệp: ${esc(a.attachment_name)} (${Math.max(1, Math.round((a.attachment_size || 0) / 1024))} KB)
         </a>`
      : '<span style="color:#64748b;">Không có tài liệu đính kèm</span>';

    const notifHtml =
      Array.isArray(a.notifications) && a.notifications.length
        ? a.notifications
            .map(
              (n) => `
              <div class="adm-email-log__item">
                <div class="adm-email-log__top">
                  <strong>${esc(MAIL_TYPE_LABELS[n.notification_type] || n.notification_type)}</strong>
                  <span class="adm-mail-st adm-mail-st--${esc(n.status)}">${esc(n.status)}</span>
                </div>
                <div style="color:#475569;">Người nhận: <strong>${esc(n.recipient_email)}</strong> • ${formatDateTimeVN(n.sent_at || n.created_at)}</div>
                <div style="color:#334155;margin-top:2px;">Tiêu đề: ${esc(n.subject)}</div>
                ${n.error_message ? `<div style="color:#b45309;margin-top:3px;">Chi tiết: ${esc(n.error_message)}</div>` : ''}
              </div>`
            )
            .join('')
        : '<div style="font-size:13px;color:#64748b;">Chưa có nhật ký email nào.</div>';

    const fbClass = feedbackHtml ? `adm-modal-feedback is-show adm-toast--${feedbackType || 'info'}` : 'adm-modal-feedback';

    document.getElementById('admModalBody').innerHTML = `
      <!-- LEFT COLUMN: DOSSIER + EMAIL LOG -->
      <div>
        <div class="adm-section-box">
          <h4>Thông tin lịch làm việc</h4>
          <div class="adm-kv-list">
            <div class="adm-kv-k">Mã lịch hẹn</div>
            <div class="adm-kv-v"><strong>${esc(a.appointment_code)}</strong></div>
            <div class="adm-kv-k">Dịch vụ</div>
            <div class="adm-kv-v"><strong>${esc(a.service_name)}</strong></div>
            <div class="adm-kv-k">Cơ sở CASIC</div>
            <div class="adm-kv-v">${esc(a.location_name)}<div class="adm-cell-sub">${esc(a.location_address)}</div></div>
            <div class="adm-kv-k">Hình thức</div>
            <div class="adm-kv-v">${a.meeting_mode === 'ONLINE' ? '<strong>Làm việc trực tuyến (Online)</strong>' : '<strong>Làm việc trực tiếp tại cơ sở</strong>'}</div>
            <div class="adm-kv-k">Thời gian hẹn</div>
            <div class="adm-kv-v"><strong>${formatDateVN(a.appointment_date)} • ${esc(a.start_time)} – ${esc(a.end_time)}</strong></div>
            ${
              a.proposed_date
                ? `<div class="adm-kv-k">Đề xuất đổi</div><div class="adm-kv-v" style="color:#6d28d9;font-weight:700;">${formatDateVN(a.proposed_date)} • ${esc(a.proposed_start_time)}${a.proposed_end_time ? ' – ' + esc(a.proposed_end_time) : ''}</div>`
                : ''
            }
            ${
              a.decision_reason
                ? `<div class="adm-kv-k">Lý do cập nhật</div><div class="adm-kv-v">${esc(a.decision_reason)}</div>`
                : ''
            }
            <div class="adm-kv-k">Tạo lúc</div>
            <div class="adm-kv-v">${formatDateTimeVN(a.created_at)}</div>
          </div>
        </div>

        <div class="adm-section-box">
          <h4>Thông tin khách hàng &amp; nội dung</h4>
          <div class="adm-kv-list">
            <div class="adm-kv-k">Họ và tên</div>
            <div class="adm-kv-v"><strong>${esc(a.customer_name)}</strong></div>
            <div class="adm-kv-k">Email</div>
            <div class="adm-kv-v">${esc(a.customer_email)}</div>
            <div class="adm-kv-k">Điện thoại</div>
            <div class="adm-kv-v">${esc(a.customer_phone)}</div>
            <div class="adm-kv-k">Đơn vị / Chức vụ</div>
            <div class="adm-kv-v">${esc(a.organization || '—')}${a.job_title ? ' • ' + esc(a.job_title) : ''}</div>
            <div class="adm-kv-k">Số người tham dự</div>
            <div class="adm-kv-v">${esc(a.attendees_count || 1)} người</div>
            <div class="adm-kv-k">Nội dung trao đổi</div>
            <div class="adm-kv-v" style="white-space:pre-line;">${esc(a.topic_content)}</div>
            <div class="adm-kv-k">Tài liệu đính kèm</div>
            <div class="adm-kv-v">${attachHtml}</div>
          </div>
        </div>

        <div class="adm-section-box" style="margin-bottom:0;">
          <h4>Nhật ký gửi Email tự động (${(a.notifications || []).length})</h4>
          <div class="adm-email-log">${notifHtml}</div>
        </div>
      </div>

      <!-- RIGHT COLUMN: ASSIGNMENT, NOTES & ACTIONS -->
      <div>
        <div class="${fbClass}" id="admModalFeedback">${feedbackHtml || ''}</div>

        <div class="adm-section-box">
          <h4>Phân công cán bộ &amp; ghi chú nội bộ</h4>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="adm-field">
              <label for="mStaffSelect">Cán bộ phụ trách</label>
              <select class="adm-select" id="mStaffSelect">${staffOpts}</select>
            </div>
            <div class="adm-field">
              <label for="mMeetingLink">Liên kết họp trực tuyến ${a.meeting_mode === 'ONLINE' ? '(Khuyên nhập khi xác nhận Online)' : '(Nếu có)'}</label>
              <input class="adm-input" type="url" id="mMeetingLink" value="${esc(a.meeting_link || '')}"
                placeholder="https://meet.google.com/... hoặc link MS Teams / Zoom">
            </div>
            <div class="adm-field">
              <label for="mMeetingInstructions">Hướng dẫn tham dự gửi cho khách hàng</label>
              <textarea class="adm-textarea" id="mMeetingInstructions" placeholder="Ví dụ: Vui lòng mang theo hồ sơ dự án / tham gia phòng họp trước 10 phút...">${esc(a.meeting_instructions || '')}</textarea>
            </div>
            <div class="adm-field">
              <label for="mInternalNotes">Ghi chú nội bộ CASIC (khách hàng không thấy)</label>
              <textarea class="adm-textarea" id="mInternalNotes" placeholder="Ghi chú phối hợp phòng ban, chuẩn bị phòng họp...">${esc(a.internal_notes || '')}</textarea>
            </div>
            <div>
              <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" id="mSaveMetaBtn">
                Lưu phân công &amp; ghi chú
              </button>
            </div>
          </div>
        </div>

        <div class="adm-section-box" style="margin-bottom:0;">
          <h4>Xử lý trạng thái lịch hẹn</h4>
          <div class="adm-action-tabs" role="tablist">
            <button type="button" class="adm-action-tab ${state.activeActionPane === 'confirm' ? 'is-active' : ''}" data-act-pane="confirm">Xác nhận</button>
            <button type="button" class="adm-action-tab ${state.activeActionPane === 'reschedule' ? 'is-active' : ''}" data-act-pane="reschedule">Đề xuất đổi lịch</button>
            <button type="button" class="adm-action-tab ${state.activeActionPane === 'reject' ? 'is-active' : ''}" data-act-pane="reject">Từ chối</button>
            <button type="button" class="adm-action-tab ${state.activeActionPane === 'complete' ? 'is-active' : ''}" data-act-pane="complete">Hoàn thành / Hủy</button>
          </div>

          <!-- CONFIRM PANE -->
          <div class="adm-action-pane ${state.activeActionPane === 'confirm' ? 'is-active' : ''}" data-pane="confirm">
            <p style="margin:0;font-size:13px;color:#475569;line-height:1.55;">
              Hệ thống sẽ kiểm tra lại xung đột khung giờ trong SQLite, cập nhật trạng thái <strong>ĐÃ XÁC NHẬN</strong> và tự động gửi <strong>Email 3</strong> kèm thông tin cán bộ phụ trách${a.meeting_mode === 'ONLINE' ? ' + link họp trực tuyến' : ''}.
            </p>
            <button type="button" class="adm-btn adm-btn--ok" id="mConfirmBtn" ${['CANCELLED', 'COMPLETED'].includes(a.status) ? 'disabled' : ''}>
              ✓ Xác nhận lịch hẹn &amp; Gửi Email 3
            </button>
          </div>

          <!-- RESCHEDULE PANE -->
          <div class="adm-action-pane ${state.activeActionPane === 'reschedule' ? 'is-active' : ''}" data-pane="reschedule">
            <div class="adm-form-row">
              <div class="adm-field">
                <label for="mPropDate">Ngày đề xuất mới</label>
                <input class="adm-input" type="date" id="mPropDate" value="${esc(a.proposed_date || a.appointment_date)}">
              </div>
              <div class="adm-field">
                <label for="mPropStart">Giờ bắt đầu</label>
                <input class="adm-input" type="time" id="mPropStart" value="${esc(a.proposed_start_time || '09:00')}">
              </div>
            </div>
            <div class="adm-field">
              <label for="mPropEnd">Giờ kết thúc</label>
              <input class="adm-input" type="time" id="mPropEnd" value="${esc(a.proposed_end_time || '09:30')}">
            </div>
            <div class="adm-field">
              <label for="mReschedReason">Lý do đề xuất đổi lịch *</label>
              <textarea class="adm-textarea" id="mReschedReason" placeholder="Ví dụ: Cán bộ chuyên môn có lịch họp đột xuất với Sở KH&CN...">${esc(a.decision_reason || '')}</textarea>
            </div>
            <button type="button" class="adm-btn adm-btn--warn" id="mRescheduleBtn">
              Gửi đề xuất đổi lịch (Email 4)
            </button>
          </div>

          <!-- REJECT PANE -->
          <div class="adm-action-pane ${state.activeActionPane === 'reject' ? 'is-active' : ''}" data-pane="reject">
            <div class="adm-field">
              <label for="mRejectReason">Lý do từ chối *</label>
              <textarea class="adm-textarea" id="mRejectReason" placeholder="Nêu rõ lý do để khách hàng nắm thông tin và đặt lại lịch phù hợp..."></textarea>
            </div>
            <button type="button" class="adm-btn adm-btn--danger" id="mRejectBtn">
              Từ chối lịch hẹn &amp; Gửi Email 4
            </button>
          </div>

          <!-- COMPLETE / CANCEL PANE -->
          <div class="adm-action-pane ${state.activeActionPane === 'complete' ? 'is-active' : ''}" data-pane="complete">
            <button type="button" class="adm-btn adm-btn--primary" id="mCompleteBtn" ${a.status === 'COMPLETED' ? 'disabled' : ''}>
              Đánh dấu ĐÃ HOÀN THÀNH buổi làm việc
            </button>
            <hr style="border:none;border-top:1px solid #e2e8f0;margin:4px 0;">
            <div class="adm-field">
              <label for="mCancelReason">Lý do hủy lịch (nếu cần hủy)</label>
              <textarea class="adm-textarea" id="mCancelReason" placeholder="Nhập lý do hủy lịch hẹn..."></textarea>
            </div>
            <button type="button" class="adm-btn adm-btn--danger" id="mCancelBtn" ${a.status === 'CANCELLED' ? 'disabled' : ''}>
              Hủy lịch hẹn &amp; Gửi Email 4
            </button>
          </div>
        </div>
      </div>`;

    bindModalEvents(a.id);
  }

  function collectModalMeta() {
    return {
      assigned_staff_id: document.getElementById('mStaffSelect').value,
      meeting_link: document.getElementById('mMeetingLink').value.trim(),
      meeting_instructions: document.getElementById('mMeetingInstructions').value.trim(),
      internal_notes: document.getElementById('mInternalNotes').value.trim()
    };
  }

  function bindModalEvents(apptId) {
    document.querySelectorAll('#admModalBody [data-act-pane]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-act-pane');
        state.activeActionPane = key;
        document.querySelectorAll('#admModalBody [data-act-pane]').forEach((b) => b.classList.toggle('is-active', b === btn));
        document.querySelectorAll('#admModalBody [data-pane]').forEach((p) => p.classList.toggle('is-active', p.getAttribute('data-pane') === key));
      });
    });

    const runAction = async (btn, fn) => {
      const orig = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Đang xử lý...';
      try {
        await fn();
      } catch (err) {
        const fb = document.getElementById('admModalFeedback');
        if (fb) {
          fb.className = 'adm-modal-feedback is-show adm-toast--err';
          fb.textContent = err.message;
        }
        btn.disabled = false;
        btn.textContent = orig;
      }
    };

    const saveMetaBtn = document.getElementById('mSaveMetaBtn');
    if (saveMetaBtn) {
      saveMetaBtn.addEventListener('click', () =>
        runAction(saveMetaBtn, async () => {
          await api(`/api/admin/appointments/${apptId}`, {
            method: 'PATCH',
            body: JSON.stringify(collectModalMeta())
          });
          await Promise.all([loadFilteredAppointments(), loadAllAppointmentsForCalendar()]);
          await openAppointmentModal(apptId, 'Đã lưu phân công cán bộ và ghi chú nội bộ thành công.', 'ok');
        })
      );
    }

    const confirmBtn = document.getElementById('mConfirmBtn');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () =>
        runAction(confirmBtn, async () => {
          const res = await api(`/api/admin/appointments/${apptId}/confirm`, {
            method: 'POST',
            body: JSON.stringify(collectModalMeta())
          });
          await Promise.all([loadFilteredAppointments(), loadAllAppointmentsForCalendar()]);
          const msg = `Đã xác nhận lịch hẹn thành công! ${renderEmailSummaryNote(res.emailDelivery)}`;
          const tp = res.emailDelivery && res.emailDelivery.status === 'SENT' ? 'ok' : 'warn';
          await openAppointmentModal(apptId, msg, tp);
          showToast(tp, msg);
        })
      );
    }

    const reschedBtn = document.getElementById('mRescheduleBtn');
    if (reschedBtn) {
      reschedBtn.addEventListener('click', () =>
        runAction(reschedBtn, async () => {
          const reason = document.getElementById('mReschedReason').value.trim();
          const proposed_date = document.getElementById('mPropDate').value;
          const proposed_start_time = document.getElementById('mPropStart').value;
          const proposed_end_time = document.getElementById('mPropEnd').value;
          if (!reason) throw new Error('Vui lòng nhập lý do đề xuất đổi lịch.');
          const res = await api(`/api/admin/appointments/${apptId}/reschedule`, {
            method: 'POST',
            body: JSON.stringify(Object.assign(collectModalMeta(), { reason, proposed_date, proposed_start_time, proposed_end_time }))
          });
          await Promise.all([loadFilteredAppointments(), loadAllAppointmentsForCalendar()]);
          const msg = `Đã gửi đề xuất đổi lịch. ${renderEmailSummaryNote(res.emailDelivery)}`;
          const tp = res.emailDelivery && res.emailDelivery.status === 'SENT' ? 'ok' : 'warn';
          await openAppointmentModal(apptId, msg, tp);
          showToast(tp, msg);
        })
      );
    }

    const rejectBtn = document.getElementById('mRejectBtn');
    if (rejectBtn) {
      rejectBtn.addEventListener('click', () =>
        runAction(rejectBtn, async () => {
          const reason = document.getElementById('mRejectReason').value.trim();
          if (!reason) throw new Error('Vui lòng nhập lý do từ chối lịch hẹn.');
          const res = await api(`/api/admin/appointments/${apptId}/reject`, {
            method: 'POST',
            body: JSON.stringify(Object.assign(collectModalMeta(), { reason }))
          });
          await Promise.all([loadFilteredAppointments(), loadAllAppointmentsForCalendar()]);
          const msg = `Đã từ chối lịch hẹn. ${renderEmailSummaryNote(res.emailDelivery)}`;
          const tp = res.emailDelivery && res.emailDelivery.status === 'SENT' ? 'ok' : 'warn';
          await openAppointmentModal(apptId, msg, tp);
          showToast(tp, msg);
        })
      );
    }

    const completeBtn = document.getElementById('mCompleteBtn');
    if (completeBtn) {
      completeBtn.addEventListener('click', () =>
        runAction(completeBtn, async () => {
          await api(`/api/admin/appointments/${apptId}/complete`, {
            method: 'POST',
            body: JSON.stringify(collectModalMeta())
          });
          await Promise.all([loadFilteredAppointments(), loadAllAppointmentsForCalendar()]);
          await openAppointmentModal(apptId, 'Đã cập nhật trạng thái ĐÃ HOÀN THÀNH.', 'ok');
          showToast('ok', 'Đã đánh dấu hoàn thành buổi làm việc.');
        })
      );
    }

    const cancelBtn = document.getElementById('mCancelBtn');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () =>
        runAction(cancelBtn, async () => {
          const reason = document.getElementById('mCancelReason').value.trim() || 'Hủy lịch bởi quản trị viên CASIC.';
          const res = await api(`/api/admin/appointments/${apptId}/cancel`, {
            method: 'POST',
            body: JSON.stringify(Object.assign(collectModalMeta(), { reason }))
          });
          await Promise.all([loadFilteredAppointments(), loadAllAppointmentsForCalendar()]);
          const msg = `Đã hủy lịch hẹn. ${renderEmailSummaryNote(res.emailDelivery)}`;
          const tp = res.emailDelivery && res.emailDelivery.status === 'SENT' ? 'ok' : 'warn';
          await openAppointmentModal(apptId, msg, tp);
          showToast(tp, msg);
        })
      );
    }
  }

  /* ---------------- REMINDER TRIGGER ---------------- */
  async function triggerReminders(btn) {
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = 'Đang chạy nhắc lịch 24h...';
    try {
      const res = await api('/api/admin/reminders/run', { method: 'POST', body: '{}' });
      const due = Number(res.dueCount || 0);
      const sent = Number(res.sentCount || 0);
      const results = Array.isArray(res.results) ? res.results : [];
      const notConfigured = results.filter((r) => r.status === 'NOT_CONFIGURED').length;
      const failed = results.filter((r) => r.status === 'FAILED').length;
      if (due === 0) {
        showToast('info', '<strong>Nhắc lịch 24h:</strong> Hiện không có lịch hẹn ĐÃ XÁC NHẬN nào sắp diễn ra trong vòng 24 giờ tới chưa được nhắc.');
      } else if (sent > 0) {
        showToast('ok', `<strong>Nhắc lịch 24h thành công:</strong> Đã gửi ${sent}/${due} email nhắc lịch hẹn.`);
      } else if (notConfigured > 0) {
        showToast('warn', `<strong>Nhắc lịch 24h:</strong> Có ${due} lịch đến hạn nhưng SMTP chưa cấu hình (<code>NOT_CONFIGURED</code>). Hệ thống không đánh dấu đã gửi để gửi lại khi cấu hình SMTP hoàn tất.`);
      } else {
        showToast('err', `<strong>Nhắc lịch 24h:</strong> ${failed}/${due} email gặp lỗi gửi SMTP.`);
      }
      await Promise.all([loadFilteredAppointments(), loadAllAppointmentsForCalendar()]);
    } catch (err) {
      showToast('err', esc(err.message));
    } finally {
      btn.disabled = false;
      btn.innerHTML = orig;
    }
  }

  /* ---------------- EVENT WIRING ---------------- */
  function init() {
    // Login form
    document.getElementById('admLoginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const key = document.getElementById('admAccessKey').value.trim();
      const errBox = document.getElementById('admLoginError');
      const submitBtn = document.getElementById('admLoginSubmit');
      errBox.style.display = 'none';
      submitBtn.disabled = true;
      submitBtn.textContent = 'Đang xác thực...';
      try {
        await api('/api/admin/auth', { method: 'POST', body: JSON.stringify({ accessKey: key }) });
        state.adminKey = key;
        sessionStorage.setItem('casic_admin_key', key);
        await loadDashboardAndList();
        setLoggedIn(true);
      } catch (err) {
        errBox.style.display = 'block';
        errBox.textContent = err.message || 'Đăng nhập không thành công.';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Đăng nhập hệ thống quản trị';
      }
    });

    document.getElementById('admLogoutBtn').addEventListener('click', () => {
      sessionStorage.removeItem('casic_admin_key');
      state.adminKey = '';
      document.getElementById('admAccessKey').value = '';
      setLoggedIn(false);
    });

    // Main tabs
    document.querySelectorAll('[data-adm-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-adm-tab');
        state.activeTab = tab;
        document.querySelectorAll('[data-adm-tab]').forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', String(on));
        });
        document.getElementById('admPanelList').classList.toggle('is-active', tab === 'list');
        document.getElementById('admPanelCalendar').classList.toggle('is-active', tab === 'calendar');
        document.getElementById('admPanelSettings').classList.toggle('is-active', tab === 'settings');
        if (tab === 'calendar') renderCalendar();
      });
    });

    // KPI click -> filter
    document.querySelectorAll('[data-kpi-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = btn.getAttribute('data-kpi-filter');
        document.getElementById('fltStatus').value = st;
        document.querySelector('[data-adm-tab="list"]').click();
        loadFilteredAppointments();
      });
    });

    // Filter controls
    let searchTimer = null;
    document.getElementById('fltSearch').addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(loadFilteredAppointments, 220);
    });
    ['fltStatus', 'fltService', 'fltLocation', 'fltStaff'].forEach((id) => {
      document.getElementById(id).addEventListener('change', loadFilteredAppointments);
    });
    document.getElementById('fltResetBtn').addEventListener('click', () => {
      document.getElementById('fltSearch').value = '';
      document.getElementById('fltStatus').value = 'ALL';
      document.getElementById('fltService').value = 'ALL';
      document.getElementById('fltLocation').value = 'ALL';
      document.getElementById('fltStaff').value = 'ALL';
      loadFilteredAppointments();
    });

    // Global open-appointment click delegation (Table + Calendar)
    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-open-appt]');
      if (trigger) {
        const id = trigger.getAttribute('data-open-appt');
        if (id) openAppointmentModal(id);
      }
      const delHol = e.target.closest('[data-del-holiday]');
      if (delHol) {
        const d = delHol.getAttribute('data-del-holiday');
        state.holidaysDraft = state.holidaysDraft.filter((x) => x !== d);
        renderHolidayChips();
      }
    });

    // Modal close
    document.getElementById('admModalClose').addEventListener('click', closeModal);
    document.getElementById('admModalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'admModalBackdrop') closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });

    // Calendar navigation & view switch
    document.querySelectorAll('[data-cal-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.calView = btn.getAttribute('data-cal-view');
        document.querySelectorAll('[data-cal-view]').forEach((b) => b.classList.toggle('is-active', b === btn));
        renderCalendar();
      });
    });

    document.getElementById('calTodayBtn').addEventListener('click', () => {
      state.calAnchor = new Date();
      renderCalendar();
    });
    document.getElementById('calPrevBtn').addEventListener('click', () => {
      const a = new Date(state.calAnchor);
      if (state.calView === 'month') a.setMonth(a.getMonth() - 1);
      else if (state.calView === 'week') a.setDate(a.getDate() - 7);
      else a.setDate(a.getDate() - 1);
      state.calAnchor = a;
      renderCalendar();
    });
    document.getElementById('calNextBtn').addEventListener('click', () => {
      const a = new Date(state.calAnchor);
      if (state.calView === 'month') a.setMonth(a.getMonth() + 1);
      else if (state.calView === 'week') a.setDate(a.getDate() + 7);
      else a.setDate(a.getDate() + 1);
      state.calAnchor = a;
      renderCalendar();
    });

    // Settings form
    document.getElementById('cfgAddHolidayBtn').addEventListener('click', () => {
      const inp = document.getElementById('cfgHolidayInput');
      const val = (inp.value || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return;
      if (!state.holidaysDraft.includes(val)) {
        state.holidaysDraft.push(val);
        state.holidaysDraft.sort();
        renderHolidayChips();
      }
      inp.value = '';
    });

    document.getElementById('admSettingsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('cfgSaveBtn');
      btn.disabled = true;
      btn.textContent = 'Đang lưu...';
      try {
        const closedWeekdays = Array.from(document.querySelectorAll('#cfgClosedWeekdays input:checked')).map((cb) =>
          Number(cb.value)
        );
        const payload = {
          morningStart: document.getElementById('cfgMorningStart').value,
          morningEnd: document.getElementById('cfgMorningEnd').value,
          afternoonStart: document.getElementById('cfgAfternoonStart').value,
          afternoonEnd: document.getElementById('cfgAfternoonEnd').value,
          slotDurationMinutes: Number(document.getElementById('cfgSlotDuration').value),
          closedWeekdays,
          holidays: state.holidaysDraft
        };
        const res = await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) });
        state.settings = res.settings;
        renderSettingsForm();
        showToast('ok', '<strong>Đã lưu cấu hình lịch làm việc CASIC</strong> (khung giờ, ngày nghỉ tuần và ngày lễ đã có hiệu lực ngay trên trang đặt lịch).');
      } catch (err) {
        showToast('err', esc(err.message));
      } finally {
        btn.disabled = false;
        btn.textContent = 'Lưu cấu hình lịch làm việc';
      }
    });

    // Refresh & Reminder buttons
    document.getElementById('admRefreshBtn').addEventListener('click', async () => {
      try {
        await loadDashboardAndList();
        showToast('ok', 'Đã cập nhật dữ liệu mới nhất từ cơ sở dữ liệu.');
      } catch (err) {
        showToast('err', esc(err.message));
      }
    });
    document.getElementById('admRunReminderBtn').addEventListener('click', (e) => triggerReminders(e.currentTarget));
    document.getElementById('cfgRunReminderBtn').addEventListener('click', (e) => triggerReminders(e.currentTarget));

    // Role-Based Access Guard: strictly block regular 'user' role accounts from accessing admin tools
    function enforceUserRoleGuard() {
      const authApi = window.CASIC_AUTH_SESSION;
      const sess = authApi && typeof authApi.getSession === 'function' ? authApi.getSession() : null;
      if (sess && sess.role !== 'admin') {
        const authSec = document.getElementById('admAuthSection');
        const wsSec = document.getElementById('admWorkspace');
        const outBtn = document.getElementById('admLogoutBtn');
        if (authSec) authSec.style.display = 'none';
        if (wsSec) wsSec.style.display = 'none';
        if (outBtn) outBtn.style.display = 'none';

        let deniedSec = document.getElementById('admAccessDeniedSection');
        if (!deniedSec) {
          deniedSec = document.createElement('section');
          deniedSec.id = 'admAccessDeniedSection';
          deniedSec.className = 'adm-auth-wrap';
          deniedSec.setAttribute('role', 'alert');
          deniedSec.innerHTML =
            '<div class="container">' +
              '<div class="adm-auth-card" style="text-align:center;">' +
                '<div class="adm-auth-card__icon" style="margin:0 auto 14px;background:#FEF2F2;color:#DC2626;" aria-hidden="true">' +
                  '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
                    '<circle cx="12" cy="12" r="10"/>' +
                    '<line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>' +
                  '</svg>' +
                '</div>' +
                '<h2>Không có quyền truy cập khu vực quản trị</h2>' +
                '<p>Tài khoản <strong>' + esc(sess.fullName) + '</strong> (vai trò <code>user</code>) chỉ được phép sử dụng các chức năng dành cho khách hàng và không thể truy cập cổng quản trị CASIC.</p>' +
                '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:18px;">' +
                  '<a class="adm-btn adm-btn--primary" href="lich-cua-toi.html">Xem lịch đặt của tôi</a>' +
                  '<a class="adm-btn adm-btn--outline" href="index.html">Quay về trang chủ</a>' +
                '</div>' +
              '</div>' +
            '</div>';
          const mainEl = document.getElementById('main-content');
          if (mainEl) mainEl.appendChild(deniedSec);
        }
        return true;
      }
      return false;
    }

    if (enforceUserRoleGuard()) {
      return;
    }

    attemptBootstrap();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
