export type ChartType = 'line' | 'bar' | 'area' | 'scatter' | 'pie';

export type ChartCategory = 'line' | 'area' | 'bar' | 'pie';

export type ChartSubtype =
  // Line subtypes
  | 'simple-line'
  | 'multiple-line'
  | 'compound-line'
  | 'curved-line'
  | 'stepped-line'
  | 'dashed-line'
  // Bar subtypes
  | 'vertical-bar'
  | 'horizontal-bar'
  | 'grouped-bar'
  | 'stacked-bar'
  | 'floating-bar'
  // Pie subtypes
  | 'simple-pie'
  | 'doughnut'
  | 'exploded-pie'
  | '3d-pie'
  | 'nested-pie'
  // Area subtypes
  | 'simple-area'
  | 'overlapping-area'
  | 'stacked-area'
  | 'stream-area'
  | 'spline-area';

export interface DataSeries {
  id: string;
  name: string;
  color: string;
}

export interface DataPoint {
  id: string;
  label: string;
  value: number; // Primary series value (kept for backwards compatibility)
  values?: Record<string, number>; // Map of seriesId -> numeric value
}

export interface MetricSettings {
  label: string;
  value: string;
  autoCalculate: boolean;
}

export type FloatingPosition = 'left' | 'center' | 'right' | 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';

export type CalculationType = 'growth' | 'avg' | 'median' | 'mode' | 'stddev' | 'avg_change' | 'slope' | 'min' | 'max' | 'sum';

export interface FloatingMetric {
  id: string;
  label: string;
  value: string;
  autoCalculate: boolean;
  position: FloatingPosition;
  calcType?: CalculationType;
  seriesId?: string;
}

export type GridStyle = 'all' | 'horizontal' | 'vertical' | 'none';
export type LegendPosition = 'top' | 'bottom' | 'left' | 'right' | 'none';
export type ExportAspectPreset = 'auto' | '16:9' | '4:3' | '1:1' | '2:1';
export type NumberDecimalMode = 'auto' | 0 | 1 | 2;
export type ReferenceLineType = 'average' | 'median' | 'trendline' | 'custom';

export interface NumberFormatSettings {
  prefix: string;
  suffix: string;
  decimals: NumberDecimalMode;
}

export interface ReferenceLine {
  id: string;
  type: ReferenceLineType;
  label: string;
  value: number; // Used when type === 'custom'
  color: string;
  enabled: boolean;
}

export interface ChartStyleSettings {
  primaryColor: string; // Hex color code
  gridStyle: GridStyle;
  theme: 'dark' | 'light';
  legendPosition: LegendPosition;
  showGridLines: boolean;
  backgroundGlow: boolean;
  neonGlow: boolean;
  chartBackground: string; // e.g. '#0b1326' or '#faf8ff'
  showFloatingMetrics?: boolean;
  legendText?: string;
  showValueLabels?: boolean;
  transparentBackground?: boolean;
  showReferenceLines?: boolean;
}

export interface ChartData {
  title: string;
  subtitle?: string;
  sourceText?: string;
  xAxisLabel: string;
  yAxisLabel: string;
  dataPoints: DataPoint[];
  series?: DataSeries[];
  metric: MetricSettings;
  floatingMetrics?: FloatingMetric[];
  style: ChartStyleSettings;
  numberFormat?: NumberFormatSettings;
  referenceLines?: ReferenceLine[];
}

export const MULTI_SERIES_SUBTYPES: ChartSubtype[] = [
  'multiple-line',
  'compound-line',
  'overlapping-area',
  'stacked-area',
  'stream-area',
  'grouped-bar',
  'stacked-bar',
  'nested-pie',
  'floating-bar',
];

export function isMultiSeriesSubtype(subtype: ChartSubtype): boolean {
  return MULTI_SERIES_SUBTYPES.includes(subtype);
}

export function getPointValue(
  point: DataPoint,
  seriesId: string | undefined,
  isPrimary = false
): number {
  if (seriesId && point.values && typeof point.values[seriesId] === 'number' && !Number.isNaN(point.values[seriesId])) {
    return point.values[seriesId];
  }
  return isPrimary ? point.value : 0;
}

