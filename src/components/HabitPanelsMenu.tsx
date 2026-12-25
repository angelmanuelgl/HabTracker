import { useId } from 'react';
import { useDismissibleDropdown } from '../hooks/useDismissibleDropdown';
import './Dropdown.css';
import './HabitPanelsMenu.css';

interface HabitPanelsMenuProps {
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
}

export function HabitPanelsMenu({ selectedMode, availableYears, onPeriodChange, onSortHabits, compactView, compactSaving, onCompactViewChange, habitsTwoColumns, columnsSaving, onHabitsTwoColumnsChange }: HabitPanelsMenuProps) {
  const menu = useDismissibleDropdown();
  const menuId = useId();

  return (
    <div className="dropdown-anchor habit-panels-menu-anchor" ref={menu.anchorRef}>
      <button
        ref={menu.triggerRef}
        type="button"
        className="habit-panels-menu-trigger"
        aria-label="Configuración de paneles de hábitos"
        aria-expanded={menu.isOpen}
        aria-controls={menuId}
        onClick={menu.toggle}
        title="Configuración de paneles"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M6.7 1.5h2.6l.4 1.6c.4.1.8.3 1.1.5l1.5-.7 1.3 2.2-1.2 1.1c.1.4.1.8 0 1.3l1.2 1.1-1.3 2.2-1.5-.7c-.3.2-.7.4-1.1.5l-.4 1.6H6.7l-.4-1.6c-.4-.1-.8-.3-1.1-.5l-1.5.7-1.3-2.2 1.2-1.1a4 4 0 0 1 0-1.3L2.4 5.1l1.3-2.2 1.5.7c.3-.2.7-.4 1.1-.5L6.7 1.5ZM8 5.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z" />
        </svg>
      </button>
      {menu.isOpen && (
        <section className="dropdown-panel habit-panels-menu" id={menuId} aria-label="Ajustes de paneles">
          <label className="habit-panels-menu-select">
            <span>Year view</span>
            <select value={selectedMode} onChange={(event) => onPeriodChange(event.target.value === 'rolling' ? 'rolling' : Number(event.target.value))}>
              <option value="rolling">Last Rolling Year</option>
              {availableYears.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
          </label>
          <button type="button" className="habit-panels-menu-action" onClick={() => { menu.close(); onSortHabits(); }}>
            Sort habits · Ordenar hábitos
          </button>
          <label className="habit-panels-menu-toggle">
            <span>Vista compacta</span>
            <input type="checkbox" role="switch" checked={compactView} disabled={compactSaving} onChange={(event) => onCompactViewChange(event.target.checked)} />
          </label>
          <label className="habit-panels-menu-toggle habit-panels-two-columns-setting">
            <span>Dos columnas</span>
            <input type="checkbox" role="switch" checked={habitsTwoColumns} disabled={columnsSaving} onChange={(event) => onHabitsTwoColumnsChange(event.target.checked)} />
          </label>
        </section>
      )}
    </div>
  );
}
