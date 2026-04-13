import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatDate } from '../utils/dates';
import { DAY_NAMES } from '../types';
import type { Route } from '../hooks/useRouter';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import SectionHeader from '../components/ui/SectionHeader';
import styles from './LogDetail.module.css';

interface LogDetailProps {
  navigate: (route: Route, params?: Record<string, string>) => void;
  params: Record<string, string>;
}

const LogDetail: React.FC<LogDetailProps> = ({ navigate, params }) => {
  const { workoutLogs, deleteWorkoutLog } = useApp();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const entry = useMemo(
    () => workoutLogs.find((l) => l.id === params.id) ?? null,
    [workoutLogs, params.id]
  );

  const duration = useMemo(() => {
    if (!entry?.startedAt || !entry?.completedAt) return null;
    const start = new Date(entry.startedAt).getTime();
    const end = new Date(entry.completedAt).getTime();
    const diffMs = end - start;
    if (diffMs <= 0) return null;
    const totalMinutes = Math.floor(diffMs / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  }, [entry]);

  const sortedExercises = useMemo(() => {
    if (!entry) return [];
    return [...entry.exercises].sort((a, b) => a.order - b.order);
  }, [entry]);

  const handleDelete = async () => {
    if (!entry) return;
    await deleteWorkoutLog(entry.id);
    navigate('log');
  };

  if (!entry) {
    return (
      <div className={styles.page}>
        <Button variant="ghost" size="sm" onClick={() => navigate('log')}>
          Back to Log
        </Button>
        <div className={styles.notFound}>
          <p className={styles.notFoundText}>Workout not found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Button variant="ghost" size="sm" onClick={() => navigate('log')}>
        Back to Log
      </Button>

      <div className={styles.header}>
        <h1 className={styles.title}>
          {DAY_NAMES[entry.dayOfWeek]}, {formatDate(entry.date)}
        </h1>
        {duration && <p className={styles.duration}>Duration: {duration}</p>}
      </div>

      {entry.notes && (
        <Card className={styles.notesCard}>
          <p className={styles.notesLabel}>Notes</p>
          <p className={styles.notesText}>{entry.notes}</p>
        </Card>
      )}

      <SectionHeader
        title="Exercises"
        subtitle={`${sortedExercises.length} ${sortedExercises.length === 1 ? 'exercise' : 'exercises'}`}
      />

      <div className={styles.exerciseList}>
        {sortedExercises.map((exercise) => (
          <Card key={exercise.id} className={styles.exerciseCard}>
            <div className={styles.exerciseHeader}>
              <h3 className={styles.exerciseName}>{exercise.exerciseName}</h3>
              <div className={styles.badges}>
                <Badge variant={exercise.wasPlanned ? 'default' : 'accent'}>
                  {exercise.wasPlanned ? 'Planned' : 'Added'}
                </Badge>
                <Badge variant={exercise.completed ? 'success' : 'muted'}>
                  {exercise.completed ? 'Completed' : 'Skipped'}
                </Badge>
              </div>
            </div>

            {exercise.sets.length > 0 && (
              <div className={styles.setsTable}>
                <div className={styles.setsHeaderRow}>
                  <span className={styles.setsHeaderCell}>Set</span>
                  <span className={styles.setsHeaderCell}>Reps</span>
                  <span className={styles.setsHeaderCell}>Weight (kg)</span>
                  <span className={styles.setsHeaderCellCheck}>Done</span>
                </div>
                {exercise.sets.map((set, i) => (
                  <div
                    key={i}
                    className={[
                      styles.setsRow,
                      set.completed ? '' : styles.setsRowSkipped,
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <span className={styles.setsCell}>{i + 1}</span>
                    <span className={styles.setsCell}>
                      {set.reps !== null ? set.reps : '--'}
                    </span>
                    <span className={styles.setsCell}>
                      {set.weight !== null ? set.weight : '--'}
                    </span>
                    <span className={styles.setsCellCheck}>
                      <span
                        className={
                          set.completed
                            ? styles.checkCompleted
                            : styles.checkSkipped
                        }
                      >
                        {set.completed ? '\u2713' : '\u2013'}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>

      <div className={styles.dangerZone}>
        {confirmDelete ? (
          <div className={styles.confirmRow}>
            <span className={styles.confirmText}>
              Delete this workout permanently?
            </span>
            <div className={styles.confirmActions}>
              <Button variant="danger" size="sm" onClick={handleDelete}>
                Delete
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="danger"
            fullWidth
            onClick={() => setConfirmDelete(true)}
          >
            Delete Workout
          </Button>
        )}
      </div>
    </div>
  );
};

export default LogDetail;
