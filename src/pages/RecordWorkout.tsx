import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useApp } from '../context/AppContext';
import {
  getWeekStartDate,
  getDayOfWeek,
  formatDate,
  generateId,
} from '../utils/dates';
import { DAY_NAMES } from '../types';
import type { RecordedExercise, RecordedSet, ExerciseDefinition } from '../types';
import type { Route } from '../hooks/useRouter';
import Button from '../components/ui/Button';
import DatePicker from '../components/ui/DatePicker';
import Input from '../components/ui/Input';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import SectionHeader from '../components/ui/SectionHeader';
import EmptyState from '../components/ui/EmptyState';
import Textarea from '../components/ui/Textarea';
import styles from './RecordWorkout.module.css';

interface RecordWorkoutProps {
  navigate: (route: Route, params?: Record<string, string>) => void;
}

function getTodayStr(): string {
  return new Date().toISOString().split('T')[0];
}

function parseRepsTarget(targetReps: string): number | null {
  // "8-10" => 8 (use lower bound), "12" => 12
  const match = targetReps.match(/^(\d+)/);
  return match ? parseInt(match[1], 10) : null;
}

const RecordWorkout: React.FC<RecordWorkoutProps> = ({ navigate }) => {
  const {
    getScheduleByWeekId,
    getAllExercises,
    addCustomExercise,
    saveWorkoutLog,
  } = useApp();

  const [selectedDate, setSelectedDate] = useState(getTodayStr);
  const [exercises, setExercises] = useState<RecordedExercise[]>([]);
  const [notes, setNotes] = useState('');
  const [startedAt] = useState(() => new Date().toISOString());
  const [showSaved, setShowSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Add exercise panel state
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [customExerciseName, setCustomExerciseName] = useState('');
  const searchRef = useRef<HTMLDivElement>(null);

  const dayOfWeek = useMemo(() => getDayOfWeek(selectedDate), [selectedDate]);
  const dayName = DAY_NAMES[dayOfWeek];

  // Load planned exercises when date changes
  useEffect(() => {
    const dateObj = new Date(selectedDate + 'T00:00:00');
    const weekId = getWeekStartDate(dateObj);
    const schedule = getScheduleByWeekId(weekId);

    if (schedule) {
      const dayPlan = schedule.days.find((d) => d.dayOfWeek === dayOfWeek);
      if (dayPlan && dayPlan.exercises.length > 0) {
        const recorded: RecordedExercise[] = dayPlan.exercises
          .slice()
          .sort((a, b) => a.order - b.order)
          .map((pe, index) => ({
            id: generateId(),
            exerciseId: pe.exerciseId,
            exerciseName: pe.exerciseName,
            wasPlanned: true,
            completed: false,
            order: index,
            sets: pe.sets.map((ps) => ({
              reps: parseRepsTarget(ps.targetReps),
              weight: ps.targetWeight ?? null,
              completed: false,
            })),
          }));
        setExercises(recorded);
        setIsDirty(false);
        return;
      }
    }

    setExercises([]);
    setIsDirty(false);
  }, [selectedDate, dayOfWeek, getScheduleByWeekId]);

  // Close search results on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearchResults(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // All exercises for search
  const allExercises = useMemo(() => getAllExercises(), [getAllExercises]);

  const filteredExercises = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    // Exclude exercises already in the workout
    const existingIds = new Set(exercises.map((e) => e.exerciseId));
    return allExercises
      .filter(
        (ex) =>
          !existingIds.has(ex.id) &&
          (ex.name.toLowerCase().includes(q) ||
            ex.category.toLowerCase().includes(q))
      )
      .slice(0, 20);
  }, [searchQuery, allExercises, exercises]);

  const markDirty = useCallback(() => setIsDirty(true), []);

  // --- Exercise-level operations ---
  const toggleExerciseCompleted = useCallback(
    (exerciseId: string) => {
      setExercises((prev) =>
        prev.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          const newCompleted = !ex.completed;
          return {
            ...ex,
            completed: newCompleted,
            sets: ex.sets.map((s) => ({ ...s, completed: newCompleted })),
          };
        })
      );
      markDirty();
    },
    [markDirty]
  );

  const removeExercise = useCallback(
    (exerciseId: string, wasPlanned: boolean) => {
      if (wasPlanned) {
        const confirmed = window.confirm(
          'This is a planned exercise. Are you sure you want to remove it?'
        );
        if (!confirmed) return;
      }
      setExercises((prev) => prev.filter((ex) => ex.id !== exerciseId));
      markDirty();
    },
    [markDirty]
  );

  // --- Set-level operations ---
  const updateSetReps = useCallback(
    (exerciseId: string, setIndex: number, value: string) => {
      setExercises((prev) =>
        prev.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          const newSets = [...ex.sets];
          newSets[setIndex] = {
            ...newSets[setIndex],
            reps: value === '' ? null : parseInt(value, 10) || null,
          };
          return { ...ex, sets: newSets };
        })
      );
      markDirty();
    },
    [markDirty]
  );

  const updateSetWeight = useCallback(
    (exerciseId: string, setIndex: number, value: string) => {
      setExercises((prev) =>
        prev.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          const newSets = [...ex.sets];
          newSets[setIndex] = {
            ...newSets[setIndex],
            weight: value === '' ? null : parseFloat(value) || null,
          };
          return { ...ex, sets: newSets };
        })
      );
      markDirty();
    },
    [markDirty]
  );

  const toggleSetCompleted = useCallback(
    (exerciseId: string, setIndex: number) => {
      setExercises((prev) =>
        prev.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          const newSets = [...ex.sets];
          newSets[setIndex] = {
            ...newSets[setIndex],
            completed: !newSets[setIndex].completed,
          };
          // Auto-update exercise completed status
          const allSetsCompleted = newSets.every((s) => s.completed);
          return { ...ex, sets: newSets, completed: allSetsCompleted };
        })
      );
      markDirty();
    },
    [markDirty]
  );

  const addSet = useCallback(
    (exerciseId: string) => {
      setExercises((prev) =>
        prev.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          const lastSet = ex.sets[ex.sets.length - 1];
          const newSet: RecordedSet = {
            reps: lastSet?.reps ?? null,
            weight: lastSet?.weight ?? null,
            completed: false,
          };
          return { ...ex, sets: [...ex.sets, newSet], completed: false };
        })
      );
      markDirty();
    },
    [markDirty]
  );

  const removeSet = useCallback(
    (exerciseId: string, setIndex: number) => {
      setExercises((prev) =>
        prev.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          if (ex.sets.length <= 1) return ex; // keep at least 1 set
          const newSets = ex.sets.filter((_, i) => i !== setIndex);
          const allSetsCompleted =
            newSets.length > 0 && newSets.every((s) => s.completed);
          return { ...ex, sets: newSets, completed: allSetsCompleted };
        })
      );
      markDirty();
    },
    [markDirty]
  );

  // --- Add exercise ---
  const addExerciseFromDefinition = useCallback(
    (exDef: ExerciseDefinition) => {
      const newExercise: RecordedExercise = {
        id: generateId(),
        exerciseId: exDef.id,
        exerciseName: exDef.name,
        wasPlanned: false,
        completed: false,
        order: exercises.length,
        sets: [{ reps: null, weight: null, completed: false }],
      };
      setExercises((prev) => [...prev, newExercise]);
      setSearchQuery('');
      setShowSearchResults(false);
      setShowAddPanel(false);
      markDirty();
    },
    [exercises.length, markDirty]
  );

  const addNewCustomExercise = useCallback(async () => {
    const name = customExerciseName.trim();
    if (!name) return;

    const newDef: ExerciseDefinition = {
      id: generateId(),
      name,
      category: 'compound',
      isCustom: true,
    };

    await addCustomExercise(newDef);
    addExerciseFromDefinition(newDef);
    setCustomExerciseName('');
  }, [customExerciseName, addCustomExercise, addExerciseFromDefinition]);

  // --- Save ---
  const handleSave = useCallback(async () => {
    if (exercises.length === 0) return;
    setSaving(true);

    const entry = {
      id: generateId(),
      date: selectedDate,
      dayOfWeek,
      exercises: exercises.map((ex, i) => ({ ...ex, order: i })),
      notes: notes.trim() || undefined,
      startedAt,
      completedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    await saveWorkoutLog(entry);
    setSaving(false);
    setShowSaved(true);
    setIsDirty(false);

    setTimeout(() => {
      setShowSaved(false);
      navigate('log');
    }, 1200);
  }, [exercises, selectedDate, dayOfWeek, notes, startedAt, saveWorkoutLog, navigate]);

  // --- Discard ---
  const handleDiscard = useCallback(() => {
    if (isDirty) {
      const confirmed = window.confirm(
        'You have unsaved changes. Are you sure you want to discard this workout?'
      );
      if (!confirmed) return;
    }
    navigate('dashboard');
  }, [isDirty, navigate]);

  // Count completed
  const completedCount = exercises.filter((e) => e.completed).length;
  const totalSetsCompleted = exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
    0
  );
  const totalSets = exercises.reduce((acc, ex) => acc + ex.sets.length, 0);

  return (
    <div className={styles.page}>
      {showSaved && <div className={styles.savedToast}>Saved!</div>}

      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Record Workout</h1>
          <p className={styles.subtitle}>
            {dayName}, {formatDate(selectedDate)}
          </p>
        </div>
      </div>

      {/* Date input */}
      <div className={styles.dateRow}>
        <div className={styles.dateInput}>
          <DatePicker
            label="Date"
            value={selectedDate}
            onChange={(val) => setSelectedDate(val)}
          />
        </div>
      </div>

      {/* Session stats */}
      {exercises.length > 0 && (
        <div className={styles.sessionInfo}>
          <span>
            {completedCount}/{exercises.length} exercises
          </span>
          <span>
            {totalSetsCompleted}/{totalSets} sets
          </span>
        </div>
      )}

      {/* Exercise list */}
      {exercises.length === 0 ? (
        <EmptyState
          title="No exercises"
          description={
            'No exercises planned for this day. Add exercises to get started.'
          }
        />
      ) : (
        <div className={styles.exerciseList}>
          {exercises.map((exercise) => (
            <Card key={exercise.id} className={styles.exerciseCard}>
              {/* Exercise header */}
              <div className={styles.exerciseHeader}>
                <input
                  type="checkbox"
                  className={styles.exerciseCheckbox}
                  checked={exercise.completed}
                  onChange={() => toggleExerciseCompleted(exercise.id)}
                  aria-label={`Mark ${exercise.exerciseName} as completed`}
                />
                <span
                  className={
                    exercise.completed
                      ? styles.exerciseNameCompleted
                      : styles.exerciseName
                  }
                >
                  {exercise.exerciseName}
                </span>
                <div className={styles.exerciseBadges}>
                  {exercise.wasPlanned && (
                    <Badge variant="muted">Planned</Badge>
                  )}
                </div>
                <button
                  type="button"
                  className={styles.deleteExerciseBtn}
                  onClick={() =>
                    removeExercise(exercise.id, exercise.wasPlanned)
                  }
                  aria-label={`Remove ${exercise.exerciseName}`}
                  title="Remove exercise"
                >
                  &times;
                </button>
              </div>

              {/* Sets table */}
              <div className={styles.setsTable}>
                <div className={styles.setsTableHead}>
                  <span>Set</span>
                  <span>Reps</span>
                  <span>Weight (kg)</span>
                  <span>Done</span>
                </div>
                {exercise.sets.map((set, setIdx) => (
                  <div
                    key={setIdx}
                    className={
                      set.completed ? styles.setRowCompleted : styles.setRow
                    }
                  >
                    <span className={styles.setNumber}>{setIdx + 1}</span>
                    <input
                      type="number"
                      className={styles.setInput}
                      value={set.reps ?? ''}
                      onChange={(e) =>
                        updateSetReps(exercise.id, setIdx, e.target.value)
                      }
                      placeholder="--"
                      min="0"
                      inputMode="numeric"
                      aria-label={`Set ${setIdx + 1} reps`}
                    />
                    <input
                      type="number"
                      className={styles.setInput}
                      value={set.weight ?? ''}
                      onChange={(e) =>
                        updateSetWeight(exercise.id, setIdx, e.target.value)
                      }
                      placeholder="--"
                      min="0"
                      step="0.5"
                      inputMode="decimal"
                      aria-label={`Set ${setIdx + 1} weight`}
                    />
                    <input
                      type="checkbox"
                      className={styles.setCheckbox}
                      checked={set.completed}
                      onChange={() => toggleSetCompleted(exercise.id, setIdx)}
                      aria-label={`Mark set ${setIdx + 1} as done`}
                    />
                  </div>
                ))}
              </div>

              {/* Set actions */}
              <div className={styles.setActions}>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => addSet(exercise.id)}
                >
                  + Add Set
                </Button>
                {exercise.sets.length > 1 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      removeSet(exercise.id, exercise.sets.length - 1)
                    }
                  >
                    - Remove Set
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add exercise */}
      <div className={styles.addExerciseSection}>
        {!showAddPanel ? (
          <button
            type="button"
            className={styles.addExerciseToggle}
            onClick={() => setShowAddPanel(true)}
          >
            + Add Exercise
          </button>
        ) : (
          <div className={styles.addExercisePanel}>
            <SectionHeader
              title="Add Exercise"
              action={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowAddPanel(false);
                    setSearchQuery('');
                    setShowSearchResults(false);
                    setCustomExerciseName('');
                  }}
                >
                  Cancel
                </Button>
              }
            />

            {/* Search existing exercises */}
            <div className={styles.searchWrapper} ref={searchRef}>
              <Input
                placeholder="Search exercises..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSearchResults(true);
                }}
                onFocus={() => {
                  if (searchQuery.trim()) setShowSearchResults(true);
                }}
              />
              {showSearchResults && searchQuery.trim() && (
                <div className={styles.searchResults}>
                  {filteredExercises.length > 0 ? (
                    filteredExercises.map((ex) => (
                      <div
                        key={ex.id}
                        className={styles.searchResultItem}
                        onClick={() => addExerciseFromDefinition(ex)}
                      >
                        {ex.name}
                        <span className={styles.searchResultCategory}>
                          {ex.category}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className={styles.noResults}>
                      No exercises found for &quot;{searchQuery}&quot;
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Or add custom */}
            <div className={styles.addPanelActions}>
              <span className={styles.orDivider}>or create custom:</span>
              <Input
                placeholder="Exercise name"
                value={customExerciseName}
                onChange={(e) => setCustomExerciseName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addNewCustomExercise();
                }}
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={addNewCustomExercise}
                disabled={!customExerciseName.trim()}
              >
                Add
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Notes */}
      <div className={styles.notesSection}>
        <Textarea
          label="Workout Notes"
          placeholder="How did the workout feel? Any PRs or things to note..."
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            markDirty();
          }}
          rows={3}
        />
      </div>

      {/* Sticky footer actions */}
      <div className={styles.footerActions}>
        <div className={styles.footerInner}>
          <Button
            variant="secondary"
            fullWidth
            onClick={handleDiscard}
          >
            Discard
          </Button>
          <Button
            variant="primary"
            fullWidth
            onClick={handleSave}
            disabled={exercises.length === 0 || saving}
          >
            {saving ? 'Saving...' : 'Save Workout'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default RecordWorkout;
