/* ==========================================================================
   CASIC.VN — Dedicated Flat Event Registration Controller (js/event-register-page.js)
   - Reads event details from URL query params (?slug=&title=&time=&location=&organizer=&category=&back=)
     and enriches from window.CASIC_EVENTS / window.CASIC_NOTIFICATIONS_API if only ?slug= is given
   - Flat page experience: ZERO popups, ZERO overlays, ZERO modal close buttons
   - Saves to /api/events/register when running on Node port 3000 or cleanly to localStorage
   - Pushes confirmation to CASIC Notification Center bell & renders flat Ticket Pass
   - Safe XSS protection: all user input rendered strictly via textContent
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'casic_event_registrations_local';
  const PENDING_EVENT_KEY = 'casic_pending_event_registration';
  let currentEvent = null;
  let lastSavedReg = null;
  let memoryFallbackList = [];
  let isSubmittingEvent = false;

  function formatNowTimeVN() {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return (
      pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' • ' +
      pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear()
    );
  }

  function sanitizeReturnUrl(raw) {
    if (!raw) return 'tin-tuc.html';
    const trimmed = String(raw).trim();
    // Only allow safe relative / same-origin URLs
    if (/^(javascript|data|vbscript):/i.test(trimmed) || /^\/\//.test(trimmed)) return 'tin-tuc.html';
    if (/^https?:\/\//i.test(trimmed)) {
      try {
        const parsed = new URL(trimmed);
        if (parsed.origin !== window.location.origin) return 'tin-tuc.html';
        return parsed.pathname + parsed.search + parsed.hash;
      } catch (_) {
        return 'tin-tuc.html';
      }
    }
    return trimmed;
  }

  function lookupEventBySlug(slug) {
    if (!slug) return null;
    if (window.CASIC_FRONTEND_EVENTS && typeof window.CASIC_FRONTEND_EVENTS.getMergedEvents === 'function') {
      const merged = window.CASIC_FRONTEND_EVENTS.getMergedEvents(
        (window.CASIC_EVENTS && window.CASIC_EVENTS.SEED_EVENTS) || [],
        { includeHidden: true }
      );
      const foundLive = merged.find(function (ev) {
        return String(ev.slug || '').toLowerCase() === String(slug).toLowerCase() || String(ev.id || '').toLowerCase() === String(slug).toLowerCase();
      });
      if (foundLive) {
        return {
          eventId: foundLive.adminId || foundLive.id || '',
          slug: foundLive.slug,
          category: foundLive.type || 'Sự kiện & hoạt động',
          title: foundLive.title,
          time: (window.CASIC_EVENTS && window.CASIC_EVENTS.formatDateRangeVN)
            ? window.CASIC_EVENTS.formatDateRangeVN(foundLive)
            : 'Theo lịch công bố',
          location: foundLive.venue_name || 'TP. Cần Thơ',
          organizer: foundLive.organizer || 'Sở KH&CN TP. Cần Thơ • CASIC',
          status: foundLive.adminStatus || foundLive.status || 'published'
        };
      }
    }
    if (window.CASIC_EVENTS && Array.isArray(window.CASIC_EVENTS.SEED_EVENTS)) {
      const foundEv = window.CASIC_EVENTS.SEED_EVENTS.find(function (ev) {
        return ev.slug === slug;
      });
      if (foundEv) {
        return {
          slug: foundEv.slug,
          category: foundEv.type || 'Sự kiện & hoạt động',
          title: foundEv.title,
          time: window.CASIC_EVENTS.formatDateRangeVN
            ? window.CASIC_EVENTS.formatDateRangeVN(foundEv)
            : 'Theo lịch công bố',
          location: foundEv.venue_name || 'TP. Cần Thơ',
          organizer: foundEv.organizer || 'Sở KH&CN TP. Cần Thơ • CASIC'
        };
      }
    }
    if (window.CASIC_NOTIFICATIONS_API && typeof window.CASIC_NOTIFICATIONS_API.getAll === 'function') {
      const foundNotif = window.CASIC_NOTIFICATIONS_API.getAll().find(function (n) {
        return n.slug === slug;
      });
      if (foundNotif) {
        return {
          slug: foundNotif.slug,
          category: (foundNotif.categoryMeta && foundNotif.categoryMeta.label) || 'Sự kiện & hoạt động',
          title: foundNotif.title,
          time: foundNotif.eventTime || foundNotif.displayDate || 'Theo lịch công bố',
          location: foundNotif.location || 'TP. Cần Thơ',
          organizer: foundNotif.sourceLabel || 'Sở KH&CN TP. Cần Thơ • CASIC'
        };
      }
    }
    return null;
  }

  function resolveEventContext() {
    const params = new URLSearchParams(window.location.search || '');
    let stored = null;
    try {
      const raw = sessionStorage.getItem(PENDING_EVENT_KEY);
      if (raw) stored = JSON.parse(raw);
    } catch (_) {}

    const paramSlug = params.get('slug') || '';
    const paramTitle = params.get('title') || '';
    const storedMatches = !!(
      stored &&
      ((!paramSlug && !paramTitle) ||
        (paramSlug && stored.slug === paramSlug) ||
        (!paramSlug && paramTitle && stored.title === paramTitle))
    );
    const matchedStored = storedMatches ? stored : null;

    const slug = paramSlug || (matchedStored && matchedStored.slug) || '';
    const lookedUp = lookupEventBySlug(slug) || {};

    const eventInfo = {
      eventId: lookedUp.eventId || '',
      slug: slug || lookedUp.slug || '',
      category: params.get('category') || (matchedStored && matchedStored.category) || lookedUp.category || 'Sự kiện & hoạt động',
      title: paramTitle || (matchedStored && matchedStored.title) || lookedUp.title || 'Sự kiện đổi mới sáng tạo CASIC TP. Cần Thơ',
      time: params.get('time') || (matchedStored && matchedStored.time) || lookedUp.time || 'Theo lịch công bố của ban tổ chức',
      location: params.get('location') || (matchedStored && matchedStored.location) || lookedUp.location || 'TP. Cần Thơ',
      organizer: params.get('organizer') || (matchedStored && matchedStored.organizer) || lookedUp.organizer || 'Sở KH&CN TP. Cần Thơ • CASIC'
    };

    const backUrl = sanitizeReturnUrl(params.get('back') || (matchedStored && matchedStored.back) || '');
    return { eventInfo: eventInfo, backUrl: backUrl };
  }

  function applyEventInfo(info, backUrl) {
    currentEvent = info;

    const badge = document.getElementById('evpInfoBadge');
    const title = document.getElementById('evpInfoTitle');
    const time = document.getElementById('evpInfoTime');
    const loc = document.getElementById('evpInfoLocation');
    const org = document.getElementById('evpInfoOrganizer');

    if (badge) badge.textContent = info.category;
    if (title) title.textContent = info.title;
    if (time) time.textContent = info.time;
    if (loc) loc.textContent = info.location;
    if (org) org.textContent = info.organizer;

    document.title = 'Đăng ký: ' + info.title + ' — CASIC TP. Cần Thơ';

    document.querySelectorAll('[data-evp-back]').forEach(function (link) {
      link.setAttribute('href', backUrl);
    });
  }

  function setFieldError(inputId, errId, msg) {
    const errEl = document.getElementById(errId);
    if (errEl) errEl.textContent = msg;
    if (inputId) {
      const inp = document.getElementById(inputId);
      if (inp) {
        inp.classList.add('is-invalid');
        inp.setAttribute('aria-invalid', 'true');
      }
    }
  }

  function clearErrors() {
    const alertBox = document.getElementById('evpFormAlert');
    if (alertBox) {
      alertBox.hidden = true;
      alertBox.textContent = '';
    }
    document.querySelectorAll('#evpRegForm .is-invalid').forEach(function (el) {
      el.classList.remove('is-invalid');
      el.removeAttribute('aria-invalid');
    });
    document.querySelectorAll('#evpRegForm .evp-err').forEach(function (el) {
      el.textContent = '';
    });
  }

  function saveLocalRegistration(payload, assignedCode) {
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
    const code = assignedCode || ('CASIC-EVT-' + yy + pad(now.getMonth() + 1) + pad(now.getDate()) + '-' + rand);

    const activeSess = (window.CASIC_AUTH_SESSION && typeof window.CASIC_AUTH_SESSION.getSession === 'function')
      ? window.CASIC_AUTH_SESSION.getSession()
      : null;

    const rec = Object.assign({}, payload, {
      userId: (activeSess && activeSess.id) || null,
      event_id: (currentEvent && currentEvent.eventId) || '',
      registration_code: code,
      ticket_code: code,
      status: 'pending',
      attendance: 'not_checked_in',
      created_at: now.toISOString(),
      storage: 'local'
    });
    arr.unshift(rec);
    memoryFallbackList = arr.slice(0, 100);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryFallbackList));
    } catch (_) {}
    if (activeSess && activeSess.id && window.CASIC_AUTH_SESSION && typeof window.CASIC_AUTH_SESSION.logActivity === 'function') {
      try {
        window.CASIC_AUTH_SESSION.logActivity(activeSess.id, {
          type: 'BOOKING_EVENT',
          category: 'booking',
          title: 'Đăng ký tham gia sự kiện (' + code + ')',
          detail: (payload.event_title || 'Sự kiện CASIC') + ' • ' + (payload.event_time || ''),
          status: 'Chờ xác nhận',
          statusTone: 'pending'
        });
      } catch (_) {}
    }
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
    const formStage = document.getElementById('evpFormStage');
    const successStage = document.getElementById('evpSuccessStage');
    if (formStage) formStage.hidden = true;
    if (successStage) successStage.hidden = false;

    const setText = function (id, txt) {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    setText(
      'evpSuccessLead',
      'Cảm ơn ' + savedReg.full_name + ' đã đăng ký tham dự sự kiện. Thông tin chi tiết và hướng dẫn tham dự sẽ được gửi tới email ' + savedReg.email + '.'
    );
    setText('evpTicketCat', savedReg.event_category || 'Sự kiện & hoạt động');
    setText('evpTicketTitle', savedReg.event_title || 'Sự kiện CASIC TP. Cần Thơ');
    setText('evpTicketTime', savedReg.event_time || 'Theo lịch công bố');
    setText('evpTicketLocation', savedReg.event_location || 'TP. Cần Thơ');
    setText('evpTicketOrg', savedReg.event_organizer || 'Sở KH&CN TP. Cần Thơ • CASIC');
    setText('evpTicketTimestamp', formatNowTimeVN());
    setText('evpSuccessCode', savedReg.registration_code);
    setText('evpCopyBtnLabel', 'Sao chép');
    setText('evpSuccessGuideText', guideText);

    const grid = document.getElementById('evpSuccessSummary');
    if (grid) {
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
        box.className = 'evp-ticket__field' + (item.full ? ' evp-ticket__field--full' : '');

        const lbl = document.createElement('span');
        lbl.className = 'evp-ticket__field-lbl';
        lbl.textContent = item.label;

        const val = document.createElement('span');
        val.className = 'evp-ticket__field-val';
        val.textContent = item.value;

        box.appendChild(lbl);
        box.appendChild(val);
        grid.appendChild(box);
      });
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    const heading = document.getElementById('evpSuccessHeading');
    if (heading) setTimeout(function () { heading.focus({ preventScroll: true }); }, 150);
  }

  function resetToFormView() {
    const form = document.getElementById('evpRegForm');
    const formStage = document.getElementById('evpFormStage');
    const successStage = document.getElementById('evpSuccessStage');
    if (form) form.reset();
    clearErrors();
    if (successStage) successStage.hidden = true;
    if (formStage) formStage.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const nameInput = document.getElementById('evpFullName');
    if (nameInput) setTimeout(function () { nameInput.focus({ preventScroll: true }); }, 120);
  }

  function copyRegistrationCode() {
    if (!lastSavedReg || !lastSavedReg.registration_code) return;
    const code = lastSavedReg.registration_code;
    const lbl = document.getElementById('evpCopyBtnLabel');
    const done = function () {
      if (lbl) {
        lbl.textContent = 'Đã sao chép!';
        setTimeout(function () { lbl.textContent = 'Sao chép'; }, 2000);
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(done).catch(function () {
        const tmp = document.createElement('input');
        tmp.value = code;
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        try { document.execCommand('copy'); } catch (_) {}
        document.body.removeChild(tmp);
        done();
      });
    }
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    if (isSubmittingEvent) return;

    const form = e.currentTarget;
    clearErrors();

    // Strict registration status guard: reject hidden / inactive / ended events
    if (currentEvent && (currentEvent.eventId || currentEvent.slug) && window.CASIC_FRONTEND_EVENTS && typeof window.CASIC_FRONTEND_EVENTS.checkCanRegister === 'function') {
      const regGuard = window.CASIC_FRONTEND_EVENTS.checkCanRegister(currentEvent.eventId || currentEvent.slug);
      if (!regGuard.ok) {
        const alertBox = document.getElementById('evpFormAlert');
        if (alertBox) {
          alertBox.textContent = regGuard.reason || 'Sự kiện này hiện đang tạm ẩn hoặc ngừng hoạt động, không thể đăng ký.';
          alertBox.hidden = false;
        }
        return;
      }
    }

    const full_name = (form.full_name.value || '').trim();
    const genderEl = form.querySelector('input[name="gender"]:checked');
    const gender = genderEl ? genderEl.value : '';
    const phone = (form.phone.value || '').trim();
    const email = (form.email.value || '').trim();
    const participant_type = (form.participant_type.value || '').trim();
    const organization = (form.organization.value || '').trim();

    let firstInvalid = null;
    if (full_name.length < 2) {
      setFieldError('evpFullName', 'errEvpName', 'Vui lòng nhập họ và tên đầy đủ.');
      firstInvalid = firstInvalid || '#evpFullName';
    }
    if (!gender) {
      setFieldError(null, 'errEvpGender', 'Vui lòng chọn giới tính.');
      firstInvalid = firstInvalid || 'input[name="gender"]';
    }
    const digits = phone.replace(/[\s().+-]/g, '');
    if (digits.length < 9 || digits.length > 15 || !/^\d+$/.test(digits)) {
      setFieldError('evpPhone', 'errEvpPhone', 'Số điện thoại không hợp lệ (9–15 chữ số).');
      firstInvalid = firstInvalid || '#evpPhone';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setFieldError('evpEmail', 'errEvpEmail', 'Vui lòng nhập địa chỉ email hợp lệ.');
      firstInvalid = firstInvalid || '#evpEmail';
    }
    if (!participant_type) {
      setFieldError('evpParticipantType', 'errEvpType', 'Vui lòng chọn đối tượng tham gia.');
      firstInvalid = firstInvalid || '#evpParticipantType';
    }
    if (organization.length < 2) {
      setFieldError('evpOrganization', 'errEvpOrg', 'Vui lòng nhập tên cơ quan, trường hoặc doanh nghiệp.');
      firstInvalid = firstInvalid || '#evpOrganization';
    }

    if (firstInvalid) {
      const target = form.querySelector(firstInvalid);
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

    const btn = document.getElementById('evpSubmitBtn');
    const origHtml = btn ? btn.innerHTML : '';
    isSubmittingEvent = true;
    if (btn) {
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
      btn.textContent = 'Đang xác nhận đăng ký...';
    }

    let savedReg = null;
    let backendSynced = false;
    let guideText =
      'Thông tin đăng ký tham dự của bạn đã được ghi nhận. Vui lòng lưu lại mã đăng ký và xuất trình tại bàn đón tiếp khi đến tham dự sự kiện.';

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
        backendSynced = true;
        const ed = data.emailDelivery || {};
        if (ed.smtpConfigured && ed.attendee && ed.attendee.status === 'SENT') {
          guideText =
            'Đã lưu đăng ký trên hệ thống CASIC và gửi email xác nhận kèm mã đăng ký tới ' +
            email +
            '. Vui lòng xuất trình mã khi check-in sự kiện.';
        }
      } catch (err) {
        if (err && err.message && !/Failed to fetch|NetworkError|Load failed/i.test(err.message)) {
          const alertBox = document.getElementById('evpFormAlert');
          if (alertBox) {
            alertBox.textContent = err.message;
            alertBox.hidden = false;
          }
          isSubmittingEvent = false;
          if (btn) {
            btn.disabled = false;
            btn.setAttribute('aria-busy', 'false');
            btn.innerHTML = origHtml;
          }
          return;
        }
      }
    }

    // Redirect cleanly to dedicated Booking Success confirmation page with unified CASIC receipt
    const receiptApi = window.CASIC_BOOKING_RECEIPT;
    if (receiptApi && typeof receiptApi.saveReceipt === 'function') {
      try {
        // Resolve event ISO date if event exists in CASIC_EVENTS seed
        let eventIsoDate = '';
        if (payload.event_slug && window.CASIC_EVENTS && Array.isArray(window.CASIC_EVENTS.SEED_EVENTS)) {
          const matchedSeed = window.CASIC_EVENTS.SEED_EVENTS.find(function (ev) {
            return ev.slug === payload.event_slug;
          });
          if (matchedSeed && matchedSeed.start_date) {
            eventIsoDate = String(matchedSeed.start_date).slice(0, 10);
          }
        }
        if (!eventIsoDate) {
          eventIsoDate = receiptApi.extractIsoDate(payload.event_time);
        }

        const savedReceipt = receiptApi.saveReceipt({
          code: backendSynced && savedReg && savedReg.registration_code ? savedReg.registration_code : '',
          serviceType: 'event',
          serviceLabel: 'Đăng ký sự kiện',
          customer: {
            fullName: payload.full_name,
            phone: payload.phone,
            email: payload.email,
            organization: payload.organization,
            gender: payload.gender,
            participantType: payload.participant_type
          },
          schedule: {
            date: eventIsoDate,
            dateDisplay: payload.event_time,
            startTime: '',
            endTime: '',
            timeDisplay: ''
          },
          location: {
            facilityName: '',
            roomName: '',
            address: payload.event_location,
            mode: 'onsite',
            modeLabel: 'Trực tiếp tại địa điểm tổ chức'
          },
          details: {
            eventTitle: payload.event_title,
            eventCategory: payload.event_category,
            organizer: payload.event_organizer
          },
          sourcePage: 'dang-ky-su-kien.html',
          backendSynced: backendSynced,
          apiEndpoint: '/api/events/register'
        });

        if (!backendSynced) {
          savedReg = saveLocalRegistration(payload, savedReceipt.code);
          if (window.CASIC_FRONTEND_EVENTS && typeof window.CASIC_FRONTEND_EVENTS.recordPublicRegistration === 'function') {
            window.CASIC_FRONTEND_EVENTS.recordPublicRegistration({
              code: savedReceipt.code,
              userId: (savedReg && savedReg.userId) || null,
              eventId: (currentEvent && currentEvent.eventId) || '',
              eventSlug: payload.event_slug,
              eventTitle: payload.event_title,
              fullName: payload.full_name,
              email: payload.email,
              phone: payload.phone,
              unit: payload.organization
            });
          }
        }

        window.location.href = receiptApi.buildSuccessUrl(savedReceipt.code);
        return;
      } catch (_) {
        // Fall through to legacy local render only if receipt storage fails unexpectedly
      }
    }

    if (!savedReg) {
      savedReg = saveLocalRegistration(payload);
    }

    isSubmittingEvent = false;
    if (btn) {
      btn.disabled = false;
      btn.setAttribute('aria-busy', 'false');
      btn.innerHTML = origHtml;
    }

    pushEventBellNotification(savedReg);
    renderSuccessView(savedReg, guideText);
  }

  // Boot
  const ctx = resolveEventContext();
  applyEventInfo(ctx.eventInfo, ctx.backUrl);

  const formEl = document.getElementById('evpRegForm');
  if (formEl) {
    formEl.addEventListener('submit', handleFormSubmit);
    formEl.querySelectorAll('.evp-input, .evp-select').forEach(function (inp) {
      inp.addEventListener('input', function () {
        inp.classList.remove('is-invalid');
        inp.removeAttribute('aria-invalid');
        const err = inp.closest('.evp-field') && inp.closest('.evp-field').querySelector('.evp-err');
        if (err) err.textContent = '';
      });
    });
    formEl.querySelectorAll('input[name="gender"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        const err = document.getElementById('errEvpGender');
        if (err) err.textContent = '';
      });
    });
  }

  const copyBtn = document.getElementById('evpCopyCodeBtn');
  if (copyBtn) copyBtn.addEventListener('click', copyRegistrationCode);

  const moreBtn = document.getElementById('evpRegisterMoreBtn');
  if (moreBtn) moreBtn.addEventListener('click', resetToFormView);
})();
