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
    if (global.CASIC_NEWS_STORE && typeof global.CASIC_NEWS_STORE.syncScheduledArticles === 'function') {
      global.CASIC_NEWS_STORE.syncScheduledArticles({ silent: true });
    }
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

  /* ==========================================================================
     2. TRANG SOẠN THẢO / CHỈNH SỬA BÀI VIẾT (news-create.html & news-edit.html)
     ========================================================================== */
  function renderNewsComposer(container, ctx) {
    if (global.CASIC_NEWS_STORE && typeof global.CASIC_NEWS_STORE.syncScheduledArticles === 'function') {
      global.CASIC_NEWS_STORE.syncScheduledArticles({ silent: true });
    }
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var NewsStore = global.CASIC_NEWS_STORE;
    var db = DS.getDb();
    var all = Array.isArray(db.articles) ? db.articles : [];
    var isEdit = Boolean(ctx && ctx.id);
    var art = isEdit ? all.find(function (x) { return x.id === ctx.id; }) : null;
    if (isEdit && !art) {
      UI.renderNotFound(container, { backHref: 'news.html', backLabel: 'Quay lại Quản lý tin tức' });
      return;
    }

    // Parse initial schedule fields cleanly (preserving saved schedules on edit!)
    function splitIsoDateTime(isoStr, fallbackDate, fallbackTime) {
      var m = String(isoStr || '').match(/^(\d{4}-\d{2}-\d{2})[T\s](\d{2}:\d{2})/);
      if (m) return { date: m[1], time: m[2] };
      return { date: fallbackDate || '', time: fallbackTime || '' };
    }
    var nowObj = new Date();
    var todayStr = nowObj.getFullYear() + '-' + String(nowObj.getMonth() + 1).padStart(2, '0') + '-' + String(nowObj.getDate()).padStart(2, '0');
    var nowTimeStr = String(nowObj.getHours()).padStart(2, '0') + ':' + String(nowObj.getMinutes()).padStart(2, '0');
    var initPublishMode = (art && (art.publishMode === 'scheduled' || (!art.publishMode && art.scheduledAt))) ? 'scheduled' : 'immediate';
    var initSchedDT = splitIsoDateTime(art && art.scheduledAt, todayStr, nowTimeStr);
    var initAutoHideOn = Boolean(art && (art.autoHideEnabled || art.autoHideAt));
    var initHideDT = splitIsoDateTime(art && art.autoHideAt, todayStr, '23:59');
    var selectedTags = (NewsStore && typeof NewsStore.dedupeTags === 'function')
      ? NewsStore.dedupeTags(art && Array.isArray(art.tags) ? art.tags : [])
      : (art && Array.isArray(art.tags) ? art.tags.slice() : []);

    var ICO_IMG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
    var ICO_FOLDER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>';
    var ICO_CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
    var ICO_TAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>';
    var ICO_CHEVRON = '<svg class="anm-acc-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 12 15 18 9"/></svg>';
    var ICO_BOLT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>';
    var ICO_CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';

    var categories = getNewsCategories(db);
    var catNames = Array.from(new Set(
      ['Tin tức CASIC', 'Hoạt động CASIC', 'Khởi nghiệp đổi mới sáng tạo', 'Khoa học và công nghệ', 'Chuyển đổi số', 'Hệ sinh thái khởi nghiệp', 'Tin tức doanh nghiệp', 'Hợp tác và kết nối']
        .concat(categories.map(function (c) { return c.name; }))
        .concat(art && art.category ? [art.category] : [])
    ));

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
      initialHtml += '<figure style="text-align:center;"><img src="' + UI.esc(preSrc) + '" data-orig-src="' + UI.esc(preInsert.url || '') + '"' + preKey + ' alt="' + UI.esc(preInsert.title || '') + '" style="width:100%;height:auto;"><figcaption>' + UI.esc(preInsert.title || '') + '</figcaption></figure>';
    }

    var galleryItems = (art && Array.isArray(art.gallery)) ? art.gallery.map(function (g) { return Object.assign({}, g); }) : [];
    var seoObj = (art && art.seo) || {};
    var slugManuallyEdited = isEdit && Boolean(art.slug);

    if (global.CASIC_ADMIN_SHELL && typeof global.CASIC_ADMIN_SHELL.renderBreadcrumb === 'function') {
      document.title = (isEdit ? 'Chỉnh sửa bài viết' : 'Viết bài mới') + ' — CASIC ADMIN';
      global.CASIC_ADMIN_SHELL.renderBreadcrumb([
        { label: 'Quản lý tin tức', href: 'news.html' },
        { label: isEdit ? 'Chỉnh sửa bài viết' : 'Viết bài mới' }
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
            '<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" id="anmConfirmPubBtn">Xác nhận xuất bản</button>' +
          '</div>' +
        '</div>' +

        '<div class="anm-editor-grid">' +
          // ==================== LEFT COLUMN: MAIN CONTENT & GALLERY ====================
          '<div class="anm-editor-col">' +
            '<div class="adm-form-card">' +
              '<div class="adm-form-card__head"><h2 class="adm-form-card__title">1. Nội dung bài viết</h2></div>' +
              '<div class="adm-form-card__body" style="display:flex;flex-direction:column;gap:14px;">' +
                '<div class="adm-field">' +
                  '<label class="adm-label" for="anmTitleIn">Tiêu đề bài viết <span class="adm-req">*</span></label>' +
                  '<input class="adm-input" id="anmTitleIn" name="title" required placeholder="Nhập tiêu đề bài viết tin tức CASIC..." value="' + UI.esc(art ? art.title : '') + '">' +
                '</div>' +
                '<div class="adm-field">' +
                  '<label class="adm-label" for="anmSlugIn">Đường dẫn bài viết (Slug)</label>' +
                  '<input class="adm-input" id="anmSlugIn" name="slug" placeholder="tu-dong-tao-tu-tieu-de" value="' + UI.esc(art ? (art.slug || slugify(art.title)) : '') + '">' +
                  '<div class="anm-slug-preview"><span>URL:</span> <code id="anmSlugPreview">chi-tiet-tin-tuc.html?slug=' + UI.esc(art ? (art.slug || slugify(art.title)) : 'duong-dan-bai-viet') + '</code></div>' +
                '</div>' +
                '<div class="adm-field">' +
                  '<label class="adm-label" for="anmSummaryIn">Mô tả ngắn (Sapo)</label>' +
                  '<textarea class="adm-textarea" id="anmSummaryIn" name="summary" rows="3" placeholder="Tóm tắt 2–3 câu nổi bật hiển thị trên thẻ tin và phần mở đầu bài viết...">' + UI.esc(art ? (art.summary || '') : '') + '</textarea>' +
                '</div>' +
                '<div class="adm-field">' +
                  '<label class="adm-label">Nội dung chi tiết <span class="adm-req">*</span></label>' +
                  '<div id="anmWordEditorHost"></div>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="adm-form-card">' +
              '<div class="adm-form-card__head">' +
                '<div><h2 class="adm-form-card__title">2. Thư viện hình ảnh trong bài viết</h2><span class="adm-form-card__sub">Tải nhiều ảnh cùng lúc hoặc chọn từ Thư viện ảnh, sắp xếp thứ tự và chèn nhanh vào nội dung</span></div>' +
                '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">' +
                  '<label class="adm-btn adm-btn--outline adm-btn--xs" style="cursor:pointer;">+ Tải nhiều ảnh<input type="file" id="anmGalleryMultiInput" accept="image/jpeg,image/png,image/webp" multiple hidden></label>' +
                  '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" id="anmGalleryPickLibBtn">Chọn từ thư viện</button>' +
                '</div>' +
              '</div>' +
              '<div class="adm-form-card__body" id="anmGalleryCardBody">' +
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

          // ==================== RIGHT COLUMN: 4 ORGANIZED CARDS ====================
          '<div class="anm-editor-col">' +
            // CARD 1 – ẢNH ĐẠI DIỆN
            '<div class="adm-form-card">' +
              '<div class="adm-form-card__head">' +
                '<h2 class="adm-form-card__title anm-card-head-ico">' + ICO_IMG + '<span>Ảnh đại diện</span></h2>' +
                '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" id="anmPickCoverLibBtn">Chọn từ thư viện</button>' +
              '</div>' +
              '<div class="adm-form-card__body">' +
                '<div id="anmCoverLibTray" class="anm-picker-tray" style="margin-top:0;margin-bottom:12px;" hidden></div>' +
                '<div id="anmCoverUploaderHost"></div>' +
              '</div>' +
            '</div>' +

            // CARD 2 – THÔNG TIN PHÂN LOẠI
            '<div class="adm-form-card">' +
              '<div class="adm-form-card__head"><h2 class="adm-form-card__title anm-card-head-ico">' + ICO_FOLDER + '<span>Thông tin phân loại</span></h2></div>' +
              '<div class="adm-form-card__body" style="display:flex;flex-direction:column;gap:12px;">' +
                '<div class="adm-field">' +
                  '<label class="adm-label">Danh mục tin tức <span class="adm-req">*</span></label>' +
                  '<select class="adm-select" name="category">' +
                    catNames.map(function (c) { return '<option value="' + UI.esc(c) + '"' + (art && art.category === c ? ' selected' : '') + '>' + UI.esc(c) + '</option>'; }).join('') +
                  '</select>' +
                '</div>' +
                '<div class="adm-field">' +
                  '<label class="adm-label">Tác giả</label>' +
                  '<input class="adm-input" name="author" placeholder="Nhập tên tác giả..." value="' + UI.esc(art ? (art.author || 'Ban Biên tập CASIC') : 'Ban Biên tập CASIC') + '">' +
                '</div>' +
                '<div class="adm-field">' +
                  '<label class="adm-label">Đơn vị đăng tải</label>' +
                  '<input class="adm-input" name="publisherUnit" placeholder="Ví dụ: Trung tâm CASIC TP. Cần Thơ" value="' + UI.esc(art ? (art.publisherUnit || 'Trung tâm CASIC TP. Cần Thơ') : 'Trung tâm CASIC TP. Cần Thơ') + '">' +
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
                '<label style="display:inline-flex;align-items:center;gap:8px;font-size:0.84rem;font-weight:600;color:var(--adm-navy);cursor:pointer;margin-top:2px;">' +
                  '<input type="checkbox" name="featured" value="1"' + (art && art.featured ? ' checked' : '') + '> Đánh dấu bài viết nổi bật' +
                '</label>' +
              '</div>' +
            '</div>' +

            // CARD 3 – LỊCH XUẤT BẢN (Accordion)
            '<div class="adm-form-card">' +
              '<button type="button" class="anm-acc-btn" data-anm-acc="anmSchedBody" aria-expanded="true">' +
                '<span class="anm-card-head-ico">' + ICO_CLOCK + '<span>Lịch xuất bản</span></span>' +
                ICO_CHEVRON +
              '</button>' +
              '<div class="adm-form-card__body" id="anmSchedBody" style="display:flex;flex-direction:column;gap:12px;">' +
                '<div class="adm-field">' +
                  '<label class="adm-label">Thời gian đăng bài</label>' +
                  '<div class="anm-mode-switch" role="radiogroup" aria-label="Chọn thời gian đăng bài">' +
                    '<button type="button" class="anm-mode-opt' + (initPublishMode === 'immediate' ? ' is-active' : '') + '" data-pub-mode="immediate" aria-pressed="' + (initPublishMode === 'immediate') + '">' + ICO_BOLT + '<span>Đăng ngay</span></button>' +
                    '<button type="button" class="anm-mode-opt' + (initPublishMode === 'scheduled' ? ' is-active' : '') + '" data-pub-mode="scheduled" aria-pressed="' + (initPublishMode === 'scheduled') + '">' + ICO_CAL + '<span>Hẹn giờ đăng</span></button>' +
                  '</div>' +
                '</div>' +

                '<div class="anm-dt-box" id="anmSchedPublishFields"' + (initPublishMode === 'scheduled' ? '' : ' hidden') + '>' +
                  '<div class="anm-dt-row">' +
                    '<div class="adm-field">' +
                      '<label class="adm-label" for="anmSchedDate">Ngày đăng <span class="adm-req">*</span></label>' +
                      '<input class="adm-input" type="date" id="anmSchedDate" value="' + UI.esc(initSchedDT.date) + '">' +
                    '</div>' +
                    '<div class="adm-field">' +
                      '<label class="adm-label" for="anmSchedTime">Giờ đăng <span class="adm-req">*</span></label>' +
                      '<input class="adm-input" type="time" id="anmSchedTime" value="' + UI.esc(initSchedDT.time) + '">' +
                    '</div>' +
                  '</div>' +
                  '<span class="adm-field-hint">Bài viết hẹn giờ đăng sẽ ở trạng thái <strong>Chờ xuất bản</strong> và tự động xuất bản khi đến giờ.</span>' +
                '</div>' +

                '<div class="anm-switch-row">' +
                  '<div class="anm-switch-row__text">' +
                    '<strong>Hẹn giờ ẩn bài viết</strong>' +
                    '<span>Tự động chuyển bài viết sang trạng thái Đã ẩn khi hết thời hạn hiển thị</span>' +
                  '</div>' +
                  '<label class="anm-toggle" aria-label="Bật hoặc tắt hẹn giờ ẩn bài viết">' +
                    '<input type="checkbox" id="anmAutoHideToggle"' + (initAutoHideOn ? ' checked' : '') + '>' +
                    '<span class="anm-toggle__slider"></span>' +
                  '</label>' +
                '</div>' +

                '<div class="anm-dt-box" id="anmAutoHideFields"' + (initAutoHideOn ? '' : ' hidden') + '>' +
                  '<div class="anm-dt-row">' +
                    '<div class="adm-field">' +
                      '<label class="adm-label" for="anmHideDate">Ngày ẩn <span class="adm-req">*</span></label>' +
                      '<input class="adm-input" type="date" id="anmHideDate" value="' + UI.esc(initHideDT.date) + '">' +
                    '</div>' +
                    '<div class="adm-field">' +
                      '<label class="adm-label" for="anmHideTime">Giờ ẩn <span class="adm-req">*</span></label>' +
                      '<input class="adm-input" type="time" id="anmHideTime" value="' + UI.esc(initHideDT.time) + '">' +
                    '</div>' +
                  '</div>' +
                  '<span class="adm-field-hint">Thời gian ẩn phải lớn hơn thời gian đăng bài. Bài viết ở trạng thái Bản nháp không bị tự động thay đổi.</span>' +
                '</div>' +

                '<div class="anm-schedule-status" id="anmScheduleStatusBox"></div>' +
              '</div>' +
            '</div>' +

            // CARD 4 – SEO VÀ TAG (Accordion)
            '<div class="adm-form-card">' +
              '<button type="button" class="anm-acc-btn" data-anm-acc="anmSeoTagBody" aria-expanded="true">' +
                '<span class="anm-card-head-ico">' + ICO_TAG + '<span>SEO và Tag</span></span>' +
                ICO_CHEVRON +
              '</button>' +
              '<div class="adm-form-card__body" id="anmSeoTagBody" style="display:flex;flex-direction:column;gap:12px;">' +
                '<div class="adm-field">' +
                  '<label class="adm-label" for="anmTagInput">Thẻ phân loại (Tag)</label>' +
                  '<div class="anm-tag-box" id="anmTagBox">' +
                    '<div id="anmTagChips" style="display:contents;"></div>' +
                    '<input type="text" class="anm-tag-input" id="anmTagInput" placeholder="Nhập tag rồi nhấn Enter hoặc dấu phẩy...">' +
                  '</div>' +
                  '<div class="anm-tag-suggest-wrap" id="anmTagSuggestWrap"></div>' +
                '</div>' +
                '<hr style="border:0;border-top:1px solid var(--adm-border);margin:2px 0;">' +
                '<div class="adm-field"><label class="adm-label">Tiêu đề SEO</label><input class="adm-input" name="seoTitle" placeholder="Tiêu đề hiển thị trên Google..." value="' + UI.esc(seoObj.title || '') + '"></div>' +
                '<div class="adm-field"><label class="adm-label">Mô tả SEO</label><textarea class="adm-textarea" name="seoDescription" rows="2" placeholder="Mô tả ngắn tối ưu SEO (140–160 ký tự)...">' + UI.esc(seoObj.description || '') + '</textarea></div>' +
                '<div class="adm-field"><label class="adm-label">Đường dẫn URL</label><input class="adm-input" id="anmSeoSlugIn" value="' + UI.esc(art ? (art.slug || slugify(art.title)) : '') + '"></div>' +
                '<div class="adm-field"><label class="adm-label">Từ khóa SEO</label><input class="adm-input" name="seoKeywords" placeholder="CASIC, khởi nghiệp, đổi mới sáng tạo, Cần Thơ" value="' + UI.esc(seoObj.keywords || '') + '"></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // Sticky Bottom Action Footer
        '<div class="adm-form-footer anm-sticky-footer">' +
          '<a class="adm-btn adm-btn--outline" href="news.html" id="anmBackBtn">← Quay lại</a>' +
          '<div class="adm-form-footer__actions">' +
            '<button type="button" class="adm-btn adm-btn--outline" id="anmSaveDraftBtn">Lưu bản nháp</button>' +
            '<button type="button" class="adm-btn adm-btn--gold" id="anmPreviewBtn">Xem trước</button>' +
            '<button type="button" class="adm-btn adm-btn--primary" id="anmPublishBtn">' + (isEdit ? 'Cập nhật / Xuất bản' : 'Xuất bản') + '</button>' +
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
    var statusSel = document.getElementById('anmStatusSel');
    var schedFields = document.getElementById('anmSchedPublishFields');
    var schedDateIn = document.getElementById('anmSchedDate');
    var schedTimeIn = document.getElementById('anmSchedTime');
    var autoHideToggle = document.getElementById('anmAutoHideToggle');
    var autoHideFields = document.getElementById('anmAutoHideFields');
    var hideDateIn = document.getElementById('anmHideDate');
    var hideTimeIn = document.getElementById('anmHideTime');
    var schedStatusBox = document.getElementById('anmScheduleStatusBox');

    var publishMode = initPublishMode;
    var formDirty = false;
    function markFormDirty() { formDirty = true; }

    function onBeforeUnload(ev) {
      if (formDirty || (wordEditor && typeof wordEditor.isDirty === 'function' && wordEditor.isDirty())) {
        ev.preventDefault();
        ev.returnValue = '';
      }
    }
    window.addEventListener('beforeunload', onBeforeUnload);
    form.addEventListener('input', markFormDirty);
    form.addEventListener('change', markFormDirty);

    // Accordion handlers for Card 3 & Card 4
    container.querySelectorAll('[data-anm-acc]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = document.getElementById(btn.getAttribute('data-anm-acc'));
        if (!target) return;
        var nextOpen = target.hidden;
        target.hidden = !nextOpen;
        btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      });
    });

    // Mount Microsoft Word Online Style Shared Editor
    var wordEditor = global.CASIC_WORD_EDITOR
      ? global.CASIC_WORD_EDITOR.mount(document.getElementById('anmWordEditorHost'), {
          initialHtml: initialHtml,
          placeholder: 'Bắt đầu soạn thảo hoặc dán nội dung từ Microsoft Word tại đây...',
          autosaveKey: 'news_' + (art ? art.id : 'new'),
          previewTitleGetter: function () { return titleIn ? titleIn.value.trim() : ''; }
        })
      : null;

    // Mount Cover Image Uploader
    var coverHost = document.getElementById('anmCoverUploaderHost');
    var coverUploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(coverHost, {
      baseDir: 'news/featured',
      entityLabel: 'ảnh đại diện bài viết',
      showMetaDetails: true,
      initialImage: initialCoverImg || '',
      initialMediaKey: initialCoverKey || '',
      initialMeta: art ? (art.imageMeta || null) : null,
      getTitleHint: function () { return titleIn ? titleIn.value.trim() : ''; }
    });

    // ---- Schedule Validation & Live Status Box ----
    function combineDateTime(d, t) {
      if (!d) return '';
      return d + 'T' + (t || '00:00');
    }
    function formatVNDateTime(d, t) {
      if (!d) return '';
      var p = d.split('-');
      return (t || '00:00') + ' ngày ' + (p.length === 3 ? (p[2] + '/' + p[1] + '/' + p[0]) : d);
    }
    function validateScheduleState() {
      var pubIso = publishMode === 'scheduled' ? combineDateTime(schedDateIn.value, schedTimeIn.value) : '';
      var hideOn = Boolean(autoHideToggle && autoHideToggle.checked);
      var hideIso = hideOn ? combineDateTime(hideDateIn.value, hideTimeIn.value) : '';
      var parseMs = (NewsStore && NewsStore.parseLocalDateTimeMs) ? NewsStore.parseLocalDateTimeMs : Date.parse;

      if (publishMode === 'scheduled' && (!schedDateIn.value || !schedTimeIn.value)) {
        return { ok: false, message: 'Vui lòng chọn đầy đủ Ngày đăng và Giờ đăng khi hẹn giờ.' };
      }
      if (hideOn && (!hideDateIn.value || !hideTimeIn.value)) {
        return { ok: false, message: 'Vui lòng chọn đầy đủ Ngày ẩn và Giờ ẩn khi bật hẹn giờ ẩn.' };
      }
      if (hideOn) {
        var hideMs = parseMs(hideIso);
        var refPubMs = publishMode === 'scheduled' ? parseMs(pubIso) : Date.now();
        if (isNaN(hideMs)) return { ok: false, message: 'Thời gian ẩn bài viết không hợp lệ.' };
        if (hideMs <= refPubMs) {
          return {
            ok: false,
            message: publishMode === 'scheduled'
              ? 'Thời gian ẩn bài viết phải lớn hơn thời gian hẹn đăng.'
              : 'Thời gian ẩn bài viết phải lớn hơn thời điểm hiện tại.'
          };
        }
      }
      return { ok: true, pubIso: pubIso, hideOn: hideOn, hideIso: hideIso };
    }

    function updateScheduleStatusBox() {
      if (!schedStatusBox) return;
      var chk = validateScheduleState();
      schedStatusBox.classList.remove('is-scheduled', 'is-error');
      if (!chk.ok) {
        schedStatusBox.classList.add('is-error');
        schedStatusBox.innerHTML = ICO_CLOCK + '<div><strong>Lịch chưa hợp lệ:</strong> ' + UI.esc(chk.message) + '</div>';
        return;
      }
      var lines = [];
      if (publishMode === 'scheduled') {
        schedStatusBox.classList.add('is-scheduled');
        lines.push('<strong>Hẹn giờ đăng:</strong> Chờ xuất bản lúc ' + UI.esc(formatVNDateTime(schedDateIn.value, schedTimeIn.value)));
      } else {
        lines.push('<strong>Thời gian đăng:</strong> Đăng ngay khi xuất bản');
      }
      if (chk.hideOn) {
        schedStatusBox.classList.add('is-scheduled');
        lines.push('<strong>Tự động ẩn:</strong> lúc ' + UI.esc(formatVNDateTime(hideDateIn.value, hideTimeIn.value)));
      } else {
        lines.push('<strong>Hẹn giờ ẩn:</strong> Tắt (không tự động ẩn)');
      }
      schedStatusBox.innerHTML = ICO_CLOCK + '<div>' + lines.join('<br>') + '</div>';
    }

    container.querySelectorAll('[data-pub-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        publishMode = btn.getAttribute('data-pub-mode');
        container.querySelectorAll('[data-pub-mode]').forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        schedFields.hidden = publishMode !== 'scheduled';
        if (publishMode === 'scheduled' && statusSel && statusSel.value !== 'draft') {
          statusSel.value = 'pending_publish';
        }
        markFormDirty();
        updateScheduleStatusBox();
      });
    });

    if (autoHideToggle) {
      autoHideToggle.addEventListener('change', function () {
        autoHideFields.hidden = !autoHideToggle.checked;
        markFormDirty();
        updateScheduleStatusBox();
      });
    }
    [schedDateIn, schedTimeIn, hideDateIn, hideTimeIn].forEach(function (inp) {
      if (inp) inp.addEventListener('change', updateScheduleStatusBox);
    });
    updateScheduleStatusBox();

    // ---- Chip Tag Input & Reusable Suggestions ----
    var tagBox = document.getElementById('anmTagBox');
    var tagChipsEl = document.getElementById('anmTagChips');
    var tagInput = document.getElementById('anmTagInput');
    var tagSuggestWrap = document.getElementById('anmTagSuggestWrap');

    function cleanTag(raw) {
      return (NewsStore && NewsStore.cleanTagText) ? NewsStore.cleanTagText(raw) : String(raw || '').replace(/^#+/, '').replace(/\s+/g, ' ').trim();
    }
    function hasTag(tagText) {
      var low = tagText.toLowerCase();
      return selectedTags.some(function (t) { return t.toLowerCase() === low; });
    }
    function addTag(raw) {
      var t = cleanTag(raw);
      if (!t) return false;
      if (hasTag(t)) {
        UI.toast('Tag "' + t + '" đã tồn tại trong bài viết.', 'info');
        return false;
      }
      selectedTags.push(t);
      if (NewsStore && typeof NewsStore.registerTags === 'function') {
        NewsStore.registerTags([t]);
      }
      markFormDirty();
      renderTagUi();
      return true;
    }
    function removeTag(idx) {
      selectedTags.splice(idx, 1);
      markFormDirty();
      renderTagUi();
    }
    function renderTagUi() {
      tagChipsEl.innerHTML = selectedTags.map(function (t, idx) {
        return '<span class="anm-tag-chip"><span>' + UI.esc(t) + '</span>' +
          '<button type="button" class="anm-tag-chip__rm" data-tag-rm="' + idx + '" aria-label="Xóa tag ' + UI.esc(t) + '">&times;</button>' +
        '</span>';
      }).join('');

      tagChipsEl.querySelectorAll('[data-tag-rm]').forEach(function (b) {
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          removeTag(parseInt(b.getAttribute('data-tag-rm'), 10));
        });
      });

      var q = cleanTag(tagInput.value).toLowerCase();
      var pool = (NewsStore && typeof NewsStore.getTagPool === 'function')
        ? NewsStore.getTagPool()
        : ['Khởi nghiệp', 'Đổi mới sáng tạo', 'Chuyển đổi số', 'Khoa học công nghệ', 'Doanh nghiệp', 'Sự kiện', 'Đầu tư', 'Hệ sinh thái khởi nghiệp'];

      var available = pool.filter(function (t) {
        if (hasTag(t)) return false;
        if (q && t.toLowerCase().indexOf(q) === -1) return false;
        return true;
      });

      var exactExists = q && (hasTag(q) || pool.some(function (t) { return t.toLowerCase() === q; }));
      var pillsHtml = '';
      if (q && !exactExists) {
        pillsHtml += '<button type="button" class="anm-tag-suggest-pill anm-tag-suggest-pill--create" data-tag-add="' + UI.esc(cleanTag(tagInput.value)) + '">+ Tạo tag mới "' + UI.esc(cleanTag(tagInput.value)) + '"</button>';
      }
      pillsHtml += available.slice(0, 12).map(function (t) {
        return '<button type="button" class="anm-tag-suggest-pill" data-tag-add="' + UI.esc(t) + '">+ ' + UI.esc(t) + '</button>';
      }).join('');

      tagSuggestWrap.innerHTML = pillsHtml
        ? '<span class="anm-tag-suggest-label">' + (q ? 'Kết quả tìm tag:' : 'Tag gợi ý (nhấn để thêm):') + '</span>' +
          '<div class="anm-tag-suggest-list">' + pillsHtml + '</div>'
        : '<span class="anm-tag-suggest-label">Đã chọn tất cả tag gợi ý — nhập nội dung mới rồi nhấn Enter để thêm tag.</span>';

      tagSuggestWrap.querySelectorAll('[data-tag-add]').forEach(function (b) {
        b.addEventListener('click', function () {
          addTag(b.getAttribute('data-tag-add'));
          tagInput.value = '';
          tagInput.focus();
          renderTagUi();
        });
      });
    }

    tagBox.addEventListener('click', function () { tagInput.focus(); });
    tagInput.addEventListener('input', function () {
      if (tagInput.value.indexOf(',') !== -1) {
        var parts = tagInput.value.split(',');
        var tail = parts.pop();
        parts.forEach(function (p) { if (cleanTag(p)) addTag(p); });
        tagInput.value = tail;
      }
      renderTagUi();
    });
    tagInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        if (cleanTag(tagInput.value)) {
          addTag(tagInput.value);
          tagInput.value = '';
          renderTagUi();
        }
      } else if (e.key === 'Backspace' && !tagInput.value && selectedTags.length) {
        removeTag(selectedTags.length - 1);
      }
    });
    renderTagUi();

    function syncSlugDisplay(val) {
      var clean = slugify(val) || 'duong-dan-bai-viet';
      if (slugPreview) slugPreview.textContent = 'chi-tiet-tin-tuc.html?slug=' + clean;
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

    function renderLibraryPickerTray(trayEl, onPick) {
      var latestDb = DS.getDb();
      var items = (latestDb.cms && Array.isArray(latestDb.cms.media)) ? latestDb.cms.media : [];
      trayEl.innerHTML =
        '<div class="anm-picker-tray__head">' +
          '<strong style="font-size:0.82rem;color:var(--adm-navy);">Thư viện hình ảnh (' + items.length + ' ảnh)</strong>' +
          '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-close-tray>Đóng</button>' +
        '</div>' +
        (items.length
          ? '<div class="anm-picker-tray__grid">' + items.map(function (m) {
              return '<button type="button" class="anm-picker-item" data-pick-med="' + UI.esc(m.id) + '">' +
                '<img src="' + UI.esc(UI.imgUrl(m.url)) + '"' + UI.mediaKeyAttr(m) + ' alt="">' +
                '<span>' + UI.esc(m.title || m.fileName || 'Ảnh') + '</span>' +
              '</button>';
            }).join('') + '</div>'
          : '<div style="font-size:0.8rem;color:var(--adm-muted);">Chưa có ảnh trong thư viện. Hãy tải ảnh lên từ máy tính.</div>');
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
      if (global.CASIC_MEDIA_PICKER && typeof global.CASIC_MEDIA_PICKER.open === 'function') {
        global.CASIC_MEDIA_PICKER.open({
          type: 'image',
          lockType: true,
          multiple: false,
          title: 'Chọn Ảnh đại diện bài viết từ Thư viện Đa phương tiện',
          onSelect: function (med) {
            if (!med) return;
            coverUploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(coverHost, {
              baseDir: 'news/featured',
              entityLabel: 'ảnh đại diện bài viết',
              showMetaDetails: true,
              hideLibraryBtn: true,
              initialImage: med.url || med.imageMediaKey || '',
              initialMediaKey: med.imageMediaKey || (String(med.url || '').indexOf('idb:') === 0 ? med.url : ''),
              getTitleHint: function () { return titleIn.value.trim(); }
            });
            markFormDirty();
            UI.toast('Đã chọn ảnh đại diện từ Thư viện Đa phương tiện.', 'success');
          }
        });
        return;
      }
      var tray = document.getElementById('anmCoverLibTray');
      if (!tray.hidden) { tray.hidden = true; return; }
      renderLibraryPickerTray(tray, function (med) {
        coverUploader = global.CASIC_ADMIN_IMAGE_UPLOADER.mount(coverHost, {
          baseDir: 'news/featured',
          entityLabel: 'ảnh đại diện bài viết',
          showMetaDetails: true,
          initialImage: med.url || med.imageMediaKey || '',
          initialMediaKey: med.imageMediaKey || (String(med.url || '').indexOf('idb:') === 0 ? med.url : ''),
          getTitleHint: function () { return titleIn.value.trim(); }
        });
        UI.toast('Đã chọn ảnh đại diện từ thư viện.', 'success');
      });
    });

    function insertHtmlAtCursor(html) {
      if (!wordEditor) return;
      if (typeof wordEditor.insertHtmlAtCursor === 'function') {
        wordEditor.insertHtmlAtCursor(html);
      } else {
        wordEditor.setHtml(wordEditor.getHtml() + html);
      }
    }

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
          insertHtmlAtCursor('<figure style="text-align:center;"><img src="' + UI.esc(UI.imgUrl(g.src)) + '"' + (g.mediaKey ? (' data-media-key="' + UI.esc(g.mediaKey) + '"') : '') + ' data-orig-src="' + UI.esc(g.src) + '" alt="' + UI.esc(g.caption || '') + '" style="width:100%;height:auto;">' + (g.caption ? '<figcaption>' + UI.esc(g.caption) + '</figcaption>' : '') + '</figure><p><br></p>');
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
      if (progLbl) progLbl.textContent = 'Đang tải ' + files.length + ' hình ảnh lên hệ thống CASIC...';
      if (progPct) progPct.textContent = '5%';
      if (progBar) progBar.style.width = '5%';

      uploadFilesToCasicServer(files, function (pct) {
        if (progPct) progPct.textContent = pct + '%';
        if (progBar) progBar.style.width = pct + '%';
      }).then(function (savedItems) {
        savedItems.forEach(function (meta) {
          var reg = DS.registerMediaAsset(meta);
          var item = reg.item;
          galleryItems.push({ src: item.url, mediaKey: item.imageMediaKey || '', caption: item.title || '' });
        });
        if (progBox) progBox.hidden = true;
        renderGalleryManager();
        UI.toast('Đã tải lên thành công ' + savedItems.length + ' hình ảnh.', 'success');
      }).catch(function (err) {
        if (progBox) progBox.hidden = true;
        UI.toast((err && err.message) || 'Tải ảnh lên thất bại.', 'danger');
      });
    }

    var galMultiIn = document.getElementById('anmGalleryMultiInput');
    if (galMultiIn) {
      galMultiIn.addEventListener('click', function (e) { e.stopPropagation(); galMultiIn.value = ''; });
      galMultiIn.addEventListener('change', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var picked = galMultiIn.files ? Array.from(galMultiIn.files) : [];
        galMultiIn.value = '';
        if (picked.length) uploadGalleryFiles(picked);
      });
    }

    var galBody = document.getElementById('anmGalleryCardBody');
    if (galBody) {
      galBody.addEventListener('dragover', function (e) { e.preventDefault(); galBody.style.background = '#EFF6FF'; });
      galBody.addEventListener('dragleave', function () { galBody.style.background = ''; });
      galBody.addEventListener('drop', function (e) {
        e.preventDefault();
        galBody.style.background = '';
        uploadGalleryFiles(e.dataTransfer && e.dataTransfer.files);
      });
    }

    document.getElementById('anmGalleryPickLibBtn').addEventListener('click', function () {
      if (global.CASIC_MEDIA_PICKER && typeof global.CASIC_MEDIA_PICKER.open === 'function') {
        global.CASIC_MEDIA_PICKER.open({
          type: 'image',
          lockType: true,
          multiple: true,
          title: 'Chọn nhiều hình ảnh từ Thư viện Đa phương tiện',
          onSelect: function (meds) {
            var arr = Array.isArray(meds) ? meds : (meds ? [meds] : []);
            var added = 0;
            arr.forEach(function (med) {
              var dup = galleryItems.some(function (g) { return (g.mediaKey && g.mediaKey === med.imageMediaKey) || g.src === med.url; });
              if (!dup) {
                galleryItems.push({ src: med.url, mediaKey: med.imageMediaKey || '', caption: med.title || '' });
                added++;
              }
            });
            if (added > 0) {
              markFormDirty();
              renderGalleryManager();
              UI.toast('Đã thêm ' + added + ' hình ảnh từ Thư viện Đa phương tiện.', 'success');
            }
          }
        });
        return;
      }
      var tray = document.getElementById('anmGalleryLibTray');
      if (!tray.hidden) { tray.hidden = true; return; }
      renderLibraryPickerTray(tray, function (med) {
        var dup = galleryItems.some(function (g) { return (g.mediaKey && g.mediaKey === med.imageMediaKey) || g.src === med.url; });
        if (dup) { UI.toast('Hình ảnh này đã có trong bộ ảnh bài viết.', 'info'); return; }
        galleryItems.push({ src: med.url, mediaKey: med.imageMediaKey || '', caption: med.title || '' });
        renderGalleryManager();
      });
    });

    function normalizeStoredImageUrl(u) {
      var s = String(u || '').trim();
      if (!s) return '';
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
      // Flush any uncommitted text in tag input
      if (tagInput && cleanTag(tagInput.value)) {
        addTag(tagInput.value);
        tagInput.value = '';
      }
      var title = titleIn.value.trim();
      var htmlBody = extractCleanEditorHtml();
      var plainBody = stripHtmlToPlain(htmlBody);
      var slugVal = slugify(slugIn.value.trim() || title);
      var schedIso = publishMode === 'scheduled' ? combineDateTime(schedDateIn.value, schedTimeIn.value) : '';
      var hideOn = Boolean(autoHideToggle && autoHideToggle.checked);
      var hideIso = hideOn ? combineDateTime(hideDateIn.value, hideTimeIn.value) : '';

      var finalStatus = overrideStatus || (statusSel ? statusSel.value : 'draft');
      // Rule: Scheduled publish articles must be 'pending_publish' unless explicitly saved as 'draft'
      if (finalStatus !== 'draft' && publishMode === 'scheduled' && overrideStatus !== 'hidden') {
        var parseMs = (NewsStore && NewsStore.parseLocalDateTimeMs) ? NewsStore.parseLocalDateTimeMs : Date.parse;
        var pubMs = parseMs(schedIso);
        if (!isNaN(pubMs) && pubMs > Date.now()) {
          finalStatus = 'pending_publish';
        }
      }

      var pubDate = publishMode === 'scheduled'
        ? (schedDateIn.value || todayStr)
        : ((art && art.publishedAt) ? String(art.publishedAt).slice(0, 10) : todayStr);

      return {
        title: title,
        slug: slugVal,
        summary: form.summary.value.trim() || plainBody.slice(0, 220),
        content: plainBody,
        contentHtml: htmlBody,
        category: form.category.value || 'Tin tức CASIC',
        author: form.author.value.trim() || 'Ban Biên tập CASIC',
        publisherUnit: (form.publisherUnit && form.publisherUnit.value.trim()) || 'Trung tâm CASIC TP. Cần Thơ',
        status: finalStatus,
        publishedAt: pubDate,
        publishMode: publishMode,
        scheduledAt: schedIso,
        autoHideEnabled: hideOn,
        autoHideAt: hideIso,
        tags: selectedTags.slice(),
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
      var schedChk = validateScheduleState();
      if (!schedChk.ok) {
        errEl.textContent = schedChk.message;
        errEl.hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      var payload = collectPayload(overrideStatus);
      if (!payload.title || !payload.content) {
        errEl.textContent = 'Vui lòng nhập đầy đủ Tiêu đề bài viết và Nội dung chi tiết.';
        errEl.hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (NewsStore && typeof NewsStore.registerTags === 'function' && payload.tags.length) {
        NewsStore.registerTags(payload.tags);
      }
      coverUploader.commit().then(function (imgRes) {
        payload.image = imgRes.image || (art && art.image) || 'image/hubs/05-casic-complex.png';
        payload.imageMediaKey = imgRes.imageMediaKey || '';
        payload.imageTargetPath = imgRes.imageTargetPath || payload.image;
        payload.imageMeta = imgRes.imageMeta || null;
        if (!isEdit) payload.createdAt = new Date().toISOString();

        DS.upsertItem('articles', isEdit ? art.id : null, payload, {
          module: 'Quản lý tin tức',
          prefix: 'art',
          action: 'Thay đổi nội dung',
          detail: (isEdit ? 'Cập nhật bài viết: ' : 'Tạo bài viết mới: ') + payload.title
        });
        formDirty = false;
        window.removeEventListener('beforeunload', onBeforeUnload);
        if (wordEditor) wordEditor.markSaved();
        if (NewsStore && typeof NewsStore.syncScheduledArticles === 'function') {
          NewsStore.syncScheduledArticles({ silent: true });
        }
        var finalMsg = payload.status === 'pending_publish' && publishMode === 'scheduled'
          ? ('Đã lên lịch xuất bản bài viết lúc ' + formatVNDateTime(schedDateIn.value, schedTimeIn.value) + '.')
          : successMsg;
        UI.go('news.html', finalMsg, 'success');
      }).catch(function (err) {
        errEl.textContent = (err && err.message) || 'Không thể xử lý ảnh đại diện bài viết.';
        errEl.hidden = false;
      });
    }

    document.getElementById('anmSaveDraftBtn').addEventListener('click', function () {
      persistArticle('draft', 'Đã lưu bản nháp bài viết (giữ nguyên lịch hẹn đã thiết lập).');
    });

    document.getElementById('anmPublishBtn').addEventListener('click', function () {
      var schedChk = validateScheduleState();
      if (!schedChk.ok) {
        errEl.textContent = schedChk.message;
        errEl.hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      confirmBar.hidden = false;
      confirmBar.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    document.getElementById('anmCancelPubBtn').addEventListener('click', function () {
      confirmBar.hidden = true;
    });
    document.getElementById('anmConfirmPubBtn').addEventListener('click', function () {
      confirmBar.hidden = true;
      var targetSt = (publishMode === 'scheduled') ? 'pending_publish' : 'published';
      persistArticle(targetSt, isEdit ? 'Đã cập nhật và xuất bản bài viết lên website CASIC!' : 'Đã xuất bản bài viết mới lên website CASIC!');
    });

    document.getElementById('anmPreviewBtn').addEventListener('click', function () {
      errEl.hidden = true;
      var payload = collectPayload();
      if (!payload.title) {
        errEl.textContent = 'Vui lòng nhập Tiêu đề bài viết trước khi xem trước.';
        errEl.hidden = false;
        return;
      }
      coverUploader.commit().then(function (imgRes) {
        payload.id = isEdit ? art.id : ('preview-' + Date.now());
        payload.image = imgRes.image || (art && art.image) || 'image/hubs/05-casic-complex.png';
        payload.imageMediaKey = imgRes.imageMediaKey || '';
        localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(payload));
        window.open('../chi-tiet-tin-tuc.html?preview=draft', '_blank', 'noopener');
      });
    });
  }

  /* ==========================================================================
     3. CHI TIẾT & XÓA BÀI VIẾT + DANH MỤC TIN TỨC
     ========================================================================== */
  function renderNewsDetail(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var a = (db.articles || []).find(function (x) { return x.id === ctx.id; });
    if (!a) { UI.renderNotFound(container, { backHref: 'news.html', backLabel: 'Quay lại Quản lý tin tức' }); return; }
    var bodyHtml = a.contentHtml || plainTextToHtml(a.content || '');
    var previewHref = '../chi-tiet-tin-tuc.html?id=' + encodeURIComponent(a.id) + (a.status === 'published' ? '' : '&preview=1');

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + UI.esc(a.title) + '</h1><p class="adm-page-sub">' + UI.esc((a.category || 'Tin tức CASIC') + ' • ' + (a.author || 'Ban Biên tập CASIC')) + '</p></div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="news.html">← Quay lại danh sách</a>' +
          '<a class="adm-btn adm-btn--outline" href="' + previewHref + '" target="_blank" rel="noopener">Xem trên Website</a>' +
          '<a class="adm-btn adm-btn--primary" href="news-edit.html?id=' + encodeURIComponent(a.id) + '">Chỉnh sửa</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-form-card">' +
        '<div class="adm-form-card__head"><h2 class="adm-form-card__title">Nội dung bài viết</h2>' + UI.badge(a.status || 'draft') + '</div>' +
        '<div class="adm-form-card__body">' +
          '<img src="' + UI.esc(UI.imgUrl(a.image)) + '"' + UI.mediaKeyAttr(a) + ' alt="" style="width:100%;max-width:560px;max-height:260px;object-fit:cover;display:block;margin:0 auto 14px;border-radius:12px;border:1px solid var(--adm-border);">' +
          (a.summary ? '<p style="font-size:0.96rem;font-weight:600;color:var(--adm-navy);margin-bottom:14px;padding:12px 14px;background:#F8FAFD;border-left:3px solid var(--adm-blue);border-radius:0 8px 8px 0;">' + UI.esc(a.summary) + '</p>' : '') +
          '<div class="cwe-preview-doc">' + bodyHtml + '</div>' +
        '</div>' +
      '</div>';
    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(container);
  }

  function renderNewsDelete(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var a = (db.articles || []).find(function (x) { return x.id === ctx.id; });
    if (!a) { UI.renderNotFound(container, { backHref: 'news.html', backLabel: 'Quay lại Quản lý tin tức' }); return; }

    UI.renderDeletePage(container, {
      pageTitle: 'Xác nhận xóa bài viết',
      pageSub: 'Bài viết đã xóa sẽ ngừng hiển thị ngay trên website CASIC.',
      backHref: 'news.html',
      backLabel: 'Quay lại Quản lý tin tức',
      heading: 'Xóa bài viết "' + a.title + '"?',
      summary: [
        { label: 'Tiêu đề', value: a.title, full: true },
        { label: 'Danh mục', value: a.category || 'Tin tức CASIC' },
        { label: 'Trạng thái', rawHtml: UI.badge(a.status || 'draft') },
        { label: 'Tác giả', value: a.author || 'Ban Biên tập CASIC' },
        { label: 'Ngày xuất bản', value: UI.formatDateVN(a.publishedAt) }
      ],
      onConfirm: function () {
        DS.deleteItem('articles', a.id, { module: 'Quản lý tin tức', detail: 'Xóa bài viết: ' + a.title });
        UI.go('news.html', 'Đã xóa bài viết "' + a.title + '".', 'success');
      }
    });
  }

  function renderNewsCategories(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var cats = getNewsCategories(db);
    var articles = Array.isArray(db.articles) ? db.articles : [];

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Danh mục tin tức</h1><p class="adm-page-sub">Quản lý nhóm danh mục bài viết hiển thị trên cổng tin tức CASIC.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="news.html">← Danh sách bài viết</a></div>' +
      '</div>' +
      renderNewsModuleTabs('news-categories', db) +
      '<div class="adm-card"><div class="adm-table-wrap"><table class="adm-table">' +
        '<thead><tr><th>Tên danh mục</th><th>Slug</th><th>Số bài viết</th><th>Trạng thái</th></tr></thead>' +
        '<tbody>' +
          cats.map(function (c) {
            var cnt = articles.filter(function (a) { return a && a.category === c.name; }).length;
            return '<tr><td><strong>' + UI.esc(c.name) + '</strong></td><td><code>' + UI.esc(c.slug || slugify(c.name)) + '</code></td><td>' + cnt + ' bài</td><td>' + UI.badge(c.status || 'active') + '</td></tr>';
          }).join('') +
        '</tbody></table></div></div>';
  }

  // Register complete dedicated News Management routes (2-column composer matching reference UI)
  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES.news = { render: renderNewsList };
  global.CASIC_ADMIN_MODULES['news-create'] = { render: renderNewsComposer };
  global.CASIC_ADMIN_MODULES['news-edit'] = { render: renderNewsComposer };
  global.CASIC_ADMIN_MODULES['news-detail'] = { render: renderNewsDetail };
  global.CASIC_ADMIN_MODULES['news-delete'] = { render: renderNewsDelete };
  global.CASIC_ADMIN_MODULES['news-categories'] = { render: renderNewsCategories };
  global.__CASIC_NEWS_MANAGER_LOADED__ = true;
})(window);
