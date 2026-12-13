/* ============================================================================
   CASIC.VN — DỮ LIỆU HỆ THỐNG 05 CƠ SỞ HỆ SINH THÁI (js/ecosystem-data.js)
   - Dữ liệu tách riêng theo từng cơ sở để dễ bảo trì và cập nhật bổ sung.
   - Chỉ sử dụng thông tin, địa chỉ, số điện thoại và hình ảnh đã xác thực
     trong hệ thống nguồn CASIC.VN; các hạng mục chưa công bố được ghi nhận rõ
     trạng thái chờ cập nhật.
   ============================================================================ */

window.CASIC_ECOSYSTEM_HUBS = [
  {
    id: 'casic-hub',
    index: '01',
    hubNumber: 1,
    name: 'CASIC Hub',
    shortName: 'CASIC Hub',
    role: 'Khu Trung tâm điều phối',
    areaTag: 'P. Ninh Kiều • TP. Cần Thơ',
    cluster: 'ninh-kieu',
    address: '29 Cách Mạng Tháng Tám, phường Ninh Kiều, TP. Cần Thơ',
    shortDesc:
      'Khu Trung tâm điều phối hoạt động toàn hệ thống 05 cơ sở CASIC, đầu mối tiếp nhận hợp tác, kết nối chiến lược và điều phối các chương trình khoa học công nghệ, đổi mới sáng tạo.',
    cardImage: 'image/hubs/01-casic-hub.jpg',
    cardImageAlt: 'Mặt tiền trụ sở CASIC Hub tại số 29 Cách Mạng Tháng Tám, phường Ninh Kiều, TP. Cần Thơ',
    overview: [
      'CASIC Hub tọa lạc tại số 29 Cách Mạng Tháng Tám, phường Ninh Kiều, TP. Cần Thơ — giữ vai trò Khu Trung tâm điều phối chung cho toàn bộ hệ sinh thái 05 cơ sở trực thuộc Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC), Sở Khoa học và Công nghệ TP. Cần Thơ.',
      'Từ điểm kết nối trung tâm này, CASIC điều phối các chương trình khoa học công nghệ, khởi nghiệp sáng tạo, chuyển đổi số và kết nối nguồn lực giữa cơ quan quản lý, viện nghiên cứu, trường đại học, doanh nghiệp và đối tác trong, ngoài nước.'
    ],
    highlights: [
      { label: 'Vai trò phân khu', value: 'Khu Trung tâm điều phối hệ thống' },
      { label: 'Vị trí', value: 'Trung tâm phường Ninh Kiều' },
      { label: 'Trực thuộc', value: 'Sở Khoa học và Công nghệ TP. Cần Thơ' }
    ],
    functions: [
      'Điều phối hoạt động liên kết, phân bổ nguồn lực và vận hành đồng bộ giữa 05 cơ sở trong hệ sinh thái CASIC.',
      'Làm đầu mối tiếp nhận đề xuất hợp tác từ cơ quan quản lý nhà nước, viện nghiên cứu, trường đại học, doanh nghiệp và tổ chức quốc tế.',
      'Phối hợp tổ chức các hoạt động công bố chủ trương, hội nghị chuyên đề và kết nối mạng lưới chuyên gia, Hội đồng tư vấn hệ sinh thái đổi mới sáng tạo TP. Cần Thơ.'
    ],
    activities: [
      'Điều phối tiếp nhận nhu cầu tư vấn giải pháp, kết nối chuyên gia và hợp tác nghiên cứu ứng dụng.',
      'Phối hợp triển khai các diễn đàn, hội thảo khoa học và chương trình thúc đẩy chỉ số đổi mới sáng tạo (PII) của thành phố.',
      'Kênh tiếp nhận đặt lịch làm việc và hướng dẫn kết nối đến đúng cơ sở chức năng phù hợp trong hệ thống CASIC.'
    ],
    updateNote:
      'Danh mục chi tiết các phòng chức năng nội bộ và lịch khai thác không gian riêng tại số 29 Cách Mạng Tháng Tám đang tiếp tục cập nhật theo tài liệu vận hành chính thức.',
    gallery: [
      {
        src: 'image/hubs/01-casic-hub.jpg',
        alt: 'Kiến trúc mặt tiền CASIC Hub tại số 29 Cách Mạng Tháng Tám, phường Ninh Kiều',
        caption: 'Phối cảnh mặt tiền trụ sở CASIC Hub tại số 29 Cách Mạng Tháng Tám, phường Ninh Kiều, TP. Cần Thơ.'
      },
      {
        src: 'image/news/articles/casic-hub.jpg',
        alt: 'CASIC Hub trong hệ thống 5 phân khu chiến lược CASIC',
        caption: 'CASIC Hub — Khu Trung tâm điều phối trong hệ thống 05 phân khu chiến lược của CASIC.'
      },
      {
        src: 'image/news/articles/cong-bo-qd-01-01-07-2026.jpg',
        alt: 'Hoạt động công bố Hội đồng tư vấn Hệ sinh thái ĐMST TP. Cần Thơ',
        caption: 'Hoạt động kết nối, công bố Hội đồng tư vấn Hệ sinh thái ĐMST và khởi nghiệp sáng tạo TP. Cần Thơ.'
      }
    ],
    contact: {
      phone: '02923 824 031',
      phoneHref: 'tel:02923824031',
      email: 'casic@cantho.gov.vn',
      note: 'Đầu mối tiếp nhận thông tin và đặt lịch làm việc toàn hệ thống CASIC.'
    },
    articleUrl: 'tintuc/chi-tiet/chinh-thuc-giao-tru-so-tinh-uy-hau-giang-cu-cho-casic-can-tho.html',
    articleLabel: 'Xem thông tin hệ thống 5 phân khu CASIC',
    map: {
      query: '29 Cách Mạng Tháng Tám, Ninh Kiều, Cần Thơ',
      coordinates: { lat: null, lng: null, verified: false },
      embedUrl:
        'https://maps.google.com/maps?q=29%20C%C3%A1ch%20M%E1%BA%A1ng%20Th%C3%A1ng%20T%C3%A1m%2C%20Ninh%20Ki%E1%BB%81u%2C%20C%E1%BA%A7n%20Th%C6%A1&t=&z=16&ie=UTF8&iwloc=&output=embed',
      directionsUrl:
        'https://www.google.com/maps/search/?api=1&query=29%20C%C3%A1ch%20M%E1%BA%A1ng%20Th%C3%A1ng%20T%C3%A1m%2C%20Ninh%20Ki%E1%BB%81u%2C%20C%E1%BA%A7n%20Th%C6%A1',
      schematicPos: { x: 20, y: 24 }
    },
    bookingSupported: true
  },
  {
    id: 'casic-coworking',
    index: '02',
    hubNumber: 2,
    name: 'CASIC Co-working Space',
    shortName: 'Co-working Space',
    role: 'Khu Làm việc chung & Không gian cộng đồng',
    areaTag: 'P. Cái Khế • TP. Cần Thơ',
    cluster: 'ninh-kieu',
    address: '118/3 Trần Phú, phường Cái Khế, TP. Cần Thơ',
    shortDesc:
      'Khu Làm việc chung mở tại số 118/3 Trần Phú tích hợp không gian Startup Store và khu vực làm việc linh hoạt cho nhóm khởi nghiệp, sinh viên, chuyên gia và doanh nghiệp.',
    cardImage: 'image/hubs/02-casic-coworking.png',
    cardImageAlt: 'Toàn cảnh CASIC Co-working Space và Startup Store tại số 118/3 Trần Phú, phường Cái Khế, TP. Cần Thơ',
    overview: [
      'CASIC Co-working Space đặt tại số 118/3 Trần Phú, phường Cái Khế, TP. Cần Thơ — là Khu Làm việc chung gắn liền với không gian trưng bày sản phẩm khởi nghiệp (Startup Store) và trụ sở hoạt động thường trực của Trung tâm.',
      'Không gian được thiết kế mở, thân thiện và thuận tiện giao thông tại khu vực trung tâm, giúp các cá nhân, nhóm dự án khởi nghiệp, sinh viên nghiên cứu ứng dụng và doanh nghiệp nhỏ tiếp cận môi trường làm việc, trao đổi và kết nối cộng đồng sáng tạo.'
    ],
    highlights: [
      { label: 'Vai trò phân khu', value: 'Khu Làm việc chung & Startup Store' },
      { label: 'Vị trí', value: 'Số 118/3 Trần Phú, P. Cái Khế' },
      { label: 'Đối tượng phục vụ', value: 'Startup, sinh viên, chuyên gia & SME' }
    ],
    functions: [
      'Cung cấp không gian làm việc chung mở (Co-working Space) cho nhóm dự án khởi nghiệp, nhà nghiên cứu và doanh nghiệp đổi mới sáng tạo.',
      'Vận hành khu vực giới thiệu, trưng bày sản phẩm khởi nghiệp (Startup Store) tại mặt tiền khuôn viên cơ sở.',
      'Tạo điểm gặp gỡ cộng đồng phục vụ trao đổi chuyên môn, cố vấn dự án và sinh hoạt mạng lưới khởi nghiệp tại trung tâm thành phố.'
    ],
    activities: [
      'Hỗ trợ chỗ ngồi làm việc linh hoạt và khu vực trao đổi nhóm cho dự án khởi nghiệp sáng tạo.',
      'Trưng bày, kết nối sản phẩm khởi nghiệp và sáng tạo địa phương tại không gian Startup Store.',
      'Tiếp đón cá nhân, tổ chức và đối tác đến làm việc, tìm hiểu dịch vụ khoa học công nghệ tại CASIC.'
    ],
    updateNote:
      'Chi tiết quy chế đăng ký chỗ ngồi, sức chứa từng khu vực và biểu phí khai thác không gian (nếu áp dụng) đang được cập nhật bổ sung từ bộ phận vận hành CASIC.',
    gallery: [
      {
        src: 'image/hubs/02-casic-coworking.png',
        alt: 'Mặt tiền CASIC Co-working Space và Startup Store tại 118/3 Trần Phú',
        caption: 'Khuôn viên thực tế CASIC Co-working Space & Startup Store tại số 118/3 Trần Phú, phường Cái Khế.'
      },
      {
        src: 'image/news/articles/casic-co-working-space.jpg',
        alt: 'CASIC Co-working Space trong hệ thống 5 cơ sở CASIC',
        caption: 'Góc nhận diện Khu Làm việc chung CASIC Co-working Space.'
      },
      {
        src: 'image/news/articles/hoat-dong-ket-noi-cung-cau-1.jpg',
        alt: 'Hoạt động kết nối cộng đồng khởi nghiệp và cung cầu công nghệ tại Cần Thơ',
        caption: 'Hoạt động kết nối sản phẩm, trao đổi giữa doanh nghiệp và cộng đồng đổi mới sáng tạo TP. Cần Thơ.'
      }
    ],
    contact: {
      phone: '02923 824 031',
      phoneHref: 'tel:02923824031',
      email: 'casic@cantho.gov.vn',
      note: 'Liên hệ trước để được hướng dẫn lịch tham quan và sử dụng không gian làm việc chung.'
    },
    articleUrl: 'tintuc/chi-tiet/chinh-thuc-giao-tru-so-tinh-uy-hau-giang-cu-cho-casic-can-tho.html',
    articleLabel: 'Xem thông tin hệ thống 5 phân khu CASIC',
    map: {
      query: '118/3 Trần Phú, Cái Khế, Cần Thơ',
      coordinates: { lat: null, lng: null, verified: false },
      embedUrl:
        'https://maps.google.com/maps?q=118%2F3%20Tr%E1%BA%A7n%20Ph%C3%BA%2C%20C%C3%A1i%20Kh%E1%BA%BF%2C%20C%E1%BA%A7n%20Th%C6%A1&t=&z=16&ie=UTF8&iwloc=&output=embed',
      directionsUrl:
        'https://www.google.com/maps/search/?api=1&query=118%2F3%20Tr%E1%BA%A7n%20Ph%C3%BA%2C%20C%C3%A1i%20Kh%E1%BA%BF%2C%20C%E1%BA%A7n%20Th%C6%A1',
      schematicPos: { x: 44, y: 20 }
    },
    bookingSupported: true
  },
  {
    id: 'casic-services',
    index: '03',
    hubNumber: 3,
    name: 'CASIC Services Hub',
    shortName: 'Services Hub',
    role: 'Khu Tư vấn & Cung ứng dịch vụ KH&CN, ĐMST và CĐS',
    areaTag: 'P. Vị Tân • Phía Nam',
    cluster: 'vi-tan',
    address: '07 Điện Biên Phủ, phường Vị Tân, TP. Cần Thơ',
    shortDesc:
      '“Trạm kết nối vệ tinh phía Nam” tại số 07 Điện Biên Phủ, hội tụ sảnh trưng bày sản phẩm OCOP & Startup, Library Room, phòng họp đào tạo và khu ươm tạo – cung ứng dịch vụ KH&CN.',
    cardImage: 'image/hubs/03-casic-services.png',
    cardImageAlt: 'Mặt tiền cơ sở CASIC Services Hub tại số 07 Điện Biên Phủ, phường Vị Tân, TP. Cần Thơ',
    overview: [
      'CASIC Services Hub tọa lạc tại số 07 Điện Biên Phủ, phường Vị Tân, TP. Cần Thơ — được định vị là “Trạm kết nối vệ tinh phía Nam”, liên kết trực tiếp với Khu phức hợp Khởi nghiệp và Đổi mới sáng tạo (CASIC Complex Hub) và Khu Công nghệ số Hậu Giang.',
      'Cơ sở đã hoàn thiện nâng chất đồng bộ hệ thống không gian gồm: Sảnh trưng bày công nghệ & OCOP, Không gian tri thức (Library Room), Phòng họp lớn, Phòng họp 20 người, không gian làm việc chung và khu vực nghỉ ngơi ngắn hạn dành cho chuyên gia đến công tác.'
    ],
    highlights: [
      { label: 'Định vị chiến lược', value: 'Trạm kết nối vệ tinh phía Nam' },
      { label: 'Liên kết trực tiếp', value: 'CASIC Complex Hub & Khu Công nghệ số' },
      { label: 'Phân khu hoàn thiện', value: 'Sảnh trưng bày, Library Room, 02 Phòng họp' }
    ],
    functions: [
      'Ươm tạo & Tăng tốc: Hỗ trợ hoàn thiện ý tưởng, mô hình kinh doanh, kết nối trực tiếp với mạng lưới chuyên gia và nhà đầu tư.',
      'Cung cấp không gian làm việc chung (Co-working Space) linh hoạt, Không gian tri thức (Library Room) và khu vực làm việc ngắn hạn dành cho chuyên gia.',
      'Tổ chức sự kiện, Techfest, kết nối cung – cầu công nghệ vùng/quốc gia và hỗ trợ thử nghiệm công nghệ, mô hình kinh doanh mới có kiểm soát (Sandbox).'
    ],
    activities: [
      'Sảnh Trưng Bày & Khu OCOP – Startup: Trưng bày hàng chục sản phẩm OCOP, sản phẩm khởi nghiệp sáng tạo và giải pháp công nghệ mới.',
      'Đào tạo & Tập huấn chuyên sâu: Tổ chức các chương trình thực hành tại Phòng họp lớn (như khóa quản lý, khai thác tài sản trí tuệ phối hợp IPTC – ĐHQG TP.HCM).',
      'Hội thảo, kết nối đối tác & Library Room: Phục vụ học tập, chia sẻ tri thức KH&CN, ĐMST – CĐS và phiên làm việc chuyên đề tại Phòng họp 20 người.'
    ],
    updateNote: '',
    gallery: [
      {
        src: 'image/news/articles/h07-2.jpg',
        alt: 'Sảnh trưng bày sản phẩm và công nghệ mới tại CASIC Services Hub',
        caption: 'Sảnh Trưng Bày: Nơi nhà quản lý, chuyên gia, nhà đầu tư và startup tham quan các sản phẩm, công nghệ mới.'
      },
      {
        src: 'image/news/articles/h07-3.jpg',
        alt: 'Khu vực trưng bày sản phẩm OCOP và startup tại CASIC Services Hub',
        caption: 'Khu vực OCOP & Startup: Trưng bày hàng chục sản phẩm OCOP và sản phẩm khởi nghiệp tiêu biểu.'
      },
      {
        src: 'image/news/articles/h07-4.jpg',
        alt: 'Không gian tri thức Library Room tại CASIC Services Hub',
        caption: 'Library Room: Không gian tri thức KH&CN, đổi mới sáng tạo và chuyển đổi số mở cho cộng đồng.'
      },
      {
        src: 'image/news/articles/h07-5.jpg',
        alt: 'Phòng họp lớn Meeting Room tại CASIC Services Hub',
        caption: 'Phòng Họp Lớn (Meeting Room): Đầy đủ trang thiết bị cho đào tạo, tập huấn, hội nghị và hội thảo.'
      },
      {
        src: 'image/news/articles/h07-6.jpg',
        alt: 'Phòng họp 20 người tại CASIC Services Hub',
        caption: 'Phòng Họp 20 người: Không gian thảo luận, hội ý chuyên đề giữa CASIC, startup và đối tác.'
      },
      {
        src: 'image/news/articles/ctdt-dn-shtt-toancanh.jpg',
        alt: 'Khóa đào tạo quản lý tài sản trí tuệ thực tế tại CASIC Services Hub',
        caption: 'Hoạt động đào tạo, tư vấn thực hành quản lý và khai thác tài sản trí tuệ cho doanh nghiệp tại cơ sở.'
      }
    ],
    contact: {
      phone: '0292 382 40 31 – 0292 383 66 77',
      phoneHref: 'tel:02923824031',
      email: 'casic@cantho.gov.vn',
      note: 'Số điện thoại tiếp nhận niêm yết trực tiếp tại cơ sở số 07 Điện Biên Phủ, P. Vị Tân.'
    },
    articleUrl: 'tintuc/chi-tiet/hoan-thien-nang-chat-khong-gian-casic-services-hub.html',
    articleLabel: 'Đọc bài giới thiệu không gian CASIC Services Hub',
    map: {
      query: '07 Điện Biên Phủ, Vị Tân, Cần Thơ',
      coordinates: { lat: null, lng: null, verified: false },
      embedUrl:
        'https://maps.google.com/maps?q=07%20%C4%90i%E1%BB%87n%20Bi%C3%AAn%20Ph%E1%BB%A7%2C%20V%E1%BB%8B%20T%C3%A2n%2C%20C%E1%BA%A7n%20Th%C6%A1&t=&z=16&ie=UTF8&iwloc=&output=embed',
      directionsUrl:
        'https://www.google.com/maps/search/?api=1&query=07%20%C4%90i%E1%BB%87n%20Bi%C3%AAn%20Ph%E1%BB%A7%2C%20V%E1%BB%8B%20T%C3%A2n%2C%20C%E1%BA%A7n%20Th%C6%A1',
      schematicPos: { x: 24, y: 47 }
    },
    bookingSupported: true
  },
  {
    id: 'casic-local',
    index: '04',
    hubNumber: 4,
    name: 'CASIC Local Hub',
    shortName: 'Local Hub',
    role: 'Khu Khởi nghiệp & ĐMST đặc thù địa phương',
    areaTag: 'P. Phú Lợi • Đông Nam',
    cluster: 'phu-loi',
    address: '217 Trần Bình Trọng, phường Phú Lợi, TP. Cần Thơ',
    shortDesc:
      '“Cổng liên kết đổi mới sáng tạo, khởi nghiệp sáng tạo phía Đông Nam” tại số 217 Trần Bình Trọng, hỗ trợ ươm tạo dự án khai thác tài nguyên bản địa về nông nghiệp, thủy sản và năng lượng tái tạo.',
    cardImage: 'image/hubs/04-casic-local.png',
    cardImageAlt: 'Mặt tiền trụ sở CASIC Local Hub tại số 217 Trần Bình Trọng, phường Phú Lợi, TP. Cần Thơ',
    overview: [
      'CASIC Local Hub tọa lạc tại số 217 Trần Bình Trọng, ngay trung tâm đô thị phường Phú Lợi, TP. Cần Thơ — được định vị là “cổng liên kết đổi mới sáng tạo, khởi nghiệp sáng tạo phía Đông Nam” của TP. Cần Thơ.',
      'Cơ sở tập trung hỗ trợ, hoàn thiện các ý tưởng khởi nghiệp đổi mới sáng tạo đặc thù địa phương, khai thác thế mạnh bản địa về nông nghiệp, thủy sản và năng lượng tái tạo của TP. Cần Thơ và vùng Đồng bằng sông Cửu Long.'
    ],
    highlights: [
      { label: 'Định vị chiến lược', value: 'Cổng liên kết ĐMST phía Đông Nam' },
      { label: 'Thế mạnh bản địa', value: 'Nông nghiệp, thủy sản, năng lượng tái tạo' },
      { label: 'Không gian sẵn sàng', value: 'Trưng bày, 02 Phòng họp, Expert Room, Co-working' }
    ],
    functions: [
      'Cung cấp dịch vụ ươm tạo, hoàn thiện ý tưởng, mô hình kinh doanh, kết nối đầu tư, chuyên gia và phát triển thị trường cho dự án khai thác tài nguyên bản địa.',
      'Trưng bày, giới thiệu các sản phẩm OCOP và sản phẩm đổi mới sáng tạo, khởi nghiệp đặc thù địa phương.',
      'Bố trí chỗ làm việc linh hoạt (Co-working Space), Phòng Chuyên gia (Expert Room) và 02 phòng họp chuyên dụng cho cá nhân, nhóm dự án, SME và Startup.'
    ],
    activities: [
      'Sảnh chính & Khu trưng bày OCOP: Không gian mở cho tổ chức, doanh nghiệp, startup và nhà đầu tư tham quan, kết nối sản phẩm đặc thù.',
      'Phòng họp 1 & Phòng họp 2: Phục vụ thảo luận chuyên môn quy mô nhỏ và tổ chức đào tạo, tập huấn, hội thảo khởi nghiệp sáng tạo.',
      'Phòng Chuyên gia (Expert Room) & Co-working Space: Không gian làm việc chuyên nghiệp đầy đủ internet, bàn họp, máy in, khu vực giải khát cho chuyên gia và đội ngũ dự án.'
    ],
    updateNote: '',
    gallery: [
      {
        src: 'image/news/articles/s217-2.jpg',
        alt: 'Không gian trưng bày sảnh chính CASIC Local Hub',
        caption: 'Sảnh chính: Không gian trưng bày mở thuận tiện cho doanh nghiệp, startup và nhà đầu tư đến tham quan.'
      },
      {
        src: 'image/news/articles/s217-3.jpg',
        alt: 'Khu vực trưng bày sản phẩm OCOP tại CASIC Local Hub',
        caption: 'Khu vực trưng bày: Quy tụ hàng chục sản phẩm OCOP và sản phẩm khởi nghiệp đặc thù địa phương.'
      },
      {
        src: 'image/news/articles/s217-4.jpg',
        alt: 'Phòng họp 1 Meeting Room 1 tại CASIC Local Hub',
        caption: 'Phòng họp 1 (Meeting Room 1): Không gian trao đổi chuyên đề giữa CASIC, chuyên gia, nhà đầu tư và startup.'
      },
      {
        src: 'image/news/articles/s217-5.jpg',
        alt: 'Phòng họp 2 Meeting Room 2 tại CASIC Local Hub',
        caption: 'Phòng họp 2 (Meeting Room 2): Địa điểm tổ chức các chương trình đào tạo, tập huấn và hội thảo ĐMST.'
      },
      {
        src: 'image/news/articles/s217-6.jpg',
        alt: 'Phòng Chuyên gia Expert Room tại CASIC Local Hub',
        caption: 'Phòng Chuyên gia (Expert Room): Không gian làm việc chuyên nghiệp cho chuyên gia, nhà khoa học.'
      },
      {
        src: 'image/news/articles/s217-7.jpg',
        alt: 'Không gian làm việc chung Co-working Space tại CASIC Local Hub',
        caption: 'Không gian làm việc chung (Co-working Space) trang bị đầy đủ tiện ích làm việc cho cộng đồng.'
      }
    ],
    contact: {
      phone: '0292 383 66 77',
      phoneHref: 'tel:02923836677',
      email: 'casic@cantho.gov.vn',
      note: 'Số điện thoại tiếp nhận niêm yết trực tiếp tại cơ sở số 217 Trần Bình Trọng, P. Phú Lợi.'
    },
    articleUrl: 'tintuc/chi-tiet/hoan-thien-khong-gian-trung-bay-casic-local-hub-217-tran-binh-trong.html',
    articleLabel: 'Đọc bài giới thiệu không gian CASIC Local Hub',
    map: {
      query: '217 Trần Bình Trọng, Phú Lợi, Cần Thơ',
      coordinates: { lat: 9.601577890484437, lng: 105.9673795740336, verified: true },
      embedUrl:
        'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3933.9267269250004!2d105.9673795740336!3d9.601577890484437!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x31a05300606e98bd%3A0x25ea469b1fe433bf!2zVHJ1bmcgdMOibSBLaOG7n2kgbmdoaeG7h3AgdsOgIMSQ4buVaSBt4bubaSBzw6FuZyB04bqhbw!5e0!3m2!1svi!2s!4v1795167849085!5m2!1svi!2s',
      directionsUrl: 'https://www.google.com/maps/search/?api=1&query=9.601577890484437,105.9673795740336',
      schematicPos: { x: 79, y: 46 }
    },
    bookingSupported: true
  },
  {
    id: 'casic-complex',
    index: '05',
    hubNumber: 5,
    name: 'CASIC Complex Hub',
    shortName: 'Complex Hub',
    role: 'Khu phức hợp Khởi nghiệp & Đổi mới sáng tạo trọng điểm',
    areaTag: 'P. Vị Tân • Quy mô cấp vùng',
    cluster: 'vi-tan',
    featured: true,
    address: 'Đường Nguyễn Huệ, phường Vị Tân, TP. Cần Thơ',
    shortDesc:
      'Khu phức hợp trọng điểm hình thành tại khuôn viên Tỉnh ủy Hậu Giang (cũ) theo Quyết định số 2924/QĐ-UBND, tích hợp cụm R&D đại học, cụm ĐMST doanh nghiệp và định hướng mạng lưới 10 phòng thí nghiệm chuyên sâu.',
    cardImage: 'image/hubs/05-casic-complex.png',
    cardImageAlt: 'Toàn cảnh Khu phức hợp Khởi nghiệp và Đổi mới sáng tạo CASIC Complex Hub tại đường Nguyễn Huệ, phường Vị Tân, TP. Cần Thơ',
    overview: [
      'Theo Quyết định số 2924/QĐ-UBND ngày 19/06/2026 của UBND TP. Cần Thơ, toàn bộ cơ sở nhà, đất tại khuôn viên trụ sở Tỉnh ủy Hậu Giang (cũ), đường Nguyễn Huệ, phường Vị Tân đã được chính thức giao cho Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ quản lý, sử dụng nhằm hình thành Khu phức hợp Khởi nghiệp và Đổi mới sáng tạo (CASIC Complex Hub).',
      'Đây là phân khu thứ 5 có quy mô lớn nhất trong hệ thống hạ tầng CASIC, hướng tới thu hút viện nghiên cứu, trường đại học, tập đoàn công nghệ, doanh nghiệp KH&CN và startup trong, ngoài nước về đầu tư, nghiên cứu, thử nghiệm và thương mại hóa công nghệ cho TP. Cần Thơ và toàn vùng ĐBSCL.'
    ],
    highlights: [
      { label: 'Cơ sở pháp lý', value: 'Quyết định 2924/QĐ-UBND (19/06/2026)' },
      { label: 'Định hướng hạ tầng', value: 'Cụm R&D, Cụm ĐMST & 10 Phòng Lab' },
      { label: 'Tầm ảnh hưởng', value: 'TP. Cần Thơ & vùng ĐBSCL' }
    ],
    functions: [
      'Cụm R&D (Nghiên cứu và Phát triển): Quy tụ các trung tâm nghiên cứu, ứng dụng chuyên sâu thuộc các trường đại học và đơn vị khoa học.',
      'Cụm Đổi mới sáng tạo Doanh nghiệp – Viện – Trường: Không gian hợp tác đầu tư, nghiên cứu, ứng dụng công nghệ và chuyển đổi số cho tập đoàn, doanh nghiệp KH&CN và startup.',
      'Không gian kết nối cộng đồng, triển lãm công nghệ, dịch vụ hỗ trợ khởi nghiệp và làm việc mở quy mô lớn.'
    ],
    activities: [
      'Triển khai định hướng mạng lưới 10 phòng thí nghiệm chuyên sâu phục vụ nghiên cứu, thử nghiệm và đổi mới công nghệ.',
      'Kết nối các chương trình hợp tác chiến lược về công nghệ lõi, nông nghiệp công nghệ cao, chuyển đổi số và phát triển năng lượng xanh gắn với khu phức hợp.',
      'Tổ chức triển lãm công nghệ, không gian kết nối cộng đồng và thu hút dự án đầu tư đổi mới sáng tạo cấp vùng.'
    ],
    labs: [
      'AI Lab',
      'IC Lab',
      '3D Lab',
      'A&R Lab',
      'Next Material',
      'Agri-Refining',
      'Digital Lab',
      'Design Lab',
      'Visual Lab',
      'Logistics Lab'
    ],
    updateNote:
      'Tiến độ vận hành chi tiết từng phân khu chức năng và cơ chế đăng ký đặt văn phòng/phòng thí nghiệm tại CASIC Complex Hub đang được cập nhật theo lộ trình triển khai chính thức.',
    gallery: [
      {
        src: 'image/hubs/05-casic-complex.png',
        alt: 'Toàn cảnh Khu phức hợp CASIC Complex Hub đường Nguyễn Huệ, phường Vị Tân',
        caption: 'Toàn cảnh Khu phức hợp Khởi nghiệp và Đổi mới sáng tạo CASIC Complex Hub, đường Nguyễn Huệ, phường Vị Tân.'
      },
      {
        src: 'image/news/articles/casic-complex-hub-02.jpg',
        alt: 'Khuôn viên trụ sở bàn giao cho CASIC theo Quyết định 2924/QĐ-UBND',
        caption: 'Khuôn viên trụ sở Tỉnh ủy Hậu Giang (cũ) chính thức bàn giao cho CASIC quản lý theo Quyết định 2924/QĐ-UBND.'
      },
      {
        src: 'image/news/articles/casic-complex-hub.jpg',
        alt: 'Phối cảnh định hướng hình thành CASIC Complex Hub',
        caption: 'Định hướng tổ chức các cụm R&D, cụm ĐMST và không gian cộng đồng tại CASIC Complex Hub.'
      },
      {
        src: 'image/news/articles/1-ban-giao-tru-so.jpg',
        alt: 'Buổi làm việc về mô hình Trung tâm ĐMST và bàn giao trụ sở',
        caption: 'Lãnh đạo TP. Cần Thơ làm việc về chủ trương bàn giao trụ sở và phát triển mô hình Trung tâm ĐMST.'
      }
    ],
    contact: {
      phone: '02923 824 031',
      phoneHref: 'tel:02923824031',
      email: 'casic@cantho.gov.vn',
      note: 'Liên hệ đầu mối điều phối CASIC để tìm hiểu thông tin hợp tác, đầu tư và đặt phòng lab tại khu phức hợp.'
    },
    articleUrl: 'tintuc/chi-tiet/chinh-thuc-giao-tru-so-tinh-uy-hau-giang-cu-cho-casic-can-tho.html',
    articleLabel: 'Đọc thông tin Quyết định 2924/QĐ-UBND về CASIC Complex Hub',
    map: {
      query: 'Đường Nguyễn Huệ, Vị Tân, Cần Thơ',
      coordinates: { lat: null, lng: null, verified: false },
      embedUrl:
        'https://maps.google.com/maps?q=%C4%90%C6%B0%E1%BB%9Dng%20Nguy%E1%BB%85n%20Hu%E1%BB%87%2C%20V%E1%BB%8B%20T%C3%A2n%2C%20C%E1%BA%A7n%20Th%C6%A1&t=&z=16&ie=UTF8&iwloc=&output=embed',
      directionsUrl:
        'https://www.google.com/maps/search/?api=1&query=%C4%90%C6%B0%E1%BB%9Dng%20Nguy%E1%BB%85n%20Hu%E1%BB%87%2C%20V%E1%BB%8B%20T%C3%A2n%2C%20C%E1%BA%A7n%20Th%C6%A1',
      schematicPos: { x: 52, y: 43 }
    },
    bookingSupported: true
  }
];
