import type { Tables } from '../types/database';
import { addDateKeyDays } from './datesAndTime';

export type HabitLogsIndex = Record<string, Record<string, number>>;
export type HabitLogRow = Pick<Tables<'habit_logs'>, 'id' | 'habit_id' | 'log_date' | 'value'>;

export interface HabitStatsValues {
  total: number;
  thisYear: number;
  thisMonth: number;
  maxStreak: number;
  yearStreak: number;
  monthStreak: number;
}

export function indexHabitLogs(rows: HabitLogRow[]): HabitLogsIndex {
  const index: HabitLogsIndex = {};
  for (const row of rows) {
    const days = index[row.habit_id] ??= {};
    days[row.log_date] = (days[row.log_date] ?? 0) + row.value;
  }
  return index;
}

export function withLogValue(index: HabitLogsIndex, habitId: string, date: string, value: number): HabitLogsIndex {
  const days = { ...index[habitId] };
  if (value === 0) delete days[date];
  else days[date] = value;
  return { ...index, [habitId]: days };
}

function longestStreak(keys: string[]): number {
  let longest = 0;
  let streak = 0;
  let previous = '';
  for (const key of keys.sort()) {
    streak = previous && addDateKeyDays(previous, 1) === key ? streak + 1 : 1;
    longest = Math.max(longest, streak);
    previous = key;
  }
  return longest;
}

export function calculateHabitStats(days: Record<string, number>, todayKey: string): HabitStatsValues {
  const year = todayKey.slice(0, 4);
  const month = todayKey.slice(0, 7);
  const entries = Object.entries(days);
  const active = entries.filter(([, value]) => value > 0).map(([date]) => date);
  const sum = (prefix: string) => entries.reduce((total, [date, value]) => total + (date.startsWith(prefix) ? value : 0), 0);
  return {
    total: sum(''),
    thisYear: sum(year),
    thisMonth: sum(month),
    maxStreak: longestStreak([...active]),
    yearStreak: longestStreak(active.filter((date) => date.startsWith(year))),
    monthStreak: longestStreak(active.filter((date) => date.startsWith(month))),
  };
}
