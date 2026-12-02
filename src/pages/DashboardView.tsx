import React, { useEffect, useState } from 'react';
import { SlidersHorizontal, Bookmark, ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import type { DashboardSummary, EquipmentCategory, MineType } from '../types/mining';
import type { ModuleId } from '../config/navigation';
import {
  ErrorBanner,
  KpiMetricCard,
  SectionHeader,
  SeverityText,
  SkeletonGrid,
} from '../components/ui/EnterprisePrimitives';
import { GroupedBarChart, MultiLineChart } from '../components/charts/SvgCharts';

interface DashboardFilters {
  mineId: string;
  dateRange: '3M' | '6M' | '12M';
  productionType: 'all' | MineType;
  resourceCategory: 'all' | 'Certified' | 'AI-Inferred';
  equipmentCategory: 'all' | EquipmentCategory;
}

export function DashboardView({
  onNavigate,
  refreshTrigger,
}: {
  onNavigate: (id: ModuleId) => void;
  refreshTrigger: number;
}) {
  const [filters, setFilters] = useState<DashboardFilters>({
    mineId: 'all',
    dateRange: '12M',
    productionType: 'all',
    resourceCategory: 'all',
    equipmentCategory: 'all',
  });
  const [savedPresetName, setSavedPresetName] = useState<string | null>(null);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showEquipChart, setShowEquipChart] = useState(true);
  const [showCustomize, setShowCustomize] = useState(false);

  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getDashboardSummary(filters);
      setData(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSummary();
  }, [filters, refreshTrigger]);

  // Aggregate monthly trend series across filtered mines
  const aggregatedTrends = React.useMemo(() => {
    if (!data) return [];
    const byMonth = new Map<string, { target: number; actual: number; predicted: number }>();
    data.monthlyTrends.forEach((rec) => {
      const cur = byMonth.get(rec.month) || { target: 0, actual: 0, predicted: 0 };
      cur.target += rec.targetTonnes;
      cur.actual += rec.actualTonnes;
      cur.predicted += rec.predictedTonnes;
      byMonth.set(rec.month, cur);
    });
    return Array.from(byMonth.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, vals]) => ({
        label: month,
        target: vals.target,
        actual: vals.actual,
        predicted: vals.predicted,
      }));
  }, [data]);

  const handleSavePreset = () => {
    const mineLabel = filters.mineId === 'all' ? 'All Mines' : filters.mineId;
    setSavedPresetName(`${mineLabel} · ${filters.dateRange} · ${filters.productionType}`);
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <SkeletonGrid count={4} />
        <SkeletonGrid count={4} />
      </div>
    );
  }

  if (error) {
    return <ErrorBanner message={error} onRetry={() => void loadSummary()} />;
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Executive Operations & Resource Analytics"
        subtitle={`Active data source: ${data.dataMode === 'DEMO' ? 'Demo Mode (Representative MOIL Baseline)' : 'Real Data Mode (Uploaded Datasets)'} · ${data.mines.length} mine(s) in scope`}
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={handleSavePreset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Bookmark className="w-3.5 h-3.5" /> Save Filter Preset
            </button>
            <button
              onClick={() => setShowCustomize((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Customize Widgets
            </button>
          </div>
        }
      />

      {savedPresetName && (
        <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 flex items-center justify-between">
          <span>Saved dashboard view preset: <strong className="font-mono">{savedPresetName}</strong></span>
          <button
            onClick={() => setSavedPresetName(null)}
            className="text-slate-500 hover:text-slate-900 dark:hover:text-white text-xs"
          >
            Dismiss
          </button>
        </div>
      )}

      {showCustomize && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-wrap items-center gap-6 text-xs">
          <span className="font-semibold text-slate-900 dark:text-slate-100">Visible Analytics Panels:</span>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={showEquipChart} onChange={(e) => setShowEquipChart(e.target.checked)} className="accent-amber-600" />
            <span>Equipment Availability Chart</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={showHeatmap} onChange={(e) => setShowHeatmap(e.target.checked)} className="accent-amber-600" />
            <span>Shortfall Risk Heatmap</span>
          </label>
        </div>
      )}

      {/* Interactive Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Mine Selection</label>
          <select
            value={filters.mineId}
            onChange={(e) => setFilters((f) => ({ ...f, mineId: e.target.value }))}
            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          >
            <option value="all">All MOIL Mines (6)</option>
            <option value="balaghat">Balaghat Mine</option>
            <option value="dongri-buzurg">Dongri Buzurg Mine</option>
            <option value="gumgaon">Gumgaon Mine</option>
            <option value="tirodi">Tirodi Mine</option>
            <option value="kandri">Kandri Mine</option>
            <option value="mansar">Mansar Mine</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Date Window</label>
          <select
            value={filters.dateRange}
            onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value as DashboardFilters['dateRange'] }))}
            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          >
            <option value="3M">Last 3 Months</option>
            <option value="6M">Last 6 Months</option>
            <option value="12M">Last 12 Months</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Production Type</label>
          <select
            value={filters.productionType}
            onChange={(e) => setFilters((f) => ({ ...f, productionType: e.target.value as DashboardFilters['productionType'] }))}
            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Operations</option>
            <option value="Underground">Underground</option>
            <option value="Opencast">Opencast</option>
            <option value="Mixed">Mixed</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Resource Category</label>
          <select
            value={filters.resourceCategory}
            onChange={(e) => setFilters((f) => ({ ...f, resourceCategory: e.target.value as DashboardFilters['resourceCategory'] }))}
            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          >
            <option value="all">Total AI + Certified</option>
            <option value="Certified">Officially Certified (UNFC)</option>
            <option value="AI-Inferred">AI-Inferred Incremental</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Equipment Category</label>
          <select
            value={filters.equipmentCategory}
            onChange={(e) => setFilters((f) => ({ ...f, equipmentCategory: e.target.value as DashboardFilters['equipmentCategory'] }))}
            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Fleet Categories</option>
            <option value="Excavator">Excavators</option>
            <option value="Dumper">Dumpers</option>
            <option value="Drill">Drills</option>
            <option value="Crusher">Crushers</option>
            <option value="Loader">Loaders</option>
            <option value="Hoist">Shaft Hoists</option>
          </select>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiMetricCard
          label="Total Estimated Mn Resources"
          value={data.totalEstimatedResourcesMt.toFixed(1)}
          unit="MT"
          context={`Certified UNFC: ${data.totalCertifiedReservesMt.toFixed(1)} MT`}
        />
        <KpiMetricCard
          label="Monthly Target vs Actual"
          value={data.totalActualProductionTonnes.toLocaleString()}
          unit="t"
          context={`Target: ${data.totalMonthlyTargetTonnes.toLocaleString()} t · AI Pred: ${data.totalPredictedProductionTonnes.toLocaleString()} t`}
          tone={data.achievementPct >= 95 ? 'positive' : 'warning'}
        />
        <KpiMetricCard
          label="Achievement & Shortfall"
          value={`${data.achievementPct}%`}
          context={`Shortfall: -${data.totalShortfallTonnes.toLocaleString()} t`}
          tone={data.achievementPct >= 95 ? 'positive' : data.achievementPct >= 90 ? 'warning' : 'critical'}
        />
        <KpiMetricCard
          label="Fleet Availability & Alerts"
          value={`${data.avgEquipmentAvailabilityPct}%`}
          context={`Exploration Index: ${data.avgExplorationPotential}/100 · ${data.activeAlertsCount} Active Alerts`}
          tone={data.criticalAlertsCount > 0 ? 'critical' : 'neutral'}
        />
      </div>

      {/* Production vs Target & Mine-wise Comparison Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Production vs Target & Predicted Trend
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Monthly ore tonnage across filtered scope ({filters.dateRange})
              </p>
            </div>
            <button
              onClick={() => onNavigate('forecasting')}
              className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              Forecast Engine <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <MultiLineChart data={aggregatedTrends} unit="t" />
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Mine-Wise Production Comparison
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Target vs Actual monthly output (tonnes)
            </p>
          </div>
          <GroupedBarChart
            items={data.mines.map((m) => ({
              label: m.name.replace(' Mine', ''),
              primary: m.monthlyTargetTonnes,
              secondary: m.actualProductionTonnes,
            }))}
            primaryLabel="Target (t)"
            secondaryLabel="Actual (t)"
            unit="t"
          />
        </div>
      </div>

      {/* Resource Distribution & Equipment Availability */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Mine-Wise Certified vs AI Resource Distribution (MT)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Statutory UNFC reserves separated from AI-inferred geological potential
              </p>
            </div>
            <button
              onClick={() => onNavigate('reserves')}
              className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap"
            >
              Reserve AI
            </button>
          </div>
          <GroupedBarChart
            items={data.mines.map((m) => ({
              label: m.name.replace(' Mine', ''),
              primary: m.certifiedReserveMt,
              secondary: m.aiEstimatedResourceMt,
            }))}
            primaryLabel="Certified UNFC (MT)"
            secondaryLabel="AI Resource Est. (MT)"
            unit="MT"
          />
        </div>

        {showEquipChart && (
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Fleet Availability & Utilization by Category (%)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Operational readiness across mining fleet assets
                </p>
              </div>
              <button
                onClick={() => onNavigate('equipment')}
                className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap"
              >
                Fleet Monitor
              </button>
            </div>
            <GroupedBarChart
              items={data.equipmentByCategory.map((e) => ({
                label: e.category,
                primary: e.avgAvailability,
                secondary: e.avgUtilization,
              }))}
              primaryLabel="Availability (%)"
              secondaryLabel="Utilization (%)"
              unit="%"
            />
          </div>
        )}
      </div>

      {/* Shortfall Risk Heatmap */}
      {showHeatmap && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Shortfall Risk Heatmap (Recent 6-Month Window)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cell values show monthly shortfall severity score (0–100) and tonnage deficit
              </p>
            </div>
            <button
              onClick={() => onNavigate('root-cause')}
              className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap"
            >
              Explain Drivers
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2 px-3 text-left font-medium">Mine</th>
                  {(data.shortfallHeatmap[0]?.months || []).map((m) => (
                    <th key={m.month} className="py-2 px-3 text-center font-mono font-medium">
                      M{m.month}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.shortfallHeatmap.map((row) => (
                  <tr key={row.mineId} className="border-b border-slate-100 dark:border-slate-800/60">
                    <td className="py-2 px-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {row.mineName}
                    </td>
                    {row.months.map((cell) => {
                      const bg =
                        cell.riskScore >= 60
                          ? 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300'
                          : cell.riskScore >= 35
                          ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                          : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300';
                      return (
                        <td key={cell.month} className="p-1.5 text-center">
                          <div className={`rounded px-2 py-1.5 font-mono tabular-nums ${bg}`}>
                            <div className="font-semibold">{cell.riskScore}</div>
                            <div className="text-[10px] opacity-80">-{cell.shortfallTonnes}t</div>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Mine Performance Table + Alerts & AI Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Mine Performance Comparison
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3 text-left font-medium">Mine</th>
                  <th className="py-2 px-2 text-left font-medium">Type</th>
                  <th className="py-2 px-2 text-right font-medium">Actual (t)</th>
                  <th className="py-2 px-2 text-right font-medium">Shortfall</th>
                  <th className="py-2 px-2 text-right font-medium">Grade</th>
                  <th className="py-2 pl-2 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {data.mines.map((m) => {
                  const sf = Math.max(0, m.monthlyTargetTonnes - m.actualProductionTonnes);
                  return (
                    <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {m.name}
                      </td>
                      <td className="py-2.5 px-2 text-slate-500 dark:text-slate-400">{m.type}</td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {m.actualProductionTonnes.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                        -{sf.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {m.avgMnGradePct}%
                      </td>
                      <td className="py-2.5 pl-2">
                        <SeverityText level={m.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Active Operational Alerts ({data.activeAlerts.length})
              </h3>
              <button
                onClick={() => onNavigate('alerts')}
                className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline"
              >
                Open Center
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.activeAlerts.slice(0, 3).map((alert) => (
                <div key={alert.id} className="py-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {alert.title}
                    </span>
                    <SeverityText level={alert.priority} />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {alert.mineName} · {alert.type}
                  </p>
                </div>
              ))}
              {data.activeAlerts.length === 0 && (
                <p className="text-xs text-slate-500 py-4 text-center">No active alerts for selected filter.</p>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Priority AI Recommendations
              </h3>
              <button
                onClick={() => onNavigate('recommendations')}
                className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline"
              >
                Manage All
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.topRecommendations.slice(0, 2).map((rec) => (
                <div key={rec.id} className="py-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {rec.mineName} · {rec.category}
                    </span>
                    <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                      +{rec.expectedImpactTonnes.toLocaleString()} t
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{rec.solution}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
