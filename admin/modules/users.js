/* ============================================================================
   CASIC ADMIN — MODULE 2: QUẢN LÝ NGƯỜI DÙNG (PURE MPA — ZERO MODALS)
   File: admin/modules/users.js
   Pages: users, user-create, user-edit, user-detail, user-delete
   NEVER displays passwords; links room bookings, consultings, total events & activity.
   ============================================================================ */

(function (global) {
  'use strict';

  var st = { q: '', status: 'all', page: 1 };

  function renderList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var filtered = db.users.filter(function (u) {
      if (st.status !== 'all' && u.status !== st.status) return false;
      if (st.q) {
        var hay = (u.id + ' ' + u.fullName + ' ' + u.username + ' ' + u.email + ' ' + u.phone + ' ' + u.unit).toLowerCase();
        if (hay.indexOf(st.q.toLowerCase()) === -1) return false;
      }
      return true;
    });
    var pg = UI.paginate(filtered, st.page, db.settings.defaultPageSize || 8);
    st.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Quản lý Người dùng</h1><p class="adm-page-sub">Quản lý tài khoản người dùng CASIC, tra cứu hồ sơ hoạt động (đặt phòng, tư vấn, tổng số sự kiện) và khóa/mở khóa tài khoản.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--primary" href="user-create.html">+ Thêm người dùng mới</a></div>' +
      '</div>' +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="usrSearchIn" placeholder="Tìm ID, họ tên, username, email, đơn vị..." value="' + UI.esc(st.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="usrStatusFilter">' +
            '<option value="all">Tất cả trạng thái</option>' +
            '<option value="ACTIVE"' + (st.status === 'ACTIVE' ? ' selected' : '') + '>Đang hoạt động</option>' +
            '<option value="LOCKED"' + (st.status === 'LOCKED' ? ' selected' : '') + '>Đang khóa</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>ID</th><th>Họ tên &amp; Username</th><th>Email &amp; Điện thoại</th><th>Đơn vị</th><th>Hồ sơ hoạt động</th><th>Ngày đăng ký</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (u) {
              var evCnt = db.eventRegistrations.filter(function (r) { return r.userId === u.id && r.status !== 'canceled'; }).length;
              var rmCnt = db.roomBookings.filter(function (b) { return b.userId === u.id; }).length;
              return '<tr>' +
                '<td><span class="adm-table__code">' + UI.esc(u.id) + '</span></td>' +
                '<td><span class="adm-table__primary">' + UI.esc(u.fullName) + '</span><span class="adm-table__sub">@' + UI.esc(u.username) + '</span></td>' +
                '<td>' + UI.esc(u.email) + '<span class="adm-table__sub">' + UI.esc(u.phone || '—') + '</span></td>' +
                '<td style="max-width:190px;">' + UI.esc(u.unit || '—') + '</td>' +
                '<td><span class="adm-badge adm-badge--blue">' + rmCnt + ' phòng</span> <span class="adm-badge adm-badge--teal">' + evCnt + ' sự kiện</span></td>' +
                '<td>' + UI.formatDateVN(u.createdAt) + '</td>' +
                '<td>' + UI.badge(u.status) + '</td>' +
                '<td><div class="adm-row-actions">' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="user-detail.html?id=' + encodeURIComponent(u.id) + '">Chi tiết</a>' +
                  '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="user-delete.html?id=' + encodeURIComponent(u.id) + '">Xóa</a>' +
                '</div></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="8"><div class="adm-empty"><div class="adm-empty__title">Không tìm thấy người dùng phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +
        UI.renderPaginationHtml(pg) +
      '</div>';

    UI.bindPagination(container, function (p) { st.page = p; renderList(container, ctx); });
    document.getElementById('usrSearchIn').addEventListener('input', function (e) { st.q = e.target.value; st.page = 1; renderList(container, ctx); });
    document.getElementById('usrStatusFilter').addEventListener('change', function (e) { st.status = e.target.value; st.page = 1; renderList(container, ctx); });
  }

  function renderFormPage(container, ctx, isEdit) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var u = isEdit ? db.users.find(function (x) { return x.id === ctx.id; }) : null;
    if (isEdit && !u) { UI.renderNotFound(container, { backHref: 'users.html', backLabel: 'Quay lại Người dùng' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + (isEdit ? ('Chỉnh sửa người dùng — ' + UI.esc(u.fullName)) : 'Thêm người dùng mới') + '</h1><p class="adm-page-sub">Thông tin định danh, liên hệ và trạng thái hoạt động của tài khoản CASIC (không hiển thị mật khẩu).</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="users.html">← Quay lại Người dùng</a></div>' +
      '</div>' +
      '<form id="usrFormPage" class="adm-form-layout" novalidate>' +
        '<div id="usrFormErr" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">1. Thông tin định danh &amp; Liên hệ</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Họ và tên <span class="adm-req">*</span></label><input class="adm-input" name="fullName" required value="' + UI.esc(u ? u.fullName : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Tên đăng nhập (Username) <span class="adm-req">*</span></label><input class="adm-input" name="username" required value="' + UI.esc(u ? u.username : '') + '"' + (isEdit ? ' readonly style="background:var(--adm-surface-alt);"' : '') + '></div>' +
            '<div class="adm-field"><label class="adm-label">Email <span class="adm-req">*</span></label><input class="adm-input" type="email" name="email" required value="' + UI.esc(u ? u.email : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Số điện thoại</label><input class="adm-input" name="phone" value="' + UI.esc(u ? u.phone : '') + '"></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">2. Đơn vị công tác &amp; Trạng thái</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Đơn vị / Tổ chức</label><input class="adm-input" name="unit" value="' + UI.esc(u ? u.unit : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Trạng thái tài khoản</label><select class="adm-select" name="status">' +
              '<option value="ACTIVE"' + (!u || u.status === 'ACTIVE' ? ' selected' : '') + '>Hoạt động (ACTIVE)</option>' +
              '<option value="LOCKED"' + (u && u.status === 'LOCKED' ? ' selected' : '') + '>Khóa tài khoản (LOCKED)</option>' +
            '</select></div>' +
            (!isEdit
              ? '<div class="adm-field adm-field--full"><label class="adm-label">Mật khẩu khởi tạo (Demo đăng nhập website)</label><input class="adm-input" type="password" name="initialPassword" placeholder="Để trống sẽ dùng mật khẩu mặc định: Casic@123" autocomplete="new-password"><span class="adm-field-hint">Người dùng có thể dùng tài khoản &amp; mật khẩu này đăng nhập ngay tại trang Tài khoản CASIC và tự đổi mật khẩu sau.</span></div>'
              : '') +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span class="adm-field-hint">Mật khẩu tài khoản được bảo vệ và không hiển thị tại giao diện quản trị.</span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="' + (isEdit ? ('user-detail.html?id=' + encodeURIComponent(u.id)) : 'users.html') + '">Hủy bỏ</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary">' + (isEdit ? 'Lưu thay đổi' : 'Tạo người dùng') + '</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('usrFormPage');
    var errEl = document.getElementById('usrFormErr');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errEl.hidden = true;
      var payload = {
        fullName: form.fullName.value.trim(),
        username: form.username.value.trim().toLowerCase(),
        email: form.email.value.trim().toLowerCase(),
        phone: form.phone.value.trim(),
        unit: form.unit.value.trim(),
        status: form.status.value
      };
      if (!isEdit && form.initialPassword && form.initialPassword.value.trim()) {
        payload.initialPassword = form.initialPassword.value.trim();
      }
      if (!payload.fullName || !payload.username || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.email)) {
        errEl.textContent = 'Vui lòng nhập đầy đủ Họ tên, Username và Email đúng định dạng.';
        errEl.hidden = false;
        return;
      }
      var dup = db.users.find(function (x) {
        if (isEdit && x.id === u.id) return false;
        return x.username.toLowerCase() === payload.username || x.email.toLowerCase() === payload.email;
      });
      if (dup) {
        errEl.textContent = 'Username hoặc Email đã tồn tại trên hệ thống.';
        errEl.hidden = false;
        return;
      }
      DS.upsertItem('users', isEdit ? u.id : null, payload, { module: 'Người dùng', prefix: 'usr-casic', detail: (isEdit ? 'Cập nhật hồ sơ @' : 'Tạo tài khoản @') + payload.username });
      UI.go('users.html', isEdit ? ('Đã cập nhật người dùng ' + payload.fullName + '.') : ('Đã tạo người dùng @' + payload.username + '.'), 'success');
    });
  }

  function renderDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var user = db.users.find(function (x) { return x.id === ctx.id; });
    if (!user) { UI.renderNotFound(container, { backHref: 'users.html', backLabel: 'Quay lại Người dùng' }); return; }

    var userRooms = db.roomBookings.filter(function (b) { return b.userId === user.id; });
    var userConsults = db.consultings.filter(function (c) { return c.userId === user.id; });
    var userEvents = db.eventRegistrations.filter(function (r) { return r.userId === user.id; });
    var activeEventCount = userEvents.filter(function (r) { return r.status !== 'canceled'; }).length;

    var pubActs = [];
    try {
      var raw = localStorage.getItem('casic_user_activity_v1');
      if (raw) pubActs = (JSON.parse(raw) || []).filter(function (a) { return a && a.userId === user.id; });
    } catch (_) {}
    var combinedActs = pubActs.map(function (a) { return { at: a.createdAt, title: a.title, detail: a.detail }; })
      .concat(db.logs.filter(function (l) { return (l.target + ' ' + l.detail).indexOf(user.username) !== -1 || (l.target + ' ' + l.detail).indexOf(user.fullName) !== -1; })
        .map(function (l) { return { at: l.createdAt, title: l.action + ' • ' + l.module, detail: l.detail }; }))
      .sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Hồ sơ người dùng — ' + UI.esc(user.fullName) + '</h1><p class="adm-page-sub">' + UI.esc(user.id + ' • @' + user.username) + '</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="users.html">← Quay lại danh sách</a>' +
          '<button type="button" class="adm-btn ' + (user.status === 'ACTIVE' ? 'adm-btn--gold' : 'adm-btn--success') + '" id="usrToggleLockBtn">' + (user.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa tài khoản') + '</button>' +
          '<a class="adm-btn adm-btn--danger-outline" href="user-delete.html?id=' + encodeURIComponent(user.id) + '">Xóa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-kpi-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:18px;">' +
        '<div class="adm-kpi adm-kpi--blue"><div class="adm-kpi__top"><span class="adm-kpi__label">Đặt phòng</span></div><div class="adm-kpi__val">' + userRooms.length + '</div></div>' +
        '<div class="adm-kpi adm-kpi--teal"><div class="adm-kpi__top"><span class="adm-kpi__label">Lịch tư vấn</span></div><div class="adm-kpi__val">' + userConsults.length + '</div></div>' +
        '<div class="adm-kpi adm-kpi--gold"><div class="adm-kpi__top"><span class="adm-kpi__label">Tổng số sự kiện</span></div><div class="adm-kpi__val">' + activeEventCount + '</div></div>' +
        '<div class="adm-kpi adm-kpi--green"><div class="adm-kpi__top"><span class="adm-kpi__label">Trạng thái</span></div><div style="margin-top:8px;">' + UI.badge(user.status) + '</div></div>' +
      '</div>' +
      '<div class="adm-form-layout" style="max-width:none;">' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin cá nhân &amp; Bảo mật</h2></div>' +
          '<div class="adm-form-card__body"><dl class="adm-dl">' +
            '<div class="adm-dl__item"><dt>Mã người dùng (ID)</dt><dd>' + UI.esc(user.id) + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Tên đăng nhập</dt><dd>@' + UI.esc(user.username) + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Họ và tên</dt><dd>' + UI.esc(user.fullName) + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Email</dt><dd>' + UI.esc(user.email) + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Số điện thoại</dt><dd>' + UI.esc(user.phone || '—') + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Đơn vị / Tổ chức</dt><dd>' + UI.esc(user.unit || '—') + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Ngày đăng ký</dt><dd>' + UI.formatDateTimeVN(user.createdAt) + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Bảo mật mật khẩu</dt><dd><span class="adm-badge adm-badge--neutral">Ẩn — Không hiển thị mật khẩu</span></dd></div>' +
          '</dl></div>' +
        '</div>' +
        '<div class="adm-grid-2">' +
          '<div class="adm-form-card">' +
            '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Lịch sử đặt phòng (' + userRooms.length + ')</h2></div>' +
            '<div class="adm-table-wrap"><table class="adm-table" style="min-width:440px;"><thead><tr><th>Mã</th><th>Phòng</th><th>Ngày</th><th>Trạng thái</th></tr></thead><tbody>' +
              (userRooms.length ? userRooms.map(function (b) {
                return '<tr><td><a href="booking-detail.html?id=' + encodeURIComponent(b.id) + '" class="adm-table__code" style="text-decoration:none;">' + UI.esc(b.code) + '</a></td><td>' + UI.esc(DS.getRoomName(db, b.roomId)) + '</td><td>' + UI.formatDateVN(b.date) + '</td><td>' + UI.badge(b.status) + '</td></tr>';
              }).join('') : '<tr><td colspan="4"><div class="adm-empty">Chưa có lịch đặt phòng.</div></td></tr>') +
            '</tbody></table></div>' +
          '</div>' +
          '<div class="adm-form-card">' +
            '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Lịch sử tư vấn (' + userConsults.length + ')</h2></div>' +
            '<div class="adm-table-wrap"><table class="adm-table" style="min-width:440px;"><thead><tr><th>Mã</th><th>Lĩnh vực</th><th>Ngày</th><th>Trạng thái</th></tr></thead><tbody>' +
              (userConsults.length ? userConsults.map(function (c) {
                return '<tr><td><a href="consulting-detail.html?id=' + encodeURIComponent(c.id) + '" class="adm-table__code" style="text-decoration:none;">' + UI.esc(c.code) + '</a></td><td>' + UI.esc(c.type) + '</td><td>' + UI.formatDateVN(c.date) + '</td><td>' + UI.badge(c.status) + '</td></tr>';
              }).join('') : '<tr><td colspan="4"><div class="adm-empty">Chưa có lịch tư vấn.</div></td></tr>') +
            '</tbody></table></div>' +
          '</div>' +
        '</div>' +
        '<div class="adm-grid-2">' +
          '<div class="adm-form-card">' +
            '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Lịch sử tham gia sự kiện (' + userEvents.length + ')</h2></div>' +
            '<div class="adm-table-wrap"><table class="adm-table" style="min-width:440px;"><thead><tr><th>Mã</th><th>Sự kiện</th><th>Xác nhận</th><th>Điểm danh</th></tr></thead><tbody>' +
              (userEvents.length ? userEvents.map(function (r) {
                return '<tr><td><a href="event-registration-detail.html?id=' + encodeURIComponent(r.id) + '" class="adm-table__code" style="text-decoration:none;">' + UI.esc(r.code) + '</a></td><td>' + UI.esc(r.eventTitle) + '</td><td>' + UI.badge(r.status) + '</td><td>' + UI.badge(r.attendance) + '</td></tr>';
              }).join('') : '<tr><td colspan="4"><div class="adm-empty">Chưa đăng ký sự kiện nào.</div></td></tr>') +
            '</tbody></table></div>' +
          '</div>' +
          '<div class="adm-form-card">' +
            '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Lịch sử hoạt động (' + combinedActs.length + ')</h2></div>' +
            '<div class="adm-form-card__body">' +
              (combinedActs.length
                ? '<ul style="margin:0;padding-left:18px;font-size:0.82rem;display:flex;flex-direction:column;gap:7px;">' +
                  combinedActs.slice(0, 12).map(function (a) { return '<li><strong>' + UI.formatDateTimeVN(a.at) + '</strong> — ' + UI.esc(a.title) + (a.detail ? ': ' + UI.esc(a.detail) : '') + '</li>'; }).join('') + '</ul>'
                : '<div class="adm-empty">Chưa ghi nhận hoạt động của tài khoản này.</div>') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.getElementById('usrToggleLockBtn').addEventListener('click', function () {
      var next = user.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
      DS.upsertItem('users', user.id, { status: next }, { module: 'Người dùng', detail: (next === 'LOCKED' ? 'Khóa' : 'Mở khóa') + ' tài khoản @' + user.username });
      UI.toast('Đã ' + (next === 'LOCKED' ? 'khóa' : 'mở khóa') + ' tài khoản ' + user.fullName + '.', 'success');
      ctx.refresh();
    });
  }

  function renderDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var u = db.users.find(function (x) { return x.id === ctx.id; });
    if (!u) { UI.renderNotFound(container, { backHref: 'users.html', backLabel: 'Quay lại Người dùng' }); return; }

    var uRooms = db.roomBookings.filter(function (b) { return b.userId === u.id; }).length;
    var uConsults = db.consultings.filter(function (c) { return c.userId === u.id; }).length;
    var uEvents = db.eventRegistrations.filter(function (r) { return r.userId === u.id; }).length;
    var uTotal = uRooms + uConsults + uEvents;

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa người dùng',
      backHref: 'users.html',
      heading: 'Xóa tài khoản ' + u.fullName + ' (@' + u.username + ')?',
      blockMessage: uTotal > 0 ? ('Không thể xóa tài khoản "' + u.fullName + '" vì đang có ' + uTotal + ' bản ghi lịch sử (' + uRooms + ' đặt phòng, ' + uConsults + ' tư vấn, ' + uEvents + ' sự kiện). Vui lòng dùng nút "Khóa tài khoản" để bảo toàn lịch sử.') : '',
      warning: uTotal === 0 ? 'Tài khoản chưa có lịch sử giao dịch nên có thể xóa khỏi danh sách quản trị.' : '',
      summary: [
        { label: 'ID tài khoản', value: u.id },
        { label: 'Trạng thái', rawHtml: UI.badge(u.status) },
        { label: 'Họ tên & Username', value: u.fullName + ' (@' + u.username + ')' },
        { label: 'Email / Điện thoại', value: u.email + ' • ' + (u.phone || '—') },
        { label: 'Lịch sử gắn với tài khoản', value: uRooms + ' đặt phòng • ' + uConsults + ' tư vấn • ' + uEvents + ' sự kiện', full: true }
      ],
      altActionHtml: u.status !== 'LOCKED' ? '<button type="button" class="adm-btn adm-btn--gold" id="usrLockInstead">Khóa tài khoản thay vì xóa</button>' : '',
      onMount: function () {
        var btn = document.getElementById('usrLockInstead');
        if (btn) {
          btn.addEventListener('click', function () {
            DS.upsertItem('users', u.id, { status: 'LOCKED' }, { module: 'Người dùng', detail: 'Khóa tài khoản @' + u.username });
            UI.go('users.html', 'Đã khóa tài khoản @' + u.username + '.', 'info');
          });
        }
      },
      onConfirm: function () {
        var res = DS.deleteItem('users', u.id, { module: 'Người dùng', detail: 'Xóa tài khoản @' + u.username });
        if (!res.ok) { UI.toast(res.message, 'danger'); return; }
        UI.go('users.html', 'Đã xóa người dùng ' + u.fullName + '.', 'success');
      }
    });
  }

  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES.users = { render: renderList };
  global.CASIC_ADMIN_MODULES['user-create'] = { render: function (c, ctx) { renderFormPage(c, ctx, false); } };
  global.CASIC_ADMIN_MODULES['user-detail'] = { render: renderDetail };
  global.CASIC_ADMIN_MODULES['user-delete'] = { render: renderDelete };
})(window);
