import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import QRCode from 'qrcode';
import { Users, UserPlus, QrCode, Camera, CameraOff, Search, Edit3, Printer, Download } from 'lucide-react';
import { apiRequest } from '../api/client';

const EMPTY_FORM = {
  id: null,
  name: '',
  email: '',
  age: '',
  gender: 'Female',
  currentSalary: '',
  availability: 'available',
  roleTitle: 'Library Assistant',
  staffCode: ''
};

export default function StaffDirectory({ staff, summary, currency = '₹', onStaffUpdated }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const [scanInput, setScanInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [qrCardStaff, setQrCardStaff] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const scannerRef = useRef(null);

  useEffect(() => {
    return () => {
      scannerRef.current?.stop().catch(() => {});
    };
  }, []);

  async function openStaffQrCard(member) {
    const url = await QRCode.toDataURL(member.staff_code, { width: 140, margin: 1 });
    setQrDataUrl(url);
    setQrCardStaff(member);
  }

  function loadIntoEditor(member) {
    setForm({
      id: member.id,
      name: member.name,
      email: member.email,
      age: String(member.age),
      gender: member.gender,
      currentSalary: String(member.current_salary),
      availability: member.availability,
      roleTitle: member.role_title || 'Library Staff',
      staffCode: member.staff_code
    });
    setErrorMsg('');
  }

  async function handleSaveStaff(e) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');

    try {
      const payload = {
        name: form.name,
        email: form.email,
        age: Number(form.age),
        gender: form.gender,
        currentSalary: Number(form.currentSalary),
        availability: form.availability,
        roleTitle: form.roleTitle,
        staffCode: form.staffCode
      };

      const res = form.id
        ? await apiRequest(`/staff/${form.id}`, { method: 'PUT', body: JSON.stringify(payload) })
        : await apiRequest('/staff', { method: 'POST', body: JSON.stringify(payload) });

      setStatusMsg(
        form.id
          ? `Updated staff member ${res.staff.name} (${res.staff.staff_code}).`
          : `Added staff member ${res.staff.name} (${res.staff.staff_code}).`
      );
      setForm(EMPTY_FORM);
      onStaffUpdated();
      await openStaffQrCard(res.staff);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleAvailability(member) {
    const nextAvailability = member.availability === 'available' ? 'off' : 'available';
    await apiRequest(`/staff/${member.id}`, {
      method: 'PUT',
      body: JSON.stringify({ availability: nextAvailability })
    });
    onStaffUpdated();
  }

  async function lookupStaffQr(code) {
    const trimmed = String(code || '').trim();
    if (!trimmed) return;
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await apiRequest(`/staff/scan/${encodeURIComponent(trimmed)}`);
      setStatusMsg(
        `Scanned Staff QR: ${res.staff.name} (${res.staff.staff_code}) — ${
          res.staff.availability === 'available' ? 'Available in Library' : 'Off the Day'
        }`
      );
      await openStaffQrCard(res.staff);
      loadIntoEditor(res.staff);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function toggleCamera() {
    if (cameraActive) {
      await scannerRef.current?.stop().catch(() => {});
      setCameraActive(false);
      return;
    }

    setErrorMsg('');
    try {
      const html5Qr = new Html5Qrcode('staff-qr-reader');
      scannerRef.current = html5Qr;
      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 200, height: 150 } },
        async (decoded) => {
          setScanInput(decoded);
          await lookupStaffQr(decoded);
          await html5Qr.stop().catch(() => {});
          setCameraActive(false);
        },
        () => {}
      );
      setCameraActive(true);
    } catch {
      setCameraActive(false);
      setErrorMsg('Camera unavailable. Enter or click a Staff QR ID code below.');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="stats-grid" style={{ marginBottom: 0 }}>
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Library Staff</div>
            <div className="stat-value">{summary?.totalCount ?? staff.length}</div>
          </div>
          <Users size={26} color="#2563eb" />
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Available in Library</div>
            <div className="stat-value" style={{ color: '#16a34a' }}>{summary?.availableCount ?? 0}</div>
          </div>
          <Users size={26} color="#16a34a" />
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Off the Day</div>
            <div className="stat-value" style={{ color: '#d97706' }}>{summary?.offCount ?? 0}</div>
          </div>
          <Users size={26} color="#d97706" />
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <h2 className="card-title">
            <QrCode size={18} color="#2563eb" />
            Staff QR ID Scanner & {form.id ? 'Edit Staff' : 'Add Staff'}
          </h2>
          <p className="card-subtitle">
            Scan a staff QR ID card or add/update staff details, salary, and library availability.
          </p>

          <div className="scanner-box">
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <button
                type="button"
                className={`btn btn-sm ${cameraActive ? 'btn-danger' : 'btn-primary'}`}
                onClick={toggleCamera}
              >
                {cameraActive ? <CameraOff size={14} /> : <Camera size={14} />}
                {cameraActive ? 'Stop Camera' : 'Scan Staff QR'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setScanInput('STAFF-ID-101');
                  lookupStaffQr('STAFF-ID-101');
                }}
              >
                Test STAFF-ID-101
              </button>
            </div>
            <div id="staff-qr-reader" style={{ display: cameraActive ? 'block' : 'none', marginBottom: 8 }} />
            <form
              onSubmit={(e) => {
                e.preventDefault();
                lookupStaffQr(scanInput);
              }}
              style={{ display: 'flex', gap: 8 }}
            >
              <input
                className="input"
                placeholder="Scan or enter Staff QR ID (e.g. STAFF-ID-101)"
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
              />
              <button type="submit" className="btn btn-secondary">
                <Search size={15} /> Scan
              </button>
            </form>
          </div>

          {errorMsg && <div className="alert alert-error">{errorMsg}</div>}
          {statusMsg && <div className="alert alert-success">{statusMsg}</div>}

          <form onSubmit={handleSaveStaff} className="form-grid">
            <div className="form-group">
              <label>Staff Name</label>
              <input
                className="input"
                required
                placeholder="Full Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Email ID</label>
              <input
                className="input"
                type="email"
                required
                placeholder="staff@campus.edu"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Age</label>
              <input
                className="input"
                type="number"
                min="18"
                max="80"
                required
                placeholder="30"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Gender</label>
              <select
                className="select"
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label>Current Salary ({currency})</label>
              <input
                className="input"
                type="number"
                min="0"
                required
                placeholder="35000"
                value={form.currentSalary}
                onChange={(e) => setForm({ ...form, currentSalary: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Library Status</label>
              <select
                className="select"
                value={form.availability}
                onChange={(e) => setForm({ ...form, availability: e.target.value })}
              >
                <option value="available">Available in Library</option>
                <option value="off">Off the Day</option>
              </select>
            </div>
            <div className="form-group full">
              <label>Role Title</label>
              <input
                className="input"
                placeholder="e.g. Senior Librarian / Catalog Assistant"
                value={form.roleTitle}
                onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
              />
            </div>
            <div className="form-group full" style={{ display: 'flex', flexDirection: 'row', gap: 8 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <UserPlus size={16} />
                {saving ? 'Saving...' : form.id ? 'Update Staff Member' : 'Add Staff & Generate QR ID'}
              </button>
              {form.id && (
                <button type="button" className="btn btn-secondary" onClick={() => setForm(EMPTY_FORM)}>
                  Cancel Edit
                </button>
              )}
            </div>
          </form>

          {qrCardStaff && (
            <div
              style={{
                marginTop: 18,
                border: '2px solid #2563eb',
                borderRadius: 12,
                padding: 16,
                background: 'linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ color: '#1e3a8a', fontSize: 14 }}>CAMPUSLIB STAFF QR ID CARD</strong>
                <span className="badge badge-info">{qrCardStaff.staff_code}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <div style={{ fontSize: 13 }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{qrCardStaff.name}</div>
                  <div>{qrCardStaff.role_title}</div>
                  <div>Age: {qrCardStaff.age} • Gender: {qrCardStaff.gender}</div>
                  <div>{qrCardStaff.email}</div>
                  <div style={{ marginTop: 4 }}>
                    <span className={`badge ${qrCardStaff.availability === 'available' ? 'badge-success' : 'badge-warning'}`}>
                      {qrCardStaff.availability === 'available' ? 'Available in Library' : 'Off the Day'}
                    </span>
                  </div>
                </div>
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt={`QR ${qrCardStaff.staff_code}`}
                    style={{ width: 96, height: 96, borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff' }}
                  />
                )}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}>
                  <Printer size={13} /> Print
                </button>
                {qrDataUrl && (
                  <a
                    href={qrDataUrl}
                    download={`${qrCardStaff.staff_code}.png`}
                    className="btn btn-primary btn-sm"
                    style={{ textDecoration: 'none' }}
                  >
                    <Download size={13} /> Download QR
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="card-title">
            <Users size={18} color="#2563eb" />
            Library Staff List ({staff.length})
          </h2>
          <p className="card-subtitle">
            Manage staff details, salaries, availability (Available / Off Day), and QR ID cards.
          </p>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Staff & QR ID</th>
                  <th>Age / Gender</th>
                  <th>Salary</th>
                  <th>Availability</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{m.name}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        <code>{m.staff_code}</code> • {m.email}
                      </div>
                    </td>
                    <td>
                      {m.age} yrs • {m.gender}
                      <div style={{ fontSize: 12, color: '#64748b' }}>{m.role_title}</div>
                    </td>
                    <td style={{ fontWeight: 700 }}>
                      {currency}{Number(m.current_salary).toLocaleString()}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`badge ${m.availability === 'available' ? 'badge-success' : 'badge-warning'}`}
                        style={{ border: 'none', cursor: 'pointer' }}
                        onClick={() => toggleAvailability(m)}
                        title="Click to toggle availability"
                      >
                        {m.availability === 'available' ? 'Available' : 'Off Day'}
                      </button>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => loadIntoEditor(m)}
                        >
                          <Edit3 size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openStaffQrCard(m)}
                        >
                          <QrCode size={13} /> QR ID
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
