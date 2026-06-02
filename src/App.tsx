import { useState, useEffect } from 'react';
import { ChartType, ChartCategory, ChartSubtype, DataPoint, ChartStyleSettings, MetricSettings, FloatingMetric } from './types';
import ChartRenderer from './components/ChartRenderer';
import SidebarEditor from './components/SidebarEditor';
import { exportSVGToImage } from './utils/exportHelpers';
import { PRIMARY_PALETTES } from './utils/chartHelpers';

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

import {
  Sparkles,
  Download,
  RotateCcw,
  Share2,
  Settings,
  Sliders,
  BarChart2,
  LineChart,
  AreaChart,
  Grid,
  Sun,
  Moon,
  Maximize,
  HelpCircle,
  Sparkle,
  TrendingUp,
  SlidersHorizontal,
  Check,
  Eye,
  Database,
  Palette
} from 'lucide-react';

const INITIAL_DATA_POINTS: DataPoint[] = [
  { id: '1', label: 'January', value: 65 },
  { id: '2', label: 'February', value: 59 },
  { id: '3', label: 'March', value: 80 },
  { id: '4', label: 'April', value: 81 },
  { id: '5', label: 'May', value: 56 },
];

export default function App() {
  // Application Data States
  const [chartType, setChartType] = useState<ChartType>('line');
  const [chartCategory, setChartCategory] = useState<ChartCategory>('line');
  const [chartSubtype, setChartSubtype] = useState<ChartSubtype>('simple-line');
  const [title, setTitle] = useState('Chart Title');
  const [xAxisLabel, setXAxisLabel] = useState('X-Axis');
  const [yAxisLabel, setYAxisLabel] = useState('Y-Axis');
  const [dataPoints, setDataPoints] = useState<DataPoint[]>(INITIAL_DATA_POINTS);
  const [smoothLines, setSmoothLines] = useState(true);

  // Growth / Insight floating metric settings
  const [floatingMetrics, setFloatingMetrics] = useState<FloatingMetric[]>([
    {
      id: '1',
      label: 'Growth',
      value: '+24.8%',
      autoCalculate: true,
      position: 'right',
    },
  ]);

  // UI styling states
  const [style, setStyle] = useState<ChartStyleSettings>({
    primaryColor: '#66FCF1', // Elegant Teal default
    gridStyle: 'all',
    theme: 'dark',
    legendPosition: 'top',
    showGridLines: true,
    backgroundGlow: true,
    neonGlow: true,
    chartBackground: '#0B0C10', // Elegant Dark Background
    showFloatingMetrics: true,
    legendText: 'Sample Data',
  });

  // Mobile Views state controls
  const [activeTab, setActiveTab] = useState<'preview' | 'data' | 'style'>('preview');
  const [editorSection, setEditorSection] = useState<'data' | 'style'>('data');
  const [isExporting, setIsExporting] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [showNotification, setShowNotification] = useState<string | null>(null);

  // Sync theme-class with html tag for Tailwind standard dark-theme styles
  useEffect(() => {
    const rootElement = document.documentElement;
    if (style.theme === 'dark') {
      rootElement.classList.add('dark');
    } else {
      rootElement.classList.remove('dark');
    }
  }, [style.theme]);

  // Quick notification trigger helper
  const triggerNotification = (message: string) => {
    setShowNotification(message);
    setTimeout(() => {
      setShowNotification(null);
    }, 2800);
  };

  // Trigger SVG to high fidelity PNG / JPG direct client download
  const handleExport = async (format: 'png' | 'jpg') => {
    setIsExporting(true);
    triggerNotification(`Generating high-fidelity ${format.toUpperCase()}...`);
    try {
      await exportSVGToImage('svg-chart-container', {
        width: 1000,
        height: 500,
        fileName: `dataglyph-${chartType}-chart`,
        format,
        backgroundColor: style.chartBackground,
      });
      triggerNotification(`${format.toUpperCase()} successfully downloaded.`);
    } catch (err) {
      console.error(err);
      triggerNotification('Failed to generate image file.');
    } finally {
      setIsExporting(false);
    }
  };

  // Reset chart to pristine default state
  const handleReset = () => {
    setTitle('Chart Title');
    setXAxisLabel('X-Axis');
    setYAxisLabel('Y-Axis');
    setDataPoints(INITIAL_DATA_POINTS);
    setChartType('line');
    setChartCategory('line');
    setChartSubtype('simple-line');
    setSmoothLines(true);
    setFloatingMetrics([
      {
        id: '1',
        label: 'Growth',
        value: '+24.8%',
        autoCalculate: true,
        position: 'right',
      },
    ]);
    setStyle({
      primaryColor: '#66FCF1',
      gridStyle: 'all',
      theme: 'dark',
      legendPosition: 'top',
      showGridLines: true,
      backgroundGlow: true,
      neonGlow: true,
      chartBackground: '#0B0C10',
      showFloatingMetrics: true,
      legendText: 'Sample Data',
    });
    triggerNotification('Chart reset to factory defaults.');
  };

  // Trigger Share action (saves URL / data state to clipboard)
  const handleShare = () => {
    try {
      const dataState = { chartType, chartCategory, chartSubtype, title, xAxisLabel, yAxisLabel, dataPoints, style, floatingMetrics };
      const serialized = btoa(JSON.stringify(dataState));
      const shareUrl = `${window.location.origin}${window.location.pathname}?state=${serialized}`;
      
      navigator.clipboard.writeText(shareUrl);
      setIsCopied(true);
      triggerNotification('Config URL copied! Share it with friends.');
      setTimeout(() => setIsCopied(false), 2000);
    } catch (e) {
      // Fallback
      navigator.clipboard.writeText(window.location.href);
      triggerNotification('URL copied successfully.');
    }
  };

  // Check if state is in search query on mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const stateParam = params.get('state');
      if (stateParam) {
        const decoded = JSON.parse(atob(stateParam));
        if (decoded.title) setTitle(decoded.title);
        if (decoded.xAxisLabel) setXAxisLabel(decoded.xAxisLabel);
        if (decoded.yAxisLabel) setYAxisLabel(decoded.yAxisLabel);
        if (decoded.dataPoints) setDataPoints(decoded.dataPoints);
        if (decoded.style) setStyle(decoded.style);

        // Recover category and subtype
        let recoveredCategory: ChartCategory = 'line';
        if (decoded.chartCategory) {
          recoveredCategory = decoded.chartCategory as ChartCategory;
        } else if (decoded.chartType) {
          recoveredCategory = getCategoryFromChartType(decoded.chartType);
        }
        setChartCategory(recoveredCategory);

        let recoveredSubtype: ChartSubtype = 'simple-line';
        if (decoded.chartSubtype) {
          recoveredSubtype = decoded.chartSubtype as ChartSubtype;
        } else {
          recoveredSubtype = getDefaultSubtypeForCategory(recoveredCategory);
        }
        setChartSubtype(recoveredSubtype);

        if (decoded.chartType) {
          setChartType(decoded.chartType);
        } else {
          setChartType(recoveredCategory === 'pie' ? 'pie' : recoveredCategory);
        }

        if (decoded.floatingMetrics) {
          setFloatingMetrics(decoded.floatingMetrics);
        } else if (decoded.metric) {
          setFloatingMetrics([
            {
              id: '1',
              label: decoded.metric.label || 'Growth',
              value: decoded.metric.value || '+24.8%',
              autoCalculate: decoded.metric.autoCalculate !== undefined ? decoded.metric.autoCalculate : true,
              position: 'right',
            }
          ]);
        }
        triggerNotification('State recovered from query URL.');
      }
    } catch (e) {
      // Fail silently
    }
  }, []);

  return (
    <div
      className={`min-h-screen font-sans flex flex-col transition-all duration-300 relative select-none pb-26 md:pb-10 ${
        style.theme === 'dark' ? 'elegant-dark-radial text-[#C5C6C7]' : 'bg-[#faf8ff] text-[#131b2e]'
      }`}
    >
      {/* Top Application Bar */}
      <header
        className="h-16 border-b shrink-0 flex items-center justify-between px-4 md:px-8 bg-opacity-70 backdrop-blur-xl z-40 sticky top-0"
        style={{
          borderColor: style.theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
          backgroundColor: style.theme === 'dark' ? 'rgba(31, 40, 51, 0.7)' : 'rgba(250, 248, 255, 0.7)',
        }}
      >
        {/* Brand Information */}
        <div className="flex items-center gap-3">
          <div 
            className="w-8 h-8 rounded-lg flex items-center justify-center border animate-pulse"
            style={{
              backgroundColor: `${style.primaryColor}15`,
              borderColor: `${style.primaryColor}30`,
              boxShadow: `0 0 10px ${style.primaryColor}25`
            }}
          >
            <TrendingUp size={16} style={{ color: style.primaryColor }} />
          </div>
          <div>
            <span
              className="text-lg font-black tracking-tight uppercase"
              style={{
                fontFamily: 'Hanken Grotesk',
              }}
            >
              Dataglyph
            </span>
            <span className="hidden sm:inline-block ml-2 px-1.5 py-0.5 rounded border border-indigo-500/10 text-[9px] font-mono text-slate-500 font-bold uppercase tracking-widest bg-indigo-500/5">
              v1.0 Beta
            </span>
          </div>
        </div>

        {/* Global Control Hub */}
        <div className="flex items-center gap-2 md:gap-3.5">
          {/* Mode toggle */}
          <button
            onClick={() =>
              setStyle((prev) => ({
                ...prev,
                theme: prev.theme === 'dark' ? 'light' : 'dark',
              }))
            }
            className="p-1.5 rounded-lg border border-black/10 dark:border-white/5 hover:bg-black/5 dark:hover:bg-white/10 text-slate-500 transition-all cursor-pointer mr-2 md:mr-4"
            title="Toggle Light/Dark Theme"
          >
            {style.theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
          </button>

          {/* Chart Category Dropdown selector (Yellow Annotation Themed) */}
          <div className="relative">
            <select
              value={chartCategory}
              onChange={(e) => {
                const selectedCat = e.target.value as ChartCategory;
                setChartCategory(selectedCat);
                const subs = CHART_SUBTYPES[selectedCat];
                if (subs && subs.length > 0) {
                  setChartSubtype(subs[0].value);
                }
                setChartType(selectedCat as ChartType);
              }}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-100/60 dark:bg-amber-500/10 border border-amber-400/50 dark:border-amber-500/20 text-amber-950 dark:text-slate-300 outline-none appearance-none pr-8 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-500/20 hover:border-amber-500/50 dark:hover:border-amber-500/40 focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/25 transition-all font-mono"
            >
              <option value="line" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Line Graph</option>
              <option value="area" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Area Graph</option>
              <option value="bar" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Bar Graph</option>
              <option value="pie" className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">Pie Chart</option>
            </select>
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-amber-700 dark:text-amber-500">
              ▼
            </span>
          </div>

          {/* Chart Type/Subtype Dropdown selector (Blue Annotation Themed) */}
          <div className="relative">
            <select
              value={chartSubtype}
              onChange={(e) => {
                const subVal = e.target.value as ChartSubtype;
                setChartSubtype(subVal);
              }}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-100/60 dark:bg-blue-500/10 border border-blue-400/50 dark:border-blue-500/20 text-blue-950 dark:text-slate-300 outline-none appearance-none pr-8 cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-500/20 hover:border-blue-500/50 dark:hover:border-blue-500/40 focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/25 transition-all font-mono"
            >
              {CHART_SUBTYPES[chartCategory].map((sub) => (
                <option key={sub.value} value={sub.value} className="bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-200">
                  {sub.label}
                </option>
              ))}
            </select>
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-blue-700 dark:text-blue-500">
              ▼
            </span>
          </div>

          <div className="hidden md:flex items-center gap-2 bg-black/10 dark:bg-white/5 p-1 rounded-xl">
            <button
              onClick={() => handleExport('png')}
              disabled={isExporting}
              className="px-3 py-1 text-xs font-semibold text-slate-500 hover:text-slate-100 dark:disabled:text-slate-600 rounded-lg flex items-center gap-1 hover:bg-white/5 transition-all outline-none"
            >
              <Download size={12} /> PNG
            </button>
            <button
              onClick={() => handleExport('jpg')}
              disabled={isExporting}
              className="px-3 py-1 text-xs font-semibold text-slate-500 hover:text-slate-100 dark:disabled:text-slate-600 rounded-lg flex items-center gap-1 hover:bg-white/5 transition-all outline-none"
            >
              <Download size={12} /> JPG
            </button>
          </div>

          <div className="h-5 w-px bg-black/10 dark:bg-white/10 hidden sm:block"></div>

          {/* Quick Actions Actions */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleShare}
              className="p-1.5 md:px-3 md:py-1.5 border border-black/5 dark:border-white/5 hover:bg-black/5 dark:hover:bg-white/10 rounded-lg text-slate-500 hover:text-slate-200 transition-all flex items-center gap-1 text-xs font-semibold"
              title="Share visual configs"
            >
              <Share2 size={13} />
              <span className="hidden md:inline">Share</span>
            </button>

            <button
              onClick={handleReset}
              className="p-1.5 md:px-3 md:py-1.5 border border-black/5 dark:border-white/5 hover:bg-black/5 dark:hover:bg-white/10 rounded-lg text-slate-500 hover:text-slate-200 transition-all flex items-center gap-1 text-xs font-semibold"
              title="Reset defaults"
            >
              <RotateCcw size={13} />
              <span className="hidden md:inline">Reset</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Core Editor Section Splitter */}
      <main className="flex-grow flex flex-col md:flex-row overflow-hidden relative">
        
        {/* Desktop Left Container: Chart Preview Frame */}
        <section
          className={`flex-grow h-full p-4 md:p-8 flex flex-col gap-6 select-none ${
            activeTab === 'preview' ? 'flex' : 'hidden md:flex'
          }`}
        >
          {/* Chart Board Container */}
          <div
            className="flex-grow flex flex-col justify-between p-4 md:p-6 rounded-2xl relative transition-all"
            style={{
              background: style.theme === 'dark' ? 'rgba(31, 40, 51, 0.45)' : 'rgba(255, 255, 255, 0.9)',
              backdropFilter: 'blur(16px)',
              border: `1px solid ${
                style.theme === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)'
              }`,
            }}
          >
            {/* Core Renderer Component */}
            <div className="flex-grow flex items-center justify-center">
              <ChartRenderer
                chartType={chartType}
                chartCategory={chartCategory}
                chartSubtype={chartSubtype}
                title={title}
                xAxisLabel={xAxisLabel}
                yAxisLabel={yAxisLabel}
                dataPoints={dataPoints}
                style={style}
                floatingMetrics={floatingMetrics}
                smoothLines={smoothLines}
              />
            </div>


          </div>
        </section>

        {/* Desktop Right Container: Sidebar Controller (Pivoted vertically) */}
        <aside
          className={`w-full md:w-[360px] bg-slate-50/90 dark:bg-slate-900/60 border-l border-slate-200 dark:border-white/10 flex-col transition-all duration-300 relative shrink-0 ${
            activeTab === 'preview' ? 'hidden md:flex' : 'flex'
          }`}
        >
          <SidebarEditor
            chartType={chartType}
            setChartType={setChartType}
            title={title}
            setTitle={setTitle}
            xAxisLabel={xAxisLabel}
            setXAxisLabel={setXAxisLabel}
            yAxisLabel={yAxisLabel}
            setYAxisLabel={setYAxisLabel}
            dataPoints={dataPoints}
            setDataPoints={setDataPoints}
            floatingMetrics={floatingMetrics}
            setFloatingMetrics={setFloatingMetrics}
            style={style}
            setStyle={setStyle}
            smoothLines={smoothLines}
            setSmoothLines={setSmoothLines}
            activeSection={editorSection}
            setActiveSection={setEditorSection}
          />
        </aside>

        {/* Bottom tab Nav bar for smart mobile layouts */}
        <nav
          className="md:hidden fixed bottom-10 left-0 right-0 z-50 h-16 flex justify-around items-center bg-opacity-90 backdrop-blur-xl border-t bg-slate-950 border-white/5 pb-2"
        >
          <button
            onClick={() => setActiveTab('preview')}
            className={`flex flex-col items-center justify-center p-2 transition-all ${
              activeTab === 'preview' ? 'text-[#4cd7f6]' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye size={16} />
            <span className="text-[9px] font-mono font-medium mt-1">Preview</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('data');
              setEditorSection('data');
            }}
            className={`flex flex-col items-center justify-center p-2 transition-all ${
              activeTab === 'data' && editorSection === 'data'
                ? 'text-[#4cd7f6]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Database size={16} />
            <span className="text-[9px] font-mono font-medium mt-1">Data Input</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('style');
              setEditorSection('style');
            }}
            className={`flex flex-col items-center justify-center p-2 transition-all ${
              activeTab === 'style' && editorSection === 'style'
                ? 'text-[#4cd7f6]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Palette size={16} />
            <span className="text-[9px] font-mono font-medium mt-1">Glow Specs</span>
          </button>
        </nav>
      </main>

      {/* Cyber-noir status footer band */}
      <footer
        className="fixed bottom-0 left-0 right-0 h-10 border-t flex items-center justify-between px-4 md:px-8 text-[10px] font-mono tracking-wider bg-opacity-90 backdrop-blur-xl z-50 transition-colors duration-300"
        style={{
          borderColor: style.theme === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)',
          backgroundColor: style.theme === 'dark' ? 'rgba(11, 12, 16, 0.8)' : 'rgba(255, 255, 255, 0.8)',
          color: style.theme === 'dark' ? 'rgba(197, 198, 199, 0.5)' : 'rgba(19, 27, 46, 0.6)',
        }}
      >
        <div className="flex items-center gap-2">
          {/* Breathing green dot indicator ring */}
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="font-bold text-emerald-500">LIVE PREVIEW</span>
          <span className="opacity-40">|</span>
          <span className="font-semibold text-slate-700 dark:text-slate-300">Dataglyph canvas</span>
          <span className="opacity-40">|</span>
          <span>created by <span className="font-bold dark:text-white text-slate-900">Samwaran</span></span>
        </div>
        <div className="hidden sm:flex items-center gap-3 text-[9px] opacity-40">
          <span>SYSTEM ACTIVE</span>
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500/40"></span>
          <span>UTC {new Date().toISOString().slice(11, 19)}</span>
        </div>
      </footer>

      {/* Floating System-Wide Accent Glow Background Elements */}
      <div className="fixed inset-0 pointer-events-none z-[-1] overflow-hidden opacity-10 dark:opacity-[0.14] transition-all">
        <div
          className="absolute top-[-10%] right-[-5%] w-[45vw] h-[45vw] rounded-full blur-[140px] animate-pulse-glow"
          style={{ backgroundColor: style.primaryColor }}
        ></div>
        <div className="absolute bottom-[-10%] left-[-5%] w-[35vw] h-[35vw] rounded-full bg-[#4cd7f6]/40 blur-[120px]"></div>
      </div>

      {/* Toast Notification Box */}
      {showNotification && (
        <div className="fixed bottom-28 md:bottom-14 right-6 bg-slate-900/90 text-white border border-[#d0bcff]/20 px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-2xl z-50 text-xs font-semibold animate-bounce">
          <Sparkle size={12} className="text-[#4cd7f6] animate-spin" />
          <span>{showNotification}</span>
        </div>
      )}
    </div>
  );
}
