import type { ColorScale, CustomUnit, HabitPanelInfo } from './habit';

export interface HabitGridExample {
  id: string;
  panelInfo: HabitPanelInfo;
  unit: CustomUnit;
  colorScale: ColorScale;
  quickAddValues: number[];
  sampleValues: number[];
}
