/* ============================================================================
   CASIC.VN — CENTRALIZED SUPABASE CLOUD CONFIGURATION (js/supabase-config.js)
   - Uses ONLY public Supabase URL and Publishable Key (NEVER Service Role Key)
   - Maps each CASIC module folder to its dedicated Supabase Storage bucket:
       * casic-news, casic-events, casic-partners, casic-banners,
         casic-facilities, casic-media, casic-documents
   ============================================================================ */

(function (global) {
  'use strict';

  var SUPABASE_URL = global.CASIC_SUPABASE_URL || 'https://iwmoplzrzuvedmkwkajo.supabase.co';
  var SUPABASE_PUBLISHABLE_KEY = global.CASIC_SUPABASE_KEY || 'sb_publishable_sIMCLANhBFb11EW4s0X8bg_Xbjq_3n3';

  var BUCKETS = {
    news: 'casic-news',
    events: 'casic-events',
    partners: 'casic-partners',
    banners: 'casic-banners',
    facilities: 'casic-facilities',
    media: 'casic-media',
    documents: 'casic-documents'
  };

  function resolveBucket(folder, mediaType) {
    var f = String(folder || '').toLowerCase();
    var t = String(mediaType || '').toLowerCase();
    if (t === 'video' || t === 'audio' || f.indexOf('video') === 0 || f.indexOf('audio') === 0) return BUCKETS.media;
    if (t === 'document' || f.indexOf('document') !== -1) return BUCKETS.documents;
    if (f.indexOf('news') !== -1) return BUCKETS.news;
    if (f.indexOf('event') !== -1) return BUCKETS.events;
    if (f.indexOf('partner') !== -1 || f.indexOf('logo') !== -1) return BUCKETS.partners;
    if (f.indexOf('banner') !== -1) return BUCKETS.banners;
    if (f.indexOf('hub') !== -1 || f.indexOf('room') !== -1 || f.indexOf('facilit') !== -1) return BUCKETS.facilities;
    return BUCKETS.media;
  }

  function getAuthHeaders(extra) {
    return Object.assign({
      'apikey': SUPABASE_PUBLISHABLE_KEY,
      'Authorization': 'Bearer ' + SUPABASE_PUBLISHABLE_KEY
    }, extra || {});
  }

  global.CASIC_SUPABASE_CONFIG = {
    url: SUPABASE_URL,
    publishableKey: SUPABASE_PUBLISHABLE_KEY,
    buckets: BUCKETS,
    resolveBucket: resolveBucket,
    getAuthHeaders: getAuthHeaders
  };
})(window);
