/* ==========================================================================
   CASIC.VN — PREMIUM EDITORIAL ARTICLE DETAIL CONTROLLER (js/news-detail.js)
   Features:
   1. Reading Progress Hairline
   2. Modern Asymmetric Bento Gallery Upgrade + Fullscreen Lightbox (Keys + Swipe)
   3. Complete Social Sharing (Facebook, Zalo, Copy Link w/ Toast, Print)
   4. Related News Engine (4 Cards from window.CASIC_NEWS_DATA prioritizing same
      category & shared tags, with Cover, Badge, Title, Date, Summary, Xem Chi Tiết)
   5. Subtle Scroll Reveal Observer (prefers-reduced-motion safe)
   ========================================================================== */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const articleEl = document.getElementById('casicArticleMain');
  const proseEl = articleEl ? articleEl.querySelector('.article-prose') : null;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* --------------------------------------------------------------------------
     1. Toast Helper & Working Social Sharing (Facebook / Zalo / Copy / Print)
     -------------------------------------------------------------------------- */
  const toastEl = document.getElementById('newsToast');
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2800);
  }

  function handleShareAction(type) {
    const currentUrl = window.location.href;
    const encoded = encodeURIComponent(currentUrl);
    if (type === 'facebook') {
      window.open('https://www.facebook.com/sharer/sharer.php?u=' + encoded, '_blank', 'noopener,noreferrer,width=640,height=460');
    } else if (type === 'zalo') {
      window.open('https://sp.zalo.me/share_inline?link=' + encoded, '_blank', 'noopener,noreferrer,width=640,height=540');
    } else if (type === 'linkedin') {
      window.open('https://www.linkedin.com/sharing/share-offsite/?url=' + encoded, '_blank', 'noopener,noreferrer,width=640,height=540');
    } else if (type === 'print') {
      window.print();
    } else if (type === 'copy') {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(currentUrl).then(function () {
          showToast('Đã sao chép liên kết bài viết!');
        }).catch(function () {
          fallbackCopy(currentUrl);
        });
      } else {
        fallbackCopy(currentUrl);
      }
    }
  }

  function fallbackCopy(text) {
    const tmp = document.createElement('input');
    tmp.value = text;
    tmp.setAttribute('readonly', '');
    tmp.style.position = 'fixed';
    tmp.style.opacity = '0';
    document.body.appendChild(tmp);
    tmp.select();
    try {
      document.execCommand('copy');
      showToast('Đã sao chép liên kết bài viết!');
    } catch (_) {
      showToast('Vui lòng sao chép liên kết từ thanh địa chỉ trình duyệt.');
    }
    document.body.removeChild(tmp);
  }

  document.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-share]');
    if (!btn) return;
    e.preventDefault();
    handleShareAction(btn.getAttribute('data-share'));
  });

  /* --------------------------------------------------------------------------
     2. Bento Grid Gallery Enhancement (Automatic for 3+ Photo Galleries)
     -------------------------------------------------------------------------- */
  if (proseEl) {
    proseEl.querySelectorAll('.article-gallery').forEach(function (gal) {
      const grid = gal.querySelector('.article-gallery__grid');
      const items = grid ? Array.from(grid.querySelectorAll('.article-gallery__item')) : [];
      if (!grid || !items.length) return;

      if (items.length >= 3) {
        grid.classList.add('is-bento');
      }

      // Add clean editorial gallery header with verified photo count
      let head = gal.querySelector('.ed-gallery-head');
      if (!head) {
        head = document.createElement('div');
        head.className = 'ed-gallery-head';
        const existingTitle = gal.querySelector('.article-gallery__title');
        if (existingTitle) {
          head.appendChild(existingTitle);
        } else {
          const h3 = document.createElement('h3');
          h3.className = 'article-gallery__title';
          h3.textContent = 'Thư viện hình ảnh thực tế';
          head.appendChild(h3);
        }
        const badge = document.createElement('span');
        badge.className = 'ed-gallery-count';
        badge.textContent = items.length + ' hình ảnh thực tế';
        head.appendChild(badge);
        gal.insertBefore(head, grid);

        // Prevent exact duplicate text between gallery title and bottom figcaption
        const titleEl = head.querySelector('.article-gallery__title');
        const capEl = gal.querySelector('.article-gallery__caption');
        if (titleEl && capEl) {
          const tNorm = titleEl.textContent.trim().toLowerCase();
          const cNorm = capEl.textContent.trim().toLowerCase();
          if (tNorm && cNorm === tNorm) {
            capEl.textContent = 'Nhấn vào từng ảnh để xem phóng to toàn màn hình (hỗ trợ phím ← / → để chuyển ảnh).';
          }
        }
      }
    });
  }

  /* --------------------------------------------------------------------------
     3. Reading Progress Bar (Top Editorial Hairline)
     -------------------------------------------------------------------------- */
  const progressBar = document.getElementById('readingProgressBar');
  if (progressBar && articleEl) {
    let rafPending = false;

    function updateReadingProgress() {
      const rect = articleEl.getBoundingClientRect();
      const total = Math.max(1, articleEl.offsetHeight - window.innerHeight * 0.55);
      const passed = Math.min(total, Math.max(0, -rect.top + 96));
      const pct = Math.min(100, Math.max(0, Math.round((passed / total) * 100)));
      progressBar.style.width = pct + '%';
      rafPending = false;
    }

    window.addEventListener('scroll', function () {
      if (!rafPending) {
        rafPending = true;
        window.requestAnimationFrame(updateReadingProgress);
      }
    }, { passive: true });
    updateReadingProgress();
  }

  /* --------------------------------------------------------------------------
     5. Editorial Fullscreen Lightbox (Cover, Inline Figures & Bento Gallery)
     -------------------------------------------------------------------------- */
  const zoomableImgs = Array.from(
    document.querySelectorAll('.article-hero-figure img, .article-figure img, .article-gallery__item img')
  );

  if (zoomableImgs.length > 0) {
    let lightbox = null;
    let lbImg = null;
    let lbCap = null;
    let lbCounter = null;
    let lbClose = null;
    let lbPrev = null;
    let lbNext = null;
    let currentIdx = 0;
    let lastTrigger = null;
    let touchStartX = 0;

    function ensureLightbox() {
      if (lightbox) return;
      lightbox = document.createElement('div');
      lightbox.className = 'news-lightbox';
      lightbox.setAttribute('role', 'dialog');
      lightbox.setAttribute('aria-modal', 'true');
      lightbox.setAttribute('aria-label', 'Xem phóng to hình ảnh bài viết');
      lightbox.innerHTML =
        '<button type="button" class="news-lightbox__close" aria-label="Đóng xem ảnh">' +
        '  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
        '</button>' +
        '<button type="button" class="news-lightbox__nav news-lightbox__prev" aria-label="Ảnh trước">' +
        '  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m15 18-6-6 6-6"/></svg>' +
        '</button>' +
        '<img class="news-lightbox__img" alt="">' +
        '<div class="news-lightbox__caption"></div>' +
        '<div class="news-lightbox__counter"></div>' +
        '<button type="button" class="news-lightbox__nav news-lightbox__next" aria-label="Ảnh tiếp theo">' +
        '  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m9 18 6-6-6-6"/></svg>' +
        '</button>';
      document.body.appendChild(lightbox);

      lbImg = lightbox.querySelector('.news-lightbox__img');
      lbCap = lightbox.querySelector('.news-lightbox__caption');
      lbCounter = lightbox.querySelector('.news-lightbox__counter');
      lbClose = lightbox.querySelector('.news-lightbox__close');
      lbPrev = lightbox.querySelector('.news-lightbox__prev');
      lbNext = lightbox.querySelector('.news-lightbox__next');

      lbClose.addEventListener('click', closeLightbox);
      lbPrev.addEventListener('click', function () { showImage(currentIdx - 1); });
      lbNext.addEventListener('click', function () { showImage(currentIdx + 1); });
      lightbox.addEventListener('click', function (e) {
        if (e.target === lightbox) closeLightbox();
      });

      // Touch swipe navigation on mobile
      lightbox.addEventListener('touchstart', function (e) {
        if (e.changedTouches && e.changedTouches[0]) {
          touchStartX = e.changedTouches[0].clientX;
        }
      }, { passive: true });
      lightbox.addEventListener('touchend', function (e) {
        if (!e.changedTouches || !e.changedTouches[0] || zoomableImgs.length <= 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 45) {
          showImage(dx > 0 ? currentIdx - 1 : currentIdx + 1);
        }
      }, { passive: true });
    }

    function getCaption(imgEl) {
      const fig = imgEl.closest('figure');
      if (fig) {
        const fc = fig.querySelector('figcaption');
        if (fc && fc.textContent.trim()) return fc.textContent.trim();
      }
      return imgEl.getAttribute('alt') || '';
    }

    function showImage(idx) {
      currentIdx = ((idx % zoomableImgs.length) + zoomableImgs.length) % zoomableImgs.length;
      const target = zoomableImgs[currentIdx];
      lbImg.src = target.getAttribute('src');
      lbImg.alt = target.getAttribute('alt') || '';
      lbCap.textContent = getCaption(target);
      lbCounter.textContent = zoomableImgs.length > 1 ? (currentIdx + 1) + ' / ' + zoomableImgs.length : '';
      lbPrev.style.display = zoomableImgs.length > 1 ? '' : 'none';
      lbNext.style.display = zoomableImgs.length > 1 ? '' : 'none';
    }

    function openLightbox(idx, triggerEl) {
      lastTrigger = triggerEl || document.activeElement;
      ensureLightbox();
      showImage(idx);
      lightbox.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      lbClose.focus();
    }

    function closeLightbox() {
      if (!lightbox || !lightbox.classList.contains('is-open')) return;
      lightbox.classList.remove('is-open');
      document.body.style.overflow = '';
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    }

    zoomableImgs.forEach(function (img, idx) {
      img.setAttribute('tabindex', '0');
      img.setAttribute('role', 'button');
      img.addEventListener('click', function () { openLightbox(idx, img); });
      img.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(idx, img);
        }
      });
    });

    document.addEventListener('keydown', function (e) {
      if (!lightbox || !lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') showImage(currentIdx - 1);
      else if (e.key === 'ArrowRight') showImage(currentIdx + 1);
    });
  }

  /* --------------------------------------------------------------------------
     6. Related News Engine (4 Editorial Cards from Verified window.CASIC_NEWS_DATA)
     -------------------------------------------------------------------------- */
  const relatedGrid = document.getElementById('edRelatedGrid') || document.querySelector('.article-related__grid');
  const allNews = Array.isArray(window.CASIC_NEWS_DATA) ? window.CASIC_NEWS_DATA : [];

  if (relatedGrid && allNews.length > 0) {
    const currentFile = (window.location.pathname || '').split('/').pop().replace(/\.html$/i, '');
    const currentItem = allNews.find(function (a) { return a.slug === currentFile; });
    const currentCat = currentItem ? currentItem.category : '';
    const currentTags = new Set((currentItem && Array.isArray(currentItem.tags) ? currentItem.tags : []).map(function (t) { return t.toLowerCase(); }));

    const catLabels = {
      'tin-tuc-casic': 'Hoạt động CASIC',
      'hoat-dong': 'Hoạt động CASIC',
      'su-kien': 'Sự kiện',
      'hop-tac-phat-trien': 'Hợp tác & Đối tác',
      'cong-nghe-dmst': 'Công nghệ & ĐMST'
    };

    const scored = allNews
      .filter(function (a) { return a.slug !== currentFile; })
      .map(function (a) {
        let score = 0;
        if (currentCat && a.category === currentCat) score += 10;
        if (Array.isArray(a.tags)) {
          a.tags.forEach(function (t) {
            if (currentTags.has(t.toLowerCase())) score += 3;
          });
        }
        return { item: a, score: score };
      })
      .sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return (a.item.order || 99) - (b.item.order || 99);
      })
      .slice(0, 4)
      .map(function (x) { return x.item; });

    if (scored.length > 0) {
      const calSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
      const arrSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';

      relatedGrid.innerHTML = scored
        .map(function (item) {
          const href = item.slug + '.html';
          const imgSrc = '../../' + item.image;
          const catText = catLabels[item.category] || 'Tin tức CASIC';
          return (
            '<article class="related-card">' +
            '  <a class="related-card__media" href="' + escapeHtml(href) + '" aria-label="' + escapeHtml(item.title) + '">' +
            '    <span class="related-card__badge">' + escapeHtml(catText) + '</span>' +
            '    <img src="' + escapeHtml(imgSrc) + '" alt="' + escapeHtml(item.title) + '" loading="lazy">' +
            '  </a>' +
            '  <div class="related-card__body">' +
            '    <div class="related-card__meta">' + calSvg + '<time>' + escapeHtml(item.date) + '</time></div>' +
            '    <h3 class="related-card__title"><a href="' + escapeHtml(href) + '">' + escapeHtml(item.title) + '</a></h3>' +
            '    <p class="related-card__desc">' + escapeHtml(item.summary) + '</p>' +
            '    <div class="related-card__foot">' +
            '      <a class="related-card__cta" href="' + escapeHtml(href) + '"><span>Xem Chi Tiết</span>' + arrSvg + '</a>' +
            '    </div>' +
            '  </div>' +
            '</article>'
          );
        })
        .join('');
    }
  }

  /* --------------------------------------------------------------------------
     7. Gentle Scroll Reveal for Galleries, Quotes & Related Cards
     -------------------------------------------------------------------------- */
  const fadeNodes = Array.from(document.querySelectorAll('.article-gallery, .article-callout, .article-prose blockquote, .ed-share-bar'));
  if (!reducedMotion && 'IntersectionObserver' in window && fadeNodes.length > 0) {
    const obs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    fadeNodes.forEach(function (node) {
      node.classList.add('ed-fade');
      obs.observe(node);
    });
  }
  /* --------------------------------------------------------------------------
     8. Event Registration CTA Injection on Event / Showcase / Workshop Articles
     -------------------------------------------------------------------------- */
  if (articleEl) {
    const titleEl = articleEl.querySelector('.article-title');
    const catPill = articleEl.querySelector('.article-cat-pill');
    const titleText = titleEl ? titleEl.textContent.trim() : '';
    const catText = catPill ? catPill.textContent.trim() : '';
    const isEventArticle =
      /sự kiện|hội thảo|triển lãm|tech showcase|mekong innotech|đào tạo|diễn đàn|ngày hội/i.test(catText + ' ' + titleText);

    if (isEventArticle && titleText) {
      const slug = (window.location.pathname.split('/').pop() || '').replace(/\.html$/i, '');
      const timeNode = articleEl.querySelector('.article-meta-item time');
      const locNode = articleEl.querySelector('.article-meta-item[title*="Địa điểm"] span');
      const orgNode = articleEl.querySelector('.article-meta-item[title*="Đơn vị"] strong');
      const timeVal = /mekong innotech|tech showcase/i.test(titleText)
        ? '22 – 25/11/2026'
        : timeNode
          ? timeNode.textContent.trim()
          : 'Theo lịch sự kiện';
      const locVal = locNode ? locNode.textContent.trim() : 'TP. Cần Thơ';
      const orgVal = orgNode ? orgNode.textContent.trim() : 'Sở KH&CN TP. Cần Thơ • CASIC';

      const createRegBtn = function (cls) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = cls;
        b.setAttribute('data-event-register', '');
        b.setAttribute('data-event-slug', slug);
        b.setAttribute('data-event-category', 'Sự kiện & hoạt động');
        b.setAttribute('data-event-title', titleText);
        b.setAttribute('data-event-time', timeVal);
        b.setAttribute('data-event-location', locVal);
        b.setAttribute('data-event-organizer', orgVal);
        b.innerHTML = '<span>Đăng ký tham gia sự kiện</span>';
        return b;
      };

      const briefCard = articleEl.querySelector('.ed-brief-card');
      const briefCta = briefCard ? briefCard.querySelector('.ed-brief-cta') : null;
      if (briefCard && briefCta) {
        const sideBtn = createRegBtn('ed-brief-cta');
        sideBtn.style.backgroundColor = '#0D223E';
        sideBtn.style.color = '#FFF4DF';
        briefCard.insertBefore(sideBtn, briefCta);
      }

      const shareInline = articleEl.querySelector('.article-share-inline');
      if (shareInline) {
        const topBtn = createRegBtn('share-icon-btn');
        topBtn.style.backgroundColor = '#F2A938';
        topBtn.style.borderColor = '#DE8F18';
        topBtn.style.color = '#0D223E';
        shareInline.insertBefore(topBtn, shareInline.firstChild);
      }
    }
  }
})();
