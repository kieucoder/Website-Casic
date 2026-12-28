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

  var TAG_POOL_KEY = 'casic_news_tag_pool_v1';
  var DEFAULT_TAGS = [
    'Khởi nghiệp',
    'Đổi mới sáng tạo',
    'Chuyển đổi số',
    'Khoa học công nghệ',
    'Doanh nghiệp',
    'Sự kiện',
    'Đầu tư',
    'Hệ sinh thái khởi nghiệp'
  ];

  function cleanTagText(raw) {
    return String(raw || '').replace(/^#+/, '').replace(/\s+/g, ' ').trim();
  }

  function dedupeTags(list) {
    var out = [];
    var seen = {};
    (Array.isArray(list) ? list : []).forEach(function (item) {
      var t = cleanTagText(item);
      if (!t) return;
      var k = t.toLowerCase();
      if (seen[k]) return;
      seen[k] = true;
      out.push(t);
    });
    return out;
  }

  function getTagPool() {
    var saved = [];
    try {
      var raw = global.localStorage.getItem(TAG_POOL_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) saved = parsed;
    } catch (_) {}
    var fromArticles = [];
    var db = Storage.readDb();
    if (db && Array.isArray(db.articles)) {
      db.articles.forEach(function (a) {
        if (a && Array.isArray(a.tags)) {
          fromArticles = fromArticles.concat(a.tags);
        }
      });
    }
    return dedupeTags(DEFAULT_TAGS.concat(saved).concat(fromArticles));
  }

  function registerTags(tags) {
    var merged = dedupeTags(getTagPool().concat(Array.isArray(tags) ? tags : []));
    try {
      global.localStorage.setItem(TAG_POOL_KEY, JSON.stringify(merged));
    } catch (_) {}
    return merged;
  }

  function parseLocalDateTimeMs(isoStr) {
    var s = String(isoStr || '').trim();
    if (!s) return NaN;
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2}))?/);
    if (m) {
      return new Date(
        parseInt(m[1], 10),
        parseInt(m[2], 10) - 1,
        parseInt(m[3], 10),
        parseInt(m[4], 10),
        parseInt(m[5], 10),
        parseInt(m[6] || '0', 10),
        0
      ).getTime();
    }
    var d = Date.parse(s);
    return isNaN(d) ? NaN : d;
  }

  /**
   * Automatically evaluates scheduled publish & auto-hide timestamps across db.articles.
   * Rules:
   * - Never automatically alters 'draft' articles.
   * - 'pending_publish' with scheduledAt <= now -> 'published' (or 'hidden' if already past autoHideAt).
   * - 'published' with autoHideEnabled && autoHideAt <= now -> 'hidden'.
   * Note: In Frontend/localStorage mode this runs when Admin or Website is open;
   * backend cron/scheduler will run the exact same rule server-side when deployed.
   */
  function syncScheduledArticles(opts) {
    var o = opts || {};
    var nowMs = typeof o.nowMs === 'number' ? o.nowMs : Date.now();
    var db = Storage.readDb();
    if (!db || !Array.isArray(db.articles) || !db.articles.length) return 0;

    var changed = 0;
    var notes = [];
    db.articles.forEach(function (a) {
      if (!a) return;
      var st = String(a.status || 'draft').toLowerCase();
      if (st === 'draft') return; // Never auto-change draft articles

      var pubMs = (a.publishMode === 'scheduled' && a.scheduledAt) ? parseLocalDateTimeMs(a.scheduledAt) : NaN;
      var hideMs = (a.autoHideEnabled && a.autoHideAt) ? parseLocalDateTimeMs(a.autoHideAt) : NaN;

      if (st === 'pending_publish' && !isNaN(pubMs) && nowMs >= pubMs) {
        if (!isNaN(hideMs) && nowMs >= hideMs) {
          a.status = 'hidden';
          a.autoHiddenAt = new Date(nowMs).toISOString();
          notes.push('Tự động ẩn: ' + (a.title || a.id));
        } else {
          a.status = 'published';
          if (!a.publishedAt && a.scheduledAt) {
            a.publishedAt = String(a.scheduledAt).slice(0, 10);
          }
          a.autoPublishedAt = new Date(nowMs).toISOString();
          notes.push('Tự động xuất bản: ' + (a.title || a.id));
        }
        changed += 1;
        return;
      }

      if (st === 'published' && !isNaN(hideMs) && nowMs >= hideMs) {
        a.status = 'hidden';
        a.autoHiddenAt = new Date(nowMs).toISOString();
        notes.push('Tự động ẩn: ' + (a.title || a.id));
        changed += 1;
      }
    });

    if (changed > 0) {
      Storage.writeDb(db, {
        collection: 'articles',
        moduleLabel: 'Quản lý tin tức',
        actionDetail: notes.slice(0, 3).join('; '),
        silent: Boolean(o.silent)
      });
    }
    return changed;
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
  store.cleanTagText = cleanTagText;
  store.dedupeTags = dedupeTags;
  store.getTagPool = getTagPool;
  store.registerTags = registerTags;
  store.parseLocalDateTimeMs = parseLocalDateTimeMs;
  store.syncScheduledArticles = syncScheduledArticles;
  store.DEFAULT_TAGS = DEFAULT_TAGS;

  // Run schedule check on load and every 60s
  syncScheduledArticles({ silent: true });
  if (typeof global.setInterval === 'function') {
    global.setInterval(function () {
      syncScheduledArticles();
    }, 60000);
  }

  global.CASIC_NEWS_STORE = store;
})(window);
