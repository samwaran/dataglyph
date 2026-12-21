import { DataPoint } from '../types';

export interface SVGCoords {
  x: number;
  y: number;
}

// Map real value to SVG coordinate
export function getSVGCoords(
  dataPoints: DataPoint[],
  width: number,
  height: number,
  padding: { top: number; bottom: number; left: number; right: number },
  customMinY?: number,
  customMaxY?: number
): { coords: SVGCoords[]; yTicks: number[]; yRange: [number, number] } {
  const values = dataPoints.map((d) => d.value);
  let rawMin = Math.min(...values);
  let rawMax = Math.max(...values);

  // If there's single value or no difference, set defaults
  if (rawMin === rawMax) {
    rawMin = rawMin - 10;
    rawMax = rawMax + 10;
  }

  // Adjust bounds gracefully (e.g. padding of 10% around min/max or nice intervals)
  const diff = rawMax - rawMin;
  let minY = customMinY !== undefined ? customMinY : Math.floor(rawMin - diff * 0.15);
  let maxY = customMaxY !== undefined ? customMaxY : Math.ceil(rawMax + diff * 0.15);

  // Ensure logical ranges
  if (minY < 0 && rawMin >= 0) {
    minY = 0; // Don't cross below zero if all data is positive, unless requested
  }

  const range = maxY - minY;

  // Let's create beautiful, rounded integer ticks for Axis (e.g. 6-7 ticks)
  const tickCount = 7;
  const yTicks: number[] = [];
  const interval = range / (tickCount - 1);
  for (let i = 0; i < tickCount; i++) {
    yTicks.push(Math.round(maxY - i * interval));
  }

  // Calculate coordinates
  const contentWidth = width - padding.left - padding.right;
  const contentHeight = height - padding.top - padding.bottom;

  const coords = dataPoints.map((point, index) => {
    // Distribute points horizontally
    const x =
      padding.left +
      (dataPoints.length > 1
        ? (index / (dataPoints.length - 1)) * contentWidth
        : contentWidth / 2);

    // Map Y linearly
    // SVG coordinate system starts with (0,0) at the top-left, so high value = low Y coordinate
    const percent = range > 0 ? (point.value - minY) / range : 0.5;
    const y = padding.top + contentHeight - percent * contentHeight;

    return { x, y };
  });

  return { coords, yTicks, yRange: [minY, maxY] };
}

// Generate an SVG path command for straight lines
export function generateLinePath(coords: SVGCoords[]): string {
  if (coords.length === 0) return '';
  return coords.reduce((path, coord, index) => {
    return path + (index === 0 ? `M ${coord.x} ${coord.y}` : ` L ${coord.x} ${coord.y}`);
  }, '');
}

