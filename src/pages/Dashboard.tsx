import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { getCurrentWeekId, formatDate, getDayOfWeek } from '../utils/dates';
import { DAY_NAMES } from '../types';
import type { Route } from '../hooks/useRouter';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import styles from './Dashboard.module.css';

interface DashboardProps {
  navigate: (route: Route, params?: Record<string, string>) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ navigate }) => {
  const { profile, schedules, workoutLogs } = useApp();

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const todayDayIndex = useMemo(() => getDayOfWeek(todayStr), [todayStr]);
  const currentWeekId = useMemo(() => getCurrentWeekId(), []);

  const currentSchedule = useMemo(
    () => schedules.find((s) => s.weekId === currentWeekId),
    [schedules, currentWeekId]
  );

  const todayPlan = useMemo(() => {
    if (!currentSchedule) return null;
    return currentSchedule.days.find((d) => d.dayOfWeek === todayDayIndex) ?? null;
  }, [currentSchedule, todayDayIndex]);

  const hasExercisesToday = todayPlan && todayPlan.exercises.length > 0;

  const recentWorkouts = useMemo(() => workoutLogs.slice(0, 3), [workoutLogs]);

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.greeting}>
          {profile ? `Hey, ${profile.firstName}` : 'Welcome'}
        </h1>
        <p className={styles.date}>
          {DAY_NAMES[todayDayIndex]}, {formatDate(todayStr)}
        </p>
      </div>

      {/* Primary action */}
      <Button
        variant="primary"
        size="lg"
        fullWidth
        onClick={() => navigate('record')}
      >
        Record Workout
      </Button>

      {/* Today's plan */}
      <Card className={styles.todayCard}>
        <div className={styles.todayHeader}>
          <h2 className={styles.todayTitle}>Today</h2>
          {!currentSchedule && (
            <Button variant="ghost" size="sm" onClick={() => navigate('planner')}>
              Plan week
            </Button>
          )}
        </div>
        {hasExercisesToday ? (
          <div className={styles.exerciseList}>
            {todayPlan.exercises
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((ex) => (
                <div key={ex.id} className={styles.exerciseItem}>
                  <span className={styles.exerciseName}>{ex.exerciseName}</span>
                  <span className={styles.exerciseSets}>
                    {ex.sets.length} {ex.sets.length === 1 ? 'set' : 'sets'}
                  </span>
                </div>
              ))}
          </div>
        ) : (
          <p className={styles.restDay}>
            {currentSchedule ? 'Rest day' : 'No plan for this week yet'}
          </p>
        )}
      </Card>

      {/* Recent workouts */}
      {recentWorkouts.length > 0 && (
        <div className={styles.recentSection}>
          <div className={styles.recentSectionHeader}>
            <h2 className={styles.sectionTitle}>Recent</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('log')}>
              View all
            </Button>
          </div>
          <div className={styles.recentList}>
            {recentWorkouts.map((log) => (
              <Card
                key={log.id}
                className={styles.recentCard}
                onClick={() => navigate('log-detail', { id: log.id })}
              >
                <div className={styles.recentHeader}>
                  <span className={styles.recentDate}>{formatDate(log.date)}</span>
                  <span className={styles.recentCount}>
                    {log.exercises.length} {log.exercises.length === 1 ? 'exercise' : 'exercises'}
                  </span>
                </div>
                <p className={styles.recentExercises}>
                  {log.exercises
                    .slice()
                    .sort((a, b) => a.order - b.order)
                    .map((e) => e.exerciseName)
                    .join(' / ')}
                </p>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
