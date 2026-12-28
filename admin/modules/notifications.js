/* ============================================================================
   CASIC ADMIN — MODULE 10: QUẢN LÝ THÔNG BÁO (UNIFIED SYNC — PURE MPA)
   File: admin/modules/notifications.js
   Pages: notifications, notification-create, notification-edit,
          notification-detail, notification-delete
   - Unified schema shared with Website CASIC (CASIC_NOTIFICATION_STORE)
   - Supports Draft / Published / Withdrawn / Hidden / Internal lifecycle
   - Supports PUBLIC vs PRIVATE audience targeting (multi-user selection)
   - Supports Priority (normal / important / urgent), Pinning, Display Window
     (startAt / endAt), Related URL, Attachments, Word Editor & Image Upload
   - Preserves stable ID across edits; protects published/recipient items
     by offering Thu hồi (WITHDRAWN) instead of physical deletion
   ============================================================================ */

(function (global) {
  'use strict';

  var NOTIF_TYPES = ['Sự kiện', 'Tin tức', 'Thông báo CASIC', 'Công nghệ & ĐMST', 'Đặt phòng', 'Đổi lịch', 'Hủy lịch', 'Tư vấn', 'Hệ thống', 'Tài khoản'];
  var FORM_NOTIF_TYPES = ['Sự kiện', 'Tin tức', 'Thông báo CASIC', 'Công nghệ & ĐMST', 'Lịch hẹn & Tư vấn'];
  var st = { q: '', type: 'all', status: 'all', audience: 'all', page: 1 };

  function toDatetimeLocalVal(isoStr) {
    if (!isoStr) return '';
    var d = new Date(isoStr);
    if (isNaN(d.getTime())) return '';
    var pad = function (v) { return String(v).padStart(2, '0'); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function statusBadgeHtml(rawStatus, recipient) {
    var Store = global.CASIC_NOTIFICATION_STORE;
    var norm = Store && Store.normalizeStatus ? Store.normalizeStatus(rawStatus, recipient) : String(rawStatus || 'published').toLowerCase();
    var map = {
      published: { cls: 'adm-badge--success', label: 'Đã phát hành' },
      draft: { cls: 'adm-badge--muted', label: 'Bản nháp' },
      withdrawn: { cls: 'adm-badge--danger', label: 'Đã thu hồi' },
      hidden: { cls: 'adm-badge--warning', label: 'Đang ẩn' },
      internal: { cls: 'adm-badge--info', label: 'Nội bộ' }
    };
    var m = map[norm] || map.published;
    return '<span class="adm-badge ' + m.cls + '">' + m.label + '</span>';
  }

  function audienceBadgeHtml(n) {
    var Store = global.CASIC_NOTIFICATION_STORE;
    var aud = Store && Store.normalizeAudience ? Store.normalizeAudience(n) : (String(n.audience || '').toUpperCase() || 'PUBLIC');
    if (aud === 'PRIVATE') {
      return '<span class="adm-badge adm-badge--warning">Cá nhân</span>';
    }
    return '<span class="adm-badge adm-badge--info">Công khai</span>';
  }

  function priorityBadgeHtml(prio) {
    var p = String(prio || 'normal').toLowerCase();
    if (p === 'urgent') return '<span class="adm-badge adm-badge--danger">Khẩn cấp</span>';
    if (p === 'important') return '<span class="adm-badge adm-badge--warning">Quan trọng</span>';
    return '';
  }

  function renderList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var Store = global.CASIC_NOTIFICATION_STORE;
    var db = DS.getDb();

    var filtered = (db.notifications || []).filter(function (n) {
      if (!n) return false;
      var normSt = Store && Store.normalizeStatus ? Store.normalizeStatus(n.status, n.recipient) : String(n.status || 'published').toLowerCase();
      var normAud = Store && Store.normalizeAudience ? Store.normalizeAudience(n) : 'PUBLIC';
      if (st.type !== 'all' && n.type !== st.type) return false;
      if (st.status !== 'all' && normSt !== st.status) return false;
      if (st.audience !== 'all' && normAud !== st.audience) return false;
      if (st.q) {
        var hay = (String(n.code || '') + ' ' + String(n.title || '') + ' ' + String(n.summary || '') + ' ' + String(n.content || '') + ' ' + String(n.recipient || '') + ' ' + String(n.type || '')).toLowerCase();
        if (hay.indexOf(st.q.toLowerCase()) === -1) return false;
      }
      return true;
    });

    var pg = UI.paginate(filtered, st.page, db.settings.defaultPageSize || 8);
    st.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Quản lý Thông báo</h1><p class="adm-page-sub">Đồng bộ trực tiếp với Chuông thông báo, Trung tâm thông báo (thong-bao.html) và trang chi tiết phía người dùng.</p></div>' +
        '<div class="adm-page-actions">' +
          '<button type="button" class="adm-btn adm-btn--outline" id="ntfAllReadBtn">Đánh dấu đã đọc (Admin)</button>' +
          '<a class="adm-btn adm-btn--primary" href="notification-create.html">+ Tạo thông báo mới</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="ntfSearchIn" placeholder="Tìm mã, tiêu đề, người nhận, nội dung..." value="' + UI.esc(st.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="ntfTypeSel">' +
            '<option value="all">Tất cả phân loại</option>' +
            NOTIF_TYPES.map(function (t) { return '<option value="' + UI.esc(t) + '"' + (st.type === t ? ' selected' : '') + '>' + UI.esc(t) + '</option>'; }).join('') +
          '</select>' +
          '<select class="adm-filter-select" id="ntfStatusSel">' +
            '<option value="all">Tất cả trạng thái</option>' +
            '<option value="published"' + (st.status === 'published' ? ' selected' : '') + '>Đã phát hành</option>' +
            '<option value="draft"' + (st.status === 'draft' ? ' selected' : '') + '>Bản nháp</option>' +
            '<option value="withdrawn"' + (st.status === 'withdrawn' ? ' selected' : '') + '>Đã thu hồi</option>' +
            '<option value="hidden"' + (st.status === 'hidden' ? ' selected' : '') + '>Đang ẩn</option>' +
            '<option value="internal"' + (st.status === 'internal' ? ' selected' : '') + '>Chỉ nội bộ</option>' +
          '</select>' +
          '<select class="adm-filter-select" id="ntfAudienceSel">' +
            '<option value="all">Mọi đối tượng</option>' +
            '<option value="PUBLIC"' + (st.audience === 'PUBLIC' ? ' selected' : '') + '>Công khai (PUBLIC)</option>' +
            '<option value="PRIVATE"' + (st.audience === 'PRIVATE' ? ' selected' : '') + '>Cá nhân (PRIVATE)</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Phân loại</th><th>Tiêu đề &amp; Tóm tắt</th><th>Đối tượng</th><th>Phát hành / Hiệu lực</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (n) {
              var normSt = Store && Store.normalizeStatus ? Store.normalizeStatus(n.status, n.recipient) : String(n.status || 'published').toLowerCase();
              var typeMap = { booking: 'Đặt phòng', consulting: 'Tư vấn', event: 'Sự kiện', system: 'Hệ thống' };
              var displayType = typeMap[String(n.type || '').toLowerCase()] || n.type || 'Hệ thống';
              var thumbHtml = (n.image || n.imageMediaKey)
                ? '<img class="adm-table__thumb" src="' + UI.esc(UI.imgUrl(n.image)) + '"' + UI.mediaKeyAttr(n) + ' alt="" style="width:48px;height:36px;object-fit:cover;border-radius:6px;flex-shrink:0;">'
                : '';
              var pinTag = (n.isPinned || n.featured) ? '<span class="adm-badge adm-badge--warning" style="margin-left:6px;">Ghim</span>' : '';
              var prioTag = priorityBadgeHtml(n.priority);
              var isExpired = Boolean(n.endAt && Store && Store.isWithinDisplayWindow && !Store.isWithinDisplayWindow(n));
              var expireTag = (normSt === 'published' && isExpired) ? '<span class="adm-badge adm-badge--muted" style="margin-left:4px;">Hết hạn</span>' : '';
              var toggleLabel = normSt === 'published' ? 'Thu hồi' : 'Phát hành';
              var toggleCls = normSt === 'published' ? 'adm-btn--danger-outline' : 'adm-btn--outline';
              return '<tr>' +
                '<td style="white-space:nowrap;"><span class="adm-badge adm-badge--info">' + UI.esc(displayType) + '</span>' + (prioTag ? '<div style="margin-top:4px;">' + prioTag + '</div>' : '') + '</td>' +
                '<td><div style="display:flex;align-items:center;gap:10px;">' + thumbHtml + '<div><span class="adm-table__primary">' + UI.esc(n.title) + pinTag + '</span><span class="adm-table__sub">' + UI.esc(String(n.summary || n.content || n.body || '').slice(0, 96)) + '</span></div></div></td>' +
                '<td style="white-space:nowrap;"><div>' + audienceBadgeHtml(n) + '</div><span class="adm-table__sub">' + UI.esc(n.recipient || 'Tất cả người dùng') + '</span></td>' +
                '<td style="white-space:nowrap;"><div>' + UI.formatDateTimeVN(n.publishedAt || n.sentAt || n.createdAt) + '</div>' + (n.endAt ? '<span class="adm-table__sub">Hết hạn: ' + UI.formatDateTimeVN(n.endAt) + '</span>' : '') + '</td>' +
                '<td style="white-space:nowrap;"><div style="display:inline-flex;align-items:center;gap:4px;flex-wrap:nowrap;">' + statusBadgeHtml(n.status, n.recipient) + expireTag + '</div></td>' +
                '<td><div class="adm-row-actions">' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="notification-detail.html?id=' + encodeURIComponent(n.id) + '">Xem</a>' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="notification-edit.html?id=' + encodeURIComponent(n.id) + '">Sửa</a>' +
                  '<button type="button" class="adm-btn ' + toggleCls + ' adm-btn--xs" data-ntf-toggle="' + UI.esc(n.id) + '">' + toggleLabel + '</button>' +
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
    document.getElementById('ntfStatusSel').addEventListener('change', function (e) { st.status = e.target.value; st.page = 1; renderList(container, ctx); });
    document.getElementById('ntfAudienceSel').addEventListener('change', function (e) { st.audience = e.target.value; st.page = 1; renderList(container, ctx); });

    container.querySelectorAll('[data-ntf-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-ntf-toggle');
        var item = (db.notifications || []).find(function (x) { return x && x.id === id; });
        if (!item) return;
        var normSt = Store && Store.normalizeStatus ? Store.normalizeStatus(item.status, item.recipient) : String(item.status || 'published').toLowerCase();
        var nextStatus = normSt === 'published' ? 'withdrawn' : 'published';
        var patch = { status: nextStatus };
        if (nextStatus === 'published' && !item.publishedAt) {
          patch.publishedAt = new Date().toISOString();
          patch.sentAt = patch.publishedAt;
        }
        DS.upsertItem('notifications', item.id, patch, {
          module: 'Thông báo',
          detail: (nextStatus === 'published' ? 'Phát hành' : 'Thu hồi') + ' thông báo ' + item.title
        });
        UI.toast(nextStatus === 'published'
          ? 'Đã phát hành thông báo và đồng bộ sang Website người dùng.'
          : 'Đã thu hồi thông báo (WITHDRAWN). Người dùng sẽ không còn nhìn thấy thông báo này.', 'success');
        ctx.refresh();
      });
    });

    document.getElementById('ntfAllReadBtn').addEventListener('click', function () {
      DS.markAllNotificationsRead();
      UI.toast('Đã đánh dấu toàn bộ thông báo nội bộ là đã đọc.', 'success');
      ctx.refresh();
    });
  }

  function renderFormPage(container, ctx, isEdit) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var Store = global.CASIC_NOTIFICATION_STORE;
    var Storage = global.CASIC_STORAGE_SERVICE;
    var db = DS.getDb();
    var n = isEdit ? (db.notifications || []).find(function (x) { return x && x.id === ctx.id; }) : null;
    if (isEdit && !n) { UI.renderNotFound(container, { backHref: 'notifications.html', backLabel: 'Quay lại Thông báo' }); return; }

    var curStatus = n ? (Store ? Store.normalizeStatus(n.status, n.recipient) : (n.status || 'published')) : 'published';
    var curAudience = n ? (Store ? Store.normalizeAudience(n) : (n.audience || 'PUBLIC')) : 'PUBLIC';
    var curPriority = n ? (Store ? Store.normalizePriority(n.priority) : (n.priority || 'normal')) : 'normal';
    var autoCode = n && n.code ? n.code : (Storage && Storage.generateSequentialCode ? Storage.generateSequentialCode('TB', new Date().getFullYear(), db.notifications, 3) : ('TB-' + Date.now().toString().slice(-4)));
    var usersList = Array.isArray(db.users) ? db.users : [];
    var selectedUserIds = Array.isArray(n && n.recipientUserIds) ? n.recipientUserIds : [];
    var existingAtt = Array.isArray(n && n.attachments) && n.attachments.length ? n.attachments[0] : null;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + (isEdit ? 'Chỉnh sửa thông báo' : 'Tạo thông báo mới') + '</h1><p class="adm-page-sub">Quản lý thông báo đồng bộ trực tiếp với Chuông thông báo và Trung tâm thông báo CASIC.VN.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="notifications.html">← Quay lại Thông báo</a></div>' +
      '</div>' +
      '<form id="ntfFormPage" class="adm-form-layout" novalidate>' +
        '<div id="ntfFormErr" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">1. Nội dung thông báo</h2><span class="adm-form-card__sub">ID ổn định: ' + UI.esc(n ? n.id : 'Tự sinh khi lưu') + '</span></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Mã thông báo</label><input class="adm-input" name="code" value="' + UI.esc(autoCode) + '" placeholder="VD: TB-2026-001"></div>' +
            '<div class="adm-field"><label class="adm-label">Loại thông báo <span class="adm-req">*</span></label><select class="adm-select" name="type">' +
              FORM_NOTIF_TYPES.map(function (t) { return '<option value="' + UI.esc(t) + '"' + ((n && n.type === t) || (!n && t === 'Sự kiện') ? ' selected' : '') + '>' + UI.esc(t) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Tiêu đề thông báo <span class="adm-req">*</span></label><input class="adm-input" name="title" required value="' + UI.esc(n ? n.title : '') + '" placeholder="Nhập tiêu đề thông báo rõ ràng, ngắn gọn..."></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Nội dung tóm tắt (Hiển thị trên Chuông &amp; thẻ danh sách)</label><textarea class="adm-textarea" name="summary" rows="2" placeholder="Tóm tắt 1–2 câu nổi bật (để trống hệ thống sẽ tự trích từ nội dung chi tiết)...">' + UI.esc(n ? (n.summary || '') : '') + '</textarea></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Nội dung chi tiết <span class="adm-req">*</span></label><div id="ntfWordEditorHost"></div></div>' +
          '</div></div>' +
        '</div>' +

        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">2. Đối tượng nhận, Mức độ ưu tiên &amp; Thời gian hiển thị</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Phạm vi phát hành</label><select class="adm-select" name="audience" id="ntfAudienceInput">' +
              '<option value="PUBLIC"' + (curAudience === 'PUBLIC' ? ' selected' : '') + '>Công khai (PUBLIC — Mọi khách truy cập Website)</option>' +
              '<option value="PRIVATE"' + (curAudience === 'PRIVATE' ? ' selected' : '') + '>Cá nhân (PRIVATE — Chỉ tài khoản được chọn)</option>' +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Mức độ ưu tiên</label><select class="adm-select" name="priority">' +
              '<option value="normal"' + (curPriority === 'normal' ? ' selected' : '') + '>Bình thường</option>' +
              '<option value="important"' + (curPriority === 'important' ? ' selected' : '') + '>Quan trọng</option>' +
              '<option value="urgent"' + (curPriority === 'urgent' ? ' selected' : '') + '>Khẩn cấp</option>' +
            '</select></div>' +
            '<div class="adm-field adm-field--full" id="ntfPrivateTargetWrap"' + (curAudience === 'PRIVATE' ? '' : ' hidden') + '>' +
              '<label class="adm-label">Chọn tài khoản nhận thông báo cá nhân (PRIVATE)</label>' +
              '<select class="adm-select" name="recipientUserSelect" id="ntfRecipientUserSelect" multiple size="4" style="min-height:96px;">' +
                usersList.map(function (u) {
                  var sel = selectedUserIds.indexOf(u.id) !== -1 || selectedUserIds.indexOf(u.email) !== -1;
                  return '<option value="' + UI.esc(u.id) + '"' + (sel ? ' selected' : '') + '>' + UI.esc(u.fullName + ' (' + (u.email || u.username || u.id) + ')') + '</option>';
                }).join('') +
              '</select>' +
              '<div style="font-size:0.78rem;color:var(--adm-muted);margin-top:4px;">Giữ Ctrl để chọn nhiều tài khoản. Thông báo cá nhân sẽ không bao giờ hiển thị cho tài khoản khác hoặc khách vãng lai.</div>' +
            '</div>' +
            '<div class="adm-field"><label class="adm-label">Nhãn người nhận hiển thị</label><input class="adm-input" name="recipient" id="ntfRecipientText" value="' + UI.esc(n ? (n.recipient || 'Tất cả người dùng') : 'Tất cả người dùng') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Trạng thái phát hành</label><select class="adm-select" name="status" id="ntfStatusInput">' +
              '<option value="published"' + (curStatus === 'published' ? ' selected' : '') + '>Phát hành ngay (Hiển thị phía người dùng)</option>' +
              '<option value="draft"' + (curStatus === 'draft' ? ' selected' : '') + '>Bản nháp (Chỉ lưu ở Admin)</option>' +
              '<option value="withdrawn"' + (curStatus === 'withdrawn' ? ' selected' : '') + '>Đã thu hồi (WITHDRAWN — Ẩn &amp; chặn truy cập)</option>' +
              '<option value="hidden"' + (curStatus === 'hidden' ? ' selected' : '') + '>Đang ẩn khỏi Website</option>' +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Thời gian phát hành / Bắt đầu hiển thị</label><input type="datetime-local" class="adm-input" name="startAt" value="' + UI.esc(toDatetimeLocalVal(n && (n.startAt || n.publishedAt))) + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Thời gian hết hạn (tự động ẩn sau mốc này)</label><input type="datetime-local" class="adm-input" name="endAt" value="' + UI.esc(toDatetimeLocalVal(n && n.endAt)) + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Liên kết liên quan (tùy chọn)</label><input class="adm-input" name="relatedUrl" value="' + UI.esc(n ? (n.relatedUrl || n.relatedArticleUrl || '') : '') + '" placeholder="VD: su-kien.html hoặc https://..."></div>' +
            '<div class="adm-field"><label class="adm-label">Tệp đính kèm / Tài liệu (tùy chọn)</label><input class="adm-input" name="attachmentLabel" value="' + UI.esc(existingAtt ? (existingAtt.label || existingAtt.name || '') : '') + '" placeholder="Tên tài liệu đính kèm..."></div>' +
            '<div class="adm-field adm-field--full"><label style="display:inline-flex;align-items:center;gap:8px;font-weight:600;color:var(--adm-navy);cursor:pointer;">' +
              '<input type="checkbox" name="isPinned" value="1"' + (n && (n.isPinned || n.featured) ? ' checked' : '') + '> Ghim thông báo nổi bật lên đầu danh sách' +
            '</label></div>' +
          '</div></div>' +
        '</div>' +

        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">3. Ảnh đại diện thông báo</h2><span class="adm-form-card__sub">Tải ảnh từ máy tính hoặc chọn từ Thư viện — đồng bộ lên Chuông &amp; Trung tâm thông báo</span></div>' +
          '<div class="adm-form-card__body"><div id="ntfImageUploaderHost"></div></div>' +
        '</div>' +

        '<div class="adm-form-footer">' +
          '<span></span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="' + (isEdit ? ('notification-detail.html?id=' + encodeURIComponent(n.id)) : 'notifications.html') + '">Hủy bỏ</a>' +
            '<button type="button" class="adm-btn adm-btn--outline" id="ntfSaveDraftBtn">Lưu bản nháp</button>' +
            '<button type="submit" class="adm-btn adm-btn--primary" id="ntfSubmitBtn">' + (isEdit ? 'Lưu &amp; Đồng bộ' : 'Phát hành thông báo') + '</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var rawInitHtml = n ? (n.contentHtml || n.content || '') : '';
    if (rawInitHtml && /&lt;(span|p|div|a|br|strong|em|b|i|ul|ol|li|h[1-6])\b/i.test(rawInitHtml)) {
      var decEl = document.createElement('textarea');
      decEl.innerHTML = rawInitHtml;
      rawInitHtml = decEl.value;
    }
    var ntfEditor = global.CASIC_WORD_EDITOR
      ? global.CASIC_WORD_EDITOR.mount(document.getElementById('ntfWordEditorHost'), {
          initialHtml: rawInitHtml,
          compact: true,
          placeholder: 'Soạn nội dung chi tiết thông báo (hỗ trợ tiêu đề, danh sách, bảng biểu, hình ảnh)...',
          autosaveKey: 'ntf_' + (n ? n.id : 'new'),
          previewTitleGetter: function () { return form && form.title ? form.title.value.trim() : ''; }
        })
      : null;

    var uploader = null;
    if (global.CASIC_ADMIN_IMAGE_UPLOADER) {
      uploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(document.getElementById('ntfImageUploaderHost'), {
        baseDir: 'notifications',
        entityLabel: 'hình ảnh thông báo',
        folder: 'images/news',
        showMetaDetails: true,
        initialImage: n ? (n.image || '') : '',
        initialMediaKey: n ? (n.imageMediaKey || '') : '',
        initialMeta: n ? (n.imageMeta || null) : null,
        getTitleHint: function () { return form && form.title ? form.title.value.trim() : ''; }
      });
    }

    var form = document.getElementById('ntfFormPage');
    var errEl = document.getElementById('ntfFormErr');
    var submitBtn = document.getElementById('ntfSubmitBtn');
    var draftBtn = document.getElementById('ntfSaveDraftBtn');
    var audSel = document.getElementById('ntfAudienceInput');
    var privWrap = document.getElementById('ntfPrivateTargetWrap');
    var recText = document.getElementById('ntfRecipientText');
    var recUserSel = document.getElementById('ntfRecipientUserSelect');

    if (audSel) {
      audSel.addEventListener('change', function () {
        var isPriv = audSel.value === 'PRIVATE';
        if (privWrap) privWrap.hidden = !isPriv;
        if (!isPriv && recText && !recText.value.trim()) recText.value = 'Tất cả người dùng';
      });
    }

    function saveNotification(forcedStatus) {
      errEl.hidden = true;
      var contentHtml = ntfEditor ? ntfEditor.getHtml() : '';
      var contentPlain = ntfEditor ? ntfEditor.getPlainText() : '';
      var titleVal = form.title.value.trim();
      if (!titleVal || !contentPlain) {
        errEl.textContent = 'Vui lòng nhập đầy đủ Tiêu đề và Nội dung chi tiết thông báo.';
        errEl.hidden = false;
        return;
      }

      var audienceVal = form.audience.value || 'PUBLIC';
      var pickedIds = [];
      var pickedNames = [];
      if (audienceVal === 'PRIVATE' && recUserSel) {
        Array.from(recUserSel.selectedOptions || []).forEach(function (opt) {
          pickedIds.push(opt.value);
          pickedNames.push(opt.textContent);
        });
        if (!pickedIds.length && !form.recipient.value.trim()) {
          errEl.textContent = 'Thông báo cá nhân (PRIVATE) cần chọn ít nhất 1 tài khoản người nhận.';
          errEl.hidden = false;
          return;
        }
      }

      var statusVal = forcedStatus || form.status.value || 'published';
      var startAtRaw = form.startAt.value ? new Date(form.startAt.value).toISOString() : '';
      var endAtRaw = form.endAt.value ? new Date(form.endAt.value).toISOString() : '';
      if (startAtRaw && endAtRaw && Date.parse(endAtRaw) <= Date.parse(startAtRaw)) {
        errEl.textContent = 'Thời gian hết hạn phải lớn hơn thời gian bắt đầu hiển thị.';
        errEl.hidden = false;
        return;
      }

      var nowIso = new Date().toISOString();
      var summaryVal = form.summary.value.trim() || contentPlain.replace(/\s+/g, ' ').slice(0, 220);
      var attLabel = form.attachmentLabel.value.trim();
      var attachments = attLabel
        ? [{ name: attLabel, label: attLabel, type: 'DOC', size: 'Tài liệu đính kèm', url: form.relatedUrl.value.trim() || '' }]
        : (Array.isArray(n && n.attachments) ? n.attachments : []);

      var recipientLabel = audienceVal === 'PUBLIC'
        ? (form.recipient.value.trim() || 'Tất cả người dùng')
        : (pickedNames.length ? pickedNames.join(', ') : form.recipient.value.trim());

      var basePayload = {
        code: form.code.value.trim() || autoCode,
        title: titleVal,
        summary: summaryVal,
        content: contentPlain,
        contentHtml: contentHtml,
        type: form.type.value,
        category: Store ? Store.mapAdminTypeToPublicCategory(form.type.value) : 'casic',
        priority: form.priority.value || 'normal',
        audience: audienceVal,
        recipient: recipientLabel,
        recipientUserIds: audienceVal === 'PRIVATE' ? pickedIds : [],
        status: statusVal,
        isPinned: Boolean(form.isPinned && form.isPinned.checked),
        featured: Boolean(form.isPinned && form.isPinned.checked),
        attachments: attachments,
        relatedUrl: form.relatedUrl.value.trim(),
        startAt: startAtRaw,
        endAt: endAtRaw,
        publishedAt: (n && n.publishedAt) || (statusVal === 'published' ? (startAtRaw || nowIso) : ''),
        sentAt: (n && n.sentAt) || startAtRaw || nowIso,
        createdBy: (n && n.createdBy) || 'CASIC Administrator',
        source: (n && n.source) || 'admin',
        isRead: n ? Boolean(n.isRead) : false
      };

      if (submitBtn) submitBtn.disabled = true;
      if (draftBtn) draftBtn.disabled = true;

      var imgPromise = uploader && typeof uploader.commit === 'function'
        ? uploader.commit()
        : Promise.resolve({ image: n ? (n.image || '') : '', imageMediaKey: n ? (n.imageMediaKey || '') : '', imageMeta: n ? (n.imageMeta || null) : null });

      imgPromise.then(function (imgRes) {
        var payload = Object.assign({}, basePayload, {
          image: imgRes.image || '',
          imageMediaKey: imgRes.imageMediaKey || '',
          imageMeta: imgRes.imageMeta || null
        });
        DS.upsertItem('notifications', isEdit ? n.id : null, payload, {
          module: 'Thông báo',
          prefix: 'ntf',
          detail: (isEdit ? 'Cập nhật thông báo ' : (statusVal === 'draft' ? 'Lưu bản nháp thông báo ' : 'Phát hành thông báo ')) + payload.title
        });
        if (ntfEditor) ntfEditor.markSaved();
        var msg = statusVal === 'draft'
          ? 'Đã lưu bản nháp thông báo (chưa hiển thị trên Website).'
          : (isEdit ? 'Đã cập nhật thông báo và đồng bộ sang Website người dùng.' : 'Đã phát hành thông báo và đồng bộ lên Website người dùng.');
        UI.go('notifications.html', msg, 'success');
      }).catch(function (err) {
        if (submitBtn) submitBtn.disabled = false;
        if (draftBtn) draftBtn.disabled = false;
        errEl.textContent = (err && err.message) || 'Không thể lưu hình ảnh thông báo. Vui lòng thử lại.';
        errEl.hidden = false;
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      saveNotification(null);
    });
    if (draftBtn) {
      draftBtn.addEventListener('click', function () {
        saveNotification('draft');
      });
    }
  }

  function renderDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var Store = global.CASIC_NOTIFICATION_STORE;
    var db = DS.getDb();
    var n = (db.notifications || []).find(function (x) { return x && x.id === ctx.id; });
    if (!n) { UI.renderNotFound(container, { backHref: 'notifications.html', backLabel: 'Quay lại Thông báo' }); return; }

    var normSt = Store ? Store.normalizeStatus(n.status, n.recipient) : String(n.status || 'published').toLowerCase();
    var normAud = Store ? Store.normalizeAudience(n) : 'PUBLIC';
    var bodyPreview = n.contentHtml
      ? '<div class="adm-prose-preview" style="line-height:1.7;font-size:0.9rem;color:var(--adm-ink-2);">' + n.contentHtml + '</div>'
      : '<p style="margin:0;line-height:1.68;font-size:0.88rem;color:var(--adm-ink-2);white-space:pre-line;">' + UI.esc(n.content || n.body || '') + '</p>';

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Xem trước &amp; Chi tiết thông báo</h1><p class="adm-page-sub">' + UI.esc((n.code ? (n.code + ' • ') : '') + n.type + ' • ID: ' + n.id) + '</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="notifications.html">← Quay lại Thông báo</a>' +
          (normSt === 'published' && normAud === 'PUBLIC'
            ? '<a class="adm-btn adm-btn--outline" href="../chi-tiet-thong-bao.html?id=' + encodeURIComponent(n.id) + '" target="_blank" rel="noopener">Xem trên Website ↗</a>'
            : '') +
          '<a class="adm-btn adm-btn--primary" href="notification-edit.html?id=' + encodeURIComponent(n.id) + '">Chỉnh sửa</a>' +
          '<button type="button" class="adm-btn ' + (normSt === 'published' ? 'adm-btn--danger-outline' : 'adm-btn--gold') + '" id="ntfToggleWithdrawBtn">' + (normSt === 'published' ? 'Thu hồi thông báo' : 'Phát hành lại') + '</button>' +
          '<a class="adm-btn adm-btn--danger-outline" href="notification-delete.html?id=' + encodeURIComponent(n.id) + '">Xóa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-form-layout">' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">' + UI.esc(n.title) + '</h2><div style="display:flex;gap:6px;align-items:center;">' + statusBadgeHtml(n.status, n.recipient) + audienceBadgeHtml(n) + priorityBadgeHtml(n.priority) + '</div></div>' +
          '<div class="adm-form-card__body">' +
            '<dl class="adm-dl" style="margin-bottom:14px;">' +
              '<div class="adm-dl__item"><dt>Mã / ID</dt><dd>' + UI.esc((n.code || '—') + ' (' + n.id + ')') + '</dd></div>' +
              '<div class="adm-dl__item"><dt>Loại thông báo</dt><dd>' + UI.esc(n.type || 'Hệ thống') + '</dd></div>' +
              '<div class="adm-dl__item"><dt>Đối tượng nhận</dt><dd>' + UI.esc((normAud === 'PUBLIC' ? 'Công khai — ' : 'Cá nhân — ') + (n.recipient || 'Tất cả người dùng')) + '</dd></div>' +
              '<div class="adm-dl__item"><dt>Ngày phát hành</dt><dd>' + UI.formatDateTimeVN(n.publishedAt || n.sentAt || n.createdAt) + '</dd></div>' +
              '<div class="adm-dl__item"><dt>Hiệu lực hiển thị</dt><dd>' + (n.startAt ? UI.formatDateTimeVN(n.startAt) : 'Ngay khi phát hành') + ' → ' + (n.endAt ? UI.formatDateTimeVN(n.endAt) : 'Không giới hạn') + '</dd></div>' +
              '<div class="adm-dl__item"><dt>Liên kết liên quan</dt><dd>' + (n.relatedUrl ? UI.esc(n.relatedUrl) : '—') + '</dd></div>' +
            '</dl>' +
            '<div style="padding:18px;border:1px solid var(--adm-border);border-radius:12px;background:var(--adm-surface-alt);">' +
              ((n.image || n.imageMediaKey)
                ? '<img src="' + UI.esc(UI.imgUrl(n.image)) + '"' + UI.mediaKeyAttr(n) + ' alt="' + UI.esc(n.title) + '" style="width:100%;max-height:320px;object-fit:cover;border-radius:10px;margin-bottom:14px;border:1px solid var(--adm-border);">'
                : '') +
              '<h3 style="margin:0 0 8px;color:var(--adm-navy);font-size:1rem;">' + UI.esc(n.title) + '</h3>' +
              (n.summary ? '<p style="margin:0 0 12px;font-weight:500;color:var(--adm-ink);font-size:0.9rem;">' + UI.esc(n.summary) + '</p>' : '') +
              bodyPreview +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    if (global.CASIC_MEDIA_STORE && typeof global.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      global.CASIC_MEDIA_STORE.hydrateImages(container);
    }

    document.getElementById('ntfToggleWithdrawBtn').addEventListener('click', function () {
      var nextStatus = normSt === 'published' ? 'withdrawn' : 'published';
      var patch = { status: nextStatus };
      if (nextStatus === 'published' && !n.publishedAt) {
        patch.publishedAt = new Date().toISOString();
        patch.sentAt = patch.publishedAt;
      }
      DS.upsertItem('notifications', n.id, patch, {
        module: 'Thông báo',
        detail: (nextStatus === 'published' ? 'Phát hành lại' : 'Thu hồi') + ' thông báo ' + n.title
      });
      UI.toast(nextStatus === 'published' ? 'Đã phát hành lại thông báo.' : 'Đã thu hồi thông báo (WITHDRAWN).', 'success');
      ctx.refresh();
    });
  }

  function renderDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var Store = global.CASIC_NOTIFICATION_STORE;
    var db = DS.getDb();
    var n = (db.notifications || []).find(function (x) { return x && x.id === ctx.id; });
    if (!n) { UI.renderNotFound(container, { backHref: 'notifications.html', backLabel: 'Quay lại Thông báo' }); return; }

    var normSt = Store ? Store.normalizeStatus(n.status, n.recipient) : String(n.status || 'published').toLowerCase();
    var hasRecipients = normSt === 'published' || (Array.isArray(n.recipientUserIds) && n.recipientUserIds.length > 0);

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa / thu hồi thông báo',
      backHref: 'notifications.html',
      heading: 'Xử lý thông báo "' + n.title + '"?',
      blockMessage: hasRecipients
        ? 'Thông báo này đang phát hành hoặc đã gửi tới người nhận. Để bảo toàn lịch sử quản trị, hãy nhấn "Thu hồi thông báo (WITHDRAWN)" bên dưới — thông báo sẽ lập tức biến mất khỏi website người dùng.'
        : '',
      warning: !hasRecipients ? 'Thông báo đang ở trạng thái nháp / đã thu hồi và không có người nhận đang hoạt động nên có thể xóa vĩnh viễn.' : '',
      summary: [
        { label: 'ID / Mã', value: (n.code || '—') + ' (' + n.id + ')' },
        { label: 'Loại', value: n.type || 'Hệ thống' },
        { label: 'Người nhận', value: n.recipient || 'Tất cả người dùng' },
        { label: 'Nội dung tóm tắt', value: n.summary || n.content || '', full: true }
      ],
      altActionHtml: normSt !== 'withdrawn'
        ? '<button type="button" class="adm-btn adm-btn--gold" id="ntfWithdrawInsteadBtn">Thu hồi thông báo (WITHDRAWN)</button>'
        : '',
      onMount: function () {
        var btn = document.getElementById('ntfWithdrawInsteadBtn');
        if (btn) {
          btn.addEventListener('click', function () {
            DS.upsertItem('notifications', n.id, { status: 'withdrawn' }, { module: 'Thông báo', detail: 'Thu hồi thông báo ' + n.title });
            UI.go('notifications.html', 'Đã thu hồi thông báo (WITHDRAWN) và đồng bộ ẩn khỏi Website người dùng.', 'success');
          });
        }
      },
      onConfirm: function () {
        DS.deleteItem('notifications', n.id, { module: 'Thông báo', detail: 'Xóa thông báo ' + n.title });
        UI.go('notifications.html', 'Đã xóa thông báo và đồng bộ xóa phía người dùng.', 'success');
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
