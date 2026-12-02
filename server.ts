import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import ExcelJS from 'exceljs';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { platformStore } from './server/store.ts';
import {
  computeProductionForecast,
  computeReserveEstimation,
  computeRootCauseAnalysis,
  computeSimulation,
  generateDynamicRecommendations,
} from './server/mlEngine.ts';
import { queryMiningAssistant } from './server/geminiAssistant.ts';
import type {
  AuthUser,
  Borehole,
  DashboardSummary,
  DatasetDomain,
  EquipmentCategory,
  EquipmentUnit,
  GeneratedReport,
  MonthlyProductionRecord,
  UploadedDataset,
  UserRole,
} from './src/types/mining.ts';

dotenv.config();

const PORT = 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface SessionRecord {
  user: AuthUser;
  expiresAt: number;
}

const activeSessions = new Map<string, SessionRecord>();

function signToken(payload: string): string {
  const hmac = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return `${payload}.${hmac}`;
}

function getSessionFromReq(req: Request): AuthUser | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const session = activeSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    activeSessions.delete(token);
    return null;
  }
  return session.user;
}

function requireAuthorized(allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = getSessionFromReq(req);
    if (!user) {
      res.status(401).json({
        error: 'Authentication required. Please sign in or claim your operator session from the Account panel.',
      });
      return;
    }
    if (!allowedRoles.includes(user.role)) {
      res.status(403).json({
        error: `Role ${user.role} is not authorized for this operation.`,
      });
      return;
    }
    (req as Request & { authUser?: AuthUser }).authUser = user;
    next();
  };
}

// Validation schemas
const reservePredictSchema = z.object({
  mineId: z.string().min(1),
  boreholeId: z.string().min(1),
  drillingDepthM: z.number().min(10).max(2000),
  oreThicknessM: z.number().min(0.5).max(300),
  mnGradePct: z.number().min(5).max(70),
  formation: z.string().min(1),
  areaHa: z.number().min(0.5).max(5000),
  rockDensity: z.number().min(1.5).max(6.0),
  recoveryFactor: z.number().min(0.3).max(0.99),
});

const forecastSchema = z.object({
  mineId: z.string().min(1),
  horizon: z.enum(['daily', 'weekly', 'monthly']),
  model: z.enum(['Random Forest', 'XGBoost', 'SARIMA', 'Linear Regression']),
  historicalProductionTonnes: z.number().min(0),
  monthlyTargetTonnes: z.number().min(100),
  dailyProductionTonnes: z.number().min(0),
  rainfallMm: z.number().min(0).max(1000),
  soilMoisturePct: z.number().min(0).max(100),
  blastingDelayHrs: z.number().min(0).max(100),
  excavatorAvailabilityPct: z.number().min(0).max(100),
  dumperAvailabilityPct: z.number().min(0).max(100),
  crusherUptimePct: z.number().min(0).max(100),
  equipmentDowntimeHrs: z.number().min(0).max(720),
  workforceAvailabilityPct: z.number().min(0).max(100),
  oreGradePct: z.number().min(5).max(70),
});

const simulationSchema = z.object({
  name: z.string().optional(),
  mineId: z.string().min(1),
  rainfallMm: z.number().min(0).max(500),
  equipmentAvailabilityPct: z.number().min(20).max(100),
  numDumpers: z.number().int().min(1).max(40),
  excavatorAvailabilityPct: z.number().min(20).max(100),
  blastingDelayHrs: z.number().min(0).max(40),
  crusherUptimePct: z.number().min(20).max(100),
  equipmentDowntimeHrs: z.number().min(0).max(300),
  workforceAvailabilityPct: z.number().min(30).max(100),
});

const maintenanceSchema = z.object({
  equipmentId: z.string().min(1),
  status: z.enum(['Active', 'Standby', 'Maintenance', 'Breakdown']),
  type: z.enum(['Preventive', 'Corrective', 'Inspection']),
  summary: z.string().min(3).max(400),
  technician: z.string().min(2).max(80),
  downtimeHrs: z.number().min(0).max(500),
});

const recommendationPatchSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'MODIFIED']),
  solution: z.string().min(5).optional(),
  actualOutcomeTonnes: z.number().min(0).optional(),
  outcomeNotes: z.string().max(500).optional(),
});

