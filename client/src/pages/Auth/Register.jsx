import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Briefcase, UserRound } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import Field from '../../components/common/Field';
import Button from '../../components/common/Button';
import FormAlert from '../../components/common/FormAlert';
import { useAuth, homeForRole } from '../../context/AuthContext';
import { errorMessage, fieldErrors } from '../../services/api';
import './Register.css';

const roles = [
  { value: 'candidate', label: 'I’m looking for work', icon: UserRound },
  { value: 'recruiter', label: 'I’m hiring', icon: Briefcase },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    name: '', email: '', password: '', companyName: '',
    role: params.get('role') === 'recruiter' ? 'recruiter' : 'candidate',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email address';
    if (form.password.length < 8) e.password = 'Use at least 8 characters';
    else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) e.password = 'Include a letter and a number';
    if (form.role === 'recruiter' && !form.companyName.trim()) e.companyName = 'Enter your company name';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;
    setBusy(true);
    try {
      const payload = { name: form.name.trim(), email: form.email.trim(), password: form.password, role: form.role };
      if (form.role === 'recruiter') payload.companyName = form.companyName.trim();
      const user = await register(payload);
      navigate(homeForRole(user.role), { replace: true });
    } catch (err) {
      setErrors((prev) => ({ ...prev, ...fieldErrors(err) }));
      setServerError(errorMessage(err));
    } finally { setBusy(false); }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start in minutes. No credit card required."
      footer={<>Already have an account? <Link to="/login">Sign in</Link></>}
    >
      <form className="register__form" onSubmit={submit} noValidate>
        <div className="register__roles" role="radiogroup" aria-label="Account type">
          {roles.map(({ value, label, icon: Icon }) => (
            <button
              key={value} type="button" role="radio" aria-checked={form.role === value}
              className={`register__role ${form.role === value ? 'is-active' : ''}`}
              onClick={() => setForm((f) => ({ ...f, role: value }))}
            >
              <Icon size={18} aria-hidden /><span>{label}</span>
            </button>
          ))}
        </div>
        <FormAlert>{serverError}</FormAlert>
        <Field label="Full name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
        {form.role === 'recruiter' && (
          <Field label="Company name" autoComplete="organization" value={form.companyName} onChange={set('companyName')} error={errors.companyName} />
        )}
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
        <Field label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} hint="At least 8 characters with a letter and a number." />
        <Button type="submit" loading={busy} size="lg">Create account</Button>
      </form>
    </AuthLayout>
  );
}
