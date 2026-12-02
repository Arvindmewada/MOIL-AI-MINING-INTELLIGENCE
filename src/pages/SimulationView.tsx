import React, { useEffect, useState } from 'react';
import { Play, Save, Download } from 'lucide-react';
import { exportToExcelFile } from '../utils/spreadsheet';
import { api } from '../services/api';
import type { Mine, SimulationInput, SimulationResult } from '../types/mining';
import { ErrorBanner, KpiMetricCard, SectionHeader } from '../components/ui/EnterprisePrimitives';
import { GroupedBarChart } from '../components/charts/SvgCharts';

export function SimulationView({ refreshTrigger }: { refreshTrigger: number }) {
  const [mines, setMines] = useState<Mine[]>([]);
  const [savedScenarios, setSavedScenarios] = useState<SimulationResult[]>([]);
  const [input, setInput] = useState<SimulationInput>({
    name: 'Fleet Boost + Dewatering Plan',
    mineId: 'dongri-buzurg',
    rainfallMm: 95,
    equipmentAvailabilityPct: 88,
    numDumpers: 12,
    excavatorAvailabilityPct: 89,
    blastingDelayHrs: 2.5,
    crusherUptimePct: 92,
    equipmentDowntimeHrs: 24,
    workforceAvailabilityPct: 93,
  });

  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSimulation = async (payload = input) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.runSimulation(payload);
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
        const [mRes, sRes] = await Promise.all([api.getMines(), api.getSimulations()]);
        setMines(mRes.mines);
        setSavedScenarios(sRes.simulations);
        await runSimulation();
      } catch (err) {
        setError((err as Error).message);
      }
    })();
  }, [refreshTrigger]);

  const handleSave = async () => {
    if (!result) return;
    setSaving(true);
    try {
      const res = await api.saveSimulation({
        ...result,
        name: input.name?.trim() || result.name,
      });
      setSavedScenarios(res.simulations);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    if (!result) return;
    await exportToExcelFile({
      filename: `MOIL_WhatIf_${result.mineId}.xlsx`,
      sheetName: 'Simulation_Result',
      metaLines: [`MOIL What-If Simulation: ${result.name} (${result.mineName})`],
      headers: [
        'Scenario',
        'Mine',
        'Baseline (t)',
        'Simulated (t)',
        'Target (t)',
        'Baseline Shortfall (t)',
        'Simulated Shortfall (t)',
        'Shortfall Reduction (t)',
        'Equipment Impact (t)',
        'Weather Impact (t)',
        'Recovery (%)',
      ],
      rows: [
        [
          result.name,
          result.mineName,
          result.baselineProductionTonnes,
          result.simulatedProductionTonnes,
          result.monthlyTargetTonnes,
          result.baselineShortfallTonnes,
          result.expectedShortfallTonnes,
          result.shortfallReductionTonnes,
          result.equipmentImpactTonnes,
          result.weatherImpactTonnes,
          result.productionRecoveryPct,
        ],
      ],
    });
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="What-If Operational Simulation Engine"
        subtitle="Deterministic elasticity simulation comparing baseline forecast against perturbed operational parameters"
        actions={
          result && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Scenario'}
              </button>
              <button
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" /> Export Excel
              </button>
            </div>
          )
        }
      />

      {error && <ErrorBanner message={error} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Simulation Sliders */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Scenario Name</label>
              <input
                type="text"
                value={input.name || ''}
                onChange={(e) => setInput({ ...input, name: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Target Mine</label>
              <select
                value={input.mineId}
                onChange={(e) => setInput({ ...input, mineId: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                {mines.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            {(
              [
                ['rainfallMm', 'Rainfall (mm)', 0, 300, 5],
                ['equipmentAvailabilityPct', 'Equipment Availability (%)', 50, 98, 1],
                ['numDumpers', 'Active Dumpers (count)', 4, 24, 1],
                ['excavatorAvailabilityPct', 'Excavator Availability (%)', 50, 98, 1],
                ['blastingDelayHrs', 'Blasting Delay (hrs/wk)', 0, 20, 0.5],
                ['crusherUptimePct', 'Crusher Uptime (%)', 55, 99, 1],
                ['equipmentDowntimeHrs', 'Equipment Downtime (hrs)', 0, 150, 2],
                ['workforceAvailabilityPct', 'Workforce Availability (%)', 65, 100, 1],
              ] as Array<[keyof SimulationInput, string, number, number, number]>
            ).map(([key, label, min, max, step]) => (
              <div key={key}>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-700 dark:text-slate-300">{label}</span>
                  <span className="font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400">
                    {input[key]}
                  </span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={input[key] as number}
                  onChange={(e) => setInput({ ...input, [key]: Number(e.target.value) })}
                  className="w-full accent-amber-600"
                />
              </div>
            ))}
          </div>

          <button
            onClick={() => void runSimulation()}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-slate-900 dark:bg-amber-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-amber-500 transition-colors disabled:opacity-60"
          >
            <Play className="w-3.5 h-3.5" />
            {loading ? 'Simulating...' : 'RUN SIMULATION'}
          </button>
        </div>

        {/* Simulation Outputs */}
        <div className="lg:col-span-7 space-y-4">
          {result && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <KpiMetricCard
                  label="Baseline Production"
                  value={result.baselineProductionTonnes.toLocaleString()}
                  unit="t"
                  context={`Shortfall: -${result.baselineShortfallTonnes.toLocaleString()} t`}
                />
                <KpiMetricCard
                  label="Simulated Production"
                  value={result.simulatedProductionTonnes.toLocaleString()}
                  unit="t"
                  context={`Target: ${result.monthlyTargetTonnes.toLocaleString()} t`}
                  tone={result.simulatedProductionTonnes >= result.baselineProductionTonnes ? 'positive' : 'warning'}
                />
                <KpiMetricCard
                  label="Shortfall Reduction"
                  value={`${result.shortfallReductionTonnes >= 0 ? '+' : ''}${result.shortfallReductionTonnes.toLocaleString()}`}
                  unit="t"
                  context={`Remaining Shortfall: ${result.expectedShortfallTonnes.toLocaleString()} t`}
                  tone={result.shortfallReductionTonnes > 0 ? 'positive' : 'warning'}
                />
                <KpiMetricCard
                  label="Production Recovery"
                  value={`${result.productionRecoveryPct >= 0 ? '+' : ''}${result.productionRecoveryPct}%`}
                  context={`Equip: ${result.equipmentImpactTonnes >= 0 ? '+' : ''}${result.equipmentImpactTonnes}t · Wx: ${result.weatherImpactTonnes >= 0 ? '+' : ''}${result.weatherImpactTonnes}t`}
                  tone={result.productionRecoveryPct >= 0 ? 'positive' : 'critical'}
                />
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                  Baseline vs Simulation Comparison ({result.mineName})
                </h3>
                <GroupedBarChart
                  items={result.breakdownComparison.map((b) => ({
                    label: b.metric,
                    primary: b.baseline,
                    secondary: b.simulated,
                  }))}
                  primaryLabel="Baseline (t)"
                  secondaryLabel="Simulated (t)"
                  unit="t"
                  height={200}
                />
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                  Suggested Operational Actions
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {result.suggestedActions.map((act, i) => (
                    <li key={i}>{act}</li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {/* Saved Scenarios Comparison Table */}
          {savedScenarios.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                Saved Scenario Comparison ({savedScenarios.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2 pr-2 text-left font-medium">Scenario</th>
                      <th className="py-2 px-2 text-left font-medium">Mine</th>
                      <th className="py-2 px-2 text-right font-medium">Baseline (t)</th>
                      <th className="py-2 px-2 text-right font-medium">Simulated (t)</th>
                      <th className="py-2 pl-2 text-right font-medium">Recovery</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {savedScenarios.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2 pr-2 font-medium text-slate-900 dark:text-slate-100">{s.name}</td>
                        <td className="py-2 px-2 text-slate-500">{s.mineName.replace(' Mine', '')}</td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">{s.baselineProductionTonnes.toLocaleString()}</td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums font-semibold">{s.simulatedProductionTonnes.toLocaleString()}</td>
                        <td className="py-2 pl-2 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          {s.productionRecoveryPct >= 0 ? '+' : ''}{s.productionRecoveryPct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
