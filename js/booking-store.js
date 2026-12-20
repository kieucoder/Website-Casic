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
            const seeded = HELPERS.createInitialSeedBookings(new Date());
            const byId = {};
            parsed.forEach(function (item) { if (item && item.id) byId[item.id] = item; });
            seeded.forEach(function (item) { if (!byId[item.id]) parsed.push(item); });
            memoryBookings = parsed;
            memorySeeded = true;
            safeSetItem(CONFIG.storageKey, JSON.stringify(parsed));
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

    const updatedBooking = Object.assign({}, existing, { status: 'canceled' });
    if (updatedBooking.changeRequest && updatedBooking.changeRequest.status === 'PENDING_CHANGE') {
      updatedBooking.changeStatus = 'CANCELED_BY_USER';
      updatedBooking.changeRequest = Object.assign({}, updatedBooking.changeRequest, {
        status: 'CANCELED_BY_USER',
        statusLabel: 'Đã hủy cùng lịch gốc',
        canceledAt: now.toISOString()
      });
      if (Array.isArray(updatedBooking.changeHistory)) {
        updatedBooking.changeHistory = updatedBooking.changeHistory.map(function (h) {
          if (h && h.id === updatedBooking.changeRequest.id) {
            return Object.assign({}, h, {
              status: 'CANCELED_BY_USER',
              statusLabel: 'Đã hủy cùng lịch gốc',
              canceledAt: now.toISOString()
            });
          }
          return h;
        });
      }
      // Also update standalone change requests log so proposed slot hold is freed
      try {
        const chKey = CONFIG.changeRequestsKey || 'casic_booking_change_requests_v1';
        const rawCh = safeGetItem(chKey);
        if (rawCh) {
          const chList = JSON.parse(rawCh);
          if (Array.isArray(chList)) {
            const nextCh = chList.map(function (item) {
              if (item && item.bookingId === existing.id && item.status === 'PENDING_CHANGE') {
                return Object.assign({}, item, {
                  status: 'CANCELED_BY_USER',
                  statusLabel: 'Đã hủy cùng lịch gốc',
                  canceledAt: now.toISOString()
                });
              }
              return item;
            });
            safeSetItem(chKey, JSON.stringify(nextCh));
          }
        }
      } catch (_) {}
    }

    list[index] = updatedBooking;
    saveAllBookings(list);

    // Release locked room time slots immediately on chi-tiet-phong.html calendar
    if (existing.code && global.CASIC_ROOM_SCHEDULE && typeof global.CASIC_ROOM_SCHEDULE.updateStatusByCode === 'function') {
      global.CASIC_ROOM_SCHEDULE.updateStatusByCode(existing.code, 'canceled');
    }

    // Sync canceled status to receipt registry & record real user activity
    try {
      const rawReceipts = global.localStorage.getItem('casic_booking_receipts_v1');
      if (rawReceipts && existing.code) {
        const recList = JSON.parse(rawReceipts);
        if (Array.isArray(recList)) {
          let recChanged = false;
          for (let i = 0; i < recList.length; i++) {
            if (recList[i] && String(recList[i].code || '').toUpperCase() === String(existing.code).toUpperCase()) {
              recList[i].status = 'canceled';
              recList[i].statusLabel = 'Đã hủy';
              recChanged = true;
            }
          }
          if (recChanged) {
            global.localStorage.setItem('casic_booking_receipts_v1', JSON.stringify(recList));
          }
        }
      }
    } catch (_) {}

    if (global.CASIC_AUTH_SESSION && typeof global.CASIC_AUTH_SESSION.logActivity === 'function') {
      const activeSess = typeof global.CASIC_AUTH_SESSION.getSession === 'function'
        ? global.CASIC_AUTH_SESSION.getSession()
        : null;
      const actorId = existing.userId || (activeSess ? activeSess.id : '');
      if (actorId) {
        global.CASIC_AUTH_SESSION.logActivity(actorId, {
          type: 'BOOKING_CANCELED',
          category: 'booking',
          title: 'Hủy yêu cầu đặt lịch',
          detail: [existing.code, existing.topic].filter(Boolean).join(' • '),
          status: 'Đã hủy',
          statusTone: 'canceled'
        });
      }
    }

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
        if (global.CASIC_ROOM_SCHEDULE && typeof global.CASIC_ROOM_SCHEDULE.updateStatusByCode === 'function') {
          next.forEach(function (b) {
            if (b.status === 'confirmed' && b.code) {
              global.CASIC_ROOM_SCHEDULE.updateStatusByCode(b.code, 'confirmed');
            }
          });
        }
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
        if (global.CASIC_ROOM_SCHEDULE && typeof global.CASIC_ROOM_SCHEDULE.updateStatusByCode === 'function') {
          global.CASIC_ROOM_SCHEDULE.updateStatusByCode(matched.code, 'confirmed');
        }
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

  /* ==========================================================================
     QUY TRÌNH ĐỔI LỊCH ĐẶT PHÒNG (NON-DESTRUCTIVE CHANGE REQUEST — FRONTEND)
     - Đọc & ghép nối đúng dữ liệu thực tế từ casic_bookings + casic_booking_receipts_v1
       + casic_room_schedule_v1 + CASIC_ROOMS_CATALOG.
     - Kiểm tra phòng trống theo dữ liệu thực tế và loại trừ duy nhất bookingId đang sửa.
     - Tạo bản ghi yêu cầu đổi lịch PENDING_CHANGE gắn với bookingId ban đầu;
       KHÔNG ghi đè giờ gốc, KHÔNG xóa lịch gốc, KHÔNG tạo bản sao booking.
     ========================================================================== */
  const CHANGE_REQUESTS_KEY = CONFIG.changeRequestsKey || 'casic_booking_change_requests_v1';

  function getAllChangeRequests() {
    const raw = safeGetItem(CHANGE_REQUESTS_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function getChangeRequestsByBookingId(bookingId) {
    if (!bookingId) return [];
    return getAllChangeRequests().filter(function (item) {
      return item && item.bookingId === bookingId;
    });
  }

  function extractTimeRangeParts(record, receipt, schedRec) {
    let start = String((record && record.startTime) || '').trim();
    let end = String((record && record.endTime) || '').trim();

    if ((!start || !end) && receipt && receipt.schedule) {
      if (!start && receipt.schedule.startTime) start = String(receipt.schedule.startTime).trim();
      if (!end && receipt.schedule.endTime) end = String(receipt.schedule.endTime).trim();
    }
    if ((!start || !end) && schedRec) {
      if (!start && schedRec.startTime) start = String(schedRec.startTime).trim();
      if (!end && schedRec.endTime) end = String(schedRec.endTime).trim();
    }
    if ((!start || !end) && record && record.timeRange) {
      const m = String(record.timeRange).match(/(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})/);
      if (m) {
        if (!start) start = HELPERS.pad2(parseInt(m[1].split(':')[0], 10)) + ':' + m[1].split(':')[1];
        if (!end) end = HELPERS.pad2(parseInt(m[2].split(':')[0], 10)) + ':' + m[2].split(':')[1];
      }
    }
    if (!start && record && record.slot) {
      start = String(record.slot).trim();
    }
    if (start && !end) {
      const parts = start.split(':');
      if (parts.length === 2) {
        const mins = (parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10)) + 60;
        end = HELPERS.pad2(Math.floor(mins / 60)) + ':' + HELPERS.pad2(mins % 60);
      }
    }
    return {
      startTime: start,
      endTime: end,
      timeRange: start && end ? (start + ' – ' + end) : (record && record.timeRange ? record.timeRange : start)
    };
  }

  function isRoomBooking(booking) {
    if (!booking) return false;
    if (booking.serviceType === 'room') return true;
    if (booking.roomId) return true;
    if (String(booking.topic || '').trim().indexOf('Đặt phòng') === 0) return true;

    // Cross-check receipt & room schedule by code
    const codeUpper = String(booking.code || '').trim().toUpperCase();
    if (!codeUpper) return false;
    try {
      const rawReceipts = safeGetItem('casic_booking_receipts_v1');
      if (rawReceipts) {
        const receipts = JSON.parse(rawReceipts);
        if (Array.isArray(receipts)) {
          const hit = receipts.find(function (r) {
            return r && String(r.code || '').toUpperCase() === codeUpper;
          });
          if (hit) return hit.serviceType === 'room';
        }
      }
    } catch (_) {}
    try {
      const rawSched = safeGetItem('casic_room_schedule_v1');
      if (rawSched) {
        const sched = JSON.parse(rawSched);
        if (sched && Array.isArray(sched.reservations)) {
          const sHit = sched.reservations.find(function (r) {
            return r && String(r.code || '').toUpperCase() === codeUpper;
          });
          if (sHit) return true;
        }
      }
    } catch (_) {}
    return false;
  }

  /**
   * Resolve complete, verified booking data by bookingId (or fallback code) from real Frontend stores.
   * Never trusts URL parameters for ownership or room metadata; fails closed on data corruption.
   */
  function resolveBookingFullRecord(bookingId, optionalCode) {
    const cleanId = String(bookingId || '').trim();
    const cleanCode = String(optionalCode || '').trim().toUpperCase();

    // Validate core localStorage JSON integrity (fail closed, never pretend data is fine)
    if (global.CASIC_ROOM_SCHEDULE && typeof global.CASIC_ROOM_SCHEDULE.validateDataIntegrity === 'function') {
      const integrity = global.CASIC_ROOM_SCHEDULE.validateDataIntegrity();
      if (!integrity.ok) {
        return {
          ok: false,
          isDataError: true,
          errorCode: integrity.errorCode,
          error: integrity.reason
        };
      }
    } else {
      try {
        const rawBk = safeGetItem(CONFIG.storageKey);
        if (rawBk !== null) {
          const parsedBk = JSON.parse(rawBk);
          if (!Array.isArray(parsedBk)) {
            return { ok: false, isDataError: true, errorCode: 'BOOKINGS_DATA_CORRUPT', error: 'Dữ liệu lịch đặt bị lỗi định dạng.' };
          }
        }
      } catch (_) {
        return { ok: false, isDataError: true, errorCode: 'BOOKINGS_JSON_CORRUPT', error: 'Dữ liệu lịch đặt bị hỏng JSON.' };
      }
    }

    const allBookings = getAllBookings();
    let booking = null;
    if (cleanId) {
      booking = allBookings.find(function (b) { return b && b.id === cleanId; }) || null;
    }
    if (!booking && cleanCode) {
      booking = allBookings.find(function (b) {
        return b && String(b.code || '').toUpperCase() === cleanCode;
      }) || null;
    }

    if (!booking) {
      return {
        ok: false,
        errorCode: 'BOOKING_NOT_FOUND',
        error: 'Không tìm thấy lịch đặt phòng tương ứng trong dữ liệu hiện có trên trình duyệt.'
      };
    }

    const codeUpper = String(booking.code || '').trim().toUpperCase();
    let receipt = null;
    try {
      const rawRec = safeGetItem('casic_booking_receipts_v1');
      if (rawRec) {
        const recList = JSON.parse(rawRec);
        if (Array.isArray(recList)) {
          receipt = recList.find(function (r) {
            return r && String(r.code || '').toUpperCase() === codeUpper;
          }) || null;
        }
      }
    } catch (_) {}

    let schedRec = null;
    try {
      const rawSched = safeGetItem('casic_room_schedule_v1');
      if (rawSched) {
        const schedObj = JSON.parse(rawSched);
        if (schedObj && Array.isArray(schedObj.reservations)) {
          schedRec = schedObj.reservations.find(function (r) {
            return r && String(r.code || '').toUpperCase() === codeUpper;
          }) || null;
        }
      }
    } catch (_) {}

    const catalog = global.CASIC_ROOMS_CATALOG || null;
    let roomId = String(
      booking.roomId ||
      (receipt && receipt.location && receipt.location.roomId) ||
      (schedRec && schedRec.roomId) ||
      ''
    ).trim();
    let facilityId = String(
      booking.facilityId ||
      (receipt && receipt.location && receipt.location.facilityId) ||
      (schedRec && schedRec.facilityId) ||
      ''
    ).trim();

    // Exact catalog name recovery ONLY for legacy room bookings created before roomId was copied onto casic_bookings
    if ((!roomId || !facilityId) && catalog && Array.isArray(catalog.ROOMS) && booking.locationText) {
      const parts = String(booking.locationText).split('•').map(function (s) { return s.trim(); });
      if (parts.length >= 2) {
        const exactFac = catalog.FACILITIES.find(function (f) { return f.name === parts[1]; });
        const exactRoom = catalog.ROOMS.find(function (r) {
          return r.name === parts[0] && (!exactFac || r.facilityId === exactFac.id);
        });
        if (exactRoom) {
          if (!roomId) roomId = exactRoom.id;
          if (!facilityId) facilityId = exactRoom.facilityId;
        }
      }
    }

    const room = (roomId && catalog && typeof catalog.getRoomById === 'function')
      ? catalog.getRoomById(roomId)
      : null;
    if (room && !facilityId) {
      facilityId = room.facilityId;
    }
    const facility = (facilityId && catalog && typeof catalog.getFacilityById === 'function')
      ? catalog.getFacilityById(facilityId)
      : null;

    const times = extractTimeRangeParts(booking, receipt, schedRec);

    // Extract attendees & notes without fabricating missing fields
    let attendees = booking.attendees || (receipt && receipt.details && receipt.details.attendees) || null;
    if (!attendees && booking.note) {
      const mAtt = String(booking.note).match(/Quy mô:\s*(\d+)/i);
      if (mAtt) attendees = parseInt(mAtt[1], 10);
    }

    const eventTitle = String(
      booking.eventTitle ||
      (receipt && receipt.details && receipt.details.eventTitle) ||
      String(booking.topic || '').replace(/^Đặt phòng:\s*/i, '').trim()
    ).trim();

    const purpose = String(
      booking.purpose ||
      (receipt && receipt.details && receipt.details.content) ||
      eventTitle ||
      ''
    ).trim();

    const extraNote = String(
      booking.extraNote ||
      (receipt && receipt.details && receipt.details.extraNote) ||
      ''
    ).trim();

    const roomIsValid = isRoomBooking(booking) || Boolean(room);

    const roomEquipment = [];
    if (room && Array.isArray(room.equipmentList) && room.equipmentList.length > 0) {
      room.equipmentList.forEach(function (eq) {
        if (eq && eq.label) roomEquipment.push(String(eq.label));
        else if (typeof eq === 'string' && eq.trim()) roomEquipment.push(eq.trim());
      });
    } else if (room && Array.isArray(room.featuredAmenities) && room.featuredAmenities.length > 0) {
      room.featuredAmenities.forEach(function (am) {
        if (typeof am === 'string' && am.trim()) roomEquipment.push(am.trim());
      });
    }

    const fullBooking = Object.assign({}, booking, {
      serviceType: roomIsValid ? 'room' : (booking.serviceType || 'consult'),
      facilityId: facilityId,
      facilityName: (facility && facility.name) || booking.facilityName || (receipt && receipt.location && receipt.location.facilityName) || '',
      facilityAddress: (facility && facility.address) || booking.facilityAddress || (receipt && receipt.location && receipt.location.address) || '',
      hubNumber: facility ? facility.hubNumber : null,
      roomId: roomId,
      roomName: (room && room.name) || booking.roomName || (receipt && receipt.location && receipt.location.roomName) || '',
      roomCapacity: (room && (room.capacityLabel || room.capacity)) || '',
      roomEquipment: roomEquipment,
      requestedEquipment: booking.requestedEquipment || '',
      startTime: times.startTime,
      endTime: times.endTime,
      timeRange: times.timeRange,
      dateDisplay: booking.dateDisplay || formatDisplayDate(booking.date),
      attendees: attendees,
      eventTitle: eventTitle,
      purpose: purpose,
      extraNote: extraNote
    });

    return {
      ok: true,
      booking: fullBooking,
      rawBooking: booking,
      facility: facility,
      room: room,
      isRoomBooking: roomIsValid
    };
  }

  /**
   * Build the dynamic branch-specific URL for rescheduling a booking.
   * Does NOT use a single hardcoded route for all branches: encodes resolved branchId, hubNumber, and roomId.
   */
  function buildRescheduleUrl(booking) {
    if (!booking || !booking.id) return 'dat-lich.html';

    const resolved = resolveBookingFullRecord(booking.id, booking.code);
    const full = resolved.ok ? resolved.booking : booking;
    const roomFlag = resolved.ok ? resolved.isRoomBooking : isRoomBooking(booking);

    if (!roomFlag) {
      return 'dat-lich.html?edit=' + encodeURIComponent(booking.id);
    }

    const qs = new URLSearchParams();
    qs.set('service', 'room');
    if (full.facilityId) qs.set('branch', full.facilityId);
    if (full.hubNumber) qs.set('hub', String(full.hubNumber));
    if (full.roomId) qs.set('room', full.roomId);
    qs.set('action', 'edit');
    qs.set('bookingId', booking.id);
    if (booking.code) qs.set('code', booking.code);
    return 'dat-lich.html?' + qs.toString();
  }

  /**
   * Strictly verify that the currently signed-in account owns the target booking (or is admin).
   */
  function verifyBookingOwnership(booking, session) {
    if (!booking) {
      return { allowed: false, errorCode: 'BOOKING_NOT_FOUND', reason: 'Không tìm thấy lịch đặt cần thao tác.' };
    }
    if (session && session.role === 'admin') {
      return { allowed: true, reason: '' };
    }
    if (booking.userId) {
      if (!session || !session.id) {
        return {
          allowed: false,
          errorCode: 'AUTH_REQUIRED',
          reason: 'Lịch đặt này thuộc về một tài khoản đã đăng ký. Vui lòng đăng nhập đúng tài khoản sở hữu để thực hiện đổi lịch.'
        };
      }
      if (session.id !== booking.userId) {
        return {
          allowed: false,
          errorCode: 'FORBIDDEN_OWNER',
          reason: 'Bạn không có quyền chỉnh sửa hoặc gửi yêu cầu đổi lịch cho lịch đặt thuộc tài khoản khác.'
        };
      }
      return { allowed: true, reason: '' };
    }

    // Anonymous guest booking (no userId attached)
    if (session && session.id) {
      return {
        allowed: false,
        errorCode: 'FORBIDDEN_OWNER',
        reason: 'Lịch đặt này không gắn với tài khoản đang đăng nhập nên không thể thực hiện chỉnh sửa.'
      };
    }
    return { allowed: true, reason: '' };
  }

  /**
   * Submit a non-destructive reschedule proposal (PENDING_CHANGE) linked to the original bookingId.
   * - Never overwrites original date/startTime/endTime/timeRange/status.
   * - Never deletes the original booking or creates a duplicate booking entry.
   * - Re-validates ownership, non-duplicate pending change, and real-data room availability right before saving.
   */
  function submitChangeRequest(params) {
    const p = params || {};
    const now = p.nowDate instanceof Date ? p.nowDate : new Date();
    const cleanReason = String(p.reason || '').trim();

    // 1. Resolve full record from real stores
    const resolved = resolveBookingFullRecord(p.bookingId, p.bookingCode);
    if (!resolved.ok) {
      return {
        ok: false,
        isDataError: Boolean(resolved.isDataError),
        errorCode: resolved.errorCode || 'BOOKING_NOT_FOUND',
        error: resolved.error
      };
    }

    const full = resolved.booking;
    const rawBooking = resolved.rawBooking;

    if (!resolved.isRoomBooking || !full.facilityId || !full.roomId || !resolved.facility || !resolved.room) {
      return {
        ok: false,
        isDataError: true,
        errorCode: 'MISSING_ROOM_OR_FACILITY',
        error: 'Thiếu dữ liệu cơ sở hoặc phòng hợp lệ gắn với lịch đặt này. Không thể gửi yêu cầu đổi lịch.'
      };
    }

    // 2. Strict ownership verification
    const actor = p.actor !== undefined
      ? p.actor
      : (global.CASIC_AUTH_SESSION && typeof global.CASIC_AUTH_SESSION.getSession === 'function'
        ? global.CASIC_AUTH_SESSION.getSession()
        : null);

    const ownerCheck = verifyBookingOwnership(rawBooking, actor);
    if (!ownerCheck.allowed) {
      return {
        ok: false,
        errorCode: ownerCheck.errorCode,
        error: ownerCheck.reason
      };
    }

    // 3. Check modifiable status & notice window
    const modCheck = canModifyBooking(rawBooking, now);
    if (!modCheck.allowed) {
      return {
        ok: false,
        errorCode: 'NOT_MODIFIABLE',
        error: modCheck.reason
      };
    }

    // 4. Prevent duplicate pending change request
    if (rawBooking.changeRequest && String(rawBooking.changeRequest.status || '').toUpperCase() === 'PENDING_CHANGE') {
      return {
        ok: false,
        errorCode: 'DUPLICATE_PENDING_CHANGE',
        error: 'Lịch đặt này đang có một yêu cầu đổi lịch chờ CASIC xác nhận. Không thể gửi thêm yêu cầu trùng lặp.'
      };
    }

    // 5. Validate reason & changed date/time
    if (cleanReason.length < 5) {
      return {
        ok: false,
        errorCode: 'INVALID_REASON',
        error: 'Vui lòng nhập lý do đổi lịch rõ ràng (tối thiểu 5 ký tự).'
      };
    }

    const newDate = String(p.newDate || '').trim();
    const newStartTime = String(p.newStartTime || '').trim();
    const newEndTime = String(p.newEndTime || '').trim();

    if (newDate === full.date && newStartTime === full.startTime && newEndTime === full.endTime) {
      return {
        ok: false,
        errorCode: 'UNCHANGED_SCHEDULE',
        error: 'Thời gian đề xuất mới trùng hoàn toàn với lịch hiện tại. Vui lòng chọn ngày hoặc khung giờ khác.'
      };
    }

    // 6. Immediately re-check real-data room availability right before saving
    if (!global.CASIC_ROOM_SCHEDULE || typeof global.CASIC_ROOM_SCHEDULE.checkRescheduleAvailability !== 'function') {
      return {
        ok: false,
        isDataError: true,
        errorCode: 'SCHEDULE_ENGINE_UNAVAILABLE',
        error: 'Bộ kiểm tra lịch phòng không sẵn sàng. Vui lòng tải lại trang và thử lại.'
      };
    }

    const avail = global.CASIC_ROOM_SCHEDULE.checkRescheduleAvailability({
      facilityId: full.facilityId,
      roomId: full.roomId,
      date: newDate,
      startTime: newStartTime,
      endTime: newEndTime,
      excludeBookingId: rawBooking.id,
      excludeBookingCode: rawBooking.code,
      nowDate: now
    });

    if (!avail.ok) {
      return {
        ok: false,
        isConflict: Boolean(avail.isConflict),
        isDataError: Boolean(avail.isDataError),
        errorCode: avail.errorCode || (avail.isConflict ? 'TIME_CONFLICT' : 'INVALID_SLOT'),
        error: avail.reason
      };
    }

    // 7. Build immutable change request record (preserving original schedule completely)
    const nowIso = now.toISOString();
    const changeReq = {
      id: 'chg-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      bookingId: rawBooking.id,
      bookingCode: rawBooking.code,
      facilityId: full.facilityId,
      facilityName: full.facilityName,
      facilityAddress: full.facilityAddress,
      roomId: full.roomId,
      roomName: full.roomName,
      originalDate: full.date,
      originalDateDisplay: full.dateDisplay,
      originalStartTime: full.startTime,
      originalEndTime: full.endTime,
      originalTimeRange: full.timeRange,
      originalBookingStatus: rawBooking.status,
      proposedDate: newDate,
      proposedDateDisplay: formatDisplayDate(newDate),
      proposedStartTime: newStartTime,
      proposedEndTime: newEndTime,
      proposedTimeRange: newStartTime + ' – ' + newEndTime,
      proposedDurationMinutes: avail.durationMinutes,
      proposedDurationDisplay: avail.durationDisplay,
      reason: cleanReason,
      status: 'PENDING_CHANGE',
      statusLabel: getStatusLabel('PENDING_CHANGE'),
      requestedAt: nowIso,
      requestedBy: {
        id: actor ? actor.id : null,
        username: actor ? (actor.username || '') : '',
        fullName: (actor && actor.fullName) || full.name || '',
        email: (actor && actor.email) || full.email || ''
      },
      reviewedAt: null,
      reviewedBy: null,
      reviewNote: '',
      storageScope: 'localStorage_frontend_only'
    };

    // 8. Save to dedicated change-requests history + link onto original booking WITHOUT overwriting original time
    const allList = getAllBookings();
    const idx = allList.findIndex(function (b) { return b && b.id === rawBooking.id; });
    if (idx === -1) {
      return { ok: false, errorCode: 'BOOKING_NOT_FOUND', error: 'Lịch đặt gốc không còn tồn tại.' };
    }

    const prevChanges = getAllChangeRequests();
    const nextChanges = [changeReq].concat(prevChanges).slice(0, 200);
    const savedChangesOk = safeSetItem(CHANGE_REQUESTS_KEY, JSON.stringify(nextChanges));
    if (!savedChangesOk) {
      return {
        ok: false,
        errorCode: 'STORAGE_WRITE_FAILED',
        error: 'Không thể lưu yêu cầu đổi lịch vào trình duyệt. Vui lòng kiểm tra dung lượng lưu trữ và thử lại.'
      };
    }

    const target = allList[idx];
    const nextHistory = Array.isArray(target.changeHistory)
      ? [changeReq].concat(target.changeHistory)
      : [changeReq];

    // IMPORTANT: Original date, slot, startTime, endTime, timeRange, status are NEVER overwritten!
    const updatedTarget = Object.assign({}, target, {
      facilityId: target.facilityId || full.facilityId,
      facilityName: target.facilityName || full.facilityName,
      facilityAddress: target.facilityAddress || full.facilityAddress,
      roomId: target.roomId || full.roomId,
      roomName: target.roomName || full.roomName,
      startTime: target.startTime || full.startTime,
      endTime: target.endTime || full.endTime,
      changeStatus: 'PENDING_CHANGE',
      changeRequest: changeReq,
      changeHistory: nextHistory
    });

    allList[idx] = updatedTarget;
    const savedBookingsOk = safeSetItem(CONFIG.storageKey, JSON.stringify(allList));
    if (!savedBookingsOk) {
      // Roll back change requests store so partial unlinked state cannot occur
      safeSetItem(CHANGE_REQUESTS_KEY, JSON.stringify(prevChanges));
      return {
        ok: false,
        errorCode: 'STORAGE_WRITE_FAILED',
        error: 'Không thể cập nhật liên kết yêu cầu đổi lịch. Dữ liệu gốc vẫn được giữ nguyên.'
      };
    }

    memoryBookings = allList.map(function (item) { return Object.assign({}, item); });
    memorySeeded = true;
    safeSetItem(CONFIG.seededFlagKey, '1');
    document.dispatchEvent(new CustomEvent('casic:bookings:updated'));
    global.dispatchEvent(new CustomEvent('casic:room-schedule:updated'));

    // 9. Log real user activity & push personal bell notification
    if (global.CASIC_AUTH_SESSION && typeof global.CASIC_AUTH_SESSION.logActivity === 'function') {
      const actorId = rawBooking.userId || (actor ? actor.id : '');
      if (actorId) {
        global.CASIC_AUTH_SESSION.logActivity(actorId, {
          type: 'BOOKING_CHANGE_REQUESTED',
          category: 'booking',
          title: 'Gửi đề xuất đổi lịch đặt phòng',
          detail: [
            rawBooking.code,
            full.roomName,
            'Đề xuất mới: ' + changeReq.proposedTimeRange + ' ngày ' + changeReq.proposedDateDisplay
          ].filter(Boolean).join(' • '),
          status: 'Chờ xác nhận đổi lịch',
          statusTone: 'pending',
          createdAt: nowIso
        });
      }
    }

    pushPersonalNotification(
      'Đã gửi đề xuất đổi lịch ' + rawBooking.code,
      'Đề xuất mới: ' + changeReq.proposedTimeRange + ' ngày ' + changeReq.proposedDateDisplay + ' (Chờ CASIC xác nhận).'
    );

    return {
      ok: true,
      booking: updatedTarget,
      changeRequest: changeReq
    };
  }

  // Đảm bảo dữ liệu mẫu được seed ngay khi nạp store
  ensureSeeded();

  // Đồng bộ tự động nếu mở nhiều tab cùng lúc
  global.addEventListener('storage', function (e) {
    if (e.key === CONFIG.storageKey || e.key === CHANGE_REQUESTS_KEY) {
      document.dispatchEvent(new CustomEvent('casic:bookings:updated'));
    }
  });

  global.CASIC_BOOKING_STORE = {
    getAllBookings: getAllBookings,
    getBookingById: getBookingById,
    createBooking: createBooking,
    updateBooking: updateBooking,
    cancelBooking: cancelBooking,
    isRoomBooking: isRoomBooking,
    resolveBookingFullRecord: resolveBookingFullRecord,
    buildRescheduleUrl: buildRescheduleUrl,
    verifyBookingOwnership: verifyBookingOwnership,
    getAllChangeRequests: getAllChangeRequests,
    getChangeRequestsByBookingId: getChangeRequestsByBookingId,
    submitChangeRequest: submitChangeRequest,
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
