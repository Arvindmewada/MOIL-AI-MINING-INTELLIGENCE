import React, { useEffect, useState } from 'react';
import { Wrench } from 'lucide-react';
import { api } from '../services/api';
import type { AuthUser, EquipmentUnit } from '../types/mining';
import { ErrorBanner, KpiMetricCard, SectionHeader, SeverityText } from '../components/ui/EnterprisePrimitives';
import { GroupedBarChart } from '../components/charts/SvgCharts';

export function EquipmentView({
  refreshTrigger,
  authUser,
  onOpenAuthModal,
}: {
  refreshTrigger: number;
  authUser: AuthUser | null;
  onOpenAuthModal: () => void;
}) {
  const [mineFilter, setMineFilter] = useState('all');
  const [catFilter, setCatFilter] = useState('all');
  const [equipment, setEquipment] = useState<EquipmentUnit[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<EquipmentUnit | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [maintStatus, setMaintStatus] = useState<EquipmentUnit['status']>('Active');
  const [maintType, setMaintType] = useState<'Preventive' | 'Corrective' | 'Inspection'>('Preventive');
  const [maintSummary, setMaintSummary] = useState('');
  const [maintTech, setMaintTech] = useState('R. Deshmukh');
  const [maintDowntime, setMaintDowntime] = useState(4);

  const loadFleet = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getEquipment(mineFilter, catFilter);
      setEquipment(res.equipment);
      if (res.equipment.length > 0 && !selectedUnit) {
        setSelectedUnit(res.equipment[0]);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFleet();
  }, [mineFilter, catFilter, refreshTrigger]);

  const handleMaintenanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUnit) return;
    if (!authUser) {
      onOpenAuthModal();
      return;
    }
    setError(null);
    setFeedback(null);
    try {
      const res = await api.updateMaintenance({
        equipmentId: selectedUnit.id,
        status: maintStatus,
        type: maintType,
        summary: maintSummary,
        technician: maintTech,
        downtimeHrs: maintDowntime,
      });
      setSelectedUnit(res.unit);
      setMaintSummary('');
      setFeedback(`Updated maintenance log & operational status for ${res.unit.id}.`);
      await loadFleet();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const avgAvail =
    equipment.length > 0
      ? (equipment.reduce((s, e) => s + e.availabilityPct, 0) / equipment.length).toFixed(1)
      : '0';
  const avgUtil =
    equipment.length > 0
      ? (equipment.reduce((s, e) => s + e.utilizationPct, 0) / equipment.length).toFixed(1)
      : '0';
  const highRiskCount = equipment.filter((e) => e.breakdownRiskPct >= 40 || e.status === 'Breakdown').length;
  const totalDowntime = equipment.reduce((s, e) => s + e.downtimeHrs, 0);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Mining Equipment Intelligence & Predictive Maintenance"
        subtitle="Fleet telemetry, thermal/service risk indicators, utilization analytics & maintenance dispatch"
        actions={
          <div className="flex items-center gap-2">
            <select
              value={mineFilter}
              onChange={(e) => setMineFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="all">All Mines</option>
              <option value="balaghat">Balaghat</option>
              <option value="dongri-buzurg">Dongri Buzurg</option>
              <option value="gumgaon">Gumgaon</option>
              <option value="tirodi">Tirodi</option>
              <option value="kandri">Kandri</option>
              <option value="mansar">Mansar</option>
            </select>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="all">All Categories</option>
              <option value="Excavator">Excavators</option>
              <option value="Dumper">Dumpers</option>
              <option value="Drill">Drills</option>
              <option value="Crusher">Crushers</option>
              <option value="Loader">Loaders</option>
              <option value="Hoist">Hoists</option>
            </select>
          </div>
        }
      />

      {error && <ErrorBanner message={error} />}
      {feedback && (
        <div className="text-xs bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-md px-3.5 py-2 text-emerald-800 dark:text-emerald-300">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiMetricCard label="Monitored Fleet Units" value={String(equipment.length)} context={`Total Downtime: ${totalDowntime} hrs`} />
        <KpiMetricCard label="Mean Fleet Availability" value={`${avgAvail}%`} tone={Number(avgAvail) >= 85 ? 'positive' : 'warning'} />
        <KpiMetricCard label="Mean Fleet Utilization" value={`${avgUtil}%`} />
        <KpiMetricCard
          label="High Breakdown Risk Units"
          value={String(highRiskCount)}
          context="Risk ≥ 40% or Active Breakdown"
          tone={highRiskCount > 0 ? 'critical' : 'positive'}
        />
      </div>

      {/* Fleet Utilization Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Equipment Availability vs Utilization Comparison (%)
        </h3>
        <GroupedBarChart
          items={equipment.slice(0, 10).map((e) => ({
            label: e.id.replace('EQ-', ''),
            primary: e.availabilityPct,
            secondary: e.utilizationPct,
          }))}
          primaryLabel="Availability (%)"
          secondaryLabel="Utilization (%)"
          unit="%"
          height={190}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Equipment Table */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Fleet Telemetry & Breakdown Prediction
          </h3>
          {loading ? (
            <div className="h-44 animate-pulse bg-slate-100 dark:bg-slate-800 rounded" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-2 text-left font-medium">Unit ID</th>
                    <th className="py-2 px-2 text-left font-medium">Type / Mine</th>
                    <th className="py-2 px-2 text-left font-medium">Status</th>
                    <th className="py-2 px-2 text-right font-medium">Temp</th>
                    <th className="py-2 px-2 text-right font-medium">Fuel (L/h)</th>
                    <th className="py-2 px-2 text-right font-medium">Health</th>
                    <th className="py-2 pl-2 text-right font-medium">Failure Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {equipment.map((eq) => (
                    <tr
                      key={eq.id}
                      onClick={() => {
                        setSelectedUnit(eq);
                        setMaintStatus(eq.status);
                      }}
                      className={`cursor-pointer transition-colors ${
                        selectedUnit?.id === eq.id
                          ? 'bg-amber-50/70 dark:bg-amber-950/20'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-2.5 pr-2 font-mono font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {eq.id}
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="text-slate-800 dark:text-slate-200 font-medium">{eq.category}</div>
                        <div className="text-[11px] text-slate-500">{eq.mineName.replace(' Mine', '')}</div>
                      </td>
                      <td className="py-2.5 px-2">
                        <SeverityText level={eq.status} />
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">{eq.temperatureC}°C</td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">{eq.fuelConsumptionLph}</td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">{eq.healthScore}/100</td>
                      <td
                        className={`py-2.5 pl-2 text-right font-mono tabular-nums font-semibold ${
                          eq.breakdownRiskPct >= 40
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {eq.breakdownRiskPct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Selected Unit Details & Authorized Maintenance Update */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-4">
          {selectedUnit ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {selectedUnit.name}
                  </h3>
                  <SeverityText level={selectedUnit.status} />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                  {selectedUnit.id} · {selectedUnit.operatingHours.toLocaleString()} hrs total · {selectedUnit.hoursSinceService} hrs since service
                </p>
              </div>

              <form onSubmit={handleMaintenanceSubmit} className="space-y-2.5 border-t border-slate-200 dark:border-slate-800 pt-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Update Maintenance Status
                  </span>
                  {!authUser && (
                    <button
                      type="button"
                      onClick={onOpenAuthModal}
                      className="text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:underline"
                    >
                      Sign In Required
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-500 mb-1">New Status</label>
                    <select
                      value={maintStatus}
                      onChange={(e) => setMaintStatus(e.target.value as EquipmentUnit['status'])}
                      className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    >
                      <option value="Active">Active</option>
                      <option value="Standby">Standby</option>
                      <option value="Maintenance">Maintenance</option>
                      <option value="Breakdown">Breakdown</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Service Type</label>
                    <select
                      value={maintType}
                      onChange={(e) => setMaintType(e.target.value as 'Preventive' | 'Corrective' | 'Inspection')}
                      className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    >
                      <option value="Preventive">Preventive</option>
                      <option value="Corrective">Corrective</option>
                      <option value="Inspection">Inspection</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-500 mb-1">Technician</label>
                    <input
                      type="text"
                      value={maintTech}
                      onChange={(e) => setMaintTech(e.target.value)}
                      required
                      className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Downtime (hrs)</label>
                    <input
                      type="number"
                      min={0}
                      value={maintDowntime}
                      onChange={(e) => setMaintDowntime(Number(e.target.value))}
                      className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-500 mb-1">Work Order Notes</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Replaced hydraulic seals & pressure tested"
                    value={maintSummary}
                    onChange={(e) => setMaintSummary(e.target.value)}
                    className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-slate-900 dark:bg-amber-600 text-white font-medium hover:bg-slate-800 dark:hover:bg-amber-500"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  {authUser ? 'Save Maintenance Record' : 'Sign In to Update Status'}
                </button>
              </form>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
                <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                  Maintenance History
                </h4>
                <div className="space-y-2 max-h-40 overflow-y-auto text-xs">
                  {selectedUnit.maintenanceHistory.length === 0 ? (
                    <p className="text-slate-500">No recent work orders logged.</p>
                  ) : (
                    selectedUnit.maintenanceHistory.map((m) => (
                      <div key={m.id} className="p-2 rounded bg-slate-50 dark:bg-slate-800/60">
                        <div className="flex justify-between font-mono text-[11px] text-slate-500">
                          <span>{m.date} · {m.type}</span>
                          <span>{m.downtimeHrs}h</span>
                        </div>
                        <div className="text-slate-800 dark:text-slate-200 mt-0.5">{m.summary}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500">Select an equipment unit to inspect maintenance history.</p>
          )}
        </div>
      </div>
    </div>
  );
}
