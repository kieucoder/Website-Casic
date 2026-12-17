/* ============================================================================
   CASIC ADMIN — DEDICATED NEWS MANAGEMENT MODULE (PURE MPA/SPA — ZERO LARGE MODALS)
   File: admin/modules/news-manager.js
   Pages:
     - news (Danh sách bài viết + 4 KPI + Tìm kiếm/Lọc đa tiêu chí + 9 cột + Phân trang)
     - news-create & news-edit (Soạn thảo 2 cột: Rich Text Editor, Multi-Image Gallery,
       Chọn ảnh từ thư viện, SEO mở rộng, Xem trước, Xác nhận xuất bản nội tuyến)
     - news-detail (Chi tiết bài viết)
     - news-delete (Xác nhận xóa bài viết / chuyển sang ẩn)
     - news-categories (Quản lý 08+ danh mục tin tức + bảo vệ chuyển danh mục khi xóa)
     - news-media (Thư viện hình ảnh + chống trùng lặp bản sao + Lightbox xem ảnh lớn)
   ============================================================================ */

(function (global) {
  'use strict';

  var PREVIEW_STORAGE_KEY = 'casic_news_preview_draft_v1';
  var VIEWS_STORAGE_KEY = 'casic_news_views_v1';

  var listState = {
    q: '',
    category: 'all',
    status: 'all',
    author: 'all',
    date: '',
    page: 1,
    pageSize: 8
  };

  var catState = { q: '', editingId: null, deletingId: null, showForm: false };
  var mediaState = { q: '', format: 'all', sort: 'newest', renamingId: null, serverSynced: false };

  function slugify(str) {
    if (global.CASIC_STORAGE_SERVICE && typeof global.CASIC_STORAGE_SERVICE.slugifyVN === 'function') {
      return global.CASIC_STORAGE_SERVICE.slugifyVN(str || '');
    }
    return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  function formatBytes(bytes) {
    var b = Number(bytes || 0);
    if (!b) return '—';
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
    return (b / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function getArticleViews(art) {
    var base = Number(art && art.views) || 0;
    try {
      var raw = localStorage.getItem(VIEWS_STORAGE_KEY);
      if (raw) {
        var map = JSON.parse(raw) || {};
        var bySlug = art && art.slug ? (Number(map[art.slug]) || 0) : 0;
        var byId = art && art.id ? (Number(map[art.id]) || 0) : 0;
        return base + Math.max(bySlug, byId);
      }
    } catch (_) {}
    return base;
  }

  function getNewsCategories(db) {
    var cats = Array.isArray(db && db.newsCategories) ? db.newsCategories : [];
    return cats;
  }

  function stripHtmlToPlain(html) {
    var div = document.createElement('div');
    div.innerHTML = String(html || '');
    return (div.textContent || div.innerText || '').replace(/\s+\n/g, '\n').trim();
  }

  function plainTextToHtml(text) {
    var s = String(text || '').trim();
    if (!s) return '';
    if (/<(p|h1|h2|h3|ul|ol|figure|blockquote)\b/i.test(s)) return s;
    return s.split(/\n{2,}/).map(function (para) {
      return '<p>' + global.CASIC_ADMIN_UI.esc(para.trim()).replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }

  function renderNewsModuleTabs(activeKey, db) {
    var catsCount = getNewsCategories(db).length;
    var mediaCount = ((db.cms && db.cms.media) || []).length;
    var tabs = [
      { key: 'news', href: 'news.html', label: 'Danh sách bài viết', count: (db.articles || []).length },
      { key: 'news-categories', href: 'news-categories.html', label: 'Danh mục tin tức', count: catsCount },
      { key: 'news-media', href: 'news-media.html', label: 'Thư viện hình ảnh', count: mediaCount }
    ];
    return '<div class="adm-tabs">' + tabs.map(function (t) {
      return '<a class="adm-tab' + (t.key === activeKey ? ' is-active' : '') + '" href="' + t.href + '" style="text-decoration:none;">' +
        t.label + ' <span class="adm-tab__count">' + t.count + '</span></a>';
    }).join('') + '</div>';
  }

  function syncServerMediaToStore(DS) {
    if (!global.CASIC_MEDIA_STORE || typeof global.CASIC_MEDIA_STORE.fetchServerMedia !== 'function') {
      return Promise.resolve([]);
    }
    return global.CASIC_MEDIA_STORE.fetchServerMedia().then(function (srvItems) {
      if (Array.isArray(srvItems) && srvItems.length && DS && typeof DS.registerMediaAsset === 'function') {
        srvItems.forEach(function (item) {
          DS.registerMediaAsset({
            id: item.id,
            title: item.title || item.fileName,
            fileName: item.fileName,
            url: item.url,
            imageMediaKey: '',
            category: item.category || 'Tin tức',
            format: item.format || 'JPG',
            sizeBytes: item.sizeBytes || 0,
            dimensions: item.dimensions || '—',
            uploadedAt: item.uploadedAt,
            serverStored: true
          });
        });
      }
      return srvItems;
    }).catch(function () { return []; });
  }

  function countMediaReferences(articles, mediaItem) {
    if (!mediaItem || !Array.isArray(articles)) return [];
    var u = String(mediaItem.url || '').trim().replace(/^(\.\.\/)+/, '');
    var mk = String(mediaItem.imageMediaKey || '').trim();
    return articles.filter(function (a) {
      if (!a) return false;
      var cover = String(a.image || '').trim().replace(/^(\.\.\/)+/, '');
      if (u && cover === u) return true;
      if (mk && a.imageMediaKey === mk) return true;
      if (u && a.contentHtml && String(a.contentHtml).indexOf(u) !== -1) return true;
      if (Array.isArray(a.gallery) && a.gallery.some(function (g) {
        if (!g) return false;
        var gs = String(g.src || g.url || '').trim().replace(/^(\.\.\/)+/, '');
        return (u && gs === u) || (mk && g.mediaKey === mk);
      })) return true;
      return false;
    });
  }

  function uploadFilesToCasicServer(files, onProgress) {
    var list = Array.from(files || []);
    if (!list.length) return Promise.reject(new Error('Chưa chọn tệp hình ảnh.'));
    if (!global.CASIC_MEDIA_STORE || typeof global.CASIC_MEDIA_STORE.uploadToServer !== 'function') {
      return Promise.reject(new Error('Chưa tải được module upload máy chủ (CASIC_MEDIA_STORE).'));
    }
    return global.CASIC_MEDIA_STORE.uploadToServer(list, {
      category: 'Tin tức',
      onProgress: onProgress
    }).then(function (savedList) {
      return savedList.map(function (saved) {
        return {
          id: saved.id,
          fileName: saved.fileName,
          title: saved.title || saved.fileName.replace(/\.[^.]+$/, ''),
          url: saved.url,
          imageMediaKey: '',
          dimensions: saved.dimensions || '—',
          format: saved.format || 'JPG',
          sizeBytes: saved.sizeBytes || 0,
          uploadedAt: saved.uploadedAt,
          serverStored: true,
          fingerprint: saved.url
        };
      });
    });
  }

  /* ==========================================================================
     1. TRANG DANH SÁCH BÀI VIẾT (admin/news.html)
     ========================================================================== */
  function renderNewsList(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var all = Array.isArray(db.articles) ? db.articles : [];
    var categories = getNewsCategories(db);

    // 4 Real KPI Counts
    var totalCount = all.length;
    var pubCount = all.filter(function (a) { return a.status === 'published'; }).length;
    var draftCount = all.filter(function (a) { return a.status === 'draft'; }).length;
    var pendingPubCount = all.filter(function (a) { return a.status === 'pending_publish'; }).length;
    var hiddenCount = all.filter(function (a) { return a.status === 'hidden' || a.status === 'inactive'; }).length;

    // Dynamic Author List
    var authors = Array.from(new Set(all.map(function (a) { return String(a.author || 'Ban Biên tập CASIC').trim(); }).filter(Boolean)));
    var catNames = Array.from(new Set(
      categories.map(function (c) { return c.name; })
        .concat(all.map(function (a) { return a.category; }).filter(Boolean))
    ));

    var filtered = all.filter(function (a) {
      if (listState.category !== 'all' && a.category !== listState.category) return false;
      if (listState.status !== 'all') {
        if (listState.status === 'hidden' && a.status !== 'hidden' && a.status !== 'inactive') return false;
        else if (listState.status !== 'hidden' && a.status !== listState.status) return false;
      }
      if (listState.author !== 'all' && String(a.author || 'Ban Biên tập CASIC').trim() !== listState.author) return false;
      if (listState.date && String(a.publishedAt || '').slice(0, 10) !== listState.date) return false;
      if (listState.q) {
        var hay = (a.title + ' ' + (a.slug || '') + ' ' + (a.category || '') + ' ' + (a.author || '')).toLowerCase();
        if (hay.indexOf(listState.q.toLowerCase()) === -1) return false;
      }
      return true;
    });

    var pg = UI.paginate(filtered, listState.page, listState.pageSize);
    listState.page = pg.page;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div>' +
          '<h1 class="adm-page-title">Quản lý tin tức</h1>' +
          '<p class="adm-page-sub">Quản lý, biên tập và xuất bản các bài viết trên website CASIC.</p>' +
        '</div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--primary" href="news-create.html">+ Viết bài mới</a>' +
        '</div>' +
      '</div>' +
      renderNewsModuleTabs('news', db) +

      // 4 KPI Cards (strictly computed from real stored data)
      '<div class="adm-kpi-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:18px;">' +
        '<div class="adm-kpi adm-kpi--blue"><div class="adm-kpi__top"><span class="adm-kpi__label">Tổng bài viết</span></div><div class="adm-kpi__val">' + totalCount + '</div><div class="adm-kpi__sub">' + pendingPubCount + ' bài chờ xuất bản</div></div>' +
        '<div class="adm-kpi adm-kpi--green"><div class="adm-kpi__top"><span class="adm-kpi__label">Đã xuất bản</span></div><div class="adm-kpi__val">' + pubCount + '</div><div class="adm-kpi__sub">Đang hiển thị trên website CASIC</div></div>' +
        '<div class="adm-kpi adm-kpi--gold"><div class="adm-kpi__top"><span class="adm-kpi__label">Bản nháp</span></div><div class="adm-kpi__val">' + draftCount + '</div><div class="adm-kpi__sub">Đang biên tập, chưa công khai</div></div>' +
        '<div class="adm-kpi adm-kpi--red"><div class="adm-kpi__top"><span class="adm-kpi__label">Đã ẩn</span></div><div class="adm-kpi__val">' + hiddenCount + '</div><div class="adm-kpi__sub">Tạm ẩn khỏi cổng tin tức</div></div>' +
      '</div>' +

      '<div class="adm-card">' +
        '<div class="adm-toolbar" style="flex-wrap:wrap;">' +
          '<div class="adm-search-field" style="min-width:220px;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="anmSearchIn" placeholder="Tìm theo tiêu đề bài viết..." value="' + UI.esc(listState.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="anmCatFilter"><option value="all">Tất cả danh mục</option>' +
            catNames.map(function (c) { return '<option value="' + UI.esc(c) + '"' + (listState.category === c ? ' selected' : '') + '>' + UI.esc(c) + '</option>'; }).join('') +
          '</select>' +
          '<select class="adm-filter-select" id="anmStatusFilter">' +
            '<option value="all">Tất cả trạng thái</option>' +
            '<option value="published"' + (listState.status === 'published' ? ' selected' : '') + '>Đã xuất bản</option>' +
            '<option value="draft"' + (listState.status === 'draft' ? ' selected' : '') + '>Bản nháp</option>' +
            '<option value="pending_publish"' + (listState.status === 'pending_publish' ? ' selected' : '') + '>Chờ xuất bản</option>' +
            '<option value="hidden"' + (listState.status === 'hidden' ? ' selected' : '') + '>Đã ẩn</option>' +
          '</select>' +
          '<select class="adm-filter-select" id="anmAuthorFilter"><option value="all">Tất cả tác giả</option>' +
            authors.map(function (au) { return '<option value="' + UI.esc(au) + '"' + (listState.author === au ? ' selected' : '') + '>' + UI.esc(au) + '</option>'; }).join('') +
          '</select>' +
          '<input type="date" class="adm-filter-input" id="anmDateFilter" title="Lọc theo ngày xuất bản" value="' + UI.esc(listState.date) + '">' +
          '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" id="anmClearFilters">Xóa bộ lọc</button>' +
        '</div>' +

        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Ảnh</th><th>Tiêu đề bài viết</th><th>Danh mục</th><th>Tác giả</th><th>Ngày tạo</th><th>Ngày xuất bản</th><th>Lượt xem</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (pg.items.length ? pg.items.map(function (a) {
              var isPub = a.status === 'published';
              var views = getArticleViews(a);
              var previewHref = '../chi-tiet-tin-tuc.html?id=' + encodeURIComponent(a.id) + (isPub ? '' : '&preview=1');
              return '<tr>' +
                '<td><img class="adm-table__thumb" src="' + UI.esc(UI.imgUrl(a.image)) + '"' + UI.mediaKeyAttr(a) + ' alt=""></td>' +
                '<td style="max-width:290px;">' +
                  '<span class="adm-table__primary">' + UI.esc(a.title) + '</span>' +
                  '<span class="adm-table__sub">' +
                    (a.featured ? '<span class="adm-badge adm-badge--gold" style="margin-right:5px;">Nổi bật</span>' : '') +
                    (a.isDemoSample ? '<span class="adm-badge adm-badge--neutral" style="margin-right:5px;">Dữ liệu mẫu</span>' : '') +
                    UI.esc(a.slug || '') +
                  '</span>' +
                '</td>' +
                '<td><span class="adm-badge adm-badge--info">' + UI.esc(a.category || 'Tin tức CASIC') + '</span></td>' +
                '<td>' + UI.esc(a.author || 'Ban Biên tập CASIC') + '</td>' +
                '<td style="white-space:nowrap;">' + UI.formatDateVN(a.createdAt || a.publishedAt) + '</td>' +
                '<td style="white-space:nowrap;">' + UI.formatDateVN(a.publishedAt) + '</td>' +
                '<td><strong>' + views + '</strong></td>' +
                '<td>' + UI.badge(a.status || 'draft') + '</td>' +
                '<td><div class="adm-row-actions">' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="news-detail.html?id=' + encodeURIComponent(a.id) + '">Chi tiết</a>' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="news-create.html?id=' + encodeURIComponent(a.id) + '">Sửa</a>' +
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="' + previewHref + '" target="_blank" rel="noopener">Xem trước</a>' +
                  '<button type="button" class="adm-btn ' + (isPub ? 'adm-btn--outline' : 'adm-btn--success') + ' adm-btn--xs" data-anm-toggle="' + UI.esc(a.id) + '">' + (isPub ? 'Ẩn' : 'Xuất bản') + '</button>' +
                  '<a class="adm-btn adm-btn--danger-outline adm-btn--xs" href="news-delete.html?id=' + encodeURIComponent(a.id) + '">Xóa</a>' +
                '</div></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="9"><div class="adm-empty"><div class="adm-empty__title">Không tìm thấy bài viết phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +

        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:0 16px 12px;">' +
          '<div style="display:flex;align-items:center;gap:8px;font-size:0.8rem;color:var(--adm-muted);">' +
            '<span>Hiển thị:</span>' +
            '<select class="adm-filter-select" id="anmPageSizeSel" style="height:32px;padding:0 8px;">' +
              [6, 8, 10, 20, 50].map(function (sz) { return '<option value="' + sz + '"' + (listState.pageSize === sz ? ' selected' : '') + '>' + sz + ' bài/trang</option>'; }).join('') +
            '</select>' +
          '</div>' +
          '<div style="flex:1;">' + UI.renderPaginationHtml(pg) + '</div>' +
        '</div>' +
      '</div>';

    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
    UI.bindPagination(container, function (p) { listState.page = p; renderNewsList(container, ctx); });

    document.getElementById('anmSearchIn').addEventListener('input', function (e) { listState.q = e.target.value; listState.page = 1; renderNewsList(container, ctx); });
    document.getElementById('anmCatFilter').addEventListener('change', function (e) { listState.category = e.target.value; listState.page = 1; renderNewsList(container, ctx); });
    document.getElementById('anmStatusFilter').addEventListener('change', function (e) { listState.status = e.target.value; listState.page = 1; renderNewsList(container, ctx); });
    document.getElementById('anmAuthorFilter').addEventListener('change', function (e) { listState.author = e.target.value; listState.page = 1; renderNewsList(container, ctx); });
    document.getElementById('anmDateFilter').addEventListener('change', function (e) { listState.date = e.target.value; listState.page = 1; renderNewsList(container, ctx); });
    document.getElementById('anmPageSizeSel').addEventListener('change', function (e) { listState.pageSize = parseInt(e.target.value, 10) || 8; listState.page = 1; renderNewsList(container, ctx); });
    document.getElementById('anmClearFilters').addEventListener('click', function () {
      listState.q = '';
      listState.category = 'all';
      listState.status = 'all';
      listState.author = 'all';
      listState.date = '';
      listState.page = 1;
      renderNewsList(container, ctx);
    });

    container.querySelectorAll('[data-anm-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-anm-toggle');
        var target = all.find(function (x) { return x.id === id; });
        if (!target) return;
        var nextStatus = target.status === 'published' ? 'hidden' : 'published';
        var patch = { status: nextStatus, editedInAdmin: true };
        if (nextStatus === 'published' && !target.publishedAt) {
          patch.publishedAt = new Date().toISOString().slice(0, 10);
        }
        DS.upsertItem('articles', target.id, patch, {
          module: 'Quản lý tin tức',
          action: 'Thay đổi nội dung',
          detail: (nextStatus === 'published' ? 'Xuất bản bài viết: ' : 'Ẩn bài viết: ') + target.title
        });
        UI.toast(nextStatus === 'published' ? 'Đã xuất bản bài viết lên website CASIC!' : 'Đã ẩn bài viết khỏi website công khai.', 'success');
        ctx.refresh();
      });
    });
  }

  /* ==========================================================================
     2. TRANG SOẠN THẢO BÀI VIẾT 2 CỘT (news-create.html & news-edit.html?id=...)
     ========================================================================== */
  function renderNewsComposer(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var editId = ctx.id || UI.getQueryParam('id') || '';
    var art = editId ? (db.articles || []).find(function (x) { return x.id === editId; }) : null;
    if (editId && !art) {
      UI.renderNotFound(container, { backHref: 'news.html', backLabel: 'Quay lại Danh sách bài viết' });
      return;
    }
    var isEdit = Boolean(art);
    var categories = getNewsCategories(db).filter(function (c) { return c.status !== 'inactive' || (art && c.name === art.category); });
    if (!categories.length) {
      categories = [{ name: 'Tin tức CASIC' }, { name: 'Hoạt động CASIC' }];
    }

    // Optional pre-selected cover / body image coming from news-media.html
    var coverMediaId = UI.getQueryParam('coverMediaId');
    var insertMediaId = UI.getQueryParam('insertMediaId');
    var mediaList = (db.cms && Array.isArray(db.cms.media)) ? db.cms.media : [];
    var preCover = coverMediaId ? mediaList.find(function (m) { return m.id === coverMediaId; }) : null;
    var preInsert = insertMediaId ? mediaList.find(function (m) { return m.id === insertMediaId; }) : null;

    var initialCoverImg = preCover ? (preCover.url || preCover.imageMediaKey) : (art ? (art.image || '') : '');
    var initialCoverKey = preCover ? (preCover.imageMediaKey || (String(preCover.url || '').indexOf('idb:') === 0 ? preCover.url : '')) : (art ? (art.imageMediaKey || (String(art.image || '').indexOf('idb:') === 0 ? art.image : '')) : '');
    var initialHtml = art ? (art.contentHtml || plainTextToHtml(art.content || '')) : '';
    if (preInsert && !isEdit) {
      var preSrc = UI.imgUrl(preInsert.url);
      var preKey = preInsert.imageMediaKey ? (' data-media-key="' + UI.esc(preInsert.imageMediaKey) + '"') : '';
      initialHtml += '<figure><img src="' + UI.esc(preSrc) + '"' + preKey + ' alt="' + UI.esc(preInsert.title || '') + '"><figcaption>' + UI.esc(preInsert.title || '') + '</figcaption></figure>';
    }

    var galleryItems = (art && Array.isArray(art.gallery)) ? art.gallery.map(function (g) { return Object.assign({}, g); }) : [];
    var seoObj = (art && art.seo) || {};
    var slugManuallyEdited = isEdit && Boolean(art.slug);

    if (isEdit && global.CASIC_ADMIN_SHELL && typeof global.CASIC_ADMIN_SHELL.renderBreadcrumb === 'function') {
      document.title = 'Chỉnh sửa bài viết — CASIC ADMIN';
      global.CASIC_ADMIN_SHELL.renderBreadcrumb([
        { label: 'Quản lý tin tức', href: 'news.html' },
        { label: 'Chỉnh sửa bài viết' }
      ]);
    }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div>' +
          '<h1 class="adm-page-title">' + (isEdit ? 'Chỉnh sửa bài viết' : 'Viết bài mới') + '</h1>' +
          '<p class="adm-page-sub">Soạn thảo nội dung đa phương tiện, chèn hình ảnh, thiết lập SEO và đồng bộ trực tiếp lên website CASIC.</p>' +
        '</div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="news.html">← Quay lại danh sách</a>' +
        '</div>' +
      '</div>' +

      '<form id="anmComposerForm" novalidate>' +
        '<div id="anmFormErr" class="adm-alert adm-alert--danger" style="margin-bottom:14px;" hidden></div>' +
        '<div id="anmPublishConfirmBar" class="anm-confirm-bar" hidden>' +
          '<div><strong>Xác nhận xuất bản bài viết?</strong><div style="font-size:0.82rem;color:var(--adm-muted);margin-top:2px;">Bài viết sẽ hiển thị công khai ngay trên trang Tin tức và Trang chủ website CASIC.</div></div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" id="anmCancelPubBtn">Hủy</button>' +
            '<button type="button" class="adm-btn adm-btn--success adm-btn--sm" id="anmConfirmPubBtn">Xác nhận xuất bản ngay</button>' +
          '</div>' +
        '</div>' +

        '<div class="anm-editor-grid">' +
          // ==================== LEFT COLUMN: MAIN CONTENT ====================
          '<div class="anm-editor-col">' +
            '<div class="adm-form-card">' +
              '<div class="adm-form-card__head"><h2 class="adm-form-card__title">1. Nội dung bài viết</h2></div>' +
              '<div class="adm-form-card__body" style="display:flex;flex-direction:column;gap:14px;">' +
                '<div class="adm-field">' +
                  '<label class="adm-label">Tiêu đề bài viết <span class="adm-req">*</span></label>' +
                  '<input class="adm-input" name="title" id="anmTitleIn" required placeholder="Nhập tiêu đề bài viết rõ ràng, súc tích..." value="' + UI.esc(art ? art.title : '') + '">' +
                '</div>' +
                '<div class="adm-field">' +
                  '<label class="adm-label">Đường dẫn bài viết (Slug)</label>' +
                  '<input class="adm-input" name="slug" id="anmSlugIn" placeholder="tu-dong-tao-tu-tieu-de" value="' + UI.esc(art ? (art.slug || slugify(art.title)) : '') + '">' +
                  '<div class="anm-slug-preview"><span>URL:</span><code id="anmSlugPreview">chi-tiet-tin-tuc.html?slug=' + UI.esc(art ? (art.slug || slugify(art.title)) : 'bai-viet-moi') + '</code></div>' +
                '</div>' +
                '<div class="adm-field">' +
                  '<label class="adm-label">Mô tả ngắn (Sapo)</label>' +
                  '<textarea class="adm-textarea" name="summary" id="anmSummaryIn" rows="3" placeholder="Tóm tắt 2–3 câu nổi bật hiển thị trên thẻ tin và phần mở đầu bài viết...">' + UI.esc(art ? (art.summary || '') : '') + '</textarea>' +
                '</div>' +

                '<div class="adm-field">' +
                  '<label class="adm-label">Nội dung chi tiết <span class="adm-req">*</span></label>' +
                  '<div id="anmWordEditorHost"></div>' +
                '</div>' +
              '</div>' +
            '</div>' +

            // Multi-Image Gallery Upload & Ordering Card
            '<div class="adm-form-card">' +
              '<div class="adm-form-card__head">' +
                '<div><h2 class="adm-form-card__title">2. Thư viện hình ảnh trong bài viết</h2><span class="adm-form-card__sub">Tải nhiều ảnh cùng lúc hoặc chọn từ Thư viện ảnh, sắp xếp thứ tự và chèn nhanh vào nội dung</span></div>' +
                '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                  '<label class="adm-btn adm-btn--primary adm-btn--xs" style="cursor:pointer;">+ Tải nhiều ảnh<input type="file" id="anmGalleryMultiInput" accept="image/jpeg,image/png,image/webp" multiple hidden></label>' +
                  '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" id="anmGalleryInsertAllBtn">Chèn tất cả vào bài</button>' +
                  '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" id="anmGalleryPickLibBtn">Chọn từ thư viện</button>' +
                '</div>' +
              '</div>' +
              '<div class="adm-form-card__body">' +
                '<div id="anmGalleryDropZone" style="border:1.5px dashed var(--adm-border);border-radius:10px;padding:12px 14px;text-align:center;margin-bottom:12px;background:#F8FAFC;cursor:pointer;">' +
                  '<div style="font-size:0.84rem;font-weight:600;color:var(--adm-navy);">Kéo thả nhiều ảnh vào đây hoặc nhấn “+ Tải nhiều ảnh”</div>' +
                  '<div style="font-size:0.76rem;color:var(--adm-muted);margin-top:2px;">Hỗ trợ JPG, JPEG, PNG, WEBP</div>' +
                '</div>' +
                '<div id="anmGalleryUploadProgress" style="margin-bottom:12px;padding:10px 12px;border-radius:10px;background:#EFF6FF;border:1px solid #BFDBFE;" hidden>' +
                  '<div style="display:flex;justify-content:space-between;font-size:0.8rem;font-weight:600;color:#1E40AF;margin-bottom:6px;">' +
                    '<span id="anmGalleryUpLabel">Đang tải ảnh lên máy chủ CASIC...</span>' +
                    '<span id="anmGalleryUpPct">0%</span>' +
                  '</div>' +
                  '<div style="height:6px;background:#DBEAFE;border-radius:999px;overflow:hidden;">' +
                    '<div id="anmGalleryUpBar" style="height:100%;width:0%;background:#1565C0;transition:width 0.15s ease;"></div>' +
                  '</div>' +
                '</div>' +
                '<div id="anmGalleryLibTray" class="anm-picker-tray" hidden></div>' +
                '<div id="anmGalleryList" class="anm-gallery-list"></div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          // ==================== RIGHT COLUMN: META, COVER & SEO ====================
          '<div class="anm-editor-col">' +
            '<div class="adm-form-card">' +
              '<div class="adm-form-card__head">' +
                '<h2 class="adm-form-card__title">Ảnh đại diện bài viết</h2>' +
                '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" id="anmPickCoverLibBtn">Chọn từ thư viện</button>' +
              '</div>' +
              '<div class="adm-form-card__body">' +
                '<div id="anmCoverLibTray" class="anm-picker-tray" style="margin-top:0;margin-bottom:12px;" hidden></div>' +
                '<div id="anmCoverUploaderHost"></div>' +
              '</div>' +
            '</div>' +

            '<div class="adm-form-card">' +
              '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Thông tin xuất bản</h2></div>' +
              '<div class="adm-form-card__body" style="display:flex;flex-direction:column;gap:12px;">' +
                '<div class="adm-field">' +
                  '<label class="adm-label">Danh mục tin tức <span class="adm-req">*</span></label>' +
                  '<select class="adm-select" name="category">' +
                    categories.map(function (c) {
                      return '<option value="' + UI.esc(c.name) + '"' + (art && art.category === c.name ? ' selected' : '') + '>' + UI.esc(c.name) + '</option>';
                    }).join('') +
                  '</select>' +
                '</div>' +
                '<div class="adm-field">' +
                  '<label class="adm-label">Tác giả / Đơn vị đăng tải</label>' +
                  '<input class="adm-input" name="author" value="' + UI.esc(art ? (art.author || 'Ban Biên tập CASIC') : 'Ban Biên tập CASIC') + '">' +
                '</div>' +
                '<div class="adm-field">' +
                  '<label class="adm-label">Trạng thái bài viết</label>' +
                  '<select class="adm-select" name="status" id="anmStatusSel">' +
                    '<option value="draft"' + (!art || art.status === 'draft' ? ' selected' : '') + '>Bản nháp</option>' +
                    '<option value="pending_publish"' + (art && art.status === 'pending_publish' ? ' selected' : '') + '>Chờ xuất bản</option>' +
                    '<option value="published"' + (art && art.status === 'published' ? ' selected' : '') + '>Đã xuất bản</option>' +
                    '<option value="hidden"' + (art && (art.status === 'hidden' || art.status === 'inactive') ? ' selected' : '') + '>Đã ẩn</option>' +
                  '</select>' +
                '</div>' +
                '<div class="adm-field">' +
                  '<label class="adm-label">Ngày xuất bản</label>' +
                  '<input class="adm-input" type="date" name="publishedAt" value="' + UI.esc(art && art.publishedAt ? String(art.publishedAt).slice(0, 10) : new Date().toISOString().slice(0, 10)) + '">' +
                '</div>' +
                '<div class="adm-field">' +
                  '<label class="adm-label">Lên lịch đăng bài (tùy chọn)</label>' +
                  '<input class="adm-input" type="datetime-local" name="scheduledAt" value="' + UI.esc(art && art.scheduledAt ? art.scheduledAt : '') + '">' +
                '</div>' +
                '<label style="display:flex;align-items:center;gap:8px;font-size:0.84rem;font-weight:600;color:var(--adm-navy);cursor:pointer;padding-top:4px;">' +
                  '<input type="checkbox" name="featured" value="1"' + (art && art.featured ? ' checked' : '') + '> Đánh dấu bài viết nổi bật' +
                '</label>' +
              '</div>' +
            '</div>' +

            // Expandable SEO Card
            '<details class="anm-seo-details">' +
              '<summary><span>Cài đặt SEO (Mở rộng)</span><span style="font-size:0.76rem;color:var(--adm-blue);">Tùy chỉnh ▾</span></summary>' +
              '<div class="anm-seo-details__body">' +
                '<div class="adm-field"><label class="adm-label">SEO Title</label><input class="adm-input" name="seoTitle" placeholder="Mặc định lấy theo tiêu đề bài viết" value="' + UI.esc(seoObj.title || '') + '"></div>' +
                '<div class="adm-field"><label class="adm-label">SEO Description</label><textarea class="adm-textarea" name="seoDescription" rows="3" placeholder="Mặc định lấy theo mô tả ngắn (140–160 ký tự)">' + UI.esc(seoObj.description || '') + '</textarea></div>' +
                '<div class="adm-field"><label class="adm-label">SEO Keywords (phân cách bằng dấu phẩy)</label><input class="adm-input" name="seoKeywords" placeholder="CASIC, khởi nghiệp, đổi mới sáng tạo, Cần Thơ" value="' + UI.esc(seoObj.keywords || '') + '"></div>' +
                '<div class="adm-field"><label class="adm-label">URL Slug (đồng bộ)</label><input class="adm-input" id="anmSeoSlugIn" value="' + UI.esc(art ? (art.slug || slugify(art.title)) : '') + '"></div>' +
              '</div>' +
            '</details>' +
          '</div>' +
        '</div>' +

        // Bottom 4 Action Buttons
        '<div class="adm-form-footer" style="margin-top:20px;">' +
          '<a class="adm-btn adm-btn--outline" href="news.html">← Quay lại</a>' +
          '<div class="adm-form-footer__actions">' +
            '<button type="button" class="adm-btn adm-btn--outline" id="anmSaveDraftBtn">Lưu bản nháp</button>' +
            '<button type="button" class="adm-btn adm-btn--gold" id="anmPreviewBtn">Xem trước</button>' +
            '<button type="button" class="adm-btn adm-btn--primary" id="anmPublishBtn">' + (isEdit && art.status === 'published' ? 'Cập nhật xuất bản' : 'Xuất bản') + '</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var form = document.getElementById('anmComposerForm');
    var errEl = document.getElementById('anmFormErr');
    var titleIn = document.getElementById('anmTitleIn');
    var slugIn = document.getElementById('anmSlugIn');
    var seoSlugIn = document.getElementById('anmSeoSlugIn');
    var slugPreview = document.getElementById('anmSlugPreview');
    var confirmBar = document.getElementById('anmPublishConfirmBar');

    // Mount Microsoft Word Online Style Shared Editor
    var wordEditor = global.CASIC_WORD_EDITOR.mount(document.getElementById('anmWordEditorHost'), {
      initialHtml: initialHtml,
      placeholder: 'Bắt đầu soạn thảo hoặc dán nội dung từ Microsoft Word tại đây...',
      autosaveKey: 'news_' + (art ? art.id : 'new'),
      previewTitleGetter: function () { return titleIn ? titleIn.value.trim() : ''; }
    });

    // Mount shared Cover Image Uploader
    var coverHost = document.getElementById('anmCoverUploaderHost');
    var coverUploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(coverHost, {
      baseDir: 'news/featured',
      entityLabel: 'ảnh đại diện bài viết',
      initialImage: initialCoverImg || '',
      initialMediaKey: initialCoverKey || '',
      initialMeta: art ? (art.imageMeta || null) : null,
      getTitleHint: function () { return titleIn ? titleIn.value.trim() : ''; }
    });

    function syncSlugDisplay(val) {
      var clean = slugify(val || '');
      if (slugPreview) slugPreview.textContent = 'chi-tiet-tin-tuc.html?slug=' + (clean || 'bai-viet-moi');
    }

    titleIn.addEventListener('input', function () {
      if (!slugManuallyEdited) {
        var s = slugify(titleIn.value);
        slugIn.value = s;
        if (seoSlugIn) seoSlugIn.value = s;
        syncSlugDisplay(s);
      }
    });
    slugIn.addEventListener('input', function () {
      slugManuallyEdited = true;
      if (seoSlugIn) seoSlugIn.value = slugIn.value;
      syncSlugDisplay(slugIn.value);
    });
    if (seoSlugIn) {
      seoSlugIn.addEventListener('input', function () {
        slugManuallyEdited = true;
        slugIn.value = seoSlugIn.value;
        syncSlugDisplay(seoSlugIn.value);
      });
    }

    // ---- Shared Media Picker Renderer (Zero Duplication!) ----
    function renderLibraryPickerTray(trayEl, onPick) {
      var latestDb = DS.getDb();
      var items = (latestDb.cms && Array.isArray(latestDb.cms.media)) ? latestDb.cms.media : [];
      trayEl.innerHTML =
        '<div class="anm-picker-tray__head">' +
          '<strong style="font-size:0.82rem;color:var(--adm-navy);">Thư viện hình ảnh (' + items.length + ' ảnh — tái sử dụng không tạo bản sao)</strong>' +
          '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-close-tray>Đóng</button>' +
        '</div>' +
        (items.length
          ? '<div class="anm-picker-tray__grid">' + items.map(function (m) {
              return '<button type="button" class="anm-picker-item" data-pick-med="' + UI.esc(m.id) + '">' +
                '<img src="' + UI.esc(UI.imgUrl(m.url)) + '"' + UI.mediaKeyAttr(m) + ' alt="">' +
                '<span>' + UI.esc(m.title || m.fileName || 'Ảnh') + '</span>' +
              '</button>';
            }).join('') + '</div>'
          : '<div style="font-size:0.8rem;color:var(--adm-muted);">Chưa có ảnh trong thư viện. Hãy tải ảnh lên hoặc mở mục Thư viện hình ảnh.</div>');
      trayEl.hidden = false;
      if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(trayEl);
      trayEl.querySelector('[data-close-tray]').addEventListener('click', function () { trayEl.hidden = true; });
      trayEl.querySelectorAll('[data-pick-med]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var chosen = items.find(function (x) { return x.id === btn.getAttribute('data-pick-med'); });
          if (chosen) onPick(chosen);
          trayEl.hidden = true;
        });
      });
    }

    document.getElementById('anmPickCoverLibBtn').addEventListener('click', function () {
      var tray = document.getElementById('anmCoverLibTray');
      if (!tray.hidden) { tray.hidden = true; return; }
      renderLibraryPickerTray(tray, function (med) {
        coverUploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(coverHost, {
          baseDir: 'news/featured',
          entityLabel: 'ảnh đại diện bài viết',
          initialImage: med.url || med.imageMediaKey || '',
          initialMediaKey: med.imageMediaKey || (String(med.url || '').indexOf('idb:') === 0 ? med.url : ''),
          getTitleHint: function () { return titleIn.value.trim(); }
        });
        UI.toast('Đã chọn ảnh đại diện từ thư viện (không tạo bản sao).', 'success');
      });
    });

    // ---- Helper to insert gallery figure AT CURSOR into Word Editor ----
    function insertHtmlAtCursor(html) {
      if (!wordEditor) return;
      if (typeof wordEditor.insertHtmlAtCursor === 'function') {
        wordEditor.insertHtmlAtCursor(html);
      } else {
        var cur = wordEditor.getHtml();
        wordEditor.setHtml(cur + html);
      }
    }

    // ---- Multi-Image Gallery Manager ----
    var galleryListEl = document.getElementById('anmGalleryList');
    function renderGalleryManager() {
      if (!galleryItems.length) {
        galleryListEl.innerHTML = '<div style="font-size:0.82rem;color:var(--adm-muted);text-align:center;padding:12px;">Chưa có hình ảnh bổ sung. Nhấn <strong>+ Tải nhiều ảnh</strong> hoặc <strong>Chọn từ thư viện</strong> để thêm bộ ảnh hoạt động cho bài viết.</div>';
        return;
      }
      galleryListEl.innerHTML = galleryItems.map(function (g, idx) {
        var mAttr = g.mediaKey ? (' data-media-key="' + UI.esc(g.mediaKey) + '"') : '';
        return '<div class="anm-gallery-row" data-gal-idx="' + idx + '">' +
          '<img class="anm-gallery-row__thumb" src="' + UI.esc(UI.imgUrl(g.src)) + '"' + mAttr + ' alt="">' +
          '<input class="adm-input" style="height:36px;font-size:0.82rem;" data-gal-cap="' + idx + '" placeholder="Chú thích hình ảnh..." value="' + UI.esc(g.caption || '') + '">' +
          '<div class="anm-gallery-row__actions">' +
            '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-gal-ins="' + idx + '" title="Chèn vào nội dung">Chèn</button>' +
            '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-gal-up="' + idx + '"' + (idx === 0 ? ' disabled' : '') + ' title="Đưa lên">↑</button>' +
            '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-gal-down="' + idx + '"' + (idx === galleryItems.length - 1 ? ' disabled' : '') + ' title="Đưa xuống">↓</button>' +
            '<button type="button" class="adm-btn adm-btn--danger-outline adm-btn--xs" data-gal-del="' + idx + '">Xóa</button>' +
          '</div>' +
        '</div>';
      }).join('');
      if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(galleryListEl);

      galleryListEl.querySelectorAll('[data-gal-cap]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          var i = parseInt(inp.getAttribute('data-gal-cap'), 10);
          if (galleryItems[i]) galleryItems[i].caption = inp.value;
        });
      });
      galleryListEl.querySelectorAll('[data-gal-ins]').forEach(function (b) {
        b.addEventListener('click', function () {
          var i = parseInt(b.getAttribute('data-gal-ins'), 10);
          var g = galleryItems[i];
          if (!g) return;
          insertHtmlAtCursor('<figure><img src="' + UI.esc(UI.imgUrl(g.src)) + '"' + (g.mediaKey ? (' data-media-key="' + UI.esc(g.mediaKey) + '"') : '') + ' data-orig-src="' + UI.esc(g.src) + '" alt="' + UI.esc(g.caption || '') + '">' + (g.caption ? '<figcaption>' + UI.esc(g.caption) + '</figcaption>' : '') + '</figure><p></p>');
          UI.toast('Đã chèn ảnh vào nội dung bài viết.', 'success');
        });
      });
      galleryListEl.querySelectorAll('[data-gal-up]').forEach(function (b) {
        b.addEventListener('click', function () {
          var i = parseInt(b.getAttribute('data-gal-up'), 10);
          if (i > 0) { var tmp = galleryItems[i - 1]; galleryItems[i - 1] = galleryItems[i]; galleryItems[i] = tmp; renderGalleryManager(); }
        });
      });
      galleryListEl.querySelectorAll('[data-gal-down]').forEach(function (b) {
        b.addEventListener('click', function () {
          var i = parseInt(b.getAttribute('data-gal-down'), 10);
          if (i < galleryItems.length - 1) { var tmp = galleryItems[i + 1]; galleryItems[i + 1] = galleryItems[i]; galleryItems[i] = tmp; renderGalleryManager(); }
        });
      });
      galleryListEl.querySelectorAll('[data-gal-del]').forEach(function (b) {
        b.addEventListener('click', function () {
          var i = parseInt(b.getAttribute('data-gal-del'), 10);
          galleryItems.splice(i, 1);
          renderGalleryManager();
        });
      });
    }
    renderGalleryManager();

    function uploadGalleryFiles(fileList) {
      var files = Array.from(fileList || []);
      if (!files.length) return;
      var progBox = document.getElementById('anmGalleryUploadProgress');
      var progLbl = document.getElementById('anmGalleryUpLabel');
      var progPct = document.getElementById('anmGalleryUpPct');
      var progBar = document.getElementById('anmGalleryUpBar');
      if (progBox) progBox.hidden = false;
      if (progLbl) progLbl.textContent = 'Đang tải ' + files.length + ' hình ảnh lên máy chủ CASIC...';
      if (progPct) progPct.textContent = '5%';
      if (progBar) progBar.style.width = '5%';

      uploadFilesToCasicServer(files, function (pct) {
        if (progPct) progPct.textContent = pct + '%';
        if (progBar) progBar.style.width = pct + '%';
      }).then(function (savedItems) {
        savedItems.forEach(function (meta) {
          var reg = DS.registerMediaAsset(meta);
          var item = reg.item;
          galleryItems.push({ src: item.url, mediaKey: '', caption: item.title || '' });
        });
        if (progBox) progBox.hidden = true;
        renderGalleryManager();
        UI.toast('Đã tải lên máy chủ thành công ' + savedItems.length + ' hình ảnh (uploads/news/).', 'success');
      }).catch(function (err) {
        if (progBox) progBox.hidden = true;
        UI.toast((err && err.message) || 'Tải ảnh lên máy chủ thất bại.', 'danger');
      });
    }

    document.getElementById('anmGalleryMultiInput').addEventListener('change', function (e) {
      uploadGalleryFiles(e.target.files);
      e.target.value = '';
    });

    var galInsAllBtn = document.getElementById('anmGalleryInsertAllBtn');
    if (galInsAllBtn) {
      galInsAllBtn.addEventListener('click', function () {
        if (!galleryItems.length) {
          UI.toast('Chưa có ảnh nào trong bộ ảnh bài viết để chèn.', 'info');
          return;
        }
        var htmlBlock = galleryItems.map(function (g) {
          return '<figure style="text-align:center;"><img src="' + UI.esc(UI.imgUrl(g.src)) + '" data-orig-src="' + UI.esc(g.src) + '" alt="' + UI.esc(g.caption || '') + '" style="width:100%;height:auto;">' + (g.caption ? '<figcaption>' + UI.esc(g.caption) + '</figcaption>' : '') + '</figure>';
        }).join('') + '<p><br></p>';
        insertHtmlAtCursor(htmlBlock);
        UI.toast('Đã chèn toàn bộ ' + galleryItems.length + ' hình ảnh vào nội dung bài viết.', 'success');
      });
    }

    var galDrop = document.getElementById('anmGalleryDropZone');
    if (galDrop) {
      galDrop.addEventListener('click', function () {
        var inp = document.getElementById('anmGalleryMultiInput');
        if (inp) inp.click();
      });
      galDrop.addEventListener('dragover', function (e) { e.preventDefault(); galDrop.style.borderColor = '#1565C0'; galDrop.style.background = '#EFF6FF'; });
      galDrop.addEventListener('dragleave', function () { galDrop.style.borderColor = ''; galDrop.style.background = '#F8FAFC'; });
      galDrop.addEventListener('drop', function (e) {
        e.preventDefault();
        galDrop.style.borderColor = '';
        galDrop.style.background = '#F8FAFC';
        uploadGalleryFiles(e.dataTransfer && e.dataTransfer.files);
      });
    }

    document.getElementById('anmGalleryPickLibBtn').addEventListener('click', function () {
      var tray = document.getElementById('anmGalleryLibTray');
      if (!tray.hidden) { tray.hidden = true; return; }
      renderLibraryPickerTray(tray, function (med) {
        var dup = galleryItems.some(function (g) { return (g.mediaKey && g.mediaKey === med.imageMediaKey) || g.src === med.url; });
        if (dup) { UI.toast('Hình ảnh này đã có trong bộ ảnh bài viết.', 'info'); return; }
        galleryItems.push({ src: med.url, mediaKey: med.imageMediaKey || '', caption: med.title || '' });
        renderGalleryManager();
      });
    });

    // ---- Normalize HTML images before saving so public site resolves relative paths cleanly ----
    function normalizeStoredImageUrl(u) {
      var s = String(u || '').trim();
      if (!s) return '';
      // Strip localhost/127.0.0.1 origin so published HTML never hardcodes localhost URLs
      s = s.replace(/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//i, '');
      s = s.replace(/^(\.\.\/)+/, '');
      return s;
    }

    function extractCleanEditorHtml() {
      var tpl = document.createElement('template');
      tpl.innerHTML = wordEditor ? wordEditor.getHtml() : '';
      tpl.content.querySelectorAll('img').forEach(function (img) {
        var orig = img.getAttribute('data-orig-src');
        var mKey = img.getAttribute('data-media-key');
        if (orig) {
          img.setAttribute('src', orig.indexOf('idb:') === 0 ? 'image/news/featured/f5-10.jpg' : normalizeStoredImageUrl(orig));
        } else if (mKey) {
          img.setAttribute('src', 'image/news/featured/f5-10.jpg');
        } else {
          var cur = img.getAttribute('src') || '';
          img.setAttribute('src', normalizeStoredImageUrl(cur));
        }
      });
      return tpl.innerHTML.trim();
    }

    function collectPayload(overrideStatus) {
      var title = titleIn.value.trim();
      var htmlBody = extractCleanEditorHtml();
      var plainBody = stripHtmlToPlain(htmlBody);
      var slugVal = slugify(slugIn.value.trim() || title);
      var finalStatus = overrideStatus || form.status.value;
      var pubDate = form.publishedAt.value || new Date().toISOString().slice(0, 10);
      return {
        title: title,
        slug: slugVal,
        summary: form.summary.value.trim() || plainBody.slice(0, 220),
        content: plainBody,
        contentHtml: htmlBody,
        category: form.category.value || 'Tin tức CASIC',
        author: form.author.value.trim() || 'Ban Biên tập CASIC',
        status: finalStatus,
        publishedAt: pubDate,
        scheduledAt: form.scheduledAt.value || '',
        featured: Boolean(form.featured && form.featured.checked),
        gallery: galleryItems.slice(),
        seo: {
          title: form.seoTitle.value.trim() || title,
          description: form.seoDescription.value.trim() || form.summary.value.trim() || plainBody.slice(0, 160),
          keywords: form.seoKeywords.value.trim()
        },
        editedInAdmin: true
      };
    }

    function persistArticle(overrideStatus, successMsg) {
      errEl.hidden = true;
      var payload = collectPayload(overrideStatus);
      if (!payload.title || !payload.content) {
        errEl.textContent = 'Vui lòng nhập đầy đủ Tiêu đề bài viết và Nội dung bài viết.';
        errEl.hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      coverUploader.commit().then(function (imgRes) {
        payload.image = imgRes.image || (art && art.image) || 'image/hubs/05-casic-complex.png';
        payload.imageMediaKey = imgRes.imageMediaKey || '';
        payload.imageTargetPath = imgRes.imageTargetPath || payload.image;
        payload.imageMeta = imgRes.imageMeta || null;
        if (payload.image && payload.image !== 'image/hubs/05-casic-complex.png') {
          DS.registerMediaAsset({
            url: payload.image,
            imageMediaKey: payload.imageMediaKey,
            title: payload.title,
            fileName: (imgRes.imageMeta && imgRes.imageMeta.fileName) || payload.image.split('/').pop(),
            sizeBytes: (imgRes.imageMeta && imgRes.imageMeta.sizeBytes) || 0,
            category: 'Tin tức'
          });
        }
        DS.upsertItem('articles', isEdit ? art.id : null, payload, {
          module: 'Quản lý tin tức',
          prefix: 'art',
          action: overrideStatus === 'published' ? 'Thay đổi nội dung' : (isEdit ? 'Sửa dữ liệu' : 'Tạo dữ liệu'),
          detail: (overrideStatus === 'published' ? 'Xuất bản bài viết: ' : (isEdit ? 'Cập nhật bài viết: ' : 'Tạo bài viết: ')) + payload.title
        });
        if (wordEditor) wordEditor.markSaved();
        UI.go('news.html', successMsg, 'success');
      }).catch(function (err) {
        errEl.textContent = (err && err.message) || 'Không thể lưu ảnh đại diện bài viết.';
        errEl.hidden = false;
      });
    }

    document.getElementById('anmSaveDraftBtn').addEventListener('click', function () {
      persistArticle('draft', 'Đã lưu bài viết dưới dạng Bản nháp.');
    });

    document.getElementById('anmPreviewBtn').addEventListener('click', function () {
      var payload = collectPayload(form.status.value);
      if (!payload.title) {
        errEl.textContent = 'Vui lòng nhập Tiêu đề bài viết trước khi xem trước.';
        errEl.hidden = false;
        return;
      }
      coverUploader.commit().then(function (imgRes) {
        payload.id = isEdit ? art.id : ('preview-' + Date.now());
        payload.image = imgRes.image || (art && art.image) || 'image/hubs/05-casic-complex.png';
        payload.imageMediaKey = imgRes.imageMediaKey || '';
        try { localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(payload)); } catch (_) {}
        window.open('../chi-tiet-tin-tuc.html?preview=draft', '_blank', 'noopener');
      });
    });

    document.getElementById('anmPublishBtn').addEventListener('click', function () {
      confirmBar.hidden = false;
      confirmBar.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    document.getElementById('anmCancelPubBtn').addEventListener('click', function () {
      confirmBar.hidden = true;
    });
    document.getElementById('anmConfirmPubBtn').addEventListener('click', function () {
      confirmBar.hidden = true;
      persistArticle('published', 'Đã xuất bản bài viết thành công lên website CASIC!');
    });
  }

  /* ==========================================================================
     3. CHI TIẾT & XÓA BÀI VIẾT (news-detail.html / news-delete.html)
     ========================================================================== */
  function renderNewsDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var a = (db.articles || []).find(function (x) { return x.id === ctx.id; });
    if (!a) { UI.renderNotFound(container, { backHref: 'news.html', backLabel: 'Quay lại Danh sách bài viết' }); return; }

    var isPub = a.status === 'published';
    var seo = a.seo || {};
    var bodyHtml = a.contentHtml || plainTextToHtml(a.content || '');

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + UI.esc(a.title) + '</h1><p class="adm-page-sub">' + UI.esc((a.category || 'Tin tức CASIC') + ' • ' + (a.author || 'Ban Biên tập CASIC') + ' • ' + UI.formatDateVN(a.publishedAt)) + '</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="news.html">← Quay lại</a>' +
          '<a class="adm-btn adm-btn--outline" href="../chi-tiet-tin-tuc.html?id=' + encodeURIComponent(a.id) + (isPub ? '' : '&preview=1') + '" target="_blank" rel="noopener">Xem trên Website ↗</a>' +
          '<a class="adm-btn adm-btn--primary" href="news-create.html?id=' + encodeURIComponent(a.id) + '">Chỉnh sửa</a>' +
          '<a class="adm-btn adm-btn--danger-outline" href="news-delete.html?id=' + encodeURIComponent(a.id) + '">Xóa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-detail-layout">' +
        '<div class="adm-form-card">' +
          '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Nội dung bài viết</h2>' + UI.badge(a.status || 'draft') + '</div>' +
          '<div class="adm-form-card__body">' +
            '<img src="' + UI.esc(UI.imgUrl(a.image)) + '"' + UI.mediaKeyAttr(a) + ' alt="" style="width:100%;max-width:560px;max-height:260px;object-fit:cover;display:block;margin:0 auto 14px;border-radius:12px;border:1px solid var(--adm-border);">' +
            (a.summary ? '<p style="font-size:0.96rem;font-weight:600;color:var(--adm-navy);margin-bottom:14px;padding:12px 14px;background:#F8FAFD;border-left:3px solid var(--adm-blue);border-radius:0 8px 8px 0;">' + UI.esc(a.summary) + '</p>' : '') +
            '<div class="anm-rte-canvas" style="border:0;padding:0;max-height:none;min-height:auto;">' + bodyHtml + '</div>' +
          '</div>' +
        '</div>' +
        '<aside class="adm-action-panel">' +
          '<div class="adm-action-panel__head">Thông tin &amp; SEO</div>' +
          '<div class="adm-action-panel__body">' +
            '<dl class="adm-dl" style="grid-template-columns:1fr;">' +
              '<div class="adm-dl__item"><dt>Slug</dt><dd><code>' + UI.esc(a.slug || '—') + '</code></dd></div>' +
              '<div class="adm-dl__item"><dt>Lượt xem</dt><dd><strong>' + getArticleViews(a) + '</strong></dd></div>' +
              '<div class="adm-dl__item"><dt>SEO Title</dt><dd>' + UI.esc(seo.title || a.title) + '</dd></div>' +
              '<div class="adm-dl__item"><dt>SEO Keywords</dt><dd>' + UI.esc(seo.keywords || '—') + '</dd></div>' +
            '</dl>' +
            '<button type="button" class="adm-btn ' + (isPub ? 'adm-btn--gold' : 'adm-btn--success') + '" id="anmDetToggleBtn">' + (isPub ? 'Ẩn khỏi Website' : 'Xuất bản lên Website') + '</button>' +
          '</div>' +
        '</aside>' +
      '</div>';

    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
    document.getElementById('anmDetToggleBtn').addEventListener('click', function () {
      var next = isPub ? 'hidden' : 'published';
      DS.upsertItem('articles', a.id, { status: next, editedInAdmin: true }, { module: 'Quản lý tin tức', detail: (next === 'published' ? 'Xuất bản ' : 'Ẩn ') + a.title });
      UI.toast(next === 'published' ? 'Đã xuất bản bài viết lên website CASIC!' : 'Đã ẩn bài viết khỏi website.', 'success');
      ctx.refresh();
    });
  }

  function renderNewsDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var a = (db.articles || []).find(function (x) { return x.id === ctx.id; });
    if (!a) { UI.renderNotFound(container, { backHref: 'news.html', backLabel: 'Quay lại Danh sách bài viết' }); return; }

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa bài viết',
      backHref: 'news.html',
      heading: 'Xóa bài viết "' + a.title + '"?',
      warning: 'Bài viết sẽ bị xóa khỏi hệ thống quản trị và ẩn hoàn toàn khỏi website CASIC. Bạn cũng có thể chọn ẩn bài viết để giữ lại dữ liệu.',
      summary: [
        { label: 'Danh mục', value: a.category || 'Tin tức CASIC' },
        { label: 'Trạng thái', rawHtml: UI.badge(a.status || 'draft') },
        { label: 'Tác giả', value: a.author || 'Ban Biên tập CASIC' },
        { label: 'Ngày xuất bản', value: UI.formatDateVN(a.publishedAt) }
      ],
      altActionHtml: '<button type="button" class="adm-btn adm-btn--gold" id="anmHideInsteadBtn">Ẩn bài viết thay vì xóa</button>',
      onMount: function () {
        var btn = document.getElementById('anmHideInsteadBtn');
        if (btn) {
          btn.addEventListener('click', function () {
            DS.upsertItem('articles', a.id, { status: 'hidden', editedInAdmin: true }, { module: 'Quản lý tin tức', detail: 'Ẩn bài viết ' + a.title });
            UI.go('news.html', 'Đã chuyển bài viết sang trạng thái Ẩn.', 'info');
          });
        }
      },
      onConfirm: function () {
        DS.deleteItem('articles', a.id, { module: 'Quản lý tin tức', detail: 'Xóa bài viết ' + a.title });
        UI.go('news.html', 'Đã xóa bài viết khỏi hệ thống và website CASIC.', 'success');
      }
    });
  }

  /* ==========================================================================
     4. QUẢN LÝ DANH MỤC TIN TỨC (admin/news-categories.html)
     ========================================================================== */
  function renderNewsCategories(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var cats = getNewsCategories(db);
    var articles = Array.isArray(db.articles) ? db.articles : [];

    var countForCat = function (catName) {
      var low = String(catName || '').trim().toLowerCase();
      return articles.filter(function (a) { return a && String(a.category || '').trim().toLowerCase() === low; }).length;
    };

    var filtered = cats.filter(function (c) {
      if (!catState.q) return true;
      var hay = (c.name + ' ' + c.slug + ' ' + (c.description || '')).toLowerCase();
      return hay.indexOf(catState.q.toLowerCase()) !== -1;
    });

    var editObj = catState.editingId ? cats.find(function (c) { return c.id === catState.editingId; }) : null;
    var delObj = catState.deletingId ? cats.find(function (c) { return c.id === catState.deletingId; }) : null;
    var delCount = delObj ? countForCat(delObj.name) : 0;

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Danh mục tin tức</h1><p class="adm-page-sub">Quản lý phân loại chủ đề bài viết trên hệ thống CASIC (tự động bảo vệ bài viết khi xóa danh mục).</p></div>' +
        '<div class="adm-page-actions">' +
          '<button type="button" class="adm-btn adm-btn--primary" id="anmNewCatBtn">+ Thêm danh mục mới</button>' +
        '</div>' +
      '</div>' +
      renderNewsModuleTabs('news-categories', db) +

      // Inline Delete & Reassign Panel (Zero Modals!)
      (delObj
        ? '<div class="anm-confirm-bar" style="margin-bottom:18px;">' +
            '<div style="flex:1;min-width:260px;">' +
              '<strong>Xác nhận xóa danh mục "' + UI.esc(delObj.name) + '"</strong>' +
              (delCount > 0
                ? '<div style="font-size:0.82rem;color:#B45309;margin-top:4px;">Danh mục này đang có <strong>' + delCount + ' bài viết</strong>. Vui lòng chọn danh mục đích để chuyển toàn bộ bài viết trước khi xóa:</div>' +
                  '<select class="adm-select" id="anmReassignSel" style="margin-top:8px;max-width:320px;">' +
                    '<option value="">— Chọn danh mục đích —</option>' +
                    cats.filter(function (c) { return c.id !== delObj.id; }).map(function (c) {
                      return '<option value="' + UI.esc(c.id) + '">' + UI.esc(c.name) + '</option>';
                    }).join('') +
                  '</select>'
                : '<div style="font-size:0.82rem;color:var(--adm-muted);margin-top:4px;">Danh mục chưa có bài viết nào, có thể xóa an toàn.</div>') +
            '</div>' +
            '<div style="display:flex;gap:8px;">' +
              '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" id="anmCancelDelCatBtn">Hủy</button>' +
              '<button type="button" class="adm-btn adm-btn--danger adm-btn--sm" id="anmConfirmDelCatBtn">' + (delCount > 0 ? 'Chuyển bài & Xóa' : 'Xác nhận xóa') + '</button>' +
            '</div>' +
          '</div>'
        : '') +

      // Inline Add / Edit Category Card
      (catState.showForm
        ? '<form id="anmCatForm" class="adm-form-card" style="margin-bottom:18px;" novalidate>' +
            '<div class="adm-form-card__head"><h2 class="adm-form-card__title">' + (editObj ? ('Chỉnh sửa danh mục: ' + UI.esc(editObj.name)) : 'Thêm danh mục tin tức mới') + '</h2></div>' +
            '<div class="adm-form-card__body"><div class="adm-form-grid">' +
              '<div class="adm-field"><label class="adm-label">Tên danh mục <span class="adm-req">*</span></label><input class="adm-input" name="name" id="anmCatNameIn" required value="' + UI.esc(editObj ? editObj.name : '') + '"></div>' +
              '<div class="adm-field"><label class="adm-label">Đường dẫn Slug <span class="adm-req">*</span></label><input class="adm-input" name="slug" id="anmCatSlugIn" required value="' + UI.esc(editObj ? editObj.slug : '') + '"></div>' +
              '<div class="adm-field"><label class="adm-label">Hình ảnh / Biểu tượng (đường dẫn)</label><input class="adm-input" name="icon" placeholder="image/hubs/05-casic-complex.png" value="' + UI.esc(editObj ? (editObj.icon || '') : 'image/hubs/05-casic-complex.png') + '"></div>' +
              '<div class="adm-field"><label class="adm-label">Trạng thái hoạt động</label><select class="adm-select" name="status">' +
                '<option value="active"' + (!editObj || editObj.status === 'active' ? ' selected' : '') + '>Đang hoạt động</option>' +
                '<option value="inactive"' + (editObj && editObj.status === 'inactive' ? ' selected' : '') + '>Tạm ẩn</option>' +
              '</select></div>' +
              '<div class="adm-field adm-field--full"><label class="adm-label">Mô tả danh mục</label><textarea class="adm-textarea" name="description" rows="2">' + UI.esc(editObj ? (editObj.description || '') : '') + '</textarea></div>' +
            '</div>' +
            '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">' +
              '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" id="anmCloseCatForm">Hủy bỏ</button>' +
              '<button type="submit" class="adm-btn adm-btn--primary adm-btn--sm">' + (editObj ? 'Lưu thay đổi' : 'Thêm danh mục') + '</button>' +
            '</div></div>' +
          '</form>'
        : '') +

      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="anmCatSearchIn" placeholder="Tìm tên danh mục, slug, mô tả..." value="' + UI.esc(catState.q) + '">' +
          '</div>' +
        '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table">' +
          '<thead><tr><th>Ảnh</th><th>Tên danh mục &amp; Mô tả</th><th>Slug</th><th>Số bài viết</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>' +
          '<tbody>' +
            (filtered.length ? filtered.map(function (c) {
              var cnt = countForCat(c.name);
              return '<tr>' +
                '<td><img class="adm-table__thumb" style="width:44px;height:44px;border-radius:9px;" src="' + UI.esc(UI.imgUrl(c.icon || 'image/hubs/05-casic-complex.png')) + '" alt=""></td>' +
                '<td><span class="adm-table__primary">' + UI.esc(c.name) + '</span><span class="adm-table__sub">' + UI.esc(c.description || '—') + '</span></td>' +
                '<td><span class="adm-table__code">' + UI.esc(c.slug) + '</span></td>' +
                '<td><span class="adm-badge adm-badge--blue">' + cnt + ' bài viết</span></td>' +
                '<td>' + UI.badge(c.status || 'active') + '</td>' +
                '<td><div class="adm-row-actions">' +
                  '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-cat-edit="' + UI.esc(c.id) + '">Sửa</button>' +
                  '<button type="button" class="adm-btn adm-btn--danger-outline adm-btn--xs" data-cat-del="' + UI.esc(c.id) + '">Xóa</button>' +
                '</div></td>' +
              '</tr>';
            }).join('') : '<tr><td colspan="6"><div class="adm-empty"><div class="adm-empty__title">Không tìm thấy danh mục phù hợp</div></div></td></tr>') +
          '</tbody></table></div>' +
      '</div>';

    document.getElementById('anmCatSearchIn').addEventListener('input', function (e) { catState.q = e.target.value; renderNewsCategories(container, ctx); });
    document.getElementById('anmNewCatBtn').addEventListener('click', function () { catState.editingId = null; catState.deletingId = null; catState.showForm = true; renderNewsCategories(container, ctx); });

    container.querySelectorAll('[data-cat-edit]').forEach(function (b) {
      b.addEventListener('click', function () { catState.editingId = b.getAttribute('data-cat-edit'); catState.deletingId = null; catState.showForm = true; renderNewsCategories(container, ctx); });
    });
    container.querySelectorAll('[data-cat-del]').forEach(function (b) {
      b.addEventListener('click', function () { catState.deletingId = b.getAttribute('data-cat-del'); catState.showForm = false; renderNewsCategories(container, ctx); });
    });

    var cancelDelBtn = document.getElementById('anmCancelDelCatBtn');
    if (cancelDelBtn) cancelDelBtn.addEventListener('click', function () { catState.deletingId = null; renderNewsCategories(container, ctx); });
    var confirmDelBtn = document.getElementById('anmConfirmDelCatBtn');
    if (confirmDelBtn) {
      confirmDelBtn.addEventListener('click', function () {
        var sel = document.getElementById('anmReassignSel');
        var targetId = sel ? sel.value : '';
        var res = DS.reassignAndDeleteNewsCategory(delObj.id, targetId);
        if (!res.ok) { UI.toast(res.message, 'danger'); return; }
        catState.deletingId = null;
        UI.toast('Đã xóa danh mục "' + delObj.name + '"' + (res.movedCount ? (' và chuyển ' + res.movedCount + ' bài viết sang danh mục mới.') : '.'), 'success');
        renderNewsCategories(container, ctx);
      });
    }

    var catForm = document.getElementById('anmCatForm');
    if (catForm) {
      document.getElementById('anmCloseCatForm').addEventListener('click', function () { catState.showForm = false; catState.editingId = null; renderNewsCategories(container, ctx); });
      var nameIn = document.getElementById('anmCatNameIn');
      var slugInput = document.getElementById('anmCatSlugIn');
      if (!editObj) {
        nameIn.addEventListener('input', function () { slugInput.value = slugify(nameIn.value); });
      }
      catForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = nameIn.value.trim();
        var slugVal = slugify(slugInput.value.trim() || name);
        if (!name) { UI.toast('Vui lòng nhập Tên danh mục.', 'danger'); return; }
        var dup = cats.find(function (c) { return (!editObj || c.id !== editObj.id) && (c.name.toLowerCase() === name.toLowerCase() || c.slug === slugVal); });
        if (dup) { UI.toast('Tên hoặc Slug danh mục đã tồn tại.', 'danger'); return; }
        var oldName = editObj ? editObj.name : '';
        DS.upsertItem('newsCategories', editObj ? editObj.id : null, {
          name: name,
          slug: slugVal,
          icon: catForm.icon.value.trim() || 'image/hubs/05-casic-complex.png',
          description: catForm.description.value.trim(),
          status: catForm.status.value
        }, { module: 'Danh mục tin tức', prefix: 'ncat', detail: (editObj ? 'Sửa danh mục ' : 'Thêm danh mục ') + name });

        // Keep article category names synced if category was renamed
        if (editObj && oldName && oldName !== name) {
          var freshDb = DS.getDb();
          (freshDb.articles || []).forEach(function (a) {
            if (a && a.category === oldName) {
              DS.upsertItem('articles', a.id, { category: name }, { module: 'Quản lý tin tức', detail: 'Đồng bộ tên danh mục mới ' + name });
            }
          });
        }
        catState.showForm = false;
        catState.editingId = null;
        UI.toast(editObj ? 'Đã cập nhật danh mục tin tức.' : 'Đã thêm danh mục tin tức mới.', 'success');
        renderNewsCategories(container, ctx);
      });
    }
  }

  /* ==========================================================================
     5. THƯ VIỆN HÌNH ẢNH (admin/news-media.html)
     ========================================================================== */
  function renderNewsMedia(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;

    if (!mediaState.serverSynced) {
      mediaState.serverSynced = true;
      syncServerMediaToStore(DS).then(function (items) {
        if (items && items.length) renderNewsMedia(container, ctx);
      });
    }

    var db = DS.getDb();
    var allMedia = (db.cms && Array.isArray(db.cms.media)) ? db.cms.media : [];
    var articles = Array.isArray(db.articles) ? db.articles : [];

    var filtered = allMedia.filter(function (m) {
      if (!m) return false;
      var fmt = String(m.format || (String(m.url || '').split('.').pop() || 'JPG')).toUpperCase();
      if (mediaState.format !== 'all' && fmt !== mediaState.format) return false;
      if (mediaState.q) {
        var hay = ((m.fileName || '') + ' ' + (m.title || '') + ' ' + (m.url || '')).toLowerCase();
        if (hay.indexOf(mediaState.q.toLowerCase()) === -1) return false;
      }
      return true;
    });

    filtered.sort(function (a, b) {
      if (mediaState.sort === 'oldest') {
        return String(a.uploadedAt || a.createdAt || '').localeCompare(String(b.uploadedAt || b.createdAt || ''));
      }
      if (mediaState.sort === 'name') {
        return String(a.title || a.fileName || '').localeCompare(String(b.title || b.fileName || ''), 'vi');
      }
      if (mediaState.sort === 'size') {
        return (Number(b.sizeBytes) || 0) - (Number(a.sizeBytes) || 0);
      }
      return String(b.uploadedAt || b.createdAt || '').localeCompare(String(a.uploadedAt || a.createdAt || ''));
    });

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Thư viện hình ảnh</h1><p class="adm-page-sub">Quản lý kho ảnh lưu trữ thực tế tại <code>uploads/news/</code> — đồng bộ trực tiếp với trình soạn thảo, Xem trước và Website CASIC.</p></div>' +
        '<div class="adm-page-actions">' +
          '<label class="adm-btn adm-btn--primary" style="cursor:pointer;">+ Tải hình ảnh lên<input type="file" id="anmMediaUploadBtn" accept="image/jpeg,image/png,image/webp" multiple hidden></label>' +
        '</div>' +
      '</div>' +
      renderNewsModuleTabs('news-media', db) +

      '<div class="anm-media-drop" id="anmMediaDropZone">' +
        '<strong style="display:block;color:var(--adm-navy);font-size:0.95rem;margin-bottom:4px;">Kéo thả nhiều hình ảnh vào đây hoặc nhấn “+ Tải hình ảnh lên”</strong>' +
        '<span style="font-size:0.8rem;color:var(--adm-muted);">Hỗ trợ JPG, JPEG, PNG, WEBP</span>' +
      '</div>' +

      '<div id="anmMediaUploadProgress" style="margin-bottom:16px;padding:12px 14px;border-radius:10px;background:#EFF6FF;border:1px solid #BFDBFE;" hidden>' +
        '<div style="display:flex;justify-content:space-between;font-size:0.84rem;font-weight:600;color:#1E40AF;margin-bottom:6px;">' +
          '<span id="anmMediaUpLabel">Đang tải hình ảnh lên máy chủ CASIC...</span>' +
          '<span id="anmMediaUpPct">0%</span>' +
        '</div>' +
        '<div style="height:7px;background:#DBEAFE;border-radius:999px;overflow:hidden;">' +
          '<div id="anmMediaUpBar" style="height:100%;width:0%;background:#1565C0;transition:width 0.15s ease;"></div>' +
        '</div>' +
      '</div>' +

      '<div class="adm-card">' +
        '<div class="adm-toolbar">' +
          '<div class="adm-search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<input type="search" id="anmMediaSearch" placeholder="Tìm theo tên tệp hoặc tiêu đề ảnh..." value="' + UI.esc(mediaState.q) + '">' +
          '</div>' +
          '<select class="adm-filter-select" id="anmMediaFmtFilter">' +
            '<option value="all">Tất cả định dạng</option>' +
            '<option value="JPG"' + (mediaState.format === 'JPG' ? ' selected' : '') + '>JPG</option>' +
            '<option value="PNG"' + (mediaState.format === 'PNG' ? ' selected' : '') + '>PNG</option>' +
            '<option value="WEBP"' + (mediaState.format === 'WEBP' ? ' selected' : '') + '>WEBP</option>' +
          '</select>' +
          '<select class="adm-filter-select" id="anmMediaSort">' +
            '<option value="newest"' + (mediaState.sort === 'newest' ? ' selected' : '') + '>Mới tải lên nhất</option>' +
            '<option value="oldest"' + (mediaState.sort === 'oldest' ? ' selected' : '') + '>Cũ nhất</option>' +
            '<option value="name"' + (mediaState.sort === 'name' ? ' selected' : '') + '>Tên A → Z</option>' +
            '<option value="size"' + (mediaState.sort === 'size' ? ' selected' : '') + '>Dung lượng lớn nhất</option>' +
          '</select>' +
        '</div>' +
        '<div class="adm-card__body">' +
          (filtered.length
            ? '<div class="anm-media-grid">' + filtered.map(function (m) {
                var fName = m.fileName || (String(m.url || '').split('/').pop() || m.title || 'image.jpg');
                var displayTitle = m.title || fName;
                var fmt = String(m.format || (fName.split('.').pop() || 'JPG')).toUpperCase();
                var refs = countMediaReferences(articles, m);
                var usedBy = refs.length;
                var isRenaming = mediaState.renamingId === m.id;
                return '<article class="anm-media-card">' +
                  '<button type="button" class="anm-media-card__thumb-btn" data-med-zoom="' + UI.esc(m.id) + '" aria-label="Xem ảnh lớn ' + UI.esc(displayTitle) + '">' +
                    '<img src="' + UI.esc(UI.imgUrl(m.url)) + '"' + UI.mediaKeyAttr(m) + ' alt="' + UI.esc(displayTitle) + '" loading="lazy">' +
                  '</button>' +
                  '<div class="anm-media-card__body">' +
                    (isRenaming
                      ? '<div style="display:flex;gap:4px;margin-bottom:6px;">' +
                          '<input type="text" class="adm-input" style="height:30px;font-size:0.8rem;padding:0 8px;" data-med-rename-input="' + UI.esc(m.id) + '" value="' + UI.esc(displayTitle) + '">' +
                          '<button type="button" class="adm-btn adm-btn--primary adm-btn--xs" data-med-rename-save="' + UI.esc(m.id) + '">Lưu</button>' +
                          '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-med-rename-cancel>Hủy</button>' +
                        '</div>'
                      : '<div class="anm-media-card__name" title="' + UI.esc(fName) + '">' + UI.esc(displayTitle) + '</div>') +
                    '<div class="anm-media-card__meta">' +
                      '<span>' + UI.esc(fmt) + '</span>' +
                      '<span>• ' + UI.esc(m.dimensions || 'Chuẩn Web') + '</span>' +
                      '<span>• ' + UI.esc(formatBytes(m.sizeBytes)) + '</span>' +
                    '</div>' +
                    '<div class="anm-media-card__meta">' +
                      '<span>Tải lên: ' + UI.formatDateVN(m.uploadedAt || m.createdAt) + '</span>' +
                      (usedBy > 0 ? '<span>• <strong style="color:#1565C0;">' + usedBy + ' bài dùng</strong></span>' : '') +
                    '</div>' +
                    '<div class="anm-media-card__actions">' +
                      '<a class="adm-btn adm-btn--outline adm-btn--xs" href="news-create.html?coverMediaId=' + encodeURIComponent(m.id) + '">Ảnh đại diện</a>' +
                      '<a class="adm-btn adm-btn--outline adm-btn--xs" href="news-create.html?insertMediaId=' + encodeURIComponent(m.id) + '">Chèn bài</a>' +
                      '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-med-rename="' + UI.esc(m.id) + '">Đổi tên</button>' +
                      '<button type="button" class="adm-btn adm-btn--danger-outline adm-btn--xs" data-med-del="' + UI.esc(m.id) + '"' + (usedBy > 0 ? ' title="Ảnh đang được ' + usedBy + ' bài viết sử dụng"' : '') + '>Xóa</button>' +
                    '</div>' +
                  '</div>' +
                '</article>';
              }).join('') + '</div>'
            : '<div class="adm-empty"><div class="adm-empty__title">Chưa có hình ảnh phù hợp trong thư viện</div></div>') +
        '</div>' +
      '</div>' +

      '<div class="anm-lightbox" id="anmMediaLightbox" hidden>' +
        '<button type="button" class="anm-lightbox__close" id="anmLbClose" aria-label="Đóng xem ảnh">&times;</button>' +
        '<img class="anm-lightbox__img" id="anmLbImg" src="" alt="">' +
        '<div class="anm-lightbox__cap" id="anmLbCap"></div>' +
      '</div>';

    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);

    function handleUploadFiles(fileList) {
      var files = Array.from(fileList || []);
      if (!files.length) return;
      var progBox = document.getElementById('anmMediaUploadProgress');
      var progLbl = document.getElementById('anmMediaUpLabel');
      var progPct = document.getElementById('anmMediaUpPct');
      var progBar = document.getElementById('anmMediaUpBar');
      if (progBox) progBox.hidden = false;
      if (progLbl) progLbl.textContent = 'Đang tải ' + files.length + ' hình ảnh lên máy chủ CASIC...';
      if (progPct) progPct.textContent = '5%';
      if (progBar) progBar.style.width = '5%';

      uploadFilesToCasicServer(files, function (pct) {
        if (progPct) progPct.textContent = pct + '%';
        if (progBar) progBar.style.width = pct + '%';
      }).then(function (savedItems) {
        savedItems.forEach(function (meta) {
          DS.registerMediaAsset(meta);
        });
        if (progBox) progBox.hidden = true;
        UI.toast('Đã tải lên máy chủ thành công ' + savedItems.length + ' hình ảnh vào uploads/news/.', 'success');
        renderNewsMedia(container, ctx);
      }).catch(function (err) {
        if (progBox) progBox.hidden = true;
        UI.toast((err && err.message) || 'Tải ảnh lên máy chủ thất bại.', 'danger');
      });
    }

    document.getElementById('anmMediaUploadBtn').addEventListener('change', function (e) { handleUploadFiles(e.target.files); e.target.value = ''; });
    var dropZone = document.getElementById('anmMediaDropZone');
    dropZone.addEventListener('dragover', function (e) { e.preventDefault(); dropZone.classList.add('is-dragover'); });
    dropZone.addEventListener('dragleave', function () { dropZone.classList.remove('is-dragover'); });
    dropZone.addEventListener('drop', function (e) { e.preventDefault(); dropZone.classList.remove('is-dragover'); handleUploadFiles(e.dataTransfer && e.dataTransfer.files); });

    document.getElementById('anmMediaSearch').addEventListener('input', function (e) { mediaState.q = e.target.value; renderNewsMedia(container, ctx); });
    document.getElementById('anmMediaFmtFilter').addEventListener('change', function (e) { mediaState.format = e.target.value; renderNewsMedia(container, ctx); });
    document.getElementById('anmMediaSort').addEventListener('change', function (e) { mediaState.sort = e.target.value; renderNewsMedia(container, ctx); });

    var lb = document.getElementById('anmMediaLightbox');
    var lbImg = document.getElementById('anmLbImg');
    var lbCap = document.getElementById('anmLbCap');
    document.getElementById('anmLbClose').addEventListener('click', function () { lb.hidden = true; });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.hidden = true; });

    container.querySelectorAll('[data-med-zoom]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var m = allMedia.find(function (x) { return x.id === btn.getAttribute('data-med-zoom'); });
        if (!m) return;
        var cardImg = btn.querySelector('img');
        lbImg.src = (cardImg && cardImg.src) || UI.imgUrl(m.url);
        lbCap.textContent = (m.title || m.fileName || '') + (m.dimensions ? (' • ' + m.dimensions) : '') + (m.sizeBytes ? (' • ' + formatBytes(m.sizeBytes)) : '') + ' • ' + (m.url || '');
        lb.hidden = false;
      });
    });

    container.querySelectorAll('[data-med-rename]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        mediaState.renamingId = btn.getAttribute('data-med-rename');
        renderNewsMedia(container, ctx);
      });
    });

    container.querySelectorAll('[data-med-rename-cancel]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        mediaState.renamingId = null;
        renderNewsMedia(container, ctx);
      });
    });

    container.querySelectorAll('[data-med-rename-save]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-med-rename-save');
        var inp = container.querySelector('[data-med-rename-input="' + id + '"]');
        var nextTitle = inp ? inp.value.trim() : '';
        if (!nextTitle) { UI.toast('Tên ảnh không được để trống.', 'danger'); return; }
        var target = allMedia.find(function (x) { return x.id === id; });
        var done = function () {
          if (target) {
            target.title = nextTitle;
            DS.saveDb(db, 'Thư viện hình ảnh', 'Đổi tên hình ảnh thành ' + nextTitle);
          }
          mediaState.renamingId = null;
          UI.toast('Đã đổi tên hình ảnh thành công.', 'success');
          renderNewsMedia(container, ctx);
        };
        if (target && target.serverStored && global.CASIC_MEDIA_STORE && typeof global.CASIC_MEDIA_STORE.renameServerMedia === 'function') {
          global.CASIC_MEDIA_STORE.renameServerMedia(id, nextTitle).then(done).catch(function (err) {
            UI.toast(err.message || 'Không thể đổi tên ảnh trên máy chủ.', 'danger');
          });
        } else {
          done();
        }
      });
    });

    container.querySelectorAll('[data-med-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-med-del');
        var target = allMedia.find(function (x) { return x.id === id; });
        var refs = countMediaReferences(articles, target);
        if (refs.length > 0) {
          UI.toast('Không thể xóa! Ảnh đang được sử dụng trong ' + refs.length + ' bài viết (' + refs.slice(0, 2).map(function (a) { return a.title; }).join(', ') + ').', 'danger');
          return;
        }
        var done = function () {
          DS.deleteMediaItem(id);
          UI.toast('Đã xóa hình ảnh khỏi thư viện và máy chủ.', 'success');
          renderNewsMedia(container, ctx);
        };
        if (target && target.serverStored && global.CASIC_MEDIA_STORE && typeof global.CASIC_MEDIA_STORE.deleteServerMedia === 'function') {
          global.CASIC_MEDIA_STORE.deleteServerMedia(id).then(done).catch(function (err) {
            UI.toast(err.message || 'Không thể xóa ảnh trên máy chủ.', 'danger');
          });
        } else {
          done();
        }
      });
    });
  }

  // Register dedicated News Management routes (overrides legacy cms.js news routes cleanly!)
  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES.news = { render: renderNewsList };
  global.CASIC_ADMIN_MODULES['news-create'] = { render: renderNewsComposer };
  global.CASIC_ADMIN_MODULES['news-edit'] = { render: renderNewsComposer };
  global.CASIC_ADMIN_MODULES['news-detail'] = { render: renderNewsDetail };
  global.CASIC_ADMIN_MODULES['news-delete'] = { render: renderNewsDelete };
  global.CASIC_ADMIN_MODULES['news-categories'] = { render: renderNewsCategories };
  global.CASIC_ADMIN_MODULES['news-media'] = { render: renderNewsMedia };
  global.__CASIC_NEWS_MANAGER_LOADED__ = true;
})(window);
