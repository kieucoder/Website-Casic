/* ============================================================================
   CASIC FRONTEND — HOMEPAGE LIVE SYNC CONTROLLER (index.html)
   File: assets/js/frontend/frontend-home-sync.js
   - Synchronizes Homepage News Grid (#newsGrid) & Solutions Grid (#section-fields)
     live when Admin publishes/edits/hides News or Services!
   - Non-destructive: preserves index.html styling, filter tabs & layout.
   ============================================================================ */

(function () {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function syncHomeNews() {
    var grid = document.getElementById('newsGrid');
    var Storage = window.CASIC_STORAGE_SERVICE;
    var NewsFront = window.CASIC_FRONTEND_NEWS;
    if (!grid || !Storage || !NewsFront) return;

    var db = Storage.readDb();
    if (!db || !Array.isArray(db.articles)) return;

    // Remove previously injected dynamic cards first
    grid.querySelectorAll('[data-admin-home-news="1"]').forEach(function (el) { el.remove(); });

    // Index Admin articles by slug & normalized title
    var admByKey = {};
    db.articles.forEach(function (a) {
      if (!a) return;
      if (a.slug) admByKey[String(a.slug).toLowerCase()] = a;
      if (a.title) admByKey[Storage.slugifyVN(a.title)] = a;
    });

    var updatedExistingAdminIds = new Set();

    // Update or hide static hardcoded cards on index.html when Admin edits/hides/deletes them
    grid.querySelectorAll('.news-card:not([data-admin-home-news="1"])').forEach(function (card) {
      var link = card.querySelector('a[href*="chi-tiet-tin-tuc.html"]');
      var titleEl = card.querySelector('.news-card__title');
      var slugMatch = link ? (link.getAttribute('href') || '').match(/[?&]slug=([^&]+)/) : null;
      var cardSlug = slugMatch ? decodeURIComponent(slugMatch[1]).toLowerCase() : '';
      var cardTitleNorm = titleEl ? Storage.slugifyVN(titleEl.textContent) : '';

      var isDeleted = Storage.isDeletedInDb && Storage.isDeletedInDb(db, 'articles', [cardSlug, cardTitleNorm]);
      if (isDeleted) {
        card.style.display = 'none';
        return;
      }

      var adm = admByKey[cardSlug] || admByKey[cardTitleNorm] || null;
      if (!adm) {
        card.style.display = '';
        return;
      }
      updatedExistingAdminIds.add(adm.id);
      var isPub = String(adm.status || '').toLowerCase() === 'published';
      card.style.display = isPub ? '' : 'none';
      if (isPub && adm.editedInAdmin) {
        if (titleEl && adm.title) titleEl.textContent = adm.title;
        var descEl = card.querySelector('.news-card__desc');
        if (descEl && (adm.summary || adm.content)) descEl.textContent = String(adm.summary || adm.content).slice(0, 160);
        var badgeEl = card.querySelector('.news-card__badge');
        if (badgeEl && adm.category) badgeEl.textContent = String(adm.category).toUpperCase();
        var imgEl = card.querySelector('img');
        if (imgEl && adm.image) {
          var hasIdbImg = Boolean(adm.imageMediaKey || String(adm.image).indexOf('idb:') === 0);
          if (hasIdbImg) imgEl.setAttribute('data-media-key', adm.imageMediaKey || adm.image);
          else { imgEl.removeAttribute('data-media-key'); imgEl.src = adm.image; }
        }
        if (link) link.setAttribute('href', 'chi-tiet-tin-tuc.html?id=' + encodeURIComponent(adm.id));
      }
    });

    // Prepend newly created or edited Admin published articles not already in static grid
    var publishedAdmin = db.articles.filter(function (a) {
      return a && String(a.status || '').toLowerCase() === 'published' && !a.isDemoSample && !updatedExistingAdminIds.has(a.id);
    });

    publishedAdmin.slice(0, 3).reverse().forEach(function (art) {
      var hasIdb = Boolean(art.imageMediaKey || String(art.image || '').indexOf('idb:') === 0);
      var mAttr = hasIdb ? (' data-media-key="' + esc(art.imageMediaKey || art.image) + '"') : '';
      var imgSrc = (art.image && String(art.image).indexOf('idb:') !== 0) ? art.image : 'image/news/featured/f5-10.jpg';
      var dateStr = (window.CASIC_NEWS_STORE && window.CASIC_NEWS_STORE.formatIsoToDMY)
        ? window.CASIC_NEWS_STORE.formatIsoToDMY(art.publishedAt)
        : (art.publishedAt || '');
      var card = document.createElement('article');
      card.className = 'news-card';
      card.setAttribute('data-category', 'tin-tuc,su-kien,doi-moi-sang-tao');
      card.setAttribute('data-admin-home-news', '1');
      card.innerHTML =
        '<div class="news-card__media">' +
          '<span class="news-card__badge">' + esc(String(art.category || 'TIN TỨC').toUpperCase()) + '</span>' +
          '<img src="' + esc(imgSrc) + '"' + mAttr + ' alt="' + esc(art.title) + '" loading="lazy">' +
        '</div>' +
        '<div class="news-card__body">' +
          '<h3 class="news-card__title">' + esc(art.title) + '</h3>' +
          '<p class="news-card__desc">' + esc(String(art.summary || art.content || '').slice(0, 155)) + '</p>' +
          '<ul class="news-card__meta-list">' +
            '<li><span>Cập nhật: ' + esc(dateStr) + '</span></li>' +
            '<li><span>' + esc(art.author || 'CASIC TP. Cần Thơ') + '</span></li>' +
          '</ul>' +
          '<div class="news-card__action">' +
            '<a class="btn-news-detail" href="chi-tiet-tin-tuc.html?id=' + encodeURIComponent(art.id) + '">Xem chi tiết</a>' +
          '</div>' +
        '</div>';
      grid.insertBefore(card, grid.firstChild);
    });

    if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      window.CASIC_MEDIA_STORE.hydrateImages(grid);
    }
  }

  function syncHomeSolutions() {
    var sec = document.getElementById('section-fields');
    var Storage = window.CASIC_STORAGE_SERVICE;
    var ServiceStore = window.CASIC_SERVICE_STORE;
    if (!sec || !Storage || !ServiceStore) return;

    var db = Storage.readDb();
    if (!db || !Array.isArray(db.solutions)) return;

    var solByNum = {};
    db.solutions.forEach(function (s) {
      if (!s) return;
      solByNum[ServiceStore.normalizeNumId(s)] = s;
    });

    sec.querySelectorAll('.field-card, article').forEach(function (card) {
      var link = card.querySelector('a[href*="giai-phap="]');
      if (!link) return;
      var m = (link.getAttribute('href') || '').match(/giai-phap=(\d+)/);
      if (!m) return;
      var numKey = String(m[1]).padStart(2, '0');
      var isDel = Storage.isDeletedInDb && Storage.isDeletedInDb(db, 'solutions', ['sol-' + numKey, 'gp-' + numKey, numKey]);
      if (isDel) {
        card.style.display = 'none';
        return;
      }
      var adm = solByNum[numKey];
      if (!adm) {
        card.style.display = '';
        return;
      }
      var visible = ServiceStore.isPublicVisible(adm);
      card.style.display = visible ? '' : 'none';
      if (visible) {
        var h = card.querySelector('h3');
        if (h && adm.title) h.textContent = adm.title;
        var p = card.querySelector('p');
        if (p && adm.editedInAdmin && adm.content) p.textContent = adm.content.slice(0, 140);
      }
    });
  }

  function init() {
    syncHomeNews();
    syncHomeSolutions();
    if (window.CASIC_FRONTEND_NEWS && window.CASIC_FRONTEND_NEWS.subscribe) {
      window.CASIC_FRONTEND_NEWS.subscribe(syncHomeNews);
    }
    if (window.CASIC_FRONTEND_SERVICES && window.CASIC_FRONTEND_SERVICES.subscribe) {
      window.CASIC_FRONTEND_SERVICES.subscribe(syncHomeSolutions);
    }
    window.addEventListener('storage', function (e) {
      if (e && e.key === 'casic_admin_db_v1') {
        syncHomeNews();
        syncHomeSolutions();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
