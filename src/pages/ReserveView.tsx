import React, { useEffect, useState } from 'react';
import { Upload, Calculator, ShieldCheck } from 'lucide-react';
import { parseSpreadsheetFile } from '../utils/spreadsheet';
import { api } from '../services/api';
import type { Borehole, Mine, ReservePredictionInput, ReservePredictionResult } from '../types/mining';
import { ErrorBanner, KpiMetricCard, SectionHeader, SeverityText } from '../components/ui/EnterprisePrimitives';
import { GroupedBarChart } from '../components/charts/SvgCharts';
import { Geology3DViewport } from '../components/three/Geology3DViewport';

export function ReserveView({ refreshTrigger }: { refreshTrigger: number }) {
  const [mines, setMines] = useState<Mine[]>([]);
  const [boreholes, setBoreholes] = useState<Borehole[]>([]);
  const [input, setInput] = useState<ReservePredictionInput>({
    mineId: 'balaghat',
    boreholeId: 'BLG-BH-104',
    drillingDepthM: 380,
    oreThicknessM: 18,
    mnGradePct: 46.8,
    formation: 'Mansar Gondite',
    areaHa: 42.5,
    rockDensity: 3.45,
    recoveryFactor: 0.87,
  });

  const [result, setResult] = useState<ReservePredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const runEstimation = async (payload = input) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.predictReserve(payload);
      setResult(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const exp = await api.getExploration('all');
        setMines(exp.mines);
        setBoreholes(exp.boreholes);
        await runEstimation();
      } catch (err) {
        setError((err as Error).message);
      }
    })();
  }, [refreshTrigger]);

  const handleMineChange = (mineId: string) => {
    const bh = boreholes.find((b) => b.mineId === mineId);
    const next: ReservePredictionInput = {
      ...input,
      mineId,
      boreholeId: bh?.code || `${mineId.toUpperCase()}-BH-01`,
      drillingDepthM: bh?.totalDepthM || 240,
      oreThicknessM: bh?.oreThicknessM || 14,
      mnGradePct: bh?.mnGradePct || 41.5,
      formation: bh?.formation || 'Mansar Gondite',
      rockDensity: bh?.rockDensity || 3.35,
      recoveryFactor: bh?.recoveryFactor || 0.86,
    };
    setInput(next);
    void runEstimation(next);
  };

  const handleBatchUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { columns: cols, rows } = await parseSpreadsheetFile(file);
      if (rows.length === 0) {
        setUploadStatus('Uploaded spreadsheet contains no rows.');
        return;
      }
      const mapping: Record<string, string> = {};
      cols.forEach((c) => {
        const lc = c.toLowerCase();
        if (lc.includes('mine')) mapping[c] = 'mineId';
        else if (lc.includes('borehole') || lc.includes('code')) mapping[c] = 'code';
        else if (lc.includes('grade') || lc.includes('mn')) mapping[c] = 'mnGradePct';
        else if (lc.includes('thick')) mapping[c] = 'oreThicknessM';
        else mapping[c] = c;
      });
      await api.uploadDataset({
        name: file.name,
        domain: 'borehole',
        columns: cols,
        columnMapping: mapping,
        rows,
      });
      setUploadStatus(`Imported ${rows.length} borehole row(s) from ${file.name}. Switch to Real Data Mode in header to activate.`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="AI Reserve Estimation & Geological Block Modelling"
        subtitle="Separates statutory UNFC certified reserves from AI-estimated volumetric & kriging resource potential"
        actions={
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Borehole CSV / Excel</span>
            <input type="file" accept=".csv,.xlsx" onChange={handleBatchUpload} className="hidden" />
          </label>
        }
      />

      {uploadStatus && (
        <div className="text-xs bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-md px-3.5 py-2.5 text-emerald-800 dark:text-emerald-300">
          {uploadStatus}
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={() => void runEstimation()} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Estimation Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runEstimation();
          }}
          className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Borehole & Geological Parameters
          </h3>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="col-span-2">
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Mine ID</label>
              <select
                value={input.mineId}
                onChange={(e) => handleMineChange(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                {mines.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Borehole ID</label>
              <input
                type="text"
                value={input.boreholeId}
                onChange={(e) => setInput({ ...input, boreholeId: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Formation</label>
              <select
                value={input.formation}
                onChange={(e) => setInput({ ...input, formation: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                <option value="Mansar Gondite">Mansar Gondite</option>
                <option value="Sitasaongi Quartzite">Sitasaongi Quartzite</option>
                <option value="Lohangi Calc-Silicate">Lohangi Calc-Silicate</option>
                <option value="Tirodi Gneiss Contact">Tirodi Gneiss Contact</option>
                <option value="Chorbaoli Braunite">Chorbaoli Braunite</option>
                <option value="Lateritic Cap">Lateritic Cap</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Drilling Depth (m)</label>
              <input
                type="number"
                value={input.drillingDepthM}
                onChange={(e) => setInput({ ...input, drillingDepthM: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Ore Thickness (m)</label>
              <input
                type="number"
                step="0.5"
                value={input.oreThicknessM}
                onChange={(e) => setInput({ ...input, oreThicknessM: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Mn Grade (%)</label>
              <input
                type="number"
                step="0.1"
                value={input.mnGradePct}
                onChange={(e) => setInput({ ...input, mnGradePct: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Block Area (ha)</label>
              <input
                type="number"
                step="0.5"
                value={input.areaHa}
                onChange={(e) => setInput({ ...input, areaHa: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Rock Density (t/m³)</label>
              <input
                type="number"
                step="0.05"
                value={input.rockDensity}
                onChange={(e) => setInput({ ...input, rockDensity: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Recovery Factor</label>
              <input
                type="number"
                step="0.01"
                min="0.3"
                max="0.99"
                value={input.recoveryFactor}
                onChange={(e) => setInput({ ...input, recoveryFactor: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-md bg-slate-900 dark:bg-amber-600 text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-amber-500 transition-colors disabled:opacity-60"
          >
            <Calculator className="w-3.5 h-3.5" />
            {loading ? 'Calculating Block Model...' : 'Run AI Reserve Estimation'}
          </button>
        </form>

        {/* Results & Certified vs AI Distinction */}
        <div className="lg:col-span-8 space-y-4">
          {result && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <KpiMetricCard
                  label="Certified UNFC Reserve"
                  value={result.certifiedReserveMt.toFixed(2)}
                  unit="MT"
                  context="Statutory audited baseline"
                />
                <KpiMetricCard
                  label="AI Estimated Resource"
                  value={(result.aiEstimatedResourceTonnes / 1_000_000).toFixed(2)}
                  unit="MT"
                  context={`${result.aiEstimatedResourceTonnes.toLocaleString()} t (Uncertified AI)`}
                  tone="warning"
                />
                <KpiMetricCard
                  label="Recoverable Resource"
                  value={(result.aiEstimatedRecoverableTonnes / 1_000_000).toFixed(2)}
                  unit="MT"
                  context={`Vol: ${result.estimatedOreVolumeM3.toLocaleString()} m³`}
                  tone="positive"
                />
                <KpiMetricCard
                  label="Average Mn Grade"
                  value={`${result.avgMnGradePct}%`}
                  context={`Data Quality: ${result.dataQuality.score}/100`}
                />
              </div>

              {/* Confidence Interval & Model Provenance */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Uncertainty & Confidence Interval
                  </div>
                  <p className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    Range: {result.confidenceInterval95.lowerTonnes.toLocaleString()} t – {result.confidenceInterval95.upperTonnes.toLocaleString()} t
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">{result.confidenceInterval95.note}</p>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">Model & Data Quality</span>
                    <SeverityText level={result.dataQuality.status} />
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{result.modelInfo.algorithm}</p>
                  <p className="text-slate-500 dark:text-slate-400">{result.modelInfo.limitations}</p>
                </div>
              </div>

              {/* Depth Profile & Historical Comparison */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                  <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                    Depth-Wise Mn Grade Profile (% Mn)
                  </h4>
                  <div className="space-y-2">
                    {result.depthProfile.map((dp) => (
                      <div key={dp.depthM} className="flex items-center gap-2 text-xs">
                        <span className="w-14 font-mono tabular-nums text-slate-500">{dp.depthM}m</span>
                        <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded overflow-hidden">
                          <div
                            className={`h-full ${dp.mnGradePct >= 30 ? 'bg-amber-600' : 'bg-slate-400'}`}
                            style={{ width: `${Math.min(100, (dp.mnGradePct / 55) * 100)}%` }}
                          />
                        </div>
                        <span className="w-12 text-right font-mono tabular-nums">{dp.mnGradePct}%</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                  <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                    Historical Certified vs AI Estimation (MT)
                  </h4>
                  <GroupedBarChart
                    items={result.historicalComparison.map((h) => ({
                      label: h.year,
                      primary: h.certifiedMt,
                      secondary: h.aiEstimateMt,
                    }))}
                    primaryLabel="Certified UNFC (MT)"
                    secondaryLabel="AI Estimate (MT)"
                    unit="MT"
                    height={180}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Embedded 3D Orebody Block Visualization */}
      {result && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Interactive 3D Orebody Block Model ({result.mineName})
          </h3>
          <Geology3DViewport
            mineName={result.mineName}
            voxels={result.blockModel}
            boreholes={boreholes.filter((b) => b.mineId === result.mineId)}
            heightClass="h-[420px]"
          />
        </div>
      )}
    </div>
  );
}
