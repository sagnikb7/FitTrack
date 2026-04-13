import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { Route } from '../../hooks/useRouter';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import styles from './Auth.module.css';

interface ResetPasswordProps {
  navigate: (route: Route) => void;
  params: Record<string, string>;
}

export default function ResetPassword({ navigate, params }: ResetPasswordProps) {
  const { resetPassword } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const token = params.token || '';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (!token) {
      setError('Invalid reset link — no token found');
      return;
    }

    setLoading(true);
    const result = await resetPassword(token, password);
    if (result.error) {
      setError(result.error);
    } else {
      setSuccess(true);
    }
    setLoading(false);
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.logoArea}>
          <h1 className={styles.logo}>
            <span className={styles.logoAccent}>Fit</span>Track
          </h1>
        </div>

        <Card variant="elevated" className={styles.card}>
          <h2 className={styles.cardTitle}>New password</h2>

          {success ? (
            <>
              <div className={styles.success}>
                Password reset successful. You can now sign in with your new password.
              </div>
              <div className={styles.footer}>
                <button className={styles.link} onClick={() => navigate('login')}>
                  Sign in
                </button>
              </div>
            </>
          ) : (
            <>
              <form className={styles.form} onSubmit={handleSubmit}>
                {error && <div className={styles.error}>{error}</div>}
                <Input
                  label="New password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  required
                  autoComplete="new-password"
                />
                <Input
                  label="Confirm new password"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Repeat your password"
                  required
                  autoComplete="new-password"
                />
                <div className={styles.submitArea}>
                  <Button type="submit" fullWidth size="lg" disabled={loading}>
                    {loading ? 'Resetting...' : 'Reset password'}
                  </Button>
                </div>
              </form>
              <div className={styles.footer}>
                <button className={styles.link} onClick={() => navigate('login')}>
                  Back to sign in
                </button>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
