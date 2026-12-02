import React, { useEffect, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { api } from '../services/api';
import type { ForecastInput, ForecastModelName, ForecastResult, Mine } from '../types/mining';
import { ErrorBanner, KpiMetricCard, SectionHeader, SeverityText } from '../components/ui/EnterprisePrimitives';
import { MultiLineChart } from '../components/charts/SvgCharts';

export function ForecastingView({ refreshTrigger }: { refreshTrigger: number }) {
  const [mines, setMines] = useState<Mine[]>([]);
  const [input, setInput] = useState<ForecastInput>({
    mineId: 'dongri-buzurg',
    horizon: 'monthly',
    model: 'XGBoost',
    historicalProductionTonnes: 25400,
    monthlyTargetTonnes: 28000,
    dailyProductionTonnes: 828,
    rainfallMm: 146,
    soilMoisturePct: 41.2,
    blastingDelayHrs: 6.4,
    excavatorAvailabilityPct: 74.5,
    dumperAvailabilityPct: 82.0,
    crusherUptimePct: 80.5,
    equipmentDowntimeHrs: 68,
    workforceAvailabilityPct: 89.0,
    oreGradePct: 46.2,
  });

  const [result, setResult] = useState<ForecastResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runForecast = async (payload = input) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.forecastProduction(payload);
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
        const res = await api.getMines();
        setMines(res.mines);
        await runForecast();
      } catch (err) {
        setError((err as Error).message);
      }
    })();
  }, [refreshTrigger]);

  const handleMineSelect = (mineId: string) => {
    const m = mines.find((x) => x.id === mineId);
    if (!m) return;
    const next: ForecastInput = {
      ...input,
      mineId,
      historicalProductionTonnes: m.actualProductionTonnes,
      monthlyTargetTonnes: m.monthlyTargetTonnes,
      dailyProductionTonnes: Math.round(m.actualProductionTonnes / 30),
      rainfallMm: m.rainfallMm,
      soilMoisturePct: m.soilMoisturePct,
      excavatorAvailabilityPct: m.equipmentAvailabilityPct,
      dumperAvailabilityPct: Math.min(96, Number((m.equipmentAvailabilityPct + 2.5).toFixed(1))),
      oreGradePct: m.avgMnGradePct,
    };
    setInput(next);
    void runForecast(next);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Production Shortfall Prediction Engine"
        subtitle="Multi-model forecasting across Daily, Weekly & Monthly horizons with error benchmarking"
        actions={
          <div className="flex items-center gap-2">
            {(['daily', 'weekly', 'monthly'] as const).map((h) => (
              <button
                key={h}
                onClick={() => {
                  const next = { ...input, horizon: h };
                  setInput(next);
                  void runForecast(next);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                  input.horizon === h
                    ? 'bg-slate-900 dark:bg-amber-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {h}
              </button>
            ))}
          </div>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void runForecast()} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Operational Forecast Inputs */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runForecast();
          }}
          className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Forecast Drivers & Model
          </h3>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="col-span-2">
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Mine Site</label>
              <select
                value={input.mineId}
                onChange={(e) => handleMineSelect(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                {mines.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Forecasting Model</label>
              <select
                value={input.model}
                onChange={(e) => setInput({ ...input, model: e.target.value as ForecastModelName })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                <option value="XGBoost">XGBoost (Gradient Boosted Trees)</option>
                <option value="Random Forest">Random Forest Ensemble</option>
                <option value="SARIMA">SARIMA (Seasonal Time Series)</option>
                <option value="Linear Regression">Linear Regression (OLS)</option>
              </select>
            </div>

            {(
              [
                ['historicalProductionTonnes', 'Historical Prod (t)'],
                ['monthlyTargetTonnes', 'Monthly Target (t)'],
                ['dailyProductionTonnes', 'Daily Rate (t)'],
                ['rainfallMm', 'Rainfall (mm)'],
                ['soilMoisturePct', 'Soil Moisture (%)'],
                ['blastingDelayHrs', 'Blasting Delay (hrs)'],
                ['excavatorAvailabilityPct', 'Excavator Avail (%)'],
                ['dumperAvailabilityPct', 'Dumper Avail (%)'],
                ['crusherUptimePct', 'Crusher Uptime (%)'],
                ['equipmentDowntimeHrs', 'Downtime (hrs)'],
                ['workforceAvailabilityPct', 'Workforce Avail (%)'],
                ['oreGradePct', 'Ore Grade (% Mn)'],
              ] as Array<[keyof ForecastInput, string]>
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-slate-500 dark:text-slate-400 mb-1 truncate">{label}</label>
                <input
                  type="number"
                  step="0.1"
                  value={input[field] as number}
                  onChange={(e) => setInput({ ...input, [field]: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-md bg-slate-900 dark:bg-amber-600 text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-amber-500 transition-colors disabled:opacity-60"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            {loading ? 'Forecasting...' : 'Run Production Forecast'}
          </button>
        </form>

        {/* Forecast Results */}
        <div className="lg:col-span-8 space-y-4">
          {result && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <KpiMetricCard
                  label={`Predicted (${result.horizon})`}
                  value={result.predictedProductionTonnes.toLocaleString()}
                  unit="t"
                  context={`90% Band: ${result.uncertaintyRange.lower.toLocaleString()}–${result.uncertaintyRange.upper.toLocaleString()} t`}
                />
                <KpiMetricCard
                  label="Target Allocation"
                  value={result.targetTonnes.toLocaleString()}
                  unit="t"
                  context={`Model: ${result.selectedModel}`}
                />
                <KpiMetricCard
                  label="Expected Shortfall"
                  value={result.expectedShortfallTonnes.toLocaleString()}
                  unit="t"
                  context={`Achievement: ${result.achievementPct}%`}
                  tone={result.expectedShortfallTonnes > 0 ? 'warning' : 'positive'}
                />
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col justify-between">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Shortfall Risk</div>
                  <div className="py-1">
                    <SeverityText level={result.shortfallRisk} />
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Mode: {result.dataMode}</div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  Actual vs Predicted & Target Trajectory ({result.mineName})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                  Includes rolling historical validation and forward horizon with uncertainty envelope
                </p>
                <MultiLineChart data={result.series} unit="t" />
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                  Model Benchmark Comparison (Rolling Backtest Accuracy)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <th className="py-2 pr-3 text-left font-medium">Model</th>
                        <th className="py-2 px-2 text-right font-medium">Predicted (t)</th>
                        <th className="py-2 px-2 text-right font-medium">MAE (t)</th>
                        <th className="py-2 px-2 text-right font-medium">RMSE (t)</th>
                        <th className="py-2 px-2 text-right font-medium">MAPE (%)</th>
                        <th className="py-2 pl-2 text-right font-medium">R²</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                      {result.modelComparison.map((m) => (
                        <tr
                          key={m.model}
                          className={
                            m.model === result.selectedModel
                              ? 'bg-amber-50/70 dark:bg-amber-950/20 font-medium'
                              : ''
                          }
                        >
                          <td className="py-2.5 pr-3 text-slate-900 dark:text-slate-100">{m.model}</td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                            {m.predictedTonnes.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums">{m.mae.toLocaleString()}</td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums">{m.rmse.toLocaleString()}</td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums">{m.mapePct}%</td>
                          <td className="py-2.5 pl-2 text-right font-mono tabular-nums">{m.r2}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
