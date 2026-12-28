/* ==========================================================================
   CASIC.VN — Shared Notification Data Store & API-Ready Service
   File: js/notifications-data.js
   - 06 Official Categories with dedicated SVG icons, accent colors & filters
   - Authentic announcements grounded in verified CASIC.VN portal publications
     (Demo attachments & local read-state clearly labeled for UI testing)
   - Per-user read-state storage (authenticated userId or browser guest fallback)
   - Cross-tab storage sync + REST API / Backend drop-in adapter
   ========================================================================== */

(function () {
  'use strict';

  if (window.CASIC_NOTIFICATIONS_API) return;

  const CATEGORIES = [
    {
      key: 'casic',
      label: 'Thông báo từ CASIC',
      shortLabel: 'Từ CASIC',
      color: '#0B2A4A',
      softBg: '#FFF4DF',
      border: '#EED096',
      accent: '#9A5B06',
      icon:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/>' +
        '<path d="M13.73 21a2 2 0 0 1-3.46 0"/>' +
        '</svg>'
    },
    {
      key: 'tin-tuc',
      label: 'Tin tức và hoạt động',
      shortLabel: 'Tin tức',
      color: '#0B2A4A',
      softBg: '#F1F5F9',
      border: '#CBD5E1',
      accent: '#0B2A4A',
      icon:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/>' +
        '<path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/>' +
        '</svg>'
    },
    {
      key: 'su-kien',
      label: 'Sự kiện',
      shortLabel: 'Sự kiện',
      color: '#9A5B06',
      softBg: '#FFF3D6',
      border: '#F2C97D',
      accent: '#C97A0A',
      icon:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="3" y="4" width="18" height="18" rx="2"/>' +
        '<line x1="16" y1="2" x2="16" y2="6"/>' +
        '<line x1="8" y1="2" x2="8" y2="6"/>' +
        '<line x1="3" y1="10" x2="21" y2="10"/>' +
        '</svg>'
    },
    {
      key: 'cong-nghe',
      label: 'Công nghệ và đổi mới sáng tạo',
      shortLabel: 'Công nghệ',
      color: '#1E3A5F',
      softBg: '#FAF4E6',
      border: '#E6D3A7',
      accent: '#8B5E12',
      icon:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="4" y="4" width="16" height="16" rx="2"/>' +
        '<rect x="9" y="9" width="6" height="6"/>' +
        '<path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/>' +
        '</svg>'
    },
    {
      key: 'lich-hen',
      label: 'Lịch hẹn và tư vấn',
      shortLabel: 'Lịch hẹn',
      color: '#0B2A4A',
      softBg: '#EFF6FF',
      border: '#BFDBFE',
      accent: '#0B2A4A',
      icon:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="3" y="4" width="18" height="18" rx="2"/>' +
        '<line x1="16" y1="2" x2="16" y2="6"/>' +
        '<line x1="8" y1="2" x2="8" y2="6"/>' +
        '<line x1="3" y1="10" x2="21" y2="10"/>' +
        '<path d="m9 16 2 2 4-4"/>' +
        '</svg>'
    }
  ];

  // Backward-compatible alias mapping for legacy category keys
  const LEGACY_CATEGORY_MAP = {
    'doi-tac': 'tin-tuc',
    'co-so': 'tin-tuc',
    'thanh-tuu': 'tin-tuc'
  };

  function normalizeCategoryKey(key) {
    if (!key) return 'casic';
    return LEGACY_CATEGORY_MAP[key] || key;
  }

  // Initial notifications curated strictly from verified publications on CASIC.VN
  // (No fabricated events or partnerships; attachment samples are explicitly labeled as UI test demos)
  const INITIAL_NOTIFICATIONS = [
    {
      id: 'ntf-01',
      slug: 'tech-showcase-mekong-innotech-2026',
      category: 'su-kien',
      featured: true,
      defaultUnread: true,
      title: 'Tech Showcase đưa công nghệ từ phòng thí nghiệm đến gần hơn với doanh nghiệp',
      summary:
        'Chương trình Tech Showcase – Trình diễn, giới thiệu công nghệ trong khuôn khổ Mekong Innotech 2026 tại Công viên Sông Hậu quy tụ 15 đơn vị trình diễn trực tiếp và kết nối cung – cầu công nghệ.',
      publishedAt: '2026-11-23T08:30:00+07:00',
      displayDate: '23/11/2026',
      displayTime: '08:30',
      eventTime: '22 – 25/11/2026',
      period: 'q4-2026',
      location: 'Sân khấu chính Công viên Sông Hậu, P. Cái Khế, TP. Cần Thơ',
      sourceLabel: 'Sở KH&CN TP. Cần Thơ • CASIC',
      sourceUrl: 'http://casic.vn/news/news-detail-F5.html',
      relatedArticleUrl: 'tintuc/chi-tiet/tech-showcase-dua-cong-nghe-tu-phong-thi-nghiem-den-doanh-nghiep.html',
      image: 'image/news/featured/f5-10.jpg',
      imageCaption: 'Các đơn vị và đại biểu tại chương trình Tech Showcase – Mekong Innotech 2026.',
      content: [
        'Trong khuôn khổ Triển lãm Công nghệ sáng tạo – Mekong Innotech 2026 diễn ra từ ngày 22 đến ngày 25/11/2026 tại Công viên Sông Hậu (phường Cái Khế, TP. Cần Thơ), chương trình “Tech Showcase – Trình diễn, giới thiệu công nghệ” là điểm nhấn chuyên môn kết nối trực tiếp giữa các viện nghiên cứu, trường đại học với cộng đồng doanh nghiệp.',
        'Chương trình do Sở Khoa học và Công nghệ TP. Cần Thơ tổ chức, Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC) chủ trì triển khai theo hình thức trình diễn trực tiếp (Live Demo) trên sân khấu và phát sóng trực tuyến trên fanpage CASIC cùng website startup247.vn.',
        '15 đơn vị tiêu biểu đã trực tiếp vận hành thiết bị, mô hình và giải pháp công nghệ, tập trung vào khả năng ứng dụng thực tiễn, chuyển giao và thương mại hóa sản phẩm phục vụ sản xuất kinh doanh vùng Đồng bằng sông Cửu Long.'
      ],
      highlights: [
        '15 đơn vị viện, trường, doanh nghiệp tham gia trình diễn Live Demo trực tiếp trên sân khấu.',
        'Phát sóng trực tuyến song song trên Fanpage CASIC và website startup247.vn.',
        'Kết nối cung – cầu công nghệ và bình chọn giải pháp sáng tạo được yêu thích.'
      ],
      gallery: [
        { src: 'image/news/articles/f5-2.jpg', caption: 'Đơn vị giới thiệu giải pháp ứng dụng nông sản tại Tech Showcase.' },
        { src: 'image/news/articles/f5-3.jpg', caption: 'Phần trình bày giải pháp công nghệ nông nghiệp thông minh UAV.' },
        { src: 'image/news/articles/f5-4.jpg', caption: 'Đại biểu trình diễn sản phẩm công nghệ trên sân khấu chính.' },
        { src: 'image/news/articles/f5-5.jpg', caption: 'Giới thiệu sản phẩm OCOP và đổi mới sáng tạo địa phương.' }
      ],
      attachments: [
        {
          name: 'Thong-tin-chuong-trinh-Tech-Showcase-Mekong-Innotech-2026.txt',
          label: 'Tóm tắt chương trình Tech Showcase 2026 (Bản demo kiểm thử)',
          type: 'TXT',
          size: '4.2 KB',
          isDemo: true
        },
        {
          name: 'Bai-viet-goc-CASIC-Tech-Showcase.html',
          label: 'Đọc bài viết đầy đủ trên mục Tin tức CASIC',
          type: 'WEB',
          size: 'Bài viết chi tiết',
          url: 'tintuc/chi-tiet/tech-showcase-dua-cong-nghe-tu-phong-thi-nghiem-den-doanh-nghiep.html',
          isDemo: false
        }
      ]
    },
    {
      id: 'ntf-02',
      slug: 'ai-hien-than-mekong-innotech-2026',
      category: 'cong-nghe',
      featured: false,
      defaultUnread: true,
      title: 'AI hiện thân “đổ bộ” Mekong Innotech 2026: Điểm nhấn công nghệ bên bờ sông Hậu',
      summary:
        'Các màn trình diễn robot AI hiện thân cao 1,32 m với 23–43 khớp tự do kết hợp màn hình LED tạo nên không gian trải nghiệm công nghệ tương tác nổi bật tại Mekong Innotech 2026.',
      publishedAt: '2026-11-22T15:10:00+07:00',
      displayDate: '22/11/2026',
      displayTime: '15:10',
      period: 'q4-2026',
      location: 'Công viên Sông Hậu, P. Cái Khế, TP. Cần Thơ',
      sourceLabel: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
      sourceUrl: 'http://casic.vn/news/news-detail-F3.html',
      relatedArticleUrl: 'tintuc/chi-tiet/ai-hien-than-do-bo-mekong-innotech-2026-ben-bo-song-hau.html',
      image: 'image/news/featured/f3-1.jpg',
      imageCaption: 'Trình diễn robot hình người AI hiện thân tại không gian Triển lãm Mekong Innotech 2026.',
      content: [
        'Trong khuôn khổ Triển lãm Công nghệ sáng tạo Mekong Innotech 2026 (22–25/11/2026), chuỗi hoạt động trình diễn trí tuệ nhân tạo hiện thân (Embodied AI) kết hợp robot hình người đã mang tới trải nghiệm công nghệ sinh động cho người dân, sinh viên và doanh nghiệp tại TP. Cần Thơ.',
        'Các mẫu robot hình người chiều cao 1,32 m với hệ thống 23–43 bậc tự do thực hiện tương tác sân khấu linh hoạt cùng hệ thống trình chiếu LED hiện đại, minh họa trực quan tiềm năng ứng dụng robot và tự động hóa trong đời sống, giáo dục STEM và dịch vụ.',
        'Hoạt động góp phần lan tỏa tinh thần “Khát vọng công nghệ Việt”, khơi gợi cảm hứng nghiên cứu và tiếp cận công nghệ lõi thế hệ mới cho hệ sinh thái đổi mới sáng tạo vùng Đồng bằng sông Cửu Long.'
      ],
      highlights: [
        'Trình diễn trực tiếp robot hình người AI hiện thân cao 1,32 m với 23–43 khớp tự do.',
        'Kết hợp giao lưu tương tác STEM/STEAM dành cho học sinh, sinh viên và cộng đồng công nghệ.'
      ],
      gallery: [
        { src: 'image/news/featured/f3-1.jpg', caption: 'Robot hình người AI hiện thân trình diễn tại sự kiện.' },
        { src: 'image/news/featured/f4-1.jpg', caption: 'Đông đảo đại biểu và khách tham quan trải nghiệm triển lãm.' }
      ],
      attachments: [
        {
          name: 'Thong-tin-AI-Hien-Than-Mekong-Innotech-2026.txt',
          label: 'Tài liệu tóm tắt chuyên đề AI hiện thân (Bản demo kiểm thử)',
          type: 'TXT',
          size: '3.6 KB',
          isDemo: true
        }
      ]
    },
    {
      id: 'ntf-03',
      slug: 'khong-gian-trien-lam-mekong-innotech-2026',
      category: 'su-kien',
      featured: false,
      defaultUnread: true,
      title: 'Không gian Triển lãm Mekong Innotech 2026 thu hút đông đảo khách tham quan trải nghiệm',
      summary:
        'Từ ngày 22 đến 25/11/2026 tại Công viên Sông Hậu, Mekong Innotech 2026 mở cửa tự do đón người dân, sinh viên, chuyên gia và doanh nghiệp tham quan các khu trình diễn công nghệ số và nông nghiệp xanh.',
      publishedAt: '2026-11-22T09:00:00+07:00',
      displayDate: '22/11/2026',
      displayTime: '09:00',
      eventTime: '22 – 25/11/2026',
      period: 'q4-2026',
      location: 'Công viên Sông Hậu, P. Cái Khế, TP. Cần Thơ',
      sourceLabel: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
      sourceUrl: 'http://casic.vn/news/news-detail-F4.html',
      relatedArticleUrl: 'tintuc/chi-tiet/khong-gian-trien-lam-mekong-innotech-2026-thu-hut-khach-tham-quan.html',
      image: 'image/news/featured/f4-1.jpg',
      imageCaption: 'Khách tham quan và đại biểu khảo sát các gian hàng công nghệ tại Mekong Innotech 2026.',
      content: [
        'Mekong Innotech 2026 quy tụ khoảng 50 đơn vị tiêu biểu đến từ các viện nghiên cứu, trường đại học, doanh nghiệp công nghệ và startup đổi mới sáng tạo, giới thiệu các giải pháp công nghệ số, UAV nông nghiệp, thực tế ảo VR/360 và nông nghiệp xanh bền vững.',
        'Các phân khu trưng bày được thiết kế theo hướng mở, tăng cường tương tác thực tế giúp doanh nghiệp, hợp tác xã và giới trẻ trực tiếp trải nghiệm thiết bị và trao đổi nhu cầu chuyển giao với chuyên gia.',
        'Trung tâm CASIC đóng vai trò cầu nối điều phối thông tin, hỗ trợ kết nối giữa các đơn vị trưng bày với doanh nghiệp và tổ chức quan tâm trong suốt thời gian diễn ra triển lãm.'
      ],
      highlights: [
        'Quy tụ khoảng 50 đơn vị trưng bày công nghệ số, AI, UAV và giải pháp nông nghiệp xanh.',
        'Diễn ra liên tục từ 22/11 đến 25/11/2026 tại Công viên Sông Hậu, TP. Cần Thơ.'
      ],
      gallery: [
        { src: 'image/news/featured/f4-1.jpg', caption: 'Toàn cảnh tham quan khu vực trưng bày Mekong Innotech 2026.' },
        { src: 'image/news/featured/f5-10.jpg', caption: 'Hoạt động sân khấu kết nối công nghệ trong khuôn khổ triển lãm.' }
      ],
      attachments: [
        {
          name: 'Huong-dan-tham-quan-Mekong-Innotech-2026.txt',
          label: 'Thông tin hướng dẫn tham quan Mekong Innotech 2026 (Bản demo kiểm thử)',
          type: 'TXT',
          size: '3.1 KB',
          isDemo: true
        }
      ]
    },
    {
      id: 'ntf-04',
      slug: 'tiep-nhan-phong-thi-nghiem-luong-tu-ao-vqlab',
      category: 'cong-nghe',
      featured: false,
      defaultUnread: true,
      title: 'Cần Thơ tiếp nhận Phòng thí nghiệm Lượng tử ảo VQLab phục vụ đào tạo & nghiên cứu',
      summary:
        'Sở KH&CN TP. Cần Thơ tổ chức Lễ tiếp nhận bản quyền khai thác Phòng thí nghiệm Lượng tử ảo VQLab do DataQ trao tặng, tạo nền tảng tiếp cận công nghệ lượng tử cho vùng ĐBSCL.',
      publishedAt: '2026-10-30T10:15:00+07:00',
      displayDate: '30/10/2026',
      displayTime: '10:15',
      period: 'q4-2026',
      location: 'Sở Khoa học và Công nghệ TP. Cần Thơ',
      sourceLabel: 'Sở Khoa học và Công nghệ TP. Cần Thơ',
      sourceUrl: 'http://casic.vn/news/news-detail-VQLab_02.html',
      relatedArticleUrl: 'tintuc/chi-tiet/can-tho-tiep-nhan-phong-thi-nghiem-luong-tu-ao-vqlab-cong-nghe-tuong-lai.html',
      image: 'image/news/articles/vqlab-04.png',
      imageCaption: 'Lễ tiếp nhận bản quyền khai thác Phòng thí nghiệm Lượng tử ảo VQLab tại TP. Cần Thơ.',
      content: [
        'Sáng ngày 30/10/2026, Sở Khoa học và Công nghệ TP. Cần Thơ đã tổ chức Lễ tiếp nhận bản quyền khai thác Phòng thí nghiệm Lượng tử ảo VQLab do DataQ trao tặng.',
        'VQLab cung cấp môi trường mô phỏng và thực hành trực quan cho nghiên cứu viên, giảng viên và sinh viên tiếp cận điện toán lượng tử, góp phần chuẩn bị nguồn nhân lực công nghệ cao theo định hướng Nghị quyết 57-NQ/TW.',
        'Trong thời gian tới, nền tảng được định hướng phối hợp triển khai cùng các trường đại học, viện nghiên cứu và mạng lưới đổi mới sáng tạo trên địa bàn thành phố Cần Thơ.'
      ],
      highlights: [
        'Mở rộng tiếp cận hạ tầng mô phỏng lượng tử ảo phục vụ đào tạo và nghiên cứu khoa học.',
        'Góp phần phát triển nguồn nhân lực công nghệ cao cho TP. Cần Thơ và khu vực ĐBSCL.'
      ],
      gallery: [
        { src: 'image/news/articles/vqlab-04.png', caption: 'Đại biểu dự Lễ tiếp nhận Phòng thí nghiệm Lượng tử ảo VQLab.' },
        { src: 'image/news/articles/vqlab-03.png', caption: 'Giới thiệu nền tảng mô phỏng Phòng thí nghiệm Lượng tử ảo VQLab.' },
        { src: 'image/news/articles/backdrop-vblab-tiep-nhan.jpg', caption: 'Không gian tổ chức Lễ tiếp nhận bản quyền khai thác VQLab.' }
      ],
      attachments: [
        {
          name: 'Thong-tin-VQLab-Can-Tho.txt',
          label: 'Giới thiệu tổng quan nền tảng VQLab (Bản demo kiểm thử)',
          type: 'TXT',
          size: '3.4 KB',
          isDemo: true
        }
      ]
    },
    {
      id: 'ntf-05',
      slug: 'dao-tao-quan-ly-khai-thac-tai-san-tri-tue',
      category: 'casic',
      featured: false,
      defaultUnread: true,
      title: 'Thông báo chương trình đào tạo quản lý và khai thác tài sản trí tuệ cho doanh nghiệp',
      summary:
        'CASIC triển khai chuỗi khóa đào tạo chuyên sâu về xác lập, bảo vệ và thương mại hóa tài sản trí tuệ cho doanh nghiệp, hợp tác xã tại CASIC Services Hub và CASIC Local Hub.',
      publishedAt: '2026-10-09T08:00:00+07:00',
      displayDate: '09/10/2026',
      displayTime: '08:00',
      period: 'q4-2026',
      location: 'CASIC Services Hub & CASIC Local Hub, TP. Cần Thơ',
      sourceLabel: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
      sourceUrl: 'http://casic.vn/news/news-detail-daotao_shtt_217.html',
      relatedArticleUrl: 'tintuc/chi-tiet/dong-hanh-cung-doanh-nghiep-xac-lap-bao-ve-khai-thac-tai-san-tri-tue.html',
      image: 'image/news/articles/bk01-dt-shtt.jpg',
      imageCaption: 'Chương trình đào tạo quản lý và khai thác tài sản trí tuệ cho doanh nghiệp tại Cần Thơ.',
      content: [
        'Nhằm đồng hành cùng doanh nghiệp và hợp tác xã nâng cao năng lực quản trị tài sản trí tuệ, Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC) tổ chức chuỗi chương trình đào tạo chuyên sâu về sở hữu trí tuệ tại hệ thống cơ sở trực thuộc.',
        'Nội dung chương trình tập trung hướng dẫn quy trình đăng ký xác lập quyền nhãn hiệu, sáng chế, kiểu dáng công nghiệp, chiến lược bảo vệ tài sản trí tuệ trên thị trường số và khai thác thương mại hóa kết quả nghiên cứu.',
        'Doanh nghiệp có nhu cầu đăng ký tham gia các đợt tập huấn tiếp theo hoặc nhận tư vấn chuyên môn về sở hữu trí tuệ có thể liên hệ trực tiếp bộ phận hỗ trợ của CASIC.'
      ],
      highlights: [
        'Tổ chức trực tiếp tại CASIC Services Hub (Vị Tân) và CASIC Local Hub (Phú Lợi).',
        'Hỗ trợ thực hành xác lập quyền, bảo vệ nhãn hiệu và khai thác thương mại hóa tài sản trí tuệ.'
      ],
      gallery: [
        { src: 'image/news/articles/bk01-dt-shtt.jpg', caption: 'Backdrop Chương trình đào tạo quản lý và khai thác tài sản trí tuệ.' },
        { src: 'image/news/articles/bk02-dt-shtt.jpg', caption: 'Hoạt động trao đổi chuyên môn cùng chuyên gia sở hữu trí tuệ.' },
        { src: 'image/news/articles/ctdt-dn-shtt-hocvien1.jpg', caption: 'Học viên đại diện doanh nghiệp thảo luận tình huống thực tiễn.' }
      ],
      attachments: [
        {
          name: 'De-cuong-dao-tao-tai-san-tri-tue-CASIC.txt',
          label: 'Khung nội dung khóa đào tạo Sở hữu trí tuệ (Bản demo kiểm thử)',
          type: 'TXT',
          size: '3.8 KB',
          isDemo: true
        }
      ]
    },
    {
      id: 'ntf-06',
      slug: 'trien-khai-7-noi-dung-hop-tac-ct-group',
      category: 'doi-tac',
      featured: false,
      defaultUnread: false,
      title: 'Cần Thơ thúc đẩy triển khai 7 nội dung hợp tác với Tập đoàn CT Group',
      summary:
        'Sở Khoa học và Công nghệ TP. Cần Thơ tổ chức buổi làm việc với Tập đoàn CT Group nhằm cụ thể hóa 7 nhóm nội dung hợp tác về công nghệ số, đổi mới sáng tạo và phát triển xanh.',
      publishedAt: '2026-08-18T14:30:00+07:00',
      displayDate: '18/08/2026',
      displayTime: '14:30',
      period: 'q3-2026',
      location: 'TP. Cần Thơ',
      sourceLabel: 'CASIC TP. Cần Thơ',
      sourceUrl: 'http://casic.vn/news/news-detail-hop-tac-CAST-CT-CTGroup.html',
      relatedArticleUrl: 'tintuc/chi-tiet/can-tho-thuc-day-trien-khai-7-noi-dung-hop-tac-voi-tap-doan-ct-group.html',
      image: 'image/news/articles/skhcn-lam-viec-voi-ct-group-3.jpg',
      imageCaption: 'Buổi làm việc cụ thể hóa 7 nhóm nội dung hợp tác giữa Sở KH&CN TP. Cần Thơ và Tập đoàn CT Group.',
      content: [
        'Ngày 18/08/2026, Sở Khoa học và Công nghệ TP. Cần Thơ phối hợp cùng CASIC tổ chức buổi làm việc chuyên sâu với đại diện Tập đoàn CT Group nhằm rà soát và thúc đẩy triển khai 7 nhóm nội dung hợp tác trọng tâm.',
        'Các nội dung trao đổi tập trung vào phát triển không gian đổi mới sáng tạo, khu công nghệ số tập trung, tín chỉ carbon, ứng dụng công nghệ cao và kết nối nguồn lực chuyên gia đồng hành cùng doanh nghiệp địa phương.',
        'Hai bên thống nhất cơ chế đầu mối phối hợp định kỳ nhằm bảo đảm tiến độ triển khai các chương trình hợp tác đã được công bố.'
      ],
      highlights: [
        'Cụ thể hóa 7 nhóm nội dung phối hợp trong lĩnh vực công nghệ số, ĐMST và tín chỉ carbon.',
        'Thiết lập đầu mối phối hợp kỹ thuật giữa Sở KH&CN, CASIC và đối tác.'
      ],
      gallery: [
        { src: 'image/news/articles/skhcn-lam-viec-voi-ct-group-3.jpg', caption: 'Quang cảnh buổi làm việc thúc đẩy các nội dung hợp tác.' },
        { src: 'image/news/articles/ct-ct-group-2.jpg', caption: 'Đại diện hai bên trao đổi định hướng triển khai thực tiễn.' }
      ],
      attachments: [
        {
          name: 'Tom-tat-7-noi-dung-phoi-hop-CT-Group.txt',
          label: 'Thông tin tóm tắt 7 nội dung phối hợp (Bản demo kiểm thử)',
          type: 'TXT',
          size: '3.2 KB',
          isDemo: true
        }
      ]
    },
    {
      id: 'ntf-07',
      slug: 'ky-ket-hop-tac-chien-luoc-ct-group',
      category: 'doi-tac',
      featured: false,
      defaultUnread: false,
      title: 'Cần Thơ ký kết hợp tác chiến lược với CT Group thúc đẩy KH&CN, ĐMST và Chuyển đổi số',
      summary:
        'Tại UBND TP. Cần Thơ đã diễn ra Lễ ký kết Biên bản ghi nhớ hợp tác chiến lược giữa UBND TP. Cần Thơ và Tập đoàn CT Group hướng tới phát triển hệ sinh thái khoa học công nghệ bền vững.',
      publishedAt: '2026-08-06T09:30:00+07:00',
      displayDate: '06/08/2026',
      displayTime: '09:30',
      period: 'q3-2026',
      location: 'UBND TP. Cần Thơ',
      sourceLabel: 'UBND TP. Cần Thơ / CASIC',
      sourceUrl: 'http://casic.vn/news/news-detail-hop-tac-CT-CTGroup.html',
      relatedArticleUrl: 'tintuc/chi-tiet/can-tho-ky-ket-hop-tac-chien-luoc-voi-ct-group-thuc-day-khcn-dmst-cds.html',
      image: 'image/news/articles/ct-ct-group-1.jpg',
      imageCaption: 'Lễ ký kết Biên bản ghi nhớ hợp tác chiến lược giữa UBND TP. Cần Thơ và Tập đoàn CT Group.',
      content: [
        'Sáng ngày 06/08/2026, tại Ủy ban nhân dân TP. Cần Thơ, Lễ ký kết Biên bản ghi nhớ hợp tác chiến lược giữa UBND TP. Cần Thơ và Tập đoàn CT Group đã được tổ chức với sự tham dự của lãnh đạo thành phố, các sở ngành và đơn vị chuyên môn.',
        'Thỏa thuận tập trung đẩy mạnh các hoạt động nghiên cứu, ứng dụng khoa học công nghệ, chuyển đổi số và mở rộng mạng lưới hỗ trợ đổi mới sáng tạo gắn với thực hiện Nghị quyết 57-NQ/TW trên địa bàn thành phố.',
        'CASIC tham gia phối hợp kết nối chuyên môn và hỗ trợ triển khai các chương trình thực chất thuộc phạm vi chức năng, nhiệm vụ được giao.'
      ],
      highlights: [
        'Ký kết Biên bản ghi nhớ hợp tác chiến lược ngày 06/08/2026 tại UBND TP. Cần Thơ.',
        'Mở rộng hợp tác công – tư về chuyển đổi số, công nghệ cao và đổi mới sáng tạo.'
      ],
      gallery: [
        { src: 'image/news/articles/ct-ct-group-1.jpg', caption: 'Nghi thức ký kết Biên bản ghi nhớ hợp tác chiến lược.' },
        { src: 'image/news/articles/ct-ct-group-3.jpg', caption: 'Đại biểu dự lễ ký kết tại UBND TP. Cần Thơ.' },
        { src: 'image/news/articles/ct-ct-group-4.jpg', caption: 'Trao đổi giữa lãnh đạo TP. Cần Thơ và đại diện đối tác.' }
      ],
      attachments: [
        {
          name: 'Thong-cao-ky-ket-hop-tac-chien-luoc-06-08-2026.txt',
          label: 'Tóm tắt thông tin lễ ký kết 06/08/2026 (Bản demo kiểm thử)',
          type: 'TXT',
          size: '3.5 KB',
          isDemo: true
        }
      ]
    },
    {
      id: 'ntf-08',
      slug: 'hoi-thao-nang-cao-chi-so-doi-moi-sang-tao-pii',
      category: 'casic',
      featured: false,
      defaultUnread: false,
      title: 'Thông báo chuyên đề: Giải pháp thúc đẩy nâng cao Chỉ số đổi mới sáng tạo (PII) TP. Cần Thơ',
      summary:
        'Bộ KH&CN phối hợp UBND TP. Cần Thơ tổ chức Hội thảo khoa học phân tích các trụ cột và giải pháp nâng cao Chỉ số đổi mới sáng tạo cấp địa phương (PII) cho TP. Cần Thơ.',
      publishedAt: '2026-07-27T13:30:00+07:00',
      displayDate: '27/07/2026',
      displayTime: '13:30',
      period: 'q3-2026',
      location: 'Charmant Suites Can Tho, 45 Ngô Quyền, P. Ninh Kiều',
      sourceLabel: 'Sở KH&CN TP. Cần Thơ',
      sourceUrl: 'http://casic.vn/news/news-detail-ht-pii.html',
      relatedArticleUrl: 'tintuc/chi-tiet/giai-phap-thuc-day-nang-cao-chi-so-doi-moi-sang-tao-pii-can-tho.html',
      image: 'image/news/articles/270726-ht-pii-mr-khoi.jpg',
      imageCaption: 'Hội thảo khoa học Giải pháp thúc đẩy nâng cao Chỉ số đổi mới sáng tạo TP. Cần Thơ (PII).',
      content: [
        'Chiều ngày 27/07/2026, Bộ Khoa học và Công nghệ phối hợp với Ủy ban nhân dân TP. Cần Thơ tổ chức Hội thảo khoa học “Giải pháp thúc đẩy nâng cao Chỉ số đổi mới sáng tạo thành phố Cần Thơ”.',
        'Các báo cáo tham luận đi sâu phân tích thực trạng từng nhóm chỉ số thành phần của PII, chỉ rõ thế mạnh vùng Đồng bằng sông Cửu Long và đề xuất nhóm giải pháp cải thiện hiệu quả đầu ra khoa học công nghệ, khởi nghiệp sáng tạo và chuyển đổi số doanh nghiệp.',
        'Kết quả hội thảo là căn cứ quan trọng để các cơ quan quản lý, viện trường và CASIC xây dựng kế hoạch hành động đồng bộ nâng cao năng lực cạnh tranh đổi mới sáng tạo của thành phố.'
      ],
      highlights: [
        'Phân tích chuyên sâu các nhóm trụ cột Chỉ số đổi mới sáng tạo cấp địa phương (PII).',
        'Đề xuất lộ trình phối hợp giữa cơ quan quản lý, viện trường và cộng đồng doanh nghiệp.'
      ],
      gallery: [
        { src: 'image/news/articles/270726-ht-pii-mr-khoi.jpg', caption: 'Đại biểu phát biểu định hướng tại Hội thảo khoa học PII.' },
        { src: 'image/news/articles/270726-ht-pii-tc.jpg', caption: 'Toàn cảnh Hội thảo khoa học nâng cao Chỉ số PII TP. Cần Thơ.' },
        { src: 'image/news/articles/270726-ht-pii-tc-2.jpg', caption: 'Phiên thảo luận chuyên môn giữa các chuyên gia và sở ngành.' }
      ],
      attachments: [
        {
          name: 'Tom-tat-chuyen-de-PII-Can-Tho-2026.txt',
          label: 'Tài liệu tóm tắt chuyên đề PII Cần Thơ (Bản demo kiểm thử)',
          type: 'TXT',
          size: '4.0 KB',
          isDemo: true
        }
      ]
    },
    {
      id: 'ntf-09',
      slug: 'thanh-lap-hoi-dong-tu-van-he-sinh-thai-dmst',
      category: 'thanh-tuu',
      featured: false,
      defaultUnread: false,
      title: 'Công bố thành lập Hội đồng tư vấn Hệ sinh thái ĐMST và Tiêu chí công nhận Trung tâm ĐMST',
      summary:
        'UBND TP. Cần Thơ tổ chức Lễ công bố thành lập Hội đồng tư vấn Hệ sinh thái đổi mới sáng tạo, khởi nghiệp sáng tạo và ban hành Tiêu chí công nhận Trung tâm Đổi mới sáng tạo.',
      publishedAt: '2026-07-01T10:00:00+07:00',
      displayDate: '01/07/2026',
      displayTime: '10:00',
      period: 'q3-2026',
      location: 'UBND TP. Cần Thơ',
      sourceLabel: 'UBND TP. Cần Thơ',
      sourceUrl: 'http://casic.vn/news/news-detail-qr-thanh-lap-hd-tieu-chi.html',
      relatedArticleUrl: 'tintuc/chi-tiet/can-tho-cong-bo-thanh-lap-hoi-dong-tu-van-he-sinh-thai-dmst-va-tieu-chi-cong-nhan.html',
      image: 'image/news/articles/cong-bo-qd-01-01-07-2026.jpg',
      imageCaption: 'Lễ công bố Quyết định thành lập Hội đồng tư vấn Hệ sinh thái ĐMST TP. Cần Thơ ngày 01/07/2026.',
      content: [
        'Ngày 01/07/2026, UBND TP. Cần Thơ long trọng tổ chức Lễ công bố thành lập Hội đồng tư vấn Hệ sinh thái đổi mới sáng tạo, khởi nghiệp sáng tạo TP. Cần Thơ và ban hành Tiêu chí công nhận Trung tâm Đổi mới sáng tạo.',
        'Đây là dấu mốc thể chế quan trọng tạo khung chuẩn hóa hoạt động kết nối giữa cơ quan quản lý nhà nước, viện nghiên cứu, trường đại học, quỹ đầu tư và doanh nghiệp khởi nghiệp sáng tạo trên địa bàn.',
        'Hội đồng tư vấn đóng vai trò tham mưu chiến lược, hỗ trợ định hướng phát triển hệ sinh thái đổi mới sáng tạo TP. Cần Thơ vươn tầm trung tâm vùng Đồng bằng sông Cửu Long.'
      ],
      highlights: [
        'Thành lập Hội đồng tư vấn Hệ sinh thái ĐMST, khởi nghiệp sáng tạo TP. Cần Thơ.',
        'Ban hành bộ Tiêu chí công nhận Trung tâm Đổi mới sáng tạo làm nền tảng phát triển mạng lưới.'
      ],
      gallery: [
        { src: 'image/news/articles/cong-bo-qd-01-01-07-2026.jpg', caption: 'Lễ công bố Quyết định thành lập Hội đồng tư vấn.' },
        { src: 'image/news/articles/cong-bo-qd-02-01-07-2026.jpg', caption: 'Đại diện lãnh đạo thành phố trao quyết định tại buổi lễ.' },
        { src: 'image/news/articles/cong-bo-qd-03-01-07-2026.jpg', caption: 'Các thành viên Hội đồng tư vấn chụp ảnh lưu niệm.' }
      ],
      attachments: [
        {
          name: 'Thong-tin-cong-bo-Hoi-dong-tu-van-DMST-01-07-2026.txt',
          label: 'Tóm tắt thông tin công bố 01/07/2026 (Bản demo kiểm thử)',
          type: 'TXT',
          size: '3.7 KB',
          isDemo: true
        }
      ]
    },
    {
      id: 'ntf-10',
      slug: 'ban-giao-tru-so-casic-complex-hub',
      category: 'co-so',
      featured: false,
      defaultUnread: false,
      title: 'Chính thức giao trụ sở Tỉnh ủy Hậu Giang (cũ) phát triển CASIC Complex Hub',
      summary:
        'UBND TP. Cần Thơ ban hành Quyết định số 2924/QĐ-UBND giao và điều chuyển tài sản tại khuôn viên Tỉnh ủy Hậu Giang (cũ) cho CASIC phát triển khu phức hợp đổi mới sáng tạo.',
      publishedAt: '2026-06-19T16:00:00+07:00',
      displayDate: '19/06/2026',
      displayTime: '16:00',
      period: 'q2-2026',
      location: 'Đường Nguyễn Huệ, P. Vị Tân, TP. Cần Thơ',
      sourceLabel: 'UBND TP. Cần Thơ',
      sourceUrl: 'http://casic.vn/news/news-detail-qd-ban-giao-casic-complex-hub.html',
      relatedArticleUrl: 'tintuc/chi-tiet/chinh-thuc-giao-tru-so-tinh-uy-hau-giang-cu-cho-casic-can-tho.html',
      image: 'image/news/articles/casic-complex-hub-02.jpg',
      imageCaption: 'Khuôn viên cơ sở CASIC Complex Hub tại phường Vị Tân, TP. Cần Thơ.',
      content: [
        'Ngày 19/06/2026, Ủy ban nhân dân TP. Cần Thơ đã ban hành Quyết định số 2924/QĐ-UBND về việc giao và điều chuyển tài sản tại khuôn viên trụ sở Tỉnh ủy Hậu Giang (cũ) cho Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ quản lý, khai thác.',
        'Cơ sở được định hướng xây dựng trở thành CASIC Complex Hub — tổ hợp không gian nghiên cứu, thử nghiệm R&D, triển lãm công nghệ và tổ chức các sự kiện đổi mới sáng tạo quy mô lớn của vùng.',
        'Việc tiếp nhận hạ tầng tạo bước đột phá về không gian vật lý, hoàn thiện mạng lưới 05 cơ sở trực thuộc trong hệ sinh thái CASIC tại TP. Cần Thơ.'
      ],
      highlights: [
        'Quyết định số 2924/QĐ-UBND ngày 19/06/2026 của UBND TP. Cần Thơ.',
        'Mở rộng quy mô hạ tầng triển lãm, R&D và sự kiện tại CASIC Complex Hub (P. Vị Tân).'
      ],
      gallery: [
        { src: 'image/news/articles/casic-complex-hub-02.jpg', caption: 'Toàn cảnh khuôn viên CASIC Complex Hub.' },
        { src: 'image/news/articles/casic-complex-hub.jpg', caption: 'Mặt tiền khu tổ hợp công nghệ và sự kiện CASIC Complex Hub.' },
        { src: 'image/news/articles/1-ban-giao-tru-so.jpg', caption: 'Khảo sát thực địa phục vụ công tác bàn giao cơ sở.' }
      ],
      attachments: [
        {
          name: 'Thong-tin-co-so-CASIC-Complex-Hub.txt',
          label: 'Hồ sơ giới thiệu cơ sở CASIC Complex Hub (Bản demo kiểm thử)',
          type: 'TXT',
          size: '3.3 KB',
          isDemo: true
        }
      ]
    },
    {
      id: 'ntf-11',
      slug: 'hoan-thien-khong-gian-casic-services-va-local-hub',
      category: 'co-so',
      featured: false,
      defaultUnread: false,
      title: 'Hoàn thiện, nâng chất không gian CASIC Services Hub và CASIC Local Hub',
      summary:
        'CASIC hoàn tất nâng chất khu tư vấn dịch vụ tại số 07 Điện Biên Phủ (CASIC Services Hub) và không gian trưng bày đặc thù địa phương tại 217 Trần Bình Trọng (CASIC Local Hub).',
      publishedAt: '2026-06-15T11:00:00+07:00',
      displayDate: '15/06/2026',
      displayTime: '11:00',
      period: 'q2-2026',
      location: '07 Điện Biên Phủ (P. Vị Tân) & 217 Trần Bình Trọng (P. Phú Lợi)',
      sourceLabel: 'CASIC TP. Cần Thơ',
      sourceUrl: 'http://casic.vn/news/news-detail-07-show-01.html',
      relatedArticleUrl: 'tintuc/chi-tiet/hoan-thien-nang-chat-khong-gian-casic-services-hub.html',
      image: 'image/news/articles/casic-service-hub.jpg',
      imageCaption: 'Không gian tư vấn và cung ứng dịch vụ KH&CN tại CASIC Services Hub.',
      content: [
        'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ vừa hoàn thiện công tác nâng chất đồng bộ các khu chức năng tại CASIC Services Hub (07 Điện Biên Phủ, P. Vị Tân) và không gian trưng bày tại CASIC Local Hub (217 Trần Bình Trọng, P. Phú Lợi).',
        'Các không gian được bố trí khoa học gồm khu tiếp nhận tư vấn doanh nghiệp, phòng tập huấn chuyên đề, khu trưng bày sản phẩm khoa học công nghệ – OCOP đặc thù địa phương và khu làm việc cộng đồng.',
        'Đơn vị, doanh nghiệp và nhóm khởi nghiệp có thể đặt lịch sử dụng không gian làm việc, trưng bày hoặc làm việc cùng chuyên gia ngay trên cổng thông tin CASIC.VN.'
      ],
      highlights: [
        'CASIC Services Hub (07 Điện Biên Phủ): Đầu mối tư vấn và cung ứng dịch vụ KH&CN, CĐS.',
        'CASIC Local Hub (217 Trần Bình Trọng): Trưng bày và thúc đẩy khởi nghiệp đặc thù địa phương.'
      ],
      gallery: [
        { src: 'image/news/articles/casic-service-hub.jpg', caption: 'Cơ sở CASIC Services Hub tại số 07 Điện Biên Phủ.' },
        { src: 'image/news/articles/casic-local-hub.jpg', caption: 'Không gian trưng bày tại CASIC Local Hub.' },
        { src: 'image/news/articles/casic-hub.jpg', caption: 'CASIC Hub tại 29 Cách Mạng Tháng Tám.' },
        { src: 'image/news/articles/casic-co-working-space.jpg', caption: 'Trụ sở chính & CASIC Co-working Space tại 118/3 Trần Phú.' }
      ],
      attachments: [
        {
          name: 'Danh-muc-05-co-so-CASIC.txt',
          label: 'Danh bạ địa chỉ 05 cơ sở trực thuộc CASIC (Bản demo kiểm thử)',
          type: 'TXT',
          size: '2.9 KB',
          isDemo: true
        }
      ]
    },
    {
      id: 'ntf-12',
      slug: 'ra-mat-quy-phat-trien-khcn-va-dmst-can-tho',
      category: 'thanh-tuu',
      featured: false,
      defaultUnread: false,
      title: 'Dấu mốc ra mắt Quỹ Phát triển Khoa học, Công nghệ và Đổi mới sáng tạo TP. Cần Thơ',
      summary:
        'TP. Cần Thơ chính thức ra mắt Quỹ Phát triển KH&CN và ĐMST nhằm hỗ trợ nghiên cứu ứng dụng, thúc đẩy doanh nghiệp công nghệ và kiến tạo động lực tăng trưởng mới cho vùng ĐBSCL.',
      publishedAt: '2026-05-22T09:15:00+07:00',
      displayDate: '22/05/2026',
      displayTime: '09:15',
      period: 'q2-2026',
      location: 'TP. Cần Thơ',
      sourceLabel: 'CASIC TP. Cần Thơ',
      sourceUrl: 'http://casic.vn/news/news-detail-quy-phat-trien-khcn.html',
      relatedArticleUrl: 'tintuc/chi-tiet/can-tho-lap-quy-phat-trien-khoa-hoc-cong-nghe-va-doi-moi-sang-tao.html',
      image: 'image/news/articles/3-1-quy-khcn-dmst.jpg',
      imageCaption: 'Sự kiện ra mắt Quỹ Phát triển khoa học, công nghệ và đổi mới sáng tạo TP. Cần Thơ.',
      content: [
        'Ngày 22/05/2026 đánh dấu cột mốc quan trọng của hệ sinh thái đổi mới sáng tạo thành phố khi TP. Cần Thơ chính thức công bố thành lập Quỹ Phát triển khoa học, công nghệ và đổi mới sáng tạo.',
        'Quỹ hướng tới huy động và phân bổ hiệu quả các nguồn lực tài chính hỗ trợ đề tài nghiên cứu ứng dụng, chuyển giao công nghệ, ươm tạo doanh nghiệp khởi nghiệp sáng tạo và nâng cao năng lực công nghệ cho doanh nghiệp địa phương.',
        'Sự kiện mở ra cơ chế đồng hành tài chính bền vững song hành cùng hạ tầng kỹ thuật và mạng lưới chuyên gia của CASIC trên chặng đường phát triển giai đoạn 2026–2035.'
      ],
      highlights: [
        'Tạo nguồn lực tài chính chuyên biệt hỗ trợ nghiên cứu, ứng dụng và khởi nghiệp sáng tạo.',
        'Đồng bộ hóa hạ tầng thể chế cùng mô hình Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ.'
      ],
      gallery: [
        { src: 'image/news/articles/3-1-quy-khcn-dmst.jpg', caption: 'Lễ ra mắt Quỹ Phát triển KH&CN và ĐMST TP. Cần Thơ.' },
        { src: 'image/news/articles/3-2-quy-khcn-dmst.jpg', caption: 'Đại biểu chúc mừng dấu mốc ra mắt Quỹ Phát triển KH&CN và ĐMST.' }
      ],
      attachments: [
        {
          name: 'Thong-tin-Quy-Phat-Trien-KHCN-DMST-Can-Tho.txt',
          label: 'Giới thiệu Quỹ Phát triển KH&CN và ĐMST (Bản demo kiểm thử)',
          type: 'TXT',
          size: '3.5 KB',
          isDemo: true
        }
      ]
    },
    {
      id: 'ntf-13',
      slug: 'huong-dan-dat-lich-lam-viec-va-tu-van-tai-casic',
      category: 'lich-hen',
      featured: false,
      defaultUnread: false,
      title: 'Hướng dẫn đặt lịch làm việc và tiếp nhận tư vấn chuyên môn tại CASIC',
      summary:
        'Tổ chức, doanh nghiệp và cá nhân có thể chủ động đăng ký lịch làm việc trực tiếp tại 118/3 Trần Phú hoặc trực tuyến qua cổng CASIC.VN để được bộ phận chuyên môn sắp xếp tiếp đón.',
      publishedAt: '2026-10-18T08:15:00+07:00',
      displayDate: '18/10/2026',
      displayTime: '08:15',
      period: 'q4-2026',
      location: '118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ & Trực tuyến',
      sourceLabel: 'Bộ phận Tiếp nhận & Tư vấn CASIC',
      sourceUrl: '',
      relatedArticleUrl: 'dat-lich.html',
      image: 'image/hubs/02-casic-coworking.png',
      imageCaption: 'Không gian tiếp đón, trao đổi và tư vấn doanh nghiệp tại CASIC TP. Cần Thơ.',
      content: [
        'Nhằm nâng cao chất lượng hỗ trợ doanh nghiệp, hợp tác xã, nhà nghiên cứu và các dự án khởi nghiệp, Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC) triển khai kênh đăng ký đặt lịch làm việc trực tuyến ngay trên cổng thông tin CASIC.VN.',
        'Quý khách có thể lựa chọn chủ đề cần trao đổi (Tư vấn khởi nghiệp, Kết nối đầu tư, Hỗ trợ công nghệ, Không gian làm việc chung…), hình thức làm việc trực tiếp tại 118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ hoặc trực tuyến cùng khung giờ phù hợp trong giờ hành chính.',
        'Mọi yêu cầu đặt lịch hoặc cần hỗ trợ gấp về tư vấn chuyên môn cũng có thể liên hệ trực tiếp qua Hotline 02923 824 031 hoặc email casic@cantho.gov.vn.'
      ],
      highlights: [
        'Hỗ trợ 02 hình thức làm việc linh hoạt: Trực tiếp tại CASIC hoặc Họp trực tuyến.',
        'Cho phép tra cứu, đổi lịch hoặc hủy lịch chủ động trước giờ hẹn tối thiểu 04 giờ.'
      ],
      gallery: [
        { src: 'image/hubs/02-casic-coworking.png', caption: 'CASIC Co-working Space — 118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ.' },
        { src: 'image/hubs/01-casic-hub.jpg', caption: 'CASIC Hub — 29 Cách Mạng Tháng Tám, P. Ninh Kiều, TP. Cần Thơ.' }
      ],
      attachments: [
        {
          name: 'Dat-lich-lam-viec-CASIC.html',
          label: 'Mở trang Đặt lịch làm việc trực tuyến CASIC',
          type: 'WEB',
          size: 'Cổng đặt lịch',
          url: 'dat-lich.html',
          isDemo: false
        }
      ]
    }
  ];

  // Khóa lưu thông báo cá nhân (vd: đặt/đổi/hủy lịch hẹn) trên trình duyệt tĩnh
  const PERSONAL_STORAGE_KEY = 'casic_notif_personal_v1';
  let personalMemoryCache = [];

  function isRemovedRequestNotification(item) {
    if (!item) return true;
    var title = String(item.title || '').trim().toLowerCase();
    var id = String(item.id || '').trim().toLowerCase();
    return title.indexOf('đã gửi yêu cầu') === 0 || id.indexOf('ntf-bk-') === 0;
  }

  function readPersonalNotifications() {
    try {
      const raw = window.localStorage.getItem(PERSONAL_STORAGE_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter(function (it) { return !isRemovedRequestNotification(it); });
          if (cleaned.length !== parsed.length) {
            window.localStorage.setItem(PERSONAL_STORAGE_KEY, JSON.stringify(cleaned));
          }
          personalMemoryCache = cleaned;
          return cleaned;
        }
      }
    } catch (_) {}
    return personalMemoryCache.filter(function (it) { return !isRemovedRequestNotification(it); });
  }

  function writePersonalNotifications(items) {
    personalMemoryCache = Array.isArray(items) ? items.slice(0, 20) : [];
    try {
      window.localStorage.setItem(PERSONAL_STORAGE_KEY, JSON.stringify(personalMemoryCache));
    } catch (_) {}
  }

  function getActiveUserObj() {
    if (config.userId) {
      return { id: String(config.userId) };
    }
    if (window.CASIC_AUTH_SESSION && typeof window.CASIC_AUTH_SESSION.getSession === 'function') {
      var sess = window.CASIC_AUTH_SESSION.getSession();
      if (sess && sess.id) return sess;
    }
    if (window.CASIC_CURRENT_USER && window.CASIC_CURRENT_USER.id) {
      return window.CASIC_CURRENT_USER;
    }
    try {
      var rawTab = window.sessionStorage.getItem('casic_auth_session_v1');
      var rawLoc = window.localStorage.getItem('casic_auth_session_v1');
      var parsed = JSON.parse(rawTab || rawLoc || 'null');
      if (parsed && parsed.id) return parsed;
    } catch (_) {}
    try {
      const storedUser = window.localStorage.getItem('casic_user_id');
      if (storedUser && storedUser.trim()) return { id: storedUser.trim() };
    } catch (_) {}
    return null;
  }

  function getActiveUserId() {
    var u = getActiveUserObj();
    return u && u.id ? String(u.id) : null;
  }

  function getAdminPublishedNotifications() {
    var activeUser = getActiveUserObj();
    if (window.CASIC_NOTIFICATION_STORE && typeof window.CASIC_NOTIFICATION_STORE.getPublicFeedItems === 'function') {
      return window.CASIC_NOTIFICATION_STORE.getPublicFeedItems({ activeUser: activeUser });
    }
    return [];
  }

  // Runtime mutable state (ready to be hydrated from REST API / Database later)
  let baseNotifications = INITIAL_NOTIFICATIONS.slice();
  let notifications = [];
  const config = {
    apiEndpoint: '',
    userId: null,
    fetchOptions: {}
  };
  const listeners = new Set();

  function isDeletedNotificationInAdmin(item) {
    if (!item) return true;
    try {
      var rawDb = window.localStorage.getItem('casic_admin_db_v1');
      if (!rawDb) return false;
      var admDb = JSON.parse(rawDb);
      if (!admDb || !admDb._deleted || !Array.isArray(admDb._deleted.notifications) || !admDb._deleted.notifications.length) {
        return false;
      }
      if (window.CASIC_STORAGE_SERVICE && typeof window.CASIC_STORAGE_SERVICE.isDeletedInDb === 'function') {
        if (window.CASIC_STORAGE_SERVICE.isDeletedInDb(admDb, 'notifications', item)) return true;
      }
      var delList = admDb._deleted.notifications;
      var slugify = function (str) {
        return String(str || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/g, 'd')
          .replace(/Đ/g, 'D')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
      };
      var checks = [
        item.id,
        item.adminId,
        String(item.id || '').replace(/^adm-pub-/, ''),
        item.slug,
        item.title ? slugify(item.title) : ''
      ];
      return checks.some(function (val) {
        var s = String(val == null ? '' : val).trim().toLowerCase();
        return Boolean(s) && delList.indexOf(s) !== -1;
      });
    } catch (_) {
      return false;
    }
  }

  function refreshMergedNotifications() {
    const activeUser = getActiveUserObj();
    const adminPub = getAdminPublishedNotifications();
    const personal = readPersonalNotifications().filter(function (item) {
      if (isDeletedNotificationInAdmin(item)) return false;
      // Respect PRIVATE audience scoping on personal items too
      if (item.audience === 'PRIVATE' && item.userId) {
        return Boolean(activeUser && String(activeUser.id) === String(item.userId));
      }
      return true;
    });
    const activeBase = baseNotifications.filter(function (item) {
      return !isDeletedNotificationInAdmin(item);
    });
    const seenIds = new Set();
    const seenSlugs = new Set();
    const combined = [];
    adminPub.concat(personal).concat(activeBase).forEach(function (item) {
      if (!item || !item.id) return;
      var idKey = String(item.id).toLowerCase();
      var slugKey = item.slug ? String(item.slug).toLowerCase() : '';
      if (seenIds.has(idKey)) return;
      if (slugKey && seenSlugs.has(slugKey)) return;
      seenIds.add(idKey);
      if (slugKey) seenSlugs.add(slugKey);
      combined.push(item);
    });
    notifications = combined;
  }

  refreshMergedNotifications();

  function getStorageKey() {
    const uid = getActiveUserId();
    return uid ? 'casic_notif_read_user_' + uid : 'casic_notif_read_guest_v2';
  }

  function readStateFromStorage() {
    const key = getStorageKey();
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return new Set(parsed);
      }
    } catch (_) {}
    // First-visit default: older archival announcements start read; newest 5 start unread
    const defaults = notifications
      .filter(function (n) { return !n.defaultUnread; })
      .map(function (n) { return n.id; });
    return new Set(defaults);
  }

  function writeStateToStorage(readSet) {
    const key = getStorageKey();
    try {
      window.localStorage.setItem(key, JSON.stringify(Array.from(readSet)));
    } catch (_) {}
  }

  function emitChange(reason, payload) {
    const detail = {
      reason: reason || 'update',
      unreadCount: api.getUnreadCount(),
      userScope: getActiveUserId() ? 'user' : 'guest',
      payload: payload || null
    };
    listeners.forEach(function (fn) {
      try { fn(detail); } catch (_) {}
    });
    document.dispatchEvent(new CustomEvent('casic:notifications:updated', { detail: detail }));
  }

  const categoryMap = {};
  CATEGORIES.forEach(function (c) { categoryMap[c.key] = c; });

  const api = {
    isDemoMode: true,
    version: '20261125a',

    configure: function (opts) {
      if (!opts || typeof opts !== 'object') return;
      if (typeof opts.apiEndpoint === 'string') config.apiEndpoint = opts.apiEndpoint;
      if (opts.userId !== undefined) config.userId = opts.userId;
      if (opts.fetchOptions && typeof opts.fetchOptions === 'object') {
        config.fetchOptions = opts.fetchOptions;
      }
      emitChange('configure');
    },

    // Ready-to-integrate async loader for Backend REST API / Database
    loadFromApi: async function () {
      if (!config.apiEndpoint) return api.getAll();
      try {
        const res = await fetch(config.apiEndpoint, Object.assign({ credentials: 'same-origin' }, config.fetchOptions));
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        const rows = Array.isArray(data) ? data : Array.isArray(data && data.items) ? data.items : null;
        if (rows && rows.length > 0) {
          baseNotifications = rows;
          refreshMergedNotifications();
          api.isDemoMode = false;
          emitChange('api-loaded');
        }
      } catch (err) {
        console.warn('[CASIC Notifications] Không thể tải từ API, dùng dữ liệu cục bộ:', err);
      }
      return api.getAll();
    },

    getCategories: function () {
      return CATEGORIES.slice();
    },

    getCategoryMeta: function (key) {
      const norm = normalizeCategoryKey(key);
      return categoryMap[norm] || CATEGORIES[0];
    },

    getAll: function () {
      // Always re-evaluate time windows (startAt/endAt) and active user audience live!
      refreshMergedNotifications();
      const readSet = readStateFromStorage();
      return notifications
        .slice()
        .sort(function (a, b) {
          var pinDiff = (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0);
          if (pinDiff !== 0) return pinDiff;
          return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
        })
        .map(function (item) {
          const normCat = normalizeCategoryKey(item.category);
          return Object.assign({}, item, {
            category: normCat,
            isRead: readSet.has(item.id) || readSet.has('adm-pub-' + item.id),
            categoryMeta: api.getCategoryMeta(normCat)
          });
        });
    },

    getLatest: function (limit) {
      return api.getAll().slice(0, limit || 6);
    },

    getById: function (idOrSlug) {
      const all = api.getAll();
      if (!idOrSlug) return null;
      const target = String(idOrSlug).trim().toLowerCase();
      const targetNoPrefix = target.replace(/^adm-pub-/, '');
      return (
        all.find(function (n) {
          return (
            String(n.id || '').toLowerCase() === target ||
            String(n.id || '').toLowerCase() === targetNoPrefix ||
            String(n.adminId || '').toLowerCase() === target ||
            String(n.adminId || '').toLowerCase() === targetNoPrefix ||
            String(n.slug || '').toLowerCase() === target
          );
        }) || null
      );
    },

    getBySlug: function (slugOrId) {
      if (!slugOrId) {
        const all = api.getAll();
        return all[0] || null;
      }
      return api.getById(slugOrId);
    },

    isRead: function (id) {
      return readStateFromStorage().has(id);
    },

    getUnreadCount: function () {
      refreshMergedNotifications();
      const readSet = readStateFromStorage();
      let count = 0;
      notifications.forEach(function (n) {
        if (!readSet.has(n.id) && !readSet.has('adm-pub-' + n.id)) count += 1;
      });
      return count;
    },

    markAsRead: function (id) {
      if (!id) return false;
      const readSet = readStateFromStorage();
      if (readSet.has(id)) return false;
      readSet.add(id);
      writeStateToStorage(readSet);
      emitChange('mark-read', { id: id });
      return true;
    },

    markAsUnread: function (id) {
      if (!id) return false;
      const readSet = readStateFromStorage();
      if (!readSet.has(id)) return false;
      readSet.delete(id);
      writeStateToStorage(readSet);
      emitChange('mark-unread', { id: id });
      return true;
    },

    markAllAsRead: function () {
      const readSet = readStateFromStorage();
      let changed = false;
      notifications.forEach(function (n) {
        if (!readSet.has(n.id)) {
          readSet.add(n.id);
          changed = true;
        }
      });
      if (changed) {
        writeStateToStorage(readSet);
        emitChange('mark-all-read');
      }
      return changed;
    },

    // Real-time push hook (triggers subtle bell ring animation + live badge update)
    pushNotification: function (item) {
      if (!item || !item.title) return null;
      const now = new Date();
      const pad = function (n) { return String(n).padStart(2, '0'); };
      const id = item.id || 'ntf-live-' + Date.now();
      const entry = Object.assign(
        {
          id: id,
          slug: item.slug || id,
          category: 'casic',
          featured: false,
          defaultUnread: true,
          summary: '',
          publishedAt: now.toISOString(),
          displayDate: pad(now.getDate()) + '/' + pad(now.getMonth() + 1) + '/' + now.getFullYear(),
          displayTime: pad(now.getHours()) + ':' + pad(now.getMinutes()),
          period: 'q4-2026',
          location: 'TP. Cần Thơ',
          sourceLabel: 'CASIC TP. Cần Thơ',
          image: 'image/hubs/01-casic-hub.jpg',
          content: [item.summary || item.title],
          highlights: [],
          gallery: [],
          attachments: []
        },
        item
      );
      notifications.unshift(entry);
      if (item.persist) {
        const existingPersonal = readPersonalNotifications();
        existingPersonal.unshift(entry);
        writePersonalNotifications(existingPersonal);
      }
      emitChange('new-notification', { id: entry.id });
      return entry;
    },

    getUserScopeLabel: function () {
      return 'Lưu trạng thái đọc cục bộ trên trình duyệt';
    },

    subscribe: function (cb) {
      if (typeof cb === 'function') listeners.add(cb);
      return function () { listeners.delete(cb); };
    }
  };

  window.addEventListener('storage', function (e) {
    if (e.key === PERSONAL_STORAGE_KEY || e.key === 'casic_admin_db_v1' || e.key === 'casic_auth_session_v1') {
      const prevLen = notifications.length;
      refreshMergedNotifications();
      emitChange(notifications.length > prevLen ? 'new-notification' : 'storage-sync');
    } else if (e.key && e.key.indexOf('casic_notif_read_') === 0) {
      emitChange('storage-sync');
    }
  });

  window.addEventListener('casic:auth:changed', function () {
    refreshMergedNotifications();
    emitChange('auth-changed');
  });

  if (window.CASIC_NOTIFICATION_STORE && typeof window.CASIC_NOTIFICATION_STORE.subscribe === 'function') {
    window.CASIC_NOTIFICATION_STORE.subscribe(function (detail) {
      const prevLen = notifications.length;
      refreshMergedNotifications();
      emitChange((detail && detail.action === 'create') || notifications.length > prevLen ? 'new-notification' : 'storage-sync');
    });
  }

  window.CASIC_NOTIFICATIONS_API = api;
})();
