import React, { useEffect, useState } from 'react';
import { Upload, Sparkles, Trash2, FileSpreadsheet, AlertTriangle } from 'lucide-react';
import { parseSpreadsheetFile } from '../utils/spreadsheet';
import { api } from '../services/api';
import type { AuthUser, DataMode, DatasetDomain, UploadedDataset } from '../types/mining';
import { ErrorBanner, SectionHeader, SeverityText } from '../components/ui/EnterprisePrimitives';

const EXPECTED_FIELDS: Record<DatasetDomain, string[]> = {
  borehole: ['mineId', 'code', 'mnGradePct', 'oreThicknessM', 'totalDepthM', 'formation', 'rockDensity'],
  production: ['mineId', 'month', 'targetTonnes', 'actualTonnes', 'rainfallMm', 'equipmentAvailabilityPct'],
  equipment: ['id', 'name', 'category', 'mineId', 'availabilityPct', 'utilizationPct', 'downtimeHrs'],
  geological: ['mineId', 'formation', 'mnGradePct', 'areaHa'],
  weather: ['mineId', 'rainfallMm', 'soilMoisturePct', 'lstCelsius'],
};

export function DataManagementView({
  dataMode,
  onModeChange,
  authUser,
  onOpenAuthModal,
  refreshTrigger,
}: {
  dataMode: DataMode;
  onModeChange: (mode: DataMode) => void;
  authUser: AuthUser | null;
  onOpenAuthModal: () => void;
  refreshTrigger: number;
}) {
  const [datasets, setDatasets] = useState<UploadedDataset[]>([]);
  const [domain, setDomain] = useState<DatasetDomain>('production');
  const [stagedFile, setStagedFile] = useState<{
    name: string;
    columns: string[];
    rows: Array<Record<string, string | number | null>>;
  } | null>(null);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [selectedDs, setSelectedDs] = useState<UploadedDataset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadDatasets = async () => {
    setError(null);
    try {
      const res = await api.getDatasets();
      setDatasets(res.datasets);
      if (res.datasets.length > 0 && !selectedDs) {
        setSelectedDs(res.datasets[0]);
      }
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    void loadDatasets();
  }, [refreshTrigger]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setSuccessMsg(null);
    try {
      const { columns: cols, rows } = await parseSpreadsheetFile(file);
      if (rows.length === 0) {
        setError('Uploaded file contains no data rows.');
        return;
      }
      const autoMap: Record<string, string> = {};
      const expected = EXPECTED_FIELDS[domain];
      cols.forEach((col) => {
        const match = expected.find((f) => f.toLowerCase() === col.toLowerCase()) || '';
        autoMap[col] = match;
      });
      setStagedFile({ name: file.name, columns: cols, rows });
      setColumnMapping(autoMap);
    } catch (err) {
      setError(`Failed to parse spreadsheet: ${(err as Error).message}`);
    }
  };

  const handleLoadSampleTemplate = () => {
    const sampleRows =
      domain === 'production'
        ? [
            { mineId: 'balaghat', month: '2026-11', targetTonnes: 32500, actualTonnes: 30200, rainfallMm: 28, equipmentAvailabilityPct: 86 },
            { mineId: 'dongri-buzurg', month: '2026-11', targetTonnes: 28000, actualTonnes: 25900, rainfallMm: 34, equipmentAvailabilityPct: 83 },
          ]
        : [
            { mineId: 'balaghat', code: 'BLG-NEW-01', mnGradePct: 45.4, oreThicknessM: 16.5, totalDepthM: 360, formation: 'Mansar Gondite', rockDensity: 3.42 },
            { mineId: 'dongri-buzurg', code: 'DBZ-NEW-02', mnGradePct: 47.1, oreThicknessM: 19.0, totalDepthM: 190, formation: 'Sitasaongi Quartzite', rockDensity: 3.48 },
          ];
    const cols = Object.keys(sampleRows[0]);
    const map: Record<string, string> = {};
    cols.forEach((c) => (map[c] = c));
    setStagedFile({ name: `moil_${domain}_template.csv`, columns: cols, rows: sampleRows });
    setColumnMapping(map);
  };

  const handleUploadCommit = async () => {
    if (!stagedFile) return;
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await api.uploadDataset({
        name: stagedFile.name,
        domain,
        columns: stagedFile.columns,
        columnMapping,
        rows: stagedFile.rows,
      });
      setDatasets((prev) => [res.dataset, ...prev]);
      setSelectedDs(res.dataset);
      setStagedFile(null);
      setSuccessMsg(`Validated and stored ${res.dataset.name} (Quality Score: ${res.dataset.qualityScore}%).`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleClean = async (id: string) => {
    try {
      const res = await api.cleanDataset(id);
      setDatasets((prev) => prev.map((d) => (d.id === id ? res.dataset : d)));
      setSelectedDs(res.dataset);
      setSuccessMsg(`Cleaned missing values and duplicates in ${res.dataset.name}.`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!authUser) {
      onOpenAuthModal();
      return;
    }
    try {
      await api.deleteDataset(id);
      setDatasets((prev) => prev.filter((d) => d.id !== id));
      if (selectedDs?.id === id) setSelectedDs(null);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Data Management, Schema Validation & Quality Control"
        subtitle="Upload CSV/Excel mining datasets, map schema columns, clean anomalies, and govern Real Data Mode"
        actions={
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-xs">
            <button
              onClick={() => onModeChange('DEMO')}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                dataMode === 'DEMO'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Demo Mode
            </button>
            <button
              onClick={() => onModeChange('REAL')}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                dataMode === 'REAL'
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Real Data Mode
            </button>
          </div>
        }
      />

      {dataMode === 'REAL' && datasets.filter((d) => d.status !== 'Invalid').length === 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg p-3.5 flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Real Data Mode is active, but no validated datasets are uploaded yet. Upload a CSV/Excel dataset below or switch back to Demo Mode.
          </span>
        </div>
      )}

      {error && <ErrorBanner message={error} />}
      {successMsg && (
        <div className="text-xs bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-md px-3.5 py-2 text-emerald-800 dark:text-emerald-300">
          {successMsg}
        </div>
      )}

      {/* Upload & Column Mapping Workbench */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs">
            <label className="font-medium text-slate-700 dark:text-slate-300">Dataset Domain:</label>
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value as DatasetDomain)}
              className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              <option value="production">Production Dataset</option>
              <option value="borehole">Borehole Dataset</option>
              <option value="equipment">Equipment Telemetry Dataset</option>
              <option value="geological">Geological Survey Dataset</option>
              <option value="weather">Weather & Moisture Dataset</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleLoadSampleTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Load Template Preview
            </button>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 dark:bg-amber-600 text-white hover:bg-slate-800 dark:hover:bg-amber-500 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Select CSV / Excel File</span>
              <input type="file" accept=".csv,.xlsx" onChange={handleFileSelect} className="hidden" />
            </label>
          </div>
        </div>

        {stagedFile && (
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Staged File: {stagedFile.name} ({stagedFile.rows.length} rows)
              </div>
              <button
                onClick={handleUploadCommit}
                className="px-4 py-1.5 rounded bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-600"
              >
                Validate & Ingest Dataset
              </button>
            </div>

            {/* Column Mapping Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs">
              {stagedFile.columns.map((col) => (
                <div key={col} className="flex items-center justify-between gap-2 p-2 rounded bg-slate-50 dark:bg-slate-800/60">
                  <span className="font-mono truncate">{col}</span>
                  <select
                    value={columnMapping[col] || ''}
                    onChange={(e) => setColumnMapping((m) => ({ ...m, [col]: e.target.value }))}
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="">-- Ignore --</option>
                    {EXPECTED_FIELDS[domain].map((target) => (
                      <option key={target} value={target}>{target}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {/* Preview Table */}
            <div className="overflow-x-auto max-h-48 border border-slate-200 dark:border-slate-800 rounded">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80">
                  <tr>
                    {stagedFile.columns.map((c) => (
                      <th key={c} className="py-1.5 px-2.5 text-left font-mono font-medium">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {stagedFile.rows.slice(0, 5).map((r, i) => (
                    <tr key={i}>
                      {stagedFile.columns.map((c) => (
                        <td key={c} className="py-1.5 px-2.5 font-mono">
                          {r[c] === null ? <span className="text-red-500">NULL</span> : String(r[c])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Upload History & Quality Inspection */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Uploaded Dataset Registry ({datasets.length})
          </h3>
          {datasets.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No custom datasets uploaded yet. Use the upload workbench above to ingest CSV or Excel spreadsheets.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-2 text-left font-medium">Dataset</th>
                    <th className="py-2 px-2 text-left font-medium">Domain</th>
                    <th className="py-2 px-2 text-right font-medium">Rows</th>
                    <th className="py-2 px-2 text-right font-medium">Quality</th>
                    <th className="py-2 px-2 text-left font-medium">Status</th>
                    <th className="py-2 pl-2 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {datasets.map((ds) => (
                    <tr
                      key={ds.id}
                      onClick={() => setSelectedDs(ds)}
                      className={`cursor-pointer ${
                        selectedDs?.id === ds.id ? 'bg-amber-50/60 dark:bg-amber-950/20' : ''
                      }`}
                    >
                      <td className="py-2 pr-2 font-medium">{ds.name}</td>
                      <td className="py-2 px-2 capitalize text-slate-500">{ds.domain}</td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums">{ds.rowCount}</td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums font-semibold">{ds.qualityScore}%</td>
                      <td className="py-2 px-2"><SeverityText level={ds.status} /></td>
                      <td className="py-2 pl-2 text-right space-x-2">
                        {(ds.missingValueCount > 0 || ds.duplicateRowCount > 0) && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleClean(ds.id);
                            }}
                            className="text-amber-700 dark:text-amber-400 hover:underline inline-flex items-center gap-0.5"
                          >
                            <Sparkles className="w-3 h-3" /> Clean
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDelete(ds.id);
                          }}
                          className="text-red-600 dark:text-red-400 hover:underline inline-flex items-center gap-0.5"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Data Quality & Error Report
          </h3>
          {selectedDs ? (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/60">
                  <div className="text-[10px] text-slate-500 font-sans">Quality Score</div>
                  <div className="font-semibold">{selectedDs.qualityScore}%</div>
                </div>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/60">
                  <div className="text-[10px] text-slate-500 font-sans">Missing Cells</div>
                  <div className="font-semibold">{selectedDs.missingValueCount}</div>
                </div>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/60">
                  <div className="text-[10px] text-slate-500 font-sans">Duplicates</div>
                  <div className="font-semibold">{selectedDs.duplicateRowCount}</div>
                </div>
              </div>
              {selectedDs.validationErrors.length === 0 ? (
                <p className="text-emerald-700 dark:text-emerald-400">
                  Schema validated cleanly. Safe for AI/ML model inference in Real Data Mode.
                </p>
              ) : (
                <ul className="space-y-1 text-red-700 dark:text-red-400 list-disc pl-4">
                  {selectedDs.validationErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500">Select an uploaded dataset to inspect schema validation results.</p>
          )}
        </div>
      </div>
    </div>
  );
}