// Generate SVG path for a perfect, organic cubic bezier curve
export function generateSmoothLinePath(coords: SVGCoords[]): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  if (coords.length === 2) {
    return `M ${coords[0].x} ${coords[0].y} L ${coords[1].x} ${coords[1].y}`;
  }

  let d = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const curr = coords[i];
    const next = coords[i + 1];
    // Control points at 1/3 distance
    const cpX1 = curr.x + (next.x - curr.x) / 3;
    const cpY1 = curr.y;
    const cpX2 = curr.x + (2 * (next.x - curr.x)) / 3;
    const cpY2 = next.y;

    d += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${next.x} ${next.y}`;
  }
  return d;
}

// Generate SVG path for closed Area charts (Straight)
export function generateAreaPath(
  coords: SVGCoords[],
  height: number,
  bottomPadding: number
): string {
  if (coords.length === 0) return '';
  const linePath = generateLinePath(coords);
  const startX = coords[0].x;
  const endX = coords[coords.length - 1].x;
  const bottomY = height - bottomPadding;

  return `${linePath} L ${endX} ${bottomY} L ${startX} ${bottomY} Z`;
}

// Generate SVG path for closed Area charts (Smooth)
export function generateSmoothAreaPath(
  coords: SVGCoords[],
  height: number,
  bottomPadding: number
): string {
  if (coords.length === 0) return '';
  const smoothPath = generateSmoothLinePath(coords);
  const startX = coords[0].x;
  const endX = coords[coords.length - 1].x;
  const bottomY = height - bottomPadding;

  return `${smoothPath} L ${endX} ${bottomY} L ${startX} ${bottomY} Z`;
}

// Generate SVG path for a closed band strictly between topCoords and bottomCoords
// (properly reverses bottomCoords so smooth curves never twist or self-intersect)
export function generateBandPath(
  topCoords: SVGCoords[],
  bottomCoords: SVGCoords[],
  smooth = true
): string {
  if (topCoords.length === 0 || bottomCoords.length === 0) return '';
  const forwardPath = smooth ? generateSmoothLinePath(topCoords) : generateLinePath(topCoords);
  const reversedBottom = bottomCoords.slice().reverse();
  const reverseSegment = (smooth ? generateSmoothLinePath(reversedBottom) : generateLinePath(reversedBottom)).replace(/^M\s+/, 'L ');
  return `${forwardPath} ${reverseSegment} Z`;
}

// Compute nice numeric ticks and bounds for either vertical Y or horizontal X axes
export function computeNumericScale(
  rawValues: number[],
  options?: { forceZero?: boolean; tickCount?: number }
): { min: number; max: number; ticks: number[] } {
  const forceZero = options?.forceZero ?? false;
  const tickCount = options?.tickCount ?? 6;
  const finiteValues = rawValues.filter((v) => typeof v === 'number' && Number.isFinite(v));

  if (finiteValues.length === 0) {
    return { min: 0, max: 100, ticks: [0, 20, 40, 60, 80, 100] };
  }

  let rawMin = Math.min(...finiteValues);
  let rawMax = Math.max(...finiteValues);

  if (forceZero) {
    rawMin = Math.min(0, rawMin);
    rawMax = Math.max(0, rawMax);
  }

  if (rawMin === rawMax) {
    rawMin = forceZero ? 0 : rawMin - 10;
    rawMax = rawMax === 0 ? 10 : rawMax + Math.max(10, Math.abs(rawMax) * 0.2);
  }

  const diff = rawMax - rawMin;
  let min = forceZero && rawMin >= 0 ? 0 : rawMin - diff * 0.1;
  let max = forceZero && rawMax <= 0 ? 0 : rawMax + diff * 0.1;

  if (min < 0 && rawMin >= 0) {
    min = 0;
  }

  const range = max - min;
  const roughStep = range / Math.max(1, tickCount - 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(Math.max(roughStep, 1e-9))));
  const normalized = roughStep / magnitude;

  let niceStep = magnitude;
  if (normalized <= 1) niceStep = 1 * magnitude;
  else if (normalized <= 2) niceStep = 2 * magnitude;
  else if (normalized <= 2.5) niceStep = 2.5 * magnitude;
  else if (normalized <= 5) niceStep = 5 * magnitude;
  else niceStep = 10 * magnitude;

  const niceMin = Math.floor(min / niceStep) * niceStep;
  const niceMax = Math.ceil(max / niceStep) * niceStep;

  const ticks: number[] = [];
  const steps = Math.min(12, Math.max(2, Math.round((niceMax - niceMin) / niceStep)));
  for (let i = 0; i <= steps; i++) {
    const val = niceMin + i * niceStep;
    ticks.push(Number(val.toFixed(4)));
  }

  return { min: niceMin, max: niceMax, ticks };
}

export function formatCompactNumber(val: number): string {
  if (!Number.isFinite(val)) return '0';
  const abs = Math.abs(val);
  if (abs >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (abs >= 1_000_000) return `${(val / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (abs >= 10_000) return `${(val / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  if (Number.isInteger(val)) return val.toString();
  return Number(val.toFixed(2)).toString();
}

export function formatValueWithUnits(
  val: number,
  format?: { prefix?: string; suffix?: string; decimals?: 'auto' | 0 | 1 | 2 },
  options?: { compact?: boolean }
): string {
  if (!Number.isFinite(val)) return '0';
  const prefix = format?.prefix ?? '';
  const suffix = format?.suffix ?? '';
  const decimals = format?.decimals ?? 'auto';
  const isNeg = val < 0;
  const abs = Math.abs(val);

  let core: string;
  if (options?.compact && decimals === 'auto' && abs >= 10_000) {
    core = formatCompactNumber(abs);
  } else if (decimals === 'auto') {
    core = formatCompactNumber(abs);
  } else {
    core = abs.toFixed(decimals);
  }

  return `${isNeg ? '-' : ''}${prefix}${core}${suffix}`;
}

// Compute luminance of a hex color to check dark/light backgrounds
export function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 3 && clean.length !== 6) return true;
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 0.52;
}

// Darken overly bright accent colors (like #66FCF1) when rendered as text on light surfaces
export function getReadableAccentColor(hex: string, isDarkSurface: boolean): string {
  if (isDarkSurface) return hex;
  const lightSurfaceMap: Record<string, string> = {
    '#66FCF1': '#0f766e',
    '#66fcf1': '#0f766e',
    '#d0bcff': '#6d28d9',
    '#4cd7f6': '#0369a1',
    '#4ae176': '#15803d',
    '#f59e0b': '#b45309',
    '#3b82f6': '#1d4ed8',
    '#ef4444': '#b91c1c',
    '#a78bfa': '#6d28d9',
    '#34d399': '#047857',
    '#fb7185': '#be123c',
  };
  if (lightSurfaceMap[hex]) return lightSurfaceMap[hex];
  return isDarkHex(hex) ? hex : '#0f172a';
}

// Predefined palette choices & mappings
export const PRIMARY_PALETTES = [
  { name: 'Elegant Teal', value: '#66FCF1', glow: 'rgba(102,252,241,0.7)', secondary: '#45A29E' },
  { name: 'Electric Purple', value: '#d0bcff', glow: 'rgba(208,188,255,0.7)', secondary: '#8b5cf6' },
  { name: 'Vivid Blue', value: '#3b82f6', glow: 'rgba(59,130,246,0.7)', secondary: '#1d4ed8' },
  { name: 'Neon Cyan', value: '#4cd7f6', glow: 'rgba(76,215,246,0.7)', secondary: '#03b5d3' },
  { name: 'Toxic Green', value: '#4ae176', glow: 'rgba(74,225,118,0.7)', secondary: '#10b981' },
  { name: 'Luminous Orange', value: '#f59e0b', glow: 'rgba(245,158,11,0.7)', secondary: '#d97706' },
  { name: 'Laser Pink/Red', value: '#ef4444', glow: 'rgba(239,68,68,0.7)', secondary: '#dc2626' },
];

export const SERIES_DEFAULT_COLORS = [
  '#66FCF1',
  '#a78bfa',
  '#3b82f6',
  '#f59e0b',
  '#34d399',
  '#fb7185',
];

export const THEME_PRESETS = [
  { name: 'Elegant Dark', value: '#0B0C10', labelColor: '#C5C6C7', panelBg: '#1F2833', gridColor: 'rgba(102,252,241,0.06)' },
  { name: 'Deep Obsidian', value: '#0b1326', labelColor: '#dae2fd', panelBg: '#171f33', gridColor: 'rgba(255,255,255,0.06)' },
  { name: 'Pitch Black', value: '#060e20', labelColor: '#cbc3d7', panelBg: '#131b2e', gridColor: 'rgba(255,255,255,0.04)' },
  { name: 'Stark Light', value: '#ffffff', labelColor: '#131b2e', panelBg: '#eaedff', gridColor: 'rgba(0,0,0,0.06)' },
  { name: 'Cool Slate', value: '#222a3d', labelColor: '#dae2fd', panelBg: '#2d3449', gridColor: 'rgba(255,255,255,0.08)' }
];

