import { useState } from 'react';
import { BellRing, Send, RefreshCw, ExternalLink, Download } from 'lucide-react';
import { apiRequest } from '../api/client';
import { downloadCsv } from '../utils/csvExport';

export default function AlertLogsPanel({ emailLogs, config, onRefresh }) {
  const [running, setRunning] = useState(false);
  const [summaryMsg, setSummaryMsg] = useState('');

  const currency = config?.currency || '₹';

  async function triggerCheck(force = false) {
    setRunning(true);
    setSummaryMsg('');
    try {
      const res = await apiRequest('/issues/check-overdue', {
        method: 'POST',
        body: JSON.stringify({ force })
      });
      setSummaryMsg(
        `Checked at ${new Date(res.checkedAt).toLocaleTimeString()}: ${res.overdueCount} overdue issue(s) found, ${res.emailsAttempted} email alert(s) processed.`
      );
      onRefresh();
    } catch (err) {
      setSummaryMsg(`Error: ${err.message}`);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div>
          <h2 className="card-title">
            <BellRing size={19} color="#dc2626" />
            Automated Overdue Email & Late Fee Alerts
          </h2>
          <p className="card-subtitle" style={{ marginBottom: 0 }}>
            Runs automatically every hour via cron & on server startup. When return date passes, an email with late fees is sent to the student.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={running}
            onClick={() => triggerCheck(false)}
          >
            <RefreshCw size={14} />
            {running ? 'Checking...' : 'Run Overdue Check Now'}
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={running}
            onClick={() => triggerCheck(true)}
          >
            <Send size={14} />
            Resend All Overdue Alerts
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              downloadCsv(
                `campuslib-email-alerts-${new Date().toISOString().slice(0, 10)}.csv`,
                [
                  { key: 'sent_at', label: 'Sent At' },
                  { key: 'prn', label: 'PRN' },
                  { key: 'student_name', label: 'Student Name' },
                  { key: 'recipient_email', label: 'Recipient Email' },
                  { key: 'book_title', label: 'Book Title' },
                  { key: 'days_overdue', label: 'Days Overdue' },
                  { key: 'late_fee', label: 'Late Fee' },
                  { key: 'delivery_mode', label: 'Mode' },
                  { key: 'status', label: 'Status' }
                ],
                emailLogs
              )
            }
          >
            <Download size={14} />
            Export CSV
          </button>
        </div>
      </div>

      {summaryMsg && <div className="alert alert-warning">{summaryMsg}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Sent At</th>
              <th>Student & Email</th>
              <th>Book</th>
              <th>Overdue</th>
              <th>Late Fee</th>
              <th>Delivery Mode</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {emailLogs.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: '#64748b', padding: 28 }}>
                  No overdue alert emails sent yet. Click "Run Overdue Check Now" to test.
                </td>
              </tr>
            )}
            {emailLogs.map((log) => (
              <tr key={log.id}>
                <td style={{ whiteSpace: 'nowrap' }}>{new Date(log.sent_at).toLocaleString()}</td>
                <td>
                  <div style={{ fontWeight: 600 }}>{log.student_name} ({log.prn})</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{log.recipient_email}</div>
                </td>
                <td>
                  <div style={{ fontWeight: 600 }}>{log.book_title}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{log.subject}</div>
                </td>
                <td>{log.days_overdue} day(s)</td>
                <td style={{ fontWeight: 700, color: '#dc2626' }}>
                  {currency}
                  {Number(log.late_fee).toFixed(2)}
                </td>
                <td>
                  <span className="badge badge-info">{log.delivery_mode}</span>
                  {log.preview_url && (
                    <div style={{ marginTop: 4 }}>
                      <a
                        href={log.preview_url}
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontSize: 12, color: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        Preview Email <ExternalLink size={12} />
                      </a>
                    </div>
                  )}
                </td>
                <td>
                  <span className={`badge ${log.status === 'sent' ? 'badge-success' : 'badge-danger'}`}>
                    {log.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
