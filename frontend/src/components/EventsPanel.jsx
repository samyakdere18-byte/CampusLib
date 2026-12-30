import { useState } from 'react';
import { CalendarDays, MapPin, Mail, Send, Plus } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function EventsPanel({ events, onEventsUpdated }) {
  const [form, setForm] = useState({
    title: '',
    locationArea: '',
    eventDate: new Date().toISOString().slice(0, 10),
    eventTime: '11:00 AM',
    description: '',
    sendNotifications: true
  });
  const [saving, setSaving] = useState(false);
  const [notifyingId, setNotifyingId] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleCreateEvent(e) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await apiRequest('/events', {
        method: 'POST',
        body: JSON.stringify(form)
      });
      const notified = res.notificationSummary
        ? ` Email notification sent to ${res.notificationSummary.sentCount}/${res.notificationSummary.totalStudents} student(s).`
        : '';
      setStatusMsg(`Event "${res.event.title}" created.${notified}`);
      setForm({
        title: '',
        locationArea: '',
        eventDate: new Date().toISOString().slice(0, 10),
        eventTime: '11:00 AM',
        description: '',
        sendNotifications: true
      });
      onEventsUpdated();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleNotify(eventId) {
    setNotifyingId(eventId);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await apiRequest(`/events/${eventId}/notify`, { method: 'POST' });
      setStatusMsg(
        `Sent event notification for "${res.event.title}" to ${res.notificationSummary.sentCount}/${res.notificationSummary.totalStudents} student(s).`
      );
      onEventsUpdated();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setNotifyingId(null);
    }
  }

  return (
    <div className="two-col">
      <div className="card">
        <h2 className="card-title">
          <Plus size={18} color="#2563eb" />
          Create Book Reading Event Near Area
        </h2>
        <p className="card-subtitle">
          Schedule a nearby book reading event and automatically email all registered students.
        </p>

        {errorMsg && <div className="alert alert-error">{errorMsg}</div>}
        {statusMsg && <div className="alert alert-success">{statusMsg}</div>}

        <form onSubmit={handleCreateEvent} className="form-grid">
          <div className="form-group full">
            <label>Event Title</label>
            <input
              className="input"
              required
              placeholder="e.g. Morning Book Reading Meetup"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="form-group full">
            <label>Nearby Location / Area</label>
            <input
              className="input"
              required
              placeholder="e.g. City Central Park, Near Main Library Gate"
              value={form.locationArea}
              onChange={(e) => setForm({ ...form, locationArea: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Event Date</label>
            <input
              className="input"
              type="date"
              required
              value={form.eventDate}
              onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Event Time</label>
            <input
              className="input"
              required
              placeholder="e.g. 10:30 AM"
              value={form.eventTime}
              onChange={(e) => setForm({ ...form, eventTime: e.target.value })}
            />
          </div>

          <div className="form-group full">
            <label>Description</label>
            <input
              className="input"
              placeholder="Short details about books, authors, or open discussion"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="form-group full">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.sendNotifications}
                onChange={(e) => setForm({ ...form, sendNotifications: e.target.checked })}
              />
              Send email notification to all registered students automatically
            </label>
          </div>

          <div className="form-group full">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <CalendarDays size={16} />
              {saving ? 'Creating & Notifying...' : 'Publish Event & Notify Students'}
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <h2 className="card-title">
          <CalendarDays size={18} color="#2563eb" />
          Upcoming Book Reading Events ({events.length})
        </h2>
        <p className="card-subtitle">
          Every notification sent appears in Email Alerts and goes to students&apos; email IDs.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {events.map((ev) => (
            <div
              key={ev.id}
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: 14,
                background: '#f8fafc'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{ev.title}</div>
                  <div style={{ fontSize: 13, color: '#475569', display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <MapPin size={14} color="#2563eb" />
                    <span>{ev.location_area}</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                    <strong>Date:</strong> {ev.event_date} &nbsp;|&nbsp; <strong>Time:</strong> {ev.event_time}
                  </div>
                  {ev.description && (
                    <div style={{ fontSize: 13, color: '#334155', marginTop: 6 }}>{ev.description}</div>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                  <span className="badge badge-info">
                    <Mail size={12} /> {ev.notified_count || 0} notified
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={notifyingId === ev.id}
                    onClick={() => handleNotify(ev.id)}
                  >
                    <Send size={13} />
                    {notifyingId === ev.id ? 'Sending...' : 'Notify Students'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
