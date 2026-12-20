/* ==========================================================================
   CASIC.VN — Cấu hình tập trung chức năng Đặt lịch làm việc (js/booking-config.js)
   Chỉnh sửa nhanh danh sách chủ đề, khung giờ, địa chỉ, quy định tại đối tượng BOOKING_CONFIG.
   Lưu ý: Dữ liệu mẫu & khung giờ kín chỉ phục vụ mô phỏng trên website tĩnh (localStorage).
   ========================================================================== */

(function (global) {
  'use strict';

  /**
   * Cấu hình trung tâm cho luồng đặt lịch phía khách hàng.
   */
  const BOOKING_CONFIG = {
    // Khóa lưu trữ trong localStorage
    storageKey: 'casic_bookings',
    seededFlagKey: 'casic_booking_seeded',
    changeRequestsKey: 'casic_booking_change_requests_v1',

    // Danh sách chủ đề trao đổi (dữ liệu giả định, dễ cập nhật)
    topics: [
      'Tư vấn khởi nghiệp',
      'Kết nối đầu tư',
      'Hỗ trợ công nghệ',
      'Không gian làm việc chung',
      'Khác'
    ],

    // Các hình thức làm việc hỗ trợ
    modes: [
      {
        id: 'direct',
        label: 'Trực tiếp tại CASIC',
        locationText: '118/3 Trần Phú, P.Cái Khế, Tp. Cần Thơ'
      },
      {
        id: 'online',
        label: 'Trực tuyến',
        locationText: 'Đường dẫn họp sẽ gửi qua email'
      }
    ],

    // Địa chỉ tiếp đón trực tiếp & ghi chú trực tuyến
    directAddress: '118/3 Trần Phú, P.Cái Khế, Tp. Cần Thơ',
    onlineLocationNote: 'Đường dẫn họp sẽ gửi qua email',

    // Khung giờ làm việc mỗi buổi 1 tiếng (chia 2 buổi Sáng & Chiều)
    slotDurationMinutes: 60,
    slots: [
      { time: '08:00', end: '09:00', session: 'morning' },
      { time: '09:00', end: '10:00', session: 'morning' },
      { time: '10:00', end: '11:00', session: 'morning' },
      { time: '14:00', end: '15:00', session: 'afternoon' },
      { time: '15:00', end: '16:00', session: 'afternoon' },
      { time: '16:00', end: '17:00', session: 'afternoon' }
    ],

    // Quy định thời gian đặt, đổi và hủy lịch
    maxAdvanceDays: 30,         // Chỉ cho phép đặt trước tối đa 30 ngày kể từ hôm nay
    minNoticeHours: 4,          // Khóa khung giờ trong vòng 4 giờ tới & chỉ cho đổi/hủy trước ≥ 4 giờ
    closedWeekdays: [0, 6],     // Nghỉ Chủ nhật (0) và Thứ bảy (6)

    // Nhãn hiển thị trạng thái lịch hẹn
    statusLabels: {
      pending: 'Chờ xác nhận',
      confirmed: 'Đã xác nhận',
      done: 'Đã hoàn thành',
      canceled: 'Đã hủy',
      cancel_pending: 'Chờ hủy',
      archived: 'Lưu trữ',
      rejected: 'Đã từ chối',
      PENDING_CHANGE: 'Chờ xác nhận đổi lịch',
      APPROVED_CHANGE: 'Đã chấp nhận đổi lịch',
      REJECTED_CHANGE: 'Từ chối đổi lịch'
    },

    // Tên tháng tiếng Việt hiển thị trên lịch và thẻ ngày
    monthNames: [
      'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
      'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
    ],

    // Các khung giờ kín lịch giả định (tính tương đối theo số ngày làm việc kể từ hôm nay)
    // Mục đích: giúp người dùng thấy trực quan cả khung đã có người đặt (gạch ngang) và ngày kín lịch.
    seededBusyOffsets: [
      { workingDaysOffset: 1, slots: ['09:00', '15:00'] },
      { workingDaysOffset: 2, slots: ['10:00', '14:00'] },
      { workingDaysOffset: 4, slots: ['08:00', '16:00'] },
      // Một ngày làm việc kín cả 6 khung giờ để minh họa trạng thái "ngày kín lịch" trên lịch tháng
      { workingDaysOffset: 7, slots: ['08:00', '09:00', '10:00', '14:00', '15:00', '16:00'] }
    ]
  };

  /**
   * Chuẩn hóa số thành chuỗi 2 chữ số (vd: 7 -> "07").
   */
  function pad2(num) {
    return String(num).padStart(2, '0');
  }

  /**
   * Chuyển đối tượng Date cục bộ thành chuỗi YYYY-MM-DD.
   */
  function formatIsoDate(dateObj) {
    return (
      dateObj.getFullYear() +
      '-' +
      pad2(dateObj.getMonth() + 1) +
      '-' +
      pad2(dateObj.getDate())
    );
  }

  /**
   * Tìm ngày làm việc (Thứ 2 – Thứ 6) cách hôm nay một số bước (dương: tương lai, âm: quá khứ).
   */
  function addWorkingDays(baseDate, offsetDays) {
    const result = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
    if (offsetDays === 0) return result;
    const step = offsetDays > 0 ? 1 : -1;
    let remaining = Math.abs(offsetDays);
    while (remaining > 0) {
      result.setDate(result.getDate() + step);
      const dayOfWeek = result.getDay();
      if (!BOOKING_CONFIG.closedWeekdays.includes(dayOfWeek)) {
        remaining -= 1;
      }
    }
    return result;
  }

  /**
   * Sinh bảng các khung giờ kín giả định (Map: YYYY-MM-DD -> mảng khung giờ) tính theo ngày hiện tại.
   */
  function getSeededBusyMap(nowDate) {
    const base = nowDate instanceof Date ? nowDate : new Date();
    const map = {};
    BOOKING_CONFIG.seededBusyOffsets.forEach(function (entry) {
      const target = addWorkingDays(base, entry.workingDaysOffset);
      const iso = formatIsoDate(target);
      map[iso] = entry.slots.slice();
    });
    return map;
  }

  /**
   * Sinh 3 lịch hẹn mẫu cho lần truy cập đầu tiên (tính hoàn toàn theo ngày hiện tại).
   * - 1 lịch "confirmed" trong vài ngày tới
   * - 1 lịch "pending" vào tuần sau
   * - 1 lịch "done" đã qua
   */
  function createInitialSeedBookings(nowDate) {
    const base = nowDate instanceof Date ? nowDate : new Date();

    const confirmedDateObj = addWorkingDays(base, 3);
    const pendingDateObj = addWorkingDays(base, 6);
    const doneDateObj = addWorkingDays(base, -4);

    const makeCode = function (dObj, suffix) {
      const yy = String(dObj.getFullYear()).slice(-2);
      const mm = pad2(dObj.getMonth() + 1);
      const dd = pad2(dObj.getDate());
      return 'CL-' + yy + mm + dd + '-' + suffix;
    };

    const createdConfirmed = new Date(base.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString();
    const createdPending = new Date(base.getTime() - 6 * 60 * 60 * 1000).toISOString();
    const createdDone = new Date(doneDateObj.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString();

    return [
      {
        id: 'bk-seed-confirmed',
        code: makeCode(confirmedDateObj, '1042'),
        topic: 'Tư vấn khởi nghiệp',
        mode: 'direct',
        date: formatIsoDate(confirmedDateObj),
        slot: '09:00',
        name: 'Nguyễn Minh Khôi',
        phone: '0918234567',
        email: 'minhkhoi@mekongtech.vn',
        unit: 'Công ty TNHH Giải pháp Số Mekong',
        note: 'Trao đổi lộ trình tham gia chương trình ươm tạo khởi nghiệp đổi mới sáng tạo.',
        status: 'confirmed',
        createdAt: createdConfirmed
      },
      {
        id: 'bk-seed-pending',
        code: makeCode(pendingDateObj, '2085'),
        topic: 'Kết nối đầu tư',
        mode: 'online',
        date: formatIsoDate(pendingDateObj),
        slot: '14:00',
        name: 'Nguyễn Minh Khôi',
        phone: '0918234567',
        email: 'minhkhoi@mekongtech.vn',
        unit: 'Công ty TNHH Giải pháp Số Mekong',
        note: 'Giới thiệu dự án gọi vốn vòng hạt giống và nhu cầu kết nối quỹ đầu tư.',
        status: 'pending',
        createdAt: createdPending
      },
      {
        id: 'bk-seed-done',
        code: makeCode(doneDateObj, '0819'),
        topic: 'Hỗ trợ công nghệ',
        mode: 'direct',
        date: formatIsoDate(doneDateObj),
        slot: '10:00',
        name: 'Nguyễn Minh Khôi',
        phone: '0918234567',
        email: 'minhkhoi@mekongtech.vn',
        unit: 'Công ty TNHH Giải pháp Số Mekong',
        note: 'Khảo sát nhu cầu chuyển giao công nghệ IoT trong nông nghiệp thông minh.',
        status: 'done',
        createdAt: createdDone
      },
      {
        id: 'bk-seed-cancel-pending',
        code: makeCode(pendingDateObj, '3110'),
        topic: 'Tư vấn chuyển đổi số',
        mode: 'direct',
        date: formatIsoDate(pendingDateObj),
        slot: '10:00',
        name: 'Trần Thu Hà',
        phone: '0909123456',
        email: 'thuh@greentech.vn',
        unit: 'GreenTech ĐBSCL',
        note: 'Khách yêu cầu hủy do thay đổi lịch làm việc.',
        status: 'cancel_pending',
        staff: 'Nguyễn An',
        roomName: 'Phòng họp',
        roomImage: 'https://estart.vn/uploads/files/369c8674ee084b2caede761b5db30027_photo_2026-09-15_09-42-02.jpg',
        createdAt: createdPending
      },
      {
        id: 'bk-seed-canceled',
        code: makeCode(doneDateObj, '4215'),
        topic: 'Tham gia chương trình ươm tạo',
        mode: 'online',
        date: formatIsoDate(doneDateObj),
        slot: '15:00',
        name: 'Lê Quốc Anh',
        phone: '0937888999',
        email: 'quocanh@startup.vn',
        unit: 'Agri Startup',
        note: 'Lịch đã hủy theo yêu cầu của khách hàng.',
        status: 'canceled',
        staff: 'Trần Mai',
        roomName: 'Không gian Làm việc Chung',
        roomImage: 'image/rooms/casic-coworking/open-coworking-01.jpg',
        createdAt: createdDone
      },
      {
        id: 'bk-seed-archived',
        code: makeCode(doneDateObj, '5128'),
        topic: 'Tư vấn tài sản trí tuệ',
        mode: 'direct',
        date: formatIsoDate(doneDateObj),
        slot: '08:00',
        name: 'Phạm Gia Bảo',
        phone: '0911222333',
        email: 'giabao@iplink.vn',
        unit: 'IP Link',
        note: 'Hồ sơ đã lưu trữ sau hoàn tất tư vấn.',
        status: 'archived',
        staff: 'Nguyễn An',
        roomName: 'Phòng họp Tư vấn Dịch vụ KH&CN',
        roomImage: 'image/rooms/casic-services/tu-van-khcn-01.jpg',
        createdAt: createdDone
      },
      {
        id: 'bk-seed-hall',
        code: makeCode(confirmedDateObj, '6233'),
        topic: 'Tổ chức hội thảo công nghệ',
        mode: 'direct',
        date: formatIsoDate(confirmedDateObj),
        slot: '14:00',
        name: 'Đặng Thị Ngọc',
        phone: '0988111222',
        email: 'ngoc.dang@forum.vn',
        unit: 'Cần Thơ Tech Forum',
        note: 'Đặt hội trường tổ chức tọa đàm công nghệ.',
        status: 'confirmed',
        staff: 'Vũ Hương',
        roomName: 'CASIC Complex Hub - Hội trường lớn',
        roomImage: 'https://estart.vn/uploads/files/369c8674ee084b2caede761b5db30027_photo_2026-09-15_09-42-02.jpg',
        createdAt: createdConfirmed
      },
      {
        id: 'bk-seed-local-hub',
        code: makeCode(pendingDateObj, '7344'),
        topic: 'Họp đối tác địa phương',
        mode: 'direct',
        date: formatIsoDate(pendingDateObj),
        slot: '15:00',
        name: 'Võ Thành Luân',
        phone: '0977444555',
        email: 'luan.vo@local.vn',
        unit: 'Mạng lưới hợp tác xã',
        note: 'Trao đổi kế hoạch kết nối doanh nghiệp địa phương.',
        status: 'pending',
        staff: 'Trần Mai',
        roomName: 'CASIC Local Hub - Hội trường',
        roomImage: 'https://estart.vn/uploads/files/QK_04825.JPG',
        createdAt: createdPending
      },
      {
        id: 'bk-seed-training',
        code: makeCode(confirmedDateObj, '8455'),
        topic: 'Đào tạo chuyển giao công nghệ',
        mode: 'direct',
        date: formatIsoDate(confirmedDateObj),
        slot: '08:00',
        name: 'Hồ Minh Tâm',
        phone: '0966333444',
        email: 'minhtam@learning.vn',
        unit: 'Viện Đào tạo Kỹ thuật',
        note: 'Lịch đào tạo nhóm kỹ sư 20 người.',
        status: 'confirmed',
        staff: 'Nguyễn An',
        roomName: 'Phòng Đào tạo & Tập huấn Năng lực',
        roomImage: 'image/rooms/casic-hub/dao-tao-01.jpg',
        createdAt: createdConfirmed
      },
      {
        id: 'bk-seed-steam',
        code: makeCode(doneDateObj, '9566'),
        topic: 'Workshop STEM/STEAM',
        mode: 'direct',
        date: formatIsoDate(doneDateObj),
        slot: '09:00',
        name: 'Nguyễn Kỳ Duyên',
        phone: '0906555666',
        email: 'kyduyen@stem.vn',
        unit: 'Trường THPT Khoa học',
        note: 'Buổi trải nghiệm không gian STEAM đã hoàn thành.',
        status: 'done',
        staff: 'Vũ Hương',
        roomName: 'CASIC Complex - Không gian Sáng tạo STEAM/STEM',
        roomImage: 'image/rooms/casic-complex/steam-stem-01.jpg',
        createdAt: createdDone
      }
    ];
  }

  // Xuất ra phạm vi toàn cục để booking-store.js, booking.js và my-bookings.js sử dụng
  global.BOOKING_CONFIG = BOOKING_CONFIG;
  global.CASIC_BOOKING_HELPERS = {
    pad2: pad2,
    formatIsoDate: formatIsoDate,
    addWorkingDays: addWorkingDays,
    getSeededBusyMap: getSeededBusyMap,
    createInitialSeedBookings: createInitialSeedBookings
  };
})(window);
