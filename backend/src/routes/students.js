const express = require('express');
const { db } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const students = db.prepare('SELECT * FROM students ORDER BY id DESC').all();
  res.json({ students });
});

router.get('/scan/:code', (req, res) => {
  const rawCode = decodeURIComponent(req.params.code || '').trim();
  if (!rawCode) {
    return res.status(400).json({ error: 'Scan code is required.' });
  }

  // Support scanning either plain PRN/ID card code OR JSON payload embedded in a student ID QR code
  let lookupValue = rawCode;
  if (rawCode.startsWith('{')) {
    try {
      const parsed = JSON.parse(rawCode);
      lookupValue = parsed.prn || parsed.id_card_code || parsed.idCardCode || rawCode;
    } catch {
      lookupValue = rawCode;
    }
  }

  const student = db.prepare(`
    SELECT * FROM students
    WHERE UPPER(prn) = UPPER(?) OR UPPER(id_card_code) = UPPER(?)
  `).get(lookupValue, lookupValue);

  if (!student) {
    return res.status(404).json({
      error: `No student found for ID card code "${lookupValue}". You can fill the form manually to register and issue.`
    });
  }

  return res.json({ student });
});

router.post('/', (req, res) => {
  const { prn, idCardCode, name, className, rollNo, section, age, email } = req.body;
  if (!prn || !name || !className || !rollNo || !section || !age || !email) {
    return res.status(400).json({ error: 'All student fields are required.' });
  }

  const code = (idCardCode || `LIB-${prn}`).trim();
  const existing = db.prepare('SELECT * FROM students WHERE prn = ? OR id_card_code = ?').get(prn.trim(), code);

  if (existing) {
    db.prepare(`
      UPDATE students
      SET name = ?, class_name = ?, roll_no = ?, section = ?, age = ?, email = ?
      WHERE id = ?
    `).run(name.trim(), className.trim(), rollNo.trim(), section.trim(), Number(age), email.trim(), existing.id);
    const updated = db.prepare('SELECT * FROM students WHERE id = ?').get(existing.id);
    return res.json({ student: updated });
  }

  const result = db.prepare(`
    INSERT INTO students (prn, id_card_code, name, class_name, roll_no, section, age, email)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(prn.trim(), code, name.trim(), className.trim(), rollNo.trim(), section.trim(), Number(age), email.trim());

  const created = db.prepare('SELECT * FROM students WHERE id = ?').get(Number(result.lastInsertRowid));
  return res.status(201).json({ student: created });
});

module.exports = router;
