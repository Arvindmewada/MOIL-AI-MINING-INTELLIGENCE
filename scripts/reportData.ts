import { platformStore } from '../server/store.ts';
import {
  computeProductionForecast,
  computeReserveEstimation,
  computeRootCauseAnalysis,
  computeSimulation,
} from '../server/mlEngine.ts';
import type {
  AIRecommendation,
  Borehole,
  EquipmentUnit,
  ExplorationZone,
  ForecastResult,
  Mine,
  OperationalAlert,
  ReservePredictionResult,
  RootCauseAnalysisResult,
  SimulationResult,
} from '../src/types/mining.ts';

export interface ReportDataset {
  generatedDate: string;
  mines: Mine[];
  boreholes: Borehole[];
  zones: ExplorationZone[];
  equipment: EquipmentUnit[];
  recommendations: AIRecommendation[];
  alerts: OperationalAlert[];
  totalCertifiedMt: number;
  totalAiResourceMt: number;
  totalMonthlyTarget: number;
  totalActualProd: number;
  totalPredictedProd: number;
  totalShortfall: number;
  overallAchievementPct: number;
  avgEquipAvailability: number;
  avgExplorationPotential: number;
  months: string[];
  monthlyTotals: Array<{
    month: string;
    target: number;
    actual: number;
    predicted: number;
  }>;
  heatmapMonths: string[];
  heatmapRows: Array<{
    mineName: string;
    scores: number[];
  }>;
  blgReserve: ReservePredictionResult;
  blgForecast: ForecastResult;
  dbzRootCause: RootCauseAnalysisResult;
  blgSimulation: SimulationResult;
  eqCategories: Array<{
    category: string;
    count: number;
    avgAvail: number;
    avgUtil: number;
    totalDowntime: number;
  }>;
}

export function buildReportDataset(): ReportDataset {
  const state = platformStore.getState();
  const mines = state.mines;
  const boreholes = state.boreholes;
  const zones = state.explorationZones;
  const equipment = state.equipment;
  const recommendations = state.recommendations;
  const alerts = state.alerts;

  const totalCertifiedMt = Number(mines.reduce((s, m) => s + m.certifiedReserveMt, 0).toFixed(2));
  const totalAiResourceMt = Number(mines.reduce((s, m) => s + m.aiEstimatedResourceMt, 0).toFixed(2));
  const totalMonthlyTarget = mines.reduce((s, m) => s + m.monthlyTargetTonnes, 0);
  const totalActualProd = mines.reduce((s, m) => s + m.actualProductionTonnes, 0);
  const totalPredictedProd = mines.reduce((s, m) => s + m.predictedProductionTonnes, 0);
  const totalShortfall = Math.max(0, totalMonthlyTarget - totalActualProd);
  const overallAchievementPct = Number(((totalActualProd / Math.max(1, totalMonthlyTarget)) * 100).toFixed(1));
  const avgEquipAvailability = Number(
    (equipment.reduce((s, e) => s + e.availabilityPct, 0) / Math.max(1, equipment.length)).toFixed(1)
  );
  const avgExplorationPotential = Math.round(
    mines.reduce((s, m) => s + m.explorationPotentialScore, 0) / Math.max(1, mines.length)
  );

  const months = Array.from(new Set(state.monthlyProduction.map((r) => r.month))).sort();
  const monthlyTotals = months.map((month) => {
    const slice = state.monthlyProduction.filter((r) => r.month === month);
    return {
      month,
      target: slice.reduce((s, r) => s + r.targetTonnes, 0),
      actual: slice.reduce((s, r) => s + r.actualTonnes, 0),
      predicted: slice.reduce((s, r) => s + r.predictedTonnes, 0),
    };
  });

  const heatmapMonths = months.slice(-6);
  const heatmapRows = mines.map((m) => ({
    mineName: m.name.replace(' Mine', ''),
    scores: heatmapMonths.map((mo) => {
      const rec = state.monthlyProduction.find((p) => p.mineId === m.id && p.month === mo);
      if (!rec) return 0;
      const sf = Math.max(0, rec.targetTonnes - rec.actualTonnes);
      return Math.min(100, Math.round((sf / Math.max(1, rec.targetTonnes)) * 500));
    }),
  }));

  const balaghat = mines.find((m) => m.id === 'balaghat') ?? mines[0];
  const dongri = mines.find((m) => m.id === 'dongri-buzurg') ?? mines[1];

  const blgReserve = computeReserveEstimation(
    {
      mineId: balaghat.id,
      boreholeId: 'BLG-BH-104',
      drillingDepthM: 380,
      oreThicknessM: 18,
      mnGradePct: 46.8,
      formation: 'Mansar Gondite',
      areaHa: 42.5,
      rockDensity: 3.45,
      recoveryFactor: 0.87,
    },
    balaghat,
    boreholes,
    'DEMO'
  );

  const blgForecast = computeProductionForecast(
    {
      mineId: balaghat.id,
      horizon: 'monthly',
      model: 'XGBoost',
      historicalProductionTonnes: 29400,
      monthlyTargetTonnes: balaghat.monthlyTargetTonnes,
      dailyProductionTonnes: 980,
      rainfallMm: balaghat.rainfallMm,
      soilMoisturePct: balaghat.soilMoisturePct,
      blastingDelayHrs: 4.5,
      excavatorAvailabilityPct: 84.2,
      dumperAvailabilityPct: 83.0,
      crusherUptimePct: 88.5,
      equipmentDowntimeHrs: 48,
      workforceAvailabilityPct: 90.5,
      oreGradePct: balaghat.avgMnGradePct,
    },
    balaghat,
    state.monthlyProduction,
    'DEMO'
  );

  const blgProdHist = state.monthlyProduction.filter((p) => p.mineId === dongri.id);
  const dbzRootCause = computeRootCauseAnalysis(dongri, equipment, blgProdHist[blgProdHist.length - 1]);

  const blgSimulation = computeSimulation(
    {
      name: 'Preventive Maintenance + Fleet Boost',
      mineId: balaghat.id,
      rainfallMm: 85,
      equipmentAvailabilityPct: 90,
      numDumpers: 13,
      excavatorAvailabilityPct: 89,
      blastingDelayHrs: 2.0,
      crusherUptimePct: 93,
      equipmentDowntimeHrs: 24,
      workforceAvailabilityPct: 93,
    },
    balaghat
  );

  const cats = ['Excavator', 'Dumper', 'Drill', 'Crusher', 'Loader', 'Hoist'];
  const eqCategories = cats
    .map((category) => {
      const sub = equipment.filter((e) => e.category === category);
      if (sub.length === 0) return null;
      return {
        category,
        count: sub.length,
        avgAvail: Number((sub.reduce((s, e) => s + e.availabilityPct, 0) / sub.length).toFixed(1)),
        avgUtil: Number((sub.reduce((s, e) => s + e.utilizationPct, 0) / sub.length).toFixed(1)),
        totalDowntime: sub.reduce((s, e) => s + e.downtimeHrs, 0),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return {
    generatedDate: 'December 2026',
    mines,
    boreholes,
    zones,
    equipment,
    recommendations,
    alerts,
    totalCertifiedMt,
    totalAiResourceMt,
    totalMonthlyTarget,
    totalActualProd,
    totalPredictedProd,
    totalShortfall,
    overallAchievementPct,
    avgEquipAvailability,
    avgExplorationPotential,
    months,
    monthlyTotals,
    heatmapMonths,
    heatmapRows,
    blgReserve,
    blgForecast,
    dbzRootCause,
    blgSimulation,
    eqCategories,
  };
}
