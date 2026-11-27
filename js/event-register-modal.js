/* ==========================================================================
   CASIC.VN — Floating Event Registration Popup Controller (js/event-register-modal.js)
   - Giao diện đăng ký nổi (nền kem ấm + CASIC Navy + Vàng cam) dùng chung toàn site
   - Chuyển sang màn hình "Đăng ký tham gia sự kiện thành công" dạng phiếu xác nhận (Ticket Pass)
   - Hoạt động mượt ngay trên website tĩnh (Live Server 127.0.0.1:5500 + localStorage)
     và tự đồng bộ chuông thông báo + hỗ trợ Backend khi chạy trên cổng 3000
   - Chống XSS: toàn bộ dữ liệu người dùng chèn bằng textContent
   ========================================================================== */

(function () {
  'use strict';

  if (window.__CASIC_EVENT_MODAL_INIT__) return;
  window.__CASIC_EVENT_MODAL_INIT__ = true;

  const STORAGE_KEY = 'casic_event_registrations_local';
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
  let lastSavedReg = null;
  let memoryFallbackList = [];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatNowTimeVN() {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return (
      pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' • ' +
      pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear()
    );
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
      PARTICIPANT_TYPES.map(function (t) {
        return '<option value="' + esc(t) + '">' + esc(t) + '</option>';
      }).join('');

    wrap.innerHTML =
      '<div class="evt-modal-dialog" tabindex="-1">' +
      '  <button type="button" class="evt-modal-close" id="evtModalClose" aria-label="Đóng cửa sổ">' +
      '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">' +
      '      <line x1="18" y1="6" x2="6" y2="18" />' +
      '      <line x1="6" y1="6" x2="18" y2="18" />' +
      '    </svg>' +
      '  </button>' +

      // ============== GIAI ĐOẠN 1: BIỂU MẪU ĐĂNG KÝ ==============
      '  <div id="evtFormStage">' +
      '    <div class="evt-modal-header">' +
      '      <span class="evt-modal-eyebrow">ĐĂNG KÝ THAM GIA</span>' +
      '      <h2 class="evt-modal-title" id="evtModalHeading">Giữ chỗ tham dự sự kiện</h2>' +
      '      <p class="evt-modal-subtitle">Điền thông tin bên dưới để ban tổ chức xác nhận và gửi thông tin chi tiết cho bạn.</p>' +
      '    </div>' +

      '    <div class="evt-modal-grid">' +
      '      <aside class="evt-info-card" aria-label="Thông tin sự kiện">' +
      '        <span class="evt-info-badge" id="evtInfoBadge">Sự kiện &amp; hoạt động</span>' +
      '        <h3 class="evt-info-title" id="evtInfoTitle">Sự kiện CASIC TP. Cần Thơ</h3>' +
      '        <div class="evt-info-meta">' +
      '          <div class="evt-info-row">' +
      '            <span class="evt-info-label">THỜI GIAN</span>' +
      '            <span class="evt-info-val" id="evtInfoTime">Theo lịch công bố</span>' +
      '          </div>' +
      '          <div class="evt-info-row">' +
      '            <span class="evt-info-label">ĐỊA ĐIỂM</span>' +
      '            <span class="evt-info-val" id="evtInfoLocation">TP. Cần Thơ</span>' +
      '          </div>' +
      '          <div class="evt-info-row">' +
      '            <span class="evt-info-label">ĐƠN VỊ ĐĂNG</span>' +
      '            <span class="evt-info-val" id="evtInfoOrganizer">Sở KH&amp;CN TP. Cần Thơ • CASIC</span>' +
      '          </div>' +
      '        </div>' +
      '      </aside>' +

      '      <div class="evt-form-card">' +
      '        <form class="evt-form" id="evtRegForm" novalidate>' +
      '          <div class="evt-form-alert" id="evtFormAlert" role="alert"></div>' +

      '          <div class="evt-field">' +
      '            <label class="evt-label" for="evtFullName">Họ và tên <span class="evt-req">*</span></label>' +
      '            <input class="evt-input" type="text" id="evtFullName" name="full_name" placeholder="Nhập họ và tên của bạn" autocomplete="name" required>' +
      '            <span class="evt-err" id="errEvtName"></span>' +
      '          </div>' +

      '          <div class="evt-field">' +
      '            <span class="evt-label" id="evtGenderLabel">Giới tính <span class="evt-req">*</span></span>' +
      '            <div class="evt-gender-group" role="radiogroup" aria-labelledby="evtGenderLabel">' +
      '              <label class="evt-gender-pill"><input type="radio" name="gender" value="Nam"><span>Nam</span></label>' +
      '              <label class="evt-gender-pill"><input type="radio" name="gender" value="Nữ"><span>Nữ</span></label>' +
      '              <label class="evt-gender-pill"><input type="radio" name="gender" value="Khác"><span>Khác</span></label>' +
      '            </div>' +
      '            <span class="evt-err" id="errEvtGender"></span>' +
      '          </div>' +

      '          <div class="evt-field-row">' +
      '            <div class="evt-field">' +
      '              <label class="evt-label" for="evtPhone">Số điện thoại <span class="evt-req">*</span></label>' +
      '              <input class="evt-input" type="tel" id="evtPhone" name="phone" placeholder="09xx xxx xxx" autocomplete="tel" required>' +
      '              <span class="evt-err" id="errEvtPhone"></span>' +
      '            </div>' +
      '            <div class="evt-field">' +
      '              <label class="evt-label" for="evtEmail">Email <span class="evt-req">*</span></label>' +
      '              <input class="evt-input" type="email" id="evtEmail" name="email" placeholder="ban@email.com" autocomplete="email" required>' +
      '              <span class="evt-err" id="errEvtEmail"></span>' +
      '            </div>' +
      '          </div>' +

      '          <div class="evt-field">' +
      '            <label class="evt-label" for="evtParticipantType">Đối tượng tham gia <span class="evt-req">*</span></label>' +
      '            <select class="evt-select" id="evtParticipantType" name="participant_type" required>' + optsHtml + '</select>' +
      '            <span class="evt-err" id="errEvtType"></span>' +
      '          </div>' +

      '          <div class="evt-field">' +
      '            <label class="evt-label" for="evtOrganization">Đơn vị <span class="evt-req">*</span></label>' +
      '            <input class="evt-input" type="text" id="evtOrganization" name="organization" placeholder="Tên cơ quan, trường, doanh nghiệp hoặc tòa soạn" autocomplete="organization" required>' +
      '            <span class="evt-err" id="errEvtOrg"></span>' +
      '          </div>' +

      '          <button type="submit" class="evt-submit-btn" id="evtSubmitBtn">Đăng ký tham gia</button>' +
      '          <p class="evt-privacy-note">Thông tin của bạn chỉ dùng để ban tổ chức liên hệ và xác nhận tham dự sự kiện.</p>' +
      '        </form>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +

      // ============== GIAI ĐOẠN 2: MÀN HÌNH ĐĂNG KÝ THÀNH CÔNG ==============
      '  <div class="evt-success-stage" id="evtSuccessStage" hidden aria-live="polite">' +
      '    <div class="evt-success-hero">' +
      '      <div class="evt-success-medallion" aria-hidden="true">' +
      '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">' +
      '          <polyline points="20 6 9 17 4 12" />' +
      '        </svg>' +
      '      </div>' +
      '      <span class="evt-success-pill"><span class="evt-success-pill-dot" aria-hidden="true"></span><span>Đã giữ chỗ thành công</span></span>' +
      '      <h2 class="evt-success-heading" id="evtSuccessHeading" tabindex="-1">Đăng ký tham gia sự kiện thành công!</h2>' +
      '      <p class="evt-success-lead" id="evtSuccessLead"></p>' +
      '    </div>' +

      '    <div class="evt-ticket" aria-label="Phiếu xác nhận đăng ký tham dự sự kiện">' +
      '      <div class="evt-ticket__left">' +
      '        <div class="evt-ticket__left-top">' +
      '          <span class="evt-ticket__cat" id="evtTicketCat">Sự kiện &amp; hoạt động</span>' +
      '          <h3 class="evt-ticket__event-title" id="evtTicketTitle"></h3>' +
      '          <div class="evt-ticket__meta">' +
      '            <div class="evt-ticket__meta-row">' +
      '              <span class="evt-ticket__meta-lbl">THỜI GIAN</span>' +
      '              <span class="evt-ticket__meta-val" id="evtTicketTime"></span>' +
      '            </div>' +
      '            <div class="evt-ticket__meta-row">' +
      '              <span class="evt-ticket__meta-lbl">ĐỊA ĐIỂM</span>' +
      '              <span class="evt-ticket__meta-val" id="evtTicketLocation"></span>' +
      '            </div>' +
      '            <div class="evt-ticket__meta-row">' +
      '              <span class="evt-ticket__meta-lbl">ĐƠN VỊ TỔ CHỨC</span>' +
      '              <span class="evt-ticket__meta-val" id="evtTicketOrg"></span>' +
      '            </div>' +
      '          </div>' +
      '        </div>' +
      '        <div class="evt-ticket__pass-footer">' +
      '          <span>Phiếu giữ chỗ CASIC.VN</span>' +
      '          <span id="evtTicketTimestamp"></span>' +
      '        </div>' +
      '      </div>' +

      '      <div class="evt-ticket__right">' +
      '        <div class="evt-ticket__code-bar">' +
      '          <div>' +
      '            <span class="evt-ticket__code-lbl">MÃ GIỮ CHỖ THAM DỰ</span>' +
      '            <span class="evt-ticket__code-val" id="evtSuccessCode">CASIC-EVT-2026-00001</span>' +
      '          </div>' +
      '          <button type="button" class="evt-ticket__copy-btn" id="evtCopyCodeBtn">' +
      '            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true">' +
      '              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />' +
      '              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />' +
      '            </svg>' +
      '            <span id="evtCopyBtnLabel">Sao chép</span>' +
      '          </button>' +
      '        </div>' +
      '        <div class="evt-ticket__attendee-grid" id="evtSuccessSummary"></div>' +
      '      </div>' +
      '    </div>' +

      '    <div class="evt-success-guide" id="evtSuccessGuide">' +
      '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">' +
      '        <circle cx="12" cy="12" r="10" />' +
      '        <path d="m9 12 2 2 4-4" />' +
      '      </svg>' +
      '      <span id="evtSuccessGuideText"></span>' +
      '    </div>' +

      '    <div class="evt-success-actions">' +
      '      <button type="button" class="evt-btn-outline" id="evtRegisterMoreBtn">Đăng ký thêm người</button>' +
      '      <button type="button" class="evt-submit-btn" id="evtDoneCloseBtn">Hoàn tất &amp; Đóng</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    document.body.appendChild(wrap);
    overlayEl = wrap;

    wrap.querySelector('#evtModalClose').addEventListener('click', closeModal);
    wrap.querySelector('#evtDoneCloseBtn').addEventListener('click', closeModal);
    wrap.querySelector('#evtRegisterMoreBtn').addEventListener('click', resetFormView);
    wrap.querySelector('#evtCopyCodeBtn').addEventListener('click', copyRegistrationCode);
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && wrap.classList.contains('is-open')) closeModal();
    });

    wrap.querySelectorAll('.evt-input, .evt-select').forEach(function (inp) {
      inp.addEventListener('input', function () {
        inp.classList.remove('is-invalid');
        const err = inp.closest('.evt-field') && inp.closest('.evt-field').querySelector('.evt-err');
        if (err) {
          err.textContent = '';
          err.classList.remove('is-show');
        }
      });
    });

    wrap.querySelectorAll('input[name="gender"]').forEach(function (r) {
      r.addEventListener('change', function () {
        const err = wrap.querySelector('#errEvtGender');
        if (err) {
          err.textContent = '';
          err.classList.remove('is-show');
        }
      });
    });

    wrap.querySelector('#evtRegForm').addEventListener('submit', handleFormSubmit);
    return overlayEl;
  }

  function copyRegistrationCode() {
    if (!lastSavedReg || !lastSavedReg.registration_code || !overlayEl) return;
    const code = lastSavedReg.registration_code;
    const lbl = overlayEl.querySelector('#evtCopyBtnLabel');
    const done = function () {
      if (lbl) {
        lbl.textContent = 'Đã sao chép!';
        setTimeout(function () { lbl.textContent = 'Sao chép'; }, 2000);
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(done).catch(function () {
        fallbackCopy(code);
        done();
      });
    } else {
      fallbackCopy(code);
      done();
    }
  }

  function fallbackCopy(text) {
    const tmp = document.createElement('input');
    tmp.value = text;
    tmp.setAttribute('readonly', '');
    tmp.style.position = 'fixed';
    tmp.style.opacity = '0';
    document.body.appendChild(tmp);
    tmp.select();
    try { document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(tmp);
  }

  function resetFormView() {
    if (!overlayEl) return;
    const form = overlayEl.querySelector('#evtRegForm');
    const formStage = overlayEl.querySelector('#evtFormStage');
    const successStage = overlayEl.querySelector('#evtSuccessStage');
    const alertBox = overlayEl.querySelector('#evtFormAlert');

    form.reset();
    formStage.hidden = false;
    successStage.hidden = true;
    alertBox.classList.remove('is-show');
    alertBox.textContent = '';
    overlayEl.querySelectorAll('.is-invalid').forEach(function (el) { el.classList.remove('is-invalid'); });
    overlayEl.querySelectorAll('.evt-err').forEach(function (el) {
      el.textContent = '';
      el.classList.remove('is-show');
    });
    const nameInput = overlayEl.querySelector('#evtFullName');
    if (nameInput) setTimeout(function () { nameInput.focus(); }, 60);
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

  function saveLocalRegistration(payload) {
    let arr = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) arr = [];
    } catch (_) {
      arr = memoryFallbackList.slice();
    }

    const now = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    const yy = String(now.getFullYear()).slice(-2);
    const rand = String(Math.floor(1000 + Math.random() * 9000));
    const code = 'CASIC-EVT-' + yy + pad(now.getMonth() + 1) + pad(now.getDate()) + '-' + rand;

    const rec = Object.assign({}, payload, {
      registration_code: code,
      created_at: now.toISOString(),
      storage: 'local'
    });
    arr.unshift(rec);
    memoryFallbackList = arr.slice(0, 100);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryFallbackList));
    } catch (_) {}
    return rec;
  }

  function pushEventBellNotification(reg) {
    const api = window.CASIC_NOTIFICATIONS_API;
    if (!api || typeof api.pushNotification !== 'function') return;
    try {
      api.pushNotification({
        id: 'ntf-evt-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        category: 'su-kien',
        title: 'Đăng ký sự kiện thành công (' + reg.registration_code + ')',
        summary: reg.event_title + ' • Người tham dự: ' + reg.full_name + '.',
        sourceLabel: 'Đăng ký sự kiện • CASIC',
        image: 'image/news/featured/f5-10.jpg',
        persist: true
      });
    } catch (_) {}
  }

  function renderSuccessView(savedReg, guideText) {
    lastSavedReg = savedReg;
    overlayEl.querySelector('#evtFormStage').hidden = true;
    overlayEl.querySelector('#evtSuccessStage').hidden = false;

    overlayEl.querySelector('#evtSuccessLead').textContent =
      'Cảm ơn ' +
      savedReg.full_name +
      ' đã đăng ký giữ chỗ. Thông tin chi tiết và hướng dẫn tham dự sẽ được gửi tới email ' +
      savedReg.email +
      '.';

    overlayEl.querySelector('#evtTicketCat').textContent = savedReg.event_category || 'Sự kiện & hoạt động';
    overlayEl.querySelector('#evtTicketTitle').textContent = savedReg.event_title || 'Sự kiện CASIC TP. Cần Thơ';
    overlayEl.querySelector('#evtTicketTime').textContent = savedReg.event_time || 'Theo lịch công bố';
    overlayEl.querySelector('#evtTicketLocation').textContent = savedReg.event_location || 'TP. Cần Thơ';
    overlayEl.querySelector('#evtTicketOrg').textContent = savedReg.event_organizer || 'Sở KH&CN TP. Cần Thơ • CASIC';
    overlayEl.querySelector('#evtTicketTimestamp').textContent = formatNowTimeVN();
    overlayEl.querySelector('#evtSuccessCode').textContent = savedReg.registration_code;
    overlayEl.querySelector('#evtCopyBtnLabel').textContent = 'Sao chép';

    // Dựng thông tin người tham dự bằng createElement + textContent (chống XSS tuyệt đối)
    const grid = overlayEl.querySelector('#evtSuccessSummary');
    grid.textContent = '';
    const fields = [
      { label: 'Họ và tên', value: savedReg.full_name, full: false },
      { label: 'Giới tính', value: savedReg.gender, full: false },
      { label: 'Số điện thoại', value: savedReg.phone, full: false },
      { label: 'Email', value: savedReg.email, full: false },
      { label: 'Đối tượng tham gia', value: savedReg.participant_type, full: true },
      { label: 'Đơn vị công tác', value: savedReg.organization, full: true }
    ];

    fields.forEach(function (item) {
      const box = document.createElement('div');
      box.className = 'evt-ticket__field' + (item.full ? ' evt-ticket__field--full' : '');

      const lbl = document.createElement('span');
      lbl.className = 'evt-ticket__field-lbl';
      lbl.textContent = item.label;

      const val = document.createElement('span');
      val.className = 'evt-ticket__field-val';
      val.textContent = item.value;

      box.appendChild(lbl);
      box.appendChild(val);
      grid.appendChild(box);
    });

    overlayEl.querySelector('#evtSuccessGuideText').textContent = guideText;

    const dlg = overlayEl.querySelector('.evt-modal-dialog');
    if (dlg) dlg.scrollTop = 0;
    const heading = overlayEl.querySelector('#evtSuccessHeading');
    if (heading) setTimeout(function () { heading.focus(); }, 60);
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const alertBox = overlayEl.querySelector('#evtFormAlert');
    alertBox.classList.remove('is-show');
    overlayEl.querySelectorAll('.is-invalid').forEach(function (el) { el.classList.remove('is-invalid'); });
    overlayEl.querySelectorAll('.evt-err').forEach(function (el) {
      el.textContent = '';
      el.classList.remove('is-show');
    });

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
      event_time: (currentEvent && currentEvent.time) || 'Theo thông báo ban tổ chức',
      event_location: (currentEvent && currentEvent.location) || 'TP. Cần Thơ',
      event_organizer: (currentEvent && currentEvent.organizer) || 'Sở KH&CN TP. Cần Thơ • CASIC',
      full_name: full_name,
      gender: gender,
      phone: phone,
      email: email,
      participant_type: participant_type,
      organization: organization
    };

    const btn = overlayEl.querySelector('#evtSubmitBtn');
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Đang xác nhận giữ chỗ...';

    let savedReg = null;
    let guideText =
      'Phiếu giữ chỗ của bạn đã được ghi nhận. Vui lòng lưu lại mã giữ chỗ và xuất trình tại bàn đón tiếp khi đến tham dự sự kiện.';

    // Chỉ gọi Backend API khi trang đang chạy trực tiếp từ máy chủ cổng 3000;
    // khi mở qua Live Server (127.0.0.1:5500) hoặc file:// thì lưu ngay localStorage không bị trễ mạng
    const hasBackendSameOrigin = window.location.port === '3000';

    if (hasBackendSameOrigin) {
      try {
        const res = await fetch('/api/events/register', {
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
          guideText =
            'Đã lưu đăng ký trên hệ thống CASIC và gửi email xác nhận kèm mã giữ chỗ tới ' +
            email +
            '. Vui lòng xuất trình mã khi check-in sự kiện.';
        }
      } catch (err) {
        if (err && err.message && !/Failed to fetch|NetworkError|Load failed/i.test(err.message)) {
          alertBox.textContent = err.message;
          alertBox.classList.add('is-show');
          btn.disabled = false;
          btn.textContent = origText;
          return;
        }
        savedReg = saveLocalRegistration(payload);
      }
    } else {
      savedReg = saveLocalRegistration(payload);
    }

    btn.disabled = false;
    btn.textContent = origText;

    pushEventBellNotification(savedReg);
    renderSuccessView(savedReg, guideText);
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
