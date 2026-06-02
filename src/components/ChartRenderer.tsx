import React, { useState, useEffect, useRef, CSSProperties } from 'react';
import { ChartType, ChartCategory, ChartSubtype, DataPoint, ChartStyleSettings, FloatingMetric } from '../types';
import { getSVGCoords, generateLinePath, generateSmoothLinePath, generateAreaPath, generateSmoothAreaPath, PRIMARY_PALETTES } from '../utils/chartHelpers';
import { Sparkles, TrendingUp, Info } from 'lucide-react';

interface ChartRendererProps {
  chartType: ChartType;
  chartCategory?: ChartCategory;
  chartSubtype?: ChartSubtype;
  title: string;
  xAxisLabel: string;
  yAxisLabel: string;
  dataPoints: DataPoint[];
  floatingMetrics?: FloatingMetric[];
  style: ChartStyleSettings;
  smoothLines?: boolean;
}

export default function ChartRenderer({
  chartType,
  chartCategory = 'line',
  chartSubtype = 'simple-line',
  title,
  xAxisLabel,
  yAxisLabel,
  dataPoints,
  style,
  floatingMetrics = [],
  smoothLines = true,
}: ChartRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 450 });

  // Dynamically observe dimension changes for fluid responsive designs
  useEffect(() => {
    if (!containerRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width } = entries[0].contentRect;
      // Enforce 16:9 default aspect ratio (width : height = 16 : 9)
      const computedWidth = Math.max(width, 320);
      const computedHeight = Math.max(Math.round((computedWidth * 9) / 16), 280);
      setDimensions({
        width: computedWidth,
        height: computedHeight,
      });
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Compute layout paddings and ticks
  const hasVisibleMetrics = style.showFloatingMetrics !== false && floatingMetrics && floatingMetrics.length > 0;
  const isTopLegend = style.legendPosition === 'top';
  const padding = {
    top: hasVisibleMetrics ? (isTopLegend ? 140 : 100) : (isTopLegend ? 85 : 60),
    bottom: style.legendPosition === 'bottom' ? 110 : 80,
    left: style.legendPosition === 'left' ? 180 : 70,
    right: style.legendPosition === 'right' ? 140 : 40,
  };

  // Circular Geometry parameters
  const isPie = chartCategory === 'pie';
  const centerX = padding.left + (dimensions.width - padding.left - padding.right) / 2;
  const centerY = padding.top + (dimensions.height - padding.top - padding.bottom) / 2;
  const radius = Math.min(dimensions.width - padding.left - padding.right, dimensions.height - padding.top - padding.bottom) * 0.42;

  const { coords, yTicks } = getSVGCoords(
    dataPoints,
    dimensions.width,
    dimensions.height,
    padding
  );

  // Prevent vertical bars from overlapping with vertical Y-axes/ends by keeping bar centers well within boundaries
  const isVerticalBar = chartCategory === 'bar' && chartSubtype !== 'horizontal-bar';
  const activeCoords = isVerticalBar && dataPoints.length > 0
    ? coords.map((c, i) => {
        const bucketWidth = (dimensions.width - padding.left - padding.right) / dataPoints.length;
        const barX = padding.left + (i + 0.5) * bucketWidth;
        return { ...c, x: barX };
      })
    : coords;

  // Pick up color matching current setup
  const isChartDark = style.chartBackground !== '#faf8ff';
  const activePalette = PRIMARY_PALETTES.find((p) => p.value === style.primaryColor) || PRIMARY_PALETTES[0];
  const glowStyle = { '--glow-color': activePalette.glow } as React.CSSProperties;

  // Filter floating metrics by position
  const leftMetrics = floatingMetrics.filter((m) => getNormalizedPosition(m.position) === 'left' && m.label);
  const centerMetrics = floatingMetrics.filter((m) => getNormalizedPosition(m.position) === 'center' && m.label);
  const rightMetrics = floatingMetrics.filter((m) => getNormalizedPosition(m.position) === 'right' && m.label);

  const badgeWidth = 115;
  const badgeGap = 8;
  const centerTotalWidth = centerMetrics.length * badgeWidth + (centerMetrics.length - 1) * badgeGap;
  const centerXStart = (dimensions.width - centerTotalWidth) / 2;

  // Helper to compute display values (e.g. growth) for metric overlays
  const getMetricDisplayValue = (item: FloatingMetric) => {
    if (!item.autoCalculate) {
      return item.value;
    }

    if (!dataPoints || dataPoints.length === 0) {
      return '0';
    }

    const values = dataPoints.map(dp => dp.value);
    const calc = item.calcType || 'growth';

    switch (calc) {
      case 'avg': {
        const sum = values.reduce((a, b) => a + b, 0);
        return (sum / values.length).toFixed(1);
      }
      case 'median': {
        const sorted = [...values].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        if (sorted.length % 2 === 0) {
          return ((sorted[mid - 1] + sorted[mid]) / 2).toFixed(1);
        }
        return sorted[mid].toFixed(1);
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
        return modeVal.toFixed(1);
      }
      case 'stddev': {
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
        return Math.sqrt(variance).toFixed(1);
      }
      case 'avg_change': {
        if (values.length < 2) return '0.0%';
        let stepSum = 0;
        for (let i = 1; i < values.length; i++) {
          const prev = values[i - 1];
          if (prev !== 0) {
            stepSum += ((values[i] - prev) / prev) * 100;
          } else {
            stepSum += values[i] * 100;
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
      case 'min': {
        return Math.min(...values).toString();
      }
      case 'max': {
        return Math.max(...values).toString();
      }
      case 'sum': {
        return values.reduce((a, b) => a + b, 0).toString();
      }
      case 'growth':
      default: {
        const firstVal = values[0];
        const lastVal = values[values.length - 1];
        if (firstVal !== 0) {
          const growth = ((lastVal - firstVal) / firstVal) * 100;
          return `${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%`;
        }
        return lastVal >= 0 ? `+${lastVal}` : `${lastVal}`;
      }
    }
  };

  // Draw Grid lines
  const drawVerticalGridLines = style.showGridLines && (style.gridStyle === 'all' || style.gridStyle === 'vertical');
  const drawHorizontalGridLines = style.showGridLines && (style.gridStyle === 'all' || style.gridStyle === 'horizontal');

  // Content width and heights
  const contentWidth = dimensions.width - padding.left - padding.right;
  const contentHeight = dimensions.height - padding.top - padding.bottom;

  return (
    <div
      ref={containerRef}
      className={`relative flex-grow w-full max-h-[520px] h-[340px] md:h-[420px] rounded-xl flex flex-col justify-between overflow-hidden transition-all duration-300 ${
        isChartDark ? 'grid-bg-dark text-[#dae2fd]' : 'grid-bg-light text-[#131b2e]'
      }`}
      style={{
        backgroundColor: style.chartBackground,
        borderColor: isChartDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
        borderWidth: 1,
        aspectRatio: '16/9',
        height: 'auto',
      }}
    >


      {/* Main SVG Render Surface */}
      <svg
        id="svg-chart-container"
        viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
        className="w-full h-full overflow-hidden"
        style={glowStyle}
      >
        {/* Style definitions for correct image export rendering */}
        <defs>
          <linearGradient id="chart-area-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={style.primaryColor} stopOpacity="0.32" />
            <stop offset="100%" stopColor={style.primaryColor} stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="chart-area-secondary-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d0bcff" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#d0bcff" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="neon-stroke-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={activePalette.secondary} />
            <stop offset="100%" stopColor={style.primaryColor} />
          </linearGradient>
        </defs>

        {/* Chart Title Label */}
        <text
          x={dimensions.width / 2}
          y={isTopLegend ? 22 : (hasVisibleMetrics ? 24 : 35)}
          textAnchor="middle"
          fontSize={hasVisibleMetrics ? 16 : 18}
          fontWeight={700}
          fontFamily="Hanken Grotesk, system-ui"
          fill={isChartDark ? '#ffffff' : '#111827'}
        >
          {title || "Chart Title"}
        </text>

        {hasVisibleMetrics && (
          <g>
            {/* Left aligned metrics */}
            {leftMetrics.map((item, i) => {
              const val = getMetricDisplayValue(item);
              const isNeg = val.startsWith('-');
              const badgeX = padding.left + i * 123;
              const badgeY = isTopLegend ? 80 : 38;
              return (
                <g key={item.id}>
                  <rect
                    x={badgeX}
                    y={badgeY}
                    width={115}
                    height={42}
                    rx={8}
                    fill={isChartDark ? 'rgba(23, 31, 51, 0.6)' : '#ffffff'}
                    stroke={isChartDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'}
                    strokeWidth={1}
                  />
                  <rect
                    x={badgeX}
                    y={badgeY}
                    width={115}
                    height={42}
                    rx={8}
                    fill="none"
                    stroke={style.primaryColor}
                    strokeWidth={1}
                    opacity="0.15"
                  />
                  <text
                    x={badgeX + 10}
                    y={badgeY + 15}
                    fontSize={9}
                    fontWeight={700}
                    fontFamily="Hanken Grotesk, system-ui"
                    fill={isChartDark ? 'rgba(255, 255, 255, 0.45)' : 'rgba(0, 0, 0, 0.5)'}
                    letterSpacing="0.05em"
                  >
                    {item.label.toUpperCase()}
                  </text>
                  <text
                    x={badgeX + 10}
                    y={badgeY + 32}
                    fontSize={14}
                    fontWeight={800}
                    fontFamily="JetBrains Mono, monospace"
                    fill={style.primaryColor}
                  >
                    {val}
                  </text>
                  <g transform={`translate(${badgeX + 96}, ${badgeY + 23})`}>
                    {isNeg ? (
                      <path d="M1 1 L5 6 L9 1 M5 6 L5 -4" stroke="#f87171" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    ) : (
                      <path d="M1 5 L5 0 L9 5 M5 0 L5 10" stroke="#10b981" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    )}
                  </g>
                </g>
              );
            })}

            {/* Center aligned metrics */}
            {centerMetrics.map((item, i) => {
              const val = getMetricDisplayValue(item);
              const isNeg = val.startsWith('-');
              const badgeX = centerXStart + i * 123;
              const badgeY = isTopLegend ? 80 : 38;
              return (
                <g key={item.id}>
                  <rect
                    x={badgeX}
                    y={badgeY}
                    width={115}
                    height={42}
                    rx={8}
                    fill={isChartDark ? 'rgba(23, 31, 51, 0.6)' : '#ffffff'}
                    stroke={isChartDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'}
                    strokeWidth={1}
                  />
                  <rect
                    x={badgeX}
                    y={badgeY}
                    width={115}
                    height={42}
                    rx={8}
                    fill="none"
                    stroke={style.primaryColor}
                    strokeWidth={1}
                    opacity="0.15"
                  />
                  <text
                    x={badgeX + 10}
                    y={badgeY + 15}
                    fontSize={9}
                    fontWeight={700}
                    fontFamily="Hanken Grotesk, system-ui"
                    fill={isChartDark ? 'rgba(255, 255, 255, 0.45)' : 'rgba(0, 0, 0, 0.5)'}
                    letterSpacing="0.05em"
                  >
                    {item.label.toUpperCase()}
                  </text>
                  <text
                    x={badgeX + 10}
                    y={badgeY + 32}
                    fontSize={14}
                    fontWeight={800}
                    fontFamily="JetBrains Mono, monospace"
                    fill={style.primaryColor}
                  >
                    {val}
                  </text>
                  <g transform={`translate(${badgeX + 96}, ${badgeY + 23})`}>
                    {isNeg ? (
                      <path d="M1 1 L5 6 L9 1 M5 6 L5 -4" stroke="#f87171" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    ) : (
                      <path d="M1 5 L5 0 L9 5 M5 0 L5 10" stroke="#10b981" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    )}
                  </g>
                </g>
              );
            })}

            {/* Right aligned metrics */}
            {rightMetrics.map((item, i) => {
              const val = getMetricDisplayValue(item);
              const isNeg = val.startsWith('-');
              const badgeX = dimensions.width - padding.right - 115 - i * 123;
              const badgeY = isTopLegend ? 80 : 38;
              return (
                <g key={item.id}>
                  <rect
                    x={badgeX}
                    y={badgeY}
                    width={115}
                    height={42}
                    rx={8}
                    fill={isChartDark ? 'rgba(23, 31, 51, 0.6)' : '#ffffff'}
                    stroke={isChartDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'}
                    strokeWidth={1}
                  />
                  <rect
                    x={badgeX}
                    y={badgeY}
                    width={115}
                    height={42}
                    rx={8}
                    fill="none"
                    stroke={style.primaryColor}
                    strokeWidth={1}
                    opacity="0.15"
                  />
                  <text
                    x={badgeX + 10}
                    y={badgeY + 15}
                    fontSize={9}
                    fontWeight={700}
                    fontFamily="Hanken Grotesk, system-ui"
                    fill={isChartDark ? 'rgba(255, 255, 255, 0.45)' : 'rgba(0, 0, 0, 0.5)'}
                    letterSpacing="0.05em"
                  >
                    {item.label.toUpperCase()}
                  </text>
                  <text
                    x={badgeX + 10}
                    y={badgeY + 32}
                    fontSize={14}
                    fontWeight={800}
                    fontFamily="JetBrains Mono, monospace"
                    fill={style.primaryColor}
                  >
                    {val}
                  </text>
                  <g transform={`translate(${badgeX + 96}, ${badgeY + 23})`}>
                    {isNeg ? (
                      <path d="M1 1 L5 6 L9 1 M5 6 L5 -4" stroke="#f87171" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    ) : (
                      <path d="M1 5 L5 0 L9 5 M5 0 L5 10" stroke="#10b981" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    )}
                  </g>
                </g>
              );
            })}
          </g>
        )}

        {/* Draw Vertical Grid lines */}
        {!isPie && drawVerticalGridLines &&
          activeCoords.map((c, i) => (
            <line
              key={`v-grid-${i}`}
              x1={c.x}
              y1={padding.top}
              x2={c.x}
              y2={padding.top + contentHeight}
              stroke={isChartDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          ))}

        {/* Draw Horizontal Grid lines */}
        {!isPie && drawHorizontalGridLines &&
          yTicks.map((_, i) => {
            const hY = padding.top + (i / (yTicks.length - 1)) * contentHeight;
            return (
              <line
                key={`h-grid-${i}`}
                x1={padding.left}
                y1={hY}
                x2={padding.left + contentWidth}
                y2={hY}
                stroke={isChartDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            );
          })}

        {/* Base Axes Lines */}
        {!isPie && (
          <>
            <line
              x1={padding.left}
              y1={padding.top + contentHeight}
              x2={padding.left + contentWidth}
              y2={padding.top + contentHeight}
              stroke={isChartDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)'}
              strokeWidth={1.5}
            />
            <line
              x1={padding.left}
              y1={padding.top}
              x2={padding.left}
              y2={padding.top + contentHeight}
              stroke={isChartDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)'}
              strokeWidth={1.5}
            />
          </>
        )}

        {/* Vertical Axis Ticks & Numbers */}
        {!isPie && yTicks.map((tickVal, i) => {
          const tickY = padding.top + (i / (yTicks.length - 1)) * contentHeight;
          return (
            <g key={`y-tick-${i}`}>
              <line
                x1={padding.left - 5}
                y1={tickY}
                x2={padding.left}
                y2={tickY}
                stroke={isChartDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)'}
                strokeWidth={1.5}
              />
              <text
                x={padding.left - 12}
                y={tickY + 4}
                textAnchor="end"
                fontSize={11}
                fontFamily="JetBrains Mono, monospace"
                fill={isChartDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.6)'}
              >
                {tickVal}
              </text>
            </g>
          );
        })}

        {/* Vertical Y-Axis Title Label */}
        {!isPie && yAxisLabel && (
          <text
            transform={`rotate(-90 ${padding.left - 48} ${padding.top + contentHeight / 2})`}
            x={padding.left - 48}
            y={padding.top + contentHeight / 2}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fontFamily="Hanken Grotesk, system-ui"
            fill={isChartDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.6)'}
            letterSpacing="0.1em"
          >
            {yAxisLabel.toUpperCase()}
          </text>
        )}

        {/* Horizontal Ticks & Labels */}
        {!isPie && dataPoints.map((dp, i) => {
          if (activeCoords.length <= i) return null;
          const { x } = activeCoords[i];
          return (
            <g key={`x-tick-${i}`}>
              <line
                x1={x}
                y1={padding.top + contentHeight}
                x2={x}
                y2={padding.top + contentHeight + 5}
                stroke={isChartDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)'}
                strokeWidth={1.5}
              />
              <text
                x={x}
                y={padding.top + contentHeight + 20}
                textAnchor="middle"
                fontSize={10}
                fontWeight={500}
                fontFamily="Hanken Grotesk, JetBrains Mono"
                fill={isChartDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.6)'}
              >
                {dp.label}
              </text>
            </g>
          );
        })}

        {/* Horizontal X-Axis Title Label */}
        {!isPie && xAxisLabel && (
          <text
            x={padding.left + contentWidth / 2}
            y={style.legendPosition === 'bottom' ? dimensions.height - 12 : dimensions.height - 20}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fontFamily="Hanken Grotesk, system-ui"
            fill={isChartDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.6)'}
            letterSpacing="0.1em"
          >
            {xAxisLabel.toUpperCase()}
          </text>
        )}

        {/* RENDER DATA CHANNELS */}
        {coords.length > 0 && (
          <>
            {/* 1) LINE GRAPH CATEGORY */}
            {chartCategory === 'line' && (
              <>
                {/* Dashed Line Subtype */}
                {chartSubtype === 'dashed-line' && (
                  <path
                    d={smoothLines ? generateSmoothLinePath(coords) : generateLinePath(coords)}
                    fill="none"
                    stroke="url(#neon-stroke-gradient)"
                    strokeWidth={3}
                    strokeDasharray="6 4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`transition-all duration-300 ${style.neonGlow ? 'neon-path' : ''}`}
                  />
                )}

                {/* Curved Line Subtype */}
                {chartSubtype === 'curved-line' && (
                  <path
                    d={generateSmoothLinePath(coords)}
                    fill="none"
                    stroke="url(#neon-stroke-gradient)"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`transition-all duration-300 ${style.neonGlow ? 'neon-path' : ''}`}
                  />
                )}

                {/* Stepped Line Subtype */}
                {chartSubtype === 'stepped-line' && (
                  <path
                    d={generateSteppedLinePath(coords)}
                    fill="none"
                    stroke="url(#neon-stroke-gradient)"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`transition-all duration-300 ${style.neonGlow ? 'neon-path' : ''}`}
                  />
                )}

                {/* Multiple Line Subtype (Two overlapping lines) */}
                {chartSubtype === 'multiple-line' && (
                  <>
                    {/* Secondary Trend Line */}
                    <path
                      d={smoothLines ? generateSmoothLinePath(getSecondaryCoords(coords, contentHeight, padding.top)) : generateLinePath(getSecondaryCoords(coords, contentHeight, padding.top))}
                      fill="none"
                      stroke="#d0bcff"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      opacity="0.65"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="transition-all duration-300"
                    />
                    {/* Primary Line */}
                    <path
                      d={smoothLines ? generateSmoothLinePath(coords) : generateLinePath(coords)}
                      fill="none"
                      stroke="url(#neon-stroke-gradient)"
                      strokeWidth={3}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={`transition-all duration-300 ${style.neonGlow ? 'neon-path' : ''}`}
                    />
                  </>
                )}

                {/* Compound Line Subtype (Line trend with custom shaded buffer bands) */}
                {chartSubtype === 'compound-line' && (
                  <>
                    {/* Symmetrical translucent region band */}
                    <path
                      d={`${smoothLines ? generateSmoothLinePath(getSecondaryCoords(coords, contentHeight, padding.top)) : generateLinePath(getSecondaryCoords(coords, contentHeight, padding.top))} L ${coords.slice().reverse().map(c => `${c.x} ${c.y}`).join(" L ")} Z`}
                      fill={style.primaryColor}
                      fillOpacity="0.08"
                      className="transition-all duration-300"
                    />
                    {/* Secondary Trend */}
                    <path
                      d={smoothLines ? generateSmoothLinePath(getSecondaryCoords(coords, contentHeight, padding.top)) : generateLinePath(getSecondaryCoords(coords, contentHeight, padding.top))}
                      fill="none"
                      stroke="#d0bcff"
                      strokeWidth={1.5}
                      strokeLinecap="round"
                      className="transition-all duration-300"
                      opacity="0.45"
                    />
                    {/* Primary Line */}
                    <path
                      d={smoothLines ? generateSmoothLinePath(coords) : generateLinePath(coords)}
                      fill="none"
                      stroke="url(#neon-stroke-gradient)"
                      strokeWidth={3}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={`transition-all duration-300 ${style.neonGlow ? 'neon-path' : ''}`}
                    />
                  </>
                )}

                {/* Simple Line (Standard) */}
                {chartSubtype === 'simple-line' && (
                  <path
                    d={smoothLines ? generateSmoothLinePath(coords) : generateLinePath(coords)}
                    fill="none"
                    stroke="url(#neon-stroke-gradient)"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`transition-all duration-300 ${style.neonGlow ? 'neon-path' : ''}`}
                  />
                )}

                {/* Data point glow overlays for line charts */}
                {coords.map((coord, i) => (
                  <g key={`l-node-${i}`} className="cursor-pointer group">
                    <circle
                      cx={coord.x}
                      cy={coord.y}
                      r={9}
                      fill={style.primaryColor}
                      opacity="0.25"
                      className="transition-all duration-300 group-hover:scale-130"
                    />
                    <circle
                      cx={coord.x}
                      cy={coord.y}
                      r={6}
                      fill="none"
                      stroke={style.primaryColor}
                      strokeWidth={1.5}
                      opacity="0.8"
                    />
                    <circle
                      cx={coord.x}
                      cy={coord.y}
                      r={4}
                      fill="#ffffff"
                      className="data-point-glow"
                    />
                  </g>
                ))}
              </>
            )}

            {/* 2) AREA GRAPH CATEGORY */}
            {chartCategory === 'area' && (
              <>
                {/* Spline Area */}
                {chartSubtype === 'spline-area' && (
                  <>
                    <path
                      d={generateSmoothAreaPath(coords, dimensions.height, padding.bottom)}
                      fill="url(#chart-area-gradient)"
                      className="transition-all duration-300"
                    />
                    <path
                      d={generateSmoothLinePath(coords)}
                      fill="none"
                      stroke="url(#neon-stroke-gradient)"
                      strokeWidth={3}
                      className="transition-all duration-300"
                    />
                  </>
                )}

                {/* Overlapping Area (Two translucent overlapping charts) */}
                {chartSubtype === 'overlapping-area' && (
                  <>
                    {/* Underlying category */}
                    <path
                      d={smoothLines ? generateSmoothAreaPath(getSecondaryCoords(coords, contentHeight, padding.top), dimensions.height, padding.bottom) : generateAreaPath(getSecondaryCoords(coords, contentHeight, padding.top), dimensions.height, padding.bottom)}
                      fill="url(#chart-area-secondary-gradient)"
                      className="transition-all duration-300"
                      opacity="0.5"
                    />
                    <path
                      d={smoothLines ? generateSmoothLinePath(getSecondaryCoords(coords, contentHeight, padding.top)) : generateLinePath(getSecondaryCoords(coords, contentHeight, padding.top))}
                      fill="none"
                      stroke="#d0bcff"
                      strokeWidth={2}
                      className="transition-all duration-300"
                      opacity="0.7"
                    />
                    {/* Primary category */}
                    <path
                      d={smoothLines ? generateSmoothAreaPath(coords, dimensions.height, padding.bottom) : generateAreaPath(coords, dimensions.height, padding.bottom)}
                      fill="url(#chart-area-gradient)"
                      className="transition-all duration-300"
                      opacity="0.75"
                    />
                    <path
                      d={smoothLines ? generateSmoothLinePath(coords) : generateLinePath(coords)}
                      fill="none"
                      stroke="url(#neon-stroke-gradient)"
                      strokeWidth={3}
                      className="transition-all duration-300"
                    />
                  </>
                )}

                {/* Stacked Area Subtype */}
                {chartSubtype === 'stacked-area' && (
                  (() => {
                    const { baseCoords, stackedCoords } = getStackedCoords(coords, contentHeight, padding.top);
                    const baseAreaD = smoothLines 
                      ? generateSmoothAreaPath(baseCoords, dimensions.height, padding.bottom)
                      : generateAreaPath(baseCoords, dimensions.height, padding.bottom);
                    
                    // Generate closed path filling between base and stacked lines
                    const smoothLineD = smoothLines ? generateSmoothLinePath(stackedCoords) : generateLinePath(stackedCoords);
                    const baseLineReverseD = (smoothLines ? generateSmoothLinePath(baseCoords) : generateLinePath(baseCoords))
                      .replace(/M/g, 'L'); // Connect continuous segment
                    
                    const stackedAreaD = `${smoothLineD} L ${stackedCoords[stackedCoords.length - 1].x} ${baseCoords[baseCoords.length - 1].y} ${baseLineReverseD} Z`;

                    return (
                      <>
                        <path
                          d={baseAreaD}
                          fill="url(#chart-area-secondary-gradient)"
                          className="transition-all duration-300"
                        />
                        <path
                          d={stackedAreaD}
                          fill="url(#chart-area-gradient)"
                          className="transition-all duration-300"
                          opacity="0.8"
                        />
                        <path
                          d={smoothLines ? generateSmoothLinePath(baseCoords) : generateLinePath(baseCoords)}
                          fill="none"
                          stroke="#d0bcff"
                          strokeWidth={1.5}
                          className="transition-all duration-300"
                        />
                        <path
                          d={smoothLines ? generateSmoothLinePath(stackedCoords) : generateLinePath(stackedCoords)}
                          fill="none"
                          stroke="url(#neon-stroke-gradient)"
                          strokeWidth={3.5}
                          className="transition-all duration-300"
                        />
                      </>
                    );
                  })()
                )}

                {/* Stream Area Subtype */}
                {chartSubtype === 'stream-area' && (
                  (() => {
                    const { topCoords, bottomCoords } = getStreamCoords(coords, contentHeight, padding.top);
                    const topPath = smoothLines ? generateSmoothLinePath(topCoords) : generateLinePath(topCoords);
                    const bottomReverse = bottomCoords.slice().reverse();
                    const closedStreamD = `${topPath} L ${bottomReverse[0].x} ${bottomReverse[0].y} ${smoothLines ? generateSmoothLinePath(bottomReverse).replace(/M/g, 'L') : generateLinePath(bottomReverse).replace(/M/g, 'L')} Z`;

                    return (
                      <>
                        <path
                          d={closedStreamD}
                          fill="url(#chart-area-gradient)"
                          className="transition-all duration-300"
                          opacity="0.9"
                        />
                        <path
                          d={topPath}
                          fill="none"
                          stroke="url(#neon-stroke-gradient)"
                          strokeWidth={2.5}
                          className="transition-all duration-300"
                        />
                        <path
                          d={smoothLines ? generateSmoothLinePath(bottomCoords) : generateLinePath(bottomCoords)}
                          fill="none"
                          stroke="url(#neon-stroke-gradient)"
                          strokeWidth={2}
                          className="transition-all duration-300"
                          opacity="0.6"
                        />
                      </>
                    );
                  })()
                )}

                {/* Simple Area (Standard) */}
                {chartSubtype === 'simple-area' && (
                  <>
                    <path
                      d={smoothLines ? generateSmoothAreaPath(coords, dimensions.height, padding.bottom) : generateAreaPath(coords, dimensions.height, padding.bottom)}
                      fill="url(#chart-area-gradient)"
                      className="transition-all duration-300"
                    />
                    <path
                      d={smoothLines ? generateSmoothLinePath(coords) : generateLinePath(coords)}
                      fill="none"
                      stroke="url(#neon-stroke-gradient)"
                      strokeWidth={3}
                      className="transition-all duration-300"
                    />
                  </>
                )}

                {/* Data nodes overlay */}
                {coords.map((coord, i) => (
                  <g key={`a-node-${i}`} className="cursor-pointer group">
                    <circle
                      cx={coord.x}
                      cy={coord.y}
                      r={9}
                      fill={style.primaryColor}
                      opacity="0.25"
                      className="transition-all duration-300 group-hover:scale-130"
                    />
                    <circle
                      cx={coord.x}
                      cy={coord.y}
                      r={6}
                      fill="none"
                      stroke={style.primaryColor}
                      strokeWidth={1.5}
                      opacity="0.8"
                    />
                    <circle
                      cx={coord.x}
                      cy={coord.y}
                      r={4}
                      fill="#ffffff"
                      className="data-point-glow"
                    />
                  </g>
                ))}
              </>
            )}

            {/* 3) BAR GRAPH CATEGORY */}
            {chartCategory === 'bar' && (
              <>
                {/* Horizontal Bar Subtype */}
                {chartSubtype === 'horizontal-bar' && (
                  (() => {
                    const values = dataPoints.map((d) => d.value);
                    const maxVal = Math.max(...values, 1);
                    return dataPoints.map((dp, i) => {
                      const yRow = padding.top + (dataPoints.length > 1 ? (i / (dataPoints.length - 1)) * contentHeight : contentHeight / 2);
                      const barWidthVal = (dp.value / maxVal) * contentWidth * 0.92;
                      const barHeightVal = 18;
                      const barX = padding.left;
                      const barY = yRow - barHeightVal / 2;

                      return (
                        <g key={`hbar-${i}`} className="group">
                          <rect
                            x={barX}
                            y={barY}
                            width={Math.max(4, barWidthVal)}
                            height={barHeightVal}
                            fill="url(#neon-stroke-gradient)"
                            rx={4}
                            className="transition-all duration-300 hover:opacity-85"
                          />
                          {/* Row Label */}
                          <text
                            x={padding.left - 12}
                            y={yRow + 4}
                            textAnchor="end"
                            fontSize={10.5}
                            fontWeight={600}
                            fontFamily="Hanken Grotesk, system-ui"
                            fill={isChartDark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)'}
                          >
                            {dp.label}
                          </text>
                          {/* Value Indicator */}
                          <text
                            x={padding.left + barWidthVal + 8}
                            y={yRow + 4}
                            fontSize={10}
                            fontWeight={700}
                            fontFamily="JetBrains Mono, monospace"
                            fill={style.primaryColor}
                          >
                            {dp.value}
                          </text>
                        </g>
                      );
                    });
                  })()
                )}

                {/* Grouped Bar Subtype */}
                {chartSubtype === 'grouped-bar' &&
                  activeCoords.map((coord, i) => {
                    const barWidth = Math.max(16, contentWidth / (dataPoints.length * 1.8));
                    const startY = padding.top + contentHeight;
                    const primaryHeight = startY - coord.y;
                    
                    const secondaryHeight = primaryHeight * (0.65 + 0.15 * Math.sin(i * 1.5));
                    const spacing = 3;
                    const subBarWidth = (barWidth - spacing) / 2;
                    const bar1X = coord.x - barWidth / 2;
                    const bar2X = coord.x - barWidth / 2 + subBarWidth + spacing;

                    return (
                      <g key={`gbar-${i}`} className="transition-all duration-300">
                        {/* Primary bar */}
                        <rect
                          x={bar1X}
                          y={coord.y}
                          width={subBarWidth}
                          height={Math.max(2, primaryHeight)}
                          fill="url(#neon-stroke-gradient)"
                          rx={2}
                          className="hover:opacity-85"
                        />
                        {/* Secondary comparison bar */}
                        <rect
                          x={bar2X}
                          y={startY - secondaryHeight}
                          width={subBarWidth}
                          height={Math.max(2, secondaryHeight)}
                          fill="#d0bcff"
                          opacity="0.8"
                          rx={2}
                          className="hover:opacity-85"
                        />
                      </g>
                    );
                  })}

                {/* Stacked Bar Subtype */}
                {chartSubtype === 'stacked-bar' &&
                  activeCoords.map((coord, i) => {
                    const barWidth = Math.max(12, contentWidth / (dataPoints.length * 1.8));
                    const startY = padding.top + contentHeight;
                    const fullHeight = startY - coord.y;
                    const bottomHeight = fullHeight * 0.55;
                    const topHeight = fullHeight * 0.45;
                    const barX = coord.x - barWidth / 2;

                    return (
                      <g key={`sbar-${i}`} className="transition-all duration-300">
                        {/* Bottom Segment */}
                        <rect
                          x={barX}
                          y={startY - bottomHeight}
                          width={barWidth}
                          height={Math.max(2, bottomHeight)}
                          fill="#d0bcff"
                          rx={1.5}
                          className="hover:opacity-85"
                        />
                        {/* Top Segment */}
                        <rect
                          x={barX}
                          y={coord.y}
                          width={barWidth}
                          height={Math.max(2, topHeight)}
                          fill="url(#neon-stroke-gradient)"
                          rx={1.5}
                          className="hover:opacity-85"
                        />
                      </g>
                    );
                  })}

                {/* Floating Bar Subtype */}
                {chartSubtype === 'floating-bar' &&
                  activeCoords.map((coord, i) => {
                    const barWidth = Math.max(12, contentWidth / (dataPoints.length * 1.8));
                    const startY = padding.top + contentHeight;
                    const barHeight = startY - coord.y;
                    const floatOffset = barHeight * 0.22;
                    const barX = coord.x - barWidth / 2;

                    return (
                      <rect
                        key={`fbar-${i}`}
                        x={barX}
                        y={coord.y + floatOffset}
                        width={barWidth}
                        height={Math.max(2, barHeight - floatOffset)}
                        fill="url(#neon-stroke-gradient)"
                        rx={3}
                        className="transition-all duration-300 hover:opacity-85"
                      />
                    );
                  })}

                {/* Vertical Bar (Standard) */}
                {chartSubtype === 'vertical-bar' &&
                  activeCoords.map((coord, i) => {
                    const barWidth = Math.max(12, contentWidth / (dataPoints.length * 1.8));
                    const startY = padding.top + contentHeight;
                    const barHeight = startY - coord.y;
                    const barX = coord.x - barWidth / 2;

                    return (
                      <rect
                        key={`bar-${i}`}
                        x={barX}
                        y={coord.y}
                        width={barWidth}
                        height={Math.max(2, barHeight)}
                        fill="url(#neon-stroke-gradient)"
                        rx={3}
                        className="transition-all duration-300 hover:opacity-85"
                      />
                    );
                  })}
              </>
            )}

            {/* 4) PIE CHART CATEGORY */}
            {chartCategory === 'pie' && (
              (() => {
                const total = dataPoints.reduce((sum, dp) => sum + dp.value, 0) || 1;
                const innerRad = radius * 0.55;
                const isDoughnut = chartSubtype === 'doughnut';
                const isExploded = chartSubtype === 'exploded-pie';
                const isStackedDouble = chartSubtype === 'nested-pie';
                const is3D = chartSubtype === '3d-pie';

                const pieColors = [
                  style.primaryColor,
                  '#8b5cf6', // Indigo
                  '#3b82f6', // Vivid Blue
                  '#10b981', // Emerald
                  '#f59e0b', // Amber
                  '#ef4444', // Red
                  '#ff007f', // Pink
                ];

                let cumAngle = 0;

                return (
                  <>
                    {/* Shadow layer for 3D Pie variant */}
                    {is3D && dataPoints.map((dp, i) => {
                      const sliceAngle = (dp.value / total) * 360;
                      const startAngle = cumAngle;
                      const endAngle = cumAngle + sliceAngle;
                      cumAngle += sliceAngle;

                      // Mid-angle calculation
                      const midAngle = startAngle + sliceAngle / 2;
                      const rad = ((midAngle - 90) * Math.PI) / 180.0;
                      const explodeX = isExploded ? Math.cos(rad) * 10 : 0;
                      const explodeY = isExploded ? Math.sin(rad) * 10 : 0;

                      const finalCenterX = centerX + explodeX;
                      const finalCenterY = centerY + explodeY;

                      const baseD = getPieSlicePath(finalCenterX, finalCenterY + 12, radius, startAngle, endAngle);

                      return (
                        <path
                          key={`pie3d-sh-${i}`}
                          d={baseD}
                          fill="rgba(0, 0, 0, 0.45)"
                          className="transition-all duration-300"
                        />
                      );
                    })}

                    {/* Reset cumAngle for foreground layers */}
                    {(() => { cumAngle = 0; return null; })()}

                    {/* Outer / Main Slice Rendering */}
                    {dataPoints.map((dp, i) => {
                      const sliceAngle = (dp.value / total) * 360;
                      const startAngle = cumAngle;
                      const endAngle = cumAngle + sliceAngle;
                      cumAngle += sliceAngle;

                      const midAngle = startAngle + sliceAngle / 2;
                      const rad = ((midAngle - 90) * Math.PI) / 180.0;
                      const explodeX = isExploded ? Math.cos(rad) * 10 : 0;
                      const explodeY = isExploded ? Math.sin(rad) * 10 : 0;

                      const finalCenterX = centerX + explodeX;
                      const finalCenterY = centerY + explodeY;

                      const color = pieColors[i % pieColors.length];

                      let pathD = '';
                      if (isStackedDouble) {
                        pathD = getAnnulusSlicePath(finalCenterX, finalCenterY, radius * 0.62, radius, startAngle, endAngle);
                      } else {
                        pathD = getPieSlicePath(finalCenterX, finalCenterY, radius, startAngle, endAngle);
                      }

                      return (
                        <g key={`pie-slice-${i}`} className="group cursor-pointer">
                          <path
                            d={pathD}
                            fill={color}
                            stroke={isChartDark ? '#171f33' : '#ffffff'}
                            strokeWidth={1.5}
                            opacity={0.9}
                            className="transition-all duration-350 hover:opacity-100 origin-center"
                            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                          />
                          {/* Radial Label Overlay (for readability) */}
                          {sliceAngle > 15 && (
                            (() => {
                              const labelRadius = isStackedDouble ? radius * 0.81 : radius * 0.66;
                              const textPoint = polarToCartesian(finalCenterX, finalCenterY, labelRadius, midAngle);
                              return (
                                <g className="pointer-events-none transition-all duration-300 opacity-80 group-hover:opacity-100">
                                  <rect
                                    x={textPoint.x - 22}
                                    y={textPoint.y - 8}
                                    width={44}
                                    height={16}
                                    rx={4}
                                    fill={isChartDark ? 'rgba(15, 23, 42, 0.75)' : 'rgba(255, 255, 255, 0.85)'}
                                    stroke={color}
                                    strokeWidth={1}
                                  />
                                  <text
                                    x={textPoint.x}
                                    y={textPoint.y + 3.5}
                                    textAnchor="middle"
                                    fontSize={9}
                                    fontWeight={800}
                                    fontFamily="JetBrains Mono, monospace"
                                    fill={isChartDark ? '#ffffff' : '#0f172a'}
                                  >
                                    {Math.round((dp.value / total) * 100)}%
                                  </text>
                                </g>
                              );
                            })()
                          )}
                        </g>
                      );
                    })}

                    {/* Reset Angle & draw Inner concentrics for multi-level stacked pie chart */}
                    {isStackedDouble && (
                      (() => {
                        let innerCumAngle = 0;
                        return dataPoints.map((dp, i) => {
                          const sliceAngle = (dp.value / total) * 360;
                          const startAngle = innerCumAngle;
                          const endAngle = innerCumAngle + sliceAngle;
                          innerCumAngle += sliceAngle;

                          const color = pieColors[(i + 1) % pieColors.length];
                          const innerD = getPieSlicePath(centerX, centerY, radius * 0.52, startAngle, endAngle);

                          return (
                            <path
                              key={`inner-pie-${i}`}
                              d={innerD}
                              fill={color}
                              stroke={isChartDark ? '#171f33' : '#ffffff'}
                              strokeWidth={1.5}
                              opacity={0.7}
                            />
                          );
                        });
                      })()
                    )}

                    {/* Doughnut Hole / Inner Circle Cutout Overlay */}
                    {isDoughnut && (
                      <g>
                        <circle
                          cx={centerX}
                          cy={centerY}
                          r={innerRad}
                          fill={style.chartBackground || (isChartDark ? '#0B0C10' : '#faf8ff')}
                          stroke={isChartDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}
                          strokeWidth={1}
                        />
                        {/* Dynamic Center Metrics Indicator */}
                        <text
                          x={centerX}
                          y={centerY - 4}
                          textAnchor="middle"
                          fontSize={11}
                          fontWeight={600}
                          fontFamily="Hanken Grotesk, system-ui"
                          fill={isChartDark ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.5)'}
                          letterSpacing="0.05em"
                        >
                          TOTAL SUM
                        </text>
                        <text
                          x={centerX}
                          y={centerY + 14}
                          textAnchor="middle"
                          fontSize={16}
                          fontWeight={800}
                          fontFamily="JetBrains Mono, monospace"
                          fill={style.primaryColor}
                        >
                          {total}
                        </text>
                      </g>
                    )}
                  </>
                );
              })()
            )}
          </>
        )}

        {/* Render Legend Pill Inside SVG */}
        {style.legendPosition !== 'none' && (
          (() => {
            const legendTextVal = style.legendText || 'Sample Data';
            const approxTextWidth = legendTextVal.length * 6.2;
            const pillWidth = 44 + Math.max(40, approxTextWidth);
            let pillX = 0;
            let pillY = 0;

            if (style.legendPosition === 'top') {
              pillX = (dimensions.width - pillWidth) / 2;
              pillY = 46;
            } else if (style.legendPosition === 'bottom') {
              pillX = (dimensions.width - pillWidth) / 2;
              pillY = dimensions.height - 42;
            } else if (style.legendPosition === 'left') {
              pillX = padding.left + 16;
              pillY = padding.top + contentHeight / 2 - 12;
            } else if (style.legendPosition === 'right') {
              pillX = dimensions.width - pillWidth - 16;
              pillY = padding.top + contentHeight / 2 - 12;
            }

            return (
              <g id="chart-legend-pill" className="transition-all duration-300">
                {/* Pill background border */}
                <rect
                  x={pillX}
                  y={pillY}
                  width={pillWidth}
                  height={24}
                  rx={12}
                  fill={isChartDark ? 'rgba(208, 188, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)'}
                  stroke={isChartDark ? 'rgba(208, 188, 255, 0.15)' : 'rgba(0, 0, 0, 0.08)'}
                  strokeWidth={1}
                />
                
                {/* Colored legend path indicator block */}
                <rect
                  x={pillX + 12}
                  y={pillY + 9.5}
                  width={14}
                  height={5}
                  rx={2.5}
                  fill={style.primaryColor}
                  opacity="0.95"
                />

                {/* Text Label */}
                <text
                  x={pillX + 32}
                  y={pillY + 15.5}
                  fontSize={10}
                  fontWeight={700}
                  fontFamily="Hanken Grotesk, system-ui"
                  fill={isChartDark ? '#d0bcff' : '#630ed4'}
                  letterSpacing="0.05em"
                >
                  {legendTextVal.toUpperCase()}
                </text>
              </g>
            );
          })()
        )}

        {/* Subtle Watermark inside SVG for exports */}
        <text
          x={dimensions.width - 16}
          y={dimensions.height - 12}
          textAnchor="end"
          fontSize={8.5}
          fontWeight={500}
          fontFamily="Hanken Grotesk, system-ui"
          fill={isChartDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)'}
          letterSpacing="0.05em"
          className="pointer-events-none select-none transition-colors duration-300 opacity-65"
        >
          created with Dataglyph
        </text>
      </svg>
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
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    "M", x, y,
    "L", start.x, start.y,
    "A", radius, radius, 0, largeArcFlag, 0, end.x, end.y,
    "Z"
  ].join(" ");
}

function getAnnulusSlicePath(x: number, y: number, innerRadius: number, outerRadius: number, startAngle: number, endAngle: number): string {
  if (endAngle - startAngle >= 360) {
    endAngle = startAngle + 359.99;
  }
  const startOuter = polarToCartesian(x, y, outerRadius, endAngle);
  const endOuter = polarToCartesian(x, y, outerRadius, startAngle);
  const startInner = polarToCartesian(x, y, innerRadius, endAngle);
  const endInner = polarToCartesian(x, y, innerRadius, startAngle);

  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";

  return [
    "M", startOuter.x, startOuter.y,
    "A", outerRadius, outerRadius, 0, largeArcFlag, 0, endOuter.x, endOuter.y,
    "L", endInner.x, endInner.y,
    "A", innerRadius, innerRadius, 0, largeArcFlag, 1, startInner.x, startInner.y,
    "Z"
  ].join(" ");
}

function generateSteppedLinePath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    path += ` H ${curr.x} V ${curr.y}`;
  }
  return path;
}

function getSecondaryCoords(points: { x: number; y: number }[], contentHeight: number, paddingTop: number): { x: number; y: number }[] {
  return points.map((p, idx) => {
    const sinusOffset = Math.sin(idx * 1.2) * (contentHeight * 0.15);
    const targetY = p.y + sinusOffset;
    const scalarY = Math.max(paddingTop + 10, Math.min(paddingTop + contentHeight - 10, targetY));
    return { x: p.x, y: scalarY };
  });
}

function getStackedCoords(points: { x: number; y: number }[], contentHeight: number, paddingTop: number) {
  const startY = paddingTop + contentHeight;
  const baseCoords = points.map((p, idx) => {
    const heightVal = startY - p.y;
    const baseHeight = heightVal * 0.45;
    return { x: p.x, y: startY - baseHeight };
  });
  const stackedCoords = points.map((p, idx) => {
    return { x: p.x, y: p.y };
  });
  return { baseCoords, stackedCoords };
}

function getStreamCoords(points: { x: number; y: number }[], contentHeight: number, paddingTop: number) {
  const startY = paddingTop + contentHeight;
  const midY = paddingTop + contentHeight / 2;
  const topCoords = points.map((p, idx) => {
    const heightVal = startY - p.y;
    const halfHeight = Math.max(8, heightVal * 0.35);
    const wiggle = Math.sin(idx * 1.5) * (contentHeight * 0.05);
    return { x: p.x, y: midY - halfHeight + wiggle };
  });
  const bottomCoords = points.map((p, idx) => {
    const heightVal = startY - p.y;
    const halfHeight = Math.max(8, heightVal * 0.35);
    const wiggle = Math.sin(idx * 1.5) * (contentHeight * 0.05);
    return { x: p.x, y: midY + halfHeight + wiggle };
  });
  return { topCoords, bottomCoords };
}

