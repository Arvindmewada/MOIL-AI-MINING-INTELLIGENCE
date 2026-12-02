import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  AIRecommendation,
  AuditLogEntry,
  Borehole,
  DataMode,
  EquipmentUnit,
  ExplorationZone,
  GeneratedReport,
  Mine,
  MonthlyProductionRecord,
  NotificationChannelConfig,
  OperationalAlert,
  SimulationResult,
  UploadedDataset,
  UserRole,
} from '../src/types/mining.ts';

export interface StoredCredential {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string;
}

export interface PlatformState {
  dataMode: DataMode;
  mines: Mine[];
  boreholes: Borehole[];
  explorationZones: ExplorationZone[];
  monthlyProduction: MonthlyProductionRecord[];
  equipment: EquipmentUnit[];
  recommendations: AIRecommendation[];
  alerts: OperationalAlert[];
  notificationConfig: NotificationChannelConfig;
  datasets: UploadedDataset[];
  realDatasetsPayload: {
    boreholes: Borehole[];
    production: MonthlyProductionRecord[];
    equipment: EquipmentUnit[];
  };
  simulations: SimulationResult[];
  reports: GeneratedReport[];
  auditLogs: AuditLogEntry[];
  adminUser: StoredCredential | null;
}

const STATE_FILE = '/tmp/moil_platform_state_v1.json';

function createInitialMines(): Mine[] {
  return [
    {
      id: 'balaghat',
      name: 'Balaghat Mine',
      code: 'MOIL-BLG',
      district: 'Balaghat',
      state: 'Madhya Pradesh',
      type: 'Underground',
      lat: 21.8129,
      lng: 80.1838,
      leaseAreaHa: 184.6,
      certifiedReserveMt: 24.8,
      aiEstimatedResourceMt: 28.4,
      avgMnGradePct: 44.6,
      monthlyTargetTonnes: 32500,
      actualProductionTonnes: 29140,
      predictedProductionTonnes: 29480,
      equipmentAvailabilityPct: 84.2,
      explorationPotentialScore: 86,
      primaryFormation: 'Mansar Phyllite & Gondite Reef',
      activeShaftsOrPits: 4,
      status: 'Constrained',
      ndviAvg: 0.42,
      ndwiAvg: 0.14,
      bsiAvg: 0.21,
      lstCelsius: 31.4,
      rainfallMm: 118,
      soilMoisturePct: 34.5,
    },
    {
      id: 'dongri-buzurg',
      name: 'Dongri Buzurg Mine',
      code: 'MOIL-DBZ',
      district: 'Bhandara',
      state: 'Maharashtra',
      type: 'Opencast',
      lat: 21.5542,
      lng: 79.6815,
      leaseAreaHa: 162.4,
      certifiedReserveMt: 17.6,
      aiEstimatedResourceMt: 20.1,
      avgMnGradePct: 46.2,
      monthlyTargetTonnes: 28000,
      actualProductionTonnes: 24850,
      predictedProductionTonnes: 25120,
      equipmentAvailabilityPct: 79.8,
      explorationPotentialScore: 79,
      primaryFormation: 'Sitasaongi Quartzite & Mn Dioxide',
      activeShaftsOrPits: 2,
      status: 'Constrained',
      ndviAvg: 0.31,
      ndwiAvg: 0.19,
      bsiAvg: 0.38,
      lstCelsius: 34.8,
      rainfallMm: 146,
      soilMoisturePct: 41.2,
    },
    {
      id: 'gumgaon',
      name: 'Gumgaon Mine',
      code: 'MOIL-GMG',
      district: 'Nagpur',
      state: 'Maharashtra',
      type: 'Underground',
      lat: 21.4112,
      lng: 78.9945,
      leaseAreaHa: 96.2,
      certifiedReserveMt: 8.9,
      aiEstimatedResourceMt: 10.6,
      avgMnGradePct: 38.4,
      monthlyTargetTonnes: 14500,
      actualProductionTonnes: 13920,
      predictedProductionTonnes: 14080,
      equipmentAvailabilityPct: 88.5,
      explorationPotentialScore: 74,
      primaryFormation: 'Lohangi Calc-Silicate & Gondite',
      activeShaftsOrPits: 2,
      status: 'Operational',
      ndviAvg: 0.38,
      ndwiAvg: 0.11,
      bsiAvg: 0.27,
      lstCelsius: 33.1,
      rainfallMm: 74,
      soilMoisturePct: 26.8,
    },
    {
      id: 'tirodi',
      name: 'Tirodi Mine',
      code: 'MOIL-TRD',
      district: 'Balaghat',
      state: 'Madhya Pradesh',
      type: 'Opencast',
      lat: 21.6854,
      lng: 79.7341,
      leaseAreaHa: 248.0,
      certifiedReserveMt: 14.2,
      aiEstimatedResourceMt: 16.9,
      avgMnGradePct: 36.8,
      monthlyTargetTonnes: 21000,
      actualProductionTonnes: 19950,
      predictedProductionTonnes: 20190,
      equipmentAvailabilityPct: 86.7,
      explorationPotentialScore: 82,
      primaryFormation: 'Tirodi Biotite Gneiss & Gondite Lens',
      activeShaftsOrPits: 3,
      status: 'Operational',
      ndviAvg: 0.46,
      ndwiAvg: 0.16,
      bsiAvg: 0.24,
      lstCelsius: 32.0,
      rainfallMm: 92,
      soilMoisturePct: 30.4,
    },
    {
      id: 'kandri',
      name: 'Kandri Mine',
      code: 'MOIL-KND',
      district: 'Nagpur',
      state: 'Maharashtra',
      type: 'Mixed',
      lat: 21.4235,
      lng: 79.2812,
      leaseAreaHa: 88.5,
      certifiedReserveMt: 6.8,
      aiEstimatedResourceMt: 8.1,
      avgMnGradePct: 41.5,
      monthlyTargetTonnes: 12000,
      actualProductionTonnes: 10940,
      predictedProductionTonnes: 11180,
      equipmentAvailabilityPct: 81.4,
      explorationPotentialScore: 71,
      primaryFormation: 'Chorbaoli Quartzite & Braunite Bed',
      activeShaftsOrPits: 2,
      status: 'Maintenance Window',
      ndviAvg: 0.35,
      ndwiAvg: 0.12,
      bsiAvg: 0.29,
      lstCelsius: 33.9,
      rainfallMm: 88,
      soilMoisturePct: 29.1,
    },
    {
      id: 'mansar',
      name: 'Mansar Mine',
      code: 'MOIL-MNS',
      district: 'Nagpur',
      state: 'Maharashtra',
      type: 'Mixed',
      lat: 21.4018,
      lng: 79.2614,
      leaseAreaHa: 112.0,
      certifiedReserveMt: 9.4,
      aiEstimatedResourceMt: 11.2,
      avgMnGradePct: 40.2,
      monthlyTargetTonnes: 15500,
      actualProductionTonnes: 14780,
      predictedProductionTonnes: 14920,
      equipmentAvailabilityPct: 87.9,
      explorationPotentialScore: 77,
      primaryFormation: 'Mansar Muscovite Schist & Gondite',
      activeShaftsOrPits: 3,
      status: 'Operational',
      ndviAvg: 0.37,
      ndwiAvg: 0.13,
      bsiAvg: 0.25,
      lstCelsius: 33.4,
      rainfallMm: 81,
      soilMoisturePct: 27.6,
    },
  ];
}

