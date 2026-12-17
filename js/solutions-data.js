/* ============================================================================
   CASIC.VN — Shared Official 08 Solutions Data (js/solutions-data.js)
   - Dữ liệu nguyên văn 08 nhóm dịch vụ & giải pháp từ casic.vn (Thư ngỏ 2026)
   - Dùng chung cho trang danh mục (gioi-thieu-giai-phap.html) và trang chi tiết
     phẳng riêng biệt (chi-tiet-giai-phap.html) — KHÔNG tạo dữ liệu giả.
   ============================================================================ */

(function (global) {
  'use strict';

  const SOLUTIONS = [
    {
      id: '01',
      slug: 'tai-san-tri-tue',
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
      slug: 'thiet-ke-nhan-dien-thuong-hieu',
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
      slug: 'truyen-thong-da-phuong-tien',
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
      slug: 'chuyen-doi-so-phan-mem',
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
      slug: 'dao-tao-nang-cao-nang-luc',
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
      slug: 'to-chuc-su-kien-hoi-thao',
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
      slug: 'truy-xuat-nguon-goc-ket-noi-cung-cau',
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
      slug: 'thuong-mai-hoa-san-pham',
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

  function getLiveList(opts) {
    if (global.CASIC_FRONTEND_SERVICES && typeof global.CASIC_FRONTEND_SERVICES.getMergedServices === 'function') {
      return global.CASIC_FRONTEND_SERVICES.getMergedServices(SOLUTIONS, opts);
    }
    return SOLUTIONS.slice();
  }

  function normalizeId(raw) {
    if (raw == null) return '';
    const trimmed = String(raw).trim();
    if (/^\d+$/.test(trimmed)) {
      return trimmed.padStart(2, '0');
    }
    return trimmed.toLowerCase();
  }

  function getByIdOrSlug(key, opts) {
    const norm = normalizeId(key);
    if (!norm) return null;
    const list = getLiveList(opts);
    return (
      list.find(function (item) {
        return item.id === norm || String(item.adminId || '').toLowerCase() === norm || String(item.slug || '').toLowerCase() === norm;
      }) || null
    );
  }

  function buildDetailUrl(sol) {
    if (!sol) return 'chi-tiet-giai-phap.html?id=01';
    return 'chi-tiet-giai-phap.html?id=' + encodeURIComponent(sol.id);
  }

  function buildContactUrl(sol) {
    if (!sol) return 'dat-lich.html?service=consult';
    return (
      'dat-lich.html?service=consult&solution=' +
      encodeURIComponent(sol.id)
    );
  }

  function buildBackCatalogUrl(sol) {
    if (!sol) return 'gioi-thieu-giai-phap.html#section-solutions';
    return 'gioi-thieu-giai-phap.html?giai-phap=' + encodeURIComponent(sol.id) + '#section-solutions';
  }

  global.CASIC_SOLUTIONS = {
    list: SOLUTIONS,
    getLiveList: getLiveList,
    getByIdOrSlug: getByIdOrSlug,
    buildDetailUrl: buildDetailUrl,
    buildContactUrl: buildContactUrl,
    buildBackCatalogUrl: buildBackCatalogUrl
  };
})(window);
