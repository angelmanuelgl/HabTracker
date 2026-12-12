import type { ColorScale, CustomUnit } from './habit';

export interface HabitGridExample {
  id: string;
  name: string;
  unit: CustomUnit;
  colorScale: ColorScale;
  quickAddValues: number[];
  cellIncrement: number;
  sampleValues: number[];
}
