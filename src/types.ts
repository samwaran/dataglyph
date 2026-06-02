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

export interface DataPoint {
  id: string;
  label: string;
  value: number;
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
}

export type GridStyle = 'all' | 'horizontal' | 'vertical' | 'none';
export type LegendPosition = 'top' | 'bottom' | 'left' | 'right' | 'none';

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
}

export interface ChartData {
  title: string;
  xAxisLabel: string;
  yAxisLabel: string;
  dataPoints: DataPoint[];
  metric: MetricSettings;
  floatingMetrics?: FloatingMetric[];
  style: ChartStyleSettings;
}
