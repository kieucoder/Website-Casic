/* ============================================================================
   CASIC.VN — Idempotent Data Migration to Supabase PostgreSQL
   Reads data/casic-live-data.json (backup preserved) and upserts all records
   into normalized tables, then prints exact before/after count verification.
   ============================================================================ */
'use strict';

const fs = require('fs');
const path = require('path');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://iwmoplzrzuvedmkwkajo.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_sIMCLANhBFb11EW4s0X8bg_Xbjq_3n3';

const HEADERS = {
  apikey: SUPABASE_KEY,
  Authorization: 'Bearer ' + SUPABASE_KEY,
  'Content-Type': 'application/json',
  Prefer: 'resolution=merge-duplicates,return=representation'
};

async function upsert(table, rows, conflictCol) {
  if (!rows.length) return [];
  let cleanRows = rows;
  if (conflictCol) {
    const seen = new Map();
    for (const r of rows) seen.set(String(r[conflictCol]), r);
    cleanRows = Array.from(seen.values());
  }
  const q = conflictCol ? `?on_conflict=${encodeURIComponent(conflictCol)}` : '';
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}${q}`, {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify(cleanRows)
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`[${table}] HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  return text ? JSON.parse(text) : [];
}

function safeDate(val) {
  const m = String(val || '').match(/\d{4}-\d{2}-\d{2}/);
  return m ? m[0] : null;
}

function safeIso(val) {
  const ts = Date.parse(String(val || ''));
  return isNaN(ts) ? new Date().toISOString() : new Date(ts).toISOString();
}

