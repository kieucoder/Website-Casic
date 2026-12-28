/* ============================================================================
   CASIC.VN — MODERN EDITORIAL, IMAGE-FIRST NEWS DETAIL CONTROLLER
   File: js/news-dynamic-detail.js
   - Powers chi-tiet-tin-tuc.html?slug=<slug> and ?id=<admin-id>
   - Uses unified CASIC_FRONTEND_NEWS (Admin localStorage/IndexedDB + CASIC_NEWS_DATA)
     enriched with verified sections & galleries from CASIC_NEWS_EDITORIAL
   - Fullscreen Photo Lightbox (Prev / Next / Close / ESC / Arrow keys)
   - Working Facebook, Zalo & Copy Link sharing with toast feedback
   - Local view counter per article + 3 Smart Related News cards
   - Live cross-tab sync when CASIC ADMIN updates/hides articles
   ============================================================================ */

(function () {
  'use strict';

  var root = document.getElementById('ndRoot');
  if (!root) return;

  var VIEWS_STORAGE_KEY = 'casic_news_views_v1';
  var CAT_LABELS = {
    'su-kien': 'Sự kiện',
    'tin-tuc-casic': 'Hoạt động CASIC',
    'hoat-dong': 'Hoạt động CASIC',
    'hop-tac-phat-trien': 'Hợp tác & Đối tác',
    'cong-nghe-dmst': 'Công nghệ & Đổi mới sáng tạo'
  };

  var ICO = {
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    zoom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>',
    fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1877F2"/><path d="M15.4 12.8l.45-2.9h-2.8V8.02c0-.8.39-1.57 1.64-1.57h1.27V3.98s-1.15-.2-2.26-.2c-2.31 0-3.82 1.4-3.82 3.93v2.19H7.32v2.9h2.56V19.8c.52.08 1.05.13 1.6.13s1.08-.05 1.57-.13v-7h2.35z" fill="#FFFFFF"/></svg>',
    zalo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="6" fill="#0068FF"/><path d="M12 4.5C7.6 4.5 4 7.7 4 11.65c0 2.25 1.18 4.26 3.02 5.57-.1.93-.5 1.91-.98 2.54-.11.15.01.36.2.33 1.37-.24 2.75-.73 3.68-1.3.67.15 1.37.23 2.08.23 4.4 0 8-3.2 8-7.37S16.4 4.5 12 4.5z" fill="#FFFFFF"/><text x="12" y="13.4" text-anchor="middle" fill="#0068FF" font-family="Be Vietnam Pro,Arial,sans-serif" font-size="5.6" font-weight="800">Zalo</text></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    arrowLeft: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>',
    arrowRight: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>'
  };

  var lightboxImages = [];
  var lightboxIndex = 0;
  var lightboxBound = false;
  var toastTimer = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    var el = document.getElementById('ndToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-show');
    }, 3000);
  }

  function getCategoryLabel(art) {
    if (art.categoryLabel) return art.categoryLabel;
    return CAT_LABELS[art.category] || 'Hoạt động CASIC';
  }

  function getDetailHref(art) {
    if (art.fromAdmin && art.adminId && art.url && art.url.indexOf('chi-tiet-tin-tuc.html') === 0) {
      return art.url;
    }
    if (art.slug) return 'chi-tiet-tin-tuc.html?slug=' + encodeURIComponent(art.slug);
    return 'chi-tiet-tin-tuc.html?id=' + encodeURIComponent(art.id);
  }

  function trackAndGetViews(articleKey) {
    try {
      var raw = localStorage.getItem(VIEWS_STORAGE_KEY);
      var map = raw ? (JSON.parse(raw) || {}) : {};
      var sessKey = 'casic_viewed_news_' + articleKey;
      var current = parseInt(map[articleKey], 10) || 0;
      if (!sessionStorage.getItem(sessKey)) {
        current += 1;
        map[articleKey] = current;
        localStorage.setItem(VIEWS_STORAGE_KEY, JSON.stringify(map));
        sessionStorage.setItem(sessKey, '1');
      }
      return current;
    } catch (_) {
      return 0;
    }
  }

  function buildShareButtonsHtml(compact) {
    return (
      '<button type="button" class="nd-share-chip nd-share-chip--fb" data-nd-share="facebook" aria-label="Chia sẻ lên Facebook">' +
        ICO.fb + '<span>Facebook</span>' +
      '</button>' +
      '<button type="button" class="nd-share-chip nd-share-chip--zalo" data-nd-share="zalo" aria-label="Chia sẻ qua Zalo">' +
        ICO.zalo + '<span>Zalo</span>' +
      '</button>' +
      '<button type="button" class="nd-share-chip" data-nd-share="copy" aria-label="Sao chép liên kết bài viết">' +
        ICO.link + '<span>' + (compact ? 'Sao chép' : 'Sao chép liên kết') + '</span>' +
      '</button>'
    );
  }

  function pickRelatedArticles(currentArt) {
    var api = window.CASIC_FRONTEND_NEWS;
    var all = (api && typeof api.getMergedArticles === 'function')
      ? api.getMergedArticles(window.CASIC_NEWS_DATA || [])
      : (window.CASIC_NEWS_DATA || []).slice();

    var curSlug = String(currentArt.slug || '').toLowerCase();
    var curId = String(currentArt.id || '').toLowerCase();
    var curImg = String(currentArt.image || '').split('/').pop().toLowerCase();
    var curTags = new Set((currentArt.tags || []).map(function (t) { return String(t).toLowerCase(); }));

    var candidates = all.filter(function (a) {
      if (!a) return false;
      if (curSlug && String(a.slug || '').toLowerCase() === curSlug) return false;
      if (curId && String(a.id || '').toLowerCase() === curId) return false;
      return true;
    });

    // Score by same category + overlapping tags + recency
    candidates.sort(function (a, b) {
      var score = function (item) {
        var s = 0;
        if (item.category && item.category === currentArt.category) s += 10;
        (item.tags || []).forEach(function (t) {
          if (curTags.has(String(t).toLowerCase())) s += 3;
        });
        return s;
      };
      var diff = score(b) - score(a);
      if (diff !== 0) return diff;
      return (a.order || 999) - (b.order || 999);
    });

    // Prefer distinct cover images across the 3 related cards
    var picked = [];
    var usedImgs = new Set(curImg ? [curImg] : []);
    candidates.forEach(function (item) {
      if (picked.length >= 3) return;
      var imgName = String(item.image || '').split('/').pop().toLowerCase();
      if (imgName && usedImgs.has(imgName)) return;
      if (imgName) usedImgs.add(imgName);
      picked.push(item);
    });
    if (picked.length < 3) {
      candidates.forEach(function (item) {
        if (picked.length >= 3) return;
        if (picked.indexOf(item) === -1) picked.push(item);
      });
    }
    return picked.slice(0, 3);
  }

  function normalizePublicAssetPath(src) {
    var s = String(src || '').trim();
    if (!s) return '';
    s = s.replace(/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//i, '');
    if (/^(https?:\/\/|data:|blob:)/i.test(s)) return s;
    var clean = s.replace(/^(\.\.\/)+/, '').replace(/^\/+/, '');
    if (clean.indexOf('uploads/') === 0 && window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.resolveRelativePath === 'function') {
      return window.CASIC_MEDIA_STORE.resolveRelativePath(clean, false);
    }
    return clean;
  }

  function sanitizeRichHtml(rawHtml) {
    if (!rawHtml) return '';
    var allowedTags = new Set([
      'H1', 'H2', 'H3', 'H4', 'P', 'BR', 'HR', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'SUB', 'SUP',
      'UL', 'OL', 'LI', 'BLOCKQUOTE', 'FIGURE', 'FIGCAPTION', 'IMG',
      'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD',
      'A', 'DIV', 'SPAN', 'IFRAME', 'VIDEO', 'SOURCE'
    ]);
    var allowedAttrs = new Set([
      'src', 'alt', 'title', 'href', 'target', 'rel', 'class', 'style',
      'data-media-key', 'controls', 'allow', 'allowfullscreen', 'frameborder', 'loading', 'type'
    ]);
    var tpl = document.createElement('template');
    tpl.innerHTML = String(rawHtml);

    function walk(node) {
      var children = Array.prototype.slice.call(node.childNodes || []);
      children.forEach(function (child) {
        if (child.nodeType === 1) {
          var tag = child.tagName.toUpperCase();
          if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'OBJECT' || tag === 'EMBED') {
            child.remove();
            return;
          }
          if (!allowedTags.has(tag)) {
            while (child.firstChild) node.insertBefore(child.firstChild, child);
            child.remove();
            return;
          }
          Array.prototype.slice.call(child.attributes || []).forEach(function (attr) {
            var name = attr.name.toLowerCase();
            var val = String(attr.value || '').trim();
            if (name.indexOf('on') === 0 || !allowedAttrs.has(name)) {
              child.removeAttribute(attr.name);
              return;
            }
            if ((name === 'href' || name === 'src') && /^\s*javascript:/i.test(val)) {
              child.removeAttribute(attr.name);
              return;
            }
            if (name === 'src' && tag === 'IMG') {
              child.setAttribute('src', normalizePublicAssetPath(val));
            }
            if (name === 'style') {
              // Keep safe alignment & sizing rules only
              if (/expression|url\s*\(/i.test(val)) child.removeAttribute('style');
            }
          });
          if (tag === 'A' && child.getAttribute('target') === '_blank') {
            child.setAttribute('rel', 'noopener noreferrer');
          }
          walk(child);
        }
      });
    }
    walk(tpl.content);
    return tpl.innerHTML;
  }

  function buildFallbackEditorial(art) {
    var rawParas = String(art.content || art.summary || '')
      .split(/\n+/)
      .map(function (p) { return p.trim(); })
      .filter(Boolean);
    var lead = art.summary || rawParas[0] || '';
    var bodyParas = rawParas.length > 1 ? rawParas.slice(1) : (art.summary && rawParas[0] && rawParas[0] !== art.summary ? rawParas : []);
    var sections = [];
    if (!art.contentHtml && bodyParas.length > 0) {
      sections.push({
        heading: 'Nội dung chi tiết',
        paragraphs: bodyParas
      });
    }
    var gal = Array.isArray(art.gallery)
      ? art.gallery.map(function (g) {
          if (!g) return null;
          return {
            src: normalizePublicAssetPath(g.url || g.src || ''),
            mediaKey: g.mediaKey || '',
            caption: g.caption || ''
          };
        }).filter(function (g) { return g && (g.src || g.mediaKey); })
      : [];
    return {
      lead: lead,
      coverCaption: art.location ? (art.title + ' — ' + art.location) : '',
      highlights: [],
      sections: sections,
      richHtml: art.contentHtml ? sanitizeRichHtml(art.contentHtml) : '',
      gallery: gal
    };
  }

  function renderNotFound(reasonTitle, reasonDesc) {
    document.title = 'Không tìm thấy bài viết — CASIC.VN';
    root.innerHTML =
      '<div class="nd-crumb-bar">' +
        '<div class="nd-crumb-bar__inner">' +
          '<nav class="nd-crumb" aria-label="Điều hướng đường dẫn">' +
            '<a href="index.html">Trang chủ</a><span class="nd-crumb__sep">/</span>' +
            '<a href="tin-tuc.html">Tin tức</a><span class="nd-crumb__sep">/</span>' +
            '<span class="nd-crumb__cur">Không tìm thấy bài viết</span>' +
          '</nav>' +
        '</div>' +
      '</div>' +
      '<div style="padding:0 16px;">' +
        '<div class="nd-notfound">' +
          '<div class="nd-notfound__icon" aria-hidden="true">' +
            '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>' +
          '</div>' +
          '<h1>' + esc(reasonTitle || 'Không tìm thấy bài viết') + '</h1>' +
          '<p>' + esc(reasonDesc || 'Bài viết bạn đang tìm không tồn tại, đã được di chuyển hoặc hiện chưa được xuất bản công khai trên hệ thống CASIC.') + '</p>' +
          '<a class="nd-back-btn" href="tin-tuc.html">' + ICO.arrowLeft + '<span>QUAY LẠI TIN TỨC</span></a>' +
        '</div>' +
      '</div>';
  }

  function openLightbox(index) {
    if (!lightboxImages.length) return;
    lightboxIndex = (index + lightboxImages.length) % lightboxImages.length;
    var lb = document.getElementById('ndLightbox');
    var imgEl = document.getElementById('ndLbImg');
    var capEl = document.getElementById('ndLbCaption');
    var cntEl = document.getElementById('ndLbCounter');
    var prevBtn = document.getElementById('ndLbPrev');
    var nextBtn = document.getElementById('ndLbNext');
    if (!lb || !imgEl) return;

    var cur = lightboxImages[lightboxIndex];
    imgEl.src = cur.src;
    imgEl.alt = cur.caption || 'Hình ảnh hoạt động CASIC';
    if (capEl) capEl.textContent = cur.caption || '';
    if (cntEl) cntEl.textContent = (lightboxIndex + 1) + ' / ' + lightboxImages.length;
    var single = lightboxImages.length <= 1;
    if (prevBtn) prevBtn.hidden = single;
    if (nextBtn) nextBtn.hidden = single;

    lb.hidden = false;
    requestAnimationFrame(function () {
      lb.classList.add('is-open');
    });
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    var lb = document.getElementById('ndLightbox');
    if (!lb || lb.hidden) return;
    lb.classList.remove('is-open');
    document.body.style.overflow = '';
    setTimeout(function () { lb.hidden = true; }, 180);
  }

  function bindLightboxOnce() {
    if (lightboxBound) return;
    lightboxBound = true;
    var lb = document.getElementById('ndLightbox');
    var closeBtn = document.getElementById('ndLbClose');
    var prevBtn = document.getElementById('ndLbPrev');
    var nextBtn = document.getElementById('ndLbNext');
    if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
    if (prevBtn) prevBtn.addEventListener('click', function () { openLightbox(lightboxIndex - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { openLightbox(lightboxIndex + 1); });
    if (lb) {
      lb.addEventListener('click', function (e) {
        if (e.target === lb) closeLightbox();
      });
    }
    document.addEventListener('keydown', function (e) {
      var box = document.getElementById('ndLightbox');
      if (!box || box.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') openLightbox(lightboxIndex - 1);
      else if (e.key === 'ArrowRight') openLightbox(lightboxIndex + 1);
    });
  }

  function fallbackExecCopy(text) {
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;width:2px;height:2px;padding:0;border:0;opacity:0;pointer-events:none;';
        document.body.appendChild(ta);
        if (typeof ta.focus === 'function') {
          try { ta.focus({ preventScroll: true }); } catch (_) { ta.focus(); }
        }
        ta.select();
        ta.setSelectionRange(0, text.length);
        var ok = document.execCommand('copy');
        ta.remove();
        if (ok) resolve();
        else reject(new Error('execCommand copy failed'));
      } catch (err) {
        reject(err);
      }
    });
  }

  function copyText(text) {
    if (window.isSecureContext && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackExecCopy(text);
      });
    }
    return fallbackExecCopy(text);
  }

  function bindShareHandlers(articleTitle) {
    root.querySelectorAll('[data-nd-share]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var type = btn.getAttribute('data-nd-share');
        var url = window.location.href;
        if (type === 'facebook') {
          window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url), '_blank', 'noopener,noreferrer,width=640,height=520');
        } else if (type === 'zalo') {
          copyText(url).catch(function () {});
          window.open('https://zalo.me/share?url=' + encodeURIComponent(url) + '&title=' + encodeURIComponent(articleTitle || ''), '_blank', 'noopener,noreferrer,width=640,height=560');
          showToast('Đã mở chia sẻ Zalo và sao chép liên kết bài viết!');
        } else if (type === 'copy') {
          copyText(url).then(function () {
            btn.classList.add('is-copied');
            showToast('Đã sao chép liên kết bài viết vào bộ nhớ tạm!');
            setTimeout(function () { btn.classList.remove('is-copied'); }, 2200);
          }).catch(function () {
            showToast('Không thể tự động sao chép, vui lòng sao chép trên thanh địa chỉ.');
          });
        }
      });
    });
  }

  function initScrollReveal() {
    var nodes = root.querySelectorAll('.nd-reveal');
    if (!nodes.length) return;
    if (typeof IntersectionObserver !== 'function') {
      nodes.forEach(function (n) { n.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -30px 0px', threshold: 0.06 });
    nodes.forEach(function (n) { io.observe(n); });
  }

  function initProgressBar() {
    var bar = document.getElementById('ndProgressBar');
    if (!bar || bar.dataset.bound) return;
    bar.dataset.bound = '1';
    window.addEventListener('scroll', function () {
      var doc = document.documentElement;
      var max = Math.max(1, doc.scrollHeight - window.innerHeight);
      var pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
      bar.style.width = pct.toFixed(1) + '%';
    }, { passive: true });
  }

  function render() {
    var params = new URLSearchParams(window.location.search || '');
    var previewParam = (params.get('preview') || '').trim().toLowerCase();
    var isPreviewMode = previewParam === 'draft' || previewParam === '1' || previewParam === 'true';
    var key = (params.get('slug') || params.get('id') || '').trim();
    var api = window.CASIC_FRONTEND_NEWS;
    var art = null;

    if (previewParam === 'draft') {
      try {
        var rawDraft = localStorage.getItem('casic_news_preview_draft_v1');
        var parsedDraft = rawDraft ? JSON.parse(rawDraft) : null;
        if (parsedDraft) {
          art = (api && typeof api.toPublicArticle === 'function')
            ? api.toPublicArticle(parsedDraft, 0, null)
            : parsedDraft;
          art.isPreview = true;
        }
      } catch (_) {}
      if (!art) {
        renderNotFound('Chưa có dữ liệu xem trước', 'Vui lòng nhấn nút "Xem trước" từ trang soạn thảo bài viết trong CASIC ADMIN.');
        return;
      }
    } else {
      if (!key) {
        renderNotFound('Không tìm thấy bài viết', 'Đường dẫn chưa chỉ định mã hoặc tên bài viết. Vui lòng chọn một bài viết từ danh sách Tin tức CASIC.');
        return;
      }
      art = (api && typeof api.getArticleForDetailPage === 'function')
        ? api.getArticleForDetailPage(key, { allowPreview: isPreviewMode })
        : (window.CASIC_NEWS_DATA || []).find(function (a) { return a && (a.slug === key || String(a.id) === key); });
    }

    if (!art || art.hidden) {
      renderNotFound(
        art && art.hidden ? 'Bài viết chưa hiển thị công khai' : 'Không tìm thấy bài viết',
        art && art.hidden
          ? 'Bài viết này đang ở trạng thái bản nháp hoặc đã được quản trị viên ẩn khỏi cổng tin tức.'
          : 'Bài viết bạn tìm kiếm không tồn tại hoặc đã bị gỡ bỏ khỏi hệ thống.'
      );
      return;
    }

    // Merge rich verified editorial structure (sections, highlights, gallery) if available
    var editorialStore = window.CASIC_NEWS_EDITORIAL || {};
    var ed = (art.slug && editorialStore[art.slug] && !art.editedInAdmin && !art.contentHtml)
      ? editorialStore[art.slug]
      : buildFallbackEditorial(art);

    var catLabel = getCategoryLabel(art);
    var views = isPreviewMode ? 0 : trackAndGetViews(art.slug || String(art.id));
    var seoTitle = (art.seo && art.seo.title) ? art.seo.title : (art.title + ' — Tin tức CASIC.VN');
    document.title = (isPreviewMode ? '[XEM TRƯỚC] ' : '') + seoTitle;

    var metaDesc = document.querySelector('meta[name="description"]');
    var seoDesc = (art.seo && art.seo.description) || ed.lead || art.summary || '';
    if (metaDesc && seoDesc) {
      metaDesc.setAttribute('content', seoDesc.slice(0, 160));
    }

    // Build unified Lightbox image registry (Cover + Inline Figures + Activity Gallery)
    lightboxImages = [];
    var coverSrc = art.image || '';
    var coverMediaKeyAttr = art.imageMediaKey ? (' data-media-key="' + esc(art.imageMediaKey) + '"') : '';
    var coverLbIdx = -1;
    if (coverSrc || art.imageMediaKey) {
      coverLbIdx = lightboxImages.length;
      lightboxImages.push({
        src: coverSrc || 'image/news/featured/f5-10.jpg',
        caption: ed.coverCaption || art.title
      });
    }

    // E. Highlights HTML (strictly real extracted highlights only)
    var highlightsHtml = '';
    if (Array.isArray(ed.highlights) && ed.highlights.length > 0) {
      highlightsHtml = ed.highlights.map(function (hl) {
        return (
          '<aside class="nd-highlight-box nd-reveal" aria-label="' + esc(hl.title || 'Điểm nhấn thông tin') + '">' +
            '<div class="nd-highlight-box__head">' +
              '<span class="nd-highlight-box__dot" aria-hidden="true"></span>' +
              '<h2 class="nd-highlight-box__title">' + esc(hl.title || 'Điểm nhấn thông tin') + '</h2>' +
            '</div>' +
            '<ul class="nd-highlight-list">' +
              (hl.items || []).map(function (li) { return '<li>' + esc(li) + '</li>'; }).join('') +
            '</ul>' +
          '</aside>'
        );
      }).join('');
    }

    // E. Structured Editorial Sections + Interleaved Figures
    var sectionsHtml = (ed.sections || []).map(function (sec) {
      var figHtml = '';
      if (sec.figure && sec.figure.src) {
        var figIdx = lightboxImages.length;
        lightboxImages.push({ src: sec.figure.src, caption: sec.figure.caption || sec.heading || art.title });
        figHtml =
          '<figure class="nd-inline-figure nd-reveal">' +
            '<div class="nd-inline-frame" data-lb-open="' + figIdx + '" role="button" tabindex="0" aria-label="Phóng to hình ảnh: ' + esc(sec.figure.caption || sec.heading) + '">' +
              '<img src="' + esc(sec.figure.src) + '" alt="' + esc(sec.figure.caption || sec.heading || art.title) + '" loading="lazy">' +
              '<span class="nd-zoom-badge">' + ICO.zoom + '<span>Phóng to</span></span>' +
            '</div>' +
            (sec.figure.caption ? '<figcaption class="nd-figcaption">' + esc(sec.figure.caption) + '</figcaption>' : '') +
          '</figure>';
      }

      var bulletsHtml = '';
      if (Array.isArray(sec.bullets) && sec.bullets.length > 0) {
        bulletsHtml =
          (sec.bulletsTitle ? '<h3 class="nd-bullets-title">' + esc(sec.bulletsTitle) + '</h3>' : '') +
          '<ul class="nd-bullets">' +
            sec.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') +
          '</ul>';
      }

      return (
        '<section class="nd-section nd-reveal">' +
          (sec.heading ? '<h2 class="nd-section__heading">' + esc(sec.heading) + '</h2>' : '') +
          (sec.paragraphs || []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
          bulletsHtml +
          (sec.quote ? '<blockquote class="nd-quote">“' + esc(sec.quote) + '”</blockquote>' : '') +
          figHtml +
        '</section>'
      );
    }).join('');

    // F. Activity Gallery (ONLY rendered when article has additional verified photos!)
    var gallery = Array.isArray(ed.gallery) ? ed.gallery.filter(function (g) { return g && (g.src || g.mediaKey); }) : [];
    var galleryHtml = '';
    if (gallery.length > 0) {
      var gridMod = gallery.length === 2
        ? 'nd-gallery-grid--2'
        : (gallery.length === 3
          ? 'nd-gallery-grid--3'
          : (gallery.length === 4 ? 'nd-gallery-grid--4' : 'nd-gallery-grid--many'));

      var tilesHtml = gallery.map(function (g) {
        var gIdx = lightboxImages.length;
        var gSrc = g.src || 'image/news/featured/f5-10.jpg';
        var gMediaAttr = g.mediaKey ? (' data-media-key="' + esc(g.mediaKey) + '"') : '';
        lightboxImages.push({ src: gSrc, caption: g.caption || art.title });
        return (
          '<figure class="nd-gal-tile" data-lb-open="' + gIdx + '" role="button" tabindex="0" aria-label="Xem ảnh lớn: ' + esc(g.caption || art.title) + '">' +
            '<img src="' + esc(gSrc) + '"' + gMediaAttr + ' data-lb-sync-idx="' + gIdx + '" alt="' + esc(g.caption || art.title) + '" loading="lazy">' +
            (g.caption ? '<figcaption class="nd-gal-tile__cap">' + esc(g.caption) + '</figcaption>' : '') +
          '</figure>'
        );
      }).join('');

      galleryHtml =
        '<section class="nd-gallery-section nd-reveal" aria-labelledby="ndGalleryTitle">' +
          '<div class="nd-section-head">' +
            '<div>' +
              '<span class="nd-eyebrow">THƯ VIỆN ẢNH THỰC TẾ</span>' +
              '<h2 class="nd-block-title" id="ndGalleryTitle">HÌNH ẢNH HOẠT ĐỘNG</h2>' +
            '</div>' +
            '<span class="nd-count-pill">' + String(gallery.length).padStart(2, '0') + ' ảnh • Nhấn ảnh để phóng to</span>' +
          '</div>' +
          '<div class="nd-gallery-grid ' + gridMod + '">' + tilesHtml + '</div>' +
        '</section>';
    }

    // G. Article Tags (ONLY rendered when article has real tags)
    var realTags = Array.isArray(art.tags)
      ? art.tags.map(function (t) { return String(t || '').trim(); }).filter(function (t) { return t && t.toLowerCase() !== 'tin tức'; })
      : [];
    var tagsHtml = realTags.length
      ? '<div class="nd-tags">' +
          '<span class="nd-tags__label">Từ khóa:</span>' +
          realTags.map(function (t) {
            return '<a class="nd-tag-chip" href="tin-tuc.html?q=' + encodeURIComponent(t) + '">#' + esc(t) + '</a>';
          }).join('') +
        '</div>'
      : '';

    // I. Related News (3 Cards)
    var related = pickRelatedArticles(art);
    var relatedHtml = related.length
      ? '<section class="nd-related-band" aria-labelledby="ndRelatedHeading">' +
          '<div class="nd-related-inner">' +
            '<div class="nd-section-head">' +
              '<div>' +
                '<span class="nd-eyebrow">KHÁM PHÁ THÊM</span>' +
                '<h2 class="nd-block-title" id="ndRelatedHeading">TIN TỨC LIÊN QUAN</h2>' +
              '</div>' +
            '</div>' +
            '<div class="nd-related-grid">' +
              related.map(function (rel) {
                var relHref = getDetailHref(rel);
                var relMediaKey = rel.imageMediaKey ? (' data-media-key="' + esc(rel.imageMediaKey) + '"') : '';
                return (
                  '<article class="nd-rel-card nd-reveal">' +
                    '<a class="nd-rel-card__media" href="' + esc(relHref) + '" aria-label="' + esc(rel.title) + '">' +
                      '<img src="' + esc(rel.image || 'image/news/featured/f5-10.jpg') + '"' + relMediaKey + ' alt="' + esc(rel.title) + '" loading="lazy">' +
                    '</a>' +
                    '<div class="nd-rel-card__body">' +
                      '<div class="nd-rel-card__meta">' +
                        '<span class="nd-rel-card__cat">' + esc(getCategoryLabel(rel)) + '</span>' +
                        '<time>' + esc(rel.date || '') + '</time>' +
                      '</div>' +
                      '<h3 class="nd-rel-card__title"><a href="' + esc(relHref) + '">' + esc(rel.title) + '</a></h3>' +
                      '<a class="nd-rel-card__link" href="' + esc(relHref) + '"><span>Xem chi tiết</span>' + ICO.arrowRight + '</a>' +
                    '</div>' +
                  '</article>'
                );
              }).join('') +
            '</div>' +
            '<div class="nd-back-wrap">' +
              '<a class="nd-back-btn" href="tin-tuc.html">' + ICO.arrowLeft + '<span>QUAY LẠI TIN TỨC</span></a>' +
            '</div>' +
          '</div>' +
        '</section>'
      : '<div class="nd-back-wrap" style="padding-bottom:56px;"><a class="nd-back-btn" href="tin-tuc.html">' + ICO.arrowLeft + '<span>QUAY LẠI TIN TỨC</span></a></div>';

    var previewBannerHtml = (isPreviewMode || art.isPreview)
      ? '<div class="nd-preview-banner" style="background:#FFFBEB;border-bottom:2px solid #F59E0B;color:#92400E;padding:10px 18px;font-size:0.88rem;font-weight:600;text-align:center;">' +
          'CHẾ ĐỘ XEM TRƯỚC BÀI VIẾT — ' +
          (art.status === 'published' ? 'Bài viết đang ở trạng thái Đã xuất bản.' : 'Bài viết này chưa xuất bản công khai trên cổng tin tức CASIC.') +
        '</div>'
      : '';

    var richBodyHtml = ed.richHtml
      ? '<div class="nd-rich-body nd-section nd-reveal">' + ed.richHtml + '</div>'
      : '';

    root.innerHTML =
      previewBannerHtml +
      // A. Breadcrumb
      '<div class="nd-crumb-bar">' +
        '<div class="nd-crumb-bar__inner">' +
          '<nav class="nd-crumb" aria-label="Điều hướng đường dẫn">' +
            '<a href="index.html">Trang chủ</a>' +
            '<span class="nd-crumb__sep" aria-hidden="true">/</span>' +
            '<a href="tin-tuc.html">Tin tức</a>' +
            '<span class="nd-crumb__sep" aria-hidden="true">/</span>' +
            '<span class="nd-crumb__cur" aria-current="page">Chi tiết tin tức</span>' +
          '</nav>' +
          '<a class="nd-crumb__back" href="tin-tuc.html">' + ICO.arrowLeft + '<span>Danh sách tin tức</span></a>' +
        '</div>' +
      '</div>' +

      '<article>' +
        // B. Article Header
        '<header class="nd-article-header">' +
          '<div class="nd-cat-row">' +
            '<a class="nd-cat-pill" href="tin-tuc.html?category=' + encodeURIComponent(art.category || 'all') + '">' + esc(catLabel) + '</a>' +
          '</div>' +
          '<h1 class="nd-title">' + esc(art.title) + '</h1>' +
          '<div class="nd-meta-bar">' +
            '<div class="nd-meta-list">' +
              (art.date ? '<span class="nd-meta-item">' + ICO.calendar + '<span>Ngày đăng: <strong>' + esc(art.date) + '</strong></span></span>' : '') +
              '<span class="nd-meta-item">' + ICO.building + '<span>Đơn vị: <strong>' + esc(art.sourceLabel || 'CASIC TP. Cần Thơ') + '</strong></span></span>' +
              (views > 0 ? '<span class="nd-meta-item">' + ICO.eye + '<span>Lượt xem: <strong>' + views + '</strong></span></span>' : '') +
            '</div>' +
            '<div class="nd-header-share" aria-label="Chia sẻ nhanh bài viết">' + buildShareButtonsHtml(true) + '</div>' +
          '</div>' +
        '</header>' +

        // C. Featured Image
        (coverLbIdx >= 0
          ? '<section class="nd-cover-section" aria-label="Hình ảnh đại diện bài viết">' +
              '<figure class="nd-cover-figure">' +
                '<div class="nd-cover-frame" data-lb-open="' + coverLbIdx + '" role="button" tabindex="0" aria-label="Xem phóng to ảnh đại diện">' +
                  '<img id="ndCoverImg" src="' + esc(coverSrc || 'image/news/featured/f5-10.jpg') + '"' + coverMediaKeyAttr + ' alt="' + esc(art.title) + '" fetchpriority="high">' +
                  '<span class="nd-zoom-badge">' + ICO.zoom + '<span>Xem phóng to</span></span>' +
                '</div>' +
                (ed.coverCaption ? '<figcaption class="nd-figcaption">' + esc(ed.coverCaption) + '</figcaption>' : '') +
              '</figure>' +
            '</section>'
          : '') +

        // D. Introduction (Sapo) & E. Structured Content
        '<div class="nd-body-col">' +
          (ed.lead ? '<p class="nd-sapo">' + esc(ed.lead) + '</p>' : '') +
          highlightsHtml +
          richBodyHtml +
          sectionsHtml +
        '</div>' +

        // F. Activity Gallery
        galleryHtml +

        // G. Tags & H. Share Article
        '<footer class="nd-article-foot">' +
          tagsHtml +
          '<div class="nd-share-card">' +
            '<div>' +
              '<strong class="nd-share-card__title">Chia sẻ bài viết này</strong>' +
              '<span class="nd-share-card__sub">Lan tỏa thông tin đổi mới sáng tạo từ CASIC TP. Cần Thơ</span>' +
            '</div>' +
            '<div class="nd-share-card__actions">' + buildShareButtonsHtml(false) + '</div>' +
          '</div>' +
          (art.sourceUrl
            ? '<div class="nd-source-note">' +
                '<span>Đơn vị nguồn: <strong>' + esc(art.sourceLabel || 'CASIC') + '</strong></span>' +
                '<a href="' + esc(art.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Xem nguồn bài viết gốc trên casic.vn →</a>' +
              '</div>'
            : '') +
        '</footer>' +
      '</article>' +

      // I. Related News & J. Back to News
      relatedHtml;

    // Hydrate IndexedDB uploaded images if article came from CASIC ADMIN
    if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      window.CASIC_MEDIA_STORE.hydrateImages(root);
      // Sync hydrated blob URLs into lightbox registry if needed
      setTimeout(function () {
        var coverEl = document.getElementById('ndCoverImg');
        if (coverEl && coverLbIdx >= 0 && coverEl.src) {
          lightboxImages[coverLbIdx].src = coverEl.src;
        }
        root.querySelectorAll('img[data-lb-sync-idx]').forEach(function (imgEl) {
          var idx = parseInt(imgEl.getAttribute('data-lb-sync-idx'), 10);
          if (!isNaN(idx) && lightboxImages[idx] && imgEl.src) {
            lightboxImages[idx].src = imgEl.src;
          }
        });
      }, 300);
    }

    // Bind Lightbox triggers
    root.querySelectorAll('[data-lb-open]').forEach(function (el) {
      var open = function () {
        var idx = parseInt(el.getAttribute('data-lb-open'), 10);
        if (!isNaN(idx)) openLightbox(idx);
      };
      el.addEventListener('click', open);
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });

    bindLightboxOnce();
    bindShareHandlers(art.title);
    initScrollReveal();
    initProgressBar();
  }

  render();

  if (window.CASIC_FRONTEND_NEWS && typeof window.CASIC_FRONTEND_NEWS.subscribe === 'function') {
    window.CASIC_FRONTEND_NEWS.subscribe(function () {
      render();
    });
  }
})();
