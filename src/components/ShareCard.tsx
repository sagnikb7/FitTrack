import { useRef, useState, useMemo, useCallback } from 'react';
import { toPng } from 'html-to-image';
import { useApp } from '../context/AppContext';
import { getWeekDates } from '../utils/dates';
import { X, Download, Share2 } from 'lucide-react';
import Button from './ui/Button';
import styles from './ShareCard.module.css';

const APP_URL = 'https://fittrack-cuq2.onrender.com';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatVolume(kg: number): string {
  if (kg >= 10000) return `${Math.round(kg / 1000)}k`;
  if (kg >= 1000) return `${(kg / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(Math.round(kg));
}

interface ShareCardProps {
  open: boolean;
  onClose: () => void;
}

export default function ShareCard({ open, onClose }: ShareCardProps) {
  const { profile, workoutLogs, schedules } = useApp();
  const cardRef = useRef<HTMLDivElement>(null);
  const [generating, setGenerating] = useState(false);

  const todayStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }, []);

  const stats = useMemo(() => {
    const currentMonth = todayStr.substring(0, 7);
    const monthIndex = new Date(todayStr + 'T00:00:00').getMonth();
    const monthName = MONTH_NAMES[monthIndex];

    const monthLogs = workoutLogs.filter(log => log.date.startsWith(currentMonth));
    const workoutCount = monthLogs.length;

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

  const generateImage = useCallback(async () => {
    if (!cardRef.current) return null;
    setGenerating(true);
    try {
      return await toPng(cardRef.current, { pixelRatio: 3, quality: 0.95 });
    } finally {
      setGenerating(false);
    }
  }, []);

  const handleDownload = useCallback(async () => {
    const dataUrl = await generateImage();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = 'fittrack-stats.png';
    link.href = dataUrl;
    link.click();
  }, [generateImage]);

  const handleShare = useCallback(async () => {
    const dataUrl = await generateImage();
    if (!dataUrl) return;

    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], 'fittrack-stats.png', { type: 'image/png' });
    const shareText = `I've been crushing my workouts with FitTrack! Give it a try: ${APP_URL}`;

    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ text: shareText, files: [file] });
        return;
      } catch {
        // User cancelled or share failed, fall through to fallback
      }
    }

    // Fallback: download image + open WhatsApp
    const link = document.createElement('a');
    link.download = 'fittrack-stats.png';
    link.href = dataUrl;
    link.click();

    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(waUrl, '_blank');
  }, [generateImage]);

  if (!open || !profile) return null;

  const hasStats = stats.workoutCount > 0;
  const memberSince = new Date(profile.createdAt);
  const memberMonthYear = `${MONTH_NAMES[memberSince.getMonth()]} ${memberSince.getFullYear()}`;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>

        <div className={styles.cardWrapper}>
          <div ref={cardRef} className={styles.card}>
            <div className={styles.cardGlow} />

            <div className={styles.cardBranding}>
              <span className={styles.cardLogo}>FitTrack</span>
              <div className={styles.cardAccentLine} />
            </div>

            {hasStats ? (
              <>
                <span className={styles.cardMonth}>My {stats.monthName}</span>

                <div className={styles.statsGlass}>
                  <div className={styles.heroStat}>
                    <span className={styles.heroValue}>{stats.workoutCount}</span>
                    <span className={styles.heroLabel}>
                      {stats.workoutCount === 1 ? 'workout' : 'workouts'}
                    </span>
                  </div>

                  <div className={styles.statsDivider} />

                  <div className={styles.secondaryRow}>
                    {stats.consistency !== null && (
                      <div className={styles.secondaryStat}>
                        <span className={styles.secondaryValue}>{stats.consistency}%</span>
                        <span className={styles.secondaryLabel}>consistency</span>
                      </div>
                    )}
                    <div className={styles.secondaryStat}>
                      <span className={styles.secondaryValue}>
                        {stats.totalVolume > 0
                          ? formatVolume(stats.totalVolume)
                          : stats.totalSets}
                      </span>
                      <span className={styles.secondaryLabel}>
                        {stats.totalVolume > 0 ? 'kg lifted' : 'sets done'}
                      </span>
                    </div>
                  </div>

                  {stats.streak > 0 && (
                    <>
                      <div className={styles.statsDivider} />
                      <div className={styles.streakStat}>
                        <span className={styles.streakValue}>{stats.streak}</span>
                        <span className={styles.streakLabel}>day streak</span>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className={styles.noStatsBlock}>
                <span className={styles.noStatsTitle}>Just started my</span>
                <span className={styles.noStatsTitle}>fitness journey</span>
                <span className={styles.noStatsSince}>Member since {memberMonthYear}</span>
              </div>
            )}

            <span className={styles.cardAttribution}>— {profile.firstName}</span>

            <div className={styles.cardCta}>
              <div className={styles.cardAccentLine} />
              <span className={styles.cardCtaText}>give it a try</span>
              <span className={styles.cardCtaUrl}>fittrack-cuq2.onrender.com</span>
            </div>
          </div>
        </div>

        <div className={styles.actions}>
          <Button variant="secondary" onClick={handleDownload} disabled={generating}>
            <Download size={16} />
            Save
          </Button>
          <Button variant="primary" onClick={handleShare} disabled={generating}>
            <Share2 size={16} />
            Share
          </Button>
        </div>
      </div>
    </div>
  );
}
