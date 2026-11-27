/* ==========================================================================
   CASIC.VN — Shared Events Registry, Computed Status Engine & .ics Generator
   - Synchronized with SQLite `events` table in server/db.js
   - Used seamlessly by both Node server (/su-kien/{slug}) & static fallback
   - Status is NEVER hardcoded: always derived dynamically from start_at,
     end_at, registration_deadline, capacity & registered_count.
   ========================================================================== */
(function (global) {
  'use strict';

  /**
   * [DEV/SEED DATA] Events built strictly from verified CASIC newsroom content
   * (js/news-data.js & tintuc/chi-tiet/*.html). Seed schedule windows marked
   * for active dev verification so all 4 computed statuses (Đang triển khai,
   * Sắp diễn ra, Hết chỗ, Đã kết thúc) work live from Date.now().
   * Any unpublished/pending agenda slot is transparently marked "[Cập nhật]".
   */
  const SEED_EVENTS = [
    {
      id: 1,
      slug: 'mekong-innotech-2026',
      title: 'Mekong Innotech 2026: Không gian hội tụ công nghệ sáng tạo tại Cần Thơ',
      short_title: 'Mekong Innotech 2026',
      summary: 'Không gian hội tụ công nghệ sáng tạo tại Cần Thơ với chủ đề “Khát vọng công nghệ Việt”, quy tụ khoảng 50 đơn vị tiêu biểu trình diễn AI hiện thân, công nghệ nông nghiệp xanh và kết nối cung – cầu vùng ĐBSCL.',
      description: 'Nằm trong khuôn khổ các hoạt động trọng điểm thúc đẩy khoa học, công nghệ và đổi mới sáng tạo vùng Đồng bằng sông Cửu Long, Mekong Innotech 2026 quy tụ khoảng 50 đơn vị tiêu biểu là viện nghiên cứu, trường đại học, tập đoàn công nghệ, startup và doanh nghiệp. Sự kiện mang đến không gian trình diễn trực quan AI hiện thân, giải pháp nông nghiệp thông minh, truy xuất nguồn gốc chuỗi khối và diễn đàn kết nối hợp tác chuyển giao công nghệ.',
      type: 'Triển lãm · Sự kiện',
      mode: 'offline',
      // [DEV SEED WINDOW] Active around 27/11/2026 to demonstrate live "Đang triển khai" flow
      start_at: '2026-11-26T08:00:00+07:00',
      end_at: '2026-11-29T17:30:00+07:00',
      registration_deadline: '2026-11-29T15:00:00+07:00',
      venue_name: 'Công viên Sông Hậu',
      venue_address: 'Công viên Sông Hậu, P. Cái Khế, TP. Cần Thơ',
      venue_note: 'Khu vực không gian mở ngay bên bờ sông Hậu, thuận tiện di chuyển từ trung tâm Ninh Kiều và Cái Khế.',
      map_url: 'https://www.google.com/maps/search/?api=1&query=Cong+vien+Song+Hau+Cai+Khe+Can+Tho',
      capacity: 500,
      registered_count: 148,
      scale_label: 'Khoảng 50 đơn vị',
      scale_note: 'Trưng bày & trình diễn',
      is_featured: true,
      cover_image: 'image/news/articles/f1.png',
      status: 'published',
      organizer: 'Sở KH&CN TP. Cần Thơ',
      co_organizer: 'Phối hợp: Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
      support_phone: '02923 824 031',
      support_email: 'casic@cantho.gov.vn',
      tags: ['CôngNghệ', 'NôngNghiệpXanh', 'AI', 'ĐMSTĐồngBằng', 'MekongInnotech2026'],
      agenda: [
        {
          day_key: '2026-11-26',
          day_num: '26',
          month_label: 'THÁNG 11',
          short_label: '26/11 · Khai mạc',
          phase: 'NGÀY 1 · KHAI MẠC',
          title: 'Khai mạc và khai trương không gian triển lãm',
          desc: 'Giới thiệu sự kiện, nghi thức khai mạc và tham quan khu trưng bày công nghệ của khoảng 50 đơn vị tham gia.'
        },
        {
          day_key: '2026-11-27',
          day_num: '27',
          month_label: 'THÁNG 11',
          short_label: '27/11 · Tech Showcase',
          phase: 'NGÀY 2 · TECH SHOWCASE',
          title: 'Trình diễn, giới thiệu công nghệ trực tiếp (Live Demo)',
          desc: 'Các viện – trường, doanh nghiệp trình diễn AI hiện thân, giải pháp số và nông nghiệp xanh tại sân khấu chính, kết hợp bình chọn trực tuyến.'
        },
        {
          day_key: '2026-11-28',
          day_num: '28',
          month_label: 'THÁNG 11',
          short_label: '28/11 · Kết nối cung cầu',
          phase: 'NGÀY 3 · KẾT NỐI',
          title: '[Cập nhật nội dung chương trình]',
          desc: '[Cập nhật mô tả chi tiết khung giờ phiên kết nối cung – cầu công nghệ và tọa đàm chuyên đề.]'
        },
        {
          day_key: '2026-11-29',
          day_num: '29',
          month_label: 'THÁNG 11',
          short_label: '29/11 · Bế mạc',
          phase: 'NGÀY 4 · BẾ MẠC',
          title: '[Cập nhật nội dung chương trình]',
          desc: '[Cập nhật mô tả lễ tổng kết, ghi nhận đơn vị đồng hành và bế mạc triển lãm.]'
        }
      ],
      article_url: 'tintuc/chi-tiet/mekong-innotech-2026-khong-gian-hoi-tu-cong-nghe-sang-tao-can-tho.html'
    },
    {
      id: 2,
      slug: 'tech-showcase-mekong-innotech-2026',
      title: 'Trình diễn, giới thiệu công nghệ tại Mekong Innotech 2026',
      short_title: 'Tech Showcase Mekong Innotech',
      summary: 'Chương trình Tech Showcase – Trình diễn trực tiếp (Live Demo) quy tụ 15 đơn vị công nghệ từ phòng thí nghiệm đến doanh nghiệp, kết hợp bình chọn trực tuyến tại vote.mekonginnotech.vn.',
      description: 'Do Sở Khoa học và Công nghệ TP. Cần Thơ tổ chức và CASIC chủ trì triển khai, Tech Showcase tạo cơ hội để 15 viện nghiên cứu, trường đại học và doanh nghiệp đổi mới sáng tạo trực tiếp vận hành, trình diễn thiết bị và giải pháp công nghệ trên sân khấu chính, thúc đẩy chuyển giao và thương mại hóa kết quả nghiên cứu.',
      type: 'Tech Showcase',
      mode: 'hybrid',
      // [DEV SEED WINDOW] Upcoming event -> computes "Sắp diễn ra"
      start_at: '2026-12-05T08:00:00+07:00',
      end_at: '2026-12-05T11:30:00+07:00',
      registration_deadline: '2026-12-04T17:00:00+07:00',
      venue_name: 'Sân khấu chính Công viên Sông Hậu',
      venue_address: 'Công viên Sông Hậu, P. Cái Khế, TP. Cần Thơ',
      venue_note: 'Trực tiếp tại sân khấu chính kết hợp livestream trên Fanpage CASIC & startup247.vn.',
      map_url: 'https://www.google.com/maps/search/?api=1&query=Cong+vien+Song+Hau+Cai+Khe+Can+Tho',
      capacity: 150,
      registered_count: 64,
      scale_label: '15 đơn vị Live Demo',
      scale_note: 'Trực tiếp & Livestream',
      is_featured: true,
      cover_image: 'image/news/featured/f5-10.jpg',
      status: 'published',
      organizer: 'Sở KH&CN TP. Cần Thơ',
      co_organizer: 'Chủ trì triển khai: Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
      support_phone: '02923 824 031',
      support_email: 'casic@cantho.gov.vn',
      tags: ['TechShowcase', 'LiveDemo', 'ThươngMạiHóa', 'AIHiệnThân'],
      agenda: [
        {
          day_key: '2026-12-05',
          day_num: '05',
          month_label: 'THÁNG 12',
          short_label: '05/12 · 08:00–11:30',
          phase: '08:00 – 11:30 · SÂN KHẤU CHÍNH',
          title: 'Khai mạc, AI Hiện thân & 15 phiên Live Demo công nghệ',
          desc: 'Tiết mục mở màn tương tác AI hiện thân, 15 đơn vị trình diễn giải pháp (5–10 phút/đơn vị), bình chọn trực tuyến và trao giấy chứng nhận.'
        }
      ],
      article_url: 'tintuc/chi-tiet/tech-showcase-dua-cong-nghe-tu-phong-thi-nghiem-den-doanh-nghiep.html'
    },
    {
      id: 3,
      slug: 'dao-tao-thuong-mai-hoa-tai-san-tri-tue-2026',
      title: 'Thương mại hóa tài sản trí tuệ và kết quả nghiên cứu',
      short_title: 'Đào tạo Thương mại hóa SHTT',
      summary: 'Chương trình đào tạo chuyên sâu cùng IPTC (ĐHQG TP.HCM) giúp doanh nghiệp, viện – trường xây dựng hồ sơ bảo hộ sáng chế và lộ trình thương mại hóa tài sản trí tuệ.',
      description: 'Nhằm triển khai Kế hoạch phát triển thị trường khoa học công nghệ giai đoạn 2026–2030, Sở KH&CN TP. Cần Thơ chỉ đạo CASIC phối hợp Trung tâm Sở hữu trí tuệ và Chuyển giao công nghệ (IPTC – ĐHQG TP.HCM) tổ chức khóa đào tạo chuyên sâu. Mỗi khóa giới hạn tối đa 50 học viên nhằm đảm bảo chất lượng thực hành trực tiếp.',
      type: 'Đào tạo chuyên sâu',
      mode: 'offline',
      // [DEV SEED WINDOW] Full capacity (50/50 per official CASIC limit) -> computes "Hết chỗ"
      start_at: '2026-12-15T08:00:00+07:00',
      end_at: '2026-12-16T17:00:00+07:00',
      registration_deadline: '2026-12-14T17:00:00+07:00',
      venue_name: 'ĐH Kỹ thuật – Công nghệ Cần Thơ',
      venue_address: 'Trường ĐH Kỹ thuật – Công nghệ Cần Thơ & CĐ Nghề Sóc Trăng',
      venue_note: 'Thiết kế 02 khóa học độc lập, tối đa 50 học viên/khóa để thực hành trực tiếp cùng chuyên gia IPTC.',
      map_url: 'https://www.google.com/maps/search/?api=1&query=Dai+hoc+Ky+thuat+Cong+nghe+Can+Tho',
      capacity: 50,
      registered_count: 50,
      scale_label: 'Tối đa 50 học viên',
      scale_note: 'Thực hành chuyên sâu',
      is_featured: true,
      cover_image: 'image/news/articles/backdrop-nghien-cuu.jpg',
      status: 'published',
      organizer: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
      co_organizer: 'Giảng dạy: Trung tâm SHTT & Chuyển giao công nghệ (IPTC – ĐHQG TP.HCM)',
      support_phone: '02923 824 031',
      support_email: 'casic@cantho.gov.vn',
      tags: ['SởHữuTríTuệ', 'ThươngMạiHóa', 'ĐàoTạo', 'IPTC'],
      agenda: [
        {
          day_key: '2026-12-15',
          day_num: '15',
          month_label: 'THÁNG 12',
          short_label: '15/12 · Khóa Sóc Trăng',
          phase: 'NGÀY 1 · 08:00 – 17:00',
          title: 'Nhận diện tài sản trí tuệ & kỹ năng lập hồ sơ bảo hộ sáng chế',
          desc: 'Đánh giá khả năng bảo hộ kết quả nghiên cứu và quy trình lập đơn sáng chế, giải pháp hữu ích đúng chuẩn.'
        },
        {
          day_key: '2026-12-16',
          day_num: '16',
          month_label: 'THÁNG 12',
          short_label: '16/12 · Khóa Cần Thơ',
          phase: 'NGÀY 2 · 08:00 – 17:00',
          title: 'Chiến lược bảo hộ & lộ trình thương mại hóa kết quả nghiên cứu',
          desc: 'Thực hành xây dựng yêu cầu bảo hộ theo định hướng thương mại và tối ưu giá trị khai thác tài sản trí tuệ.'
        }
      ],
      article_url: 'tintuc/chi-tiet/chuong-trinh-dao-tao-thuc-day-thuong-mai-hoa-tai-san-tri-tue-va-ket-qua-nghien-cuu.html'
    },
    {
      id: 4,
      slug: 'hoi-thao-khoa-hoc-chi-so-pii-2026',
      title: 'Giải pháp thúc đẩy nâng cao Chỉ số đổi mới sáng tạo (PII) TP. Cần Thơ',
      short_title: 'Hội thảo Chỉ số ĐMST (PII)',
      summary: 'Bộ Khoa học và Công nghệ phối hợp UBND TP. Cần Thơ tổ chức Hội thảo khoa học cấp vùng thảo luận các giải pháp đột phá nâng cao Chỉ số đổi mới sáng tạo (PII) giai đoạn 2026–2030.',
      description: 'Hội thảo khoa học cấp vùng quy tụ hơn 200 đại biểu từ Bộ KH&CN, UBND các tỉnh vùng ĐBSCL, viện nghiên cứu, trường đại học và hiệp hội doanh nghiệp nhằm đánh giá toàn diện chỉ số PII và đề xuất các nhóm giải pháp chiến lược theo trục Nhà nước – Nhà trường – Doanh nghiệp.',
      type: 'Hội thảo khoa học',
      mode: 'offline',
      // Verified historical event date -> computes "Đã kết thúc"
      start_at: '2026-07-27T13:30:00+07:00',
      end_at: '2026-07-27T17:30:00+07:00',
      registration_deadline: '2026-07-26T17:00:00+07:00',
      venue_name: 'Charmant Suites Cần Thơ',
      venue_address: '45 Ngô Quyền, P. Ninh Kiều, TP. Cần Thơ',
      venue_note: 'Hội trường trung tâm khách sạn Charmant Suites Cần Thơ.',
      map_url: 'https://www.google.com/maps/search/?api=1&query=Charmant+Suites+Can+Tho+45+Ngo+Quyen',
      capacity: 200,
      registered_count: 200,
      scale_label: 'Hơn 200 đại biểu',
      scale_note: 'Cấp vùng ĐBSCL',
      is_featured: true,
      cover_image: 'image/news/articles/backdrop-pii-2026.png',
      status: 'published',
      organizer: 'Bộ KH&CN & UBND TP. Cần Thơ',
      co_organizer: 'Phối hợp thực hiện: Sở KH&CN TP. Cần Thơ • CASIC',
      support_phone: '02923 824 031',
      support_email: 'casic@cantho.gov.vn',
      tags: ['HộiThảo', 'ChỉSốPII', 'ChínhSáchĐMST', 'ĐBSCL'],
      agenda: [
        {
          day_key: '2026-07-27',
          day_num: '27',
          month_label: 'THÁNG 07',
          short_label: '27/07 · Chiều 13:30',
          phase: 'CHIỀU 27/07/2026',
          title: 'Đánh giá Chỉ số PII & Thảo luận giải pháp đột phá giai đoạn 2026–2030',
          desc: 'Báo cáo kết quả chỉ số PII TP. Cần Thơ, tham vấn chính sách thương mại hóa nghiên cứu và cơ chế liên kết Nhà nước – Nhà trường – Doanh nghiệp.'
        }
      ],
      article_url: 'tintuc/chi-tiet/sap-dien-ra-hoi-thao-khoa-hoc-nang-cao-chi-so-doi-moi-sang-tao-pii.html'
    },
    {
      id: 5,
      slug: 'dien-dan-mentors-coaches-khoi-nghiep-xanh-2026',
      title: 'Diễn đàn kết nối Mạng lưới Mentors & Coaches khởi nghiệp sáng tạo xanh',
      short_title: 'Diễn đàn Mentors & Coaches',
      summary: 'Kết nối đội ngũ cố vấn, chuyên gia và nhóm dự án khởi nghiệp sáng tạo xanh vùng Đồng bằng sông Cửu Long tại Đại học Cần Thơ.',
      description: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC) phối hợp Đại học Cần Thơ tổ chức phiên giao lưu, kết nối trực tiếp giữa mạng lưới Mentors & Coaches và các dự án khởi nghiệp công nghệ xanh.',
      type: 'Diễn đàn · Kết nối',
      mode: 'offline',
      // [DEV SEED WINDOW] Upcoming open event (non-featured, visible in All Events / Related)
      start_at: '2026-12-22T08:00:00+07:00',
      end_at: '2026-12-22T11:30:00+07:00',
      registration_deadline: '2026-12-21T17:00:00+07:00',
      venue_name: 'Hội trường Thư viện Đại học Cần Thơ',
      venue_address: 'Khu II, đường 3/2, P. Xuân Khánh, TP. Cần Thơ',
      venue_note: 'Cổng A Đại học Cần Thơ, Hội trường Thư viện Trung tâm.',
      map_url: 'https://www.google.com/maps/search/?api=1&query=Thu+vien+Dai+hoc+Can+Tho',
      capacity: 120,
      registered_count: 34,
      scale_label: 'Khoảng 120 khách mời',
      scale_note: 'Cố vấn & Startup xanh',
      is_featured: false,
      cover_image: 'image/news/articles/sk170726-mr-hai.jpg',
      status: 'published',
      organizer: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
      co_organizer: 'Phối hợp: Khoa Môi trường & Tài nguyên Thiên nhiên – ĐH Cần Thơ',
      support_phone: '02923 824 031',
      support_email: 'casic@cantho.gov.vn',
      tags: ['MentorsCoaches', 'KhởiNghiệpXanh', 'ĐHCanTho'],
      agenda: [
        {
          day_key: '2026-12-22',
          day_num: '22',
          month_label: 'THÁNG 12',
          short_label: '22/12 · 08:00–11:30',
          phase: 'SÁNG 22/12/2026',
          title: 'Kết nối 1:1 giữa Mạng lưới Mentors & Coaches với Startup xanh',
          desc: '[Cập nhật chi tiết danh sách cố vấn và phân nhóm bàn tư vấn 1:1.]'
        }
      ],
      article_url: 'tintuc/chi-tiet/can-tho-ra-mat-mang-luoi-mentors-coaches-khoi-nghiep-sang-tao-xanh.html'
    }
  ];

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function parseDatePartsVN(isoStr) {
    if (!isoStr) return null;
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return null;
    // Convert cleanly to Asia/Ho_Chi_Minh (UTC+7)
    const vn = new Date(d.getTime() + 7 * 60 * 60 * 1000);
    return {
      year: vn.getUTCFullYear(),
      month: vn.getUTCMonth() + 1,
      day: vn.getUTCDate(),
      hour: vn.getUTCHours(),
      minute: vn.getUTCMinutes(),
      ts: d.getTime()
    };
  }

  function formatDateRangeVN(event) {
    const s = parseDatePartsVN(event.start_at);
    const e = parseDatePartsVN(event.end_at);
    if (!s) return '[Cập nhật]';
    const startStr = pad2(s.day) + '/' + pad2(s.month) + '/' + s.year;
    if (!e || (s.year === e.year && s.month === e.month && s.day === e.day)) {
      return startStr;
    }
    if (s.year === e.year) {
      return pad2(s.day) + '/' + pad2(s.month) + ' – ' + pad2(e.day) + '/' + pad2(e.month) + '/' + e.year;
    }
    return startStr + ' – ' + pad2(e.day) + '/' + pad2(e.month) + '/' + e.year;
  }

  function formatTimeRangeVN(event) {
    const s = parseDatePartsVN(event.start_at);
    const e = parseDatePartsVN(event.end_at);
    if (!s) return '[Cập nhật]';
    const sh = pad2(s.hour) + ':' + pad2(s.minute);
    const eh = e ? pad2(e.hour) + ':' + pad2(e.minute) : '';
    const sameDay = !e || (s.year === e.year && s.month === e.month && s.day === e.day);
    if (sameDay && eh) {
      return sh + ' – ' + eh + ' · ' + pad2(s.day) + '/' + pad2(s.month) + '/' + s.year;
    }
    return formatDateRangeVN(event);
  }

  function getDaySpanLabel(event) {
    const s = parseDatePartsVN(event.start_at);
    const e = parseDatePartsVN(event.end_at);
    if (!s) return { bigTop: '--', bigBottom: '', monthYear: '[Cập nhật]', stubDay: '--', stubMonth: 'THÁNG --', stubYear: '' };
    const sameDay = !e || (s.year === e.year && s.month === e.month && s.day === e.day);
    const dayCount = e ? Math.max(1, Math.round((e.ts - s.ts) / 86400000) + 1) : 1;
    return {
      bigTop: sameDay ? pad2(s.day) : pad2(s.day) + '–',
      bigBottom: sameDay ? '' : pad2(e.day),
      dayRangeInline: sameDay ? pad2(s.day) : pad2(s.day) + '–' + pad2(e.day),
      monthYear: 'THÁNG ' + pad2(s.month) + ' · ' + s.year,
      stubDay: sameDay ? pad2(s.day) : pad2(s.day) + '–' + pad2(e.day),
      stubMonth: 'THÁNG ' + pad2(s.month),
      stubYear: String(s.year),
      dayCount: dayCount
    };
  }

  /**
   * Computes real-time event status strictly from timestamps & capacity (NEVER hardcoded).
   * Returns { code, label, canRegister, ctaLabel, disabledReason, isLive, tone }
   */
  function computeEventStatus(event, nowDate) {
    const now = (nowDate instanceof Date ? nowDate : new Date()).getTime();
    const startTs = event && event.start_at ? Date.parse(event.start_at) : NaN;
    const endTs = event && event.end_at ? Date.parse(event.end_at) : startTs;
    const deadlineTs = event && event.registration_deadline ? Date.parse(event.registration_deadline) : endTs;
    const cap = event && typeof event.capacity === 'number' && event.capacity > 0 ? event.capacity : null;
    const regCount = event && typeof event.registered_count === 'number' ? event.registered_count : 0;

    if (!Number.isNaN(endTs) && now > endTs) {
      return {
        code: 'ended',
        label: 'Đã kết thúc',
        canRegister: false,
        ctaLabel: 'Sự kiện đã kết thúc',
        disabledReason: 'Sự kiện này đã kết thúc. Cảm ơn bạn đã quan tâm đến các chương trình của CASIC.',
        isLive: false,
        tone: 'ended'
      };
    }

    const isOngoing = !Number.isNaN(startTs) && now >= startTs && now <= endTs;

    if (cap !== null && regCount >= cap) {
      return {
        code: 'full',
        label: 'Hết chỗ',
        canRegister: false,
        ctaLabel: 'Đã hết chỗ (' + regCount + '/' + cap + ')',
        disabledReason: 'Sự kiện đã đạt đủ số lượng đăng ký tối đa (' + regCount + '/' + cap + ' chỗ).',
        isLive: false,
        tone: 'full'
      };
    }

    if (!Number.isNaN(deadlineTs) && now > deadlineTs) {
      return {
        code: 'closed',
        label: 'Hết hạn đăng ký',
        canRegister: false,
        ctaLabel: 'Đã hết hạn đăng ký',
        disabledReason: 'Cổng đăng ký trực tuyến cho sự kiện này đã đóng theo thời hạn của ban tổ chức.',
        isLive: false,
        tone: 'closed'
      };
    }

    if (isOngoing) {
      return {
        code: 'ongoing',
        label: 'Đang triển khai',
        canRegister: true,
        ctaLabel: 'Đăng ký tham gia',
        disabledReason: '',
        isLive: true,
        tone: 'ongoing'
      };
    }

    return {
      code: 'upcoming',
      label: 'Sắp diễn ra',
      canRegister: true,
      ctaLabel: 'Đăng ký tham gia',
      disabledReason: '',
      isLive: false,
      tone: 'upcoming'
    };
  }

  /**
   * Builds RFC 5545 .ics calendar payload in Asia/Ho_Chi_Minh timezone.
   */
  function buildEventIcs(event, ticketCode) {
    const s = parseDatePartsVN(event.start_at);
    const e = parseDatePartsVN(event.end_at || event.start_at);
    const now = new Date();
    const fmtUtc = function (d) {
      return (
        d.getUTCFullYear() +
        pad2(d.getUTCMonth() + 1) +
        pad2(d.getUTCDate()) + 'T' +
        pad2(d.getUTCHours()) +
        pad2(d.getUTCMinutes()) +
        pad2(d.getUTCSeconds()) + 'Z'
      );
    };
    const fmtLocalVN = function (p) {
      if (!p) return '20261126T080000';
      return p.year + pad2(p.month) + pad2(p.day) + 'T' + pad2(p.hour) + pad2(p.minute) + '00';
    };
    const escIcs = function (str) {
      return String(str || '')
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\r?\n/g, '\\n');
    };
    const uid = (ticketCode || event.slug || 'casic-event') + '@casic.vn';
    const descParts = [event.summary || ''];
    if (ticketCode) descParts.push('Mã vé điện tử: ' + ticketCode);
    if (event.organizer) descParts.push('Đơn vị tổ chức: ' + event.organizer);
    descParts.push('Hỗ trợ CASIC: 02923 824 031 | casic@cantho.gov.vn');

    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//CASIC Can Tho//Events Portal//VI',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VTIMEZONE',
      'TZID:Asia/Ho_Chi_Minh',
      'BEGIN:STANDARD',
      'DTSTART:19700101T000000',
      'TZOFFSETFROM:+0700',
      'TZOFFSETTO:+0700',
      'TZNAME:+07',
      'END:STANDARD',
      'END:VTIMEZONE',
      'BEGIN:VEVENT',
      'UID:' + escIcs(uid),
      'DTSTAMP:' + fmtUtc(now),
      'DTSTART;TZID=Asia/Ho_Chi_Minh:' + fmtLocalVN(s),
      'DTEND;TZID=Asia/Ho_Chi_Minh:' + fmtLocalVN(e),
      'SUMMARY:' + escIcs(event.title),
      'DESCRIPTION:' + escIcs(descParts.filter(Boolean).join('\n')),
      'LOCATION:' + escIcs(event.venue_address || event.venue_name || 'TP. Cần Thơ'),
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR',
      ''
    ].join('\r\n');
  }

  function downloadIcsFile(event, ticketCode) {
    if (!event) return;
    const slug = event.slug || 'su-kien-casic';
    // Prefer real server endpoint when on Node backend
    const isStaticLive =
      typeof window !== 'undefined' &&
      (window.location.protocol === 'file:' || window.location.port === '5500');
    if (typeof window !== 'undefined' && !isStaticLive) {
      const url = '/api/events/' + encodeURIComponent(slug) + '/ics' +
        (ticketCode ? '?ticket=' + encodeURIComponent(ticketCode) : '');
      window.location.href = url;
      return;
    }
    const content = buildEventIcs(event, ticketCode);
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = slug + '.ics';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 300);
  }

  function isNodeBackendMode() {
    if (typeof window === 'undefined') return false;
    if (window.location.protocol === 'file:') return false;
    if (window.location.port === '5500' || window.location.port === '5501') return false;
    return true;
  }

  function buildEventDetailHref(slug, hash) {
    const cleanSlug = encodeURIComponent(slug || 'mekong-innotech-2026');
    const suffix = hash ? '#' + String(hash).replace(/^#/, '') : '';
    if (isNodeBackendMode()) {
      return '/su-kien/' + cleanSlug + suffix;
    }
    return 'su-kien.html?slug=' + cleanSlug + suffix;
  }

  function buildTicketSuccessHref(slug, ticketCode) {
    const cleanSlug = encodeURIComponent(slug || 'mekong-innotech-2026');
    const cleanCode = encodeURIComponent(ticketCode || '');
    if (isNodeBackendMode()) {
      return '/su-kien/' + cleanSlug + '/dang-ky/thanh-cong/' + cleanCode;
    }
    return 'dang-ky-thanh-cong.html?slug=' + cleanSlug + '&code=' + cleanCode;
  }

  function buildNewsPortalHref() {
    if (isNodeBackendMode()) return '/tin-tuc.html';
    return 'tin-tuc.html';
  }

  // Local fallback storage (ONLY when Node API isn't running, e.g. Live Server 5500)
  const LOCAL_REG_KEY = 'casic_event_portal_tickets_v1';
  function getLocalTickets() {
    try {
      const raw = localStorage.getItem(LOCAL_REG_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }
  function saveLocalTicket(ticket) {
    const list = getLocalTickets();
    list.unshift(ticket);
    try {
      localStorage.setItem(LOCAL_REG_KEY, JSON.stringify(list.slice(0, 80)));
    } catch (_) {}
  }

  function hydrateWithLocalCounts(events) {
    const localList = getLocalTickets();
    return events.map(function (ev) {
      const extra = localList.filter(function (t) { return t.event_slug === ev.slug && t._localOnly; }).length;
      return Object.assign({}, ev, {
        registered_count: (typeof ev.registered_count === 'number' ? ev.registered_count : 0) + extra
      });
    });
  }

  async function fetchEventsList() {
    if (isNodeBackendMode()) {
      try {
        const res = await fetch('/api/events', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok && Array.isArray(data.events)) {
            return data.events;
          }
        }
      } catch (_) {}
    }
    return hydrateWithLocalCounts(SEED_EVENTS).filter(function (e) { return e.status === 'published'; });
  }

  async function fetchEventBySlug(slug) {
    if (isNodeBackendMode()) {
      try {
        const res = await fetch('/api/events/' + encodeURIComponent(slug), { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok && data.event) {
            return { event: data.event, related: data.related || [] };
          }
        }
      } catch (_) {}
    }
    const list = hydrateWithLocalCounts(SEED_EVENTS).filter(function (e) { return e.status === 'published'; });
    const found = list.find(function (e) { return e.slug === slug; }) || list[0];
    const related = list.filter(function (e) { return e.slug !== found.slug; }).slice(0, 3);
    return { event: found, related: related };
  }

  async function fetchTicketByCode(ticketCode, slugHint) {
    if (isNodeBackendMode() && ticketCode) {
      try {
        const res = await fetch('/api/events/tickets/' + encodeURIComponent(ticketCode), { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok && data.ticket) return data;
        }
      } catch (_) {}
    }
    const local = getLocalTickets().find(function (t) { return t.ticket_code === ticketCode; });
    if (local) {
      const ev = SEED_EVENTS.find(function (e) { return e.slug === (local.event_slug || slugHint); }) || SEED_EVENTS[0];
      return { ok: true, ticket: local, event: ev };
    }
    return { ok: false, error: 'Không tìm thấy vé điện tử tương ứng với mã này.' };
  }

  const exported = {
    SEED_EVENTS: SEED_EVENTS,
    parseDatePartsVN: parseDatePartsVN,
    formatDateRangeVN: formatDateRangeVN,
    formatTimeRangeVN: formatTimeRangeVN,
    getDaySpanLabel: getDaySpanLabel,
    computeEventStatus: computeEventStatus,
    buildEventIcs: buildEventIcs,
    downloadIcsFile: downloadIcsFile,
    isNodeBackendMode: isNodeBackendMode,
    buildEventDetailHref: buildEventDetailHref,
    buildTicketSuccessHref: buildTicketSuccessHref,
    buildNewsPortalHref: buildNewsPortalHref,
    getLocalTickets: getLocalTickets,
    saveLocalTicket: saveLocalTicket,
    fetchEventsList: fetchEventsList,
    fetchEventBySlug: fetchEventBySlug,
    fetchTicketByCode: fetchTicketByCode
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    global.CASIC_EVENTS = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
