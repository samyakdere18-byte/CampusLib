const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'library.db');
const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'librarian',
    prn TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prn TEXT UNIQUE NOT NULL,
    id_card_code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    class_name TEXT NOT NULL,
    roll_no TEXT NOT NULL,
    section TEXT NOT NULL,
    age INTEGER NOT NULL,
    email TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    isbn TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    category TEXT NOT NULL,
    total_copies INTEGER NOT NULL DEFAULT 1,
    available_copies INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS issues (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students(id),
    book_id INTEGER NOT NULL REFERENCES books(id),
    student_name TEXT NOT NULL,
    class_name TEXT NOT NULL,
    roll_no TEXT NOT NULL,
    prn TEXT NOT NULL,
    section TEXT NOT NULL,
    age INTEGER NOT NULL,
    student_email TEXT NOT NULL,
    issue_date TEXT NOT NULL,
    return_date TEXT NOT NULL,
    returned_at TEXT,
    status TEXT NOT NULL DEFAULT 'issued',
    late_fee REAL NOT NULL DEFAULT 0,
    last_alert_sent_at TEXT,
    alert_count INTEGER NOT NULL DEFAULT 0,
    issued_by INTEGER REFERENCES users(id),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS email_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    issue_id INTEGER REFERENCES issues(id),
    recipient_email TEXT NOT NULL,
    student_name TEXT NOT NULL,
    prn TEXT NOT NULL,
    book_title TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    days_overdue INTEGER NOT NULL,
    late_fee REAL NOT NULL,
    delivery_mode TEXT NOT NULL,
    preview_url TEXT,
    status TEXT NOT NULL,
    error_message TEXT,
    sent_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_id INTEGER NOT NULL REFERENCES books(id),
    student_prn TEXT NOT NULL,
    student_name TEXT NOT NULL,
    student_email TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'waiting',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    location_area TEXT NOT NULL,
    event_date TEXT NOT NULL,
    event_time TEXT NOT NULL,
    description TEXT,
    notified_count INTEGER NOT NULL DEFAULT 0,
    last_notified_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS staff (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    staff_code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    age INTEGER NOT NULL,
    gender TEXT NOT NULL,
    current_salary REAL NOT NULL,
    availability TEXT NOT NULL DEFAULT 'available',
    role_title TEXT NOT NULL DEFAULT 'Library Assistant',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

function ensureColumn(table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

ensureColumn('issues', 'renewal_count', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('issues', 'fee_paid', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('issues', 'paid_amount', 'REAL NOT NULL DEFAULT 0');
ensureColumn('issues', 'paid_at', 'TEXT');

function formatDateOffset(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

function seedDatabase() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount === 0) {
    const hash = bcrypt.hashSync('Library@123', 10);
    db.prepare(
      'INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)'
    ).run('Head Librarian', 'librarian@campus.edu', hash, 'librarian');
  }

  const studentCount = db.prepare('SELECT COUNT(*) AS count FROM students').get().count;
  if (studentCount === 0) {
    const insertStudent = db.prepare(`
      INSERT INTO students (prn, id_card_code, name, class_name, roll_no, section, age, email)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertStudent.run('PRN2026001', 'LIB-ID-1001', 'Aarav Sharma', 'B.Tech CSE', '101', 'A', 20, 'aarav.sharma@student.edu');
    insertStudent.run('PRN2026002', 'LIB-ID-1002', 'Priya Patel', 'B.Tech IT', '204', 'B', 19, 'priya.patel@student.edu');
    insertStudent.run('PRN2026003', 'LIB-ID-1003', 'Rohan Verma', 'BCA', '312', 'A', 21, 'rohan.verma@student.edu');
  }

  const bookCount = db.prepare('SELECT COUNT(*) AS count FROM books').get().count;
  if (bookCount === 0) {
    const insertBook = db.prepare(`
      INSERT INTO books (isbn, title, author, category, total_copies, available_copies)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertBook.run('978-0132350884', 'Clean Code', 'Robert C. Martin', 'Software Engineering', 5, 4);
    insertBook.run('978-0262033848', 'Introduction to Algorithms', 'Thomas H. Cormen', 'Computer Science', 4, 3);
    insertBook.run('978-0201633610', 'Design Patterns', 'Erich Gamma', 'Software Architecture', 3, 3);
    insertBook.run('978-0131103627', 'The C Programming Language', 'Brian Kernighan & Dennis Ritchie', 'Programming', 6, 6);
    insertBook.run('978-1491950357', 'Building Microservices', 'Sam Newman', 'Distributed Systems', 4, 4);
    insertBook.run('978-0135957059', 'The Pragmatic Programmer', 'David Thomas & Andrew Hunt', 'Software Engineering', 5, 5);
  }

  const issueCount = db.prepare('SELECT COUNT(*) AS count FROM issues').get().count;
  if (issueCount === 0) {
    const s1 = db.prepare('SELECT * FROM students WHERE prn = ?').get('PRN2026001');
    const s2 = db.prepare('SELECT * FROM students WHERE prn = ?').get('PRN2026002');
    const b1 = db.prepare('SELECT * FROM books WHERE isbn = ?').get('978-0132350884');
    const b2 = db.prepare('SELECT * FROM books WHERE isbn = ?').get('978-0262033848');

    if (s1 && b1) {
      db.prepare(`
        INSERT INTO issues (
          student_id, book_id, student_name, class_name, roll_no, prn, section, age, student_email,
          issue_date, return_date, status, late_fee
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'issued', 0)
      `).run(
        s1.id, b1.id, s1.name, s1.class_name, s1.roll_no, s1.prn, s1.section, s1.age, s1.email,
        formatDateOffset(-10), formatDateOffset(-3)
      );
    }

    if (s2 && b2) {
      db.prepare(`
        INSERT INTO issues (
          student_id, book_id, student_name, class_name, roll_no, prn, section, age, student_email,
          issue_date, return_date, status, late_fee
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'issued', 0)
      `).run(
        s2.id, b2.id, s2.name, s2.class_name, s2.roll_no, s2.prn, s2.section, s2.age, s2.email,
        formatDateOffset(-2), formatDateOffset(5)
      );
    }
  }

  const staffCount = db.prepare('SELECT COUNT(*) AS count FROM staff').get().count;
  if (staffCount === 0) {
    const insertStaff = db.prepare(`
      INSERT INTO staff (staff_code, name, email, age, gender, current_salary, availability, role_title)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertStaff.run('STAFF-ID-101', 'Meera Deshmukh', 'meera.deshmukh@campus.edu', 32, 'Female', 38000, 'available', 'Senior Librarian');
    insertStaff.run('STAFF-ID-102', 'Vikram Joshi', 'vikram.joshi@campus.edu', 27, 'Male', 26000, 'off', 'Catalog Assistant');
  }

  const eventCount = db.prepare('SELECT COUNT(*) AS count FROM events').get().count;
  if (eventCount === 0) {
    db.prepare(`
      INSERT INTO events (title, location_area, event_date, event_time, description)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      'Weekend Community Book Reading Circle',
      'Central Campus Park & Library Courtyard',
      formatDateOffset(4),
      '10:30 AM',
      'Open book reading and discussion session for students near the main library area.'
    );
  }
}

seedDatabase();

module.exports = { db };
