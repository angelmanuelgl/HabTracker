import type { ColorScale } from '../../types/habit';

export function getThemedColorScale(colorScale: ColorScale, isDark: boolean): ColorScale {
  return {
    ...colorScale,
    colors: isDark ? [...colorScale.colors].reverse() : colorScale.colors,
    emptyColor: 'var(--cell-empty)',
  };
}

