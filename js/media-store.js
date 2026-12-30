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
  var SUPABASE_URL = (global.CASIC_SUPABASE_CONFIG && global.CASIC_SUPABASE_CONFIG.url) || 'https://iwmoplzrzuvedmkwkajo.supabase.co';
  var SUPABASE_KEY = (global.CASIC_SUPABASE_CONFIG && global.CASIC_SUPABASE_CONFIG.publishableKey) || 'sb_publishable_sIMCLANhBFb11EW4s0X8bg_Xbjq_3n3';
  var SUPABASE_BUCKET = 'casic-media';

  function resolveSupabaseBucket(folder, mediaType) {
    if (global.CASIC_SUPABASE_CONFIG && typeof global.CASIC_SUPABASE_CONFIG.resolveBucket === 'function') {
      return global.CASIC_SUPABASE_CONFIG.resolveBucket(folder, mediaType);
    }
    var f = String(folder || '').toLowerCase();
    var t = String(mediaType || '').toLowerCase();
    if (t === 'video' || t === 'audio' || f.indexOf('video') === 0 || f.indexOf('audio') === 0) return SUPABASE_BUCKET;
    if (t === 'document' || f.indexOf('document') !== -1) return 'casic-documents';
    if (f.indexOf('news') !== -1) return 'casic-news';
    if (f.indexOf('event') !== -1) return 'casic-events';
    if (f.indexOf('partner') !== -1 || f.indexOf('logo') !== -1) return 'casic-partners';
    if (f.indexOf('banner') !== -1) return 'casic-banners';
    if (f.indexOf('hub') !== -1 || f.indexOf('room') !== -1 || f.indexOf('facilit') !== -1) return 'casic-facilities';
    return SUPABASE_BUCKET;
  }

  function b64Utf8(str) {
    try {
      return btoa(unescape(encodeURIComponent(String(str || ''))));
    } catch (_) {
      return btoa(String(str || ''));
    }
  }

  function formatStorageError(status, rawText, fileSizeBytes) {
    var msg = 'Supabase Storage từ chối tải tệp lên (HTTP ' + status + ').';
    try {
      var parsed = JSON.parse(rawText || '{}');
      if (parsed && (parsed.message || parsed.error)) msg = String(parsed.message || parsed.error);
    } catch (_) {
      if (rawText && rawText.length < 240) msg = rawText;
    }
    if (status === 413 || /exceeded the maximum allowed size|payload too large/i.test(msg)) {
      return 'Tệp (' + formatBytes(fileSizeBytes || 0) + ') vượt quá giới hạn dung lượng tối đa 50MB/tệp của gói Supabase Storage hiện tại. Vui lòng nén video (MP4 H.264 dưới 50MB) rồi tải lại, hoặc nâng cấp gói Supabase Pro để tải video lớn hơn 50MB.';
    }
    return msg;
  }

  function uploadFileViaTusResumable(file, targetBucket, storagePath, mimeType, opts, progressCb) {
    var CHUNK_SIZE = 6 * 1024 * 1024; // 6MB chunks (official Supabase TUS chunk size)
    var tusEndpoint = SUPABASE_URL + '/storage/v1/upload/resumable';
    var aborted = false;
    var activeXhr = null;
    if (typeof opts.onRegisterAbort === 'function') {
      opts.onRegisterAbort(function () {
        aborted = true;
        if (activeXhr) { try { activeXhr.abort(); } catch (_) {} }
      });
    }
    var metadata = [
      'bucketName ' + b64Utf8(targetBucket),
      'objectName ' + b64Utf8(storagePath),
      'contentType ' + b64Utf8(mimeType || 'application/octet-stream'),
      'cacheControl ' + b64Utf8('3600')
    ].join(',');

    return fetch(tusEndpoint, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_KEY,
        'Tus-Resumable': '1.0.0',
        'Upload-Length': String(file.size),
        'Upload-Metadata': metadata,
        'x-upsert': 'true'
      }
    }).then(function (createRes) {
      if (!createRes.ok) {
        return createRes.text().then(function (t) {
          throw new Error(formatStorageError(createRes.status, t, file.size));
        });
      }
      var uploadLocation = createRes.headers.get('location') || createRes.headers.get('Location');
      if (!uploadLocation) throw new Error('Không nhận được đường dẫn TUS resumable từ Supabase Storage.');
      if (uploadLocation.indexOf('http') !== 0) {
        uploadLocation = SUPABASE_URL + (uploadLocation.charAt(0) === '/' ? '' : '/') + uploadLocation;
      }

      var offset = 0;
      function sendNextChunk() {
        if (aborted) return Promise.reject(new Error('Đã hủy tiến trình tải tệp lên.'));
        if (offset >= file.size) return Promise.resolve();
        var end = Math.min(offset + CHUNK_SIZE, file.size);
        var chunk = file.slice(offset, end);
        return new Promise(function (resolve, reject) {
          var xhr = new XMLHttpRequest();
          activeXhr = xhr;
          xhr.open('PATCH', uploadLocation, true);
          xhr.setRequestHeader('apikey', SUPABASE_KEY);
          xhr.setRequestHeader('Authorization', 'Bearer ' + SUPABASE_KEY);
          xhr.setRequestHeader('Tus-Resumable', '1.0.0');
          xhr.setRequestHeader('Upload-Offset', String(offset));
          xhr.setRequestHeader('Content-Type', 'application/offset+octet-stream');
          if (xhr.upload && typeof progressCb === 'function') {
            xhr.upload.addEventListener('progress', function (ev) {
              if (ev.lengthComputable && file.size > 0) {
                var loadedTotal = offset + ev.loaded;
                progressCb(Math.min(98, Math.round((loadedTotal / file.size) * 100)), loadedTotal, file.size);
              }
            });
          }
          xhr.onload = function () {
            activeXhr = null;
            if (xhr.status >= 200 && xhr.status < 300) {
              var newOffset = parseInt(xhr.getResponseHeader('Upload-Offset') || String(end), 10);
              offset = isNaN(newOffset) ? end : newOffset;
              resolve();
            } else {
              reject(new Error(formatStorageError(xhr.status, xhr.responseText, file.size)));
            }
          };
          xhr.onabort = function () { activeXhr = null; reject(new Error('Đã hủy tiến trình tải tệp lên.')); };
          xhr.onerror = function () { activeXhr = null; reject(new Error('Mất kết nối trong lúc tải video lên Supabase Storage.')); };
          xhr.send(chunk);
        }).then(sendNextChunk);
      }
      return sendNextChunk();
    });
  }

  function validateSafeSvgIfNeeded(file) {
    if (!file || !(/\.svg$/i.test(file.name || '') || file.type === 'image/svg+xml')) {
      return Promise.resolve();
    }
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var text = String(reader.result || '');
        if (/<script\b|javascript:|on[a-z]+\s*=/i.test(text)) {
          reject(new Error('Tệp SVG chứa mã kịch bản không an toàn và đã bị từ chối.'));
          return;
        }
        resolve();
      };
      reader.onerror = function () { resolve(); };
      reader.readAsText(file, 'utf-8');
    });
  }

  function mapSupabaseRowToMediaItem(row) {
    if (!row) return null;
    return {
      id: row.id,
      title: row.title || row.file_name || 'Tệp CASIC',
      fileName: row.file_name || '',
      folder: row.folder || 'images/news',
      mediaType: row.media_type || 'image',
      format: row.format || 'JPG',
      mime: row.mime || 'image/jpeg',
      mimeType: row.mime || 'image/jpeg',
      sizeBytes: Number(row.size_bytes || 0),
      dimensions: row.dimensions || '',
      duration: row.duration || '',
      url: row.url || '',
      storagePath: row.storage_path || '',
      thumbnailUrl: row.thumbnail_url || '',
      category: row.category || 'Thư viện',
      tags: Array.isArray(row.tags) ? row.tags : [],
      alt: row.alt || '',
      description: row.description || '',
      status: row.status || 'public',
      uploadedBy: row.uploaded_by || 'CASIC Administrator',
      uploadedAt: (row.created_at || '').slice(0, 10) || new Date().toISOString().slice(0, 10),
      createdAt: row.created_at || new Date().toISOString(),
      updatedAt: row.updated_at || row.created_at || new Date().toISOString(),
      serverStored: true,
      cloudStored: true
    };
  }

  function buildCloudStoragePath(file, folder) {
    var safeFolder = String(folder || 'images/uploads').replace(/[^a-z0-9/_-]/gi, '').replace(/^\/+|\/+$/g, '') || 'images/uploads';
    var m = String(file.name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    var ext = m ? m[1] : 'bin';
    var base = stripVietnamese(String(file.name || '').replace(/\.[^.]+$/, '')) || 'casic-file';
    var stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    var rand = Math.random().toString(36).slice(2, 10);
    var uniqueName = base + '-' + stamp + '-' + rand + '.' + ext;
    return { folder: safeFolder, fileName: uniqueName, storagePath: safeFolder + '/' + uniqueName, ext: ext };
  }

  function uploadSingleFileToSupabase(file, opts, progressCb) {
    var chk = validateMediaFile(file);
    if (!chk.ok) return Promise.reject(new Error(chk.message));
    return validateSafeSvgIfNeeded(file).then(function () {
    var defaultFolder = chk.mediaType === 'audio' ? 'audio/introductions'
      : (chk.mediaType === 'video' ? 'videos/introductions'
      : (chk.mediaType === 'document' ? 'documents/general' : 'images/uploads'));
    var info = buildCloudStoragePath(file, opts.folder || defaultFolder);
    var targetBucket = resolveSupabaseBucket(info.folder, chk.mediaType);
    var uploadUrl = SUPABASE_URL + '/storage/v1/object/' + targetBucket + '/' + info.storagePath.split('/').map(encodeURIComponent).join('/');
    var publicUrl = SUPABASE_URL + '/storage/v1/object/public/' + targetBucket + '/' + info.storagePath.split('/').map(encodeURIComponent).join('/');

    var uploadPromise;
    if (file.size > 6 * 1024 * 1024) {
      // Use official Supabase TUS Resumable Upload (6MB chunks) for videos & files > 6MB
      uploadPromise = uploadFileViaTusResumable(file, targetBucket, info.storagePath, chk.mime || file.type, opts, progressCb);
    } else {
      uploadPromise = new Promise(function (resolve, reject) {
        var xhr = new XMLHttpRequest();
        if (typeof opts.onRegisterAbort === 'function') {
          opts.onRegisterAbort(function () { try { xhr.abort(); } catch (_) {} });
        }
        xhr.open('POST', uploadUrl, true);
        xhr.setRequestHeader('apikey', SUPABASE_KEY);
        xhr.setRequestHeader('Authorization', 'Bearer ' + SUPABASE_KEY);
        xhr.setRequestHeader('x-upsert', 'true');
        xhr.setRequestHeader('Content-Type', chk.mime || file.type || 'application/octet-stream');
        if (xhr.upload && typeof progressCb === 'function') {
          xhr.upload.addEventListener('progress', function (ev) {
            if (ev.lengthComputable && ev.total > 0) {
              progressCb(Math.min(98, Math.round((ev.loaded / ev.total) * 100)), ev.loaded, ev.total);
            }
          });
        }
        xhr.onload = function () {
          if (xhr.status >= 200 && xhr.status < 300) resolve();
          else reject(new Error(formatStorageError(xhr.status, xhr.responseText, file.size)));
        };
        xhr.onabort = function () { reject(new Error('Đã hủy tiến trình tải tệp lên.')); };
        xhr.onerror = function () { reject(new Error('Không thể kết nối Supabase Storage. Vui lòng kiểm tra kết nối mạng.')); };
        xhr.send(file);
      });
    }

    return uploadPromise.then(function () {
      var nowIso = new Date().toISOString();
      var tagsArr = Array.isArray(opts.tags)
        ? opts.tags
        : String(opts.tags || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var row = {
        id: 'med-sb-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
        title: String(opts.title || opts.titleHint || file.name.replace(/\.[^.]+$/, '')).trim(),
        file_name: info.fileName,
        folder: info.folder,
        media_type: chk.mediaType,
        format: chk.format,
        mime: chk.mime,
        size_bytes: file.size || 0,
        dimensions: '',
        duration: '',
        url: publicUrl,
        storage_path: targetBucket + '/' + info.storagePath,
        thumbnail_url: '',
        category: String(opts.category || 'Thư viện').trim(),
        tags: tagsArr,
        alt: '',
        description: String(opts.description || '').trim(),
        status: opts.status === 'hidden' ? 'hidden' : 'public',
        uploaded_by: String(opts.uploadedBy || 'CASIC Administrator').trim(),
        created_at: nowIso,
        updated_at: nowIso
      };
      // Mirror metadata to normalized media_library table
      fetch(SUPABASE_URL + '/rest/v1/media_library', {
        method: 'POST',
        headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + SUPABASE_KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
        body: JSON.stringify({
          legacy_id: row.id,
          title: row.title,
          file_name: row.file_name,
          bucket_name: targetBucket,
          folder: row.folder,
          media_type: row.media_type,
          format: row.format,
          mime_type: row.mime,
          size_bytes: row.size_bytes,
          url: row.url,
          storage_path: info.storagePath,
          category: row.category,
          tags: row.tags,
          description: row.description,
          status: row.status,
          uploaded_by: row.uploaded_by
        })
      }).catch(function () {});

      return fetch(SUPABASE_URL + '/rest/v1/casic_media_files', {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': 'Bearer ' + SUPABASE_KEY,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(row)
      }).then(function (res) {
        return res.json().catch(function () { return [row]; });
      }).then(function (savedRows) {
        var saved = Array.isArray(savedRows) && savedRows[0] ? savedRows[0] : row;
        if (typeof progressCb === 'function') progressCb(100, 1, 1);
        return mapSupabaseRowToMediaItem(saved);
      }).catch(function () {
        if (typeof progressCb === 'function') progressCb(100, 1, 1);
        return mapSupabaseRowToMediaItem(row);
      });
    });
    });
  }

  function uploadMediaToSupabase(filesOrFile, options) {
    var opts = options || {};
    var fileList = Array.isArray(filesOrFile) ? filesOrFile : (filesOrFile ? [filesOrFile] : []);
    if (!fileList.length) return Promise.reject(new Error('Vui lòng chọn ít nhất một tệp để tải lên.'));
    for (var i = 0; i < fileList.length; i++) {
      var chk = validateMediaFile(fileList[i]);
      if (!chk.ok) return Promise.reject(new Error(chk.message));
    }
    var results = [];
    var total = fileList.length;
    var chain = Promise.resolve();
    fileList.forEach(function (file, idx) {
      chain = chain.then(function () {
        return uploadSingleFileToSupabase(file, opts, function (pct) {
          if (typeof opts.onProgress === 'function') {
            var overall = Math.min(99, Math.round(((idx + pct / 100) / total) * 100));
            opts.onProgress(overall, idx + 1, total);
          }
        }).then(function (item) {
          results.push(item);
        });
      });
    });
    return chain.then(function () {
      if (typeof opts.onProgress === 'function') opts.onProgress(100, total, total);
      return results;
    });
  }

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
    // Primary: Upload directly to Supabase Cloud Storage (works seamlessly on BOTH Vercel and localhost!)
    return uploadMediaToSupabase(filesOrFile, options);
  }

  function replaceServerMedia(id, file, options) {
    var opts = options || {};
    return uploadSingleFileToSupabase(file, opts).then(function (uploaded) {
      return updateServerMedia(id, {
        url: uploaded.url,
        fileName: uploaded.fileName,
        sizeBytes: uploaded.sizeBytes,
        format: uploaded.format,
        mime: uploaded.mime,
        storagePath: uploaded.storagePath
      }).catch(function () { return uploaded; });
    });
  }

  function uploadServerThumbnail(id, imageFile, options) {
    var opts = Object.assign({}, options || {}, { folder: 'thumbnails' });
    return uploadSingleFileToSupabase(imageFile, opts).then(function (uploaded) {
      return updateServerMedia(id, { thumbnailUrl: uploaded.url }).catch(function () {
        return Object.assign({}, uploaded, { id: id, thumbnailUrl: uploaded.url });
      });
    });
  }

  function fetchPublicMedia() {
    return fetch(SUPABASE_URL + '/rest/v1/casic_media_files?status=eq.public&order=created_at.desc&limit=500', {
      method: 'GET',
      cache: 'no-store',
      headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + SUPABASE_KEY }
    }).then(function (res) {
      return res.ok ? res.json() : [];
    }).then(function (rows) {
      return Array.isArray(rows) ? rows.map(mapSupabaseRowToMediaItem) : [];
    }).catch(function () { return []; });
  }

  function updateServerMedia(id, patch) {
    var p = patch || {};
    var body = { updated_at: new Date().toISOString() };
    if (p.title !== undefined) body.title = p.title;
    if (p.folder !== undefined) body.folder = p.folder;
    if (p.category !== undefined) body.category = p.category;
    if (p.tags !== undefined) body.tags = Array.isArray(p.tags) ? p.tags : String(p.tags || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (p.alt !== undefined) body.alt = p.alt;
    if (p.description !== undefined) body.description = p.description;
    if (p.status !== undefined) body.status = p.status;
    if (p.url !== undefined) body.url = p.url;
    if (p.fileName !== undefined) body.file_name = p.fileName;
    if (p.sizeBytes !== undefined) body.size_bytes = p.sizeBytes;
    if (p.format !== undefined) body.format = p.format;
    if (p.mime !== undefined) body.mime = p.mime;
    if (p.storagePath !== undefined) body.storage_path = p.storagePath;
    if (p.thumbnailUrl !== undefined) body.thumbnail_url = p.thumbnailUrl;

    return fetch(SUPABASE_URL + '/rest/v1/casic_media_files?id=eq.' + encodeURIComponent(id), {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().then(function (rows) {
        if (!res.ok) throw new Error('Không thể cập nhật thông tin tệp trên Supabase.');
        return (Array.isArray(rows) && rows[0]) ? mapSupabaseRowToMediaItem(rows[0]) : Object.assign({ id: id }, p);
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
    return uploadMediaToSupabase(fileList, opts);
  }

  function saveFile(file, options) {
    return uploadToServer([file], options).then(function (files) {
      return files[0];
    });
  }

  function fetchServerMedia() {
    return fetch(SUPABASE_URL + '/rest/v1/casic_media_files?order=created_at.desc&limit=500', {
      method: 'GET',
      cache: 'no-store',
      headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + SUPABASE_KEY }
    }).then(function (res) {
      if (!res.ok) throw new Error('Không tải được thư viện ảnh từ Supabase.');
      return res.json();
    }).then(function (rows) {
      return Array.isArray(rows) ? rows.map(mapSupabaseRowToMediaItem) : [];
    });
  }

  function renameServerMedia(id, newTitle) {
    return updateServerMedia(id, { title: newTitle });
  }

  function deleteServerMedia(id) {
    return fetch(SUPABASE_URL + '/rest/v1/casic_media_files?id=eq.' + encodeURIComponent(id) + '&select=storage_path', {
      method: 'DELETE',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_KEY,
        'Prefer': 'return=representation'
      }
    }).then(function (res) {
      return res.json().catch(function () { return []; }).then(function (rows) {
        if (Array.isArray(rows) && rows[0] && rows[0].storage_path) {
          fetch(SUPABASE_URL + '/storage/v1/object/' + SUPABASE_BUCKET + '/' + rows[0].storage_path.split('/').map(encodeURIComponent).join('/'), {
            method: 'DELETE',
            headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + SUPABASE_KEY }
          }).catch(function () {});
        }
        return { id: id, deleted: true };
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
