/* ==========================================================================
   CASIC.VN — Work Appointment Booking Backend & Static Server (server/server.js)
   - Serves entire CASIC website + full REST API on http://127.0.0.1:3000
   - SQLite Database (node:sqlite) + Real RFC 5321 SMTP Mailer + 24h Reminder
   - Atomic double-booking protection & 5-minute temporary slot hold mechanism
   ========================================================================== */

'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');

const { loadEnv } = require('./env');
loadEnv();

const { initDatabase } = require('./db');
const { initOtpPasswordReset } = require('./otp-password-reset');
const { initMediaUploadService } = require('./media-upload');
const mailer = require('./mailer');
const { runReminderCycle } = require('./reminder-worker');
const { buildEventIcs, computeEventStatus } = require('../js/events-data');

const CSRF_SECRET = process.env.CSRF_SECRET || crypto.randomBytes(32).toString('hex');
const RATE_LIMIT_MAP = new Map();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_POSTS = 15;

function parseCookies(req) {
  const header = String(req.headers.cookie || '');
  const out = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  });
  return out;
}

function createCsrfToken() {
  const nonce = crypto.randomBytes(16).toString('hex');
  const sig = crypto.createHmac('sha256', CSRF_SECRET).update(nonce).digest('hex').slice(0, 24);
  return `${nonce}.${sig}`;
}

function verifyCsrfToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return false;
  const expected = crypto.createHmac('sha256', CSRF_SECRET).update(parts[0]).digest('hex').slice(0, 24);
  try {
    return crypto.timingSafeEqual(Buffer.from(parts[1]), Buffer.from(expected));
  } catch {
    return false;
  }
}

