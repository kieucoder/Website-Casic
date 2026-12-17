/* ============================================================================
   CASIC ADMIN — MODULES 7, 9, 13, 14: CMS WEBSITE (PURE MPA — ZERO MODALS)
   File: admin/modules/cms.js
   - CMS Pages: cms-home, cms-about (unified Giới thiệu & Về CASIC), cms-contact
   - Tin tức: news, news-create, news-edit, news-detail, news-delete
   - Giải pháp/Dịch vụ: solutions, solution-create, solution-edit, solution-detail, solution-delete
   - Thư viện hình ảnh: media, media-create, media-edit, media-detail, media-delete
   ============================================================================ */

(function (global) {
  'use strict';

  var newsState = { q: '', cat: 'all', status: 'all', page: 1 };
  var solState = { q: '', page: 1 };
  var mediaState = { q: '', cat: 'all' };

  function renderCmsTabs(activeKey, db) {
    var tabs = [
      { key: 'cms-home', href: 'cms-home.html', label: 'Trang chủ' },
      { key: 'cms-about', href: 'cms-about.html', label: 'Giới thiệu & Về CASIC' },
      { key: 'staff', href: 'staff.html', label: 'Đội ngũ nhân sự (' + (db.staff || []).length + ')' },
      { key: 'news', href: 'news.html', label: 'Tin tức (' + db.articles.length + ')' },
      { key: 'solutions', href: 'solutions.html', label: 'Dịch vụ & Giải pháp (' + db.solutions.length + ')' },
      { key: 'cms-contact', href: 'cms-contact.html', label: 'Liên hệ (CMS)' },
      { key: 'media', href: 'media.html', label: 'Thư viện ảnh (' + ((db.cms && db.cms.media) || []).length + ')' }
    ];
    return '<div class="adm-tabs">' + tabs.map(function (t) {
      return '<a class="adm-tab' + (t.key === activeKey ? ' is-active' : '') + '" href="' + t.href + '" style="text-decoration:none;">' + t.label + '</a>';
    }).join('') + '</div>';
  }

  /* ======================== 1. CMS TRANG CHỦ ======================== */
  function renderHome(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var h = (db.cms && db.cms.home) || {};
    var metrics = Array.isArray(h.metrics) ? h.metrics : [];

    container.innerHTML =
      '<div class="adm-page-head"><div><h1 class="adm-page-title">CMS — Trang chủ</h1><p class="adm-page-sub">Quản lý Banner chính, nội dung nổi bật, số liệu thống kê và hình ảnh đại diện Trang chủ.</p></div></div>' +
      renderCmsTabs('cms-home', db) +
      '<form id="cmsHomeForm" class="adm-form-layout">' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">1. Nội dung Banner &amp; Số liệu Trang chủ</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Tiêu đề Banner chính</label><input class="adm-input" name="heroTitle" value="' + UI.esc(h.heroTitle || '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Slogan / Định hướng</label><input class="adm-input" name="heroSlogan" value="' + UI.esc(h.heroSlogan || '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Nội dung giới thiệu nổi bật</label><textarea class="adm-textarea" name="featuredSummary">' + UI.esc(h.featuredSummary || '') + '</textarea></div>' +
            metrics.map(function (m, i) {
              return '<div class="adm-field"><label class="adm-label">Số liệu ' + (i + 1) + ' — Nhãn &amp; Giá trị</label><div style="display:flex;gap:8px;"><input class="adm-input" name="mLabel' + i + '" value="' + UI.esc(m.label) + '"><input class="adm-input" style="max-width:110px;font-weight:700;" name="mVal' + i + '" value="' + UI.esc(m.value) + '"></div></div>';
            }).join('') +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><div><h2 class="adm-form-card__title">2. Hình ảnh Banner Trang chủ</h2><span class="adm-form-card__sub">Tải ảnh từ máy tính (Upload) hoặc lấy đường dẫn (URL)</span></div></div>' +
          '<div class="adm-form-card__body"><div id="cmsHomeBannerUploaderHost"></div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span class="adm-field-hint">Cập nhật gần nhất: ' + UI.formatDateTimeVN(h.updatedAt) + '</span>' +
          '<div class="adm-form-footer__actions"><button type="submit" class="adm-btn adm-btn--primary" id="cmsHomeSubmitBtn">Lưu nội dung Trang chủ</button></div>' +
        '</div>' +
      '</form>';

    var cmsHomeForm = document.getElementById('cmsHomeForm');
    var cmsHomeSubmitBtn = document.getElementById('cmsHomeSubmitBtn');
    var homeUploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(document.getElementById('cmsHomeBannerUploaderHost'), {
      baseDir: 'banners',
      entityLabel: 'hình ảnh banner trang chủ',
      initialImage: h.heroBannerImage || 'image/hubs/05-casic-complex.png',
      initialMediaKey: h.heroBannerMediaKey || (String(h.heroBannerImage || '').indexOf('idb:') === 0 ? h.heroBannerImage : ''),
      initialMeta: h.heroBannerMeta || null,
      getTitleHint: function () { return cmsHomeForm.heroTitle ? cmsHomeForm.heroTitle.value.trim() : 'banner-trang-chu'; }
    });

    cmsHomeForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      var nextMetrics = metrics.map(function (_, i) { return { label: f['mLabel' + i].value.trim(), value: f['mVal' + i].value.trim() }; });
      cmsHomeSubmitBtn.disabled = true;
      homeUploader.commit().then(function (imgRes) {
        DS.updateCmsSection('home', {
          heroTitle: f.heroTitle.value.trim(),
          heroSlogan: f.heroSlogan.value.trim(),
          heroBannerImage: imgRes.image || h.heroBannerImage || '',
          heroBannerMediaKey: imgRes.imageMediaKey || '',
          heroBannerTargetPath: imgRes.imageTargetPath || imgRes.image || '',
          heroBannerMeta: imgRes.imageMeta || null,
          featuredSummary: f.featuredSummary.value.trim(),
          metrics: nextMetrics
        }, 'Trang chủ');
        UI.toast('Đã lưu nội dung Trang chủ.', 'success');
        ctx.refresh();
      }).catch(function (err) {
        cmsHomeSubmitBtn.disabled = false;
        UI.toast((err && err.message) || 'Không thể xử lý hình ảnh banner.', 'danger');
      });
    });
  }

  /* ======================== 2. CMS GIỚI THIỆU & VỀ CASIC (UNIFIED) ======================== */
  function renderAboutUnified(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var a = (db.cms && db.cms.aboutUnified) || {};
    var staffPreview = (db.staff || []).slice(0, 6);

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">CMS — Giới thiệu &amp; Về CASIC (Thống nhất)</h1><p class="adm-page-sub">Quản lý tập trung tại một nguồn duy nhất dùng chung cho cả mục Giới thiệu và Về CASIC — không trùng lặp dữ liệu.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="staff.html">Quản lý Đội ngũ Nhân sự (' + (db.staff || []).length + ')</a></div>' +
      '</div>' +
      renderCmsTabs('cms-about', db) +
      '<form id="cmsAboutForm" class="adm-form-layout">' +
        '<div class="adm-alert adm-alert--info" style="margin-bottom:0;"><strong>Nguyên tắc 1 nguồn dữ liệu:</strong> Thông tin đơn vị, tổng quan, tầm nhìn, sứ mệnh, lịch sử và chức năng nhiệm vụ được quản lý thống nhất cho cả <code>about.html</code> và <code>he-sinh-thai.html</code>.</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin đơn vị, Tầm nhìn &amp; Sứ mệnh</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Tên đơn vị</label><input class="adm-input" name="unitName" value="' + UI.esc(a.unitName || '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Cơ quan chủ quản</label><input class="adm-input" name="parentOrg" value="' + UI.esc(a.parentOrg || '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Tổng quan về CASIC</label><textarea class="adm-textarea" name="overview">' + UI.esc(a.overview || '') + '</textarea></div>' +
            '<div class="adm-field"><label class="adm-label">Tầm nhìn</label><textarea class="adm-textarea" name="vision">' + UI.esc(a.vision || '') + '</textarea></div>' +
            '<div class="adm-field"><label class="adm-label">Sứ mệnh</label><textarea class="adm-textarea" name="mission">' + UI.esc(a.mission || '') + '</textarea></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Lịch sử hình thành &amp; Phát triển</label><textarea class="adm-textarea" name="history">' + UI.esc(a.history || '') + '</textarea></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Chức năng, nhiệm vụ (mỗi dòng 1 ý)</label><textarea class="adm-textarea" name="functions">' + UI.esc(Array.isArray(a.functions) ? a.functions.join('\n') : (a.functions || '')) + '</textarea></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Đội ngũ nhân sự tiêu biểu (' + (db.staff || []).length + ' cán bộ)</h2><a class="adm-btn adm-btn--outline adm-btn--xs" href="staff.html">Quản lý toàn bộ nhân sự →</a></div>' +
          '<div class="adm-form-card__body">' +
            '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;">' +
              staffPreview.map(function (stf) {
                return '<a href="staff-detail.html?id=' + encodeURIComponent(stf.id) + '" style="display:flex;align-items:center;gap:10px;padding:10px;border:1px solid var(--adm-border);border-radius:10px;background:var(--adm-surface-alt);text-decoration:none;">' +
                  '<img src="' + UI.esc(UI.imgUrl(stf.img)) + '" alt="" style="width:40px;height:40px;border-radius:9px;object-fit:cover;object-position:top;">' +
                  '<div style="min-width:0;"><strong style="display:block;font-size:0.82rem;color:var(--adm-navy);">' + UI.esc(stf.name) + '</strong><span style="font-size:0.74rem;color:var(--adm-muted);">' + UI.esc(stf.role) + '</span></div>' +
                '</a>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span class="adm-field-hint">Cập nhật gần nhất: ' + UI.formatDateTimeVN(a.updatedAt) + '</span>' +
          '<div class="adm-form-footer__actions"><button type="submit" class="adm-btn adm-btn--primary">Lưu nội dung Giới thiệu &amp; Về CASIC</button></div>' +
        '</div>' +
      '</form>';

    document.getElementById('cmsAboutForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      DS.updateCmsSection('aboutUnified', {
        unitName: f.unitName.value.trim(),
        parentOrg: f.parentOrg.value.trim(),
        overview: f.overview.value.trim(),
        vision: f.vision.value.trim(),
        mission: f.mission.value.trim(),
        history: f.history.value.trim(),
        functions: f.functions.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean)
      }, 'Giới thiệu & Về CASIC');
      UI.toast('Đã lưu nội dung Giới thiệu & Về CASIC thống nhất.', 'success');
      ctx.refresh();
    });
  }

  /* ======================== 3. CMS LIÊN HỆ ======================== */
  function renderContactCms(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var c = (db.cms && db.cms.contact) || {};

    container.innerHTML =
      '<div class="adm-page-head"><div><h1 class="adm-page-title">CMS — Thông tin Liên hệ</h1><p class="adm-page-sub">Quản lý địa chỉ trụ sở chính, email, hotline, giờ làm việc và liên kết bản đồ hiển thị trên website.</p></div></div>' +
      renderCmsTabs('cms-contact', db) +
      '<form id="cmsContactForm" class="adm-form-layout">' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin liên hệ hiển thị công khai</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Địa chỉ trụ sở chính</label><input class="adm-input" name="address" value="' + UI.esc(c.address || '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Email chính thức</label><input class="adm-input" type="email" name="email" value="' + UI.esc(c.email || '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Số điện thoại / Hotline</label><input class="adm-input" name="phone" value="' + UI.esc(c.phone || '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Giờ làm việc</label><input class="adm-input" name="workingHours" value="' + UI.esc(c.workingHours || '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Liên kết Google Maps</label><input class="adm-input" name="mapUrl" value="' + UI.esc(c.mapUrl || '') + '"></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span class="adm-field-hint">Cập nhật gần nhất: ' + UI.formatDateTimeVN(c.updatedAt) + '</span>' +
          '<div class="adm-form-footer__actions"><button type="submit" class="adm-btn adm-btn--primary">Lưu thông tin Liên hệ</button></div>' +
        '</div>' +
      '</form>';

    document.getElementById('cmsContactForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      DS.updateCmsSection('contact', {
        address: f.address.value.trim(),
        email: f.email.value.trim(),
        phone: f.phone.value.trim(),
        workingHours: f.workingHours.value.trim(),
        mapUrl: f.mapUrl.value.trim()
      }, 'Thông tin Liên hệ');
      UI.toast('Đã lưu thông tin Liên hệ CMS.', 'success');
      ctx.refresh();
    });
  }

  /* ======================== 4. TIN TỨC (5 STANDALONE PAGES) ======================== */
  function renderNewsList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var cats = Array.from(new Set(db.articles.map(function (a) { return a.category; })));
    var filtered = db.articles.filter(function (a) {
      if (newsState.cat !== 'all' && a.category !== newsState.cat) return false;
      if (newsState.status !== 'all' && a.status !== newsState.status) return false;
      if (newsState.q) {
        var hay = (a.title + ' ' + a.category + ' ' + a.author + ' ' + a.content).toLowerCase();
        if (hay.indexOf(newsState.q.toLowerCase()) === -1) return false;
      }
      return true;
    });
    var pg = UI.paginate(filtered, newsState.page, db.settings.defaultPageSize || 8);
    newsState.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Quản lý Tin tức</h1><p class="adm-page-sub">Quản lý danh sách bài viết, danh mục, ảnh đại diện, tác giả và trạng thái xuất bản.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--primary" href="news-create.html">+ Thêm bài viết mới</a></div>' +
      '</div>' +
      renderCmsTabs('news', db) +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="newsSearchIn" placeholder="Tìm tiêu đề bài viết, tác giả..." value="' + UI.esc(newsState.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="newsCatSel">' +
            '<option value="all">Tất cả danh mục</option>' +
            cats.map(function (c) { return '<option value="' + UI.esc(c) + '"' + (newsState.cat === c ? ' selected' : '') + '>' + UI.esc(c) + '</option>'; }).join('') +
          '</select>' +
          '<select class="adm-filter-select" id="newsStSel">' +
            '<option value="all">Tất cả trạng thái</option>' +
            '<option value="published"' + (newsState.status === 'published' ? ' selected' : '') + '>Đã xuất bản</option>' +
            '<option value="draft"' + (newsState.status === 'draft' ? ' selected' : '') + '>Bản nháp</option>' +
            '<option value="hidden"' + (newsState.status === 'hidden' ? ' selected' : '') + '>Đang ẩn</option>' +
            '<option value="inactive"' + (newsState.status === 'inactive' ? ' selected' : '') + '>Ngừng hoạt động</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Ảnh</th><th>Tiêu đề &amp; Danh mục</th><th>Tác giả</th><th>Ngày xuất bản</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (a) {
              return '<tr>' +
                '<td><img class="adm-table__thumb" src="' + UI.esc(UI.imgUrl(a.image)) + '"' + UI.mediaKeyAttr(a) + ' alt=""></td>' +
                '<td><span class="adm-table__primary">' + UI.esc(a.title) + '</span><span class="adm-table__sub">' + UI.esc(a.category) + '</span></td>' +
                '<td>' + UI.esc(a.author) + '</td>' +
                '<td>' + UI.formatDateVN(a.publishedAt) + '</td>' +
                '<td>' + UI.badge(a.status) + '</td>' +
                '<td><div class="adm-row-actions">' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="news-detail.html?id=' + encodeURIComponent(a.id) + '">Chi tiết</a>' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="news-edit.html?id=' + encodeURIComponent(a.id) + '">Sửa</a>' +
                  '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="news-delete.html?id=' + encodeURIComponent(a.id) + '">Xóa</a>' +
                '</div></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="6"><div class="adm-empty"><div class="adm-empty__title">Không có bài viết phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +
        UI.renderPaginationHtml(pg) +
      '</div>';

    UI.bindPagination(container, function (p) { newsState.page = p; renderNewsList(container, ctx); });
    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
    document.getElementById('newsSearchIn').addEventListener('input', function (e) { newsState.q = e.target.value; newsState.page = 1; renderNewsList(container, ctx); });
    document.getElementById('newsCatSel').addEventListener('change', function (e) { newsState.cat = e.target.value; newsState.page = 1; renderNewsList(container, ctx); });
    document.getElementById('newsStSel').addEventListener('change', function (e) { newsState.status = e.target.value; newsState.page = 1; renderNewsList(container, ctx); });
  }

  function renderNewsForm(container, ctx, isEdit) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var a = isEdit ? db.articles.find(function (x) { return x.id === ctx.id; }) : null;
    if (isEdit && !a) { UI.renderNotFound(container, { backHref: 'news.html', backLabel: 'Quay lại Tin tức' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + (isEdit ? 'Chỉnh sửa bài viết' : 'Thêm bài viết mới') + '</h1><p class="adm-page-sub">Biên tập tiêu đề, danh mục, hình ảnh đại diện và nội dung tin tức CASIC.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="news.html">← Quay lại Tin tức</a></div>' +
      '</div>' +
      '<form id="newsFormPage" class="adm-form-layout" novalidate>' +
        '<div id="newsFormErr" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Nội dung bài viết</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Tiêu đề bài viết <span class="adm-req">*</span></label><input class="adm-input" name="title" required value="' + UI.esc(a ? a.title : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Danh mục</label><input class="adm-input" name="category" value="' + UI.esc(a ? a.category : 'Tin hoạt động') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Tác giả</label><input class="adm-input" name="author" value="' + UI.esc(a ? a.author : 'Ban Biên tập CASIC') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Ngày xuất bản</label><input class="adm-input" type="date" name="publishedAt" value="' + UI.esc(a ? a.publishedAt : new Date().toISOString().slice(0, 10)) + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Trạng thái</label><select class="adm-select" name="status">' +
              '<option value="published"' + (!a || a.status === 'published' ? ' selected' : '') + '>Đã xuất bản (Hiển thị trên Website)</option>' +
              '<option value="draft"' + (a && a.status === 'draft' ? ' selected' : '') + '>Bản nháp (Không hiển thị công khai)</option>' +
              '<option value="hidden"' + (a && a.status === 'hidden' ? ' selected' : '') + '>Đang ẩn (Không hiển thị công khai)</option>' +
              '<option value="inactive"' + (a && a.status === 'inactive' ? ' selected' : '') + '>Ngừng hoạt động</option>' +
            '</select></div>' +
            '<div class="adm-field adm-field--full"><label style="display:inline-flex;align-items:center;gap:8px;font-size:0.86rem;font-weight:600;color:var(--adm-navy);cursor:pointer;">' +
              '<input type="checkbox" name="featured" value="1"' + (a && a.featured ? ' checked' : '') + '> Ghim vào Tin tức nổi bật (Spotlight) trên Website' +
            '</label></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Nội dung bài viết <span class="adm-req">*</span></label><textarea class="adm-textarea" style="min-height:150px;" name="content" required>' + UI.esc(a ? a.content : '') + '</textarea></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><div><h2 class="adm-form-card__title">Ảnh đại diện bài viết</h2><span class="adm-form-card__sub">Tải ảnh trực tiếp từ máy tính (JPG, JPEG, PNG, WEBP)</span></div></div>' +
          '<div class="adm-form-card__body"><div id="newsImageUploaderHost"></div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span class="adm-field-hint">Bài viết ở trạng thái Đã xuất bản sẽ tự động hiển thị trên trang Tin tức CASIC cùng ảnh mới tải lên.</span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="' + (isEdit ? ('news-detail.html?id=' + encodeURIComponent(a.id)) : 'news.html') + '">Hủy bỏ</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary" id="newsFormSubmitBtn">' + (isEdit ? 'Lưu thay đổi' : 'Xuất bản / Lưu bài') + '</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('newsFormPage');
    var errEl = document.getElementById('newsFormErr');
    var submitBtn = document.getElementById('newsFormSubmitBtn');
    var uploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(document.getElementById('newsImageUploaderHost'), {
      baseDir: 'news',
      entityLabel: 'ảnh đại diện bài viết',
      initialImage: a ? (a.image || '') : '',
      initialMediaKey: a ? (a.imageMediaKey || (String(a.image || '').indexOf('idb:') === 0 ? a.image : '')) : '',
      initialMeta: a ? (a.imageMeta || null) : null,
      getTitleHint: function () { return form.title ? form.title.value.trim() : ''; }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errEl.hidden = true;
      var basePayload = {
        title: form.title.value.trim(),
        category: form.category.value.trim() || 'Tin hoạt động',
        author: form.author.value.trim() || 'Ban Biên tập CASIC',
        publishedAt: form.publishedAt.value || new Date().toISOString().slice(0, 10),
        status: form.status.value,
        featured: Boolean(form.featured && form.featured.checked),
        content: form.content.value.trim(),
        editedInAdmin: true
      };
      if (!basePayload.title || !basePayload.content) {
        errEl.textContent = 'Vui lòng nhập đầy đủ Tiêu đề và Nội dung bài viết.';
        errEl.hidden = false;
        return;
      }
      if (submitBtn) submitBtn.disabled = true;
      uploader.commit().then(function (imgRes) {
        var payload = Object.assign({}, basePayload, {
          slug: (isEdit && a.slug) ? a.slug : (global.CASIC_STORAGE_SERVICE ? global.CASIC_STORAGE_SERVICE.slugifyVN(basePayload.title) : ('bai-viet-' + Date.now())),
          image: imgRes.image || 'image/news/featured/f5-10.jpg',
          imageMediaKey: imgRes.imageMediaKey || '',
          imageTargetPath: imgRes.imageTargetPath || imgRes.image || '',
          imageMeta: imgRes.imageMeta || null
        });
        DS.upsertItem('articles', isEdit ? a.id : null, payload, { module: 'CMS Tin tức', prefix: 'art', action: 'Thay đổi nội dung', detail: (isEdit ? 'Cập nhật bài ' : 'Thêm bài ') + payload.title });
        UI.go('news.html', isEdit ? 'Đã cập nhật bài viết.' : 'Đã thêm bài viết mới.', 'success');
      }).catch(function (err) {
        if (submitBtn) submitBtn.disabled = false;
        errEl.textContent = (err && err.message) || 'Không thể xử lý ảnh đại diện bài viết.';
        errEl.hidden = false;
      });
    });
  }

  function renderNewsDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var a = db.articles.find(function (x) { return x.id === ctx.id; });
    if (!a) { UI.renderNotFound(container, { backHref: 'news.html', backLabel: 'Quay lại Tin tức' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + UI.esc(a.title) + '</h1><p class="adm-page-sub">' + UI.esc(a.category + ' • ' + a.author + ' • ' + UI.formatDateVN(a.publishedAt)) + '</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="news.html">← Quay lại Tin tức</a>' +
          '<a class="adm-btn adm-btn--primary" href="news-edit.html?id=' + encodeURIComponent(a.id) + '">Chỉnh sửa</a>' +
          '<a class="adm-btn adm-btn--danger-outline" href="news-delete.html?id=' + encodeURIComponent(a.id) + '">Xóa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-form-layout">' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Nội dung bài viết</h2>' + UI.badge(a.status) + '</div>' +
          '<div class="adm-form-card__body">' +
            '<img src="' + UI.esc(UI.imgUrl(a.image)) + '"' + UI.mediaKeyAttr(a) + ' alt="" style="width:100%;max-height:300px;object-fit:cover;border-radius:12px;border:1px solid var(--adm-border);margin-bottom:14px;">' +
            '<p style="font-size:0.92rem;line-height:1.75;color:var(--adm-ink);white-space:pre-line;">' + UI.esc(a.content) + '</p>' +
          '</div>' +
        '</div>' +
      '</div>';
    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
  }

  function renderNewsDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var a = db.articles.find(function (x) { return x.id === ctx.id; });
    if (!a) { UI.renderNotFound(container, { backHref: 'news.html', backLabel: 'Quay lại Tin tức' }); return; }

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa bài viết',
      backHref: 'news.html',
      heading: 'Xóa bài viết "' + a.title + '"?',
      summary: [
        { label: 'Danh mục', value: a.category },
        { label: 'Trạng thái', rawHtml: UI.badge(a.status) },
        { label: 'Tác giả', value: a.author },
        { label: 'Ngày xuất bản', value: UI.formatDateVN(a.publishedAt) }
      ],
      onConfirm: function () {
        DS.deleteItem('articles', a.id, { module: 'CMS Tin tức', detail: 'Xóa bài viết ' + a.title });
        UI.go('news.html', 'Đã xóa bài viết.', 'success');
      }
    });
  }

  /* ======================== 5. DỊCH VỤ & GIẢI PHÁP (5 PAGES) ======================== */
  function renderSolutionsList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();

    var filtered = db.solutions.filter(function (s) {
      if (!solState.q) return true;
      return (s.code + ' ' + s.title + ' ' + s.category + ' ' + s.content).toLowerCase().indexOf(solState.q.toLowerCase()) !== -1;
    });
    var pg = UI.paginate(filtered, solState.page, db.settings.defaultPageSize || 8);
    solState.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Quản lý Dịch vụ &amp; Giải pháp</h1><p class="adm-page-sub">Quản lý danh mục dịch vụ, nội dung giải pháp KH&amp;CN và hình ảnh minh họa của CASIC.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--primary" href="solution-create.html">+ Thêm dịch vụ / giải pháp</a></div>' +
      '</div>' +
      renderCmsTabs('solutions', db) +
      '<div class="adm-card">' +
        '<div class="adm-toolbar"><div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
          '<input type="search" id="solSearchIn" placeholder="Tìm mã, tên dịch vụ/giải pháp, danh mục..." value="' + UI.esc(solState.q) + '">' +
        '</div></div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Ảnh</th><th>Mã &amp; Dịch vụ / Giải pháp</th><th>Danh mục</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (s) {
              return '<tr>' +
                '<td><img class="adm-table__thumb" src="' + UI.esc(UI.imgUrl(s.image)) + '"' + UI.mediaKeyAttr(s) + ' alt=""></td>' +
                '<td><span class="adm-table__code">' + UI.esc(s.code) + '</span><span class="adm-table__primary" style="margin-top:4px;">' + UI.esc(s.title) + '</span><span class="adm-table__sub">' + UI.esc(s.content.slice(0, 95)) + '…</span></td>' +
                '<td>' + UI.esc(s.category) + '</td>' +
                '<td>' + UI.badge(s.status) + '</td>' +
                '<td><div class="adm-row-actions">' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="solution-detail.html?id=' + encodeURIComponent(s.id) + '">Chi tiết</a>' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="solution-edit.html?id=' + encodeURIComponent(s.id) + '">Sửa</a>' +
                  '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="solution-delete.html?id=' + encodeURIComponent(s.id) + '">Xóa</a>' +
                '</div></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="5"><div class="adm-empty"><div class="adm-empty__title">Không có dịch vụ / giải pháp phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +
        UI.renderPaginationHtml(pg) +
      '</div>';

    UI.bindPagination(container, function (p) { solState.page = p; renderSolutionsList(container, ctx); });
    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
    document.getElementById('solSearchIn').addEventListener('input', function (e) { solState.q = e.target.value; solState.page = 1; renderSolutionsList(container, ctx); });
  }

  function renderSolutionForm(container, ctx, isEdit) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var s = isEdit ? db.solutions.find(function (x) { return x.id === ctx.id; }) : null;
    if (isEdit && !s) { UI.renderNotFound(container, { backHref: 'solutions.html', backLabel: 'Quay lại Giải pháp' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + (isEdit ? ('Chỉnh sửa giải pháp ' + UI.esc(s.code)) : 'Thêm mới dịch vụ / giải pháp') + '</h1><p class="adm-page-sub">Khai báo mã giải pháp, nhóm danh mục, hình ảnh và mô tả dịch vụ.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="solutions.html">← Quay lại Giải pháp</a></div>' +
      '</div>' +
      '<form id="solFormPage" class="adm-form-layout" novalidate>' +
        '<div id="solFormErr" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin dịch vụ &amp; giải pháp</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field"><label class="adm-label">Mã giải pháp</label><input class="adm-input" name="code" value="' + UI.esc(s ? s.code : ('GP-0' + (db.solutions.length + 1))) + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Danh mục <span class="adm-req">*</span></label><input class="adm-input" name="category" required value="' + UI.esc(s ? s.category : '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Tên dịch vụ / giải pháp <span class="adm-req">*</span></label><input class="adm-input" name="title" required value="' + UI.esc(s ? s.title : '') + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Trạng thái</label><select class="adm-select" name="status">' +
              '<option value="published"' + (!s || s.status === 'published' || s.status === 'active' ? ' selected' : '') + '>Đang hoạt động (Hiển thị &amp; cho phép đăng ký)</option>' +
              '<option value="hidden"' + (s && s.status === 'hidden' ? ' selected' : '') + '>Đang ẩn (Không hiển thị trên Website)</option>' +
              '<option value="inactive"' + (s && s.status === 'inactive' ? ' selected' : '') + '>Ngừng hoạt động (Khóa đăng ký)</option>' +
              '<option value="draft"' + (s && s.status === 'draft' ? ' selected' : '') + '>Bản nháp</option>' +
            '</select></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Nội dung mô tả <span class="adm-req">*</span></label><textarea class="adm-textarea" style="min-height:130px;" name="content" required>' + UI.esc(s ? s.content : '') + '</textarea></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><div><h2 class="adm-form-card__title">Hình ảnh dịch vụ / giải pháp</h2><span class="adm-form-card__sub">Tải ảnh trực tiếp từ máy tính (JPG, JPEG, PNG, WEBP)</span></div></div>' +
          '<div class="adm-form-card__body"><div id="solImageUploaderHost"></div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span class="adm-field-hint">Thay đổi nội dung, ảnh và trạng thái sẽ tự động đồng bộ sang trang Giải pháp &amp; Đặt lịch tư vấn.</span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="' + (isEdit ? ('solution-detail.html?id=' + encodeURIComponent(s.id)) : 'solutions.html') + '">Hủy bỏ</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary" id="solFormSubmitBtn">' + (isEdit ? 'Lưu thay đổi' : 'Thêm giải pháp') + '</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('solFormPage');
    var errEl = document.getElementById('solFormErr');
    var submitBtn = document.getElementById('solFormSubmitBtn');
    var uploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(document.getElementById('solImageUploaderHost'), {
      baseDir: 'solutions',
      entityLabel: 'hình ảnh dịch vụ',
      initialImage: s ? (s.image || '') : '',
      initialMediaKey: s ? (s.imageMediaKey || (String(s.image || '').indexOf('idb:') === 0 ? s.image : '')) : '',
      initialMeta: s ? (s.imageMeta || null) : null,
      getTitleHint: function () { return form.title ? form.title.value.trim() : ''; }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errEl.hidden = true;
      var basePayload = {
        code: form.code.value.trim() || ('GP-' + String(db.solutions.length + 1).padStart(2, '0')),
        category: form.category.value.trim(),
        title: form.title.value.trim(),
        status: form.status.value,
        content: form.content.value.trim(),
        editedInAdmin: true
      };
      if (!basePayload.title || !basePayload.category || !basePayload.content) {
        errEl.textContent = 'Vui lòng điền đầy đủ Danh mục, Tên dịch vụ/giải pháp và Nội dung.';
        errEl.hidden = false;
        return;
      }
      if (submitBtn) submitBtn.disabled = true;
      uploader.commit().then(function (imgRes) {
        var payload = Object.assign({}, basePayload, {
          slug: (isEdit && s.slug) ? s.slug : (global.CASIC_STORAGE_SERVICE ? global.CASIC_STORAGE_SERVICE.slugifyVN(basePayload.title) : ('giai-phap-' + Date.now())),
          image: imgRes.image || 'image/solutions/01-tai-san-tri-tue.jpg',
          imageMediaKey: imgRes.imageMediaKey || '',
          imageTargetPath: imgRes.imageTargetPath || imgRes.image || '',
          imageMeta: imgRes.imageMeta || null
        });
        DS.upsertItem('solutions', isEdit ? s.id : null, payload, { module: 'CMS Giải pháp', prefix: 'sol', action: 'Thay đổi nội dung', detail: (isEdit ? 'Cập nhật giải pháp ' : 'Thêm giải pháp ') + payload.title });
        UI.go('solutions.html', isEdit ? 'Đã cập nhật giải pháp.' : 'Đã thêm giải pháp mới.', 'success');
      }).catch(function (err) {
        if (submitBtn) submitBtn.disabled = false;
        errEl.textContent = (err && err.message) || 'Không thể xử lý hình ảnh dịch vụ.';
        errEl.hidden = false;
      });
    });
  }

  function renderSolutionDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var s = db.solutions.find(function (x) { return x.id === ctx.id; });
    if (!s) { UI.renderNotFound(container, { backHref: 'solutions.html', backLabel: 'Quay lại Giải pháp' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + UI.esc(s.title) + '</h1><p class="adm-page-sub">' + UI.esc(s.code + ' • ' + s.category) + '</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="solutions.html">← Quay lại Giải pháp</a>' +
          '<a class="adm-btn adm-btn--primary" href="solution-edit.html?id=' + encodeURIComponent(s.id) + '">Chỉnh sửa</a>' +
          '<a class="adm-btn adm-btn--danger-outline" href="solution-delete.html?id=' + encodeURIComponent(s.id) + '">Xóa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-form-layout">' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Chi tiết dịch vụ / giải pháp</h2>' + UI.badge(s.status) + '</div>' +
          '<div class="adm-form-card__body">' +
            '<img src="' + UI.esc(UI.imgUrl(s.image)) + '"' + UI.mediaKeyAttr(s) + ' alt="" style="width:100%;max-height:280px;object-fit:cover;border-radius:12px;border:1px solid var(--adm-border);margin-bottom:14px;">' +
            '<dl class="adm-dl">' +
              '<div class="adm-dl__item"><dt>Mã giải pháp</dt><dd><span class="adm-table__code">' + UI.esc(s.code) + '</span></dd></div>' +
              '<div class="adm-dl__item"><dt>Danh mục</dt><dd>' + UI.esc(s.category) + '</dd></div>' +
              '<div class="adm-dl__item adm-dl__item--full"><dt>Nội dung dịch vụ</dt><dd>' + UI.esc(s.content) + '</dd></div>' +
            '</dl>' +
          '</div>' +
        '</div>' +
      '</div>';
    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
  }

  function renderSolutionDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var s = db.solutions.find(function (x) { return x.id === ctx.id; });
    if (!s) { UI.renderNotFound(container, { backHref: 'solutions.html', backLabel: 'Quay lại Giải pháp' }); return; }

    var check = (global.CASIC_SERVICE_STORE && typeof global.CASIC_SERVICE_STORE.canDelete === 'function')
      ? global.CASIC_SERVICE_STORE.canDelete(s.id)
      : { ok: true, refCount: 0 };

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa dịch vụ / giải pháp',
      backHref: 'solutions.html',
      heading: 'Xóa giải pháp "' + s.title + '"?',
      blockMessage: !check.ok ? check.reason : '',
      summary: [
        { label: 'Mã giải pháp', value: s.code },
        { label: 'Danh mục', value: s.category },
        { label: 'Trạng thái', rawHtml: UI.badge(s.status) },
        { label: 'Lịch sử tư vấn liên quan', value: (check.refCount || 0) + ' yêu cầu' }
      ],
      altActionHtml:
        '<button type="button" class="adm-btn adm-btn--gold" id="solHideInsteadBtn">Ẩn dịch vụ khỏi Website</button>' +
        '<button type="button" class="adm-btn adm-btn--outline" id="solDeactInsteadBtn">Ngừng hoạt động</button>',
      onMount: function () {
        var hBtn = document.getElementById('solHideInsteadBtn');
        if (hBtn) {
          hBtn.addEventListener('click', function () {
            DS.upsertItem('solutions', s.id, { status: 'hidden' }, { module: 'CMS Giải pháp', detail: 'Ẩn dịch vụ ' + s.title });
            UI.go('solutions.html', 'Đã ẩn dịch vụ "' + s.title + '" khỏi Website.', 'info');
          });
        }
        var dBtn = document.getElementById('solDeactInsteadBtn');
        if (dBtn) {
          dBtn.addEventListener('click', function () {
            DS.upsertItem('solutions', s.id, { status: 'inactive' }, { module: 'CMS Giải pháp', detail: 'Ngừng hoạt động dịch vụ ' + s.title });
            UI.go('solutions.html', 'Đã ngừng hoạt động dịch vụ "' + s.title + '".', 'info');
          });
        }
      },
      onConfirm: function () {
        var res = DS.deleteItem('solutions', s.id, { module: 'CMS Giải pháp', detail: 'Xóa giải pháp ' + s.title });
        if (!res.ok) { UI.toast(res.message, 'danger'); return; }
        UI.go('solutions.html', 'Đã xóa giải pháp ' + s.code + '.', 'success');
      }
    });
  }

  /* ======================== 6. THƯ VIỆN HÌNH ẢNH & TÀI LIỆU (5 PAGES) ======================== */
  function renderMediaList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var media = (db.cms && Array.isArray(db.cms.media)) ? db.cms.media : [];
    var cats = Array.from(new Set(media.map(function (m) { return m.category; })));
    var filtered = media.filter(function (m) {
      if (mediaState.cat !== 'all' && m.category !== mediaState.cat) return false;
      if (mediaState.q && (m.title + ' ' + m.category + ' ' + m.url).toLowerCase().indexOf(mediaState.q.toLowerCase()) === -1) return false;
      return true;
    });

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Thư viện Hình ảnh &amp; Tài liệu</h1><p class="adm-page-sub">Quản lý tài nguyên hình ảnh cơ sở, phòng họp, sự kiện và tài liệu truyền thông CASIC.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--primary" href="media-create.html">+ Thêm hình ảnh / tài liệu</a></div>' +
      '</div>' +
      renderCmsTabs('media', db) +
      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="medSearchIn" placeholder="Tìm tiêu đề, đường dẫn..." value="' + UI.esc(mediaState.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="mediaCatSel">' +
            '<option value="all">Tất cả danh mục (' + media.length + ')</option>' +
            cats.map(function (c) { return '<option value="' + UI.esc(c) + '"' + (mediaState.cat === c ? ' selected' : '') + '>' + UI.esc(c) + '</option>'; }).join('') +
          '</select>' +
        '</div>' +
        '<div class="adm-card__body"><div class="adm-media-grid">' +
          (filtered.length ? filtered.map(function (m) {
            return '<div class="adm-media-card">' +
              '<a href="media-detail.html?id=' + encodeURIComponent(m.id) + '" style="display:block;"><img src="' + UI.esc(UI.imgUrl(m.url)) + '"' + UI.mediaKeyAttr(m) + ' alt="' + UI.esc(m.title) + '"></a>' +
              '<div class="adm-media-card__body">' +
                '<div class="adm-media-card__title">' + UI.esc(m.title) + '</div>' +
                '<div class="adm-media-card__meta">' + UI.esc(m.category) + '</div>' +
                '<div class="adm-row-actions" style="margin-top:8px;">' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="media-detail.html?id=' + encodeURIComponent(m.id) + '">Xem</a>' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="media-edit.html?id=' + encodeURIComponent(m.id) + '">Sửa</a>' +
                  '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="media-delete.html?id=' + encodeURIComponent(m.id) + '">Xóa</a>' +
                '</div>' +
              '</div>' +
            '</div>';
          }).join('') : '<div class="adm-empty">Không có mục hình ảnh / tài liệu phù hợp.</div>') +
        '</div></div>' +
      '</div>';

    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
    document.getElementById('medSearchIn').addEventListener('input', function (e) { mediaState.q = e.target.value; renderMediaList(container, ctx); });
    document.getElementById('mediaCatSel').addEventListener('change', function (e) { mediaState.cat = e.target.value; renderMediaList(container, ctx); });
  }

  function renderMediaForm(container, ctx, isEdit) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var m = isEdit ? DS.getMediaItem(ctx.id) : null;
    if (isEdit && !m) { UI.renderNotFound(container, { backHref: 'media.html', backLabel: 'Quay lại Thư viện' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + (isEdit ? 'Chỉnh sửa mục thư viện' : 'Thêm hình ảnh / tài liệu mới') + '</h1><p class="adm-page-sub">Khai báo tiêu đề, danh mục phân loại và đường dẫn tệp hình ảnh / tài liệu.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="media.html">← Quay lại Thư viện</a></div>' +
      '</div>' +
      '<form id="medFormPage" class="adm-form-layout" novalidate>' +
        '<div id="medFormErr" class="adm-alert adm-alert--danger" hidden></div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">1. Thông tin hình ảnh / tài liệu</h2></div>' +
          '<div class="adm-form-card__body"><div class="adm-form-grid">' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Tiêu đề <span class="adm-req">*</span></label><input class="adm-input" name="title" required value="' + UI.esc(m ? m.title : '') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Danh mục</label><input class="adm-input" name="category" value="' + UI.esc(m ? m.category : 'Cơ sở vật chất') + '"></div>' +
            '<div class="adm-field adm-field--full"><label class="adm-label">Mô tả ghi chú</label><textarea class="adm-textarea" name="note">' + UI.esc(m ? (m.note || '') : '') + '</textarea></div>' +
          '</div></div>' +
        '</div>' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><div><h2 class="adm-form-card__title">2. Tải ảnh lên (Upload) hoặc Lấy đường dẫn (URL)</h2><span class="adm-form-card__sub">Hiển thị xem trước hình ảnh trực tiếp trước khi lưu vào thư viện</span></div></div>' +
          '<div class="adm-form-card__body"><div id="medImageUploaderHost"></div></div>' +
        '</div>' +
        '<div class="adm-form-footer">' +
          '<span></span>' +
          '<div class="adm-form-footer__actions">' +
            '<a class="adm-btn adm-btn--outline" href="' + (isEdit ? ('media-detail.html?id=' + encodeURIComponent(m.id)) : 'media.html') + '">Hủy bỏ</a>' +
            '<button type="submit" class="adm-btn adm-btn--primary" id="medSubmitBtn">' + (isEdit ? 'Lưu thay đổi' : 'Thêm vào thư viện') + '</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('medFormPage');
    var errEl = document.getElementById('medFormErr');
    var submitBtn = document.getElementById('medSubmitBtn');
    var uploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(document.getElementById('medImageUploaderHost'), {
      baseDir: 'media',
      entityLabel: 'hình ảnh thư viện',
      initialImage: m ? (m.url || '') : '',
      initialMediaKey: m ? (m.imageMediaKey || (String(m.url || '').indexOf('idb:') === 0 ? m.url : '')) : '',
      initialMeta: m ? (m.imageMeta || null) : null,
      getTitleHint: function () { return form.title ? form.title.value.trim() : ''; }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errEl.hidden = true;
      var payload = {
        title: form.title.value.trim(),
        category: form.category.value.trim() || 'Chung',
        note: form.note.value.trim()
      };
      if (!payload.title) {
        errEl.textContent = 'Vui lòng nhập Tiêu đề hình ảnh / tài liệu.';
        errEl.hidden = false;
        return;
      }
      submitBtn.disabled = true;
      uploader.commit().then(function (imgRes) {
        var finalUrl = imgRes.image || '';
        if (!finalUrl) {
          submitBtn.disabled = false;
          errEl.textContent = 'Vui lòng tải ảnh lên hoặc nhập đường dẫn (URL) hình ảnh hợp lệ.';
          errEl.hidden = false;
          return;
        }
        payload.url = finalUrl;
        payload.imageMediaKey = imgRes.imageMediaKey || '';
        payload.imageTargetPath = imgRes.imageTargetPath || finalUrl;
        payload.imageMeta = imgRes.imageMeta || null;
        DS.upsertMediaItem(isEdit ? m.id : null, payload);
        UI.go('media.html', isEdit ? 'Đã cập nhật mục thư viện.' : 'Đã thêm mới vào thư viện.', 'success');
      }).catch(function (err) {
        submitBtn.disabled = false;
        errEl.textContent = (err && err.message) || 'Không thể xử lý hình ảnh thư viện.';
        errEl.hidden = false;
      });
    });
  }

  function renderMediaDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var m = DS.getMediaItem(ctx.id);
    if (!m) { UI.renderNotFound(container, { backHref: 'media.html', backLabel: 'Quay lại Thư viện' }); return; }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + UI.esc(m.title) + '</h1><p class="adm-page-sub">' + UI.esc(m.category) + '</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="media.html">← Quay lại Thư viện</a>' +
          '<a class="adm-btn adm-btn--primary" href="media-edit.html?id=' + encodeURIComponent(m.id) + '">Chỉnh sửa</a>' +
          '<a class="adm-btn adm-btn--danger-outline" href="media-delete.html?id=' + encodeURIComponent(m.id) + '">Xóa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-form-layout">' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Xem trước hình ảnh / tài liệu</h2></div>' +
          '<div class="adm-form-card__body">' +
            '<img src="' + UI.esc(UI.imgUrl(m.url)) + '"' + UI.mediaKeyAttr(m) + ' alt="' + UI.esc(m.title) + '" style="width:100%;max-height:420px;object-fit:contain;background:var(--adm-surface-alt);border-radius:12px;border:1px solid var(--adm-border);margin-bottom:14px;">' +
            '<dl class="adm-dl">' +
              '<div class="adm-dl__item"><dt>Tiêu đề</dt><dd>' + UI.esc(m.title) + '</dd></div>' +
              '<div class="adm-dl__item"><dt>Danh mục</dt><dd>' + UI.esc(m.category) + '</dd></div>' +
              '<div class="adm-dl__item adm-dl__item--full"><dt>Đường dẫn tệp</dt><dd><code>' + UI.esc(m.imageTargetPath || m.url) + '</code></dd></div>' +
              (m.note ? '<div class="adm-dl__item adm-dl__item--full"><dt>Ghi chú</dt><dd>' + UI.esc(m.note) + '</dd></div>' : '') +
            '</dl>' +
          '</div>' +
        '</div>' +
      '</div>';
    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
  }

  function renderMediaDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var m = DS.getMediaItem(ctx.id);
    if (!m) { UI.renderNotFound(container, { backHref: 'media.html', backLabel: 'Quay lại Thư viện' }); return; }

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa mục thư viện',
      backHref: 'media.html',
      heading: 'Xóa "' + m.title + '" khỏi thư viện?',
      summary: [
        { label: 'Tiêu đề', value: m.title },
        { label: 'Danh mục', value: m.category },
        { label: 'Đường dẫn', value: m.url, full: true }
      ],
      onConfirm: function () {
        DS.deleteMediaItem(m.id);
        UI.go('media.html', 'Đã xóa mục khỏi thư viện.', 'success');
      }
    });
  }

  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES['cms-home'] = { render: renderHome };
  global.CASIC_ADMIN_MODULES['cms-about'] = { render: renderAboutUnified };
  global.CASIC_ADMIN_MODULES['cms-contact'] = { render: renderContactCms };

  global.CASIC_ADMIN_MODULES.news = { render: renderNewsList };
  global.CASIC_ADMIN_MODULES['news-create'] = { render: function (c, ctx) { renderNewsForm(c, ctx, false); } };
  global.CASIC_ADMIN_MODULES['news-edit'] = { render: function (c, ctx) { renderNewsForm(c, ctx, true); } };
  global.CASIC_ADMIN_MODULES['news-detail'] = { render: renderNewsDetail };
  global.CASIC_ADMIN_MODULES['news-delete'] = { render: renderNewsDelete };

  global.CASIC_ADMIN_MODULES.solutions = { render: renderSolutionsList };
  global.CASIC_ADMIN_MODULES['solution-create'] = { render: function (c, ctx) { renderSolutionForm(c, ctx, false); } };
  global.CASIC_ADMIN_MODULES['solution-edit'] = { render: function (c, ctx) { renderSolutionForm(c, ctx, true); } };
  global.CASIC_ADMIN_MODULES['solution-detail'] = { render: renderSolutionDetail };
  global.CASIC_ADMIN_MODULES['solution-delete'] = { render: renderSolutionDelete };

  global.CASIC_ADMIN_MODULES.media = { render: renderMediaList };
  global.CASIC_ADMIN_MODULES['media-create'] = { render: function (c, ctx) { renderMediaForm(c, ctx, false); } };
  global.CASIC_ADMIN_MODULES['media-edit'] = { render: function (c, ctx) { renderMediaForm(c, ctx, true); } };
  global.CASIC_ADMIN_MODULES['media-detail'] = { render: renderMediaDetail };
  global.CASIC_ADMIN_MODULES['media-delete'] = { render: renderMediaDelete };
})(window);
