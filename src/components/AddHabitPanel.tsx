import { useState } from 'react';
import type { Tables } from '../types/database';
import { HabitEditorModal } from './HabitEditorModal';
import './AddHabitPanel.css';

type HabitRow = Tables<'habits'>;

interface AddHabitPanelProps {
  sortOrder: number;
  highlight?: boolean;
  onCreated: (habit: HabitRow) => void;
}

export function AddHabitPanel({ sortOrder, highlight = false, onCreated }: AddHabitPanelProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section className="add-habit-panel">
      <button type="button" className={`add-habit-trigger${highlight && !isOpen ? ' add-habit-trigger-highlight' : ''}`} onClick={() => setIsOpen(true)}>
        <span aria-hidden="true">＋</span> Agregar nuevo hábito
      </button>
      {isOpen && (
        <HabitEditorModal
          mode="create"
          sortOrder={sortOrder}
          onClose={() => setIsOpen(false)}
          onSaved={onCreated}
        />
      )}
    </section>
  );
}
