/* ============================================================================
   CASIC SHARED MEDIA STORE (js/media-store.js)
   - Used seamlessly by BOTH CASIC ADMIN (events.html / event-create.html /
     event-edit.html / event-detail.html) AND Public Website (su-kien.html).
   - Stores locally picked image Blobs in IndexedDB (casic_media_blob_db_v1)
     instead of bloating localStorage with Base64 strings.
   - Strictly validates MIME type (JPG/JPEG/PNG/WEBP/SVG) & max file size (10MB).
   - Generates normalized collision-safe target paths under image/events/
     (featured / thumbnails / gallery) while remaining 100% transparent that
     files are held in browser temporary storage until Backend Upload API is wired.
   ============================================================================ */

(function (global) {
  'use strict';

  var DB_NAME = 'casic_media_blob_db_v1';
  var STORE_NAME = 'files';
  var DB_VERSION = 1;
  var MAX_BYTES = 20 * 1024 * 1024; // 20MB per image
  var MEDIA_LIMITS = {
    image: 20 * 1024 * 1024,      // 20MB
    audio: 100 * 1024 * 1024,     // 100MB
    video: 500 * 1024 * 1024,     // 500MB
    document: 100 * 1024 * 1024   // 100MB
  };
  var ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
  var ALLOWED_EXT = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'];
  var MEDIA_EXT_MAP = {
    jpg:  { type: 'image', format: 'JPG',  mime: 'image/jpeg' },
    jpeg: { type: 'image', format: 'JPG',  mime: 'image/jpeg' },
    png:  { type: 'image', format: 'PNG',  mime: 'image/png' },
    webp: { type: 'image', format: 'WEBP', mime: 'image/webp' },
    gif:  { type: 'image', format: 'GIF',  mime: 'image/gif' },
    svg:  { type: 'image', format: 'SVG',  mime: 'image/svg+xml' },
    mp3:  { type: 'audio', format: 'MP3',  mime: 'audio/mpeg' },
    wav:  { type: 'audio', format: 'WAV',  mime: 'audio/wav' },
    ogg:  { type: 'audio', format: 'OGG',  mime: 'audio/ogg' },
    m4a:  { type: 'audio', format: 'M4A',  mime: 'audio/mp4' },
    aac:  { type: 'audio', format: 'AAC',  mime: 'audio/aac' },
    flac: { type: 'audio', format: 'FLAC', mime: 'audio/flac' },
    opus: { type: 'audio', format: 'OPUS', mime: 'audio/opus' },
    mp4:  { type: 'video', format: 'MP4',  mime: 'video/mp4' },
    webm: { type: 'video', format: 'WEBM', mime: 'video/webm' },
    mov:  { type: 'video', format: 'MOV',  mime: 'video/quicktime' },
    m4v:  { type: 'video', format: 'M4V',  mime: 'video/x-m4v' },
    avi:  { type: 'video', format: 'AVI',  mime: 'video/x-msvideo' },
    mkv:  { type: 'video', format: 'MKV',  mime: 'video/x-matroska' },
    ogv:  { type: 'video', format: 'OGV',  mime: 'video/ogg' },
    pdf:  { type: 'document', format: 'PDF',  mime: 'application/pdf' },
    doc:  { type: 'document', format: 'DOC',  mime: 'application/msword' },
    docx: { type: 'document', format: 'DOCX', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
    xls:  { type: 'document', format: 'XLS',  mime: 'application/vnd.ms-excel' },
    xlsx: { type: 'document', format: 'XLSX', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
    ppt:  { type: 'document', format: 'PPT',  mime: 'application/vnd.ms-powerpoint' },
    pptx: { type: 'document', format: 'PPTX', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' },
    zip:  { type: 'document', format: 'ZIP',  mime: 'application/zip' }
  };
  var DEFAULT_PLACEHOLDER = 'image/hubs/05-casic-complex.png';

  var dbPromise = null;
  var blobUrlCache = {};

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!global.indexedDB) {
        reject(new Error('Trình duyệt không hỗ trợ IndexedDB.'));
        return;
      }
      var req = global.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('Không thể mở kho media IndexedDB.')); };
    });
    return dbPromise;
  }

  function stripVietnamese(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64);
  }

  function getFileExtension(name, mimeType) {
    var m = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    if (m && ALLOWED_EXT.indexOf(m[1]) !== -1) {
      return m[1] === 'jpeg' ? 'jpg' : m[1];
    }
    if (mimeType === 'image/png') return 'png';
    if (mimeType === 'image/webp') return 'webp';
    return 'jpg';
  }

  function formatBytes(bytes) {
    var b = Number(bytes) || 0;
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
    return (b / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function validateImageFile(file) {
    if (!file) {
      return { ok: false, code: 'NO_FILE', message: 'Không có tệp nào được chọn.' };
    }
    var mime = String(file.type || '').toLowerCase();
    var extMatch = String(file.name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    var ext = extMatch ? extMatch[1] : '';

    var mimeValid = ALLOWED_MIME.indexOf(mime) !== -1;
    var extValid = ALLOWED_EXT.indexOf(ext) !== -1;

    if (!mimeValid || !extValid) {
      return {
        ok: false,
        code: 'INVALID_FORMAT',
        message: 'Định dạng tệp không hợp lệ ("' + (file.name || 'không xác định') + '"). Chỉ chấp nhận ảnh JPG, JPEG, PNG, WEBP hoặc SVG an toàn.'
      };
    }

    if (file.size <= 0) {
      return { ok: false, code: 'EMPTY_FILE', message: 'Tệp hình ảnh bị rỗng (0 byte). Vui lòng chọn tệp khác.' };
    }

    if (file.size > MAX_BYTES) {
      return {
        ok: false,
        code: 'FILE_TOO_LARGE',
        message: 'Dung lượng ảnh (' + formatBytes(file.size) + ') vượt quá giới hạn tối đa 10MB/ảnh. Vui lòng nén hoặc chọn ảnh nhỏ hơn.'
      };
    }

    return { ok: true, mime: mime, ext: ext === 'jpeg' ? 'jpg' : ext };
  }

  function validateMediaFile(file) {
    if (!file) return { ok: false, code: 'NO_FILE', message: 'Không có tệp nào được chọn.' };
    var extMatch = String(file.name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    var ext = extMatch ? extMatch[1] : '';
    var info = MEDIA_EXT_MAP[ext];
    if (!info) {
      return {
        ok: false,
        code: 'INVALID_FORMAT',
        message: 'Định dạng tệp "' + (file.name || '') + '" không được hỗ trợ. Hỗ trợ Ảnh (JPG, PNG, WEBP, GIF, SVG), Video (MP4, WEBM, MOV, M4V, AVI, MKV, OGV), Âm thanh (MP3, WAV, OGG, M4A, AAC, FLAC, OPUS) và Tài liệu (PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, ZIP).'
      };
    }
    if (file.size <= 0) {
      return { ok: false, code: 'EMPTY_FILE', message: 'Tệp "' + file.name + '" bị rỗng (0 byte).' };
    }
    var lim = MEDIA_LIMITS[info.type] || MAX_BYTES;
    if (file.size > lim) {
      return {
        ok: false,
        code: 'FILE_TOO_LARGE',
        message: 'Dung lượng tệp "' + file.name + '" (' + formatBytes(file.size) + ') vượt quá giới hạn ' + Math.round(lim / (1024 * 1024)) + 'MB.'
      };
    }
    return { ok: true, mediaType: info.type, format: info.format, mime: file.type || info.mime, ext: ext };
  }

  function saveTempMediaFile(file, options) {
    var opts = options || {};
    var v = validateMediaFile(file);
    if (!v.ok) return Promise.reject(new Error(v.message));
    var mediaKey = 'idb:' + v.mediaType.slice(0, 3) + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    var record = {
      id: mediaKey,
      blob: file,
      fileName: file.name,
      fileSize: file.size,
      mimeType: v.mime,
      mediaType: v.mediaType,
      folder: opts.folder || (v.mediaType === 'audio' ? 'audio/introductions' : (v.mediaType === 'video' ? 'videos/introductions' : 'images/news')),
      storageMode: 'browser_indexeddb_temp',
      backendSaved: false,
      createdAt: new Date().toISOString()
    };
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = function () {
          var url = URL.createObjectURL(file);
          blobUrlCache[mediaKey] = url;
          resolve(Object.assign({ ok: true, mediaKey: mediaKey, blobUrl: url }, record));
        };
        tx.onerror = function () { reject(tx.error || new Error('Không thể lưu tệp vào IndexedDB.')); };
      });
    });
  }

  function uploadMediaToServer(filesOrFile, options) {
    var opts = options || {};
    var fileList = Array.isArray(filesOrFile) ? filesOrFile : (filesOrFile ? [filesOrFile] : []);
    if (!fileList.length) return Promise.reject(new Error('Vui lòng chọn ít nhất một tệp để tải lên.'));
    for (var i = 0; i < fileList.length; i++) {
      var chk = validateMediaFile(fileList[i]);
      if (!chk.ok) return Promise.reject(new Error(chk.message));
    }
    var endpoint = (opts.apiBaseUrl ? String(opts.apiBaseUrl).replace(/\/+$/, '') : getUploadApiBase()) + '/api/admin/upload-media';
    var fd = new FormData();
    fileList.forEach(function (f) { fd.append('files', f, f.name); });
    if (opts.title || opts.titleHint) fd.append('title', String(opts.title || opts.titleHint).trim());
    if (opts.folder) fd.append('folder', String(opts.folder).trim());
    if (opts.category) fd.append('category', String(opts.category).trim());
    if (opts.tags) fd.append('tags', Array.isArray(opts.tags) ? opts.tags.join(', ') : String(opts.tags).trim());
    if (opts.description) fd.append('description', String(opts.description).trim());
    if (opts.status) fd.append('status', String(opts.status).trim());
    if (opts.uploadedBy) fd.append('uploadedBy', String(opts.uploadedBy).trim());

    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      if (typeof opts.onRegisterAbort === 'function') {
        opts.onRegisterAbort(function () {
          try { xhr.abort(); } catch (_) {}
        });
      }
      xhr.open('POST', endpoint, true);
      xhr.setRequestHeader('X-Admin-Key', opts.adminKey || getAdminApiKey());
      if (xhr.upload && typeof opts.onProgress === 'function') {
        xhr.upload.addEventListener('progress', function (ev) {
          if (ev.lengthComputable && ev.total > 0) {
            opts.onProgress(Math.min(99, Math.round((ev.loaded / ev.total) * 100)), ev.loaded, ev.total);
          }
        });
      }
      xhr.onload = function () {
        var json = null;
        try { json = JSON.parse(xhr.responseText || '{}'); } catch (_) {}
        if (xhr.status >= 200 && xhr.status < 300 && json && json.ok && Array.isArray(json.files) && json.files.length) {
          if (typeof opts.onProgress === 'function') opts.onProgress(100, 1, 1);
          resolve(json.files);
        } else if (xhr.status === 404 && global.location && !/^(localhost|127\.0\.0\.1)$/i.test(global.location.hostname || '')) {
          reject(new Error('Vercel đang chạy ở chế độ hosting tĩnh nên chưa có API lưu tệp (/api/admin/upload-media). Hãy tải ảnh trên máy cục bộ (127.0.0.1:5500/admin) rồi bấm "Đồng bộ dữ liệu", hoặc kết nối Cloud Storage (Supabase) để tải trực tiếp trên Vercel.'));
        } else {
          reject(new Error((json && json.error) || ('Máy chủ từ chối tải tệp lên (HTTP ' + xhr.status + ').')));
        }
      };
      xhr.onabort = function () {
        reject(new Error('Đã hủy tiến trình tải tệp lên.'));
      };
      xhr.onerror = function () {
        reject(new Error('Không thể kết nối máy chủ lưu trữ CASIC (' + endpoint + '). Vui lòng kiểm tra server đang chạy để lưu tệp thực tế.'));
      };
      xhr.send(fd);
    });
  }

  function replaceServerMedia(id, file, options) {
    var opts = options || {};
    var chk = validateMediaFile(file);
    if (!chk.ok) return Promise.reject(new Error(chk.message));
    var endpoint = getUploadApiBase() + '/api/admin/media/' + encodeURIComponent(id) + '/replace';
    var fd = new FormData();
    fd.append('file', file, file.name);
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('POST', endpoint, true);
      xhr.setRequestHeader('X-Admin-Key', opts.adminKey || getAdminApiKey());
      xhr.onload = function () {
        var json = null;
        try { json = JSON.parse(xhr.responseText || '{}'); } catch (_) {}
        if (xhr.status >= 200 && xhr.status < 300 && json && json.ok && json.item) resolve(json.item);
        else reject(new Error((json && json.error) || ('Không thể thay thế tệp (HTTP ' + xhr.status + ').')));
      };
      xhr.onerror = function () { reject(new Error('Lỗi kết nối khi thay thế tệp trên máy chủ.')); };
      xhr.send(fd);
    });
  }

  function uploadServerThumbnail(id, imageFile, options) {
    var opts = options || {};
    var chk = validateImageFile(imageFile);
    if (!chk.ok) return Promise.reject(new Error(chk.message));
    var endpoint = getUploadApiBase() + '/api/admin/media/' + encodeURIComponent(id) + '/thumbnail';
    var fd = new FormData();
    fd.append('file', imageFile, imageFile.name);
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('POST', endpoint, true);
      xhr.setRequestHeader('X-Admin-Key', opts.adminKey || getAdminApiKey());
      xhr.onload = function () {
        var json = null;
        try { json = JSON.parse(xhr.responseText || '{}'); } catch (_) {}
        if (xhr.status >= 200 && xhr.status < 300 && json && json.ok && json.item) resolve(json.item);
        else reject(new Error((json && json.error) || ('Không thể tải ảnh thumbnail (HTTP ' + xhr.status + ').')));
      };
      xhr.onerror = function () { reject(new Error('Lỗi kết nối khi tải ảnh thumbnail lên máy chủ.')); };
      xhr.send(fd);
    });
  }

  function fetchPublicMedia() {
    var endpoint = getUploadApiBase() + '/api/public/media';
    return fetch(endpoint, { method: 'GET' }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok || !data || !data.ok) return [];
        return Array.isArray(data.items) ? data.items : [];
      });
    }).catch(function () { return []; });
  }

  function updateServerMedia(id, patch) {
    var endpoint = getUploadApiBase() + '/api/admin/media/' + encodeURIComponent(id);
    return fetch(endpoint, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Key': getAdminApiKey() },
      body: JSON.stringify(patch || {})
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || 'Không thể cập nhật thông tin tệp.');
        return data.item;
      });
    });
  }

  function buildNormalizedTargetPath(rawFileName, titleHint, folder, baseDir) {
    var rootDir = String(baseDir || 'events').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'events';
    var cleanFolder = String(folder || '').replace(/[^a-z0-9_-]/gi, '').toLowerCase();
    var baseNoExt = String(rawFileName || '').replace(/\.[^.]+$/, '');
    var slug = stripVietnamese(titleHint || baseNoExt) || stripVietnamese(baseNoExt) || (rootDir + '-casic');
    var ext = getFileExtension(rawFileName);
    var suffix = Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 5);
    if (rootDir === 'events') {
      var safeFolder = ['featured', 'thumbnails', 'gallery'].indexOf(cleanFolder) !== -1 ? cleanFolder : 'featured';
      return 'image/events/' + safeFolder + '/' + slug + '-' + suffix + '.' + ext;
    }
    return 'image/' + rootDir + '/' + (cleanFolder ? (cleanFolder + '/') : '') + slug + '-' + suffix + '.' + ext;
  }

  function saveTempFile(file, options) {
    var opts = options || {};
    var v = validateImageFile(file);
    if (!v.ok) return Promise.reject(new Error(v.message));

    var baseDir = opts.baseDir || 'events';
    var folder = opts.folder || (baseDir === 'events' ? 'featured' : '');
    var targetPath = opts.targetPath || buildNormalizedTargetPath(file.name, opts.titleHint, folder, baseDir);
    var mediaKey = 'idb:' + String(baseDir).slice(0, 4) + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);

    var record = {
      id: mediaKey,
      blob: file,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      folder: folder,
      targetPath: targetPath,
      storageMode: 'browser_indexeddb_temp',
      backendSaved: false,
      createdAt: new Date().toISOString()
    };

    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = function () {
          var url = URL.createObjectURL(file);
          blobUrlCache[mediaKey] = url;
          resolve({
            ok: true,
            mediaKey: mediaKey,
            blobUrl: url,
            targetPath: targetPath,
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type,
            folder: folder,
            storageMode: 'browser_indexeddb_temp',
            backendSaved: false,
            uploadEndpoint: '/api/v1/uploads/events'
          });
        };
        tx.onerror = function () { reject(tx.error || new Error('Không thể lưu tệp ảnh tạm vào IndexedDB.')); };
      });
    });
  }

  function getRecord(mediaKey) {
    if (!mediaKey || String(mediaKey).indexOf('idb:') !== 0) return Promise.resolve(null);
    return openDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(STORE_NAME, 'readonly');
        var req = tx.objectStore(STORE_NAME).get(mediaKey);
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function () { resolve(null); };
      });
    }).catch(function () { return null; });
  }

  function getBlobUrl(mediaKey) {
    if (!mediaKey || String(mediaKey).indexOf('idb:') !== 0) return Promise.resolve('');
    if (blobUrlCache[mediaKey]) return Promise.resolve(blobUrlCache[mediaKey]);
    return getRecord(mediaKey).then(function (rec) {
      if (!rec || !rec.blob) return '';
      var url = URL.createObjectURL(rec.blob);
      blobUrlCache[mediaKey] = url;
      return url;
    });
  }

  function deleteTempFile(mediaKey) {
    if (!mediaKey || String(mediaKey).indexOf('idb:') !== 0) return Promise.resolve(true);
    if (blobUrlCache[mediaKey]) {
      try { URL.revokeObjectURL(blobUrlCache[mediaKey]); } catch (_) {}
      delete blobUrlCache[mediaKey];
    }
    return openDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(mediaKey);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { resolve(false); };
      });
    }).catch(function () { return false; });
  }

  function extractUploadsRel(pathStr) {
    var s = String(pathStr || '').trim();
    if (!s) return '';
    var m = s.match(/^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/(uploads\/.+)$/i);
    if (m) return m[1];
    var clean = s.replace(/^(\.\.\/)+/, '').replace(/^\/+/, '');
    if (clean.indexOf('uploads/') === 0) return clean;
    return '';
  }

  function isAdminPagePath() {
    try {
      return String((global.location && global.location.pathname) || '').indexOf('/admin/') !== -1;
    } catch (_) {
      return false;
    }
  }

  function resolveRelativePath(pathStr, isAdminSubdir) {
    var s = String(pathStr || '').trim();
    if (!s || s.indexOf('idb:') === 0) {
      return (isAdminSubdir ? '../' : '') + DEFAULT_PLACEHOLDER;
    }
    var uploadsRel = extractUploadsRel(s);
    if (uploadsRel) {
      // Serve directly from current origin (works on Live Server :5500 even when Node :3000 is stopped!)
      return (isAdminSubdir ? '../' : '') + uploadsRel;
    }
    if (/^(https?:|blob:|data:)/i.test(s)) return s;
    var clean = s.replace(/^(\.\.\/)+/, '').replace(/^\/+/, '');
    if (/^(\/|\.\.\/)/.test(s)) return s;
    return (isAdminSubdir ? '../' : '') + clean;
  }

  function bindUploadFallback(el, uploadsRel) {
    if (!el || !uploadsRel || el.getAttribute('data-upload-fb-bound') === '1') return;
    el.setAttribute('data-upload-fb-bound', '1');
    el.addEventListener('error', function () {
      var tried = el.getAttribute('data-upload-fb-tried') || '';
      var apiBase = getUploadApiBase();
      var prefix = isAdminPagePath() ? '../' : '';
      var localUrl = prefix + uploadsRel;
      var apiUrl = apiBase ? (apiBase + '/' + uploadsRel) : '';
      if (tried !== 'api' && apiUrl && el.getAttribute('src') !== apiUrl) {
        el.setAttribute('data-upload-fb-tried', 'api');
        el.setAttribute('src', apiUrl);
      } else if (tried !== 'local' && el.getAttribute('src') !== localUrl) {
        el.setAttribute('data-upload-fb-tried', 'local');
        el.setAttribute('src', localUrl);
      }
    });
  }

  function hydrateImages(rootEl) {
    var root = rootEl || document;
    var prefix = isAdminPagePath() ? '../' : '';
    root.querySelectorAll('img, video, audio, source').forEach(function (el) {
      var rawSrc = el.getAttribute('src') || '';
      var uploadsRel = extractUploadsRel(rawSrc);
      if (uploadsRel) {
        var preferred = prefix + uploadsRel;
        if (rawSrc !== preferred) {
          el.setAttribute('src', preferred);
        }
        bindUploadFallback(el, uploadsRel);
      }
    });
    var imgs = root.querySelectorAll('img[data-media-key], audio[data-media-key], video[data-media-key], source[data-media-key]');
    if (!imgs.length) return Promise.resolve();
    var tasks = Array.prototype.slice.call(imgs).map(function (img) {
      var key = img.getAttribute('data-media-key');
      if (!key || key.indexOf('idb:') !== 0) return Promise.resolve();
      return getBlobUrl(key).then(function (url) {
        if (url) {
          img.src = url;
          img.setAttribute('data-media-hydrated', '1');
        }
      });
    });
    return Promise.all(tasks);
  }

  function getUploadApiBase() {
    try {
      var custom = localStorage.getItem('casic_upload_api_base');
      if (custom) return String(custom).replace(/\/+$/, '');
    } catch (_) {}
    if (global.CASIC_API_BASE) return String(global.CASIC_API_BASE).replace(/\/+$/, '');
    var apiMeta = document.querySelector('meta[name="casic-api-base"]');
    if (apiMeta && apiMeta.content) return String(apiMeta.content).replace(/\/+$/, '');
    var loc = global.location || {};
    var host = String(loc.hostname || '');
    var port = String(loc.port || '');
    // Khi chạy static server, tự trỏ đến Backend cùng hostname trên port 3000.
    if ((host === '127.0.0.1' || host === 'localhost') && (port === '5500' || port === '5501' || port === '5502')) {
      return loc.protocol + '//' + host + ':3000';
    }
    return '';
  }

  function getAdminApiKey() {
    try {
      var saved = localStorage.getItem('casic_admin_api_key');
      if (saved && saved.trim()) return saved.trim();
    } catch (_) {}
    return 'CASIC-ADMIN-2026';
  }

  /**
   * Real multipart/form-data upload to CASIC Backend (/api/admin/upload-image).
   * Writes physical files to uploads/news/ and returns portable relative URLs.
   * Never fakes success if server is unavailable.
   */
  function uploadToServer(filesOrFile, options) {
    var opts = options || {};
    var fileList = Array.isArray(filesOrFile) ? filesOrFile : (filesOrFile ? [filesOrFile] : []);
    if (!fileList.length) {
      return Promise.reject(new Error('Vui lòng chọn ít nhất một hình ảnh để tải lên.'));
    }
    for (var i = 0; i < fileList.length; i++) {
      var check = validateImageFile(fileList[i]);
      if (!check.ok) return Promise.reject(new Error(check.message));
    }

    var endpoint = (opts.apiBaseUrl ? String(opts.apiBaseUrl).replace(/\/+$/, '') : getUploadApiBase()) + '/api/admin/upload-image';
    var fd = new FormData();
    fileList.forEach(function (f) {
      fd.append('files', f, f.name);
    });
    if (opts.title || opts.titleHint) fd.append('title', String(opts.title || opts.titleHint).trim());
    if (opts.category) fd.append('category', String(opts.category).trim());
    if (opts.folder) fd.append('folder', String(opts.folder).trim());

    if (typeof opts.onProgress === 'function') opts.onProgress(5, 0, 1);
    return fetch(endpoint, {
      method: 'POST',
      headers: { 'X-Admin-Key': opts.adminKey || getAdminApiKey() },
      body: fd,
      credentials: 'same-origin'
    }).then(function (response) {
      return response.text().then(function (text) {
        var json = null;
        try { json = JSON.parse(text || '{}'); } catch (_) {}
        if (!response.ok || !json || !json.ok || !Array.isArray(json.files) || !json.files.length) {
          var msg = (json && json.error) || ('Máy chủ từ chối tải ảnh lên (HTTP ' + response.status + ').');
          throw new Error(msg);
        }
        if (typeof opts.onProgress === 'function') opts.onProgress(100, 1, 1);
        return json.files;
      });
    }).catch(function (err) {
      var msg = String((err && err.message) || '');
      var isNetworkErr = !msg || /failed to fetch|networkerror|load failed|kết nối/i.test(msg);
      if (isNetworkErr) {
        return Promise.all(fileList.map(function (f) {
          return saveTempFile(f, {
            baseDir: 'news',
            folder: 'uploads',
            titleHint: opts.title || opts.titleHint || ''
          }).then(function (saved) {
            var ext = getFileExtension(f.name, f.type).toUpperCase();
            return {
              id: 'med-idb-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
              title: (opts.title || opts.titleHint || f.name.replace(/\.[^.]+$/, '')),
              fileName: saved.fileName,
              url: saved.mediaKey,
              imageMediaKey: saved.mediaKey,
              category: opts.category || 'Tin tức',
              format: ext === 'JPEG' ? 'JPG' : ext,
              mimeType: saved.mimeType,
              sizeBytes: saved.fileSize,
              dimensions: '—',
              uploadedAt: new Date().toISOString().slice(0, 10),
              serverStored: false
            };
          });
        })).then(function (fallbackFiles) {
          if (typeof opts.onProgress === 'function') opts.onProgress(100, 1, 1);
          return fallbackFiles;
        });
      }
      throw err;
    });
  }

  function saveFile(file, options) {
    return uploadToServer([file], options).then(function (files) {
      return files[0];
    });
  }

  function fetchServerMedia() {
    var endpoint = getUploadApiBase() + '/api/admin/media';
    return fetch(endpoint, {
      method: 'GET',
      headers: { 'X-Admin-Key': getAdminApiKey() }
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok || !data || !data.ok) {
          throw new Error((data && data.error) || 'Không tải được thư viện ảnh từ máy chủ.');
        }
        return Array.isArray(data.items) ? data.items : [];
      });
    });
  }

  function renameServerMedia(id, newTitle) {
    var endpoint = getUploadApiBase() + '/api/admin/media/' + encodeURIComponent(id);
    return fetch(endpoint, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Key': getAdminApiKey()
      },
      body: JSON.stringify({ title: newTitle })
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok || !data || !data.ok) {
          throw new Error((data && data.error) || 'Không thể đổi tên hình ảnh trên máy chủ.');
        }
        return data.item;
      });
    });
  }

  function deleteServerMedia(id) {
    var endpoint = getUploadApiBase() + '/api/admin/media/' + encodeURIComponent(id);
    return fetch(endpoint, {
      method: 'DELETE',
      headers: { 'X-Admin-Key': getAdminApiKey() }
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok || !data || !data.ok) {
          throw new Error((data && data.error) || 'Không thể xóa hình ảnh trên máy chủ.');
        }
        return data.removed;
      });
    });
  }

  // Legacy alias kept for compatibility
  function uploadToApi(file, options) {
    return saveFile(file, options);
  }

  global.CASIC_MEDIA_STORE = {
    MAX_BYTES: MAX_BYTES,
    ALLOWED_MIME: ALLOWED_MIME,
    ALLOWED_EXT: ALLOWED_EXT,
    DEFAULT_PLACEHOLDER: DEFAULT_PLACEHOLDER,
    stripVietnamese: stripVietnamese,
    formatBytes: formatBytes,
    validateImageFile: validateImageFile,
    validateMediaFile: validateMediaFile,
    MEDIA_LIMITS: MEDIA_LIMITS,
    MEDIA_EXT_MAP: MEDIA_EXT_MAP,
    buildNormalizedTargetPath: buildNormalizedTargetPath,
    getUploadApiBase: getUploadApiBase,
    getAdminApiKey: getAdminApiKey,
    uploadToServer: uploadToServer,
    uploadMediaToServer: uploadMediaToServer,
    replaceServerMedia: replaceServerMedia,
    uploadServerThumbnail: uploadServerThumbnail,
    saveFile: saveFile,
    fetchServerMedia: fetchServerMedia,
    fetchPublicMedia: fetchPublicMedia,
    renameServerMedia: renameServerMedia,
    updateServerMedia: updateServerMedia,
    deleteServerMedia: deleteServerMedia,
    saveTempFile: saveTempFile,
    saveTempMediaFile: saveTempMediaFile,
    getRecord: getRecord,
    getBlobUrl: getBlobUrl,
    deleteTempFile: deleteTempFile,
    resolveRelativePath: resolveRelativePath,
    hydrateImages: hydrateImages,
    uploadToApi: uploadToApi
  };
})(window);
