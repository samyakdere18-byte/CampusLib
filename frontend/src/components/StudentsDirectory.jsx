import { useState } from 'react';
import QRCode from 'qrcode';
import { IdCard, UserPlus, Printer, Download } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function StudentsDirectory({ students, onStudentSaved }) {
  const [form, setForm] = useState({
    name: '',
    prn: '',
    className: '',
    rollNo: '',
    section: '',
    age: '',
    email: ''
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [selectedCard, setSelectedCard] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await apiRequest('/students', {
        method: 'POST',
        body: JSON.stringify({ ...form, age: Number(form.age) })
      });
      setForm({ name: '', prn: '', className: '', rollNo: '', section: '', age: '', email: '' });
      onStudentSaved();
      await openIdCard(res.student);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function openIdCard(student) {
    const url = await QRCode.toDataURL(student.id_card_code, { width: 140, margin: 1 });
    setQrDataUrl(url);
    setSelectedCard(student);
  }

  return (
    <div className="two-col">
      <div className="card">
        <h2 className="card-title">
          <UserPlus size={18} color="#2563eb" />
          Register Student & Generate ID Card
        </h2>
        <p className="card-subtitle">
          Add a student to the directory and generate a scannable QR Library ID card.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSave} className="form-grid">
          <div className="form-group">
            <label>Student Name</label>
            <input
              className="input"
              required
              placeholder="e.g. Sneha Joshi"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>PRN</label>
            <input
              className="input"
              required
              placeholder="e.g. PRN2026010"
              value={form.prn}
              onChange={(e) => setForm({ ...form, prn: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Class</label>
            <input
              className="input"
              required
              placeholder="e.g. B.Tech CSE"
              value={form.className}
              onChange={(e) => setForm({ ...form, className: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Roll No</label>
            <input
              className="input"
              required
              placeholder="e.g. 118"
              value={form.rollNo}
              onChange={(e) => setForm({ ...form, rollNo: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Section</label>
            <input
              className="input"
              required
              placeholder="e.g. A"
              value={form.section}
              onChange={(e) => setForm({ ...form, section: e.target.value })}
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
              placeholder="20"
              value={form.age}
              onChange={(e) => setForm({ ...form, age: e.target.value })}
            />
          </div>
          <div className="form-group full">
            <label>Student Email ID</label>
            <input
              className="input"
              type="email"
              required
              placeholder="student@university.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="form-group full">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <UserPlus size={16} />
              {saving ? 'Saving...' : 'Save Student & Generate ID Card'}
            </button>
          </div>
        </form>

        {selectedCard && (
          <div
            style={{
              marginTop: 20,
              border: '2px solid #2563eb',
              borderRadius: 14,
              padding: 18,
              background: 'linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontWeight: 800, color: '#1e3a8a', fontSize: 15 }}>
                CAMPUSLIB STUDENT ID CARD
              </span>
              <span className="badge badge-info">{selectedCard.id_card_code}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
              <div style={{ fontSize: 13 }}>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{selectedCard.name}</div>
                <div>PRN: <strong>{selectedCard.prn}</strong></div>
                <div>Class: {selectedCard.class_name} ({selectedCard.section}) • Roll: {selectedCard.roll_no}</div>
                <div>Age: {selectedCard.age}</div>
                <div style={{ color: '#475569' }}>{selectedCard.email}</div>
              </div>
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt={`QR for ${selectedCard.id_card_code}`}
                  style={{ width: 104, height: 104, borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff' }}
                />
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}>
                <Printer size={14} /> Print ID Card
              </button>
              {qrDataUrl && (
                <a
                  href={qrDataUrl}
                  download={`${selectedCard.id_card_code}.png`}
                  className="btn btn-primary btn-sm"
                  style={{ textDecoration: 'none' }}
                >
                  <Download size={14} /> Download QR
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="card-title">
          <IdCard size={18} color="#2563eb" />
          Students Directory ({students.length})
        </h2>
        <p className="card-subtitle">Click "View ID Card" to generate or print a scannable QR ID card.</p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student & PRN</th>
                <th>Class / Roll / Sec</th>
                <th>ID Code</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{s.name}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      {s.prn} • {s.email}
                    </div>
                  </td>
                  <td>
                    {s.class_name} ({s.section})
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      Roll: {s.roll_no} • Age: {s.age}
                    </div>
                  </td>
                  <td><code>{s.id_card_code}</code></td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openIdCard(s)}
                    >
                      <IdCard size={13} /> View ID Card
                    </button>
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
