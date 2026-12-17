/* ============================================================================
   CASIC ADMIN — MODULE 8: QUẢN LÝ CƠ SỞ VẬT CHẤT & PHÒNG HỌP (PURE MPA)
   File: admin/modules/facilities.js
   10 Standalone Pages (ZERO MODALS):
   - Cơ sở: facilities, facility-create, facility-edit, facility-detail, facility-delete
   - Phòng: rooms, room-create, room-edit, room-detail, room-delete
   Protection rule: NEVER delete a room referenced by bookings -> soft deactivate!
   ============================================================================ */

(function (global) {
  'use strict';

  var facState = { q: '', status: 'all' };
  var rmState = { q: '', facilityId: 'all', status: 'all', page: 1 };

  function renderFacTabs(activeKey, db) {
    return (
      '<div class="adm-tabs">' +
        '<a class="adm-tab' + (activeKey === 'facilities' ? ' is-active' : '') + '" href="facilities.html" style="text-decoration:none;">Danh sách 05 Cơ sở <span class="adm-tab__count">' + db.facilities.length + '</span></a>' +
        '<a class="adm-tab' + (activeKey === 'rooms' ? ' is-active' : '') + '" href="rooms.html" style="text-decoration:none;">Quản lý Phòng &amp; Không gian <span class="adm-tab__count">' + db.rooms.length + '</span></a>' +
      '</div>'
    );
  }

  /* ======================== FACILITIES (05 CƠ SỞ) ======================== */
  function renderFacilitiesList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var filtered = db.facilities.filter(function (f) {
      if (facState.status !== 'all' && f.status !== facState.status) return false;
      if (facState.q) {
        var hay = (f.code + ' ' + f.name + ' ' + f.address + ' ' + f.description).toLowerCase();
        if (hay.indexOf(facState.q.toLowerCase()) === -1) return false;
      }
      return true;
    });

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Danh sách Cơ sở CASIC</h1><p class="adm-page-sub">Khởi tạo đúng 05 cơ sở chính thức của CASIC TP. Cần Thơ — cho phép cập nhật khi thông tin thực tế thay đổi.</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="rooms.html">Quản lý 15 phòng</a>' +
          '<a class="adm-btn adm-btn--primary" href="facility-create.html">+ Thêm cơ sở mới</a>' +
        '</div>' +
      '</div>' +
      renderFacTabs('facilities', db) +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="facSearchIn" placeholder="Tìm mã cơ sở, tên cơ sở, địa chỉ..." value="' + UI.esc(facState.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="facStatusFilter">' +
            '<option value="all">Tất cả trạng thái</option>' +
            '<option value="active"' + (facState.status === 'active' ? ' selected' : '') + '>Đang hoạt động</option>' +
            '<option value="inactive"' + (facState.status === 'inactive' ? ' selected' : '') + '>Ngừng hoạt động</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Ảnh</th><th>Mã &amp; Tên cơ sở</th><th>Địa chỉ</th><th>Số phòng</th><th>Giờ hoạt động</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (filtered.length ? filtered.map(function (f) {
              var rmCnt = db.rooms.filter(function (r) { return r.facilityId === f.id; }).length;
              return '<tr>' +
                '<td><img class="adm-table__thumb" src="' + UI.esc(UI.imgUrl(f.image)) + '"' + UI.mediaKeyAttr(f) + ' alt=""></td>' +
                '<td><span class="adm-table__code">' + UI.esc(f.code) + '</span><span class="adm-table__primary" style="margin-top:4px;">' + UI.esc(f.name) + '</span></td>' +
                '<td style="max-width:250px;">' + UI.esc(f.address) + '</td>' +
                '<td><strong>' + rmCnt + ' phòng</strong></td>' +
                '<td>' + UI.esc(f.operatingHours || '07:00 – 17:00') + '</td>' +
                '<td>' + UI.badge(f.status) + '</td>' +
                '<td><div class="adm-row-actions">' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="facility-detail.html?id=' + encodeURIComponent(f.id) + '">Chi tiết</a>' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="facility-edit.html?id=' + encodeURIComponent(f.id) + '">Sửa</a>' +
                  '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="facility-delete.html?id=' + encodeURIComponent(f.id) + '">Xóa</a>' +
                '</div></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="7"><div class="adm-empty"><div class="adm-empty__title">Không tìm thấy cơ sở phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +
      '</div>';

    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
    document.getElementById('facSearchIn').addEventListener('input', function (e) { facState.q = e.target.value; renderFacilitiesList(container, ctx); });
    document.getElementById('facStatusFilter').addEventListener('change', function (e) { facState.status = e.target.value; renderFacilitiesList(container, ctx); });
  }

  function renderFacilityForm(container, ctx, isEdit) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var f = isEdit ? db.facilities.find(function (x) { return x.id === ctx.id; }) : null;
    if (isEdit && !f) { UI.renderNotFound(container, { backHref: 'facilities.html', backLabel: 'Quay lại Cơ sở' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + (isEdit ? ('Chỉnh sửa cơ sở ' + UI.esc(f.name)) : 'Thêm mới cơ sở CASIC') + '</h1><p class="adm-page-sub">Cập nhật thông tin tên, mã cơ sở, địa chỉ, hình ảnh và giờ hoạt động.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="facilities.html">← Quay lại Cơ sở</a></div>' +
      '</div>' +
      '<form id="facFormPage" class="adm-form-layout" novalidate>' +
        '<div id="facFormErr" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">1. Thông tin cơ sở CASIC</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Mã cơ sở <span class="adm-req">*</span></label><input class="adm-input" name="code" required value="' + UI.esc(f ? f.code : ('CS-0' + (db.facilities.length + 1))) + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Trạng thái</label><select class="adm-select" name="status">' +
              '<option value="active"' + (!f || f.status === 'active' ? ' selected' : '') + '>Đang hoạt động</option>' +
              '<option value="inactive"' + (f && f.status === 'inactive' ? ' selected' : '') + '>Ngừng hoạt động</option>' +
            '</select></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Tên cơ sở <span class="adm-req">*</span></label><input class="adm-input" name="name" required value="' + UI.esc(f ? f.name : '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Địa chỉ chính thức <span class="adm-req">*</span></label><input class="adm-input" name="address" required value="' + UI.esc(f ? f.address : '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Giờ hoạt động</label><input class="adm-input" name="operatingHours" value="' + UI.esc(f ? f.operatingHours : '07:00 – 17:00 (Thứ 2 – Thứ 6)') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Mô tả chức năng &amp; Thông tin cơ sở</label><div id="facWordEditorHost"></div></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><div><h2 class="adm-form-card__title">2. Hình ảnh đại diện cơ sở</h2><span class="adm-form-card__sub">Tải ảnh từ máy tính (Upload) hoặc lấy đường dẫn (URL)</span></div></div>' +
          '<div class="adm-form-card__body"><div id="facImageUploaderHost"></div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span></span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="' + (isEdit ? ('facility-detail.html?id=' + encodeURIComponent(f.id)) : 'facilities.html') + '">Hủy bỏ</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary" id="facSubmitBtn">' + (isEdit ? 'Lưu thay đổi' : 'Thêm cơ sở') + '</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('facFormPage');
    var errEl = document.getElementById('facFormErr');
    var submitBtn = document.getElementById('facSubmitBtn');
    var facEditor = global.CASIC_WORD_EDITOR
      ? global.CASIC_WORD_EDITOR.mount(document.getElementById('facWordEditorHost'), {
          initialHtml: f ? (f.descriptionHtml || f.description || '') : '',
          compact: true,
          placeholder: 'Soạn mô tả chức năng, không gian và tiện ích của cơ sở CASIC...',
          autosaveKey: 'fac_' + (f ? f.id : 'new'),
          previewTitleGetter: function () { return form && form.name ? form.name.value.trim() : ''; }
        })
      : null;
    var uploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(document.getElementById('facImageUploaderHost'), {
      baseDir: 'hubs',
      entityLabel: 'hình ảnh cơ sở',
      initialImage: f ? (f.image || '') : '',
      initialMediaKey: f ? (f.imageMediaKey || (String(f.image || '').indexOf('idb:') === 0 ? f.image : '')) : '',
      initialMeta: f ? (f.imageMeta || null) : null,
      getTitleHint: function () { return form.name ? form.name.value.trim() : ''; }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errEl.hidden = true;
      var payload = {
        code: form.code.value.trim(),
        name: form.name.value.trim(),
        address: form.address.value.trim(),
        operatingHours: form.operatingHours.value.trim() || '07:00 – 17:00 (Thứ 2 – Thứ 6)',
        description: facEditor ? facEditor.getPlainText() : '',
        descriptionHtml: facEditor ? facEditor.getHtml() : '',
        status: form.status.value
      };
      if (!payload.code || !payload.name || !payload.address) {
        errEl.textContent = 'Vui lòng nhập đầy đủ Mã cơ sở, Tên cơ sở và Địa chỉ.';
        errEl.hidden = false;
        return;
      }
      submitBtn.disabled = true;
      uploader.commit().then(function (imgRes) {
        payload.image = imgRes.image || 'image/hubs/05-casic-complex.png';
        payload.imageMediaKey = imgRes.imageMediaKey || '';
        payload.imageTargetPath = imgRes.imageTargetPath || payload.image;
        payload.imageMeta = imgRes.imageMeta || null;
        DS.upsertItem('facilities', isEdit ? f.id : null, payload, { module: 'Cơ sở vật chất', prefix: 'fac', detail: (isEdit ? 'Cập nhật cơ sở ' : 'Thêm cơ sở ') + payload.name });
        if (facEditor) facEditor.markSaved();
        UI.go('facilities.html', isEdit ? 'Đã cập nhật cơ sở.' : 'Đã thêm cơ sở mới.', 'success');
      }).catch(function (err) {
        submitBtn.disabled = false;
        errEl.textContent = (err && err.message) || 'Không thể xử lý hình ảnh cơ sở.';
        errEl.hidden = false;
      });
    });
  }

  function renderFacilityDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var f = db.facilities.find(function (x) { return x.id === ctx.id; });
    if (!f) { UI.renderNotFound(container, { backHref: 'facilities.html', backLabel: 'Quay lại Cơ sở' }); return; }

    var ownedRooms = db.rooms.filter(function (r) { return r.facilityId === f.id; });

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + UI.esc(f.name) + '</h1><p class="adm-page-sub">' + UI.esc(f.code + ' • ' + f.address) + '</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="facilities.html">← Quay lại Cơ sở</a>' +
          '<a class="adm-btn adm-btn--primary" href="facility-edit.html?id=' + encodeURIComponent(f.id) + '">Chỉnh sửa</a>' +
          '<a class="adm-btn adm-btn--danger-outline" href="facility-delete.html?id=' + encodeURIComponent(f.id) + '">Xóa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-detail-layout">' +
        '<div class="adm-detail-stack">' +
          '<div class="adm-form-card">' +
            '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin chi tiết cơ sở</h2>' + UI.badge(f.status) + '</div>' +
            '<div class="adm-form-card__body">' +
              '<img src="' + UI.esc(UI.imgUrl(f.image)) + '"' + UI.mediaKeyAttr(f) + ' alt="" style="width:100%;max-height:260px;object-fit:cover;border-radius:12px;border:1px solid var(--adm-border);margin-bottom:14px;">' +
              '<dl class="adm-dl">' +
                '<div class="adm-dl__item"><dt>Mã cơ sở</dt><dd><span class="adm-table__code">' + UI.esc(f.code) + '</span></dd></div>' +
                '<div class="adm-dl__item"><dt>Số phòng trực thuộc</dt><dd>' + ownedRooms.length + ' phòng</dd></div>' +
                '<div class="adm-dl__item adm-dl__item--full"><dt>Địa chỉ chính thức</dt><dd>' + UI.esc(f.address) + '</dd></div>' +
                '<div class="adm-dl__item adm-dl__item--full"><dt>Giờ hoạt động</dt><dd>' + UI.esc(f.operatingHours || '07:00 – 17:00') + '</dd></div>' +
                '<div class="adm-dl__item adm-dl__item--full"><dt>Mô tả</dt><dd>' + UI.esc(f.description || '—') + '</dd></div>' +
              '</dl>' +
            '</div>' +
          '</div>' +
          '<div class="adm-form-card">' +
            '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Danh sách phòng trực thuộc (' + ownedRooms.length + ')</h2><a class="adm-btn adm-btn--gold adm-btn--xs" href="room-create.html?facilityId=' + encodeURIComponent(f.id) + '">+ Thêm phòng tại cơ sở này</a></div>' +
            '<div class="adm-table-wrap"><table class="adm-table" style="min-width:500px;"><thead><tr><th>Mã</th><th>Tên phòng</th><th>Sức chứa</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>' +
              (ownedRooms.length ? ownedRooms.map(function (r) {
                return '<tr><td><span class="adm-table__code">' + UI.esc(r.code) + '</span></td><td><strong>' + UI.esc(r.name) + '</strong></td><td>' + UI.esc(r.capacityLabel) + '</td><td>' + UI.badge(r.status) + '</td><td><a class="adm-btn adm-btn--outline adm-btn--xs" href="room-detail.html?id=' + encodeURIComponent(r.id) + '">Xem phòng</a></td></tr>';
              }).join('') : '<tr><td colspan="5"><div class="adm-empty">Chưa có phòng trực thuộc.</div></td></tr>') +
            '</tbody></table></div>' +
          '</div>' +
        '</div>' +
        '<aside class="adm-action-panel">' +
          '<div class="adm-action-panel__head">Điều hành cơ sở</div>' +
          '<div class="adm-action-panel__body">' +
            '<a class="adm-btn adm-btn--primary" href="facility-edit.html?id=' + encodeURIComponent(f.id) + '">Chỉnh sửa thông tin</a>' +
            '<button type="button" class="adm-btn adm-btn--gold" id="facToggleStatusBtn">' + (f.status === 'active' ? 'Chuyển sang Ngừng hoạt động' : 'Kích hoạt hoạt động lại') + '</button>' +
            '<a class="adm-btn adm-btn--danger-outline" href="facility-delete.html?id=' + encodeURIComponent(f.id) + '">Xóa cơ sở</a>' +
          '</div>' +
        '</aside>' +
      '</div>';

    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
    document.getElementById('facToggleStatusBtn').addEventListener('click', function () {
      var next = f.status === 'active' ? 'inactive' : 'active';
      DS.upsertItem('facilities', f.id, { status: next }, { module: 'Cơ sở vật chất', detail: 'Đổi trạng thái cơ sở ' + f.name + ' -> ' + next });
      UI.toast('Đã cập nhật trạng thái cơ sở ' + f.name + '.', 'success');
      ctx.refresh();
    });
  }

  function renderFacilityDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var f = db.facilities.find(function (x) { return x.id === ctx.id; });
    if (!f) { UI.renderNotFound(container, { backHref: 'facilities.html', backLabel: 'Quay lại Cơ sở' }); return; }

    var ownedRooms = db.rooms.filter(function (r) { return r.facilityId === f.id; }).length;
    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa cơ sở CASIC',
      backHref: 'facilities.html',
      heading: 'Xóa cơ sở "' + f.name + '"?',
      blockMessage: ownedRooms > 0 ? ('Cơ sở này đang quản lý ' + ownedRooms + ' phòng trực thuộc. Không được phép xóa khi còn phòng liên kết — hãy chuyển sang trạng thái Ngừng hoạt động.') : '',
      summary: [
        { label: 'Mã cơ sở', value: f.code },
        { label: 'Trạng thái', rawHtml: UI.badge(f.status) },
        { label: 'Tên cơ sở', value: f.name },
        { label: 'Số phòng trực thuộc', value: ownedRooms + ' phòng' },
        { label: 'Địa chỉ', value: f.address, full: true }
      ],
      altActionHtml: ownedRooms > 0 ? '<button type="button" class="adm-btn adm-btn--gold" id="facDeactInstead">Chuyển sang Ngừng hoạt động</button>' : '',
      onMount: function () {
        var btn = document.getElementById('facDeactInstead');
        if (btn) {
          btn.addEventListener('click', function () {
            DS.upsertItem('facilities', f.id, { status: 'inactive' }, { module: 'Cơ sở vật chất', detail: 'Chuyển ngừng hoạt động cơ sở ' + f.name });
            UI.go('facilities.html', 'Đã chuyển cơ sở ' + f.name + ' sang trạng thái Ngừng hoạt động.', 'info');
          });
        }
      },
      onConfirm: function () {
        var res = DS.deleteItem('facilities', f.id, { module: 'Cơ sở vật chất', detail: 'Xóa cơ sở ' + f.name });
        if (!res.ok) { UI.toast(res.message, 'danger'); return; }
        UI.go('facilities.html', 'Đã xóa cơ sở ' + f.name + '.', 'success');
      }
    });
  }

  /* ======================== ROOMS (15 PHÒNG) ======================== */
  function renderRoomsList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var filtered = db.rooms.filter(function (r) {
      if (rmState.facilityId !== 'all' && r.facilityId !== rmState.facilityId) return false;
      if (rmState.status !== 'all' && r.status !== rmState.status) return false;
      if (rmState.q) {
        var hay = (r.code + ' ' + r.name + ' ' + r.category + ' ' + DS.getFacilityName(db, r.facilityId)).toLowerCase();
        if (hay.indexOf(rmState.q.toLowerCase()) === -1) return false;
      }
      return true;
    });
    var pg = UI.paginate(filtered, rmState.page, db.settings.defaultPageSize || 8);
    rmState.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Quản lý Phòng &amp; Không gian</h1><p class="adm-page-sub">Quản lý danh mục 15 phòng thuộc 05 cơ sở CASIC. Phòng đang có lịch đặt tham chiếu được bảo vệ — chuyển sang Ngừng hoạt động thay vì xóa.</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="facilities.html">Danh sách 05 cơ sở</a>' +
          '<a class="adm-btn adm-btn--primary" href="room-create.html">+ Thêm phòng mới</a>' +
        '</div>' +
      '</div>' +
      renderFacTabs('rooms', db) +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="rmSearchIn" placeholder="Tìm mã phòng, tên phòng, loại..." value="' + UI.esc(rmState.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="rmFacFilter">' +
            '<option value="all">Tất cả 05 cơ sở</option>' +
            db.facilities.map(function (f) { return '<option value="' + UI.esc(f.id) + '"' + (rmState.facilityId === f.id ? ' selected' : '') + '>' + UI.esc(f.name) + '</option>'; }).join('') +
          '</select>' +
          '<select class="adm-filter-select" id="rmStatusFilter">' +
            '<option value="all">Tất cả trạng thái</option>' +
            '<option value="active"' + (rmState.status === 'active' ? ' selected' : '') + '>Đang hoạt động</option>' +
            '<option value="hidden"' + (rmState.status === 'hidden' ? ' selected' : '') + '>Đang ẩn</option>' +
            '<option value="inactive"' + (rmState.status === 'inactive' ? ' selected' : '') + '>Ngừng hoạt động</option>' +
            '<option value="maintenance"' + (rmState.status === 'maintenance' ? ' selected' : '') + '>Bảo trì</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Ảnh</th><th>Mã &amp; Tên phòng</th><th>Cơ sở</th><th>Sức chứa</th><th>Lượt đặt</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (r) {
              var bkCnt = db.roomBookings.filter(function (b) { return b.roomId === r.id; }).length;
              return '<tr>' +
                '<td><img class="adm-table__thumb" src="' + UI.esc(UI.imgUrl(r.image)) + '"' + UI.mediaKeyAttr(r) + ' alt=""></td>' +
                '<td><span class="adm-table__code">' + UI.esc(r.code) + '</span><span class="adm-table__primary" style="margin-top:4px;">' + UI.esc(r.name) + '</span><span class="adm-table__sub">' + UI.esc(r.category) + ' • ' + (r.equipment || []).length + ' thiết bị</span></td>' +
                '<td>' + UI.esc(DS.getFacilityName(db, r.facilityId)) + '</td>' +
                '<td>' + UI.esc(r.capacityLabel) + '</td>' +
                '<td><strong>' + bkCnt + ' lượt</strong></td>' +
                '<td>' + UI.badge(r.status) + '</td>' +
                '<td><div class="adm-row-actions">' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="room-detail.html?id=' + encodeURIComponent(r.id) + '">Chi tiết &amp; Lịch sử</a>' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="room-edit.html?id=' + encodeURIComponent(r.id) + '">Sửa</a>' +
                  '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="room-delete.html?id=' + encodeURIComponent(r.id) + '">Xóa</a>' +
                '</div></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="7"><div class="adm-empty"><div class="adm-empty__title">Không tìm thấy phòng phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +
        UI.renderPaginationHtml(pg) +
      '</div>';

    UI.bindPagination(container, function (p) { rmState.page = p; renderRoomsList(container, ctx); });
    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
    document.getElementById('rmSearchIn').addEventListener('input', function (e) { rmState.q = e.target.value; rmState.page = 1; renderRoomsList(container, ctx); });
    document.getElementById('rmFacFilter').addEventListener('change', function (e) { rmState.facilityId = e.target.value; rmState.page = 1; renderRoomsList(container, ctx); });
    document.getElementById('rmStatusFilter').addEventListener('change', function (e) { rmState.status = e.target.value; rmState.page = 1; renderRoomsList(container, ctx); });
  }

  function renderRoomForm(container, ctx, isEdit) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var r = isEdit ? db.rooms.find(function (x) { return x.id === ctx.id; }) : null;
    if (isEdit && !r) { UI.renderNotFound(container, { backHref: 'rooms.html', backLabel: 'Quay lại Quản lý phòng' }); return; }
    var presetFac = UI.getQueryParam('facilityId') || (r && r.facilityId) || (db.facilities[0] ? db.facilities[0].id : '');

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + (isEdit ? ('Chỉnh sửa phòng ' + UI.esc(r.name)) : 'Thêm phòng / không gian mới') + '</h1><p class="adm-page-sub">Khai báo tên phòng, cơ sở trực thuộc, sức chứa, danh sách thiết bị và trạng thái hoạt động.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="rooms.html">← Quay lại Quản lý phòng</a></div>' +
      '</div>' +
      '<form id="rmFormPage" class="adm-form-layout" novalidate>' +
        '<div id="rmFormErr" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin phòng &amp; thiết bị</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Mã phòng <span class="adm-req">*</span></label><input class="adm-input" name="code" required value="' + UI.esc(r ? r.code : ('PH-' + String(db.rooms.length + 1).padStart(2, '0'))) + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Cơ sở trực thuộc <span class="adm-req">*</span></label><select class="adm-select" name="facilityId">' +
              db.facilities.map(function (f) { return '<option value="' + UI.esc(f.id) + '"' + (f.id === presetFac ? ' selected' : '') + '>' + UI.esc(f.name) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Tên phòng / không gian <span class="adm-req">*</span></label><input class="adm-input" name="name" required value="' + UI.esc(r ? r.name : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Loại không gian</label><input class="adm-input" name="category" value="' + UI.esc(r ? r.category : 'Phòng họp') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Sức chứa tối đa (người)</label><input class="adm-input" type="number" min="1" name="capacity" value="' + UI.esc(r ? r.capacity : 20) + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Nhãn sức chứa hiển thị</label><input class="adm-input" name="capacityLabel" value="' + UI.esc(r ? r.capacityLabel : '10 – 20 người') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Trạng thái</label><select class="adm-select" name="status">' +
              '<option value="active"' + (!r || r.status === 'active' ? ' selected' : '') + '>Đang hoạt động (Cho phép đặt phòng)</option>' +
              '<option value="hidden"' + (r && r.status === 'hidden' ? ' selected' : '') + '>Đang ẩn (Ẩn khỏi trang Đặt lịch)</option>' +
              '<option value="inactive"' + (r && r.status === 'inactive' ? ' selected' : '') + '>Ngừng hoạt động (Khóa đặt phòng)</option>' +
              '<option value="maintenance"' + (r && r.status === 'maintenance' ? ' selected' : '') + '>Bảo trì (Tạm ngưng đặt phòng)</option>' +
            '</select></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Thông tin sử dụng / Chi phí tham khảo</label><input class="adm-input" name="priceInfo" placeholder="VD: Hỗ trợ miễn phí startup ươm tạo / Liên hệ CASIC" value="' + UI.esc(r ? (r.priceInfo || '') : 'Liên hệ CASIC để xác nhận chính sách hỗ trợ sử dụng') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Danh sách thiết bị (mỗi thiết bị một dòng hoặc cách nhau bằng dấu phẩy)</label><textarea class="adm-textarea" name="equipment">' + UI.esc(r && Array.isArray(r.equipment) ? r.equipment.join('\n') : '') + '</textarea></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Mô tả công năng</label><textarea class="adm-textarea" name="description">' + UI.esc(r ? r.description : '') + '</textarea></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><div><h2 class="adm-form-card__title">Hình ảnh đại diện phòng</h2><span class="adm-form-card__sub">Tải ảnh trực tiếp từ máy tính (kéo thả hoặc chọn tệp JPG, JPEG, PNG, WEBP)</span></div></div>' +
          '<div class="adm-form-card__body"><div id="rmImageUploaderHost"></div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span class="adm-field-hint">Mọi thay đổi sức chứa, ảnh và trạng thái sẽ đồng bộ trực tiếp sang trang Đặt lịch &amp; Chi tiết phòng.</span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="' + (isEdit ? ('room-detail.html?id=' + encodeURIComponent(r.id)) : 'rooms.html') + '">Hủy bỏ</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary" id="rmFormSubmitBtn">' + (isEdit ? 'Lưu thay đổi' : 'Thêm phòng') + '</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('rmFormPage');
    var errEl = document.getElementById('rmFormErr');
    var submitBtn = document.getElementById('rmFormSubmitBtn');
    var uploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(document.getElementById('rmImageUploaderHost'), {
      baseDir: 'rooms',
      entityLabel: 'hình ảnh phòng',
      initialImage: r ? (r.image || '') : '',
      initialMediaKey: r ? (r.imageMediaKey || (String(r.image || '').indexOf('idb:') === 0 ? r.image : '')) : '',
      initialMeta: r ? (r.imageMeta || null) : null,
      getTitleHint: function () { return form.name ? form.name.value.trim() : ''; }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errEl.hidden = true;
      var eq = form.equipment.value.split(/[\n,]+/).map(function (s) { return s.trim(); }).filter(Boolean);
      var basePayload = {
        code: form.code.value.trim(),
        facilityId: form.facilityId.value,
        name: form.name.value.trim(),
        category: form.category.value.trim() || 'Phòng họp',
        capacity: parseInt(form.capacity.value, 10) || 20,
        capacityLabel: form.capacityLabel.value.trim() || (form.capacity.value + ' người'),
        priceInfo: form.priceInfo.value.trim() || 'Liên hệ CASIC để xác nhận chính sách hỗ trợ sử dụng',
        status: form.status.value,
        equipment: eq,
        description: form.description.value.trim()
      };
      if (!basePayload.code || !basePayload.name) {
        errEl.textContent = 'Vui lòng nhập đầy đủ Mã phòng và Tên phòng.';
        errEl.hidden = false;
        return;
      }
      if (submitBtn) submitBtn.disabled = true;
      uploader.commit().then(function (imgRes) {
        var payload = Object.assign({}, basePayload, {
          image: imgRes.image || 'image/hubs/05-casic-complex.png',
          imageMediaKey: imgRes.imageMediaKey || '',
          imageTargetPath: imgRes.imageTargetPath || imgRes.image || '',
          imageMeta: imgRes.imageMeta || null
        });
        DS.upsertItem('rooms', isEdit ? r.id : null, payload, { module: 'Quản lý phòng', prefix: 'rm', detail: (isEdit ? 'Cập nhật phòng ' : 'Thêm phòng ') + payload.name });
        UI.go('rooms.html', isEdit ? 'Đã cập nhật thông tin phòng.' : 'Đã thêm phòng mới.', 'success');
      }).catch(function (err) {
        if (submitBtn) submitBtn.disabled = false;
        errEl.textContent = (err && err.message) || 'Không thể xử lý hình ảnh phòng.';
        errEl.hidden = false;
      });
    });
  }

  function renderRoomDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var r = db.rooms.find(function (x) { return x.id === ctx.id; });
    if (!r) { UI.renderNotFound(container, { backHref: 'rooms.html', backLabel: 'Quay lại Quản lý phòng' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + UI.esc(r.name) + '</h1><p class="adm-page-sub">' + UI.esc(r.code + ' • ' + DS.getFacilityName(db, r.facilityId)) + '</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="rooms.html">← Quay lại Quản lý phòng</a>' +
          '<a class="adm-btn adm-btn--primary" href="room-edit.html?id=' + encodeURIComponent(r.id) + '">Chỉnh sửa</a>' +
          '<a class="adm-btn adm-btn--danger-outline" href="room-delete.html?id=' + encodeURIComponent(r.id) + '">Xóa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-detail-layout">' +
        '<div class="adm-detail-stack">' +
          '<div class="adm-form-card">' +
            '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin phòng &amp; Thiết bị</h2>' + UI.badge(r.status) + '</div>' +
            '<div class="adm-form-card__body">' +
              '<img src="' + UI.esc(UI.imgUrl(r.image)) + '"' + UI.mediaKeyAttr(r) + ' alt="" style="width:100%;max-height:260px;object-fit:cover;border-radius:12px;border:1px solid var(--adm-border);margin-bottom:14px;">' +
              '<dl class="adm-dl">' +
                '<div class="adm-dl__item"><dt>Mã phòng</dt><dd><span class="adm-table__code">' + UI.esc(r.code) + '</span></dd></div>' +
                '<div class="adm-dl__item"><dt>Cơ sở</dt><dd><a href="facility-detail.html?id=' + encodeURIComponent(r.facilityId) + '">' + UI.esc(DS.getFacilityName(db, r.facilityId)) + '</a></dd></div>' +
                '<div class="adm-dl__item"><dt>Loại không gian</dt><dd>' + UI.esc(r.category) + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Sức chứa</dt><dd>' + UI.esc(r.capacityLabel) + '</dd></div>' +
                '<div class="adm-dl__item adm-dl__item--full"><dt>Thông tin sử dụng / Chi phí</dt><dd>' + UI.esc(r.priceInfo || 'Liên hệ CASIC để xác nhận chính sách hỗ trợ sử dụng') + '</dd></div>' +
                '<div class="adm-dl__item adm-dl__item--full"><dt>Thiết bị hỗ trợ</dt><dd>' + ((r.equipment || []).length ? r.equipment.map(function (eq) { return '<span class="adm-badge adm-badge--neutral" style="margin:2px 4px 2px 0;">' + UI.esc(eq) + '</span>'; }).join('') : '—') + '</dd></div>' +
                '<div class="adm-dl__item adm-dl__item--full"><dt>Mô tả công năng</dt><dd>' + UI.esc(r.description || '—') + '</dd></div>' +
              '</dl>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<aside class="adm-action-panel">' +
          '<div class="adm-action-panel__head">Quản trị trạng thái phòng</div>' +
          '<div class="adm-action-panel__body">' +
            '<a class="adm-btn adm-btn--primary" href="room-edit.html?id=' + encodeURIComponent(r.id) + '">Chỉnh sửa thông tin</a>' +
            '<button type="button" class="adm-btn adm-btn--gold" id="rmToggleStatusBtn">' + (r.status === 'active' ? 'Chuyển Ngừng hoạt động' : 'Mở hoạt động trở lại') + '</button>' +
            '<a class="adm-btn adm-btn--outline" href="booking-create.html?facilityId=' + encodeURIComponent(r.facilityId) + '&roomId=' + encodeURIComponent(r.id) + '">+ Đặt lịch phòng này</a>' +
            '<a class="adm-btn adm-btn--danger-outline" href="room-delete.html?id=' + encodeURIComponent(r.id) + '">Xóa phòng</a>' +
          '</div>' +
        '</aside>' +
      '</div>';

    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
    document.getElementById('rmToggleStatusBtn').addEventListener('click', function () {
      var next = r.status === 'active' ? 'inactive' : 'active';
      DS.upsertItem('rooms', r.id, { status: next }, { module: 'Quản lý phòng', detail: 'Đổi trạng thái phòng ' + r.name + ' -> ' + next });
      UI.toast('Đã cập nhật trạng thái phòng ' + r.name + '.', 'success');
      ctx.refresh();
    });
  }

  function renderRoomDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var r = db.rooms.find(function (x) { return x.id === ctx.id; });
    if (!r) { UI.renderNotFound(container, { backHref: 'rooms.html', backLabel: 'Quay lại Quản lý phòng' }); return; }

    var refCount = db.roomBookings.filter(function (b) { return b.roomId === r.id; }).length;
    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa phòng',
      backHref: 'rooms.html',
      heading: 'Xóa phòng "' + r.name + '"?',
      blockMessage: refCount > 0 ? ('Không thể xóa phòng "' + r.name + '" vì đang có ' + refCount + ' lịch đặt phòng tham chiếu. Vui lòng chuyển sang trạng thái "Ngừng hoạt động" để bảo toàn lịch sử.') : '',
      summary: [
        { label: 'Mã phòng', value: r.code },
        { label: 'Trạng thái', rawHtml: UI.badge(r.status) },
        { label: 'Tên phòng', value: r.name },
        { label: 'Cơ sở', value: DS.getFacilityName(db, r.facilityId) },
        { label: 'Số lịch đặt tham chiếu', value: refCount + ' lượt đặt phòng', full: true }
      ],
      altActionHtml: refCount > 0 ? '<button type="button" class="adm-btn adm-btn--gold" id="rmDeactInstead">Chuyển sang Ngừng hoạt động</button>' : '',
      onMount: function () {
        var btn = document.getElementById('rmDeactInstead');
        if (btn) {
          btn.addEventListener('click', function () {
            DS.upsertItem('rooms', r.id, { status: 'inactive' }, { module: 'Quản lý phòng', detail: 'Chuyển ngừng hoạt động phòng ' + r.name });
            UI.go('rooms.html', 'Đã chuyển phòng "' + r.name + '" sang trạng thái Ngừng hoạt động.', 'info');
          });
        }
      },
      onConfirm: function () {
        var res = DS.deleteItem('rooms', r.id, { module: 'Quản lý phòng', detail: 'Xóa phòng ' + r.name });
        if (!res.ok) { UI.toast(res.message, 'danger'); return; }
        UI.go('rooms.html', 'Đã xóa phòng ' + r.name + '.', 'success');
      }
    });
  }

  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES.facilities = { render: renderFacilitiesList };
  global.CASIC_ADMIN_MODULES['facility-create'] = { render: function (c, ctx) { renderFacilityForm(c, ctx, false); } };
  global.CASIC_ADMIN_MODULES['facility-edit'] = { render: function (c, ctx) { renderFacilityForm(c, ctx, true); } };
  global.CASIC_ADMIN_MODULES['facility-detail'] = { render: renderFacilityDetail };
  global.CASIC_ADMIN_MODULES['facility-delete'] = { render: renderFacilityDelete };

  global.CASIC_ADMIN_MODULES.rooms = { render: renderRoomsList };
  global.CASIC_ADMIN_MODULES['room-create'] = { render: function (c, ctx) { renderRoomForm(c, ctx, false); } };
  global.CASIC_ADMIN_MODULES['room-edit'] = { render: function (c, ctx) { renderRoomForm(c, ctx, true); } };
  global.CASIC_ADMIN_MODULES['room-detail'] = { render: renderRoomDetail };
  global.CASIC_ADMIN_MODULES['room-delete'] = { render: renderRoomDelete };
})(window);
