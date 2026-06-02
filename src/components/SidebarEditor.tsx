import React from 'react';
import { ChartType, DataPoint, ChartStyleSettings, GridStyle, LegendPosition, FloatingMetric } from '../types';
import { PRIMARY_PALETTES, THEME_PRESETS } from '../utils/chartHelpers';
import { Plus, Trash2, LayoutGrid, Eye, HelpCircle, RefreshCw, BarChart2, LineChart, PieChart, Sparkles, ChevronDown, ChevronRight } from 'lucide-react';

interface SidebarEditorProps {
  chartType: ChartType;
  setChartType: (type: ChartType) => void;
  title: string;
  setTitle: (t: string) => void;
  xAxisLabel: string;
  setXAxisLabel: (l: string) => void;
  yAxisLabel: string;
  setYAxisLabel: (l: string) => void;
  dataPoints: DataPoint[];
  setDataPoints: React.Dispatch<React.SetStateAction<DataPoint[]>>;
  floatingMetrics: FloatingMetric[];
  setFloatingMetrics: React.Dispatch<React.SetStateAction<FloatingMetric[]>>;
  style: ChartStyleSettings;
  setStyle: React.Dispatch<React.SetStateAction<ChartStyleSettings>>;
  smoothLines: boolean;
  setSmoothLines: (s: boolean) => void;
  activeSection: 'data' | 'style';
  setActiveSection: (sec: 'data' | 'style') => void;
}

