import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import './Button.css';

export default function Button({
  variant = 'primary', size = 'md', to, loading = false, disabled = false,
  icon: Icon, children, className = '', type = 'button', ...rest
}) {
  const cls = `btn btn--${variant} btn--${size} ${className}`.trim();
  const content = (
    <>
      {loading ? <Loader2 size={16} className="btn__spin" aria-hidden /> : Icon && <Icon size={16} aria-hidden />}
      {children}
    </>
  );
  if (to) return <Link to={to} className={cls} {...rest}>{content}</Link>;
  return (
    <button type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  );
}
