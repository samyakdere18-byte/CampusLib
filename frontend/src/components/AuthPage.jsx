import { useState } from 'react';
import { BookOpen, LogIn, UserPlus, AlertCircle } from 'lucide-react';
import { apiRequest, setAuth } from '../api/client';

export default function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('librarian');
  const [prn, setPrn] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : { fullName, email, password, role, prn: role === 'student' ? prn : null };

      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      setAuth(data.token, data.user);
      onAuthenticated(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function fillDemoCredentials() {
    setMode('login');
    setEmail('librarian@campus.edu');
    setPassword('Library@123');
    setError('');
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">
            <BookOpen size={26} />
          </div>
          <h1 style={{ margin: 0, fontSize: 22 }}>CampusLib Portal</h1>
          <p style={{ margin: '6px 0 0', fontSize: 13, color: '#64748b' }}>
            Library Management, ID Card Scanner & Automated Overdue Alerts
          </p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          {mode === 'register' && (
            <div className="form-group full">
              <label>Full Name</label>
              <input
                className="input"
                type="text"
                required
                placeholder="e.g. Dr. Ananya Kulkarni"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
          )}

          <div className="form-group full">
            <label>Email Address</label>
            <input
              className="input"
              type="email"
              required
              placeholder="name@campus.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group full">
            <label>Password</label>
            <input
              className="input"
              type="password"
              required
              minLength={6}
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {mode === 'register' && (
            <>
              <div className="form-group">
                <label>Account Role</label>
                <select className="select" value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="librarian">Librarian / Staff</option>
                  <option value="student">Student</option>
                </select>
              </div>
              {role === 'student' && (
                <div className="form-group">
                  <label>Student PRN</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="e.g. PRN2026001"
                    value={prn}
                    onChange={(e) => setPrn(e.target.value)}
                  />
                </div>
              )}
            </>
          )}

          <div className="form-group full" style={{ marginTop: 6 }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {mode === 'login' ? <LogIn size={17} /> : <UserPlus size={17} />}
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In to Library'
                : 'Create Account'}
            </button>
          </div>
        </form>

        {mode === 'login' && (
          <div style={{ marginTop: 16, textAlign: 'center', fontSize: 12, color: '#64748b' }}>
            Demo Librarian: <code>librarian@campus.edu</code> / <code>Library@123</code>{' '}
            <button
              type="button"
              onClick={fillDemoCredentials}
              style={{
                border: 'none',
                background: 'none',
                color: '#2563eb',
                fontWeight: 600,
                cursor: 'pointer',
                textDecoration: 'underline'
              }}
            >
              Auto-fill
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
