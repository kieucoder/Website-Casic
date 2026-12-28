/* ============================================================================
   CASIC.VN — FRONTEND AUTH SESSION, PROFILE STORE, ACTIVITY LOG & HEADER MENU
   File: js/auth-session.js
   - Manages demo accounts store (seeded once idempotently from auth-demo-data.js)
   - Separates persistent account/profile store ('casic_demo_accounts_v1') from
     active session state ('casic_auth_session_v1') and user activity logs
     ('casic_user_activity_v1')
   - Authenticates by Username OR Email (case-insensitive) + Password (case-sensitive)
   - Preserves immutable account metadata (id, role, status, created_at)
   - Supports Profile update & Password change strictly scoped to logged-in userId
   - Updates shared Header across ALL pages with Avatar (image or initials) + Name
     + Account Menu (Hồ sơ cá nhân, [Admin only], Đăng xuất)
   - Preserves all booking & activity data upon logout
   - Backend-ready abstraction: swap storage methods with fetch() API endpoints
     when connecting the real CASIC Backend + Database (never store plaintext
     passwords in localStorage in production)
   ============================================================================ */

(function (global) {
  'use strict';

  var ACCOUNTS_KEY = 'casic_demo_accounts_v1';
  var SESSION_KEY = 'casic_auth_session_v1';
  var RETURN_URL_KEY = 'casic_auth_return_url_v1';
  var ACTIVITY_KEY = 'casic_user_activity_v1';

  var ROLE_LABELS = {
    user: 'Khách hàng',
    admin: 'Quản trị viên'
  };

  var STATUS_LABELS = {
    ACTIVE: 'Đang hoạt động',
    INACTIVE: 'Chưa kích hoạt',
    LOCKED: 'Đã khóa'
  };

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var USERNAME_RE = /^[A-Za-z0-9._-]{3,50}$/;
  var VN_PHONE_RE = /^(0|\+84)[35789]\d{8}$/;

  function safeGet(storage, key) {
    try {
      return storage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSet(storage, key, val) {
    try {
      storage.setItem(key, val);
      return true;
    } catch (_) {
      return false;
    }
  }

  function safeRemove(storage, key) {
    try {
      storage.removeItem(key);
      return true;
    } catch (_) {
      return false;
    }
  }

  function safeParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      var parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  /**
   * Format an ISO timestamp into strict DD/MM/YYYY HH:mm display string.
   * Never fabricates current date/time when timestamp is empty or invalid.
   */
  function formatDateTimeVN(isoStr) {
    if (!isoStr) return '';
    var d = new Date(isoStr);
    if (isNaN(d.getTime())) return '';
    return (
      pad2(d.getDate()) +
      '/' +
      pad2(d.getMonth() + 1) +
      '/' +
      d.getFullYear() +
      ' ' +
      pad2(d.getHours()) +
      ':' +
      pad2(d.getMinutes())
    );
  }

  function formatDatePartsVN(isoStr) {
    if (!isoStr) return { date: '--/--/----', time: '--:--' };
    var d = new Date(isoStr);
    if (isNaN(d.getTime())) return { date: '--/--/----', time: '--:--' };
    return {
      date: pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear(),
      time: pad2(d.getHours()) + ':' + pad2(d.getMinutes())
    };
  }

  function normalizePhone(raw) {
    return String(raw || '').replace(/[\s.-]+/g, '').trim();
  }

  function isValidPhone(raw) {
    var cleaned = normalizePhone(raw);
    return VN_PHONE_RE.test(cleaned);
  }

  function isValidEmail(raw) {
    return EMAIL_RE.test(String(raw || '').trim());
  }

  /* --------------------------------------------------------------------------
     1. USER ACTIVITY LOG STORE (REAL RECORDED EVENTS ONLY, PER USER ID)
     -------------------------------------------------------------------------- */
  function readAllActivities() {
    var parsed = safeParse(safeGet(global.localStorage, ACTIVITY_KEY), []);
    return Array.isArray(parsed) ? parsed : [];
  }

  function saveAllActivities(list) {
    safeSet(global.localStorage, ACTIVITY_KEY, JSON.stringify((Array.isArray(list) ? list : []).slice(0, 400)));
  }

  /**
   * Append a genuine user activity event scoped strictly to userId.
   */
  function logActivity(userId, entry) {
    if (!userId || !entry || !entry.title) return null;
    var all = readAllActivities();
    var rec = {
      id: 'act-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7),
      userId: String(userId),
      type: String(entry.type || 'SYSTEM'),
      category: String(entry.category || 'account'),
      title: String(entry.title),
      detail: String(entry.detail || ''),
      status: String(entry.status || 'Thành công'),
      statusTone: String(entry.statusTone || 'success'),
      createdAt: entry.createdAt || new Date().toISOString()
    };
    all.unshift(rec);
    saveAllActivities(all);
    global.dispatchEvent(new CustomEvent('casic:activity:updated', { detail: { userId: rec.userId, activity: rec } }));
    return rec;
  }

  function ensureAccountCreatedActivity(acc) {
    if (!acc || !acc.id) return;
    var createdIso = acc.created_at || acc.createdAt || '';
    if (!createdIso) return;
    var all = readAllActivities();
    var hasCreated = all.some(function (a) {
      return a && a.userId === acc.id && a.type === 'ACCOUNT_CREATED';
    });
    if (!hasCreated) {
      all.push({
        id: 'act-init-' + String(acc.id),
        userId: String(acc.id),
        type: 'ACCOUNT_CREATED',
        category: 'account',
        title: 'Tạo tài khoản',
        detail: 'Khởi tạo tài khoản CASIC (@' + String(acc.username || '') + ')',
        status: 'Hoàn tất',
        statusTone: 'success',
        createdAt: createdIso
      });
      saveAllActivities(all);
    }
  }

  /**
   * Get recorded activities strictly for the specified userId, newest first.
   */
  function getUserActivities(userId) {
    if (!userId) return [];
    var targetId = String(userId);
    return readAllActivities()
      .filter(function (item) {
        return item && String(item.userId) === targetId;
      })
      .sort(function (a, b) {
        var ta = Date.parse(a.createdAt || '') || 0;
        var tb = Date.parse(b.createdAt || '') || 0;
        return tb - ta;
      });
  }

  /* --------------------------------------------------------------------------
     2. IDEMPOTENT DEMO ACCOUNTS STORE (ZERO DUPLICATES ON RELOAD)
     -------------------------------------------------------------------------- */
  function getSeedAccounts() {
    var external = global.CASIC_DEMO_ACCOUNTS_SEED;
    if (Array.isArray(external) && external.length > 0) {
      return external;
    }
    return [
      {
        id: 'usr-casic-001',
        username: 'nguyenvana',
        email: 'nguyenvana@gmail.com',
        password: 'Casic@123',
        role: 'user',
        fullName: 'Nguyễn Văn A',
        phone: '0912345678',
        dob: '1994-05-18',
        gender: 'Nam',
        address: 'P. Ninh Kiều, TP. Cần Thơ',
        avatar: '',
        status: 'ACTIVE',
        created_at: '2026-01-15T08:30:00+07:00',
        last_login_at: '',
        isDemoSeed: true
      }
    ];
  }

  function ensureDemoAccountsSeeded() {
    var stored = safeParse(safeGet(global.localStorage, ACCOUNTS_KEY), []);
    if (!Array.isArray(stored)) stored = [];

    var deletedUsers = [];
    try {
      var admDbRaw = safeGet(global.localStorage, 'casic_admin_db_v1');
      var admDb = safeParse(admDbRaw, null);
      if (admDb && admDb._deleted && Array.isArray(admDb._deleted.users)) {
        deletedUsers = admDb._deleted.users.map(function (t) { return String(t || '').trim().toLowerCase(); });
      }
    } catch (_) {}

    function isAccountDeletedInAdmin(acc) {
      if (!acc || !deletedUsers.length) return false;
      var idLow = String(acc.id || '').trim().toLowerCase();
      var userLow = String(acc.username || '').trim().toLowerCase();
      var emailLow = String(acc.email || '').trim().toLowerCase();
      var phoneCanon = canonicalPhoneForLogin(acc.phone || '');
      return (
        (idLow && deletedUsers.indexOf(idLow) !== -1) ||
        (userLow && deletedUsers.indexOf(userLow) !== -1) ||
        (emailLow && deletedUsers.indexOf(emailLow) !== -1) ||
        (phoneCanon && deletedUsers.indexOf('phone:' + phoneCanon) !== -1)
      );
    }

    var changed = false;
    if (deletedUsers.length && stored.length) {
      var filteredStored = stored.filter(function (acc) { return acc && !isAccountDeletedInAdmin(acc); });
      if (filteredStored.length !== stored.length) {
        stored = filteredStored;
        changed = true;
      }
    }

    var seeds = getSeedAccounts();

    seeds.forEach(function (seed) {
      var seedUserLower = String(seed.username || '').trim().toLowerCase();
      var seedEmailLower = String(seed.email || '').trim().toLowerCase();

      var existingIdx = stored.findIndex(function (acc) {
        if (!acc) return false;
        return (
          acc.id === seed.id ||
          String(acc.username || '').trim().toLowerCase() === seedUserLower ||
          String(acc.email || '').trim().toLowerCase() === seedEmailLower
        );
      });

      if (existingIdx === -1) {
        if (isAccountDeletedInAdmin(seed)) return;
        var cloned = Object.assign({}, seed);
        if (!cloned.created_at && cloned.createdAt) cloned.created_at = cloned.createdAt;
        stored.push(cloned);
        ensureAccountCreatedActivity(cloned);
        changed = true;
      } else {
        // Gently backfill missing profile/created_at schema fields on older stored seed
        // WITHOUT overwriting user-modified fields or existing created_at!
        var cur = stored[existingIdx];
        var patched = false;
        if (!cur.created_at) {
          cur.created_at = cur.createdAt || seed.created_at || '2026-01-15T08:30:00+07:00';
          patched = true;
        }
        if (cur.phone === undefined && seed.phone) { cur.phone = seed.phone; patched = true; }
        if (cur.dob === undefined && seed.dob) { cur.dob = seed.dob; patched = true; }
        if (cur.gender === undefined && seed.gender) { cur.gender = seed.gender; patched = true; }
        if (cur.address === undefined && seed.address) { cur.address = seed.address; patched = true; }
        if (cur.avatar === undefined) { cur.avatar = seed.avatar || ''; patched = true; }
        if (cur.last_login_at === undefined) { cur.last_login_at = ''; patched = true; }
        if (patched) {
          stored[existingIdx] = cur;
          changed = true;
        }
        ensureAccountCreatedActivity(cur);
      }
    });

    // Normalize legacy createdAt -> created_at on any registered user accounts without touching value
    stored.forEach(function (acc) {
      if (acc && !acc.created_at && acc.createdAt) {
        acc.created_at = acc.createdAt;
        changed = true;
      }
    });

    if (changed || safeGet(global.localStorage, ACCOUNTS_KEY) === null) {
      safeSet(global.localStorage, ACCOUNTS_KEY, JSON.stringify(stored));
    }

    return stored;
  }

  function getAccounts() {
    return ensureDemoAccountsSeeded().map(function (acc) {
      return Object.assign({}, acc);
    });
  }

  function saveAccounts(list) {
    var clean = Array.isArray(list) ? list : [];
    safeSet(global.localStorage, ACCOUNTS_KEY, JSON.stringify(clean));
  }

  /* --------------------------------------------------------------------------
     3. AUTHENTICATION, DEMO REGISTRATION, PROFILE & PASSWORD MANAGEMENT
     -------------------------------------------------------------------------- */
  function sanitizeUserForSession(acc) {
    return {
      id: String(acc.id || ''),
      username: String(acc.username || ''),
      email: String(acc.email || ''),
      fullName: String(acc.fullName || ''),
      phone: String(acc.phone || ''),
      avatar: String(acc.avatar || ''),
      role: acc.role === 'admin' ? 'admin' : 'user',
      status: String(acc.status || 'ACTIVE').toUpperCase()
    };
  }

  /**
   * Safe Profile DTO (NEVER includes password).
   */
  function sanitizeUserProfile(acc) {
    if (!acc) return null;
    return {
      id: String(acc.id || ''),
      username: String(acc.username || ''),
      email: String(acc.email || ''),
      fullName: String(acc.fullName || ''),
      phone: String(acc.phone || ''),
      dob: String(acc.dob || ''),
      gender: String(acc.gender || ''),
      address: String(acc.address || ''),
      avatar: String(acc.avatar || ''),
      role: acc.role === 'admin' ? 'admin' : 'user',
      status: String(acc.status || 'ACTIVE').toUpperCase(),
      created_at: String(acc.created_at || acc.createdAt || ''),
      last_login_at: String(acc.last_login_at || '')
    };
  }

  /**
   * Normalize Vietnamese phone number into canonical 0-prefixed digits for matching
   * (e.g. "+84 912 345 678" | "84912345678" | "0912.345.678" -> "0912345678").
   */
  function canonicalPhoneForLogin(raw) {
    var digits = String(raw || '').replace(/[\s.\-()]/g, '').trim();
    if (!digits) return '';
    if (digits.indexOf('+84') === 0) digits = '0' + digits.slice(3);
    else if (digits.indexOf('84') === 0 && digits.length >= 10) digits = '0' + digits.slice(2);
    return /^[0-9]{9,11}$/.test(digits) ? digits : '';
  }

  /**
   * Authenticate with Phone Number OR Email (case-insensitive) + Password (case-sensitive).
   * Blocks non-ACTIVE accounts cleanly.
   */
  function authenticate(identifier, password) {
    var idClean = String(identifier || '').trim().toLowerCase();
    var phoneCanon = canonicalPhoneForLogin(identifier);
    var pwRaw = String(password || '');

    if (!idClean || !pwRaw) {
      return {
        ok: false,
        code: 'MISSING_FIELDS',
        message: 'Vui lòng nhập đầy đủ số điện thoại/email và mật khẩu.'
      };
    }

    var accounts = getAccounts();
    var matched = accounts.find(function (acc) {
      if (!acc) return false;
      var e = String(acc.email || '').trim().toLowerCase();
      var p = canonicalPhoneForLogin(acc.phone || '');
      if (idClean.indexOf('@') !== -1) {
        return idClean === e;
      }
      return Boolean(phoneCanon) && p === phoneCanon;
    });

    if (!matched) {
      return {
        ok: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Số điện thoại, email hoặc mật khẩu chưa chính xác. Vui lòng kiểm tra lại.'
      };
    }

    var status = String(matched.status || '').trim().toUpperCase();
    if (status !== 'ACTIVE') {
      return {
        ok: false,
        code: 'ACCOUNT_INACTIVE',
        message: 'Tài khoản này hiện đang bị khóa hoặc chưa được kích hoạt. Vui lòng liên hệ CASIC để được hỗ trợ.'
      };
    }

    // Strictly case-sensitive password check
    if (String(matched.password || '') !== pwRaw) {
      return {
        ok: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Số điện thoại, email hoặc mật khẩu chưa chính xác. Vui lòng kiểm tra lại.'
      };
    }

    return {
      ok: true,
      user: sanitizeUserForSession(matched)
    };
  }

  /**
   * Register a new demo user account with immutable created_at timestamp.
   */
  function registerDemoAccount(payload) {
    var accounts = getAccounts();
    var emailClean = String(payload.email || '').trim().toLowerCase();
    var fullNameClean = String(payload.fullName || '').trim();

    if (!emailClean || !fullNameClean || !payload.password) {
      return { ok: false, code: 'INVALID_DATA', message: 'Thông tin đăng ký chưa đầy đủ.' };
    }

    var duplicateEmail = accounts.some(function (acc) {
      return acc && String(acc.email || '').trim().toLowerCase() === emailClean;
    });
    if (duplicateEmail) {
      return {
        ok: false,
        code: 'EMAIL_EXISTS',
        message: 'Địa chỉ email này đã được đăng ký tài khoản trên hệ thống.'
      };
    }

    var baseUser = emailClean.split('@')[0].replace(/[^a-z0-9._-]/g, '') || 'user';
    if (baseUser.length < 3) baseUser = baseUser + 'casic';
    var candidateUser = baseUser;
    var suffix = 1;
    while (accounts.some(function (acc) {
      return acc && String(acc.username || '').trim().toLowerCase() === candidateUser;
    })) {
      suffix += 1;
      candidateUser = baseUser + suffix;
    }

    var createdIso = new Date().toISOString();
    var newAcc = {
      id: 'usr-casic-' + Date.now().toString(36),
      username: candidateUser,
      email: emailClean,
      password: String(payload.password),
      role: 'user',
      fullName: fullNameClean,
      dob: String(payload.dob || ''),
      phone: normalizePhone(payload.phone || ''),
      gender: String(payload.gender || ''),
      address: String(payload.address || ''),
      avatar: '',
      status: 'ACTIVE',
      isDemoSeed: false,
      created_at: createdIso,
      createdAt: createdIso,
      last_login_at: ''
    };

    accounts.push(newAcc);
    saveAccounts(accounts);

    logActivity(newAcc.id, {
      type: 'ACCOUNT_CREATED',
      category: 'account',
      title: 'Tạo tài khoản',
      detail: 'Đăng ký mới tài khoản CASIC (@' + newAcc.username + ')',
      status: 'Hoàn tất',
      statusTone: 'success',
      createdAt: createdIso
    });

    return {
      ok: true,
      user: sanitizeUserForSession(newAcc)
    };
  }

  /**
   * Read the currently logged-in user's full profile strictly by active session ID.
   * Never returns another user's profile and never exposes password.
   */
  function getCurrentUserProfile() {
    var session = getSession();
    if (!session || !session.id) return null;
    var accounts = getAccounts();
    var acc = accounts.find(function (a) {
      return a && String(a.id) === String(session.id);
    });
    if (!acc) {
      // Fallback for synthetic session-only accounts (e.g., QA admin check)
      return {
        id: session.id,
        username: session.username,
        email: session.email,
        fullName: session.fullName,
        phone: session.phone || '',
        dob: '',
        gender: '',
        address: '',
        avatar: session.avatar || '',
        role: session.role,
        status: 'ACTIVE',
        created_at: '',
        last_login_at: session.loggedInAt || ''
      };
    }
    return sanitizeUserProfile(acc);
  }

  /**
   * Update the currently logged-in user's editable profile fields strictly by session.id.
   * Immutable fields (id, role, status, created_at, password, last_login_at) CANNOT be altered.
   */
  function updateCurrentUserProfile(updates) {
    var session = getSession();
    if (!session || !session.id) {
      return { ok: false, code: 'UNAUTHENTICATED', message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' };
    }

    var data = updates || {};
    var fullName = String(data.fullName || '').trim();
    var username = String(data.username || '').trim();
    var email = String(data.email || '').trim().toLowerCase();
    var phone = normalizePhone(data.phone || '');
    var dob = String(data.dob || '').trim();
    var gender = String(data.gender || '').trim();
    var address = String(data.address || '').trim();
    var avatar = data.avatar !== undefined ? String(data.avatar || '') : undefined;

    var fieldErrors = {};

    if (!fullName) {
      fieldErrors.fullName = 'Vui lòng nhập họ và tên.';
    } else if (fullName.length < 2) {
      fieldErrors.fullName = 'Họ và tên cần tối thiểu 2 ký tự.';
    }

    if (!username) {
      fieldErrors.username = 'Vui lòng nhập tên đăng nhập.';
    } else if (!USERNAME_RE.test(username)) {
      fieldErrors.username = 'Tên đăng nhập gồm 3–50 ký tự chữ, số, dấu chấm, gạch dưới hoặc gạch ngang.';
    }

    if (!email) {
      fieldErrors.email = 'Vui lòng nhập địa chỉ email.';
    } else if (!isValidEmail(email)) {
      fieldErrors.email = 'Địa chỉ email chưa đúng định dạng (ví dụ: ten@donvi.vn).';
    }

    if (!phone) {
      fieldErrors.phone = 'Vui lòng nhập số điện thoại.';
    } else if (!isValidPhone(phone)) {
      fieldErrors.phone = 'Số điện thoại Việt Nam chưa hợp lệ (ví dụ: 0912345678).';
    }

    if (dob) {
      var dobDate = new Date(dob + 'T00:00:00');
      var today = new Date();
      today.setHours(0, 0, 0, 0);
      if (isNaN(dobDate.getTime()) || dobDate > today || dobDate.getFullYear() < 1920) {
        fieldErrors.dob = 'Ngày sinh không hợp lệ.';
      }
    }

    var accounts = getAccounts();
    var idx = accounts.findIndex(function (a) {
      return a && String(a.id) === String(session.id);
    });
    if (idx === -1) {
      return { ok: false, code: 'ACCOUNT_NOT_FOUND', message: 'Không tìm thấy hồ sơ tài khoản hiện tại.' };
    }

    var usernameLower = username.toLowerCase();
    if (!fieldErrors.username) {
      var dupUser = accounts.some(function (a, i) {
        return i !== idx && a && String(a.username || '').trim().toLowerCase() === usernameLower;
      });
      if (dupUser) {
        fieldErrors.username = 'Tên đăng nhập này đã được sử dụng bởi tài khoản khác.';
      }
    }

    if (!fieldErrors.email) {
      var dupEmail = accounts.some(function (a, i) {
        return i !== idx && a && String(a.email || '').trim().toLowerCase() === email;
      });
      if (dupEmail) {
        fieldErrors.email = 'Địa chỉ email này đã được đăng ký bởi tài khoản khác.';
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        fieldErrors: fieldErrors,
        message: 'Vui lòng kiểm tra lại các trường thông tin chưa hợp lệ.'
      };
    }

    var existing = accounts[idx];
    // Explicitly preserve immutable fields: id, role, status, created_at, password, last_login_at
    var updated = Object.assign({}, existing, {
      fullName: fullName,
      username: username,
      email: email,
      phone: phone,
      dob: dob,
      gender: gender,
      address: address,
      avatar: avatar !== undefined ? avatar : (existing.avatar || ''),
      updated_at: new Date().toISOString(),
      id: existing.id,
      role: existing.role,
      status: existing.status,
      created_at: existing.created_at || existing.createdAt,
      password: existing.password,
      last_login_at: existing.last_login_at || ''
    });

    accounts[idx] = updated;
    saveAccounts(accounts);

    // Sync active session silently (does NOT emit a fake login activity or alter last_login_at)
    var wasRemembered = Boolean(safeGet(global.localStorage, SESSION_KEY));
    setSession(sanitizeUserForSession(updated), wasRemembered, { silentSync: true });

    logActivity(updated.id, {
      type: 'PROFILE_UPDATED',
      category: 'account',
      title: 'Cập nhật thông tin cá nhân',
      detail: 'Đã lưu thay đổi hồ sơ tài khoản (' + updated.fullName + ')',
      status: 'Thành công',
      statusTone: 'success'
    });

    return {
      ok: true,
      profile: sanitizeUserProfile(updated)
    };
  }

  /**
   * Change password for currently logged-in user strictly by session.id.
   * Enforces: current password verified, min 8 chars, uppercase + lowercase + digit,
   * confirm match, and new password !== current password.
   */
  function changeCurrentUserPassword(currentPassword, newPassword, confirmPassword) {
    var session = getSession();
    if (!session || !session.id) {
      return { ok: false, code: 'UNAUTHENTICATED', message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' };
    }

    var curPw = String(currentPassword || '');
    var nextPw = String(newPassword || '');
    var confPw = String(confirmPassword || '');
    var fieldErrors = {};

    var accounts = getAccounts();
    var idx = accounts.findIndex(function (a) {
      return a && String(a.id) === String(session.id);
    });
    if (idx === -1) {
      return { ok: false, code: 'ACCOUNT_NOT_FOUND', message: 'Không tìm thấy tài khoản hiện tại.' };
    }

    var existing = accounts[idx];

    if (!curPw) {
      fieldErrors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại.';
    } else if (String(existing.password || '') !== curPw) {
      fieldErrors.currentPassword = 'Mật khẩu hiện tại chưa chính xác.';
    }

    if (!nextPw) {
      fieldErrors.newPassword = 'Vui lòng nhập mật khẩu mới.';
    } else if (nextPw.length < 8) {
      fieldErrors.newPassword = 'Mật khẩu mới cần tối thiểu 8 ký tự.';
    } else if (!/[A-Z]/.test(nextPw) || !/[a-z]/.test(nextPw) || !/\d/.test(nextPw)) {
      fieldErrors.newPassword = 'Mật khẩu mới phải gồm ít nhất 1 chữ in hoa, 1 chữ thường và 1 chữ số.';
    } else if (nextPw === String(existing.password || '')) {
      fieldErrors.newPassword = 'Mật khẩu mới không được trùng với mật khẩu hiện tại.';
    }

    if (!confPw) {
      fieldErrors.confirmPassword = 'Vui lòng nhập lại mật khẩu mới để xác nhận.';
    } else if (confPw !== nextPw) {
      fieldErrors.confirmPassword = 'Mật khẩu xác nhận không trùng khớp với mật khẩu mới.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        fieldErrors: fieldErrors,
        message: 'Vui lòng kiểm tra lại thông tin đổi mật khẩu.'
      };
    }

    accounts[idx] = Object.assign({}, existing, { password: nextPw });
    saveAccounts(accounts);

    logActivity(existing.id, {
      type: 'PASSWORD_CHANGED',
      category: 'security',
      title: 'Thay đổi mật khẩu',
      detail: 'Cập nhật mật khẩu đăng nhập tài khoản thành công',
      status: 'Thành công',
      statusTone: 'success'
    });

    return { ok: true };
  }

  /* --------------------------------------------------------------------------
     4. SESSION PERSISTENCE & ROLE CHECKS
     -------------------------------------------------------------------------- */
  function getSession() {
    var rawSession = safeGet(global.sessionStorage, SESSION_KEY);
    var parsed = safeParse(rawSession, null);
    if (!parsed) {
      var rawLocal = safeGet(global.localStorage, SESSION_KEY);
      parsed = safeParse(rawLocal, null);
      if (parsed && parsed.id && parsed.username) {
        // Hydrate sessionStorage for newly opened tabs so session stays consistent everywhere
        safeSet(global.sessionStorage, SESSION_KEY, rawLocal);
      }
    }
    if (!parsed || !parsed.id || !parsed.username) return null;

    // Live check against casic_demo_accounts_v1 so Admin Edit / Lock / Delete takes effect immediately!
    var liveAccounts = safeParse(safeGet(global.localStorage, ACCOUNTS_KEY), null);
    if (Array.isArray(liveAccounts)) {
      var liveAcc = liveAccounts.find(function (a) {
        return a && (String(a.id) === String(parsed.id) || String(a.username || '').toLowerCase() === String(parsed.username).toLowerCase());
      });
      if (!liveAcc || String(liveAcc.status || 'ACTIVE').toUpperCase() !== 'ACTIVE') {
        safeRemove(global.sessionStorage, SESSION_KEY);
        safeRemove(global.localStorage, SESSION_KEY);
        return null;
      }
      return {
        id: String(liveAcc.id),
        username: String(liveAcc.username || parsed.username),
        email: String(liveAcc.email || parsed.email || ''),
        fullName: String(liveAcc.fullName || parsed.fullName || parsed.username),
        phone: String(liveAcc.phone !== undefined ? liveAcc.phone : (parsed.phone || '')),
        avatar: String(liveAcc.avatar !== undefined ? liveAcc.avatar : (parsed.avatar || '')),
        role: liveAcc.role === 'admin' ? 'admin' : 'user',
        loggedInAt: parsed.loggedInAt || ''
      };
    }

    return {
      id: String(parsed.id),
      username: String(parsed.username),
      email: String(parsed.email || ''),
      fullName: String(parsed.fullName || parsed.username),
      phone: String(parsed.phone || ''),
      avatar: String(parsed.avatar || ''),
      role: parsed.role === 'admin' ? 'admin' : 'user',
      loggedInAt: parsed.loggedInAt || ''
    };
  }

  function setSession(userObj, remember, options) {
    if (!userObj || !userObj.id) return null;
    var opts = options || {};
    var prevSession = getSession();
    var loginIso = opts.silentSync && prevSession && prevSession.loggedInAt
      ? prevSession.loggedInAt
      : new Date().toISOString();

    var sessionData = {
      id: String(userObj.id),
      username: String(userObj.username || ''),
      email: String(userObj.email || ''),
      fullName: String(userObj.fullName || userObj.username || ''),
      phone: String(userObj.phone || ''),
      avatar: String(userObj.avatar || ''),
      role: userObj.role === 'admin' ? 'admin' : 'user',
      remember: Boolean(remember),
      loggedInAt: loginIso
    };

    var serialized = JSON.stringify(sessionData);
    // Always persist in both sessionStorage and localStorage so opening room details
    // or navigating across tabs never drops the user's active login session.
    safeSet(global.sessionStorage, SESSION_KEY, serialized);
    safeSet(global.localStorage, SESSION_KEY, serialized);

    // On real login (not silent profile sync), record last_login_at & LOGIN activity
    if (!opts.silentSync) {
      var accounts = getAccounts();
      var idx = accounts.findIndex(function (a) {
        return a && String(a.id) === sessionData.id;
      });
      if (idx !== -1) {
        accounts[idx] = Object.assign({}, accounts[idx], { last_login_at: loginIso });
        saveAccounts(accounts);
      }
      logActivity(sessionData.id, {
        type: 'LOGIN',
        category: 'security',
        title: 'Đăng nhập hệ thống',
        detail: 'Đăng nhập thành công vào tài khoản @' + sessionData.username,
        status: 'Thành công',
        statusTone: 'success',
        createdAt: loginIso
      });
    }

    global.dispatchEvent(new CustomEvent('casic:auth:changed', { detail: { user: sessionData } }));
    return sessionData;
  }

  function logout() {
    var prev = getSession();
    if (prev && prev.id) {
      logActivity(prev.id, {
        type: 'LOGOUT',
        category: 'security',
        title: 'Đăng xuất',
        detail: 'Kết thúc phiên đăng nhập tài khoản @' + prev.username,
        status: 'Hoàn tất',
        statusTone: 'neutral'
      });
    }

    // Strictly clear auth session ONLY — NEVER delete user bookings, profile, or activity logs!
    safeRemove(global.sessionStorage, SESSION_KEY);
    safeRemove(global.localStorage, SESSION_KEY);
    global.dispatchEvent(new CustomEvent('casic:auth:changed', { detail: { user: null } }));
  }

  function isLoggedIn() {
    return getSession() !== null;
  }

  function hasRole(roleName) {
    var s = getSession();
    if (!s) return false;
    return s.role === String(roleName || '').toLowerCase();
  }

  function isAdmin() {
    return hasRole('admin');
  }

  function isUser() {
    return hasRole('user');
  }

  function canAccessAdmin() {
    return isAdmin();
  }

  /* --------------------------------------------------------------------------
     5. SAFE RETURN-URL TRACKING (POST-LOGIN REDIRECT)
     -------------------------------------------------------------------------- */
  function isSafeRelativeUrl(raw) {
    if (!raw) return false;
    var trimmed = String(raw).trim();
    if (!trimmed) return false;
    if (/^(javascript|data|vbscript):/i.test(trimmed)) return false;
    if (/^\/\//.test(trimmed)) return false;
    if (/^https?:\/\//i.test(trimmed)) {
      try {
        var parsed = new URL(trimmed);
        return parsed.origin === global.location.origin;
      } catch (_) {
        return false;
      }
    }
    return true;
  }

  function saveReturnUrl(url) {
    var candidate = String(url || '').trim();
    if (!candidate) {
      candidate = (global.location.pathname || '') + (global.location.search || '') + (global.location.hash || '');
    }
    if (!isSafeRelativeUrl(candidate)) return;
    if (/tai-khoan\.html/i.test(candidate)) return;
    safeSet(global.sessionStorage, RETURN_URL_KEY, candidate);
  }

  function consumeReturnUrl(userRole) {
    var target = '';
    try {
      var params = new URLSearchParams(global.location.search || '');
      var qRedir = params.get('redirect') || params.get('returnUrl') || '';
      if (isSafeRelativeUrl(qRedir) && !/tai-khoan\.html/i.test(qRedir)) {
        target = qRedir.trim();
      }
    } catch (_) {}

    if (!target) {
      var saved = safeGet(global.sessionStorage, RETURN_URL_KEY) || '';
      if (isSafeRelativeUrl(saved) && !/tai-khoan\.html/i.test(saved)) {
        target = saved.trim();
      }
    }
    safeRemove(global.sessionStorage, RETURN_URL_KEY);

    if (target && /quan-tri-lich-hen\.html/i.test(target) && userRole !== 'admin') {
      return 'index.html';
    }

    return target || 'index.html';
  }

  /* --------------------------------------------------------------------------
     6. HEADER AVATAR & ACCOUNT DROPDOWN RENDERER (ACROSS ALL PAGES)
     -------------------------------------------------------------------------- */
  function computeInitials(fullName) {
    var parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function createAvatarElement(session, extraClass) {
    var span = document.createElement('span');
    span.className = 'hdr-user-avatar' + (extraClass ? ' ' + extraClass : '');
    span.setAttribute('aria-hidden', 'true');

    if (session && session.avatar && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(session.avatar)) {
      var img = document.createElement('img');
      img.src = session.avatar;
      img.alt = '';
      img.className = 'hdr-user-avatar__img';
      span.appendChild(img);
    } else {
      span.textContent = computeInitials(session ? session.fullName : '');
    }
    return span;
  }

  function createSvgIcon(pathsHtml) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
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

  var headerRootPath = '';
  var docListenersBound = false;

  function closeAllAccountMenus() {
    document.querySelectorAll('.hdr-user-wrap.is-open').forEach(function (wrap) {
      wrap.classList.remove('is-open');
      var trigger = wrap.querySelector('.hdr-user-trigger');
      var menu = wrap.querySelector('.hdr-user-menu');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
      if (menu) menu.hidden = true;
    });
  }

  function handleLogoutClick(rootPath) {
    logout();
    closeAllAccountMenus();
    mountHeader(rootPath);

    var p = global.location.pathname || '';
    if (/ho-so\.html/i.test(p)) {
      global.location.href = (rootPath || '') + 'tai-khoan.html?mode=login';
    } else if (/quan-tri-lich-hen\.html/i.test(p)) {
      global.location.href = (rootPath || '') + 'index.html';
    }
  }

  function buildDesktopUserWidget(session, rootPath) {
    var wrap = document.createElement('div');
    wrap.className = 'hdr-user-wrap';
    wrap.id = 'hdrUserWrap';

    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'hdr-user-trigger';
    trigger.id = 'hdrUserTrigger';
    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', 'hdrUserMenu');
    trigger.setAttribute('aria-label', 'Tài khoản ' + session.fullName);

    var avatarSpan = createAvatarElement(session, '');

    var nameSpan = document.createElement('span');
    nameSpan.className = 'hdr-user-name';
    nameSpan.textContent = session.fullName;

    var chevron = createSvgIcon('<polyline points="6 9 12 15 18 9"/>');
    chevron.setAttribute('class', 'hdr-user-chevron');

    trigger.appendChild(avatarSpan);
    trigger.appendChild(nameSpan);
    trigger.appendChild(chevron);

    // Dropdown Menu
    var menu = document.createElement('div');
    menu.className = 'hdr-user-menu';
    menu.id = 'hdrUserMenu';
    menu.setAttribute('role', 'menu');
    menu.hidden = true;

    // Menu Header (User Summary)
    var head = document.createElement('div');
    head.className = 'hdr-user-menu__head';

    var lgAvatar = createAvatarElement(session, 'hdr-user-avatar--lg');

    var info = document.createElement('div');
    info.className = 'hdr-user-menu__info';

    var fullNameEl = document.createElement('span');
    fullNameEl.className = 'hdr-user-menu__fullname';
    fullNameEl.textContent = session.fullName;

    var subEl = document.createElement('span');
    subEl.className = 'hdr-user-menu__sub';
    subEl.textContent = session.email || ('@' + session.username);

    var roleEl = document.createElement('span');
    roleEl.className = 'hdr-user-role hdr-user-role--' + (session.role === 'admin' ? 'admin' : 'user');
    roleEl.textContent = ROLE_LABELS[session.role] || 'Khách hàng';

    info.appendChild(fullNameEl);
    info.appendChild(subEl);
    info.appendChild(roleEl);
    head.appendChild(lgAvatar);
    head.appendChild(info);

    // Menu Items: Hồ sơ cá nhân (+ Quản trị lịch hẹn for admin only) + Đăng xuất
    var list = document.createElement('div');
    list.className = 'hdr-user-menu__list';

    function addMenuLink(href, label, svgPaths, isActive) {
      var a = document.createElement('a');
      a.className = 'hdr-user-menu__item' + (isActive ? ' is-active' : '');
      a.setAttribute('role', 'menuitem');
      a.href = (rootPath || '') + href;
      a.appendChild(createSvgIcon(svgPaths));
      var span = document.createElement('span');
      span.textContent = label;
      a.appendChild(span);
      list.appendChild(a);
    }

    var currentPath = (global.location.pathname || '').toLowerCase();

    addMenuLink(
      'ho-so.html',
      'Hồ sơ',
      '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
      currentPath.endsWith('/ho-so.html') || currentPath === '/ho-so'
    );
    if (session.role === 'admin') {
      addMenuLink(
        'quan-tri-lich-hen.html',
        'Quản trị lịch hẹn',
        '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
        currentPath.endsWith('/quan-tri-lich-hen.html')
      );
    }

    var divider = document.createElement('div');
    divider.className = 'hdr-user-menu__divider';
    divider.setAttribute('role', 'separator');

    var logoutBtn = document.createElement('button');
    logoutBtn.type = 'button';
    logoutBtn.className = 'hdr-user-menu__item hdr-user-menu__item--danger';
    logoutBtn.id = 'hdrUserLogoutBtn';
    logoutBtn.setAttribute('role', 'menuitem');
    logoutBtn.appendChild(
      createSvgIcon('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>')
    );
    var logoutTxt = document.createElement('span');
    logoutTxt.textContent = 'Đăng xuất';
    logoutBtn.appendChild(logoutTxt);
    logoutBtn.addEventListener('click', function () {
      handleLogoutClick(rootPath);
    });

    menu.appendChild(head);
    menu.appendChild(list);
    menu.appendChild(divider);
    menu.appendChild(logoutBtn);

    trigger.addEventListener('click', function (e) {
      e.stopPropagation();
      var willOpen = menu.hidden;
      closeAllAccountMenus();
      if (willOpen) {
        wrap.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
        menu.hidden = false;
      }
    });

    wrap.appendChild(trigger);
    wrap.appendChild(menu);
    return wrap;
  }

  function buildMobileUserWidget(session, rootPath) {
    var box = document.createElement('div');
    box.className = 'm-drawer-user';
    box.id = 'mobileDrawerUser';

    var top = document.createElement('div');
    top.className = 'm-drawer-user__top';

    var av = createAvatarElement(session, 'hdr-user-avatar--lg');

    var info = document.createElement('div');
    info.className = 'hdr-user-menu__info';

    var nm = document.createElement('span');
    nm.className = 'hdr-user-menu__fullname';
    nm.textContent = session.fullName;

    var em = document.createElement('span');
    em.className = 'hdr-user-menu__sub';
    em.textContent = session.email || ('@' + session.username);

    info.appendChild(nm);
    info.appendChild(em);
    top.appendChild(av);
    top.appendChild(info);

    var actions = document.createElement('div');
    actions.className = 'm-drawer-user__actions';

    var profileLink = document.createElement('a');
    profileLink.className = 'm-drawer-user__btn';
    profileLink.href = (rootPath || '') + 'ho-so.html';
    profileLink.textContent = 'Hồ sơ';

    actions.appendChild(profileLink);

    box.appendChild(top);
    box.appendChild(actions);

    var outBtn = document.createElement('button');
    outBtn.type = 'button';
    outBtn.className = 'm-drawer-user__btn m-drawer-user__btn--logout';
    outBtn.id = 'mobileDrawerLogoutBtn';
    outBtn.textContent = 'Đăng xuất';
    outBtn.addEventListener('click', function () {
      handleLogoutClick(rootPath);
    });
    box.appendChild(outBtn);

    if (session.role === 'admin') {
      var admLink = document.createElement('a');
      admLink.className = 'm-drawer-user__btn';
      admLink.href = (rootPath || '') + 'quan-tri-lich-hen.html';
      admLink.textContent = 'Quản trị lịch hẹn';
      box.appendChild(admLink);
    }

    return box;
  }

  function mountHeader(rootPath) {
    if (typeof rootPath === 'string') {
      headerRootPath = rootPath;
    }
    var rPath = headerRootPath || '';
    var session = getSession();
    var notificationWrap = document.getElementById('notifWrap');
    if (notificationWrap) {
      notificationWrap.hidden = !session;
    }

    // 1. Desktop Header Slot
    var acctBtn = document.querySelector('#siteHeader .header__account-cta');
    var existingWrap = document.getElementById('hdrUserWrap');
    if (existingWrap && existingWrap.parentNode) {
      existingWrap.parentNode.removeChild(existingWrap);
    }

    if (acctBtn) {
      if (acctBtn.dataset.returnUrlBound !== '1') {
        acctBtn.dataset.returnUrlBound = '1';
        acctBtn.addEventListener('click', function () {
          saveReturnUrl();
        });
      }

      if (session) {
        acctBtn.style.display = 'none';
        var widget = buildDesktopUserWidget(session, rPath);
        acctBtn.parentNode.insertBefore(widget, acctBtn.nextSibling);
      } else {
        acctBtn.style.display = '';
      }
    }

    // 2. Mobile Drawer Slot
    var mobileAcctBtn = document.querySelector('#mobileDrawer .mobile-drawer__account-btn');
    var existingMobile = document.getElementById('mobileDrawerUser');
    if (existingMobile && existingMobile.parentNode) {
      existingMobile.parentNode.removeChild(existingMobile);
    }

    if (mobileAcctBtn) {
      if (mobileAcctBtn.dataset.returnUrlBound !== '1') {
        mobileAcctBtn.dataset.returnUrlBound = '1';
        mobileAcctBtn.addEventListener('click', function () {
          saveReturnUrl();
        });
      }

      if (session) {
        mobileAcctBtn.style.display = 'none';
        var mobileWidget = buildMobileUserWidget(session, rPath);
        mobileAcctBtn.parentNode.insertBefore(mobileWidget, mobileAcctBtn.nextSibling);
      } else {
        mobileAcctBtn.style.display = '';
      }
    }

    if (!docListenersBound) {
      docListenersBound = true;
      document.addEventListener('click', function (e) {
        if (!e.target.closest || !e.target.closest('.hdr-user-wrap')) {
          closeAllAccountMenus();
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeAllAccountMenus();
      });
      global.addEventListener('casic:auth:changed', function () {
        mountHeader(headerRootPath);
      });
      global.addEventListener('storage', function (e) {
        if (e.key === SESSION_KEY || e.key === ACCOUNTS_KEY || e.key === 'casic_admin_db_v1') {
          var liveSess = getSession();
          mountHeader(headerRootPath);
          global.dispatchEvent(new CustomEvent('casic:auth:changed', { detail: { user: liveSess, session: liveSess } }));
        }
      });
    }
  }

  /**
   * Update an existing account's password by verified phone number after server-side OTP reset.
   * - Never creates a new account
   * - Preserves ALL profile fields, bookings, consulting history & event registrations
   * - Revokes active sessions (never auto-logs in)
   */
  function resetPasswordByPhone(rawPhone, newPassword) {
    var phoneCanon = canonicalPhoneForLogin(rawPhone);
    var pw = String(newPassword || '');
    if (!phoneCanon || pw.length < 8) {
      return { ok: false, message: 'Thông tin đặt lại mật khẩu không hợp lệ.' };
    }

    var accounts = ensureDemoAccountsSeeded();
    var idx = accounts.findIndex(function (acc) {
      return acc && canonicalPhoneForLogin(acc.phone || '') === phoneCanon;
    });
    if (idx === -1) {
      return { ok: false, message: 'Không tìm thấy tài khoản liên kết với số điện thoại này.' };
    }

    var target = accounts[idx];
    if (String(target.password || '') === pw) {
      return { ok: false, message: 'Mật khẩu mới không được trùng với mật khẩu hiện tại.' };
    }

    // Update ONLY password & updated_at — keep id, profile, bookings, consultings, events 100% intact!
    accounts[idx] = Object.assign({}, target, {
      password: pw,
      updated_at: new Date().toISOString()
    });
    saveAccounts(accounts);

    // Revoke any active session for this account (user must log in with the new password)
    var curSess = getSession();
    if (curSess && curSess.id === target.id) {
      safeRemove(global.sessionStorage, SESSION_KEY);
      safeRemove(global.localStorage, SESSION_KEY);
      global.dispatchEvent(new CustomEvent('casic:auth:changed', { detail: { user: null, session: null } }));
    }

    logActivity(target.id, {
      type: 'PASSWORD_CHANGED',
      category: 'security',
      title: 'Khôi phục mật khẩu bằng SMS OTP',
      detail: 'Đặt lại mật khẩu mới thành công và thu hồi phiên đăng nhập cũ',
      status: 'Hoàn tất',
      statusTone: 'success'
    });

    return { ok: true, userId: target.id };
  }

  // Ensure demo account exists once cleanly on module load (no duplicates)
  ensureDemoAccountsSeeded();

  // Re-mount automatically if shared components finish loading after this script
  document.addEventListener('casic:components:loaded', function (e) {
    var rp = (e && e.detail && typeof e.detail.rootPath === 'string') ? e.detail.rootPath : headerRootPath;
    mountHeader(rp);
  });

  // Synchronize login/logout & Admin user deletion across all open browser tabs in real time
  global.addEventListener('storage', function (e) {
    if (!e || !e.key) return;
    if (e.key === SESSION_KEY) {
      if (e.newValue) {
        safeSet(global.sessionStorage, SESSION_KEY, e.newValue);
      } else {
        safeRemove(global.sessionStorage, SESSION_KEY);
      }
    } else if (e.key !== ACCOUNTS_KEY && e.key !== 'casic_admin_db_v1') {
      return;
    }
    var synced = getSession();
    mountHeader(headerRootPath);
    global.dispatchEvent(new CustomEvent('casic:auth:changed', { detail: { user: synced, session: synced } }));
  });

  global.CASIC_AUTH_SESSION = {
    ACCOUNTS_KEY: ACCOUNTS_KEY,
    SESSION_KEY: SESSION_KEY,
    ACTIVITY_KEY: ACTIVITY_KEY,
    ROLE_LABELS: ROLE_LABELS,
    STATUS_LABELS: STATUS_LABELS,
    formatDateTimeVN: formatDateTimeVN,
    formatDatePartsVN: formatDatePartsVN,
    computeInitials: computeInitials,
    ensureDemoAccountsSeeded: ensureDemoAccountsSeeded,
    getAccounts: getAccounts,
    authenticate: authenticate,
    registerDemoAccount: registerDemoAccount,
    getCurrentUserProfile: getCurrentUserProfile,
    updateCurrentUserProfile: updateCurrentUserProfile,
    changeCurrentUserPassword: changeCurrentUserPassword,
    resetPasswordByPhone: resetPasswordByPhone,
    logActivity: logActivity,
    getUserActivities: getUserActivities,
    getSession: getSession,
    setSession: setSession,
    logout: logout,
    isLoggedIn: isLoggedIn,
    hasRole: hasRole,
    isAdmin: isAdmin,
    isUser: isUser,
    canAccessAdmin: canAccessAdmin,
    saveReturnUrl: saveReturnUrl,
    consumeReturnUrl: consumeReturnUrl,
    mountHeader: mountHeader
  };
})(window);
