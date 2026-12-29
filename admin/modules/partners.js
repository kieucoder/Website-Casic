/* ============================================================================
   CASIC ADMIN — MODULE 11: QUẢN LÝ ĐỐI TÁC CASIC (PURE MPA — ZERO MODALS)
   File: admin/modules/partners.js
   Pages: partners, partner-create, partner-edit, partner-detail, partner-delete
   ============================================================================ */

(function (global) {
  'use strict';

  var PARTNER_GROUPS = [
    'Cơ quan quản lý nhà nước',
    'Viện nghiên cứu',
    'Trường đại học',
    'Doanh nghiệp',
    'Chuyên gia và nhà khoa học',
    'Startup và nhà đầu tư'
  ];

  var st = { q: '', group: 'all', visible: 'all', page: 1 };

  function renderList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var filtered = db.partners.filter(function (p) {
      if (st.group !== 'all' && p.group !== st.group) return false;
      if (st.visible === 'visible' && !p.visible) return false;
      if (st.visible === 'hidden' && p.visible) return false;
      if (st.q) {
        var hay = (p.name + ' ' + p.group + ' ' + p.description + ' ' + p.website).toLowerCase();
        if (hay.indexOf(st.q.toLowerCase()) === -1) return false;
      }
      return true;
    });
    var pg = UI.paginate(filtered, st.page, db.settings.defaultPageSize || 8);
    st.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Quản lý Đối tác CASIC</h1><p class="adm-page-sub">Quản lý 06 nhóm đối tác trong hệ sinh thái khởi nghiệp và đổi mới sáng tạo TP. Cần Thơ.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--primary" href="partner-create.html">+ Thêm đối tác mới</a></div>' +
      '</div>' +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="ptSearchIn" placeholder="Tìm tên đối tác, nhóm đối tác..." value="' + UI.esc(st.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="ptGrpFilter">' +
            '<option value="all">Tất cả 06 nhóm đối tác</option>' +
            PARTNER_GROUPS.map(function (g) { return '<option value="' + UI.esc(g) + '"' + (st.group === g ? ' selected' : '') + '>' + UI.esc(g) + '</option>'; }).join('') +
          '</select>' +
          '<select class="adm-filter-select" id="ptVisFilter">' +
            '<option value="all">Tất cả hiển thị</option>' +
            '<option value="visible"' + (st.visible === 'visible' ? ' selected' : '') + '>Đang hiển thị</option>' +
            '<option value="hidden"' + (st.visible === 'hidden' ? ' selected' : '') + '>Đang ẩn</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Logo</th><th>Tên đối tác</th><th>Nhóm đối tác</th><th>Website</th><th>Hiển thị</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (p) {
              return '<tr>' +
                '<td><img class="adm-table__logo" src="' + UI.esc(UI.imgUrl(p.logo)) + '"' + UI.mediaKeyAttr(p) + ' alt=""></td>' +
                '<td><span class="adm-table__primary">' + UI.esc(p.name) + '</span><span class="adm-table__sub">' + UI.esc((p.description || '').slice(0, 75)) + '</span></td>' +
                '<td><span class="adm-badge adm-badge--info">' + UI.esc(p.group) + '</span></td>' +
                '<td>' + (p.website ? '<a href="' + UI.esc(p.website) + '" target="_blank" rel="noopener" style="color:var(--adm-blue);font-size:0.8rem;">' + UI.esc(p.website.replace(/^https?:\/\//, '')) + '</a>' : '—') + '</td>' +
                '<td>' + UI.badge(p.visible ? 'visible' : 'hidden') + '</td>' +
                '<td><div class="adm-row-actions">' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="partner-detail.html?id=' + encodeURIComponent(p.id) + '">Chi tiết</a>' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="partner-edit.html?id=' + encodeURIComponent(p.id) + '">Sửa</a>' +
                  '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-pt-vis="' + p.id + '">' + (p.visible ? 'Ẩn' : 'Hiện') + '</button>' +
                  '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="partner-delete.html?id=' + encodeURIComponent(p.id) + '">Xóa</a>' +
                '</div></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="6"><div class="adm-empty"><div class="adm-empty__title">Không tìm thấy đối tác phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +
        UI.renderPaginationHtml(pg) +
      '</div>';

    UI.bindPagination(container, function (p) { st.page = p; renderList(container, ctx); });
    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
    document.getElementById('ptSearchIn').addEventListener('input', function (e) { st.q = e.target.value; st.page = 1; renderList(container, ctx); });
    document.getElementById('ptGrpFilter').addEventListener('change', function (e) { st.group = e.target.value; st.page = 1; renderList(container, ctx); });
    document.getElementById('ptVisFilter').addEventListener('change', function (e) { st.visible = e.target.value; st.page = 1; renderList(container, ctx); });

    container.querySelectorAll('[data-pt-vis]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = db.partners.find(function (x) { return x.id === b.getAttribute('data-pt-vis'); });
        if (!p) return;
        DS.upsertItem('partners', p.id, { visible: !p.visible, status: !p.visible ? 'active' : 'hidden' }, { module: 'Đối tác', detail: (!p.visible ? 'Hiển thị ' : 'Ẩn ') + p.name });
        UI.toast('Đã ' + (!p.visible ? 'hiển thị' : 'ẩn') + ' đối tác ' + p.name + '.', 'success');
        ctx.refresh();
      });
    });
  }

  function renderFormPage(container, ctx, isEdit) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var p = isEdit ? db.partners.find(function (x) { return x.id === ctx.id; }) : null;
    if (isEdit && !p) { UI.renderNotFound(container, { backHref: 'partners.html', backLabel: 'Quay lại Đối tác' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + (isEdit ? ('Chỉnh sửa đối tác — ' + UI.esc(p.name)) : 'Thêm đối tác mới') + '</h1><p class="adm-page-sub">Khai báo logo, tên đơn vị, nhóm đối tác, website và trạng thái hiển thị.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="partners.html">← Quay lại Đối tác</a></div>' +
      '</div>' +
      '<form id="ptFormPage" class="adm-form-layout" novalidate>' +
        '<div id="ptFormErr" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin đối tác CASIC</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Tên đối tác <span class="adm-req">*</span></label><input class="adm-input" name="name" required value="' + UI.esc(p ? p.name : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Nhóm đối tác <span class="adm-req">*</span></label><select class="adm-select" name="group">' +
              PARTNER_GROUPS.map(function (g) { return '<option value="' + UI.esc(g) + '"' + (p && p.group === g ? ' selected' : '') + '>' + UI.esc(g) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="adm-field"><label class="adm-label">Trạng thái hợp tác &amp; hiển thị</label><select class="adm-select" name="status">' +
              '<option value="active"' + (!p || (p.visible !== false && p.status !== 'hidden' && p.status !== 'inactive') ? ' selected' : '') + '>Đang hiển thị (Hoạt động)</option>' +
              '<option value="hidden"' + (p && (p.status === 'hidden' || p.visible === false) ? ' selected' : '') + '>Đang ẩn khỏi Website</option>' +
              '<option value="inactive"' + (p && p.status === 'inactive' ? ' selected' : '') + '>Ngừng hợp tác</option>' +
            '</select></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Website</label><input class="adm-input" name="website" placeholder="https://..." value="' + UI.esc(p ? p.website : '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Mô tả hợp tác &amp; Giới thiệu đối tác</label><div id="ptWordEditorHost"></div></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><div><h2 class="adm-form-card__title">Logo đối tác</h2><span class="adm-form-card__sub">Tải logo từ máy tính (JPG, JPEG, PNG, WEBP)</span></div></div>' +
          '<div class="adm-form-card__body"><div id="ptLogoUploaderHost"></div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span class="adm-field-hint">Logo, nhóm đối tác và trạng thái sẽ tự động đồng bộ trên trang Chủ CASIC.</span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="' + (isEdit ? ('partner-detail.html?id=' + encodeURIComponent(p.id)) : 'partners.html') + '">Hủy bỏ</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary" id="ptFormSubmitBtn">' + (isEdit ? 'Lưu thay đổi' : 'Thêm đối tác') + '</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('ptFormPage');
    var errEl = document.getElementById('ptFormErr');
    var submitBtn = document.getElementById('ptFormSubmitBtn');

    function decodeEscapedHtml(raw) {
      var s = String(raw || '');
      if (!s) return '';
      for (var pass = 0; pass < 3; pass++) {
        if (/&lt;\/?[a-z!][\s\S]*?&gt;/i.test(s)) {
          var ta = document.createElement('textarea');
          ta.innerHTML = s;
          s = ta.value;
        } else {
          break;
        }
      }
      return s;
    }

    function stripAllHtmlToPlain(raw) {
      var decoded = decodeEscapedHtml(raw);
      var div = document.createElement('div');
      div.innerHTML = decoded;
      return String(div.textContent || div.innerText || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    }

    var rawDescInit = p ? stripAllHtmlToPlain(p.descriptionHtml || p.description || '') : '';
    var ptEditor = global.CASIC_WORD_EDITOR
      ? global.CASIC_WORD_EDITOR.mount(document.getElementById('ptWordEditorHost'), {
          initialHtml: rawDescInit,
          compact: true,
          placeholder: 'Soạn mô tả hợp tác và giới thiệu đối tác...',
          autosaveKey: 'pt_' + (p ? p.id : 'new'),
          previewTitleGetter: function () { return form && form.name ? form.name.value.trim() : ''; }
        })
      : null;
    // Hide the </> HTML source toggle button on Partner description so editors never accidentally show raw HTML code
    var ptHostEl = document.getElementById('ptWordEditorHost');
    if (ptHostEl) {
      ptHostEl.querySelectorAll('[data-we-action="source"], [title*="HTML"], [title*="Mã nguồn"]').forEach(function (btn) {
        btn.style.display = 'none';
      });
    }
    var uploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(document.getElementById('ptLogoUploaderHost'), {
      baseDir: 'partners',
      entityLabel: 'logo đối tác',
      initialImage: p ? (p.logo || '') : '',
      initialMediaKey: p ? (p.logoMediaKey || p.imageMediaKey || (String(p.logo || '').indexOf('idb:') === 0 ? p.logo : '')) : '',
      initialMeta: p ? (p.logoMeta || p.imageMeta || null) : null,
      getTitleHint: function () { return form.name ? form.name.value.trim() : ''; }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errEl.hidden = true;
      var stVal = form.status.value;
      var rawHtml = ptEditor ? decodeEscapedHtml(ptEditor.getHtml()) : '';
      var cleanPlain = stripAllHtmlToPlain(rawHtml);
      var basePayload = {
        name: form.name.value.trim(),
        group: form.group.value,
        visible: stVal === 'active',
        status: stVal,
        website: form.website.value.trim(),
        description: cleanPlain,
        descriptionHtml: rawHtml
      };
      if (!basePayload.name) { errEl.textContent = 'Vui lòng nhập Tên đối tác.'; errEl.hidden = false; return; }
      if (submitBtn) submitBtn.disabled = true;
      uploader.commit().then(function (imgRes) {
        var payload = Object.assign({}, basePayload, {
          logo: imgRes.image || 'image/V2 Logo CASIC Final - Den Than.png',
          logoMediaKey: imgRes.imageMediaKey || '',
          imageMediaKey: imgRes.imageMediaKey || '',
          logoMeta: imgRes.imageMeta || null
        });
        DS.upsertItem('partners', isEdit ? p.id : null, payload, { module: 'Đối tác', prefix: 'pt', detail: (isEdit ? 'Cập nhật đối tác ' : 'Thêm đối tác ') + payload.name });
        if (ptEditor) ptEditor.markSaved();
        UI.go('partners.html', isEdit ? 'Đã cập nhật thông tin đối tác.' : 'Đã thêm đối tác mới.', 'success');
      }).catch(function (err) {
        if (submitBtn) submitBtn.disabled = false;
        errEl.textContent = (err && err.message) || 'Không thể xử lý logo đối tác.';
        errEl.hidden = false;
      });
    });
  }

  function renderDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var p = db.partners.find(function (x) { return x.id === ctx.id; });
    if (!p) { UI.renderNotFound(container, { backHref: 'partners.html', backLabel: 'Quay lại Đối tác' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + UI.esc(p.name) + '</h1><p class="adm-page-sub">' + UI.esc(p.group) + '</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="partners.html">← Quay lại Đối tác</a>' +
          '<a class="adm-btn adm-btn--primary" href="partner-edit.html?id=' + encodeURIComponent(p.id) + '">Chỉnh sửa</a>' +
          '<a class="adm-btn adm-btn--danger-outline" href="partner-delete.html?id=' + encodeURIComponent(p.id) + '">Xóa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-form-layout">' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin đối tác</h2>' + UI.badge(p.visible ? 'visible' : 'hidden') + '</div>' +
          '<div class="adm-form-card__body">' +
            '<div style="margin-bottom:14px;"><img src="' + UI.esc(UI.imgUrl(p.logo)) + '"' + UI.mediaKeyAttr(p) + ' alt="" style="max-height:76px;padding:10px;border:1px solid var(--adm-border);border-radius:12px;background:#fff;"></div>' +
            '<dl class="adm-dl">' +
              '<div class="adm-dl__item"><dt>Tên đối tác</dt><dd>' + UI.esc(p.name) + '</dd></div>' +
              '<div class="adm-dl__item"><dt>Nhóm đối tác</dt><dd>' + UI.esc(p.group) + '</dd></div>' +
              '<div class="adm-dl__item adm-dl__item--full"><dt>Website</dt><dd>' + (p.website ? '<a href="' + UI.esc(p.website) + '" target="_blank" rel="noopener">' + UI.esc(p.website) + '</a>' : '—') + '</dd></div>' +
              '<div class="adm-dl__item adm-dl__item--full"><dt>Mô tả hợp tác</dt><dd>' + UI.esc(p.description || '—') + '</dd></div>' +
            '</dl>' +
          '</div>' +
        '</div>' +
      '</div>';
    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
  }

  function renderDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var p = db.partners.find(function (x) { return x.id === ctx.id; });
    if (!p) { UI.renderNotFound(container, { backHref: 'partners.html', backLabel: 'Quay lại Đối tác' }); return; }

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa đối tác',
      backHref: 'partners.html',
      heading: 'Xóa đối tác "' + p.name + '"?',
      summary: [
        { label: 'Tên đối tác', value: p.name },
        { label: 'Nhóm đối tác', value: p.group },
        { label: 'Website', value: p.website || '—', full: true }
      ],
      onConfirm: function () {
        DS.deleteItem('partners', p.id, { module: 'Đối tác', detail: 'Xóa đối tác ' + p.name });
        UI.go('partners.html', 'Đã xóa đối tác ' + p.name + '.', 'success');
      }
    });
  }

  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES.partners = { render: renderList };
  global.CASIC_ADMIN_MODULES['partner-create'] = { render: function (c, ctx) { renderFormPage(c, ctx, false); } };
  global.CASIC_ADMIN_MODULES['partner-edit'] = { render: function (c, ctx) { renderFormPage(c, ctx, true); } };
  global.CASIC_ADMIN_MODULES['partner-detail'] = { render: renderDetail };
  global.CASIC_ADMIN_MODULES['partner-delete'] = { render: renderDelete };
})(window);
