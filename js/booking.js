/* ============================================================================
   CASIC SMART BOOKING — Overview & Confirmation Controller (js/booking.js)
   - Powers dat-lich.html (Overview + Space Chooser + ?hub= passthrough)
   - Powers xac-nhan-dat-lich.html (Confirmation Ticket + 5 Demo Status Switcher)
   ============================================================================ */

(function () {
  'use strict';

  const api = window.CASIC_SMART_BOOKING;
  const pageRoot = document.querySelector('[data-sb-page]');
  if (!pageRoot || !api) return;

  const pageType = pageRoot.getAttribute('data-sb-page');

  /* --------------------------------------------------------------------------
     1. OVERVIEW PAGE (dat-lich.html)
     -------------------------------------------------------------------------- */
  if (pageType === 'overview') {
    const exploreBtn = document.getElementById('sbExploreSpacesBtn');
    const chooser = document.getElementById('sbSpaceChooser');
    const linkRoom = document.getElementById('sbLinkDatPhong');
    const linkSeat = document.getElementById('sbLinkDatCho');

    // Forward optional ?hub=1..5 query parameter from he-sinh-thai.html
    const params = new URLSearchParams(window.location.search || '');
    const hubParam = params.get('hub');
    if (hubParam) {
      const fac = api.getFacilityById(hubParam);
      if (fac) {
        if (linkRoom) linkRoom.href = 'dat-phong.html?hub=' + encodeURIComponent(fac.id);
        if (linkSeat) linkSeat.href = 'dat-cho.html?hub=' + encodeURIComponent(fac.id);
      }
    }

    if (exploreBtn && chooser) {
      exploreBtn.addEventListener('click', function () {
        const headerH = document.getElementById('siteHeader')
          ? document.getElementById('siteHeader').offsetHeight
          : 82;
        const y = chooser.getBoundingClientRect().top + window.scrollY - headerH - 20;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        chooser.style.transition = 'box-shadow 260ms ease';
        chooser.style.boxShadow = '0 0 0 4px rgba(245, 158, 11, 0.28), 0 14px 36px rgba(11, 42, 74, 0.1)';
        setTimeout(function () {
          chooser.style.boxShadow = '';
        }, 1200);
      });
    }

    // Smooth scroll for internal anchor links
    document.querySelectorAll('.sb-page a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener('click', function (e) {
        const targetSel = anchor.getAttribute('href');
        if (!targetSel || targetSel === '#') return;
        const target = document.querySelector(targetSel);
        if (!target) return;
        e.preventDefault();
        const headerH = document.getElementById('siteHeader')
          ? document.getElementById('siteHeader').offsetHeight
          : 82;
        const y = target.getBoundingClientRect().top + window.scrollY - headerH - 12;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      });
    });
  }

  /* --------------------------------------------------------------------------
     2. CONFIRMATION PAGE (xac-nhan-dat-lich.html)
     -------------------------------------------------------------------------- */
  if (pageType === 'confirm') {
    const params = new URLSearchParams(window.location.search || '');
    const codeParam = params.get('code') || '';
    const statusParam = params.get('status') || '';

    let record = codeParam ? api.findDemoBookingByCode(codeParam) : null;
    if (!record) {
      const localList = api.getDemoBookings();
      record = localList.length ? localList[0] : api.DEMO_LOOKUP_RECORDS[0];
    }

    const banner = document.getElementById('sbStatusBanner');
    const iconEl = document.getElementById('sbStatusIcon');
    const pillEl = document.getElementById('sbStatusPill');
    const headingEl = document.getElementById('sbStatusHeading');
    const descEl = document.getElementById('sbStatusDesc');
    const codeEl = document.getElementById('sbConfirmCode');
    const copyBtn = document.getElementById('sbCopyCodeBtn');
    const copyLabel = document.getElementById('sbCopyLabel');
    const summaryEl = document.getElementById('sbConfirmSummary');
    const lookupLink = document.getElementById('sbConfirmLookupLink');
    const switcherBtns = Array.from(document.querySelectorAll('[data-demo-status]'));

    const ICONS = {
      pending:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
      submitted:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 2 11 13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
      confirmed:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
      unavailable:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
      cancelled:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>'
    };

    function applyStatus(statusKey) {
      const meta = api.getStatusMeta(statusKey);
      if (banner) banner.setAttribute('data-tone', meta.tone);
      if (iconEl) iconEl.innerHTML = ICONS[meta.key] || ICONS.pending;
      if (pillEl) {
        pillEl.textContent = meta.badge;
        pillEl.className = 'sb-status-pill sb-status-pill--' + meta.tone;
      }
      if (headingEl) headingEl.textContent = meta.heading;
      if (descEl) descEl.textContent = meta.desc;

      switcherBtns.forEach(function (btn) {
        const active = btn.getAttribute('data-demo-status') === meta.key;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }

    function renderSummary(rec) {
      if (codeEl) codeEl.textContent = rec.code || 'CASIC-DEMO-0001';
      if (lookupLink && rec.code) {
        lookupLink.href =
          'tra-cuu-dat-lich.html?code=' +
          encodeURIComponent(rec.code) +
          (rec.email ? '&contact=' + encodeURIComponent(rec.email) : '');
      }

      if (!summaryEl) return;
      summaryEl.textContent = '';

      const rows = [
        { label: 'Loại dịch vụ', value: rec.serviceLabel || 'Đặt lịch CASIC' },
        { label: rec.serviceType === 'consult' ? 'Lĩnh vực tư vấn' : 'Phòng / Không gian', value: rec.spaceName || 'Chưa xác định' },
        { label: rec.serviceType === 'consult' ? 'Hình thức & Địa điểm' : 'Cơ sở CASIC', value: rec.serviceType === 'consult' ? ((rec.consultMode || 'Trực tiếp') + (rec.facilityName ? ' — ' + rec.facilityName : '')) : (rec.facilityName + (rec.facilityAddress ? ' (' + rec.facilityAddress + ')' : '')) },
        { label: 'Ngày đề xuất', value: api.formatDateVN(rec.date) },
        { label: 'Thời gian', value: (rec.timeRange || 'Chưa chọn') + (rec.durationLabel ? ' (' + rec.durationLabel + ')' : '') }
      ];

      if (rec.attendees) {
        rows.push({ label: 'Số lượng người', value: rec.attendees });
      }
      if (rec.specialist) {
        rows.push({ label: 'Chuyên viên đề xuất', value: rec.specialist });
      }
      rows.push(
        { label: 'Người đăng ký', value: rec.fullName || 'Chưa cung cấp' },
        { label: 'Đơn vị / Tổ chức', value: rec.organization || 'Cá nhân' },
        { label: 'Số điện thoại', value: rec.phone || '—' },
        { label: 'Email', value: rec.email || '—' }
      );
      if (rec.eventTitle) {
        rows.push({ label: 'Tiêu đề sự kiện', value: rec.eventTitle });
      }
      if (rec.eventDesc) {
        rows.push({ label: 'Mô tả sự kiện', value: rec.eventDesc });
      }
      if (rec.purpose) {
        rows.push({ label: rec.serviceType === 'consult' ? 'Nội dung cần tư vấn' : 'Mục đích sử dụng', value: rec.purpose });
      }
      if (rec.expectedOutcome) {
        rows.push({ label: 'Kết quả mong muốn', value: rec.expectedOutcome });
      }
      if (rec.note) {
        rows.push({ label: 'Ghi chú bổ sung', value: rec.note });
      }
      rows.push({ label: 'Thời điểm gửi yêu cầu', value: rec.createdAt || api.formatNowVN() });

      rows.forEach(function (r) {
        const row = document.createElement('div');
        row.className = 'sb-review-row';
        const lbl = document.createElement('span');
        lbl.textContent = r.label;
        const val = document.createElement('strong');
        val.textContent = r.value;
        row.appendChild(lbl);
        row.appendChild(val);
        summaryEl.appendChild(row);
      });
    }

    renderSummary(record);
    applyStatus(statusParam || record.status || 'pending');

    switcherBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyStatus(btn.getAttribute('data-demo-status'));
      });
    });

    if (copyBtn && codeEl) {
      copyBtn.addEventListener('click', function () {
        const text = codeEl.textContent.trim();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            if (copyLabel) copyLabel.textContent = 'Đã sao chép';
            setTimeout(function () {
              if (copyLabel) copyLabel.textContent = 'Sao chép mã';
            }, 1800);
          }).catch(function () {});
        }
      });
    }
  }
})();
