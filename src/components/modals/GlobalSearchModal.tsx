import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { api } from '../../services/api';
import type { ModuleId } from '../../config/navigation';

interface SearchResultItem {
  id: string;
  category: 'Mine' | 'Equipment' | 'Alert' | 'Exploration Zone' | 'Report';
  title: string;
  subtitle: string;
  targetModule: ModuleId;
}

export function GlobalSearchModal({
  open,
  onClose,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (moduleId: ModuleId) => void;
}) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<SearchResultItem[]>([]);

  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const [exp, eq, al, rep] = await Promise.all([
          api.getExploration('all'),
          api.getEquipment('all', 'all'),
          api.getAlerts('all'),
          api.getReports(),
        ]);
        const combined: SearchResultItem[] = [
          ...exp.mines.map((m) => ({
            id: `m-${m.id}`,
            category: 'Mine' as const,
            title: m.name,
            subtitle: `${m.district}, ${m.state} · ${m.type} · ${m.avgMnGradePct}% Mn`,
            targetModule: 'dashboard' as ModuleId,
          })),
          ...exp.zones.map((z) => ({
            id: `z-${z.id}`,
            category: 'Exploration Zone' as const,
            title: z.name,
            subtitle: `${z.geologicalUnit} · Perspectivity ${z.perspectivityIndex}/100`,
            targetModule: 'exploration' as ModuleId,
          })),
          ...eq.equipment.map((e) => ({
            id: `e-${e.id}`,
            category: 'Equipment' as const,
            title: `${e.id} — ${e.name}`,
            subtitle: `${e.mineName} · ${e.category} · ${e.status}`,
            targetModule: 'equipment' as ModuleId,
          })),
          ...al.alerts.map((a) => ({
            id: `a-${a.id}`,
            category: 'Alert' as const,
            title: a.title,
            subtitle: `${a.mineName} · ${a.priority} · ${a.status}`,
            targetModule: 'alerts' as ModuleId,
          })),
          ...rep.reports.map((r) => ({
            id: `r-${r.id}`,
            category: 'Report' as const,
            title: r.title,
            subtitle: `${r.type} · ${r.format} · ${r.period}`,
            targetModule: 'reports' as ModuleId,
          })),
        ];
        setItems(combined);
      } catch {
        // Ignore transient search fetch error
      }
    })();
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matches = q
    ? items.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.subtitle.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q)
      )
    : items.slice(0, 10);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-start justify-center pt-16 px-4">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search mines, equipment IDs, alerts, exploration zones, reports..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 outline-none"
          />
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {matches.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.targetModule);
                onClose();
              }}
              className="w-full px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between gap-4 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {item.title}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {item.subtitle}
                </div>
              </div>
              <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400 shrink-0">
                {item.category}
              </span>
            </button>
          ))}
          {matches.length === 0 && (
            <div className="p-6 text-center text-xs text-slate-500">
              No matching mines, fleet units, alerts, zones, or reports found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
