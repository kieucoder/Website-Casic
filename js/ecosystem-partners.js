/* ============================================================================
   CASIC.VN — Unified Ecosystem & Partners Interactive Controller
   Category-Based Ecosystem Showcase (6 Groups + 28 Authentic Partner Logos)
   - Zero fabricated partners, zero fabricated logos, zero fake URLs
   - Smooth category switching without reload or layout shift
   - Built-in "Xem thêm" pagination when a group has > 15 partners
   - Partner detail modal with verified official website links
   ============================================================================ */

(function () {
  'use strict';

  const PAGE_SIZE = 5;

  /* 6 Official Ecosystem Partner Categories (with Lucide-style icons) */
  const CATEGORIES = [
    {
      id: 'gov',
      num: '01',
      label: 'CƠ QUAN QUẢN LÝ NHÀ NƯỚC',
      heading: 'Đối tác cơ quan quản lý nhà nước',
      shortDesc: 'Phối hợp triển khai chính sách KH&CN, cơ chế hỗ trợ và kết nối quản lý nhà nước.',
      panelDesc: 'Các cơ quan quản lý nhà nước và tổ chức trực thuộc bộ, ngành đồng hành cùng CASIC trong định hướng chính sách, phát triển công nghệ và hệ sinh thái đổi mới sáng tạo.',
      iconSvg:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<line x1="3" y1="22" x2="21" y2="22"/>' +
        '<line x1="6" y1="18" x2="6" y2="11"/>' +
        '<line x1="10" y1="18" x2="10" y2="11"/>' +
        '<line x1="14" y1="18" x2="14" y2="11"/>' +
        '<line x1="18" y1="18" x2="18" y2="11"/>' +
        '<polygon points="12 2 20 7 4 7"/>' +
        '</svg>'
    },
    {
      id: 'institute',
      num: '02',
      label: 'VIỆN NGHIÊN CỨU',
      heading: 'Đối tác viện nghiên cứu',
      shortDesc: 'Các đơn vị nghiên cứu khoa học ứng dụng, đổi mới sáng tạo và chuyển giao kỹ thuật.',
      panelDesc: 'Các đơn vị nghiên cứu, khoa học và phát triển công nghệ đồng hành cùng CASIC trong nghiên cứu ứng dụng và chuyển giao kết quả khoa học.',
      iconSvg:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M6 18h8"/>' +
        '<path d="M3 22h18"/>' +
        '<path d="M14 22a7 7 0 1 0 0-14h-1"/>' +
        '<path d="M9 14h2"/>' +
        '<path d="M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z"/>' +
        '<path d="M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3"/>' +
        '</svg>'
    },
    {
      id: 'university',
      num: '03',
      label: 'TRƯỜNG ĐẠI HỌC',
      heading: 'Đối tác trường đại học',
      shortDesc: 'Liên kết đào tạo nhân lực chất lượng cao, nghiên cứu khoa học và ươm tạo sinh viên.',
      panelDesc: 'Các trường đại học trọng điểm tại TP. Cần Thơ, vùng ĐBSCL và TP. Hồ Chí Minh hợp tác cùng CASIC về đào tạo, nghiên cứu và khởi nghiệp sáng tạo.',
      iconSvg:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/>' +
        '<path d="M22 10v6"/>' +
        '<path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>' +
        '</svg>'
    },
    {
      id: 'business',
      num: '04',
      label: 'DOANH NGHIỆP',
      heading: 'Đối tác doanh nghiệp',
      shortDesc: 'Các tập đoàn, doanh nghiệp công nghệ, viễn thông và chuyển đổi số đồng hành phát triển.',
      panelDesc: 'Các doanh nghiệp, tập đoàn công nghệ và đơn vị cung ứng giải pháp đồng hành cùng CASIC trong chuyển đổi số, đổi mới công nghệ và phát triển thị trường.',
      iconSvg:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/>' +
        '<path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>' +
        '<path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>' +
        '<path d="M10 6h4"/>' +
        '<path d="M10 10h4"/>' +
        '<path d="M10 14h4"/>' +
        '<path d="M10 18h4"/>' +
        '</svg>'
    },
    {
      id: 'experts',
      num: '05',
      label: 'CHUYÊN GIA & NHÀ KHOA HỌC',
      heading: 'Đối tác chuyên gia & nhà khoa học',
      shortDesc: 'Tổ chức tư vấn chuyên sâu, đại diện sở hữu trí tuệ và mạng lưới cố vấn đa ngành.',
      panelDesc: 'Các đơn vị tư vấn chuyên gia, đại diện sở hữu trí tuệ và nhà khoa học đồng hành cùng CASIC hỗ trợ bảo hộ sáng chế, thương mại hóa và phản biện công nghệ.',
      iconSvg:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>' +
        '<circle cx="9" cy="7" r="4"/>' +
        '<path d="M22 21v-2a4 4 0 0 0-3-3.87"/>' +
        '<path d="M16 3.13a4 4 0 0 1 0 7.75"/>' +
        '</svg>'
    },
    {
      id: 'startup',
      num: '06',
      label: 'STARTUP & NHÀ ĐẦU TƯ',
      heading: 'Đối tác startup & nhà đầu tư',
      shortDesc: 'Doanh nghiệp công nghệ sáng tạo, giải pháp giáo dục STEM và mạng lưới đồng hành khởi nghiệp.',
      panelDesc: 'Các doanh nghiệp khởi nghiệp sáng tạo, đối tác phát triển giải pháp công nghệ mới và nguồn lực đồng hành thúc đẩy thương mại hóa sản phẩm tại Cần Thơ.',
      iconSvg:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/>' +
        '<path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>' +
        '<path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/>' +
        '<path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>' +
        '</svg>'
    }
  ];

  /* 28 Authentic Base Partner Logos from image/partners/* (Hydrated live with CASIC ADMIN) */
  const BASE_PARTNERS = [
    /* 01 — CƠ QUAN QUẢN LÝ NHÀ NƯỚC */
    {
      id: 'ubnd-can-tho',
      category: 'gov',
      name: 'Ủy ban nhân dân Thành phố Cần Thơ',
      shortName: 'UBND TP. Cần Thơ',
      logo: 'image/partners/ubnd-can-tho.webp',
      role: 'Cơ quan hành chính nhà nước cao nhất tại địa phương, định hướng chiến lược phát triển kinh tế – xã hội, khoa học công nghệ và đổi mới sáng tạo TP. Cần Thơ.',
      collaboration: 'Chỉ đạo, ban hành cơ chế chính sách và hỗ trợ nguồn lực xây dựng TP. Cần Thơ trở thành trung tâm khởi nghiệp, khoa học công nghệ và đổi mới sáng tạo vùng ĐBSCL.',
      website: 'https://cantho.gov.vn/'
    },
    {
      id: 'sati',
      category: 'gov',
      name: 'SATI — Cục Ứng dụng và Phát triển công nghệ',
      shortName: 'SATI (Bộ KH&CN)',
      logo: 'image/partners/sati.jpg',
      role: 'Cơ quan thuộc Bộ Khoa học và Công nghệ về ứng dụng, chuyển giao công nghệ và thúc đẩy đổi mới sáng tạo.',
      collaboration: 'Phối hợp kết nối cung – cầu công nghệ, triển khai các chương trình đổi mới sáng tạo và phát triển thị trường KH&CN tại vùng ĐBSCL.',
      website: 'https://sati.gov.vn/'
    },

    /* 02 — VIỆN NGHIÊN CỨU */
    {
      id: 'vien-lua-dbscl',
      category: 'institute',
      name: 'Viện Lúa Đồng bằng sông Cửu Long (CLRRI)',
      shortName: 'Viện Lúa ĐBSCL (CLRRI)',
      logo: 'image/partners/vien-lua-dbscl.png',
      role: 'Đơn vị nghiên cứu khoa học nông nghiệp đầu ngành (thành lập năm 1977) về chọn tạo giống lúa, canh tác bền vững và thích ứng biến đổi khí hậu tại ĐBSCL.',
      collaboration: 'Phối hợp nghiên cứu ứng dụng nông nghiệp công nghệ cao, chuyển giao tiến bộ kỹ thuật và thương mại hóa kết quả nghiên cứu cùng hệ sinh thái CASIC.',
      website: 'https://clrri.org/'
    },
    {
      id: 'hic',
      category: 'institute',
      name: 'HIC — Đối tác Nghiên cứu & Đổi mới sáng tạo',
      shortName: 'HIC',
      logo: 'image/partners/hic.jpg',
      role: 'Đơn vị đối tác hoạt động trong mạng lưới nghiên cứu ứng dụng và phát triển hệ sinh thái đổi mới sáng tạo cùng CASIC.',
      collaboration: 'Phối hợp chia sẻ tri thức chuyên môn, hỗ trợ kết nối nghiên cứu ứng dụng và lan tỏa hoạt động đổi mới sáng tạo.',
      website: null
    },

    /* 03 — TRƯỜNG ĐẠI HỌC */
    {
      id: 'tvu',
      category: 'university',
      name: 'Trường Đại học Trà Vinh (TVU)',
      shortName: 'Đại học Trà Vinh (TVU)',
      logo: 'image/partners/tvu.jpg',
      role: 'Trường đại học công lập đa ngành tại khu vực Đồng bằng sông Cửu Long.',
      collaboration: 'Hợp tác đào tạo nguồn nhân lực, nghiên cứu ứng dụng và đồng hành phát triển phong trào khởi nghiệp sáng tạo trong sinh viên vùng ĐBSCL.',
      website: 'https://www.tvu.edu.vn/'
    },
    {
      id: 'ctut',
      category: 'university',
      name: 'Trường Đại học Kỹ thuật – Công nghệ Cần Thơ (CTUT)',
      shortName: 'ĐH Kỹ thuật – Công nghệ Cần Thơ (CTUT)',
      logo: 'image/partners/ctut.jpg',
      role: 'Cơ sở giáo dục đại học trọng điểm về kỹ thuật, công nghệ và chuyển đổi số tại TP. Cần Thơ.',
      collaboration: 'Phối hợp nghiên cứu khoa học công nghệ, ươm tạo dự án kỹ thuật – công nghệ và tổ chức hội thảo, trình diễn công nghệ tại Cần Thơ.',
      website: 'https://ctuet.edu.vn/'
    },
    {
      id: 'tay-do-university',
      category: 'university',
      name: 'Trường Đại học Tây Đô',
      shortName: 'Trường Đại học Tây Đô',
      logo: 'image/partners/tay-do-university.jpg',
      role: 'Trường đại học đa ngành tại TP. Cần Thơ, gắn đào tạo với thực tiễn doanh nghiệp.',
      collaboration: 'Đồng hành kết nối đào tạo, cố vấn khởi nghiệp và hỗ trợ sinh viên tham gia hệ sinh thái đổi mới sáng tạo CASIC.',
      website: 'https://tdu.edu.vn/'
    },
    {
      id: 'dnc',
      category: 'university',
      name: 'Trường Đại học Nam Cần Thơ (DNC)',
      shortName: 'Đại học Nam Cần Thơ (DNC)',
      logo: 'image/partners/dnc.jpg',
      role: 'Cơ sở đào tạo và nghiên cứu đa ngành phát triển mạnh ứng dụng công nghệ tại TP. Cần Thơ.',
      collaboration: 'Hợp tác phát triển nghiên cứu ứng dụng, kết nối thực hành công nghệ và đồng hành các sự kiện đổi mới sáng tạo vùng ĐBSCL.',
      website: 'https://nctu.edu.vn/'
    },
    {
      id: 'benh-vien-dnc',
      category: 'university',
      name: 'Bệnh viện Đại học Nam Cần Thơ (DNC Medical Center)',
      shortName: 'Bệnh viện ĐH Nam Cần Thơ',
      logo: 'image/partners/benh-vien-dnc.png',
      role: 'Bệnh viện thực hành trực thuộc Trường Đại học Nam Cần Thơ, chuyên đào tạo y khoa, nghiên cứu lâm sàng và ứng dụng công nghệ y tế hiện đại.',
      collaboration: 'Kết nối ứng dụng khoa học công nghệ trong y tế, chuyển đổi số chăm sóc sức khỏe và phối hợp hoạt động đào tạo chuyên môn tại TP. Cần Thơ.',
      website: 'https://benhviendhnct.com.vn/'
    },
    {
      id: 'hcmute',
      category: 'university',
      name: 'Trường Đại học Sư phạm Kỹ thuật TP.HCM (HCMUTE)',
      shortName: 'ĐH Sư phạm Kỹ thuật TP.HCM (HCMUTE)',
      logo: 'image/partners/hcmute.jpg',
      role: 'Trường đại học hàng đầu về đào tạo kỹ thuật, công nghệ, tự động hóa và đổi mới sáng tạo.',
      collaboration: 'Liên kết chuyên gia kỹ thuật, chuyển giao tri thức công nghệ cao và kết nối mạng lưới học thuật liên vùng TP.HCM – Cần Thơ.',
      website: 'https://hcmute.edu.vn/'
    },

    /* 04 — DOANH NGHIỆP */
    {
      id: 'vnpt',
      category: 'business',
      name: 'Tập đoàn Bưu chính Viễn thông Việt Nam (VNPT)',
      shortName: 'VNPT',
      logo: 'image/partners/vnpt.jpg',
      role: 'Tập đoàn công nghệ và hạ tầng số chủ lực cung cấp nền tảng chuyển đổi số quốc gia.',
      collaboration: 'Đồng hành triển khai giải pháp chuyển đổi số, hạ tầng viễn thông – dữ liệu và ứng dụng công nghệ phục vụ doanh nghiệp tại Cần Thơ.',
      website: 'https://vnpt.com.vn/'
    },
    {
      id: 'viettel',
      category: 'business',
      name: 'Tập đoàn Công nghiệp – Viễn thông Quân đội (Viettel)',
      shortName: 'Viettel',
      logo: 'image/partners/viettel.jpg',
      role: 'Tập đoàn viễn thông, công nghiệp công nghệ cao và giải pháp chuyển đổi số hàng đầu Việt Nam.',
      collaboration: 'Hợp tác thúc đẩy hạ tầng công nghệ số, giải pháp thông minh và đồng hành các sự kiện trình diễn công nghệ trong hệ sinh thái CASIC.',
      website: 'https://viettel.com.vn/'
    },
    {
      id: 'mobifone',
      category: 'business',
      name: 'Tổng công ty Viễn thông MobiFone',
      shortName: 'MobiFone',
      logo: 'image/partners/mobifone.jpg',
      role: 'Doanh nghiệp viễn thông và hệ sinh thái dịch vụ số phục vụ cơ quan, doanh nghiệp và người dùng.',
      collaboration: 'Kết nối giải pháp số hóa quản trị, nền tảng công nghệ doanh nghiệp và hoạt động hỗ trợ chuyển đổi số khu vực ĐBSCL.',
      website: 'https://www.mobifone.vn/'
    },
    {
      id: 'ct-group',
      category: 'business',
      name: 'Tập đoàn CT Group',
      shortName: 'CT Group',
      logo: 'image/partners/ct-group.png',
      role: 'Tập đoàn công nghệ cao và đổi mới sáng tạo đa ngành phát triển các công nghệ lõi như AI, dữ liệu số, UAV, bán dẫn, công nghệ sinh học và năng lượng xanh.',
      collaboration: 'Đối tác chiến lược đồng hành cùng TP. Cần Thơ và CASIC thúc đẩy khoa học công nghệ, đổi mới sáng tạo, chuyển đổi số và phát triển các ngành công nghệ mới.',
      website: 'https://ctgroupvietnam.com/'
    },
    {
      id: 'festo',
      category: 'business',
      name: 'Festo Việt Nam — Tự động hóa & Giáo dục kỹ thuật',
      shortName: 'Festo',
      logo: 'image/partners/festo.png',
      role: 'Tập đoàn hàng đầu thế giới trong lĩnh vực công nghệ tự động hóa công nghiệp, khí nén và hệ thống đào tạo kỹ thuật (Festo Didactic).',
      collaboration: 'Kết nối giải pháp tự động hóa thông minh, phòng thực hành công nghệ cao và nâng cao năng lực đào tạo kỹ thuật công nghiệp 4.0.',
      website: 'https://www.festo.com/vn/vi/'
    },
    {
      id: 'konica-minolta',
      category: 'business',
      name: 'Konica Minolta Việt Nam',
      shortName: 'Konica Minolta',
      logo: 'image/partners/konica-minolta.webp',
      role: 'Tập đoàn công nghệ toàn cầu cung cấp giải pháp số hóa quy trình làm việc, thiết bị in ấn công nghiệp và giải pháp chuyển đổi số doanh nghiệp.',
      collaboration: 'Đồng hành giới thiệu giải pháp số hóa tài liệu, văn phòng thông minh và tối ưu vận hành số cho cơ quan, tổ chức và doanh nghiệp.',
      website: 'https://www.konicaminolta.vn/'
    },
    {
      id: 'ipptech',
      category: 'business',
      name: 'IPPTech — Công ty TNHH Công nghệ và Giáo dục IPP',
      shortName: 'IPPTech (IPPG)',
      logo: 'image/partners/ipptech.png',
      role: 'Thành viên Tập đoàn Liên Thái Bình Dương (IPPG), chuyên triển khai hệ sinh thái giáo dục Trí tuệ nhân tạo (AI), Robotics và phòng học thông minh STEM AI Lab.',
      collaboration: 'Phối hợp triển khai giải pháp đào tạo AI & Robotics, phát triển không gian trải nghiệm STEM và kết nối công nghệ giáo dục tại TP. Cần Thơ.',
      website: 'https://ubtechvietnam.edu.vn/'
    },
    {
      id: 'd2-software',
      category: 'business',
      name: 'Công ty TNHH Công nghệ Phần mềm D2',
      shortName: 'Công ty Phần mềm D2',
      logo: 'image/partners/d2-software.png',
      role: 'Doanh nghiệp công nghệ phần mềm tại TP. Cần Thơ, cung cấp phần mềm quản lý, hệ thống kiểm soát thông minh, RFID và giải pháp chuyển đổi số.',
      collaboration: 'Đồng hành phát triển giải pháp phần mềm quản trị, chuyển đổi số cho cơ quan, trường học và doanh nghiệp khu vực ĐBSCL.',
      website: 'https://d2.com.vn/'
    },
    {
      id: 'gao-ong-cua',
      category: 'business',
      name: 'Gạo Ông Cua (DNTN Hồ Quang Trí)',
      shortName: 'Gạo Ông Cua (ST25)',
      logo: 'image/partners/gao-ong-cua.png',
      role: 'Doanh nghiệp nông nghiệp khoa học tiêu biểu vùng ĐBSCL, chủ sở hữu thương hiệu Gạo Ông Cua ST25 nổi tiếng quốc tế.',
      collaboration: 'Lan tỏa mô hình ứng dụng khoa học công nghệ, bảo hộ tài sản trí tuệ và nâng tầm thương hiệu nông sản đặc sản vùng Đồng bằng sông Cửu Long.',
      website: 'https://gaoongcua.vn/'
    },
    {
      id: 'maxhub',
      category: 'business',
      name: 'MAXHUB — Giải pháp hội nghị & hiển thị thông minh',
      shortName: 'MAXHUB',
      logo: 'image/partners/maxhub.jpg',
      role: 'Thương hiệu giải pháp thiết bị tương tác thông minh, hội nghị trực tuyến và không gian làm việc số.',
      collaboration: 'Đồng hành giới thiệu giải pháp công nghệ phòng họp thông minh và hạ tầng tương tác cho doanh nghiệp, tổ chức.',
      website: 'https://www.maxhub.com/'
    },
    {
      id: 'nghiep-vu-an-toan',
      category: 'business',
      name: 'Công ty TNHH MTV Nghiệp vụ An toàn',
      shortName: 'Công ty TNHH MTV Nghiệp vụ An toàn',
      logo: 'image/partners/nghiep-vu-an-toan.jpg',
      role: 'Đơn vị chuyên cung cấp dịch vụ huấn luyện an toàn lao động và giải pháp nghiệp vụ kỹ thuật an toàn cho doanh nghiệp.',
      collaboration: 'Phối hợp hoạt động đào tạo, tập huấn tiêu chuẩn an toàn và kết nối dịch vụ kỹ thuật cho cộng đồng doanh nghiệp.',
      website: null
    },

    /* 05 — CHUYÊN GIA & NHÀ KHOA HỌC */
    {
      id: 'investip',
      category: 'experts',
      name: 'INVESTIP — Đại diện Sở hữu trí tuệ',
      shortName: 'INVESTIP — Sở hữu trí tuệ',
      logo: 'image/partners/investip.jpg',
      role: 'Công ty Cổ phần Sở hữu công nghiệp INVESTIP (thành lập năm 1988) — Tổ chức đại diện và tư vấn sở hữu trí tuệ uy tín tại Việt Nam.',
      collaboration: 'Đồng hành cùng CASIC tư vấn xác lập, bảo hộ và khai thác tài sản trí tuệ, sáng chế, nhãn hiệu cho nhà khoa học và doanh nghiệp.',
      website: 'https://investip.vn/'
    },

    /* 06 — STARTUP & NHÀ ĐẦU TƯ */
    {
      id: 'hygie-panacee',
      category: 'startup',
      name: 'Công ty TNHH MTV Hygie & Panacee',
      shortName: 'Hygie & Panacee',
      logo: 'image/partners/hygie-panacee.webp',
      role: 'Doanh nghiệp khởi nghiệp đổi mới sáng tạo tiêu biểu tại TP. Cần Thơ, nghiên cứu và sản xuất các dòng dược trà hòa tan từ nông sản, thảo dược Việt.',
      collaboration: 'Đồng hành trong mạng lưới startup đổi mới sáng tạo Cần Thơ, chia sẻ kinh nghiệm thương mại hóa sản phẩm nông nghiệp công nghệ cao và kết nối thị trường.',
      website: 'https://duoclieumientay.com/'
    },
    {
      id: 'ong-nha-trong',
      category: 'startup',
      name: 'Mật ong Ong Nhà Trọng',
      shortName: 'Ong Nhà Trọng',
      logo: 'image/partners/ong-nha-trong.webp',
      role: 'Dự án khởi nghiệp đổi mới sáng tạo tiêu biểu TP. Cần Thơ, phát triển chuỗi sản phẩm mật ong nguyên chất theo mùa hoa và chế phẩm tự nhiên từ ong.',
      collaboration: 'Tham gia cộng đồng khởi nghiệp CASIC, ứng dụng tiêu chuẩn truy xuất nguồn gốc, phát triển thương hiệu và mở rộng kênh thương mại hóa.',
      website: 'https://ongnhatrong.vn/'
    },
    {
      id: 'vr360',
      category: 'startup',
      name: 'VR360 — Công ty CP Giải pháp Chuyển đổi số',
      shortName: 'VR360',
      logo: 'image/partners/vr360.png',
      role: 'Doanh nghiệp công nghệ cung cấp giải pháp chuyển đổi số bằng thực tế ảo (VR), thực tế tăng cường (AR), không gian 360 độ, 3D và Digital Twin.',
      collaboration: 'Kết nối ứng dụng công nghệ thực tế ảo VR/AR vào triển lãm số, xúc tiến thương mại, du lịch thông minh và trình diễn công nghệ cùng CASIC.',
      website: 'https://vr360.com.vn/'
    },
    {
      id: 'mita-drone',
      category: 'startup',
      name: 'MITA — Giải pháp Máy bay nông nghiệp (MITA Drone)',
      shortName: 'MITA Drone Nông nghiệp',
      logo: 'image/partners/mita-drone.jpg',
      role: 'Đơn vị cung cấp giải pháp thiết bị bay không người lái (Drone nông nghiệp) phục vụ canh tác chính xác, phun xịt và gieo sạ thông minh.',
      collaboration: 'Đồng hành trình diễn công nghệ nông nghiệp thông minh, chuyển giao ứng dụng cơ giới hóa không người lái cho nông dân và hợp tác xã vùng ĐBSCL.',
      website: 'https://mitadrone.vn/'
    },
    {
      id: 'digiit',
      category: 'startup',
      name: 'DIGIIT — Let\'s work smarter',
      shortName: 'DIGIIT',
      logo: 'image/partners/digiit.jpg',
      role: 'Đơn vị phát triển giải pháp công nghệ và tối ưu hóa vận hành số theo hướng linh hoạt, thông minh.',
      collaboration: 'Đồng hành chia sẻ giải pháp công nghệ số, ứng dụng công cụ thông minh hỗ trợ doanh nghiệp và startup nâng cao hiệu suất.',
      website: null
    },
    {
      id: 'gigo',
      category: 'startup',
      name: 'GIGO — Giải pháp giáo dục STEM & Công nghệ sáng tạo',
      shortName: 'GIGO',
      logo: 'image/partners/gigo.jpg',
      role: 'Thương hiệu giải pháp học cụ STEM, kỹ thuật lắp ráp và robot giáo dục sáng tạo.',
      collaboration: 'Kết nối hoạt động trải nghiệm STEM, thúc đẩy tư duy sáng tạo công nghệ cho học sinh, sinh viên và cộng đồng đổi mới sáng tạo.',
      website: 'https://gigotoys.vn/'
    }
  ];

  /* DOM Mount Points */
  const categoriesGrid = document.getElementById('epCategoriesGrid');
  const showcaseKicker = document.getElementById('epShowcaseKicker');
  const showcaseTitle = document.getElementById('epShowcaseTitle');
  const showcaseDesc = document.getElementById('epShowcaseDesc');
  const showcaseCount = document.getElementById('epShowcaseCount');
  const allToggleBtn = document.getElementById('epAllToggleBtn');
  const logosGrid = document.getElementById('epLogosGrid');
  const moreWrap = document.getElementById('epShowcaseMore');
  const moreBtn = document.getElementById('epMoreBtn');
  const totalMetricEl = document.getElementById('epTotalPartnersMetric');

  const modal = document.getElementById('epPartnerModal');
  const modalCat = document.getElementById('epModalCat');
  const modalLogo = document.getElementById('epModalLogo');
  const modalTitle = document.getElementById('epModalTitle');
  const modalDesc = document.getElementById('epModalDesc');
  const modalRole = document.getElementById('epModalRole');
  const modalActions = document.getElementById('epModalActions');

  if (!categoriesGrid || !logosGrid) return;

  const PAGE_SIZE_DYNAMIC =
    parseInt(logosGrid.getAttribute('data-page-size'), 10) || PAGE_SIZE;
  const DEFAULT_SHOW_ALL = logosGrid.getAttribute('data-default-all') === 'true';
  const CUSTOM_MORE_LABEL = (logosGrid.getAttribute('data-more-label') || '').trim();
  const DEFAULT_CATEGORY = (logosGrid.getAttribute('data-default-category') || '').trim() || 'university';

  /* Default active category: supports data-default-category (e.g. 'gov' on homepage) */
  const state = {
    activeCategory: DEFAULT_CATEGORY,
    showAll: DEFAULT_SHOW_ALL,
    visibleLimit: PAGE_SIZE_DYNAMIC
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let PARTNERS = BASE_PARTNERS.slice();

  function normPartnerKey(name) {
    return String(name || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function refreshPartnersFromAdmin() {
    const store = window.CASIC_PARTNER_STORE;
    const storage = window.CASIC_STORAGE_SERVICE;
    const db = storage ? storage.readDb() : null;
    if (!db || !Array.isArray(db.partners)) {
      PARTNERS = BASE_PARTNERS.slice();
      return;
    }

    const baseByNorm = {};
    BASE_PARTNERS.forEach(function (bp) {
      baseByNorm[normPartnerKey(bp.name)] = bp;
      if (bp.shortName) baseByNorm[normPartnerKey(bp.shortName)] = bp;
      if (bp.id) baseByNorm[bp.id] = bp;
    });

    const matchedBaseIds = new Set();
    const adminVisible = [];

    db.partners.forEach(function (ap) {
      if (!ap) return;
      const nKey = normPartnerKey(ap.name);
      const match = baseByNorm[ap.id] || baseByNorm[nKey] || BASE_PARTNERS.find(function (bp) {
        const bn = normPartnerKey(bp.name);
        const bs = normPartnerKey(bp.shortName);
        return (bs && nKey.indexOf(bs) !== -1) || (bn && nKey.length > 8 && bn.indexOf(nKey) !== -1);
      }) || null;

      if (match) matchedBaseIds.add(match.id);

      const isVisible = store
        ? store.isPublicVisible(ap)
        : (ap.visible !== false && ap.status !== 'hidden' && ap.status !== 'inactive');
      if (!isVisible) return;

      const catKey = store ? store.mapGroupToCategoryKey(ap.group) : (match ? match.category : 'business');
      const hasIdb = Boolean(ap.logoMediaKey || ap.imageMediaKey || String(ap.logo || '').indexOf('idb:') === 0);
      const mediaKey = hasIdb ? (ap.logoMediaKey || ap.imageMediaKey || ap.logo) : '';
      let logoSrc = (ap.logo && String(ap.logo).indexOf('idb:') !== 0)
        ? ap.logo
        : ((match && match.logo) || 'image/V2 Logo CASIC Final - Den Than.png');
      if (/^uploads\//.test(String(logoSrc))) {
        const apiStore = window.CASIC_MEDIA_STORE;
        const apiBase = apiStore && typeof apiStore.getUploadApiBase === 'function'
          ? apiStore.getUploadApiBase()
          : '';
        if (apiBase) logoSrc = apiBase + '/' + logoSrc.replace(/^\/+/, '');
      }

      var cleanDesc = (function (raw) {
        var s = String(raw || '');
        if (!s) return '';
        for (var i = 0; i < 3; i++) {
          if (/&lt;\/?[a-z!][\s\S]*?&gt;/i.test(s)) {
            var ta = document.createElement('textarea');
            ta.innerHTML = s;
            s = ta.value;
          } else break;
        }
        if (/<[a-z\/!][^>]*>/i.test(s)) {
          var d = document.createElement('div');
          d.innerHTML = s;
          s = d.textContent || d.innerText || '';
        }
        return s.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
      })(ap.description || ap.descriptionHtml || '');

      adminVisible.push({
        id: ap.id,
        category: catKey,
        name: ap.name,
        shortName: (match && ap.name === match.name) ? match.shortName : ap.name,
        logo: logoSrc,
        logoMediaKey: mediaKey,
        role: cleanDesc || (match && match.role) || ('Đối tác thuộc nhóm ' + (ap.group || 'hệ sinh thái CASIC') + '.'),
        collaboration: cleanDesc || (match && match.collaboration) || 'Đồng hành phát triển hệ sinh thái khởi nghiệp và đổi mới sáng tạo TP. Cần Thơ.',
        website: ap.website || (match && match.website) || ''
      });
    });

    const remainingBase = BASE_PARTNERS.filter(function (bp) {
      if (matchedBaseIds.has(bp.id)) return false;
      if (storage && storage.isDeletedInDb && storage.isDeletedInDb(db, 'partners', bp)) return false;
      return true;
    });

    PARTNERS = adminVisible.concat(remainingBase);
  }

  refreshPartnersFromAdmin();

  function getCategoryById(id) {
    return CATEGORIES.find(function (c) {
      return c.id === id;
    }) || CATEGORIES[0];
  }

  function getPartnersByCategory(catId) {
    if (catId === 'all') return PARTNERS.slice();
    return PARTNERS.filter(function (p) {
      return p.category === catId;
    });
  }

  function renderCategoryCards() {
    if (totalMetricEl) {
      totalMetricEl.textContent = String(PARTNERS.length) + ' Đối tác';
    }

    const arrowSvg =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">' +
      '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>' +
      '</svg>';

    categoriesGrid.innerHTML = CATEGORIES.map(function (cat) {
      const count = getPartnersByCategory(cat.id).length;
      const isActive = !state.showAll && state.activeCategory === cat.id;
      return (
        '<button type="button" class="ep-cat-card' + (isActive ? ' is-active' : '') + '" ' +
        'role="tab" id="ep-tab-' + cat.id + '" aria-selected="' + (isActive ? 'true' : 'false') + '" ' +
        'aria-controls="epShowcasePanel" data-ep-cat="' + cat.id + '">' +
        '  <div class="ep-cat-card__top">' +
        '    <span class="ep-cat-card__icon">' + cat.iconSvg + '</span>' +
        '    <span class="ep-cat-card__badges">' +
        '      <span class="ep-cat-card__count">' + count + ' đối tác</span>' +
        '      <span class="ep-cat-card__num">' + cat.num + '</span>' +
        '    </span>' +
        '  </div>' +
        '  <h3 class="ep-cat-card__title">' + escapeHtml(cat.label) + '</h3>' +
        '  <p class="ep-cat-card__desc">' + escapeHtml(cat.shortDesc) + '</p>' +
        '  <div class="ep-cat-card__foot">' +
        '    <span class="ep-cat-card__foot-label"><span class="ep-cat-card__active-dot" aria-hidden="true"></span><span class="ep-cat-card__foot-text">' + (isActive ? 'Đang hiển thị' : 'Xem đối tác') + '</span></span>' +
        arrowSvg +
        '  </div>' +
        '</button>'
      );
    }).join('');
  }

  function syncCategoryActiveState() {
    categoriesGrid.querySelectorAll('[data-ep-cat]').forEach(function (btn) {
      const id = btn.getAttribute('data-ep-cat');
      const isActive = !state.showAll && state.activeCategory === id;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      const footLabel = btn.querySelector('.ep-cat-card__foot-text');
      if (footLabel) {
        footLabel.textContent = isActive ? 'Đang hiển thị' : 'Xem đối tác';
      }
    });

    if (allToggleBtn) {
      allToggleBtn.classList.toggle('is-active', state.showAll);
      allToggleBtn.setAttribute('aria-pressed', state.showAll ? 'true' : 'false');
      allToggleBtn.textContent = state.showAll
        ? 'Đang xem tất cả (' + PARTNERS.length + ')'
        : 'Xem tất cả (' + PARTNERS.length + ')';
    }
  }

  function renderShowcase(animate) {
    const items = state.showAll ? PARTNERS.slice() : getPartnersByCategory(state.activeCategory);
    const activeCatObj = getCategoryById(state.activeCategory);

    if (state.showAll) {
      if (showcaseKicker) showcaseKicker.textContent = 'Toàn bộ mạng lưới • 06 nhóm đối tác';
      if (showcaseTitle) showcaseTitle.textContent = 'Tất cả đối tác của CASIC';
      if (showcaseDesc) {
        showcaseDesc.textContent =
          'Tổng hợp các cơ quan quản lý, viện nghiên cứu, trường đại học, doanh nghiệp, tổ chức chuyên gia và đối tác đổi mới sáng tạo đang đồng hành cùng CASIC.';
      }
    } else {
      if (showcaseKicker) showcaseKicker.textContent = 'Nhóm ' + activeCatObj.num + ' • ' + activeCatObj.label;
      if (showcaseTitle) showcaseTitle.textContent = activeCatObj.heading;
      if (showcaseDesc) showcaseDesc.textContent = activeCatObj.panelDesc;
    }

    if (showcaseCount) {
      showcaseCount.innerHTML = '<strong>' + items.length + '</strong> đối tác';
    }

    const visibleItems = items.slice(0, state.visibleLimit);
    const showJoinTile = !state.showAll && items.length <= 3;

    // 4-column balance when displaying <= 4 cards, 5-column grid for 5+ items
    const totalCards = visibleItems.length + (showJoinTile ? 1 : 0);
    logosGrid.classList.toggle('is-four-col', totalCards <= 4);

    if (animate) {
      logosGrid.style.animation = 'none';
      void logosGrid.offsetWidth;
      logosGrid.style.animation = '';
    }

    const extIcon =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true">' +
      '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>' +
      '<polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>' +
      '</svg>';
    const infoIcon =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>' +
      '</svg>';

    let cardsHtml = visibleItems.map(function (p) {
      const cat = getCategoryById(p.category);
      const subTag = p.website
        ? '<span>Thông tin &amp; Website</span>' + extIcon
        : '<span>Xem thông tin</span>' + infoIcon;
      const mAttr = p.logoMediaKey ? (' data-media-key="' + escapeHtml(p.logoMediaKey) + '"') : '';
      return (
        '<button type="button" class="ep-partner-card" data-partner-open="' + escapeHtml(p.id) + '" ' +
        'aria-label="Xem thông tin đối tác ' + escapeHtml(p.name) + '">' +
        '  <div class="ep-partner-card__logo-box">' +
        '    <img class="ep-partner-card__logo" src="' + escapeHtml(p.logo) + '"' + mAttr + ' alt="Logo ' + escapeHtml(p.name) + '" loading="lazy">' +
        '  </div>' +
        '  <span class="ep-partner-card__name">' + escapeHtml(p.shortName) + '</span>' +
        '  <span class="ep-partner-card__tag">' + (state.showAll ? escapeHtml(cat.num + ' • ' + cat.label.charAt(0) + cat.label.slice(1).toLowerCase()) : subTag) + '</span>' +
        '</button>'
      );
    }).join('');

    if (showJoinTile) {
      cardsHtml +=
        '<a class="ep-join-tile" href="contact.html#contact-form" aria-label="Đăng ký trở thành đối tác nhóm ' + escapeHtml(activeCatObj.label) + '">' +
        '  <span class="ep-join-tile__icon" aria-hidden="true">' +
        '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>' +
        '  </span>' +
        '  <strong>Mở rộng kết nối ' + escapeHtml(activeCatObj.heading.toLowerCase()) + '</strong>' +
        '  <span>Đăng ký đồng hành →</span>' +
        '</a>';
    }

    logosGrid.innerHTML = cardsHtml;
    if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
      window.CASIC_MEDIA_STORE.hydrateImages(logosGrid);
    }

    // Show Load More / Collapse button cleanly when item count exceeds PAGE_SIZE_DYNAMIC
    if (moreWrap && moreBtn) {
      if (items.length > PAGE_SIZE_DYNAMIC) {
        moreWrap.hidden = false;
        const remaining = items.length - visibleItems.length;
        if (remaining > 0) {
          const moreLabel = CUSTOM_MORE_LABEL || ('Xem thêm ' + remaining + ' đối tác');
          moreBtn.innerHTML =
            '<span>' + escapeHtml(moreLabel) + '</span>' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
          moreBtn.setAttribute('data-action', 'expand');
        } else {
          moreBtn.innerHTML =
            '<span>Thu gọn danh sách</span>' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>';
          moreBtn.setAttribute('data-action', 'collapse');
        }
      } else {
        moreWrap.hidden = true;
      }
    }
  }

  /* Partner Detail Modal */
  let lastFocusedEl = null;

  function openPartnerModal(partnerId) {
    if (!modal) return;
    const partner = PARTNERS.find(function (p) { return p.id === partnerId; });
    if (!partner) return;
    const cat = getCategoryById(partner.category);

    lastFocusedEl = document.activeElement;
    if (modalCat) modalCat.textContent = cat.num + ' • ' + cat.label;
    if (modalLogo) {
      modalLogo.src = partner.logo;
      modalLogo.alt = 'Logo ' + partner.name;
      if (partner.logoMediaKey) {
        modalLogo.setAttribute('data-media-key', partner.logoMediaKey);
      } else {
        modalLogo.removeAttribute('data-media-key');
      }
      if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
        window.CASIC_MEDIA_STORE.hydrateImages(modalLogo.parentElement || modal);
      }
    }
    if (modalTitle) modalTitle.textContent = partner.name;
    if (modalDesc) modalDesc.textContent = partner.role;
    if (modalRole) {
      modalRole.innerHTML = '<strong>Hợp tác cùng CASIC:</strong> ' + escapeHtml(partner.collaboration);
    }
    if (modalActions) {
      const websiteBtn = partner.website
        ? '<a class="ep-btn-primary" href="' + escapeHtml(partner.website) + '" target="_blank" rel="noopener noreferrer">' +
          '<span>Truy cập website chính thức</span>' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>' +
          '</a>'
        : '';
      const contactBtn =
        '<a class="' + (partner.website ? 'ep-btn-secondary' : 'ep-btn-primary') + '" href="contact.html#contact-form">' +
        '<span>Kết nối hợp tác cùng CASIC</span>' +
        '</a>';
      modalActions.innerHTML = websiteBtn + contactBtn;
    }

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const closeBtn = modal.querySelector('[data-ep-modal-close]');
    if (closeBtn) closeBtn.focus();
  }

  function closePartnerModal() {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
  }

  /* Event Bindings */
  categoriesGrid.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-ep-cat]');
    if (!btn) return;
    const catId = btn.getAttribute('data-ep-cat');
    if (!catId) return;
    if (!state.showAll && state.activeCategory === catId) return;
    state.activeCategory = catId;
    state.showAll = false;
    state.visibleLimit = PAGE_SIZE_DYNAMIC;
    syncCategoryActiveState();
    renderShowcase(true);
  });

  if (allToggleBtn) {
    allToggleBtn.addEventListener('click', function () {
      state.showAll = !state.showAll;
      state.visibleLimit = PAGE_SIZE_DYNAMIC;
      syncCategoryActiveState();
      renderShowcase(true);
    });
  }

  if (moreBtn) {
    moreBtn.addEventListener('click', function () {
      const action = moreBtn.getAttribute('data-action');
      const items = state.showAll ? PARTNERS.slice() : getPartnersByCategory(state.activeCategory);
      if (action === 'expand') {
        state.visibleLimit = items.length;
      } else {
        state.visibleLimit = PAGE_SIZE_DYNAMIC;
      }
      renderShowcase(false);
    });
  }

  logosGrid.addEventListener('click', function (e) {
    const card = e.target.closest('[data-partner-open]');
    if (!card) return;
    openPartnerModal(card.getAttribute('data-partner-open'));
  });

  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.closest('[data-ep-modal-close]')) {
        closePartnerModal();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) {
        closePartnerModal();
      }
    });
  }

  /* Boot & Live Sync with CASIC ADMIN Partners */
  renderCategoryCards();
  syncCategoryActiveState();
  renderShowcase(false);

  function handlePartnerLiveSync() {
    refreshPartnersFromAdmin();
    renderCategoryCards();
    syncCategoryActiveState();
    renderShowcase(false);
  }

  if (window.CASIC_PARTNER_STORE && typeof window.CASIC_PARTNER_STORE.subscribe === 'function') {
    window.CASIC_PARTNER_STORE.subscribe(handlePartnerLiveSync);
  }
  window.addEventListener('storage', function (e) {
    if (e && e.key === 'casic_admin_db_v1') {
      handlePartnerLiveSync();
    }
  });
})();
