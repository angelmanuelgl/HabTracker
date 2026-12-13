import { useState } from 'react';
import type { CSSProperties } from 'react';
import { DAY_NAMES, MONTH_NAMES, formatDateKey, formatHabitValue, getCellColor } from '../utils/datesAndTime';
import type { ColorScale, CustomUnit, HabitDay, HabitPanelInfo, MonthLabel } from '../types/habit';
import './HabitGrid.css';

export interface HabitCellMeta {
  date: Date;
  dateKey: string;
  minutes: number;
  unit: CustomUnit;
  isDark: boolean;
}

export interface HabitGridProps {
  panelInfo: HabitPanelInfo;
  weeks: HabitDay[][];
  monthLabels: MonthLabel[];
  orderedDayLabels: string[];
  colorScale: ColorScale;
  unit: CustomUnit;
  isDark: boolean;
  todayValue: number;
  quickAddValues?: number[];
  onCellClick: (dateKey: string, cellMeta?: HabitCellMeta) => void;
  onQuickAdd: (minutes: number) => void;
  onResetToday: () => void;
}

export function HabitGrid({ panelInfo, weeks, monthLabels, orderedDayLabels, colorScale, unit, isDark, todayValue, quickAddValues = [], onCellClick, onQuickAdd, onResetToday }: HabitGridProps) {
  const [tooltip, setTooltip] = useState<{ text: string; x: number; y: number } | null>(null);
  const [hoverTimer, setHoverTimer] = useState<number | null>(null);
  const cellColors = isDark ? [...colorScale.colors].reverse() : colorScale.colors;
  const themedColorScale = { ...colorScale, colors: cellColors, emptyColor: 'var(--cell-empty)' };

  function buildTooltipText(date: Date, minutes: number): string {
    return `${formatHabitValue(minutes, unit)} on ${DAY_NAMES[date.getDay()]}, ${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  }

  function getLegendLabel(colorIndex: number): string {
    const threshold = colorScale.thresholds[colorIndex];
    if (threshold !== undefined) {
      return `≤ ${formatHabitValue(Math.max(0, threshold - 1), unit)}`;
    }

    const lastThreshold = colorScale.thresholds[colorScale.thresholds.length - 1];
    return lastThreshold === undefined
      ? `≥ ${formatHabitValue(1, unit)}`
      : `≥ ${formatHabitValue(lastThreshold, unit)}`;
  }

  function handleCellMouseEnter(e: React.MouseEvent<HTMLDivElement>, date: Date, minutes: number) {
    if (hoverTimer) clearTimeout(hoverTimer);
    const rect = e.currentTarget.getBoundingClientRect();
    const tooltipHalfWidth = Math.min(168, Math.max(0, (window.innerWidth - 24) / 2));
    const centerX = Math.min(
      Math.max(rect.left + rect.width / 2, tooltipHalfWidth + 12),
      window.innerWidth - tooltipHalfWidth - 12,
    );
    const topY = Math.max(rect.top, 64);
    const timerId = window.setTimeout(() => {
      setTooltip({ text: buildTooltipText(date, minutes), x: centerX, y: topY });
    }, 150);
    setHoverTimer(timerId);
  }

  function handleCellMouseLeave() {
    if (hoverTimer) {
      clearTimeout(hoverTimer);
      setHoverTimer(null);
    }
    setTooltip(null);
  }

  return (
    <section className="habit-panel">
      <header className="habit-panel-heading">
        <h2 className="habit-panel-title">{panelInfo.title}</h2>
        <div className="habit-summary-row">
          <p className="habit-today-value" aria-live="polite">
            Hoy: {formatHabitValue(todayValue, unit)}
          </p>
          <div className="color-legend" aria-label="Leyenda de colores">
            {themedColorScale.colors.map((color, idx) => (
              <div key={idx} className="legend-item">
                <span className="legend-swatch" style={{ backgroundColor: color }} />
                <span className="legend-label">{getLegendLabel(idx)}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="habit-panel-description">{panelInfo.description}</p>
      </header>

      <div className="quick-add-list">
        {quickAddValues.slice(0, 5).map((minutes, index) => (
          <button
            key={index}
            type="button"
            className="quick-add-button"
            onClick={() => onQuickAdd(minutes)}
            title={`Agregar ${formatHabitValue(minutes, unit)} al día de hoy (${formatDateKey(new Date())})`}
            style={{ '--quick-add-hover-color': getCellColor(todayValue + minutes, themedColorScale) } as CSSProperties}
          >
            +{formatHabitValue(minutes, unit)}
          </button>
        ))}
        <button
          type="button"
          className="quick-add-button reset-day-button"
          onClick={onResetToday}
          title="Reiniciar el registro de hoy"
          style={{ '--quick-add-hover-color': getCellColor(0, themedColorScale) } as CSSProperties}
        >
          Reset Today
        </button>
      </div>

      <div className="grid-scroll">
        <div className="grid-card">
          <div className="grid-layout">
            <div className="day-labels">
              <div className="day-label-spacer" />
              {orderedDayLabels.map((label, idx) => (
                <div key={idx} className="day-label">{label}</div>
              ))}
            </div>
            <div className="grid-data">
              <div className="month-labels" style={{ gridTemplateColumns: `repeat(${weeks.length}, 13px)` }}>
                {weeks.map((_, wIdx) => {
                  const found = monthLabels.find((month) => month.weekIndex === wIdx);
                  return <div key={wIdx} className="month-label">{found ? found.label : ''}</div>;
                })}
              </div>
              <div className="week-columns">
                {weeks.map((week, wIdx) => (
                  <div key={wIdx} className="week-column">
                    {week.map((day) => (
                      <div
                        key={day.dateKey}
                        className="habit-cell"
                        onClick={() => onCellClick(day.dateKey, { date: day.date, dateKey: day.dateKey, minutes: day.minutes, unit, isDark })}
                        onMouseEnter={(event) => handleCellMouseEnter(event, day.date, day.minutes)}
                        onMouseLeave={handleCellMouseLeave}
                        style={{ backgroundColor: getCellColor(day.minutes, themedColorScale) }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {tooltip && (
        <div className="habit-tooltip" style={{ left: tooltip.x, top: tooltip.y - 8 }}>
          {tooltip.text}
          <span className="tooltip-arrow" />
        </div>
      )}
    </section>
  );
}
