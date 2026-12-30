const express = require('express');
const { db } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const books = db.prepare('SELECT * FROM books ORDER BY title ASC').all();
  res.json({ books });
});

router.post('/', (req, res) => {
  const { isbn, title, author, category = 'General', totalCopies = 1 } = req.body;

  if (!isbn || !title || !author) {
    return res.status(400).json({ error: 'ISBN, title, and author are required.' });
  }

  const copies = Math.max(1, Number(totalCopies) || 1);
  const existing = db.prepare('SELECT id FROM books WHERE isbn = ?').get(isbn.trim());
  if (existing) {
    return res.status(409).json({ error: 'A book with this ISBN already exists.' });
  }

  const result = db.prepare(`
    INSERT INTO books (isbn, title, author, category, total_copies, available_copies)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(isbn.trim(), title.trim(), author.trim(), category.trim(), copies, copies);

  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ book });
});

router.get('/reservations', (req, res) => {
  const reservations = db.prepare(`
    SELECT r.*, b.title AS book_title, b.author AS book_author, b.available_copies
    FROM reservations r
    JOIN books b ON b.id = r.book_id
    ORDER BY r.id DESC
  `).all();
  res.json({ reservations });
});

router.post('/:id/reserve', (req, res) => {
  const bookId = Number(req.params.id);
  const { studentPrn, studentName, studentEmail } = req.body || {};

  if (!studentPrn || !studentName || !studentEmail) {
    return res.status(400).json({ error: 'Student PRN, name, and email are required to reserve a book.' });
  }

  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(bookId);
  if (!book) {
    return res.status(404).json({ error: 'Book not found.' });
  }

  const existing = db.prepare(`
    SELECT id FROM reservations
    WHERE book_id = ? AND UPPER(student_prn) = UPPER(?) AND status = 'waiting'
  `).get(bookId, studentPrn.trim());

  if (existing) {
    return res.status(409).json({ error: 'This student already has an active reservation for this book.' });
  }

  const result = db.prepare(`
    INSERT INTO reservations (book_id, student_prn, student_name, student_email, status)
    VALUES (?, ?, ?, ?, 'waiting')
  `).run(bookId, studentPrn.trim(), studentName.trim(), studentEmail.trim());

  const reservation = db.prepare(`
    SELECT r.*, b.title AS book_title, b.author AS book_author, b.available_copies
    FROM reservations r
    JOIN books b ON b.id = r.book_id
    WHERE r.id = ?
  `).get(Number(result.lastInsertRowid));

  res.status(201).json({ reservation });
});

router.post('/reservations/:resId/fulfill', (req, res) => {
  const resId = Number(req.params.resId);
  db.prepare(`UPDATE reservations SET status = 'fulfilled' WHERE id = ?`).run(resId);
  res.json({ ok: true });
});

module.exports = router;
