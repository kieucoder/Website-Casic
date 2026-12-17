/* ============================================================================
   CASIC — SHARED NEWS STORE (assets/js/data/news-store.js)
   - Manages news articles across CASIC ADMIN and public website (tin-tuc.html,
     index.html, chi-tiet-tin-tuc.html).
   - Public website ONLY displays status === 'published' (draft / hidden /
     inactive are strictly excluded).
   ============================================================================ */

(function (global) {
  'use strict';

  var Storage = global.CASIC_STORAGE_SERVICE;
  var Factory = global.CASIC_DATA_STORE;
  if (!Storage || !Factory) return;

  function mapAdminCategoryToPublicKey(catLabel) {
    var s = Storage.slugifyVN(catLabel || '');
    if (s.indexOf('su-kien') !== -1) return 'su-kien';
    if (s.indexOf('cong-nghe') !== -1 || s.indexOf('khoa-hoc') !== -1 || s.indexOf('ai') !== -1 || s.indexOf('chuyen-doi-so') !== -1) return 'cong-nghe-dmst';
    if (s.indexOf('hop-tac') !== -1 || s.indexOf('doi-tac') !== -1 || s.indexOf('ket-noi') !== -1) return 'hop-tac-phat-trien';
    if (s.indexOf('hoat-dong') !== -1 || s.indexOf('khoi-nghiep') !== -1 || s.indexOf('he-sinh-thai') !== -1) return 'hoat-dong';
    return 'tin-tuc-casic';
  }

  function formatIsoToDMY(iso) {
    var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[3] + '/' + m[2] + '/' + m[1];
    return String(iso || '');
  }

  function isPublicVisible(article) {
    if (!article) return false;
    return String(article.status || '').toLowerCase() === 'published';
  }

  var store = Factory.createStore({
    collection: 'articles',
    prefix: 'art',
    moduleLabel: 'CMS Tin tức',
    matchBySlug: true,
    isPublicVisible: isPublicVisible,
    validate: function (data) {
      if (!String(data.title || '').trim()) return { ok: false, message: 'Vui lòng nhập Tiêu đề bài viết.' };
      if (!String(data.content || '').trim()) return { ok: false, message: 'Vui lòng nhập Nội dung bài viết.' };
      return { ok: true };
    },
    prepareCreate: function (data, db) {
      var list = Array.isArray(db.articles) ? db.articles : [];
      var slugBase = Storage.slugifyVN(data.slug || data.title);
      var slug = slugBase;
      var n = 2;
      while (list.some(function (a) { return a && String(a.slug || '').toLowerCase() === slug; })) {
        slug = slugBase + '-' + n;
        n += 1;
      }
      return Object.assign({
        slug: slug,
        category: data.category || 'Tin tức CASIC',
        author: data.author || 'Ban Biên tập CASIC',
        publishedAt: data.publishedAt || new Date().toISOString().slice(0, 10),
        status: data.status || 'published',
        featured: Boolean(data.featured)
      }, data, { slug: slug });
    }
  });

  store.mapAdminCategoryToPublicKey = mapAdminCategoryToPublicKey;
  store.formatIsoToDMY = formatIsoToDMY;
  store.isPublicVisible = isPublicVisible;

  global.CASIC_NEWS_STORE = store;
})(window);
