/* ============================================================================
   CASIC ADMIN — MODULE 3: QUẢN LÝ TƯ VẤN CHUYÊN GIA (PURE MPA — ZERO MODALS)
   File: admin/modules/consulting.js
   Pages: consulting, consulting-create, consulting-edit, consulting-detail, consulting-delete
   ============================================================================ */

(function (global) {
  'use strict';

  var CONSULT_TYPES = [
    'Tư vấn khởi nghiệp',
    'Kết nối đầu tư',
    'Hỗ trợ công nghệ',
    'Tư vấn đổi mới sáng tạo',
    'Tư vấn sở hữu trí tuệ',
    'Kết nối chuyên gia'
  ];

  var st = { q: '', type: 'all', status: 'all', page: 1 };

  function getAdvisorList(db) {
    var staff = (db && Array.isArray(db.staff) && db.staff.length) ? db.staff : [];
    if (staff.length) {
      return ['Chưa phân công'].concat(staff.slice(0, 18).map(function (s) {
        return s.name + ' (' + s.role + ')';
      }));
    }
    return [
      'Chưa phân công',
      'Vũ Minh Hải (Giám đốc CASIC)',
      'Lê Nguyễn Trung Khanh (Phó Giám đốc CASIC)',
      'Nguyễn Thanh Điền (Phó Giám đốc CASIC)',
      'Huỳnh Tấn Vụ (Phó Giám đốc CASIC)'
    ];
  }

  function renderList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var filtered = db.consultings.filter(function (c) {
      if (st.type !== 'all' && c.type !== st.type) return false;
      if (st.status !== 'all' && c.status !== st.status) return false;
      if (st.q) {
        var hay = (c.code + ' ' + c.customerName + ' ' + c.type + ' ' + c.advisor + ' ' + c.content).toLowerCase();
        if (hay.indexOf(st.q.toLowerCase()) === -1) return false;
      }
      return true;
    });

    var pg = UI.paginate(filtered, st.page, db.settings.defaultPageSize || 8);
    st.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Quản lý Tư vấn Chuyên gia</h1><p class="adm-page-sub">Tiếp nhận yêu cầu tư vấn theo 06 lĩnh vực, phân công chuyên gia, đề xuất lịch hẹn và theo dõi kết quả.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--primary" href="consulting-create.html">+ Thêm yêu cầu tư vấn</a></div>' +
      '</div>' +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="conSearchIn" placeholder="Tìm mã tư vấn, người đăng ký, chuyên gia..." value="' + UI.esc(st.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="conTypeFilter">' +
            '<option value="all">Tất cả 06 lĩnh vực</option>' +
            CONSULT_TYPES.map(function (t) { return '<option value="' + UI.esc(t) + '"' + (st.type === t ? ' selected' : '') + '>' + UI.esc(t) + '</option>'; }).join('') +
          '</select>' +
          '<select class="adm-filter-select" id="conStatusFilter">' +
            '<option value="all">Tất cả trạng thái</option>' +
            '<option value="pending"' + (st.status === 'pending' ? ' selected' : '') + '>Chờ xác nhận</option>' +
            '<option value="confirmed"' + (st.status === 'confirmed' ? ' selected' : '') + '>Đã xác nhận</option>' +
            '<option value="in_progress"' + (st.status === 'in_progress' ? ' selected' : '') + '>Đang thực hiện</option>' +
            '<option value="proposed"' + (st.status === 'proposed' ? ' selected' : '') + '>Đề xuất lịch khác</option>' +
            '<option value="completed"' + (st.status === 'completed' ? ' selected' : '') + '>Hoàn thành</option>' +
            '<option value="rejected"' + (st.status === 'rejected' ? ' selected' : '') + '>Đã từ chối</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Mã</th><th>Người đăng ký</th><th>Lĩnh vực tư vấn</th><th>Ngày &amp; Hình thức</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (c) {
              return (
                '<tr>' +
                  '<td><span class="adm-table__code">' + UI.esc(c.code) + '</span></td>' +
                  '<td><span class="adm-table__primary">' + UI.esc(c.customerName) + '</span><span class="adm-table__sub">' + UI.esc(c.unit || c.phone) + '</span></td>' +
                  '<td><strong>' + UI.esc(c.type) + '</strong></td>' +
                  '<td style="white-space:nowrap;">' + UI.formatDateVN(c.date) + '<span class="adm-table__sub">' + UI.esc(c.timeSlot + ' • ' + c.mode) + '</span></td>' +
                  '<td>' + UI.badge(c.status) + '</td>' +
                  '<td><div class="adm-row-actions">' +
                    '<a class="adm-btn adm-btn--primary adm-btn--xs" href="consulting-detail.html?id=' + encodeURIComponent(c.id) + '">Chi tiết &amp; Xử lý</a>' +
                    (DS.isCompletedStatus(c.status)
                      ? '<span class="adm-badge adm-badge--neutral" style="font-size:0.72rem;" title="Yêu cầu đã hoàn thành và bị khóa chỉnh sửa trạng thái">🔒 Đã khóa</span>'
                      : '<a class="adm-btn adm-btn--outline adm-btn--xs" href="consulting-edit.html?id=' + encodeURIComponent(c.id) + '">Sửa</a>') +
                    '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="consulting-delete.html?id=' + encodeURIComponent(c.id) + '">Xóa</a>' +
                  '</div></td>' +
                '</tr>'
              );
            }).join('') : '<tr><td colspan="6"><div class="adm-empty"><div class="adm-empty__title">Không có yêu cầu tư vấn phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +
        UI.renderPaginationHtml(pg) +
      '</div>';

    UI.bindPagination(container, function (p) { st.page = p; renderList(container, ctx); });
    document.getElementById('conSearchIn').addEventListener('input', function (e) { st.q = e.target.value; st.page = 1; renderList(container, ctx); });
    document.getElementById('conTypeFilter').addEventListener('change', function (e) { st.type = e.target.value; st.page = 1; renderList(container, ctx); });
    document.getElementById('conStatusFilter').addEventListener('change', function (e) { st.status = e.target.value; st.page = 1; renderList(container, ctx); });
  }

  function renderFormPage(container, ctx, isEdit) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var existing = isEdit ? db.consultings.find(function (x) { return x.id === ctx.id; }) : null;
    if (isEdit && !existing) { UI.renderNotFound(container, { backHref: 'consulting.html', backLabel: 'Quay lại Tư vấn' }); return; }
    var advisors = getAdvisorList(db);
    var isCompletedLocked = !!(isEdit && existing && DS.isCompletedStatus(existing.status));

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + (isEdit ? ('Chỉnh sửa yêu cầu tư vấn ' + UI.esc(existing.code)) : 'Tạo yêu cầu tư vấn mới') + '</h1><p class="adm-page-sub">Điền thông tin khách hàng, lĩnh vực tư vấn, thời gian và chuyên gia phụ trách.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="consulting.html">← Quay lại danh sách</a></div>' +
      '</div>' +
      '<form id="conFormPage" class="adm-form-layout" novalidate>' +
        '<div id="conFormErr" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">1. Thông tin người đăng ký tư vấn</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Họ và tên <span class="adm-req">*</span></label><input class="adm-input" name="customerName" required value="' + UI.esc(existing ? existing.customerName : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Số điện thoại <span class="adm-req">*</span></label><input class="adm-input" name="phone" required value="' + UI.esc(existing ? existing.phone : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Email</label><input class="adm-input" type="email" name="email" value="' + UI.esc(existing ? existing.email : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Đơn vị / Doanh nghiệp</label><input class="adm-input" name="unit" value="' + UI.esc(existing ? existing.unit : '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Liên kết tài khoản người dùng (tùy chọn — hiển thị trên Lịch của tôi)</label><select class="adm-select" name="userId"><option value="">— Tự khớp theo Email hoặc Khách vãng lai —</option>' +
              db.users.map(function (u) {
                return '<option value="' + UI.esc(u.id) + '"' + (existing && existing.userId === u.id ? ' selected' : '') + '>' + UI.esc(u.fullName + ' (@' + u.username + ' • ' + u.email + ')') + '</option>';
              }).join('') +
            '</select></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">2. Nhu cầu tư vấn &amp; Phân công chuyên gia</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Lĩnh vực tư vấn <span class="adm-req">*</span></label><select class="adm-select" name="type">' +
              CONSULT_TYPES.map(function (t) { return '<option value="' + UI.esc(t) + '"' + (existing && existing.type === t ? ' selected' : '') + '>' + UI.esc(t) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Hình thức tư vấn</label><select class="adm-select" name="mode">' +
              '<option value="Trực tiếp tại CASIC"' + (!existing || existing.mode.indexOf('Trực tiếp') !== -1 ? ' selected' : '') + '>Trực tiếp tại CASIC</option>' +
              '<option value="Trực tuyến (Google Meet)"' + (existing && existing.mode.indexOf('Trực tuyến') !== -1 ? ' selected' : '') + '>Trực tuyến (Google Meet)</option>' +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Ngày mong muốn <span class="adm-req">*</span></label><input class="adm-input" type="date" name="date" required value="' + UI.esc(existing ? existing.date : new Date().toISOString().slice(0, 10)) + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Khung giờ</label><input class="adm-input" name="timeSlot" value="' + UI.esc(existing ? existing.timeSlot : '08:00 – 09:30') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Chuyên gia phụ trách</label><select class="adm-select" name="advisor">' +
              advisors.map(function (a) { return '<option value="' + UI.esc(a) + '"' + (existing && existing.advisor === a ? ' selected' : '') + '>' + UI.esc(a) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Trạng thái' + (isCompletedLocked ? ' <span style="color:#b45309;font-weight:600;">(Đã khóa)</span>' : '') + '</label><select class="adm-select" name="status"' + (isCompletedLocked ? ' disabled title="Yêu cầu đã hoàn thành, không cho phép chỉnh sửa trạng thái"' : '') + '>' +
              '<option value="pending"' + (!existing || existing.status === 'pending' ? ' selected' : '') + '>Chờ xác nhận</option>' +
              '<option value="confirmed"' + (existing && existing.status === 'confirmed' ? ' selected' : '') + '>Đã xác nhận</option>' +
              '<option value="in_progress"' + (existing && existing.status === 'in_progress' ? ' selected' : '') + '>Đang thực hiện</option>' +
              '<option value="proposed"' + (existing && existing.status === 'proposed' ? ' selected' : '') + '>Đề xuất lịch khác</option>' +
              '<option value="completed"' + (existing && existing.status === 'completed' ? ' selected' : '') + '>Hoàn thành</option>' +
              '<option value="rejected"' + (existing && existing.status === 'rejected' ? ' selected' : '') + '>Đã từ chối</option>' +
            '</select>' + (isCompletedLocked ? '<span class="adm-field-hint" style="color:#0B2A4A;">🔒 Yêu cầu đã <strong>HOÀN THÀNH</strong>. Chỉ Quản trị viên cấp cao có thể mở lại tại <a href="consulting-detail.html?id=' + encodeURIComponent(existing.id) + '" style="text-decoration:underline;font-weight:700;">trang Chi tiết</a>.</span>' : '') + '</div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Nội dung cần tư vấn <span class="adm-req">*</span></label><textarea class="adm-textarea" name="content" required>' + UI.esc(existing ? existing.content : '') + '</textarea></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Kết quả / Ghi chú tư vấn</label><textarea class="adm-textarea" name="result">' + UI.esc(existing ? existing.result : '') + '</textarea></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span class="adm-field-hint">Mọi thay đổi được ghi tự động vào lịch sử xử lý của yêu cầu.</span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="' + (isEdit ? ('consulting-detail.html?id=' + encodeURIComponent(existing.id)) : 'consulting.html') + '">Hủy bỏ</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary">' + (isEdit ? 'Lưu thay đổi' : 'Tạo yêu cầu tư vấn') + '</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('conFormPage');
    var errEl = document.getElementById('conFormErr');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errEl.hidden = true;
      var payload = {
        userId: (form.userId && form.userId.value) ? form.userId.value : (existing ? (existing.userId || null) : null),
        customerName: form.customerName.value.trim(),
        phone: form.phone.value.trim(),
        email: form.email.value.trim(),
        unit: form.unit.value.trim(),
        type: form.type.value,
        mode: form.mode.value,
        date: form.date.value,
        timeSlot: form.timeSlot.value.trim() || '08:00 – 09:30',
        advisor: form.advisor.value,
        status: isCompletedLocked ? 'completed' : form.status.value,
        content: form.content.value.trim(),
        result: form.result.value.trim()
      };
      if (isCompletedLocked && form.status.value !== 'completed') {
        errEl.textContent = 'Yêu cầu tư vấn đã ở trạng thái HOÀN THÀNH và đã bị khóa. Vui lòng dùng chức năng Mở lại yêu cầu tại trang Chi tiết.';
        errEl.hidden = false;
        return;
      }
      if (!payload.customerName || !payload.phone || !payload.content || !payload.date) {
        errEl.textContent = 'Vui lòng nhập đầy đủ Họ tên, Số điện thoại, Ngày và Nội dung tư vấn.';
        errEl.hidden = false;
        return;
      }
      var hist = existing && Array.isArray(existing.history) ? existing.history.slice() : [];
      hist.push({ at: new Date().toISOString(), text: isEdit ? 'Cập nhật hồ sơ tư vấn (' + payload.status + ').' : 'Khởi tạo yêu cầu tư vấn từ CASIC Admin.' });
      payload.history = hist;
      if (!isEdit) payload.code = 'TV-2026-' + String(db.consultings.length + 1).padStart(3, '0');

      var resUp = DS.upsertItem('consultings', isEdit ? existing.id : null, payload, {
        module: 'Quản lý tư vấn',
        prefix: 'con',
        detail: (isEdit ? 'Cập nhật ' : 'Tạo mới ') + (isEdit ? existing.code : payload.code)
      });
      if (!resUp.ok) {
        errEl.textContent = resUp.message;
        errEl.hidden = false;
        return;
      }
      UI.go('consulting.html', isEdit ? ('Đã cập nhật yêu cầu ' + existing.code + '.') : ('Đã tạo yêu cầu tư vấn ' + payload.code + '.'), 'success');
    });
  }

  function renderDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var c = db.consultings.find(function (x) { return x.id === ctx.id; });
    if (!c) { UI.renderNotFound(container, { backHref: 'consulting.html', backLabel: 'Quay lại Tư vấn' }); return; }
    var advisors = getAdvisorList(db);
    var isCompletedLocked = DS.isCompletedStatus(c.status);

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Chi tiết yêu cầu tư vấn ' + UI.esc(c.code) + '</h1><p class="adm-page-sub">Phân công chuyên gia, xác nhận, hoàn thành và theo dõi nhật ký xử lý bất biến.</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="consulting.html">← Quay lại danh sách</a>' +
          (isCompletedLocked ? '' : '<a class="adm-btn adm-btn--primary" href="consulting-edit.html?id=' + encodeURIComponent(c.id) + '">Chỉnh sửa</a>') +
          '<a class="adm-btn adm-btn--danger-outline" href="consulting-delete.html?id=' + encodeURIComponent(c.id) + '">Xóa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-detail-layout">' +
        '<div class="adm-detail-stack">' +
          '<div class="adm-form-card">' +
            '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin yêu cầu</h2>' + UI.badge(c.status) + '</div>' +
            '<div class="adm-form-card__body"><dl class="adm-dl">' +
              '<div class="adm-dl__item"><dt>Mã yêu cầu</dt><dd><span class="adm-table__code">' + UI.esc(c.code) + '</span></dd></div>' +
              '<div class="adm-dl__item"><dt>Lĩnh vực</dt><dd>' + UI.esc(c.type) + '</dd></div>' +
              '<div class="adm-dl__item"><dt>Người đăng ký</dt><dd>' + UI.esc(c.customerName) + '</dd></div>' +
              '<div class="adm-dl__item"><dt>Đơn vị</dt><dd>' + UI.esc(c.unit || '—') + '</dd></div>' +
              '<div class="adm-dl__item"><dt>Liên hệ</dt><dd>' + UI.esc((c.phone || '—') + ' • ' + (c.email || '—')) + '</dd></div>' +
              '<div class="adm-dl__item"><dt>Lịch &amp; Hình thức</dt><dd>' + UI.formatDateVN(c.date) + ' (' + UI.esc(c.timeSlot) + ') • ' + UI.esc(c.mode) + '</dd></div>' +
              '<div class="adm-dl__item adm-dl__item--full"><dt>Chuyên gia phụ trách</dt><dd>' + UI.esc(c.advisor || 'Chưa phân công') + '</dd></div>' +
              '<div class="adm-dl__item adm-dl__item--full"><dt>Nội dung cần tư vấn</dt><dd>' + UI.esc(c.content) + '</dd></div>' +
              '<div class="adm-dl__item adm-dl__item--full"><dt>Kết quả / Ghi chú tư vấn</dt><dd>' + UI.esc(c.result || 'Chưa cập nhật') + '</dd></div>' +
            '</dl></div>' +
          '</div>' +
          UI.renderStatusHistoryCard(c) +
        '</div>' +
        '<aside class="adm-action-panel">' +
          '<div class="adm-action-panel__head">Điều phối &amp; Cập nhật kết quả</div>' +
          '<div class="adm-action-panel__body">' +
            (isCompletedLocked
              ? UI.renderReopenPanel({
                  collection: 'consultings',
                  id: c.id,
                  code: c.code,
                  targets: [
                    { value: 'in_progress', label: 'Đang thực hiện' },
                    { value: 'confirmed', label: 'Đã xác nhận' },
                    { value: 'pending', label: 'Chờ xác nhận' }
                  ]
                })
              : (
                '<div class="adm-field"><label class="adm-label">Phân công chuyên gia</label><select class="adm-select" id="conDetAdvisor">' +
                  advisors.map(function (a) { return '<option value="' + UI.esc(a) + '"' + (c.advisor === a ? ' selected' : '') + '>' + UI.esc(a) + '</option>'; }).join('') +
                '</select></div>' +
                '<div class="adm-field"><label class="adm-label">Kết quả / Lý do phản hồi</label><textarea class="adm-textarea" id="conDetNote" placeholder="Nhập ghi chú phản hồi hoặc biên bản kết quả...">' + UI.esc(c.result || '') + '</textarea><span class="adm-field-err" id="conDetErr"></span></div>' +
                '<button type="button" class="adm-btn adm-btn--success" id="conConfirmBtn">Xác nhận &amp; Phân công</button>' +
                '<button type="button" class="adm-btn adm-btn--outline" id="conInProgressBtn">Chuyển Đang thực hiện</button>' +
                '<button type="button" class="adm-btn adm-btn--primary" id="conCompleteBtn">✓ Cập nhật Hoàn thành (Khóa)</button>' +
                '<button type="button" class="adm-btn adm-btn--danger" id="conRejectBtn">Từ chối yêu cầu</button>'
              )) +
          '</div>' +
        '</aside>' +
      '</div>';

    if (isCompletedLocked) {
      UI.bindReopenPanel(container, {
        collection: 'consultings',
        id: c.id,
        code: c.code,
        onReopened: function () { ctx.refresh(); }
      });
      return;
    }

    var advEl = document.getElementById('conDetAdvisor');
    var noteEl = document.getElementById('conDetNote');
    var errEl = document.getElementById('conDetErr');

    function applyAction(nextStatus, logText) {
      var hist = (c.history || []).concat([{ at: new Date().toISOString(), text: logText, immutable: true }]);
      var res = DS.upsertItem('consultings', c.id, {
        status: nextStatus,
        advisor: advEl.value,
        result: noteEl.value.trim(),
        history: hist
      }, { module: 'Quản lý tư vấn', detail: logText, reason: noteEl.value.trim() || logText });
      if (!res.ok) {
        errEl.textContent = res.message;
        UI.toast(res.message, 'danger');
        return;
      }
      UI.toast(nextStatus === 'completed'
        ? ('Đã chuyển ' + c.code + ' sang HOÀN THÀNH và khóa quy trình chỉnh sửa trạng thái.')
        : ('Đã cập nhật yêu cầu ' + c.code + '.'), 'success');
      ctx.refresh();
    }

    document.getElementById('conConfirmBtn').addEventListener('click', function () {
      applyAction('confirmed', 'Xác nhận lịch tư vấn & phân công ' + advEl.value);
    });
    document.getElementById('conInProgressBtn').addEventListener('click', function () {
      applyAction('in_progress', 'Đang thực hiện tư vấn cùng ' + advEl.value);
    });
    document.getElementById('conCompleteBtn').addEventListener('click', function () {
      applyAction('completed', 'Cập nhật hoàn thành tư vấn: ' + (noteEl.value.trim() || 'Đã hoàn tất'));
    });
    document.getElementById('conRejectBtn').addEventListener('click', function () {
      if (noteEl.value.trim().length < 3) { errEl.textContent = 'Vui lòng nhập lý do từ chối.'; noteEl.focus(); return; }
      applyAction('rejected', 'Từ chối yêu cầu: ' + noteEl.value.trim());
    });
  }

  function renderDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var c = db.consultings.find(function (x) { return x.id === ctx.id; });
    if (!c) { UI.renderNotFound(container, { backHref: 'consulting.html', backLabel: 'Quay lại Tư vấn' }); return; }

    var hasHistory = Boolean(c.customerName || c.userId || c.fromPublicWebsite || (Array.isArray(c.history) && c.history.length > 0));
    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa yêu cầu tư vấn',
      backHref: 'consulting.html',
      heading: 'Xóa yêu cầu tư vấn ' + c.code + '?',
      blockMessage: hasHistory ? ('Không thể xóa lịch tư vấn ' + c.code + ' vì đã có người đăng ký (' + (c.customerName || 'Khách hàng') + ') và lịch sử xử lý. Vui lòng chuyển sang trạng thái "Lưu trữ / Ngừng hoạt động" để bảo toàn lịch sử.') : '',
      summary: [
        { label: 'Mã yêu cầu', value: c.code },
        { label: 'Trạng thái', rawHtml: UI.badge(c.status) },
        { label: 'Người đăng ký', value: c.customerName + ' • ' + (c.unit || c.phone) },
        { label: 'Lĩnh vực', value: c.type },
        { label: 'Nội dung', value: c.content, full: true }
      ],
      altActionHtml: hasHistory ? '<button type="button" class="adm-btn adm-btn--gold" id="conArchiveInsteadBtn">Lưu trữ (Ngừng hoạt động)</button>' : '',
      onMount: function () {
        var btn = document.getElementById('conArchiveInsteadBtn');
        if (btn) {
          btn.addEventListener('click', function () {
            var hist = (c.history || []).concat([{ at: new Date().toISOString(), text: 'Chuyển trạng thái lưu trữ / ngừng hoạt động để bảo toàn lịch sử.' }]);
            DS.upsertItem('consultings', c.id, { status: 'archived', history: hist }, { module: 'Quản lý tư vấn', detail: 'Lưu trữ yêu cầu tư vấn ' + c.code });
            UI.go('consulting.html', 'Đã chuyển yêu cầu ' + c.code + ' sang trạng thái Lưu trữ.', 'info');
          });
        }
      },
      onConfirm: function () {
        var res = DS.deleteItem('consultings', c.id, { module: 'Quản lý tư vấn', detail: 'Xóa yêu cầu tư vấn ' + c.code });
        if (!res.ok) { UI.toast(res.message, 'danger'); return; }
        UI.go('consulting.html', 'Đã xóa yêu cầu tư vấn ' + c.code + '.', 'success');
      }
    });
  }

  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES.consulting = { render: renderList };
  global.CASIC_ADMIN_MODULES['consulting-create'] = { render: function (c, ctx) { renderFormPage(c, ctx, false); } };
  global.CASIC_ADMIN_MODULES['consulting-edit'] = { render: function (c, ctx) { renderFormPage(c, ctx, true); } };
  global.CASIC_ADMIN_MODULES['consulting-detail'] = { render: renderDetail };
  global.CASIC_ADMIN_MODULES['consulting-delete'] = { render: renderDelete };
})(window);
