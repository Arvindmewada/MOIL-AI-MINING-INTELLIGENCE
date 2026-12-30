import React, { useEffect, useState } from 'react';
import { FileDown, FilePlus2, FileText } from 'lucide-react';
import { exportToExcelFile } from '../utils/spreadsheet';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { api } from '../services/api';
import type { GeneratedReport, Mine, ReportType } from '../types/mining';
import { ErrorBanner, SectionHeader } from '../components/ui/EnterprisePrimitives';

const REPORT_TYPES: ReportType[] = [
  'Executive Summary',
  'Exploration Report',
  'Resource Estimation Report',
  'Production Forecasting Report',
  'Shortfall Analysis Report',
  'Root Cause Report',
  'Equipment Utilization Report',
  'Recommendation Report',
  'Simulation Report',
];

export function ReportsView({ refreshTrigger }: { refreshTrigger: number }) {
  const [reports, setReports] = useState<GeneratedReport[]>([]);
  const [mines, setMines] = useState<Mine[]>([]);
  const [reportType, setReportType] = useState<ReportType>('Executive Summary');
  const [mineId, setMineId] = useState('all');
  const [period, setPeriod] = useState('2026-12');
  const [format, setFormat] = useState<'PDF' | 'Excel' | 'CSV'>('PDF');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [rRes, mRes] = await Promise.all([api.getReports(), api.getMines()]);
        setReports(rRes.reports);
        setMines(mRes.mines);
      } catch (err) {
        setError((err as Error).message);
      }
    })();
  }, [refreshTrigger]);

  const downloadReportFile = (rep: GeneratedReport, exportFormat: 'PDF' | 'Excel' | 'CSV') => {
    if (exportFormat === 'PDF') {
      const doc = new jsPDF();
      doc.setFontSize(15);
      doc.text('MOIL AI MINING INTELLIGENCE PLATFORM', 14, 18);
      doc.setFontSize(11);
      doc.text(rep.title, 14, 26);
      doc.setFontSize(9);
      doc.setTextColor(90);
      doc.text(`Generated: ${new Date(rep.generatedAt).toLocaleString()} | Mine: ${rep.mineName} | Period: ${rep.period}`, 14, 33);
      doc.text(`Data Mode: ${rep.dataMode} | Source: ${rep.dataSource}`, 14, 39);
      doc.text(`Models: ${rep.modelInfo}`, 14, 45);

      const metricLine = rep.summaryMetrics.map((m) => `${m.label}: ${m.value}`).join('   |   ');
      doc.setTextColor(20);
      doc.text(metricLine, 14, 53);

      autoTable(doc, {
        startY: 59,
        head: [rep.tableHeaders],
        body: rep.tableRows,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [15, 23, 42] },
      });

      const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 150;
      doc.setFontSize(8);
      doc.setTextColor(100);
      doc.text(`Limitations: ${rep.limitations}`, 14, finalY + 10, { maxWidth: 180 });
      doc.save(`${rep.type.replace(/\s+/g, '_')}_${rep.mineId}.pdf`);
    } else if (exportFormat === 'Excel') {
      void exportToExcelFile({
        filename: `${rep.type.replace(/\s+/g, '_')}_${rep.mineId}.xlsx`,
        sheetName: 'MOIL_Report',
        metaLines: [
          'MOIL AI Mining Intelligence Platform',
          rep.title,
          `Generated: ${rep.generatedAt} | Mode: ${rep.dataMode} | Period: ${rep.period}`,
          `Models: ${rep.modelInfo}`,
          `Limitations: ${rep.limitations}`,
        ],
        headers: rep.tableHeaders,
        rows: rep.tableRows,
      });
    } else {
      const lines = [
        `"${rep.title}"`,
        `"Mode: ${rep.dataMode} | Generated: ${rep.generatedAt} | Limitations: ${rep.limitations}"`,
        rep.tableHeaders.map((h) => `"${h}"`).join(','),
        ...rep.tableRows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
      ];
      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${rep.type.replace(/\s+/g, '_')}_${rep.mineId}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    try {
      const res = await api.generateReport({ type: reportType, mineId, period, format });
      setReports((prev) => [res.report, ...prev]);
      downloadReportFile(res.report, format);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Reporting & Export Center"
        subtitle="Generate branded PDF, Excel & CSV engineering reports with model lineage, data source mode & limitations"
      />

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Complete Project Report / Thesis (70 Pages)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Times New Roman (14/13/12 pt), justified text, 1.5/2.0 spacing, 1.5&quot; left binding margin, centered pagination, 20 figures, 34 tables, indexed TOC, and Appendix A User Manual.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="/MOIL_AI_Mining_Project_Report.pdf"
            download="MOIL_AI_Mining_Project_Report.pdf"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium bg-slate-900 dark:bg-amber-600 text-white hover:bg-slate-800 dark:hover:bg-amber-500 whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" />
            Download PDF (70 pp)
          </a>
          <a
            href="/MOIL_AI_Mining_Project_Report.docx"
            download="MOIL_AI_Mining_Project_Report.docx"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" />
            Download Word (.docx)
          </a>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      <form
        onSubmit={handleGenerate}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end text-xs"
      >
        <div className="lg:col-span-2">
          <label className="block text-slate-500 dark:text-slate-400 mb-1">Report Type</label>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportType)}
            className="w-full px-2.5 py-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            {REPORT_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-slate-500 dark:text-slate-400 mb-1">Mine Scope</label>
          <select
            value={mineId}
            onChange={(e) => setMineId(e.target.value)}
            className="w-full px-2.5 py-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value="all">All MOIL Mines</option>
            {mines.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">Period</label>
            <input
              type="text"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="w-full px-2.5 py-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as 'PDF' | 'Excel' | 'CSV')}
              className="w-full px-2.5 py-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              <option value="PDF">PDF</option>
              <option value="Excel">Excel (.xlsx)</option>
              <option value="CSV">CSV</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={generating}
          className="inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-md bg-slate-900 dark:bg-amber-600 text-white font-medium hover:bg-slate-800 dark:hover:bg-amber-500 disabled:opacity-60 whitespace-nowrap"
        >
          <FilePlus2 className="w-3.5 h-3.5" />
          {generating ? 'Generating...' : 'Generate & Download'}
        </button>
      </form>

      {/* Generated Reports Archive */}
      <div className="space-y-3">
        {reports.map((rep) => (
          <div
            key={rep.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{rep.title}</h3>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {rep.mineName} · Period {rep.period} · Mode: {rep.dataMode} · Generated {new Date(rep.generatedAt).toLocaleString()}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {(['PDF', 'Excel', 'CSV'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => downloadReportFile(rep, fmt)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <FileDown className="w-3 h-3" /> {fmt}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs font-mono tabular-nums">
              {rep.summaryMetrics.map((m) => (
                <div key={m.label} className="px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-800/70">
                  <span className="text-slate-500 font-sans">{m.label}: </span>
                  <strong className="text-slate-900 dark:text-slate-100">{m.value}</strong>
                </div>
              ))}
            </div>

            <div className="text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2">
              <strong>Lineage:</strong> {rep.modelInfo} · <strong>Limitations:</strong> {rep.limitations}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
