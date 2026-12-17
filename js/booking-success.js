/* ============================================================================
   CASIC.VN — BOOKING SUCCESS CONFIRMATION PAGE CONTROLLER (js/booking-success.js)
   - Reads the real submitted booking receipt from window.CASIC_BOOKING_RECEIPT
     (supporting ?code=CASIC-2026-00001 and sessionStorage reload persistence).
   - Dynamically renders ONLY relevant, non-empty fields for each service type
     (Đặt phòng / Đăng ký tư vấn / Đăng ký sự kiện) strictly via textContent
     to eliminate XSS risks.
   - Provides Copy Code with Clipboard API + legacy fallback & inline feedback.
   - Displays a clean empty state when opened directly without booking data.
   ============================================================================ */

(function () {
  'use strict';

  var RECEIPT_API = window.CASIC_BOOKING_RECEIPT;
  if (!RECEIPT_API) return;

  var el = {
    successView: document.getElementById('bksSuccessView'),
    emptyView: document.getElementById('bksEmptyView'),
    emptyDesc: document.getElementById('bksEmptyDesc'),
    title: document.getElementById('bksSuccessTitle'),
    statusLabel: document.getElementById('bksStatusLabel'),
    codeVal: document.getElementById('bksBookingCode'),
    copyBtn: document.getElementById('bksCopyBtn'),
    copyBtnLabel: document.getElementById('bksCopyBtnLabel'),
    copyToast: document.getElementById('bksCopyToast'),
    typeBadge: document.getElementById('bksServiceTypeBadge'),
    submittedAt: document.getElementById('bksSubmittedAt'),
    detailsGrid: document.getElementById('bksDetailsGrid')
  };

  var activeCode = '';
  var copyTimer = null;

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatTimestampVN(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return (
      'Gửi lúc ' +
      pad2(d.getHours()) + ':' + pad2(d.getMinutes()) +
      ' • ' +
      pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear()
    );
  }

  function getRequestedCode() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      return (params.get('code') || '').trim();
    } catch (_) {
      return '';
    }
  }

  /**
   * Build list of relevant, strictly non-empty detail rows tailored to service type.
   */
  function buildDetailRows(rec) {
    var rows = [];
    var cust = rec.customer || {};
    var sched = rec.schedule || {};
    var loc = rec.location || {};
    var det = rec.details || {};

    function pushRow(label, value, opts) {
      var clean = String(value || '').trim();
      if (!clean) return;
      rows.push({
        label: label,
        value: clean,
        sub: opts && opts.sub ? String(opts.sub).trim() : '',
        full: Boolean(opts && opts.full),
        isNote: Boolean(opts && opts.isNote)
      });
    }

    // 1. Request Type & Primary Contact Information
    pushRow('Loại yêu cầu', rec.serviceLabel || RECEIPT_API.SERVICE_LABELS[rec.serviceType] || 'Đặt lịch');
    pushRow('Họ và tên người đăng ký', cust.fullName);
    pushRow('Số điện thoại', cust.phone);
    pushRow('Email', cust.email);

    // 2. Service-Specific Symmetrical Rows (Strictly Non-Empty & Relevant Only)
    if (rec.serviceType === 'room') {
      pushRow('Đơn vị / Tổ chức', cust.organization);
      if (det.attendees && det.attendees > 0) {
        pushRow('Số lượng người tham gia', det.attendees + ' người');
      }
      pushRow('Ngày đặt lịch', sched.dateDisplay);
      pushRow('Thời gian bắt đầu và kết thúc', sched.timeDisplay);
      pushRow('Tiêu đề hoạt động / sự kiện', det.eventTitle, { full: true });

      var roomDisplay = '';
      if (loc.roomName && loc.facilityName) {
        roomDisplay = loc.roomName + ' — ' + loc.facilityName;
      } else {
        roomDisplay = loc.roomName || loc.facilityName || loc.address;
      }
      pushRow('Địa điểm / Phòng được chọn', roomDisplay, {
        sub: loc.address && roomDisplay.indexOf(loc.address) === -1 ? loc.address : '',
        full: true
      });
    } else if (rec.serviceType === 'consult') {
      pushRow('Đơn vị / Tổ chức', cust.organization);
      pushRow('Lĩnh vực tư vấn', det.domainTitle, {
        sub: det.solutionTitle ? 'Giải pháp quan tâm: ' + det.solutionTitle : ''
      });
      pushRow('Ngày đặt lịch', sched.dateDisplay);
      pushRow('Thời gian bắt đầu và kết thúc', sched.timeDisplay);

      var consultLoc = '';
      var consultSub = '';
      if (loc.mode === 'online') {
        consultLoc = loc.modeLabel || 'Trực tuyến (Google Meet / Zoom)';
      } else {
        consultLoc = loc.facilityName
          ? 'Trực tiếp tại ' + loc.facilityName
          : (loc.modeLabel || 'Trực tiếp tại CASIC');
        if (loc.address) consultSub = loc.address;
      }
      pushRow('Hình thức & Địa điểm tư vấn', consultLoc, { sub: consultSub });

      // Advisor strictly ONLY for consultation bookings
      if (det.advisorName) {
        pushRow('Chuyên gia / Chuyên viên được chọn', det.advisorName, {
          sub: det.advisorRole || ''
        });
      }
    } else if (rec.serviceType === 'event') {
      pushRow('Đơn vị / Tổ chức', cust.organization);
      pushRow('Đối tượng tham gia', cust.participantType);
      pushRow('Giới tính', cust.gender);
      pushRow('Ngày / Thời gian sự kiện', sched.dateDisplay);
      if (sched.timeDisplay && sched.timeDisplay !== sched.dateDisplay) {
        pushRow('Khung giờ', sched.timeDisplay);
      }
      pushRow('Địa điểm tổ chức', loc.address || loc.facilityName);
      pushRow('Đơn vị tổ chức', det.organizer);
      pushRow('Sự kiện đăng ký', det.eventTitle, {
        sub: det.eventCategory || '',
        full: true
      });
    }

    // 3. Additional Request Content / Notes (strictly omitted if empty)
    var noteBlocks = [];
    if (det.content) noteBlocks.push(det.content);
    if (det.extraNote && det.extraNote !== det.content) noteBlocks.push(det.extraNote);
    if (noteBlocks.length > 0) {
      pushRow('Nội dung yêu cầu bổ sung', noteBlocks.join('\n\n'), { full: true, isNote: true });
    }

    return rows;
  }

  function renderDetailsGrid(rows) {
    if (!el.detailsGrid) return;
    el.detailsGrid.textContent = '';

    rows.forEach(function (item) {
      var rowDiv = document.createElement('div');
      rowDiv.className = 'bks-detail-row' + (item.full ? ' bks-detail-row--full' : '');

      var dt = document.createElement('dt');
      dt.className = 'bks-detail-row__label';
      dt.textContent = item.label;

      var dd = document.createElement('dd');
      dd.className = 'bks-detail-row__value' + (item.isNote ? ' bks-detail-row__note' : '');
      dd.textContent = item.value;

      rowDiv.appendChild(dt);
      rowDiv.appendChild(dd);

      if (item.sub) {
        var subEl = document.createElement('div');
        subEl.className = 'bks-detail-row__sub';
        subEl.textContent = item.sub;
        rowDiv.appendChild(subEl);
      }

      el.detailsGrid.appendChild(rowDiv);
    });
  }

  function renderSuccess(rec) {
    activeCode = rec.code;

    if (el.emptyView) el.emptyView.hidden = true;
    if (el.successView) el.successView.hidden = false;

    document.title = 'Xác nhận đặt lịch ' + rec.code + ' — CASIC.VN';

    if (el.statusLabel) el.statusLabel.textContent = rec.statusLabel || 'Đang chờ xác nhận';
    if (el.codeVal) el.codeVal.textContent = rec.code;
    if (el.typeBadge) el.typeBadge.textContent = rec.serviceLabel || 'Đặt lịch';
    if (el.submittedAt) el.submittedAt.textContent = formatTimestampVN(rec.submittedAt);

    var rows = buildDetailRows(rec);
    renderDetailsGrid(rows);

    // Ensure URL carries ?code=... cleanly so browser reload preserves context seamlessly
    try {
      var curParams = new URLSearchParams(window.location.search || '');
      if (curParams.get('code') !== rec.code && window.history && window.history.replaceState) {
        window.history.replaceState(null, '', RECEIPT_API.buildSuccessUrl(rec.code));
      }
    } catch (_) {}
  }

  function renderEmpty(requestedCode) {
    if (el.successView) el.successView.hidden = true;
    if (el.emptyView) el.emptyView.hidden = false;

    if (requestedCode && el.emptyDesc) {
      el.emptyDesc.textContent =
        'Không tìm thấy yêu cầu đặt lịch với mã "' + requestedCode + '" trong phiên làm việc hiện tại. ' +
        'Vui lòng quay về trang đặt lịch để tạo yêu cầu mới hoặc liên hệ CASIC qua Hotline 02923 824 031.';
    }
  }

  function showCopiedFeedback() {
    if (copyTimer) clearTimeout(copyTimer);

    if (el.copyBtn) el.copyBtn.classList.add('is-copied');
    if (el.copyBtnLabel) el.copyBtnLabel.textContent = 'Đã sao chép';
    if (el.copyToast) el.copyToast.hidden = false;

    copyTimer = setTimeout(function () {
      if (el.copyBtn) el.copyBtn.classList.remove('is-copied');
      if (el.copyBtnLabel) el.copyBtnLabel.textContent = 'Sao chép mã';
      if (el.copyToast) el.copyToast.hidden = true;
    }, 2600);
  }

  function fallbackCopyText(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
    } catch (_) {}
    document.body.removeChild(area);
    showCopiedFeedback();
  }

  function handleCopyClick() {
    if (!activeCode) return;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(activeCode).then(showCopiedFeedback).catch(function () {
        fallbackCopyText(activeCode);
      });
    } else {
      fallbackCopyText(activeCode);
    }
  }

  function init() {
    if (el.copyBtn) {
      el.copyBtn.addEventListener('click', handleCopyClick);
    }

    var requestedCode = getRequestedCode();
    var receipt = RECEIPT_API.loadReceipt(requestedCode);

    if (receipt && receipt.code) {
      renderSuccess(receipt);
    } else {
      renderEmpty(requestedCode);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
