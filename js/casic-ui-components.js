/* ==========================================================================
   CASIC.VN — Reusable Editorial UI Components (js/casic-ui-components.js)
   Modular renderers shared across Trang 1 (Tin tức & Sự kiện),
   Trang 2 (Chi tiết sự kiện + Đăng ký) & Trang 3 (Đăng ký thành công / Vé QR):
     1. SectionHeading   2. StatusBadge     3. EventPoster
     4. EventTicket      5. EventCard       6. NewsCard
     7. FilterTabs       8. RegistrationForm 9. ETicket
   - 100% XSS-safe escaping (esc)
   - Zero hardcoded colors: uses exclusively semantic CSS tokens
   ========================================================================== */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function resolveAsset(pathStr) {
    const p = String(pathStr || '').trim();
    if (!p) return '';
    if (/^(https?:)?\/\//i.test(p) || p.startsWith('data:') || p.startsWith('/')) return p;
    const root = (document.body && document.body.getAttribute('data-root')) || '';
    return root ? root.replace(/\/?$/, '/') + p.replace(/^\/+/, '') : p;
  }

  const ICONS = {
    arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
    arrowDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>',
    arrowLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    external: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>'
  };

  /* ------------------------------------------------------------------------
     1. SectionHeading (Eyebrow 34x3px bar + Uppercase 900 Title with accent)
     ------------------------------------------------------------------------ */
  function SectionHeading(props) {
    const p = props || {};
    const tag = p.tag || 'h2';
    const dark = p.theme === 'dark';
    const eyebrowHtml = p.eyebrow
      ? '<span class="ed-eyebrow' + (dark ? ' ed-eyebrow--dark' : '') + '"><span class="ed-eyebrow__bar" aria-hidden="true"></span><span>' + esc(p.eyebrow) + '</span></span>'
      : '';
    let titleHtml = esc(p.title || '');
    if (p.accentText) {
      const cls = p.accentStyle === 'stroke' ? 'ed-title__stroke' : 'ed-title__brand';
      titleHtml = titleHtml.replace(
        esc(p.accentText),
        '<span class="' + cls + '">' + esc(p.accentText) + '</span>'
      );
    }
    const idAttr = p.id ? ' id="' + esc(p.id) + '"' : '';
    const rightHtml = p.rightHtml ? '<div class="ed-sec-head__right">' + p.rightHtml + '</div>' : '';
    return (
      '<header class="ed-sec-head' + (dark ? ' ed-sec-head--dark' : '') + '">' +
      '  <div class="ed-sec-head__left">' +
      eyebrowHtml +
      '    <' + tag + ' class="ed-title' + (dark ? ' ed-title--dark' : '') + '"' + idAttr + '>' + titleHtml + '</' + tag + '>' +
      '  </div>' +
      rightHtml +
      '</header>'
    );
  }

  /* ------------------------------------------------------------------------
     2. StatusBadge (Computed dynamically from Event timestamps & capacity)
     ------------------------------------------------------------------------ */
  function StatusBadge(event, options) {
    const evApi = global.CASIC_EVENTS;
    const status = (options && options.status) || evApi.computeEventStatus(event);
    const dot = status.isLive ? '<span class="ed-status-badge__dot" aria-hidden="true"></span>' : '';
    return (
      '<span class="ed-status-badge ed-status-badge--' + esc(status.tone) + '">' +
      dot +
      '<span>' + esc(status.label) + '</span>' +
      '</span>'
    );
  }

  /* ------------------------------------------------------------------------
     3. EventPoster (Primary Featured Event Card on Dark --ink Stage)
     ------------------------------------------------------------------------ */
  function EventPoster(event) {
    const evApi = global.CASIC_EVENTS;
    const status = evApi.computeEventStatus(event);
    const span = evApi.getDaySpanLabel(event);
    const detailHref = evApi.buildEventDetailHref(event.slug);
    const regHref = evApi.buildEventDetailHref(event.slug, 'dang-ky');
    const coverSrc = resolveAsset(event.cover_image);

    const primaryCta = status.canRegister
      ? '<a class="ed-btn ed-btn--brand" href="' + esc(regHref) + '"><span>ĐĂNG KÝ THAM GIA</span>' + ICONS.arrowRight + '</a>'
      : '<button type="button" class="ed-btn ed-btn--disabled" disabled title="' + esc(status.disabledReason) + '"><span>' + esc(status.ctaLabel) + '</span></button>';

    const bigDaysHtml =
      '<div class="ev-poster__days" aria-hidden="true">' +
      '  <span class="ev-poster__days-row">' + esc(span.bigTop) + '</span>' +
      (span.bigBottom ? '  <span class="ev-poster__days-row">' + esc(span.bigBottom) + '</span>' : '') +
      '</div>';

    const mediaKeyAttr = event.cover_media_key ? (' data-media-key="' + esc(event.cover_media_key) + '"') : '';
    const hasVisual = Boolean(coverSrc || event.cover_media_key);
    const imgHtml = hasVisual
      ? '<img class="ev-poster__cover-img" src="' + esc(coverSrc || 'image/hubs/05-casic-complex.png') + '"' + mediaKeyAttr + ' alt="' + esc(event.title) + '" width="760" height="500" loading="lazy" onerror="this.style.display=\'none\';this.parentElement.classList.remove(\'ev-poster__visual--has-img\');">'
      : '';

    const visualCls = hasVisual ? 'ev-poster__visual ev-poster__visual--has-img' : 'ev-poster__visual';
    const footDateText = coverSrc ? evApi.formatDateRangeVN(event) : span.monthYear;

    return (
      '<article class="ev-poster">' +
      '  <div class="' + visualCls + '">' +
      imgHtml +
      '    <div class="ev-poster__rings" aria-hidden="true"></div>' +
      '    <div class="ev-poster__visual-top">' +
      '      <span class="ev-poster__type-pill">' + esc(event.type || 'Sự kiện tiêu điểm') + '</span>' +
      StatusBadge(event, { status: status }) +
      '    </div>' +
      bigDaysHtml +
      '    <div class="ev-poster__visual-foot">' +
      '      <span class="ev-poster__month-stamp">' + esc(footDateText) + '</span>' +
      '      <span class="ev-poster__year-stamp">' + esc(span.stubYear || '2026') + '</span>' +
      '    </div>' +
      '  </div>' +
      '  <div class="ev-poster__body">' +
      '    <h3 class="ev-poster__title"><a href="' + esc(detailHref) + '">' + esc(event.title) + '</a></h3>' +
      '    <p class="ev-poster__desc">' + esc(event.summary) + '</p>' +
      '    <div class="ev-poster__meta-grid">' +
      '      <div class="ev-poster__meta-box">' +
      '        <span class="ev-poster__meta-icon" aria-hidden="true">' + ICONS.calendar + '</span>' +
      '        <div>' +
      '          <span class="ev-poster__meta-lbl">THỜI GIAN</span>' +
      '          <strong class="ev-poster__meta-val">' + esc(evApi.formatDateRangeVN(event)) + '</strong>' +
      '        </div>' +
      '      </div>' +
      '      <div class="ev-poster__meta-box">' +
      '        <span class="ev-poster__meta-icon" aria-hidden="true">' + ICONS.pin + '</span>' +
      '        <div>' +
      '          <span class="ev-poster__meta-lbl">ĐỊA ĐIỂM</span>' +
      '          <strong class="ev-poster__meta-val">' + esc(event.venue_name || '[Cập nhật]') + '</strong>' +
      '        </div>' +
      '      </div>' +
      '    </div>' +
      '    <div class="ev-poster__actions">' +
      primaryCta +
      '      <a class="ed-btn ed-btn--outline-ink" href="' + esc(detailHref) + '"><span>XEM CHI TIẾT</span></a>' +
      '    </div>' +
      '  </div>' +
      '</article>'
    );
  }

  /* ------------------------------------------------------------------------
     4. EventTicket (Perforated Ticket Stub Card inside Dark --ink Stage)
     ------------------------------------------------------------------------ */
  function EventTicket(event) {
    const evApi = global.CASIC_EVENTS;
    const status = evApi.computeEventStatus(event);
    const span = evApi.getDaySpanLabel(event);
    const detailHref = evApi.buildEventDetailHref(event.slug);
    const regHref = evApi.buildEventDetailHref(event.slug, 'dang-ky');

    const ctaHtml = status.canRegister
      ? '<a class="ev-ticket__cta" href="' + esc(regHref) + '"><span>' + esc(status.ctaLabel) + '</span>' + ICONS.arrowRight + '</a>'
      : '<button type="button" class="ev-ticket__cta ev-ticket__cta--disabled" disabled title="' + esc(status.disabledReason) + '"><span>' + esc(status.ctaLabel) + '</span></button>';

    return (
      '<article class="ev-ticket ev-ticket--' + esc(status.tone) + '">' +
      '  <div class="ev-ticket__stub" aria-label="Ngày tổ chức ' + esc(evApi.formatDateRangeVN(event)) + '">' +
      '    <strong class="ev-ticket__day">' + esc(span.stubDay) + '</strong>' +
      '    <span class="ev-ticket__month">' + esc(span.stubMonth) + '</span>' +
      '    <span class="ev-ticket__year">' + esc(span.stubYear) + '</span>' +
      '  </div>' +
      '  <div class="ev-ticket__perf" aria-hidden="true"></div>' +
      '  <div class="ev-ticket__main">' +
      '    <div class="ev-ticket__top">' +
      '      <span class="ev-ticket__type">' + esc(event.type || 'Sự kiện') + '</span>' +
      StatusBadge(event, { status: status }) +
      '    </div>' +
      '    <h3 class="ev-ticket__title"><a href="' + esc(detailHref) + '">' + esc(event.title) + '</a></h3>' +
      '    <div class="ev-ticket__meta">' +
      '      <span>' + ICONS.clock + '<span>' + esc(evApi.formatTimeRangeVN(event)) + '</span></span>' +
      '      <span>' + ICONS.pin + '<span>' + esc(event.venue_name || '[Cập nhật]') + '</span></span>' +
      '    </div>' +
      '    <div class="ev-ticket__foot">' +
      ctaHtml +
      '      <a class="ev-ticket__detail-link" href="' + esc(detailHref) + '" aria-label="Xem chi tiết ' + esc(event.title) + '">Chi tiết</a>' +
      '    </div>' +
      '  </div>' +
      '</article>'
    );
  }

  /* ------------------------------------------------------------------------
     5. EventCard (Compact Related Event Horizontal Card on Page 2)
     ------------------------------------------------------------------------ */
  function EventCard(event) {
    const evApi = global.CASIC_EVENTS;
    const span = evApi.getDaySpanLabel(event);
    const detailHref = evApi.buildEventDetailHref(event.slug);
    return (
      '<a class="ev-rel-card" href="' + esc(detailHref) + '">' +
      '  <div class="ev-rel-card__date">' +
      '    <strong>' + esc(span.stubDay) + '</strong>' +
      '    <span>' + esc(span.stubMonth) + '</span>' +
      '  </div>' +
      '  <div class="ev-rel-card__body">' +
      '    <span class="ev-rel-card__type">' + esc(event.type || 'Sự kiện') + '</span>' +
      '    <h3 class="ev-rel-card__title">' + esc(event.title) + '</h3>' +
      '    <span class="ev-rel-card__venue">' + esc(event.venue_name || '[Cập nhật]') + '</span>' +
      '  </div>' +
      '</a>'
    );
  }

  /* ------------------------------------------------------------------------
     6. NewsCard (Spotlight Hero, Numbered 96px Trending Item, Grid Card)
     ------------------------------------------------------------------------ */
  function NewsCard(article, options) {
    const opts = options || {};
    const variant = opts.variant || 'grid';
    const badgeLabel = opts.badgeLabel || 'Tin tức CASIC';
    const imgSrc = resolveAsset(article.image);
    const mediaKeyAttr = article.imageMediaKey ? (' data-media-key="' + esc(article.imageMediaKey) + '"') : '';
    const href = resolveAsset(article.url);

    if (variant === 'spotlight-main') {
      const locHtml = article.location
        ? '<span class="ed-news-hero__loc">' + ICONS.pin + '<span>' + esc(article.location) + '</span></span>'
        : '';
      return (
        '<article class="ed-news-hero">' +
        '  <a class="ed-news-hero__media" href="' + esc(href) + '" aria-label="' + esc(article.title) + '">' +
        '    <img src="' + esc(imgSrc) + '"' + mediaKeyAttr + ' alt="' + esc(article.title) + '" width="800" height="460" fetchpriority="high" onerror="this.style.display=\'none\'">' +
        '    <span class="ed-news-hero__badge">TIN NỔI BẬT</span>' +
        locHtml +
        '  </a>' +
        '  <div class="ed-news-hero__body">' +
        '    <div class="ed-news-meta">' +
        '      <span class="ed-cat-chip">' + esc(badgeLabel) + '</span>' +
        '      <time class="ed-date-text">' + esc(article.date || '[Cập nhật]') + '</time>' +
        '    </div>' +
        '    <h3 class="ed-news-hero__title"><a href="' + esc(href) + '">' + esc(article.title) + '</a></h3>' +
        '    <p class="ed-news-hero__desc">' + esc(article.summary) + '</p>' +
        '    <div class="ed-news-hero__foot">' +
        '      <span class="ed-news-source">' + esc(article.sourceLabel || 'CASIC TP. Cần Thơ') + '</span>' +
        '      <a class="ed-btn ed-btn--brand ed-btn--sm" href="' + esc(href) + '"><span>ĐỌC BÀI VIẾT</span>' + ICONS.arrowRight + '</a>' +
        '    </div>' +
        '  </div>' +
        '</article>'
      );
    }

    if (variant === 'trending') {
      const idx = String((opts.index || 0) + 1).padStart(2, '0');
      return (
        '<article class="ed-trending-item">' +
        '  <a class="ed-trending-item__thumb" href="' + esc(href) + '" aria-label="' + esc(article.title) + '">' +
        '    <img src="' + esc(imgSrc) + '"' + mediaKeyAttr + ' alt="' + esc(article.title) + '" width="96" height="96" loading="lazy" onerror="this.style.display=\'none\'">' +
        '    <span class="ed-trending-item__num">' + idx + '</span>' +
        '  </a>' +
        '  <div class="ed-trending-item__body">' +
        '    <div class="ed-trending-item__meta">' +
        '      <span class="ed-trending-item__cat">' + esc(badgeLabel) + '</span>' +
        '      <span>·</span>' +
        '      <time>' + esc(article.date || '') + '</time>' +
        '    </div>' +
        '    <h4 class="ed-trending-item__title"><a href="' + esc(href) + '">' + esc(article.title) + '</a></h4>' +
        '  </div>' +
        '</article>'
      );
    }

    const isWide = Boolean(opts.wide);
    return (
      '<article class="ed-news-card' + (isWide ? ' ed-news-card--wide' : '') + '">' +
      '  <a class="ed-news-card__media" href="' + esc(href) + '" aria-label="' + esc(article.title) + '">' +
      '    <img src="' + esc(imgSrc) + '"' + mediaKeyAttr + ' alt="' + esc(article.title) + '" width="' + (isWide ? 760 : 420) + '" height="250" loading="lazy" onerror="this.style.display=\'none\'">' +
      '    <span class="ed-news-card__badge">' + esc(badgeLabel) + '</span>' +
      '  </a>' +
      '  <div class="ed-news-card__body">' +
      '    <time class="ed-news-card__date">' + esc(article.date || '[Cập nhật]') + '</time>' +
      '    <h3 class="ed-news-card__title"><a href="' + esc(href) + '">' + esc(article.title) + '</a></h3>' +
      (isWide && article.summary ? '    <p class="ed-news-card__desc">' + esc(article.summary) + '</p>' : '') +
      '    <div class="ed-news-card__foot">' +
      '      <span class="ed-news-card__source">' + esc(article.sourceLabel || 'CASIC TP. Cần Thơ') + '</span>' +
      '      <a class="ed-news-card__link" href="' + esc(href) + '"><span>Đọc tiếp</span>' + ICONS.arrowRight + '</a>' +
      '    </div>' +
      '  </div>' +
      '</article>'
    );
  }

  /* ------------------------------------------------------------------------
     7. FilterTabs (Category Pill Tabs with Real Counts)
     ------------------------------------------------------------------------ */
  function FilterTabs(categories, activeKey) {
    return (categories || []).map(function (cat) {
      const active = cat.key === activeKey;
      return (
        '<button type="button" role="tab" class="ed-filter-tab' + (active ? ' is-active' : '') + '"' +
        ' data-news-cat="' + esc(cat.key) + '"' +
        ' aria-selected="' + (active ? 'true' : 'false') + '">' +
        '  <span>' + esc(cat.label) + '</span>' +
        '  <span class="ed-filter-tab__count">' + Number(cat.count || 0) + '</span>' +
        '</button>'
      );
    }).join('');
  }

  /* ------------------------------------------------------------------------
     8. RegistrationForm (Hard-Shadow Sticky Form Card on Page 2)
     ------------------------------------------------------------------------ */
  function RegistrationForm(event, options) {
    const opts = options || {};
    const evApi = global.CASIC_EVENTS;
    const status = evApi.computeEventStatus(event);
    const profile = opts.prefill || {};

    if (!status.canRegister) {
      return (
        '<div class="ev-form-card ev-form-card--closed" id="dang-ky">' +
        '  <div class="ev-form-card__head">' +
        '    <h2 class="ev-form-card__title">ĐĂNG KÝ <span>THAM GIA</span></h2>' +
        StatusBadge(event, { status: status }) +
        '  </div>' +
        '  <div class="ev-closed-notice" role="status">' +
        '    <strong>' + esc(status.ctaLabel) + '</strong>' +
        '    <p>' + esc(status.disabledReason) + '</p>' +
        '    <a class="ed-btn ed-btn--outline-ink" href="' + esc(evApi.buildNewsPortalHref()) + '"><span>Xem các sự kiện khác</span>' + ICONS.arrowRight + '</a>' +
        '  </div>' +
        '</div>'
      );
    }

    const cap = typeof event.capacity === 'number' && event.capacity > 0 ? event.capacity : null;
    const regCount = typeof event.registered_count === 'number' ? event.registered_count : 0;
    const pct = cap ? Math.min(100, Math.round((regCount / cap) * 100)) : 0;
    const capacityHtml = cap
      ? '<div class="ev-capacity-box" aria-label="Tiến độ đăng ký">' +
        '  <div class="ev-capacity-box__row"><span>Đã đăng ký</span><strong>' + regCount + ' / ' + cap + ' chỗ</strong></div>' +
        '  <div class="ev-capacity-box__track"><span class="ev-capacity-box__fill" style="width:' + pct + '%"></span></div>' +
        '</div>'
      : '';

    const roles = ['Startup', 'Doanh nghiệp', 'Nhà nghiên cứu', 'Khác'];
    const selectedRole = profile.role || 'Startup';
    const rolesHtml = roles.map(function (r, idx) {
      const checked = r === selectedRole;
      return (
        '<label class="ev-role-pill">' +
        '  <input type="radio" name="role" value="' + esc(r) + '"' + (checked ? ' checked' : '') + ' id="evRole_' + idx + '">' +
        '  <span>' + esc(r) + '</span>' +
        '</label>'
      );
    }).join('');

    const agenda = Array.isArray(event.agenda) && event.agenda.length > 0
      ? event.agenda
      : [{ day_key: (event.start_at || '').slice(0, 10) || 'day-1', short_label: evApi.formatDateRangeVN(event) }];

    const daysHtml = agenda.map(function (item, idx) {
      const checked = idx === 0;
      const val = item.short_label || item.day_key;
      return (
        '<label class="ev-day-check">' +
        '  <input type="checkbox" name="attend_days" value="' + esc(val) + '"' + (checked ? ' checked' : '') + '>' +
        '  <span class="ev-day-check__box" aria-hidden="true">' + ICONS.check + '</span>' +
        '  <span class="ev-day-check__lbl">' + esc(val) + '</span>' +
        '</label>'
      );
    }).join('');

    return (
      '<div class="ev-form-card" id="dang-ky">' +
      '  <div class="ev-form-card__head">' +
      '    <h2 class="ev-form-card__title">ĐĂNG KÝ <span>THAM GIA</span></h2>' +
      '    <span class="ev-free-pill">Miễn phí</span>' +
      '  </div>' +
      '  <p class="ev-form-card__sub">Điền thông tin để nhận vé điện tử và mã QR check-in ngay sau khi xác nhận.</p>' +
      capacityHtml +
      '  <form class="ev-reg-form" id="eventRegistrationForm" novalidate>' +
      '    <div class="ev-form-alert" id="evFormAlert" role="alert" hidden></div>' +
      '    <input type="hidden" name="csrf_token" id="evCsrfToken" value="">' +
      '    <div class="ev-hp-field" aria-hidden="true">' +
      '      <label for="evHpWebsite">Website</label>' +
      '      <input type="text" id="evHpWebsite" name="website_url" tabindex="-1" autocomplete="off">' +
      '    </div>' +

      '    <div class="ev-field">' +
      '      <label class="ev-label" for="evFullName">Họ và tên <span class="ev-req" aria-hidden="true">*</span></label>' +
      '      <input class="ev-input" type="text" id="evFullName" name="full_name" placeholder="Nguyễn Văn A" autocomplete="name" required value="' + esc(profile.full_name || '') + '">' +
      '      <span class="ev-err" id="err_full_name" role="alert"></span>' +
      '    </div>' +

      '    <div class="ev-field-row">' +
      '      <div class="ev-field">' +
      '        <label class="ev-label" for="evEmail">Email <span class="ev-req" aria-hidden="true">*</span></label>' +
      '        <input class="ev-input" type="email" id="evEmail" name="email" placeholder="ban@email.com" autocomplete="email" required value="' + esc(profile.email || '') + '">' +
      '        <span class="ev-err" id="err_email" role="alert"></span>' +
      '      </div>' +
      '      <div class="ev-field">' +
      '        <label class="ev-label" for="evPhone">Số điện thoại <span class="ev-req" aria-hidden="true">*</span></label>' +
      '        <input class="ev-input" type="tel" id="evPhone" name="phone" placeholder="09xx xxx xxx" autocomplete="tel" required value="' + esc(profile.phone || '') + '">' +
      '        <span class="ev-err" id="err_phone" role="alert"></span>' +
      '      </div>' +
      '    </div>' +

      '    <div class="ev-field">' +
      '      <label class="ev-label" for="evOrg">Đơn vị / Tổ chức</label>' +
      '      <input class="ev-input" type="text" id="evOrg" name="organization" placeholder="Tên startup, doanh nghiệp, viện – trường..." autocomplete="organization" value="' + esc(profile.organization || '') + '">' +
      '      <span class="ev-err" id="err_organization" role="alert"></span>' +
      '    </div>' +

      '    <fieldset class="ev-fieldset">' +
      '      <legend class="ev-label">Bạn tham gia với vai trò</legend>' +
      '      <div class="ev-role-grid">' + rolesHtml + '</div>' +
      '    </fieldset>' +

      '    <fieldset class="ev-fieldset">' +
      '      <legend class="ev-label">Chọn ngày tham dự <span class="ev-req" aria-hidden="true">*</span></legend>' +
      '      <div class="ev-day-grid">' + daysHtml + '</div>' +
      '      <span class="ev-err" id="err_attend_days" role="alert"></span>' +
      '    </fieldset>' +

      '    <div class="ev-field">' +
      '      <label class="ev-label" for="evNote">Ghi chú / Nhu cầu kết nối</label>' +
      '      <textarea class="ev-textarea" id="evNote" name="note" rows="3" placeholder="Bạn muốn gặp đơn vị, doanh nghiệp hoặc chuyên gia nào?"></textarea>' +
      '    </div>' +

      '    <div class="ev-field">' +
      '      <label class="ev-consent">' +
      '        <input type="checkbox" id="evConsent" name="consent" value="1" required>' +
      '        <span>Tôi đồng ý để CASIC liên hệ và gửi thông tin vé điện tử liên quan đến sự kiện. <span class="ev-req" aria-hidden="true">*</span></span>' +
      '      </label>' +
      '      <span class="ev-err" id="err_consent" role="alert"></span>' +
      '    </div>' +

      '    <button type="submit" class="ed-btn ed-btn--brand ed-btn--full" id="evSubmitBtn">' +
      '      <span>XÁC NHẬN ĐĂNG KÝ</span>' +
      ICONS.arrowRight +
      '    </button>' +
      '    <p class="ev-form-hint">Vé điện tử và mã QR check-in sẽ hiển thị ngay và gửi tới email của bạn.</p>' +
      '  </form>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------
     9. ETicket (Hard-Shadow White Ticket + Right Brand QR Stub on Page 3)
     ------------------------------------------------------------------------ */
  function ETicket(ticket, event) {
    const evApi = global.CASIC_EVENTS;
    const daysText = Array.isArray(ticket.attend_days) && ticket.attend_days.length > 0
      ? ticket.attend_days.join(' · ')
      : evApi.formatDateRangeVN(event);
    const qrSvg = global.CASIC_QR
      ? global.CASIC_QR.renderSvg(ticket.ticket_code, {
          size: 168,
          ariaLabel: 'Mã QR check-in vé điện tử ' + ticket.ticket_code
        })
      : '';

    return (
      '<section class="eticket" aria-label="Vé điện tử tham dự sự kiện">' +
      '  <div class="eticket__left">' +
      '    <div class="eticket__badges">' +
      '      <span class="eticket__pill eticket__pill--ink">VÉ ĐIỆN TỬ</span>' +
      '      <span class="eticket__pill eticket__pill--sand">ĐÃ XÁC NHẬN</span>' +
      '    </div>' +
      '    <h2 class="eticket__title">' + esc(event.short_title || event.title) + '</h2>' +
      '    <div class="eticket__grid">' +
      '      <div class="eticket__cell">' +
      '        <span class="eticket__lbl">THỜI GIAN</span>' +
      '        <strong class="eticket__val">' + esc(evApi.formatDateRangeVN(event)) + '</strong>' +
      '      </div>' +
      '      <div class="eticket__cell">' +
      '        <span class="eticket__lbl">ĐỊA ĐIỂM</span>' +
      '        <strong class="eticket__val">' + esc(event.venue_address || event.venue_name || '[Cập nhật]') + '</strong>' +
      '      </div>' +
      '      <div class="eticket__cell">' +
      '        <span class="eticket__lbl">NGƯỜI THAM DỰ</span>' +
      '        <strong class="eticket__val">' + esc(ticket.full_name) + '</strong>' +
      '      </div>' +
      '      <div class="eticket__cell">' +
      '        <span class="eticket__lbl">NGÀY ĐÃ CHỌN</span>' +
      '        <strong class="eticket__val">' + esc(daysText) + '</strong>' +
      '      </div>' +
      '    </div>' +
      '    <div class="eticket__code-line">' +
      '      <span>Mã vé: <strong class="eticket__code">' + esc(ticket.ticket_code) + '</strong> · Vui lòng xuất trình mã QR khi đến sự kiện.</span>' +
      '    </div>' +
      '  </div>' +
      '  <div class="eticket__perf" aria-hidden="true"></div>' +
      '  <div class="eticket__stub">' +
      '    <div class="eticket__qr-frame">' + qrSvg + '</div>' +
      '    <span class="eticket__scan-lbl">SCAN TO CHECK-IN</span>' +
      '  </div>' +
      '</section>'
    );
  }

  global.CASIC_UI = {
    esc: esc,
    ICONS: ICONS,
    resolveAsset: resolveAsset,
    SectionHeading: SectionHeading,
    StatusBadge: StatusBadge,
    EventPoster: EventPoster,
    EventTicket: EventTicket,
    EventCard: EventCard,
    NewsCard: NewsCard,
    FilterTabs: FilterTabs,
    RegistrationForm: RegistrationForm,
    ETicket: ETicket
  };
})(typeof window !== 'undefined' ? window : globalThis);
