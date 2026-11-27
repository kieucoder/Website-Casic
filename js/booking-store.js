/* ==========================================================================
   CASIC.VN — Lớp lưu trữ localStorage & nghiệp vụ đặt lịch (js/booking-store.js)
   - Đọc/ghi an toàn bằng try/catch, tự chuyển sang bộ nhớ tạm nếu localStorage bị chặn.
   - Kiểm tra trùng lịch, quy tắc 4 giờ, ngày nghỉ và giới hạn đặt trước 30 ngày bằng Date.
   - Tự đẩy thông báo cá nhân vào hệ thống chuông thông báo sẵn có (CASIC_NOTIFICATIONS_API).
   - Cung cấp công cụ demo window.casicDemo (chỉ phục vụ kiểm thử trên bản tĩnh).
   ========================================================================== */

(function (global) {
  'use strict';

  const CONFIG = global.BOOKING_CONFIG;
  const HELPERS = global.CASIC_BOOKING_HELPERS;

  if (!CONFIG || !HELPERS) {
    console.error('[CASIC Booking] Thiếu tệp cấu hình js/booking-config.js.');
    return;
  }

  // Bộ nhớ tạm dự phòng khi trình duyệt chặn localStorage (chế độ ẩn danh nghiêm ngặt, v.v.)
  let memoryBookings = null;
  let memorySeeded = false;
  let storageFallbackActive = false;

  /**
   * Đọc giá trị từ localStorage an toàn.
   */
  function safeGetItem(key) {
    try {
      return global.localStorage.getItem(key);
    } catch (_) {
      storageFallbackActive = true;
      return null;
    }
  }

  /**
   * Ghi giá trị vào localStorage an toàn.
   */
  function safeSetItem(key, value) {
    try {
      global.localStorage.setItem(key, value);
      return true;
    } catch (_) {
      storageFallbackActive = true;
      return false;
    }
  }

  /**
   * Xóa khóa trong localStorage an toàn.
   */
  function safeRemoveItem(key) {
    try {
      global.localStorage.removeItem(key);
      return true;
    } catch (_) {
      storageFallbackActive = true;
      return false;
    }
  }

  /**
   * Tạo đối tượng Date cục bộ từ chuỗi ngày YYYY-MM-DD và giờ HH:mm.
   */
  function buildLocalDateTime(dateStr, slotStr) {
    const dateParts = String(dateStr || '').split('-');
    if (dateParts.length !== 3) return null;
    const year = Number(dateParts[0]);
    const month = Number(dateParts[1]) - 1;
    const day = Number(dateParts[2]);
    if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) return null;

    let hour = 0;
    let minute = 0;
    if (slotStr) {
      const timeParts = String(slotStr).split(':');
      hour = Number(timeParts[0]) || 0;
      minute = Number(timeParts[1]) || 0;
    }
    return new Date(year, month, day, hour, minute, 0, 0);
  }

  /**
   * Trả về mốc 00:00:00 của ngày cục bộ.
   */
  function startOfLocalDay(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  }

  /**
   * Định dạng chuỗi ngày YYYY-MM-DD sang DD/MM/YYYY để hiển thị.
   */
  function formatDisplayDate(dateStr) {
    const d = buildLocalDateTime(dateStr, '00:00');
    if (!d) return String(dateStr || '');
    return HELPERS.pad2(d.getDate()) + '/' + HELPERS.pad2(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  /**
   * Lấy thông tin khung giờ đầy đủ (vd: "09:00" -> "09:00 – 10:00").
   */
  function formatSlotRange(slotStr) {
    const found = CONFIG.slots.find(function (s) { return s.time === slotStr; });
    if (found) return found.time + ' – ' + found.end;
    return String(slotStr || '');
  }

  /**
   * Lấy nhãn và địa điểm theo mã hình thức ('direct' | 'online').
   */
  function getModeInfo(modeId) {
    const found = CONFIG.modes.find(function (m) { return m.id === modeId; });
    if (found) return found;
    return {
      id: modeId || '',
      label: modeId === 'online' ? 'Trực tuyến' : 'Trực tiếp tại CASIC',
      locationText: modeId === 'online' ? CONFIG.onlineLocationNote : CONFIG.directAddress
    };
  }

  /**
   * Lấy nhãn tiếng Việt của trạng thái lịch hẹn.
   */
  function getStatusLabel(status) {
    return CONFIG.statusLabels[status] || 'Chờ xác nhận';
  }

  /**
   * Khởi tạo dữ liệu mẫu 3 lịch hẹn trong lần truy cập đầu tiên.
   */
  function ensureSeeded() {
    if (memoryBookings !== null && memorySeeded) return;

    const alreadySeeded = safeGetItem(CONFIG.seededFlagKey) === '1';
    const raw = safeGetItem(CONFIG.storageKey);

    if (alreadySeeded) {
      if (raw !== null) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            memoryBookings = parsed;
            memorySeeded = true;
            return;
          }
        } catch (_) {
          // Dữ liệu hỏng -> khôi phục mảng rỗng
        }
      }
      memoryBookings = [];
      memorySeeded = true;
      return;
    }

    // Lần chạy đầu: nếu đã có sẵn mảng hợp lệ thì giữ nguyên, ngược lại seed 3 lịch mẫu
    if (raw !== null) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          memoryBookings = parsed;
          memorySeeded = true;
          safeSetItem(CONFIG.seededFlagKey, '1');
          return;
        }
      } catch (_) {}
    }

    const seeded = HELPERS.createInitialSeedBookings(new Date());
    memoryBookings = seeded;
    memorySeeded = true;
    safeSetItem(CONFIG.storageKey, JSON.stringify(seeded));
    safeSetItem(CONFIG.seededFlagKey, '1');
  }

  /**
   * Đọc toàn bộ danh sách lịch hẹn (luôn trả về bản sao mới).
   */
  function getAllBookings() {
    ensureSeeded();
    const raw = safeGetItem(CONFIG.storageKey);
    if (raw !== null) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          memoryBookings = parsed;
        }
      } catch (_) {}
    }
    return (memoryBookings || []).map(function (item) {
      return Object.assign({}, item);
    });
  }

  /**
   * Ghi đè toàn bộ mảng lịch hẹn xuống localStorage và bộ nhớ tạm.
   */
  function saveAllBookings(list) {
    const cleanList = Array.isArray(list) ? list : [];
    memoryBookings = cleanList.map(function (item) {
      return Object.assign({}, item);
    });
    memorySeeded = true;
    safeSetItem(CONFIG.storageKey, JSON.stringify(memoryBookings));
    safeSetItem(CONFIG.seededFlagKey, '1');
    document.dispatchEvent(new CustomEvent('casic:bookings:updated'));
  }

  /**
   * Tìm lịch hẹn theo id.
   */
  function getBookingById(id) {
    if (!id) return null;
    const all = getAllBookings();
    return all.find(function (b) { return b.id === id; }) || null;
  }

  /**
   * Sinh mã lịch hẹn duy nhất dạng CL-YYMMDD-xxxx.
   */
  function generateBookingCode(dateStr) {
    const d = buildLocalDateTime(dateStr, '00:00') || new Date();
    const yy = String(d.getFullYear()).slice(-2);
    const mm = HELPERS.pad2(d.getMonth() + 1);
    const dd = HELPERS.pad2(d.getDate());
    const prefix = 'CL-' + yy + mm + dd + '-';
    const existingCodes = new Set(getAllBookings().map(function (b) { return b.code; }));

    for (let i = 0; i < 40; i += 1) {
      const rand = String(Math.floor(1000 + Math.random() * 9000));
      const candidate = prefix + rand;
      if (!existingCodes.has(candidate)) return candidate;
    }
    return prefix + String(Date.now()).slice(-4);
  }

  /**
   * Sinh mã định danh nội bộ duy nhất.
   */
  function generateId() {
    return 'bk-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  /**
   * Tính số giờ còn lại từ thời điểm hiện tại tới lúc bắt đầu lịch hẹn (dùng đối tượng Date).
   */
  function getHoursUntil(dateStr, slotStr, nowDate) {
    const now = nowDate instanceof Date ? nowDate : new Date();
    const start = buildLocalDateTime(dateStr, slotStr);
    if (!start) return -999;
    return (start.getTime() - now.getTime()) / (60 * 60 * 1000);
  }

  /**
   * Kiểm tra một lịch hẹn thuộc nhóm "Sắp tới" hay "Đã qua" (so sánh bằng Date).
   */
  function isUpcomingBooking(booking, nowDate) {
    if (!booking) return false;
    if (booking.status === 'done' || booking.status === 'canceled') return false;
    const now = nowDate instanceof Date ? nowDate : new Date();
    const start = buildLocalDateTime(booking.date, booking.slot);
    if (!start) return false;
    return start.getTime() > now.getTime();
  }

  /**
   * Kiểm tra khách có được phép đổi hoặc hủy lịch hẹn này hay không (trước giờ hẹn ≥ 4 giờ).
   */
  function canModifyBooking(booking, nowDate) {
    if (!booking) {
      return { allowed: false, reason: 'Không tìm thấy lịch hẹn.' };
    }
    if (booking.status !== 'pending' && booking.status !== 'confirmed') {
      return { allowed: false, reason: 'Lịch hẹn này không còn ở trạng thái có thể thay đổi.' };
    }
    const hoursLeft = getHoursUntil(booking.date, booking.slot, nowDate);
    if (hoursLeft <= 0) {
      return { allowed: false, reason: 'Lịch hẹn đã qua thời gian diễn ra.' };
    }
    if (hoursLeft < CONFIG.minNoticeHours) {
      return {
        allowed: false,
        reason: 'Chỉ có thể đổi hoặc hủy lịch trước giờ hẹn tối thiểu ' + CONFIG.minNoticeHours + ' giờ.'
      };
    }
    return { allowed: true, reason: '', hoursLeft: hoursLeft };
  }

  /**
   * Kiểm tra một khung giờ trên một ngày cụ thể có bị chiếm bởi dữ liệu mẫu hoặc lịch trong localStorage không.
   * excludeBookingId: bỏ qua chính lịch đang được đổi giờ để không tự chặn mình.
   */
  function isSlotBooked(dateStr, slotStr, excludeBookingId) {
    const busyMap = HELPERS.getSeededBusyMap(new Date());
    if (busyMap[dateStr] && busyMap[dateStr].includes(slotStr)) {
      return true;
    }
    const all = getAllBookings();
    return all.some(function (b) {
      if (excludeBookingId && b.id === excludeBookingId) return false;
      if (b.status === 'canceled') return false;
      return b.date === dateStr && b.slot === slotStr;
    });
  }

  /**
   * Kiểm tra khung giờ có nằm trong khoảng khóa 4 giờ tới (hoặc đã qua) hay không.
   */
  function isSlotWithinNoticeWindow(dateStr, slotStr, nowDate) {
    return getHoursUntil(dateStr, slotStr, nowDate) < CONFIG.minNoticeHours;
  }

  /**
   * Trả về trạng thái chi tiết cho toàn bộ 6 khung giờ của một ngày.
   */
  function getDaySlotsStatus(dateStr, excludeBookingId, nowDate) {
    const now = nowDate instanceof Date ? nowDate : new Date();
    return CONFIG.slots.map(function (slotDef) {
      const booked = isSlotBooked(dateStr, slotDef.time, excludeBookingId);
      const lockedByNotice = isSlotWithinNoticeWindow(dateStr, slotDef.time, now);
      let state = 'available';
      let reason = '';
      if (booked) {
        state = 'booked';
        reason = 'Đã có người đặt';
      } else if (lockedByNotice) {
        state = 'locked';
        reason = 'Khóa trong vòng ' + CONFIG.minNoticeHours + ' giờ tới';
      }
      return {
        time: slotDef.time,
        end: slotDef.end,
        session: slotDef.session,
        available: state === 'available',
        booked: booked,
        lockedByNotice: lockedByNotice,
        state: state,
        reason: reason
      };
    });
  }

  /**
   * Đánh giá trạng thái một ngày trên lịch tháng:
   * - past: ngày đã qua
   * - weekend: Thứ bảy hoặc Chủ nhật
   * - beyond: cách hôm nay quá 30 ngày
   * - full: tất cả khung giờ đã kín hoặc bị khóa trong 4 giờ tới
   * - available: còn ít nhất 1 khung giờ có thể chọn
   */
  function getDateStatus(dateObj, excludeBookingId, nowDate) {
    const now = nowDate instanceof Date ? nowDate : new Date();
    const todayStart = startOfLocalDay(now);
    const targetStart = startOfLocalDay(dateObj);
    const maxDate = new Date(todayStart.getFullYear(), todayStart.getMonth(), todayStart.getDate() + CONFIG.maxAdvanceDays);
    const iso = HELPERS.formatIsoDate(targetStart);

    if (targetStart.getTime() < todayStart.getTime()) {
      return { iso: iso, selectable: false, status: 'past', label: 'Ngày đã qua' };
    }
    if (CONFIG.closedWeekdays.includes(targetStart.getDay())) {
      return { iso: iso, selectable: false, status: 'weekend', label: 'Cuối tuần (CASIC nghỉ)' };
    }
    if (targetStart.getTime() > maxDate.getTime()) {
      return {
        iso: iso,
        selectable: false,
        status: 'beyond',
        label: 'Quá giới hạn đặt trước ' + CONFIG.maxAdvanceDays + ' ngày'
      };
    }

    const slots = getDaySlotsStatus(iso, excludeBookingId, now);
    const availableCount = slots.filter(function (s) { return s.available; }).length;
    if (availableCount === 0) {
      const allBooked = slots.every(function (s) { return s.booked; });
      return {
        iso: iso,
        selectable: false,
        status: 'full',
        label: allBooked ? 'Đã kín lịch' : 'Không còn khung giờ mở'
      };
    }

    return {
      iso: iso,
      selectable: true,
      status: 'available',
      availableCount: availableCount,
      label: 'Còn ' + availableCount + ' khung giờ trống'
    };
  }

  /**
   * Đẩy thông báo cá nhân vào hệ thống chuông thông báo sẵn có (CASIC_NOTIFICATIONS_API).
   * Không thay đổi cơ chế gốc; lưu kèm cờ persist để giữ qua các trang trên website tĩnh.
   */
  function pushPersonalNotification(title, summary) {
    const api = global.CASIC_NOTIFICATIONS_API;
    if (!api || typeof api.pushNotification !== 'function') return;
    try {
      api.pushNotification({
        id: 'ntf-booking-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        category: 'lich-hen',
        title: title,
        summary: summary,
        sourceLabel: 'Lịch hẹn & tư vấn • CASIC',
        customUrl: 'lich-cua-toi.html',
        image: 'image/hubs/02-casic-coworking.png',
        persist: true
      });
    } catch (_) {
      // Bỏ qua nếu module thông báo chưa sẵn sàng
    }
  }

  /**
   * Tạo mới một lịch hẹn và lưu vào localStorage.
   */
  function createBooking(payload) {
    const now = new Date();
    const dateObj = buildLocalDateTime(payload.date, '00:00');
    if (!dateObj) {
      return { ok: false, error: 'Ngày hẹn không hợp lệ.' };
    }
    const dateInfo = getDateStatus(dateObj, null, now);
    if (!dateInfo.selectable) {
      return { ok: false, error: 'Ngày bạn chọn không khả dụng (' + dateInfo.label + ').' };
    }
    if (isSlotBooked(payload.date, payload.slot, null)) {
      return { ok: false, error: 'Khung giờ ' + payload.slot + ' ngày ' + formatDisplayDate(payload.date) + ' đã có người đặt. Vui lòng chọn giờ khác.' };
    }
    if (isSlotWithinNoticeWindow(payload.date, payload.slot, now)) {
      return { ok: false, error: 'Khung giờ phải cách hiện tại tối thiểu ' + CONFIG.minNoticeHours + ' giờ.' };
    }

    const record = {
      id: generateId(),
      code: generateBookingCode(payload.date),
      topic: String(payload.topic || '').trim(),
      mode: payload.mode === 'online' ? 'online' : 'direct',
      date: payload.date,
      slot: payload.slot,
      name: String(payload.name || '').trim(),
      phone: String(payload.phone || '').trim(),
      email: String(payload.email || '').trim(),
      unit: String(payload.unit || '').trim(),
      note: String(payload.note || '').trim(),
      status: 'pending',
      createdAt: now.toISOString()
    };

    const list = getAllBookings();
    list.unshift(record);
    saveAllBookings(list);

    pushPersonalNotification(
      'Lịch hẹn ' + record.code + ' đang chờ xác nhận',
      record.topic + ' • ' + formatSlotRange(record.slot) + ' ngày ' + formatDisplayDate(record.date) + '.'
    );

    return { ok: true, booking: record };
  }

  /**
   * Cập nhật lịch hẹn có sẵn (chế độ đổi lịch): giữ nguyên id & mã, đặt lại trạng thái "pending".
   */
  function updateBooking(id, payload) {
    const now = new Date();
    const list = getAllBookings();
    const index = list.findIndex(function (b) { return b.id === id; });
    if (index === -1) {
      return { ok: false, error: 'Không tìm thấy lịch hẹn cần đổi.' };
    }

    const existing = list[index];
    const modCheck = canModifyBooking(existing, now);
    if (!modCheck.allowed) {
      return { ok: false, error: modCheck.reason };
    }

    const dateObj = buildLocalDateTime(payload.date, '00:00');
    if (!dateObj) {
      return { ok: false, error: 'Ngày hẹn mới không hợp lệ.' };
    }
    const dateInfo = getDateStatus(dateObj, existing.id, now);
    if (!dateInfo.selectable) {
      return { ok: false, error: 'Ngày mới không khả dụng (' + dateInfo.label + ').' };
    }
    if (isSlotBooked(payload.date, payload.slot, existing.id)) {
      return { ok: false, error: 'Khung giờ ' + payload.slot + ' ngày ' + formatDisplayDate(payload.date) + ' đã có người đặt.' };
    }
    if (isSlotWithinNoticeWindow(payload.date, payload.slot, now)) {
      return { ok: false, error: 'Khung giờ mới phải cách hiện tại tối thiểu ' + CONFIG.minNoticeHours + ' giờ.' };
    }

    const updated = Object.assign({}, existing, {
      topic: String(payload.topic || existing.topic).trim(),
      mode: payload.mode === 'online' ? 'online' : 'direct',
      date: payload.date,
      slot: payload.slot,
      name: String(payload.name || existing.name).trim(),
      phone: String(payload.phone || existing.phone).trim(),
      email: String(payload.email || existing.email).trim(),
      unit: String(payload.unit != null ? payload.unit : existing.unit).trim(),
      note: String(payload.note != null ? payload.note : existing.note).trim(),
      status: 'pending'
    });

    list[index] = updated;
    saveAllBookings(list);

    pushPersonalNotification(
      'Đã đổi lịch hẹn ' + updated.code + ' (Chờ xác nhận)',
      'Thời gian mới: ' + formatSlotRange(updated.slot) + ' ngày ' + formatDisplayDate(updated.date) + '.'
    );

    return { ok: true, booking: updated };
  }

  /**
   * Hủy lịch hẹn (chuyển trạng thái sang "canceled" và giải phóng khung giờ).
   */
  function cancelBooking(id) {
    const now = new Date();
    const list = getAllBookings();
    const index = list.findIndex(function (b) { return b.id === id; });
    if (index === -1) {
      return { ok: false, error: 'Không tìm thấy lịch hẹn cần hủy.' };
    }

    const existing = list[index];
    const modCheck = canModifyBooking(existing, now);
    if (!modCheck.allowed) {
      return { ok: false, error: modCheck.reason };
    }

    list[index] = Object.assign({}, existing, { status: 'canceled' });
    saveAllBookings(list);

    pushPersonalNotification(
      'Đã hủy lịch hẹn ' + existing.code,
      'Khung giờ ' + formatSlotRange(existing.slot) + ' ngày ' + formatDisplayDate(existing.date) + ' đã được giải phóng.'
    );

    return { ok: true, booking: list[index] };
  }

  // ========================================================================
  // CÔNG CỤ DEMO CHỈ DÙNG ĐỂ KIỂM THỬ (mô phỏng cán bộ CASIC duyệt lịch)
  // Gọi từ DevTools Console: window.casicDemo.confirmAll()
  // ========================================================================
  const casicDemo = {
    /**
     * [DEMO ONLY] Chuyển toàn bộ lịch "pending" sang "confirmed" để kiểm thử giao diện.
     */
    confirmAll: function () {
      const list = getAllBookings();
      let count = 0;
      const next = list.map(function (b) {
        if (b.status === 'pending') {
          count += 1;
          return Object.assign({}, b, { status: 'confirmed' });
        }
        return b;
      });
      if (count > 0) {
        saveAllBookings(next);
        pushPersonalNotification(
          'CASIC đã xác nhận ' + count + ' lịch hẹn của bạn',
          'Mở mục "Lịch hẹn của tôi" để xem trạng thái Đã xác nhận.'
        );
      }
      console.info('[casicDemo] Đã xác nhận ' + count + ' lịch hẹn chờ duyệt (chỉ dùng cho demo).');
      return count;
    },

    /**
     * [DEMO ONLY] Xác nhận 1 lịch hẹn theo mã (vd: window.casicDemo.confirmByCode("CL-...")).
     */
    confirmByCode: function (code) {
      const target = String(code || '').trim().toUpperCase();
      const list = getAllBookings();
      let matched = null;
      const next = list.map(function (b) {
        if (String(b.code || '').toUpperCase() === target && b.status === 'pending') {
          matched = Object.assign({}, b, { status: 'confirmed' });
          return matched;
        }
        return b;
      });
      if (matched) {
        saveAllBookings(next);
        pushPersonalNotification(
          'Lịch hẹn ' + matched.code + ' đã được xác nhận',
          matched.topic + ' • ' + formatSlotRange(matched.slot) + ' ngày ' + formatDisplayDate(matched.date) + '.'
        );
        console.info('[casicDemo] Đã xác nhận lịch hẹn ' + matched.code + ' (chỉ dùng cho demo).');
        return matched;
      }
      console.warn('[casicDemo] Không tìm thấy lịch hẹn trạng thái pending với mã:', code);
      return null;
    },

    /**
     * [DEMO ONLY] Khôi phục lại đúng 3 lịch mẫu ban đầu.
     */
    resetDemo: function () {
      safeRemoveItem(CONFIG.storageKey);
      safeRemoveItem(CONFIG.seededFlagKey);
      memoryBookings = null;
      memorySeeded = false;
      ensureSeeded();
      document.dispatchEvent(new CustomEvent('casic:bookings:updated'));
      console.info('[casicDemo] Đã khôi phục 3 lịch hẹn mẫu ban đầu.');
      return getAllBookings();
    }
  };

  // Đảm bảo dữ liệu mẫu được seed ngay khi nạp store
  ensureSeeded();

  // Đồng bộ tự động nếu mở nhiều tab cùng lúc
  global.addEventListener('storage', function (e) {
    if (e.key === CONFIG.storageKey) {
      document.dispatchEvent(new CustomEvent('casic:bookings:updated'));
    }
  });

  global.CASIC_BOOKING_STORE = {
    getAllBookings: getAllBookings,
    getBookingById: getBookingById,
    createBooking: createBooking,
    updateBooking: updateBooking,
    cancelBooking: cancelBooking,
    isUpcomingBooking: isUpcomingBooking,
    canModifyBooking: canModifyBooking,
    getHoursUntil: getHoursUntil,
    isSlotBooked: isSlotBooked,
    isSlotWithinNoticeWindow: isSlotWithinNoticeWindow,
    getDaySlotsStatus: getDaySlotsStatus,
    getDateStatus: getDateStatus,
    buildLocalDateTime: buildLocalDateTime,
    formatDisplayDate: formatDisplayDate,
    formatSlotRange: formatSlotRange,
    getModeInfo: getModeInfo,
    getStatusLabel: getStatusLabel,
    isUsingMemoryFallback: function () { return storageFallbackActive; }
  };

  global.casicDemo = casicDemo;
})(window);
