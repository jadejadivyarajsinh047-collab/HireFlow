import { Link } from 'react-router-dom';
import './Logo.css';

export default function Logo({ to = '/', light = false }) {
  return (
    <Link to={to} className={`logo ${light ? 'logo--light' : ''}`} aria-label="HireFlow home">
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
        <rect width="26" height="26" rx="6" className="logo__bg" />
        <path d="M7 8v10M7 13h6a3 3 0 0 0 3-3V8M16 13v5" className="logo__mark" />
      </svg>
      <span>HireFlow</span>
    </Link>
  );
}
