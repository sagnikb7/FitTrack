import React, { useMemo, useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { formatDate, getCurrentWeekId, getWeekDates } from '../utils/dates';
import { DAY_NAMES } from '../types';
import type { Route } from '../hooks/useRouter';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import SectionHeader from '../components/ui/SectionHeader';
import EmptyState from '../components/ui/EmptyState';
import styles from './WorkoutLog.module.css';

type LogFilter = 'week' | 'month' | '3months';

const FILTER_LABELS: Record<LogFilter, string> = {
  week: 'This Week',
  month: 'This Month',
  '3months': 'Past 3 Months',
};

function getFilterRange(filter: LogFilter): { from: string; to: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const todayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  switch (filter) {
    case 'week': {
      const weekStart = getCurrentWeekId();
      const weekDates = getWeekDates(weekStart);
      return { from: weekDates[0], to: todayStr };
    }
    case 'month': {
      const lastDay = new Date(year, month + 1, 0).getDate();
      const m = String(month + 1).padStart(2, '0');
      return { from: `${year}-${m}-01`, to: `${year}-${m}-${String(lastDay).padStart(2, '0')}` };
    }
    case '3months': {
      const startDate = new Date(year, month - 2, 1);
      const sYear = startDate.getFullYear();
      const sMonth = String(startDate.getMonth() + 1).padStart(2, '0');
      const lastDay = new Date(year, month + 1, 0).getDate();
      const eMonth = String(month + 1).padStart(2, '0');
      return { from: `${sYear}-${sMonth}-01`, to: `${year}-${eMonth}-${String(lastDay).padStart(2, '0')}` };
    }
  }
}

interface WorkoutLogProps {
  navigate: (route: Route, params?: Record<string, string>) => void;
}

const MAX_EXERCISE_NAMES = 3;

const WorkoutLog: React.FC<WorkoutLogProps> = ({ navigate }) => {
  const { workoutLogs, deleteWorkoutLog, loadWorkoutLogs } = useApp();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<LogFilter>('month');

  useEffect(() => {
    const { from, to } = getFilterRange(activeFilter);
    loadWorkoutLogs(from, to);
  }, [activeFilter, loadWorkoutLogs]);

  // Restore current month data when leaving the page
  useEffect(() => {
    return () => {
      loadWorkoutLogs();
    };
  }, [loadWorkoutLogs]);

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

  const filterChips = (
    <div className={styles.filterChips}>
      {(Object.keys(FILTER_LABELS) as LogFilter[]).map((key) => (
        <button
          key={key}
          className={`${styles.chip} ${activeFilter === key ? styles.chipActive : ''}`}
          onClick={() => setActiveFilter(key)}
        >
          {FILTER_LABELS[key]}
        </button>
      ))}
    </div>
  );

  if (sortedLogs.length === 0) {
    return (
      <div className={styles.page}>
        <SectionHeader title="Workout Log" />
        {filterChips}
        <EmptyState
          title="No workouts found"
          description={`No workouts in this period. Try a different filter or record a new workout.`}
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
      {filterChips}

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
