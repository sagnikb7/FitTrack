import React, { useState, useEffect, useCallback } from 'react';
import { Scale, UserRound, Cake, CalendarCheck, Pencil, LogOut, Share2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import type { UserProfile } from '../types';
import type { Route } from '../hooks/useRouter';
import Button from '../components/ui/Button';
import DatePicker from '../components/ui/DatePicker';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Card from '../components/ui/Card';
import ShareCard from '../components/ShareCard';
import styles from './Profile.module.css';

interface ProfileProps {
  navigate: (route: Route, params?: Record<string, string>) => void;
}

interface FormState {
  firstName: string;
  lastName: string;
  weight: string;
  dob: string;
  gender: string;
}

interface FormErrors {
  firstName?: string;
  lastName?: string;
  weight?: string;
  dob?: string;
  gender?: string;
}

const GENDER_OPTIONS = [
  { value: '', label: 'Select gender' },
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

const Profile: React.FC<ProfileProps> = ({ navigate: _navigate }) => {
  const { profile, saveProfile } = useApp();
  const { logout } = useAuth();

  const [editing, setEditing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showShareCard, setShowShareCard] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const isOnboarding = !profile;

  const [form, setForm] = useState<FormState>({
    firstName: '',
    lastName: '',
    weight: '',
    dob: '',
    gender: '',
  });

  // Populate form when entering edit mode or on mount with existing profile
  useEffect(() => {
    if (profile && !editing) {
      setForm({
        firstName: profile.firstName,
        lastName: profile.lastName,
        weight: String(profile.weight),
        dob: profile.dob,
        gender: profile.gender,
      });
    }
  }, [profile, editing]);

  // Auto-enter form mode for onboarding
  useEffect(() => {
    if (isOnboarding) {
      setEditing(true);
    }
  }, [isOnboarding]);

  const handleChange = useCallback(
    (field: keyof FormState) =>
      (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setForm((prev) => ({ ...prev, [field]: e.target.value }));
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      },
    []
  );

  const validate = useCallback((): FormErrors => {
    const errs: FormErrors = {};
    if (!form.firstName.trim()) {
      errs.firstName = 'First name is required';
    }
    if (!form.lastName.trim()) {
      errs.lastName = 'Last name is required';
    }
    const weightNum = parseFloat(form.weight);
    if (!form.weight || isNaN(weightNum) || weightNum <= 0) {
      errs.weight = 'Enter a valid weight';
    }
    if (!form.dob) {
      errs.dob = 'Date of birth is required';
    }
    if (!form.gender) {
      errs.gender = 'Gender is required';
    }
    return errs;
  }, [form]);

  const handleSave = useCallback(async () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const now = new Date().toISOString();
    const updatedProfile: UserProfile = {
      id: profile?.id ?? '',
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      weight: parseFloat(form.weight),
      dob: form.dob,
      gender: form.gender as 'male' | 'female' | 'other',
      createdAt: profile?.createdAt ?? now,
      updatedAt: now,
    };

    await saveProfile(updatedProfile);
    setEditing(false);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 2000);
  }, [form, profile, validate, saveProfile]);

  const handleEdit = useCallback(() => {
    if (profile) {
      setForm({
        firstName: profile.firstName,
        lastName: profile.lastName,
        weight: String(profile.weight),
        dob: profile.dob,
        gender: profile.gender,
      });
    }
    setEditing(true);
    setErrors({});
  }, [profile]);

  const handleCancel = useCallback(() => {
    if (profile) {
      setEditing(false);
      setErrors({});
    }
  }, [profile]);

  const formatGender = (g: string) =>
    g.charAt(0).toUpperCase() + g.slice(1);

  const formatDisplayDate = (dob: string) => {
    const date = new Date(dob + 'T00:00:00');
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  };

  // Show form (onboarding or editing)
  if (editing || isOnboarding) {
    return (
      <div className={styles.page}>
        {isOnboarding && (
          <div className={styles.onboardingHeader}>
            <h1 className={styles.onboardingTitle}>Welcome to FitTrack</h1>
            <p className={styles.onboardingSubtitle}>
              Let's set up your profile
            </p>
          </div>
        )}

        {!isOnboarding && (
          <div className={styles.formHeader}>
            <h2 className={styles.formTitle}>Edit Profile</h2>
            <Button variant="ghost" size="sm" onClick={handleCancel}>
              Cancel
            </Button>
          </div>
        )}

        <Card className={styles.formCard} variant="elevated">
          <div className={styles.form}>
            <div className={styles.formRow}>
              <Input
                label="First name"
                type="text"
                value={form.firstName}
                onChange={handleChange('firstName')}
                error={errors.firstName}
                placeholder="John"
                required
                autoComplete="given-name"
              />
              <Input
                label="Last name"
                type="text"
                value={form.lastName}
                onChange={handleChange('lastName')}
                error={errors.lastName}
                placeholder="Doe"
                required
                autoComplete="family-name"
              />
            </div>

            <div className={styles.formRow}>
              <Input
                label="Weight (kg)"
                type="number"
                value={form.weight}
                onChange={handleChange('weight')}
                error={errors.weight}
                placeholder="70"
                min="1"
                step="0.1"
                required
              />
              <Select
                label="Gender"
                options={GENDER_OPTIONS}
                value={form.gender}
                onChange={handleChange('gender')}
                error={errors.gender}
                required
              />
            </div>

            <DatePicker
              label="Date of Birth"
              value={form.dob}
              onChange={(val) => {
                setForm((prev) => ({ ...prev, dob: val }));
                setErrors((prev) => ({ ...prev, dob: undefined }));
              }}
              error={errors.dob}
              required
              maxDate={new Date()}
            />

            <div className={styles.formActions}>
              <Button variant="primary" fullWidth onClick={handleSave}>
                {isOnboarding ? 'Get Started' : 'Save'}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  // Show profile display
  const initials = `${profile!.firstName[0]}${profile!.lastName[0]}`.toUpperCase();

  return (
    <div className={styles.page}>
      {showSuccess && (
        <div className={styles.toast}>Saved!</div>
      )}

      <Card className={styles.profileCard} variant="elevated">
        <div className={styles.profileHeader}>
          <div className={styles.avatar}>
            <span className={styles.avatarText}>{initials}</span>
          </div>
          <div className={styles.profileHeaderText}>
            <h1 className={styles.profileName}>
              {profile!.firstName} {profile!.lastName}
            </h1>
            <span className={styles.memberSince}>
              <CalendarCheck size={13} />
              Member since {formatDisplayDate(profile!.createdAt.split('T')[0])}
            </span>
          </div>
          <button className={styles.editButton} onClick={handleEdit} aria-label="Edit profile">
            <Pencil size={16} />
          </button>
        </div>

        <div className={styles.divider} />

        <div className={styles.infoGrid}>
          <div className={styles.infoItem}>
            <div className={styles.infoIconWrap}>
              <Scale size={16} />
            </div>
            <div className={styles.infoText}>
              <span className={styles.infoLabel}>Weight</span>
              <span className={styles.infoValueMono}>{profile!.weight} kg</span>
            </div>
          </div>
          <div className={styles.infoItem}>
            <div className={styles.infoIconWrap}>
              <UserRound size={16} />
            </div>
            <div className={styles.infoText}>
              <span className={styles.infoLabel}>Gender</span>
              <span className={styles.infoValue}>
                {formatGender(profile!.gender)}
              </span>
            </div>
          </div>
          <div className={styles.infoItem}>
            <div className={styles.infoIconWrap}>
              <Cake size={16} />
            </div>
            <div className={styles.infoText}>
              <span className={styles.infoLabel}>Date of Birth</span>
              <span className={styles.infoValue}>
                {formatDisplayDate(profile!.dob)}
              </span>
            </div>
          </div>
        </div>
      </Card>

      <Button variant="secondary" fullWidth onClick={() => setShowShareCard(true)}>
        <Share2 size={16} />
        Share Stats
      </Button>

      <div className={styles.logoutSection}>
        <Button variant="danger" fullWidth onClick={logout}>
          <LogOut size={16} />
          Log Out
        </Button>
      </div>

      <ShareCard open={showShareCard} onClose={() => setShowShareCard(false)} />
    </div>
  );
};

export default Profile;
