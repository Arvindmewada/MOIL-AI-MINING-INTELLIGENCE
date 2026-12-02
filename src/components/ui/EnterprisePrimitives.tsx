import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import type { PriorityLevel } from '../../types/mining';

export function KpiMetricCard({
  label,
  value,
  unit,
  context,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  unit?: string;
  context?: string;
  tone?: 'neutral' | 'positive' | 'warning' | 'critical';
}) {
  const valueToneClass =
    tone === 'positive'
      ? 'text-emerald-700 dark:text-emerald-400'
      : tone === 'warning'
      ? 'text-amber-700 dark:text-amber-400'
      : tone === 'critical'
      ? 'text-red-700 dark:text-red-400'
      : 'text-slate-900 dark:text-slate-100';

  return (
    <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col justify-between gap-2">
      <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">{label}</div>
      <div className="flex items-baseline gap-1.5">
        <span className={`text-2xl font-semibold tracking-tight tabular-nums font-mono ${valueToneClass}`}>
          {value}
        </span>
        {unit && <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{unit}</span>}
      </div>
      {context && (
        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{context}</div>
      )}
    </div>
  );
}

export function SeverityText({ level }: { level: PriorityLevel | string }) {
  const normalized = level.toLowerCase();
  const isCritical = normalized === 'critical' || normalized === 'breakdown' || normalized === 'invalid';
  const isHigh = normalized === 'high' || normalized === 'constrained' || normalized === 'warning' || normalized === 'maintenance';
  const isNominal = normalized === 'low' || normalized === 'operational' || normalized === 'active' || normalized === 'valid' || normalized === 'completed';

  const colorClass = isCritical
    ? 'text-red-700 dark:text-red-400'
    : isHigh
    ? 'text-amber-700 dark:text-amber-400'
    : isNominal
    ? 'text-emerald-700 dark:text-emerald-400'
    : 'text-slate-700 dark:text-slate-300';

  const Icon = isCritical
    ? AlertCircle
    : isHigh
    ? AlertTriangle
    : isNominal
    ? CheckCircle2
    : Info;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${colorClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{level}</span>
    </span>
  );
}

export function SectionHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
      <div className="min-w-0">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 tracking-tight truncate">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg p-4 flex items-center justify-between gap-4"
    >
      <div className="flex items-center gap-2.5 text-sm text-red-800 dark:text-red-300">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-3 py-1.5 text-xs font-medium rounded-md bg-white dark:bg-slate-900 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-100/50 transition-colors whitespace-nowrap shrink-0"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyStatePanel({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-lg p-8 text-center max-w-xl mx-auto my-6">
      <Info className="w-8 h-8 text-slate-400 mx-auto mb-3" />
      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-4 px-4 py-2 text-xs font-medium rounded-md bg-slate-900 dark:bg-amber-600 text-white hover:bg-slate-800 dark:hover:bg-amber-500 transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function SkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="h-24 rounded-lg bg-slate-200/70 dark:bg-slate-800/60 animate-pulse border border-slate-200 dark:border-slate-800"
        />
      ))}
    </div>
  );
}
