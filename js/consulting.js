/* ============================================================================
   CASIC.VN — TƯ VẤN GIẢI PHÁP Interactive Controller (js/consulting.js)
   - 06 Solution Consulting Cards -> Interactive Detail Modal + Pre-fill CTA
   - Consultation Registration Form Modal (6-field strict validation + API-ready)
   - Honest API handling: real POST when window.CASIC_CONSULT_API_URL is set,
     never fakes backend delivery when endpoint is not configured
   - Scroll-triggered 5-Step Timeline observer (prefers-reduced-motion safe)
   ============================================================================ */

(function () {
  'use strict';

  const CONSULT_API_ENDPOINT = window.CASIC_CONSULT_API_URL || null;

  const SOLUTION_DETAILS = {
    '01': {
      badge: 'GIẢI PHÁP 01 • SỞ HỮU TRÍ TUỆ',
      title: 'TƯ VẤN VÀ PHÁT TRIỂN TÀI SẢN TRÍ TUỆ',
      domainValue: 'Tư vấn và phát triển tài sản trí tuệ',
      overviewLink: 'gioi-thieu-giai-phap.html?giai-phap=01',
      image: 'image/solutions/01-tai-san-tri-tue.jpg',
      alt: 'Tư vấn và phát triển tài sản trí tuệ tại CASIC TP. Cần Thơ',
      lead: 'Dành cho doanh nghiệp, tổ chức nghiên cứu, tác giả sáng chế, hợp tác xã, cá nhân và dự án khởi nghiệp cần xác lập, bảo hộ và quản trị tài sản trí tuệ.',
      scope: [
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
      ]
    },
    '02': {
      badge: 'GIẢI PHÁP 02 • THIẾT KẾ & THƯƠNG HIỆU',
      title: 'THIẾT KẾ ĐỒ HỌA VÀ NHẬN DIỆN THƯƠNG HIỆU',
      domainValue: 'Thiết kế đồ họa và nhận diện thương hiệu',
      overviewLink: 'gioi-thieu-giai-phap.html?giai-phap=02',
      image: 'image/solutions/02-thiet-ke-thuong-hieu.jpg',
      alt: 'Thiết kế đồ họa và nhận diện thương hiệu chuyên nghiệp tại CASIC',
      lead: 'Dành cho doanh nghiệp, startup, cơ sở sản xuất sản phẩm OCOP và đơn vị cần xây dựng bộ nhận diện thương hiệu, website và giải pháp phần mềm quản lý.',
      scope: [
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
      ]
    },
    '03': {
      badge: 'GIẢI PHÁP 03 • TRUYỀN THÔNG & NỘI DUNG SỐ',
      title: 'TRUYỀN THÔNG ĐA PHƯƠNG TIỆN',
      domainValue: 'Truyền thông đa phương tiện',
      overviewLink: 'gioi-thieu-giai-phap.html?giai-phap=03',
      image: 'image/solutions/03-truyen-thong-da-phuong-tien.jpg',
      alt: 'Dịch vụ truyền thông đa phương tiện và sản xuất nội dung số CASIC',
      lead: 'Dành cho doanh nghiệp, cơ quan, tổ chức, sự kiện và thương hiệu địa phương có nhu cầu sản xuất nội dung đa phương tiện và đẩy mạnh truyền thông số.',
      scope: [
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
      ]
    },
    '04': {
      badge: 'GIẢI PHÁP 04 • CHUYỂN ĐỔI SỐ & SỐ HÓA',
      title: 'CHUYỂN ĐỔI SỐ VÀ GIẢI PHÁP PHẦN MỀM',
      domainValue: 'Chuyển đổi số và giải pháp phần mềm',
      overviewLink: 'gioi-thieu-giai-phap.html?giai-phap=04',
      image: 'image/solutions/04-chuyen-doi-so-phan-mem.jpg',
      alt: 'Chuyển đổi số, chỉnh lý và số hóa tài liệu chuyên nghiệp tại CASIC',
      lead: 'Dành cho cơ quan nhà nước, viện nghiên cứu, trường đại học, doanh nghiệp và tổ chức có nhu cầu chỉnh lý, số hóa tài liệu và xây dựng cơ sở dữ liệu số.',
      scope: [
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
      ]
    },
    '05': {
      badge: 'GIẢI PHÁP 05 • ĐÀO TẠO & BỒI DƯỠNG',
      title: 'ĐÀO TẠO VÀ NÂNG CAO NĂNG LỰC',
      domainValue: 'Đào tạo và nâng cao năng lực',
      overviewLink: 'gioi-thieu-giai-phap.html?giai-phap=05',
      image: 'image/solutions/05-dao-tao-nang-luc.jpg',
      alt: 'Đào tạo nghiệp vụ và bồi dưỡng kỹ năng nâng cao năng lực tại CASIC',
      lead: 'Dành cho cán bộ quản lý, doanh nghiệp, cơ sở y tế – kỹ thuật, đội ngũ khởi nghiệp và tổ chức có nhu cầu đào tạo nghiệp vụ, bồi dưỡng kỹ năng có cấp chứng nhận.',
      scope: [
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
      ]
    },
    '06': {
      badge: 'GIẢI PHÁP 06 • SỰ KIỆN & TRIỂN LÃM',
      title: 'TỔ CHỨC SỰ KIỆN VÀ HỘI THẢO CHUYÊN ĐỀ',
      domainValue: 'Tổ chức sự kiện và hội thảo chuyên đề',
      overviewLink: 'gioi-thieu-giai-phap.html?giai-phap=06',
      image: 'image/solutions/06-to-chuc-su-kien.jpg',
      alt: 'Tổ chức sự kiện, hội chợ triển lãm và hội thảo chuyên đề CASIC',
      lead: 'Dành cho sở ngành, địa phương, hiệp hội, doanh nghiệp và đối tác cần tổ chức hội nghị, hội thảo, triển lãm công nghệ hoặc sự kiện trực tuyến – kết hợp.',
      scope: [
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
      ]
    },
    '07': {
      badge: 'GIẢI PHÁP 07 • TRUY XUẤT & TIÊU CHUẨN',
      title: 'TRUY XUẤT NGUỒN GỐC & KẾT NỐI CUNG CẦU',
      domainValue: 'Truy xuất nguồn gốc & kết nối cung cầu',
      overviewLink: 'gioi-thieu-giai-phap.html?giai-phap=07',
      image: 'image/solutions/07-truy-xuat-nguon-goc.jpg',
      alt: 'Truy xuất nguồn gốc mã số mã vạch, QR Code và chứng nhận VietGAP, HACCP',
      lead: 'Dành cho doanh nghiệp nông sản – thực phẩm, hợp tác xã, chủ thể OCOP và đơn vị sản xuất cần chuẩn hóa truy xuất nguồn gốc, MSMV và chứng nhận chất lượng.',
      scope: [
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
      ]
    },
    '08': {
      badge: 'GIẢI PHÁP 08 • THƯ VIỆN SỐ & THƯƠNG MẠI HÓA',
      title: 'THƯƠNG MẠI HÓA SẢN PHẨM',
      domainValue: 'Thương mại hóa sản phẩm',
      overviewLink: 'gioi-thieu-giai-phap.html?giai-phap=08',
      image: 'image/solutions/08-thuong-mai-hoa.jpg',
      alt: 'Thư viện số và thương mại hóa sản phẩm khởi nghiệp đổi mới sáng tạo CASIC',
      lead: 'Dành cho doanh nghiệp khởi nghiệp đổi mới sáng tạo, viện nghiên cứu, trường đại học, nhà khoa học và đơn vị có sản phẩm cần thương mại hóa trên sàn giao dịch KH&CN.',
      scope: [
        {
          label: 'Thư viện số (Digital Library):',
          text: 'Cung cấp nền tảng số chia sẻ tài liệu về khoa học công nghệ và các lĩnh vực khác, gồm Mua và Bán tài liệu.'
        },
        {
          label: 'Thương mại hóa sản phẩm KN & ĐMST (Commercialization Services):',
          text: 'Thực hiện thương mại hóa các sản phẩm được đăng tải lên sàn giao dịch khoa học và công nghệ và các sản phẩm khởi nghiệp, đổi mới sáng tạo của thành phố Cần Thơ.'
        }
      ]
    }
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* --------------------------------------------------------------------------
     1. Modal Manager (Solution Detail Modal & Consultation Registration Modal)
     -------------------------------------------------------------------------- */
  const solModal = document.getElementById('csSolutionModal');
  const consultModal = document.getElementById('csConsultModal');
  const domainSelect = document.getElementById('csDomain');
  const fullNameInput = document.getElementById('csFullName');

  let activeModal = null;
  let lastTriggerEl = null;

  function openModal(modalEl, triggerEl) {
    if (!modalEl) return;
    if (activeModal && activeModal !== modalEl) {
      activeModal.classList.remove('is-open');
      activeModal.setAttribute('aria-hidden', 'true');
    }
    lastTriggerEl = triggerEl || document.activeElement;
    activeModal = modalEl;
    modalEl.classList.add('is-open');
    modalEl.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const dialog = modalEl.querySelector('.cs-modal__dialog');
    if (dialog) {
      setTimeout(function () {
        if (modalEl === consultModal && fullNameInput) {
          fullNameInput.focus({ preventScroll: true });
        } else {
          dialog.focus({ preventScroll: true });
        }
      }, 50);
    }
  }

  function closeModal(modalEl) {
    const target = modalEl || activeModal;
    if (!target || !target.classList.contains('is-open')) return;
    target.classList.remove('is-open');
    target.setAttribute('aria-hidden', 'true');
    if (activeModal === target) activeModal = null;
    document.body.style.overflow = '';
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
  }

  function openSolutionDetail(id, triggerEl) {
    const data = SOLUTION_DETAILS[id];
    if (!data || !solModal) return;

    const img = document.getElementById('csSolModalImg');
    const badge = document.getElementById('csSolModalBadge');
    const title = document.getElementById('csSolModalTitle');
    const lead = document.getElementById('csSolModalLead');
    const scope = document.getElementById('csSolModalScope');
    const consultBtn = document.getElementById('csSolModalConsultBtn');
    const overviewLink = document.getElementById('csSolModalOverviewLink');

    if (img) { img.src = data.image; img.alt = data.alt; }
    if (badge) badge.textContent = data.badge;
    if (title) title.textContent = data.title;
    if (lead) lead.textContent = data.lead;
    if (scope) {
      scope.innerHTML = data.scope.map(function (item) {
        if (typeof item === 'string') return '<li>' + escapeHtml(item) + '</li>';
        const lbl = item.label ? '<strong>' + escapeHtml(item.label) + (item.text ? ' ' : '') + '</strong>' : '';
        const txt = item.text ? escapeHtml(item.text) : '';
        return '<li>' + lbl + txt + '</li>';
      }).join('');
    }
    if (consultBtn) consultBtn.setAttribute('data-prefill-domain', data.domainValue);
    if (overviewLink) overviewLink.setAttribute('href', data.overviewLink);

    openModal(solModal, triggerEl);
  }

  function openConsultForm(prefillDomain, triggerEl) {
    if (domainSelect && prefillDomain) {
      const hasOpt = Array.from(domainSelect.options).some(function (o) {
        return o.value === prefillDomain;
      });
      if (hasOpt) domainSelect.value = prefillDomain;
    }
    openModal(consultModal, triggerEl);
  }

  // Event delegation for Cards, Detail CTA, Consult CTAs & Modal Close
  document.addEventListener('click', function (e) {
    const closeBtn = e.target.closest('[data-close-cs-modal]');
    if (closeBtn) {
      e.preventDefault();
      const targetId = closeBtn.getAttribute('data-close-cs-modal');
      closeModal(targetId ? document.getElementById(targetId) : activeModal);
      return;
    }

    const consultTrigger = e.target.closest('[data-open-consult]');
    if (consultTrigger) {
      e.preventDefault();
      openConsultForm(consultTrigger.getAttribute('data-prefill-domain') || '', consultTrigger);
      return;
    }

    const modalConsultBtn = e.target.closest('#csSolModalConsultBtn');
    if (modalConsultBtn) {
      e.preventDefault();
      const domain = modalConsultBtn.getAttribute('data-prefill-domain') || '';
      openConsultForm(domain, modalConsultBtn);
      return;
    }

    const openSolBtn = e.target.closest('[data-open-sol]');
    if (openSolBtn) {
      e.preventDefault();
      openSolutionDetail(openSolBtn.getAttribute('data-open-sol'), openSolBtn);
      return;
    }

    const card = e.target.closest('[data-sol-card]');
    if (card && !e.target.closest('a, button')) {
      openSolutionDetail(card.getAttribute('data-sol-card'), card);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && activeModal) {
      closeModal(activeModal);
    }
  });

  /* --------------------------------------------------------------------------
     2. Consultation Registration Form Validation & Honest API-Ready Handler
     -------------------------------------------------------------------------- */
  const form = document.getElementById('csConsultForm');
  const submitBtn = document.getElementById('csSubmitBtn');
  const submitLabel = document.getElementById('csSubmitLabel');
  const statusBox = document.getElementById('csFormStatus');
  let isSubmitting = false;

  const validators = {
    csFullName: function (v) {
      if (!v.trim()) return 'Vui lòng nhập họ và tên.';
      if (v.trim().length < 2) return 'Họ và tên cần ít nhất 2 ký tự.';
      return '';
    },
    csOrgName: function (v) {
      if (!v.trim()) return 'Vui lòng nhập tên doanh nghiệp hoặc tổ chức.';
      if (v.trim().length < 2) return 'Tên doanh nghiệp / tổ chức cần ít nhất 2 ký tự.';
      return '';
    },
    csEmail: function (v) {
      if (!v.trim()) return 'Vui lòng nhập địa chỉ email.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())) {
        return 'Địa chỉ email chưa đúng định dạng (ví dụ: ten@doanhnghiep.vn).';
      }
      return '';
    },
    csPhone: function (v) {
      const cleaned = v.replace(/[\s.\-()]/g, '');
      if (!cleaned) return 'Vui lòng nhập số điện thoại liên hệ.';
      if (!/^(\+84|0)[0-9]{8,10}$/.test(cleaned)) {
        return 'Số điện thoại không hợp lệ (cần 9–11 chữ số, bắt đầu bằng 0 hoặc +84).';
      }
      return '';
    },
    csDomain: function (v) {
      if (!v.trim()) return 'Vui lòng chọn lĩnh vực cần tư vấn.';
      return '';
    },
    csNeed: function (v) {
      if (!v.trim()) return 'Vui lòng mô tả nội dung nhu cầu tư vấn.';
      if (v.trim().length < 15) {
        return 'Vui lòng mô tả tối thiểu 15 ký tự để CASIC nắm rõ nhu cầu của doanh nghiệp.';
      }
      return '';
    }
  };

  function validateField(id) {
    const input = document.getElementById(id);
    const errEl = document.getElementById(id + 'Error');
    if (!input || !validators[id]) return true;
    const msg = validators[id](input.value);
    input.classList.toggle('is-invalid', Boolean(msg));
    input.setAttribute('aria-invalid', String(Boolean(msg)));
    if (errEl) errEl.textContent = msg;
    return !msg;
  }

  function showFormStatus(type, html) {
    if (!statusBox) return;
    statusBox.className = 'cs-form-status is-visible cs-form-status--' + type;
    statusBox.innerHTML = html;
  }

  if (form) {
    Object.keys(validators).forEach(function (id) {
      const input = document.getElementById(id);
      if (!input) return;
      input.addEventListener('blur', function () { validateField(id); });
      input.addEventListener('input', function () {
        if (input.classList.contains('is-invalid')) validateField(id);
      });
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (isSubmitting) return;

      const checks = Object.keys(validators).map(validateField);
      if (checks.includes(false)) {
        const firstBad = form.querySelector('.is-invalid');
        if (firstBad) firstBad.focus();
        showFormStatus(
          'error',
          '<strong>Thông tin chưa hợp lệ:</strong> Vui lòng kiểm tra và hoàn thiện các trường bắt buộc được đánh dấu đỏ.'
        );
        return;
      }

      const payload = {
        fullName: document.getElementById('csFullName').value.trim(),
        organization: document.getElementById('csOrgName').value.trim(),
        email: document.getElementById('csEmail').value.trim(),
        phone: document.getElementById('csPhone').value.trim(),
        domain: document.getElementById('csDomain').value,
        need: document.getElementById('csNeed').value.trim(),
        source: 'tu-van-giai-phap.html',
        submittedAt: new Date().toISOString()
      };

      isSubmitting = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add('is-loading');
      }
      if (submitLabel) submitLabel.textContent = 'ĐANG XỬ LÝ...';

      let didRedirect = false;
      try {
        let serverCode = '';
        let backendSynced = false;
        if (CONSULT_API_ENDPOINT) {
          const response = await fetch(CONSULT_API_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (!response.ok) throw new Error('HTTP ' + response.status);
          const respData = await response.json().catch(function () { return {}; });
          serverCode = (respData && (respData.bookingCode || respData.code || respData.id)) || '';
          backendSynced = true;
        }

        const receiptApi = window.CASIC_BOOKING_RECEIPT;
        if (receiptApi && typeof receiptApi.saveReceipt === 'function') {
          const saved = receiptApi.saveReceipt({
            code: serverCode,
            serviceType: 'consult',
            serviceLabel: 'Đăng ký tư vấn',
            customer: {
              fullName: payload.fullName,
              phone: payload.phone,
              email: payload.email,
              organization: payload.organization
            },
            schedule: {
              date: '',
              dateDisplay: '',
              startTime: '',
              endTime: '',
              timeDisplay: ''
            },
            location: {
              facilityName: '',
              roomName: '',
              address: '',
              mode: 'onsite',
              modeLabel: 'CASIC sẽ liên hệ thống nhất lịch & hình thức'
            },
            details: {
              domainTitle: payload.domain,
              advisorName: 'CASIC phân công chuyên viên phù hợp',
              content: payload.need
            },
            sourcePage: 'tu-van-giai-phap.html',
            backendSynced: backendSynced,
            apiEndpoint: CONSULT_API_ENDPOINT || '/api/bookings/consult'
          });
          didRedirect = true;
          window.location.href = receiptApi.buildSuccessUrl(saved.code);
          return;
        }

        showFormStatus(
          'success',
          '<strong>Đăng ký tư vấn thành công!</strong> CASIC đã tiếp nhận yêu cầu của đơn vị và sẽ liên hệ trao đổi trong thời gian sớm nhất.'
        );
        form.reset();
      } catch (err) {
        showFormStatus(
          'error',
          '<strong>Không thể gửi yêu cầu lúc này.</strong> Vui lòng thử lại sau hoặc liên hệ trực tiếp CASIC qua hotline <a href="tel:02923824031" style="text-decoration:underline;font-weight:700;">02923 824 031</a> / email <a href="mailto:casic@cantho.gov.vn" style="text-decoration:underline;font-weight:700;">casic@cantho.gov.vn</a>.'
        );
      } finally {
        if (!didRedirect) {
          isSubmitting = false;
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.classList.remove('is-loading');
          }
          if (submitLabel) submitLabel.textContent = 'GỬI YÊU CẦU';
        }
      }
    });
  }

  /* --------------------------------------------------------------------------
     3. 5-Step Timeline Scroll Reveal Observer & Smooth Internal Anchor Scroll
     -------------------------------------------------------------------------- */
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timeline = document.getElementById('csTimeline');
  if (timeline) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      timeline.classList.add('is-visible');
    } else {
      const obs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              timeline.classList.add('is-visible');
              obs.unobserve(timeline);
            }
          });
        },
        { threshold: 0.16, rootMargin: '0px 0px -40px 0px' }
      );
      obs.observe(timeline);
    }
  }

  document.querySelectorAll('.cs-page a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      const id = link.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const headerH = document.getElementById('siteHeader')
        ? document.getElementById('siteHeader').offsetHeight
        : 80;
      const top = target.getBoundingClientRect().top + window.scrollY - headerH - 12;
      window.scrollTo({ top: Math.max(0, top), behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  });

  // Optional query trigger (?dang-ky=1 or ?linh-vuc=...)
  const params = new URLSearchParams(window.location.search);
  if (params.get('dang-ky') === '1') {
    openConsultForm(params.get('linh-vuc') || '');
  }
})();
