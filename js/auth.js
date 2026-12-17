/* ============================================================================
   CASIC.VN — MODERN INNOVATION CENTER AUTHENTICATION CONTROLLER (js/auth.js)
   - Unified single-page Authentication for tai-khoan.html (Đăng nhập | Đăng ký)
   - Smooth tab switching without page reload + URL query sync (?mode=login|register)
   - Full client-side validation for Login (2 fields), Register (6 fields + terms),
     and Google Profile Completion (DOB + Phone)
   - Google Identity Services (GIS) integration architecture prepared with ZERO
     simulated/fake authentication when Backend or GOOGLE_CLIENT_ID is absent.
   ============================================================================ */

(function () {
  'use strict';

  /* --------------------------------------------------------------------------
     1. BACKEND & GOOGLE IDENTITY SERVICES (GIS) CONFIGURATION
     Để kích hoạt thực tế khi có Backend, cấu hình window.CASIC_AUTH_CONFIG
     trước khi tải js/auth.js hoặc điền trực tiếp giá trị triển khai bên dưới.
     -------------------------------------------------------------------------- */
  var DEFAULT_CONFIG = {
    apiBaseUrl: '',
    googleClientId: '',
    endpoints: {
      login: '/api/auth/login',
      register: '/api/auth/register',
      googleAuth: '/api/auth/google',
      completeGoogleProfile: '/api/auth/google/complete-profile',
      forgotPassword: '/api/auth/forgot-password'
    }
  };

  var userCfg = window.CASIC_AUTH_CONFIG || {};
  var CONFIG = {
    apiBaseUrl: typeof userCfg.apiBaseUrl === 'string' ? userCfg.apiBaseUrl.replace(/\/+$/, '') : DEFAULT_CONFIG.apiBaseUrl,
    googleClientId: typeof userCfg.googleClientId === 'string' ? userCfg.googleClientId.trim() : DEFAULT_CONFIG.googleClientId,
    endpoints: Object.assign({}, DEFAULT_CONFIG.endpoints, userCfg.endpoints || {})
  };
  window.CASIC_AUTH_CONFIG = CONFIG;

  /* --------------------------------------------------------------------------
     2. SVG ICON CONSTANTS
     -------------------------------------------------------------------------- */
  var ICON_EYE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/>' +
      '<circle cx="12" cy="12" r="3"/>' +
    '</svg>';

  var ICON_EYE_OFF =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/>' +
      '<path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/>' +
      '<path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/>' +
      '<line x1="2" y1="2" x2="22" y2="22"/>' +
    '</svg>';

  var ICON_INFO =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="10"/>' +
      '<line x1="12" y1="16" x2="12" y2="12"/>' +
      '<line x1="12" y1="8" x2="12.01" y2="8"/>' +
    '</svg>';

  var ICON_ALERT =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="10"/>' +
      '<line x1="12" y1="8" x2="12" y2="12"/>' +
      '<line x1="12" y1="16" x2="12.01" y2="16"/>' +
    '</svg>';

  /* --------------------------------------------------------------------------
     3. VALIDATION UTILITIES
     -------------------------------------------------------------------------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var VN_PHONE_RE = /^(?:\+84|84|0)(?:3|5|7|8|9|2)[0-9]{7,9}$/;
  var HAS_LETTER_RE = /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/;
  var HAS_DIGIT_RE = /[0-9]/;

  function normalizePhone(raw) {
    return String(raw || '').replace(/[\s.\-()]/g, '');
  }

  function isValidEmail(raw) {
    return EMAIL_RE.test(String(raw || '').trim());
  }

  function isValidPhone(raw) {
    return VN_PHONE_RE.test(normalizePhone(raw));
  }

  function getTodayIso() {
    var d = new Date();
    var yyyy = d.getFullYear();
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    return yyyy + '-' + mm + '-' + dd;
  }

  function validateDob(raw) {
    var val = String(raw || '').trim();
    if (!val) return 'Vui lòng chọn ngày sinh.';

    var parts = val.split('-');
    if (parts.length !== 3) return 'Ngày sinh không đúng định dạng.';

    var y = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    var day = parseInt(parts[2], 10);
    var dob = new Date(y, m - 1, day);
    if (isNaN(dob.getTime()) || dob.getFullYear() !== y || dob.getMonth() !== m - 1 || dob.getDate() !== day) {
      return 'Ngày sinh không hợp lệ.';
    }

    var today = new Date();
    today.setHours(0, 0, 0, 0);
    if (dob > today) return 'Ngày sinh không được lớn hơn ngày hiện tại.';

    var age = today.getFullYear() - y;
    var monthDiff = today.getMonth() - (m - 1);
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
      age -= 1;
    }

    if (age < 13) return 'Người đăng ký cần từ đủ 13 tuổi trở lên.';
    if (age > 120) return 'Vui lòng kiểm tra lại năm sinh.';
    return '';
  }

  function validateStrongPassword(raw) {
    var val = String(raw || '');
    if (!val) return 'Vui lòng nhập mật khẩu.';
    if (val.length < 8) return 'Mật khẩu cần tối thiểu 8 ký tự.';
    if (!HAS_LETTER_RE.test(val) || !HAS_DIGIT_RE.test(val)) {
      return 'Mật khẩu cần bao gồm ít nhất 1 chữ cái và 1 chữ số.';
    }
    return '';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* --------------------------------------------------------------------------
     4. MAIN CONTROLLER INITIALIZATION
     -------------------------------------------------------------------------- */
  function initAuthPage() {
    var root = document.querySelector('[data-auth-page]');
    if (!root) return;

    // Tabs & Panes
    var tabList = root.querySelector('.auth-tabs');
    var tabLogin = document.getElementById('tabLogin');
    var tabRegister = document.getElementById('tabRegister');
    var paneLogin = document.getElementById('paneLogin');
    var paneRegister = document.getElementById('paneRegister');
    var paneGoogleComplete = document.getElementById('paneGoogleComplete');

    // Login Form Elements
    var formLogin = document.getElementById('formLogin');
    var authLoginBanner = document.getElementById('authLoginBanner');
    var loginIdentifier = document.getElementById('loginIdentifier');
    var errLoginIdentifier = document.getElementById('errLoginIdentifier');
    var loginPassword = document.getElementById('loginPassword');
    var errLoginPassword = document.getElementById('errLoginPassword');
    var loginRemember = document.getElementById('loginRemember');
    var authForgotBtn = document.getElementById('authForgotBtn');
    var authForgotPanel = document.getElementById('authForgotPanel');
    var btnLoginSubmit = document.getElementById('btnLoginSubmit');

    // Register Form Elements
    var formRegister = document.getElementById('formRegister');
    var authRegisterBanner = document.getElementById('authRegisterBanner');
    var regFullName = document.getElementById('regFullName');
    var errRegFullName = document.getElementById('errRegFullName');
    var regEmail = document.getElementById('regEmail');
    var errRegEmail = document.getElementById('errRegEmail');
    var regDob = document.getElementById('regDob');
    var errRegDob = document.getElementById('errRegDob');
    var regPhone = document.getElementById('regPhone');
    var errRegPhone = document.getElementById('errRegPhone');
    var regPassword = document.getElementById('regPassword');
    var errRegPassword = document.getElementById('errRegPassword');
    var regPasswordConfirm = document.getElementById('regPasswordConfirm');
    var errRegPasswordConfirm = document.getElementById('errRegPasswordConfirm');
    var regTerms = document.getElementById('regTerms');
    var errRegTerms = document.getElementById('errRegTerms');
    var btnRegisterSubmit = document.getElementById('btnRegisterSubmit');

    // Google Completion Form Elements
    var formGoogleComplete = document.getElementById('formGoogleComplete');
    var authGoogleBanner = document.getElementById('authGoogleBanner');
    var googleFullName = document.getElementById('googleFullName');
    var googleEmail = document.getElementById('googleEmail');
    var googleDob = document.getElementById('googleDob');
    var errGoogleDob = document.getElementById('errGoogleDob');
    var googlePhone = document.getElementById('googlePhone');
    var errGooglePhone = document.getElementById('errGooglePhone');

    // Runtime State
    var state = {
      mode: 'login',
      pendingGoogleAction: 'login',
      pendingGoogleSessionToken: '',
      gisLoaded: false,
      gisInitialized: false
    };

    // Apply realistic date picker boundaries
    var todayIso = getTodayIso();
    [regDob, googleDob].forEach(function (el) {
      if (el) {
        el.setAttribute('max', todayIso);
        el.setAttribute('min', '1900-01-01');
      }
    });

    /* ------------------------------------------------------------------------
       UI HELPERS (Errors, Banners, Submit Loading)
       ------------------------------------------------------------------------ */
    function setFieldError(inputEl, errEl, message) {
      if (errEl) errEl.textContent = message || '';
      if (inputEl) {
        if (message) {
          inputEl.classList.add('is-invalid');
          inputEl.setAttribute('aria-invalid', 'true');
        } else {
          inputEl.classList.remove('is-invalid');
          inputEl.removeAttribute('aria-invalid');
        }
      }
      return !message;
    }

    function showBanner(bannerEl, variant, title, messageHtml) {
      if (!bannerEl) return;
      bannerEl.className = 'auth-banner auth-banner--' + (variant || 'info');
      var iconSvg = variant === 'error' ? ICON_ALERT : ICON_INFO;
      bannerEl.innerHTML =
        iconSvg +
        '<div>' +
          (title ? '<strong style="display:block;margin-bottom:2px;">' + escapeHtml(title) + '</strong>' : '') +
          '<span>' + messageHtml + '</span>' +
        '</div>';
      bannerEl.hidden = false;
    }

    function hideBanner(bannerEl) {
      if (!bannerEl) return;
      bannerEl.hidden = true;
      bannerEl.innerHTML = '';
    }

    function setButtonBusy(btn, busy, busyLabel, idleLabel) {
      if (!btn) return;
      btn.disabled = !!busy;
      var span = btn.querySelector('span');
      if (span) {
        span.textContent = busy ? busyLabel : idleLabel;
      }
    }

    /* ------------------------------------------------------------------------
       HEADER ACTIVE SYNC & SEAMLESS IN-PAGE SWITCHING FROM HEADER
       ------------------------------------------------------------------------ */
    function syncHeaderAuthLinks() {
      var acctCta = document.querySelector('.header__account-cta');
      if (acctCta) {
        acctCta.classList.add('is-active');
      }
    }

    function bindHeaderAuthShortcuts() {
      var links = document.querySelectorAll('.header__account-cta, .mobile-drawer__account-btn');
      links.forEach(function (link) {
        if (link.dataset.authShortcutBound === '1') return;
        var href = link.getAttribute('href') || '';
        if (href.indexOf('tai-khoan.html') === -1) return;

        link.dataset.authShortcutBound = '1';
        link.addEventListener('click', function (e) {
          var targetMode = href.indexOf('mode=register') !== -1 ? 'register' : 'login';
          e.preventDefault();
          switchMode(targetMode, { updateUrl: true, focusFirst: false });

          var drawerClose = document.getElementById('closeMobileMenu');
          var drawer = document.getElementById('mobileDrawer');
          if (drawer && drawer.classList.contains('is-open') && drawerClose) {
            drawerClose.click();
          }
        });
      });
      syncHeaderAuthLinks(state.mode);
    }

    // Observe #header-placeholder because js/components.js injects Header asynchronously
    var headerPlaceholder = document.getElementById('header-placeholder');
    if (headerPlaceholder && typeof MutationObserver !== 'undefined') {
      var headerObserver = new MutationObserver(function () {
        bindHeaderAuthShortcuts();
      });
      headerObserver.observe(headerPlaceholder, { childList: true, subtree: true });
    }
    document.addEventListener('casic:components:loaded', bindHeaderAuthShortcuts);
    bindHeaderAuthShortcuts();

    /* ------------------------------------------------------------------------
       MODE & TAB SWITCHER (?mode=login | ?mode=register | google-complete)
       ------------------------------------------------------------------------ */
    function readModeFromUrl() {
      try {
        var params = new URLSearchParams(window.location.search);
        var modeParam = (params.get('mode') || '').toLowerCase();
        if (modeParam === 'register' || modeParam === 'signup' || modeParam === 'dang-ky') {
          return 'register';
        }
        return 'login';
      } catch (err) {
        return 'login';
      }
    }

    function switchMode(mode, options) {
      var opts = options || {};
      var normalized = mode === 'register' ? 'register' : (mode === 'google-complete' ? 'google-complete' : 'login');
      state.mode = normalized;

      var isLogin = normalized === 'login';
      var isRegister = normalized === 'register';
      var isGoogleComplete = normalized === 'google-complete';

      if (tabList) {
        tabList.hidden = isGoogleComplete;
      }

      if (tabLogin) {
        tabLogin.classList.toggle('is-active', isLogin);
        tabLogin.setAttribute('aria-selected', isLogin ? 'true' : 'false');
        tabLogin.setAttribute('tabindex', isLogin ? '0' : '-1');
      }

      if (tabRegister) {
        tabRegister.classList.toggle('is-active', isRegister);
        tabRegister.setAttribute('aria-selected', isRegister ? 'true' : 'false');
        tabRegister.setAttribute('tabindex', isRegister ? '0' : '-1');
      }

      if (paneLogin) {
        paneLogin.classList.toggle('is-active', isLogin);
        paneLogin.hidden = !isLogin;
      }

      if (paneRegister) {
        paneRegister.classList.toggle('is-active', isRegister);
        paneRegister.hidden = !isRegister;
      }

      if (paneGoogleComplete) {
        paneGoogleComplete.classList.toggle('is-active', isGoogleComplete);
        paneGoogleComplete.hidden = !isGoogleComplete;
      }

      if (!isGoogleComplete) {
        document.title = isRegister
          ? 'Đăng ký tài khoản CASIC | CASIC.VN'
          : 'Đăng nhập tài khoản CASIC | CASIC.VN';
      } else {
        document.title = 'Hoàn tất hồ sơ Google | CASIC.VN';
      }

      if (opts.clearBanners !== false) {
        hideBanner(authLoginBanner);
        hideBanner(authRegisterBanner);
        if (!isGoogleComplete) hideBanner(authGoogleBanner);
      }

      if (opts.updateUrl !== false && !isGoogleComplete && window.history && window.history.replaceState) {
        try {
          var url = new URL(window.location.href);
          url.searchParams.set('mode', normalized);
          window.history.replaceState({ mode: normalized }, '', url.pathname + url.search + url.hash);
        } catch (err) {
          // Ignore file:// URL restrictions gracefully
        }
      }

      syncHeaderAuthLinks(normalized);

      if (opts.focusFirst) {
        var focusTarget = isRegister ? regFullName : (isGoogleComplete ? googleDob : loginIdentifier);
        if (focusTarget) {
          setTimeout(function () { focusTarget.focus(); }, 30);
        }
      }
    }

    // Bind Top Tabs
    root.querySelectorAll('[data-auth-tab]').forEach(function (tabBtn) {
      tabBtn.addEventListener('click', function () {
        switchMode(tabBtn.getAttribute('data-auth-tab'), { updateUrl: true });
      });

      tabBtn.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var nextMode = state.mode === 'login' ? 'register' : 'login';
          switchMode(nextMode, { updateUrl: true });
          var nextTab = nextMode === 'register' ? tabRegister : tabLogin;
          if (nextTab) nextTab.focus();
        }
      });
    });

    // Bind Footer Switch Buttons ("Đăng ký ngay" / "Đăng nhập ngay" / "Quay lại")
    root.querySelectorAll('[data-switch-mode]').forEach(function (switchBtn) {
      switchBtn.addEventListener('click', function () {
        switchMode(switchBtn.getAttribute('data-switch-mode'), { updateUrl: true, focusFirst: true });
      });
    });

    window.addEventListener('popstate', function () {
      switchMode(readModeFromUrl(), { updateUrl: false });
    });

    /* ------------------------------------------------------------------------
       PASSWORD SHOW / HIDE TOGGLES
       ------------------------------------------------------------------------ */
    root.querySelectorAll('[data-toggle-pw]').forEach(function (btn) {
      var targetId = btn.getAttribute('data-toggle-pw');
      var input = document.getElementById(targetId);
      if (!input) return;

      btn.innerHTML = ICON_EYE;

      btn.addEventListener('click', function () {
        var isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        btn.setAttribute('aria-pressed', isHidden ? 'true' : 'false');
        btn.setAttribute('aria-label', isHidden ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
        btn.innerHTML = isHidden ? ICON_EYE_OFF : ICON_EYE;
      });
    });

    /* ------------------------------------------------------------------------
       FORGOT PASSWORD INLINE PANEL
       ------------------------------------------------------------------------ */
    if (authForgotBtn && authForgotPanel) {
      authForgotBtn.addEventListener('click', function () {
        var nextOpen = authForgotPanel.hidden;
        authForgotPanel.hidden = !nextOpen;
        authForgotBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      });
    }

    /* ------------------------------------------------------------------------
       LOGIN FORM VALIDATION & SUBMISSION (DEMO ACCOUNTS + BACKEND-READY API)
       ------------------------------------------------------------------------ */
    function validateLoginIdentifier() {
      var val = String(loginIdentifier.value || '').trim();
      if (!val) {
        return setFieldError(loginIdentifier, errLoginIdentifier, 'Vui lòng nhập số điện thoại hoặc email.');
      }
      if (val.indexOf('@') !== -1) {
        if (!isValidEmail(val)) {
          return setFieldError(loginIdentifier, errLoginIdentifier, 'Định dạng email chưa hợp lệ (ví dụ: nguyenvana@gmail.com).');
        }
      } else if (!isValidPhone(val)) {
        return setFieldError(loginIdentifier, errLoginIdentifier, 'Vui lòng nhập đúng số điện thoại (ví dụ: 0912345678) hoặc địa chỉ email hợp lệ.');
      }
      return setFieldError(loginIdentifier, errLoginIdentifier, '');
    }

    function validateLoginPassword() {
      var val = String(loginPassword.value || '');
      if (!val) {
        return setFieldError(loginPassword, errLoginPassword, 'Vui lòng nhập mật khẩu.');
      }
      if (val.length < 6) {
        return setFieldError(loginPassword, errLoginPassword, 'Mật khẩu cần tối thiểu 6 ký tự.');
      }
      return setFieldError(loginPassword, errLoginPassword, '');
    }

    if (loginIdentifier) {
      loginIdentifier.addEventListener('input', function () {
        if (loginIdentifier.classList.contains('is-invalid')) validateLoginIdentifier();
      });
    }

    if (loginPassword) {
      loginPassword.addEventListener('input', function () {
        if (loginPassword.classList.contains('is-invalid')) validateLoginPassword();
      });
    }

    if (formLogin) {
      formLogin.addEventListener('submit', function (e) {
        e.preventDefault();
        hideBanner(authLoginBanner);

        var okId = validateLoginIdentifier();
        var okPw = validateLoginPassword();

        if (!okId) { loginIdentifier.focus(); return; }
        if (!okPw) { loginPassword.focus(); return; }

        var payload = {
          identifier: loginIdentifier.value.trim(),
          password: loginPassword.value,
          remember: !!(loginRemember && loginRemember.checked)
        };

        // Frontend Demo Authentication (when Backend API is not configured yet)
        if (!CONFIG.apiBaseUrl) {
          var authStore = window.CASIC_AUTH_SESSION;
          if (!authStore || typeof authStore.authenticate !== 'function') {
            showBanner(
              authLoginBanner,
              'error',
              'Không thể khởi tạo mô-đun xác thực',
              'Vui lòng tải lại trang và thử lại.'
            );
            return;
          }

          var authResult = authStore.authenticate(payload.identifier, payload.password);
          if (!authResult.ok) {
            showBanner(
              authLoginBanner,
              'error',
              authResult.code === 'ACCOUNT_INACTIVE' ? 'Tài khoản không khả dụng' : 'Đăng nhập không thành công',
              escapeHtml(authResult.message)
            );
            if (authResult.code === 'INVALID_CREDENTIALS' && loginPassword) {
              loginPassword.focus();
            }
            return;
          }

          setButtonBusy(btnLoginSubmit, true, 'ĐANG CHUYỂN HƯỚNG...', 'ĐĂNG NHẬP');
          authStore.setSession(authResult.user, payload.remember);
          var targetUrl = authStore.consumeReturnUrl(authResult.user.role);
          window.location.href = targetUrl || 'index.html';
          return;
        }

        // Real Backend API call when configured
        setButtonBusy(btnLoginSubmit, true, 'ĐANG XÁC THỰC...', 'ĐĂNG NHẬP');
        fetch(CONFIG.apiBaseUrl + CONFIG.endpoints.login, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload)
        })
          .then(function (res) {
            return res.json().catch(function () { return {}; }).then(function (data) {
              return { ok: res.ok, status: res.status, data: data };
            });
          })
          .then(function (result) {
            if (!result.ok) {
              showBanner(
                authLoginBanner,
                'error',
                'Đăng nhập không thành công',
                escapeHtml((result.data && result.data.message) || 'Thông tin đăng nhập chưa chính xác hoặc máy chủ từ chối yêu cầu.')
              );
              return;
            }
            window.location.href = (result.data && result.data.redirectUrl) || 'index.html';
          })
          .catch(function () {
            showBanner(
              authLoginBanner,
              'error',
              'Không thể kết nối máy chủ xác thực',
              'Vui lòng kiểm tra kết nối mạng hoặc thử lại sau ít phút.'
            );
          })
          .finally(function () {
            setButtonBusy(btnLoginSubmit, false, 'ĐANG XÁC THỰC...', 'ĐĂNG NHẬP');
          });
      });
    }

    /* ------------------------------------------------------------------------
       REGISTER FORM VALIDATION (EXACT 6 FIELDS + TERMS) & SUBMISSION
       ------------------------------------------------------------------------ */
    function validateRegFullName() {
      var val = String(regFullName.value || '').trim();
      if (!val) return setFieldError(regFullName, errRegFullName, 'Vui lòng nhập họ và tên.');
      if (val.length < 2) return setFieldError(regFullName, errRegFullName, 'Họ và tên cần tối thiểu 2 ký tự.');
      return setFieldError(regFullName, errRegFullName, '');
    }

    function validateRegEmail() {
      var val = String(regEmail.value || '').trim();
      if (!val) return setFieldError(regEmail, errRegEmail, 'Vui lòng nhập địa chỉ email.');
      if (!isValidEmail(val)) return setFieldError(regEmail, errRegEmail, 'Email chưa đúng định dạng (ví dụ: ten@donvi.vn).');
      return setFieldError(regEmail, errRegEmail, '');
    }

    function validateRegDob() {
      var msg = validateDob(regDob.value);
      return setFieldError(regDob, errRegDob, msg);
    }

    function validateRegPhone() {
      var val = String(regPhone.value || '').trim();
      if (!val) return setFieldError(regPhone, errRegPhone, 'Vui lòng nhập số điện thoại.');
      if (!isValidPhone(val)) return setFieldError(regPhone, errRegPhone, 'Số điện thoại Việt Nam chưa hợp lệ (ví dụ: 0909 123 456).');
      return setFieldError(regPhone, errRegPhone, '');
    }

    function validateRegPassword() {
      var msg = validateStrongPassword(regPassword.value);
      return setFieldError(regPassword, errRegPassword, msg);
    }

    function validateRegPasswordConfirm() {
      var pw = String(regPassword.value || '');
      var confirm = String(regPasswordConfirm.value || '');
      if (!confirm) {
        return setFieldError(regPasswordConfirm, errRegPasswordConfirm, 'Vui lòng nhập lại mật khẩu để xác nhận.');
      }
      if (confirm !== pw) {
        return setFieldError(regPasswordConfirm, errRegPasswordConfirm, 'Mật khẩu xác nhận không trùng khớp.');
      }
      return setFieldError(regPasswordConfirm, errRegPasswordConfirm, '');
    }

    function validateRegTerms() {
      if (!regTerms || !regTerms.checked) {
        if (errRegTerms) errRegTerms.textContent = 'Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật của CASIC.';
        return false;
      }
      if (errRegTerms) errRegTerms.textContent = '';
      return true;
    }

    // Live clear & password-match feedback
    if (regFullName) regFullName.addEventListener('input', function () { if (regFullName.classList.contains('is-invalid')) validateRegFullName(); });
    if (regEmail) regEmail.addEventListener('input', function () { if (regEmail.classList.contains('is-invalid')) validateRegEmail(); });
    if (regDob) regDob.addEventListener('change', function () { if (regDob.classList.contains('is-invalid')) validateRegDob(); });
    if (regPhone) regPhone.addEventListener('input', function () { if (regPhone.classList.contains('is-invalid')) validateRegPhone(); });
    if (regPassword) {
      regPassword.addEventListener('input', function () {
        if (regPassword.classList.contains('is-invalid')) validateRegPassword();
        if (regPasswordConfirm && regPasswordConfirm.value) validateRegPasswordConfirm();
      });
    }
    if (regPasswordConfirm) {
      regPasswordConfirm.addEventListener('input', function () {
        validateRegPasswordConfirm();
      });
    }
    if (regTerms) {
      regTerms.addEventListener('change', function () {
        if (regTerms.checked && errRegTerms) errRegTerms.textContent = '';
      });
    }

    if (formRegister) {
      formRegister.addEventListener('submit', function (e) {
        e.preventDefault();
        hideBanner(authRegisterBanner);

        var checks = [
          { ok: validateRegFullName(), el: regFullName },
          { ok: validateRegEmail(), el: regEmail },
          { ok: validateRegDob(), el: regDob },
          { ok: validateRegPhone(), el: regPhone },
          { ok: validateRegPassword(), el: regPassword },
          { ok: validateRegPasswordConfirm(), el: regPasswordConfirm },
          { ok: validateRegTerms(), el: regTerms }
        ];

        var firstFail = checks.find(function (c) { return !c.ok; });
        if (firstFail) {
          if (firstFail.el) firstFail.el.focus();
          return;
        }

        var payload = {
          fullName: regFullName.value.trim(),
          email: regEmail.value.trim(),
          dob: regDob.value,
          phone: normalizePhone(regPhone.value),
          password: regPassword.value,
          acceptedTerms: true
        };

        // Frontend Demo Registration (preserves validation + allows testing registered user login)
        if (!CONFIG.apiBaseUrl) {
          var regStore = window.CASIC_AUTH_SESSION;
          if (regStore && typeof regStore.registerDemoAccount === 'function') {
            var regResult = regStore.registerDemoAccount(payload);
            if (!regResult.ok) {
              showBanner(
                authRegisterBanner,
                'error',
                'Đăng ký không thành công',
                escapeHtml(regResult.message)
              );
              return;
            }
            formRegister.reset();
            showBanner(
              authRegisterBanner,
              'blue',
              'Tạo tài khoản demo thành công!',
              'Tài khoản <strong>' + escapeHtml(regResult.user.fullName) + '</strong> (Tên đăng nhập: <code>' +
                escapeHtml(regResult.user.username) + '</code> • Email: <code>' + escapeHtml(regResult.user.email) +
                '</code>) đã sẵn sàng. Bạn có thể chuyển sang tab <strong>Đăng nhập</strong> để sử dụng ngay.'
            );
            return;
          }
          showBanner(
            authRegisterBanner,
            'blue',
            'Hồ sơ đăng ký hợp lệ — Đang chờ kết nối Backend',
            'Tất cả 6 trường thông tin và điều khoản đã hợp lệ. Hệ thống hiện ở giai đoạn Frontend nên tài khoản chưa được khởi tạo thực tế; khi tích hợp Backend (<code>POST ' +
              escapeHtml(CONFIG.endpoints.register) +
              '</code>), dữ liệu sẽ được gửi trực tiếp lên máy chủ CASIC.'
          );
          return;
        }

        setButtonBusy(btnRegisterSubmit, true, 'ĐANG TẠO TÀI KHOẢN...', 'ĐĂNG KÝ TÀI KHOẢN');
        fetch(CONFIG.apiBaseUrl + CONFIG.endpoints.register, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload)
        })
          .then(function (res) {
            return res.json().catch(function () { return {}; }).then(function (data) {
              return { ok: res.ok, status: res.status, data: data };
            });
          })
          .then(function (result) {
            if (!result.ok) {
              showBanner(
                authRegisterBanner,
                'error',
                'Đăng ký không thành công',
                escapeHtml((result.data && result.data.message) || 'Email hoặc số điện thoại đã tồn tại hoặc máy chủ từ chối yêu cầu.')
              );
              return;
            }
            window.location.href = (result.data && result.data.redirectUrl) || 'tai-khoan.html?mode=login';
          })
          .catch(function () {
            showBanner(
              authRegisterBanner,
              'error',
              'Không thể kết nối máy chủ đăng ký',
              'Vui lòng kiểm tra kết nối mạng hoặc thử lại sau ít phút.'
            );
          })
          .finally(function () {
            setButtonBusy(btnRegisterSubmit, false, 'ĐANG TẠO TÀI KHOẢN...', 'ĐĂNG KÝ TÀI KHOẢN');
          });
      });
    }

    /* ------------------------------------------------------------------------
       GOOGLE IDENTITY SERVICES (GIS) INTEGRATION ARCHITECTURE
       - NEVER simulates or fakes Google login success.
       - Loads official https://accounts.google.com/gsi/client ONLY when
         CONFIG.googleClientId is configured.
       - Supports Google Profile Completion step (DOB + Phone) when Backend
         verifies a new Google account missing required CASIC fields.
       ------------------------------------------------------------------------ */
    function openGoogleProfileCompletion(profile, sessionToken) {
      state.pendingGoogleSessionToken = sessionToken || '';
      if (googleFullName) googleFullName.value = (profile && profile.fullName) || '';
      if (googleEmail) googleEmail.value = (profile && profile.email) || '';
      if (googleDob) googleDob.value = (profile && profile.dob) || '';
      if (googlePhone) googlePhone.value = (profile && profile.phone) || '';
      switchMode('google-complete', { updateUrl: false, focusFirst: true });
    }

    function handleGoogleCredentialResponse(response) {
      var bannerTarget = state.pendingGoogleAction === 'register' ? authRegisterBanner : authLoginBanner;
      if (!response || !response.credential) {
        showBanner(bannerTarget, 'error', 'Xác thực Google chưa hoàn tất', 'Không nhận được Google ID Token hợp lệ.');
        return;
      }

      if (!CONFIG.apiBaseUrl) {
        showBanner(
          bannerTarget,
          'info',
          'Thiếu địa chỉ Backend xác thực Google',
          'Đã nhận phản hồi từ Google Identity Services nhưng chưa cấu hình <code>apiBaseUrl</code> để máy chủ kiểm tra ID Token và trạng thái tài khoản.'
        );
        return;
      }

      fetch(CONFIG.apiBaseUrl + CONFIG.endpoints.googleAuth, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          idToken: response.credential,
          intent: state.pendingGoogleAction
        })
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (data) {
            return { ok: res.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok) {
            showBanner(
              bannerTarget,
              'error',
              'Xác thực Google không thành công',
              escapeHtml((result.data && result.data.message) || 'Máy chủ không thể xác minh tài khoản Google.')
            );
            return;
          }

          var data = result.data || {};
          // Backend verified Google ID Token:
          // 1) Existing complete account -> redirect to signed-in experience
          if (data.status === 'AUTHENTICATED' && !data.needsProfileCompletion) {
            window.location.href = data.redirectUrl || 'index.html';
            return;
          }

          // 2) New Google registration or missing required DOB/Phone -> request completion
          if (data.needsProfileCompletion || data.status === 'NEEDS_PROFILE_COMPLETION') {
            openGoogleProfileCompletion(data.profile || {}, data.sessionToken || '');
            return;
          }

          showBanner(
            bannerTarget,
            'info',
            'Phản hồi xác thực chưa xác định',
            'Vui lòng kiểm tra cấu trúc phản hồi từ endpoint <code>' + escapeHtml(CONFIG.endpoints.googleAuth) + '</code>.'
          );
        })
        .catch(function () {
          showBanner(
            bannerTarget,
            'error',
            'Lỗi kết nối máy chủ xác thực Google',
            'Không thể gửi Google ID Token đến máy chủ Backend.'
          );
        });
    }

    function loadGoogleIdentityScript(onReady) {
      if (window.google && window.google.accounts && window.google.accounts.id) {
        state.gisLoaded = true;
        onReady();
        return;
      }

      var existing = document.getElementById('casic-gis-script');
      if (existing) {
        existing.addEventListener('load', onReady, { once: true });
        return;
      }

      var script = document.createElement('script');
      script.id = 'casic-gis-script';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = function () {
        state.gisLoaded = true;
        onReady();
      };
      script.onerror = function () {
        var bannerTarget = state.pendingGoogleAction === 'register' ? authRegisterBanner : authLoginBanner;
        showBanner(
          bannerTarget,
          'error',
          'Không thể tải Google Identity Services',
          'Kiểm tra kết nối mạng hoặc chính sách chặn tải tập lệnh từ <code>accounts.google.com</code>.'
        );
      };
      document.head.appendChild(script);
    }

    function triggerGoogleAuth(action) {
      state.pendingGoogleAction = action === 'register' ? 'register' : 'login';
      var bannerTarget = state.pendingGoogleAction === 'register' ? authRegisterBanner : authLoginBanner;
      hideBanner(bannerTarget);

      // Strict No-Fake-Google-Auth Rule: do NOT simulate Google sign-in if Client ID / Backend is absent
      if (!CONFIG.googleClientId || !CONFIG.apiBaseUrl) {
        if (state.pendingGoogleAction === 'register') {
          showBanner(
            bannerTarget,
            'info',
            'Google Identity Services — Sẵn sàng cấu hình tích hợp',
            'Chưa cấu hình <code>GOOGLE_CLIENT_ID</code> và máy chủ Backend nên hệ thống không giả lập đăng ký Google. Khi tích hợp thực tế, hệ thống sẽ xác minh Google ID Token, kiểm tra tài khoản đã tồn tại, lấy sẵn <strong>Họ tên &amp; Email</strong> từ Google và yêu cầu bổ sung <strong>Ngày sinh &amp; Số điện thoại</strong> nếu còn thiếu.'
          );
        } else {
          showBanner(
            bannerTarget,
            'info',
            'Google Identity Services — Sẵn sàng cấu hình tích hợp',
            'Chưa cấu hình <code>GOOGLE_CLIENT_ID</code> và máy chủ Backend nên hệ thống không giả lập đăng nhập Google. Vui lòng cấu hình <code>window.CASIC_AUTH_CONFIG.googleClientId</code> và <code>apiBaseUrl</code> khi triển khai Backend OAuth.'
          );
        }
        return;
      }

      loadGoogleIdentityScript(function () {
        if (!window.google || !window.google.accounts || !window.google.accounts.id) return;
        if (!state.gisInitialized) {
          window.google.accounts.id.initialize({
            client_id: CONFIG.googleClientId,
            callback: handleGoogleCredentialResponse,
            auto_select: false,
            cancel_on_tap_outside: true
          });
          state.gisInitialized = true;
        }
        window.google.accounts.id.prompt();
      });
    }

    root.querySelectorAll('[data-google-action]').forEach(function (gBtn) {
      gBtn.addEventListener('click', function () {
        triggerGoogleAuth(gBtn.getAttribute('data-google-action'));
      });
    });

    /* ------------------------------------------------------------------------
       GOOGLE PROFILE COMPLETION FORM (DOB + PHONE)
       ------------------------------------------------------------------------ */
    function validateGoogleDobField() {
      return setFieldError(googleDob, errGoogleDob, validateDob(googleDob ? googleDob.value : ''));
    }

    function validateGooglePhoneField() {
      var val = String(googlePhone ? googlePhone.value : '').trim();
      if (!val) return setFieldError(googlePhone, errGooglePhone, 'Vui lòng nhập số điện thoại.');
      if (!isValidPhone(val)) return setFieldError(googlePhone, errGooglePhone, 'Số điện thoại Việt Nam chưa hợp lệ.');
      return setFieldError(googlePhone, errGooglePhone, '');
    }

    if (googleDob) googleDob.addEventListener('change', function () { if (googleDob.classList.contains('is-invalid')) validateGoogleDobField(); });
    if (googlePhone) googlePhone.addEventListener('input', function () { if (googlePhone.classList.contains('is-invalid')) validateGooglePhoneField(); });

    if (formGoogleComplete) {
      formGoogleComplete.addEventListener('submit', function (e) {
        e.preventDefault();
        hideBanner(authGoogleBanner);

        var okDob = validateGoogleDobField();
        var okPhone = validateGooglePhoneField();
        if (!okDob) { googleDob.focus(); return; }
        if (!okPhone) { googlePhone.focus(); return; }

        if (!CONFIG.apiBaseUrl) {
          showBanner(
            authGoogleBanner,
            'blue',
            'Thông tin bổ sung hợp lệ — Chờ kết nối Backend',
            'Ngày sinh và số điện thoại đã hợp lệ; cần kết nối Backend (<code>POST ' +
              escapeHtml(CONFIG.endpoints.completeGoogleProfile) +
              '</code>) để hoàn tất tạo tài khoản liên kết Google.'
          );
          return;
        }

        fetch(CONFIG.apiBaseUrl + CONFIG.endpoints.completeGoogleProfile, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            sessionToken: state.pendingGoogleSessionToken,
            dob: googleDob.value,
            phone: normalizePhone(googlePhone.value)
          })
        })
          .then(function (res) {
            return res.json().catch(function () { return {}; }).then(function (data) {
              return { ok: res.ok, data: data };
            });
          })
          .then(function (result) {
            if (!result.ok) {
              showBanner(
                authGoogleBanner,
                'error',
                'Không thể hoàn tất hồ sơ',
                escapeHtml((result.data && result.data.message) || 'Máy chủ không thể cập nhật thông tin hồ sơ Google.')
              );
              return;
            }
            window.location.href = (result.data && result.data.redirectUrl) || 'index.html';
          })
          .catch(function () {
            showBanner(
              authGoogleBanner,
              'error',
              'Lỗi kết nối máy chủ',
              'Không thể hoàn tất hồ sơ Google do lỗi kết nối.'
            );
          });
      });
    }

    /* ------------------------------------------------------------------------
       DEMO ACCOUNT PRE-FILL (FRONTEND DEMO MODE) & COPY BUTTONS
       ------------------------------------------------------------------------ */
    function prefillDemoLogin(force) {
      if (CONFIG.apiBaseUrl) return;
      var seeds = window.CASIC_DEMO_ACCOUNTS_SEED;
      var demoAcc = Array.isArray(seeds) && seeds.length > 0 ? seeds[0] : null;
      if (!demoAcc) return;

      var activeAcc = demoAcc;
      if (window.CASIC_AUTH_SESSION && typeof window.CASIC_AUTH_SESSION.getAllAccounts === 'function') {
        var allAccs = window.CASIC_AUTH_SESSION.getAllAccounts() || [];
        var found = allAccs.find(function (a) {
          return a && (a.id === demoAcc.id || String(a.email || '').toLowerCase() === String(demoAcc.email || '').toLowerCase());
        });
        if (found) activeAcc = found;
      }

      if (loginIdentifier && (force || !loginIdentifier.value)) {
        loginIdentifier.value = activeAcc.email || activeAcc.phone || '';
        setFieldError(loginIdentifier, errLoginIdentifier, '');
      }
      if (loginPassword && (force || !loginPassword.value || loginPassword.value === demoAcc.password)) {
        loginPassword.value = activeAcc.password || demoAcc.password || '';
        setFieldError(loginPassword, errLoginPassword, '');
      }
      if (force) hideBanner(authLoginBanner);
    }

    var btnFillDemoQuick = document.getElementById('btnFillDemoQuick');
    if (btnFillDemoQuick) {
      btnFillDemoQuick.addEventListener('click', function () {
        prefillDemoLogin(true);
        if (btnLoginSubmit) btnLoginSubmit.focus();
      });
    }

    prefillDemoLogin(false);

    function fallbackCopy(val, onDone) {
      var ta = document.createElement('textarea');
      ta.value = val;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (_) {}
      document.body.removeChild(ta);
      onDone();
    }

    root.querySelectorAll('[data-copy-demo]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var val = btn.getAttribute('data-copy-demo') || '';
        if (!val) return;
        var markCopied = function () {
          btn.classList.add('is-copied');
          btn.textContent = 'Đã chép';
          setTimeout(function () {
            btn.classList.remove('is-copied');
            btn.textContent = 'Sao chép';
          }, 1800);
        };
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(val).then(markCopied).catch(function () {
            fallbackCopy(val, markCopied);
          });
        } else {
          fallbackCopy(val, markCopied);
        }
      });
    });

    var authSessionNotice = document.getElementById('authSessionNotice');
    function renderActiveSessionNotice() {
      if (!authSessionNotice) return;
      var store = window.CASIC_AUTH_SESSION;
      var session = store && typeof store.getSession === 'function' ? store.getSession() : null;
      if (!session) {
        authSessionNotice.hidden = true;
        authSessionNotice.textContent = '';
        return;
      }

      authSessionNotice.hidden = false;
      authSessionNotice.innerHTML =
        '<div>Bạn đang đăng nhập với tài khoản <strong>' + escapeHtml(session.fullName) + '</strong> ' +
        '(<code>' + escapeHtml(session.username) + '</code>).</div>' +
        '<div class="auth-session-card__actions">' +
          '<a class="auth-session-card__btn" href="ho-so.html">Hồ sơ cá nhân</a>' +
          '<a class="auth-session-card__btn auth-session-card__btn--outline" href="lich-cua-toi.html">Lịch đặt của tôi</a>' +
          '<button type="button" class="auth-session-card__btn auth-session-card__btn--danger" id="authInlineLogoutBtn">Đăng xuất</button>' +
        '</div>';

      var inlineOut = document.getElementById('authInlineLogoutBtn');
      if (inlineOut) {
        inlineOut.addEventListener('click', function () {
          store.logout();
          renderActiveSessionNotice();
        });
      }
    }

    window.addEventListener('casic:auth:changed', renderActiveSessionNotice);
    renderActiveSessionNotice();

    /* ------------------------------------------------------------------------
       PUBLIC API FOR FUTURE BACKEND / QA HOOKS
       ------------------------------------------------------------------------ */
    window.CASIC_AUTH_API = {
      getMode: function () { return state.mode; },
      switchMode: function (m) { switchMode(m, { updateUrl: true }); },
      openGoogleProfileCompletion: openGoogleProfileCompletion,
      config: CONFIG
    };

    // Boot initial mode from URL query (?mode=login | ?mode=register)
    switchMode(readModeFromUrl(), { updateUrl: false, clearBanners: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAuthPage);
  } else {
    initAuthPage();
  }
})();
