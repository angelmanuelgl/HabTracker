import type { ReactNode } from 'react';
import type { HabitPanelInfo } from '../../types/habit';
import type { HabitStatsValues } from '../../utils/habitLogs';
import { HabitPanelDescription, HabitPanelHeader } from './HabitPanelHeader';
import { HabitPanelSummary } from './HabitPanelSummary';
import { HabitPanelQuickAdd } from './HabitPanelQuickAdd';
import { HabitPanelCalendar } from './HabitPanelCalendar';
import { getThemedColorScale } from './habitPanelColors';
import type { HabitGridMatrixProps } from './HabitGridMatrix';
import './HabitPanel.css';

export type HabitViewMode = 'standard' | 'compact' | 'read-only' | 'read-only-compact';

export interface HabitPanelProps extends HabitGridMatrixProps {
  panelInfo: HabitPanelInfo;
  settingsButton?: ReactNode;
  stats: HabitStatsValues;
  todayKey: string;
  todayValue: number;
  quickAddValues?: number[];
  viewMode?: HabitViewMode;
  onQuickAdd?: (value: number) => void;
  onResetToday?: () => void;
}

export function HabitPanel({
  panelInfo, settingsButton, stats, todayKey, todayValue, quickAddValues = [],
  viewMode = 'standard', allowCellClick = true, onQuickAdd, onResetToday, ...matrix
}: HabitPanelProps) {
  const compact = viewMode === 'compact' || viewMode === 'read-only-compact';
  const readOnly = viewMode === 'read-only' || viewMode === 'read-only-compact';
  const quickAdd = !readOnly && (
    <HabitPanelQuickAdd
      values={quickAddValues}
      todayKey={todayKey}
      todayValue={todayValue}
      unit={matrix.unit}
      colorScale={getThemedColorScale(matrix.colorScale, matrix.isDark)}
      horizontal={compact}
      onQuickAdd={onQuickAdd}
      onResetToday={onResetToday}
    />
  );

  return (
    <section className="habit-panel">
      <div className={`grid-card habit-panel-${viewMode}`}>
        <HabitPanelHeader title={panelInfo.title} settingsButton={readOnly ? undefined : settingsButton} />
        {compact ? (
          <>
            {viewMode === 'compact' && <HabitPanelDescription description={panelInfo.description} />}
            {quickAdd}
          </>
        ) : (
          <div className={`habit-overview-row${readOnly ? ' habit-overview-read-only' : ''}`}>
            <HabitPanelSummary todayValue={todayValue} description={panelInfo.description} stats={stats} unit={matrix.unit} />
            {quickAdd}
          </div>
        )}
        <HabitPanelCalendar {...matrix} allowCellClick={!readOnly && allowCellClick} />
      </div>
    </section>
  );
}
