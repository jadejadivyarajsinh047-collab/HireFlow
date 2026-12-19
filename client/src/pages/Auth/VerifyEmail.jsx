import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AuthLayout from '../../components/layout/AuthLayout';
import FormAlert from '../../components/common/FormAlert';
import Button from '../../components/common/Button';
import PageLoader from '../../components/common/PageLoader';
import { useAuth, homeForRole } from '../../context/AuthContext';
import api, { errorMessage } from '../../services/api';
import './VerifyEmail.css';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const { user, refreshUser } = useAuth();
  const [state, setState] = useState(token ? 'loading' : 'error');
  const [message, setMessage] = useState(token ? '' : 'This verification link is missing its token.');

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    api.post('/auth/verify-email', { token })
      .then(() => { if (!cancelled) { setState('ok'); if (user) refreshUser().catch(() => {}); } })
      .catch((err) => { if (!cancelled) { setState('error'); setMessage(errorMessage(err)); } });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <AuthLayout title="Email verification">
      <div className="verify__body">
        {state === 'loading' && <PageLoader label="Verifying" />}
        {state === 'ok' && (
          <>
            <FormAlert type="success">Your email is verified.</FormAlert>
            <Button to={user ? homeForRole(user.role) : '/login'} size="lg">{user ? 'Go to dashboard' : 'Sign in'}</Button>
          </>
        )}
        {state === 'error' && (
          <>
            <FormAlert>{message}</FormAlert>
            <Button to={user ? homeForRole(user.role) : '/login'} variant="outline">Continue</Button>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
