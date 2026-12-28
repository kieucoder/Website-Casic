/* ============================================================================
   CASIC ADMIN — CENTRALIZED MEDIA LIBRARY MODULE & SHARED PICKER
   File: admin/modules/media-library.js
   Routes:
     - media         (Tất cả tệp — Dashboard + 5 KPIs + Grid/List + Inspector)
     - media-images  (Quản lý Hình ảnh)
     - media-audio   (Quản lý Âm thanh — Inline HTML5 Player)
     - media-videos  (Quản lý Video — Thumbnails + Detail Player, no autoplay)
     - media-folders (Quản lý Thư mục — Default hierarchy + Custom folders)
   Exports:
     - window.CASIC_MEDIA_PICKER.open({ type, multiple, title, onSelect })
   ============================================================================ */

(function (global) {
  'use strict';

  var FOLDERS_STORAGE_KEY = 'casic_media_folders_v1';
  var DEFAULT_FOLDERS = [
    { path: 'images/logo', name: 'Logo', group: 'images', isDefault: true },
    { path: 'images/banners', name: 'Banners', group: 'images', isDefault: true },
    { path: 'images/news', name: 'Tin tức', group: 'images', isDefault: true },
    { path: 'images/events', name: 'Sự kiện', group: 'images', isDefault: true },
    { path: 'images/partners', name: 'Đối tác', group: 'images', isDefault: true },
    { path: 'images/hubs', name: 'Cơ sở & Không gian', group: 'images', isDefault: true },
    { path: 'images/products', name: 'Sản phẩm & Giải pháp', group: 'images', isDefault: true },
    { path: 'audio/introductions', name: 'Giới thiệu (Audio)', group: 'audio', isDefault: true },
    { path: 'audio/events', name: 'Sự kiện (Audio)', group: 'audio', isDefault: true },
    { path: 'videos/introductions', name: 'Giới thiệu (Video)', group: 'videos', isDefault: true },
    { path: 'videos/events', name: 'Sự kiện (Video)', group: 'videos', isDefault: true },
    { path: 'videos/promotions', name: 'Truyền thông (Video)', group: 'videos', isDefault: true }
  ];

  var state = {
    q: '',
    type: 'all',
    folder: 'all',
    date: '',
    sort: 'newest',
    view: 'grid', // 'grid' | 'list'
    page: 1,
    pageSize: 16,
    selectedId: null,
    checkedIds: {},
    showUploadPanel: false,
    showFolderForm: false,
    uploadFolder: 'images/news',
    queuedFiles: [],
    uploading: false,
    uploadPct: 0,
    serverSynced: false,
    deleteWarningId: null
  };

  function slugify(str) {
    return String(str || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  }

  function formatBytes(bytes) {
    var b = Number(bytes || 0);
    if (!b) return '0 B';
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
    return (b / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function formatDuration(sec) {
    var s = Math.round(Number(sec) || 0);
    if (!s) return '—';
    var m = Math.floor(s / 60);
    var r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function detectMediaType(item) {
    if (item && item.mediaType) return item.mediaType;
    var fmt = String((item && item.format) || '').toUpperCase();
    if (['MP3', 'WAV', 'M4A', 'AAC', 'OGG'].indexOf(fmt) !== -1) return 'audio';
    if (['MP4', 'WEBM', 'MOV'].indexOf(fmt) !== -1) return 'video';
    var u = String((item && (item.url || item.fileName)) || '').toLowerCase();
    if (/\.(mp3|wav|m4a|aac|ogg)(\?|$)/.test(u)) return 'audio';
    if (/\.(mp4|webm|mov)(\?|$)/.test(u)) return 'video';
    return 'image';
  }

  function inferDefaultFolder(item) {
    if (item && item.folder) return item.folder;
    var t = detectMediaType(item);
    var u = String((item && item.url) || '').toLowerCase();
    if (t === 'audio') return 'audio/introductions';
    if (t === 'video') return 'videos/introductions';
    if (u.indexOf('partner') !== -1 || u.indexOf('logo') !== -1) return 'images/partners';
    if (u.indexOf('hub') !== -1 || u.indexOf('room') !== -1) return 'images/hubs';
    if (u.indexOf('event') !== -1) return 'images/events';
    if (u.indexOf('banner') !== -1) return 'images/banners';
    return 'images/news';
  }

  function getFolders() {
    var saved = [];
    try {
      var raw = global.localStorage.getItem(FOLDERS_STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed) && parsed.length) saved = parsed;
    } catch (_) {}
    var map = {};
    var out = [];
    DEFAULT_FOLDERS.concat(saved).forEach(function (f) {
      if (!f || !f.path || map[f.path]) return;
      map[f.path] = true;
      out.push(Object.assign({}, f));
    });
    // Also discover any custom folder assigned to existing items
    var DS = global.CASIC_ADMIN_DATA;
    var db = DS ? DS.getDb() : null;
    ((db && db.cms && db.cms.media) || []).forEach(function (m) {
      if (m && m.folder && !map[m.folder]) {
        map[m.folder] = true;
        out.push({ path: m.folder, name: m.folder.split('/').pop(), group: m.folder.split('/')[0] || 'images', isDefault: false });
      }
    });
    return out;
  }

  function saveFolders(list) {
    try {
      global.localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function normalizeItem(m) {
    var mediaType = detectMediaType(m);
    var folder = inferDefaultFolder(m);
    var fName = m.fileName || (String(m.url || '').split('/').pop() || m.title || 'file');
    var fmt = String(m.format || (fName.split('.').pop() || (mediaType === 'audio' ? 'MP3' : (mediaType === 'video' ? 'MP4' : 'JPG')))).toUpperCase();
    return Object.assign({}, m, {
      mediaType: mediaType,
      folder: folder,
      fileName: fName,
      format: fmt === 'JPEG' ? 'JPG' : fmt,
      title: m.title || fName.replace(/\.[^.]+$/, ''),
      alt: m.alt || '',
      description: m.description || '',
      duration: m.duration || '',
      dimensions: m.dimensions || '—',
      sizeBytes: Number(m.sizeBytes) || 0,
      archived: Boolean(m.archived)
    });
  }

  function getAllMedia(db) {
    var raw = (db && db.cms && Array.isArray(db.cms.media)) ? db.cms.media : [];
    return raw.filter(Boolean).map(normalizeItem);
  }

  function syncServerMedia(DS) {
    if (!global.CASIC_MEDIA_STORE || typeof global.CASIC_MEDIA_STORE.fetchServerMedia !== 'function') {
      return Promise.resolve([]);
    }
    return global.CASIC_MEDIA_STORE.fetchServerMedia().then(function (items) {
      if (Array.isArray(items) && items.length && DS && typeof DS.registerMediaAsset === 'function') {
        items.forEach(function (it) {
          DS.registerMediaAsset(Object.assign({}, it, {
            mediaType: detectMediaType(it),
            folder: inferDefaultFolder(it),
            serverStored: true
          }));
        });
      }
      return items;
    }).catch(function () { return []; });
  }

  /**
   * Section 9: Scan ALL CASIC modules to detect where a media file is currently used.
   * Returns array of { module, title, role, href }.
   */
  function findMediaReferences(db, item) {
    if (!db || !item) return [];
    var u = String(item.url || '').trim().replace(/^(\.\.\/)+/, '');
    var mk = String(item.imageMediaKey || '').trim();
    if (!u && !mk) return [];
    var refs = [];

    function matchesVal(val) {
      if (!val) return false;
      var s = String(val).trim().replace(/^(\.\.\/)+/, '');
      return (u && (s === u || s.indexOf(u) !== -1)) || (mk && s === mk);
    }

    (db.articles || []).forEach(function (a) {
      if (!a) return;
      if (matchesVal(a.image) || matchesVal(a.imageMediaKey)) {
        refs.push({ module: 'Tin tức', title: a.title, role: 'Ảnh đại diện bài viết', href: 'news-edit.html?id=' + encodeURIComponent(a.id) });
      } else if (matchesVal(a.contentHtml) || (Array.isArray(a.gallery) && a.gallery.some(function (g) { return g && (matchesVal(g.src) || matchesVal(g.url) || matchesVal(g.mediaKey)); }))) {
        refs.push({ module: 'Tin tức', title: a.title, role: 'Nội dung / Bộ ảnh bài viết', href: 'news-edit.html?id=' + encodeURIComponent(a.id) });
      }
    });

    (db.events || []).forEach(function (e) {
      if (!e) return;
      if (matchesVal(e.image) || matchesVal(e.imageMediaKey) || matchesVal(e.descriptionHtml) || matchesVal(e.videoUrl)) {
        refs.push({ module: 'Sự kiện', title: e.title, role: 'Hình ảnh / Video sự kiện', href: 'event-edit.html?id=' + encodeURIComponent(e.id) });
      }
    });

    (db.facilities || []).forEach(function (f) {
      if (f && (matchesVal(f.image) || matchesVal(f.imageMediaKey))) {
        refs.push({ module: 'Cơ sở', title: f.name, role: 'Ảnh đại diện cơ sở', href: 'rooms.html' });
      }
    });

    (db.rooms || []).forEach(function (r) {
      if (r && (matchesVal(r.image) || matchesVal(r.imageMediaKey))) {
        refs.push({ module: 'Phòng họp', title: r.name, role: 'Ảnh đại diện phòng', href: 'room-edit.html?id=' + encodeURIComponent(r.id) });
      }
    });

    (db.partners || []).forEach(function (p) {
      if (p && (matchesVal(p.logo) || matchesVal(p.logoMediaKey) || matchesVal(p.image))) {
        refs.push({ module: 'Đối tác', title: p.name, role: 'Logo đối tác', href: 'partner-edit.html?id=' + encodeURIComponent(p.id) });
      }
    });

    (db.staff || []).forEach(function (s) {
      if (s && (matchesVal(s.img) || matchesVal(s.imageMediaKey))) {
        refs.push({ module: 'Nhân sự', title: s.name, role: 'Ảnh đại diện nhân sự', href: 'staff-edit.html?id=' + encodeURIComponent(s.id) });
      }
    });

    (db.notifications || []).forEach(function (n) {
      if (n && (matchesVal(n.image) || matchesVal(n.imageMediaKey) || matchesVal(n.contentHtml))) {
        refs.push({ module: 'Thông báo', title: n.title, role: 'Ảnh thông báo', href: 'notification-edit.html?id=' + encodeURIComponent(n.id) });
      }
    });

    if (db.cms && db.cms.home && (matchesVal(db.cms.home.heroBannerImage) || matchesVal(db.cms.home.heroBannerMediaKey))) {
      refs.push({ module: 'Trang chủ', title: 'Banner Trang chủ CASIC', role: 'Hình ảnh banner chính', href: 'cms-home.html' });
    }

    return refs;
  }

  function extractClientMediaMeta(file) {
    return new Promise(function (resolve) {
      var v = global.CASIC_MEDIA_STORE ? global.CASIC_MEDIA_STORE.validateMediaFile(file) : { ok: true, mediaType: 'image' };
      var objUrl = URL.createObjectURL(file);
      if (v.mediaType === 'image') {
        var img = new Image();
        img.onload = function () {
          var d = img.naturalWidth && img.naturalHeight ? (img.naturalWidth + ' × ' + img.naturalHeight + ' px') : '—';
          URL.revokeObjectURL(objUrl);
          resolve({ dimensions: d, duration: '' });
        };
        img.onerror = function () { URL.revokeObjectURL(objUrl); resolve({ dimensions: '—', duration: '' }); };
        img.src = objUrl;
      } else if (v.mediaType === 'audio') {
        var au = document.createElement('audio');
        au.preload = 'metadata';
        au.onloadedmetadata = function () {
          var dur = formatDuration(au.duration);
          URL.revokeObjectURL(objUrl);
          resolve({ dimensions: '—', duration: dur });
        };
        au.onerror = function () { URL.revokeObjectURL(objUrl); resolve({ dimensions: '—', duration: '—' }); };
        au.src = objUrl;
      } else if (v.mediaType === 'video') {
        var vid = document.createElement('video');
        vid.preload = 'metadata';
        vid.onloadedmetadata = function () {
          var dur = formatDuration(vid.duration);
          var dims = vid.videoWidth && vid.videoHeight ? (vid.videoWidth + ' × ' + vid.videoHeight + ' px') : '—';
          URL.revokeObjectURL(objUrl);
          resolve({ dimensions: dims, duration: dur });
        };
        vid.onerror = function () { URL.revokeObjectURL(objUrl); resolve({ dimensions: '—', duration: '—' }); };
        vid.src = objUrl;
      } else {
        URL.revokeObjectURL(objUrl);
        resolve({ dimensions: '—', duration: '' });
      }
    });
  }

  function renderTabs(activeKey, counts) {
    var tabs = [
      { key: 'media', href: 'media.html', label: 'Tất cả tệp', count: counts.total },
      { key: 'media-images', href: 'media-images.html', label: 'Hình ảnh', count: counts.images },
      { key: 'media-audio', href: 'media-audio.html', label: 'Âm thanh', count: counts.audio },
      { key: 'media-videos', href: 'media-videos.html', label: 'Video', count: counts.videos },
      { key: 'media-folders', href: 'media-folders.html', label: 'Quản lý thư mục', count: counts.folders }
    ];
    return '<div class="adm-tabs">' + tabs.map(function (t) {
      return '<a class="adm-tab' + (t.key === activeKey ? ' is-active' : '') + '" href="' + t.href + '" style="text-decoration:none;">' +
        t.label + ' <span class="adm-tab__count">' + t.count + '</span></a>';
    }).join('') + '</div>';
  }

  function renderMediaPage(container, ctx, fixedType) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var MS = global.CASIC_MEDIA_STORE;

    if (!state.serverSynced) {
      state.serverSynced = true;
      syncServerMedia(DS).then(function (items) {
        if (items && items.length) renderMediaPage(container, ctx, fixedType);
      });
    }

    var db = DS.getDb();
    var allItems = getAllMedia(db);
    var folders = getFolders();

    var imgItems = allItems.filter(function (x) { return x.mediaType === 'image'; });
    var audItems = allItems.filter(function (x) { return x.mediaType === 'audio'; });
    var vidItems = allItems.filter(function (x) { return x.mediaType === 'video'; });
    var totalBytes = allItems.reduce(function (sum, x) { return sum + (Number(x.sizeBytes) || 0); }, 0);

    var counts = {
      total: allItems.length,
      images: imgItems.length,
      audio: audItems.length,
      videos: vidItems.length,
      folders: folders.length
    };

    var activeRoute = fixedType === 'image' ? 'media-images'
      : (fixedType === 'audio' ? 'media-audio'
      : (fixedType === 'video' ? 'media-videos' : 'media'));

    var effectiveType = fixedType || state.type;
    var filtered = allItems.filter(function (m) {
      if (effectiveType !== 'all' && m.mediaType !== effectiveType) return false;
      if (state.folder !== 'all' && m.folder !== state.folder) return false;
      if (state.date && String(m.uploadedAt || m.createdAt || '').slice(0, 10) !== state.date) return false;
      if (state.q) {
        var hay = [m.title, m.fileName, m.format, m.folder, m.alt, m.description].join(' ').toLowerCase();
        if (hay.indexOf(state.q.toLowerCase()) === -1) return false;
      }
      return true;
    });

    filtered.sort(function (a, b) {
      if (state.sort === 'oldest') return String(a.uploadedAt || a.createdAt || '').localeCompare(String(b.uploadedAt || b.createdAt || ''));
      if (state.sort === 'name') return String(a.title || a.fileName || '').localeCompare(String(b.title || b.fileName || ''), 'vi');
      if (state.sort === 'size') return (Number(b.sizeBytes) || 0) - (Number(a.sizeBytes) || 0);
      return String(b.uploadedAt || b.createdAt || '').localeCompare(String(a.uploadedAt || a.createdAt || ''));
    });

    var pg = UI.paginate(filtered, state.page, state.pageSize);
    state.page = pg.page;

    var selectedItem = state.selectedId ? allItems.find(function (x) { return x.id === state.selectedId; }) : null;
    if (!selectedItem) state.selectedId = null;
    var checkedList = Object.keys(state.checkedIds).filter(function (id) { return state.checkedIds[id] && allItems.some(function (x) { return x.id === id; }); });

    var pageTitle = fixedType === 'image' ? 'Quản lý Hình ảnh'
      : (fixedType === 'audio' ? 'Quản lý Âm thanh'
      : (fixedType === 'video' ? 'Quản lý Video' : 'Thư viện Đa phương tiện'));
    var pageSub = fixedType === 'image' ? 'Kho hình ảnh dùng chung (JPG, PNG, WEBP, GIF, SVG an toàn) cho toàn bộ website CASIC.'
      : (fixedType === 'audio' ? 'Kho tệp âm thanh (MP3, WAV, M4A, AAC, OGG) — hỗ trợ phát thử trực tiếp trên giao diện quản trị.'
      : (fixedType === 'video' ? 'Kho video truyền thông & giới thiệu (MP4, WEBM, MOV) — xem trước có kiểm soát, không tự phát âm thanh.'
      : 'Quản lý tập trung toàn bộ Hình ảnh, Âm thanh và Video dùng chung trên toàn hệ thống CASIC.'));

    var acceptAttr = fixedType === 'image' ? '.jpg,.jpeg,.png,.webp,.gif,.svg,image/*'
      : (fixedType === 'audio' ? '.mp3,.wav,.m4a,.aac,.ogg,audio/*'
      : (fixedType === 'video' ? '.mp4,.webm,.mov,video/*'
      : '.jpg,.jpeg,.png,.webp,.gif,.svg,.mp3,.wav,.m4a,.aac,.ogg,.mp4,.webm,.mov'));

    // Build Upload Staging Panel (inline, zero modal)
    var uploadPanelHtml = state.showUploadPanel
      ? '<div class="ml-upload-panel" id="mlUploadPanel">' +
          '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;">' +
            '<div><strong style="color:#0B2A4A;font-size:0.95rem;">Tải tệp đa phương tiện lên hệ thống</strong>' +
            '<div style="font-size:0.78rem;color:#64748B;">Hỗ trợ Ảnh (JPG, PNG, WEBP, GIF, SVG an toàn ≤ 25MB), Âm thanh (MP3, WAV, M4A, AAC, OGG ≤ 50MB), Video (MP4, WEBM, MOV ≤ 150MB)</div></div>' +
            '<div style="display:flex;align-items:center;gap:8px;">' +
              '<label style="font-size:0.8rem;font-weight:600;color:#0B2A4A;">Thư mục:</label>' +
              '<select class="adm-filter-select" id="mlUploadFolderSel">' +
                folders.map(function (f) { return '<option value="' + UI.esc(f.path) + '"' + (state.uploadFolder === f.path ? ' selected' : '') + '>' + UI.esc(f.path) + ' (' + UI.esc(f.name) + ')</option>'; }).join('') +
              '</select>' +
              '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" id="mlCloseUploadPanel">Đóng</button>' +
            '</div>' +
          '</div>' +
          '<div class="ml-dropzone" id="mlDropZone">' +
            '<input type="file" id="mlFileInput" accept="' + acceptAttr + '" multiple hidden>' +
            '<div class="ml-dropzone__ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg></div>' +
            '<div style="font-weight:700;color:#0B2A4A;font-size:0.92rem;">Kéo thả nhiều tệp vào đây hoặc nhấn để chọn từ máy tính</div>' +
            '<div style="font-size:0.78rem;color:#64748B;margin-top:4px;">Xem trước tệp trước khi lưu • Không tự reload trang • Tự động kiểm tra định dạng &amp; bảo mật SVG</div>' +
          '</div>' +
          (state.uploading
            ? '<div style="margin-top:12px;padding:10px 12px;border-radius:10px;background:#EFF6FF;border:1px solid #BFDBFE;">' +
                '<div style="display:flex;justify-content:space-between;font-size:0.8rem;font-weight:600;color:#1E40AF;margin-bottom:6px;">' +
                  '<span>Đang tải ' + state.queuedFiles.length + ' tệp lên Thư viện CASIC...</span>' +
                  '<span id="mlUpPct">' + state.uploadPct + '%</span>' +
                '</div>' +
                '<div style="height:6px;background:#DBEAFE;border-radius:999px;overflow:hidden;"><div id="mlUpBar" style="height:100%;width:' + state.uploadPct + '%;background:#1565C0;transition:width 0.15s;"></div></div>' +
              '</div>'
            : '') +
          (state.queuedFiles.length
            ? '<div class="ml-upload-queue">' +
                state.queuedFiles.map(function (q, idx) {
                  var prevHtml = q.mediaType === 'image'
                    ? '<img src="' + UI.esc(q.previewUrl) + '" alt="">'
                    : (q.mediaType === 'video'
                      ? '<video src="' + UI.esc(q.previewUrl) + '" muted preload="metadata"></video>'
                      : '<div style="font-size:0.78rem;font-weight:700;">🎵 ' + UI.esc(q.format) + '</div>');
                  return '<div class="ml-queue-item">' +
                    '<div class="ml-queue-item__preview">' + prevHtml + '</div>' +
                    '<div style="font-size:0.76rem;font-weight:700;color:#0B2A4A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="' + UI.esc(q.file.name) + '">' + UI.esc(q.file.name) + '</div>' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;font-size:0.72rem;color:#64748B;">' +
                      '<span>' + UI.esc(formatBytes(q.file.size)) + '</span>' +
                      '<button type="button" class="adm-btn adm-btn--danger-outline adm-btn--xs" data-ml-qrm="' + idx + '" style="padding:1px 6px;">×</button>' +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>' +
              '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">' +
                '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" id="mlClearQueueBtn">Xóa danh sách chờ</button>' +
                '<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" id="mlCommitUploadBtn"' + (state.uploading ? ' disabled' : '') + '>Lưu &amp; Tải lên (' + state.queuedFiles.length + ' tệp)</button>' +
              '</div>'
            : '') +
        '</div>'
      : '';

    // Build Create Folder inline panel
    var folderFormHtml = state.showFolderForm
      ? '<div class="ml-upload-panel" style="padding:14px 16px;">' +
          '<div style="display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px;">' +
            '<div class="adm-field" style="flex:1;min-width:180px;"><label class="adm-label">Nhóm thư mục</label>' +
              '<select class="adm-select" id="mlNewFolderGroup"><option value="images">images/</option><option value="audio">audio/</option><option value="videos">videos/</option><option value="custom">Thư mục riêng</option></select></div>' +
            '<div class="adm-field" style="flex:1.5;min-width:200px;"><label class="adm-label">Tên thư mục mới</label>' +
              '<input class="adm-input" id="mlNewFolderName" placeholder="Ví dụ: Hội thảo CASTID 2026"></div>' +
            '<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" id="mlSaveNewFolderBtn">Tạo thư mục</button>' +
            '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" id="mlCancelNewFolderBtn">Hủy</button>' +
          '</div>' +
        '</div>'
      : '';

    // Build Content Body (Audio List, Grid View, or Table List View)
    var contentHtml = '';
    if (!pg.items.length) {
      contentHtml = '<div class="adm-empty"><div class="adm-empty__title">Chưa có tệp đa phương tiện phù hợp</div><p style="font-size:0.82rem;color:#64748B;">Nhấn <strong>+ Tải tệp lên</strong> để thêm hình ảnh, âm thanh hoặc video vào thư viện dùng chung.</p></div>';
    } else if (fixedType === 'audio') {
      contentHtml = '<div class="ml-audio-list">' + pg.items.map(function (m) {
        var isSel = state.selectedId === m.id;
        var isChk = Boolean(state.checkedIds[m.id]);
        var src = UI.imgUrl(m.url);
        var mkAttr = UI.mediaKeyAttr(m);
        return '<div class="ml-audio-row' + (isSel ? ' is-selected' : '') + '" data-ml-select="' + UI.esc(m.id) + '">' +
          '<input type="checkbox" data-ml-chk="' + UI.esc(m.id) + '"' + (isChk ? ' checked' : '') + '>' +
          '<div>' +
            '<div style="font-weight:700;color:#0B2A4A;font-size:0.88rem;">' + UI.esc(m.title) + '</div>' +
            '<div style="font-size:0.75rem;color:#64748B;margin-top:2px;">' + UI.esc(m.format) + ' • ' + UI.esc(m.duration || '—') + ' • ' + UI.esc(formatBytes(m.sizeBytes)) + ' • ' + UI.formatDateVN(m.uploadedAt || m.createdAt) + '</div>' +
          '</div>' +
          '<audio controls preload="metadata" src="' + UI.esc(src) + '"' + mkAttr + '></audio>' +
          '<div style="display:flex;gap:6px;">' +
            '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-ml-select="' + UI.esc(m.id) + '">Chi tiết</button>' +
          '</div>' +
        '</div>';
      }).join('') + '</div>';
    } else if (state.view === 'list') {
      contentHtml = '<div class="adm-table-wrap"><table class="adm-table">' +
        '<thead><tr><th style="width:36px;"></th><th>Tệp</th><th>Loại</th><th>Thư mục</th><th>Kích thước / Thời lượng</th><th>Dung lượng</th><th>Ngày tải</th><th>Thao tác</th></tr></thead>' +
        '<tbody>' + pg.items.map(function (m) {
          var isChk = Boolean(state.checkedIds[m.id]);
          var src = UI.imgUrl(m.url);
          var mkAttr = UI.mediaKeyAttr(m);
          var thumb = m.mediaType === 'image'
            ? '<img class="adm-table__thumb" src="' + UI.esc(src) + '"' + mkAttr + ' alt="">'
            : '<div class="adm-table__thumb" style="display:flex;align-items:center;justify-content:center;background:#0B2A4A;color:#fff;font-size:0.7rem;font-weight:700;">' + UI.esc(m.format) + '</div>';
          return '<tr data-ml-select="' + UI.esc(m.id) + '" style="cursor:pointer;">' +
            '<td><input type="checkbox" data-ml-chk="' + UI.esc(m.id) + '"' + (isChk ? ' checked' : '') + '></td>' +
            '<td><div style="display:flex;align-items:center;gap:10px;">' + thumb + '<div><div class="adm-table__primary">' + UI.esc(m.title) + '</div><div class="adm-table__sub">' + UI.esc(m.fileName) + '</div></div></div></td>' +
            '<td><span class="adm-badge adm-badge--info">' + UI.esc(m.format) + '</span></td>' +
            '<td><code>' + UI.esc(m.folder) + '</code></td>' +
            '<td>' + UI.esc(m.mediaType === 'audio' ? (m.duration || '—') : (m.dimensions || '—')) + '</td>' +
            '<td>' + UI.esc(formatBytes(m.sizeBytes)) + '</td>' +
            '<td style="white-space:nowrap;">' + UI.formatDateVN(m.uploadedAt || m.createdAt) + '</td>' +
            '<td><button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-ml-select="' + UI.esc(m.id) + '">Chi tiết</button></td>' +
          '</tr>';
        }).join('') + '</tbody></table></div>';
    } else {
      contentHtml = '<div class="ml-grid">' + pg.items.map(function (m) {
        var isSel = state.selectedId === m.id;
        var isChk = Boolean(state.checkedIds[m.id]);
        var src = UI.imgUrl(m.url);
        var mkAttr = UI.mediaKeyAttr(m);
        var mediaHtml = '';
        if (m.mediaType === 'image') {
          mediaHtml = '<img src="' + UI.esc(src) + '"' + mkAttr + ' alt="' + UI.esc(m.alt || m.title) + '" loading="lazy">';
        } else if (m.mediaType === 'video') {
          mediaHtml = '<video src="' + UI.esc(src) + '"' + mkAttr + ' muted preload="metadata"></video>' +
            '<span class="ml-card__play-badge" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg></span>';
        } else {
          mediaHtml = '<div class="ml-card__audio-vis"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg><span style="font-size:0.74rem;font-weight:700;">' + UI.esc(m.duration || m.format) + '</span></div>';
        }
        return '<article class="ml-card' + (isSel ? ' is-selected' : '') + (m.archived ? ' is-archived' : '') + '" data-ml-select="' + UI.esc(m.id) + '">' +
          '<label class="ml-card__check" data-ml-chk-wrap><input type="checkbox" data-ml-chk="' + UI.esc(m.id) + '"' + (isChk ? ' checked' : '') + '></label>' +
          '<span class="ml-card__badge">' + UI.esc(m.archived ? 'Đã ẩn' : m.format) + '</span>' +
          '<div class="ml-card__media">' + mediaHtml + '</div>' +
          '<div class="ml-card__body">' +
            '<div class="ml-card__title" title="' + UI.esc(m.title) + '">' + UI.esc(m.title) + '</div>' +
            '<div class="ml-card__meta">' +
              '<span>' + UI.esc(formatBytes(m.sizeBytes)) + '</span>' +
              '<span>• ' + UI.esc(m.mediaType === 'audio' ? (m.duration || 'Audio') : (m.dimensions || m.format)) + '</span>' +
            '</div>' +
            '<div class="ml-card__meta"><span>' + UI.esc(m.folder) + '</span></div>' +
          '</div>' +
        '</article>';
      }).join('') + '</div>';
    }

    // Build Right-Side Detail Inspector Panel
    var inspectorHtml = '';
    if (selectedItem) {
      var refs = findMediaReferences(db, selectedItem);
      var selSrc = UI.imgUrl(selectedItem.url);
      var selMkAttr = UI.mediaKeyAttr(selectedItem);
      var prevBlock = selectedItem.mediaType === 'image'
        ? '<img src="' + UI.esc(selSrc) + '"' + selMkAttr + ' alt="' + UI.esc(selectedItem.alt || selectedItem.title) + '">'
        : (selectedItem.mediaType === 'video'
          ? '<video controls preload="metadata" src="' + UI.esc(selSrc) + '"' + selMkAttr + '></video>'
          : '<audio controls preload="metadata" src="' + UI.esc(selSrc) + '"' + selMkAttr + '></audio>');

      inspectorHtml =
        '<aside class="ml-inspector" id="mlInspector">' +
          '<div class="ml-inspector__head">' +
            '<strong style="color:#0B2A4A;font-size:0.9rem;">Chi tiết tệp</strong>' +
            '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" id="mlCloseInspector">Đóng ×</button>' +
          '</div>' +
          '<div class="ml-inspector__body">' +
            '<div class="ml-inspector__preview">' + prevBlock + '</div>' +
            '<dl class="ml-meta-grid">' +
              '<div><dt>Định dạng</dt><dd>' + UI.esc(selectedItem.format) + '</dd></div>' +
              '<div><dt>Dung lượng</dt><dd>' + UI.esc(formatBytes(selectedItem.sizeBytes)) + '</dd></div>' +
              '<div><dt>' + (selectedItem.mediaType === 'audio' ? 'Thời lượng' : 'Kích thước') + '</dt><dd>' + UI.esc(selectedItem.mediaType === 'audio' ? (selectedItem.duration || '—') : (selectedItem.dimensions || '—')) + '</dd></div>' +
              '<div><dt>Ngày tải lên</dt><dd>' + UI.formatDateVN(selectedItem.uploadedAt || selectedItem.createdAt) + '</dd></div>' +
            '</dl>' +
            (refs.length
              ? '<div class="ml-ref-box"><strong>Đang sử dụng tại ' + refs.length + ' vị trí:</strong><ul>' +
                  refs.map(function (r) { return '<li><a href="' + UI.esc(r.href) + '" style="color:#92400E;font-weight:600;">[' + UI.esc(r.module) + '] ' + UI.esc(r.title) + '</a> — ' + UI.esc(r.role) + '</li>'; }).join('') +
                '</ul></div>'
              : '<div style="font-size:0.76rem;color:#16A34A;font-weight:600;">✓ Chưa có nội dung nào tham chiếu tệp này</div>') +
            (state.deleteWarningId === selectedItem.id && refs.length
              ? '<div class="adm-alert adm-alert--danger" style="font-size:0.78rem;"><strong>Không thể xóa trực tiếp!</strong> Tệp này hiện đang được sử dụng trong nội dung website. Vui lòng kiểm tra các vị trí đang sử dụng trước khi xóa hoặc chọn <strong>Ẩn / Ngừng sử dụng</strong>.</div>'
              : '') +
            '<div class="adm-field"><label class="adm-label">Tên tệp hiển thị</label><input class="adm-input" id="mlDetTitle" value="' + UI.esc(selectedItem.title) + '"></div>' +
            '<div class="adm-field"><label class="adm-label">Thư mục lưu trữ</label><select class="adm-select" id="mlDetFolder">' +
              folders.map(function (f) { return '<option value="' + UI.esc(f.path) + '"' + (selectedItem.folder === f.path ? ' selected' : '') + '>' + UI.esc(f.path) + '</option>'; }).join('') +
            '</select></div>' +
            (selectedItem.mediaType === 'image'
              ? '<div class="adm-field"><label class="adm-label">Văn bản thay thế (ALT)</label><input class="adm-input" id="mlDetAlt" placeholder="Mô tả ngắn hỗ trợ SEO &amp; trợ năng..." value="' + UI.esc(selectedItem.alt) + '"></div>'
              : '') +
            '<div class="adm-field"><label class="adm-label">Mô tả tệp</label><textarea class="adm-textarea" id="mlDetDesc" rows="2" placeholder="Ghi chú nội dung tệp...">' + UI.esc(selectedItem.description) + '</textarea></div>' +
            '<div class="adm-field"><label class="adm-label">Đường dẫn tệp</label><div style="display:flex;gap:6px;"><input class="adm-input" readonly value="' + UI.esc(selectedItem.url) + '" style="font-family:monospace;font-size:0.76rem;background:#F8FAFC;"><button type="button" class="adm-btn adm-btn--outline adm-btn--xs" id="mlCopyPathBtn">Chép</button></div></div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:4px;">' +
              '<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" id="mlSaveMetaBtn" style="flex:1;">Lưu thông tin</button>' +
              '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" id="mlArchiveBtn">' + (selectedItem.archived ? 'Hiện lại' : 'Ẩn tệp') + '</button>' +
              '<button type="button" class="adm-btn adm-btn--danger-outline adm-btn--sm" id="mlDeleteBtn">Xóa</button>' +
            '</div>' +
          '</div>' +
        '</aside>';
    }

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">' + pageTitle + '</h1><p class="adm-page-sub">' + pageSub + '</p></div>' +
        '<div class="adm-page-actions">' +
          '<button type="button" class="adm-btn adm-btn--outline" id="mlToggleFolderFormBtn">+ Tạo thư mục</button>' +
          '<button type="button" class="adm-btn adm-btn--primary" id="mlToggleUploadBtn">+ Tải tệp lên</button>' +
        '</div>' +
      '</div>' +
      renderTabs(activeRoute, counts) +

      // 5 KPI Summary Cards
      '<div class="ml-kpi-grid">' +
        '<div class="adm-kpi adm-kpi--blue"><div class="adm-kpi__top"><span class="adm-kpi__label">Tổng số tệp</span></div><div class="adm-kpi__val">' + counts.total + '</div><div class="adm-kpi__sub">Tài nguyên dùng chung</div></div>' +
        '<div class="adm-kpi adm-kpi--green"><div class="adm-kpi__top"><span class="adm-kpi__label">Hình ảnh</span></div><div class="adm-kpi__val">' + counts.images + '</div><div class="adm-kpi__sub">JPG, PNG, WEBP, GIF, SVG</div></div>' +
        '<div class="adm-kpi adm-kpi--gold"><div class="adm-kpi__top"><span class="adm-kpi__label">Âm thanh</span></div><div class="adm-kpi__val">' + counts.audio + '</div><div class="adm-kpi__sub">MP3, WAV, M4A, AAC, OGG</div></div>' +
        '<div class="adm-kpi adm-kpi--teal"><div class="adm-kpi__top"><span class="adm-kpi__label">Video</span></div><div class="adm-kpi__val">' + counts.videos + '</div><div class="adm-kpi__sub">MP4, WEBM, MOV</div></div>' +
        '<div class="adm-kpi adm-kpi--navy"><div class="adm-kpi__top"><span class="adm-kpi__label">Tổng dung lượng</span></div><div class="adm-kpi__val" style="font-size:1.35rem;">' + UI.esc(formatBytes(totalBytes)) + '</div><div class="adm-kpi__sub">' + counts.folders + ' thư mục lưu trữ</div></div>' +
      '</div>' +

      uploadPanelHtml +
      folderFormHtml +

      '<div class="ml-workspace' + (selectedItem ? ' has-inspector' : '') + '">' +
        '<div class="adm-card">' +
          '<div class="adm-toolbar" style="flex-wrap:wrap;">' +
            '<div class="adm-search-field" style="min-width:200px;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
              '<input type="search" id="mlSearchIn" placeholder="Tìm tên tệp, mô tả, ALT..." value="' + UI.esc(state.q) + '">' +
            '</div>' +
            (!fixedType
              ? '<select class="adm-filter-select" id="mlTypeFilter">' +
                  '<option value="all">Tất cả loại tệp</option>' +
                  '<option value="image"' + (state.type === 'image' ? ' selected' : '') + '>Hình ảnh</option>' +
                  '<option value="audio"' + (state.type === 'audio' ? ' selected' : '') + '>Âm thanh</option>' +
                  '<option value="video"' + (state.type === 'video' ? ' selected' : '') + '>Video</option>' +
                '</select>'
              : '') +
            '<select class="adm-filter-select" id="mlFolderFilter"><option value="all">Tất cả thư mục</option>' +
              folders.map(function (f) { return '<option value="' + UI.esc(f.path) + '"' + (state.folder === f.path ? ' selected' : '') + '>' + UI.esc(f.path) + '</option>'; }).join('') +
            '</select>' +
            '<input type="date" class="adm-filter-input" id="mlDateFilter" title="Lọc theo ngày tải lên" value="' + UI.esc(state.date) + '">' +
            '<select class="adm-filter-select" id="mlSortSel">' +
              '<option value="newest"' + (state.sort === 'newest' ? ' selected' : '') + '>Mới nhất</option>' +
              '<option value="oldest"' + (state.sort === 'oldest' ? ' selected' : '') + '>Cũ nhất</option>' +
              '<option value="name"' + (state.sort === 'name' ? ' selected' : '') + '>Tên A → Z</option>' +
              '<option value="size"' + (state.sort === 'size' ? ' selected' : '') + '>Dung lượng lớn nhất</option>' +
            '</select>' +
            (fixedType !== 'audio'
              ? '<div style="display:inline-flex;border:1px solid var(--adm-border);border-radius:8px;overflow:hidden;">' +
                  '<button type="button" class="adm-btn adm-btn--xs ' + (state.view === 'grid' ? 'adm-btn--primary' : 'adm-btn--outline') + '" style="border:0;border-radius:0;" data-ml-view="grid">Lưới</button>' +
                  '<button type="button" class="adm-btn adm-btn--xs ' + (state.view === 'list' ? 'adm-btn--primary' : 'adm-btn--outline') + '" style="border:0;border-radius:0;" data-ml-view="list">Danh sách</button>' +
                '</div>'
              : '') +
          '</div>' +

          (checkedList.length
            ? '<div class="ml-bulk-bar">' +
                '<span>Đã chọn <strong>' + checkedList.length + '</strong> tệp</span>' +
                '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
                  '<select class="adm-filter-select" id="mlBulkFolderSel" style="height:30px;font-size:0.78rem;">' +
                    folders.map(function (f) { return '<option value="' + UI.esc(f.path) + '">' + UI.esc(f.path) + '</option>'; }).join('') +
                  '</select>' +
                  '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" id="mlBulkMoveBtn">Chuyển thư mục</button>' +
                  '<button type="button" class="adm-btn adm-btn--danger-outline adm-btn--xs" id="mlBulkDelBtn">Xóa tệp chưa dùng</button>' +
                  '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" id="mlBulkClearBtn">Bỏ chọn</button>' +
                '</div>' +
              '</div>'
            : '') +

          '<div class="adm-card__body">' + contentHtml + '</div>' +
          UI.renderPaginationHtml(pg) +
        '</div>' +
        inspectorHtml +
      '</div>';

    if (MS && typeof MS.hydrateImages === 'function') MS.hydrateImages(container);
    UI.bindPagination(container, function (p) { state.page = p; renderMediaPage(container, ctx, fixedType); });

    // Top action buttons
    document.getElementById('mlToggleUploadBtn').addEventListener('click', function () {
      state.showUploadPanel = !state.showUploadPanel;
      state.showFolderForm = false;
      if (fixedType === 'audio') state.uploadFolder = 'audio/introductions';
      else if (fixedType === 'video') state.uploadFolder = 'videos/introductions';
      renderMediaPage(container, ctx, fixedType);
    });
    document.getElementById('mlToggleFolderFormBtn').addEventListener('click', function () {
      state.showFolderForm = !state.showFolderForm;
      state.showUploadPanel = false;
      renderMediaPage(container, ctx, fixedType);
    });

    // Folder creation handlers
    if (state.showFolderForm) {
      document.getElementById('mlCancelNewFolderBtn').addEventListener('click', function () { state.showFolderForm = false; renderMediaPage(container, ctx, fixedType); });
      document.getElementById('mlSaveNewFolderBtn').addEventListener('click', function () {
        var grp = document.getElementById('mlNewFolderGroup').value;
        var rawName = document.getElementById('mlNewFolderName').value.trim();
        var slug = slugify(rawName);
        if (!rawName || !slug) { UI.toast('Vui lòng nhập tên thư mục hợp lệ.', 'danger'); return; }
        var fullPath = grp === 'custom' ? slug : (grp + '/' + slug);
        var list = getFolders();
        if (list.some(function (f) { return f.path === fullPath; })) { UI.toast('Thư mục "' + fullPath + '" đã tồn tại.', 'info'); return; }
        list.push({ path: fullPath, name: rawName, group: grp, isDefault: false });
        saveFolders(list);
        state.showFolderForm = false;
        UI.toast('Đã tạo thư mục "' + fullPath + '".', 'success');
        renderMediaPage(container, ctx, fixedType);
      });
    }

    // Upload Panel handlers
    if (state.showUploadPanel) {
      document.getElementById('mlCloseUploadPanel').addEventListener('click', function () { state.showUploadPanel = false; renderMediaPage(container, ctx, fixedType); });
      var folderSel = document.getElementById('mlUploadFolderSel');
      if (folderSel) folderSel.addEventListener('change', function () { state.uploadFolder = folderSel.value; });
      var dropZone = document.getElementById('mlDropZone');
      var fileInput = document.getElementById('mlFileInput');

      function queueIncomingFiles(fileList) {
        var arr = Array.from(fileList || []);
        if (!arr.length) return;
        arr.forEach(function (f) {
          var v = MS.validateMediaFile(f);
          if (!v.ok) { UI.toast(v.message, 'danger'); return; }
          var dup = state.queuedFiles.some(function (q) { return q.file.name === f.name && q.file.size === f.size; });
          if (dup) return;
          state.queuedFiles.push({
            file: f,
            mediaType: v.mediaType,
            format: v.format,
            previewUrl: URL.createObjectURL(f)
          });
        });
        renderMediaPage(container, ctx, fixedType);
      }

      dropZone.addEventListener('click', function () { fileInput.click(); });
      fileInput.addEventListener('change', function (e) { queueIncomingFiles(e.target.files); e.target.value = ''; });
      dropZone.addEventListener('dragover', function (e) { e.preventDefault(); dropZone.classList.add('is-dragover'); });
      dropZone.addEventListener('dragleave', function () { dropZone.classList.remove('is-dragover'); });
      dropZone.addEventListener('drop', function (e) { e.preventDefault(); dropZone.classList.remove('is-dragover'); queueIncomingFiles(e.dataTransfer && e.dataTransfer.files); });

      container.querySelectorAll('[data-ml-qrm]').forEach(function (b) {
        b.addEventListener('click', function () {
          var idx = parseInt(b.getAttribute('data-ml-qrm'), 10);
          var removed = state.queuedFiles.splice(idx, 1)[0];
          if (removed && removed.previewUrl) try { URL.revokeObjectURL(removed.previewUrl); } catch (_) {}
          renderMediaPage(container, ctx, fixedType);
        });
      });

      var clearBtn = document.getElementById('mlClearQueueBtn');
      if (clearBtn) clearBtn.addEventListener('click', function () {
        state.queuedFiles.forEach(function (q) { if (q.previewUrl) try { URL.revokeObjectURL(q.previewUrl); } catch (_) {} });
        state.queuedFiles = [];
        renderMediaPage(container, ctx, fixedType);
      });

      var commitBtn = document.getElementById('mlCommitUploadBtn');
      if (commitBtn) commitBtn.addEventListener('click', function () {
        if (!state.queuedFiles.length || state.uploading) return;
        state.uploading = true;
        state.uploadPct = 5;
        renderMediaPage(container, ctx, fixedType);

        var rawFiles = state.queuedFiles.map(function (q) { return q.file; });
        Promise.all(rawFiles.map(extractClientMediaMeta)).then(function (metaArr) {
          return MS.uploadMediaToServer(rawFiles, {
            folder: state.uploadFolder,
            onProgress: function (pct) {
              state.uploadPct = pct;
              var pEl = document.getElementById('mlUpPct');
              var bEl = document.getElementById('mlUpBar');
              if (pEl) pEl.textContent = pct + '%';
              if (bEl) bEl.style.width = pct + '%';
            }
          }).then(function (savedList) {
            savedList.forEach(function (saved, idx) {
              var extra = metaArr[idx] || {};
              var item = Object.assign({}, saved, {
                folder: saved.folder || state.uploadFolder,
                dimensions: (saved.dimensions && saved.dimensions !== '—') ? saved.dimensions : (extra.dimensions || '—'),
                duration: saved.duration || extra.duration || ''
              });
              DS.registerMediaAsset(item);
              if (item.serverStored && (extra.duration || (extra.dimensions && extra.dimensions !== '—')) && typeof MS.updateServerMedia === 'function') {
                MS.updateServerMedia(item.id, { dimensions: item.dimensions, duration: item.duration }).catch(function () {});
              }
            });
            state.queuedFiles.forEach(function (q) { if (q.previewUrl) try { URL.revokeObjectURL(q.previewUrl); } catch (_) {} });
            state.queuedFiles = [];
            state.uploading = false;
            state.uploadPct = 0;
            state.showUploadPanel = false;
            UI.toast('Đã tải lên thành công ' + savedList.length + ' tệp vào thư mục "' + state.uploadFolder + '".', 'success');
            renderMediaPage(container, ctx, fixedType);
          });
        }).catch(function (err) {
          state.uploading = false;
          state.uploadPct = 0;
          UI.toast((err && err.message) || 'Tải tệp lên thất bại.', 'danger');
          renderMediaPage(container, ctx, fixedType);
        });
      });
    }

    // Filter & Sort handlers
    document.getElementById('mlSearchIn').addEventListener('input', function (e) { state.q = e.target.value; state.page = 1; renderMediaPage(container, ctx, fixedType); });
    var typeSel = document.getElementById('mlTypeFilter');
    if (typeSel) typeSel.addEventListener('change', function (e) { state.type = e.target.value; state.page = 1; renderMediaPage(container, ctx, fixedType); });
    document.getElementById('mlFolderFilter').addEventListener('change', function (e) { state.folder = e.target.value; state.page = 1; renderMediaPage(container, ctx, fixedType); });
    document.getElementById('mlDateFilter').addEventListener('change', function (e) { state.date = e.target.value; state.page = 1; renderMediaPage(container, ctx, fixedType); });
    document.getElementById('mlSortSel').addEventListener('change', function (e) { state.sort = e.target.value; renderMediaPage(container, ctx, fixedType); });
    container.querySelectorAll('[data-ml-view]').forEach(function (b) {
      b.addEventListener('click', function () { state.view = b.getAttribute('data-ml-view'); renderMediaPage(container, ctx, fixedType); });
    });

    // Selection & Multi-check handlers
    container.querySelectorAll('[data-ml-chk]').forEach(function (cb) {
      cb.addEventListener('click', function (e) { e.stopPropagation(); });
      cb.addEventListener('change', function () {
        var id = cb.getAttribute('data-ml-chk');
        if (cb.checked) state.checkedIds[id] = true;
        else delete state.checkedIds[id];
        renderMediaPage(container, ctx, fixedType);
      });
    });
    container.querySelectorAll('[data-ml-select]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        if (e.target.closest('input, audio, video, [data-ml-chk-wrap]')) return;
        state.selectedId = el.getAttribute('data-ml-select');
        state.deleteWarningId = null;
        renderMediaPage(container, ctx, fixedType);
      });
    });

    // Bulk action handlers
    var bulkClear = document.getElementById('mlBulkClearBtn');
    if (bulkClear) bulkClear.addEventListener('click', function () { state.checkedIds = {}; renderMediaPage(container, ctx, fixedType); });
    var bulkMove = document.getElementById('mlBulkMoveBtn');
    if (bulkMove) bulkMove.addEventListener('click', function () {
      var targetFolder = document.getElementById('mlBulkFolderSel').value;
      var latestDb = DS.getDb();
      var list = (latestDb.cms && latestDb.cms.media) || [];
      var moved = 0;
      checkedList.forEach(function (id) {
        var it = list.find(function (x) { return x && x.id === id; });
        if (it) {
          it.folder = targetFolder;
          moved++;
          if (it.serverStored && typeof MS.updateServerMedia === 'function') MS.updateServerMedia(id, { folder: targetFolder }).catch(function () {});
        }
      });
      DS.saveDb(latestDb, 'Thư viện đa phương tiện', 'Di chuyển ' + moved + ' tệp vào thư mục ' + targetFolder);
      state.checkedIds = {};
      UI.toast('Đã di chuyển ' + moved + ' tệp vào "' + targetFolder + '".', 'success');
      renderMediaPage(container, ctx, fixedType);
    });
    var bulkDel = document.getElementById('mlBulkDelBtn');
    if (bulkDel) bulkDel.addEventListener('click', function () {
      var deleted = 0;
      var blocked = 0;
      checkedList.forEach(function (id) {
        var it = allItems.find(function (x) { return x.id === id; });
        if (!it) return;
        if (findMediaReferences(db, it).length > 0) { blocked++; return; }
        DS.deleteMediaItem(id);
        if (it.serverStored && typeof MS.deleteServerMedia === 'function') MS.deleteServerMedia(id).catch(function () {});
        deleted++;
      });
      state.checkedIds = {};
      if (blocked > 0) UI.toast('Đã xóa ' + deleted + ' tệp; giữ lại ' + blocked + ' tệp đang được sử dụng trên website.', 'info');
      else UI.toast('Đã xóa ' + deleted + ' tệp khỏi thư viện.', 'success');
      renderMediaPage(container, ctx, fixedType);
    });

    // Detail Inspector handlers
    if (selectedItem) {
      document.getElementById('mlCloseInspector').addEventListener('click', function () { state.selectedId = null; renderMediaPage(container, ctx, fixedType); });
      document.getElementById('mlCopyPathBtn').addEventListener('click', function () {
        if (navigator.clipboard) navigator.clipboard.writeText(selectedItem.url).catch(function () {});
        UI.toast('Đã sao chép đường dẫn: ' + selectedItem.url, 'success');
      });
      document.getElementById('mlSaveMetaBtn').addEventListener('click', function () {
        var nextTitle = document.getElementById('mlDetTitle').value.trim();
        var nextFolder = document.getElementById('mlDetFolder').value;
        var nextAlt = document.getElementById('mlDetAlt') ? document.getElementById('mlDetAlt').value.trim() : selectedItem.alt;
        var nextDesc = document.getElementById('mlDetDesc').value.trim();
        if (!nextTitle) { UI.toast('Tên tệp không được để trống.', 'danger'); return; }
        var latestDb = DS.getDb();
        var rec = (latestDb.cms && latestDb.cms.media || []).find(function (x) { return x && x.id === selectedItem.id; });
        if (rec) {
          rec.title = nextTitle;
          rec.folder = nextFolder;
          rec.alt = nextAlt;
          rec.description = nextDesc;
          DS.saveDb(latestDb, 'Thư viện đa phương tiện', 'Cập nhật thông tin tệp ' + nextTitle);
        }
        if (selectedItem.serverStored && typeof MS.updateServerMedia === 'function') {
          MS.updateServerMedia(selectedItem.id, { title: nextTitle, folder: nextFolder, alt: nextAlt, description: nextDesc }).catch(function () {});
        }
        UI.toast('Đã lưu thông tin tệp.', 'success');
        renderMediaPage(container, ctx, fixedType);
      });
      document.getElementById('mlArchiveBtn').addEventListener('click', function () {
        var nextArch = !selectedItem.archived;
        var latestDb = DS.getDb();
        var rec = (latestDb.cms && latestDb.cms.media || []).find(function (x) { return x && x.id === selectedItem.id; });
        if (rec) {
          rec.archived = nextArch;
          DS.saveDb(latestDb, 'Thư viện đa phương tiện', (nextArch ? 'Ẩn tệp ' : 'Hiện lại tệp ') + selectedItem.title);
        }
        if (selectedItem.serverStored && typeof MS.updateServerMedia === 'function') {
          MS.updateServerMedia(selectedItem.id, { archived: nextArch }).catch(function () {});
        }
        UI.toast(nextArch ? 'Đã ẩn tệp khỏi danh sách chọn mới (vẫn bảo toàn nội dung đang dùng).' : 'Đã mở hiển thị lại tệp.', 'info');
        renderMediaPage(container, ctx, fixedType);
      });
      document.getElementById('mlDeleteBtn').addEventListener('click', function () {
        var refs = findMediaReferences(db, selectedItem);
        if (refs.length > 0) {
          state.deleteWarningId = selectedItem.id;
          UI.toast('Tệp này hiện đang được sử dụng trong nội dung website. Vui lòng kiểm tra các vị trí đang sử dụng trước khi xóa.', 'danger');
          renderMediaPage(container, ctx, fixedType);
          return;
        }
        DS.deleteMediaItem(selectedItem.id);
        if (selectedItem.serverStored && typeof MS.deleteServerMedia === 'function') {
          MS.deleteServerMedia(selectedItem.id).catch(function () {});
        }
        state.selectedId = null;
        UI.toast('Đã xóa tệp khỏi Thư viện đa phương tiện.', 'success');
        renderMediaPage(container, ctx, fixedType);
      });
    }
  }

  /* ==========================================================================
     QUẢN LÝ THƯ MỤC (admin/media-folders.html)
     ========================================================================== */
  function renderFoldersPage(container, ctx) {
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var db = DS.getDb();
    var allItems = getAllMedia(db);
    var folders = getFolders();
    var counts = {
      total: allItems.length,
      images: allItems.filter(function (x) { return x.mediaType === 'image'; }).length,
      audio: allItems.filter(function (x) { return x.mediaType === 'audio'; }).length,
      videos: allItems.filter(function (x) { return x.mediaType === 'video'; }).length,
      folders: folders.length
    };

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div><h1 class="adm-page-title">Quản lý Thư mục Media</h1><p class="adm-page-sub">Tổ chức cây thư mục Hình ảnh, Âm thanh, Video và thư mục tùy chỉnh. Chỉ cho phép xóa thư mục rỗng.</p></div>' +
        '<div class="adm-page-actions"><a class="adm-btn adm-btn--outline" href="media.html">← Tất cả tệp</a></div>' +
      '</div>' +
      renderTabs('media-folders', counts) +

      '<div class="ml-upload-panel" style="padding:14px 16px;">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px;">' +
          '<div class="adm-field" style="flex:1;min-width:180px;"><label class="adm-label">Nhóm gốc</label>' +
            '<select class="adm-select" id="mlfGroup"><option value="images">images/ (Hình ảnh)</option><option value="audio">audio/ (Âm thanh)</option><option value="videos">videos/ (Video)</option><option value="custom">Thư mục tùy chỉnh</option></select></div>' +
          '<div class="adm-field" style="flex:1.6;min-width:220px;"><label class="adm-label">Tên thư mục mới</label><input class="adm-input" id="mlfName" placeholder="Ví dụ: Sự kiện Techfest 2026"></div>' +
          '<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" id="mlfAddBtn">+ Tạo thư mục</button>' +
        '</div>' +
      '</div>' +

      '<div class="ml-folder-grid">' +
        folders.map(function (f) {
          var cnt = allItems.filter(function (m) { return m.folder === f.path; }).length;
          var icoCls = f.group === 'audio' ? 'ml-folder-ico--audio' : (f.group === 'videos' ? 'ml-folder-ico--video' : '');
          return '<div class="ml-folder-card">' +
            '<div class="ml-folder-card__top">' +
              '<div class="ml-folder-ico ' + icoCls + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg></div>' +
              '<div style="min-width:0;flex:1;">' +
                '<div style="font-weight:700;color:#0B2A4A;font-size:0.9rem;">' + UI.esc(f.name) + '</div>' +
                '<div style="font-size:0.74rem;color:#64748B;font-family:monospace;">' + UI.esc(f.path) + '</div>' +
              '</div>' +
              '<span class="adm-badge adm-badge--neutral">' + cnt + ' tệp</span>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">' +
              '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-mlf-open="' + UI.esc(f.path) + '">Xem tệp</button>' +
              '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-mlf-rename="' + UI.esc(f.path) + '">Đổi tên</button>' +
              (!f.isDefault ? '<button type="button" class="adm-btn adm-btn--danger-outline adm-btn--xs" data-mlf-del="' + UI.esc(f.path) + '">Xóa</button>' : '') +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';

    document.getElementById('mlfAddBtn').addEventListener('click', function () {
      var grp = document.getElementById('mlfGroup').value;
      var name = document.getElementById('mlfName').value.trim();
      var sl = slugify(name);
      if (!name || !sl) { UI.toast('Vui lòng nhập tên thư mục.', 'danger'); return; }
      var fullPath = grp === 'custom' ? sl : (grp + '/' + sl);
      var list = getFolders();
      if (list.some(function (x) { return x.path === fullPath; })) { UI.toast('Thư mục đã tồn tại.', 'info'); return; }
      list.push({ path: fullPath, name: name, group: grp, isDefault: false });
      saveFolders(list);
      UI.toast('Đã tạo thư mục "' + fullPath + '".', 'success');
      renderFoldersPage(container, ctx);
    });

    container.querySelectorAll('[data-mlf-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.folder = b.getAttribute('data-mlf-open');
        state.type = 'all';
        state.page = 1;
        UI.go('media.html');
      });
    });

    container.querySelectorAll('[data-mlf-rename]').forEach(function (b) {
      b.addEventListener('click', function () {
        var fp = b.getAttribute('data-mlf-rename');
        var list = getFolders();
        var target = list.find(function (x) { return x.path === fp; });
        if (!target) return;
        var nextName = global.prompt('Nhập tên hiển thị mới cho thư mục "' + fp + '":', target.name);
        if (!nextName || !nextName.trim()) return;
        target.name = nextName.trim();
        saveFolders(list);
        UI.toast('Đã đổi tên thư mục thành "' + target.name + '".', 'success');
        renderFoldersPage(container, ctx);
      });
    });

    container.querySelectorAll('[data-mlf-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var fp = b.getAttribute('data-mlf-del');
        var cnt = allItems.filter(function (m) { return m.folder === fp; }).length;
        if (cnt > 0) {
          UI.toast('Không thể xóa thư mục "' + fp + '" vì vẫn còn ' + cnt + ' tệp bên trong. Hãy di chuyển tệp sang thư mục khác trước.', 'danger');
          return;
        }
        var list = getFolders().filter(function (x) { return x.path !== fp; });
        saveFolders(list);
        UI.toast('Đã xóa thư mục rỗng "' + fp + '".', 'success');
        renderFoldersPage(container, ctx);
      });
    });
  }

  /* ==========================================================================
     SHARED REUSABLE MEDIA PICKER (Section 8 — Connected to ALL Admin Modules)
     ========================================================================== */
  function openMediaPicker(opts) {
    var o = opts || {};
    var DS = global.CASIC_ADMIN_DATA;
    var UI = global.CASIC_ADMIN_UI;
    var MS = global.CASIC_MEDIA_STORE;
    var allowMultiple = Boolean(o.multiple);
    var pState = {
      q: '',
      type: o.type || 'image', // 'image' | 'audio' | 'video' | 'all'
      folder: 'all',
      picked: {}
    };

    var overlay = document.createElement('div');
    overlay.className = 'ml-picker-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', o.title || 'Chọn tệp từ Thư viện Đa phương tiện CASIC');
    document.body.appendChild(overlay);

    function close() { overlay.remove(); }

    function renderPicker() {
      var db = DS.getDb();
      var folders = getFolders();
      var all = getAllMedia(db).filter(function (m) { return !m.archived; });
      var list = all.filter(function (m) {
        if (pState.type !== 'all' && m.mediaType !== pState.type) return false;
        if (pState.folder !== 'all' && m.folder !== pState.folder) return false;
        if (pState.q) {
          var hay = [m.title, m.fileName, m.folder, m.alt].join(' ').toLowerCase();
          if (hay.indexOf(pState.q.toLowerCase()) === -1) return false;
        }
        return true;
      });
      var pickedIds = Object.keys(pState.picked).filter(function (id) { return pState.picked[id]; });

      overlay.innerHTML =
        '<div class="ml-picker-drawer">' +
          '<div class="ml-picker-drawer__head">' +
            '<div><strong style="font-size:1rem;">' + UI.esc(o.title || 'Chọn tài nguyên từ Thư viện Đa phương tiện') + '</strong>' +
            '<div style="font-size:0.78rem;opacity:0.82;">' + (allowMultiple ? 'Chọn một hoặc nhiều tệp để tái sử dụng' : 'Chọn 1 tệp để gán vào nội dung') + '</div></div>' +
            '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" id="mlpClose" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.28);">Đóng ×</button>' +
          '</div>' +
          '<div class="ml-picker-drawer__body">' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;align-items:center;">' +
              '<input type="search" class="adm-input" id="mlpSearch" placeholder="Tìm tên tệp..." value="' + UI.esc(pState.q) + '" style="flex:1;min-width:180px;">' +
              (!o.lockType
                ? '<select class="adm-filter-select" id="mlpType">' +
                    '<option value="all"' + (pState.type === 'all' ? ' selected' : '') + '>Tất cả</option>' +
                    '<option value="image"' + (pState.type === 'image' ? ' selected' : '') + '>Hình ảnh</option>' +
                    '<option value="audio"' + (pState.type === 'audio' ? ' selected' : '') + '>Âm thanh</option>' +
                    '<option value="video"' + (pState.type === 'video' ? ' selected' : '') + '>Video</option>' +
                  '</select>'
                : '') +
              '<select class="adm-filter-select" id="mlpFolder"><option value="all">Tất cả thư mục</option>' +
                folders.map(function (f) { return '<option value="' + UI.esc(f.path) + '"' + (pState.folder === f.path ? ' selected' : '') + '>' + UI.esc(f.path) + '</option>'; }).join('') +
              '</select>' +
              '<label class="adm-btn adm-btn--primary adm-btn--sm" style="cursor:pointer;">+ Tải lên mới<input type="file" id="mlpQuickUp" accept=".jpg,.jpeg,.png,.webp,.gif,.svg,.mp3,.wav,.m4a,.aac,.ogg,.mp4,.webm,.mov" multiple hidden></label>' +
            '</div>' +
            (list.length
              ? '<div class="ml-grid">' + list.slice(0, 60).map(function (m) {
                  var isPicked = Boolean(pState.picked[m.id]);
                  var src = UI.imgUrl(m.url);
                  var mkAttr = UI.mediaKeyAttr(m);
                  var mediaEl = m.mediaType === 'image'
                    ? '<img src="' + UI.esc(src) + '"' + mkAttr + ' alt="">'
                    : (m.mediaType === 'video'
                      ? '<video src="' + UI.esc(src) + '"' + mkAttr + ' muted preload="metadata"></video><span class="ml-card__play-badge"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg></span>'
                      : '<div class="ml-card__audio-vis"><span>🎵 ' + UI.esc(m.format) + '</span></div>');
                  return '<article class="ml-card' + (isPicked ? ' is-selected' : '') + '" data-mlp-id="' + UI.esc(m.id) + '">' +
                    '<span class="ml-card__badge">' + (isPicked ? '✓ Đã chọn' : UI.esc(m.format)) + '</span>' +
                    '<div class="ml-card__media">' + mediaEl + '</div>' +
                    '<div class="ml-card__body"><div class="ml-card__title">' + UI.esc(m.title) + '</div><div class="ml-card__meta"><span>' + UI.esc(formatBytes(m.sizeBytes)) + '</span><span>• ' + UI.esc(m.folder) + '</span></div></div>' +
                  '</article>';
                }).join('') + '</div>'
              : '<div class="adm-empty"><div class="adm-empty__title">Chưa có tệp phù hợp trong thư viện</div></div>') +
          '</div>' +
          '<div class="ml-picker-drawer__foot">' +
            '<span style="font-size:0.84rem;color:#475569;">Đã chọn: <strong>' + pickedIds.length + '</strong> tệp</span>' +
            '<div style="display:flex;gap:8px;">' +
              '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" id="mlpCancel">Hủy</button>' +
              '<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" id="mlpConfirm"' + (pickedIds.length ? '' : ' disabled') + '>Xác nhận lựa chọn</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      if (MS && typeof MS.hydrateImages === 'function') MS.hydrateImages(overlay);
      overlay.querySelector('#mlpClose').addEventListener('click', close);
      overlay.querySelector('#mlpCancel').addEventListener('click', close);
      overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });

      overlay.querySelector('#mlpSearch').addEventListener('input', function (e) { pState.q = e.target.value; renderPicker(); });
      var tSel = overlay.querySelector('#mlpType');
      if (tSel) tSel.addEventListener('change', function (e) { pState.type = e.target.value; renderPicker(); });
      overlay.querySelector('#mlpFolder').addEventListener('change', function (e) { pState.folder = e.target.value; renderPicker(); });

      overlay.querySelector('#mlpQuickUp').addEventListener('change', function (e) {
        var files = Array.from(e.target.files || []);
        if (!files.length) return;
        MS.uploadMediaToServer(files, { folder: pState.folder !== 'all' ? pState.folder : 'images/news' }).then(function (saved) {
          saved.forEach(function (it) {
            DS.registerMediaAsset(it);
            if (!allowMultiple) pState.picked = {};
            pState.picked[it.id] = true;
          });
          UI.toast('Đã tải lên ' + saved.length + ' tệp vào thư viện.', 'success');
          renderPicker();
        }).catch(function (err) { UI.toast((err && err.message) || 'Tải tệp thất bại.', 'danger'); });
      });

      overlay.querySelectorAll('[data-mlp-id]').forEach(function (card) {
        card.addEventListener('click', function () {
          var id = card.getAttribute('data-mlp-id');
          if (allowMultiple) {
            if (pState.picked[id]) delete pState.picked[id];
            else pState.picked[id] = true;
          } else {
            pState.picked = {};
            pState.picked[id] = true;
          }
          renderPicker();
        });
      });

      overlay.querySelector('#mlpConfirm').addEventListener('click', function () {
        var chosen = pickedIds.map(function (id) { return all.find(function (x) { return x.id === id; }); }).filter(Boolean);
        close();
        if (typeof o.onSelect === 'function') {
          o.onSelect(allowMultiple ? chosen : chosen[0]);
        }
      });
    }

    syncServerMedia(DS).then(renderPicker);
  }

  // Register routes & global Picker API
  global.CASIC_ADMIN_MODULES = global.CASIC_ADMIN_MODULES || {};
  global.CASIC_ADMIN_MODULES.media = { render: function (c, ctx) { renderMediaPage(c, ctx, null); } };
  global.CASIC_ADMIN_MODULES['media-images'] = { render: function (c, ctx) { renderMediaPage(c, ctx, 'image'); } };
  global.CASIC_ADMIN_MODULES['media-audio'] = { render: function (c, ctx) { renderMediaPage(c, ctx, 'audio'); } };
  global.CASIC_ADMIN_MODULES['media-videos'] = { render: function (c, ctx) { renderMediaPage(c, ctx, 'video'); } };
  global.CASIC_ADMIN_MODULES['media-folders'] = { render: renderFoldersPage };

  global.CASIC_MEDIA_PICKER = {
    open: openMediaPicker,
    findReferences: findMediaReferences,
    getFolders: getFolders
  };
  global.__CASIC_MEDIA_LIBRARY_LOADED__ = true;
})(window);