function createInitialBoreholes(): Borehole[] {
  return [
    {
      id: 'bh-1',
      mineId: 'balaghat',
      code: 'BLG-BH-104',
      lat: 21.816,
      lng: 80.188,
      elevationM: 312,
      totalDepthM: 380,
      oreInterceptFromM: 214,
      oreInterceptToM: 232,
      oreThicknessM: 18,
      mnGradePct: 46.8,
      feGradePct: 5.4,
      pGradePct: 0.09,
      formation: 'Mansar Gondite',
      rockDensity: 3.45,
      recoveryFactor: 0.87,
      drilledDate: '2026-04-18',
      verified: true,
    },
    {
      id: 'bh-2',
      mineId: 'balaghat',
      code: 'BLG-BH-109',
      lat: 21.809,
      lng: 80.179,
      elevationM: 308,
      totalDepthM: 420,
      oreInterceptFromM: 256,
      oreInterceptToM: 271,
      oreThicknessM: 15,
      mnGradePct: 43.2,
      feGradePct: 6.1,
      pGradePct: 0.11,
      formation: 'Mansar Gondite',
      rockDensity: 3.38,
      recoveryFactor: 0.85,
      drilledDate: '2026-06-11',
      verified: true,
    },
    {
      id: 'bh-3',
      mineId: 'dongri-buzurg',
      code: 'DBZ-BH-042',
      lat: 21.558,
      lng: 79.686,
      elevationM: 296,
      totalDepthM: 195,
      oreInterceptFromM: 64,
      oreInterceptToM: 86,
      oreThicknessM: 22,
      mnGradePct: 47.5,
      feGradePct: 4.8,
      pGradePct: 0.08,
      formation: 'Sitasaongi Quartzite',
      rockDensity: 3.52,
      recoveryFactor: 0.91,
      drilledDate: '2026-03-22',
      verified: true,
    },
    {
      id: 'bh-4',
      mineId: 'dongri-buzurg',
      code: 'DBZ-BH-047',
      lat: 21.551,
      lng: 79.676,
      elevationM: 291,
      totalDepthM: 210,
      oreInterceptFromM: 78,
      oreInterceptToM: 94,
      oreThicknessM: 16,
      mnGradePct: 44.1,
      feGradePct: 5.9,
      pGradePct: 0.1,
      formation: 'Sitasaongi Quartzite',
      rockDensity: 3.41,
      recoveryFactor: 0.89,
      drilledDate: '2026-07-09',
      verified: true,
    },
    {
      id: 'bh-5',
      mineId: 'gumgaon',
      code: 'GMG-BH-028',
      lat: 21.415,
      lng: 78.999,
      elevationM: 318,
      totalDepthM: 280,
      oreInterceptFromM: 142,
      oreInterceptToM: 153,
      oreThicknessM: 11,
      mnGradePct: 38.9,
      feGradePct: 7.2,
      pGradePct: 0.13,
      formation: 'Lohangi Calc-Silicate',
      rockDensity: 3.28,
      recoveryFactor: 0.84,
      drilledDate: '2026-05-14',
      verified: true,
    },
    {
      id: 'bh-6',
      mineId: 'tirodi',
      code: 'TRD-BH-071',
      lat: 21.689,
      lng: 79.738,
      elevationM: 304,
      totalDepthM: 160,
      oreInterceptFromM: 48,
      oreInterceptToM: 62,
      oreThicknessM: 14,
      mnGradePct: 37.4,
      feGradePct: 7.6,
      pGradePct: 0.12,
      formation: 'Tirodi Gneiss Contact',
      rockDensity: 3.24,
      recoveryFactor: 0.88,
      drilledDate: '2026-08-03',
      verified: true,
    },
    {
      id: 'bh-7',
      mineId: 'kandri',
      code: 'KND-BH-019',
      lat: 21.427,
      lng: 79.285,
      elevationM: 325,
      totalDepthM: 245,
      oreInterceptFromM: 118,
      oreInterceptToM: 130,
      oreThicknessM: 12,
      mnGradePct: 42.1,
      feGradePct: 6.3,
      pGradePct: 0.11,
      formation: 'Chorbaoli Braunite',
      rockDensity: 3.36,
      recoveryFactor: 0.86,
      drilledDate: '2026-09-12',
      verified: true,
    },
    {
      id: 'bh-8',
      mineId: 'mansar',
      code: 'MNS-BH-055',
      lat: 21.406,
      lng: 79.266,
      elevationM: 321,
      totalDepthM: 260,
      oreInterceptFromM: 130,
      oreInterceptToM: 144,
      oreThicknessM: 14,
      mnGradePct: 40.8,
      feGradePct: 6.7,
      pGradePct: 0.1,
      formation: 'Mansar Schist',
      rockDensity: 3.32,
      recoveryFactor: 0.87,
      drilledDate: '2026-10-05',
      verified: true,
    },
  ];
}

