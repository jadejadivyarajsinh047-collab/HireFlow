import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../../components/layout/AuthLayout';
import Field from '../../components/common/Field';
import Button from '../../components/common/Button';
import FormAlert from '../../components/common/FormAlert';
import api, { errorMessage } from '../../services/api';
import './ForgotPassword.css';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (ev) => {
    ev.preventDefault();
    setError(''); setDone('');
    if (!/^\S+@\S+\.\S+$/.test(email)) { setError('Enter a valid email address'); return; }
    setBusy(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      setDone(data.message);
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email and we’ll send you a reset link."
      footer={<Link to="/login">Back to sign in</Link>}
    >
      <form className="forgot__form" onSubmit={submit} noValidate>
        <FormAlert>{error}</FormAlert>
        <FormAlert type="success">{done}</FormAlert>
        <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Button type="submit" loading={busy} size="lg">Send reset link</Button>
      </form>
    </AuthLayout>
  );
}
