import type { CustomUnit } from '../types/habit';
import { formatHabitValue } from '../utils/datesAndTime';
import type { HabitStatsValues } from '../utils/habitLogs';
import './HabitStats.css';

interface HabitStatsProps {
  stats: HabitStatsValues;
  unit: CustomUnit;
}
export function HabitStats({ stats, unit }: HabitStatsProps) {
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
