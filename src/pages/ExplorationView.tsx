import React, { useEffect, useState } from 'react';
import { Download, Info, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { exportToExcelFile } from '../utils/spreadsheet';
import { api } from '../services/api';
import type { Borehole, DataMode, ExplorationZone, Mine } from '../types/mining';
import { ErrorBanner, SectionHeader, SeverityText } from '../components/ui/EnterprisePrimitives';

type SurfaceLayerKey =
  | 'boundaries'
  | 'zones'
  | 'boreholes'
  | 'geology'
  | 'ndvi'
  | 'ndwi'
  | 'bsi'
  | 'lst'
  | 'rainfall'
  | 'soilMoisture'
  | 'perspectivity';

export function ExplorationView({ refreshTrigger }: { refreshTrigger: number }) {
  const [selectedMineId, setSelectedMineId] = useState<string>('all');
  const [dataMode, setDataMode] = useState<DataMode>('DEMO');
  const [mines, setMines] = useState<Mine[]>([]);
  const [zones, setZones] = useState<ExplorationZone[]>([]);
  const [boreholes, setBoreholes] = useState<Borehole[]>([]);
  const [disclaimer, setDisclaimer] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [zoom, setZoom] = useState(1);
  const [selectedZone, setSelectedZone] = useState<ExplorationZone | null>(null);
  const [selectedBorehole, setSelectedBorehole] = useState<Borehole | null>(null);
  const [compareZoneIds, setCompareZoneIds] = useState<string[]>(['ez-1', 'ez-2']);

  const [layers, setLayers] = useState<Record<SurfaceLayerKey, boolean>>({
    boundaries: true,
    zones: true,
    boreholes: true,
    geology: true,
    ndvi: false,
    ndwi: false,
    bsi: false,
    lst: false,
    rainfall: false,
    soilMoisture: false,
    perspectivity: true,
  });

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getExploration(selectedMineId);
      setDataMode(res.dataMode);
      setMines(res.mines);
      setZones(res.zones);
      setBoreholes(res.boreholes);
      setDisclaimer(res.disclaimer);
      if (res.zones.length > 0 && !selectedZone) {
        setSelectedZone(res.zones[0]);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [selectedMineId, refreshTrigger]);

  // Project lat/lng onto SVG coordinate frame (Central Indian Sausar Mn Belt: lat 21.35..21.86, lng 78.92..80.26)
  const project = (lat: number, lng: number) => {
    const x = ((lng - 78.9) / (80.3 - 78.9)) * 760 + 40;
    const y = ((21.88 - lat) / (21.88 - 21.34)) * 410 + 35;
    return { x, y };
  };

  const toggleLayer = (key: SurfaceLayerKey) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleCompareZone = (id: string) => {
    setCompareZoneIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : [...prev.slice(1), id]
    );
  };

  const handleExportExploration = async () => {
    await exportToExcelFile({
      filename: `MOIL_Exploration_Report_${selectedMineId}.xlsx`,
      sheetName: 'Exploration_GIS',
      metaLines: [
        'MOIL AI Mining Intelligence — Exploration & Satellite Surface Report',
        'Scientific Notice: Satellite surface indices do NOT directly prove underground Mn ore.',
      ],
      headers: [
        'Zone',
        'Mine',
        'Area (ha)',
        'Geological Unit',
        'NDVI (Surface)',
        'NDWI (Surface)',
        'BSI (Surface)',
        'LST (°C)',
        'Rainfall (mm)',
        'Soil Moisture (%)',
        'Model Perspectivity',
        'Priority',
      ],
      rows: zones.map((z) => [
        z.name,
        mines.find((m) => m.id === z.mineId)?.name || z.mineId,
        z.areaHa,
        z.geologicalUnit,
        z.ndvi,
        z.ndwi,
        z.bsi,
        z.lstCelsius,
        z.rainfallMm,
        z.soilMoisturePct,
        z.perspectivityIndex,
        z.priorityTier,
      ]),
    });
  };

  const comparedZones = zones.filter((z) => compareZoneIds.includes(z.id));
  const visibleMines = selectedMineId === 'all' ? mines : mines.filter((m) => m.id === selectedMineId);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Exploration & Satellite Surface Intelligence (GIS)"
        subtitle={`Central Indian Sausar Manganese Belt · Mode: ${dataMode}`}
        actions={
          <div className="flex items-center gap-2">
            <select
              value={selectedMineId}
              onChange={(e) => setSelectedMineId(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              <option value="all">All 6 MOIL Mines</option>
              <option value="balaghat">Balaghat</option>
              <option value="dongri-buzurg">Dongri Buzurg</option>
              <option value="gumgaon">Gumgaon</option>
              <option value="tirodi">Tirodi</option>
              <option value="kandri">Kandri</option>
              <option value="mansar">Mansar</option>
            </select>
            <button
              onClick={handleExportExploration}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 dark:bg-amber-600 text-white hover:bg-slate-800 dark:hover:bg-amber-500 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" /> Export GIS Report
            </button>
          </div>
        }
      />

      {/* Mandatory Scientific Disclaimer Banner */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/70 rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Scientific Provenance Notice: </span>
          {disclaimer ||
            'Satellite vegetation (NDVI), moisture (NDWI), bare soil (BSI), and thermal (LST) indices represent surface conditions only and are NOT direct proof of underground manganese ore. Perspectivity scores are model-based prioritization aids requiring borehole verification.'}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void loadData()} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Layer Control Panel */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-4">
          <div>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
              Direct Measurements & Boundaries
            </h3>
            <div className="space-y-1.5 text-xs">
              {(
                [
                  ['boundaries', 'Mine Lease Boundaries'],
                  ['zones', 'Exploration Target Zones'],
                  ['boreholes', `Borehole Drill Markers (${boreholes.length})`],
                  ['geology', 'Sausar Gondite Strike Overlay'],
                ] as Array<[SurfaceLayerKey, string]>
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={layers[key]}
                    onChange={() => toggleLayer(key)}
                    className="accent-amber-600"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
              Derived Satellite Surface Layers
            </h3>
            <div className="space-y-1.5 text-xs">
              {(
                [
                  ['ndvi', 'NDVI (Vegetation Cover)'],
                  ['ndwi', 'NDWI (Surface Water Index)'],
                  ['bsi', 'Bare Soil Index (BSI)'],
                  ['lst', 'Land Surface Temp (LST °C)'],
                  ['rainfall', 'Cumulative Rainfall (mm)'],
                  ['soilMoisture', 'Surface Soil Moisture (%)'],
                ] as Array<[SurfaceLayerKey, string]>
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={layers[key]}
                    onChange={() => toggleLayer(key)}
                    className="accent-amber-600"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
              Model-Based Prediction Layer
            </h3>
            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={layers.perspectivity}
                onChange={() => toggleLayer('perspectivity')}
                className="accent-amber-600"
              />
              <span>Exploration Perspectivity Heatmap</span>
            </label>
          </div>
        </div>

        {/* Interactive SVG GIS Map */}
        <div className="lg:col-span-9 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              CRS: WGS84 (21.34°N–21.88°N, 78.90°E–80.30°E) · Zoom: {zoom.toFixed(1)}x
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(1))))}
                className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.2).toFixed(1))))}
                className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setZoom(1)}
                className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Reset zoom"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="relative w-full h-[430px] rounded-md border border-slate-200 dark:border-slate-800 bg-[#0d1628] overflow-hidden">
            {loading ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Loading geospatial layers...
              </div>
            ) : (
              <svg viewBox="0 0 840 480" className="w-full h-full select-none">
                <defs>
                  <radialGradient id="perspGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#d97706" stopOpacity="0.48" />
                    <stop offset="65%" stopColor="#d97706" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#d97706" stopOpacity="0" />
                  </radialGradient>
                </defs>

                <g transform={`translate(${420 * (1 - zoom)}, ${240 * (1 - zoom)}) scale(${zoom})`}>
                  {/* Lat/Lng Graticule */}
                  {[100, 200, 300, 400].map((y) => (
                    <line key={`hy-${y}`} x1={20} x2={820} y1={y} y2={y} stroke="#1e293b" strokeWidth="1" />
                  ))}
                  {[140, 280, 420, 560, 700].map((x) => (
                    <line key={`vx-${x}`} x1={x} x2={x} y1={20} y2={460} stroke="#1e293b" strokeWidth="1" />
                  ))}

                  {/* Geological Sausar Gondite Belt Overlay */}
                  {layers.geology && (
                    <path
                      d="M 75 385 Q 290 355 470 230 T 765 95"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="16"
                      strokeOpacity="0.16"
                      strokeLinecap="round"
                    />
                  )}
                  {layers.geology && (
                    <path
                      d="M 75 385 Q 290 355 470 230 T 765 95"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="1.5"
                      strokeDasharray="6 4"
                      strokeOpacity="0.65"
                    />
                  )}

                  {/* Derived Surface Environmental Buffers */}
                  {visibleMines.map((m) => {
                    const p = project(m.lat, m.lng);
                    return (
                      <g key={`env-${m.id}`}>
                        {layers.ndvi && (
                          <circle cx={p.x} cy={p.y} r={42} fill="#16a34a" fillOpacity={m.ndviAvg * 0.45} />
                        )}
                        {layers.ndwi && (
                          <circle cx={p.x} cy={p.y} r={36} fill="#0284c7" fillOpacity={m.ndwiAvg * 1.1} />
                        )}
                        {layers.bsi && (
                          <circle cx={p.x} cy={p.y} r={34} fill="#b45309" fillOpacity={m.bsiAvg * 0.8} />
                        )}
                        {layers.lst && (
                          <circle cx={p.x} cy={p.y} r={32} fill="#dc2626" fillOpacity={(m.lstCelsius - 28) * 0.04} />
                        )}
                        {layers.rainfall && (
                          <circle cx={p.x} cy={p.y} r={48} fill="#38bdf8" fillOpacity={m.rainfallMm / 500} />
                        )}
                        {layers.soilMoisture && (
                          <circle cx={p.x} cy={p.y} r={38} fill="#14b8a6" fillOpacity={m.soilMoisturePct / 140} />
                        )}
                      </g>
                    );
                  })}

                  {/* Model-Based Perspectivity Heatmap */}
                  {layers.perspectivity &&
                    zones.map((z) => {
                      const p = project(z.centerLat, z.centerLng);
                      return (
                        <circle
                          key={`heat-${z.id}`}
                          cx={p.x}
                          cy={p.y}
                          r={z.perspectivityIndex * 0.55}
                          fill="url(#perspGrad)"
                        />
                      );
                    })}

                  {/* Exploration Zones */}
                  {layers.zones &&
                    zones.map((z) => {
                      const p = project(z.centerLat, z.centerLng);
                      const pts = z.polygonOffsets
                        .map(([dx, dy]) => `${p.x + dx},${p.y + dy}`)
                        .join(' ');
                      const isSel = selectedZone?.id === z.id;
                      return (
                        <g
                          key={z.id}
                          onClick={() => {
                            setSelectedZone(z);
                            setSelectedBorehole(null);
                          }}
                          className="cursor-pointer"
                        >
                          <polygon
                            points={pts}
                            fill={isSel ? '#f59e0b' : '#d97706'}
                            fillOpacity={isSel ? 0.32 : 0.14}
                            stroke={isSel ? '#fbbf24' : '#d97706'}
                            strokeWidth={isSel ? 2 : 1.2}
                          />
                        </g>
                      );
                    })}

                  {/* Mine Lease Boundaries & Labels */}
                  {layers.boundaries &&
                    visibleMines.map((m) => {
                      const p = project(m.lat, m.lng);
                      return (
                        <g key={m.id}>
                          <rect
                            x={p.x - 16}
                            y={p.y - 12}
                            width={32}
                            height={24}
                            rx={3}
                            fill="none"
                            stroke="#94a3b8"
                            strokeWidth="1.2"
                            strokeDasharray="3 2"
                          />
                          <circle cx={p.x} cy={p.y} r={4.5} fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
                          <text
                            x={p.x}
                            y={p.y - 17}
                            textAnchor="middle"
                            className="fill-slate-100 text-[10px] font-semibold"
                          >
                            {m.name.replace(' Mine', '')}
                          </text>
                        </g>
                      );
                    })}

                  {/* Borehole Markers */}
                  {layers.boreholes &&
                    boreholes.map((bh) => {
                      const p = project(bh.lat, bh.lng);
                      const isSel = selectedBorehole?.id === bh.id;
                      return (
                        <g
                          key={bh.id}
                          onClick={() => setSelectedBorehole(bh)}
                          className="cursor-pointer"
                        >
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={isSel ? 6 : 4}
                            fill="#10b981"
                            stroke="#ffffff"
                            strokeWidth="1.2"
                          />
                          <title>{`${bh.code}: ${bh.mnGradePct}% Mn (${bh.oreThicknessM}m)`}</title>
                        </g>
                      );
                    })}
                </g>

                {/* Scale Bar */}
                <g transform="translate(30, 448)">
                  <line x1={0} x2={80} y1={0} y2={0} stroke="#94a3b8" strokeWidth="2" />
                  <line x1={0} x2={0} y1={-4} y2={4} stroke="#94a3b8" strokeWidth="2" />
                  <line x1={80} x2={80} y1={-4} y2={4} stroke="#94a3b8" strokeWidth="2" />
                  <text x={40} y={-7} textAnchor="middle" className="fill-slate-300 text-[10px] font-mono">
                    ~20 km
                  </text>
                </g>
              </svg>
            )}
          </div>
        </div>
      </div>

      {/* Selected Feature Details & Zone Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
          {selectedBorehole ? (
            <>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Direct Borehole Assay: {selectedBorehole.code}
                </h3>
                <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400">Direct Measurement</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
                <div>Total Depth: <strong>{selectedBorehole.totalDepthM} m</strong></div>
                <div>Ore Thickness: <strong>{selectedBorehole.oreThicknessM} m</strong></div>
                <div>Mn Grade: <strong>{selectedBorehole.mnGradePct}%</strong></div>
                <div>Fe / P: <strong>{selectedBorehole.feGradePct}% / {selectedBorehole.pGradePct}%</strong></div>
                <div className="col-span-2 font-sans text-slate-600 dark:text-slate-400">
                  Formation: {selectedBorehole.formation} · Drilled {selectedBorehole.drilledDate}
                </div>
              </div>
            </>
          ) : selectedZone ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {selectedZone.name}
                </h3>
                <SeverityText level={selectedZone.priorityTier} />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selectedZone.geologicalUnit} · {selectedZone.areaHa} ha · {selectedZone.boreholeCount} borehole(s)
              </p>
              <div className="grid grid-cols-3 gap-2 pt-1 text-xs font-mono tabular-nums">
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/60">
                  <div className="text-[10px] text-slate-500 font-sans">NDVI (Surface)</div>
                  <div className="font-semibold">{selectedZone.ndvi}</div>
                </div>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/60">
                  <div className="text-[10px] text-slate-500 font-sans">BSI (Surface)</div>
                  <div className="font-semibold">{selectedZone.bsi}</div>
                </div>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/60">
                  <div className="text-[10px] text-slate-500 font-sans">Model Index</div>
                  <div className="font-semibold text-amber-700 dark:text-amber-400">
                    {selectedZone.perspectivityIndex}/100
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedZone.notes}
              </p>
            </>
          ) : (
            <p className="text-xs text-slate-500">Select an exploration zone or borehole marker on the GIS map.</p>
          )}
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Exploration Zone Comparison (Click rows to toggle comparison)
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Comparing {comparedZones.length} zone(s)
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-2 text-left font-medium">Zone</th>
                  <th className="py-2 px-2 text-right font-medium">Area (ha)</th>
                  <th className="py-2 px-2 text-right font-medium">NDVI</th>
                  <th className="py-2 px-2 text-right font-medium">BSI</th>
                  <th className="py-2 px-2 text-right font-medium">LST (°C)</th>
                  <th className="py-2 px-2 text-right font-medium">Rain (mm)</th>
                  <th className="py-2 pl-2 text-right font-medium">Model Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {zones.map((z) => {
                  const isCmp = compareZoneIds.includes(z.id);
                  return (
                    <tr
                      key={z.id}
                      onClick={() => toggleCompareZone(z.id)}
                      className={`cursor-pointer transition-colors ${
                        isCmp ? 'bg-amber-50/70 dark:bg-amber-950/20' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-2 pr-2 font-medium text-slate-900 dark:text-slate-100">
                        {z.name}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums">{z.areaHa}</td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums">{z.ndvi}</td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums">{z.bsi}</td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums">{z.lstCelsius}</td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums">{z.rainfallMm}</td>
                      <td className="py-2 pl-2 text-right font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400">
                        {z.perspectivityIndex}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
