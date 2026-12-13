/* ============================================================================
   CASIC SMART BOOKING — Demo Booking Lookup Controller (js/booking-lookup.js)
   - Powers tra-cuu-dat-lich.html
   - Supports 4 required demo lookup states:
     1) Không tìm thấy yêu cầu
     2) Đang chờ xác nhận (pending)
     3) Đã xác nhận (confirmed)
     4) Đã hủy (cancelled)
   - Clearly distinguishes static demo samples vs local browser demo storage
   ============================================================================ */

(function () {
  'use strict';

  const api = window.CASIC_SMART_BOOKING;
  const pageRoot = document.querySelector('[data-sb-page="lookup"]');
  if (!pageRoot || !api) return;

  const form = document.getElementById('sbLookupForm');
  const codeInput = document.getElementById('sbLookupCode');
  const contactInput = document.getElementById('sbLookupContact');
  const errCode = document.getElementById('errSbLookupCode');
  const errContact = document.getElementById('errSbLookupContact');
  const resetBtn = document.getElementById('sbLookupResetBtn');
  const resultHost = document.getElementById('sbLookupResult');
  const recentWrap = document.getElementById('sbBrowserRecentWrap');
  const recentPills = document.getElementById('sbBrowserRecentPills');

  const ICONS = {
    pending:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    confirmed:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    cancelled:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    notfound:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><line x1="8.5" y1="8.5" x2="13.5" y2="13.5"/><line x1="13.5" y1="8.5" x2="8.5" y2="13.5"/></svg>',
    info:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
  };

  function setFieldError(inputEl, errEl, msg) {
    if (inputEl) inputEl.classList.toggle('is-invalid', Boolean(msg));
    if (errEl) errEl.textContent = msg || '';
    return !msg;
  }

  function validateInputs() {
    let ok = true;
    const code = (codeInput ? codeInput.value : '').trim();
    const contact = (contactInput ? contactInput.value : '').trim();

    if (code.length < 4) {
      ok = setFieldError(codeInput, errCode, 'Vui lòng nhập mã đăng ký hợp lệ (ví dụ: CASIC-DEMO-2026-01).') && ok;
    } else {
      setFieldError(codeInput, errCode, '');
    }

    if (!contact) {
      ok = setFieldError(contactInput, errContact, 'Vui lòng nhập email hoặc số điện thoại đã đăng ký.') && ok;
    } else if (!api.validateEmail(contact) && !api.validatePhoneVN(contact)) {
      ok = setFieldError(contactInput, errContact, 'Vui lòng nhập đúng định dạng email hoặc số điện thoại Việt Nam.') && ok;
    } else {
      setFieldError(contactInput, errContact, '');
    }

    return ok;
  }

  function renderNotFound(code, contact) {
    if (!resultHost) return;
    resultHost.hidden = false;
    resultHost.innerHTML =
      '<article class="sb-status-banner" data-tone="unavailable" role="status">' +
      '  <div class="sb-status-icon" aria-hidden="true">' + ICONS.notfound + '</div>' +
      '  <div><span class="sb-status-pill sb-status-pill--unavailable">KHÔNG TÌM THẤY YÊU CẦU</span></div>' +
      '  <h2 class="sb-title" style="margin-top: 0.85rem; font-size: clamp(1.3rem, 2.2vw, 1.7rem);">Không tìm thấy yêu cầu đăng ký phù hợp</h2>' +
      '  <p>' +
      '    Không có bản ghi minh họa nào khớp với mã <strong>' + api.escapeHtml(code.toUpperCase()) + '</strong> và thông tin liên hệ ' +
      '    <strong>' + api.escapeHtml(contact) + '</strong>. Vui lòng kiểm tra lại ký tự mã hoặc chọn một trong các mã dữ liệu mẫu phía trên để thử nghiệm.' +
      '  </p>' +
      '  <div style="margin-top: 1.35rem; display: flex; flex-wrap: wrap; justify-content: center; gap: 0.75rem;">' +
      '    <button type="button" class="sb-btn sb-btn--outline" id="sbRetryLookupBtn">Nhập lại thông tin</button>' +
      '    <a class="sb-btn sb-btn--gold" href="dat-lich.html">Tạo yêu cầu đăng ký mới</a>' +
      '  </div>' +
      '</article>';

    const retryBtn = document.getElementById('sbRetryLookupBtn');
    if (retryBtn && codeInput) {
      retryBtn.addEventListener('click', function () {
        codeInput.focus();
        codeInput.select();
      });
    }
  }

  function renderFound(record) {
    if (!resultHost) return;
    const statusKey = record.status || 'pending';
    const meta = api.getStatusMeta(statusKey);
    const sourceBadge = record.isBrowserDemo
      ? 'Nguồn dữ liệu: Bản đăng ký thử nghiệm lưu cục bộ trên trình duyệt này (localStorage)'
      : 'Nguồn dữ liệu: Bản ghi mẫu tích hợp sẵn phục vụ minh họa giao diện Frontend';

    const lookupBadgeMap = {
      pending: 'ĐANG CHỜ XÁC NHẬN',
      confirmed: 'ĐÃ XÁC NHẬN',
      cancelled: 'ĐÃ HỦY',
      unavailable: 'KHÔNG THỂ ĐÁP ỨNG LỊCH ĐỀ XUẤT',
      submitted: 'ĐÃ GỬI YÊU CẦU'
    };
    const pillText = lookupBadgeMap[statusKey] || meta.badge;

    const rows = [
      { label: 'Mã đăng ký (mẫu)', value: record.code || '—' },
      { label: 'Trạng thái minh họa', value: pillText },
      { label: 'Loại dịch vụ', value: record.serviceLabel || 'Đặt lịch CASIC' },
      {
        label: record.serviceType === 'consult' ? 'Lĩnh vực tư vấn' : 'Phòng / Không gian',
        value: record.spaceName || '—'
      },
      {
        label: record.serviceType === 'consult' ? 'Hình thức & Địa điểm' : 'Cơ sở CASIC',
        value:
          record.serviceType === 'consult'
            ? (record.consultMode || 'Trực tiếp') + (record.facilityName ? ' — ' + record.facilityName : '')
            : (record.facilityName || '—') + (record.facilityAddress ? ' (' + record.facilityAddress + ')' : '')
      },
      { label: 'Ngày sử dụng / đề xuất', value: api.formatDateVN(record.date) },
      {
        label: 'Thời gian',
        value: (record.timeRange || '—') + (record.durationLabel ? ' (' + record.durationLabel + ')' : '')
      }
    ];

    if (record.attendees) rows.push({ label: 'Số lượng người', value: record.attendees });
    if (record.specialist) rows.push({ label: 'Chuyên viên phụ trách / đề xuất', value: record.specialist });
    rows.push(
      { label: 'Người đăng ký', value: record.fullName || '—' },
      { label: 'Đơn vị / Tổ chức', value: record.organization || 'Cá nhân' },
      { label: 'Số điện thoại', value: record.phone || '—' },
      { label: 'Email', value: record.email || '—' }
    );
    if (record.eventTitle) rows.push({ label: 'Tiêu đề sự kiện', value: record.eventTitle });
    if (record.eventDesc) rows.push({ label: 'Mô tả sự kiện', value: record.eventDesc });
    if (record.purpose) {
      rows.push({
        label: record.serviceType === 'consult' ? 'Nội dung cần tư vấn' : 'Mục đích sử dụng',
        value: record.purpose
      });
    }
    if (record.expectedOutcome) rows.push({ label: 'Kết quả mong muốn', value: record.expectedOutcome });
    if (record.note) rows.push({ label: 'Ghi chú', value: record.note });
    rows.push({ label: 'Thời điểm gửi yêu cầu', value: record.createdAt || '—' });

    const rowsHtml = rows
      .map(function (r) {
        return (
          '<div class="sb-review-row">' +
          '  <span>' + api.escapeHtml(r.label) + '</span>' +
          '  <strong>' + api.escapeHtml(r.value) + '</strong>' +
          '</div>'
        );
      })
      .join('');

    resultHost.hidden = false;
    resultHost.innerHTML =
      '<article class="sb-status-banner" data-tone="' + api.escapeHtml(meta.tone) + '" role="status">' +
      '  <div class="sb-status-icon" aria-hidden="true">' + (ICONS[statusKey] || ICONS.info) + '</div>' +
      '  <div><span class="sb-status-pill sb-status-pill--' + api.escapeHtml(meta.tone) + '">' + api.escapeHtml(pillText) + '</span></div>' +
      '  <h2 class="sb-title" style="margin-top: 0.85rem; font-size: clamp(1.3rem, 2.2vw, 1.7rem);">' + api.escapeHtml(meta.heading) + '</h2>' +
      '  <p>' + api.escapeHtml(meta.desc) + '</p>' +
      '  <div class="sb-demo-notice" style="margin: 1.25rem auto 0; max-width: 680px; text-align: left;">' +
      '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      '      <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>' +
      '    </svg>' +
      '    <div><strong>' + api.escapeHtml(sourceBadge) + '</strong></div>' +
      '  </div>' +
      '</article>' +
      '<section class="sb-panel" style="margin-top: 1.25rem;" aria-label="Chi tiết yêu cầu tra cứu được">' +
      '  <div class="sb-pane__head" style="margin-bottom: 1.1rem;">' +
      '    <span class="sb-pane__step-tag">KẾT QUẢ TRA CỨU DEMO</span>' +
      '    <h3 class="sb-pane__title">Chi tiết hồ sơ đăng ký</h3>' +
      '  </div>' +
      '  <div class="sb-review-box">' + rowsHtml + '</div>' +
      '  <div class="sb-pane__foot" style="margin-top: 1.35rem;">' +
      '    <a class="sb-btn sb-btn--outline" href="xac-nhan-dat-lich.html?code=' + encodeURIComponent(record.code) + '&status=' + encodeURIComponent(statusKey) + '">Mở phiếu xác nhận mẫu</a>' +
      '    <a class="sb-btn sb-btn--gold" href="dat-lich.html">Đăng ký dịch vụ khác</a>' +
      '  </div>' +
      '</section>';
  }

  function runLookup(shouldScroll) {
    if (!validateInputs()) {
      if (resultHost) resultHost.hidden = true;
      return;
    }
    const code = codeInput.value.trim();
    const contact = contactInput.value.trim();
    const matched = api.lookupDemoBooking(code, contact);

    if (matched) {
      renderFound(matched);
    } else {
      renderNotFound(code, contact);
    }

    if (shouldScroll && resultHost) {
      const headerH = document.getElementById('siteHeader')
        ? document.getElementById('siteHeader').offsetHeight
        : 82;
      const y = resultHost.getBoundingClientRect().top + window.scrollY - headerH - 18;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  }

  function renderRecentBrowserBookings() {
    if (!recentWrap || !recentPills) return;
    const localList = api.getDemoBookings();
    if (!localList.length) {
      recentWrap.hidden = true;
      return;
    }
    recentWrap.hidden = false;
    recentPills.innerHTML = localList
      .slice(0, 5)
      .map(function (item) {
        const contact = item.email || item.phone || '';
        return (
          '<button type="button" class="sb-sample-pill" data-sample-code="' +
          api.escapeHtml(item.code) +
          '" data-sample-contact="' +
          api.escapeHtml(contact) +
          '">' +
          api.escapeHtml(item.serviceLabel + ' • ' + item.code) +
          '</button>'
        );
      })
      .join('');
  }

  function bindSampleClick(container) {
    if (!container) return;
    container.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-sample-code]');
      if (!btn) return;
      if (codeInput) codeInput.value = btn.getAttribute('data-sample-code') || '';
      if (contactInput) contactInput.value = btn.getAttribute('data-sample-contact') || '';
      setFieldError(codeInput, errCode, '');
      setFieldError(contactInput, errContact, '');
      runLookup(true);
    });
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      runLookup(true);
    });
  }

  if (codeInput) {
    codeInput.addEventListener('input', function () {
      setFieldError(codeInput, errCode, '');
    });
  }
  if (contactInput) {
    contactInput.addEventListener('input', function () {
      setFieldError(contactInput, errContact, '');
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (codeInput) codeInput.value = '';
      if (contactInput) contactInput.value = '';
      setFieldError(codeInput, errCode, '');
      setFieldError(contactInput, errContact, '');
      if (resultHost) {
        resultHost.hidden = true;
        resultHost.innerHTML = '';
      }
      if (codeInput) codeInput.focus();
    });
  }

  bindSampleClick(document.getElementById('sbDemoSamplePills'));
  bindSampleClick(recentPills);
  renderRecentBrowserBookings();

  // Support deep link from xac-nhan-dat-lich.html?code=...&contact=...
  const params = new URLSearchParams(window.location.search || '');
  const qCode = (params.get('code') || '').trim();
  const qContact = (params.get('contact') || '').trim();
  if (qCode && codeInput) codeInput.value = qCode;
  if (qContact && contactInput) contactInput.value = qContact;
  if (qCode && qContact) {
    runLookup(false);
  }
})();
