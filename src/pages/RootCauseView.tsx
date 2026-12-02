import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { Mine, RootCauseAnalysisResult } from '../types/mining';
import { ErrorBanner, KpiMetricCard, SectionHeader, SeverityText } from '../components/ui/EnterprisePrimitives';
import { ShapWaterfallChart } from '../components/charts/SvgCharts';

export function RootCauseView({ refreshTrigger }: { refreshTrigger: number }) {
  const [mines, setMines] = useState<Mine[]>([]);
  const [mineId, setMineId] = useState<string>('dongri-buzurg');
  const [analysis, setAnalysis] = useState<RootCauseAnalysisResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalysis = async (targetMineId = mineId) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.analyzeRootCause(targetMineId);
      setAnalysis(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const mRes = await api.getMines();
        setMines(mRes.mines);
        await loadAnalysis(mineId);
      } catch (err) {
        setError((err as Error).message);
      }
    })();
  }, [refreshTrigger]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Explainable Root Cause Analysis (SHAP Attribution)"
        subtitle="Decomposes monthly production shortfall into physical, fleet, weather, and operational drivers"
        actions={
          <select
            value={mineId}
            onChange={(e) => {
              setMineId(e.target.value);
              void loadAnalysis(e.target.value);
            }}
            className="px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          >
            {mines.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadAnalysis()} />}

      {loading && !analysis ? (
        <div className="h-48 rounded-lg bg-slate-200/60 dark:bg-slate-800/50 animate-pulse" />
      ) : (
        analysis && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiMetricCard
                label="SHAP Base Value (Monthly Target)"
                value={analysis.baselineTargetTonnes.toLocaleString()}
                unit="t"
              />
              <KpiMetricCard
                label="Actual Monthly Output"
                value={analysis.actualOrPredictedTonnes.toLocaleString()}
                unit="t"
                tone="warning"
              />
              <KpiMetricCard
                label="Explained Production Shortfall"
                value={`-${analysis.totalShortfallTonnes.toLocaleString()}`}
                unit="t"
                tone="critical"
              />
            </div>

            {/* Plain-language executive explanation */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                Plain-Language Diagnostic Summary
              </h3>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {analysis.executiveNarrative}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  SHAP Marginal Loss Attribution
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Additive tonnage impact summing from Target down to Actual output
                </p>
                <ShapWaterfallChart factors={analysis.factors} />
              </div>

              <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Factor Breakdown & Corrective Engineering Actions
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {analysis.factors.map((f) => (
                    <div key={f.factor} className="py-3 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {f.factor}
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                            {f.contributionPct}% · -{f.estimatedLossTonnes.toLocaleString()} t
                          </span>
                          <SeverityText level={f.severity} />
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{f.plainExplanation}</p>
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                        Action: {f.correctiveAction}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}
