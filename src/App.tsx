import { useState, useEffect, useRef, useCallback } from 'react';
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
} from './types';
import ChartRenderer from './components/ChartRenderer';
import SidebarEditor from './components/SidebarEditor';
import CsvImportModal from './components/CsvImportModal';
import {
  exportSVGToImage,
  copySVGToClipboard,
  EXPORT_ASPECT_PRESETS,
} from './utils/exportHelpers';
import { ParsedCSVResult } from './utils/csvHelpers';
import { getReadableAccentColor } from './utils/chartHelpers';
import {
  Download,
  RotateCcw,
  Share2,
  Sun,
  Moon,
  Sparkle,
  TrendingUp,
  Eye,
  Database,
  Palette,
  Copy,
  Check,
  ChevronDown,
  FileCode2,
  Undo2,
  Redo2,
} from 'lucide-react';

export const CHART_SUBTYPES: Record<ChartCategory, { value: ChartSubtype; label: string }[]> = {
  line: [
    { value: 'simple-line', label: 'Simple Line' },
    { value: 'multiple-line', label: 'Multiple Line' },
    { value: 'compound-line', label: 'Compound Line' },
    { value: 'curved-line', label: 'Curved Line' },
    { value: 'stepped-line', label: 'Stepped Line' },
    { value: 'dashed-line', label: 'Dashed Line' },
  ],
  bar: [
    { value: 'vertical-bar', label: 'Vertical Bar' },
    { value: 'horizontal-bar', label: 'Horizontal Bar' },
    { value: 'grouped-bar', label: 'Grouped Bar' },
    { value: 'stacked-bar', label: 'Stacked Bar' },
    { value: 'floating-bar', label: 'Floating Bar' },
  ],
  pie: [
    { value: 'simple-pie', label: 'Simple Pie' },
    { value: 'doughnut', label: 'Doughnut' },
    { value: 'exploded-pie', label: 'Exploded Pie' },
    { value: '3d-pie', label: '3D Pie' },
    { value: 'nested-pie', label: 'Nested / Multi-Level Pie' },
  ],
  area: [
    { value: 'simple-area', label: 'Simple Area' },
    { value: 'overlapping-area', label: 'Overlapping Area' },
    { value: 'stacked-area', label: 'Stacked Area' },
    { value: 'stream-area', label: 'Stream Area' },
    { value: 'spline-area', label: 'Spline Area' },
  ],
};

export function getCategoryFromChartType(type: string): ChartCategory {
  if (type === 'scatter') return 'line';
  if (type === 'pie') return 'pie';
  if (type === 'bar') return 'bar';
  if (type === 'area') return 'area';
  return 'line';
}

export function getDefaultSubtypeForCategory(category: ChartCategory): ChartSubtype {
  switch (category) {
    case 'line': return 'simple-line';
    case 'bar': return 'vertical-bar';
    case 'pie': return 'simple-pie';
    case 'area': return 'simple-area';
    default: return 'simple-line';
  }
}

const INITIAL_SERIES: DataSeries[] = [
  { id: 's1', name: 'Series A', color: '#66FCF1' },
  { id: 's2', name: 'Series B', color: '#a78bfa' },
];

const INITIAL_DATA_POINTS: DataPoint[] = [
  { id: '1', label: 'January', value: 65, values: { s1: 65, s2: 42 } },
  { id: '2', label: 'February', value: 59, values: { s1: 59, s2: 48 } },
  { id: '3', label: 'March', value: 80, values: { s1: 80, s2: 53 } },
  { id: '4', label: 'April', value: 81, values: { s1: 81, s2: 61 } },
  { id: '5', label: 'May', value: 74, values: { s1: 74, s2: 58 } },
];

const INITIAL_FLOATING_METRICS: FloatingMetric[] = [
  {
    id: '1',
    label: 'Growth',
    value: '+24.8%',
    autoCalculate: true,
    position: 'right',
    calcType: 'growth',
    seriesId: 's1',
  },
];

const INITIAL_NUMBER_FORMAT: NumberFormatSettings = {
  prefix: '',
  suffix: '',
  decimals: 'auto',
};

const INITIAL_REFERENCE_LINES: ReferenceLine[] = [
  {
    id: 'ref-avg',
    type: 'average',
    label: 'Avg',
    value: 0,
    color: '#f59e0b',
    enabled: false,
  },
];

