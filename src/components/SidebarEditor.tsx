import React from 'react';
import {
  ChartType,
  ChartSubtype,
  DataPoint,
  DataSeries,
  ChartStyleSettings,
  GridStyle,
  LegendPosition,
  FloatingMetric,
  NumberFormatSettings,
  NumberDecimalMode,
  ReferenceLine,
  ReferenceLineType,
  isMultiSeriesSubtype,
  getPointValue,
} from '../types';
import {
  PRIMARY_PALETTES,
  THEME_PRESETS,
  SERIES_DEFAULT_COLORS,
  getReadableAccentColor,
  formatValueWithUnits,
} from '../utils/chartHelpers';
import {
  Plus,
  Trash2,
  LayoutGrid,
  BarChart2,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Layers,
  FileSpreadsheet,
  Minus,
  Hash,
  Check,
} from 'lucide-react';

interface SidebarEditorProps {
  chartType: ChartType;
  setChartType: (type: ChartType) => void;
  chartSubtype?: ChartSubtype;
  setChartSubtype?: (subtype: ChartSubtype) => void;
  subtypeOptions?: { value: ChartSubtype; label: string }[];
  title: string;
  setTitle: (t: string) => void;
  subtitle: string;
  setSubtitle: (s: string) => void;
  sourceText: string;
  setSourceText: (s: string) => void;
  xAxisLabel: string;
  setXAxisLabel: (l: string) => void;
  yAxisLabel: string;
  setYAxisLabel: (l: string) => void;
  dataPoints: DataPoint[];
  setDataPoints: React.Dispatch<React.SetStateAction<DataPoint[]>>;
  series: DataSeries[];
  setSeries: React.Dispatch<React.SetStateAction<DataSeries[]>>;
  floatingMetrics: FloatingMetric[];
  setFloatingMetrics: React.Dispatch<React.SetStateAction<FloatingMetric[]>>;
  style: ChartStyleSettings;
  setStyle: React.Dispatch<React.SetStateAction<ChartStyleSettings>>;
  numberFormat: NumberFormatSettings;
  setNumberFormat: React.Dispatch<React.SetStateAction<NumberFormatSettings>>;
  referenceLines: ReferenceLine[];
  setReferenceLines: React.Dispatch<React.SetStateAction<ReferenceLine[]>>;
  smoothLines: boolean;
  setSmoothLines: (s: boolean) => void;
  activeSection: 'data' | 'style';
  setActiveSection: (sec: 'data' | 'style') => void;
  onOpenCsvModal: () => void;
}

