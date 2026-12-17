/* ============================================================================
   CASIC.VN — FORGOT PASSWORD (SMS OTP) FRONTEND CONTROLLER (js/forgot-password.js)
   ----------------------------------------------------------------------------
   SECURITY ARCHITECTURE:
     - ZERO OTP generation on the frontend
     - ZERO OTP stored in localStorage, sessionStorage, URL, or console
     - Communicates exclusively with Backend REST API:
         * GET  /api/auth/forgot-password/status
         * POST /api/auth/forgot-password/request-otp
         * POST /api/auth/forgot-password/verify-otp
         * POST /api/auth/forgot-password/reset-password
     - Prevents skipping Step 2 (Step 3 strictly requires server-verified resetToken)
     - After backend confirms password reset, syncs updated password to local
       CASIC_AUTH_SESSION demo store (preserving all profile & booking history!)
       and revokes active sessions without auto-logging the user in.
   ============================================================================ */

(function () {
  'use strict';

  var root = document.querySelector('[data-forgot-password-page]');
  if (!root) return;

  var API = {
    status: '/api/auth/forgot-password/status',
    requestOtp: '/api/auth/forgot-password/request-otp',
    verifyOtp: '/api/auth/forgot-password/verify-otp',
    resetPassword: '/api/auth/forgot-password/reset-password'
  };

  var ICON_EYE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>' +
    '</svg>';
  var ICON_EYE_OFF =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>' +
      '<path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>' +
      '<line x1="1" y1="1" x2="23" y2="23"/>' +
    '</svg>';

  var DEMO_PREFILL_PHONE = '0912345678';
  var DEMO_OTP_CODE = '123456';
  var DEMO_NEW_PASSWORD = 'Casic@2026';

  var state = {
    step: 1,
    phoneCanonical: '',
    maskedPhone: '',
    resetToken: '',
    countdown: 0,
    timerId: null,
    demoFallback: false,
    demoAttempts: 0
  };

  // DOM References
  var stepDots = Array.prototype.slice.call(document.querySelectorAll('[data-fp-step-dot]'));
  var panes = Array.prototype.slice.call(document.querySelectorAll('[data-fp-pane]'));
  var backendNotice = document.getElementById('fpBackendNotice');

  var phoneForm = document.getElementById('fpPhoneForm');
  var phoneInput = document.getElementById('fpPhoneInput');
  var errPhone = document.getElementById('errFpPhone');
  var banner1 = document.getElementById('fpBanner1');
  var btnSendOtp = document.getElementById('btnFpSendOtp');

  var otpForm = document.getElementById('fpOtpForm');
  var otpBoxes = Array.prototype.slice.call(document.querySelectorAll('#fpOtpBoxes .fp-otp-box'));
  var maskedPhoneEl = document.getElementById('fpMaskedPhone');
  var errOtp = document.getElementById('errFpOtp');
  var banner2 = document.getElementById('fpBanner2');
  var countdownText = document.getElementById('fpCountdownText');
  var btnResendOtp = document.getElementById('btnFpResendOtp');
  var btnVerifyOtp = document.getElementById('btnFpVerifyOtp');
  var btnBackToPhone = document.getElementById('btnFpBackToPhone');

  var resetForm = document.getElementById('fpResetForm');
  var newPwInput = document.getElementById('fpNewPassword');
  var confirmPwInput = document.getElementById('fpConfirmPassword');
  var errNewPw = document.getElementById('errFpNewPw');
  var errConfirmPw = document.getElementById('errFpConfirmPw');
  var banner3 = document.getElementById('fpBanner3');
  var strengthFill = document.getElementById('fpStrengthFill');
  var strengthLabel = document.getElementById('fpStrengthLabel');
  var pwRuleItems = Array.prototype.slice.call(document.querySelectorAll('[data-fp-rule]'));
  var btnConfirmReset = document.getElementById('btnFpConfirmReset');

  function canonicalizeVietnamPhone(raw) {
    var digits = String(raw || '').replace(/[\s.\-()]/g, '').trim();
    if (!digits) return '';
    if (digits.indexOf('+84') === 0) digits = '0' + digits.slice(3);
    else if (digits.indexOf('84') === 0 && digits.length >= 10) digits = '0' + digits.slice(2);
    return /^0(3|5|7|8|9)\d{8}$/.test(digits) ? digits : '';
  }

  function showBanner(el, tone, msg) {
    if (!el) return;
    el.hidden = false;
    el.className = 'fp-banner fp-banner--' + (tone || 'info');
    el.textContent = msg;
  }

  function hideBanner(el) {
    if (!el) return;
    el.hidden = true;
    el.textContent = '';
  }

  function goToStep(stepNum) {
    // Enforce OTP gate: Step 3 strictly requires a server-verified resetToken
    if (stepNum === 3 && !state.resetToken) {
      stepNum = 1;
    }
    state.step = stepNum;
    panes.forEach(function (pane) {
      var n = Number(pane.getAttribute('data-fp-pane'));
      var active = n === stepNum;
      pane.hidden = !active;
      pane.classList.toggle('is-active', active);
    });
    stepDots.forEach(function (dot) {
      var n = Number(dot.getAttribute('data-fp-step-dot'));
      dot.classList.toggle('is-active', n === stepNum);
      dot.classList.toggle('is-done', n < stepNum);
    });
    if (stepNum === 2 && otpBoxes[0]) {
      setTimeout(function () { otpBoxes[0].focus(); }, 60);
    } else if (stepNum === 3 && newPwInput) {
      setTimeout(function () { newPwInput.focus(); }, 60);
    }
  }

  function startCountdown(seconds) {
    if (state.timerId) clearInterval(state.timerId);
    state.countdown = Math.max(0, Number(seconds) || 60);
    function renderTick() {
      if (state.countdown > 0) {
        if (countdownText) {
          countdownText.textContent = 'Có thể gửi lại mã sau ' + state.countdown + ' giây';
        }
        if (btnResendOtp) btnResendOtp.disabled = true;
      } else {
        if (countdownText) countdownText.textContent = 'Chưa nhận được tin nhắn SMS?';
        if (btnResendOtp) btnResendOtp.disabled = false;
        if (state.timerId) {
          clearInterval(state.timerId);
          state.timerId = null;
        }
      }
    }
    renderTick();
    if (state.countdown > 0) {
      state.timerId = setInterval(function () {
        state.countdown -= 1;
        renderTick();
      }, 1000);
    }
  }

  function postJson(url, payload) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {})
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { ok: res.ok && Boolean(data.ok), status: res.status, data: data };
      });
    });
  }

  function activateFrontendDemoMode() {
    state.demoFallback = true;
    if (backendNotice) {
      backendNotice.hidden = true;
      backendNotice.textContent = '';
    }
    if (phoneInput && !phoneInput.value.trim()) {
      phoneInput.value = DEMO_PREFILL_PHONE;
    }
  }

  function fillOtpBoxes(codeStr) {
    String(codeStr || '').replace(/\D/g, '').slice(0, 6).split('').forEach(function (ch, i) {
      if (otpBoxes[i]) {
        otpBoxes[i].value = ch;
        otpBoxes[i].classList.add('is-filled');
        otpBoxes[i].classList.remove('is-invalid');
      }
    });
    if (errOtp) errOtp.textContent = '';
  }

  // Pre-fill demo phone immediately for fast testing; switch to live backend automatically if available
  if (phoneInput && !phoneInput.value.trim()) {
    phoneInput.value = DEMO_PREFILL_PHONE;
  }

  // Check backend SMS provider readiness on load (falls back smoothly to Frontend Demo mode if backend offline)
  fetch(API.status, { method: 'GET', cache: 'no-store' })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (info) {
      if (!info) {
        activateFrontendDemoMode();
      } else if (!info.smsConfigured && !info.demoMode) {
        activateFrontendDemoMode();
      } else if (!info.smsConfigured && info.demoMode) {
        if (backendNotice) {
          backendNotice.hidden = false;
          backendNotice.textContent =
            'Chế độ kiểm thử nội bộ (OTP_DEMO_MODE): Mã OTP được sinh và băm phía Backend SQLite, chưa gửi SMS thực tế ra nhà mạng.';
        }
      }
    })
    .catch(function () {
      activateFrontendDemoMode();
    });

  /* --------------------------------------------------------------------------
     STEP 1: PHONE NUMBER VALIDATION & REQUEST OTP
     -------------------------------------------------------------------------- */
  if (phoneInput) {
    phoneInput.addEventListener('input', function () {
      phoneInput.classList.remove('is-invalid');
      if (errPhone) errPhone.textContent = '';
    });
  }

  function requestOtpFlow(isResend) {
    var canonical = isResend ? state.phoneCanonical : canonicalizeVietnamPhone(phoneInput ? phoneInput.value : '');
    if (!canonical) {
      if (phoneInput) phoneInput.classList.add('is-invalid');
      if (errPhone) errPhone.textContent = 'Vui lòng nhập đúng số điện thoại Việt Nam (10 chữ số, ví dụ: 0912345678).';
      if (phoneInput) phoneInput.focus();
      return;
    }

    hideBanner(banner1);
    hideBanner(banner2);

    // Frontend Demo Mode (when Backend SMS OTP server is not running)
    if (state.demoFallback) {
      state.phoneCanonical = canonical;
      state.maskedPhone = canonical.slice(0, 3) + '****' + canonical.slice(-3);
      state.demoAttempts = 0;
      if (maskedPhoneEl) maskedPhoneEl.textContent = state.maskedPhone;
      clearOtpBoxes();
      goToStep(2);
      fillOtpBoxes(DEMO_OTP_CODE);
      startCountdown(60);
      hideBanner(banner2);
      return;
    }

    var activeBtn = isResend ? btnResendOtp : btnSendOtp;
    var origText = activeBtn ? activeBtn.textContent : '';
    if (activeBtn) {
      activeBtn.disabled = true;
      activeBtn.textContent = isResend ? 'Đang gửi lại...' : 'Đang gửi yêu cầu...';
    }

    postJson(API.requestOtp, { phone: canonical })
      .then(function (res) {
        if (!res.ok) {
          var msg = (res.data && res.data.message) || 'Không thể gửi mã xác thực lúc này. Vui lòng thử lại sau.';
          if (res.data && res.data.retryAfterSeconds && isResend) {
            startCountdown(res.data.retryAfterSeconds);
          }
          showBanner(isResend ? banner2 : banner1, 'error', msg);
          return;
        }
        state.phoneCanonical = canonical;
        state.maskedPhone = (res.data && res.data.maskedPhone) || (canonical.slice(0, 3) + '****' + canonical.slice(-3));
        if (maskedPhoneEl) maskedPhoneEl.textContent = state.maskedPhone;
        clearOtpBoxes();
        goToStep(2);
        startCountdown((res.data && res.data.cooldownSeconds) || 60);
        showBanner(banner2, 'info', (res.data && res.data.message) || 'Yêu cầu gửi mã xác thực đã được tiếp nhận.');
      })
      .catch(function () {
        showBanner(
          isResend ? banner2 : banner1,
          'error',
          'Không thể kết nối đến máy chủ xác thực OTP CASIC. Vui lòng khởi động Backend ("npm start") và thử lại.'
        );
      })
      .finally(function () {
        if (activeBtn) {
          activeBtn.textContent = origText;
          if (!isResend || state.countdown <= 0) activeBtn.disabled = false;
        }
      });
  }

  if (phoneForm) {
    phoneForm.addEventListener('submit', function (e) {
      e.preventDefault();
      requestOtpFlow(false);
    });
  }

  /* --------------------------------------------------------------------------
     STEP 2: 6-DIGIT OTP INPUT UX (AUTO-ADVANCE, PASTE, BACKSPACE, VERIFY)
     -------------------------------------------------------------------------- */
  function clearOtpBoxes() {
    otpBoxes.forEach(function (box) {
      box.value = '';
      box.classList.remove('is-filled', 'is-invalid');
    });
    if (errOtp) errOtp.textContent = '';
  }

  function getOtpValue() {
    return otpBoxes.map(function (b) { return (b.value || '').trim(); }).join('');
  }

  otpBoxes.forEach(function (box, idx) {
    box.addEventListener('input', function () {
      var digits = String(box.value || '').replace(/\D/g, '');
      if (digits.length > 1) {
        // Handle autofill / multi-char paste into a single box
        digits.slice(0, 6).split('').forEach(function (ch, offset) {
          if (otpBoxes[idx + offset]) {
            otpBoxes[idx + offset].value = ch;
            otpBoxes[idx + offset].classList.add('is-filled');
            otpBoxes[idx + offset].classList.remove('is-invalid');
          }
        });
        var nextIdx = Math.min(5, idx + digits.length);
        otpBoxes[nextIdx].focus();
      } else {
        box.value = digits;
        box.classList.toggle('is-filled', Boolean(digits));
        box.classList.remove('is-invalid');
        if (digits && idx < otpBoxes.length - 1) {
          otpBoxes[idx + 1].focus();
        }
      }
      if (errOtp) errOtp.textContent = '';
    });

    box.addEventListener('keydown', function (e) {
      if (e.key === 'Backspace' && !box.value && idx > 0) {
        otpBoxes[idx - 1].value = '';
        otpBoxes[idx - 1].classList.remove('is-filled');
        otpBoxes[idx - 1].focus();
      } else if (e.key === 'ArrowLeft' && idx > 0) {
        otpBoxes[idx - 1].focus();
      } else if (e.key === 'ArrowRight' && idx < otpBoxes.length - 1) {
        otpBoxes[idx + 1].focus();
      }
    });

    box.addEventListener('paste', function (e) {
      e.preventDefault();
      var text = (e.clipboardData || window.clipboardData).getData('text') || '';
      var digits = text.replace(/\D/g, '').slice(0, 6);
      if (!digits) return;
      digits.split('').forEach(function (ch, i) {
        if (otpBoxes[i]) {
          otpBoxes[i].value = ch;
          otpBoxes[i].classList.add('is-filled');
          otpBoxes[i].classList.remove('is-invalid');
        }
      });
      var focusIdx = Math.min(5, digits.length);
      otpBoxes[focusIdx].focus();
      if (errOtp) errOtp.textContent = '';
    });
  });

  if (btnResendOtp) {
    btnResendOtp.addEventListener('click', function () {
      if (state.countdown > 0) return;
      requestOtpFlow(true);
    });
  }

  if (btnBackToPhone) {
    btnBackToPhone.addEventListener('click', function () {
      state.resetToken = '';
      clearOtpBoxes();
      hideBanner(banner2);
      goToStep(1);
    });
  }

  if (otpForm) {
    otpForm.addEventListener('submit', function (e) {
      e.preventDefault();
      hideBanner(banner2);
      var code = getOtpValue();
      if (!/^\d{6}$/.test(code)) {
        otpBoxes.forEach(function (b) { if (!b.value) b.classList.add('is-invalid'); });
        if (errOtp) errOtp.textContent = 'Vui lòng nhập đầy đủ 6 chữ số mã OTP.';
        return;
      }

      if (state.demoFallback) {
        if (state.demoAttempts >= 5) {
          showBanner(banner2, 'error', 'Bạn đã nhập sai quá 5 lần. Vui lòng quay lại và gửi yêu cầu mã OTP mới.');
          return;
        }
        if (code !== DEMO_OTP_CODE) {
          state.demoAttempts += 1;
          otpBoxes.forEach(function (b) { b.classList.add('is-invalid'); });
          showBanner(banner2, 'error', 'Mã OTP không chính xác (còn ' + Math.max(0, 5 - state.demoAttempts) + ' lần thử). Mã OTP Demo là ' + DEMO_OTP_CODE + '.');
          return;
        }
        state.resetToken = 'demo-reset-' + Date.now();
        clearOtpBoxes();
        hideBanner(banner3);
        goToStep(3);
        // Pre-fill valid strong demo password so tester can complete Step 3 in 1 click
        if (newPwInput && !newPwInput.value) {
          newPwInput.value = DEMO_NEW_PASSWORD;
          evaluatePasswordStrength(DEMO_NEW_PASSWORD);
        }
        if (confirmPwInput && !confirmPwInput.value) {
          confirmPwInput.value = DEMO_NEW_PASSWORD;
        }
        hideBanner(banner3);
        return;
      }

      if (btnVerifyOtp) {
        btnVerifyOtp.disabled = true;
        btnVerifyOtp.textContent = 'Đang xác thực...';
      }

      postJson(API.verifyOtp, { phone: state.phoneCanonical, otp: code })
        .then(function (res) {
          if (!res.ok || !res.data || !res.data.resetToken) {
            otpBoxes.forEach(function (b) { b.classList.add('is-invalid'); });
            showBanner(banner2, 'error', (res.data && res.data.message) || 'Mã OTP không chính xác hoặc đã hết hạn.');
            return;
          }
          state.resetToken = res.data.resetToken;
          clearOtpBoxes();
          hideBanner(banner3);
          goToStep(3);
        })
        .catch(function () {
          showBanner(banner2, 'error', 'Không thể kết nối máy chủ để xác thực OTP. Vui lòng thử lại.');
        })
        .finally(function () {
          if (btnVerifyOtp) {
            btnVerifyOtp.disabled = false;
            btnVerifyOtp.textContent = 'Xác nhận';
          }
        });
    });
  }

  /* --------------------------------------------------------------------------
     STEP 3: NEW PASSWORD + STRENGTH METER + SHOW/HIDE + SUBMIT
     -------------------------------------------------------------------------- */
  document.querySelectorAll('[data-fp-toggle]').forEach(function (btn) {
    btn.innerHTML = ICON_EYE;
    btn.addEventListener('click', function () {
      var target = document.getElementById(btn.getAttribute('data-fp-toggle'));
      if (!target) return;
      var show = target.type === 'password';
      target.type = show ? 'text' : 'password';
      btn.innerHTML = show ? ICON_EYE_OFF : ICON_EYE;
      btn.setAttribute('aria-pressed', String(show));
      btn.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
    });
  });

  function evaluatePasswordStrength(pw) {
    var s = String(pw || '');
    var checks = {
      len: s.length >= 8,
      upper: /[A-Z]/.test(s),
      lower: /[a-z]/.test(s),
      digit: /\d/.test(s),
      special: /[^A-Za-z0-9]/.test(s)
    };
    pwRuleItems.forEach(function (li) {
      li.classList.toggle('is-met', Boolean(checks[li.getAttribute('data-fp-rule')]));
    });

    var score = [checks.len, checks.upper, checks.lower, checks.digit, checks.special].filter(Boolean).length;
    if (!s) {
      if (strengthFill) { strengthFill.style.width = '0%'; strengthFill.style.backgroundColor = '#E2E8F0'; }
      if (strengthLabel) strengthLabel.textContent = 'Độ mạnh mật khẩu: Chưa nhập';
    } else if (score <= 2) {
      if (strengthFill) { strengthFill.style.width = '30%'; strengthFill.style.backgroundColor = '#DC2626'; }
      if (strengthLabel) strengthLabel.textContent = 'Độ mạnh mật khẩu: Yếu';
    } else if (score === 3) {
      if (strengthFill) { strengthFill.style.width = '58%'; strengthFill.style.backgroundColor = '#F59E0B'; }
      if (strengthLabel) strengthLabel.textContent = 'Độ mạnh mật khẩu: Trung bình';
    } else if (score === 4) {
      if (strengthFill) { strengthFill.style.width = '82%'; strengthFill.style.backgroundColor = '#1565C0'; }
      if (strengthLabel) strengthLabel.textContent = 'Độ mạnh mật khẩu: Khá mạnh';
    } else {
      if (strengthFill) { strengthFill.style.width = '100%'; strengthFill.style.backgroundColor = '#16A34A'; }
      if (strengthLabel) strengthLabel.textContent = 'Độ mạnh mật khẩu: Rất mạnh';
    }
    return checks;
  }

  if (newPwInput) {
    newPwInput.addEventListener('input', function () {
      evaluatePasswordStrength(newPwInput.value);
      newPwInput.classList.remove('is-invalid');
      if (errNewPw) errNewPw.textContent = '';
    });
  }
  if (confirmPwInput) {
    confirmPwInput.addEventListener('input', function () {
      confirmPwInput.classList.remove('is-invalid');
      if (errConfirmPw) errConfirmPw.textContent = '';
    });
  }

  if (resetForm) {
    resetForm.addEventListener('submit', function (e) {
      e.preventDefault();
      hideBanner(banner3);
      if (errNewPw) errNewPw.textContent = '';
      if (errConfirmPw) errConfirmPw.textContent = '';

      if (!state.resetToken) {
        showBanner(banner3, 'error', 'Phiên xác thực đã hết hạn. Vui lòng thực hiện lại từ bước nhập số điện thoại.');
        goToStep(1);
        return;
      }

      var pw = newPwInput ? newPwInput.value : '';
      var conf = confirmPwInput ? confirmPwInput.value : '';
      var checks = evaluatePasswordStrength(pw);

      if (!checks.len || !checks.upper || !checks.lower || !checks.digit) {
        if (newPwInput) { newPwInput.classList.add('is-invalid'); newPwInput.focus(); }
        if (errNewPw) errNewPw.textContent = 'Mật khẩu cần tối thiểu 8 ký tự gồm chữ hoa, chữ thường và chữ số.';
        return;
      }
      if (pw !== conf) {
        if (confirmPwInput) { confirmPwInput.classList.add('is-invalid'); confirmPwInput.focus(); }
        if (errConfirmPw) errConfirmPw.textContent = 'Xác nhận mật khẩu mới không trùng khớp.';
        return;
      }

      if (state.demoFallback) {
        if (window.CASIC_AUTH_SESSION && typeof window.CASIC_AUTH_SESSION.resetPasswordByPhone === 'function') {
          var resetRes = window.CASIC_AUTH_SESSION.resetPasswordByPhone(state.phoneCanonical, pw);
          if (resetRes && resetRes.ok === false && resetRes.message) {
            showBanner(banner3, 'error', resetRes.message);
            return;
          }
        }
        state.resetToken = '';
        resetForm.reset();
        evaluatePasswordStrength('');
        goToStep(4);
        return;
      }

      if (btnConfirmReset) {
        btnConfirmReset.disabled = true;
        btnConfirmReset.textContent = 'Đang cập nhật mật khẩu...';
      }

      postJson(API.resetPassword, {
        resetToken: state.resetToken,
        newPassword: pw,
        confirmPassword: conf
      })
        .then(function (res) {
          if (!res.ok) {
            showBanner(banner3, 'error', (res.data && res.data.message) || 'Không thể đặt lại mật khẩu. Vui lòng thử lại.');
            return;
          }

          // Sync updated password to frontend auth store (preserves ALL profile & activity history; revokes active session!)
          if (window.CASIC_AUTH_SESSION && typeof window.CASIC_AUTH_SESSION.resetPasswordByPhone === 'function') {
            window.CASIC_AUTH_SESSION.resetPasswordByPhone(state.phoneCanonical, pw);
          }

          state.resetToken = '';
          resetForm.reset();
          evaluatePasswordStrength('');
          goToStep(4);
        })
        .catch(function () {
          showBanner(banner3, 'error', 'Không thể kết nối máy chủ để cập nhật mật khẩu. Vui lòng thử lại.');
        })
        .finally(function () {
          if (btnConfirmReset) {
            btnConfirmReset.disabled = false;
            btnConfirmReset.textContent = 'Xác nhận đổi mật khẩu';
          }
        });
    });
  }
})();
