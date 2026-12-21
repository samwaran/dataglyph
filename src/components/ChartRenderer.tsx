import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ChartType,
  ChartCategory,
  ChartSubtype,
  DataPoint,
  DataSeries,
  ChartStyleSettings,
  FloatingMetric,
  NumberFormatSettings,
  ReferenceLine,
  ExportAspectPreset,
  isMultiSeriesSubtype,
  getPointValue,
} from '../types';
import {
  generateLinePath,
  generateSmoothLinePath,
  generateBandPath,
  computeNumericScale,
  formatValueWithUnits,
  isDarkHex,
  getReadableAccentColor,
  PRIMARY_PALETTES,
} from '../utils/chartHelpers';

interface ChartRendererProps {
  chartType: ChartType;
  chartCategory?: ChartCategory;
  chartSubtype?: ChartSubtype;
  title: string;
  subtitle?: string;
  sourceText?: string;
  xAxisLabel: string;
  yAxisLabel: string;
  dataPoints: DataPoint[];
  series?: DataSeries[];
  floatingMetrics?: FloatingMetric[];
  style: ChartStyleSettings;
  numberFormat?: NumberFormatSettings;
  referenceLines?: ReferenceLine[];
  smoothLines?: boolean;
  aspectPreset?: ExportAspectPreset;
  onDimensionsChange?: (dims: { width: number; height: number }) => void;
}

interface TooltipState {
  x: number;
  y: number;
  index: number;
  title: string;
  rows: { name: string; color: string; valueText: string }[];
}

