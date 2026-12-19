import { Link } from 'react-router-dom';
import { ShieldCheck, Sparkles, Workflow } from 'lucide-react';
import Logo from '../common/Logo';
import './AuthLayout.css';

const points = [
  { icon: Sparkles, text: 'Transparent AI match scores with a full skills breakdown' },
  { icon: Workflow, text: 'One pipeline from application to offer' },
  { icon: ShieldCheck, text: 'Server-verified payments and proctored aptitude tests' },
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth-layout">
      <aside className="auth-layout__aside">
        <Logo light />
        <div>
          <h2>Hiring that keeps every step visible.</h2>
          <ul>
            {points.map(({ icon: Icon, text }) => (
              <li key={text}><Icon size={18} aria-hidden /><span>{text}</span></li>
            ))}
          </ul>
        </div>
        <small>© {new Date().getFullYear()} HireFlow</small>
      </aside>
      <main className="auth-layout__main">
        <div className="auth-layout__card">
          <Link to="/" className="auth-layout__back">← Back to home</Link>
          <h1>{title}</h1>
          {subtitle && <p className="auth-layout__sub">{subtitle}</p>}
          {children}
          {footer && <div className="auth-layout__footer">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
