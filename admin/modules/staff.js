/* ============================================================================
   CASIC ADMIN — MODULE QUẢN LÝ NHÂN SỰ (COMPLETE HR MANAGEMENT)
   File: admin/modules/staff.js
   Routes:
     1. staff             -> Danh sách nhân sự (4 KPI, search/filters, 10 cols, icon actions + 3-dots)
     2. staff-create      -> Thêm nhân sự mới (4 nhóm: Cá nhân, Công tác, Bổ sung, Tài liệu)
     3. staff-edit        -> Chỉnh sửa hồ sơ nhân sự
     4. staff-detail      -> Chi tiết hồ sơ nhân sự (Header + 4 tabs: Tổng quan, Quá trình công tác, Tài liệu, Tài khoản)
     5. staff-delete      -> Xác nhận xóa hồ sơ nhân sự
     6. staff-departments -> Phòng ban & Chức vụ (CRUD + danh sách nhân sự thuộc từng phòng/chức vụ)
     7. staff-history     -> Quá trình công tác (Lịch sử biến động + ghi nhận sự kiện mới)
     8. staff-accounts    -> Tài khoản & Phân quyền (Liên kết 1-1, phân tách hồ sơ / Admin / Website)
   ============================================================================ */

(function (global) {
  'use strict';

  var DEPARTMENT_NAMES = [
    'Ban giám đốc',
    'Phòng Thông Tin',
    'Phòng Dịch Vụ',
    'Phòng Khởi Nghiệp - Đổi Mới Sáng Tạo'
  ];

  var ICO_EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  var ICO_EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
  var ICO_MORE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/></svg>';

  var EVENT_TYPES = [
    'Tiếp nhận nhân sự',
    'Thay đổi chức vụ',
    'Điều chuyển phòng ban',
    'Bổ nhiệm',
    'Tạm nghỉ',
    'Quay lại làm việc',
    'Nghỉ việc'
  ];

  var ASSIGNABLE_ROLES = [
    'Chuyên viên nghiệp vụ',
    'Điều phối đặt lịch & cơ sở',
    'Chuyên viên tư vấn',
    'Biên tập viên nội dung',
    'Quản trị viên phòng ban'
  ];

  var listState = { q: '', dept: 'all', pos: 'all', status: 'all', page: 1 };
  var deptTabState = { tab: 'departments', editId: '', viewMembersOf: '', showForm: false, q: '' };
  var histState = { staffId: 'all', eventType: 'all', q: '' };
  var accState = { q: '', linkFilter: 'all', linkingStaffId: '' };

  function normalizeStatus(st) {
    var s = String(st || 'active').toLowerCase();
    if (s === 'on_leave') return 'on_leave';
    if (s === 'resigned' || s === 'inactive') return 'resigned';
    return 'active';
  }

  function statusBadgeHtml(UI, st) {
    var n = normalizeStatus(st);
    if (n === 'on_leave') return UI.badge('on_leave');
    if (n === 'resigned') return UI.badge('resigned');
    return UI.badge('working');
  }

  function renderHrSubTabs(activeRoute, db) {
    var items = [
      { route: 'staff', href: 'staff.html', label: 'Danh sách nhân sự', cnt: (db.staff || []).length },
      { route: 'staff-departments', href: 'staff-departments.html', label: 'Phòng ban & chức vụ', cnt: (db.departments || []).length },
      { route: 'staff-history', href: 'staff-history.html', label: 'Quá trình công tác', cnt: (db.staffWorkHistory || []).length },
      { route: 'staff-accounts', href: 'staff-accounts.html', label: 'Tài khoản & phân quyền', cnt: (db.staff || []).filter(function (s) { return s && s.linkedAccount; }).length }
    ];
    return '<div class="hr-tabs-bar">' + items.map(function (it) {
      return '<a class="hr-tab-pill' + (it.route === activeRoute ? ' is-active' : '') + '" href="' + it.href + '">' +
        '<span>' + it.label + '</span><span class="hr-tab-pill__cnt">' + it.cnt + '</span>' +
      '</a>';
    }).join('') + '</div>';
  }

  /* ==========================================================================
     1. DANH SÁCH NHÂN SỰ (staff.html)
     ========================================================================== */
  function renderList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var all = Array.isArray(db.staff) ? db.staff : [];

    var totalCount = all.length;
    var activeCount = all.filter(function (s) { return normalizeStatus(s.status) === 'active'; }).length;
    var leaveCount = all.filter(function (s) { return normalizeStatus(s.status) === 'on_leave'; }).length;
    var resignedCount = all.filter(function (s) { return normalizeStatus(s.status) === 'resigned'; }).length;

    var deptNames = (db.departments || []).map(function (d) { return d.name; });
    all.forEach(function (s) { if (s.category && deptNames.indexOf(s.category) === -1) deptNames.push(s.category); });
    var posNames = (db.positions || []).map(function (p) { return p.name; });
    all.forEach(function (s) { if (s.role && posNames.indexOf(s.role) === -1) posNames.push(s.role); });

    var filtered = all.filter(function (s) {
      if (listState.dept !== 'all' && s.category !== listState.dept) return false;
      if (listState.pos !== 'all' && s.role !== listState.pos) return false;
      if (listState.status !== 'all' && normalizeStatus(s.status) !== listState.status) return false;
      if (listState.q) {
        var hay = [s.staffCode, s.name, s.email, s.phone, s.category, s.role].join(' ').toLowerCase();
        if (hay.indexOf(listState.q.toLowerCase()) === -1) return false;
      }
      return true;
    });

    var pg = UI.paginate(filtered, listState.page, (db.settings && db.settings.defaultPageSize) || 8);
    listState.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div>' +
          '<h1 class="adm-page-title">Quản lý Nhân sự</h1>' +
          '<p class="adm-page-sub">Quản lý hồ sơ cán bộ, chuyên viên và đội ngũ nhân sự Trung tâm CASIC TP. Cần Thơ.</p>' +
        '</div>' +
        '<div class="adm-page-actions">' +
          '<button type="button" class="adm-btn adm-btn--outline" id="hrRefreshBtn">Làm mới</button>' +
          '<a class="adm-btn adm-btn--primary" href="staff-create.html">+ Thêm nhân sự</a>' +
        '</div>' +
      '</div>' +

      // 4 KPI Cards (real data only)
      '<div class="adm-kpi-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:18px;">' +
        '<div class="adm-kpi adm-kpi--blue"><div class="adm-kpi__top"><span class="adm-kpi__label">Tổng số nhân sự</span></div><div class="adm-kpi__val">' + totalCount + '</div><div class="adm-kpi__sub">Hồ sơ đang lưu trữ</div></div>' +
        '<div class="adm-kpi adm-kpi--green"><div class="adm-kpi__top"><span class="adm-kpi__label">Đang công tác</span></div><div class="adm-kpi__val">' + activeCount + '</div><div class="adm-kpi__sub">Nhân sự làm việc chính thức</div></div>' +
        '<div class="adm-kpi adm-kpi--gold"><div class="adm-kpi__top"><span class="adm-kpi__label">Tạm nghỉ</span></div><div class="adm-kpi__val">' + leaveCount + '</div><div class="adm-kpi__sub">Nghỉ phép dài hạn / tạm hoãn</div></div>' +
        '<div class="adm-kpi adm-kpi--red"><div class="adm-kpi__top"><span class="adm-kpi__label">Đã nghỉ việc</span></div><div class="adm-kpi__val">' + resignedCount + '</div><div class="adm-kpi__sub">Vẫn giữ lịch sử công tác</div></div>' +
      '</div>' +

      '<div class="adm-card">' +
        '<div class="adm-toolbar" style="flex-wrap:wrap;">' +
          '<div class="adm-search-field" style="min-width:230px;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="hrSearchIn" placeholder="Tìm mã nhân sự, họ tên, email, SĐT..." value="' + UI.esc(listState.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="hrDeptFilter"><option value="all">Tất cả phòng ban</option>' +
            deptNames.map(function (d) { return '<option value="' + UI.esc(d) + '"' + (listState.dept === d ? ' selected' : '') + '>' + UI.esc(d) + '</option>'; }).join('') +
          '</select>' +
          '<select class="adm-filter-select" id="hrPosFilter"><option value="all">Tất cả chức vụ</option>' +
            posNames.map(function (p) { return '<option value="' + UI.esc(p) + '"' + (listState.pos === p ? ' selected' : '') + '>' + UI.esc(p) + '</option>'; }).join('') +
          '</select>' +
          '<select class="adm-filter-select" id="hrStatusFilter">' +
            '<option value="all">Tất cả trạng thái</option>' +
            '<option value="active"' + (listState.status === 'active' ? ' selected' : '') + '>Đang công tác</option>' +
            '<option value="on_leave"' + (listState.status === 'on_leave' ? ' selected' : '') + '>Tạm nghỉ</option>' +
            '<option value="resigned"' + (listState.status === 'resigned' ? ' selected' : '') + '>Đã nghỉ việc</option>' +
          '</select>' +
          '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" id="hrClearFilterBtn">Xóa bộ lọc</button>' +
        '</div>' +

        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Ảnh</th><th>Mã nhân sự</th><th>Họ và tên</th><th>Phòng ban</th><th>Chức vụ</th><th>Email</th><th>Số điện thoại</th><th>Ngày vào làm</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (s) {
              return '<tr>' +
                '<td><img class="adm-table__thumb" style="width:40px;height:40px;border-radius:10px;object-position:top;" src="' + UI.esc(UI.imgUrl(s.img)) + '"' + UI.mediaKeyAttr(s) + ' alt=""></td>' +
                '<td><span class="adm-code">' + UI.esc(s.staffCode || s.id) + '</span></td>' +
                '<td><span class="adm-table__primary">' + UI.esc(s.name) + '</span><span class="adm-table__sub">' + UI.esc(s.degree || '—') + '</span></td>' +
                '<td><span class="adm-badge adm-badge--info">' + UI.esc(s.category || '—') + '</span></td>' +
                '<td>' + UI.esc(s.role || '—') + '</td>' +
                '<td>' + UI.esc(s.email || '—') + '</td>' +
                '<td style="white-space:nowrap;">' + UI.esc(s.phone || '—') + '</td>' +
                '<td style="white-space:nowrap;">' + (s.joinDate ? UI.formatDateVN(s.joinDate) : '—') + '</td>' +
                '<td>' + statusBadgeHtml(UI, s.status) + '</td>' +
                '<td><div class="hr-icon-actions">' +
                  '<a class="hr-ico-btn" href="staff-detail.html?id=' + encodeURIComponent(s.id) + '" title="Xem hồ sơ" aria-label="Xem hồ sơ ' + UI.esc(s.name) + '">' + ICO_EYE + '</a>' +
                  '<a class="hr-ico-btn" href="staff-edit.html?id=' + encodeURIComponent(s.id) + '" title="Chỉnh sửa" aria-label="Chỉnh sửa ' + UI.esc(s.name) + '">' + ICO_EDIT + '</a>' +
                  '<div class="hr-more-wrap">' +
                    '<button type="button" class="hr-ico-btn" data-hr-more="' + UI.esc(s.id) + '" title="Thao tác bổ sung" aria-label="Thao tác bổ sung">' + ICO_MORE + '</button>' +
                    '<div class="hr-more-menu" data-hr-menu="' + UI.esc(s.id) + '" hidden>' +
                      '<button type="button" class="hr-more-item" data-hr-cycle-st="' + UI.esc(s.id) + '">Cập nhật trạng thái</button>' +
                      '<a class="hr-more-item hr-more-item--danger" href="staff-delete.html?id=' + encodeURIComponent(s.id) + '">Xóa hồ sơ</a>' +
                    '</div>' +
                  '</div>' +
                '</div></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="10"><div class="adm-empty"><div class="adm-empty__title">Không tìm thấy hồ sơ nhân sự phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +
        UI.renderPaginationHtml(pg) +
      '</div>';

    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
    UI.bindPagination(container, function (p) { listState.page = p; renderList(container, ctx); });
    document.getElementById('hrSearchIn').addEventListener('input', function (e) { listState.q = e.target.value; listState.page = 1; renderList(container, ctx); });
    document.getElementById('hrDeptFilter').addEventListener('change', function (e) { listState.dept = e.target.value; listState.page = 1; renderList(container, ctx); });
    document.getElementById('hrPosFilter').addEventListener('change', function (e) { listState.pos = e.target.value; listState.page = 1; renderList(container, ctx); });
    document.getElementById('hrStatusFilter').addEventListener('change', function (e) { listState.status = e.target.value; listState.page = 1; renderList(container, ctx); });
    document.getElementById('hrClearFilterBtn').addEventListener('click', function () {
      listState = { q: '', dept: 'all', pos: 'all', status: 'all', page: 1 };
      renderList(container, ctx);
    });
    document.getElementById('hrRefreshBtn').addEventListener('click', function () {
      UI.toast('Đã làm mới danh sách nhân sự.', 'info');
      renderList(container, ctx);
    });

    // Three-dots menu toggle
    container.querySelectorAll('[data-hr-more]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var id = btn.getAttribute('data-hr-more');
        var menu = container.querySelector('[data-hr-menu="' + id + '"]');
        var willOpen = menu && menu.hidden;
        container.querySelectorAll('.hr-more-menu').forEach(function (m) { m.hidden = true; });
        if (menu && willOpen) menu.hidden = false;
      });
    });
    container.addEventListener('click', function () {
      container.querySelectorAll('.hr-more-menu').forEach(function (m) { m.hidden = true; });
    });

    // Quick status cycle inside three-dots menu
    container.querySelectorAll('[data-hr-cycle-st]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-hr-cycle-st');
        var stf = all.find(function (x) { return x.id === id; });
        if (!stf) return;
        var cur = normalizeStatus(stf.status);
        var next = cur === 'active' ? 'on_leave' : (cur === 'on_leave' ? 'resigned' : 'active');
        DS.saveStaffMember(stf.id, { status: next });
        UI.toast('Đã cập nhật trạng thái làm việc của ' + stf.name + '.', 'success');
        renderList(container, ctx);
      });
    });
  }

  /* ==========================================================================
     2. THÊM / CHỈNH SỬA HỒ SƠ NHÂN SỰ (staff-create.html / staff-edit.html)
     ========================================================================== */
  function renderFormPage(container, ctx, isEdit) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var all = db.staff || [];
    var s = isEdit ? all.find(function (x) { return x.id === ctx.id; }) : null;
    if (isEdit && !s) { UI.renderNotFound(container, { backHref: 'staff.html', backLabel: 'Quay lại Nhân sự' }); return; }

    var depts = DEPARTMENT_NAMES.map(function (name, idx) {
      var found = (db.departments || []).find(function (d) { return d && d.name === name; });
      return found || {
        id: 'dept-standard-' + (idx + 1),
        code: 'PB-' + String(idx + 1).padStart(2, '0'),
        name: name,
        status: 'active'
      };
    });
    var positions = (db.positions || []).filter(function (p) { return p && p.status !== 'inactive'; });
    var suggestedCode = s ? s.staffCode : ('CASIC-NS-' + String(all.length + 1).padStart(3, '0'));
    var draftDocs = s && Array.isArray(s.documents) ? s.documents.slice() : [];

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div>' +
          '<h1 class="adm-page-title">' + (isEdit ? ('Chỉnh sửa hồ sơ — ' + UI.esc(s.name)) : 'Thêm nhân sự mới') + '</h1>' +
          '<p class="adm-page-sub">Quản lý thông tin cá nhân, công tác, chuyên môn và tài liệu hồ sơ (không tự tạo tài khoản đăng nhập).</p>' +
        '</div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="staff.html">← Quay lại Danh sách</a></div>' +
      '</div>' +

      '<form id="hrFormPage" class="adm-form-layout" novalidate>' +
        '<div id="hrFormErr" class="adm-alert adm-alert--danger" hidden></div>' +

        // GROUP 1: THÔNG TIN CÁ NHÂN
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">1. Thông tin cá nhân</h2></div>' +
          '<div class="adm-form-card__body">' +
            '<div style="margin-bottom:16px;" id="hrAvatarUploaderHost"></div>' +
            '<div class="adm-form-grid">' +
              '<div class="adm-field"><label class="adm-label">Mã nhân sự <span class="adm-req">*</span></label><input class="adm-input" name="staffCode" required value="' + UI.esc(suggestedCode) + '" placeholder="CASIC-NS-032"></div>' +
              '<div class="adm-field"><label class="adm-label">Họ và tên <span class="adm-req">*</span></label><input class="adm-input" name="name" required value="' + UI.esc(s ? s.name : '') + '" placeholder="Nguyễn Minh Quân"></div>' +
              '<div class="adm-field"><label class="adm-label">Ngày sinh</label><input class="adm-input" type="date" name="dob" value="' + UI.esc(s ? (s.dob || '') : '') + '"></div>' +
              '<div class="adm-field"><label class="adm-label">Giới tính</label><select class="adm-select" name="gender">' +
                '<option value="">— Chọn —</option>' +
                '<option value="Nam"' + (s && s.gender === 'Nam' ? ' selected' : '') + '>Nam</option>' +
                '<option value="Nữ"' + (s && s.gender === 'Nữ' ? ' selected' : '') + '>Nữ</option>' +
                '<option value="Khác"' + (s && s.gender === 'Khác' ? ' selected' : '') + '>Khác</option>' +
              '</select></div>' +
              '<div class="adm-field"><label class="adm-label">Số điện thoại</label><input class="adm-input" name="phone" value="' + UI.esc(s ? (s.phone || '') : '') + '" placeholder="0909 123 456"></div>' +
              '<div class="adm-field"><label class="adm-label">Email công tác</label><input class="adm-input" type="email" name="email" value="' + UI.esc(s ? (s.email || '') : '') + '" placeholder="ten@casic.vn"></div>' +
              '<div class="adm-field"><label class="adm-label">Địa chỉ thường trú</label><input class="adm-input" name="address" value="' + UI.esc(s ? (s.address || '') : '') + '"></div>' +
              '<div class="adm-field"><label class="adm-label">Địa chỉ liên hệ</label><input class="adm-input" name="contactAddress" value="' + UI.esc(s ? (s.contactAddress || '') : '') + '"></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // GROUP 2: THÔNG TIN CÔNG TÁC
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">2. Thông tin công tác</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Phòng ban <span class="adm-req">*</span></label><select class="adm-select" name="category" required>' +
              depts.map(function (d) { return '<option value="' + UI.esc(d.name) + '"' + (s && s.category === d.name ? ' selected' : '') + '>' + UI.esc(d.name) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Chức vụ <span class="adm-req">*</span></label><select class="adm-select" name="role" required>' +
              positions.map(function (p) { return '<option value="' + UI.esc(p.name) + '"' + (s && s.role === p.name ? ' selected' : '') + '>' + UI.esc(p.name) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Vị trí công tác</label><input class="adm-input" name="workLocation" value="' + UI.esc(s ? (s.workLocation || '') : '') + '" placeholder="CASIC Hub / CASIC Complex Hub"></div>' +
            '<div class="adm-field"><label class="adm-label">Ngày vào làm</label><input class="adm-input" type="date" name="joinDate" value="' + UI.esc(s ? (s.joinDate || '') : new Date().toISOString().slice(0, 10)) + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Loại hợp đồng</label><select class="adm-select" name="contractType">' +
              ['Viên chức', 'Hợp đồng không xác định thời hạn', 'Hợp đồng xác định thời hạn', 'Thử việc / Cộng tác viên'].map(function (ct) {
                return '<option value="' + UI.esc(ct) + '"' + (s && s.contractType === ct ? ' selected' : '') + '>' + UI.esc(ct) + '</option>';
              }).join('') +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Người quản lý trực tiếp</label><select class="adm-select" name="managerId"><option value="">— Không chỉ định —</option>' +
              all.filter(function (m) { return !s || m.id !== s.id; }).map(function (m) {
                return '<option value="' + UI.esc(m.id) + '"' + (s && s.managerId === m.id ? ' selected' : '') + '>' + UI.esc(m.name + ' (' + (m.role || '') + ')') + '</option>';
              }).join('') +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Trạng thái làm việc</label><select class="adm-select" name="status">' +
              '<option value="active"' + (!s || normalizeStatus(s.status) === 'active' ? ' selected' : '') + '>Đang công tác</option>' +
              '<option value="on_leave"' + (s && normalizeStatus(s.status) === 'on_leave' ? ' selected' : '') + '>Tạm nghỉ</option>' +
              '<option value="resigned"' + (s && normalizeStatus(s.status) === 'resigned' ? ' selected' : '') + '>Đã nghỉ việc</option>' +
            '</select></div>' +
          '</div></div>' +
        '</div>' +

        // GROUP 3: THÔNG TIN BỔ SUNG
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">3. Thông tin bổ sung</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Trình độ chuyên môn</label><input class="adm-input" name="degree" value="' + UI.esc(s ? (s.degree || '') : '') + '" placeholder="Thạc sĩ / Kỹ sư / Cử nhân..."></div>' +
            '<div class="adm-field"><label class="adm-label">Chuyên ngành</label><input class="adm-input" name="major" value="' + UI.esc(s ? (s.major || '') : '') + '" placeholder="Khoa học máy tính / Quản lý kinh tế..."></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Chuyên môn / Lĩnh vực phụ trách</label><input class="adm-input" name="tag" value="' + UI.esc(s ? (s.tag || '') : '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Giới thiệu ngắn / Kinh nghiệm</label><textarea class="adm-textarea" name="exp" rows="3">' + UI.esc(s ? (s.exp || s.bio || '') : '') + '</textarea></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Ghi chú nội bộ (chỉ hiển thị trong Admin)</label><textarea class="adm-textarea" name="internalNote" rows="2">' + UI.esc(s ? (s.internalNote || '') : '') + '</textarea></div>' +
          '</div></div>' +
        '</div>' +

        // GROUP 4: TÀI LIỆU HỒ SƠ
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><div><h2 class="adm-form-card__title">4. Tài liệu hồ sơ</h2><span class="adm-form-card__sub">Đính kèm danh mục quyết định tuyển dụng, hợp đồng, bằng cấp (chế độ Frontend Demo lưu metadata tệp)</span></div></div>' +
          '<div class="adm-form-card__body">' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px;">' +
              '<select class="adm-filter-select" id="hrDocTypeSel" style="height:38px;">' +
                '<option value="Quyết định bổ nhiệm">Quyết định bổ nhiệm</option>' +
                '<option value="Hợp đồng lao động">Hợp đồng lao động</option>' +
                '<option value="Bằng cấp / Chứng chỉ">Bằng cấp / Chứng chỉ</option>' +
                '<option value="Sơ yếu lý lịch">Sơ yếu lý lịch</option>' +
              '</select>' +
              '<label class="adm-btn adm-btn--outline adm-btn--sm" style="cursor:pointer;">+ Đính kèm tệp<input type="file" id="hrDocFileIn" hidden></label>' +
            '</div>' +
            '<div id="hrDraftDocsList"></div>' +
          '</div>' +
        '</div>' +

        '<div class="adm-form-footer">' +
          '<span style="font-size:0.8rem;color:var(--adm-muted);">Lưu hồ sơ nhân sự không tự động tạo tài khoản đăng nhập hệ thống.</span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="' + (isEdit ? ('staff-detail.html?id=' + encodeURIComponent(s.id)) : 'staff.html') + '">Hủy</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary" id="hrSubmitBtn">Lưu nhân sự</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('hrFormPage');
    var errEl = document.getElementById('hrFormErr');
    var submitBtn = document.getElementById('hrSubmitBtn');
    var docsHost = document.getElementById('hrDraftDocsList');

    function renderDraftDocs() {
      if (!draftDocs.length) {
        docsHost.innerHTML = '<div style="font-size:0.82rem;color:var(--adm-muted);">Chưa có tài liệu đính kèm.</div>';
        return;
      }
      docsHost.innerHTML = '<div style="display:flex;flex-direction:column;gap:8px;">' + draftDocs.map(function (d, idx) {
        return '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border:1px solid var(--adm-border);border-radius:9px;background:#F8FAFC;">' +
          '<div><strong style="font-size:0.84rem;color:var(--adm-navy);">' + UI.esc(d.name) + '</strong> <span class="adm-badge adm-badge--neutral" style="margin-left:6px;">' + UI.esc(d.docType) + '</span></div>' +
          '<button type="button" class="adm-btn adm-btn--danger-outline adm-btn--xs" data-rm-doc="' + idx + '">Xóa</button>' +
        '</div>';
      }).join('') + '</div>';
      docsHost.querySelectorAll('[data-rm-doc]').forEach(function (b) {
        b.addEventListener('click', function () {
          draftDocs.splice(Number(b.getAttribute('data-rm-doc')), 1);
          renderDraftDocs();
        });
      });
    }
    renderDraftDocs();

    document.getElementById('hrDocFileIn').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      draftDocs.unshift({
        id: 'doc-' + Date.now().toString(36),
        name: file.name,
        docType: document.getElementById('hrDocTypeSel').value,
        sizeBytes: file.size || 0,
        uploadedAt: new Date().toISOString()
      });
      e.target.value = '';
      renderDraftDocs();
    });

    var uploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(document.getElementById('hrAvatarUploaderHost'), {
      baseDir: 'staff',
      entityLabel: 'ảnh đại diện nhân sự',
      initialImage: s ? (s.img || '') : '',
      initialMediaKey: s ? (s.imageMediaKey || '') : '',
      initialMeta: s ? (s.imageMeta || null) : null,
      getTitleHint: function () { return form.name ? form.name.value.trim() : ''; }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errEl.hidden = true;
      var emailVal = form.email.value.trim();
      var phoneVal = form.phone.value.trim();
      if (!form.staffCode.value.trim() || !form.name.value.trim() || !form.category.value || !form.role.value) {
        errEl.textContent = 'Vui lòng nhập đầy đủ Mã nhân sự, Họ và tên, Phòng ban và Chức vụ.';
        errEl.hidden = false;
        return;
      }
      if (emailVal && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal)) {
        errEl.textContent = 'Định dạng Email công tác chưa hợp lệ.';
        errEl.hidden = false;
        return;
      }
      if (phoneVal && !/^(0|\+?84)[0-9\s.\-()]{8,14}$/.test(phoneVal)) {
        errEl.textContent = 'Định dạng Số điện thoại Việt Nam chưa hợp lệ.';
        errEl.hidden = false;
        return;
      }

      submitBtn.disabled = true;
      var commitFn = typeof uploader.commitForSave === 'function' ? uploader.commitForSave() : uploader.commit();
      commitFn.then(function (imgRes) {
        var res = DS.saveStaffMember(isEdit ? s.id : null, {
          staffCode: form.staffCode.value.trim(),
          name: form.name.value.trim(),
          dob: form.dob.value,
          gender: form.gender.value,
          phone: phoneVal,
          email: emailVal,
          address: form.address.value.trim(),
          contactAddress: form.contactAddress.value.trim(),
          category: form.category.value,
          role: form.role.value,
          workLocation: form.workLocation.value.trim(),
          joinDate: form.joinDate.value,
          contractType: form.contractType.value,
          managerId: form.managerId.value,
          status: form.status.value,
          degree: form.degree.value.trim(),
          major: form.major.value.trim(),
          tag: form.tag.value.trim(),
          exp: form.exp.value.trim(),
          internalNote: form.internalNote.value.trim(),
          img: imgRes.image || (s ? s.img : 'image/staff/Doi_Ngu_1.jpg'),
          imageMediaKey: imgRes.imageMediaKey || '',
          imageMeta: imgRes.imageMeta || null,
          documents: draftDocs
        });
        if (!res.ok) {
          submitBtn.disabled = false;
          errEl.textContent = res.message;
          errEl.hidden = false;
          return;
        }
        UI.go('staff-detail.html?id=' + encodeURIComponent(res.item.id), isEdit ? 'Đã cập nhật hồ sơ nhân sự.' : 'Đã thêm nhân sự mới thành công.', 'success');
      }).catch(function (err) {
        submitBtn.disabled = false;
        errEl.textContent = (err && err.message) || 'Không thể lưu ảnh đại diện.';
        errEl.hidden = false;
      });
    });
  }

  /* ==========================================================================
     3. CHI TIẾT HỒ SƠ NHÂN SỰ (staff-detail.html?id=...&tab=overview|history|docs|account)
     ========================================================================== */
  function renderDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var s = (db.staff || []).find(function (x) { return x.id === ctx.id; });
    if (!s) { UI.renderNotFound(container, { backHref: 'staff.html', backLabel: 'Quay lại Nhân sự' }); return; }

    var manager = s.managerId ? (db.staff || []).find(function (m) { return m.id === s.managerId; }) : null;

    var overviewHtml =
      '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;">' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin cá nhân &amp; Liên hệ</h2></div>' +
          '<div class="adm-form-card__body"><dl class="adm-dl">' +
            '<div class="adm-dl__item"><dt>Mã nhân sự</dt><dd><code>' + UI.esc(s.staffCode || s.id) + '</code></dd></div>' +
            '<div class="adm-dl__item"><dt>Giới tính / Ngày sinh</dt><dd>' + UI.esc((s.gender || '—') + (s.dob ? (' • ' + UI.formatDateVN(s.dob)) : '')) + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Email</dt><dd>' + UI.esc(s.email || 'Chưa cập nhật') + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Số điện thoại</dt><dd>' + UI.esc(s.phone || 'Chưa cập nhật') + '</dd></div>' +
            '<div class="adm-dl__item adm-dl__item--full"><dt>Địa chỉ</dt><dd>' + UI.esc(s.address || 'Chưa cập nhật') + '</dd></div>' +
            '<div class="adm-dl__item adm-dl__item--full"><dt>Địa chỉ liên hệ</dt><dd>' + UI.esc(s.contactAddress || s.address || 'Chưa cập nhật') + '</dd></div>' +
          '</dl></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin công tác &amp; Chuyên môn</h2></div>' +
          '<div class="adm-form-card__body"><dl class="adm-dl">' +
            '<div class="adm-dl__item"><dt>Phòng ban</dt><dd>' + UI.esc(s.category || '—') + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Chức vụ</dt><dd>' + UI.esc(s.role || '—') + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Ngày vào làm</dt><dd>' + (s.joinDate ? UI.formatDateVN(s.joinDate) : '—') + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Loại hợp đồng</dt><dd>' + UI.esc(s.contractType || '—') + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Quản lý trực tiếp</dt><dd>' + UI.esc(manager ? manager.name : '—') + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Trình độ / Chuyên ngành</dt><dd>' + UI.esc((s.degree || '—') + (s.major ? (' • ' + s.major) : '')) + '</dd></div>' +
            '<div class="adm-dl__item adm-dl__item--full"><dt>Kinh nghiệm &amp; Giới thiệu</dt><dd>' + UI.esc(s.exp || 'Chưa cập nhật') + '</dd></div>' +
            (s.internalNote ? '<div class="adm-dl__item adm-dl__item--full"><dt>Ghi chú nội bộ</dt><dd>' + UI.esc(s.internalNote) + '</dd></div>' : '') +
          '</dl></div>' +
        '</div>' +
      '</div>';

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Chi tiết hồ sơ nhân sự</h1><p class="adm-page-sub">Xem đầy đủ thông tin hành chính và chuyên môn công tác của nhân sự.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="staff.html">← Quay lại Danh sách</a></div>' +
      '</div>' +

      '<div class="hr-profile-hero">' +
        '<div class="hr-profile-hero__left">' +
          '<img class="hr-profile-avatar" src="' + UI.esc(UI.imgUrl(s.img)) + '"' + UI.mediaKeyAttr(s) + ' alt="">' +
          '<div>' +
            '<h2 class="hr-profile-name">' + UI.esc(s.name) + '</h2>' +
            '<div class="hr-profile-meta">' +
              '<span class="adm-code">' + UI.esc(s.staffCode || s.id) + '</span>' +
              '<span>• ' + UI.esc(s.role || '—') + '</span>' +
              '<span>• ' + UI.esc(s.category || '—') + '</span>' +
              statusBadgeHtml(UI, s.status) +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--primary" href="staff-edit.html?id=' + encodeURIComponent(s.id) + '">Chỉnh sửa hồ sơ</a>' +
          '<a class="adm-btn adm-btn--danger-outline" href="staff-delete.html?id=' + encodeURIComponent(s.id) + '">Xóa hồ sơ</a>' +
        '</div>' +
      '</div>' +

      overviewHtml;

    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);

    var docFile = document.getElementById('hrDetDocFile');
    if (docFile) {
      docFile.addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        DS.addStaffDocument(s.id, { name: f.name, docType: document.getElementById('hrDetDocType').value, sizeBytes: f.size });
        UI.toast('Đã đính kèm tài liệu "' + f.name + '".', 'success');
        ctx.refresh();
      });
    }
    container.querySelectorAll('[data-hr-del-doc]').forEach(function (b) {
      b.addEventListener('click', function () {
        DS.removeStaffDocument(s.id, b.getAttribute('data-hr-del-doc'));
        UI.toast('Đã gỡ tài liệu khỏi hồ sơ.', 'success');
        ctx.refresh();
      });
    });
    var unlinkBtn = document.getElementById('hrDetUnlinkBtn');
    if (unlinkBtn) {
      unlinkBtn.addEventListener('click', function () {
        DS.unlinkStaffAccount(s.id);
        UI.toast('Đã hủy liên kết tài khoản hệ thống.', 'success');
        ctx.refresh();
      });
    }
  }

  /* ==========================================================================
     4. PHÒNG BAN & CHỨC VỤ (staff-departments.html)
     ========================================================================== */
  function renderDepartmentsAndPositions(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var depts = db.departments || [];
    var positions = db.positions || [];
    var allStaff = db.staff || [];
    var isDept = deptTabState.tab === 'departments';

    var editRec = isDept
      ? depts.find(function (d) { return d.id === deptTabState.editId; })
      : positions.find(function (p) { return p.id === deptTabState.editId; });

    var membersList = deptTabState.viewMembersOf
      ? allStaff.filter(function (s) { return isDept ? s.category === deptTabState.viewMembersOf : s.role === deptTabState.viewMembersOf; })
      : null;

    var qLower = (deptTabState.q || '').trim().toLowerCase();
    var filteredDepts = depts.filter(function (d) {
      if (!qLower) return true;
      return (d.code + ' ' + d.name + ' ' + (d.headName || '') + ' ' + (d.description || '')).toLowerCase().indexOf(qLower) !== -1;
    });
    var filteredPositions = positions.filter(function (p) {
      if (!qLower) return true;
      return (p.name + ' ' + (p.description || '')).toLowerCase().indexOf(qLower) !== -1;
    });

    var isFormOpen = Boolean(deptTabState.showForm || editRec);

    var mainBodyHtml = isFormOpen
      ? '<div class="adm-form-card">' +
          '<div class="adm-form-card__head">' +
            '<div><h2 class="adm-form-card__title">' + (editRec ? 'Chỉnh sửa ' : 'Thêm mới ') + (isDept ? 'phòng ban' : 'chức vụ') + '</h2>' +
            '<span class="adm-form-card__sub">Thông tin được đồng bộ tự động vào hồ sơ nhân sự và bộ lọc tìm kiếm.</span></div>' +
            '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" id="dpBackToListBtn">← Quay lại danh sách</button>' +
          '</div>' +
          '<div class="adm-form-card__body">' +
            '<form id="dpForm" class="adm-form-layout" novalidate>' +
              '<div id="dpErr" class="adm-alert adm-alert--danger" hidden></div>' +
              '<div class="adm-form-grid">' +
                (isDept ? '<div class="adm-field"><label class="adm-label">Mã phòng ban <span class="adm-req">*</span></label><input class="adm-input" name="code" required value="' + UI.esc(editRec ? editRec.code : '') + '" placeholder="PB-07"></div>' : '') +
                '<div class="adm-field"><label class="adm-label">' + (isDept ? 'Tên phòng ban' : 'Tên chức vụ') + ' <span class="adm-req">*</span></label><input class="adm-input" name="name" required value="' + UI.esc(editRec ? editRec.name : '') + '" placeholder="' + (isDept ? 'Phòng Hỗ trợ Khởi nghiệp' : 'Chuyên viên cao cấp') + '"></div>' +
                (isDept ? '<div class="adm-field"><label class="adm-label">Trưởng phòng / Người phụ trách</label><input class="adm-input" name="headName" value="' + UI.esc(editRec ? (editRec.headName || '') : '') + '" placeholder="Nhập họ tên người phụ trách"></div>' : '') +
                '<div class="adm-field"><label class="adm-label">Trạng thái</label><select class="adm-select" name="status">' +
                  '<option value="active"' + (!editRec || editRec.status === 'active' ? ' selected' : '') + '>Đang hoạt động</option>' +
                  '<option value="inactive"' + (editRec && editRec.status === 'inactive' ? ' selected' : '') + '>Ngừng hoạt động</option>' +
                '</select></div>' +
                '<div class="adm-field adm-field--full"><label class="adm-label">Mô tả chức năng / nhiệm vụ</label><textarea class="adm-textarea" name="description" rows="3" placeholder="Mô tả ngắn gọn nhiệm vụ phụ trách...">' + UI.esc(editRec ? (editRec.description || '') : '') + '</textarea></div>' +
              '</div>' +
              '<div class="adm-form-actions">' +
                '<button type="button" class="adm-btn adm-btn--outline" id="dpCancelEdit">Hủy</button>' +
                '<button type="submit" class="adm-btn adm-btn--primary">' + (editRec ? 'Lưu thay đổi' : (isDept ? 'Lưu phòng ban' : 'Lưu chức vụ')) + '</button>' +
              '</div>' +
            '</form>' +
          '</div>' +
        '</div>'
      : '<div class="adm-card">' +
          '<div class="adm-toolbar">' +
            '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
              '<input type="search" id="dpSearchIn" placeholder="' + (isDept ? 'Tìm mã phòng ban, tên phòng ban, người phụ trách...' : 'Tìm tên chức vụ, mô tả...') + '" value="' + UI.esc(deptTabState.q || '') + '">' +
            '</div>' +
          '</div>' +
          '<div class="adm-table-wrap"><table class="adm-table">' +
            (isDept
              ? '<thead><tr><th>Mã</th><th>Tên phòng ban</th><th>Phụ trách</th><th>Nhân sự</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>' +
                  (filteredDepts.length ? filteredDepts.map(function (d) {
                    var cnt = allStaff.filter(function (s) { return s.category === d.name; }).length;
                    return '<tr>' +
                      '<td><span class="adm-code">' + UI.esc(d.code) + '</span></td>' +
                      '<td><span class="adm-table__primary">' + UI.esc(d.name) + '</span>' + (d.description ? '<span class="adm-table__sub">' + UI.esc(d.description) + '</span>' : '') + '</td>' +
                      '<td>' + UI.esc(d.headName || '—') + '</td>' +
                      '<td><button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-dp-members="' + UI.esc(d.name) + '">' + cnt + ' nhân sự</button></td>' +
                      '<td>' + UI.badge(d.status || 'active') + '</td>' +
                      '<td><div class="adm-row-actions"><button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-dp-edit="' + UI.esc(d.id) + '">Sửa</button></div></td>' +
                    '</tr>';
                  }).join('') : '<tr><td colspan="6"><div class="adm-empty"><div class="adm-empty__title">Không tìm thấy phòng ban phù hợp</div></div></td></tr>') + '</tbody>'
              : '<thead><tr><th>Tên chức vụ</th><th>Mô tả</th><th>Nhân sự</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>' +
                  (filteredPositions.length ? filteredPositions.map(function (p) {
                    var cnt = allStaff.filter(function (s) { return s.role === p.name; }).length;
                    return '<tr>' +
                      '<td><strong>' + UI.esc(p.name) + '</strong></td>' +
                      '<td>' + UI.esc(p.description || '—') + '</td>' +
                      '<td><button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-dp-members="' + UI.esc(p.name) + '">' + cnt + ' nhân sự</button></td>' +
                      '<td>' + UI.badge(p.status || 'active') + '</td>' +
                      '<td><div class="adm-row-actions"><button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-dp-edit="' + UI.esc(p.id) + '">Sửa</button></div></td>' +
                    '</tr>';
                  }).join('') : '<tr><td colspan="5"><div class="adm-empty"><div class="adm-empty__title">Không tìm thấy chức vụ phù hợp</div></div></td></tr>') + '</tbody>') +
          '</table></div>' +
        '</div>';

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Phòng ban &amp; Chức vụ</h1><p class="adm-page-sub">Cấu hình cơ cấu tổ chức thực tế của CASIC — mọi thay đổi tự động đồng bộ vào hồ sơ nhân sự và bộ lọc.</p></div>' +
        '<div class="adm-page-actions">' +
          (isFormOpen
            ? '<button type="button" class="adm-btn adm-btn--outline" id="dpTopBackBtn">← Quay lại danh sách</button>'
            : '<button type="button" class="adm-btn adm-btn--primary" id="dpAddNewBtn">+ Thêm ' + (isDept ? 'phòng ban' : 'chức vụ') + '</button>') +
        '</div>' +
      '</div>' +
      renderHrSubTabs('staff-departments', db) +

      '<div class="hr-tabs-bar">' +
        '<button type="button" class="hr-tab-pill' + (isDept ? ' is-active' : '') + '" data-dp-tab="departments">Phòng ban <span class="hr-tab-pill__cnt">' + depts.length + '</span></button>' +
        '<button type="button" class="hr-tab-pill' + (!isDept ? ' is-active' : '') + '" data-dp-tab="positions">Chức vụ <span class="hr-tab-pill__cnt">' + positions.length + '</span></button>' +
      '</div>' +

      (membersList && !isFormOpen
        ? '<div class="adm-card" style="margin-bottom:16px;padding:14px 16px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
              '<strong>Nhân sự thuộc "' + UI.esc(deptTabState.viewMembersOf) + '" (' + membersList.length + ')</strong>' +
              '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" id="dpCloseMembersBtn">Đóng</button>' +
            '</div>' +
            (membersList.length
              ? '<div style="display:flex;flex-wrap:wrap;gap:8px;">' + membersList.map(function (m) {
                  return '<a class="adm-badge adm-badge--info" style="text-decoration:none;padding:6px 10px;" href="staff-detail.html?id=' + encodeURIComponent(m.id) + '">' + UI.esc(m.staffCode + ' — ' + m.name + ' (' + m.role + ')') + '</a>';
                }).join('') + '</div>'
              : '<span style="font-size:0.83rem;color:var(--adm-muted);">Chưa có nhân sự nào được gán.</span>') +
          '</div>'
        : '') +

      mainBodyHtml;

    container.querySelectorAll('[data-dp-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        deptTabState = { tab: b.getAttribute('data-dp-tab'), editId: '', viewMembersOf: '', showForm: false, q: '' };
        renderDepartmentsAndPositions(container, ctx);
      });
    });

    var addNewBtn = document.getElementById('dpAddNewBtn');
    if (addNewBtn) {
      addNewBtn.addEventListener('click', function () {
        deptTabState.editId = '';
        deptTabState.showForm = true;
        renderDepartmentsAndPositions(container, ctx);
      });
    }

    var closeFormFn = function () {
      deptTabState.editId = '';
      deptTabState.showForm = false;
      renderDepartmentsAndPositions(container, ctx);
    };
    var topBack = document.getElementById('dpTopBackBtn');
    if (topBack) topBack.addEventListener('click', closeFormFn);
    var backToList = document.getElementById('dpBackToListBtn');
    if (backToList) backToList.addEventListener('click', closeFormFn);
    var cancelEd = document.getElementById('dpCancelEdit');
    if (cancelEd) cancelEd.addEventListener('click', closeFormFn);

    var searchIn = document.getElementById('dpSearchIn');
    if (searchIn) {
      searchIn.addEventListener('input', function (e) {
        deptTabState.q = e.target.value;
        renderDepartmentsAndPositions(container, ctx);
        var nextIn = document.getElementById('dpSearchIn');
        if (nextIn) { nextIn.focus(); nextIn.setSelectionRange(nextIn.value.length, nextIn.value.length); }
      });
    }

    container.querySelectorAll('[data-dp-edit]').forEach(function (b) {
      b.addEventListener('click', function () {
        deptTabState.editId = b.getAttribute('data-dp-edit');
        deptTabState.showForm = true;
        renderDepartmentsAndPositions(container, ctx);
      });
    });
    container.querySelectorAll('[data-dp-members]').forEach(function (b) {
      b.addEventListener('click', function () {
        deptTabState.viewMembersOf = b.getAttribute('data-dp-members');
        renderDepartmentsAndPositions(container, ctx);
      });
    });
    var closeMem = document.getElementById('dpCloseMembersBtn');
    if (closeMem) closeMem.addEventListener('click', function () { deptTabState.viewMembersOf = ''; renderDepartmentsAndPositions(container, ctx); });

    var dpForm = document.getElementById('dpForm');
    if (dpForm) {
      dpForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var f = e.currentTarget;
        var err = document.getElementById('dpErr');
        var res = isDept
          ? DS.saveDepartment(deptTabState.editId || null, { code: f.code.value, name: f.name.value, headName: f.headName.value, description: f.description.value, status: f.status.value })
          : DS.savePosition(deptTabState.editId || null, { name: f.name.value, description: f.description.value, status: f.status.value });
        if (!res.ok) { err.textContent = res.message; err.hidden = false; return; }
        UI.toast('Đã lưu thông tin thành công.', 'success');
        deptTabState.editId = '';
        deptTabState.showForm = false;
        renderDepartmentsAndPositions(container, ctx);
      });
    }
  }

  /* ==========================================================================
     5. QUÁ TRÌNH CÔNG TÁC (staff-history.html)
     ========================================================================== */
  function renderWorkHistory(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var allStaff = db.staff || [];
    var allHist = db.staffWorkHistory || [];

    var filtered = allHist.filter(function (h) {
      if (histState.staffId !== 'all' && h.staffId !== histState.staffId) return false;
      if (histState.eventType !== 'all' && h.eventType !== histState.eventType) return false;
      if (histState.q) {
        var hay = (h.staffCode + ' ' + h.staffName + ' ' + h.eventType + ' ' + h.beforeInfo + ' ' + h.afterInfo + ' ' + (h.note || '')).toLowerCase();
        if (hay.indexOf(histState.q.toLowerCase()) === -1) return false;
      }
      return true;
    });

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Quá trình công tác</h1><p class="adm-page-sub">Ghi nhận và lưu giữ vĩnh viễn lịch sử tiếp nhận, bổ nhiệm, điều chuyển và thay đổi trạng thái nhân sự.</p></div>' +
      '</div>' +
      renderHrSubTabs('staff-history', db) +

      '<div class="hr-split-2">' +
        '<div class="adm-card">' +
          '<div class="adm-toolbar" style="flex-wrap:wrap;">' +
            '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
              '<input type="search" id="whSearchIn" placeholder="Tìm nhân sự, nội dung biến động..." value="' + UI.esc(histState.q) + '">' +
            '</div>' +
            '<select class="adm-filter-select" id="whTypeFilter"><option value="all">Tất cả loại sự kiện</option>' +
              EVENT_TYPES.map(function (t) { return '<option value="' + UI.esc(t) + '"' + (histState.eventType === t ? ' selected' : '') + '>' + UI.esc(t) + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
          '<div class="adm-table-wrap"><table class="adm-table">' +
            '<thead><tr><th>Ngày hiệu lực</th><th>Nhân sự</th><th>Loại thay đổi</th><th>Trước → Sau</th><th>Người cập nhật</th></tr></thead>' +
            '<tbody>' +
              (filtered.length ? filtered.map(function (h) {
                return '<tr>' +
                  '<td style="white-space:nowrap;">' + UI.formatDateVN(h.effectiveDate) + '</td>' +
                  '<td><a href="staff-detail.html?id=' + encodeURIComponent(h.staffId) + '&tab=history" style="font-weight:700;color:var(--adm-navy);text-decoration:none;">' + UI.esc(h.staffName) + '</a><span class="adm-table__sub">' + UI.esc(h.staffCode) + '</span></td>' +
                  '<td><span class="adm-badge adm-badge--info">' + UI.esc(h.eventType) + '</span></td>' +
                  '<td>' + UI.esc(h.beforeInfo) + ' → <strong>' + UI.esc(h.afterInfo) + '</strong>' + (h.note ? ('<span class="adm-table__sub">' + UI.esc(h.note) + '</span>') : '') + '</td>' +
                  '<td>' + UI.esc(h.updatedBy || 'CASIC Administrator') + '</td>' +
                '</tr>';
              }).join('') : '<tr><td colspan="5"><div class="adm-empty"><div class="adm-empty__title">Chưa có bản ghi quá trình công tác</div></div></td></tr>') +
            '</tbody></table></div>' +
        '</div>' +

        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Ghi nhận sự kiện công tác</h2></div>' +
          '<div class="adm-form-card__body">' +
            '<form id="whCreateForm" style="display:flex;flex-direction:column;gap:12px;">' +
              '<div class="adm-field"><label class="adm-label">Nhân sự liên quan <span class="adm-req">*</span></label><select class="adm-select" name="staffId" required>' +
                allStaff.map(function (s) { return '<option value="' + UI.esc(s.id) + '">' + UI.esc(s.staffCode + ' — ' + s.name) + '</option>'; }).join('') +
              '</select></div>' +
              '<div class="adm-field"><label class="adm-label">Loại thay đổi <span class="adm-req">*</span></label><select class="adm-select" name="eventType" required>' +
                EVENT_TYPES.map(function (t) { return '<option value="' + UI.esc(t) + '">' + UI.esc(t) + '</option>'; }).join('') +
              '</select></div>' +
              '<div class="adm-field"><label class="adm-label">Thông tin trước thay đổi</label><input class="adm-input" name="beforeInfo" placeholder="Ví dụ: Chuyên viên — Phòng Giải pháp"></div>' +
              '<div class="adm-field"><label class="adm-label">Thông tin sau thay đổi <span class="adm-req">*</span></label><input class="adm-input" name="afterInfo" required placeholder="Ví dụ: Phó Trưởng phòng — Phòng Giải pháp"></div>' +
              '<div class="adm-field"><label class="adm-label">Ngày hiệu lực <span class="adm-req">*</span></label><input class="adm-input" type="date" name="effectiveDate" required value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
              '<div class="adm-field"><label class="adm-label">Ghi chú / Số quyết định</label><textarea class="adm-textarea" name="note" rows="2"></textarea></div>' +
              '<label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;color:var(--adm-navy);"><input type="checkbox" name="applyToProfile" value="1" checked> Tự động cập nhật trạng thái lên hồ sơ nhân sự</label>' +
              '<button type="submit" class="adm-btn adm-btn--primary">Lưu vào lịch sử công tác</button>' +
            '</form>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.getElementById('whSearchIn').addEventListener('input', function (e) { histState.q = e.target.value; renderWorkHistory(container, ctx); });
    document.getElementById('whTypeFilter').addEventListener('change', function (e) { histState.eventType = e.target.value; renderWorkHistory(container, ctx); });
    document.getElementById('whCreateForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.currentTarget;
      var res = DS.addStaffWorkEvent({
        staffId: f.staffId.value,
        eventType: f.eventType.value,
        beforeInfo: f.beforeInfo.value,
        afterInfo: f.afterInfo.value,
        effectiveDate: f.effectiveDate.value,
        note: f.note.value,
        applyToProfile: f.applyToProfile.checked
      });
      if (!res.ok) { UI.toast(res.message, 'danger'); return; }
      UI.toast('Đã ghi nhận lịch sử công tác (dữ liệu được lưu giữ vĩnh viễn).', 'success');
      renderWorkHistory(container, ctx);
    });
  }

  /* ==========================================================================
     6. TÀI KHOẢN & PHÂN QUYỀN (staff-accounts.html)
     ========================================================================== */
  function renderAccountsPermissions(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var allStaff = db.staff || [];
    var webUsers = db.users || [];

    var filtered = allStaff.filter(function (s) {
      if (accState.linkFilter === 'linked' && !s.linkedAccount) return false;
      if (accState.linkFilter === 'unlinked' && s.linkedAccount) return false;
      if (accState.q) {
        var hay = [s.staffCode, s.name, s.category, s.role, s.linkedAccount ? s.linkedAccount.accountEmail : ''].join(' ').toLowerCase();
        if (hay.indexOf(accState.q.toLowerCase()) === -1) return false;
      }
      return true;
    });

    var linkingStaff = accState.linkingStaffId ? allStaff.find(function (s) { return s.id === accState.linkingStaffId; }) : null;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Tài khoản &amp; Phân quyền Nhân sự</h1><p class="adm-page-sub">Liên kết hồ sơ nhân sự với tài khoản hệ thống có sẵn (1-1), không tạo trùng tài khoản và không tự cấp quyền Super Admin.</p></div>' +
      '</div>' +
      renderHrSubTabs('staff-accounts', db) +

      '<div class="hr-info-note">' +
        '<strong>Nguyên tắc tách bạch:</strong> Hồ sơ nhân sự độc lập với Tài khoản CASIC ADMIN và Tài khoản Website người dùng. Khóa tài khoản đăng nhập sẽ không xóa hồ sơ nhân sự; bản Frontend Demo lưu cấu trúc phân quyền cục bộ và cần Backend phân quyền RBAC/JWT khi vận hành chính thức.' +
      '</div>' +

      (linkingStaff
        ? '<div class="adm-form-card" style="margin-bottom:18px;border-left:4px solid var(--adm-gold);">' +
            '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Liên kết tài khoản cho: ' + UI.esc(linkingStaff.staffCode + ' — ' + linkingStaff.name) + '</h2><button type="button" class="adm-btn adm-btn--outline adm-btn--xs" id="accCancelLinkBtn">Đóng</button></div>' +
            '<div class="adm-form-card__body">' +
              '<form id="accLinkForm" class="adm-form-grid">' +
                '<div id="accLinkErr" class="adm-alert adm-alert--danger adm-field--full" hidden></div>' +
                '<div class="adm-field"><label class="adm-label">Chọn tài khoản có sẵn <span class="adm-req">*</span></label><select class="adm-select" name="accountPick" required>' +
                  webUsers.map(function (u) {
                    return '<option value="' + UI.esc(u.id + '|' + u.email + '|' + (u.fullName || u.username)) + '">' + UI.esc((u.fullName || u.username) + ' — ' + u.email + ' (' + u.status + ')') + '</option>';
                  }).join('') +
                '</select></div>' +
                '<div class="adm-field"><label class="adm-label">Vai trò phân quyền nội bộ</label><select class="adm-select" name="accessRole">' +
                  ASSIGNABLE_ROLES.map(function (r) { return '<option value="' + UI.esc(r) + '">' + UI.esc(r) + '</option>'; }).join('') +
                '</select></div>' +
                '<div class="adm-field adm-field--full"><button type="submit" class="adm-btn adm-btn--primary">Xác nhận liên kết tài khoản</button></div>' +
              '</form>' +
            '</div>' +
          '</div>'
        : '') +

      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="accSearchIn" placeholder="Tìm mã nhân sự, họ tên, email tài khoản..." value="' + UI.esc(accState.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="accLinkFilter">' +
            '<option value="all">Tất cả (' + allStaff.length + ')</option>' +
            '<option value="linked"' + (accState.linkFilter === 'linked' ? ' selected' : '') + '>Đã liên kết tài khoản</option>' +
            '<option value="unlinked"' + (accState.linkFilter === 'unlinked' ? ' selected' : '') + '>Chưa liên kết</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Nhân sự</th><th>Phòng ban &amp; Chức vụ</th><th>Trạng thái liên kết</th><th>Tài khoản liên kết</th><th>Vai trò &amp; Quyền</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            filtered.slice(0, 20).map(function (s) {
              var la = s.linkedAccount;
              return '<tr>' +
                '<td><span class="adm-table__primary">' + UI.esc(s.name) + '</span><span class="adm-table__sub">' + UI.esc(s.staffCode) + '</span></td>' +
                '<td>' + UI.esc(s.role) + '<span class="adm-table__sub">' + UI.esc(s.category) + '</span></td>' +
                '<td>' + (la ? UI.badge('confirmed') : '<span class="adm-badge adm-badge--neutral">Chưa liên kết</span>') + '</td>' +
                '<td>' + (la ? ('<strong>' + UI.esc(la.accountEmail) + '</strong>') : '—') + '</td>' +
                '<td>' + (la ? ('<span class="adm-badge adm-badge--gold">' + UI.esc(la.accessRole) + '</span>') : '—') + '</td>' +
                '<td>' +
                  (la
                    ? '<button type="button" class="adm-btn adm-btn--danger-outline adm-btn--xs" data-acc-unlink="' + UI.esc(s.id) + '">Hủy liên kết</button>'
                    : '<button type="button" class="adm-btn adm-btn--primary adm-btn--xs" data-acc-link="' + UI.esc(s.id) + '">Liên kết tài khoản</button>') +
                '</td>' +
              '</tr>';
            }).join('') +
          '</tbody></table></div>' +
      '</div>';

    document.getElementById('accSearchIn').addEventListener('input', function (e) { accState.q = e.target.value; renderAccountsPermissions(container, ctx); });
    document.getElementById('accLinkFilter').addEventListener('change', function (e) { accState.linkFilter = e.target.value; renderAccountsPermissions(container, ctx); });
    container.querySelectorAll('[data-acc-link]').forEach(function (b) {
      b.addEventListener('click', function () {
        accState.linkingStaffId = b.getAttribute('data-acc-link');
        renderAccountsPermissions(container, ctx);
      });
    });
    container.querySelectorAll('[data-acc-unlink]').forEach(function (b) {
      b.addEventListener('click', function () {
        DS.unlinkStaffAccount(b.getAttribute('data-acc-unlink'));
        UI.toast('Đã hủy liên kết tài khoản.', 'success');
        renderAccountsPermissions(container, ctx);
      });
    });
    var cancelBtn = document.getElementById('accCancelLinkBtn');
    if (cancelBtn) cancelBtn.addEventListener('click', function () { accState.linkingStaffId = ''; renderAccountsPermissions(container, ctx); });
    var linkForm = document.getElementById('accLinkForm');
    if (linkForm) {
      linkForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var parts = String(linkForm.accountPick.value || '').split('|');
        var res = DS.linkStaffAccount(linkingStaff.id, {
          accountType: 'website',
          accountId: parts[0],
          accountEmail: parts[1],
          accountName: parts[2],
          accessRole: linkForm.accessRole.value
        });
        if (!res.ok) {
          var err = document.getElementById('accLinkErr');
          err.textContent = res.message;
          err.hidden = false;
          return;
        }
        UI.toast('Đã liên kết tài khoản thành công.', 'success');
        accState.linkingStaffId = '';
        renderAccountsPermissions(container, ctx);
      });
    }
  }

  /* ==========================================================================
     7. XÓA HỒ SƠ NHÂN SỰ (staff-delete.html)
     ========================================================================== */
  function renderDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var s = (db.staff || []).find(function (x) { return x.id === ctx.id; });
    if (!s) { UI.renderNotFound(container, { backHref: 'staff.html', backLabel: 'Quay lại Nhân sự' }); return; }

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa hồ sơ nhân sự',
      backHref: 'staff.html',
      heading: 'Xóa hồ sơ nhân sự "' + s.name + '" (' + (s.staffCode || s.id) + ')?',
      warning: 'Nếu nhân sự nghỉ việc nhưng cần lưu lịch sử công tác, hãy chọn cập nhật trạng thái "Đã nghỉ việc" thay vì xóa hồ sơ.',
      summary: [
        { label: 'Mã nhân sự', value: s.staffCode || s.id },
        { label: 'Họ và tên', value: s.name },
        { label: 'Phòng ban', value: s.category || '—' },
        { label: 'Chức vụ', value: s.role || '—' }
      ],
      onConfirm: function () {
        DS.deleteItem('staff', s.id, { module: 'Quản lý nhân sự', detail: 'Xóa hồ sơ nhân sự ' + s.name });
        UI.go('staff.html', 'Đã xóa hồ sơ nhân sự.', 'success');
      }
    });
  }

  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES.staff = { render: renderList };
  global.CASIC_ADMIN_MODULES['staff-create'] = { render: function (c, ctx) { renderFormPage(c, ctx, false); } };
  global.CASIC_ADMIN_MODULES['staff-edit'] = { render: function (c, ctx) { renderFormPage(c, ctx, true); } };
  global.CASIC_ADMIN_MODULES['staff-detail'] = { render: renderDetail };
  global.CASIC_ADMIN_MODULES['staff-delete'] = { render: renderDelete };
})(window);
