import type { HabitLog, CustomUnit } from '../types/habit';
import { addDays, formatDateKey, formatHabitValue } from '../utils/datesAndTime';
import './HabitStats.css';

interface HabitStatsProps {
  logs: HabitLog[];
  unit: CustomUnit;
  now?: Date;
}

interface HabitStatsValues {
  total: number;
  thisYear: number;
  thisMonth: number;
  maxStreak: number;
  yearStreak: number;
  monthStreak: number;
}

function getLongestStreak(dateKeys: string[]): number {
  const sortedDates = [...new Set(dateKeys)].sort();
  let longest = 0;
  let current = 0;
  let previousDate: Date | null = null;

  for (const dateKey of sortedDates) {
    const [year, month, day] = dateKey.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const isConsecutive = previousDate !== null &&
      formatDateKey(addDays(previousDate, 1)) === dateKey;

    current = isConsecutive ? current + 1 : 1;
    longest = Math.max(longest, current);
    previousDate = date;
  }

  return longest;
}

function calculateHabitStats(logs: HabitLog[], now: Date): HabitStatsValues {
  const currentYear = String(now.getFullYear());
  const currentMonth = `${currentYear}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const valueByDate = new Map<string, number>();

  for (const log of logs) {
    valueByDate.set(log.date, (valueByDate.get(log.date) ?? 0) + log.minutes);
  }

  const activeDates = [...valueByDate.entries()]
    .filter(([, value]) => value > 0)
    .map(([dateKey]) => dateKey);
  const thisYearDates = activeDates.filter((dateKey) => dateKey.startsWith(`${currentYear}-`));
  const thisMonthDates = activeDates.filter((dateKey) => dateKey.startsWith(`${currentMonth}-`));

  return {
    total: logs.reduce((sum, log) => sum + log.minutes, 0),
    thisYear: logs.reduce((sum, log) => sum + (log.date.startsWith(`${currentYear}-`) ? log.minutes : 0), 0),
    thisMonth: logs.reduce((sum, log) => sum + (log.date.startsWith(`${currentMonth}-`) ? log.minutes : 0), 0),
    maxStreak: getLongestStreak(activeDates),
    yearStreak: getLongestStreak(thisYearDates),
    monthStreak: getLongestStreak(thisMonthDates),
  };
}

export function HabitStats({ logs, unit, now = new Date() }: HabitStatsProps) {
  const stats = calculateHabitStats(logs, now);
  const valueItems = [
    { label: 'Total', value: formatHabitValue(stats.total, unit) },
    { label: 'This year', value: formatHabitValue(stats.thisYear, unit) },
    { label: 'This month', value: formatHabitValue(stats.thisMonth, unit) },
  ];
  const streakItems = [
    { label: 'Max in a row', value: stats.maxStreak },
    { label: 'This year in a row', value: stats.yearStreak },
    { label: 'This month in a row', value: stats.monthStreak },
  ];

  return (
    <div className="habit-stats" aria-label="Habit statistics">
      <div className="habit-stats-row">
        {valueItems.map((item) => (
          <div className="habit-stat" key={item.label}>
            <span className="habit-stat-label">{item.label}</span>
            <strong className="habit-stat-value">{item.value}</strong>
          </div>
        ))}
      </div>
      <div className="habit-stats-row habit-streaks-row">
        {streakItems.map((item) => (
          <div className="habit-stat" key={item.label}>
            <span className="habit-stat-label">{item.label}</span>
            <strong className="habit-stat-value">{item.value} {item.value === 1 ? 'day' : 'days'}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
