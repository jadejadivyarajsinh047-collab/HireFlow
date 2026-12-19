import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout from '../../components/layout/AuthLayout';
import Field from '../../components/common/Field';
import Button from '../../components/common/Button';
import FormAlert from '../../components/common/FormAlert';
import api, { errorMessage } from '../../services/api';
import './ResetPassword.css';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    const e = {};
    if (password.length < 8) e.password = 'Use at least 8 characters';
    else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) e.password = 'Include a letter and a number';
    if (confirm !== password) e.confirm = 'Passwords do not match';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      navigate('/login', { replace: true });
    } catch (err) { setServerError(errorMessage(err)); }
    finally { setBusy(false); }
  };

  if (!token) {
    return (
      <AuthLayout title="Link not valid" subtitle="This reset link is missing its token." footer={<Link to="/forgot-password">Request a new link</Link>} />
    );
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="You’ll be signed out of all other devices." footer={<Link to="/login">Back to sign in</Link>}>
      <form className="reset__form" onSubmit={submit} noValidate>
        <FormAlert>{serverError}</FormAlert>
        <Field label="New password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        <Field label="Confirm password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
        <Button type="submit" loading={busy} size="lg">Update password</Button>
      </form>
    </AuthLayout>
  );
}
