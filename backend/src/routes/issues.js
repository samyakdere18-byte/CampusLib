const express = require('express');
const { db } = require('../db');
const { authenticateToken } = require('../middleware/auth');
const {
  calculateOverdueDetails,
  processOverdueIssues,
  getTodayDateString,
  getLateFeeRate,
  getCurrencySymbol
} = require('../services/overdueScheduler');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT i.*, b.title AS book_title, b.author AS book_author, b.isbn AS book_isbn
    FROM issues i
    JOIN books b ON b.id = i.book_id
    ORDER BY i.id DESC
  `).all();

  const today = getTodayDateString();
  const issues = rows.map((row) => {
    if (row.status === 'returned') {
      return {
        ...row,
        is_overdue: false,
        days_overdue: 0,
        computed_late_fee: row.late_fee
      };
    }

    const { daysOverdue, lateFee, isOverdue } = calculateOverdueDetails(row.return_date, today);
    return {
      ...row,
      is_overdue: isOverdue,
      days_overdue: daysOverdue,
      computed_late_fee: lateFee
    };
  });

  res.json({
    issues,
    config: {
      lateFeePerDay: getLateFeeRate(),
      currency: getCurrencySymbol(),
      today
    }
  });
});

router.post('/', (req, res) => {
  const {
    studentName,
    className,
    rollNo,
    prn,
    section,
    age,
    studentEmail,
    idCardCode,
    bookId,
    issueDate,
    returnDate
  } = req.body;

  if (
    !studentName ||
    !className ||
    !rollNo ||
    !prn ||
    !section ||
    !age ||
    !studentEmail ||
    !bookId ||
    !issueDate ||
    !returnDate
  ) {
    return res.status(400).json({ error: 'All student, book, and date fields are required.' });
  }

  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(Number(bookId));
  if (!book) {
    return res.status(404).json({ error: 'Selected book not found.' });
  }
  if (book.available_copies < 1) {
    return res.status(400).json({ error: `No copies of "${book.title}" are currently available.` });
  }

  const cleanPrn = prn.trim();
  const cleanCode = (idCardCode || `LIB-${cleanPrn}`).trim();

  let student = db.prepare('SELECT * FROM students WHERE prn = ?').get(cleanPrn);
  if (student) {
    db.prepare(`
      UPDATE students
      SET name = ?, class_name = ?, roll_no = ?, section = ?, age = ?, email = ?
      WHERE id = ?
    `).run(
      studentName.trim(),
      className.trim(),
      rollNo.trim(),
      section.trim(),
      Number(age),
      studentEmail.trim(),
      student.id
    );
  } else {
    const sRes = db.prepare(`
      INSERT INTO students (prn, id_card_code, name, class_name, roll_no, section, age, email)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      cleanPrn,
      cleanCode,
      studentName.trim(),
      className.trim(),
      rollNo.trim(),
      section.trim(),
      Number(age),
      studentEmail.trim()
    );
    student = db.prepare('SELECT * FROM students WHERE id = ?').get(Number(sRes.lastInsertRowid));
  }

  const issueRes = db.prepare(`
    INSERT INTO issues (
      student_id, book_id, student_name, class_name, roll_no, prn, section, age, student_email,
      issue_date, return_date, status, late_fee, issued_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'issued', 0, ?)
  `).run(
    student.id,
    book.id,
    studentName.trim(),
    className.trim(),
    rollNo.trim(),
    cleanPrn,
    section.trim(),
    Number(age),
    studentEmail.trim(),
    issueDate,
    returnDate,
    req.user.id
  );

  db.prepare('UPDATE books SET available_copies = available_copies - 1 WHERE id = ?').run(book.id);

  const created = db.prepare(`
    SELECT i.*, b.title AS book_title, b.author AS book_author, b.isbn AS book_isbn
    FROM issues i
    JOIN books b ON b.id = i.book_id
    WHERE i.id = ?
  `).get(Number(issueRes.lastInsertRowid));

  res.status(201).json({ issue: created });
});

