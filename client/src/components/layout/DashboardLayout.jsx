import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Briefcase, FileText, UserCircle, Send, PlusCircle, Users, LogOut, Menu, X, ShieldCheck, HelpCircle, CalendarClock, BarChart3, ScrollText, Bell,
} from 'lucide-react';
import Logo from '../common/Logo';
import NotificationBell from './NotificationBell';
import { useAuth } from '../../context/AuthContext';
import { initials } from '../../utils/format';
import './DashboardLayout.css';
import '../../styles/dashboard.css';

const NAV = {
  candidate: [
    { to: '/candidate', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/candidate/jobs', label: 'Find jobs', icon: Briefcase },
    { to: '/candidate/applications', label: 'My applications', icon: Send },
    { to: '/candidate/interviews', label: 'Interviews', icon: CalendarClock },
    { to: '/candidate/resumes', label: 'Resumes', icon: FileText },
    { to: '/candidate/notifications', label: 'Notifications', icon: Bell },
    { to: '/candidate/profile', label: 'Profile', icon: UserCircle },
  ],
  recruiter: [
    { to: '/recruiter', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/recruiter/jobs', label: 'My jobs', icon: Briefcase, end: true },
    { to: '/recruiter/jobs/new', label: 'Post a job', icon: PlusCircle },
    { to: '/recruiter/questions', label: 'Question bank', icon: HelpCircle },
    { to: '/recruiter/interviews', label: 'Interviews', icon: CalendarClock },
    { to: '/recruiter/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/recruiter/notifications', label: 'Notifications', icon: Bell },
    { to: '/recruiter/profile', label: 'Company profile', icon: UserCircle },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: ShieldCheck, end: true },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/jobs', label: 'Jobs', icon: Briefcase },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/admin/activity', label: 'Activity log', icon: ScrollText },
    { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [location.pathname]);

  const out = async () => { await logout(); navigate('/login', { replace: true }); };

  return (
    <div className="dl">
      <aside className={`dl__side ${open ? 'is-open' : ''}`}>
        <div className="dl__brand"><Logo to={`/${user.role}`} light /></div>
        <nav aria-label="Main">
          {NAV[user.role].map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `dl__link ${isActive ? 'is-active' : ''}`}>
              <Icon size={17} aria-hidden /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <button className="dl__link dl__logout" onClick={out}><LogOut size={17} aria-hidden /><span>Sign out</span></button>
      </aside>
      {open && <div className="dl__scrim" onClick={() => setOpen(false)} />}

      <div className="dl__main">
        <header className="dl__top">
          <button className="dl__menu" onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close menu' : 'Open menu'}>{open ? <X size={20} /> : <Menu size={20} />}</button>
          <div className="dl__spacer" />
          <NotificationBell />
          {/* candidates and recruiters open their profile page from here; admins have no profile page */}
          {user.role === 'admin' ? (
            <div className="dl__user">
              <span className="dl__avatar" aria-hidden>{initials(user.name)}</span>
              <div><p className="dl__name">{user.name}</p><p className="dl__role">{user.role}</p></div>
            </div>
          ) : (
            <Link to={`/${user.role}/profile`} className="dl__user dl__user--link" aria-label="Open my profile">
              <span className="dl__avatar" aria-hidden>{initials(user.name)}</span>
              <div><p className="dl__name">{user.name}</p><p className="dl__role">{user.role}</p></div>
            </Link>
          )}
        </header>
        <main className="dl__content">
          {!user.isEmailVerified && user.role !== 'admin' && (
            <div className="dl__verify" role="status">Please verify your email. We sent a link to {user.email}.</div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
