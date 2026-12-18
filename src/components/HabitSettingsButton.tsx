import { useState } from 'react';
import type { Tables } from '../types/database';
import { HabitEditorModal } from './HabitEditorModal';

type HabitRow = Tables<'habits'>;

interface HabitSettingsButtonProps {
  habit: HabitRow;
  onSaved: (habit: HabitRow) => void;
  onDelete: (id: string) => Promise<void>;
}

export function HabitSettingsButton({ habit, onSaved, onDelete }: HabitSettingsButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="habit-settings-button"
        aria-label={`Configurar ${habit.name}`}
        title="Configurar hábito"
        onClick={() => setIsOpen(true)}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M6.7 1.5h2.6l.4 1.6c.4.1.8.3 1.1.5l1.5-.7 1.3 2.2-1.2 1.1c.1.4.1.8 0 1.3l1.2 1.1-1.3 2.2-1.5-.7c-.3.2-.7.4-1.1.5l-.4 1.6H6.7l-.4-1.6c-.4-.1-.8-.3-1.1-.5l-1.5.7-1.3-2.2 1.2-1.1a4 4 0 0 1 0-1.3L2.4 5.1l1.3-2.2 1.5.7c.3-.2.7-.4 1.1-.5zM8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4" />
        </svg>
      </button>
      {isOpen && (
        <HabitEditorModal
          mode="edit"
          habit={habit}
          onClose={() => setIsOpen(false)}
          onSaved={onSaved}
          onDelete={onDelete}
        />
      )}
    </>
  );
}
