export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  weight: number; // in kg
  dob: string; // ISO date string
  gender: 'male' | 'female' | 'other';
  createdAt: string;
  updatedAt: string;
}

export interface ExerciseDefinition {
  id: string;
  name: string;
  category: 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'core' | 'compound' | 'cardio';
  isCustom: boolean;
}

export interface PlannedSet {
  targetReps: string; // e.g. "8-10" or "12"
  targetWeight?: number; // optional, in kg
}

export interface PlannedExercise {
  id: string;
  exerciseId: string;
  exerciseName: string;
  sets: PlannedSet[];
  order: number;
}

export interface DayPlan {
  dayOfWeek: number; // 0=Monday, 1=Tuesday, ..., 6=Sunday
  exercises: PlannedExercise[];
}

export interface WeeklySchedule {
  id: string;
  weekId: string; // ISO week start date, e.g. "2026-04-13"
  days: DayPlan[];
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyPreset {
  id: string;
  name: string;
  days: DayPlan[];
  createdAt: string;
  updatedAt: string;
}

export interface RecordedSet {
  reps: number | null;
  weight: number | null;
  completed: boolean;
}

export interface RecordedExercise {
  id: string;
  exerciseId: string;
  exerciseName: string;
  sets: RecordedSet[];
  wasPlanned: boolean;
  completed: boolean;
  order: number;
}

export interface WorkoutLogEntry {
  id: string;
  date: string; // ISO date string
  dayOfWeek: number;
  exercises: RecordedExercise[];
  notes?: string;
  startedAt: string;
  completedAt?: string;
  createdAt: string;
}

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

export const MAX_EXERCISES_PER_DAY = 15;
