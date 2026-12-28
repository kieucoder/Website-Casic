/* ============================================================================
   CASIC FRONTEND — REAL-TIME NEWS SYNC ADAPTER
   File: assets/js/frontend/frontend-news.js
   - Merges Admin articles (CASIC_NEWS_STORE) with verified CASIC_NEWS_DATA
   - Shows newly published articles immediately with uploaded IndexedDB images
   - Hides draft / hidden / inactive articles from public website
   - Routes new/edited Admin articles to standalone chi-tiet-tin-tuc.html?id=...
   ============================================================================ */

(function (global) {
  'use strict';

  var Storage = global.CASIC_STORAGE_SERVICE;
  var NewsStore = global.CASIC_NEWS_STORE;

  function normTitle(s) {
    return Storage ? Storage.slugifyVN(s || '') : String(s || '').toLowerCase().trim();
  }

  function toPublicArticle(admArt, idx, matchedStatic) {
    var catKey = NewsStore ? NewsStore.mapAdminCategoryToPublicKey(admArt.category) : 'tin-tuc-casic';
    var dateDMY = NewsStore ? NewsStore.formatIsoToDMY(admArt.publishedAt) : (admArt.publishedAt || '');
    var yearNum = parseInt(String(admArt.publishedAt || '2026').slice(0, 4), 10) || 2026;
    var hasIdb = Boolean(admArt.imageMediaKey || String(admArt.image || '').indexOf('idb:') === 0);
    var imgPath = (admArt.image && String(admArt.image).indexOf('idb:') !== 0)
      ? admArt.image
      : ((matchedStatic && matchedStatic.image) || 'image/news/featured/f5-10.jpg');
    if (String(imgPath).indexOf('uploads/') === 0 && global.CASIC_MEDIA_STORE && typeof global.CASIC_MEDIA_STORE.resolveRelativePath === 'function') {
      imgPath = global.CASIC_MEDIA_STORE.resolveRelativePath(imgPath, false);
    }
    var mediaKey = admArt.imageMediaKey || (String(admArt.image || '').indexOf('idb:') === 0 ? admArt.image : '');
    var slug = admArt.slug || normTitle(admArt.title) || admArt.id;

    // Newly created or Admin-edited articles open in the live dynamic reader by ID;
    // untouched seed articles linked to verified static articles open by slug to preserve rich editorial galleries!
    var dynamicById = 'chi-tiet-tin-tuc.html?id=' + encodeURIComponent(admArt.id);
    var dynamicBySlug = 'chi-tiet-tin-tuc.html?slug=' + encodeURIComponent(slug);
    var isEditedFromSeed = Boolean(admArt.editedInAdmin || !matchedStatic);

    return {
      id: admArt.id,
      adminId: admArt.id,
      order: -(1000 - idx),
      slug: slug,
      url: isEditedFromSeed ? dynamicById : ((matchedStatic && matchedStatic.url) || dynamicBySlug),
      title: admArt.title,
      summary: String(admArt.summary || (matchedStatic && matchedStatic.summary) || admArt.content || '').slice(0, 240),
      content: admArt.content || (matchedStatic && matchedStatic.content) || '',
      contentHtml: admArt.contentHtml || '',
      gallery: Array.isArray(admArt.gallery) ? admArt.gallery : [],
      seo: admArt.seo && typeof admArt.seo === 'object' ? admArt.seo : {},
      scheduledAt: admArt.scheduledAt || '',
      status: admArt.status || 'published',
      isDemoSample: Boolean(admArt.isDemoSample),
      category: catKey,
      categoryLabel: admArt.category || 'Tin tức CASIC',
      date: dateDMY || (matchedStatic && matchedStatic.date) || '15/12/2026',
      year: yearNum,
      location: admArt.location || (matchedStatic && matchedStatic.location) || 'TP. Cần Thơ',
      sourceLabel: admArt.publisherUnit || admArt.author || (matchedStatic && matchedStatic.sourceLabel) || 'Ban Biên tập CASIC',
      sourceUrl: admArt.sourceUrl || (matchedStatic && matchedStatic.sourceUrl) || '',
      tags: Array.isArray(admArt.tags) ? admArt.tags : (matchedStatic ? matchedStatic.tags : ['CASIC', 'TinTuc']),
      featured: typeof admArt.featured === 'boolean' ? admArt.featured : (matchedStatic ? Boolean(matchedStatic.featured) : idx === 0),
      image: imgPath,
      imageMediaKey: hasIdb ? mediaKey : '',
      editedInAdmin: Boolean(admArt.editedInAdmin),
      fromAdmin: true
    };
  }

  function getMergedArticles(baseStaticNews) {
    if (NewsStore && typeof NewsStore.syncScheduledArticles === 'function') {
      NewsStore.syncScheduledArticles({ silent: true });
    }
    var baseList = Array.isArray(baseStaticNews) ? baseStaticNews.slice() : (Array.isArray(global.CASIC_NEWS_DATA) ? global.CASIC_NEWS_DATA.slice() : []);
    var db = Storage ? Storage.readDb() : null;
    if (!db || !Array.isArray(db.articles)) return baseList;

    var adminArticles = db.articles;
    var staticByNorm = {};
    baseList.forEach(function (st) {
      if (st && st.title) staticByNorm[normTitle(st.title)] = st;
      if (st && st.slug) staticByNorm[st.slug] = st;
    });

    var matchedStaticSlugs = new Set();
    var adminPublicList = [];

    adminArticles.forEach(function (adm, idx) {
      if (!adm) return;
      var matchedStatic = staticByNorm[adm.slug] || staticByNorm[normTitle(adm.title)] || null;
      if (matchedStatic) matchedStaticSlugs.add(matchedStatic.slug);

      // Strictly hide draft / hidden / inactive articles!
      var st = String(adm.status || '').toLowerCase();
      if (st !== 'published') return;

      adminPublicList.push(toPublicArticle(adm, idx, matchedStatic));
    });

    var remainingStatic = baseList.filter(function (st) {
      if (!st || matchedStaticSlugs.has(st.slug)) return false;
      if (Storage && Storage.isDeletedInDb && Storage.isDeletedInDb(db, 'articles', st)) return false;
      return true;
    });

    return adminPublicList.concat(remainingStatic);
  }

  function getArticleForDetailPage(idOrSlug, opts) {
    if (NewsStore && typeof NewsStore.syncScheduledArticles === 'function') {
      NewsStore.syncScheduledArticles({ silent: true });
    }
    var o = opts || {};
    var key = String(idOrSlug || '').trim();
    if (!key) return null;
    var staticList = Array.isArray(global.CASIC_NEWS_DATA) ? global.CASIC_NEWS_DATA : [];
    var staticMatch = staticList.find(function (a) {
      return a && (String(a.id) === key || String(a.slug || '').toLowerCase() === key.toLowerCase());
    }) || null;

    var db = Storage ? Storage.readDb() : null;
    if (db && Array.isArray(db.articles)) {
      var adm = db.articles.find(function (a) {
        if (!a) return false;
        if (String(a.id) === key) return true;
        if (String(a.slug || '').toLowerCase() === key.toLowerCase()) return true;
        if (staticMatch && normTitle(a.title) === normTitle(staticMatch.title)) return true;
        return false;
      });
      if (adm) {
        if (String(adm.status || '').toLowerCase() !== 'published') {
          if (o.allowPreview) {
            var pubPrev = toPublicArticle(adm, 0, staticMatch);
            pubPrev.isPreview = true;
            return pubPrev;
          }
          return { hidden: true, status: adm.status, title: adm.title };
        }
        return toPublicArticle(adm, 0, staticMatch);
      }
      if (Storage && Storage.isDeletedInDb && Storage.isDeletedInDb(db, 'articles', staticMatch || [key])) {
        return { hidden: true, status: 'deleted', title: (staticMatch && staticMatch.title) || '' };
      }
    }
    return staticMatch;
  }

  function subscribe(cb) {
    if (!Storage || typeof cb !== 'function') return function () {};
    return Storage.subscribe('articles', cb);
  }

  global.CASIC_FRONTEND_NEWS = {
    getMergedArticles: getMergedArticles,
    getArticleForDetailPage: getArticleForDetailPage,
    toPublicArticle: toPublicArticle,
    subscribe: subscribe
  };
})(window);
