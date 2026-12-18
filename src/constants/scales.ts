import type { ColorScale } from '../types/habit';

export const GITHUB_GREEN_SCALE: ColorScale = {
  emptyColor: '#ebedf0',
  colors: ['#9be9a8', '#40c463', '#30a14e', '#216e39'],
  thresholds: [30, 60, 120],
};

export const OCEAN_BLUE_SCALE: ColorScale = {
  emptyColor: '#ebedf0',
  colors: ['#dbeafe', '#93c5fd', '#60a5fa', '#3b82f6', '#1d4ed8', '#1e3a8a'],
  thresholds: [20, 45, 75, 120, 180],
};

export const PURPLE_SCALE: ColorScale = {
  emptyColor: '#ebedf0',
  colors: ['#f3e8ff', '#e9d5ff', '#d8b4fe', '#c084fc', '#9333ea', '#6b21a8'],
  thresholds: [20, 45, 75, 120, 180],
};

export const ORANGE_SCALE: ColorScale = {
  emptyColor: '#ebedf0',
  colors: ['#ffedd5', '#fed7aa', '#fdba74', '#fb923c', '#ea580c', '#9a3412'],
  thresholds: [20, 45, 75, 120, 180],
};

export const PRESET_SCALES = {
  githubGreen: { label: 'GitHub Green', scale: GITHUB_GREEN_SCALE },
  oceanBlue: { label: 'Ocean Blue', scale: OCEAN_BLUE_SCALE },
  purple: { label: 'Purple', scale: PURPLE_SCALE },
  orange: { label: 'Orange', scale: ORANGE_SCALE },
} as const;

export const COLOR_SCALES = GITHUB_GREEN_SCALE;
