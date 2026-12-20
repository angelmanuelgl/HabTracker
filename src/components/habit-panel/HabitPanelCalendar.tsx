import { formatHabitValue } from '../../utils/datesAndTime';
import { HabitGridMatrix, type HabitGridMatrixProps } from './HabitGridMatrix';
import { getThemedColorScale } from './habitPanelColors';

export function HabitPanelCalendar(props: HabitGridMatrixProps) {
  const { colorScale, unit, isDark } = props;
  const themedColorScale = getThemedColorScale(colorScale, isDark);

  function getLegendLabel(colorIndex: number): string {
    const threshold = colorScale.thresholds[colorIndex];
    if (threshold !== undefined) {
      return `≤ ${formatHabitValue(Math.max(0, threshold - 1), unit)}`;
    }
    const lastThreshold = colorScale.thresholds[colorScale.thresholds.length - 1];
    return lastThreshold === undefined
      ? `≥ ${formatHabitValue(1, unit)}`
      : `≥ ${formatHabitValue(lastThreshold, unit)}`;
  }

  return (
    <>
      <div className="habit-grid-frame">
        <div className="grid-main-row"><HabitGridMatrix {...props} /></div>
      </div>
      <div className="color-legend" aria-label="Leyenda de colores">
        {themedColorScale.colors.map((color, index) => (
          <div key={index} className="legend-item">
            <span className="legend-swatch" style={{ backgroundColor: color }} />
            <span className="legend-label">{getLegendLabel(index)}</span>
          </div>
        ))}
      </div>
    </>
  );
}
