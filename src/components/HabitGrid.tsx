import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { DAY_NAMES, MONTH_NAMES, formatHabitValue, getCellColor } from '../utils/datesAndTime';
import type { ColorScale, CustomUnit, HabitDay, HabitPanelInfo, MonthLabel } from '../types/habit';
import type { HabitStatsValues } from '../utils/habitLogs';
import { HabitStats } from './HabitStats';
import './HabitGrid.css';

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
  onCellClick: (dateKey: string, cellMeta?: HabitCellMeta) => void;
}

export interface HabitGridProps extends HabitGridMatrixProps {
  panelInfo: HabitPanelInfo;
  settingsButton?: ReactNode;
  stats: HabitStatsValues;
  todayKey: string;
  todayValue: number;
  quickAddValues?: number[];
  onQuickAdd: (minutes: number) => void;
  onResetToday: () => void;
}

function getThemedColorScale(colorScale: ColorScale, isDark: boolean): ColorScale {
  return {
    ...colorScale,
    colors: isDark ? [...colorScale.colors].reverse() : colorScale.colors,
    emptyColor: 'var(--cell-empty)',
  };
}

export function HabitGridMatrix({ weeks, monthLabels, orderedDayLabels, colorScale, unit, isDark, onCellClick }: HabitGridMatrixProps) {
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
              <div key={idx} className="day-label">{label}</div>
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
      {tooltip && (
        <div className="habit-tooltip" style={{ left: tooltip.x, top: tooltip.y - 8 }}>
          {tooltip.text}
          <span className="tooltip-arrow" />
        </div>
      )}
    </div>
  );
}

export function HabitGrid({ panelInfo, settingsButton, weeks, monthLabels, orderedDayLabels, colorScale, unit, isDark, stats, todayKey, todayValue, quickAddValues = [], onCellClick, onQuickAdd, onResetToday }: HabitGridProps) {
  const themedColorScale = getThemedColorScale(colorScale, isDark);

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

  return (
    <section className="habit-panel">
      <div className="grid-card">
        <header className="habit-panel-heading">
          <div className="habit-panel-title-row">
            <h2 className="habit-panel-title">{panelInfo.title}</h2>
            {settingsButton}
          </div>
        </header>

        <div className="habit-overview-row">
          <div className="habit-overview-info">
            <p className="habit-today-value" aria-live="polite">
              Hoy: {formatHabitValue(todayValue, unit)}
            </p>
            <p className="habit-panel-description">{panelInfo.description}</p>
            <HabitStats stats={stats} unit={unit} />
          </div>
          <div className="quick-add-list">
            <span className="quick-add-label">Add today:</span>
            {quickAddValues.slice(0, 5).map((minutes, index) => (
              <button
                key={index}
                type="button"
                className="quick-add-button"
                onClick={() => onQuickAdd(minutes)}
                title={`Agregar ${formatHabitValue(minutes, unit)} al día de hoy (${todayKey})`}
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
              Reset
            </button>
          </div>
        </div>

        <div className="habit-grid-frame">
          <div className="grid-main-row">
            <HabitGridMatrix
              weeks={weeks}
              monthLabels={monthLabels}
              orderedDayLabels={orderedDayLabels}
              colorScale={colorScale}
              unit={unit}
              isDark={isDark}
              onCellClick={onCellClick}
            />
          </div>
        </div>

        <div className="color-legend" aria-label="Leyenda de colores">
          {themedColorScale.colors.map((color, idx) => (
            <div key={idx} className="legend-item">
              <span className="legend-swatch" style={{ backgroundColor: color }} />
              <span className="legend-label">{getLegendLabel(idx)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
