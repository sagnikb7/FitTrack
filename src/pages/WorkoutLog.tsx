import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatDate } from '../utils/dates';
import { DAY_NAMES } from '../types';
import type { Route } from '../hooks/useRouter';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import SectionHeader from '../components/ui/SectionHeader';
import EmptyState from '../components/ui/EmptyState';
import styles from './WorkoutLog.module.css';

interface WorkoutLogProps {
  navigate: (route: Route, params?: Record<string, string>) => void;
}

const MAX_EXERCISE_NAMES = 3;

const WorkoutLog: React.FC<WorkoutLogProps> = ({ navigate }) => {
  const { workoutLogs, deleteWorkoutLog } = useApp();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedLogs = useMemo(
    () =>
      [...workoutLogs].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
    [workoutLogs]
  );

  const handleDelete = async (id: string) => {
    await deleteWorkoutLog(id);
    setConfirmDeleteId(null);
  };

  const formatLogDate = (dateStr: string, dayOfWeek: number): string => {
    const shortDay = DAY_NAMES[dayOfWeek].slice(0, 3);
    return `${shortDay}, ${formatDate(dateStr)}`;
  };

  const getExerciseSummary = (
    exercises: { exerciseName: string }[]
  ): string => {
    const names = exercises.map((e) => e.exerciseName);
    if (names.length <= MAX_EXERCISE_NAMES) {
      return names.join(', ');
    }
    const shown = names.slice(0, MAX_EXERCISE_NAMES).join(', ');
    return `${shown} +${names.length - MAX_EXERCISE_NAMES} more`;
  };

  if (sortedLogs.length === 0) {
    return (
      <div className={styles.page}>
        <SectionHeader title="Workout Log" />
        <EmptyState
          title="No workouts logged"
          description="Record your first workout to start building your history."
          action={
            <Button variant="primary" onClick={() => navigate('record')}>
              Record Workout
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <SectionHeader
        title="Workout Log"
        subtitle={`${sortedLogs.length} ${sortedLogs.length === 1 ? 'workout' : 'workouts'} recorded`}
      />

      <div className={styles.logList}>
        {sortedLogs.map((entry) => {
          const completedExercises = entry.exercises.filter(
            (e) => e.completed
          ).length;
          const totalExercises = entry.exercises.length;
          const totalCompletedSets = entry.exercises.reduce(
            (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
            0
          );
          const isConfirming = confirmDeleteId === entry.id;

          return (
            <Card key={entry.id} className={styles.logCard}>
              <div
                className={styles.logContent}
                onClick={() => navigate('log-detail', { id: entry.id })}
              >
                <div className={styles.logHeader}>
                  <span className={styles.logDate}>
                    {formatLogDate(entry.date, entry.dayOfWeek)}
                  </span>
                  <span className={styles.logDay}>
                    {DAY_NAMES[entry.dayOfWeek]}
                  </span>
                </div>

                <p className={styles.exerciseNames}>
                  {getExerciseSummary(
                    entry.exercises
                      .slice()
                      .sort((a, b) => a.order - b.order)
                  )}
                </p>

                <div className={styles.logStats}>
                  <span className={styles.stat}>
                    {completedExercises}/{totalExercises} exercises
                  </span>
                  <span className={styles.statDivider}>-</span>
                  <span className={styles.stat}>
                    {totalCompletedSets}{' '}
                    {totalCompletedSets === 1 ? 'set' : 'sets'}
                  </span>
                </div>
              </div>

              <div className={styles.logActions}>
                {isConfirming ? (
                  <div className={styles.confirmRow}>
                    <span className={styles.confirmText}>Delete?</span>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDelete(entry.id)}
                    >
                      Yes
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmDeleteId(null)}
                    >
                      No
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDeleteId(entry.id)}
                  >
                    Delete
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default WorkoutLog;