function createInitialExplorationZones(): ExplorationZone[] {
  return [
    {
      id: 'ez-1',
      mineId: 'balaghat',
      name: 'Bharweli North-East Extension',
      areaHa: 48.5,
      centerLat: 21.825,
      centerLng: 80.195,
      polygonOffsets: [
        [-18, -14],
        [20, -10],
        [24, 16],
        [-12, 18],
      ],
      ndvi: 0.39,
      ndwi: 0.15,
      bsi: 0.24,
      lstCelsius: 31.8,
      rainfallMm: 116,
      soilMoisturePct: 33.8,
      geologicalUnit: 'Mansar Gondite Strike Extension',
      perspectivityIndex: 88,
      priorityTier: 'High',
      boreholeCount: 5,
      notes: 'Surface lineament continuity aligned with known dipping Mn horizon; requires core drilling confirmation.',
    },
    {
      id: 'ez-2',
      mineId: 'dongri-buzurg',
      name: 'Chikla West Footwall Corridor',
      areaHa: 36.2,
      centerLat: 21.562,
      centerLng: 79.671,
      polygonOffsets: [
        [-16, -12],
        [16, -14],
        [18, 12],
        [-14, 16],
      ],
      ndvi: 0.28,
      ndwi: 0.21,
      bsi: 0.41,
      lstCelsius: 35.1,
      rainfallMm: 144,
      soilMoisturePct: 40.5,
      geologicalUnit: 'Sitasaongi-Mansar Shear Zone',
      perspectivityIndex: 81,
      priorityTier: 'High',
      boreholeCount: 4,
      notes: 'Elevated Bare Soil Index & iron-manganese oxide alteration signature on surface; high moisture drainage risk.',
    },
    {
      id: 'ez-3',
      mineId: 'tirodi',
      name: 'South Tirodi Synclinal Fold',
      areaHa: 64.0,
      centerLat: 21.676,
      centerLng: 79.742,
      polygonOffsets: [
        [-22, -14],
        [18, -16],
        [22, 14],
        [-16, 18],
      ],
      ndvi: 0.45,
      ndwi: 0.14,
      bsi: 0.22,
      lstCelsius: 32.1,
      rainfallMm: 94,
      soilMoisturePct: 30.1,
      geologicalUnit: 'Tirodi Gneiss-Gondite Contact',
      perspectivityIndex: 79,
      priorityTier: 'High',
      boreholeCount: 6,
      notes: 'Structural fold hinge mapped from regional geology; surface vegetation dense (NDVI 0.45), limiting bare-soil reflectance.',
    },
    {
      id: 'ez-4',
      mineId: 'gumgaon',
      name: 'Gumgaon Deep Dip Block B',
      areaHa: 28.4,
      centerLat: 21.405,
      centerLng: 79.004,
      polygonOffsets: [
        [-14, -10],
        [14, -12],
        [16, 12],
        [-12, 14],
      ],
      ndvi: 0.36,
      ndwi: 0.11,
      bsi: 0.28,
      lstCelsius: 33.4,
      rainfallMm: 75,
      soilMoisturePct: 26.2,
      geologicalUnit: 'Lohangi Marble-Gondite',
      perspectivityIndex: 73,
      priorityTier: 'Moderate',
      boreholeCount: 3,
      notes: 'Deep underground continuation inferred from down-dip borehole intersections rather than surface spectral response.',
    },
    {
      id: 'ez-5',
      mineId: 'kandri',
      name: 'Kandri East Ridge Anomaly',
      areaHa: 22.8,
      centerLat: 21.431,
      centerLng: 79.291,
      polygonOffsets: [
        [-12, -10],
        [14, -10],
        [12, 14],
        [-14, 10],
      ],
      ndvi: 0.33,
      ndwi: 0.13,
      bsi: 0.31,
      lstCelsius: 34.0,
      rainfallMm: 86,
      soilMoisturePct: 28.9,
      geologicalUnit: 'Chorbaoli Quartzite Ridge',
      perspectivityIndex: 69,
      priorityTier: 'Moderate',
      boreholeCount: 2,
      notes: 'Thermal & bare-soil contrast indicates outcropping ferruginous quartzite; needs magnetic ground survey.',
    },
    {
      id: 'ez-6',
      mineId: 'mansar',
      name: 'Mansar-Parsoda Link Zone',
      areaHa: 31.5,
      centerLat: 21.396,
      centerLng: 79.254,
      polygonOffsets: [
        [-14, -12],
        [16, -10],
        [14, 14],
        [-16, 12],
      ],
      ndvi: 0.38,
      ndwi: 0.12,
      bsi: 0.26,
      lstCelsius: 33.2,
      rainfallMm: 80,
      soilMoisturePct: 27.4,
      geologicalUnit: 'Mansar Schist Horizon',
      perspectivityIndex: 76,
      priorityTier: 'High',
      boreholeCount: 4,
      notes: 'Intermediate strike link between Mansar Pit-3 and Parsoda workings.',
    },
  ];
}

