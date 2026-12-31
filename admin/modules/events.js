/* ============================================================================
   CASIC ADMIN — MODULES 5 & 6: QUẢN LÝ SỰ KIỆN & ĐĂNG KÝ THAM GIA (PURE MPA)
   File: admin/modules/events.js
   10 Standalone Pages (ZERO MODALS):
   - Sự kiện: events, event-create, event-edit, event-detail, event-delete
   - Đăng ký: event-registrations, event-registration-create,
              event-registration-edit, event-registration-detail, event-registration-delete
   ============================================================================ */

(function (global) {
  'use strict';

  var evState = { q: '', status: 'all', page: 1 };
  var regState = { q: '', eventId: 'all', status: 'all', page: 1 };

  function renderEventTabs(activeKey, db) {
    return (
      '<div class="adm-tabs">' +
        '<a class="adm-tab' + (activeKey === 'events' ? ' is-active' : '') + '" href="events.html" style="text-decoration:none;">Danh sách Sự kiện <span class="adm-tab__count">' + db.events.length + '</span></a>' +
        '<a class="adm-tab' + (activeKey === 'event-registrations' ? ' is-active' : '') + '" href="event-registrations.html" style="text-decoration:none;">Đăng ký tham gia &amp; Điểm danh <span class="adm-tab__count">' + db.eventRegistrations.length + '</span></a>' +
      '</div>'
    );
  }

  /* ======================== EVENTS CRUD ======================== */
  function renderEventsList(container, ctx) {
    if (global.CASIC_EVENT_STORE && typeof global.CASIC_EVENT_STORE.syncExpiredEvents === 'function') {
      global.CASIC_EVENT_STORE.syncExpiredEvents({ silent: true });
    }
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var filtered = db.events.filter(function (e) {
      if (evState.status !== 'all' && e.status !== evState.status) return false;
      if (evState.q) {
        var hay = (e.code + ' ' + e.title + ' ' + e.location + ' ' + e.category).toLowerCase();
        if (hay.indexOf(evState.q.toLowerCase()) === -1) return false;
      }
      return true;
    });
    var pg = UI.paginate(filtered, evState.page, db.settings.defaultPageSize || 8);
    evState.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Quản lý Sự kiện</h1><p class="adm-page-sub">Quản lý danh mục sự kiện, thời gian, địa điểm, sức chứa và theo dõi số lượng đại biểu đăng ký.</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="event-registrations.html">Danh sách đăng ký (' + db.eventRegistrations.length + ')</a>' +
          '<a class="adm-btn adm-btn--primary" href="event-create.html">+ Tạo sự kiện mới</a>' +
        '</div>' +
      '</div>' +
      renderEventTabs('events', db) +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="evSearchIn" placeholder="Tìm mã sự kiện, tiêu đề, địa điểm..." value="' + UI.esc(evState.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="evStatusFilter">' +
            '<option value="all">Tất cả trạng thái</option>' +
            '<option value="upcoming"' + (evState.status === 'upcoming' ? ' selected' : '') + '>Sắp diễn ra</option>' +
            '<option value="ongoing"' + (evState.status === 'ongoing' ? ' selected' : '') + '>Đang diễn ra</option>' +
            '<option value="ended"' + (evState.status === 'ended' ? ' selected' : '') + '>Đã kết thúc</option>' +
            '<option value="hidden"' + (evState.status === 'hidden' ? ' selected' : '') + '>Đang ẩn</option>' +
            '<option value="inactive"' + (evState.status === 'inactive' ? ' selected' : '') + '>Ngừng hoạt động</option>' +
            '<option value="archived"' + (evState.status === 'archived' ? ' selected' : '') + '>Đã lưu trữ</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Ảnh</th><th>Sự kiện</th><th>Thời gian &amp; Địa điểm</th><th>Đăng ký / Sức chứa</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (ev) {
              var regs = db.eventRegistrations.filter(function (r) { return r.eventId === ev.id && r.status !== 'canceled'; }).length;
              return '<tr>' +
                '<td><img class="adm-table__thumb" src="' + UI.esc(UI.imgUrl(ev.image)) + '"' + UI.mediaKeyAttr(ev) + ' alt=""></td>' +
                '<td><span class="adm-table__code">' + UI.esc(ev.code) + '</span><span class="adm-table__primary" style="margin-top:4px;">' + UI.esc(ev.title) + '</span><span class="adm-table__sub">' + UI.esc(ev.category) + '</span></td>' +
                '<td><strong>' + UI.formatDateVN(ev.date) + '</strong> (' + UI.esc(ev.time) + ')<span class="adm-table__sub">' + UI.esc(ev.location) + '</span></td>' +
                '<td><strong>' + regs + '</strong> / ' + UI.esc(ev.capacity) + ' người</td>' +
                '<td>' + UI.badge(ev.status) + '</td>' +
                '<td><div class="adm-row-actions">' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="event-detail.html?id=' + encodeURIComponent(ev.id) + '">Chi tiết</a>' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="event-edit.html?id=' + encodeURIComponent(ev.id) + '">Sửa</a>' +
                  '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="event-delete.html?id=' + encodeURIComponent(ev.id) + '">Xóa</a>' +
                '</div></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="6"><div class="adm-empty"><div class="adm-empty__title">Không có sự kiện phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +
        UI.renderPaginationHtml(pg) +
      '</div>';

    UI.bindPagination(container, function (p) { evState.page = p; renderEventsList(container, ctx); });
    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
    document.getElementById('evSearchIn').addEventListener('input', function (e) { evState.q = e.target.value; evState.page = 1; renderEventsList(container, ctx); });
    document.getElementById('evStatusFilter').addEventListener('change', function (e) { evState.status = e.target.value; evState.page = 1; renderEventsList(container, ctx); });
  }

  function buildTime24Options(selectedVal) {
    var cur = String(selectedVal || '').trim();
    var opts = [];
    for (var h = 0; h <= 24; h++) {
      var mins = (h === 24) ? [0] : [0, 15, 30, 45];
      for (var i = 0; i < mins.length; i++) {
        opts.push(String(h).padStart(2, '0') + ':' + String(mins[i]).padStart(2, '0'));
      }
    }
    if (cur && opts.indexOf(cur) === -1) opts.unshift(cur);
    return opts.map(function (t) {
      return '<option value="' + t + '"' + (t === cur ? ' selected' : '') + '>' + t + '</option>';
    }).join('');
  }

  function renderEventForm(container, ctx, isEdit) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var ev = isEdit ? db.events.find(function (x) { return x.id === ctx.id; }) : null;
    if (isEdit && !ev) { UI.renderNotFound(container, { backHref: 'events.html', backLabel: 'Quay lại Sự kiện' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + (isEdit ? ('Chỉnh sửa sự kiện ' + UI.esc(ev.code)) : 'Tạo sự kiện mới') + '</h1><p class="adm-page-sub">Khai báo thông tin chi tiết, hình ảnh, thời gian và sức chứa của sự kiện CASIC.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="events.html">← Quay lại Sự kiện</a></div>' +
      '</div>' +
      '<form id="evFormPage" class="adm-form-layout adm-event-editor-layout" novalidate>' +
        '<div id="evFormErr" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><div><h2 class="adm-form-card__title">1. Thông tin chung</h2><span class="adm-form-card__sub">Tên sự kiện, phân loại và trạng thái công bố</span></div></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Tên sự kiện <span class="adm-req">*</span></label><input class="adm-input" name="title" id="evTitleInput" required value="' + UI.esc(ev ? ev.title : '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Mô tả ngắn cho banner <span class="adm-req">*</span></label><textarea class="adm-textarea" name="shortDescription" rows="3" maxlength="220" placeholder="Mô tả ngắn, hấp dẫn hiển thị trên banner và danh sách sự kiện..." required>' + UI.esc(ev ? (ev.shortDescription || ev.summary || '') : '') + '</textarea><span class="adm-field-hint">Tối đa 220 ký tự. Trường này sẽ hiển thị đẹp trên banner trang sự kiện.</span></div>' +
            '<div class="adm-field"><label class="adm-label">Danh mục</label><input class="adm-input" name="category" value="' + UI.esc(ev ? ev.category : 'Hội thảo chuyên đề') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Trạng thái</label><select class="adm-select" name="status">' +
              '<option value="upcoming"' + (!ev || ev.status === 'upcoming' ? ' selected' : '') + '>Sắp diễn ra (Hiển thị công khai)</option>' +
              '<option value="ongoing"' + (ev && ev.status === 'ongoing' ? ' selected' : '') + '>Đang diễn ra (Hiển thị công khai)</option>' +
              '<option value="ended"' + (ev && ev.status === 'ended' ? ' selected' : '') + '>Đã kết thúc</option>' +
              '<option value="hidden"' + (ev && ev.status === 'hidden' ? ' selected' : '') + '>Đang ẩn (Không hiển thị trên Website)</option>' +
              '<option value="inactive"' + (ev && ev.status === 'inactive' ? ' selected' : '') + '>Ngừng hoạt động (Khóa đăng ký)</option>' +
              '<option value="archived"' + (ev && ev.status === 'archived' ? ' selected' : '') + '>Lưu trữ</option>' +
            '</select></div>' +
            '<div class="adm-field adm-field--full"><label style="display:inline-flex;align-items:center;gap:8px;font-size:0.86rem;font-weight:600;color:var(--adm-navy);cursor:pointer;">' +
              '<input type="checkbox" name="isFeatured" value="1"' + (!ev || ev.isFeatured !== false ? ' checked' : '') + '> Hiển thị trong mục Sự kiện nổi bật (Events Spotlight) trên Website CASIC' +
            '</label></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><div><h2 class="adm-form-card__title">2. Hình ảnh sự kiện</h2><span class="adm-form-card__sub">Tải ảnh trực tiếp từ máy tính (kéo thả hoặc chọn tệp JPG, JPEG, PNG, WEBP)</span></div></div>' +
          '<div class="adm-form-card__body"><div id="evImageUploaderHost"></div></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><div><h2 class="adm-form-card__title">3. Thời gian, Địa điểm &amp; Sức chứa</h2><span class="adm-form-card__sub">Lịch tổ chức, quy mô đại biểu và nội dung giới thiệu</span></div></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Ngày bắt đầu <span class="adm-req">*</span></label><input class="adm-input" type="date" name="date" required value="' + UI.esc(ev ? ev.date : new Date().toISOString().slice(0, 10)) + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Ngày kết thúc <span class="adm-req">*</span></label><input class="adm-input" type="date" name="endDate" required value="' + UI.esc(ev ? (ev.endDate || ev.date) : new Date().toISOString().slice(0, 10)) + '"><span class="adm-field-hint">Tự động chuyển sang Đã kết thúc sau ngày/giờ kết thúc</span></div>' +
            '<div class="adm-field"><label class="adm-label">Giờ bắt đầu (00:00 – 24:00)</label><select class="adm-select" name="startTime">' + buildTime24Options(ev ? (ev.startTime || '08:00') : '08:00') + '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Giờ kết thúc (00:00 – 24:00)</label><select class="adm-select" name="endTime">' + buildTime24Options(ev ? (ev.endTime || '17:00') : '17:00') + '</select></div>' +
            '<div class="adm-field adm-field--full"><label style="display:inline-flex;align-items:center;gap:8px;font-size:0.86rem;font-weight:600;color:var(--adm-navy);cursor:pointer;"><input type="checkbox" name="isMultiDay" value="1"' + (ev && (ev.isMultiDay || (ev.endDate && ev.endDate !== ev.date)) ? ' checked' : '') + '> Sự kiện diễn ra nhiều ngày</label></div>' +
            '<div class="adm-field"><label class="adm-label">Địa điểm <span class="adm-req">*</span></label><input class="adm-input" name="location" required value="' + UI.esc(ev ? ev.location : 'CASIC Complex Hub, P. Vị Tân') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Sức chứa tối đa</label><input class="adm-input" type="number" min="10" name="capacity" value="' + UI.esc(ev ? ev.capacity : 100) + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Mô tả &amp; Nội dung chi tiết sự kiện</label><div id="evWordEditorHost"></div></div>' +
          '</div></div>' +
        '</div>' +
          '<div class="adm-form-card">' +
            '<div class="adm-form-card__head"><div><h2 class="adm-form-card__title">F. LỊCH TRÌNH CHƯƠNG TRÌNH</h2><span class="adm-form-card__sub">Quản lý thời gian và các hoạt động diễn ra trong từng ngày của sự kiện.</span></div></div>' +
            '<div class="adm-form-card__body"><div id="evScheduleManagerHost"></div></div>' +
          '</div>' +
        '<div class="adm-form-footer">' +
          '<span class="adm-field-hint">Hình ảnh sau khi lưu sẽ tự động đồng bộ trên Danh sách, Chi tiết sự kiện và Cổng thông tin CASIC (cùng trình duyệt).</span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="' + (isEdit ? ('event-detail.html?id=' + encodeURIComponent(ev.id)) : 'events.html') + '">Hủy bỏ</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary" id="evFormSubmitBtn">' + (isEdit ? 'Lưu thay đổi' : 'Tạo sự kiện') + '</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('evFormPage');
    var errEl = document.getElementById('evFormErr');
    var submitBtn = document.getElementById('evFormSubmitBtn');
    var evEditor = global.CASIC_WORD_EDITOR
      ? global.CASIC_WORD_EDITOR.mount(document.getElementById('evWordEditorHost'), {
          initialHtml: ev ? (ev.descriptionHtml || ev.description || '') : '',
          compact: true,
          placeholder: 'Soạn giới thiệu sự kiện, chương trình, diễn giả và hướng dẫn tham gia...',
          autosaveKey: 'ev_' + (ev ? ev.id : 'new'),
          previewTitleGetter: function () { return form && form.title ? form.title.value.trim() : ''; }
        })
      : null;
    var uploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(document.getElementById('evImageUploaderHost'), {
      initialImage: ev ? (ev.image || '') : '',
      initialMediaKey: ev ? (ev.imageMediaKey || (String(ev.image || '').indexOf('idb:') === 0 ? ev.image : '')) : '',
      initialMeta: ev ? (ev.imageMeta || null) : null,
      getTitleHint: function () { return form.title ? form.title.value.trim() : ''; }
    });
    var scheduleHost = document.getElementById('evScheduleManagerHost');
    var scheduleOpts = {
      initialDays: ev ? ev.scheduleDays : null,
      eventDate: ev ? ev.date : form.date.value
    };
    var scheduleManager = global.CASIC_EVENT_SCHEDULE_MANAGER
      ? global.CASIC_EVENT_SCHEDULE_MANAGER.mount(scheduleHost, scheduleOpts)
      : null;

    if (!scheduleManager && scheduleHost) {
      scheduleHost.innerHTML = '<div style="padding:12px;color:#64748B;font-size:0.86rem;">Đang tải trình quản lý Lịch trình chương trình theo từng ngày...</div>';
      var schedScript = document.createElement('script');
      schedScript.src = 'components/event-schedule-manager.js?v=20261230a';
      schedScript.onload = function () {
        if (global.CASIC_EVENT_SCHEDULE_MANAGER && document.body.contains(scheduleHost)) {
          scheduleManager = global.CASIC_EVENT_SCHEDULE_MANAGER.mount(scheduleHost, scheduleOpts);
        }
      };
      document.body.appendChild(schedScript);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errEl.hidden = true;
      if (scheduleManager && !scheduleManager.validate()) {
        errEl.textContent = 'Vui lòng hoàn tất Ngày tổ chức và các trường bắt buộc trong Lịch trình chương trình.';
        errEl.hidden = false;
        var scheduleEl = document.getElementById('evScheduleManagerHost');
        if (scheduleEl) scheduleEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      var basePayload = {
        title: form.title.value.trim(),
        shortDescription: form.shortDescription ? form.shortDescription.value.trim() : '',
        category: form.category.value.trim() || 'Sự kiện CASIC',
        date: form.date.value,
        endDate: (form.endDate && form.endDate.value) ? form.endDate.value : form.date.value,
        startTime: form.startTime ? form.startTime.value : '08:00',
        endTime: form.endTime ? form.endTime.value : '11:30',
        time: ((form.startTime ? form.startTime.value : '08:00') + ' – ' + (form.endTime ? form.endTime.value : '11:30')),
        isMultiDay: Boolean(form.isMultiDay && form.isMultiDay.checked),
        location: form.location.value.trim(),
        capacity: parseInt(form.capacity.value, 10) || 100,
        status: form.status.value,
        isFeatured: Boolean(form.isFeatured && form.isFeatured.checked),
        description: evEditor ? evEditor.getPlainText() : '',
        descriptionHtml: evEditor ? evEditor.getHtml() : ''
      };
      if (!basePayload.title || !basePayload.shortDescription || !basePayload.date || !basePayload.location) {
        errEl.textContent = 'Vui lòng nhập Tên sự kiện, Mô tả ngắn cho banner, Ngày bắt đầu và Địa điểm.';
        errEl.hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (basePayload.endDate < basePayload.date) {
        errEl.textContent = 'Ngày kết thúc không được nhỏ hơn Ngày bắt đầu sự kiện.';
        errEl.hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (
        (basePayload.status === 'upcoming' || basePayload.status === 'ongoing') &&
        global.CASIC_EVENT_STORE &&
        typeof global.CASIC_EVENT_STORE.isEventExpired === 'function' &&
        global.CASIC_EVENT_STORE.isEventExpired(basePayload)
      ) {
        basePayload.status = 'ended';
      }

      if (submitBtn) submitBtn.disabled = true;
      uploader.commit().then(function (imgResult) {
        var payload = Object.assign({}, basePayload, {
          image: imgResult.image || '',
          imageMediaKey: imgResult.imageMediaKey || '',
          imageTargetPath: imgResult.imageTargetPath || imgResult.image || '',
          imageMeta: imgResult.imageMeta || null,
          scheduleDays: scheduleManager ? scheduleManager.getDays() : []
        });
        if (!isEdit) {
          payload.code = 'SK-2026-' + String(db.events.length + 1).padStart(2, '0');
          payload.slug = (global.CASIC_MEDIA_STORE ? global.CASIC_MEDIA_STORE.stripVietnamese(payload.title) : ('su-kien-' + Date.now()));
        }
        DS.upsertItem('events', isEdit ? ev.id : null, payload, {
          module: 'Quản lý sự kiện',
          prefix: 'evt',
          detail: (isEdit ? 'Cập nhật sự kiện ' : 'Tạo sự kiện ') + payload.title
        });
        if (evEditor) evEditor.markSaved();
        UI.go('events.html', isEdit ? 'Đã cập nhật sự kiện và hình ảnh.' : 'Đã tạo sự kiện mới thành công.', 'success');
      }).catch(function (err) {
        if (submitBtn) submitBtn.disabled = false;
        errEl.textContent = (err && err.message) || 'Không thể xử lý hình ảnh sự kiện. Vui lòng thử lại.';
        errEl.hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  function renderEventDetail(container, ctx) {
    if (global.CASIC_EVENT_STORE && typeof global.CASIC_EVENT_STORE.syncExpiredEvents === 'function') {
      global.CASIC_EVENT_STORE.syncExpiredEvents({ silent: true });
    }
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var ev = db.events.find(function (x) { return x.id === ctx.id; });
    if (!ev) { UI.renderNotFound(container, { backHref: 'events.html', backLabel: 'Quay lại Sự kiện' }); return; }

    var regs = db.eventRegistrations.filter(function (r) { return r.eventId === ev.id; });
    var checkedIn = regs.filter(function (r) { return r.attendance === 'checked_in'; }).length;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + UI.esc(ev.title) + '</h1><p class="adm-page-sub">' + UI.esc(ev.code + ' • ' + ev.category) + '</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="events.html">← Quay lại danh sách</a>' +
          '<a class="adm-btn adm-btn--primary" href="event-edit.html?id=' + encodeURIComponent(ev.id) + '">Chỉnh sửa</a>' +
          '<a class="adm-btn adm-btn--danger-outline" href="event-delete.html?id=' + encodeURIComponent(ev.id) + '">Xóa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-detail-layout">' +
        '<div class="adm-detail-stack">' +
          '<div class="adm-form-card">' +
            '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin sự kiện</h2>' + UI.badge(ev.status) + '</div>' +
            '<div class="adm-form-card__body">' +
              '<img id="evDetailHeroImg" src="' + UI.esc(UI.imgUrl(ev.image)) + '"' + UI.mediaKeyAttr(ev) + ' alt="' + UI.esc(ev.title) + '" style="width:100%;max-height:320px;object-fit:contain;background:var(--adm-surface-alt);border-radius:12px;border:1px solid var(--adm-border);margin-bottom:14px;">' +
              (ev.imageTargetPath ? '<div style="margin-bottom:12px;font-size:0.78rem;color:var(--adm-muted);">Đường dẫn ảnh: <code>' + UI.esc(ev.imageTargetPath) + '</code>' + (ev.imageMeta && ev.imageMeta.storageMode === 'browser_indexeddb_temp' ? ' <span class="adm-badge adm-badge--teal" style="margin-left:6px;">Lưu tạm IndexedDB</span>' : '') + '</div>' : '') +
              '<dl class="adm-dl">' +
                '<div class="adm-dl__item"><dt>Mã sự kiện</dt><dd><span class="adm-table__code">' + UI.esc(ev.code) + '</span></dd></div>' +
                '<div class="adm-dl__item"><dt>Danh mục</dt><dd>' + UI.esc(ev.category) + '</dd></div>' +
                '<div class="adm-dl__item adm-dl__item--full"><dt>Thời gian</dt><dd>' + UI.formatDateVN(ev.date) + (ev.endDate && ev.endDate !== ev.date ? ' đến ' + UI.formatDateVN(ev.endDate) : '') + ' • ' + UI.esc(ev.time || ((ev.startTime || '08:00') + ' – ' + (ev.endTime || '11:30'))) + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Địa điểm</dt><dd>' + UI.esc(ev.location) + '</dd></div>' +
                '<div class="adm-dl__item"><dt>Sức chứa</dt><dd>' + UI.esc(ev.capacity) + ' đại biểu</dd></div>' +
                '<div class="adm-dl__item"><dt>Đăng ký / Điểm danh</dt><dd>' + regs.length + ' đăng ký • ' + checkedIn + ' đã điểm danh</dd></div>' +
                '<div class="adm-dl__item adm-dl__item--full"><dt>Mô tả ngắn banner</dt><dd>' + UI.esc(ev.shortDescription || ev.summary || '—') + '</dd></div>' +
                '<div class="adm-dl__item adm-dl__item--full"><dt>Mô tả chi tiết</dt><dd>' + UI.esc(ev.description || '—') + '</dd></div>' +
              '</dl>' +
            '</div>' +
          '</div>' +
          '<div class="adm-form-card">' +
            '<div class="adm-form-card__head">' +
              '<h2 class="adm-form-card__title">Đại biểu đăng ký sự kiện này (' + regs.length + ')</h2>' +
              '<div class="adm-row-actions">' +
                '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" id="evExportBtn">Xuất Excel (.csv)</button>' +
                '<a class="adm-btn adm-btn--gold adm-btn--xs" href="event-registration-create.html?eventId=' + encodeURIComponent(ev.id) + '">+ Thêm đại biểu</a>' +
              '</div>' +
            '</div>' +
            '<div class="adm-table-wrap"><table class="adm-table" style="min-width:520px;">' +
              '<thead><tr><th>Mã</th><th>Họ tên &amp; Email</th><th>Xác nhận</th><th>Điểm danh</th><th>Thao tác</th></tr></thead>' +
              '<tbody>' +
                (regs.length ? regs.map(function (r) {
                  return '<tr>' +
                    '<td><span class="adm-table__code">' + UI.esc(r.code) + '</span></td>' +
                    '<td><span class="adm-table__primary">' + UI.esc(r.fullName) + '</span><span class="adm-table__sub">' + UI.esc(r.email + ' • ' + r.phone) + '</span></td>' +
                    '<td>' + UI.badge(r.status) + '</td>' +
                    '<td>' + UI.badge(r.attendance) + '</td>' +
                    '<td><a class="adm-btn adm-btn--outline adm-btn--xs" href="event-registration-detail.html?id=' + encodeURIComponent(r.id) + '">Chi tiết</a></td>' +
                  '</tr>';
                }).join('') : '<tr><td colspan="5"><div class="adm-empty">Chưa có đại biểu đăng ký sự kiện này.</div></td></tr>') +
              '</tbody></table></div>' +
          '</div>' +
        '</div>' +
        '<aside class="adm-action-panel">' +
          '<div class="adm-action-panel__head">Thao tác nhanh sự kiện</div>' +
          '<div class="adm-action-panel__body">' +
            '<a class="adm-btn adm-btn--primary" href="event-edit.html?id=' + encodeURIComponent(ev.id) + '">Chỉnh sửa thông tin</a>' +
            '<button type="button" class="adm-btn adm-btn--outline" id="evQuickHideBtn">' + (ev.status === 'hidden' ? 'Hiển thị lại trên Website' : 'Ẩn sự kiện khỏi Website') + '</button>' +
            '<button type="button" class="adm-btn adm-btn--outline" id="evQuickDeactBtn">' + (ev.status === 'inactive' ? 'Mở hoạt động lại' : 'Ngừng hoạt động sự kiện') + '</button>' +
            '<a class="adm-btn adm-btn--gold" href="event-registration-create.html?eventId=' + encodeURIComponent(ev.id) + '">+ Thêm đại biểu tham gia</a>' +
            '<a class="adm-btn adm-btn--danger-outline" href="event-delete.html?id=' + encodeURIComponent(ev.id) + '">Xóa sự kiện</a>' +
          '</div>' +
        '</aside>' +
      '</div>';

    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
    var quickHide = document.getElementById('evQuickHideBtn');
    if (quickHide) {
      quickHide.addEventListener('click', function () {
        var next = ev.status === 'hidden' ? 'upcoming' : 'hidden';
        DS.upsertItem('events', ev.id, { status: next }, { module: 'Quản lý sự kiện', detail: 'Đổi trạng thái sự kiện ' + ev.code + ' -> ' + next });
        UI.toast(next === 'hidden' ? 'Đã ẩn sự kiện khỏi Website.' : 'Đã hiển thị lại sự kiện trên Website.', 'success');
        ctx.refresh();
      });
    }
    var quickDeact = document.getElementById('evQuickDeactBtn');
    if (quickDeact) {
      quickDeact.addEventListener('click', function () {
        var next = ev.status === 'inactive' ? 'upcoming' : 'inactive';
        DS.upsertItem('events', ev.id, { status: next }, { module: 'Quản lý sự kiện', detail: 'Đổi trạng thái sự kiện ' + ev.code + ' -> ' + next });
        UI.toast(next === 'inactive' ? 'Đã ngừng hoạt động sự kiện (khóa đăng ký mới).' : 'Đã kích hoạt lại sự kiện.', 'success');
        ctx.refresh();
      });
    }
    document.getElementById('evExportBtn').addEventListener('click', function () {
      UI.exportToExcelCsv(
        'danh-sach-' + ev.code.toLowerCase(),
        ['Mã ĐK', 'Họ tên', 'Email', 'Điện thoại', 'Đơn vị', 'Trạng thái', 'Điểm danh'],
        regs.map(function (r) { return [r.code, r.fullName, r.email, r.phone, r.unit || '', r.status, r.attendance]; })
      );
    });
  }

  function renderEventDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var ev = db.events.find(function (x) { return x.id === ctx.id; });
    if (!ev) { UI.renderNotFound(container, { backHref: 'events.html', backLabel: 'Quay lại Sự kiện' }); return; }
    var evSlugLower = String(ev.slug || '').toLowerCase();
    var regCount = db.eventRegistrations.filter(function (r) {
      return r && (r.eventId === ev.id || (evSlugLower && String(r.eventSlug || '').toLowerCase() === evSlugLower));
    }).length;

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa sự kiện',
      backHref: 'events.html',
      heading: 'Xóa sự kiện "' + ev.title + '"?',
      blockMessage: regCount > 0 ? ('Không thể xóa sự kiện "' + ev.title + '" vì đã có ' + regCount + ' lượt người đăng ký tham gia. Theo quy tắc bảo toàn lịch sử, vui lòng chọn "Ẩn sự kiện" hoặc "Ngừng hoạt động".') : '',
      warning: regCount === 0 ? 'Sự kiện chưa có người đăng ký nên có thể xóa vĩnh viễn khỏi hệ thống.' : '',
      summary: [
        { label: 'Mã sự kiện', value: ev.code },
        { label: 'Trạng thái', rawHtml: UI.badge(ev.status) },
        { label: 'Thời gian', value: UI.formatDateVN(ev.date) + ' (' + (ev.time || ev.timeRange || '') + ')' },
        { label: 'Địa điểm', value: ev.location },
        { label: 'Số lượt đăng ký liên quan', value: regCount + ' đại biểu', full: true }
      ],
      altActionHtml:
        '<button type="button" class="adm-btn adm-btn--gold" id="evHideInsteadBtn">Ẩn sự kiện khỏi Website</button>' +
        '<button type="button" class="adm-btn adm-btn--outline" id="evDeactInsteadBtn">Ngừng hoạt động</button>',
      onMount: function () {
        var hideBtn = document.getElementById('evHideInsteadBtn');
        if (hideBtn) {
          hideBtn.addEventListener('click', function () {
            DS.upsertItem('events', ev.id, { status: 'hidden' }, { module: 'Quản lý sự kiện', detail: 'Ẩn sự kiện ' + ev.code });
            UI.go('events.html', 'Đã ẩn sự kiện "' + ev.title + '" khỏi Website (lịch sử đăng ký được bảo toàn).', 'info');
          });
        }
        var deactBtn = document.getElementById('evDeactInsteadBtn');
        if (deactBtn) {
          deactBtn.addEventListener('click', function () {
            DS.upsertItem('events', ev.id, { status: 'inactive' }, { module: 'Quản lý sự kiện', detail: 'Ngừng hoạt động sự kiện ' + ev.code });
            UI.go('events.html', 'Đã chuyển sự kiện sang trạng thái Ngừng hoạt động.', 'info');
          });
        }
      },
      onConfirm: function () {
        var res = DS.deleteItem('events', ev.id, { module: 'Quản lý sự kiện', detail: 'Xóa sự kiện ' + ev.code });
        if (!res.ok) { UI.toast(res.message, 'danger'); return; }
        UI.go('events.html', 'Đã xóa sự kiện ' + ev.code + '.', 'success');
      }
    });
  }

  /* ======================== EVENT REGISTRATIONS CRUD ======================== */
  function renderRegsList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var urlEv = UI.getQueryParam('eventId');
    if (urlEv && regState.eventId === 'all') regState.eventId = urlEv;

    var filtered = db.eventRegistrations.filter(function (r) {
      if (regState.eventId !== 'all' && r.eventId !== regState.eventId) return false;
      if (regState.status !== 'all' && r.status !== regState.status) return false;
      if (regState.q) {
        var hay = (r.code + ' ' + r.fullName + ' ' + r.email + ' ' + r.phone + ' ' + r.eventTitle).toLowerCase();
        if (hay.indexOf(regState.q.toLowerCase()) === -1) return false;
      }
      return true;
    });
    var pg = UI.paginate(filtered, regState.page, 5);
    regState.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Quản lý Đăng ký Tham gia Sự kiện</h1><p class="adm-page-sub">Xác nhận đăng ký, điểm danh đại biểu, xuất Excel và liên kết tổng số sự kiện với Hồ sơ người dùng.</p></div>' +
        '<div class="adm-page-actions">' +
          '<button type="button" class="adm-btn adm-btn--outline" id="btnExportAllRegs">Xuất Excel (.csv)</button>' +
          '<a class="adm-btn adm-btn--primary" href="event-registration-create.html">+ Thêm đăng ký mới</a>' +
        '</div>' +
      '</div>' +
      renderEventTabs('event-registrations', db) +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="regSearchIn" placeholder="Tìm họ tên, email, SĐT, mã đăng ký..." value="' + UI.esc(regState.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="regEvFilter">' +
            '<option value="all">Tất cả sự kiện</option>' +
            db.events.map(function (ev) { return '<option value="' + UI.esc(ev.id) + '"' + (regState.eventId === ev.id ? ' selected' : '') + '>' + UI.esc(ev.title) + '</option>'; }).join('') +
          '</select>' +
          '<select class="adm-filter-select" id="regStatusFilter">' +
            '<option value="all">Tất cả xác nhận</option>' +
            '<option value="pending"' + (regState.status === 'pending' ? ' selected' : '') + '>Chờ xác nhận</option>' +
            '<option value="confirmed"' + (regState.status === 'confirmed' ? ' selected' : '') + '>Đã xác nhận</option>' +
            '<option value="canceled"' + (regState.status === 'canceled' ? ' selected' : '') + '>Đã hủy</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Mã ĐK</th><th>Đại biểu</th><th>Sự kiện đăng ký</th><th>Thời gian ĐK</th><th>Xác nhận</th><th>Điểm danh</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (r) {
              return '<tr>' +
                '<td><span class="adm-table__code">' + UI.esc(r.code) + '</span></td>' +
                '<td><span class="adm-table__primary">' + UI.esc(r.fullName) + '</span><span class="adm-table__sub">' + UI.esc(r.email + ' • ' + r.phone) + '</span></td>' +
                '<td style="max-width:220px;">' + UI.esc(r.eventTitle) + '</td>' +
                '<td>' + UI.formatDateTimeVN(r.registeredAt) + '</td>' +
                '<td>' + UI.badge(r.status) + '</td>' +
                '<td>' + UI.badge(r.attendance) + '</td>' +
                '<td><div class="adm-row-actions">' +
                  '<a class="adm-btn adm-btn--primary adm-btn--xs" href="event-registration-detail.html?id=' + encodeURIComponent(r.id) + '">Chi tiết &amp; Điểm danh</a>' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="event-registration-edit.html?id=' + encodeURIComponent(r.id) + '">Sửa</a>' +
                  '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="event-registration-delete.html?id=' + encodeURIComponent(r.id) + '">Xóa</a>' +
                '</div></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="7"><div class="adm-empty"><div class="adm-empty__title">Không có lượt đăng ký phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +
        UI.renderPaginationHtml(pg) +
      '</div>';

    UI.bindPagination(container, function (p) { regState.page = p; renderRegsList(container, ctx); });
    document.getElementById('regSearchIn').addEventListener('input', function (e) { regState.q = e.target.value; regState.page = 1; renderRegsList(container, ctx); });
    document.getElementById('regEvFilter').addEventListener('change', function (e) { regState.eventId = e.target.value; regState.page = 1; renderRegsList(container, ctx); });
    document.getElementById('regStatusFilter').addEventListener('change', function (e) { regState.status = e.target.value; regState.page = 1; renderRegsList(container, ctx); });
    document.getElementById('btnExportAllRegs').addEventListener('click', function () {
      UI.exportToExcelCsv(
        'dang-ky-su-kien-casic',
        ['Mã ĐK', 'Họ tên', 'Email', 'Điện thoại', 'Sự kiện', 'Thời gian ĐK', 'Xác nhận', 'Điểm danh'],
        filtered.map(function (r) { return [r.code, r.fullName, r.email, r.phone, r.eventTitle, UI.formatDateTimeVN(r.registeredAt), r.status, r.attendance]; })
      );
    });
  }

  function renderRegForm(container, ctx, isEdit) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var reg = isEdit ? db.eventRegistrations.find(function (x) { return x.id === ctx.id; }) : null;
    if (isEdit && !reg) { UI.renderNotFound(container, { backHref: 'event-registrations.html', backLabel: 'Quay lại Đăng ký sự kiện' }); return; }
    var presetEventId = UI.getQueryParam('eventId') || (reg && reg.eventId) || (db.events[0] ? db.events[0].id : '');

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + (isEdit ? ('Chỉnh sửa đăng ký ' + UI.esc(reg.code)) : 'Thêm người đăng ký sự kiện') + '</h1><p class="adm-page-sub">Liên kết tài khoản người dùng để tự động cộng vào tổng số sự kiện trên hồ sơ.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="event-registrations.html">← Quay lại danh sách</a></div>' +
      '</div>' +
      '<form id="regFormPage" class="adm-form-layout" novalidate>' +
        '<div id="regFormErr" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin đại biểu &amp; Sự kiện</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Sự kiện tham gia <span class="adm-req">*</span></label><select class="adm-select" name="eventId">' +
              db.events.map(function (ev) { return '<option value="' + UI.esc(ev.id) + '"' + (ev.id === presetEventId ? ' selected' : '') + '>' + UI.esc(ev.code + ' — ' + ev.title) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Liên kết tài khoản CASIC</label><select class="adm-select" name="userId" id="regUserSel"><option value="">— Không liên kết tài khoản —</option>' +
              db.users.map(function (u) { return '<option value="' + UI.esc(u.id) + '"' + (reg && reg.userId === u.id ? ' selected' : '') + '>' + UI.esc(u.fullName + ' (@' + u.username + ')') + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Họ và tên <span class="adm-req">*</span></label><input class="adm-input" name="fullName" required value="' + UI.esc(reg ? reg.fullName : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Email <span class="adm-req">*</span></label><input class="adm-input" type="email" name="email" required value="' + UI.esc(reg ? reg.email : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Số điện thoại <span class="adm-req">*</span></label><input class="adm-input" name="phone" required value="' + UI.esc(reg ? reg.phone : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Đơn vị công tác</label><input class="adm-input" name="unit" value="' + UI.esc(reg ? reg.unit : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Trạng thái xác nhận</label><select class="adm-select" name="status">' +
              '<option value="confirmed"' + (!reg || reg.status === 'confirmed' ? ' selected' : '') + '>Đã xác nhận</option>' +
              '<option value="pending"' + (reg && reg.status === 'pending' ? ' selected' : '') + '>Chờ xác nhận</option>' +
              '<option value="canceled"' + (reg && reg.status === 'canceled' ? ' selected' : '') + '>Đã hủy</option>' +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Trạng thái điểm danh</label><select class="adm-select" name="attendance">' +
              '<option value="not_checked_in"' + (!reg || reg.attendance === 'not_checked_in' ? ' selected' : '') + '>Chưa điểm danh</option>' +
              '<option value="checked_in"' + (reg && reg.attendance === 'checked_in' ? ' selected' : '') + '>Đã điểm danh</option>' +
            '</select></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span></span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="event-registrations.html">Hủy bỏ</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary">' + (isEdit ? 'Lưu thay đổi' : 'Thêm đăng ký') + '</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('regFormPage');
    var errEl = document.getElementById('regFormErr');
    document.getElementById('regUserSel').addEventListener('change', function (e) {
      var u = db.users.find(function (x) { return x.id === e.target.value; });
      if (u && !isEdit) {
        form.fullName.value = u.fullName;
        form.email.value = u.email;
        form.phone.value = u.phone || '';
        form.unit.value = u.unit || '';
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ev = db.events.find(function (x) { return x.id === form.eventId.value; });
      var payload = {
        eventId: form.eventId.value,
        eventTitle: ev ? ev.title : 'Sự kiện CASIC',
        userId: form.userId.value || null,
        fullName: form.fullName.value.trim(),
        email: form.email.value.trim(),
        phone: form.phone.value.trim(),
        unit: form.unit.value.trim(),
        status: form.status.value,
        attendance: form.attendance.value
      };
      if (!payload.fullName || !payload.email || !payload.phone) {
        errEl.textContent = 'Vui lòng nhập đầy đủ Họ tên, Email và Số điện thoại.';
        errEl.hidden = false;
        return;
      }
      if (!isEdit) {
        payload.code = 'DK-2026-' + String(db.eventRegistrations.length + 1).padStart(3, '0');
        payload.registeredAt = new Date().toISOString();
      }
      DS.upsertItem('eventRegistrations', isEdit ? reg.id : null, payload, { module: 'Đăng ký sự kiện', prefix: 'reg', detail: (isEdit ? 'Cập nhật đăng ký ' : 'Thêm đăng ký ') + payload.fullName });
      UI.go('event-registrations.html', isEdit ? 'Đã cập nhật thông tin đăng ký.' : 'Đã thêm đại biểu tham gia sự kiện.', 'success');
    });
  }

  function renderRegDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var r = db.eventRegistrations.find(function (x) { return x.id === ctx.id; });
    if (!r) { UI.renderNotFound(container, { backHref: 'event-registrations.html', backLabel: 'Quay lại Đăng ký sự kiện' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Chi tiết đăng ký sự kiện ' + UI.esc(r.code) + '</h1><p class="adm-page-sub">Xác nhận đăng ký, hủy đăng ký hoặc thực hiện điểm danh đại biểu trực tiếp trên trang.</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="event-registrations.html">← Quay lại danh sách</a>' +
          '<a class="adm-btn adm-btn--primary" href="event-registration-edit.html?id=' + encodeURIComponent(r.id) + '">Chỉnh sửa</a>' +
          '<a class="adm-btn adm-btn--danger-outline" href="event-registration-delete.html?id=' + encodeURIComponent(r.id) + '">Xóa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-detail-layout">' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin đại biểu</h2><div class="adm-row-actions">' + UI.badge(r.status) + UI.badge(r.attendance) + '</div></div>' +
          '<div class="adm-form-card__body"><dl class="adm-dl">' +
            '<div class="adm-dl__item"><dt>Mã đăng ký</dt><dd><span class="adm-table__code">' + UI.esc(r.code) + '</span></dd></div>' +
            '<div class="adm-dl__item"><dt>Thời gian đăng ký</dt><dd>' + UI.formatDateTimeVN(r.registeredAt) + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Họ và tên</dt><dd>' + UI.esc(r.fullName) + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Tài khoản liên kết</dt><dd>' + (r.userId ? ('<a href="user-detail.html?id=' + encodeURIComponent(r.userId) + '">' + UI.esc(r.userId) + '</a>') : 'Khách vãng lai') + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Email</dt><dd>' + UI.esc(r.email) + '</dd></div>' +
            '<div class="adm-dl__item"><dt>Số điện thoại</dt><dd>' + UI.esc(r.phone) + '</dd></div>' +
            '<div class="adm-dl__item adm-dl__item--full"><dt>Đơn vị</dt><dd>' + UI.esc(r.unit || '—') + '</dd></div>' +
            '<div class="adm-dl__item adm-dl__item--full"><dt>Sự kiện đăng ký</dt><dd><a href="event-detail.html?id=' + encodeURIComponent(r.eventId) + '">' + UI.esc(r.eventTitle) + '</a></dd></div>' +
          '</dl></div>' +
        '</div>' +
        '<aside class="adm-action-panel">' +
          '<div class="adm-action-panel__head">Xác nhận &amp; Điểm danh</div>' +
          '<div class="adm-action-panel__body">' +
            '<button type="button" class="adm-btn adm-btn--success" id="regConfirmBtn">Xác nhận đăng ký</button>' +
            '<button type="button" class="adm-btn adm-btn--gold" id="regCheckinBtn">' + (r.attendance === 'checked_in' ? 'Hủy điểm danh' : 'Đánh dấu đã điểm danh') + '</button>' +
            '<button type="button" class="adm-btn adm-btn--danger-outline" id="regCancelBtn">Hủy đăng ký</button>' +
          '</div>' +
        '</aside>' +
      '</div>';

    document.getElementById('regConfirmBtn').addEventListener('click', function () {
      DS.upsertItem('eventRegistrations', r.id, { status: 'confirmed' }, { module: 'Đăng ký sự kiện', detail: 'Xác nhận đại biểu ' + r.fullName });
      UI.toast('Đã xác nhận đăng ký cho ' + r.fullName + '.', 'success');
      ctx.refresh();
    });
    document.getElementById('regCheckinBtn').addEventListener('click', function () {
      var nextAtt = r.attendance === 'checked_in' ? 'not_checked_in' : 'checked_in';
      DS.upsertItem('eventRegistrations', r.id, { attendance: nextAtt, status: nextAtt === 'checked_in' ? 'confirmed' : r.status }, { module: 'Đăng ký sự kiện', detail: 'Cập nhật điểm danh ' + r.fullName });
      UI.toast(nextAtt === 'checked_in' ? ('Đã điểm danh ' + r.fullName + '.') : 'Đã hủy trạng thái điểm danh.', 'success');
      ctx.refresh();
    });
    document.getElementById('regCancelBtn').addEventListener('click', function () {
      DS.upsertItem('eventRegistrations', r.id, { status: 'canceled', attendance: 'not_checked_in' }, { module: 'Đăng ký sự kiện', detail: 'Hủy đăng ký ' + r.fullName });
      UI.toast('Đã hủy đăng ký của ' + r.fullName + '.', 'info');
      ctx.refresh();
    });
  }

  function renderRegDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var r = db.eventRegistrations.find(function (x) { return x.id === ctx.id; });
    if (!r) { UI.renderNotFound(container, { backHref: 'event-registrations.html', backLabel: 'Quay lại Đăng ký sự kiện' }); return; }

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa lượt đăng ký sự kiện',
      backHref: 'event-registrations.html',
      heading: 'Xóa đăng ký của ' + r.fullName + ' (' + r.code + ')?',
      summary: [
        { label: 'Mã đăng ký', value: r.code },
        { label: 'Trạng thái', rawHtml: UI.badge(r.status) },
        { label: 'Đại biểu', value: r.fullName + ' • ' + r.email },
        { label: 'Sự kiện', value: r.eventTitle, full: true }
      ],
      onConfirm: function () {
        DS.deleteItem('eventRegistrations', r.id, { module: 'Đăng ký sự kiện', detail: 'Xóa lượt đăng ký ' + r.code });
        UI.go('event-registrations.html', 'Đã xóa lượt đăng ký ' + r.code + '.', 'success');
      }
    });
  }

  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES.events = { render: renderEventsList };
  global.CASIC_ADMIN_MODULES['event-create'] = { render: function (c, ctx) { renderEventForm(c, ctx, false); } };
  global.CASIC_ADMIN_MODULES['event-edit'] = { render: function (c, ctx) { renderEventForm(c, ctx, true); } };
  global.CASIC_ADMIN_MODULES['event-detail'] = { render: renderEventDetail };
  global.CASIC_ADMIN_MODULES['event-delete'] = { render: renderEventDelete };

  global.CASIC_ADMIN_MODULES['event-registrations'] = { render: renderRegsList };
  global.CASIC_ADMIN_MODULES['event-registration-create'] = { render: function (c, ctx) { renderRegForm(c, ctx, false); } };
  global.CASIC_ADMIN_MODULES['event-registration-edit'] = { render: function (c, ctx) { renderRegForm(c, ctx, true); } };
  global.CASIC_ADMIN_MODULES['event-registration-detail'] = { render: renderRegDetail };
  global.CASIC_ADMIN_MODULES['event-registration-delete'] = { render: renderRegDelete };
})(window);
