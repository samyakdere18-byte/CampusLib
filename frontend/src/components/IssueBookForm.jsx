import { useEffect, useState } from 'react';
import { BookPlus, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest } from '../api/client';

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function addDaysIso(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function IssueBookForm({ books, selectedStudent, onIssued }) {
  const [form, setForm] = useState({
    studentName: '',
    className: '',
    rollNo: '',
    prn: '',
    section: '',
    age: '',
    studentEmail: '',
    idCardCode: '',
    bookId: '',
    issueDate: todayIso(),
    returnDate: addDaysIso(7)
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (selectedStudent) {
      setForm((prev) => ({
        ...prev,
        studentName: selectedStudent.name || '',
        className: selectedStudent.class_name || '',
        rollNo: selectedStudent.roll_no || '',
        prn: selectedStudent.prn || '',
        section: selectedStudent.section || '',
        age: String(selectedStudent.age || ''),
        studentEmail: selectedStudent.email || '',
        idCardCode: selectedStudent.id_card_code || ''
      }));
    }
  }, [selectedStudent]);

  useEffect(() => {
    if (!form.bookId && books.length > 0) {
      const available = books.find((b) => b.available_copies > 0);
      if (available) {
        setForm((prev) => ({ ...prev, bookId: String(available.id) }));
      }
    }
  }, [books, form.bookId]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const data = await apiRequest('/issues', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          age: Number(form.age),
          bookId: Number(form.bookId)
        })
      });
      setSuccess(
        `Issued "${data.issue.book_title}" to ${data.issue.student_name} (PRN: ${data.issue.prn}). Return due: ${data.issue.return_date}.`
      );
      onIssued();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card">
      <h2 className="card-title">
        <BookPlus size={19} color="#2563eb" />
        Issue Book to Student
      </h2>
      <p className="card-subtitle">
        Details auto-fill from the ID card scanner, or you can enter/update student fields directly.
      </p>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="alert alert-success">
          <CheckCircle2 size={16} />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-grid">
        <div className="form-group">
          <label>Student Name</label>
          <input
            className="input"
            required
            placeholder="Full Name"
            value={form.studentName}
            onChange={(e) => updateField('studentName', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>PRN (Permanent Reg. No.)</label>
          <input
            className="input"
            required
            placeholder="e.g. PRN2026001"
            value={form.prn}
            onChange={(e) => updateField('prn', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Class</label>
          <input
            className="input"
            required
            placeholder="e.g. B.Tech CSE"
            value={form.className}
            onChange={(e) => updateField('className', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Roll No</label>
          <input
            className="input"
            required
            placeholder="e.g. 101"
            value={form.rollNo}
            onChange={(e) => updateField('rollNo', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Section</label>
          <input
            className="input"
            required
            placeholder="e.g. A"
            value={form.section}
            onChange={(e) => updateField('section', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Age</label>
          <input
            className="input"
            type="number"
            min="10"
            max="99"
            required
            placeholder="e.g. 20"
            value={form.age}
            onChange={(e) => updateField('age', e.target.value)}
          />
        </div>

        <div className="form-group full">
          <label>Student Email ID (for overdue & late fee alerts)</label>
          <input
            className="input"
            type="email"
            required
            placeholder="student@university.edu"
            value={form.studentEmail}
            onChange={(e) => updateField('studentEmail', e.target.value)}
          />
        </div>

        <div className="form-group full">
          <label>Select Book</label>
          <select
            className="select"
            required
            value={form.bookId}
            onChange={(e) => updateField('bookId', e.target.value)}
          >
            <option value="">-- Choose a Book --</option>
            {books.map((b) => (
              <option key={b.id} value={b.id} disabled={b.available_copies < 1}>
                {b.title} — {b.author} ({b.available_copies}/{b.total_copies} available)
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Book Issue Date</label>
          <input
            className="input"
            type="date"
            required
            value={form.issueDate}
            onChange={(e) => updateField('issueDate', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Return Date (Due Date)</label>
          <input
            className="input"
            type="date"
            required
            value={form.returnDate}
            onChange={(e) => updateField('returnDate', e.target.value)}
          />
        </div>

        <div className="form-group full" style={{ marginTop: 4 }}>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <BookPlus size={17} />
            {submitting ? 'Issuing Book...' : 'Issue Book'}
          </button>
        </div>
      </form>
    </div>
  );
}