function createInitialMonthlyProduction(mines: Mine[]): MonthlyProductionRecord[] {
  const months = [
    '2026-01',
    '2026-02',
    '2026-03',
    '2026-04',
    '2026-05',
    '2026-06',
    '2026-07',
    '2026-08',
    '2026-09',
    '2026-10',
    '2026-11',
    '2026-12',
  ];
  const monsoonRain = [12, 14, 18, 22, 34, 138, 245, 228, 162, 68, 28, 18];
  const records: MonthlyProductionRecord[] = [];

  mines.forEach((mine, mIdx) => {
    months.forEach((month, idx) => {
      const rain = Math.round(monsoonRain[idx] * (0.8 + (mIdx % 3) * 0.18));
      const rainPenalty = rain > 120 ? (rain - 120) * 0.0012 : 0;
      const equipAvail = Number(
        Math.max(72, Math.min(95, mine.equipmentAvailabilityPct + Math.sin(idx + mIdx) * 3.5 - (rain > 160 ? 4 : 0))).toFixed(1)
      );
      const crusherUptime = Number(
        Math.max(78, Math.min(97, 92 - rainPenalty * 28 + Math.cos(idx * 0.8 + mIdx) * 2.5)).toFixed(1)
      );
      const blastingDelay = Number(
        Math.max(1.2, (rain > 100 ? 6.5 : 2.1) + ((mIdx + idx) % 4) * 0.9).toFixed(1)
      );
      const workforceAvail = Number(
        Math.max(82, Math.min(96, 91 - (idx === 6 || idx === 7 ? 3.5 : 0) + Math.sin(idx) * 1.8)).toFixed(1)
      );
      const target = mine.monthlyTargetTonnes;
      const ratio =
        0.96 -
        rainPenalty -
        (90 - equipAvail) * 0.0045 -
        (94 - crusherUptime) * 0.003 -
        blastingDelay * 0.004 +
        Math.cos(idx * 0.5 + mIdx) * 0.015;
      const actual =
        idx === months.length - 1
          ? mine.actualProductionTonnes
          : Math.round(target * Math.max(0.74, Math.min(1.03, ratio)));
      const predicted = Math.round(actual * (1 + Math.sin(idx * 1.3 + mIdx) * 0.018));
      const shortfallPct = ((target - actual) / target) * 100;
      const shortfallRisk =
        shortfallPct > 12
          ? 'Critical'
          : shortfallPct > 7
          ? 'High'
          : shortfallPct > 3
          ? 'Moderate'
          : 'Low';

      records.push({
        month,
        mineId: mine.id,
        targetTonnes: target,
        actualTonnes: actual,
        predictedTonnes: predicted,
        rainfallMm: rain,
        equipmentAvailabilityPct: equipAvail,
        crusherUptimePct: crusherUptime,
        blastingDelayHrs: blastingDelay,
        workforceAvailabilityPct: workforceAvail,
        avgGradePct: Number((mine.avgMnGradePct + Math.sin(idx + mIdx) * 0.7).toFixed(2)),
        shortfallRisk,
      });
    });
  });

  return records;
}

