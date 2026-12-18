import type { ColorScale, CustomUnit } from '../types/habit';

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Una fecha de calendario se conserva como YYYY-MM-DD, sin convertirla a UTC.
export function dateKeyInTimezone(date: Date, timezone: string): string {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(date);
  } catch {
    return formatDateKey(date);
  }
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function dateFromKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

export function addDateKeyDays(key: string, days: number): string {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function alignToWeekStart(date: Date, weekStartsOn: number): Date {
  const day = date.getDay();
  const diff = (day - weekStartsOn + 7) % 7;
  return addDays(date, -diff);
}

export function formatMinutes(totalMinutes: number): string {
  if (totalMinutes === 0) return '0m';
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function getCellColor(minutes: number, scale: ColorScale): string {
  const { emptyColor, colors, thresholds } = scale;
  if (minutes <= 0 || colors.length === 0) return emptyColor;
  for (let i = 0; i < thresholds.length; i++) {
    if (minutes < thresholds[i]) return colors[i];
  }
  return colors[colors.length - 1];
}

function truncateToDecimals(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.trunc(value * factor) / factor;
}

// Formatea un valor crudo según la unidad configurada para el hábito.
export function formatHabitValue(rawValue: number, unit: CustomUnit): string {
  if (rawValue === 0) {
    if (unit.kind === 'minutes') return '0m';
    if (unit.kind === 'milli') return `0 ${unit.unitLabel ?? 'u'}`;
    return `0 ${unit.pluralLabel ?? unit.name}`;
  }

  switch (unit.kind) {
    case 'minutes': {
      const hours = Math.floor(rawValue / 60);
      const mins = rawValue % 60;
      if (hours === 0) return `${mins}m`;
      if (mins === 0) return `${hours}h`;
      return `${hours}h ${mins}m`;
    }

    case 'milli': {
      const decimals = unit.decimals ?? 3;
      // Si es menor a 1000 (ej. 500 ml), mostramos en unidad base si existe; si >= 1000, en unidad de 1000 (ej. 1.5 L)
      if (Math.abs(rawValue) < 1000 && unit.unitLabel) {
        return `${truncateToDecimals(rawValue, decimals)} ${unit.unitLabel}`;
      }
      const scaled = rawValue / 1000;
      const truncated = truncateToDecimals(scaled, decimals);
      const label = unit.unitMilLabel ?? unit.unitLabel ?? '';
      return label ? `${truncated} ${label}` : `${truncated}`;
    }

    case 'count':
    default: {
      const label = rawValue === 1
        ? (unit.singularLabel ?? unit.name)
        : (unit.pluralLabel ?? unit.name);
      return `${rawValue} ${label}`;
    }
  }
}
