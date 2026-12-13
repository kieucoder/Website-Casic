/* ==========================================================================
   CASIC.VN — SQLite Database Layer (server/db.js)
   Uses Node.js built-in node:sqlite (DatabaseSync) — Zero native build issues
   Tables:
     1. appointment_services
     2. appointment_locations
     3. appointment_staff
     4. appointments (with unique partial index preventing double-booking)
     5. appointment_notifications (email delivery audit & 24h dedup)
     6. appointment_slot_holds (temporary reservation lock during booking)
     7. appointment_settings (working hours, holidays, slot duration)
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const { SEED_EVENTS } = require('../js/events-data');

const DEFAULT_DB_DIR = path.resolve(__dirname, 'data');
const DEFAULT_DB_PATH = path.join(DEFAULT_DB_DIR, 'casic_appointments.db');
const HOLD_TTL_MS = 5 * 60 * 1000; // 5 minutes temporary slot hold

const DEFAULT_SETTINGS = {
  morningStart: '07:30',
  morningEnd: '11:00',
  afternoonStart: '13:30',
  afternoonEnd: '17:00',
  slotDurationMinutes: 30,
  closedWeekdays: [0, 6], // 0 = Chủ nhật, 6 = Thứ bảy (Admin can reconfigure anytime)
  holidays: [
    '2026-01-01',
    '2026-04-30',
    '2026-05-01',
    '2026-09-02',
    '2027-01-01'
  ]
};

const SEED_SERVICES = [
  {
    id: 'srv-ip',
    code: 'IP',
    name: 'Tư vấn và phát triển tài sản trí tuệ',
    short_desc: 'Hỗ trợ xác lập quyền, định giá, quản trị và bảo vệ tài sản trí tuệ cho doanh nghiệp, viện – trường.',
    bullets: [
      'Đăng ký sáng chế, nhãn hiệu, bản quyền.',
      'Định giá và quản trị tài sản trí tuệ.',
      'Bảo vệ thương hiệu.'
    ],
    image: 'image/news/articles/bk01-dt-shtt.jpg',
    icon_key: 'shield',
    default_staff_id: 'staff-01',
    sort_order: 1
  },
  {
    id: 'srv-tech',
    code: 'TECH',
    name: 'Chuyển giao công nghệ và thương mại hóa',
    short_desc: 'Kết nối trực tiếp giữa nhà khoa học, đơn vị cung ứng công nghệ với doanh nghiệp có nhu cầu ứng dụng.',
    bullets: [
      'Kết nối cung cầu công nghệ.',
      'Chuyển giao công nghệ.',
      'Thương mại hóa kết quả nghiên cứu.'
    ],
    image: 'image/news/featured/f5-10.jpg',
    icon_key: 'cpu',
    default_staff_id: 'staff-02',
    sort_order: 2
  },
  {
    id: 'srv-startup',
    code: 'STARTUP',
    name: 'Ươm tạo và tăng tốc khởi nghiệp',
    short_desc: 'Đồng hành cố vấn, huấn luyện và chuẩn hóa mô hình kinh doanh cho dự án khởi nghiệp sáng tạo.',
    bullets: [
      'Cố vấn khởi nghiệp.',
      'Đào tạo phát triển dự án.',
      'Hoàn thiện mô hình kinh doanh.'
    ],
    image: 'image/news/articles/sk170726-leramat.jpg',
    icon_key: 'rocket',
    default_staff_id: 'staff-03',
    sort_order: 3
  },
  {
    id: 'srv-space',
    code: 'SPACE',
    name: 'Không gian làm việc và hạ tầng kỹ thuật',
    short_desc: 'Kết nối sử dụng không gian làm việc chung, phòng lab công nghệ và khu vực trưng bày sản phẩm tại CASIC.',
    bullets: [
      'Co-working Space.',
      'AI Lab & Media Lab.',
      'Maker Space / FabLab & Không gian trưng bày sản phẩm.'
    ],
    image: 'image/hubs/02-casic-coworking.png',
    icon_key: 'building',
    default_staff_id: 'staff-04',
    sort_order: 4
  },
  {
    id: 'srv-invest',
    code: 'INVEST',
    name: 'Kết nối đầu tư và phát triển thị trường',
    short_desc: 'Mở rộng cơ hội gọi vốn, xúc tiến thương mại và phát triển mạng lưới đối tác trong nước và quốc tế.',
    bullets: [
      'Kết nối nhà đầu tư.',
      'Xúc tiến thương mại.',
      'Phát triển thị trường.'
    ],
    image: 'image/news/articles/hoat-dong-ket-noi-cung-cau-1.jpg',
    icon_key: 'trending',
    default_staff_id: 'staff-05',
    sort_order: 5
  },
  {
    id: 'srv-digital',
    code: 'DIGITAL',
    name: 'Tư vấn chuyển đổi số và chuyển đổi xanh',
    short_desc: 'Xây dựng lộ trình ứng dụng công nghệ số, tự động hóa và giải pháp sản xuất xanh bền vững.',
    bullets: [
      'Tư vấn ứng dụng công nghệ số.',
      'Giải pháp chuyển đổi xanh.',
      'Phát triển bền vững.'
    ],
    image: 'image/news/articles/h07-4.jpg',
    icon_key: 'leaf',
    default_staff_id: 'staff-06',
    sort_order: 6
  }
];

// 100% Verified 05 CASIC Facilities synced directly from js/ecosystem-data.js
const SEED_LOCATIONS = [
  {
    id: 'loc-01',
    hub_number: 1,
    code: 'CASIC-HUB',
    name: 'CASIC Hub',
    role: 'Khu Trung tâm điều phối hệ thống',
    address: '29 Cách Mạng Tháng Tám, phường Ninh Kiều, TP. Cần Thơ',
    phone: '02923 824 031',
    email: 'casic@cantho.gov.vn',
    image: 'image/hubs/01-casic-hub.jpg',
    area_tag: 'P. Ninh Kiều • TP. Cần Thơ'
  },
  {
    id: 'loc-02',
    hub_number: 2,
    code: 'CASIC-COWORKING',
    name: 'CASIC Co-working Space',
    role: 'Khu Làm việc chung & Không gian cộng đồng',
    address: '118/3 Trần Phú, phường Cái Khế, TP. Cần Thơ',
    phone: '02923 824 031',
    email: 'casic@cantho.gov.vn',
    image: 'image/hubs/02-casic-coworking.png',
    area_tag: 'P. Cái Khế • Trụ sở chính'
  },
  {
    id: 'loc-03',
    hub_number: 3,
    code: 'CASIC-SERVICES',
    name: 'CASIC Services Hub',
    role: 'Khu Tư vấn & Cung ứng dịch vụ KH&CN, ĐMST và CĐS',
    address: '07 Điện Biên Phủ, phường Vị Tân, TP. Cần Thơ',
    phone: '0292 382 40 31 – 0292 383 66 77',
    email: 'casic@cantho.gov.vn',
    image: 'image/hubs/03-casic-services.png',
    area_tag: 'P. Vị Tân • Phía Nam'
  },
  {
    id: 'loc-04',
    hub_number: 4,
    code: 'CASIC-LOCAL',
    name: 'CASIC Local Hub',
    role: 'Khu Khởi nghiệp & ĐMST đặc thù địa phương',
    address: '217 Trần Bình Trọng, phường Phú Lợi, TP. Cần Thơ',
    phone: '0292 383 66 77',
    email: 'casic@cantho.gov.vn',
    image: 'image/hubs/04-casic-local.png',
    area_tag: 'P. Phú Lợi • Đông Nam'
  },
  {
    id: 'loc-05',
    hub_number: 5,
    code: 'CASIC-COMPLEX',
    name: 'CASIC Complex Hub',
    role: 'Khu phức hợp Khởi nghiệp & Đổi mới sáng tạo trọng điểm',
    address: 'Đường Nguyễn Huệ, phường Vị Tân, TP. Cần Thơ',
    phone: '02923 824 031',
    email: 'casic@cantho.gov.vn',
    image: 'image/hubs/05-casic-complex.png',
    area_tag: 'P. Vị Tân • Quy mô cấp vùng'
  }
];

// Authentic CASIC Leadership & Department Heads synced from js/staff.js
const SEED_STAFF = [
  {
    id: 'staff-01',
    name: 'Lê Thị Ngọc Hương',
    role: 'Trưởng phòng Giải pháp',
    department: 'Phòng Giải pháp & Sở hữu trí tuệ',
    email: 'casic@cantho.gov.vn',
    phone: '02923 824 031',
    specialty_service_id: 'srv-ip'
  },
  {
    id: 'staff-02',
    name: 'Huỳnh Tấn Vụ',
    role: 'Phó Giám đốc CASIC',
    department: 'Phụ trách Chuyển giao công nghệ & Kết nối doanh nghiệp',
    email: 'casic@cantho.gov.vn',
    phone: '02923 824 031',
    specialty_service_id: 'srv-tech'
  },
  {
    id: 'staff-03',
    name: 'Lê Thị Thu Sương',
    role: 'Phó Trưởng phòng Đổi mới sáng tạo',
    department: 'Phòng Đổi mới sáng tạo & Ươm tạo khởi nghiệp',
    email: 'casic@cantho.gov.vn',
    phone: '02923 824 031',
    specialty_service_id: 'srv-startup'
  },
  {
    id: 'staff-04',
    name: 'Nguyễn Thúy Hằng',
    role: 'Phó Trưởng phòng Hành chính',
    department: 'Điều phối Hạ tầng & Không gian CASIC',
    email: 'casic@cantho.gov.vn',
    phone: '02923 824 031',
    specialty_service_id: 'srv-space'
  },
  {
    id: 'staff-05',
    name: 'Lê Nguyễn Trung Khanh',
    role: 'Phó Giám đốc CASIC',
    department: 'Phụ trách Hệ sinh thái, Đầu tư & Thị trường',
    email: 'casic@cantho.gov.vn',
    phone: '02923 824 031',
    specialty_service_id: 'srv-invest'
  },
  {
    id: 'staff-06',
    name: 'Nguyễn Thanh Điền',
    role: 'Phó Giám đốc CASIC',
    department: 'Phụ trách Hạ tầng số, Chuyển đổi số & Chuyển đổi xanh',
    email: 'casic@cantho.gov.vn',
    phone: '02923 824 031',
    specialty_service_id: 'srv-digital'
  }
];

function parseTimeToMin(hhmm) {
  const parts = String(hhmm || '00:00').split(':');
  return parseInt(parts[0], 10) * 60 + parseInt(parts[1] || '0', 10);
}

function minToTime(mins) {
  const h = String(Math.floor(mins / 60)).padStart(2, '0');
  const m = String(mins % 60).padStart(2, '0');
  return h + ':' + m;
}

function generateSlotsFromSettings(settings) {
  const cfg = Object.assign({}, DEFAULT_SETTINGS, settings || {});
  const dur = Math.max(15, Math.min(120, parseInt(cfg.slotDurationMinutes, 10) || 30));
  const buildRange = (startStr, endStr, session) => {
    const out = [];
    let cur = parseTimeToMin(startStr);
    const end = parseTimeToMin(endStr);
    while (cur + dur <= end) {
      out.push({
        session,
        start_time: minToTime(cur),
        end_time: minToTime(cur + dur),
        label: minToTime(cur) + ' – ' + minToTime(cur + dur)
      });
      cur += dur;
    }
    return out;
  };
  return {
    morning: buildRange(cfg.morningStart, cfg.morningEnd, 'morning'),
    afternoon: buildRange(cfg.afternoonStart, cfg.afternoonEnd, 'afternoon')
  };
}

function initDatabase(customDbPath) {
  const dbPath = customDbPath || process.env.CASIC_DB_PATH || DEFAULT_DB_PATH;
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);

  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS appointment_staff (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      department TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      specialty_service_id TEXT,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS appointment_services (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      short_desc TEXT NOT NULL,
      bullet_points_json TEXT NOT NULL,
      image TEXT NOT NULL,
      icon_key TEXT NOT NULL,
      default_staff_id TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (default_staff_id) REFERENCES appointment_staff(id)
    );

    CREATE TABLE IF NOT EXISTS appointment_locations (
      id TEXT PRIMARY KEY,
      hub_number INTEGER NOT NULL UNIQUE,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      address TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      image TEXT NOT NULL,
      area_tag TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_code TEXT NOT NULL UNIQUE,
      service_id TEXT NOT NULL,
      location_id TEXT NOT NULL,
      meeting_mode TEXT NOT NULL CHECK (meeting_mode IN ('IN_PERSON', 'ONLINE')),
      meeting_link TEXT DEFAULT '',
      meeting_instructions TEXT DEFAULT '',
      appointment_date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      organization TEXT DEFAULT '',
      job_title TEXT DEFAULT '',
      attendees_count INTEGER NOT NULL DEFAULT 1,
      topic_content TEXT NOT NULL,
      attachment_name TEXT DEFAULT '',
      attachment_path TEXT DEFAULT '',
      attachment_size INTEGER DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING','CONFIRMED','RESCHEDULE_PROPOSED','REJECTED','COMPLETED','CANCELLED')),
      assigned_staff_id TEXT NOT NULL,
      internal_notes TEXT DEFAULT '',
      decision_reason TEXT DEFAULT '',
      proposed_date TEXT DEFAULT '',
      proposed_start_time TEXT DEFAULT '',
      proposed_end_time TEXT DEFAULT '',
      reminder_sent_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (service_id) REFERENCES appointment_services(id),
      FOREIGN KEY (location_id) REFERENCES appointment_locations(id),
      FOREIGN KEY (assigned_staff_id) REFERENCES appointment_staff(id)
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_unique_active_slot
      ON appointments (assigned_staff_id, appointment_date, start_time)
      WHERE status IN ('PENDING', 'CONFIRMED');

    CREATE INDEX IF NOT EXISTS idx_appointments_date_status
      ON appointments (appointment_date, status);

    CREATE TABLE IF NOT EXISTS appointment_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_id INTEGER NOT NULL,
      notification_type TEXT NOT NULL,
      recipient_email TEXT NOT NULL,
      subject TEXT NOT NULL,
      body_preview TEXT DEFAULT '',
      status TEXT NOT NULL CHECK (status IN ('SENT', 'FAILED', 'NOT_CONFIGURED')),
      error_message TEXT DEFAULT '',
      smtp_response TEXT DEFAULT '',
      sent_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_notif_appt_type
      ON appointment_notifications (appointment_id, notification_type);

    CREATE TABLE IF NOT EXISTS appointment_slot_holds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hold_token TEXT NOT NULL UNIQUE,
      staff_id TEXT NOT NULL,
      service_id TEXT NOT NULL,
      location_id TEXT NOT NULL,
      appointment_date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_holds_lookup
      ON appointment_slot_holds (staff_id, appointment_date, start_time, expires_at);

    CREATE TABLE IF NOT EXISTS appointment_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS event_registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      registration_code TEXT NOT NULL UNIQUE,
      event_slug TEXT DEFAULT '',
      event_title TEXT NOT NULL,
      event_category TEXT DEFAULT 'Sự kiện & hoạt động',
      event_time TEXT DEFAULT '',
      event_location TEXT DEFAULT '',
      event_organizer TEXT DEFAULT 'Sở KH&CN TP. Cần Thơ • CASIC',
      full_name TEXT NOT NULL,
      gender TEXT NOT NULL CHECK (gender IN ('Nam', 'Nữ', 'Khác')),
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      participant_type TEXT NOT NULL,
      organization TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'REGISTERED',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_evt_reg_created
      ON event_registrations (created_at DESC);

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      short_title TEXT DEFAULT '',
      summary TEXT NOT NULL,
      description TEXT DEFAULT '',
      type TEXT NOT NULL DEFAULT 'Sự kiện',
      mode TEXT NOT NULL DEFAULT 'offline' CHECK (mode IN ('offline', 'online', 'hybrid')),
      start_at TEXT NOT NULL,
      end_at TEXT NOT NULL,
      registration_deadline TEXT DEFAULT '',
      venue_name TEXT NOT NULL DEFAULT '',
      venue_address TEXT DEFAULT '',
      venue_note TEXT DEFAULT '',
      map_url TEXT DEFAULT '',
      capacity INTEGER DEFAULT NULL,
      scale_label TEXT DEFAULT '',
      scale_note TEXT DEFAULT '',
      is_featured INTEGER NOT NULL DEFAULT 0,
      cover_image TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
      organizer TEXT DEFAULT 'Sở KH&CN TP. Cần Thơ • CASIC',
      co_organizer TEXT DEFAULT '',
      support_phone TEXT DEFAULT '02923 824 031',
      support_email TEXT DEFAULT 'casic@cantho.gov.vn',
      tags_json TEXT NOT NULL DEFAULT '[]',
      agenda_json TEXT NOT NULL DEFAULT '[]',
      article_url TEXT DEFAULT '',
      seed_baseline_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_events_featured_start
      ON events (status, is_featured DESC, start_at ASC);

    CREATE TABLE IF NOT EXISTS event_portal_registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL,
      user_id TEXT DEFAULT NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      organization TEXT DEFAULT '',
      role TEXT NOT NULL DEFAULT 'Khác',
      attend_days_json TEXT NOT NULL DEFAULT '[]',
      note TEXT DEFAULT '',
      consent INTEGER NOT NULL DEFAULT 1,
      ticket_code TEXT NOT NULL UNIQUE,
      checked_in_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_ev_portal_reg_unique_email
      ON event_portal_registrations (event_id, lower(email));

    CREATE INDEX IF NOT EXISTS idx_ev_portal_reg_event
      ON event_portal_registrations (event_id, created_at DESC);
  `);

  // Idempotent seed for verified CASIC events (preserves existing records if edited)
  const seedEventStmt = db.prepare(`
    INSERT OR IGNORE INTO events (
      slug, title, short_title, summary, description, type, mode,
      start_at, end_at, registration_deadline, venue_name, venue_address,
      venue_note, map_url, capacity, scale_label, scale_note,
      is_featured, cover_image, status, organizer, co_organizer,
      support_phone, support_email, tags_json, agenda_json, article_url,
      seed_baseline_count, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const seedNowIso = new Date().toISOString();
  for (const ev of SEED_EVENTS) {
    seedEventStmt.run(
      ev.slug,
      ev.title,
      ev.short_title || '',
      ev.summary || '',
      ev.description || '',
      ev.type || 'Sự kiện',
      ev.mode || 'offline',
      ev.start_at,
      ev.end_at,
      ev.registration_deadline || ev.end_at,
      ev.venue_name || '',
      ev.venue_address || '',
      ev.venue_note || '',
      ev.map_url || '',
      typeof ev.capacity === 'number' ? ev.capacity : null,
      ev.scale_label || '',
      ev.scale_note || '',
      ev.is_featured ? 1 : 0,
      ev.cover_image || '',
      ev.status || 'published',
      ev.organizer || 'Sở KH&CN TP. Cần Thơ',
      ev.co_organizer || '',
      ev.support_phone || '02923 824 031',
      ev.support_email || 'casic@cantho.gov.vn',
      JSON.stringify(ev.tags || []),
      JSON.stringify(ev.agenda || []),
      ev.article_url || '',
      typeof ev.registered_count === 'number' ? ev.registered_count : 0,
      seedNowIso,
      seedNowIso
    );
  }

  // Seed verified staff
  const upsertStaff = db.prepare(`
    INSERT INTO appointment_staff (id, name, role, department, email, phone, specialty_service_id, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      role = excluded.role,
      department = excluded.department,
      email = excluded.email,
      phone = excluded.phone,
      specialty_service_id = excluded.specialty_service_id
  `);
  for (const s of SEED_STAFF) {
    upsertStaff.run(s.id, s.name, s.role, s.department, s.email, s.phone, s.specialty_service_id);
  }

  // Seed 6 required services
  const upsertService = db.prepare(`
    INSERT INTO appointment_services (id, code, name, short_desc, bullet_points_json, image, icon_key, default_staff_id, sort_order, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      short_desc = excluded.short_desc,
      bullet_points_json = excluded.bullet_points_json,
      image = excluded.image,
      icon_key = excluded.icon_key,
      default_staff_id = excluded.default_staff_id,
      sort_order = excluded.sort_order
  `);
  for (const srv of SEED_SERVICES) {
    upsertService.run(
      srv.id,
      srv.code,
      srv.name,
      srv.short_desc,
      JSON.stringify(srv.bullets),
      srv.image,
      srv.icon_key,
      srv.default_staff_id,
      srv.sort_order
    );
  }

  // Seed 5 real CASIC locations
  const upsertLoc = db.prepare(`
    INSERT INTO appointment_locations (id, hub_number, code, name, role, address, phone, email, image, area_tag, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      role = excluded.role,
      address = excluded.address,
      phone = excluded.phone,
      email = excluded.email,
      image = excluded.image,
      area_tag = excluded.area_tag
  `);
  for (const l of SEED_LOCATIONS) {
    upsertLoc.run(l.id, l.hub_number, l.code, l.name, l.role, l.address, l.phone, l.email, l.image, l.area_tag);
  }

  // Seed default schedule settings if absent
  const existingCfg = db.prepare('SELECT value_json FROM appointment_settings WHERE key = ?').get('schedule');
  if (!existingCfg) {
    db.prepare('INSERT INTO appointment_settings (key, value_json, updated_at) VALUES (?, ?, ?)').run(
      'schedule',
      JSON.stringify(DEFAULT_SETTINGS),
      new Date().toISOString()
    );
  }

  function getSettings() {
    const row = db.prepare('SELECT value_json FROM appointment_settings WHERE key = ?').get('schedule');
    if (!row) return Object.assign({}, DEFAULT_SETTINGS);
    try {
      return Object.assign({}, DEFAULT_SETTINGS, JSON.parse(row.value_json));
    } catch {
      return Object.assign({}, DEFAULT_SETTINGS);
    }
  }

  function updateSettings(patch) {
    const cur = getSettings();
    const next = {
      morningStart: /^\d{2}:\d{2}$/.test(patch.morningStart || '') ? patch.morningStart : cur.morningStart,
      morningEnd: /^\d{2}:\d{2}$/.test(patch.morningEnd || '') ? patch.morningEnd : cur.morningEnd,
      afternoonStart: /^\d{2}:\d{2}$/.test(patch.afternoonStart || '') ? patch.afternoonStart : cur.afternoonStart,
      afternoonEnd: /^\d{2}:\d{2}$/.test(patch.afternoonEnd || '') ? patch.afternoonEnd : cur.afternoonEnd,
      slotDurationMinutes: Math.max(15, Math.min(120, parseInt(patch.slotDurationMinutes, 10) || cur.slotDurationMinutes)),
      closedWeekdays: Array.isArray(patch.closedWeekdays)
        ? patch.closedWeekdays.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
        : cur.closedWeekdays,
      holidays: Array.isArray(patch.holidays)
        ? Array.from(new Set(patch.holidays.map((s) => String(s).trim()).filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s)))).sort()
        : cur.holidays
    };
    db.prepare(`
      INSERT INTO appointment_settings (key, value_json, updated_at)
      VALUES ('schedule', ?, ?)
      ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
    `).run(JSON.stringify(next), new Date().toISOString());
    return next;
  }

  function purgeExpiredHolds() {
    db.prepare('DELETE FROM appointment_slot_holds WHERE expires_at <= ?').run(new Date().toISOString());
  }

  function getServices() {
    return db.prepare('SELECT * FROM appointment_services WHERE is_active = 1 ORDER BY sort_order ASC').all().map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      short_desc: r.short_desc,
      bullets: JSON.parse(r.bullet_points_json || '[]'),
      image: r.image,
      icon_key: r.icon_key,
      default_staff_id: r.default_staff_id,
      sort_order: r.sort_order
    }));
  }

  function getLocations() {
    return db.prepare('SELECT * FROM appointment_locations WHERE is_active = 1 ORDER BY hub_number ASC').all();
  }

  function getStaff() {
    return db.prepare('SELECT * FROM appointment_staff WHERE is_active = 1 ORDER BY id ASC').all();
  }

  function resolveStaffForService(serviceId) {
    const srv = db.prepare('SELECT default_staff_id FROM appointment_services WHERE id = ?').get(serviceId);
    return srv ? srv.default_staff_id : 'staff-01';
  }

  function getVietnamNow() {
    // Format current wall-clock time in UTC+7 (Asia/Ho_Chi_Minh)
    const now = new Date();
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
    const vn = new Date(utcMs + 7 * 3600000);
    const pad = (n) => String(n).padStart(2, '0');
    return {
      dateStr: `${vn.getFullYear()}-${pad(vn.getMonth() + 1)}-${pad(vn.getDate())}`,
      timeStr: `${pad(vn.getHours())}:${pad(vn.getMinutes())}`,
      vnDate: vn
    };
  }

  function getDaySlots({ date, serviceId, staffId, holdToken }) {
    purgeExpiredHolds();
    const settings = getSettings();
    const targetStaffId = staffId || resolveStaffForService(serviceId);
    const { morning, afternoon } = generateSlotsFromSettings(settings);
    const allSlots = morning.concat(afternoon);

    const vnNow = getVietnamNow();
    const isPastDate = date < vnNow.dateStr;
    const [y, m, d] = date.split('-').map(Number);
    const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const isClosedWeekday = settings.closedWeekdays.includes(weekday);
    const isHoliday = settings.holidays.includes(date);

    const bookedRows = db.prepare(`
      SELECT start_time, status, appointment_code
      FROM appointments
      WHERE assigned_staff_id = ? AND appointment_date = ? AND status IN ('PENDING', 'CONFIRMED')
    `).all(targetStaffId, date);
    const bookedMap = new Map(bookedRows.map((r) => [r.start_time, r]));

    const holdRows = db.prepare(`
      SELECT start_time, hold_token, expires_at
      FROM appointment_slot_holds
      WHERE staff_id = ? AND appointment_date = ? AND expires_at > ?
    `).all(targetStaffId, date, new Date().toISOString());
    const holdMap = new Map(holdRows.map((r) => [r.start_time, r]));

    const annotate = (slot) => {
      let state = 'available';
      let reason = '';
      let isOwnHold = false;
      if (isPastDate || isHoliday || isClosedWeekday) {
        state = 'unavailable';
        reason = isPastDate ? 'Ngày đã qua' : isHoliday ? 'Ngày lễ' : 'Ngày nghỉ cuối tuần';
      } else if (date === vnNow.dateStr && slot.start_time <= vnNow.timeStr) {
        state = 'past';
        reason = 'Khung giờ đã qua';
      } else if (bookedMap.has(slot.start_time)) {
        const b = bookedMap.get(slot.start_time);
        state = 'booked';
        reason = b.status === 'CONFIRMED' ? 'Đã có lịch xác nhận' : 'Đã có yêu cầu chờ xác nhận';
      } else if (holdMap.has(slot.start_time)) {
        const h = holdMap.get(slot.start_time);
        if (holdToken && h.hold_token === holdToken) {
          state = 'available';
          isOwnHold = true;
        } else {
          state = 'held';
          reason = 'Đang được khách khác giữ chỗ tạm thời';
        }
      }
      return Object.assign({}, slot, { state, reason, isOwnHold });
    };

    const morningOut = morning.map(annotate);
    const afternoonOut = afternoon.map(annotate);
    const availableCount = morningOut.concat(afternoonOut).filter((s) => s.state === 'available').length;

    return {
      date,
      staff_id: targetStaffId,
      isPastDate,
      isHoliday,
      isClosedWeekday,
      totalSlots: allSlots.length,
      availableCount,
      morning: morningOut,
      afternoon: afternoonOut
    };
  }

  function getMonthCalendar({ year, month, serviceId }) {
    purgeExpiredHolds();
    const settings = getSettings();
    const targetStaffId = resolveStaffForService(serviceId);
    const { morning, afternoon } = generateSlotsFromSettings(settings);
    const totalPerDay = morning.length + afternoon.length;
    const vnNow = getVietnamNow();

    const pad = (n) => String(n).padStart(2, '0');
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const monthPrefix = `${year}-${pad(month)}`;

    const bookedRows = db.prepare(`
      SELECT appointment_date, start_time
      FROM appointments
      WHERE assigned_staff_id = ? AND appointment_date LIKE ? AND status IN ('PENDING', 'CONFIRMED')
    `).all(targetStaffId, `${monthPrefix}-%`);

    const holdRows = db.prepare(`
      SELECT appointment_date, start_time
      FROM appointment_slot_holds
      WHERE staff_id = ? AND appointment_date LIKE ? AND expires_at > ?
    `).all(targetStaffId, `${monthPrefix}-%`, new Date().toISOString());

    const busyByDay = new Map();
    for (const r of bookedRows.concat(holdRows)) {
      if (!busyByDay.has(r.appointment_date)) busyByDay.set(r.appointment_date, new Set());
      busyByDay.get(r.appointment_date).add(r.start_time);
    }

    const days = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${monthPrefix}-${pad(d)}`;
      const weekday = new Date(Date.UTC(year, month - 1, d)).getUTCDay();
      let status = 'available';
      let availableCount = totalPerDay;

      if (dateStr < vnNow.dateStr) {
        status = 'past';
        availableCount = 0;
      } else if (settings.holidays.includes(dateStr)) {
        status = 'holiday';
        availableCount = 0;
      } else if (settings.closedWeekdays.includes(weekday)) {
        status = 'closed';
        availableCount = 0;
      } else {
        const busySet = busyByDay.get(dateStr) || new Set();
        const all = morning.concat(afternoon);
        availableCount = all.filter((s) => {
          if (dateStr === vnNow.dateStr && s.start_time <= vnNow.timeStr) return false;
          return !busySet.has(s.start_time);
        }).length;
        status = availableCount > 0 ? 'available' : 'full';
      }

      days.push({ date: dateStr, day: d, weekday, status, availableCount, totalSlots: totalPerDay });
    }

    return { year, month, staff_id: targetStaffId, totalPerDay, days };
  }

  function createOrRefreshHold({ serviceId, locationId, date, startTime, existingToken }) {
    purgeExpiredHolds();
    const staffId = resolveStaffForService(serviceId);
    const dayInfo = getDaySlots({ date, serviceId, staffId, holdToken: existingToken });
    const allSlots = dayInfo.morning.concat(dayInfo.afternoon);
    const slot = allSlots.find((s) => s.start_time === startTime);

    if (!slot) {
      return { ok: false, status: 400, error: 'Khung giờ không hợp lệ theo lịch làm việc của CASIC.' };
    }
    if (slot.state !== 'available') {
      return { ok: false, status: 409, error: slot.reason || 'Khung giờ này đã được đặt hoặc đang được giữ chỗ.' };
    }

    const token = existingToken || crypto.randomBytes(16).toString('hex');
    const nowIso = new Date().toISOString();
    const expiresAt = new Date(Date.now() + HOLD_TTL_MS).toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
      // Release any previous slot held by the same browser session token
      if (existingToken) {
        db.prepare('DELETE FROM appointment_slot_holds WHERE hold_token = ?').run(existingToken);
      }

      // Double check inside lock
      const conflictAppt = db.prepare(`
        SELECT id FROM appointments
        WHERE assigned_staff_id = ? AND appointment_date = ? AND start_time = ? AND status IN ('PENDING', 'CONFIRMED')
      `).get(staffId, date, startTime);
      if (conflictAppt) {
        db.exec('ROLLBACK');
        return { ok: false, status: 409, error: 'Khung giờ vừa có lịch đặt khác. Vui lòng chọn khung giờ còn trống.' };
      }

      const conflictHold = db.prepare(`
        SELECT id FROM appointment_slot_holds
        WHERE staff_id = ? AND appointment_date = ? AND start_time = ? AND expires_at > ?
      `).get(staffId, date, startTime, nowIso);
      if (conflictHold) {
        db.exec('ROLLBACK');
        return { ok: false, status: 409, error: 'Khung giờ đang được giữ chỗ tạm thời. Vui lòng chọn giờ khác.' };
      }

      db.prepare(`
        INSERT INTO appointment_slot_holds (hold_token, staff_id, service_id, location_id, appointment_date, start_time, end_time, expires_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(token, staffId, serviceId, locationId || 'loc-01', date, slot.start_time, slot.end_time, expiresAt, nowIso);

      db.exec('COMMIT');
      return { ok: true, hold_token: token, expires_at: expiresAt, staff_id: staffId, slot };
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch {}
      throw err;
    }
  }

  function releaseHold(token) {
    if (!token) return;
    db.prepare('DELETE FROM appointment_slot_holds WHERE hold_token = ?').run(token);
  }

  function generateAppointmentCode(year) {
    const prefix = `CASIC-${year}-`;
    const row = db.prepare(`
      SELECT appointment_code FROM appointments
      WHERE appointment_code LIKE ?
      ORDER BY id DESC LIMIT 1
    `).get(`${prefix}%`);
    let seq = 1;
    if (row && row.appointment_code) {
      const m = row.appointment_code.match(/-(\d+)$/);
      if (m) seq = parseInt(m[1], 10) + 1;
    }
    return prefix + String(seq).padStart(5, '0');
  }

  function hydrateAppointment(row) {
    if (!row) return null;
    const service = db.prepare('SELECT * FROM appointment_services WHERE id = ?').get(row.service_id);
    const location = db.prepare('SELECT * FROM appointment_locations WHERE id = ?').get(row.location_id);
    const staff = db.prepare('SELECT * FROM appointment_staff WHERE id = ?').get(row.assigned_staff_id);
    const notifications = db.prepare(`
      SELECT id, notification_type, recipient_email, subject, status, error_message, sent_at, created_at
      FROM appointment_notifications
      WHERE appointment_id = ?
      ORDER BY id DESC
    `).all(row.id);

    return Object.assign({}, row, {
      service_name: service ? service.name : row.service_id,
      service_code: service ? service.code : '',
      location_name: location ? location.name : row.location_id,
      location_address: location ? location.address : '',
      location_phone: location ? location.phone : '02923 824 031',
      staff_name: staff ? staff.name : '',
      staff_role: staff ? staff.role : '',
      staff_department: staff ? staff.department : '',
      staff_email: staff ? staff.email : 'casic@cantho.gov.vn',
      notifications
    });
  }

  function createAppointment(payload) {
    purgeExpiredHolds();
    const staffId = resolveStaffForService(payload.service_id);
    const dayInfo = getDaySlots({
      date: payload.appointment_date,
      serviceId: payload.service_id,
      staffId,
      holdToken: payload.hold_token
    });

    const slot = dayInfo.morning.concat(dayInfo.afternoon).find((s) => s.start_time === payload.start_time);
    if (!slot) {
      return { ok: false, status: 400, error: 'Khung giờ không nằm trong khung thời gian làm việc hợp lệ.' };
    }
    if (slot.state !== 'available') {
      return { ok: false, status: 409, error: slot.reason || 'Khung giờ đã kín hoặc đang được giữ chỗ.' };
    }

    const nowIso = new Date().toISOString();
    const year = parseInt(payload.appointment_date.slice(0, 4), 10) || new Date().getFullYear();

    db.exec('BEGIN IMMEDIATE');
    try {
      const existing = db.prepare(`
        SELECT id FROM appointments
        WHERE assigned_staff_id = ? AND appointment_date = ? AND start_time = ? AND status IN ('PENDING', 'CONFIRMED')
      `).get(staffId, payload.appointment_date, slot.start_time);

      if (existing) {
        db.exec('ROLLBACK');
        return { ok: false, status: 409, error: 'Khung giờ đã có người đặt trước. Vui lòng chọn khung giờ khác.' };
      }

      const otherHold = db.prepare(`
        SELECT id FROM appointment_slot_holds
        WHERE staff_id = ? AND appointment_date = ? AND start_time = ? AND expires_at > ? AND hold_token != ?
      `).get(staffId, payload.appointment_date, slot.start_time, nowIso, payload.hold_token || '');

      if (otherHold) {
        db.exec('ROLLBACK');
        return { ok: false, status: 409, error: 'Khung giờ đang được khách hàng khác giữ chỗ. Vui lòng chọn giờ khác.' };
      }

      const code = generateAppointmentCode(year);
      const info = db.prepare(`
        INSERT INTO appointments (
          appointment_code, service_id, location_id, meeting_mode,
          appointment_date, start_time, end_time,
          customer_name, customer_email, customer_phone,
          organization, job_title, attendees_count, topic_content,
          attachment_name, attachment_path, attachment_size,
          status, assigned_staff_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?)
      `).run(
        code,
        payload.service_id,
        payload.location_id,
        payload.meeting_mode,
        payload.appointment_date,
        slot.start_time,
        slot.end_time,
        payload.customer_name,
        payload.customer_email,
        payload.customer_phone,
        payload.organization || '',
        payload.job_title || '',
        Math.max(1, Math.min(200, parseInt(payload.attendees_count, 10) || 1)),
        payload.topic_content || '',
        payload.attachment_name || '',
        payload.attachment_path || '',
        payload.attachment_size || 0,
        staffId,
        nowIso,
        nowIso
      );

      if (payload.hold_token) {
        db.prepare('DELETE FROM appointment_slot_holds WHERE hold_token = ?').run(payload.hold_token);
      }

      db.exec('COMMIT');
      const created = db.prepare('SELECT * FROM appointments WHERE id = ?').get(info.lastInsertRowid);
      return { ok: true, appointment: hydrateAppointment(created) };
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch {}
      if (String(err.message || '').includes('UNIQUE')) {
        return { ok: false, status: 409, error: 'Khung giờ vừa được đặt bởi yêu cầu khác. Vui lòng chọn giờ khác.' };
      }
      throw err;
    }
  }

  function recordNotificationLog({ appointmentId, type, recipient, subject, preview, status, error, smtpResponse }) {
    const nowIso = new Date().toISOString();
    db.prepare(`
      INSERT INTO appointment_notifications (
        appointment_id, notification_type, recipient_email, subject, body_preview,
        status, error_message, smtp_response, sent_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      appointmentId,
      type,
      recipient || '',
      subject || '',
      String(preview || '').slice(0, 400),
      status,
      error || '',
      smtpResponse || '',
      status === 'SENT' ? nowIso : null,
      nowIso
    );
  }

  function getAppointmentById(id) {
    const row = db.prepare('SELECT * FROM appointments WHERE id = ?').get(Number(id));
    return hydrateAppointment(row);
  }

  function getAppointmentByCode(code) {
    const row = db.prepare('SELECT * FROM appointments WHERE UPPER(appointment_code) = UPPER(?)').get(String(code || '').trim());
    return hydrateAppointment(row);
  }

  function findAppointmentsByContactOrCodes({ contact = '', codes = [] } = {}) {
    const cleanContact = String(contact || '').trim().toLowerCase();
    const contactDigits = cleanContact.replace(/\D/g, '');
    const cleanCodes = Array.isArray(codes)
      ? codes.map((c) => String(c || '').trim().toUpperCase()).filter(Boolean)
      : [];

    if (!cleanContact && cleanCodes.length === 0) return [];

    const allRows = db.prepare('SELECT * FROM appointments ORDER BY appointment_date DESC, start_time DESC, id DESC').all();
    const matched = allRows.filter((r) => {
      if (cleanCodes.includes(String(r.appointment_code || '').toUpperCase())) return true;
      if (cleanContact) {
        if (String(r.appointment_code || '').toLowerCase() === cleanContact) return true;
        if (String(r.customer_email || '').toLowerCase() === cleanContact) return true;
        const phoneDigits = String(r.customer_phone || '').replace(/\D/g, '');
        if (contactDigits.length >= 6 && phoneDigits.includes(contactDigits)) return true;
      }
      return false;
    });
    return matched.map(hydrateAppointment);
  }

  function getHoursUntilAppointment(appointmentDate, startTime) {
    const apptMs = new Date(`${appointmentDate}T${startTime}:00+07:00`).getTime();
    if (Number.isNaN(apptMs)) return Infinity;
    return (apptMs - Date.now()) / 3600000;
  }

  function rescheduleAppointmentByCustomer(id, { appointment_date, start_time, hold_token = '' } = {}) {
    purgeExpiredHolds();
    const current = db.prepare('SELECT * FROM appointments WHERE id = ?').get(Number(id));
    if (!current) return { ok: false, status: 404, error: 'Không tìm thấy lịch hẹn.' };
    if (['CANCELLED', 'COMPLETED', 'REJECTED'].includes(current.status)) {
      return { ok: false, status: 400, error: 'Không thể đổi lịch hẹn đã kết thúc hoặc đã hủy.' };
    }
    if (getHoursUntilAppointment(current.appointment_date, current.start_time) < 4) {
      return {
        ok: false,
        status: 400,
        error: 'Theo quy định của CASIC, chỉ được đổi lịch hẹn trước giờ hẹn tối thiểu 4 giờ. Vui lòng gọi Hotline 02923 824 031 để được hỗ trợ.'
      };
    }

    const dayInfo = getDaySlots({
      date: appointment_date,
      serviceId: current.service_id,
      staffId: current.assigned_staff_id,
      holdToken: hold_token
    });
    const slot = dayInfo.morning.concat(dayInfo.afternoon).find((s) => s.start_time === start_time);
    if (!slot) {
      return { ok: false, status: 400, error: 'Khung giờ mới không nằm trong giờ làm việc hợp lệ của CASIC.' };
    }
    const isSameSlot = current.appointment_date === appointment_date && current.start_time === slot.start_time;
    if (!isSameSlot && slot.state !== 'available') {
      return { ok: false, status: 409, error: slot.reason || 'Khung giờ mới đã có người đặt. Vui lòng chọn giờ khác.' };
    }
    if (getHoursUntilAppointment(appointment_date, slot.start_time) <= 0) {
      return { ok: false, status: 400, error: 'Vui lòng chọn thời gian trong tương lai.' };
    }

    const nowIso = new Date().toISOString();
    db.exec('BEGIN IMMEDIATE');
    try {
      const conflict = db.prepare(`
        SELECT id FROM appointments
        WHERE id != ? AND assigned_staff_id = ? AND appointment_date = ? AND start_time = ? AND status IN ('PENDING', 'CONFIRMED')
      `).get(current.id, current.assigned_staff_id, appointment_date, slot.start_time);
      if (conflict) {
        db.exec('ROLLBACK');
        return { ok: false, status: 409, error: 'Khung giờ mới vừa có lịch đặt khác. Vui lòng chọn khung giờ khác.' };
      }

      db.prepare(`
        UPDATE appointments
        SET appointment_date = ?,
            start_time = ?,
            end_time = ?,
            status = 'PENDING',
            proposed_date = '',
            proposed_start_time = '',
            proposed_end_time = '',
            decision_reason = ?,
            reminder_sent_at = NULL,
            updated_at = ?
        WHERE id = ?
      `).run(
        appointment_date,
        slot.start_time,
        slot.end_time,
        `Khách hàng chủ động đổi lịch sang ${slot.start_time} – ${slot.end_time}, ngày ${appointment_date}.`,
        nowIso,
        current.id
      );

      if (hold_token) {
        db.prepare('DELETE FROM appointment_slot_holds WHERE hold_token = ?').run(hold_token);
      }

      db.exec('COMMIT');
      return { ok: true, appointment: getAppointmentById(current.id) };
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch {}
      if (String(err.message || '').includes('UNIQUE')) {
        return { ok: false, status: 409, error: 'Khung giờ mới vừa được đặt. Vui lòng chọn giờ khác.' };
      }
      throw err;
    }
  }

  function listAppointments(filters = {}) {
    const where = [];
    const args = [];
    if (filters.status && filters.status !== 'ALL') {
      where.push('a.status = ?');
      args.push(filters.status);
    }
    if (filters.service_id && filters.service_id !== 'ALL') {
      where.push('a.service_id = ?');
      args.push(filters.service_id);
    }
    if (filters.location_id && filters.location_id !== 'ALL') {
      where.push('a.location_id = ?');
      args.push(filters.location_id);
    }
    if (filters.staff_id && filters.staff_id !== 'ALL') {
      where.push('a.assigned_staff_id = ?');
      args.push(filters.staff_id);
    }
    if (filters.from) {
      where.push('a.appointment_date >= ?');
      args.push(filters.from);
    }
    if (filters.to) {
      where.push('a.appointment_date <= ?');
      args.push(filters.to);
    }
    if (filters.q && filters.q.trim()) {
      const like = '%' + filters.q.trim().toLowerCase() + '%';
      where.push('(LOWER(a.appointment_code) LIKE ? OR LOWER(a.customer_name) LIKE ? OR LOWER(a.customer_email) LIKE ? OR LOWER(a.customer_phone) LIKE ? OR LOWER(a.organization) LIKE ?)');
      args.push(like, like, like, like, like);
    }

    const sql = `
      SELECT a.*
      FROM appointments a
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY a.appointment_date DESC, a.start_time DESC, a.id DESC
    `;
    return db.prepare(sql).all(...args).map(hydrateAppointment);
  }

  function getDashboardStats() {
    const rows = db.prepare('SELECT status, COUNT(*) as cnt FROM appointments GROUP BY status').all();
    const map = {};
    let total = 0;
    for (const r of rows) {
      map[r.status] = r.cnt;
      total += r.cnt;
    }
    return {
      total,
      pending: map.PENDING || 0,
      confirmed: map.CONFIRMED || 0,
      completed: map.COMPLETED || 0,
      cancelled: (map.CANCELLED || 0) + (map.REJECTED || 0),
      rejected: map.REJECTED || 0,
      reschedule_proposed: map.RESCHEDULE_PROPOSED || 0
    };
  }

  function confirmAppointment(id, { assigned_staff_id, meeting_link, meeting_instructions, internal_notes } = {}) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const current = db.prepare('SELECT * FROM appointments WHERE id = ?').get(Number(id));
      if (!current) {
        db.exec('ROLLBACK');
        return { ok: false, status: 404, error: 'Không tìm thấy lịch hẹn.' };
      }
      if (['CANCELLED', 'COMPLETED'].includes(current.status)) {
        db.exec('ROLLBACK');
        return { ok: false, status: 400, error: 'Không thể xác nhận lịch đã hủy hoặc đã hoàn thành.' };
      }

      const targetStaff = assigned_staff_id || current.assigned_staff_id;
      // Backend & Database availability re-check before confirming!
      const conflict = db.prepare(`
        SELECT id, appointment_code, status FROM appointments
        WHERE id != ? AND assigned_staff_id = ? AND appointment_date = ? AND start_time = ? AND status IN ('PENDING', 'CONFIRMED')
      `).get(current.id, targetStaff, current.appointment_date, current.start_time);

      if (conflict) {
        db.exec('ROLLBACK');
        return {
          ok: false,
          status: 409,
          error: `Khung giờ ${current.start_time} ngày ${current.appointment_date} đã có lịch (${conflict.appointment_code}) cho cán bộ này.`
        };
      }

      const nowIso = new Date().toISOString();
      db.prepare(`
        UPDATE appointments
        SET status = 'CONFIRMED',
            assigned_staff_id = ?,
            meeting_link = ?,
            meeting_instructions = ?,
            internal_notes = ?,
            updated_at = ?
        WHERE id = ?
      `).run(
        targetStaff,
        meeting_link !== undefined ? meeting_link : current.meeting_link,
        meeting_instructions !== undefined ? meeting_instructions : current.meeting_instructions,
        internal_notes !== undefined ? internal_notes : current.internal_notes,
        nowIso,
        current.id
      );

      db.exec('COMMIT');
      return { ok: true, appointment: getAppointmentById(current.id) };
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch {}
      throw err;
    }
  }

  function updateAppointmentStatus(id, { status, reason, proposed_date, proposed_start_time, proposed_end_time, assigned_staff_id, internal_notes, meeting_link, meeting_instructions }) {
    const current = db.prepare('SELECT * FROM appointments WHERE id = ?').get(Number(id));
    if (!current) return { ok: false, status: 404, error: 'Không tìm thấy lịch hẹn.' };

    const nowIso = new Date().toISOString();
    const nextStatus = status || current.status;
    db.prepare(`
      UPDATE appointments
      SET status = ?,
          decision_reason = ?,
          proposed_date = ?,
          proposed_start_time = ?,
          proposed_end_time = ?,
          assigned_staff_id = ?,
          internal_notes = ?,
          meeting_link = ?,
          meeting_instructions = ?,
          updated_at = ?
      WHERE id = ?
    `).run(
      nextStatus,
      reason !== undefined ? reason : current.decision_reason,
      proposed_date !== undefined ? proposed_date : current.proposed_date,
      proposed_start_time !== undefined ? proposed_start_time : current.proposed_start_time,
      proposed_end_time !== undefined ? proposed_end_time : current.proposed_end_time,
      assigned_staff_id || current.assigned_staff_id,
      internal_notes !== undefined ? internal_notes : current.internal_notes,
      meeting_link !== undefined ? meeting_link : current.meeting_link,
      meeting_instructions !== undefined ? meeting_instructions : current.meeting_instructions,
      nowIso,
      current.id
    );
    return { ok: true, appointment: getAppointmentById(current.id) };
  }

  function getDueReminders(windowHours = 24) {
    // Confirmed appointments scheduled within the next 24h that have not yet received a SENT reminder
    const rows = db.prepare(`
      SELECT a.*
      FROM appointments a
      WHERE a.status = 'CONFIRMED'
        AND a.reminder_sent_at IS NULL
        AND NOT EXISTS (
          SELECT 1 FROM appointment_notifications n
          WHERE n.appointment_id = a.id AND n.notification_type = 'REMINDER_24H' AND n.status = 'SENT'
        )
    `).all();

    const nowMs = Date.now();
    const horizonMs = nowMs + windowHours * 3600 * 1000;

    return rows
      .filter((r) => {
        const apptMs = new Date(`${r.appointment_date}T${r.start_time}:00+07:00`).getTime();
        return apptMs > nowMs && apptMs <= horizonMs;
      })
      .map(hydrateAppointment);
  }

  function markReminderSent(appointmentId) {
    db.prepare('UPDATE appointments SET reminder_sent_at = ?, updated_at = ? WHERE id = ?').run(
      new Date().toISOString(),
      new Date().toISOString(),
      Number(appointmentId)
    );
  }

  function generateEventRegistrationCode() {
    const year = new Date().getFullYear();
    const prefix = `CASIC-EVT-${year}-`;
    const row = db.prepare(`
      SELECT registration_code FROM event_registrations
      WHERE registration_code LIKE ?
      ORDER BY id DESC LIMIT 1
    `).get(`${prefix}%`);
    let seq = 1;
    if (row && row.registration_code) {
      const m = row.registration_code.match(/-(\d+)$/);
      if (m) seq = parseInt(m[1], 10) + 1;
    }
    return prefix + String(seq).padStart(5, '0');
  }

  function createEventRegistration(payload) {
    const code = generateEventRegistrationCode();
    const nowIso = new Date().toISOString();
    const info = db.prepare(`
      INSERT INTO event_registrations (
        registration_code, event_slug, event_title, event_category,
        event_time, event_location, event_organizer,
        full_name, gender, phone, email, participant_type, organization,
        status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'REGISTERED', ?)
    `).run(
      code,
      String(payload.event_slug || '').trim(),
      String(payload.event_title || 'Sự kiện CASIC').trim(),
      String(payload.event_category || 'Sự kiện & hoạt động').trim(),
      String(payload.event_time || '').trim(),
      String(payload.event_location || '').trim(),
      String(payload.event_organizer || 'Sở KH&CN TP. Cần Thơ • CASIC').trim(),
      String(payload.full_name || '').trim(),
      String(payload.gender || '').trim(),
      String(payload.phone || '').trim(),
      String(payload.email || '').trim(),
      String(payload.participant_type || '').trim(),
      String(payload.organization || '').trim(),
      nowIso
    );
    return db.prepare('SELECT * FROM event_registrations WHERE id = ?').get(info.lastInsertRowid);
  }

  function listEventRegistrations() {
    return db.prepare('SELECT * FROM event_registrations ORDER BY id DESC').all();
  }

  /* ------------------------------------------------------------------------
     EVENTS PORTAL (events + event_portal_registrations)
     ------------------------------------------------------------------------ */
  function hydrateEventRow(row) {
    if (!row) return null;
    const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM event_portal_registrations WHERE event_id = ?').get(row.id);
    const liveDbRegs = countRow ? Number(countRow.cnt || 0) : 0;
    let tags = [];
    let agenda = [];
    try { tags = JSON.parse(row.tags_json || '[]'); } catch {}
    try { agenda = JSON.parse(row.agenda_json || '[]'); } catch {}
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      short_title: row.short_title || row.title,
      summary: row.summary,
      description: row.description,
      type: row.type,
      mode: row.mode,
      start_at: row.start_at,
      end_at: row.end_at,
      registration_deadline: row.registration_deadline,
      venue_name: row.venue_name,
      venue_address: row.venue_address,
      venue_note: row.venue_note,
      map_url: row.map_url,
      capacity: row.capacity !== null && row.capacity !== undefined ? Number(row.capacity) : null,
      registered_count: Number(row.seed_baseline_count || 0) + liveDbRegs,
      scale_label: row.scale_label,
      scale_note: row.scale_note,
      is_featured: Boolean(row.is_featured),
      cover_image: row.cover_image,
      status: row.status,
      organizer: row.organizer,
      co_organizer: row.co_organizer,
      support_phone: row.support_phone,
      support_email: row.support_email,
      tags,
      agenda,
      article_url: row.article_url
    };
  }

  function listPortalEvents({ featuredOnly = false, includeDraft = false } = {}) {
    const where = [];
    if (!includeDraft) where.push("status = 'published'");
    if (featuredOnly) where.push('is_featured = 1');
    const sql =
      'SELECT * FROM events' +
      (where.length ? ' WHERE ' + where.join(' AND ') : '') +
      ' ORDER BY is_featured DESC, start_at ASC, id ASC';
    return db.prepare(sql).all().map(hydrateEventRow);
  }

  function getPortalEventBySlug(slug) {
    const row = db.prepare("SELECT * FROM events WHERE slug = ? AND status = 'published'").get(String(slug || '').trim());
    if (!row) return null;
    const event = hydrateEventRow(row);
    const related = db.prepare("SELECT * FROM events WHERE status = 'published' AND slug != ? ORDER BY is_featured DESC, start_at DESC LIMIT 3")
      .all(event.slug)
      .map(hydrateEventRow);
    return { event, related };
  }

  function generateUnpredictableTicketCode() {
    const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    for (let attempt = 0; attempt < 12; attempt++) {
      const bytes = crypto.randomBytes(8);
      let suffix = '';
      for (let i = 0; i < 8; i++) {
        suffix += alphabet[bytes[i] % alphabet.length];
      }
      const code = `CASIC-${suffix.slice(0, 4)}-${suffix.slice(4, 8)}`;
      const exists = db.prepare('SELECT id FROM event_portal_registrations WHERE ticket_code = ?').get(code);
      if (!exists) return code;
    }
    return 'CASIC-' + crypto.randomBytes(5).toString('hex').toUpperCase();
  }

  function registerForPortalEvent(slug, payload) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const evRow = db.prepare("SELECT * FROM events WHERE slug = ? AND status = 'published'").get(String(slug || '').trim());
      if (!evRow) {
        db.exec('ROLLBACK');
        return { ok: false, status: 404, error: 'Không tìm thấy sự kiện hoặc sự kiện chưa được công bố.' };
      }

      const nowMs = Date.now();
      const endMs = Date.parse(evRow.end_at);
      const deadlineMs = evRow.registration_deadline ? Date.parse(evRow.registration_deadline) : endMs;
      if (!Number.isNaN(endMs) && nowMs > endMs) {
        db.exec('ROLLBACK');
        return { ok: false, status: 400, error: 'Sự kiện này đã kết thúc, không thể đăng ký tham dự.' };
      }
      if (!Number.isNaN(deadlineMs) && nowMs > deadlineMs) {
        db.exec('ROLLBACK');
        return { ok: false, status: 400, error: 'Cổng đăng ký trực tuyến của sự kiện đã quá hạn.' };
      }

      const cleanEmail = String(payload.email || '').trim().toLowerCase();
      const dup = db.prepare('SELECT id, ticket_code FROM event_portal_registrations WHERE event_id = ? AND lower(email) = ?')
        .get(evRow.id, cleanEmail);
      if (dup) {
        db.exec('ROLLBACK');
        return {
          ok: false,
          status: 409,
          error: `Email ${cleanEmail} đã đăng ký tham dự sự kiện này trước đó (mã vé ${dup.ticket_code}).`,
          fieldErrors: {
            email: `Email này đã được đăng ký cho sự kiện này (mã vé ${dup.ticket_code}).`
          },
          existingTicketCode: dup.ticket_code
        };
      }

      const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM event_portal_registrations WHERE event_id = ?').get(evRow.id);
      const currentTotal = Number(evRow.seed_baseline_count || 0) + Number((countRow && countRow.cnt) || 0);
      if (evRow.capacity !== null && evRow.capacity !== undefined && Number(evRow.capacity) > 0 && currentTotal >= Number(evRow.capacity)) {
        db.exec('ROLLBACK');
        return {
          ok: false,
          status: 409,
          error: `Rất tiếc, sự kiện đã đạt đủ số lượng tối đa (${evRow.capacity}/${evRow.capacity} chỗ).`
        };
      }

      const ticketCode = generateUnpredictableTicketCode();
      const nowIso = new Date().toISOString();
      const attendDays = Array.isArray(payload.attend_days) ? payload.attend_days.map((d) => String(d).trim()).filter(Boolean) : [];

      const info = db.prepare(`
        INSERT INTO event_portal_registrations (
          event_id, user_id, full_name, email, phone, organization,
          role, attend_days_json, note, consent, ticket_code, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        evRow.id,
        payload.user_id ? String(payload.user_id).trim() : null,
        String(payload.full_name || '').trim(),
        String(payload.email || '').trim(),
        String(payload.phone || '').trim(),
        String(payload.organization || '').trim(),
        String(payload.role || 'Khác').trim(),
        JSON.stringify(attendDays),
        String(payload.note || '').trim(),
        payload.consent ? 1 : 0,
        ticketCode,
        nowIso
      );

      db.exec('COMMIT');
      const regRow = db.prepare('SELECT * FROM event_portal_registrations WHERE id = ?').get(info.lastInsertRowid);
      return {
        ok: true,
        ticket: {
          id: regRow.id,
          event_id: regRow.event_id,
          event_slug: evRow.slug,
          user_id: regRow.user_id,
          full_name: regRow.full_name,
          email: regRow.email,
          phone: regRow.phone,
          organization: regRow.organization,
          role: regRow.role,
          attend_days: attendDays,
          note: regRow.note,
          consent: Boolean(regRow.consent),
          ticket_code: regRow.ticket_code,
          checked_in_at: regRow.checked_in_at,
          created_at: regRow.created_at
        },
        event: hydrateEventRow(evRow)
      };
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch {}
      throw err;
    }
  }

  function getPortalTicketByCode(ticketCode) {
    const code = String(ticketCode || '').trim();
    if (!code) return null;
    const regRow = db.prepare('SELECT * FROM event_portal_registrations WHERE ticket_code = ?').get(code);
    if (!regRow) return null;
    const evRow = db.prepare('SELECT * FROM events WHERE id = ?').get(regRow.event_id);
    if (!evRow) return null;
    let attendDays = [];
    try { attendDays = JSON.parse(regRow.attend_days_json || '[]'); } catch {}
    return {
      ticket: {
        id: regRow.id,
        event_id: regRow.event_id,
        event_slug: evRow.slug,
        user_id: regRow.user_id,
        full_name: regRow.full_name,
        email: regRow.email,
        phone: regRow.phone,
        organization: regRow.organization,
        role: regRow.role,
        attend_days: attendDays,
        note: regRow.note,
        consent: Boolean(regRow.consent),
        ticket_code: regRow.ticket_code,
        checked_in_at: regRow.checked_in_at,
        created_at: regRow.created_at
      },
      event: hydrateEventRow(evRow)
    };
  }

  return {
    db,
    dbPath,
    getSettings,
    updateSettings,
    generateSlotsFromSettings,
    getServices,
    getLocations,
    getStaff,
    getDaySlots,
    getMonthCalendar,
    createOrRefreshHold,
    releaseHold,
    createAppointment,
    recordNotificationLog,
    getAppointmentById,
    getAppointmentByCode,
    findAppointmentsByContactOrCodes,
    getHoursUntilAppointment,
    rescheduleAppointmentByCustomer,
    listAppointments,
    getDashboardStats,
    confirmAppointment,
    updateAppointmentStatus,
    getDueReminders,
    markReminderSent,
    createEventRegistration,
    listEventRegistrations,
    listPortalEvents,
    getPortalEventBySlug,
    registerForPortalEvent,
    getPortalTicketByCode
  };
}

module.exports = { initDatabase, DEFAULT_SETTINGS, generateSlotsFromSettings };
