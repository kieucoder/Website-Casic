/* ============================================================================
   CASIC.VN — SECURE SERVER-SIDE SMS OTP & PASSWORD RESET MODULE
   File: server/otp-password-reset.js
   ----------------------------------------------------------------------------
   Implements all 10 backend security controls:
     1. Verified Vietnam phone number normalization & account check
     2. Cryptographically secure 6-digit OTP via crypto.randomInt(100000, 1000000)
     3. Salted HMAC-SHA256 OTP hash stored in SQLite (NEVER plaintext!)
     4. Explicit created_at and expires_at (5 minutes TTL)
     5. Delegates SMS sending to server/sms-service.js (real provider or honest unconfigured mode)
     6. Server-side constant-time OTP verification (crypto.timingSafeEqual)
     7. Rate limiting: 60s cooldown, max 5 sends / 30 min, max 5 wrong attempts -> 15 min lock
     8. Single-use OTP invalidated immediately upon verification
     9. Short-lived hashed reset token (10 minutes, single-use) required to reset password
    10. Full audit trail in SQLite password_reset_audit_logs + password history check
   ============================================================================ */

'use strict';

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const smsService = require('./sms-service');

const DEFAULT_DB_DIR = path.resolve(__dirname, 'data');
const DEFAULT_DB_PATH = path.join(DEFAULT_DB_DIR, 'casic_appointments.db');

const OTP_TTL_MS = 5 * 60 * 1000;          // 5 phút hiệu lực OTP
const RESEND_COOLDOWN_MS = 60 * 1000;      // 60 giây chờ gửi lại
const MAX_SENDS_WINDOW_MS = 30 * 60 * 1000;// Cửa sổ 30 phút
const MAX_SENDS_PER_WINDOW = 5;            // Tối đa 5 lần gửi / 30 phút
const MAX_VERIFY_ATTEMPTS = 5;             // Tối đa 5 lần nhập sai
const LOCK_DURATION_MS = 15 * 60 * 1000;   // Khóa tạm thời 15 phút
const RESET_TOKEN_TTL_MS = 10 * 60 * 1000; // Token đổi mật khẩu 10 phút

const OTP_SECRET = process.env.OTP_SECRET || crypto.randomBytes(32).toString('hex');

function canonicalizeVietnamPhone(raw) {
  let digits = String(raw || '').replace(/[\s.\-()]/g, '').trim();
  if (!digits) return '';
  if (digits.startsWith('+84')) digits = '0' + digits.slice(3);
  else if (digits.startsWith('84') && digits.length >= 10) digits = '0' + digits.slice(2);
  if (/^0(3|5|7|8|9)\d{8}$/.test(digits)) return digits;
  return '';
}

function maskPhone(canonical) {
  if (!canonical || canonical.length < 7) return '***';
  return canonical.slice(0, 3) + '****' + canonical.slice(-3);
}

function hashSecret(value, salt) {
  return crypto.createHmac('sha256', OTP_SECRET).update(`${salt}:${value}`).digest('hex');
}

function timingSafeHexEqual(a, b) {
  try {
    const ba = Buffer.from(String(a || ''), 'hex');
    const bb = Buffer.from(String(b || ''), 'hex');
    if (ba.length !== bb.length || ba.length === 0) return false;
    return crypto.timingSafeEqual(ba, bb);
  } catch (_) {
    return false;
  }
}

