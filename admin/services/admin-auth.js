/* ============================================================================
   CASIC ADMIN — AUTHENTICATION & ROUTE GUARD (admin/services/admin-auth.js)
   Demo Credentials: admin@gmail.com / Admin@123 (CASIC Administrator / Super Admin)
   NOTE: Frontend demo auth only — NOT production security. Ready for future
   Backend JWT / HttpOnly Session Cookie replacement.
   ============================================================================ */

(function (global) {
  'use strict';

  var SESSION_KEY = 'casic_admin_session_v1';
  var CRED_KEY = 'casic_admin_demo_cred_v1';

  var DEFAULT_ADMIN = {
    id: 'adm-casic-001',
    email: 'admin@gmail.com',
    password: 'Admin@123',
    fullName: 'CASIC Administrator',
    role: 'Super Admin',
    permissions: 'Quyền quản trị toàn hệ thống',
    initials: 'CA'
  };

  function safeGet(storage, key) {
    try { return storage.getItem(key); } catch (_) { return null; }
  }

  function safeSet(storage, key, value) {
    try { storage.setItem(key, value); return true; } catch (_) { return false; }
  }

  function safeRemove(storage, key) {
    try { storage.removeItem(key); } catch (_) {}
  }

  function getStoredCred() {
    var raw = safeGet(global.localStorage, CRED_KEY);
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.email && parsed.password) {
          return Object.assign({}, DEFAULT_ADMIN, parsed);
        }
      } catch (_) {}
    }
    return Object.assign({}, DEFAULT_ADMIN);
  }

  function getSession() {
    var raw = safeGet(global.sessionStorage, SESSION_KEY) || safeGet(global.localStorage, SESSION_KEY);
    if (!raw) return null;
    try {
      var sess = JSON.parse(raw);
      if (sess && sess.id && sess.email) return sess;
    } catch (_) {}
    return null;
  }

  function isAuthenticated() {
    return Boolean(getSession());
  }

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
  }

  function login(email, password, remember) {
    var cleanEmail = String(email || '').trim().toLowerCase();
    var rawPw = String(password || '');

    if (!cleanEmail) {
      return { ok: false, field: 'email', message: 'Vui lòng nhập địa chỉ email quản trị.' };
    }
    if (!validateEmail(cleanEmail)) {
      return { ok: false, field: 'email', message: 'Địa chỉ email không đúng định dạng hợp lệ.' };
    }
    if (!rawPw) {
      return { ok: false, field: 'password', message: 'Vui lòng nhập mật khẩu đăng nhập.' };
    }

    var cred = getStoredCred();
    if (cleanEmail !== String(cred.email).toLowerCase() || rawPw !== String(cred.password)) {
      return { ok: false, field: 'form', message: 'Email hoặc mật khẩu quản trị không chính xác. Vui lòng kiểm tra lại.' };
    }

    var session = {
      id: cred.id,
      email: cred.email,
      fullName: cred.fullName,
      role: cred.role,
      permissions: cred.permissions,
      initials: cred.initials || 'CA',
      remember: Boolean(remember),
      loggedInAt: new Date().toISOString()
    };

    safeRemove(global.sessionStorage, SESSION_KEY);
    safeRemove(global.localStorage, SESSION_KEY);
    var targetStorage = remember ? global.localStorage : global.sessionStorage;
    safeSet(targetStorage, SESSION_KEY, JSON.stringify(session));

    // Append login entry to audit log directly (even when login.html doesn't load full DataService)
    try {
      var dbRaw = safeGet(global.localStorage, 'casic_admin_db_v1');
      if (dbRaw) {
        var db = JSON.parse(dbRaw);
        if (db && Array.isArray(db.logs)) {
          db.logs.unshift({
            id: 'log-' + Date.now().toString(36),
            action: 'Đăng nhập',
            module: 'Hệ thống',
            target: session.email,
            detail: 'Đăng nhập thành công vào CASIC Admin (' + session.role + ')',
            actor: session.fullName,
            createdAt: session.loggedInAt
          });
          db.logs = db.logs.slice(0, 300);
          safeSet(global.localStorage, 'casic_admin_db_v1', JSON.stringify(db));
        }
      }
    } catch (_) {}

    return { ok: true, session: session };
  }

  function logout() {
    var sess = getSession();
    if (sess && global.CASIC_ADMIN_DATA && typeof global.CASIC_ADMIN_DATA.addLog === 'function') {
      global.CASIC_ADMIN_DATA.addLog('Đăng xuất', 'Hệ thống', sess.email, 'Đăng xuất khỏi phiên quản trị CASIC Admin');
    }
    safeRemove(global.sessionStorage, SESSION_KEY);
    safeRemove(global.localStorage, SESSION_KEY);
    global.location.replace('login.html');
  }

  function requireAuth() {
    var sess = getSession();
    if (!sess) {
      var file = String(global.location.pathname || '').split('/').pop() || 'index.html';
      var nextTarget = file + (global.location.search || '') + (global.location.hash || '');
      var qs = nextTarget && nextTarget !== 'index.html' ? ('?next=' + encodeURIComponent(nextTarget)) : '';
      global.location.replace('login.html' + qs);
      return null;
    }
    return sess;
  }

  function changeDemoPassword(currentPassword, newPassword, confirmPassword) {
    var cred = getStoredCred();
    if (String(currentPassword || '') !== String(cred.password)) {
      return { ok: false, message: 'Mật khẩu hiện tại không chính xác.' };
    }
    if (!newPassword || newPassword.length < 8) {
      return { ok: false, message: 'Mật khẩu mới cần tối thiểu 8 ký tự.' };
    }
    if (!/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      return { ok: false, message: 'Mật khẩu mới phải gồm chữ hoa, chữ thường và chữ số.' };
    }
    if (newPassword !== confirmPassword) {
      return { ok: false, message: 'Xác nhận mật khẩu mới không trùng khớp.' };
    }
    if (newPassword === currentPassword) {
      return { ok: false, message: 'Mật khẩu mới phải khác mật khẩu hiện tại.' };
    }

    var nextCred = Object.assign({}, cred, { password: newPassword });
    safeSet(global.localStorage, CRED_KEY, JSON.stringify(nextCred));

    if (global.CASIC_ADMIN_DATA && typeof global.CASIC_ADMIN_DATA.addLog === 'function') {
      global.CASIC_ADMIN_DATA.addLog('Cài đặt', 'Bảo mật', cred.email, 'Đổi mật khẩu quản trị demo thành công');
    }
    return { ok: true, message: 'Đã cập nhật mật khẩu quản trị demo. Lần đăng nhập tiếp theo hãy sử dụng mật khẩu mới.' };
  }

  function resetDemoCredentials() {
    safeRemove(global.localStorage, CRED_KEY);
  }

  global.CASIC_ADMIN_AUTH = {
    SESSION_KEY: SESSION_KEY,
    DEFAULT_EMAIL: DEFAULT_ADMIN.email,
    getSession: getSession,
    isAuthenticated: isAuthenticated,
    validateEmail: validateEmail,
    login: login,
    logout: logout,
    requireAuth: requireAuth,
    changeDemoPassword: changeDemoPassword,
    resetDemoCredentials: resetDemoCredentials
  };
})(window);
