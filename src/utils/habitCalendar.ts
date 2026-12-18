import { addDateKeyDays, alignToWeekStart, dateFromKey, DAY_NAMES, formatDateKey, MONTH_NAMES } from './datesAndTime';
import type { HabitDay, MonthLabel } from '../types/habit';

export function buildHabitCalendar(today: string, mode: 'rolling' | number, weekStartsOn: number) {
  const anchor = mode === 'rolling' ? addDateKeyDays(today, -364) : `${mode}-01-01`;
  const start = formatDateKey(alignToWeekStart(dateFromKey(anchor), weekStartsOn));
  const end = addDateKeyDays(start, 53 * 7 - 1);
  const weeks: HabitDay[][] = Array.from({ length: 53 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const dateKey = addDateKeyDays(start, week * 7 + day);
      return { date: dateFromKey(dateKey), dateKey, minutes: 0 };
    }),
  );
  const monthLabels: MonthLabel[] = [];
  weeks.forEach((days, weekIndex) => {
    const firstOfMonth = days.find((day) => day.date.getDate() === 1);
    if (firstOfMonth && weekIndex < weeks.length - 1) {
      monthLabels.push({ weekIndex, label: MONTH_NAMES[firstOfMonth.date.getMonth()] });
    } else if (weekIndex === 0) {
      const first = days[0].date;
      const remaining = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate() - first.getDate();
      if (remaining >= 14) monthLabels.push({ weekIndex, label: MONTH_NAMES[first.getMonth()] });
    }
  });
  const orderedDayLabels = Array.from({ length: 7 }, (_, index) => DAY_NAMES[(weekStartsOn + index) % 7]);
  return { start, end, weeks, monthLabels, orderedDayLabels };
}

export function applyCalendarValues(weeks: HabitDay[][], days: Record<string, number>): HabitDay[][] {
  return weeks.map((week) => week.map((day) => ({ ...day, minutes: days[day.dateKey] ?? 0 })));
}
