/* ==========================================================================
   CASIC.VN — Official Staff Directory & Profile Modal (31 Members)
   Data synced from official CASIC personnel roster (casic.vn/casic-team.html)
   ========================================================================== */

(function () {
  'use strict';

  const STAFF_LIST = [
    /* --- BAN GIÁM ĐỐC (04) --- */
    {
      id: 1,
      stt: '01',
      name: 'Vũ Minh Hải',
      role: 'Giám đốc CASIC',
      group: 'leadership',
      category: 'Ban Giám đốc',
      tag: 'Chính sách & Chiến lược',
      img: '../image/staff/Doi_Ngu_1.jpg',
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
      img: '../image/staff/Doi_Ngu_2.jpg',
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
      img: '../image/staff/Doi_Ngu_3.jpg',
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
      img: '../image/staff/Doi_Ngu_4.jpg',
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
      img: '../image/staff/Doi_Ngu_5.jpg',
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
      img: '../image/staff/Doi_Ngu_11.jpg',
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
      img: '../image/staff/Doi_Ngu_6.jpg',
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
      img: '../image/staff/Doi_Ngu_7.jpg',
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
      img: '../image/staff/Doi_Ngu_8.jpg',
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
      img: '../image/staff/Doi_Ngu_9.jpg',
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
      img: '../image/staff/Doi_Ngu_13.jpg',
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
      img: '../image/staff/Doi_Ngu_20.jpg',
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
      img: '../image/staff/Doi_Ngu_25.jpg',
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
      img: '../image/staff/Doi_Ngu_28.jpg',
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
      img: '../image/staff/Doi_Ngu_29.jpg',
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
      img: '../image/staff/Doi_Ngu_30.jpg',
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
      img: '../image/staff/Doi_Ngu_10.jpg',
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
      img: '../image/staff/Doi_Ngu_16.jpg',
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
      img: '../image/staff/Doi_Ngu_18.jpg',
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
      img: '../image/staff/Doi_Ngu_24.jpg',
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
      img: '../image/staff/Doi_Ngu_27.jpg',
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
      img: '../image/staff/Doi_Ngu_31.jpg',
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
      img: '../image/staff/Doi_Ngu_17.jpg',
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
      img: '../image/staff/Doi_Ngu_19.jpg',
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
      img: '../image/staff/Doi_Ngu_21.jpg',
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
      img: '../image/staff/Doi_Ngu_22.jpg',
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
      img: '../image/staff/Doi_Ngu_23.jpg',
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
      img: '../image/staff/Doi_Ngu_26.jpg',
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
      img: '../image/staff/Doi_Ngu_12.jpg',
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
      img: '../image/staff/Doi_Ngu_14.jpg',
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
      img: '../image/staff/Doi_Ngu_15.jpg',
      strength: 'Nghiệp vụ kế toán, quản lý chứng từ và tài chính đơn vị.'
    }
  ];

  /* Sort non-leadership roster cleanly in official stt order for "Tất cả" */
  const LEADERS = STAFF_LIST.filter(function (m) { return m.group === 'leadership'; });
  const MEMBERS = STAFF_LIST.filter(function (m) { return m.group !== 'leadership'; })
    .sort(function (a, b) { return a.id - b.id; });
  const ORDERED_ALL = LEADERS.concat(MEMBERS);

  const PAGE_SIZE = 12;

  const execGrid = document.getElementById('execTeamGrid');
  const staffGrid = document.getElementById('staffTeamGrid');
  const filterBar = document.getElementById('staffFilterBar');
  const searchInput = document.getElementById('staffSearchInput');
  const searchClearBtn = document.getElementById('staffSearchClear');
  const countLabel = document.getElementById('staffCountLabel');
  const paginationEl = document.getElementById('staffPagination');
  const directorySection = document.getElementById('doi-ngu-can-bo');

  const modal = document.getElementById('staffModal');
  const modalImg = document.getElementById('staffModalImg');
  const modalBadge = document.getElementById('staffModalBadge');
  const modalName = document.getElementById('staffModalName');
  const modalRole = document.getElementById('staffModalRole');
  const modalDegree = document.getElementById('staffModalDegree');
  const modalDegreeWrap = document.getElementById('staffModalDegreeWrap');
  const modalExp = document.getElementById('staffModalExp');
  const modalStrength = document.getElementById('staffModalStrength');
  const modalCounter = document.getElementById('staffModalCounter');
  const modalCloseBtn = document.getElementById('staffModalClose');
  const modalPrevBtn = document.getElementById('staffModalPrev');
  const modalNextBtn = document.getElementById('staffModalNext');

  let activeFilter = 'all';
  let searchQuery = '';
  let currentPage = 1;
  let currentModalIndex = 0;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  function renderLeaders() {
    if (!execGrid) return;
    execGrid.innerHTML = LEADERS.map(function (leader) {
      const idx = ORDERED_ALL.findIndex(function (x) { return x.id === leader.id; });
      const cardClass = leader.isDirector ? 'exec-card exec-card--director' : 'exec-card';
      return (
        '<article class="' + cardClass + '" data-staff-idx="' + idx + '" tabindex="0" role="button" aria-label="Xem hồ sơ ' + escapeHtml(leader.name) + ' — ' + escapeHtml(leader.role) + '">' +
        '  <div class="exec-card__top">' +
        '    <div class="exec-card__photo">' +
        '      <img src="' + escapeHtml(leader.img) + '" alt="' + escapeHtml(leader.name) + ' — ' + escapeHtml(leader.role) + '" loading="eager">' +
        '    </div>' +
        '  </div>' +
        '  <div class="exec-card__body">' +
        '    <span class="exec-card__role">' + escapeHtml(leader.role) + '</span>' +
        '    <h3 class="exec-card__name">' + escapeHtml(leader.name) + '</h3>' +
        '    <p class="exec-card__degree">' + escapeHtml(leader.degree) + '</p>' +
        '    <p class="exec-card__summary">' + escapeHtml(leader.strength) + '</p>' +
        '    <span class="exec-card__cta">Xem hồ sơ chi tiết <span aria-hidden="true">→</span></span>' +
        '  </div>' +
        '</article>'
      );
    }).join('');
  }

  function renderPagination(totalItems, totalPages, startIdx, endIdx) {
    if (!paginationEl) return;
    if (totalPages <= 1) {
      paginationEl.hidden = true;
      paginationEl.innerHTML = '';
      return;
    }

    paginationEl.hidden = false;
    const pageButtons = [];
    for (let p = 1; p <= totalPages; p++) {
      pageButtons.push(
        '<button type="button" class="staff-page-btn' + (p === currentPage ? ' is-active' : '') + '" data-staff-page="' + p + '"' +
        (p === currentPage ? ' aria-current="page"' : '') + '>' + p + '</button>'
      );
    }

    paginationEl.innerHTML =
      '<span class="staff-pagination__info">Trang <strong>' + currentPage + ' / ' + totalPages + '</strong> • Đang hiển thị <strong>' + (startIdx + 1) + ' – ' + endIdx + '</strong> trên tổng ' + totalItems + ' nhân sự</span>' +
      '<div class="staff-pagination__controls">' +
      '  <button type="button" class="staff-page-btn" data-staff-page="' + (currentPage - 1) + '"' + (currentPage <= 1 ? ' disabled' : '') + ' aria-label="Trang trước">' +
      '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>' +
      '    <span>Trước</span>' +
      '  </button>' +
      pageButtons.join('') +
      '  <button type="button" class="staff-page-btn" data-staff-page="' + (currentPage + 1) + '"' + (currentPage >= totalPages ? ' disabled' : '') + ' aria-label="Trang tiếp theo">' +
      '    <span>Tiếp</span>' +
      '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
      '  </button>' +
      '</div>';
  }

  function renderStaff() {
    if (!staffGrid) return;
    const q = normalizeText(searchQuery.trim());
    const filtered = MEMBERS.filter(function (m) {
      const matchGroup = activeFilter === 'all' || m.group === activeFilter;
      if (!matchGroup) return false;
      if (!q) return true;
      return (
        normalizeText(m.name).includes(q) ||
        normalizeText(m.role).includes(q) ||
        normalizeText(m.tag).includes(q) ||
        normalizeText(m.category).includes(q)
      );
    });

    if (searchClearBtn) {
      searchClearBtn.hidden = searchQuery.length === 0;
    }

    if (filtered.length === 0) {
      if (countLabel) {
        countLabel.textContent = '0 kết quả phù hợp';
      }
      if (paginationEl) {
        paginationEl.hidden = true;
        paginationEl.innerHTML = '';
      }
      staffGrid.innerHTML =
        '<div class="staff-empty">' +
        '  <p>Không tìm thấy nhân sự phù hợp với từ khóa "<strong>' + escapeHtml(searchQuery) + '</strong>".</p>' +
        '  <button type="button" class="btn btn--outline btn--sm" id="staffResetFilter">Xem tất cả nhân sự</button>' +
        '</div>';
      const resetBtn = document.getElementById('staffResetFilter');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          activeFilter = 'all';
          searchQuery = '';
          currentPage = 1;
          if (searchInput) searchInput.value = '';
          syncFilterButtons();
          renderStaff();
        });
      }
      return;
    }

    const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const startIdx = (currentPage - 1) * PAGE_SIZE;
    const endIdx = Math.min(startIdx + PAGE_SIZE, filtered.length);
    const pageItems = filtered.slice(startIdx, endIdx);

    if (countLabel) {
      if (totalPages > 1) {
        countLabel.textContent = 'Hiển thị ' + (startIdx + 1) + ' – ' + endIdx + ' / ' + filtered.length + ' cán bộ – chuyên viên (Trang ' + currentPage + '/' + totalPages + ')';
      } else {
        countLabel.textContent = 'Hiển thị ' + filtered.length + ' cán bộ – chuyên viên';
      }
    }

    staffGrid.innerHTML = pageItems.map(function (member) {
      const idx = ORDERED_ALL.findIndex(function (x) { return x.id === member.id; });
      return (
        '<article class="staff-card" data-staff-idx="' + idx + '" tabindex="0" role="button" aria-label="Xem hồ sơ ' + escapeHtml(member.name) + ' — ' + escapeHtml(member.role) + '">' +
        '  <div class="staff-card__photo">' +
        '    <img src="' + escapeHtml(member.img) + '" alt="' + escapeHtml(member.name) + ' — ' + escapeHtml(member.role) + '" loading="lazy">' +
        '  </div>' +
        '  <span class="staff-card__tag">' + escapeHtml(member.tag) + '</span>' +
        '  <h3 class="staff-card__name">' + escapeHtml(member.name) + '</h3>' +
        '  <p class="staff-card__role">' + escapeHtml(member.role) + '</p>' +
        '  <span class="staff-card__more">Chi tiết hồ sơ <span aria-hidden="true">→</span></span>' +
        '</article>'
      );
    }).join('');

    renderPagination(filtered.length, totalPages, startIdx, endIdx);
  }

  function syncFilterButtons() {
    if (!filterBar) return;
    filterBar.querySelectorAll('[data-staff-filter]').forEach(function (btn) {
      const isActive = btn.getAttribute('data-staff-filter') === activeFilter;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function populateModal(index) {
    const total = ORDERED_ALL.length;
    currentModalIndex = ((index % total) + total) % total;
    const person = ORDERED_ALL[currentModalIndex];
    if (!person || !modal) return;

    modalImg.src = person.img;
    modalImg.alt = person.name + ' — ' + person.role;
    modalBadge.textContent = person.category + (person.tag && person.tag !== person.category ? ' • ' + person.tag : '');
    modalName.textContent = person.name;
    modalRole.textContent = person.role;

    if (person.degree) {
      modalDegreeWrap.style.display = '';
      modalDegree.textContent = person.degree;
    } else {
      modalDegreeWrap.style.display = 'none';
    }

    modalExp.textContent =
      person.exp ||
      'Công tác chuyên môn tại Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC) — trực thuộc Sở Khoa học và Công nghệ TP. Cần Thơ.';
    modalStrength.textContent =
      person.strength || 'Hỗ trợ triển khai nhiệm vụ chuyên môn và kết nối hệ sinh thái đổi mới sáng tạo TP. Cần Thơ.';
    modalCounter.textContent = (currentModalIndex + 1) + ' / ' + total;
  }

  function openStaffModal(index) {
    if (!modal) return;
    populateModal(index);
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (modalCloseBtn) modalCloseBtn.focus();
  }

  function closeStaffModal() {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function handleCardActivation(e) {
    const card = e.target.closest('[data-staff-idx]');
    if (!card) return;
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    if (e.type === 'keydown') e.preventDefault();
    const idx = parseInt(card.getAttribute('data-staff-idx'), 10);
    if (!Number.isNaN(idx)) openStaffModal(idx);
  }

  if (execGrid) {
    execGrid.addEventListener('click', handleCardActivation);
    execGrid.addEventListener('keydown', handleCardActivation);
  }
  if (staffGrid) {
    staffGrid.addEventListener('click', handleCardActivation);
    staffGrid.addEventListener('keydown', handleCardActivation);
  }

  if (filterBar) {
    filterBar.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-staff-filter]');
      if (!btn) return;
      activeFilter = btn.getAttribute('data-staff-filter');
      currentPage = 1;
      syncFilterButtons();
      renderStaff();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      searchQuery = searchInput.value;
      currentPage = 1;
      renderStaff();
    });
  }

  if (searchClearBtn && searchInput) {
    searchClearBtn.addEventListener('click', function () {
      searchQuery = '';
      currentPage = 1;
      searchInput.value = '';
      renderStaff();
      searchInput.focus();
    });
  }

  if (paginationEl) {
    paginationEl.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-staff-page]');
      if (!btn || btn.disabled) return;
      const nextPage = parseInt(btn.getAttribute('data-staff-page'), 10);
      if (Number.isNaN(nextPage) || nextPage === currentPage) return;
      currentPage = nextPage;
      renderStaff();
      if (directorySection) {
        const y = directorySection.getBoundingClientRect().top + window.scrollY - 120;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    });
  }

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeStaffModal);
  if (modalPrevBtn) modalPrevBtn.addEventListener('click', function () { populateModal(currentModalIndex - 1); });
  if (modalNextBtn) modalNextBtn.addEventListener('click', function () { populateModal(currentModalIndex + 1); });

  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeStaffModal();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (!modal || !modal.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeStaffModal();
    else if (e.key === 'ArrowLeft') populateModal(currentModalIndex - 1);
    else if (e.key === 'ArrowRight') populateModal(currentModalIndex + 1);
  });

  renderLeaders();
  renderStaff();
})();