const INITIAL_STYLE: ChartStyleSettings = {
  primaryColor: '#66FCF1',
  gridStyle: 'all',
  theme: 'dark',
  legendPosition: 'top',
  showGridLines: true,
  backgroundGlow: true,
  neonGlow: true,
  chartBackground: '#0B0C10',
  showFloatingMetrics: true,
  legendText: 'Series A',
  showValueLabels: false,
  showReferenceLines: true,
  transparentBackground: false,
};

interface ChartSnapshot {
  chartType: ChartType;
  chartCategory: ChartCategory;
  chartSubtype: ChartSubtype;
  title: string;
  subtitle: string;
  sourceText: string;
  xAxisLabel: string;
  yAxisLabel: string;
  series: DataSeries[];
  dataPoints: DataPoint[];
  smoothLines: boolean;
  floatingMetrics: FloatingMetric[];
  style: ChartStyleSettings;
  numberFormat: NumberFormatSettings;
  referenceLines: ReferenceLine[];
}

const MAX_HISTORY_ENTRIES = 50;

function encodeState(obj: unknown): string {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

function decodeState<T>(encoded: string): T {
  const binary = atob(encoded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}

export default function App() {
  const [chartType, setChartType] = useState<ChartType>('line');
  const [chartCategory, setChartCategory] = useState<ChartCategory>('line');
  const [chartSubtype, setChartSubtype] = useState<ChartSubtype>('simple-line');
  const [title, setTitle] = useState('Chart Title');
  const [subtitle, setSubtitle] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [xAxisLabel, setXAxisLabel] = useState('Month');
  const [yAxisLabel, setYAxisLabel] = useState('Value');
  const [series, setSeries] = useState<DataSeries[]>(INITIAL_SERIES);
  const [dataPoints, setDataPoints] = useState<DataPoint[]>(INITIAL_DATA_POINTS);
  const [smoothLines, setSmoothLines] = useState(true);
  const [floatingMetrics, setFloatingMetrics] = useState<FloatingMetric[]>(INITIAL_FLOATING_METRICS);
  const [style, setStyle] = useState<ChartStyleSettings>(INITIAL_STYLE);
  const [numberFormat, setNumberFormat] = useState<NumberFormatSettings>(INITIAL_NUMBER_FORMAT);
  const [referenceLines, setReferenceLines] = useState<ReferenceLine[]>(INITIAL_REFERENCE_LINES);

  // Undo / Redo stateless in-memory history (grouped for rapid typing)
  const buildSnapshot = useCallback(
    (): ChartSnapshot => ({
      chartType,
      chartCategory,
      chartSubtype,
      title,
      subtitle,
      sourceText,
      xAxisLabel,
      yAxisLabel,
      series,
      dataPoints,
      smoothLines,
      floatingMetrics,
      style,
      numberFormat,
      referenceLines,
    }),
    [
      chartType,
      chartCategory,
      chartSubtype,
      title,
      subtitle,
      sourceText,
      xAxisLabel,
      yAxisLabel,
      series,
      dataPoints,
      smoothLines,
      floatingMetrics,
      style,
      numberFormat,
      referenceLines,
    ]
  );

  const historyRef = useRef<{
    past: ChartSnapshot[];
    future: ChartSnapshot[];
    current: ChartSnapshot;
    currentKey: string;
    lastCommitAt: number;
    isRestoring: boolean;
    initialized: boolean;
  }>({
    past: [],
    future: [],
    current: {
      chartType: 'line',
      chartCategory: 'line',
      chartSubtype: 'simple-line',
      title: 'Chart Title',
      subtitle: '',
      sourceText: '',
      xAxisLabel: 'Month',
      yAxisLabel: 'Value',
      series: INITIAL_SERIES,
      dataPoints: INITIAL_DATA_POINTS,
      smoothLines: true,
      floatingMetrics: INITIAL_FLOATING_METRICS,
      style: INITIAL_STYLE,
      numberFormat: INITIAL_NUMBER_FORMAT,
      referenceLines: INITIAL_REFERENCE_LINES,
    },
    currentKey: '',
    lastCommitAt: 0,
    isRestoring: false,
    initialized: false,
  });
  const [historyMeta, setHistoryMeta] = useState({ canUndo: false, canRedo: false });

  // UI controls
  const [activeTab, setActiveTab] = useState<'preview' | 'data' | 'style'>('preview');
  const [editorSection, setEditorSection] = useState<'data' | 'style'>('data');
  const [isExporting, setIsExporting] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const [exportPreset, setExportPreset] = useState<ExportAspectPreset>('16:9');
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [showNotification, setShowNotification] = useState<string | null>(null);
  const [previewDims, setPreviewDims] = useState({ width: 960, height: 480 });
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const categoryMenuRef = useRef<HTMLDivElement>(null);

  const isDark = style.theme === 'dark';
  const readableAccent = getReadableAccentColor(style.primaryColor, isDark);

  const handleDimensionsChange = useCallback((dims: { width: number; height: number }) => {
    setPreviewDims(dims);
  }, []);

  const applySnapshot = useCallback((snap: ChartSnapshot) => {
    historyRef.current.isRestoring = true;
    setChartType(snap.chartType);
    setChartCategory(snap.chartCategory);
    setChartSubtype(snap.chartSubtype);
    setTitle(snap.title);
    setSubtitle(snap.subtitle);
    setSourceText(snap.sourceText);
    setXAxisLabel(snap.xAxisLabel);
    setYAxisLabel(snap.yAxisLabel);
    setSeries(snap.series);
    setDataPoints(snap.dataPoints);
    setSmoothLines(snap.smoothLines);
    setFloatingMetrics(snap.floatingMetrics);
    setStyle(snap.style);
    setNumberFormat(snap.numberFormat);
    setReferenceLines(snap.referenceLines);
  }, []);

  // Track changes into history stack (groups rapid edits within 450ms)
  useEffect(() => {
    const snap = buildSnapshot();
    const key = JSON.stringify(snap);
    const h = historyRef.current;

    if (!h.initialized) {
      h.current = snap;
      h.currentKey = key;
      h.initialized = true;
      return;
    }

    if (h.isRestoring) {
      h.current = snap;
      h.currentKey = key;
      h.isRestoring = false;
      setHistoryMeta({ canUndo: h.past.length > 0, canRedo: h.future.length > 0 });
      return;
    }

    if (key === h.currentKey) return;

    const now = Date.now();
    const withinBurst = now - h.lastCommitAt < 450 && h.past.length > 0;
    if (!withinBurst) {
      h.past = [...h.past.slice(-(MAX_HISTORY_ENTRIES - 1)), h.current];
      h.lastCommitAt = now;
    }
    h.future = [];
    h.current = snap;
    h.currentKey = key;
    setHistoryMeta({ canUndo: h.past.length > 0, canRedo: false });
  }, [buildSnapshot]);

  const handleUndo = useCallback(() => {
    const h = historyRef.current;
    if (h.past.length === 0) return;
    const previous = h.past[h.past.length - 1];
    h.past = h.past.slice(0, -1);
    h.future = [h.current, ...h.future.slice(0, MAX_HISTORY_ENTRIES - 1)];
    h.lastCommitAt = 0;
    applySnapshot(previous);
    setHistoryMeta({ canUndo: h.past.length > 0, canRedo: h.future.length > 0 });
  }, [applySnapshot]);

  const handleRedo = useCallback(() => {
    const h = historyRef.current;
    if (h.future.length === 0) return;
    const next = h.future[0];
    h.future = h.future.slice(1);
    h.past = [...h.past.slice(-(MAX_HISTORY_ENTRIES - 1)), h.current];
    h.lastCommitAt = 0;
    applySnapshot(next);
    setHistoryMeta({ canUndo: h.past.length > 0, canRedo: h.future.length > 0 });
  }, [applySnapshot]);

  // Global keyboard shortcuts for Undo / Redo (ignore while typing in form controls)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const active = document.activeElement as HTMLElement | null;
      if (
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // Sync theme-class with html tag for Tailwind class-based dark mode
  useEffect(() => {
    const rootElement = document.documentElement;
    if (style.theme === 'dark') {
      rootElement.classList.add('dark');
    } else {
      rootElement.classList.remove('dark');
    }
  }, [style.theme]);

  // Close export popover on outside click
  useEffect(() => {
    if (!isExportMenuOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [isExportMenuOpen]);

  // Close chart category dropdown on outside click or Escape
  useEffect(() => {
    if (!isCategoryMenuOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(e.target as Node)) {
        setIsCategoryMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCategoryMenuOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isCategoryMenuOpen]);

  const triggerNotification = (message: string) => {
    setShowNotification(message);
    setTimeout(() => {
      setShowNotification(null);
    }, 2800);
  };

  const getExportSize = () => {
    const presetObj = EXPORT_ASPECT_PRESETS.find((p) => p.id === exportPreset) || EXPORT_ASPECT_PRESETS[0];
    return presetObj.getSize(previewDims.width, previewDims.height);
  };

  const handleExport = async (format: 'png' | 'jpg' | 'svg') => {
    setIsExporting(true);
    setIsExportMenuOpen(false);
    const { width, height } = getExportSize();
    triggerNotification(`Exporting ${format.toUpperCase()} (${width}×${height})...`);
    try {
      await exportSVGToImage('svg-chart-container', {
        width,
        height,
        fileName: `dataglyph-${chartSubtype}`,
        format,
        backgroundColor: style.chartBackground,
        transparent: format === 'png' && Boolean(style.transparentBackground),
      });
      triggerNotification(`${format.toUpperCase()} downloaded (${width}×${height}).`);
    } catch (err) {
      console.error(err);
      triggerNotification(`Failed to export ${format.toUpperCase()}.`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyImage = async () => {
    setIsExporting(true);
    setIsExportMenuOpen(false);
    const { width, height } = getExportSize();
    try {
      await copySVGToClipboard('svg-chart-container', {
        width,
        height,
        backgroundColor: style.chartBackground,
        transparent: Boolean(style.transparentBackground),
      });
      triggerNotification('Chart image copied to clipboard!');
    } catch (err) {
      console.error(err);
      triggerNotification('Clipboard copy unavailable — use PNG download instead.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportCSV = (result: ParsedCSVResult, axisHints?: { x?: string; y?: string }) => {
    setSeries(result.series);
    setDataPoints(result.dataPoints);
    if (result.series[0]) {
      setStyle((prev) => ({
        ...prev,
        primaryColor: result.series[0].color,
        legendText: result.series[0].name,
      }));
    }
    if (axisHints?.x) setXAxisLabel(axisHints.x);
    if (axisHints?.y) setYAxisLabel(axisHints.y);
    triggerNotification(
      `Imported ${result.dataPoints.length} rows × ${result.series.length} series.`
    );
  };

  const handleReset = () => {
    setTitle('Chart Title');
    setSubtitle('');
    setSourceText('');
    setXAxisLabel('Month');
    setYAxisLabel('Value');
    setSeries(INITIAL_SERIES);
    setDataPoints(INITIAL_DATA_POINTS);
    setChartType('line');
    setChartCategory('line');
    setChartSubtype('simple-line');
    setSmoothLines(true);
    setFloatingMetrics(INITIAL_FLOATING_METRICS);
    setStyle(INITIAL_STYLE);
    setNumberFormat(INITIAL_NUMBER_FORMAT);
    setReferenceLines(INITIAL_REFERENCE_LINES);
    triggerNotification('Chart reset to factory defaults.');
  };

  const handleShare = () => {
    try {
      const dataState = {
        chartType,
        chartCategory,
        chartSubtype,
        title,
        subtitle,
        sourceText,
        xAxisLabel,
        yAxisLabel,
        series,
        dataPoints,
        style,
        floatingMetrics,
        smoothLines,
        numberFormat,
        referenceLines,
      };
      const serialized = encodeState(dataState);
      const shareUrl = `${window.location.origin}${window.location.pathname}?state=${encodeURIComponent(serialized)}`;
      navigator.clipboard.writeText(shareUrl);
      setIsCopied(true);
      triggerNotification('Config URL copied! Share it with others.');
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      navigator.clipboard.writeText(window.location.href);
      triggerNotification('URL copied successfully.');
    }
  };

  // Recover shared state from URL on mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const stateParam = params.get('state');
      if (!stateParam) return;
      const decoded = decodeState<any>(stateParam);
      historyRef.current.isRestoring = true;
      if (decoded.title) setTitle(decoded.title);
      if (typeof decoded.subtitle === 'string') setSubtitle(decoded.subtitle);
      if (typeof decoded.sourceText === 'string') setSourceText(decoded.sourceText);
      if (decoded.xAxisLabel) setXAxisLabel(decoded.xAxisLabel);
      if (decoded.yAxisLabel) setYAxisLabel(decoded.yAxisLabel);
      if (typeof decoded.smoothLines === 'boolean') setSmoothLines(decoded.smoothLines);
      if (decoded.style) setStyle((prev) => ({ ...prev, ...decoded.style }));
      if (decoded.numberFormat) {
        setNumberFormat((prev) => ({ ...prev, ...decoded.numberFormat }));
      }
      if (Array.isArray(decoded.referenceLines)) {
        setReferenceLines(decoded.referenceLines);
      }

      if (Array.isArray(decoded.series) && decoded.series.length > 0) {
        setSeries(decoded.series);
      }
      if (Array.isArray(decoded.dataPoints) && decoded.dataPoints.length > 0) {
        const primaryId = decoded.series?.[0]?.id || 's1';
        setDataPoints(
          decoded.dataPoints.map((dp: DataPoint) => ({
            ...dp,
            values: dp.values || { [primaryId]: dp.value },
          }))
        );
      }

      let recoveredCategory: ChartCategory = 'line';
      if (decoded.chartCategory) {
        recoveredCategory = decoded.chartCategory as ChartCategory;
      } else if (decoded.chartType) {
        recoveredCategory = getCategoryFromChartType(decoded.chartType);
      }
      setChartCategory(recoveredCategory);

      const recoveredSubtype: ChartSubtype = decoded.chartSubtype
        ? (decoded.chartSubtype as ChartSubtype)
        : getDefaultSubtypeForCategory(recoveredCategory);
      setChartSubtype(recoveredSubtype);
      setChartType(decoded.chartType || (recoveredCategory as ChartType));

      if (Array.isArray(decoded.floatingMetrics)) {
        setFloatingMetrics(decoded.floatingMetrics);
      } else if (decoded.metric) {
        setFloatingMetrics([
          {
            id: '1',
            label: decoded.metric.label || 'Growth',
            value: decoded.metric.value || '+24.8%',
            autoCalculate: decoded.metric.autoCalculate ?? true,
            position: 'right',
          },
        ]);
      }
      triggerNotification('State recovered from query URL.');
    } catch {
      // Ignore invalid URL payloads
    }
  }, []);

  const currentExportDims = getExportSize();

  return (
    <div
      className={`min-h-screen font-sans flex flex-col transition-all duration-300 relative select-none pb-26 md:pb-10 ${
        isDark ? 'elegant-dark-radial text-[#C5C6C7]' : 'bg-[#f4f6fb] text-[#131b2e]'
      }`}
    >
      {/* Top Application Bar */}
      <header
        className="h-16 border-b shrink-0 flex items-center justify-between px-4 md:px-8 backdrop-blur-xl z-40 sticky top-0 transition-colors"
        style={{
          borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
          backgroundColor: isDark ? 'rgba(17, 24, 39, 0.78)' : 'rgba(255, 255, 255, 0.82)',
        }}
      >
        {/* Brand Information */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center border"
            style={{
              backgroundColor: `${readableAccent}18`,
              borderColor: `${readableAccent}44`,
              boxShadow: isDark ? `0 0 10px ${style.primaryColor}25` : 'none',
            }}
          >
            <TrendingUp size={16} style={{ color: readableAccent }} />
          </div>
          <div>
            <span
              className="text-lg font-black tracking-tight uppercase text-slate-900 dark:text-white"
              style={{ fontFamily: 'Hanken Grotesk' }}
            >
              Dataglyph
            </span>
          </div>
        </div>

        {/* Global Control Hub */}
        <div className="flex items-center gap-1.5 md:gap-2.5">
          {/* Mode toggle */}
          <button
            type="button"
            onClick={() =>
              setStyle((prev) => {
                const nextTheme = prev.theme === 'dark' ? 'light' : 'dark';
                return {
                  ...prev,
                  theme: nextTheme,
                  chartBackground: nextTheme === 'light' ? '#ffffff' : '#0B0C10',
                };
              })
            }
            className="p-1.5 rounded-lg border border-slate-300/80 dark:border-white/10 hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 transition-all cursor-pointer mr-1 md:mr-2"
            title="Toggle Light/Dark Theme"
          >
            {isDark ? <Sun size={14} /> : <Moon size={14} />}
          </button>

          {/* Chart Category Dropdown selector */}
          <div className="relative" ref={categoryMenuRef}>
            {(() => {
              const categoryOptions: { value: ChartCategory; label: string }[] = [
                { value: 'line', label: 'Line Graph' },
                { value: 'area', label: 'Area Graph' },
                { value: 'bar', label: 'Bar Graph' },
                { value: 'pie', label: 'Pie Chart' },
              ];
              const currentLabel =
                categoryOptions.find((o) => o.value === chartCategory)?.label || 'Line Graph';

              return (
                <>
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={isCategoryMenuOpen}
                    onClick={() => setIsCategoryMenuOpen((open) => !open)}
                    className="inline-flex items-center justify-between gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-100/85 dark:bg-amber-500/12 border border-amber-400/60 dark:border-amber-500/30 text-amber-950 dark:text-amber-100 hover:bg-amber-200/70 dark:hover:bg-amber-500/20 focus:outline-none focus:ring-2 focus:ring-amber-500/35 transition-all cursor-pointer whitespace-nowrap shadow-xs"
                  >
                    <span>{currentLabel}</span>
                    <ChevronDown
                      size={13}
                      className={`shrink-0 text-amber-700 dark:text-amber-400 transition-transform duration-150 ${
                        isCategoryMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isCategoryMenuOpen && (
                    <ul
                      role="listbox"
                      aria-label="Chart Category"
                      className={`absolute left-0 mt-2 min-w-[160px] rounded-xl border shadow-2xl p-1.5 z-50 space-y-0.5 ${
                        isDark
                          ? 'bg-[#0f172a] border-white/15 text-slate-100'
                          : 'bg-white border-slate-200 text-slate-900'
                      }`}
                    >
                      {categoryOptions.map((option) => {
                        const isSelected = option.value === chartCategory;
                        return (
                          <li key={option.value} role="option" aria-selected={isSelected}>
                            <button
                              type="button"
                              onClick={() => {
                                setChartCategory(option.value);
                                const subs = CHART_SUBTYPES[option.value];
                                if (subs && subs.length > 0) {
                                  setChartSubtype(subs[0].value);
                                }
                                setChartType(option.value as ChartType);
                                setIsCategoryMenuOpen(false);
                              }}
                              className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                isSelected
                                  ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-950 dark:text-amber-100'
                                  : 'hover:bg-slate-100 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              <span>{option.label}</span>
                              {isSelected && (
                                <Check size={13} className="shrink-0 text-amber-600 dark:text-amber-400" />
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </>
              );
            })()}
          </div>

          {/* Export Popover (PNG, JPG, SVG, Copy Image, Aspect Ratio Presets) */}
          <div className="relative" ref={exportMenuRef}>
            <button
              type="button"
              disabled={isExporting}
              onClick={() => setIsExportMenuOpen((v) => !v)}
              className="px-2.5 md:px-3 py-1.5 text-xs font-bold rounded-lg border flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50"
              style={{
                backgroundColor: `${readableAccent}18`,
                borderColor: `${readableAccent}55`,
                color: readableAccent,
              }}
              title="Export chart as PNG, JPG, SVG, or copy to clipboard"
            >
              <Download size={13} />
              <span className="hidden sm:inline">Export</span>
              <ChevronDown size={12} />
            </button>

            {isExportMenuOpen && (
              <div
                className={`absolute right-0 mt-2 w-64 rounded-2xl border shadow-2xl p-3 z-50 space-y-3 ${
                  isDark
                    ? 'bg-[#0f172a] border-white/15 text-slate-100'
                    : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Aspect Ratio
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      {currentExportDims.width}×{currentExportDims.height}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {EXPORT_ASPECT_PRESETS.map((preset) => {
                      const active = exportPreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setExportPreset(preset.id)}
                          className={`py-1.5 rounded-lg text-[10px] font-mono font-bold border transition-all cursor-pointer ${
                            active
                              ? ''
                              : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
                          }`}
                          style={
                            active
                              ? {
                                  backgroundColor: `${readableAccent}20`,
                                  borderColor: readableAccent,
                                  color: readableAccent,
                                }
                              : undefined
                          }
                          title={`${preset.label} (${preset.dimensionsLabel})`}
                        >
                          {preset.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-200 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => handleExport('png')}
                    className="py-2 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-bold flex flex-col items-center gap-0.5 cursor-pointer transition-colors"
                  >
                    <Download size={13} />
                    <span>PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('jpg')}
                    className="py-2 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-bold flex flex-col items-center gap-0.5 cursor-pointer transition-colors"
                  >
                    <Download size={13} />
                    <span>JPG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('svg')}
                    className="py-2 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-bold flex flex-col items-center gap-0.5 cursor-pointer transition-colors"
                  >
                    <FileCode2 size={13} />
                    <span>SVG</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyImage}
                  className="w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: readableAccent,
                    color: '#ffffff',
                  }}
                >
                  <Copy size={13} /> Copy PNG to Clipboard
                </button>
              </div>
            )}
          </div>

          <div className="h-5 w-px bg-slate-300 dark:bg-white/10 hidden sm:block"></div>

          {/* Quick Actions */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!historyMeta.canUndo}
              className="p-1.5 border border-slate-300/70 dark:border-white/10 hover:bg-slate-200/70 dark:hover:bg-white/10 rounded-lg text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-all flex items-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent"
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
            >
              <Undo2 size={13} />
            </button>

            <button
              type="button"
              onClick={handleRedo}
              disabled={!historyMeta.canRedo}
              className="p-1.5 border border-slate-300/70 dark:border-white/10 hover:bg-slate-200/70 dark:hover:bg-white/10 rounded-lg text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-all flex items-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent"
              title="Redo (Ctrl+Shift+Z)"
              aria-label="Redo"
            >
              <Redo2 size={13} />
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="p-1.5 md:px-2.5 md:py-1.5 border border-slate-300/70 dark:border-white/10 hover:bg-slate-200/70 dark:hover:bg-white/10 rounded-lg text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-all flex items-center gap-1 text-xs font-semibold cursor-pointer"
              title="Share visual configs"
            >
              {isCopied ? <Check size={13} className="text-emerald-500" /> : <Share2 size={13} />}
              <span className="hidden lg:inline">{isCopied ? 'Copied' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="p-1.5 md:px-2.5 md:py-1.5 border border-slate-300/70 dark:border-white/10 hover:bg-slate-200/70 dark:hover:bg-white/10 rounded-lg text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-all flex items-center gap-1 text-xs font-semibold cursor-pointer"
              title="Reset defaults"
            >
              <RotateCcw size={13} />
              <span className="hidden lg:inline">Reset</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Core Editor Section Splitter */}
      <main className="flex-grow flex flex-col md:flex-row overflow-hidden relative">
        {/* Left Container: Chart Preview Frame */}
        <section
          className={`flex-grow h-full p-4 md:p-8 flex flex-col gap-6 select-none ${
            activeTab === 'preview' ? 'flex' : 'hidden md:flex'
          }`}
        >
          <div
            className="flex-grow flex flex-col justify-between p-4 md:p-6 rounded-2xl relative transition-all shadow-sm"
            style={{
              background: isDark ? 'rgba(31, 40, 51, 0.45)' : 'rgba(255, 255, 255, 0.92)',
              backdropFilter: 'blur(16px)',
              border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.08)'}`,
            }}
          >
            <div className="flex-grow flex items-center justify-center">
              <ChartRenderer
                chartType={chartType}
                chartCategory={chartCategory}
                chartSubtype={chartSubtype}
                title={title}
                subtitle={subtitle}
                sourceText={sourceText}
                xAxisLabel={xAxisLabel}
                yAxisLabel={yAxisLabel}
                dataPoints={dataPoints}
                series={series}
                style={style}
                numberFormat={numberFormat}
                referenceLines={referenceLines}
                floatingMetrics={floatingMetrics}
                smoothLines={smoothLines}
                aspectPreset={exportPreset}
                onDimensionsChange={handleDimensionsChange}
              />
            </div>
          </div>
        </section>

        {/* Right Container: Sidebar Controller */}
        <aside
          className={`w-full md:w-[370px] bg-white/90 dark:bg-slate-900/60 border-l border-slate-200 dark:border-white/10 flex-col transition-all duration-300 relative shrink-0 ${
            activeTab === 'preview' ? 'hidden md:flex' : 'flex'
          }`}
        >
          <SidebarEditor
            chartType={chartType}
            setChartType={setChartType}
            chartSubtype={chartSubtype}
            setChartSubtype={setChartSubtype}
            subtypeOptions={CHART_SUBTYPES[chartCategory]}
            title={title}
            setTitle={setTitle}
            subtitle={subtitle}
            setSubtitle={setSubtitle}
            sourceText={sourceText}
            setSourceText={setSourceText}
            xAxisLabel={xAxisLabel}
            setXAxisLabel={setXAxisLabel}
            yAxisLabel={yAxisLabel}
            setYAxisLabel={setYAxisLabel}
            dataPoints={dataPoints}
            setDataPoints={setDataPoints}
            series={series}
            setSeries={setSeries}
            floatingMetrics={floatingMetrics}
            setFloatingMetrics={setFloatingMetrics}
            style={style}
            setStyle={setStyle}
            numberFormat={numberFormat}
            setNumberFormat={setNumberFormat}
            referenceLines={referenceLines}
            setReferenceLines={setReferenceLines}
            smoothLines={smoothLines}
            setSmoothLines={setSmoothLines}
            activeSection={editorSection}
            setActiveSection={setEditorSection}
            onOpenCsvModal={() => setIsCsvModalOpen(true)}
          />
        </aside>

        {/* Mobile Bottom Tab Nav */}
        <nav
          className="md:hidden fixed bottom-10 left-0 right-0 z-50 h-16 flex justify-around items-center backdrop-blur-xl border-t bg-white/95 dark:bg-slate-950/95 border-slate-200 dark:border-white/10 pb-2"
        >
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className="flex flex-col items-center justify-center p-2 transition-all cursor-pointer"
            style={{ color: activeTab === 'preview' ? readableAccent : undefined }}
          >
            <Eye size={16} />
            <span className="text-[9px] font-mono font-medium mt-1">Preview</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('data');
              setEditorSection('data');
            }}
            className="flex flex-col items-center justify-center p-2 transition-all cursor-pointer"
            style={{
              color: activeTab === 'data' && editorSection === 'data' ? readableAccent : undefined,
            }}
          >
            <Database size={16} />
            <span className="text-[9px] font-mono font-medium mt-1">Data Input</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('style');
              setEditorSection('style');
            }}
            className="flex flex-col items-center justify-center p-2 transition-all cursor-pointer"
            style={{
              color: activeTab === 'style' && editorSection === 'style' ? readableAccent : undefined,
            }}
          >
            <Palette size={16} />
            <span className="text-[9px] font-mono font-medium mt-1">Visual Style</span>
          </button>
        </nav>
      </main>

      {/* Fixed Status Footer Band */}
      <footer
        className="fixed bottom-0 left-0 right-0 h-10 border-t flex items-center justify-between px-4 md:px-8 text-[10px] font-mono tracking-wider backdrop-blur-xl z-50 transition-colors duration-300"
        style={{
          borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.08)',
          backgroundColor: isDark ? 'rgba(11, 12, 16, 0.88)' : 'rgba(255, 255, 255, 0.88)',
          color: isDark ? 'rgba(197, 198, 199, 0.6)' : 'rgba(19, 27, 46, 0.7)',
        }}
      >
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="font-bold text-emerald-600 dark:text-emerald-400">LIVE PREVIEW</span>
          <span className="opacity-40">|</span>
          <span className="font-semibold text-slate-700 dark:text-slate-300">Dataglyph canvas</span>
          <span className="opacity-40">|</span>
          <span>
            created by <span className="font-bold dark:text-white text-slate-900">Samwaran</span>
          </span>
        </div>
      </footer>

      {/* CSV Import / Paste Modal */}
      <CsvImportModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        onImport={handleImportCSV}
        currentSeries={series}
        currentDataPoints={dataPoints}
        primaryColor={style.primaryColor}
        isDark={isDark}
      />

      {/* Ambient Background Glow */}
      <div className="fixed inset-0 pointer-events-none z-[-1] overflow-hidden opacity-10 dark:opacity-[0.14] transition-all">
        <div
          className="absolute top-[-10%] right-[-5%] w-[45vw] h-[45vw] rounded-full blur-[140px] animate-pulse-glow"
          style={{ backgroundColor: style.primaryColor }}
        ></div>
        <div className="absolute bottom-[-10%] left-[-5%] w-[35vw] h-[35vw] rounded-full bg-[#4cd7f6]/40 blur-[120px]"></div>
      </div>

      {/* Toast Notification Box */}
      {showNotification && (
        <div className="fixed bottom-28 md:bottom-14 right-6 bg-slate-900/95 text-white border border-white/15 px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-2xl z-50 text-xs font-semibold">
          <Sparkle size={12} className="text-[#4cd7f6]" />
          <span>{showNotification}</span>
        </div>
      )}
    </div>
  );
}
