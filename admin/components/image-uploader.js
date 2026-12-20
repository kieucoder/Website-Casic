/* ============================================================================
   CASIC ADMIN — UNIFIED IMAGE UPLOADER COMPONENT (admin/components/image-uploader.js)
   ZERO POPUPS / ZERO MODALS — Rendered inline inside ALL Admin Form Cards.
   Features:
   - Mode 1: Tải ảnh lên (Upload) — Click "Chọn hình ảnh" or Drag & Drop from computer
   - Mode 2: Lấy đường dẫn (URL) — Enter https:// URL or relative image/... path with auto live preview
   - Strict validation: JPG, JPEG, PNG, WEBP, SVG an toàn; tối đa 10MB
   - Instant Live Preview (aspect ratio preserved), filename, size, pixel dimensions
   - Replace, Restore Original & Remove controls
   - Instance-scoped IDs (safe for multiple uploaders on one page & SPA navigation)
   - Saves uploaded files as binary Blob in browser IndexedDB (CASIC_MEDIA_STORE)
   ============================================================================ */

(function (global) {
  'use strict';

  var instanceSeq = 0;

  var ICON_UPLOAD = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" style="vertical-align:-2px;margin-right:5px;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>';
  var ICON_LINK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" style="vertical-align:-2px;margin-right:5px;"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';

  function mount(hostEl, opts) {
    if (!hostEl) return null;
    var UI = global.CASIC_ADMIN_UI;
    var MS = global.CASIC_MEDIA_STORE;
    var o = opts || {};
    var uid = 'admUp' + (++instanceSeq) + '_';

    var initialImage = String(o.initialImage || '').trim();
    var initialMediaKey = String(o.initialMediaKey || '').trim();
    var initialMeta = o.initialMeta || null;
    var initialGallery = Array.isArray(o.initialGallery) ? o.initialGallery : [];
    var baseDir = String(o.baseDir || 'events').trim() || 'events';
    var allowMultiple = Boolean(o.multiple);
    var entityLabel = String(o.entityLabel || 'hình ảnh').trim();
    var folderOptions = Array.isArray(o.folderOptions) ? o.folderOptions : [];
    var initialFolder = (initialMeta && initialMeta.folder) || (folderOptions[0] ? folderOptions[0].value : '');
    var state = {
      mode: 'upload',
      folder: initialFolder,
      origImage: initialImage,
      origMediaKey: initialMediaKey,
      origMeta: initialMeta,
      pendingFile: null,
      pendingPreviewUrl: '',
      gallery: initialGallery.map(function (item) {
        return typeof item === 'string' ? { src: item, url: item } : item;
      }),
      activeImage: initialImage,
      activeMediaKey: initialMediaKey,
      activeTargetPath: (initialMeta && initialMeta.targetPath) || (initialImage && initialImage.indexOf('idb:') !== 0 ? initialImage : ''),
      activeFileName: (initialMeta && initialMeta.fileName) || (initialImage && initialImage.indexOf('idb:') !== 0 ? initialImage.split('/').pop() : ''),
      activeFileSize: (initialMeta && initialMeta.fileSize) || 0,
      uploading: false,
      uploadProgress: 0,
      uploadPromise: null,
      removed: false,
      errorMsg: ''
    };

    var urlDebounceTimer = null;

    function getTitleHint() {
      if (typeof o.getTitleHint === 'function') return o.getTitleHint();
      return '';
    }

    function revokePendingUrl() {
      if (state.pendingPreviewUrl) {
        try { URL.revokeObjectURL(state.pendingPreviewUrl); } catch (_) {}
        state.pendingPreviewUrl = '';
      }
    }

    function getCurrentPreviewSrc() {
      if (state.removed) return '';
      if (state.pendingPreviewUrl) return state.pendingPreviewUrl;
      if (state.activeMediaKey && state.activeMediaKey.indexOf('idb:') === 0 && !state.pendingFile && state.mode === 'upload') return '';
      if (state.activeImage && state.activeImage.indexOf('idb:') !== 0) {
        return MS.resolveRelativePath(state.activeImage, true);
      }
      return '';
    }

    function hasActiveVisual() {
      if (state.removed) return false;
      return Boolean(state.pendingPreviewUrl || state.activeMediaKey || state.activeImage);
    }

    function isValidUrlOrPath(val) {
      return /^(https?:\/\/|image\/|\.\.\/image\/|\/image\/|data:image\/)/i.test(val);
    }

    function render() {
      var hasImg = hasActiveVisual();
      var previewSrc = getCurrentPreviewSrc();
      var isLocalPending = Boolean(state.pendingFile);
      var isStoredTemp = !isLocalPending && Boolean(state.activeMediaKey && state.activeMediaKey.indexOf('idb:') === 0 && (state.mode === 'upload' || !state.activeImage || state.activeImage.indexOf('idb:') === 0));
      var pathDisplay = state.removed
        ? ''
        : (state.mode === 'url'
          ? (state.activeImage && state.activeImage.indexOf('idb:') !== 0 ? state.activeImage : '')
          : (state.activeTargetPath || (state.activeImage && state.activeImage.indexOf('idb:') !== 0 ? state.activeImage : '') || ''));

      var urlInputVal = state.removed
        ? ''
        : (state.activeImage && state.activeImage.indexOf('idb:') !== 0 ? state.activeImage : (state.activeTargetPath || ''));

      var canRestoreOrig = Boolean((state.origImage || state.origMediaKey) && (state.removed || state.pendingFile || state.activeImage !== state.origImage));

      hostEl.innerHTML =
        '<div class="adm-uploader">' +
          '<div class="adm-uploader__top">' +
                '<div class="adm-uploader__modes" role="group" aria-label="Nguồn hình ảnh">' +
                  '<button type="button" class="adm-uploader__mode-btn ' + (state.mode === 'upload' ? 'is-active' : '') + '" data-up-mode="upload">Tải ảnh lên (Upload)</button>' +
                  '<button type="button" class="adm-uploader__mode-btn ' + (state.mode === 'url' ? 'is-active' : '') + '" data-up-mode="url">Lấy đường dẫn (URL)</button>' +
                '</div>' +
                (folderOptions.length
                ? '<div class="adm-uploader__folder">' +
                  '<label for="' + uid + 'folder">Thư mục đích:</label>' +
                  '<select id="' + uid + 'folder" class="adm-select" data-up-el="folder" style="width:auto;padding:5px 10px;font-size:0.78rem;">' +
                    folderOptions.map(function (fo) {
                      return '<option value="' + UI.esc(fo.value) + '"' + (state.folder === fo.value ? ' selected' : '') + '>' + UI.esc(fo.label) + '</option>';
                    }).join('') +
                  '</select>' +
                '</div>'
                : '') +
          '</div>' +

          (state.errorMsg ? '<div class="adm-alert adm-alert--danger" role="alert" style="margin-bottom:12px;">' + UI.esc(state.errorMsg) + '</div>' : '') +

          (state.uploading
            ? '<div class="adm-upload-progress" style="margin-bottom:12px;padding:10px 12px;border-radius:10px;background:#EFF6FF;border:1px solid #BFDBFE;">' +
                '<div style="display:flex;justify-content:space-between;font-size:0.8rem;font-weight:600;color:#1E40AF;margin-bottom:6px;">' +
                  '<span>Đang tải hình ảnh lên máy chủ CASIC...</span>' +
                  '<span data-up-el="pct">' + state.uploadProgress + '%</span>' +
                '</div>' +
                '<div style="height:6px;background:#DBEAFE;border-radius:999px;overflow:hidden;">' +
                  '<div data-up-el="bar" style="height:100%;width:' + state.uploadProgress + '%;background:#1565C0;transition:width 0.15s ease;"></div>' +
                '</div>' +
              '</div>'
            : '') +

          '<input type="file" id="' + uid + 'file" data-up-el="file" accept=".jpg,.jpeg,.png,.webp,.svg,image/jpeg,image/png,image/webp,image/svg+xml"' + (allowMultiple ? ' multiple' : '') + ' hidden>' +

          (state.mode === 'upload'
            ? '<div class="adm-upload-dropzone' + (hasImg ? ' has-preview' : '') + '" data-up-el="dropzone" tabindex="0" role="button" aria-label="Kéo thả hoặc nhấn để tải ' + UI.esc(entityLabel) + '">' +
                '<div class="adm-upload-dropzone__ico" aria-hidden="true">' +
                  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>' +
                '</div>' +
                '<div class="adm-upload-dropzone__text">' +
                  '<strong>Kéo thả hình ảnh vào đây hoặc nhấn chọn từ máy tính</strong>' +
                  '<span>Hỗ trợ JPG, JPEG, PNG, WEBP, SVG an toàn • tối đa 10MB</span>' +
                '</div>' +
                '<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" data-up-el="pick">Chọn hình ảnh</button>' +
              '</div>'
            : '<div class="adm-field" style="margin-bottom:12px;">' +
                '<label class="adm-label" for="' + uid + 'url">Nhập đường dẫn dự án hoặc URL hình ảnh bên ngoài</label>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                  '<input type="text" class="adm-input" id="' + uid + 'url" data-up-el="url" style="flex:1;min-width:220px;" placeholder="https://... hoặc image/' + UI.esc(baseDir) + '/ten-hinh-anh.jpg" value="' + UI.esc(urlInputVal) + '">' +
                  '<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" data-up-el="applyUrl">Xem trước ảnh</button>' +
                '</div>' +
                '<span class="adm-field-hint">Hỗ trợ URL ảnh công khai (https://...) hoặc ảnh có sẵn trong dự án (ví dụ: image/hubs/05-casic-complex.png). Ảnh xem trước tự cập nhật ngay sau khi nhập.</span>' +
              '</div>') +

          (hasImg
            ? '<div class="adm-upload-preview" data-up-el="preview">' +
                '<div class="adm-upload-preview__media">' +
                  '<img data-up-el="previewImg" src="' + UI.esc(previewSrc || '../' + MS.DEFAULT_PLACEHOLDER) + '"' +
                    (isStoredTemp ? (' data-media-key="' + UI.esc(state.activeMediaKey) + '"') : '') +
                    ' alt="Xem trước ' + UI.esc(entityLabel) + '">' +
                '</div>' +
                '<div class="adm-upload-preview__meta">' +
                  '<div class="adm-upload-preview__file">' +
                    '<strong>' + UI.esc(state.activeFileName || ('Xem trước ' + entityLabel)) + '</strong>' +
                    '<span data-up-el="dims">' +
                      (state.activeFileSize > 0 ? ('Dung lượng: ' + UI.esc(MS.formatBytes(state.activeFileSize))) : 'Tệp trong dự án / Liên kết URL') +
                    '</span>' +
                  '</div>' +
                  '<div class="adm-upload-preview__actions">' +
                    (state.mode === 'upload'
                      ? '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-up-el="change">Thay đổi ảnh</button>'
                      : '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-up-mode="upload">Tải ảnh từ máy</button>') +
                    (canRestoreOrig
                      ? '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-up-el="restore">Giữ ảnh gốc</button>'
                      : '') +
                    '<button type="button" class="adm-btn adm-btn--danger-outline adm-btn--sm" data-up-el="remove">Xóa ảnh</button>' +
                  '</div>' +
                '</div>' +
              '</div>'
            : '<div class="adm-upload-empty-note">Chưa có ' + UI.esc(entityLabel) + ' được chọn. Hãy tải ảnh lên từ máy tính.</div>') +
        '</div>';

      bindEvents();

      if (isStoredTemp) {
        MS.hydrateImages(hostEl);
      }

      var previewImg = hostEl.querySelector('[data-up-el="previewImg"]');
      var dimsEl = hostEl.querySelector('[data-up-el="dims"]');
      if (previewImg && dimsEl) {
        previewImg.addEventListener('load', function () {
          if (previewImg.naturalWidth > 0 && previewImg.naturalHeight > 0) {
            var base = state.activeFileSize > 0 ? ('Dung lượng: ' + MS.formatBytes(state.activeFileSize) + ' • ') : '';
            dimsEl.textContent = base + 'Kích thước: ' + previewImg.naturalWidth + ' × ' + previewImg.naturalHeight + ' px';
          }
        });
        previewImg.addEventListener('error', function () {
          if (state.mode === 'url' && state.activeImage) {
            state.errorMsg = 'Không tải được hình ảnh từ đường dẫn/URL đã nhập. Vui lòng kiểm tra lại liên kết.';
            render();
          }
        });
      }
    }

    function handleSelectedFile(file) {
      if (!file) return;
      state.errorMsg = '';
      var check = MS.validateImageFile(file);
      if (!check.ok) {
        state.errorMsg = check.message;
        render();
        return;
      }
      if (!MS || typeof MS.uploadToServer !== 'function') {
        state.errorMsg = 'Phiên bản trình duyệt đang lưu cache cũ của media-store.js. Vui lòng nhấn Ctrl+F5 để tải lại trang.';
        render();
        if (UI && typeof UI.toast === 'function') UI.toast(state.errorMsg, 'danger');
        return;
      }
      revokePendingUrl();
      state.pendingFile = file;
      try {
        state.pendingPreviewUrl = URL.createObjectURL(file);
      } catch (_) {
        state.pendingPreviewUrl = '';
      }
      state.removed = false;
      state.activeFileName = file.name;
      state.activeFileSize = file.size;
      state.uploading = true;
      state.uploadProgress = 5;
      render();

      var p = MS.uploadToServer([file], {
        titleHint: getTitleHint(),
        category: baseDir === 'news/featured' || baseDir === 'news' ? 'Tin tức' : 'Hệ thống',
        folder: state.folder || baseDir,
        onProgress: function (pct) {
          state.uploadProgress = pct;
          var pctEl = hostEl.querySelector('[data-up-el="pct"]');
          var barEl = hostEl.querySelector('[data-up-el="bar"]');
          if (pctEl) pctEl.textContent = pct + '%';
          if (barEl) barEl.style.width = pct + '%';
        }
      }).then(function (files) {
        var saved = files[0];
        revokePendingUrl();
        state.pendingFile = null;
        state.uploading = false;
        state.uploadProgress = 100;
        state.uploadPromise = null;
        state.removed = false;
        state.activeImage = saved.url;
        state.activeMediaKey = '';
        state.activeTargetPath = saved.url;
        state.activeFileName = saved.fileName || file.name;
        state.activeFileSize = saved.sizeBytes || file.size;
        state.origMeta = {
          id: saved.id,
          fileName: saved.fileName,
          fileSize: saved.sizeBytes,
          mimeType: saved.mimeType,
          dimensions: saved.dimensions,
          targetPath: saved.url,
          storageMode: 'server_disk',
          backendSaved: true,
          serverStored: true
        };
        if (global.CASIC_ADMIN_DATA && typeof global.CASIC_ADMIN_DATA.registerMediaAsset === 'function') {
          global.CASIC_ADMIN_DATA.registerMediaAsset({
            id: saved.id,
            title: saved.title || file.name.replace(/\.[^.]+$/, ''),
            fileName: saved.fileName,
            url: saved.url,
            imageMediaKey: '',
            category: saved.category || 'Tin tức',
            format: saved.format || 'JPG',
            sizeBytes: saved.sizeBytes || file.size,
            dimensions: saved.dimensions || '—',
            uploadedAt: saved.uploadedAt,
            serverStored: true
          });
        }
        render();
        if (UI && typeof UI.toast === 'function') {
          UI.toast('Đã tải hình ảnh lên máy chủ CASIC thành công (' + saved.url + ').', 'success');
        }
        return saved;
      }).catch(function (err) {
        state.uploading = false;
        state.uploadProgress = 0;
        state.uploadPromise = null;
        state.errorMsg = (err && err.message) || 'Không thể tải hình ảnh lên máy chủ.';
        render();
        if (UI && typeof UI.toast === 'function') {
          UI.toast(state.errorMsg, 'danger');
        }
        throw err;
      });
      state.uploadPromise = p;
      p.catch(function () {});
    }

    function handleSelectedFiles(files) {
      if (!allowMultiple) return handleSelectedFile(files[0]);
      var list = Array.prototype.slice.call(files || []);
      if (!list.length) return;
      var invalid = list.map(function (file) { return MS.validateImageFile(file); }).find(function (check) { return !check.ok; });
      if (invalid) {
        state.errorMsg = invalid.message;
        render();
        return;
      }
      state.errorMsg = '';
      state.removed = false;
      state.uploading = true;
      state.uploadProgress = 5;
      render();
      MS.uploadToServer(list, {
        titleHint: getTitleHint(),
        category: baseDir.indexOf('news') === 0 ? 'Tin tức' : 'Hệ thống',
        folder: state.folder || baseDir,
        onProgress: function (pct) {
          state.uploadProgress = pct;
          var pctEl = hostEl.querySelector('[data-up-el="pct"]');
          var barEl = hostEl.querySelector('[data-up-el="bar"]');
          if (pctEl) pctEl.textContent = pct + '%';
          if (barEl) barEl.style.width = pct + '%';
        }
      }).then(function (savedFiles) {
        state.uploading = false;
        state.uploadPromise = null;
        state.gallery = savedFiles.map(function (saved) {
          return {
            src: saved.url,
            url: saved.url,
            fileName: saved.fileName,
            sizeBytes: saved.sizeBytes,
            serverStored: true
          };
        });
        state.activeImage = state.gallery[0] ? state.gallery[0].url : '';
        state.activeTargetPath = state.activeImage;
        state.activeFileName = state.gallery.length + ' hình ảnh đã tải lên';
        state.activeFileSize = state.gallery.reduce(function (sum, item) { return sum + (item.sizeBytes || 0); }, 0);
        render();
        if (UI && typeof UI.toast === 'function') UI.toast('Đã tải ' + state.gallery.length + ' hình ảnh lên máy chủ.', 'success');
      }).catch(function (err) {
        state.uploading = false;
        state.uploadPromise = null;
        state.errorMsg = (err && err.message) || 'Không thể tải nhiều hình ảnh.';
        render();
        if (UI && typeof UI.toast === 'function') UI.toast(state.errorMsg, 'danger');
      });
    }

    function applyUrlValue(rawVal, silentInvalid) {
      var val = String(rawVal || '').trim();
      state.errorMsg = '';
      if (!val) {
        state.removed = true;
        state.activeImage = '';
        state.activeMediaKey = '';
        state.activeTargetPath = '';
        revokePendingUrl();
        state.pendingFile = null;
        render();
        return;
      }
      if (!isValidUrlOrPath(val)) {
        if (!silentInvalid) {
          state.errorMsg = 'URL phải bắt đầu bằng https://, http:// hoặc đường dẫn hợp lệ trong thư mục image/.';
          render();
        }
        return;
      }
      revokePendingUrl();
      state.pendingFile = null;
      state.removed = false;
      state.activeMediaKey = '';
      state.activeImage = val;
      state.activeTargetPath = val;
      state.activeFileName = val.split('/').pop() || 'Ảnh từ URL';
      state.activeFileSize = 0;
      render();
    }

    function bindEvents() {
      var fileInput = hostEl.querySelector('[data-up-el="file"]');
      var dropzone = hostEl.querySelector('[data-up-el="dropzone"]');
      var pickBtn = hostEl.querySelector('[data-up-el="pick"]');
      var changeBtn = hostEl.querySelector('[data-up-el="change"]');
      var removeBtn = hostEl.querySelector('[data-up-el="remove"]');
      var restoreBtn = hostEl.querySelector('[data-up-el="restore"]');
      var folderSel = hostEl.querySelector('[data-up-el="folder"]');
      var urlIn = hostEl.querySelector('[data-up-el="url"]');
      var applyUrlBtn = hostEl.querySelector('[data-up-el="applyUrl"]');

      hostEl.querySelectorAll('[data-up-mode]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var nextMode = btn.getAttribute('data-up-mode');
          if (nextMode === state.mode) return;
          state.mode = nextMode;
          state.errorMsg = '';
          render();
          if (nextMode === 'url') {
            var nextUrlIn = hostEl.querySelector('[data-up-el="url"]');
            if (nextUrlIn) nextUrlIn.focus();
          }
        });
      });

      if (folderSel) {
        folderSel.addEventListener('change', function () {
          state.folder = folderSel.value;
          if (state.pendingFile) {
            state.activeTargetPath = MS.buildNormalizedTargetPath(state.pendingFile.name, getTitleHint(), state.folder, baseDir);
            render();
          }
        });
      }

      if (fileInput) {
        fileInput.addEventListener('change', function (e) {
          e.preventDefault();
          e.stopPropagation();
          if (fileInput.files && fileInput.files[0]) {
            if (allowMultiple) handleSelectedFiles(fileInput.files);
            else handleSelectedFile(fileInput.files[0]);
          }
          fileInput.value = '';
        });
      }

      if (pickBtn && fileInput) {
        pickBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          fileInput.click();
        });
      }

      if (changeBtn && fileInput) {
        changeBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          fileInput.click();
        });
      }

      if (dropzone && fileInput) {
        dropzone.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          fileInput.click();
        });
        dropzone.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInput.click();
          }
        });
        ['dragenter', 'dragover'].forEach(function (evtName) {
          dropzone.addEventListener(evtName, function (e) {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.add('is-dragover');
          });
        });
        ['dragleave', 'drop'].forEach(function (evtName) {
          dropzone.addEventListener(evtName, function (e) {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.remove('is-dragover');
          });
        });
        dropzone.addEventListener('drop', function (e) {
          var files = e.dataTransfer && e.dataTransfer.files;
          if (files && files[0]) {
            if (allowMultiple) handleSelectedFiles(files);
            else handleSelectedFile(files[0]);
          }
        });
      }

      if (applyUrlBtn && urlIn) {
        applyUrlBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          applyUrlValue(urlIn.value, false);
        });
        urlIn.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            applyUrlValue(urlIn.value, false);
          }
        });
        urlIn.addEventListener('input', function () {
          if (urlDebounceTimer) clearTimeout(urlDebounceTimer);
          var typed = urlIn.value.trim();
          if (typed && isValidUrlOrPath(typed)) {
            urlDebounceTimer = setTimeout(function () {
              // Update preview smoothly without stealing focus/caret
              var caretStart = urlIn.selectionStart;
              var caretEnd = urlIn.selectionEnd;
              applyUrlValue(typed, true);
              var reUrlIn = hostEl.querySelector('[data-up-el="url"]');
              if (reUrlIn) {
                reUrlIn.focus();
                try { reUrlIn.setSelectionRange(caretStart, caretEnd); } catch (_) {}
              }
            }, 450);
          }
        });
      }

      if (removeBtn) {
        removeBtn.addEventListener('click', function () {
          revokePendingUrl();
          state.pendingFile = null;
          state.removed = true;
          state.activeImage = '';
          state.activeMediaKey = '';
          state.activeTargetPath = '';
          state.activeFileName = '';
          state.activeFileSize = 0;
          state.errorMsg = '';
          render();
        });
      }

      if (restoreBtn) {
        restoreBtn.addEventListener('click', function () {
          revokePendingUrl();
          state.pendingFile = null;
          state.removed = false;
          state.activeImage = state.origImage;
          state.activeMediaKey = state.origMediaKey;
          state.activeTargetPath = (state.origMeta && state.origMeta.targetPath) || (state.origImage && state.origImage.indexOf('idb:') !== 0 ? state.origImage : '');
          state.activeFileName = (state.origMeta && state.origMeta.fileName) || (state.origImage && state.origImage.indexOf('idb:') !== 0 ? state.origImage.split('/').pop() : '');
          state.activeFileSize = (state.origMeta && state.origMeta.fileSize) || 0;
          state.errorMsg = '';
          render();
        });
      }
    }

    function commit() {
      if (state.uploadPromise) {
        return state.uploadPromise.then(function () {
          return commit();
        });
      }
      if (state.errorMsg) {
        return Promise.reject(new Error(state.errorMsg));
      }

      if (state.removed) {
        return Promise.resolve({
          image: '',
          imageMediaKey: '',
          imageTargetPath: '',
          imageMeta: null,
          images: []
        });
      }

      return Promise.resolve({
        image: state.activeImage,
        imageMediaKey: state.activeMediaKey,
        imageTargetPath: state.activeTargetPath,
        imageMeta: state.origMeta,
        images: state.gallery.slice()
      });
    }

    render();

    return {
      commit: commit,
      handleSelectedFile: handleSelectedFile,
      getState: function () { return Object.assign({}, state); }
    };
  }

  global.CASIC_ADMIN_IMAGE_UPLOADER = {
    mount: mount
  };
})(window);
