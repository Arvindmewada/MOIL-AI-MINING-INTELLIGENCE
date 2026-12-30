import type { jsPDF } from 'jspdf';
import type { ReportDataset } from './reportData.ts';

export type ChartId =
  | 'fig1_1_mines_map'
  | 'fig2_1_ai_taxonomy'
  | 'fig3_1_gantt'
  | 'fig4_1_architecture'
  | 'fig4_2_dfd'
  | 'fig4_3_auth_seq'
  | 'fig5_1_er_schema'
  | 'fig5_2_ingestion_pipeline'
  | 'fig6_1_forecast_pipeline'
  | 'fig6_2_shap_waterfall'
  | 'fig7_1_gis_schematic'
  | 'fig7_2_block_model'
  | 'fig7_3_fleet_benchmark'
  | 'fig8_1_monthly_trend'
  | 'fig8_2_reserve_dist'
  | 'fig8_3_shortfall_heatmap'
  | 'fig8_4_depth_profile'
  | 'fig8_5_simulation_chart'
  | 'fig9_1_qa_funnel'
  | 'figA_1_operator_workflow';

const NAVY = [15, 23, 42] as const;
const SLATE = [71, 85, 105] as const;
const LIGHT_BORDER = [203, 213, 225] as const;
const SOFT_BG = [248, 250, 252] as const;
const AMBER = [180, 83, 9] as const;
const EMERALD = [21, 128, 61] as const;
const CRIMSON = [185, 28, 28] as const;
const BLUE = [29, 78, 216] as const;