router.post('/:id/return', (req, res) => {
  const issueId = Number(req.params.id);
  const issue = db.prepare('SELECT * FROM issues WHERE id = ?').get(issueId);

  if (!issue) {
    return res.status(404).json({ error: 'Issue record not found.' });
  }
  if (issue.status === 'returned') {
    return res.status(400).json({ error: 'Book has already been returned.' });
  }

  const today = getTodayDateString();
  const { lateFee } = calculateOverdueDetails(issue.return_date, today);

  db.prepare(`
    UPDATE issues
    SET status = 'returned', returned_at = ?, late_fee = ?
    WHERE id = ?
  `).run(today, lateFee, issueId);

  db.prepare('UPDATE books SET available_copies = available_copies + 1 WHERE id = ?').run(issue.book_id);

  const updated = db.prepare(`
    SELECT i.*, b.title AS book_title, b.author AS book_author, b.isbn AS book_isbn
    FROM issues i
    JOIN books b ON b.id = i.book_id
    WHERE i.id = ?
  `).get(issueId);

  res.json({ issue: updated });
});

router.post('/:id/renew', (req, res) => {
  const issueId = Number(req.params.id);
  const { days = 7 } = req.body || {};
  const issue = db.prepare('SELECT * FROM issues WHERE id = ?').get(issueId);

  if (!issue) {
    return res.status(404).json({ error: 'Issue record not found.' });
  }
  if (issue.status === 'returned') {
    return res.status(400).json({ error: 'Cannot renew a book that has already been returned.' });
  }
  if ((issue.renewal_count || 0) >= 2) {
    return res.status(400).json({ error: 'Maximum renewal limit (2) reached for this issue.' });
  }

  const extendDays = Math.max(1, Math.min(30, Number(days) || 7));
  const currentDue = new Date(`${issue.return_date}T00:00:00Z`);
  currentDue.setUTCDate(currentDue.getUTCDate() + extendDays);
  const newReturnDate = currentDue.toISOString().slice(0, 10);

  db.prepare(`
    UPDATE issues
    SET return_date = ?, renewal_count = COALESCE(renewal_count, 0) + 1
    WHERE id = ?
  `).run(newReturnDate, issueId);

  const updated = db.prepare(`
    SELECT i.*, b.title AS book_title, b.author AS book_author, b.isbn AS book_isbn
    FROM issues i
    JOIN books b ON b.id = i.book_id
    WHERE i.id = ?
  `).get(issueId);

  res.json({ issue: updated });
});

router.post('/:id/pay-fee', (req, res) => {
  const issueId = Number(req.params.id);
  const issue = db.prepare('SELECT * FROM issues WHERE id = ?').get(issueId);

  if (!issue) {
    return res.status(404).json({ error: 'Issue record not found.' });
  }

  const today = getTodayDateString();
  const { lateFee } =
    issue.status === 'returned'
      ? { lateFee: Number(issue.late_fee || 0) }
      : calculateOverdueDetails(issue.return_date, today);

  if (lateFee <= 0) {
    return res.status(400).json({ error: 'No pending late fee for this issue.' });
  }

  db.prepare(`
    UPDATE issues
    SET late_fee = ?, fee_paid = 1, paid_amount = ?, paid_at = ?
    WHERE id = ?
  `).run(lateFee, lateFee, new Date().toISOString(), issueId);

  const updated = db.prepare(`
    SELECT i.*, b.title AS book_title, b.author AS book_author, b.isbn AS book_isbn
    FROM issues i
    JOIN books b ON b.id = i.book_id
    WHERE i.id = ?
  `).get(issueId);

  res.json({ issue: updated });
});

router.post('/check-overdue', async (req, res) => {
  const force = Boolean(req.body?.force);
  const summary = await processOverdueIssues({ force });
  res.json(summary);
});

router.get('/email-logs', (req, res) => {
  const logs = db.prepare('SELECT * FROM email_logs ORDER BY id DESC LIMIT 100').all();
  res.json({ logs });
});

module.exports = router;
