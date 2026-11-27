/* ==========================================================================
   CASIC.VN — Real RFC 5321 / MIME SMTP Email Engine (server/mailer.js)
   - Reads strictly from environment variables (NEVER hardcodes secrets):
     SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, CASIC_NOTIFICATION_EMAIL
   - Supports SMTPS (port 465), STARTTLS (port 587), and Plain local SMTP
   - Sends real UTF-8 HTML + Plain-Text emails with optional file attachments
   - HONEST REPORTING: If SMTP is not configured, returns NOT_CONFIGURED
     with clear setup guide (NEVER fakes email success!)
   ========================================================================== */

'use strict';

const fs = require('fs');
const net = require('net');
const tls = require('tls');
const path = require('path');
const crypto = require('crypto');

function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || '').trim();
  const port = parseInt(process.env.SMTP_PORT || '587', 10) || 587;
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const mailFrom = (process.env.MAIL_FROM || user || 'CASIC TP. Cần Thơ <casic@cantho.gov.vn>').trim();
  const casicEmail = (process.env.CASIC_NOTIFICATION_EMAIL || '').trim();
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const allowAnonymous = process.env.SMTP_ALLOW_ANONYMOUS === 'true';

  const missing = [];
  if (!host) missing.push('SMTP_HOST');
  if (!allowAnonymous) {
    if (!user) missing.push('SMTP_USER');
    if (!pass) missing.push('SMTP_PASS');
  }
  if (!casicEmail) missing.push('CASIC_NOTIFICATION_EMAIL');

  return {
    host,
    port,
    user,
    pass,
    mailFrom,
    casicEmail,
    secure,
    allowAnonymous,
    configured: missing.length === 0,
    missing,
    setupGuide:
      'Tạo file ".env" ở thư mục gốc dự án (dựa theo ".env.example") và điền SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, CASIC_NOTIFICATION_EMAIL rồi khởi động lại server (npm start).'
  };
}

function encodeHeaderUtf8(str) {
  const s = String(str || '');
  if (/^[\x20-\x7E]*$/.test(s)) return s;
  return '=?UTF-8?B?' + Buffer.from(s, 'utf8').toString('base64') + '?=';
}

function extractAddress(addr) {
  const m = String(addr || '').match(/<([^>]+)>/);
  return (m ? m[1] : String(addr || '')).trim();
}

function chunkBase64(b64) {
  return b64.replace(/.{1,76}/g, '$&\r\n').trim();
}

