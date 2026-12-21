import { DataPoint, DataSeries } from '../types';
import { SERIES_DEFAULT_COLORS } from './chartHelpers';

export interface ParsedCSVResult {
  series: DataSeries[];
  dataPoints: DataPoint[];
  warnings: string[];
  detectedDelimiter: string;
}

export interface SampleDataset {
  id: string;
  name: string;
  description: string;
  xAxisLabel: string;
  yAxisLabel: string;
  csv: string;
}

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: 'monthly-revenue',
    name: 'Revenue vs Cost',
    description: '6-month comparison (2 series)',
    xAxisLabel: 'Month',
    yAxisLabel: 'USD ($k)',
    csv: `Month,Revenue,Expenses
Jan,65,42
Feb,59,45
Mar,80,48
Apr,81,51
May,96,55
Jun,112,59`,
  },
  {
    id: 'saas-growth',
    name: 'Channel Signups',
    description: '3 acquisition channels',
    xAxisLabel: 'Quarter',
    yAxisLabel: 'New Users',
    csv: `Quarter,Organic,Paid Ads,Referrals
Q1 25,420,280,110
Q2 25,510,320,165
Q3 25,640,295,210
Q4 25,790,380,290`,
  },
  {
    id: 'market-share',
    name: 'Product Share',
    description: 'This year vs last year',
    xAxisLabel: 'Segment',
    yAxisLabel: 'Share (%)',
    csv: `Segment,2026,2025
Desktop,42,48
Mobile,36,30
Tablet,12,14
TV / Web,10,8`,
  },
];

function detectDelimiter(lines: string[]): string {
  const sample = lines.slice(0, 5).join('\n');
  const tabCount = (sample.match(/\t/g) || []).length;
  const semiCount = (sample.match(/;/g) || []).length;
  const commaCount = (sample.match(/,/g) || []).length;

  if (tabCount >= commaCount && tabCount >= semiCount && tabCount > 0) return '\t';
  if (semiCount > commaCount && semiCount > 0) return ';';
  return ',';
}

function splitCSVLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseNumericCell(raw: string): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[$,\s%€£¥]/g, '');
  if (cleaned === '' || cleaned === '-' || cleaned === '.') return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseCSVToChartData(
  rawText: string,
  existingPrimaryColor?: string
): ParsedCSVResult {
  const warnings: string[] = [];
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    throw new Error('Paste at least two rows of data to import.');
  }

  const delimiter = detectDelimiter(lines);
  const rows = lines.map((line) => splitCSVLine(line, delimiter));
  const maxCols = Math.max(...rows.map((r) => r.length));

  if (maxCols < 2) {
    throw new Error('Expected at least 2 columns: Label and Value.');
  }

  // Check if first row is a header (columns 1..n are not valid numbers)
  const firstRowNumericCount = rows[0]
    .slice(1)
    .filter((cell) => parseNumericCell(cell) !== null).length;
  const hasHeader = rows.length > 1 && firstRowNumericCount === 0;

  const headerRow = hasHeader ? rows[0] : [];
  const bodyRows = hasHeader ? rows.slice(1) : rows;

  const seriesCount = Math.min(6, Math.max(1, maxCols - 1));
  if (maxCols - 1 > 6) {
    warnings.push('Imported the first 6 numeric columns.');
  }

  const series: DataSeries[] = Array.from({ length: seriesCount }, (_, idx) => {
    const id = idx === 0 ? 's1' : `s${idx + 1}`;
    const defaultName = `Series ${String.fromCharCode(65 + idx)}`;
    const name = (headerRow[idx + 1] || defaultName).trim() || defaultName;
    const color =
      idx === 0 && existingPrimaryColor
        ? existingPrimaryColor
        : SERIES_DEFAULT_COLORS[idx % SERIES_DEFAULT_COLORS.length];
    return { id, name, color };
  });

  const dataPoints: DataPoint[] = [];
  let skippedRows = 0;

  bodyRows.forEach((cols, rowIdx) => {
    const label = (cols[0] || `Item ${rowIdx + 1}`).trim();
    const values: Record<string, number> = {};
    let hasAnyNumber = false;

    series.forEach((s, sIdx) => {
      const parsed = parseNumericCell(cols[sIdx + 1] ?? '');
      if (parsed !== null) {
        values[s.id] = parsed;
        hasAnyNumber = true;
      } else {
        values[s.id] = 0;
      }
    });

    if (!hasAnyNumber) {
      skippedRows++;
      return;
    }

    dataPoints.push({
      id: `dp-${Date.now()}-${rowIdx}`,
      label,
      value: values[series[0].id] ?? 0,
      values,
    });
  });

  if (skippedRows > 0) {
    warnings.push(`Skipped ${skippedRows} row${skippedRows === 1 ? '' : 's'} with no numeric values.`);
  }

  if (dataPoints.length < 2) {
    throw new Error('Provide at least 2 valid data rows with numeric values.');
  }

  return {
    series,
    dataPoints,
    warnings,
    detectedDelimiter: delimiter === '\t' ? 'Tab' : delimiter === ';' ? 'Semicolon' : 'Comma',
  };
}

export function serializeChartDataToCSV(
  series: DataSeries[],
  dataPoints: DataPoint[]
): string {
  const escape = (val: string) =>
    /[,"\n\r]/.test(val) ? `"${val.replace(/"/g, '""')}"` : val;

  const header = ['Label', ...series.map((s) => escape(s.name))].join(',');
  const lines = dataPoints.map((dp) => {
    const row = [
      escape(dp.label),
      ...series.map((s, idx) => {
        const num = dp.values?.[s.id] ?? (idx === 0 ? dp.value : 0);
        return String(num);
      }),
    ];
    return row.join(',');
  });

  return [header, ...lines].join('\n');
}
