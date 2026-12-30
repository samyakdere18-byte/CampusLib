const nodemailer = require('nodemailer');
const { db } = require('../db');

let cachedTransporter = null;
let transporterMode = 'local-log';
let transporterPromise = null;

async function getTransporter() {
  if (cachedTransporter) {
    return { transporter: cachedTransporter, mode: transporterMode };
  }
  if (transporterPromise) {
    return transporterPromise;
  }

  transporterPromise = (async () => {
    const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env;

    if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
      cachedTransporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT || 587),
        secure: SMTP_SECURE === 'true',
        connectionTimeout: 4000,
        greetingTimeout: 4000,
        socketTimeout: 5000,
        auth: {
          user: SMTP_USER,
          pass: SMTP_PASS
        }
      });
      transporterMode = 'smtp';
      return { transporter: cachedTransporter, mode: transporterMode };
    }

    // Fallback to Ethereal test account if available (3s timeout), else local-log
    try {
      const testAccount = await Promise.race([
        nodemailer.createTestAccount(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Ethereal timeout')), 3000))
      ]);
      cachedTransporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        connectionTimeout: 4000,
        greetingTimeout: 4000,
        socketTimeout: 5000,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass
        }
      });
      transporterMode = 'ethereal';
      return { transporter: cachedTransporter, mode: transporterMode };
    } catch (err) {
      transporterMode = 'local-log';
      return { transporter: null, mode: 'local-log' };
    }
  })();

  return transporterPromise;
}

async function sendWithTimeout(transporter, mailOptions) {
  return Promise.race([
    transporter.sendMail(mailOptions),
    new Promise((_, reject) => setTimeout(() => reject(new Error('SMTP send timeout')), 4500))
  ]);
}

async function sendOverdueEmail({ issue, bookTitle, daysOverdue, lateFee, currency }) {
  const from = process.env.SMTP_FROM || '"Campus Library" <library@university.edu>';
  const subject = `OVERDUE BOOK ALERT: "${bookTitle}" - Late Fee ${currency}${lateFee.toFixed(2)}`;

  const textBody = [
    `Dear ${issue.student_name},`,
    '',
    `This is an automated reminder from the Campus Library Management System.`,
    `Your issued book has passed its return date and is currently ${daysOverdue} day(s) overdue.`,
    '',
    `--- Student & Book Details ---`,
    `Student Name : ${issue.student_name}`,
    `PRN          : ${issue.prn}`,
    `Class / Sec  : ${issue.class_name} - Section ${issue.section} (Roll No: ${issue.roll_no})`,
    `Book Title   : ${bookTitle}`,
    `Issue Date   : ${issue.issue_date}`,
    `Return Date  : ${issue.return_date}`,
    `Days Overdue : ${daysOverdue}`,
    `Late Fee Due : ${currency}${lateFee.toFixed(2)}`,
    '',
    `Please return the book to the library immediately and pay the applicable late fee of ${currency}${lateFee.toFixed(2)}.`,
    '',
    `Regards,`,
    `Campus Library Desk`
  ].join('\n');

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
      <div style="background: #b91c1c; color: #ffffff; padding: 16px 24px;">
        <h2 style="margin: 0; font-size: 18px;">Library Overdue Book & Late Fee Notice</h2>
      </div>
      <div style="padding: 24px; color: #1e293b; line-height: 1.5;">
        <p>Dear <strong>${issue.student_name}</strong>,</p>
        <p>Your issued book has passed its scheduled return date and is now <strong>${daysOverdue} day(s) overdue</strong>.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
          <tr><td style="padding: 6px 0; color: #64748b;">PRN / Roll No</td><td style="padding: 6px 0;"><strong>${issue.prn}</strong> (Roll ${issue.roll_no})</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Class & Section</td><td style="padding: 6px 0;">${issue.class_name} - ${issue.section}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Book Title</td><td style="padding: 6px 0;"><strong>${bookTitle}</strong></td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Issue Date</td><td style="padding: 6px 0;">${issue.issue_date}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Due Return Date</td><td style="padding: 6px 0; color: #b91c1c;"><strong>${issue.return_date}</strong></td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Late Fee Payable</td><td style="padding: 6px 0; color: #b91c1c; font-size: 16px;"><strong>${currency}${lateFee.toFixed(2)}</strong></td></tr>
        </table>
        <p>Please return the book to the library counter and pay the late fee at the earliest.</p>
      </div>
    </div>
  `;

  let deliveryMode = 'local-log';
  let previewUrl = null;
  let status = 'sent';
  let errorMessage = null;

  try {
    const { transporter, mode } = await getTransporter();
    deliveryMode = mode;

    if (transporter) {
      const info = await sendWithTimeout(transporter, {
        from,
        to: issue.student_email,
        subject,
        text: textBody,
        html: htmlBody
      });
      if (mode === 'ethereal') {
        previewUrl = nodemailer.getTestMessageUrl(info) || null;
      }
    }
  } catch (err) {
    if (deliveryMode === 'ethereal') {
      deliveryMode = 'local-log';
      status = 'sent';
    } else {
      status = 'failed';
      errorMessage = err.message;
    }
  }

  db.prepare(`
    INSERT INTO email_logs (
      issue_id, recipient_email, student_name, prn, book_title, subject, body,
      days_overdue, late_fee, delivery_mode, preview_url, status, error_message
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    issue.id,
    issue.student_email,
    issue.student_name,
    issue.prn,
    bookTitle,
    subject,
    textBody,
    daysOverdue,
    lateFee,
    deliveryMode,
    previewUrl,
    status,
    errorMessage
  );

  return { status, deliveryMode, previewUrl, errorMessage };
}

async function sendEventNotificationEmail({ student, event }) {
  const from = process.env.SMTP_FROM || '"Campus Library" <library@university.edu>';
  const subject = `Book Reading Event Near You: ${event.title} (${event.event_date})`;
  const textBody = [
    `Dear ${student.name},`,
    '',
    `You are invited to an upcoming Book Reading Event near your area!`,
    '',
    `Event      : ${event.title}`,
    `Location   : ${event.location_area}`,
    `Date       : ${event.event_date}`,
    `Time       : ${event.event_time}`,
    event.description ? `Details    : ${event.description}` : '',
    '',
    `We look forward to seeing you there!`,
    `Campus Library Team`
  ].filter(Boolean).join('\n');

  let deliveryMode = 'local-log';
  let previewUrl = null;
  let status = 'sent';
  let errorMessage = null;

  try {
    const { transporter, mode } = await getTransporter();
    deliveryMode = mode;
    if (transporter) {
      const info = await sendWithTimeout(transporter, {
        from,
        to: student.email,
        subject,
        text: textBody
      });
      if (mode === 'ethereal') {
        previewUrl = nodemailer.getTestMessageUrl(info) || null;
      }
    }
  } catch (err) {
    if (deliveryMode === 'ethereal') {
      deliveryMode = 'local-log';
      status = 'sent';
    } else {
      status = 'failed';
      errorMessage = err.message;
    }
  }

  db.prepare(`
    INSERT INTO email_logs (
      issue_id, recipient_email, student_name, prn, book_title, subject, body,
      days_overdue, late_fee, delivery_mode, preview_url, status, error_message
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    null,
    student.email,
    student.name,
    student.prn,
    `Event: ${event.title}`,
    subject,
    textBody,
    0,
    0,
    deliveryMode,
    previewUrl,
    status,
    errorMessage
  );

  return { status, deliveryMode, previewUrl, errorMessage };
}

module.exports = { sendOverdueEmail, sendEventNotificationEmail, getTransporter };
