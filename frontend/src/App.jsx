import { useCallback, useEffect, useState } from 'react';
import { BookOpen, AlertTriangle, CheckCircle2, Mail } from 'lucide-react';
import { apiRequest, clearAuth, getStoredUser, getToken } from './api/client';
import AuthPage from './components/AuthPage';
import Navbar from './components/Navbar';
import IdCardScanner from './components/IdCardScanner';
import IssueBookForm from './components/IssueBookForm';
import IssuedBooksTable from './components/IssuedBooksTable';
import BooksCatalog from './components/BooksCatalog';
import AlertLogsPanel from './components/AlertLogsPanel';
import StudentsDirectory from './components/StudentsDirectory';
import EventsPanel from './components/EventsPanel';
import StaffDirectory from './components/StaffDirectory';

export default function App() {
  const [user, setUser] = useState(() => (getToken() ? getStoredUser() : null));
  const [activeTab, setActiveTab] = useState('issue');
  const [books, setBooks] = useState([]);
  const [issues, setIssues] = useState([]);
  const [students, setStudents] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [events, setEvents] = useState([]);
  const [staff, setStaff] = useState([]);
  const [staffSummary, setStaffSummary] = useState({ totalCount: 0, availableCount: 0, offCount: 0 });
  const [emailLogs, setEmailLogs] = useState([]);
  const [config, setConfig] = useState({ lateFeePerDay: 10, currency: '₹' });
  const [selectedStudent, setSelectedStudent] = useState(null);

  const loadData = useCallback(async () => {
    if (!getToken()) return;
    try {
      const [booksRes, issuesRes, logsRes, studentsRes, resvRes, eventsRes, staffRes] = await Promise.all([
        apiRequest('/books'),
        apiRequest('/issues'),
        apiRequest('/issues/email-logs'),
        apiRequest('/students'),
        apiRequest('/books/reservations'),
        apiRequest('/events'),
        apiRequest('/staff')
      ]);
      setBooks(booksRes.books || []);
      setIssues(issuesRes.issues || []);
      if (issuesRes.config) setConfig(issuesRes.config);
      setEmailLogs(logsRes.logs || []);
      setStudents(studentsRes.students || []);
      setReservations(resvRes.reservations || []);
      setEvents(eventsRes.events || []);
      setStaff(staffRes.staff || []);
      if (staffRes.summary) setStaffSummary(staffRes.summary);
    } catch (err) {
      if (err.status === 401) {
        clearAuth();
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, loadData]);

  function handleLogout() {
    clearAuth();
    setUser(null);
  }

  if (!user) {
    return <AuthPage onAuthenticated={setUser} />;
  }

  const activeIssuesCount = issues.filter((i) => i.status === 'issued').length;
  const overdueIssues = issues.filter((i) => i.status === 'issued' && i.is_overdue);
  const totalPendingFees = overdueIssues.reduce((sum, i) => sum + Number(i.computed_late_fee || 0), 0);

  return (
    <div>
      <Navbar
        user={user}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        overdueCount={overdueIssues.length}
        onLogout={handleLogout}
      />

      <main className="main-container">
        <div className="stats-grid">
          <div className="stat-card">
            <div>
              <div className="stat-label">Total Book Titles</div>
              <div className="stat-value">{books.length}</div>
            </div>
            <BookOpen size={28} color="#2563eb" />
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-label">Currently Issued</div>
              <div className="stat-value">{activeIssuesCount}</div>
            </div>
            <CheckCircle2 size={28} color="#16a34a" />
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-label">Overdue Books</div>
              <div className="stat-value" style={{ color: overdueIssues.length > 0 ? '#dc2626' : 'inherit' }}>
                {overdueIssues.length}
              </div>
            </div>
            <AlertTriangle size={28} color="#dc2626" />
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-label">Pending Late Fees</div>
              <div className="stat-value" style={{ color: totalPendingFees > 0 ? '#dc2626' : 'inherit' }}>
                {config.currency}
                {totalPendingFees.toFixed(0)}
              </div>
            </div>
            <Mail size={28} color="#d97706" />
          </div>
        </div>

        {activeTab === 'issue' && (
          <div className="two-col">
            <IdCardScanner onStudentFound={setSelectedStudent} />
            <IssueBookForm books={books} selectedStudent={selectedStudent} onIssued={loadData} />
          </div>
        )}

        {activeTab === 'records' && (
          <IssuedBooksTable issues={issues} config={config} onReturned={loadData} />
        )}

        {activeTab === 'students' && (
          <StudentsDirectory students={students} onStudentSaved={loadData} />
        )}

        {activeTab === 'books' && (
          <BooksCatalog books={books} reservations={reservations} onBookAdded={loadData} />
        )}

        {activeTab === 'events' && (
          <EventsPanel events={events} onEventsUpdated={loadData} />
        )}

        {activeTab === 'staff' && (
          <StaffDirectory
            staff={staff}
            summary={staffSummary}
            currency={config.currency}
            onStaffUpdated={loadData}
          />
        )}

        {activeTab === 'alerts' && (
          <AlertLogsPanel emailLogs={emailLogs} config={config} onRefresh={loadData} />
        )}
      </main>
    </div>
  );
}
