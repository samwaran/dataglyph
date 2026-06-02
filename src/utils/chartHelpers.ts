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

export const THEME_PRESETS = [
  { name: 'Elegant Dark', value: '#0B0C10', labelColor: '#C5C6C7', panelBg: '#1F2833', gridColor: 'rgba(102,252,241,0.06)' },
  { name: 'Deep Obsidian', value: '#0b1326', labelColor: '#dae2fd', panelBg: '#171f33', gridColor: 'rgba(255,255,255,0.06)' },
  { name: 'Pitch Black', value: '#060e20', labelColor: '#cbc3d7', panelBg: '#131b2e', gridColor: 'rgba(255,255,255,0.04)' },
  { name: 'Stark Light', value: '#faf8ff', labelColor: '#131b2e', panelBg: '#eaedff', gridColor: 'rgba(0,0,0,0.06)' },
  { name: 'Cool Slate', value: '#222a3d', labelColor: '#dae2fd', panelBg: '#2d3449', gridColor: 'rgba(255,255,255,0.08)' }
];
