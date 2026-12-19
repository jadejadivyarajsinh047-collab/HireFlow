import { Link } from 'react-router-dom';
import Logo from '../common/Logo';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          <Logo light />
          <p>AI-assisted recruitment for modern hiring teams.</p>
        </div>
        <nav aria-label="Product">
          <h4>Product</h4>
          <a href="#features">Features</a>
          <a href="#ai-matching">AI matching</a>
          <a href="#workflow">Workflow</a>
        </nav>
        <nav aria-label="Get started">
          <h4>Get started</h4>
          <Link to="/register?role=candidate">For candidates</Link>
          <Link to="/register?role=recruiter">For recruiters</Link>
          <Link to="/login">Sign in</Link>
        </nav>
      </div>
      <div className="container footer__bar">© {new Date().getFullYear()} HireFlow. All rights reserved.</div>
    </footer>
  );
}
