import { useState } from 'react';
import { Library, Plus, BookmarkPlus, Check } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function BooksCatalog({ books, reservations = [], onBookAdded }) {
  const [isbn, setIsbn] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('');
  const [totalCopies, setTotalCopies] = useState(3);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [reserveBookId, setReserveBookId] = useState(null);
  const [reserveForm, setReserveForm] = useState({ studentPrn: '', studentName: '', studentEmail: '' });
  const [reserveMsg, setReserveMsg] = useState('');

  async function handleAddBook(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await apiRequest('/books', {
        method: 'POST',
        body: JSON.stringify({ isbn, title, author, category: category || 'General', totalCopies })
      });
      setIsbn('');
      setTitle('');
      setAuthor('');
      setCategory('');
      setTotalCopies(3);
      onBookAdded();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleReserveSubmit(e) {
    e.preventDefault();
    setReserveMsg('');
    try {
      await apiRequest(`/books/${reserveBookId}/reserve`, {
        method: 'POST',
        body: JSON.stringify(reserveForm)
      });
      setReserveMsg('Book reservation added to hold queue.');
      setReserveBookId(null);
      setReserveForm({ studentPrn: '', studentName: '', studentEmail: '' });
      onBookAdded();
    } catch (err) {
      setReserveMsg(`Error: ${err.message}`);
    }
  }

  async function markFulfilled(resId) {
    await apiRequest(`/books/reservations/${resId}/fulfill`, { method: 'POST' });
    onBookAdded();
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="two-col">
        <div className="card">
          <h2 className="card-title">
            <Plus size={18} color="#2563eb" />
            Add New Book
          </h2>
          <p className="card-subtitle">Register a new title in the library catalog.</p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleAddBook} className="form-grid">
            <div className="form-group full">
              <label>Book Title</label>
              <input
                className="input"
                required
                placeholder="e.g. Operating System Concepts"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="form-group full">
              <label>Author</label>
              <input
                className="input"
                required
                placeholder="e.g. Abraham Silberschatz"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>ISBN</label>
              <input
                className="input"
                required
                placeholder="e.g. 978-1119800361"
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Category</label>
              <input
                className="input"
                placeholder="Computer Science"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
            <div className="form-group full">
              <label>Total Copies</label>
              <input
                className="input"
                type="number"
                min="1"
                required
                value={totalCopies}
                onChange={(e) => setTotalCopies(Number(e.target.value))}
              />
            </div>
            <div className="form-group full">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Plus size={16} />
                {saving ? 'Adding...' : 'Add to Catalog'}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <h2 className="card-title">
            <Library size={18} color="#2563eb" />
            Library Books ({books.length})
          </h2>
          <p className="card-subtitle">Live inventory of all titles, availability, and student hold reservations.</p>

          {reserveMsg && <div className="alert alert-warning">{reserveMsg}</div>}

          {reserveBookId && (
            <form
              onSubmit={handleReserveSubmit}
              className="scanner-box"
              style={{ marginBottom: 16 }}
            >
              <div style={{ fontWeight: 700, marginBottom: 8, fontSize: 13 }}>
                Reserve Book #{reserveBookId} for Student
              </div>
              <div className="form-grid">
                <input
                  className="input"
                  required
                  placeholder="Student PRN"
                  value={reserveForm.studentPrn}
                  onChange={(e) => setReserveForm({ ...reserveForm, studentPrn: e.target.value })}
                />
                <input
                  className="input"
                  required
                  placeholder="Student Name"
                  value={reserveForm.studentName}
                  onChange={(e) => setReserveForm({ ...reserveForm, studentName: e.target.value })}
                />
                <input
                  className="input"
                  type="email"
                  required
                  placeholder="Student Email"
                  value={reserveForm.studentEmail}
                  onChange={(e) => setReserveForm({ ...reserveForm, studentEmail: e.target.value })}
                />
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="submit" className="btn btn-primary btn-sm">Confirm Hold</button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReserveBookId(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title & Author</th>
                  <th>ISBN</th>
                  <th>Availability</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {books.map((book) => (
                  <tr key={book.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{book.title}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        {book.author} • {book.category}
                      </div>
                    </td>
                    <td><code>{book.isbn}</code></td>
                    <td>
                      <span className={`badge ${book.available_copies > 0 ? 'badge-success' : 'badge-danger'}`}>
                        {book.available_copies} / {book.total_copies} available
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setReserveBookId(book.id)}
                      >
                        <BookmarkPlus size={13} /> Reserve
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">
          <BookmarkPlus size={18} color="#2563eb" />
          Book Reservation / Hold Queue ({reservations.length})
        </h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Book</th>
                <th>Student & PRN</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {reservations.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', color: '#64748b', padding: 20 }}>
                    No book reservations in the queue.
                  </td>
                </tr>
              )}
              {reservations.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{r.book_title}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{r.available_copies} copies currently available</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{r.student_name} ({r.student_prn})</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{r.student_email}</div>
                  </td>
                  <td>
                    <span className={`badge ${r.status === 'fulfilled' ? 'badge-success' : 'badge-warning'}`}>
                      {r.status}
                    </span>
                  </td>
                  <td>
                    {r.status === 'waiting' && (
                      <button type="button" className="btn btn-success btn-sm" onClick={() => markFulfilled(r.id)}>
                        <Check size={13} /> Fulfill
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
