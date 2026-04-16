import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { getCurrentWeekId, formatDate, getDayOfWeek, getWeekDates } from '../utils/dates';
import { DAY_NAMES } from '../types';
import { DASHBOARD_RECENT_COUNT } from '../constants';
import type { Route } from '../hooks/useRouter';
import { Moon, ArrowRight } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import styles from './Dashboard.module.css';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatVolume(kg: number): string {
  if (kg >= 10000) return `${Math.round(kg / 1000)}k`;
  if (kg >= 1000) return `${(kg / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(Math.round(kg));
}

interface DashboardProps {
  navigate: (route: Route, params?: Record<string, string>) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ navigate }) => {
  const { profile, schedules, workoutLogs } = useApp();

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const todayDayIndex = useMemo(() => getDayOfWeek(todayStr), [todayStr]);
  const currentWeekId = useMemo(() => getCurrentWeekId(), []);

  const currentSchedule = useMemo(
    () => schedules.find((s) => s.weekId === currentWeekId),
    [schedules, currentWeekId]
  );

  const todayPlan = useMemo(() => {
    if (!currentSchedule) return null;
    return currentSchedule.days.find((d) => d.dayOfWeek === todayDayIndex) ?? null;
  }, [currentSchedule, todayDayIndex]);

  const hasExercisesToday = todayPlan && todayPlan.exercises.length > 0;

  const nextTrainingDay = useMemo(() => {
    if (!currentSchedule || hasExercisesToday) return null;
    for (let offset = 1; offset <= 6; offset++) {
      const dayIndex = (todayDayIndex + offset) % 7;
      const day = currentSchedule.days.find((d) => d.dayOfWeek === dayIndex);
      if (day && day.exercises.length > 0) {
        return { name: DAY_NAMES[dayIndex], exerciseCount: day.exercises.length };
      }
    }
    return null;
  }, [currentSchedule, hasExercisesToday, todayDayIndex]);

  const monthStats = useMemo(() => {
    const currentMonth = todayStr.substring(0, 7);
    const monthIndex = new Date(todayStr + 'T00:00:00').getMonth();
    const monthName = MONTH_NAMES[monthIndex];

    const monthLogs = workoutLogs.filter(log => log.date.startsWith(currentMonth));
    const workoutCount = monthLogs.length;

    if (workoutCount === 0) return null;

    let totalVolume = 0;
    let totalSets = 0;
    for (const log of monthLogs) {
      for (const ex of log.exercises) {
        for (const set of ex.sets) {
          if (set.completed) {
            totalSets++;
            if (set.reps != null && set.weight != null) {
              totalVolume += set.reps * set.weight;
            }
          }
        }
      }
    }

    let plannedDays = 0;
    for (const schedule of schedules) {
      const weekDates = getWeekDates(schedule.weekId);
      for (const day of schedule.days) {
        if (day.exercises.length > 0) {
          const dayDate = weekDates[day.dayOfWeek];
          if (dayDate.startsWith(currentMonth) && dayDate <= todayStr) {
            plannedDays++;
          }
        }
      }
    }

    const consistency = plannedDays > 0
      ? Math.min(100, Math.round((workoutCount / plannedDays) * 100))
      : null;

    let streak = 0;
    const logDates = new Set(workoutLogs.map(l => l.date));
    const toDateStr = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const cursor = new Date(todayStr + 'T00:00:00');
    if (!logDates.has(todayStr)) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (logDates.has(toDateStr(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }

    return { monthName, workoutCount, totalVolume, totalSets, consistency, streak };
  }, [todayStr, workoutLogs, schedules]);

  const recentWorkouts = useMemo(() => workoutLogs.slice(0, DASHBOARD_RECENT_COUNT), [workoutLogs]);

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.greeting}>
          {profile ? `Hey, ${profile.firstName}` : 'Welcome'}
        </h1>
        <p className={styles.date}>
          {DAY_NAMES[todayDayIndex]}, {formatDate(todayStr)}
        </p>
      </div>

      {/* Plan prompt — shown when no schedule exists for this week */}
      {!currentSchedule && (
        <Card className={styles.planPromptCard}>
          <p className={styles.planPromptTitle}>No plan for this week</p>
          <p className={styles.planPromptDesc}>
            Set up your training days to stay on track.
          </p>
          <Button onClick={() => navigate('planner')}>
            Plan This Week
          </Button>
        </Card>
      )}

      {/* Today's plan — what's on the plate before the action CTA */}
      {currentSchedule && (
        <Card className={styles.todayCard}>
          <h2 className={styles.todayTitle}>Planned Today</h2>
          {hasExercisesToday ? (
            <div className={styles.exerciseList}>
              {todayPlan.exercises
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((ex) => (
                  <div key={ex.id} className={styles.exerciseItem}>
                    <span className={styles.exerciseName}>{ex.exerciseName}</span>
                    <span className={styles.exerciseSets}>
                      {ex.sets.length} {ex.sets.length === 1 ? 'set' : 'sets'}
                    </span>
                  </div>
                ))}
            </div>
          ) : (
            <div className={styles.restDayBlock}>
              <div className={styles.restDayHeader}>
                <Moon size={18} className={styles.restDayIcon} />
                <span className={styles.restDayLabel}>Rest Day</span>
              </div>
              <p className={styles.restDayMsg}>
                Recovery is when your muscles grow. You've earned this.
              </p>
              {nextTrainingDay && (
                <p className={styles.restDayNext}>
                  Next up: <strong>{nextTrainingDay.name}</strong> — {nextTrainingDay.exerciseCount}{' '}
                  {nextTrainingDay.exerciseCount === 1 ? 'exercise' : 'exercises'}
                </p>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('planner')}
                className={styles.restDayBtn}
              >
                View Plan <ArrowRight size={14} />
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* Record workout — primary CTA, placed after plan for context → action flow */}
      <Button
        variant="primary"
        size="lg"
        fullWidth
        onClick={() => navigate('record')}
      >
        Record Workout
      </Button>

      {/* Monthly stats — retrospective motivation */}
      {monthStats && (
        <Card variant="elevated" className={styles.statsCard}>
          <span className={styles.statsMonth}>{monthStats.monthName}</span>
          <div className={styles.statsGrid}>
            <div className={styles.stat}>
              <span className={styles.statValue}>{monthStats.workoutCount}</span>
              <span className={styles.statLabel}>workouts</span>
            </div>
            {monthStats.consistency !== null && (
              <div className={styles.stat}>
                <span className={styles.statValue}>{monthStats.consistency}%</span>
                <span className={styles.statLabel}>consistency</span>
                <div className={styles.progressBar}>
                  <div
                    className={styles.progressFill}
                    style={{ width: `${monthStats.consistency}%` }}
                  />
                </div>
              </div>
            )}
            <div className={styles.stat}>
              <span className={styles.statValue}>
                {monthStats.totalVolume > 0
                  ? formatVolume(monthStats.totalVolume)
                  : monthStats.totalSets}
              </span>
              <span className={styles.statLabel}>
                {monthStats.totalVolume > 0 ? 'kg lifted' : 'sets done'}
              </span>
            </div>
            {monthStats.streak > 0 && (
              <div className={styles.stat}>
                <span className={styles.statValue}>{monthStats.streak}</span>
                <span className={styles.statLabel}>day streak</span>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Recent workouts — history */}
      {recentWorkouts.length > 0 && (
        <div className={styles.recentSection}>
          <div className={styles.recentSectionHeader}>
            <h2 className={styles.sectionTitle}>Recent</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('log')}>
              View all
            </Button>
          </div>
          <div className={styles.recentList}>
            {recentWorkouts.map((log) => (
              <Card
                key={log.id}
                className={styles.recentCard}
                onClick={() => navigate('log-detail', { id: log.id })}
              >
                <div className={styles.recentHeader}>
                  <span className={styles.recentDate}>{formatDate(log.date)}</span>
                  <span className={styles.recentCount}>
                    {log.exercises.length} {log.exercises.length === 1 ? 'exercise' : 'exercises'}
                  </span>
                </div>
                <p className={styles.recentExercises}>
                  {log.exercises
                    .slice()
                    .sort((a, b) => a.order - b.order)
                    .map((e) => e.exerciseName)
                    .join(' / ')}
                </p>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
