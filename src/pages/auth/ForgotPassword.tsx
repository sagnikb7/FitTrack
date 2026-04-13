import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { Route } from '../../hooks/useRouter';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import styles from './Auth.module.css';

interface ForgotPasswordProps {
  navigate: (route: Route) => void;
}

export default function ForgotPassword({ navigate }: ForgotPasswordProps) {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await forgotPassword(email);
    if (result.error) {
      setError(result.error);
    } else {
      setSent(true);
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
          <h2 className={styles.cardTitle}>Reset password</h2>

          {sent ? (
            <>
              <div className={styles.success}>
                If that email is registered, you'll receive a reset link shortly. Check your inbox.
              </div>
              <div className={styles.footer}>
                <button className={styles.link} onClick={() => navigate('login')}>
                  Back to sign in
                </button>
              </div>
            </>
          ) : (
            <>
              <form className={styles.form} onSubmit={handleSubmit}>
                {error && <div className={styles.error}>{error}</div>}
                <Input
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                />
                <div className={styles.submitArea}>
                  <Button type="submit" fullWidth size="lg" disabled={loading}>
                    {loading ? 'Sending...' : 'Send reset link'}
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
