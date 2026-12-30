import { useState } from 'react';
import { RotateCcw, Search, AlertTriangle, CheckCircle2, CalendarPlus, IndianRupee, Download } from 'lucide-react';
import { apiRequest } from '../api/client';
import { downloadCsv } from '../utils/csvExport';

export default function IssuedBooksTable({ issues, config, onReturned }) {
  const [filter, setFilter] = useState('all'); // all | issued | overdue | returned
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState(null);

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

  async function runAction(issueId, path, body = null) {
    setBusyId(issueId);
    try {
      await apiRequest(path, {
        method: 'POST',
        ...(body ? { body: JSON.stringify(body) } : {})
      });
      onReturned();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  }

  function handleExportCsv() {
    downloadCsv(
      `campuslib-issues-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        { key: 'prn', label: 'PRN' },
        { key: 'student_name', label: 'Student Name' },
        { key: 'class_name', label: 'Class' },
        { key: 'section', label: 'Section' },
        { key: 'roll_no', label: 'Roll No' },
        { key: 'student_email', label: 'Email' },
        { key: 'book_title', label: 'Book Title' },
        { key: 'issue_date', label: 'Issue Date' },
        { key: 'return_date', label: 'Return Date' },
        { key: 'status', label: 'Status' },
        { key: 'days_overdue', label: 'Days Overdue' },
        { key: 'computed_late_fee', label: 'Late Fee' },
        { key: 'fee_paid_label', label: 'Fee Paid' }
      ],
      filtered.map((item) => ({
        ...item,
        fee_paid_label: item.fee_paid ? 'Paid' : item.computed_late_fee > 0 ? 'Unpaid' : 'N/A'
      }))
    );
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div>
          <h2 className="card-title" style={{ marginBottom: 2 }}>Issued & Overdue Books</h2>
          <p className="card-subtitle" style={{ marginBottom: 0 }}>
            Late fee rate: {currency}{config?.lateFeePerDay ?? 10}/day past return date • Max 2 renewals (+7d each)
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: '#64748b' }} />
            <input
              className="input"
              style={{ paddingLeft: 32, width: 210 }}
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

          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportCsv}>
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Student & PRN</th>
              <th>Class / Roll / Sec</th>
              <th>Book</th>
              <th>Issue / Return Date</th>
              <th>Status</th>
              <th>Late Fee</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: '#64748b', padding: 28 }}>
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
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    {item.book_author} • Renewals: {item.renewal_count || 0}/2
                  </div>
                </td>
                <td>
                  <div>{item.issue_date}</div>
                  <div style={{ fontWeight: item.is_overdue ? 700 : 400, color: item.is_overdue ? '#dc2626' : '#64748b' }}>
                    Due: {item.return_date}
                  </div>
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
                <td>
                  <div style={{ fontWeight: 700, color: item.computed_late_fee > 0 && !item.fee_paid ? '#dc2626' : '#64748b' }}>
                    {currency}
                    {Number(item.computed_late_fee || 0).toFixed(2)}
                  </div>
                  {item.fee_paid ? (
                    <span className="badge badge-success" style={{ marginTop: 4 }}>Paid</span>
                  ) : null}
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {item.status === 'issued' && (
                      <>
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          disabled={busyId === item.id}
                          onClick={() => runAction(item.id, `/issues/${item.id}/return`)}
                        >
                          <RotateCcw size={13} /> Return
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={busyId === item.id || (item.renewal_count || 0) >= 2}
                          onClick={() => runAction(item.id, `/issues/${item.id}/renew`, { days: 7 })}
                        >
                          <CalendarPlus size={13} /> Renew +7d
                        </button>
                      </>
                    )}
                    {item.computed_late_fee > 0 && !item.fee_paid && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={busyId === item.id}
                        onClick={() => runAction(item.id, `/issues/${item.id}/pay-fee`)}
                      >
                        <IndianRupee size={13} /> Pay Fee
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
