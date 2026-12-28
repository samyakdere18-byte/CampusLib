import { useState } from 'react';
import { RotateCcw, Search, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function IssuedBooksTable({ issues, config, onReturned }) {
  const [filter, setFilter] = useState('all'); // all | issued | overdue | returned
  const [query, setQuery] = useState('');
  const [returningId, setReturningId] = useState(null);

  const currency = config?.currency || '₹';

  const filtered = issues.filter((item) => {
    if (filter === 'overdue' && !(item.status === 'issued' && item.is_overdue)) return false;
    if (filter === 'issued' && item.status !== 'issued') return false;
    if (filter === 'returned' && item.status !== 'returned') return false;

    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        item.student_name.toLowerCase().includes(q) ||
        item.prn.toLowerCase().includes(q) ||
        item.book_title.toLowerCase().includes(q) ||
        item.student_email.toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function handleReturn(issueId) {
    setReturningId(issueId);
    try {
      await apiRequest(`/issues/${issueId}/return`, { method: 'POST' });
      onReturned();
    } catch (err) {
      alert(err.message);
    } finally {
      setReturningId(null);
    }
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div>
          <h2 className="card-title" style={{ marginBottom: 2 }}>Issued & Overdue Books</h2>
          <p className="card-subtitle" style={{ marginBottom: 0 }}>
            Late fee rate: {currency}{config?.lateFeePerDay ?? 10}/day past return date
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: '#64748b' }} />
            <input
              className="input"
              style={{ paddingLeft: 32, width: 220 }}
              placeholder="Search student, PRN, book..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {['all', 'overdue', 'issued', 'returned'].map((f) => (
            <button
              key={f}
              type="button"
              className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter(f)}
              style={{ textTransform: 'capitalize' }}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Student & PRN</th>
              <th>Class / Roll / Sec</th>
              <th>Book</th>
              <th>Issue Date</th>
              <th>Return Date</th>
              <th>Status</th>
              <th>Late Fee</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', color: '#64748b', padding: 28 }}>
                  No matching issue records found.
                </td>
              </tr>
            )}
            {filtered.map((item) => (
              <tr key={item.id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{item.student_name}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    {item.prn} • {item.student_email}
                  </div>
                </td>
                <td>
                  {item.class_name} ({item.section})
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    Roll: {item.roll_no} • Age: {item.age}
                  </div>
                </td>
                <td>
                  <div style={{ fontWeight: 600 }}>{item.book_title}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{item.book_author}</div>
                </td>
                <td>{item.issue_date}</td>
                <td style={{ fontWeight: item.is_overdue ? 700 : 400, color: item.is_overdue ? '#dc2626' : 'inherit' }}>
                  {item.return_date}
                </td>
                <td>
                  {item.status === 'returned' ? (
                    <span className="badge badge-success">
                      <CheckCircle2 size={12} /> Returned ({item.returned_at})
                    </span>
                  ) : item.is_overdue ? (
                    <span className="badge badge-danger">
                      <AlertTriangle size={12} /> Overdue ({item.days_overdue}d)
                    </span>
                  ) : (
                    <span className="badge badge-info">Issued</span>
                  )}
                </td>
                <td style={{ fontWeight: 700, color: item.computed_late_fee > 0 ? '#dc2626' : '#64748b' }}>
                  {currency}
                  {Number(item.computed_late_fee || 0).toFixed(2)}
                </td>
                <td>
                  {item.status === 'issued' ? (
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      disabled={returningId === item.id}
                      onClick={() => handleReturn(item.id)}
                    >
                      <RotateCcw size={13} />
                      {returningId === item.id ? 'Returning...' : 'Return'}
                    </button>
                  ) : (
                    <span style={{ fontSize: 12, color: '#64748b' }}>Completed</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
