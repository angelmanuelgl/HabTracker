import type { ReactNode } from 'react';

export function HabitPanelHeader({ title, settingsButton }: { title: string; settingsButton?: ReactNode }) {
  return (
    <header className="habit-panel-heading">
      <div className="habit-panel-title-row">
        <h2 className="habit-panel-title">{title}</h2>
        {settingsButton}
      </div>
    </header>
  );
}

export function HabitPanelDescription({ description }: { description: string }) {
  return <p className="habit-panel-description">{description}</p>;
}
