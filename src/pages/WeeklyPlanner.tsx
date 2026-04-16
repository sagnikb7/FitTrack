import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Moon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Route } from '../hooks/useRouter';
import type {
  DayPlan,
  PlannedExercise,
  PlannedSet,
  WeeklySchedule,
  ExerciseDefinition,
} from '../types';
import { DAY_NAMES } from '../types';
import { MAX_EXERCISES_PER_DAY, DEFAULT_SETS, DEFAULT_TARGET_REPS, MAX_PRESETS, SAVE_TOAST_DURATION_MS } from '../constants';
import {
  getCurrentWeekId,
  getNextWeekId,
  getPreviousWeekId,
  getWeekDates,
  formatDate,
  generateId,
  isCurrentWeek,
  getISOWeekNumber,
  getMaxPlanningWeekId,
  getMinViewingWeekId,
  isDayInPast,
} from '../utils/dates';
import {
  Button,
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
    savePreset,
  } = useApp();

  // ---- State ----
  const [weekId, setWeekId] = useState<string>(
    params.weekId || sessionStorage.getItem('plannerWeekId') || getCurrentWeekId()
  );
  const [selectedDay, setSelectedDay] = useState<number>(() => {
    const wId = params.weekId || sessionStorage.getItem('plannerWeekId') || getCurrentWeekId();
    if (isCurrentWeek(wId)) {
      const jsDay = new Date().getDay();
      return jsDay === 0 ? 6 : jsDay - 1;
    }
    return 0;
  });
  const [days, setDays] = useState<DayPlan[]>(createEmptyDays());
  const [scheduleId, setScheduleId] = useState<string | null>(null);
  const isUserMutation = useRef(false);
  const isFirstRender = useRef(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const presetApplied = useRef(false);

  // Add-exercise form state
  const [selectedExerciseId, setSelectedExerciseId] = useState('');
  const [numSets, setNumSets] = useState(DEFAULT_SETS);
  const [targetReps, setTargetReps] = useState<number>(DEFAULT_TARGET_REPS);
  const [targetWeight, setTargetWeight] = useState('');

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

  const weekIsEmpty = dayData.every((c) => c === 0);
  const weekHasExercises = !weekIsEmpty;

  // Days that have exercises and aren't the currently selected day
  const daysWithExercises = useMemo(
    () =>
      days
        .map((d, i) => ({ index: i, count: d.exercises.length }))
        .filter((d) => d.index !== selectedDay && d.count > 0),
    [days, selectedDay]
  );

  // ---- Planning constraints ----
  const maxWeekId = useMemo(() => getMaxPlanningWeekId(), []);
  const minWeekId = useMemo(() => getMinViewingWeekId(), []);
  const dayIsReadOnly = useMemo(
    () => isDayInPast(weekId, selectedDay),
    [weekId, selectedDay]
  );
  const canGoBack = weekId > minWeekId;
  const canGoForward = weekId < maxWeekId;
  const onCurrentWeek = isCurrentWeek(weekId);
  // ---- Toast ----
  const showToast = useCallback((msg: string) => {
    clearTimeout(toastTimer.current);
    setToastMessage(msg);
    toastTimer.current = setTimeout(() => setToastMessage(null), SAVE_TOAST_DURATION_MS);
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  // Persist viewed week so navigating away and back restores it
  useEffect(() => {
    sessionStorage.setItem('plannerWeekId', weekId);
  }, [weekId]);

  // ---- Load schedule on weekId change ----
  const loadScheduleForWeek = useCallback(
    (wId: string) => {
      if (presetApplied.current) {
        presetApplied.current = false;
        return;
      }
      const existing = getScheduleByWeekId(wId);
      if (existing) {
        setDays(deepCloneDays(existing.days));
        setScheduleId(existing.id);
      } else {
        setDays(createEmptyDays());
        setScheduleId(null);
      }
    },
    [getScheduleByWeekId]
  );

  useEffect(() => {
    loadScheduleForWeek(weekId);
  }, [weekId, loadScheduleForWeek]);

  // ---- Apply preset (skips past days) ----
  const applyPreset = useCallback(
    (presetId: string) => {
      const preset = presets.find((p) => p.id === presetId);
      if (!preset) return;

      const presetDays = deepCloneDays(preset.days);
      // Read schedule from context directly — avoids stale `days` closure on mount
      const currentSchedule = getScheduleByWeekId(weekId);
      const baseDays = currentSchedule ? deepCloneDays(currentSchedule.days) : createEmptyDays();

      const merged = baseDays.map((existing, i) => {
        if (isDayInPast(weekId, i)) return existing;
        const presetDay = presetDays.find((d) => d.dayOfWeek === i);
        return presetDay ?? existing;
      });

      const filledCount = merged.filter(
        (d, i) => !isDayInPast(weekId, i) && d.exercises.length > 0
      ).length;

      presetApplied.current = true;
      isUserMutation.current = true;
      setDays(merged);

      if (filledCount > 0) {
        showToast(`${filledCount} ${filledCount === 1 ? 'day' : 'days'} filled from preset`);
      } else {
        showToast('No upcoming days to fill from this preset');
      }
    },
    [presets, weekId, getScheduleByWeekId, showToast]
  );

  // Apply preset on mount if presetId param supplied
  useEffect(() => {
    if (params.presetId) {
      applyPreset(params.presetId);
    }
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Auto-save ----
  const persistSchedule = useCallback(
    async (updatedDays: DayPlan[]) => {
      const now = new Date().toISOString();
      const id = scheduleId || generateId();
      const schedule: WeeklySchedule = {
        id,
        weekId,
        days: updatedDays,
        createdAt: scheduleId ? (getScheduleByWeekId(weekId)?.createdAt ?? now) : now,
        updatedAt: now,
      };
      await saveSchedule(schedule);
      if (!scheduleId) setScheduleId(id);
    },
    [scheduleId, weekId, getScheduleByWeekId, saveSchedule]
  );

  useEffect(() => {
    // Skip the first render — mount effects (load schedule, apply preset) set
    // state via setDays, but those updates aren't visible in this closure yet.
    // Firing here would persist the stale initial empty days.
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (isUserMutation.current) {
      isUserMutation.current = false;
      persistSchedule(days);
    }
  }, [days, persistSchedule]);

  // ---- Week navigation ----
  const goToPreviousWeek = () => {
    if (!canGoBack) return;
    setWeekId((prev) => getPreviousWeekId(prev));
  };
  const goToNextWeek = () => {
    if (!canGoForward) return;
    setWeekId((prev) => getNextWeekId(prev));
  };
  const goToCurrentWeek = () => {
    if (onCurrentWeek) return;
    const currentWk = getCurrentWeekId();
    setWeekId(currentWk);
    // Auto-select today's day
    const jsDay = new Date().getDay();
    setSelectedDay(jsDay === 0 ? 6 : jsDay - 1);
  };

  // ---- Day mutations ----
  const updateDay = useCallback(
    (dayIndex: number, exercises: PlannedExercise[]) => {
      isUserMutation.current = true;
      setDays((prev) => {
        const next = [...prev];
        next[dayIndex] = { ...next[dayIndex], exercises };
        return next;
      });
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
  const handleAddExercise = () => {
    if (currentExercises.length >= MAX_EXERCISES_PER_DAY) {
      alert(`Maximum of ${MAX_EXERCISES_PER_DAY} exercises per day.`);
      return;
    }

    const existingExercise = allExercises.find((e) => e.id === selectedExerciseId);
    if (!existingExercise) return;

    const exerciseId = existingExercise.id;
    const exerciseName = existingExercise.name;

    const sets: PlannedSet[] = Array.from({ length: Math.max(1, numSets) }, () => ({
      targetReps: targetReps || DEFAULT_TARGET_REPS,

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

  // ---- Save as preset ----
  const presetsAtLimit = presets.length >= MAX_PRESETS;

  const handleSaveAsPreset = async () => {
    if (presetsAtLimit) {
      alert(`You can save up to ${MAX_PRESETS} presets. Delete one to make room.`);
      return;
    }
    const name = prompt('Enter a name for this preset (letters, numbers, spaces only):');
    if (!name || !name.trim()) return;
    if (!/^[a-zA-Z0-9 ]+$/.test(name.trim())) {
      alert('Preset name can only contain letters, numbers, and spaces.');
      return;
    }
    if (name.trim().length > 50) {
      alert('Preset name must be at most 50 characters.');
      return;
    }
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
  const prevWeekSchedule = useMemo(() => {
    const prevId = getPreviousWeekId(weekId);
    const schedule = getScheduleByWeekId(prevId);
    if (!schedule) return null;
    const hasExercises = schedule.days.some((d) => d.exercises.length > 0);
    return hasExercises ? schedule : null;
  }, [weekId, getScheduleByWeekId]);

  const handleCopyPreviousWeek = () => {
    if (!prevWeekSchedule) return;
    isUserMutation.current = true;
    setDays(deepCloneDays(prevWeekSchedule.days));
  };

  // ---- Copy day ----
  const handleCopyFrom = (sourceDay: number) => {
    const sourcePlan = days[sourceDay];
    if (!sourcePlan || sourcePlan.exercises.length === 0) return;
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
      {toastMessage && <div className={styles.toast}>{toastMessage}</div>}

      {/* Header */}
      <SectionHeader
        title="Weekly Planner"
        subtitle="Plan your training week"
      />

      {/* Week Selector */}
      <div className={styles.weekSelector}>
        <button
          type="button"
          className={styles.weekNavBtn}
          onClick={goToPreviousWeek}
          disabled={!canGoBack}
          aria-label="Previous week"
        >
          <ChevronLeft size={20} />
        </button>
        <div className={styles.weekInfo}>
          <p
            className={`${styles.weekLabel} ${
              onCurrentWeek ? styles.weekLabelCurrent : ''
            }`}
          >
            {onCurrentWeek ? 'This Week' : 'Week of'}
            <span className={styles.weekNumber}>
              {' '}
              &middot; Week {getISOWeekNumber(weekId).week}/{getISOWeekNumber(weekId).totalWeeks}
            </span>
          </p>
          <p className={styles.weekRange}>{weekRangeLabel(weekId)}</p>
        <button
          type="button"
          className={`${styles.jumpToCurrentBtn} ${onCurrentWeek ? styles.jumpToCurrentBtnHidden : ''}`}
          onClick={goToCurrentWeek}
          tabIndex={onCurrentWeek ? -1 : undefined}
          aria-hidden={onCurrentWeek}
        >
          ← &nbsp; Current Week
        </button>
        </div>
        <button
          type="button"
          className={styles.weekNavBtn}
          onClick={goToNextWeek}
          disabled={!canGoForward}
          aria-label="Next week"
        >
          <ChevronRight size={20} />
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
        dayIsReadOnly ? (
          <EmptyState
            title="No exercises were planned"
            description={`${DAY_NAMES[selectedDay]} is in the past and can't be edited.`}
          />
        ) : (
          <div className={styles.emptyDayFlow}>
            {/* Rest day indicator */}
            {daysWithExercises.length > 0 ? (
              <>
                <div className={styles.restDayBanner}>
                  <Moon size={16} />
                  <span>Rest day</span>
                </div>

                <div className={styles.copyFromSection}>
                  <span className={styles.copyFromLabel}>Copy from another day</span>
                  <div className={styles.copyFromChips}>
                    {daysWithExercises.map((d) => (
                      <button
                        key={d.index}
                        type="button"
                        className={styles.copyFromChip}
                        onClick={() => handleCopyFrom(d.index)}
                      >
                        {DAY_NAMES[d.index].slice(0, 3)}
                        <span className={styles.copyFromChipCount}>{d.count}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className={styles.divider}>
                  <span className={styles.dividerLine} />
                  <span className={styles.dividerText}>or add exercises</span>
                  <span className={styles.dividerLine} />
                </div>
              </>
            ) : (
              <div className={styles.restDayHint}>
                <Moon size={14} />
                <span>No exercises planned yet</span>
              </div>
            )}

            {/* Add exercise — inline in empty state */}
            <div className={styles.addExerciseCard}>
              <SearchSelect
                options={exerciseOptions}
                value={selectedExerciseId}
                onChange={setSelectedExerciseId}
                placeholder="Search exercises..."
              />

              <div className={styles.addConfigRow}>
                <div className={styles.addConfigField}>
                  <span className={styles.addConfigLabel}>Sets</span>
                  <input
                    type="number"
                    className={styles.addConfigInput}
                    min={1}
                    max={20}
                    value={numSets}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => setNumSets(Number(e.target.value) || 1)}
                  />
                </div>
                <div className={styles.addConfigField}>
                  <span className={styles.addConfigLabel}>Reps</span>
                  <input
                    type="number"
                    className={styles.addConfigInput}
                    min={1}
                    max={100}
                    value={targetReps}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => setTargetReps(Number(e.target.value) || 1)}
                  />
                </div>
                <div className={styles.addConfigField}>
                  <span className={styles.addConfigLabel}>Kg</span>
                  <input
                    type="number"
                    className={styles.addConfigInput}
                    min={0}
                    step={0.5}
                    placeholder="—"
                    value={targetWeight}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => setTargetWeight(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className={styles.addBtn}
                  disabled={
                    !selectedExerciseId ||
                    currentExercises.length >= MAX_EXERCISES_PER_DAY
                  }
                  onClick={handleAddExercise}
                  aria-label="Add exercise"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        )
      ) : (
        <>
          <div className={styles.exerciseList}>
            {dayIsReadOnly && (
              <p className={styles.readOnlyNotice}>
                This day is in the past and can't be edited.
              </p>
            )}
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
                  reps={exercise.sets[0]?.targetReps ?? 0}
                  weight={weightStr}
                  order={exercise.order}
                  onMoveUp={() => moveExercise(-1, index)}
                  onMoveDown={() => moveExercise(1, index)}
                  onDelete={() => deleteExercise(index)}
                  isFirst={index === 0}
                  isLast={index === currentExercises.length - 1}
                  readOnly={dayIsReadOnly}
                />
              );
            })}
          </div>

          {/* Add more exercises — compact form below list */}
          {!dayIsReadOnly && (
            <div className={styles.addExerciseCard}>
              <SearchSelect
                options={exerciseOptions}
                value={selectedExerciseId}
                onChange={setSelectedExerciseId}
                placeholder="Search exercises..."
              />

              <div className={styles.addConfigRow}>
                <div className={styles.addConfigField}>
                  <span className={styles.addConfigLabel}>Sets</span>
                  <input
                    type="number"
                    className={styles.addConfigInput}
                    min={1}
                    max={20}
                    value={numSets}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => setNumSets(Number(e.target.value) || 1)}
                  />
                </div>
                <div className={styles.addConfigField}>
                  <span className={styles.addConfigLabel}>Reps</span>
                  <input
                    type="number"
                    className={styles.addConfigInput}
                    min={1}
                    max={100}
                    value={targetReps}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => setTargetReps(Number(e.target.value) || 1)}
                  />
                </div>
                <div className={styles.addConfigField}>
                  <span className={styles.addConfigLabel}>Kg</span>
                  <input
                    type="number"
                    className={styles.addConfigInput}
                    min={0}
                    step={0.5}
                    placeholder="—"
                    value={targetWeight}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => setTargetWeight(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className={styles.addBtn}
                  disabled={
                    !selectedExerciseId ||
                    currentExercises.length >= MAX_EXERCISES_PER_DAY
                  }
                  onClick={handleAddExercise}
                  aria-label="Add exercise"
                >
                  +
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Week actions — mutually exclusive groups */}
      {!dayIsReadOnly && weekIsEmpty && (
        <div className={styles.weekActions}>
          {prevWeekSchedule && (
            <Button variant="secondary" size="sm" onClick={handleCopyPreviousWeek}>
              Copy Previous Week
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={() => navigate('presets')}>
            Apply Preset
          </Button>
        </div>
      )}
      {weekHasExercises && (
        <div className={styles.weekActions}>
          <Button variant="secondary" size="sm" onClick={handleSaveAsPreset} disabled={presetsAtLimit}>
            Save Preset {presetsAtLimit ? `(${MAX_PRESETS}/${MAX_PRESETS})` : ''}
          </Button>
        </div>
      )}
    </div>
  );
};

export default WeeklyPlanner;
