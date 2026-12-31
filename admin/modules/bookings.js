/* ============================================================================
   CASIC ADMIN — MODULE 2: QUẢN LÝ ĐẶT LỊCH & ĐẶT PHÒNG (PURE MPA — ZERO MODALS)
   File: admin/modules/bookings.js
   14 Standalone Pages:
   A. Đặt phòng: bookings, booking-create, booking-edit, booking-detail, booking-delete
   B. Đổi lịch:  reschedules, reschedule-create, reschedule-detail, reschedule-delete
   C. Hủy lịch:  cancellations, cancellation-create, cancellation-detail, cancellation-delete
   D. Lịch phòng: room-calendar
   All conflict checks strictly delegated to CASIC_ADMIN_DATA.checkRoomConflict().
   ============================================================================ */

(function (global) {
  'use strict';

  var roomState = { q: '', facilityId: 'all', status: 'all', page: 1 };
  var reschedState = { q: '', status: 'all', page: 1 };
  var cancelState = { q: '', status: 'all', page: 1 };
  var calState = { facilityId: 'all', roomId: 'all', date: new Date().toISOString().slice(0, 10), page: 1 };

  var START_TIMES = ['07:00', '08:00', '09:00', '10:00', '13:00', '14:00', '15:00', '16:00'];
  var END_TIMES = ['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];

  function renderBookingTabs(activePage, db) {
    var tabs = [
      { key: 'bookings', href: 'bookings.html', label: 'A. Đặt phòng', count: db.roomBookings.length },
      { key: 'reschedules', href: 'reschedules.html', label: 'B. Đổi lịch', count: db.rescheduleRequests.length },
      { key: 'cancellations', href: 'cancellations.html', label: 'C. Hủy lịch', count: db.cancelRequests.length },
      { key: 'room-calendar', href: 'room-calendar.html', label: 'D. Lịch phòng', count: db.rooms.length + ' phòng' }
    ];
    return (
      '<div class="adm-tabs">' +
        tabs.map(function (t) {
          return '<a class="adm-tab' + (t.key === activePage ? ' is-active' : '') + '" href="' + t.href + '" style="text-decoration:none;">' +
            t.label + ' <span class="adm-tab__count">' + t.count + '</span></a>';
        }).join('') +
      '</div>'
    );
  }

  /* ==========================================================================
     A. ĐẶT PHÒNG: LIST / CREATE / EDIT / DETAIL / DELETE
     ========================================================================== */
  function renderBookingsList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var filtered = db.roomBookings.filter(function (b) {
      if (roomState.facilityId !== 'all' && b.facilityId !== roomState.facilityId) return false;
      if (roomState.status !== 'all' && b.status !== roomState.status) return false;
      if (roomState.q) {
        var hay = (b.code + ' ' + b.customerName + ' ' + b.phone + ' ' + b.purpose + ' ' + DS.getRoomName(db, b.roomId) + ' ' + DS.getFacilityName(db, b.facilityId)).toLowerCase();
        if (hay.indexOf(roomState.q.toLowerCase()) === -1) return false;
      }
      return true;
    });

    var pg = UI.paginate(filtered, roomState.page, db.settings.defaultPageSize || 8);
    roomState.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div>' +
          '<h1 class="adm-page-title">Quản lý Đặt phòng</h1>' +
          '<p class="adm-page-sub">Tiếp nhận, kiểm tra xung đột phòng tập trung, xác nhận hoặc phản hồi yêu cầu đặt phòng tại 05 cơ sở CASIC.</p>' +
        '</div>' +
        '<div class="adm-page-actions">' +
          '<button type="button" class="adm-btn adm-btn--outline" id="bkSyncPubBtn">Đồng bộ từ website</button>' +
          '<a class="adm-btn adm-btn--primary" href="booking-create.html">+ Thêm lịch đặt phòng</a>' +
        '</div>' +
      '</div>' +
      renderBookingTabs('bookings', db) +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="bkSearchIn" placeholder="Tìm mã đặt phòng, người đăng ký, mục đích, tên phòng..." value="' + UI.esc(roomState.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="bkFacFilter">' +
            '<option value="all">Tất cả 05 cơ sở</option>' +
            db.facilities.map(function (f) {
              return '<option value="' + UI.esc(f.id) + '"' + (roomState.facilityId === f.id ? ' selected' : '') + '>' + UI.esc(f.name) + '</option>';
            }).join('') +
          '</select>' +
          '<select class="adm-filter-select" id="bkStatusFilter">' +
            '<option value="all">Tất cả trạng thái</option>' +
            '<option value="pending"' + (roomState.status === 'pending' ? ' selected' : '') + '>Chờ xác nhận</option>' +
            '<option value="confirmed"' + (roomState.status === 'confirmed' ? ' selected' : '') + '>Đã xác nhận</option>' +
            '<option value="in_progress"' + (roomState.status === 'in_progress' ? ' selected' : '') + '>Đang thực hiện</option>' +
            '<option value="completed"' + (roomState.status === 'completed' ? ' selected' : '') + '>Hoàn thành</option>' +
            '<option value="rejected"' + (roomState.status === 'rejected' ? ' selected' : '') + '>Đã từ chối</option>' +
            '<option value="canceled"' + (roomState.status === 'canceled' ? ' selected' : '') + '>Đã hủy</option>' +
            '<option value="archived"' + (roomState.status === 'archived' ? ' selected' : '') + '>Đã lưu trữ</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Mã yêu cầu</th><th>Người đăng ký</th><th>Cơ sở &amp; Phòng</th><th>Ngày đặt</th><th>Thời gian</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (b) {
              return (
                '<tr>' +
                  '<td><span class="adm-table__code">' + UI.esc(b.code) + '</span>' + (b.fromPublicWebsite ? '<span class="adm-table__sub" style="color:var(--adm-teal-ink);font-weight:700;">Từ Website</span>' : '') + '</td>' +
                  '<td><span class="adm-table__primary">' + UI.esc(b.customerName) + '</span><span class="adm-table__sub">' + UI.esc(b.phone || b.email) + '</span></td>' +
                  '<td><span class="adm-table__primary">' + UI.esc(DS.getRoomName(db, b.roomId)) + '</span><span class="adm-table__sub">' + UI.esc(DS.getFacilityName(db, b.facilityId)) + (b.purpose ? (' • ' + UI.esc(b.purpose.slice(0, 56))) : '') + '</span></td>' +
                  '<td style="white-space:nowrap;">' + UI.formatDateVN(b.date) + '</td>' +
                  '<td style="white-space:nowrap;"><strong>' + UI.esc(b.startTime + ' – ' + b.endTime) + '</strong><span class="adm-table__sub">' + UI.esc(b.attendees || 10) + ' người</span></td>' +
                  '<td>' + UI.badge(b.status) + '</td>' +
                  '<td><div class="adm-row-actions">' +
                    '<a class="adm-btn adm-btn--outline adm-btn--xs" href="booking-detail.html?id=' + encodeURIComponent(b.id) + '">Chi tiết</a>' +
                    (DS.isCompletedStatus(b.status)
                      ? '<span class="adm-badge adm-badge--neutral" style="font-size:0.72rem;" title="Yêu cầu đã hoàn thành và bị khóa chỉnh sửa trạng thái">🔒 Đã khóa</span>'
                      : '<a class="adm-btn adm-btn--outline adm-btn--xs" href="booking-edit.html?id=' + encodeURIComponent(b.id) + '">Sửa</a>') +
                    '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="booking-delete.html?id=' + encodeURIComponent(b.id) + '">Xóa</a>' +
                  '</div></td>' +
                '</tr>'
              );
            }).join('') : '<tr><td colspan="7"><div class="adm-empty"><div class="adm-empty__title">Không có yêu cầu đặt phòng phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +
        UI.renderPaginationHtml(pg) +
      '</div>';

    UI.bindPagination(container, function (p) { roomState.page = p; renderBookingsList(container, ctx); });
    document.getElementById('bkSearchIn').addEventListener('input', function (e) { roomState.q = e.target.value; roomState.page = 1; renderBookingsList(container, ctx); });
    document.getElementById('bkFacFilter').addEventListener('change', function (e) { roomState.facilityId = e.target.value; roomState.page = 1; renderBookingsList(container, ctx); });
    document.getElementById('bkStatusFilter').addEventListener('change', function (e) { roomState.status = e.target.value; roomState.page = 1; renderBookingsList(container, ctx); });
    document.getElementById('bkSyncPubBtn').addEventListener('click', function () {
      DS.syncFromPublicStores();
      UI.toast('Đã đồng bộ dữ liệu đặt phòng mới nhất từ website CASIC.', 'info');
      ctx.refresh();
    });
  }

  function renderBookingFormPage(container, ctx, isEdit) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var existing = isEdit ? db.roomBookings.find(function (x) { return x.id === ctx.id; }) : null;
    if (isEdit && !existing) {
      UI.renderNotFound(container, { title: 'Không tìm thấy lịch đặt phòng', backHref: 'bookings.html', backLabel: 'Quay lại Đặt phòng' });
      return;
    }

    var isCompletedLocked = !!(isEdit && existing && DS.isCompletedStatus(existing.status));
    var isConfirmedLocked = !!(isEdit && existing && existing.status === 'confirmed');
    var isStatusSelectLocked = isCompletedLocked || isConfirmedLocked;
    var presetFac = UI.getQueryParam('facilityId') || (existing && existing.facilityId) || (db.facilities[0] ? db.facilities[0].id : '');
    var presetRoom = UI.getQueryParam('roomId') || (existing && existing.roomId) || '';
    var presetDate = UI.getQueryParam('date') || (existing && existing.date) || new Date().toISOString().slice(0, 10);
    var presetStart = UI.getQueryParam('start') || (existing && existing.startTime) || '08:00';
    var presetEnd = UI.getQueryParam('end') || (existing && existing.endTime) || '10:00';
    var initRooms = db.rooms.filter(function (r) { return r.facilityId === presetFac && r.status === 'active'; });
    var curRoom = presetRoom || (initRooms[0] ? initRooms[0].id : '');

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div>' +
          '<h1 class="adm-page-title">' + (isEdit ? ('Chỉnh sửa lịch đặt phòng ' + UI.esc(existing.code)) : 'Tạo lịch đặt phòng mới') + '</h1>' +
          '<p class="adm-page-sub">Hệ thống tự động kiểm tra xung đột phòng trực tiếp qua DataService trước khi lưu.</p>' +
        '</div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="bookings.html">← Quay lại danh sách</a></div>' +
      '</div>' +
      '<form id="bkPageForm" class="adm-form-layout" novalidate>' +
        '<div id="bkConflictBanner" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><div><h2 class="adm-form-card__title">1. Thông tin người đăng ký</h2><span class="adm-form-card__sub">Thông tin cá nhân hoặc đơn vị đặt phòng</span></div></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Họ tên người đăng ký <span class="adm-req">*</span></label><input class="adm-input" name="customerName" required value="' + UI.esc(existing ? existing.customerName : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Số điện thoại <span class="adm-req">*</span></label><input class="adm-input" name="phone" required value="' + UI.esc(existing ? existing.phone : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Email</label><input class="adm-input" type="email" name="email" value="' + UI.esc(existing ? existing.email : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Đơn vị / Tổ chức</label><input class="adm-input" name="unit" value="' + UI.esc(existing ? existing.unit : '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Liên kết tài khoản hệ thống (tùy chọn)</label><select class="adm-select" name="userId"><option value="">— Khách vãng lai / không gắn tài khoản —</option>' +
              db.users.map(function (u) {
                return '<option value="' + UI.esc(u.id) + '"' + (existing && existing.userId === u.id ? ' selected' : '') + '>' + UI.esc(u.fullName + ' (@' + u.username + ')') + '</option>';
              }).join('') +
            '</select></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><div><h2 class="adm-form-card__title">2. Địa điểm &amp; Thời gian sử dụng</h2><span class="adm-form-card__sub">Chọn cơ sở, phòng họp và khung giờ từ 07:00 – 17:00</span></div></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Cơ sở CASIC <span class="adm-req">*</span></label><select class="adm-select" name="facilityId" id="bkFormFac">' +
              db.facilities.map(function (f) {
                return '<option value="' + UI.esc(f.id) + '"' + (f.id === presetFac ? ' selected' : '') + '>' + UI.esc(f.name) + '</option>';
              }).join('') +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Phòng / Không gian <span class="adm-req">*</span></label><select class="adm-select" name="roomId" id="bkFormRoom">' +
              initRooms.map(function (r) {
                return '<option value="' + UI.esc(r.id) + '"' + (r.id === curRoom ? ' selected' : '') + '>' + UI.esc(r.name + ' (' + r.capacityLabel + ')') + '</option>';
              }).join('') +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Ngày sử dụng <span class="adm-req">*</span></label><input class="adm-input" type="date" name="date" required value="' + UI.esc(presetDate) + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Số lượng người tham gia</label><input class="adm-input" type="number" min="1" max="500" name="attendees" value="' + UI.esc(existing ? existing.attendees : 15) + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Giờ bắt đầu <span class="adm-req">*</span></label><select class="adm-select" name="startTime">' +
              START_TIMES.map(function (t) { return '<option value="' + t + '"' + (presetStart === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Giờ kết thúc <span class="adm-req">*</span></label><select class="adm-select" name="endTime">' +
              END_TIMES.map(function (t) { return '<option value="' + t + '"' + (presetEnd === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') +
            '</select></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><div><h2 class="adm-form-card__title">3. Nội dung sử dụng &amp; Trạng thái</h2><span class="adm-form-card__sub">Mục đích, ghi chú và trạng thái tiếp nhận</span></div></div>' +
          '<div class="adm-form-card__body">' +
            (isCompletedLocked
              ? '<div class="adm-alert adm-alert--info" id="bkStatusLockWarn" style="margin-bottom:14px;border-left:4px solid #0B2A4A;"><strong>🔒 Đã khóa trạng thái HOÀN THÀNH:</strong> Yêu cầu này đã hoàn thành và không thể chỉnh sửa trạng thái qua luồng thông thường. Nếu phát sinh sai sót nghiệp vụ, Quản trị viên cấp cao vui lòng vào <a href="booking-detail.html?id=' + encodeURIComponent(existing.id) + '" style="font-weight:700;text-decoration:underline;">trang Chi tiết</a> để sử dụng chức năng <strong>Mở lại yêu cầu</strong>.</div>'
              : (isConfirmedLocked
                ? '<div class="adm-alert adm-alert--warning" id="bkStatusLockWarn" style="margin-bottom:14px;"><strong>Cảnh báo:</strong> Lịch đặt phòng này đang ở trạng thái <strong>Đã xác nhận</strong>. Hệ thống khóa chỉnh sửa ngược trạng thái tại đây; để chuyển sang <em>Đang thực hiện</em> hoặc <em>Hoàn thành</em>, vui lòng thao tác tại trang Chi tiết.</div>'
                : '')) +
            '<div class="adm-form-grid">' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Mục đích / Tiêu đề sự kiện <span class="adm-req">*</span></label><input class="adm-input" name="purpose" required value="' + UI.esc(existing ? existing.purpose : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Trạng thái xử lý' + (isStatusSelectLocked ? ' <span style="color:#b45309;font-weight:600;">(Đã khóa)</span>' : '') + '</label><select class="adm-select" name="status"' + (isStatusSelectLocked ? ' disabled title="Trạng thái đã khóa, không cho phép chỉnh sửa trực tiếp"' : '') + '>' +
              '<option value="pending"' + (!existing || existing.status === 'pending' ? ' selected' : '') + '>Chờ xác nhận</option>' +
              '<option value="confirmed"' + (existing && existing.status === 'confirmed' ? ' selected' : '') + '>Đã xác nhận</option>' +
              '<option value="in_progress"' + (existing && existing.status === 'in_progress' ? ' selected' : '') + '>Đang thực hiện</option>' +
              '<option value="completed"' + (existing && existing.status === 'completed' ? ' selected' : '') + '>Hoàn thành</option>' +
              '<option value="rejected"' + (existing && existing.status === 'rejected' ? ' selected' : '') + '>Đã từ chối</option>' +
              '<option value="canceled"' + (existing && existing.status === 'canceled' ? ' selected' : '') + '>Đã hủy</option>' +
              '<option value="archived"' + (existing && existing.status === 'archived' ? ' selected' : '') + '>Đã lưu trữ</option>' +
            '</select>' + (isCompletedLocked ? '<span class="adm-field-hint" style="color:#0B2A4A;">Trạng thái <strong>HOÀN THÀNH</strong> đã bị khóa. Chỉ Quản trị viên cấp cao được mở lại tại trang Chi tiết.</span>' : (isConfirmedLocked ? '<span class="adm-field-hint" style="color:#b45309;">Trạng thái <strong>Đã xác nhận</strong> không thể chỉnh sửa tại biểu mẫu này.</span>' : '')) + '</div>' +
            '<div class="adm-field"><label class="adm-label">Ghi chú phản hồi của Admin</label><input class="adm-input" name="adminNote" value="' + UI.esc(existing ? existing.adminNote : '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Ghi chú bổ sung / Thiết bị yêu cầu</label><textarea class="adm-textarea" name="note">' + UI.esc(existing ? existing.note : '') + '</textarea></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span class="adm-field-hint">Kiểm tra xung đột khung giờ tự động ngay tại lớp Data Service.</span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="' + (isEdit ? ('booking-detail.html?id=' + encodeURIComponent(existing.id)) : 'bookings.html') + '">Hủy bỏ</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary">' + (isEdit ? 'Lưu thay đổi' : 'Lưu lịch đặt phòng') + '</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('bkPageForm');
    var facSel = document.getElementById('bkFormFac');
    var roomSel = document.getElementById('bkFormRoom');
    var errBanner = document.getElementById('bkConflictBanner');

    facSel.addEventListener('change', function () {
      var list = db.rooms.filter(function (r) { return r.facilityId === facSel.value && r.status === 'active'; });
      roomSel.innerHTML = list.map(function (r) {
        return '<option value="' + UI.esc(r.id) + '">' + UI.esc(r.name + ' (' + r.capacityLabel + ')') + '</option>';
      }).join('');
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errBanner.hidden = true;
      var payload = {
        customerName: form.customerName.value.trim(),
        phone: form.phone.value.trim(),
        email: form.email.value.trim(),
        unit: form.unit.value.trim(),
        userId: form.userId.value || null,
        facilityId: form.facilityId.value,
        roomId: form.roomId.value,
        date: form.date.value,
        startTime: form.startTime.value,
        endTime: form.endTime.value,
        attendees: parseInt(form.attendees.value, 10) || 10,
        purpose: form.purpose.value.trim(),
        status: isCompletedLocked ? 'completed' : (isConfirmedLocked ? 'confirmed' : form.status.value),
        adminNote: form.adminNote.value.trim(),
        note: form.note.value.trim()
      };
      if (isCompletedLocked && form.status.value !== 'completed') {
        errBanner.textContent = 'Yêu cầu đặt phòng đã ở trạng thái HOÀN THÀNH và đã bị khóa. Vui lòng dùng chức năng Mở lại yêu cầu (dành cho Quản trị viên cấp cao).';
        errBanner.hidden = false;
        UI.toast(errBanner.textContent, 'warning');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (isConfirmedLocked && form.status.value !== 'confirmed') {
        errBanner.textContent = 'Cảnh báo: Lịch đặt phòng đã ở trạng thái "Đã xác nhận", hệ thống không cho phép chỉnh sửa trạng thái.';
        errBanner.hidden = false;
        UI.toast(errBanner.textContent, 'warning');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (!payload.customerName || !payload.phone || !payload.purpose || !payload.date || !payload.roomId) {
        errBanner.textContent = 'Vui lòng điền đầy đủ Họ tên, Số điện thoại, Phòng, Ngày và Mục đích sử dụng.';
        errBanner.hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      var res = isEdit ? DS.updateRoomBooking(existing.id, payload) : DS.createRoomBooking(payload);
      if (!res.ok) {
        errBanner.textContent = res.message;
        errBanner.hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      var createdCode = (res.item && res.item.code) || (res.booking && res.booking.code) || '';
      UI.go('bookings.html', isEdit ? ('Đã cập nhật lịch đặt phòng ' + existing.code + '.') : ('Đã tạo lịch đặt phòng ' + createdCode + '.'), 'success');
    });
  }

  function renderBookingDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var b = db.roomBookings.find(function (x) { return x.id === ctx.id; });
    if (!b) {
      UI.renderNotFound(container, { title: 'Không tìm thấy lịch đặt phòng', backHref: 'bookings.html', backLabel: 'Quay lại Đặt phòng' });
      return;
    }

    var isCompletedLocked = DS.isCompletedStatus(b.status);
    var isConfirmedLocked = b.status === 'confirmed';
    var conflictCheck = DS.checkRoomConflict({
      facilityId: b.facilityId,
      roomId: b.roomId,
      date: b.date,
      startTime: b.startTime,
      endTime: b.endTime,
      excludeBookingId: b.id,
      excludeCode: b.code
    });

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div>' +
          '<h1 class="adm-page-title">Chi tiết lịch đặt phòng ' + UI.esc(b.code) + '</h1>' +
          '<p class="adm-page-sub">Xem toàn bộ thông tin đặt phòng, nhật ký trạng thái bất biến và xử lý trực tiếp không tải lại trang.</p>' +
        '</div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="bookings.html">← Quay lại danh sách</a>' +
          (isCompletedLocked ? '' : '<a class="adm-btn adm-btn--primary" href="booking-edit.html?id=' + encodeURIComponent(b.id) + '">Chỉnh sửa</a>') +
          '<a class="adm-btn adm-btn--danger-outline" href="booking-delete.html?id=' + encodeURIComponent(b.id) + '">Xóa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-detail-layout">' +
        '<div class="adm-detail-stack">' +
          '<div class="adm-form-card">' +
            '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin phòng &amp; thời gian</h2>' + UI.badge(b.status) + '</div>' +
            '<div class="adm-form-card__body">' +
              '<dl class="adm-dl">' +
                '<div class="adm-dl__item"><dt>Mã yêu cầu</dt><dd><span class="adm-table__code">' + UI.esc(b.code) + '</span></dd></div>' +
                '<div class="adm-dl__item"><dt>Nguồn tiếp nhận</dt><dd>' + (b.fromPublicWebsite ? 'Website người dùng CASIC' : 'Tạo trực tiếp trên Admin') + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Cơ sở CASIC</dt><dd>' + UI.esc(DS.getFacilityName(db, b.facilityId)) + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Phòng / Không gian</dt><dd>' + UI.esc(DS.getRoomName(db, b.roomId)) + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Ngày sử dụng</dt><dd>' + UI.formatDateVN(b.date) + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Khung giờ &amp; Quy mô</dt><dd>' + UI.esc(b.startTime + ' – ' + b.endTime) + ' • ' + UI.esc(b.attendees || 10) + ' người</dd></div>' +
                '<div class="adm-dl__item adm-dl__item--full"><dt>Mục đích / Tiêu đề sự kiện</dt><dd>' + UI.esc(b.purpose) + '</dd></div>' +
                '<div class="adm-dl__item adm-dl__item--full"><dt>Ghi chú khách hàng</dt><dd>' + UI.esc(b.note || '—') + '</dd></div>' +
                '<div class="adm-dl__item adm-dl__item--full"><dt>Phản hồi quản trị</dt><dd>' + UI.esc(b.adminNote || 'Chưa có ghi chú phản hồi') + '</dd></div>' +
              '</dl>' +
            '</div>' +
          '</div>' +
          '<div class="adm-form-card">' +
            '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin người đăng ký</h2></div>' +
            '<div class="adm-form-card__body">' +
              '<dl class="adm-dl">' +
                '<div class="adm-dl__item"><dt>Họ và tên</dt><dd>' + UI.esc(b.customerName) + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Đơn vị / Tổ chức</dt><dd>' + UI.esc(b.unit || '—') + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Số điện thoại</dt><dd>' + UI.esc(b.phone || '—') + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Email</dt><dd>' + UI.esc(b.email || '—') + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Thời điểm tạo</dt><dd>' + UI.formatDateTimeVN(b.createdAt) + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Cập nhật gần nhất</dt><dd>' + UI.formatDateTimeVN(b.updatedAt) + '</dd></div>' +
              '</dl>' +
            '</div>' +
          '</div>' +
          UI.renderStatusHistoryCard(b) +
        '</div>' +
        '<aside class="adm-action-panel">' +
          '<div class="adm-action-panel__head">Xử lý yêu cầu đặt phòng</div>' +
          '<div class="adm-action-panel__body">' +
            (isCompletedLocked
              ? UI.renderReopenPanel({
                  collection: 'roomBookings',
                  id: b.id,
                  code: b.code,
                  targets: [
                    { value: 'in_progress', label: 'Đang thực hiện' },
                    { value: 'confirmed', label: 'Đã xác nhận' },
                    { value: 'pending', label: 'Chờ xác nhận' }
                  ]
                })
              : (
                (isConfirmedLocked
                  ? '<div class="adm-alert adm-alert--warning" id="bkDetailLockWarn" style="margin-bottom:0;"><strong>Lưu ý:</strong> Lịch đã ở trạng thái <strong>Đã xác nhận</strong> (không thể từ chối/chuyển ngược). Bạn có thể chuyển tiếp sang <strong>Đang thực hiện</strong> hoặc <strong>Đánh dấu Hoàn thành</strong>.</div>'
                  : '') +
                '<div class="adm-alert ' + (conflictCheck.ok ? 'adm-alert--success' : 'adm-alert--danger') + '" style="margin-bottom:0;">' +
                  (conflictCheck.ok ? '<strong>Kiểm tra phòng trống:</strong> Khung giờ hợp lệ, không trùng lịch đặt khác.' : ('<strong>Cảnh báo xung đột:</strong> ' + UI.esc(conflictCheck.message))) +
                '</div>' +
                '<div class="adm-field">' +
                  '<label class="adm-label" for="bkActionNote">Ghi chú / Lý do phản hồi</label>' +
                  '<textarea id="bkActionNote" class="adm-textarea" placeholder="Nhập hướng dẫn nhận phòng, ghi chú hoàn thành hoặc lý do từ chối...">' + UI.esc(b.adminNote || '') + '</textarea>' +
                  '<span class="adm-field-err" id="bkActionErr"></span>' +
                '</div>' +
                (!isConfirmedLocked ? '<button type="button" class="adm-btn adm-btn--success" id="bkApproveBtn">Xác nhận đặt phòng</button>' : '') +
                (b.status !== 'in_progress' ? '<button type="button" class="adm-btn adm-btn--outline" id="bkInProgressBtn">Chuyển Đang thực hiện</button>' : '') +
                '<button type="button" class="adm-btn adm-btn--primary" id="bkCompleteBtn">✓ Đánh dấu Hoàn thành (Khóa)</button>' +
                (!isConfirmedLocked ? '<button type="button" class="adm-btn adm-btn--danger" id="bkRejectBtn">Từ chối yêu cầu</button>' : '') +
                (!isConfirmedLocked ? '<button type="button" class="adm-btn adm-btn--outline" id="bkArchiveBtn">Chuyển lưu trữ</button>' : '')
              )) +
          '</div>' +
        '</aside>' +
      '</div>';

    if (isCompletedLocked) {
      UI.bindReopenPanel(container, {
        collection: 'roomBookings',
        id: b.id,
        code: b.code,
        onReopened: function () { ctx.refresh(); }
      });
      return;
    }

    var noteEl = document.getElementById('bkActionNote');
    var errEl = document.getElementById('bkActionErr');

    var approveBtn = document.getElementById('bkApproveBtn');
    if (approveBtn) {
      approveBtn.addEventListener('click', function () {
        errEl.textContent = '';
        var res = DS.updateRoomBooking(b.id, { status: 'confirmed', adminNote: noteEl.value.trim() || 'Đã xác nhận bởi CASIC Admin', _statusReason: noteEl.value.trim() || 'Xác nhận yêu cầu đặt phòng' });
        if (!res.ok) { errEl.textContent = res.message; UI.toast(res.message, 'danger'); return; }
        UI.toast('Đã xác nhận lịch đặt phòng ' + b.code + ' (đã đồng bộ sang website người dùng).', 'success');
        ctx.refresh();
      });
    }

    var inProgBtn = document.getElementById('bkInProgressBtn');
    if (inProgBtn) {
      inProgBtn.addEventListener('click', function () {
        errEl.textContent = '';
        var res = DS.updateRoomBooking(b.id, { status: 'in_progress', adminNote: noteEl.value.trim() || b.adminNote, _statusReason: noteEl.value.trim() || 'Đang tổ chức / bàn giao phòng' });
        if (!res.ok) { errEl.textContent = res.message; UI.toast(res.message, 'danger'); return; }
        UI.toast('Đã chuyển lịch ' + b.code + ' sang Đang thực hiện.', 'success');
        ctx.refresh();
      });
    }

    var completeBtn = document.getElementById('bkCompleteBtn');
    if (completeBtn) {
      completeBtn.addEventListener('click', function () {
        errEl.textContent = '';
        var res = DS.updateRoomBooking(b.id, { status: 'completed', adminNote: noteEl.value.trim() || 'Đã hoàn thành lịch đặt phòng', _statusReason: noteEl.value.trim() || 'Hoàn thành lịch đặt phòng và khóa trạng thái' });
        if (!res.ok) { errEl.textContent = res.message; UI.toast(res.message, 'danger'); return; }
        UI.toast('Đã chuyển ' + b.code + ' sang HOÀN THÀNH và khóa quy trình chỉnh sửa trạng thái.', 'success');
        ctx.refresh();
      });
    }

    var rejectBtn = document.getElementById('bkRejectBtn');
    if (rejectBtn) {
      rejectBtn.addEventListener('click', function () {
        var reason = noteEl.value.trim();
        if (reason.length < 3) {
          errEl.textContent = 'Vui lòng nhập lý do từ chối rõ ràng (tối thiểu 3 ký tự).';
          noteEl.focus();
          return;
        }
        var res = DS.updateRoomBooking(b.id, { status: 'rejected', adminNote: reason, _statusReason: reason });
        if (!res.ok) { errEl.textContent = res.message; UI.toast(res.message, 'danger'); return; }
        UI.toast('Đã từ chối lịch đặt phòng ' + b.code + '.', 'info');
        ctx.refresh();
      });
    }

    var archiveBtn = document.getElementById('bkArchiveBtn');
    if (archiveBtn) {
      archiveBtn.addEventListener('click', function () {
        var res = DS.updateRoomBooking(b.id, { status: 'archived', adminNote: noteEl.value.trim() || b.adminNote, _statusReason: noteEl.value.trim() || 'Chuyển hồ sơ vào lưu trữ' });
        if (!res.ok) { errEl.textContent = res.message; UI.toast(res.message, 'danger'); return; }
        UI.toast('Đã chuyển hồ sơ ' + b.code + ' vào kho lưu trữ.', 'info');
        ctx.refresh();
      });
    }
  }

  function renderBookingDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var b = db.roomBookings.find(function (x) { return x.id === ctx.id; });
    if (!b) {
      UI.renderNotFound(container, { title: 'Không tìm thấy lịch đặt phòng cần xóa', backHref: 'bookings.html', backLabel: 'Quay lại Đặt phòng' });
      return;
    }

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa lịch đặt phòng',
      pageSubtitle: 'Bản ghi bị xóa sẽ giải phóng khung giờ phòng tương ứng trong hệ thống demo.',
      backHref: 'bookings.html',
      heading: 'Xóa lịch đặt phòng ' + b.code + '?',
      warning: 'Thao tác này sẽ xóa yêu cầu đặt phòng khỏi danh sách quản trị CASIC Admin.',
      summary: [
        { label: 'Mã yêu cầu', value: b.code },
        { label: 'Trạng thái hiện tại', rawHtml: UI.badge(b.status) },
        { label: 'Người đăng ký', value: b.customerName + ' (' + (b.phone || b.email) + ')' },
        { label: 'Phòng / Cơ sở', value: DS.getRoomName(db, b.roomId) + ' • ' + DS.getFacilityName(db, b.facilityId) },
        { label: 'Ngày & Thời gian', value: UI.formatDateVN(b.date) + ' (' + b.startTime + ' – ' + b.endTime + ')' },
        { label: 'Mục đích sử dụng', value: b.purpose, full: true }
      ],
      confirmLabel: 'Xác nhận xóa lịch đặt phòng',
      onConfirm: function () {
        DS.deleteRoomBooking(b.id);
        UI.go('bookings.html', 'Đã xóa lịch đặt phòng ' + b.code + '.', 'success');
      }
    });
  }

  /* ==========================================================================
     B. ĐỔI LỊCH: LIST / CREATE / DETAIL / DELETE
     ========================================================================== */
  function renderRescheduleList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var filtered = db.rescheduleRequests.filter(function (r) {
      if (reschedState.status !== 'all' && r.status !== reschedState.status) return false;
      if (reschedState.q) {
        var hay = (r.code + ' ' + r.bookingCode + ' ' + r.requesterName + ' ' + r.reason + ' ' + DS.getRoomName(db, r.roomId)).toLowerCase();
        if (hay.indexOf(reschedState.q.toLowerCase()) === -1) return false;
      }
      return true;
    });

    var pg = UI.paginate(filtered, reschedState.page, db.settings.defaultPageSize || 8);
    reschedState.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Quản lý Đổi lịch đặt phòng</h1><p class="adm-page-sub">Đối chiếu lịch cũ và lịch đề xuất mới, kiểm tra xung đột phòng trong Data Service trước khi chấp nhận hoặc từ chối.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--primary" href="reschedule-create.html">+ Tạo đề xuất đổi lịch demo</a></div>' +
      '</div>' +
      renderBookingTabs('reschedules', db) +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="rsSearchIn" placeholder="Tìm mã lịch, người yêu cầu, lý do..." value="' + UI.esc(reschedState.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="rsStatusFilter">' +
            '<option value="all">Tất cả trạng thái</option>' +
            '<option value="PENDING_CHANGE"' + (reschedState.status === 'PENDING_CHANGE' ? ' selected' : '') + '>Chờ xác nhận đổi lịch</option>' +
            '<option value="APPROVED_CHANGE"' + (reschedState.status === 'APPROVED_CHANGE' ? ' selected' : '') + '>Đã chấp nhận đổi lịch</option>' +
            '<option value="REJECTED_CHANGE"' + (reschedState.status === 'REJECTED_CHANGE' ? ' selected' : '') + '>Từ chối đổi lịch</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Mã / Gốc</th><th>Người yêu cầu &amp; Phòng</th><th>Lịch cũ</th><th>Lịch mới đề xuất</th><th>Lý do &amp; Thời gian gửi</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (r) {
              var conf = r.status === 'PENDING_CHANGE'
                ? DS.checkRoomConflict({ facilityId: r.facilityId, roomId: r.roomId, date: r.proposedDate, startTime: r.proposedStartTime, endTime: r.proposedEndTime, excludeBookingId: r.publicBookingId || r.bookingId, excludeCode: r.bookingCode })
                : { ok: true };
              return (
                '<tr>' +
                  '<td><span class="adm-table__code">' + UI.esc(r.bookingCode) + '</span><span class="adm-table__sub">' + UI.esc(r.code) + '</span></td>' +
                  '<td><span class="adm-table__primary">' + UI.esc(r.requesterName) + '</span><span class="adm-table__sub">' + UI.esc(DS.getRoomName(db, r.roomId) + ' • ' + DS.getFacilityName(db, r.facilityId)) + '</span></td>' +
                  '<td><strong>' + UI.formatDateVN(r.originalDate) + '</strong><span class="adm-table__sub">' + UI.esc(r.originalStartTime + ' – ' + r.originalEndTime) + '</span></td>' +
                  '<td><strong style="color:var(--adm-blue);">' + UI.formatDateVN(r.proposedDate) + '</strong><span class="adm-table__sub">' + UI.esc(r.proposedStartTime + ' – ' + r.proposedEndTime) + '</span>' +
                    (r.status === 'PENDING_CHANGE' ? ('<span style="display:inline-block;margin-top:4px;" class="adm-badge ' + (conf.ok ? 'adm-badge--success' : 'adm-badge--danger') + '">' + (conf.ok ? 'Phòng trống' : 'Trùng lịch!') + '</span>') : '') +
                  '</td>' +
                  '<td style="max-width:220px;"><span style="display:block;">' + UI.esc(r.reason) + '</span><span class="adm-table__sub">Gửi: ' + UI.formatDateTimeVN(r.requestedAt) + '</span></td>' +
                  '<td>' + UI.badge(r.status) + '</td>' +
                  '<td><div class="adm-row-actions">' +
                    '<a class="adm-btn adm-btn--primary adm-btn--xs" href="reschedule-detail.html?id=' + encodeURIComponent(r.id) + '">Chi tiết &amp; Duyệt</a>' +
                    '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="reschedule-delete.html?id=' + encodeURIComponent(r.id) + '">Xóa</a>' +
                  '</div></td>' +
                '</tr>'
              );
            }).join('') : '<tr><td colspan="7"><div class="adm-empty"><div class="adm-empty__title">Không có yêu cầu đổi lịch phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +
        UI.renderPaginationHtml(pg) +
      '</div>';

    UI.bindPagination(container, function (p) { reschedState.page = p; renderRescheduleList(container, ctx); });
    document.getElementById('rsSearchIn').addEventListener('input', function (e) { reschedState.q = e.target.value; reschedState.page = 1; renderRescheduleList(container, ctx); });
    document.getElementById('rsStatusFilter').addEventListener('change', function (e) { reschedState.status = e.target.value; reschedState.page = 1; renderRescheduleList(container, ctx); });
  }

  function renderRescheduleCreate(container) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var eligible = db.roomBookings.filter(function (b) { return b.status === 'pending' || b.status === 'confirmed'; });

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Tạo đề xuất đổi lịch demo</h1><p class="adm-page-sub">Chọn lịch đặt phòng hiện hữu và nhập ngày/giờ đề xuất thay đổi.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="reschedules.html">← Quay lại Đổi lịch</a></div>' +
      '</div>' +
      '<form id="rsCreateForm" class="adm-form-layout" novalidate>' +
        '<div id="rsCreateErr" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin đề xuất đổi lịch</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Chọn lịch đặt phòng gốc <span class="adm-req">*</span></label><select class="adm-select" name="bookingId">' +
              eligible.map(function (b) {
                return '<option value="' + UI.esc(b.id) + '">' + UI.esc(b.code + ' — ' + b.customerName + ' (' + DS.getRoomName(db, b.roomId) + ', ' + UI.formatDateVN(b.date) + ' ' + b.startTime + '–' + b.endTime + ')') + '</option>';
              }).join('') +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Ngày mới đề xuất <span class="adm-req">*</span></label><input class="adm-input" type="date" name="proposedDate" value="' + new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10) + '" required></div>' +
            '<div class="adm-field"><label class="adm-label">Giờ bắt đầu mới <span class="adm-req">*</span></label><select class="adm-select" name="proposedStartTime">' +
              START_TIMES.map(function (t) { return '<option value="' + t + '"' + (t === '14:00' ? ' selected' : '') + '>' + t + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Giờ kết thúc mới <span class="adm-req">*</span></label><select class="adm-select" name="proposedEndTime">' +
              END_TIMES.map(function (t) { return '<option value="' + t + '"' + (t === '16:00' ? ' selected' : '') + '>' + t + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Lý do đổi lịch <span class="adm-req">*</span></label><textarea class="adm-textarea" name="reason" required placeholder="Nhập lý do điều chỉnh lịch..."></textarea></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span class="adm-field-hint">Yêu cầu được tạo ở trạng thái Chờ xác nhận đổi lịch (không ghi đè lịch cũ).</span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="reschedules.html">Hủy bỏ</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary">Tạo đề xuất đổi lịch</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('rsCreateForm');
    var errEl = document.getElementById('rsCreateErr');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errEl.hidden = true;
      var reason = form.reason.value.trim();
      if (!form.bookingId.value || !form.proposedDate.value || reason.length < 4) {
        errEl.textContent = 'Vui lòng chọn lịch gốc, ngày mới và nhập lý do đổi lịch tối thiểu 4 ký tự.';
        errEl.hidden = false;
        return;
      }
      var res = DS.createRescheduleDemo({
        bookingId: form.bookingId.value,
        proposedDate: form.proposedDate.value,
        proposedStartTime: form.proposedStartTime.value,
        proposedEndTime: form.proposedEndTime.value,
        reason: reason
      });
      if (!res.ok) { errEl.textContent = res.message; errEl.hidden = false; return; }
      UI.go('reschedules.html', 'Đã tạo đề xuất đổi lịch ' + res.item.code + '.', 'success');
    });
  }

  function renderRescheduleDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var r = db.rescheduleRequests.find(function (x) { return x.id === ctx.id; });
    if (!r) {
      UI.renderNotFound(container, { title: 'Không tìm thấy yêu cầu đổi lịch', backHref: 'reschedules.html', backLabel: 'Quay lại Đổi lịch' });
      return;
    }

    var conf = DS.checkRoomConflict({
      facilityId: r.facilityId,
      roomId: r.roomId,
      date: r.proposedDate,
      startTime: r.proposedStartTime,
      endTime: r.proposedEndTime,
      excludeBookingId: r.publicBookingId || r.bookingId,
      excludeCode: r.bookingCode
    });

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Chi tiết yêu cầu đổi lịch ' + UI.esc(r.code) + '</h1><p class="adm-page-sub">Đối chiếu lịch gốc, lịch đề xuất mới và kết quả kiểm tra xung đột phòng.</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="reschedules.html">← Quay lại danh sách</a>' +
          '<a class="adm-btn adm-btn--danger-outline" href="reschedule-delete.html?id=' + encodeURIComponent(r.id) + '">Xóa bản ghi</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-detail-layout">' +
        '<div class="adm-detail-stack">' +
          '<div class="adm-form-card">' +
            '<div class="adm-form-card__head"><h2 class="adm-form-card__title">So sánh lịch cũ &amp; lịch mới đề xuất</h2>' + UI.badge(r.status) + '</div>' +
            '<div class="adm-form-card__body">' +
              '<div class="adm-compare-grid">' +
                '<div class="adm-compare-box"><div style="font-size:0.72rem;font-weight:800;text-transform:uppercase;color:var(--adm-muted);margin-bottom:4px;">Lịch cũ (đang giữ)</div><strong>' + UI.formatDateVN(r.originalDate) + '</strong><div>' + UI.esc(r.originalStartTime + ' – ' + r.originalEndTime) + '</div></div>' +
                '<div class="adm-compare-box adm-compare-box--new"><div style="font-size:0.72rem;font-weight:800;text-transform:uppercase;color:var(--adm-blue);margin-bottom:4px;">Lịch mới đề xuất</div><strong>' + UI.formatDateVN(r.proposedDate) + '</strong><div>' + UI.esc(r.proposedStartTime + ' – ' + r.proposedEndTime) + '</div></div>' +
              '</div>' +
              '<dl class="adm-dl">' +
                '<div class="adm-dl__item"><dt>Mã lịch gốc</dt><dd><span class="adm-table__code">' + UI.esc(r.bookingCode) + '</span></dd></div>' +
                '<div class="adm-dl__item"><dt>Người yêu cầu</dt><dd>' + UI.esc(r.requesterName) + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Cơ sở</dt><dd>' + UI.esc(DS.getFacilityName(db, r.facilityId)) + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Phòng</dt><dd>' + UI.esc(DS.getRoomName(db, r.roomId)) + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Thời gian gửi yêu cầu</dt><dd>' + UI.formatDateTimeVN(r.requestedAt) + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Trạng thái phòng mới</dt><dd>' + (conf.ok ? '<span class="adm-badge adm-badge--success">Phòng trống hợp lệ</span>' : '<span class="adm-badge adm-badge--danger">Trùng lịch phòng</span>') + '</dd></div>' +
                '<div class="adm-dl__item adm-dl__item--full"><dt>Lý do đổi lịch</dt><dd>' + UI.esc(r.reason) + '</dd></div>' +
                '<div class="adm-dl__item adm-dl__item--full"><dt>Phản hồi của quản trị viên</dt><dd>' + UI.esc(r.adminNote || 'Chưa có phản hồi') + '</dd></div>' +
              '</dl>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<aside class="adm-action-panel">' +
          '<div class="adm-action-panel__head">Phê duyệt đề xuất đổi lịch</div>' +
          '<div class="adm-action-panel__body">' +
            '<div class="adm-alert ' + (conf.ok ? 'adm-alert--success' : 'adm-alert--danger') + '" style="margin-bottom:0;">' +
              (conf.ok ? 'Không phát hiện trùng khung giờ trên phòng này.' : UI.esc(conf.message)) +
            '</div>' +
            (r.status === 'PENDING_CHANGE'
              ? '<div class="adm-field"><label class="adm-label" for="rsNoteIn">Ghi chú / Lý do phản hồi</label><textarea id="rsNoteIn" class="adm-textarea" placeholder="Nhập ghi chú chấp nhận hoặc lý do từ chối..."></textarea><span class="adm-field-err" id="rsNoteErr"></span></div>' +
                '<button type="button" class="adm-btn adm-btn--success" id="rsApproveBtn">Chấp nhận đổi lịch</button>' +
                '<button type="button" class="adm-btn adm-btn--danger" id="rsRejectBtn">Từ chối đề xuất</button>'
              : '<div class="adm-alert adm-alert--info" style="margin-bottom:0;">Yêu cầu này đã được xử lý (' + UI.esc(r.status) + ').</div>') +
          '</div>' +
        '</aside>' +
      '</div>';

    var approveBtn = document.getElementById('rsApproveBtn');
    var rejectBtn = document.getElementById('rsRejectBtn');
    var noteIn = document.getElementById('rsNoteIn');
    var noteErr = document.getElementById('rsNoteErr');

    if (approveBtn) {
      approveBtn.addEventListener('click', function () {
        noteErr.textContent = '';
        var res = DS.processRescheduleRequest(r.id, 'APPROVED_CHANGE', noteIn.value.trim() || 'Đã chấp nhận đổi lịch');
        if (!res.ok) { noteErr.textContent = res.message; UI.toast(res.message, 'danger'); return; }
        UI.toast('Đã chấp nhận đổi lịch ' + r.bookingCode + ' (đã đồng bộ sang Lịch của tôi).', 'success');
        ctx.refresh();
      });
    }
    if (rejectBtn) {
      rejectBtn.addEventListener('click', function () {
        var reason = noteIn.value.trim();
        if (reason.length < 3) { noteErr.textContent = 'Vui lòng nhập lý do từ chối (tối thiểu 3 ký tự).'; noteIn.focus(); return; }
        DS.processRescheduleRequest(r.id, 'REJECTED_CHANGE', reason);
        UI.toast('Đã từ chối đề xuất đổi lịch ' + r.bookingCode + '.', 'info');
        ctx.refresh();
      });
    }
  }

  function renderRescheduleDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var r = db.rescheduleRequests.find(function (x) { return x.id === ctx.id; });
    if (!r) { UI.renderNotFound(container, { backHref: 'reschedules.html', backLabel: 'Quay lại Đổi lịch' }); return; }

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa yêu cầu đổi lịch',
      backHref: 'reschedules.html',
      heading: 'Xóa yêu cầu đổi lịch ' + r.code + '?',
      warning: 'Thao tác này chỉ xóa bản ghi đề xuất đổi lịch khỏi bảng quản trị, không xóa lịch đặt phòng gốc.',
      summary: [
        { label: 'Mã đề xuất / Mã gốc', value: r.code + ' (' + r.bookingCode + ')' },
        { label: 'Trạng thái', rawHtml: UI.badge(r.status) },
        { label: 'Người yêu cầu', value: r.requesterName },
        { label: 'Phòng / Cơ sở', value: DS.getRoomName(db, r.roomId) + ' • ' + DS.getFacilityName(db, r.facilityId) },
        { label: 'Lịch cũ → Lịch đề xuất', value: UI.formatDateVN(r.originalDate) + ' (' + r.originalStartTime + '–' + r.originalEndTime + ') → ' + UI.formatDateVN(r.proposedDate) + ' (' + r.proposedStartTime + '–' + r.proposedEndTime + ')', full: true }
      ],
      onConfirm: function () {
        DS.deleteItem('rescheduleRequests', r.id, { module: 'Đổi lịch', detail: 'Xóa yêu cầu đổi lịch ' + r.code });
        UI.go('reschedules.html', 'Đã xóa yêu cầu đổi lịch ' + r.code + '.', 'success');
      }
    });
  }

  /* ==========================================================================
     C. HỦY LỊCH: LIST / CREATE / DETAIL / DELETE
     ========================================================================== */
  function renderCancelList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var filtered = db.cancelRequests.filter(function (c) {
      if (cancelState.status !== 'all' && c.status !== cancelState.status) return false;
      if (cancelState.q) {
        var hay = (c.code + ' ' + c.bookingCode + ' ' + c.customerName + ' ' + c.reason).toLowerCase();
        if (hay.indexOf(cancelState.q.toLowerCase()) === -1) return false;
      }
      return true;
    });

    var pg = UI.paginate(filtered, cancelState.page, db.settings.defaultPageSize || 8);
    cancelState.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Quản lý Hủy lịch</h1><p class="adm-page-sub">Tiếp nhận và xác nhận yêu cầu hủy lịch, tự động giải phóng khung giờ phòng khi chấp thuận.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--primary" href="cancellation-create.html">+ Thêm yêu cầu hủy demo</a></div>' +
      '</div>' +
      renderBookingTabs('cancellations', db) +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="canSearchIn" placeholder="Tìm mã hủy, người đăng ký, lý do..." value="' + UI.esc(cancelState.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="canStatusFilter">' +
            '<option value="all">Tất cả trạng thái</option>' +
            '<option value="pending"' + (cancelState.status === 'pending' ? ' selected' : '') + '>Chờ xác nhận</option>' +
            '<option value="confirmed"' + (cancelState.status === 'confirmed' ? ' selected' : '') + '>Đã xác nhận hủy</option>' +
            '<option value="rejected"' + (cancelState.status === 'rejected' ? ' selected' : '') + '>Từ chối hủy</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Mã yêu cầu</th><th>Người đăng ký</th><th>Cơ sở &amp; Phòng</th><th>Ngày &amp; Giờ</th><th>Lý do hủy</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (c) {
              return (
                '<tr>' +
                  '<td><span class="adm-table__code">' + UI.esc(c.code) + '</span><span class="adm-table__sub">Gốc: ' + UI.esc(c.bookingCode) + '</span></td>' +
                  '<td><span class="adm-table__primary">' + UI.esc(c.customerName) + '</span><span class="adm-table__sub">' + UI.esc(c.phone || '—') + '</span></td>' +
                  '<td><span class="adm-table__primary">' + UI.esc(DS.getRoomName(db, c.roomId)) + '</span><span class="adm-table__sub">' + UI.esc(DS.getFacilityName(db, c.facilityId)) + '</span></td>' +
                  '<td>' + UI.formatDateVN(c.date) + '<span class="adm-table__sub">' + UI.esc(c.startTime + ' – ' + c.endTime) + '</span></td>' +
                  '<td style="max-width:210px;">' + UI.esc(c.reason) + '</td>' +
                  '<td>' + UI.badge(c.status) + '</td>' +
                  '<td><div class="adm-row-actions">' +
                    '<a class="adm-btn adm-btn--primary adm-btn--xs" href="cancellation-detail.html?id=' + encodeURIComponent(c.id) + '">Chi tiết &amp; Duyệt</a>' +
                    '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="cancellation-delete.html?id=' + encodeURIComponent(c.id) + '">Xóa</a>' +
                  '</div></td>' +
                '</tr>'
              );
            }).join('') : '<tr><td colspan="7"><div class="adm-empty"><div class="adm-empty__title">Không có yêu cầu hủy lịch</div></div></td></tr>') +
          '</tbody></table></div>' +
        UI.renderPaginationHtml(pg) +
      '</div>';

    UI.bindPagination(container, function (p) { cancelState.page = p; renderCancelList(container, ctx); });
    document.getElementById('canSearchIn').addEventListener('input', function (e) { cancelState.q = e.target.value; cancelState.page = 1; renderCancelList(container, ctx); });
    document.getElementById('canStatusFilter').addEventListener('change', function (e) { cancelState.status = e.target.value; cancelState.page = 1; renderCancelList(container, ctx); });
  }

  function renderCancelCreate(container) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Tạo yêu cầu hủy lịch demo</h1><p class="adm-page-sub">Tạo bản ghi yêu cầu hủy cho một lịch đặt phòng trong hệ thống.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="cancellations.html">← Quay lại Hủy lịch</a></div>' +
      '</div>' +
      '<form id="canCreateForm" class="adm-form-layout" novalidate>' +
        '<div id="canCreateErr" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin yêu cầu hủy lịch</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Chọn lịch đặt phòng <span class="adm-req">*</span></label><select class="adm-select" name="bookingId">' +
              db.roomBookings.map(function (b) {
                return '<option value="' + UI.esc(b.id) + '">' + UI.esc(b.code + ' — ' + b.customerName + ' (' + DS.getRoomName(db, b.roomId) + ')') + '</option>';
              }).join('') +
            '</select></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Lý do hủy lịch <span class="adm-req">*</span></label><textarea class="adm-textarea" name="reason" required placeholder="Nhập lý do hủy lịch..."></textarea></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span></span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="cancellations.html">Hủy bỏ</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary">Tạo yêu cầu hủy</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('canCreateForm');
    var errEl = document.getElementById('canCreateErr');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bk = db.roomBookings.find(function (x) { return x.id === form.bookingId.value; });
      if (!bk || form.reason.value.trim().length < 4) {
        errEl.textContent = 'Vui lòng chọn lịch và nhập lý do hủy tối thiểu 4 ký tự.';
        errEl.hidden = false;
        return;
      }
      DS.upsertCancelRequest(null, {
        bookingId: bk.id,
        bookingCode: bk.code,
        userId: bk.userId,
        customerName: bk.customerName,
        phone: bk.phone,
        facilityId: bk.facilityId,
        roomId: bk.roomId,
        date: bk.date,
        startTime: bk.startTime,
        endTime: bk.endTime,
        reason: form.reason.value.trim()
      });
      UI.go('cancellations.html', 'Đã thêm yêu cầu hủy lịch demo.', 'success');
    });
  }

  function renderCancelDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var c = db.cancelRequests.find(function (x) { return x.id === ctx.id; });
    if (!c) { UI.renderNotFound(container, { backHref: 'cancellations.html', backLabel: 'Quay lại Hủy lịch' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Chi tiết yêu cầu hủy lịch ' + UI.esc(c.code) + '</h1><p class="adm-page-sub">Xác nhận hủy sẽ tự động giải phóng khung giờ phòng tương ứng.</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="cancellations.html">← Quay lại danh sách</a>' +
          '<a class="adm-btn adm-btn--danger-outline" href="cancellation-delete.html?id=' + encodeURIComponent(c.id) + '">Xóa bản ghi</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-detail-layout">' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin yêu cầu hủy</h2>' + UI.badge(c.status) + '</div>' +
          '<div class="adm-form-card__body"><dl class="adm-dl">' +
            '<div class="adm-dl__item"><dt>Mã yêu cầu</dt><dd><span class="adm-table__code">' + UI.esc(c.code) + '</span></dd></div>' +
            '<div class="adm-dl__item"><dt>Mã đặt phòng gốc</dt><dd>' + UI.esc(c.bookingCode) + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Người đăng ký</dt><dd>' + UI.esc(c.customerName + ' • ' + (c.phone || '')) + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Cơ sở &amp; Phòng</dt><dd>' + UI.esc(DS.getRoomName(db, c.roomId) + ' (' + DS.getFacilityName(db, c.facilityId) + ')') + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Ngày &amp; Giờ</dt><dd>' + UI.formatDateVN(c.date) + ' • ' + UI.esc(c.startTime + ' – ' + c.endTime) + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Thời gian gửi</dt><dd>' + UI.formatDateTimeVN(c.requestedAt) + '</dd></div>' +
            '<div class="adm-dl__item adm-dl__item--full"><dt>Lý do hủy</dt><dd>' + UI.esc(c.reason) + '</dd></div>' +
            '<div class="adm-dl__item adm-dl__item--full"><dt>Ghi chú phản hồi</dt><dd>' + UI.esc(c.adminNote || '—') + '</dd></div>' +
          '</dl></div>' +
        '</div>' +
        '<aside class="adm-action-panel">' +
          '<div class="adm-action-panel__head">Xử lý yêu cầu hủy</div>' +
          '<div class="adm-action-panel__body">' +
            (c.status === 'pending'
              ? '<div class="adm-field"><label class="adm-label" for="canNoteIn">Ghi chú phản hồi</label><textarea id="canNoteIn" class="adm-textarea" placeholder="Nhập ghi chú xử lý..."></textarea><span class="adm-field-err" id="canNoteErr"></span></div>' +
                '<button type="button" class="adm-btn adm-btn--success" id="canApproveBtn">Xác nhận hủy &amp; giải phóng phòng</button>' +
                '<button type="button" class="adm-btn adm-btn--danger" id="canRejectBtn">Từ chối yêu cầu hủy</button>'
              : '<div class="adm-alert adm-alert--info" style="margin-bottom:0;">Yêu cầu hủy lịch này đã được xử lý.</div>') +
          '</div>' +
        '</aside>' +
      '</div>';

    var appBtn = document.getElementById('canApproveBtn');
    var rejBtn = document.getElementById('canRejectBtn');
    var noteIn = document.getElementById('canNoteIn');
    var noteErr = document.getElementById('canNoteErr');
    if (appBtn) {
      appBtn.addEventListener('click', function () {
        DS.upsertCancelRequest(c.id, { status: 'confirmed', adminNote: noteIn.value.trim() || 'Đã xác nhận hủy và giải phóng khung giờ' });
        UI.toast('Đã xác nhận hủy lịch ' + c.bookingCode + '.', 'success');
        ctx.refresh();
      });
    }
    if (rejBtn) {
      rejBtn.addEventListener('click', function () {
        if (noteIn.value.trim().length < 3) { noteErr.textContent = 'Vui lòng nhập lý do từ chối.'; noteIn.focus(); return; }
        DS.upsertCancelRequest(c.id, { status: 'rejected', adminNote: noteIn.value.trim() });
        UI.toast('Đã từ chối yêu cầu hủy lịch ' + c.code + '.', 'info');
        ctx.refresh();
      });
    }
  }

  function renderCancelDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var c = db.cancelRequests.find(function (x) { return x.id === ctx.id; });
    if (!c) { UI.renderNotFound(container, { backHref: 'cancellations.html', backLabel: 'Quay lại Hủy lịch' }); return; }

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa bản ghi hủy lịch',
      backHref: 'cancellations.html',
      heading: 'Xóa bản ghi hủy lịch ' + c.code + '?',
      summary: [
        { label: 'Mã hủy / Mã gốc', value: c.code + ' (' + c.bookingCode + ')' },
        { label: 'Người đăng ký', value: c.customerName },
        { label: 'Phòng', value: DS.getRoomName(db, c.roomId) },
        { label: 'Trạng thái', rawHtml: UI.badge(c.status) }
      ],
      onConfirm: function () {
        DS.deleteItem('cancelRequests', c.id, { module: 'Hủy lịch', detail: 'Xóa bản ghi hủy lịch ' + c.code });
        UI.go('cancellations.html', 'Đã xóa bản ghi hủy lịch ' + c.code + '.', 'success');
      }
    });
  }

  /* ==========================================================================
     D. LỊCH PHÒNG TRỰC QUAN
     ========================================================================== */
  function renderCalendar(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var roomsFiltered = db.rooms.filter(function (r) {
      if (calState.facilityId !== 'all' && r.facilityId !== calState.facilityId) return false;
      if (calState.roomId !== 'all' && r.id !== calState.roomId) return false;
      return true;
    });
    var pg = UI.paginate(roomsFiltered, calState.page, 4);
    calState.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Lịch phòng trực quan</h1><p class="adm-page-sub">Theo dõi tình trạng từng khung giờ (07:00 – 17:00) theo từng cơ sở và từng phòng CASIC.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--primary" href="booking-create.html?date=' + encodeURIComponent(calState.date) + '">+ Đặt phòng mới</a></div>' +
      '</div>' +
      renderBookingTabs('room-calendar', db) +
      '<div class="adm-card" style="margin-bottom:16px;">' +
        '<div class="adm-toolbar">' +
          '<input type="date" class="adm-input" style="max-width:190px;" id="calDateIn" value="' + UI.esc(calState.date) + '">' +
          '<select class="adm-filter-select" id="calFacSel">' +
            '<option value="all">Tất cả 05 cơ sở</option>' +
            db.facilities.map(function (f) {
              return '<option value="' + UI.esc(f.id) + '"' + (calState.facilityId === f.id ? ' selected' : '') + '>' + UI.esc(f.name) + '</option>';
            }).join('') +
          '</select>' +
          '<select class="adm-filter-select" id="calRoomSel">' +
            '<option value="all">Tất cả phòng</option>' +
            db.rooms.filter(function (r) { return calState.facilityId === 'all' || r.facilityId === calState.facilityId; }).map(function (r) {
              return '<option value="' + UI.esc(r.id) + '"' + (calState.roomId === r.id ? ' selected' : '') + '>' + UI.esc(r.name) + '</option>';
            }).join('') +
          '</select>' +
          '<div style="display:flex;gap:8px;align-items:center;margin-left:auto;font-size:0.75rem;">' +
            '<span class="adm-badge adm-badge--confirmed">Đã xác nhận</span>' +
            '<span class="adm-badge adm-badge--pending">Chờ xác nhận</span>' +
            '<span class="adm-badge adm-badge--neutral">Còn trống</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      (pg.items.length ? pg.items.map(function (rm) {
        var dayBookings = db.roomBookings.filter(function (b) {
          return b.roomId === rm.id && b.date === calState.date && (b.status === 'confirmed' || b.status === 'pending');
        });
        return (
          '<div class="adm-card" style="margin-bottom:14px;">' +
            '<div class="adm-card__head">' +
              '<div><h3 class="adm-card__title">' + UI.esc(rm.name) + '</h3><span class="adm-card__sub">' + UI.esc(DS.getFacilityName(db, rm.facilityId) + ' • ' + rm.capacityLabel) + '</span></div>' +
              '<div class="adm-row-actions">' + UI.badge(rm.status) + '<a class="adm-btn adm-btn--outline adm-btn--xs" href="room-detail.html?id=' + encodeURIComponent(rm.id) + '">Chi tiết phòng</a></div>' +
            '</div>' +
            '<div class="adm-card__body"><div class="adm-cal-grid">' +
              DS.OPERATING_SLOTS.map(function (sl) {
                var hit = dayBookings.find(function (b) { return sl.start < b.endTime && sl.end > b.startTime; });
                var cls = hit ? (hit.status === 'confirmed' ? ' adm-slot-card--confirmed' : ' adm-slot-card--pending') : '';
                if (hit) {
                  return '<a href="booking-detail.html?id=' + encodeURIComponent(hit.id) + '" class="adm-slot-card' + cls + '" style="text-decoration:none;display:block;">' +
                    '<div class="adm-slot-card__time">' + sl.start + ' – ' + sl.end + '</div>' +
                    '<div class="adm-slot-card__info"><strong>' + UI.esc(hit.code) + '</strong> • ' + UI.esc(hit.customerName) + '</div>' +
                  '</a>';
                }
                return '<a href="booking-create.html?facilityId=' + encodeURIComponent(rm.facilityId) + '&roomId=' + encodeURIComponent(rm.id) + '&date=' + encodeURIComponent(calState.date) + '&start=' + sl.start + '&end=' + sl.end + '" class="adm-slot-card" style="text-decoration:none;display:block;">' +
                  '<div class="adm-slot-card__time">' + sl.start + ' – ' + sl.end + '</div>' +
                  '<div class="adm-slot-card__info">Còn trống — Nhấn để đặt</div>' +
                '</a>';
              }).join('') +
            '</div></div>' +
          '</div>'
        );
      }).join('') : '<div class="adm-card"><div class="adm-empty"><div class="adm-empty__title">Không có phòng phù hợp với bộ lọc</div></div></div>') +
      (roomsFiltered.length > 4 ? '<div class="adm-card">' + UI.renderPaginationHtml(pg) + '</div>' : '');

    UI.bindPagination(container, function (p) {
      calState.page = p;
      renderCalendar(container, ctx);
      try { global.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) {}
    });
    document.getElementById('calDateIn').addEventListener('change', function (e) { calState.date = e.target.value; renderCalendar(container, ctx); });
    document.getElementById('calFacSel').addEventListener('change', function (e) { calState.facilityId = e.target.value; calState.roomId = 'all'; calState.page = 1; renderCalendar(container, ctx); });
    document.getElementById('calRoomSel').addEventListener('change', function (e) { calState.roomId = e.target.value; calState.page = 1; renderCalendar(container, ctx); });
  }

  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES.bookings = { render: renderBookingsList };
  global.CASIC_ADMIN_MODULES['booking-create'] = { render: function (c, ctx) { renderBookingFormPage(c, ctx, false); } };
  global.CASIC_ADMIN_MODULES['booking-edit'] = { render: function (c, ctx) { renderBookingFormPage(c, ctx, true); } };
  global.CASIC_ADMIN_MODULES['booking-detail'] = { render: renderBookingDetail };
  global.CASIC_ADMIN_MODULES['booking-delete'] = { render: renderBookingDelete };

  global.CASIC_ADMIN_MODULES.reschedules = { render: renderRescheduleList };
  global.CASIC_ADMIN_MODULES['reschedule-create'] = { render: renderRescheduleCreate };
  global.CASIC_ADMIN_MODULES['reschedule-detail'] = { render: renderRescheduleDetail };
  global.CASIC_ADMIN_MODULES['reschedule-delete'] = { render: renderRescheduleDelete };

  global.CASIC_ADMIN_MODULES.cancellations = { render: renderCancelList };
  global.CASIC_ADMIN_MODULES['cancellation-create'] = { render: renderCancelCreate };
  global.CASIC_ADMIN_MODULES['cancellation-detail'] = { render: renderCancelDetail };
  global.CASIC_ADMIN_MODULES['cancellation-delete'] = { render: renderCancelDelete };

  global.CASIC_ADMIN_MODULES['room-calendar'] = { render: renderCalendar };
})(window);
