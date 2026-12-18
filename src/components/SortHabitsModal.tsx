import { useState } from 'react';
import type { Tables } from '../types/database';
import './HabitEditorModal.css';
import './SortHabitsModal.css';

type Habit = Tables<'habits'>;

interface SortHabitsModalProps {
  habits: Habit[];
  onClose: () => void;
  onSave: (ids: string[]) => Promise<void>;
}

export function SortHabitsModal({ habits, onClose, onSave }: SortHabitsModalProps) {
  const [items, setItems] = useState(() => [...habits].sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function move(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= items.length) return;
    setItems((previous) => {
      const next = [...previous];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  }

  async function save() {
    setSaving(true);
    setError('');
    try {
      await onSave(items.map((habit) => habit.id));
      onClose();
    } catch (cause) {
      setError(cause && typeof cause === 'object' && 'message' in cause && typeof cause.message === 'string'
        ? `No se pudo guardar todo el orden. ${cause.message}` : 'No se pudo guardar todo el orden. Inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="habit-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose();
    }} onKeyDown={(event) => { if (event.key === 'Escape' && !saving) onClose(); }}>
      <section className="habit-modal habit-sort-modal" role="dialog" aria-modal="true" aria-labelledby="sort-habits-title">
        <header className="habit-modal-header">
          <div><h2 id="sort-habits-title">Ordenar hábitos</h2><p>Usa las flechas para cambiar el orden de los paneles.</p></div>
          <button type="button" className="habit-modal-close" aria-label="Cerrar" disabled={saving} onClick={onClose}>×</button>
        </header>
        <div className="habit-form">
          {items.length ? (
            <ol className="habit-sort-list">
              {items.map((habit, index) => (
                <li key={habit.id}>
                  <span className="habit-sort-name">{habit.name}{habit.archived && <small> · Archivado</small>}</span>
                  <div className="habit-sort-actions">
                    <button type="button" autoFocus={index === 0} disabled={saving || index === 0} aria-label={`Subir ${habit.name}`} onClick={() => move(index, -1)}>↑</button>
                    <button type="button" disabled={saving || index === items.length - 1} aria-label={`Bajar ${habit.name}`} onClick={() => move(index, 1)}>↓</button>
                  </div>
                </li>
              ))}
            </ol>
          ) : <p>No tienes hábitos para ordenar.</p>}
          {error && <p className="habit-form-error" role="alert">{error}</p>}
          <footer className="habit-form-actions">
            <button type="button" className="habit-cancel-button" disabled={saving} onClick={onClose}>Cancelar</button>
            <button type="button" className="habit-save-button" disabled={saving || !items.length} onClick={() => void save()}>{saving ? 'Guardando…' : 'Guardar orden'}</button>
          </footer>
        </div>
      </section>
    </div>
  );
}
