/* ============================================================================
   CASIC ADMIN — MODULE 11: BÁO CÁO, NHẬT KÝ & CÀI ĐẶT
   File: admin/modules/reports-settings.js
   - reports: 5 Reports + Time range filter + Excel CSV & Print PDF export
   - logs: Full system audit trail (search, action filter, pagination, CSV)
   - settings: CASIC info, system/API settings, UI density, change demo admin
     password & explicit Restore Demo Data
   ============================================================================ */

(function (global) {
  'use strict';

  var repState = { from: '', to: '', view: 'rooms' };
  var logState = { q: '', action: 'all', page: 1 };

  function inDateRange(isoStr, from, to) {
    var d = String(isoStr || '').slice(0, 10);
    if (!d) return true;
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  }

  function renderSubTabs(activeRoute) {
    var tabs = [
      { route: 'reports', href: 'reports.html', label: 'Báo cáo thống kê' },
      { route: 'logs', href: 'logs.html', label: 'Nhật ký hoạt động' },
      { route: 'settings', href: 'settings.html', label: 'Cài đặt & Bảo mật' }
    ];
    return '<div class="adm-tabs">' + tabs.map(function (t) {
      return '<a class="adm-tab' + (t.route === activeRoute ? ' is-active' : '') + '" href="' + t.href + '" style="text-decoration:none;">' + t.label + '</a>';
    }).join('') + '</div>';
  }

  function bindSubTabs() {}

  /* --------------------------------------------------------------------------
     1. BÁO CÁO THỐNG KÊ (5 BÁO CÁO + LỌC THỜI GIAN + XUẤT EXCEL & PDF)
     -------------------------------------------------------------------------- */
  function renderReports(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var CH = global.CASIC_ADMIN_CHARTS;
    var db = DS.getDb();

    var bks = db.roomBookings.filter(function (b) { return inDateRange(b.date, repState.from, repState.to); });
    var cons = db.consultings.filter(function (c) { return inDateRange(c.date, repState.from, repState.to); });
    var regs = db.eventRegistrations.filter(function (r) { return inDateRange(r.registeredAt, repState.from, repState.to); });
    var usrs = db.users.filter(function (u) { return inDateRange(u.createdAt, repState.from, repState.to); });

    var facRows = db.facilities.map(function (f) {
      var list = bks.filter(function (b) { return b.facilityId === f.id; });
      return {
        name: f.name,
        rooms: db.rooms.filter(function (r) { return r.facilityId === f.id; }).length,
        total: list.length,
        confirmed: list.filter(function (b) { return b.status === 'confirmed' || b.status === 'completed'; }).length,
        pending: list.filter(function (b) { return b.status === 'pending'; }).length,
        rejected: list.filter(function (b) { return b.status === 'rejected' || b.status === 'canceled'; }).length
      };
    });

    var consultTypeRows = {};
    cons.forEach(function (c) {
      if (!consultTypeRows[c.type]) consultTypeRows[c.type] = { type: c.type, total: 0, confirmed: 0, completed: 0, pending: 0 };
      consultTypeRows[c.type].total += 1;
      if (c.status === 'confirmed') consultTypeRows[c.type].confirmed += 1;
      if (c.status === 'completed') consultTypeRows[c.type].completed += 1;
      if (c.status === 'pending') consultTypeRows[c.type].pending += 1;
    });
    var consultArr = Object.keys(consultTypeRows).map(function (k) { return consultTypeRows[k]; });

    var eventRows = db.events.map(function (ev) {
      var list = regs.filter(function (r) { return r.eventId === ev.id; });
      return {
        code: ev.code,
        title: ev.title,
        capacity: ev.capacity,
        total: list.filter(function (r) { return r.status !== 'canceled'; }).length,
        checkedIn: list.filter(function (r) { return r.attendance === 'checked_in'; }).length,
        canceled: list.filter(function (r) { return r.status === 'canceled'; }).length
      };
    });

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Báo cáo thống kê hoạt động</h1><p class="adm-page-sub">Tổng hợp dữ liệu đặt phòng theo cơ sở, tư vấn, sự kiện, tài khoản và CMS — hỗ trợ lọc thời gian, xuất Excel &amp; PDF.</p></div>' +
        '<div class="adm-page-actions">' +
          '<button type="button" class="adm-btn adm-btn--outline" id="btnRepExcel">Xuất Excel (.csv)</button>' +
          '<button type="button" class="adm-btn adm-btn--primary" id="btnRepPdf">Xuất PDF / In báo cáo</button>' +
        '</div>' +
      '</div>' +
      renderSubTabs('reports') +
      '<div class="adm-card" style="margin-bottom:18px;">' +
        '<div class="adm-toolbar">' +
          '<label style="font-size:0.8rem;font-weight:700;color:var(--adm-navy);">Từ ngày:</label>' +
          '<input type="date" class="adm-filter-input" id="repFrom" value="' + UI.esc(repState.from) + '">' +
          '<label style="font-size:0.8rem;font-weight:700;color:var(--adm-navy);">Đến ngày:</label>' +
          '<input type="date" class="adm-filter-input" id="repTo" value="' + UI.esc(repState.to) + '">' +
          '<button type="button" class="adm-btn adm-btn--blue adm-btn--sm" id="btnRepApply">Lọc báo cáo</button>' +
          '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" id="btnRepClear">Tất cả thời gian</button>' +
        '</div>' +
        '<div class="adm-card__body">' +
          '<div class="adm-grid-2" style="margin-bottom:18px;">' +
            '<div><h3 style="font-size:0.92rem;margin-bottom:10px;">1. Đặt phòng theo cơ sở (' + bks.length + ' lượt)</h3>' +
              CH.renderHorizontalBars(facRows.map(function (r) { return { label: r.name, value: r.total, sub: r.confirmed + ' duyệt' }; })) +
            '</div>' +
            '<div><h3 style="font-size:0.92rem;margin-bottom:10px;">2. Đăng ký sự kiện (' + regs.length + ' lượt)</h3>' +
              CH.renderHorizontalBars(eventRows.map(function (e) { return { label: e.title.slice(0, 38) + '…', value: e.total, sub: e.checkedIn + ' điểm danh' }; })) +
            '</div>' +
          '</div>' +
          '<h3 style="font-size:0.94rem;margin:12px 0 8px;">Bảng 1: Chi tiết đặt phòng theo 05 cơ sở</h3>' +
          '<div class="adm-table-wrap" style="margin-bottom:16px;"><table class="adm-table">' +
            '<thead><tr><th>Cơ sở</th><th>Số phòng</th><th>Tổng đặt</th><th>Đã xác nhận / HT</th><th>Chờ duyệt</th><th>Từ chối / Hủy</th></tr></thead>' +
            '<tbody>' + facRows.map(function (r) {
              return '<tr><td><strong>' + UI.esc(r.name) + '</strong></td><td>' + r.rooms + '</td><td><strong>' + r.total + '</strong></td><td>' + r.confirmed + '</td><td>' + r.pending + '</td><td>' + r.rejected + '</td></tr>';
            }).join('') + '</tbody></table></div>' +

          '<h3 style="font-size:0.94rem;margin:12px 0 8px;">Bảng 2: Hoạt động tư vấn (' + cons.length + ' yêu cầu)</h3>' +
          '<div class="adm-table-wrap" style="margin-bottom:16px;"><table class="adm-table">' +
            '<thead><tr><th>Lĩnh vực tư vấn</th><th>Tổng yêu cầu</th><th>Đã xác nhận</th><th>Hoàn thành</th><th>Chờ xử lý</th></tr></thead>' +
            '<tbody>' + (consultArr.length ? consultArr.map(function (c) {
              return '<tr><td><strong>' + UI.esc(c.type) + '</strong></td><td>' + c.total + '</td><td>' + c.confirmed + '</td><td>' + c.completed + '</td><td>' + c.pending + '</td></tr>';
            }).join('') : '<tr><td colspan="5">Không có dữ liệu trong khoảng thời gian đã chọn.</td></tr>') + '</tbody></table></div>' +

          '<h3 style="font-size:0.94rem;margin:12px 0 8px;">Bảng 3: Tổng hợp Tài khoản &amp; Nội dung Website (CMS)</h3>' +
          '<dl class="adm-dl">' +
            '<div class="adm-dl__item"><dt>Tài khoản người dùng</dt><dd>' + usrs.length + ' tài khoản (' + usrs.filter(function (u) { return u.status === 'ACTIVE'; }).length + ' hoạt động / ' + usrs.filter(function (u) { return u.status === 'LOCKED'; }).length + ' khóa)</dd></div>' +
            '<div class="adm-dl__item"><dt>Nội dung Website (CMS)</dt><dd>' + db.articles.length + ' tin tức • ' + db.partners.length + ' đối tác • ' + (db.cms.media || []).length + ' ảnh</dd></div>' +
          '</dl>' +
        '</div>' +
      '</div>';

    bindSubTabs(container, ctx);
    document.getElementById('btnRepApply').addEventListener('click', function () {
      repState.from = document.getElementById('repFrom').value;
      repState.to = document.getElementById('repTo').value;
      renderReports(container, ctx);
    });
    document.getElementById('btnRepClear').addEventListener('click', function () {
      repState.from = '';
      repState.to = '';
      renderReports(container, ctx);
    });
    document.getElementById('btnRepExcel').addEventListener('click', function () {
      UI.exportToExcelCsv('CASIC-Bao-Cao-Tong-Hop.csv',
        ['Cơ sở', 'Số phòng', 'Tổng đặt phòng', 'Đã xác nhận/HT', 'Chờ xác nhận', 'Từ chối/Hủy'],
        facRows.map(function (r) { return [r.name, r.rooms, r.total, r.confirmed, r.pending, r.rejected]; })
      );
    });
    document.getElementById('btnRepPdf').addEventListener('click', function () {
      UI.printReportPdf();
    });
  }

  /* --------------------------------------------------------------------------
     2. NHẬT KÝ HỆ THỐNG (AUDIT LOGS)
     -------------------------------------------------------------------------- */
  function renderLogs(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var filtered = db.logs.filter(function (l) {
      if (logState.action !== 'all' && l.action !== logState.action) return false;
      if (logState.q && (l.action + ' ' + l.module + ' ' + l.target + ' ' + l.detail + ' ' + l.actor).toLowerCase().indexOf(logState.q.toLowerCase()) === -1) return false;
      return true;
    });
    var pg = UI.paginate(filtered, logState.page, 10);
    logState.page = pg.page;

    var actions = ['Đăng nhập', 'Đăng xuất', 'Tạo dữ liệu', 'Sửa dữ liệu', 'Xóa dữ liệu', 'Xác nhận lịch', 'Từ chối lịch', 'Thay đổi nội dung', 'Khôi phục dữ liệu'];

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Nhật ký hoạt động hệ thống</h1><p class="adm-page-sub">Ghi nhận tự động mọi thao tác đăng nhập, đăng xuất, CRUD, phê duyệt và cập nhật nội dung quản trị.</p></div>' +
        '<div class="adm-page-actions"><button type="button" class="adm-btn adm-btn--outline" id="btnExportLogs">Xuất nhật ký Excel</button></div>' +
      '</div>' +
      renderSubTabs('logs') +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><input type="search" id="logSearchIn" placeholder="Tìm hành động, module, đối tượng..." value="' + UI.esc(logState.q) + '"></div>' +
          '<select class="adm-filter-select" id="logActionFilter"><option value="all">Tất cả hành động</option>' +
            actions.map(function (a) { return '<option value="' + UI.esc(a) + '"' + (logState.action === a ? ' selected' : '') + '>' + UI.esc(a) + '</option>'; }).join('') +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Thời gian</th><th>Hành động</th><th>Phân hệ</th><th>Đối tượng</th><th>Chi tiết</th><th>Người thực hiện</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (l) {
              var tone = l.action.indexOf('Xóa') !== -1 || l.action.indexOf('Từ chối') !== -1 ? 'rejected'
                : (l.action.indexOf('Xác nhận') !== -1 || l.action.indexOf('Tạo') !== -1 ? 'confirmed' : 'info');
              return '<tr>' +
                '<td style="white-space:nowrap;">' + UI.formatDateTimeVN(l.createdAt) + '</td>' +
                '<td>' + UI.badge(tone, l.action) + '</td>' +
                '<td><strong>' + UI.esc(l.module) + '</strong></td>' +
                '<td><span class="adm-table__code">' + UI.esc(l.target) + '</span></td>' +
                '<td>' + UI.esc(l.detail) + '</td>' +
                '<td>' + UI.esc(l.actor) + '</td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="6"><div class="adm-empty">Chưa có nhật ký phù hợp</div></td></tr>') +
          '</tbody></table></div>' +
        UI.renderPaginationHtml(pg) +
      '</div>';

    bindSubTabs(container, ctx);
    UI.bindPagination(container, function (p) { logState.page = p; renderLogs(container, ctx); });
    document.getElementById('logSearchIn').addEventListener('input', function (e) { logState.q = e.target.value; logState.page = 1; renderLogs(container, ctx); });
    document.getElementById('logActionFilter').addEventListener('change', function (e) { logState.action = e.target.value; logState.page = 1; renderLogs(container, ctx); });
    document.getElementById('btnExportLogs').addEventListener('click', function () {
      UI.exportToExcelCsv('CASIC-Nhat-Ky-He-Thong.csv', ['Thời gian', 'Hành động', 'Phân hệ', 'Đối tượng', 'Chi tiết', 'Người thực hiện'], filtered.map(function (l) {
        return [UI.formatDateTimeVN(l.createdAt), l.action, l.module, l.target, l.detail, l.actor];
      }));
    });
  }

  /* --------------------------------------------------------------------------
     3. CÀI ĐẶT HỆ THỐNG, ĐỔI MẬT KHẨU DEMO & KHÔI PHỤC DỮ LIỆU DEMO
     -------------------------------------------------------------------------- */
  function renderSettings(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var AUTH = global.CASIC_ADMIN_AUTH;
    var db = DS.getDb();
    var s = db.settings || {};

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Cài đặt hệ thống &amp; Bảo mật demo</h1><p class="adm-page-sub">Cấu hình thông tin CASIC, mật độ giao diện, đổi mật khẩu quản trị demo và khôi phục bộ dữ liệu khởi tạo.</p></div>' +
      '</div>' +
      renderSubTabs('settings') +
      '<div class="adm-grid-2">' +
        '<div class="adm-card">' +
          '<div class="adm-card__head"><div><h2 class="adm-card__title">Thông tin CASIC &amp; Hệ thống</h2><span class="adm-card__sub">Cấu hình chung và kết nối API Backend tương lai</span></div></div>' +
          '<div class="adm-card__body">' +
            '<form id="setSysForm" class="adm-form-grid">' +
              '<div class="adm-field adm-field--full"><label class="adm-label">Tên đơn vị</label><input class="adm-input" name="casicName" value="' + UI.esc(s.casicName || '') + '"></div>' +
              '<div class="adm-field"><label class="adm-label">Hotline</label><input class="adm-input" name="hotline" value="' + UI.esc(s.hotline || '') + '"></div>' +
              '<div class="adm-field"><label class="adm-label">Email chính thức</label><input class="adm-input" name="email" value="' + UI.esc(s.email || '') + '"></div>' +
              '<div class="adm-field adm-field--full"><label class="adm-label">Trụ sở tiếp đón chính</label><input class="adm-input" name="headquarters" value="' + UI.esc(s.headquarters || '') + '"></div>' +
              '<div class="adm-field"><label class="adm-label">Số bản ghi / trang</label><select class="adm-select" name="defaultPageSize">' +
                [6, 8, 10, 15].map(function (n) { return '<option value="' + n + '"' + (Number(s.defaultPageSize || 8) === n ? ' selected' : '') + '>' + n + ' bản ghi</option>'; }).join('') +
              '</select></div>' +
              '<div class="adm-field"><label class="adm-label">Mật độ giao diện</label><select class="adm-select" name="density">' +
                '<option value="comfortable"' + ((s.density || 'comfortable') === 'comfortable' ? ' selected' : '') + '>Tiêu chuẩn (Thoải mái)</option>' +
                '<option value="compact"' + (s.density === 'compact' ? ' selected' : '') + '>Gọn nhẹ (Compact)</option>' +
              '</select></div>' +
              '<div class="adm-field adm-field--full"><label class="adm-label">Backend REST API Base URL (dự phòng giai đoạn Fullstack)</label><input class="adm-input" name="apiBaseUrl" value="' + UI.esc(s.apiBaseUrl || '') + '" placeholder="Để trống = Chế độ Frontend localStorage demo"></div>' +
            '</form>' +
            '<div style="margin-top:16px;display:flex;justify-content:flex-end;">' +
              '<button type="button" class="adm-btn adm-btn--primary" id="saveSysSettingsBtn">Lưu cài đặt hệ thống</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div style="display:flex;flex-direction:column;gap:18px;">' +
          '<div class="adm-card">' +
            '<div class="adm-card__head"><div><h2 class="adm-card__title">Đổi mật khẩu quản trị (Demo)</h2><span class="adm-card__sub">Áp dụng cho tài khoản demo admin@gmail.com trên trình duyệt này</span></div></div>' +
            '<div class="adm-card__body">' +
              '<form id="setPwForm" class="adm-form-grid">' +
                '<div class="adm-field adm-field--full"><label class="adm-label">Mật khẩu hiện tại</label><input type="password" class="adm-input" name="currentPw" required></div>' +
                '<div class="adm-field"><label class="adm-label">Mật khẩu mới</label><input type="password" class="adm-input" name="newPw" required></div>' +
                '<div class="adm-field"><label class="adm-label">Xác nhận mật khẩu mới</label><input type="password" class="adm-input" name="confirmPw" required></div>' +
              '</form>' +
              '<div style="margin-top:14px;display:flex;justify-content:flex-end;">' +
                '<button type="button" class="adm-btn adm-btn--blue" id="saveAdminPwBtn">Cập nhật mật khẩu</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="adm-card">' +
            '<div class="adm-card__head"><div><h2 class="adm-card__title">Đồng bộ dữ liệu lên Website / GitHub / Vercel</h2><span class="adm-card__sub">Lưu toàn bộ Đối tác, Tin tức, Sự kiện, Thông báo... vào tệp <code>data/casic-live-data.json</code></span></div></div>' +
            '<div class="adm-card__body">' +
              '<div class="adm-alert adm-alert--info" style="margin-bottom:12px;"><strong>Cách cập nhật lên Vercel:</strong> Nhấn <strong>Lưu vào dự án (data/casic-live-data.json)</strong> rồi <code>git add data/casic-live-data.json</code> → <code>git commit</code> → <code>git push</code>. Mọi máy tính truy cập <strong>casic-official.vercel.app</strong> sẽ tự động tải dữ liệu mới nhất!</div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
                '<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" id="btnSyncLiveJsonNow">Lưu vào dự án (data/casic-live-data.json)</button>' +
                '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" id="btnExportLiveJson">Tải file JSON</button>' +
                '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" id="btnImportLiveJson">Nhập file JSON</button>' +
                '<input type="file" id="importLiveJsonInput" accept="application/json,.json" hidden>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="adm-card">' +
            '<div class="adm-card__head"><div><h2 class="adm-card__title">Quản lý dữ liệu Demo (localStorage)</h2><span class="adm-card__sub">Không tự động reset khi tải lại trang — chỉ khôi phục khi Admin xác nhận</span></div></div>' +
            '<div class="adm-card__body">' +
              '<div class="adm-alert adm-alert--warning"><strong>Giới hạn đồng bộ:</strong> Dữ liệu lưu trong <code>localStorage</code> chỉ chia sẻ giữa Admin và Website người dùng trên <strong>cùng trình duyệt và cùng địa chỉ origin</strong>. Khi chạy khác máy tính hoặc khác domain, dữ liệu sẽ không tự đồng bộ cho đến khi kết nối Backend API &amp; PostgreSQL.</div>' +
              '<button type="button" class="adm-btn adm-btn--danger" id="btnRestoreDemoSettings">Khôi phục dữ liệu demo ban đầu</button>' +
              '<div class="adm-inline-confirm" id="restoreInlineConfirm" hidden style="margin-top:14px;">' +
                '<strong style="color:var(--adm-red-ink);font-size:0.88rem;">Xác nhận khôi phục toàn bộ dữ liệu demo quản trị?</strong>' +
                '<span style="font-size:0.82rem;color:#7F1D1D;">Đặt lại các phân hệ quản trị về bộ dữ liệu demo khởi tạo (vẫn bảo toàn dữ liệu đặt lịch của người dùng trên website công khai).</span>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                  '<button type="button" class="adm-btn adm-btn--danger adm-btn--sm" id="btnConfirmRestoreNow">Xác nhận khôi phục</button>' +
                  '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" id="btnCancelRestoreNow">Hủy bỏ</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    bindSubTabs(container, ctx);

    function saveSystemSettings() {
      var f = document.getElementById('setSysForm');
      DS.updateSettings({
        casicName: f.casicName.value.trim(),
        hotline: f.hotline.value.trim(),
        email: f.email.value.trim(),
        headquarters: f.headquarters.value.trim(),
        defaultPageSize: parseInt(f.defaultPageSize.value, 10) || 8,
        density: f.density.value,
        apiBaseUrl: f.apiBaseUrl.value.trim()
      });
      document.body.classList.toggle('adm-density-compact', f.density.value === 'compact');
      UI.toast('Đã lưu cài đặt hệ thống.', 'success');
      ctx.refresh();
    }

    function saveAdminPassword() {
      var f = document.getElementById('setPwForm');
      var res = AUTH.changeDemoPassword(f.currentPw.value, f.newPw.value, f.confirmPw.value);
      if (!res.ok) { UI.toast(res.message, 'danger'); return; }
      f.reset();
      UI.toast(res.message, 'success');
    }

    document.getElementById('setSysForm').addEventListener('submit', function (e) {
      e.preventDefault();
      saveSystemSettings();
    });
    document.getElementById('saveSysSettingsBtn').addEventListener('click', saveSystemSettings);

    document.getElementById('setPwForm').addEventListener('submit', function (e) {
      e.preventDefault();
      saveAdminPassword();
    });
    document.getElementById('saveAdminPwBtn').addEventListener('click', saveAdminPassword);

    var syncNowBtn = document.getElementById('btnSyncLiveJsonNow');
    var exportJsonBtn = document.getElementById('btnExportLiveJson');
    var importJsonBtn = document.getElementById('btnImportLiveJson');
    var importJsonInput = document.getElementById('importLiveJsonInput');

    if (syncNowBtn) {
      syncNowBtn.addEventListener('click', function () {
        var ST = global.CASIC_STORAGE_SERVICE;
        if (!ST || typeof ST.syncToProjectFile !== 'function') return;
        syncNowBtn.disabled = true;
        ST.syncToProjectFile().then(function (res) {
          syncNowBtn.disabled = false;
          if (res && res.ok) {
            UI.toast('Đã ghi thành công vào data/casic-live-data.json! Bạn có thể git push để cập nhật lên Vercel.', 'success');
          } else {
            ST.exportSnapshotJson();
            UI.toast((res && res.error) || 'Không kết nối server cục bộ — đã tải tệp casic-live-data.json để bạn chép vào thư mục data/.', 'warning');
          }
        });
      });
    }
    if (exportJsonBtn) {
      exportJsonBtn.addEventListener('click', function () {
        var ST = global.CASIC_STORAGE_SERVICE;
        if (ST && ST.exportSnapshotJson()) {
          UI.toast('Đã tải xuống tệp casic-live-data.json.', 'success');
        }
      });
    }
    if (importJsonBtn && importJsonInput) {
      importJsonBtn.addEventListener('click', function () { importJsonInput.click(); });
      importJsonInput.addEventListener('change', function () {
        var file = importJsonInput.files && importJsonInput.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          var ST = global.CASIC_STORAGE_SERVICE;
          var res = ST && ST.importSnapshotJson(String(reader.result || ''));
          if (res && res.ok) {
            UI.toast('Đã nhập và đồng bộ dữ liệu từ tệp JSON thành công!', 'success');
            ctx.refresh();
          } else {
            UI.toast((res && res.error) || 'Tệp JSON không hợp lệ.', 'danger');
          }
        };
        reader.readAsText(file, 'utf-8');
        importJsonInput.value = '';
      });
    }

    var showRestoreBtn = document.getElementById('btnRestoreDemoSettings');
    var restoreBox = document.getElementById('restoreInlineConfirm');
    var confirmRestoreBtn = document.getElementById('btnConfirmRestoreNow');
    var cancelRestoreBtn = document.getElementById('btnCancelRestoreNow');

    if (showRestoreBtn && restoreBox) {
      showRestoreBtn.addEventListener('click', function () { restoreBox.hidden = false; });
    }
    if (cancelRestoreBtn && restoreBox) {
      cancelRestoreBtn.addEventListener('click', function () { restoreBox.hidden = true; });
    }
    if (confirmRestoreBtn) {
      confirmRestoreBtn.addEventListener('click', function () {
        DS.restoreDemoData();
        UI.toast('Đã khôi phục thành công dữ liệu demo ban đầu.', 'success');
        ctx.refresh();
      });
    }
  }

  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES.reports = { render: renderReports };
  global.CASIC_ADMIN_MODULES.logs = { render: renderLogs };
  global.CASIC_ADMIN_MODULES.settings = { render: renderSettings };
})(window);