export default function SidebarEditor({
  chartSubtype = 'simple-line',
  setChartSubtype,
  subtypeOptions = [],
  title,
  setTitle,
  subtitle,
  setSubtitle,
  sourceText,
  setSourceText,
  xAxisLabel,
  setXAxisLabel,
  yAxisLabel,
  setYAxisLabel,
  dataPoints,
  setDataPoints,
  series,
  setSeries,
  floatingMetrics,
  setFloatingMetrics,
  style,
  setStyle,
  numberFormat,
  setNumberFormat,
  referenceLines,
  setReferenceLines,
  smoothLines,
  setSmoothLines,
  activeSection,
  setActiveSection,
  onOpenCsvModal,
}: SidebarEditorProps) {
  const [isFloatingMetricsExpanded, setIsFloatingMetricsExpanded] = React.useState(false);
  const [isReferenceLinesExpanded, setIsReferenceLinesExpanded] = React.useState(false);
  const [isNumberFormatExpanded, setIsNumberFormatExpanded] = React.useState(true);
  const [isSeriesExpanded, setIsSeriesExpanded] = React.useState(true);
  const [isDataPointsExpanded, setIsDataPointsExpanded] = React.useState(true);
  const [isTypeMenuOpen, setIsTypeMenuOpen] = React.useState(false);
  const typeMenuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!isTypeMenuOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (typeMenuRef.current && !typeMenuRef.current.contains(e.target as Node)) {
        setIsTypeMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsTypeMenuOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isTypeMenuOpen]);

  const isDark = style.theme === 'dark';
  const readableAccent = getReadableAccentColor(style.primaryColor, isDark);
  const multiActive = isMultiSeriesSubtype(chartSubtype);
  const primarySeriesId = series[0]?.id || 's1';

  // Add a new data series (up to 6)
  const handleAddSeries = () => {
    if (series.length >= 6) return;
    const nextIdx = series.length;
    const newId = `s-${Date.now()}`;
    const newColor = SERIES_DEFAULT_COLORS[nextIdx % SERIES_DEFAULT_COLORS.length];
    const newName = `Series ${String.fromCharCode(65 + nextIdx)}`;

    setSeries((prev) => [...prev, { id: newId, name: newName, color: newColor }]);
    setDataPoints((prev) =>
      prev.map((dp) => {
        const base = getPointValue(dp, primarySeriesId, true);
        const suggested = Math.max(0, Math.round(base * (0.65 + Math.random() * 0.35)));
        return {
          ...dp,
          values: { ...(dp.values || { [primarySeriesId]: dp.value }), [newId]: suggested },
        };
      })
    );
  };

  const handleRemoveSeries = (id: string) => {
    if (series.length <= 1) return;
    const remaining = series.filter((s) => s.id !== id);
    const nextPrimaryId = remaining[0].id;
    setSeries(remaining);
    setDataPoints((prev) =>
      prev.map((dp) => {
        const nextValues = { ...(dp.values || {}) };
        delete nextValues[id];
        return {
          ...dp,
          value: nextValues[nextPrimaryId] ?? dp.value,
          values: nextValues,
        };
      })
    );
  };

  const handleSeriesNameChange = (id: string, name: string) => {
    setSeries((prev) => prev.map((s) => (s.id === id ? { ...s, name } : s)));
  };

  const handleSeriesColorChange = (id: string, color: string) => {
    setSeries((prev) => prev.map((s) => (s.id === id ? { ...s, color } : s)));
    if (id === primarySeriesId) {
      setStyle((prev) => ({ ...prev, primaryColor: color }));
    }
  };

  // Add new blank data point with values for every series
  const handleAddPoint = () => {
    const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const nextIndex = dataPoints.length;
    const nextLabel = MONTHS[nextIndex % 12];
    const nextValues: Record<string, number> = {};

    series.forEach((s, idx) => {
      const lastPoint = dataPoints[dataPoints.length - 1];
      const lastVal = lastPoint ? getPointValue(lastPoint, s.id, idx === 0) : 60;
      nextValues[s.id] = Math.max(0, Math.round(lastVal + (Math.random() * 24 - 12)));
    });

    const newPoint: DataPoint = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(7),
      label: nextLabel,
      value: nextValues[primarySeriesId] ?? 0,
      values: nextValues,
    };
    setDataPoints((prev) => [...prev, newPoint]);
  };

  const handleRemovePoint = (id: string) => {
    if (dataPoints.length <= 2) return;
    setDataPoints((prev) => prev.filter((p) => p.id !== id));
  };

  const handleLabelChange = (id: string, newLabel: string) => {
    setDataPoints((prev) =>
      prev.map((p) => (p.id === id ? { ...p, label: newLabel } : p))
    );
  };

  const handleSeriesValueChange = (pointId: string, seriesId: string, valString: string) => {
    const parsedVal = parseFloat(valString);
    const value = Number.isNaN(parsedVal) ? 0 : parsedVal;
    const isPrimary = seriesId === primarySeriesId;
    setDataPoints((prev) =>
      prev.map((p) => {
        if (p.id !== pointId) return p;
        const nextValues = { ...(p.values || { [primarySeriesId]: p.value }), [seriesId]: value };
        return {
          ...p,
          value: isPrimary ? value : p.value,
          values: nextValues,
        };
      })
    );
  };

  const handlePresetThemeChange = (hexBg: string) => {
    const preset = THEME_PRESETS.find((t) => t.value === hexBg);
    if (!preset) return;
    setStyle((prev) => ({
      ...prev,
      chartBackground: preset.value,
    }));
  };

  const inputClass =
    'w-full bg-white dark:bg-[#0f172a]/70 border border-slate-300/80 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-purple-500/60 focus:ring-1 focus:ring-purple-500/40 transition-all text-slate-900 dark:text-slate-100 font-medium';
  const selectClass =
    'w-full bg-white dark:bg-[#0f172a]/80 border border-slate-300/80 dark:border-white/10 focus:border-purple-500/60 rounded-lg px-2 py-1 text-xs text-slate-900 dark:text-slate-100 focus:outline-none';
  const optionClass = 'bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100';
  const sectionLabelClass = 'text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-bold';

  return (
    <aside className="w-full flex flex-col h-full overflow-hidden">
      {/* Editor top tabs */}
      <div className="flex border-b border-slate-200 dark:border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => setActiveSection('data')}
          className={`flex-1 py-3.5 text-xs uppercase tracking-wider font-bold transition-all duration-200 relative cursor-pointer ${
            activeSection === 'data' ? '' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
          style={{
            color: activeSection === 'data' ? readableAccent : undefined,
          }}
        >
          Data Settings
          {activeSection === 'data' && (
            <span
              className="absolute bottom-0 left-0 right-0 h-0.5"
              style={{ backgroundColor: readableAccent }}
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('style')}
          className={`flex-1 py-3.5 text-xs uppercase tracking-wider font-bold transition-all duration-200 relative cursor-pointer ${
            activeSection === 'style' ? '' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
          style={{
            color: activeSection === 'style' ? readableAccent : undefined,
          }}
        >
          Visual Style
          {activeSection === 'style' && (
            <span
              className="absolute bottom-0 left-0 right-0 h-0.5"
              style={{ backgroundColor: readableAccent }}
            />
          )}
        </button>
      </div>

      {/* Main Settings Scroll Area */}
      <div className="flex-grow overflow-y-auto p-4 md:p-5 custom-scrollbar space-y-5">
        {activeSection === 'data' ? (
          <>
            {/* Section: Chart Settings */}
            <div className="space-y-3.5">
              <h3 className="text-xs uppercase tracking-widest font-bold text-slate-600 dark:text-slate-400 flex items-center gap-2">
                <LayoutGrid size={13} style={{ color: readableAccent }} />
                Chart Settings
              </h3>

              <div className="space-y-3">
                {subtypeOptions.length > 0 && setChartSubtype && (
                  <div className="space-y-1 relative" ref={typeMenuRef}>
                    <label className={sectionLabelClass}>Type</label>
                    <button
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={isTypeMenuOpen}
                      onClick={() => setIsTypeMenuOpen((open) => !open)}
                      className="w-full inline-flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-[#0f172a]/80 border border-slate-300/80 dark:border-white/10 text-slate-900 dark:text-slate-100 hover:border-slate-400 dark:hover:border-white/20 focus:outline-none focus:ring-2 focus:ring-purple-500/35 transition-all cursor-pointer"
                    >
                      <span className="truncate">
                        {subtypeOptions.find((opt) => opt.value === chartSubtype)?.label ||
                          subtypeOptions[0].label}
                      </span>
                      <ChevronDown
                        size={13}
                        className={`shrink-0 text-slate-500 dark:text-slate-400 transition-transform duration-150 ${
                          isTypeMenuOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isTypeMenuOpen && (
                      <ul
                        role="listbox"
                        aria-label="Chart Type"
                        className="absolute left-0 right-0 mt-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0f172a] shadow-2xl p-1.5 z-40 space-y-0.5 max-h-60 overflow-y-auto"
                      >
                        {subtypeOptions.map((option) => {
                          const isSelected = option.value === chartSubtype;
                          return (
                            <li key={option.value} role="option" aria-selected={isSelected}>
                              <button
                                type="button"
                                onClick={() => {
                                  setChartSubtype(option.value);
                                  setIsTypeMenuOpen(false);
                                }}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-left ${
                                  isSelected
                                    ? 'text-slate-950 dark:text-white'
                                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                                }`}
                                style={
                                  isSelected
                                    ? {
                                        backgroundColor: `${readableAccent}1f`,
                                        color: readableAccent,
                                      }
                                    : undefined
                                }
                              >
                                <span className="truncate">{option.label}</span>
                                {isSelected && <Check size={13} className="shrink-0" />}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}

                <div className="space-y-1">
                  <label className={sectionLabelClass}>Chart Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className={inputClass}
                    placeholder="E.g., Monthly Traffic Analysis"
                  />
                </div>

                <div className="space-y-1">
                  <label className={sectionLabelClass}>Subtitle</label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    className={inputClass}
                    placeholder="Optional subtitle beneath the title"
                  />
                </div>

                <div className="space-y-1">
                  <label className={sectionLabelClass}>Source Caption</label>
                  <input
                    type="text"
                    value={sourceText}
                    onChange={(e) => setSourceText(e.target.value)}
                    className={inputClass}
                    placeholder="E.g., Source: Internal Analytics 2026"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className={sectionLabelClass}>X-Axis Label</label>
                    <input
                      type="text"
                      value={xAxisLabel}
                      onChange={(e) => setXAxisLabel(e.target.value)}
                      className={inputClass}
                      placeholder="Horizontal label"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className={sectionLabelClass}>Y-Axis Label</label>
                    <input
                      type="text"
                      value={yAxisLabel}
                      onChange={(e) => setYAxisLabel(e.target.value)}
                      className={inputClass}
                      placeholder="Vertical label"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section: Data Series (Multi-Series Manager) */}
            <div className="p-3 bg-slate-100/80 dark:bg-[#171f33]/40 border border-slate-200 dark:border-white/5 rounded-xl space-y-3">
              <div
                className="flex items-center justify-between cursor-pointer select-none group"
                onClick={() => setIsSeriesExpanded(!isSeriesExpanded)}
              >
                <span className="text-[10px] text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white uppercase font-bold tracking-wider flex items-center gap-1.5 transition-colors">
                  <Layers size={12} style={{ color: readableAccent }} />
                  Data Series
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono font-bold">
                    {series.length} {series.length === 1 ? 'series' : 'series'}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {isSeriesExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </span>
                </div>
              </div>

              {isSeriesExpanded && (
                <div className="space-y-2">
                  {!multiActive && series.length > 1 && (
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                      This subtype plots the primary series. Switch to Multiple, Grouped, Stacked, Overlapping, Compound, or Nested to compare all series.
                    </p>
                  )}

                  {series.map((s, idx) => (
                    <div
                      key={s.id}
                      className="flex items-center gap-2 bg-white dark:bg-[#0b1326]/60 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1.5"
                    >
                      <input
                        type="color"
                        value={idx === 0 ? style.primaryColor : s.color}
                        onChange={(e) => handleSeriesColorChange(s.id, e.target.value)}
                        className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
                        title="Series color"
                      />
                      <input
                        type="text"
                        value={s.name}
                        onChange={(e) => handleSeriesNameChange(s.id, e.target.value)}
                        className="flex-grow min-w-0 bg-transparent text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none"
                        placeholder={`Series ${idx + 1}`}
                      />
                      {series.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSeries(s.id)}
                          className="text-slate-400 hover:text-rose-500 p-1 rounded cursor-pointer transition-colors"
                          title="Remove series"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  ))}

                  {series.length < 6 && (
                    <button
                      type="button"
                      onClick={handleAddSeries}
                      className="w-full py-1.5 rounded-lg border border-dashed text-[11px] font-bold hover:bg-slate-200/50 dark:hover:bg-white/5 transition-all flex items-center justify-center gap-1 cursor-pointer"
                      style={{
                        color: readableAccent,
                        borderColor: `${readableAccent}55`,
                      }}
                    >
                      <Plus size={12} /> Add Series
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Section: Data points table + CSV Import */}
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-white/10">
              <div
                className="flex items-center justify-between cursor-pointer select-none group"
                onClick={() => setIsDataPointsExpanded(!isDataPointsExpanded)}
              >
                <h3 className="text-xs uppercase tracking-widest font-bold text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white flex items-center gap-2 transition-colors">
                  <BarChart2 size={13} style={{ color: readableAccent }} />
                  Data Points
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCsvModal();
                    }}
                    className="text-[10px] px-2 py-1 rounded-md border border-slate-300 dark:border-white/10 bg-white dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    title="Paste or upload CSV / TSV data"
                  >
                    <FileSpreadsheet size={11} /> CSV
                  </button>
                  <span className="text-slate-500 dark:text-slate-400">
                    {isDataPointsExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </span>
                </div>
              </div>

              {isDataPointsExpanded && (
                <div className="space-y-2.5">
                  {dataPoints.map((dp, index) => (
                    <div
                      key={dp.id}
                      className="bg-slate-100/80 dark:bg-[#171f33]/45 border border-slate-200 dark:border-white/5 p-2 rounded-xl space-y-2 transition-all hover:border-slate-300 dark:hover:border-white/15"
                    >
                      <div className="flex gap-2 items-center">
                        <div className="flex-shrink-0 w-6 h-6 rounded-md bg-slate-200/80 dark:bg-slate-800 flex items-center justify-center">
                          <span className="text-[9px] font-mono font-bold text-slate-600 dark:text-slate-400">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                        </div>

                        <input
                          type="text"
                          value={dp.label}
                          onChange={(e) => handleLabelChange(dp.id, e.target.value)}
                          className="flex-grow min-w-0 bg-transparent border-none p-0 text-xs text-slate-900 dark:text-slate-100 focus:outline-none font-semibold truncate"
                          placeholder="Label"
                        />

                        {series.length === 1 && (
                          <input
                            type="number"
                            value={getPointValue(dp, primarySeriesId, true)}
                            onChange={(e) =>
                              handleSeriesValueChange(dp.id, primarySeriesId, e.target.value)
                            }
                            className="w-20 bg-white dark:bg-[#0B0C10] border rounded-lg px-2 py-1 text-xs text-right font-mono font-bold focus:outline-none"
                            style={{
                              color: readableAccent,
                              borderColor: `${readableAccent}44`,
                            }}
                            placeholder="Value"
                          />
                        )}

                        <button
                          type="button"
                          onClick={() => handleRemovePoint(dp.id)}
                          disabled={dataPoints.length <= 2}
                          className="text-slate-400 hover:text-rose-500 disabled:opacity-30 disabled:hover:text-slate-400 p-1 rounded cursor-pointer transition-colors shrink-0"
                          title="Delete data point"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

                      {series.length > 1 && (
                        <div className="grid grid-cols-2 gap-1.5 pl-8">
                          {series.map((s, sIdx) => {
                            const sColor = sIdx === 0 ? style.primaryColor : s.color;
                            const sTextColor = getReadableAccentColor(sColor, isDark);
                            return (
                              <div
                                key={`${dp.id}-${s.id}`}
                                className="flex items-center gap-1.5 bg-white dark:bg-[#0B0C10] border border-slate-200 dark:border-white/10 rounded-md px-2 py-1"
                              >
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: sColor }}
                                />
                                <span className="text-[9px] font-medium text-slate-500 dark:text-slate-400 truncate flex-grow">
                                  {s.name}
                                </span>
                                <input
                                  type="number"
                                  value={getPointValue(dp, s.id, sIdx === 0)}
                                  onChange={(e) =>
                                    handleSeriesValueChange(dp.id, s.id, e.target.value)
                                  }
                                  className="w-14 bg-transparent text-right text-[11px] font-mono font-bold focus:outline-none"
                                  style={{ color: sTextColor }}
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={handleAddPoint}
                    className="w-full py-2.5 rounded-xl border border-dashed text-xs font-bold hover:bg-slate-100 dark:hover:bg-white/5 transition-all flex justify-center items-center gap-1.5 cursor-pointer"
                    style={{
                      color: readableAccent,
                      borderColor: `${readableAccent}55`,
                    }}
                  >
                    <Plus size={14} />
                    Add Data Point
                  </button>
                </div>
              )}
            </div>

            {/* Section: Floating Accent Overlays */}
            <div className="p-3.5 bg-slate-100/80 dark:bg-[#171f33]/40 border border-slate-200 dark:border-white/5 rounded-xl space-y-3">
              <div
                className="flex items-center justify-between cursor-pointer select-none group"
                onClick={() => setIsFloatingMetricsExpanded(!isFloatingMetricsExpanded)}
              >
                <span className="text-[10px] text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white uppercase font-bold tracking-wider flex items-center gap-1.5 transition-colors">
                  <Sparkles size={11} style={{ color: readableAccent }} /> Floating Accent Metrics
                </span>
                <div className="flex items-center gap-2">
                  <label
                    className="relative inline-flex items-center cursor-pointer scale-75"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={style.showFloatingMetrics !== false}
                      onChange={(e) =>
                        setStyle((prev) => ({
                          ...prev,
                          showFloatingMetrics: e.target.checked,
                        }))
                      }
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-600 peer-checked:bg-purple-500"></div>
                  </label>
                  <span className="text-slate-500 dark:text-slate-400">
                    {isFloatingMetricsExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </span>
                </div>
              </div>

              {isFloatingMetricsExpanded && (
                <>
                  {style.showFloatingMetrics !== false ? (
                    <div className="space-y-3">
                      {floatingMetrics.map((item, index) => (
                        <div
                          key={item.id}
                          className="p-3 bg-white dark:bg-black/35 rounded-xl border border-slate-200 dark:border-white/5 space-y-2.5"
                        >
                          <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/5 pb-1.5">
                            <span className="text-[9px] font-mono font-bold text-slate-500 dark:text-slate-400">
                              #0{index + 1} Overlay Settings
                            </span>
                            {floatingMetrics.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setFloatingMetrics((prev) => prev.filter((m) => m.id !== item.id))
                                }
                                className="text-slate-400 hover:text-rose-500 rounded p-1 cursor-pointer transition-colors"
                                title="Delete this accent"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <label className="text-[9px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
                                Label text
                              </label>
                              <input
                                type="text"
                                value={item.label}
                                onChange={(e) =>
                                  setFloatingMetrics((prev) =>
                                    prev.map((m) => (m.id === item.id ? { ...m, label: e.target.value } : m))
                                  )
                                }
                                className={inputClass}
                                placeholder="e.g. Growth"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[9px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
                                Placement
                              </label>
                              <select
                                value={
                                  item.position === 'top-left' || item.position === 'bottom-left'
                                    ? 'left'
                                    : item.position === 'top-right' || item.position === 'bottom-right'
                                    ? 'right'
                                    : item.position
                                }
                                onChange={(e) =>
                                  setFloatingMetrics((prev) =>
                                    prev.map((m) =>
                                      m.id === item.id ? { ...m, position: e.target.value as FloatingMetric['position'] } : m
                                    )
                                  )
                                }
                                className={selectClass}
                              >
                                <option value="left" className={optionClass}>Left</option>
                                <option value="center" className={optionClass}>Centre</option>
                                <option value="right" className={optionClass}>Right</option>
                              </select>
                            </div>
                          </div>

                          <div className="space-y-2 pt-0.5">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="checkbox"
                                id={`auto-calc-${item.id}`}
                                checked={item.autoCalculate}
                                onChange={(e) =>
                                  setFloatingMetrics((prev) =>
                                    prev.map((m) =>
                                      m.id === item.id ? { ...m, autoCalculate: e.target.checked } : m
                                    )
                                  )
                                }
                                className="rounded text-purple-500 border-slate-300 dark:border-slate-600 focus:ring-0 scale-90 cursor-pointer"
                              />
                              <label
                                htmlFor={`auto-calc-${item.id}`}
                                className="text-[10px] text-slate-600 dark:text-slate-400 font-semibold cursor-pointer"
                              >
                                Auto-Calculate from data
                              </label>
                            </div>

                            {item.autoCalculate ? (
                              <div className="grid grid-cols-1 gap-2">
                                <div className="space-y-1">
                                  <label className="text-[9px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
                                    Calculation Option
                                  </label>
                                  <select
                                    value={item.calcType || 'growth'}
                                    onChange={(e) =>
                                      setFloatingMetrics((prev) =>
                                        prev.map((m) =>
                                          m.id === item.id
                                            ? { ...m, calcType: e.target.value as FloatingMetric['calcType'] }
                                            : m
                                        )
                                      )
                                    }
                                    className={selectClass}
                                  >
                                    <option value="growth" className={optionClass}>Total Growth / Decline</option>
                                    <option value="avg" className={optionClass}>Mean Average Value</option>
                                    <option value="median" className={optionClass}>Median Value</option>
                                    <option value="mode" className={optionClass}>Mode (Most Frequent)</option>
                                    <option value="stddev" className={optionClass}>Standard Deviation</option>
                                    <option value="avg_change" className={optionClass}>Step-by-Step growth average</option>
                                    <option value="slope" className={optionClass}>Slope of Line (linear trend)</option>
                                    <option value="min" className={optionClass}>Minimum Value</option>
                                    <option value="max" className={optionClass}>Maximum Value</option>
                                    <option value="sum" className={optionClass}>Sum of All Points</option>
                                  </select>
                                </div>

                                {series.length > 1 && (
                                  <div className="space-y-1">
                                    <label className="text-[9px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
                                      Source Series
                                    </label>
                                    <select
                                      value={item.seriesId || primarySeriesId}
                                      onChange={(e) =>
                                        setFloatingMetrics((prev) =>
                                          prev.map((m) =>
                                            m.id === item.id ? { ...m, seriesId: e.target.value } : m
                                          )
                                        )
                                      }
                                      className={selectClass}
                                    >
                                      {series.map((s) => (
                                        <option key={s.id} value={s.id} className={optionClass}>
                                          {s.name}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <label className="text-[9px] text-slate-500 dark:text-slate-400 uppercase font-medium">
                                  Custom value accent string
                                </label>
                                <input
                                  type="text"
                                  value={item.value}
                                  onChange={(e) =>
                                    setFloatingMetrics((prev) =>
                                      prev.map((m) =>
                                        m.id === item.id ? { ...m, value: e.target.value } : m
                                      )
                                    )
                                  }
                                  className={inputClass}
                                  placeholder="e.g. +24.8% or $103k"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() =>
                          setFloatingMetrics((prev) => [
                            ...prev,
                            {
                              id: Math.random().toString(36).substring(7),
                              label: `Metric ${prev.length + 1}`,
                              value: '+15%',
                              autoCalculate: true,
                              position: 'left',
                              calcType: 'avg',
                            },
                          ])
                        }
                        className="w-full py-2 rounded-xl border border-dashed text-xs font-bold hover:bg-slate-200/50 dark:hover:bg-white/5 transition-all flex justify-center items-center gap-1.5 cursor-pointer"
                        style={{
                          color: readableAccent,
                          borderColor: `${readableAccent}55`,
                        }}
                      >
                        <Plus size={13} />
                        Add Floating Accent Metric
                      </button>
                    </div>
                  ) : (
                    <div className="text-center py-4 bg-white/60 dark:bg-black/15 rounded-xl border border-dashed border-slate-300 dark:border-white/5">
                      <p className="text-[11px] text-slate-500 font-medium">
                        Accent indicators are turned off
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Section: Reference Lines (Average, Median, Trendline, Custom) */}
            <div className="p-3.5 bg-slate-100/80 dark:bg-[#171f33]/40 border border-slate-200 dark:border-white/5 rounded-xl space-y-3">
              <div
                className="flex items-center justify-between cursor-pointer select-none group"
                onClick={() => setIsReferenceLinesExpanded(!isReferenceLinesExpanded)}
              >
                <span className="text-[10px] text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white uppercase font-bold tracking-wider flex items-center gap-1.5 transition-colors">
                  <Minus size={11} style={{ color: readableAccent }} /> Reference Lines
                </span>
                <div className="flex items-center gap-2">
                  <label
                    className="relative inline-flex items-center cursor-pointer scale-75"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={style.showReferenceLines !== false}
                      onChange={(e) =>
                        setStyle((prev) => ({
                          ...prev,
                          showReferenceLines: e.target.checked,
                        }))
                      }
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-600 peer-checked:bg-purple-500"></div>
                  </label>
                  <span className="text-slate-500 dark:text-slate-400">
                    {isReferenceLinesExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </span>
                </div>
              </div>

              {isReferenceLinesExpanded && (
                <>
                  {style.showReferenceLines !== false ? (
                    <div className="space-y-2.5">
                      {referenceLines.map((ref) => (
                        <div
                          key={ref.id}
                          className="p-2.5 bg-white dark:bg-black/35 rounded-xl border border-slate-200 dark:border-white/5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <label className="flex items-center gap-1.5 cursor-pointer min-w-0">
                              <input
                                type="checkbox"
                                checked={ref.enabled}
                                onChange={(e) =>
                                  setReferenceLines((prev) =>
                                    prev.map((r) =>
                                      r.id === ref.id ? { ...r, enabled: e.target.checked } : r
                                    )
                                  )
                                }
                                className="rounded text-purple-500 border-slate-300 dark:border-slate-600 focus:ring-0 cursor-pointer shrink-0"
                              />
                              <input
                                type="color"
                                value={ref.color}
                                onChange={(e) =>
                                  setReferenceLines((prev) =>
                                    prev.map((r) =>
                                      r.id === ref.id ? { ...r, color: e.target.value } : r
                                    )
                                  )
                                }
                                className="w-4 h-4 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
                                title="Line color"
                              />
                              <span className="text-[10px] font-bold uppercase text-slate-600 dark:text-slate-300 truncate">
                                {ref.label || ref.type}
                              </span>
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setReferenceLines((prev) => prev.filter((r) => r.id !== ref.id))
                              }
                              className="text-slate-400 hover:text-rose-500 rounded p-1 cursor-pointer transition-colors shrink-0"
                              title="Remove reference line"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <label className="text-[9px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
                                Type
                              </label>
                              <select
                                value={ref.type}
                                onChange={(e) => {
                                  const nextType = e.target.value as ReferenceLineType;
                                  const defaultLabels: Record<ReferenceLineType, string> = {
                                    average: 'Avg',
                                    median: 'Median',
                                    trendline: 'Trend',
                                    custom: 'Target',
                                  };
                                  setReferenceLines((prev) =>
                                    prev.map((r) =>
                                      r.id === ref.id
                                        ? {
                                            ...r,
                                            type: nextType,
                                            label: r.label || defaultLabels[nextType],
                                          }
                                        : r
                                    )
                                  );
                                }}
                                className={selectClass}
                              >
                                <option value="average" className={optionClass}>Average</option>
                                <option value="median" className={optionClass}>Median</option>
                                <option value="trendline" className={optionClass}>Trendline</option>
                                <option value="custom" className={optionClass}>Custom Value</option>
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[9px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
                                Label
                              </label>
                              <input
                                type="text"
                                value={ref.label}
                                onChange={(e) =>
                                  setReferenceLines((prev) =>
                                    prev.map((r) =>
                                      r.id === ref.id ? { ...r, label: e.target.value } : r
                                    )
                                  )
                                }
                                className={inputClass}
                                placeholder="Avg / Target"
                              />
                            </div>
                          </div>

                          {ref.type === 'custom' && (
                            <div className="space-y-1">
                              <label className="text-[9px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
                                Threshold Value
                              </label>
                              <input
                                type="number"
                                value={ref.value}
                                onChange={(e) => {
                                  const parsed = parseFloat(e.target.value);
                                  setReferenceLines((prev) =>
                                    prev.map((r) =>
                                      r.id === ref.id
                                        ? { ...r, value: Number.isNaN(parsed) ? 0 : parsed }
                                        : r
                                    )
                                  );
                                }}
                                className={inputClass}
                                placeholder="e.g. 75"
                              />
                            </div>
                          )}
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() =>
                          setReferenceLines((prev) => [
                            ...prev,
                            {
                              id: `ref-${Date.now()}`,
                              type: 'custom',
                              label: 'Target',
                              value: 75,
                              color: '#f59e0b',
                              enabled: true,
                            },
                          ])
                        }
                        className="w-full py-2 rounded-xl border border-dashed text-xs font-bold hover:bg-slate-200/50 dark:hover:bg-white/5 transition-all flex justify-center items-center gap-1.5 cursor-pointer"
                        style={{
                          color: readableAccent,
                          borderColor: `${readableAccent}55`,
                        }}
                      >
                        <Plus size={13} />
                        Add Reference Line
                      </button>
                    </div>
                  ) : (
                    <div className="text-center py-4 bg-white/60 dark:bg-black/15 rounded-xl border border-dashed border-slate-300 dark:border-white/5">
                      <p className="text-[11px] text-slate-500 font-medium">
                        Reference lines are turned off
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          /* Style Tab Contents */
          <div className="space-y-5">
            {/* Primary Color Palette */}
            <div className="space-y-2">
              <label className={sectionLabelClass}>Primary Theme Color</label>
              <div className="flex gap-2.5 flex-wrap">
                {PRIMARY_PALETTES.map((palette) => {
                  const isSelected = style.primaryColor === palette.value;
                  return (
                    <button
                      type="button"
                      key={palette.name}
                      onClick={() => {
                        setStyle((prev) => ({ ...prev, primaryColor: palette.value }));
                        setSeries((prev) =>
                          prev.map((s, idx) => (idx === 0 ? { ...s, color: palette.value } : s))
                        );
                      }}
                      className="w-8 h-8 rounded-lg relative cursor-pointer hover:scale-110 active:scale-95 transition-all duration-200 flex items-center justify-center group border border-black/10 dark:border-white/10"
                      style={{ backgroundColor: palette.value }}
                      title={palette.name}
                    >
                      {isSelected && (
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-white block" />
                      )}
                      <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-[8px] text-white px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-30 font-medium pointer-events-none">
                        {palette.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grid & Axes Toggle Configurations */}
            <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-white/10">
              <label className={sectionLabelClass}>Grid & Axes Style</label>
              <div className="grid grid-cols-4 gap-2">
                {(['all', 'horizontal', 'vertical', 'none'] as GridStyle[]).map((mode) => {
                  const isSelected = style.gridStyle === mode;
                  return (
                    <button
                      type="button"
                      key={mode}
                      onClick={() => setStyle((prev) => ({ ...prev, gridStyle: mode }))}
                      className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all text-xs font-semibold capitalize cursor-pointer ${
                        isSelected
                          ? ''
                          : 'bg-white dark:bg-[#171f33]/40 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                      style={
                        isSelected
                          ? {
                              backgroundColor: `${readableAccent}18`,
                              borderColor: readableAccent,
                              color: readableAccent,
                            }
                          : undefined
                      }
                    >
                      <span className="text-[10px] truncate">{mode}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Theme Selector Section */}
            <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-white/10">
              <label className={sectionLabelClass}>Background Canvas Theme</label>
              <div className="flex gap-3.5 items-center flex-wrap">
                {THEME_PRESETS.map((preset) => {
                  const isSelected = style.chartBackground === preset.value;
                  return (
                    <button
                      type="button"
                      key={preset.name}
                      onClick={() => handlePresetThemeChange(preset.value)}
                      className="w-9 h-9 rounded-full relative cursor-pointer border-2 hover:scale-105 active:scale-95 transition-all duration-200"
                      style={{
                        backgroundColor: preset.value,
                        borderColor: isSelected ? readableAccent : isDark ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.18)',
                        boxShadow: isSelected ? `0 0 10px ${readableAccent}66` : undefined,
                      }}
                      title={preset.name}
                    >
                      <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-[8px] text-white px-1.5 py-0.5 rounded opacity-0 hover:opacity-100 transition-opacity whitespace-nowrap z-30 font-medium pointer-events-none">
                        {preset.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Legend placement controls */}
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">Legend Position</span>
                <select
                  value={style.legendPosition}
                  onChange={(e) =>
                    setStyle((prev) => ({
                      ...prev,
                      legendPosition: e.target.value as LegendPosition,
                    }))
                  }
                  className="bg-white dark:bg-[#0f172a]/80 border border-slate-300 dark:border-white/10 text-slate-900 dark:text-slate-100 rounded-lg px-2 py-1 text-xs outline-none focus:border-purple-500"
                >
                  <option value="top" className={optionClass}>Top</option>
                  <option value="bottom" className={optionClass}>Bottom</option>
                  <option value="left" className={optionClass}>Left</option>
                  <option value="right" className={optionClass}>Right</option>
                  <option value="none" className={optionClass}>No Legend</option>
                </select>
              </div>

              {style.legendPosition !== 'none' && series.length === 1 && (
                <div className="space-y-1 pb-1">
                  <label className={sectionLabelClass}>Legend Text</label>
                  <input
                    type="text"
                    value={style.legendText !== undefined ? style.legendText : 'Sample Data'}
                    onChange={(e) =>
                      setStyle((prev) => ({
                        ...prev,
                        legendText: e.target.value,
                      }))
                    }
                    className={inputClass}
                    placeholder="e.g. Traffic"
                  />
                </div>
              )}

              {/* Value Labels Toggle */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">Show Value Labels</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(style.showValueLabels)}
                    onChange={(e) =>
                      setStyle((prev) => ({ ...prev, showValueLabels: e.target.checked }))
                    }
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-600 peer-checked:bg-purple-500"></div>
                </label>
              </div>

              {/* Show/Hide grid lines toggle */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">Show Web Grid Lines</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={style.showGridLines}
                    onChange={(e) =>
                      setStyle((prev) => ({ ...prev, showGridLines: e.target.checked }))
                    }
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-600 peer-checked:bg-purple-500"></div>
                </label>
              </div>

              {/* Smooth Curve path option */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">Smooth Interpolation</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={smoothLines}
                    onChange={(e) => setSmoothLines(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-600 peer-checked:bg-purple-500"></div>
                </label>
              </div>

              {/* Ambient glow effect toggle */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">Neon Backlit Glow</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={style.neonGlow}
                    onChange={(e) =>
                      setStyle((prev) => ({ ...prev, neonGlow: e.target.checked }))
                    }
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-600 peer-checked:bg-purple-500"></div>
                </label>
              </div>

              {/* Transparent PNG export option */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">Transparent PNG Export</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(style.transparentBackground)}
                    onChange={(e) =>
                      setStyle((prev) => ({ ...prev, transparentBackground: e.target.checked }))
                    }
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-600 peer-checked:bg-purple-500"></div>
                </label>
              </div>
            </div>

            {/* Number Formatting (Prefix, Suffix, Decimals) */}
            <div className="p-3.5 bg-slate-100/80 dark:bg-[#171f33]/40 border border-slate-200 dark:border-white/5 rounded-xl space-y-3">
              <div
                className="flex items-center justify-between cursor-pointer select-none group"
                onClick={() => setIsNumberFormatExpanded(!isNumberFormatExpanded)}
              >
                <span className="text-[10px] text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white uppercase font-bold tracking-wider flex items-center gap-1.5 transition-colors">
                  <Hash size={11} style={{ color: readableAccent }} /> Number Format
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 font-mono font-bold text-slate-700 dark:text-slate-200">
                    {formatValueWithUnits(1234.5, numberFormat, { compact: true })}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {isNumberFormatExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </span>
                </div>
              </div>

              {isNumberFormatExpanded && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[9px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
                        Prefix
                      </label>
                      <input
                        type="text"
                        value={numberFormat.prefix}
                        onChange={(e) =>
                          setNumberFormat((prev) => ({ ...prev, prefix: e.target.value }))
                        }
                        className={inputClass}
                        placeholder="e.g. $"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
                        Suffix
                      </label>
                      <input
                        type="text"
                        value={numberFormat.suffix}
                        onChange={(e) =>
                          setNumberFormat((prev) => ({ ...prev, suffix: e.target.value }))
                        }
                        className={inputClass}
                        placeholder="e.g. % or k"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
                      Decimal Precision
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['auto', 0, 1, 2] as NumberDecimalMode[]).map((mode) => {
                        const active = numberFormat.decimals === mode;
                        return (
                          <button
                            key={String(mode)}
                            type="button"
                            onClick={() =>
                              setNumberFormat((prev) => ({ ...prev, decimals: mode }))
                            }
                            className={`py-1.5 rounded-lg border text-[10px] font-mono font-bold transition-all cursor-pointer ${
                              active
                                ? ''
                                : 'bg-white dark:bg-[#0f172a]/70 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                            }`}
                            style={
                              active
                                ? {
                                    backgroundColor: `${readableAccent}18`,
                                    borderColor: readableAccent,
                                    color: readableAccent,
                                  }
                                : undefined
                            }
                          >
                            {mode === 'auto' ? 'Auto' : mode}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
