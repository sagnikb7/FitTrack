const AUTH_BASE = '/api/auth';
const DATA_BASE = '/api/data';

interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
}

async function request<T>(base: string, endpoint: string, options?: RequestInit): Promise<ApiResponse<T>> {
  const res = await fetch(`${base}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    ...options,
  });

  const body = await res.json();

  if (!res.ok) {
    return { error: body.error || `Request failed (${res.status})` };
  }

  return { data: body };
}

function authRequest<T>(endpoint: string, options?: RequestInit) {
  return request<T>(AUTH_BASE, endpoint, options);
}

function dataRequest<T>(endpoint: string, options?: RequestInit) {
  return request<T>(DATA_BASE, endpoint, options);
}

// --- Auth API (unchanged) ---

export const authApi = {
  register: (email: string, password: string, confirmPassword: string) =>
    authRequest('/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, confirmPassword }),
    }),

  login: (email: string, password: string) =>
    authRequest('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () =>
    authRequest('/logout', { method: 'POST' }),

  me: () =>
    authRequest('/me'),

  completeOnboarding: (data: {
    firstName: string;
    lastName: string;
    dob: string;
    gender: string;
  }) =>
    authRequest('/onboarding', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  forgotPassword: (email: string) =>
    authRequest('/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (token: string, password: string) =>
    authRequest('/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    }),
};

// --- Data API (replaces IndexedDB) ---

import type { UserProfile, ExerciseDefinition, WeeklySchedule, WeeklyPreset, WorkoutLogEntry } from '../types';

export const dataApi = {
  // Profile
  getProfile: () =>
    dataRequest<UserProfile>('/profile'),

  updateProfile: (profile: { firstName: string; lastName: string; weight: number; dob: string; gender: string }) =>
    dataRequest<UserProfile>('/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    }),

  // Custom exercises
  getCustomExercises: () =>
    dataRequest<ExerciseDefinition[]>('/exercises'),

  createCustomExercise: (exercise: { name: string; category: string }) =>
    dataRequest<ExerciseDefinition>('/exercises', {
      method: 'POST',
      body: JSON.stringify(exercise),
    }),

  deleteCustomExercise: (id: string) =>
    dataRequest<void>(`/exercises/${id}`, { method: 'DELETE' }),

  // Schedules
  getSchedules: () =>
    dataRequest<WeeklySchedule[]>('/schedules'),

  saveSchedule: (schedule: { weekId: string; days: WeeklySchedule['days'] }) =>
    dataRequest<WeeklySchedule>('/schedules', {
      method: 'PUT',
      body: JSON.stringify(schedule),
    }),

  deleteSchedule: (id: string) =>
    dataRequest<void>(`/schedules/${id}`, { method: 'DELETE' }),

  // Presets
  getPresets: () =>
    dataRequest<WeeklyPreset[]>('/presets'),

  savePreset: (preset: { id?: string; name: string; days: WeeklyPreset['days'] }) =>
    dataRequest<WeeklyPreset>('/presets', {
      method: 'PUT',
      body: JSON.stringify(preset),
    }),

  deletePreset: (id: string) =>
    dataRequest<void>(`/presets/${id}`, { method: 'DELETE' }),

  // Workout logs
  getWorkoutLogs: () =>
    dataRequest<WorkoutLogEntry[]>('/workout-logs'),

  saveWorkoutLog: (entry: Omit<WorkoutLogEntry, 'id' | 'createdAt'> & { id?: string }) =>
    dataRequest<WorkoutLogEntry>('/workout-logs', {
      method: 'POST',
      body: JSON.stringify(entry),
    }),

  updateWorkoutLog: (id: string, entry: Omit<WorkoutLogEntry, 'id' | 'createdAt'>) =>
    dataRequest<WorkoutLogEntry>(`/workout-logs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(entry),
    }),

  deleteWorkoutLog: (id: string) =>
    dataRequest<void>(`/workout-logs/${id}`, { method: 'DELETE' }),
};
