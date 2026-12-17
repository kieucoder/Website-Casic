/* ============================================================================
   CASIC SMART BOOKING — Shared Frontend Data & Demo Store (js/booking-data.js)
   - Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)
   - Dùng chung cho toàn bộ 6 trang:
     dat-lich.html, dat-phong.html, dat-cho.html, dat-lich-tu-van.html,
     xac-nhan-dat-lich.html, tra-cuu-dat-lich.html
   - LƯU Ý MINH BẠCH:
     + Thông tin 05 cơ sở (tên, địa chỉ, ảnh) lấy từ hệ thống CASIC chính thức.
     + Danh mục phòng, chỗ ngồi, sức chứa tham khảo, tiện ích và dữ liệu tra cứu
       là DỮ LIỆU MẪU FRONTEND (isDemoData: true), được thiết kế dạng JSON dễ cấu hình
       và sẵn sàng thay bằng REST API khi tích hợp Backend.
     + Dữ liệu lưu tạm trên trình duyệt dùng khóa riêng: casic_smart_booking_demo_v1
       tách biệt hoàn toàn với dữ liệu máy chủ thật.
   ============================================================================ */

(function (global) {
  'use strict';

  const DEMO_STORAGE_KEY = 'casic_smart_booking_demo_v1';

  /* --------------------------------------------------------------------------
     1. 05 CƠ SỞ CHÍNH THỨC CỦA CASIC
     -------------------------------------------------------------------------- */
  const FACILITIES = [
    {
      id: 'casic-hub',
      hubNumber: 1,
      code: '01',
      name: 'CASIC Hub',
      role: 'Khu Trung tâm điều phối',
      address: '29 Cách Mạng Tháng Tám, P. Ninh Kiều, TP. Cần Thơ',
      shortDesc: 'Đầu mối điều phối hệ thống CASIC, phù hợp tiếp đón đối tác, họp chuyên đề và kết nối hợp tác chiến lược.',
      image: 'image/hubs/01-casic-hub.jpg',
      alt: 'Trụ sở CASIC Hub tại 29 Cách Mạng Tháng Tám, P. Ninh Kiều, TP. Cần Thơ',
      supportedModes: ['room', 'seat'],
      note: 'Danh mục phòng và chỗ ngồi tại cơ sở là dữ liệu mẫu minh họa, sẽ được CASIC xác nhận khi tiếp nhận.'
    },
    {
      id: 'casic-coworking',
      hubNumber: 2,
      code: '02',
      name: 'CASIC Coworking Space',
      role: 'Không gian làm việc chung & Startup Store',
      address: '118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ',
      shortDesc: 'Không gian làm việc mở trung tâm thành phố, linh hoạt cho startup, nhóm dự án, chuyên gia và sinh viên sáng tạo.',
      image: 'image/hubs/02-casic-coworking.png',
      alt: 'CASIC Coworking Space tại 118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ',
      supportedModes: ['room', 'seat'],
      note: 'Không gian trọng tâm cho dịch vụ đặt chỗ làm việc cá nhân, làm việc chung và phòng nhóm.'
    },
    {
      id: 'casic-services',
      hubNumber: 3,
      code: '03',
      name: 'CASIC Services Hub',
      role: 'Tư vấn & Dịch vụ KH&CN',
      address: '07 Điện Biên Phủ, P. Vị Tân, TP. Cần Thơ',
      shortDesc: 'Cơ sở triển khai dịch vụ tư vấn chuyên môn, đào tạo tập huấn và hỗ trợ doanh nghiệp khoa học công nghệ.',
      image: 'image/hubs/03-casic-services.png',
      alt: 'CASIC Services Hub tại 07 Điện Biên Phủ, P. Vị Tân, TP. Cần Thơ',
      supportedModes: ['room', 'seat'],
      note: 'Hỗ trợ đăng ký phòng họp tư vấn, tập huấn và chỗ làm việc nhóm (dữ liệu mẫu tham khảo).'
    },
    {
      id: 'casic-local',
      hubNumber: 4,
      code: '04',
      name: 'CASIC Local Hub',
      role: 'Điểm kết nối hệ sinh thái cơ sở',
      address: '217 Trần Bình Trọng, P. Phú Lợi, TP. Cần Thơ',
      shortDesc: 'Điểm kết nối doanh nghiệp, hợp tác xã và dự án đổi mới sáng tạo địa phương với mạng lưới chuyên gia CASIC.',
      image: 'image/hubs/04-casic-local.png',
      alt: 'CASIC Local Hub tại 217 Trần Bình Trọng, P. Phú Lợi, TP. Cần Thơ',
      supportedModes: ['room', 'seat'],
      note: 'Phù hợp trao đổi nhóm, họp kết nối địa phương và khu vực làm việc cộng đồng (dữ liệu mẫu).'
    },
    {
      id: 'casic-complex',
      hubNumber: 5,
      code: '05',
      name: 'CASIC Complex Hub',
      role: 'Khu phức hợp Đổi mới sáng tạo',
      address: 'Đường Nguyễn Huệ, P. Vị Tân, TP. Cần Thơ',
      shortDesc: 'Khu phức hợp quy mô rộng hướng đến tổ chức hội thảo, diễn đàn công nghệ, trưng bày và sự kiện hệ sinh thái.',
      image: 'image/hubs/05-casic-complex.png',
      alt: 'CASIC Complex Hub tại đường Nguyễn Huệ, P. Vị Tân, TP. Cần Thơ',
      supportedModes: ['room', 'seat'],
      note: 'Phù hợp đề xuất hội thảo và không gian tổ chức sự kiện (thông số thực tế được xác nhận theo kế hoạch vận hành).'
    }
  ];

  /* --------------------------------------------------------------------------
     2. DANH MỤC PHÒNG MẪU THEO TỪNG CƠ SỞ (dat-phong.html)
     Không tự giả định mọi cơ sở đều có đủ mọi loại phòng; mỗi cơ sở chỉ hiển thị
     các loại không gian phù hợp đặc thù và gắn rõ nhãn "Dữ liệu mẫu".
     -------------------------------------------------------------------------- */
  const ROOMS_BY_FACILITY = {
    'casic-hub': [
      {
        id: 'hub-meeting',
        type: 'Phòng họp',
        name: 'Phòng họp điều phối',
        capacityRef: 'Tham khảo: 10 – 20 người (dữ liệu mẫu)',
        maxPeopleHint: 20,
        amenities: ['Màn hình trình chiếu', 'Wi-Fi tốc độ cao', 'Họp trực tuyến', 'Bảng viết'],
        shortDesc: 'Không gian họp trang trọng phục vụ trao đổi hợp tác, làm việc chuyên môn và tiếp đón đối tác tại CASIC Hub.',
        image: 'image/news/articles/skhcn-lam-viec-voi-ct-group-1.jpg',
        isDemoData: true
      },
      {
        id: 'hub-seminar',
        type: 'Phòng hội thảo',
        name: 'Phòng hội thảo chuyên đề',
        capacityRef: 'Tham khảo: 30 – 60 người (dữ liệu mẫu)',
        maxPeopleHint: 60,
        amenities: ['Âm thanh – micro', 'Màn hình lớn', 'Bố trí bàn hội nghị', 'Wi-Fi'],
        shortDesc: 'Phù hợp tổ chức tọa đàm khoa học, báo cáo chuyên đề và phiên làm việc cùng chuyên gia, hội đồng tư vấn.',
        image: 'image/news/articles/cong-bo-qd-01-01-07-2026.jpg',
        isDemoData: true
      }
    ],
    'casic-coworking': [
      {
        id: 'cw-meeting',
        type: 'Phòng họp',
        name: 'Phòng họp Startup & Đối tác',
        capacityRef: 'Tham khảo: 6 – 12 người (dữ liệu mẫu)',
        maxPeopleHint: 12,
        amenities: ['TV trình chiếu', 'Wi-Fi', 'Bảng kính ghi chú', 'Điều hòa'],
        shortDesc: 'Phòng họp gọn gàng, riêng tư cho các buổi gọi vốn, cố vấn 1-1 và họp định kỳ của nhóm dự án.',
        image: 'image/news/articles/hoat-dong-ket-noi-cung-cau-1.jpg',
        isDemoData: true
      },
      {
        id: 'cw-teamroom',
        type: 'Phòng làm việc nhóm',
        name: 'Phòng làm việc nhóm dự án',
        capacityRef: 'Tham khảo: 6 – 10 người (dữ liệu mẫu)',
        maxPeopleHint: 10,
        amenities: ['Bàn làm việc cụm', 'Ổ điện đa năng', 'Wi-Fi', 'Bảng brainstorm'],
        shortDesc: 'Không gian kín năng động cho nhóm phát triển sản phẩm, thiết kế và chuẩn bị pitching tại 118/3 Trần Phú.',
        image: 'image/hubs/02-casic-coworking.png',
        isDemoData: true
      }
    ],
    'casic-services': [
      {
        id: 'srv-meeting',
        type: 'Phòng họp',
        name: 'Phòng họp tư vấn doanh nghiệp',
        capacityRef: 'Tham khảo: 8 – 16 người (dữ liệu mẫu)',
        maxPeopleHint: 16,
        amenities: ['Màn hình trình chiếu', 'Wi-Fi', 'Không gian tiếp khách', 'Bàn họp dài'],
        shortDesc: 'Phục vụ các phiên tư vấn sở hữu trí tuệ, chuyển đổi số và thẩm định hồ sơ giải pháp KH&CN.',
        image: 'image/solutions/01-tai-san-tri-tue.jpg',
        isDemoData: true
      },
      {
        id: 'srv-seminar',
        type: 'Phòng hội thảo',
        name: 'Phòng tập huấn & hội thảo',
        capacityRef: 'Tham khảo: 25 – 50 người (dữ liệu mẫu)',
        maxPeopleHint: 50,
        amenities: ['Máy chiếu / LED', 'Hệ thống âm thanh', 'Bàn ghế lớp học linh hoạt', 'Wi-Fi'],
        shortDesc: 'Không gian đào tạo nghiệp vụ, bồi dưỡng kỹ năng và hội thảo chuyên ngành tại CASIC Services Hub.',
        image: 'image/solutions/05-dao-tao-nang-luc.jpg',
        isDemoData: true
      }
    ],
    'casic-local': [
      {
        id: 'loc-meeting',
        type: 'Phòng họp',
        name: 'Phòng họp kết nối địa phương',
        capacityRef: 'Tham khảo: 10 – 18 người (dữ liệu mẫu)',
        maxPeopleHint: 18,
        amenities: ['Màn hình trình chiếu', 'Wi-Fi', 'Âm thanh cơ bản', 'Điều hòa'],
        shortDesc: 'Không gian làm việc giữa CASIC, hợp tác xã, chủ thể OCOP và các doanh nghiệp tại khu vực Phú Lợi.',
        image: 'image/news/articles/s217-1.jpg',
        isDemoData: true
      },
      {
        id: 'loc-teamroom',
        type: 'Phòng làm việc nhóm',
        name: 'Phòng làm việc nhóm cộng đồng',
        capacityRef: 'Tham khảo: 6 – 12 người (dữ liệu mẫu)',
        maxPeopleHint: 12,
        amenities: ['Bàn nhóm linh hoạt', 'Wi-Fi', 'Ổ cắm điện', 'Bảng trình bày'],
        shortDesc: 'Hỗ trợ nhóm dự án địa phương gặp gỡ cố vấn, trao đổi chuyên môn và hoàn thiện sản phẩm.',
        image: 'image/hubs/04-casic-local.png',
        isDemoData: true
      }
    ],
    'casic-complex': [
      {
        id: 'cpx-steam-stem',
        type: 'Phòng đào tạo',
        name: 'Phòng Không gian Sáng tạo STEAM/STEM',
        capacityRef: 'Tham khảo: 10 – 25 người',
        maxPeopleHint: 25,
        amenities: ['Màn hình tương tác MAXHUB', 'Bộ kit Robotics & AI (UBTECH, Gigo)', 'Thiết bị thực hành FESTO', 'Wi-Fi'],
        shortDesc: 'Không gian trải nghiệm, đào tạo và thực hành STEM/STEAM trang bị mô hình robotics, lập trình AI và thiết bị kỹ thuật.',
        image: 'image/rooms/casic-complex/steam-stem-02.jpg',
        isDemoData: true
      },
      {
        id: 'cpx-chuyen-doi-so',
        type: 'Phòng họp',
        name: 'Phòng Không gian Chuyển đổi số',
        capacityRef: 'Tham khảo: 10 – 20 người',
        maxPeopleHint: 20,
        amenities: ['Màn hình tương tác MAXHUB', 'Hệ thống hội nghị trực tuyến', 'Cụm bàn nhóm linh hoạt', 'Khu sofa tiếp khách'],
        shortDesc: 'Không gian trưng bày giải pháp, tư vấn và họp chuyên sâu chuyển đổi số với hệ thống màn hình MAXHUB đa điểm.',
        image: 'image/rooms/casic-complex/chuyen-doi-so-01.jpg',
        isDemoData: true
      },
      {
        id: 'cpx-khong-gian-sang-tao',
        type: 'Không gian làm việc chung',
        name: 'Phòng Không gian Sáng tạo',
        capacityRef: 'Tham khảo: 10 – 30 người',
        maxPeopleHint: 30,
        amenities: ['Cụm bàn lục giác & bàn tròn', 'Góc họp nhóm cố vấn', 'Ánh sáng tự nhiên', 'Điều hòa & Wi-Fi'],
        shortDesc: 'Tổ hợp phòng sáng tạo trẻ trung phục vụ brainstorm ý tưởng, workshop khởi nghiệp và cố vấn dự án.',
        image: 'image/rooms/casic-complex/khong-gian-sang-tao-01.jpg',
        isDemoData: true
      },
      {
        id: 'cpx-seminar',
        type: 'Phòng hội thảo',
        name: 'Hội trường hội thảo chuyên đề',
        capacityRef: 'Tham khảo: 60 – 120 người (dữ liệu mẫu)',
        maxPeopleHint: 120,
        amenities: ['Hệ thống âm thanh hội trường', 'Màn hình trình chiếu lớn', 'Sân khấu tọa đàm', 'Wi-Fi'],
        shortDesc: 'Phục vụ hội nghị khoa học, tọa đàm cấp thành phố và các chương trình kết nối vùng ĐBSCL.',
        image: 'image/solutions/06-to-chuc-su-kien.jpg',
        isDemoData: true
      },
      {
        id: 'cpx-event',
        type: 'Không gian tổ chức sự kiện',
        name: 'Không gian tổ chức sự kiện & triển lãm',
        capacityRef: 'Tham khảo: 100 – 250 người (dữ liệu mẫu)',
        maxPeopleHint: 250,
        amenities: ['Khu vực trưng bày sản phẩm', 'Sảnh đón tiếp rộng', 'Nguồn điện sự kiện', 'Bãi đỗ xe'],
        shortDesc: 'Khu vực tổ chức ngày hội khởi nghiệp, trình diễn công nghệ (Tech Showcase) và sự kiện quy mô lớn.',
        image: 'image/hubs/05-casic-complex.png',
        isDemoData: true
      },
      {
        id: 'cpx-meeting',
        type: 'Phòng họp',
        name: 'Phòng họp đoàn công tác',
        capacityRef: 'Tham khảo: 12 – 24 người (dữ liệu mẫu)',
        maxPeopleHint: 24,
        amenities: ['Màn hình trình chiếu', 'Âm thanh hội nghị', 'Wi-Fi', 'Trực tuyến Hybrid'],
        shortDesc: 'Phòng họp dành cho các phiên trao đổi kỹ thuật, ký kết hợp tác và làm việc liên ngành.',
        image: 'image/news/articles/1-ban-giao-tru-so.jpg',
        isDemoData: true
      }
    ]
  };

  /* --------------------------------------------------------------------------
     3. DANH MỤC CHỖ NGỒI / KHÔNG GIAN LÀM VIỆC MẪU THEO CƠ SỞ (dat-cho.html)
     -------------------------------------------------------------------------- */
  const SEATS_BY_FACILITY = {
    'casic-coworking': [
      {
        id: 'cw-solo-desk',
        type: 'Chỗ ngồi làm việc cá nhân',
        name: 'Chỗ ngồi làm việc cá nhân linh hoạt',
        capacityRef: 'Tham khảo: 1 người / vị trí (dữ liệu mẫu)',
        maxPeopleHint: 1,
        amenities: ['Bàn ghế công thái học', 'Ổ điện riêng', 'Wi-Fi tốc độ cao', 'Không gian yên tĩnh'],
        shortDesc: 'Vị trí ngồi làm việc tập trung dành cho cá nhân, freelancer, nhà nghiên cứu và nhà sáng lập dự án.',
        image: 'image/hubs/02-casic-coworking.png',
        isDemoData: true
      },
      {
        id: 'cw-open-space',
        type: 'Không gian làm việc chung',
        name: 'Khu không gian làm việc chung mở',
        capacityRef: 'Tham khảo: 1 – 6 người (dữ liệu mẫu)',
        maxPeopleHint: 6,
        amenities: ['Bàn mở sáng tạo', 'Kết nối cộng đồng startup', 'Wi-Fi', 'Khu trưng bày Startup Store'],
        shortDesc: 'Môi trường làm việc cởi mở giúp giao lưu cộng đồng khởi nghiệp, gặp gỡ đối tác và chia sẻ ý tưởng.',
        image: 'image/news/articles/casic-co-working-space.jpg',
        isDemoData: true
      },
      {
        id: 'cw-team-zone',
        type: 'Khu vực làm việc nhóm',
        name: 'Cụm bàn làm việc nhóm dự án',
        capacityRef: 'Tham khảo: 3 – 8 người (dữ liệu mẫu)',
        maxPeopleHint: 8,
        amenities: ['Cụm bàn lớn', 'Bảng ghi ý tưởng', 'Ổ cắm đa cổng', 'Wi-Fi'],
        shortDesc: 'Khu vực dành cho nhóm khởi nghiệp, nhóm sinh viên nghiên cứu cùng trao đổi và triển khai nhiệm vụ.',
        image: 'image/news/articles/hoat-dong-ket-noi-cung-cau-1.jpg',
        isDemoData: true
      }
    ],
    'casic-hub': [
      {
        id: 'hub-team-zone',
        type: 'Khu vực làm việc nhóm',
        name: 'Khu vực trao đổi & làm việc nhóm ngắn hạn',
        capacityRef: 'Tham khảo: 2 – 6 người (dữ liệu mẫu)',
        maxPeopleHint: 6,
        amenities: ['Bàn trao đổi', 'Wi-Fi', 'Hỗ trợ lễ tân điều phối'],
        shortDesc: 'Khu vực trao đổi nhanh dành cho nhóm đối tác và thành viên hệ sinh thái khi đến làm việc tại CASIC Hub.',
        image: 'image/hubs/01-casic-hub.jpg',
        isDemoData: true
      }
    ],
    'casic-services': [
      {
        id: 'srv-solo-desk',
        type: 'Chỗ ngồi làm việc cá nhân',
        name: 'Vị trí tra cứu & làm việc cá nhân',
        capacityRef: 'Tham khảo: 1 người / vị trí (dữ liệu mẫu)',
        maxPeopleHint: 1,
        amenities: ['Bàn làm việc tiêu chuẩn', 'Ổ điện', 'Wi-Fi', 'Hỗ trợ tài liệu KH&CN'],
        shortDesc: 'Phù hợp cá nhân, doanh nghiệp đến nghiên cứu tài liệu, hoàn thiện hồ sơ dịch vụ KH&CN.',
        image: 'image/hubs/03-casic-services.png',
        isDemoData: true
      },
      {
        id: 'srv-team-zone',
        type: 'Khu vực làm việc nhóm',
        name: 'Khu vực làm việc nhóm dịch vụ',
        capacityRef: 'Tham khảo: 3 – 6 người (dữ liệu mẫu)',
        maxPeopleHint: 6,
        amenities: ['Bàn nhóm', 'Wi-Fi', 'Không gian trao đổi chuyên môn'],
        shortDesc: 'Dành cho nhóm doanh nghiệp phối hợp cùng bộ phận kỹ thuật và tư vấn tại CASIC Services Hub.',
        image: 'image/solutions/02-thiet-ke-thuong-hieu.jpg',
        isDemoData: true
      }
    ],
    'casic-local': [
      {
        id: 'loc-open-space',
        type: 'Không gian làm việc chung',
        name: 'Không gian làm việc chung cơ sở',
        capacityRef: 'Tham khảo: 1 – 5 người (dữ liệu mẫu)',
        maxPeopleHint: 5,
        amenities: ['Bàn mở', 'Wi-Fi', 'Khu vực kết nối cộng đồng'],
        shortDesc: 'Điểm làm việc linh hoạt phục vụ cộng đồng khởi nghiệp và doanh nghiệp tại khu vực P. Phú Lợi.',
        image: 'image/hubs/04-casic-local.png',
        isDemoData: true
      },
      {
        id: 'loc-team-zone',
        type: 'Khu vực làm việc nhóm',
        name: 'Khu vực làm việc nhóm địa phương',
        capacityRef: 'Tham khảo: 3 – 8 người (dữ liệu mẫu)',
        maxPeopleHint: 8,
        amenities: ['Cụm bàn nhóm', 'Ổ cắm điện', 'Wi-Fi'],
        shortDesc: 'Hỗ trợ nhóm dự án, hợp tác xã trao đổi kế hoạch phát triển sản phẩm và chuyển đổi số.',
        image: 'image/news/articles/casic-local-hub.jpg',
        isDemoData: true
      }
    ],
    'casic-complex': [
      {
        id: 'cpx-open-space',
        type: 'Không gian làm việc chung',
        name: 'Không gian làm việc mở khu phức hợp',
        capacityRef: 'Tham khảo: 1 – 8 người (dữ liệu mẫu)',
        maxPeopleHint: 8,
        amenities: ['Không gian rộng thoáng', 'Wi-Fi', 'Khu vực kết nối chuyên gia'],
        shortDesc: 'Vị trí làm việc mở trong khuôn viên khu phức hợp đổi mới sáng tạo (dữ liệu mẫu theo kế hoạch khai thác).',
        image: 'image/hubs/05-casic-complex.png',
        isDemoData: true
      },
      {
        id: 'cpx-team-zone',
        type: 'Khu vực làm việc nhóm',
        name: 'Khu vực làm việc nhóm sáng tạo',
        capacityRef: 'Tham khảo: 4 – 10 người (dữ liệu mẫu)',
        maxPeopleHint: 10,
        amenities: ['Cụm bàn lớn', 'Bảng trình bày', 'Wi-Fi'],
        shortDesc: 'Dành cho đội nhóm công nghệ, nghiên cứu ứng dụng và đối tác triển khai dự án cùng CASIC.',
        image: 'image/news/articles/casic-complex-hub-02.jpg',
        isDemoData: true
      }
    ]
  };

  /* --------------------------------------------------------------------------
     4. 04 LĨNH VỰC TƯ VẤN CHUYÊN VIÊN (dat-lich-tu-van.html)
     -------------------------------------------------------------------------- */
  const CONSULTING_DOMAINS = [
    {
      id: 'khoi-nghiep',
      num: '01',
      title: 'Tư vấn khởi nghiệp',
      shortDesc: 'Hỗ trợ phát triển ý tưởng, hoàn thiện mô hình kinh doanh, xây dựng dự án và phát triển doanh nghiệp khởi nghiệp.',
      image: 'image/solutions/08-thuong-mai-hoa.jpg',
      alt: 'Tư vấn khởi nghiệp đổi mới sáng tạo tại CASIC',
      iconSvg:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/>' +
        '<path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>' +
        '<path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/>' +
        '<path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>' +
        '</svg>'
    },
    {
      id: 'ket-noi-dau-tu',
      num: '02',
      title: 'Kết nối đầu tư',
      shortDesc: 'Hỗ trợ kết nối nhà đầu tư, đối tác và các nguồn lực phát triển dự án.',
      image: 'image/news/articles/hoat-dong-ket-noi-cung-cau-1.jpg',
      alt: 'Kết nối nhà đầu tư và đối tác phát triển dự án tại CASIC',
      iconSvg:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M3 3v18h18"/>' +
        '<path d="m19 9-5 5-4-4-3 3"/>' +
        '</svg>'
    },
    {
      id: 'ho-tro-cong-nghe',
      num: '03',
      title: 'Hỗ trợ công nghệ',
      shortDesc: 'Tư vấn, kết nối chuyên gia, viện nghiên cứu, trường đại học và doanh nghiệp công nghệ.',
      image: 'image/solutions/04-chuyen-doi-so-phan-mem.jpg',
      alt: 'Hỗ trợ công nghệ và chuyển đổi số tại CASIC',
      iconSvg:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="4" y="4" width="16" height="16" rx="2"/>' +
        '<rect x="9" y="9" width="6" height="6"/>' +
        '<path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>' +
        '</svg>'
    },
    {
      id: 'khong-gian-lam-viec',
      num: '04',
      title: 'Không gian làm việc chung',
      shortDesc: 'Tư vấn, giới thiệu và hỗ trợ lựa chọn không gian làm việc phù hợp tại CASIC.',
      image: 'image/hubs/02-casic-coworking.png',
      alt: 'Tư vấn lựa chọn không gian làm việc chung tại CASIC',
      iconSvg:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/>' +
        '<path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>' +
        '<path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>' +
        '<path d="M10 6h4M10 10h4M10 14h4M10 18h4"/>' +
        '</svg>'
    }
  ];

  /* --------------------------------------------------------------------------
     5. KHUNG GIỜ ĐỀ XUẤT & TRẠNG THÁI MINH HỌA
     -------------------------------------------------------------------------- */
  const TIME_OPTIONS = [
    '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'
  ];

  const CONSULT_TIME_SLOTS = [
    { id: '08:00-09:30', label: '08:00 – 09:30', period: 'Buổi sáng' },
    { id: '09:30-11:00', label: '09:30 – 11:00', period: 'Buổi sáng' },
    { id: '13:30-15:00', label: '13:30 – 15:00', period: 'Buổi chiều' },
    { id: '15:00-16:30', label: '15:00 – 16:30', period: 'Buổi chiều' }
  ];

  const STATUS_META = {
    submitted: {
      key: 'submitted',
      badge: 'ĐÃ GỬI YÊU CẦU',
      heading: 'Yêu cầu đăng ký đã được gửi thành công',
      tone: 'info',
      desc: 'Biểu mẫu minh họa đã hoàn tất. Khi tích hợp Backend, yêu cầu sẽ được chuyển ngay tới bộ phận tiếp nhận CASIC.'
    },
    pending: {
      key: 'pending',
      badge: 'ĐÃ GỬI YÊU CẦU – CHỜ XÁC NHẬN',
      heading: 'Đang chờ CASIC kiểm tra và xác nhận lịch',
      tone: 'pending',
      desc: 'CASIC đã tiếp nhận yêu cầu đăng ký của bạn (bản minh họa giao diện). Đội ngũ phụ trách sẽ kiểm tra thông tin và liên hệ xác nhận lịch phù hợp.'
    },
    confirmed: {
      key: 'confirmed',
      badge: 'ĐÃ XÁC NHẬN',
      heading: 'Lịch đăng ký đã được xác nhận (Trạng thái mẫu)',
      tone: 'confirmed',
      desc: 'Minh họa trạng thái sau khi cán bộ CASIC xác nhận khung giờ, địa điểm và gửi thông báo phản hồi đến người đăng ký.'
    },
    unavailable: {
      key: 'unavailable',
      badge: 'KHÔNG THỂ ĐÁP ỨNG LỊCH ĐỀ XUẤT',
      heading: 'Khung giờ đề xuất hiện không khả dụng (Trạng thái mẫu)',
      tone: 'unavailable',
      desc: 'Minh họa trường hợp lịch đề xuất trùng kế hoạch nội bộ — chuyên viên CASIC sẽ chủ động liên hệ đề xuất khung giờ thay thế phù hợp.'
    },
    cancelled: {
      key: 'cancelled',
      badge: 'ĐÃ HỦY',
      heading: 'Yêu cầu đăng ký đã hủy (Trạng thái mẫu)',
      tone: 'cancelled',
      desc: 'Minh họa trạng thái yêu cầu đã được hủy theo đề nghị của người đăng ký hoặc quá thời hạn xác nhận.'
    }
  };

  /* --------------------------------------------------------------------------
     6. DỮ LIỆU DEMO PHỤC VỤ TRANG TRA CỨU (tra-cuu-dat-lich.html)
     Gắn nhãn isDemoSample: true để minh bạch hoàn toàn với dữ liệu thật.
     -------------------------------------------------------------------------- */
  const DEMO_LOOKUP_RECORDS = [
    {
      code: 'CASIC-DEMO-2026-01',
      serviceType: 'room',
      serviceLabel: 'Đặt phòng',
      status: 'pending',
      facilityName: 'CASIC Hub',
      facilityAddress: '29 Cách Mạng Tháng Tám, P. Ninh Kiều, TP. Cần Thơ',
      spaceName: 'Phòng họp điều phối (Phòng họp)',
      date: '2026-12-10',
      timeRange: '08:30 – 10:30',
      durationLabel: '2 giờ',
      attendees: '12 người',
      fullName: 'Nguyễn Minh Quân',
      organization: 'Công ty CP Nông nghiệp Công nghệ cao Mekong',
      phone: '0909123456',
      email: 'demo.pending@casic.vn',
      purpose: 'Trao đổi hợp tác chuyển giao công nghệ và kết nối chuyên gia.',
      note: 'Cần hỗ trợ màn hình trình chiếu.',
      createdAt: '09:15 • 02/12/2026',
      isDemoSample: true
    },
    {
      code: 'CASIC-DEMO-2026-02',
      serviceType: 'consult',
      serviceLabel: 'Đặt lịch tư vấn',
      status: 'confirmed',
      facilityName: 'CASIC Coworking Space',
      facilityAddress: '118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ',
      spaceName: 'Tư vấn khởi nghiệp',
      consultMode: 'Trực tiếp tại CASIC',
      specialist: 'Chuyên viên CASIC phụ trách hệ sinh thái khởi nghiệp',
      date: '2026-12-12',
      timeRange: '09:30 – 11:00',
      durationLabel: '1 giờ 30 phút',
      attendees: '3 người',
      fullName: 'Trần Thị Thảo Vy',
      organization: 'Nhóm dự án EcoPack Cần Thơ',
      phone: '0918234567',
      email: 'demo.confirmed@casic.vn',
      purpose: 'Hoàn thiện mô hình kinh doanh và lộ trình tham gia chương trình ươm tạo.',
      expectedOutcome: 'Xác định bước chuẩn hóa hồ sơ gọi vốn hạt giống.',
      note: 'Đã được chuyên viên xác nhận lịch gặp trực tiếp (dữ liệu mẫu).',
      createdAt: '14:20 • 01/12/2026',
      isDemoSample: true
    },
    {
      code: 'CASIC-DEMO-2026-03',
      serviceType: 'seat',
      serviceLabel: 'Đặt chỗ làm việc',
      status: 'cancelled',
      facilityName: 'CASIC Coworking Space',
      facilityAddress: '118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ',
      spaceName: 'Chỗ ngồi làm việc cá nhân linh hoạt',
      date: '2026-12-08',
      timeRange: '13:30 – 17:00',
      durationLabel: '3 giờ 30 phút',
      attendees: '1 người',
      fullName: 'Lê Hoàng Nam',
      organization: 'Cá nhân / Freelancer thiết kế sản phẩm',
      phone: '0987654321',
      email: 'demo.cancelled@casic.vn',
      purpose: 'Làm việc cá nhân và hoàn thiện tài liệu dự án.',
      note: 'Đã hủy theo yêu cầu thay đổi lịch công tác (dữ liệu mẫu).',
      createdAt: '10:05 • 30/11/2026',
      isDemoSample: true
    }
  ];

  /* --------------------------------------------------------------------------
     7. TIỆN ÍCH CHUNG & LƯU TRỮ DEMO TRÊN TRÌNH DUYỆT
     -------------------------------------------------------------------------- */
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getFacilityById(id) {
    if (!id) return null;
    const str = String(id).trim();
    return (
      FACILITIES.find(function (f) {
        return f.id === str || String(f.hubNumber) === str || f.code === str;
      }) || null
    );
  }

  function getSpacesForFacility(mode, facilityId) {
    const map = mode === 'seat' ? SEATS_BY_FACILITY : ROOMS_BY_FACILITY;
    return (map[facilityId] || []).slice();
  }

  function getDomainById(id) {
    return CONSULTING_DOMAINS.find(function (d) { return d.id === id; }) || null;
  }

  function getStatusMeta(key) {
    return STATUS_META[key] || STATUS_META.pending;
  }

  function formatDateVN(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || 'Chưa chọn';
    const parts = isoDate.split('-');
    return parts[2] + '/' + parts[1] + '/' + parts[0];
  }

  function formatNowVN() {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return (
      pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' • ' +
      pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear()
    );
  }

  function getTodayIso() {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function timeToMinutes(hhmm) {
    if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null;
    const p = hhmm.split(':');
    return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
  }

  function computeDurationLabel(startTime, endTime) {
    const s = timeToMinutes(startTime);
    const e = timeToMinutes(endTime);
    if (s == null || e == null || e <= s) return '';
    const diff = e - s;
    const hrs = Math.floor(diff / 60);
    const mins = diff % 60;
    if (hrs > 0 && mins > 0) return hrs + ' giờ ' + mins + ' phút';
    if (hrs > 0) return hrs + ' giờ';
    return mins + ' phút';
  }

  function generateDemoCode(serviceType) {
    const prefixMap = { room: 'PH', seat: 'CN', consult: 'TV' };
    const tag = prefixMap[serviceType] || 'BK';
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    const ymd = String(d.getFullYear()).slice(-2) + pad(d.getMonth() + 1) + pad(d.getDate());
    const rand = String(Math.floor(1000 + Math.random() * 9000));
    return 'CASIC-' + tag + '-' + ymd + '-' + rand;
  }

  function getDemoBookings() {
    try {
      const raw = localStorage.getItem(DEMO_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveDemoBooking(record) {
    const list = getDemoBookings();
    const item = Object.assign(
      {
        code: generateDemoCode(record.serviceType),
        status: 'pending',
        createdAt: formatNowVN(),
        isBrowserDemo: true
      },
      record
    );
    list.unshift(item);
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(list.slice(0, 40)));
    } catch (_) {}
    return item;
  }

  function findDemoBookingByCode(code) {
    const norm = String(code || '').trim().toUpperCase();
    if (!norm) return null;
    const localList = getDemoBookings();
    const fromLocal = localList.find(function (r) {
      return String(r.code || '').toUpperCase() === norm;
    });
    if (fromLocal) return fromLocal;
    return (
      DEMO_LOOKUP_RECORDS.find(function (r) {
        return String(r.code || '').toUpperCase() === norm;
      }) || null
    );
  }

  function lookupDemoBooking(code, contact) {
    const normCode = String(code || '').trim().toUpperCase();
    const normContact = String(contact || '').trim().toLowerCase();
    const cleanPhone = normContact.replace(/[\s.\-()]/g, '');
    if (!normCode || !normContact) return null;

    const all = getDemoBookings().concat(DEMO_LOOKUP_RECORDS);
    return (
      all.find(function (item) {
        if (String(item.code || '').toUpperCase() !== normCode) return false;
        const itemEmail = String(item.email || '').trim().toLowerCase();
        const itemPhone = String(item.phone || '').replace(/[\s.\-()]/g, '');
        return itemEmail === normContact || (cleanPhone.length >= 8 && itemPhone === cleanPhone);
      }) || null
    );
  }

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
  }

  function validatePhoneVN(phone) {
    const cleaned = String(phone || '').replace(/[\s.\-()]/g, '');
    return /^(\+84|0)[0-9]{8,10}$/.test(cleaned);
  }

  global.CASIC_SMART_BOOKING = {
    STORAGE_KEY: DEMO_STORAGE_KEY,
    FACILITIES: FACILITIES,
    ROOMS_BY_FACILITY: ROOMS_BY_FACILITY,
    SEATS_BY_FACILITY: SEATS_BY_FACILITY,
    CONSULTING_DOMAINS: CONSULTING_DOMAINS,
    TIME_OPTIONS: TIME_OPTIONS,
    CONSULT_TIME_SLOTS: CONSULT_TIME_SLOTS,
    STATUS_META: STATUS_META,
    DEMO_LOOKUP_RECORDS: DEMO_LOOKUP_RECORDS,
    escapeHtml: escapeHtml,
    getFacilityById: getFacilityById,
    getSpacesForFacility: getSpacesForFacility,
    getDomainById: getDomainById,
    getStatusMeta: getStatusMeta,
    formatDateVN: formatDateVN,
    formatNowVN: formatNowVN,
    getTodayIso: getTodayIso,
    timeToMinutes: timeToMinutes,
    computeDurationLabel: computeDurationLabel,
    generateDemoCode: generateDemoCode,
    getDemoBookings: getDemoBookings,
    saveDemoBooking: saveDemoBooking,
    findDemoBookingByCode: findDemoBookingByCode,
    lookupDemoBooking: lookupDemoBooking,
    validateEmail: validateEmail,
    validatePhoneVN: validatePhoneVN
  };
})(window);
