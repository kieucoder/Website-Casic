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
    var tabs = [
      { key: 'news', href: 'news.html', label: 'Danh sách bài viết', count: (db.articles || []).length },
      { key: 'news-categories', href: 'news-categories.html', label: 'Danh mục tin tức', count: catsCount }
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
        folder: 'news',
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
                  '<a class="adm-btn adm-btn--outline adm-btn--xs" href="news-edit.html?id=' + encodeURIComponent(a.id) + '">Sửa</a>' +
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

  // Giữ module tin tức chuyên biệt cho danh sách, nhưng dùng lại các route soạn thảo
  // đã hoàn chỉnh của cms.js để tránh tham chiếu hàm chưa được định nghĩa.
  var LEGACY_NEWS_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES.news = { render: renderNewsList };
  ['news-create', 'news-edit', 'news-detail', 'news-delete'].forEach(function (key) {
    if (LEGACY_NEWS_MODULES[key] && typeof LEGACY_NEWS_MODULES[key].render === 'function') {
      global.CASIC_ADMIN_MODULES[key] = LEGACY_NEWS_MODULES[key];
    }
  });
  global.__CASIC_NEWS_MANAGER_LOADED__ = true;
})(window);
