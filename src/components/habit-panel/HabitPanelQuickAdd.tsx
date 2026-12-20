import type { CSSProperties } from 'react';
import type { ColorScale, CustomUnit } from '../../types/habit';
import { formatHabitValue, getCellColor } from '../../utils/datesAndTime';

interface HabitPanelQuickAddProps {
  values: number[];
  todayKey: string;
  todayValue: number;
  unit: CustomUnit;
  colorScale: ColorScale;
  horizontal: boolean;
  onQuickAdd?: (value: number) => void;
  onResetToday?: () => void;
}

export function HabitPanelQuickAdd({ values, todayKey, todayValue, unit, colorScale, horizontal, onQuickAdd, onResetToday }: HabitPanelQuickAddProps) {
  if (!onQuickAdd && !onResetToday) return null;
  return (
    <div className={`quick-add-list${horizontal ? ' quick-add-list-horizontal' : ''}`}>
      <span className="quick-add-label">Add today:</span>
      {onQuickAdd && values.slice(0, 5).map((value, index) => (
        <button
          key={index}
          type="button"
          className="quick-add-button"
          onClick={() => onQuickAdd(value)}
          title={`Agregar ${formatHabitValue(value, unit)} al día de hoy (${todayKey})`}
          style={{ '--quick-add-hover-color': getCellColor(todayValue + value, colorScale) } as CSSProperties}
        >
          +{formatHabitValue(value, unit)}
        </button>
      ))}
      {onResetToday && (
        <button
          type="button"
          className="quick-add-button reset-day-button"
          onClick={onResetToday}
          title="Reiniciar el registro de hoy"
          style={{ '--quick-add-hover-color': getCellColor(0, colorScale) } as CSSProperties}
        >
          Reset
        </button>
      )}
    </div>
  );
}
