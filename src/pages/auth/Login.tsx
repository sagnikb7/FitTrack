import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { Route } from '../../hooks/useRouter';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import styles from './Auth.module.css';

interface LoginProps {
  navigate: (route: Route) => void;
}

export default function Login({ navigate }: LoginProps) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const err = await login(email, password);
    if (err) {
      setError(err);
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.logoArea}>
          <h1 className={styles.logo}>
            <span className={styles.logoAccent}>Fit</span>Track
          </h1>
          <p className={styles.logoSubtitle}>Track your gains</p>
        </div>

        <Card variant="elevated" className={styles.card}>
          <h2 className={styles.cardTitle}>Sign in</h2>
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
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              className={styles.forgotLink}
              onClick={() => navigate('forgot-password')}
            >
              Forgot password?
            </button>
            <div className={styles.submitArea}>
              <Button type="submit" fullWidth size="lg" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign in'}
              </Button>
            </div>
          </form>
          <div className={styles.footer}>
            Don't have an account?{' '}
            <button className={styles.link} onClick={() => navigate('register')}>
              Create one
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
