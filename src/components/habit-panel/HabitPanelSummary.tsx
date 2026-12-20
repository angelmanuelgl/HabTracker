import type { CustomUnit } from '../../types/habit';
import type { HabitStatsValues } from '../../utils/habitLogs';
import { formatHabitValue } from '../../utils/datesAndTime';
import { HabitStats } from '../HabitStats';
import { HabitPanelDescription } from './HabitPanelHeader';

export function HabitPanelSummary({ todayValue, description, stats, unit }: {
  todayValue: number;
  description: string;
  stats: HabitStatsValues;
  unit: CustomUnit;
}) {
  return (
    <div className="habit-overview-info">
      <p className="habit-today-value" aria-live="polite">Hoy: {formatHabitValue(todayValue, unit)}</p>
      <HabitPanelDescription description={description} />
      <HabitStats stats={stats} unit={unit} />
    </div>
  );
}
