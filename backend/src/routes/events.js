const express = require('express');
const { db } = require('../db');
const { authenticateToken } = require('../middleware/auth');
const { sendEventNotificationEmail } = require('../services/emailService');

const router = express.Router();
router.use(authenticateToken);

router.get('/', (req, res) => {
  const events = db.prepare('SELECT * FROM events ORDER BY event_date ASC, id DESC').all();
  res.json({ events });
});

async function notifyAllStudentsForEvent(event) {
  const students = db.prepare('SELECT * FROM students ORDER BY id ASC').all();
  const results = await Promise.all(
    students.map((student) => sendEventNotificationEmail({ student, event }))
  );
  const sentCount = results.filter((r) => r.status === 'sent').length;

  db.prepare(`
    UPDATE events
    SET notified_count = notified_count + ?, last_notified_at = ?
    WHERE id = ?
  `).run(sentCount, new Date().toISOString(), event.id);

  return { totalStudents: students.length, sentCount };
}

router.post('/', async (req, res) => {
  const { title, locationArea, eventDate, eventTime, description = '', sendNotifications = true } = req.body || {};

  if (!title || !locationArea || !eventDate || !eventTime) {
    return res.status(400).json({ error: 'Title, location area, event date, and time are required.' });
  }

  const result = db.prepare(`
    INSERT INTO events (title, location_area, event_date, event_time, description)
    VALUES (?, ?, ?, ?, ?)
  `).run(title.trim(), locationArea.trim(), eventDate, eventTime.trim(), description.trim());

  let event = db.prepare('SELECT * FROM events WHERE id = ?').get(Number(result.lastInsertRowid));
  let notificationSummary = null;

  if (sendNotifications) {
    notificationSummary = await notifyAllStudentsForEvent(event);
    event = db.prepare('SELECT * FROM events WHERE id = ?').get(event.id);
  }

  res.status(201).json({ event, notificationSummary });
});

router.post('/:id/notify', async (req, res) => {
  const eventId = Number(req.params.id);
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
  if (!event) {
    return res.status(404).json({ error: 'Event not found.' });
  }

  const notificationSummary = await notifyAllStudentsForEvent(event);
  const updated = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
  res.json({ event: updated, notificationSummary });
});

module.exports = router;
