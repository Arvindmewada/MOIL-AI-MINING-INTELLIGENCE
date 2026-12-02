import React, { useState } from 'react';

export interface LineSeriesPoint {
  label: string;
  actual?: number | null;
  predicted?: number | null;
  target?: number | null;
  lowerBound?: number;
  upperBound?: number;
}

export function MultiLineChart({
  data,
  height = 250,
  unit = 't',
}: {
  data: LineSeriesPoint[];
  height?: number;
  unit?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (data.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
        No time-series points available for the selected filters.
      </div>
    );
  }

  const width = 680;
  const padL = 56;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const allValues: number[] = [];
  data.forEach((d) => {
    if (typeof d.actual === 'number') allValues.push(d.actual);
    if (typeof d.predicted === 'number') allValues.push(d.predicted);
    if (typeof d.target === 'number') allValues.push(d.target);
    if (typeof d.upperBound === 'number') allValues.push(d.upperBound);
    if (typeof d.lowerBound === 'number') allValues.push(d.lowerBound);
  });

  const minVal = Math.max(0, Math.min(...allValues) * 0.88);
  const maxVal = Math.max(...allValues) * 1.06 || 100;
  const span = Math.max(1, maxVal - minVal);

  const getX = (idx: number) =>
    data.length === 1 ? padL + plotW / 2 : padL + (idx / (data.length - 1)) * plotW;
  const getY = (val: number) => padT + plotH - ((val - minVal) / span) * plotH;

  const buildPath = (getter: (d: LineSeriesPoint) => number | null | undefined) => {
    let path = '';
    data.forEach((d, idx) => {
      const v = getter(d);
      if (typeof v !== 'number') return;
      const x = getX(idx);
      const y = getY(v);
      path += path === '' ? `M ${x} ${y}` : ` L ${x} ${y}`;
    });
    return path;
  };

  const hasBounds = data.some((d) => typeof d.lowerBound === 'number' && typeof d.upperBound === 'number');
  const bandPath = hasBounds
    ? (() => {
        const upperPts = data
          .map((d, i) =>
            typeof d.upperBound === 'number' ? `${getX(i)},${getY(d.upperBound)}` : null
          )
          .filter(Boolean);
        const lowerPts = [...data]
          .reverse()
          .map((d, revI) => {
            const origI = data.length - 1 - revI;
            return typeof d.lowerBound === 'number' ? `${getX(origI)},${getY(d.lowerBound)}` : null;
          })
          .filter(Boolean);
        if (upperPts.length === 0) return '';
        return `M ${upperPts.join(' L ')} L ${lowerPts.join(' L ')} Z`;
      })()
    : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(minVal + t * span));
  const hovered = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {/* Horizontal gridlines */}
        {yTicks.map((tick, i) => {
          const y = getY(tick);
          return (
            <g key={i}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
              >
                {tick >= 1000 ? `${(tick / 1000).toFixed(1)}k` : tick}
              </text>
            </g>
          );
        })}

        {/* Uncertainty band */}
        {bandPath && (
          <path d={bandPath} className="fill-amber-500/10 dark:fill-amber-400/10" />
        )}

        {/* Target line */}
        <path
          d={buildPath((d) => d.target)}
          fill="none"
          stroke="#64748b"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />

        {/* Predicted line */}
        <path
          d={buildPath((d) => d.predicted)}
          fill="none"
          stroke="#d97706"
          strokeWidth="2.2"
        />

        {/* Actual line */}
        <path
          d={buildPath((d) => d.actual)}
          fill="none"
          stroke="#16a34a"
          strokeWidth="2.4"
        />

        {/* Data points & interactive hover columns */}
        {data.map((d, i) => {
          const x = getX(i);
          return (
            <g key={d.label + i}>
              {typeof d.actual === 'number' && (
                <circle cx={x} cy={getY(d.actual)} r={hoverIdx === i ? 4.5 : 3} fill="#16a34a" />
              )}
              {typeof d.predicted === 'number' && (
                <circle cx={x} cy={getY(d.predicted)} r={hoverIdx === i ? 4.5 : 3} fill="#d97706" />
              )}
              <text
                x={x}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
              >
                {d.label.length > 7 ? d.label.slice(2) : d.label}
              </text>
              <rect
                x={x - plotW / Math.max(2, data.length * 2)}
                y={padT}
                width={plotW / Math.max(1, data.length)}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
              />
            </g>
          );
        })}

        {/* Hover crosshair */}
        {hoverIdx !== null && (
          <line
            x1={getX(hoverIdx)}
            x2={getX(hoverIdx)}
            y1={padT}
            y2={padT + plotH}
            stroke="currentColor"
            className="text-slate-400 dark:text-slate-600"
            strokeWidth="1"
          />
        )}
      </svg>

      {hovered && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 px-3 py-2 rounded-md bg-slate-100 dark:bg-slate-800/80 text-xs font-mono tabular-nums">
          <span className="font-semibold text-slate-900 dark:text-slate-100">{hovered.label}</span>
          <div className="flex flex-wrap items-center gap-4">
            {typeof hovered.target === 'number' && (
              <span className="text-slate-600 dark:text-slate-300">
                Target: {hovered.target.toLocaleString()} {unit}
              </span>
            )}
            {typeof hovered.actual === 'number' && (
              <span className="text-emerald-700 dark:text-emerald-400">
                Actual: {hovered.actual.toLocaleString()} {unit}
              </span>
            )}
            {typeof hovered.predicted === 'number' && (
              <span className="text-amber-700 dark:text-amber-400">
                Predicted: {hovered.predicted.toLocaleString()} {unit}
              </span>
            )}
          </div>
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-5 text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-emerald-600 inline-block" /> Actual
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-amber-600 inline-block" /> Predicted
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 border-t border-dashed border-slate-500 inline-block" /> Target
        </span>
        {hasBounds && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-2 bg-amber-500/20 inline-block" /> Uncertainty Band
          </span>
        )}
      </div>
    </div>
  );
}