function createInitialEquipment(): EquipmentUnit[] {
  return [
    {
      id: 'EQ-BLG-EX01',
      name: 'Epiroc Scooptram ST14 #1',
      category: 'Loader',
      mineId: 'balaghat',
      mineName: 'Balaghat Mine',
      status: 'Active',
      operatingHours: 4820,
      hoursSinceService: 215,
      fuelConsumptionLph: 34.2,
      temperatureC: 84,
      availabilityPct: 89.4,
      utilizationPct: 81.2,
      downtimeHrs: 24,
      healthScore: 84,
      breakdownRiskPct: 16,
      nextServiceDueHrs: 285,
      lastMaintenanceDate: '2026-11-04',
      maintenanceHistory: [
        { id: 'm1', date: '2026-11-04', type: 'Preventive', summary: 'Hydraulic pressure test & filter swap', technician: 'R. Deshmukh', downtimeHrs: 6 },
        { id: 'm2', date: '2026-09-18', type: 'Inspection', summary: 'Bucket pin & boom bushing check', technician: 'A. Tiwari', downtimeHrs: 3 },
      ],
    },
    {
      id: 'EQ-BLG-HST02',
      name: 'Main Shaft Winding Hoist #2',
      category: 'Hoist',
      mineId: 'balaghat',
      mineName: 'Balaghat Mine',
      status: 'Maintenance',
      operatingHours: 11240,
      hoursSinceService: 492,
      fuelConsumptionLph: 0,
      temperatureC: 93,
      availabilityPct: 76.2,
      utilizationPct: 71.0,
      downtimeHrs: 58,
      healthScore: 62,
      breakdownRiskPct: 48,
      nextServiceDueHrs: 8,
      lastMaintenanceDate: '2026-10-02',
      maintenanceHistory: [
        { id: 'm3', date: '2026-11-28', type: 'Corrective', summary: 'Brake caliper thermal drift & rope tensioning', technician: 'S. Kulkarni', downtimeHrs: 22 },
      ],
    },
    {
      id: 'EQ-BLG-DR03',
      name: 'Sandvik DD421 Jumbo Drill',
      category: 'Drill',
      mineId: 'balaghat',
      mineName: 'Balaghat Mine',
      status: 'Active',
      operatingHours: 3690,
      hoursSinceService: 140,
      fuelConsumptionLph: 22.8,
      temperatureC: 79,
      availabilityPct: 91.5,
      utilizationPct: 83.4,
      downtimeHrs: 18,
      healthScore: 89,
      breakdownRiskPct: 11,
      nextServiceDueHrs: 360,
      lastMaintenanceDate: '2026-11-16',
      maintenanceHistory: [
        { id: 'm4', date: '2026-11-16', type: 'Preventive', summary: 'Drifter seal replacement & shank lube', technician: 'V. Patle', downtimeHrs: 5 },
      ],
    },
    {
      id: 'EQ-DBZ-EX01',
      name: 'Komatsu PC800 Hydraulic Excavator',
      category: 'Excavator',
      mineId: 'dongri-buzurg',
      mineName: 'Dongri Buzurg Mine',
      status: 'Breakdown',
      operatingHours: 8940,
      hoursSinceService: 518,
      fuelConsumptionLph: 68.5,
      temperatureC: 102,
      availabilityPct: 68.4,
      utilizationPct: 61.5,
      downtimeHrs: 84,
      healthScore: 44,
      breakdownRiskPct: 76,
      nextServiceDueHrs: 0,
      lastMaintenanceDate: '2026-09-29',
      maintenanceHistory: [
        { id: 'm5', date: '2026-11-29', type: 'Corrective', summary: 'Main hydraulic pump cavitation & coolant leak', technician: 'M.Meshram', downtimeHrs: 38 },
      ],
    },
    {
      id: 'EQ-DBZ-DM04',
      name: 'BEML BH60M Haul Dumper #4',
      category: 'Dumper',
      mineId: 'dongri-buzurg',
      mineName: 'Dongri Buzurg Mine',
      status: 'Active',
      operatingHours: 6420,
      hoursSinceService: 310,
      fuelConsumptionLph: 46.1,
      temperatureC: 88,
      availabilityPct: 82.0,
      utilizationPct: 77.5,
      downtimeHrs: 36,
      healthScore: 74,
      breakdownRiskPct: 29,
      nextServiceDueHrs: 190,
      lastMaintenanceDate: '2026-10-24',
      maintenanceHistory: [
        { id: 'm6', date: '2026-10-24', type: 'Preventive', summary: 'Rear axle differential oil & retarder check', technician: 'P. Rahangdale', downtimeHrs: 8 },
      ],
    },
    {
      id: 'EQ-DBZ-CR01',
      name: 'Metso Primary Jaw Crusher #1',
      category: 'Crusher',
      mineId: 'dongri-buzurg',
      mineName: 'Dongri Buzurg Mine',
      status: 'Active',
      operatingHours: 9850,
      hoursSinceService: 412,
      fuelConsumptionLph: 0,
      temperatureC: 91,
      availabilityPct: 80.5,
      utilizationPct: 79.2,
      downtimeHrs: 44,
      healthScore: 67,
      breakdownRiskPct: 41,
      nextServiceDueHrs: 88,
      lastMaintenanceDate: '2026-10-12',
      maintenanceHistory: [
        { id: 'm7', date: '2026-10-12', type: 'Preventive', summary: 'Manganese jaw plate rotation & bearing grease', technician: 'K. Borkar', downtimeHrs: 14 },
      ],
    },
    {
      id: 'EQ-TRD-EX02',
      name: 'Hitachi EX1200 Shovel #2',
      category: 'Excavator',
      mineId: 'tirodi',
      mineName: 'Tirodi Mine',
      status: 'Active',
      operatingHours: 5110,
      hoursSinceService: 165,
      fuelConsumptionLph: 74.0,
      temperatureC: 82,
      availabilityPct: 90.2,
      utilizationPct: 85.4,
      downtimeHrs: 19,
      healthScore: 88,
      breakdownRiskPct: 12,
      nextServiceDueHrs: 335,
      lastMaintenanceDate: '2026-11-14',
      maintenanceHistory: [
        { id: 'm8', date: '2026-11-14', type: 'Preventive', summary: 'Swing gear oil & track tension adjustment', technician: 'N. Baghel', downtimeHrs: 6 },
      ],
    },
    {
      id: 'EQ-TRD-DM02',
      name: 'CAT 773E Off-Highway Dumper #2',
      category: 'Dumper',
      mineId: 'tirodi',
      mineName: 'Tirodi Mine',
      status: 'Active',
      operatingHours: 5980,
      hoursSinceService: 245,
      fuelConsumptionLph: 43.8,
      temperatureC: 85,
      availabilityPct: 87.4,
      utilizationPct: 82.1,
      downtimeHrs: 28,
      healthScore: 81,
      breakdownRiskPct: 19,
      nextServiceDueHrs: 255,
      lastMaintenanceDate: '2026-11-01',
      maintenanceHistory: [],
    },
    {
      id: 'EQ-GMG-LD01',
      name: 'Atlas Copco ST1030 LHD #1',
      category: 'Loader',
      mineId: 'gumgaon',
      mineName: 'Gumgaon Mine',
      status: 'Active',
      operatingHours: 4120,
      hoursSinceService: 188,
      fuelConsumptionLph: 28.4,
      temperatureC: 80,
      availabilityPct: 91.0,
      utilizationPct: 84.5,
      downtimeHrs: 15,
      healthScore: 87,
      breakdownRiskPct: 14,
      nextServiceDueHrs: 312,
      lastMaintenanceDate: '2026-11-10',
      maintenanceHistory: [],
    },
    {
      id: 'EQ-KND-CR01',
      name: 'Secondary Cone Crusher #1',
      category: 'Crusher',
      mineId: 'kandri',
      mineName: 'Kandri Mine',
      status: 'Maintenance',
      operatingHours: 7640,
      hoursSinceService: 458,
      fuelConsumptionLph: 0,
      temperatureC: 90,
      availabilityPct: 78.9,
      utilizationPct: 74.0,
      downtimeHrs: 49,
      healthScore: 65,
      breakdownRiskPct: 44,
      nextServiceDueHrs: 42,
      lastMaintenanceDate: '2026-10-08',
      maintenanceHistory: [
        { id: 'm9', date: '2026-11-27', type: 'Corrective', summary: 'Mantle liner wear & countershaft bearing check', technician: 'D. Wankhede', downtimeHrs: 19 },
      ],
    },
    {
      id: 'EQ-MNS-DM01',
      name: 'Tata Hitachi Dumper #1',
      category: 'Dumper',
      mineId: 'mansar',
      mineName: 'Mansar Mine',
      status: 'Active',
      operatingHours: 4680,
      hoursSinceService: 174,
      fuelConsumptionLph: 39.2,
      temperatureC: 81,
      availabilityPct: 89.8,
      utilizationPct: 83.0,
      downtimeHrs: 21,
      healthScore: 86,
      breakdownRiskPct: 15,
      nextServiceDueHrs: 326,
      lastMaintenanceDate: '2026-11-12',
      maintenanceHistory: [],
    },
    {
      id: 'EQ-MNS-DR02',
      name: 'IR Blast-Hole Drill Rig #2',
      category: 'Drill',
      mineId: 'mansar',
      mineName: 'Mansar Mine',
      status: 'Standby',
      operatingHours: 3120,
      hoursSinceService: 92,
      fuelConsumptionLph: 26.5,
      temperatureC: 76,
      availabilityPct: 92.6,
      utilizationPct: 64.2,
      downtimeHrs: 12,
      healthScore: 92,
      breakdownRiskPct: 8,
      nextServiceDueHrs: 408,
      lastMaintenanceDate: '2026-11-21',
      maintenanceHistory: [],
    },
  ];
}

