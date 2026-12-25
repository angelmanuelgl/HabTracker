import { useState, type FormEvent } from 'react';
import type { Tables } from '../types/database';
import type { ColorScale, CustomUnit } from '../types/habit';
import { COLOR_SCALES } from '../constants/scales';
import { applyCalendarValues, buildHabitCalendar } from '../utils/habitCalendar';
import { calculateHabitStats, type HabitLogsIndex } from '../utils/habitLogs';
import { unitFromHabitRow } from './HabitEditorModal';
import { HabitGrid } from './HabitGrid';
import { HabitSettingsButton } from './HabitSettingsButton';
import { AddHabitPanel } from './AddHabitPanel';
import { HabitPanelsMenu } from './HabitPanelsMenu';

type Habit = Tables<'habits'>;

interface HabitPanelsProps {
  habits: Habit[];
  totalHabits: number;
  maxHabits: number | null;
  selectedMode: 'rolling' | number;
  availableYears: number[];
  onPeriodChange: (mode: 'rolling' | number) => void;
  onSortHabits: () => void;
  compactView: boolean;
  compactSaving: boolean;
  onCompactViewChange: (value: boolean) => void;
  habitsTwoColumns: boolean;
  columnsSaving: boolean;
  onHabitsTwoColumnsChange: (value: boolean) => void;
  calendar: ReturnType<typeof buildHabitCalendar>;
  today: string;
  isDark: boolean;
  visibleIndex: HabitLogsIndex;
  historyIndex: HabitLogsIndex;
  isLoading: boolean;
  loadError: string | null;
  writeError: string | null;
  onRetry: () => void;
  onCreated: (habit: Habit) => void;
  onUpdated: (habit: Habit) => void;
  onDelete: (id: string) => Promise<void>;
  nextSortOrder: number;
  onAdd: (habitId: string, date: string, value: number) => void;
  onSet: (habitId: string, date: string, value: number) => void;
  onReset: (habitId: string, date: string) => void;
}

function colorScaleFromHabit(habit: Habit): ColorScale {
  const scale = habit.color_scale as unknown as Partial<ColorScale>;
  return typeof scale?.emptyColor === 'string' && Array.isArray(scale.colors) && Array.isArray(scale.thresholds)
    ? scale as ColorScale
    : COLOR_SCALES;
}

function HabitValueEditor({ date, value, unit, onClose, onSave }: {
  date: string;
  value: number;
  unit: CustomUnit;
  onClose: () => void;
  onSave: (value: number) => void;
}) {
  const [input, setInput] = useState(String(value));
  const [error, setError] = useState('');
  const label = unit.kind === 'minutes' ? 'minutos' : unit.kind === 'milli' ? (unit.unitLabel ?? 'unidad base') : (unit.pluralLabel ?? unit.name);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = Number(input);
    if (!input.trim() || !Number.isFinite(parsed) || parsed < 0) {
      setError('Introduce un valor válido mayor o igual a cero.');
      return;
    }
    onSave(parsed);
  }

  return (
    <div className="habit-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }} onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}>
      <section className="habit-modal" role="dialog" aria-modal="true" aria-labelledby="habit-value-title">
        <header className="habit-modal-header">
          <div><h2 id="habit-value-title">Editar registro</h2><p>{date}</p></div>
          <button type="button" className="habit-modal-close" aria-label="Cerrar" onClick={onClose}>×</button>
        </header>
        <form className="habit-form" onSubmit={submit}>
          <label className="habit-form-field">
            <span>Valor en {label}</span>
            <input autoFocus type="number" min="0" step="any" value={input} onChange={(event) => setInput(event.target.value)} />
          </label>
          {error && <p className="habit-form-error" role="alert">{error}</p>}
          <footer className="habit-form-actions">
            <button type="button" className="habit-cancel-button" onClick={onClose}>Cancelar</button>
            <button type="submit" className="habit-save-button">Guardar</button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export function HabitPanels(props: HabitPanelsProps) {
  const [editing, setEditing] = useState<{ habitId: string; date: string; value: number; unit: CustomUnit } | null>(null);
  const { habits, totalHabits, calendar, today, isDark, visibleIndex, historyIndex, isLoading, loadError, writeError } = props;

  return (
    <div className={`habit-panels-grid${props.habitsTwoColumns ? ' habit-panels-grid-two-columns' : ''}`}>
      <div className="section-heading">
        <HabitPanelsMenu
          selectedMode={props.selectedMode}
          availableYears={props.availableYears}
          onPeriodChange={props.onPeriodChange}
          onSortHabits={props.onSortHabits}
          compactView={props.compactView}
          compactSaving={props.compactSaving}
          onCompactViewChange={props.onCompactViewChange}
          habitsTwoColumns={props.habitsTwoColumns}
          columnsSaving={props.columnsSaving}
          onHabitsTwoColumnsChange={props.onHabitsTwoColumnsChange}
        />
        <h2 className="section-title">Paneles de hábitos</h2>
      </div>
      {isLoading && <p role="status">Cargando hábitos y registros…</p>}
      {loadError && <p role="alert">{loadError} <button type="button" onClick={props.onRetry}>Reintentar</button></p>}
      {writeError && <p role="alert">{writeError}</p>}
      {!isLoading && !loadError && habits.map((habit) => {
        const unit = unitFromHabitRow(habit);
        const days = visibleIndex[habit.id] ?? {};
        const history = historyIndex[habit.id] ?? {};
        const quickAddValues = habit.quick_add_values.length ? habit.quick_add_values : [1];
        return (
          <section key={habit.id} className="habit-panel-item">
            <HabitGrid
              viewMode={props.compactView ? 'compact' : 'standard'}
              panelInfo={{ title: habit.name, description: habit.description ?? '' }}
              settingsButton={<HabitSettingsButton habit={habit} onSaved={props.onUpdated} onDelete={props.onDelete} />}
              weeks={applyCalendarValues(calendar.weeks, days)}
              monthLabels={calendar.monthLabels}
              orderedDayLabels={calendar.orderedDayLabels}
              colorScale={colorScaleFromHabit(habit)}
              unit={unit}
              stats={calculateHabitStats(history, today)}
              isDark={isDark}
              todayKey={today}
              todayValue={history[today] ?? 0}
              quickAddValues={quickAddValues}
              onCellClick={(date) => setEditing({ habitId: habit.id, date, value: days[date] ?? 0, unit })}
              onQuickAdd={(value) => props.onAdd(habit.id, today, value)}
              onResetToday={() => props.onReset(habit.id, today)}
            />
          </section>
        );
      })}
      {!isLoading && !loadError && props.maxHabits !== null && totalHabits < props.maxHabits && <AddHabitPanel sortOrder={props.nextSortOrder} highlight={totalHabits === 0} onCreated={props.onCreated} />}
      {editing && (
        <HabitValueEditor
          date={editing.date}
          value={editing.value}
          unit={editing.unit}
          onClose={() => setEditing(null)}
          onSave={(value) => {
            props.onSet(editing.habitId, editing.date, value);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
