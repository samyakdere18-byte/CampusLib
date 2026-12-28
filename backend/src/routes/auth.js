const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../db');
const { authenticateToken, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

router.post('/register', (req, res) => {
  const { fullName, email, password, role = 'librarian', prn = null } = req.body;

  if (!fullName || !email || !password) {
    return res.status(400).json({ error: 'Full name, email, and password are required.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const allowedRole = role === 'student' ? 'student' : 'librarian';

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db.prepare(
    'INSERT INTO users (full_name, email, password_hash, role, prn) VALUES (?, ?, ?, ?, ?)'
  ).run(fullName.trim(), normalizedEmail, passwordHash, allowedRole, prn ? prn.trim() : null);

  const user = {
    id: Number(result.lastInsertRowid),
    fullName: fullName.trim(),
    email: normalizedEmail,
    role: allowedRole,
    prn: prn ? prn.trim() : null
  };

  const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
  return res.status(201).json({ token, user });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail);

  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const user = {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    prn: row.prn
  };

  const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
  return res.json({ token, user });
});

router.get('/me', authenticateToken, (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;