function createInitialRecommendations(): AIRecommendation[] {
  return [
    {
      id: 'rec-1',
      mineId: 'dongri-buzurg',
      mineName: 'Dongri Buzurg Mine',
      category: 'Maintenance',
      problem: 'Primary Excavator EQ-DBZ-EX01 is in active hydraulic breakdown (84 hrs downtime) while pit moisture is at 41.2%.',
      solution: 'Reallocate standby Loader/Excavator capacity from Tirodi Sector-B and complete emergency hydraulic seal replacement on EQ-DBZ-EX01.',
      reason: 'Excavator unavailability explains 46% of Dongri Buzurg’s projected 3,150 t monthly shortfall.',
      priority: 'Critical',
      expectedImpactTonnes: 1650,
      estimatedRecoveryDesc: '+1,650 t/month Mn ore recovery (~₹1.98 Cr revenue protection)',
      implementationTime: '36 hours',
      supportingData: ['EQ-DBZ-EX01 downtime: 84 hrs', 'DBZ Shortfall: 3,150 t', 'Tirodi EX02 utilization headroom: 14.6%'],
      confidencePct: 86,
      status: 'PENDING',
      createdAt: '2026-12-01T09:15:00Z',
      updatedAt: '2026-12-01T09:15:00Z',
    },
    {
      id: 'rec-2',
      mineId: 'balaghat',
      mineName: 'Balaghat Mine',
      category: 'Hoist' === 'Hoist' ? 'Maintenance' : 'Fleet',
      problem: 'Main Shaft Winding Hoist #2 bearing temperature reached 93°C with 492 operating hours since last service.',
      solution: 'Schedule a 6-hour preventive off-shift brake caliper & bearing overhaul before shift peak and sequence Level-10 high-grade stopes (46.8% Mn).',
      reason: 'Avoids an unplanned shaft stoppage that would bottleneck underground hoisting by ~420 t/day.',
      priority: 'High',
      expectedImpactTonnes: 1420,
      estimatedRecoveryDesc: '+1,420 t/month stabilized hoisting throughput',
      implementationTime: '1 shift (8 hrs)',
      supportingData: ['Hoist temp: 93°C (threshold 90°C)', 'BLG-BH-104 grade: 46.8% Mn'],
      confidencePct: 84,
      status: 'APPROVED',
      createdAt: '2026-11-30T14:30:00Z',
      updatedAt: '2026-12-01T11:05:00Z',
    },
    {
      id: 'rec-3',
      mineId: 'kandri',
      mineName: 'Kandri Mine',
      category: 'Crusher',
      problem: 'Secondary Cone Crusher #1 mantle wear reduced crusher uptime to 78.9%, creating ROM stockpile buildup.',
      solution: 'Route coarse ROM feed through Mansar mobile screening unit during the 2-day liner replacement window.',
      reason: 'Kandri and Mansar are 4.2 km apart; cross-crushing recovers 68% of otherwise deferred tonnage.',
      priority: 'High',
      expectedImpactTonnes: 740,
      estimatedRecoveryDesc: '+740 t/month processed ore recovery',
      implementationTime: '48 hours',
      supportingData: ['KND Crusher uptime: 78.9%', 'Distance to Mansar: 4.2 km'],
      confidencePct: 81,
      status: 'IN_PROGRESS',
      createdAt: '2026-11-28T08:45:00Z',
      updatedAt: '2026-12-01T16:20:00Z',
    },
    {
      id: 'rec-4',
      mineId: 'dongri-buzurg',
      mineName: 'Dongri Buzurg Mine',
      category: 'Blasting',
      problem: '146 mm recent rainfall elevated bench moisture and delayed drilling/blasting cycles by 6.4 hrs/week.',
      solution: 'Switch wet bench charges to water-resistant emulsion explosives and pre-dewater Chikla West sumps prior to 06:00 AM shift.',
      reason: 'Weather-driven blasting delays account for 28% of opencast cycle slippage.',
      priority: 'Medium',
      expectedImpactTonnes: 890,
      estimatedRecoveryDesc: '+890 t/month blast-to-haul cycle improvement',
      implementationTime: '3 days',
      supportingData: ['DBZ Rainfall: 146 mm', 'Soil Moisture: 41.2%'],
      confidencePct: 78,
      status: 'PENDING',
      createdAt: '2026-12-01T12:10:00Z',
      updatedAt: '2026-12-01T12:10:00Z',
    },
    {
      id: 'rec-5',
      mineId: 'tirodi',
      mineName: 'Tirodi Mine',
      category: 'Grade Control',
      problem: 'ROM feed grade drifted to 36.8% Mn in Pit-2 due to gneiss wall-rock dilution.',
      solution: 'Tighten bench floor control and blend 35% high-grade stock from South Tirodi Lens (41.2% Mn) at primary hopper.',
      reason: 'Improves saleable +40% Mn concentrate yield without increasing haul distance.',
      priority: 'Medium',
      expectedImpactTonnes: 610,
      estimatedRecoveryDesc: '+2.4% average dispatch grade uplift',
      implementationTime: '24 hours',
      supportingData: ['TRD Pit-2 grade: 36.8% Mn', 'South Tirodi stock: 41.2% Mn'],
      confidencePct: 82,
      status: 'COMPLETED',
      createdAt: '2026-11-20T10:00:00Z',
      updatedAt: '2026-11-29T17:40:00Z',
      actualOutcomeTonnes: 585,
      outcomeNotes: 'Dispatch grade stabilized at 39.4% Mn over last 7 shifts; 95.9% of target impact achieved.',
    },
  ];
}