const uploadDatasetSchema = z.object({
  name: z.string().min(1).max(160),
  domain: z.enum(['geological', 'borehole', 'production', 'equipment', 'weather']),
  columns: z.array(z.string()).min(1),
  columnMapping: z.record(z.string(), z.string()),
  rows: z.array(z.record(z.string(), z.union([z.string(), z.number(), z.null()]))).min(1).max(5000),
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // Basic security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // 1. Health check
  app.get('/health', (_req, res) => {
    const state = platformStore.getState();
    res.json({
      status: 'healthy',
      service: 'MOIL AI Mining Intelligence API',
      dataMode: state.dataMode,
      minesLoaded: state.mines.length,
      timestamp: new Date().toISOString(),
    });
  });

  // 2. Authentication routes (inline first-run admin claim + role-aware login)
  app.get('/api/auth/status', (req, res) => {
    const state = platformStore.getState();
    const envPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const hasClaimedAdmin = Boolean(state.adminUser);
    const currentUser = getSessionFromReq(req);
    res.json({
      authenticated: Boolean(currentUser),
      user: currentUser,
      adminSetupRequired: !envPasscodeConfigured && !hasClaimedAdmin,
      envPasscodeConfigured,
    });
  });

  app.post('/api/auth/claim-admin', async (req, res) => {
    try {
      const schema = z.object({
        name: z.string().min(2).max(80),
        email: z.string().email(),
        password: z.string().min(6).max(128),
        role: z.enum(['ADMIN', 'MINE_MANAGER', 'GEOLOGIST', 'OPERATOR']).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid setup details. Password must be at least 6 characters.' });
        return;
      }

      const state = platformStore.getState();
      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      if (envPasscode || state.adminUser) {
        res.status(409).json({ error: 'Admin account is already configured. Please sign in.' });
        return;
      }

      const passwordHash = await bcrypt.hash(parsed.data.password, 10);
      const role: UserRole = parsed.data.role ?? 'ADMIN';
      state.adminUser = {
        id: 'usr-admin-1',
        name: parsed.data.name,
        email: parsed.data.email,
        role,
        passwordHash,
      };
      platformStore.persist();

      const user: AuthUser = {
        id: state.adminUser.id,
        name: state.adminUser.name,
        email: state.adminUser.email,
        role: state.adminUser.role,
      };
      const rawToken = signToken(`${user.id}:${crypto.randomUUID()}`);
      activeSessions.set(rawToken, {
        user,
        expiresAt: Date.now() + 1000 * 60 * 60 * 12,
      });

      platformStore.addAuditLog(user.name, user.role, 'ADMIN_CLAIMED', 'Authentication', `Initial operator session claimed (${user.email})`);
      res.status(201).json({ token: rawToken, user });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const schema = z.object({
        password: z.string().min(1),
        role: z.enum(['ADMIN', 'MINE_MANAGER', 'GEOLOGIST', 'OPERATOR']).optional(),
        name: z.string().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Password is required.' });
        return;
      }

      const state = platformStore.getState();
      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      let valid = false;
      if (envPasscode && parsed.data.password === envPasscode) {
        valid = true;
      } else if (state.adminUser) {
        valid = await bcrypt.compare(parsed.data.password, state.adminUser.passwordHash);
      }

      if (!valid) {
        res.status(401).json({ error: 'Invalid credentials.' });
        return;
      }

      const role: UserRole = parsed.data.role ?? state.adminUser?.role ?? 'ADMIN';
      const user: AuthUser = {
        id: state.adminUser?.id ?? 'usr-env-admin',
        name: parsed.data.name?.trim() || state.adminUser?.name || 'MOIL Operations Admin',
        email: state.adminUser?.email ?? 'operations@moil-analytics.local',
        role,
      };
      const rawToken = signToken(`${user.id}:${crypto.randomUUID()}`);
      activeSessions.set(rawToken, {
        user,
        expiresAt: Date.now() + 1000 * 60 * 60 * 12,
      });

      platformStore.addAuditLog(user.name, user.role, 'USER_LOGIN', 'Authentication', `Signed in as ${user.role}`);
      res.json({ token: rawToken, user });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      activeSessions.delete(authHeader.slice(7).trim());
    }
    res.json({ ok: true });
  });

  // 3. Data Mode switching (DEMO vs REAL)
  app.post('/api/mode', (req, res) => {
    const schema = z.object({ mode: z.enum(['DEMO', 'REAL']) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid mode. Must be DEMO or REAL.' });
      return;
    }
    const state = platformStore.getState();
    state.dataMode = parsed.data.mode;
    platformStore.persist();
    const user = getSessionFromReq(req);
    platformStore.addAuditLog(
      user?.name ?? 'System User',
      user?.role ?? 'OPERATOR',
      'DATA_MODE_SWITCH',
      'Data Governance',
      `Switched active workspace mode to ${state.dataMode}`
    );
    res.json({ dataMode: state.dataMode });
  });

  // 4. Mines & Exploration
  app.get('/api/mines', (_req, res) => {
    const state = platformStore.getState();
    res.json({
      dataMode: state.dataMode,
      mines: state.mines,
    });
  });

  app.get('/api/exploration', (req, res) => {
    const mineId = typeof req.query.mineId === 'string' ? req.query.mineId : 'all';
    const state = platformStore.getState();
    const zones =
      mineId === 'all'
        ? state.explorationZones
        : state.explorationZones.filter((z) => z.mineId === mineId);
    const activeBoreholes = platformStore.getActiveBoreholes();
    const boreholes =
      mineId === 'all' ? activeBoreholes : activeBoreholes.filter((b) => b.mineId === mineId);

    res.json({
      dataMode: state.dataMode,
      mines: state.mines,
      zones,
      boreholes,
      disclaimer:
        'Satellite surface indicators (NDVI, NDWI, BSI, LST) and model-based perspectivity indices are indirect surface proxies and do NOT constitute direct proof of underground manganese mineralization.',
    });
  });

  // 5. Dashboard Summary (with interactive query filtering)
  app.get('/api/dashboard/summary', (req, res) => {
    const mineFilter = typeof req.query.mineId === 'string' ? req.query.mineId : 'all';
    const prodType = typeof req.query.productionType === 'string' ? req.query.productionType : 'all';
    const resourceCat = typeof req.query.resourceCategory === 'string' ? req.query.resourceCategory : 'all';
    const equipCat = typeof req.query.equipmentCategory === 'string' ? req.query.equipmentCategory : 'all';
    const dateRange = typeof req.query.dateRange === 'string' ? req.query.dateRange : '12M';

    const state = platformStore.getState();
    let mines = [...state.mines];
    if (mineFilter !== 'all') {
      mines = mines.filter((m) => m.id === mineFilter);
    }
    if (prodType !== 'all') {
      mines = mines.filter((m) => m.type === prodType);
    }

    const activeMineIds = new Set(mines.map((m) => m.id));
    const allProd = platformStore.getActiveProduction().filter((p) => activeMineIds.has(p.mineId));
    const monthLimit = dateRange === '3M' ? 3 : dateRange === '6M' ? 6 : 12;
    const distinctMonths = Array.from(new Set(allProd.map((p) => p.month))).sort();
    const allowedMonths = new Set(distinctMonths.slice(-monthLimit));
    const monthlyTrends = allProd.filter((p) => allowedMonths.has(p.month));

    let equip = platformStore.getActiveEquipment().filter((e) => activeMineIds.has(e.mineId));
    if (equipCat !== 'all') {
      equip = equip.filter((e) => e.category === equipCat);
    }

    const totalCertifiedReservesMt = Number(
      mines.reduce((s, m) => s + m.certifiedReserveMt, 0).toFixed(2)
    );
    const totalAiResourcesMt = Number(
      mines.reduce((s, m) => s + m.aiEstimatedResourceMt, 0).toFixed(2)
    );
    const totalEstimatedResourcesMt =
      resourceCat === 'Certified'
        ? totalCertifiedReservesMt
        : resourceCat === 'AI-Inferred'
        ? Number((totalAiResourcesMt - totalCertifiedReservesMt).toFixed(2))
        : totalAiResourcesMt;

    const totalMonthlyTargetTonnes = mines.reduce((s, m) => s + m.monthlyTargetTonnes, 0);
    const totalActualProductionTonnes = mines.reduce((s, m) => s + m.actualProductionTonnes, 0);
    const totalPredictedProductionTonnes = mines.reduce((s, m) => s + m.predictedProductionTonnes, 0);
    const achievementPct =
      totalMonthlyTargetTonnes > 0
        ? Number(((totalActualProductionTonnes / totalMonthlyTargetTonnes) * 100).toFixed(1))
        : 0;
    const totalShortfallTonnes = Math.max(0, totalMonthlyTargetTonnes - totalActualProductionTonnes);

    const avgEquipmentAvailabilityPct =
      equip.length > 0
        ? Number((equip.reduce((s, e) => s + e.availabilityPct, 0) / equip.length).toFixed(1))
        : mines.length > 0
        ? Number((mines.reduce((s, m) => s + m.equipmentAvailabilityPct, 0) / mines.length).toFixed(1))
        : 0;

    const avgExplorationPotential =
      mines.length > 0
        ? Math.round(mines.reduce((s, m) => s + m.explorationPotentialScore, 0) / mines.length)
        : 0;

    const activeAlerts = state.alerts.filter(
      (a) => a.status !== 'Resolved' && (mineFilter === 'all' || activeMineIds.has(a.mineId))
    );
    const criticalAlertsCount = activeAlerts.filter((a) => a.priority === 'Critical').length;

    const categories: EquipmentCategory[] = ['Excavator', 'Dumper', 'Drill', 'Crusher', 'Loader', 'Hoist'];
    const equipmentByCategory = categories
      .map((cat) => {
        const subset = equip.filter((e) => e.category === cat);
        if (subset.length === 0) return null;
        return {
          category: cat,
          count: subset.length,
          avgAvailability: Number((subset.reduce((s, e) => s + e.availabilityPct, 0) / subset.length).toFixed(1)),
          avgUtilization: Number((subset.reduce((s, e) => s + e.utilizationPct, 0) / subset.length).toFixed(1)),
          totalDowntimeHrs: subset.reduce((s, e) => s + e.downtimeHrs, 0),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const shortfallHeatmap = mines.map((m) => {
      const mRecs = monthlyTrends.filter((p) => p.mineId === m.id).slice(-6);
      return {
        mineId: m.id,
        mineName: m.name.replace(' Mine', ''),
        months: mRecs.map((r) => {
          const shortfall = Math.max(0, r.targetTonnes - r.actualTonnes);
          const riskScore = Math.min(100, Math.round((shortfall / Math.max(1, r.targetTonnes)) * 500));
          return {
            month: r.month.slice(5),
            riskScore,
            shortfallTonnes: shortfall,
          };
        }),
      };
    });

    const summary: DashboardSummary = {
      dataMode: state.dataMode,
      totalEstimatedResourcesMt,
      totalCertifiedReservesMt,
      totalMonthlyTargetTonnes,
      totalActualProductionTonnes,
      totalPredictedProductionTonnes,
      achievementPct,
      totalShortfallTonnes,
      avgEquipmentAvailabilityPct,
      avgExplorationPotential,
      activeAlertsCount: activeAlerts.length,
      criticalAlertsCount,
      mines,
      monthlyTrends,
      topRecommendations: state.recommendations.filter(
        (r) => mineFilter === 'all' || activeMineIds.has(r.mineId)
      ),
      activeAlerts,
      equipmentByCategory,
      shortfallHeatmap,
    };

    res.json(summary);
  });

  // 6. AI Reserve Estimation
  app.post('/api/reserve/predict', (req, res) => {
    const parsed = reservePredictSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid reserve estimation parameters', details: parsed.error.flatten() });
      return;
    }
    const state = platformStore.getState();
    const mine = state.mines.find((m) => m.id === parsed.data.mineId);
    if (!mine) {
      res.status(404).json({ error: 'Mine not found' });
      return;
    }
    if (state.dataMode === 'REAL' && state.datasets.some((d) => d.domain === 'borehole' && d.status === 'Invalid')) {
      res.status(400).json({
        error: 'Uploaded borehole dataset contains validation errors. Clean or resolve dataset issues before running Real Data Mode estimation.',
      });
      return;
    }
    const boreholes = platformStore.getActiveBoreholes();
    const result = computeReserveEstimation(parsed.data, mine, boreholes, state.dataMode);
    const user = getSessionFromReq(req);
    platformStore.addAuditLog(
      user?.name ?? 'Geologist Session',
      user?.role ?? 'GEOLOGIST',
      'RESERVE_ESTIMATION',
      'AI Reserve Estimation',
      `Estimated ${result.aiEstimatedResourceTonnes.toLocaleString()} t (${result.avgMnGradePct}% Mn) for ${mine.name} (${parsed.data.boreholeId})`
    );
    res.json(result);
  });

  // 7. Production Forecasting & Shortfall Analysis
  app.post('/api/production/forecast', (req, res) => {
    const parsed = forecastSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid forecast inputs', details: parsed.error.flatten() });
      return;
    }
    const state = platformStore.getState();
    const mine = state.mines.find((m) => m.id === parsed.data.mineId);
    if (!mine) {
      res.status(404).json({ error: 'Mine not found' });
      return;
    }
    if (state.dataMode === 'REAL' && state.datasets.some((d) => d.domain === 'production' && d.status === 'Invalid')) {
      res.status(400).json({
        error: 'Active production dataset is marked Invalid. Please clean or fix validation errors in Data Management.',
      });
      return;
    }
    const history = platformStore.getActiveProduction();
    const result = computeProductionForecast(parsed.data, mine, history, state.dataMode);
    const user = getSessionFromReq(req);
    platformStore.addAuditLog(
      user?.name ?? 'Forecast Analyst',
      user?.role ?? 'MINE_MANAGER',
      'PRODUCTION_FORECAST',
      'Shortfall Prediction',
      `Ran ${parsed.data.model} (${parsed.data.horizon}) for ${mine.name}: predicted ${result.predictedProductionTonnes.toLocaleString()} t`
    );
    res.json(result);
  });

  app.post('/api/shortfall/analyze', (req, res) => {
    const mineId = typeof req.body?.mineId === 'string' ? req.body.mineId : 'all';
    const state = platformStore.getState();
    const mines = mineId === 'all' ? state.mines : state.mines.filter((m) => m.id === mineId);
    const analysis = mines.map((m) => {
      const shortfall = Math.max(0, m.monthlyTargetTonnes - m.predictedProductionTonnes);
      const pct = Number(((shortfall / Math.max(1, m.monthlyTargetTonnes)) * 100).toFixed(1));
      return {
        mineId: m.id,
        mineName: m.name,
        targetTonnes: m.monthlyTargetTonnes,
        actualTonnes: m.actualProductionTonnes,
        predictedTonnes: m.predictedProductionTonnes,
        expectedShortfallTonnes: shortfall,
        shortfallPct: pct,
        riskLevel: pct > 12 ? 'Critical' : pct > 7 ? 'High' : pct > 3 ? 'Moderate' : 'Low',
      };
    });
    res.json({ dataMode: state.dataMode, analysis });
  });

  // 8. Explainable Root Cause Analysis
  app.post('/api/root-cause/analyze', (req, res) => {
    const mineId = typeof req.body?.mineId === 'string' ? req.body.mineId : 'dongri-buzurg';
    const state = platformStore.getState();
    const mine = state.mines.find((m) => m.id === mineId) ?? state.mines[0];
    const equipment = platformStore.getActiveEquipment();
    const prod = platformStore.getActiveProduction().filter((p) => p.mineId === mine.id);
    const latest = prod[prod.length - 1];
    const result = computeRootCauseAnalysis(mine, equipment, latest);
    res.json(result);
  });

  // 9. Equipment Intelligence & Maintenance
  app.get('/api/equipment', (req, res) => {
    const mineId = typeof req.query.mineId === 'string' ? req.query.mineId : 'all';
    const category = typeof req.query.category === 'string' ? req.query.category : 'all';
    const state = platformStore.getState();
    let list = platformStore.getActiveEquipment();
    if (mineId !== 'all') list = list.filter((e) => e.mineId === mineId);
    if (category !== 'all') list = list.filter((e) => e.category === category);
    res.json({ dataMode: state.dataMode, equipment: list });
  });

  app.post(
    '/api/equipment/maintenance',
    requireAuthorized(['ADMIN', 'MINE_MANAGER', 'OPERATOR']),
    (req, res) => {
      const parsed = maintenanceSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid maintenance payload', details: parsed.error.flatten() });
        return;
      }
      const state = platformStore.getState();
      const targetList =
        state.dataMode === 'REAL' && state.realDatasetsPayload.equipment.length > 0
          ? state.realDatasetsPayload.equipment
          : state.equipment;
      const unit = targetList.find((e) => e.id === parsed.data.equipmentId);
      if (!unit) {
        res.status(404).json({ error: 'Equipment unit not found' });
        return;
      }

      unit.status = parsed.data.status;
      unit.downtimeHrs = Math.max(0, unit.downtimeHrs + parsed.data.downtimeHrs);
      unit.lastMaintenanceDate = new Date().toISOString().slice(0, 10);
      if (parsed.data.status === 'Active' && parsed.data.type === 'Preventive') {
        unit.hoursSinceService = 0;
        unit.nextServiceDueHrs = 500;
        unit.healthScore = Math.min(96, unit.healthScore + 18);
        unit.breakdownRiskPct = Math.max(6, unit.breakdownRiskPct - 24);
        unit.availabilityPct = Math.min(95, Number((unit.availabilityPct + 4.5).toFixed(1)));
      } else if (parsed.data.status === 'Breakdown') {
        unit.healthScore = Math.max(25, unit.healthScore - 20);
        unit.breakdownRiskPct = Math.min(95, unit.breakdownRiskPct + 25);
      }

      unit.maintenanceHistory.unshift({
        id: `m-${crypto.randomUUID().slice(0, 6)}`,
        date: unit.lastMaintenanceDate,
        type: parsed.data.type,
        summary: parsed.data.summary,
        technician: parsed.data.technician,
        downtimeHrs: parsed.data.downtimeHrs,
      });

      platformStore.persist();
      const user = (req as Request & { authUser?: AuthUser }).authUser!;
      platformStore.addAuditLog(
        user.name,
        user.role,
        'EQUIPMENT_MAINTENANCE_UPDATE',
        'Equipment Intelligence',
        `Updated ${unit.id} status to ${unit.status} (${parsed.data.type}: ${parsed.data.summary})`
      );

      res.json({ unit });
    }
  );

  // 10. AI Recommendation Engine
  app.get('/api/recommendations', (req, res) => {
    const mineId = typeof req.query.mineId === 'string' ? req.query.mineId : 'all';
    const state = platformStore.getState();
    const list =
      mineId === 'all'
        ? state.recommendations
        : state.recommendations.filter((r) => r.mineId === mineId);
    res.json({ recommendations: list });
  });

  app.post('/api/recommendations/generate', (req, res) => {
    const state = platformStore.getState();
    const equip = platformStore.getActiveEquipment();
    const generated = generateDynamicRecommendations(state.mines, equip);

    const existingIds = new Set(state.recommendations.map((r) => r.id));
    let addedCount = 0;
    generated.forEach((rec) => {
      if (!existingIds.has(rec.id)) {
        state.recommendations.unshift(rec);
        addedCount++;
      }
    });
    platformStore.persist();

    const user = getSessionFromReq(req);
    platformStore.addAuditLog(
      user?.name ?? 'Optimization Engine',
      user?.role ?? 'MINE_MANAGER',
      'RECOMMENDATIONS_GENERATED',
      'Optimization Engine',
      `Evaluated cross-module constraints; added ${addedCount} new optimization recommendation(s).`
    );

    res.json({ addedCount, recommendations: state.recommendations });
  });

  app.patch('/api/recommendations/:id', (req, res) => {
    const parsed = recommendationPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid recommendation update', details: parsed.error.flatten() });
      return;
    }
    const state = platformStore.getState();
    const rec = state.recommendations.find((r) => r.id === req.params.id);
    if (!rec) {
      res.status(404).json({ error: 'Recommendation not found' });
      return;
    }

    rec.status = parsed.data.status;
    if (parsed.data.solution) rec.solution = parsed.data.solution;
    if (typeof parsed.data.actualOutcomeTonnes === 'number') {
      rec.actualOutcomeTonnes = parsed.data.actualOutcomeTonnes;
    }
    if (parsed.data.outcomeNotes !== undefined) {
      rec.outcomeNotes = parsed.data.outcomeNotes;
    }
    rec.updatedAt = new Date().toISOString();
    platformStore.persist();

    const user = getSessionFromReq(req);
    platformStore.addAuditLog(
      user?.name ?? 'Operations Lead',
      user?.role ?? 'MINE_MANAGER',
      `RECOMMENDATION_${rec.status}`,
      'Optimization Engine',
      `Updated ${rec.id} (${rec.mineName}) to ${rec.status}`
    );

    res.json({ recommendation: rec });
  });

  // 11. What-If Simulation Engine
  app.get('/api/simulations', (_req, res) => {
    res.json({ simulations: platformStore.getState().simulations });
  });

  app.post('/api/simulation/run', (req, res) => {
    const parsed = simulationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid simulation parameters', details: parsed.error.flatten() });
      return;
    }
    const state = platformStore.getState();
    const mine = state.mines.find((m) => m.id === parsed.data.mineId);
    if (!mine) {
      res.status(404).json({ error: 'Mine not found' });
      return;
    }
    const result = computeSimulation(parsed.data, mine);
    res.json(result);
  });

  app.post('/api/simulations/save', (req, res) => {
    const sim = req.body as ReturnType<typeof computeSimulation>;
    if (!sim || !sim.id || !sim.mineId) {
      res.status(400).json({ error: 'Invalid simulation payload to save' });
      return;
    }
    const state = platformStore.getState();
    state.simulations.unshift(sim);
    if (state.simulations.length > 30) {
      state.simulations = state.simulations.slice(0, 30);
    }
    platformStore.persist();
    const user = getSessionFromReq(req);
    platformStore.addAuditLog(
      user?.name ?? 'Planner',
      user?.role ?? 'MINE_MANAGER',
      'SIMULATION_SAVED',
      'What-If Simulation',
      `Saved scenario "${sim.name}" (${sim.mineName}): ${sim.simulatedProductionTonnes.toLocaleString()} t`
    );
    res.status(201).json({ simulations: state.simulations });
  });

  // 12. Alerts & Notification Center
  app.get('/api/alerts', (req, res) => {
    const mineId = typeof req.query.mineId === 'string' ? req.query.mineId : 'all';
    const state = platformStore.getState();
    const alerts =
      mineId === 'all' ? state.alerts : state.alerts.filter((a) => a.mineId === mineId);
    res.json({
      alerts,
      notificationConfig: state.notificationConfig,
      unreadCount: state.alerts.filter((a) => a.unread).length,
    });
  });

  app.patch('/api/alerts/:id', (req, res) => {
    const schema = z.object({
      action: z.enum(['acknowledge', 'resolve', 'markRead']),
      actor: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid alert action' });
      return;
    }
    const state = platformStore.getState();
    const alert = state.alerts.find((a) => a.id === req.params.id);
    if (!alert) {
      res.status(404).json({ error: 'Alert not found' });
      return;
    }

    const user = getSessionFromReq(req);
    const actor = parsed.data.actor || user?.name || 'Operations Shift Lead';

    if (parsed.data.action === 'acknowledge') {
      alert.status = 'Acknowledged';
      alert.acknowledgedBy = actor;
      alert.unread = false;
    } else if (parsed.data.action === 'resolve') {
      alert.status = 'Resolved';
      alert.resolvedAt = new Date().toISOString();
      alert.unread = false;
    } else {
      alert.unread = false;
    }
    platformStore.persist();
    platformStore.addAuditLog(
      actor,
      user?.role ?? 'OPERATOR',
      `ALERT_${parsed.data.action.toUpperCase()}`,
      'Alert Center',
      `${alert.title} (${alert.mineName})`
    );
    res.json({ alert });
  });

  app.post('/api/alerts/config', (req, res) => {
    const schema = z.object({
      emailEnabled: z.boolean(),
      emailRecipients: z.string(),
      whatsappEnabled: z.boolean(),
      whatsappNumber: z.string(),
      minPriority: z.enum(['Critical', 'High', 'Medium', 'Low']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid notification configuration' });
      return;
    }
    const state = platformStore.getState();
    state.notificationConfig = {
      ...state.notificationConfig,
      ...parsed.data,
    };
    platformStore.persist();
    res.json({ notificationConfig: state.notificationConfig });
  });

  // 13. Data Management & Validation
  app.get('/api/data/datasets', (_req, res) => {
    const state = platformStore.getState();
    res.json({ dataMode: state.dataMode, datasets: state.datasets });
  });

  app.post('/api/data/upload', (req, res) => {
    const parsed = uploadDatasetSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid dataset upload payload', details: parsed.error.flatten() });
      return;
    }

    const { name, domain, columns, columnMapping, rows } = parsed.data;
    const requiredFieldsByDomain: Record<DatasetDomain, string[]> = {
      borehole: ['mineId', 'code', 'mnGradePct', 'oreThicknessM'],
      production: ['mineId', 'month', 'targetTonnes', 'actualTonnes'],
      equipment: ['id', 'name', 'category', 'mineId', 'availabilityPct'],
      geological: ['mineId', 'formation', 'mnGradePct'],
      weather: ['mineId', 'rainfallMm', 'soilMoisturePct'],
    };

    const required = requiredFieldsByDomain[domain];
    const mappedTargets = Object.values(columnMapping);
    const missingRequiredFields = required.filter((reqField) => !mappedTargets.includes(reqField));

    let missingValueCount = 0;
    const seenKeys = new Set<string>();
    let duplicateRowCount = 0;

    rows.forEach((row) => {
      let rowHasMissing = false;
      Object.keys(columnMapping).forEach((srcCol) => {
        const val = row[srcCol];
        if (val === null || val === undefined || String(val).trim() === '') {
          missingValueCount++;
          rowHasMissing = true;
        }
      });
      const sig = JSON.stringify(row);
      if (seenKeys.has(sig)) {
        duplicateRowCount++;
      } else {
        seenKeys.add(sig);
      }
      void rowHasMissing;
    });

    const validationErrors: string[] = [];
    if (missingRequiredFields.length > 0) {
      validationErrors.push(`Missing required mapped columns: ${missingRequiredFields.join(', ')}`);
    }
    if (missingValueCount > 0) {
      validationErrors.push(`Detected ${missingValueCount} empty/null cell(s) across mapped columns.`);
    }
    if (duplicateRowCount > 0) {
      validationErrors.push(`Detected ${duplicateRowCount} duplicate record(s).`);
    }

    const qualityPenalty =
      missingRequiredFields.length * 25 +
      Math.min(30, missingValueCount * 2) +
      Math.min(20, duplicateRowCount * 3);
    const qualityScore = Math.max(15, 100 - qualityPenalty);
    const status: UploadedDataset['status'] =
      missingRequiredFields.length > 0 ? 'Invalid' : validationErrors.length > 0 ? 'Warning' : 'Valid';

    const user = getSessionFromReq(req);
    const dataset: UploadedDataset = {
      id: `ds-${crypto.randomUUID().slice(0, 8)}`,
      name,
      domain,
      uploadedBy: user?.name ?? 'Data Engineer',
      uploadedAt: new Date().toISOString(),
      rowCount: rows.length,
      columns,
      columnMapping,
      missingValueCount,
      duplicateRowCount,
      qualityScore,
      validationErrors,
      status,
      cleaned: false,
      previewRows: rows.slice(0, 25),
    };

    const state = platformStore.getState();
    state.datasets.unshift(dataset);

    // Populate Real Data Mode payload if status is Valid or Warning
    if (status !== 'Invalid') {
      const reverseMap: Record<string, string> = {};
      Object.entries(columnMapping).forEach(([src, target]) => {
        if (target) reverseMap[target] = src;
      });
      const readField = (row: Record<string, string | number | null>, field: string) =>
        row[reverseMap[field] ?? field];

      if (domain === 'borehole') {
        const mapped: Borehole[] = rows.map((r, i) => ({
          id: `real-bh-${i + 1}`,
          mineId: String(readField(r, 'mineId') || 'balaghat').toLowerCase(),
          code: String(readField(r, 'code') || `BH-${i + 1}`),
          lat: Number(readField(r, 'lat')) || 21.81,
          lng: Number(readField(r, 'lng')) || 80.18,
          elevationM: Number(readField(r, 'elevationM')) || 305,
          totalDepthM: Number(readField(r, 'totalDepthM')) || 250,
          oreInterceptFromM: Number(readField(r, 'oreInterceptFromM')) || 120,
          oreInterceptToM: Number(readField(r, 'oreInterceptToM')) || 135,
          oreThicknessM: Number(readField(r, 'oreThicknessM')) || 14,
          mnGradePct: Number(readField(r, 'mnGradePct')) || 40,
          feGradePct: Number(readField(r, 'feGradePct')) || 6,
          pGradePct: Number(readField(r, 'pGradePct')) || 0.1,
          formation: String(readField(r, 'formation') || 'Mansar Gondite'),
          rockDensity: Number(readField(r, 'rockDensity')) || 3.35,
          recoveryFactor: Number(readField(r, 'recoveryFactor')) || 0.86,
          drilledDate: String(readField(r, 'drilledDate') || '2026-11-01'),
          verified: true,
        }));
        state.realDatasetsPayload.boreholes = mapped;
      } else if (domain === 'production') {
        const mapped: MonthlyProductionRecord[] = rows.map((r) => {
          const target = Number(readField(r, 'targetTonnes')) || 20000;
          const actual = Number(readField(r, 'actualTonnes')) || 18000;
          const pct = ((target - actual) / Math.max(1, target)) * 100;
          return {
            month: String(readField(r, 'month') || '2026-12'),
            mineId: String(readField(r, 'mineId') || 'balaghat').toLowerCase(),
            targetTonnes: target,
            actualTonnes: actual,
            predictedTonnes: Number(readField(r, 'predictedTonnes')) || actual,
            rainfallMm: Number(readField(r, 'rainfallMm')) || 65,
            equipmentAvailabilityPct: Number(readField(r, 'equipmentAvailabilityPct')) || 85,
            crusherUptimePct: Number(readField(r, 'crusherUptimePct')) || 90,
            blastingDelayHrs: Number(readField(r, 'blastingDelayHrs')) || 3,
            workforceAvailabilityPct: Number(readField(r, 'workforceAvailabilityPct')) || 91,
            avgGradePct: Number(readField(r, 'avgGradePct')) || 41,
            shortfallRisk: pct > 12 ? 'Critical' : pct > 7 ? 'High' : pct > 3 ? 'Moderate' : 'Low',
          };
        });
        state.realDatasetsPayload.production = mapped;
      } else if (domain === 'equipment') {
        const mapped: EquipmentUnit[] = rows.map((r, i) => ({
          id: String(readField(r, 'id') || `REAL-EQ-${i + 1}`),
          name: String(readField(r, 'name') || `Unit ${i + 1}`),
          category: (String(readField(r, 'category') || 'Excavator') as EquipmentCategory),
          mineId: String(readField(r, 'mineId') || 'balaghat').toLowerCase(),
          mineName: String(readField(r, 'mineName') || 'Balaghat Mine'),
          status: 'Active',
          operatingHours: Number(readField(r, 'operatingHours')) || 3200,
          hoursSinceService: Number(readField(r, 'hoursSinceService')) || 150,
          fuelConsumptionLph: Number(readField(r, 'fuelConsumptionLph')) || 35,
          temperatureC: Number(readField(r, 'temperatureC')) || 82,
          availabilityPct: Number(readField(r, 'availabilityPct')) || 86,
          utilizationPct: Number(readField(r, 'utilizationPct')) || 80,
          downtimeHrs: Number(readField(r, 'downtimeHrs')) || 18,
          healthScore: 84,
          breakdownRiskPct: 16,
          nextServiceDueHrs: 350,
          lastMaintenanceDate: '2026-11-15',
          maintenanceHistory: [],
        }));
        state.realDatasetsPayload.equipment = mapped;
      }
    }

    platformStore.persist();
    platformStore.addAuditLog(
      dataset.uploadedBy,
      user?.role ?? 'OPERATOR',
      'DATASET_UPLOADED',
      'Data Management',
      `Uploaded ${dataset.name} (${dataset.domain}, ${dataset.rowCount} rows, score ${dataset.qualityScore}%)`
    );

    res.status(201).json({ dataset });
  });

  app.post('/api/data/datasets/:id/clean', (req, res) => {
    const state = platformStore.getState();
    const ds = state.datasets.find((d) => d.id === req.params.id);
    if (!ds) {
      res.status(404).json({ error: 'Dataset not found' });
      return;
    }
    const seen = new Set<string>();
    const cleanedRows: typeof ds.previewRows = [];
    ds.previewRows.forEach((row) => {
      const copy: Record<string, string | number | null> = {};
      Object.entries(row).forEach(([k, v]) => {
        copy[k] = v === null || v === undefined || String(v).trim() === '' ? '0' : v;
      });
      const sig = JSON.stringify(copy);
      if (!seen.has(sig)) {
        seen.add(sig);
        cleanedRows.push(copy);
      }
    });
    ds.previewRows = cleanedRows;
    ds.missingValueCount = 0;
    ds.duplicateRowCount = 0;
    ds.cleaned = true;
    ds.validationErrors = ds.validationErrors.filter((e) => !e.includes('empty/null') && !e.includes('duplicate'));
    if (ds.validationErrors.length === 0) {
      ds.status = 'Valid';
      ds.qualityScore = 98;
    }
    platformStore.persist();
    platformStore.addAuditLog('Data Steward', 'ADMIN', 'DATASET_CLEANED', 'Data Management', `Cleaned & deduplicated ${ds.name}`);
    res.json({ dataset: ds });
  });

  app.delete(
    '/api/data/datasets/:id',
    requireAuthorized(['ADMIN', 'MINE_MANAGER', 'GEOLOGIST']),
    (req, res) => {
      const state = platformStore.getState();
      const idx = state.datasets.findIndex((d) => d.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ error: 'Dataset not found' });
        return;
      }
      const [removed] = state.datasets.splice(idx, 1);
      platformStore.persist();
      const user = (req as Request & { authUser?: AuthUser }).authUser!;
      platformStore.addAuditLog(
        user.name,
        user.role,
        'DATASET_DELETED',
        'Data Management',
        `Deleted dataset ${removed.name} (${removed.domain})`
      );
      res.json({ ok: true });
    }
  );

  // 14. Reports
  app.get('/api/reports', (_req, res) => {
    res.json({ reports: platformStore.getState().reports });
  });

  app.post('/api/reports/generate', (req, res) => {
    const schema = z.object({
      type: z.enum([
        'Executive Summary',
        'Exploration Report',
        'Resource Estimation Report',
        'Production Forecasting Report',
        'Shortfall Analysis Report',
        'Root Cause Report',
        'Equipment Utilization Report',
        'Recommendation Report',
        'Simulation Report',
      ]),
      mineId: z.string().min(1),
      period: z.string().min(1),
      format: z.enum(['PDF', 'Excel', 'CSV']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid report request' });
      return;
    }

    const state = platformStore.getState();
    const selectedMine =
      parsed.data.mineId === 'all' ? null : state.mines.find((m) => m.id === parsed.data.mineId);
    const mineName = selectedMine ? selectedMine.name : 'All MOIL Mines';
    const targetMines = selectedMine ? [selectedMine] : state.mines;
    const equip = platformStore.getActiveEquipment().filter((e) => !selectedMine || e.mineId === selectedMine.id);

    let tableHeaders: string[] = [];
    let tableRows: Array<Array<string | number>> = [];
    let summaryMetrics: Array<{ label: string; value: string }> = [];

    if (parsed.data.type === 'Equipment Utilization Report') {
      tableHeaders = ['Unit ID', 'Name', 'Category', 'Mine', 'Status', 'Availability (%)', 'Utilization (%)', 'Downtime (hrs)', 'Health'];
      tableRows = equip.map((e) => [e.id, e.name, e.category, e.mineName, e.status, e.availabilityPct, e.utilizationPct, e.downtimeHrs, e.healthScore]);
      summaryMetrics = [
        { label: 'Total Fleet Units', value: String(equip.length) },
        { label: 'Total Downtime', value: `${equip.reduce((s, e) => s + e.downtimeHrs, 0)} hrs` },
      ];
    } else if (parsed.data.type === 'Recommendation Report') {
      const recs = state.recommendations.filter((r) => !selectedMine || r.mineId === selectedMine.id);
      tableHeaders = ['ID', 'Mine', 'Category', 'Priority', 'Status', 'Expected Impact (t)', 'Solution'];
      tableRows = recs.map((r) => [r.id, r.mineName, r.category, r.priority, r.status, r.expectedImpactTonnes, r.solution]);
      summaryMetrics = [
        { label: 'Recommendations', value: String(recs.length) },
        { label: 'Potential Recovery', value: `${recs.reduce((s, r) => s + r.expectedImpactTonnes, 0).toLocaleString()} t` },
      ];
    } else if (parsed.data.type === 'Exploration Report') {
      const zones = state.explorationZones.filter((z) => !selectedMine || z.mineId === selectedMine.id);
      tableHeaders = ['Zone', 'Area (ha)', 'Geological Unit', 'NDVI (Surface)', 'BSI (Surface)', 'Perspectivity Index', 'Priority'];
      tableRows = zones.map((z) => [z.name, z.areaHa, z.geologicalUnit, z.ndvi, z.bsi, z.perspectivityIndex, z.priorityTier]);
      summaryMetrics = [
        { label: 'Exploration Zones', value: String(zones.length) },
        { label: 'Total Area', value: `${zones.reduce((s, z) => s + z.areaHa, 0).toFixed(1)} ha` },
      ];
    } else {
      tableHeaders = ['Mine', 'Type', 'Certified Reserve (MT)', 'AI Resource (MT)', 'Target (t)', 'Actual (t)', 'Shortfall (t)', 'Grade (% Mn)'];
      tableRows = targetMines.map((m) => [
        m.name,
        m.type,
        m.certifiedReserveMt,
        m.aiEstimatedResourceMt,
        m.monthlyTargetTonnes,
        m.actualProductionTonnes,
        Math.max(0, m.monthlyTargetTonnes - m.actualProductionTonnes),
        m.avgMnGradePct,
      ]);
      const totTarget = targetMines.reduce((s, m) => s + m.monthlyTargetTonnes, 0);
      const totActual = targetMines.reduce((s, m) => s + m.actualProductionTonnes, 0);
      summaryMetrics = [
        { label: 'Target Production', value: `${totTarget.toLocaleString()} t` },
        { label: 'Actual Production', value: `${totActual.toLocaleString()} t` },
        { label: 'Achievement', value: `${((totActual / Math.max(1, totTarget)) * 100).toFixed(1)}%` },
      ];
    }

    const user = getSessionFromReq(req);
    const report: GeneratedReport = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      title: `MOIL ${parsed.data.type} — ${mineName} (${parsed.data.period})`,
      type: parsed.data.type,
      mineId: parsed.data.mineId,
      mineName,
      period: parsed.data.period,
      format: parsed.data.format,
      generatedAt: new Date().toISOString(),
      generatedBy: user?.name ?? 'Operations Analyst',
      dataMode: state.dataMode,
      modelInfo: 'MOIL Integrated Ensemble (XGBoost, Random Forest, SARIMA, Volumetric Kriging, SHAP)',
      dataSource:
        state.dataMode === 'DEMO'
          ? 'Demo Mode Synthetic Calibrated Dataset'
          : `Real Data Mode (${state.datasets.length} uploaded dataset(s))`,
      limitations:
        'AI-derived resource estimates and satellite surface indices are decision-support aids and do not replace statutory UNFC reserve audits or direct borehole assaying.',
      summaryMetrics,
      tableHeaders,
      tableRows,
    };

    state.reports.unshift(report);
    if (state.reports.length > 40) {
      state.reports = state.reports.slice(0, 40);
    }
    platformStore.persist();
    platformStore.addAuditLog(
      report.generatedBy,
      user?.role ?? 'OPERATOR',
      'REPORT_GENERATED',
      'Reporting Center',
      `Generated ${report.format} ${report.type} for ${mineName}`
    );

    res.status(201).json({ report });
  });

  // 15. AI Mining Assistant (Server-side Gemini API)
  app.post('/api/assistant/query', async (req, res) => {
    const schema = z.object({ question: z.string().min(2).max(1200) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid mining question.' });
      return;
    }
    try {
      const state = platformStore.getState();
      const result = await queryMiningAssistant(parsed.data.question, state);
      const user = getSessionFromReq(req);
      platformStore.addAuditLog(
        user?.name ?? 'Analyst',
        user?.role ?? 'OPERATOR',
        'AI_ASSISTANT_QUERY',
        'AI Mining Assistant',
        `Queried: "${parsed.data.question.slice(0, 90)}"`
      );
      res.json(result);
    } catch (error) {
      const err = error as Error & { statusCode?: number };
      const status = err.statusCode || 500;
      res.status(status).json({ error: err.message || 'Failed to query Gemini Mining Assistant.' });
    }
  });

  // 16. Audit Logs
  app.get('/api/audit-logs', (_req, res) => {
    res.json({ logs: platformStore.getState().auditLogs });
  });

  // 17. Spreadsheet Parse & Export (ExcelJS)
  app.post('/api/spreadsheet/parse', async (req, res) => {
    try {
      const schema = z.object({
        filename: z.string().min(1),
        base64Data: z.string().min(1),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid spreadsheet payload' });
        return;
      }

      const buf = Buffer.from(parsed.data.base64Data, 'base64');
      const isCsv = parsed.data.filename.toLowerCase().endsWith('.csv');
      const rows: Array<Record<string, string | number | null>> = [];
      let columns: string[] = [];

      if (isCsv) {
        const text = buf.toString('utf-8');
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length < 2) {
          res.status(400).json({ error: 'CSV file must contain a header row and at least one data row.' });
          return;
        }
        const splitCsvLine = (line: string) => {
          const out: string[] = [];
          let cur = '';
          let inQuotes = false;
          for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
              inQuotes = !inQuotes;
            } else if (ch === ',' && !inQuotes) {
              out.push(cur.trim());
              cur = '';
            } else {
              cur += ch;
            }
          }
          out.push(cur.trim());
          return out;
        };
        columns = splitCsvLine(lines[0]).map((c) => c.replace(/^"|"$/g, ''));
        for (let i = 1; i < lines.length; i++) {
          const vals = splitCsvLine(lines[i]);
          const rowObj: Record<string, string | number | null> = {};
          columns.forEach((col, idx) => {
            const raw = (vals[idx] ?? '').replace(/^"|"$/g, '');
            if (raw === '') rowObj[col] = null;
            else if (!Number.isNaN(Number(raw))) rowObj[col] = Number(raw);
            else rowObj[col] = raw;
          });
          rows.push(rowObj);
        }
      } else if (parsed.data.filename.toLowerCase().endsWith('.xls')) {
        res.status(400).json({ error: 'Legacy .xls binary format is not supported. Please save as .xlsx or .csv and re-upload.' });
        return;
      } else {
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(buf as unknown as ArrayBuffer);
        const ws = wb.worksheets[0];
        if (!ws) {
          res.status(400).json({ error: 'Workbook contains no worksheets.' });
          return;
        }
        const headerRow = ws.getRow(1);
        const headerVals = Array.isArray(headerRow.values) ? headerRow.values.slice(1) : [];
        columns = headerVals.map((v, idx) => String(v ?? `Col_${idx + 1}`).trim());
        ws.eachRow((row, rowNumber) => {
          if (rowNumber === 1) return;
          const rowObj: Record<string, string | number | null> = {};
          columns.forEach((col, idx) => {
            const cellVal = row.getCell(idx + 1).value;
            if (cellVal === null || cellVal === undefined || cellVal === '') {
              rowObj[col] = null;
            } else if (typeof cellVal === 'number' || typeof cellVal === 'string') {
              rowObj[col] = cellVal;
            } else if (typeof cellVal === 'object' && 'result' in cellVal) {
              rowObj[col] = (cellVal as { result?: string | number }).result ?? null;
            } else {
              rowObj[col] = String(cellVal);
            }
          });
          rows.push(rowObj);
        });
      }

      res.json({ columns, rows });
    } catch (error) {
      res.status(400).json({ error: `Unable to parse spreadsheet: ${(error as Error).message}` });
    }
  });

  app.post('/api/spreadsheet/export', async (req, res) => {
    try {
      const schema = z.object({
        filename: z.string().min(1),
        sheetName: z.string().min(1),
        metaLines: z.array(z.string()).optional(),
        headers: z.array(z.string()).min(1),
        rows: z.array(z.array(z.union([z.string(), z.number()]))),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid export request' });
        return;
      }

      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet(parsed.data.sheetName.slice(0, 31));
      if (parsed.data.metaLines) {
        parsed.data.metaLines.forEach((line) => ws.addRow([line]));
        ws.addRow([]);
      }
      const headerRow = ws.addRow(parsed.data.headers);
      headerRow.font = { bold: true };
      parsed.data.rows.forEach((r) => ws.addRow(r));

      const outBuf = await wb.xlsx.writeBuffer();
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${parsed.data.filename.replace(/[^a-zA-Z0-9._-]/g, '_')}"`
      );
      res.send(Buffer.from(outBuf));
    } catch (error) {
      res.status(500).json({ error: `Export failed: ${(error as Error).message}` });
    }
  });

  // Vite dev middleware vs Production static serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MOIL AI Mining Intelligence server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