function checkRateLimit(req) {
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || (req.socket && req.socket.remoteAddress) || 'local';
  const now = Date.now();
  const bucket = (RATE_LIMIT_MAP.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (bucket.length >= RATE_MAX_POSTS) {
    RATE_LIMIT_MAP.set(ip, bucket);
    return false;
  }
  bucket.push(now);
  RATE_LIMIT_MAP.set(ip, bucket);
  return true;
}

function isValidVietnamPhone(phone) {
  const clean = String(phone || '').replace(/[\s().-]/g, '');
  return /^(0|\+?84)(3|5|7|8|9)\d{8}$/.test(clean) || /^(0|\+?84)2\d{8,9}$/.test(clean);
}

function escMeta(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function serveTemplatedHtml(res, fileName, seo) {
  const filePath = path.join(PROJECT_ROOT, fileName);
  fs.readFile(filePath, 'utf8', (err, raw) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }
    let html = raw;
    if (seo && seo.baseHref) {
      html = html.replace('<head>', `<head>\n  <base href="${escMeta(seo.baseHref)}">`);
    }
    if (seo && seo.title) {
      html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escMeta(seo.title)}</title>`);
      html = html.replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/i, `$1${escMeta(seo.title)}$2`);
    }
    if (seo && seo.description) {
      html = html.replace(/(<meta\s+name="description"\s+content=")[^"]*(")/i, `$1${escMeta(seo.description)}$2`);
      html = html.replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/i, `$1${escMeta(seo.description)}$2`);
    }
    if (seo && seo.image) {
      html = html.replace(/(<meta\s+property="og:image"\s+content=")[^"]*(")/i, `$1${escMeta(seo.image)}$2`);
    }
    if (seo && seo.dataRoot) {
      html = html.replace(/<body([^>]*)>/i, (m, attrs) => {
        if (/data-root=/i.test(attrs)) return m;
        return `<body${attrs} data-root="${escMeta(seo.dataRoot)}">`;
      });
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(html);
  });
}

const PROJECT_ROOT = path.resolve(__dirname, '..');
const UPLOADS_DIR = path.join(__dirname, 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.ogg': 'audio/ogg',
  '.flac': 'audio/flac',
  '.opus': 'audio/opus',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m4v': 'video/x-m4v',
  '.avi': 'video/x-msvideo',
  '.mkv': 'video/x-matroska',
  '.ogv': 'video/ogg',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.zip': 'application/zip'
};

const ALLOWED_ATTACH_EXT = new Set(['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.png', '.jpg', '.jpeg', '.txt']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

function getAdminKey() {
  return (process.env.ADMIN_ACCESS_KEY || 'CASIC-ADMIN-2026').trim();
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Key'
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('Dữ liệu gửi lên vượt quá giới hạn cho phép (tối đa 5MB tệp đính kèm).'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Định dạng JSON không hợp lệ.'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

function isValidPhone(phone) {
  const digits = String(phone || '').replace(/[\s().+-]/g, '');
  return digits.length >= 9 && digits.length <= 15 && /^\d+$/.test(digits);
}

function saveBase64Attachment(att) {
  if (!att || !att.dataBase64 || !att.name) return { name: '', path: '', size: 0 };
  const origName = path.basename(String(att.name)).replace(/[^\w.\-\u00C0-\u1EF9\s]/g, '_').slice(0, 120);
  const ext = path.extname(origName).toLowerCase();
  if (!ALLOWED_ATTACH_EXT.has(ext)) {
    throw Object.assign(new Error(`Định dạng tệp "${ext || 'không xác định'}" không được hỗ trợ. Chỉ chấp nhận PDF, Word, Excel, PowerPoint, ảnh hoặc TXT.`), { statusCode: 400 });
  }
  const cleanB64 = String(att.dataBase64).replace(/^data:[^;]+;base64,/, '');
  const buf = Buffer.from(cleanB64, 'base64');
  if (buf.length > MAX_UPLOAD_BYTES) {
    throw Object.assign(new Error('Tài liệu đính kèm vượt quá 5MB.'), { statusCode: 400 });
  }
  const storedName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(UPLOADS_DIR, storedName);
  fs.writeFileSync(fullPath, buf);
  return { name: origName, path: fullPath, storedName, size: buf.length };
}

function checkAdminAuth(req, res) {
  const key = (req.headers['x-admin-key'] || '').trim();
  if (!key || key !== getAdminKey()) {
    sendJson(res, 401, { ok: false, error: 'Chưa xác thực quản trị viên. Vui lòng nhập đúng mã truy cập quản trị.' });
    return false;
  }
  return true;
}

function createAppServer(options = {}) {
  const store = initDatabase(options.dbPath);
  const otpService = initOtpPasswordReset(options.dbPath);
  const mediaService = initMediaUploadService(PROJECT_ROOT);

  async function logAndSend(apptId, type, sendPromise) {
    const res = await sendPromise;
    store.recordNotificationLog({
      appointmentId: apptId,
      type,
      recipient: res.recipient,
      subject: res.subject,
      preview: res.preview,
      status: res.status,
      error: res.error,
      smtpResponse: res.smtpResponse
    });
    return {
      type,
      recipient: res.recipient,
      status: res.status,
      ok: res.ok,
      configured: res.configured,
      error: res.error || '',
      setupGuide: res.setupGuide || ''
    };
  }

  function serveStatic(req, res, pathname) {
    let relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    relPath = decodeURIComponent(relPath);
    const resolved = path.resolve(PROJECT_ROOT, relPath);
    if (!resolved.startsWith(PROJECT_ROOT)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    // Block direct access to server/, .env, database files
    const normRel = relPath.replace(/\\/g, '/').toLowerCase();
    if (normRel.startsWith('server/') || normRel === '.env' || normRel.endsWith('.db')) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    fs.stat(resolved, (err, st) => {
      if (err || !st.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found: ' + pathname);
        return;
      }
      const ext = path.extname(resolved).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(resolved).pipe(res);
    });
  }

  const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    const pathname = urlObj.pathname;
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Key'
      });
      res.end();
      return;
    }

    try {
      // ---------------------- PUBLIC BOOKING API ----------------------
      if (pathname === '/api/health' && method === 'GET') {
        const smtp = mailer.getSmtpConfig();
        return sendJson(res, 200, {
          ok: true,
          database: 'sqlite (node:sqlite)',
          smtpConfigured: smtp.configured,
          smtpHost: smtp.host || null,
          smtpMissing: smtp.missing,
          smtpSetupGuide: smtp.setupGuide
        });
      }

      if (pathname === '/api/booking/bootstrap' && method === 'GET') {
        const smtp = mailer.getSmtpConfig();
        return sendJson(res, 200, {
          ok: true,
          services: store.getServices(),
          locations: store.getLocations(),
          settings: store.getSettings(),
          smtp: {
            configured: smtp.configured,
            missing: smtp.missing,
            setupGuide: smtp.setupGuide
          }
        });
      }

      if (pathname === '/api/booking/calendar' && method === 'GET') {
        const monthParam = urlObj.searchParams.get('month') || '';
        const serviceId = urlObj.searchParams.get('service_id') || 'srv-ip';
        const m = monthParam.match(/^(\d{4})-(\d{2})$/);
        const now = new Date();
        const year = m ? parseInt(m[1], 10) : now.getFullYear();
        const month = m ? parseInt(m[2], 10) : now.getMonth() + 1;
        if (month < 1 || month > 12) {
          return sendJson(res, 400, { ok: false, error: 'Tham số month phải có định dạng YYYY-MM.' });
        }
        return sendJson(res, 200, Object.assign({ ok: true }, store.getMonthCalendar({ year, month, serviceId })));
      }

      if (pathname === '/api/booking/slots' && method === 'GET') {
        const date = urlObj.searchParams.get('date') || '';
        const serviceId = urlObj.searchParams.get('service_id') || 'srv-ip';
        const holdToken = urlObj.searchParams.get('hold_token') || '';
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
          return sendJson(res, 400, { ok: false, error: 'Ngày không hợp lệ (định dạng YYYY-MM-DD).' });
        }
        return sendJson(res, 200, Object.assign({ ok: true }, store.getDaySlots({ date, serviceId, holdToken })));
      }

      if (pathname === '/api/booking/hold' && method === 'POST') {
        const body = await readJsonBody(req);
        if (!body.service_id || !/^\d{4}-\d{2}-\d{2}$/.test(body.appointment_date || '') || !/^\d{2}:\d{2}$/.test(body.start_time || '')) {
          return sendJson(res, 400, { ok: false, error: 'Thiếu thông tin dịch vụ, ngày hoặc khung giờ.' });
        }
        const result = store.createOrRefreshHold({
          serviceId: body.service_id,
          locationId: body.location_id,
          date: body.appointment_date,
          startTime: body.start_time,
          existingToken: body.hold_token || ''
        });
        return sendJson(res, result.ok ? 200 : result.status || 409, result);
      }

      const holdDelMatch = pathname.match(/^\/api\/booking\/hold\/([a-zA-Z0-9_-]+)$/);
      if (holdDelMatch && method === 'DELETE') {
        store.releaseHold(holdDelMatch[1]);
        return sendJson(res, 200, { ok: true });
      }

      // Create Appointment + Fire Email 1 (CASIC) & Email 2 (Customer)
      if (pathname === '/api/appointments' && method === 'POST') {
        const body = await readJsonBody(req);
        const errors = [];
        if (!body.service_id) errors.push('Vui lòng chọn dịch vụ.');
        if (!body.location_id) errors.push('Vui lòng chọn cơ sở CASIC.');
        if (!['IN_PERSON', 'ONLINE'].includes(body.meeting_mode)) errors.push('Hình thức làm việc không hợp lệ.');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(body.appointment_date || '')) errors.push('Ngày hẹn không hợp lệ.');
        if (!/^\d{2}:\d{2}$/.test(body.start_time || '')) errors.push('Khung giờ không hợp lệ.');
        if (!String(body.customer_name || '').trim() || String(body.customer_name).trim().length < 2) errors.push('Vui lòng nhập họ và tên đầy đủ.');
        if (!isValidEmail(body.customer_email)) errors.push('Địa chỉ email không hợp lệ.');
        if (!isValidPhone(body.customer_phone)) errors.push('Số điện thoại không hợp lệ (cần 9–15 chữ số).');

        if (errors.length > 0) {
          return sendJson(res, 400, { ok: false, error: errors[0], errors });
        }

        const savedAtt = saveBase64Attachment(body.attachment);
        const created = store.createAppointment({
          service_id: body.service_id,
          location_id: body.location_id,
          meeting_mode: body.meeting_mode,
          appointment_date: body.appointment_date,
          start_time: body.start_time,
          hold_token: body.hold_token || '',
          customer_name: String(body.customer_name).trim(),
          customer_email: String(body.customer_email).trim(),
          customer_phone: String(body.customer_phone).trim(),
          organization: String(body.organization || '').trim(),
          job_title: String(body.job_title || '').trim(),
          attendees_count: body.attendees_count || 1,
          topic_content: String(body.topic_content).trim(),
          attachment_name: savedAtt.name,
          attachment_path: savedAtt.path,
          attachment_size: savedAtt.size
        });

        if (!created.ok) {
          if (savedAtt.path && fs.existsSync(savedAtt.path)) fs.unlinkSync(savedAtt.path);
          return sendJson(res, created.status || 409, created);
        }

        const appt = created.appointment;
        // Fire EMAIL 1 (CASIC) & EMAIL 2 (Customer) honestly
        const [emailToCasic, emailToCustomer] = await Promise.all([
          logAndSend(appt.id, 'CASIC_NEW', mailer.sendEmail1ToCasic(appt)),
          logAndSend(appt.id, 'CUSTOMER_RECEIVED', mailer.sendEmail2ToCustomerReceived(appt))
        ]);

        const freshAppt = store.getAppointmentById(appt.id);
        return sendJson(res, 201, {
          ok: true,
          appointment: freshAppt,
          emailDelivery: {
            smtpConfigured: mailer.getSmtpConfig().configured,
            casic: emailToCasic,
            customer: emailToCustomer,
            setupGuide: mailer.getSmtpConfig().setupGuide
          }
        });
      }

      // Customer Appointment Lookup
      if (pathname === '/api/appointments/lookup' && method === 'GET') {
        const code = (urlObj.searchParams.get('code') || '').trim();
        const contact = (urlObj.searchParams.get('contact') || '').trim().toLowerCase();
        if (!code) {
          return sendJson(res, 400, { ok: false, error: 'Vui lòng nhập mã lịch hẹn (ví dụ: CASIC-2026-00001).' });
        }
        const appt = store.getAppointmentByCode(code);
        if (!appt) {
          return sendJson(res, 404, { ok: false, error: `Không tìm thấy lịch hẹn với mã "${code}".` });
        }
        if (contact) {
          const phoneClean = appt.customer_phone.replace(/\D/g, '');
          const contactDigits = contact.replace(/\D/g, '');
          const emailMatch = appt.customer_email.toLowerCase() === contact;
          const phoneMatch = contactDigits.length >= 6 && phoneClean.includes(contactDigits);
          if (!emailMatch && !phoneMatch) {
            return sendJson(res, 403, { ok: false, error: 'Email hoặc số điện thoại đối chiếu không khớp với mã lịch hẹn.' });
          }
        }
        // Strip internal staff notes from public lookup response
        const pub = Object.assign({}, appt, { internal_notes: undefined, attachment_path: undefined });
        return sendJson(res, 200, { ok: true, appointment: pub });
      }

      // Customer "My Appointments" Lookup (by email/phone or browser-saved codes)
      if (pathname === '/api/appointments/mine' && method === 'GET') {
        const contact = (urlObj.searchParams.get('contact') || '').trim();
        const codesRaw = (urlObj.searchParams.get('codes') || '').trim();
        const codes = codesRaw ? codesRaw.split(',').map((s) => s.trim()).filter(Boolean) : [];
        const items = store.findAppointmentsByContactOrCodes({ contact, codes }).map((appt) =>
          Object.assign({}, appt, { internal_notes: undefined, attachment_path: undefined })
        );
        return sendJson(res, 200, { ok: true, appointments: items });
      }

      // Customer Self-Reschedule (Enforces CASIC 4-hour rule + Atomic DB conflict check)
      const custReschedMatch = pathname.match(/^\/api\/appointments\/([A-Za-z0-9-]+)\/reschedule$/);
      if (custReschedMatch && method === 'POST') {
        const code = custReschedMatch[1];
        const body = await readJsonBody(req);
        const appt = store.getAppointmentByCode(code);
        if (!appt) return sendJson(res, 404, { ok: false, error: 'Không tìm thấy lịch hẹn.' });

        const contact = String(body.contact || '').trim().toLowerCase();
        const phoneClean = appt.customer_phone.replace(/\D/g, '');
        const contactDigits = contact.replace(/\D/g, '');
        const verified = contact && (appt.customer_email.toLowerCase() === contact || (contactDigits.length >= 6 && phoneClean.includes(contactDigits)));
        if (!verified) {
          return sendJson(res, 403, { ok: false, error: 'Vui lòng xác thực đúng Email hoặc Số điện thoại đã đăng ký để đổi lịch.' });
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(body.appointment_date || '') || !/^\d{2}:\d{2}$/.test(body.start_time || '')) {
          return sendJson(res, 400, { ok: false, error: 'Vui lòng chọn ngày và khung giờ mới hợp lệ.' });
        }

        const updated = store.rescheduleAppointmentByCustomer(appt.id, {
          appointment_date: body.appointment_date,
          start_time: body.start_time,
          hold_token: body.hold_token || ''
        });
        if (!updated.ok) return sendJson(res, updated.status || 400, updated);

        const [emailCasic, emailCust] = await Promise.all([
          logAndSend(appt.id, 'CASIC_NEW', mailer.sendEmail1ToCasic(updated.appointment)),
          logAndSend(appt.id, 'CUSTOMER_RESCHEDULED', mailer.sendEmail4StatusChange(updated.appointment, 'RESCHEDULE'))
        ]);
        const pub = Object.assign({}, store.getAppointmentById(appt.id), { internal_notes: undefined, attachment_path: undefined });
        return sendJson(res, 200, {
          ok: true,
          appointment: pub,
          emailDelivery: { smtpConfigured: mailer.getSmtpConfig().configured, casic: emailCasic, customer: emailCust }
        });
      }

      // Valid Customer Cancellation (Enforces CASIC 4-hour rule) + Fire Email 4
      const custCancelMatch = pathname.match(/^\/api\/appointments\/([A-Za-z0-9-]+)\/cancel$/);
      if (custCancelMatch && method === 'POST') {
        const code = custCancelMatch[1];
        const body = await readJsonBody(req);
        const appt = store.getAppointmentByCode(code);
        if (!appt) return sendJson(res, 404, { ok: false, error: 'Không tìm thấy lịch hẹn.' });

        const contact = String(body.contact || '').trim().toLowerCase();
        const phoneClean = appt.customer_phone.replace(/\D/g, '');
        const contactDigits = contact.replace(/\D/g, '');
        const verified = contact && (appt.customer_email.toLowerCase() === contact || (contactDigits.length >= 6 && phoneClean.includes(contactDigits)));
        if (!verified) {
          return sendJson(res, 403, { ok: false, error: 'Vui lòng nhập đúng Email hoặc Số điện thoại đã đăng ký để xác thực hủy lịch.' });
        }
        if (['CANCELLED', 'COMPLETED', 'REJECTED'].includes(appt.status)) {
          return sendJson(res, 400, { ok: false, error: 'Lịch hẹn này đã kết thúc hoặc đã được hủy trước đó.' });
        }
        if (store.getHoursUntilAppointment(appt.appointment_date, appt.start_time) < 4) {
          return sendJson(res, 400, {
            ok: false,
            error: 'Theo quy định của CASIC, chỉ được hủy lịch hẹn trước giờ hẹn tối thiểu 4 giờ. Vui lòng liên hệ Hotline 02923 824 031 để được hỗ trợ.'
          });
        }

        const updated = store.updateAppointmentStatus(appt.id, {
          status: 'CANCELLED',
          reason: String(body.reason || 'Khách hàng chủ động hủy lịch hẹn qua cổng Lịch hẹn của tôi CASIC.VN.').trim()
        });
        const emailResult = await logAndSend(appt.id, 'CUSTOMER_CANCELLED', mailer.sendEmail4StatusChange(updated.appointment, 'CANCEL'));
        const pub = Object.assign({}, store.getAppointmentById(appt.id), { internal_notes: undefined, attachment_path: undefined });
        return sendJson(res, 200, { ok: true, appointment: pub, emailDelivery: emailResult });
      }

      // Event Participation Registration (Floating Popup Modal)
      if (pathname === '/api/events/register' && method === 'POST') {
        const body = await readJsonBody(req);
        const errors = [];
        if (!String(body.full_name || '').trim() || String(body.full_name).trim().length < 2) {
          errors.push('Vui lòng nhập họ và tên đầy đủ.');
        }
        if (!['Nam', 'Nữ', 'Khác'].includes(String(body.gender || '').trim())) {
          errors.push('Vui lòng chọn giới tính.');
        }
        if (!isValidPhone(body.phone)) {
          errors.push('Số điện thoại không hợp lệ (cần 9–15 chữ số).');
        }
        if (!isValidEmail(body.email)) {
          errors.push('Địa chỉ email không hợp lệ.');
        }
        if (!String(body.participant_type || '').trim()) {
          errors.push('Vui lòng chọn đối tượng tham gia.');
        }
        if (!String(body.organization || '').trim() || String(body.organization).trim().length < 2) {
          errors.push('Vui lòng nhập tên đơn vị công tác / học tập.');
        }
        if (errors.length > 0) {
          return sendJson(res, 400, { ok: false, error: errors[0], errors });
        }

        const reg = store.createEventRegistration(body);
        const [toCasic, toAttendee] = await Promise.all([
          mailer.sendEventRegistrationToCasic(reg),
          mailer.sendEventRegistrationToAttendee(reg)
        ]);
        return sendJson(res, 201, {
          ok: true,
          registration: reg,
          emailDelivery: {
            smtpConfigured: mailer.getSmtpConfig().configured,
            casic: { status: toCasic.status, ok: toCasic.ok, recipient: toCasic.recipient, error: toCasic.error || '' },
            attendee: { status: toAttendee.status, ok: toAttendee.ok, recipient: toAttendee.recipient, error: toAttendee.error || '' }
          }
        });
      }

      if (pathname === '/api/admin/event-registrations' && method === 'GET') {
        if (!checkAdminAuth(req, res)) return;
        return sendJson(res, 200, { ok: true, registrations: store.listEventRegistrations() });
      }

      // ---------------------- FORGOT PASSWORD SMS OTP API ----------------------
      if (pathname === '/api/auth/forgot-password/status' && method === 'GET') {
        return sendJson(res, 200, otpService.getStatus());
      }

      if (pathname === '/api/auth/forgot-password/request-otp' && method === 'POST') {
        const body = await readJsonBody(req);
        const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || (req.socket && req.socket.remoteAddress) || 'local';
        const result = await otpService.requestOtp({ phone: body.phone, ip });
        return sendJson(res, result.status || (result.ok ? 200 : 400), result);
      }

      if (pathname === '/api/auth/forgot-password/verify-otp' && method === 'POST') {
        const body = await readJsonBody(req);
        const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || (req.socket && req.socket.remoteAddress) || 'local';
        const result = otpService.verifyOtp({ phone: body.phone, otp: body.otp, ip });
        return sendJson(res, result.status || (result.ok ? 200 : 400), result);
      }

      if (pathname === '/api/auth/forgot-password/reset-password' && method === 'POST') {
        const body = await readJsonBody(req);
        const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || (req.socket && req.socket.remoteAddress) || 'local';
        const result = otpService.resetPassword({
          resetToken: body.resetToken,
          newPassword: body.newPassword,
          confirmPassword: body.confirmPassword,
          ip
        });
        return sendJson(res, result.status || (result.ok ? 200 : 400), result);
      }

      // ---------------------- EVENTS PORTAL API (Trang 1, 2, 3) ----------------------
      if (pathname === '/api/csrf-token' && method === 'GET') {
        const token = createCsrfToken();
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'Set-Cookie': `casic_csrf=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax`
        });
        res.end(JSON.stringify({ ok: true, csrfToken: token }));
        return;
      }

      if (pathname === '/api/events' && method === 'GET') {
        const featuredOnly = urlObj.searchParams.get('featured') === '1';
        const events = store.listPortalEvents({ featuredOnly }).map((ev) =>
          Object.assign({}, ev, { computed_status: computeEventStatus(ev) })
        );
        return sendJson(res, 200, { ok: true, events });
      }

      const evIcsMatch = pathname.match(/^\/api\/events\/([a-z0-9-]+)\/ics$/i);
      if (evIcsMatch && method === 'GET') {
        const found = store.getPortalEventBySlug(evIcsMatch[1]);
        if (!found) return sendJson(res, 404, { ok: false, error: 'Không tìm thấy sự kiện.' });
        const ticket = urlObj.searchParams.get('ticket') || '';
        const ics = buildEventIcs(found.event, ticket);
        res.writeHead(200, {
          'Content-Type': 'text/calendar; charset=utf-8',
          'Content-Disposition': `attachment; filename="${found.event.slug}.ics"`,
          'Cache-Control': 'no-store'
        });
        res.end(ics);
        return;
      }

      const evTicketMatch = pathname.match(/^\/api\/events\/tickets\/([A-Za-z0-9-]+)$/);
      if (evTicketMatch && method === 'GET') {
        const found = store.getPortalTicketByCode(evTicketMatch[1]);
        if (!found) {
          return sendJson(res, 404, { ok: false, error: 'Không tìm thấy vé điện tử với mã này.' });
        }
        return sendJson(res, 200, { ok: true, ticket: found.ticket, event: found.event });
      }

      const evRegMatch = pathname.match(/^\/api\/events\/([a-z0-9-]+)\/register$/i);
      if (evRegMatch && method === 'POST') {
        if (!checkRateLimit(req)) {
          return sendJson(res, 429, {
            ok: false,
            error: 'Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau vài phút.'
          });
        }
        const body = await readJsonBody(req);
        // Honeypot anti-spam trap
        if (String(body.website_url || '').trim()) {
          return sendJson(res, 400, { ok: false, error: 'Yêu cầu không hợp lệ.' });
        }
        // Verify CSRF cookie + token match
        const cookies = parseCookies(req);
        const sentCsrf = String(body.csrf_token || req.headers['x-csrf-token'] || '').trim();
        const cookieCsrf = String(cookies.casic_csrf || '').trim();
        if (!sentCsrf || !cookieCsrf || sentCsrf !== cookieCsrf || !verifyCsrfToken(sentCsrf)) {
          return sendJson(res, 403, {
            ok: false,
            error: 'Phiên bảo mật (CSRF) không hợp lệ hoặc đã hết hạn. Vui lòng tải lại trang và gửi lại.'
          });
        }

        const fieldErrors = {};
        const fullName = String(body.full_name || '').trim();
        const email = String(body.email || '').trim();
        const phone = String(body.phone || '').trim();
        const attendDays = Array.isArray(body.attend_days) ? body.attend_days.filter(Boolean) : [];
        const consent = Boolean(body.consent);

        if (!fullName || fullName.length < 2) {
          fieldErrors.full_name = 'Vui lòng nhập họ và tên đầy đủ (tối thiểu 2 ký tự).';
        }
        if (!isValidEmail(email)) {
          fieldErrors.email = 'Vui lòng nhập địa chỉ email hợp lệ (ví dụ: ban@email.com).';
        }
        if (!isValidVietnamPhone(phone)) {
          fieldErrors.phone = 'Vui lòng nhập số điện thoại Việt Nam hợp lệ (10–11 số, bắt đầu bằng 0 hoặc +84).';
        }
        if (attendDays.length === 0) {
          fieldErrors.attend_days = 'Vui lòng chọn ít nhất 01 ngày tham dự sự kiện.';
        }
        if (!consent) {
          fieldErrors.consent = 'Vui lòng đánh dấu đồng ý để CASIC gửi vé điện tử và thông tin sự kiện.';
        }

        if (Object.keys(fieldErrors).length > 0) {
          return sendJson(res, 422, {
            ok: false,
            error: Object.values(fieldErrors)[0],
            fieldErrors
          });
        }

        const created = store.registerForPortalEvent(evRegMatch[1], {
          full_name: fullName,
          email,
          phone,
          organization: String(body.organization || '').trim(),
          role: String(body.role || 'Khác').trim(),
          attend_days: attendDays,
          note: String(body.note || '').trim(),
          consent: true,
          user_id: body.user_id || null
        });

        if (!created.ok) {
          return sendJson(res, created.status || 409, created);
        }

        const [toAttendee, toCasic] = await Promise.all([
          mailer.sendEventPortalTicketToAttendee(created.ticket, created.event),
          mailer.sendEventPortalNoticeToCasic(created.ticket, created.event)
        ]);

        return sendJson(res, 201, {
          ok: true,
          ticket: created.ticket,
          event: created.event,
          redirectUrl: `/su-kien/${encodeURIComponent(created.event.slug)}/dang-ky/thanh-cong/${encodeURIComponent(created.ticket.ticket_code)}`,
          emailDelivery: {
            smtpConfigured: mailer.getSmtpConfig().configured,
            attendee: { status: toAttendee.status, ok: toAttendee.ok, recipient: toAttendee.recipient },
            casic: { status: toCasic.status, ok: toCasic.ok, recipient: toCasic.recipient }
          }
        });
      }

      const evDetailApiMatch = pathname.match(/^\/api\/events\/([a-z0-9-]+)$/i);
      if (evDetailApiMatch && method === 'GET') {
        const found = store.getPortalEventBySlug(evDetailApiMatch[1]);
        if (!found) return sendJson(res, 404, { ok: false, error: 'Không tìm thấy sự kiện.' });
        return sendJson(res, 200, {
          ok: true,
          event: Object.assign({}, found.event, { computed_status: computeEventStatus(found.event) }),
          related: found.related.map((r) => Object.assign({}, r, { computed_status: computeEventStatus(r) }))
        });
      }

      // ---------------------- ADMIN MANAGEMENT API ----------------------
      if (pathname === '/api/admin/auth' && method === 'POST') {
        const body = await readJsonBody(req);
        if (String(body.accessKey || '').trim() === getAdminKey()) {
          return sendJson(res, 200, { ok: true });
        }
        return sendJson(res, 401, { ok: false, error: 'Mã truy cập quản trị không chính xác.' });
      }

      if (pathname === '/api/admin/dashboard' && method === 'GET') {
        if (!checkAdminAuth(req, res)) return;
        const smtp = mailer.getSmtpConfig();
        return sendJson(res, 200, {
          ok: true,
          stats: store.getDashboardStats(),
          services: store.getServices(),
          locations: store.getLocations(),
          staff: store.getStaff(),
          settings: store.getSettings(),
          smtp: {
            configured: smtp.configured,
            host: smtp.host,
            port: smtp.port,
            mailFrom: smtp.mailFrom,
            casicEmail: smtp.casicEmail,
            missing: smtp.missing,
            setupGuide: smtp.setupGuide
          }
        });
      }

      if (pathname === '/api/admin/appointments' && method === 'GET') {
        if (!checkAdminAuth(req, res)) return;
        const items = store.listAppointments({
          status: urlObj.searchParams.get('status') || 'ALL',
          service_id: urlObj.searchParams.get('service_id') || 'ALL',
          location_id: urlObj.searchParams.get('location_id') || 'ALL',
          staff_id: urlObj.searchParams.get('staff_id') || 'ALL',
          from: urlObj.searchParams.get('from') || '',
          to: urlObj.searchParams.get('to') || '',
          q: urlObj.searchParams.get('q') || ''
        });
        return sendJson(res, 200, { ok: true, appointments: items, stats: store.getDashboardStats() });
      }

      const adminDetailMatch = pathname.match(/^\/api\/admin\/appointments\/(\d+)$/);
      if (adminDetailMatch && method === 'GET') {
        if (!checkAdminAuth(req, res)) return;
        const appt = store.getAppointmentById(adminDetailMatch[1]);
        if (!appt) return sendJson(res, 404, { ok: false, error: 'Không tìm thấy lịch hẹn.' });
        return sendJson(res, 200, { ok: true, appointment: appt });
      }

      if (adminDetailMatch && method === 'PATCH') {
        if (!checkAdminAuth(req, res)) return;
        const body = await readJsonBody(req);
        const upd = store.updateAppointmentStatus(adminDetailMatch[1], {
          assigned_staff_id: body.assigned_staff_id,
          internal_notes: body.internal_notes,
          meeting_link: body.meeting_link,
          meeting_instructions: body.meeting_instructions
        });
        return sendJson(res, upd.ok ? 200 : upd.status || 400, upd);
      }

      const adminActionMatch = pathname.match(/^\/api\/admin\/appointments\/(\d+)\/(confirm|reject|reschedule|complete|cancel)$/);
      if (adminActionMatch && method === 'POST') {
        if (!checkAdminAuth(req, res)) return;
        const apptId = adminActionMatch[1];
        const action = adminActionMatch[2];
        const body = await readJsonBody(req);

        if (action === 'confirm') {
          const resConf = store.confirmAppointment(apptId, {
            assigned_staff_id: body.assigned_staff_id,
            meeting_link: body.meeting_link,
            meeting_instructions: body.meeting_instructions,
            internal_notes: body.internal_notes
          });
          if (!resConf.ok) return sendJson(res, resConf.status || 409, resConf);
          const emailRes = await logAndSend(resConf.appointment.id, 'CUSTOMER_CONFIRMED', mailer.sendEmail3OfficialConfirmed(resConf.appointment));
          return sendJson(res, 200, {
            ok: true,
            appointment: store.getAppointmentById(apptId),
            emailDelivery: emailRes
          });
        }

        if (action === 'reject') {
          const upd = store.updateAppointmentStatus(apptId, {
            status: 'REJECTED',
            reason: String(body.reason || 'Khung giờ không phù hợp lịch công tác chuyên môn.').trim(),
            internal_notes: body.internal_notes
          });
          if (!upd.ok) return sendJson(res, upd.status || 400, upd);
          const emailRes = await logAndSend(upd.appointment.id, 'CUSTOMER_REJECTED', mailer.sendEmail4StatusChange(upd.appointment, 'REJECT'));
          return sendJson(res, 200, { ok: true, appointment: store.getAppointmentById(apptId), emailDelivery: emailRes });
        }

        if (action === 'reschedule') {
          const upd = store.updateAppointmentStatus(apptId, {
            status: 'RESCHEDULE_PROPOSED',
            reason: String(body.reason || 'CASIC đề xuất điều chỉnh sang khung giờ thay thế.').trim(),
            proposed_date: body.proposed_date || '',
            proposed_start_time: body.proposed_start_time || '',
            proposed_end_time: body.proposed_end_time || '',
            internal_notes: body.internal_notes
          });
          if (!upd.ok) return sendJson(res, upd.status || 400, upd);
          const emailRes = await logAndSend(upd.appointment.id, 'CUSTOMER_RESCHEDULED', mailer.sendEmail4StatusChange(upd.appointment, 'RESCHEDULE'));
          return sendJson(res, 200, { ok: true, appointment: store.getAppointmentById(apptId), emailDelivery: emailRes });
        }

        if (action === 'cancel') {
          const upd = store.updateAppointmentStatus(apptId, {
            status: 'CANCELLED',
            reason: String(body.reason || 'Hủy lịch bởi quản trị viên CASIC.').trim(),
            internal_notes: body.internal_notes
          });
          if (!upd.ok) return sendJson(res, upd.status || 400, upd);
          const emailRes = await logAndSend(upd.appointment.id, 'CUSTOMER_CANCELLED', mailer.sendEmail4StatusChange(upd.appointment, 'CANCEL'));
          return sendJson(res, 200, { ok: true, appointment: store.getAppointmentById(apptId), emailDelivery: emailRes });
        }

        if (action === 'complete') {
          const upd = store.updateAppointmentStatus(apptId, {
            status: 'COMPLETED',
            internal_notes: body.internal_notes
          });
          return sendJson(res, upd.ok ? 200 : upd.status || 400, upd);
        }
      }

      if (pathname === '/api/admin/settings' && method === 'GET') {
        if (!checkAdminAuth(req, res)) return;
        return sendJson(res, 200, { ok: true, settings: store.getSettings() });
      }

      if (pathname === '/api/admin/settings' && method === 'PUT') {
        if (!checkAdminAuth(req, res)) return;
        const body = await readJsonBody(req);
        const next = store.updateSettings(body);
        return sendJson(res, 200, { ok: true, settings: next });
      }

      if (pathname === '/api/admin/reminders/run' && method === 'POST') {
        if (!checkAdminAuth(req, res)) return;
        const summary = await runReminderCycle(store);
        return sendJson(res, 200, Object.assign({ ok: true }, summary));
      }

      // Download uploaded customer attachment (Admin verified)
      const uploadMatch = pathname.match(/^\/api\/admin\/appointments\/(\d+)\/attachment$/);
      if (uploadMatch && method === 'GET') {
        // Allow key via header or query for browser download link
        const qKey = urlObj.searchParams.get('key') || req.headers['x-admin-key'] || '';
        if (qKey.trim() !== getAdminKey()) {
          return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
        }
        const appt = store.getAppointmentById(uploadMatch[1]);
        if (!appt || !appt.attachment_path || !fs.existsSync(appt.attachment_path)) {
          return sendJson(res, 404, { ok: false, error: 'Không có tệp đính kèm.' });
        }
        const ext = path.extname(appt.attachment_name || '').toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(appt.attachment_name || 'attachment')}`
        });
        fs.createReadStream(appt.attachment_path).pipe(res);
        return;
      }

      // ---------------------- ADMIN REAL MULTIMEDIA UPLOAD & MEDIA LIBRARY API ----------------------
      if ((pathname === '/api/admin/upload-image' || pathname === '/api/admin/upload-media') && method === 'POST') {
        if (!checkAdminAuth(req, res)) return;
        const parsed = await mediaService.parseMultipartRequest(req);
        const savedFiles = mediaService.saveUploadedFiles(parsed.files, parsed.fields);
        const uploadFolder = savedFiles[0] ? (savedFiles[0].folder || 'images/news') : 'images/news';
        return sendJson(res, 201, {
          ok: true,
          file: savedFiles[0] || null,
          files: savedFiles,
          uploadDir: 'uploads/media/' + uploadFolder + '/'
        });
      }

      if (pathname === '/api/admin/media' && method === 'GET') {
        if (!checkAdminAuth(req, res)) return;
        return sendJson(res, 200, { ok: true, items: mediaService.listMedia(), limits: mediaService.SIZE_LIMITS });
      }

      if (pathname === '/api/public/media' && method === 'GET') {
        return sendJson(res, 200, { ok: true, items: mediaService.listPublicMedia() });
      }

      if (pathname === '/api/admin/images' && method === 'GET') {
        if (!checkAdminAuth(req, res)) return;
        return sendJson(res, 200, { ok: true, images: mediaService.listMedia() });
      }

      const mediaReplaceMatch = pathname.match(/^\/api\/admin\/media\/([A-Za-z0-9_-]+)\/replace$/);
      if (mediaReplaceMatch && method === 'POST') {
        if (!checkAdminAuth(req, res)) return;
        const parsed = await mediaService.parseMultipartRequest(req);
        const updated = mediaService.replaceMediaFile(mediaReplaceMatch[1], parsed.files && parsed.files[0]);
        return sendJson(res, 200, { ok: true, item: updated });
      }

      const mediaThumbMatch = pathname.match(/^\/api\/admin\/media\/([A-Za-z0-9_-]+)\/thumbnail$/);
      if (mediaThumbMatch && method === 'POST') {
        if (!checkAdminAuth(req, res)) return;
        const parsed = await mediaService.parseMultipartRequest(req);
        const updated = mediaService.saveThumbnailForMedia(mediaThumbMatch[1], parsed.files && parsed.files[0]);
        return sendJson(res, 200, { ok: true, item: updated });
      }

      const mediaItemMatch = pathname.match(/^\/api\/admin\/media\/([A-Za-z0-9_-]+)$/);
      if (mediaItemMatch && method === 'PATCH') {
        if (!checkAdminAuth(req, res)) return;
        const body = await readJsonBody(req);
        const updated = mediaService.updateMediaMeta(mediaItemMatch[1], body || {});
        return sendJson(res, 200, { ok: true, item: updated });
      }

      if (mediaItemMatch && method === 'DELETE') {
        if (!checkAdminAuth(req, res)) return;
        const removed = mediaService.deleteMedia(mediaItemMatch[1]);
        return sendJson(res, 200, { ok: true, removed });
      }

      const imageFilenameMatch = pathname.match(/^\/api\/admin\/images\/([^/?]+)$/);
      if (imageFilenameMatch && method === 'DELETE') {
        if (!checkAdminAuth(req, res)) return;
        const filename = decodeURIComponent(imageFilenameMatch[1]);
        const removed = mediaService.deleteMediaByFilename(filename);
        return sendJson(res, 200, { ok: true, removed });
      }

      // ---------------------- LIVE SITE DATA SNAPSHOT (FOR GIT / VERCEL SYNC) ----------------------
      const LIVE_DATA_PATH = path.join(PROJECT_ROOT, 'data', 'casic-live-data.json');
      const sanitizeSnapshotForGit = (obj) => {
        const raw = JSON.stringify(obj, null, 2);
        return raw.replace(/\b[a-f0-9]{32}-(\d{8}-[a-f0-9]{8})\b/gi, 'partner-logo-$1');
      };
      if (pathname === '/api/admin/site-data' && method === 'GET') {
        if (!fs.existsSync(LIVE_DATA_PATH)) {
          return sendJson(res, 404, { ok: false, error: 'Chưa có tệp dữ liệu đồng bộ data/casic-live-data.json.' });
        }
        try {
          const raw = fs.readFileSync(LIVE_DATA_PATH, 'utf8');
          return sendJson(res, 200, { ok: true, data: JSON.parse(raw) });
        } catch (err) {
          return sendJson(res, 500, { ok: false, error: 'Không đọc được tệp dữ liệu đồng bộ.' });
        }
      }

      if (pathname === '/api/admin/site-data' && method === 'POST') {
        if (!checkAdminAuth(req, res)) return;
        const body = await readJsonBody(req, 30 * 1024 * 1024);
        const payload = (body && body.data && typeof body.data === 'object') ? body.data : body;
        if (!payload || typeof payload !== 'object' || !Array.isArray(payload.partners)) {
          return sendJson(res, 400, { ok: false, error: 'Dữ liệu đồng bộ không hợp lệ.' });
        }
        payload.isDemoDataset = false;
        payload.snapshotUpdatedAt = new Date().toISOString();
        payload.lastSyncedAt = payload.snapshotUpdatedAt;
        fs.mkdirSync(path.dirname(LIVE_DATA_PATH), { recursive: true });
        const tmpPath = LIVE_DATA_PATH + '.tmp';
        fs.writeFileSync(tmpPath, sanitizeSnapshotForGit(payload), 'utf8');
        fs.renameSync(tmpPath, LIVE_DATA_PATH);
        return sendJson(res, 200, {
          ok: true,
          path: 'data/casic-live-data.json',
          snapshotUpdatedAt: payload.snapshotUpdatedAt,
          counts: {
            partners: (payload.partners || []).length,
            articles: (payload.articles || []).length,
            events: (payload.events || []).length,
            notifications: (payload.notifications || []).length,
            rooms: (payload.rooms || []).length
          }
        });
      }

      if (pathname === '/api/admin/publish-git' && method === 'POST') {
        if (!checkAdminAuth(req, res)) return;
        const body = await readJsonBody(req, 30 * 1024 * 1024);
        const payload = (body && body.data && typeof body.data === 'object') ? body.data : body;
        if (!payload || typeof payload !== 'object' || !Array.isArray(payload.partners)) {
          return sendJson(res, 400, { ok: false, error: 'Dữ liệu đồng bộ không hợp lệ.' });
        }
        payload.isDemoDataset = false;
        payload.snapshotUpdatedAt = new Date().toISOString();
        payload.lastSyncedAt = payload.snapshotUpdatedAt;
        fs.mkdirSync(path.dirname(LIVE_DATA_PATH), { recursive: true });
        const tmpPath = LIVE_DATA_PATH + '.tmp';
        fs.writeFileSync(tmpPath, sanitizeSnapshotForGit(payload), 'utf8');
        fs.renameSync(tmpPath, LIVE_DATA_PATH);

        const runGit = (args) => new Promise((resolve) => {
          execFile('git', args, { cwd: PROJECT_ROOT, windowsHide: true, timeout: 45000 }, (err, stdout, stderr) => {
            resolve({ ok: !err, stdout: String(stdout || '').trim(), stderr: String(stderr || '').trim() });
          });
        });

        await runGit(['add', 'data/casic-live-data.json', 'uploads', 'server/data/media-manifest.json']);
        const commitRes = await runGit(['commit', '-m', 'Dong bo du lieu quan tri CASIC (' + payload.snapshotUpdatedAt.slice(0, 16) + ')']);
        const pushRes = await runGit(['push', 'origin', 'main']);

        if (!pushRes.ok) {
          return sendJson(res, 200, {
            ok: true,
            savedLocal: true,
            pushed: false,
            snapshotUpdatedAt: payload.snapshotUpdatedAt,
            message: 'Đã lưu vào data/casic-live-data.json nhưng chưa đẩy được lên GitHub: ' + (pushRes.stderr || 'kiểm tra mạng/Git')
          });
        }
        return sendJson(res, 200, {
          ok: true,
          savedLocal: true,
          pushed: true,
          committed: commitRes.ok,
          snapshotUpdatedAt: payload.snapshotUpdatedAt,
          message: 'Đã đồng bộ dữ liệu lên GitHub & Vercel thành công! Website sẽ tự cập nhật sau ~20 giây.'
        });
      }

      // Unknown API route
      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { ok: false, error: 'API endpoint không tồn tại.' });
      }

      // ---------------------- CLEAN SEO ROUTES FOR NEWS & EVENTS ----------------------
      if ((pathname === '/tin-tuc' || pathname === '/tin-tuc/') && method === 'GET') {
        return serveTemplatedHtml(res, 'tin-tuc.html', { baseHref: '/', dataRoot: '/' });
      }

      const cleanSuccessMatch = pathname.match(/^\/su-kien\/([a-z0-9-]+)\/dang-ky\/thanh-cong\/([A-Za-z0-9-]+)\/?$/i);
      if (cleanSuccessMatch && method === 'GET') {
        const found = store.getPortalTicketByCode(cleanSuccessMatch[2]);
        const evTitle = found ? found.event.short_title || found.event.title : 'Sự kiện CASIC';
        return serveTemplatedHtml(res, 'dang-ky-thanh-cong.html', {
          baseHref: '/',
          dataRoot: '/',
          title: `Đăng ký thành công (${cleanSuccessMatch[2]}) — ${evTitle} | CASIC.VN`,
          description: `Vé điện tử và mã QR check-in tham dự ${evTitle} tại Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC).`
        });
      }

      const cleanEventMatch = pathname.match(/^\/su-kien\/([a-z0-9-]+)\/?$/i);
      if (cleanEventMatch && method === 'GET') {
        const found = store.getPortalEventBySlug(cleanEventMatch[1]);
        const ev = found ? found.event : null;
        return serveTemplatedHtml(res, 'su-kien.html', {
          baseHref: '/',
          dataRoot: '/',
          title: ev ? `${ev.title} — Sự kiện CASIC.VN` : 'Chi tiết sự kiện — CASIC.VN',
          description: ev ? ev.summary : 'Thông tin chi tiết và đăng ký tham dự sự kiện tại CASIC TP. Cần Thơ.',
          image: ev && ev.cover_image ? ev.cover_image : 'image/news/articles/f1.png'
        });
      }

      // Serve uploaded media files with HTTP Range (206 Partial Content) for HTML5 Video & Audio seeking
      if (pathname.startsWith('/uploads/') && (method === 'GET' || method === 'HEAD')) {
        const diskFile = mediaService.resolveDiskPath(decodeURIComponent(pathname.replace(/^\/+/, '')));
        if (!diskFile) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
          res.end('404 Not Found');
          return;
        }
        const ext = path.extname(diskFile).toLowerCase();
        const stat = fs.statSync(diskFile);
        const total = stat.size;
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        const rangeHeader = req.headers.range;

        if (rangeHeader && /^bytes=\d*-\d*$/i.test(rangeHeader)) {
          const parts = rangeHeader.replace(/bytes=/i, '').split('-');
          const start = parts[0] ? parseInt(parts[0], 10) : 0;
          const end = parts[1] ? Math.min(parseInt(parts[1], 10), total - 1) : total - 1;
          if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
            res.writeHead(416, { 'Content-Range': `bytes */${total}`, 'Access-Control-Allow-Origin': '*' });
            res.end();
            return;
          }
          const chunkSize = (end - start) + 1;
          res.writeHead(206, {
            'Content-Range': `bytes ${start}-${end}/${total}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunkSize,
            'Content-Type': contentType,
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'public, max-age=3600'
          });
          if (method === 'HEAD') { res.end(); return; }
          fs.createReadStream(diskFile, { start, end }).pipe(res);
          return;
        }

        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Length': total,
          'Accept-Ranges': 'bytes',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=3600'
        });
        if (method === 'HEAD') { res.end(); return; }
        fs.createReadStream(diskFile).pipe(res);
        return;
      }

      // Static Website Files
      serveStatic(req, res, pathname);
    } catch (err) {
      console.error('[CASIC Server Error]', err);
      sendJson(res, err.statusCode || 500, { ok: false, error: err.message || 'Lỗi xử lý máy chủ nội bộ.' });
    }
  });

  // Periodic 24-hour reminder background scheduler (every 5 minutes)
  let reminderTimer = null;
  if (options.enableReminderInterval !== false) {
    reminderTimer = setInterval(() => {
      runReminderCycle(store).catch((e) => console.error('[CASIC Reminder]', e.message));
    }, 5 * 60 * 1000);
    if (reminderTimer.unref) reminderTimer.unref();
  }

  return { server, store, stop: () => { if (reminderTimer) clearInterval(reminderTimer); server.close(); } };
}

if (require.main === module) {
  const PORT = parseInt(process.env.PORT || '3000', 10) || 3000;
  const app = createAppServer();
  app.server.listen(PORT, '127.0.0.1', () => {
    const smtp = mailer.getSmtpConfig();
    console.log(`[CASIC Booking Server] Đang chạy tại http://127.0.0.1:${PORT}`);
    console.log(`[CASIC Booking Server] SQLite Database: ${app.store.dbPath}`);
    console.log(`[CASIC Booking Server] Trang Đặt lịch: http://127.0.0.1:${PORT}/dat-lich.html`);
    console.log(`[CASIC Booking Server] Trang Quản trị: http://127.0.0.1:${PORT}/quan-tri-lich-hen.html`);
    if (!smtp.configured) {
      console.warn(`[CASIC SMTP] CHƯA CẤU HÌNH (${smtp.missing.join(', ')}). Xem .env.example để cấu hình gửi email thực tế.`);
    } else {
      console.log(`[CASIC SMTP] Sẵn sàng gửi email qua ${smtp.host}:${smtp.port} -> CASIC: ${smtp.casicEmail}`);
    }
  });
}

module.exports = { createAppServer };
