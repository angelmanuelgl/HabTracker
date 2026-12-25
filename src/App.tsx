import { useEffect, useMemo, useState } from 'react';
import './App.css';
import { AuthGate } from './loggin/AuthGate';
import { AppTopBar } from './components/AppTopBar';
import { APP_THEMES, isAppTheme, type AppTheme } from './constants/themes';
import { HabitPanels } from './components/HabitPanels';
import { SortHabitsModal } from './components/SortHabitsModal';
import { deleteUserHabit, saveHabitOrder } from './services/habitsService';
import { useHabits } from './hooks/useHabits';
import { useHabitLogs } from './hooks/useHabitLogs';
import { useTodayKey } from './hooks/useTodayKey';
import { buildHabitCalendar } from './utils/habitCalendar';
import { supabase } from './utils/supabase';

function HabitHome() {
  const [userId, setUserId] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [weekStartsOn, setWeekStartsOn] = useState(0);
  const [maxHabits, setMaxHabits] = useState<number | null>(null);
  const [theme, setTheme] = useState<AppTheme>('light-default');
  const [timezone, setTimezone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
  const [selectedMode, setSelectedMode] = useState<'rolling' | number>('rolling');
  const [sortOpen, setSortOpen] = useState(false);
  const [compactView, setCompactView] = useState<boolean | null>(null);
  const [compactSaving, setCompactSaving] = useState(false);
  const [habitsTwoColumns, setHabitsTwoColumns] = useState<boolean | null>(null);
  const [columnsSaving, setColumnsSaving] = useState(false);
  const today = useTodayKey(timezone);
  const calendar = useMemo(() => buildHabitCalendar(today, selectedMode, weekStartsOn), [today, selectedMode, weekStartsOn]);
  const habits = useHabits(userId);
  const logs = useHabitLogs(userId, habits.activeHabits.map((habit) => habit.id), calendar.start, calendar.end);
  const availableYears = Array.from({ length: 5 }, (_, index) => Number(today.slice(0, 4)) - index);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (!active) return;
      if (authError || !user) {
        setProfileError('No se pudo identificar la sesión.');
        return;
      }
      setUserId(user.id);
      const { data, error } = await supabase.from('profiles')
        .select('week_starts_on, theme, timezone, max_habits, compact_view, habits_two_columns').eq('id', user.id).maybeSingle();
      if (!active) return;
      if (error) {
        setProfileError(error.message);
        return;
      }
      if (typeof data?.week_starts_on === 'number' && data.week_starts_on >= 0 && data.week_starts_on <= 6) {
        setWeekStartsOn(data.week_starts_on);
      }
      if (isAppTheme(data?.theme)) setTheme(data.theme);
      if (data?.timezone) setTimezone(data.timezone);
      if (typeof data?.max_habits === 'number') setMaxHabits(data.max_habits);
      if (typeof data?.compact_view === 'boolean') setCompactView(data.compact_view);
      if (typeof data?.habits_two_columns === 'boolean') setHabitsTwoColumns(data.habits_two_columns);
    }
    void loadProfile().catch(() => { if (active) setProfileError('No se pudo cargar el perfil.'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  async function saveProfilePreference(values: { theme?: AppTheme; week_starts_on?: number; timezone?: string }) {
    if (!userId) return;
    const { error } = await supabase.from('profiles').update(values).eq('id', userId);
    setProfileError(error ? error.message : null);
  }

  function changeTheme(value: AppTheme) {
    setTheme(value);
    void saveProfilePreference({ theme: value });
  }
  function changeWeekStart(value: number) {
    setWeekStartsOn(value);
    void saveProfilePreference({ week_starts_on: value });
  }
  function changeTimezone(value: string) {
    setTimezone(value);
    void saveProfilePreference({ timezone: value });
  }

  async function changeCompactView(value: boolean) {
    if (!userId || compactSaving || compactView === null) return;
    const previous = compactView;
    setCompactView(value);
    setCompactSaving(true);
    try {
      const { error } = await supabase.from('profiles').update({ compact_view: value })
        .eq('id', userId).select('compact_view').single();
      if (error) throw error;
      setProfileError(null);
    } catch (cause: unknown) {
      setCompactView(previous);
      setProfileError(cause && typeof cause === 'object' && 'message' in cause && typeof cause.message === 'string'
        ? cause.message : 'No se pudo guardar la vista compacta.');
    } finally {
      setCompactSaving(false);
    }
  }

  async function changeHabitsTwoColumns(value: boolean) {
    if (!userId || columnsSaving || habitsTwoColumns === null) return;
    const previous = habitsTwoColumns;
    setHabitsTwoColumns(value);
    setColumnsSaving(true);
    try {
      const { error } = await supabase.from('profiles').update({ habits_two_columns: value })
        .eq('id', userId).select('habits_two_columns').single();
      if (error) throw error;
      setProfileError(null);
    } catch (cause: unknown) {
      setHabitsTwoColumns(previous);
      setProfileError(cause && typeof cause === 'object' && 'message' in cause && typeof cause.message === 'string'
        ? cause.message : 'No se pudo guardar la preferencia de columnas.');
    } finally {
      setColumnsSaving(false);
    }
  }

  async function deleteHabit(id: string) {
    if (!userId) throw new Error('Inicia sesión para eliminar el hábito.');
    try {
      await logs.withHabitLocked(id, () => deleteUserHabit(userId, id));
      habits.onDeleted(id);
    } catch (error) {
      habits.retry();
      logs.retry();
      throw error;
    }
  }

  async function sortHabits(ids: string[]) {
    if (!userId) throw new Error('Inicia sesión para guardar el orden.');
    try {
      await saveHabitOrder(userId, ids);
      habits.onOrdered(ids);
    } catch (error) {
      habits.retry();
      throw error;
    }
  }

  return (
    <>
      <AppTopBar
        theme={theme} onThemeChange={changeTheme}
        weekStartsOn={weekStartsOn} onWeekStartsOnChange={changeWeekStart}
        timezone={timezone} onTimezoneChange={changeTimezone}
      />
      <main className="app-shell">
        {/* <header className="app-header">
          <p className="app-description">
            Aplicación web de seguimiento de hábitos con visualización tipo matriz de contribuciones (estilo GitHub / Codeforces),
            pensada inicialmente para la comunidad de programación competitiva.
          </p>
        </header> */}
        {profileError && <p role="alert">{profileError}</p>}
        <HabitPanels
          habits={habits.activeHabits}
          totalHabits={habits.habits.length}
          maxHabits={maxHabits}
          selectedMode={selectedMode}
          availableYears={availableYears}
          onPeriodChange={setSelectedMode}
          onSortHabits={() => setSortOpen(true)}
          compactView={compactView ?? false}
          compactSaving={!userId || compactView === null || compactSaving}
          onCompactViewChange={(value) => void changeCompactView(value)}
          habitsTwoColumns={habitsTwoColumns ?? false}
          columnsSaving={!userId || habitsTwoColumns === null || columnsSaving}
          onHabitsTwoColumnsChange={(value) => void changeHabitsTwoColumns(value)}
          nextSortOrder={Math.max(-1, ...habits.habits.map((habit) => habit.sort_order)) + 1}
          calendar={calendar}
          today={today}
          isDark={APP_THEMES[theme].isDark}
          visibleIndex={logs.visibleIndex}
          historyIndex={logs.historyIndex}
          isLoading={!userId || habits.isLoading || logs.isLoading}
          loadError={habits.error || logs.loadError}
          writeError={logs.writeError}
          onRetry={() => { habits.retry(); logs.retry(); }}
          onCreated={habits.onCreated}
          onUpdated={habits.onUpdated}
          onDelete={deleteHabit}
          onAdd={logs.addValue}
          onSet={logs.setValue}
          onReset={logs.resetDay}
        />
      </main>
      {sortOpen && <SortHabitsModal habits={habits.habits} onClose={() => setSortOpen(false)} onSave={sortHabits} />}
    </>
  );
}

export function App() {
  return <AuthGate><HabitHome /></AuthGate>;
}

export default App;