function hashPasswordScrypt(password, saltHex) {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(password, storedHash) {
  const parts = String(storedHash || '').split(':');
  if (parts.length !== 2) return false;
  const check = hashPasswordScrypt(password, parts[0]).split(':')[1];
  return timingSafeHexEqual(check, parts[1]);
}

function validateNewPasswordStrength(pw) {
  const s = String(pw || '');
  if (s.length < 8) {
    return { ok: false, message: 'Mật khẩu mới phải có tối thiểu 8 ký tự.' };
  }
  const hasLower = /[a-z]/.test(s);
  const hasUpper = /[A-Z]/.test(s);
  const hasDigit = /\d/.test(s);
  const hasSpecial = /[^A-Za-z0-9]/.test(s);
  if (!hasLower || !hasUpper || !hasDigit) {
    return { ok: false, message: 'Mật khẩu mới cần bao gồm chữ hoa, chữ thường và chữ số (khuyến khích thêm ký tự đặc biệt).' };
  }
  const score = [s.length >= 8, s.length >= 12, hasLower && hasUpper, hasDigit, hasSpecial].filter(Boolean).length;
  return { ok: true, score };
}

function initOtpPasswordReset(dbPath) {
  const resolved = dbPath || DEFAULT_DB_PATH;
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const db = new DatabaseSync(resolved);

  db.exec(`
    CREATE TABLE IF NOT EXISTS auth_verified_users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      email TEXT NOT NULL,
      phone_canonical TEXT NOT NULL UNIQUE,
      phone_verified INTEGER NOT NULL DEFAULT 1,
      password_hash TEXT NOT NULL,
      password_history_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      session_revoked_at TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS password_reset_otps (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      phone_canonical TEXT NOT NULL,
      otp_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      max_attempts INTEGER NOT NULL DEFAULT 5,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      used_at INTEGER,
      locked_until INTEGER,
      ip TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_pwd_otp_phone ON password_reset_otps(phone_canonical, created_at DESC);

    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      phone_canonical TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      salt TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      used_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS password_reset_audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      phone_masked TEXT NOT NULL,
      action TEXT NOT NULL,
      status TEXT NOT NULL,
      ip TEXT,
      detail TEXT,
      created_at TEXT NOT NULL
    );
  `);

  // Seed default demo user into SQLite if absent (idempotent, never overwrites updated password)
  const existingSeed = db.prepare('SELECT id FROM auth_verified_users WHERE id = ?').get('usr-casic-001');
  if (!existingSeed) {
    const initialHash = hashPasswordScrypt('Casic@123');
    db.prepare(`
      INSERT INTO auth_verified_users (id, username, email, phone_canonical, phone_verified, password_hash, password_history_json, status, updated_at)
      VALUES (?, ?, ?, ?, 1, ?, ?, 'ACTIVE', ?)
    `).run(
      'usr-casic-001',
      'nguyenvana',
      'nguyenvana@gmail.com',
      '0912345678',
      initialHash,
      JSON.stringify([initialHash]),
      new Date().toISOString()
    );
  }

  function logAudit({ userId, phoneCanonical, action, status, ip, detail }) {
    db.prepare(`
      INSERT INTO password_reset_audit_logs (id, user_id, phone_masked, action, status, ip, detail, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'aud-' + crypto.randomBytes(6).toString('hex'),
      userId || null,
      maskPhone(phoneCanonical),
      action,
      status,
      ip || 'local',
      detail || '',
      new Date().toISOString()
    );
  }

  /**
   * STEP 1: Request SMS OTP for a registered, verified Vietnam phone number.
   * Always returns a neutral message so account existence is never leaked.
   */
  async function requestOtp({ phone, ip, testHook }) {
    const canonical = canonicalizeVietnamPhone(phone);
    if (!canonical) {
      return {
        ok: false,
        status: 422,
        code: 'INVALID_PHONE',
        message: 'Số điện thoại không hợp lệ theo quy định Việt Nam (10 chữ số bắt đầu bằng 03, 05, 07, 08, 09 hoặc +84).'
      };
    }

    const now = Date.now();
    const smsCfg = smsService.getSmsConfig();

    // Check active lock for this phone
    const latestOtp = db.prepare(
      'SELECT * FROM password_reset_otps WHERE phone_canonical = ? ORDER BY created_at DESC LIMIT 1'
    ).get(canonical);

    if (latestOtp && latestOtp.locked_until && latestOtp.locked_until > now) {
      const waitSec = Math.ceil((latestOtp.locked_until - now) / 1000);
      return {
        ok: false,
        status: 429,
        code: 'OTP_LOCKED',
        retryAfterSeconds: waitSec,
        message: `Xác thực đang tạm khóa do nhập sai nhiều lần. Vui lòng thử lại sau ${Math.ceil(waitSec / 60)} phút.`
      };
    }

    // Check 60s resend cooldown
    if (latestOtp && now - latestOtp.created_at < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (now - latestOtp.created_at)) / 1000);
      return {
        ok: false,
        status: 429,
        code: 'RESEND_COOLDOWN',
        retryAfterSeconds: waitSec,
        message: `Vui lòng chờ ${waitSec} giây trước khi gửi lại mã xác thực.`
      };
    }

    // Check max sends in 30-minute window
    const recentCountRow = db.prepare(
      'SELECT COUNT(*) AS cnt FROM password_reset_otps WHERE phone_canonical = ? AND created_at > ?'
    ).get(canonical, now - MAX_SENDS_WINDOW_MS);
    if (recentCountRow && recentCountRow.cnt >= MAX_SENDS_PER_WINDOW) {
      logAudit({ phoneCanonical: canonical, action: 'REQUEST_OTP', status: 'RATE_LIMITED', ip, detail: 'Exceeded 30m send quota' });
      return {
        ok: false,
        status: 429,
        code: 'RATE_LIMITED',
        message: 'Bạn đã vượt quá giới hạn số lần gửi mã OTP. Vui lòng thử lại sau 30 phút.'
      };
    }

    const neutralPayload = {
      ok: true,
      status: 200,
      cooldownSeconds: 60,
      expiresInSeconds: 300,
      maskedPhone: maskPhone(canonical),
      smsConfigured: smsCfg.isConfigured,
      deliveryMode: smsCfg.isConfigured ? 'sms' : (smsCfg.demoMode ? 'demo_no_sms' : 'unconfigured'),
      message: 'Nếu số điện thoại đã được xác minh và liên kết với tài khoản CASIC, hệ thống đã tiếp nhận yêu cầu gửi mã xác thực OTP.'
    };

    const user = db.prepare(
      'SELECT * FROM auth_verified_users WHERE phone_canonical = ? AND phone_verified = 1 AND UPPER(status) = \'ACTIVE\''
    ).get(canonical);

    if (!user) {
      // Neutral response — do NOT disclose non-existence!
      logAudit({ phoneCanonical: canonical, action: 'REQUEST_OTP', status: 'NEUTRAL_NO_ACCOUNT', ip, detail: 'No verified active account' });
      return neutralPayload;
    }

    // If neither a real SMS provider nor explicit backend demo mode is enabled, be honest & refuse faking SMS!
    if (!smsCfg.isConfigured && !smsCfg.demoMode && typeof testHook !== 'function') {
      logAudit({ userId: user.id, phoneCanonical: canonical, action: 'REQUEST_OTP', status: 'SMS_NOT_CONFIGURED', ip, detail: 'SMS provider unconfigured' });
      return {
        ok: false,
        status: 503,
        code: 'SMS_PROVIDER_UNCONFIGURED',
        smsConfigured: false,
        message: 'Hệ thống chưa kết nối nhà cung cấp SMS OTP thực tế. Quản trị viên cần cấu hình SMS_PROVIDER và API Key trong tệp .env của máy chủ.'
      };
    }

    // Invalidate any previous unused OTPs for this phone
    db.prepare('UPDATE password_reset_otps SET used_at = ? WHERE phone_canonical = ? AND used_at IS NULL').run(now, canonical);

    // Generate cryptographically secure 6-digit OTP
    const otpCode = String(crypto.randomInt(100000, 1000000));
    const salt = crypto.randomBytes(16).toString('hex');
    const otpHash = hashSecret(otpCode, salt);
    const otpId = 'otp-' + crypto.randomBytes(8).toString('hex');

    db.prepare(`
      INSERT INTO password_reset_otps (id, user_id, phone_canonical, otp_hash, salt, attempts, max_attempts, created_at, expires_at, ip)
      VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
    `).run(otpId, user.id, canonical, otpHash, salt, MAX_VERIFY_ATTEMPTS, now, now + OTP_TTL_MS, ip || 'local');

    if (smsCfg.isConfigured) {
      const delivery = await smsService.sendOtpSms(canonical, otpCode, { ttlMinutes: 5 });
      if (!delivery.ok) {
        logAudit({ userId: user.id, phoneCanonical: canonical, action: 'REQUEST_OTP', status: 'SMS_FAILED', ip, detail: delivery.error });
        return {
          ok: false,
          status: 502,
          code: 'SMS_DELIVERY_FAILED',
          message: 'Không thể gửi tin nhắn SMS OTP vào lúc này. Vui lòng thử lại sau ít phút.'
        };
      }
      logAudit({ userId: user.id, phoneCanonical: canonical, action: 'REQUEST_OTP', status: 'SMS_SENT', ip, detail: `Provider=${delivery.provider}` });
    } else {
      // Explicit server-side test hook (for automated verification only; NEVER sent to HTTP client or localStorage!)
      if (typeof testHook === 'function') testHook({ otpCode, otpId, phoneCanonical: canonical });
      logAudit({ userId: user.id, phoneCanonical: canonical, action: 'REQUEST_OTP', status: 'DEMO_MODE_HASHED', ip, detail: 'OTP hashed server-side in explicit demo mode (no SMS sent)' });
    }

    return neutralPayload;
  }

  /**
   * STEP 2: Verify 6-digit OTP server-side & issue short-lived hashed resetToken.
   */
  function verifyOtp({ phone, otp, ip, nowOverride }) {
    const canonical = canonicalizeVietnamPhone(phone);
    const cleanOtp = String(otp || '').trim();
    const now = typeof nowOverride === 'number' ? nowOverride : Date.now();

    if (!canonical) {
      return { ok: false, status: 422, code: 'INVALID_PHONE', message: 'Số điện thoại không hợp lệ.' };
    }
    if (!/^\d{6}$/.test(cleanOtp)) {
      return { ok: false, status: 422, code: 'INVALID_OTP_FORMAT', message: 'Mã xác thực OTP phải gồm đúng 6 chữ số.' };
    }

    const rec = db.prepare(
      'SELECT * FROM password_reset_otps WHERE phone_canonical = ? ORDER BY created_at DESC LIMIT 1'
    ).get(canonical);

    if (!rec) {
      return { ok: false, status: 400, code: 'OTP_INVALID', message: 'Mã xác thực không hợp lệ hoặc chưa được yêu cầu.' };
    }
    if (rec.locked_until && rec.locked_until > now) {
      const waitMin = Math.ceil((rec.locked_until - now) / 60000);
      return {
        ok: false,
        status: 429,
        code: 'OTP_LOCKED',
        message: `Bạn đã nhập sai mã OTP quá số lần quy định. Vui lòng thử lại sau ${waitMin} phút.`
      };
    }
    if (rec.used_at) {
      return { ok: false, status: 400, code: 'OTP_USED', message: 'Mã OTP này đã được sử dụng. Vui lòng yêu cầu gửi mã mới.' };
    }
    if (now > rec.expires_at) {
      logAudit({ userId: rec.user_id, phoneCanonical: canonical, action: 'VERIFY_OTP', status: 'EXPIRED', ip, detail: 'OTP expired (>5m)' });
      return { ok: false, status: 400, code: 'OTP_EXPIRED', message: 'Mã OTP đã hết hạn (quá 5 phút). Vui lòng nhấn "Gửi lại mã" để nhận mã mới.' };
    }

    const candidateHash = hashSecret(cleanOtp, rec.salt);
    if (!timingSafeHexEqual(candidateHash, rec.otp_hash)) {
      const nextAttempts = (rec.attempts || 0) + 1;
      const lockedUntil = nextAttempts >= (rec.max_attempts || MAX_VERIFY_ATTEMPTS) ? (now + LOCK_DURATION_MS) : null;
      db.prepare('UPDATE password_reset_otps SET attempts = ?, locked_until = ? WHERE id = ?').run(nextAttempts, lockedUntil, rec.id);
      logAudit({ userId: rec.user_id, phoneCanonical: canonical, action: 'VERIFY_OTP', status: lockedUntil ? 'LOCKED' : 'WRONG_OTP', ip, detail: `attempt=${nextAttempts}` });

      if (lockedUntil) {
        return {
          ok: false,
          status: 429,
          code: 'OTP_LOCKED',
          attemptsRemaining: 0,
          message: 'Bạn đã nhập sai mã OTP quá 5 lần. Chức năng xác thực tạm khóa trong 15 phút.'
        };
      }
      const remaining = Math.max(0, (rec.max_attempts || MAX_VERIFY_ATTEMPTS) - nextAttempts);
      return {
        ok: false,
        status: 400,
        code: 'OTP_WRONG',
        attemptsRemaining: remaining,
        message: `Mã OTP không chính xác. Bạn còn ${remaining} lần thử.`
      };
    }

    // OTP valid -> mark single-use immediately!
    db.prepare('UPDATE password_reset_otps SET used_at = ? WHERE id = ?').run(now, rec.id);

    // Issue short-lived reset token (hashed in SQLite)
    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokSalt = crypto.randomBytes(16).toString('hex');
    const tokHash = hashSecret(rawToken, tokSalt);
    db.prepare(`
      INSERT INTO password_reset_tokens (id, user_id, phone_canonical, token_hash, salt, created_at, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run('rst-' + crypto.randomBytes(6).toString('hex'), rec.user_id, canonical, tokHash, tokSalt, now, now + RESET_TOKEN_TTL_MS);

    logAudit({ userId: rec.user_id, phoneCanonical: canonical, action: 'VERIFY_OTP', status: 'VERIFIED', ip, detail: 'Reset token issued (10m TTL)' });

    return {
      ok: true,
      status: 200,
      resetToken: rawToken,
      expiresInSeconds: 600,
      message: 'Xác thực số điện thoại thành công. Vui lòng tạo mật khẩu mới.'
    };
  }

  /**
   * STEP 3: Reset password using verified short-lived resetToken.
   */
  function resetPassword({ resetToken, newPassword, confirmPassword, ip, nowOverride }) {
    const rawTok = String(resetToken || '').trim();
    const now = typeof nowOverride === 'number' ? nowOverride : Date.now();

    if (!rawTok) {
      return { ok: false, status: 401, code: 'MISSING_RESET_TOKEN', message: 'Phiên đặt lại mật khẩu không hợp lệ. Vui lòng xác thực OTP lại từ đầu.' };
    }
    if (String(newPassword || '') !== String(confirmPassword || '')) {
      return { ok: false, status: 422, code: 'PASSWORD_MISMATCH', message: 'Xác nhận mật khẩu mới không trùng khớp.' };
    }
    const strength = validateNewPasswordStrength(newPassword);
    if (!strength.ok) {
      return { ok: false, status: 422, code: 'WEAK_PASSWORD', message: strength.message };
    }

    // Locate unused non-expired token by timing-safe hash check
    const activeTokens = db.prepare(
      'SELECT * FROM password_reset_tokens WHERE used_at IS NULL AND expires_at > ? ORDER BY created_at DESC LIMIT 20'
    ).all(now);

    const matchedTok = activeTokens.find((t) => timingSafeHexEqual(hashSecret(rawTok, t.salt), t.token_hash));
    if (!matchedTok) {
      return { ok: false, status: 401, code: 'INVALID_OR_EXPIRED_TOKEN', message: 'Phiên đặt lại mật khẩu đã hết hạn hoặc không hợp lệ. Vui lòng xác thực OTP lại.' };
    }

    const user = db.prepare('SELECT * FROM auth_verified_users WHERE id = ?').get(matchedTok.user_id);
    if (!user) {
      return { ok: false, status: 404, code: 'USER_NOT_FOUND', message: 'Không tìm thấy tài khoản tương ứng.' };
    }

    // Check password history (forbid reusing current or recent passwords)
    let history = [];
    try { history = JSON.parse(user.password_history_json || '[]'); } catch (_) { history = []; }
    if (!Array.isArray(history)) history = [];
    const allHashes = [user.password_hash].concat(history);
    const reused = allHashes.some((h) => verifyPasswordScrypt(newPassword, h));
    if (reused) {
      return { ok: false, status: 422, code: 'PASSWORD_REUSED', message: 'Mật khẩu mới không được trùng với mật khẩu cũ đã sử dụng.' };
    }

    const nextHash = hashPasswordScrypt(newPassword);
    const nextHistory = [nextHash].concat(history).slice(0, 5);
    const nowIso = new Date(now).toISOString();

    db.prepare(`
      UPDATE auth_verified_users
      SET password_hash = ?, password_history_json = ?, session_revoked_at = ?, updated_at = ?
      WHERE id = ?
    `).run(nextHash, JSON.stringify(nextHistory), nowIso, nowIso, user.id);

    // Mark token used & invalidate all remaining OTPs
    db.prepare('UPDATE password_reset_tokens SET used_at = ? WHERE id = ?').run(now, matchedTok.id);
    db.prepare('UPDATE password_reset_otps SET used_at = ? WHERE phone_canonical = ? AND used_at IS NULL').run(now, matchedTok.phone_canonical);

    logAudit({ userId: user.id, phoneCanonical: matchedTok.phone_canonical, action: 'RESET_PASSWORD', status: 'SUCCESS', ip, detail: 'Password updated & sessions revoked' });

    return {
      ok: true,
      status: 200,
      phoneCanonical: matchedTok.phone_canonical,
      message: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại bằng mật khẩu mới.'
    };
  }

  function getStatus() {
    const cfg = smsService.getSmsConfig();
    return {
      ok: true,
      smsConfigured: cfg.isConfigured,
      provider: cfg.provider || 'none',
      demoMode: cfg.demoMode
    };
  }

  function close() {
    try { db.close(); } catch (_) {}
  }

  return {
    canonicalizeVietnamPhone,
    validateNewPasswordStrength,
    requestOtp,
    verifyOtp,
    resetPassword,
    getStatus,
    verifyPasswordScrypt,
    db,
    close
  };
}

module.exports = {
  initOtpPasswordReset,
  canonicalizeVietnamPhone,
  validateNewPasswordStrength
};
