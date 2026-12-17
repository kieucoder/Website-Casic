/* ============================================================================
   CASIC SPACE CATALOG — Facilities & Configurable Rooms Dataset (js/rooms-data.js)
   - Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)
   - Dùng cho trang Khám phá & Đặt phòng (dat-phong.html) và Chi tiết phòng (chi-tiet-phong.html)
   - NGUYÊN TẮC MINH BẠCH DỮ LIỆU:
     + Thông tin 05 cơ sở (tên, địa chỉ, ảnh thực tế) là dữ liệu chính thức CASIC.
     + Danh mục phòng/không gian, sức chứa tham khảo, thiết bị và công năng chi tiết
       được cấu hình theo đặc thù từng cơ sở và gắn cờ isDemoData: true (dữ liệu minh họa
       giai đoạn Frontend, sẵn sàng thay bằng API từ Backend).
     + Không tạo lịch trống giả — mọi phòng đều hiển thị thông báo yêu cầu gửi đăng ký
       để CASIC kiểm tra và xác nhận thời gian sử dụng thực tế.
   ============================================================================ */

(function (global) {
  'use strict';

  const SELECTION_STORAGE_KEY = 'casic_room_selection_v1';
  const SCHEDULE_NOTICE = 'Vui lòng gửi yêu cầu để CASIC kiểm tra và xác nhận thời gian sử dụng.';

  const SUPPORT_INFO = {
    unit: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
    hotline: '02923 824 031',
    hotlineHref: 'tel:02923824031',
    email: 'casic@cantho.gov.vn',
    hours: 'Thứ 2 – Thứ 6 • 07:30 – 11:30 & 13:30 – 17:00'
  };

  /* --------------------------------------------------------------------------
     1. 05 CƠ SỞ CHÍNH THỨC CỦA CASIC
     -------------------------------------------------------------------------- */
  const FACILITIES = [
    {
      id: 'casic-hub',
      hubNumber: 1,
      code: '01',
      name: 'CASIC Hub',
      shortName: 'CASIC Hub',
      area: 'P. Ninh Kiều',
      address: '29 Cách Mạng Tháng Tám, P. Ninh Kiều, TP. Cần Thơ',
      shortDesc: 'Đầu mối điều phối hệ thống CASIC, không gian họp chuyên đề, tọa đàm khoa học và tiếp đón đối tác chiến lược.',
      image: 'image/hubs/01-casic-hub.jpg',
      alt: 'Trụ sở CASIC Hub tại 29 Cách Mạng Tháng Tám, P. Ninh Kiều, TP. Cần Thơ',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=29+C%C3%A1ch+M%E1%BA%A1ng+Th%C3%A1ng+T%C3%A1m,+Ninh+Ki%E1%BB%81u,+C%E1%BA%A7n+Th%C6%A1'
    },
    {
      id: 'casic-coworking',
      hubNumber: 2,
      code: '02',
      name: 'CASIC Coworking Space',
      shortName: 'Coworking Space',
      area: 'P. Cái Khế',
      address: '118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ',
      shortDesc: 'Không gian làm việc chung mở tại trung tâm thành phố, linh hoạt cho startup, nhóm dự án và chuyên gia sáng tạo.',
      image: 'image/hubs/02-casic-coworking.png',
      alt: 'CASIC Coworking Space tại 118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=118/3+Tr%E1%BA%A7n+Ph%C3%BA,+C%C3%A1i+Kh%E1%BA%BF,+C%E1%BA%A7n+Th%C6%A1'
    },
    {
      id: 'casic-services',
      hubNumber: 3,
      code: '03',
      name: 'CASIC Services Hub',
      shortName: 'Services Hub',
      area: 'P. Vị Tân',
      address: '07 Điện Biên Phủ, P. Vị Tân, TP. Cần Thơ',
      shortDesc: 'Cơ sở đào tạo nâng cao năng lực, tập huấn chuyên sâu và tư vấn dịch vụ khoa học công nghệ cho doanh nghiệp.',
      image: 'image/hubs/03-casic-services.png',
      alt: 'CASIC Services Hub tại 07 Điện Biên Phủ, P. Vị Tân, TP. Cần Thơ',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=07+%C4%90i%E1%BB%87n+Bi%C3%AAn+Ph%E1%BB%A7,+V%E1%BB%8B+T%C3%A2n,+C%E1%BA%A7n+Th%C6%A1'
    },
    {
      id: 'casic-local',
      hubNumber: 4,
      code: '04',
      name: 'CASIC Local Hub',
      shortName: 'Local Hub',
      area: 'P. Phú Lợi',
      address: '217 Trần Bình Trọng, P. Phú Lợi, TP. Cần Thơ',
      shortDesc: 'Điểm kết nối hệ sinh thái cơ sở, hỗ trợ hợp tác xã, chủ thể OCOP và doanh nghiệp đổi mới sáng tạo địa phương.',
      image: 'image/hubs/04-casic-local.png',
      alt: 'CASIC Local Hub tại 217 Trần Bình Trọng, P. Phú Lợi, TP. Cần Thơ',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=217+Tr%E1%BA%A7n+B%C3%ACnh+Tr%E1%BB%8Dng,+Ph%C3%BA+L%E1%BB%A3i,+C%E1%BA%A7n+Th%C6%A1'
    },
    {
      id: 'casic-complex',
      hubNumber: 5,
      code: '05',
      name: 'CASIC Complex Hub',
      shortName: 'Complex Hub',
      area: 'P. Vị Tân',
      address: 'Đường Nguyễn Huệ, P. Vị Tân, TP. Cần Thơ',
      shortDesc: 'Khu phức hợp đổi mới sáng tạo quy mô lớn gồm Không gian STEAM/STEM, Không gian Chuyển đổi số, Không gian Sáng tạo, hội thảo vùng ĐBSCL và triển lãm công nghệ.',
      image: 'image/hubs/05-casic-complex.png',
      alt: 'CASIC Complex Hub tại đường Nguyễn Huệ, P. Vị Tân, TP. Cần Thơ',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=%C4%90%C6%B0%E1%BB%9Dng+Nguy%E1%BB%85n+Hu%E1%BB%87,+V%E1%BB%8B+T%C3%A2n,+C%E1%BA%A7n+Th%C6%A1'
    }
  ];

  /* --------------------------------------------------------------------------
     2. BỘ LỌC DANH MỤC, SỨC CHỨA & MỤC ĐÍCH SỬ DỤNG
     -------------------------------------------------------------------------- */
  const SPACE_CATEGORIES = [
    'Phòng họp',
    'Phòng hội thảo',
    'Phòng đào tạo',
    'Không gian tổ chức sự kiện',
    'Không gian làm việc chung',
    'Chỗ ngồi cá nhân'
  ];

  const CAPACITY_RANGES = [
    { id: 'all', label: 'Tất cả sức chứa' },
    { id: '1-10', label: '1 – 10 người', min: 1, max: 10 },
    { id: '11-30', label: '11 – 30 người', min: 11, max: 30 },
    { id: '31-100', label: '31 – 100 người', min: 31, max: 100 },
    { id: '100+', label: 'Trên 100 người', min: 101, max: 9999 }
  ];

  const PURPOSE_OPTIONS = [
    { id: 'all', label: 'Tất cả mục đích sử dụng' },
    { id: 'hop-nhom', label: 'Họp & làm việc nhóm' },
    { id: 'hoi-thao-dao-tao', label: 'Hội thảo & đào tạo' },
    { id: 'su-kien-trien-lam', label: 'Sự kiện & triển lãm' },
    { id: 'lam-viec-coworking', label: 'Làm việc cá nhân & Coworking' },
    { id: 'tu-van-doi-tac', label: 'Tư vấn & tiếp đối tác' }
  ];

  /* --------------------------------------------------------------------------
     3. DANH MỤC PHÒNG & KHÔNG GIAN CẤU HÌNH THEO TỪNG CƠ SỞ (DỮ LIỆU MINH HỌA)
     Mỗi cơ sở chỉ khai báo các không gian phù hợp đặc thù hoạt động thực tế.
     -------------------------------------------------------------------------- */
  const ROOMS = [
    /* === 01. CASIC HUB (29 Cách Mạng Tháng Tám) === */
    {
      id: 'hub-meeting-dieuphoi',
      facilityId: 'casic-hub',
      name: 'Phòng họp Điều phối & Đối tác',
      category: 'Phòng họp',
      capacityLabel: '10 – 20 người (tham khảo)',
      minCap: 10,
      maxCap: 20,
      defaultAttendees: 12,
      purposes: ['hop-nhom', 'tu-van-doi-tac'],
      purposeLabels: ['Họp & làm việc nhóm', 'Tư vấn & tiếp đối tác'],
      featuredAmenities: ['Màn hình trình chiếu lớn', 'Họp trực tuyến Hybrid', 'Wi-Fi tốc độ cao', 'Âm thanh hội nghị'],
      shortDesc: 'Không gian họp trang trọng tại trụ sở điều phối CASIC Hub, phù hợp họp chuyên đề, làm việc với đối tác và hội đồng tư vấn.',
      functionalDesc: [
        'Phòng họp Điều phối & Đối tác được bố trí theo phong cách hội nghị chuyên nghiệp, bảo đảm sự riêng tư và tập trung cao cho các buổi trao đổi hợp tác, ký kết biên bản ghi nhớ, họp ban điều phối và thẩm định dự án đổi mới sáng tạo.',
        'Không gian hỗ trợ kết nối trình chiếu đa thiết bị và họp trực tuyến với các chuyên gia, viện – trường ngoài địa bàn TP. Cần Thơ.'
      ],
      equipmentList: [
        { icon: 'screen', label: 'Màn hình trình chiếu / LED độ phân giải cao (minh họa)' },
        { icon: 'video', label: 'Thiết bị hỗ trợ họp trực tuyến Hybrid' },
        { icon: 'mic', label: 'Hệ thống micro hội nghị & âm thanh phòng họp' },
        { icon: 'wifi', label: 'Đường truyền Wi-Fi băng thông rộng' },
        { icon: 'board', label: 'Bảng viết & khu vực ghi chú thảo luận' },
        { icon: 'ac', label: 'Hệ thống điều hòa & ánh sáng chuẩn hội họp' }
      ],
      coverImage: 'image/news/articles/skhcn-lam-viec-voi-ct-group-1.jpg',
      gallery: [
        { src: 'image/news/articles/skhcn-lam-viec-voi-ct-group-1.jpg', caption: 'Không gian phiên họp làm việc và kết nối đối tác tại CASIC Hub' },
        { src: 'image/news/articles/skhcn-lam-viec-voi-ct-group-2.jpg', caption: 'Góc bàn họp dài bố trí phục vụ trao đổi chuyên đề' },
        { src: 'image/news/articles/skhcn-lam-viec-voi-ct-group-3.jpg', caption: 'Khu vực trình bày và thảo luận giữa đại diện đơn vị & chuyên gia' },
        { src: 'image/hubs/01-casic-hub.jpg', caption: 'Mặt tiền trụ sở CASIC Hub tại 29 Cách Mạng Tháng Tám, P. Ninh Kiều' }
      ],
      isDemoData: true,
      demoNote: 'Thông số sức chứa, thiết bị và bố cục phòng là dữ liệu minh họa giai đoạn Frontend; CASIC sẽ xác nhận điều kiện thực tế khi tiếp nhận yêu cầu.'
    },
    {
      id: 'hub-seminar-chuyende',
      facilityId: 'casic-hub',
      name: 'Phòng Hội thảo Chuyên đề KH&CN',
      category: 'Phòng hội thảo',
      capacityLabel: '30 – 60 người (tham khảo)',
      minCap: 30,
      maxCap: 60,
      defaultAttendees: 40,
      purposes: ['hoi-thao-dao-tao', 'tu-van-doi-tac'],
      purposeLabels: ['Hội thảo & đào tạo', 'Tư vấn & tiếp đối tác'],
      featuredAmenities: ['Sân khấu & bục phát biểu', 'Hệ thống âm thanh hội trường', 'Màn hình trình chiếu', 'Bố trí ghế linh hoạt'],
      shortDesc: 'Không gian tổ chức tọa đàm khoa học, hội thảo chính sách đổi mới sáng tạo và công bố chương trình hỗ trợ doanh nghiệp.',
      functionalDesc: [
        'Phòng Hội thảo Chuyên đề tại CASIC Hub đáp ứng các buổi báo cáo khoa học, tọa đàm chính sách, hội nghị kết nối cung – cầu công nghệ và chương trình phổ biến giải pháp chuyển đổi số quy mô vừa.',
        'Bố cục ghế ngồi có thể sắp xếp theo dạng hội trường hoặc bàn thảo luận nhóm tùy theo kịch bản chương trình sau khi trao đổi cùng bộ phận vận hành CASIC.'
      ],
      equipmentList: [
        { icon: 'screen', label: 'Màn hình trình chiếu trung tâm khổ lớn (minh họa)' },
        { icon: 'mic', label: 'Hệ thống âm thanh, micro không dây & bục phát biểu' },
        { icon: 'wifi', label: 'Wi-Fi tốc độ cao phục vụ đại biểu tham dự' },
        { icon: 'layout', label: 'Bàn ghế hội thảo bố trí linh hoạt theo kịch bản' },
        { icon: 'power', label: 'Nguồn điện hỗ trợ thiết bị trình diễn & ghi hình' },
        { icon: 'ac', label: 'Không gian điều hòa & sảnh đón tiếp đại biểu' }
      ],
      coverImage: 'image/news/articles/cong-bo-qd-01-01-07-2026.jpg',
      gallery: [
        { src: 'image/news/articles/cong-bo-qd-01-01-07-2026.jpg', caption: 'Toàn cảnh hội thảo và chương trình công bố chuyên môn' },
        { src: 'image/news/articles/cong-bo-qd-02-01-07-2026.jpg', caption: 'Khu vực bục phát biểu và trình bày tham luận' },
        { src: 'image/news/articles/cong-bo-qd-03-01-07-2026.jpg', caption: 'Không gian đại biểu tham dự tọa đàm chuyên đề' },
        { src: 'image/news/articles/casic-hub.jpg', caption: 'Khuôn viên trụ sở CASIC Hub TP. Cần Thơ' }
      ],
      isDemoData: true,
      demoNote: 'Dữ liệu minh họa giai đoạn Frontend — sức chứa và phương án set-up thực tế được thống nhất khi CASIC xác nhận lịch.'
    },

    /* === 02. CASIC COWORKING SPACE (118/3 Trần Phú) === */
    {
      id: 'cw-open-coworking',
      facilityId: 'casic-coworking',
      name: 'Không gian Làm việc Chung Mở',
      category: 'Không gian làm việc chung',
      capacityLabel: '5 – 30 người (tham khảo)',
      minCap: 5,
      maxCap: 30,
      defaultAttendees: 8,
      purposes: ['lam-viec-coworking', 'hop-nhom'],
      purposeLabels: ['Làm việc cá nhân & Coworking', 'Họp & làm việc nhóm'],
      featuredAmenities: ['Bàn làm việc mở', 'Wi-Fi tốc độ cao', 'Ổ điện đa năng', 'Kết nối Startup Store'],
      shortDesc: 'Môi trường coworking hiện đại, tràn ngập ánh sáng tự nhiên dành cho nhóm startup, cộng đồng sáng tạo và buổi giao lưu chuyên môn.',
      functionalDesc: [
        'Không gian Làm việc Chung Mở tại 118/3 Trần Phú là điểm hẹn năng động của cộng đồng khởi nghiệp TP. Cần Thơ — nơi các nhà sáng lập, kỹ sư, nhà thiết kế và sinh viên sáng tạo làm việc, trao đổi ý tưởng và kết nối mạng lưới.',
        'Liền kề khu vực trưng bày sản phẩm Startup Store, thuận tiện cho các buổi gặp gỡ đối tác, mini-meetup, demo sản phẩm và làm việc nhóm linh hoạt.'
      ],
      equipmentList: [
        { icon: 'layout', label: 'Cụm bàn làm việc mở & khu vực trao đổi nhóm' },
        { icon: 'wifi', label: 'Wi-Fi tốc độ cao phủ sóng toàn không gian' },
        { icon: 'power', label: 'Ổ cắm điện tiện lợi tại từng cụm bàn' },
        { icon: 'screen', label: 'Màn hình hỗ trợ trình chiếu mini-demo (minh họa)' },
        { icon: 'coffee', label: 'Khu vực pantry & không gian nghỉ giải lao' },
        { icon: 'ac', label: 'Điều hòa, ánh sáng tự nhiên & bãi đỗ xe thuận tiện' }
      ],
      coverImage: 'image/news/articles/casic-co-working-space.jpg',
      gallery: [
        { src: 'image/news/articles/casic-co-working-space.jpg', caption: 'Không gian mở năng động tại CASIC Coworking Space' },
        { src: 'image/hubs/02-casic-coworking.png', caption: 'Mặt tiền CASIC Coworking Space & Startup Store tại 118/3 Trần Phú' },
        { src: 'image/news/articles/hoat-dong-ket-noi-cung-cau-1.jpg', caption: 'Hoạt động giao lưu kết nối doanh nghiệp & nhóm khởi nghiệp' },
        { src: 'image/news/articles/hoat-dong-ket-noi-cung-cau-2.jpg', caption: 'Không gian trao đổi giải pháp và trưng bày sản phẩm sáng tạo' }
      ],
      isDemoData: true,
      demoNote: 'Thông tin mô tả và sức chứa là dữ liệu minh họa Frontend, được xác nhận trực tiếp khi CASIC tiếp nhận đăng ký.'
    },
    {
      id: 'cw-solo-desk',
      facilityId: 'casic-coworking',
      name: 'Chỗ ngồi Làm việc Cá nhân Linh hoạt',
      category: 'Chỗ ngồi cá nhân',
      capacityLabel: '1 – 4 người (tham khảo)',
      minCap: 1,
      maxCap: 4,
      defaultAttendees: 1,
      purposes: ['lam-viec-coworking'],
      purposeLabels: ['Làm việc cá nhân & Coworking'],
      featuredAmenities: ['Bàn ghế công thái học', 'Ổ điện riêng tại chỗ', 'Wi-Fi tốc độ cao', 'Góc làm việc tập trung'],
      shortDesc: 'Vị trí ngồi làm việc yên tĩnh, tập trung cao dành cho cá nhân, freelancer, nhà nghiên cứu và founder triển khai dự án tại trung tâm.',
      functionalDesc: [
        'Khu vực Chỗ ngồi Cá nhân Linh hoạt mang đến góc làm việc gọn gàng, yên tĩnh với nguồn điện riêng và đường truyền Internet ổn định để xử lý công việc chuyên sâu, hoàn thiện hồ sơ dự án hoặc làm việc từ xa.',
        'Khách đăng ký có thể đề xuất sử dụng theo buổi sáng, buổi chiều hoặc cả ngày làm việc hành chính.'
      ],
      equipmentList: [
        { icon: 'layout', label: 'Vị trí bàn ghế làm việc cá nhân gọn gàng' },
        { icon: 'power', label: 'Ổ điện riêng tại vị trí ngồi' },
        { icon: 'wifi', label: 'Internet Wi-Fi ổn định cho họp trực tuyến' },
        { icon: 'ac', label: 'Môi trường điều hòa yên tĩnh, ánh sáng tiêu chuẩn' }
      ],
      coverImage: 'image/hubs/02-casic-coworking.png',
      gallery: [
        { src: 'image/hubs/02-casic-coworking.png', caption: 'CASIC Coworking Space — 118/3 Trần Phú, P. Cái Khế' },
        { src: 'image/news/articles/casic-co-working-space.jpg', caption: 'Khu vực làm việc sạch sẽ, hiện đại cho cá nhân & nhóm nhỏ' },
        { src: 'image/news/articles/s217-7.jpg', caption: 'Không gian làm việc yên tĩnh, gọn gàng cho cá nhân & nhóm nhỏ tại CASIC' }
      ],
      isDemoData: true,
      demoNote: 'Dữ liệu minh họa giai đoạn Frontend; vị trí cụ thể được lễ tân CASIC sắp xếp khi xác nhận lịch.'
    },
    {
      id: 'cw-meeting-startup',
      facilityId: 'casic-coworking',
      name: 'Phòng họp Startup & Cố vấn Nhóm',
      category: 'Phòng họp',
      capacityLabel: '6 – 12 người (tham khảo)',
      minCap: 6,
      maxCap: 12,
      defaultAttendees: 8,
      purposes: ['hop-nhom', 'tu-van-doi-tac'],
      purposeLabels: ['Họp & làm việc nhóm', 'Tư vấn & tiếp đối tác'],
      featuredAmenities: ['TV trình chiếu', 'Bảng brainstorm', 'Wi-Fi tốc độ cao', 'Không gian riêng tư'],
      shortDesc: 'Phòng họp khép kín gọn gàng dành cho buổi cố vấn 1-1, trình bày gọi vốn (pitching) và họp định kỳ của nhóm dự án khởi nghiệp.',
      functionalDesc: [
        'Phòng họp Startup & Cố vấn Nhóm mang lại không gian kín đáo ngay trong khu Coworking Space, phù hợp cho các phiên mentoring, rà soát tiến độ sản phẩm (sprint review) và làm việc cùng nhà đầu tư hoặc khách hàng.',
        'Trang bị màn hình trình chiếu và bảng ghi ý tưởng giúp nhóm tương tác nhanh, trực quan trong suốt phiên làm việc.'
      ],
      equipmentList: [
        { icon: 'screen', label: 'Màn hình TV / trình chiếu kết nối HDMI (minh họa)' },
        { icon: 'board', label: 'Bảng viết & dụng cụ brainstorm ý tưởng' },
        { icon: 'wifi', label: 'Wi-Fi tốc độ cao cho trình bày trực tuyến' },
        { icon: 'power', label: 'Ổ điện trung tâm trên bàn họp' },
        { icon: 'ac', label: 'Không gian kính cách âm & điều hòa riêng' }
      ],
      coverImage: 'image/news/articles/hoat-dong-ket-noi-cung-cau-1.jpg',
      gallery: [
        { src: 'image/news/articles/hoat-dong-ket-noi-cung-cau-1.jpg', caption: 'Hoạt động trao đổi chuyên môn cùng nhóm dự án và đối tác' },
        { src: 'image/news/articles/ct-ct-group-2.jpg', caption: 'Góc không gian họp nhóm và trao đổi giải pháp' },
        { src: 'image/hubs/02-casic-coworking.png', caption: 'Cơ sở CASIC Coworking Space tại 118/3 Trần Phú' }
      ],
      isDemoData: true,
      demoNote: 'Dữ liệu minh họa giai đoạn Frontend — sức chứa và trang thiết bị thực tế sẽ được CASIC xác nhận.'
    },

    /* === 03. CASIC SERVICES HUB (07 Điện Biên Phủ) === */
    {
      id: 'srv-training-room',
      facilityId: 'casic-services',
      name: 'Phòng Đào tạo & Tập huấn Năng lực',
      category: 'Phòng đào tạo',
      capacityLabel: '25 – 50 người (tham khảo)',
      minCap: 25,
      maxCap: 50,
      defaultAttendees: 35,
      purposes: ['hoi-thao-dao-tao'],
      purposeLabels: ['Hội thảo & đào tạo'],
      featuredAmenities: ['Máy chiếu / Màn hình lớn', 'Âm thanh lớp học', 'Bàn học viên linh hoạt', 'Wi-Fi băng thông rộng'],
      shortDesc: 'Không gian tổ chức khóa tập huấn sở hữu trí tuệ, quản trị đổi mới sáng tạo, chuyển đổi số và bồi dưỡng năng lực doanh nghiệp.',
      functionalDesc: [
        'Phòng Đào tạo & Tập huấn Năng lực tại CASIC Services Hub được thiết kế chuyên biệt cho các lớp bồi dưỡng ngắn hạn, workshop thực hành và tập huấn nghiệp vụ khoa học công nghệ.',
        'Hỗ trợ sắp xếp bàn ghế theo dạng lớp học truyền thống hoặc cụm nhóm thảo luận thực hành (workshop) theo quy mô học viên thực tế.'
      ],
      equipmentList: [
        { icon: 'screen', label: 'Hệ thống trình chiếu bài giảng sắc nét (minh họa)' },
        { icon: 'mic', label: 'Micro giảng viên, micro cầm tay & loa lớp học' },
        { icon: 'layout', label: 'Bàn ghế học viên dễ chuyển đổi dạng lớp / nhóm' },
        { icon: 'board', label: 'Bảng viết phục vụ giảng dạy & tổng hợp bài tập' },
        { icon: 'wifi', label: 'Wi-Fi tốc độ cao cho học viên thực hành trực tuyến' },
        { icon: 'ac', label: 'Điều hòa, ánh sáng đều & khu vực giải lao giữa giờ' }
      ],
      coverImage: 'image/news/articles/ctdt-dn-shtt-toancanh.jpg',
      gallery: [
        { src: 'image/news/articles/ctdt-dn-shtt-toancanh.jpg', caption: 'Toàn cảnh lớp đào tạo và tập huấn doanh nghiệp tại CASIC' },
        { src: 'image/news/articles/ctdt-dn-shtt-toancanh1.jpg', caption: 'Không gian học viên tham gia thảo luận chuyên đề' },
        { src: 'image/news/articles/h07-5.jpg', caption: 'Hội trường đào tạo, tập huấn doanh nghiệp thực tế tại cơ sở 07 Điện Biên Phủ' },
        { src: 'image/hubs/03-casic-services.png', caption: 'Cơ sở CASIC Services Hub tại 07 Điện Biên Phủ, P. Vị Tân' }
      ],
      isDemoData: true,
      demoNote: 'Thông số sức chứa và tiện ích là dữ liệu minh họa giai đoạn Frontend.'
    },
    {
      id: 'srv-consult-meeting',
      facilityId: 'casic-services',
      name: 'Phòng họp Tư vấn Dịch vụ KH&CN',
      category: 'Phòng họp',
      capacityLabel: '8 – 16 người (tham khảo)',
      minCap: 8,
      maxCap: 16,
      defaultAttendees: 10,
      purposes: ['hop-nhom', 'tu-van-doi-tac'],
      purposeLabels: ['Họp & làm việc nhóm', 'Tư vấn & tiếp đối tác'],
      featuredAmenities: ['Màn hình trình chiếu', 'Khu vực tiếp khách', 'Wi-Fi tốc độ cao', 'Hỗ trợ tài liệu'],
      shortDesc: 'Phục vụ các phiên tư vấn đăng ký tài sản trí tuệ, truy xuất nguồn gốc, chuyển đổi số và thẩm định hồ sơ kỹ thuật doanh nghiệp.',
      functionalDesc: [
        'Phòng họp Tư vấn Dịch vụ KH&CN tại 07 Điện Biên Phủ là không gian làm việc trực tiếp giữa chuyên viên CASIC, chuyên gia kỹ thuật và đại diện doanh nghiệp trong quá trình xây dựng và triển khai giải pháp.',
        'Đáp ứng tốt các buổi rà soát hồ sơ, họp chuyên môn nhóm vừa và tư vấn kỹ thuật chuyên sâu.'
      ],
      equipmentList: [
        { icon: 'screen', label: 'Màn hình trình chiếu phục vụ rà soát hồ sơ (minh họa)' },
        { icon: 'wifi', label: 'Wi-Fi băng thông rộng' },
        { icon: 'layout', label: 'Bàn họp dài & khu vực tiếp đón đối tác' },
        { icon: 'power', label: 'Ổ cắm điện thuận tiện cho laptop & thiết bị trình bày' },
        { icon: 'ac', label: 'Hệ thống điều hòa & ánh sáng êm dịu' }
      ],
      coverImage: 'image/news/articles/h07-6.jpg',
      gallery: [
        { src: 'image/news/articles/h07-6.jpg', caption: 'Phòng họp trực tiếp tại cơ sở CASIC Services Hub — 07 Điện Biên Phủ' },
        { src: 'image/news/articles/h07-4.jpg', caption: 'Không gian trao đổi và tư vấn dịch vụ KH&CN tại CASIC Services Hub' },
        { src: 'image/news/articles/h07-1.jpg', caption: 'Khuôn viên trụ sở CASIC Services Hub tại 07 Điện Biên Phủ' },
        { src: 'image/hubs/03-casic-services.png', caption: 'Trụ sở CASIC Services Hub — 07 Điện Biên Phủ, P. Vị Tân' }
      ],
      isDemoData: true,
      demoNote: 'Dữ liệu minh họa giai đoạn Frontend; cấu hình thực tế được xác nhận khi tiếp nhận đăng ký.'
    },

    /* === 04. CASIC LOCAL HUB (217 Trần Bình Trọng) === */
    {
      id: 'loc-community-meeting',
      facilityId: 'casic-local',
      name: 'Phòng họp Kết nối Hệ sinh thái Cơ sở',
      category: 'Phòng họp',
      capacityLabel: '10 – 20 người (tham khảo)',
      minCap: 10,
      maxCap: 20,
      defaultAttendees: 12,
      purposes: ['hop-nhom', 'tu-van-doi-tac'],
      purposeLabels: ['Họp & làm việc nhóm', 'Tư vấn & tiếp đối tác'],
      featuredAmenities: ['Màn hình trình chiếu', 'Âm thanh cơ bản', 'Wi-Fi tốc độ cao', 'Không gian thân thiện'],
      shortDesc: 'Không gian làm việc kết nối giữa CASIC với hợp tác xã, chủ thể OCOP, hộ kinh doanh và doanh nghiệp tại khu vực Phú Lợi.',
      functionalDesc: [
        'Phòng họp Kết nối Hệ sinh thái Cơ sở tại 217 Trần Bình Trọng phục vụ các buổi làm việc địa phương, tư vấn phát triển sản phẩm OCOP, kết nối truy xuất nguồn gốc và họp nhóm dự án cộng đồng.',
        'Vị trí thuận lợi giúp các đơn vị khu vực Phú Lợi và lân cận dễ dàng tiếp cận dịch vụ hỗ trợ của CASIC.'
      ],
      equipmentList: [
        { icon: 'screen', label: 'Màn hình trình chiếu hỗ trợ trao đổi trực quan (minh họa)' },
        { icon: 'mic', label: 'Hệ thống âm thanh phục vụ họp nhóm vừa' },
        { icon: 'wifi', label: 'Đường truyền Wi-Fi ổn định' },
        { icon: 'board', label: 'Bảng trình bày & bàn họp linh hoạt' },
        { icon: 'ac', label: 'Không gian điều hòa thoáng sáng' }
      ],
      coverImage: 'image/news/articles/s217-5.jpg',
      gallery: [
        { src: 'image/news/articles/s217-5.jpg', caption: 'Phòng họp hội nghị hiện đại tại cơ sở CASIC Local Hub — 217 Trần Bình Trọng' },
        { src: 'image/news/articles/s217-4.jpg', caption: 'Góc không gian phòng họp và trao đổi chuyên môn tại 217 Trần Bình Trọng' },
        { src: 'image/news/articles/s217-2.jpg', caption: 'Khu vực trưng bày sản phẩm OCOP và kết nối doanh nghiệp địa phương' },
        { src: 'image/hubs/04-casic-local.png', caption: 'Mặt tiền CASIC Local Hub — 217 Trần Bình Trọng, P. Phú Lợi' }
      ],
      isDemoData: true,
      demoNote: 'Dữ liệu minh họa giai đoạn Frontend — thông số cụ thể được xác nhận bởi bộ phận phụ trách cơ sở.'
    },
    {
      id: 'loc-coworking-zone',
      facilityId: 'casic-local',
      name: 'Khu Làm việc Chung & Trưng bày Địa phương',
      category: 'Không gian làm việc chung',
      capacityLabel: '4 – 18 người (tham khảo)',
      minCap: 4,
      maxCap: 18,
      defaultAttendees: 6,
      purposes: ['lam-viec-coworking', 'hop-nhom'],
      purposeLabels: ['Làm việc cá nhân & Coworking', 'Họp & làm việc nhóm'],
      featuredAmenities: ['Bàn cụm làm việc nhóm', 'Wi-Fi', 'Ổ điện tiện lợi', 'Góc trưng bày sản phẩm'],
      shortDesc: 'Khu làm việc mở kết hợp giới thiệu sản phẩm sáng tạo địa phương, phù hợp nhóm dự án sinh viên và doanh nghiệp nhỏ trao đổi công việc.',
      functionalDesc: [
        'Khu Làm việc Chung tại CASIC Local Hub tạo môi trường mở thân thiện cho nhóm dự án khởi nghiệp địa phương, sinh viên và đơn vị sản xuất gặp gỡ cố vấn, hoàn thiện bao bì thương hiệu hoặc chuẩn bị hồ sơ thương mại hóa.',
        'Dễ dàng bố trí các cụm bàn nhỏ từ 4 đến 18 người theo nhu cầu làm việc thực tế.'
      ],
      equipmentList: [
        { icon: 'layout', label: 'Cụm bàn làm việc nhóm mở linh hoạt' },
        { icon: 'wifi', label: 'Wi-Fi tốc độ cao' },
        { icon: 'power', label: 'Ổ cắm điện tại các bàn làm việc' },
        { icon: 'ac', label: 'Không gian điều hòa & khu vực tiếp đón gần gũi' }
      ],
      coverImage: 'image/hubs/04-casic-local.png',
      gallery: [
        { src: 'image/hubs/04-casic-local.png', caption: 'Cơ sở CASIC Local Hub tại 217 Trần Bình Trọng, P. Phú Lợi' },
        { src: 'image/news/articles/s217-4.jpg', caption: 'Không gian hoạt động cộng đồng đổi mới sáng tạo cơ sở' },
        { src: 'image/news/articles/s217-5.jpg', caption: 'Hoạt động gặp gỡ, kết nối đối tác tại CASIC Local Hub' }
      ],
      isDemoData: true,
      demoNote: 'Dữ liệu minh họa giai đoạn Frontend; tiện ích và chỗ ngồi thực tế sẽ được CASIC xác nhận.'
    },

    /* === 05. CASIC COMPLEX HUB (Đường Nguyễn Huệ, P. Vị Tân) === */
    {
      id: 'cpx-steam-stem',
      facilityId: 'casic-complex',
      name: 'Phòng Không gian Sáng tạo STEAM/STEM',
      category: 'Phòng đào tạo',
      capacityLabel: '10 – 25 người (tham khảo)',
      minCap: 10,
      maxCap: 25,
      defaultAttendees: 15,
      purposes: ['hoi-thao-dao-tao', 'hop-nhom', 'su-kien-trien-lam'],
      purposeLabels: ['Hội thảo & đào tạo', 'Họp & làm việc nhóm', 'Sự kiện & triển lãm'],
      featuredAmenities: [
        'Màn hình tương tác MAXHUB',
        'Bộ kit Robotics & AI (UBTECH, Gigo)',
        'Thiết bị thực hành FESTO',
        'Bàn nhóm sáng tạo & điều hòa'
      ],
      shortDesc: 'Không gian trải nghiệm, đào tạo và thực hành giáo dục STEM/STEAM trang bị mô hình robotics, lập trình AI và thiết bị kỹ thuật thực tế tại CASIC Complex Hub.',
      functionalDesc: [
        'Phòng Không gian Sáng tạo STEAM/STEM tại CASIC Complex Hub được trang bị hệ sinh thái thiết bị giáo dục công nghệ trực quan từ các đối tác UBTECH, Gigo, New Brain, FESTO và màn hình tương tác MAXHUB.',
        'Phù hợp tổ chức các buổi trải nghiệm khoa học – công nghệ cho học sinh, sinh viên, tập huấn giảng viên STEM, workshop lắp ráp robotics – tự động hóa và trình diễn mô hình sáng tạo kỹ thuật.'
      ],
      equipmentList: [
        { icon: 'screen', label: 'Màn hình trình chiếu & tương tác thông minh (MAXHUB)' },
        { icon: 'layout', label: 'Hệ thống bộ kit lắp ráp, lập trình & robotics (UBTECH, Gigo, New Brain)' },
        { icon: 'power', label: 'Cụm thiết bị thực hành kỹ thuật & tự động hóa (FESTO)' },
        { icon: 'mic', label: 'Hệ thống loa âm thanh & camera hỗ trợ hướng dẫn thực hành' },
        { icon: 'wifi', label: 'Kết nối Wi-Fi tốc độ cao cho hoạt động lập trình & trải nghiệm số' },
        { icon: 'ac', label: 'Bàn nhóm thảo luận linh hoạt, điều hòa & ánh sáng tiêu chuẩn' }
      ],
      coverImage: 'image/rooms/casic-complex/steam-stem-02.jpg',
      gallery: [
        { src: 'image/rooms/casic-complex/steam-stem-02.jpg', caption: 'Khu trung tâm Không gian Sáng tạo STEAM/STEM với màn hình tương tác & mô hình UBTECH, Gigo, New Brain' },
        { src: 'image/rooms/casic-complex/steam-stem-01.jpg', caption: 'Mặt tiền Không gian Sáng tạo STEM/STEAM tại CASIC Complex Hub' },
        { src: 'image/rooms/casic-complex/steam-stem-03.jpg', caption: 'Khu thực hành kỹ thuật FESTO, bộ kit Kids First Coding & Robotics và bàn nhóm thực hành' },
        { src: 'image/rooms/casic-complex/steam-stem-04.jpg', caption: 'Mô hình kỹ thuật lắp ráp trưng bày cạnh khung cửa kính nhìn ra khuôn viên CASIC Complex Hub' },
        { src: 'image/rooms/casic-complex/steam-stem-05.jpg', caption: 'Hệ kệ trưng bày mô hình cơ khí, năng lượng và robot giáo dục Gigo & New Brain' }
      ],
      isDemoData: true,
      demoNote: 'Hình ảnh thực tế tại CASIC Complex Hub; sức chứa tham khảo và kế hoạch sử dụng thiết bị sẽ được CASIC xác nhận trực tiếp.'
    },
    {
      id: 'cpx-chuyen-doi-so',
      facilityId: 'casic-complex',
      name: 'Phòng Không gian Chuyển đổi số',
      category: 'Phòng họp',
      capacityLabel: '10 – 20 người (tham khảo)',
      minCap: 10,
      maxCap: 20,
      defaultAttendees: 12,
      purposes: ['tu-van-doi-tac', 'hop-nhom', 'hoi-thao-dao-tao'],
      purposeLabels: ['Tư vấn & tiếp đối tác', 'Họp & làm việc nhóm', 'Hội thảo & đào tạo'],
      featuredAmenities: [
        'Màn hình tương tác MAXHUB',
        'Hệ thống hội nghị trực tuyến',
        'Cụm bàn nhóm linh hoạt',
        'Khu sofa tiếp khách & tư vấn'
      ],
      shortDesc: 'Không gian trưng bày giải pháp, tư vấn và làm việc chuyên sâu về chuyển đổi số với hệ thống màn hình tương tác MAXHUB đa điểm tại CASIC Complex Hub.',
      functionalDesc: [
        'Phòng Không gian Chuyển đổi số được thiết kế hiện đại với nhiều màn hình tương tác thông minh MAXHUB cỡ lớn, bảng điện tử hội nghị, camera trực tuyến và khu trưng bày nền tảng giải pháp số.',
        'Bố trí đồng thời cụm bàn làm việc phân khu, bàn họp lục giác 6–8 người và góc ghế sofa tiếp đón đối tác — lý tưởng cho các buổi demo sản phẩm công nghệ, tư vấn chuyển đổi số doanh nghiệp và họp trực tuyến liên kết vùng.'
      ],
      equipmentList: [
        { icon: 'screen', label: 'Hệ thống màn hình tương tác & bảng điện tử thông minh MAXHUB' },
        { icon: 'video', label: 'Camera hội nghị & màn hình phụ hỗ trợ họp trực tuyến đa điểm' },
        { icon: 'mic', label: 'Hệ thống loa treo tường & âm thanh phòng họp rõ nét' },
        { icon: 'layout', label: 'Cụm bàn làm việc nhóm, bàn thảo luận lục giác & khu sofa tiếp đối tác' },
        { icon: 'wifi', label: 'Wi-Fi tốc độ cao & ổ cắm âm sàn tiện lợi cho laptop, thiết bị demo' },
        { icon: 'ac', label: 'Không gian kính hiện đại, điều hòa & tủ kệ trưng bày tài liệu số' }
      ],
      coverImage: 'image/rooms/casic-complex/chuyen-doi-so-01.jpg',
      gallery: [
        { src: 'image/rooms/casic-complex/chuyen-doi-so-01.jpg', caption: 'Toàn cảnh Phòng Không gian Chuyển đổi số với hệ thống màn hình tương tác MAXHUB & bàn làm việc nhóm' },
        { src: 'image/rooms/casic-complex/chuyen-doi-so-02.jpg', caption: 'Cụm bàn lục giác thảo luận nhóm, màn hình giới thiệu giải pháp số và khu tiếp khách' },
        { src: 'image/rooms/casic-complex/chuyen-doi-so-03.jpg', caption: 'Góc sofa trao đổi đối tác, màn hình trình chiếu và khu tài liệu chuyển đổi số' }
      ],
      isDemoData: true,
      demoNote: 'Hình ảnh thực tế tại CASIC Complex Hub; sức chứa tham khảo và cấu hình thiết bị hội nghị sẽ được CASIC xác nhận khi tiếp nhận lịch.'
    },
    {
      id: 'cpx-khong-gian-sang-tao',
      facilityId: 'casic-complex',
      name: 'Phòng Không gian Sáng tạo',
      category: 'Không gian làm việc chung',
      capacityLabel: '10 – 30 người (tham khảo)',
      minCap: 10,
      maxCap: 30,
      defaultAttendees: 16,
      purposes: ['hop-nhom', 'lam-viec-coworking', 'hoi-thao-dao-tao'],
      purposeLabels: ['Họp & làm việc nhóm', 'Làm việc cá nhân & Coworking', 'Hội thảo & đào tạo'],
      featuredAmenities: [
        'Cụm bàn lục giác & bàn tròn sáng tạo',
        'Góc họp nhóm & cố vấn riêng',
        'Ánh sáng tự nhiên thoáng rộng',
        'Điều hòa & Wi-Fi tốc độ cao'
      ],
      shortDesc: 'Tổ hợp phòng sáng tạo trẻ trung, tràn ngập ánh sáng tự nhiên với nhiều cấu hình bàn nhóm lục giác, bàn tròn, lớp workshop và góc họp cố vấn tại CASIC Complex Hub.',
      functionalDesc: [
        'Phòng Không gian Sáng tạo tại CASIC Complex Hub mang đến môi trường mở giàu cảm hứng với nhiều kiểu sắp xếp linh hoạt: cụm bàn lục giác làm việc nhóm, bàn tròn brainstorm, dãy bàn workshop và phòng họp cố vấn 8–10 người.',
        'Phù hợp cho hoạt động kiến tạo ý tưởng (Design Thinking), nhóm sinh viên – startup triển khai dự án, buổi cố vấn chuyên môn, đào tạo kỹ năng mềm và sinh hoạt cộng đồng đổi mới sáng tạo.'
      ],
      equipmentList: [
        { icon: 'layout', label: 'Đa dạng cấu hình bàn nhóm lục giác, bàn tròn & dãy bàn workshop linh hoạt' },
        { icon: 'board', label: 'Góc họp nhóm cố vấn kèm bàn họp lớn, ghế lưới & hệ kệ gỗ trưng bày' },
        { icon: 'wifi', label: 'Kết nối Wi-Fi tốc độ cao hỗ trợ làm việc nhóm & khởi nghiệp' },
        { icon: 'power', label: 'Hệ thống ổ điện dọc tường phục vụ máy tính & thiết bị sáng tạo' },
        { icon: 'ac', label: 'Điều hòa, quạt trần, cửa kính lớn kèm rèm điều chỉnh ánh sáng tự nhiên' }
      ],
      coverImage: 'image/rooms/casic-complex/khong-gian-sang-tao-01.jpg',
      gallery: [
        { src: 'image/rooms/casic-complex/khong-gian-sang-tao-01.jpg', caption: 'Phòng Không gian Sáng tạo với cụm bàn lục giác nhóm và mảng tường sắc màu năng động' },
        { src: 'image/rooms/casic-complex/khong-gian-sang-tao-02.jpg', caption: 'Khu vực workshop & đào tạo nhóm trẻ trung, tràn ngập ánh sáng tự nhiên' },
        { src: 'image/rooms/casic-complex/khong-gian-sang-tao-03.jpg', caption: 'Không gian thảo luận nhóm với 4 bàn tròn gỗ sáng màu và ghế linh hoạt' },
        { src: 'image/rooms/casic-complex/khong-gian-sang-tao-04.jpg', caption: 'Góc phòng họp nhóm & cố vấn dự án kèm hệ kệ trưng bày và cửa kính góc thoáng rộng' },
        { src: 'image/rooms/casic-complex/khong-gian-sang-tao-05.jpg', caption: 'Khu vực bàn lục giác brainstorm ý tưởng kèm bàn điều phối hướng dẫn' }
      ],
      isDemoData: true,
      demoNote: 'Hình ảnh thực tế tại CASIC Complex Hub; cách bố trí phòng và số lượng chỗ ngồi sẽ được CASIC xác nhận theo nhu cầu đăng ký.'
    },
    {
      id: 'cpx-event-hall',
      facilityId: 'casic-complex',
      name: 'Không gian Tổ chức Sự kiện & Triển lãm Công nghệ',
      category: 'Không gian tổ chức sự kiện',
      capacityLabel: '100 – 250 người (tham khảo)',
      minCap: 100,
      maxCap: 250,
      defaultAttendees: 120,
      purposes: ['su-kien-trien-lam', 'hoi-thao-dao-tao'],
      purposeLabels: ['Sự kiện & triển lãm', 'Hội thảo & đào tạo'],
      featuredAmenities: ['Khu trưng bày gian hàng', 'Sảnh đón tiếp quy mô lớn', 'Nguồn điện sự kiện', 'Bãi đỗ xe rộng'],
      shortDesc: 'Không gian sự kiện quy mô lớn tại Khu phức hợp CASIC Complex Hub phục vụ ngày hội khởi nghiệp, Tech Showcase và triển lãm công nghệ.',
      functionalDesc: [
        'Không gian Tổ chức Sự kiện & Triển lãm tại CASIC Complex Hub sở hữu khuôn viên thoáng rộng, sảnh đón tiếp quy mô lớn và khu vực bố trí gian hàng trưng bày sản phẩm khoa học công nghệ – đổi mới sáng tạo.',
        'Phù hợp cho các sự kiện cấp thành phố và vùng Đồng bằng sông Cửu Long như ngày hội khởi nghiệp, hội chợ công nghệ, lễ ký kết hợp tác chiến lược và triển lãm chuyên ngành.'
      ],
      equipmentList: [
        { icon: 'layout', label: 'Sảnh sự kiện & khu vực bố trí gian hàng triển lãm (minh họa)' },
        { icon: 'mic', label: 'Hạ tầng hỗ trợ sân khấu, âm thanh & ánh sáng sự kiện' },
        { icon: 'screen', label: 'Vị trí lắp đặt màn hình LED / backdrop quy mô lớn' },
        { icon: 'power', label: 'Hệ thống nguồn điện phục vụ trưng bày thiết bị công nghệ' },
        { icon: 'wifi', label: 'Hạ tầng kết nối Internet sự kiện' },
        { icon: 'ac', label: 'Khuôn viên thoáng rộng & bãi đỗ xe thuận tiện cho đoàn khách' }
      ],
      coverImage: 'image/hubs/05-casic-complex.png',
      gallery: [
        { src: 'image/hubs/05-casic-complex.png', caption: 'Toàn cảnh Khu phức hợp CASIC Complex Hub trên đường Nguyễn Huệ' },
        { src: 'image/news/articles/sk170726-leramat.jpg', caption: 'Không gian tổ chức lễ ra mắt và sự kiện hệ sinh thái đổi mới sáng tạo' },
        { src: 'image/news/articles/f4-2.jpg', caption: 'Khu vực triển lãm, gian hàng trưng bày công nghệ và kết nối đối tác thực tế' },
        { src: 'image/news/articles/casic-complex-hub-02.jpg', caption: 'Kiến trúc hiện đại và khuôn viên xanh tại CASIC Complex Hub' }
      ],
      isDemoData: true,
      demoNote: 'Thông số quy mô và điều kiện tổ chức sự kiện là dữ liệu minh họa Frontend, cần làm việc trực tiếp cùng CASIC để thống nhất phương án vận hành.'
    },
    {
      id: 'cpx-seminar-auditorium',
      facilityId: 'casic-complex',
      name: 'Hội trường Hội thảo Vùng ĐBSCL',
      category: 'Phòng hội thảo',
      capacityLabel: '60 – 120 người (tham khảo)',
      minCap: 60,
      maxCap: 120,
      defaultAttendees: 80,
      purposes: ['hoi-thao-dao-tao', 'su-kien-trien-lam'],
      purposeLabels: ['Hội thảo & đào tạo', 'Sự kiện & triển lãm'],
      featuredAmenities: ['Âm thanh hội trường', 'Màn hình trình chiếu lớn', 'Sân khấu tọa đàm', 'Wi-Fi băng thông cao'],
      shortDesc: 'Hội trường tiêu chuẩn dành cho diễn đàn đổi mới sáng tạo, hội nghị khoa học cấp thành phố và các phiên tọa đàm chuyên gia liên vùng.',
      functionalDesc: [
        'Hội trường Hội thảo Vùng ĐBSCL đáp ứng các hội nghị khoa học, diễn đàn khởi nghiệp, tọa đàm chính sách và phiên đối thoại giữa cơ quan quản lý, viện – trường, doanh nghiệp và nhà đầu tư.',
        'Thiết kế tầm nhìn thoáng rộng, hỗ trợ bố trí khu vực tọa đàm (panel discussion) và kết nối truyền thông đa phương tiện.'
      ],
      equipmentList: [
        { icon: 'screen', label: 'Màn hình trình chiếu hội trường khổ rộng (minh họa)' },
        { icon: 'mic', label: 'Hệ thống âm thanh hội trường & nhiều micro tọa đàm' },
        { icon: 'layout', label: 'Khu vực sân khấu panel discussion & hàng ghế đại biểu' },
        { icon: 'video', label: 'Hỗ trợ kết nối cầu truyền hình / livestream hội thảo' },
        { icon: 'wifi', label: 'Mạng Wi-Fi phục vụ đại biểu & báo chí' },
        { icon: 'ac', label: 'Hệ thống điều hòa công suất lớn & sảnh check-in riêng' }
      ],
      coverImage: 'image/news/articles/ht-10-06-2026-mo-hinh-tt-dmst-tpct-2.jpg',
      gallery: [
        { src: 'image/news/articles/ht-10-06-2026-mo-hinh-tt-dmst-tpct-2.jpg', caption: 'Hội nghị chuyên đề về mô hình Trung tâm Đổi mới sáng tạo TP. Cần Thơ' },
        { src: 'image/news/articles/sk170726-thaoluan.jpg', caption: 'Phiên tọa đàm chuyên gia và lãnh đạo hệ sinh thái' },
        { src: 'image/news/articles/sk170726-kyket1.jpg', caption: 'Không gian tổ chức nghi thức ký kết hợp tác chiến lược' },
        { src: 'image/hubs/05-casic-complex.png', caption: 'Khu phức hợp CASIC Complex Hub tại đường Nguyễn Huệ, P. Vị Tân' }
      ],
      isDemoData: true,
      demoNote: 'Dữ liệu minh họa giai đoạn Frontend — sức chứa và trang thiết bị thực tế được xác nhận theo kế hoạch vận hành.'
    },
    {
      id: 'cpx-training-lab',
      facilityId: 'casic-complex',
      name: 'Phòng Đào tạo & Chuyển giao Công nghệ',
      category: 'Phòng đào tạo',
      capacityLabel: '20 – 45 người (tham khảo)',
      minCap: 20,
      maxCap: 45,
      defaultAttendees: 30,
      purposes: ['hoi-thao-dao-tao', 'hop-nhom'],
      purposeLabels: ['Hội thảo & đào tạo', 'Họp & làm việc nhóm'],
      featuredAmenities: ['Màn hình trình chiếu', 'Cụm bàn thực hành', 'Ổ điện đa điểm', 'Wi-Fi tốc độ cao'],
      shortDesc: 'Không gian đào tạo chuyên sâu, thực hành ứng dụng công nghệ mới và workshop phát triển sản phẩm tại Khu phức hợp CASIC.',
      functionalDesc: [
        'Phòng Đào tạo & Chuyển giao Công nghệ được định hướng phục vụ các chương trình huấn luyện thực hành chuyên môn, khóa bootcamp khởi nghiệp, đào tạo chuyển đổi số và chuyển giao quy trình công nghệ.',
        'Bố trí khoa học với hệ thống ổ điện thuận tiện cho học viên sử dụng máy tính xách tay và thiết bị thực hành.'
      ],
      equipmentList: [
        { icon: 'screen', label: 'Màn hình trình chiếu giảng dạy trực quan (minh họa)' },
        { icon: 'layout', label: 'Bàn ghế đào tạo linh hoạt theo nhóm thực hành' },
        { icon: 'power', label: 'Hệ thống ổ điện đa điểm cho thiết bị học viên' },
        { icon: 'wifi', label: 'Wi-Fi tốc độ cao' },
        { icon: 'board', label: 'Bảng viết & khu vực trưng bày mô hình' }
      ],
      coverImage: 'image/news/articles/1-ban-giao-tru-so.jpg',
      gallery: [
        { src: 'image/news/articles/1-ban-giao-tru-so.jpg', caption: 'Không gian làm việc & đào tạo thuộc Khu phức hợp CASIC Complex Hub' },
        { src: 'image/news/articles/chtrdaotaonq57-1.jpg', caption: 'Hoạt động đào tạo và bồi dưỡng kiến thức khoa học công nghệ' },
        { src: 'image/hubs/05-casic-complex.png', caption: 'Toàn cảnh CASIC Complex Hub tại đường Nguyễn Huệ, P. Vị Tân' }
      ],
      isDemoData: true,
      demoNote: 'Dữ liệu minh họa giai đoạn Frontend; vui lòng gửi yêu cầu để CASIC xác nhận tình trạng và cấu hình thực tế.'
    }
  ];

  /* --------------------------------------------------------------------------
     4. HELPERS & LIVE ADMIN SYNC (Đồng bộ trực tiếp với CASIC ADMIN)
     -------------------------------------------------------------------------- */
  function getLiveFacilities(opts) {
    if (global.CASIC_FRONTEND_ROOMS && typeof global.CASIC_FRONTEND_ROOMS.getMergedFacilities === 'function') {
      return global.CASIC_FRONTEND_ROOMS.getMergedFacilities(FACILITIES, opts);
    }
    return FACILITIES.slice();
  }

  function getLiveRooms(opts) {
    if (global.CASIC_FRONTEND_ROOMS && typeof global.CASIC_FRONTEND_ROOMS.getMergedRooms === 'function') {
      return global.CASIC_FRONTEND_ROOMS.getMergedRooms(ROOMS, opts);
    }
    return ROOMS.slice();
  }

  function isRoomBookable(roomId) {
    if (global.CASIC_FRONTEND_ROOMS && typeof global.CASIC_FRONTEND_ROOMS.checkRoomBookable === 'function') {
      return global.CASIC_FRONTEND_ROOMS.checkRoomBookable(roomId);
    }
    return { ok: true, status: 'active' };
  }

  function getFacilityById(id, opts) {
    if (!id) return null;
    const raw = String(id).trim();
    const list = getLiveFacilities(Object.assign({ includeInactive: true }, opts || {}));
    return list.find(function (f) {
      return f.id === raw || String(f.hubNumber) === raw || f.code === raw;
    }) || null;
  }

  function getRoomById(id, opts) {
    if (!id) return null;
    const raw = String(id).trim();
    const list = getLiveRooms(opts || { includeInactive: true });
    return list.find(function (r) { return r.id === raw; }) || null;
  }

  function getRoomsByFacility(facilityId, opts) {
    const list = getLiveRooms(opts);
    if (!facilityId || facilityId === 'all') return list;
    return list.filter(function (r) { return r.facilityId === facilityId; });
  }

  function filterRooms(criteria, opts) {
    const c = criteria || {};
    return getLiveRooms(opts).filter(function (room) {
      if (c.facilityId && c.facilityId !== 'all' && room.facilityId !== c.facilityId) {
        return false;
      }
      if (c.category && c.category !== 'all' && room.category !== c.category) {
        return false;
      }
      if (c.capacity && c.capacity !== 'all') {
        const range = CAPACITY_RANGES.find(function (item) { return item.id === c.capacity; });
        if (range) {
          if (room.maxCap < range.min || room.minCap > range.max) {
            return false;
          }
        }
      }
      if (c.purpose && c.purpose !== 'all') {
        if (!Array.isArray(room.purposes) || room.purposes.indexOf(c.purpose) === -1) {
          return false;
        }
      }
      return true;
    });
  }

  function saveSelection(facilityId, roomId) {
    try {
      sessionStorage.setItem(
        SELECTION_STORAGE_KEY,
        JSON.stringify({ facilityId: facilityId || '', roomId: roomId || '' })
      );
    } catch (_) {}
  }

  function loadSelection() {
    try {
      const raw = sessionStorage.getItem(SELECTION_STORAGE_KEY);
      return raw ? JSON.parse(raw) : { facilityId: '', roomId: '' };
    } catch (_) {
      return { facilityId: '', roomId: '' };
    }
  }

  function getIconSvg(key) {
    const map = {
      screen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
      video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',
      mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
      wifi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>',
      board: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M7 20l5-4 5 4"/></svg>',
      layout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
      power: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
      coffee: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>',
      ac: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/></svg>'
    };
    return map[key] || map.layout;
  }

  global.CASIC_ROOMS_CATALOG = {
    SCHEDULE_NOTICE: SCHEDULE_NOTICE,
    SUPPORT_INFO: SUPPORT_INFO,
    FACILITIES: FACILITIES,
    SPACE_CATEGORIES: SPACE_CATEGORIES,
    CAPACITY_RANGES: CAPACITY_RANGES,
    PURPOSE_OPTIONS: PURPOSE_OPTIONS,
    ROOMS: ROOMS,
    getLiveFacilities: getLiveFacilities,
    getLiveRooms: getLiveRooms,
    isRoomBookable: isRoomBookable,
    getFacilityById: getFacilityById,
    getRoomById: getRoomById,
    getRoomsByFacility: getRoomsByFacility,
    filterRooms: filterRooms,
    saveSelection: saveSelection,
    loadSelection: loadSelection,
    getIconSvg: getIconSvg
  };
})(window);
