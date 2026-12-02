import React, { useEffect, useState } from 'react';
import { Send, Bot, User } from 'lucide-react';
import { api } from '../services/api';
import type { AuditLogEntry, Borehole, EquipmentUnit, Mine, ReserveBlockVoxel } from '../types/mining';
import { ErrorBanner, KpiMetricCard, SectionHeader, SeverityText } from '../components/ui/EnterprisePrimitives';
import { Geology3DViewport } from '../components/three/Geology3DViewport';
import { DigitalTwin3DViewport } from '../components/three/DigitalTwin3DViewport';

export function Geology3DPage({ refreshTrigger }: { refreshTrigger: number }) {
  const [mines, setMines] = useState<Mine[]>([]);
  const [boreholes, setBoreholes] = useState<Borehole[]>([]);
  const [selectedMineId, setSelectedMineId] = useState('balaghat');
  const [voxels, setVoxels] = useState<ReserveBlockVoxel[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const exp = await api.getExploration('all');
        setMines(exp.mines);
        setBoreholes(exp.boreholes);
      } catch (err) {
        setError((err as Error).message);
      }
    })();
  }, [refreshTrigger]);

  useEffect(() => {
    (async () => {
      try {
        const bh = boreholes.find((b) => b.mineId === selectedMineId);
        const res = await api.predictReserve({
          mineId: selectedMineId,
          boreholeId: bh?.code || 'BH-01',
          drillingDepthM: bh?.totalDepthM || 320,
          oreThicknessM: bh?.oreThicknessM || 16,
          mnGradePct: bh?.mnGradePct || 44.5,
          formation: bh?.formation || 'Mansar Gondite',
          areaHa: 40,
          rockDensity: bh?.rockDensity || 3.4,
          recoveryFactor: bh?.recoveryFactor || 0.87,
        });
        setVoxels(res.blockModel);
      } catch (err) {
        setError((err as Error).message);
      }
    })();
  }, [selectedMineId, boreholes]);

  const activeMine = mines.find((m) => m.id === selectedMineId);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="3D Geological Orebody & Borehole Visualization"
        subtitle="Interactive Three.js WebGL block model showing Mn grade voxels, overburden surface & drillhole intercepts"
        actions={
          <select
            value={selectedMineId}
            onChange={(e) => setSelectedMineId(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            {mines.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        }
      />
      {error && <ErrorBanner message={error} />}
      <Geology3DViewport
        mineName={activeMine?.name || 'Balaghat Mine'}
        voxels={voxels}
        boreholes={boreholes.filter((b) => b.mineId === selectedMineId)}
        heightClass="h-[540px]"
      />
    </div>
  );
}

export function DigitalTwinPage({ refreshTrigger }: { refreshTrigger: number }) {
  const [mines, setMines] = useState<Mine[]>([]);
  const [equipment, setEquipment] = useState<EquipmentUnit[]>([]);
  const [selectedMineId, setSelectedMineId] = useState('dongri-buzurg');
  const [scenarioMode, setScenarioMode] = useState<'baseline' | 'optimized'>('baseline');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [mRes, eRes] = await Promise.all([api.getMines(), api.getEquipment('all', 'all')]);
        setMines(mRes.mines);
        setEquipment(eRes.equipment);
      } catch (err) {
        setError((err as Error).message);
      }
    })();
  }, [refreshTrigger]);

  const mine = mines.find((m) => m.id === selectedMineId) || mines[0];
  if (!mine) return error ? <ErrorBanner message={error} /> : null;

  const mineEquip = equipment.filter((e) => e.mineId === mine.id);
  const brokenUnits = mineEquip.filter((e) => e.status === 'Breakdown' || e.status === 'Maintenance');
  const baselineShortfall = Math.max(0, mine.monthlyTargetTonnes - mine.actualProductionTonnes);
  const optimizedOutput = Math.min(
    mine.monthlyTargetTonnes,
    Math.round(mine.actualProductionTonnes + baselineShortfall * 0.62)
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Mining Operations Digital Twin"
        subtitle="Synchronized 3D mine layout, equipment bottlenecks & baseline vs optimized dispatch comparison"
        actions={
          <div className="flex items-center gap-2">
            <select
              value={selectedMineId}
              onChange={(e) => setSelectedMineId(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              {mines.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
            <div className="flex items-center p-1 rounded-md bg-slate-200/70 dark:bg-slate-800 text-xs">
              <button
                onClick={() => setScenarioMode('baseline')}
                className={`px-2.5 py-1 rounded ${
                  scenarioMode === 'baseline' ? 'bg-white dark:bg-slate-900 font-medium' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Baseline
              </button>
              <button
                onClick={() => setScenarioMode('optimized')}
                className={`px-2.5 py-1 rounded ${
                  scenarioMode === 'optimized'
                    ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 font-medium'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Optimized Twin
              </button>
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiMetricCard
          label="Mine Output Mode"
          value={(scenarioMode === 'optimized' ? optimizedOutput : mine.actualProductionTonnes).toLocaleString()}
          unit="t"
          context={`Target: ${mine.monthlyTargetTonnes.toLocaleString()} t`}
          tone={scenarioMode === 'optimized' ? 'positive' : 'warning'}
        />
        <KpiMetricCard
          label="Active Fleet Readiness"
          value={`${scenarioMode === 'optimized' ? Math.min(94, mine.equipmentAvailabilityPct + 7.5).toFixed(1) : mine.equipmentAvailabilityPct}%`}
          context={`${mineEquip.length} tracked asset(s)`}
        />
        <KpiMetricCard
          label="Identified Bottlenecks"
          value={String(scenarioMode === 'optimized' ? 0 : brokenUnits.length + (mine.rainfallMm > 120 ? 1 : 0))}
          context={mine.rainfallMm > 120 ? `Wet haulage (${mine.rainfallMm}mm rain)` : 'Nominal haulage corridor'}
          tone={scenarioMode === 'baseline' && brokenUnits.length > 0 ? 'critical' : 'positive'}
        />
        <KpiMetricCard
          label="Ore Grade & Shafts/Pits"
          value={`${mine.avgMnGradePct}% Mn`}
          context={`${mine.activeShaftsOrPits} active ${mine.type === 'Underground' ? 'shafts' : 'benches'}`}
        />
      </div>

      <DigitalTwin3DViewport mine={mine} equipment={equipment} scenarioMode={scenarioMode} />
    </div>
  );
}

const SAMPLE_PROMPTS = [
  'Which mine has the highest production shortfall?',
  'Why did production decrease this month?',
  'Which equipment has the highest downtime?',
  'Suggest ways to improve production at Balaghat.',
  'Compare actual and predicted production.',
];

export function AssistantPage() {
  const [messages, setMessages] = useState<
    Array<{ role: 'user' | 'assistant'; text: string; sources?: string[]; error?: boolean }>
  >([
    {
      role: 'assistant',
      text: 'Ask operational, geological, fleet, or shortfall questions. Responses are grounded strictly on live MOIL platform telemetry and datasets.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendQuestion = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);
    try {
      const res = await api.queryAssistant(trimmed);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.answer, sources: res.sources },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: (err as Error).message, error: true },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="AI Mining Assistant"
        subtitle="Grounded natural-language querying over live mines, shortfalls, equipment telemetry & recommendations"
      />

      <div className="flex flex-wrap gap-2">
        {SAMPLE_PROMPTS.map((p) => (
          <button
            key={p}
            onClick={() => void sendQuestion(p)}
            className="px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
          >
            {p}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-col h-[480px]">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-3 ${m.role === 'user' ? 'justify-end' : ''}`}
            >
              {m.role === 'assistant' && (
                <div className="w-7 h-7 rounded bg-slate-900 dark:bg-amber-600 text-white flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div
                className={`max-w-2xl rounded-lg px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-slate-900 dark:bg-amber-600 text-white'
                    : m.error
                    ? 'bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                }`}
              >
                {m.text}
                {m.sources && m.sources.length > 0 && (
                  <div className="mt-2 pt-1.5 border-t border-slate-200 dark:border-slate-700 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    Grounded in: {m.sources.join(' · ')}
                  </div>
                )}
              </div>
              {m.role === 'user' && (
                <div className="w-7 h-7 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="text-xs text-slate-500 dark:text-slate-400 pl-10">
              Querying live project telemetry...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(input);
          }}
          className="border-t border-slate-200 dark:border-slate-800 p-3 flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about shortfalls, Balaghat performance, equipment downtime, or recommendations..."
            className="flex-1 px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-slate-900 dark:bg-amber-600 text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-amber-500 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}

export function AuditLogPage({ refreshTrigger }: { refreshTrigger: number }) {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [filterModule, setFilterModule] = useState('all');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.getAuditLogs();
        setLogs(res.logs);
      } catch (err) {
        setError((err as Error).message);
      }
    })();
  }, [refreshTrigger]);

  const modules = Array.from(new Set(logs.map((l) => l.module)));
  const visible = filterModule === 'all' ? logs : logs.filter((l) => l.module === filterModule);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Audit & Activity Log"
        subtitle="Chronological governance ledger of model runs, dataset uploads, maintenance changes & approvals"
        actions={
          <select
            value={filterModule}
            onChange={(e) => setFilterModule(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="all">All Modules</option>
            {modules.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        }
      />

      {error && <ErrorBanner message={error} />}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50 dark:bg-slate-800/50">
                <th className="py-2.5 px-3 text-left font-medium">Timestamp</th>
                <th className="py-2.5 px-3 text-left font-medium">Actor / Role</th>
                <th className="py-2.5 px-3 text-left font-medium">Module</th>
                <th className="py-2.5 px-3 text-left font-medium">Action</th>
                <th className="py-2.5 px-3 text-left font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {visible.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="font-medium text-slate-900 dark:text-slate-100">{log.actor}</span>
                    <span className="text-slate-400 mx-1">·</span>
                    <span className="font-mono text-[11px] text-slate-500">{log.role}</span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-slate-700 dark:text-slate-300">{log.module}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-mono text-[11px] text-amber-700 dark:text-amber-400">
                    {log.action}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
