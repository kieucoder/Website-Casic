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
   * Authentic CASIC events synchronized directly from official portal http://casic.vn/
   * Latest verified announcements (December 2026):
   * - CASTID 2026 "Khát vọng Tây Đô" (22–26/12/2026, Kế hoạch 564/KH-UBND)
   * - Ra mắt 2 không gian trưng bày tại CASIC Complex Hub (04/12/2026)
   * - Mekong Innotech 2026 & Tech Showcase (22–25/11/2026)
   * Status is ALWAYS computed live from start_at, end_at, deadline & capacity.
   */
  const SEED_EVENTS = [
    {
      id: 1,
      slug: 'castid-2026-khat-vong-tay-do',
      title: 'Tuần lễ KH&CN, Đổi mới sáng tạo và Chuyển đổi số TP. Cần Thơ 2026 (CASTID 2026) – “Khát vọng Tây Đô”',
      short_title: 'CASTID 2026 – Khát vọng Tây Đô',
      summary: 'Theo Kế hoạch số 564/KH-UBND của UBND TP. Cần Thơ, CASTID 2026 diễn ra từ 22–26/12/2026 quy tụ 200 gian hàng thực – ảo, hơn 1.000 sản phẩm công nghệ chiến lược, 15.000–20.000 lượt khách và Lễ ra mắt CASIC Complex Hub.',
      description: 'Tuần lễ Khoa học công nghệ, Đổi mới sáng tạo và Chuyển đổi số TP. Cần Thơ năm 2026 (CASTID 2026) với chủ đề “Khát vọng Tây Đô” cụ thể hóa Nghị quyết số 57-NQ/TW của Bộ Chính trị. Sự kiện do UBND TP. Cần Thơ và Bộ KH&CN chỉ đạo; Sở KH&CN TP. Cần Thơ và Đại học Cần Thơ đồng chủ trì; Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC) trực tiếp triển khai cùng NIC, các viện – trường và tập đoàn công nghệ trong, ngoài nước nhằm kích hoạt mạng lưới liên kết 5 nhà: Nhà nước – Nhà trường – Doanh nghiệp – Nhà khoa học – Nhà đầu tư.',
      type: 'Tuần lễ KH&CN · Sự kiện lớn',
      mode: 'hybrid',
      start_at: '2026-12-22T08:00:00+07:00',
      end_at: '2026-12-26T17:30:00+07:00',
      registration_deadline: '2026-12-25T17:00:00+07:00',
      venue_name: '04 điểm cầu TP. Cần Thơ (KS Mường Thanh · ĐH Cần Thơ · ĐH Y Dược · CASIC Complex Hub)',
      venue_address: 'Khách sạn Mường Thanh (Khu E1, P. Cái Khế), Đại học Cần Thơ, Trường ĐH Y Dược Cần Thơ & CASIC Complex Hub (P. Vị Tân)',
      venue_note: 'Lễ Khai mạc và Triển lãm 200 gian hàng diễn ra tại Khách sạn Mường Thanh (>1.000 đại biểu); chuỗi hội thảo và trải nghiệm tại ĐH Cần Thơ, ĐH Y Dược Cần Thơ & CASIC Complex Hub.',
      map_url: 'https://www.google.com/maps/search/?api=1&query=Khach+san+Muong+Thanh+Luxury+Can+Tho+Cai+Khe',
      capacity: 1000,
      registered_count: 268,
      scale_label: '200 gian hàng · >1.000 giải pháp',
      scale_note: '15.000 – 20.000 lượt khách',
      is_featured: true,
      cover_image: 'image/events/featured/f03-castid-01.png',
      status: 'published',
      organizer: 'UBND TP. Cần Thơ & Bộ KH&CN (Chỉ đạo) · Sở KH&CN & ĐH Cần Thơ (Đồng chủ trì)',
      co_organizer: 'Trực tiếp triển khai: Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC) • Đồng hành: NIC',
      support_phone: '02923 824 031',
      support_email: 'casic@cantho.gov.vn',
      tags: ['CASTID2026', 'KhatVongTayDo', 'NghiQuyet57', 'CASICComplexHub', 'ChuyenDoiSoCanTho'],
      agenda: [
        {
          day_key: '2026-12-22',
          day_num: '22',
          month_label: 'THÁNG 12',
          short_label: '22/12 · Khai mạc & Ra mắt CASIC Complex Hub',
          phase: 'NGÀY 1 · LỄ KHAI MẠC (>1.000 ĐẠI BIỂU)',
          title: 'Lễ Khai mạc CASTID 2026, nghi thức ấn quả cầu LED & Ra mắt CASIC Complex Hub',
          desc: 'Kích hoạt mạng lưới liên kết 5 nhà, ký kết hợp tác chiến lược và chính thức ra mắt Khu phức hợp Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC Complex Hub) tại Khách sạn Mường Thanh.'
        },
        {
          day_key: '2026-12-23',
          day_num: '23',
          month_label: 'THÁNG 12',
          short_label: '22–23/12 · Triển lãm 200 gian hàng',
          phase: 'NGÀY 1–2 · TRIỂN LÃM THỰC – ẢO & PITCHING',
          title: 'Triển lãm 08 phân khu chuyên đề, Business Matching & Cúp Công nghệ CASTID 2026',
          desc: '150 gian trưng bày thực & 50 gian ảo 24/7 trình diễn AI, bán dẫn, lượng tử, Drone Arena, 360 VR Tour CASIC và vòng Pitching Top 10 CASTID Technology Cup 2026.'
        },
        {
          day_key: '2026-12-24',
          day_num: '24',
          month_label: 'THÁNG 12',
          short_label: '23–25/12 · Hội thảo & Diễn đàn',
          phase: 'NGÀY 2–4 · CHUỖI HỘI THẢO KHOA HỌC',
          title: 'Kinh tế lượng tử (Ra mắt QIN), Đô thị thông minh, HealthTech & Green Field Connect',
          desc: 'Chuỗi 07 hội thảo chuyên sâu, Hội nghị bàn tròn lãnh đạo trung tâm ĐMST và Diễn đàn Kết nối công nghệ Việt Nam – Trung Quốc tại 04 điểm cầu.'
        },
        {
          day_key: '2026-12-26',
          day_num: '26',
          month_label: 'THÁNG 12',
          short_label: '24–26/12 · Chạm công nghệ – Mở tương lai',
          phase: 'NGÀY 3–5 · TRẢI NGHIỆM STEM/AI & BẾ MẠC',
          title: 'Chương trình “Chạm công nghệ – Mở tương lai” cho học sinh, sinh viên & Tổng kết',
          desc: 'Đưa đón đoàn học sinh Tiểu học – THPT và sinh viên trải nghiệm AI hiện thân, robot thông minh, kính VR và tham quan phòng thí nghiệm hiện đại tại ĐH Cần Thơ & CASIC Complex Hub.'
        }
      ],
      article_url: 'chi-tiet-tin-tuc.html?slug=khat-vong-tay-do-cat-canh-castid-2026'
    },
    {
      id: 2,
      slug: 'trien-lam-castid-2026-cup-cong-nghe',
      title: 'Triển lãm 200 Gian hàng Thực – Ảo & Bình chọn Cúp Công nghệ CASTID 2026',
      short_title: 'Triển lãm & Cúp Công nghệ CASTID',
      summary: 'Diễn ra trong 02 ngày tại Khách sạn Mường Thanh với 150 gian trưng bày thực, 50 gian ảo QR 24/7, 08 phân khu chuyên đề (Drone Arena, Không gian CASIC 360 VR, AI, Bán dẫn, OCOP) và Top 10 Pitching CASTID Technology Cup 2026.',
      description: 'Không gian Triển lãm Khoa học, công nghệ, đổi mới sáng tạo và chuyển đổi số CASTID 2026 quy tụ hơn 200 đơn vị trong nước và quốc tế, trình diễn hơn 1.000 giải pháp công nghệ chiến lược (AI, bán dẫn, chuyển đổi số, công nghệ xanh, sinh học, y tế, lượng tử, Digital Twin). Khách tham quan còn được tham gia Business Matching, đêm giao lưu Acoustic và bình chọn trực tiếp Cúp Công nghệ CASTID 2026.',
      type: 'Triển lãm · Pitching',
      mode: 'hybrid',
      start_at: '2026-12-22T08:30:00+07:00',
      end_at: '2026-12-23T17:30:00+07:00',
      registration_deadline: '2026-12-22T16:00:00+07:00',
      venue_name: 'Khách sạn Mường Thanh Luxury Cần Thơ',
      venue_address: 'Khu E1, phường Cái Khế, TP. Cần Thơ',
      venue_note: '08 phân khu trưng bày trực tiếp kết hợp nền tảng Triển lãm ảo QR Code hoạt động 24/7.',
      map_url: 'https://www.google.com/maps/search/?api=1&query=Khach+san+Muong+Thanh+Luxury+Can+Tho',
      capacity: 500,
      registered_count: 184,
      scale_label: '150 gian thực · 50 gian ảo',
      scale_note: '08 phân khu & Top 10 Pitching',
      is_featured: true,
      cover_image: 'image/events/featured/castid-01-01.jpg',
      status: 'published',
      organizer: 'Sở KH&CN TP. Cần Thơ & Đại học Cần Thơ',
      co_organizer: 'Trực tiếp triển khai: Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
      support_phone: '02923 824 031',
      support_email: 'casic@cantho.gov.vn',
      tags: ['CASTID2026', 'TechnologyCup', 'DroneArena', 'BusinessMatching', 'TrienLamAo'],
      agenda: [
        {
          day_key: '2026-12-22',
          day_num: '22',
          month_label: 'THÁNG 12',
          short_label: '22/12 · 08:30–17:30',
          phase: 'NGÀY 1 · KHAI TRƯƠNG 08 PHÂN KHU',
          title: 'Trình diễn bay Drone & Autonomous Arena, 360 Virtual Tour CASIC & Business Matching',
          desc: 'Trải nghiệm thực tế 08 phân khu: Drone Arena, Không gian CASIC, ĐMST & Startup, Chuyển đổi số, Nông nghiệp, OCOP, Viện–Trường và Không gian quốc tế.'
        },
        {
          day_key: '2026-12-23',
          day_num: '23',
          month_label: 'THÁNG 12',
          short_label: '23/12 · Pitching & Trao Cúp',
          phase: 'NGÀY 2 · CASTID TECHNOLOGY CUP 2026',
          title: 'Vòng Pitching Top 10 trước Hội đồng đầu tư & Vinh danh Cúp Công nghệ Top 1',
          desc: 'Tranh tài giải Cúp Công nghệ Top 1, Community Choice, Innovation Award và dựng mô hình 3D quảng bá trên không gian số.'
        }
      ],
      article_url: 'chi-tiet-tin-tuc.html?slug=ke-hoach-564-to-chuc-tuan-le-castid-2026'
    },
    {
      id: 3,
      slug: 'chuoi-hoi-thao-dien-dan-castid-2026',
      title: 'Chuỗi Hội thảo Khoa học & Diễn đàn CASTID 2026: Kinh tế lượng tử QIN, HealthTech & Nông nghiệp xanh',
      short_title: 'Hội thảo & Diễn đàn CASTID 2026',
      summary: 'Chuỗi 07 hội thảo chuyên đề trọng tâm và diễn đàn hợp tác đa phương theo Kế hoạch 564/KH-UBND: Lễ ra mắt Mạng lưới Công nghệ lượng tử (QIN), HealthTech/MedTech, Green Field Connect và Kết nối công nghệ Việt Nam – Trung Quốc.',
      description: 'Diễn đàn học thuật và đối thoại chính sách toàn diện xuyên suốt CASTID 2026 gồm: Hội thảo Kinh tế lượng tử vùng ĐBSCL & Lễ ra mắt Mạng lưới QIN; Kinh tế sáng tạo; Sáng kiến thành phố ĐMST 2026; Công nghệ y tế & sức khỏe thông minh (ĐH Y Dược Cần Thơ); Kết nối thực địa nông nghiệp xanh – Green Field Connect (ĐH Cần Thơ); Hội nghị bàn tròn lãnh đạo trung tâm ĐMST; Hội thảo Tài chính số, AI & Tự động hóa cho SMEs.',
      type: 'Hội thảo · Diễn đàn quốc tế',
      mode: 'offline',
      start_at: '2026-12-23T08:00:00+07:00',
      end_at: '2026-12-25T17:00:00+07:00',
      registration_deadline: '2026-12-24T17:00:00+07:00',
      venue_name: 'ĐH Cần Thơ · Trường ĐH Y Dược Cần Thơ · CASIC Complex Hub',
      venue_address: 'Khu II Đường 3/2 (P. Ninh Kiều), Trường ĐH Y Dược Cần Thơ & CASIC Complex Hub (P. Vị Tân)',
      venue_note: 'Tổ chức song song tại 03 điểm cầu học thuật và đổi mới sáng tạo trọng điểm của TP. Cần Thơ.',
      map_url: 'https://www.google.com/maps/search/?api=1&query=Dai+hoc+Can+Tho+Khu+II',
      capacity: 300,
      registered_count: 112,
      scale_label: '07 Hội thảo & Diễn đàn',
      scale_note: 'Ra mắt Mạng lưới QIN',
      is_featured: true,
      cover_image: 'image/events/featured/castid-01-01.jpg',
      status: 'published',
      organizer: 'Sở KH&CN TP. Cần Thơ · Đại học Cần Thơ · Trường ĐH Y Dược Cần Thơ',
      co_organizer: 'Điều phối & Triển khai: Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC) & NIC',
      support_phone: '02923 824 031',
      support_email: 'casic@cantho.gov.vn',
      tags: ['KinhTeLuongTu', 'QIN', 'HealthTech', 'GreenFieldConnect', 'CASTID2026'],
      agenda: [
        {
          day_key: '2026-12-23',
          day_num: '23',
          month_label: 'THÁNG 12',
          short_label: '23/12 · Lượng tử QIN & Đô thị thông minh',
          phase: 'PHIÊN 1 · CÔNG NGHỆ TƯƠNG LAI & CHÍNH SÁCH',
          title: 'Hội thảo Kinh tế lượng tử vùng ĐBSCL (Ra mắt QIN) & Sáng kiến thành phố ĐMST 2026',
          desc: 'Đặt nền móng nghiên cứu nhân lực lượng tử, ứng dụng dữ liệu số – AI quản trị đô thị và Hội nghị bàn tròn lãnh đạo trung tâm ĐMST.'
        },
        {
          day_key: '2026-12-24',
          day_num: '24',
          month_label: 'THÁNG 12',
          short_label: '24/12 · HealthTech & Green Field',
          phase: 'PHIÊN 2 · Y TẾ THÔNG MINH & NÔNG NGHIỆP XANH',
          title: 'Công nghệ y tế thông minh (ĐH Y Dược) & Green Field Connect (ĐH Cần Thơ)',
          desc: 'Kết nối bệnh viện với doanh nghiệp HealthTech/MedTech và chuyển giao mô hình nông nghiệp tuần hoàn đến hợp tác xã vùng ĐBSCL.'
        },
        {
          day_key: '2026-12-25',
          day_num: '25',
          month_label: 'THÁNG 12',
          short_label: '25/12 · Hợp tác quốc tế & SMEs',
          phase: 'PHIÊN 3 · HỢP TÁC ĐA PHƯƠNG',
          title: 'Diễn đàn Kết nối công nghệ Việt Nam – Trung Quốc, Tài chính số & Liên minh số cho SMEs',
          desc: 'Technology Partnership Summit, kết nối doanh nghiệp lớn – startup công nghệ và hội thảo quốc tế công nghệ xanh, kinh tế tuần hoàn.'
        }
      ],
      article_url: 'chi-tiet-tin-tuc.html?slug=khat-vong-tay-do-cat-canh-castid-2026'
    },
    {
      id: 4,
      slug: 'cham-cong-nghe-mo-tuong-lai-castid-2026',
      title: 'Chương trình Trải nghiệm “Chạm công nghệ – Mở tương lai” (STEM/STEAM · AI Hiện thân · VR)',
      short_title: 'Chạm công nghệ – Mở tương lai',
      summary: 'Dành cho học sinh từ bậc Tiểu học (lớp 4, lớp 5), THCS, THPT và sinh viên trực tiếp trải nghiệm robot thông minh, trình diễn AI hiện thân, kính thực tế ảo VR và tham quan phòng thí nghiệm hiện đại.',
      description: 'Trong khuôn khổ Tuần lễ CASTID 2026, bên cạnh Hội thảo “Thúc đẩy giáo dục STEM gắn với khoa học, công nghệ và đổi mới sáng tạo”, Ban Tổ chức triển khai chương trình “Chạm công nghệ – Mở tương lai” kết nối đưa đón các đoàn học sinh – sinh viên tham quan triển lãm, thực hành tại Không gian Chuyển đổi số giáo dục, Không gian STEM/STEAM tại CASIC Complex Hub và hệ thống phòng thí nghiệm Đại học Cần Thơ.',
      type: 'Trải nghiệm STEM · AI · VR',
      mode: 'offline',
      start_at: '2026-12-24T08:00:00+07:00',
      end_at: '2026-12-26T16:30:00+07:00',
      registration_deadline: '2026-12-25T16:00:00+07:00',
      venue_name: 'Đại học Cần Thơ & CASIC Complex Hub',
      venue_address: 'Khu II Đường 3/2, P. Ninh Kiều & Đường Nguyễn Huệ, P. Vị Tân, TP. Cần Thơ',
      venue_note: 'Tiếp nhận đăng ký theo đoàn trường (Tiểu học, THCS, THPT, Cao đẳng, Đại học) và cá nhân học sinh – sinh viên.',
      map_url: 'https://www.google.com/maps/search/?api=1&query=Duong+Nguyen+Hue+Vi+Tan+Can+Tho',
      capacity: 400,
      registered_count: 146,
      scale_label: 'Học sinh Tiểu học – THPT & SV',
      scale_note: 'AI Hiện thân · Robot · VR',
      is_featured: true,
      cover_image: 'image/events/featured/ra_mat_01.jpg',
      status: 'published',
      organizer: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC) & Đại học Cần Thơ',
      co_organizer: 'Đối tác công nghệ đồng hành: MAXHUB Việt Nam · Festo · UBTECH Việt Nam · GiGo Việt Nam · Gia Minh',
      support_phone: '02923 824 031',
      support_email: 'casic@cantho.gov.vn',
      tags: ['ChamCongNghe', 'STEMSTEAM', 'AIHienThan', 'CASICComplexHub', 'CASTID2026'],
      agenda: [
        {
          day_key: '2026-12-24',
          day_num: '24',
          month_label: 'THÁNG 12',
          short_label: '24/12 · Hội thảo Giáo dục STEM',
          phase: 'NGÀY 1 · GIÁO DỤC STEM/STEAM',
          title: 'Hội thảo “Thúc đẩy giáo dục STEM gắn với KH&CN và ĐMST”',
          desc: 'Trao đổi giải pháp xây dựng môi trường học tập thông minh, tích hợp thiết bị tương tác số và thực hành STEM/STEAM cho các trường trên địa bàn.'
        },
        {
          day_key: '2026-12-25',
          day_num: '25',
          month_label: 'THÁNG 12',
          short_label: '25–26/12 · Tour Trải nghiệm Lab & VR',
          phase: 'NGÀY 2–3 · TRẢI NGHIỆM THỰC TẾ',
          title: 'Tương tác Robot AI hiện thân, kính VR & Tham quan phòng thí nghiệm ĐH Cần Thơ',
          desc: 'Học sinh, sinh viên trực tiếp điều khiển robot, trải nghiệm VR và khám phá Không gian STEM/STEAM & Chuyển đổi số giáo dục tại CASIC Complex Hub.'
        }
      ],
      article_url: 'chi-tiet-tin-tuc.html?slug=ra-mat-2-khong-gian-trung-bay-casic-complex-hub'
    },
    {
      id: 5,
      slug: 'ra-mat-2-khong-gian-trung-bay-casic-complex-hub',
      title: 'Hội thảo “Chạm công nghệ – Kết nối tương lai” & Ra mắt 2 không gian trưng bày tại CASIC Complex Hub',
      short_title: 'Ra mắt 2 không gian CASIC Complex Hub',
      summary: 'Sáng 04/12/2026, hơn 170 đại biểu tham dự Hội thảo khoa học “Chạm công nghệ – Kết nối tương lai” và Lễ ra mắt Không gian chuyển đổi số trong giáo dục & Không gian trưng bày STEM/STEAM tại CASIC Complex Hub.',
      description: 'Do Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC) tổ chức, ông Vũ Minh Hải – Giám đốc CASIC chủ trì cùng hơn 170 đại biểu từ các sở, ban, ngành, viện – trường, doanh nghiệp và đối tác MAXHUB, Festo, UBTECH, GiGo, Gia Minh. Sự kiện chính thức đưa vào vận hành 02 không gian trải nghiệm công nghệ phục vụ tham quan, học tập và ươm tạo khởi nghiệp tại CASIC Complex Hub.',
      type: 'Hội thảo · Ra mắt không gian',
      mode: 'offline',
      start_at: '2026-12-04T08:00:00+07:00',
      end_at: '2026-12-04T11:30:00+07:00',
      registration_deadline: '2026-12-03T17:00:00+07:00',
      venue_name: 'CASIC Complex Hub, TP. Cần Thơ',
      venue_address: 'Đường Nguyễn Huệ, phường Vị Tân, TP. Cần Thơ',
      venue_note: 'Khu phức hợp Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC Complex Hub).',
      map_url: 'https://www.google.com/maps/search/?api=1&query=Duong+Nguyen+Hue+Vi+Tan+Can+Tho',
      capacity: 170,
      registered_count: 170,
      scale_label: 'Hơn 170 đại biểu',
      scale_note: '02 không gian mới · 03 tham luận',
      is_featured: false,
      cover_image: 'image/events/featured/ra_mat_01.jpg',
      status: 'published',
      organizer: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
      co_organizer: 'Đối tác đồng hành: Gia Minh · MAXHUB Việt Nam · Festo · UBTECH Việt Nam · GiGo Việt Nam',
      support_phone: '02923 824 031',
      support_email: 'casic@cantho.gov.vn',
      tags: ['CASICComplexHub', 'ChamCongNghe', 'STEMSTEAM', 'ChuyenDoiSoGiaoDuc'],
      agenda: [
        {
          day_key: '2026-12-04',
          day_num: '04',
          month_label: 'THÁNG 12',
          short_label: '04/12 · Sáng 08:00–11:30',
          phase: 'SÁNG 04/12/2026 · CASIC COMPLEX HUB',
          title: 'Ra mắt 02 không gian trưng bày & 03 tham luận chuyên đề công nghệ giáo dục',
          desc: 'Ra mắt Không gian chuyển đổi số trong giáo dục và Không gian trưng bày STEM/STEAM; trình bày 03 tham luận từ giảng đường đến thị trường và trải nghiệm thiết bị.'
        }
      ],
      article_url: 'chi-tiet-tin-tuc.html?slug=ra-mat-2-khong-gian-trung-bay-casic-complex-hub'
    },
    {
      id: 6,
      slug: 'mekong-innotech-2026',
      title: 'Mekong Innotech 2026: Không gian hội tụ công nghệ sáng tạo tại Cần Thơ',
      short_title: 'Mekong Innotech 2026',
      summary: 'Không gian hội tụ công nghệ sáng tạo tại Công viên Sông Hậu (22–25/11/2026) với chủ đề “Khát vọng công nghệ Việt”, quy tụ khoảng 50 đơn vị tiêu biểu trình diễn AI hiện thân, công nghệ nông nghiệp xanh và kết nối cung – cầu vùng ĐBSCL.',
      description: 'Diễn ra từ ngày 22 đến 25/11/2026 tại Công viên Sông Hậu, Mekong Innotech 2026 do Sở KH&CN TP. Cần Thơ tổ chức và CASIC phối hợp triển khai đã quy tụ khoảng 50 viện nghiên cứu, trường đại học, tập đoàn công nghệ và doanh nghiệp trình diễn robot AI hiện thân, công nghệ nông nghiệp xanh và kết nối chuyển giao công nghệ.',
      type: 'Triển lãm · Sự kiện',
      mode: 'offline',
      start_at: '2026-11-22T08:00:00+07:00',
      end_at: '2026-11-25T17:30:00+07:00',
      registration_deadline: '2026-11-25T15:00:00+07:00',
      venue_name: 'Công viên Sông Hậu',
      venue_address: 'Công viên Sông Hậu, P. Cái Khế, TP. Cần Thơ',
      venue_note: 'Không gian mở bên bờ sông Hậu, TP. Cần Thơ.',
      map_url: 'https://www.google.com/maps/search/?api=1&query=Cong+vien+Song+Hau+Cai+Khe+Can+Tho',
      capacity: 500,
      registered_count: 500,
      scale_label: 'Khoảng 50 đơn vị',
      scale_note: 'Trưng bày & trình diễn',
      is_featured: false,
      cover_image: 'image/news/articles/f1.png',
      status: 'published',
      organizer: 'Sở KH&CN TP. Cần Thơ',
      co_organizer: 'Phối hợp: Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
      support_phone: '02923 824 031',
      support_email: 'casic@cantho.gov.vn',
      tags: ['MekongInnotech2026', 'AIHienThan', 'NongNghiepXanh', 'SoKHCNCanTho'],
      agenda: [
        {
          day_key: '2026-11-22',
          day_num: '22',
          month_label: 'THÁNG 11',
          short_label: '22–25/11 · Triển lãm',
          phase: '22 – 25/11/2026 · CÔNG VIÊN SÔNG HẬU',
          title: 'Triển lãm Mekong Innotech 2026 & Trình diễn Robot AI hiện thân',
          desc: 'Trưng bày công nghệ của khoảng 50 đơn vị và thu hút đông đảo người dân, học sinh, sinh viên và doanh nghiệp tham quan trải nghiệm.'
        }
      ],
      article_url: 'chi-tiet-tin-tuc.html?slug=mekong-innotech-2026-khong-gian-hoi-tu-cong-nghe-sang-tao-can-tho'
    },
    {
      id: 7,
      slug: 'tech-showcase-mekong-innotech-2026',
      title: 'Tech Showcase đưa công nghệ từ phòng thí nghiệm đến gần hơn với doanh nghiệp',
      short_title: 'Tech Showcase Mekong Innotech',
      summary: 'Chương trình Tech Showcase ngày 23/11/2026 tại sân khấu chính Công viên Sông Hậu quy tụ 15 đơn vị trình diễn trực tiếp (Live Demo) kết hợp bình chọn trực tuyến tại vote.mekonginnotech.vn.',
      description: 'Do Sở Khoa học và Công nghệ TP. Cần Thơ tổ chức và CASIC chủ trì triển khai, Tech Showcase đã kết nối 15 viện nghiên cứu, trường đại học và doanh nghiệp đổi mới sáng tạo trực tiếp vận hành, trình diễn thiết bị và giải pháp công nghệ trên sân khấu chính.',
      type: 'Tech Showcase',
      mode: 'hybrid',
      start_at: '2026-11-23T08:00:00+07:00',
      end_at: '2026-11-23T11:30:00+07:00',
      registration_deadline: '2026-11-22T17:00:00+07:00',
      venue_name: 'Sân khấu chính Công viên Sông Hậu',
      venue_address: 'Công viên Sông Hậu, P. Cái Khế, TP. Cần Thơ',
      venue_note: 'Trực tiếp tại sân khấu chính kết hợp livestream trên Fanpage CASIC & startup247.vn.',
      map_url: 'https://www.google.com/maps/search/?api=1&query=Cong+vien+Song+Hau+Cai+Khe+Can+Tho',
      capacity: 150,
      registered_count: 150,
      scale_label: '15 đơn vị Live Demo',
      scale_note: 'Trực tiếp & Livestream',
      is_featured: false,
      cover_image: 'image/news/featured/f5-10.jpg',
      status: 'published',
      organizer: 'Sở KH&CN TP. Cần Thơ',
      co_organizer: 'Chủ trì triển khai: Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
      support_phone: '02923 824 031',
      support_email: 'casic@cantho.gov.vn',
      tags: ['TechShowcase', 'LiveDemo', 'MekongInnotech2026', 'ThuongMaiHoa'],
      agenda: [
        {
          day_key: '2026-11-23',
          day_num: '23',
          month_label: 'THÁNG 11',
          short_label: '23/11 · 08:00–11:30',
          phase: 'SÁNG 23/11/2026 · SÂN KHẤU CHÍNH',
          title: '15 phiên Live Demo công nghệ & Bình chọn trực tuyến',
          desc: 'Trình diễn trực tiếp các thiết bị, giải pháp ứng dụng công nghệ và trao giấy chứng nhận đơn vị tham gia.'
        }
      ],
      article_url: 'chi-tiet-tin-tuc.html?slug=tech-showcase-dua-cong-nghe-tu-phong-thi-nghiem-den-doanh-nghiep'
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
    // Prefer real server endpoint ONLY when explicitly running on Node backend (port 3000)
    if (isNodeBackendMode()) {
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
    if (window.CASIC_ENABLE_EVENTS_BACKEND === true) return true;
    return window.location.port === '3000';
  }

  function buildEventDetailHref(slug, hash) {
    const cleanSlug = encodeURIComponent(slug || 'castid-2026-khat-vong-tay-do');
    const suffix = hash ? '#' + String(hash).replace(/^#/, '') : '';
    if (isNodeBackendMode()) {
      return '/su-kien/' + cleanSlug + suffix;
    }
    return 'su-kien.html?slug=' + cleanSlug + suffix;
  }

  function buildTicketSuccessHref(slug, ticketCode) {
    const cleanSlug = encodeURIComponent(slug || 'castid-2026-khat-vong-tay-do');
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

  function getAdminEventsOverride() {
    try {
      const raw = localStorage.getItem('casic_admin_db_v1');
      if (!raw) return [];
      const db = JSON.parse(raw);
      return (db && Array.isArray(db.events)) ? db.events : [];
    } catch (_) {
      return [];
    }
  }

  function hydrateWithLocalCounts(events) {
    if (global.CASIC_FRONTEND_EVENTS && typeof global.CASIC_FRONTEND_EVENTS.getMergedEvents === 'function') {
      return global.CASIC_FRONTEND_EVENTS.getMergedEvents(events);
    }
    const localList = getLocalTickets();
    const adminEvents = getAdminEventsOverride();
    const hiddenStatuses = ['hidden', 'inactive', 'archived'];
    const bySlug = {};
    adminEvents.forEach(function (ae) {
      if (ae && ae.slug) bySlug[String(ae.slug).toLowerCase()] = ae;
    });

    const merged = [];
    events.forEach(function (ev) {
      const extra = localList.filter(function (t) { return t.event_slug === ev.slug && t._localOnly; }).length;
      const adm = bySlug[String(ev.slug || '').toLowerCase()];
      if (adm && hiddenStatuses.indexOf(String(adm.status || '').toLowerCase()) !== -1) {
        return;
      }
      const patch = {
        registered_count: (typeof ev.registered_count === 'number' ? ev.registered_count : 0) + extra
      };
      if (adm) {
        if (adm.imageMediaKey) {
          patch.cover_media_key = adm.imageMediaKey;
        }
        if (adm.image && String(adm.image).indexOf('idb:') !== 0) {
          patch.cover_image = adm.image;
        }
        if (adm.title) patch.title = adm.title;
        if (adm.location) patch.venue_name = adm.location;
        if (adm.capacity) patch.capacity = adm.capacity;
        if (adm.shortDescription) {
          patch.summary = adm.shortDescription;
        } else if (adm.description) {
          patch.summary = adm.description;
        }
        if (Array.isArray(adm.scheduleDays)) patch.scheduleDays = adm.scheduleDays;
      }
      merged.push(Object.assign({}, ev, patch));
    });

    const existingSlugs = new Set(merged.map(function (e) { return String(e.slug || '').toLowerCase(); }));
    adminEvents.forEach(function (ae, idx) {
      if (!ae || !ae.slug || hiddenStatuses.indexOf(String(ae.status || '').toLowerCase()) !== -1) return;
      const sl = String(ae.slug).toLowerCase();
      if (existingSlugs.has(sl)) return;
      existingSlugs.add(sl);
      const startTime = String(ae.startTime || '08:00');
      const endTime = String(ae.endTime || '11:30');
      const isoStart = (ae.date || '2026-12-20') + 'T' + startTime + ':00+07:00';
      const isoEnd = ((ae.endDate || ae.date) || '2026-12-20') + 'T' + endTime + ':00+07:00';
      merged.unshift({
        id: ae.id || (1000 + idx),
        slug: ae.slug,
        title: ae.title,
        short_title: ae.title,
        summary: ae.shortDescription || ae.description || 'Sự kiện chuyên đề thuộc hệ sinh thái đổi mới sáng tạo CASIC TP. Cần Thơ.',
        description: ae.description || 'Sự kiện thuộc hệ sinh thái khởi nghiệp và đổi mới sáng tạo CASIC TP. Cần Thơ.',
        type: ae.category || 'Sự kiện CASIC',
        mode: 'offline',
        start_at: isoStart,
        end_at: isoEnd,
        registration_deadline: isoEnd,
        venue_name: ae.location || 'CASIC TP. Cần Thơ',
        venue_address: ae.location || 'TP. Cần Thơ',
        capacity: ae.capacity || 100,
        registered_count: 0,
        is_featured: typeof ae.isFeatured === 'boolean' ? ae.isFeatured : true,
        cover_image: (ae.image && String(ae.image).indexOf('idb:') !== 0) ? ae.image : 'image/hubs/05-casic-complex.png',
        cover_media_key: ae.imageMediaKey || (String(ae.image || '').indexOf('idb:') === 0 ? ae.image : ''),
        status: 'published',
        organizer: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
        support_phone: '02923 824 031',
        support_email: 'casic@cantho.gov.vn',
        tags: ['CASIC', 'ĐMST'],
        scheduleDays: Array.isArray(ae.scheduleDays) ? ae.scheduleDays : [],
        agenda: []
      });
    });

    return merged;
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
            const targetSlug = String(slug || '').trim().toLowerCase();
            const adminEvent = getAdminEventsOverride().find(function (ae) {
              return ae && String(ae.slug || '').trim().toLowerCase() === targetSlug;
            });
            if (adminEvent) {
              data.event.summary = adminEvent.shortDescription || adminEvent.description || data.event.summary;
              data.event.description = adminEvent.description || data.event.description;
              data.event.cover_image = (adminEvent.image && String(adminEvent.image).indexOf('idb:') !== 0)
                ? adminEvent.image
                : data.event.cover_image;
              data.event.cover_media_key = adminEvent.imageMediaKey || data.event.cover_media_key;
              data.event.scheduleDays = Array.isArray(adminEvent.scheduleDays) ? adminEvent.scheduleDays : [];
              data.event.venue_name = adminEvent.location || data.event.venue_name;
              data.event.capacity = adminEvent.capacity || data.event.capacity;
            }
            return { event: data.event, related: data.related || [] };
          }
        }
      } catch (_) {}
    }
    const list = hydrateWithLocalCounts(SEED_EVENTS).filter(function (e) { return e.status === 'published'; });
    const targetSlug = String(slug || '').trim().toLowerCase();
    const found = targetSlug
      ? (list.find(function (e) { return String(e.slug || '').toLowerCase() === targetSlug || String(e.id || '').toLowerCase() === targetSlug; }) || null)
      : (list[0] || null);
    if (!found) {
      return { event: null, related: list.slice(0, 3) };
    }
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
