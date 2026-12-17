/* ============================================================================
   CASIC.VN — SMS OTP PROVIDER SERVICE LAYER (server/sms-service.js)
   ----------------------------------------------------------------------------
   Clean provider abstraction for Vietnamese SMS OTP gateways:
     - esms       (eSMS.vn Brandname / OTP API)
     - speedsms   (SpeedSMS.vn API)
     - vietguys   (VietGuys SMS API)
     - custom     (Custom HTTPS JSON webhook)
     - none       (Not configured — NEVER fakes a real SMS delivery!)

   SECURITY RULES:
     - All credentials (SMS_API_KEY, SMS_SECRET_KEY, SMS_BRANDNAME) MUST come
       from backend environment variables (.env). Never hardcode keys in source.
     - Never claim an SMS was sent when no real provider is configured.
     - Never log plaintext OTP codes to client responses or frontend storage.
   ============================================================================ */

'use strict';

function getSmsConfig() {
  const provider = String(process.env.SMS_PROVIDER || 'none').trim().toLowerCase();
  const apiKey = String(process.env.SMS_API_KEY || '').trim();
  const secretKey = String(process.env.SMS_SECRET_KEY || '').trim();
  const brandName = String(process.env.SMS_BRANDNAME || 'CASIC').trim();
  const endpoint = String(process.env.SMS_ENDPOINT || '').trim();
  const demoMode = String(process.env.OTP_DEMO_MODE || 'false').trim().toLowerCase() === 'true';

  const isConfigured = Boolean(
    provider &&
    provider !== 'none' &&
    apiKey &&
    (provider === 'speedsms' || provider === 'custom' ? true : Boolean(secretKey))
  );

  return {
    provider,
    apiKey,
    secretKey,
    brandName,
    endpoint,
    demoMode,
    isConfigured
  };
}

function formatVietnamE164(canonicalPhone) {
  const clean = String(canonicalPhone || '').replace(/[^\d]/g, '');
  if (clean.startsWith('0') && clean.length >= 9) {
    return '+84' + clean.slice(1);
  }
  if (clean.startsWith('84')) {
    return '+' + clean;
  }
  return '+' + clean;
}

function buildOtpSmsContent(otpCode, ttlMinutes) {
  return `[CASIC] Ma xac thuc dat lai mat khau cua ban la ${otpCode}. Ma co hieu luc trong ${ttlMinutes} phut. Khong chia se ma nay cho bat ky ai.`;
}

async function dispatchViaEsms(cfg, phone, content) {
  const url = cfg.endpoint || 'https://rest.esms.vn/MainService.svc/json/SendMultipleMessage_V4_post_json/';
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ApiKey: cfg.apiKey,
      SecretKey: cfg.secretKey,
      Phone: phone,
      Content: content,
      Brandname: cfg.brandName,
      SmsType: '2'
    })
  });
  const data = await res.json().catch(() => ({}));
  const ok = res.ok && String(data.CodeResult) === '100';
  return {
    ok,
    sent: ok,
    provider: 'esms',
    messageId: data.SMSID || '',
    error: ok ? '' : (data.ErrorMessage || 'Nhà cung cấp eSMS từ chối gửi tin nhắn.')
  };
}

async function dispatchViaSpeedSms(cfg, phone, content) {
  const url = cfg.endpoint || 'https://api.speedsms.vn/index.php/sms/send';
  const authHeader = 'Basic ' + Buffer.from(`${cfg.apiKey}:x`).toString('base64');
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: authHeader
    },
    body: JSON.stringify({
      to: [phone],
      content,
      sms_type: 3,
      sender: cfg.brandName
    })
  });
  const data = await res.json().catch(() => ({}));
  const ok = res.ok && data.status === 'success';
  return {
    ok,
    sent: ok,
    provider: 'speedsms',
    messageId: (data.data && data.data.tranId) ? String(data.data.tranId) : '',
    error: ok ? '' : (data.message || 'Nhà cung cấp SpeedSMS từ chối gửi tin nhắn.')
  };
}

async function dispatchViaCustomWebhook(cfg, phone, content) {
  if (!cfg.endpoint) {
    return { ok: false, sent: false, provider: 'custom', error: 'Chưa cấu hình SMS_ENDPOINT cho nhà cung cấp SMS tùy chỉnh.' };
  }
  const res = await fetch(cfg.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`
    },
    body: JSON.stringify({
      to: formatVietnamE164(phone),
      phone,
      brandName: cfg.brandName,
      message: content
    })
  });
  const data = await res.json().catch(() => ({}));
  return {
    ok: res.ok,
    sent: res.ok,
    provider: 'custom',
    messageId: data.messageId || data.id || '',
    error: res.ok ? '' : (data.error || `HTTP ${res.status}`)
  };
}

/**
 * Send SMS OTP through the configured Vietnamese SMS provider.
 * Strictly NEVER fakes SMS delivery when unconfigured.
 */
async function sendOtpSms(canonicalPhone, otpCode, opts) {
  const cfg = getSmsConfig();
  const ttlMinutes = (opts && opts.ttlMinutes) || 5;
  const content = buildOtpSmsContent(otpCode, ttlMinutes);

  if (!cfg.isConfigured) {
    return {
      ok: false,
      sent: false,
      configured: false,
      demoMode: cfg.demoMode,
      provider: cfg.provider || 'none',
      error: 'Chưa cấu hình nhà cung cấp SMS OTP thực tế trong biến môi trường backend (.env).'
    };
  }

  try {
    if (cfg.provider === 'esms') {
      return await dispatchViaEsms(cfg, canonicalPhone, content);
    }
    if (cfg.provider === 'speedsms') {
      return await dispatchViaSpeedSms(cfg, canonicalPhone, content);
    }
    if (cfg.provider === 'custom' || cfg.provider === 'vietguys') {
      return await dispatchViaCustomWebhook(cfg, canonicalPhone, content);
    }
    return {
      ok: false,
      sent: false,
      configured: false,
      provider: cfg.provider,
      error: `Nhà cung cấp SMS "${cfg.provider}" chưa được hỗ trợ.`
    };
  } catch (err) {
    return {
      ok: false,
      sent: false,
      configured: true,
      provider: cfg.provider,
      error: (err && err.message) || 'Lỗi kết nối đến máy chủ nhà cung cấp SMS.'
    };
  }
}

module.exports = {
  getSmsConfig,
  formatVietnamE164,
  sendOtpSms
};
