import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { DAY_NAMES } from '../types';
import type { WeeklyPreset } from '../types';
import type { Route } from '../hooks/useRouter';
import { formatDate } from '../utils/dates';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import SectionHeader from '../components/ui/SectionHeader';
import EmptyState from '../components/ui/EmptyState';
import { MAX_PRESETS } from '../constants';
import styles from './Presets.module.css';

interface PresetsProps {
  navigate: (route: Route, params?: Record<string, string>) => void;
}

const Presets: React.FC<PresetsProps> = ({ navigate }) => {
  const { presets, savePreset, deletePreset } = useApp();

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
    }
  }, [editingId]);

  const sortedPresets = useMemo(
    () => [...presets].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [presets]
  );

  function getPresetSummary(preset: WeeklyPreset) {
    const activeDays = preset.days.filter((d) => d.exercises.length > 0);
    const totalExercises = preset.days.reduce(
      (sum, d) => sum + d.exercises.length,
      0
    );
    const dayNames = activeDays
      .map((d) => DAY_NAMES[d.dayOfWeek].slice(0, 3))
      .join(', ');

    return { activeDayCount: activeDays.length, totalExercises, dayNames };
  }

  function handleToggleExpand(id: string) {
    setExpandedId((prev) => (prev === id ? null : id));
  }

  function handleStartEdit(preset: WeeklyPreset) {
    setEditingId(preset.id);
    setEditingName(preset.name);
  }

  async function handleSaveName(preset: WeeklyPreset) {
    const trimmed = editingName.trim();
    if (trimmed && trimmed !== preset.name) {
      await savePreset({
        ...preset,
        name: trimmed,
        updatedAt: new Date().toISOString(),
      });
    }
    setEditingId(null);
    setEditingName('');
  }

  function handleNameKeyDown(
    e: React.KeyboardEvent<HTMLInputElement>,
    preset: WeeklyPreset
  ) {
    if (e.key === 'Enter') {
      handleSaveName(preset);
    } else if (e.key === 'Escape') {
      setEditingId(null);
      setEditingName('');
    }
  }

  function handleUsePreset(preset: WeeklyPreset) {
    navigate('planner', { presetId: preset.id });
  }

  function handleDeleteRequest(id: string) {
    setDeletingId(id);
  }

  async function handleConfirmDelete(id: string) {
    await deletePreset(id);
    setDeletingId(null);
    if (expandedId === id) setExpandedId(null);
  }

  function handleCancelDelete() {
    setDeletingId(null);
  }

  if (presets.length === 0) {
    return (
      <div className={styles.page}>
        <SectionHeader
          title="Presets"
          subtitle="Saved weekly workout templates"
        />
        <EmptyState
          title="No presets yet"
          description="Create a weekly plan and save it as a preset to reuse it later."
          action={
            <Button variant="primary" onClick={() => navigate('planner')}>
              Plan a Week
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <SectionHeader
        title="Presets"
        subtitle={`${presets.length}/${MAX_PRESETS} saved`}
      />

      <div className={styles.presetList}>
        {sortedPresets.map((preset) => {
          const { activeDayCount, totalExercises, dayNames } =
            getPresetSummary(preset);
          const isExpanded = expandedId === preset.id;
          const isDeleting = deletingId === preset.id;
          const isEditing = editingId === preset.id;

          return (
            <Card key={preset.id} className={styles.presetCard}>
              <div className={styles.presetHeader}>
                {isEditing ? (
                  <input
                    ref={nameInputRef}
                    className={styles.nameInput}
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onBlur={() => handleSaveName(preset)}
                    onKeyDown={(e) => handleNameKeyDown(e, preset)}
                  />
                ) : (
                  <h3
                    className={styles.presetName}
                    onClick={() => handleStartEdit(preset)}
                    title="Click to rename"
                  >
                    {preset.name}
                  </h3>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className={styles.toggleButton}
                  onClick={() => handleToggleExpand(preset.id)}
                >
                  {isExpanded ? 'Collapse' : 'Expand'}
                </Button>
              </div>

              <div className={styles.presetMeta}>
                <Badge variant="accent">
                  {activeDayCount} {activeDayCount === 1 ? 'day' : 'days'}
                </Badge>
                <Badge variant="default">
                  {totalExercises}{' '}
                  {totalExercises === 1 ? 'exercise' : 'exercises'}
                </Badge>
                {dayNames && (
                  <span className={styles.metaText}>{dayNames}</span>
                )}
                <span className={styles.metaText}>
                  Created {formatDate(preset.createdAt.split('T')[0])}
                </span>
              </div>

              {/* Expanded day details */}
              {isExpanded && (
                <div className={styles.dayDetails}>
                  {preset.days
                    .slice()
                    .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
                    .map((day) => (
                      <div key={day.dayOfWeek} className={styles.dayGroup}>
                        <span className={styles.dayName}>
                          {DAY_NAMES[day.dayOfWeek]}
                        </span>
                        {day.exercises.length > 0 ? (
                          <div className={styles.dayExerciseList}>
                            {day.exercises
                              .slice()
                              .sort((a, b) => a.order - b.order)
                              .map((ex) => (
                                <div
                                  key={ex.id}
                                  className={styles.dayExerciseItem}
                                >
                                  <span className={styles.dayExerciseName}>
                                    {ex.exerciseName}
                                  </span>
                                  <span className={styles.dayExerciseSets}>
                                    {ex.sets.length}{' '}
                                    {ex.sets.length === 1 ? 'set' : 'sets'}
                                  </span>
                                </div>
                              ))}
                          </div>
                        ) : (
                          <span className={styles.restLabel}>Rest day</span>
                        )}
                      </div>
                    ))}
                </div>
              )}

              {/* Delete confirmation */}
              {isDeleting && (
                <div className={styles.confirmOverlay}>
                  <span className={styles.confirmText}>
                    Delete "{preset.name}"? This cannot be undone.
                  </span>
                  <div className={styles.confirmActions}>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleConfirmDelete(preset.id)}
                    >
                      Delete
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleCancelDelete}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className={styles.presetActions}>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleUsePreset(preset)}
                >
                  Use Preset
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleDeleteRequest(preset.id)}
                  disabled={isDeleting}
                >
                  Delete
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default Presets;