function drawBox(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  subtitle?: string,
  fill: readonly [number, number, number] = SOFT_BG,
  stroke: readonly [number, number, number] = NAVY
) {
  doc.setFillColor(fill[0], fill[1], fill[2]);
  doc.setDrawColor(stroke[0], stroke[1], stroke[2]);
  doc.setLineWidth(0.75);
  doc.roundedRect(x, y, w, h, 3, 3, 'FD');
  doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.setFont('times', 'bold');
  doc.setFontSize(8.2);
  const lines = doc.splitTextToSize(title, w - 8);
  const startY = subtitle ? y + h / 2 - (lines.length * 4) / 2 - 2 : y + h / 2 - ((lines.length - 1) * 4.5) / 2 + 2.5;
  doc.text(lines, x + w / 2, startY, { align: 'center' });
  if (subtitle) {
    doc.setFont('times', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(SLATE[0], SLATE[1], SLATE[2]);
    const subLines = doc.splitTextToSize(subtitle, w - 8);
    doc.text(subLines, x + w / 2, startY + lines.length * 9 + 1, { align: 'center' });
  }
}

function drawArrow(doc: jsPDF, x1: number, y1: number, x2: number, y2: number, color: readonly [number, number, number] = NAVY) {
  doc.setDrawColor(color[0], color[1], color[2]);
  doc.setFillColor(color[0], color[1], color[2]);
  doc.setLineWidth(0.8);
  doc.line(x1, y1, x2, y2);
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const len = 4.2;
  const p1x = x2 - len * Math.cos(angle - Math.PI / 6);
  const p1y = y2 - len * Math.sin(angle - Math.PI / 6);
  const p2x = x2 - len * Math.cos(angle + Math.PI / 6);
  const p2y = y2 - len * Math.sin(angle + Math.PI / 6);
  doc.triangle(x2, y2, p1x, p1y, p2x, p2y, 'F');
}

function frame(doc: jsPDF, x: number, y: number, w: number, h: number) {
  doc.setDrawColor(LIGHT_BORDER[0], LIGHT_BORDER[1], LIGHT_BORDER[2]);
  doc.setFillColor(255, 255, 255);
  doc.setLineWidth(0.7);
  doc.rect(x, y, w, h, 'FD');
}

export function drawVectorChart(
  doc: jsPDF,
  id: ChartId,
  x: number,
  y: number,
  w: number,
  h: number,
  data: ReportDataset
) {
  doc.saveGraphicsState();
  frame(doc, x, y, w, h);

  switch (id) {
    case 'fig1_1_mines_map':
      drawMinesMap(doc, x, y, w, h, data);
      break;
    case 'fig2_1_ai_taxonomy':
      drawAiTaxonomy(doc, x, y, w, h);
      break;
    case 'fig3_1_gantt':
      drawGanttChart(doc, x, y, w, h);
      break;
    case 'fig4_1_architecture':
      drawArchitecture(doc, x, y, w, h);
      break;
    case 'fig4_2_dfd':
      drawDfd(doc, x, y, w, h);
      break;
    case 'fig4_3_auth_seq':
      drawAuthSeq(doc, x, y, w, h);
      break;
    case 'fig5_1_er_schema':
      drawErSchema(doc, x, y, w, h);
      break;
    case 'fig5_2_ingestion_pipeline':
      drawIngestionPipeline(doc, x, y, w, h);
      break;
    case 'fig6_1_forecast_pipeline':
      drawForecastPipeline(doc, x, y, w, h);
      break;
    case 'fig6_2_shap_waterfall':
      drawShapWaterfall(doc, x, y, w, h, data);
      break;
    case 'fig7_1_gis_schematic':
      drawGisSchematic(doc, x, y, w, h, data);
      break;
    case 'fig7_2_block_model':
      drawBlockModel(doc, x, y, w, h, data);
      break;
    case 'fig7_3_fleet_benchmark':
      drawFleetBenchmark(doc, x, y, w, h, data);
      break;
    case 'fig8_1_monthly_trend':
      drawMonthlyTrend(doc, x, y, w, h, data);
      break;
    case 'fig8_2_reserve_dist':
      drawReserveDist(doc, x, y, w, h, data);
      break;
    case 'fig8_3_shortfall_heatmap':
      drawShortfallHeatmap(doc, x, y, w, h, data);
      break;
    case 'fig8_4_depth_profile':
      drawDepthProfile(doc, x, y, w, h, data);
      break;
    case 'fig8_5_simulation_chart':
      drawSimulationChart(doc, x, y, w, h, data);
      break;
    case 'fig9_1_qa_funnel':
      drawQaFunnel(doc, x, y, w, h);
      break;
    case 'figA_1_operator_workflow':
      drawOperatorWorkflow(doc, x, y, w, h);
      break;
  }

  doc.restoreGraphicsState();
  doc.setTextColor(0, 0, 0);
}

function drawMinesMap(doc: jsPDF, x: number, y: number, w: number, h: number, data: ReportDataset) {
  const padL = 42, padR = 20, padT = 20, padB = 28;
  const px = x + padL, py = y + padT, pw = w - padL - padR, ph = h - padT - padB;
  doc.setFillColor(246, 249, 252);
  doc.setDrawColor(180, 194, 212);
  doc.rect(px, py, pw, ph, 'FD');

  const minLng = 78.8, maxLng = 80.4, minLat = 21.3, maxLat = 21.92;
  // Gridlines
  doc.setDrawColor(220, 228, 238);
  doc.setLineWidth(0.4);
  doc.setFont('times', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(SLATE[0], SLATE[1], SLATE[2]);

  for (let lng = 79.0; lng <= 80.2; lng += 0.4) {
    const gx = px + ((lng - minLng) / (maxLng - minLng)) * pw;
    doc.line(gx, py, gx, py + ph);
    doc.text(`${lng.toFixed(1)}°E`, gx, py + ph + 10, { align: 'center' });
  }
  for (let lat = 21.4; lat <= 21.9; lat += 0.15) {
    const gy = py + ph - ((lat - minLat) / (maxLat - minLat)) * ph;
    doc.line(px, gy, px + pw, gy);
    doc.text(`${lat.toFixed(2)}°N`, px - 5, gy + 2.5, { align: 'right' });
  }

  // Stylized MP / MH border line
  doc.setDrawColor(148, 163, 184);
  doc.setLineDashPattern([3, 2], 0);
  doc.line(px, py + ph * 0.48, px + pw, py + ph * 0.36);
  doc.setLineDashPattern([], 0);
  doc.setFont('times', 'italic');
  doc.setFontSize(7.2);
  doc.text('Madhya Pradesh (Sausar Belt North)', px + pw - 6, py + 12, { align: 'right' });
  doc.text('Maharashtra (Nagpur–Bhandara Sector)', px + pw - 6, py + ph - 6, { align: 'right' });

  // Plot mines
  data.mines.forEach((m) => {
    const mx = px + ((m.lng - minLng) / (maxLng - minLng)) * pw;
    const my = py + ph - ((m.lat - minLat) / (maxLat - minLat)) * ph;
    const col = m.type === 'Underground' ? BLUE : m.type === 'Opencast' ? AMBER : EMERALD;
    doc.setFillColor(col[0], col[1], col[2]);
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(1);
    doc.circle(mx, my, 4.8 + m.certifiedReserveMt * 0.08, 'FD');

    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.setFont('times', 'bold');
    doc.setFontSize(7.6);
    const offsetY = m.id === 'kandri' ? -9 : m.id === 'mansar' ? 13 : -9;
    const alignRight = m.id === 'balaghat';
    doc.text(`${m.name.replace(' Mine', '')} (${m.certifiedReserveMt} MT)`, mx + (alignRight ? -8 : 0), my + offsetY, {
      align: alignRight ? 'right' : 'center',
    });
  });

  // Legend
  const lx = px + 8, ly = py + 10;
  doc.setFont('times', 'normal');
  doc.setFontSize(7.2);
  [
    { label: 'Underground', col: BLUE },
    { label: 'Opencast', col: AMBER },
    { label: 'Mixed', col: EMERALD },
  ].forEach((it, idx) => {
    doc.setFillColor(it.col[0], it.col[1], it.col[2]);
    doc.circle(lx + idx * 62, ly, 3, 'F');
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(it.label, lx + idx * 62 + 6, ly + 2.2);
  });

  doc.setFont('times', 'italic');
  doc.setFontSize(7);
  doc.setTextColor(SLATE[0], SLATE[1], SLATE[2]);
  doc.text('Circle radius proportional to certified UNFC reserve (MT)', px + pw / 2, py + ph + 21, { align: 'center' });
}

function drawAiTaxonomy(doc: jsPDF, x: number, y: number, w: number, h: number) {
  drawBox(doc, x + w * 0.28, y + 10, w * 0.44, 24, 'MOIL AI Mining Intelligence Taxonomy', 'Integrated Decision Support Architecture', [226, 232, 240]);
  const cols = [
    { t: 'Geospatial & Exploration', items: ['NDVI / NDWI / BSI / LST', 'Geological Overlays', 'Perspectivity Index', 'Borehole Assay Logs'], fill: [239, 246, 255] as const },
    { t: 'Reserve & 3D Modeling', items: ['Volumetric Kriging', 'Continuity Factors', '95% Statistical CI', 'Three.js Block Voxels'], fill: [254, 243, 199] as const },
    { t: 'Production & XAI', items: ['XGBoost / RF / SARIMA', 'Linear Regression', 'SHAP Waterfall Drivers', 'What-If Elasticity'], fill: [240, 253, 244] as const },
    { t: 'Fleet & LLM Ops', items: ['Health & Risk Scoring', 'Maintenance Alerts', 'Gemini 4 Hydrogen QA', 'RBAC & Audit Trails'], fill: [254, 242, 242] as const },
  ];
  const bw = (w - 38) / 4;
  cols.forEach((c, idx) => {
    const bx = x + 10 + idx * (bw + 6);
    drawArrow(doc, x + w / 2, y + 34, bx + bw / 2, y + 52);
    drawBox(doc, bx, y + 52, bw, 22, c.t, undefined, c.fill);
    c.items.forEach((it, j) => {
      drawBox(doc, bx + 2, y + 80 + j * 22, bw - 4, 18, it, undefined, [255, 255, 255], LIGHT_BORDER);
    });
  });
}

function drawGanttChart(doc: jsPDF, x: number, y: number, w: number, h: number) {
  const tasks = [
    { name: '1. Requirements & Geology Audit', start: 0, dur: 2, col: NAVY },
    { name: '2. Data Schema & Demo Dataset', start: 1, dur: 2.5, col: BLUE },
    { name: '3. Express API & Auth/RBAC', start: 2.5, dur: 3, col: NAVY },
    { name: '4. ML Engines (Reserve/Forecast/SHAP)', start: 4, dur: 3.5, col: AMBER },
    { name: '5. React 19 UI & SVG Dashboards', start: 5.5, dur: 3.5, col: EMERALD },
    { name: '6. Three.js 3D Geology & Digital Twin', start: 7.5, dur: 2.5, col: BLUE },
    { name: '7. Gemini Assistant & ExcelJS Reports', start: 8.5, dur: 2, col: AMBER },
    { name: '8. Security Audit & Thesis Report', start: 10, dur: 2, col: CRIMSON },
  ];
  const padL = 148, padR = 14, padT = 22, padB = 18;
  const cw = w - padL - padR, ch = h - padT - padB;
  const totalWeeks = 12;

  doc.setFont('times', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
  for (let wk = 0; wk <= totalWeeks; wk += 2) {
    const gx = x + padL + (wk / totalWeeks) * cw;
    doc.setDrawColor(226, 232, 240);
    doc.line(gx, y + padT, gx, y + padT + ch);
    doc.text(`W${wk}`, gx, y + padT - 6, { align: 'center' });
  }

  const rowH = ch / tasks.length;
  tasks.forEach((t, i) => {
    const ty = y + padT + i * rowH;
    doc.setFont('times', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(t.name, x + 8, ty + rowH * 0.65);

    const bx = x + padL + (t.start / totalWeeks) * cw;
    const bw = (t.dur / totalWeeks) * cw;
    doc.setFillColor(t.col[0], t.col[1], t.col[2]);
    doc.roundedRect(bx, ty + rowH * 0.22, bw, rowH * 0.56, 2, 2, 'F');
  });
}

function drawArchitecture(doc: jsPDF, x: number, y: number, w: number, h: number) {
  // Tier 1: Presentation
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(148, 163, 184);
  doc.rect(x + 12, y + 10, w - 24, 48, 'FD');
  doc.setFont('times', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(SLATE[0], SLATE[1], SLATE[2]);
  doc.text('PRESENTATION TIER — React 19 + TypeScript + Tailwind CSS v4 (Vite SPA)', x + 18, y + 20);
  drawBox(doc, x + 20, y + 25, 86, 26, '15 UI Modules', 'Dashboard, GIS, Reserve', [255, 255, 255]);
  drawBox(doc, x + 114, y + 25, 86, 26, 'SVG Analytics', 'Line, Bar, SHAP, Heatmap', [255, 255, 255]);
  drawBox(doc, x + 208, y + 25, 92, 26, 'Three.js WebGL', '3D Geology & Digital Twin', [255, 255, 255]);
  drawBox(doc, x + 308, y + 25, 86, 26, 'API Client', 'In-Memory Bearer Auth', [255, 255, 255]);

  drawArrow(doc, x + w / 2, y + 58, x + w / 2, y + 73);

  // Tier 2: Application / API
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(BLUE[0], BLUE[1], BLUE[2]);
  doc.rect(x + 12, y + 73, w - 24, 56, 'FD');
  doc.setFont('times', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(BLUE[0], BLUE[1], BLUE[2]);
  doc.text('APPLICATION TIER — Node.js 22 + Express REST API (server.ts, Port 3000)', x + 18, y + 83);
  drawBox(doc, x + 20, y + 90, 88, 32, 'Auth & RBAC', 'bcryptjs + HMAC Session', [255, 255, 255], BLUE);
  drawBox(doc, x + 116, y + 90, 92, 32, 'mlEngine.ts', 'Kriging, XGB, RF, SHAP', [255, 255, 255], BLUE);
  drawBox(doc, x + 216, y + 90, 88, 32, 'ExcelJS Engine', 'CSV/.xlsx Parse & Export', [255, 255, 255], BLUE);
  drawBox(doc, x + 312, y + 90, 82, 32, 'Zod Validator', 'Schema & Input Guard', [255, 255, 255], BLUE);

  drawArrow(doc, x + 135, y + 129, x + 135, y + 144);
  drawArrow(doc, x + 280, y + 129, x + 280, y + 144);

  // Tier 3: Data & External AI
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(EMERALD[0], EMERALD[1], EMERALD[2]);
  doc.rect(x + 12, y + 144, (w - 30) / 2, 40, 'FD');
  drawBox(doc, x + 20, y + 152, (w - 46) / 2, 24, 'platformStore (JSON Persistence)', 'DEMO & REAL Datasets · Audit Log', [255, 255, 255], EMERALD);

  doc.setFillColor(254, 243, 199);
  doc.setDrawColor(AMBER[0], AMBER[1], AMBER[2]);
  doc.rect(x + w / 2 + 3, y + 144, (w - 30) / 2, 40, 'FD');
  drawBox(doc, x + w / 2 + 11, y + 152, (w - 46) / 2, 24, 'Server-Side Gemini API', 'gemini-4-hydrogen · @google/genai', [255, 255, 255], AMBER);
}

function drawDfd(doc: jsPDF, x: number, y: number, w: number, h: number) {
  drawBox(doc, x + 12, y + 20, 74, 34, 'Mining User', 'Exec / Geologist', [241, 245, 249]);
  drawBox(doc, x + 12, y + 112, 74, 34, 'Data Engineer', 'CSV / .xlsx Upload', [241, 245, 249]);

  drawBox(doc, x + 116, y + 14, 92, 30, '1.0 Filter & KPI', 'Dashboard Engine', [239, 246, 255], BLUE);
  drawBox(doc, x + 116, y + 58, 92, 30, '2.0 AI/ML Inference', 'Reserve / Forecast', [254, 243, 199], AMBER);
  drawBox(doc, x + 116, y + 102, 92, 30, '3.0 Data Validator', 'Schema & Cleaning', [240, 253, 244], EMERALD);
  drawBox(doc, x + 116, y + 146, 92, 30, '4.0 Report / AI QA', 'PDF, XLSX, Gemini', [254, 242, 242], CRIMSON);

  drawBox(doc, x + 250, y + 22, 148, 30, 'D1: Mine, Borehole & Zone Store', 'UNFC vs AI + GIS Indicators', [255, 255, 255]);
  drawBox(doc, x + 250, y + 72, 148, 30, 'D2: Production & Equipment Store', '72 Monthly Records · 12 Units', [255, 255, 255]);
  drawBox(doc, x + 250, y + 122, 148, 30, 'D3: Alerts, Recs & Audit Store', 'Workflows & Immutable Logs', [255, 255, 255]);

  drawArrow(doc, x + 86, y + 32, x + 116, y + 29);
  drawArrow(doc, x + 86, y + 40, x + 116, y + 70);
  drawArrow(doc, x + 86, y + 128, x + 116, y + 117);
  drawArrow(doc, x + 86, y + 136, x + 116, y + 160);

  drawArrow(doc, x + 208, y + 29, x + 250, y + 34);
  drawArrow(doc, x + 208, y + 73, x + 250, y + 84);
  drawArrow(doc, x + 208, y + 117, x + 250, y + 92);
  drawArrow(doc, x + 208, y + 160, x + 250, y + 138);
}

function drawAuthSeq(doc: jsPDF, x: number, y: number, w: number, h: number) {
  const cols = [x + 56, x + w / 2, x + w - 58];
  const labels = ['React Browser UI\n(JS Memory Token)', 'Express Auth Middleware\n(server.ts)', 'platformStore\n(bcrypt Hash)'];
  cols.forEach((cx, i) => {
    drawBox(doc, cx - 50, y + 10, 100, 26, labels[i].split('\n')[0], labels[i].split('\n')[1], i === 1 ? [239, 246, 255] : SOFT_BG);
    doc.setDrawColor(148, 163, 184);
    doc.setLineDashPattern([2, 2], 0);
    doc.line(cx, y + 36, cx, y + h - 14);
    doc.setLineDashPattern([], 0);
  });

  const steps = [
    { from: 0, to: 1, label: '1. POST /api/auth/claim-admin or /login (credentials)', yy: 58 },
    { from: 1, to: 2, label: '2. bcrypt.hash() / bcrypt.compare()', yy: 82 },
    { from: 2, to: 1, label: '3. Verification OK + Role metadata', yy: 104 },
    { from: 1, to: 0, label: '4. HMAC-SHA256 Signed Bearer Token (12h TTL)', yy: 126 },
    { from: 0, to: 1, label: '5. POST /api/equipment/maintenance (Authorization: Bearer)', yy: 150 },
    { from: 1, to: 0, label: '6. 200 OK (Authorized Role) or 401/403 Denied', yy: 172 },
  ];
  steps.forEach((s) => {
    drawArrow(doc, cols[s.from], y + s.yy, cols[s.to], y + s.yy, s.from === 1 && s.to === 0 ? EMERALD : NAVY);
    doc.setFont('times', 'normal');
    doc.setFontSize(7.1);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(s.label, (cols[s.from] + cols[s.to]) / 2, y + s.yy - 4, { align: 'center' });
  });
}

function drawErSchema(doc: jsPDF, x: number, y: number, w: number, h: number) {
  const entities = [
    { x: 14, y: 14, w: 112, h: 46, t: 'Mine (PK: id)', s: 'code, state, type, certifiedMt,\naiResourceMt, target, actual' },
    { x: 152, y: 14, w: 112, h: 46, t: 'Borehole (FK: mineId)', s: 'code, depthM, thicknessM,\nmnGradePct, density, recovery' },
    { x: 290, y: 14, w: 112, h: 46, t: 'ExplorationZone (FK)', s: 'ndvi, ndwi, bsi, lstCelsius,\nperspectivityIndex, tier' },
    { x: 14, y: 80, w: 112, h: 46, t: 'MonthlyProd (FK: mineId)', s: 'month, targetTonnes, actual,\nrainfallMm, crusherUptime' },
    { x: 152, y: 80, w: 112, h: 46, t: 'EquipmentUnit (FK)', s: 'category, status, availPct,\nhealthScore, maintenance[]' },
    { x: 290, y: 80, w: 112, h: 46, t: 'Alert & Rec (FK: mineId)', s: 'priority, status, problem,\nsolution, expectedImpact' },
    { x: 64, y: 144, w: 128, h: 36, t: 'UploadedDataset', s: 'domain, qualityScore, status, previewRows' },
    { x: 222, y: 144, w: 128, h: 36, t: 'AuditLogEntry', s: 'timestamp, actor, role, action, module' },
  ];
  entities.forEach((e) => drawBox(doc, x + e.x, y + e.y, e.w, e.h, e.t, e.s, SOFT_BG, NAVY));
  doc.setDrawColor(BLUE[0], BLUE[1], BLUE[2]);
  doc.setLineWidth(0.9);
  doc.line(x + 126, y + 37, x + 152, y + 37);
  doc.line(x + 264, y + 37, x + 290, y + 37);
  doc.line(x + 70, y + 60, x + 70, y + 80);
  doc.line(x + 118, y + 60, x + 162, y + 80);
  doc.line(x + 264, y + 103, x + 290, y + 103);
}

function drawIngestionPipeline(doc: jsPDF, x: number, y: number, w: number, h: number) {
  const stages = [
    { t: '1. File Select', s: '.csv / .xlsx\n(browser)', fill: [241, 245, 249] as const },
    { t: '2. Base64 API', s: 'POST /spreadsheet\n/parse (ExcelJS)', fill: [239, 246, 255] as const },
    { t: '3. Column Map', s: 'Source -> Schema\nTarget Mapping', fill: [254, 243, 199] as const },
    { t: '4. Validation', s: 'Nulls, Duplicates\n& Quality Score', fill: [254, 242, 242] as const },
    { t: '5. Store / Clean', s: 'Real Data Mode\nIsolation', fill: [240, 253, 244] as const },
  ];
  const bw = (w - 56) / 5;
  stages.forEach((st, i) => {
    const bx = x + 10 + i * (bw + 9);
    drawBox(doc, bx, y + 26, bw, 56, st.t, st.s, st.fill);
    if (i < stages.length - 1) drawArrow(doc, bx + bw, y + 54, bx + bw + 9, y + 54);
  });
  drawBox(doc, x + 46, y + 102, w - 92, 32, 'Quality Score = max(15, 100 - 25*MissingReq - min(30, 2*Nulls) - min(20, 3*Dupes))', 'Status: Valid (0 errors) · Warning (nulls/dupes) · Invalid (missing required columns)', [248, 250, 252], BLUE);
  drawArrow(doc, x + w * 0.7, y + 82, x + w * 0.7, y + 102);
}

function drawForecastPipeline(doc: jsPDF, x: number, y: number, w: number, h: number) {
  drawBox(doc, x + 12, y + 22, 92, 104, '12 Input Features', 'Historical Prod\nTarget & Daily Rate\nRainfall & Moisture\nBlast Delay\nExcavator / Dumper\nCrusher Uptime\nDowntime & Grade', SOFT_BG);
  const models = ['XGBoost', 'Random Forest', 'SARIMA', 'Linear Regression'];
  models.forEach((m, i) => {
    const my = y + 14 + i * 32;
    drawArrow(doc, x + 104, y + 74, x + 132, my + 12);
    drawBox(doc, x + 132, my, 108, 24, m, 'Rolling Backtest Eval', i === 0 ? [254, 243, 199] : [239, 246, 255], i === 0 ? AMBER : BLUE);
    drawArrow(doc, x + 240, my + 12, x + 268, y + 74);
  });
  drawBox(doc, x + 268, y + 22, 134, 48, 'Accuracy Metrics', 'MAE · RMSE · MAPE · R²\nModel Comparison Table', [240, 253, 244], EMERALD);
  drawBox(doc, x + 268, y + 80, 134, 48, 'Shortfall Output', 'Forecast + Uncertainty Band\nRisk: Low / Mod / High / Crit', [254, 242, 242], CRIMSON);
}

function drawShapWaterfall(doc: jsPDF, x: number, y: number, w: number, h: number, data: ReportDataset) {
  const rc = data.dbzRootCause;
  const padL = 148, padR = 46, padT = 18, padB = 22;
  const cw = w - padL - padR, ch = h - padT - padB;
  const maxLoss = Math.max(...rc.factors.map((f) => f.estimatedLossTonnes), 100);
  const rowH = ch / rc.factors.length;

  doc.setFont('times', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.text(`Target: ${rc.baselineTargetTonnes.toLocaleString()} t  |  Total Shortfall: -${rc.totalShortfallTonnes.toLocaleString()} t`, x + padL, y + 12);

  rc.factors.forEach((f, i) => {
    const ry = y + padT + i * rowH;
    doc.setFont('times', 'normal');
    doc.setFontSize(7.3);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(f.factor.slice(0, 32), x + 8, ry + rowH * 0.65);

    const bw = (f.estimatedLossTonnes / maxLoss) * cw;
    const col = f.severity === 'Critical' ? CRIMSON : f.severity === 'High' ? AMBER : f.severity === 'Medium' ? BLUE : SLATE;
    doc.setFillColor(col[0], col[1], col[2]);
    doc.rect(x + padL, ry + rowH * 0.2, Math.max(3, bw), rowH * 0.58, 'F');
    doc.setFont('times', 'bold');
    doc.setFontSize(6.9);
    doc.text(`-${f.estimatedLossTonnes.toLocaleString()} t (${f.contributionPct}%)`, x + padL + bw + 4, ry + rowH * 0.62);
  });
}

function drawGisSchematic(doc: jsPDF, x: number, y: number, w: number, h: number, data: ReportDataset) {
  const pad = 16;
  const mx = x + pad, my = y + pad + 10, mw = w - pad * 2 - 126, mh = h - pad * 2 - 18;
  doc.setFillColor(238, 244, 238);
  doc.setDrawColor(100, 116, 139);
  doc.rect(mx, my, mw, mh, 'FD');

  // Perspectivity heat ellipses
  doc.setFillColor(254, 240, 138);
  doc.ellipse(mx + mw * 0.58, my + mh * 0.42, 56, 38, 'F');
  doc.setFillColor(253, 186, 116);
  doc.ellipse(mx + mw * 0.58, my + mh * 0.42, 34, 24, 'F');
  doc.setFillColor(248, 113, 113);
  doc.ellipse(mx + mw * 0.58, my + mh * 0.42, 16, 12, 'F');

  // Lease boundary polygon
  doc.setDrawColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.setLineWidth(1.2);
  doc.setLineDashPattern([4, 2], 0);
  doc.rect(mx + 18, my + 16, mw - 36, mh - 32, 'S');
  doc.setLineDashPattern([], 0);

  // Boreholes
  const bhs = data.boreholes.filter((b) => b.mineId === 'balaghat');
  bhs.forEach((b, i) => {
    const bx = mx + mw * (0.45 + i * 0.22);
    const by = my + mh * (0.38 + i * 0.16);
    doc.setFillColor(BLUE[0], BLUE[1], BLUE[2]);
    doc.circle(bx, by, 4.5, 'F');
    doc.setFont('times', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(`${b.code} (${b.mnGradePct}% Mn)`, bx, by - 7, { align: 'center' });
  });

  // Layer legend panel on right
  const lx = mx + mw + 10;
  doc.setFillColor(SOFT_BG[0], SOFT_BG[1], SOFT_BG[2]);
  doc.setDrawColor(LIGHT_BORDER[0], LIGHT_BORDER[1], LIGHT_BORDER[2]);
  doc.setLineWidth(0.7);
  doc.roundedRect(lx, my, 114, mh, 3, 3, 'FD');

  doc.setFont('times', 'bold');
  doc.setFontSize(8.0);
  doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.text('Active GIS Layers', lx + 57, my + 13, { align: 'center' });
  doc.setDrawColor(LIGHT_BORDER[0], LIGHT_BORDER[1], LIGHT_BORDER[2]);
  doc.line(lx + 8, my + 17, lx + 106, my + 17);

  const layers = [
    '[x] Lease Boundary',
    '[x] Exploration Zone',
    '[x] Borehole Markers',
    '[x] Perspectivity Heatmap',
    '[ ] NDVI (Vegetation)',
    '[ ] NDWI (Water Index)',
    '[ ] BSI (Bare Soil)',
    '[ ] LST (°C Surface Temp)',
  ];
  doc.setFont('times', 'normal');
  doc.setFontSize(7.1);
  doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
  layers.forEach((l, i) => doc.text(l, lx + 8, my + 29 + i * 11.2));

  doc.setFont('times', 'italic');
  doc.setFontSize(6.5);
  doc.setTextColor(CRIMSON[0], CRIMSON[1], CRIMSON[2]);
  doc.text('Note: Surface proxies do', lx + 8, my + mh - 14);
  doc.text('NOT prove underground ore.', lx + 8, my + mh - 6);
}

function drawBlockModel(doc: jsPDF, x: number, y: number, w: number, h: number, data: ReportDataset) {
  const padL = 42, padT = 20, cols = 5, rows = 4;
  const cw = (w - padL - 120) / cols;
  const ch = (h - padT - 28) / rows;
  const slice = data.blgReserve.blockModel.filter((v) => v.y === 0);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ix = c - 2;
      const iz = r - 1;
      const vox = slice.find((v) => v.x === ix && v.z === iz);
      const g = vox?.mnGradePct ?? 34;
      const col =
        g >= 44 ? [185, 28, 28] : g >= 40 ? [217, 119, 6] : g >= 36 ? [245, 158, 11] : [148, 163, 184];
      doc.setFillColor(col[0], col[1], col[2]);
      doc.setDrawColor(255, 255, 255);
      doc.rect(x + padL + c * cw, y + padT + r * ch, cw, ch, 'FD');
      doc.setTextColor(g >= 40 ? 255 : 15, g >= 40 ? 255 : 23, g >= 40 ? 255 : 42);
      doc.setFont('times', 'bold');
      doc.setFontSize(7.4);
      doc.text(`${g.toFixed(1)}%`, x + padL + c * cw + cw / 2, y + padT + r * ch + ch / 2 + 2.5, { align: 'center' });
    }
    doc.setTextColor(SLATE[0], SLATE[1], SLATE[2]);
    doc.setFont('times', 'normal');
    doc.setFontSize(7.2);
    doc.text(`Level ${r + 1}`, x + padL - 6, y + padT + r * ch + ch / 2 + 2.5, { align: 'right' });
  }
  doc.setFont('times', 'normal');
  doc.setFontSize(7.5);
  doc.text('East-West Strike Cross-Section (Y = 0 Slice, % Mn Grade)', x + padL + (cols * cw) / 2, y + padT + rows * ch + 14, { align: 'center' });

  // Legend
  const lx = x + padL + cols * cw + 14;
  [
    { l: '>= 44% Mn (High Grade)', col: [185, 28, 28] },
    { l: '40–43.9% Mn (Medium)', col: [217, 119, 6] },
    { l: '36–39.9% Mn (Standard)', col: [245, 158, 11] },
    { l: '< 36% Mn (Low / Waste)', col: [148, 163, 184] },
  ].forEach((it, i) => {
    doc.setFillColor(it.col[0], it.col[1], it.col[2]);
    doc.rect(lx, y + padT + 14 + i * 20, 12, 12, 'F');
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.setFontSize(7.2);
    doc.text(it.l, lx + 16, y + padT + 22.5 + i * 20);
  });
}

function drawFleetBenchmark(doc: jsPDF, x: number, y: number, w: number, h: number, data: ReportDataset) {
  const padL = 34, padR = 14, padT = 20, padB = 34;
  const pw = w - padL - padR, ph = h - padT - padB;
  const units = data.equipment;
  const gw = pw / units.length;

  for (let pct = 0; pct <= 100; pct += 25) {
    const gy = y + padT + ph - (pct / 100) * ph;
    doc.setDrawColor(226, 232, 240);
    doc.line(x + padL, gy, x + padL + pw, gy);
    doc.setFont('times', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(SLATE[0], SLATE[1], SLATE[2]);
    doc.text(`${pct}%`, x + padL - 4, gy + 2, { align: 'right' });
  }

  units.forEach((u, i) => {
    const bx = x + padL + i * gw + gw * 0.14;
    const bw = gw * 0.34;
    const ah = (u.availabilityPct / 100) * ph;
    const uh = (u.utilizationPct / 100) * ph;
    doc.setFillColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.rect(bx, y + padT + ph - ah, bw, ah, 'F');
    doc.setFillColor(AMBER[0], AMBER[1], AMBER[2]);
    doc.rect(bx + bw + 1, y + padT + ph - uh, bw, uh, 'F');

    doc.setFont('times', 'normal');
    doc.setFontSize(6.0);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(u.id.replace('EQ-', ''), bx + bw, y + padT + ph + 10, { align: 'center' });
  });

  doc.setFillColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.rect(x + padL, y + 6, 8, 6, 'F');
  doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.setFontSize(7.2);
  doc.text('Availability (%)', x + padL + 11, y + 11.5);
  doc.setFillColor(AMBER[0], AMBER[1], AMBER[2]);
  doc.rect(x + padL + 84, y + 6, 8, 6, 'F');
  doc.text('Utilization (%)', x + padL + 95, y + 11.5);
}

function drawMonthlyTrend(doc: jsPDF, x: number, y: number, w: number, h: number, data: ReportDataset) {
  const padL = 46, padR = 16, padT = 22, padB = 28;
  const pw = w - padL - padR, ph = h - padT - padB;
  const rows = data.monthlyTotals;
  const vals = rows.flatMap((r) => [r.target, r.actual, r.predicted]);
  const minV = Math.floor((Math.min(...vals) * 0.92) / 5000) * 5000;
  const maxV = Math.ceil((Math.max(...vals) * 1.05) / 5000) * 5000;

  for (let i = 0; i <= 4; i++) {
    const v = minV + ((maxV - minV) * i) / 4;
    const gy = y + padT + ph - (i / 4) * ph;
    doc.setDrawColor(226, 232, 240);
    doc.line(x + padL, gy, x + padL + pw, gy);
    doc.setFont('times', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(SLATE[0], SLATE[1], SLATE[2]);
    doc.text(`${Math.round(v / 1000)}k t`, x + padL - 4, gy + 2, { align: 'right' });
  }

  const drawSeries = (getter: (r: typeof rows[number]) => number, col: readonly [number, number, number], dashed = false) => {
    doc.setDrawColor(col[0], col[1], col[2]);
    doc.setLineWidth(1.3);
    if (dashed) doc.setLineDashPattern([3, 2], 0);
    for (let i = 0; i < rows.length - 1; i++) {
      const x1 = x + padL + (i / Math.max(1, rows.length - 1)) * pw;
      const x2 = x + padL + ((i + 1) / Math.max(1, rows.length - 1)) * pw;
      const y1 = y + padT + ph - ((getter(rows[i]) - minV) / (maxV - minV)) * ph;
      const y2 = y + padT + ph - ((getter(rows[i + 1]) - minV) / (maxV - minV)) * ph;
      doc.line(x1, y1, x2, y2);
    }
    doc.setLineDashPattern([], 0);
  };

  drawSeries((r) => r.target, NAVY, true);
  drawSeries((r) => r.actual, EMERALD, false);
  drawSeries((r) => r.predicted, AMBER, false);

  rows.forEach((r, i) => {
    if (i % 2 === 0 || i === rows.length - 1) {
      const lx = x + padL + (i / Math.max(1, rows.length - 1)) * pw;
      doc.setFont('times', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(SLATE[0], SLATE[1], SLATE[2]);
      doc.text(r.month, lx, y + padT + ph + 12, { align: 'center' });
    }
  });

  // Legend
  doc.setFontSize(7.2);
  [
    { l: 'Target (dashed)', col: NAVY },
    { l: 'Actual Output', col: EMERALD },
    { l: 'Predicted Output', col: AMBER },
  ].forEach((it, i) => {
    doc.setFillColor(it.col[0], it.col[1], it.col[2]);
    doc.rect(x + padL + i * 96, y + 7, 10, 4, 'F');
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(it.l, x + padL + i * 96 + 14, y + 11);
  });
}

function drawReserveDist(doc: jsPDF, x: number, y: number, w: number, h: number, data: ReportDataset) {
  const padL = 36, padR = 14, padT = 22, padB = 30;
  const pw = w - padL - padR, ph = h - padT - padB;
  const maxMt = Math.ceil(Math.max(...data.mines.map((m) => m.aiEstimatedResourceMt)) / 5) * 5;
  const gw = pw / data.mines.length;

  for (let v = 0; v <= maxMt; v += 10) {
    const gy = y + padT + ph - (v / maxMt) * ph;
    doc.setDrawColor(226, 232, 240);
    doc.line(x + padL, gy, x + padL + pw, gy);
    doc.setFont('times', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(SLATE[0], SLATE[1], SLATE[2]);
    doc.text(`${v} MT`, x + padL - 4, gy + 2.2, { align: 'right' });
  }

  data.mines.forEach((m, i) => {
    const bx = x + padL + i * gw + gw * 0.16;
    const bw = gw * 0.32;
    const ch1 = (m.certifiedReserveMt / maxMt) * ph;
    const ch2 = (m.aiEstimatedResourceMt / maxMt) * ph;
    doc.setFillColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.rect(bx, y + padT + ph - ch1, bw, ch1, 'F');
    doc.setFillColor(BLUE[0], BLUE[1], BLUE[2]);
    doc.rect(bx + bw + 2, y + padT + ph - ch2, bw, ch2, 'F');
    doc.setFont('times', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(m.name.replace(' Mine', ''), bx + bw + 1, y + padT + ph + 11, { align: 'center' });
  });

  doc.setFillColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.rect(x + padL, y + 7, 9, 6, 'F');
  doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.setFontSize(7.3);
  doc.text('Certified UNFC Reserve (MT)', x + padL + 13, y + 12);
  doc.setFillColor(BLUE[0], BLUE[1], BLUE[2]);
  doc.rect(x + padL + 135, y + 7, 9, 6, 'F');
  doc.text('AI-Estimated Resource (MT)', x + padL + 148, y + 12);
}

function drawShortfallHeatmap(doc: jsPDF, x: number, y: number, w: number, h: number, data: ReportDataset) {
  const padL = 82, padT = 22, padR = 14, padB = 22;
  const rows = data.heatmapRows;
  const cols = data.heatmapMonths;
  const cw = (w - padL - padR) / cols.length;
  const ch = (h - padT - padB) / rows.length;

  cols.forEach((mo, c) => {
    doc.setFont('times', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(mo, x + padL + c * cw + cw / 2, y + padT - 6, { align: 'center' });
  });

  rows.forEach((row, r) => {
    doc.setFont('times', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(row.mineName, x + 8, y + padT + r * ch + ch / 2 + 2.5);
    row.scores.forEach((sc, c) => {
      const col = sc >= 50 ? [185, 28, 28] : sc >= 30 ? [217, 119, 6] : sc >= 15 ? [250, 204, 21] : [187, 247, 208];
      doc.setFillColor(col[0], col[1], col[2]);
      doc.setDrawColor(255, 255, 255);
      doc.rect(x + padL + c * cw, y + padT + r * ch, cw, ch, 'FD');
      doc.setTextColor(sc >= 30 ? 255 : 15, sc >= 30 ? 255 : 23, sc >= 30 ? 255 : 42);
      doc.setFont('times', 'bold');
      doc.setFontSize(7.5);
      doc.text(`${sc}`, x + padL + c * cw + cw / 2, y + padT + r * ch + ch / 2 + 2.5, { align: 'center' });
    });
  });
  doc.setFont('times', 'italic');
  doc.setFontSize(6.9);
  doc.setTextColor(SLATE[0], SLATE[1], SLATE[2]);
  doc.text('Risk Score Scale: 0–14 Low (Green) · 15–29 Moderate (Yellow) · 30–49 High (Amber) · 50+ Critical (Red)', x + w / 2, y + h - 7, { align: 'center' });
}

function drawDepthProfile(doc: jsPDF, x: number, y: number, w: number, h: number, data: ReportDataset) {
  const dp = data.blgReserve.depthProfile;
  const padL = 56, padR = 46, padT = 16, padB = 18;
  const cw = w - padL - padR, ch = h - padT - padB;
  const rowH = ch / dp.length;
  dp.forEach((p, i) => {
    const ry = y + padT + i * rowH;
    doc.setFont('times', 'normal');
    doc.setFontSize(7.1);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(`${p.depthM} m`, x + padL - 6, ry + rowH * 0.68, { align: 'right' });
    const bw = Math.min(1, p.mnGradePct / 55) * cw;
    doc.setFillColor(p.mnGradePct >= 30 ? AMBER[0] : 148, p.mnGradePct >= 30 ? AMBER[1] : 163, p.mnGradePct >= 30 ? AMBER[2] : 184);
    doc.rect(x + padL, ry + rowH * 0.18, bw, rowH * 0.62, 'F');
    doc.setFont('times', 'bold');
    doc.setFontSize(6.8);
    doc.text(`${p.mnGradePct}%`, x + padL + bw + 4, ry + rowH * 0.68);
  });
  doc.setFont('times', 'italic');
  doc.setFontSize(6.9);
  doc.setTextColor(SLATE[0], SLATE[1], SLATE[2]);
  doc.text('Amber bars indicate orebody mineralized intercept zone (>= 30% Mn)', x + w / 2, y + h - 6, { align: 'center' });
}

function drawSimulationChart(doc: jsPDF, x: number, y: number, w: number, h: number, data: ReportDataset) {
  const items = data.blgSimulation.breakdownComparison;
  const padL = 48, padR = 20, padT = 24, padB = 26;
  const pw = w - padL - padR, ph = h - padT - padB;
  const maxV = Math.max(...items.flatMap((i) => [i.baseline, i.simulated])) * 1.15;
  const gw = pw / items.length;

  items.forEach((it, i) => {
    const bx = x + padL + i * gw + gw * 0.2;
    const bw = gw * 0.26;
    const bh1 = (it.baseline / maxV) * ph;
    const bh2 = (it.simulated / maxV) * ph;
    doc.setFillColor(SLATE[0], SLATE[1], SLATE[2]);
    doc.rect(bx, y + padT + ph - bh1, bw, bh1, 'F');
    doc.setFillColor(EMERALD[0], EMERALD[1], EMERALD[2]);
    doc.rect(bx + bw + 6, y + padT + ph - bh2, bw, bh2, 'F');
    doc.setFont('times', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(`${Math.round(it.baseline / 1000 * 10) / 10}k`, bx + bw / 2, y + padT + ph - bh1 - 3, { align: 'center' });
    doc.text(`${Math.round(it.simulated / 1000 * 10) / 10}k`, bx + bw + 6 + bw / 2, y + padT + ph - bh2 - 3, { align: 'center' });
    doc.setFont('times', 'normal');
    doc.setFontSize(7.6);
    doc.text(it.metric, bx + bw + 3, y + padT + ph + 13, { align: 'center' });
  });

  doc.setFillColor(SLATE[0], SLATE[1], SLATE[2]);
  doc.rect(x + padL, y + 7, 9, 6, 'F');
  doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.setFontSize(7.3);
  doc.text('Baseline Scenario (t)', x + padL + 13, y + 12);
  doc.setFillColor(EMERALD[0], EMERALD[1], EMERALD[2]);
  doc.rect(x + padL + 112, y + 7, 9, 6, 'F');
  doc.text('Optimized Simulation (t)', x + padL + 125, y + 12);
}

function drawQaFunnel(doc: jsPDF, x: number, y: number, w: number, h: number) {
  const levels = [
    { label: '1. TypeScript Static Type Checking (tsc --noEmit) — 0 Errors', width: w - 40, fill: [239, 246, 255] as const },
    { label: '2. Vite Production Bundling & Asset Verification — Passed', width: w - 82, fill: [224, 242, 254] as const },
    { label: '3. Dependency Audit (xlsx Removed -> exceljs) — 0 High/Crit', width: w - 124, fill: [254, 243, 199] as const },
    { label: '4. Live Express API Integration Suite (13 Routes) — 100% Pass', width: w - 166, fill: [240, 253, 244] as const },
    { label: '5. RBAC Auth Guard & Key Isolation Verified', width: w - 208, fill: [220, 252, 231] as const },
  ];
  levels.forEach((lv, i) => {
    const lx = x + (w - lv.width) / 2;
    drawBox(doc, lx, y + 16 + i * 28, lv.width, 22, lv.label, undefined, lv.fill, NAVY);
  });
}

function drawOperatorWorkflow(doc: jsPDF, x: number, y: number, w: number, h: number) {
  const row1 = [
    { t: 'Step 1: Sign In', s: 'Claim / Login\nSession Token' },
    { t: 'Step 2: Select Mode', s: 'DEMO or REAL\nData Governance' },
    { t: 'Step 3: Monitor KPIs', s: 'Executive Dashboard\n& Heatmaps' },
    { t: 'Step 4: Predict', s: 'Reserve & Shortfall\nML Inference' },
  ];
  const row2 = [
    { t: 'Step 8: Export PDF', s: 'Reports Center\n& Audit Trail' },
    { t: 'Step 7: Optimize', s: 'Approve Recs &\nSimulate Recovery' },
    { t: 'Step 6: Maintain', s: 'Log Equipment\nStatus & Alerts' },
    { t: 'Step 5: Diagnose', s: 'SHAP Root Cause\n& 3D Geology' },
  ];
  const bw = (w - 50) / 4;
  row1.forEach((s, i) => {
    const bx = x + 10 + i * (bw + 10);
    drawBox(doc, bx, y + 20, bw, 44, s.t, s.s, [239, 246, 255], BLUE);
    if (i < 3) drawArrow(doc, bx + bw, y + 42, bx + bw + 10, y + 42);
  });
  drawArrow(doc, x + 10 + 3 * (bw + 10) + bw / 2, y + 64, x + 10 + 3 * (bw + 10) + bw / 2, y + 92);
  row2.forEach((s, i) => {
    const bx = x + 10 + i * (bw + 10);
    drawBox(doc, bx, y + 92, bw, 44, s.t, s.s, [240, 253, 244], EMERALD);
    if (i > 0) drawArrow(doc, bx, y + 114, bx - 10, y + 114);
  });
}
