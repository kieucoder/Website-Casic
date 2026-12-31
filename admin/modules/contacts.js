/* ============================================================================
   CASIC ADMIN — MODULE 15A: QUẢN LÝ LIÊN HỆ (PURE MPA — ZERO MODALS)
   File: admin/modules/contacts.js
   Pages: contacts, contact-create, contact-detail, contact-delete
   ============================================================================ */

(function (global) {
  'use strict';

  var TOPICS = [
    'Hợp tác tổ chức sự kiện',
    'Đăng ký tham quan STEAM/STEM',
    'Tư vấn sở hữu trí tuệ',
    'Thuê không gian làm việc',
    'Chuyển đổi số',
    'Kết nối đối tác',
    'Hỗ trợ kỹ thuật',
    'Hợp tác đào tạo'
  ];

  var st = { q: '', status: 'all', page: 1 };

  function renderList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var filtered = db.contacts.filter(function (c) {
      if (st.status !== 'all' && c.status !== st.status) return false;
      if (st.q) {
        var hay = (c.code + ' ' + c.fullName + ' ' + c.email + ' ' + c.title + ' ' + c.topic).toLowerCase();
        if (hay.indexOf(st.q.toLowerCase()) === -1) return false;
      }
      return true;
    });
    var pg = UI.paginate(filtered, st.page, db.settings.defaultPageSize || 8);
    st.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Quản lý Liên hệ</h1><p class="adm-page-sub">Tiếp nhận, phân loại, phản hồi và lưu lịch sử xử lý yêu cầu liên hệ gửi tới CASIC.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--primary" href="contact-create.html">+ Thêm yêu cầu liên hệ</a></div>' +
      '</div>' +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="ctSearchIn" placeholder="Tìm mã liên hệ, họ tên, tiêu đề..." value="' + UI.esc(st.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="ctStatusSel">' +
            '<option value="all">Tất cả trạng thái</option>' +
            '<option value="new"' + (st.status === 'new' ? ' selected' : '') + '>Mới tiếp nhận</option>' +
            '<option value="processing"' + (st.status === 'processing' ? ' selected' : '') + '>Đang xử lý</option>' +
            '<option value="replied"' + (st.status === 'replied' ? ' selected' : '') + '>Đã phản hồi</option>' +
            '<option value="completed"' + (st.status === 'completed' ? ' selected' : '') + '>Hoàn thành</option>' +
            '<option value="closed"' + (st.status === 'closed' ? ' selected' : '') + '>Đã đóng</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Mã</th><th>Người gửi</th><th>Tiêu đề &amp; Phân loại</th><th>Ngày gửi</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (c) {
              return '<tr>' +
                '<td><span class="adm-table__code">' + UI.esc(c.code) + '</span></td>' +
                '<td><span class="adm-table__primary">' + UI.esc(c.fullName) + '</span><span class="adm-table__sub">' + UI.esc(c.email + ' • ' + c.phone) + '</span></td>' +
                '<td><span class="adm-table__primary">' + UI.esc(c.title) + '</span><span class="adm-table__sub">' + UI.esc(c.topic) + '</span></td>' +
                '<td>' + UI.formatDateTimeVN(c.sentAt) + '</td>' +
                '<td>' + UI.badge(c.status) + '</td>' +
                '<td><div class="adm-row-actions">' +
                  '<a class="adm-btn adm-btn--primary adm-btn--xs" href="contact-detail.html?id=' + encodeURIComponent(c.id) + '">Chi tiết &amp; Phản hồi</a>' +
                  '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="contact-delete.html?id=' + encodeURIComponent(c.id) + '">Xóa</a>' +
                '</div></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="6"><div class="adm-empty"><div class="adm-empty__title">Không có yêu cầu liên hệ phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +
        UI.renderPaginationHtml(pg) +
      '</div>';

    UI.bindPagination(container, function (p) { st.page = p; renderList(container, ctx); });
    document.getElementById('ctSearchIn').addEventListener('input', function (e) { st.q = e.target.value; st.page = 1; renderList(container, ctx); });
    document.getElementById('ctStatusSel').addEventListener('change', function (e) { st.status = e.target.value; st.page = 1; renderList(container, ctx); });
  }

  function renderCreate(container) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Thêm yêu cầu liên hệ</h1><p class="adm-page-sub">Ghi nhận yêu cầu liên hệ qua hotline, email hoặc trực tiếp tại quầy CASIC.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="contacts.html">← Quay lại Liên hệ</a></div>' +
      '</div>' +
      '<form id="ctCreateForm" class="adm-form-layout" novalidate>' +
        '<div id="ctCreateErr" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin người gửi &amp; Nội dung</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Họ và tên <span class="adm-req">*</span></label><input class="adm-input" name="fullName" required></div>' +
            '<div class="adm-field"><label class="adm-label">Số điện thoại</label><input class="adm-input" name="phone"></div>' +
            '<div class="adm-field"><label class="adm-label">Email <span class="adm-req">*</span></label><input class="adm-input" type="email" name="email" required></div>' +
            '<div class="adm-field"><label class="adm-label">Phân loại chủ đề</label><select class="adm-select" name="topic">' +
              TOPICS.map(function (t) { return '<option value="' + UI.esc(t) + '">' + UI.esc(t) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Tiêu đề <span class="adm-req">*</span></label><input class="adm-input" name="title" required></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Nội dung liên hệ <span class="adm-req">*</span></label><textarea class="adm-textarea" name="content" required></textarea></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span></span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="contacts.html">Hủy bỏ</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary">Tạo yêu cầu liên hệ</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('ctCreateForm');
    var errEl = document.getElementById('ctCreateErr');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var now = new Date().toISOString();
      var payload = {
        code: 'LH-2026-' + String(db.contacts.length + 1).padStart(3, '0'),
        fullName: form.fullName.value.trim(),
        phone: form.phone.value.trim(),
        email: form.email.value.trim(),
        topic: form.topic.value,
        title: form.title.value.trim(),
        content: form.content.value.trim(),
        sentAt: now,
        status: 'new',
        history: [{ at: now, text: 'Tiếp nhận yêu cầu liên hệ mới.' }]
      };
      if (!payload.fullName || !payload.email || !payload.title || !payload.content) {
        errEl.textContent = 'Vui lòng nhập đầy đủ Họ tên, Email, Tiêu đề và Nội dung.';
        errEl.hidden = false;
        return;
      }
      DS.upsertItem('contacts', null, payload, { module: 'Quản lý liên hệ', prefix: 'ct', detail: 'Thêm liên hệ ' + payload.code });
      UI.go('contacts.html', 'Đã thêm yêu cầu liên hệ ' + payload.code + '.', 'success');
    });
  }

  function renderDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var c = db.contacts.find(function (x) { return x.id === ctx.id; });
    if (!c) { UI.renderNotFound(container, { backHref: 'contacts.html', backLabel: 'Quay lại Liên hệ' }); return; }

    var isCompletedLocked = DS.isCompletedStatus(c.status);

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Chi tiết liên hệ ' + UI.esc(c.code) + '</h1><p class="adm-page-sub">' + UI.esc(c.title) + '</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="contacts.html">← Quay lại Liên hệ</a>' +
          '<a class="adm-btn adm-btn--danger-outline" href="contact-delete.html?id=' + encodeURIComponent(c.id) + '">Xóa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-detail-layout">' +
        '<div class="adm-detail-stack">' +
          '<div class="adm-form-card">' +
            '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Nội dung yêu cầu liên hệ</h2>' + UI.badge(c.status) + '</div>' +
            '<div class="adm-form-card__body"><dl class="adm-dl">' +
              '<div class="adm-dl__item"><dt>Mã liên hệ</dt><dd><span class="adm-table__code">' + UI.esc(c.code) + '</span></dd></div>' +
              '<div class="adm-dl__item"><dt>Ngày gửi</dt><dd>' + UI.formatDateTimeVN(c.sentAt) + '</dd></div>' +
              '<div class="adm-dl__item"><dt>Họ tên người gửi</dt><dd>' + UI.esc(c.fullName) + '</dd></div>' +
              '<div class="adm-dl__item"><dt>Email &amp; Điện thoại</dt><dd>' + UI.esc(c.email + ' • ' + (c.phone || '—')) + '</dd></div>' +
              '<div class="adm-dl__item adm-dl__item--full"><dt>Phân loại chủ đề</dt><dd>' + UI.esc(c.topic) + '</dd></div>' +
              '<div class="adm-dl__item adm-dl__item--full"><dt>Tiêu đề</dt><dd>' + UI.esc(c.title) + '</dd></div>' +
              '<div class="adm-dl__item adm-dl__item--full"><dt>Nội dung chi tiết</dt><dd>' + UI.esc(c.content) + '</dd></div>' +
            '</dl></div>' +
          '</div>' +
          UI.renderStatusHistoryCard(c) +
        '</div>' +
        '<aside class="adm-action-panel">' +
          '<div class="adm-action-panel__head">Phân loại &amp; Phản hồi</div>' +
          '<div class="adm-action-panel__body">' +
            (isCompletedLocked
              ? UI.renderReopenPanel({
                  collection: 'contacts',
                  id: c.id,
                  code: c.code,
                  targets: [
                    { value: 'processing', label: 'Đang xử lý' },
                    { value: 'replied', label: 'Đã phản hồi' },
                    { value: 'new', label: 'Mới tiếp nhận' }
                  ]
                })
              : (
                '<form id="ctReplyForm" style="display:flex;flex-direction:column;gap:12px;">' +
                  '<div class="adm-field"><label class="adm-label">Phân loại chủ đề</label><select class="adm-select" name="topic">' +
                    TOPICS.map(function (t) { return '<option value="' + UI.esc(t) + '"' + (c.topic === t ? ' selected' : '') + '>' + UI.esc(t) + '</option>'; }).join('') +
                  '</select></div>' +
                  '<div class="adm-field"><label class="adm-label">Trạng thái xử lý</label><select class="adm-select" name="status">' +
                    '<option value="new"' + (c.status === 'new' ? ' selected' : '') + '>Mới tiếp nhận</option>' +
                    '<option value="processing"' + (c.status === 'processing' ? ' selected' : '') + '>Đang xử lý</option>' +
                    '<option value="replied"' + (c.status === 'replied' ? ' selected' : '') + '>Đã phản hồi</option>' +
                    '<option value="completed"' + (c.status === 'completed' ? ' selected' : '') + '>Hoàn thành (Khóa)</option>' +
                    '<option value="closed"' + (c.status === 'closed' ? ' selected' : '') + '>Đã đóng</option>' +
                  '</select></div>' +
                  '<div class="adm-field"><label class="adm-label">Nội dung phản hồi / Ghi chú xử lý</label><textarea class="adm-textarea" name="replyText" placeholder="Nhập nội dung phản hồi gửi khách hàng hoặc ghi chú nội bộ..."></textarea></div>' +
                  '<button type="submit" class="adm-btn adm-btn--primary">Lưu cập nhật &amp; Phản hồi</button>' +
                '</form>'
              )) +
          '</div>' +
        '</aside>' +
      '</div>';

    if (isCompletedLocked) {
      UI.bindReopenPanel(container, {
        collection: 'contacts',
        id: c.id,
        code: c.code,
        onReopened: function () { ctx.refresh(); }
      });
      return;
    }

    document.getElementById('ctReplyForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      var txt = f.replyText.value.trim();
      var hist = (c.history || []).slice();
      hist.push({ at: new Date().toISOString(), text: txt ? ('Phản hồi (' + f.status.value + '): ' + txt) : ('Cập nhật phân loại "' + f.topic.value + '" • trạng thái ' + f.status.value), immutable: true });
      var res = DS.upsertItem('contacts', c.id, { topic: f.topic.value, status: f.status.value, history: hist }, { module: 'Quản lý liên hệ', detail: 'Xử lý liên hệ ' + c.code, reason: txt || ('Cập nhật trạng thái ' + f.status.value) });
      if (!res.ok) { UI.toast(res.message, 'danger'); return; }
      UI.toast(f.status.value === 'completed'
        ? ('Đã chuyển liên hệ ' + c.code + ' sang HOÀN THÀNH và khóa quy trình chỉnh sửa trạng thái.')
        : ('Đã lưu phản hồi và cập nhật trạng thái liên hệ ' + c.code + '.'), 'success');
      ctx.refresh();
    });
  }

  function renderDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var c = db.contacts.find(function (x) { return x.id === ctx.id; });
    if (!c) { UI.renderNotFound(container, { backHref: 'contacts.html', backLabel: 'Quay lại Liên hệ' }); return; }

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa yêu cầu liên hệ',
      backHref: 'contacts.html',
      heading: 'Xóa yêu cầu liên hệ ' + c.code + '?',
      summary: [
        { label: 'Mã liên hệ', value: c.code },
        { label: 'Trạng thái', rawHtml: UI.badge(c.status) },
        { label: 'Người gửi', value: c.fullName + ' (' + c.email + ')' },
        { label: 'Tiêu đề', value: c.title, full: true }
      ],
      onConfirm: function () {
        DS.deleteItem('contacts', c.id, { module: 'Quản lý liên hệ', detail: 'Xóa liên hệ ' + c.code });
        UI.go('contacts.html', 'Đã xóa yêu cầu liên hệ ' + c.code + '.', 'success');
      }
    });
  }

  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES.contacts = { render: renderList };
  global.CASIC_ADMIN_MODULES['contact-create'] = { render: renderCreate };
  global.CASIC_ADMIN_MODULES['contact-detail'] = { render: renderDetail };
  global.CASIC_ADMIN_MODULES['contact-delete'] = { render: renderDelete };
})(window);
