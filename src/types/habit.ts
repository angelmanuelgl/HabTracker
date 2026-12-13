export interface HabitLog {
  date: string;
  minutes: number;
}

export interface ColorScale {
  emptyColor: string;
  colors: string[];
  thresholds: number[];
}

export interface HabitDay {
  date: Date;
  dateKey: string;
  minutes: number;
}

export interface MonthLabel {
  weekIndex: number;
  label: string;
}

export type UnitKind = 'minutes' | 'count' | 'milli';

export interface CustomUnit {
  id: string;
  kind: UnitKind;
  name: string;           // Nombre general de la unidad, ej. "hidratación", "problemas", "correr"
  unitLabel?: string;     // Unidad base (ej. "ml", "m", "g" en 'milli'; o etiqueta corta en 'count')
  unitMilLabel?: string;  // Unidad agrupada cada 1000 en 'milli' (ej. "L", "km", "kg")
  singularLabel?: string; // Ej. "vaso de agua", "problema", "vuelta"
  pluralLabel?: string;   // Ej. "vasos de agua", "problemas", "vueltas"
  decimals?: number;      // Opcional para 'milli' (por defecto 3, truncado)
}


export interface HabitPanelInfo {
  title: string;
  description: string;
}
