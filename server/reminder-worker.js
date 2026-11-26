/* ==========================================================================
   CASIC.VN — 24-Hour Automated Appointment Reminder Worker
   File: server/reminder-worker.js
   - Checks CONFIRMED appointments occurring within the next 24 hours
   - Never sends reminders for CANCELLED / REJECTED / PENDING appointments
   - Prevents duplicates via appointments.reminder_sent_at +
     appointment_notifications (REMINDER_24H, status='SENT')
   - Can run both periodically inside server.js and standalone (`npm run reminder`)
   ========================================================================== */

'use strict';

const { loadEnv } = require('./env');
const { initDatabase } = require('./db');
const { sendEmail5Reminder24h } = require('./mailer');

async function runReminderCycle(store) {
  const due = store.getDueReminders(24);
  const results = [];

  for (const appt of due) {
    const mailRes = await sendEmail5Reminder24h(appt);
    store.recordNotificationLog({
      appointmentId: appt.id,
      type: 'REMINDER_24H',
      recipient: mailRes.recipient,
      subject: mailRes.subject,
      preview: mailRes.preview,
      status: mailRes.status,
      error: mailRes.error,
      smtpResponse: mailRes.smtpResponse
    });

    if (mailRes.ok && mailRes.status === 'SENT') {
      store.markReminderSent(appt.id);
    }

    results.push({
      appointment_code: appt.appointment_code,
      recipient: mailRes.recipient,
      status: mailRes.status,
      error: mailRes.error || ''
    });
  }

  return {
    checkedAt: new Date().toISOString(),
    dueCount: due.length,
    sentCount: results.filter((r) => r.status === 'SENT').length,
    results
  };
}

if (require.main === module) {
  loadEnv();
  const store = initDatabase();
  runReminderCycle(store)
    .then((summary) => {
      console.log(JSON.stringify(summary, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('[CASIC Reminder Worker] Error:', err);
      process.exit(1);
    });
}

module.exports = { runReminderCycle };
