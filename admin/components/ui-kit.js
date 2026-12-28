/* ============================================================================
   CASIC ADMIN — SHARED UI KIT (admin/components/ui-kit.js)
   PURE MPA VERSION — ZERO POPUPS / ZERO MODALS!
   - XSS-safe escaping, Status Badges, Non-blocking Toasts + Cross-Page Flash Toast
   - Query param helper & safe MPA navigation
   - Reusable Form Page, Detail Layout, Delete Confirm Page & Not-Found templates
   - Pagination, CSV/Excel Export & Print PDF Helpers
   ============================================================================ */

(function (global) {
  'use strict';

  var FLASH_TOAST_KEY = 'casic_admin_flash_toast_v1';

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatDateVN(iso) {
    if (!iso) return '—';
    var s = String(iso).trim();
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[3] + '/' + m[2] + '/' + m[1];
    var d = new Date(s);
    if (isNaN(d.getTime())) return s;
    return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  function formatDateTimeVN(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return (
      pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' +
      pad2(d.getHours()) + ':' + pad2(d.getMinutes())
    );
  }

  function imgUrl(pathStr) {
    if (global.CASIC_MEDIA_STORE && typeof global.CASIC_MEDIA_STORE.resolveRelativePath === 'function') {
      return global.CASIC_MEDIA_STORE.resolveRelativePath(pathStr, true);
    }
    if (!pathStr || String(pathStr).indexOf('idb:') === 0) return '../image/hubs/05-casic-complex.png';
    var s = String(pathStr).trim();
    if (/^(https?:|blob:|data:|\/|\.\.\/)/i.test(s)) return s;
    return '../' + s.replace(/^\/+/, '');
  }

  function mediaKeyAttr(item) {
    if (!item) return '';
    var key = item.imageMediaKey || item.logoMediaKey || item.heroBannerMediaKey ||
      (String(item.image || '').indexOf('idb:') === 0 ? item.image : '') ||
      (String(item.logo || '').indexOf('idb:') === 0 ? item.logo : '') ||
      (String(item.img || '').indexOf('idb:') === 0 ? item.img : '') ||
      (String(item.url || '').indexOf('idb:') === 0 ? item.url : '');
    return key ? (' data-media-key="' + esc(key) + '"') : '';
  }

  function getQueryParam(name) {
    try {
      var searchStr = (global.CASIC_ADMIN_APP && typeof global.CASIC_ADMIN_APP.getSearchString === 'function')
        ? global.CASIC_ADMIN_APP.getSearchString()
        : (global.location.search || '');
      return new URLSearchParams(searchStr || '').get(name) || '';
    } catch (_) {
      return '';
    }
  }

  var STATUS_META = {
    pending: { label: 'Chờ xác nhận', cls: 'pending' },
    pending_publish: { label: 'Chờ xuất bản', cls: 'pending' },
    confirmed: { label: 'Đã xác nhận', cls: 'confirmed' },
    rejected: { label: 'Đã từ chối', cls: 'rejected' },
    canceled: { label: 'Đã hủy', cls: 'canceled' },
    completed: { label: 'Hoàn thành', cls: 'info' },
    done: { label: 'Hoàn thành', cls: 'info' },
    archived: { label: 'Đã lưu trữ', cls: 'neutral' },
    proposed: { label: 'Đề xuất lịch khác', cls: 'teal' },
    working: { label: 'Đang công tác', cls: 'confirmed' },
    on_leave: { label: 'Tạm nghỉ', cls: 'pending' },
    resigned: { label: 'Đã nghỉ việc', cls: 'canceled' },

    PENDING_CHANGE: { label: 'Chờ xác nhận đổi lịch', cls: 'pending' },
    APPROVED_CHANGE: { label: 'Đã chấp nhận đổi lịch', cls: 'confirmed' },
    REJECTED_CHANGE: { label: 'Từ chối đổi lịch', cls: 'rejected' },
    CANCELED_BY_USER: { label: 'Đã hủy cùng lịch gốc', cls: 'neutral' },

    ACTIVE: { label: 'Hoạt động', cls: 'active' },
    LOCKED: { label: 'Đang khóa', cls: 'locked' },
    active: { label: 'Đang hoạt động', cls: 'active' },
    inactive: { label: 'Ngừng hoạt động', cls: 'neutral' },
    maintenance: { label: 'Bảo trì', cls: 'warning' },

    published: { label: 'Đã xuất bản', cls: 'confirmed' },
    draft: { label: 'Bản nháp', cls: 'neutral' },
    hidden: { label: 'Đang ẩn', cls: 'warning' },
    visible: { label: 'Đang hiển thị', cls: 'confirmed' },
    internal: { label: 'Nội bộ Admin', cls: 'neutral' },

    upcoming: { label: 'Sắp diễn ra', cls: 'info' },
    ongoing: { label: 'Đang diễn ra', cls: 'teal' },
    ended: { label: 'Đã kết thúc', cls: 'neutral' },

    checked_in: { label: 'Đã điểm danh', cls: 'confirmed' },
    not_checked_in: { label: 'Chưa điểm danh', cls: 'neutral' },

    new: { label: 'Mới tiếp nhận', cls: 'pending' },
    processing: { label: 'Đang xử lý', cls: 'info' },
    replied: { label: 'Đã phản hồi', cls: 'confirmed' },
    closed: { label: 'Đã đóng', cls: 'neutral' },

    unread: { label: 'Chưa đọc', cls: 'pending' },
    read: { label: 'Đã đọc', cls: 'neutral' }
  };

  function badge(status, overrideLabel) {
    var key = String(status || '').trim();
    var meta = STATUS_META[key] || STATUS_META[key.toLowerCase()] || { label: key || '—', cls: 'neutral' };
    return '<span class="adm-badge adm-badge--' + meta.cls + '">' + esc(overrideLabel || meta.label) + '</span>';
  }

  function toast(message, tone) {
    var stack = document.getElementById('admToastStack');
    if (!stack) return;
    var el = document.createElement('div');
    el.className = 'adm-toast adm-toast--' + (tone || 'info');
    el.setAttribute('role', 'status');
    var txt = document.createElement('span');
    txt.textContent = message;
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.style.cssText = 'background:none;border:0;color:#CBD5E1;cursor:pointer;font-size:16px;line-height:1;padding:0;';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', 'Đóng thông báo');
    closeBtn.addEventListener('click', function () { el.remove(); });
    el.appendChild(txt);
    el.appendChild(closeBtn);
    stack.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.remove();
    }, 4500);
  }

  function setFlashToast(message, tone) {
    try {
      global.sessionStorage.setItem(FLASH_TOAST_KEY, JSON.stringify({ message: String(message || ''), tone: tone || 'success' }));
    } catch (_) {}
  }

  function consumeFlashToast() {
    try {
      var raw = global.sessionStorage.getItem(FLASH_TOAST_KEY);
      if (!raw) return;
      global.sessionStorage.removeItem(FLASH_TOAST_KEY);
      var parsed = JSON.parse(raw);
      if (parsed && parsed.message) {
        toast(parsed.message, parsed.tone || 'success');
      }
    } catch (_) {}
  }

  function go(url, flashMsg, flashTone) {
    if (
      global.CASIC_ADMIN_APP &&
      typeof global.CASIC_ADMIN_APP.canHandleHref === 'function' &&
      typeof global.CASIC_ADMIN_APP.navigate === 'function' &&
      global.CASIC_ADMIN_APP.canHandleHref(url)
    ) {
      global.CASIC_ADMIN_APP.navigate(url, { flashMsg: flashMsg, flashTone: flashTone || 'success' });
      return;
    }
    if (flashMsg) setFlashToast(flashMsg, flashTone || 'success');
    global.location.href = url;
  }

  function renderNotFound(container, opts) {
    var o = opts || {};
    container.innerHTML =
      '<div class="adm-notfound-card">' +
        '<div style="width:52px;height:52px;margin:0 auto 14px;border-radius:14px;background:var(--adm-red-soft);color:var(--adm-red);display:inline-flex;align-items:center;justify-content:center;">' +
          '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>' +
        '</div>' +
        '<h1 class="adm-page-title" style="font-size:1.2rem;margin-bottom:6px;">' + esc(o.title || 'Không tìm thấy dữ liệu bản ghi') + '</h1>' +
        '<p class="adm-page-sub" style="margin-bottom:18px;">' + esc(o.message || 'Mã bản ghi không hợp lệ, đã bị xóa hoặc không tồn tại trong hệ thống.') + '</p>' +
        '<a class="adm-btn adm-btn--primary" href="' + esc(o.backHref || 'index.html') + '">← ' + esc(o.backLabel || 'Quay lại danh sách') + '</a>' +
      '</div>';
  }

  function renderDeletePage(container, opts) {
    var o = opts || {};
    var summaryRows = (o.summary || []).map(function (item) {
      return '<div class="adm-dl__item' + (item.full ? ' adm-dl__item--full' : '') + '"><dt>' + esc(item.label) + '</dt><dd>' + (item.rawHtml ? item.rawHtml : esc(item.value)) + '</dd></div>';
    }).join('');

    var blockBanner = o.blockMessage
      ? '<div class="adm-alert adm-alert--warning" style="margin-top:16px;"><strong>Không thể thực hiện xóa:</strong> ' + esc(o.blockMessage) + '</div>'
      : '';

    container.innerHTML =
      '<div class="adm-page-head">' +
        '<div>' +
          '<h1 class="adm-page-title">' + esc(o.pageTitle || 'Xác nhận xóa dữ liệu') + '</h1>' +
          '<p class="adm-page-sub">' + esc(o.pageSubtitle || 'Kiểm tra kỹ thông tin đối tượng trước khi xác nhận xóa khỏi hệ thống.') + '</p>' +
        '</div>' +
        '<div class="adm-page-actions">' +
          '<a class="adm-btn adm-btn--outline" href="' + esc(o.backHref || 'index.html') + '">← Quay lại danh sách</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-delete-wrap">' +
        '<div class="adm-delete-card">' +
          '<div class="adm-delete-card__head">' +
            '<span class="adm-delete-card__ico" aria-hidden="true">' +
              '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>' +
            '</span>' +
            '<div>' +
              '<h2 class="adm-delete-card__title">' + esc(o.heading || 'Bạn chắc chắn muốn xóa bản ghi này?') + '</h2>' +
              '<p class="adm-delete-card__desc">' + esc(o.warning || 'Thao tác này sẽ xóa bản ghi khỏi kho dữ liệu quản trị hiện tại và được ghi vào Nhật ký hoạt động.') + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="adm-delete-card__body">' +
            '<dl class="adm-dl">' + summaryRows + '</dl>' +
            blockBanner +
            (o.extraHtml || '') +
          '</div>' +
          '<div class="adm-delete-card__foot">' +
            '<a class="adm-btn adm-btn--outline" href="' + esc(o.backHref || 'index.html') + '">Hủy bỏ</a>' +
            (o.altActionHtml || '') +
            (!o.blockMessage
              ? '<button type="button" class="adm-btn adm-btn--danger" id="admConfirmDeleteBtn">' + esc(o.confirmLabel || 'Xác nhận xóa') + '</button>'
              : '') +
          '</div>' +
        '</div>' +
      '</div>';

    var delBtn = document.getElementById('admConfirmDeleteBtn');
    if (delBtn && typeof o.onConfirm === 'function') {
      delBtn.addEventListener('click', function () {
        delBtn.disabled = true;
        o.onConfirm(function reEnable() { delBtn.disabled = false; });
      });
    }
    if (typeof o.onMount === 'function') {
      o.onMount(container);
    }
  }

  function paginate(items, page, pageSize) {
    var list = Array.isArray(items) ? items : [];
    var size = pageSize || 8;
    var totalItems = list.length;
    var totalPages = Math.max(1, Math.ceil(totalItems / size));
    var safePage = Math.min(Math.max(1, page || 1), totalPages);
    var start = (safePage - 1) * size;
    return {
      items: list.slice(start, start + size),
      page: safePage,
      pageSize: size,
      totalItems: totalItems,
      totalPages: totalPages,
      from: totalItems === 0 ? 0 : start + 1,
      to: Math.min(start + size, totalItems)
    };
  }

  function renderPaginationHtml(pg) {
    var pages = [];
    for (var i = 1; i <= pg.totalPages; i += 1) {
      pages.push(
        '<button type="button" class="adm-page-btn' + (i === pg.page ? ' is-active' : '') + '" data-page="' + i + '">' + i + '</button>'
      );
    }
    return (
      '<div class="adm-pagination">' +
        '<span>Hiển thị <strong>' + pg.from + ' – ' + pg.to + '</strong> trên tổng số <strong>' + pg.totalItems + '</strong> bản ghi</span>' +
        '<div class="adm-pagination__btns">' +
          '<button type="button" class="adm-page-btn" data-page="' + (pg.page - 1) + '"' + (pg.page <= 1 ? ' disabled' : '') + '>‹ Trước</button>' +
          pages.join('') +
          '<button type="button" class="adm-page-btn" data-page="' + (pg.page + 1) + '"' + (pg.page >= pg.totalPages ? ' disabled' : '') + '>Sau ›</button>' +
        '</div>' +
      '</div>'
    );
  }

  function bindPagination(container, onPage) {
    if (!container) return;
    container.querySelectorAll('.adm-page-btn[data-page]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        var p = parseInt(btn.getAttribute('data-page'), 10);
        if (!isNaN(p) && typeof onPage === 'function') onPage(p);
      });
    });
  }

  function exportToExcelCsv(filename, headers, rows) {
    var escapeCsv = function (cell) {
      var str = String(cell == null ? '' : cell).replace(/\r?\n/g, ' ');
      return '"' + str.replace(/"/g, '""') + '"';
    };
    var lines = [headers.map(escapeCsv).join(',')];
    (rows || []).forEach(function (r) {
      lines.push(r.map(escapeCsv).join(','));
    });
    var csvContent = '\uFEFF' + lines.join('\r\n');
    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.csv') ? filename : (filename + '.csv');
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
    toast('Đã xuất tệp Excel (.csv): ' + a.download, 'success');
  }

  function printReportPdf() {
    window.print();
  }

  /* --------------------------------------------------------------------------
     UNIFIED ICON ROW ACTIONS (Eye / Pencil / Three-dots ⋮)
     Automatically upgrades every .adm-row-actions inside Admin tables while
     preserving all existing DOM links, data-* attributes & click listeners.
     -------------------------------------------------------------------------- */
  var ICO_ROW_EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  var ICO_ROW_EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
  var ICO_ROW_MORE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/></svg>';

  var globalMoreDismissBound = false;
  function closeAllMoreMenus() {
    document.querySelectorAll('.adm-more-menu:not([hidden])').forEach(function (m) { m.hidden = true; });
  }

  function ensureMoreDismissBound() {
    if (globalMoreDismissBound) return;
    globalMoreDismissBound = true;
    document.addEventListener('click', function () { closeAllMoreMenus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAllMoreMenus(); });
    window.addEventListener('scroll', closeAllMoreMenus, true);
    window.addEventListener('resize', closeAllMoreMenus);
  }

  function positionMoreMenu(btn, menu) {
    menu.hidden = false;
    var r = btn.getBoundingClientRect();
    var mw = menu.offsetWidth || 180;
    var mh = menu.offsetHeight || 110;
    var left = Math.max(12, Math.min(r.right - mw, window.innerWidth - mw - 12));
    var top = (r.bottom + 6 + mh > window.innerHeight - 12) ? Math.max(12, r.top - mh - 6) : (r.bottom + 6);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
  }

  function upgradeRowActions(root) {
    if (!root || !root.querySelectorAll) return;
    ensureMoreDismissBound();

    root.querySelectorAll('table .adm-row-actions:not([data-ico-upgraded="1"])').forEach(function (box) {
      var controls = Array.prototype.slice.call(box.children).filter(function (el) {
        return el.tagName === 'A' || el.tagName === 'BUTTON';
      });
      if (!controls.length) return;

      box.setAttribute('data-ico-upgraded', '1');
      box.classList.add('adm-ico-actions');

      var viewEl = null;
      var editEl = null;
      var overflowEls = [];

      controls.forEach(function (el) {
        var txt = String(el.textContent || '').trim();
        var low = txt.toLowerCase();
        var href = String(el.getAttribute('href') || '').toLowerCase();

        if (!viewEl && (
          low === 'chi tiết' || low === 'xem' || low === 'xem chi tiết' || low === 'xem hồ sơ' ||
          low === 'xử lý' || low === 'xử lý & phản hồi' || low === 'điểm danh' ||
          href.indexOf('-detail.html') !== -1
        )) {
          viewEl = el;
        } else if (!editEl && (
          low === 'sửa' || low === 'chỉnh sửa' ||
          href.indexOf('-edit.html') !== -1
        )) {
          editEl = el;
        } else {
          overflowEls.push(el);
        }
      });

      // Clear container cleanly (we will re-append the exact live nodes with their listeners intact!)
      while (box.firstChild) box.removeChild(box.firstChild);

      if (viewEl) {
        var vLabel = String(viewEl.textContent || 'Xem chi tiết').trim();
        viewEl.className = 'adm-ico-btn';
        viewEl.setAttribute('title', vLabel);
        viewEl.setAttribute('aria-label', vLabel);
        viewEl.innerHTML = ICO_ROW_EYE;
        box.appendChild(viewEl);
      }

      if (editEl) {
        var eLabel = String(editEl.textContent || 'Chỉnh sửa').trim();
        editEl.className = 'adm-ico-btn';
        editEl.setAttribute('title', eLabel);
        editEl.setAttribute('aria-label', eLabel);
        editEl.innerHTML = ICO_ROW_EDIT;
        box.appendChild(editEl);
      }

      if (overflowEls.length) {
        var wrap = document.createElement('div');
        wrap.className = 'adm-more-wrap';

        var moreBtn = document.createElement('button');
        moreBtn.type = 'button';
        moreBtn.className = 'adm-ico-btn';
        moreBtn.setAttribute('title', 'Thao tác khác');
        moreBtn.setAttribute('aria-label', 'Thao tác khác');
        moreBtn.innerHTML = ICO_ROW_MORE;

        var menu = document.createElement('div');
        menu.className = 'adm-more-menu';
        menu.hidden = true;

        overflowEls.forEach(function (item) {
          var isDanger = item.className.indexOf('danger') !== -1 ||
            String(item.textContent || '').trim().toLowerCase().indexOf('xóa') !== -1 ||
            String(item.getAttribute('href') || '').toLowerCase().indexOf('-delete.html') !== -1;
          item.className = 'adm-more-item' + (isDanger ? ' adm-more-item--danger' : '');
          item.addEventListener('click', function () { menu.hidden = true; });
          menu.appendChild(item);
        });

        moreBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          var wasOpen = !menu.hidden;
          closeAllMoreMenus();
          if (!wasOpen) positionMoreMenu(moreBtn, menu);
        });

        wrap.appendChild(moreBtn);
        wrap.appendChild(menu);
        box.appendChild(wrap);
      }
    });
  }

  /* ==========================================================================
     UNIVERSAL SEARCH BAR ENHANCER (ALL ADMIN PAGES)
     - Fixes 1-character focus-loss bug when modules re-render container.innerHTML
     - Lets Admin type full Vietnamese multi-word queries smoothly (IME-safe)
     - Injects a consistent "Tìm" button inside every .adm-search-field
     - Commits search on clicking "Tìm", pressing Enter, or clearing via (×)
     ========================================================================== */
  function commitSearchInput(rootEl, input) {
    if (!input) return;
    var inputId = input.id || '';
    var selStart = typeof input.selectionStart === 'number' ? input.selectionStart : input.value.length;
    var selEnd = typeof input.selectionEnd === 'number' ? input.selectionEnd : input.value.length;

    input.__admSearchCommit = true;
    try {
      input.dispatchEvent(new Event('input', { bubbles: true }));
    } finally {
      input.__admSearchCommit = false;
    }

    // Restore focus & caret after synchronous re-render
    if (inputId && rootEl) {
      var fresh = rootEl.querySelector('#' + inputId);
      if (fresh && fresh !== input) {
        try {
          fresh.focus({ preventScroll: true });
          if (typeof fresh.setSelectionRange === 'function') {
            var len = fresh.value.length;
            fresh.setSelectionRange(Math.min(selStart, len), Math.min(selEnd, len));
          }
        } catch (_) {}
      }
    }
  }

  function upgradeSearchFields(rootEl) {
    var root = rootEl || document;

    // Bind capture-phase guards ONCE per root container
    if (!root.__admSearchGuardsBound) {
      root.__admSearchGuardsBound = true;

      // Prevent per-keystroke container.innerHTML destruction while typing
      root.addEventListener('input', function (e) {
        var inp = e.target;
        if (!inp || inp.tagName !== 'INPUT') return;
        if (!inp.closest || !inp.closest('.adm-search-field')) return;
        if (inp.__admSearchCommit) return;
        e.stopImmediatePropagation();
      }, true);

      // Commit on Enter key (ignoring Vietnamese IME composition Enter)
      root.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || e.isComposing) return;
        var inp = e.target;
        if (!inp || inp.tagName !== 'INPUT') return;
        if (!inp.closest || !inp.closest('.adm-search-field')) return;
        e.preventDefault();
        commitSearchInput(root, inp);
      }, true);

      // Commit when user clicks the native (x) clear button on <input type="search">
      root.addEventListener('search', function (e) {
        var inp = e.target;
        if (!inp || inp.tagName !== 'INPUT') return;
        if (!inp.closest || !inp.closest('.adm-search-field')) return;
        commitSearchInput(root, inp);
      }, true);
    }

    // Inject "Tìm" button into every .adm-search-field
    var fields = root.querySelectorAll('.adm-search-field');
    fields.forEach(function (field) {
      if (field.getAttribute('data-search-upgraded') === '1') return;
      var input = field.querySelector('input');
      if (!input) return;
      field.setAttribute('data-search-upgraded', '1');

      if (!field.querySelector('.adm-search-btn')) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'adm-search-btn';
        btn.setAttribute('aria-label', 'Tìm kiếm');
        btn.textContent = 'Tìm';
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          commitSearchInput(root, input);
        });
        field.appendChild(btn);
      }
    });
  }

  global.CASIC_ADMIN_UI = {
    esc: esc,
    pad2: pad2,
    formatDateVN: formatDateVN,
    formatDateTimeVN: formatDateTimeVN,
    imgUrl: imgUrl,
    mediaKeyAttr: mediaKeyAttr,
    getQueryParam: getQueryParam,
    badge: badge,
    toast: toast,
    setFlashToast: setFlashToast,
    consumeFlashToast: consumeFlashToast,
    go: go,
    renderNotFound: renderNotFound,
    renderDeletePage: renderDeletePage,
    paginate: paginate,
    renderPaginationHtml: renderPaginationHtml,
    bindPagination: bindPagination,
    exportToExcelCsv: exportToExcelCsv,
    printReportPdf: printReportPdf,
    upgradeRowActions: upgradeRowActions,
    upgradeSearchFields: upgradeSearchFields
  };
})(window);