function createInitialAlerts(): OperationalAlert[] {
  return [
    {
      id: 'alt-1',
      mineId: 'dongri-buzurg',
      mineName: 'Dongri Buzurg Mine',
      type: 'Equipment Failure',
      priority: 'Critical',
      title: 'Hydraulic Excavator EQ-DBZ-EX01 Breakdown',
      description: 'Main hydraulic pump cavitation and coolant overheating (102°C) halted Bench-3 loading operations.',
      recommendedAction: 'Dispatch emergency hydraulic team and re-route dumper EQ-DBZ-DM04 to Bench-1 shovel.',
      timestamp: '2026-12-02T05:40:00Z',
      status: 'Active',
      unread: true,
    },
    {
      id: 'alt-2',
      mineId: 'balaghat',
      mineName: 'Balaghat Mine',
      type: 'Production Shortfall',
      priority: 'High',
      title: 'Monthly Production Shortfall Warning (-3,360 t)',
      description: 'Current run-rate indicates 89.7% achievement against 32,500 t target due to hoist speed derating.',
      recommendedAction: 'Approve preventive hoist maintenance window and prioritize Level-10 high-grade stopes.',
      timestamp: '2026-12-02T04:15:00Z',
      status: 'Active',
      unread: true,
    },
    {
      id: 'alt-3',
      mineId: 'balaghat',
      mineName: 'Balaghat Mine',
      type: 'Maintenance Warning',
      priority: 'High',
      title: 'Shaft Hoist #2 Bearing Thermal Drift (93°C)',
      description: '492 hours logged since last service; approaching 500-hour mandatory inspection threshold.',
      recommendedAction: 'Schedule 6-hour caliper & bearing service at shift handover.',
      timestamp: '2026-12-01T21:20:00Z',
      status: 'Active',
      unread: true,
    },
    {
      id: 'alt-4',
      mineId: 'dongri-buzurg',
      mineName: 'Dongri Buzurg Mine',
      type: 'Weather Risk',
      priority: 'High',
      title: 'Elevated Pit Moisture & Haul Road Slip Risk',
      description: '146 mm cumulative rainfall raised soil moisture to 41.2%, increasing haul cycle rolling resistance.',
      recommendedAction: 'Activate sump dewatering pumps and restrict dumpers to compacted upper ramp.',
      timestamp: '2026-12-01T16:50:00Z',
      status: 'Acknowledged',
      acknowledgedBy: 'Mine Manager (DBZ)',
      unread: false,
    },
    {
      id: 'alt-5',
      mineId: 'kandri',
      mineName: 'Kandri Mine',
      type: 'Operational Delay',
      priority: 'Medium',
      title: 'Secondary Cone Crusher #1 Mantle Liner Change',
      description: 'Scheduled liner replacement reduces primary crushing capacity by 22% for 48 hours.',
      recommendedAction: 'Transfer surplus ROM ore to Mansar screening circuit.',
      timestamp: '2026-12-01T10:10:00Z',
      status: 'Acknowledged',
      acknowledgedBy: 'Plant Ops Lead',
      unread: false,
    },
    {
      id: 'alt-6',
      mineId: 'tirodi',
      mineName: 'Tirodi Mine',
      type: 'Exploration Anomaly',
      priority: 'Low',
      title: 'South Tirodi Fold Surface BSI Contrast',
      description: 'Derived Bare Soil Index indicates exposed ferruginous zone; requires ground validation (not direct Mn proof).',
      recommendedAction: 'Assign field geologist for channel sampling prior to drill rig allocation.',
      timestamp: '2026-11-30T11:30:00Z',
      status: 'Resolved',
      resolvedAt: '2026-12-01T09:00:00Z',
      unread: false,
    },
  ];
}

