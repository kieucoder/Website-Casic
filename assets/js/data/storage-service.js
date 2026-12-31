/* ============================================================================
   CASIC — SHARED STORAGE & REAL-TIME SYNC SERVICE
   File: assets/js/data/storage-service.js
   Architecture:
   - Single centralized persistence & event-sync layer shared by CASIC ADMIN
     and the public CASIC website (Frontend-only via localStorage + IndexedDB).
   - Prepared for zero-UI-rewrite Backend upgrade via configure({ mode: 'rest', apiBaseUrl }).
   - Non-destructive initialization with explicit schema versioning:
     NEVER wipes or overwrites existing Admin/User records on reload.
   - Real-time bidirectional sync:
       * Same tab  -> CustomEvent('casic:data:changed')
       * Cross tab -> window.addEventListener('storage')
   ============================================================================ */

(function (global) {
  'use strict';

  var SCHEMA_VERSION = '2026.12.5';
  var ADMIN_DB_KEY = 'casic_admin_db_v1';
  var SCHEMA_META_KEY = 'casic_schema_version_v1';
  var SYNC_EVENT_NAME = 'casic:data:changed';

  var PUB_KEYS = {
    bookings: 'casic_bookings',
    changeRequests: 'casic_booking_change_requests_v1',
    roomSchedule: 'casic_room_schedule_v1',
    receipts: 'casic_booking_receipts_v1',
    accounts: 'casic_demo_accounts_v1',
    session: 'casic_auth_session_v1',
    activities: 'casic_user_activity_v1',
    eventRegs: 'casic_event_registrations_local',
    publicContacts: 'casic_public_contacts_v1',
    publicHiddenStatic: 'casic_public_hidden_static_v1'
  };

  var WATCHED_STORAGE_KEYS = {};
  WATCHED_STORAGE_KEYS[ADMIN_DB_KEY] = '*';
  WATCHED_STORAGE_KEYS[PUB_KEYS.bookings] = 'roomBookings';
  WATCHED_STORAGE_KEYS[PUB_KEYS.changeRequests] = 'rescheduleRequests';
  WATCHED_STORAGE_KEYS[PUB_KEYS.roomSchedule] = 'roomBookings';
  WATCHED_STORAGE_KEYS[PUB_KEYS.receipts] = 'roomBookings';
  WATCHED_STORAGE_KEYS[PUB_KEYS.accounts] = 'users';
  WATCHED_STORAGE_KEYS[PUB_KEYS.session] = 'users';
  WATCHED_STORAGE_KEYS[PUB_KEYS.activities] = 'users';
  WATCHED_STORAGE_KEYS[PUB_KEYS.eventRegs] = 'eventRegistrations';
  WATCHED_STORAGE_KEYS[PUB_KEYS.publicContacts] = 'contacts';

  var config = {
    mode: 'localStorage', // 'localStorage' | 'rest' (future Backend swap)
    apiBaseUrl: ''
  };

  var subscribers = [];
  var storageListenerBound = false;

  function safeGet(key) {
    try { return global.localStorage.getItem(key); } catch (_) { return null; }
  }

  function safeSet(key, value) {
    try { global.localStorage.setItem(key, value); return true; } catch (_) { return false; }
  }

  function safeParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      var parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function clone(val) {
    try { return JSON.parse(JSON.stringify(val)); } catch (_) { return val; }
  }

  function generateUniqueId(prefix, existingList) {
    var existing = new Set();
    if (Array.isArray(existingList)) {
      existingList.forEach(function (item) {
        if (item && item.id != null) existing.add(String(item.id));
      });
    }
    var pfx = String(prefix || 'rec').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'rec';
    var attempt = 0;
    while (attempt < 50) {
      var rand = '';
      if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
        var bytes = new Uint8Array(4);
        global.crypto.getRandomValues(bytes);
        rand = Array.from(bytes).map(function (b) { return b.toString(36).padStart(2, '0'); }).join('').slice(0, 6);
      } else {
        rand = Math.random().toString(36).slice(2, 8);
      }
      var candidate = pfx + '-' + Date.now().toString(36) + '-' + rand;
      if (!existing.has(candidate)) return candidate;
      attempt += 1;
    }
    return pfx + '-' + Date.now() + '-' + Math.floor(Math.random() * 1000000);
  }

  function generateSequentialCode(prefix, year, existingList, padLen) {
    var yr = String(year || new Date().getFullYear());
    var fullPrefix = String(prefix || 'CASIC').toUpperCase() + '-' + yr + '-';
    var maxNum = 0;
    (existingList || []).forEach(function (item) {
      var c = String((item && (item.code || item.ticket_code)) || '').toUpperCase();
      if (c.indexOf(fullPrefix) === 0) {
        var n = parseInt(c.slice(fullPrefix.length), 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      }
    });
    return fullPrefix + String(maxNum + 1).padStart(padLen || 3, '0');
  }

  function slugifyVN(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || ('item-' + Date.now().toString(36));
  }

  /**
   * Non-destructive schema migration for existing casic_admin_db_v1 snapshots.
   * Ensures new sync-ready fields exist while NEVER overwriting Admin/User edits.
   */
  function migrateSchemaIfNeeded(db) {
    if (!db || typeof db !== 'object') return db;
    var mutated = false;

    if (db.version !== SCHEMA_VERSION) {
      // 1. Ensure arrays exist
      var cols = [
        'facilities', 'rooms', 'staff', 'users', 'roomBookings',
        'rescheduleRequests', 'cancelRequests', 'consultings',
        'events', 'eventRegistrations', 'articles', 'newsCategories', 'solutions',
        'partners', 'notifications', 'contacts', 'logs'
      ];
      cols.forEach(function (k) {
        if (!Array.isArray(db[k])) {
          db[k] = [];
          mutated = true;
        }
      });

      if (!db._deleted || typeof db._deleted !== 'object') {
        db._deleted = {};
        mutated = true;
      }

      // 2. Normalize partners visible <-> status
      db.partners.forEach(function (p) {
        if (typeof p.visible !== 'boolean') {
          p.visible = (p.status !== 'hidden' && p.status !== 'inactive');
          mutated = true;
        }
        if (!p.status || p.status === 'visible') {
          p.status = p.visible ? 'active' : 'hidden';
          mutated = true;
        }
      });

      // 3. Normalize notifications public visibility status
      db.notifications.forEach(function (n) {
        if (!n.status) {
          var isPublicRecip = String(n.recipient || '').toLowerCase().indexOf('tất cả') !== -1;
          n.status = isPublicRecip ? 'published' : 'internal';
          mutated = true;
        }
      });

      // 4. Normalize events isFeatured & time fields
      db.events.forEach(function (ev, idx) {
        if (typeof ev.isFeatured !== 'boolean') {
          ev.isFeatured = idx < 4 && (ev.status === 'upcoming' || ev.status === 'ongoing');
          mutated = true;
        }
        if (!ev.time && ev.timeRange) {
          ev.time = ev.timeRange;
          mutated = true;
        }
      });

      // 5. Normalize rooms priceInfo field (additive)
      db.rooms.forEach(function (r) {
        if (typeof r.priceInfo === 'undefined') {
          r.priceInfo = 'Liên hệ CASIC để xác nhận chính sách hỗ trợ sử dụng';
          mutated = true;
        }
      });

      // 6. One-time sync of untouched default seed events to latest http://casic.vn/ CASTID 2026 dataset
      if (db.eventsSeedSource !== 'casic-vn-20261215') {
        var hasLegacySeed = db.events.some(function (e) {
          return e && (e.slug === 'hoi-thao-chuyen-doi-so-doanh-nghiep-dbscl' || e.slug === 'ngay-hoi-steam-stem-can-tho-2026');
        });
        if (hasLegacySeed) {
          var freshCastidEvents = [
            { id: 'evt-001', code: 'SK-2026-01', slug: 'castid-2026-khat-vong-tay-do', title: 'Tuần lễ KH&CN, Đổi mới sáng tạo và Chuyển đổi số TP. Cần Thơ 2026 (CASTID 2026) – “Khát vọng Tây Đô”', category: 'Tuần lễ KH&CN · Sự kiện lớn', date: '2026-12-22', endDate: '2026-12-26', time: '08:00 – 17:30', timeRange: '08:00 – 17:30', location: '04 điểm cầu TP. Cần Thơ (KS Mường Thanh · ĐH Cần Thơ · ĐH Y Dược · CASIC Complex Hub)', capacity: 1000, image: 'image/events/featured/f03-castid-01.png', description: 'Theo Kế hoạch số 564/KH-UBND của UBND TP. Cần Thơ, CASTID 2026 diễn ra từ 22–26/12/2026 quy tụ 200 gian hàng thực – ảo, hơn 1.000 giải pháp công nghệ chiến lược, 15.000–20.000 lượt khách và Lễ ra mắt CASIC Complex Hub.', isFeatured: true, status: 'upcoming', createdAt: '2026-12-04T08:00:00+07:00', updatedAt: '2026-12-11T16:29:00+07:00' },
            { id: 'evt-002', code: 'SK-2026-02', slug: 'trien-lam-castid-2026-cup-cong-nghe', title: 'Triển lãm 200 Gian hàng Thực – Ảo & Bình chọn Cúp Công nghệ CASTID 2026', category: 'Triển lãm · Pitching', date: '2026-12-22', endDate: '2026-12-23', time: '08:30 – 17:30', timeRange: '08:30 – 17:30', location: 'Khách sạn Mường Thanh Luxury Cần Thơ — Khu E1, P. Cái Khế', capacity: 500, image: 'image/events/featured/castid-01-01.jpg', description: '150 gian trưng bày thực & 50 gian ảo QR 24/7 với 08 phân khu chuyên đề (Drone Arena, Không gian CASIC 360 VR, AI, Bán dẫn, OCOP), Business Matching và Top 10 Pitching CASTID Technology Cup 2026.', isFeatured: true, status: 'upcoming', createdAt: '2026-12-04T09:00:00+07:00', updatedAt: '2026-12-11T16:29:00+07:00' },
            { id: 'evt-003', code: 'SK-2026-03', slug: 'chuoi-hoi-thao-dien-dan-castid-2026', title: 'Chuỗi Hội thảo Khoa học & Diễn đàn CASTID 2026: Kinh tế lượng tử QIN, HealthTech & Nông nghiệp xanh', category: 'Hội thảo · Diễn đàn quốc tế', date: '2026-12-23', endDate: '2026-12-25', time: '08:00 – 17:00', timeRange: '08:00 – 17:00', location: 'ĐH Cần Thơ · Trường ĐH Y Dược Cần Thơ · CASIC Complex Hub', capacity: 300, image: 'image/events/featured/castid-01-01.jpg', description: 'Chuỗi 07 hội thảo chuyên đề trọng tâm: Kinh tế lượng tử & Ra mắt Mạng lưới QIN, Kinh tế sáng tạo, Sáng kiến thành phố ĐMST 2026, HealthTech, Green Field Connect và Diễn đàn Kết nối công nghệ Việt Nam – Trung Quốc.', isFeatured: true, status: 'upcoming', createdAt: '2026-12-04T10:00:00+07:00', updatedAt: '2026-12-11T16:29:00+07:00' },
            { id: 'evt-004', code: 'SK-2026-04', slug: 'cham-cong-nghe-mo-tuong-lai-castid-2026', title: 'Chương trình Trải nghiệm “Chạm công nghệ – Mở tương lai” (STEM/STEAM · AI Hiện thân · VR)', category: 'Trải nghiệm STEM · AI · VR', date: '2026-12-24', endDate: '2026-12-26', time: '08:00 – 16:30', timeRange: '08:00 – 16:30', location: 'Đại học Cần Thơ & CASIC Complex Hub, TP. Cần Thơ', capacity: 400, image: 'image/events/featured/ra_mat_01.jpg', description: 'Đưa đón đoàn học sinh Tiểu học – THPT và sinh viên trải nghiệm robot thông minh, AI hiện thân, kính VR, Không gian STEM/STEAM tại CASIC Complex Hub và phòng thí nghiệm ĐH Cần Thơ.', isFeatured: true, status: 'upcoming', createdAt: '2026-12-04T11:00:00+07:00', updatedAt: '2026-12-11T16:29:00+07:00' },
            { id: 'evt-005', code: 'SK-2026-05', slug: 'ra-mat-2-khong-gian-trung-bay-casic-complex-hub', title: 'Hội thảo “Chạm công nghệ – Kết nối tương lai” & Ra mắt 2 không gian trưng bày tại CASIC Complex Hub', category: 'Hội thảo · Ra mắt không gian', date: '2026-12-04', endDate: '2026-12-04', time: '08:00 – 11:30', timeRange: '08:00 – 11:30', location: 'CASIC Complex Hub — Đường Nguyễn Huệ, P. Vị Tân', capacity: 170, image: 'image/events/featured/ra_mat_01.jpg', description: 'Hơn 170 đại biểu tham dự Lễ ra mắt Không gian chuyển đổi số trong giáo dục và Không gian trưng bày STEM/STEAM hợp tác cùng Gia Minh, MAXHUB, Festo, UBTECH, GiGo.', isFeatured: false, status: 'ended', createdAt: '2026-12-01T08:00:00+07:00', updatedAt: '2026-12-04T15:00:00+07:00' },
            { id: 'evt-006', code: 'SK-2026-06', slug: 'mekong-innotech-2026', title: 'Mekong Innotech 2026: Không gian hội tụ công nghệ sáng tạo tại Cần Thơ', category: 'Triển lãm · Sự kiện', date: '2026-11-22', endDate: '2026-11-25', time: '08:00 – 17:30', timeRange: '08:00 – 17:30', location: 'Công viên Sông Hậu, P. Cái Khế, TP. Cần Thơ', capacity: 500, image: 'image/news/articles/f1.png', description: 'Không gian trưng bày và trình diễn công nghệ vùng ĐBSCL quy tụ khoảng 50 đơn vị AI hiện thân, nông nghiệp xanh và chuyển đổi số.', isFeatured: false, status: 'ended', createdAt: '2026-11-11T08:00:00+07:00', updatedAt: '2026-11-25T17:30:00+07:00' }
          ];
          var byId = {};
          freshCastidEvents.forEach(function (fe) { byId[fe.id] = fe; });
          var customUserEvents = db.events.filter(function (e) { return e && !byId[e.id]; });
          db.events = customUserEvents.concat(freshCastidEvents);
          // Sync eventTitle on existing registrations referencing evt-001..evt-006
          db.eventRegistrations.forEach(function (r) {
            if (r && r.eventId && byId[r.eventId]) {
              r.eventTitle = byId[r.eventId].title;
            }
          });
        }
        db.eventsSeedSource = 'casic-vn-20261215';
        mutated = true;
      }

      // 7. Seed 08 official News Categories if missing
      if (!Array.isArray(db.newsCategories) || !db.newsCategories.length) {
        var nowCatIso = '2026-12-01T08:00:00+07:00';
        db.newsCategories = [
          { id: 'ncat-01', name: 'Tin tức CASIC', slug: 'tin-tuc-casic', description: 'Thông tin chính thức, định hướng và hoạt động trọng tâm của Trung tâm CASIC.', icon: 'image/V2 Logo CASIC Final - Den Than.png', status: 'active', createdAt: nowCatIso, updatedAt: nowCatIso },
          { id: 'ncat-02', name: 'Hoạt động CASIC', slug: 'hoat-dong-casic', description: 'Các chương trình, hội thảo, sự kiện và hoạt động triển khai tại 05 cơ sở CASIC.', icon: 'image/hubs/05-casic-complex.png', status: 'active', createdAt: nowCatIso, updatedAt: nowCatIso },
          { id: 'ncat-03', name: 'Khởi nghiệp đổi mới sáng tạo', slug: 'khoi-nghiep-doi-moi-sang-tao', description: 'Ươm tạo dự án, cuộc thi khởi nghiệp và câu chuyện phát triển của startup Cần Thơ.', icon: 'image/hubs/02-casic-coworking.png', status: 'active', createdAt: nowCatIso, updatedAt: nowCatIso },
          { id: 'ncat-04', name: 'Khoa học và công nghệ', slug: 'khoa-hoc-va-cong-nghe', description: 'Nghiên cứu ứng dụng, chuyển giao công nghệ, sở hữu trí tuệ và thành tựu KH&CN.', icon: 'image/news/featured/f5-10.jpg', status: 'active', createdAt: nowCatIso, updatedAt: nowCatIso },
          { id: 'ncat-05', name: 'Chuyển đổi số', slug: 'chuyen-doi-so', description: 'Giải pháp AI, IoT, dữ liệu số và ứng dụng chuyển đổi số trong doanh nghiệp, giáo dục.', icon: 'image/news/featured/f3-1.jpg', status: 'active', createdAt: nowCatIso, updatedAt: nowCatIso },
          { id: 'ncat-06', name: 'Hệ sinh thái khởi nghiệp', slug: 'he-sinh-thai-khoi-nghiep', description: 'Kết nối mạng lưới 5 nhà: Nhà nước – Viện/Trường – Doanh nghiệp – Nhà khoa học – Nhà đầu tư.', icon: 'image/hubs/01-casic-hub.jpg', status: 'active', createdAt: nowCatIso, updatedAt: nowCatIso },
          { id: 'ncat-07', name: 'Tin tức doanh nghiệp', slug: 'tin-tuc-doanh-nghiep', description: 'Hoạt động đổi mới công nghệ, thương mại hóa sản phẩm và mở rộng thị trường của doanh nghiệp.', icon: 'image/hubs/03-casic-services.png', status: 'active', createdAt: nowCatIso, updatedAt: nowCatIso },
          { id: 'ncat-08', name: 'Hợp tác và kết nối', slug: 'hop-tac-va-ket-noi', description: 'Chương trình hợp tác trong nước, quốc tế và kết nối cung – cầu công nghệ vùng ĐBSCL.', icon: 'image/news/articles/sk170726-kyket1.jpg', status: 'active', createdAt: nowCatIso, updatedAt: nowCatIso }
        ];
        mutated = true;
      }

      // 8. One-time seed of 04 demo test articles (marked clearly as demo test data)
      if (!db.newsSampleSeeded) {
        var sampleDefs = [
          {
            id: 'art-demo-01',
            slug: 'casic-thuc-day-ket-noi-he-sinh-thai-khoi-nghiep-doi-moi-sang-tao-tp-can-tho',
            title: 'CASIC thúc đẩy kết nối hệ sinh thái khởi nghiệp đổi mới sáng tạo TP. Cần Thơ',
            category: 'Hoạt động CASIC',
            author: 'Ban Biên tập CASIC',
            image: 'image/hubs/05-casic-complex.png',
            summary: 'Tăng cường kết nối các tổ chức hỗ trợ khởi nghiệp, trường đại học, viện nghiên cứu và doanh nghiệp trên địa bàn TP. Cần Thơ và vùng ĐBSCL.',
            content: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC) tập trung đẩy mạnh các hoạt động kết nối hệ sinh thái khởi nghiệp đổi mới sáng tạo, hỗ trợ doanh nghiệp và các nhóm dự án tiếp cận không gian làm việc, chuyên gia cố vấn và nguồn lực chuyển giao công nghệ.\n\n[Dữ liệu mẫu kiểm thử giao diện Quản lý Tin tức CASIC Admin.]',
            contentHtml: '<h2>Tăng cường liên kết các chủ thể hệ sinh thái</h2><p>Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC) tập trung đẩy mạnh các hoạt động kết nối giữa cơ quan quản lý, trường đại học, viện nghiên cứu, doanh nghiệp và cộng đồng startup.</p><ul><li>Hỗ trợ không gian làm việc chung và phòng họp chuyên đề tại hệ thống 05 cơ sở CASIC.</li><li>Kết nối chuyên gia cố vấn về mô hình kinh doanh, sở hữu trí tuệ và chuyển đổi số.</li><li>Tạo diễn đàn trao đổi cung – cầu công nghệ giữa nhà khoa học và doanh nghiệp.</li></ul><blockquote><p>Lưu ý: Đây là bài viết dữ liệu mẫu phục vụ kiểm thử tính năng biên tập và xuất bản trên CASIC Admin.</p></blockquote>',
            publishedAt: '2026-12-14',
            createdAt: '2026-12-14T08:30:00+07:00',
            updatedAt: '2026-12-14T09:00:00+07:00',
            status: 'published',
            featured: true,
            views: 128,
            isDemoSample: true,
            editedInAdmin: true,
            seo: { title: 'CASIC thúc đẩy kết nối hệ sinh thái khởi nghiệp ĐMST TP. Cần Thơ', description: 'Tăng cường kết nối các tổ chức hỗ trợ khởi nghiệp, trường đại học, viện nghiên cứu và doanh nghiệp.', keywords: 'CASIC, khởi nghiệp, đổi mới sáng tạo, Cần Thơ' }
          },
          {
            id: 'art-demo-02',
            slug: 'hop-tac-nghien-cuu-va-chuyen-giao-cong-nghe-giua-casic-va-cac-don-vi-doi-tac',
            title: 'Hợp tác nghiên cứu và chuyển giao công nghệ giữa CASIC và các đơn vị đối tác',
            category: 'Hợp tác và kết nối',
            author: 'Ban Biên tập CASIC',
            image: 'image/news/articles/sk170726-kyket1.jpg',
            summary: 'Thúc đẩy liên kết nghiên cứu, ứng dụng khoa học công nghệ và thương mại hóa sản phẩm (Bản nháp dữ liệu mẫu kiểm thử).',
            content: 'Nội dung dự thảo về định hướng hợp tác nghiên cứu ứng dụng, thử nghiệm giải pháp công nghệ và thương mại hóa kết quả khoa học giữa CASIC cùng các đối tác viện – trường và doanh nghiệp.\n\n[Bản nháp dữ liệu mẫu phục vụ kiểm thử.]',
            contentHtml: '<h2>Định hướng liên kết nghiên cứu và thương mại hóa</h2><p>Thúc đẩy liên kết nghiên cứu ứng dụng, chuyển giao tiến bộ kỹ thuật và hỗ trợ doanh nghiệp tiếp cận công nghệ mới phục vụ sản xuất kinh doanh bền vững.</p><p><em>Ghi chú: Đây là bản nháp dữ liệu mẫu dùng để kiểm thử quy trình biên tập trên CASIC Admin.</em></p>',
            publishedAt: '2026-12-15',
            createdAt: '2026-12-15T09:15:00+07:00',
            updatedAt: '2026-12-15T09:15:00+07:00',
            status: 'draft',
            featured: false,
            views: 0,
            isDemoSample: true,
            editedInAdmin: true,
            seo: { title: 'Hợp tác nghiên cứu và chuyển giao công nghệ — CASIC', description: 'Thúc đẩy liên kết nghiên cứu, ứng dụng khoa học công nghệ và thương mại hóa sản phẩm.', keywords: 'hợp tác, chuyển giao công nghệ, CASIC' }
          },
          {
            id: 'art-demo-03',
            slug: 'thuc-day-hoat-dong-ho-tro-doanh-nghiep-khoi-nghiep-tai-can-tho',
            title: 'Thúc đẩy hoạt động hỗ trợ doanh nghiệp khởi nghiệp tại Cần Thơ',
            category: 'Khởi nghiệp đổi mới sáng tạo',
            author: 'Ban Biên tập CASIC',
            image: 'image/hubs/02-casic-coworking.png',
            summary: 'Đồng hành cùng doanh nghiệp khởi nghiệp trẻ về không gian làm việc, đào tạo năng lực quản trị và kết nối thị trường.',
            content: 'Chương trình hỗ trợ doanh nghiệp khởi nghiệp tại TP. Cần Thơ hướng đến việc nâng cao năng lực quản trị, hoàn thiện sản phẩm mẫu và hỗ trợ đăng ký bảo hộ tài sản trí tuệ.\n\n[Dữ liệu mẫu kiểm thử giao diện Quản lý Tin tức CASIC Admin.]',
            contentHtml: '<h2>Đồng hành cùng cộng đồng startup địa phương</h2><p>Chương trình hỗ trợ doanh nghiệp khởi nghiệp tại TP. Cần Thơ hướng đến việc nâng cao năng lực quản trị, hoàn thiện sản phẩm mẫu và kết nối cố vấn chuyên sâu.</p><ul><li>Tư vấn hoàn thiện mô hình kinh doanh và kế hoạch thương mại hóa.</li><li>Hỗ trợ sử dụng không gian Coworking Space và phòng họp kết nối đối tác.</li></ul><p><em>Dữ liệu mẫu phục vụ kiểm thử hệ thống quản trị tin tức CASIC.</em></p>',
            publishedAt: '2026-12-13',
            createdAt: '2026-12-13T10:00:00+07:00',
            updatedAt: '2026-12-13T10:30:00+07:00',
            status: 'published',
            featured: false,
            views: 84,
            isDemoSample: true,
            editedInAdmin: true,
            seo: { title: 'Thúc đẩy hoạt động hỗ trợ doanh nghiệp khởi nghiệp tại Cần Thơ', description: 'Đồng hành cùng doanh nghiệp khởi nghiệp trẻ về không gian làm việc và tư vấn chuyên sâu.', keywords: 'khởi nghiệp Cần Thơ, doanh nghiệp, CASIC' }
          },
          {
            id: 'art-demo-04',
            slug: 'ket-noi-chuyen-gia-nha-khoa-hoc-va-doanh-nghiep-trong-hoat-dong-doi-moi-sang-tao',
            title: 'Kết nối chuyên gia, nhà khoa học và doanh nghiệp trong hoạt động đổi mới sáng tạo',
            category: 'Khoa học và công nghệ',
            author: 'Ban Biên tập CASIC',
            image: 'image/news/featured/f5-10.jpg',
            summary: 'Xây dựng mạng lưới cố vấn đa ngành, cầu nối giữa đội ngũ nhà khoa học và nhu cầu đổi mới công nghệ của doanh nghiệp.',
            content: 'Bài viết chờ duyệt xuất bản về hoạt động kết nối chuyên gia, nhà khoa học và doanh nghiệp trong hệ sinh thái đổi mới sáng tạo TP. Cần Thơ.\n\n[Dữ liệu mẫu kiểm thử trạng thái Chờ xuất bản.]',
            contentHtml: '<h2>Cầu nối tri thức giữa nhà khoa học và doanh nghiệp</h2><p>Hoạt động kết nối mạng lưới chuyên gia, nhà khoa học giúp doanh nghiệp nhanh chóng tiếp cận các giải pháp công nghệ ứng dụng phù hợp với thực tiễn sản xuất.</p><p><em>Dữ liệu mẫu phục vụ kiểm thử trạng thái Chờ xuất bản trên CASIC Admin.</em></p>',
            publishedAt: '2026-12-18',
            scheduledAt: '2026-12-18T08:00',
            createdAt: '2026-12-15T11:00:00+07:00',
            updatedAt: '2026-12-15T11:00:00+07:00',
            status: 'pending_publish',
            featured: false,
            views: 0,
            isDemoSample: true,
            editedInAdmin: true,
            seo: { title: 'Kết nối chuyên gia, nhà khoa học và doanh nghiệp — CASIC', description: 'Xây dựng mạng lưới cố vấn đa ngành kết nối nhà khoa học và doanh nghiệp.', keywords: 'chuyên gia, nhà khoa học, đổi mới sáng tạo' }
          }
        ];
        sampleDefs.forEach(function (sd) {
          var exists = db.articles.some(function (a) { return a && (a.id === sd.id || a.slug === sd.slug); });
          if (!exists && !isDeletedInDb(db, 'articles', sd)) {
            db.articles.push(sd);
          }
        });
        db.newsSampleSeeded = true;
        mutated = true;
      }

      // 9. Normalize createdAt & views on existing articles
      db.articles.forEach(function (a) {
        if (!a) return;
        if (!a.createdAt) { a.createdAt = a.updatedAt || (a.publishedAt ? (a.publishedAt + 'T08:00:00+07:00') : new Date().toISOString()); mutated = true; }
        if (typeof a.views !== 'number') { a.views = 0; mutated = true; }
      });

      db.version = SCHEMA_VERSION;
      mutated = true;
    }

    // One-time cleanup: remove the 3 retired CASIC Complex Hub rooms & all related booking data
    if (!db.removedLegacyCpxRooms20261228) {
      var RETIRED_ROOM_IDS = ['cpx-event-hall', 'cpx-seminar-auditorium', 'cpx-training-lab', 'cpx-seminar', 'cpx-event'];
      var isRetiredRoom = function (r) {
        if (!r) return false;
        var rid = String(r.id || r.roomId || '').trim().toLowerCase();
        if (rid && RETIRED_ROOM_IDS.indexOf(rid) !== -1) return true;
        var nm = String(r.name || r.roomName || '').trim().toLowerCase();
        return (
          nm.indexOf('đào tạo & chuyển giao công nghệ') !== -1 ||
          nm.indexOf('hội trường hội thảo vùng đbscl') !== -1 ||
          nm.indexOf('không gian tổ chức sự kiện') !== -1
        );
      };

      if (Array.isArray(db.rooms)) {
        db.rooms = db.rooms.filter(function (r) {
          if (isRetiredRoom(r)) { recordDeletedInDb(db, 'rooms', r); return false; }
          return true;
        });
      }
      if (Array.isArray(db.roomBookings)) {
        db.roomBookings = db.roomBookings.filter(function (b) {
          if (isRetiredRoom(b)) { recordDeletedInDb(db, 'roomBookings', b); return false; }
          return true;
        });
      }
      if (Array.isArray(db.rescheduleRequests)) {
        db.rescheduleRequests = db.rescheduleRequests.filter(function (x) { return !isRetiredRoom(x); });
      }
      if (Array.isArray(db.cancelRequests)) {
        db.cancelRequests = db.cancelRequests.filter(function (x) { return !isRetiredRoom(x); });
      }

      // Also clean any existing public localStorage mirrors
      try {
        var pubBk = safeParse(safeGet(PUB_KEYS.bookings), null);
        if (Array.isArray(pubBk)) {
          var nextBk = pubBk.filter(function (b) { return !isRetiredRoom(b) && b.id !== 'bk-seed-hall'; });
          if (nextBk.length !== pubBk.length) safeSet(PUB_KEYS.bookings, JSON.stringify(nextBk));
        }
        var pubRec = safeParse(safeGet(PUB_KEYS.receipts), null);
        if (Array.isArray(pubRec)) {
          var nextRec = pubRec.filter(function (r) {
            return !isRetiredRoom(r) && !(r && r.location && isRetiredRoom({ roomId: r.location.roomId, roomName: r.location.roomName }));
          });
          if (nextRec.length !== pubRec.length) safeSet(PUB_KEYS.receipts, JSON.stringify(nextRec));
        }
        var pubSched = safeParse(safeGet(PUB_KEYS.roomSchedule), null);
        if (pubSched && Array.isArray(pubSched.reservations)) {
          var nextRes = pubSched.reservations.filter(function (r) { return !isRetiredRoom(r); });
          if (nextRes.length !== pubSched.reservations.length) {
            pubSched.reservations = nextRes;
            safeSet(PUB_KEYS.roomSchedule, JSON.stringify(pubSched));
          }
        }
        var pubChg = safeParse(safeGet(PUB_KEYS.changeRequests), null);
        if (Array.isArray(pubChg)) {
          var nextChg = pubChg.filter(function (c) { return !isRetiredRoom(c); });
          if (nextChg.length !== pubChg.length) safeSet(PUB_KEYS.changeRequests, JSON.stringify(nextChg));
        }
      } catch (_) {}

      db.removedLegacyCpxRooms20261228 = true;
      mutated = true;
    }

    if (mutated) {
      safeSet(ADMIN_DB_KEY, JSON.stringify(db));
      safeSet(SCHEMA_META_KEY, SCHEMA_VERSION);
    }
    return db;
  }

  /**
   * Read the unified CASIC DB from localStorage WITHOUT overwriting existing data.
   * Returns null if DB has not been seeded yet (e.g. fresh public visitor before
   * Admin init) unless autoSeed=true and CASIC_ADMIN_DEMO_SEED is available.
   */
  function readDb(opts) {
    var o = opts || {};
    var raw = safeGet(ADMIN_DB_KEY);
    var parsed = safeParse(raw, null);
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.rooms) && Array.isArray(parsed.users)) {
      return migrateSchemaIfNeeded(parsed);
    }
    if (o.autoSeed && global.CASIC_ADMIN_DEMO_SEED && typeof global.CASIC_ADMIN_DEMO_SEED.createDemoSeed === 'function') {
      var seed = migrateSchemaIfNeeded(global.CASIC_ADMIN_DEMO_SEED.createDemoSeed());
      safeSet(ADMIN_DB_KEY, JSON.stringify(seed));
      safeSet('casic_admin_seeded_v1', '1');
      safeSet(SCHEMA_META_KEY, SCHEMA_VERSION);
      return seed;
    }
    return null;
  }

  function writeDb(db, meta) {
    if (!db || typeof db !== 'object') return false;
    db.version = SCHEMA_VERSION;
    db.lastSyncedAt = new Date().toISOString();
    if (!meta || meta.source !== 'live-json') {
      db.isDemoDataset = false;
      db.snapshotUpdatedAt = db.lastSyncedAt;
    }
    var ok = safeSet(ADMIN_DB_KEY, JSON.stringify(db));
    safeSet('casic_admin_seeded_v1', '1');
    safeSet(SCHEMA_META_KEY, SCHEMA_VERSION);
    if (ok) {
      var m = meta || {};
      notifyChange({
        collection: m.collection || '*',
        action: m.action || 'save',
        id: m.id || null,
        record: m.record || null,
        source: m.source || 'local',
        timestamp: db.lastSyncedAt
      });
      if (m.source !== 'live-json' && m.skipServerSync !== true) {
        scheduleAutoSyncToProjectFile(db);
      }
    }
    return ok;
  }

  var _autoSyncTimer = null;
  var SUPABASE_URL = 'https://iwmoplzrzuvedmkwkajo.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_sIMCLANhBFb11EW4s0X8bg_Xbjq_3n3';

  function isLocalDevHost() {
    try {
      var h = String((global.location && global.location.hostname) || '').toLowerCase();
      return h === 'localhost' || h === '127.0.0.1';
    } catch (_) { return false; }
  }

  function getLocalSyncApiUrl() {
    try {
      if (global.location && String(global.location.port) === '3000') {
        return '/api/admin/site-data';
      }
    } catch (_) {}
    return 'http://127.0.0.1:3000/api/admin/site-data';
  }

  function getLiveJsonUrl() {
    try {
      var p = String((global.location && global.location.pathname) || '').replace(/\\/g, '/');
      if (p.indexOf('/admin/') !== -1) return '../data/casic-live-data.json';
      if (p.indexOf('/tintuc/chi-tiet/') !== -1) return '../../data/casic-live-data.json';
    } catch (_) {}
    return 'data/casic-live-data.json';
  }

  var SYNC_STATUS_EVENT = 'casic:sync:status';
  var _syncState = {
    status: (global.navigator && global.navigator.onLine === false) ? 'offline' : 'saved', // idle | saving | saved | error | offline | reconnecting | syncing
    realtimeConnected: false,
    lastSavedAt: null,
    error: ''
  };
  var _syncStatusListeners = [];
  var _saveInFlight = false;
  var _pendingDbToSave = null;
  var _retryTimer = null;
  var _retryCount = 0;

  var _rtSocket = null;
  var _rtHeartbeatTimer = null;
  var _rtReconnectTimer = null;
  var _rtRef = 0;
  var _rtAttempts = 0;
  var _rtClosedByApp = false;

  function emitSyncStatus(patch) {
    _syncState = Object.assign({}, _syncState, patch || {});
    var snap = clone(_syncState);
    _syncStatusListeners.slice().forEach(function (fn) {
      try { fn(snap); } catch (_) {}
    });
    try {
      global.dispatchEvent(new CustomEvent(SYNC_STATUS_EVENT, { detail: snap }));
    } catch (_) {}
  }

  function onSyncStatus(cb) {
    if (typeof cb !== 'function') return function () {};
    _syncStatusListeners.push(cb);
    try { cb(clone(_syncState)); } catch (_) {}
    return function () {
      var idx = _syncStatusListeners.indexOf(cb);
      if (idx !== -1) _syncStatusListeners.splice(idx, 1);
    };
  }

  function saveDbToSupabase(dbOverride) {
    if (typeof global.fetch !== 'function') return Promise.resolve({ ok: false, error: 'Trình duyệt không hỗ trợ fetch.' });
    var payload = dbOverride || safeParse(safeGet(ADMIN_DB_KEY), null);
    if (!payload || typeof payload !== 'object') {
      return Promise.resolve({ ok: false, error: 'Chưa có dữ liệu quản trị để đồng bộ.' });
    }
    if (global.navigator && global.navigator.onLine === false) {
      _pendingDbToSave = payload;
      emitSyncStatus({ status: 'offline', error: 'Mất kết nối mạng — sẽ tự động đồng bộ lại khi có mạng.' });
      return Promise.resolve({ ok: false, offline: true, error: 'Mất kết nối mạng. Dữ liệu đã được giữ an toàn và sẽ tự đồng bộ lại khi có mạng.' });
    }
    if (_saveInFlight) {
      _pendingDbToSave = payload;
      return Promise.resolve({ ok: true, queued: true, message: 'Đang xếp hàng đồng bộ bản mới nhất...' });
    }

    _saveInFlight = true;
    if (_retryTimer) { clearTimeout(_retryTimer); _retryTimer = null; }
    emitSyncStatus({ status: 'saving', error: '' });

    var nowIso = new Date().toISOString();
    payload.isDemoDataset = false;
    payload.snapshotUpdatedAt = nowIso;
    payload.lastSyncedAt = nowIso;

    return global.fetch(SUPABASE_URL + '/rest/v1/casic_site_state?on_conflict=id', {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify({
        id: 'main',
        payload: payload,
        updated_by: 'CASIC Administrator',
        updated_at: nowIso
      })
    }).then(function (res) {
      _saveInFlight = false;
      if (!res.ok) {
        return res.text().then(function (t) {
          var errMsg = 'Lỗi lưu Supabase (HTTP ' + res.status + '): ' + t.slice(0, 140);
          emitSyncStatus({ status: 'error', error: errMsg });
          return { ok: false, error: errMsg };
        });
      }
      _retryCount = 0;
      safeSet(ADMIN_DB_KEY, JSON.stringify(payload));
      emitSyncStatus({ status: 'saved', lastSavedAt: nowIso, error: '' });
      broadcastRealtimeUpdate(nowIso);
      if (_pendingDbToSave) {
        var nextPayload = _pendingDbToSave;
        _pendingDbToSave = null;
        setTimeout(function () { saveDbToSupabase(nextPayload); }, 150);
      }
      return {
        ok: true,
        cloud: true,
        snapshotUpdatedAt: nowIso,
        message: 'Đã lưu & đồng bộ Real-time lên Supabase thành công!'
      };
    }).catch(function () {
      _saveInFlight = false;
      _pendingDbToSave = payload;
      var isOff = global.navigator && global.navigator.onLine === false;
      emitSyncStatus({
        status: isOff ? 'offline' : 'error',
        error: isOff ? 'Mất kết nối mạng' : 'Lỗi kết nối máy chủ Supabase — đang thử lại...'
      });
      if (!isOff && _retryCount < 4) {
        _retryCount += 1;
        var delay = Math.min(15000, 1500 * Math.pow(2, _retryCount - 1));
        _retryTimer = setTimeout(function () {
          if (_pendingDbToSave) {
            var retryData = _pendingDbToSave;
            _pendingDbToSave = null;
            emitSyncStatus({ status: 'reconnecting', error: '' });
            saveDbToSupabase(retryData);
          }
        }, delay);
      }
      return { ok: false, offline: true, error: 'Không thể kết nối máy chủ đám mây Supabase. Hệ thống sẽ tự thử lại khi có mạng.' };
    });
  }

  function broadcastRealtimeUpdate(updatedAt) {
    if (_rtSocket && _rtSocket.readyState === 1) {
      try {
        _rtSocket.send(JSON.stringify({
          topic: 'realtime:casic-sync',
          event: 'broadcast',
          payload: {
            type: 'broadcast',
            event: 'casic_updated',
            payload: { updatedAt: updatedAt || new Date().toISOString() }
          },
          ref: String(++_rtRef)
        }));
      } catch (_) {}
    }
  }

  function disconnectRealtime() {
    _rtClosedByApp = true;
    if (_rtHeartbeatTimer) { clearInterval(_rtHeartbeatTimer); _rtHeartbeatTimer = null; }
    if (_rtReconnectTimer) { clearTimeout(_rtReconnectTimer); _rtReconnectTimer = null; }
    if (_rtSocket) {
      try { _rtSocket.close(); } catch (_) {}
      _rtSocket = null;
    }
    emitSyncStatus({ realtimeConnected: false });
  }

  function connectRealtime() {
    if (typeof global.WebSocket !== 'function') return;
    if (_rtSocket && (_rtSocket.readyState === 0 || _rtSocket.readyState === 1)) return;
    if (global.navigator && global.navigator.onLine === false) return;

    _rtClosedByApp = false;
    var wsUrl = SUPABASE_URL.replace(/^http/i, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(SUPABASE_KEY) + '&vsn=1.0.0';
    try {
      var ws = new global.WebSocket(wsUrl);
      _rtSocket = ws;

      ws.onopen = function () {
        _rtAttempts = 0;
        var joinRef = String(++_rtRef);
        ws.send(JSON.stringify({
          topic: 'realtime:casic-sync',
          event: 'phx_join',
          payload: {
            config: {
              broadcast: { self: false, ack: false },
              presence: { key: '' }
            }
          },
          ref: joinRef
        }));
        if (_rtHeartbeatTimer) clearInterval(_rtHeartbeatTimer);
        _rtHeartbeatTimer = setInterval(function () {
          if (_rtSocket && _rtSocket.readyState === 1) {
            _rtSocket.send(JSON.stringify({
              topic: 'phoenix',
              event: 'heartbeat',
              payload: {},
              ref: String(++_rtRef)
            }));
          }
        }, 25000);
      };

      ws.onmessage = function (ev) {
        var msg = safeParse(ev && ev.data, null);
        if (!msg) return;
        if (msg.event === 'phx_reply' && msg.payload && msg.payload.status === 'ok' && msg.topic === 'realtime:casic-sync') {
          emitSyncStatus({ realtimeConnected: true });
          return;
        }
        if (msg.event === 'broadcast' && msg.topic === 'realtime:casic-sync') {
          hydrateFromLiveJson(false);
        }
      };

      ws.onclose = function () {
        if (_rtHeartbeatTimer) { clearInterval(_rtHeartbeatTimer); _rtHeartbeatTimer = null; }
        _rtSocket = null;
        emitSyncStatus({ realtimeConnected: false });
        if (!_rtClosedByApp && (!global.navigator || global.navigator.onLine !== false)) {
          _rtAttempts += 1;
          var backoff = Math.min(30000, 1500 * Math.pow(2, Math.min(_rtAttempts - 1, 4)));
          _rtReconnectTimer = setTimeout(connectRealtime, backoff);
        }
      };

      ws.onerror = function () {
        try { ws.close(); } catch (_) {}
      };
    } catch (_) {}
  }

  function bindNetworkLifecycle() {
    if (typeof global.addEventListener !== 'function') return;
    global.addEventListener('offline', function () {
      emitSyncStatus({ status: 'offline', realtimeConnected: false, error: 'Mất kết nối mạng' });
    });
    global.addEventListener('online', function () {
      emitSyncStatus({ status: 'reconnecting', error: '' });
      connectRealtime();
      if (_pendingDbToSave) {
        var flushData = _pendingDbToSave;
        _pendingDbToSave = null;
        saveDbToSupabase(flushData);
      } else {
        hydrateFromLiveJson(false).then(function () {
          emitSyncStatus({ status: 'saved', error: '' });
        });
      }
    });
    global.addEventListener('beforeunload', disconnectRealtime);
  }

  function fetchDbFromSupabase() {
    if (typeof global.fetch !== 'function') return Promise.resolve(null);
    return global.fetch(SUPABASE_URL + '/rest/v1/casic_site_state?id=eq.main&select=payload,updated_at', {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_KEY
      }
    }).then(function (res) {
      if (!res.ok) return null;
      return res.json();
    }).then(function (rows) {
      if (!Array.isArray(rows) || !rows.length || !rows[0] || !rows[0].payload) return null;
      var payload = rows[0].payload;
      if (rows[0].updated_at && !payload.snapshotUpdatedAt) {
        payload.snapshotUpdatedAt = rows[0].updated_at;
        payload.lastSyncedAt = rows[0].updated_at;
      }
      return payload;
    }).catch(function () { return null; });
  }

  function syncToProjectFile(dbOverride) {
    if (!isLocalDevHost() || typeof global.fetch !== 'function') {
      return saveDbToSupabase(dbOverride);
    }
    var payload = dbOverride || safeParse(safeGet(ADMIN_DB_KEY), null);
    if (!payload || typeof payload !== 'object') {
      return Promise.resolve({ ok: false, error: 'Chưa có dữ liệu quản trị để đồng bộ.' });
    }
    return saveDbToSupabase(payload).then(function (cloudRes) {
      global.fetch(getLocalSyncApiUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Key': 'CASIC-ADMIN-2026' },
        body: JSON.stringify({ data: payload })
      }).catch(function () {});
      return cloudRes;
    });
  }

  function scheduleAutoSyncToProjectFile(db) {
    if (_autoSyncTimer) clearTimeout(_autoSyncTimer);
    _autoSyncTimer = setTimeout(function () {
      // Sync silently to Supabase Cloud PostgreSQL ONLY — never write local workspace files
      // during form editing/image upload (which would trigger Live Server auto-reload!).
      saveDbToSupabase(db);
    }, 120);
  }

  function exportSnapshotJson() {
    var payload = safeParse(safeGet(ADMIN_DB_KEY), null);
    if (!payload || typeof payload !== 'object') return false;
    payload.isDemoDataset = false;
    payload.snapshotUpdatedAt = new Date().toISOString();
    payload.lastSyncedAt = payload.snapshotUpdatedAt;
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'casic-live-data.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { document.body.removeChild(a); } catch (_) {}
      URL.revokeObjectURL(url);
    }, 200);
    return true;
  }

  function importSnapshotJson(jsonText) {
    var parsed = safeParse(jsonText, null);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.partners)) {
      return { ok: false, error: 'Tệp JSON không đúng cấu trúc dữ liệu CASIC.' };
    }
    parsed = migrateSchemaIfNeeded(parsed);
    parsed.isDemoDataset = false;
    parsed.snapshotUpdatedAt = new Date().toISOString();
    parsed.lastSyncedAt = parsed.snapshotUpdatedAt;
    writeDb(parsed, { collection: '*', action: 'import', source: 'admin-import' });
    return { ok: true, data: parsed };
  }

  function publishToLiveSystem(dbOverride) {
    var payload = dbOverride || safeParse(safeGet(ADMIN_DB_KEY), null);
    if (!payload || typeof payload !== 'object') {
      return hydrateFromLiveJson(true).then(function (updated) {
        return {
          ok: true,
          pulled: true,
          updated: Boolean(updated),
          message: 'Đã đồng bộ dữ liệu mới nhất từ Supabase Cloud!'
        };
      });
    }
    return saveDbToSupabase(payload).then(function (res) {
      if (res && res.ok && isLocalDevHost() && typeof global.fetch === 'function') {
        global.fetch(getLocalSyncApiUrl(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Admin-Key': 'CASIC-ADMIN-2026' },
          body: JSON.stringify({ data: payload })
        }).catch(function () {});
      }
      return res;
    });
  }

  var _bootTimeMs = Date.now();
  var _publicSyncReloadTimer = null;
  var _broadcastChannel = null;

  function isAdminPagePath() {
    try {
      return !!(global.location && /\/admin(\/|$)/i.test(global.location.pathname || ''));
    } catch (_) {
      return false;
    }
  }

  function isUserEditingForm() {
    try {
      var el = global.document && global.document.activeElement;
      if (!el) return false;
      var tag = String(el.tagName || '').toUpperCase();
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
    } catch (_) {
      return false;
    }
  }

  function dispatchSyntheticStorageEvent(key) {
    try {
      if (typeof global.StorageEvent === 'function') {
        global.dispatchEvent(new global.StorageEvent('storage', {
          key: key || ADMIN_DB_KEY,
          url: global.location ? global.location.href : ''
        }));
      }
    } catch (_) {}
  }

  function showPublicLiveSyncToast(msg) {
    try {
      var doc = global.document;
      if (!doc || !doc.body) return;
      var id = 'casicLiveSyncToast';
      var el = doc.getElementById(id);
      if (!el) {
        el = doc.createElement('div');
        el.id = id;
        el.style.cssText = 'position:fixed;right:18px;bottom:20px;z-index:99999;background:#0B2A4A;color:#FFF;padding:10px 16px;border-radius:12px;font:600 13px/1.4 Inter,system-ui,sans-serif;box-shadow:0 12px 28px rgba(11,42,74,0.28);border:1px solid rgba(242,169,56,0.55);display:flex;align-items:center;gap:8px;transition:opacity .25s ease;';
        doc.body.appendChild(el);
      }
      el.innerHTML = '<span style="width:8px;height:8px;border-radius:50%;background:#10B981;display:inline-block;flex-shrink:0;"></span><span>' + (msg || 'Dữ liệu CASIC vừa được cập nhật') + '</span>';
      el.style.opacity = '1';
      clearTimeout(el._hideT);
      el._hideT = setTimeout(function () { el.style.opacity = '0'; }, 2400);
    } catch (_) {}
  }

  function triggerPublicLiveSyncRefresh(payload) {
    if (isAdminPagePath()) return;
    // Ignore initial boot hydration within first 1.5s to prevent load-time reload loops
    if (Date.now() - _bootTimeMs < 1500) return;

    dispatchSyntheticStorageEvent(ADMIN_DB_KEY);

    // If page registered explicit in-place live handlers, run them without reload
    if (Array.isArray(global.__CASIC_LIVE_HANDLERS__) && global.__CASIC_LIVE_HANDLERS__.length) {
      var handled = false;
      global.__CASIC_LIVE_HANDLERS__.forEach(function (fn) {
        try {
          if (typeof fn === 'function') { fn(payload); handled = true; }
        } catch (_) {}
      });
      if (handled) {
        showPublicLiveSyncToast('Đã đồng bộ dữ liệu mới nhất từ CASIC Admin');
        return;
      }
    }

    // Do not interrupt user while filling a form (e.g. contact / booking / registration)
    if (isUserEditingForm()) {
      showPublicLiveSyncToast('CASIC vừa cập nhật dữ liệu mới');
      return;
    }

    // Smoothly refresh static-rendered public pages (news, events, details, homepage) so Add/Edit/Delete appears immediately
    if (_publicSyncReloadTimer) clearTimeout(_publicSyncReloadTimer);
    showPublicLiveSyncToast('Dữ liệu vừa được cập nhật — Đang đồng bộ...');
    _publicSyncReloadTimer = setTimeout(function () {
      try {
        if (!isUserEditingForm() && global.location && typeof global.location.reload === 'function') {
          global.location.reload();
        }
      } catch (_) {}
    }, 450);
  }

  function applyRemoteSnapshot(remote, forceRefresh) {
    if (!remote || typeof remote !== 'object' || !Array.isArray(remote.partners)) return false;
    var local = safeParse(safeGet(ADMIN_DB_KEY), null);
    var remoteTs = Date.parse(remote.snapshotUpdatedAt || remote.lastSyncedAt || '') || 0;
    var localTs = Date.parse((local && (local.snapshotUpdatedAt || local.lastSyncedAt)) || '') || 0;
    var localIsDemoOnly = !local || local.isDemoDataset === true || !local.snapshotUpdatedAt;

    if (forceRefresh || localIsDemoOnly || (remoteTs > localTs)) {
      var migrated = migrateSchemaIfNeeded(remote);
      migrated.isDemoDataset = false;
      migrated.snapshotUpdatedAt = remote.snapshotUpdatedAt || remote.lastSyncedAt || new Date().toISOString();
      migrated.lastSyncedAt = migrated.snapshotUpdatedAt;
      safeSet(ADMIN_DB_KEY, JSON.stringify(migrated));
      safeSet('casic_admin_seeded_v1', '1');
      safeSet(SCHEMA_META_KEY, SCHEMA_VERSION);
      var syncDetail = {
        collection: '*',
        action: 'live-json-hydrated',
        source: 'live-json',
        timestamp: migrated.lastSyncedAt
      };
      notifyChange(syncDetail);
      if (remoteTs > localTs && !localIsDemoOnly) {
        triggerPublicLiveSyncRefresh(syncDetail);
      } else {
        dispatchSyntheticStorageEvent(ADMIN_DB_KEY);
      }
      return true;
    } else if (local && localTs > remoteTs) {
      saveDbToSupabase(local);
    }
    return false;
  }

  function hydrateFromLiveJson(forceRefresh) {
    if (typeof global.fetch !== 'function') return Promise.resolve(false);
    // Primary: load directly from Supabase PostgreSQL Cloud (real-time across Vercel, localhost & all devices)
    return fetchDbFromSupabase().then(function (cloudRemote) {
      if (cloudRemote) {
        return applyRemoteSnapshot(cloudRemote, forceRefresh);
      }
      // Fallback: static data/casic-live-data.json
      var url = getLiveJsonUrl() + '?t=' + Date.now();
      return global.fetch(url, { cache: 'no-store' })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (remote) { return applyRemoteSnapshot(remote, forceRefresh); })
        .catch(function () { return false; });
    });
  }

  function readPublicList(key) {
    var parsed = safeParse(safeGet(key), []);
    return Array.isArray(parsed) ? parsed : [];
  }

  function writePublicList(key, list, collectionName, action, record) {
    var ok = safeSet(key, JSON.stringify(Array.isArray(list) ? list : []));
    if (ok) {
      notifyChange({
        collection: collectionName || WATCHED_STORAGE_KEYS[key] || '*',
        action: action || 'save',
        id: record && record.id ? record.id : null,
        record: record || null,
        source: 'public',
        storageKey: key,
        timestamp: new Date().toISOString()
      });
    }
    return ok;
  }

  function dispatchSubscribers(detail) {
    subscribers.slice().forEach(function (sub) {
      if (!sub || typeof sub.fn !== 'function') return;
      if (sub.collection === '*' || detail.collection === '*' || sub.collection === detail.collection) {
        try { sub.fn(detail); } catch (err) {
          if (global.console && console.warn) console.warn('[CASIC Sync] Subscriber error:', err);
        }
      }
    });
  }

  /**
   * Broadcast change immediately in the SAME tab via CustomEvent + internal listeners,
   * and across same-origin tabs in 0ms via BroadcastChannel.
   */
  function notifyChange(detail) {
    var payload = Object.assign({
      collection: '*',
      action: 'update',
      id: null,
      record: null,
      source: 'local',
      crossTab: false,
      timestamp: new Date().toISOString()
    }, detail || {});

    dispatchSubscribers(payload);

    try {
      global.dispatchEvent(new CustomEvent(SYNC_EVENT_NAME, { detail: payload }));
    } catch (_) {}

    if (_broadcastChannel && !payload.crossTab && payload.source !== 'broadcast-channel' && payload.source !== 'live-json') {
      try {
        _broadcastChannel.postMessage({
          collection: payload.collection,
          action: payload.action,
          id: payload.id,
          source: payload.source,
          timestamp: payload.timestamp
        });
      } catch (_) {}
    }
  }

  function ensureStorageListener() {
    if (storageListenerBound || typeof global.addEventListener !== 'function') return;
    storageListenerBound = true;

    if (typeof global.BroadcastChannel === 'function' && !_broadcastChannel) {
      try {
        _broadcastChannel = new global.BroadcastChannel('casic_realtime_sync');
        _broadcastChannel.onmessage = function (ev) {
          var data = ev && ev.data;
          if (!data) return;
          var payload = {
            collection: data.collection || '*',
            action: data.action || 'broadcast-sync',
            id: data.id || null,
            record: null,
            source: 'broadcast-channel',
            crossTab: true,
            timestamp: data.timestamp || new Date().toISOString()
          };
          dispatchSubscribers(payload);
          try {
            global.dispatchEvent(new CustomEvent(SYNC_EVENT_NAME, { detail: payload }));
          } catch (_) {}
          triggerPublicLiveSyncRefresh(payload);
        };
      } catch (_) {}
    }

    global.addEventListener('storage', function (e) {
      if (!e || !e.key) return;
      var matchedCollection = WATCHED_STORAGE_KEYS[e.key];
      if (!matchedCollection) return;
      var payload = {
        collection: matchedCollection,
        action: 'storage-sync',
        id: null,
        record: null,
        source: 'storage-event',
        storageKey: e.key,
        crossTab: true,
        timestamp: new Date().toISOString()
      };
      dispatchSubscribers(payload);
      try {
        global.dispatchEvent(new CustomEvent(SYNC_EVENT_NAME, { detail: payload }));
      } catch (_) {}
      if (e.key === ADMIN_DB_KEY) {
        triggerPublicLiveSyncRefresh(payload);
      }
    });
  }

  function subscribe(collectionOrCb, maybeCb) {
    ensureStorageListener();
    var col = typeof collectionOrCb === 'string' ? collectionOrCb : '*';
    var fn = typeof collectionOrCb === 'function' ? collectionOrCb : maybeCb;
    if (typeof fn !== 'function') return function () {};
    var entry = { collection: col, fn: fn };
    subscribers.push(entry);
    return function unsubscribe() {
      var idx = subscribers.indexOf(entry);
      if (idx !== -1) subscribers.splice(idx, 1);
    };
  }

  function extractTombstoneTokens(record) {
    if (!record || typeof record !== 'object') return [];
    var raw = [
      record.id,
      record.adminId,
      record.publicBookingId,
      record.publicChangeId,
      record.slug,
      record.code,
      record.bookingCode,
      record.email,
      record.username
    ];
    if (record.phone) {
      var digits = String(record.phone).replace(/[\s.\-()]/g, '').trim();
      if (digits.indexOf('+84') === 0) digits = '0' + digits.slice(3);
      else if (digits.indexOf('84') === 0 && digits.length >= 10) digits = '0' + digits.slice(2);
      if (digits) raw.push('phone:' + digits);
    }
    if (record.title) raw.push(slugifyVN(record.title));
    if (record.name) raw.push(slugifyVN(record.name));
    if (record.shortName) raw.push(slugifyVN(record.shortName));
    var out = [];
    raw.forEach(function (v) {
      var s = String(v == null ? '' : v).trim().toLowerCase();
      if (s && out.indexOf(s) === -1) out.push(s);
    });
    return out;
  }

  function recordDeletedInDb(db, collection, record) {
    if (!db || !collection || !record) return;
    if (!db._deleted || typeof db._deleted !== 'object') db._deleted = {};
    if (!Array.isArray(db._deleted[collection])) db._deleted[collection] = [];
    var tokens = extractTombstoneTokens(record);
    tokens.forEach(function (tok) {
      if (db._deleted[collection].indexOf(tok) === -1) {
        db._deleted[collection].push(tok);
      }
    });
  }

  function clearDeletedInDb(db, collection, record) {
    if (!db || !db._deleted || !Array.isArray(db._deleted[collection]) || !record) return;
    var tokens = extractTombstoneTokens(record);
    if (!tokens.length) return;
    db._deleted[collection] = db._deleted[collection].filter(function (tok) {
      return tokens.indexOf(tok) === -1;
    });
  }

  function isDeletedInDb(db, collection, candidate) {
    if (!db || !db._deleted || !Array.isArray(db._deleted[collection]) || !db._deleted[collection].length) {
      return false;
    }
    var list = db._deleted[collection];
    var checks = Array.isArray(candidate)
      ? candidate
      : (candidate && typeof candidate === 'object' ? extractTombstoneTokens(candidate) : [candidate]);
    return checks.some(function (val) {
      var s = String(val == null ? '' : val).trim().toLowerCase();
      return Boolean(s) && list.indexOf(s) !== -1;
    });
  }

  function configure(nextCfg) {
    if (!nextCfg || typeof nextCfg !== 'object') return;
    if (nextCfg.mode === 'rest' || nextCfg.mode === 'localStorage') config.mode = nextCfg.mode;
    if (typeof nextCfg.apiBaseUrl === 'string') config.apiBaseUrl = nextCfg.apiBaseUrl.replace(/\/+$/, '');
  }

  ensureStorageListener();
  bindNetworkLifecycle();
  hydrateFromLiveJson();
  connectRealtime();

  global.CASIC_STORAGE_SERVICE = {
    SCHEMA_VERSION: SCHEMA_VERSION,
    ADMIN_DB_KEY: ADMIN_DB_KEY,
    SYNC_EVENT_NAME: SYNC_EVENT_NAME,
    SYNC_STATUS_EVENT: SYNC_STATUS_EVENT,
    PUB_KEYS: PUB_KEYS,
    getConfig: function () { return clone(config); },
    configure: configure,
    safeGet: safeGet,
    safeSet: safeSet,
    safeParse: safeParse,
    clone: clone,
    generateUniqueId: generateUniqueId,
    generateSequentialCode: generateSequentialCode,
    slugifyVN: slugifyVN,
    extractTombstoneTokens: extractTombstoneTokens,
    recordDeletedInDb: recordDeletedInDb,
    clearDeletedInDb: clearDeletedInDb,
    isDeletedInDb: isDeletedInDb,
    migrateSchemaIfNeeded: migrateSchemaIfNeeded,
    readDb: readDb,
    writeDb: writeDb,
    readPublicList: readPublicList,
    writePublicList: writePublicList,
    notifyChange: notifyChange,
    subscribe: subscribe,
    getSyncStatus: function () { return clone(_syncState); },
    onSyncStatus: onSyncStatus,
    connectRealtime: connectRealtime,
    disconnectRealtime: disconnectRealtime,
    syncToProjectFile: syncToProjectFile,
    publishToLiveSystem: publishToLiveSystem,
    exportSnapshotJson: exportSnapshotJson,
    importSnapshotJson: importSnapshotJson,
    hydrateFromLiveJson: hydrateFromLiveJson
  };
})(window);
