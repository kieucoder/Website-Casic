/* ============================================================================
   CASIC.VN — GIỚI THIỆU GIẢI PHÁP (Interactive Solution Showcase & Modal)
   - 08 Verified CASIC Solution Groups with unique authentic imagery
   - Desktop: Hover intent + Click + Keyboard Arrow switching (Zero page reload)
   - Mobile/Tablet (<= 960px): Synchronized Interactive Accordion
   - Accessible Solution Detail Modal ("TÌM HIỂU CHI TIẾT") + Focus Restore
   - Scroll-triggered 5-Step Timeline & Reveal Observer (prefers-reduced-motion safe)
   ============================================================================ */

(function () {
  'use strict';

  const SOLUTIONS = [
    {
      id: '01',
      title: 'TƯ VẤN VÀ PHÁT TRIỂN DOANH NGHIỆP',
      category: 'Tư vấn & Chiến lược',
      image: 'image/media/hub-services.jpg',
      alt: 'Không gian tư vấn và phát triển doanh nghiệp đổi mới sáng tạo tại CASIC TP. Cần Thơ',
      description:
        'Hỗ trợ tổ chức nhận diện cơ hội, hoàn thiện chiến lược phát triển và nâng cao năng lực vận hành thông qua hoạt động tư vấn chuyên môn.',
      highlights: [
        'Tư vấn hoàn thiện chiến lược phát triển, chuẩn hóa quy trình vận hành và định vị nhận diện thương hiệu.',
        'Hỗ trợ giải pháp chuyển đổi số, số hóa tài liệu và thiết kế hệ thống web/phần mềm quản lý theo nhu cầu thực tế.',
        'Hướng dẫn triển khai truy xuất nguồn gốc (mã số mã vạch, QR Code) và tiêu chuẩn sản xuất an toàn (VietGAP, HACCP).'
      ],
      scope: [
        'Khảo sát hiện trạng vận hành, tư vấn xác định trọng tâm đổi mới sản phẩm, dịch vụ và hệ thống nhận diện thương hiệu.',
        'Tư vấn giải pháp chuyển đổi số doanh nghiệp: chỉnh lý, số hóa tài liệu, xây dựng dữ liệu số và phát triển giao diện web/ứng dụng UI/UX.',
        'Hỗ trợ chuẩn hóa truy xuất nguồn gốc sản phẩm (mã số mã vạch, QR Code, tem chống hàng giả) và kết nối đánh giá tiêu chuẩn VietGAP, HACCP.',
        'Đồng hành tìm kiếm cơ hội hợp tác phát triển thị trường và ứng dụng công nghệ mới trong hoạt động sản xuất – kinh doanh.'
      ],
      audience: 'Doanh nghiệp nhỏ và vừa, hợp tác xã, cơ sở sản xuất và các tổ chức có nhu cầu nâng cao năng lực vận hành, đổi mới mô hình hoạt động.',
      topic: 'Tư vấn khoa học công nghệ'
    },
    {
      id: '02',
      title: 'SỞ HỮU TRÍ TUỆ VÀ KHAI THÁC TÀI SẢN CÔNG NGHỆ',
      category: 'Tài sản trí tuệ',
      image: 'image/media/digital-library.jpg',
      alt: 'Chuyên gia tra cứu dữ liệu sở hữu trí tuệ và khai thác tài sản công nghệ',
      description:
        'Đồng hành trong quá trình bảo hộ, quản lý và khai thác giá trị tài sản trí tuệ, đưa kết quả sáng tạo đến gần hơn với thị trường.',
      highlights: [
        'Tư vấn lập hồ sơ đăng ký, gia hạn, chuyển nhượng và li-xăng nhãn hiệu, kiểu dáng công nghiệp.',
        'Hỗ trợ hồ sơ đăng ký sáng chế, giải pháp hữu ích và duy trì hiệu lực văn bằng bảo hộ.',
        'Tư vấn đăng ký quyền tác giả, quyền liên quan và chiến lược quản trị danh mục tài sản trí tuệ.'
      ],
      scope: [
        'Nhãn hiệu: Tư vấn lập hồ sơ đăng ký nhãn hiệu thông thường, nhãn hiệu tập thể, nhãn hiệu chứng nhận; gia hạn, sửa đổi, chuyển nhượng và li-xăng văn bằng.',
        'Kiểu dáng công nghiệp, Sáng chế & Giải pháp hữu ích: Tư vấn lập hồ sơ đăng ký bảo hộ, sửa đổi đơn/văn bằng và duy trì hiệu lực hàng năm.',
        'Quyền tác giả & quyền liên quan: Hỗ trợ đăng ký bảo hộ tác phẩm khoa học, chương trình máy tính, bản vẽ, tác phẩm mỹ thuật ứng dụng và nội dung sáng tạo.',
        'Tư vấn quản trị, định giá, bảo vệ thương hiệu và khai thác thương mại tài sản trí tuệ bền vững.'
      ],
      audience: 'Doanh nghiệp, tổ chức nghiên cứu, tác giả sáng chế, đơn vị sở hữu nhãn hiệu và dự án khởi nghiệp công nghệ.',
      topic: 'Tư vấn khoa học công nghệ'
    },
    {
      id: '03',
      title: 'KẾT NỐI VÀ CHUYỂN GIAO CÔNG NGHỆ',
      category: 'Cung – Cầu Công nghệ',
      image: 'image/news/articles/hoat-dong-ket-noi-cung-cau-1.jpg',
      alt: 'Hoạt động kết nối cung cầu và trình diễn công nghệ thực tế tại TP. Cần Thơ',
      description:
        'Tạo cầu nối giữa đơn vị sở hữu công nghệ và tổ chức có nhu cầu ứng dụng, thúc đẩy hợp tác nghiên cứu và chuyển giao.',
      highlights: [
        'Kết nối cung – cầu công nghệ giữa viện, trường, nhà khoa học với doanh nghiệp có nhu cầu ứng dụng.',
        'Hỗ trợ thương mại hóa kết quả nghiên cứu và sản phẩm khởi nghiệp trên sàn giao dịch khoa học công nghệ.',
        'Tổ chức trình diễn công nghệ (Tech Showcase), giới thiệu giải pháp mới gắn với nhu cầu địa phương.'
      ],
      scope: [
        'Khảo sát bài toán công nghệ của doanh nghiệp và tìm kiếm nguồn cung công nghệ phù hợp từ các viện, trường, tổ chức nghiên cứu.',
        'Điều phối các phiên gặp gỡ trực tiếp, trình diễn công nghệ và kết nối hợp tác chuyển giao giữa bên cung và bên cầu.',
        'Hỗ trợ thương mại hóa sản phẩm khoa học – công nghệ, sản phẩm khởi nghiệp đổi mới sáng tạo thông qua sàn giao dịch và hệ thống đối tác.',
        'Phối hợp hoàn thiện hồ sơ kỹ thuật, truy xuất nguồn gốc và kênh giới thiệu giải pháp đến thị trường khu vực ĐBSCL.'
      ],
      audience: 'Doanh nghiệp tìm kiếm công nghệ ứng dụng, viện nghiên cứu, trường đại học và đơn vị sở hữu giải pháp công nghệ.',
      topic: 'Chuyển giao công nghệ'
    },
    {
      id: '04',
      title: 'ƯƠM TẠO VÀ PHÁT TRIỂN KHỞI NGHIỆP',
      category: 'Khởi nghiệp Sáng tạo',
      image: 'image/media/startup-ecosystem.jpg',
      alt: 'Nhóm dự án khởi nghiệp trao đổi mô hình sản phẩm cùng cố vấn trong không gian ươm tạo',
      description:
        'Hỗ trợ các ý tưởng tiềm năng hoàn thiện mô hình kinh doanh, tiếp cận nguồn lực và xây dựng nền tảng phát triển.',
      highlights: [
        'Đồng hành hoàn thiện mô hình kinh doanh, kiểm chứng sản phẩm mẫu và định hướng tiếp cận thị trường.',
        'Hỗ trợ không gian làm việc chung (Co-working Space) và trưng bày giới thiệu sản phẩm tại hệ thống cơ sở CASIC.',
        'Kết nối mạng lưới cố vấn khởi nghiệp, chương trình ươm tạo và cộng đồng nhà đầu tư quan tâm.'
      ],
      scope: [
        'Tư vấn định hình mô hình kinh doanh, lộ trình phát triển sản phẩm khả thi tối thiểu (MVP) và chuẩn bị hồ sơ gọi vốn.',
        'Kết nối không gian làm việc sáng tạo tại CASIC Co-working Space, phòng họp chuyên đề và khu vực trưng bày sản phẩm.',
        'Ghép nối đội ngũ cố vấn chuyên môn (Mentors & Coaches) đồng hành tháo gỡ khó khăn trong giai đoạn tăng trưởng sớm.',
        'Tạo cơ hội tham gia các diễn đàn khởi nghiệp, ngày hội đổi mới sáng tạo và kết nối thương mại hóa sản phẩm.'
      ],
      audience: 'Cá nhân, nhóm dự án khởi nghiệp sáng tạo, sinh viên nghiên cứu ứng dụng và doanh nghiệp khởi nghiệp trẻ.',
      topic: 'Hỗ trợ khởi nghiệp'
    },
    {
      id: '05',
      title: 'KẾT NỐI CHUYÊN GIA VÀ NGUỒN LỰC TRI THỨC',
      category: 'Mạng lưới Tri thức',
      image: 'image/media/hero-1.jpg',
      alt: 'Phiên làm việc kết nối chuyên gia, nhà nghiên cứu và doanh nghiệp trong không gian sáng tạo',
      description:
        'Mở rộng cơ hội tiếp cận đội ngũ chuyên gia, nhà khoa học và cố vấn có kinh nghiệm chuyên môn.',
      highlights: [
        'Kết nối chuyên gia đầu ngành, nhà khoa học và cố vấn doanh nghiệp theo từng bài toán chuyên sâu.',
        'Hỗ trợ khai thác nguồn thông tin khoa học công nghệ và nền tảng thư viện số (Digital Library).',
        'Điều phối các phiên cố vấn chuyên đề, tọa đàm chia sẻ tri thức và hợp tác chuyên môn trong nước, quốc tế.'
      ],
      scope: [
        'Xác định nhu cầu tư vấn chuyên sâu của tổ chức để kết nối đúng chuyên gia, giảng viên và nhà nghiên cứu phù hợp.',
        'Cung cấp kênh tiếp cận nền tảng Thư viện số (Digital Library) chia sẻ tài liệu khoa học công nghệ và lĩnh vực chuyên môn.',
        'Tổ chức các buổi làm việc chuyên đề, phản biện giải pháp và chia sẻ kinh nghiệm quản trị đổi mới sáng tạo.',
        'Mở rộng mạng lưới cộng tác viên, cố vấn và đối tác tri thức gắn kết giữa học thuật và thực tiễn sản xuất.'
      ],
      audience: 'Doanh nghiệp, đơn vị nghiên cứu, tổ chức địa phương và dự án cần chuyên gia cố vấn chuyên sâu.',
      topic: 'Hợp tác và kết nối'
    },
    {
      id: '06',
      title: 'HỖ TRỢ CHƯƠNG TRÌNH KHOA HỌC VÀ CÔNG NGHỆ',
      category: 'Khoa học & Công nghệ',
      image: 'image/media/hero-2.jpg',
      alt: 'Đội ngũ nghiên cứu ứng dụng thiết bị công nghệ thông minh và phân tích dữ liệu tại ĐBSCL',
      description:
        'Đồng hành cùng các tổ chức trong việc tiếp cận thông tin, chương trình hỗ trợ và hoạt động thúc đẩy nghiên cứu, ứng dụng khoa học công nghệ.',
      highlights: [
        'Cung cấp thông tin cập nhật về các chương trình, cơ chế hỗ trợ nghiên cứu và đổi mới sáng tạo.',
        'Hỗ trợ biên tập, chuẩn hóa báo cáo khoa học, tài liệu chuyên môn và số hóa dữ liệu nghiên cứu.',
        'Phối hợp tổ chức hội thảo khoa học, diễn đàn công nghệ và kết nối triển khai nhiệm vụ ứng dụng.'
      ],
      scope: [
        'Thông tin, hướng dẫn tổ chức và doanh nghiệp tiếp cận các chương trình, hoạt động hỗ trợ khoa học, công nghệ và đổi mới sáng tạo.',
        'Hỗ trợ hiệu đính, định dạng báo cáo khoa học, bài báo chuyên môn, luận văn và chuẩn hóa dữ liệu nghiên cứu số.',
        'Đồng hành tổ chức các tọa đàm khoa học, phiên thảo luận chuyên môn và hoạt động lan tỏa kết quả nghiên cứu ứng dụng.',
        'Tạo điều kiện kết nối giữa nhóm nghiên cứu với địa phương và doanh nghiệp nhằm đưa đề tài vào thực tiễn.'
      ],
      audience: 'Viện nghiên cứu, trường đại học, nhóm đề tài khoa học, cơ quan chuyên môn và doanh nghiệp khoa học công nghệ.',
      topic: 'Tư vấn khoa học công nghệ'
    },
    {
      id: '07',
      title: 'PHÁT TRIỂN NỀN TẢNG VÀ DỊCH VỤ HỆ SINH THÁI',
      category: 'Hạ tầng & Dịch vụ Hệ sinh thái',
      image: 'image/media/hub-complex.jpg',
      alt: 'Không gian nền tảng công nghệ, phòng thí nghiệm mở và dịch vụ hệ sinh thái đổi mới sáng tạo',
      description:
        'Kết nối các chủ thể trong hệ sinh thái, hỗ trợ điều phối hoạt động và nâng cao hiệu quả tương tác giữa các đơn vị.',
      highlights: [
        'Tổ chức trọn gói hội nghị, hội thảo chuyên đề, triển lãm công nghệ và sự kiện trực tuyến – kết hợp (Hybrid).',
        'Triển khai truyền thông đa phương tiện, thiết kế ấn phẩm và sản xuất nội dung số quảng bá hệ sinh thái.',
        'Điều phối khai thác không gian sáng tạo, phòng họp và trưng bày tại hệ thống 05 cơ sở CASIC.'
      ],
      scope: [
        'Tổ chức sự kiện & triển lãm chuyên đề: lập kế hoạch, thiết kế gian hàng trưng bày, điều phối hội nghị, hội thảo trực tiếp và trực tuyến (Hybrid Events).',
        'Truyền thông đa phương tiện: sản xuất video, hình ảnh, thiết kế ấn phẩm truyền thông và triển khai truyền thông số phục vụ cộng đồng đổi mới sáng tạo.',
        'Phát triển và vận hành các nền tảng kết nối thông tin, sàn giao dịch công nghệ và không gian trưng bày giải pháp.',
        'Hỗ trợ khai thác đồng bộ hệ thống 05 cơ sở CASIC tại TP. Cần Thơ phục vụ kết nối các chủ thể trong hệ sinh thái.'
      ],
      audience: 'Cơ quan, tổ chức, hiệp hội, doanh nghiệp và đối tác tổ chức hoạt động kết nối hệ sinh thái đổi mới sáng tạo.',
      topic: 'Hợp tác và kết nối'
    },
    {
      id: '08',
      title: 'ĐÀO TẠO VÀ NÂNG CAO NĂNG LỰC',
      category: 'Đào tạo & Bồi dưỡng',
      image: 'image/media/hub-coworking.jpg',
      alt: 'Hoạt động đào tạo, bồi dưỡng kỹ năng và nâng cao năng lực đổi mới sáng tạo trong không gian mở',
      description:
        'Thúc đẩy hoạt động đào tạo, chia sẻ kiến thức và cập nhật xu hướng công nghệ, giúp cá nhân và tổ chức thích ứng với những yêu cầu phát triển mới.',
      highlights: [
        'Tổ chức các khóa bồi dưỡng kỹ năng, chuyển đổi số, quản trị đổi mới sáng tạo và tài sản trí tuệ.',
        'Phối hợp đơn vị đủ tiêu chuẩn tổ chức đào tạo nghiệp vụ kỹ thuật, an toàn bức xạ, an toàn lao động và cấp chứng nhận.',
        'Thiết kế chương trình đào tạo và huấn luyện trọn gói (INNO-COACH) theo yêu cầu riêng của đơn vị.'
      ],
      scope: [
        'Bồi dưỡng kỹ năng & chuyển đổi số: tổ chức và cấp giấy chứng nhận các khóa bồi dưỡng kỹ năng số, quản trị đổi mới sáng tạo và ứng dụng công nghệ mới.',
        'Đào tạo nghiệp vụ chuyên môn: phối hợp với các đơn vị đủ tiêu chuẩn tổ chức và cấp chứng nhận về an toàn bức xạ, an toàn lao động và nghiệp vụ kỹ thuật.',
        'Đào tạo theo yêu cầu (In-house): khảo sát nhu cầu và thiết kế giáo trình trọn gói cho cơ quan, doanh nghiệp, hợp tác xã và địa phương.',
        'Huấn luyện đội ngũ khởi nghiệp, cố vấn và cán bộ chuyên môn theo phương pháp thực hành gắn với tình huống thực tế.'
      ],
      audience: 'Cán bộ quản lý, doanh nghiệp, đội ngũ khởi nghiệp, giảng viên, sinh viên và các tổ chức có nhu cầu đào tạo chuyên đề.',
      topic: 'Tư vấn khoa học công nghệ'
    }
  ];

  const byId = {};
  SOLUTIONS.forEach(function (item) {
    byId[item.id] = item;
  });

  function buildContactUrl(sol) {
    return (
      'contact.html?topic=' +
      encodeURIComponent(sol.topic) +
      '&solution=' +
      encodeURIComponent(sol.title) +
      '#contact-form'
    );
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* --------------------------------------------------------------------------
     1. Interactive 08-Solution Split Showcase + Synchronized Mobile Accordion
     -------------------------------------------------------------------------- */
  const navItems = Array.from(document.querySelectorAll('[data-sol-item]'));
  const triggers = Array.from(document.querySelectorAll('[data-sol-trigger]'));
  const stagePanel = document.getElementById('solStagePanel');
  const stageImg = document.getElementById('solStageImg');
  const stageBadge = document.getElementById('solStageBadge');
  const stageCategory = document.getElementById('solStageCategory');
  const stageNum = document.getElementById('solStageNum');
  const stageTitle = document.getElementById('solStageTitle');
  const stageDesc = document.getElementById('solStageDesc');
  const stageHighlights = document.getElementById('solStageHighlights');
  const stageDetailBtn = document.getElementById('solStageDetailBtn');
  const stageConsultLink = document.getElementById('solStageConsultLink');
  const activeCounter = document.getElementById('solActiveCounter');

  let activeId = '01';
  let switchTimer = null;
  let hoverTimer = null;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Populate synchronized mobile accordion slots once from SOLUTIONS data
  SOLUTIONS.forEach(function (sol) {
    const slot = document.querySelector('[data-sol-mobile="' + sol.id + '"]');
    if (!slot) return;
    const bulletsHtml = sol.highlights
      .map(function (h) {
        return '<li>' + escapeHtml(h) + '</li>';
      })
      .join('');

    slot.innerHTML =
      '<div class="sol-mobile-card">' +
      '<div class="sol-mobile-card__media">' +
      '<img src="' + escapeHtml(sol.image) + '" alt="' + escapeHtml(sol.alt) + '" loading="lazy">' +
      '<div class="sol-stage__media-badges">' +
      '<span class="sol-stage__index-pill">GIẢI PHÁP ' + sol.id + '</span>' +
      '<span class="sol-stage__cat-pill">' + escapeHtml(sol.category) + '</span>' +
      '</div>' +
      '</div>' +
      '<p class="sol-mobile-card__desc">' + escapeHtml(sol.description) + '</p>' +
      '<ul class="sol-stage__highlights">' + bulletsHtml + '</ul>' +
      '<div class="sol-mobile-card__actions">' +
      '<button type="button" class="sol-btn sol-btn--navy" data-open-detail="' + sol.id + '">' +
      '<span>TÌM HIỂU CHI TIẾT</span>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true">' +
      '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>' +
      '</svg>' +
      '</button>' +
      '<a class="sol-stage__consult-link" href="' + buildContactUrl(sol) + '">' +
      '<span>Đăng ký tư vấn</span>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>' +
      '</svg>' +
      '</a>' +
      '</div>' +
      '</div>';
  });

  // Preload solution imagery cleanly after idle so desktop switching feels instantaneous
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(function () {
      SOLUTIONS.forEach(function (sol) {
        const img = new Image();
        img.src = sol.image;
      });
    });
  }

  function applyStageContent(sol) {
    if (stageImg) {
      stageImg.src = sol.image;
      stageImg.alt = sol.alt;
    }
    if (stageBadge) stageBadge.textContent = 'GIẢI PHÁP ' + sol.id;
    if (stageCategory) stageCategory.textContent = sol.category;
    if (stageNum) stageNum.textContent = sol.id;
    if (stageTitle) stageTitle.textContent = sol.title;
    if (stageDesc) stageDesc.textContent = sol.description;
    if (stageHighlights) {
      stageHighlights.innerHTML = sol.highlights
        .map(function (h) {
          return '<li>' + escapeHtml(h) + '</li>';
        })
        .join('');
    }
    if (stageDetailBtn) stageDetailBtn.setAttribute('data-open-detail', sol.id);
    if (stageConsultLink) stageConsultLink.setAttribute('href', buildContactUrl(sol));
    if (stagePanel) stagePanel.setAttribute('aria-labelledby', 'sol-tab-' + sol.id);
  }

  function selectSolution(id, options) {
    const sol = byId[id];
    if (!sol) return;
    const opts = options || {};

    // Allow mobile accordion toggle-close if tapping the already open item
    if (opts.allowCollapse && window.innerWidth <= 960 && id === activeId) {
      const currentItem = document.querySelector('[data-sol-item="' + id + '"]');
      if (currentItem && currentItem.classList.contains('is-active')) {
        currentItem.classList.remove('is-active');
        const btn = currentItem.querySelector('[data-sol-trigger]');
        const panel = currentItem.querySelector('[data-sol-mobile]');
        if (btn) btn.setAttribute('aria-selected', 'false');
        if (panel) panel.setAttribute('aria-hidden', 'true');
        return;
      }
    }

    const isChanged = id !== activeId;
    activeId = id;

    navItems.forEach(function (item) {
      const itemId = item.getAttribute('data-sol-item');
      const isActive = itemId === id;
      item.classList.toggle('is-active', isActive);
      const trigger = item.querySelector('[data-sol-trigger]');
      const mobilePanel = item.querySelector('[data-sol-mobile]');
      if (trigger) trigger.setAttribute('aria-selected', String(isActive));
      if (mobilePanel) mobilePanel.setAttribute('aria-hidden', String(!isActive));
    });

    if (activeCounter) {
      activeCounter.textContent = id + ' / 08';
    }

    if (!isChanged && !opts.force) return;

    if (switchTimer) clearTimeout(switchTimer);

    if (reducedMotion || !stagePanel || window.innerWidth <= 960) {
      applyStageContent(sol);
      return;
    }

    stagePanel.classList.add('is-transitioning');
    switchTimer = setTimeout(function () {
      applyStageContent(sol);
      requestAnimationFrame(function () {
        stagePanel.classList.remove('is-transitioning');
      });
    }, 135);
  }

  triggers.forEach(function (btn, idx) {
    const id = btn.getAttribute('data-sol-trigger');

    btn.addEventListener('click', function () {
      if (hoverTimer) clearTimeout(hoverTimer);
      selectSolution(id, { allowCollapse: true });
    });

    // Desktop hover-to-preview with polite 110ms intent delay
    btn.addEventListener('mouseenter', function () {
      if (window.innerWidth <= 960) return;
      if (hoverTimer) clearTimeout(hoverTimer);
      hoverTimer = setTimeout(function () {
        selectSolution(id);
      }, 110);
    });

    btn.addEventListener('mouseleave', function () {
      if (hoverTimer) clearTimeout(hoverTimer);
    });

    // Full WAI-ARIA vertical tablist keyboard support
    btn.addEventListener('keydown', function (e) {
      let targetIdx = null;
      if (e.key === 'ArrowDown') targetIdx = (idx + 1) % triggers.length;
      else if (e.key === 'ArrowUp') targetIdx = (idx - 1 + triggers.length) % triggers.length;
      else if (e.key === 'Home') targetIdx = 0;
      else if (e.key === 'End') targetIdx = triggers.length - 1;

      if (targetIdx !== null) {
        e.preventDefault();
        const nextBtn = triggers[targetIdx];
        nextBtn.focus();
        selectSolution(nextBtn.getAttribute('data-sol-trigger'));
      }
    });
  });

  /* --------------------------------------------------------------------------
     2. Accessible Solution Detail Modal ("TÌM HIỂU CHI TIẾT")
     -------------------------------------------------------------------------- */
  const modal = document.getElementById('solutionDetailModal');
  const modalDialog = modal ? modal.querySelector('.sol-modal__dialog') : null;
  const modalImg = document.getElementById('solModalImg');
  const modalBadge = document.getElementById('solModalBadge');
  const modalCategory = document.getElementById('solModalCategory');
  const modalTitle = document.getElementById('solModalTitle');
  const modalSummary = document.getElementById('solModalSummary');
  const modalScope = document.getElementById('solModalScope');
  const modalAudience = document.getElementById('solModalAudience');
  const modalCta = document.getElementById('solModalCta');

  let lastFocusedEl = null;

  function openSolutionModal(id, triggerEl) {
    const sol = byId[id];
    if (!sol || !modal) return;

    lastFocusedEl = triggerEl || document.activeElement;

    if (modalImg) {
      modalImg.src = sol.image;
      modalImg.alt = sol.alt;
    }
    if (modalBadge) modalBadge.textContent = 'GIẢI PHÁP ' + sol.id;
    if (modalCategory) modalCategory.textContent = sol.category;
    if (modalTitle) modalTitle.textContent = sol.id + '. ' + sol.title;
    if (modalSummary) modalSummary.textContent = sol.description;
    if (modalScope) {
      modalScope.innerHTML = sol.scope
        .map(function (line) {
          return '<li>' + escapeHtml(line) + '</li>';
        })
        .join('');
    }
    if (modalAudience) modalAudience.textContent = sol.audience;
    if (modalCta) modalCta.setAttribute('href', buildContactUrl(sol));

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    if (modalDialog) {
      setTimeout(function () {
        modalDialog.focus({ preventScroll: true });
      }, 40);
    }
  }

  function closeSolutionModal() {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
  }

  document.addEventListener('click', function (e) {
    const openBtn = e.target.closest('[data-open-detail]');
    if (openBtn) {
      e.preventDefault();
      openSolutionModal(openBtn.getAttribute('data-open-detail'), openBtn);
      return;
    }

    const closeBtn = e.target.closest('[data-close-sol-modal]');
    if (closeBtn) {
      e.preventDefault();
      closeSolutionModal();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal && modal.classList.contains('is-open')) {
      closeSolutionModal();
    }
  });

  /* --------------------------------------------------------------------------
     3. 5-Step Timeline Scroll Reveal Observer
     -------------------------------------------------------------------------- */
  const timeline = document.getElementById('solTimeline');
  if (timeline) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      timeline.classList.add('is-visible');
    } else {
      const timelineObs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              timeline.classList.add('is-visible');
              timelineObs.unobserve(timeline);
            }
          });
        },
        { threshold: 0.18, rootMargin: '0px 0px -40px 0px' }
      );
      timelineObs.observe(timeline);
    }
  }

  /* --------------------------------------------------------------------------
     4. Smooth Anchor Scroll for Internal #section-solutions CTA
     -------------------------------------------------------------------------- */
  document.querySelectorAll('.sol-page a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      const targetId = link.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const target = document.querySelector(targetId);
      if (!target) return;
      e.preventDefault();
      const headerH = document.getElementById('siteHeader')
        ? document.getElementById('siteHeader').offsetHeight
        : 80;
      const top = target.getBoundingClientRect().top + window.scrollY - headerH - 12;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: reducedMotion ? 'auto' : 'smooth'
      });
    });
  });

  /* Support optional URL hash/query deep-link (?giai-phap=01..08) */
  const params = new URLSearchParams(window.location.search);
  const requested = params.get('giai-phap');
  if (requested && byId[requested]) {
    selectSolution(requested, { force: true });
  }
})();
