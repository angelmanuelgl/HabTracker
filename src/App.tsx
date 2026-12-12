import { useState } from 'react';
import { HabitGrid } from './components/HabitGrid';
import { COLOR_SCALES } from './constants/scales';
import { DEMO_HABITS } from './constants/demoHabits';
import { addDays, alignToWeekStart, formatDateKey, MONTH_NAMES, DAY_NAMES } from './utils/datesAndTime';
import type { CustomUnit, HabitDay, HabitLog } from './types/habit';

function generateMockLogs(startDate: Date, totalDays: number): HabitLog[] {
  const logs: HabitLog[] = [];
  for (let i = 0; i < totalDays; i++) {
    if (Math.random() > 0.55) {
      const current = addDays(startDate, i);
      const randomMinutes = [15, 25, 45, 60, 90, 120, 150][Math.floor(Math.random() * 7)];
      logs.push({ date: formatDateKey(current), minutes: randomMinutes });
    }
  }
  return logs;
}

function generateExampleLogs(startDate: Date, totalDays: number, values: number[]): HabitLog[] {
  const logs: HabitLog[] = [];
  for (let i = 0; i < totalDays; i++) {
    if (i % 3 !== 0) {
      const current = addDays(startDate, i);
      logs.push({ date: formatDateKey(current), minutes: values[(i + Math.floor(i / 7)) % values.length] });
    }
  }
  return logs;
}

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

