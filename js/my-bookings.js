(function () {
  'strict';
  const CONFIG = window.BOOKING_CONFIG;
  const STORE = window.CASIC_BOOKING_STORE;
  if (!CONFIG || !STORE) return;

  const state = { view: 'list', status: 'all', staff: 'all', search: '', drawerId: null };
  const el = {
    list: document.getElementById('myBookingsList'),
    banner: document.getElementById('myStatusBanner'),
    status: document.getElementById('myStatusFilter'),
    staff: document.getElementById('myStaffFilter'),
    search: document.getElementById('mySearchFilter'),
    title: document.getElementById('myCalendarTitle')
  };
  const roomImages = {
    'Phòng họp': 'https://estart.vn/uploads/files/369c8674ee084b2caede761b5db30027_photo_2026-09-15_09-42-02.jpg',
    'CASIC Services Hub': 'https://estart.vn/uploads/files/369c8674ee084b2caede761b5db30027_photo_2026-09-15_09-42-02.jpg',
    'CASIC Local Hub': 'https://estart.vn/uploads/files/7506be37e476-7ac-48a9-94ae-fb90e0bbd8a0_IMG_20260915_094533.jpg',
    'Hội trường': 'https://estart.vn/uploads/files/b4681b2f796f4a19868d2e251ecc2a47_photo_2026-09-15_09-41-58.jpg'
  };

  function pad(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dateOf(b) { return STORE.buildLocalDateTime(b.date, b.slot || '08:00'); }
  function labelStatus(b) { return STORE.getStatusLabel(b.status); }
  function roomImage(b) {
    if (b.roomImage) return b.roomImage;
    return roomImages[b.roomName] || roomImages['CASIC Services Hub'];
  }

  function getBookings() {
    let bookings = STORE.getAllBookings();
    const session = window.CASIC_AUTH_SESSION && window.CASIC_AUTH_SESSION.getSession
      ? window.CASIC_AUTH_SESSION.getSession() : null;
    if (session && session.role !== 'admin') bookings = bookings.filter(b => b.userId === session.id);
    if (!session) bookings = bookings.filter(b => !b.userId);
    return bookings;
  }

  function filteredBookings() {
    const q = state.search.trim().toLowerCase();
    return getBookings().filter(b => {
      if (state.status !== 'all' && b.status !== state.status) return false;
      if (state.staff !== 'all' && (b.staff || '') !== state.staff) return false;
      if (!q) return true;
      return [b.name, b.phone, b.code].some(v => String(v || '').toLowerCase().includes(q));
    });
  }

  function populateStaff() {
    const names = [...new Set(getBookings().map(b => b.staff).filter(Boolean))].sort();
    el.staff.innerHTML = '<option value="all">Tất cả nhân viên</option>';
    names.forEach(name => el.staff.insertAdjacentHTML('beforeend', '<option value="' +
      name.replace(/"/g, '&quot;') + '">' + name + '</option>'));
  }

  function showSkeleton() {
    el.list.innerHTML = '<div class="bk-skeleton"></div><div class="bk-skeleton"></div><div class="bk-skeleton"></div>';
  }

  function createBadge(status) {
    const badge = document.createElement('span');
    badge.className = 'bk-badge bk-badge--' + status;
    badge.textContent = STORE.getStatusLabel(status);
    return badge;
  }

  function createListCard(b) {
    const card = document.createElement('article');
    card.className = 'bk-my-card';
    const main = document.createElement('div');
    main.className = 'bk-my-card__main';
    const left = document.createElement('div');
    left.className = 'bk-my-card__left';
    const d = dateOf(b);
    const date = document.createElement('div');
    date.className = 'bk-date-block';
    date.innerHTML = '<span class="bk-date-block__day">' + pad(d.getDate()) +
      '</span><span class="bk-date-block__month">Th' + pad(d.getMonth() + 1) + '</span>';
    const info = document.createElement('div');
    info.className = 'bk-my-card__info';
    const top = document.createElement('div');
    top.className = 'bk-my-card__top';
    const h = document.createElement('h2');
    h.className = 'bk-my-card__topic';
    h.textContent = b.topic || b.roomName || 'Lịch tư vấn';
    top.append(h, createBadge(b.status));
    const meta = document.createElement('div');
    meta.className = 'bk-my-card__meta';
    meta.textContent = pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() +
      ' • ' + (b.timeRange || STORE.formatSlotRange(b.slot)) + ' • ' + (b.staff || 'Chưa phân công');
    const sub = document.createElement('div');
    sub.className = 'bk-my-card__sub';
    sub.textContent = 'Mã: ' + b.code + ' • ' + b.name + ' • ' + (b.phone || '') +
      (b.roomName ? ' • ' + b.roomName : '');
    info.append(top, meta, sub);
    left.append(date, info);
    const actions = document.createElement('div');
    actions.className = 'bk-my-card__actions';
    const detail = document.createElement('button');
    detail.type = 'button';
    detail.className = 'bk-btn bk-btn--outline bk-btn--sm';
    detail.textContent = 'Xem chi tiết';
    detail.onclick = () => openDrawer(b.id);
    actions.append(detail);
    main.append(left, actions);
    card.append(main);
    return card;
  }

  function renderList(bookings) {
    el.title.textContent = 'Danh sách lịch hẹn';
    el.list.innerHTML = '';
    if (!bookings.length) {
      el.list.innerHTML = '<div class="bk-empty"><h2 class="bk-empty__title">Không có lịch hẹn phù hợp</h2>' +
        '<p class="bk-empty__desc">Thử thay đổi bộ lọc hoặc tìm kiếm khác.</p></div>';
      return;
    }
    bookings.sort((a, b) => dateOf(a) - dateOf(b)).forEach(b => el.list.append(createListCard(b)));
  }

  function monthDays(anchor) {
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const start = new Date(first);
    start.setDate(first.getDate() - ((first.getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start); d.setDate(start.getDate() + i); return d;
    });
  }

  function eventButton(b) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bk-calendar-event';
    button.textContent = (b.slot || '') + ' • ' + (b.name || b.topic);
    button.onclick = () => openDrawer(b.id);
    return button;
  }

  function renderMonth(bookings) {
    el.title.textContent = 'Lịch tháng';
    el.list.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'bk-calendar-grid';
    monthDays(new Date()).forEach(d => {
      const cell = document.createElement('div');
      cell.className = 'bk-day-cell' + (d.getMonth() !== new Date().getMonth() ? ' is-outside' : '');
      const head = document.createElement('div');
      head.className = 'bk-day-cell__date';
      head.innerHTML = '<span>' + d.getDate() + '</span><span>T' + (d.getMonth() + 1) + '</span>';
      cell.append(head);
      bookings.filter(b => b.date === iso(d)).forEach(b => cell.append(eventButton(b)));
      grid.append(cell);
    });
    el.list.append(grid);
  }

  function renderWeek(bookings) {
    el.title.textContent = 'Lịch tuần';
    el.list.innerHTML = '';
    const today = new Date();
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return d; });
    const grid = document.createElement('div');
    grid.className = 'bk-week-grid';
    grid.append(document.createElement('div'));
    days.forEach(d => {
      const h = document.createElement('div');
      h.className = 'bk-day-cell__date';
      h.innerHTML = '<span>' + ['T2','T3','T4','T5','T6','T7','CN'][days.indexOf(d)] + '</span><span>' + d.getDate() + '/' + (d.getMonth()+1) + '</span>';
      grid.append(h);
    });
    (CONFIG.slots || []).forEach(slot => {
      const time = document.createElement('div');
      time.className = 'bk-week-time';
      time.textContent = slot.time;
      grid.append(time);
      days.forEach(d => {
        const cell = document.createElement('div');
        cell.className = 'bk-week-slot';
        bookings.filter(b => b.date === iso(d) && b.slot === slot.time).forEach(b => cell.append(eventButton(b)));
        grid.append(cell);
      });
    });
    el.list.append(grid);
  }

  function render() {
    showSkeleton();
    setTimeout(() => {
      const bookings = filteredBookings();
      if (state.view === 'month') renderMonth(bookings);
      else if (state.view === 'week') renderWeek(bookings);
      else renderList(bookings);
    }, 180);
  }

  function openDrawer(id) {
    const b = getBookings().find(x => x.id === id);
    if (!b) return;
    state.drawerId = id;
    document.querySelector('.bk-drawer-backdrop')?.remove();
    const backdrop = document.createElement('div');
    backdrop.className = 'bk-drawer-backdrop';
    const drawer = document.createElement('aside');
    drawer.className = 'bk-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    const conflict = getBookings().filter(x => x.id !== b.id && x.date === b.date && x.slot === b.slot);
    drawer.innerHTML =
      '<div class="bk-drawer__head"><div><span class="bk-eyebrow">CHI TIẾT LỊCH ' + b.code + '</span>' +
      '<h2>' + (b.topic || b.roomName || 'Lịch tư vấn') + '</h2></div>' +
      '<button type="button" class="bk-drawer__close" aria-label="Đóng">×</button></div>' +
      '<img class="bk-drawer__room" src="' + roomImage(b) + '" alt="' + (b.roomName || 'Không gian đặt lịch') + '">' +
      '<dl class="bk-drawer__grid"><div><dt>Khách hàng</dt><dd>' + b.name + '</dd></div>' +
      '<div><dt>Số điện thoại</dt><dd>' + (b.phone || '—') + '</dd></div>' +
      '<div><dt>Thời gian</dt><dd>' + STORE.formatDisplayDate(b.date) + ' • ' + STORE.formatSlotRange(b.slot) + '</dd></div>' +
      '<div><dt>Hình thức</dt><dd>' + (b.mode === 'online' ? 'Online' : 'Trực tiếp') + '</dd></div>' +
      '<div><dt>Tư vấn viên</dt><dd>' + (b.staff || 'Chưa phân công') + '</dd></div>' +
      '<div><dt>Trạng thái</dt><dd>' + labelStatus(b) + '</dd></div>' +
      '<div><dt>Không gian</dt><dd>' + (b.roomName || '—') + '</dd></div>' +
      '<div><dt>Ghi chú</dt><dd>' + (b.note || '—') + '</dd></div></dl>' +
      '<div class="bk-conflict ' + (conflict.length ? 'is-visible' : '') + '">Cảnh báo trùng lịch: khung giờ này còn lịch hẹn khác. Vui lòng kiểm tra trước khi xác nhận.</div>' +
      '<div class="bk-drawer__actions">' +
      '<button type="button" class="bk-action-primary" data-op="confirm">Xác nhận lịch</button>' +
      '<button type="button" class="bk-action-warning" data-op="cancel-confirm">Xác nhận hủy</button>' +
      '<button type="button" class="bk-action-danger" data-op="reject">Từ chối</button>' +
      '<button type="button" class="bk-action-warning" data-op="reschedule">Dời lịch</button>' +
      '<button type="button" class="bk-action-muted" data-op="archive">Lưu trữ</button>' +
      '<button type="button" class="bk-action-danger" data-op="delete">Xóa lịch</button></div>';
    backdrop.addEventListener('click', closeDrawer);
    drawer.querySelector('.bk-drawer__close').onclick = closeDrawer;
    drawer.querySelectorAll('[data-op]').forEach(button => button.onclick = () => handleAction(b, button.dataset.op));
    document.body.append(backdrop, drawer);
  }

  function closeDrawer() {
    state.drawerId = null;
    document.querySelector('.bk-drawer')?.remove();
    document.querySelector('.bk-drawer-backdrop')?.remove();
  }

  function toast(message, error) {
    el.banner.hidden = false;
    el.banner.className = 'bk-banner ' + (error ? 'bk-banner--error' : 'bk-banner--info');
    el.banner.textContent = message;
  }

  function handleAction(b, op) {
    if (op === 'reschedule') {
      window.location.href = typeof STORE.buildRescheduleUrl === 'function'
        ? STORE.buildRescheduleUrl(b) : ('dat-lich.html?edit=' + encodeURIComponent(b.id));
      return;
    }
    if (op === 'delete' && !window.confirm('Xóa lịch hẹn ' + b.code + '? Hành động này không thể hoàn tác.')) return;
    if (op === 'reject') {
      const reason = window.prompt('Nhập lý do từ chối (bắt buộc):');
      if (!reason || !reason.trim()) { toast('Cần nhập lý do ngắn trước khi từ chối lịch.', true); return; }
    }
    if (op === 'confirm') b.status = 'confirmed';
    if (op === 'cancel-confirm') b.status = 'canceled';
    if (op === 'reject') b.status = 'rejected';
    if (op === 'archive') b.status = 'archived';
    if (op === 'delete') {
      const remaining = STORE.getAllBookings().filter(x => x.id !== b.id);
      localStorage.setItem(CONFIG.storageKey, JSON.stringify(remaining));
      document.dispatchEvent(new CustomEvent('casic:bookings:updated'));
      closeDrawer(); toast('Đã xóa lịch hẹn ' + b.code + '.', false); render(); return;
    }
    const all = STORE.getAllBookings().map(x => x.id === b.id ? b : x);
    localStorage.setItem(CONFIG.storageKey, JSON.stringify(all));
    document.dispatchEvent(new CustomEvent('casic:bookings:updated'));
    closeDrawer();
    toast(op === 'reject' ? 'Đã từ chối lịch và lưu lý do.' : 'Đã cập nhật lịch hẹn ' + b.code + '.', false);
    render();
  }

  document.querySelectorAll('.bk-view-btn').forEach(button => button.onclick = () => {
    document.querySelectorAll('.bk-view-btn').forEach(b => { b.classList.remove('is-active'); b.setAttribute('aria-pressed', 'false'); });
    button.classList.add('is-active');
    button.setAttribute('aria-pressed', 'true');
    state.view = button.dataset.view;
    render();
  });
  el.status.onchange = () => { state.status = el.status.value; render(); };
  el.staff.onchange = () => { state.staff = el.staff.value; render(); };
  el.search.oninput = () => { state.search = el.search.value; render(); };
  document.addEventListener('casic:bookings:updated', render);
  window.addEventListener('storage', render);

  populateStaff();
  render();
})();