export function GroupedBarChart({
  items,
  primaryLabel,
  secondaryLabel,
  unit = '',
  height = 220,
}: {
  items: Array<{ label: string; primary: number; secondary?: number }>;
  primaryLabel: string;
  secondaryLabel?: string;
  unit?: string;
  height?: number;
}) {
  if (items.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
        No categorical records available.
      </div>
    );
  }

  const width = 620;
  const padL = 48;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal =
    Math.max(
      ...items.flatMap((it) => [it.primary, it.secondary ?? 0]),
      10
    ) * 1.1;

  const groupW = plotW / items.length;
  const barW = secondaryLabel ? Math.min(22, groupW * 0.34) : Math.min(34, groupW * 0.55);

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto select-none">
        {[0, 0.5, 1].map((t, idx) => {
          const v = Math.round(maxVal * t);
          const y = padT + plotH - t * plotH;
          return (
            <g key={idx}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
              >
                {v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
              </text>
            </g>
          );
        })}

        {items.map((item, idx) => {
          const cx = padL + idx * groupW + groupW / 2;
          const h1 = (item.primary / maxVal) * plotH;
          const h2 = typeof item.secondary === 'number' ? (item.secondary / maxVal) * plotH : 0;

          return (
            <g key={item.label + idx}>
              <rect
                x={secondaryLabel ? cx - barW - 2 : cx - barW / 2}
                y={padT + plotH - h1}
                width={barW}
                height={h1}
                rx={2}
                className="fill-slate-700 dark:fill-slate-400"
              >
                <title>{`${item.label} - ${primaryLabel}: ${item.primary.toLocaleString()} ${unit}`}</title>
              </rect>
              {secondaryLabel && typeof item.secondary === 'number' && (
                <rect
                  x={cx + 2}
                  y={padT + plotH - h2}
                  width={barW}
                  height={h2}
                  rx={2}
                  className="fill-emerald-600 dark:fill-emerald-500"
                >
                  <title>{`${item.label} - ${secondaryLabel}: ${item.secondary.toLocaleString()} ${unit}`}</title>
                </rect>
              )}
              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-600 dark:fill-slate-400 text-[10px]"
              >
                {item.label.length > 12 ? item.label.slice(0, 11) + '…' : item.label}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex items-center gap-5 text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-slate-700 dark:bg-slate-400 inline-block" /> {primaryLabel}
        </span>
        {secondaryLabel && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 dark:bg-emerald-500 inline-block" /> {secondaryLabel}
          </span>
        )}
      </div>
    </div>
  );
}

export function ShapWaterfallChart({
  factors,
  maxLoss,
}: {
  factors: Array<{ factor: string; contributionPct: number; estimatedLossTonnes: number; severity: string }>;
  maxLoss?: number;
}) {
  const maxVal = maxLoss || Math.max(...factors.map((f) => f.estimatedLossTonnes), 100);
  return (
    <div className="space-y-2.5">
      {factors.map((f) => {
        const widthPct = Math.max(4, Math.min(100, (f.estimatedLossTonnes / maxVal) * 100));
        const barColor =
          f.severity === 'Critical'
            ? 'bg-red-600 dark:bg-red-500'
            : f.severity === 'High'
            ? 'bg-amber-600 dark:bg-amber-500'
            : 'bg-slate-500 dark:bg-slate-400';

        return (
          <div key={f.factor} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                {f.factor}
              </span>
              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0">
                -{f.estimatedLossTonnes.toLocaleString()} t ({f.contributionPct}%)
              </span>
            </div>
            <div className="h-2.5 w-full rounded-sm bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className={`h-full rounded-sm ${barColor}`} style={{ width: `${widthPct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
