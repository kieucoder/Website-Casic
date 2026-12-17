/* ============================================================================
   CASIC.VN — USER PROFILE PAGE CONTROLLER (js/profile.js)
   - Enforces strict authentication guard: redirects unauthenticated users to
     tai-khoan.html?mode=login&redirect=ho-so.html
   - Strictly scopes all profile data, booking statistics, and activity logs to
     the active session's User ID (zero cross-user leakage)
   - Manages 4 SPA-style tabs inside ho-so.html:
       1) Tổng quan tài khoản (overview + real booking stats)
       2) Thông tin cá nhân (view/edit mode, avatar upload, strict validation,
          immutable User ID / role / created_at)
       3) Bảo mật tài khoản (change password with show/hide, complexity rules,
          no plaintext display of current password)
       4) Lịch sử hoạt động (real recorded actions only, newest first)
   - Zero innerHTML with untrusted user data (safe DOM creation + textContent)
   ============================================================================ */

(function () {
  'use strict';

  var AUTH = window.CASIC_AUTH_SESSION;
  var AH = window.CASIC_USER_ACTIVITY_HISTORY;
  var BOOKINGS_KEY = 'casic_bookings';
  var VALID_TABS = ['overview', 'info', 'rooms', 'consults', 'events', 'activity', 'security'];
  var ACTIVITY_TAB_MAP = {
    rooms: { type: 'room', title: 'Lịch đặt phòng', desc: 'Theo dõi toàn bộ yêu cầu đặt phòng họp và không gian làm việc của bạn tại CASIC.' },
    consults: { type: 'consult', title: 'Lịch tư vấn', desc: 'Theo dõi các yêu cầu đăng ký tư vấn khởi nghiệp, công nghệ và chuyên gia tại CASIC.' },
    events: { type: 'event', title: 'Sự kiện đã đăng ký', desc: 'Danh sách các sự kiện, hội thảo và chương trình đổi mới sáng tạo bạn đã đăng ký.' },
    activity: { type: 'all', title: 'Lịch sử hoạt động', desc: 'Theo dõi và quản lý toàn bộ lịch sử đăng ký sự kiện, đặt phòng và đặt lịch tư vấn tại CASIC.' }
  };

  var ICON_EYE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>' +
      '<circle cx="12" cy="12" r="3"/>' +
    '</svg>';

  var ICON_EYE_OFF =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>' +
      '<path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>' +
      '<line x1="1" y1="1" x2="23" y2="23"/>' +
    '</svg>';

  var ACTIVITY_ICONS = {
    ACCOUNT_CREATED: '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/>',
    LOGIN: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/>',
    LOGOUT: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    PROFILE_UPDATED: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    PASSWORD_CHANGED: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    BOOKING_ROOM: '<path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>',
    BOOKING_CONSULT: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    BOOKING_EVENT: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    BOOKING_CANCELED: '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>'
  };

  function createSvg(pathsHtml) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = pathsHtml;
    return svg;
  }

  function renderAvatarInto(el, profile, overrideAvatar) {
    if (!el || !profile) return;
    var av = overrideAvatar !== undefined ? overrideAvatar : profile.avatar;
    el.textContent = '';
    if (av && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(av)) {
      var img = document.createElement('img');
      img.src = av;
      img.alt = 'Ảnh đại diện ' + (profile.fullName || '');
      el.appendChild(img);
    } else {
      el.textContent = AUTH.computeInitials(profile.fullName || profile.username);
    }
  }

  function readBookingsForUser(userId) {
    if (!userId) return [];
    try {
      var raw = window.localStorage.getItem(BOOKINGS_KEY);
      if (!raw) return [];
      var list = JSON.parse(raw);
      if (!Array.isArray(list)) return [];
      return list.filter(function (b) {
        return b && String(b.userId || '') === String(userId);
      });
    } catch (_) {
      return [];
    }
  }

  function computeUserBookingStats(userId) {
    if (AH && typeof AH.computeStats === 'function') {
      var st = AH.computeStats(userId);
      return {
        total: st.totalActivities,
        rooms: st.roomBookingsTotal,
        consults: st.consultBookingsTotal,
        events: st.eventRegistrationsTotal,
        pending: st.pendingCount,
        confirmed: st.confirmedCount + st.completedCount
      };
    }
    var list = readBookingsForUser(userId);
    var rooms = 0;
    var consults = 0;
    var pending = 0;
    var confirmed = 0;

    list.forEach(function (b) {
      var stype = String(b.serviceType || '').toLowerCase();
      if (stype === 'room') {
        rooms += 1;
      } else if (stype === 'consult' || stype === 'consultation' || !stype) {
        consults += 1;
      }

      var st2 = String(b.status || '').toLowerCase();
      if (st2 === 'pending') pending += 1;
      if (st2 === 'confirmed' || st2 === 'completed' || st2 === 'done') confirmed += 1;
    });

    return {
      total: list.length,
      rooms: rooms,
      consults: consults,
      pending: pending,
      confirmed: confirmed
    };
  }

  function initProfilePage() {
    var guardEl = document.getElementById('prfAuthGuard');
    var workspaceEl = document.getElementById('prfWorkspace');

    if (!AUTH || typeof AUTH.getSession !== 'function') {
      if (guardEl) guardEl.hidden = false;
      return;
    }

    var session = AUTH.getSession();
    if (!session || !session.id) {
      if (guardEl) guardEl.hidden = false;
      if (workspaceEl) workspaceEl.hidden = true;
      var currentRel = 'ho-so.html' + (window.location.search || '') + (window.location.hash || '');
      AUTH.saveReturnUrl(currentRel);
      window.location.replace('tai-khoan.html?mode=login&redirect=' + encodeURIComponent(currentRel));
      return;
    }

    if (guardEl) guardEl.hidden = true;
    if (workspaceEl) workspaceEl.hidden = false;

    var state = {
      activeTab: 'overview',
      editingInfo: false,
      draftAvatar: undefined,
      ahType: 'all',
      ahTimeRange: 'all',
      ahDateFrom: '',
      ahDateTo: '',
      ahStatus: 'all',
      ahSearch: '',
      ahPage: 1,
      ahPageSize: 8,
      ahSelectedCode: '',
      ahConfirmCancelCode: ''
    };

    // Element references
    var tabButtons = Array.prototype.slice.call(document.querySelectorAll('[data-prf-tab]'));
    var tabPanes = Array.prototype.slice.call(document.querySelectorAll('[data-prf-pane]'));

    // Sidebar
    var sideAvatar = document.getElementById('prfSideAvatar');
    var sideName = document.getElementById('prfSideName');
    var sideUsername = document.getElementById('prfSideUsername');
    var sideRole = document.getElementById('prfSideRole');
    var sideStatus = document.getElementById('prfSideStatus');
    var btnSideLogout = document.getElementById('btnSideLogout');

    // Overview
    var ovAvatar = document.getElementById('prfOvAvatar');
    var ovFullName = document.getElementById('prfOvFullName');
    var ovRoleBadge = document.getElementById('prfOvRoleBadge');
    var ovStatusBadge = document.getElementById('prfOvStatusBadge');
    var ovUsername = document.getElementById('prfOvUsername');
    var ovEmail = document.getElementById('prfOvEmail');
    var btnOvQuickEdit = document.getElementById('btnOvQuickEdit');

    var statsUserIdInline = document.getElementById('prfStatsUserIdInline');
    var statRooms = document.getElementById('prfStatRooms');
    var statConsults = document.getElementById('prfStatConsults');
    var statPending = document.getElementById('prfStatPending');
    var statConfirmed = document.getElementById('prfStatConfirmed');

    var ovMetaName = document.getElementById('prfOvMetaName');
    var ovMetaUsername = document.getElementById('prfOvMetaUsername');
    var ovMetaEmail = document.getElementById('prfOvMetaEmail');
    var ovMetaPhone = document.getElementById('prfOvMetaPhone');
    var ovMetaId = document.getElementById('prfOvMetaId');
    var ovMetaRole = document.getElementById('prfOvMetaRole');
    var ovMetaStatus = document.getElementById('prfOvMetaStatus');
    var ovMetaCreatedAt = document.getElementById('prfOvMetaCreatedAt');
    var ovMetaLastLogin = document.getElementById('prfOvMetaLastLogin');

    // Personal Info Form
    var formProfileInfo = document.getElementById('formProfileInfo');
    var infoBanner = document.getElementById('prfInfoBanner');
    var btnProfileEdit = document.getElementById('btnProfileEdit');
    var btnProfileSave = document.getElementById('btnProfileSave');
    var btnProfileCancel = document.getElementById('btnProfileCancel');
    var editActions = document.getElementById('prfEditActions');
    var editAvatarPreview = document.getElementById('prfEditAvatarPreview');
    var avatarControls = document.getElementById('prfAvatarControls');
    var avatarInput = document.getElementById('prfAvatarInput');
    var btnRemoveAvatar = document.getElementById('btnRemoveAvatar');
    var errAvatar = document.getElementById('errPrfAvatar');

    var infoFields = {
      fullName: { input: document.getElementById('prfFullName'), err: document.getElementById('errPrfFullName') },
      username: { input: document.getElementById('prfUsername'), err: document.getElementById('errPrfUsername') },
      email: { input: document.getElementById('prfEmail'), err: document.getElementById('errPrfEmail') },
      phone: { input: document.getElementById('prfPhone'), err: document.getElementById('errPrfPhone') },
      dob: { input: document.getElementById('prfDob'), err: document.getElementById('errPrfDob') },
      gender: { input: document.getElementById('prfGender'), err: document.getElementById('errPrfGender') },
      address: { input: document.getElementById('prfAddress'), err: document.getElementById('errPrfAddress') }
    };

    var readonlyId = document.getElementById('prfReadonlyId');
    var readonlyRole = document.getElementById('prfReadonlyRole');
    var readonlyCreatedAt = document.getElementById('prfReadonlyCreatedAt');

    // Security / Password Form
    var formChangePassword = document.getElementById('formChangePassword');
    var secBanner = document.getElementById('prfSecBanner');
    var secCurrentPw = document.getElementById('secCurrentPw');
    var secNewPw = document.getElementById('secNewPw');
    var secConfirmPw = document.getElementById('secConfirmPw');
    var errSecCurrentPw = document.getElementById('errSecCurrentPw');
    var errSecNewPw = document.getElementById('errSecNewPw');
    var errSecConfirmPw = document.getElementById('errSecConfirmPw');
    var btnResetPasswordForm = document.getElementById('btnResetPasswordForm');
    var pwRuleItems = Array.prototype.slice.call(document.querySelectorAll('[data-pw-rule]'));

    // Activity History (Unified Event + Room + Consulting)
    var actCount = document.getElementById('prfActCount');
    var ahHeading = document.getElementById('prfAhHeading');
    var ahDesc = document.getElementById('prfAhDesc');
    var ahBanner = document.getElementById('prfAhBanner');
    var ahStatEvents = document.getElementById('prfAhStatEvents');
    var ahStatEventsSub = document.getElementById('prfAhStatEventsSub');
    var ahStatRooms = document.getElementById('prfAhStatRooms');
    var ahStatRoomsSub = document.getElementById('prfAhStatRoomsSub');
    var ahStatConsults = document.getElementById('prfAhStatConsults');
    var ahStatConsultsSub = document.getElementById('prfAhStatConsultsSub');
    var ahStatTotal = document.getElementById('prfAhStatTotal');
    var ahStatTotalSub = document.getElementById('prfAhStatTotalSub');
    var ahTypeBtns = Array.prototype.slice.call(document.querySelectorAll('[data-ah-type]'));
    var ahSearchIn = document.getElementById('prfAhSearch');
    var ahTimeRangeSel = document.getElementById('prfAhTimeRange');
    var ahStatusSel = document.getElementById('prfAhStatus');
    var ahResetBtn = document.getElementById('prfAhResetFilters');
    var ahCustomDates = document.getElementById('prfAhCustomDates');
    var ahDateFromIn = document.getElementById('prfAhDateFrom');
    var ahDateToIn = document.getElementById('prfAhDateTo');
    var ahDetailPanel = document.getElementById('prfAhDetailPanel');
    var ahTableWrap = document.getElementById('prfAhTableWrap');
    var ahTableBody = document.getElementById('prfAhTableBody');
    var ahEmpty = document.getElementById('prfAhEmpty');
    var ahPagination = document.getElementById('prfAhPagination');

    function showBanner(el, tone, text) {
      if (!el) return;
      el.hidden = false;
      el.className = 'prf-banner prf-banner--' + (tone || 'info');
      el.textContent = text;
    }

    function hideBanner(el) {
      if (!el) return;
      el.hidden = true;
      el.textContent = '';
    }

    function setFieldErr(inputEl, errEl, msg) {
      if (inputEl) inputEl.classList.toggle('is-invalid', Boolean(msg));
      if (errEl) errEl.textContent = msg || '';
    }

    function clearInfoErrors() {
      Object.keys(infoFields).forEach(function (k) {
        setFieldErr(infoFields[k].input, infoFields[k].err, '');
      });
      if (errAvatar) errAvatar.textContent = '';
    }

    function clearSecurityErrors() {
      setFieldErr(secCurrentPw, errSecCurrentPw, '');
      setFieldErr(secNewPw, errSecNewPw, '');
      setFieldErr(secConfirmPw, errSecConfirmPw, '');
    }

    function getProfileOrRedirect() {
      var p = AUTH.getCurrentUserProfile();
      if (!p || !p.id) {
        window.location.replace('tai-khoan.html?mode=login&redirect=ho-so.html');
        return null;
      }
      return p;
    }

    /* ------------------------------------------------------------------------
       RENDER ALL SECTIONS FROM CURRENT AUTHENTICATED USER PROFILE
       ------------------------------------------------------------------------ */
    function renderOverviewAndSidebar(profile) {
      var roleLabel = AUTH.ROLE_LABELS[profile.role] || 'Khách hàng';
      var statusLabel = AUTH.STATUS_LABELS[profile.status] || 'Đang hoạt động';
      var createdFormatted = AUTH.formatDateTimeVN(profile.created_at) || 'Chưa cập nhật';
      var lastLoginFormatted = AUTH.formatDateTimeVN(profile.last_login_at) || 'Chưa ghi nhận';

      // Sidebar
      renderAvatarInto(sideAvatar, profile);
      if (sideName) sideName.textContent = profile.fullName || profile.username;
      if (sideUsername) sideUsername.textContent = '@' + profile.username;
      if (sideRole) {
        sideRole.textContent = roleLabel;
        sideRole.className = 'prf-pill ' + (profile.role === 'admin' ? 'prf-pill--amber' : 'prf-pill--blue');
      }
      if (sideStatus) sideStatus.textContent = statusLabel;

      // Overview Hero Card
      renderAvatarInto(ovAvatar, profile);
      if (ovFullName) ovFullName.textContent = profile.fullName || profile.username;
      if (ovRoleBadge) {
        ovRoleBadge.textContent = roleLabel;
        ovRoleBadge.className = 'prf-pill ' + (profile.role === 'admin' ? 'prf-pill--amber' : 'prf-pill--blue');
      }
      if (ovStatusBadge) {
        ovStatusBadge.textContent = statusLabel;
        ovStatusBadge.className = 'prf-pill ' + (profile.status === 'ACTIVE' ? 'prf-pill--green' : 'prf-pill--red');
      }
      if (ovUsername) ovUsername.textContent = '@' + profile.username;
      if (ovEmail) ovEmail.textContent = profile.email || 'Chưa cập nhật';

      // Booking Statistics strictly for this User ID
      var stats = computeUserBookingStats(profile.id);
      if (statsUserIdInline) statsUserIdInline.textContent = profile.id;
      if (statRooms) statRooms.textContent = String(stats.rooms);
      if (statConsults) statConsults.textContent = String(stats.consults);
      if (statPending) statPending.textContent = String(stats.pending);
      if (statConfirmed) statConfirmed.textContent = String(stats.confirmed);

      // Overview Metadata Grid
      if (ovMetaName) ovMetaName.textContent = profile.fullName || 'Chưa cập nhật';
      if (ovMetaUsername) ovMetaUsername.textContent = profile.username;
      if (ovMetaEmail) ovMetaEmail.textContent = profile.email || 'Chưa cập nhật';
      if (ovMetaPhone) ovMetaPhone.textContent = profile.phone || 'Chưa cập nhật';
      if (ovMetaId) ovMetaId.textContent = profile.id;
      if (ovMetaRole) ovMetaRole.textContent = roleLabel;
      if (ovMetaStatus) ovMetaStatus.textContent = statusLabel;
      if (ovMetaCreatedAt) ovMetaCreatedAt.textContent = createdFormatted;
      if (ovMetaLastLogin) ovMetaLastLogin.textContent = lastLoginFormatted;
    }

    function populateInfoForm(profile) {
      state.draftAvatar = undefined;
      renderAvatarInto(editAvatarPreview, profile);
      if (infoFields.fullName.input) infoFields.fullName.input.value = profile.fullName || '';
      if (infoFields.username.input) infoFields.username.input.value = profile.username || '';
      if (infoFields.email.input) infoFields.email.input.value = profile.email || '';
      if (infoFields.phone.input) infoFields.phone.input.value = profile.phone || '';
      if (infoFields.dob.input) infoFields.dob.input.value = profile.dob || '';
      if (infoFields.gender.input) infoFields.gender.input.value = profile.gender || '';
      if (infoFields.address.input) infoFields.address.input.value = profile.address || '';

      if (readonlyId) readonlyId.value = profile.id || '';
      if (readonlyRole) readonlyRole.value = AUTH.ROLE_LABELS[profile.role] || 'Khách hàng';
      if (readonlyCreatedAt) readonlyCreatedAt.value = AUTH.formatDateTimeVN(profile.created_at) || 'Chưa cập nhật';

      if (btnRemoveAvatar) {
        btnRemoveAvatar.hidden = !profile.avatar;
      }
      if (avatarInput) avatarInput.value = '';
    }

    function setEditMode(isEditing) {
      state.editingInfo = Boolean(isEditing);
      Object.keys(infoFields).forEach(function (k) {
        if (infoFields[k].input) infoFields[k].input.disabled = !state.editingInfo;
      });
      if (btnProfileEdit) btnProfileEdit.hidden = state.editingInfo;
      if (editActions) editActions.hidden = !state.editingInfo;
      if (avatarControls) avatarControls.hidden = !state.editingInfo;

      if (state.editingInfo) {
        hideBanner(infoBanner);
        clearInfoErrors();
        var curProfile = getProfileOrRedirect();
        if (curProfile && btnRemoveAvatar) {
          var activeAv = state.draftAvatar !== undefined ? state.draftAvatar : curProfile.avatar;
          btnRemoveAvatar.hidden = !activeAv;
        }
        if (infoFields.fullName.input) infoFields.fullName.input.focus();
      }
    }

    function syncAhTypeChips() {
      ahTypeBtns.forEach(function (btn) {
        var active = (btn.getAttribute('data-ah-type') || 'all') === state.ahType;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }

    function renderActivityDetailPanel(item, profile) {
      if (!ahDetailPanel) return;
      if (!item) {
        ahDetailPanel.hidden = true;
        ahDetailPanel.textContent = '';
        return;
      }

      ahDetailPanel.hidden = false;
      ahDetailPanel.textContent = '';

      // Header
      var head = document.createElement('div');
      head.className = 'prf-ah-detail__head';

      var headLeft = document.createElement('div');
      var typeBadge = document.createElement('span');
      typeBadge.className = 'prf-ah-type-badge prf-ah-type-badge--' + item.type;
      typeBadge.textContent = item.typeMeta.label;
      headLeft.appendChild(typeBadge);

      var titleEl = document.createElement('h3');
      titleEl.className = 'prf-ah-detail__title';
      titleEl.textContent = item.title || item.code;
      headLeft.appendChild(titleEl);

      var headRight = document.createElement('div');
      headRight.style.display = 'flex';
      headRight.style.alignItems = 'center';
      headRight.style.gap = '8px';

      var stBadge = document.createElement('span');
      stBadge.className = 'prf-ah-status prf-ah-status--' + item.statusMeta.tone;
      stBadge.textContent = item.statusMeta.label;
      headRight.appendChild(stBadge);

      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'prf-ah-view-btn';
      closeBtn.textContent = 'Đóng chi tiết';
      closeBtn.addEventListener('click', function () {
        state.ahSelectedCode = '';
        state.ahConfirmCancelCode = '';
        renderActivityHistory(profile);
      });
      headRight.appendChild(closeBtn);

      head.appendChild(headLeft);
      head.appendChild(headRight);
      ahDetailPanel.appendChild(head);

      // Detail fields by exact activity type
      var fields = [];
      if (item.type === 'event') {
        fields = [
          { label: 'Mã đăng ký', value: item.code },
          { label: 'Trạng thái đăng ký', value: item.statusMeta.label },
          { label: 'Tên sự kiện', value: item.title || '—', full: true },
          { label: 'Ngày diễn ra', value: item.scheduleDateDisplay || AH.formatDateVN(item.scheduleDate) || 'Theo lịch công bố' },
          { label: 'Thời gian', value: item.timeRange || 'Theo lịch công bố' },
          { label: 'Địa điểm', value: item.location || 'TP. Cần Thơ', full: true },
          { label: 'Ngày đăng ký', value: AH.formatDateTimeVN(item.createdAt) },
          { label: 'Người đăng ký', value: item.fullName || profile.fullName || '—' }
        ];
      } else if (item.type === 'room') {
        fields = [
          { label: 'Mã đặt phòng', value: item.code },
          { label: 'Trạng thái xác nhận', value: item.statusMeta.label },
          { label: 'Tên cơ sở', value: item.facilityName || 'CASIC TP. Cần Thơ' },
          { label: 'Tên phòng', value: item.roomName || item.title || '—' },
          { label: 'Ngày sử dụng', value: item.scheduleDateDisplay || AH.formatDateVN(item.scheduleDate) },
          { label: 'Giờ bắt đầu – Giờ kết thúc', value: (item.startTime && item.endTime) ? (item.startTime + ' – ' + item.endTime) : (item.timeRange || '—') },
          { label: 'Mục đích sử dụng', value: item.purpose || item.note || 'Chưa ghi chú', full: true },
          { label: 'Ngày gửi yêu cầu', value: AH.formatDateTimeVN(item.createdAt) },
          { label: 'Phản hồi từ CASIC', value: item.adminNote || 'Đang cập nhật theo tiến độ xử lý' }
        ];
      } else {
        fields = [
          { label: 'Mã yêu cầu', value: item.code },
          { label: 'Trạng thái xử lý', value: item.statusMeta.label },
          { label: 'Loại tư vấn', value: item.consultType || item.title || 'Tư vấn chuyên gia CASIC' },
          { label: 'Chuyên gia phụ trách', value: item.advisorName || 'Đang phân công chuyên gia phù hợp' },
          { label: 'Ngày tư vấn', value: item.scheduleDateDisplay || AH.formatDateVN(item.scheduleDate) },
          { label: 'Giờ tư vấn', value: item.timeRange || (item.startTime ? (item.startTime + (item.endTime ? ' – ' + item.endTime : '')) : '—') },
          { label: 'Nội dung yêu cầu', value: item.note || 'Chưa bổ sung nội dung chi tiết', full: true },
          { label: 'Ngày đăng ký', value: AH.formatDateTimeVN(item.createdAt) },
          { label: 'Phản hồi / Kết quả', value: item.adminNote || 'CASIC sẽ cập nhật khi có kết quả xử lý' }
        ];
      }

      var dl = document.createElement('dl');
      dl.className = 'prf-ah-detail__grid';
      fields.forEach(function (f) {
        var wrap = document.createElement('div');
        wrap.className = 'prf-ah-detail__item' + (f.full ? ' prf-ah-detail__item--full' : '');
        var dt = document.createElement('dt');
        dt.textContent = f.label;
        var dd = document.createElement('dd');
        dd.textContent = f.value || '—';
        wrap.appendChild(dt);
        wrap.appendChild(dd);
        dl.appendChild(wrap);
      });
      ahDetailPanel.appendChild(dl);

      // Footer (Read-only note + Optional Cancel following system rules)
      var foot = document.createElement('div');
      foot.className = 'prf-ah-detail__foot';

      var noteSpan = document.createElement('span');
      noteSpan.style.fontSize = '0.78rem';
      noteSpan.style.color = '#64748B';
      noteSpan.textContent = 'Thông tin đăng ký gốc chỉ được xem tại lịch sử hoạt động để đảm bảo toàn vẹn dữ liệu.';
      foot.appendChild(noteSpan);

      if (item.canCancel) {
        if (state.ahConfirmCancelCode === item.code) {
          var confirmBox = document.createElement('div');
          confirmBox.className = 'prf-ah-cancel-confirm';
          var cTxt = document.createElement('span');
          cTxt.textContent = 'Xác nhận hủy yêu cầu ' + item.code + '?';
          confirmBox.appendChild(cTxt);

          var btnYes = document.createElement('button');
          btnYes.type = 'button';
          btnYes.className = 'prf-btn prf-btn--primary';
          btnYes.style.minHeight = '32px';
          btnYes.style.padding = '0 12px';
          btnYes.style.fontSize = '0.78rem';
          btnYes.textContent = 'Xác nhận hủy';
          btnYes.addEventListener('click', function () {
            var res = AH.cancelActivity(profile.id, item.code);
            state.ahConfirmCancelCode = '';
            if (res.ok) {
              showBanner(ahBanner, 'success', res.message);
              renderAll();
            } else {
              showBanner(ahBanner, 'error', res.message);
            }
          });

          var btnNo = document.createElement('button');
          btnNo.type = 'button';
          btnNo.className = 'prf-ah-view-btn';
          btnNo.textContent = 'Giữ lại';
          btnNo.addEventListener('click', function () {
            state.ahConfirmCancelCode = '';
            renderActivityHistory(profile);
          });

          confirmBox.appendChild(btnYes);
          confirmBox.appendChild(btnNo);
          foot.appendChild(confirmBox);
        } else {
          var cancelBtn = document.createElement('button');
          cancelBtn.type = 'button';
          cancelBtn.className = 'prf-ah-view-btn';
          cancelBtn.style.borderColor = '#FECACA';
          cancelBtn.style.color = '#B91C1C';
          cancelBtn.textContent = 'Hủy yêu cầu';
          cancelBtn.addEventListener('click', function () {
            state.ahConfirmCancelCode = item.code;
            renderActivityHistory(profile);
          });
          foot.appendChild(cancelBtn);
        }
      }

      ahDetailPanel.appendChild(foot);
    }

    function renderActivityHistory(profile) {
      if (!AH || !ahTableBody) return;
      var allItems = AH.getUserActivities(profile.id);
      var stats = AH.computeStats(profile.id, allItems);

      // Update 4 KPI cards
      if (ahStatEvents) ahStatEvents.textContent = String(stats.eventRegistrationsTotal);
      if (ahStatEventsSub) ahStatEventsSub.textContent = stats.distinctEventsCount + ' sự kiện khác nhau';
      if (ahStatRooms) ahStatRooms.textContent = String(stats.roomBookingsTotal);
      if (ahStatRoomsSub) ahStatRoomsSub.textContent = stats.roomActiveCount + ' đang xử lý / xác nhận';
      if (ahStatConsults) ahStatConsults.textContent = String(stats.consultBookingsTotal);
      if (ahStatConsultsSub) ahStatConsultsSub.textContent = stats.consultActiveCount + ' đang xử lý / xác nhận';
      if (ahStatTotal) ahStatTotal.textContent = String(stats.totalActivities);
      if (ahStatTotalSub) ahStatTotalSub.textContent = 'Đã xác nhận & hoàn thành: ' + (stats.confirmedCount + stats.completedCount);

      syncAhTypeChips();
      if (ahCustomDates) ahCustomDates.hidden = state.ahTimeRange !== 'custom';

      var filtered = AH.filterActivities(allItems, {
        type: state.ahType,
        status: state.ahStatus,
        timeRange: state.ahTimeRange,
        dateFrom: state.ahDateFrom,
        dateTo: state.ahDateTo,
        q: state.ahSearch
      });

      if (actCount) {
        actCount.textContent = filtered.length + ' hoạt động';
      }

      // Render Detail Panel if selected code still exists in user's own list
      var selectedItem = state.ahSelectedCode
        ? allItems.find(function (x) { return x.code === state.ahSelectedCode; })
        : null;
      if (!selectedItem) state.ahSelectedCode = '';
      renderActivityDetailPanel(selectedItem, profile);

      // Pagination math
      var totalPages = Math.max(1, Math.ceil(filtered.length / state.ahPageSize));
      if (state.ahPage > totalPages) state.ahPage = totalPages;
      if (state.ahPage < 1) state.ahPage = 1;
      var startIdx = (state.ahPage - 1) * state.ahPageSize;
      var pageItems = filtered.slice(startIdx, startIdx + state.ahPageSize);

      ahTableBody.textContent = '';

      if (filtered.length === 0) {
        if (ahTableWrap) ahTableWrap.hidden = true;
        if (ahPagination) ahPagination.hidden = true;
        if (ahEmpty) {
          ahEmpty.hidden = false;
          ahEmpty.textContent = allItems.length === 0
            ? 'Tài khoản của bạn chưa có hoạt động đăng ký sự kiện, đặt phòng hoặc đặt lịch tư vấn nào.'
            : 'Không tìm thấy hoạt động nào phù hợp với điều kiện lọc hiện tại.';
        }
        return;
      }

      if (ahTableWrap) ahTableWrap.hidden = false;
      if (ahEmpty) ahEmpty.hidden = true;

      pageItems.forEach(function (item) {
        var tr = document.createElement('tr');
        if (item.code === state.ahSelectedCode) tr.className = 'is-selected';

        // 1. Mã hoạt động
        var tdCode = document.createElement('td');
        var codeEl = document.createElement('span');
        codeEl.className = 'prf-ah-code';
        codeEl.textContent = item.code;
        tdCode.appendChild(codeEl);

        // 2. Ngày thực hiện
        var tdCreated = document.createElement('td');
        tdCreated.style.whiteSpace = 'nowrap';
        tdCreated.textContent = AH.formatDateVN(item.createdAt);

        // 3. Loại hoạt động
        var tdType = document.createElement('td');
        var typeEl = document.createElement('span');
        typeEl.className = 'prf-ah-type-badge prf-ah-type-badge--' + item.type;
        typeEl.textContent = item.typeMeta.label;
        tdType.appendChild(typeEl);

        // 4. Tên sự kiện / phòng / tư vấn
        var tdTitle = document.createElement('td');
        tdTitle.className = 'prf-ah-title-cell';
        var tMain = document.createElement('span');
        tMain.className = 'prf-ah-title-main';
        tMain.textContent = item.title || '—';
        tdTitle.appendChild(tMain);
        var subText = item.type === 'room'
          ? item.facilityName
          : (item.type === 'event' ? item.location : (item.advisorName ? ('Chuyên gia: ' + item.advisorName) : item.location));
        if (subText) {
          var tSub = document.createElement('span');
          tSub.className = 'prf-ah-title-sub';
          tSub.textContent = subText;
          tdTitle.appendChild(tSub);
        }

        // 5. Thời gian diễn ra hoặc thời gian đặt lịch
        var tdSched = document.createElement('td');
        tdSched.style.whiteSpace = 'nowrap';
        var schedDate = item.scheduleDateDisplay || AH.formatDateVN(item.scheduleDate);
        var schedTime = item.timeRange || (item.startTime && item.endTime ? (item.startTime + ' – ' + item.endTime) : item.startTime);
        tdSched.textContent = schedTime && schedDate && schedDate !== schedTime
          ? (schedDate + ' • ' + schedTime)
          : (schedDate || schedTime || '—');

        // 6. Trạng thái
        var tdStatus = document.createElement('td');
        var stEl = document.createElement('span');
        stEl.className = 'prf-ah-status prf-ah-status--' + item.statusMeta.tone;
        stEl.textContent = item.statusMeta.label;
        tdStatus.appendChild(stEl);

        // 7. Thao tác
        var tdAct = document.createElement('td');
        var viewBtn = document.createElement('button');
        viewBtn.type = 'button';
        viewBtn.className = 'prf-ah-view-btn';
        viewBtn.setAttribute('data-ah-view', item.code);
        viewBtn.textContent = item.code === state.ahSelectedCode ? 'Đang xem' : 'Xem chi tiết';
        viewBtn.addEventListener('click', function () {
          state.ahSelectedCode = item.code;
          state.ahConfirmCancelCode = '';
          renderActivityHistory(profile);
          if (ahDetailPanel && typeof ahDetailPanel.scrollIntoView === 'function') {
            ahDetailPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        });
        tdAct.appendChild(viewBtn);

        tr.appendChild(tdCode);
        tr.appendChild(tdCreated);
        tr.appendChild(tdType);
        tr.appendChild(tdTitle);
        tr.appendChild(tdSched);
        tr.appendChild(tdStatus);
        tr.appendChild(tdAct);
        ahTableBody.appendChild(tr);
      });

      // Render Pagination
      if (ahPagination) {
        if (filtered.length <= state.ahPageSize) {
          ahPagination.hidden = true;
          ahPagination.textContent = '';
        } else {
          ahPagination.hidden = false;
          ahPagination.textContent = '';

          var info = document.createElement('span');
          var endIdx = Math.min(filtered.length, startIdx + pageItems.length);
          info.textContent = 'Hiển thị ' + (startIdx + 1) + '–' + endIdx + ' / ' + filtered.length + ' hoạt động';
          ahPagination.appendChild(info);

          var btns = document.createElement('div');
          btns.className = 'prf-ah-page-btns';

          var prevBtn = document.createElement('button');
          prevBtn.type = 'button';
          prevBtn.className = 'prf-ah-page-btn';
          prevBtn.textContent = '←';
          prevBtn.disabled = state.ahPage <= 1;
          prevBtn.addEventListener('click', function () {
            state.ahPage = Math.max(1, state.ahPage - 1);
            renderActivityHistory(profile);
          });
          btns.appendChild(prevBtn);

          for (var pIdx = 1; pIdx <= totalPages; pIdx++) {
            (function (pageNum) {
              var pb = document.createElement('button');
              pb.type = 'button';
              pb.className = 'prf-ah-page-btn' + (pageNum === state.ahPage ? ' is-active' : '');
              pb.textContent = String(pageNum);
              pb.addEventListener('click', function () {
                state.ahPage = pageNum;
                renderActivityHistory(profile);
              });
              btns.appendChild(pb);
            })(pIdx);
          }

          var nextBtn = document.createElement('button');
          nextBtn.type = 'button';
          nextBtn.className = 'prf-ah-page-btn';
          nextBtn.textContent = '→';
          nextBtn.disabled = state.ahPage >= totalPages;
          nextBtn.addEventListener('click', function () {
            state.ahPage = Math.min(totalPages, state.ahPage + 1);
            renderActivityHistory(profile);
          });
          btns.appendChild(nextBtn);

          ahPagination.appendChild(btns);
        }
      }
    }

    function renderAll() {
      var profile = getProfileOrRedirect();
      if (!profile) return;
      renderOverviewAndSidebar(profile);
      if (!state.editingInfo) {
        populateInfoForm(profile);
      }
      renderActivityHistory(profile);
    }

    /* ------------------------------------------------------------------------
       TAB SWITCHING (URL-SYNCED WITHOUT PAGE RELOAD)
       ------------------------------------------------------------------------ */
    function switchTab(tabName, opts) {
      var next = VALID_TABS.indexOf(tabName) !== -1 ? tabName : 'overview';
      var options = opts || {};
      state.activeTab = next;

      tabButtons.forEach(function (btn) {
        var active = btn.getAttribute('data-prf-tab') === next;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });

      var activityCfg = ACTIVITY_TAB_MAP[next] || null;
      var targetPaneName = activityCfg ? 'activity' : next;

      tabPanes.forEach(function (pane) {
        var active = pane.getAttribute('data-prf-pane') === targetPaneName;
        pane.classList.toggle('is-active', active);
        pane.hidden = !active;
      });

      if (activityCfg) {
        state.ahType = activityCfg.type;
        state.ahPage = 1;
        state.ahSelectedCode = '';
        state.ahConfirmCancelCode = '';
        if (ahHeading) ahHeading.textContent = activityCfg.title;
        if (ahDesc) ahDesc.textContent = activityCfg.desc;
        hideBanner(ahBanner);
        var p = getProfileOrRedirect();
        if (p) renderActivityHistory(p);
      }

      if (options.updateUrl !== false && window.history && typeof window.history.replaceState === 'function') {
        try {
          var url = new URL(window.location.href);
          if (next === 'overview') url.searchParams.delete('tab');
          else url.searchParams.set('tab', next);
          window.history.replaceState({ tab: next }, '', url.toString());
        } catch (_) {}
      }
    }

    tabButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-prf-tab'), { updateUrl: true });
      });
    });

    if (btnOvQuickEdit) {
      btnOvQuickEdit.addEventListener('click', function () {
        switchTab('info', { updateUrl: true });
        setEditMode(true);
      });
    }

    /* ------------------------------------------------------------------------
       PERSONAL INFO VIEW / EDIT + AVATAR UPLOAD (CLIENT-SIDE CANVAS RESIZE)
       ------------------------------------------------------------------------ */
    if (btnProfileEdit) {
      btnProfileEdit.addEventListener('click', function () {
        setEditMode(true);
      });
    }

    if (btnProfileCancel) {
      btnProfileCancel.addEventListener('click', function () {
        var profile = getProfileOrRedirect();
        if (profile) populateInfoForm(profile);
        clearInfoErrors();
        hideBanner(infoBanner);
        setEditMode(false);
      });
    }

    if (avatarInput) {
      avatarInput.addEventListener('change', function () {
        if (errAvatar) errAvatar.textContent = '';
        var file = avatarInput.files && avatarInput.files[0];
        if (!file) return;

        if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
          if (errAvatar) errAvatar.textContent = 'Vui lòng chọn tệp ảnh định dạng PNG, JPG hoặc WebP.';
          avatarInput.value = '';
          return;
        }
        if (file.size > 4 * 1024 * 1024) {
          if (errAvatar) errAvatar.textContent = 'Dung lượng ảnh tối đa 4MB.';
          avatarInput.value = '';
          return;
        }

        var reader = new FileReader();
        reader.onload = function (ev) {
          var img = new Image();
          img.onload = function () {
            try {
              var size = 180;
              var canvas = document.createElement('canvas');
              canvas.width = size;
              canvas.height = size;
              var ctx = canvas.getContext('2d');
              var minSide = Math.min(img.width, img.height);
              var sx = Math.floor((img.width - minSide) / 2);
              var sy = Math.floor((img.height - minSide) / 2);
              ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
              var dataUrl = canvas.toDataURL('image/jpeg', 0.85);
              state.draftAvatar = dataUrl;
              var p = getProfileOrRedirect();
              if (p) renderAvatarInto(editAvatarPreview, p, dataUrl);
              if (btnRemoveAvatar) btnRemoveAvatar.hidden = false;
            } catch (_) {
              if (errAvatar) errAvatar.textContent = 'Không thể xử lý ảnh này. Vui lòng thử ảnh khác.';
            }
          };
          img.onerror = function () {
            if (errAvatar) errAvatar.textContent = 'Tệp ảnh không hợp lệ.';
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });
    }

    if (btnRemoveAvatar) {
      btnRemoveAvatar.addEventListener('click', function () {
        state.draftAvatar = '';
        var p = getProfileOrRedirect();
        if (p) renderAvatarInto(editAvatarPreview, p, '');
        if (avatarInput) avatarInput.value = '';
        btnRemoveAvatar.hidden = true;
      });
    }

    Object.keys(infoFields).forEach(function (k) {
      var input = infoFields[k].input;
      if (!input) return;
      input.addEventListener('input', function () {
        if (input.classList.contains('is-invalid')) {
          setFieldErr(input, infoFields[k].err, '');
        }
      });
    });

    if (formProfileInfo) {
      formProfileInfo.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!state.editingInfo) return;
        clearInfoErrors();
        hideBanner(infoBanner);

        var payload = {
          fullName: infoFields.fullName.input ? infoFields.fullName.input.value : '',
          username: infoFields.username.input ? infoFields.username.input.value : '',
          email: infoFields.email.input ? infoFields.email.input.value : '',
          phone: infoFields.phone.input ? infoFields.phone.input.value : '',
          dob: infoFields.dob.input ? infoFields.dob.input.value : '',
          gender: infoFields.gender.input ? infoFields.gender.input.value : '',
          address: infoFields.address.input ? infoFields.address.input.value : ''
        };
        if (state.draftAvatar !== undefined) {
          payload.avatar = state.draftAvatar;
        }

        var result = AUTH.updateCurrentUserProfile(payload);
        if (!result.ok) {
          if (result.fieldErrors) {
            var firstInvalid = null;
            Object.keys(result.fieldErrors).forEach(function (key) {
              if (infoFields[key]) {
                setFieldErr(infoFields[key].input, infoFields[key].err, result.fieldErrors[key]);
                if (!firstInvalid && infoFields[key].input) firstInvalid = infoFields[key].input;
              }
            });
            if (firstInvalid) firstInvalid.focus();
          }
          showBanner(infoBanner, 'error', result.message || 'Không thể lưu thay đổi hồ sơ.');
          return;
        }

        state.draftAvatar = undefined;
        setEditMode(false);
        renderAll();
        showBanner(infoBanner, 'success', 'Cập nhật thông tin cá nhân thành công! Thông tin đã được đồng bộ trên toàn hệ thống.');
      });
    }

    /* ------------------------------------------------------------------------
       SECURITY TAB — SHOW/HIDE PASSWORD & CHANGE PASSWORD
       ------------------------------------------------------------------------ */
    document.querySelectorAll('[data-prf-toggle-pw]').forEach(function (btn) {
      var targetId = btn.getAttribute('data-prf-toggle-pw');
      var input = document.getElementById(targetId);
      if (!input) return;
      btn.innerHTML = ICON_EYE;

      btn.addEventListener('click', function () {
        var reveal = input.type === 'password';
        input.type = reveal ? 'text' : 'password';
        btn.setAttribute('aria-pressed', String(reveal));
        btn.setAttribute('aria-label', reveal ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
        btn.innerHTML = reveal ? ICON_EYE_OFF : ICON_EYE;
      });
    });

    function updatePasswordRuleChecklist(val) {
      var pw = String(val || '');
      var checks = {
        len: pw.length >= 8,
        upper: /[A-Z]/.test(pw),
        lower: /[a-z]/.test(pw),
        digit: /\d/.test(pw)
      };
      pwRuleItems.forEach(function (li) {
        var key = li.getAttribute('data-pw-rule');
        li.classList.toggle('is-met', Boolean(checks[key]));
      });
    }

    if (secNewPw) {
      secNewPw.addEventListener('input', function () {
        updatePasswordRuleChecklist(secNewPw.value);
        if (secNewPw.classList.contains('is-invalid')) setFieldErr(secNewPw, errSecNewPw, '');
      });
    }
    if (secCurrentPw) {
      secCurrentPw.addEventListener('input', function () {
        if (secCurrentPw.classList.contains('is-invalid')) setFieldErr(secCurrentPw, errSecCurrentPw, '');
      });
    }
    if (secConfirmPw) {
      secConfirmPw.addEventListener('input', function () {
        if (secConfirmPw.classList.contains('is-invalid')) setFieldErr(secConfirmPw, errSecConfirmPw, '');
      });
    }

    if (btnResetPasswordForm) {
      btnResetPasswordForm.addEventListener('click', function () {
        if (formChangePassword) formChangePassword.reset();
        clearSecurityErrors();
        hideBanner(secBanner);
        updatePasswordRuleChecklist('');
      });
    }

    if (formChangePassword) {
      formChangePassword.addEventListener('submit', function (e) {
        e.preventDefault();
        clearSecurityErrors();
        hideBanner(secBanner);

        var curVal = secCurrentPw ? secCurrentPw.value : '';
        var newVal = secNewPw ? secNewPw.value : '';
        var confVal = secConfirmPw ? secConfirmPw.value : '';

        var res = AUTH.changeCurrentUserPassword(curVal, newVal, confVal);
        if (!res.ok) {
          if (res.fieldErrors) {
            if (res.fieldErrors.currentPassword) setFieldErr(secCurrentPw, errSecCurrentPw, res.fieldErrors.currentPassword);
            if (res.fieldErrors.newPassword) setFieldErr(secNewPw, errSecNewPw, res.fieldErrors.newPassword);
            if (res.fieldErrors.confirmPassword) setFieldErr(secConfirmPw, errSecConfirmPw, res.fieldErrors.confirmPassword);

            if (res.fieldErrors.currentPassword && secCurrentPw) secCurrentPw.focus();
            else if (res.fieldErrors.newPassword && secNewPw) secNewPw.focus();
            else if (res.fieldErrors.confirmPassword && secConfirmPw) secConfirmPw.focus();
          }
          showBanner(secBanner, 'error', res.message || 'Đổi mật khẩu không thành công.');
          return;
        }

        formChangePassword.reset();
        updatePasswordRuleChecklist('');
        renderAll();
        showBanner(
          secBanner,
          'success',
          'Đổi mật khẩu thành công! Vui lòng sử dụng mật khẩu mới cho lần đăng nhập tiếp theo.'
        );
      });
    }

    /* ------------------------------------------------------------------------
       ACTIVITY HISTORY FILTERS, SIDEBAR LOGOUT & REACTIVE LISTENERS
       ------------------------------------------------------------------------ */
    ahTypeBtns.forEach(function (chip) {
      chip.addEventListener('click', function () {
        state.ahType = chip.getAttribute('data-ah-type') || 'all';
        state.ahPage = 1;
        state.ahSelectedCode = '';
        state.ahConfirmCancelCode = '';
        var p = getProfileOrRedirect();
        if (p) renderActivityHistory(p);
      });
    });

    if (ahSearchIn) {
      ahSearchIn.addEventListener('input', function () {
        state.ahSearch = ahSearchIn.value || '';
        state.ahPage = 1;
        var p = getProfileOrRedirect();
        if (p) renderActivityHistory(p);
      });
    }

    if (ahTimeRangeSel) {
      ahTimeRangeSel.addEventListener('change', function () {
        state.ahTimeRange = ahTimeRangeSel.value || 'all';
        state.ahPage = 1;
        var p = getProfileOrRedirect();
        if (p) renderActivityHistory(p);
      });
    }

    if (ahDateFromIn) {
      ahDateFromIn.addEventListener('change', function () {
        state.ahDateFrom = ahDateFromIn.value || '';
        state.ahPage = 1;
        var p = getProfileOrRedirect();
        if (p) renderActivityHistory(p);
      });
    }

    if (ahDateToIn) {
      ahDateToIn.addEventListener('change', function () {
        state.ahDateTo = ahDateToIn.value || '';
        state.ahPage = 1;
        var p = getProfileOrRedirect();
        if (p) renderActivityHistory(p);
      });
    }

    if (ahStatusSel) {
      ahStatusSel.addEventListener('change', function () {
        state.ahStatus = ahStatusSel.value || 'all';
        state.ahPage = 1;
        var p = getProfileOrRedirect();
        if (p) renderActivityHistory(p);
      });
    }

    if (ahResetBtn) {
      ahResetBtn.addEventListener('click', function () {
        state.ahType = 'all';
        state.ahTimeRange = 'all';
        state.ahDateFrom = '';
        state.ahDateTo = '';
        state.ahStatus = 'all';
        state.ahSearch = '';
        state.ahPage = 1;
        state.ahSelectedCode = '';
        state.ahConfirmCancelCode = '';
        if (ahSearchIn) ahSearchIn.value = '';
        if (ahTimeRangeSel) ahTimeRangeSel.value = 'all';
        if (ahDateFromIn) ahDateFromIn.value = '';
        if (ahDateToIn) ahDateToIn.value = '';
        if (ahStatusSel) ahStatusSel.value = 'all';
        hideBanner(ahBanner);
        var p = getProfileOrRedirect();
        if (p) renderActivityHistory(p);
      });
    }

    if (btnSideLogout) {
      btnSideLogout.addEventListener('click', function () {
        AUTH.logout();
        window.location.href = 'tai-khoan.html?mode=login';
      });
    }

    window.addEventListener('casic:auth:changed', function (e) {
      if (!e.detail || !e.detail.user) {
        window.location.replace('tai-khoan.html?mode=login');
        return;
      }
      renderAll();
    });

    document.addEventListener('casic:bookings:updated', renderAll);
    window.addEventListener('casic:activity-history:updated', renderAll);
    window.addEventListener('casic:activity:updated', function () {
      var p = getProfileOrRedirect();
      if (p) renderActivityHistory(p);
    });
    window.addEventListener('storage', function (e) {
      if (!e || !e.key) return;
      if (
        e.key === 'casic_auth_accounts_v1' ||
        e.key === 'casic_demo_accounts_v1' ||
        e.key === 'casic_auth_session_v1' ||
        e.key === 'casic_bookings' ||
        e.key === 'casic_event_registrations_local' ||
        e.key === 'casic_user_activity_v1' ||
        e.key === 'casic_admin_db_v1'
      ) {
        var live = getProfileOrRedirect();
        if (live) renderAll();
      }
    });

    // Boot initial state from URL (?tab=overview|info|security|activity)
    var initialTab = 'overview';
    try {
      var params = new URLSearchParams(window.location.search || '');
      var qTab = String(params.get('tab') || '').trim().toLowerCase();
      if (VALID_TABS.indexOf(qTab) !== -1) initialTab = qTab;
    } catch (_) {}

    renderAll();
    switchTab(initialTab, { updateUrl: false });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initProfilePage);
  } else {
    initProfilePage();
  }
})();
