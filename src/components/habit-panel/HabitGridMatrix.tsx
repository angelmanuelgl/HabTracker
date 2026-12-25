import { useLayoutEffect, useRef, useState } from 'react';
import { DAY_NAMES, MONTH_NAMES, formatHabitValue, getCellColor } from '../../utils/datesAndTime';
import type { ColorScale, CustomUnit, HabitDay, MonthLabel } from '../../types/habit';
import { getThemedColorScale } from './habitPanelColors';
import '../HabitGrid.css';

export interface HabitCellMeta {
  date: Date;
  dateKey: string;
  minutes: number;
  unit: CustomUnit;
  isDark: boolean;
}

export interface HabitGridMatrixProps {
  weeks: HabitDay[][];
  monthLabels: MonthLabel[];
  orderedDayLabels: string[];
  colorScale: ColorScale;
  unit: CustomUnit;
  isDark: boolean;
  onCellClick?: (dateKey: string, cellMeta?: HabitCellMeta) => void;
  allowCellClick?: boolean;
}

export function HabitGridMatrix({ weeks, monthLabels, orderedDayLabels, colorScale, unit, isDark, onCellClick, allowCellClick = true }: HabitGridMatrixProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const pinnedRight = useRef(true);
  const [tooltip, setTooltip] = useState<{ text: string; x: number; y: number } | null>(null);
  const [hoverTimer, setHoverTimer] = useState<number | null>(null);
  const themedColorScale = getThemedColorScale(colorScale, isDark);
  const firstDate = weeks[0]?.[0]?.dateKey;
  const lastDate = weeks.at(-1)?.at(-1)?.dateKey;

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    pinnedRight.current = true;
    const alignRight = () => {
      if (pinnedRight.current) element.scrollLeft = element.scrollWidth - element.clientWidth;
    };
    alignRight();
    const observer = new ResizeObserver(alignRight);
    observer.observe(element);
    return () => observer.disconnect();
  }, [firstDate, lastDate]);

  function buildTooltipText(date: Date, minutes: number): string {
    return `${formatHabitValue(minutes, unit)} on ${DAY_NAMES[date.getDay()]}, ${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  }

  function handleCellMouseEnter(e: React.MouseEvent<HTMLButtonElement>, date: Date, minutes: number) {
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
    <div className="habit-grid-matrix">
      <div className="grid-layout">
          <div className="day-labels">
            <div className="day-label-spacer" />
              {orderedDayLabels.map((label, idx) => (
                <div key={idx} className="day-label">
                  {idx % 2 === 0 ? label : ''}
                </div>
              ))}
          </div>
          <div
            className="grid-scroll"
            ref={scrollRef}
            tabIndex={0}
            role="region"
            aria-label="Calendario de hábitos, desplazable horizontalmente"
            onScroll={(event) => {
              const element = event.currentTarget;
              pinnedRight.current = element.scrollWidth - element.clientWidth - element.scrollLeft <= 2;
              handleCellMouseLeave();
            }}
          >
          <div className="grid-data">
            <div className="month-labels">
              {weeks.map((_, wIdx) => {
                const found = monthLabels.find((month) => month.weekIndex === wIdx);
                return <div key={wIdx} className="month-label">{found ? found.label : ''}</div>;
              })}
            </div>
            <div className="week-columns">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="week-column">
                  {week.map((day) => (
                    <button
                      key={day.dateKey}
                      type="button"
                      className="habit-cell"
                      aria-label={`${day.dateKey}: ${formatHabitValue(day.minutes, unit)}`}
                      aria-disabled={!allowCellClick || !onCellClick}
                      tabIndex={allowCellClick && onCellClick ? 0 : -1}
                      onClick={allowCellClick && onCellClick ? () => onCellClick(day.dateKey, { date: day.date, dateKey: day.dateKey, minutes: day.minutes, unit, isDark }) : undefined}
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
      {tooltip && (
        <div className="habit-tooltip" style={{ left: tooltip.x, top: tooltip.y - 8 }}>
          {tooltip.text}
          <span className="tooltip-arrow" />
        </div>
      )}
    </div>
  );
}

