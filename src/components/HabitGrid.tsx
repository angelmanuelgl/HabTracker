import { useState } from 'react';
import { DAY_NAMES, MONTH_NAMES, formatDateKey, formatHabitValue, getCellColor } from '../utils/datesAndTime';
import type { ColorScale, CustomUnit, HabitDay, MonthLabel } from '../types/habit';

export interface HabitGridProps {
  weeks: HabitDay[][];
  monthLabels: MonthLabel[];
  orderedDayLabels: string[];
  colorScale: ColorScale;
  unit: CustomUnit;
  quickAddValues?: number[];
  onCellClick: (dateKey: string) => void;
  onQuickAdd: (minutes: number) => void;
}

export function HabitGrid({ weeks, monthLabels, orderedDayLabels, colorScale, unit, quickAddValues = [], onCellClick, onQuickAdd }: HabitGridProps) {
  const [tooltip, setTooltip] = useState<{ text: string; x: number; y: number } | null>(null);
  const [hoverTimer, setHoverTimer] = useState<number | null>(null);

  function buildTooltipText(date: Date, value: number): string {
    return `${formatHabitValue(value, unit)} on ${DAY_NAMES[date.getDay()]}, ${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  }

  function handleCellMouseEnter(e: React.MouseEvent<HTMLDivElement>, date: Date, minutes: number) {
    if (hoverTimer) clearTimeout(hoverTimer);
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const topY = rect.top;
    const timerId = window.setTimeout(() => setTooltip({ text: buildTooltipText(date, minutes), x: centerX, y: topY }), 150);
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
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
      <div style={{ display: 'inline-block', padding: '16px', border: '1px solid #d0d7de', borderRadius: '8px', backgroundColor: '#ffffff', overflowX: 'auto', maxWidth: '100%' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <div style={{ display: 'grid', gridTemplateRows: '20px repeat(7, 13px)', gap: '3px', fontSize: '12px', color: '#656d76', alignItems: 'center', userSelect: 'none' }}>
            <div />
            {orderedDayLabels.map((label, idx) => <div key={idx} style={{ height: '13px', lineHeight: '13px' }}>{label}</div>)}
          </div>
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${weeks.length}, 13px)`, gap: '3px', height: '20px', fontSize: '12px', color: '#656d76', userSelect: 'none' }}>
              {weeks.map((_, wIdx) => {
                const found = monthLabels.find((month) => month.weekIndex === wIdx);
                return <div key={wIdx} style={{ overflow: 'visible', whiteSpace: 'nowrap' }}>{found ? found.label : ''}</div>;
              })}
            </div>
            <div style={{ display: 'flex', gap: '3px' }}>
              {weeks.map((week, wIdx) => (
                <div key={wIdx} style={{ display: 'grid', gridTemplateRows: 'repeat(7, 13px)', gap: '3px' }}>
                  {week.map((day) => (
                    <div
                      key={day.dateKey}
                      onClick={() => onCellClick(day.dateKey)}
                      onMouseEnter={(e) => handleCellMouseEnter(e, day.date, day.minutes)}
                      onMouseLeave={handleCellMouseLeave}
                      style={{ width: '13px', height: '13px', borderRadius: '2px', backgroundColor: getCellColor(day.minutes, colorScale), cursor: 'pointer', outline: '1px solid rgba(27, 31, 36, 0.06)', outlineOffset: '-1px' }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div> 
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {quickAddValues.slice(0, 5).map((mins, index) => (
          <button key={index} type="button" onClick={() => onQuickAdd(mins)} title={`Agregar ${formatHabitValue(mins, unit)} al día de hoy (${formatDateKey(new Date())})`} style={{ padding: '8px 14px', borderRadius: '6px', border: '1px solid #d0d7de', backgroundColor: '#f6f8fa', color: '#1f2328', fontWeight: 600, fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' }}>
            +{formatHabitValue(mins, unit)}
          </button>
        ))}
      </div>
      {/* Leyenda de colores del panel */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
        {colorScale.colors.map((color, idx) => (
          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
            <div style={{ width: '12px', height: '12px', backgroundColor: color, borderRadius: '2px', border: '1px solid rgba(27, 31, 36, 0.06)' }} />
          </div>
        ))}
      </div>
      {tooltip && (
        <div style={{ position: 'fixed', left: tooltip.x, top: tooltip.y - 8, transform: 'translate(-50%, -100%)', backgroundColor: '#24292f', color: '#ffffff', padding: '6px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 500, whiteSpace: 'nowrap', pointerEvents: 'none', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)', zIndex: 1000 }}>
          {tooltip.text}
          <div style={{ position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)', width: 0, height: 0, borderLeft: '5px solid transparent', borderRight: '5px solid transparent', borderTop: '5px solid #24292f' }} />
        </div>
      )}
    </div>
  );
}