export function App() {
  const habitUnit: CustomUnit = { id: 'focus-time', kind: 'minutes', name: 'minutes' };
  // === VARIABLES DE CONFIGURACIÓN ===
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

  // Simulamos el arreglo de datos en minutos puros
  const [logs, setLogs] = useState<HabitLog[]>(() => {
    const start = addDays(new Date(), -(60 * 7 * 3)); // 3 year atras para tener más datos
    return generateMockLogs(start, 65 * 7*3);
  });

  // Datos de demostración independientes para los paneles con otras unidades.
  const [demoLogs, setDemoLogs] = useState<Record<string, HabitLog[]>>(() => {
    const start = addDays(new Date(), -(60 * 7 * 3));
    return Object.fromEntries(DEMO_HABITS.map((habit) => [
      habit.id,
      generateExampleLogs(start, 65 * 7 * 3, habit.sampleValues),
    ]));
  });

  // Calculamos el día exacto de la esquina superior izquierda (fila 0, columna 0)
  const [y, m, d] = firstWeekDateStr.split('-').map(Number);
  const rawStartDate = new Date(y, (m || 1) - 1, d || 1);
  const gridStartDate = alignToWeekStart(rawStartDate, weekStartsOn);

  // Construimos la matriz principal y las matrices de muestra con el mismo calendario.
  const weeks = buildWeeks(logs, gridStartDate, numWeeks);
  const demoWeeks: Record<string, HabitDay[][]> = {};
  for (const habit of DEMO_HABITS) {
    demoWeeks[habit.id] = buildWeeks(demoLogs[habit.id] || [], gridStartDate, numWeeks);
  }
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

  // Al hacer clic en una celda sumamos +30 min (o reiniciamos si pasa de 180) para probar interacción
  function handleCellClick(dateKey: string) {
    setLogs((prev) => {
      const existing = prev.find((item) => item.date === dateKey);
      if (!existing) {
        return [...prev, { date: dateKey, minutes: 30 }];
      }
      const nextMinutes = existing.minutes >= 180 ? 0 : existing.minutes + 30;
      if (nextMinutes === 0) {
        return prev.filter((item) => item.date !== dateKey);
      }
      return prev.map((item) =>
        item.date === dateKey ? { ...item, minutes: nextMinutes } : item
      );
    });
  }

  // Arreglo de 1 a 5 valores en minutos puros (cada panel/hábito tendrá el suyo)
  const [valoresPersonalizados] = useState<number[]>([15, 30, 45, 60]);

  // Suma los minutos elegidos directamente a la fecha de HOY
  function handleAddMinutesToday(minutesToAdd: number) {
    const todayKey = formatDateKey(new Date());

    setLogs((prev) => {
      const existing = prev.find((item) => item.date === todayKey);
      if (!existing) {
        return [...prev, { date: todayKey, minutes: minutesToAdd }];
      }
      return prev.map((item) =>
        item.date === todayKey
          ? { ...item, minutes: item.minutes + minutesToAdd }
          : item
      );
    });
  }


  function handleDemoAdd(habitId: string, dateKey: string, value: number) {
    setDemoLogs((prev) => ({
      ...prev,
      [habitId]: addValueToLogs(prev[habitId] || [], dateKey, value),
    }));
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
    <main style={{ padding: '24px', fontFamily: 'system-ui, sans-serif', color: '#1f2328' }}>
      <h1 style={{ marginBottom: '4px' }}>HabTra</h1>
      <p style={{ marginTop: 0, color: '#656d76', fontSize: '14px' }}>
        Haz clic en cualquier cuadrito para sumar +30 min (pasa el cursor para ver el detalle).
      </p>

      

      {/* Controles temporales  = = = = = = = = =*/}
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '20px', fontSize: '14px' }}>
        <label>
          Inicio semana:{' '}
          <select value={weekStartsOn} onChange={(e) => setWeekStartsOn(Number(e.target.value))}>
            {DAY_NAMES.map((name, idx) => (
              <option key={name} value={idx}>
                {name}
              </option>
            ))}
          </select>
        </label>

        {/* Botón Last Rolling Year */}
        <button
          type="button"
          onClick={handleRollingYearClick}
          style={{
            padding: '6px 12px',
            borderRadius: '6px',
            border: '1px solid #d0d7de',
            backgroundColor: selectedMode === 'rolling' ? '#216e39' : '#f6f8fa',
            color: selectedMode === 'rolling' ? '#ffffff' : '#1f2328',
            cursor: 'pointer',
            fontWeight: 500,
          }}
        >
          Last Rolling Year
        </button>

        {/* Contenedor relativo para el botón Select Year y su mini menú */}
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <button
            type="button"
            onClick={() => setIsYearMenuOpen((prev) => !prev)}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid #d0d7de',
              backgroundColor: typeof selectedMode === 'number' ? '#216e39' : '#f6f8fa',
              color: typeof selectedMode === 'number' ? '#ffffff' : '#1f2328',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            {typeof selectedMode === 'number' ? `Year: ${selectedMode} ▾` : 'Select Year ▾'}
          </button>

          {/* Mini menú desplegable */}
          {isYearMenuOpen && (
            <div
              style={{
                position: 'absolute',
                top: '110%',
                right: 0,
                backgroundColor: '#ffffff',
                border: '1px solid #d0d7de',
                borderRadius: '8px',
                boxShadow: '0 8px 24px rgba(140, 149, 159, 0.2)',
                padding: '4px',
                zIndex: 10,
                minWidth: '120px',
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
              }}
            >
              {availableYears.map((year) => (
                <button
                  key={year}
                  type="button"
                  onClick={() => handleSelectYear(year)}
                  style={{
                    padding: '6px 12px',
                    border: 'none',
                    borderRadius: '6px',
                    backgroundColor: selectedMode === year ? '#dafbe1' : 'transparent',
                    color: '#1f2328',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontWeight: selectedMode === year ? 600 : 400,
                  }}
                >
                  {year}
                </button>
              ))}
            </div>
          )}
        </div>
            

      </div>
      
      {/* = / = / = / = / = / = / = / = / = / = / = / = / = / = / = / = / = / = /*/}
      <HabitGrid
          weeks={weeks}
          monthLabels={monthLabels}
          orderedDayLabels={orderedDayLabels}
          colorScale={COLOR_SCALES}
          unit={habitUnit}
          quickAddValues={valoresPersonalizados}
          onCellClick={handleCellClick}
          onQuickAdd={handleAddMinutesToday}
      />

      <section style={{ marginTop: '32px' }}>
        <h2>Paneles de prueba</h2>
        {DEMO_HABITS.map((habit) => (
          <section key={habit.id} style={{ marginBottom: '28px' }}>
            <h3>{habit.name}</h3>
            <HabitGrid
              weeks={demoWeeks[habit.id]}
              monthLabels={monthLabels}
              orderedDayLabels={orderedDayLabels}
              colorScale={habit.colorScale}
              unit={habit.unit}
              quickAddValues={habit.quickAddValues}
              onCellClick={(dateKey) => handleDemoAdd(habit.id, dateKey, habit.cellIncrement)}
              onQuickAdd={(value) => handleDemoAdd(habit.id, formatDateKey(new Date()), value)}
            />
          </section>
        ))}
      </section>
    </main>
  );
}

export default App;
