/* ==========================================================================
   CASIC.VN — NOTIFICATION DETAIL PAGE CONTROLLER (js/notification-detail.js)
   Powers chi-tiet-thong-bao.html?id=<slug>
   - Auto-marks notification as read on load (syncs Header Bell badge live)
   - Renders Breadcrumb, Category, Title, Date/Time, Cover Photo, Full Body,
     Highlights, Image Gallery (w/ Fullscreen Lightbox), Attachments (working
     demo file generator / link), Zalo & Facebook Sharing + Copy Toast,
     Related Notifications & Back-to-List CTA
   ========================================================================== */

(function () {
  'use strict';

  const api = window.CASIC_NOTIFICATIONS_API;
  if (!api) return;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const toastEl = document.getElementById('ntfToast');
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2600);
  }

  function sanitizeRichHtml(rawHtml) {
    if (!rawHtml) return '';
    return String(rawHtml)
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript:/gi, '');
  }

  const params = new URLSearchParams(window.location.search || '');
  const idParam = params.get('id') || '';
  const item = idParam ? (api.getById ? api.getById(idParam) : api.getBySlug(idParam)) : api.getBySlug('');
  const articleSlot = document.getElementById('ntfDetailArticle');

  if (!item) {
    document.title = 'Thông báo không còn khả dụng — CASIC.VN';
    if (articleSlot) {
      articleSlot.innerHTML =
        '<div class="ntf-detail-card" style="text-align:center;padding:48px 24px;">' +
        '  <h1 class="ntf-detail-title" style="margin-bottom:12px;">Thông báo không tồn tại hoặc đã được thu hồi</h1>' +
        '  <p class="ntf-detail-lead" style="max-width:560px;margin:0 auto 24px;">Thông báo bạn đang truy cập có thể đã được quản trị viên thu hồi, hết hạn hiển thị hoặc thuộc quyền riêng tư của tài khoản khác.</p>' +
        '  <a class="btn btn--outline" href="thong-bao.html">← Quay lại Trung tâm thông báo</a>' +
        '</div>';
    }
    const relatedBand = document.querySelector('.ntf-related-band');
    if (relatedBand) relatedBand.style.display = 'none';
    return;
  }

  // Automatically mark read on visit & update document metadata
  api.markAsRead(item.id);
  document.title = item.title + ' — Trung tâm thông báo CASIC.VN';

  const cat = item.categoryMeta;
  const catCrumb = document.getElementById('ntfDetailCatCrumb');
  const titleCrumb = document.getElementById('ntfDetailTitleCrumb');
  if (catCrumb) {
    catCrumb.textContent = cat.label;
    catCrumb.setAttribute('href', 'thong-bao.html?danh-muc=' + encodeURIComponent(cat.key));
  }
  if (titleCrumb) {
    titleCrumb.textContent = item.title;
  }

  // Build Detail Article HTML
  const calSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
  const pinSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
  const srcSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/></svg>';

  const highlightsHtml =
    Array.isArray(item.highlights) && item.highlights.length > 0
      ? '<div class="ntf-detail-highlights">' +
        '  <h2>Điểm nhấn thông tin</h2>' +
        '  <ul>' +
        item.highlights.map(function (h) { return '<li>' + escapeHtml(h) + '</li>'; }).join('') +
        '  </ul>' +
        '</div>'
      : '';

  const galleryHtml =
    Array.isArray(item.gallery) && item.gallery.length > 0
      ? '<section class="ntf-detail-section" aria-label="Thư viện hình ảnh">' +
        '  <h2 class="ntf-detail-section__title">Thư viện hình ảnh (' + item.gallery.length + ' ảnh)</h2>' +
        '  <div class="ntf-detail-gallery">' +
        item.gallery
          .map(function (g) {
            return (
              '<figure class="ntf-gallery-item">' +
              '  <img src="' + escapeHtml(g.src) + '" alt="' + escapeHtml(g.caption || item.title) + '" loading="lazy" data-lightbox-img>' +
              (g.caption ? '  <figcaption>' + escapeHtml(g.caption) + '</figcaption>' : '') +
              '</figure>'
            );
          })
          .join('') +
        '  </div>' +
        '</section>'
      : '';

  const attachmentsHtml =
    Array.isArray(item.attachments) && item.attachments.length > 0
      ? '<section class="ntf-detail-section" aria-label="Tài liệu đính kèm">' +
        '  <h2 class="ntf-detail-section__title">Tài liệu đính kèm</h2>' +
        '  <div class="ntf-attachments">' +
        item.attachments
          .map(function (att, idx) {
            const actionBtn = att.url
              ? '<a class="ntf-attach-btn" href="' + escapeHtml(att.url) + '">Mở bài viết chi tiết →</a>'
              : '<button type="button" class="ntf-attach-btn" data-download-demo="' + idx + '">Tải tài liệu mẫu ↓</button>';
            return (
              '<div class="ntf-attach-item">' +
              '  <div class="ntf-attach-left">' +
              '    <span class="ntf-attach-badge">' + escapeHtml(att.type || 'DOC') + '</span>' +
              '    <div class="ntf-attach-info">' +
              '      <strong>' + escapeHtml(att.label || att.name) + '</strong>' +
              '      <span>' + escapeHtml(att.name) + ' • ' + escapeHtml(att.size || '') + '</span>' +
              '    </div>' +
              '  </div>' +
              actionBtn +
              '</div>'
            );
          })
          .join('') +
        '  </div>' +
        '</section>'
      : '';

  const isEventItem = item.category === 'su-kien';
  const eventRegBtnHtml = isEventItem
    ? '<button type="button" class="ntf-event-reg-btn" data-event-register' +
      ' data-event-slug="' + escapeHtml(item.slug) + '"' +
      ' data-event-category="' + escapeHtml(cat.label) + '"' +
      ' data-event-title="' + escapeHtml(item.title) + '"' +
      ' data-event-time="' + escapeHtml(item.eventTime || item.displayDate) + '"' +
      ' data-event-location="' + escapeHtml(item.location || 'TP. Cần Thơ') + '"' +
      ' data-event-organizer="' + escapeHtml(item.sourceLabel || 'Sở KH&CN TP. Cần Thơ • CASIC') + '">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">' +
      '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>' +
      '<line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>' +
      '</svg>' +
      '<span>Đăng ký tham gia sự kiện</span>' +
      '</button>'
    : '';

  if (articleSlot) {
    articleSlot.innerHTML =
      '<div class="ntf-detail-card">' +
      '  <header class="ntf-detail-head">' +
      '    <div class="ntf-card-badges">' +
      '      <a class="ntf-cat-chip" href="thong-bao.html?danh-muc=' + escapeHtml(cat.key) + '" style="--cat-bg:' + escapeHtml(cat.softBg) + ';--cat-border:' + escapeHtml(cat.border) + ';--cat-accent:' + escapeHtml(cat.accent) + ';">' +
      cat.icon + '<span>' + escapeHtml(cat.label) + '</span></a>' +
      '      <span class="ntf-state-pill ntf-state-pill--read">Đã đọc</span>' +
      '    </div>' +
      '    <h1 class="ntf-detail-title">' + escapeHtml(item.title) + '</h1>' +
      '    <p class="ntf-detail-lead">' + escapeHtml(item.summary) + '</p>' +
      '    <div class="ntf-detail-meta">' +
      '      <div class="ntf-detail-meta__items">' +
      '        <span class="ntf-detail-meta__item">' + calSvg + '<span>Đăng lúc: <strong>' + escapeHtml(item.displayDate) + ' • ' + escapeHtml(item.displayTime) + '</strong></span></span>' +
      (item.sourceLabel ? '<span class="ntf-detail-meta__item">' + srcSvg + '<strong>' + escapeHtml(item.sourceLabel) + '</strong></span>' : '') +
      (item.location ? '<span class="ntf-detail-meta__item">' + pinSvg + '<span>' + escapeHtml(item.location) + '</span></span>' : '') +
      '      </div>' +
      eventRegBtnHtml +
      '    </div>' +
      '  </header>' +
      '  <figure class="ntf-detail-cover">' +
      '    <div class="ntf-detail-cover__frame">' +
      '      <img src="' + escapeHtml(item.image) + '"' + (item.imageMediaKey ? (' data-media-key="' + escapeHtml(item.imageMediaKey) + '"') : '') + ' alt="' + escapeHtml(item.title) + '" data-lightbox-img>' +
      '    </div>' +
      (item.imageCaption ? '    <figcaption>' + escapeHtml(item.imageCaption) + '</figcaption>' : '') +
      '  </figure>' +
      '  <div class="ntf-detail-prose">' +
      (item.contentHtml && String(item.contentHtml).trim()
        ? sanitizeRichHtml(item.contentHtml)
        : (Array.isArray(item.content) ? item.content : []).map(function (p) { return '<p>' + escapeHtml(p) + '</p>'; }).join('')) +
      '  </div>' +
      highlightsHtml +
      galleryHtml +
      attachmentsHtml +
      '  <div class="ntf-share-box">' +
      '    <div class="ntf-share-box__copy">' +
      '      <strong>Chia sẻ thông báo này</strong>' +
      '      <span>Lan tỏa thông tin chính thức từ Trung tâm CASIC TP. Cần Thơ</span>' +
      '    </div>' +
      '    <div class="ntf-share-btns">' +
      '      <button type="button" class="ntf-share-btn" data-ntf-share="zalo">' +
      '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>' +
      '        <span>Chia sẻ Zalo</span>' +
      '      </button>' +
      '      <button type="button" class="ntf-share-btn" data-ntf-share="facebook">' +
      '        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.33-.04-1.56-.14-2.86-.14C11.93 2 10 3.66 10 6.7v2.8H7v4h3V22h4v-8.5z"/></svg>' +
      '        <span>Facebook</span>' +
      '      </button>' +
      '      <button type="button" class="ntf-share-btn" data-ntf-share="copy">' +
      '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>' +
      '        <span>Sao chép liên kết</span>' +
      '      </button>' +
      '      <button type="button" class="ntf-share-btn" data-ntf-share="print">' +
      '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>' +
      '        <span>In thông báo</span>' +
      '      </button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="ntf-detail-footer-nav">' +
      '    <a class="btn btn--outline" href="thong-bao.html">← Quay lại danh sách thông báo</a>' +
      (item.relatedArticleUrl
        ? '    <a class="btn btn--champagne" href="' + escapeHtml(item.relatedArticleUrl) + '">Xem bài viết đầy đủ →</a>'
        : '    <a class="btn btn--champagne" href="contact.html#contact-form">Liên hệ &amp; Kết nối CASIC →</a>') +
      '  </div>' +
      '</div>';
  }

  // Render Related Notifications (3 cards prioritizing same category)
  const relatedGrid = document.getElementById('ntfRelatedGrid');
  if (relatedGrid) {
    const others = api
      .getAll()
      .filter(function (n) { return n.id !== item.id; })
      .sort(function (a, b) {
        const aSame = a.category === item.category ? 1 : 0;
        const bSame = b.category === item.category ? 1 : 0;
        if (bSame !== aSame) return bSame - aSame;
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      })
      .slice(0, 3);

    const arrSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
    relatedGrid.innerHTML = others
      .map(function (rel) {
        const rCat = rel.categoryMeta;
        const href = 'chi-tiet-thong-bao.html?id=' + encodeURIComponent(rel.id);
        return (
          '<article class="ntf-card ' + (rel.isRead ? 'is-read' : 'is-unread') + '">' +
          '  <a class="ntf-card__media" href="' + escapeHtml(href) + '" data-open-notif="' + escapeHtml(rel.id) + '">' +
          '    <img src="' + escapeHtml(rel.image) + '"' + (rel.imageMediaKey ? (' data-media-key="' + escapeHtml(rel.imageMediaKey) + '"') : '') + ' alt="' + escapeHtml(rel.title) + '" loading="lazy">' +
          '    <span class="ntf-card__cat-float" style="--cat-accent:' + escapeHtml(rCat.accent) + ';">' + rCat.icon + '<span>' + escapeHtml(rCat.shortLabel) + '</span></span>' +
          (rel.isRead ? '' : '    <span class="ntf-card__unread-flag">Mới</span>') +
          '  </a>' +
          '  <div class="ntf-card__body">' +
          '    <div class="ntf-card__meta">' +
          '      <span class="ntf-meta-time">' + calSvg + '<span>' + escapeHtml(rel.displayDate) + ' • ' + escapeHtml(rel.displayTime) + '</span></span>' +
          '      <span class="ntf-state-pill ' + (rel.isRead ? 'ntf-state-pill--read' : 'ntf-state-pill--unread') + '">' + (rel.isRead ? 'Đã đọc' : 'Chưa đọc') + '</span>' +
          '    </div>' +
          '    <h3 class="ntf-card__title"><a href="' + escapeHtml(href) + '" data-open-notif="' + escapeHtml(rel.id) + '">' + escapeHtml(rel.title) + '</a></h3>' +
          '    <p class="ntf-card__desc">' + escapeHtml(rel.summary) + '</p>' +
          '    <div class="ntf-card__foot">' +
          '      <a class="ntf-card__cta" href="' + escapeHtml(href) + '" data-open-notif="' + escapeHtml(rel.id) + '"><span>Xem chi tiết</span>' + arrSvg + '</a>' +
          '    </div>' +
          '  </div>' +
          '</article>'
        );
      })
      .join('');
  }

  // Share & Demo Attachment Actions
  document.addEventListener('click', function (e) {
    const shareBtn = e.target.closest('[data-ntf-share]');
    if (shareBtn) {
      const type = shareBtn.getAttribute('data-ntf-share');
      const url = window.location.href;
      const enc = encodeURIComponent(url);
      if (type === 'facebook') {
        window.open('https://www.facebook.com/sharer/sharer.php?u=' + enc, '_blank', 'noopener,noreferrer,width=640,height=480');
      } else if (type === 'zalo') {
        window.open('https://sp.zalo.me/share_inline?link=' + enc, '_blank', 'noopener,noreferrer,width=640,height=540');
      } else if (type === 'print') {
        window.print();
      } else if (type === 'copy') {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            showToast('Đã sao chép liên kết thông báo!');
          }).catch(function () {
            showToast('Vui lòng sao chép liên kết từ thanh địa chỉ.');
          });
        } else {
          showToast('Đã sao chép liên kết thông báo!');
        }
      }
      return;
    }

    const dlBtn = e.target.closest('[data-download-demo]');
    if (dlBtn) {
      const idx = parseInt(dlBtn.getAttribute('data-download-demo'), 10);
      const att = item.attachments && item.attachments[idx];
      if (!att) return;
      const contentText =
        'TRUNG TÂM KHỞI NGHIỆP VÀ ĐỔI MỚI SÁNG TẠO TP. CẦN THƠ (CASIC)\n' +
        'TÀI LIỆU MẪU KIỂM THỬ GIAO DIỆN THÔNG BÁO (SẴN SÀNG KẾT NỐI API/BACKEND)\n' +
        '======================================================================\n\n' +
        'Tiêu đề: ' + item.title + '\n' +
        'Danh mục: ' + cat.label + '\n' +
        'Thời gian đăng: ' + item.displayDate + ' ' + item.displayTime + '\n' +
        'Đơn vị nguồn: ' + (item.sourceLabel || 'CASIC TP. Cần Thơ') + '\n' +
        (item.location ? 'Địa điểm: ' + item.location + '\n' : '') +
        '\nTóm tắt:\n' + item.summary + '\n\nNội dung chi tiết:\n' +
        (item.content || []).join('\n\n') + '\n';
      const blob = new Blob([contentText], { type: 'text/plain;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = att.name || 'thong-bao-casic.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(blobUrl); }, 1000);
      showToast('Đã tải xuống tài liệu tóm tắt: ' + (att.name || 'thong-bao-casic.txt'));
      return;
    }

    const relLink = e.target.closest('[data-open-notif]');
    if (relLink) {
      const id = relLink.getAttribute('data-open-notif');
      if (id) api.markAsRead(id);
    }
  });

  // Fullscreen Lightbox for Cover & Gallery Images
  const imgs = Array.from(document.querySelectorAll('[data-lightbox-img]'));
  if (imgs.length > 0) {
    let lb = null;
    let lbImg = null;
    let lbCap = null;
    let lbCount = null;
    let curr = 0;

    function mountLb() {
      if (lb) return;
      lb = document.createElement('div');
      lb.className = 'ntf-lightbox';
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.innerHTML =
        '<button type="button" class="ntf-lightbox__btn ntf-lightbox__close" aria-label="Đóng">✕</button>' +
        '<button type="button" class="ntf-lightbox__btn ntf-lightbox__prev" aria-label="Ảnh trước">‹</button>' +
        '<img class="ntf-lightbox__img" alt="">' +
        '<div class="ntf-lightbox__caption"></div>' +
        '<div class="ntf-lightbox__counter"></div>' +
        '<button type="button" class="ntf-lightbox__btn ntf-lightbox__next" aria-label="Ảnh tiếp theo">›</button>';
      document.body.appendChild(lb);
      lbImg = lb.querySelector('.ntf-lightbox__img');
      lbCap = lb.querySelector('.ntf-lightbox__caption');
      lbCount = lb.querySelector('.ntf-lightbox__counter');

      lb.querySelector('.ntf-lightbox__close').addEventListener('click', closeLb);
      lb.querySelector('.ntf-lightbox__prev').addEventListener('click', function () { showLb(curr - 1); });
      lb.querySelector('.ntf-lightbox__next').addEventListener('click', function () { showLb(curr + 1); });
      lb.addEventListener('click', function (ev) { if (ev.target === lb) closeLb(); });
      document.addEventListener('keydown', function (ev) {
        if (!lb || !lb.classList.contains('is-open')) return;
        if (ev.key === 'Escape') closeLb();
        else if (ev.key === 'ArrowLeft') showLb(curr - 1);
        else if (ev.key === 'ArrowRight') showLb(curr + 1);
      });
    }

    function showLb(idx) {
      curr = ((idx % imgs.length) + imgs.length) % imgs.length;
      const t = imgs[curr];
      const fig = t.closest('figure');
      const cap = fig && fig.querySelector('figcaption') ? fig.querySelector('figcaption').textContent.trim() : t.alt;
      lbImg.src = t.getAttribute('src');
      lbImg.alt = t.alt || '';
      lbCap.textContent = cap || '';
      lbCount.textContent = imgs.length > 1 ? (curr + 1) + ' / ' + imgs.length : '';
    }

    function closeLb() {
      if (!lb) return;
      lb.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    imgs.forEach(function (img, idx) {
      img.addEventListener('click', function () {
        mountLb();
        showLb(idx);
        lb.classList.add('is-open');
        document.body.style.overflow = 'hidden';
      });
    });
  }

  if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
    window.CASIC_MEDIA_STORE.hydrateImages(document.body);
  }

  // Live reload when Admin edits, withdraws, or deletes this notification in another tab
  if (typeof api.subscribe === 'function') {
    api.subscribe(function (detail) {
      if (!detail || (detail.reason !== 'storage-sync' && detail.reason !== 'new-notification' && detail.reason !== 'auth-changed')) return;
      const fresh = idParam ? (api.getById ? api.getById(idParam) : api.getBySlug(idParam)) : api.getBySlug('');
      if (!fresh && articleSlot) {
        articleSlot.innerHTML =
          '<div class="ntf-detail-card" style="text-align:center;padding:42px 24px;">' +
            '<h1 class="ntf-detail-title">Thông báo không tồn tại hoặc đã được thu hồi</h1>' +
            '<p class="ntf-detail-lead">Thông báo này đã được quản trị viên thu hồi, ẩn hoặc hết hạn hiển thị.</p>' +
            '<a class="btn btn--outline" href="thong-bao.html">← Quay lại Trung tâm thông báo</a>' +
          '</div>';
      } else if (fresh && (
        fresh.title !== item.title ||
        fresh.summary !== item.summary ||
        fresh.image !== item.image ||
        fresh.imageMediaKey !== item.imageMediaKey ||
        fresh.contentHtml !== item.contentHtml
      )) {
        window.location.reload();
      }
    });
  }
})();
