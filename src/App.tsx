import { useEffect, useState } from 'react';
import './App.css';
import { AuthGate } from './loggin/AuthGate';
import { HabitGrid } from './components/HabitGrid';
import { AddHabitPanel } from './components/AddHabitPanel';
import { unitFromHabitRow } from './components/HabitEditorModal';
import { HabitSettingsButton } from './components/HabitSettingsButton';
import { COLOR_SCALES } from './constants/scales';
import { addDays, alignToWeekStart, formatDateKey, MONTH_NAMES, DAY_NAMES } from './utils/datesAndTime';
import type { ColorScale, HabitDay, HabitLog } from './types/habit';
import type { Tables } from './types/database';


// === SUPABASE ===
import { supabase } from './utils/supabase';
// idk // 



function buildWeeks(logs: HabitLog[], gridStartDate: Date, numWeeks: number): HabitDay[][] {
  const valueByDate: Record<string, number> = {};
  for (const log of logs) {
    valueByDate[log.date] = (valueByDate[log.date] || 0) + log.minutes;
  }

  const weeks: HabitDay[][] = [];
  for (let w = 0; w < numWeeks; w++) {
    const weekDays: HabitDay[] = [];
    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const date = addDays(gridStartDate, w * 7 + dayOffset);
      const dateKey = formatDateKey(date);
      weekDays.push({ date, dateKey, minutes: valueByDate[dateKey] || 0 });
    }
    weeks.push(weekDays);
  }
  return weeks;
}

function addValueToLogs(logs: HabitLog[], dateKey: string, value: number): HabitLog[] {
  const existing = logs.find((item) => item.date === dateKey);
  if (!existing) return [...logs, { date: dateKey, minutes: value }];
  return logs.map((item) => item.date === dateKey ? { ...item, minutes: item.minutes + value } : item);
}

function getValueForDate(logs: HabitLog[], dateKey: string): number {
  return logs.reduce((total, log) => log.date === dateKey ? total + log.minutes : total, 0);
}

type ThemeName = 'light-default' | 'dark-default' | 'soft-dark';
type SavedHabit = Tables<'habits'>;

