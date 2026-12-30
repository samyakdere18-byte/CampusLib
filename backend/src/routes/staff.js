const express = require('express');
const { db } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

router.get('/', (req, res) => {
  const staff = db.prepare('SELECT * FROM staff ORDER BY id DESC').all();
  const totalCount = staff.length;
  const availableCount = staff.filter((s) => s.availability === 'available').length;
  const offCount = staff.filter((s) => s.availability === 'off').length;

  res.json({
    staff,
    summary: { totalCount, availableCount, offCount }
  });
});

router.get('/scan/:code', (req, res) => {
  const rawCode = decodeURIComponent(req.params.code || '').trim();
  if (!rawCode) {
    return res.status(400).json({ error: 'Staff QR code is required.' });
  }

  const member = db.prepare('SELECT * FROM staff WHERE UPPER(staff_code) = UPPER(?)').get(rawCode);
  if (!member) {
    return res.status(404).json({ error: `No staff member found for QR ID "${rawCode}".` });
  }

  res.json({ staff: member });
});

router.post('/', (req, res) => {
  const { name, email, age, gender, currentSalary, availability = 'available', roleTitle = 'Library Staff', staffCode } = req.body || {};

  if (!name || !email || !age || !gender || currentSalary === undefined || currentSalary === '') {
    return res.status(400).json({ error: 'Name, email, age, gender, and current salary are required.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const existingEmail = db.prepare('SELECT id FROM staff WHERE email = ?').get(cleanEmail);
  if (existingEmail) {
    return res.status(409).json({ error: 'A staff member with this email already exists.' });
  }

  const code = (staffCode && staffCode.trim()) || `STAFF-ID-${Math.floor(100 + Math.random() * 900)}${Date.now().toString().slice(-2)}`;
  const avail = availability === 'off' ? 'off' : 'available';

  const result = db.prepare(`
    INSERT INTO staff (staff_code, name, email, age, gender, current_salary, availability, role_title)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(code, name.trim(), cleanEmail, Number(age), gender, Number(currentSalary), avail, roleTitle.trim() || 'Library Staff');

  const created = db.prepare('SELECT * FROM staff WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ staff: created });
});

router.put('/:id', (req, res) => {
  const staffId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM staff WHERE id = ?').get(staffId);
  if (!existing) {
    return res.status(404).json({ error: 'Staff member not found.' });
  }

  const {
    name = existing.name,
    email = existing.email,
    age = existing.age,
    gender = existing.gender,
    currentSalary = existing.current_salary,
    availability = existing.availability,
    roleTitle = existing.role_title
  } = req.body || {};

  const avail = availability === 'off' ? 'off' : 'available';

  db.prepare(`
    UPDATE staff
    SET name = ?, email = ?, age = ?, gender = ?, current_salary = ?, availability = ?, role_title = ?
    WHERE id = ?
  `).run(
    String(name).trim(),
    String(email).trim().toLowerCase(),
    Number(age),
    String(gender),
    Number(currentSalary),
    avail,
    String(roleTitle).trim(),
    staffId
  );

  const updated = db.prepare('SELECT * FROM staff WHERE id = ?').get(staffId);
  res.json({ staff: updated });
});

module.exports = router;
