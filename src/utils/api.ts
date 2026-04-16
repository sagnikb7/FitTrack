import { API_AUTH_BASE, API_DATA_BASE } from '../config';

const AUTH_BASE = API_AUTH_BASE;
const DATA_BASE = API_DATA_BASE;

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

import type { UserProfile, WeeklySchedule, WeeklyPreset, WorkoutLogEntry } from '../types';

export const dataApi = {
  // Onboarding
  completeOnboarding: (data: {
    firstName: string;
    lastName: string;
    dob: string;
    gender: string;
  }) =>
    dataRequest('/profile/onboarding', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Profile
  getProfile: () =>
    dataRequest<UserProfile>('/profile'),

  updateProfile: (profile: { firstName: string; lastName: string; weight: number; dob: string; gender: string }) =>
    dataRequest<UserProfile>('/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    }),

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
  getWorkoutLogs: (range?: { from?: string; to?: string }) => {
    const params = new URLSearchParams();
    if (range?.from) params.set('from', range.from);
    if (range?.to) params.set('to', range.to);
    const qs = params.toString();
    return dataRequest<WorkoutLogEntry[]>(`/workout-logs${qs ? `?${qs}` : ''}`);
  },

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
