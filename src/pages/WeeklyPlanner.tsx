import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import type { Route } from '../hooks/useRouter';
import type {
  DayPlan,
  PlannedExercise,
  PlannedSet,
  WeeklySchedule,
  ExerciseDefinition,
} from '../types';
import { DAY_NAMES, MAX_EXERCISES_PER_DAY } from '../types';
import {
  getCurrentWeekId,
  getNextWeekId,
  getWeekDates,
  formatDate,
  generateId,
  isCurrentWeek,
} from '../utils/dates';
import {
  Button,
  Input,
  Card,
  SectionHeader,
  EmptyState,
  Badge,
  DayTabs,
  ExerciseRow,
  SearchSelect,
} from '../components/ui';
import styles from './WeeklyPlanner.module.css';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getPreviousWeekId(weekId: string): string {
  const d = new Date(weekId + 'T00:00:00');
  d.setDate(d.getDate() - 7);
  return d.toISOString().split('T')[0];
}

function createEmptyDays(): DayPlan[] {
  return Array.from({ length: 7 }, (_, i) => ({
    dayOfWeek: i,
    exercises: [],
  }));
}

function deepCloneDays(days: DayPlan[]): DayPlan[] {
  return JSON.parse(JSON.stringify(days));
}

function weekRangeLabel(weekId: string): string {
  const dates = getWeekDates(weekId);
  const start = formatDate(dates[0]);
  const end = formatDate(dates[6]);
  // e.g. "Apr 13 - Apr 19, 2026"  — strip repeated year
  const startYear = start.slice(-4);
  const endYear = end.slice(-4);
  if (startYear === endYear) {
    return `${start.replace(`, ${startYear}`, '')} - ${end}`;
  }
  return `${start} - ${end}`;
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface WeeklyPlannerProps {
  navigate: (route: Route, params?: Record<string, string>) => void;
  params: Record<string, string>;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const WeeklyPlanner: React.FC<WeeklyPlannerProps> = ({ navigate, params }) => {
  const {
    presets,
    saveSchedule,
    getScheduleByWeekId,
    getAllExercises,
    addCustomExercise,
    savePreset,
  } = useApp();

  // ---- State ----
  const [weekId, setWeekId] = useState<string>(
    params.weekId || getCurrentWeekId()
  );
  const [selectedDay, setSelectedDay] = useState<number>(0);
  const [days, setDays] = useState<DayPlan[]>(createEmptyDays());
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [scheduleId, setScheduleId] = useState<string | null>(null);

  // Add-exercise form state
  const [selectedExerciseId, setSelectedExerciseId] = useState('');
  const [numSets, setNumSets] = useState(3);
  const [targetReps, setTargetReps] = useState('8-10');
  const [targetWeight, setTargetWeight] = useState('');

  // Copy day state
  const [copySourceDay, setCopySourceDay] = useState(0);

  // ---- Derived ----
  const allExercises = useMemo(() => getAllExercises(), [getAllExercises]);

  const exerciseOptions = useMemo(() => {
    return allExercises.map((ex: ExerciseDefinition) => ({
      value: ex.id,
      label: ex.name,
      category: ex.category,
    }));
  }, [allExercises]);

  const currentDayPlan = days[selectedDay] || { dayOfWeek: selectedDay, exercises: [] };
  const currentExercises = currentDayPlan.exercises;

  const dayData = useMemo<number[]>(
    () => days.map((d) => d.exercises.length),
    [days]
  );

  // ---- Load schedule on weekId change ----
  const loadScheduleForWeek = useCallback(
    (wId: string) => {
      const existing = getScheduleByWeekId(wId);
      if (existing) {
        setDays(deepCloneDays(existing.days));
        setScheduleId(existing.id);
      } else {
        setDays(createEmptyDays());
        setScheduleId(null);
      }
      setHasUnsavedChanges(false);
    },
    [getScheduleByWeekId]
  );

  useEffect(() => {
    loadScheduleForWeek(weekId);
  }, [weekId, loadScheduleForWeek]);

  // ---- Load preset if presetId param supplied ----
  useEffect(() => {
    if (params.presetId) {
      const preset = presets.find((p) => p.id === params.presetId);
      if (preset) {
        setDays(deepCloneDays(preset.days));
        setHasUnsavedChanges(true);
      }
    }
    // Only run on mount / when presetId changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.presetId]);

  // ---- Week navigation ----
  const goToPreviousWeek = () => setWeekId((prev) => getPreviousWeekId(prev));
  const goToNextWeek = () => setWeekId((prev) => getNextWeekId(prev));

  // ---- Day mutations ----
  const updateDay = useCallback(
    (dayIndex: number, exercises: PlannedExercise[]) => {
      setDays((prev) => {
        const next = [...prev];
        next[dayIndex] = { ...next[dayIndex], exercises };
        return next;
      });
      setHasUnsavedChanges(true);
    },
    []
  );

  const moveExercise = (direction: -1 | 1, exerciseIndex: number) => {
    const exercises = [...currentExercises];
    const target = exerciseIndex + direction;
    if (target < 0 || target >= exercises.length) return;
    [exercises[exerciseIndex], exercises[target]] = [
      exercises[target],
      exercises[exerciseIndex],
    ];
    // Re-assign order numbers
    const reordered = exercises.map((ex, i) => ({ ...ex, order: i + 1 }));
    updateDay(selectedDay, reordered);
  };

  const deleteExercise = (exerciseIndex: number) => {
    if (!confirm(`Remove "${currentExercises[exerciseIndex].exerciseName}"?`)) {
      return;
    }
    const exercises = currentExercises
      .filter((_, i) => i !== exerciseIndex)
      .map((ex, i) => ({ ...ex, order: i + 1 }));
    updateDay(selectedDay, exercises);
  };

  // ---- Add exercise ----
  const handleAddExercise = async () => {
    if (currentExercises.length >= MAX_EXERCISES_PER_DAY) {
      alert(`Maximum of ${MAX_EXERCISES_PER_DAY} exercises per day.`);
      return;
    }

    let exerciseId = selectedExerciseId;
    let exerciseName = '';

    // Check if the selected value is an existing exercise id or a custom name
    const existingExercise = allExercises.find((e) => e.id === selectedExerciseId);
    if (existingExercise) {
      exerciseId = existingExercise.id;
      exerciseName = existingExercise.name;
    } else if (selectedExerciseId.trim()) {
      // It's a custom exercise name passed through from SearchSelect
      exerciseName = selectedExerciseId.trim();
      exerciseId = generateId();
      const newExercise: ExerciseDefinition = {
        id: exerciseId,
        name: exerciseName,
        category: 'compound',
        isCustom: true,
      };
      await addCustomExercise(newExercise);
    } else {
      return; // nothing selected
    }

    const sets: PlannedSet[] = Array.from({ length: Math.max(1, numSets) }, () => ({
      targetReps: targetReps || '8-10',
      targetWeight: targetWeight ? Number(targetWeight) : undefined,
    }));

    const newExercise: PlannedExercise = {
      id: generateId(),
      exerciseId,
      exerciseName,
      sets,
      order: currentExercises.length + 1,
    };

    updateDay(selectedDay, [...currentExercises, newExercise]);

    // Reset form
    setSelectedExerciseId('');
    setTargetWeight('');
  };

  // ---- Save schedule ----
  const handleSaveSchedule = async () => {
    const now = new Date().toISOString();
    const schedule: WeeklySchedule = {
      id: scheduleId || generateId(),
      weekId,
      days,
      createdAt: scheduleId ? (getScheduleByWeekId(weekId)?.createdAt ?? now) : now,
      updatedAt: now,
    };
    await saveSchedule(schedule);
    setScheduleId(schedule.id);
    setHasUnsavedChanges(false);
  };

  // ---- Save as preset ----
  const handleSaveAsPreset = async () => {
    const name = prompt('Enter a name for this preset:');
    if (!name || !name.trim()) return;
    const now = new Date().toISOString();
    await savePreset({
      id: generateId(),
      name: name.trim(),
      days: deepCloneDays(days),
      createdAt: now,
      updatedAt: now,
    });
    alert(`Preset "${name.trim()}" saved.`);
  };

  // ---- Copy previous week ----
  const handleCopyPreviousWeek = () => {
    const prevWeekId = getPreviousWeekId(weekId);
    const prevSchedule = getScheduleByWeekId(prevWeekId);
    if (!prevSchedule) {
      alert('No schedule found for the previous week.');
      return;
    }
    if (
      hasUnsavedChanges &&
      !confirm('This will overwrite your current changes. Continue?')
    ) {
      return;
    }
    setDays(deepCloneDays(prevSchedule.days));
    setHasUnsavedChanges(true);
  };

  // ---- Copy day ----
  const handleCopyDay = () => {
    if (copySourceDay === selectedDay) {
      alert('Source and destination days are the same.');
      return;
    }
    const sourcePlan = days[copySourceDay];
    if (!sourcePlan || sourcePlan.exercises.length === 0) {
      alert(`${DAY_NAMES[copySourceDay]} has no exercises to copy.`);
      return;
    }
    if (
      currentExercises.length > 0 &&
      !confirm(
        `This will replace all exercises on ${DAY_NAMES[selectedDay]}. Continue?`
      )
    ) {
      return;
    }
    const copiedExercises: PlannedExercise[] = sourcePlan.exercises.map(
      (ex, i) => ({
        ...ex,
        id: generateId(),
        order: i + 1,
      })
    );
    updateDay(selectedDay, copiedExercises);
  };

  // ---- Render ----
  return (
    <div className={styles.page}>
      {/* Header */}
      <SectionHeader
        title="Weekly Planner"
        subtitle="Plan your training week"
        action={
          hasUnsavedChanges ? (
            <span className={styles.unsavedBadge}>
              <span className={styles.unsavedDot} />
              Unsaved
            </span>
          ) : null
        }
      />

      {/* Week Selector */}
      <div className={styles.weekSelector}>
        <button
          type="button"
          className={styles.weekNavBtn}
          onClick={goToPreviousWeek}
          aria-label="Previous week"
        >
          &#8592;
        </button>
        <div className={styles.weekInfo}>
          <p
            className={`${styles.weekLabel} ${
              isCurrentWeek(weekId) ? styles.weekLabelCurrent : ''
            }`}
          >
            {isCurrentWeek(weekId) ? 'This Week' : 'Week of'}
          </p>
          <p className={styles.weekRange}>{weekRangeLabel(weekId)}</p>
        </div>
        <button
          type="button"
          className={styles.weekNavBtn}
          onClick={goToNextWeek}
          aria-label="Next week"
        >
          &#8594;
        </button>
      </div>

      {/* Day Tabs */}
      <DayTabs
        selectedDay={selectedDay}
        onSelectDay={setSelectedDay}
        dayData={dayData}
      />

      {/* Day Header */}
      <SectionHeader
        title={DAY_NAMES[selectedDay]}
        subtitle={`${currentExercises.length} exercise${
          currentExercises.length !== 1 ? 's' : ''
        }`}
        action={
          currentExercises.length > 0 ? (
            <Badge variant="accent">
              {currentExercises.length}/{MAX_EXERCISES_PER_DAY}
            </Badge>
          ) : null
        }
      />

      {/* Exercise List */}
      {currentExercises.length === 0 ? (
        <EmptyState
          title="Rest day?"
          description={`No exercises planned for ${DAY_NAMES[selectedDay]}. Add exercises below or copy from another day.`}
        />
      ) : (
        <div className={styles.exerciseList}>
          {currentExercises.map((exercise, index) => {
            const weightStr =
              exercise.sets[0]?.targetWeight != null
                ? `${exercise.sets[0].targetWeight} kg`
                : undefined;
            return (
              <ExerciseRow
                key={exercise.id}
                exerciseName={exercise.exerciseName}
                sets={exercise.sets.length}
                reps={exercise.sets[0]?.targetReps ?? ''}
                weight={weightStr}
                order={exercise.order}
                onMoveUp={() => moveExercise(-1, index)}
                onMoveDown={() => moveExercise(1, index)}
                onDelete={() => deleteExercise(index)}
                isFirst={index === 0}
                isLast={index === currentExercises.length - 1}
              />
            );
          })}
        </div>
      )}

      {/* Add Exercise Form */}
      <div className={styles.addForm}>
        <p className={styles.addFormTitle}>Add Exercise</p>

        <SearchSelect
          label="Exercise"
          options={exerciseOptions}
          value={selectedExerciseId}
          onChange={setSelectedExerciseId}
          placeholder="Search exercises..."
        />

        <div className={styles.addFormRow}>
          <Input
            label="Sets"
            type="number"
            min={1}
            max={20}
            value={numSets}
            onChange={(e) => setNumSets(Number(e.target.value) || 1)}
          />
          <Input
            label="Target Reps"
            type="text"
            placeholder="e.g. 8-10"
            value={targetReps}
            onChange={(e) => setTargetReps(e.target.value)}
          />
          <Input
            label="Weight (kg)"
            type="number"
            min={0}
            step={0.5}
            placeholder="Optional"
            value={targetWeight}
            onChange={(e) => setTargetWeight(e.target.value)}
          />
        </div>

        <Button
          onClick={handleAddExercise}
          disabled={
            !selectedExerciseId ||
            currentExercises.length >= MAX_EXERCISES_PER_DAY
          }
        >
          Add Exercise
        </Button>
      </div>

      {/* Copy Day */}
      <Card>
        <div className={styles.copyDaySection}>
          <span className={styles.copyDayLabel}>Copy from:</span>
          <select
            className={styles.copyDaySelect}
            value={copySourceDay}
            onChange={(e) => setCopySourceDay(Number(e.target.value))}
          >
            {DAY_NAMES.map((name, i) => (
              <option key={name} value={i}>
                {name}
                {days[i].exercises.length > 0
                  ? ` (${days[i].exercises.length})`
                  : ''}
              </option>
            ))}
          </select>
          <Button variant="secondary" size="sm" onClick={handleCopyDay}>
            Copy to {DAY_NAMES[selectedDay]}
          </Button>
        </div>
      </Card>

      {/* Toolbar */}
      <div className={styles.toolbar}>
        <Button variant="secondary" size="sm" onClick={handleCopyPreviousWeek}>
          Copy Previous Week
        </Button>
        <Button variant="ghost" size="sm" onClick={() => navigate('presets')}>
          Manage Presets
        </Button>
      </div>

      {/* Footer Save Actions */}
      <div className={styles.footerActions}>
        <Button onClick={handleSaveSchedule} disabled={!hasUnsavedChanges}>
          Save Schedule
        </Button>
        <Button variant="secondary" onClick={handleSaveAsPreset}>
          Save as Preset
        </Button>
      </div>
    </div>
  );
};

export default WeeklyPlanner;
