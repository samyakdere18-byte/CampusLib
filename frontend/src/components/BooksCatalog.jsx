import { useState } from 'react';
import { Library, Plus } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function BooksCatalog({ books, onBookAdded }) {
  const [isbn, setIsbn] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('');
  const [totalCopies, setTotalCopies] = useState(3);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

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

  return (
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
        <p className="card-subtitle">Live inventory of all titles and available copies.</p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Title & Author</th>
                <th>ISBN</th>
                <th>Category</th>
                <th>Availability</th>
              </tr>
            </thead>
            <tbody>
              {books.map((book) => (
                <tr key={book.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{book.title}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{book.author}</div>
                  </td>
                  <td><code>{book.isbn}</code></td>
                  <td>{book.category}</td>
                  <td>
                    <span className={`badge ${book.available_copies > 0 ? 'badge-success' : 'badge-danger'}`}>
                      {book.available_copies} / {book.total_copies} available
                    </span>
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
