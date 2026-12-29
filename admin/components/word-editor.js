/* ============================================================================
   CASIC ADMIN — SHARED MICROSOFT WORD ONLINE STYLE EDITOR
   File: admin/components/word-editor.js
   Single reusable Rich Text Editor for ALL CASIC Admin content modules:
   - News, Notifications, Events, Facilities/Ecosystem, Partners, About/CMS
   Features:
   - 2-row Word Ribbon (Font, Size, B/I/U/S, Text Color, Highlight, Clear,
     Lists, Indent/Outdent, Align L/C/R/J, Line Height, H1/H2/H3/P/Quote,
     Link/Unlink, Image Upload + Media Library + Resize/Align/Alt/Caption,
     Table Insert + Row/Col Add/Delete, Video Embed, HR, Sub/Sup, HTML Source)
   - MS Word paste cleaner + client-side XSS sanitizer (note: server-side HTML
     sanitization is still required when connected to Backend/DB)
   - Periodic local draft autosave + Save Status + beforeunload unsaved guard
   - Built-in Responsive Preview (Desktop / Tablet / Mobile)
   ============================================================================ */

(function (global) {
  'use strict';

  var COLOR_PALETTE = [
    '#0B2A4A', '#1565C0', '#1E293B', '#475569', '#DC2626',
    '#EA580C', '#D97706', '#16A34A', '#0D9488', '#7C3AED',
    '#DB2777', '#000000', '#64748B', '#FFFFFF'
  ];

  var BG_PALETTE = [
    'transparent', '#FEF3C7', '#DBEAFE', '#DCFCE7', '#FCE7F3',
    '#F3E8FF', '#FFEDD5', '#F1F5F9', '#FEE2E2', '#CCFBF1'
  ];

  var FONTS = [
    { label: 'Mặc định (Inter)', val: 'Inter, sans-serif' },
    { label: 'Be Vietnam Pro', val: 'Be Vietnam Pro, sans-serif' },
    { label: 'Times New Roman', val: 'Times New Roman, serif' },
    { label: 'Arial', val: 'Arial, sans-serif' },
    { label: 'Georgia', val: 'Georgia, serif' },
    { label: 'Roboto', val: 'Roboto, sans-serif' }
  ];

  var SIZES = ['12px', '13px', '14px', '15px', '16px', '18px', '20px', '24px', '28px', '32px'];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function parseImgHashtags(raw) {
    var s = String(raw || '').trim();
    if (!s) return [];
    var parts = s.split(/[\s,;]+/).map(function (t) {
      var clean = t.trim().replace(/^#+/, '');
      return clean ? ('#' + clean) : '';
    }).filter(Boolean);
    var seen = {};
    return parts.filter(function (tag) {
      var k = tag.toLowerCase();
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    });
  }

  function renderImgHashtagsHtml(raw) {
    var tags = parseImgHashtags(raw);
    if (!tags.length) return '';
    return '<div class="cwe-img-tags">' + tags.map(function (tag) {
      return '<span class="cwe-img-tag">' + esc(tag) + '</span>';
    }).join('') + '</div>';
  }

  function timeNowHHMM() {
    var d = new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function decodeEscapedHtml(raw) {
    var s = String(raw || '');
    if (!s) return '';
    for (var pass = 0; pass < 3; pass++) {
      if (/&lt;\/?[a-z!][\s\S]*?&gt;/i.test(s)) {
        var ta = document.createElement('textarea');
        ta.innerHTML = s;
        s = ta.value;
      } else {
        break;
      }
    }
    return s;
  }

  function isHtmlString(str) {
    return /<(p|div|span|a|b|i|u|s|sub|sup|font|mark|h1|h2|h3|h4|ul|ol|li|table|tbody|thead|tr|td|th|figure|figcaption|blockquote|img|strong|em|br|hr|section|article)\b/i.test(String(str || ''));
  }

  function plainTextToHtml(text) {
    var s = decodeEscapedHtml(text).trim();
    if (!s) return '';
    if (isHtmlString(s)) return sanitizeHtml(s);
    return s.split(/\n{2,}/).map(function (para) {
      return '<p>' + esc(para.trim()).replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }

  function stripHtmlToPlain(html) {
    var decoded = decodeEscapedHtml(html);
    var div = document.createElement('div');
    div.innerHTML = decoded;
    return (div.textContent || div.innerText || '').replace(/\u00a0/g, ' ').replace(/\s+\n/g, '\n').trim();
  }

  /**
   * Sanitize HTML before saving or previewing (client-side defense against XSS).
   * Production Backend MUST also sanitize with DOMPurify/bleach on the server.
   */
  function sanitizeHtml(rawHtml) {
    var tpl = document.createElement('template');
    tpl.innerHTML = String(rawHtml || '');
    var root = tpl.content;

    // Remove dangerous elements completely
    root.querySelectorAll('script, style, object, embed, form, input, textarea, button, meta, link').forEach(function (el) {
      el.remove();
    });

    // Only allow safe YouTube/Vimeo iframes
    root.querySelectorAll('iframe').forEach(function (el) {
      var src = String(el.getAttribute('src') || '');
      if (!/^https:\/\/(www\.)?(youtube\.com\/embed\/|player\.vimeo\.com\/video\/)/i.test(src)) {
        el.remove();
      }
    });

    // Strip inline on* event handlers and javascript: URLs
    var all = root.querySelectorAll('*');
    all.forEach(function (el) {
      Array.from(el.attributes).forEach(function (attr) {
        var name = attr.name.toLowerCase();
        var val = String(attr.value || '').trim();
        if (name.indexOf('on') === 0) {
          el.removeAttribute(attr.name);
        } else if ((name === 'href' || name === 'src') && /^javascript:/i.test(val)) {
          el.removeAttribute(attr.name);
        } else if (name === 'class' && val === 'is-selected-img') {
          el.removeAttribute('class');
        }
      });
    });

    return tpl.innerHTML.trim();
  }

  /**
   * Clean pasted HTML from Microsoft Word / Google Docs while preserving headings,
   * bold/italic/underline, lists, links, and tables.
   */
  function cleanWordHtml(html) {
    var s = decodeEscapedHtml(html)
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<\/?(o:p|w:[^>]+|m:[^>]+|xml|meta|link|style)[^>]*>/gi, '')
      .replace(/\sclass="Mso[^"]*"/gi, '')
      .replace(/\sstyle="[^"]*mso-[^"]*"/gi, '');
    var tpl = document.createElement('template');
    tpl.innerHTML = sanitizeHtml(s);
    // Strip noisy third-party attributes (Google Search, Word, web copy-paste)
    tpl.content.querySelectorAll('*').forEach(function (el) {
      Array.from(el.attributes).forEach(function (attr) {
        var n = attr.name.toLowerCase();
        if (n === 'class' || n === 'id' || n === 'style' || n.indexOf('data-') === 0 || n.indexOf('js') === 0 || n.indexOf('aria-') === 0) {
          if (el.tagName === 'IMG' && (n === 'style' || n === 'class')) return;
          if (el.tagName === 'FIGURE' && n === 'class') return;
          el.removeAttribute(attr.name);
        }
      });
    });
    return tpl.innerHTML.trim();
  }

  function toEmbedVideoUrl(rawUrl) {
    var s = String(rawUrl || '').trim();
    var yt = s.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/);
    if (yt) return 'https://www.youtube.com/embed/' + yt[1];
    var vm = s.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vm) return 'https://player.vimeo.com/video/' + vm[1];
    return '';
  }

  function imgDisplayUrl(raw) {
    if (!raw) return '';
    if (global.CASIC_ADMIN_UI && typeof global.CASIC_ADMIN_UI.imgUrl === 'function') {
      return global.CASIC_ADMIN_UI.imgUrl(raw);
    }
    return raw;
  }

  // Track active dirty editors for beforeunload warning
  var activeEditors = new Set();
  var unloadBound = false;
  function bindUnloadGuard() {
    if (unloadBound) return;
    unloadBound = true;
    global.addEventListener('beforeunload', function (e) {
      var anyDirty = false;
      activeEditors.forEach(function (ed) {
        if (ed && ed.isDirty && ed.isDirty() && document.body.contains(ed.host)) {
          anyDirty = true;
        }
      });
      if (anyDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }

  /**
   * Mount a Word-style Rich Text Editor into `hostEl`.
   * Options:
   *   initialHtml / initialValue: string (HTML or plain text)
   *   placeholder: string
   *   compact: boolean (true for shorter forms like notifications/events)
   *   autosaveKey: string (optional localStorage draft key)
   *   previewTitleGetter: () => string (optional title for Preview header)
   *   onChange: (html) => void
   *   onSaveDraft: (html) => void (optional callback)
   */
  function mount(hostEl, options) {
    if (!hostEl) return null;
    bindUnloadGuard();

    var opts = options || {};
    var compact = Boolean(opts.compact);
    var placeholder = opts.placeholder || 'Nhập hoặc dán nội dung từ Microsoft Word tại đây...';
    var autosaveKey = opts.autosaveKey ? ('casic_cwe_draft_' + opts.autosaveKey) : '';
    var initialHtml = sanitizeHtml(plainTextToHtml(opts.initialHtml != null ? opts.initialHtml : (opts.initialValue || '')));

    var uid = 'cwe_' + Math.random().toString(36).slice(2, 8);
    var dirty = false;
    var isSourceMode = false;
    var isPreviewMode = false;
    var savedRange = null;
    var selectedImg = null;
    var activeTableCell = null;
    var autosaveTimer = null;

    hostEl.innerHTML =
      '<div class="cwe-root' + (compact ? ' cwe-root--compact' : '') + '" id="' + uid + '">' +
        '<div class="cwe-toolbar" role="toolbar" aria-label="Thanh công cụ soạn thảo văn bản">' +
          // ROW 1 — History, Font Style, Color, Lists, Indent, Align, Line Height
          '<div class="cwe-tb-row">' +
            '<button type="button" class="cwe-btn" data-cmd="undo" title="Hoàn tác (Ctrl+Z)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg></button>' +
            '<button type="button" class="cwe-btn" data-cmd="redo" title="Làm lại (Ctrl+Y)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/></svg></button>' +
            '<span class="cwe-tb-sep"></span>' +
            '<button type="button" class="cwe-btn" data-cmd="bold" title="In đậm (Ctrl+B)"><strong>B</strong></button>' +
            '<button type="button" class="cwe-btn" data-cmd="italic" title="In nghiêng (Ctrl+I)"><em>I</em></button>' +
            '<button type="button" class="cwe-btn" data-cmd="underline" title="Gạch chân (Ctrl+U)"><u>U</u></button>' +
            '<button type="button" class="cwe-btn" data-cmd="strikeThrough" title="Gạch ngang"><s>S</s></button>' +
            '<span class="cwe-tb-sep"></span>' +
            '<button type="button" class="cwe-btn cwe-btn--color" data-pop="foreColor" title="Màu chữ"><span style="line-height:1;">T</span><span class="cwe-color-bar" style="background:#dc2626;"></span></button>' +
            '<button type="button" class="cwe-btn cwe-btn--color" data-pop="hiliteColor" title="Màu nền chữ"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg><span class="cwe-color-bar" style="background:#2563eb;"></span></button>' +
            '<button type="button" class="cwe-btn" data-cmd="removeFormat" title="Xóa định dạng"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/><line x1="3" y1="21" x2="21" y2="3"/></svg></button>' +
            '<span class="cwe-tb-sep"></span>' +
            '<button type="button" class="cwe-btn" data-cmd="insertUnorderedList" title="Danh sách dấu chấm"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg></button>' +
            '<button type="button" class="cwe-btn" data-cmd="insertOrderedList" title="Danh sách đánh số"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg></button>' +
            '<button type="button" class="cwe-btn" data-cmd="outdent" title="Giảm thụt lề"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="7 8 3 12 7 16"/><line x1="21" y1="12" x2="11" y2="12"/><line x1="21" y1="6" x2="11" y2="6"/><line x1="21" y1="18" x2="11" y2="18"/></svg></button>' +
            '<button type="button" class="cwe-btn" data-cmd="indent" title="Tăng thụt lề"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 8 7 12 3 16"/><line x1="21" y1="12" x2="11" y2="12"/><line x1="21" y1="6" x2="11" y2="6"/><line x1="21" y1="18" x2="11" y2="18"/></svg></button>' +
            '<span class="cwe-tb-sep"></span>' +
            '<button type="button" class="cwe-btn" data-cmd="justifyLeft" title="Căn trái"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="17" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="17" y1="18" x2="3" y2="18"/></svg></button>' +
            '<button type="button" class="cwe-btn" data-cmd="justifyCenter" title="Căn giữa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="10" x2="6" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="18" y1="18" x2="6" y2="18"/></svg></button>' +
            '<button type="button" class="cwe-btn" data-cmd="justifyRight" title="Căn phải"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="10" x2="7" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="21" y1="18" x2="7" y2="18"/></svg></button>' +
            '<button type="button" class="cwe-btn" data-cmd="justifyFull" title="Căn đều hai bên"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="21" y1="18" x2="3" y2="18"/></svg></button>' +
            '<span class="cwe-tb-sep"></span>' +
            '<select class="cwe-select" data-line-height title="Giãn dòng" style="min-width:74px;">' +
              '<option value="">Giãn dòng</option>' +
              '<option value="1.25">1.25</option>' +
              '<option value="1.5">1.5</option>' +
              '<option value="1.75">1.75 (Chuẩn)</option>' +
              '<option value="2.0">2.0</option>' +
            '</select>' +
          '</div>' +

          // ROW 2 — Format Block, Font Size, Font Family, Insert (Link, Image, Table, Video, HR), Sub/Sup, Source, Preview
          '<div class="cwe-tb-row">' +
            '<select class="cwe-select" data-block-sel title="Định dạng đoạn / tiêu đề">' +
              '<option value="P">Đoạn văn (Normal)</option>' +
              '<option value="H1">Tiêu đề 1 (H1)</option>' +
              '<option value="H2">Tiêu đề 2 (H2)</option>' +
              '<option value="H3">Tiêu đề 3 (H3)</option>' +
              '<option value="BLOCKQUOTE">Trích dẫn (Quote)</option>' +
            '</select>' +
            '<select class="cwe-select" data-size-sel title="Kích thước chữ">' +
              '<option value="">Cỡ chữ</option>' +
              SIZES.map(function (sz) { return '<option value="' + sz + '">' + sz + '</option>'; }).join('') +
            '</select>' +
            '<select class="cwe-select" data-font-sel title="Font chữ">' +
              FONTS.map(function (f) { return '<option value="' + esc(f.val) + '">' + esc(f.label) + '</option>'; }).join('') +
            '</select>' +
            '<span class="cwe-tb-sep"></span>' +
            '<button type="button" class="cwe-btn" data-pop="link" title="Chèn liên kết"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg></button>' +
            '<button type="button" class="cwe-btn" data-cmd="unlink" title="Gỡ liên kết"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18.84 12.25l1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M5.17 11.75l-1.71 1.71a5 5 0 0 0 7.07 7.07l1.71-1.71"/><line x1="2" y1="2" x2="22" y2="22"/></svg></button>' +
            '<button type="button" class="cwe-btn" data-pop="image" title="Chèn hình ảnh (Upload / Thư viện / URL)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></button>' +
            '<button type="button" class="cwe-btn" data-pop="table" title="Chèn bảng dữ liệu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="12" y1="3" x2="12" y2="21"/></svg></button>' +
            '<button type="button" class="cwe-btn" data-pop="video" title="Chèn video (YouTube / Vimeo)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg></button>' +
            '<button type="button" class="cwe-btn" data-cmd="insertHorizontalRule" title="Chèn đường kẻ ngang"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"/></svg></button>' +
            '<span class="cwe-tb-sep"></span>' +
            '<button type="button" class="cwe-btn" data-cmd="subscript" title="Chỉ số dưới">X<sub>2</sub></button>' +
            '<button type="button" class="cwe-btn" data-cmd="superscript" title="Chỉ số trên">X<sup>2</sup></button>' +
            '<button type="button" class="cwe-btn" data-toggle-source title="Xem / Sửa mã HTML">&lt;/&gt;</button>' +
            '<button type="button" class="cwe-btn" data-toggle-preview title="Xem trước theo giao diện Website CASIC" style="margin-left:auto;color:#1565c0;">👁 Xem trước</button>' +
          '</div>' +

          // Contextual Popover Tray (Colors / Link / Image / Table / Video / Image Inspector / Table Inspector)
          '<div class="cwe-popover-bar" data-pop-bar hidden></div>' +
          '<div class="cwe-popover-bar" data-img-bar hidden></div>' +
          '<div class="cwe-popover-bar" data-tbl-bar hidden></div>' +
        '</div>' +

        // Workspace Paper Canvas
        '<div class="cwe-workspace" data-workspace>' +
          '<div class="cwe-paper" contenteditable="true" data-paper data-placeholder="' + esc(placeholder) + '"></div>' +
        '</div>' +

        // HTML Source View
        '<textarea class="cwe-source" data-source hidden spellcheck="false"></textarea>' +

        // Responsive Live Preview Stage
        '<div class="cwe-preview-stage" data-preview-stage hidden>' +
          '<div class="cwe-preview-bar">' +
            '<div class="cwe-preview-devices">' +
              '<button type="button" class="adm-btn adm-btn--primary adm-btn--xs" data-pv-dev="desktop">Desktop</button>' +
              '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-pv-dev="tablet">Tablet</button>' +
              '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-pv-dev="mobile">Mobile</button>' +
            '</div>' +
            '<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-exit-preview>← Quay lại chỉnh sửa</button>' +
          '</div>' +
          '<article class="cwe-preview-doc is-desktop" data-preview-doc></article>' +
        '</div>' +

        // Status Footer Bar
        '<div class="cwe-statusbar">' +
          '<div class="cwe-status-pill" data-status-pill><span class="cwe-status-dot"></span><span data-status-text>Sẵn sàng soạn thảo</span></div>' +
          '<div data-counts>0 từ • 0 ký tự</div>' +
        '</div>' +
      '</div>';

    var root = document.getElementById(uid);
    var paper = root.querySelector('[data-paper]');
    var workspace = root.querySelector('[data-workspace]');
    var sourceArea = root.querySelector('[data-source]');
    var popBar = root.querySelector('[data-pop-bar]');
    var imgBar = root.querySelector('[data-img-bar]');
    var tblBar = root.querySelector('[data-tbl-bar]');
    var previewStage = root.querySelector('[data-preview-stage]');
    var previewDoc = root.querySelector('[data-preview-doc]');
    var statusPill = root.querySelector('[data-status-pill]');
    var statusText = root.querySelector('[data-status-text]');
    var countsEl = root.querySelector('[data-counts]');

    // Restore autosaved draft if newer than empty initial content
    paper.innerHTML = initialHtml;
    if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(paper);

    function setStatus(state, text) {
      statusPill.classList.remove('is-dirty', 'is-saving', 'is-error');
      if (state) statusPill.classList.add('is-' + state);
      statusText.textContent = text;
    }

    function updateCounts() {
      var plain = stripHtmlToPlain(isSourceMode ? sourceArea.value : paper.innerHTML);
      var words = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
      countsEl.textContent = words + ' từ • ' + plain.length + ' ký tự';
    }

    function saveSelection() {
      var sel = global.getSelection();
      if (sel && sel.rangeCount > 0 && paper.contains(sel.anchorNode)) {
        savedRange = sel.getRangeAt(0).cloneRange();
      }
    }

    function restoreSelection() {
      paper.focus();
      if (savedRange) {
        var sel = global.getSelection();
        sel.removeAllRanges();
        sel.addRange(savedRange);
      }
    }

    function insertHtmlAtCursor(html) {
      restoreSelection();
      try {
        document.execCommand('insertHTML', false, html);
      } catch (_) {
        paper.insertAdjacentHTML('beforeend', html);
      }
      if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(paper);
      markChanged();
    }

    function markChanged() {
      dirty = true;
      setStatus('dirty', 'Chưa lưu thay đổi');
      updateCounts();
      if (typeof opts.onChange === 'function') opts.onChange(getHtml());

      if (autosaveKey) {
        clearTimeout(autosaveTimer);
        autosaveTimer = setTimeout(function () {
          try {
            setStatus('saving', 'Đang tự lưu nháp...');
            global.localStorage.setItem(autosaveKey, JSON.stringify({
              html: getHtml(),
              savedAt: new Date().toISOString()
            }));
            setStatus('', 'Đã tự lưu nháp lúc ' + timeNowHHMM());
          } catch (_) {
            setStatus('error', 'Không thể tự lưu nháp (bộ nhớ đầy)');
          }
        }, 1600);
      }
    }

    function getHtml() {
      var raw = isSourceMode ? sourceArea.value : paper.innerHTML;
      return sanitizeHtml(raw);
    }

    function setHtml(nextHtml) {
      var clean = sanitizeHtml(plainTextToHtml(nextHtml));
      paper.innerHTML = clean;
      sourceArea.value = clean;
      if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(paper);
      updateCounts();
    }

    function markSaved(label) {
      dirty = false;
      if (autosaveKey) {
        try { global.localStorage.removeItem(autosaveKey); } catch (_) {}
      }
      setStatus('', label || ('Đã lưu lúc ' + timeNowHHMM()));
    }

    function clearImgSelection() {
      if (selectedImg) selectedImg.classList.remove('is-selected-img');
      selectedImg = null;
      imgBar.hidden = true;
    }

    // ---- Image Inspector Bar ----
    function openImgInspector(imgEl) {
      clearImgSelection();
      selectedImg = imgEl;
      selectedImg.classList.add('is-selected-img');
      var fig = imgEl.closest('figure');
      var capEl = fig ? fig.querySelector('figcaption') : null;
      var tagsEl = fig ? fig.querySelector('.cwe-img-tags') : null;
      var curTagsStr = tagsEl
        ? Array.from(tagsEl.querySelectorAll('.cwe-img-tag')).map(function (el) { return el.textContent.trim(); }).filter(Boolean).join(' ')
        : '';
      var curWidth = imgEl.style.width || '100%';

      imgBar.innerHTML =
        '<strong>Ảnh đang chọn:</strong>' +
        '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-img-w="25%">25%</button>' +
        '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-img-w="50%">50%</button>' +
        '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-img-w="75%">75%</button>' +
        '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-img-w="100%">100%</button>' +
        '<span class="cwe-tb-sep"></span>' +
        '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-img-align="left">Căn trái</button>' +
        '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-img-align="center">Căn giữa</button>' +
        '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-img-align="right">Căn phải</button>' +
        '<input type="text" data-img-alt placeholder="Alt text (mô tả ảnh)" value="' + esc(imgEl.getAttribute('alt') || '') + '" style="width:140px;">' +
        '<input type="text" data-img-cap placeholder="Chú thích ảnh..." value="' + esc(capEl ? capEl.textContent : '') + '" style="width:155px;">' +
        '<input type="text" data-img-tags placeholder="Hashtag (#CASIC #CanTho...)" value="' + esc(curTagsStr) + '" style="width:185px;">' +
        '<button type="button" class="adm-btn adm-btn--danger-outline adm-btn--xs" data-img-del>Xóa ảnh</button>' +
        '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-img-close>Đóng</button>';
      imgBar.hidden = false;

      imgBar.querySelectorAll('[data-img-w]').forEach(function (b) {
        if (b.getAttribute('data-img-w') === curWidth) b.classList.add('adm-btn--primary');
        b.addEventListener('click', function () {
          if (!selectedImg) return;
          selectedImg.style.width = b.getAttribute('data-img-w');
          selectedImg.style.height = 'auto';
          markChanged();
        });
      });

      imgBar.querySelectorAll('[data-img-align]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!selectedImg) return;
          var align = b.getAttribute('data-img-align');
          var target = selectedImg.closest('figure') || selectedImg;
          target.style.textAlign = align;
          if (!selectedImg.closest('figure')) {
            selectedImg.style.display = 'block';
            selectedImg.style.marginLeft = align === 'left' ? '0' : 'auto';
            selectedImg.style.marginRight = align === 'right' ? '0' : 'auto';
          }
          markChanged();
        });
      });

      imgBar.querySelector('[data-img-alt]').addEventListener('input', function (e) {
        if (selectedImg) { selectedImg.setAttribute('alt', e.target.value); markChanged(); }
      });

      imgBar.querySelector('[data-img-cap]').addEventListener('input', function (e) {
        if (!selectedImg) return;
        var f = selectedImg.closest('figure');
        if (!f) {
          f = document.createElement('figure');
          selectedImg.parentNode.insertBefore(f, selectedImg);
          f.appendChild(selectedImg);
        }
        var c = f.querySelector('figcaption');
        var t = f.querySelector('.cwe-img-tags');
        if (!c) {
          c = document.createElement('figcaption');
          if (t) f.insertBefore(c, t);
          else f.appendChild(c);
        }
        c.textContent = e.target.value;
        if (!e.target.value.trim()) c.remove();
        markChanged();
      });

      imgBar.querySelector('[data-img-tags]').addEventListener('input', function (e) {
        if (!selectedImg) return;
        var f = selectedImg.closest('figure');
        if (!f) {
          f = document.createElement('figure');
          f.style.textAlign = 'center';
          selectedImg.parentNode.insertBefore(f, selectedImg);
          f.appendChild(selectedImg);
        }
        var existing = f.querySelector('.cwe-img-tags');
        var tags = parseImgHashtags(e.target.value);
        if (!tags.length) {
          if (existing) existing.remove();
        } else {
          if (!existing) {
            existing = document.createElement('div');
            existing.className = 'cwe-img-tags';
            f.appendChild(existing);
          }
          existing.innerHTML = tags.map(function (tag) {
            return '<span class="cwe-img-tag">' + esc(tag) + '</span>';
          }).join('');
        }
        markChanged();
      });

      imgBar.querySelector('[data-img-del]').addEventListener('click', function () {
        if (!selectedImg) return;
        var toRemove = selectedImg.closest('figure') || selectedImg;
        toRemove.remove();
        clearImgSelection();
        markChanged();
      });
      imgBar.querySelector('[data-img-close]').addEventListener('click', clearImgSelection);
    }

    // ---- Table Inspector Bar ----
    function syncTableInspector() {
      var sel = global.getSelection();
      var node = sel && sel.anchorNode ? (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement) : null;
      var cell = node && paper.contains(node) ? node.closest('td, th') : null;
      activeTableCell = cell;
      if (!cell) { tblBar.hidden = true; return; }
      tblBar.innerHTML =
        '<strong>Bảng dữ liệu:</strong>' +
        '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-tbl-act="addRow">+ Thêm hàng</button>' +
        '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-tbl-act="addCol">+ Thêm cột</button>' +
        '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-tbl-act="delRow">− Xóa hàng</button>' +
        '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-tbl-act="delCol">− Xóa cột</button>' +
        '<button type="button" class="adm-btn adm-btn--danger-outline adm-btn--xs" data-tbl-act="delTbl">Xóa bảng</button>';
      tblBar.hidden = false;

      tblBar.querySelectorAll('[data-tbl-act]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!activeTableCell) return;
          var tr = activeTableCell.closest('tr');
          var tbl = activeTableCell.closest('table');
          if (!tr || !tbl) return;
          var act = b.getAttribute('data-tbl-act');
          var colIdx = activeTableCell.cellIndex;

          if (act === 'addRow') {
            var newTr = document.createElement('tr');
            var cols = tr.children.length || 2;
            for (var i = 0; i < cols; i++) {
              var td = document.createElement('td');
              td.innerHTML = '&nbsp;';
              newTr.appendChild(td);
            }
            tr.parentNode.insertBefore(newTr, tr.nextSibling);
          } else if (act === 'addCol') {
            Array.from(tbl.rows).forEach(function (row, rIdx) {
              var cellNew = document.createElement(rIdx === 0 && row.cells[0] && row.cells[0].tagName === 'TH' ? 'th' : 'td');
              cellNew.innerHTML = rIdx === 0 ? 'Cột mới' : '&nbsp;';
              var ref = row.cells[colIdx + 1] || null;
              row.insertBefore(cellNew, ref);
            });
          } else if (act === 'delRow') {
            if (tbl.rows.length <= 1) tbl.remove();
            else tr.remove();
          } else if (act === 'delCol') {
            Array.from(tbl.rows).forEach(function (row) {
              if (row.cells.length <= 1) return;
              if (row.cells[colIdx]) row.cells[colIdx].remove();
            });
          } else if (act === 'delTbl') {
            tbl.remove();
          }
          tblBar.hidden = true;
          markChanged();
        });
      });
    }

    // ---- Contextual Popovers (Color / Link / Image / Table / Video) ----
    function openPopover(kind) {
      saveSelection();
      if (popBar.getAttribute('data-active-pop') === kind && !popBar.hidden) {
        popBar.hidden = true;
        popBar.removeAttribute('data-active-pop');
        return;
      }
      popBar.setAttribute('data-active-pop', kind);

      if (kind === 'foreColor' || kind === 'hiliteColor') {
        var colors = kind === 'foreColor' ? COLOR_PALETTE : BG_PALETTE;
        popBar.innerHTML =
          '<strong>' + (kind === 'foreColor' ? 'Chọn màu chữ:' : 'Chọn màu nền chữ:') + '</strong>' +
          '<div class="cwe-swatch-grid">' +
            colors.map(function (c) {
              return '<button type="button" class="cwe-swatch" data-pick-color="' + c + '" title="' + c + '" style="background:' + (c === 'transparent' ? '#fff' : c) + ';">' + (c === 'transparent' ? '×' : '') + '</button>';
            }).join('') +
          '</div>' +
          '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-pop-close>Đóng</button>';
        popBar.hidden = false;
        popBar.querySelectorAll('[data-pick-color]').forEach(function (sw) {
          sw.addEventListener('click', function () {
            restoreSelection();
            document.execCommand(kind === 'foreColor' ? 'foreColor' : 'hiliteColor', false, sw.getAttribute('data-pick-color'));
            popBar.hidden = true;
            markChanged();
          });
        });
      } else if (kind === 'link') {
        popBar.innerHTML =
          '<strong>Chèn liên kết:</strong>' +
          '<input type="url" data-link-url placeholder="https://casic.vn/..." style="min-width:240px;">' +
          '<input type="text" data-link-txt placeholder="Chữ hiển thị (tùy chọn)" style="min-width:170px;">' +
          '<button type="button" class="adm-btn adm-btn--primary adm-btn--xs" data-link-apply>Chèn</button>' +
          '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-pop-close>Đóng</button>';
        popBar.hidden = false;
        popBar.querySelector('[data-link-apply]').addEventListener('click', function () {
          var url = popBar.querySelector('[data-link-url]').value.trim();
          var txt = popBar.querySelector('[data-link-txt]').value.trim();
          if (!url || /^javascript:/i.test(url)) return;
          if (!/^https?:\/\/|^mailto:|^tel:|^\//i.test(url)) url = 'https://' + url;
          insertHtmlAtCursor('<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(txt || url) + '</a>');
          popBar.hidden = true;
        });
      } else if (kind === 'table') {
        popBar.innerHTML =
          '<strong>Chèn bảng dữ liệu:</strong>' +
          '<label>Số hàng <input type="number" data-tbl-r min="1" max="20" value="3" style="width:62px;"></label>' +
          '<label>Số cột <input type="number" data-tbl-c min="1" max="10" value="3" style="width:62px;"></label>' +
          '<button type="button" class="adm-btn adm-btn--primary adm-btn--xs" data-tbl-insert>Tạo bảng</button>' +
          '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-pop-close>Đóng</button>';
        popBar.hidden = false;
        popBar.querySelector('[data-tbl-insert]').addEventListener('click', function () {
          var r = Math.max(1, Math.min(20, parseInt(popBar.querySelector('[data-tbl-r]').value, 10) || 3));
          var c = Math.max(1, Math.min(10, parseInt(popBar.querySelector('[data-tbl-c]').value, 10) || 3));
          var html = '<table><thead><tr>';
          for (var j = 0; j < c; j++) html += '<th>Tiêu đề ' + (j + 1) + '</th>';
          html += '</tr></thead><tbody>';
          for (var i = 1; i < r; i++) {
            html += '<tr>';
            for (var k = 0; k < c; k++) html += '<td>Nội dung</td>';
            html += '</tr>';
          }
          html += '</tbody></table><p><br></p>';
          insertHtmlAtCursor(html);
          popBar.hidden = true;
        });
      } else if (kind === 'video') {
        popBar.innerHTML =
          '<strong>Chèn video (Thư viện Media / YouTube / Vimeo):</strong>' +
          '<button type="button" class="adm-btn adm-btn--primary adm-btn--xs" data-vid-pick-lib>Chọn Video từ Thư viện</button>' +
          '<input type="url" data-vid-url placeholder="Hoặc dán liên kết YouTube / Vimeo..." style="min-width:240px;">' +
          '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-vid-apply>Nhúng liên kết</button>' +
          '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-pop-close>Đóng</button>';
        popBar.hidden = false;
        popBar.querySelector('[data-vid-pick-lib]').addEventListener('click', function () {
          if (!global.CASIC_MEDIA_PICKER || typeof global.CASIC_MEDIA_PICKER.open !== 'function') {
            if (global.CASIC_ADMIN_UI) global.CASIC_ADMIN_UI.toast('Chưa tải được Thư viện Đa phương tiện.', 'info');
            return;
          }
          global.CASIC_MEDIA_PICKER.open({
            type: 'video',
            lockType: true,
            multiple: false,
            title: 'Chọn Video từ Thư viện Đa phương tiện',
            onSelect: function (med) {
              if (!med) return;
              var cleanSrc = String(med.url || '').replace(/^(\.\.\/)+/, '');
              var mkAttr = med.imageMediaKey ? (' data-media-key="' + esc(med.imageMediaKey) + '"') : '';
              insertHtmlAtCursor('<figure style="text-align:center;"><video controls preload="metadata" src="' + esc(imgDisplayUrl(cleanSrc)) + '"' + mkAttr + ' style="width:100%;max-width:760px;border-radius:10px;background:#000;"></video>' + (med.title ? '<figcaption>' + esc(med.title) + '</figcaption>' : '') + '</figure><p><br></p>');
              popBar.hidden = true;
            }
          });
        });
        popBar.querySelector('[data-vid-apply]').addEventListener('click', function () {
          var emb = toEmbedVideoUrl(popBar.querySelector('[data-vid-url]').value);
          if (!emb) {
            if (global.CASIC_ADMIN_UI) global.CASIC_ADMIN_UI.toast('Vui lòng nhập liên kết YouTube hoặc Vimeo hợp lệ.', 'danger');
            return;
          }
          insertHtmlAtCursor('<div class="cwe-video-wrap"><iframe src="' + esc(emb) + '" allowfullscreen loading="lazy"></iframe></div><p><br></p>');
          popBar.hidden = true;
        });
      } else if (kind === 'image') {
        var db = global.CASIC_ADMIN_DATA ? global.CASIC_ADMIN_DATA.getDb() : null;
        var mediaList = (db && db.cms && Array.isArray(db.cms.media)) ? db.cms.media : [];
        popBar.innerHTML =
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;width:100%;">' +
            '<strong>Chèn hình ảnh:</strong>' +
            '<label class="adm-btn adm-btn--primary adm-btn--xs" style="cursor:pointer;">+ Tải ảnh từ máy<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml" data-img-file multiple hidden></label>' +
            '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-img-open-lib>Chọn từ Thư viện</button>' +
            '<input type="text" data-img-url placeholder="Hoặc dán URL hình ảnh..." style="min-width:190px;">' +
            '<input type="text" data-img-cap-in placeholder="Chú thích ảnh (tùy chọn)" style="min-width:160px;">' +
            '<input type="text" data-img-tags-in placeholder="Hashtag ảnh (vd: #CASIC #CanTho)" value="#CASIC #CanTho" style="min-width:195px;">' +
            '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-img-url-add>Chèn URL</button>' +
            '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-pop-close style="margin-left:auto;">Đóng</button>' +
          '</div>' +
          '<div data-img-up-status style="width:100%;font-size:0.8rem;color:#1565C0;font-weight:600;margin-top:6px;" hidden></div>' +
          (mediaList.length
            ? '<div class="cwe-media-grid">' + mediaList.slice(0, 18).map(function (m) {
                var mk = m.imageMediaKey || (String(m.url || '').indexOf('idb:') === 0 ? m.url : '');
                return '<button type="button" class="cwe-media-pick" data-pick-media="' + esc(m.id) + '">' +
                  '<img src="' + esc(imgDisplayUrl(m.url)) + '"' + (mk ? (' data-media-key="' + esc(mk) + '"') : '') + ' alt="">' +
                  '<span>' + esc(m.title || m.fileName || 'Ảnh') + '</span>' +
                '</button>';
              }).join('') + '</div>'
            : '');
        popBar.hidden = false;
        if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(popBar);

        var insertFigure = function (src, mediaKey, caption, tagsRaw) {
          var cleanSrc = String(src || '').replace(/^(\.\.\/)+/, '');
          var capHtml = caption ? ('<figcaption>' + esc(caption) + '</figcaption>') : '';
          var tagsHtml = renderImgHashtagsHtml(tagsRaw);
          var mkAttr = mediaKey ? (' data-media-key="' + esc(mediaKey) + '"') : '';
          insertHtmlAtCursor(
            '<figure style="text-align:center;"><img src="' + esc(imgDisplayUrl(cleanSrc)) + '" data-orig-src="' + esc(cleanSrc) + '"' + mkAttr + ' alt="' + esc(caption || 'Hình ảnh CASIC') + '" style="width:100%;height:auto;">' + capHtml + tagsHtml + '</figure><p><br></p>'
          );
          popBar.hidden = true;
        };

        var editorImgFile = popBar.querySelector('[data-img-file]');
        editorImgFile.addEventListener('click', function (e) { e.stopPropagation(); editorImgFile.value = ''; });
        editorImgFile.addEventListener('change', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var files = Array.from((e.target && e.target.files) || []);
          e.target.value = '';
          if (!files.length) return;
          var cap = popBar.querySelector('[data-img-cap-in]').value.trim();
          var tagsRaw = popBar.querySelector('[data-img-tags-in]').value.trim();
          var statusEl = popBar.querySelector('[data-img-up-status]');
          if (!global.CASIC_MEDIA_STORE || typeof global.CASIC_MEDIA_STORE.uploadToServer !== 'function') {
            if (global.CASIC_ADMIN_UI) global.CASIC_ADMIN_UI.toast('Chưa tải được module upload máy chủ (CASIC_MEDIA_STORE).', 'danger');
            return;
          }
          if (statusEl) {
            statusEl.hidden = false;
            statusEl.textContent = 'Đang tải ' + files.length + ' ảnh lên máy chủ CASIC (0%)...';
          }
          global.CASIC_MEDIA_STORE.uploadToServer(files, {
            titleHint: cap,
            category: 'Tin tức',
            onProgress: function (pct) {
              if (statusEl) statusEl.textContent = 'Đang tải ' + files.length + ' ảnh lên máy chủ CASIC (' + pct + '%)...';
            }
          }).then(function (savedList) {
            savedList.forEach(function (saved) {
              if (global.CASIC_ADMIN_DATA && typeof global.CASIC_ADMIN_DATA.registerMediaAsset === 'function') {
                global.CASIC_ADMIN_DATA.registerMediaAsset({
                  id: saved.id,
                  title: saved.title || saved.fileName,
                  fileName: saved.fileName,
                  url: saved.url,
                  imageMediaKey: '',
                  category: saved.category || 'Tin tức',
                  format: saved.format || 'JPG',
                  sizeBytes: saved.sizeBytes || 0,
                  dimensions: saved.dimensions || '—',
                  uploadedAt: saved.uploadedAt,
                  serverStored: true
                });
              }
              insertFigure(saved.url, '', cap || saved.title || '', tagsRaw);
            });
            if (global.CASIC_ADMIN_UI) global.CASIC_ADMIN_UI.toast('Đã tải lên và chèn ' + savedList.length + ' hình ảnh vào bài viết.', 'success');
          }).catch(function (err) {
            if (statusEl) {
              statusEl.hidden = false;
              statusEl.style.color = '#DC2626';
              statusEl.textContent = (err && err.message) || 'Tải ảnh lên máy chủ thất bại.';
            }
            if (global.CASIC_ADMIN_UI) global.CASIC_ADMIN_UI.toast((err && err.message) || 'Tải ảnh lên máy chủ thất bại.', 'danger');
          });
          e.target.value = '';
        });

        var openLibBtn = popBar.querySelector('[data-img-open-lib]');
        if (openLibBtn) {
          openLibBtn.addEventListener('click', function () {
            if (!global.CASIC_MEDIA_PICKER || typeof global.CASIC_MEDIA_PICKER.open !== 'function') return;
            var cap = popBar.querySelector('[data-img-cap-in]').value.trim();
            var tagsRaw = popBar.querySelector('[data-img-tags-in]').value.trim();
            global.CASIC_MEDIA_PICKER.open({
              type: 'image',
              lockType: true,
              multiple: true,
              title: 'Chọn hình ảnh từ Thư viện Đa phương tiện',
              onSelect: function (meds) {
                var arr = Array.isArray(meds) ? meds : (meds ? [meds] : []);
                arr.forEach(function (m) {
                  var mk = m.imageMediaKey || (String(m.url || '').indexOf('idb:') === 0 ? m.url : '');
                  insertFigure(m.url || mk, mk, cap || m.alt || m.title || '', tagsRaw);
                });
              }
            });
          });
        }

        popBar.querySelector('[data-img-url-add]').addEventListener('click', function () {
          var url = popBar.querySelector('[data-img-url]').value.trim();
          if (!url || /^javascript:/i.test(url)) return;
          insertFigure(url, '', popBar.querySelector('[data-img-cap-in]').value.trim(), popBar.querySelector('[data-img-tags-in]').value.trim());
        });

        popBar.querySelectorAll('[data-pick-media]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var m = mediaList.find(function (x) { return x.id === btn.getAttribute('data-pick-media'); });
            if (!m) return;
            var mk = m.imageMediaKey || (String(m.url || '').indexOf('idb:') === 0 ? m.url : '');
            insertFigure(m.url || mk, mk, popBar.querySelector('[data-img-cap-in]').value.trim() || m.title || '', popBar.querySelector('[data-img-tags-in]').value.trim());
          });
        });
      }

      var closeBtn = popBar.querySelector('[data-pop-close]');
      if (closeBtn) closeBtn.addEventListener('click', function () { popBar.hidden = true; });
    }

    // ---- Bind Toolbar Events ----
    root.querySelector('.cwe-toolbar').addEventListener('click', function (e) {
      var cmdBtn = e.target.closest('[data-cmd]');
      if (cmdBtn) {
        if (isSourceMode || isPreviewMode) return;
        restoreSelection();
        document.execCommand(cmdBtn.getAttribute('data-cmd'), false, null);
        markChanged();
        return;
      }
      var popBtn = e.target.closest('[data-pop]');
      if (popBtn) {
        if (isSourceMode || isPreviewMode) return;
        openPopover(popBtn.getAttribute('data-pop'));
        return;
      }
      var srcBtn = e.target.closest('[data-toggle-source]');
      if (srcBtn) {
        if (isPreviewMode) exitPreview();
        isSourceMode = !isSourceMode;
        srcBtn.classList.toggle('is-active', isSourceMode);
        if (isSourceMode) {
          sourceArea.value = sanitizeHtml(paper.innerHTML);
          workspace.hidden = true;
          sourceArea.hidden = false;
        } else {
          paper.innerHTML = sanitizeHtml(sourceArea.value);
          if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(paper);
          sourceArea.hidden = true;
          workspace.hidden = false;
          markChanged();
        }
        return;
      }
      var pvBtn = e.target.closest('[data-toggle-preview]');
      if (pvBtn) {
        if (isPreviewMode) exitPreview();
        else enterPreview();
      }
    });

    root.querySelector('[data-block-sel]').addEventListener('change', function (e) {
      if (isSourceMode || isPreviewMode) return;
      restoreSelection();
      document.execCommand('formatBlock', false, e.target.value);
      markChanged();
    });

    root.querySelector('[data-font-sel]').addEventListener('change', function (e) {
      if (isSourceMode || isPreviewMode) return;
      restoreSelection();
      document.execCommand('fontName', false, e.target.value);
      markChanged();
    });

    root.querySelector('[data-size-sel]').addEventListener('change', function (e) {
      var sz = e.target.value;
      if (!sz || isSourceMode || isPreviewMode) return;
      restoreSelection();
      var sel = global.getSelection();
      if (sel && !sel.isCollapsed) {
        insertHtmlAtCursor('<span style="font-size:' + sz + ';">' + esc(sel.toString()) + '</span>');
      } else {
        paper.style.fontSize = sz;
      }
      e.target.value = '';
      markChanged();
    });

    root.querySelector('[data-line-height]').addEventListener('change', function (e) {
      var lh = e.target.value;
      if (!lh || isSourceMode || isPreviewMode) return;
      paper.style.lineHeight = lh;
      markChanged();
    });

    // ---- Preview Mode ----
    function enterPreview() {
      isPreviewMode = true;
      popBar.hidden = true;
      clearImgSelection();
      tblBar.hidden = true;
      workspace.hidden = true;
      sourceArea.hidden = true;
      var titleStr = typeof opts.previewTitleGetter === 'function' ? opts.previewTitleGetter() : '';
      previewDoc.innerHTML =
        (titleStr ? '<h1 style="margin-top:0;border-bottom:1px solid #e2e8f0;padding-bottom:12px;">' + esc(titleStr) + '</h1>' : '') +
        (getHtml() || '<p style="color:#94a3b8;">Chưa có nội dung để xem trước.</p>');
      if (global.CASIC_MEDIA_STORE) global.CASIC_MEDIA_STORE.hydrateImages(previewDoc);
      previewStage.hidden = false;
    }

    function exitPreview() {
      isPreviewMode = false;
      previewStage.hidden = true;
      workspace.hidden = isSourceMode;
      sourceArea.hidden = !isSourceMode;
    }

    root.querySelector('[data-exit-preview]').addEventListener('click', exitPreview);
    root.querySelectorAll('[data-pv-dev]').forEach(function (b) {
      b.addEventListener('click', function () {
        var dev = b.getAttribute('data-pv-dev');
        previewDoc.classList.remove('is-desktop', 'is-tablet', 'is-mobile');
        previewDoc.classList.add('is-' + dev);
        root.querySelectorAll('[data-pv-dev]').forEach(function (x) {
          x.className = 'adm-btn adm-btn--xs ' + (x === b ? 'adm-btn--primary' : 'adm-btn--outline');
        });
      });
    });

    // ---- Paper Events (Focus, Input, Paste from Word, Image/Table Click) ----
    paper.addEventListener('focus', function () { root.classList.add('is-focused'); });
    paper.addEventListener('blur', function () { root.classList.remove('is-focused'); saveSelection(); });
    paper.addEventListener('keyup', function () { saveSelection(); syncTableInspector(); });
    paper.addEventListener('mouseup', function () { saveSelection(); syncTableInspector(); });
    paper.addEventListener('input', markChanged);
    sourceArea.addEventListener('input', markChanged);

    paper.addEventListener('click', function (e) {
      var img = e.target.closest('img');
      if (img && paper.contains(img)) {
        openImgInspector(img);
      } else {
        clearImgSelection();
      }
      syncTableInspector();
    });

    paper.addEventListener('paste', function (e) {
      var cd = e.clipboardData || global.clipboardData;
      if (!cd) return;
      var pastedHtml = cd.getData('text/html');
      if (pastedHtml) {
        e.preventDefault();
        var cleaned = cleanWordHtml(pastedHtml);
        insertHtmlAtCursor(cleaned);
      }
    });

    updateCounts();

    var api = {
      host: hostEl,
      getHtml: getHtml,
      getPlainText: function () { return stripHtmlToPlain(getHtml()); },
      setHtml: setHtml,
      insertHtmlAtCursor: insertHtmlAtCursor,
      isDirty: function () { return dirty; },
      markSaved: markSaved,
      openPreview: enterPreview,
      closePreview: exitPreview,
      destroy: function () {
        clearTimeout(autosaveTimer);
        activeEditors.delete(api);
      }
    };
    activeEditors.add(api);
    return api;
  }

  global.CASIC_WORD_EDITOR = {
    mount: mount,
    sanitizeHtml: sanitizeHtml,
    cleanWordHtml: cleanWordHtml,
    plainTextToHtml: plainTextToHtml,
    stripHtmlToPlain: stripHtmlToPlain
  };
})(window);
