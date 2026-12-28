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

module.exports = router;
