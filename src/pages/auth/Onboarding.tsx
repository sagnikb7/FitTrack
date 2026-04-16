import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import DatePicker from '../../components/ui/DatePicker';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import styles from './Auth.module.css';

export default function Onboarding() {
  const { completeOnboarding } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [weight, setWeight] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const genderOptions = [
    { value: '', label: 'Select gender' },
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
    { value: 'other', label: 'Other' },
    { value: 'prefer-not-to-say', label: 'Prefer not to say' },
  ];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const weightNum = parseFloat(weight);
    if (!firstName.trim() || !lastName.trim() || !dob || !gender || !weight || isNaN(weightNum) || weightNum <= 0) {
      setError('All fields are required');
      return;
    }

    setLoading(true);
    const err = await completeOnboarding({ firstName, lastName, dob, gender, weight: weightNum });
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
          <p className={styles.logoSubtitle}>Tell us about yourself</p>
        </div>

        <Card variant="elevated" className={styles.card}>
          <h2 className={styles.cardTitle}>Complete your profile</h2>
          <form className={styles.form} onSubmit={handleSubmit}>
            {error && <div className={styles.error}>{error}</div>}
            <Input
              label="First name"
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="John"
              required
              autoComplete="given-name"
            />
            <Input
              label="Last name"
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Doe"
              required
              autoComplete="family-name"
            />
            <DatePicker
              label="Date of birth"
              value={dob}
              onChange={(val) => setDob(val)}
              required
              maxDate={new Date()}
            />
            <Select
              label="Gender"
              options={genderOptions}
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              required
            />
            <Input
              label="Weight (kg)"
              type="number"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="70"
              min="1"
              step="0.1"
              required
            />
            <div className={styles.submitArea}>
              <Button type="submit" fullWidth size="lg" disabled={loading}>
                {loading ? 'Saving...' : 'Continue'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
