/* ============================================================================
   CASIC ADMIN — MODULE 10: QUẢN LÝ THÔNG BÁO (PURE MPA — ZERO MODALS)
   File: admin/modules/notifications.js
   Pages: notifications, notification-create, notification-edit,
          notification-detail, notification-delete
   ============================================================================ */

(function (global) {
  'use strict';

  var NOTIF_TYPES = ['Sự kiện', 'Tin tức', 'Đặt phòng', 'Đổi lịch', 'Hủy lịch', 'Tư vấn', 'Hệ thống', 'Tài khoản'];
  var FORM_NOTIF_TYPES = ['Sự kiện', 'Tin tức'];
  var st = { q: '', type: 'all', read: 'all', page: 1 };

  function renderList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var filtered = db.notifications.filter(function (n) {
      if (st.type !== 'all' && n.type !== st.type) return false;
      if (st.read === 'unread' && n.isRead) return false;
      if (st.read === 'read' && !n.isRead) return false;
      if (st.q) {
        var hay = (n.title + ' ' + n.content + ' ' + n.recipient + ' ' + n.type).toLowerCase();
        if (hay.indexOf(st.q.toLowerCase()) === -1) return false;
      }
      return true;
    });
    var pg = UI.paginate(filtered, st.page, db.settings.defaultPageSize || 8);
    st.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Quản lý Thông báo</h1><p class="adm-page-sub">Quản lý 07 nhóm thông báo hệ thống, xem trước nội dung và trạng thái đã đọc/chưa đọc.</p></div>' +
        '<div class="adm-page-actions">' +
          '<button type="button" class="adm-btn adm-btn--outline" id="ntfAllReadBtn">Đánh dấu tất cả đã đọc</button>' +
          '<a class="adm-btn adm-btn--primary" href="notification-create.html">+ Tạo thông báo mới</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="ntfSearchIn" placeholder="Tìm tiêu đề, người nhận, nội dung..." value="' + UI.esc(st.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="ntfTypeSel">' +
            '<option value="all">Tất cả 07 loại</option>' +
            NOTIF_TYPES.map(function (t) { return '<option value="' + UI.esc(t) + '"' + (st.type === t ? ' selected' : '') + '>' + UI.esc(t) + '</option>'; }).join('') +
          '</select>' +
          '<select class="adm-filter-select" id="ntfReadSel">' +
            '<option value="all">Tất cả trạng thái</option>' +
            '<option value="unread"' + (st.read === 'unread' ? ' selected' : '') + '>Chưa đọc</option>' +
            '<option value="read"' + (st.read === 'read' ? ' selected' : '') + '>Đã đọc</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Loại</th><th>Tiêu đề &amp; Nội dung</th><th>Người nhận</th><th>Ngày gửi</th><th>Hiển thị Web</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (n) {
              var rawSt = String(n.status || '').toLowerCase();
              var pubSt = rawSt === 'active'
                ? 'published'
                : (n.status || (String(n.recipient || '').toLowerCase().indexOf('tất cả') !== -1 ? 'published' : 'internal'));
              var typeMap = { booking: 'Đặt phòng', consulting: 'Tư vấn', event: 'Sự kiện', system: 'Hệ thống' };
              var displayType = typeMap[String(n.type || '').toLowerCase()] || n.type || 'Hệ thống';
              var thumbHtml = (n.image || n.imageMediaKey)
                ? '<img class="adm-table__thumb" src="' + UI.esc(UI.imgUrl(n.image)) + '"' + UI.mediaKeyAttr(n) + ' alt="" style="width:48px;height:36px;object-fit:cover;border-radius:6px;flex-shrink:0;">'
                : '';
              return '<tr>' +
                '<td style="white-space:nowrap;"><span class="adm-badge adm-badge--info">' + UI.esc(displayType) + '</span></td>' +
                '<td><div style="display:flex;align-items:center;gap:10px;">' + thumbHtml + '<div><span class="adm-table__primary">' + UI.esc(n.title) + '</span><span class="adm-table__sub">' + UI.esc(String(n.content || n.body || '').slice(0, 90)) + '</span></div></div></td>' +
                '<td style="white-space:nowrap;">' + UI.esc(n.recipient || 'CASIC Administrator') + '</td>' +
                '<td style="white-space:nowrap;">' + UI.formatDateTimeVN(n.sentAt || n.createdAt) + '</td>' +
                '<td style="white-space:nowrap;"><div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:nowrap;white-space:nowrap;">' + UI.badge(pubSt) + UI.badge(n.isRead ? 'read' : 'unread') + '</div></td>' +
                '<td><div class="adm-row-actions">' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="notification-detail.html?id=' + encodeURIComponent(n.id) + '">Xem</a>' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="notification-edit.html?id=' + encodeURIComponent(n.id) + '">Sửa</a>' +
                  '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-ntf-pub="' + n.id + '">' + (pubSt === 'published' ? 'Ẩn' : 'Xuất bản') + '</button>' +
                  '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="notification-delete.html?id=' + encodeURIComponent(n.id) + '">Xóa</a>' +
                '</div></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="6"><div class="adm-empty"><div class="adm-empty__title">Không có thông báo phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +
        UI.renderPaginationHtml(pg) +
      '</div>';

    if (global.CASIC_MEDIA_STORE && typeof global.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      global.CASIC_MEDIA_STORE.hydrateImages(container);
    }

    UI.bindPagination(container, function (p) { st.page = p; renderList(container, ctx); });
    document.getElementById('ntfSearchIn').addEventListener('input', function (e) { st.q = e.target.value; st.page = 1; renderList(container, ctx); });
    document.getElementById('ntfTypeSel').addEventListener('change', function (e) { st.type = e.target.value; st.page = 1; renderList(container, ctx); });
    document.getElementById('ntfReadSel').addEventListener('change', function (e) { st.read = e.target.value; st.page = 1; renderList(container, ctx); });
    container.querySelectorAll('[data-ntf-pub]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = db.notifications.find(function (x) { return x.id === btn.getAttribute('data-ntf-pub'); });
        if (!item) return;
        var cur = item.status || (String(item.recipient || '').toLowerCase().indexOf('tất cả') !== -1 ? 'published' : 'internal');
        var next = cur === 'published' ? 'hidden' : 'published';
        DS.upsertItem('notifications', item.id, { status: next }, { module: 'Thông báo', detail: (next === 'published' ? 'Xuất bản' : 'Ẩn') + ' thông báo ' + item.title });
        UI.toast(next === 'published' ? 'Đã xuất bản thông báo lên chuông Website CASIC.' : 'Đã ẩn thông báo khỏi Website.', 'success');
        ctx.refresh();
      });
    });
    document.getElementById('ntfAllReadBtn').addEventListener('click', function () {
      DS.markAllNotificationsRead();
      UI.toast('Đã đánh dấu toàn bộ thông báo là đã đọc.', 'success');
      ctx.refresh();
    });
  }

  function renderFormPage(container, ctx, isEdit) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var n = isEdit ? db.notifications.find(function (x) { return x.id === ctx.id; }) : null;
    if (isEdit && !n) { UI.renderNotFound(container, { backHref: 'notifications.html', backLabel: 'Quay lại Thông báo' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + (isEdit ? 'Chỉnh sửa thông báo' : 'Tạo thông báo mới') + '</h1><p class="adm-page-sub">Soạn thông báo gửi đến người dùng hoặc nhóm quản trị CASIC.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="notifications.html">← Quay lại Thông báo</a></div>' +
      '</div>' +
      '<form id="ntfFormPage" class="adm-form-layout" novalidate>' +
        '<div id="ntfFormErr" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Nội dung thông báo</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Người nhận <span class="adm-req">*</span></label><input class="adm-input" name="recipient" required value="' + UI.esc(n ? n.recipient : 'Tất cả người dùng') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Loại thông báo</label><select class="adm-select" name="type">' +
              FORM_NOTIF_TYPES.map(function (t) { return '<option value="' + UI.esc(t) + '"' + ((n && n.type === t) || (!n && t === 'Sự kiện') ? ' selected' : '') + '>' + UI.esc(t) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Tiêu đề thông báo <span class="adm-req">*</span></label><input class="adm-input" name="title" required value="' + UI.esc(n ? n.title : '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Nội dung chi tiết <span class="adm-req">*</span></label><div id="ntfWordEditorHost"></div></div>' +
            '<div class="adm-field"><label class="adm-label">Hiển thị trên Website (Chuông &amp; Trung tâm thông báo)</label><select class="adm-select" name="status">' +
              '<option value="published"' + (!n || n.status === 'published' ? ' selected' : '') + '>Xuất bản công khai trên Website</option>' +
              '<option value="hidden"' + (n && n.status === 'hidden' ? ' selected' : '') + '>Đang ẩn khỏi Website</option>' +
              '<option value="internal"' + (n && n.status === 'internal' ? ' selected' : '') + '>Chỉ nội bộ Admin</option>' +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Trạng thái đọc</label><select class="adm-select" name="isRead">' +
              '<option value="0"' + (!n || !n.isRead ? ' selected' : '') + '>Chưa đọc</option>' +
              '<option value="1"' + (n && n.isRead ? ' selected' : '') + '>Đã đọc</option>' +
            '</select></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Hình ảnh minh họa thông báo</h2><span class="adm-form-card__sub">Tải ảnh trực tiếp từ máy tính — tự động đồng bộ lên chuông &amp; Trung tâm thông báo Website CASIC</span></div>' +
          '<div class="adm-form-card__body"><div id="ntfImageUploaderHost"></div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span></span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="' + (isEdit ? ('notification-detail.html?id=' + encodeURIComponent(n.id)) : 'notifications.html') + '">Hủy bỏ</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary" id="ntfSubmitBtn">' + (isEdit ? 'Lưu thay đổi' : 'Tạo thông báo') + '</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var ntfEditor = global.CASIC_WORD_EDITOR
      ? global.CASIC_WORD_EDITOR.mount(document.getElementById('ntfWordEditorHost'), {
          initialHtml: n ? (n.contentHtml || n.content || '') : '',
          compact: true,
          placeholder: 'Soạn nội dung chi tiết thông báo (hỗ trợ tiêu đề, danh sách, bảng biểu, hình ảnh)...',
          autosaveKey: 'ntf_' + (n ? n.id : 'new'),
          previewTitleGetter: function () { return form && form.title ? form.title.value.trim() : ''; }
        })
      : null;

    var uploader = null;
    if (global.CASIC_ADMIN_IMAGE_UPLOADER) {
      uploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(document.getElementById('ntfImageUploaderHost'), {
        idPrefix: 'ntfImg',
        label: 'Hình ảnh thông báo',
        folder: 'image/notifications/',
        fieldName: 'image',
        initialImage: n ? (n.image || '') : '',
        initialMediaKey: n ? (n.imageMediaKey || '') : '',
        initialMeta: n ? (n.imageMeta || null) : null
      });
    }

    var form = document.getElementById('ntfFormPage');
    var errEl = document.getElementById('ntfFormErr');
    var submitBtn = document.getElementById('ntfSubmitBtn');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var contentHtml = ntfEditor ? ntfEditor.getHtml() : '';
      var contentPlain = ntfEditor ? ntfEditor.getPlainText() : '';
      var basePayload = {
        recipient: form.recipient.value.trim(),
        type: form.type.value,
        title: form.title.value.trim(),
        content: contentPlain,
        contentHtml: contentHtml,
        status: form.status.value || 'published',
        isRead: form.isRead.value === '1',
        sentAt: n ? n.sentAt : new Date().toISOString()
      };
      if (!basePayload.recipient || !basePayload.title || !basePayload.content) {
        errEl.textContent = 'Vui lòng nhập đầy đủ Người nhận, Tiêu đề và Nội dung.';
        errEl.hidden = false;
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      var imgPromise = uploader && typeof uploader.commitForSave === 'function'
        ? uploader.commitForSave()
        : Promise.resolve({ image: n ? (n.image || '') : '', imageMediaKey: n ? (n.imageMediaKey || '') : '', imageMeta: n ? (n.imageMeta || null) : null });

      imgPromise.then(function (imgRes) {
        var payload = Object.assign({}, basePayload, {
          image: imgRes.image || '',
          imageMediaKey: imgRes.imageMediaKey || '',
          imageMeta: imgRes.imageMeta || null
        });
        DS.upsertItem('notifications', isEdit ? n.id : null, payload, { module: 'Thông báo', prefix: 'ntf', detail: (isEdit ? 'Cập nhật thông báo ' : 'Tạo thông báo ') + payload.title });
        if (ntfEditor) ntfEditor.markSaved();
        UI.go('notifications.html', isEdit ? 'Đã cập nhật thông báo.' : 'Đã tạo thông báo mới.', 'success');
      }).catch(function (err) {
        if (submitBtn) submitBtn.disabled = false;
        errEl.textContent = (err && err.message) || 'Không thể lưu hình ảnh thông báo. Vui lòng thử lại.';
        errEl.hidden = false;
      });
    });
  }

  function renderDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var n = db.notifications.find(function (x) { return x.id === ctx.id; });
    if (!n) { UI.renderNotFound(container, { backHref: 'notifications.html', backLabel: 'Quay lại Thông báo' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Xem trước &amp; Chi tiết thông báo</h1><p class="adm-page-sub">' + UI.esc(n.type + ' • Gửi lúc ' + UI.formatDateTimeVN(n.sentAt)) + '</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="notifications.html">← Quay lại Thông báo</a>' +
          '<a class="adm-btn adm-btn--primary" href="notification-edit.html?id=' + encodeURIComponent(n.id) + '">Chỉnh sửa</a>' +
          '<button type="button" class="adm-btn adm-btn--gold" id="ntfToggleReadBtn">' + (n.isRead ? 'Đánh dấu Chưa đọc' : 'Đánh dấu Đã đọc') + '</button>' +
          '<a class="adm-btn adm-btn--danger-outline" href="notification-delete.html?id=' + encodeURIComponent(n.id) + '">Xóa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-form-layout">' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">' + UI.esc(n.title) + '</h2>' + UI.badge(n.isRead ? 'read' : 'unread') + '</div>' +
          '<div class="adm-form-card__body">' +
            '<dl class="adm-dl" style="margin-bottom:14px;">' +
              '<div class="adm-dl__item"><dt>Loại thông báo</dt><dd>' + UI.esc(n.type) + '</dd></div>' +
              '<div class="adm-dl__item"><dt>Người nhận</dt><dd>' + UI.esc(n.recipient) + '</dd></div>' +
              '<div class="adm-dl__item adm-dl__item--full"><dt>Thời gian gửi</dt><dd>' + UI.formatDateTimeVN(n.sentAt) + '</dd></div>' +
            '</dl>' +
            '<div style="padding:18px;border:1px solid var(--adm-border);border-radius:12px;background:var(--adm-surface-alt);">' +
              ((n.image || n.imageMediaKey)
                ? '<img src="' + UI.esc(UI.imgUrl(n.image)) + '"' + UI.mediaKeyAttr(n) + ' alt="' + UI.esc(n.title) + '" style="width:100%;max-height:300px;object-fit:cover;border-radius:10px;margin-bottom:14px;border:1px solid var(--adm-border);">'
                : '') +
              '<h3 style="margin:0 0 8px;color:var(--adm-navy);font-size:0.98rem;">' + UI.esc(n.title) + '</h3>' +
              '<p style="margin:0;line-height:1.68;font-size:0.88rem;color:var(--adm-ink-2);white-space:pre-line;">' + UI.esc(n.content || n.body || '') + '</p>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    if (global.CASIC_MEDIA_STORE && typeof global.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      global.CASIC_MEDIA_STORE.hydrateImages(container);
    }

    document.getElementById('ntfToggleReadBtn').addEventListener('click', function () {
      DS.upsertItem('notifications', n.id, { isRead: !n.isRead }, { module: 'Thông báo', detail: 'Đổi trạng thái đọc thông báo ' + n.title });
      UI.toast('Đã cập nhật trạng thái thông báo.', 'success');
      ctx.refresh();
    });
  }

  function renderDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var n = db.notifications.find(function (x) { return x.id === ctx.id; });
    if (!n) { UI.renderNotFound(container, { backHref: 'notifications.html', backLabel: 'Quay lại Thông báo' }); return; }

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa thông báo',
      backHref: 'notifications.html',
      heading: 'Xóa thông báo "' + n.title + '"?',
      summary: [
        { label: 'Loại', value: n.type },
        { label: 'Người nhận', value: n.recipient },
        { label: 'Nội dung', value: n.content, full: true }
      ],
      onConfirm: function () {
        DS.deleteItem('notifications', n.id, { module: 'Thông báo', detail: 'Xóa thông báo ' + n.title });
        UI.go('notifications.html', 'Đã xóa thông báo.', 'success');
      }
    });
  }

  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES.notifications = { render: renderList };
  global.CASIC_ADMIN_MODULES['notification-create'] = { render: function (c, ctx) { renderFormPage(c, ctx, false); } };
  global.CASIC_ADMIN_MODULES['notification-edit'] = { render: function (c, ctx) { renderFormPage(c, ctx, true); } };
  global.CASIC_ADMIN_MODULES['notification-detail'] = { render: renderDetail };
  global.CASIC_ADMIN_MODULES['notification-delete'] = { render: renderDelete };
})(window);
