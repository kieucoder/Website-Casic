/* ==========================================================================
   CASIC.VN — Floating Event Registration Popup Controller (js/event-register-modal.js)
   - Mounts warm-cream + CASIC Navy + CASIC Gold split modal dynamically on any page
   - Triggered globally via [data-event-register] or window.CASIC_OPEN_EVENT_REGISTER(info)
   - Persists to SQLite backend (/api/events/register) + honest SMTP status,
     with graceful localStorage receipt fallback if previewed statically without Node server
   ========================================================================== */

(function () {
  'use strict';

  if (window.__CASIC_EVENT_MODAL_INIT__) return;
  window.__CASIC_EVENT_MODAL_INIT__ = true;

  const API_ORIGIN =
    window.location.port === '3000'
      ? ''
      : window.location.protocol === 'file:' || window.location.port === '5500' || window.location.port === '5501'
        ? 'http://127.0.0.1:3000'
        : '';

  const PARTICIPANT_TYPES = [
    'Doanh nghiệp / Tập đoàn',
    'Startup / Nhóm dự án khởi nghiệp',
    'Trường Đại học / Viện nghiên cứu',
    'Cơ quan quản lý nhà nước',
    'Chuyên gia / Nhà khoa học / Cố vấn',
    'Nhà đầu tư / Quỹ đầu tư',
    'Học sinh / Sinh viên',
    'Cơ quan báo chí / Truyền thông',
    'Cá nhân quan tâm / Khác'
  ];

  let overlayEl = null;
  let lastTriggerEl = null;
  let currentEvent = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function ensureModalMounted() {
    if (overlayEl) return overlayEl;

    const wrap = document.createElement('div');
    wrap.className = 'evt-modal-overlay';
    wrap.id = 'casicEventRegisterModal';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'evtModalHeading');
    wrap.setAttribute('aria-hidden', 'true');

    const optsHtml =
      '<option value="">-- Chọn đối tượng tham gia --</option>' +
      PARTICIPANT_TYPES.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('');

    wrap.innerHTML = `
      <div class="evt-modal-dialog" tabindex="-1">
        <button type="button" class="evt-modal-close" id="evtModalClose" aria-label="Đóng biểu mẫu đăng ký">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <div class="evt-modal-header">
          <span class="evt-modal-eyebrow">ĐĂNG KÝ THAM GIA</span>
          <h2 class="evt-modal-title" id="evtModalHeading">Giữ chỗ tham dự sự kiện</h2>
          <p class="evt-modal-subtitle">
            Điền thông tin bên dưới để ban tổ chức xác nhận và gửi thông tin chi tiết cho bạn.
          </p>
        </div>

        <div class="evt-modal-grid">
          <!-- Left: Dark Navy Event Summary Card -->
          <aside class="evt-info-card" aria-label="Thông tin sự kiện">
            <span class="evt-info-badge" id="evtInfoBadge">Sự kiện &amp; hoạt động</span>
            <h3 class="evt-info-title" id="evtInfoTitle">Sự kiện CASIC TP. Cần Thơ</h3>

            <div class="evt-info-meta">
              <div class="evt-info-row">
                <span class="evt-info-label">THỜI GIAN</span>
                <span class="evt-info-val" id="evtInfoTime">Theo lịch công bố</span>
              </div>
              <div class="evt-info-row">
                <span class="evt-info-label">ĐỊA ĐIỂM</span>
                <span class="evt-info-val" id="evtInfoLocation">TP. Cần Thơ</span>
              </div>
              <div class="evt-info-row">
                <span class="evt-info-label">ĐƠN VỊ ĐĂNG</span>
                <span class="evt-info-val" id="evtInfoOrganizer">Sở KH&amp;CN TP. Cần Thơ • CASIC</span>
              </div>
            </div>
          </aside>

          <!-- Right: White Registration Form Card -->
          <div class="evt-form-card">
            <form class="evt-form" id="evtRegForm" novalidate>
              <div class="evt-form-alert" id="evtFormAlert" role="alert"></div>

              <div class="evt-field">
                <label class="evt-label" for="evtFullName">Họ và tên <span class="evt-req">*</span></label>
                <input class="evt-input" type="text" id="evtFullName" name="full_name"
                  placeholder="Nhập họ và tên của bạn" autocomplete="name" required>
                <span class="evt-err" id="errEvtName"></span>
              </div>

              <div class="evt-field">
                <span class="evt-label" id="evtGenderLabel">Giới tính <span class="evt-req">*</span></span>
                <div class="evt-gender-group" role="radiogroup" aria-labelledby="evtGenderLabel">
                  <label class="evt-gender-pill">
                    <input type="radio" name="gender" value="Nam">
                    <span>Nam</span>
                  </label>
                  <label class="evt-gender-pill">
                    <input type="radio" name="gender" value="Nữ">
                    <span>Nữ</span>
                  </label>
                  <label class="evt-gender-pill">
                    <input type="radio" name="gender" value="Khác">
                    <span>Khác</span>
                  </label>
                </div>
                <span class="evt-err" id="errEvtGender"></span>
              </div>

              <div class="evt-field-row">
                <div class="evt-field">
                  <label class="evt-label" for="evtPhone">Số điện thoại <span class="evt-req">*</span></label>
                  <input class="evt-input" type="tel" id="evtPhone" name="phone"
                    placeholder="09xx xxx xxx" autocomplete="tel" required>
                  <span class="evt-err" id="errEvtPhone"></span>
                </div>

                <div class="evt-field">
                  <label class="evt-label" for="evtEmail">Email <span class="evt-req">*</span></label>
                  <input class="evt-input" type="email" id="evtEmail" name="email"
                    placeholder="ban@email.com" autocomplete="email" required>
                  <span class="evt-err" id="errEvtEmail"></span>
                </div>
              </div>

              <div class="evt-field">
                <label class="evt-label" for="evtParticipantType">Đối tượng tham gia <span class="evt-req">*</span></label>
                <select class="evt-select" id="evtParticipantType" name="participant_type" required>
                  ${optsHtml}
                </select>
                <span class="evt-err" id="errEvtType"></span>
              </div>

              <div class="evt-field">
                <label class="evt-label" for="evtOrganization">Đơn vị <span class="evt-req">*</span></label>
                <input class="evt-input" type="text" id="evtOrganization" name="organization"
                  placeholder="Tên cơ quan, trường, doanh nghiệp hoặc tòa soạn" autocomplete="organization" required>
                <span class="evt-err" id="errEvtOrg"></span>
              </div>

              <button type="submit" class="evt-submit-btn" id="evtSubmitBtn">Đăng ký tham gia</button>
              <p class="evt-privacy-note">
                Thông tin của bạn chỉ dùng để ban tổ chức liên hệ và xác nhận tham dự sự kiện.
              </p>
            </form>

            <!-- Success Confirmation Screen -->
            <div class="evt-success-view" id="evtSuccessView" aria-live="polite">
              <div class="evt-success-icon" aria-hidden="true">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h3 class="evt-success-title">Đăng ký giữ chỗ thành công!</h3>
              <span class="evt-success-code" id="evtSuccessCode">CASIC-EVT-2026-00001</span>
              <div class="evt-success-summary" id="evtSuccessSummary"></div>
              <div class="evt-success-mail" id="evtSuccessMail"></div>
              <div class="evt-success-actions">
                <button type="button" class="evt-btn-outline" id="evtRegisterMoreBtn">Đăng ký thêm người</button>
                <button type="button" class="evt-submit-btn" id="evtDoneCloseBtn" style="width:auto;height:42px;padding:0 22px;margin-top:0;">Hoàn tất &amp; Đóng</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(wrap);
    overlayEl = wrap;

    // Close bindings
    wrap.querySelector('#evtModalClose').addEventListener('click', closeModal);
    wrap.querySelector('#evtDoneCloseBtn').addEventListener('click', closeModal);
    wrap.querySelector('#evtRegisterMoreBtn').addEventListener('click', resetFormView);
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && wrap.classList.contains('is-open')) closeModal();
    });

    // Clear inline field error on edit
    wrap.querySelectorAll('.evt-input, .evt-select').forEach((inp) => {
      inp.addEventListener('input', () => {
        inp.classList.remove('is-invalid');
        const err = inp.closest('.evt-field') && inp.closest('.evt-field').querySelector('.evt-err');
        if (err) { err.textContent = ''; err.classList.remove('is-show'); }
      });
    });
    wrap.querySelectorAll('input[name="gender"]').forEach((r) => {
      r.addEventListener('change', () => {
        const err = wrap.querySelector('#errEvtGender');
        if (err) { err.textContent = ''; err.classList.remove('is-show'); }
      });
    });

    wrap.querySelector('#evtRegForm').addEventListener('submit', handleFormSubmit);
    return overlayEl;
  }

  function resetFormView() {
    if (!overlayEl) return;
    const form = overlayEl.querySelector('#evtRegForm');
    const success = overlayEl.querySelector('#evtSuccessView');
    const alertBox = overlayEl.querySelector('#evtFormAlert');
    form.reset();
    form.style.display = 'flex';
    success.classList.remove('is-active');
    alertBox.classList.remove('is-show');
    alertBox.textContent = '';
    overlayEl.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
    overlayEl.querySelectorAll('.evt-err').forEach((el) => { el.textContent = ''; el.classList.remove('is-show'); });
    const nameInput = overlayEl.querySelector('#evtFullName');
    if (nameInput) setTimeout(() => nameInput.focus(), 60);
  }

  function setFieldError(inputId, errId, msg) {
    const errEl = overlayEl.querySelector('#' + errId);
    if (errEl) {
      errEl.textContent = msg;
      errEl.classList.add('is-show');
    }
    if (inputId) {
      const inp = overlayEl.querySelector('#' + inputId);
      if (inp) inp.classList.add('is-invalid');
    }
  }

  function saveLocalFallback(payload) {
    const key = 'casic_event_registrations_local';
    let arr = [];
    try { arr = JSON.parse(localStorage.getItem(key) || '[]'); } catch { arr = []; }
    const year = new Date().getFullYear();
    const code = `CASIC-EVT-${year}-${String(arr.length + 1).padStart(5, '0')}`;
    const rec = Object.assign({}, payload, { registration_code: code, created_at: new Date().toISOString(), storage: 'local' });
    arr.unshift(rec);
    try { localStorage.setItem(key, JSON.stringify(arr.slice(0, 100))); } catch {}
    return rec;
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const alertBox = overlayEl.querySelector('#evtFormAlert');
    alertBox.classList.remove('is-show');
    overlayEl.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
    overlayEl.querySelectorAll('.evt-err').forEach((el) => { el.textContent = ''; el.classList.remove('is-show'); });

    const full_name = form.full_name.value.trim();
    const genderEl = form.querySelector('input[name="gender"]:checked');
    const gender = genderEl ? genderEl.value : '';
    const phone = form.phone.value.trim();
    const email = form.email.value.trim();
    const participant_type = form.participant_type.value.trim();
    const organization = form.organization.value.trim();

    let firstInvalid = null;
    if (full_name.length < 2) {
      setFieldError('evtFullName', 'errEvtName', 'Vui lòng nhập họ và tên đầy đủ.');
      firstInvalid = firstInvalid || '#evtFullName';
    }
    if (!gender) {
      setFieldError(null, 'errEvtGender', 'Vui lòng chọn giới tính.');
      firstInvalid = firstInvalid || 'input[name="gender"]';
    }
    const digits = phone.replace(/[\s().+-]/g, '');
    if (digits.length < 9 || digits.length > 15 || !/^\d+$/.test(digits)) {
      setFieldError('evtPhone', 'errEvtPhone', 'Số điện thoại không hợp lệ (9–15 chữ số).');
      firstInvalid = firstInvalid || '#evtPhone';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setFieldError('evtEmail', 'errEvtEmail', 'Vui lòng nhập địa chỉ email hợp lệ.');
      firstInvalid = firstInvalid || '#evtEmail';
    }
    if (!participant_type) {
      setFieldError('evtParticipantType', 'errEvtType', 'Vui lòng chọn đối tượng tham gia.');
      firstInvalid = firstInvalid || '#evtParticipantType';
    }
    if (organization.length < 2) {
      setFieldError('evtOrganization', 'errEvtOrg', 'Vui lòng nhập tên cơ quan, trường hoặc doanh nghiệp.');
      firstInvalid = firstInvalid || '#evtOrganization';
    }

    if (firstInvalid) {
      const target = overlayEl.querySelector(firstInvalid);
      if (target) target.focus();
      return;
    }

    const payload = {
      event_slug: (currentEvent && currentEvent.slug) || '',
      event_title: (currentEvent && currentEvent.title) || 'Sự kiện CASIC TP. Cần Thơ',
      event_category: (currentEvent && currentEvent.category) || 'Sự kiện & hoạt động',
      event_time: (currentEvent && currentEvent.time) || '',
      event_location: (currentEvent && currentEvent.location) || '',
      event_organizer: (currentEvent && currentEvent.organizer) || 'Sở KH&CN TP. Cần Thơ • CASIC',
      full_name,
      gender,
      phone,
      email,
      participant_type,
      organization
    };

    const btn = overlayEl.querySelector('#evtSubmitBtn');
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Đang gửi thông tin giữ chỗ...';

    let savedReg = null;
    let mailHtml = '';
    let mailWarn = false;

    try {
      const res = await fetch(API_ORIGIN + '/api/events/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Không thể hoàn tất đăng ký. Vui lòng kiểm tra lại thông tin.');
      }
      savedReg = data.registration;
      const ed = data.emailDelivery || {};
      if (ed.smtpConfigured && ed.attendee && ed.attendee.status === 'SENT') {
        mailHtml = `<strong>Đã lưu hệ thống CASIC &amp; gửi email xác nhận</strong> tới <strong>${esc(email)}</strong>.`;
      } else if (!ed.smtpConfigured) {
        mailWarn = true;
        mailHtml = `<strong>Đã lưu đăng ký vào cơ sở dữ liệu CASIC.</strong> Email xác nhận tự động đang chờ quản trị viên cấu hình SMTP (<code>NOT_CONFIGURED</code>); ban tổ chức sẽ liên hệ trực tiếp qua SĐT <strong>${esc(phone)}</strong>.`;
      } else {
        mailWarn = true;
        mailHtml = `<strong>Đã lưu đăng ký vào cơ sở dữ liệu CASIC.</strong> Việc gửi email tới ${esc(email)} chưa hoàn tất; ban tổ chức đã nhận đăng ký trên hệ thống.`;
      }
    } catch (err) {
      // Distinguish validation/server rejection vs static preview (no Node server running)
      if (err && err.message && !/Failed to fetch|NetworkError|Load failed/i.test(err.message)) {
        alertBox.textContent = err.message;
        alertBox.classList.add('is-show');
        btn.disabled = false;
        btn.textContent = origText;
        return;
      }
      savedReg = saveLocalFallback(payload);
      mailWarn = true;
      mailHtml = `<strong>Đã ghi nhận phiếu đăng ký cục bộ trên trình duyệt</strong> (máy chủ backend Node.js chưa khởi chạy). Để lưu vào SQLite &amp; gửi email tự động, vui lòng khởi chạy <code>npm start</code>.`;
    }

    btn.disabled = false;
    btn.textContent = origText;

    // Render Confirmation Screen inside Right Card
    form.style.display = 'none';
    overlayEl.querySelector('#evtSuccessCode').textContent = savedReg.registration_code;
    overlayEl.querySelector('#evtSuccessSummary').innerHTML = `
      <div><span>Họ và tên</span><strong>${esc(savedReg.full_name)} (${esc(savedReg.gender)})</strong></div>
      <div><span>Điện thoại</span><strong>${esc(savedReg.phone)}</strong></div>
      <div><span>Email</span><strong>${esc(savedReg.email)}</strong></div>
      <div><span>Đối tượng</span><strong>${esc(savedReg.participant_type)}</strong></div>
      <div><span>Đơn vị</span><strong>${esc(savedReg.organization)}</strong></div>
    `;
    const mailBox = overlayEl.querySelector('#evtSuccessMail');
    mailBox.className = 'evt-success-mail' + (mailWarn ? ' is-warn' : '');
    mailBox.innerHTML = mailHtml;
    overlayEl.querySelector('#evtSuccessView').classList.add('is-active');
  }

  function openModal(eventInfo, triggerEl) {
    const modal = ensureModalMounted();
    lastTriggerEl = triggerEl || document.activeElement;
    currentEvent = {
      slug: (eventInfo && eventInfo.slug) || '',
      category: (eventInfo && eventInfo.category) || 'Sự kiện & hoạt động',
      title: (eventInfo && eventInfo.title) || 'Sự kiện đổi mới sáng tạo CASIC TP. Cần Thơ',
      time: (eventInfo && eventInfo.time) || 'Theo thông báo ban tổ chức',
      location: (eventInfo && eventInfo.location) || 'TP. Cần Thơ',
      organizer: (eventInfo && eventInfo.organizer) || 'Sở KH&CN TP. Cần Thơ • CASIC'
    };

    modal.querySelector('#evtInfoBadge').textContent = currentEvent.category;
    modal.querySelector('#evtInfoTitle').textContent = currentEvent.title;
    modal.querySelector('#evtInfoTime').textContent = currentEvent.time;
    modal.querySelector('#evtInfoLocation').textContent = currentEvent.location;
    modal.querySelector('#evtInfoOrganizer').textContent = currentEvent.organizer;

    resetFormView();
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (!overlayEl || !overlayEl.classList.contains('is-open')) return;
    overlayEl.classList.remove('is-open');
    overlayEl.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
  }

  // Global click delegation for any [data-event-register] button/link across the entire website
  document.addEventListener('click', function (e) {
    const trigger = e.target.closest('[data-event-register]');
    if (!trigger) return;
    e.preventDefault();
    openModal(
      {
        slug: trigger.getAttribute('data-event-slug') || '',
        category: trigger.getAttribute('data-event-category') || 'Sự kiện & hoạt động',
        title: trigger.getAttribute('data-event-title') || '',
        time: trigger.getAttribute('data-event-time') || '',
        location: trigger.getAttribute('data-event-location') || '',
        organizer: trigger.getAttribute('data-event-organizer') || 'Sở KH&CN TP. Cần Thơ • CASIC'
      },
      trigger
    );
  });

  window.CASIC_OPEN_EVENT_REGISTER = openModal;
})();
