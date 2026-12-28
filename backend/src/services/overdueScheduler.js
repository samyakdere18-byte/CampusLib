const cron = require('node-cron');
const { db } = require('../db');
const { sendOverdueEmail } = require('./emailService');

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

function getLateFeeRate() {
  const rate = Number(process.env.LATE_FEE_PER_DAY || 10);
  return Number.isFinite(rate) && rate >= 0 ? rate : 10;
}

function getCurrencySymbol() {
  return process.env.CURRENCY_SYMBOL || '₹';
}

function calculateOverdueDetails(returnDateStr, referenceDateStr = getTodayDateString()) {
  const due = new Date(`${returnDateStr}T00:00:00Z`);
  const ref = new Date(`${referenceDateStr}T00:00:00Z`);
  const diffMs = ref.getTime() - due.getTime();
  const daysOverdue = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  const lateFee = daysOverdue * getLateFeeRate();
  return { daysOverdue, lateFee, isOverdue: daysOverdue > 0 };
}

async function processOverdueIssues({ force = false } = {}) {
  const today = getTodayDateString();
  const currency = getCurrencySymbol();

  const overdueRows = db.prepare(`
    SELECT i.*, b.title AS book_title
    FROM issues i
    JOIN books b ON b.id = i.book_id
    WHERE i.status = 'issued' AND i.return_date < ?
  `).all(today);

  const results = [];

  for (const row of overdueRows) {
    const { daysOverdue, lateFee } = calculateOverdueDetails(row.return_date, today);
    db.prepare('UPDATE issues SET late_fee = ? WHERE id = ?').run(lateFee, row.id);

    const alreadySentToday = row.last_alert_sent_at === today;
    if (!force && alreadySentToday) {
      results.push({
        issueId: row.id,
        prn: row.prn,
        studentEmail: row.student_email,
        daysOverdue,
        lateFee,
        emailed: false,
        reason: 'Already alerted today'
      });
      continue;
    }

    const emailResult = await sendOverdueEmail({
      issue: row,
      bookTitle: row.book_title,
      daysOverdue,
      lateFee,
      currency
    });

    if (emailResult.status === 'sent') {
      db.prepare(`
        UPDATE issues
        SET last_alert_sent_at = ?, alert_count = alert_count + 1
        WHERE id = ?
      `).run(today, row.id);
    }

    results.push({
      issueId: row.id,
      prn: row.prn,
      studentEmail: row.student_email,
      daysOverdue,
      lateFee,
      emailed: emailResult.status === 'sent',
      deliveryMode: emailResult.deliveryMode,
      previewUrl: emailResult.previewUrl,
      error: emailResult.errorMessage
    });
  }

  return {
    checkedAt: new Date().toISOString(),
    overdueCount: overdueRows.length,
    emailsAttempted: results.filter((r) => r.reason !== 'Already alerted today').length,
    results
  };
}

let scheduledTask = null;

function startOverdueScheduler() {
  if (scheduledTask) return;

  // Run once shortly after startup, then every hour
  setTimeout(() => {
    processOverdueIssues().catch((err) => {
      console.error('Initial overdue check failed:', err.message);
    });
  }, 2000);

  scheduledTask = cron.schedule('0 * * * *', () => {
    processOverdueIssues().catch((err) => {
      console.error('Scheduled overdue check failed:', err.message);
    });
  });
}

module.exports = {
  calculateOverdueDetails,
  processOverdueIssues,
  startOverdueScheduler,
  getTodayDateString,
  getLateFeeRate,
  getCurrencySymbol
};
