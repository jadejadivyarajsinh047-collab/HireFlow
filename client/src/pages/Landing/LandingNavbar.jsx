import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';
import { useAuth, homeForRole } from '../../context/AuthContext';
import './LandingNavbar.css';

const links = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#features', label: 'Features' },
  { href: '#ai-matching', label: 'AI matching' },
  { href: '#workflow', label: 'Workflow' },
];

export default function LandingNavbar() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`lnav ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="container lnav__inner">
        <Logo />
        <nav className={`lnav__links ${open ? 'is-open' : ''}`} aria-label="Primary">
          {links.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}>{l.label}</a>
          ))}
          <div className="lnav__actions lnav__actions--mobile">
            {user ? <Button to={homeForRole(user.role)} size="sm">Dashboard</Button> : (
              <>
                <Link to="/login" onClick={() => setOpen(false)}>Sign in</Link>
                <Button to="/register" size="sm">Get started</Button>
              </>
            )}
          </div>
        </nav>
        <div className="lnav__actions">
          {user ? <Button to={homeForRole(user.role)} size="sm">Dashboard</Button> : (
            <>
              <Link to="/login" className="lnav__signin">Sign in</Link>
              <Button to="/register" size="sm">Get started</Button>
            </>
          )}
        </div>
        <button className="lnav__toggle" onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </header>
  );
}
