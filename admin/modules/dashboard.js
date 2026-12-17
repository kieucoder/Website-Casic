/* ============================================================================
   CASIC ADMIN — MODULE 1: DASHBOARD (admin/modules/dashboard.js)
   All KPIs, 4 SVG charts, and 3 operational tables are computed dynamically
   from CASIC_ADMIN_DATA (zero hardcoded HTML numbers).
   ============================================================================ */

(function (global) {
  'use strict';

  function getLast6Months() {
    var now = new Date();
    var list = [];
    for (var i = 5; i >= 0; i -= 1) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      var key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      list.push({ key: key, label: 'Th' + (d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(-2) });
    }
    return list;
  }

  function countByMonth(items, dateField, months) {
    var map = {};
    months.forEach(function (m) { map[m.key] = 0; });
    (items || []).forEach(function (item) {
      var raw = String(item[dateField] || item.createdAt || '').slice(0, 7);
      if (map[raw] !== undefined) map[raw] += 1;
    });
    return months.map(function (m) { return map[m.key]; });
  }

  function render(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var CH = global.CASIC_ADMIN_CHARTS;
    var db = DS.getDb();
    var m = DS.getDashboardMetrics();
    var months = getLast6Months();

    // 1. Monthly Activity Chart Data (derived live from roomBookings, consultings, eventRegistrations)
    var monthlySeries = [
      { label: 'Đặt phòng', color: '#0B2A4A', values: countByMonth(db.roomBookings, 'date', months) },
      { label: 'Tư vấn', color: '#1565C0', values: countByMonth(db.consultings, 'date', months) },
      { label: 'Đăng ký sự kiện', color: '#14B8A6', values: countByMonth(db.eventRegistrations, 'registeredAt', months) }
    ];

    // 2. Room Bookings by Facility
    var facColors = ['#0B2A4A', '#1565C0', '#14B8A6', '#F4C95D', '#16A34A'];
    var facItems = db.facilities.map(function (f, idx) {
      var cnt = db.roomBookings.filter(function (b) { return b.facilityId === f.id; }).length;
      var rmCnt = db.rooms.filter(function (r) { return r.facilityId === f.id; }).length;
      return { label: f.name, sub: rmCnt + ' phòng', value: cnt, color: facColors[idx % facColors.length] };
    });

    // 3. Consulting Breakdown Donut
    var consultMap = {};
    db.consultings.forEach(function (c) {
      var k = c.type || 'Khác';
      consultMap[k] = (consultMap[k] || 0) + 1;
    });
    var consultPalette = ['#0B2A4A', '#1565C0', '#14B8A6', '#F4C95D', '#16A34A', '#EF4444'];
    var consultSegs = Object.keys(consultMap).map(function (k, idx) {
      return { label: k, value: consultMap[k], color: consultPalette[idx % consultPalette.length] };
    });

    // 4. Event Registrations by Event
    var eventBars = db.events.map(function (ev, idx) {
      var regCnt = db.eventRegistrations.filter(function (r) { return r.eventId === ev.id && r.status !== 'canceled'; }).length;
      return {
        label: ev.title.length > 44 ? ev.title.slice(0, 44) + '…' : ev.title,
        sub: 'Sức chứa ' + ev.capacity,
        value: regCnt,
        color: facColors[idx % facColors.length]
      };
    });

    // Table 1: Latest mixed requests
    var latestCombined = []
      .concat(db.roomBookings.map(function (b) {
        return { code: b.code, type: 'Đặt phòng', actor: b.customerName, detail: DS.getRoomName(db, b.roomId) + ' • ' + UI.formatDateVN(b.date), status: b.status, at: b.createdAt, href: 'booking-detail.html?id=' + encodeURIComponent(b.id) };
      }))
      .concat(db.rescheduleRequests.map(function (r) {
        return { code: r.code, type: 'Đổi lịch', actor: r.requesterName, detail: r.bookingCode + ' → ' + UI.formatDateVN(r.proposedDate) + ' ' + r.proposedStartTime, status: r.status, at: r.requestedAt, href: 'reschedule-detail.html?id=' + encodeURIComponent(r.id) };
      }))
      .concat(db.consultings.map(function (c) {
        return { code: c.code, type: 'Tư vấn', actor: c.customerName, detail: c.type + ' • ' + UI.formatDateVN(c.date), status: c.status, at: c.createdAt, href: 'consulting-detail.html?id=' + encodeURIComponent(c.id) };
      }))
      .sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); })
      .slice(0, 6);

    // Table 2: Upcoming room bookings
    var todayIso = new Date().toISOString().slice(0, 10);
    var upcomingRooms = db.roomBookings
      .filter(function (b) { return (b.status === 'confirmed' || b.status === 'pending') && b.date >= todayIso; })
      .sort(function (a, b) { return (a.date + a.startTime).localeCompare(b.date + b.startTime); })
      .slice(0, 6);

    // Table 3: Actionable / unread notifications
    var pendingNotifs = db.notifications
      .slice()
      .sort(function (a, b) { return Number(a.isRead) - Number(b.isRead) || String(b.sentAt).localeCompare(String(a.sentAt)); })
      .slice(0, 6);

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div>' +
          '<h1 class="adm-page-title">Tổng quan hệ thống CASIC</h1>' +
          '<p class="adm-page-sub">Số liệu được tổng hợp trực tiếp từ kho dữ liệu dùng chung (đồng bộ với website người dùng trên cùng trình duyệt).</p>' +
        '</div>' +
        '<div class="adm-page-actions">' +
          '<button type="button" class="adm-btn adm-btn--outline" id="dashSyncBtn">Đồng bộ dữ liệu mới nhất</button>' +
          '<a class="adm-btn adm-btn--gold" href="booking-create.html">+ Tạo lịch đặt phòng</a>' +
        '</div>' +
      '</div>' +

      // 6 DYNAMIC KPI CARDS
      '<section class="adm-kpi-grid" aria-label="Thống kê nhanh">' +
        '<article class="adm-kpi" data-dash-nav="users">' +
          '<div class="adm-kpi__top"><span class="adm-kpi__label">Tổng số tài khoản</span><span class="adm-kpi__ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></span></div>' +
          '<div class="adm-kpi__val">' + m.totalUsers + '</div>' +
          '<div class="adm-kpi__foot">' + m.activeUsers + ' tài khoản đang hoạt động</div>' +
        '</article>' +
        '<article class="adm-kpi adm-kpi--blue" data-dash-nav="bookings-rooms">' +
          '<div class="adm-kpi__top"><span class="adm-kpi__label">Yêu cầu đặt phòng</span><span class="adm-kpi__ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/></svg></span></div>' +
          '<div class="adm-kpi__val">' + m.totalRoomBookings + '</div>' +
          '<div class="adm-kpi__foot">Tại ' + db.facilities.length + ' cơ sở • ' + db.rooms.length + ' phòng</div>' +
        '</article>' +
        '<article class="adm-kpi adm-kpi--teal" data-dash-nav="consulting">' +
          '<div class="adm-kpi__top"><span class="adm-kpi__label">Yêu cầu tư vấn</span><span class="adm-kpi__ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></span></div>' +
          '<div class="adm-kpi__val">' + m.totalConsultings + '</div>' +
          '<div class="adm-kpi__foot">' + m.pendingConsult + ' yêu cầu chờ phân công</div>' +
        '</article>' +
        '<article class="adm-kpi adm-kpi--gold" data-dash-nav="events">' +
          '<div class="adm-kpi__top"><span class="adm-kpi__label">Lượt đăng ký sự kiện</span><span class="adm-kpi__ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></span></div>' +
          '<div class="adm-kpi__val">' + m.totalEventRegistrations + '</div>' +
          '<div class="adm-kpi__foot">Trên ' + m.totalEvents + ' sự kiện CASIC</div>' +
        '</article>' +
        '<article class="adm-kpi adm-kpi--amber" data-dash-nav="bookings-reschedule">' +
          '<div class="adm-kpi__top"><span class="adm-kpi__label">Yêu cầu chờ xử lý</span><span class="adm-kpi__ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></span></div>' +
          '<div class="adm-kpi__val">' + m.pendingTotal + '</div>' +
          '<div class="adm-kpi__foot">' + m.pendingRooms + ' phòng • ' + m.pendingResched + ' đổi lịch</div>' +
        '</article>' +
        '<article class="adm-kpi adm-kpi--green" data-dash-nav="reports">' +
          '<div class="adm-kpi__top"><span class="adm-kpi__label">Yêu cầu đã xác nhận</span><span class="adm-kpi__ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg></span></div>' +
          '<div class="adm-kpi__val">' + m.confirmedTotal + '</div>' +
          '<div class="adm-kpi__foot">Phòng, tư vấn &amp; sự kiện</div>' +
        '</article>' +
      '</section>' +

      // 4 CHARTS (2x2 GRID)
      '<section class="adm-grid-2" style="margin-bottom:18px;">' +
        '<div class="adm-card">' +
          '<div class="adm-card__head"><div><h2 class="adm-card__title">Hoạt động theo tháng</h2><span class="adm-card__sub">Phân bổ đặt phòng, tư vấn và đăng ký sự kiện 6 tháng gần nhất</span></div></div>' +
          '<div class="adm-card__body">' + CH.renderGroupedBarChart(months.map(function (x) { return x.label; }), monthlySeries) + '</div>' +
        '</div>' +
        '<div class="adm-card">' +
          '<div class="adm-card__head"><div><h2 class="adm-card__title">Đặt phòng theo cơ sở</h2><span class="adm-card__sub">Thống kê lượt đặt phòng tại 05 trụ sở CASIC</span></div></div>' +
          '<div class="adm-card__body">' + CH.renderHorizontalBars(facItems) + '</div>' +
        '</div>' +
        '<div class="adm-card">' +
          '<div class="adm-card__head"><div><h2 class="adm-card__title">Thống kê tư vấn theo lĩnh vực</h2><span class="adm-card__sub">Cơ cấu các nhóm yêu cầu tư vấn chuyên môn</span></div></div>' +
          '<div class="adm-card__body">' + CH.renderDonutChart(consultSegs, 'Lượt tư vấn') + '</div>' +
        '</div>' +
        '<div class="adm-card">' +
          '<div class="adm-card__head"><div><h2 class="adm-card__title">Đăng ký sự kiện</h2><span class="adm-card__sub">Số lượng đại biểu đăng ký hiệu lực theo từng sự kiện</span></div></div>' +
          '<div class="adm-card__body">' + CH.renderHorizontalBars(eventBars) + '</div>' +
        '</div>' +
      '</section>' +

      // TABLE 1: LATEST REQUESTS
      '<section class="adm-card" style="margin-bottom:18px;">' +
        '<div class="adm-card__head">' +
          '<div><h2 class="adm-card__title">Yêu cầu mới nhất</h2><span class="adm-card__sub">Tổng hợp các yêu cầu đặt phòng, đổi lịch và tư vấn gửi gần đây</span></div>' +
          '<a class="adm-btn adm-btn--outline adm-btn--sm" href="bookings.html">Quản lý tất cả</a>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Mã</th><th>Loại</th><th>Người gửi</th><th>Chi tiết</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            latestCombined.map(function (row) {
              return '<tr>' +
                '<td><span class="adm-table__code">' + UI.esc(row.code) + '</span></td>' +
                '<td><strong>' + UI.esc(row.type) + '</strong></td>' +
                '<td>' + UI.esc(row.actor) + '</td>' +
                '<td>' + UI.esc(row.detail) + '</td>' +
                '<td>' + UI.badge(row.status) + '</td>' +
                '<td><a class="adm-btn adm-btn--outline adm-btn--xs" href="' + UI.esc(row.href) + '">Xem &amp; Xử lý</a></td>' +
              '</tr>';
            }).join('') +
          '</tbody></table></div>' +
      '</section>' +

      // TABLES 2 & 3: UPCOMING ROOM BOOKINGS + ACTIONABLE NOTIFICATIONS
      '<section class="adm-grid-2">' +
        '<div class="adm-card">' +
          '<div class="adm-card__head">' +
            '<div><h2 class="adm-card__title">Lịch đặt phòng sắp diễn ra</h2><span class="adm-card__sub">Các khung giờ sắp tới tại 05 cơ sở</span></div>' +
            '<a class="adm-btn adm-btn--outline adm-btn--sm" href="room-calendar.html">Xem lịch phòng</a>' +
          '</div>' +
          '<div class="adm-table-wrap"><table class="adm-table" style="min-width:480px;">' +
            '<thead><tr><th>Ngày &amp; Giờ</th><th>Phòng / Cơ sở</th><th>Người đăng ký</th><th>Trạng thái</th></tr></thead>' +
            '<tbody>' +
              (upcomingRooms.length ? upcomingRooms.map(function (b) {
                return '<tr>' +
                  '<td><a href="booking-detail.html?id=' + encodeURIComponent(b.id) + '" class="adm-table__primary" style="text-decoration:none;">' + UI.formatDateVN(b.date) + '</a><span class="adm-table__sub">' + UI.esc(b.startTime + ' – ' + b.endTime) + '</span></td>' +
                  '<td><span class="adm-table__primary">' + UI.esc(DS.getRoomName(db, b.roomId)) + '</span><span class="adm-table__sub">' + UI.esc(DS.getFacilityName(db, b.facilityId)) + '</span></td>' +
                  '<td>' + UI.esc(b.customerName) + '</td>' +
                  '<td>' + UI.badge(b.status) + '</td>' +
                '</tr>';
              }).join('') : '<tr><td colspan="4"><div class="adm-empty">Chưa có lịch đặt phòng sắp tới.</div></td></tr>') +
            '</tbody></table></div>' +
        '</div>' +

        '<div class="adm-card">' +
          '<div class="adm-card__head">' +
            '<div><h2 class="adm-card__title">Thông báo cần xử lý</h2><span class="adm-card__sub">Thông báo hệ thống và cảnh báo yêu cầu mới</span></div>' +
            '<a class="adm-btn adm-btn--outline adm-btn--sm" href="notifications.html">Tất cả thông báo</a>' +
          '</div>' +
          '<div class="adm-table-wrap"><table class="adm-table" style="min-width:460px;">' +
            '<thead><tr><th>Loại</th><th>Nội dung</th><th>Trạng thái</th></tr></thead>' +
            '<tbody>' +
              pendingNotifs.map(function (n) {
                return '<tr>' +
                  '<td><span class="adm-badge adm-badge--info">' + UI.esc(n.type) + '</span></td>' +
                  '<td><a href="notification-detail.html?id=' + encodeURIComponent(n.id) + '" class="adm-table__primary" style="text-decoration:none;">' + UI.esc(n.title) + '</a><span class="adm-table__sub">' + UI.esc(n.content) + '</span></td>' +
                  '<td>' + UI.badge(n.isRead ? 'read' : 'unread') + '</td>' +
                '</tr>';
              }).join('') +
            '</tbody></table></div>' +
        '</div>' +
      '</section>';

    container.querySelectorAll('[data-dash-nav]').forEach(function (el) {
      el.addEventListener('click', function () {
        ctx.navigate(el.getAttribute('data-dash-nav'));
      });
    });

    var syncBtn = document.getElementById('dashSyncBtn');
    if (syncBtn) {
      syncBtn.addEventListener('click', function () {
        DS.syncFromPublicStores();
        UI.toast('Đã đồng bộ dữ liệu mới nhất từ website người dùng.', 'success');
        ctx.refresh();
      });
    }
  }

  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES.dashboard = { render: render };
})(window);