export default function ChartRenderer({
  chartCategory = 'line',
  chartSubtype = 'simple-line',
  title,
  subtitle = '',
  sourceText = '',
  xAxisLabel,
  yAxisLabel,
  dataPoints,
  series = [],
  style,
  numberFormat,
  referenceLines = [],
  floatingMetrics = [],
  smoothLines = true,
  aspectPreset = 'auto',
  onDimensionsChange,
}: ChartRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 450 });
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      const next = {
        width: Math.max(Math.round(width), 280),
        height: Math.max(Math.round(height), 160),
      };
      setDimensions(next);
      onDimensionsChange?.(next);
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, [onDimensionsChange]);

  // Clear hover when chart type or data changes
  useEffect(() => {
    setHoveredIndex(null);
    setTooltip(null);
  }, [chartCategory, chartSubtype, dataPoints.length]);

  const isChartDark = isDarkHex(style.chartBackground || '#0B0C10');
  const activePalette = PRIMARY_PALETTES.find((p) => p.value === style.primaryColor) || PRIMARY_PALETTES[0];
  const readablePrimaryText = getReadableAccentColor(style.primaryColor, isChartDark);
  const glowStyle = { '--glow-color': activePalette.glow } as React.CSSProperties;

  // Normalize effective series list: always keep primary series color synced with style.primaryColor
  const effectiveSeries: DataSeries[] = useMemo(() => {
    if (!series || series.length === 0) {
      return [{ id: 's1', name: style.legendText || 'Series A', color: style.primaryColor }];
    }
    return series.map((s, idx) =>
      idx === 0 ? { ...s, color: style.primaryColor } : s
    );
  }, [series, style.primaryColor, style.legendText]);

  const isMultiSubtype = isMultiSeriesSubtype(chartSubtype);
  const activeSeries: DataSeries[] = useMemo(() => {
    if (chartCategory === 'pie') {
      return chartSubtype === 'nested-pie' && effectiveSeries.length > 1
        ? effectiveSeries.slice(0, 2)
        : [effectiveSeries[0]];
    }
    if (chartSubtype === 'horizontal-bar') {
      return [effectiveSeries[0]];
    }
    if (isMultiSubtype) {
      return effectiveSeries;
    }
    return [effectiveSeries[0]];
  }, [chartCategory, chartSubtype, effectiveSeries, isMultiSubtype]);

  const pieColors = useMemo(
    () => [
      style.primaryColor,
      '#8b5cf6',
      '#3b82f6',
      '#10b981',
      '#f59e0b',
      '#ef4444',
      '#ec4899',
      '#14b8a6',
    ],
    [style.primaryColor]
  );

  // Legend items based on chart type
  const legendItems = useMemo(() => {
    if (style.legendPosition === 'none') return [];
    if (chartCategory === 'pie' && chartSubtype !== 'nested-pie') {
      return dataPoints.slice(0, 8).map((dp, i) => ({
        id: dp.id,
        label: dp.label || `Slice ${i + 1}`,
        color: pieColors[i % pieColors.length],
      }));
    }
    if (activeSeries.length === 1) {
      return [
        {
          id: activeSeries[0].id,
          label: (style.legendText && style.legendText.trim()) || activeSeries[0].name || 'Series A',
          color: activeSeries[0].color,
        },
      ];
    }
    return activeSeries.map((s) => ({
      id: s.id,
      label: s.name || 'Series',
      color: s.color,
    }));
  }, [style.legendPosition, style.legendText, chartCategory, chartSubtype, dataPoints, pieColors, activeSeries]);

  const isPie = chartCategory === 'pie';
  const isHorizontalBar = chartCategory === 'bar' && chartSubtype === 'horizontal-bar';
  const isVerticalBar = chartCategory === 'bar' && !isHorizontalBar;
  const isStackedArea = chartCategory === 'area' && chartSubtype === 'stacked-area';
  const isStreamArea = chartCategory === 'area' && chartSubtype === 'stream-area';
  const isStackedBar = chartCategory === 'bar' && chartSubtype === 'stacked-bar';
  const isFloatingBar = chartCategory === 'bar' && chartSubtype === 'floating-bar';

  const fmtVal = (val: number) =>
    formatValueWithUnits(val, numberFormat, { compact: true });

  // Helper to compute display values for floating metric overlays
  const getMetricDisplayValue = (item: FloatingMetric) => {
    if (!item.autoCalculate) {
      return item.value;
    }

    if (!dataPoints || dataPoints.length === 0) {
      return fmtVal(0);
    }

    const targetSeries =
      effectiveSeries.find((s) => s.id === item.seriesId) || effectiveSeries[0];
    const isTargetPrimary = targetSeries.id === effectiveSeries[0].id;
    const values = dataPoints.map((dp) => getPointValue(dp, targetSeries.id, isTargetPrimary));
    const calc = item.calcType || 'growth';

    switch (calc) {
      case 'avg': {
        const sum = values.reduce((a, b) => a + b, 0);
        return fmtVal(sum / values.length);
      }
      case 'median': {
        const sorted = [...values].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        const med =
          sorted.length % 2 === 0
            ? (sorted[mid - 1] + sorted[mid]) / 2
            : sorted[mid];
        return fmtVal(med);
      }
      case 'mode': {
        const counts: Record<number, number> = {};
        let maxCount = 0;
        let modeVal = values[0];
        for (const val of values) {
          counts[val] = (counts[val] || 0) + 1;
          if (counts[val] > maxCount) {
            maxCount = counts[val];
            modeVal = val;
          }
        }
        return fmtVal(modeVal);
      }
      case 'stddev': {
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const variance =
          values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
        return fmtVal(Math.sqrt(variance));
      }
      case 'avg_change': {
        if (values.length < 2) return '0.0%';
        let stepSum = 0;
        for (let i = 1; i < values.length; i++) {
          const prev = values[i - 1];
          if (prev !== 0) {
            stepSum += ((values[i] - prev) / Math.abs(prev)) * 100;
          } else {
            stepSum += values[i] === 0 ? 0 : 100;
          }
        }
        const avgStep = stepSum / (values.length - 1);
        return `${avgStep >= 0 ? '+' : ''}${avgStep.toFixed(1)}%`;
      }
      case 'slope': {
        const n = values.length;
        if (n < 2) return '0.0';
        const x = Array.from({ length: n }, (_, i) => i);
        const sumX = x.reduce((a, b) => a + b, 0);
        const sumY = values.reduce((a, b) => a + b, 0);
        const sumXY = x.reduce((sum, xi, i) => sum + xi * values[i], 0);
        const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);
        const denominator = n * sumX2 - sumX * sumX;
        if (denominator === 0) return '0.0';
        const slopeVal = (n * sumXY - sumX * sumY) / denominator;
        return `${slopeVal >= 0 ? '+' : ''}${slopeVal.toFixed(2)}`;
      }
      case 'min':
        return fmtVal(Math.min(...values));
      case 'max':
        return fmtVal(Math.max(...values));
      case 'sum':
        return fmtVal(values.reduce((a, b) => a + b, 0));
      case 'growth':
      default: {
        const firstVal = values[0];
        const lastVal = values[values.length - 1];
        if (firstVal !== 0) {
          const growth = ((lastVal - firstVal) / Math.abs(firstVal)) * 100;
          return `${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%`;
        }
        return lastVal >= 0 ? `+${fmtVal(lastVal)}` : fmtVal(lastVal);
      }
    }
  };

  // Pre-compute floating metric badge dimensions so badges never clip or overlap
  const hasVisibleMetrics =
    style.showFloatingMetrics !== false &&
    floatingMetrics.some((m) => m.label.trim().length > 0);

  const measureBadge = (item: FloatingMetric) => {
    const labelText = item.label.trim().toUpperCase();
    const valText = getMetricDisplayValue(item);
    const labelWidth = labelText.length * 6.2 + 22;
    const valWidth = valText.length * 8.6 + 38;
    const width = Math.min(200, Math.max(96, Math.ceil(Math.max(labelWidth, valWidth))));
    return { item, labelText, valText, width, isNeg: valText.startsWith('-') };
  };

  const leftBadges = hasVisibleMetrics
    ? floatingMetrics
        .filter((m) => getNormalizedPosition(m.position) === 'left' && m.label.trim())
        .map(measureBadge)
    : [];
  const centerBadges = hasVisibleMetrics
    ? floatingMetrics
        .filter((m) => getNormalizedPosition(m.position) === 'center' && m.label.trim())
        .map(measureBadge)
    : [];
  const rightBadges = hasVisibleMetrics
    ? floatingMetrics
        .filter((m) => getNormalizedPosition(m.position) === 'right' && m.label.trim())
        .map(measureBadge)
    : [];

  // Calculate dynamic legend footprint for zero-overlap paddings
  const measureLegendPill = (label: string) => {
    const text = label.toUpperCase();
    const width = Math.min(180, Math.max(66, Math.round(text.length * 6.1 + 36)));
    return { text, width };
  };

  const measuredLegend = legendItems.map((item) => ({
    ...item,
    ...measureLegendPill(item.label),
  }));

  const legendSideWidth =
    style.legendPosition === 'left' || style.legendPosition === 'right'
      ? Math.min(180, Math.max(100, ...measuredLegend.map((l) => l.width)) + 24)
      : 0;

  const isTopLegend = style.legendPosition === 'top' && measuredLegend.length > 0;
  const isBottomLegend = style.legendPosition === 'bottom' && measuredLegend.length > 0;
  const isLeftLegend = style.legendPosition === 'left' && measuredLegend.length > 0;
  const isRightLegend = style.legendPosition === 'right' && measuredLegend.length > 0;

  // Dynamic horizontal bar left margin based on longest label
  const maxCategoryLabelLen = dataPoints.reduce(
    (max, dp) => Math.max(max, (dp.label || '').length),
    3
  );
  const dynamicHBarLeft = Math.min(150, Math.max(76, maxCategoryLabelLen * 6.8 + 26));

  // Layout paddings that cleanly separate title, subtitle, legend, metric badges, axes, source caption, and watermark
  const hasTopTitle = Boolean(title && title.trim());
  const hasSubtitle = Boolean(subtitle && subtitle.trim());
  const hasSource = Boolean(sourceText && sourceText.trim());
  const topLegendRows = isTopLegend
    ? Math.max(
        1,
        Math.ceil(
          (measuredLegend.reduce((sum, l) => sum + l.width + 8, 0)) /
            Math.max(240, dimensions.width - 80)
        )
      )
    : 0;

  const titleY = 24;
  const subtitleY = hasTopTitle ? 41 : 22;
  const subtitleExtra = hasSubtitle ? 18 : 0;
  const legendTopStartY = hasTopTitle
    ? 38 + subtitleExtra
    : hasSubtitle
    ? 34
    : 16;
  const metricsTopY =
    (hasTopTitle ? 36 + subtitleExtra : hasSubtitle ? 32 : 14) +
    (isTopLegend ? topLegendRows * 28 + 6 : 0);
  const topPaddingBase =
    (hasTopTitle ? 44 + subtitleExtra : hasSubtitle ? 40 : 22) +
    (isTopLegend ? topLegendRows * 28 + 10 : 0) +
    (hasVisibleMetrics ? 52 : 12);

  const bottomLegendRows = isBottomLegend
    ? Math.max(
        1,
        Math.ceil(
          measuredLegend.reduce((sum, l) => sum + l.width + 8, 0) /
            Math.max(240, dimensions.width - 80)
        )
      )
    : 0;

  const padding = {
    top: topPaddingBase,
    bottom:
      (isPie ? 32 : xAxisLabel ? 64 : 46) +
      (isBottomLegend ? bottomLegendRows * 28 + 8 : 0) +
      (hasSource ? 4 : 0),
    left:
      (isPie ? 28 : isHorizontalBar ? dynamicHBarLeft + (yAxisLabel ? 22 : 0) : yAxisLabel ? 72 : 54) +
      (isLeftLegend ? legendSideWidth : 0),
    right: (isPie ? 28 : 34) + (isRightLegend ? legendSideWidth : 0),
  };

  const contentWidth = Math.max(60, dimensions.width - padding.left - padding.right);
  const contentHeight = Math.max(60, dimensions.height - padding.top - padding.bottom);

  const activeReferenceLines = useMemo(() => {
    if (isPie || style.showReferenceLines === false || !referenceLines || referenceLines.length === 0) {
      return [];
    }
    return referenceLines.filter((r) => r.enabled);
  }, [isPie, style.showReferenceLines, referenceLines]);

  // Compute numeric scale across ALL active series (and enabled custom reference lines)
  const numericScale = useMemo(() => {
    if (isPie) return { min: 0, max: 100, ticks: [0, 50, 100] };

    let valuesToScale: number[] = [];
    if (isStackedArea || isStackedBar) {
      valuesToScale = dataPoints.map((dp) =>
        activeSeries.reduce(
          (sum, s, idx) => sum + Math.max(0, getPointValue(dp, s.id, idx === 0)),
          0
        )
      );
    } else if (isStreamArea) {
      const maxTotal = Math.max(
        1,
        ...dataPoints.map((dp) =>
          activeSeries.reduce(
            (sum, s, idx) => sum + Math.max(0, getPointValue(dp, s.id, idx === 0)),
            0
          )
        )
      );
      valuesToScale = [-maxTotal / 2, maxTotal / 2];
    } else {
      activeSeries.forEach((s, idx) => {
        dataPoints.forEach((dp) => {
          valuesToScale.push(getPointValue(dp, s.id, idx === 0));
        });
      });
    }

    activeReferenceLines.forEach((ref) => {
      if (ref.type === 'custom' && Number.isFinite(ref.value)) {
        valuesToScale.push(ref.value);
      }
    });

    const forceZero = isVerticalBar || isHorizontalBar || isStackedArea || isStackedBar || chartCategory === 'area';
    return computeNumericScale(valuesToScale, {
      forceZero: isStreamArea ? false : forceZero,
      tickCount: isHorizontalBar ? 6 : 6,
    });
  }, [
    isPie,
    isStackedArea,
    isStackedBar,
    isStreamArea,
    isVerticalBar,
    isHorizontalBar,
    chartCategory,
    dataPoints,
    activeSeries,
    activeReferenceLines,
  ]);

  const valueToY = (val: number) => {
    const range = numericScale.max - numericScale.min || 1;
    const pct = (val - numericScale.min) / range;
    return padding.top + contentHeight - pct * contentHeight;
  };

  const valueToX = (val: number) => {
    const range = numericScale.max - numericScale.min || 1;
    const pct = (val - numericScale.min) / range;
    return padding.left + pct * contentWidth;
  };

  const baselineY = valueToY(numericScale.min < 0 && numericScale.max > 0 ? 0 : Math.max(0, numericScale.min));
  const baselineX = valueToX(numericScale.min < 0 && numericScale.max > 0 ? 0 : Math.max(0, numericScale.min));

  // Category X positions (spread evenly for lines/areas, centered in buckets for vertical bars)
  const getCategoryX = (index: number) => {
    if (dataPoints.length <= 1) return padding.left + contentWidth / 2;
    if (isVerticalBar) {
      const bucketWidth = contentWidth / dataPoints.length;
      return padding.left + (index + 0.5) * bucketWidth;
    }
    return padding.left + (index / (dataPoints.length - 1)) * contentWidth;
  };

  // Horizontal bar category Y positions (centered in buckets)
  const getCategoryY = (index: number) => {
    if (dataPoints.length <= 1) return padding.top + contentHeight / 2;
    const bucketHeight = contentHeight / dataPoints.length;
    return padding.top + (index + 0.5) * bucketHeight;
  };

  // Build coordinate arrays for each active series
  const seriesCoords = useMemo(() => {
    return activeSeries.map((s, sIdx) => ({
      series: s,
      points: dataPoints.map((dp, i) => {
        const val = getPointValue(dp, s.id, sIdx === 0);
        return {
          x: getCategoryX(i),
          y: valueToY(val),
          value: val,
          label: dp.label,
        };
      }),
    }));
  }, [activeSeries, dataPoints, contentWidth, contentHeight, padding.left, padding.top, numericScale]);

  // Precompute stacked area & stream area bands
  const stackedAreaLayers = useMemo(() => {
    if (!isStackedArea && !isStreamArea) return [];

    const runningTotals = dataPoints.map(() => 0);

    if (isStreamArea) {
      // Center each column symmetrically around 0
      const columnTotals = dataPoints.map((dp) =>
        activeSeries.reduce(
          (sum, s, idx) => sum + Math.max(0, getPointValue(dp, s.id, idx === 0)),
          0
        )
      );
      const runningOffset = columnTotals.map((t) => -t / 2);

      return activeSeries.map((s, sIdx) => {
        const bottomCoords = dataPoints.map((_, i) => ({
          x: getCategoryX(i),
          y: valueToY(runningOffset[i]),
        }));
        const topCoords = dataPoints.map((dp, i) => {
          const val = Math.max(0, getPointValue(dp, s.id, sIdx === 0));
          runningOffset[i] += val;
          return {
            x: getCategoryX(i),
            y: valueToY(runningOffset[i]),
          };
        });
        return { series: s, topCoords, bottomCoords };
      });
    }

    return activeSeries.map((s, sIdx) => {
      const bottomCoords = dataPoints.map((_, i) => ({
        x: getCategoryX(i),
        y: valueToY(runningTotals[i]),
      }));
      const topCoords = dataPoints.map((dp, i) => {
        const val = Math.max(0, getPointValue(dp, s.id, sIdx === 0));
        runningTotals[i] += val;
        return {
          x: getCategoryX(i),
          y: valueToY(runningTotals[i]),
        };
      });
      return { series: s, topCoords, bottomCoords };
    });
  }, [isStackedArea, isStreamArea, dataPoints, activeSeries, numericScale, contentWidth, contentHeight, padding.left, padding.top]);

  // Circular geometry for Pie / Doughnut / Nested Pie
  const pieCenterX = padding.left + contentWidth / 2;
  const pieCenterY = padding.top + contentHeight / 2;
  const pieRadius = Math.max(36, Math.min(contentWidth, contentHeight) * 0.43);

  // Draw Grid flags
  const drawVerticalGridLines =
    style.showGridLines && (style.gridStyle === 'all' || style.gridStyle === 'vertical');
  const drawHorizontalGridLines =
    style.showGridLines && (style.gridStyle === 'all' || style.gridStyle === 'horizontal');

  // Interactive hover handlers
  const handlePointHover = (index: number, clientX: number, clientY: number, isPieSlice = false) => {
    const dp = dataPoints[index];
    if (!dp || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;

    setHoveredIndex(index);

    if (isPieSlice) {
      const total = dataPoints.reduce(
        (sum, p) => sum + Math.max(0, getPointValue(p, effectiveSeries[0].id, true)),
        0
      ) || 1;
      const val = Math.max(0, getPointValue(dp, effectiveSeries[0].id, true));
      const pct = ((val / total) * 100).toFixed(1);
      const rows = [
        {
          name: effectiveSeries[0].name,
          color: pieColors[index % pieColors.length],
          valueText: `${fmtVal(val)} (${pct}%)`,
        },
      ];
      if (chartSubtype === 'nested-pie' && effectiveSeries[1]) {
        const innerTotal =
          dataPoints.reduce(
            (sum, p) => sum + Math.max(0, getPointValue(p, effectiveSeries[1].id, false)),
            0
          ) || 1;
        const innerVal = Math.max(0, getPointValue(dp, effectiveSeries[1].id, false));
        rows.push({
          name: effectiveSeries[1].name,
          color: pieColors[(index + 1) % pieColors.length],
          valueText: `${fmtVal(innerVal)} (${((innerVal / innerTotal) * 100).toFixed(1)}%)`,
        });
      }
      setTooltip({ x: relX, y: relY, index, title: dp.label, rows });
      return;
    }

    const rows = activeSeries.map((s, sIdx) => ({
      name: activeSeries.length === 1 && style.legendText ? style.legendText : s.name,
      color: s.color,
      valueText: fmtVal(getPointValue(dp, s.id, sIdx === 0)),
    }));
    setTooltip({ x: relX, y: relY, index, title: dp.label, rows });
  };

  const clearHover = () => {
    setHoveredIndex(null);
    setTooltip(null);
  };

  // Compute safe legend wrap positions
  const renderHorizontalLegend = (startY: number) => {
    const gap = 8;
    const rowHeight = 28;
    const maxRowWidth = Math.max(200, dimensions.width - 60);
    const rows: typeof measuredLegend[] = [[]];
    let currentWidth = 0;

    measuredLegend.forEach((item) => {
      if (rows[rows.length - 1].length > 0 && currentWidth + item.width + gap > maxRowWidth) {
        rows.push([]);
        currentWidth = 0;
      }
      rows[rows.length - 1].push(item);
      currentWidth += item.width + gap;
    });

    return rows.map((row, rIdx) => {
      const rowTotal = row.reduce((sum, l) => sum + l.width, 0) + Math.max(0, row.length - 1) * gap;
      let cursorX = (dimensions.width - rowTotal) / 2;
      const y = startY + rIdx * rowHeight;

      return (
        <g key={`legend-row-${rIdx}`}>
          {row.map((item) => {
            const pillX = cursorX;
            cursorX += item.width + gap;
            const textColor = isChartDark ? '#e2e8f0' : '#1e293b';
            return (
              <g key={`legend-${item.id}`}>
                <rect
                  x={pillX}
                  y={y}
                  width={item.width}
                  height={22}
                  rx={11}
                  fill={isChartDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.05)'}
                  stroke={isChartDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.1)'}
                  strokeWidth={1}
                />
                <rect
                  x={pillX + 10}
                  y={y + 8}
                  width={12}
                  height={6}
                  rx={3}
                  fill={item.color}
                />
                <text
                  x={pillX + 27}
                  y={y + 14.5}
                  fontSize={9.5}
                  fontWeight={700}
                  fontFamily="Hanken Grotesk, system-ui"
                  fill={textColor}
                  letterSpacing="0.04em"
                >
                  {item.text}
                </text>
              </g>
            );
          })}
        </g>
      );
    });
  };

  const renderVerticalLegend = (side: 'left' | 'right') => {
    const gap = 6;
    const totalHeight = measuredLegend.length * 22 + Math.max(0, measuredLegend.length - 1) * gap;
    const startY = Math.max(padding.top, padding.top + (contentHeight - totalHeight) / 2);

    return measuredLegend.map((item, idx) => {
      const pillX = side === 'left' ? 16 : dimensions.width - legendSideWidth + 10;
      const y = startY + idx * (22 + gap);
      const textColor = isChartDark ? '#e2e8f0' : '#1e293b';
      return (
        <g key={`v-legend-${item.id}`}>
          <rect
            x={pillX}
            y={y}
            width={Math.min(item.width, legendSideWidth - 20)}
            height={22}
            rx={11}
            fill={isChartDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.05)'}
            stroke={isChartDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.1)'}
            strokeWidth={1}
          />
          <rect
            x={pillX + 10}
            y={y + 8}
            width={12}
            height={6}
            rx={3}
            fill={item.color}
          />
          <text
            x={pillX + 27}
            y={y + 14.5}
            fontSize={9.5}
            fontWeight={700}
            fontFamily="Hanken Grotesk, system-ui"
            fill={textColor}
            letterSpacing="0.04em"
          >
            {item.text.length > 14 ? `${item.text.slice(0, 13)}…` : item.text}
          </text>
        </g>
      );
    });
  };

  // Helper to render an auto-sized floating badge
  const renderMetricBadge = (
    b: ReturnType<typeof measureBadge>,
    x: number,
    y: number
  ) => (
    <g key={b.item.id}>
      <rect
        x={x}
        y={y}
        width={b.width}
        height={42}
        rx={9}
        fill={isChartDark ? 'rgba(23, 31, 51, 0.78)' : '#ffffff'}
        stroke={isChartDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(15, 23, 42, 0.12)'}
        strokeWidth={1}
      />
      <rect
        x={x}
        y={y}
        width={b.width}
        height={42}
        rx={9}
        fill="none"
        stroke={readablePrimaryText}
        strokeWidth={1}
        opacity={isChartDark ? 0.22 : 0.28}
      />
      <text
        x={x + 11}
        y={y + 15}
        fontSize={8.5}
        fontWeight={700}
        fontFamily="Hanken Grotesk, system-ui"
        fill={isChartDark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(15, 23, 42, 0.6)'}
        letterSpacing="0.06em"
      >
        {b.labelText}
      </text>
      <text
        x={x + 11}
        y={y + 33}
        fontSize={14}
        fontWeight={800}
        fontFamily="JetBrains Mono, monospace"
        fill={readablePrimaryText}
      >
        {b.valText}
      </text>
      <g transform={`translate(${x + b.width - 19}, ${y + 22})`}>
        {b.isNeg ? (
          <path
            d="M1 1 L5 6 L9 1 M5 6 L5 -3"
            stroke="#ef4444"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        ) : (
          <path
            d="M1 5 L5 0 L9 5 M5 0 L5 9"
            stroke="#10b981"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        )}
      </g>
    </g>
  );

  // Subtle readable text fills for SVG axes
  const axisLineColor = isChartDark ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.22)';
  const gridLineColor = isChartDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)';
  const axisTextColor = isChartDark ? 'rgba(255,255,255,0.58)' : 'rgba(15,23,42,0.68)';
  const titleColor = isChartDark ? '#ffffff' : '#0f172a';
  const showValueLabels = Boolean(style.showValueLabels);

  // Tooltip safe positioning
  const tooltipStyle = useMemo<React.CSSProperties>(() => {
    if (!tooltip) return { display: 'none' };
    const placeLeft = tooltip.x > dimensions.width * 0.62;
    const placeAbove = tooltip.y > dimensions.height * 0.68;
    return {
      left: placeLeft ? undefined : Math.min(dimensions.width - 180, tooltip.x + 14),
      right: placeLeft ? Math.max(12, dimensions.width - tooltip.x + 14) : undefined,
      top: placeAbove ? undefined : Math.max(12, tooltip.y + 12),
      bottom: placeAbove ? Math.max(12, dimensions.height - tooltip.y + 12) : undefined,
    };
  }, [tooltip, dimensions.width, dimensions.height]);

  const aspectFrameStyle: React.CSSProperties = useMemo(() => {
    switch (aspectPreset) {
      case '16:9':
        return { aspectRatio: '16 / 9', width: '100%', maxWidth: 924 };
      case '4:3':
        return { aspectRatio: '4 / 3', width: '100%', maxWidth: 693 };
      case '1:1':
        return { aspectRatio: '1 / 1', width: '100%', maxWidth: 520 };
      case '2:1':
        return { aspectRatio: '2 / 1', width: '100%', maxWidth: 960 };
      case 'auto':
      default:
        return {};
    }
  }, [aspectPreset]);

  const isFixedAspect = aspectPreset !== 'auto';

  return (
    <div
      ref={containerRef}
      onMouseLeave={clearHover}
      className={`relative rounded-xl flex flex-col justify-between overflow-hidden transition-colors duration-300 ${
        isFixedAspect ? 'mx-auto shrink-0' : 'flex-grow w-full max-h-[540px] h-[360px] md:h-[440px]'
      } ${isChartDark ? 'grid-bg-dark text-[#dae2fd]' : 'grid-bg-light text-[#131b2e]'}`}
      style={{
        ...aspectFrameStyle,
        backgroundColor: style.transparentBackground && !isChartDark
          ? 'transparent'
          : style.chartBackground,
        backgroundImage: style.transparentBackground
          ? 'linear-gradient(45deg, rgba(148,163,184,0.12) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.12) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.12) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.12) 75%)'
          : undefined,
        backgroundSize: style.transparentBackground ? '16px 16px' : undefined,
        backgroundPosition: style.transparentBackground ? '0 0, 0 8px, 8px -8px, -8px 0' : undefined,
        borderColor: isChartDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.1)',
        borderWidth: 1,
      }}
    >
      {/* Main SVG Render Surface */}
      <svg
        id="svg-chart-container"
        viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
        className="w-full h-full overflow-hidden block"
        style={glowStyle}
      >
        <defs>
          {/* SVG Glow filter so PNG/JPG/SVG exports preserve glow faithfully */}
          <filter id="dg-neon-glow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="3.5" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Primary stroke gradient */}
          <linearGradient id="neon-stroke-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={activePalette.secondary} />
            <stop offset="100%" stopColor={style.primaryColor} />
          </linearGradient>

          {/* Per-series area gradients */}
          {effectiveSeries.map((s) => (
            <linearGradient key={`grad-${s.id}`} id={`area-grad-${s.id}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={s.color} stopOpacity={isChartDark ? '0.38' : '0.32'} />
              <stop offset="100%" stopColor={s.color} stopOpacity="0.02" />
            </linearGradient>
          ))}
        </defs>

        {/* Chart Title & Subtitle */}
        {hasTopTitle && (
          <text
            x={dimensions.width / 2}
            y={titleY}
            textAnchor="middle"
            fontSize={hasVisibleMetrics ? 16 : 18}
            fontWeight={700}
            fontFamily="Hanken Grotesk, system-ui"
            fill={titleColor}
          >
            {title}
          </text>
        )}
        {hasSubtitle && (
          <text
            x={dimensions.width / 2}
            y={subtitleY}
            textAnchor="middle"
            fontSize={11.5}
            fontWeight={500}
            fontFamily="Hanken Grotesk, system-ui"
            fill={isChartDark ? 'rgba(255,255,255,0.62)' : 'rgba(15,23,42,0.62)'}
          >
            {subtitle}
          </text>
        )}

        {/* Top Legend */}
        {isTopLegend && renderHorizontalLegend(legendTopStartY)}

        {/* Floating Insight Metric Badges (auto-sized, non-overlapping) */}
        {hasVisibleMetrics && (
          <g>
            {(() => {
              const gap = 8;
              let leftCursor = Math.max(16, isPie ? 24 : padding.left - 16);
              const leftElems = leftBadges.map((b) => {
                const x = leftCursor;
                leftCursor += b.width + gap;
                return renderMetricBadge(b, x, metricsTopY);
              });

              const centerTotalW =
                centerBadges.reduce((sum, b) => sum + b.width, 0) +
                Math.max(0, centerBadges.length - 1) * gap;
              let centerCursor = Math.max(16, (dimensions.width - centerTotalW) / 2);
              const centerElems = centerBadges.map((b) => {
                const x = centerCursor;
                centerCursor += b.width + gap;
                return renderMetricBadge(b, x, metricsTopY);
              });

              let rightCursor = dimensions.width - Math.max(16, isPie ? 24 : padding.right);
              const rightElems = rightBadges.map((b) => {
                const x = rightCursor - b.width;
                rightCursor -= b.width + gap;
                return renderMetricBadge(b, x, metricsTopY);
              });

              return (
                <>
                  {leftElems}
                  {centerElems}
                  {rightElems}
                </>
              );
            })()}
          </g>
        )}

        {/* Vertical / Horizontal Axes & Gridlines */}
        {!isPie && !isHorizontalBar && (
          <>
            {/* Vertical Grid Lines */}
            {drawVerticalGridLines &&
              dataPoints.map((_, i) => {
                const gx = getCategoryX(i);
                return (
                  <line
                    key={`v-grid-${i}`}
                    x1={gx}
                    y1={padding.top}
                    x2={gx}
                    y2={padding.top + contentHeight}
                    stroke={gridLineColor}
                    strokeWidth={1}
                    strokeDasharray="4 4"
                  />
                );
              })}

            {/* Horizontal Grid Lines & Y-Axis Numeric Ticks */}
            {numericScale.ticks.map((tickVal, i) => {
              const tickY = valueToY(tickVal);
              return (
                <g key={`y-tick-${i}`}>
                  {drawHorizontalGridLines && (
                    <line
                      x1={padding.left}
                      y1={tickY}
                      x2={padding.left + contentWidth}
                      y2={tickY}
                      stroke={gridLineColor}
                      strokeWidth={1}
                      strokeDasharray="4 4"
                    />
                  )}
                  <line
                    x1={padding.left - 5}
                    y1={tickY}
                    x2={padding.left}
                    y2={tickY}
                    stroke={axisLineColor}
                    strokeWidth={1.2}
                  />
                  <text
                    x={padding.left - 10}
                    y={tickY + 3.5}
                    textAnchor="end"
                    fontSize={10.5}
                    fontFamily="JetBrains Mono, monospace"
                    fill={axisTextColor}
                  >
                    {fmtVal(tickVal)}
                  </text>
                </g>
              );
            })}

            {/* X-Axis Category Ticks & Labels */}
            {dataPoints.map((dp, i) => {
              const tx = getCategoryX(i);
              const maxChars = Math.max(4, Math.floor((contentWidth / Math.max(dataPoints.length, 1)) / 6.2));
              const shortLabel =
                dp.label.length > maxChars && dataPoints.length > 5
                  ? `${dp.label.slice(0, maxChars - 1)}…`
                  : dp.label;
              return (
                <g key={`x-tick-${i}`}>
                  <line
                    x1={tx}
                    y1={padding.top + contentHeight}
                    x2={tx}
                    y2={padding.top + contentHeight + 5}
                    stroke={axisLineColor}
                    strokeWidth={1.2}
                  />
                  <text
                    x={tx}
                    y={padding.top + contentHeight + 19}
                    textAnchor="middle"
                    fontSize={10}
                    fontWeight={500}
                    fontFamily="Hanken Grotesk, system-ui"
                    fill={axisTextColor}
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}

            {/* Base X & Y Axis lines */}
            <line
              x1={padding.left}
              y1={padding.top + contentHeight}
              x2={padding.left + contentWidth}
              y2={padding.top + contentHeight}
              stroke={axisLineColor}
              strokeWidth={1.5}
            />
            <line
              x1={padding.left}
              y1={padding.top}
              x2={padding.left}
              y2={padding.top + contentHeight}
              stroke={axisLineColor}
              strokeWidth={1.5}
            />

            {/* Zero baseline highlight when chart has negative values */}
            {numericScale.min < 0 && numericScale.max > 0 && (
              <line
                x1={padding.left}
                y1={baselineY}
                x2={padding.left + contentWidth}
                y2={baselineY}
                stroke={isChartDark ? 'rgba(255,255,255,0.35)' : 'rgba(15,23,42,0.35)'}
                strokeWidth={1.2}
              />
            )}

            {/* Axis Titles */}
            {yAxisLabel && (
              <text
                transform={`rotate(-90 ${padding.left - 48} ${padding.top + contentHeight / 2})`}
                x={padding.left - 48}
                y={padding.top + contentHeight / 2}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={700}
                fontFamily="Hanken Grotesk, system-ui"
                fill={axisTextColor}
                letterSpacing="0.09em"
              >
                {yAxisLabel.toUpperCase()}
              </text>
            )}
            {xAxisLabel && (
              <text
                x={padding.left + contentWidth / 2}
                y={padding.top + contentHeight + 42}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={700}
                fontFamily="Hanken Grotesk, system-ui"
                fill={axisTextColor}
                letterSpacing="0.09em"
              >
                {xAxisLabel.toUpperCase()}
              </text>
            )}
          </>
        )}

        {/* Horizontal Bar Dedicated Axes (Numeric X-Axis, Category Y-Axis) */}
        {isHorizontalBar && (
          <>
            {/* Vertical grid lines & numeric X-axis ticks */}
            {numericScale.ticks.map((tickVal, i) => {
              const tickX = valueToX(tickVal);
              return (
                <g key={`hx-tick-${i}`}>
                  {drawVerticalGridLines && (
                    <line
                      x1={tickX}
                      y1={padding.top}
                      x2={tickX}
                      y2={padding.top + contentHeight}
                      stroke={gridLineColor}
                      strokeWidth={1}
                      strokeDasharray="4 4"
                    />
                  )}
                  <line
                    x1={tickX}
                    y1={padding.top + contentHeight}
                    x2={tickX}
                    y2={padding.top + contentHeight + 5}
                    stroke={axisLineColor}
                    strokeWidth={1.2}
                  />
                  <text
                    x={tickX}
                    y={padding.top + contentHeight + 19}
                    textAnchor="middle"
                    fontSize={10}
                    fontFamily="JetBrains Mono, monospace"
                    fill={axisTextColor}
                  >
                    {fmtVal(tickVal)}
                  </text>
                </g>
              );
            })}

            {/* Horizontal subtle row grid lines & Y-axis category labels */}
            {dataPoints.map((dp, i) => {
              const rowY = getCategoryY(i);
              return (
                <g key={`hy-tick-${i}`}>
                  {drawHorizontalGridLines && (
                    <line
                      x1={padding.left}
                      y1={rowY}
                      x2={padding.left + contentWidth}
                      y2={rowY}
                      stroke={gridLineColor}
                      strokeWidth={1}
                      strokeDasharray="3 4"
                    />
                  )}
                  <line
                    x1={padding.left - 5}
                    y1={rowY}
                    x2={padding.left}
                    y2={rowY}
                    stroke={axisLineColor}
                    strokeWidth={1.2}
                  />
                  <text
                    x={padding.left - 10}
                    y={rowY + 3.5}
                    textAnchor="end"
                    fontSize={10.5}
                    fontWeight={600}
                    fontFamily="Hanken Grotesk, system-ui"
                    fill={axisTextColor}
                  >
                    {dp.label.length > 18 ? `${dp.label.slice(0, 17)}…` : dp.label}
                  </text>
                </g>
              );
            })}

            {/* Axes Lines */}
            <line
              x1={padding.left}
              y1={padding.top}
              x2={padding.left}
              y2={padding.top + contentHeight}
              stroke={axisLineColor}
              strokeWidth={1.5}
            />
            <line
              x1={padding.left}
              y1={padding.top + contentHeight}
              x2={padding.left + contentWidth}
              y2={padding.top + contentHeight}
              stroke={axisLineColor}
              strokeWidth={1.5}
            />

            {/* Axis Titles */}
            {xAxisLabel && (
              <text
                x={padding.left + contentWidth / 2}
                y={padding.top + contentHeight + 42}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={700}
                fontFamily="Hanken Grotesk, system-ui"
                fill={axisTextColor}
                letterSpacing="0.09em"
              >
                {xAxisLabel.toUpperCase()}
              </text>
            )}
            {yAxisLabel && (
              <text
                transform={`rotate(-90 ${padding.left - dynamicHBarLeft + 8} ${padding.top + contentHeight / 2})`}
                x={padding.left - dynamicHBarLeft + 8}
                y={padding.top + contentHeight / 2}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={700}
                fontFamily="Hanken Grotesk, system-ui"
                fill={axisTextColor}
                letterSpacing="0.09em"
              >
                {yAxisLabel.toUpperCase()}
              </text>
            )}
          </>
        )}

        {/* Interactive Hover Crosshair (stripped on export) */}
        {!isPie && hoveredIndex !== null && dataPoints[hoveredIndex] && (
          <g data-export-ignore="true" pointerEvents="none">
            {isHorizontalBar ? (
              <rect
                x={padding.left}
                y={getCategoryY(hoveredIndex) - contentHeight / Math.max(dataPoints.length, 1) / 2}
                width={contentWidth}
                height={contentHeight / Math.max(dataPoints.length, 1)}
                fill={isChartDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)'}
              />
            ) : isVerticalBar ? (
              <rect
                x={padding.left + (hoveredIndex * contentWidth) / Math.max(dataPoints.length, 1)}
                y={padding.top}
                width={contentWidth / Math.max(dataPoints.length, 1)}
                height={contentHeight}
                fill={isChartDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)'}
              />
            ) : (
              <line
                x1={getCategoryX(hoveredIndex)}
                y1={padding.top}
                x2={getCategoryX(hoveredIndex)}
                y2={padding.top + contentHeight}
                stroke={isChartDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.28)'}
                strokeWidth={1}
                strokeDasharray="3 3"
              />
            )}
          </g>
        )}

        {/* ==================== 1) LINE GRAPH CATEGORY ==================== */}
        {chartCategory === 'line' && dataPoints.length > 0 && (
          <>
            {/* Compound Line shaded band between Series 1 and Series 2 (real data) */}
            {chartSubtype === 'compound-line' && seriesCoords.length >= 2 && (
              <path
                d={generateBandPath(
                  seriesCoords[0].points,
                  seriesCoords[1].points,
                  smoothLines
                )}
                fill={style.primaryColor}
                fillOpacity={isChartDark ? 0.11 : 0.13}
              />
            )}

            {/* Render each active series path */}
            {seriesCoords
              .slice()
              .reverse()
              .map(({ series: s, points }, revIdx) => {
                const isPrimary = s.id === effectiveSeries[0].id;
                const useSmooth = chartSubtype === 'curved-line' ? true : smoothLines;
                const d =
                  chartSubtype === 'stepped-line'
                    ? generateSteppedLinePath(points)
                    : useSmooth
                    ? generateSmoothLinePath(points)
                    : generateLinePath(points);

                const dashArray =
                  chartSubtype === 'dashed-line'
                    ? '7 5'
                    : chartSubtype === 'multiple-line' && !isPrimary && revIdx === 0
                    ? undefined
                    : undefined;

                return (
                  <g key={`line-series-${s.id}`}>
                    <path
                      d={d}
                      fill="none"
                      stroke={isPrimary ? 'url(#neon-stroke-gradient)' : s.color}
                      strokeWidth={isPrimary ? 3 : 2.3}
                      strokeDasharray={dashArray}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      filter={style.neonGlow && isPrimary && isChartDark ? 'url(#dg-neon-glow)' : undefined}
                      opacity={isPrimary ? 1 : 0.9}
                    />
                    {points.map((pt, i) => {
                      const isHovered = hoveredIndex === i;
                      const labelColor = getReadableAccentColor(s.color, isChartDark);
                      return (
                        <g key={`pt-${s.id}-${i}`}>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isHovered ? 11 : 7}
                            fill={s.color}
                            opacity={isHovered ? 0.32 : 0.18}
                          />
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isHovered ? 5.5 : 4}
                            fill={isChartDark ? '#0f172a' : '#ffffff'}
                            stroke={s.color}
                            strokeWidth={2}
                          />
                          {showValueLabels && (
                            <text
                              x={pt.x}
                              y={Math.max(padding.top + 8, pt.y - 10)}
                              textAnchor="middle"
                              fontSize={9.5}
                              fontWeight={700}
                              fontFamily="JetBrains Mono, monospace"
                              fill={labelColor}
                            >
                              {fmtVal(pt.value)}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </g>
                );
              })}
          </>
        )}

        {/* ==================== 2) AREA GRAPH CATEGORY ==================== */}
        {chartCategory === 'area' && dataPoints.length > 0 && (
          <>
            {isStackedArea || isStreamArea ? (
              stackedAreaLayers.map((layer) => {
                const bandD = generateBandPath(layer.topCoords, layer.bottomCoords, smoothLines);
                const topEdgeD = smoothLines
                  ? generateSmoothLinePath(layer.topCoords)
                  : generateLinePath(layer.topCoords);
                return (
                  <g key={`stack-layer-${layer.series.id}`}>
                    <path d={bandD} fill={`url(#area-grad-${layer.series.id})`} />
                    <path
                      d={topEdgeD}
                      fill="none"
                      stroke={layer.series.color}
                      strokeWidth={2.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      filter={style.neonGlow && isChartDark ? 'url(#dg-neon-glow)' : undefined}
                    />
                    {showValueLabels &&
                      layer.topCoords.map((pt, i) => {
                        const rawVal = getPointValue(
                          dataPoints[i],
                          layer.series.id,
                          layer.series.id === effectiveSeries[0].id
                        );
                        return (
                          <text
                            key={`st-lbl-${layer.series.id}-${i}`}
                            x={pt.x}
                            y={pt.y - 6}
                            textAnchor="middle"
                            fontSize={9}
                            fontWeight={700}
                            fontFamily="JetBrains Mono, monospace"
                            fill={getReadableAccentColor(layer.series.color, isChartDark)}
                          >
                            {fmtVal(rawVal)}
                          </text>
                        );
                      })}
                  </g>
                );
              })
            ) : (
              seriesCoords
                .slice()
                .reverse()
                .map(({ series: s, points }) => {
                  const isPrimary = s.id === effectiveSeries[0].id;
                  const useSmooth = chartSubtype === 'spline-area' ? true : smoothLines;
                  const baselinePts = points.map((pt) => ({ x: pt.x, y: baselineY }));
                  const areaD = generateBandPath(points, baselinePts, useSmooth);
                  const lineD = useSmooth ? generateSmoothLinePath(points) : generateLinePath(points);

                  return (
                    <g key={`area-series-${s.id}`}>
                      <path
                        d={areaD}
                        fill={`url(#area-grad-${s.id})`}
                        opacity={chartSubtype === 'overlapping-area' ? 0.78 : 1}
                      />
                      <path
                        d={lineD}
                        fill="none"
                        stroke={isPrimary ? 'url(#neon-stroke-gradient)' : s.color}
                        strokeWidth={isPrimary ? 2.8 : 2.2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        filter={style.neonGlow && isPrimary && isChartDark ? 'url(#dg-neon-glow)' : undefined}
                      />
                      {points.map((pt, i) => {
                        const isHovered = hoveredIndex === i;
                        return (
                          <g key={`apt-${s.id}-${i}`}>
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={isHovered ? 10 : 6}
                              fill={s.color}
                              opacity={isHovered ? 0.34 : 0.16}
                            />
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={isHovered ? 5 : 3.6}
                              fill={isChartDark ? '#0f172a' : '#ffffff'}
                              stroke={s.color}
                              strokeWidth={2}
                            />
                            {showValueLabels && (
                              <text
                                x={pt.x}
                                y={Math.max(padding.top + 8, pt.y - 9)}
                                textAnchor="middle"
                                fontSize={9.5}
                                fontWeight={700}
                                fontFamily="JetBrains Mono, monospace"
                                fill={getReadableAccentColor(s.color, isChartDark)}
                              >
                                {fmtVal(pt.value)}
                              </text>
                            )}
                          </g>
                        );
                      })}
                    </g>
                  );
                })
            )}
          </>
        )}

        {/* ==================== 3) BAR GRAPH CATEGORY ==================== */}
        {chartCategory === 'bar' && dataPoints.length > 0 && (
          <>
            {/* Horizontal Bar */}
            {isHorizontalBar &&
              dataPoints.map((dp, i) => {
                const val = getPointValue(dp, effectiveSeries[0].id, true);
                const rowY = getCategoryY(i);
                const bucketH = contentHeight / dataPoints.length;
                const barH = Math.min(28, Math.max(10, bucketH * 0.56));
                const endX = valueToX(val);
                const startX = Math.min(baselineX, endX);
                const widthVal = Math.max(2, Math.abs(endX - baselineX));
                const isHovered = hoveredIndex === i;

                return (
                  <g key={`hbar-${dp.id}`}>
                    <rect
                      x={startX}
                      y={rowY - barH / 2}
                      width={widthVal}
                      height={barH}
                      rx={4}
                      fill="url(#neon-stroke-gradient)"
                      opacity={isHovered ? 1 : 0.9}
                    />
                    {showValueLabels && (
                      <text
                        x={val >= 0 ? endX + 8 : startX - 8}
                        y={rowY + 3.5}
                        textAnchor={val >= 0 ? 'start' : 'end'}
                        fontSize={10}
                        fontWeight={700}
                        fontFamily="JetBrains Mono, monospace"
                        fill={readablePrimaryText}
                      >
                        {fmtVal(val)}
                      </text>
                    )}
                  </g>
                );
              })}

            {/* Stacked Bar (real cumulative sum across all active series) */}
            {isStackedBar &&
              dataPoints.map((dp, i) => {
                const bucketW = contentWidth / dataPoints.length;
                const barW = Math.min(54, Math.max(14, bucketW * 0.56));
                const barX = getCategoryX(i) - barW / 2;
                let cumulative = 0;

                return (
                  <g key={`sbar-${dp.id}`}>
                    {activeSeries.map((s, sIdx) => {
                      const val = Math.max(0, getPointValue(dp, s.id, sIdx === 0));
                      const yBottom = valueToY(cumulative);
                      cumulative += val;
                      const yTop = valueToY(cumulative);
                      const segH = Math.max(0, yBottom - yTop);
                      if (segH < 0.5) return null;

                      return (
                        <g key={`sbar-${dp.id}-${s.id}`}>
                          <rect
                            x={barX}
                            y={yTop}
                            width={barW}
                            height={Math.max(1.5, segH)}
                            rx={sIdx === activeSeries.length - 1 ? 3 : 1}
                            fill={s.color}
                            opacity={hoveredIndex === i ? 1 : 0.9}
                            stroke={style.chartBackground}
                            strokeWidth={0.8}
                          />
                          {showValueLabels && segH >= 15 && (
                            <text
                              x={barX + barW / 2}
                              y={yTop + segH / 2 + 3.5}
                              textAnchor="middle"
                              fontSize={9}
                              fontWeight={700}
                              fontFamily="JetBrains Mono, monospace"
                              fill={isDarkHex(s.color) ? '#ffffff' : '#0f172a'}
                            >
                              {fmtVal(val)}
                            </text>
                          )}
                        </g>
                      );
                    })}
                    {showValueLabels && (
                      <text
                        x={barX + barW / 2}
                        y={valueToY(cumulative) - 6}
                        textAnchor="middle"
                        fontSize={9.5}
                        fontWeight={700}
                        fontFamily="JetBrains Mono, monospace"
                        fill={axisTextColor}
                      >
                        {fmtVal(cumulative)}
                      </text>
                    )}
                  </g>
                );
              })}

            {/* Grouped Bar (side-by-side real series) */}
            {chartSubtype === 'grouped-bar' &&
              dataPoints.map((dp, i) => {
                const bucketW = contentWidth / dataPoints.length;
                const groupW = Math.min(82, Math.max(18, bucketW * 0.68));
                const gap = activeSeries.length > 1 ? 3 : 0;
                const subBarW = Math.max(
                  6,
                  (groupW - gap * (activeSeries.length - 1)) / activeSeries.length
                );
                const startX = getCategoryX(i) - groupW / 2;

                return (
                  <g key={`gbar-${dp.id}`}>
                    {activeSeries.map((s, sIdx) => {
                      const val = getPointValue(dp, s.id, sIdx === 0);
                      const barY = valueToY(val);
                      const topY = Math.min(barY, baselineY);
                      const h = Math.max(2, Math.abs(baselineY - barY));
                      const bx = startX + sIdx * (subBarW + gap);
                      return (
                        <g key={`gbar-${dp.id}-${s.id}`}>
                          <rect
                            x={bx}
                            y={topY}
                            width={subBarW}
                            height={h}
                            rx={3}
                            fill={s.color}
                            opacity={hoveredIndex === i ? 1 : 0.9}
                          />
                          {showValueLabels && (
                            <text
                              x={bx + subBarW / 2}
                              y={val >= 0 ? topY - 5 : topY + h + 11}
                              textAnchor="middle"
                              fontSize={8.5}
                              fontWeight={700}
                              fontFamily="JetBrains Mono, monospace"
                              fill={getReadableAccentColor(s.color, isChartDark)}
                            >
                              {fmtVal(val)}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </g>
                );
              })}

            {/* Floating / Range Bar */}
            {isFloatingBar &&
              dataPoints.map((dp, i) => {
                const bucketW = contentWidth / dataPoints.length;
                const barW = Math.min(54, Math.max(14, bucketW * 0.56));
                const barX = getCategoryX(i) - barW / 2;

                const v1 = getPointValue(dp, effectiveSeries[0].id, true);
                const hasSecond = activeSeries.length >= 2;
                const v2 = hasSecond
                  ? getPointValue(dp, activeSeries[1].id, false)
                  : v1 * 0.25;
                const low = Math.min(v1, v2);
                const high = Math.max(v1, v2);
                const yTop = valueToY(high);
                const yBottom = valueToY(low);
                const h = Math.max(6, yBottom - yTop);

                return (
                  <g key={`fbar-${dp.id}`}>
                    <rect
                      x={barX}
                      y={yTop}
                      width={barW}
                      height={h}
                      rx={4}
                      fill="url(#neon-stroke-gradient)"
                      opacity={hoveredIndex === i ? 1 : 0.9}
                    />
                    {showValueLabels && (
                      <>
                        <text
                          x={barX + barW / 2}
                          y={yTop - 5}
                          textAnchor="middle"
                          fontSize={8.5}
                          fontWeight={700}
                          fontFamily="JetBrains Mono, monospace"
                          fill={readablePrimaryText}
                        >
                          {fmtVal(high)}
                        </text>
                        <text
                          x={barX + barW / 2}
                          y={yBottom + 11}
                          textAnchor="middle"
                          fontSize={8.5}
                          fontWeight={600}
                          fontFamily="JetBrains Mono, monospace"
                          fill={axisTextColor}
                        >
                          {fmtVal(low)}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}

            {/* Standard Vertical Bar */}
            {chartSubtype === 'vertical-bar' &&
              dataPoints.map((dp, i) => {
                const bucketW = contentWidth / dataPoints.length;
                const barW = Math.min(58, Math.max(14, bucketW * 0.56));
                const barX = getCategoryX(i) - barW / 2;
                const val = getPointValue(dp, effectiveSeries[0].id, true);
                const barY = valueToY(val);
                const topY = Math.min(barY, baselineY);
                const h = Math.max(2, Math.abs(baselineY - barY));

                return (
                  <g key={`vbar-${dp.id}`}>
                    <rect
                      x={barX}
                      y={topY}
                      width={barW}
                      height={h}
                      rx={4}
                      fill="url(#neon-stroke-gradient)"
                      opacity={hoveredIndex === i ? 1 : 0.92}
                    />
                    {showValueLabels && (
                      <text
                        x={barX + barW / 2}
                        y={val >= 0 ? topY - 6 : topY + h + 12}
                        textAnchor="middle"
                        fontSize={9.5}
                        fontWeight={700}
                        fontFamily="JetBrains Mono, monospace"
                        fill={readablePrimaryText}
                      >
                        {fmtVal(val)}
                      </text>
                    )}
                  </g>
                );
              })}
          </>
        )}

        {/* ==================== 4) PIE / DOUGHNUT CATEGORY ==================== */}
        {isPie && dataPoints.length > 0 && (() => {
          const total =
            dataPoints.reduce(
              (sum, dp) => sum + Math.max(0, getPointValue(dp, effectiveSeries[0].id, true)),
              0
            ) || 1;
          const isDoughnut = chartSubtype === 'doughnut';
          const isExploded = chartSubtype === 'exploded-pie';
          const isNested = chartSubtype === 'nested-pie';
          const is3D = chartSubtype === '3d-pie';
          const innerRad = pieRadius * 0.56;

          const buildSlices = (targetSeries: DataSeries, isPrimary: boolean) => {
            const sumVal =
              dataPoints.reduce(
                (acc, dp) => acc + Math.max(0, getPointValue(dp, targetSeries.id, isPrimary)),
                0
              ) || 1;
            let cursor = 0;
            return dataPoints.map((dp, i) => {
              const val = Math.max(0, getPointValue(dp, targetSeries.id, isPrimary));
              const angle = (val / sumVal) * 360;
              const startAngle = cursor;
              const endAngle = cursor + angle;
              cursor += angle;
              return { dp, val, pct: (val / sumVal) * 100, startAngle, endAngle, angle, index: i };
            });
          };

          const outerSlices = buildSlices(effectiveSeries[0], true);
          const innerSeries = effectiveSeries[1] || effectiveSeries[0];
          const innerSlices = isNested
            ? buildSlices(innerSeries, innerSeries.id === effectiveSeries[0].id)
            : [];

          return (
            <>
              {/* 3D Shadow Extrusion */}
              {is3D &&
                outerSlices.map((sl) => {
                  const midAngle = sl.startAngle + sl.angle / 2;
                  const rad = ((midAngle - 90) * Math.PI) / 180;
                  const cx = pieCenterX + (isExploded ? Math.cos(rad) * 8 : 0);
                  const cy = pieCenterY + (isExploded ? Math.sin(rad) * 8 : 0) + 12;
                  return (
                    <path
                      key={`pie3d-${sl.dp.id}`}
                      d={getPieSlicePath(cx, cy, pieRadius, sl.startAngle, sl.endAngle)}
                      fill={isChartDark ? 'rgba(0,0,0,0.55)' : 'rgba(15,23,42,0.22)'}
                    />
                  );
                })}

              {/* Main / Outer Ring */}
              {outerSlices.map((sl) => {
                const midAngle = sl.startAngle + sl.angle / 2;
                const rad = ((midAngle - 90) * Math.PI) / 180;
                const explode = isExploded ? 9 : hoveredIndex === sl.index ? 5 : 0;
                const cx = pieCenterX + Math.cos(rad) * explode;
                const cy = pieCenterY + Math.sin(rad) * explode;
                const color = pieColors[sl.index % pieColors.length];
                const d = isNested
                  ? getAnnulusSlicePath(cx, cy, pieRadius * 0.62, pieRadius, sl.startAngle, sl.endAngle)
                  : getPieSlicePath(cx, cy, pieRadius, sl.startAngle, sl.endAngle);
                const labelRadius = isNested ? pieRadius * 0.81 : isDoughnut ? pieRadius * 0.78 : pieRadius * 0.65;
                const pt = polarToCartesian(cx, cy, labelRadius, midAngle);
                const badgeText = showValueLabels
                  ? `${fmtVal(sl.val)} (${Math.round(sl.pct)}%)`
                  : `${Math.round(sl.pct)}%`;
                const pillW = Math.max(36, badgeText.length * 6.1 + 12);

                return (
                  <g
                    key={`pie-${sl.dp.id}`}
                    className="cursor-pointer"
                    onMouseMove={(e) => handlePointHover(sl.index, e.clientX, e.clientY, true)}
                    onMouseEnter={(e) => handlePointHover(sl.index, e.clientX, e.clientY, true)}
                  >
                    <path
                      d={d}
                      fill={color}
                      stroke={isChartDark ? '#0f172a' : '#ffffff'}
                      strokeWidth={1.6}
                      opacity={hoveredIndex === null || hoveredIndex === sl.index ? 0.94 : 0.68}
                    />
                    {sl.angle > 18 && (
                      <g pointerEvents="none">
                        <rect
                          x={pt.x - pillW / 2}
                          y={pt.y - 8.5}
                          width={pillW}
                          height={17}
                          rx={5}
                          fill={isChartDark ? 'rgba(15, 23, 42, 0.82)' : 'rgba(255, 255, 255, 0.92)'}
                          stroke={color}
                          strokeWidth={1}
                        />
                        <text
                          x={pt.x}
                          y={pt.y + 3.2}
                          textAnchor="middle"
                          fontSize={8.5}
                          fontWeight={800}
                          fontFamily="JetBrains Mono, monospace"
                          fill={isChartDark ? '#ffffff' : '#0f172a'}
                        >
                          {badgeText}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Inner Ring for Nested Pie */}
              {isNested &&
                innerSlices.map((sl) => (
                  <path
                    key={`inner-${sl.dp.id}`}
                    d={getPieSlicePath(pieCenterX, pieCenterY, pieRadius * 0.54, sl.startAngle, sl.endAngle)}
                    fill={pieColors[(sl.index + 1) % pieColors.length]}
                    stroke={isChartDark ? '#0f172a' : '#ffffff'}
                    strokeWidth={1.5}
                    opacity={0.78}
                    className="cursor-pointer"
                    onMouseMove={(e) => handlePointHover(sl.index, e.clientX, e.clientY, true)}
                  />
                ))}

              {/* Doughnut Cutout */}
              {isDoughnut && (
                <g pointerEvents="none">
                  <circle
                    cx={pieCenterX}
                    cy={pieCenterY}
                    r={innerRad}
                    fill={style.chartBackground}
                    stroke={axisLineColor}
                    strokeWidth={1}
                  />
                  <text
                    x={pieCenterX}
                    y={pieCenterY - 5}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontWeight={700}
                    fontFamily="Hanken Grotesk, system-ui"
                    fill={axisTextColor}
                    letterSpacing="0.08em"
                  >
                    TOTAL
                  </text>
                  <text
                    x={pieCenterX}
                    y={pieCenterY + 15}
                    textAnchor="middle"
                    fontSize={18}
                    fontWeight={800}
                    fontFamily="JetBrains Mono, monospace"
                    fill={readablePrimaryText}
                  >
                    {fmtVal(total)}
                  </text>
                </g>
              )}
            </>
          );
        })()}

        {/* Invisible hover hit-zones for crisp crosshair & tooltips (stripped on export) */}
        {!isPie && dataPoints.length > 0 && (
          <g data-export-ignore="true">
            {dataPoints.map((dp, i) => {
              if (isHorizontalBar) {
                const bh = contentHeight / dataPoints.length;
                return (
                  <rect
                    key={`hit-${dp.id}`}
                    x={padding.left}
                    y={padding.top + i * bh}
                    width={contentWidth}
                    height={bh}
                    fill="transparent"
                    className="cursor-crosshair"
                    onMouseMove={(e) => handlePointHover(i, e.clientX, e.clientY)}
                    onMouseEnter={(e) => handlePointHover(i, e.clientX, e.clientY)}
                  />
                );
              }
              const bw = contentWidth / dataPoints.length;
              const hx = isVerticalBar
                ? padding.left + i * bw
                : i === 0
                ? padding.left
                : (getCategoryX(i - 1) + getCategoryX(i)) / 2;
              const hw = isVerticalBar
                ? bw
                : i === 0
                ? dataPoints.length > 1
                  ? (getCategoryX(1) - getCategoryX(0)) / 2
                  : contentWidth
                : i === dataPoints.length - 1
                ? (getCategoryX(i) - getCategoryX(i - 1)) / 2
                : (getCategoryX(i + 1) - getCategoryX(i - 1)) / 2;

              return (
                <rect
                  key={`hit-${dp.id}`}
                  x={hx}
                  y={padding.top}
                  width={Math.max(8, hw)}
                  height={contentHeight}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseMove={(e) => handlePointHover(i, e.clientX, e.clientY)}
                  onMouseEnter={(e) => handlePointHover(i, e.clientX, e.clientY)}
                />
              );
            })}
          </g>
        )}

        {/* Reference Lines (Average, Median, Trendline, Custom) */}
        {!isPie && activeReferenceLines.length > 0 && dataPoints.length > 0 && (() => {
          const primaryValues = dataPoints.map((dp) =>
            getPointValue(dp, effectiveSeries[0].id, true)
          );
          const avgVal = primaryValues.reduce((a, b) => a + b, 0) / primaryValues.length;
          const sortedVals = [...primaryValues].sort((a, b) => a - b);
          const midIdx = Math.floor(sortedVals.length / 2);
          const medVal =
            sortedVals.length % 2 === 0
              ? (sortedVals[midIdx - 1] + sortedVals[midIdx]) / 2
              : sortedVals[midIdx];

          return (
            <g pointerEvents="none">
              {activeReferenceLines.map((ref, refIdx) => {
                const lineColor = getReadableAccentColor(ref.color || '#f59e0b', isChartDark);

                if (ref.type === 'trendline') {
                  if (isHorizontalBar || dataPoints.length < 2) return null;
                  const n = primaryValues.length;
                  const sumX = (n * (n - 1)) / 2;
                  const sumY = primaryValues.reduce((a, b) => a + b, 0);
                  const sumXY = primaryValues.reduce((sum, v, i) => sum + i * v, 0);
                  const sumX2 = primaryValues.reduce((sum, _, i) => sum + i * i, 0);
                  const denom = n * sumX2 - sumX * sumX;
                  if (denom === 0) return null;
                  const slope = (n * sumXY - sumX * sumY) / denom;
                  const intercept = (sumY - slope * sumX) / n;
                  const x1 = getCategoryX(0);
                  const y1 = Math.max(padding.top, Math.min(padding.top + contentHeight, valueToY(intercept)));
                  const x2 = getCategoryX(n - 1);
                  const y2 = Math.max(
                    padding.top,
                    Math.min(padding.top + contentHeight, valueToY(slope * (n - 1) + intercept))
                  );
                  const labelText = (ref.label || 'Trend').trim();
                  const pillW = Math.max(44, labelText.length * 6 + 14);
                  const pillX = Math.max(padding.left + 2, x2 - pillW);
                  const pillY = Math.max(padding.top + 2, Math.min(padding.top + contentHeight - 18, y2 - 18));

                  return (
                    <g key={`ref-${ref.id}`}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={lineColor}
                        strokeWidth={1.8}
                        strokeDasharray="6 4"
                        opacity={0.92}
                      />
                      <rect
                        x={pillX}
                        y={pillY}
                        width={pillW}
                        height={15}
                        rx={4}
                        fill={isChartDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.94)'}
                        stroke={lineColor}
                        strokeWidth={1}
                      />
                      <text
                        x={pillX + pillW / 2}
                        y={pillY + 10.5}
                        textAnchor="middle"
                        fontSize={8.5}
                        fontWeight={700}
                        fontFamily="JetBrains Mono, monospace"
                        fill={lineColor}
                      >
                        {labelText}
                      </text>
                    </g>
                  );
                }

                const targetVal =
                  ref.type === 'average'
                    ? avgVal
                    : ref.type === 'median'
                    ? medVal
                    : ref.value;
                if (!Number.isFinite(targetVal)) return null;

                const labelText = `${(ref.label || ref.type).trim()}: ${fmtVal(targetVal)}`;
                const pillW = Math.max(58, labelText.length * 5.8 + 14);

                if (isHorizontalBar) {
                  const rx = valueToX(targetVal);
                  if (rx < padding.left - 2 || rx > padding.left + contentWidth + 2) return null;
                  const pillX = Math.max(
                    padding.left + 2,
                    Math.min(padding.left + contentWidth - pillW - 2, rx - pillW / 2)
                  );
                  const pillY = padding.top + 4 + (refIdx % 2) * 18;
                  return (
                    <g key={`ref-${ref.id}`}>
                      <line
                        x1={rx}
                        y1={padding.top}
                        x2={rx}
                        y2={padding.top + contentHeight}
                        stroke={lineColor}
                        strokeWidth={1.6}
                        strokeDasharray="5 4"
                        opacity={0.9}
                      />
                      <rect
                        x={pillX}
                        y={pillY}
                        width={pillW}
                        height={15}
                        rx={4}
                        fill={isChartDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.94)'}
                        stroke={lineColor}
                        strokeWidth={1}
                      />
                      <text
                        x={pillX + pillW / 2}
                        y={pillY + 10.5}
                        textAnchor="middle"
                        fontSize={8.5}
                        fontWeight={700}
                        fontFamily="JetBrains Mono, monospace"
                        fill={lineColor}
                      >
                        {labelText}
                      </text>
                    </g>
                  );
                }

                const ry = valueToY(targetVal);
                if (ry < padding.top - 2 || ry > padding.top + contentHeight + 2) return null;
                const pillX = Math.max(padding.left + 4, padding.left + contentWidth - pillW - 4);
                const pillY = Math.max(
                  padding.top + 2,
                  Math.min(padding.top + contentHeight - 17, ry - 17)
                );

                return (
                  <g key={`ref-${ref.id}`}>
                    <line
                      x1={padding.left}
                      y1={ry}
                      x2={padding.left + contentWidth}
                      y2={ry}
                      stroke={lineColor}
                      strokeWidth={1.6}
                      strokeDasharray="5 4"
                      opacity={0.9}
                    />
                    <rect
                      x={pillX}
                      y={pillY}
                      width={pillW}
                      height={15}
                      rx={4}
                      fill={isChartDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.94)'}
                      stroke={lineColor}
                      strokeWidth={1}
                    />
                    <text
                      x={pillX + pillW / 2}
                      y={pillY + 10.5}
                      textAnchor="middle"
                      fontSize={8.5}
                      fontWeight={700}
                      fontFamily="JetBrains Mono, monospace"
                      fill={lineColor}
                    >
                      {labelText}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })()}

        {/* Bottom / Left / Right Legends */}
        {isBottomLegend &&
          renderHorizontalLegend(dimensions.height - 24 - bottomLegendRows * 26)}
        {isLeftLegend && renderVerticalLegend('left')}
        {isRightLegend && renderVerticalLegend('right')}

        {/* Source Caption bottom-left inside SVG for exports */}
        {hasSource && (
          <text
            x={14}
            y={dimensions.height - 10}
            textAnchor="start"
            fontSize={8.5}
            fontWeight={500}
            fontFamily="Hanken Grotesk, system-ui"
            fill={isChartDark ? 'rgba(255, 255, 255, 0.42)' : 'rgba(15, 23, 42, 0.48)'}
            letterSpacing="0.02em"
            className="pointer-events-none select-none"
          >
            {sourceText}
          </text>
        )}

        {/* Subtle Watermark inside SVG for exports */}
        <text
          x={dimensions.width - 14}
          y={dimensions.height - 10}
          textAnchor="end"
          fontSize={8.5}
          fontWeight={500}
          fontFamily="Hanken Grotesk, system-ui"
          fill={isChartDark ? 'rgba(255, 255, 255, 0.28)' : 'rgba(15, 23, 42, 0.32)'}
          letterSpacing="0.05em"
          className="pointer-events-none select-none"
        >
          created with Dataglyph
        </text>
      </svg>

      {/* Interactive HTML Hover Tooltip (never exported into images) */}
      {tooltip && (
        <div
          className={`pointer-events-none absolute z-30 min-w-[148px] rounded-xl border px-3 py-2 shadow-2xl backdrop-blur-md transition-opacity duration-100 ${
            isChartDark
              ? 'bg-slate-950/90 border-white/15 text-slate-100'
              : 'bg-white/95 border-slate-200 text-slate-900'
          }`}
          style={tooltipStyle}
        >
          <div
            className={`text-[10px] font-bold uppercase tracking-wider mb-1.5 pb-1 border-b ${
              isChartDark ? 'text-slate-400 border-white/10' : 'text-slate-500 border-slate-200'
            }`}
          >
            {tooltip.title}
          </div>
          <div className="space-y-1">
            {tooltip.rows.map((row, idx) => (
              <div key={`${row.name}-${idx}`} className="flex items-center justify-between gap-4 text-[11px]">
                <span className="flex items-center gap-1.5 font-medium truncate max-w-[120px]">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: row.color }}
                  />
                  {row.name}
                </span>
                <span
                  className="font-mono font-bold shrink-0"
                  style={{ color: getReadableAccentColor(row.color, isChartDark) }}
                >
                  {row.valueText}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function getNormalizedPosition(pos: string): 'left' | 'right' | 'center' {
  const p = pos.toLowerCase();
  if (p.includes('left')) return 'left';
  if (p.includes('right')) return 'right';
  return 'center';
}

function polarToCartesian(centerX: number, centerY: number, radius: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY + radius * Math.sin(angleInRadians),
  };
}

function getPieSlicePath(x: number, y: number, radius: number, startAngle: number, endAngle: number): string {
  if (endAngle - startAngle >= 360) {
    endAngle = startAngle + 359.99;
  }
  const start = polarToCartesian(x, y, radius, endAngle);
  const end = polarToCartesian(x, y, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M', x, y,
    'L', start.x, start.y,
    'A', radius, radius, 0, largeArcFlag, 0, end.x, end.y,
    'Z',
  ].join(' ');
}

function getAnnulusSlicePath(
  x: number,
  y: number,
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number
): string {
  if (endAngle - startAngle >= 360) {
    endAngle = startAngle + 359.99;
  }
  const startOuter = polarToCartesian(x, y, outerRadius, endAngle);
  const endOuter = polarToCartesian(x, y, outerRadius, startAngle);
  const startInner = polarToCartesian(x, y, innerRadius, endAngle);
  const endInner = polarToCartesian(x, y, innerRadius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';

  return [
    'M', startOuter.x, startOuter.y,
    'A', outerRadius, outerRadius, 0, largeArcFlag, 0, endOuter.x, endOuter.y,
    'L', endInner.x, endInner.y,
    'A', innerRadius, innerRadius, 0, largeArcFlag, 1, startInner.x, startInner.y,
    'Z',
  ].join(' ');
}

function generateSteppedLinePath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const curr = points[i];
    path += ` H ${curr.x} V ${curr.y}`;
  }
  return path;
}
