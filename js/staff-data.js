/* ==========================================================================
   CASIC.VN — Shared Official Staff Dataset (31 Members)
   Single source of truth used by both about.html (directory) & nhan-su.html (profile detail).
   Data synced verbatim from official CASIC personnel roster (casic.vn).
   ========================================================================== */

(function (global) {
  'use strict';

  const RAW_STAFF_LIST = [
    /* --- BAN GIÁM ĐỐC (04) --- */
    {
      id: 1,
      stt: '01',
      name: 'Vũ Minh Hải',
      role: 'Giám đốc CASIC',
      group: 'leadership',
      category: 'Ban Giám đốc',
      tag: 'Chính sách & Chiến lược',
      img: 'image/staff/Doi_Ngu_1.jpg',
      degree: 'Thạc sĩ Khoa học môi trường',
      exp: 'Hơn 20 năm quản lý nhà nước về Khoa học Công nghệ, Đổi mới sáng tạo và Chuyển đổi số.',
      strength: 'Quản trị chiến lược, Phát triển Khoa học và Công nghệ; Khởi nghiệp và Đổi mới sáng tạo; Tư vấn chính sách và kết nối mạng lưới quốc tế.',
      isDirector: true
    },
    {
      id: 2,
      stt: '02',
      name: 'Lê Nguyễn Trung Khanh',
      role: 'Phó Giám đốc CASIC',
      group: 'leadership',
      category: 'Ban Giám đốc',
      tag: 'Hệ sinh thái ĐMST',
      img: 'image/staff/Doi_Ngu_2.jpg',
      degree: 'Thạc sĩ Khoa học môi trường',
      exp: 'Tư vấn xây dựng và phát triển hệ sinh thái khởi nghiệp đổi mới sáng tạo TP. Cần Thơ và vùng ĐBSCL.',
      strength: 'Khởi nghiệp sáng tạo, Đổi mới sáng tạo, điều phối chương trình hỗ trợ startup.'
    },
    {
      id: 3,
      stt: '03',
      name: 'Nguyễn Thanh Điền',
      role: 'Phó Giám đốc CASIC',
      group: 'leadership',
      category: 'Ban Giám đốc',
      tag: 'Hạ tầng số & CNTT',
      img: 'image/staff/Doi_Ngu_3.jpg',
      degree: 'Thạc sĩ Khoa học máy tính',
      exp: 'Hơn 10 năm kinh nghiệm trong lĩnh vực an toàn và an ninh thông tin; điều hành hạ tầng số và an toàn mạng.',
      strength: 'Quản trị tri thức, An toàn thông tin; Tư vấn, thiết kế hệ thống Machine Learning và chuyển đổi số.'
    },
    {
      id: 4,
      stt: '04',
      name: 'Huỳnh Tấn Vụ',
      role: 'Phó Giám đốc CASIC',
      group: 'leadership',
      category: 'Ban Giám đốc',
      tag: 'Kết nối doanh nghiệp',
      img: 'image/staff/Doi_Ngu_4.jpg',
      degree: 'Thạc sĩ Khoa học môi trường',
      exp: 'Kinh nghiệm kết nối cung cầu công nghệ và phát triển thị trường doanh nghiệp KH&CN.',
      strength: 'Thương mại hóa công nghệ, Kết nối doanh nghiệp và chuyển giao ứng dụng.'
    },

    /* --- CÁN BỘ QUẢN LÝ & KẾ TOÁN TRƯỞNG (06) --- */
    {
      id: 5,
      stt: '05',
      name: 'Lê Thị Ngọc Hương',
      role: 'Trưởng phòng',
      group: 'management',
      category: 'Quản lý phòng',
      tag: 'Giải pháp',
      img: 'image/staff/Doi_Ngu_5.jpg',
      degree: 'Thạc sĩ Quản lý kinh tế',
      exp: 'Phụ trách điều phối mảng dịch vụ giải pháp KH&CN, sở hữu trí tuệ và tổ chức sự kiện chuyên môn tại CASIC.',
      strength: 'Tư vấn pháp lý sở hữu trí tuệ, Tổ chức sự kiện.'
    },
    {
      id: 11,
      stt: '11',
      name: 'Nguyễn Thanh Tùng',
      role: 'Trưởng phòng',
      group: 'management',
      category: 'Quản lý phòng',
      tag: 'Nhân sự',
      img: 'image/staff/Doi_Ngu_11.jpg',
      degree: 'Cán bộ quản lý chuyên môn',
      exp: 'Phụ trách công tác tổ chức cán bộ, nhân sự và điều phối hoạt động hành chính tổng hợp tại CASIC.',
      strength: 'Quản trị nhân sự, điều hành tổ chức và phối hợp nội bộ.'
    },
    {
      id: 6,
      stt: '06',
      name: 'Phạm Chà My',
      role: 'Phó Trưởng phòng',
      group: 'management',
      category: 'Quản lý phòng',
      tag: 'Thông tin & Truyền thông',
      img: 'image/staff/Doi_Ngu_6.jpg',
      degree: 'Kỹ sư Kỹ thuật môi trường',
      exp: 'Phụ trách điều phối hoạt động thông tin KH&CN và truyền thông đa phương tiện tại Trung tâm.',
      strength: 'Kỹ thuật Truyền thông đa phương tiện, dữ liệu thông tin KH&CN.'
    },
    {
      id: 7,
      stt: '07',
      name: 'Lê Thị Thu Sương',
      role: 'Phó Trưởng phòng',
      group: 'management',
      category: 'Quản lý phòng',
      tag: 'Đổi mới sáng tạo',
      img: 'image/staff/Doi_Ngu_7.jpg',
      degree: 'Thạc sĩ Quản lý tài nguyên và môi trường',
      exp: 'Phụ trách triển khai các chương trình hỗ trợ khởi nghiệp, ươm tạo và kết nối hệ sinh thái đổi mới sáng tạo.',
      strength: 'Khởi nghiệp và Đổi mới sáng tạo.'
    },
    {
      id: 8,
      stt: '08',
      name: 'Đỗ Trần Nguyệt Khánh',
      role: 'Kế toán trưởng',
      group: 'management',
      category: 'Quản lý phòng',
      tag: 'Tài chính',
      img: 'image/staff/Doi_Ngu_8.jpg',
      degree: 'Cử nhân Kế toán',
      exp: 'Phụ trách công tác quản lý tài chính, kế toán hành chính sự nghiệp của Trung tâm.',
      strength: 'Tài chính – Kế toán, quản trị ngân sách đơn vị sự nghiệp công lập.'
    },
    {
      id: 9,
      stt: '09',
      name: 'Nguyễn Thúy Hằng',
      role: 'Phó Trưởng phòng',
      group: 'management',
      category: 'Quản lý phòng',
      tag: 'Hành chính',
      img: 'image/staff/Doi_Ngu_9.jpg',
      degree: 'Cử nhân Ngữ văn',
      exp: 'Phụ trách công tác hành chính – tổng hợp, văn phòng và điều phối thủ tục nội bộ tại CASIC.',
      strength: 'Hành chính văn phòng, tổng hợp và quản trị công vụ.'
    },

    /* --- CHUYÊN VIÊN ĐỔI MỚI SÁNG TẠO (06) --- */
    {
      id: 13,
      stt: '13',
      name: 'Nguyễn Thị Quỳnh Như',
      role: 'Chuyên viên Đổi mới sáng tạo',
      group: 'innovation',
      category: 'Đổi mới sáng tạo',
      tag: 'Đổi mới sáng tạo',
      img: 'image/staff/Doi_Ngu_13.jpg',
      strength: 'Hỗ trợ dự án khởi nghiệp, kết nối hoạt động đổi mới sáng tạo.'
    },
    {
      id: 20,
      stt: '20',
      name: 'Nguyễn Hoàng Anh Huy',
      role: 'Chuyên viên Đổi mới sáng tạo',
      group: 'innovation',
      category: 'Đổi mới sáng tạo',
      tag: 'Đổi mới sáng tạo',
      img: 'image/staff/Doi_Ngu_20.jpg',
      strength: 'Kết nối cộng đồng khởi nghiệp, hỗ trợ triển khai chương trình ĐMST.'
    },
    {
      id: 25,
      stt: '25',
      name: 'Trịnh Lý Hoàng Phúc',
      role: 'Chuyên viên Đổi mới sáng tạo',
      group: 'innovation',
      category: 'Đổi mới sáng tạo',
      tag: 'Đổi mới sáng tạo',
      img: 'image/staff/Doi_Ngu_25.jpg',
      strength: 'Phát triển hệ sinh thái khởi nghiệp và đổi mới sáng tạo.'
    },
    {
      id: 28,
      stt: '28',
      name: 'Nguyễn Anh Khôi',
      role: 'Chuyên viên Đổi mới sáng tạo',
      group: 'innovation',
      category: 'Đổi mới sáng tạo',
      tag: 'Đổi mới sáng tạo',
      img: 'image/staff/Doi_Ngu_28.jpg',
      strength: 'Hỗ trợ ươm tạo dự án, hoạt động đổi mới sáng tạo.'
    },
    {
      id: 29,
      stt: '29',
      name: 'Trần Thị Minh Thư',
      role: 'Chuyên viên Đổi mới sáng tạo',
      group: 'innovation',
      category: 'Đổi mới sáng tạo',
      tag: 'Đổi mới sáng tạo',
      img: 'image/staff/Doi_Ngu_29.jpg',
      strength: 'Tư vấn, đồng hành cùng dự án khởi nghiệp sáng tạo.'
    },
    {
      id: 30,
      stt: '30',
      name: 'Trần Vũ Diễm My',
      role: 'Chuyên viên Đổi mới sáng tạo',
      group: 'innovation',
      category: 'Đổi mới sáng tạo',
      tag: 'Đổi mới sáng tạo',
      img: 'image/staff/Doi_Ngu_30.jpg',
      strength: 'Kết nối nguồn lực và triển khai các chương trình ĐMST.'
    },

    /* --- CHUYÊN VIÊN GIẢI PHÁP & ĐÀO TẠO (06) --- */
    {
      id: 10,
      stt: '10',
      name: 'Nguyễn Ngọc Thủy Tiên',
      role: 'Chuyên viên Đào tạo',
      group: 'solutions',
      category: 'Giải pháp & Đào tạo',
      tag: 'Giải pháp',
      img: 'image/staff/Doi_Ngu_10.jpg',
      degree: 'Thạc sĩ Quản lý kinh tế',
      exp: 'Triển khai các hoạt động đào tạo, bồi dưỡng chuyên môn; phối hợp tổ chức hội thảo, sự kiện và biên soạn nội dung phục vụ chương trình tập huấn.',
      strength: 'Đào tạo – tập huấn; tổ chức hội thảo, sự kiện; truyền thông và kết nối doanh nghiệp.'
    },
    {
      id: 16,
      stt: '16',
      name: 'Châu Thiện Ngọc',
      role: 'Chuyên viên Giải pháp',
      group: 'solutions',
      category: 'Giải pháp & Đào tạo',
      tag: 'Dịch vụ',
      img: 'image/staff/Doi_Ngu_16.jpg',
      strength: 'Tư vấn giải pháp khoa học công nghệ và hỗ trợ doanh nghiệp.'
    },
    {
      id: 18,
      stt: '18',
      name: 'Nguyễn Lê Phúc Anh',
      role: 'Chuyên viên Giải pháp',
      group: 'solutions',
      category: 'Giải pháp & Đào tạo',
      tag: 'Dịch vụ',
      img: 'image/staff/Doi_Ngu_18.jpg',
      strength: 'Tư vấn và triển khai dịch vụ giải pháp cho doanh nghiệp.'
    },
    {
      id: 24,
      stt: '24',
      name: 'Trần Thị Kim Định',
      role: 'Chuyên viên Giải pháp',
      group: 'solutions',
      category: 'Giải pháp & Đào tạo',
      tag: 'Dịch vụ',
      img: 'image/staff/Doi_Ngu_24.jpg',
      strength: 'Cung ứng dịch vụ KH&CN, tư vấn giải pháp cho tổ chức và doanh nghiệp.'
    },
    {
      id: 27,
      stt: '27',
      name: 'Võ Đức Thông',
      role: 'Chuyên viên Giải pháp',
      group: 'solutions',
      category: 'Giải pháp & Đào tạo',
      tag: 'Dịch vụ',
      img: 'image/staff/Doi_Ngu_27.jpg',
      strength: 'Tư vấn giải pháp công nghệ, kết nối dịch vụ KH&CN.'
    },
    {
      id: 31,
      stt: '31',
      name: 'Trần Thị Kim Trắc',
      role: 'Chuyên viên Giải pháp',
      group: 'solutions',
      category: 'Giải pháp & Đào tạo',
      tag: 'Dịch vụ',
      img: 'image/staff/Doi_Ngu_31.jpg',
      strength: 'Tư vấn giải pháp, dịch vụ hỗ trợ doanh nghiệp và khởi nghiệp.'
    },

    /* --- THÔNG TIN & TRUYỀN THÔNG (06) --- */
    {
      id: 17,
      stt: '17',
      name: 'Nguyễn Thị Bích Trà',
      role: 'Chuyên viên Thiết kế',
      group: 'media',
      category: 'Thông tin & Truyền thông',
      tag: 'Thiết kế',
      img: 'image/staff/Doi_Ngu_17.jpg',
      strength: 'Thiết kế đồ họa, nhận diện thương hiệu và ấn phẩm truyền thông.'
    },
    {
      id: 19,
      stt: '19',
      name: 'Trần Đông Khiêm',
      role: 'Chuyên viên Thiết kế',
      group: 'media',
      category: 'Thông tin & Truyền thông',
      tag: 'Thiết kế',
      img: 'image/staff/Doi_Ngu_19.jpg',
      strength: 'Thiết kế đồ họa, ấn phẩm sự kiện và truyền thông thị giác.'
    },
    {
      id: 21,
      stt: '21',
      name: 'Trần Nguyễn Xuân Mai',
      role: 'Biên tập viên',
      group: 'media',
      category: 'Thông tin & Truyền thông',
      tag: 'Biên tập',
      img: 'image/staff/Doi_Ngu_21.jpg',
      strength: 'Biên tập nội dung, tin bài khoa học công nghệ và truyền thông số.'
    },
    {
      id: 22,
      stt: '22',
      name: 'Phạm Tấn Phúc',
      role: 'Chuyên viên Media',
      group: 'media',
      category: 'Thông tin & Truyền thông',
      tag: 'Media',
      img: 'image/staff/Doi_Ngu_22.jpg',
      strength: 'Sản xuất nội dung đa phương tiện, quay dựng video và hình ảnh sự kiện.'
    },
    {
      id: 23,
      stt: '23',
      name: 'Nguyễn Thị Tường Vy',
      role: 'Chuyên viên Media',
      group: 'media',
      category: 'Thông tin & Truyền thông',
      tag: 'Media',
      img: 'image/staff/Doi_Ngu_23.jpg',
      strength: 'Sản xuất nội dung truyền thông đa phương tiện và sự kiện CASIC.'
    },
    {
      id: 26,
      stt: '26',
      name: 'Trần Hoàng Đang Thư',
      role: 'Biên tập viên',
      group: 'media',
      category: 'Thông tin & Truyền thông',
      tag: 'Biên tập',
      img: 'image/staff/Doi_Ngu_26.jpg',
      strength: 'Biên tập tin bài, nội dung truyền thông hệ sinh thái đổi mới sáng tạo.'
    },

    /* --- HÀNH CHÍNH & TÀI CHÍNH (03) --- */
    {
      id: 12,
      stt: '12',
      name: 'Trương Nguyễn Thiên Trang',
      role: 'Chuyên viên Hành chính',
      group: 'admin',
      category: 'Hành chính – Tài chính',
      tag: 'Văn thư',
      img: 'image/staff/Doi_Ngu_12.jpg',
      strength: 'Công tác văn thư, lưu trữ và hỗ trợ hành chính văn phòng.'
    },
    {
      id: 14,
      stt: '14',
      name: 'Nguyễn Thị Định',
      role: 'Hành chính',
      group: 'admin',
      category: 'Hành chính – Tài chính',
      tag: 'Hành chính',
      img: 'image/staff/Doi_Ngu_14.jpg',
      strength: 'Công tác hành chính, hậu cần và hỗ trợ vận hành cơ sở.'
    },
    {
      id: 15,
      stt: '15',
      name: 'Lương Thị Ngọc Anh',
      role: 'Kế toán',
      group: 'admin',
      category: 'Hành chính – Tài chính',
      tag: 'Tài chính',
      img: 'image/staff/Doi_Ngu_15.jpg',
      strength: 'Nghiệp vụ kế toán, quản lý chứng từ và tài chính đơn vị.'
    }
  ];

  function toSlug(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function resolveImg(raw, isSubdir) {
    if (!raw) return '';
    const normalized = String(raw).replace(/^\.\.\//, '');
    return (isSubdir ? '../' : '') + normalized;
  }

  const STAFF_LIST = RAW_STAFF_LIST.map(function (item) {
    return Object.assign({}, item, {
      slug: toSlug(item.name)
    });
  });

  const LEADERS = STAFF_LIST.filter(function (m) { return m.group === 'leadership'; });
  const MEMBERS = STAFF_LIST.filter(function (m) { return m.group !== 'leadership'; })
    .sort(function (a, b) { return a.id - b.id; });
  const ORDERED_ALL = LEADERS.concat(MEMBERS);

  function findByIdOrSlug(param) {
    if (param === null || param === undefined) return null;
    const raw = String(param).trim();
    if (!raw) return null;

    if (/^\d+$/.test(raw)) {
      const numId = parseInt(raw, 10);
      return STAFF_LIST.find(function (m) { return m.id === numId; }) || null;
    }

    const lower = raw.toLowerCase();
    return STAFF_LIST.find(function (m) { return m.slug === lower; }) || null;
  }

  function getRelated(person, maxCount) {
    if (!person) return [];
    const limit = maxCount || 4;
    const sameGroup = ORDERED_ALL.filter(function (m) {
      return m.id !== person.id && m.group === person.group;
    });
    if (sameGroup.length >= limit) {
      return sameGroup.slice(0, limit);
    }
    return sameGroup;
  }

  function getDetailUrl(person, isSubdir) {
    const prefix = isSubdir ? '../' : '';
    return prefix + 'nhan-su.html?id=' + encodeURIComponent(person.id);
  }

  global.CASIC_STAFF_DATA = {
    RETURN_STATE_KEY: 'casic_staff_return_state',
    UNIT_NAME: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
    PARENT_UNIT: 'Trực thuộc Sở Khoa học và Công nghệ TP. Cần Thơ',
    DEFAULT_EXP: 'Công tác chuyên môn tại Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC) — trực thuộc Sở Khoa học và Công nghệ TP. Cần Thơ.',
    STAFF_LIST: STAFF_LIST,
    LEADERS: LEADERS,
    MEMBERS: MEMBERS,
    ORDERED_ALL: ORDERED_ALL,
    resolveImg: resolveImg,
    findByIdOrSlug: findByIdOrSlug,
    getRelated: getRelated,
    getDetailUrl: getDetailUrl
  };
})(window);