function buildMimeMessage({ from, to, subject, text, html, attachment }) {
  const altBoundary = '----CASIC_ALT_' + crypto.randomBytes(8).toString('hex');
  const mixedBoundary = '----CASIC_MIX_' + crypto.randomBytes(8).toString('hex');
  const msgId = `<${crypto.randomBytes(10).toString('hex')}@casic.vn>`;
  const dateHeader = new Date().toUTCString();

  const headers = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${encodeHeaderUtf8(subject)}`,
    `Date: ${dateHeader}`,
    `Message-ID: ${msgId}`,
    'MIME-Version: 1.0'
  ];

  const altPart = [
    `Content-Type: multipart/alternative; boundary="${altBoundary}"`,
    '',
    `--${altBoundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    chunkBase64(Buffer.from(text || '', 'utf8').toString('base64')),
    `--${altBoundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    chunkBase64(Buffer.from(html || '', 'utf8').toString('base64')),
    `--${altBoundary}--`
  ].join('\r\n');

  if (attachment && attachment.path && fs.existsSync(attachment.path)) {
    const fileBuf = fs.readFileSync(attachment.path);
    const filename = attachment.filename || path.basename(attachment.path);
    const safeName = encodeHeaderUtf8(filename);
    headers.push(`Content-Type: multipart/mixed; boundary="${mixedBoundary}"`);
    return [
      headers.join('\r\n'),
      '',
      `--${mixedBoundary}`,
      altPart,
      `--${mixedBoundary}`,
      `Content-Type: application/octet-stream; name="${safeName}"`,
      `Content-Disposition: attachment; filename="${safeName}"`,
      'Content-Transfer-Encoding: base64',
      '',
      chunkBase64(fileBuf.toString('base64')),
      `--${mixedBoundary}--`,
      ''
    ].join('\r\n');
  }

  return headers.join('\r\n') + '\r\n' + altPart + '\r\n';
}

function sendViaSmtp({ to, subject, text, html, attachment }) {
  const cfg = getSmtpConfig();
  if (!cfg.configured) {
    return Promise.resolve({
      ok: false,
      status: 'NOT_CONFIGURED',
      configured: false,
      error: `SMTP chưa được cấu hình (thiếu: ${cfg.missing.join(', ')}).`,
      setupGuide: cfg.setupGuide,
      smtpResponse: ''
    });
  }

  return new Promise((resolve) => {
    let socket = null;
    let buffer = '';
    let settled = false;
    let currentWaiter = null;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      try { if (socket) socket.end(); } catch {}
      resolve(result);
    };

    const readResponse = () =>
      new Promise((res, rej) => {
        currentWaiter = { res, rej };
        drainBuffer();
      });

    const drainBuffer = () => {
      if (!currentWaiter) return;
      const lines = buffer.split(/\r?\n/);
      // Check if we have a complete SMTP reply (final line has space after 3-digit code)
      let completeIdx = -1;
      for (let i = 0; i < lines.length - 1; i++) {
        if (/^\d{3} /.test(lines[i])) {
          completeIdx = i;
          break;
        }
      }
      if (completeIdx !== -1) {
        const replyLines = lines.slice(0, completeIdx + 1);
        buffer = lines.slice(completeIdx + 1).join('\r\n');
        const code = parseInt(replyLines[0].slice(0, 3), 10);
        const w = currentWaiter;
        currentWaiter = null;
        w.res({ code, raw: replyLines.join('\n') });
      }
    };

    const attachSocketHandlers = (sock) => {
      sock.setTimeout(15000);
      sock.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        drainBuffer();
      });
      sock.on('timeout', () => finish({ ok: false, status: 'FAILED', configured: true, error: 'SMTP timeout (15s)', smtpResponse: '' }));
      sock.on('error', (err) => finish({ ok: false, status: 'FAILED', configured: true, error: err.message || 'SMTP socket error', smtpResponse: '' }));
    };

    const sendCmd = async (cmd, expectedCodes) => {
      socket.write(cmd + '\r\n');
      const rep = await readResponse();
      if (!expectedCodes.includes(rep.code)) {
        throw new Error(`SMTP lệnh "${cmd.split(' ')[0]}" bị từ chối (${rep.code}): ${rep.raw}`);
      }
      return rep;
    };

    const runSession = async () => {
      try {
        const greet = await readResponse();
        if (greet.code !== 220) throw new Error(`SMTP greeting lỗi (${greet.code}): ${greet.raw}`);

        let ehlo = await sendCmd('EHLO casic.vn', [250]);

        // Upgrade to STARTTLS if supported and not already TLS
        if (!cfg.secure && /STARTTLS/i.test(ehlo.raw)) {
          await sendCmd('STARTTLS', [220]);
          const plainSock = socket;
          plainSock.removeAllListeners('data');
          plainSock.removeAllListeners('timeout');
          plainSock.removeAllListeners('error');
          socket = tls.connect({
            socket: plainSock,
            servername: cfg.host,
            rejectUnauthorized: process.env.SMTP_REJECT_UNAUTHORIZED !== 'false'
          });
          await new Promise((res, rej) => {
            socket.once('secureConnect', res);
            socket.once('error', rej);
          });
          attachSocketHandlers(socket);
          ehlo = await sendCmd('EHLO casic.vn', [250]);
        }

        // Authenticate if credentials supplied
        if (cfg.user && cfg.pass) {
          if (/AUTH[^\n]*PLAIN/i.test(ehlo.raw)) {
            const token = Buffer.from(`\u0000${cfg.user}\u0000${cfg.pass}`, 'utf8').toString('base64');
            await sendCmd(`AUTH PLAIN ${token}`, [235]);
          } else {
            await sendCmd('AUTH LOGIN', [334]);
            await sendCmd(Buffer.from(cfg.user, 'utf8').toString('base64'), [334]);
            await sendCmd(Buffer.from(cfg.pass, 'utf8').toString('base64'), [235]);
          }
        }

        const fromAddr = extractAddress(cfg.mailFrom);
        const toAddr = extractAddress(to);
        await sendCmd(`MAIL FROM:<${fromAddr}>`, [250]);
        await sendCmd(`RCPT TO:<${toAddr}>`, [250, 251]);
        await sendCmd('DATA', [354]);

        const mime = buildMimeMessage({ from: cfg.mailFrom, to, subject, text, html, attachment });
        // Dot-stuff lines beginning with "." per RFC 5321 Section 4.5.2
        const stuffed = mime.replace(/^\./gm, '..');
        socket.write(stuffed + '\r\n.\r\n');
        const dataRep = await readResponse();
        if (dataRep.code !== 250) {
          throw new Error(`SMTP DATA bị từ chối (${dataRep.code}): ${dataRep.raw}`);
        }

        try { await sendCmd('QUIT', [221]); } catch {}
        finish({ ok: true, status: 'SENT', configured: true, error: '', smtpResponse: dataRep.raw });
      } catch (err) {
        finish({ ok: false, status: 'FAILED', configured: true, error: err.message || 'SMTP failure', smtpResponse: '' });
      }
    };

    if (cfg.secure) {
      socket = tls.connect({
        host: cfg.host,
        port: cfg.port,
        servername: cfg.host,
        rejectUnauthorized: process.env.SMTP_REJECT_UNAUTHORIZED !== 'false'
      }, runSession);
    } else {
      socket = net.createConnection({ host: cfg.host, port: cfg.port }, runSession);
    }
    attachSocketHandlers(socket);
  });
}

/* ==========================================================================
   5 OFFICIAL CASIC EMAIL TEMPLATES (HTML + Plain Text)
   ========================================================================== */
function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function fmtDateVN(isoDate) {
  const m = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : isoDate;
}

function modeLabel(mode) {
  return mode === 'ONLINE' ? 'Làm việc trực tuyến (Online Meeting)' : 'Làm việc trực tiếp tại cơ sở';
}

function wrapEmailHtml(title, badge, bodyRowsHtml, footerNote) {
  return `<!DOCTYPE html><html lang="vi"><body style="margin:0;padding:0;background:#F4F7FB;font-family:Arial,Helvetica,sans-serif;color:#1E293B;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:28px 14px;">
    <tr><td align="center">
      <table width="620" cellpadding="0" cellspacing="0" style="max-width:620px;width:100%;background:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid #DDE5F0;">
        <tr>
          <td style="background:#0B2A4A;padding:22px 28px;border-bottom:4px solid #F2A938;">
            <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;color:#F4D98B;text-transform:uppercase;">${esc(badge)}</div>
            <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;color:#FFFFFF;">${esc(title)}</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:24px 28px;font-size:14px;line-height:1.65;color:#334155;">
            ${bodyRowsHtml}
          </td>
        </tr>
        <tr>
          <td style="background:#F8FAFC;padding:18px 28px;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;line-height:1.6;">
            ${footerNote || '<strong>Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)</strong><br>Trụ sở chính: 118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ • Hotline: 02923 824 031 • Email: casic@cantho.gov.vn'}
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

function infoTableHtml(rows) {
  return `<table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;margin:16px 0;background:#FAFBFD;border:1px solid #E2E8F0;border-radius:10px;">
    ${rows
      .map(
        ([k, v]) =>
          `<tr><td width="38%" style="border-bottom:1px solid #EDF2F7;font-weight:700;color:#0B2A4A;vertical-align:top;">${esc(k)}</td><td style="border-bottom:1px solid #EDF2F7;color:#334155;">${esc(v)}</td></tr>`
      )
      .join('')}
  </table>`;
}

async function sendEmail1ToCasic(appt) {
  const cfg = getSmtpConfig();
  const subject = `[CASIC] Có yêu cầu đặt lịch làm việc mới - ${appt.appointment_code}`;
  const timeStr = `${appt.start_time} – ${appt.end_time}, ngày ${fmtDateVN(appt.appointment_date)}`;
  const rows = [
    ['Mã lịch hẹn', appt.appointment_code],
    ['Họ tên khách hàng', appt.customer_name],
    ['Email', appt.customer_email],
    ['Số điện thoại', appt.customer_phone],
    ['Công ty / Tổ chức', appt.organization || '(Không cung cấp)'],
    ['Chức vụ', appt.job_title || '(Không cung cấp)'],
    ['Dịch vụ cần tư vấn', appt.service_name],
    ['Cơ sở làm việc', `${appt.location_name} — ${appt.location_address}`],
    ['Hình thức làm việc', modeLabel(appt.meeting_mode)],
    ['Ngày và giờ', timeStr],
    ['Số lượng người tham dự', String(appt.attendees_count || 1)],
    ['Nội dung yêu cầu', appt.topic_content],
    ['Tài liệu đính kèm', appt.attachment_name || 'Không có']
  ];
  const html = wrapEmailHtml(
    `Yêu cầu đặt lịch mới: ${appt.appointment_code}`,
    'CASIC APPOINTMENT NOTIFICATION',
    `<p style="margin-top:0;">Hệ thống Đặt lịch làm việc CASIC vừa tiếp nhận một yêu cầu mới ở trạng thái <strong>CHỜ XÁC NHẬN (PENDING)</strong>:</p>${infoTableHtml(rows)}<p>Vui lòng truy cập trang Quản trị lịch hẹn để kiểm tra khung giờ, phân công cán bộ và xác nhận lịch với khách hàng.</p>`
  );
  const text = `CASIC - Yêu cầu đặt lịch mới ${appt.appointment_code}\n` + rows.map(([k, v]) => `- ${k}: ${v}`).join('\n');
  const attachment = appt.attachment_path ? { path: appt.attachment_path, filename: appt.attachment_name } : null;
  const res = await sendViaSmtp({ to: cfg.casicEmail, subject, text, html, attachment });
  return Object.assign(res, { recipient: cfg.casicEmail, subject, preview: text });
}

async function sendEmail2ToCustomerReceived(appt) {
  const subject = '[CASIC] Đã tiếp nhận yêu cầu đặt lịch làm việc của Quý khách';
  const timeStr = `${appt.start_time} – ${appt.end_time}, ngày ${fmtDateVN(appt.appointment_date)}`;
  const rows = [
    ['Mã lịch hẹn', appt.appointment_code],
    ['Dịch vụ đã đăng ký', appt.service_name],
    ['Ngày và giờ yêu cầu', timeStr],
    ['Hình thức làm việc', modeLabel(appt.meeting_mode)],
    ['Cơ sở dự kiến', `${appt.location_name} (${appt.location_address})`],
    ['Trạng thái hiện tại', 'CHỜ XÁC NHẬN (PENDING)']
  ];
  const html = wrapEmailHtml(
    'Đã tiếp nhận yêu cầu đặt lịch làm việc',
    'CASIC TP. CẦN THƠ',
    `<p style="margin-top:0;">Kính chào Quý khách <strong>${esc(appt.customer_name)}</strong>,</p>
     <p>Cảm ơn Quý khách đã gửi yêu cầu đặt lịch làm việc cùng <strong>Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)</strong>. Yêu cầu của Quý khách đã được hệ thống ghi nhận thành công và hiện đang trong trạng thái <strong>chờ xác nhận</strong>.</p>
     ${infoTableHtml(rows)}
     <p>Cán bộ phụ trách của CASIC sẽ rà soát lịch công tác và gửi email xác nhận chính thức tới Quý khách trong thời gian sớm nhất. Quý khách có thể dùng mã <strong>${esc(appt.appointment_code)}</strong> để tra cứu trạng thái lịch hẹn trực tiếp trên cổng thông tin CASIC.VN.</p>`
  );
  const text =
    `Kính chào ${appt.customer_name},\nCảm ơn Quý khách đã đặt lịch làm việc cùng CASIC.\n` +
    rows.map(([k, v]) => `- ${k}: ${v}`).join('\n') +
    '\nLịch hẹn đang chờ xác nhận. Hotline CASIC: 02923 824 031.';
  const res = await sendViaSmtp({ to: appt.customer_email, subject, text, html });
  return Object.assign(res, { recipient: appt.customer_email, subject, preview: text });
}

async function sendEmail3OfficialConfirmed(appt) {
  const subject = '[CASIC] Lịch làm việc của Quý khách đã được xác nhận';
  const timeStr = `${appt.start_time} – ${appt.end_time}, ngày ${fmtDateVN(appt.appointment_date)}`;
  const venueLabel =
    appt.meeting_mode === 'ONLINE'
      ? appt.meeting_link || 'Thông tin họp trực tuyến sẽ được chuyên viên gửi trực tiếp qua kênh liên hệ'
      : `${appt.location_name} — ${appt.location_address}`;

  const rows = [
    ['Mã lịch hẹn', appt.appointment_code],
    ['Khách hàng', appt.customer_name],
    ['Dịch vụ', appt.service_name],
    ['Ngày và giờ chính thức', timeStr],
    ['Hình thức làm việc', modeLabel(appt.meeting_mode)],
    [appt.meeting_mode === 'ONLINE' ? 'Thông tin họp trực tuyến' : 'Địa chỉ cơ sở', venueLabel],
    ['Nhân viên phụ trách', `${appt.staff_name} (${appt.staff_role})`],
    ['Hướng dẫn tham dự', appt.meeting_instructions || (appt.meeting_mode === 'ONLINE' ? 'Vui lòng tham gia phòng họp trực tuyến trước 05 phút để kiểm tra kết nối.' : 'Vui lòng đến trước 10 phút và xuất trình mã lịch hẹn tại quầy tiếp đón CASIC.')]
  ];
  const html = wrapEmailHtml(
    'Lịch làm việc đã được xác nhận chính thức',
    'CASIC • XÁC NHẬN LỊCH HẸN',
    `<p style="margin-top:0;">Kính chào Quý khách <strong>${esc(appt.customer_name)}</strong>,</p>
     <p>CASIC trân trọng thông báo lịch làm việc của Quý khách đã được <strong>XÁC NHẬN CHÍNH THỨC</strong> với thông tin chi tiết như sau:</p>
     ${infoTableHtml(rows)}
     <p>Nếu cần điều chỉnh thời gian, Quý khách vui lòng phản hồi sớm qua Hotline <strong>02923 824 031</strong> hoặc tra cứu mã lịch trên website CASIC.VN.</p>`
  );
  const text =
    `Kính chào ${appt.customer_name},\nLịch làm việc của Quý khách đã được CASIC xác nhận chính thức:\n` +
    rows.map(([k, v]) => `- ${k}: ${v}`).join('\n');
  const res = await sendViaSmtp({ to: appt.customer_email, subject, text, html });
  return Object.assign(res, { recipient: appt.customer_email, subject, preview: text });
}

async function sendEmail4StatusChange(appt, actionType) {
  let subject = `[CASIC] Cập nhật trạng thái lịch làm việc - ${appt.appointment_code}`;
  let heading = 'Thông báo cập nhật lịch hẹn';
  let intro = '';
  const rows = [
    ['Mã lịch hẹn', appt.appointment_code],
    ['Dịch vụ', appt.service_name],
    ['Thời gian đã đăng ký', `${appt.start_time} – ${appt.end_time}, ngày ${fmtDateVN(appt.appointment_date)}`]
  ];

  if (actionType === 'RESCHEDULE') {
    subject = `[CASIC] Đề xuất điều chỉnh lịch làm việc - ${appt.appointment_code}`;
    heading = 'Đề xuất điều chỉnh thời gian làm việc';
    intro = 'Do điều kiện lịch công tác chuyên môn, CASIC kính đề xuất điều chỉnh thời gian buổi làm việc sang khung giờ thay thế dưới đây:';
    if (appt.proposed_date && appt.proposed_start_time) {
      rows.push(['Thời gian đề xuất mới', `${appt.proposed_start_time}${appt.proposed_end_time ? ' – ' + appt.proposed_end_time : ''}, ngày ${fmtDateVN(appt.proposed_date)}`]);
    }
    rows.push(['Lý do / Ghi chú', appt.decision_reason || 'Điều phối lại lịch chuyên gia phụ trách.']);
  } else if (actionType === 'REJECT') {
    subject = `[CASIC] Thông báo từ chối yêu cầu đặt lịch - ${appt.appointment_code}`;
    heading = 'Thông báo chưa thể bố trí lịch làm việc';
    intro = 'CASIC rất tiếc chưa thể xác nhận yêu cầu đặt lịch làm việc của Quý khách vào khung giờ đã chọn.';
    rows.push(['Lý do', appt.decision_reason || 'Khung giờ đăng ký trùng lịch công tác đột xuất. Quý khách vui lòng chọn khung giờ khác.']);
  } else {
    subject = `[CASIC] Xác nhận hủy lịch làm việc - ${appt.appointment_code}`;
    heading = 'Xác nhận hủy lịch làm việc';
    intro = 'Hệ thống CASIC xác nhận lịch làm việc dưới đây đã được chuyển sang trạng thái ĐÃ HỦY.';
    if (appt.decision_reason) rows.push(['Lý do hủy', appt.decision_reason]);
  }

  const html = wrapEmailHtml(
    heading,
    'CASIC • CẬP NHẬT LỊCH LÀM VIỆC',
    `<p style="margin-top:0;">Kính chào Quý khách <strong>${esc(appt.customer_name)}</strong>,</p><p>${esc(intro)}</p>${infoTableHtml(rows)}<p>Quý khách có thể đặt lịch mới bất cứ lúc nào trên website CASIC.VN hoặc liên hệ Hotline <strong>02923 824 031</strong>.</p>`
  );
  const text = `Kính chào ${appt.customer_name},\n${intro}\n` + rows.map(([k, v]) => `- ${k}: ${v}`).join('\n');
  const res = await sendViaSmtp({ to: appt.customer_email, subject, text, html });
  return Object.assign(res, { recipient: appt.customer_email, subject, preview: text });
}

async function sendEmail5Reminder24h(appt) {
  const subject = `[CASIC] Nhắc lịch làm việc sắp diễn ra - ${appt.appointment_code}`;
  const timeStr = `${appt.start_time} – ${appt.end_time}, ngày ${fmtDateVN(appt.appointment_date)}`;
  const venue = appt.meeting_mode === 'ONLINE'
    ? appt.meeting_link || 'Họp trực tuyến theo thông tin đã xác nhận'
    : `${appt.location_name} — ${appt.location_address}`;
  const rows = [
    ['Mã lịch hẹn', appt.appointment_code],
    ['Dịch vụ', appt.service_name],
    ['Thời gian chính thức', timeStr],
    ['Hình thức', modeLabel(appt.meeting_mode)],
    ['Địa điểm / Liên kết', venue],
    ['Nhân viên phụ trách', `${appt.staff_name} (${appt.staff_role})`]
  ];
  const html = wrapEmailHtml(
    'Nhắc lịch làm việc trong 24 giờ tới',
    'CASIC • NHẮC LỊCH TỰ ĐỘNG',
    `<p style="margin-top:0;">Kính chào Quý khách <strong>${esc(appt.customer_name)}</strong>,</p>
     <p>CASIC trân trọng nhắc lịch buổi làm việc đã được xác nhận của Quý khách sẽ diễn ra trong vòng <strong>24 giờ tới</strong>:</p>
     ${infoTableHtml(rows)}
     <p>Rất hân hạnh được đón tiếp và đồng hành cùng Quý khách!</p>`
  );
  const text = `Kính chào ${appt.customer_name},\nNhắc lịch làm việc tại CASIC trong 24 giờ tới:\n` + rows.map(([k, v]) => `- ${k}: ${v}`).join('\n');
  const res = await sendViaSmtp({ to: appt.customer_email, subject, text, html });
  return Object.assign(res, { recipient: appt.customer_email, subject, preview: text });
}

async function sendEventRegistrationToCasic(reg) {
  const cfg = getSmtpConfig();
  const subject = `[CASIC] Đăng ký tham dự sự kiện mới - ${reg.registration_code}`;
  const rows = [
    ['Mã giữ chỗ', reg.registration_code],
    ['Sự kiện', reg.event_title],
    ['Thời gian', reg.event_time || 'Theo thông báo sự kiện'],
    ['Địa điểm', reg.event_location || 'TP. Cần Thơ'],
    ['Họ và tên', reg.full_name],
    ['Giới tính', reg.gender],
    ['Số điện thoại', reg.phone],
    ['Email', reg.email],
    ['Đối tượng tham gia', reg.participant_type],
    ['Đơn vị', reg.organization]
  ];
  const html = wrapEmailHtml(
    'Có đăng ký tham dự sự kiện mới',
    'CASIC • ĐĂNG KÝ SỰ KIỆN',
    `<p style="margin-top:0;">Hệ thống vừa ghi nhận một đăng ký giữ chỗ tham dự sự kiện từ website CASIC.VN:</p>${infoTableHtml(rows)}`
  );
  const text = `Đăng ký tham dự sự kiện mới (${reg.registration_code}):\n` + rows.map(([k, v]) => `- ${k}: ${v}`).join('\n');
  const recipient = cfg.casicEmail || 'casic@cantho.gov.vn';
  const res = await sendViaSmtp({ to: recipient, subject, text, html });
  return Object.assign(res, { recipient, subject, preview: text });
}

async function sendEventRegistrationToAttendee(reg) {
  const subject = `[CASIC] Xác nhận giữ chỗ tham dự sự kiện - ${reg.registration_code}`;
  const rows = [
    ['Mã giữ chỗ', reg.registration_code],
    ['Sự kiện', reg.event_title],
    ['Thời gian', reg.event_time || 'Theo thông báo ban tổ chức'],
    ['Địa điểm', reg.event_location || 'TP. Cần Thơ'],
    ['Đơn vị tổ chức', reg.event_organizer || 'Sở KH&CN TP. Cần Thơ • CASIC'],
    ['Người tham dự', `${reg.full_name} (${reg.gender})`],
    ['Đối tượng', reg.participant_type],
    ['Đơn vị công tác', reg.organization]
  ];
  const html = wrapEmailHtml(
    'Đã tiếp nhận đăng ký giữ chỗ sự kiện',
    'CASIC • XÁC NHẬN THAM DỰ',
    `<p style="margin-top:0;">Kính chào <strong>${esc(reg.full_name)}</strong>,</p>
     <p>Ban tổ chức CASIC đã tiếp nhận thông tin đăng ký giữ chỗ tham dự sự kiện của bạn. Chi tiết đăng ký:</p>
     ${infoTableHtml(rows)}
     <p>Ban tổ chức sẽ liên hệ hoặc gửi thêm thông tin hướng dẫn chi tiết trước thời điểm diễn ra sự kiện. Trân trọng!</p>`
  );
  const text = `Kính chào ${reg.full_name},\nBan tổ chức CASIC đã tiếp nhận đăng ký tham dự sự kiện (${reg.registration_code}):\n` + rows.map(([k, v]) => `- ${k}: ${v}`).join('\n');
  const res = await sendViaSmtp({ to: reg.email, subject, text, html });
  return Object.assign(res, { recipient: reg.email, subject, preview: text });
}

async function sendEventPortalTicketToAttendee(ticket, event) {
  const subject = `[CASIC] Vé điện tử tham dự ${event.short_title || event.title} – Mã vé ${ticket.ticket_code}`;
  const daysText = Array.isArray(ticket.attend_days) && ticket.attend_days.length > 0
    ? ticket.attend_days.join(', ')
    : 'Theo lịch sự kiện';
  const rows = [
    ['Mã vé điện tử', ticket.ticket_code],
    ['Sự kiện', event.title],
    ['Địa điểm', event.venue_address || event.venue_name || 'TP. Cần Thơ'],
    ['Người tham dự', ticket.full_name],
    ['Vai trò', ticket.role || 'Khách mời'],
    ['Đơn vị / Tổ chức', ticket.organization || '(Không cung cấp)'],
    ['Ngày đã chọn', daysText]
  ];
  const html = wrapEmailHtml(
    'Đăng ký thành công – Vé điện tử tham dự sự kiện',
    'CASIC • VÉ ĐIỆN TỬ CHECK-IN',
    `<p style="margin-top:0;">Kính chào <strong>${esc(ticket.full_name)}</strong>,</p>
     <p>Cảm ơn bạn đã đăng ký tham gia <strong>${esc(event.title)}</strong>. Dưới đây là thông tin vé điện tử của bạn:</p>
     ${infoTableHtml(rows)}
     <p>Vui lòng lưu lại mã vé <strong>${esc(ticket.ticket_code)}</strong> hoặc xuất trình mã QR tại trang xác nhận khi đến khu vực đón tiếp để check-in nhanh.</p>`
  );
  const text = `CASIC - Vé điện tử ${ticket.ticket_code}\n` + rows.map(([k, v]) => `- ${k}: ${v}`).join('\n');
  const res = await sendViaSmtp({ to: ticket.email, subject, text, html });
  return Object.assign(res, { recipient: ticket.email, subject, preview: text });
}

async function sendEventPortalNoticeToCasic(ticket, event) {
  const cfg = getSmtpConfig();
  const subject = `[CASIC] Đăng ký sự kiện mới (${ticket.ticket_code}) – ${event.short_title || event.title}`;
  const daysText = Array.isArray(ticket.attend_days) ? ticket.attend_days.join(', ') : '';
  const rows = [
    ['Mã vé', ticket.ticket_code],
    ['Sự kiện', event.title],
    ['Họ và tên', ticket.full_name],
    ['Email', ticket.email],
    ['Số điện thoại', ticket.phone],
    ['Đơn vị', ticket.organization || '(Không cung cấp)'],
    ['Vai trò', ticket.role || 'Khác'],
    ['Ngày tham dự', daysText],
    ['Ghi chú / Nhu cầu kết nối', ticket.note || '(Không có)']
  ];
  const html = wrapEmailHtml(
    `Đăng ký mới: ${ticket.ticket_code}`,
    'CASIC • QUẢN LÝ SỰ KIỆN',
    `<p style="margin-top:0;">Hệ thống vừa cấp vé điện tử mới cho sự kiện <strong>${esc(event.title)}</strong>:</p>${infoTableHtml(rows)}`
  );
  const text = `Đăng ký mới ${ticket.ticket_code}:\n` + rows.map(([k, v]) => `- ${k}: ${v}`).join('\n');
  const recipient = cfg.casicEmail || 'casic@cantho.gov.vn';
  const res = await sendViaSmtp({ to: recipient, subject, text, html });
  return Object.assign(res, { recipient, subject, preview: text });
}

module.exports = {
  getSmtpConfig,
  sendViaSmtp,
  sendEmail1ToCasic,
  sendEmail2ToCustomerReceived,
  sendEmail3OfficialConfirmed,
  sendEmail4StatusChange,
  sendEmail5Reminder24h,
  sendEventRegistrationToCasic,
  sendEventRegistrationToAttendee,
  sendEventPortalTicketToAttendee,
  sendEventPortalNoticeToCasic
};
