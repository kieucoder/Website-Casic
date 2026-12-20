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
  var MAX_BYTES = 10 * 1024 * 1024; // 10MB per image
  var ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
  var ALLOWED_EXT = ['jpg', 'jpeg', 'png', 'webp', 'svg'];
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

  function resolveRelativePath(pathStr, isAdminSubdir) {
    var s = String(pathStr || '').trim();
    if (!s || s.indexOf('idb:') === 0) {
      return (isAdminSubdir ? '../' : '') + DEFAULT_PLACEHOLDER;
    }
    if (/^(https?:|blob:|data:|\/|\.\.\/)/i.test(s)) return s;
    return (isAdminSubdir ? '../' : '') + s.replace(/^\/+/, '');
  }

  function hydrateImages(rootEl) {
    var root = rootEl || document;
    var imgs = root.querySelectorAll('img[data-media-key]');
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
      if (err && err.message && err.message.indexOf('Failed to fetch') !== -1) {
        throw new Error('Không thể kết nối máy chủ upload ảnh CASIC (' + endpoint + '). Vui lòng khởi động server bằng lệnh "npm start".');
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
    buildNormalizedTargetPath: buildNormalizedTargetPath,
    getUploadApiBase: getUploadApiBase,
    getAdminApiKey: getAdminApiKey,
    uploadToServer: uploadToServer,
    saveFile: saveFile,
    fetchServerMedia: fetchServerMedia,
    renameServerMedia: renameServerMedia,
    deleteServerMedia: deleteServerMedia,
    saveTempFile: saveTempFile,
    getRecord: getRecord,
    getBlobUrl: getBlobUrl,
    deleteTempFile: deleteTempFile,
    resolveRelativePath: resolveRelativePath,
    hydrateImages: hydrateImages,
    uploadToApi: uploadToApi
  };
})(window);
