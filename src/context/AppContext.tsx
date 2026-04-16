import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { UserProfile, ExerciseDefinition, WeeklySchedule, WeeklyPreset, WorkoutLogEntry } from '../types';
import { dataApi } from '../utils/api';
import defaultExercises from '../data/exercises.json';

interface AppState {
  profile: UserProfile | null;
  exercises: ExerciseDefinition[];
  schedules: WeeklySchedule[];
  presets: WeeklyPreset[];
  workoutLogs: WorkoutLogEntry[];
  loading: boolean;
}

interface AppContextValue extends AppState {
  saveProfile: (profile: UserProfile) => Promise<void>;
  getAllExercises: () => ExerciseDefinition[];
  saveSchedule: (schedule: WeeklySchedule) => Promise<void>;
  deleteSchedule: (id: string) => Promise<void>;
  getScheduleByWeekId: (weekId: string) => WeeklySchedule | undefined;
  savePreset: (preset: WeeklyPreset) => Promise<void>;
  deletePreset: (id: string) => Promise<void>;
  saveWorkoutLog: (entry: WorkoutLogEntry) => Promise<void>;
  deleteWorkoutLog: (id: string) => Promise<void>;
  loadWorkoutLogs: (from?: string, to?: string) => Promise<void>;
  refreshData: () => Promise<void>;
}

function getCurrentMonthRange(): { from: string; to: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
  return { from: `${year}-${month}-01`, to: `${year}-${month}-${String(lastDay).padStart(2, '0')}` };
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>({
    profile: null,
    exercises: defaultExercises as ExerciseDefinition[],
    schedules: [],
    presets: [],
    workoutLogs: [],
    loading: true,
  });

  const loadAllData = useCallback(async () => {
    try {
      const monthRange = getCurrentMonthRange();
      const [profileRes, schedulesRes, presetsRes, logsRes] = await Promise.all([
        dataApi.getProfile(),
        dataApi.getSchedules(),
        dataApi.getPresets(),
        dataApi.getWorkoutLogs(monthRange),
      ]);

      setState(prev => ({
        ...prev,
        profile: profileRes.data ?? null,
        schedules: schedulesRes.data ?? [],
        presets: presetsRes.data ?? [],
        workoutLogs: (logsRes.data ?? []).sort((a, b) => b.date.localeCompare(a.date)),
        loading: false,
      }));
    } catch (err) {
      console.error('Failed to load data:', err);
      setState(prev => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const saveProfile = useCallback(async (profile: UserProfile) => {
    const { data } = await dataApi.updateProfile({
      firstName: profile.firstName,
      lastName: profile.lastName,
      weight: profile.weight,
      dob: profile.dob,
      gender: profile.gender,
    });
    if (data) {
      setState(prev => ({ ...prev, profile: data }));
    }
  }, []);

  const getAllExercises = useCallback((): ExerciseDefinition[] => {
    return state.exercises;
  }, [state.exercises]);

  const saveSchedule = useCallback(async (schedule: WeeklySchedule) => {
    const { data } = await dataApi.saveSchedule({
      weekId: schedule.weekId,
      days: schedule.days,
    });
    if (data) {
      setState(prev => ({
        ...prev,
        schedules: [...prev.schedules.filter(s => s.id !== data.id), data],
      }));
    }
  }, []);

  const deleteSchedule = useCallback(async (id: string) => {
    await dataApi.deleteSchedule(id);
    setState(prev => ({
      ...prev,
      schedules: prev.schedules.filter(s => s.id !== id),
    }));
  }, []);

  const getScheduleByWeekId = useCallback((weekId: string): WeeklySchedule | undefined => {
    return state.schedules.find(s => s.weekId === weekId);
  }, [state.schedules]);

  const savePreset = useCallback(async (preset: WeeklyPreset) => {
    // Only send id for existing presets (MongoDB ObjectIds), not new ones (client UUIDs)
    const existing = state.presets.some(p => p.id === preset.id);
    const { data } = await dataApi.savePreset({
      id: existing ? preset.id : undefined,
      name: preset.name,
      days: preset.days,
    });
    if (data) {
      setState(prev => ({
        ...prev,
        presets: [...prev.presets.filter(p => p.id !== data.id), data],
      }));
    }
  }, [state.presets]);

  const deletePreset = useCallback(async (id: string) => {
    await dataApi.deletePreset(id);
    setState(prev => ({
      ...prev,
      presets: prev.presets.filter(p => p.id !== id),
    }));
  }, []);

  const loadWorkoutLogs = useCallback(async (from?: string, to?: string) => {
    const range = from || to ? { from, to } : getCurrentMonthRange();
    const { data } = await dataApi.getWorkoutLogs(range);
    if (data) {
      setState(prev => ({
        ...prev,
        workoutLogs: data.sort((a, b) => b.date.localeCompare(a.date)),
      }));
    }
  }, []);

  const saveWorkoutLog = useCallback(async (entry: WorkoutLogEntry) => {
    const { data } = await dataApi.saveWorkoutLog({
      date: entry.date,
      dayOfWeek: entry.dayOfWeek,
      exercises: entry.exercises,
      notes: entry.notes,
      startedAt: entry.startedAt,
      completedAt: entry.completedAt,
    });
    if (data) {
      setState(prev => ({
        ...prev,
        workoutLogs: [...prev.workoutLogs.filter(w => w.id !== data.id), data]
          .sort((a, b) => b.date.localeCompare(a.date)),
      }));
    }
  }, []);

  const deleteWorkoutLog = useCallback(async (id: string) => {
    await dataApi.deleteWorkoutLog(id);
    setState(prev => ({
      ...prev,
      workoutLogs: prev.workoutLogs.filter(w => w.id !== id),
    }));
  }, []);

  const value: AppContextValue = {
    ...state,
    saveProfile,
    getAllExercises,
    saveSchedule,
    deleteSchedule,
    getScheduleByWeekId,
    savePreset,
    deletePreset,
    saveWorkoutLog,
    deleteWorkoutLog,
    loadWorkoutLogs,
    refreshData: loadAllData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
