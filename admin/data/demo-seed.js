/* ============================================================================
   CASIC ADMIN — RELATIONAL DEMO DATASET (admin/data/demo-seed.js)
   Scale per Section XVI:
   - 15 users (linked with public demo account usr-casic-001 Nguyễn Văn A)
   - 5 official CASIC facilities + 15 real CASIC rooms (synced from js/rooms-data.js)
   - 12 room bookings | 4 reschedule requests | 3 cancellation records
   - 8 consulting requests (all 6 types)
   - 6 events | 25 event registrations (linked by userId & eventId)
   - 10 news articles | 6 solutions | 12 partners (all 6 groups)
   - 15 notifications (all 7 types) | 8 contact inquiries
   NOTE: Strictly demo simulation data for Frontend testing, never presented
   as live production operational records.
   ============================================================================ */

(function (global) {
  'use strict';

  function isoDaysFromNow(offsetDays, hour, min) {
    var d = new Date();
    d.setDate(d.getDate() + offsetDays);
    if (typeof hour === 'number') d.setHours(hour, min || 0, 0, 0);
    return d.toISOString();
  }

  function ymdOffset(offsetDays) {
    var d = new Date();
    d.setDate(d.getDate() + offsetDays);
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function buildFacilities() {
    var cat = global.CASIC_ROOMS_CATALOG;
    if (cat && Array.isArray(cat.FACILITIES) && cat.FACILITIES.length) {
      return cat.FACILITIES.map(function (f) {
        return {
          id: f.id,
          code: 'CS-0' + f.hubNumber,
          hubNumber: f.hubNumber,
          name: f.name,
          address: f.address,
          image: f.image,
          description: f.shortDesc,
          operatingHours: '07:00 – 17:00 (Thứ 2 – Thứ 6)',
          status: 'active',
          createdAt: '2026-01-05T08:00:00+07:00',
          updatedAt: '2026-12-01T08:30:00+07:00'
        };
      });
    }
    return [
      { id: 'casic-hub', code: 'CS-01', hubNumber: 1, name: 'CASIC Hub', address: '29 Cách Mạng Tháng Tám, P. Ninh Kiều, TP. Cần Thơ', image: 'image/hubs/01-casic-hub.jpg', description: 'Đầu mối điều phối hệ thống CASIC, không gian họp chuyên đề và tiếp đón đối tác chiến lược.', operatingHours: '07:00 – 17:00 (Thứ 2 – Thứ 6)', status: 'active', createdAt: '2026-01-05T08:00:00+07:00', updatedAt: '2026-12-01T08:30:00+07:00' },
      { id: 'casic-coworking', code: 'CS-02', hubNumber: 2, name: 'CASIC Coworking Space', address: '118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ', image: 'image/hubs/02-casic-coworking.png', description: 'Không gian làm việc chung mở linh hoạt cho startup, nhóm dự án và chuyên gia.', operatingHours: '07:00 – 17:00 (Thứ 2 – Thứ 6)', status: 'active', createdAt: '2026-01-05T08:00:00+07:00', updatedAt: '2026-12-01T08:30:00+07:00' },
      { id: 'casic-services', code: 'CS-03', hubNumber: 3, name: 'CASIC Services Hub', address: '07 Điện Biên Phủ, P. Vị Tân, TP. Cần Thơ', image: 'image/hubs/03-casic-services.png', description: 'Cơ sở đào tạo nâng cao năng lực, tập huấn và tư vấn dịch vụ KH&CN.', operatingHours: '07:00 – 17:00 (Thứ 2 – Thứ 6)', status: 'active', createdAt: '2026-01-05T08:00:00+07:00', updatedAt: '2026-12-01T08:30:00+07:00' },
      { id: 'casic-local', code: 'CS-04', hubNumber: 4, name: 'CASIC Local Hub', address: '217 Trần Bình Trọng, P. Phú Lợi, TP. Cần Thơ', image: 'image/hubs/04-casic-local.png', description: 'Điểm kết nối hệ sinh thái cơ sở hỗ trợ hợp tác xã, OCOP và doanh nghiệp địa phương.', operatingHours: '07:00 – 17:00 (Thứ 2 – Thứ 6)', status: 'active', createdAt: '2026-01-05T08:00:00+07:00', updatedAt: '2026-12-01T08:30:00+07:00' },
      { id: 'casic-complex', code: 'CS-05', hubNumber: 5, name: 'CASIC Complex Hub', address: 'Đường Nguyễn Huệ, P. Vị Tân, TP. Cần Thơ', image: 'image/hubs/05-casic-complex.png', description: 'Khu phức hợp đổi mới sáng tạo quy mô lớn gồm Không gian STEAM/STEM, Chuyển đổi số, Sáng tạo và Hội trường.', operatingHours: '07:00 – 17:00 (Thứ 2 – Thứ 6)', status: 'active', createdAt: '2026-01-05T08:00:00+07:00', updatedAt: '2026-12-01T08:30:00+07:00' }
    ];
  }

  function buildRooms() {
    var cat = global.CASIC_ROOMS_CATALOG;
    if (cat && Array.isArray(cat.ROOMS) && cat.ROOMS.length) {
      return cat.ROOMS.map(function (r, idx) {
        var equips = Array.isArray(r.equipmentList)
          ? r.equipmentList.map(function (e) { return e.label || String(e); })
          : (r.featuredAmenities || []);
        return {
          id: r.id,
          code: 'PH-' + String(idx + 1).padStart(2, '0'),
          name: r.name,
          facilityId: r.facilityId,
          category: r.category || 'Phòng họp',
          capacity: r.maxCap || 20,
          capacityLabel: r.capacityLabel || (r.minCap + ' – ' + r.maxCap + ' người'),
          equipment: equips,
          image: r.coverImage || 'image/hubs/05-casic-complex.png',
          priceInfo: r.priceInfo || 'Liên hệ CASIC để xác nhận chính sách hỗ trợ sử dụng',
          description: r.shortDesc || '',
          status: 'active',
          createdAt: '2026-01-10T08:00:00+07:00',
          updatedAt: '2026-12-05T09:00:00+07:00'
        };
      });
    }
    return [];
  }

  function buildStaff() {
    var src = global.CASIC_STAFF_DATA;
    var list = (src && Array.isArray(src.ORDERED_ALL) && src.ORDERED_ALL.length)
      ? src.ORDERED_ALL
      : (Array.isArray(src) ? src : []);
    if (list.length) {
      return list.map(function (m, idx) {
        return {
          id: 'stf-' + String(m.id || (idx + 1)).padStart(2, '0'),
          stt: m.stt || String(idx + 1).padStart(2, '0'),
          name: m.name || '',
          role: m.role || '',
          group: m.group || 'specialist',
          category: m.category || 'Phòng Chuyên môn',
          tag: m.tag || '',
          img: m.img || 'image/staff/Doi_Ngu_1.jpg',
          degree: m.degree || '',
          exp: m.exp || (src && src.DEFAULT_EXP) || '',
          strength: m.strength || '',
          status: 'active',
          createdAt: '2026-01-10T08:00:00+07:00',
          updatedAt: '2026-12-01T08:00:00+07:00'
        };
      });
    }
    return [
      { id: 'stf-01', stt: '01', name: 'Vũ Minh Hải', role: 'Giám đốc CASIC', group: 'leadership', category: 'Ban Giám đốc', tag: 'Chính sách & Chiến lược', img: 'image/staff/Doi_Ngu_1.jpg', degree: 'Thạc sĩ Khoa học môi trường', exp: 'Hơn 20 năm quản lý nhà nước về KH&CN, ĐMST và CĐS.', strength: 'Quản trị chiến lược, phát triển hệ sinh thái khởi nghiệp.', status: 'active', createdAt: '2026-01-10T08:00:00+07:00', updatedAt: '2026-12-01T08:00:00+07:00' }
    ];
  }

  function createDemoSeed() {
    var facilities = buildFacilities();
    var rooms = buildRooms();
    var staff = buildStaff();

    // 15 USERS (consistent Vietnamese demo identities, first account = public demo usr-casic-001)
    var users = [
      { id: 'usr-casic-001', fullName: 'Nguyễn Văn A', username: 'nguyenvana', email: 'nguyenvana@gmail.com', phone: '0912345678', unit: 'Công ty TNHH NhatMinhGas', status: 'ACTIVE', createdAt: '2026-01-15T08:30:00+07:00', updatedAt: '2026-12-10T09:15:00+07:00' },
      { id: 'usr-casic-002', fullName: 'Trần Thị Minh Thư', username: 'minhthu.agri', email: 'minhthu@mekongagri.vn', phone: '0908112233', unit: 'HTX Nông nghiệp Xanh Cờ Đỏ', status: 'ACTIVE', createdAt: '2026-02-11T09:00:00+07:00', updatedAt: '2026-11-28T14:20:00+07:00' },
      { id: 'usr-casic-003', fullName: 'Lê Hoàng Phúc', username: 'hoangphuc.ai', email: 'phuc.le@ctutech.edu.vn', phone: '0939445566', unit: 'Nhóm nghiên cứu AI – ĐH Cần Thơ', status: 'ACTIVE', createdAt: '2026-03-04T10:15:00+07:00', updatedAt: '2026-12-01T16:10:00+07:00' },
      { id: 'usr-casic-004', fullName: 'Phạm Quốc Khánh', username: 'quockhanh.io', email: 'khanh.pham@deltablock.vn', phone: '0987654321', unit: 'Công ty CP Giải pháp DeltaBlock', status: 'ACTIVE', createdAt: '2026-04-08T13:45:00+07:00', updatedAt: '2026-12-04T11:00:00+07:00' },
      { id: 'usr-casic-005', fullName: 'Võ Ngọc Hân', username: 'ngochan.ocop', email: 'han.vo@ocopcantho.vn', phone: '0918778899', unit: 'Cơ sở Đặc sản OCOP Phong Điền', status: 'ACTIVE', createdAt: '2026-05-19T08:20:00+07:00', updatedAt: '2026-11-30T10:05:00+07:00' },
      { id: 'usr-casic-006', fullName: 'Đặng Thành Đạt', username: 'thanhdat.stem', email: 'dat.dang@stemmekong.edu.vn', phone: '0945123789', unit: 'CLB Robotics & STEM Cần Thơ', status: 'ACTIVE', createdAt: '2026-06-02T14:00:00+07:00', updatedAt: '2026-12-06T09:30:00+07:00' },
      { id: 'usr-casic-007', fullName: 'Huỳnh Mỹ Linh', username: 'mylinh.bio', email: 'linh.huynh@biotekcantho.vn', phone: '0907223344', unit: 'Viện Nghiên cứu Công nghệ Sinh học', status: 'ACTIVE', createdAt: '2026-06-21T09:50:00+07:00', updatedAt: '2026-12-02T15:40:00+07:00' },
      { id: 'usr-casic-008', fullName: 'Bùi Nhật Tân', username: 'nhattan.logi', email: 'tan.bui@mekonglogi.vn', phone: '0919334455', unit: 'Công ty TNHH Logistics Hậu Giang', status: 'ACTIVE', createdAt: '2026-07-14T11:10:00+07:00', updatedAt: '2026-12-07T08:45:00+07:00' },
      { id: 'usr-casic-009', fullName: 'Đỗ Thanh Tú', username: 'thanhtu.edu', email: 'tu.do@namcantho.edu.vn', phone: '0978445566', unit: 'Trường Đại học Nam Cần Thơ', status: 'ACTIVE', createdAt: '2026-08-03T15:30:00+07:00', updatedAt: '2026-11-29T13:15:00+07:00' },
      { id: 'usr-casic-010', fullName: 'Ngô Minh Quân', username: 'minhquan.dev', email: 'quan.ngo@mekongcloud.vn', phone: '0932556677', unit: 'Startup MekongCloud ERP', status: 'ACTIVE', createdAt: '2026-08-27T08:40:00+07:00', updatedAt: '2026-12-09T14:50:00+07:00' },
      { id: 'usr-casic-011', fullName: 'Phan Thị Kim Yến', username: 'kimyen.ip', email: 'yen.phan@herbalmekong.vn', phone: '0909667788', unit: 'Công ty Dược liệu Thiên Nhiên ĐBSCL', status: 'ACTIVE', createdAt: '2026-09-12T10:05:00+07:00', updatedAt: '2026-12-08T11:25:00+07:00' },
      { id: 'usr-casic-012', fullName: 'Lý Gia Bảo', username: 'giabao.drone', email: 'bao.ly@agridrone-ct.vn', phone: '0913778899', unit: 'Nhóm Khởi nghiệp AgriDrone', status: 'ACTIVE', createdAt: '2026-10-05T09:15:00+07:00', updatedAt: '2026-12-10T10:10:00+07:00' },
      { id: 'usr-casic-013', fullName: 'Trương Quỳnh Anh', username: 'quynhanh.media', email: 'anh.truong@canthomedia.vn', phone: '0948889900', unit: 'Hợp tác xã Truyền thông Số Cần Thơ', status: 'ACTIVE', createdAt: '2026-10-18T16:00:00+07:00', updatedAt: '2026-12-11T09:00:00+07:00' },
      { id: 'usr-casic-014', fullName: 'Nguyễn Chí Thiện', username: 'chithien.iot', email: 'thien.nguyen@smartfish.vn', phone: '0983990011', unit: 'Dự án IoT Thủy sản SmartFish', status: 'ACTIVE', createdAt: '2026-11-04T08:10:00+07:00', updatedAt: '2026-12-12T15:30:00+07:00' },
      { id: 'usr-casic-015', fullName: 'Cao Văn Hùng', username: 'vanhung.demo', email: 'hung.cao@oldproject.vn', phone: '0901445522', unit: 'Cơ sở Sản xuất Minh Hùng', status: 'LOCKED', createdAt: '2026-11-12T13:20:00+07:00', updatedAt: '2026-12-01T17:00:00+07:00' }
    ];

    // 12 ROOM BOOKINGS (spanning all 5 facilities, multiple months + upcoming days, varied statuses)
    var roomBookings = [
      { id: 'adm-bk-001', code: 'BK-2026-0001', userId: 'usr-casic-001', customerName: 'Nguyễn Văn A', phone: '0912345678', email: 'nguyenvana@gmail.com', unit: 'Công ty TNHH NhatMinhGas', facilityId: 'casic-coworking', roomId: 'cw-open-coworking', date: ymdOffset(2), startTime: '08:00', endTime: '10:00', attendees: 14, purpose: 'Họp kết nối đối tác & pitching dự án năng lượng sạch', note: 'Cần hỗ trợ màn hình trình chiếu', status: 'pending', adminNote: '', createdAt: isoDaysFromNow(-2, 9, 10), updatedAt: isoDaysFromNow(-2, 9, 10) },
      { id: 'adm-bk-002', code: 'BK-2026-0002', userId: 'usr-casic-006', customerName: 'Đặng Thành Đạt', phone: '0945123789', email: 'dat.dang@stemmekong.edu.vn', unit: 'CLB Robotics & STEM Cần Thơ', facilityId: 'casic-complex', roomId: 'cpx-steam-stem', date: ymdOffset(3), startTime: '08:00', endTime: '11:00', attendees: 22, purpose: 'Workshop trải nghiệm lập trình Robotics UBTECH cho sinh viên', note: 'Đăng ký sử dụng màn hình MAXHUB và bộ kit robotics', status: 'confirmed', adminNote: 'Đã bố trí nhân sự kỹ thuật hỗ trợ phòng STEAM/STEM', createdAt: isoDaysFromNow(-4, 14, 20), updatedAt: isoDaysFromNow(-3, 10, 0) },
      { id: 'adm-bk-003', code: 'BK-2026-0003', userId: 'usr-casic-004', customerName: 'Phạm Quốc Khánh', phone: '0987654321', email: 'khanh.pham@deltablock.vn', unit: 'Công ty CP Giải pháp DeltaBlock', facilityId: 'casic-complex', roomId: 'cpx-chuyen-doi-so', date: ymdOffset(3), startTime: '13:00', endTime: '15:00', attendees: 15, purpose: 'Demo nền tảng truy xuất nguồn gốc nông sản cho doanh nghiệp', note: 'Kết nối họp trực tuyến 2 điểm cầu', status: 'pending', adminNote: '', createdAt: isoDaysFromNow(-1, 15, 40), updatedAt: isoDaysFromNow(-1, 15, 40) },
      { id: 'adm-bk-004', code: 'BK-2026-0004', userId: 'usr-casic-003', customerName: 'Lê Hoàng Phúc', phone: '0939445566', email: 'phuc.le@ctutech.edu.vn', unit: 'Nhóm nghiên cứu AI – ĐH Cần Thơ', facilityId: 'casic-complex', roomId: 'cpx-khong-gian-sang-tao', date: ymdOffset(4), startTime: '09:00', endTime: '11:00', attendees: 18, purpose: 'Design Thinking & Brainstorm sản phẩm AI nông nghiệp', note: 'Sắp xếp 3 cụm bàn lục giác', status: 'confirmed', adminNote: 'Đã xác nhận lịch phòng Không gian Sáng tạo', createdAt: isoDaysFromNow(-5, 11, 0), updatedAt: isoDaysFromNow(-4, 8, 30) },
      { id: 'adm-bk-005', code: 'BK-2026-0005', userId: 'usr-casic-002', customerName: 'Trần Thị Minh Thư', phone: '0908112233', email: 'minhthu@mekongagri.vn', unit: 'HTX Nông nghiệp Xanh Cờ Đỏ', facilityId: 'casic-hub', roomId: 'hub-meeting-dieuphoi', date: ymdOffset(4), startTime: '14:00', endTime: '16:00', attendees: 12, purpose: 'Họp triển khai chương trình thương mại hóa sản phẩm xanh', note: '', status: 'pending', adminNote: '', createdAt: isoDaysFromNow(-1, 10, 25), updatedAt: isoDaysFromNow(-1, 10, 25) },
      { id: 'adm-bk-006', code: 'BK-2026-0006', userId: 'usr-casic-009', customerName: 'Đỗ Thanh Tú', phone: '0978445566', email: 'tu.do@namcantho.edu.vn', unit: 'Trường Đại học Nam Cần Thơ', facilityId: 'casic-services', roomId: 'srv-training-room', date: ymdOffset(5), startTime: '08:00', endTime: '11:00', attendees: 40, purpose: 'Tập huấn kỹ năng viết hồ sơ sở hữu trí tuệ cho sinh viên', note: 'Cần 2 micro không dây và máy chiếu', status: 'confirmed', adminNote: 'Đã chốt phòng đào tạo Services Hub', createdAt: isoDaysFromNow(-6, 9, 0), updatedAt: isoDaysFromNow(-5, 16, 10) },
      { id: 'adm-bk-007', code: 'BK-2026-0007', userId: 'usr-casic-005', customerName: 'Võ Ngọc Hân', phone: '0918778899', email: 'han.vo@ocopcantho.vn', unit: 'Cơ sở Đặc sản OCOP Phong Điền', facilityId: 'casic-local', roomId: 'loc-community-meeting', date: ymdOffset(6), startTime: '09:00', endTime: '11:00', attendees: 14, purpose: 'Kết nối chủ thể OCOP & đối tác bao bì thương hiệu', note: '', status: 'pending', adminNote: '', createdAt: isoDaysFromNow(0, 8, 15), updatedAt: isoDaysFromNow(0, 8, 15) },
      { id: 'adm-bk-008', code: 'BK-2026-0008', userId: 'usr-casic-010', customerName: 'Ngô Minh Quân', phone: '0932556677', email: 'quan.ngo@mekongcloud.vn', unit: 'Startup MekongCloud ERP', facilityId: 'casic-coworking', roomId: 'cw-meeting-startup', date: ymdOffset(5), startTime: '14:00', endTime: '16:00', attendees: 8, purpose: 'Cố vấn mô hình kinh doanh SaaS & chuẩn bị gọi vốn Seed', note: '', status: 'confirmed', adminNote: 'Xác nhận sử dụng Phòng họp Startup', createdAt: isoDaysFromNow(-3, 13, 20), updatedAt: isoDaysFromNow(-2, 11, 5) },
      { id: 'adm-bk-009', code: 'BK-2026-0009', userId: 'usr-casic-007', customerName: 'Huỳnh Mỹ Linh', phone: '0907223344', email: 'linh.huynh@biotekcantho.vn', unit: 'Viện Nghiên cứu Công nghệ Sinh học', facilityId: 'casic-hub', roomId: 'hub-seminar-chuyende', date: ymdOffset(8), startTime: '08:00', endTime: '11:00', attendees: 45, purpose: 'Tọa đàm ứng dụng chế phẩm sinh học trong nông nghiệp bền vững', note: 'Có khách mời từ 3 tỉnh ĐBSCL', status: 'confirmed', adminNote: 'Đã xác nhận hội trường tầng 2', createdAt: isoDaysFromNow(-7, 10, 0), updatedAt: isoDaysFromNow(-6, 15, 0) },
      { id: 'adm-bk-010', code: 'BK-2026-0010', userId: 'usr-casic-012', customerName: 'Lý Gia Bảo', phone: '0913778899', email: 'bao.ly@agridrone-ct.vn', unit: 'Nhóm Khởi nghiệp AgriDrone', facilityId: 'casic-complex', roomId: 'cpx-event-hall', date: '2026-10-18', startTime: '08:00', endTime: '11:00', attendees: 110, purpose: 'Trình diễn thiết bị bay nông nghiệp thông minh ĐBSCL', note: '', status: 'completed', adminNote: 'Đã hoàn thành tốt đẹp', createdAt: '2026-10-08T09:00:00+07:00', updatedAt: '2026-10-18T12:00:00+07:00' },
      { id: 'adm-bk-011', code: 'BK-2026-0011', userId: 'usr-casic-011', customerName: 'Phan Thị Kim Yến', phone: '0909667788', email: 'yen.phan@herbalmekong.vn', unit: 'Công ty Dược liệu Thiên Nhiên ĐBSCL', facilityId: 'casic-services', roomId: 'srv-consult-meeting', date: '2026-09-22', startTime: '14:00', endTime: '16:00', attendees: 10, purpose: 'Rà soát hồ sơ bảo hộ nhãn hiệu độc quyền', note: '', status: 'completed', adminNote: 'Đã hoàn thành phiên họp', createdAt: '2026-09-14T10:30:00+07:00', updatedAt: '2026-09-22T16:30:00+07:00' },
      { id: 'adm-bk-012', code: 'BK-2026-0012', userId: 'usr-casic-014', customerName: 'Nguyễn Chí Thiện', phone: '0983990011', email: 'thien.nguyen@smartfish.vn', unit: 'Dự án IoT Thủy sản SmartFish', facilityId: 'casic-local', roomId: 'loc-coworking-zone', date: '2026-11-12', startTime: '13:00', endTime: '15:00', attendees: 16, purpose: 'Họp nhóm thử nghiệm cảm biến môi trường nước', note: '', status: 'rejected', adminNote: 'Trùng lịch bảo trì hệ thống điện tại Local Hub ngày 12/11', createdAt: '2026-11-05T14:00:00+07:00', updatedAt: '2026-11-06T09:15:00+07:00' }
    ];

    // 4 RESCHEDULE REQUESTS (linked directly to real roomBookings)
    var rescheduleRequests = [
      { id: 'chg-adm-001', code: 'DL-2026-001', bookingId: 'adm-bk-002', bookingCode: 'BK-2026-0002', userId: 'usr-casic-006', requesterName: 'Đặng Thành Đạt', facilityId: 'casic-complex', roomId: 'cpx-steam-stem', originalDate: ymdOffset(3), originalStartTime: '08:00', originalEndTime: '11:00', proposedDate: ymdOffset(6), proposedStartTime: '13:00', proposedEndTime: '16:00', reason: 'Điều chỉnh theo lịch học chính khóa của nhóm sinh viên ngành Tự động hóa.', status: 'PENDING_CHANGE', adminNote: '', requestedAt: isoDaysFromNow(-1, 16, 15), updatedAt: isoDaysFromNow(-1, 16, 15) },
      { id: 'chg-adm-002', code: 'DL-2026-002', bookingId: 'adm-bk-004', bookingCode: 'BK-2026-0004', userId: 'usr-casic-003', requesterName: 'Lê Hoàng Phúc', facilityId: 'casic-complex', roomId: 'cpx-khong-gian-sang-tao', originalDate: ymdOffset(4), originalStartTime: '09:00', originalEndTime: '11:00', proposedDate: ymdOffset(5), proposedStartTime: '14:00', proposedEndTime: '16:00', reason: 'Chuyên gia cố vấn từ TP.HCM di chuyển xuống Cần Thơ vào buổi chiều.', status: 'PENDING_CHANGE', adminNote: '', requestedAt: isoDaysFromNow(0, 9, 45), updatedAt: isoDaysFromNow(0, 9, 45) },
      { id: 'chg-adm-003', code: 'DL-2026-003', bookingId: 'adm-bk-008', bookingCode: 'BK-2026-0008', userId: 'usr-casic-010', requesterName: 'Ngô Minh Quân', facilityId: 'casic-coworking', roomId: 'cw-meeting-startup', originalDate: ymdOffset(4), originalStartTime: '10:00', originalEndTime: '11:00', proposedDate: ymdOffset(5), proposedStartTime: '14:00', proposedEndTime: '16:00', reason: 'Mở rộng thời lượng lên 2 giờ để trình bày đầy đủ mô hình tài chính.', status: 'APPROVED_CHANGE', adminNote: 'Phòng họp Startup còn trống khung 14:00 – 16:00, đã phê duyệt đổi lịch.', requestedAt: isoDaysFromNow(-3, 15, 0), updatedAt: isoDaysFromNow(-2, 11, 5) },
      { id: 'chg-adm-004', code: 'DL-2026-004', bookingId: 'adm-bk-006', bookingCode: 'BK-2026-0006', userId: 'usr-casic-009', requesterName: 'Đỗ Thanh Tú', facilityId: 'casic-services', roomId: 'srv-training-room', originalDate: ymdOffset(5), originalStartTime: '08:00', originalEndTime: '11:00', proposedDate: ymdOffset(5), proposedStartTime: '13:00', proposedEndTime: '16:00', reason: 'Đề xuất chuyển sang buổi chiều để thuận tiện cho giảng viên.', status: 'REJECTED_CHANGE', adminNote: 'Buổi chiều đã có lịch tập huấn nội bộ Sở KH&CN, giữ nguyên lịch sáng.', requestedAt: isoDaysFromNow(-4, 11, 20), updatedAt: isoDaysFromNow(-3, 14, 10) }
    ];

    // 3 CANCELLATION RECORDS
    var cancelRequests = [
      { id: 'can-adm-001', code: 'HL-2026-001', bookingCode: 'BK-2026-0091', userId: 'usr-casic-008', customerName: 'Bùi Nhật Tân', phone: '0919334455', facilityId: 'casic-hub', roomId: 'hub-meeting-dieuphoi', date: ymdOffset(2), startTime: '14:00', endTime: '16:00', reason: 'Đoàn đối tác logistics hoãn lịch công tác tại Cần Thơ sang tuần sau.', status: 'pending', adminNote: '', requestedAt: isoDaysFromNow(0, 10, 20), updatedAt: isoDaysFromNow(0, 10, 20) },
      { id: 'can-adm-002', code: 'HL-2026-002', bookingCode: 'BK-2026-0084', userId: 'usr-casic-013', customerName: 'Trương Quỳnh Anh', phone: '0948889900', facilityId: 'casic-coworking', roomId: 'cw-solo-desk', date: '2026-11-20', startTime: '08:00', endTime: '11:00', reason: 'Chuyển sang làm việc trực tuyến do thời tiết xấu.', status: 'confirmed', adminNote: 'Đã xác nhận hủy và giải phóng chỗ ngồi Coworking Space.', requestedAt: '2026-11-19T14:00:00+07:00', updatedAt: '2026-11-19T15:10:00+07:00' },
      { id: 'can-adm-003', code: 'HL-2026-003', bookingCode: 'BK-2026-0077', userId: 'usr-casic-014', customerName: 'Nguyễn Chí Thiện', phone: '0983990011', facilityId: 'casic-complex', roomId: 'cpx-training-lab', date: '2026-10-29', startTime: '13:00', endTime: '16:00', reason: 'Thay đổi địa điểm khảo sát thực tế tại ao nuôi.', status: 'confirmed', adminNote: 'Đã duyệt hủy lịch trước hạn 24 giờ.', requestedAt: '2026-10-28T09:30:00+07:00', updatedAt: '2026-10-28T10:15:00+07:00' }
    ];

    // 8 CONSULTING REQUESTS (all 6 required categories)
    var consultings = [
      { id: 'con-001', code: 'TV-2026-001', userId: 'usr-casic-001', customerName: 'Nguyễn Văn A', phone: '0912345678', email: 'nguyenvana@gmail.com', unit: 'Công ty TNHH NhatMinhGas', type: 'Tư vấn khởi nghiệp', mode: 'Trực tiếp tại CASIC', facilityId: 'casic-hub', date: ymdOffset(2), timeSlot: '09:30 – 11:00', advisor: 'Lê Nguyễn Trung Khanh', content: 'Hoàn thiện mô hình kinh doanh năng lượng sạch và lộ trình tham gia chương trình ươm tạo CASIC.', result: '', status: 'pending', history: [{ at: isoDaysFromNow(-1, 9, 0), text: 'Khách hàng gửi yêu cầu tư vấn khởi nghiệp.' }], createdAt: isoDaysFromNow(-1, 9, 0), updatedAt: isoDaysFromNow(-1, 9, 0) },
      { id: 'con-002', code: 'TV-2026-002', userId: 'usr-casic-010', customerName: 'Ngô Minh Quân', phone: '0932556677', email: 'quan.ngo@mekongcloud.vn', unit: 'Startup MekongCloud ERP', type: 'Kết nối đầu tư', mode: 'Trực tuyến (Google Meet)', facilityId: '', date: ymdOffset(3), timeSlot: '13:30 – 15:00', advisor: 'Huỳnh Tấn Vụ', content: 'Chuẩn bị pitch deck gọi vốn vòng Seed và kết nối quỹ đầu tư mạo hiểm vùng ĐBSCL.', result: 'Đã kết nối lịch gặp đại diện 2 quỹ đầu tư đối tác.', status: 'confirmed', history: [{ at: isoDaysFromNow(-4, 10, 0), text: 'Tiếp nhận yêu cầu kết nối đầu tư.' }, { at: isoDaysFromNow(-3, 14, 30), text: 'Phân công Phó Giám đốc Huỳnh Tấn Vụ và xác nhận lịch.' }], createdAt: isoDaysFromNow(-4, 10, 0), updatedAt: isoDaysFromNow(-3, 14, 30) },
      { id: 'con-003', code: 'TV-2026-003', userId: 'usr-casic-004', customerName: 'Phạm Quốc Khánh', phone: '0987654321', email: 'khanh.pham@deltablock.vn', unit: 'Công ty CP Giải pháp DeltaBlock', type: 'Hỗ trợ công nghệ', mode: 'Trực tiếp tại CASIC', facilityId: 'casic-complex', date: ymdOffset(4), timeSlot: '08:00 – 09:30', advisor: 'Nguyễn Thanh Điền', content: 'Tư vấn kiến trúc an toàn thông tin và triển khai hệ thống truy xuất nguồn gốc chuỗi khối.', result: '', status: 'pending', history: [{ at: isoDaysFromNow(-1, 14, 15), text: 'Tiếp nhận yêu cầu hỗ trợ công nghệ.' }], createdAt: isoDaysFromNow(-1, 14, 15), updatedAt: isoDaysFromNow(-1, 14, 15) },
      { id: 'con-004', code: 'TV-2026-004', userId: 'usr-casic-002', customerName: 'Trần Thị Minh Thư', phone: '0908112233', email: 'minhthu@mekongagri.vn', unit: 'HTX Nông nghiệp Xanh Cờ Đỏ', type: 'Tư vấn đổi mới sáng tạo', mode: 'Trực tiếp tại CASIC', facilityId: 'casic-services', date: ymdOffset(5), timeSlot: '15:00 – 16:30', advisor: 'Vũ Minh Hải', content: 'Tư vấn đổi mới quy trình chế biến sâu nông sản và tiếp cận nhiệm vụ KH&CN cấp thành phố.', result: 'Đã đề xuất khung giờ chiều Thứ Năm để phù hợp lịch chuyên gia.', status: 'proposed', history: [{ at: isoDaysFromNow(-3, 8, 45), text: 'Tiếp nhận yêu cầu tư vấn ĐMST.' }, { at: isoDaysFromNow(-2, 11, 20), text: 'Admin đề xuất dời khung giờ sang 15:00 – 16:30.' }], createdAt: isoDaysFromNow(-3, 8, 45), updatedAt: isoDaysFromNow(-2, 11, 20) },
      { id: 'con-005', code: 'TV-2026-005', userId: 'usr-casic-011', customerName: 'Phan Thị Kim Yến', phone: '0909667788', email: 'yen.phan@herbalmekong.vn', unit: 'Công ty Dược liệu Thiên Nhiên ĐBSCL', type: 'Tư vấn sở hữu trí tuệ', mode: 'Trực tiếp tại CASIC', facilityId: 'casic-services', date: '2026-11-18', timeSlot: '09:30 – 11:00', advisor: 'Lê Thị Ngọc Hương', content: 'Tư vấn đăng ký bảo hộ nhãn hiệu độc quyền và kiểu dáng bao bì dòng trà thảo dược.', result: 'Đã hoàn thiện bộ hồ sơ nộp Cục Sở hữu trí tuệ.', status: 'completed', history: [{ at: '2026-11-10T09:00:00+07:00', text: 'Gửi yêu cầu tư vấn SHTT.' }, { at: '2026-11-18T11:30:00+07:00', text: 'Hoàn tất buổi tư vấn và bàn giao hướng dẫn hồ sơ.' }], createdAt: '2026-11-10T09:00:00+07:00', updatedAt: '2026-11-18T11:30:00+07:00' },
      { id: 'con-006', code: 'TV-2026-006', userId: 'usr-casic-007', customerName: 'Huỳnh Mỹ Linh', phone: '0907223344', email: 'linh.huynh@biotekcantho.vn', unit: 'Viện Nghiên cứu Công nghệ Sinh học', type: 'Kết nối chuyên gia', mode: 'Trực tuyến (Google Meet)', facilityId: '', date: ymdOffset(6), timeSlot: '08:00 – 09:30', advisor: 'Vũ Minh Hải', content: 'Kết nối chuyên gia quốc tế về thương mại hóa sáng chế sinh học nông nghiệp.', result: '', status: 'confirmed', history: [{ at: isoDaysFromNow(-5, 13, 0), text: 'Tiếp nhận yêu cầu kết nối chuyên gia.' }, { at: isoDaysFromNow(-4, 15, 0), text: 'Xác nhận lịch họp trực tuyến.' }], createdAt: isoDaysFromNow(-5, 13, 0), updatedAt: isoDaysFromNow(-4, 15, 0) },
      { id: 'con-007', code: 'TV-2026-007', userId: 'usr-casic-005', customerName: 'Võ Ngọc Hân', phone: '0918778899', email: 'han.vo@ocopcantho.vn', unit: 'Cơ sở Đặc sản OCOP Phong Điền', type: 'Tư vấn sở hữu trí tuệ', mode: 'Trực tiếp tại CASIC', facilityId: 'casic-local', date: '2026-10-14', timeSlot: '13:30 – 15:00', advisor: 'Lê Thị Ngọc Hương', content: 'Tư vấn nhãn hiệu tập thể cho đặc sản nông sản Phong Điền.', result: 'Đã khảo sát hồ sơ và hướng dẫn tra cứu trùng lặp nhãn hiệu.', status: 'completed', history: [{ at: '2026-10-08T08:30:00+07:00', text: 'Gửi yêu cầu tư vấn.' }, { at: '2026-10-14T15:30:00+07:00', text: 'Cập nhật kết quả tư vấn hoàn thành.' }], createdAt: '2026-10-08T08:30:00+07:00', updatedAt: '2026-10-14T15:30:00+07:00' },
      { id: 'con-008', code: 'TV-2026-008', userId: 'usr-casic-015', customerName: 'Cao Văn Hùng', phone: '0901445522', email: 'hung.cao@oldproject.vn', unit: 'Cơ sở Sản xuất Minh Hùng', type: 'Kết nối đầu tư', mode: 'Trực tiếp tại CASIC', facilityId: 'casic-hub', date: '2026-09-10', timeSlot: '15:00 – 16:30', advisor: 'Huỳnh Tấn Vụ', content: 'Đề xuất kêu gọi tài trợ thiết bị sản xuất.', result: 'Hồ sơ chưa đủ thông tin dự án đổi mới sáng tạo theo tiêu chí.', status: 'rejected', history: [{ at: '2026-09-05T10:00:00+07:00', text: 'Tiếp nhận yêu cầu.' }, { at: '2026-09-07T16:00:00+07:00', text: 'Từ chối kèm hướng dẫn bổ sung hồ sơ.' }], createdAt: '2026-09-05T10:00:00+07:00', updatedAt: '2026-09-07T16:00:00+07:00' }
    ];

    // 6 EVENTS (synced from official http://casic.vn/ December 2026 announcements)
    var events = [
      { id: 'evt-001', code: 'SK-2026-01', slug: 'castid-2026-khat-vong-tay-do', title: 'Tuần lễ KH&CN, Đổi mới sáng tạo và Chuyển đổi số TP. Cần Thơ 2026 (CASTID 2026) – “Khát vọng Tây Đô”', category: 'Tuần lễ KH&CN · Sự kiện lớn', date: '2026-12-22', endDate: '2026-12-26', time: '08:00 – 17:30', timeRange: '08:00 – 17:30', location: '04 điểm cầu TP. Cần Thơ (KS Mường Thanh · ĐH Cần Thơ · ĐH Y Dược · CASIC Complex Hub)', capacity: 1000, image: 'image/events/featured/f03-castid-01.png', description: 'Theo Kế hoạch số 564/KH-UBND của UBND TP. Cần Thơ, CASTID 2026 diễn ra từ 22–26/12/2026 quy tụ 200 gian hàng thực – ảo, hơn 1.000 giải pháp công nghệ chiến lược, 15.000–20.000 lượt khách và Lễ ra mắt CASIC Complex Hub.', isFeatured: true, status: 'upcoming', createdAt: '2026-12-04T08:00:00+07:00', updatedAt: '2026-12-11T16:29:00+07:00' },
      { id: 'evt-002', code: 'SK-2026-02', slug: 'trien-lam-castid-2026-cup-cong-nghe', title: 'Triển lãm 200 Gian hàng Thực – Ảo & Bình chọn Cúp Công nghệ CASTID 2026', category: 'Triển lãm · Pitching', date: '2026-12-22', endDate: '2026-12-23', time: '08:30 – 17:30', timeRange: '08:30 – 17:30', location: 'Khách sạn Mường Thanh Luxury Cần Thơ — Khu E1, P. Cái Khế', capacity: 500, image: 'image/events/featured/castid-01-01.jpg', description: '150 gian trưng bày thực & 50 gian ảo QR 24/7 với 08 phân khu chuyên đề (Drone Arena, Không gian CASIC 360 VR, AI, Bán dẫn, OCOP), Business Matching và Top 10 Pitching CASTID Technology Cup 2026.', isFeatured: true, status: 'upcoming', createdAt: '2026-12-04T09:00:00+07:00', updatedAt: '2026-12-11T16:29:00+07:00' },
      { id: 'evt-003', code: 'SK-2026-03', slug: 'chuoi-hoi-thao-dien-dan-castid-2026', title: 'Chuỗi Hội thảo Khoa học & Diễn đàn CASTID 2026: Kinh tế lượng tử QIN, HealthTech & Nông nghiệp xanh', category: 'Hội thảo · Diễn đàn quốc tế', date: '2026-12-23', endDate: '2026-12-25', time: '08:00 – 17:00', timeRange: '08:00 – 17:00', location: 'ĐH Cần Thơ · Trường ĐH Y Dược Cần Thơ · CASIC Complex Hub', capacity: 300, image: 'image/events/featured/castid-01-01.jpg', description: 'Chuỗi 07 hội thảo chuyên đề trọng tâm: Kinh tế lượng tử & Ra mắt Mạng lưới QIN, Kinh tế sáng tạo, Sáng kiến thành phố ĐMST 2026, HealthTech, Green Field Connect và Diễn đàn Kết nối công nghệ Việt Nam – Trung Quốc.', isFeatured: true, status: 'upcoming', createdAt: '2026-12-04T10:00:00+07:00', updatedAt: '2026-12-11T16:29:00+07:00' },
      { id: 'evt-004', code: 'SK-2026-04', slug: 'cham-cong-nghe-mo-tuong-lai-castid-2026', title: 'Chương trình Trải nghiệm “Chạm công nghệ – Mở tương lai” (STEM/STEAM · AI Hiện thân · VR)', category: 'Trải nghiệm STEM · AI · VR', date: '2026-12-24', endDate: '2026-12-26', time: '08:00 – 16:30', timeRange: '08:00 – 16:30', location: 'Đại học Cần Thơ & CASIC Complex Hub, TP. Cần Thơ', capacity: 400, image: 'image/events/featured/ra_mat_01.jpg', description: 'Đưa đón đoàn học sinh Tiểu học – THPT và sinh viên trải nghiệm robot thông minh, AI hiện thân, kính VR, Không gian STEM/STEAM tại CASIC Complex Hub và phòng thí nghiệm ĐH Cần Thơ.', isFeatured: true, status: 'upcoming', createdAt: '2026-12-04T11:00:00+07:00', updatedAt: '2026-12-11T16:29:00+07:00' },
      { id: 'evt-005', code: 'SK-2026-05', slug: 'ra-mat-2-khong-gian-trung-bay-casic-complex-hub', title: 'Hội thảo “Chạm công nghệ – Kết nối tương lai” & Ra mắt 2 không gian trưng bày tại CASIC Complex Hub', category: 'Hội thảo · Ra mắt không gian', date: '2026-12-04', endDate: '2026-12-04', time: '08:00 – 11:30', timeRange: '08:00 – 11:30', location: 'CASIC Complex Hub — Đường Nguyễn Huệ, P. Vị Tân', capacity: 170, image: 'image/events/featured/ra_mat_01.jpg', description: 'Hơn 170 đại biểu tham dự Lễ ra mắt Không gian chuyển đổi số trong giáo dục và Không gian trưng bày STEM/STEAM hợp tác cùng Gia Minh, MAXHUB, Festo, UBTECH, GiGo.', isFeatured: false, status: 'ended', createdAt: '2026-12-01T08:00:00+07:00', updatedAt: '2026-12-04T15:00:00+07:00' },
      { id: 'evt-006', code: 'SK-2026-06', slug: 'mekong-innotech-2026', title: 'Mekong Innotech 2026: Không gian hội tụ công nghệ sáng tạo tại Cần Thơ', category: 'Triển lãm · Sự kiện', date: '2026-11-22', endDate: '2026-11-25', time: '08:00 – 17:30', timeRange: '08:00 – 17:30', location: 'Công viên Sông Hậu, P. Cái Khế, TP. Cần Thơ', capacity: 500, image: 'image/news/articles/f1.png', description: 'Không gian trưng bày và trình diễn công nghệ vùng ĐBSCL quy tụ khoảng 50 đơn vị AI hiện thân, nông nghiệp xanh và chuyển đổi số.', isFeatured: false, status: 'ended', createdAt: '2026-11-11T08:00:00+07:00', updatedAt: '2026-11-25T17:30:00+07:00' }
    ];

    // 25 EVENT REGISTRATIONS (linked by userId to the 15 users & eventId to the 6 events)
    var regSpecs = [
      ['usr-casic-001', 'evt-001', 'confirmed', 'not_checked_in', -6],
      ['usr-casic-001', 'evt-003', 'confirmed', 'checked_in', -4],
      ['usr-casic-001', 'evt-005', 'confirmed', 'checked_in', -35],
      ['usr-casic-002', 'evt-001', 'confirmed', 'not_checked_in', -5],
      ['usr-casic-002', 'evt-005', 'confirmed', 'checked_in', -32],
      ['usr-casic-003', 'evt-001', 'confirmed', 'not_checked_in', -5],
      ['usr-casic-003', 'evt-002', 'pending', 'not_checked_in', -2],
      ['usr-casic-003', 'evt-004', 'confirmed', 'not_checked_in', -3],
      ['usr-casic-004', 'evt-001', 'confirmed', 'not_checked_in', -4],
      ['usr-casic-004', 'evt-002', 'confirmed', 'not_checked_in', -3],
      ['usr-casic-004', 'evt-003', 'confirmed', 'checked_in', -2],
      ['usr-casic-005', 'evt-005', 'confirmed', 'checked_in', -30],
      ['usr-casic-005', 'evt-001', 'pending', 'not_checked_in', -1],
      ['usr-casic-006', 'evt-004', 'confirmed', 'not_checked_in', -4],
      ['usr-casic-006', 'evt-002', 'confirmed', 'not_checked_in', -2],
      ['usr-casic-007', 'evt-001', 'confirmed', 'not_checked_in', -6],
      ['usr-casic-007', 'evt-006', 'confirmed', 'checked_in', -55],
      ['usr-casic-008', 'evt-003', 'pending', 'not_checked_in', -1],
      ['usr-casic-009', 'evt-004', 'confirmed', 'not_checked_in', -5],
      ['usr-casic-009', 'evt-006', 'confirmed', 'checked_in', -54],
      ['usr-casic-010', 'evt-002', 'confirmed', 'not_checked_in', -3],
      ['usr-casic-010', 'evt-003', 'confirmed', 'checked_in', -2],
      ['usr-casic-011', 'evt-005', 'confirmed', 'checked_in', -33],
      ['usr-casic-012', 'evt-001', 'canceled', 'not_checked_in', -7],
      ['usr-casic-013', 'evt-004', 'pending', 'not_checked_in', 0]
    ];

    var userMap = {};
    users.forEach(function (u) { userMap[u.id] = u; });
    var eventMap = {};
    events.forEach(function (e) { eventMap[e.id] = e; });

    var eventRegistrations = regSpecs.map(function (sp, idx) {
      var u = userMap[sp[0]];
      var ev = eventMap[sp[1]];
      return {
        id: 'reg-adm-' + String(idx + 1).padStart(3, '0'),
        code: 'EV-2026-' + String(idx + 1).padStart(4, '0'),
        userId: u.id,
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        unit: u.unit,
        eventId: ev.id,
        eventTitle: ev.title,
        registeredAt: isoDaysFromNow(sp[4], 9 + (idx % 7), (idx * 7) % 60),
        status: sp[2],           // pending | confirmed | canceled
        attendance: sp[3],       // checked_in | not_checked_in
        updatedAt: isoDaysFromNow(sp[4], 11, 0)
      };
    });

    // 10 NEWS ARTICLES (CMS — topped with latest verified http://casic.vn/ December 2026 news)
    var articles = [
      { id: 'art-01', slug: 'khat-vong-tay-do-cat-canh-castid-2026', title: '“Khát vọng Tây Đô” cất cánh: Cần Thơ kiến tạo tâm điểm công nghệ và đổi mới sáng tạo lớn nhất Đồng bằng sông Cửu Long', category: 'Sự kiện', image: 'image/news/featured/f03-castid-01.png', content: 'Từ ngày 22 đến 26/12/2026, TP. Cần Thơ tổ chức Tuần lễ KH&CN, Đổi mới sáng tạo và Chuyển đổi số năm 2026 (CASTID 2026) với chủ đề “Khát vọng Tây Đô”, quy tụ 200 gian hàng thực – ảo, hơn 1.000 giải pháp công nghệ chiến lược và Lễ ra mắt CASIC Complex Hub.', author: 'Sở KH&CN TP. Cần Thơ', publishedAt: '2026-12-11', status: 'published', featured: true, updatedAt: '2026-12-11T16:29:00+07:00' },
      { id: 'art-02', slug: 'ke-hoach-564-to-chuc-tuan-le-castid-2026', title: 'Thành phố Cần Thơ tổ chức Tuần lễ Khoa học công nghệ, Đổi mới sáng tạo và Chuyển đổi số năm 2026 với chủ đề “Khát vọng Tây Đô”', category: 'Sự kiện', image: 'image/news/featured/castid-01-01.jpg', content: 'Ngày 04/12/2026, UBND TP. Cần Thơ ban hành Kế hoạch số 564/KH-UBND tổ chức CASTID 2026 từ 22–26/12/2026 tại 04 điểm cầu trọng điểm với quy mô 200 gian hàng, hơn 1.000 sản phẩm công nghệ và 15.000 – 20.000 lượt khách.', author: 'Lê Tuyến — CASIC', publishedAt: '2026-12-04', status: 'published', featured: true, updatedAt: '2026-12-04T14:00:00+07:00' },
      { id: 'art-03', slug: 'ra-mat-2-khong-gian-trung-bay-casic-complex-hub', title: 'Ra mắt 2 không gian trưng bày tại Khu phức hợp Khởi nghiệp và Đổi mới sáng tạo', category: 'Tin tức CASIC', image: 'image/news/featured/ra_mat_01.jpg', content: 'Sáng 04/12/2026, trong khuôn khổ Hội thảo khoa học “Chạm công nghệ – Kết nối tương lai” với hơn 170 đại biểu, CASIC chính thức ra mắt Không gian chuyển đổi số trong giáo dục và Không gian trưng bày STEM/STEAM tại CASIC Complex Hub.', author: 'Ban Biên tập CASIC', publishedAt: '2026-12-04', status: 'published', featured: true, updatedAt: '2026-12-04T11:30:00+07:00' },
      { id: 'art-04', title: 'Tech Showcase đưa công nghệ từ phòng thí nghiệm đến doanh nghiệp', category: 'Sự kiện', image: 'image/news/featured/f5-10.jpg', content: 'Chương trình Tech Showcase tại Công viên Sông Hậu quy tụ 15 đơn vị trình diễn trực tiếp các giải pháp công nghệ mới vùng ĐBSCL.', author: 'Ban Biên tập CASIC', publishedAt: '2026-11-23', status: 'published', updatedAt: '2026-11-23T10:00:00+07:00' },
      { id: 'art-05', title: 'AI hiện thân “đổ bộ” Mekong Innotech 2026 bên bờ sông Hậu', category: 'Công nghệ và đổi mới sáng tạo', image: 'image/news/featured/f3-1.jpg', content: 'Trình diễn robot AI hiện thân thu hút đông đảo sinh viên, nhà nghiên cứu và doanh nghiệp tham quan trải nghiệm.', author: 'Phòng Truyền thông CASIC', publishedAt: '2026-11-22', status: 'published', updatedAt: '2026-11-22T14:20:00+07:00' },
      { id: 'art-06', title: 'Ký kết hợp tác chiến lược phát triển hệ sinh thái khởi nghiệp vùng ĐBSCL', category: 'Hợp tác và phát triển', image: 'image/news/articles/sk170726-kyket1.jpg', content: 'CASIC và các trường đại học, tập đoàn công nghệ ký kết biên bản hợp tác giai đoạn 2026 – 2030.', author: 'Ban Biên tập CASIC', publishedAt: '2026-10-28', status: 'published', updatedAt: '2026-10-28T11:00:00+07:00' },
      { id: 'art-07', title: 'Hội nghị chuyên đề xây dựng mô hình Trung tâm Đổi mới sáng tạo TP. Cần Thơ', category: 'Tin tức CASIC', image: 'image/news/articles/ht-10-06-2026-mo-hinh-tt-dmst-tpct-2.jpg', content: 'Các chuyên gia và lãnh đạo Sở KH&CN thảo luận cơ chế vận hành hệ thống 05 cơ sở CASIC.', author: 'Ban Biên tập CASIC', publishedAt: '2026-09-25', status: 'published', updatedAt: '2026-09-25T10:30:00+07:00' },
      { id: 'art-08', title: 'CASIC Coworking Space – điểm hẹn mới của cộng đồng startup Cần Thơ', category: 'Hoạt động', image: 'image/news/articles/casic-co-working-space.jpg', content: 'Không gian làm việc chung mở tại 118/3 Trần Phú đồng hành cùng hàng chục dự án khởi nghiệp trẻ.', author: 'Lê Nguyễn Trung Khanh', publishedAt: '2026-09-10', status: 'published', updatedAt: '2026-09-10T09:00:00+07:00' },
      { id: 'art-09', title: 'Chuẩn bị khởi động chương trình ươm tạo khởi nghiệp công nghệ xanh 2027', category: 'Tin tức CASIC', image: 'image/hubs/05-casic-complex.png', content: 'Dự thảo kế hoạch tuyển chọn 20 nhóm dự án nông nghiệp tuần hoàn và công nghệ thích ứng biến đổi khí hậu.', author: 'Phòng Đổi mới sáng tạo', publishedAt: '2026-12-11', status: 'draft', updatedAt: '2026-12-11T16:40:00+07:00' },
      { id: 'art-10', title: 'Thông báo mời tham gia triển lãm sản phẩm khoa học công nghệ đầu năm 2027', category: 'Sự kiện', image: 'image/news/articles/f4-2.jpg', content: 'Mời viện nghiên cứu, trường đại học và doanh nghiệp đăng ký gian hàng trưng bày công nghệ.', author: 'Ban Biên tập CASIC', publishedAt: '2026-12-12', status: 'draft', updatedAt: '2026-12-12T11:20:00+07:00' }
    ];

    // 08 SOLUTIONS (Synced 1-to-1 with public CASIC 08 official solutions)
    var solutions = [
      { id: 'sol-01', code: 'GP-01', slug: 'tai-san-tri-tue', category: 'Sở hữu trí tuệ', title: 'Tư vấn và phát triển tài sản trí tuệ', image: 'image/solutions/01-tai-san-tri-tue.jpg', content: 'Tư vấn đăng ký nhãn hiệu, kiểu dáng công nghiệp, sáng chế/giải pháp hữu ích, bản quyền tác giả và quản trị danh mục tài sản trí tuệ.', status: 'published', updatedAt: '2026-11-20T09:00:00+07:00' },
      { id: 'sol-02', code: 'GP-02', slug: 'thiet-ke-nhan-dien-thuong-hieu', category: 'Thiết kế & Thương hiệu', title: 'Thiết kế đồ họa và nhận diện thương hiệu', image: 'image/solutions/02-thiet-ke-thuong-hieu.jpg', content: 'Xây dựng bộ nhận diện thương hiệu, bao bì sản phẩm, thiết kế website UI/UX và phần mềm quản lý theo yêu cầu.', status: 'published', updatedAt: '2026-11-20T09:00:00+07:00' },
      { id: 'sol-03', code: 'GP-03', slug: 'truyen-thong-da-phuong-tien', category: 'Truyền thông & Nội dung số', title: 'Truyền thông đa phương tiện', image: 'image/solutions/03-truyen-thong-da-phuong-tien.jpg', content: 'Sản xuất video giới thiệu doanh nghiệp, hình ảnh truyền thông, infographic, podcast và chiến dịch quảng bá sản phẩm KH&CN.', status: 'published', updatedAt: '2026-11-20T09:00:00+07:00' },
      { id: 'sol-04', code: 'GP-04', slug: 'chuyen-doi-so-phan-mem', category: 'Chuyển đổi số & Số hóa', title: 'Chuyển đổi số và giải pháp phần mềm', image: 'image/solutions/04-chuyen-doi-so-phan-mem.jpg', content: 'Chỉnh lý, số hóa tài liệu, xây dựng cơ sở dữ liệu điện tử và giải pháp chuyển đổi số cho cơ quan, doanh nghiệp.', status: 'published', updatedAt: '2026-11-20T09:00:00+07:00' },
      { id: 'sol-05', code: 'GP-05', slug: 'dao-tao-nang-cao-nang-luc', category: 'Đào tạo & Bồi dưỡng', title: 'Đào tạo nâng cao năng lực doanh nghiệp', image: 'image/solutions/05-dao-tao-nang-luc.jpg', content: 'Các khóa tập huấn chuyên sâu về đổi mới sáng tạo, sở hữu trí tuệ, chuyển đổi số và quản trị khởi nghiệp.', status: 'published', updatedAt: '2026-11-20T09:00:00+07:00' },
      { id: 'sol-06', code: 'GP-06', slug: 'to-chuc-su-kien-ket-noi', category: 'Sự kiện & Kết nối', title: 'Tổ chức sự kiện và kết nối hệ sinh thái', image: 'image/solutions/06-to-chuc-su-kien.jpg', content: 'Tổ chức hội thảo khoa học, triển lãm công nghệ, ngày hội khởi nghiệp và diễn đàn kết nối cung – cầu vùng ĐBSCL.', status: 'published', updatedAt: '2026-11-20T09:00:00+07:00' },
      { id: 'sol-07', code: 'GP-07', slug: 'truy-xuat-nguon-goc-ket-noi-cung-cau', category: 'Truy xuất & Chuyển giao', title: 'Truy xuất nguồn gốc và kết nối cung – cầu công nghệ', image: 'image/solutions/07-truy-xuat-nguon-goc.jpg', content: 'Cung cấp giải pháp truy xuất nguồn gốc nông sản – hàng hóa, sàn giao dịch công nghệ và kết nối chuyển giao KH&CN.', status: 'published', updatedAt: '2026-11-20T09:00:00+07:00' },
      { id: 'sol-08', code: 'GP-08', slug: 'thuong-mai-hoa-san-pham', category: 'Thư viện số & Thương mại hóa', title: 'Thương mại hóa sản phẩm', image: 'image/solutions/08-thuong-mai-hoa.jpg', content: 'Thư viện số chia sẻ tài liệu KH&CN và dịch vụ thương mại hóa sản phẩm khởi nghiệp, đổi mới sáng tạo TP. Cần Thơ.', status: 'published', updatedAt: '2026-11-20T09:00:00+07:00' }
    ];

    // UNIFIED CMS CONTENT (Trang chủ, Giới thiệu & Về CASIC thống nhất 1 nguồn, Liên hệ, Thư viện ảnh)
    var cms = {
      home: {
        heroTitle: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ',
        heroSlogan: 'From Vision To Value — Kết nối nguồn lực, kiến tạo giá trị',
        heroBannerImage: 'image/hubs/05-casic-complex.png',
        featuredSummary: 'Đầu mối kết nối khoa học công nghệ, khởi nghiệp sáng tạo và chuyển đổi số vùng Đồng bằng sông Cửu Long với hệ thống 05 cơ sở hoạt động.',
        metrics: [
          { label: 'Cơ sở hoạt động', value: '05' },
          { label: 'Dự án & doanh nghiệp hỗ trợ', value: '500+' },
          { label: 'Chuyên gia cố vấn', value: '50+' },
          { label: 'Nhóm giải pháp KH&CN', value: '08' }
        ],
        updatedAt: '2026-12-01T10:00:00+07:00'
      },
      // Unified single source for Giới thiệu & Về CASIC (NO duplication!)
      aboutUnified: {
        unitName: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
        governingBody: 'Trực thuộc Sở Khoa học và Công nghệ TP. Cần Thơ',
        overview: 'CASIC là đơn vị sự nghiệp công lập đóng vai trò hạt nhân thúc đẩy hệ sinh thái khởi nghiệp đổi mới sáng tạo, chuyển giao công nghệ và chuyển đổi số tại TP. Cần Thơ và vùng ĐBSCL.',
        vision: 'Trở thành trung tâm đổi mới sáng tạo hàng đầu vùng Đồng bằng sông Cửu Long, kết nối hiệu quả mạng lưới viện – trường, doanh nghiệp và đối tác quốc tế.',
        mission: 'Đồng hành cùng tổ chức, doanh nghiệp và nhà khởi nghiệp biến ý tưởng khoa học công nghệ thành giá trị kinh tế – xã hội bền vững (From Vision To Value).',
        history: 'Hình thành và phát triển trên nền tảng hợp nhất các nguồn lực hỗ trợ khởi nghiệp, thông tin KH&CN và ứng dụng chuyển giao công nghệ của TP. Cần Thơ, mở rộng thành mạng lưới 05 cơ sở chuyên biệt.',
        functions: 'Tư vấn khởi nghiệp đổi mới sáng tạo; hỗ trợ bảo hộ tài sản trí tuệ; vận hành không gian làm việc chung và phòng lab công nghệ; tổ chức đào tạo, sự kiện và kết nối cung cầu công nghệ.',
        staffSummary: '31 cán bộ, lãnh đạo và chuyên viên giàu kinh nghiệm (đồng bộ từ js/staff-data.js).',
        updatedAt: '2026-12-02T15:00:00+07:00'
      },
      contactInfo: {
        address: '118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ (Trụ sở tiếp đón chính)',
        email: 'casic@cantho.gov.vn',
        phone: '02923 824 031',
        workingHours: 'Thứ 2 – Thứ 6: 07:30 – 11:30 & 13:30 – 17:00',
        mapEmbedUrl: 'https://www.google.com/maps?q=118/3+Tran+Phu,+Cai+Khe,+Can+Tho&output=embed',
        updatedAt: '2026-12-01T09:00:00+07:00'
      },
      media: [
        { id: 'med-01', title: 'Toàn cảnh CASIC Complex Hub', category: 'Cơ sở vật chất', url: 'image/hubs/05-casic-complex.png', addedAt: '2026-11-01' },
        { id: 'med-02', title: 'CASIC Coworking Space Trần Phú', category: 'Cơ sở vật chất', url: 'image/hubs/02-casic-coworking.png', addedAt: '2026-11-02' },
        { id: 'med-03', title: 'Không gian Sáng tạo STEAM/STEM', category: 'Phòng đặt lịch', url: 'image/rooms/casic-complex/steam-stem-02.jpg', addedAt: '2026-12-13' },
        { id: 'med-04', title: 'Phòng Không gian Chuyển đổi số', category: 'Phòng đặt lịch', url: 'image/rooms/casic-complex/chuyen-doi-so-01.jpg', addedAt: '2026-12-13' },
        { id: 'med-05', title: 'Phòng Không gian Sáng tạo', category: 'Phòng đặt lịch', url: 'image/rooms/casic-complex/khong-gian-sang-tao-01.jpg', addedAt: '2026-12-13' },
        { id: 'med-06', title: 'Tech Showcase Mekong Innotech 2026', category: 'Sự kiện', url: 'image/news/featured/f5-10.jpg', addedAt: '2026-11-23' }
      ]
    };

    // 12 PARTNERS (all 6 required groups with real logos from image/partners/)
    var partners = [
      { id: 'prt-01', name: 'Sở Khoa học và Công nghệ TP. Cần Thơ', group: 'Cơ quan quản lý nhà nước', logo: 'image/V2 Logo CASIC Final - Den Than.png', description: 'Cơ quan chủ quản định hướng chiến lược KH&CN và Đổi mới sáng tạo thành phố.', website: 'https://sokhcn.cantho.gov.vn', status: 'visible', updatedAt: '2026-11-10T08:00:00+07:00' },
      { id: 'prt-02', name: 'Trung tâm Ươm tạo Doanh nghiệp CNC (HIC)', group: 'Cơ quan quản lý nhà nước', logo: 'image/partners/hic.jpg', description: 'Đơn vị phối hợp triển khai chương trình kết nối hệ sinh thái đổi mới sáng tạo.', website: 'https://hic.vn', status: 'visible', updatedAt: '2026-11-10T08:00:00+07:00' },
      { id: 'prt-03', name: 'Viện Nghiên cứu Công nghệ & Sở hữu trí tuệ IPPTech', group: 'Viện nghiên cứu', logo: 'image/partners/ipptech.png', description: 'Hợp tác nghiên cứu ứng dụng, đánh giá và chuyển giao tài sản trí tuệ.', website: 'https://ipptech.vn', status: 'visible', updatedAt: '2026-11-11T09:00:00+07:00' },
      { id: 'prt-04', name: 'Công ty Tư vấn Sở hữu trí tuệ INVESTIP', group: 'Viện nghiên cứu', logo: 'image/partners/investip.jpg', description: 'Đối tác chuyên môn về tra cứu, đăng ký và bảo vệ quyền sở hữu trí tuệ.', website: 'https://investip.vn', status: 'visible', updatedAt: '2026-11-11T09:00:00+07:00' },
      { id: 'prt-05', name: 'Trường Đại học Kỹ thuật – Công nghệ Cần Thơ (CTUT)', group: 'Trường đại học', logo: 'image/partners/ctut.jpg', description: 'Hợp tác đào tạo nguồn nhân lực công nghệ, nghiên cứu và khởi nghiệp sinh viên.', website: 'https://ctuet.edu.vn', status: 'visible', updatedAt: '2026-11-12T08:30:00+07:00' },
      { id: 'prt-06', name: 'Trường Đại học Nam Cần Thơ (DNC)', group: 'Trường đại học', logo: 'image/partners/dnc.jpg', description: 'Đồng hành tổ chức ngày hội khởi nghiệp, không gian sáng tạo và nghiên cứu ứng dụng.', website: 'https://nctu.edu.vn', status: 'visible', updatedAt: '2026-11-12T08:30:00+07:00' },
      { id: 'prt-07', name: 'Trường Đại học Sư phạm Kỹ thuật TP.HCM (HCMUTE)', group: 'Trường đại học', logo: 'image/partners/hcmute.jpg', description: 'Phối hợp đào tạo STEM/STEAM, robotics và chuyển giao giải pháp kỹ thuật.', website: 'https://hcmute.edu.vn', status: 'visible', updatedAt: '2026-11-14T10:00:00+07:00' },
      { id: 'prt-08', name: 'MAXHUB Việt Nam', group: 'Doanh nghiệp', logo: 'image/partners/maxhub.jpg', description: 'Đối tác cung cấp màn hình tương tác thông minh cho Không gian Chuyển đổi số & STEAM.', website: 'https://maxhub.com', status: 'visible', updatedAt: '2026-11-15T11:00:00+07:00' },
      { id: 'prt-09', name: 'FESTO Didactic', group: 'Doanh nghiệp', logo: 'image/partners/festo.png', description: 'Đồng hành thiết bị thực hành tự động hóa và đào tạo kỹ thuật cao tại Complex Hub.', website: 'https://festo.com', status: 'visible', updatedAt: '2026-11-15T11:00:00+07:00' },
      { id: 'prt-10', name: 'MobiFone TP. Cần Thơ', group: 'Doanh nghiệp', logo: 'image/partners/mobifone.jpg', description: 'Đối tác hạ tầng viễn thông, điện toán đám mây và giải pháp chuyển đổi số SME.', website: 'https://mobifone.vn', status: 'visible', updatedAt: '2026-11-16T09:00:00+07:00' },
      { id: 'prt-11', name: 'Mạng lưới Cố vấn Khởi nghiệp & Nhà khoa học ĐBSCL', group: 'Chuyên gia và nhà khoa học', logo: 'image/partners/digiit.jpg', description: 'Quy tụ hơn 50 chuyên gia, giảng viên và nhà khoa học cố vấn trực tiếp cho dự án tại CASIC.', website: 'https://casic.vn', status: 'visible', updatedAt: '2026-11-18T14:00:00+07:00' },
      { id: 'prt-12', name: 'Tập đoàn CT Group & Quỹ Ươm tạo ĐMST', group: 'Startup và nhà đầu tư', logo: 'image/partners/ct-group.png', description: 'Đối tác kết nối đầu tư, thương mại hóa công nghệ cao, bán dẫn và AI.', website: 'https://ctgroupvietnam.com', status: 'visible', updatedAt: '2026-11-20T15:00:00+07:00' }
    ];

    // 15 NOTIFICATIONS (all 7 required types)
    var notifications = [
      { id: 'ntf-01', recipient: 'CASIC Administrator', type: 'Đặt phòng', title: 'Yêu cầu đặt phòng mới BK-2026-0001', content: 'Nguyễn Văn A đăng ký Không gian Làm việc Chung Mở tại CASIC Coworking Space.', sentAt: isoDaysFromNow(0, 9, 15), isRead: false },
      { id: 'ntf-02', recipient: 'CASIC Administrator', type: 'Đổi lịch', title: 'Đề xuất đổi lịch mới DL-2026-002', content: 'Lê Hoàng Phúc đề xuất đổi lịch Phòng Không gian Sáng tạo (BK-2026-0004).', sentAt: isoDaysFromNow(0, 9, 45), isRead: false },
      { id: 'ntf-03', recipient: 'CASIC Administrator', type: 'Hủy lịch', title: 'Yêu cầu hủy lịch chờ duyệt HL-2026-001', content: 'Bùi Nhật Tân gửi yêu cầu hủy lịch phòng họp CASIC Hub do hoãn lịch đối tác.', sentAt: isoDaysFromNow(0, 10, 20), isRead: false },
      { id: 'ntf-04', recipient: 'CASIC Administrator', type: 'Tư vấn', title: 'Yêu cầu tư vấn khởi nghiệp TV-2026-001', content: 'Công ty TNHH NhatMinhGas đăng ký tư vấn lộ trình ươm tạo khởi nghiệp.', sentAt: isoDaysFromNow(-1, 9, 5), isRead: false },
      { id: 'ntf-05', recipient: 'Nguyễn Văn A', type: 'Sự kiện', title: 'Xác nhận đăng ký Hội thảo Chuyển đổi số SME', content: 'Mã đăng ký EV-2026-0002 đã được xác nhận tại CASIC Complex Hub.', sentAt: isoDaysFromNow(-1, 14, 0), isRead: false },
      { id: 'ntf-06', recipient: 'Tất cả người dùng', type: 'Hệ thống', title: 'Cập nhật 03 phòng chuyên đề mới tại CASIC Complex Hub', content: 'Đã mở đặt lịch Không gian STEAM/STEM, Chuyển đổi số và Không gian Sáng tạo.', sentAt: isoDaysFromNow(-1, 16, 0), isRead: true },
      { id: 'ntf-07', recipient: 'Cao Văn Hùng', type: 'Tài khoản', title: 'Tạm khóa tài khoản demo @vanhung.demo', content: 'Tài khoản được chuyển sang trạng thái khóa theo rà soát định kỳ.', sentAt: isoDaysFromNow(-2, 11, 30), isRead: true },
      { id: 'ntf-08', recipient: 'Đặng Thành Đạt', type: 'Đặt phòng', title: 'Đã xác nhận lịch phòng STEAM/STEM (BK-2026-0002)', content: 'CASIC đã xác nhận lịch sử dụng phòng và bố trí nhân sự kỹ thuật hỗ trợ.', sentAt: isoDaysFromNow(-3, 10, 5), isRead: true },
      { id: 'ntf-09', recipient: 'Đặng Thành Đạt', type: 'Đổi lịch', title: 'Tiếp nhận đề xuất đổi lịch DL-2026-001', content: 'Yêu cầu chuyển lịch workshop Robotics sang ngày mới đang chờ quản trị duyệt.', sentAt: isoDaysFromNow(-1, 16, 20), isRead: false },
      { id: 'ntf-10', recipient: 'Ngô Minh Quân', type: 'Tư vấn', title: 'Xác nhận lịch tư vấn kết nối đầu tư TV-2026-002', content: 'Phó Giám đốc Huỳnh Tấn Vụ sẽ trao đổi trực tuyến qua Google Meet.', sentAt: isoDaysFromNow(-3, 14, 35), isRead: true },
      { id: 'ntf-11', recipient: 'Trần Thị Minh Thư', type: 'Tư vấn', title: 'Đề xuất khung giờ tư vấn mới cho TV-2026-004', content: 'CASIC đề xuất khung giờ 15:00 – 16:30 để phù hợp lịch làm việc chuyên gia.', sentAt: isoDaysFromNow(-2, 11, 25), isRead: true },
      { id: 'ntf-12', recipient: 'Trương Quỳnh Anh', type: 'Hủy lịch', title: 'Đã giải phóng lịch đặt chỗ HL-2026-002', content: 'Chỗ ngồi cá nhân tại CASIC Coworking Space đã được xác nhận hủy.', sentAt: isoDaysFromNow(-5, 15, 15), isRead: true },
      { id: 'ntf-13', recipient: 'Tất cả người dùng', type: 'Sự kiện', title: 'Mở cổng đăng ký Mekong Innotech 2026', content: 'Mời doanh nghiệp, sinh viên và nhà nghiên cứu đăng ký tham dự triển lãm công nghệ.', sentAt: isoDaysFromNow(-6, 8, 30), isRead: true },
      { id: 'ntf-14', recipient: 'CASIC Administrator', type: 'Hệ thống', title: 'Báo cáo tổng hợp hoạt động tháng 11/2026 sẵn sàng', content: 'Dữ liệu đặt phòng, tư vấn và sự kiện đã được cập nhật trong phân hệ Báo cáo.', sentAt: isoDaysFromNow(-7, 8, 0), isRead: true },
      { id: 'ntf-15', recipient: 'Nguyễn Văn A', type: 'Tài khoản', title: 'Cập nhật bảo mật hồ sơ cá nhân thành công', content: 'Thông tin hồ sơ tài khoản @nguyenvana đã được đồng bộ trên hệ thống CASIC.', sentAt: isoDaysFromNow(-8, 10, 0), isRead: true }
    ];

    // 8 CONTACT INQUIRIES
    var contacts = [
      { id: 'ct-01', code: 'LH-2026-001', fullName: 'Nguyễn Minh Hoàng', email: 'hoang.nm@ctfood.vn', phone: '0908556611', topic: 'Hợp tác tổ chức sự kiện', title: 'Đề xuất phối hợp tổ chức Hội thảo Thực phẩm xanh ĐBSCL', content: 'Công ty chúng tôi dự kiến tổ chức hội thảo 120 khách vào tháng 01/2027 tại CASIC Complex Hub, mong nhận báo giá và quy trình phối hợp.', sentAt: isoDaysFromNow(0, 8, 40), status: 'new', history: [{ at: isoDaysFromNow(0, 8, 40), text: 'Khách gửi yêu cầu liên hệ qua biểu mẫu.' }] },
      { id: 'ct-02', code: 'LH-2026-002', fullName: 'Trần Phương Thảo', email: 'thao.tp@mekongedu.vn', phone: '0939771122', topic: 'Đăng ký tham quan STEAM/STEM', title: 'Đăng ký đoàn học sinh THPT tham quan Không gian STEAM/STEM', content: 'Trường chúng tôi muốn tổ chức buổi trải nghiệm Robotics cho 35 học sinh lớp 11 tại CASIC Complex Hub.', sentAt: isoDaysFromNow(-1, 10, 15), status: 'new', history: [{ at: isoDaysFromNow(-1, 10, 15), text: 'Tiếp nhận liên hệ mới.' }] },
      { id: 'ct-03', code: 'LH-2026-003', fullName: 'Lê Văn Thành', email: 'thanh.lv@vietfarm.vn', phone: '0918223399', topic: 'Tư vấn sở hữu trí tuệ', title: 'Hỏi thủ tục gia hạn văn bằng nhãn hiệu sản phẩm gạo sạch', content: 'Văn bằng nhãn hiệu của HTX sắp hết hạn sau 4 tháng, nhờ chuyên viên CASIC hướng dẫn hồ sơ gia hạn.', sentAt: isoDaysFromNow(-2, 14, 0), status: 'processing', history: [{ at: isoDaysFromNow(-2, 14, 0), text: 'Tiếp nhận liên hệ.' }, { at: isoDaysFromNow(-1, 9, 30), text: 'Chuyển Phòng Giải pháp SHTT kiểm tra thông tin văn bằng.' }] },
      { id: 'ct-04', code: 'LH-2026-004', fullName: 'Phạm Hải Đăng', email: 'dang.ph@smartagri.io', phone: '0977334488', topic: 'Thuê không gian làm việc', title: 'Tìm hiểu gói chỗ ngồi làm việc theo tháng cho nhóm 6 người', content: 'Nhóm startup phần mềm muốn đăng ký làm việc cố định 3 tháng tại CASIC Coworking Space 118/3 Trần Phú.', sentAt: isoDaysFromNow(-3, 11, 20), status: 'replied', history: [{ at: isoDaysFromNow(-3, 11, 20), text: 'Tiếp nhận liên hệ.' }, { at: isoDaysFromNow(-2, 15, 0), text: 'Đã gửi email giới thiệu không gian Coworking Space và mời khảo sát trực tiếp.' }] },
      { id: 'ct-05', code: 'LH-2026-005', fullName: 'Võ Thị Thu Trang', email: 'trang.vt@digitalct.vn', phone: '0907889944', topic: 'Chuyển đổi số', title: 'Đề nghị tư vấn số hóa lưu trữ hồ sơ doanh nghiệp', content: 'Doanh nghiệp có khoảng 12.000 trang hồ sơ cần số hóa và tích hợp hệ thống tra cứu nội bộ.', sentAt: isoDaysFromNow(-4, 9, 10), status: 'processing', history: [{ at: isoDaysFromNow(-4, 9, 10), text: 'Tiếp nhận yêu cầu.' }] },
      { id: 'ct-06', code: 'LH-2026-006', fullName: 'Đặng Quốc Việt', email: 'viet.dq@solarwest.vn', phone: '0944665533', topic: 'Kết nối đối tác', title: 'Đăng ký trở thành đối tác công nghệ mạng lưới CASIC', content: 'SolarWest mong muốn giới thiệu giải pháp điện mặt trời nông nghiệp trong triển lãm Mekong Innotech.', sentAt: isoDaysFromNow(-6, 16, 5), status: 'replied', history: [{ at: isoDaysFromNow(-6, 16, 5), text: 'Tiếp nhận liên hệ.' }, { at: isoDaysFromNow(-5, 10, 40), text: 'Đã phản hồi mời gửi hồ sơ năng lực đơn vị.' }] },
      { id: 'ct-07', code: 'LH-2026-007', fullName: 'Huỳnh Tấn Lộc', email: 'loc.ht@canthobio.vn', phone: '0912998877', topic: 'Hỗ trợ kỹ thuật', title: 'Hỏi thông tin liên kết phòng thí nghiệm phân tích mẫu', content: 'Cần thông tin đầu mối kết nối phòng kiểm nghiệm vi sinh đối tác tại TP. Cần Thơ.', sentAt: isoDaysFromNow(-9, 13, 50), status: 'closed', history: [{ at: isoDaysFromNow(-9, 13, 50), text: 'Tiếp nhận liên hệ.' }, { at: isoDaysFromNow(-8, 11, 0), text: 'Đã cung cấp đầu mối và đóng yêu cầu.' }] },
      { id: 'ct-08', code: 'LH-2026-008', fullName: 'Nguyễn Ngọc Mai', email: 'mai.nn@startupclub.edu.vn', phone: '0989112200', topic: 'Hợp tác đào tạo', title: 'Mời chuyên gia CASIC làm giám khảo cuộc thi Ý tưởng Khởi nghiệp', content: 'CLB Khởi nghiệp sinh viên kính mời đại diện CASIC tham gia Ban Giám khảo vòng Chung kết.', sentAt: isoDaysFromNow(-11, 8, 25), status: 'replied', history: [{ at: isoDaysFromNow(-11, 8, 25), text: 'Tiếp nhận thư mời.' }, { at: isoDaysFromNow(-10, 14, 15), text: 'Đã xác nhận cử chuyên viên tham dự.' }] }
    ];

    // INITIAL AUDIT LOGS
    var logs = [
      { id: 'log-001', action: 'Khởi tạo dữ liệu', module: 'Hệ thống', target: 'CASIC Admin DB', detail: 'Khởi tạo bộ dữ liệu demo quan hệ cho 11 phân hệ quản trị CASIC', actor: 'Hệ thống CASIC', createdAt: isoDaysFromNow(-1, 8, 0) },
      { id: 'log-002', action: 'Xác nhận lịch', module: 'Đặt phòng', target: 'BK-2026-0002', detail: 'Xác nhận lịch sử dụng Phòng Không gian Sáng tạo STEAM/STEM', actor: 'CASIC Administrator', createdAt: isoDaysFromNow(-1, 10, 30) },
      { id: 'log-003', action: 'Thay đổi nội dung', module: 'Cơ sở vật chất', target: 'CASIC Complex Hub', detail: 'Cập nhật 03 không gian mới: STEAM/STEM, Chuyển đổi số, Không gian Sáng tạo', actor: 'CASIC Administrator', createdAt: isoDaysFromNow(0, 8, 15) }
    ];

    var settings = {
      casicName: 'Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)',
      hotline: '02923 824 031',
      email: 'casic@cantho.gov.vn',
      headquarters: '118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ',
      defaultPageSize: 8,
      minNoticeHours: 4,
      enableConflictGuard: true,
      density: 'comfortable', // comfortable | compact
      apiBaseUrl: ''          // Ready for future Node.js / PostgreSQL REST API
    };

    return {
      version: '2026.12.2',
      isDemoDataset: true,
      seededAt: new Date().toISOString(),
      facilities: facilities,
      rooms: rooms,
      staff: staff,
      users: users,
      roomBookings: roomBookings,
      rescheduleRequests: rescheduleRequests,
      cancelRequests: cancelRequests,
      consultings: consultings,
      events: events,
      eventRegistrations: eventRegistrations,
      articles: articles,
      solutions: solutions,
      cms: cms,
      partners: partners,
      notifications: notifications,
      contacts: contacts,
      logs: logs,
      settings: settings
    };
  }

  global.CASIC_ADMIN_DEMO_SEED = {
    createDemoSeed: createDemoSeed,
    buildStaff: buildStaff
  };
})(window);
