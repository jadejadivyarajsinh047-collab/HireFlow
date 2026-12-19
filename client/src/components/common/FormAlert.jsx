import { AlertCircle, CheckCircle2 } from 'lucide-react';
import './FormAlert.css';

export default function FormAlert({ type = 'error', children }) {
  if (!children) return null;
  const Icon = type === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <div className={`form-alert form-alert--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon size={16} aria-hidden /><span>{children}</span>
    </div>
  );
}
