/* ==========================================================================
   CASIC.VN — Trang 2: Event Detail & Registration Form Controller
   Route: /su-kien/{slug} (Node Server) | su-kien.html?slug={slug} (Static)
   - Renders Hero + 3 Info Cards + Large Poster + 3 Detail Cards (Intro,
     Timeline Agenda, Venue/Map) + Sticky Hard-Shadow RegistrationForm +
     Organizer Dark Card + 3 Related Events + Mobile Sticky CTA Bar
   - Handles CSRF token, Honeypot, Client+Server Validation, Duplicate Block,
     .ics Calendar Export, Auto-Prefill Profile & Redirect to E-Ticket Page
   ========================================================================== */
(function () {
  'use strict';

  const EV = window.CASIC_EVENTS;
  const UI = window.CASIC_UI;
  if (!EV || !UI) return;

  const USER_PROFILE_KEY = 'casic_user_profile_v1';

  const el = {
    heroInner: document.getElementById('eventDetailHeroInner'),
    mainCol: document.getElementById('eventMainCol'),
    sidebarCol: document.getElementById('eventSidebarCol'),
    relatedHeader: document.getElementById('relatedEventsHeader'),
    relatedGrid: document.getElementById('relatedEventsGrid'),
    mobileBar: document.getElementById('eventMobileBar'),
    mobileBarTitle: document.getElementById('eventMobileBarTitle'),
    mobileBarBtn: document.getElementById('eventMobileBarBtn')
  };

  function resolveSlug() {
    const m = (window.location.pathname || '').match(/\/su-kien\/([a-z0-9-]+)\/?$/i);
    if (m && m[1]) return decodeURIComponent(m[1]);
    try {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get('slug')) return qs.get('slug').trim();
    } catch (_) { }
    return 'mekong-innotech-2026';
  }

  function loadUserPrefill() {
    // Supports authenticated profile injected on window OR previously saved profile
    if (window.CASIC_USER_PROFILE && typeof window.CASIC_USER_PROFILE === 'object') {
      return window.CASIC_USER_PROFILE;
    }
    try {
      const raw = localStorage.getItem(USER_PROFILE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveUserPrefill(profile) {
    try {
      localStorage.setItem(USER_PROFILE_KEY, JSON.stringify({
        full_name: profile.full_name || '',
        email: profile.email || '',
        phone: profile.phone || '',
        organization: profile.organization || '',
        role: profile.role || 'Startup'
      }));
    } catch (_) { }
  }

  function highlightLastToken(title) {
    const clean = String(title || '').trim();
    const parts = clean.split(/\s+/);
    if (parts.length <= 1) return UI.esc(clean);
    const last = parts.pop();
    return UI.esc(parts.join(' ')) + ' <span>' + UI.esc(last) + '</span>';
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
  }

  function isValidVietnamPhone(phone) {
    const clean = String(phone || '').replace(/[\s().-]/g, '');
    return /^(0|\+?84)(3|5|7|8|9)\d{8}$/.test(clean) || /^(0|\+?84)2\d{8,9}$/.test(clean);
  }

  function generateLocalTicketCode() {
    const alpha = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let s = '';
    const arr = new Uint8Array(8);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < 8; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    for (let i = 0; i < 8; i++) s += alpha[arr[i] % alpha.length];
    return 'CASIC-' + s.slice(0, 4) + '-' + s.slice(4, 8);
  }

  function renderPage(event, related) {
    const status = EV.computeEventStatus(event);
    const span = EV.getDaySpanLabel(event);
    const newsHref = EV.buildNewsPortalHref();
    const coverSrc = UI.resolveAsset(event.cover_image);
    const mediaKeyAttr = event.cover_media_key ? (' data-media-key="' + UI.esc(event.cover_media_key) + '"') : '';
    const hasVisual = Boolean(coverSrc || event.cover_media_key);
    const posterSrc = coverSrc || 'image/hubs/05-casic-complex.png';

    // Client-side SEO update (complements server-side meta injection)
    document.title = (event.short_title || event.title) + ' — Sự kiện CASIC.VN';
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && event.summary) metaDesc.setAttribute('content', event.summary);

    const registerHeroBtn = status.canRegister
      ? '<a class="ed-btn ed-btn--brand" href="#dang-ky" id="heroScrollRegBtn"><span>ĐĂNG KÝ NGAY</span>' + UI.ICONS.arrowDown + '</a>'
      : '<button type="button" class="ed-btn ed-btn--disabled" disabled title="' + UI.esc(status.disabledReason) + '"><span>' + UI.esc(status.ctaLabel) + '</span></button>';

    const dayCountText = span.dayCount > 1 ? span.dayCount + ' ngày sự kiện' : '01 ngày sự kiện';

    // 1. HERO
    if (el.heroInner) {
      el.heroInner.innerHTML =
        '<nav class="ed-breadcrumb" aria-label="Điều hướng đường dẫn">' +
        '  <a href="' + UI.esc(UI.resolveAsset('index.html')) + '">Trang chủ</a>' +
        '  <span aria-hidden="true">/</span>' +
        '  <a href="' + UI.esc(newsHref) + '">Tin tức &amp; Sự kiện</a>' +
        '  <span aria-hidden="true">/</span>' +
        '  <span class="ed-breadcrumb__current" aria-current="page">' + UI.esc(event.short_title || event.title) + '</span>' +
        '</nav>' +
        '<div class="ev-hero__grid">' +
        '  <div>' +
        '    <div class="ev-hero__badges">' +
        '      <a class="ev-back-pill" href="' + UI.esc(newsHref) + '">' + UI.ICONS.arrowLeft + '<span>Tất cả sự kiện</span></a>' +
        UI.StatusBadge(event, { status: status }) +
        '      <span class="ev-type-badge">' + UI.esc(event.type || 'Sự kiện') + '</span>' +
        '    </div>' +
        '    <h1 class="ev-hero__title" id="eventHeroTitle">' + highlightLastToken(event.short_title || event.title) + '</h1>' +
        '    <p class="ev-hero__summary">' + UI.esc(event.summary) + '</p>' +
        '    <div class="ev-hero__actions">' +
        registerHeroBtn +
        '      <a class="ed-btn ed-btn--outline-ink" href="#chuong-trinh"><span>Xem chương trình</span></a>' +
        '    </div>' +
        '    <div class="ev-hero__info-grid">' +
        '      <div class="ev-info-box">' +
        '        <span class="ev-info-box__lbl">THỜI GIAN</span>' +
        '        <strong class="ev-info-box__val">' + UI.esc(EV.formatDateRangeVN(event)) + '</strong>' +
        '        <span class="ev-info-box__sub">' + UI.esc(dayCountText) + '</span>' +
        '      </div>' +
        '      <div class="ev-info-box">' +
        '        <span class="ev-info-box__lbl">ĐỊA ĐIỂM</span>' +
        '        <strong class="ev-info-box__val">' + UI.esc(event.venue_name || '[Cập nhật]') + '</strong>' +
        '        <span class="ev-info-box__sub">TP. Cần Thơ</span>' +
        '      </div>' +
        '      <div class="ev-info-box">' +
        '        <span class="ev-info-box__lbl">QUY MÔ</span>' +
        '        <strong class="ev-info-box__val">' + UI.esc(event.scale_label || (event.capacity ? event.capacity + ' đại biểu' : '[Cập nhật]')) + '</strong>' +
        '        <span class="ev-info-box__sub">' + UI.esc(event.scale_note || 'Hệ sinh thái ĐMST') + '</span>' +
        '      </div>' +
        '    </div>' +
        '  </div>' +
        '  <div class="ev-hero__poster' + (hasVisual ? ' ev-hero__poster--has-img' : '') + '" aria-label="Poster sự kiện ' + UI.esc(event.title) + '">' +
        (hasVisual ? '<img class="ev-hero__poster-img" src="' + UI.esc(posterSrc) + '"' + mediaKeyAttr + ' alt="' + UI.esc(event.title) + '" width="640" height="440" fetchpriority="high" onerror="this.style.display=\'none\';this.parentElement.classList.remove(\'ev-hero__poster--has-img\');">' : '') +
        '    <div class="ev-poster__rings" aria-hidden="true"></div>' +
        '    <div class="ev-poster__visual-top">' +
        '      <span class="ev-poster__type-pill">' + UI.esc(status.canRegister ? 'SỰ KIỆN · ĐĂNG KÝ MỞ' : status.label.toUpperCase()) + '</span>' +
        '      <span class="ev-type-badge">' + UI.esc(event.mode === 'hybrid' ? 'Trực tiếp & Online' : (event.mode === 'online' ? 'Trực tuyến' : 'Trực tiếp')) + '</span>' +
        '    </div>' +
        '    <div class="ev-poster__days" aria-hidden="true">' +
        '      <span>' + UI.esc(span.bigTop) + '</span>' +
        (span.bigBottom ? '      <span>' + UI.esc(span.bigBottom) + '</span>' : '') +
        '    </div>' +
        '    <div class="ev-poster__visual-foot">' +
        '      <span class="ev-poster__month-stamp">' + UI.esc(coverSrc ? (EV.formatDateRangeVN(event) + ' · CẦN THƠ') : (span.monthYear + ' · CẦN THƠ')) + '</span>' +
        '      <span class="ev-poster__year-stamp">' + UI.esc(span.stubYear || '2026') + '</span>' +
        '    </div>' +
        '  </div>' +
        '</div>';
    }

    // 2. LEFT COLUMN (3 White 32px Cards: Intro + Timeline Agenda + Venue/Map)
    if (el.mainCol) {
      const tagsHtml = Array.isArray(event.tags) && event.tags.length > 0
        ? '<div class="ev-tags-row"><span class="ev-tags-row__lbl">Chủ đề và lĩnh vực:</span>' +
        event.tags.map(function (t) { return '<span class="ev-tag">#' + UI.esc(t) + '</span>'; }).join('') +
        '</div>'
        : '';

      const agenda = Array.isArray(event.agenda) && event.agenda.length > 0 ? event.agenda : [];
      const scheduleDays = Array.isArray(event.scheduleDays)
        ? event.scheduleDays.filter(function (day) {
            return day && day.date && Array.isArray(day.activities) && day.activities.length > 0;
          })
        : [];
      const agendaTitle = scheduleDays.length > 1
        ? 'Chương trình ' + scheduleDays.length + ' ngày'
        : (agenda.length > 1 ? 'Chương trình ' + agenda.length + ' ngày' : 'Lịch trình chương trình');
      const timelineHtml = scheduleDays.length > 0
        ? '<div class="ev-timeline ev-timeline--schedule">' +
          scheduleDays.map(function (day, dayIndex) {
            const dateParts = String(day.date || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
            const validDate = Boolean(dateParts);
            const dayNum = validDate ? dateParts[3] : '--';
            const monthNum = validDate ? dateParts[2] : '--';
            const yearNum = validDate ? dateParts[1] : '';
            const monthLabel = validDate ? ('THÁNG ' + monthNum) : 'LỊCH';
            const dateLabel = validDate
              ? ('NGÀY ' + (dayIndex + 1) + ' – ' + dayNum + '/' + monthNum + '/' + yearNum)
              : ('NGÀY ' + (dayIndex + 1));
            const activities = (Array.isArray(day.activities) ? day.activities.slice() : []).sort(function (a, b) {
              return String(a.startTime || '').localeCompare(String(b.startTime || ''));
            });
            const activityHtml = activities.length
              ? activities.map(function (activity, activityIndex) {
                  return (
                    '<div class="ev-timeline__activity">' +
                    '  <span class="ev-timeline__activity-time">' + UI.esc(activity.startTime || '') + (activity.endTime ? ' – ' + UI.esc(activity.endTime) : '') + '</span>' +
                    '  <div><strong>' + UI.esc(activity.name || ('Hoạt động ' + (activityIndex + 1))) + '</strong>' +
                    (activity.description ? '<p>' + UI.esc(activity.description) + '</p>' : '') +
                    (activity.location ? '<span class="ev-timeline__activity-location">' + UI.esc(activity.location) + '</span>' : '') +
                    '  </div>' +
                    '</div>'
                  );
                }).join('')
              : '<p class="ev-timeline__desc">Chưa cập nhật hoạt động.</p>';
            return (
              '<div class="ev-timeline__item ev-timeline__item--schedule">' +
              '  <div class="ev-timeline__day"><strong>' + dayNum + '</strong><span>' + monthLabel + '</span></div>' +
              '  <div><span class="ev-timeline__phase">' + UI.esc(dateLabel) + '</span>' +
              '    <h3 class="ev-timeline__title">Chương trình ngày ' + (dayIndex + 1) + '</h3>' +
              '    <div class="ev-timeline__activities">' + activityHtml + '</div>' +
              '  </div>' +
              '</div>'
            );
          }).join('') +
        '</div>'
        : agenda.length > 0
        ? '<div class="ev-timeline">' +
        agenda.map(function (item) {
          return (
            '<div class="ev-timeline__item">' +
            '  <div class="ev-timeline__day">' +
            '    <strong>' + UI.esc(item.day_num || '--') + '</strong>' +
            '    <span>' + UI.esc(item.month_label || 'LỊCH') + '</span>' +
            '  </div>' +
            '  <div>' +
            '    <span class="ev-timeline__phase">' + UI.esc(item.phase || '') + '</span>' +
            '    <h3 class="ev-timeline__title">' + UI.esc(item.title || '[Cập nhật nội dung chương trình]') + '</h3>' +
            '    <p class="ev-timeline__desc">' + UI.esc(item.desc || '[Cập nhật mô tả]') + '</p>' +
            '  </div>' +
            '</div>'
          );
        }).join('') +
        '</div>'
        : '';

      const timelineArticle = timelineHtml
        ? '<article class="ev-card" id="chuong-trinh">' +
          '  <span class="ed-eyebrow"><span class="ed-eyebrow__bar" aria-hidden="true"></span><span>LỊCH TRÌNH</span></span>' +
          '  <h2 class="ev-card__heading">' + UI.esc(agendaTitle) + '</h2>' +
          timelineHtml +
          '</article>'
        : '';

      const mapBtn = event.map_url
        ? '<a class="ed-btn ed-btn--ink ed-btn--sm" href="' + UI.esc(event.map_url) + '" target="_blank" rel="noopener noreferrer" style="margin-top: 1rem;"><span>Xem trên Google Maps</span>' + UI.ICONS.external + '</a>'
        : '';

      el.mainCol.innerHTML =
        '<article class="ev-card">' +
        '  <span class="ed-eyebrow"><span class="ed-eyebrow__bar" aria-hidden="true"></span><span>TÓM TẮT SỰ KIỆN</span></span>' +
        '  <h2 class="ev-card__heading">Giới thiệu chương trình</h2>' +
        '  <p class="ev-card__prose">' + UI.esc(event.description || event.summary || '[Cập nhật]') + '</p>' +
        tagsHtml +
        '</article>' +
        timelineArticle +

        '<article class="ev-card" id="dia-diem">' +
        '  <div class="ev-venue-grid">' +
        '    <div>' +
        '      <span class="ed-eyebrow"><span class="ed-eyebrow__bar" aria-hidden="true"></span><span>ĐỊA ĐIỂM</span></span>' +
        '      <h2 class="ev-card__heading">' + UI.esc(event.venue_name || '[Cập nhật]') + '</h2>' +
        '      <p class="ev-card__prose">' + UI.esc(event.venue_address || '') + (event.venue_note ? ' — ' + UI.esc(event.venue_note) : '') + '</p>' +
        mapBtn +
        '    </div>' +
        '    <div class="ev-venue-map" aria-label="Minh họa vị trí ' + UI.esc(event.venue_name || 'TP. Cần Thơ') + '">' +
        '      <div class="ev-venue-map__pin" aria-hidden="true"></div>' +
        '      <span class="ev-venue-map__caption">' + UI.esc(event.venue_name || 'TP. Cần Thơ') + '</span>' +
        '    </div>' +
        '  </div>' +
        '</article>';
    }

    // 3. RIGHT STICKY SIDEBAR (RegistrationForm + Dark Organizer Card)
    if (el.sidebarCol) {
      const prefill = loadUserPrefill();
      const orgCardHtml =
        '<div class="ev-org-card" aria-label="Thông tin đơn vị tổ chức">' +
        '  <span class="ev-org-card__eyebrow">ĐƠN VỊ TỔ CHỨC</span>' +
        '  <h3 class="ev-org-card__name">' + UI.esc(event.organizer || 'Sở KH&CN TP. Cần Thơ') + '</h3>' +
        (event.co_organizer ? '<p class="ev-org-card__co">' + UI.esc(event.co_organizer) + '</p>' : '') +
        '  <div class="ev-org-card__contact">' +
        '    <span>Hỗ trợ: <a href="tel:' + UI.esc(String(event.support_phone || '02923824031').replace(/\s+/g, '')) + '">' + UI.esc(event.support_phone || '02923 824 031') + '</a></span>' +
        '    <span>Email: <a href="mailto:' + UI.esc(event.support_email || 'casic@cantho.gov.vn') + '">' + UI.esc(event.support_email || 'casic@cantho.gov.vn') + '</a></span>' +
        '  </div>' +
        '</div>';

      el.sidebarCol.innerHTML = UI.RegistrationForm(event, { prefill: prefill }) + orgCardHtml;
    }

    // 4. RELATED EVENTS (3 Horizontal EventCards)
    if (el.relatedHeader) {
      el.relatedHeader.innerHTML = UI.SectionHeading({
        id: 'relatedEventsHeading',
        eyebrow: 'CÓ THỂ BẠN QUAN TÂM',
        title: 'SỰ KIỆN LIÊN QUAN',
        accentText: 'LIÊN QUAN',
        accentStyle: 'brand'
      });
    }
    if (el.relatedGrid) {
      el.relatedGrid.innerHTML = (related || []).slice(0, 3).map(function (r) {
        return UI.EventCard(r);
      }).join('');
    }

    // 5. Bind .ics button, mobile sticky bar & form logic
    const icsBtn = document.getElementById('heroAddIcsBtn');
    if (icsBtn) {
      icsBtn.addEventListener('click', function () {
        EV.downloadIcsFile(event);
      });
    }

    const scrollRegBtn = document.getElementById('heroScrollRegBtn');
    if (scrollRegBtn) {
      scrollRegBtn.addEventListener('click', function (e) {
        e.preventDefault();
        scrollToRegistrationForm();
      });
    }

    setupMobileBar(event, status);
    setupRegistrationForm(event, status);

    if (window.location.hash === '#dang-ky') {
      setTimeout(scrollToRegistrationForm, 180);
    }
  }

  function scrollToRegistrationForm() {
    const target = document.getElementById('dang-ky');
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const firstInput = document.getElementById('evFullName');
    if (firstInput) setTimeout(function () { firstInput.focus({ preventScroll: true }); }, 450);
  }

  function setupMobileBar(event, status) {
    if (!el.mobileBar) return;
    if (!status.canRegister) {
      el.mobileBar.hidden = true;
      document.body.classList.remove('has-ev-mobile-bar');
      return;
    }
    if (el.mobileBarTitle) el.mobileBarTitle.textContent = event.short_title || event.title;
    el.mobileBar.hidden = false;
    document.body.classList.add('has-ev-mobile-bar');

    if (el.mobileBarBtn) {
      el.mobileBarBtn.addEventListener('click', function (e) {
        e.preventDefault();
        scrollToRegistrationForm();
      });
    }

    const formBox = document.getElementById('dang-ky');
    if (formBox && typeof IntersectionObserver !== 'undefined') {
      const obs = new IntersectionObserver(function (entries) {
        const visible = entries[0] && entries[0].isIntersecting;
        el.mobileBar.hidden = Boolean(visible);
      }, { threshold: 0.18 });
      obs.observe(formBox);
    }
  }

  async function fetchCsrfToken() {
    if (!EV.isNodeBackendMode()) return '';
    try {
      const res = await fetch('/api/csrf-token', { credentials: 'same-origin', cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        return data && data.csrfToken ? data.csrfToken : '';
      }
    } catch (_) { }
    return '';
  }

  async function setupRegistrationForm(event, status) {
    if (!status.canRegister) return;
    const form = document.getElementById('eventRegistrationForm');
    if (!form) return;

    const csrfInput = document.getElementById('evCsrfToken');
    const alertBox = document.getElementById('evFormAlert');
    const submitBtn = document.getElementById('evSubmitBtn');

    // Fetch fresh CSRF token when running on Node backend
    if (csrfInput && EV.isNodeBackendMode()) {
      const tok = await fetchCsrfToken();
      if (tok) csrfInput.value = tok;
    }

    function clearErrors() {
      if (alertBox) {
        alertBox.hidden = true;
        alertBox.textContent = '';
      }
      form.querySelectorAll('.is-invalid').forEach(function (inp) {
        inp.classList.remove('is-invalid');
        inp.removeAttribute('aria-invalid');
      });
      form.querySelectorAll('.ev-err').forEach(function (span) {
        span.textContent = '';
      });
    }

    function showFieldErrors(fieldErrors, topMessage) {
      let firstBad = null;
      const inputMap = {
        full_name: 'evFullName',
        email: 'evEmail',
        phone: 'evPhone',
        organization: 'evOrg',
        consent: 'evConsent'
      };
      Object.keys(fieldErrors || {}).forEach(function (field) {
        const errSpan = document.getElementById('err_' + field);
        if (errSpan) errSpan.textContent = fieldErrors[field];
        const inpId = inputMap[field];
        const inp = inpId ? document.getElementById(inpId) : null;
        if (inp) {
          inp.classList.add('is-invalid');
          inp.setAttribute('aria-invalid', 'true');
          if (!firstBad) firstBad = inp;
        }
      });
      if (topMessage && alertBox) {
        alertBox.textContent = topMessage;
        alertBox.hidden = false;
      }
      if (firstBad) firstBad.focus();
    }

    // Clear individual error as user types/changes
    form.addEventListener('input', function (e) {
      const target = e.target;
      if (!target || !target.name) return;
      target.classList.remove('is-invalid');
      target.removeAttribute('aria-invalid');
      const errEl = document.getElementById('err_' + target.name);
      if (errEl) errEl.textContent = '';
    });
    form.addEventListener('change', function (e) {
      const target = e.target;
      if (!target || !target.name) return;
      const errEl = document.getElementById('err_' + target.name);
      if (errEl) errEl.textContent = '';
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearErrors();

      const fullName = (document.getElementById('evFullName').value || '').trim();
      const email = (document.getElementById('evEmail').value || '').trim();
      const phone = (document.getElementById('evPhone').value || '').trim();
      const organization = (document.getElementById('evOrg').value || '').trim();
      const note = (document.getElementById('evNote').value || '').trim();
      const roleRadio = form.querySelector('input[name="role"]:checked');
      const role = roleRadio ? roleRadio.value : 'Khác';
      const attendDays = Array.from(form.querySelectorAll('input[name="attend_days"]:checked')).map(function (c) {
        return c.value;
      });
      const consent = Boolean(document.getElementById('evConsent').checked);
      const hpWebsite = (document.getElementById('evHpWebsite').value || '').trim();

      // Client-side validation (preserves user inputs cleanly!)
      const fieldErrors = {};
      if (!fullName || fullName.length < 2) {
        fieldErrors.full_name = 'Vui lòng nhập họ và tên đầy đủ (tối thiểu 2 ký tự).';
      }
      if (!isValidEmail(email)) {
        fieldErrors.email = 'Vui lòng nhập địa chỉ email hợp lệ (ví dụ: ban@email.com).';
      }
      if (!isValidVietnamPhone(phone)) {
        fieldErrors.phone = 'Số điện thoại Việt Nam không hợp lệ (ví dụ: 0912345678).';
      }
      if (attendDays.length === 0) {
        fieldErrors.attend_days = 'Vui lòng chọn ít nhất 01 ngày tham dự sự kiện.';
      }
      if (!consent) {
        fieldErrors.consent = 'Vui lòng tích đồng ý để CASIC gửi vé điện tử và thông tin sự kiện.';
      }

      if (Object.keys(fieldErrors).length > 0) {
        showFieldErrors(fieldErrors, 'Vui lòng kiểm tra lại các thông tin bắt buộc được đánh dấu bên dưới.');
        return;
      }

      const payload = {
        full_name: fullName,
        email: email,
        phone: phone,
        organization: organization,
        role: role,
        attend_days: attendDays,
        note: note,
        consent: consent,
        website_url: hpWebsite,
        csrf_token: csrfInput ? csrfInput.value : ''
      };

      submitBtn.disabled = true;
      const origHtml = submitBtn.innerHTML;
      submitBtn.innerHTML = '<span>Đang xử lý đăng ký...</span>';

      try {
        let savedTicket = null;
        let redirectUrl = '';

        if (EV.isNodeBackendMode()) {
          if (!payload.csrf_token) {
            payload.csrf_token = await fetchCsrfToken();
            if (csrfInput) csrfInput.value = payload.csrf_token;
          }
          const res = await fetch('/api/events/' + encodeURIComponent(event.slug) + '/register', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
              'Content-Type': 'application/json',
              'X-CSRF-Token': payload.csrf_token || ''
            },
            body: JSON.stringify(payload)
          });
          const data = await res.json().catch(function () { return {}; });
          if (!res.ok || !data.ok) {
            showFieldErrors(data.fieldErrors || {}, data.error || 'Không thể hoàn tất đăng ký. Vui lòng thử lại.');
            return;
          }
          savedTicket = data.ticket;
          redirectUrl = data.redirectUrl || EV.buildTicketSuccessHref(event.slug, savedTicket.ticket_code);
          // Store email delivery note in sessionStorage so Page 3 displays truthful status
          try {
            sessionStorage.setItem('casic_last_ticket_email_' + savedTicket.ticket_code, JSON.stringify(data.emailDelivery || {}));
          } catch (_) { }
          EV.saveLocalTicket(Object.assign({}, savedTicket, { _localOnly: false }));
        } else {
          // Strict registration status guard: block hidden / inactive / ended events
          if (window.CASIC_FRONTEND_EVENTS && typeof window.CASIC_FRONTEND_EVENTS.checkCanRegister === 'function') {
            const regGuard = window.CASIC_FRONTEND_EVENTS.checkCanRegister(event.adminId || event.slug);
            if (!regGuard.ok) {
              showFieldErrors({}, regGuard.reason || 'Sự kiện hiện không tiếp nhận đăng ký.');
              return;
            }
          }
          // Static Live Server fallback (127.0.0.1:5500) with duplicate check
          const existing = EV.getLocalTickets().find(function (t) {
            return t.event_slug === event.slug && String(t.email || '').toLowerCase() === email.toLowerCase();
          });
          if (existing) {
            showFieldErrors(
              { email: 'Email này đã đăng ký sự kiện này trước đó (mã vé ' + existing.ticket_code + ').' },
              'Email ' + email + ' đã đăng ký sự kiện này trước đó.'
            );
            return;
          }
          const code = generateLocalTicketCode();
          savedTicket = Object.assign({}, payload, {
            event_id: event.adminId || event.id || '',
            event_slug: event.slug,
            event_title: event.title,
            ticket_code: code,
            created_at: new Date().toISOString(),
            _localOnly: true
          });
          EV.saveLocalTicket(savedTicket);
          if (window.CASIC_FRONTEND_EVENTS && typeof window.CASIC_FRONTEND_EVENTS.recordPublicRegistration === 'function') {
            window.CASIC_FRONTEND_EVENTS.recordPublicRegistration({
              code: code,
              eventId: event.adminId || '',
              eventSlug: event.slug,
              eventTitle: event.title,
              fullName: payload.full_name,
              email: payload.email,
              phone: payload.phone,
              unit: payload.organization
            });
          }
          redirectUrl = EV.buildTicketSuccessHref(event.slug, code);
        }

        saveUserPrefill(payload);

        // Push to CASIC Notification Center bell if available
        if (window.CASIC_NOTIFICATIONS_API && typeof window.CASIC_NOTIFICATIONS_API.pushNotification === 'function') {
          try {
            window.CASIC_NOTIFICATIONS_API.pushNotification({
              id: 'ntf-ticket-' + savedTicket.ticket_code,
              category: 'su-kien',
              title: 'Vé điện tử ' + savedTicket.ticket_code + ' — ' + (event.short_title || event.title),
              summary: 'Đăng ký thành công cho ' + savedTicket.full_name + ' (' + attendDays.join(', ') + ').',
              sourceLabel: 'Vé sự kiện · CASIC',
              image: event.cover_image || 'image/news/articles/f1.png',
              href: redirectUrl,
              persist: true
            });
          } catch (_) { }
        }

        window.location.href = redirectUrl;
      } catch (err) {
        showFieldErrors({}, 'Lỗi kết nối máy chủ. Vui lòng thử lại sau ít phút.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origHtml;
      }
    });
  }

  async function init() {
    const slug = resolveSlug();
    const result = await EV.fetchEventBySlug(slug);
    if (!result || !result.event) {
      if (el.heroInner) {
        el.heroInner.innerHTML =
          '<div class="ev-card" style="text-align:center; padding:3rem;">' +
          '  <h1 class="ev-card__heading">Sự kiện không khả dụng hoặc đang tạm ẩn</h1>' +
          '  <p class="ev-card__prose">Sự kiện bạn tìm kiếm không tồn tại, đã được ẩn hoặc ngừng hoạt động bởi quản trị viên CASIC.</p>' +
          '  <div style="margin-top:1.2rem;"><a class="ed-btn ed-btn--brand" href="' + UI.esc(EV.buildNewsPortalHref()) + '">Về trang Tin tức &amp; Sự kiện</a></div>' +
          '</div>';
      }
      if (el.mainCol) el.mainCol.innerHTML = '';
      if (el.sidebarCol) el.sidebarCol.innerHTML = '';
      return;
    }
    renderPage(result.event, result.related || []);
    if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      window.CASIC_MEDIA_STORE.hydrateImages(document);
    }
  }

  init();

  if (window.CASIC_FRONTEND_EVENTS && typeof window.CASIC_FRONTEND_EVENTS.subscribe === 'function') {
    window.CASIC_FRONTEND_EVENTS.subscribe(function () {
      init();
    });
  }
})();
