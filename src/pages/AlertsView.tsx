import React, { useEffect, useState } from 'react';
import { Bell, Check, CheckCircle2, Search, Settings2 } from 'lucide-react';
import { api } from '../services/api';
import type { NotificationChannelConfig, OperationalAlert, PriorityLevel } from '../types/mining';
import { ErrorBanner, SectionHeader, SeverityText } from '../components/ui/EnterprisePrimitives';

export function AlertsView({
  refreshTrigger,
  onAlertChanged,
}: {
  refreshTrigger: number;
  onAlertChanged: () => void;
}) {
  const [alerts, setAlerts] = useState<OperationalAlert[]>([]);
  const [config, setConfig] = useState<NotificationChannelConfig | null>(null);
  const [mineFilter, setMineFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [showConfig, setShowConfig] = useState(false);
  const [configSaved, setConfigSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAlerts = async () => {
    setError(null);
    try {
      const res = await api.getAlerts(mineFilter);
      setAlerts(res.alerts);
      setConfig(res.notificationConfig);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    void loadAlerts();
  }, [mineFilter, refreshTrigger]);

  const handleAction = async (id: string, action: 'acknowledge' | 'resolve') => {
    try {
      const res = await api.updateAlert(id, action);
      setAlerts((prev) => prev.map((a) => (a.id === id ? res.alert : a)));
      onAlertChanged();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    try {
      const res = await api.updateNotificationConfig(config);
      setConfig(res.notificationConfig);
      setConfigSaved(true);
      setTimeout(() => setConfigSaved(false), 3000);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const filtered = alerts.filter((a) => {
    if (priorityFilter !== 'all' && a.priority !== priorityFilter) return false;
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (
      query.trim() &&
      !`${a.title} ${a.description} ${a.mineName} ${a.type}`.toLowerCase().includes(query.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Alerts & Notification Center"
        subtitle="Centralized operational risk feed with acknowledge/resolve auditability and configurable Email/WhatsApp dispatch"
        actions={
          <button
            onClick={() => setShowConfig((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Settings2 className="w-3.5 h-3.5" /> Email & WhatsApp Channels
          </button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadAlerts()} />}

      {showConfig && config && (
        <form
          onSubmit={handleSaveConfig}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Optional Notification Dispatch Configuration
            </h3>
            {configSaved && (
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                Configuration saved
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={config.emailEnabled}
                  onChange={(e) => setConfig({ ...config, emailEnabled: e.target.checked })}
                  className="accent-amber-600"
                />
                <span>Enable Email Alert Dispatch</span>
              </label>
              <input
                type="text"
                value={config.emailRecipients}
                onChange={(e) => setConfig({ ...config, emailRecipients: e.target.value })}
                placeholder="Recipients (comma-separated)"
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={config.whatsappEnabled}
                  onChange={(e) => setConfig({ ...config, whatsappEnabled: e.target.checked })}
                  className="accent-amber-600"
                />
                <span>Enable WhatsApp Alert Dispatch</span>
              </label>
              <input
                type="text"
                value={config.whatsappNumber}
                onChange={(e) => setConfig({ ...config, whatsappNumber: e.target.value })}
                placeholder="+91-XXXXXXXXXX"
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
              />
            </div>
            <div className="space-y-2">
              <label className="block font-medium text-slate-700 dark:text-slate-300">Minimum Priority Threshold</label>
              <select
                value={config.minPriority}
                onChange={(e) => setConfig({ ...config, minPriority: e.target.value as PriorityLevel })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                <option value="Critical">Critical Only</option>
                <option value="High">High & Critical</option>
                <option value="Medium">Medium & Above</option>
                <option value="Low">All Alerts</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded bg-slate-900 dark:bg-amber-600 text-white font-medium"
            >
              Save Channel Settings
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search alerts..."
            className="w-full pl-8 pr-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
        </div>
        <select
          value={mineFilter}
          onChange={(e) => setMineFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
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
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
        >
          <option value="all">All Priorities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Acknowledged">Acknowledged</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      {/* Alert Feed */}
      <div className="space-y-3">
        {filtered.map((a) => (
          <div
            key={a.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <SeverityText level={a.priority} />
                <span className="text-slate-400">·</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{a.mineName}</span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-500 dark:text-slate-400">{a.type}</span>
                <span className="text-slate-400">·</span>
                <span className="font-mono text-slate-500">{new Date(a.timestamp).toLocaleString()}</span>
                {a.unread && (
                  <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">Unread</span>
                )}
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{a.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">{a.description}</p>
              <p className="text-xs text-emerald-700 dark:text-emerald-400">
                Recommended Action: {a.recommendedAction}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-mono text-slate-500 mr-2">{a.status}</span>
              {a.status === 'Active' && (
                <button
                  onClick={() => void handleAction(a.id, 'acknowledge')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Check className="w-3.5 h-3.5" /> Acknowledge
                </button>
              )}
              {a.status !== 'Resolved' && (
                <button
                  onClick={() => void handleAction(a.id, 'resolve')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium bg-slate-900 dark:bg-emerald-700 text-white hover:bg-slate-800 dark:hover:bg-emerald-600"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                </button>
              )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8 text-center text-xs text-slate-500">
            <Bell className="w-6 h-6 mx-auto mb-2 opacity-40" />
            No operational alerts match the selected filters.
          </div>
        )}
      </div>
    </div>
  );
}
