import { BookOpen, ScanLine, ClipboardList, Library, BellRing, IdCard, CalendarDays, Users, LogOut } from 'lucide-react';

export default function Navbar({ user, activeTab, onChangeTab, overdueCount, onLogout }) {
  const tabs = [
    { id: 'issue', label: 'ID Scanner & Issue', icon: ScanLine },
    { id: 'records', label: 'Issued & Overdue', icon: ClipboardList, badge: overdueCount },
    { id: 'students', label: 'Students & ID Cards', icon: IdCard },
    { id: 'books', label: 'Books Catalog', icon: Library },
    { id: 'events', label: 'Reading Events', icon: CalendarDays },
    { id: 'staff', label: 'Staff & QR ID', icon: Users },
    { id: 'alerts', label: 'Email Alerts', icon: BellRing }
  ];

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <div className="brand-icon">
            <BookOpen size={20} />
          </div>
          <span>CampusLib</span>
        </div>

        <nav className="nav-links">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                className={`nav-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => onChangeTab(tab.id)}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
                {tab.badge > 0 && <span className="badge badge-danger">{tab.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="nav-user">
          <div style={{ textAlign: 'right', fontSize: 12 }}>
            <div style={{ fontWeight: 700 }}>{user.fullName}</div>
            <div style={{ color: '#64748b', textTransform: 'capitalize' }}>{user.role}</div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onLogout}>
            <LogOut size={14} />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