function slugify(str, fallback) {
  return String(str || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || fallback;
}

async function main() {
  const srcPath = path.resolve(__dirname, '..', 'data', 'casic-live-data.json');
  const db = JSON.parse(fs.readFileSync(srcPath, 'utf8'));
  const summary = {};

  // 1. Facilities
  const facRows = (db.facilities || []).map((f, i) => ({
    legacy_id: String(f.id || `fac-${i + 1}`),
    code: String(f.code || ''),
    name: String(f.name || 'Cơ sở CASIC'),
    role_title: String(f.role || ''),
    address: String(f.address || ''),
    phone: String(f.phone || ''),
    email: String(f.email || 'casic@cantho.gov.vn'),
    image_url: String(f.image || ''),
    area_tag: String(f.areaTag || ''),
    status: f.status === 'inactive' ? 'inactive' : 'active',
    sort_order: i + 1
  }));
  const facSaved = await upsert('facilities', facRows, 'legacy_id');
  const facMap = Object.fromEntries(facSaved.map((r) => [r.legacy_id, r.id]));
  summary.facilities = { source: facRows.length, migrated: facSaved.length };

  // 2. Rooms
  const roomRows = (db.rooms || []).map((r, i) => ({
    legacy_id: String(r.id || `room-${i + 1}`),
    facility_id: facMap[String(r.facilityId || '')] || null,
    code: String(r.code || ''),
    name: String(r.name || 'Phòng CASIC'),
    room_type: String(r.type || ''),
    capacity: Math.max(0, parseInt(r.capacity, 10) || 20),
    area_sqm: String(r.area || ''),
    floor: String(r.floor || ''),
    image_url: String(r.image || ''),
    gallery: Array.isArray(r.gallery) ? r.gallery : [],
    amenities: Array.isArray(r.amenities) ? r.amenities : [],
    description: String(r.description || ''),
    status: ['active', 'maintenance', 'inactive'].includes(r.status) ? r.status : 'active'
  }));
  const roomSaved = await upsert('rooms', roomRows, 'legacy_id');
  const roomMap = Object.fromEntries(roomSaved.map((r) => [r.legacy_id, r.id]));
  summary.rooms = { source: roomRows.length, migrated: roomSaved.length };

  // 3. Profiles
  const profRows = (db.users || []).map((u, i) => ({
    legacy_id: String(u.id || `usr-${i + 1}`),
    full_name: String(u.fullName || u.name || 'Người dùng CASIC'),
    username: String(u.username || ''),
    email: String(u.email || ''),
    phone: String(u.phone || ''),
    unit: String(u.unit || ''),
    status: String(u.status || 'active').toLowerCase() === 'locked' ? 'locked' : 'active'
  }));
  const profSaved = await upsert('profiles', profRows, 'legacy_id');
  summary.profiles = { source: profRows.length, migrated: profSaved.length };

  // 4. Partners
  const partnerRows = (db.partners || []).map((p, i) => ({
    legacy_id: String(p.id || `pt-${i + 1}`),
    name: String(p.name || 'Đối tác CASIC'),
    short_name: String(p.shortName || ''),
    group_key: String(p.group || p.category || 'business'),
    group_label: String(p.groupLabel || p.group || ''),
    logo_url: String(p.logo || p.image || ''),
    website: String(p.website || ''),
    description: String(p.description || p.role || ''),
    status: p.visible === false || p.status === 'hidden' ? 'hidden' : 'active',
    sort_order: i + 1
  }));
  const partnerSaved = await upsert('partners', partnerRows, 'legacy_id');
  summary.partners = { source: partnerRows.length, migrated: partnerSaved.length };

  // 5. News Categories & News
  const catNames = Array.from(new Set((db.articles || []).map((a) => String(a.category || 'Tin tức').trim()).filter(Boolean)));
  const catRows = catNames.map((name, i) => ({
    slug: slugify(name, `cat-${i + 1}`),
    name,
    sort_order: i + 1
  }));
  const catSaved = await upsert('news_categories', catRows, 'slug');
  const catMap = Object.fromEntries(catSaved.map((c) => [c.name, c.id]));
  summary.news_categories = { source: catRows.length, migrated: catSaved.length };

  const usedNewsSlugs = new Set();
  const newsRows = (db.articles || []).map((a, i) => {
    let s = slugify(a.slug || a.title, `news-${i + 1}`);
    if (usedNewsSlugs.has(s)) s = `${s}-${i + 1}`;
    usedNewsSlugs.add(s);
    const st = ['draft', 'scheduled', 'published', 'hidden', 'inactive'].includes(String(a.status || '').toLowerCase())
      ? String(a.status).toLowerCase()
      : 'published';
    return {
      legacy_id: String(a.id || `art-${i + 1}`),
      category_id: catMap[String(a.category || 'Tin tức').trim()] || null,
      category_name: String(a.category || 'Tin tức').trim(),
      slug: s,
      title: String(a.title || 'Tin tức CASIC'),
      summary: String(a.summary || a.excerpt || ''),
      content: String(a.content || ''),
      cover_image_url: String(a.image || a.coverImage || ''),
      gallery: Array.isArray(a.gallery) ? a.gallery : [],
      tags: Array.isArray(a.tags) ? a.tags : [],
      author: String(a.author || 'Ban biên tập CASIC'),
      unit: String(a.unit || 'CASIC Cần Thơ'),
      is_featured: Boolean(a.featured || a.isFeatured),
      status: st,
      published_at: safeIso(a.publishedAt || a.date || a.createdAt)
    };
  });
  const newsSaved = await upsert('news', newsRows, 'legacy_id');
  summary.news = { source: newsRows.length, migrated: newsSaved.length };

  // 6. Notifications
  const notifRows = (db.notifications || []).map((n, i) => {
    const rawSt = String(n.status || 'published').toLowerCase();
    const st = ['draft', 'published', 'withdrawn', 'internal', 'hidden'].includes(rawSt) ? rawSt : 'published';
    return {
      legacy_id: String(n.id || `ntf-${i + 1}`),
      code: String(n.code || ''),
      title: String(n.title || 'Thông báo CASIC'),
      summary: String(n.summary || ''),
      content: String(n.content || n.message || ''),
      image_url: String(n.image || ''),
      category: String(n.category || n.type || 'Tin tức'),
      priority: String(n.priority || 'normal'),
      audience: String(n.audience || 'PUBLIC').toUpperCase() === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC',
      recipient_label: String(n.recipient || 'Tất cả người dùng'),
      is_pinned: Boolean(n.isPinned),
      related_url: String(n.relatedUrl || ''),
      status: st,
      published_at: safeIso(n.publishedAt || n.sentAt || n.createdAt)
    };
  });
  const notifSaved = await upsert('notifications', notifRows, 'legacy_id');
  summary.notifications = { source: notifRows.length, migrated: notifSaved.length };

  // 7. Events
  const usedEvSlugs = new Set();
  const evRows = (db.events || []).map((ev, i) => {
    let s = slugify(ev.slug || ev.title, `event-${i + 1}`);
    if (usedEvSlugs.has(s)) s = `${s}-${i + 1}`;
    usedEvSlugs.add(s);
    const rawSt = String(ev.status || 'upcoming').toLowerCase();
    const st = ['draft', 'upcoming', 'ongoing', 'ended', 'canceled', 'hidden'].includes(rawSt) ? rawSt : 'upcoming';
    return {
      legacy_id: String(ev.id || `ev-${i + 1}`),
      code: String(ev.code || ''),
      slug: s,
      title: String(ev.title || 'Sự kiện CASIC'),
      short_title: String(ev.shortTitle || ''),
      summary: String(ev.summary || ''),
      description: String(ev.description || ''),
      cover_image_url: String(ev.image || ev.coverImage || ''),
      banner_image_url: String(ev.bannerImage || ''),
      location: String(ev.location || ''),
      organizer: String(ev.organizer || 'CASIC Cần Thơ'),
      start_date: safeDate(ev.startDate || ev.date),
      end_date: safeDate(ev.endDate || ev.startDate || ev.date),
      capacity: Math.max(0, parseInt(ev.capacity, 10) || 100),
      registered_count: Math.max(0, parseInt(ev.registeredCount, 10) || 0),
      is_featured: Boolean(ev.isFeatured),
      status: st
    };
  });
  const evSaved = await upsert('events', evRows, 'legacy_id');
  const evMap = Object.fromEntries(evSaved.map((r) => [r.legacy_id, r.id]));
  summary.events = { source: evRows.length, migrated: evSaved.length };

  // 8. Event Registrations
  const regRows = (db.eventRegistrations || []).map((r, i) => ({
    legacy_id: String(r.id || `reg-${i + 1}`),
    code: String(r.code || ''),
    event_id: evMap[String(r.eventId || '')] || null,
    full_name: String(r.fullName || 'Đại biểu'),
    email: String(r.email || ''),
    phone: String(r.phone || ''),
    unit: String(r.unit || ''),
    status: ['pending', 'confirmed', 'canceled'].includes(r.status) ? r.status : 'pending',
    attendance: r.attendance === 'checked_in' ? 'checked_in' : 'not_checked_in',
    registered_at: safeIso(r.registeredAt || r.createdAt)
  }));
  const regSaved = await upsert('event_registrations', regRows, 'legacy_id');
  summary.event_registrations = { source: regRows.length, migrated: regSaved.length };

  // 9. Room Bookings
  const bkRows = (db.roomBookings || []).map((b, i) => {
    const rawSt = String(b.status || 'pending').toLowerCase();
    const st = ['pending', 'confirmed', 'completed', 'rejected', 'canceled'].includes(rawSt) ? rawSt : 'pending';
    return {
      legacy_id: String(b.id || `bk-${i + 1}`),
      code: String(b.code || ''),
      facility_id: facMap[String(b.facilityId || '')] || null,
      room_id: roomMap[String(b.roomId || '')] || null,
      requester_name: String(b.userName || b.fullName || 'Khách đặt phòng'),
      requester_email: String(b.email || ''),
      requester_phone: String(b.phone || ''),
      requester_unit: String(b.unit || ''),
      booking_date: safeDate(b.date),
      start_time: String(b.startTime || ''),
      end_time: String(b.endTime || ''),
      purpose: String(b.purpose || ''),
      attendees: Math.max(0, parseInt(b.attendees, 10) || 1),
      status: st,
      admin_note: String(b.note || b.adminNote || '')
    };
  });
  const bkSaved = await upsert('room_bookings', bkRows, 'legacy_id');
  summary.room_bookings = { source: bkRows.length, migrated: bkSaved.length };

  // 10. Consulting Requests
  const conRows = (db.consultings || []).map((c, i) => {
    const rawSt = String(c.status || 'pending').toLowerCase();
    const st = ['pending', 'confirmed', 'completed', 'rejected', 'canceled'].includes(rawSt) ? rawSt : 'pending';
    return {
      legacy_id: String(c.id || `con-${i + 1}`),
      code: String(c.code || ''),
      requester_name: String(c.fullName || c.userName || 'Khách tư vấn'),
      requester_email: String(c.email || ''),
      requester_phone: String(c.phone || ''),
      requester_unit: String(c.unit || ''),
      consulting_type: String(c.type || ''),
      scheduled_date: safeDate(c.date),
      scheduled_time: String(c.time || ''),
      topic: String(c.topic || c.content || ''),
      status: st,
      admin_note: String(c.note || '')
    };
  });
  const conSaved = await upsert('consulting_requests', conRows, 'legacy_id');
  summary.consulting_requests = { source: conRows.length, migrated: conSaved.length };

  // 11. Media Library
  const mediaList = (db.cms && Array.isArray(db.cms.media)) ? db.cms.media : [];
  const mediaRows = mediaList.map((m, i) => {
    const mt = ['image', 'video', 'audio', 'document'].includes(m.mediaType) ? m.mediaType : 'image';
    const folder = String(m.folder || 'images/news');
    const bucket = mt === 'document' ? 'casic-documents'
      : (folder.includes('news') ? 'casic-news'
      : (folder.includes('event') ? 'casic-events'
      : (folder.includes('partner') || folder.includes('logo') ? 'casic-partners'
      : (folder.includes('banner') ? 'casic-banners'
      : (folder.includes('hub') || folder.includes('room') ? 'casic-facilities' : 'casic-media')))));
    return {
      legacy_id: String(m.id || `med-${i + 1}`),
      title: String(m.title || m.fileName || `Tệp ${i + 1}`),
      file_name: String(m.fileName || `file-${i + 1}`),
      bucket_name: bucket,
      folder,
      media_type: mt,
      format: String(m.format || 'JPG'),
      mime_type: String(m.mime || m.mimeType || 'image/jpeg'),
      size_bytes: Math.max(0, Number(m.sizeBytes || 0)),
      dimensions: String(m.dimensions || ''),
      duration: String(m.duration || ''),
      url: String(m.url || ''),
      storage_path: String(m.storagePath || m.url || ''),
      thumbnail_url: String(m.thumbnailUrl || ''),
      category: String(m.category || 'Thư viện'),
      tags: Array.isArray(m.tags) ? m.tags : [],
      alt_text: String(m.alt || ''),
      description: String(m.description || ''),
      status: m.status === 'hidden' ? 'hidden' : 'public',
      uploaded_by: String(m.uploadedBy || 'CASIC Administrator')
    };
  });
  const mediaSaved = await upsert('media_library', mediaRows, 'legacy_id');
  summary.media_library = { source: mediaRows.length, migrated: mediaSaved.length };

  // 12. System Settings
  const settingsSaved = await upsert('system_settings', [
    {
      setting_key: 'general',
      setting_value: db.settings || {},
      description: 'Cấu hình chung hệ thống CASIC'
    }
  ], 'setting_key');
  summary.system_settings = { source: 1, migrated: settingsSaved.length };

  console.log(JSON.stringify({ ok: true, summary }, null, 2));
}

main().catch((err) => {
  console.error('MIGRATION FAILED:', err.message);
  process.exit(1);
});