function createInitialReports(mines: Mine[]): GeneratedReport[] {
  return [
    {
      id: 'rep-1',
      title: 'MOIL Executive Operations & Shortfall Briefing — Dec 2026',
      type: 'Executive Summary',
      mineId: 'all',
      mineName: 'All MOIL Mines',
      period: '2026-12',
      format: 'PDF',
      generatedAt: '2026-12-01T18:00:00Z',
      generatedBy: 'Executive System',
      dataMode: 'DEMO',
      modelInfo: 'Ensemble Forecasting (XGBoost / Random Forest / SARIMA) + SHAP Attribution',
      dataSource: 'MOIL Demo Integrated Operations Dataset',
      limitations: 'Demo Mode uses representative synthetic telemetry calibrated to MOIL geological profiles; satellite indices reflect surface conditions only.',
      summaryMetrics: [
        { label: 'Total Monthly Target', value: '123,500 t' },
        { label: 'Actual Production', value: '113,580 t' },
        { label: 'Predicted Output', value: '114,970 t' },
        { label: 'Achievement', value: '91.97%' },
      ],
      tableHeaders: ['Mine', 'Target (t)', 'Actual (t)', 'Shortfall (t)', 'Avg Grade (% Mn)', 'Equip Avail (%)'],
      tableRows: mines.map((m) => [
        m.name,
        m.monthlyTargetTonnes,
        m.actualProductionTonnes,
        m.monthlyTargetTonnes - m.actualProductionTonnes,
        m.avgMnGradePct,
        m.equipmentAvailabilityPct,
      ]),
    },
  ];
}

function createInitialState(): PlatformState {
  const mines = createInitialMines();
  return {
    dataMode: 'DEMO',
    mines,
    boreholes: createInitialBoreholes(),
    explorationZones: createInitialExplorationZones(),
    monthlyProduction: createInitialMonthlyProduction(mines),
    equipment: createInitialEquipment(),
    recommendations: createInitialRecommendations(),
    alerts: createInitialAlerts(),
    notificationConfig: {
      emailEnabled: false,
      emailRecipients: 'ops-control@moil-analytics.local',
      whatsappEnabled: false,
      whatsappNumber: '+91-98000-00000',
      minPriority: 'High',
    },
    datasets: [],
    realDatasetsPayload: {
      boreholes: [],
      production: [],
      equipment: [],
    },
    simulations: [],
    reports: createInitialReports(mines),
    auditLogs: [
      {
        id: 'aud-1',
        timestamp: '2026-12-02T06:00:00Z',
        actor: 'System Scheduler',
        role: 'ADMIN',
        action: 'DAILY_FORECAST_SYNC',
        module: 'Shortfall Prediction',
        details: 'Executed daily multi-model production forecast refresh across 6 MOIL mines (Demo Mode).',
      },
      {
        id: 'aud-2',
        timestamp: '2026-12-01T16:20:00Z',
        actor: 'Plant Operations Lead',
        role: 'MINE_MANAGER',
        action: 'RECOMMENDATION_IN_PROGRESS',
        module: 'Optimization Engine',
        details: 'Moved rec-3 (Kandri-Mansar ROM cross-routing) to IN_PROGRESS.',
      },
    ],
    adminUser: null,
  };
}

class PlatformStore {
  private state: PlatformState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): PlatformState {
    try {
      if (fs.existsSync(STATE_FILE)) {
        const raw = fs.readFileSync(STATE_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as PlatformState;
        if (parsed && Array.isArray(parsed.mines) && parsed.mines.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback to fresh initial state if state file unreadable
    }
    const fresh = createInitialState();
    this.saveState(fresh);
    return fresh;
  }

  private saveState(nextState: PlatformState): void {
    try {
      const dir = path.dirname(STATE_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(STATE_FILE, JSON.stringify(nextState, null, 2), 'utf-8');
    } catch {
      // Keep running in-memory if disk write unavailable
    }
  }

  getState(): PlatformState {
    return this.state;
  }

  persist(): void {
    this.saveState(this.state);
  }

  addAuditLog(actor: string, role: UserRole, action: string, module: string, details: string): AuditLogEntry {
    const entry: AuditLogEntry = {
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: new Date().toISOString(),
      actor,
      role,
      action,
      module,
      details,
    };
    this.state.auditLogs.unshift(entry);
    if (this.state.auditLogs.length > 200) {
      this.state.auditLogs = this.state.auditLogs.slice(0, 200);
    }
    this.persist();
    return entry;
  }

  getActiveBoreholes(): Borehole[] {
    if (this.state.dataMode === 'REAL' && this.state.realDatasetsPayload.boreholes.length > 0) {
      return this.state.realDatasetsPayload.boreholes;
    }
    return this.state.dataMode === 'DEMO' ? this.state.boreholes : [];
  }

  getActiveProduction(): MonthlyProductionRecord[] {
    if (this.state.dataMode === 'REAL' && this.state.realDatasetsPayload.production.length > 0) {
      return this.state.realDatasetsPayload.production;
    }
    return this.state.dataMode === 'DEMO' ? this.state.monthlyProduction : [];
  }

  getActiveEquipment(): EquipmentUnit[] {
    if (this.state.dataMode === 'REAL' && this.state.realDatasetsPayload.equipment.length > 0) {
      return this.state.realDatasetsPayload.equipment;
    }
    return this.state.dataMode === 'DEMO' ? this.state.equipment : [];
  }
}

export const platformStore = new PlatformStore();