function HabitHome() {

  // === === === === === ===  VARIABLES DE CONFIGURACION === === === === === === 
  // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const [weekStartsOn, setWeekStartsOn] = useState<number>(0);
  // Cantidad de semanas a abarcar (53 cubre un año completo incluyendo bordes)
  const [numWeeks, setNumWeeks] = useState<number>(53);
  // Fecha dentro de la primera semana (por defecto: hoy menos numWeeks - 1 semanas)
  const [firstWeekDateStr, setFirstWeekDateStr] = useState<string>(() => {
    const today = new Date();
    const start = addDays(today, -(52 * 7));
    return formatDateKey(start);
  });
  const [theme, setTheme] = useState<ThemeName>('light-default');
  const [savedHabits, setSavedHabits] = useState<SavedHabit[]>([]);
  const [savedHabitLogs, setSavedHabitLogs] = useState<Record<string, HabitLog[]>>({});
  const [isLoadingSavedHabits, setIsLoadingSavedHabits] = useState(true);



  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  

  // === === === === === === TOMAR DE SUPABASE === === === === === === 
  useEffect(() => {
    async function cargarPreferencias() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('profiles')
        .select('week_starts_on, theme')
        .eq('id', user.id)
        .maybeSingle();

      if (typeof data?.week_starts_on === 'number') {
        setWeekStartsOn(data.week_starts_on);
      }
       if (data?.theme) {
        setTheme(data.theme as ThemeName);
      }
    }
    cargarPreferencias();
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadSavedHabits() {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) return;

      const { data: habits, error: habitsError } = await supabase
        .from('habits')
        .select('*')
        .eq('user_id', user.id)
        .order('sort_order', { ascending: true });

      if (habitsError || !habits || !isMounted) return;
      setSavedHabits(habits as SavedHabit[]);
      setIsLoadingSavedHabits(false);

      const activeHabits = habits.filter((habit) => !habit.archived);
      if (activeHabits.length === 0) {
        setSavedHabitLogs({});
        return;
      }

      const { data: logs, error: logsError } = await supabase
        .from('habit_logs')
        .select('habit_id, log_date, value')
        .eq('user_id', user.id)
        .in('habit_id', activeHabits.map((habit) => habit.id));

      if (logsError || !logs || !isMounted) return;
      const logsByHabit: Record<string, HabitLog[]> = {};
      for (const log of logs) {
        (logsByHabit[log.habit_id] ??= []).push({ date: log.log_date, minutes: log.value });
      }
      setSavedHabitLogs(logsByHabit);
    }

    void loadSavedHabits();
    return () => { isMounted = false; };
  }, []);

  // === === === === === === FUNCIONES === === === === === === 
  async function cambiarInicioSemana(nuevoDia: number) {
    setWeekStartsOn(nuevoDia);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from('profiles')
      .update({ week_starts_on: nuevoDia })
      .eq('id', user.id);
  }
  async function cambiarTema(nuevoTema: ThemeName){
    setTheme(nuevoTema);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from('profiles')
      .update({ theme: nuevoTema })
      .eq('id', user.id);
  }
  


  const todayKey = formatDateKey(new Date());

  // Calculamos el día exacto de la esquina superior izquierda (fila 0, columna 0)
  const [y, m, d] = firstWeekDateStr.split('-').map(Number);
  const rawStartDate = new Date(y, (m || 1) - 1, d || 1);
  const gridStartDate = alignToWeekStart(rawStartDate, weekStartsOn);

  // Usamos un calendario vacío para obtener las mismas columnas de fecha en todos los hábitos.
  const weeks = buildWeeks([], gridStartDate, numWeeks);
  // y etiquetas de meses dinámicas
  //  Calcular las etiquetas de meses justo en la semana donde empieza cada mes
  const monthLabels: { weekIndex: number; label: string }[] = [];
  for (let w = 0; w < weeks.length; w++) {
    const weekDays = weeks[w];

    // Buscamos si el dia 1 de algun mes cae dentro de esta semana
    const firstOfMonth = weekDays.find((d) => d.date.getDate() === 1);

    if (firstOfMonth && w < weeks.length - 1) {
      monthLabels.push({
        weekIndex: w,
        label: MONTH_NAMES[firstOfMonth.date.getMonth()],
      });
    } else if (w === 0) {
      // Si en la primera columna no cae un día 1 (ej. en Last Rolling Year arrancando a mitad de mes),
      // ponemos el mes de esa primera semana solo si faltan al menos 3 semanas para el siguiente mes
      const firstDay = weekDays[0].date;
      const daysLeftInMonth =
        new Date(firstDay.getFullYear(), firstDay.getMonth() + 1, 0).getDate() -
        firstDay.getDate();

      if (daysLeftInMonth >= 14) {
        monthLabels.push({
          weekIndex: 0,
          label: MONTH_NAMES[firstDay.getMonth()],
        });
      }
    }
  }

  // Etiquetas dinámicas de los 7 días de la semana según weekStartsOn
  const orderedDayLabels = Array.from({ length: 7 }, (_, i) => {
    const dayIndex = (weekStartsOn + i) % 7;
    // Igual que GitHub, mostramos solo filas alternas (índices 1, 3, 5)
    // return i % 2 === 1 ? DAY_NAMES[dayIndex] : '';
    return  DAY_NAMES[dayIndex];
  });

  function handleSavedHabitAdd(habitId: string, dateKey: string, value: number) {
    setSavedHabitLogs((previous) => ({
      ...previous,
      [habitId]: addValueToLogs(previous[habitId] || [], dateKey, value),
    }));
  }

  function handleSavedHabitResetToday(habitId: string) {
    const resetDateKey = formatDateKey(new Date());
    setSavedHabitLogs((previous) => ({
      ...previous,
      [habitId]: (previous[habitId] || []).filter((log) => log.date !== resetDateKey),
    }));
  }

  function handleSavedHabitCreated(habit: SavedHabit) {
    setSavedHabits((previous) => [...previous, habit]);
    setSavedHabitLogs((previous) => ({ ...previous, [habit.id]: [] }));
  }

  function handleSavedHabitUpdated(habit: SavedHabit) {
    setSavedHabits((previous) => previous.map((item) => item.id === habit.id ? habit : item));
  }

  function savedHabitColorScale(habit: SavedHabit): ColorScale {
    const scale = habit.color_scale as unknown as ColorScale;
    return Array.isArray(scale?.colors) && Array.isArray(scale?.thresholds) ? scale : COLOR_SCALES;
  }

  // Lista de años disponibles para el mini menú (ej. desde 2022 hasta el año actual)
  const currentYear = new Date().getFullYear();
  const availableYears = Array.from({ length: 5 }, (_, i) => currentYear - i); // [2026, 2025, 2024, 2023, 2022]

  // Estado para abrir/cerrar el mini menú y saber qué modo está activo
  const [isYearMenuOpen, setIsYearMenuOpen] = useState<boolean>(false);
  const [selectedMode, setSelectedMode] = useState<'rolling' | number>('rolling');

  // Función onClick al elegir un año del mini menú
  function handleSelectYear(year: number) {
    setFirstWeekDateStr(`${year}-01-01`);
    setNumWeeks(53);
    setSelectedMode(year);
    setIsYearMenuOpen(false); // Cierra el mini menú al seleccionar
  }

  // Función onClick para volver al último año móvil
  function handleRollingYearClick() {
    const start = addDays(new Date(), -(52 * 7));
    setFirstWeekDateStr(formatDateKey(start));
    setNumWeeks(53);
    setSelectedMode('rolling');
    setIsYearMenuOpen(false);
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <h1 className="app-title">HabTra</h1>
          <p className="app-description">
            Aplicación web de seguimiento de hábitos con visualización tipo matriz de contribuciones (estilo GitHub / Codeforces), 
            pensada inicialmente para la comunidad de programación competitiva.
            {/* Diseñada para escalar hacia equipos compartidos (teams), aplicación móvil y un ecosistema multi-app con cuenta unificada. */}
          </p>
        </div>
        <label className="theme-picker">
          <span>Tema</span>
          <select 
            value={theme} 
            onChange={(event) => cambiarTema(event.target.value as ThemeName)}
          >
            <option value="light-default">Light Default</option>
            <option value="dark-default">Dark Default</option>
            <option value="soft-dark">Soft Dark</option>
          </select>
        </label>
      </header>

      <div className="app-controls">
        <label className="control-field">
          <span>Inicio semana:</span>
          <select value={weekStartsOn} onChange={(event) => cambiarInicioSemana(Number(event.target.value))}>
            {DAY_NAMES.map((name, idx) => (
              <option key={name} value={idx}>{name}</option>
            ))}
          </select>
        </label>

        <div className="year-menu-container">
          <button
            type="button"
            className="year-button"
            aria-pressed={typeof selectedMode === 'number'}
            aria-expanded={isYearMenuOpen}
            onClick={() => setIsYearMenuOpen((prev) => !prev)}
          >
            {typeof selectedMode === 'number' ? `Year: ${selectedMode} ▾` : 'Last Rolling Year ▾'}
          </button>

          {isYearMenuOpen && (
            <div className="year-menu">
              <button
                type="button"
                className="year-menu-item"
                aria-current={selectedMode === 'rolling' ? 'true' : undefined}
                onClick={handleRollingYearClick}
              >
                Last Rolling Year
              </button>
              {availableYears.map((year) => (
                <button
                  key={year}
                  type="button"
                  className="year-menu-item"
                  aria-current={selectedMode === year ? 'true' : undefined}
                  onClick={() => handleSelectYear(year)}
                >
                  {year}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="habit-panels-grid">
        <h2 className="section-title">Paneles de hábitos</h2>
        {savedHabits.filter((habit) => !habit.archived).map((habit) => {
          const unit = unitFromHabitRow(habit);
          const habitLogs = savedHabitLogs[habit.id] || [];
          const quickAddValues = habit.quick_add_values.length > 0 ? habit.quick_add_values : [1];

          return (
            <section key={habit.id} className="habit-panel-item">
              <HabitGrid
                panelInfo={{ title: habit.name, description: habit.description ?? '' }}
                settingsButton={<HabitSettingsButton habit={habit} onSaved={handleSavedHabitUpdated} />}
                weeks={buildWeeks(habitLogs, gridStartDate, numWeeks)}
                monthLabels={monthLabels}
                orderedDayLabels={orderedDayLabels}
                colorScale={savedHabitColorScale(habit)}
                unit={unit}
                logs={habitLogs}
                isDark={theme !== 'light-default'}
                todayValue={getValueForDate(habitLogs, todayKey)}
                quickAddValues={quickAddValues}
                onCellClick={(dateKey) => handleSavedHabitAdd(habit.id, dateKey, quickAddValues[0] ?? 1)}
                onQuickAdd={(value) => handleSavedHabitAdd(habit.id, formatDateKey(new Date()), value)}
                onResetToday={() => handleSavedHabitResetToday(habit.id)}
              />
            </section>
          );
        })}
        {!isLoadingSavedHabits && savedHabits.length < 6 && (
          <AddHabitPanel sortOrder={savedHabits.length} onCreated={handleSavedHabitCreated} />
        )}
      </div>
    </main>
  );
}

export function App() {
  return (
    <AuthGate>
      <HabitHome />
    </AuthGate>
  );
}

export default App;
