/* ==========================================================================
   CASIC.VN — Trang 3: Registration Success & E-Ticket Controller
   Route: /su-kien/{slug}/dang-ky/thanh-cong/{ticket_code} (Node Server)
          dang-ky-thanh-cong.html?slug={slug}&code={ticket_code} (Static)
   - Loads verified ticket from SQLite API (or localStorage fallback)
   - Renders Medallion, H1, ETicket (with scannable SVG QR Code),
     .ics Calendar Download, Print-to-PDF Ticket & 3 Next Steps
   ========================================================================== */
(function () {
  'use strict';

  const EV = window.CASIC_EVENTS;
  const UI = window.CASIC_UI;
  if (!EV || !UI) return;

  const root = document.getElementById('ticketSuccessRoot');
  const stepsSection = document.getElementById('ticketStepsSection');
  const stepsHeader = document.getElementById('nextStepsHeader');
  const stepEmailText = document.getElementById('stepEmailText');

  function resolveParams() {
    const m = (window.location.pathname || '').match(/\/su-kien\/([a-z0-9-]+)\/dang-ky\/thanh-cong\/([A-Za-z0-9-]+)\/?$/i);
    if (m) {
      return { slug: decodeURIComponent(m[1]), code: decodeURIComponent(m[2]) };
    }
    try {
      const qs = new URLSearchParams(window.location.search);
      return {
        slug: (qs.get('slug') || 'mekong-innotech-2026').trim(),
        code: (qs.get('code') || '').trim()
      };
    } catch (_) {
      return { slug: 'mekong-innotech-2026', code: '' };
    }
  }

  function renderNotFound(code) {
    const newsHref = EV.buildNewsPortalHref();
    if (root) {
      root.innerHTML =
        '<div class="ev-card" style="max-width:560px;margin:0 auto;text-align:center;">' +
        '  <h1 class="ev-card__heading" id="ticketSuccessHeading">Không tìm thấy vé điện tử</h1>' +
        '  <p class="ev-card__prose">Mã vé <strong>' + UI.esc(code || '[Trống]') + '</strong> không tồn tại hoặc chưa được đăng ký trong hệ thống.</p>' +
        '  <div class="et-actions">' +
        '    <a class="ed-btn ed-btn--brand" href="' + UI.esc(newsHref) + '"><span>Về trang Tin tức &amp; Sự kiện</span>' + UI.ICONS.arrowRight + '</a>' +
        '  </div>' +
        '</div>';
    }
  }

  function renderTicketView(ticket, event) {
    const newsHref = EV.buildNewsPortalHref();
    document.title = 'Vé điện tử ' + ticket.ticket_code + ' — ' + (event.short_title || event.title) + ' | CASIC.VN';

    let emailDeliveryNote = 'Vé điện tử và mã QR check-in đã sẵn sàng cho email ' + ticket.email + '.';
    try {
      const raw = sessionStorage.getItem('casic_last_ticket_email_' + ticket.ticket_code);
      if (raw) {
        const info = JSON.parse(raw);
        if (info && info.attendee && info.attendee.status === 'SENT') {
          emailDeliveryNote = 'Vé điện tử và hướng dẫn tham dự đã được gửi thành công tới ' + ticket.email + '.';
        } else if (info && info.smtpConfigured === false) {
          emailDeliveryNote = 'Vé đã được ghi nhận trên hệ thống (môi trường dev chưa cấu hình SMTP nên bạn hãy lưu/tải PDF vé này ngay).';
        }
      }
    } catch (_) {}

    if (root) {
      root.innerHTML =
        '<div class="et-medallion" aria-hidden="true">' + UI.ICONS.check + '</div>' +
        '<h1 class="et-heading" id="ticketSuccessHeading">ĐĂNG KÝ <span>THÀNH CÔNG!</span></h1>' +
        '<p class="et-lead">Cảm ơn <strong>' + UI.esc(ticket.full_name) + '</strong> đã đăng ký tham gia <strong>' + UI.esc(event.short_title || event.title) + '</strong>. ' + UI.esc(emailDeliveryNote) + '</p>' +
        UI.ETicket(ticket, event) +
        '<div class="et-actions">' +
        '  <button type="button" class="ed-btn ed-btn--brand" id="etAddIcsBtn">' + UI.ICONS.calendar + '<span>THÊM VÀO LỊCH</span></button>' +
        '  <button type="button" class="ed-btn ed-btn--outline-ink" id="etDownloadPdfBtn"><span>Tải vé (PDF)</span></button>' +
        '  <a class="ed-btn ed-btn--ink" href="' + UI.esc(newsHref) + '">' + UI.ICONS.arrowLeft + '<span>Về trang Tin tức &amp; Sự kiện</span></a>' +
        '</div>';
    }

    if (stepsHeader) {
      stepsHeader.innerHTML = UI.SectionHeading({
        id: 'nextStepsHeading',
        eyebrow: 'BƯỚC TIẾP THEO',
        title: 'CHUẨN BỊ CHO SỰ KIỆN',
        accentText: 'SỰ KIỆN',
        accentStyle: 'brand'
      });
    }
    if (stepEmailText) {
      stepEmailText.textContent = emailDeliveryNote;
    }
    if (stepsSection) {
      stepsSection.hidden = false;
    }

    const icsBtn = document.getElementById('etAddIcsBtn');
    if (icsBtn) {
      icsBtn.addEventListener('click', function () {
        EV.downloadIcsFile(event, ticket.ticket_code);
      });
    }

    const pdfBtn = document.getElementById('etDownloadPdfBtn');
    if (pdfBtn) {
      pdfBtn.addEventListener('click', function () {
        const prevTitle = document.title;
        document.title = 'Ve-dien-tu-' + ticket.ticket_code;
        window.print();
        setTimeout(function () { document.title = prevTitle; }, 600);
      });
    }
  }

  async function init() {
    const params = resolveParams();
    if (!params.code) {
      renderNotFound('');
      return;
    }
    const res = await EV.fetchTicketByCode(params.code, params.slug);
    if (!res || !res.ok || !res.ticket || !res.event) {
      renderNotFound(params.code);
      return;
    }
    renderTicketView(res.ticket, res.event);
  }

  init();
})();
