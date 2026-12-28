/* ============================================================================
   CASIC ADMIN — UNIFIED IMAGE UPLOADER COMPONENT (CASICImageUploader)
   File: admin/components/image-uploader.js
   Exports:
     - window.CASICImageUploader.mount(hostEl, options)
     - window.CASIC_ADMIN_IMAGE_UPLOADER.mount(hostEl, options) (backward alias)
   Guarantees:
     - Zero page reload (all buttons type="button", strict stopPropagation/preventDefault)
     - Allows re-selecting the exact same file (resets fileInput.value before & after)
     - 6 explicit states: empty | validating | selected | uploading | success | error (+ Retry)
     - Preserves existing image & all form fields if a replacement upload fails
     - Integrates directly with CASIC_MEDIA_PICKER (Media Library)
     - Portable relative URLs (uploads/media/...), never stores localhost or blob: URLs
   ============================================================================ */

(function (global) {
  'use strict';

  var instanceSeq = 0;

  var FOLDER_BY_BASE = {
    'news/featured': 'images/news',
    news: 'images/news',
    events: 'images/events',
    hubs: 'images/hubs',
    rooms: 'images/hubs',
    partners: 'images/partners',
    staff: 'images/hubs',
    banners: 'images/banners',
    solutions: 'images/products',
    notifications: 'images/news',
    media: 'images/news'
  };

  function getFormatFromName(name) {
    var m = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    if (!m) return 'JPG';
    return m[1] === 'jpeg' ? 'JPG' : m[1].toUpperCase();
  }

  function extractDimensionsFromFile(file) {
    return new Promise(function (resolve) {
      var u = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || 0;
        var h = img.naturalHeight || 0;
        URL.revokeObjectURL(u);
        resolve({ width: w, height: h, label: w && h ? (w + ' × ' + h + ' px') : '—' });
      };
      img.onerror = function () {
        URL.revokeObjectURL(u);
        resolve({ width: 0, height: 0, label: '—' });
      };
      img.src = u;
    });
  }

  function mount(hostEl, opts) {
    if (!hostEl) return null;
    var UI = global.CASIC_ADMIN_UI;
    var MS = global.CASIC_MEDIA_STORE;
    var o = opts || {};
    var uid = 'casicUp' + (++instanceSeq) + '_';

    var initialImage = String(o.initialImage || '').trim();
    var initialMediaKey = String(o.initialMediaKey || '').trim();
    var initialMeta = o.initialMeta || null;
    var baseDir = String(o.baseDir || 'events').trim() || 'events';
    var targetFolder = String(o.folder || FOLDER_BY_BASE[baseDir] || 'images/news').replace(/^\/+|\/+$/g, '');
    if (targetFolder.indexOf('image/') === 0) targetFolder = 'images/' + targetFolder.slice(6).replace(/\/+$/, '');
    var allowMultiple = Boolean(o.multiple);
    var showMetaDetails = Boolean(o.showMetaDetails);
    var enableAltCaption = Boolean(o.enableAltCaption);
    var hideLibraryBtn = Boolean(o.hideLibraryBtn);
    var entityLabel = String(o.entityLabel || o.label || 'hình ảnh').trim();
    var moduleName = String(o.moduleName || baseDir).trim();
    var recommendedSize = String(o.recommendedSize || '').trim();
    var aspectRatio = String(o.aspectRatio || '').trim();
    var maxSizeMB = Number(o.maxSizeMB) > 0 ? Number(o.maxSizeMB) : 25;
    var allowedExt = Array.isArray(o.allowedExt) && o.allowedExt.length ? o.allowedExt : ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'];
    var acceptAttr = allowedExt.map(function (e) { return '.' + e; }).join(',') + ',image/jpeg,image/png,image/webp,image/gif,image/svg+xml';

    var hasInit = Boolean(initialImage || initialMediaKey);
    var state = {
      phase: hasInit ? 'success' : 'empty', // empty | validating | selected | uploading | success | error
      origImage: initialImage,
      origMediaKey: initialMediaKey,
      origMeta: initialMeta,
      activeImage: initialImage,
      activeMediaKey: initialMediaKey,
      activeTargetPath: (initialMeta && initialMeta.targetPath) || (initialImage && initialImage.indexOf('idb:') !== 0 ? initialImage : ''),
      activeFileName: (initialMeta && (initialMeta.fileName || initialMeta.originalName)) || (initialImage && initialImage.indexOf('idb:') !== 0 ? initialImage.split('/').pop() : ''),
      activeFormat: (initialMeta && initialMeta.format) || getFormatFromName(initialImage),
      activeFileSize: (initialMeta && initialMeta.fileSize) || 0,
      activeDims: (initialMeta && initialMeta.dimensions) || '',
      activeAlt: String(o.initialAlt || (initialMeta && initialMeta.alt) || ''),
      activeCaption: String(o.initialCaption || (initialMeta && initialMeta.caption) || ''),
      serverStored: initialMeta ? Boolean(initialMeta.serverStored !== false && initialMeta.backendSaved !== false) : (Boolean(initialImage) && initialImage.indexOf('idb:') !== 0),
      tempPreviewUrl: '',
      lastFailedFiles: null,
      uploadProgress: 0,
      uploadPromise: null,
      removed: false,
      errorMsg: '',
      gallery: Array.isArray(o.initialGallery) ? o.initialGallery.slice() : []
    };

    function getTitleHint() {
      return typeof o.getTitleHint === 'function' ? o.getTitleHint() : '';
    }

    function revokeTempPreview() {
      if (state.tempPreviewUrl) {
        try { URL.revokeObjectURL(state.tempPreviewUrl); } catch (_) {}
        state.tempPreviewUrl = '';
      }
    }

    function hasActiveVisual() {
      if (state.removed) return false;
      return Boolean(state.tempPreviewUrl || state.activeMediaKey || state.activeImage);
    }

    function getPreviewSrc() {
      if (state.removed) return '';
      if (state.tempPreviewUrl) return state.tempPreviewUrl;
      if (state.activeMediaKey && state.activeMediaKey.indexOf('idb:') === 0) return '';
      if (state.activeImage && state.activeImage.indexOf('idb:') !== 0) {
        return MS ? MS.resolveRelativePath(state.activeImage, true) : ('../' + state.activeImage.replace(/^(\.\.\/)+/, ''));
      }
      return '';
    }

    function validateClientFile(file) {
      if (!file) return { ok: false, message: 'Không có tệp nào được chọn.' };
      var m = String(file.name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
      var ext = m ? m[1] : '';
      if (allowedExt.indexOf(ext) === -1) {
        return { ok: false, message: 'Định dạng "' + file.name + '" không được hỗ trợ. Chỉ chấp nhận ' + allowedExt.join(', ').toUpperCase() + '.' };
      }
      if (file.size <= 0) return { ok: false, message: 'Tệp "' + file.name + '" bị rỗng (0 byte).' };
      if (file.size > maxSizeMB * 1024 * 1024) {
        return { ok: false, message: 'Dung lượng "' + file.name + '" (' + (MS ? MS.formatBytes(file.size) : (file.size + ' B')) + ') vượt quá giới hạn ' + maxSizeMB + 'MB.' };
      }
      return { ok: true, format: ext === 'jpeg' ? 'JPG' : ext.toUpperCase() };
    }

    function buildStatusBadge() {
      if (state.phase === 'validating') return '<span class="adm-badge adm-badge--info">Đang kiểm tra tệp...</span>';
      if (state.phase === 'uploading') return '<span class="adm-badge adm-badge--pending">Đang tải lên hệ thống (' + state.uploadProgress + '%)</span>';
      if (state.phase === 'error') return '<span class="adm-badge adm-badge--rejected">Upload thất bại</span>';
      if (state.phase === 'success' && hasActiveVisual()) {
        if (!state.serverStored && state.activeMediaKey) {
          return '<span class="adm-badge adm-badge--teal">Đã lưu tạm trình duyệt (IndexedDB)</span>';
        }
        return '<span class="adm-badge adm-badge--confirmed">Ảnh xem trước hợp lệ (Dự án / Máy chủ)</span>';
      }
      return '';
    }

    function render() {
      var hasImg = hasActiveVisual();
      var previewSrc = getPreviewSrc();
      var isStoredIdb = Boolean(!state.tempPreviewUrl && state.activeMediaKey && state.activeMediaKey.indexOf('idb:') === 0);
      var pathDisplay = state.removed ? '' : (state.activeTargetPath || (state.activeImage && state.activeImage.indexOf('idb:') !== 0 ? state.activeImage : ''));
      var canRestoreOrig = Boolean((state.origImage || state.origMediaKey) && (state.removed || state.activeImage !== state.origImage));
      var badgeHtml = buildStatusBadge();
      var mediaStyle = aspectRatio ? (' style="aspect-ratio:' + UI.esc(aspectRatio) + ';"') : '';

      var refNoticeHtml = '';
      if (hasImg && global.CASIC_MEDIA_PICKER && typeof global.CASIC_MEDIA_PICKER.findReferences === 'function' && global.CASIC_ADMIN_DATA) {
        var refs = global.CASIC_MEDIA_PICKER.findReferences(global.CASIC_ADMIN_DATA.getDb(), { url: state.activeImage, imageMediaKey: state.activeMediaKey });
        if (refs.length > 1) {
          refNoticeHtml = '<div style="font-size:0.74rem;color:#92400E;background:#FFFBEB;border:1px solid #FDE68A;border-radius:8px;padding:6px 9px;margin-top:6px;">Ảnh này đang được dùng chung tại <strong>' + refs.length + '</strong> vị trí (xóa tại đây chỉ gỡ khỏi biểu mẫu hiện tại, không làm mất ảnh ở trang khác).</div>';
        }
      }

      hostEl.innerHTML =
        '<div class="adm-uploader" data-phase="' + UI.esc(state.phase) + '">' +
          (state.errorMsg
            ? '<div class="adm-alert adm-alert--danger" role="alert" style="margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
                '<span>' + UI.esc(state.errorMsg) + '</span>' +
                (state.lastFailedFiles ? '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-up-el="retry">Thử lại</button>' : '') +
              '</div>'
            : '') +

          (state.phase === 'uploading' || state.phase === 'validating'
            ? '<div class="adm-upload-progress" style="margin-bottom:12px;padding:10px 12px;border-radius:10px;background:#EFF6FF;border:1px solid #BFDBFE;">' +
                '<div style="display:flex;justify-content:space-between;font-size:0.8rem;font-weight:600;color:#1E40AF;margin-bottom:6px;">' +
                  '<span>' + (state.phase === 'validating' ? 'Đang kiểm tra định dạng &amp; dung lượng...' : 'Đang tải hình ảnh lên hệ thống CASIC...') + '</span>' +
                  '<span data-up-el="pct">' + state.uploadProgress + '%</span>' +
                '</div>' +
                '<div style="height:6px;background:#DBEAFE;border-radius:999px;overflow:hidden;">' +
                  '<div data-up-el="bar" style="height:100%;width:' + state.uploadProgress + '%;background:#1565C0;transition:width 0.15s ease;"></div>' +
                '</div>' +
              '</div>'
            : '') +

          '<input type="file" id="' + uid + 'file" data-up-el="file" accept="' + UI.esc(acceptAttr) + '"' + (allowMultiple ? ' multiple' : '') + ' hidden>' +

          '<div class="adm-upload-dropzone' + (hasImg ? ' has-preview' : '') + '" data-up-el="dropzone" tabindex="0" role="button" aria-label="Kéo thả hoặc nhấn để tải ' + UI.esc(entityLabel) + '">' +
            '<div class="adm-upload-dropzone__ico" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>' +
            '</div>' +
            '<div class="adm-upload-dropzone__text">' +
              '<strong>Kéo thả hình ảnh vào đây hoặc nhấn chọn từ máy tính</strong>' +
              '<span>Hỗ trợ JPG, JPEG, PNG, WEBP' + (recommendedSize ? (' • Đề xuất ' + UI.esc(recommendedSize)) : '') + '</span>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">' +
              '<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" data-up-el="pick">Chọn hình ảnh</button>' +
              (!hideLibraryBtn ? '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-up-el="pickLib">Chọn từ thư viện</button>' : '') +
            '</div>' +
          '</div>' +

          (hasImg
            ? '<div class="adm-upload-preview" data-up-el="preview">' +
                '<div class="adm-upload-preview__media"' + mediaStyle + '>' +
                  '<img data-up-el="previewImg" src="' + UI.esc(previewSrc || '../' + (MS ? MS.DEFAULT_PLACEHOLDER : 'image/hubs/05-casic-complex.png')) + '"' +
                    (isStoredIdb ? (' data-media-key="' + UI.esc(state.activeMediaKey) + '"') : '') +
                    ' alt="' + UI.esc(state.activeAlt || ('Xem trước ' + entityLabel)) + '">' +
                '</div>' +
                '<div class="adm-upload-preview__meta">' +
                  ((showMetaDetails || state.phase === 'uploading' || state.phase === 'error') && badgeHtml ? '<div style="margin-bottom:4px;">' + badgeHtml + '</div>' : '') +
                  '<div class="adm-upload-preview__file">' +
                    '<strong>' + UI.esc(state.activeFileName || ('Xem trước ' + entityLabel)) + '</strong>' +
                    '<span data-up-el="dims">' +
                      [
                        state.activeFormat ? state.activeFormat : '',
                        state.activeFileSize > 0 ? ('Dung lượng: ' + (MS ? MS.formatBytes(state.activeFileSize) : (state.activeFileSize + ' B'))) : '',
                        state.activeDims ? ('Kích thước: ' + state.activeDims) : ''
                      ].filter(Boolean).join(' • ') +
                    '</span>' +
                  '</div>' +
                  refNoticeHtml +
                  '<div class="adm-upload-preview__actions">' +
                    '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-up-el="change">Thay đổi ảnh</button>' +
                    (canRestoreOrig ? '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-up-el="restore">Giữ ảnh gốc</button>' : '') +
                    '<button type="button" class="adm-btn adm-btn--danger-outline adm-btn--sm" data-up-el="remove">Xóa ảnh</button>' +
                  '</div>' +
                '</div>' +
              '</div>'
            : '<div class="adm-upload-empty-note">Chưa có ' + UI.esc(entityLabel) + ' được chọn. Hãy tải ảnh lên từ máy tính hoặc chọn từ Thư viện.</div>') +

          (enableAltCaption && hasImg
            ? '<div class="adm-form-grid" style="margin-top:10px;gap:10px;">' +
                '<div class="adm-field"><label class="adm-label">Văn bản thay thế (ALT)</label><input type="text" class="adm-input" data-up-el="alt" placeholder="Mô tả ảnh cho SEO..." value="' + UI.esc(state.activeAlt) + '"></div>' +
                '<div class="adm-field"><label class="adm-label">Chú thích ảnh</label><input type="text" class="adm-input" data-up-el="caption" placeholder="Chú thích hiển thị dưới ảnh..." value="' + UI.esc(state.activeCaption) + '"></div>' +
              '</div>'
            : '') +

          (showMetaDetails && hasImg
            ? '<div class="adm-field" style="margin-top:12px;">' +
                '<label class="adm-label" for="' + uid + 'autoPath">Đường dẫn ảnh đang áp dụng</label>' +
                '<input type="text" class="adm-input" id="' + uid + 'autoPath" readonly value="' + UI.esc(pathDisplay) + '" placeholder="Tự động cập nhật sau khi chọn ảnh..." style="background:var(--adm-surface-alt);color:var(--adm-navy);font-family:monospace;font-size:0.8rem;">' +
                '<span class="adm-field-hint">Tự động chuẩn hóa đường dẫn tương đối ổn định (tương thích hoàn toàn khi triển khai hosting).</span>' +
              '</div>'
            : '') +
        '</div>';

      bindEvents();

      if (isStoredIdb && MS && typeof MS.hydrateImages === 'function') {
        MS.hydrateImages(hostEl);
      }

      var previewImg = hostEl.querySelector('[data-up-el="previewImg"]');
      var dimsEl = hostEl.querySelector('[data-up-el="dims"]');
      if (previewImg && dimsEl) {
        previewImg.addEventListener('load', function () {
          if (previewImg.naturalWidth > 0 && previewImg.naturalHeight > 0 && !state.activeDims) {
            state.activeDims = previewImg.naturalWidth + ' × ' + previewImg.naturalHeight + ' px';
            var parts = [];
            if (state.activeFormat) parts.push(state.activeFormat);
            if (state.activeFileSize > 0) parts.push('Dung lượng: ' + (MS ? MS.formatBytes(state.activeFileSize) : state.activeFileSize));
            parts.push('Kích thước: ' + state.activeDims);
            dimsEl.textContent = parts.join(' • ');
          }
        });
      }
    }

    function processFiles(fileList) {
      var files = Array.from(fileList || []);
      if (!files.length) return;
      var listToUpload = allowMultiple ? files : [files[0]];

      state.phase = 'validating';
      state.errorMsg = '';
      state.uploadProgress = 2;
      render();

      for (var i = 0; i < listToUpload.length; i++) {
        var chk = validateClientFile(listToUpload[i]);
        if (!chk.ok) {
          state.phase = 'error';
          state.errorMsg = chk.message;
          state.lastFailedFiles = null;
          render();
          if (UI && typeof UI.toast === 'function') UI.toast(chk.message, 'danger');
          return;
        }
      }

      if (!MS || typeof MS.uploadMediaToServer !== 'function') {
        state.phase = 'error';
        state.errorMsg = 'Chưa tải được module lưu trữ CASIC_MEDIA_STORE. Vui lòng nhấn Ctrl+F5.';
        state.lastFailedFiles = listToUpload;
        render();
        return;
      }

      // Temporary preview while uploading (revoked immediately on finish/fail)
      revokeTempPreview();
      state.tempPreviewUrl = URL.createObjectURL(listToUpload[0]);
      state.phase = 'uploading';
      state.uploadProgress = 8;
      state.lastFailedFiles = null;
      render();

      var uploaderFn = typeof MS.uploadMediaToServer === 'function' ? MS.uploadMediaToServer : MS.uploadToServer;
      var p = Promise.all(listToUpload.map(extractDimensionsFromFile)).then(function (dimsArr) {
        return uploaderFn(listToUpload, {
          titleHint: getTitleHint(),
          folder: targetFolder,
          category: moduleName,
          onProgress: function (pct) {
            state.uploadProgress = pct;
            var pctEl = hostEl.querySelector('[data-up-el="pct"]');
            var barEl = hostEl.querySelector('[data-up-el="bar"]');
            if (pctEl) pctEl.textContent = pct + '%';
            if (barEl) barEl.style.width = pct + '%';
          }
        }).then(function (savedList) {
          revokeTempPreview();
          var saved = savedList[0];
          var d0 = dimsArr[0] || { label: '' };
          state.phase = 'success';
          state.uploadProgress = 100;
          state.uploadPromise = null;
          state.removed = false;
          state.errorMsg = '';
          state.lastFailedFiles = null;
          state.activeImage = saved.url;
          state.activeMediaKey = saved.imageMediaKey || (String(saved.url || '').indexOf('idb:') === 0 ? saved.url : '');
          state.activeTargetPath = saved.url;
          state.activeFileName = saved.fileName || listToUpload[0].name;
          state.activeFormat = saved.format || getFormatFromName(listToUpload[0].name);
          state.activeFileSize = saved.sizeBytes || listToUpload[0].size;
          state.activeDims = (saved.dimensions && saved.dimensions !== '—') ? saved.dimensions : d0.label;
          state.serverStored = saved.serverStored !== false;
          state.origMeta = {
            id: saved.id,
            originalName: listToUpload[0].name,
            fileName: state.activeFileName,
            fileSize: state.activeFileSize,
            format: state.activeFormat,
            mimeType: saved.mimeType || listToUpload[0].type,
            dimensions: state.activeDims,
            targetPath: saved.url,
            moduleName: moduleName,
            uploadedAt: saved.uploadedAt || new Date().toISOString().slice(0, 10),
            storageMode: state.serverStored ? 'server_disk' : 'browser_indexeddb_temp',
            backendSaved: state.serverStored,
            serverStored: state.serverStored
          };

          if (allowMultiple) {
            savedList.forEach(function (sv, idx) {
              var di = dimsArr[idx] || { label: '' };
              state.gallery.push({
                id: sv.id,
                url: sv.url,
                mediaKey: sv.imageMediaKey || '',
                fileName: sv.fileName,
                dimensions: (sv.dimensions && sv.dimensions !== '—') ? sv.dimensions : di.label
              });
            });
          }

          if (global.CASIC_ADMIN_DATA && typeof global.CASIC_ADMIN_DATA.registerMediaAsset === 'function') {
            savedList.forEach(function (sv, idx) {
              var di = dimsArr[idx] || { label: '' };
              global.CASIC_ADMIN_DATA.registerMediaAsset({
                id: sv.id,
                title: sv.title || listToUpload[idx].name.replace(/\.[^.]+$/, ''),
                fileName: sv.fileName,
                originalName: listToUpload[idx].name,
                url: sv.url,
                imageMediaKey: sv.imageMediaKey || (String(sv.url || '').indexOf('idb:') === 0 ? sv.url : ''),
                mediaType: 'image',
                folder: sv.folder || targetFolder,
                category: moduleName,
                format: sv.format || getFormatFromName(listToUpload[idx].name),
                sizeBytes: sv.sizeBytes || listToUpload[idx].size,
                dimensions: (sv.dimensions && sv.dimensions !== '—') ? sv.dimensions : di.label,
                uploadedAt: sv.uploadedAt || new Date().toISOString().slice(0, 10),
                serverStored: sv.serverStored !== false
              });
            });
          }

          render();
          if (typeof o.onChange === 'function') o.onChange(getPublicResult());
          if (UI && typeof UI.toast === 'function') {
            UI.toast(
              state.serverStored
                ? ('Upload thành công ' + savedList.length + ' ảnh lên hệ thống CASIC.')
                : ('Đã lưu tạm ' + savedList.length + ' ảnh vào trình duyệt (IndexedDB).'),
              'success'
            );
          }
          return saved;
        });
      }).catch(function (err) {
        revokeTempPreview();
        state.phase = 'error';
        state.uploadProgress = 0;
        state.uploadPromise = null;
        state.lastFailedFiles = listToUpload;
        state.errorMsg = (err && err.message) || 'Upload hình ảnh thất bại. Vui lòng thử lại.';
        render();
        if (UI && typeof UI.toast === 'function') UI.toast(state.errorMsg, 'danger');
        throw err;
      });

      state.uploadPromise = p;
      p.catch(function () {});
    }

    function openFileDialog(fileInput) {
      if (!fileInput) return;
      fileInput.value = ''; // Always allow re-selecting the exact same image!
      fileInput.click();
    }

    function bindEvents() {
      var fileInput = hostEl.querySelector('[data-up-el="file"]');
      var dropzone = hostEl.querySelector('[data-up-el="dropzone"]');
      var pickBtn = hostEl.querySelector('[data-up-el="pick"]');
      var pickLibBtn = hostEl.querySelector('[data-up-el="pickLib"]');
      var changeBtn = hostEl.querySelector('[data-up-el="change"]');
      var removeBtn = hostEl.querySelector('[data-up-el="remove"]');
      var restoreBtn = hostEl.querySelector('[data-up-el="restore"]');
      var retryBtn = hostEl.querySelector('[data-up-el="retry"]');
      var altIn = hostEl.querySelector('[data-up-el="alt"]');
      var capIn = hostEl.querySelector('[data-up-el="caption"]');

      if (fileInput) {
        fileInput.addEventListener('click', function (e) { e.stopPropagation(); });
        fileInput.addEventListener('change', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var picked = fileInput.files ? Array.from(fileInput.files) : [];
          fileInput.value = '';
          if (picked.length) processFiles(picked);
        });
      }

      if (pickBtn && fileInput) {
        pickBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          openFileDialog(fileInput);
        });
      }

      if (changeBtn && fileInput) {
        changeBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          openFileDialog(fileInput);
        });
      }

      if (retryBtn) {
        retryBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          if (state.lastFailedFiles) processFiles(state.lastFailedFiles);
        });
      }

      if (pickLibBtn) {
        pickLibBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          if (!global.CASIC_MEDIA_PICKER || typeof global.CASIC_MEDIA_PICKER.open !== 'function') {
            if (UI && typeof UI.toast === 'function') UI.toast('Đang tải Thư viện đa phương tiện, vui lòng thử lại.', 'info');
            return;
          }
          global.CASIC_MEDIA_PICKER.open({
            type: 'image',
            lockType: true,
            multiple: false,
            title: 'Chọn ' + entityLabel + ' từ Thư viện Đa phương tiện',
            onSelect: function (med) {
              if (!med) return;
              revokeTempPreview();
              state.phase = 'success';
              state.removed = false;
              state.errorMsg = '';
              state.lastFailedFiles = null;
              state.activeImage = med.url || med.imageMediaKey || '';
              state.activeMediaKey = med.imageMediaKey || (String(med.url || '').indexOf('idb:') === 0 ? med.url : '');
              state.activeTargetPath = med.url || '';
              state.activeFileName = med.fileName || med.title || 'Ảnh từ thư viện';
              state.activeFormat = med.format || getFormatFromName(med.fileName || med.url);
              state.activeFileSize = Number(med.sizeBytes) || 0;
              state.activeDims = med.dimensions && med.dimensions !== '—' ? med.dimensions : '';
              state.activeAlt = med.alt || state.activeAlt;
              state.serverStored = med.serverStored !== false;
              state.origMeta = {
                id: med.id,
                fileName: state.activeFileName,
                fileSize: state.activeFileSize,
                format: state.activeFormat,
                dimensions: state.activeDims,
                targetPath: state.activeTargetPath,
                moduleName: moduleName,
                storageMode: state.serverStored ? 'server_disk' : 'browser_indexeddb_temp',
                backendSaved: state.serverStored,
                serverStored: state.serverStored
              };
              render();
              if (typeof o.onChange === 'function') o.onChange(getPublicResult());
              if (UI && typeof UI.toast === 'function') UI.toast('Đã chọn "' + (med.title || med.fileName) + '" từ Thư viện Đa phương tiện.', 'success');
            }
          });
        });
      }

      if (dropzone && fileInput) {
        dropzone.addEventListener('click', function (e) {
          if (e.target.closest('button')) return;
          e.preventDefault();
          e.stopPropagation();
          openFileDialog(fileInput);
        });
        dropzone.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFileDialog(fileInput);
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
          if (files && files.length) processFiles(files);
        });
      }

      if (removeBtn) {
        removeBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          revokeTempPreview();
          state.phase = 'empty';
          state.removed = true;
          state.activeImage = '';
          state.activeMediaKey = '';
          state.activeTargetPath = '';
          state.activeFileName = '';
          state.activeFileSize = 0;
          state.activeDims = '';
          state.errorMsg = '';
          state.lastFailedFiles = null;
          render();
          if (typeof o.onChange === 'function') o.onChange(getPublicResult());
        });
      }

      if (restoreBtn) {
        restoreBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          revokeTempPreview();
          state.phase = 'success';
          state.removed = false;
          state.activeImage = state.origImage;
          state.activeMediaKey = state.origMediaKey;
          state.activeTargetPath = (state.origMeta && state.origMeta.targetPath) || (state.origImage && state.origImage.indexOf('idb:') !== 0 ? state.origImage : '');
          state.activeFileName = (state.origMeta && state.origMeta.fileName) || (state.origImage && state.origImage.indexOf('idb:') !== 0 ? state.origImage.split('/').pop() : '');
          state.activeFileSize = (state.origMeta && state.origMeta.fileSize) || 0;
          state.activeDims = (state.origMeta && state.origMeta.dimensions) || '';
          state.errorMsg = '';
          state.lastFailedFiles = null;
          render();
          if (typeof o.onChange === 'function') o.onChange(getPublicResult());
        });
      }

      if (altIn) {
        altIn.addEventListener('input', function () { state.activeAlt = altIn.value; });
      }
      if (capIn) {
        capIn.addEventListener('input', function () { state.activeCaption = capIn.value; });
      }
    }

    function getPublicResult() {
      if (state.removed) {
        return { image: '', imageMediaKey: '', imageTargetPath: '', imageMeta: null, alt: '', caption: '', gallery: [] };
      }
      return {
        image: state.activeImage,
        imageMediaKey: state.activeMediaKey,
        imageTargetPath: state.activeTargetPath,
        imageMeta: state.origMeta,
        alt: state.activeAlt,
        caption: state.activeCaption,
        gallery: state.gallery.slice()
      };
    }

    function commit() {
      if (state.uploadPromise) {
        return state.uploadPromise.then(function () { return commit(); });
      }
      if (state.phase === 'error' && state.errorMsg && !hasActiveVisual()) {
        return Promise.reject(new Error(state.errorMsg));
      }
      return Promise.resolve(getPublicResult());
    }

    render();

    return {
      commit: commit,
      handleSelectedFile: function (f) { processFiles([f]); },
      handleSelectedFiles: processFiles,
      getState: function () { return Object.assign({}, state); }
    };
  }

  var api = { mount: mount };
  global.CASICImageUploader = api;
  global.CASIC_ADMIN_IMAGE_UPLOADER = api;
})(window);
