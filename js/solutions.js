/* ============================================================================
   CASIC.VN — GIỚI THIỆU GIẢI PHÁP (Interactive Solution Showcase & Modal)
   - Dữ liệu nguyên văn 08 nhóm dịch vụ & giải pháp từ casic.vn (Thư ngỏ 2026)
   - Desktop: Hover intent + Click + Keyboard Arrow switching (Zero page reload)
   - Mobile/Tablet (<= 960px): Synchronized Interactive Accordion
   - Accessible Solution Detail Modal + Focus Restore
   - Scroll-triggered 5-Step Timeline & Reveal Observer (prefers-reduced-motion safe)
   ============================================================================ */

(function () {
  'use strict';

  const SOLUTIONS = [
    {
      id: '01',
      title: 'Tư vấn và phát triển tài sản trí tuệ',
      category: 'Sở hữu trí tuệ',
      image: 'image/solutions/01-tai-san-tri-tue.jpg',
      alt: 'Tư vấn và phát triển tài sản trí tuệ tại CASIC TP. Cần Thơ',
      description: '',
      items: [
        {
          label: 'Nhãn hiệu:',
          text: 'Tư vấn lập hồ sơ đăng ký nhãn hiệu thông thường, nhãn hiệu tập thể, nhãn hiệu chứng nhận, gia hạn văn bằng, sửa đổi đơn/văn bằng, chuyển nhượng đơn/văn bằng, li-xăng, cấp phó bản.'
        },
        {
          label: 'Kiểu dáng công nghiệp:',
          text: 'Tư vấn lập hồ sơ đăng ký, gia hạn văn bằng, sửa đổi đơn/văn bằng, chuyển nhượng đơn/văn bằng, li-xăng, cấp phó bản.'
        },
        {
          label: 'Sáng chế/Giải pháp hữu ích:',
          text: 'Tư vấn lập hồ sơ đăng ký, sửa đổi đơn/văn bằng, chuyển nhượng đơn/văn bằng, cấp phó bản, duy trì hiệu lực hàng năm.'
        },
        {
          label: 'Quyền tác giả (bản quyền):',
          text: 'Tư vấn đăng ký cho: tác phẩm văn học và khoa học; sách, bài giảng; báo chí; âm nhạc; nhiếp ảnh; tác phẩm tạo hình; tác phẩm mỹ thuật ứng dụng; tác phẩm điện ảnh; tác phẩm sân khấu; chương trình máy tính; tác phẩm kiến trúc, bản vẽ, sơ đồ. Ngoài ra, CASIC còn tư vấn đăng ký quyền liên quan như: bản ghi âm; bản ghi hình; chương trình phát sóng,...'
        },
        {
          label: 'Khác:',
          text: 'Ngoài ra CASIC còn hỗ trợ tư vấn phát triển hệ thống nhận diện thương hiệu; tư vấn khai thác, bảo vệ, quản trị thương hiệu; tư vấn định giá, chuyển giao công nghệ và quản trị danh mục tài sản trí tuệ bền vững.'
        }
      ],
      audience: 'Doanh nghiệp, tổ chức nghiên cứu, tác giả sáng chế, hợp tác xã, cá nhân và dự án khởi nghiệp cần xác lập, bảo hộ và quản trị tài sản trí tuệ.',
      topic: 'Tư vấn Sở hữu trí tuệ'
    },
    {
      id: '02',
      title: 'Thiết kế đồ họa và nhận diện thương hiệu',
      category: 'Thiết kế & Thương hiệu',
      image: 'image/solutions/02-thiet-ke-thuong-hieu.jpg',
      alt: 'Thiết kế đồ họa và nhận diện thương hiệu chuyên nghiệp tại CASIC',
      description: '',
      items: [
        {
          label: 'Thiết kế đồ họa:',
          text: 'Tạo logo, banner, poster, brochure, bao bì sản phẩm, nhận diện thương hiệu.'
        },
        {
          label: 'Thiết kế website và giao diện người dùng (UI/UX):',
          text: 'Xây dựng giao diện web, app thân thiện, tối ưu trải nghiệm người dùng.'
        },
        {
          label: 'Thiết kế phần mềm quản lý và các phần mềm triển khai công việc theo yêu cầu:',
          text: 'Thực hiện xây dựng phần mềm theo yêu cầu quản lý của khách hàng.'
        },
        {
          label: 'Hỗ trợ các giải pháp về công nghệ thông tin như:',
          text: 'Giải pháp liên quan đến thương mại điện tử, an toàn bảo mật thông tin.'
        }
      ],
      audience: 'Doanh nghiệp, startup, cơ sở sản xuất sản phẩm OCOP và đơn vị cần xây dựng bộ nhận diện thương hiệu, website và giải pháp phần mềm quản lý.',
      topic: 'Hợp tác phát triển'
    },
    {
      id: '03',
      title: 'Truyền thông đa phương tiện',
      category: 'Truyền thông & Nội dung số',
      image: 'image/solutions/03-truyen-thong-da-phuong-tien.jpg',
      alt: 'Dịch vụ truyền thông đa phương tiện và sản xuất nội dung số CASIC',
      description: '',
      items: [
        {
          label: 'Thiết kế đồ họa:',
          text: 'Thiết kế logo, bộ nhận diện thương hiệu, banner, poster, infographic, ấn phẩm truyền thông và bao bì sản phẩm…'
        },
        {
          label: 'Sản xuất nội dung đa phương tiện:',
          text: 'Sản xuất video, hình ảnh, thu âm, podcast, viết kịch bản và xử lý hậu kỳ; phục vụ các hoạt động truyền thông, quảng bá và xây dựng thương hiệu…'
        },
        {
          label: 'Truyền thông số:',
          text: 'Triển khai và quản lý truyền thông trên Facebook, Instagram, TikTok, Zalo; thực hiện quảng cáo trực tuyến (Facebook Ads, Google Ads, TikTok Ads), tối ưu SEO và email marketing…'
        },
        {
          label: 'Thiết kế website và giải pháp số:',
          text: 'Thiết kế website, giao diện web/app chuẩn UI/UX, tương thích đa thiết bị; phát triển phần mềm, hệ thống quản lý, giải pháp thương mại điện tử và bảo mật thông tin, hỗ trợ vận hành và truyền thông doanh nghiệp…'
        },
        {
          label: 'Dịch vụ khác theo yêu cầu.',
          text: ''
        }
      ],
      audience: 'Doanh nghiệp, cơ quan, tổ chức, sự kiện và thương hiệu địa phương có nhu cầu sản xuất nội dung đa phương tiện và đẩy mạnh truyền thông số.',
      topic: 'Hợp tác phát triển'
    },
    {
      id: '04',
      title: 'Chuyển đổi số và giải pháp phần mềm',
      category: 'Chuyển đổi số & Số hóa',
      image: 'image/solutions/04-chuyen-doi-so-phan-mem.jpg',
      alt: 'Chuyển đổi số, chỉnh lý và số hóa tài liệu chuyên nghiệp tại CASIC',
      description: '',
      items: [
        {
          label: 'Chỉnh lý tài liệu:',
          text: 'Phân loại, sắp xếp và hệ thống hóa tài liệu lưu trữ theo đúng quy chuẩn nghiệp vụ và quy định pháp luật hiện hành. Dịch vụ giúp chuẩn hóa quy trình quản lý hồ sơ, tối ưu hóa không gian lưu trữ, đồng thời đảm bảo việc tra cứu, truy xuất thông tin được thực hiện nhanh chóng, khoa học và hiệu quả.'
        },
        {
          label: 'Scan tài liệu:',
          text: 'Cung cấp giải pháp số hóa toàn diện cho mọi kích thước tài liệu từ khổ A5 đến A0 và các định dạng đặc thù. Sử dụng hệ thống máy quét tiên tiến, chúng tôi cam kết chất lượng hình ảnh sắc nét, bảo toàn tính nguyên bản và bảo mật tuyệt đối.'
        },
        {
          label: 'Nhập liệu và chuyển đổi dữ liệu:',
          text: 'Cung cấp giải pháp xử lý dữ liệu chuyên nghiệp thông qua phương thức nhập liệu thủ công chính xác hoặc chuyển đổi tự động linh hoạt. Chúng tôi giúp chuẩn hóa thông tin từ văn bản giấy sang hệ thống cơ sở dữ liệu số cấu trúc cao, đảm bảo tính bảo mật và sẵn sàng đáp ứng mọi nhu cầu khai thác thông tin của khách hàng.'
        },
        {
          label: 'Biên tập, định dạng tài liệu:',
          text: 'Hiệu đính, định dạng chuyên sâu các báo cáo khoa học, bài báo quốc tế và luận văn. Chúng tôi giúp chuẩn hóa hình thức và nội dung theo các tiêu chuẩn khắt khe, nâng cao sự chuyên nghiệp cho các sản phẩm trí tuệ.'
        }
      ],
      audience: 'Cơ quan nhà nước, viện nghiên cứu, trường đại học, doanh nghiệp và tổ chức có nhu cầu chỉnh lý, số hóa tài liệu và xây dựng cơ sở dữ liệu số.',
      topic: 'Hợp tác phát triển'
    },
    {
      id: '05',
      title: 'Đào tạo và nâng cao năng lực',
      category: 'Đào tạo & Bồi dưỡng',
      image: 'image/solutions/05-dao-tao-nang-luc.jpg',
      alt: 'Đào tạo nghiệp vụ và bồi dưỡng kỹ năng nâng cao năng lực tại CASIC',
      description: '',
      items: [
        {
          label: 'Đào tạo nghiệp vụ:',
          text: 'Phối hợp với các đơn vị có đủ tiêu chuẩn để tổ chức và cấp chứng nhận, các lớp về an toàn bức xạ, an toàn lao động và các chuyên đề về nghiệp vụ kỹ thuật khác.'
        },
        {
          label: 'Bồi dưỡng kỹ năng:',
          text: 'Trung tâm tổ chức và cấp Giấy chứng nhận các khóa bồi dưỡng kỹ năng, ứng dụng chuyển đổi số…'
        },
        {
          label: 'Đào tạo theo yêu cầu:',
          text: 'Đào tạo trọn gói theo yêu cầu của đơn vị.'
        }
      ],
      audience: 'Cán bộ quản lý, doanh nghiệp, cơ sở y tế – kỹ thuật, đội ngũ khởi nghiệp và tổ chức có nhu cầu đào tạo nghiệp vụ, bồi dưỡng kỹ năng có cấp chứng nhận.',
      topic: 'Đào tạo tập huấn'
    },
    {
      id: '06',
      title: 'Tổ chức sự kiện và hội thảo chuyên đề',
      category: 'Sự kiện & Triển lãm',
      image: 'image/solutions/06-to-chuc-su-kien.jpg',
      alt: 'Tổ chức sự kiện, hội chợ triển lãm và hội thảo chuyên đề CASIC',
      description: '',
      items: [
        {
          label: 'Thực hiện trọn gói các sự kiện (kế hoạch, chuẩn bị, thực hiện và quản lý):',
          text: 'Hội nghị, hội thảo, tọa đàm, triển lãm, hội chợ…'
        },
        {
          label: 'Hội chợ & Triển lãm (Trade Shows & Exhibitions):',
          text: 'Thiết kế, thi công gian hàng và quản lý sự kiện trưng bày sản phẩm/thương mại.'
        },
        {
          label: 'Sự kiện Trực tuyến & Kết hợp (Virtual & Hybrid Events):',
          text: 'Tổ chức sự kiện trên nền tảng số hoặc kết hợp giữa trực tiếp và trực tuyến.'
        }
      ],
      audience: 'Sở ngành, địa phương, hiệp hội, doanh nghiệp và đối tác cần tổ chức hội nghị, hội thảo, triển lãm công nghệ hoặc sự kiện trực tuyến – kết hợp.',
      topic: 'Tổ chức sự kiện'
    },
    {
      id: '07',
      title: 'Truy xuất nguồn gốc & kết nối cung cầu',
      category: 'Truy xuất & Tiêu chuẩn',
      image: 'image/solutions/07-truy-xuat-nguon-goc.jpg',
      alt: 'Truy xuất nguồn gốc mã số mã vạch, QR Code và chứng nhận VietGAP, HACCP',
      description: '',
      items: [
        {
          label: 'Mã số mã vạch:',
          text: 'Khảo sát nhu cầu, tư vấn lựa chọn loại mã MSMV phù hợp (8 số, 9 số hoặc 10 số) theo quy mô doanh nghiệp. Đồng thời, hỗ trợ chuẩn bị, nộp hồ sơ đăng ký, duy trì và cập nhật để đảm bảo sử dụng mã số mã vạch hiệu quả, đúng quy định.'
        },
        {
          label: 'QR Code/Tem chống hàng giả:',
          text: 'Khảo sát nhu cầu, xây dựng hệ thống dữ liệu sản phẩm (nguồn gốc, quy trình, thông tin liên quan); tạo mã và tích hợp vào bao bì, tem nhãn và hệ thống quản lý; cập nhật dữ liệu và duy trì để đảm bảo truy xuất nguồn gốc, minh bạch thông tin hiệu quả.'
        },
        {
          label: 'VietGAP, HACCP:',
          text: 'Khảo sát, thu thập các thông tin hiện trạng sản xuất; biên soạn hồ sơ và tổ chức đào tạo, tập huấn tại cơ sở; hỗ trợ đánh giá, hoàn thiện và kết nối chứng nhận để đảm bảo sản xuất an toàn, đúng quy định.'
        },
        {
          label: 'Dịch vụ khác theo yêu cầu.',
          text: ''
        }
      ],
      audience: 'Doanh nghiệp nông sản – thực phẩm, hợp tác xã, chủ thể OCOP và đơn vị sản xuất cần chuẩn hóa truy xuất nguồn gốc, MSMV và chứng nhận chất lượng.',
      topic: 'Hợp tác phát triển'
    },
    {
      id: '08',
      title: 'Thương mại hóa sản phẩm',
      category: 'Thư viện số & Thương mại hóa',
      image: 'image/solutions/08-thuong-mai-hoa.jpg',
      alt: 'Thư viện số và thương mại hóa sản phẩm khởi nghiệp đổi mới sáng tạo CASIC',
      description: '',
      items: [
        {
          label: 'Thư viện số (Digital Library):',
          text: 'Cung cấp nền tảng số chia sẻ tài liệu về khoa học công nghệ và các lĩnh vực khác, gồm Mua và Bán tài liệu.'
        },
        {
          label: 'Thương mại hóa sản phẩm KN & ĐMST (Commercialization Services):',
          text: 'Thực hiện thương mại hóa các sản phẩm được đăng tải lên sàn giao dịch khoa học và công nghệ và các sản phẩm khởi nghiệp, đổi mới sáng tạo của thành phố Cần Thơ.'
        }
      ],
      audience: 'Doanh nghiệp khởi nghiệp đổi mới sáng tạo, viện nghiên cứu, trường đại học, nhà khoa học và đơn vị có sản phẩm cần thương mại hóa trên sàn giao dịch KH&CN.',
      topic: 'Hỗ trợ khởi nghiệp'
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
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderItemsHtml(items) {
    return (items || [])
      .map(function (entry) {
        const lbl = entry.label ? '<strong>' + escapeHtml(entry.label) + (entry.text ? ' ' : '') + '</strong>' : '';
        const txt = entry.text ? escapeHtml(entry.text) : '';
        return '<li>' + lbl + txt + '</li>';
      })
      .join('');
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
    const bulletsHtml = renderItemsHtml(sol.items);

    slot.innerHTML =
      '<div class="sol-mobile-card">' +
      '<div class="sol-mobile-card__media">' +
      '<img src="' + escapeHtml(sol.image) + '" alt="' + escapeHtml(sol.alt) + '" loading="lazy">' +
      '<div class="sol-stage__media-badges">' +
      '<span class="sol-stage__index-pill">GIẢI PHÁP ' + sol.id + '</span>' +
      '<span class="sol-stage__cat-pill">' + escapeHtml(sol.category) + '</span>' +
      '</div>' +
      '</div>' +
      '<ul class="sol-stage__highlights">' + bulletsHtml + '</ul>' +
      '<div class="sol-mobile-card__actions">' +
      '<a class="sol-btn sol-btn--gold" href="' + buildContactUrl(sol) + '">' +
      '<span>Liên hệ tư vấn ngay</span>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true">' +
      '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>' +
      '</svg>' +
      '</a>' +
      '<button type="button" class="sol-stage__consult-link" data-open-detail="' + sol.id + '">' +
      '<span>Xem tổng quan đầy đủ</span>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>' +
      '</svg>' +
      '</button>' +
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
    if (stageDesc) {
      stageDesc.textContent = sol.description || '';
      stageDesc.hidden = !sol.description;
    }
    if (stageHighlights) {
      stageHighlights.innerHTML = renderItemsHtml(sol.items);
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
     2. Accessible Solution Detail Modal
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
    if (modalSummary) {
      modalSummary.textContent = 'Danh mục dịch vụ & giải pháp chính thức của Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC).';
    }
    if (modalScope) {
      modalScope.innerHTML = renderItemsHtml(sol.items);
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
  } else {
    applyStageContent(SOLUTIONS[0]);
  }
})();
