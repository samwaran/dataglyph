import React, { useState, useRef, useMemo } from 'react';
import { X, Upload, FileSpreadsheet, AlertCircle, Check, Download } from 'lucide-react';
import { DataPoint, DataSeries } from '../types';
import {
  parseCSVToChartData,
  serializeChartDataToCSV,
  SAMPLE_DATASETS,
  ParsedCSVResult,
} from '../utils/csvHelpers';
import { getReadableAccentColor } from '../utils/chartHelpers';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (result: ParsedCSVResult, axisHints?: { x?: string; y?: string }) => void;
  currentSeries: DataSeries[];
  currentDataPoints: DataPoint[];
  primaryColor: string;
  isDark: boolean;
}

export default function CsvImportModal({
  isOpen,
  onClose,
  onImport,
  currentSeries,
  currentDataPoints,
  primaryColor,
  isDark,
}: CsvImportModalProps) {
  const [rawText, setRawText] = useState(() =>
    serializeChartDataToCSV(currentSeries, currentDataPoints)
  );
  const [selectedSampleHints, setSelectedSampleHints] = useState<{ x?: string; y?: string }>();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const readableAccent = getReadableAccentColor(primaryColor, isDark);

  const preview = useMemo<{ data?: ParsedCSVResult; error?: string }>(() => {
    if (!rawText.trim()) return { error: 'Paste CSV/TSV rows or upload a .csv file.' };
    try {
      return { data: parseCSVToChartData(rawText, primaryColor) };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Unable to parse CSV data.' };
    }
  }, [rawText, primaryColor]);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawText(reader.result);
        setSelectedSampleHints(undefined);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadCurrentCSV = () => {
    const csv = serializeChartDataToCSV(currentSeries, currentDataPoints);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dataglyph-data.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleApply = () => {
    if (!preview.data) return;
    onImport(preview.data, selectedSampleHints);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[88vh] ${
          isDark
            ? 'bg-[#0f172a] border-white/10 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-5 py-4 border-b ${
            isDark ? 'border-white/10' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet size={18} style={{ color: readableAccent }} />
            <div>
              <h2 className="text-sm font-bold tracking-tight">Import CSV / Spreadsheet Data</h2>
              <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Paste comma, semicolon, or tab-separated rows (supports up to 6 series)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isDark ? 'text-slate-400 hover:bg-white/10 hover:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
            }`}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 custom-scrollbar">
          {/* Quick Actions: Upload, Download Current, Sample Datasets */}
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt,text/csv"
              className="hidden"
              onChange={handleFileUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                isDark
                  ? 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                  : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
              }`}
            >
              <Upload size={13} /> Upload .CSV / .TSV
            </button>

            <button
              type="button"
              onClick={handleDownloadCurrentCSV}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                isDark
                  ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Download size={13} /> Export Current CSV
            </button>

            <div className="flex-grow" />

            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_DATASETS.map((ds) => (
                <button
                  key={ds.id}
                  type="button"
                  onClick={() => {
                    setRawText(ds.csv);
                    setSelectedSampleHints({ x: ds.xAxisLabel, y: ds.yAxisLabel });
                  }}
                  className={`px-2.5 py-1 rounded-md border text-[10px] font-semibold cursor-pointer transition-colors ${
                    isDark
                      ? 'bg-indigo-500/10 border-indigo-400/20 text-indigo-300 hover:bg-indigo-500/20'
                      : 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                  }`}
                  title={ds.description}
                >
                  {ds.name}
                </button>
              ))}
            </div>
          </div>

          {/* Textarea */}
          <div className="space-y-1.5">
            <label
              className={`text-[10px] font-bold uppercase tracking-wider ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Raw Data
            </label>
            <textarea
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setSelectedSampleHints(undefined);
              }}
              rows={6}
              spellCheck={false}
              placeholder={`Month,Revenue,Expenses\nJan,65,42\nFeb,59,45\nMar,80,48`}
              className={`w-full rounded-xl border px-3 py-2.5 text-xs font-mono leading-relaxed focus:outline-none focus:ring-2 transition-all ${
                isDark
                  ? 'bg-slate-950/70 border-white/10 text-slate-100 focus:ring-cyan-500/40'
                  : 'bg-slate-50 border-slate-300 text-slate-900 focus:ring-teal-500/30'
              }`}
            />
          </div>

          {/* Error or Live Preview */}
          {preview.error ? (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-600 dark:text-rose-300">
              <AlertCircle size={14} className="shrink-0" />
              <span>{preview.error}</span>
            </div>
          ) : (
            preview.data && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                      isDark ? 'text-emerald-400' : 'text-emerald-700'
                    }`}
                  >
                    <Check size={12} />
                    Detected {preview.data.dataPoints.length} rows × {preview.data.series.length}{' '}
                    series ({preview.data.detectedDelimiter})
                  </span>
                </div>

                {preview.data.warnings.length > 0 && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-300">
                    {preview.data.warnings.join(' ')}
                  </p>
                )}

                <div
                  className={`rounded-xl border overflow-x-auto max-h-44 ${
                    isDark ? 'border-white/10' : 'border-slate-200'
                  }`}
                >
                  <table className="w-full text-left text-[11px] font-mono">
                    <thead className={isDark ? 'bg-white/5 text-slate-300' : 'bg-slate-100 text-slate-700'}>
                      <tr>
                        <th className="px-3 py-2 font-bold">Label</th>
                        {preview.data.series.map((s) => (
                          <th key={s.id} className="px-3 py-2 font-bold text-right">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: s.color }}
                              />
                              {s.name}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className={isDark ? 'divide-y divide-white/5' : 'divide-y divide-slate-200'}>
                      {preview.data.dataPoints.slice(0, 8).map((dp) => (
                        <tr key={dp.id}>
                          <td className="px-3 py-1.5 font-sans font-semibold">{dp.label}</td>
                          {preview.data!.series.map((s) => (
                            <td key={s.id} className="px-3 py-1.5 text-right">
                              {dp.values?.[s.id] ?? 0}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {preview.data.dataPoints.length > 8 && (
                  <p className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Showing first 8 of {preview.data.dataPoints.length} rows
                  </p>
                )}
              </div>
            )
          )}
        </div>

        {/* Footer */}
        <div
          className={`flex items-center justify-end gap-2 px-5 py-3.5 border-t ${
            isDark ? 'border-white/10 bg-slate-950/40' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              isDark ? 'text-slate-300 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!preview.data}
            onClick={handleApply}
            className="px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            style={{
              backgroundColor: readableAccent,
              color: '#ffffff',
            }}
          >
            Apply Data
          </button>
        </div>
      </div>
    </div>
  );
}