export default function SidebarEditor({
  chartType,
  setChartType,
  title,
  setTitle,
  xAxisLabel,
  setXAxisLabel,
  yAxisLabel,
  setYAxisLabel,
  dataPoints,
  setDataPoints,
  floatingMetrics,
  setFloatingMetrics,
  style,
  setStyle,
  smoothLines,
  setSmoothLines,
  activeSection,
  setActiveSection,
}: SidebarEditorProps) {
  const [isFloatingMetricsExpanded, setIsFloatingMetricsExpanded] = React.useState(true);
  const [isDataPointsExpanded, setIsDataPointsExpanded] = React.useState(true);

  // Add new blank data point
  const handleAddPoint = () => {
    const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const nextIndex = dataPoints.length;
    const nextLabel = MONTHS[nextIndex % 12];
    // Use last point value + random offset, or dynamic default
    const lastPointVal = dataPoints.length > 0 ? dataPoints[dataPoints.length - 1].value : 60;
    const nextValue = Math.min(100, Math.max(10, Math.round(lastPointVal + (Math.random() * 30 - 15))));

    const newPoint: DataPoint = {
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(7),
      label: nextLabel,
      value: nextValue,
    };
    setDataPoints((prev) => [...prev, newPoint]);
  };

  // Remove a particular point
  const handleRemovePoint = (id: string) => {
    if (dataPoints.length <= 2) {
      // Keep min 2 points for healthy visualizations
      return;
    }
    setDataPoints((prev) => prev.filter((p) => p.id !== id));
  };

  // Handle label change on data row
  const handleLabelChange = (id: string, newLabel: string) => {
    setDataPoints((prev) =>
      prev.map((p) => (p.id === id ? { ...p, label: newLabel } : p))
    );
  };

  // Handle value change on data row
  const handleValueChange = (id: string, valString: string) => {
    const parsedVal = parseFloat(valString);
    const value = isNaN(parsedVal) ? 0 : parsedVal;
    setDataPoints((prev) =>
      prev.map((p) => (p.id === id ? { ...p, value } : p))
    );
  };

  // Change Theme styling presets
  const handlePresetThemeChange = (hexBg: string) => {
    const preset = THEME_PRESETS.find((t) => t.value === hexBg);
    if (!preset) return;

    setStyle((prev) => ({
      ...prev,
      chartBackground: preset.value,
    }));
  };

  return (
    <aside className="w-full flex flex-col h-full overflow-hidden">
      {/* Editor top tabs segment */}
      <div className="flex border-b border-black/10 dark:border-white/10 shrink-0">
        <button
          onClick={() => setActiveSection('data')}
          className="flex-1 py-3.5 text-xs uppercase tracking-wider font-bold transition-all duration-300 relative"
          style={{
            color: activeSection === 'data' ? style.primaryColor : undefined
          }}
        >
          Data Settings
          {activeSection === 'data' && (
            <span 
              className="absolute bottom-0 left-0 right-0 h-0.5"
              style={{ backgroundColor: style.primaryColor }}
            ></span>
          )}
        </button>

        <button
          onClick={() => setActiveSection('style')}
          className="flex-1 py-3.5 text-xs uppercase tracking-wider font-bold transition-all duration-300 relative"
          style={{
            color: activeSection === 'style' ? style.primaryColor : undefined
          }}
        >
          Visual Style
          {activeSection === 'style' && (
            <span 
              className="absolute bottom-0 left-0 right-0 h-0.5"
              style={{ backgroundColor: style.primaryColor }}
            ></span>
          )}
        </button>
      </div>

      {/* Main Settings Scroll Area */}
      <div className="flex-grow overflow-y-auto p-4 md:p-5 custom-scrollbar space-y-6">
        {activeSection === 'data' ? (
          <>
            {/* Section: Chart Settings */}
            <div className="space-y-4">
              <h3 className="text-xs uppercase tracking-widest font-bold text-slate-400 flex items-center gap-2">
                <LayoutGrid size={13} style={{ color: style.primaryColor }} />
                Chart Settings
              </h3>

              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-400 uppercase tracking-wild font-semibold">
                    Chart Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-slate-200/50 dark:bg-[#171f33]/40 border border-slate-300/60 dark:border-white/5 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all text-slate-900 dark:text-slate-200 font-medium"
                    placeholder="E.g., Monthly Traffic Analysis"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-slate-400 uppercase tracking-wild font-semibold">
                      X-Axis Label
                    </label>
                    <input
                      type="text"
                      value={xAxisLabel}
                      onChange={(e) => setXAxisLabel(e.target.value)}
                      className="w-full bg-slate-200/50 dark:bg-[#171f33]/40 border border-slate-300/60 dark:border-white/5 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all text-slate-900 dark:text-slate-200 font-medium"
                      placeholder="Horizontal label"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] text-slate-400 uppercase tracking-wild font-semibold">
                      Y-Axis Label
                    </label>
                    <input
                      type="text"
                      value={yAxisLabel}
                      onChange={(e) => setYAxisLabel(e.target.value)}
                      className="w-full bg-slate-200/50 dark:bg-[#171f33]/40 border border-slate-300/60 dark:border-white/5 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all text-slate-900 dark:text-slate-200 font-medium"
                      placeholder="Vertical label"
                    />
                  </div>
                </div>

                {/* Section: Floating Accent Overlays */}
                <div className="p-3.5 bg-slate-200/30 dark:bg-[#171f33]/40 border border-slate-300/30 dark:border-white/5 rounded-xl space-y-4">
                  <div 
                    className="flex items-center justify-between cursor-pointer select-none group"
                    onClick={() => setIsFloatingMetricsExpanded(!isFloatingMetricsExpanded)}
                  >
                    <span className="text-[10px] text-slate-400 group-hover:text-slate-200 uppercase font-bold tracking-wider flex items-center gap-1.5 transition-all">
                      <Sparkles size={11} style={{ color: style.primaryColor }} /> Floating Accent Metrics
                    </span>
                    <div className="flex items-center gap-2">
                      <label className="relative inline-flex items-center cursor-pointer scale-75" onClick={(e) => e.stopPropagation()}>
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
                        <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-600 peer-checked:bg-purple-500"></div>
                      </label>
                      <span className="text-slate-400 group-hover:text-slate-200">
                        {isFloatingMetricsExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </span>
                    </div>
                  </div>

                  {isFloatingMetricsExpanded && (
                    <>
                      {style.showFloatingMetrics !== false ? (
                        <div className="space-y-4">
                          {floatingMetrics.map((item, index) => (
                            <div
                              key={item.id}
                              className="p-3 bg-slate-200/50 dark:bg-black/35 rounded-xl border border-slate-300/50 dark:border-white/5 space-y-3 relative"
                            >
                              {/* Metric Item Header */}
                              <div className="flex items-center justify-between border-b border-black/10 dark:border-white/5 pb-1.5">
                                <span className="text-[9px] font-mono font-bold text-slate-400/80">
                                  #0{index + 1} Overlay Settings
                                </span>
                                {floatingMetrics.length > 1 && (
                                  <button
                                    onClick={() =>
                                      setFloatingMetrics((prev) => prev.filter((m) => m.id !== item.id))
                                    }
                                    className="text-slate-400 hover:text-rose-500 rounded p-1 transition-all"
                                    title="Delete this accent"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                )}
                              </div>

                              {/* Label Input */}
                              <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                  <label className="text-[9px] text-slate-400 uppercase font-semibold">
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
                                    className="w-full bg-white dark:bg-[#0b1326]/60 border border-slate-200 dark:border-white/5 focus:border-purple-500 rounded px-2 py-1 text-xs text-slate-900 dark:text-slate-200 focus:outline-none"
                                    placeholder="e.g. Growth"
                                  />
                                </div>

                                {/* Position Dropdown */}
                                <div className="space-y-1">
                                  <label className="text-[9px] text-slate-400 uppercase font-semibold">
                                    Placement
                                  </label>
                                  <select
                                    value={item.position === 'top-left' || item.position === 'bottom-left' ? 'left' :
                                           item.position === 'top-right' || item.position === 'bottom-right' ? 'right' :
                                           item.position}
                                    onChange={(e) =>
                                      setFloatingMetrics((prev) =>
                                        prev.map((m) => (m.id === item.id ? { ...m, position: e.target.value as any } : m))
                                      )
                                    }
                                    className="w-full bg-white dark:bg-[#0b1326]/60 border border-slate-200 dark:border-white/5 focus:border-purple-500 rounded px-2 py-0.5 text-xs text-slate-900 dark:text-slate-200 focus:outline-none h-6"
                                  >
                                    <option value="left" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Left</option>
                                    <option value="center" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Centre</option>
                                    <option value="right" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Right</option>
                                  </select>
                                </div>
                              </div>

                              {/* Calculation and value configurations */}
                              <div className="space-y-2 pt-1">
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="checkbox"
                                    id={`auto-calc-${item.id}`}
                                    checked={item.autoCalculate}
                                    onChange={(e) =>
                                      setFloatingMetrics((prev) =>
                                        prev.map((m) => (m.id === item.id ? { ...m, autoCalculate: e.target.checked } : m))
                                      )
                                    }
                                    className="rounded text-purple-500 border-slate-300 dark:border-slate-600 focus:ring-0 scale-90 cursor-pointer"
                                  />
                                  <label
                                    htmlFor={`auto-calc-${item.id}`}
                                    className="text-[10px] text-slate-400 font-semibold cursor-pointer"
                                  >
                                    Auto-Calculate from data
                                  </label>
                                </div>

                                {item.autoCalculate ? (
                                  <div className="space-y-1">
                                    <label className="text-[9px] text-slate-400 uppercase font-semibold">
                                      Calculation Option
                                    </label>
                                    <select
                                      value={item.calcType || 'growth'}
                                      onChange={(e) =>
                                        setFloatingMetrics((prev) =>
                                          prev.map((m) => (m.id === item.id ? { ...m, calcType: e.target.value as any } : m))
                                        )
                                      }
                                      className="w-full bg-white dark:bg-[#0b1326]/60 border border-slate-200 dark:border-white/5 focus:border-purple-500 rounded px-2 py-0.5 text-xs text-slate-900 dark:text-slate-200 focus:outline-none h-6"
                                    >
                                      <option value="growth" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Total Growth / Decline</option>
                                      <option value="avg" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Mean Average Value</option>
                                      <option value="median" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Median Value</option>
                                      <option value="mode" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Mode (Most Frequent)</option>
                                      <option value="stddev" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Standard Deviation</option>
                                      <option value="avg_change" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Step-by-Step growth average</option>
                                      <option value="slope" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Slope of Line (linear trend)</option>
                                      <option value="min" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Minimum Value</option>
                                      <option value="max" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Maximum Value</option>
                                      <option value="sum" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Sum of All Points</option>
                                    </select>
                                  </div>
                                ) : (
                                  <div className="space-y-1">
                                    <label className="text-[9px] text-slate-550 dark:text-slate-400 uppercase font-medium">Custom value accent string</label>
                                    <input
                                      type="text"
                                      value={item.value}
                                      onChange={(e) =>
                                        setFloatingMetrics((prev) =>
                                          prev.map((m) => (m.id === item.id ? { ...m, value: e.target.value } : m))
                                        )
                                      }
                                      className="w-full bg-white dark:bg-[#0b1326]/60 border border-slate-200 dark:border-white/5 focus:border-purple-500 rounded px-2 py-1 text-xs text-slate-900 dark:text-slate-200 focus:outline-none"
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
                            className="w-full py-2 rounded-xl border border-dashed text-xs font-bold hover:bg-black/5 dark:hover:bg-white/5 transition-all flex justify-center items-center gap-1.5 focus:outline-none cursor-pointer"
                            style={{
                              color: style.primaryColor,
                              borderColor: `${style.primaryColor}30`,
                            }}
                          >
                            <Plus size={13} />
                            Add Floating Accent Metric
                          </button>
                        </div>
                      ) : (
                        <div className="text-center py-4 bg-black/5 dark:bg-black/15 rounded-xl border border-dashed border-black/10 dark:border-white/5">
                          <p className="text-[11px] text-slate-500 font-medium font-sans">
                            Accent indicators are turned off
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Section: Data points table */}
            <div className="space-y-3.5 pt-4 border-t border-black/10 dark:border-white/10">
              <div 
                className="flex items-center justify-between cursor-pointer select-none group"
                onClick={() => setIsDataPointsExpanded(!isDataPointsExpanded)}
              >
                <h3 className="text-xs uppercase tracking-widest font-bold text-slate-400 group-hover:text-slate-200 flex items-center gap-2 transition-all">
                  <BarChart2 size={13} style={{ color: style.primaryColor }} />
                  Data Points
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-mono font-bold uppercase">
                    {dataPoints.length} Points
                  </span>
                  <span className="text-slate-400 group-hover:text-slate-200">
                    {isDataPointsExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </span>
                </div>
              </div>

              {isDataPointsExpanded && (
                <>
                  {/* Points listing panel */}
                  <div className="space-y-2.5">
                    {dataPoints.map((dp, index) => (
                      <div
                        key={dp.id}
                        className="flex gap-2 items-center bg-slate-200/40 dark:bg-[#171f33]/45 border border-slate-300/40 dark:border-white/5 p-2 rounded-xl transition-all hover:border-slate-300 dark:hover:border-white/10"
                      >
                        {/* Index helper tag */}
                        <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-slate-300/50 dark:bg-slate-800 flex items-center justify-center">
                          <span className="text-[10px] font-mono opacity-50 font-bold text-slate-700 dark:text-slate-400">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                        </div>

                        {/* Label Input */}
                        <div className="flex-grow min-w-0">
                          <input
                            type="text"
                            value={dp.label}
                            onChange={(e) => handleLabelChange(dp.id, e.target.value)}
                            className="w-full bg-transparent border-none p-0 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-0 font-semibold truncate"
                            placeholder="Label"
                          />
                        </div>

                        {/* Value Input */}
                        <div className="w-16">
                          <input
                            type="number"
                            value={dp.value}
                            onChange={(e) => handleValueChange(dp.id, e.target.value)}
                            className="w-full bg-white dark:bg-[#0B0C10] border border-slate-200 dark:border-white/5 rounded-lg px-2 py-1 text-xs text-right font-mono focus:outline-none"
                            style={{ color: style.primaryColor, borderColor: `${style.primaryColor}30` }}
                            placeholder="Value"
                          />
                        </div>

                        {/* Delete point button */}
                        <button
                          onClick={() => handleRemovePoint(dp.id)}
                          disabled={dataPoints.length <= 2}
                          className="text-slate-400 hover:text-rose-500 disabled:opacity-30 disabled:hover:text-slate-400 p-1.5 rounded transition-all shrink-0"
                          title="Delete data point"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Add data point interactive dashed row */}
                  <button
                    onClick={handleAddPoint}
                    className="w-full py-2.5 rounded-xl border border-dashed text-xs font-semibold hover:opacity-90 transition-all flex justify-center items-center gap-1.5 focus:outline-none focus:ring-0 active:scale-[0.99] mt-3"
                    style={{
                      color: style.primaryColor,
                      borderColor: `${style.primaryColor}40`,
                    }}
                  >
                    <Plus size={14} />
                    Add Data Point
                  </button>
                </>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Style Tab Contents */}
            <div className="space-y-5">
              {/* Primary Color Palette */}
              <div className="space-y-2">
                <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block">
                  Primary Theme Color
                </label>
                <div className="flex gap-2.5 flex-wrap">
                  {PRIMARY_PALETTES.map((palette) => {
                    const isSelected = style.primaryColor === palette.value;
                    return (
                      <button
                        key={palette.name}
                        onClick={() =>
                          setStyle((prev) => ({ ...prev, primaryColor: palette.value }))
                        }
                        className="w-8 h-8 rounded-lg relative cursor-pointer hover:scale-110 active:scale-95 transition-all duration-200 flex items-center justify-center group"
                        style={{ backgroundColor: palette.value }}
                        title={palette.name}
                      >
                        {isSelected && (
                          <span className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-white block"></span>
                        )}
                        <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-[8px] text-white px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-30 font-medium">
                          {palette.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Grid & Axes Toggle Configurations */}
              <div className="space-y-2 pt-3 border-t border-black/10 dark:border-white/10">
                <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block">
                  Grid & Axes Style
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['all', 'horizontal', 'vertical', 'none'] as GridStyle[]).map((mode) => {
                    const isSelected = style.gridStyle === mode;
                    return (
                      <button
                        key={mode}
                        onClick={() => setStyle((prev) => ({ ...prev, gridStyle: mode }))}
                        className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all text-xs font-semibold capitalize ${
                          isSelected
                            ? ''
                            : 'bg-white dark:bg-[#171f33]/40 border-slate-200 dark:border-white/5 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                        style={isSelected ? {
                          backgroundColor: `${style.primaryColor}15`,
                          borderColor: style.primaryColor,
                          color: style.primaryColor,
                        } : undefined}
                      >
                        <span className="text-[10px] truncate">{mode}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Theme Selector Section */}
              <div className="space-y-2 pt-3 border-t border-black/10 dark:border-white/10">
                <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block">
                  Background Canvas Theme
                </label>
                <div className="flex gap-4 items-center">
                  {THEME_PRESETS.map((preset) => {
                    const isSelected = style.chartBackground === preset.value;
                    return (
                      <button
                        key={preset.name}
                        onClick={() => handlePresetThemeChange(preset.value)}
                        className="w-9 h-9 rounded-full relative cursor-pointer border-2 hover:scale-105 active:scale-95 transition-all duration-200"
                        style={{
                          backgroundColor: preset.value,
                          borderColor: isSelected ? style.primaryColor : 'rgba(255,255,255,0.1)',
                          boxShadow: isSelected ? `0 0 12px ${style.primaryColor}60` : undefined,
                        }}
                        title={preset.name}
                      >
                        <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-[8px] text-white px-1.5 py-0.5 rounded opacity-0 hover:opacity-100 transition-opacity whitespace-nowrap z-30 font-medium">
                          {preset.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Legend placement controls */}
              <div className="space-y-3 pt-4 border-t border-black/10 dark:border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-300">Legend Position</span>
                  <select
                    value={style.legendPosition}
                    onChange={(e) =>
                      setStyle((prev) => ({
                        ...prev,
                        legendPosition: e.target.value as LegendPosition,
                      }))
                    }
                    className="bg-white dark:bg-[#171f33]/50 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-slate-200 rounded px-2 py-1 text-xs outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  >
                    <option value="top" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Top</option>
                    <option value="bottom" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Bottom</option>
                    <option value="left" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Left</option>
                    <option value="right" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Right</option>
                    <option value="none" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">No Legend</option>
                  </select>
                </div>

                {style.legendPosition !== 'none' && (
                  <div className="space-y-1.5 pb-1">
                    <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                      Legend Text
                    </label>
                    <input
                      type="text"
                      value={style.legendText !== undefined ? style.legendText : 'Sample Data'}
                      onChange={(e) =>
                        setStyle((prev) => ({
                          ...prev,
                          legendText: e.target.value,
                        }))
                      }
                      className="w-full bg-slate-200/50 dark:bg-[#171f33]/40 border border-slate-300/60 dark:border-white/5 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all text-slate-900 dark:text-slate-200 font-medium"
                      placeholder="e.g. Traffic"
                    />
                  </div>
                )}

                {/* Show/Hide grid lines toggle */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-300">Show Web Grid Lines</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={style.showGridLines}
                      onChange={(e) =>
                        setStyle((prev) => ({ ...prev, showGridLines: e.target.checked }))
                      }
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-600 peer-checked:bg-purple-500"></div>
                  </label>
                </div>

                {/* Smooth Curve path option */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-300">Smooth Interpolation</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={smoothLines}
                      onChange={(e) => setSmoothLines(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-600 peer-checked:bg-purple-500"></div>
                  </label>
                </div>

                {/* Ambient glow effect toggle */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-300">Neon Backlit Halo Goggles</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={style.neonGlow}
                      onChange={(e) =>
                        setStyle((prev) => ({ ...prev, neonGlow: e.target.checked }))
                      }
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-600 peer-checked:bg-purple-500"></div>
                  </label>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
